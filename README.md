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

En tant qu'utilisateur,

Je veux que l'application gère de manière fluide son tout premier lancement ainsi que ses redémarrages ultérieurs,

Afin de ne pas avoir à reconfigurer l'application à chaque ouverture et de retrouver mon environnement immédiatement.

**Maquette écran d'accueil**

<img width="720" alt="Écran de bienvenue" src="doc/maquettes/bitruisseau-01-premier-lancement.png" />

**Maquette écran affiché au redémarrage**

<img width="720" alt="Bibliothèque" src="doc/maquettes/bitruisseau-04-bibliotheque.png" />

**Maquette erreur au démarrage**

<img width="720" alt="Erreur au démarrage" src="doc/maquettes/bitruisseau-02-erreur-demarrage.png" />

Critères d'acceptation :

- [ ] Au tout premier lancement, je vois l'écran " Bienvenue dans bitRuisseau " qui me demande de choisir mes dossiers de musique. Tant que je n'ai choisi aucun dossier, le bouton " Commencer " est grisé.

- [ ] Après avoir cliqué sur " Commencer ", j'arrive sur l'écran " Mes morceaux " qui liste les morceaux des dossiers choisis.

- [ ] Quand je ferme puis relance l'application, j'arrive directement sur " Mes morceaux " avec les mêmes dossiers qu'avant : l'écran de bienvenue ne s'affiche plus et je n'ai rien à ressaisir.

- [ ] Si mes réglages ne peuvent pas être lus au démarrage, je vois la fenêtre " Impossible de charger vos réglages " qui m'explique que mes fichiers musicaux ne sont pas touchés et me propose " Reconfigurer " (retour à l'écran de bienvenue) ou " Quitter ".

---

## #2 — US #2 - Définition des emplacements locaux

En tant qu' utilisateur,

Je veux pouvoir définir initialement et modifier à tout moment le ou les emplacements de mes dossiers de contenus locaux,

Afin de indiquer à l'application où trouver mes fichiers audio sur mon disque.

**Maquette choix des dossiers à la première configuration**

<img width="720" alt="Écran de bienvenue" src="doc/maquettes/bitruisseau-01-premier-lancement.png" />

**Maquette Paramètres, dossiers locaux**

<img width="720" alt="Paramètres - dossiers locaux" src="doc/maquettes/bitruisseau-03-parametres-dossiers.png" />

Critères d'acceptation :

- [ ] Sur l'écran de bienvenue, un clic sur " + Ajouter un dossier… " ouvre le sélecteur de dossier du système ; le dossier choisi apparaît dans la liste avec le nombre de morceaux trouvés. Je peux en ajouter plusieurs.

- [ ] Dans l'onglet " Paramètres ", je vois la liste de mes dossiers et je peux en ajouter un, en modifier un (" Modifier… ") ou en retirer un (" Retirer "). Retirer un dossier ne supprime aucun fichier de mon disque.

- [ ] Après chaque ajout, modification ou retrait, un bandeau " Bibliothèque mise à jour — N morceaux " s'affiche et l'onglet " Bibliothèque " reflète le changement sans redémarrage.

- [ ] Si un dossier enregistré n'existe plus (ex. clé USB retirée), il reste dans la liste avec la mention " Dossier introuvable ".

---

## #3 — US #3 - Consultation des contenus locaux

En tant qu'utilisateur,

Je veux consulter la liste des fichiers musicaux présents dans mes dossiers locaux avec leurs métadonnées détaillées,

Afin de pouvoir identifier, trier et choisir facilement un média à écouter ou visionner.

**Maquette Bibliothèque**

<img width="720" alt="Bibliothèque" src="doc/maquettes/bitruisseau-04-bibliotheque.png" />

Critères d'acceptation :

- [ ] Dans l'onglet " Bibliothèque ", je vois un tableau avec une ligne par morceau présent dans mes dossiers.
- [ ] Chaque ligne affiche le titre, l'artiste, l'année, la durée (m:ss) et la taille du fichier (en Mo).
- [ ] Un clic sur un en-tête de colonne trie la liste selon cette colonne ; un second clic inverse l'ordre.
- [ ] Si une information manque dans le fichier, je vois le nom du fichier à la place du titre, " Artiste inconnu " à la place de l'artiste et " — " à la place de l'année.
- [ ] Si aucun morceau n'est trouvé, je vois le message " Aucun morceau trouvé — vérifiez vos dossiers dans Paramètres ".

---

## #4 — US #4 - Lecture d’un média local

En tant qu’utilisateur,

Je veux lancer, mettre en pause, avancer/reculer dans la lecture et régler le volume d’un fichier audio local,

