# Oenoquest : contexte du projet pour Claude Code

## L'histoire en bref

Pivi a passé le WSET 2 et veut atteindre un niveau proche du WSET 3 en jouant : savoir parler du vin facilement et comprendre les procédés, sans bullshit. Oenoquest est son jeu, pour lui et quelques amis (pas de Play Store). Le fil narratif : un tour de France du vin, région par région, où la carte se colore à mesure qu'on maîtrise les appellations, et un carnet de route qui se remplit d'anecdotes.

Le document de conception complet est dans Claude (« Appli vin — document de conception »). Ce dossier contient le jeu, qui devient pas à pas la V1 décrite dans ce document : la France entière (13 régions), 5 piliers (terroir, sols, cépages, dégustation, élaboration et étiquettes), 14 modes de jeu, un moteur de répétition espacée, un test de positionnement, des insignes et le cours « Comment naît un vin ». Les 13 régions ont des appellations depuis la 0.6.0 (une région sans appellation apparaîtrait « bientôt » sur la carte, utile pour l'Espagne et l'Italie en V2). En Champagne, faute d'AOC par village, les grands crus (Bouzy, Avize…) sont des entrées à part ; en Alsace, ce sont les AOC Alsace grand cru.

Le projet frère **GéoQuest** (`~/Downloads/geoquest`) a servi de modèle : même architecture (un seul fichier HTML assemblé par `scripts/build.js`), même reconnaissance tolérante des réponses (`norm`, `lev`, `judge`), même zoom sur les cartes, même sauvegarde prévue pour Capacitor. Pour l'application Android, reprendre la démarche de GéoQuest (Capacitor 8, `@capacitor/preferences`, bouton retour, icônes).

Pivi n'est pas développeur. Explique chaque étape en français simple, dis ce que tu vas installer avant de le faire, et guide-le pas à pas pour ce qu'il doit faire lui-même.

## Ce qui existe

```
src/template.html        Le jeu : HTML, CSS et JavaScript
data/regions.txt         13 régions dans l'ordre du tour : id|pays|nom|départements|centre sur la carte|accroche
data/zones.txt           Sous-régions : id|région (id)|nom|sols
data/appellations.txt    205 appellations : id|nom|zone|couleurs|cépages|communes|note|rang (gc = grand cru : son nom ne recouvre pas celui du village sur la carte)
data/regionales.txt      19 appellations régionales (Bourgogne, Côtes du Rhône, Alsace, crémants…) : id|nom|région|couleurs|cépages|note ; pas sur la carte, listées sous la carte de leur région
data/cours.json          Le cours « Comment naît un vin » : 12 pages (7 de tronc commun, 5 méthodes particulières) : titre, schéma (cycle ou flux ; « * » = étape mise en avant, liste = embranchement), l'essentiel, une anecdote, liens (région, appellations, régionales, exercice rouge/blanc)
data/sols.json           10 sols (craie, Kimméridgien, calcaires de la Côte-d'Or, marnes du Lias, éboulis, tuffeau, granite, schiste, graves, moraines) : texte, effet, motif du dessin, famille, appellations (une appellation n'a qu'un sol, vérifié au build)
data/etiquette.json      15 mentions d'étiquette (obligatoires ou facultatives), avec la consigne « Touche… » et l'explication
data/mythes.json         32 affirmations « Vrai ou idée reçue », avec leur explication et une fiche liée (app, cep ou reg)
data/quiz.json           27 questions « Crus et classements » (1855, Saint-Émilion, grands crus, appellations régionales), liées à une fiche
data/cepages.txt         43 cépages : profil, arômes, autres noms, indices de « Qui suis-je ? », anecdote, familles d'arômes (12 familles définies dans scripts/build.js ; « ~ » = secondaire ou avec l'âge)
data/vinification.json   Étapes du vin rouge et du vin blanc, avec une question par étape
data/degustation.json    37 descriptions de dégustation (robe, nez, bouche), leur explication et une grille de référence (acidité 1-3, tanins 0-3, corps 1-3, sucre 0-2, familles d'arômes)
data/raw/                Contours des communes et départements viticoles (52 départements) et de la France, de france-geojson (d'après l'IGN) ; le build ne lit que les départements utiles
scripts/build.js         Assemble template + données + contours + bibliothèques → dist/index.html
tests/smoke.js           Joue chaque mode jusqu'au bout et échoue s'il y a une erreur JavaScript ; captures dans tests/shots/
dist/index.html          Résultat : un seul fichier autonome (~1 Mo), jouable hors ligne. Deux topologies : `topo` (communes, finement simplifiées) et `ftopo` (fond des départements de France, très allégé, qui sert aussi de fond aux cartes de région)
```

