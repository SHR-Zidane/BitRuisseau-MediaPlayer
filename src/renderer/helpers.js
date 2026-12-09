// Petites fonctions sans lien avec l'affichage : elles reçoivent des valeurs et en retournent.
// Elles sont testées dans tests/helpers.test.js.

// Transforme une durée en secondes en texte "m:ss". Exemple : 224 -> "3:44"
function formatDuration(seconds) {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes + ':' + String(rest).padStart(2, '0');
}

// Transforme une taille en octets en texte lisible. Exemple : 9017754 -> "8,6 Mo"
function formatSize(bytes) {
  // TODO 1 (facile) : retourner la taille en Mo avec une décimale et une virgule.
  //   - 1 Mo = 1024 * 1024 octets
  //   - toFixed(1) garde une décimale, replace('.', ',') met la virgule
  //   - un test t'attend dans tests/helpers.test.js : enlève son "todo" pour l'activer
  const Mo = 1024 * 1024;
  bytes = (bytes / Mo).toFixed(1).replace('.', ',');
  return bytes + ' Mo';
}

// Retourne une copie de la liste triée selon une colonne ('title', 'artist', 'year', 'duration' ou 'size').
function sortTracks(tracks, column) {
  const sorted = [...tracks];
  sorted.sort((a, b) => {
    if (typeof a[column] === 'string') {
      return a[column].localeCompare(b[column], 'fr', { sensitivity: 'base' });
    }
    // Nombres : une année inconnue (null) compte comme 0 et se retrouve en premier.
    return (a[column] || 0) - (b[column] || 0);
  });
  return sorted;
}

// Ce fichier est chargé par la page (balise <script>) et par les tests (require).
// "module" n'existe que dans le second cas.
if (typeof module !== 'undefined') {
  module.exports = { formatDuration, formatSize, sortTracks };
}
