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

// Retourne le nom du fichier à la fin d'un chemin (séparateurs Windows "\" ou macOS/Linux "/").
// Exemple : "C:\Musique\kalash.mp3" -> "kalash.mp3"
function fileNameFromPath(filePath) {
  const parts = filePath.split(/[\\/]/);
  return parts[parts.length - 1];
}

// Position du morceau suivant dans la file d'écoute, ou -1 s'il n'y en a pas.
function nextIndex(index, queueLength) {
  if (index + 1 < queueLength) {
    return index + 1;
  }
  return -1;
}

// Position du morceau précédent dans la file d'écoute, ou -1 s'il n'y en a pas.
function previousIndex(index) {
  if (index > 0) {
    return index - 1;
  }
  return -1;
}

// Texte du compteur de pairs. Exemples : "0 pair", "1 pair", "3 pairs"
function formatPeerCount(count) {
  return count + (count > 1 ? ' pairs' : ' pair');
}

// Message affiché quand un morceau ne peut pas être lu.
// reason vaut 'missing' (fichier introuvable) ou 'unsupported' (fichier corrompu ou format non supporté).
function playbackErrorMessage(reason, filePath) {
  let cause = 'format non supporté';
  if (reason === 'missing') {
    cause = 'fichier introuvable';
  }
  return 'Lecture impossible : ' + cause + ' — ' + fileNameFromPath(filePath);
}

// Ce fichier est chargé par la page (balise <script>) et par les tests (require).
// "module" n'existe que dans le second cas.
if (typeof module !== 'undefined') {
  module.exports = {
    formatDuration, formatSize, sortTracks,
    fileNameFromPath, nextIndex, previousIndex, formatPeerCount, playbackErrorMessage,
  };
}
