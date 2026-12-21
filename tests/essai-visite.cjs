// Essai automatique de la visite (idées reprises de threejs-game-skills, licence MIT :
// vérification du canevas, de l'interface et comparaison d'images entre versions).
//
//   node tests/essai-visite.cjs                     essai complet (ordi + téléphone)
//   node tests/essai-visite.cjs --profil telephone  un seul profil (ordi | telephone)
//   node tests/essai-visite.cjs --maj-references    remplace les images de référence
//   node tests/essai-visite.cjs --sans-comparaison  saute la comparaison d'images
//
// Variables : THREE_DIR=/chemin/three/package sert three r128 en local (si jsDelivr est bloqué) ;
// PW=/chemin/playwright si Playwright n'est pas trouvé par require('playwright').
//
// Ce que l'essai vérifie, pour chaque profil :
//   1. aucune erreur JavaScript ni fichier du dépôt manquant (404) ;
//   2. l'accueil puis le jeu (Visite libre > STM-1500, prise en main passée) ;
//   3. le canevas 3D n'est pas noir ni d'une seule couleur ;
//   4. chaque bouton visible est entier dans l'écran et n'est pas caché par un autre élément ;
//   5. chaque image ressemble à sa référence (tests/references/) ;
//   6. budget de rendu noté (appels de dessin, triangles, textures) et comparé à la référence.
// Résultats : tests/resultats/ (captures, différences en rouge, rapport.json). Sortie 1 si un point échoue.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require(process.env.PW || 'playwright');

const DEPOT = path.resolve(__dirname, '..');
const REF = path.join(__dirname, 'references');
const SORTIE = path.join(__dirname, 'resultats');
const args = process.argv.slice(2);
const opt = (n) => args.includes('--' + n);
const val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const THREE_DIR = process.env.THREE_DIR;

// Seuils de la comparaison d'images (faite sur une image réduite à 320 px de large)
const ECART_PIXEL = 48;        // un pixel « diffère » si un canal change de plus de 48 sur 255
const ECART_MAX = { accueil: 0.01, jeu: 0.025 }; // part des pixels qui peuvent différer (bruit mesuré : 0 % et ~1 %)
const BUDGET_MARGE = 0.25;     // +25 % d'appels de dessin ou de triangles par rapport à la référence = alerte

const POSE = { x: 17.6, z: 0.25, lacet: Math.PI / 2, tangage: -0.05, haut: false }; // DEPART de la page

const PROFILS = {
  ordi: { viewport: { width: 1280, height: 800 } },
  telephone: Object.assign({}, devices['iPhone 13'], { deviceScaleFactor: 1 }),
};

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.webmanifest': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };

