// Les quatre images de la première page (place prête, construction, STM-1500, DR1500-U), refaites depuis la scène actuelle, en vrai rendu.
//
//   node tests/images-accueil.cjs stm    place prête, construction et STM-1500
//   node tests/images-accueil.cjs dr     DR1500-U
//   (l'une après l'autre : trois minutes et 3 Go de mémoire chacune)
//
// À relancer quand la scène ou les matières des machines changent, puis regarder les images : elles sont aussi écrites dans tests/resultats/.
// index.html est réécrit, une image à la fois ; jamais plus lourd que POIDS. Avec --sans-remplacer : les images seulement.
// Variable : PW=/chemin/playwright, comme essai-visite.cjs.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require(process.env.PW || 'playwright');
const DEPOT = path.resolve(__dirname, '..'), PAGE = path.join(DEPOT, 'index.html'), SORTIE = path.join(__dirname, 'resultats'), TYPE = process.argv[2], T0 = Date.now(), FIN = 400;
if (TYPE !== 'stm' && TYPE !== 'dr') { console.log('usage : node tests/images-accueil.cjs stm|dr [--sans-remplacer]'); process.exit(2); }
const dit = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s', ...a), reste = () => FIN - (Date.now() - T0) / 1000;
const POIDS = { pret: 114703, construire: 112859, stm: 113868, dr: 115410 };   // octets
// place prête et construction : du haut des marches, même point de vue ; les deux foreuses : même point de vue. ecran = fenêtre rendue, coin = où l'image commence
const VUES = {
  pret: { etape: 18, pos: [13.4, 2, -0.59], lacet: 1.7025, tangage: -0.17, champ: 68.04, ecran: [1020, 680], coin: [60, 0], taille: [960, 640] },
  stm: { etape: 18, pos: [3.35, 1.65, 1.25], lacet: 0.713, tangage: -0.213, champ: 62, ecran: [960, 540], coin: [0, 0], taille: [960, 540] } };
VUES.construire = { ...VUES.pret, etape: 0 }; VUES.dr = VUES.stm;
const FICHIERS = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const BOUCLE = 'renderer.render(scene, cam); requestAnimationFrame(boucle);   // v201';

