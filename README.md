# Site de quiz

Matières proposées : STAPS (disponible), Génie bio et Ingémédia son (bientôt).

## Parcours

- **Participant** : choisir la matière → écrire son prénom → répondre muscle par muscle (Précédent / Suivant, « Voir le squelette entier » pour une vue générale) → relire → « Enregistrer mes réponses » → « Merci d'avoir répondu. » Le PC est ensuite bloqué sur cet écran jusqu'à une réinitialisation par l'admin.
- **Admin** : choisir la matière → écrire `admin` à la place du prénom → tableau des participations (mis à jour toutes les 4 s) → « Lancer le diapo des réponses » (muscle par muscle, réponses de chaque participant, bouton pour afficher la bonne réponse, flèches ← → du clavier, scores à la fin) ou « Réinitialiser les participations ».
- Un PC bloqué peut quand même ouvrir l'admin en ajoutant `#admin` à la fin de l'adresse.

## Où sont enregistrées les réponses

Le mode est choisi automatiquement (`js/storage.js`) :

1. **Page publiée sur claude.ai** : base de données intégrée à la page, rien à configurer. Chaque PC doit être connecté à un compte Claude autorisé à écrire (le compte du propriétaire, ou un compte invité comme éditeur).
2. **Site hébergé ailleurs (GitHub Pages, Netlify…)** : renseigner une Firebase Realtime Database dans `js/config.js`.
3. **Rien de configuré** : mode local, les réponses restent sur le PC (pratique pour tester).

### Configurer Firebase (option 2)

1. Sur https://console.firebase.google.com, créer un projet (gratuit).
2. Menu *Build → Realtime Database → Créer une base de données*, région Europe, démarrer en **mode test**.
3. Copier l'adresse affichée (ex. `https://mon-quiz-default-rtdb.europe-west1.firebasedatabase.app`) dans `js/config.js`, champ `firebaseUrl`.
4. Onglet *Règles*, remplacer par :
   ```json
   { "rules": { "quiz": { ".read": true, ".write": true } } }
   ```
   Attention : toute personne qui connaît l'adresse peut lire ou effacer les réponses. C'est suffisant pour un jeu en classe, pas pour des données sensibles.

### Mettre le site sur GitHub Pages

Créer un dépôt, y déposer tous les fichiers (en gardant les dossiers), puis *Settings → Pages → Deploy from a branch → main / root*.

## Ajouter un jeu pour une autre matière

1. Créer `js/quizzes/geniebio.js` (ou `ingemedia.js`) en suivant l'interface de `js/quizzes/staps.js` : `count`, `prompt`, `itemLabel`, `mount(el)`, `show(el, i, full, animate)`, `check(i, texte)`, `answer(i)`.
2. L'ajouter dans `index.html` avant `js/app.js`. Le bouton de la matière s'active tout seul.

## Charte graphique « Le vrai du faux »

- Couleurs : rose `#fd4980`, violet `#8858f0`, noir `#161616`, blanc `#ffffff`.
- Polices (`fonts/`), toutes dérivées de Frusy Regular et Frusy Line Regular :
  - les fichiers d'origine n'ont pas d'accents (é s'affiche e) : `tools/accents.py` les ajoute ;
  - `tools/align_line.py` cale Frusy Line sur Frusy Regular pour superposer le trait noir (avec les contre-formes) sur le remplissage couleur ;
  - `tools/make_read.py` fabrique `frusy-read.ttf` (Frusy avec les contre-formes découpées) pour le texte courant.
  - Outils : `pip install fonttools shapely`.
- Effets : lettres « autocollant », animations papier (filtres feTurbulence + feDisplacementMap dans `index.html`), cartes de transition plein écran comme « manche 1 » et « démasqué ! ».

## Fichiers

- `index.html`, `style.css` : écrans et mise en page.
- `js/app.js` : navigation, quiz, admin et diapo.
- `js/storage.js`, `js/config.js` : enregistrement des réponses.
- `js/skeleton.js` : dessin du squelette et des muscles.
- `js/quizzes/staps.js` : les 6 muscles et la correction (accents, majuscules et petites fautes tolérés).

## Cache des navigateurs

Chaque fichier est appelé avec `?v=AAAAMMJJHHMM` dans `index.html` (et les polices dans `style.css`). Après une modification, change ce numéro partout pour que les navigateurs rechargent les nouveaux fichiers.
