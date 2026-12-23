// Code de la page : il affiche les écrans et réagit aux clics.
// Tout ce qui touche au disque passe par window.api (voir preload.js).

// L'état de la page : tout ce qui est affiché est calculé à partir de ces valeurs.
const state = {
  folders: [],        // chemins des dossiers choisis
  folderInfos: [],    // pour chaque dossier : { path, exists, count }
  tracks: [],         // morceaux trouvés
  sortColumn: 'title',
  sortAscending: true, // true = ordre croissant (▲), false = ordre inversé (▼)
  firstSetup: false,  // true tant que l'écran de bienvenue n'est pas validé
  queue: [],          // file d'écoute : les morceaux de la bibliothèque, dans l'ordre affiché au double-clic
  queueIndex: -1,     // position du morceau en cours dans la file d'écoute (-1 = aucun)
  peers: [],          // pairs en ligne : { id, name, tracks }
  viewedPeer: null,   // pair dont on consulte les morceaux (gardé même s'il se déconnecte)
  imports: new Map(), // imports demandés : identifiant -> { status: 'running', 'done' ou 'failed', percent, error }
  isSeeking: false,   // true pendant que l'utilisateur déplace le curseur de progression
};

// La balise <audio> de l'écran Lecteur : c'est elle qui joue le son.
const audio = document.getElementById('audio');

const COLUMNS = [
  { key: 'title', label: 'Titre' },
  { key: 'artist', label: 'Artiste' },
  { key: 'year', label: 'Année', number: true },
  { key: 'duration', label: 'Durée', number: true },
  { key: 'size', label: 'Taille', number: true },
];

// Crée un élément HTML avec un texte et une classe CSS.
// textContent (et pas innerHTML) : un titre de morceau ne peut pas injecter du HTML.
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className || '';
  return element;
}

// --- Navigation entre les écrans ---

// Affiche un seul écran : 'welcome', 'error', 'library', 'player', 'peers' ou 'settings'.
function showView(name) {
  for (const view of document.querySelectorAll('main')) {
    view.hidden = view.id !== 'view-' + name;
  }
  // Les onglets n'existent que quand l'application est configurée.
  document.getElementById('nav').hidden = name === 'welcome' || name === 'error';
  for (const tab of document.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.dataset.view === name);
  }
  document.getElementById('settings-banner').hidden = true;
}

// --- Affichage ---

// Remplit une liste de dossiers (celle de l'écran de bienvenue ou celle des paramètres).
function renderFolderList(containerId, withModifyButton) {
  const container = document.getElementById(containerId);
  container.replaceChildren();

  if (state.folderInfos.length === 0) {
    container.append(createElement('div', "Aucun dossier pour l'instant", 'row sub'));
    return;
  }

  for (const info of state.folderInfos) {
    const row = createElement('div', '', 'row');
    row.append(createElement('span', info.path, 'path'));

    const right = createElement('span', '', 'row-actions');
    if (info.exists == false) {
      right.append(createElement('span', "Dossier introuvable", 'mono'));
    }
    else {
      right.append(createElement('span', info.count + ' morceaux', 'mono'));
    }

    if (withModifyButton) {
      const modifyButton = createElement('button', 'Modifier…', 'btn small');
      modifyButton.addEventListener('click', () => modifyFolder(info.path));
      right.append(modifyButton);
    }
    const removeButton = createElement('button', 'Retirer', 'btn small');
    removeButton.addEventListener('click', () => removeFolder(info.path));
    right.append(removeButton);

    row.append(right);
    container.append(row);
  }
}