// la page du dépôt, avec une prise sur sa boucle : on ne rend que les images demandées, le reste du temps va au chargement
async function sert(route) {
  const u = new URL(route.request().url()), f = path.join(DEPOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (u.host !== 'visite.test') return route.abort();
  if (!f.startsWith(DEPOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
  let body = fs.readFileSync(f);
  if (f === PAGE) { const s = body.toString(); if (s.split(BOUCLE).length !== 2) throw new Error('boucle de rendu introuvable dans index.html');
    body = s.replace(BOUCLE, `{ var prise = window.__prise = window.__prise || { renderer: renderer, cam: cam, etat: etat, montre: function (n) { montre(n, false); }, etape: function () { return etape; }, taille: taille, libre: function () { guide = null; } };
      if (prise.vue) { prise.vue(); renderer.render(scene, cam); if (prise.fait) prise.fait(renderer.domElement); } else if (fluidite.depart && !fluidite.fait) { fluidite.fait = true; fluidite.mediane = fluidite.moyenne = 1 / 60; } } requestAnimationFrame(boucle);   // v201`); }
  return route.fulfill({ body, contentType: FICHIERS[path.extname(f)] || 'application/octet-stream' }); }

// dans la page : hasard fixe (mêmes salissures à chaque essai), textures à 1024 au plus (mémoire)
function prepare() {
  let a = 20261222; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const v = window.createImageBitmap; if (v) window.createImageBitmap = async function (b, o) { const im = await v.apply(window, arguments), M = Math.max(im.width, im.height); if (!(b instanceof Blob) || M <= 1024) return im;
    const q = { resizeWidth: Math.max(1, Math.round(im.width * 1024 / M)), resizeHeight: Math.max(1, Math.round(im.height * 1024 / M)), resizeQuality: 'high' }; for (const k of ['premultiplyAlpha', 'colorSpaceConversion']) if (o && o[k]) q[k] = o[k];
    const r = await v.call(window, im, q); im.close(); return r; }; }

// dans la page : pose la caméra, rend trois images, garde la dernière en JPEG, le plus net possible sous le poids permis
async function photo({ v, maxi }) {
  const P = window.__prise, dors = (ms) => new Promise((f) => setTimeout(f, ms)); P.libre(); if (P.etape() !== v.etape) { P.montre(v.etape); await dors(2500); P.libre(); }
  Object.assign(P.etat, { x: 17.7, z: 1.9, lacet: Math.PI / 2, tangage: 0, haut: false }); P.taille(); await dors(1000);
  return new Promise((fini) => { let n = 0; P.fait = (toile) => { if (++n < 3) return; const k = toile.width / innerWidth, g = document.createElement('canvas'); [g.width, g.height] = v.taille;
      g.getContext('2d').drawImage(toile, v.coin[0] * k, v.coin[1] * k, v.taille[0] * k, v.taille[1] * k, 0, 0, v.taille[0], v.taille[1]); P.vue = P.fait = null;
      for (let q = 0.92; q > 0.4; q -= 0.01) { const u = g.toDataURL('image/jpeg', q).split(',')[1], poids = Math.floor(u.length * 3 / 4) - (u.endsWith('==') ? 2 : u.endsWith('=') ? 1 : 0); if (poids <= maxi) { fini({ image: u, poids, q: +q.toFixed(2) }); return; } } fini(null); };
    P.vue = () => { P.cam.position.set(...v.pos); P.cam.rotation.set(v.tangage, v.lacet, 0); if (P.cam.fov !== v.champ) { P.cam.fov = v.champ; P.cam.updateProjectionMatrix(); } P.cam.updateMatrixWorld(true); if (window.__real) window.__real.place(true); }; }); }

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=3000'] }); let ok = false;
  try {
    const ctx = await b.newContext({ viewport: { width: 480, height: 320 }, serviceWorkers: 'block', locale: 'fr-CA', timezoneId: 'America/Toronto' }); await ctx.addInitScript(prepare); const p = await ctx.newPage(); p.setDefaultTimeout(240000);
    p.on('pageerror', (e) => dit('ERREUR DE LA PAGE', String(e).slice(0, 300))); await p.route('**/*', sert); await p.goto('http://visite.test/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__prise && document.getElementById('acc-pret').checkVisibility(), null, { polling: 200 }); await p.evaluate(() => document.getElementById('acc-pret').click()); await p.waitForTimeout(400); await p.evaluate((t) => document.getElementById('acc-' + t).click(), TYPE);
    await p.waitForFunction(() => window.__accueil.entrees > 0 && !window.__accueil.ouvert, null, { polling: 200 }); dit('entré');
    for (const s of ['#pm-passer', '#pm-passer', '#bilan214 .bl-cont']) { await p.waitForTimeout(1500); await p.evaluate((s) => { const x = document.querySelector(s); if (x && x.checkVisibility()) x.click(); }, s); } await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; }' });
    // les détails se posent un à un : on attend que leur file ne bouge plus
    dit('détails posés ; restent', await p.evaluate(async (max) => { const file = () => { const B = window.__real ? window.__real.bilan() : {}; return Object.keys(B).filter((k) => B[k] && B[k].attente).map((k) => k + ' ' + B[k].attente).join(', '); }; const t0 = performance.now(); let r = file(), t = t0;
      while (performance.now() - t < 8000 && performance.now() - t0 < max) { await new Promise((f) => setTimeout(f, 400)); const v = file(); if (v !== r) { r = v; t = performance.now(); } } return r || 'aucun'; }, Math.max(20000, (reste() - 150) * 1000)));
    fs.mkdirSync(SORTIE, { recursive: true }); ok = true;
    for (const nom of TYPE === 'stm' ? ['pret', 'stm', 'construire'] : ['dr']) { const v = VUES[nom]; await p.setViewportSize({ width: v.ecran[0], height: v.ecran[1] }); await p.waitForTimeout(400); const r = await p.evaluate(photo, { v, maxi: POIDS[nom] });
      if (!r) { ok = false; dit(nom, ': trop lourde, image gardée'); continue; } fs.writeFileSync(path.join(SORTIE, 'accueil-' + nom + '.jpg'), Buffer.from(r.image, 'base64'));
      if (!process.argv.includes('--sans-remplacer')) { const s = fs.readFileSync(PAGE, 'latin1'), re = new RegExp('(--acc-' + nom + ': url\\(data:image/jpeg;base64,)[A-Za-z0-9+/=]+'); if (!re.test(s)) throw new Error('--acc-' + nom + ' introuvable dans index.html'); fs.writeFileSync(PAGE, s.replace(re, (t, d) => d + r.image), 'latin1'); }
      dit(nom, r.poids + ' o (au plus ' + POIDS[nom] + '), qualité ' + r.q); }
  } catch (e) { ok = false; dit('ÉCHEC', e.stack); } finally { await b.close(); }
  process.exit(ok ? 0 : 1); })();
