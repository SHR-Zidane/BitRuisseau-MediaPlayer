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
};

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

// Affiche un seul écran : 'welcome', 'error', 'library' ou 'settings'.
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
  for (const track of sorted) {
    const row = document.createElement('tr');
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
});

document.getElementById('reconfigure').addEventListener('click', startFirstSetup);
document.getElementById('quit').addEventListener('click', () => window.api.quit());

init();