Commandes : `npm install`, `npm run build`, puis `npm test`. Le test utilise Google Chrome (chemin Linux ou Mac) ; sinon, `npx playwright install chromium`.

Node.js est dans `~/.local/node/current/bin`, hors du PATH : `export PATH=~/.local/node/current/bin:$PATH`. Ne pas l'installer avec Homebrew (il compile tout, beaucoup trop long sur ce Mac).

Application Android (Capacitor 8, dossier `android/`, identifiant `fr.oenoquest.app`) : `npm run apk` reconstruit le jeu, synchronise et produit `android/app/build/outputs/apk/debug/app-debug.apk`. Il faut `JAVA_HOME=$(/usr/libexec/java_home -v 21)` et `ANDROID_HOME=~/Library/Android/sdk`. `node scripts/icon.js && npm run icons` regénère l'icône (verre grenat) et l'écran de démarrage. `@capacitor/core` est intégré dans `dist/index.html` par le build : sans lui, l'app plante au démarrage. Émulateur pour tester : `A55`. Bouton retour : ferme la fiche, quitte la partie, revient à la carte, et ne ferme l'app que depuis la carte de France.

GitHub : dépôt public https://github.com/pirvallet/oenoquest (code complet). Chaque version = une « release » `vX.Y.Z` avec le fichier `Oenoquest-X.Y.Z.apk` ; les amis l'installent depuis https://github.com/pirvallet/oenoquest/releases/latest. Penser à monter `version` dans `package.json` et `versionCode`/`versionName` dans `android/app/build.gradle`. L'outil `gh` est dans `~/.local/bin`, connecté au compte pirvallet. Pas de version web en ligne pour l'instant (choix de Pivi).

**Règle d'or : on ne modifie jamais `dist/` à la main.** On modifie `src/` ou `data/`, puis on relance build et test.

## Le jeu, en résumé

