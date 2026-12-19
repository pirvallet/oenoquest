// Assemble Oenoquest : données + contours + bibliothèques + gabarit -> un seul fichier HTML (dist/index.html)
const fs = require('fs');
const path = require('path');
const topojson = require('topojson-server');
const topoS = require('topojson-simplify');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lines = f => rd(f).split('\n').filter(l => l.trim() && !l.startsWith('#'));
const normName = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

// --- Données de jeu ---
const zones = lines('data/zones.txt').map(l => { const [id, region, nom, sol] = l.split('|'); return { id, region, nom, sol: sol || '' }; });
const ZBY = Object.fromEntries(zones.map(z => [z.id, z]));
const cepages = lines('data/cepages.txt').map(l => {
  const [id, nom, couleur, ac, tan, corps, aj, ae, alias, indices, savez] = l.split('|');
  return { id, nom, couleur, ac: +ac, tan: +tan, corps: +corps, aj, ae, alias: alias ? alias.split(',').map(s => s.trim()) : [], indices: indices.split(';'), savez };
});
const CBY = Object.fromEntries(cepages.map(c => [c.id, c]));
const apps = lines('data/appellations.txt').map(l => {
  const [id, nom, zone, couleurs, ceps, communes, note] = l.split('|');
  if (!ZBY[zone]) throw new Error('zone inconnue : ' + zone);
  for (const c of ceps.split(',')) if (!CBY[c]) throw new Error('cépage inconnu : ' + c + ' (' + nom + ')');
  return { id, nom, zone, region: ZBY[zone].region, couleurs: couleurs.split(''), ceps: ceps.split(','), communes: communes.split(';'), note: (note || '').trim() };
});
const vinif = JSON.parse(rd('data/vinification.json'));
const degust = JSON.parse(rd('data/degustation.json'));
for (const d of degust) { if (!CBY[d.cepage]) throw new Error('dégustation : cépage ' + d.cepage); if (!apps.find(a => a.id === d.app)) throw new Error('dégustation : appellation ' + d.app); }

// --- Contours : communes viticoles (france-geojson, d'après l'IGN) et départements ---
const DEPS = { '89': '89-yonne', '21': '21-cote-d-or', '71': '71-saone-et-loire', '73': '73-savoie', '74': '74-haute-savoie' };
const communeFeat = {};
for (const [dep, f] of Object.entries(DEPS)) {
  for (const ft of JSON.parse(rd(`data/raw/communes-${f}.geojson`)).features) communeFeat[dep + ':' + normName(ft.properties.nom)] = ft;
}
const used = new Map(); // id commune -> feature
for (const a of apps) {
  a.cids = a.communes.map(c => { const [dep, nom] = c.split(':'); const k = dep + ':' + normName(nom); const ft = communeFeat[k];
    if (!ft) throw new Error('commune introuvable : ' + c + ' (' + a.nom + ')');
    used.set(k, { type: 'Feature', id: k, properties: { nom: ft.properties.nom }, geometry: ft.geometry }); return k; });
  delete a.communes;
}
const depFeats = Object.entries(DEPS).map(([dep, f]) => { const g = JSON.parse(rd(`data/raw/dep-${f}.geojson`)); const ft = g.type === 'Feature' ? g : g.features[0]; return { type: 'Feature', id: dep, properties: {}, geometry: ft.geometry }; });
let topo = topojson.topology({ communes: { type: 'FeatureCollection', features: [...used.values()] }, deps: { type: 'FeatureCollection', features: depFeats } }, 1e5);
topo = topoS.presimplify(topo);
topo = topoS.simplify(topo, topoS.quantile(topo, 0.35));
topo.arcs = topo.arcs.map(a => a.map(p => [p[0], p[1]]));

const DB = { zones, cepages, apps, vinif, degust, topo };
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
console.log('OK', apps.length, 'appellations,', cepages.length, 'cépages,', used.size, 'communes,', (html.length / 1024 | 0) + ' Ko');
