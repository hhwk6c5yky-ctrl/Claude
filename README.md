# Mnémo : flashcards à répétition espacée

Mnémo est une appli de flashcards qui fonctionne dans le navigateur, sur téléphone comme sur ordinateur, même hors connexion. Elle reprend la méthode d'Anki (répétition espacée et mémoire active) et permet d'importer ses sets Quizlet.

## Ce que fait l'appli

- **Répétition espacée** avec FSRS, l'algorithme moderne d'Anki. Après chaque carte, tu indiques si tu as répondu *À revoir*, *Difficile*, *Correct* ou *Facile*. Mnémo estime ta mémoire de chaque carte et la fait revenir juste avant que tu risques de l'oublier. Chaque bouton affiche le délai correspondant.
- **Mémoire active** : tu cherches la réponse avant de la voir. Tu peux aussi l'écrire au clavier : l'appli la vérifie, en tolérant les majuscules, une faute de frappe ou un accent oublié (elle te le signale quand même).
- **Photos au recto et/ou au verso** : prends une photo, choisis une image de la galerie ou colle une capture d'écran (Ctrl + V sur ordinateur). Les images sont redimensionnées et compressées automatiquement. Touche une image pendant la révision pour l'agrandir.
- **Maths et alphabet grec** : un clavier « Symboles » (lettres grecques, opérations, ensembles, exposants et indices, géométrie) s'ouvre sous chaque champ, y compris pour écrire une réponse. Les formules s'écrivent entre deux `$` comme dans Anki : `$\frac{1}{2}$`, `$x^2$`, `$\sqrt{2}$`, ou `$$…$$` pour une formule centrée. Elles s'affichent avec KaTeX, livré avec l'appli (marche hors connexion), et un aperçu apparaît pendant la saisie. En mode écriture, `α` est accepté pour une réponse écrite `$\alpha$`.
- **Import Quizlet** : colle le texte exporté par Quizlet. Les séparateurs sont détectés automatiquement et un aperçu montre les cartes avant l'import. Les fichiers texte d'Anki et les CSV marchent aussi.
- **Entraînement libre** (comme Quizlet) : retourner les cartes, écrire la réponse ou QCM, dans un sens ou dans l'autre. Les cartes ratées reviennent jusqu'à ce qu'elles soient sues. Ce mode ne modifie pas ton planning de révision.
- **Annuler** la dernière réponse en cas d'erreur de doigt, **modifier** une carte en pleine révision.
- **Sauvegarde** de tous tes paquets, images et progression comprises, dans un fichier `.json`, pour ne rien perdre ou passer sur un autre appareil.
- Thème clair ou sombre, raccourcis clavier (`Espace` pour la réponse, `1` à `4` pour noter, `Z` pour annuler).

Tes données restent sur ton appareil (stockage du navigateur). Il n'y a ni compte ni serveur.

## Le héros : niveaux, succès, spécialisations, boss

Mnémo a un habillage de grimoire médiéval (pierre, bois, parchemin ; le violet est réservé à la magie) et un héros à faire progresser. Le but reste d'**apprendre vite et durablement**, pas de passer des heures sur l'appli :

- **XP** : 10 par carte à revoir bien répondue (3 si tu te trompes), 1 seulement si tu revois la même carte le même jour, +50 le jour où tu es à jour. L'entraînement libre rapporte 1 XP par carte, 40 au plus par jour.
- **Niveaux et titres** (Apprenti, Novice, Initié… Sage légendaire), qui débloquent des objets.
- **38 succès** en 7 catégories (régularité, savoir, maîtrise, création, spécialisation, combat, niveaux), de bronze à légendaire. Certains donnent des objets.
- **Héros personnalisable** : teint, cheveux, coiffe, tenue, cape, objet en main, familier, aura (49 objets dessinés).
- **Spécialisations** : chaque dossier peut avoir une matière (maths, physique-chimie, SI, français, anglais, informatique). Ses révisions font monter le rang dans cette matière (Adepte, Expert, Maître), avec une tenue, un objet et une coiffe propres à chaque matière.
- **Boss** : un événement rare, une semaine au moins entre deux (une chance sur quatre par jour ensuite, forcément au bout de deux semaines), choisi selon ton niveau. Ils ne prennent des dégâts que via les cartes à revoir, leurs PV sont calés sur ton nombre habituel de révisions par jour (de 1,2 jour de travail pour le Gobelin à 2,8 pour le Dragon des Concours) et ils s'enfuient au bout de 4 jours. Chacun laisse deux objets (1re et 2e victoire).
- Les célébrations attendent la fin de la séance pour ne pas couper la concentration. Tout se désactive dans **Réglages**, ainsi que le style (Grimoire ou Bristol sobre).