// Remplit le tableau de la bibliothèque.
function renderLibrary() {
  const head = document.getElementById('library-head');
  head.replaceChildren();
  for (const column of COLUMNS) {
    let marker = '';
    if (column.key == state.sortColumn) {
      if (state.sortAscending == true) {
        marker = ' ▲';
      }
      else {
        marker = ' ▼';
      }
    }
    const cell = createElement('th', column.label + marker, column.number ? 'mono number' : 'mono');
    cell.addEventListener('click', () => {
      // Second clic sur la même colonne : on inverse l'ordre. Autre colonne : on repart en croissant.
      if (column.key == state.sortColumn) {
        state.sortAscending = !state.sortAscending;
      }
      else {
        state.sortAscending = true;
      }
      state.sortColumn = column.key;
      renderLibrary();
    });
    head.append(cell);
  }

  const body = document.getElementById('library-body');
  body.replaceChildren();
  const sorted = sortTracks(state.tracks, state.sortColumn);
  if (state.sortAscending == false) {
    sorted.reverse();
  }
  for (let i = 0; i < sorted.length; i++) {
    const track = sorted[i];
    const row = document.createElement('tr');
    // Double-clic : la liste affichée devient la file d'écoute et le morceau est lancé.
    row.addEventListener('dblclick', () => startQueue(sorted, i));
    row.append(createElement('td', track.title));
    row.append(createElement('td', track.artist));
    row.append(createElement('td', track.year || '—', 'number'));
    row.append(createElement('td', formatDuration(track.duration), 'number'));
    row.append(createElement('td', formatSize(track.size), 'number'));
    body.append(row);
  }

  document.getElementById('library-summary').textContent =
    state.tracks.length + ' morceaux · ' + state.folders.length + ' dossiers';
  document.getElementById('library-empty').hidden = state.tracks.length > 0;
}

// --- Lecteur ---

// Remplit la file d'écoute de l'écran Lecteur et surligne le morceau en cours.
function renderQueue() {
  const container = document.getElementById('queue-list');
  container.replaceChildren();

  if (state.queue.length === 0) {
    container.append(createElement('div', 'La file d\'écoute est vide', 'row sub'));
    return;
  }

  for (let i = 0; i < state.queue.length; i++) {
    const track = state.queue[i];
    const row = createElement('div', '', 'row');
    if (i === state.queueIndex) {
      row.classList.add('current');
    }
    row.append(createElement('span', String(i + 1).padStart(2, '0'), 'mono'));

    const names = createElement('span', '');
    names.append(createElement('div', track.title));
    names.append(createElement('div', track.artist, 'artist'));
    row.append(names);

    row.append(createElement('span', formatDuration(track.duration), 'number'));
    row.addEventListener('dblclick', () => playTrack(i));
    container.append(row);
  }
}

// Affiche le morceau en cours (titre, artiste, durée) et remet la progression à zéro.
function renderCurrentTrack() {
  const track = state.queue[state.queueIndex];
  document.getElementById('player-title').textContent = track.title;
  document.getElementById('player-artist').textContent = track.artist;
  showProgress(0, track.duration);

  document.getElementById('player-play').disabled = false;
  document.getElementById('player-previous').disabled = previousIndex(state.queueIndex) === -1;
  document.getElementById('player-next').disabled = nextIndex(state.queueIndex, state.queue.length) === -1;
  renderQueue();
}

// Met à jour le curseur de progression, le temps écoulé et la durée totale (en secondes).
function showProgress(elapsed, total) {
  const progress = document.getElementById('player-progress');
  progress.max = Math.floor(total);
  if (!state.isSeeking) {
    progress.value = elapsed;
  }
  document.getElementById('player-elapsed').textContent = formatDuration(Math.floor(elapsed));
  document.getElementById('player-total').textContent = formatDuration(total);
}

// Le bouton central affiche "pause" pendant la lecture et "lecture" sinon.
function renderPlayButton() {
  const button = document.getElementById('player-play');
  if (audio.paused) {
    button.textContent = '▶';
    button.title = 'lecture';
  } else {
    button.textContent = '❚❚';
    button.title = 'pause';
  }
  button.setAttribute('aria-label', button.title);
}

// Durée du morceau en cours : celle donnée par la balise <audio> si elle la connaît,
// sinon celle lue dans les métadonnées lors du scan.
function currentDuration() {
  if (Number.isFinite(audio.duration)) {
    return audio.duration;
  }
  return state.queue[state.queueIndex].duration;
}

// Arrête complètement le son (la balise <audio> n'a plus de fichier).
function stopAudio() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  renderPlayButton();
}