// Hasard fixe (graine) pour que deux essais donnent la même scène
const HASARD_FIXE = `(() => { let a = 20261204; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;

const echecs = [], alertes = [];
const echec = (profil, quoi) => { echecs.push(`[${profil}] ${quoi}`); console.log(`  ✗ ${quoi}`); };
const ok = (quoi) => console.log(`  ✓ ${quoi}`);
const alerte = (profil, quoi) => { alertes.push(`[${profil}] ${quoi}`); console.log(`  ! ${quoi}`); };

async function sert(route) {
  const u = new URL(route.request().url());
  if (u.host === 'cdn.jsdelivr.net' && THREE_DIR) {
    const m = u.pathname.match(/three@0\.128\.0\/(.*)$/);
    if (m && fs.existsSync(path.join(THREE_DIR, m[1]))) return route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, m[1])), contentType: 'application/javascript' });
  }
  if (u.host === 'visite.test') {
    const f = path.join(DEPOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!f.startsWith(DEPOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    if (f.endsWith('index.html')) body = body.toString().replace('requestAnimationFrame(boucle);   // v201',
      'window.__essai = window.__essai || { renderer: renderer, scene: scene, etat: etat, libre: function () { guide = null; var g = document.getElementById("guide"); if (g) g.hidden = true; } }; requestAnimationFrame(boucle);   // v201');
    return route.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  }
  if (u.host === 'cdn.jsdelivr.net') return route.continue();
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return route.fulfill({ body: '', contentType: 'text/css' });
  return route.abort(); // aucune autre adresse externe pendant l'essai
}

// Analyse d'images dans une page vierge (décodage PNG par le navigateur, sans dépendance npm)
async function analyse(outil, png, refPng, diffChemin) {
  const r = await outil.evaluate(async ([a, b, seuil]) => {
    const charge = async (b64) => { const bl = await (await fetch('data:image/png;base64,' + b64)).blob(); return createImageBitmap(bl); };
    const ia = await charge(a), W = 320, H = Math.round(ia.height * W / ia.width);
    const lis = (im) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H); return x.getImageData(0, 0, W, H); };
    const da = lis(ia).data; let s = 0, s2 = 0, noirs = 0; const n = W * H;
    for (let i = 0; i < da.length; i += 4) { const l = 0.2126 * da[i] + 0.7152 * da[i + 1] + 0.0722 * da[i + 2]; s += l; s2 += l * l; if (l < 12) noirs++; }
    const moy = s / n, ecart = Math.sqrt(Math.max(0, s2 / n - moy * moy)), res = { moyenne: +moy.toFixed(1), ecartType: +ecart.toFixed(1), partNoire: +(noirs / n).toFixed(3) };
    if (b) {
      const ib = await charge(b); const db = lis(ib).data; const c = new OffscreenCanvas(W, H), x = c.getContext('2d'), out = x.createImageData(W, H); let diff = 0;
      // un pixel compte comme changé seulement s'il ne retrouve son pareil nulle part autour de lui (±1 px) :
      // un décalage d'un pixel sur les arêtes (anticrénelage, tremblement de caméra) n'est pas un changement
      const ecartA = (i, j) => Math.max(Math.abs(da[i] - db[j]), Math.abs(da[i + 1] - db[j + 1]), Math.abs(da[i + 2] - db[j + 2]));
      for (let i = 0; i < da.length; i += 4) { const px = (i / 4) % W, py = Math.floor(i / 4 / W); let d = 255;
        for (let oy = -1; oy <= 1 && d > seuil; oy++) for (let ox = -1; ox <= 1 && d > seuil; ox++) { const qx = px + ox, qy = py + oy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; d = Math.min(d, ecartA(i, (qy * W + qx) * 4)); }
        const g = (da[i] + da[i + 1] + da[i + 2]) / 9; if (d > seuil) { diff++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 0; } else { out.data[i] = out.data[i + 1] = out.data[i + 2] = g; } out.data[i + 3] = 255; }
      x.putImageData(out, 0, 0); const bl = await c.convertToBlob({ type: 'image/png' }); const buf = new Uint8Array(await bl.arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      res.partDifferente = +(diff / n).toFixed(4); res.diff = btoa(bin);
      res.memeTaille = ia.width === ib.width && ia.height === ib.height;
    }
    return res;
  }, [png.toString('base64'), refPng ? refPng.toString('base64') : null, ECART_PIXEL]);
  if (r.diff) { fs.writeFileSync(diffChemin, Buffer.from(r.diff, 'base64')); delete r.diff; }
  return r;
}

// Boutons visibles : entiers dans l'écran et atteignables (pas cachés par un autre élément)
async function verifieInterface(p, profil, vue) {
  const pb = await p.evaluate(() => {
    const L = [], W = innerWidth, H = innerHeight;
    const vu = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[hidden]');
    // Si une fenêtre modale est ouverte (accueil, fiche…), seuls ses boutons comptent : le reste est derrière, exprès
    const modales = [...document.querySelectorAll('[aria-modal="true"]')].filter(vu);
    const defile = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowY; if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight + 1) return true; } return false; };
    const nom = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ((e.getAttribute('aria-label') || e.textContent || '').trim() ? ' « ' + (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30) + ' »' : '');
    document.querySelectorAll('button, a[href], [role="button"], input, select').forEach((e) => {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || !vu(e)) return;
      if (modales.length && !modales.some((m) => m.contains(e))) return;
      if (r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) return; // hors écran exprès (panneau replié)
      const horsCadreV = r.top < -1 || r.bottom > H + 1;
      if (r.left < -1 || r.right > W + 1 || (horsCadreV && !defile(e))) { L.push(['coupe', nom(e), [r.left, r.top, r.right, r.bottom].map(Math.round)]); return; }
      if (horsCadreV) return; // dans une liste qui défile : on y arrive en faisant défiler
      const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
      if (h && h !== e && !e.contains(h) && !h.contains(e) && getComputedStyle(h).pointerEvents !== 'none') L.push(['cache', nom(e), nom(h)]);
    });
    return L;
  });
  if (!pb.length) ok(`${vue} : interface en place (aucun bouton coupé ni caché)`);
  pb.forEach(([genre, e, d]) => echec(profil, `${vue} : bouton ${genre === 'coupe' ? 'coupé par le bord de l\'écran' : 'caché par ' + d} : ${e}${genre === 'coupe' ? ' ' + JSON.stringify(d) : ''}`));
  return pb;
}

// La plaque « Hors ligne impossible ici » vient du service worker bloqué pour l'essai : on la ferme
async function fermePlaque(p) {
  await p.evaluate(() => { const hl = document.getElementById('pwa-hl'), x = hl && hl.querySelector('[data-a="ferme"]');
    if (hl && !hl.hidden && /hors ligne impossible/i.test(hl.textContent) && x) x.click(); });
  await p.waitForTimeout(800);
}

async function capture(p, outil, profil, vue, rapport, canevasSeul) {
  const nom = `${profil}_${vue}.png`, chemin = path.join(SORTIE, nom), ref = path.join(REF, nom);
  await p.screenshot({ path: chemin, timeout: 120000 });
  let png = fs.readFileSync(chemin);
  if (canevasSeul) { // canevas seul, interface masquée, pour juger l'écran noir
    await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } .essai-cache {}' });
    const box = await p.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(innerWidth, r.width), height: Math.min(innerHeight, r.height) }; });
    const brut = await p.screenshot({ clip: box, timeout: 120000 });
    await p.evaluate(() => { const s = [...document.querySelectorAll('style')].find((x) => x.textContent.includes('.essai-cache')); if (s) s.remove(); });
    const a = await analyse(outil, brut);
    rapport[vue + '_canevas'] = a;
    if (a.moyenne < 15 || a.partNoire > 0.85) echec(profil, `${vue} : canevas noir (luminosité moyenne ${a.moyenne}, ${Math.round(a.partNoire * 100)} % de pixels noirs)`);
    else if (a.ecartType < 6) echec(profil, `${vue} : canevas d'une seule couleur (écart-type ${a.ecartType})`);
    else ok(`${vue} : canevas 3D rendu (luminosité ${a.moyenne}, contraste ${a.ecartType})`);
  }
  if (opt('maj-references')) { fs.mkdirSync(REF, { recursive: true }); fs.copyFileSync(chemin, ref); ok(`${vue} : référence mise à jour (${path.relative(DEPOT, ref)})`); return; }
  if (opt('sans-comparaison')) return;
  if (!fs.existsSync(ref)) { alerte(profil, `${vue} : pas d'image de référence (lancer avec --maj-references)`); return; }
  const a = await analyse(outil, png, fs.readFileSync(ref), path.join(SORTIE, `${profil}_${vue}_diff.png`));
  rapport[vue + '_comparaison'] = a;
  const max = ECART_MAX[vue] || 0.05;
  if (!a.memeTaille) echec(profil, `${vue} : taille d'image différente de la référence`);
  else if (a.partDifferente > max) echec(profil, `${vue} : ${(a.partDifferente * 100).toFixed(1)} % de l'image a changé (max ${max * 100} %) ; voir ${profil}_${vue}_diff.png`);
  else ok(`${vue} : semblable à la référence (${(a.partDifferente * 100).toFixed(1)} % changé)`);
}

