// Assemble Oenoquest : données + contours + bibliothèques + gabarit -> un seul fichier HTML (dist/index.html)
const fs = require('fs');
const path = require('path');
const topojson = require('topojson-server');
const topoS = require('topojson-simplify');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lines = f => rd(f).split('\n').filter(l => l.trim() && !l.startsWith('#'));
const normName = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

// --- Données de jeu : pays > région > zone > appellation ---
const regions = lines('data/regions.txt').map((l, i) => {
  const [id, pays, nom, deps, centre, accroche] = l.split('|');
  return { id, pays, nom, ordre: i + 1, deps: deps.split(','), centre: centre.split(',').map(Number), accroche: accroche || '' };
});
const RBY = Object.fromEntries(regions.map(r => [r.id, r]));
const zones = lines('data/zones.txt').map(l => { const [id, region, nom, sol] = l.split('|'); if (!RBY[region]) throw new Error('région inconnue : ' + region); return { id, region, nom, sol: sol || '' }; });
const ZBY = Object.fromEntries(zones.map(z => [z.id, z]));
// Familles d'arômes, communes à Questions-réponses et à la Dégustation inversée
const fams = [
  ['agrumes', 'Agrumes', 'citron, pamplemousse'], ['verger', 'Fruits du verger', 'pomme, poire, coing'], ['noyau', 'Fruits à noyau', 'pêche, abricot'],
  ['exotique', 'Fruits exotiques', 'litchi, ananas, mangue'], ['rouges', 'Fruits rouges', 'fraise, framboise, cerise'], ['noirs', 'Fruits noirs', 'mûre, cassis, prune'],
  ['floral', 'Fleurs', 'violette, rose, fleurs blanches'], ['vegetal', 'Végétal', 'herbe, buis, poivron, garrigue'], ['epices', 'Épices', 'poivre, réglisse, épices douces'],
  ['mineral', 'Minéral', 'pierre à fusil, notes iodées'], ['elevage', 'Notes d\'élevage', 'beurre, brioche, boisé, grillé'], ['evolue', 'Notes d\'évolution', 'miel, fruits secs, sous-bois, cuir'],
].map(([id, nom, ex]) => ({ id, nom, ex }));
const FBY = Object.fromEntries(fams.map(x => [x.id, x]));
const cepages = lines('data/cepages.txt').map(l => {
  const [id, nom, couleur, ac, tan, corps, aj, ae, alias, indices, savez, fam] = l.split('|');
  const fams = (fam || '').split(',').filter(Boolean);
  for (const x of fams) if (!FBY[x.replace('~', '')]) throw new Error('famille d\'arômes inconnue : ' + x + ' (' + nom + ')');
  if (!fams.some(x => !x.startsWith('~'))) throw new Error('cépage sans famille d\'arômes : ' + nom);
  return { id, nom, couleur, ac: +ac, tan: +tan, corps: +corps, aj, ae, alias: alias ? alias.split(',').map(s => s.trim()) : [], indices: indices.split(';'), savez, fam: fams };
});
const CBY = Object.fromEntries(cepages.map(c => [c.id, c]));
const apps = lines('data/appellations.txt').map(l => {
  const [id, nom, zone, couleurs, ceps, communes, note, rang] = l.split('|');
  if (!ZBY[zone]) throw new Error('zone inconnue : ' + zone);
  for (const c of ceps.split(',')) if (!CBY[c]) throw new Error('cépage inconnu : ' + c + ' (' + nom + ')');
  return { id, nom, zone, region: ZBY[zone].region, couleurs: couleurs.split(''), ceps: ceps.split(','), communes: communes.split(';'), note: (note || '').trim(), rang: (rang || '').trim() };
});
for (const a of apps) if (apps.filter(b => b.id === a.id).length > 1) throw new Error('identifiant en double : ' + a.id);
// Appellations régionales : sans commune, rattachées à une région
const regionales = lines('data/regionales.txt').map(l => {
  const [id, nom, region, couleurs, ceps, note] = l.split('|');
  if (!RBY[region]) throw new Error('région inconnue : ' + region);
  for (const c of ceps.split(',')) if (!CBY[c]) throw new Error('cépage inconnu : ' + c + ' (' + nom + ')');
  if (apps.find(a => a.id === id)) throw new Error('identifiant déjà pris : ' + id);
  return { id, nom, region, couleurs: couleurs.split(''), ceps: ceps.split(','), note: (note || '').trim() };
});
// Vrai ou idée reçue
const mythes = JSON.parse(rd('data/mythes.json'));
for (const m of mythes) {
  if (typeof m.vrai !== 'boolean' || !m.t || !m.texte) throw new Error('mythe incomplet : ' + m.id);
  if (m.app && !apps.find(a => a.id === m.app)) throw new Error('mythe : appellation ' + m.app);
  if (m.cep && !CBY[m.cep]) throw new Error('mythe : cépage ' + m.cep);
  if (m.reg && !regionales.find(a => a.id === m.reg)) throw new Error('mythe : appellation régionale ' + m.reg);
}
// Questions sur les crus et les classements
const quiz = JSON.parse(rd('data/quiz.json'));
for (const q of quiz) {
  if (q.region !== 'france' && !RBY[q.region]) throw new Error('quiz : région ' + q.region);
  if (q.app && !apps.find(a => a.id === q.app)) throw new Error('quiz : appellation ' + q.app);
  if (q.reg && !regionales.find(a => a.id === q.reg)) throw new Error('quiz : appellation régionale ' + q.reg);
  if (q.ko.length !== 3 || q.ko.includes(q.ok)) throw new Error('quiz : propositions de ' + q.id);
}
const vinif = JSON.parse(rd('data/vinification.json'));
const degust = JSON.parse(rd('data/degustation.json'));
for (const d of degust) { const g = d.grille; if (!g || !(g.ac >= 1 && g.ac <= 3 && g.tan >= 0 && g.tan <= 3 && g.corps >= 1 && g.corps <= 3 && g.sucre >= 0 && g.sucre <= 2) || !g.fam.length || g.fam.some(x => !FBY[x])) throw new Error('dégustation : grille de ' + d.id); }
for (const d of degust) { if (!CBY[d.cepage]) throw new Error('dégustation : cépage ' + d.cepage); if (!apps.find(a => a.id === d.app)) throw new Error('dégustation : appellation ' + d.app); }