// Affiche "Lecture impossible : ..." et arrête la lecture. L'application reste utilisable.
function showPlaybackError(reason) {
  const track = state.queue[state.queueIndex];
  stopAudio();
  const message = document.getElementById('player-error');
  message.textContent = playbackErrorMessage(reason, track.path);
  message.hidden = false;
}

// Remplace la file d'écoute par une liste de morceaux et lance celui à la position "index".
function startQueue(tracks, index) {
  state.queue = [...tracks];
  showView('player');
  playTrack(index);
}

// Lance la lecture du morceau à la position "index" de la file d'écoute.
async function playTrack(index) {
  state.queueIndex = index;
  const track = state.queue[index];
  document.getElementById('player-error').hidden = true;
  stopAudio(); // coupe le morceau précédent
  renderCurrentTrack();

  const source = await window.api.getTrackSource(track.path);
  // Si un autre morceau a été demandé entre-temps (clics rapides sur "suivant"), on abandonne celui-ci.
  if (state.queueIndex !== index) {
    return;
  }
  if (!source.found) {
    showPlaybackError('missing');
    return;
  }

  audio.src = source.url;
  try {
    await audio.play();
  } catch (error) {
    // Format non supporté ou fichier corrompu : l'événement "error" de la balise <audio>
    // affiche le message (voir plus bas). Ici on évite seulement une erreur dans la console.
  }
}

// Bouton central : met en pause ou reprend la lecture.
function togglePlay() {
  if (state.queueIndex === -1) {
    return;
  }
  // Plus de fichier chargé (après une erreur) : on retente de lancer le morceau.
  if (!audio.getAttribute('src')) {
    playTrack(state.queueIndex);
  } else if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
}

function playNext() {
  const index = nextIndex(state.queueIndex, state.queue.length);
  if (index !== -1) {
    playTrack(index);
  }
}

function playPrevious() {
  const index = previousIndex(state.queueIndex);
  if (index !== -1) {
    playTrack(index);
  }
}

// --- Pairs ---

// Remplit la liste des pairs en ligne et le compteur en haut à droite.
function renderPeerList() {
  document.getElementById('peer-count').textContent = formatPeerCount(state.peers.length);
  document.getElementById('peers-empty').hidden = state.peers.length > 0;

  const container = document.getElementById('peer-list');
  container.hidden = state.peers.length === 0;
  container.replaceChildren();
  for (const peer of state.peers) {
    const row = createElement('div', '', 'row');
    if (state.viewedPeer && peer.id === state.viewedPeer.id) {
      row.classList.add('current');
    }
    row.append(createElement('b', peer.name));
    row.append(createElement('span', peer.tracks.length + ' morceaux', 'mono'));
    row.addEventListener('click', () => {
      state.viewedPeer = peer;
      renderPeers();
    });
    container.append(row);
  }
}

// Identifiant d'un import : un morceau précis chez un pair précis.
function importIdOf(peer, track) {
  return [peer.id, track.hash, track.fileName, track.size].join('|');
}

// Vrai si un fichier de même nom et de même taille est déjà dans la bibliothèque.
function isInLibrary(track) {
  return state.tracks.some((local) =>
    local.size === track.size && fileNameFromPath(local.path) === track.fileName);
}

// Remplit la case "Import" d'un morceau : bouton, progression, "Importé" ou "Échec".
function renderImportCell(cell, peer, track) {
  const current = state.imports.get(importIdOf(peer, track));
  const isOnline = state.peers.some((other) => other.id === peer.id);
  cell.replaceChildren();

  if (current && current.status === 'running') {
    const bar = document.createElement('progress');
    bar.max = 100;
    bar.value = current.percent;
    cell.append(bar, current.percent + ' %');
  } else if ((current && current.status === 'done') || isInLibrary(track)) {
    cell.append('✓ Importé');
  } else {
    const failed = current && current.status === 'failed';
    const button = createElement('button', failed ? 'Réessayer' : '↓ Importer', failed ? 'link' : 'btn small');
    button.disabled = !isOnline;
    button.addEventListener('click', () => importTrack(peer, track));
    if (failed) {
      const label = createElement('span', '× Échec · ');
      label.title = current.error; // la raison s'affiche au survol
      cell.append(label);
    }
    cell.append(button);
  }
}

