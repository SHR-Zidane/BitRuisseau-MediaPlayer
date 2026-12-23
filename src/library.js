// Recherche des fichiers audio dans les dossiers choisis et lecture de leurs métadonnées.

const fs = require('fs');
const path = require('path');
const musicMetadata = require('music-metadata');

const AUDIO_EXTENSIONS = ['.mp3', '.flac', '.wav', '.ogg', '.m4a'];

// Retourne les chemins de tous les fichiers audio d'un dossier, sous-dossiers compris.
function findAudioFiles(folder) {
  const files = [];
  let entries = [];

  try {
    entries = fs.readdirSync(folder, { withFileTypes: true });
  } catch (error) {
    // Dossier illisible (droits insuffisants par exemple) : on l'ignore.
    return files;
  }

  for (const entry of entries) {
    const fullPath = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      files.push(...findAudioFiles(fullPath));
    } else if (AUDIO_EXTENSIONS.includes(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return files;
}

// Lit les informations d'un morceau. Si une métadonnée manque, on garde la valeur par défaut.
async function readTrack(filePath) {
  const track = {
    path: filePath,
    title: path.basename(filePath),
    artist: 'Artiste inconnu',
    year: null,
    duration: 0, // en secondes
    size: 0, // en octets
  };

  try {
    track.size = fs.statSync(filePath).size;
    const metadata = await musicMetadata.parseFile(filePath);
    track.title = metadata.common.title || track.title;
    track.artist = metadata.common.artist || track.artist;
    track.year = metadata.common.year || null;
    track.duration = metadata.format.duration || 0;
  } catch (error) {
    // Fichier inaccessible, corrompu ou format non reconnu : il reste listé avec les valeurs par défaut.
  }
  return track;
}

// Parcourt tous les dossiers et retourne :
// - folders : pour chaque dossier, s'il existe et combien de morceaux il contient
// - tracks  : la liste de tous les morceaux trouvés
async function scanFolders(folders) {
  const result = { folders: [], tracks: [] };
  const seen = new Set(); // fichiers déjà listés, pour éviter les doublons si un dossier en contient un autre

  for (const folder of folders) {
    if (!fs.existsSync(folder)) {
      result.folders.push({ path: folder, exists: false, count: 0 });
      continue;
    }

    const files = findAudioFiles(folder);
    for (const file of files) {
      if (!seen.has(file)) {
        seen.add(file);
        result.tracks.push(await readTrack(file));
      }
    }
    result.folders.push({ path: folder, exists: true, count: files.length });
  }
  return result;
}

module.exports = { scanFolders, AUDIO_EXTENSIONS };