async function essaie(nomProfil) {
  console.log(`\n== ${nomProfil}`);
  const t0 = Date.now(), rapport = { profil: nomProfil };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const ctx = await b.newContext(Object.assign({}, PROFILS[nomProfil], { serviceWorkers: 'block', locale: 'fr-CA', timezoneId: 'America/Toronto' }));
    await ctx.addInitScript(HASARD_FIXE);
    const p = await ctx.newPage(), outil = await ctx.newPage();
    const erreurs = [];
    p.on('pageerror', (e) => erreurs.push('erreur JS : ' + e.message.slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error') erreurs.push('console : ' + m.text().slice(0, 200)); });
    p.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).host === 'visite.test') erreurs.push(`fichier manquant (${r.status()}) : ${new URL(r.url()).pathname}`); });
    await p.route('**/*', sert);

    // 1. Accueil
    await p.goto('http://visite.test/index.html', { timeout: 180000 });
    await p.waitForSelector('#acc-pret', { state: 'visible', timeout: 120000 });
    await p.waitForTimeout(3000);
    await fermePlaque(p);
    await verifieInterface(p, nomProfil, 'accueil');
    await capture(p, outil, nomProfil, 'accueil', rapport, false);

    // 2. Visite libre > STM-1500 ; on attend la prise en main (scène prête)
    // (clics par el.click() : sous SwiftShader, page.click expire en attendant que la page soit « stable »)
    await p.evaluate(() => document.getElementById('acc-pret').click());
    await p.waitForSelector('#acc-stm', { state: 'visible', timeout: 180000 });   // 30 s ne suffisaient pas sur une machine sans carte graphique (écran ordi)
    await p.evaluate(() => document.getElementById('acc-stm').click());
    await p.waitForSelector('#pm-passer', { state: 'visible', timeout: 420000 });
    rapport.secondesAvantJeu = Math.round((Date.now() - t0) / 1000);
    ok(`jeu chargé en ${rapport.secondesAvantJeu} s (prise en main affichée)`);
    await p.evaluate(() => document.getElementById('pm-passer').click());
    await p.waitForTimeout(3000);
    await fermePlaque(p);
    // Caméra figée au point de départ (la « vue guidée » bouge sinon la caméra et l'image change d'un essai à l'autre)
    for (let i = 0; i < 3; i++) {
      await p.evaluate((d) => { const E = window.__essai; if (!E) return; E.libre(); Object.assign(E.etat, d); }, POSE);
      await p.waitForTimeout(3000);
    }
    // Puis on attend que la caméra soit vraiment posée : sur une machine lente (2 images par 3 s sous SwiftShader),
    // le champ de vision se resserre encore image par image (écran debout : 72° vers 68°) après la vue guidée.
    // Posée = 3 images dessinées de suite sans changement de fov, position ni rotation (au plus 3 min).
    const cam = () => p.evaluate(() => { const E = window.__essai; const c = E && E.scene.children.find((o) => o.isCamera); if (!c) return null;
      return { image: E.renderer.info.render.frame, v: [c.fov, c.position.x, c.position.y, c.position.z, c.rotation.x, c.rotation.y, c.rotation.z] }; });
    let av = await cam(), calme = 0;
    const tPose = Date.now();
    while (av && calme < 3 && Date.now() - tPose < 180000) {
      await p.waitForTimeout(1000);
      const c = await cam();
      if (!c) break;
      if (c.image === av.image) continue;
      calme = c.v.every((x, k) => Math.abs(x - av.v[k]) < 1e-3) ? calme + 1 : 0;
      av = c;
    }
    if (!av) alerte(nomProfil, 'caméra introuvable (accroche window.__essai) : attente de la pose impossible');
    else if (calme < 3) alerte(nomProfil, `caméra toujours en mouvement après ${Math.round((Date.now() - tPose) / 1000)} s`);
    else rapport.secondesPoseCamera = Math.round((Date.now() - tPose) / 1000);
    await verifieInterface(p, nomProfil, 'jeu');
    await capture(p, outil, nomProfil, 'jeu', rapport, true);

    // 3. Budget de rendu (comme threejs-debug-profiler : appels de dessin, triangles, mémoire)
    const info = await p.evaluate(() => { const r = window.__essai && window.__essai.renderer; if (!r) return null;
      return { appelsDessin: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programmes: (r.info.programs || []).length }; });
    rapport.budget = info;
    if (!info) alerte(nomProfil, 'budget de rendu illisible (accroche window.__essai introuvable)');
    else {
      ok(`budget : ${info.appelsDessin} appels de dessin, ${(info.triangles / 1e6).toFixed(2)} M triangles, ${info.textures} textures, ${info.programmes} shaders`);
      const fr = path.join(REF, `${nomProfil}_budget.json`);
      if (opt('maj-references')) fs.writeFileSync(fr, JSON.stringify(info, null, 2) + '\n');
      else if (fs.existsSync(fr)) { const ref = JSON.parse(fs.readFileSync(fr, 'utf8'));
        ['appelsDessin', 'triangles', 'textures'].forEach((k) => { if (info[k] > ref[k] * (1 + BUDGET_MARGE)) alerte(nomProfil, `budget : ${k} ${info[k]} contre ${ref[k]} à la référence (+${Math.round((info[k] / ref[k] - 1) * 100)} %)`); }); }
    }

    // 4. Erreurs relevées pendant tout l'essai
    rapport.erreurs = erreurs;
    if (!erreurs.length) ok('aucune erreur JavaScript ni fichier manquant');
    [...new Set(erreurs)].forEach((e) => echec(nomProfil, e));
  } catch (e) {
    echec(nomProfil, 'essai interrompu : ' + e.message.split('\n')[0]);
    rapport.interrompu = e.message;
  } finally { await b.close(); }
  rapport.secondes = Math.round((Date.now() - t0) / 1000);
  return rapport;
}

module.exports = { analyse };
if (require.main === module) (async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const profils = val('profil') ? [val('profil')] : Object.keys(PROFILS);
  const rapports = [];
  for (const pr of profils) { if (!PROFILS[pr]) { console.error('profil inconnu : ' + pr); process.exit(2); } rapports.push(await essaie(pr)); }
  const v = (fs.readFileSync(path.join(DEPOT, 'index.html'), 'utf8').match(/· version (\d+)/) || [])[1];
  fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify({ version: v, date: new Date().toISOString(), echecs, alertes, rapports }, null, 2) + '\n');
  console.log(`\nVersion ${v} : ${echecs.length ? echecs.length + ' échec(s)' : 'tout passe'}${alertes.length ? ', ' + alertes.length + ' alerte(s)' : ''}. Rapport : tests/resultats/rapport.json`);
  process.exit(echecs.length ? 1 : 0);
})();
