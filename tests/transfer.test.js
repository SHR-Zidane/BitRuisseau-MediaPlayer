// Tests de src/transfer.js et du téléchargement entre deux pairs (US 7).
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { CHUNK_SIZE, readChunk, hashFile, safeFileName, saveTrack } = require('../src/transfer');
const { startNetwork } = require('../src/network');

function tempFolder() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bitruisseau-test-'));
}

test('hashFile calcule une empreinte BLAKE3', async () => {
  const file = path.join(tempFolder(), 'a.mp3');
  fs.writeFileSync(file, 'abc'); // exemple officiel de BLAKE3
  assert.strictEqual(await hashFile(file), '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85');
});

test('readChunk signale le dernier bloc, même si la taille est un multiple exact', async () => {
  const file = path.join(tempFolder(), 'a.mp3');
  fs.writeFileSync(file, Buffer.alloc(CHUNK_SIZE * 2));
  assert.strictEqual((await readChunk(file, 0)).isLast, false);
  assert.strictEqual((await readChunk(file, 1)).isLast, true);
  assert.deepStrictEqual(await readChunk(file, 2), { data: Buffer.alloc(0), isLast: true });
});

test('safeFileName empêche de sortir du dossier et refuse ce qui n\'est pas audio', () => {
  assert.strictEqual(safeFileName('..\\..\\a?.mp3'), 'a_.mp3');
  assert.strictEqual(safeFileName('/etc/b.flac'), 'b.flac');
  assert.throws(() => safeFileName('virus.exe'));
  assert.throws(() => safeFileName(''));
});

test("saveTrack n'écrase pas un fichier existant", async () => {
  const folder = tempFolder();
  fs.writeFileSync(path.join(folder, 'a.mp3'), 'ancien');
  const saved = await saveTrack({ fileName: 'a.mp3', size: 3, hash: '' }, [Buffer.from('abc')], folder, () => {});
  assert.strictEqual(path.basename(saved), 'a (2).mp3');
  assert.strictEqual(fs.readFileSync(path.join(folder, 'a.mp3'), 'utf8'), 'ancien');
});

test('un import incomplet, trop gros ou abîmé ne laisse aucun fichier', async () => {
  const folder = tempFolder();
  const chunks = [Buffer.from('abc')];
  await assert.rejects(saveTrack({ fileName: 'a.mp3', size: 9, hash: '' }, chunks, folder, () => {}), /incomplet/);
  await assert.rejects(saveTrack({ fileName: 'a.mp3', size: 2, hash: '' }, chunks, folder, () => {}), /plus gros/);
  await assert.rejects(saveTrack({ fileName: 'a.mp3', size: 3, hash: 'faux' }, chunks, folder, () => {}), /abîmé/);
  assert.deepStrictEqual(fs.readdirSync(folder), []);
});

test('un morceau de plusieurs blocs est importé à l\'identique depuis un autre pair', async () => {
  const source = path.join(tempFolder(), 'a.mp3');
  const content = crypto.randomBytes(CHUNK_SIZE * 2 + 100);
  fs.writeFileSync(source, content);
  const shared = { path: source, title: 'A', artist: 'B', duration: 1, size: content.length, hash: await hashFile(source) };
  const folder = tempFolder();
  const serviceTag = '_bitruisseau-import-' + process.pid + '._udp.local';

  const b = await startNetwork({ name: 'B', getTracks: () => [shared], onPeersChanged: () => {}, serviceTag });
  let a;
  try {
    const peer = await new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error('pair non trouvé')), 10000).unref();
      startNetwork({
        name: 'A', getTracks: () => [], serviceTag,
        onPeersChanged: (peers) => peers.length > 0 && resolve(peers[0]),
      }).then((network) => { a = network; }, reject);
    });

    const progress = [];
    const saved = await saveTrack(peer.tracks[0], a.download(peer.id, peer.tracks[0]), folder, (percent) => progress.push(percent));
    assert.ok(fs.readFileSync(saved).equals(content));
    assert.strictEqual(progress.length, 3);
    assert.strictEqual(progress.at(-1), 100);

    const unknown = { ...peer.tracks[0], hash: 'inconnu' };
    await assert.rejects(saveTrack(unknown, a.download(peer.id, unknown), folder, () => {}));
    assert.deepStrictEqual(fs.readdirSync(folder), ['a.mp3']);
  } finally {
    await b.stop();
    if (a) {
      await a.stop();
    }
  }
});
