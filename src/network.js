// Partie réseau (US 5 et 6) : découvrir les autres pairs et échanger les catalogues de morceaux.
// - mDNS : trouve les autres applications présentes sur le réseau local
// - QUIC : transporte les échanges (chiffrés)
// - CBOR : format des messages, dont les champs suivent le fichier .proto du groupe

// Nom du protocole : deux applications ne se parlent que si elles utilisent exactement le même.
const PROTOCOL = '/bitruisseau/music/1.0.0';
const REFRESH_DELAY = 3000;    // pause entre deux demandes de catalogue (ms)
const ANSWER_TIMEOUT = 3000;   // sans réponse après ce délai, le pair est considéré comme parti (ms)
const DISCOVERY_DELAY = 5000;  // intervalle entre deux recherches de pairs (ms)
const MAX_MESSAGE_SIZE = 10 * 1024 * 1024; // protège contre un message démesuré (octets)

// Prépare un morceau pour l'envoi. Le chemin complet du fichier n'est jamais partagé.
function trackToSong(track) {
  return {
    title: track.title,
    artist: track.artist,
    length_secs: Math.round(track.duration),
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
  const cbor = await import('cborg');

  const discovered = new Map(); // pairs trouvés par mDNS : id (texte) -> identifiant libp2p
  const online = new Map();     // pairs qui répondent : id (texte) -> { id, name, tracks }
  let lastSent = '[]';
  let timer = null;
  let stopped = false;

  const node = await createLibp2p({
    addresses: { listen: ['/ip4/0.0.0.0/udp/0/quic-v1'] },
    transports: [quic()],
    peerDiscovery: [mdns({ interval: DISCOVERY_DELAY, serviceTag: serviceTag })],
  });

  // Envoie un message puis signale qu'il est complet.
  async function writeMessage(stream, message) {
    if (!stream.send(cbor.encode(message))) {
      await stream.onDrain();
    }
    await stream.close();
  }

  // Lit un message jusqu'à la fin.
  async function readMessage(stream) {
    const parts = [];
    let size = 0;
    for await (const part of stream) {
      size += part.byteLength;
      if (size > MAX_MESSAGE_SIZE) {
        throw new Error('message trop volumineux');
      }
      parts.push(part.subarray());
    }
    return cbor.decode(Buffer.concat(parts));
  }

  // Un pair nous demande notre catalogue : on lui répond.
  async function answer(stream) {
    try {
      const request = await readMessage(stream);
      const query = String(request.search_request.query).toLowerCase();
      const tracks = getTracks().filter((track) =>
        (track.title + ' ' + track.artist).toLowerCase().includes(query));
      await writeMessage(stream, { name: name, search_response: { songs: tracks.map(trackToSong) } });
    } catch (error) {
      stream.abort(error); // demande incompréhensible ou pair parti
    }
  }

  // Demande tout le catalogue d'un pair (recherche vide).
  async function askCatalogue(id, peerId) {
    const signal = AbortSignal.timeout(ANSWER_TIMEOUT);
    const stream = await node.dialProtocol(peerId, PROTOCOL, { signal: signal });
    signal.addEventListener('abort', () => stream.abort(new Error('pas de réponse')));
    await writeMessage(stream, { search_request: { query: '' } });
    const response = await readMessage(stream);
    return {
      id: id,
      name: String(response.name || 'Pair ' + id.slice(-8)),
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
  }

  return { id: node.peerId.toString(), stop: stop };
}

module.exports = { startNetwork, trackToSong, songToTrack };
