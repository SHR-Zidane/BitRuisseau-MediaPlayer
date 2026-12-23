// Clé privée de l'application : notre identifiant sur le réseau en est déduit.
// Elle est enregistrée pour garder le même identifiant à chaque lancement. Elle ne doit jamais être partagée.

const fs = require('fs');

// Lit la clé enregistrée. Si le fichier n'existe pas ou est abîmé, crée une nouvelle clé et l'enregistre.
async function loadPrivateKey(filePath) {
  const { generateKeyPair, privateKeyFromProtobuf, privateKeyToProtobuf } = await import('@libp2p/crypto/keys');

  if (fs.existsSync(filePath)) {
    const bytes = fs.readFileSync(filePath);
    try {
      return privateKeyFromProtobuf(bytes);
    } catch (error) {
      // Contenu illisible : la clé est perdue, on en crée une autre ci-dessous.
    }
  }

  const privateKey = await generateKeyPair('Ed25519');
  fs.writeFileSync(filePath, privateKeyToProtobuf(privateKey), { mode: 0o600 });
  return privateKey;
}

module.exports = { loadPrivateKey };