- **Carte à trois niveaux** : France (les régions jouables en couleur, les autres en pointillé « bientôt » avec leur fiche), puis région (zones avec « x / n maîtrisées »), puis zone (communes et appellations). Toucher une commune ouvre la fiche. Les étiquettes qui se chevauchent n'apparaissent qu'en zoomant ; sur la carte de France, elles se placent automatiquement sans chevauchement. Une région apparaît d'elle-même sur la carte dès qu'elle a des appellations.
- **Une appellation = une ou plusieurs communes** (contours `data/raw`). Approximation volontaire pour le prototype : la vraie aire AOC (parcellaire INAO) viendra plus tard. Une commune peut porter plusieurs appellations (Jongieux et Marestel).
- **Modes** :
  - Où est-ce ? : toucher la commune d'une appellation ; la carte montre la zone et des appellations voisines comme pièges.
  - Qui suis-je ? : indices du plus difficile au plus facile, 40 points puis −10 par indice ; réponse écrite tolérante, avec suggestions.
  - Dégustation à l'aveugle : robe, nez, bouche → choisir le vin parmi 4 (de même couleur si possible), puis l'explication.
  - De la vigne au verre : remettre les étapes dans l'ordre (glisser ou toucher), une question à chaque étape.
  - Questions-réponses : deviner un cépage en posant des questions fermées (couleur, structure, 12 familles d'arômes, 13 régions) ; réponses oui / plutôt oui / plutôt non / non tirées de la grille du cépage ; un cépage reste possible s'il donnerait une réponse de même sens ; 50 points, −4 par question, −10 par mauvaise réponse (3 au plus).
  - Dégustation inversée (expert) : composer la fiche d'un vin (3 familles d'arômes, acidité, tanins, corps, sucre), puis la comparer à la grille de référence ; juste à 60 % = réussi.
  - Itinéraire : du nord au sud, nommer (réponse écrite tolérante) les appellations successives d'une zone (jusqu'à 5 étapes) ; l'étape à nommer est en noir sur la carte. Les grands crus sont écartés, sauf dans les zones qui n'ont presque qu'eux (Alsace, Champagne).
  - Relier, l'intrus, la chaîne : questions générées à partir des liens (appellation → cépage principal, zone, région) ; si la région ne suffit pas (un seul cépage dans le Beaujolais), on cherche dans toute la France.
  - Vrai ou idée reçue : 8 affirmations de `data/mythes.json`.
  - Coupe de terrain : 6 questions, en alternance « sur quel sol pousse X ? » (4 coupes dessinées) et « quelle appellation pousse sur ce sol ? » ; parmi les pièges, au plus un sol de la même famille de roches. Clés de maîtrise `o:` + appellation. La coupe figure aussi sur la fiche des appellations concernées.
  - Étiquette mystère : 3 étiquettes fictives construites à partir d'une appellation (domaine inventé, mentions selon la région : brut et grand cru en Champagne, cépage en Alsace et en Savoie, 62 cl et millésime ancien pour le vin jaune…) ; 3 mentions à toucher, puis une mention facultative ; clés `e:` + mention.
  - Crus et classements : 8 questions à 4 propositions (`data/quiz.json`), avec l'explication et la fiche liée.
  - Expédition : 8 questions mêlées (1 carte, 1 sol, 2 cépages, 1 dégustation, 1 étape, 1 cru ou classement, 1 vrai ou idée reçue), choisies selon la maîtrise.