// Met à jour la case d'un seul import, si son pair est affiché. On ne redessine pas tout le tableau :
// un clic en cours sur une autre ligne serait perdu.
function updateImport(importId, values) {
  state.imports.set(importId, { ...state.imports.get(importId), ...values });
  const peer = state.viewedPeer;
  const index = peer ? peer.tracks.findIndex((track) => importIdOf(peer, track) === importId) : -1;
  if (index !== -1) {
    renderImportCell(document.getElementById('peer-body').rows[index].lastChild, peer, peer.tracks[index]);
  }
}

// Importe un morceau d'un pair, puis relit les dossiers pour qu'il apparaisse dans la bibliothèque.
async function importTrack(peer, track) {
  const importId = importIdOf(peer, track);
  updateImport(importId, { status: 'running', percent: 0 });
  try {
    await window.api.importTrack(importId, peer.id, track);
    await refresh();
    updateImport(importId, { status: 'done' });
  } catch (error) {
    updateImport(importId, { status: 'failed', error: error.message });
  }
}

// Affiche les morceaux du pair choisi. S'il est parti, le tableau est grisé.
function renderPeerCatalogue() {
  const peer = state.viewedPeer;
  document.getElementById('peer-hint').hidden = peer !== null;
  document.getElementById('peer-catalogue').hidden = peer === null;
  if (peer === null) {
    return;
  }

  document.getElementById('peer-name').textContent = peer.name;
  const body = document.getElementById('peer-body');
  body.replaceChildren();
  for (const track of peer.tracks) {
    const row = document.createElement('tr');
    row.append(createElement('td', track.title));
    row.append(createElement('td', track.artist));
    row.append(createElement('td', formatDuration(track.duration), 'number'));
    row.append(createElement('td', formatSize(track.size), 'number'));
    const importCell = createElement('td', '', 'number');
    renderImportCell(importCell, peer, track);
    row.append(importCell);
    body.append(row);
  }

  const isOnline = state.peers.some((other) => other.id === peer.id);
  document.getElementById('peer-table').classList.toggle('disabled', !isOnline);
  const message = document.getElementById('peer-gone');
  message.textContent = peer.name + " s'est déconnecté·e. Ses morceaux ne sont plus disponibles.";
  message.hidden = isOnline;
}

function renderPeers() {
  renderPeerList();
  renderPeerCatalogue();
}

// Appelée par le processus principal à chaque arrivée, départ ou changement de catalogue.
function updatePeers(peers) {
  state.peers = peers;
  if (state.viewedPeer) {
    state.viewedPeer = peers.find((peer) => peer.id === state.viewedPeer.id) || state.viewedPeer;
  }
  renderPeers();
}

// Rejoint le réseau. En cas d'échec, le reste de l'application continue de fonctionner.
async function joinNetwork() {
  try {
    const me = await window.api.startNetwork();
    document.getElementById('my-name').textContent = me.name;
    document.getElementById('my-id').textContent = me.id;
    document.getElementById('my-identity').hidden = false;
  } catch (error) {
    document.getElementById('peers-empty').textContent = 'Réseau indisponible : ' + error.message;
  }
}

// Relit les dossiers sur le disque puis met à jour tous les écrans.
async function refresh() {
  const result = await window.api.scanFolders(state.folders);
  state.folderInfos = result.folders;
  state.tracks = result.tracks;

  renderFolderList('welcome-folders', false);
  renderFolderList('settings-folders', true);
  renderLibrary();
  document.getElementById('start').disabled = state.folders.length === 0;
}

// --- Actions sur les dossiers ---