La progression se synchronise entre appareils avec le reste (claude.ai ou dépôt GitHub) : chaque appareil a ses propres compteurs, la fusion ne perd rien.

## Importer un set Quizlet

1. Ouvre **quizlet.com** dans un navigateur. L'export n'existe pas dans l'appli mobile Quizlet ; sur téléphone, demande la « version pour ordinateur » du site.
2. Ouvre ton set, appuie sur **⋯** puis **Exporter**.
3. Garde les réglages par défaut (**Tabulation** entre terme et définition, **Nouvelle ligne** entre les cartes) et appuie sur **Copier le texte**.
4. Dans Mnémo : bouton **Importer** (flèche vers le bas, en haut de l'accueil), colle le texte, vérifie l'aperçu, donne un nom au paquet et valide.

Si tes définitions font plusieurs lignes, choisis dans Quizlet un séparateur personnalisé entre les cartes (par exemple `###`) et indique le même dans Mnémo.

Quizlet n'exporte pas les images. Après l'import, ouvre une carte pour lui ajouter sa photo.

## Mettre l'appli en ligne (pour l'utiliser sur ton téléphone)

L'appli est un simple site statique : pas besoin de serveur ni de compilation.

**Avec GitHub Pages**

1. Sur GitHub, ouvre le dépôt → **Settings** → **Pages**.
2. Dans **Build and deployment**, choisis **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
3. Au bout d'une minute, l'adresse du site s'affiche en haut de cette page (du type `https://<ton-pseudo>.github.io/<nom-du-depot>/`).

GitHub Pages est gratuit pour un dépôt **public**. Pour un dépôt privé, il faut GitHub Pro, offert aux lycéens et étudiants avec le [GitHub Student Developer Pack](https://education.github.com/pack).

**Sans GitHub** : n'importe quel hébergeur de site statique convient (par exemple Netlify Drop : on glisse le dossier du projet dans la page et on obtient une adresse).

### Installer sur l'écran d'accueil

- **iPhone (Safari)** : bouton Partager → **Sur l'écran d'accueil**. C'est important sur iPhone : sans ça, Safari peut effacer les données d'un site qu'on n'a pas ouvert depuis plusieurs semaines.
- **Android (Chrome)** : menu ⋮ → **Installer l'application**.

Une fois installée, l'appli s'ouvre en plein écran et marche sans connexion.

## Synchroniser téléphone et ordinateur

**Sur le site GitHub Pages**, Mnémo peut ranger tes cartes dans un dépôt GitHub **privé** :

1. Crée un dépôt privé (par exemple `mnemo-donnees`) sur [github.com/new](https://github.com/new), en cochant *Add a README file*.
2. Crée une clé d'accès sur [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) : *Only select repositories* → ton dépôt, puis *Contents : Read and write*. Garde la clé (`github_pat_…`) en lieu sûr.
3. Dans Mnémo, **Réglages → Synchroniser avec GitHub** : indique le dépôt et colle la clé. Fais pareil sur ton autre appareil.

Les changements partent quelques secondes après chaque modification ; ceux des autres appareils arrivent en moins d'une minute. Si une carte est modifiée sur deux appareils, la modification la plus récente l'emporte. La clé n'a accès qu'à ce dépôt ; **Déconnecter cet appareil** l'efface.

**Dans la version claude.ai**, rien à configurer : les cartes sont enregistrées dans ton compte Claude et apparaissent sur tous les appareils où tu ouvres le lien avec le même compte.

## Sauvegarder ses cartes

Les cartes sont stockées dans le navigateur de l'appareil. Pense à faire régulièrement **Réglages → Tout sauvegarder** : tu obtiens un fichier `.json` à garder dans tes fichiers ou sur un cloud. **Restaurer une sauvegarde** le recharge sur n'importe quel appareil.

## Comment marche la répétition espacée

Mnémo utilise **FSRS** (Free Spaced Repetition Scheduler, version 6), l'algorithme moderne d'Anki. Pour chaque carte, il suit deux grandeurs :

- la **stabilité** : le nombre de jours au bout desquels tu as encore 90 % de chances de te souvenir de la carte ;
- la **difficulté**, de 1 à 10, qui ajuste la vitesse à laquelle la stabilité grandit.

À chaque réponse, FSRS met à jour ces deux valeurs et fait revenir la carte quand la probabilité de t'en souvenir descend à la **rétention visée** (90 % par défaut, réglable de 80 à 95 % dans Réglages). Une carte facile s'espace vite ; une carte souvent oubliée revient plus souvent.

| Exemple (rétention 90 %) | Intervalles successifs |
| --- | --- |
| Nouvelle carte, toujours *Correct* | 10 min → 2 j → 11 j → 46 j → 163 j |
| Un oubli au 3e passage | 10 min → 2 j → 11 j → *oubli* (10 min) → 2 j → 5 j → 12 j |
| Première réponse *Facile* | 8 j → 39 j → … |

Les nouvelles cartes passent d'abord par des étapes courtes (1 min, 10 min), et une carte oubliée repasse par une étape de 10 min. Une journée de révision commence à 4 h du matin. Chaque paquet a une limite de nouvelles cartes par jour (20 par défaut, menu ⋯ du paquet) ; à la fin d'une séance, tu peux en étudier 10 de plus.

Les calculs sont identiques à ceux de [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), la bibliothèque de référence du projet FSRS : les tests le vérifient. L'ancien algorithme d'Anki, **SM-2**, reste disponible dans Réglages. Les cartes déjà révisées avec SM-2 continuent sans repartir de zéro.

## Pour les développeurs

Aucune dépendance : HTML, CSS et modules JavaScript natifs.

```sh
# lancer en local (les modules ES ne marchent pas en file://)
python3 -m http.server 8000
# puis ouvrir http://localhost:8000

# tests unitaires (Node 18 ou plus)
npm test
```

| Fichier | Rôle |
| --- | --- |
| `js/srs.js` | Planification des cartes (étapes, FSRS ou SM-2) |
| `js/fsrs.js` | Modèle de mémoire FSRS-6 (fonctions pures) |
| `js/game.js` | Règles du jeu : XP, niveaux, succès, objets, boss, fusion entre appareils (fonctions pures) |
| `js/game-store.js` | Progression du héros sur l'appareil et lien avec les révisions |
| `js/art.js` | Assemblage SVG du héros, des équipements, des boss et des emblèmes |
| `art/` | Planches WebP des personnages, objets et illustrations hors connexion |
| `js/session.js` | File d'attente d'une séance : nouvelles cartes, apprentissage, révisions, annulation |
| `js/importer.js` | Lecture du texte Quizlet / Anki / CSV |
| `js/answer.js` | Vérification des réponses écrites |
| `js/math.js` | Formules : détection des `$…$`, rendu KaTeX, conversion en texte |
| `js/symbols.js` | Clavier de symboles (grec, maths) |
| `js/sync-plan.js` | Fusion entre copie locale et copie distante (la plus récente gagne) |
| `js/sync.js` | Synchronisation : version claude.ai, ou dépôt GitHub sinon |
| `js/sync-github.js` | Synchronisation par un dépôt GitHub privé (API Contents) |
| `vendor/katex/` | KaTeX 0.16.11 (licence MIT) |
| `js/db.js` | Stockage IndexedDB (paquets, cartes, images, historique) |
| `js/images.js` | Redimensionnement et compression des photos |
| `js/backup.js` | Sauvegarde et restauration au format JSON |
| `js/views/` | Écrans de l'appli |
| `sw.js` | Service worker (fonctionnement hors connexion) |

Quand tu modifies un fichier de l'appli, change `VERSION` dans `sw.js` pour que les appareils qui l'ont installée récupèrent la nouvelle version.
