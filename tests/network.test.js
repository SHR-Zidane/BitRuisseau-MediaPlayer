// Tests de src/network.js : échange de catalogues entre pairs (US 5 et 6).
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const { startNetwork, trackToSong, songToTrack, Request, Response } = require('../src/network');

const TRACK = { path: '/Users/moi/Musique/a.mp3', title: 'Alpha', artist: 'Zoe', year: 2019, duration: 30.4, size: 1000 };

// Attend qu'une condition soit vraie, avec un délai maximum.
async function waitFor(condition, timeout) {
  const end = Date.now() + timeout;
  while (!condition()) {
    assert.ok(Date.now() < end, 'délai de ' + timeout + ' ms dépassé');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

test('trackToSong ne partage pas le chemin du fichier', () => {
  assert.deepStrictEqual(trackToSong(TRACK), {
    hash: '', title: 'Alpha', artist: 'Zoe', length_secs: 30, file_name: 'a.mp3', size_bytes: 1000,
  });
});

test('les messages ont le format Protobuf attendu par les autres applications', () => {
  // Octets reçus d'une autre application du groupe pour une recherche vide.
  assert.strictEqual(Buffer.from(Request.encode({ search_request: {} }).finish()).toString('hex'), '0a00');
  // SearchResponse : songs = 1 (dont title = 2), name = 2.
  const bytes = Response.encode({ search_response: { name: 'B', songs: [{ title: 'A' }] } }).finish();
  assert.strictEqual(Buffer.from(bytes).toString('hex'), '0a080a03120141120142');
});

test('songToTrack remplace les informations manquantes', () => {
  assert.deepStrictEqual(songToTrack({ file_name: 'a.mp3' }), {
    title: 'a.mp3', artist: 'Artiste inconnu', duration: 0, size: 0, fileName: 'a.mp3', hash: '',
  });
});

test('deux pairs se découvrent, échangent leur catalogue, puis le départ est vu en moins de 10 s', async () => {
  const serviceTag = '_bitruisseau-test-' + process.pid + '._udp.local';
  let seenByA = [];
  let tracksOfB = [TRACK];
  const a = await startNetwork({ name: 'A', getTracks: () => [], onPeersChanged: (peers) => { seenByA = peers; }, serviceTag });
  const b = await startNetwork({ name: 'B', getTracks: () => tracksOfB, onPeersChanged: () => {}, serviceTag });

  try {
    await waitFor(() => seenByA.length === 1, 10000);
    assert.strictEqual(seenByA[0].name, 'B');
    assert.strictEqual(seenByA[0].id, b.id);
    assert.deepStrictEqual(seenByA[0].tracks, [{ title: 'Alpha', artist: 'Zoe', duration: 30, size: 1000, fileName: 'a.mp3', hash: '' }]);

    tracksOfB = [TRACK, { ...TRACK, title: 'Beta' }];
    await waitFor(() => seenByA[0].tracks.length === 2, 10000);

    await b.stop();
    await waitFor(() => seenByA.length === 0, 10000);
  } finally {
    await a.stop();
    await b.stop();
  }
});