- **Écrans de jeu** : l'énoncé dans un encadré teinté (`.stem`, avec pictogrammes robe / nez / bouche en dégustation), puis le titre « Ta réponse » et les propositions repérées A, B, C, D (`optsHtml`).
- **Trois paliers** (appellations et cépages, `palierDe(k)`) : reconnaître sous 25 / 100, restituer de 25 à 45, raisonner au-delà ; une erreur fait redescendre la maîtrise, donc le palier. « Où est-ce ? » : 1 toucher la commune, 2 écrire le nom de l'appellation en noir (une appellation sur exactement les mêmes communes est acceptée), 3 « Qu'ont en commun X et Y ? » (même zone, même cépage principal, même sol, aucun ; le partenaire est choisi pour que la réponse soit unique, les sols seulement si les deux en ont un). « Qui suis-je ? » : 1 indices et 4 propositions, 2 indices et réponse écrite, 3 comparer la structure de 4 cépages de même couleur (tanins, acidité ou corps, sur les profils notés sur 5). Le palier atteint s'affiche sur les fiches. Les autres notions (dégustation, sols, étiquettes…) n'ont qu'un palier.
- **Test de positionnement** (bouton sous l'Expédition tant qu'il n'a pas été fait, et dans les Jeux) : 15 questions sur les cinq piliers (terroir, cépages, dégustation, sols, élaboration et étiquettes) ; chaque pilier commence au niveau 1 (appellations célèbres, `CELEBRES`) et monte ou descend d'un cran selon la réponse. Une bonne réponse vaut son niveau ; résultat en % (débutant, initié, confirmé, avancé), conseils de modes pour les deux piliers les plus faibles. Si le terroir ou les cépages dépassent 67 %, les appellations célèbres et leurs cépages sont marqués « vus » (révision dans 4 jours), jamais « maîtrisés ». Résultat : `S.opt.place`.
- **Grades et insignes** (en tête du Carnet) : grade selon le nombre de notions maîtrisées (Apprenti 0, Curieux 10, Caviste 30, Sommelier 70, Chef sommelier 150, Maître de chai 250). 12 insignes (premier verre, régularité, sans faute, positionné, cours, puis un par type de notion, à paliers bronze / argent / or) et 13 insignes de région (« Le tour de France » : bronze quand tout est vu, argent à la moitié maîtrisée, or quand tout est maîtrisé). Les nouveaux s'affichent en fin de partie (`S.opt.ins`, `S.opt.parties`, `S.opt.jours`, `S.opt.parfait`).
- **Maîtrise** (répétition espacée inspirée de FSRS) : chaque notion (`a:` appellation, `c:` cépage, `d:` dégustation, `v:` vinification, `s:` étape) a une fiche `S.k[clé] = {s, iv, due, last, n, lap}` : maîtrise de 0 à 100, intervalle en jours, prochaine révision. Une bonne réponse allonge l'intervalle (davantage si le souvenir était fragile), une erreur le raccourcit et remet la notion en révision. Une seule progression par jour et par notion. Maîtrisé = 70 / 100 (retenu une dizaine de jours, environ 5 bonnes réponses espacées). Tirage (`pickW`) : 60 % de révisions échues, 30 % de nouveautés proches de ce qu'on connaît, 10 % de défis ; la part de nouveautés s'ajuste au taux de réussite récent (`S.ema`) pour viser environ 80 %.
- **Le cours « Comment naît un vin »** (onglet Jeux, en tête) : un sommaire, puis une page par étape qu'on fait glisser du doigt (gauche pour avancer, droite pour revenir) ou avec Précédent / Suivant. Chaque page : un schéma, l'essentiel, une anecdote, des liens vers la carte de la région et les fiches, et pour le rouge et le blanc un bouton qui lance « De la vigne au verre ». Les fiches d'appellation et les vues de région renvoient vers les pages du cours qui les citent. Pages lues : `S.opt.coursVu`.
- **Carnet** : cépages, anecdotes débloquées en jouant, étapes du vin.
- **Sauvegarde** : `localStorage` sous la clé `oenoquest` (`k`, `anec`, `opt`, `ema`), copiée dans `@capacitor/preferences` sur Android. Les sauvegardes de la 0.1 (`m`, `d`, `seen`) sont converties automatiquement (`migrate`), et le test le vérifie.

## Choix délibérés (à conserver)

- Design minimaliste et moderne, fond blanc, gris légèrement chauds, accent grenat `#7a1f2b`. Fraunces pour les titres, Inter pour le reste.
- Une donnée incertaine reste vide plutôt que fausse (ex. sols des vallées de Haute-Savoie). Les données réglementaires (cépages autorisés, couleurs) devront être vérifiées dans les cahiers des charges de l'INAO, avec le lien sur chaque fiche.
- Pas d'IA dans l'application en V1. Un module de réponses libres corrigées par l'API Claude est prévu en V2.
- Interface en français ; dans les listes à puces destinées à Pivi, chaque élément commence par une majuscule.

## Retours de Pivi sur le prototype (à traiter)

- ~~Lisibilité des écrans de jeu~~ : fait en 0.2.0 (encadré teinté, pictogrammes, « Ta réponse »).
- ~~Nouveau mode « Questions-réponses »~~ (fait en 0.8.0 pour les cépages ; les vins et les régions pourront suivre) : le joueur pose des questions fermées pour identifier un cépage ou une région (« Rouge ? », « Tannique ? », « Fruits rouges ? »). L'app répond oui, plutôt oui, plutôt non ou non. Sans IA : ajouter à chaque cépage et à chaque vin une grille de caractéristiques (couleur, acidité, tanins, corps, familles d'arômes, région, élevage). Le joueur choisit ses questions dans une liste ; les candidats encore possibles se réduisent ; moins de questions = plus de points. C'est ainsi qu'on guide un ami moins connaisseur en dégustation.
- ~~Nouveau mode « Dégustation inversée » (expert)~~ (fait en 0.8.0) : on donne le vin, le joueur compose sa fiche en choisissant des descripteurs, puis la compare à la fiche de référence.
- ~~Le cours « Comment naît un vin »~~ (fait en 0.10.0) : un parcours transverse, page par page, qu'on fait défiler d'un geste (droite pour avancer, gauche pour revenir), avec un schéma, l'essentiel et une anecdote à chaque étape. Tronc commun (vigne, vendange, rouge, blanc, rosé, élevage, bouteille), puis méthodes particulières reliées à leur région : méthode traditionnelle (Champagne, crémants), vin jaune sous voile (Jura), macération carbonique (Beaujolais), mutage (vins doux naturels), pourriture noble (Sauternes). Le jeu « De la vigne au verre » devient l'exercice de ce cours.

