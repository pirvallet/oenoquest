# Oenoquest : contexte du projet pour Claude Code

## L'histoire en bref

Pivi a passé le WSET 2 et veut atteindre un niveau proche du WSET 3 en jouant : savoir parler du vin facilement et comprendre les procédés, sans bullshit. Oenoquest est son jeu, pour lui et quelques amis (pas de Play Store). Le fil narratif : un tour de France du vin, région par région, où la carte se colore à mesure qu'on maîtrise les appellations, et un carnet de route qui se remplit d'anecdotes.

Le document de conception complet est dans Claude (« Appli vin — document de conception »). Ce dossier contient le **prototype web** : deux régions pilotes (Bourgogne, Savoie), quatre modes de jeu et l'Expédition.

Le projet frère **GéoQuest** (`~/Downloads/geoquest`) a servi de modèle : même architecture (un seul fichier HTML assemblé par `scripts/build.js`), même reconnaissance tolérante des réponses (`norm`, `lev`, `judge`), même zoom sur les cartes, même sauvegarde prévue pour Capacitor. Pour l'application Android, reprendre la démarche de GéoQuest (Capacitor 8, `@capacitor/preferences`, bouton retour, icônes).

Pivi n'est pas développeur. Explique chaque étape en français simple, dis ce que tu vas installer avant de le faire, et guide-le pas à pas pour ce qu'il doit faire lui-même.

## Ce qui existe

```
src/template.html        Le jeu : HTML, CSS et JavaScript
data/zones.txt           Sous-régions : id|région|nom|sols
data/appellations.txt    58 appellations : id|nom|zone|couleurs|cépages|communes|note
data/cepages.txt         11 cépages : profil, arômes, autres noms, indices de « Qui suis-je ? », anecdote
data/vinification.json   Étapes du vin rouge et du vin blanc, avec une question par étape
data/degustation.json    10 descriptions de dégustation (robe, nez, bouche) et leur explication
data/raw/                Contours des communes et départements (france-geojson, d'après l'IGN)
scripts/build.js         Assemble template + données + contours + bibliothèques → dist/index.html
tests/smoke.js           Joue chaque mode jusqu'au bout et échoue s'il y a une erreur JavaScript ; captures dans tests/shots/
dist/index.html          Résultat : un seul fichier autonome (~490 Ko), jouable hors ligne
```

Commandes : `npm install`, `npm run build`, puis `npm test`. Le test utilise Google Chrome (chemin Linux ou Mac) ; sinon, `npx playwright install chromium`.

Node.js est dans `~/.local/node/current/bin`, hors du PATH : `export PATH=~/.local/node/current/bin:$PATH`. Ne pas l'installer avec Homebrew (il compile tout, beaucoup trop long sur ce Mac).

Application Android (Capacitor 8, dossier `android/`, identifiant `fr.oenoquest.app`) : `npm run apk` reconstruit le jeu, synchronise et produit `android/app/build/outputs/apk/debug/app-debug.apk`. Il faut `JAVA_HOME=$(/usr/libexec/java_home -v 21)` et `ANDROID_HOME=~/Library/Android/sdk`. `node scripts/icon.js && npm run icons` regénère l'icône (verre grenat) et l'écran de démarrage. `@capacitor/core` est intégré dans `dist/index.html` par le build : sans lui, l'app plante au démarrage. Émulateur pour tester : `A55`. Bouton retour : ferme la fiche, quitte la partie, revient à la carte, et ne ferme l'app que depuis la vue d'ensemble.

GitHub : dépôt public https://github.com/pirvallet/oenoquest (code complet). Chaque version = une « release » `vX.Y.Z` avec le fichier `Oenoquest-X.Y.Z.apk` ; les amis l'installent depuis https://github.com/pirvallet/oenoquest/releases/latest. Penser à monter `version` dans `package.json` et `versionCode`/`versionName` dans `android/app/build.gradle`. L'outil `gh` est dans `~/.local/bin`, connecté au compte pirvallet. Pas de version web en ligne pour l'instant (choix de Pivi).

**Règle d'or : on ne modifie jamais `dist/` à la main.** On modifie `src/` ou `data/`, puis on relance build et test.

## Le jeu, en résumé

