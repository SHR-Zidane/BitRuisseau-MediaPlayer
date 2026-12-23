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

let sharedTracks = []; // morceaux trouvés au dernier scan : c'est le catalogue montré aux autres pairs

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

ipcMain.handle('scan-folders', async (event, folders) => {
  const result = await scanFolders(folders);
  sharedTracks = result.tracks;
  return result;
});

// Rejoint le réseau. La page le demande seulement une fois l'application configurée :
// rien n'est partagé pendant l'écran de bienvenue. Retourne notre nom et notre identifiant.
ipcMain.handle('start-network', async (event) => {
  const name = os.hostname().replace(/\.local$/, '');
  const network = await startNetwork({
    name: name,
    getTracks: () => sharedTracks,
    onPeersChanged: (peers) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('peers-changed', peers);
      }
    },
  });
  return { name: name, id: network.id };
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