// Applique une nouvelle liste de dossiers. Point de passage unique pour ajouter, modifier et retirer.
async function changeFolders(newFolders) {
  state.folders = newFolders;

  // Pendant la première configuration, rien n'est enregistré avant le clic sur "Commencer".
  if (!state.firstSetup) {
    await window.api.saveFolders(state.folders);
  }
  await refresh();

  if (!state.firstSetup) {
    const banner = document.getElementById('settings-banner');
    banner.textContent = 'Bibliothèque mise à jour — ' + state.tracks.length + ' morceaux';
    banner.hidden = false;
  }
}

async function addFolder() {
  const folder = await window.api.pickFolder();
  if (folder && !state.folders.includes(folder)) {
    await changeFolders([...state.folders, folder]);
  }
}

async function modifyFolder(oldFolder) {
  const folder = await window.api.pickFolder();
  if (folder && !state.folders.includes(folder)) {
    await changeFolders(state.folders.map((path) => (path === oldFolder ? folder : path)));
  }
}

async function removeFolder(folder) {
  await changeFolders(state.folders.filter((path) => path !== folder));
}

// --- Démarrage ---

// Lance la configuration initiale (premier lancement, ou après une configuration illisible).
async function startFirstSetup() {
  state.firstSetup = true;
  state.folders = [];
  await refresh();
  showView('welcome');
}

// Choisit l'écran à afficher à l'ouverture de l'application.
async function init() {
  const startup = await window.api.getStartupState();

  if (startup.status === 'corrupt') {
    document.getElementById('error-detail').textContent = 'Détail : config.json — ' + startup.detail;
    showView('error');
  } else if (startup.status === 'first-launch') {
    await startFirstSetup();
  } else {
    state.folders = startup.folders;
    await refresh();
    showView('library');
    joinNetwork();
  }
}

// --- Branchement des boutons ---

for (const button of document.querySelectorAll('.add-folder')) {
  button.addEventListener('click', addFolder);
}

for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => showView(tab.dataset.view));
}

document.getElementById('start').addEventListener('click', async () => {
  await window.api.saveFolders(state.folders);
  state.firstSetup = false;
  showView('library');
  joinNetwork();
});

// Lecteur : boutons et curseurs
document.getElementById('player-play').addEventListener('click', togglePlay);
document.getElementById('player-next').addEventListener('click', playNext);
document.getElementById('player-previous').addEventListener('click', playPrevious);

const progressSlider = document.getElementById('player-progress');
// Pendant le déplacement du curseur, on affiche la position visée sans toucher au son...
progressSlider.addEventListener('input', () => {
  state.isSeeking = true;
  document.getElementById('player-elapsed').textContent = formatDuration(Number(progressSlider.value));
});
// ...et quand le curseur est relâché, la lecture reprend à cet endroit.
progressSlider.addEventListener('change', () => {
  state.isSeeking = false;
  if (audio.getAttribute('src')) {
    audio.currentTime = Number(progressSlider.value);
  }
});

const volumeSlider = document.getElementById('player-volume');
volumeSlider.addEventListener('input', () => {
  audio.volume = Number(volumeSlider.value); // 0 = muet, 1 = volume maximum
});

// Événements envoyés par la balise <audio>
audio.addEventListener('play', renderPlayButton);
audio.addEventListener('pause', renderPlayButton);
audio.addEventListener('loadedmetadata', () => showProgress(audio.currentTime, currentDuration()));
audio.addEventListener('timeupdate', () => showProgress(audio.currentTime, currentDuration()));
audio.addEventListener('ended', playNext);
audio.addEventListener('error', () => {
  // Une balise vidée par stopAudio() ne doit pas afficher d'erreur.
  if (audio.getAttribute('src')) {
    showPlaybackError('unsupported');
  }
});

document.getElementById('reconfigure').addEventListener('click', startFirstSetup);
document.getElementById('quit').addEventListener('click', () => window.api.quit());

for (const id of ['player-play', 'player-previous', 'player-next']) {
  document.getElementById(id).disabled = true; // rien à lire tant qu'aucun morceau n'est choisi
}
window.api.onPeersChanged(updatePeers);
window.api.onImportProgress((importId, percent) => updateImport(importId, { percent: percent }));
renderQueue();
renderPeers();
init();
