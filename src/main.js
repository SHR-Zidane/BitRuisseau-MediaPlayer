// Processus principal d'Electron : il crée la fenêtre et fait tout ce que la page
// n'a pas le droit de faire elle-même (lire le disque, ouvrir le sélecteur de dossier...).

const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { loadConfig, saveConfig } = require('./config');
const { scanFolders } = require('./library');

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
  return scanFolders(folders);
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