- **Carte** : Bourgogne et Savoie. Vue d'ensemble par zones (nom + « x / n maîtrisées »), puis vue d'une zone avec les communes et leurs appellations. Toucher une commune ouvre la fiche. Les étiquettes qui se chevauchent n'apparaissent qu'en zoomant.
- **Une appellation = une ou plusieurs communes** (contours `data/raw`). Approximation volontaire pour le prototype : la vraie aire AOC (parcellaire INAO) viendra plus tard. Une commune peut porter plusieurs appellations (Jongieux et Marestel).
- **Modes** :
  - Où est-ce ? : toucher la commune d'une appellation ; la carte montre la zone et des appellations voisines comme pièges.
  - Qui suis-je ? : indices du plus difficile au plus facile, 40 points puis −10 par indice ; réponse écrite tolérante, avec suggestions.
  - Dégustation à l'aveugle : robe, nez, bouche → choisir le vin parmi 4 de même couleur, puis l'explication.
  - De la vigne au verre : remettre les étapes dans l'ordre (glisser ou toucher), une question à chaque étape.
  - Expédition : 8 questions mêlées (3 cartes, 2 cépages, 2 dégustations, 1 étape), choisies selon la maîtrise.
- **Maîtrise** : chaque notion (`a:` appellation, `c:` cépage, `d:` dégustation, `v:` vinification, `s:` étape) a un niveau de 0 à 5. Il monte d'au plus 1 par jour, baisse de 1 en cas d'erreur. Maîtrisé = 3 ou plus. Le tirage favorise ce qui est mal connu.
- **Carnet** : cépages, anecdotes débloquées en jouant, étapes du vin.
- **Sauvegarde** : `localStorage` sous la clé `oenoquest` (`m`, `d`, `seen`, `anec`, `opt`) ; `@capacitor/preferences` est déjà prévu dans le code pour l'application.

## Choix délibérés (à conserver)

- Design minimaliste et moderne, fond blanc, gris légèrement chauds, accent grenat `#7a1f2b`. Fraunces pour les titres, Inter pour le reste.
- Une donnée incertaine reste vide plutôt que fausse (ex. sols des vallées de Haute-Savoie). Les données réglementaires (cépages autorisés, couleurs) devront être vérifiées dans les cahiers des charges de l'INAO, avec le lien sur chaque fiche.
- Pas d'IA dans l'application en V1. Un module de réponses libres corrigées par l'API Claude est prévu en V2.
- Interface en français ; dans les listes à puces destinées à Pivi, chaque élément commence par une majuscule.

## Retours de Pivi sur le prototype (à traiter)

- **Lisibilité des écrans de jeu** : dans « Dégustation à l'aveugle », on distingue mal la fiche (robe, nez, bouche) des propositions de réponse. La fiche doit prendre un fond teinté et des pictogrammes, et les propositions venir ensuite sous un titre « Ta réponse ». Revoir les autres écrans dans le même esprit.
- **Nouveau mode « Questions-réponses »** : le joueur pose des questions fermées pour identifier un cépage ou une région (« Rouge ? », « Tannique ? », « Fruits rouges ? »). L'app répond oui, plutôt oui, plutôt non ou non. Sans IA : ajouter à chaque cépage et à chaque vin une grille de caractéristiques (couleur, acidité, tanins, corps, familles d'arômes, région, élevage). Le joueur choisit ses questions dans une liste ; les candidats encore possibles se réduisent ; moins de questions = plus de points. C'est ainsi qu'on guide un ami moins connaisseur en dégustation.
- **Nouveau mode « Dégustation inversée » (expert)** : on donne le vin, le joueur compose sa fiche en choisissant des descripteurs, puis la compare à la fiche de référence.
- **Le cours « Comment naît un vin »** : un parcours transverse, page par page, qu'on fait défiler d'un geste (droite pour avancer, gauche pour revenir), avec un schéma, l'essentiel et une anecdote à chaque étape. Tronc commun (vigne, vendange, rouge, blanc, rosé, élevage, bouteille), puis méthodes particulières reliées à leur région : méthode traditionnelle (Champagne, crémants), vin jaune sous voile (Jura), macération carbonique (Beaujolais), mutage (vins doux naturels), pourriture noble (Sauternes). Le jeu « De la vigne au verre » devient l'exercice de ce cours.

## Étapes suivantes (ne pas faire sans accord)

1. Traiter les retours ci-dessus dans la version web, puis faire tester à Pivi.
2. ~~Application Android avec Capacitor, hébergée sur GitHub~~ : fait, version 0.1.0 publiée le 19/12/2026, avant les retours ci-dessus (choix de Pivi).
3. Toute la France (13 régions), sols en mode « coupe de terrain », étiquette mystère, itinéraire, vrai ou idée reçue.
4. Espagne et Italie, puis le reste du monde ; « Le chai » (simulateur) ; réponses libres avec l'API Claude.