Afin de profiter de mes musiques depuis l’application.

**Maquette — Lecteur**

<img width="720" alt="Lecteur" src="doc/maquettes/bitruisseau-lecteur.png" />

Critères d’acceptation :

- [ ] Un double-clic sur un morceau de la Bibliothèque lance sa lecture : l'onglet "Lecteur" affiche son titre et son artiste sous "Lecture en cours" et le morceau est surligné dans la file d'écoute.
- [ ] Pendant la lecture, le bouton central affiche "pause", le curseur de progression avance et le temps écoulé se met à jour chaque seconde à côté de la durée totale. Un clic sur ce bouton suspend la lecture : le son s'arrête, le curseur ne bouge plus et le bouton réaffiche "lecture".
- [ ] Quand je déplace le curseur de progression, la lecture reprend à l'endroit choisi et le temps écoulé affiche la nouvelle position.
- [ ] Quand je déplace le curseur de volume, le son change immédiatement ; curseur tout à gauche, je n'entends plus rien.
- [ ] Un clic sur "suivant" ou "précédent" affiche le titre et l'artiste du morceau suivant ou précédent de la file d'écoute et lance sa lecture.
- [ ] Si le fichier est manquant, corrompu ou dans un format non supporté, je vois le message "Lecture impossible : fichier introuvable" ou "Lecture impossible : format non supporté", suivi du nom du fichier. La lecture ne démarre pas et je peux continuer à utiliser l'application.

---

## #5 — US #5 - Voir les autres auditeurs / musiques disponibles

En tant qu’utilisateur,

Je veux voir la liste des autres utilisateurs/pairs disponibles sur le réseau qui partagent de la musique

Afin de savoir quelles collections musicales sont accessibles.

**Maquette — Pairs**

<img width="720" alt="Pairs" src="doc/maquettes/bitruisseau-05-pairs.png" />

Critères d’acceptation :

- [ ] Dans l'onglet "Pairs", je vois sous "Pairs en ligne" la liste des pairs connectés avec, pour chacun, son nom et le nombre de morceaux qu'il partage.
- [ ] Quand un pair arrive sur le réseau, il apparaît dans la liste en moins de 10 secondes, sans action de ma part ; quand il quitte le réseau, il en disparaît de la même manière. Le compteur "N pairs" en haut à droite suit ces changements.
- [ ] Si aucun pair n'est en ligne, je vois à la place de la liste le message "Aucun pair disponible pour l'instant. La liste se mettra à jour automatiquement."

---

## #6 — US #6 - Consulter les morceaux d'un pair distant

En tant qu’utilisateur,

Je veux parcourir la liste des morceaux partagés par un pair distant,

Afin de découvrir ses sons et choisir ceux que je veux récupérer.

**Maquette — Pairs**

<img width="720" alt="Pairs" src="doc/maquettes/bitruisseau-05-pairs.png" />

Critères d’acceptation :

- [ ] Quand je clique sur un pair dans la liste, son nom s'affiche à droite sous "Morceaux partagés par" avec un tableau de ses morceaux : titre, artiste, durée et taille.
- [ ] Si ce pair se déconnecte pendant que je consulte ses morceaux, le tableau est grisé et je vois le bandeau "[Nom du pair] s'est déconnecté·e. Ses morceaux ne sont plus disponibles." Le pair disparaît de la liste de gauche.

---

## #7 — US #7 - Importer un morceau distant pour écoute hors ligne

En tant qu’utilisateur,

Je veux importer un morceau depuis un pair distant vers mes dossiers musicaux locaux,

Afin de pouvoir l'écouter même si l'autre utilisateur coupe sa session ou n'est plus sur le réseau.

**Maquette — Pairs**

<img width="720" alt="Pairs" src="doc/maquettes/bitruisseau-05-pairs.png" />

Critères d'acceptation :

- [ ] Dans la liste des morceaux d'un pair, chaque ligne a un bouton "Importer". Quand je clique dessus, il est remplacé par une barre de progression avec le pourcentage téléchargé.
- [ ] Quand l'import est terminé, la ligne affiche "Importé" et le morceau apparaît dans l'onglet "Bibliothèque" sans que je doive redémarrer l'application.
- [ ] Si l'import échoue (par exemple parce que le pair s'est déconnecté), la ligne affiche "Échec" avec un lien "Réessayer". Aucun morceau incomplet n'apparaît dans ma Bibliothèque.
- [ ] Une fois le morceau importé, je peux le lire depuis la Bibliothèque même quand le pair n'est plus en ligne.

---