// Le cours « Comment naît un vin »
const cours = JSON.parse(rd('data/cours.json'));
for (const p of cours) {
  if (!p.titre || !p.essentiel.length || !p.schema || !p.schema.etapes.length) throw new Error('page de cours incomplète : ' + p.id);
  for (const a of p.apps || []) if (!apps.find(x => x.id === a)) throw new Error('cours : appellation ' + a);
  for (const a of p.regs || []) if (!regionales.find(x => x.id === a)) throw new Error('cours : appellation régionale ' + a);
  if (p.region && !RBY[p.region]) throw new Error('cours : région ' + p.region);
  if (p.vin && !vinif[p.vin]) throw new Error('cours : exercice ' + p.vin);
}

// Coupe de terrain : chaque sol, ses appellations (une appellation n'a qu'un sol, pour éviter les questions à double réponse)
const sols = JSON.parse(rd('data/sols.json')), solDe = {};
for (const so of sols) {
  if (!so.nom || !so.texte || !so.effet || !so.motif || !so.fam) throw new Error('sol incomplet : ' + so.id);
  for (const a of so.apps) { if (!apps.find(x => x.id === a)) throw new Error('sol ' + so.id + ' : appellation ' + a); if (solDe[a]) throw new Error(a + ' a deux sols'); solDe[a] = so.id; }
}
// Étiquette mystère : les mentions d'une étiquette
const etiquette = JSON.parse(rd('data/etiquette.json'));
for (const m of etiquette) if (!m.nom || !m.q || !m.texte || typeof m.obl !== 'boolean') throw new Error('mention incomplète : ' + m.id);
// --- Contours : communes viticoles (france-geojson, d'après l'IGN) et départements ---
// data/raw/communes-<code>-<nom>.geojson et dep-<code>-<nom>.geojson ; on ne lit que les départements utiles
const FILES = {}; for (const f of fs.readdirSync(path.join(ROOT, 'data/raw'))) { const m = f.match(/^dep-(\w+?)-(.+)\.geojson$/); if (m) FILES[m[1]] = m[1] + '-' + m[2]; }
for (const r of regions) for (const d of r.deps) if (!FILES[d]) throw new Error('contours manquants pour le département ' + d + ' (' + r.nom + ')');
const communeFeat = {}, loaded = new Set();
const loadDep = dep => { if (loaded.has(dep)) return; loaded.add(dep);
  for (const ft of JSON.parse(rd(`data/raw/communes-${FILES[dep]}.geojson`)).features) communeFeat[dep + ':' + normName(ft.properties.nom)] = ft; };
