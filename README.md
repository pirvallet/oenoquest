# Oenoquest

Apprendre le vin en jouant : un tour de France des vignobles, région par région. La carte se colore à mesure qu'on maîtrise les appellations, et un carnet de route se remplit de cépages et d'anecdotes.

Version 1.0 : la carte de France et ses 13 régions viticoles, toutes jouables, avec les grands crus, les appellations régionales et les classements, quatre modes de jeu (Où est-ce ?, Qui suis-je ?, Dégustation à l'aveugle, De la vigne au verre) et l'Expédition du jour. Le jeu fonctionne sans Internet., treize modes de jeu, dont Questions-réponses, Dégustation inversée, Itinéraire, Relier / l’intrus / la chaîne et Vrai ou idée reçue, Coupe de terrain et Étiquette mystère, le cours « Comment naît un vin » (12 pages), un test de positionnement, des grades et des insignes, et trois paliers par notion (reconnaître, restituer, raisonner)

## Installer l'application (Android)

1. Sur le téléphone, ouvrir la page [Releases](https://github.com/pirvallet/oenoquest/releases/latest) de ce dépôt et télécharger le fichier `Oenoquest-x.y.z.apk`.
2. L'ouvrir. Android demande d'autoriser l'installation depuis le navigateur : accepter, puis « Installer ».
3. Pour une nouvelle version, refaire la même chose : la progression est conservée.

Les données réglementaires (cépages autorisés, couleurs) sont en cours de vérification dans les cahiers des charges de l'INAO. Les aires d'appellation sont approchées par des communes.

## Pour les développeurs

`npm install`, `npm run build`, `npm test`, puis `npm run apk` (Node, Java 21 et le SDK Android). Le jeu est dans `src/template.html`, les données dans `data/` ; `dist/` est produit par le build.

## Sources et licences

- Contours des communes et départements : [france-geojson](https://github.com/gregoiredavid/france-geojson), d'après les données de l'IGN (Licence Ouverte).
- Polices Fraunces et Inter : SIL Open Font License 1.1, voir `licences/`.
