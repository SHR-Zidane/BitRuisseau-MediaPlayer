// Partie réseau (US 5 et 6) : découvrir les autres pairs et échanger les catalogues de morceaux.
// - mDNS : trouve les autres applications présentes sur le réseau local
// - QUIC : transporte les échanges (chiffrés)
// - Protobuf : format des messages, décrit dans music.proto (le fichier commun au groupe)

const dgram = require('dgram');
const net = require('net');
const os = require('os');
const path = require('path');
const multicastDns = require('multicast-dns');
const protobuf = require('protobufjs');

// keepCase garde les noms du fichier .proto (search_request et non searchRequest).
const proto = new protobuf.Root().loadSync(path.join(__dirname, 'music.proto'), { keepCase: true });
const Request = proto.lookupType('music.v1.Request');
const Response = proto.lookupType('music.v1.Response');

// Nom du protocole : deux applications ne se parlent que si elles utilisent exactement le même.
const PROTOCOL = '/bitruisseau/1.0.0';
const REFRESH_DELAY = 3000;    // pause entre deux demandes de catalogue (ms)
const ANSWER_TIMEOUT = 3000;   // sans réponse après ce délai, le pair est considéré comme parti (ms)
const DISCOVERY_DELAY = 5000;  // intervalle entre deux recherches de pairs (ms)
const MAX_MESSAGE_SIZE = 10 * 1024 * 1024; // protège contre un message démesuré (octets)

// Prépare un morceau pour l'envoi. Seul le nom du fichier est partagé, jamais son chemin complet.
function trackToSong(track) {
  return {
    title: track.title,
    artist: track.artist,
    length_secs: Math.round(track.duration),
    file_name: path.basename(track.path),
    size_bytes: track.size,
  };
}

// Transforme un morceau reçu. Il vient d'un autre programme : un champ peut manquer.
function songToTrack(song) {
  return {
    title: String(song.title || song.file_name || 'Sans titre'),
    artist: String(song.artist || 'Artiste inconnu'),
    duration: Number(song.length_secs) || 0,
    size: Number(song.size_bytes) || 0,
  };
}

// Retourne l'adresse IPv4 de la carte qui mène au réseau, ou null si elle est introuvable.
// Sans cela, Windows peut choisir une carte virtuelle (VMware, VirtualBox, WSL...).
// "Connecter" un socket UDP n'envoie rien : le système choisit seulement la carte à utiliser.
function findLocalAddress() {
  return new Promise((resolve) => {
    const socket = dgram.createSocket('udp4');
    const finish = (address) => {
      socket.close();
      resolve(address);
    };
    socket.once('error', () => finish(null)); // aucune route, par exemple hors ligne
    socket.connect(53, '8.8.8.8', () => finish(socket.address().address));
  });
}

// Retourne la fonction de tri qui place en premier les adresses du même sous-réseau que nous.
// Un pair peut aussi annoncer ses cartes virtuelles : les essayer d'abord ferait dépasser ANSWER_TIMEOUT.
function sameNetworkFirst(localAddress) {
  const network = new net.BlockList();
  for (const card of Object.values(os.networkInterfaces()).flat()) {
    if (card.address === localAddress && card.cidr) {
      network.addSubnet(localAddress, Number(card.cidr.split('/')[1]));
    }
  }
  // Une adresse libp2p s'écrit "/ip4/10.0.0.1/udp/..." : l'IP est le troisième élément.
  const rank = (address) => (network.check(address.multiaddr.toString().split('/')[2]) ? 0 : 1);
  return (a, b) => rank(a) - rank(b);
}

