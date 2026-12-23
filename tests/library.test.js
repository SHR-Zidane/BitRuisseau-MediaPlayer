// Tests unitaires de src/library.js : la recherche des morceaux dans les dossiers.
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { scanFolders } = require('../src/library');

function tempFolder() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bitruisseau-test-'));
}

test("un morceau n'est listé qu'une fois si un dossier en contient un autre", async () => {
  const folder = tempFolder();
  const subFolder = path.join(folder, 'sub');
  fs.mkdirSync(subFolder);
  fs.writeFileSync(path.join(subFolder, 'a.mp3'), 'abc');

  const result = await scanFolders([folder, subFolder]);
  assert.strictEqual(result.tracks.length, 1);
  assert.strictEqual(result.tracks[0].size, 3);
});

test('un lien cassé ne bloque pas la lecture des autres morceaux', async () => {
  const folder = tempFolder();
  fs.writeFileSync(path.join(folder, 'ok.mp3'), 'abc');
  fs.symlinkSync(path.join(folder, 'absent.mp3'), path.join(folder, 'casse.mp3'));

  const result = await scanFolders([folder]);
  assert.strictEqual(result.tracks.length, 2);
});
