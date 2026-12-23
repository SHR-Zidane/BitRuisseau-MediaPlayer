// Tests de src/identity.js : l'identifiant reste le même d'un lancement à l'autre.
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadPrivateKey } = require('../src/identity');
const { startNetwork } = require('../src/network');

function tempFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bitruisseau-test-')), 'identity.key');
}

// Démarre puis arrête le réseau avec la clé du fichier, et retourne l'identifiant obtenu.
async function launch(filePath) {
  const network = await startNetwork({
    name: 'A', getTracks: () => [], onPeersChanged: () => {},
    serviceTag: '_bitruisseau-identity-' + process.pid + '._udp.local',
    privateKey: await loadPrivateKey(filePath),
  });
  await network.stop();
  return network.id;
}

test("l'identifiant est le même après un redémarrage, et différent avec un autre fichier", async () => {
  const file = tempFile();
  const first = await launch(file);
  assert.strictEqual(await launch(file), first);
  assert.notStrictEqual(await launch(tempFile()), first);
});

test('un fichier de clé abîmé est remplacé par une nouvelle clé', async () => {
  const file = tempFile();
  fs.writeFileSync(file, 'abc');
  const key = await loadPrivateKey(file);
  assert.ok((await loadPrivateKey(file)).equals(key));
});
