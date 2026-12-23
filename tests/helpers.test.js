// Tests unitaires des fonctions de src/renderer/helpers.js
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const {
  formatDuration, formatSize, sortTracks,
  fileNameFromPath, nextIndex, previousIndex, formatPeerCount, playbackErrorMessage,
} = require('../src/renderer/helpers');

test('formatDuration affiche les minutes et les secondes sur deux chiffres', () => {
  assert.strictEqual(formatDuration(224), '3:44');
  assert.strictEqual(formatDuration(65), '1:05');
  assert.strictEqual(formatDuration(0), '0:00');
});

test('formatDuration arrondit à la seconde', () => {
  assert.strictEqual(formatDuration(59.6), '1:00');
});

test('formatSize affiche la taille en Mo avec une virgule', () => {
  assert.strictEqual(formatSize(1024 * 1024), '1,0 Mo');
  assert.strictEqual(formatSize(9017754), '8,6 Mo');
});

test('sortTracks trie les textes sans tenir compte des majuscules ni des accents', () => {
  const tracks = [{ title: 'mexico' }, { title: 'Kalash' }, { title: 'Été' }];
  const sorted = sortTracks(tracks, 'title');
  assert.deepStrictEqual(sorted.map((track) => track.title), ['Été', 'Kalash', 'mexico']);
});

test('sortTracks trie les nombres et place les années inconnues en premier', () => {
  const tracks = [{ year: 2019 }, { year: null }, { year: 2012 }];
  const sorted = sortTracks(tracks, 'year');
  assert.deepStrictEqual(sorted.map((track) => track.year), [null, 2012, 2019]);
});

test('sortTracks ne modifie pas la liste reçue', () => {
  const tracks = [{ title: 'b' }, { title: 'a' }];
  sortTracks(tracks, 'title');
  assert.strictEqual(tracks[0].title, 'b');
});

test('fileNameFromPath garde seulement le nom du fichier (Windows et macOS)', () => {
  assert.strictEqual(fileNameFromPath('C:\\Musique\\Rap\\kalash.mp3'), 'kalash.mp3');
  assert.strictEqual(fileNameFromPath('/Users/moi/Musique/mexico.flac'), 'mexico.flac');
});

test('nextIndex retourne le morceau suivant, ou -1 à la fin de la file', () => {
  assert.strictEqual(nextIndex(0, 3), 1);
  assert.strictEqual(nextIndex(2, 3), -1);
});

test('previousIndex retourne le morceau précédent, ou -1 au début de la file', () => {
  assert.strictEqual(previousIndex(2), 1);
  assert.strictEqual(previousIndex(0), -1);
});

test('formatPeerCount accorde le mot "pair"', () => {
  assert.strictEqual(formatPeerCount(0), '0 pair');
  assert.strictEqual(formatPeerCount(1), '1 pair');
  assert.strictEqual(formatPeerCount(3), '3 pairs');
});

test('playbackErrorMessage indique la cause puis le nom du fichier', () => {
  assert.strictEqual(
    playbackErrorMessage('missing', 'C:\\Musique\\kalash.mp3'),
    'Lecture impossible : fichier introuvable — kalash.mp3'
  );
  assert.strictEqual(
    playbackErrorMessage('unsupported', '/Musique/abime.wav'),
    'Lecture impossible : format non supporté — abime.wav'
  );
});
