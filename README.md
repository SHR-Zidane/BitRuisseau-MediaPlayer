# BitRuisseau-MediaPlayer

## 1.Introduction 

### Objectifs du projet

**Objectif Produit** : Application de médiathèque P2P audio/vidéo permettant de :
  * Gérer, consulter et lire des fichiers locaux (attributs : Titre, Artiste, Année, Durée, Taille).
  * Explorer les médiathèques distantes sur le réseau.
  * Importer des médias distants en local pour une écoute hors ligne.

**Objectif Pédagogique** : 
  * Code structuré, commenté et testé (unitaires et manuels).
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

- [ ] Lors du tout premier lancement, un écran d'accueil guide l'utilisateur pour initialiser l'application.

- [ ] Lors des redémarrages suivants, l'application charge directement la dernière configuration enregistrée sans étapes superflues.

- [ ] Les erreurs éventuelles au démarrage (ex: fichier de configuration corrompu) sont gérées proprement avec un message clair.

---

## #2 — US #2 - Définition des emplacements locaux

En tant qu' utilisateur,

Je veux pouvoir définir initialement et modifier à tout moment le ou les emplacements de mes dossiers de contenus locaux,

Afin de indiquer à l'application où trouver mes fichiers audio sur mon disque.

Critères d'acceptation :

- [ ] Un sélecteur de dossier permet de spécifier un ou plusieurs répertoires locaux lors de la première configuration.

- [ ] Un menu des paramètres permet d'ajouter, de modifier ou de supprimer des chemins de dossiers après coup.

- [ ] L'application actualise automatiquement la liste des fichiers disponibles dès qu'un emplacement est modifié.

---

## #3 — US #3 - Consultation des contenus locaux

En tant qu'utilisateur,

Je veux consulter la liste des fichiers musicaux présents dans mes dossiers locaux avec leurs métadonnées détaillées,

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

## #4 — US #4 - Lecture d’un média local

En tant qu’utilisateur,

Je veux lancer, mettre en pause, avancer/reculer dans la lecture et régler le volume d’un fichier audio local,

Afin de profiter de mes musiques depuis l’application.

Critères d’acceptation :

- [ ] Un double clic sur une musique lance sa lecture.
- [ ] Les contrôles de base (lecture/pause, barre de progression/curseur, volume, musique suivante/précédente) fonctionnent sans faire planter l’appli.
- [ ] Si un fichier est manquant, corrompu ou dans un format non supporté, un message d’erreur clair s’affiche.

---

## #5 — US #5 - Voir les autres auditeurs / sources musicales disponibles

En tant qu’utilisateur,

Je veux voir la liste des autres utilisateurs/pairs disponibles sur le réseau qui partagent de la musique

Afin de savoir quelles collections musicales sont accessibles.

Critères d’acceptation :

- [ ] La vue dédiée affiche des pairs.
- [ ] La liste s'actualise quand un pair arrive ou quitte le réseau..
- [ ] Si aucun pair n'est disponible, l'interface l'indique clairement.

---

## #6 — US #6 - Consulter les morceaux d'un pair distant

En tant qu’utilisateur,

Je veux parcourir la liste des morceaux partagés par un pair distant,

Afin de découvrir ses sons et choisir ceux que je veux récupérer.

Critères d’acceptation :

- [ ] Sélectionner un pair affiche les morceaux qu'il partage (avec leurs infos utiles comme le titre, l'artiste, la durée, etc.).
- [ ] Si le pair se déconnecte en cours de consultation, un message clair informe l'utilisateur.

---

## #7 — US #7 - Importer un morceau distant pour écoute hors ligne

En tant qu’utilisateur,

Je veux importer un morceau depuis un pair distant vers mes dossiers musicaux locaux,

Afin de pouvoir l'écouter même si l'autre utilisateur coupe sa session ou n'est plus sur le réseau.

Critères d'acceptation :

- [ ] Une action permet d'importer un morceau distant vers un dossier musical local.
- [ ] L'état de l'importation (en cours, réussi ou échoué) est visible.
- [ ] Le morceau importé s'ajoute à la liste locale et reste écoutable hors ligne.

---

