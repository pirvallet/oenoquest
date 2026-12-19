// Test automatique : ouvre le jeu, joue chaque mode jusqu'au bout et échoue s'il y a une erreur JavaScript.
// Captures d'écran (400 px de large) dans tests/shots/.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const exe = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const url = 'file://' + path.join(__dirname, '..', 'dist', 'index.html');
  // Une sauvegarde du prototype (niveaux 0 à 5) doit être reprise dans le nouveau format
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('oenoquest', JSON.stringify({ m: { 'a:chablis': 3, 'c:gamay': 1 }, d: { 'a:chablis': 1, 'c:gamay': 1 }, seen: { 'a:chablis': 1, 'c:gamay': 1, 'a:irancy': 1 }, anec: {}, xp: 0, opt: { region: 'Savoie', jeuReg: 'Savoie' } })));
  await page.reload();
  const mig = await page.evaluate(() => ({ n: Object.keys(S.k).length, chablis: S.k['a:chablis'].s, old: 'm' in S || 'seen' in S, jeu: jeuReg }));
  if (mig.n !== 3 || mig.chablis < 40 || mig.old || mig.jeu !== 'savoie') throw new Error('reprise de la sauvegarde ratée : ' + JSON.stringify(mig));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const shot = async n => { await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  await shot('01-france');
  // Fiche d'une région encore « bientôt », s'il en reste une
  const soon = await page.evaluate(() => { const r = REGIONS.find(r => !PLAYABLE.some(p => p.id === r.id)); return r && r.id; });
  if (soon) {
    await page.click(`#frMap g[data-r="${soon}"]`);
    await shot('02-region-bientot');
    await page.click('#sheet .close');
  }
  await page.click('#frMap g[data-r="bourgogne"]');
  await shot('03-bourgogne');
  await page.click('#ovMap [data-z]');
  await shot('04-zone');
  await page.click('#zvList [data-a]');
  await shot('05-fiche-app');
  await page.click('#sheet .close');
  await page.click('#zvBack');
  await page.click('#ovBack');
  await page.click('#frMap g[data-r="savoie"]');
  await shot('06-savoie');
  await page.click('#ovBack');

  // Le cours : sommaire, toutes les pages, un lien vers une fiche, puis l'exercice
  await page.click('#tabs [data-t="jeux"]');
  await page.click('#coursBtn');
  await shot('07-cours-sommaire');
  await page.click('#cPage [data-go="0"]');
  await shot('08-cours-page1');
  const nPages = await page.evaluate(() => COURS.length);
  for (let k = 1; k < nPages; k++) { await page.click('#cPage .cnav .btn:last-child'); if (k === 7) await shot('09-cours-methode'); }
  if (await page.evaluate(() => coursK) !== nPages - 1) throw new Error('le cours ne va pas jusqu\'au bout');
  await page.click('#cPage [data-fa]'); await page.click('#sheet .close');
  await page.click('#cQuit');
  await page.click('#coursBtn'); await page.click('#cPage [data-k="2"]'); await page.click('#cPage [data-ex]');
  if (!(await page.isVisible('#game'))) throw new Error('l\'exercice du cours ne se lance pas');
  await page.click('#quit');

  // Joue une partie complète d'un mode. step(page) répond à une question.
  async function play(mode, step, name) {
    await page.click('#tabs [data-t="jeux"]');
    await page.click(`#modes [data-m="${mode}"]`);
    for (let guard = 0; guard < 40; guard++) {
      if (await page.isVisible('#end')) break;
      await step(page, guard);
      if (guard === 0) await shot(name + '-question');
      const next = await page.$('.fb [data-n]');
      if (next) { if (guard === 0) await shot(name + '-verdict'); await next.click(); }
    }
    if (!(await page.isVisible('#end'))) throw new Error('partie non terminée : ' + mode);
    await shot(name + '-fin');
    await page.click('#home');
  }
  const ans = async p => {
    if (await p.$('#itiIn #ans')) { await p.fill('#ans', 'pinot noir'); await p.press('#ans', 'Enter'); return; } // itinéraire : une mauvaise réponse par étape
    if (await p.$('#lnL')) { // relier : on lit les bonnes paires dans les données
      const pairs = await p.evaluate(() => [...document.querySelectorAll('#lnL [data-a]')].map(b => [b.dataset.a, ABY[b.dataset.a].ceps[0]]));
      for (const [x, c] of pairs) { await p.click(`#lnL [data-a="${x}"]`); await p.click(`#lnR [data-c="${c}"]`); }
      return;
    }
    if (await p.$('#locIn')) { await p.fill('#ans', 'pinot noir'); await p.press('#ans', 'Enter'); return; } // palier 2 : nommer l'appellation en noir
    if (await p.$('#qMap')) { await p.evaluate(() => { const cs = document.querySelectorAll('#qMap path.c'); cs[Math.floor(Math.random() * cs.length)].dispatchEvent(new MouseEvent('click', { bubbles: true })); }); return; }
    if (await p.$('#ans')) { await p.fill('#ans', 'pinot noir'); await p.press('#ans', 'Enter'); await p.waitForTimeout(50); if (await p.$('#pass:not([disabled])')) await p.click('#pass'); return; }
    if (await p.$('.pcard')) { // vigne au verre : on place les cartes dans l'ordre en lisant la donnée
      for (let k = 0; k < 12; k++) {
        const opt = await p.$('#vq .opt:not([disabled])'); if (opt) { await opt.click(); const go = await p.$('#vq .btn'); if (go) await go.click(); continue; }
        const nextIdx = await p.evaluate(() => document.querySelectorAll('#tl li.done').length);
        const card = await p.$(`.pcard[data-i="${nextIdx}"]`); if (!card) break; await card.click();
      }
      return;
    }
    if (await p.$('#qrAsk')) { // questions-réponses : une question, puis une réponse parmi les cépages encore possibles
      await p.click('#qrAsk [data-q]:not([disabled])');
      const c = await p.$('#qrCand .cand:not([disabled])'); if (c) await c.click(); return;
    }
    if (await p.$('#invGo')) { // dégustation inversée : une famille, un cran par échelle, puis comparer
      await p.click('#invFam [data-f]');
      for (const k of ['ac', 'tan', 'corps', 'sucre']) await p.click(`.seg[data-k="${k}"] button`);
      await p.click('#invGo'); return;
    }
    if (await p.$('.solopt')) { await p.click('.solopt:not([disabled])'); return; }
    if (await p.$('#etq')) { // étiquette mystère : on touche une mention à chaque question
      for (let k = 0; k < 6 && (await p.$('#etP')); k++) { const ms = await p.$$('#etq .m'); await ms[k % ms.length].click(); const nx = await p.$('#etN'); if (nx) await nx.click(); }
      return;
    }
    const o = await p.$('.opt:not([disabled])'); if (o) await o.click();
  };
  await play('loc', ans, '10-loc');
  await play('qui', ans, '20-qui');
  await play('deg', ans, '30-deg');
  await play('qr', ans, '32-qr');
  await play('inv', ans, '34-inv');
  await play('vin', ans, '40-vin');
  await play('quiz', ans, '45-quiz');
  await play('iti', ans, '46-iti');
  await play('lien', ans, '47-lien');
  await play('mythe', ans, '48-mythe');
  await play('sol', ans, '49-sol');
  await play('eti', ans, '49b-eti');
  await play('exp', ans, '50-exp');
  // Les paliers 2 (restituer) et 3 (raisonner) : on fixe la maîtrise des appellations et des cépages, puis on rejoue
  for (const [sc, tag] of [[35, 'p2'], [60, 'p3']]) {
    await page.evaluate(sc => { const t = today(); for (const k of [...APPS.map(a => 'a:' + a.id), ...CEPS.map(c => 'c:' + c.id)]) S.k[k] = { s: sc, iv: 5, due: t, last: t, n: 3, lap: 0 }; }, sc);
    await play('loc', ans, '12-loc-' + tag);
    await play('qui', ans, '22-qui-' + tag);
  }
  // Test de positionnement : bouton sur la carte avant, plus après ; un écran de résultat à part
  await page.click('#tabs [data-t="carte"]');
  if (!(await page.isVisible('#placeBtn'))) throw new Error('le bouton du test de positionnement manque');
  await page.click('#placeBtn');
  for (let guard = 0; guard < 20 && !(await page.isVisible('#end')); guard++) { await ans(page); const n = await page.$('.fb [data-n]'); if (n) await n.click(); }
  if (!(await page.evaluate(() => S.opt.place && S.opt.place.pct >= 0))) throw new Error('positionnement non enregistré');
  await shot('55-positionnement');
  await page.click('#home');
  if (await page.isVisible('#placeBtn')) throw new Error('le bouton du test reste affiché');
  await page.click('#tabs [data-t="carnet"]');
  await shot('60-carnet');
  await page.click('#cepList [data-c]');
  await shot('61-fiche-cepage');
  await browser.close();
  if (errors.length) { console.error('ERREURS :\n' + errors.join('\n')); process.exit(1); }
  console.log('OK : tous les modes se jouent sans erreur. Captures dans tests/shots/');
})().catch(e => { console.error(e); process.exit(1); });
