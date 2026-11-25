# BitRuisseau-MediaPlayer

## 1.Introduction 

### Objectifs du projet

**Objectif Produit** : Application de médiathèque P2P audio/vidéo permettant de :
  * Gérer, consulter et lire des fichiers locaux (attributs : Titre, Artiste, Année, Durée, Taille).
  * Explorer les médiathèques distantes sur le réseau.
  * Importer des médias distants en local pour une écoute hors ligne.

**Objectif Pédagogique** : 
  * Code C# structuré, commenté et testé (unitaires et manuels).
  * Analyses UX/UI pour les modes *Standalone* et *Connecté*.
  * Suivi rigoureux (GitHub, Marketplace, journal de travail).
  * Travail d'équipe
  * Concevoir des livraisons qui suivent la structure demandée
  * Trouver un bon équilibre sur l'utilisation de l'IA
  * Analyse fonctionnelle en tant que user story
  * Tenir un journal de travail

### Analyse fonctionnelle

## #1 — US #1 - Gestion du démarrage de l'application

En tant qu' utilisateur,

Je veux que l'application gère de manière fluide son tout premier lancement ainsi que ses redémarrages ultérieurs,

Afin de ne pas avoir à reconfigurer l'application à chaque ouverture et de retrouver mon environnement immédiatement.

<img width="1440" height="1100" alt="bitruisseau-lecteur" src="https://github.com/user-attachments/assets/72f10b29-c5c1-495a-b21d-3874b42a109c" />

Critères d'acceptation :

- [ ] Lors du tout premier lancement, un écran d'accueil ou un assistant guide l'utilisateur pour initialiser l'application.

- [ ] Lors des redémarrages suivants, l'application charge directement la dernière configuration enregistrée sans étapes superflues.

- [ ] Les erreurs éventuelles au démarrage (ex: fichier de configuration corrompu) sont gérées proprement avec un message clair.

---

## #2 — US #2 - Définition des emplacements locaux

En tant qu' utilisateur,

Je veux pouvoir définir initialement et modifier à tout moment le ou les emplacements de mes dossiers de contenus locaux,

Afin de indiquer à l'application où trouver mes fichiers audio et vidéo sur mon disque.

Critères d'acceptation :

- [ ] Un sélecteur de dossier permet de spécifier un ou plusieurs répertoires locaux lors de la première configuration.

- [ ] Un menu des paramètres permet d'ajouter, de modifier ou de supprimer des chemins de dossiers après coup.

- [ ] L'application actualise automatiquement la liste des fichiers disponibles dès qu'un emplacement est modifié.

---

## #3 — US #3 - Consultation des contenus locaux

En tant qu'utilisateur,

Je veux consulter la liste des fichiers multimédias présents dans mes dossiers locaux avec leurs métadonnées détaillées,

Afin de pouvoir identifier, trier et choisir facilement un média à écouter ou visionner.

Critères d'acceptation :
- [ ] Les fichiers présents dans les dossiers locaux sont listés clairement dans l'interface.   
- [ ] Chaque élément affiche obligatoirement les attributs suivants :   
Le Titre  
L'Artiste
L'Année
La Durée
La Taille du fichier

---
