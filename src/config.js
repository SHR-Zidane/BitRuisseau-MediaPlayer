// Lecture et écriture du fichier de configuration (la liste des dossiers de musique).
// Le fichier est un simple JSON : { "folders": ["C:\\Users\\...\\Music", ...] }

const fs = require('fs');

// Lit la configuration et indique dans quel cas de démarrage on se trouve :
// - 'first-launch' : le fichier n'existe pas encore (tout premier lancement)
// - 'ok'           : le fichier a été lu correctement
// - 'corrupt'      : le fichier existe mais il est illisible
function loadConfig(filePath) {
  if (!fs.existsSync(filePath)) {
    return { status: 'first-launch', folders: [] };
  }

  try {
    const config = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(config.folders)) {
      throw new Error('la liste des dossiers est absente');
    }
    return { status: 'ok', folders: config.folders };
  } catch (error) {
    return { status: 'corrupt', folders: [], detail: error.message };
  }
}

// Enregistre la liste des dossiers dans le fichier de configuration.
function saveConfig(filePath, folders) {
  fs.writeFileSync(filePath, JSON.stringify({ folders: folders }, null, 2));
}

module.exports = { loadConfig, saveConfig };