## Feuille de route de la V1 (validée par Pivi le 19/12/2026, un APK publié à la fin de chaque lot)

1. ~~Le socle~~ : fait en 0.2.0 (carte de France à 13 régions, moteur de maîtrise sur 100 avec révisions, données pays > région > zone, lisibilité, 4 propositions en dégustation).
2. **Le contenu France** (en cours) : fait en 0.3.0 (Jura, Beaujolais, vallée du Rhône) en 0.4.0 (Provence, Corse, Languedoc-Roussillon) en 0.5.0 (Bordeaux, Sud-Ouest) et en 0.6.0 (Loire, Champagne, Alsace) : les 13 régions sont jouables. 0.7.0 : grands crus de Bourgogne, appellations régionales, mode « Crus et classements ». Reste : les liens INAO. Le site de l'INAO protège ses fiches produits par un CAPTCHA : ne pas le contourner. Pour vérifier les noms, utiliser le référentiel officiel des produits SIQO de l'INAO sur data.gouv.fr (CSV, colonnes appellation / denomination / produit) : toutes les appellations du jeu y ont été vérifiées en 0.7.0. Règles suivies : vérifier chaque nom de commune dans `data/raw` avant de l'écrire (les fusions de communes changent les noms, et l'article est omis : « Étoile », « Castellet », « Baux-de-Provence ») ; vérification : `node scripts/communes.js "dép:Commune;…"` ; les appellations régionales qui couvrent toute une région (Bourgogne, Côtes du Rhône, Crémant du Jura…) ne sont pas encore placées sur la carte, faute de pouvoir les rattacher à quelques communes ; les liens INAO restent à ajouter en vérifiant chaque adresse (ne pas les deviner). Objectif d'ensemble : les appellations des 13 régions (jusqu'aux crus en Bourgogne, à Bordeaux et en Champagne), environ 40 cépages, les sols, le lien vers le cahier des charges INAO sur chaque fiche, des anecdotes. Région par région. Les contours de communes sont déjà dans `data/raw`.
3. ~~Jeux de déduction et de liens~~ : faits en 0.8.0 (Questions-réponses, Dégustation inversée) et en 0.9.0 (Itinéraire, Relier / l'intrus / la chaîne, Vrai ou idée reçue).
4. ~~Sols, étiquettes et cours~~ : cours « Comment naît un vin » fait en 0.10.0, Coupe de terrain et Étiquette mystère en 0.11.0.
5. ~~Finitions~~ : test de positionnement, insignes et grades en 0.12.0 ; trois paliers par notion en 1.0.0. **La V1 est terminée (1.0.0).** Reste du lot 2 : les liens INAO sur chaque fiche.

Ensuite (V2, ne pas faire sans accord) : Espagne et Italie, puis le reste du monde ; « Le chai » (simulateur) ; réponses libres avec l'API Claude ; accords mets-vins et millésimes.