for (const a of apps) for (const c of a.communes) loadDep(c.split(':')[0]);
const used = new Map(); // id commune -> feature
for (const a of apps) {
  a.cids = a.communes.map(c => { const [dep, nom] = c.split(':'); const k = dep + ':' + normName(nom); const ft = communeFeat[k];
    if (!ft) throw new Error('commune introuvable : ' + c + ' (' + a.nom + ')');
    used.set(k, { type: 'Feature', id: k, properties: { nom: ft.properties.nom }, geometry: ft.geometry }); return k; });
  delete a.communes;
}
// Fond des cartes (France et régions) : départements métropolitains, version simplifiée
const france = JSON.parse(rd('data/raw/france-departements.geojson')).features.map(ft => ({ type: 'Feature', id: ft.properties.code, properties: {}, geometry: ft.geometry }));
// Deux topologies simplifiées séparément : les communes gardent leur finesse, le fond de France est allégé
const simplify = (t, q) => { t = topoS.presimplify(t); t = topoS.simplify(t, topoS.quantile(t, q)); t.arcs = t.arcs.map(a => a.map(p => [p[0], p[1]])); return t; };
const topo = simplify(topojson.topology({ communes: { type: 'FeatureCollection', features: [...used.values()] } }, 1e5), 0.35);
const ftopo = simplify(topojson.topology({ france: { type: 'FeatureCollection', features: france } }, 1e4), 0.5);

for (const r of regions) delete r.deps;
const DB = { regions, zones, cepages, fams, apps, regionales, quiz, mythes, cours, sols, etiquette, vinif, degust, topo, ftopo };
const lib = p => rd('node_modules/' + p);
const libs = [lib('@capacitor/core/dist/capacitor.js'), lib('d3-array/dist/d3-array.min.js'), lib('d3-geo/dist/d3-geo.min.js'), lib('topojson-client/dist/topojson-client.min.js')].join('\n');

// Polices embarquées (licence SIL OFL 1.1) : le jeu fonctionne sans Internet
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const face = (family, weight, file) => `@font-face{font-family:${family};font-style:normal;font-display:swap;font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'node_modules', file)).toString('base64')}) format('woff2');unicode-range:${LATIN}}`;
const fonts = ['/* Fraunces (c) The Fraunces Project Authors ; Inter (c) The Inter Project Authors ; SIL Open Font License 1.1 */',
  face('Fraunces', '100 900', '@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2'),
  ...[400, 500, 600].map(w => face('Inter', w, `@fontsource/inter/files/inter-latin-${w}-normal.woff2`))];

let html = rd('src/template.html');
html = html.replace('/*FONTS*/', () => fonts.join('\n')).replace('/*LIBS*/', () => libs).replace('/*DATA*/', () => 'const DB=' + JSON.stringify(DB) + ';');
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/index.html'), html);
console.log('OK', apps.length, 'appellations +', regionales.length, 'régionales,', quiz.length, 'questions,', cepages.length, 'cépages,', used.size, 'communes,', (html.length / 1024 | 0) + ' Ko');
