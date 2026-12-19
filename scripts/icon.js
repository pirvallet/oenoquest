// Dessine l'icône et l'écran de démarrage de l'application (un verre de vin grenat)
// puis les écrit dans assets/ pour @capacitor/assets. Lancer : node scripts/icon.js && npm run icons
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const BG = '#ffffff', INK = '#1c1917', WINE = '#7a1f2b', TINT = '#f5efe9';

// Verre à vin dans un carré de 1024 : coupe en tulipe, vin grenat, pied fin
const glass = `
  <circle cx="512" cy="512" r="400" fill="${TINT}"/>
  <path d="M352 250 H672 C690 420 650 560 512 600 C374 560 334 420 352 250 Z" fill="${BG}" stroke="${INK}" stroke-width="34" stroke-linejoin="round"/>
  <path d="M362 400 H662 C650 500 610 566 512 590 C414 566 374 500 362 400 Z" fill="${WINE}"/>
  <path d="M352 250 H672 C690 420 650 560 512 600 C374 560 334 420 352 250 Z" fill="none" stroke="${INK}" stroke-width="34" stroke-linejoin="round"/>
  <path d="M512 600 V790" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>
  <path d="M402 800 H622" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>`;

const art = (s = 1) => `<g transform="translate(${512 - 512 * s} ${512 - 512 * s}) scale(${s})">${glass}</g>`;
const svg = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;

(async () => {
  const out = path.join(ROOT, 'assets');
  fs.mkdirSync(out, { recursive: true });
  const png = (file, s) => sharp(Buffer.from(s)).png().toFile(path.join(out, file));
  await png('icon-only.png', svg(1024, 1024, art(1), BG));
  // Icône adaptative Android : le motif doit tenir dans le cercle central (66 %)
  await png('icon-foreground.png', svg(1024, 1024, art(0.66)));
  await png('icon-background.png', svg(1024, 1024, '', BG));
  const splash = svg(2732, 2732, `<g transform="translate(${1366 - 400} ${1366 - 400}) scale(${800 / 1024})">${art(1)}</g>`, BG);
  await png('splash.png', splash);
  await png('splash-dark.png', splash);
  console.log('OK icônes et écran de démarrage dans assets/');
})();