// Démarre le réseau.
// - name           : nom affiché chez les autres
// - getTracks      : fonction qui retourne les morceaux à partager
// - onPeersChanged : fonction appelée avec la liste des pairs [{ id, name, tracks }] quand elle change
// - serviceTag     : nom de l'annonce mDNS (les tests en utilisent un autre pour rester isolés)
// Retourne { id, stop } : notre identifiant sur le réseau et une fonction qui l'arrête.
async function startNetwork({ name, getTracks, onPeersChanged, serviceTag = '_p2p._udp.local' }) {
  // Ces bibliothèques sont des modules ES : on les charge avec import() et non require().
  const { createLibp2p } = await import('libp2p');
  const { quic } = await import('@chainsafe/libp2p-quic');
  const { mdns } = await import('@libp2p/mdns');

  const discovered = new Map(); // pairs trouvés par mDNS : id (texte) -> identifiant libp2p
  const online = new Map();     // pairs qui répondent : id (texte) -> { id, name, tracks }
  let lastSent = '[]';
  let timer = null;
  let stopped = false;

  const localAddress = await findLocalAddress();
  const addresses = { listen: ['/ip4/0.0.0.0/udp/0/quic-v1'] };
  if (localAddress) {
    // Les autres pairs essaient nos adresses une par une : on n'annonce pas celles des cartes virtuelles.
    addresses.announceFilter = (all) =>
      all.filter((address) => address.toString().startsWith('/ip4/' + localAddress + '/'));
  }

  const createDiscovery = mdns({ interval: DISCOVERY_DELAY, serviceTag: serviceTag });
  let discovery = null;
  const node = await createLibp2p({
    addresses: addresses,
    connectionManager: localAddress ? { addressSorter: sameNetworkFirst(localAddress) } : {},
    transports: [quic()],
    peerDiscovery: [(components) => {
      discovery = createDiscovery(components);
      return discovery;
    }],
  });

  // @libp2p/mdns écoute sur toutes les cartes mais ne permet pas de choisir celle d'envoi :
  // on fait donc partir ses messages par un second socket, lié à la bonne carte.
  let sender = null;
  if (localAddress) {
    sender = multicastDns({ interface: localAddress, bind: '0.0.0.0' });
    sender.on('error', (error) => console.error('Envoi mDNS impossible :', error.message));
    discovery.mdns.send = sender.send;
    // La toute première recherche est partie avant ce réglage : on la refait tout de suite.
    discovery.mdns.query({ questions: [{ name: serviceTag, type: 'PTR' }] });
  }

  // Envoie un message (type : Request ou Response) puis signale qu'il est complet.
  async function writeMessage(stream, type, message) {
    if (!stream.send(type.encode(message).finish())) {
      await stream.onDrain();
    }
    await stream.close();
  }

  // Lit un message (type : Request ou Response) jusqu'à la fin.
  async function readMessage(stream, type) {
    const parts = [];
    let size = 0;
    for await (const part of stream) {
      size += part.byteLength;
      if (size > MAX_MESSAGE_SIZE) {
        throw new Error('message trop volumineux');
      }
      parts.push(part.subarray());
    }
    return type.toObject(type.decode(Buffer.concat(parts)), { longs: Number, defaults: true });
  }

  // Un pair nous demande notre catalogue : on lui répond.
  async function answer(stream) {
    try {
      const request = await readMessage(stream, Request);
      const query = request.search_request.query.toLowerCase();
      const tracks = getTracks().filter((track) =>
        (track.title + ' ' + track.artist).toLowerCase().includes(query));
      await writeMessage(stream, Response, { search_response: { name: name, songs: tracks.map(trackToSong) } });
    } catch (error) {
      stream.abort(error); // demande incompréhensible ou pair parti
    }
  }

  // Demande tout le catalogue d'un pair (recherche vide).
  async function askCatalogue(id, peerId) {
    const signal = AbortSignal.timeout(ANSWER_TIMEOUT);
    const stream = await node.dialProtocol(peerId, PROTOCOL, { signal: signal });
    signal.addEventListener('abort', () => stream.abort(new Error('pas de réponse')));
    await writeMessage(stream, Request, { search_request: {} });
    const response = await readMessage(stream, Response);
    return {
      id: id,
      name: response.search_response.name || 'Pair ' + id.slice(-8),
      tracks: response.search_response.songs.map(songToTrack),
    };
  }

  // Prévient l'application, seulement si quelque chose a changé.
  function notify() {
    const peers = [...online.values()].sort((a, b) => a.name.localeCompare(b.name));
    const text = JSON.stringify(peers);
    if (!stopped && text !== lastSent) {
      lastSent = text;
      onPeersChanged(peers);
    }
  }

  // Met à jour un pair : il répond, il est en ligne ; sinon on l'oublie jusqu'à ce que mDNS le retrouve.
  async function refreshPeer(id, peerId) {
    try {
      online.set(id, await askCatalogue(id, peerId));
    } catch (error) {
      online.delete(id);
      discovered.delete(id);
      await node.peerStore.delete(peerId).catch(() => {});
    }
    notify();
  }

  async function refreshAll() {
    await Promise.all([...discovered].map(([id, peerId]) => refreshPeer(id, peerId)));
    if (!stopped) {
      timer = setTimeout(refreshAll, REFRESH_DELAY);
    }
  }

  await node.handle(PROTOCOL, answer);
  node.addEventListener('peer:discovery', (event) => {
    const id = event.detail.id.toString();
    if (!discovered.has(id)) {
      discovered.set(id, event.detail.id);
      refreshPeer(id, event.detail.id);
    }
  });
  refreshAll();

  async function stop() {
    stopped = true;
    clearTimeout(timer);
    await node.stop();
    if (sender) {
      sender.destroy();
    }
  }

  return { id: node.peerId.toString(), stop: stop };
}

module.exports = { startNetwork, trackToSong, songToTrack, Request, Response };
