// Transfert des fichiers audio entre pairs (US 7) : lecture par blocs, empreinte et enregistrement.

const fs = require('fs');
const path = require('path');
const { AUDIO_EXTENSIONS } = require('./library');

const CHUNK_SIZE = 256 * 1024; // taille d'un bloc (octets), la même que dans les autres applications du groupe

// Lit un bloc d'un fichier. Après la fin du fichier, le bloc est vide.
async function readChunk(filePath, index) {
  const file = await fs.promises.open(filePath, 'r');
  try {
    const { size } = await file.stat();
    const start = index * CHUNK_SIZE;
    const data = Buffer.alloc(Math.max(0, Math.min(CHUNK_SIZE, size - start)));
    await file.read(data, 0, data.length, start);
    return { data: data, isLast: start + CHUNK_SIZE >= size };
  } finally {
    await file.close();
  }
}

// Calcule l'empreinte BLAKE3 d'un fichier : deux fichiers identiques ont la même.
async function hashFile(filePath) {
  const { blake3 } = await import('@noble/hashes/blake3.js');
  const hash = blake3.create();
  for await (const part of fs.createReadStream(filePath)) {
    hash.update(part);
  }
  return Buffer.from(hash.digest()).toString('hex');
}

// Rend sûr un nom de fichier reçu d'un autre programme : sans dossier ni caractère interdit.
// Exemple : "..\\..\\a?.mp3" -> "a_.mp3"
function safeFileName(name) {
  const fileName = name.split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g, '_');
  if (!AUDIO_EXTENSIONS.includes(path.extname(fileName).toLowerCase())) {
    throw new Error("ce n'est pas un fichier audio");
  }
  return fileName;
}

// Trouve un nom libre pour ne jamais écraser un fichier : "a.mp3", puis "a (2).mp3"...
function findFreePath(folder, fileName) {
  const { name, ext } = path.parse(fileName);
  let filePath = path.join(folder, fileName);
  for (let i = 2; fs.existsSync(filePath) || fs.existsSync(filePath + '.part'); i++) {
    filePath = path.join(folder, name + ' (' + i + ')' + ext);
  }
  return filePath;
}

// Enregistre un morceau reçu bloc par bloc et retourne son chemin.
// Il est écrit dans un fichier ".part", que la bibliothèque ignore, et renommé seulement s'il est complet.
// - track      : morceau annoncé par le pair { fileName, size, hash }
// - chunks     : les blocs, dans l'ordre
// - onProgress : fonction appelée avec le pourcentage reçu
async function saveTrack(track, chunks, folder, onProgress) {
  const finalPath = findFreePath(folder, safeFileName(track.fileName));
  const partPath = finalPath + '.part';
  const file = fs.openSync(partPath, 'wx');
  let received = 0;

  try {
    try {
      for await (const chunk of chunks) {
        received += chunk.length;
        if (received > track.size) {
          throw new Error('fichier plus gros que prévu');
        }
        fs.writeSync(file, chunk);
        onProgress(Math.floor((received / track.size) * 100));
      }
    } finally {
      fs.closeSync(file);
    }
    if (received !== track.size) {
      throw new Error('fichier incomplet');
    }
    if (track.hash && await hashFile(partPath) !== track.hash) {
      throw new Error('fichier abîmé pendant le transfert');
    }
    fs.renameSync(partPath, finalPath);
  } catch (error) {
    fs.rmSync(partPath, { force: true });
    throw error;
  }
  return finalPath;
}

module.exports = { CHUNK_SIZE, readChunk, hashFile, safeFileName, saveTrack };
