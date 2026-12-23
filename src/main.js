// Processus principal d'Electron : il crée la fenêtre et fait tout ce que la page
// n'a pas le droit de faire elle-même (lire le disque, ouvrir le sélecteur de dossier...).

const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { loadConfig, saveConfig } = require('./config');
const { scanFolders } = require('./library');
const { startNetwork } = require('./network');
const { hashFile, saveTrack } = require('./transfer');
const { loadPrivateKey } = require('./identity');

let sharedTracks = []; // morceaux trouvés au dernier scan : c'est le catalogue montré aux autres pairs
let network = null;    // le réseau, une fois démarré
let lastScan = Promise.resolve(); // les scans se suivent : le plus récent a toujours le dernier mot
const knownHashes = new Map();    // empreintes déjà calculées : fichier -> empreinte

// Calcule en arrière-plan l'empreinte des morceaux partagés, sans retarder l'affichage de la bibliothèque.
async function addHashes(tracks) {
  for (const track of tracks) {
    if (tracks !== sharedTracks) {
      return; // un nouveau scan a remplacé cette liste
    }
    try {
      const key = track.path + '|' + track.size + '|' + fs.statSync(track.path).mtimeMs;
      if (!knownHashes.has(key)) {
        knownHashes.set(key, await hashFile(track.path));
      }
      track.hash = knownHashes.get(key);
    } catch (error) {
      // Fichier illisible ou supprimé entre-temps : il reste sans empreinte.
    }
  }
}

// Le fichier de configuration est rangé dans le dossier de données de l'application,
// propre à chaque utilisateur (AppData sous Windows).
function getConfigPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1100,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  window.setMenuBarVisibility(false);
  window.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// --- Demandes envoyées par la page (voir preload.js) ---

ipcMain.handle('get-startup-state', () => {
  return loadConfig(getConfigPath());
});

ipcMain.handle('save-folders', (event, folders) => {
  saveConfig(getConfigPath(), folders);
});

ipcMain.handle('scan-folders', (event, folders) => {
  const scan = lastScan.then(async () => {
    const result = await scanFolders(folders);
    sharedTracks = result.tracks;
    addHashes(sharedTracks);
    return result;
  });
  lastScan = scan.catch(() => {}); // un scan raté ne bloque pas les suivants
  return scan;
});

// Rejoint le réseau. La page le demande seulement une fois l'application configurée :
// rien n'est partagé pendant l'écran de bienvenue. Retourne notre nom et notre identifiant.
ipcMain.handle('start-network', async (event) => {
  const name = os.hostname().replace(/\.local$/, '');
  network = await startNetwork({
    name: name,
    privateKey: await loadPrivateKey(path.join(app.getPath('userData'), 'identity.key')),
    getTracks: () => sharedTracks,
    onPeersChanged: (peers) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('peers-changed', peers);
      }
    },
  });
  return { name: name, id: network.id };
});

// Importe un morceau d'un pair dans le premier dossier de musique disponible.
// importId est choisi par la page : il lui permet de savoir à quelle ligne correspond la progression.
ipcMain.handle('import-track', async (event, importId, peerId, track) => {
  const folder = loadConfig(getConfigPath()).folders.find((path) => fs.existsSync(path));
  if (!folder) {
    throw new Error('aucun dossier de musique disponible');
  }
  await saveTrack(track, network.download(peerId, track), folder, (percent) => {
    if (!event.sender.isDestroyed()) {
      event.sender.send('import-progress', importId, percent);
    }
  });
});

// Prépare la lecture d'un morceau : vérifie que le fichier existe toujours et retourne
// son adresse "file://..." que la balise <audio> de la page sait lire.
ipcMain.handle('get-track-source', (event, filePath) => {
  if (!fs.existsSync(filePath)) {
    return { found: false };
  }
  return { found: true, url: pathToFileURL(filePath).href };
});

// Ouvre le sélecteur de dossier du système. Retourne le chemin choisi, ou null si annulé.
ipcMain.handle('pick-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('quit', () => {
  app.quit();
});

// --- Cycle de vie de l'application ---

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});
