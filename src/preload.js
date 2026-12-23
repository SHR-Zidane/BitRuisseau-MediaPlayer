// Pont entre la page et le processus principal.
// Seules les fonctions listées ici sont accessibles depuis la page, via window.api.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getStartupState: () => ipcRenderer.invoke('get-startup-state'),
  saveFolders: (folders) => ipcRenderer.invoke('save-folders', folders),
  scanFolders: (folders) => ipcRenderer.invoke('scan-folders', folders),
  getTrackSource: (filePath) => ipcRenderer.invoke('get-track-source', filePath),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  startNetwork: () => ipcRenderer.invoke('start-network'),
  onPeersChanged: (callback) => ipcRenderer.on('peers-changed', (event, peers) => callback(peers)),
  importTrack: (importId, peerId, track) => ipcRenderer.invoke('import-track', importId, peerId, track),
  onImportProgress: (callback) => ipcRenderer.on('import-progress', (event, importId, percent) => callback(importId, percent)),
  quit: () => ipcRenderer.invoke('quit'),
});
