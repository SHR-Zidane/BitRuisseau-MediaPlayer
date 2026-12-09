// Tests unitaires de src/config.js : les trois cas de démarrage de l'US 1.
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadConfig, saveConfig } = require('../src/config');

// Chaque test travaille dans son propre dossier temporaire.
function tempConfigPath() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bitruisseau-test-'));
  return path.join(folder, 'config.json');
}

test('premier lancement : pas de fichier de configuration', () => {
  const result = loadConfig(tempConfigPath());
  assert.strictEqual(result.status, 'first-launch');
  assert.deepStrictEqual(result.folders, []);
});

test('redémarrage : les dossiers enregistrés sont retrouvés', () => {
  const filePath = tempConfigPath();
  saveConfig(filePath, ['C:\\Musique', 'D:\\Albums']);

  const result = loadConfig(filePath);
  assert.strictEqual(result.status, 'ok');
  assert.deepStrictEqual(result.folders, ['C:\\Musique', 'D:\\Albums']);
});

test("fichier illisible : le contenu n'est pas du JSON", () => {
  const filePath = tempConfigPath();
  fs.writeFileSync(filePath, '{ "folders": [');

  const result = loadConfig(filePath);
  assert.strictEqual(result.status, 'corrupt');
  assert.ok(result.detail.length > 0);
});

test('fichier illisible : la liste des dossiers est absente', () => {
  const filePath = tempConfigPath();
  fs.writeFileSync(filePath, '{ "volume": 5 }');

  assert.strictEqual(loadConfig(filePath).status, 'corrupt');
});
