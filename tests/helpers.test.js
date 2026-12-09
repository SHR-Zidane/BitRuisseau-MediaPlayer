// Tests unitaires des fonctions de src/renderer/helpers.js
// Lancer avec : npm test

const test = require('node:test');
const assert = require('node:assert');
const { formatDuration, formatSize, sortTracks } = require('../src/renderer/helpers');

test('formatDuration affiche les minutes et les secondes sur deux chiffres', () => {
  assert.strictEqual(formatDuration(224), '3:44');
  assert.strictEqual(formatDuration(65), '1:05');
  assert.strictEqual(formatDuration(0), '0:00');
});

test('formatDuration arrondit à la seconde', () => {
  assert.strictEqual(formatDuration(59.6), '1:00');
});

// TODO 1 : ce test décrit ce que formatSize doit retourner.
// Une fois la fonction écrite, enlève { todo: true } pour qu'il compte vraiment.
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
