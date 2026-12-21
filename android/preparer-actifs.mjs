// Prépare les actifs de l'APK hors ligne : TOUT ce que la visite charge est copié dans android/app/src/main/assets/web/.
//
//   node android/preparer-actifs.mjs            (depuis la racine du dépôt ; demande le réseau pour three.js, les polices et l'app Procédures)
//
// Chaque fichier est rangé sous son adresse web : web/<hôte>/<chemin>. L'app Android sert ces fichiers à la place du réseau,
// à la même adresse qu'en ligne (https://frankyray21.github.io/Visite-Plancher-MRI/…). La page se croit donc chez elle : la tablette
// des procédures (même origine) marche dans son cadre, sans réseau.
// Une adresse avec « ?requête » est rangée sous <chemin>~<12 premiers hex du MD5 de la requête> (même calcul dans MainActivity.java).
// web/_index.json donne, pour chaque fichier : [type MIME, octets].
//
// Ce qui est copié :
//   1. le site : les fichiers de la LISTE de sw.js (page, modèles, voix, icônes) + la vidéo de l'accueil (video/) ;
//      dans index.html, PWA.ACTIF passe à false (pas de service worker ni d'offre « hors ligne » : tout est déjà dans l'app) ;
//   2. three.js r128 (jsDelivr) et les polices Barlow (Google Fonts, fichiers woff2) ;
//   3. l'app Procédures-Forage-MRI (tablette du power pack), parcourue lien par lien à partir de sa page d'accueil.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DEPOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SORTIE = path.join(DEPOT, 'android/app/src/main/assets/web');
const SITE = 'https://frankyray21.github.io/Visite-Plancher-MRI/';
const PROCEDURES = 'https://frankyray21.github.io/Procedures-Forage-MRI/';
const HOTES_EXTERNES = ['cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SANS_RESEAU = process.argv.includes('--sans-reseau'); // essai local : seulement le site (three.js : THREE_DIR)

const MIME = {
  html: 'text/html', htm: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json',
  webmanifest: 'application/manifest+json', txt: 'text/plain', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  svg: 'image/svg+xml', webp: 'image/webp', ico: 'image/x-icon', mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm',
  woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', pdf: 'application/pdf', glb: 'model/gltf-binary',
  gltf: 'model/gltf+json', wasm: 'application/wasm', xml: 'application/xml'
};
const mimeDe = (p) => MIME[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

// clé de rangement d'une adresse (même règle que MainActivity.cle())
function cle(adresse) {
  const u = new URL(adresse);
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  let k = u.host + p;
  const q = u.search.slice(1);
  if (q) k += '~' + crypto.createHash('md5').update(q).digest('hex').slice(0, 12);
  return k;
}

const index = {};
function ecrit(k, buf, mime) {
  const f = path.join(SORTIE, k);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, buf);
  index[k] = [mime, buf.length];
}

fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true });

// ---- 1. le site
const sw = fs.readFileSync(path.join(DEPOT, 'sw.js'), 'utf8');
const LISTE = JSON.parse(sw.match(/const LISTE = (\[.*?\]);/)[1]);
const EXTERNES = JSON.parse(sw.match(/const EXTERNES = (\[.*?\]);/)[1]);
const POLICES = JSON.parse(sw.match(/const POLICES = ("[^"]*"|null);/)[1]);
const fichiersSite = LISTE.map((f) => f.u);
for (const d of ['video']) for (const n of fs.readdirSync(path.join(DEPOT, d))) if (!fichiersSite.includes(d + '/' + n)) fichiersSite.push(d + '/' + n);
let octetsSite = 0;
for (const u of fichiersSite) {
  let buf = fs.readFileSync(path.join(DEPOT, u));
  if (u === 'index.html') {
    const avant = 'var PWA = { ACTIF: true,';
    let t = buf.toString('utf8');
    if (!t.includes(avant)) throw new Error('index.html : « ' + avant + ' » introuvable (module hors ligne changé ?)');
    t = t.replace(avant, 'var PWA = { ACTIF: false, APK: true,');
    buf = Buffer.from(t, 'utf8');
  }
  ecrit(cle(SITE + u), buf, mimeDe(u));
  octetsSite += buf.length;
}
console.log('site : ' + fichiersSite.length + ' fichiers, ' + (octetsSite / 1e6).toFixed(1) + ' Mo');

// ---- 2 et 3. three.js, polices, app Procédures (réseau)
async function telecharge(adresse) {
  const r = await fetch(adresse, { headers: { 'User-Agent': UA } });
  if (!r.ok) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  const type = (r.headers.get('content-type') || '').split(';')[0].trim();
  return { buf, type };
}

const vus = new Set();
const manques = [];
async function prend(adresse, obligatoire, suivre) {
  const k = cle(adresse);
  if (vus.has(k) || index[k]) return null;
  vus.add(k);
  const r = await telecharge(adresse);
  if (!r) { if (obligatoire) manques.push(adresse); return null; }
  const p = new URL(adresse).pathname;
  const mime = /\.[a-z0-9]+$/i.test(p) ? mimeDe(p) : (r.type || (p.endsWith('/') ? 'text/html' : 'application/octet-stream'));
  ecrit(k, r.buf, mime);
  if (suivre && /^(text\/|application\/(json|javascript|manifest))/.test(mime)) await suit(adresse, r.buf.toString('utf8'), mime);
  return r;
}

// liens trouvés dans une page, un script, une feuille de style ou un manifeste de l'app Procédures
const EXT = 'html|js|mjs|css|json|webmanifest|png|jpe?g|gif|svg|webp|ico|mp3|mp4|webm|woff2?|ttf|otf|pdf|txt|glb|gltf|wasm|xml';
async function suit(base, texte, mime) {
  const trouves = new Set();
  for (const m of texte.matchAll(/https:\/\/[a-zA-Z0-9.-]+\/[^\s"'`()<>\\]*/g)) trouves.add(m[0]);
  for (const m of texte.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) trouves.add(new URL(m[1], base).href);
  for (const m of texte.matchAll(/(?:src|href|content)\s*=\s*["']([^"'#]+)["']/g)) { try { trouves.add(new URL(m[1], base).href); } catch (e) {} }
  const rel = new RegExp('["\'`]((?:\\.{0,2}/)?[\\w\\-./%]+\\.(?:' + EXT + ')(?:\\?[\\w=&.-]*)?)["\'`]', 'g');
  for (const m of texte.matchAll(rel)) {
    for (const b of [base, PROCEDURES]) { try { trouves.add(new URL(m[1], b).href); } catch (e) {} }
  }
  for (const t of trouves) {
    let u; try { u = new URL(t); } catch (e) { continue; }
    u.hash = '';
    const h = u.href;
    if (h.startsWith(PROCEDURES)) await prend(h, false, true);
    else if (HOTES_EXTERNES.includes(u.host)) await prend(h, false, true);
  }
}

if (!SANS_RESEAU) {
  for (const u of EXTERNES) await prend(u, true, false);
  if (POLICES) {
    const r = await prend(POLICES, true, false);
    if (r) await suit(POLICES, r.buf.toString('utf8'), 'text/css');
  }
  const r = await prend(PROCEDURES, true, true);
  if (!r) throw new Error('app Procédures introuvable : ' + PROCEDURES);
  if (manques.length) throw new Error('fichiers indispensables introuvables :\n  ' + manques.join('\n  '));
} else if (process.env.THREE_DIR) {
  for (const u of EXTERNES) {
    const rel = u.split('three@0.128.0/')[1];
    ecrit(cle(u), fs.readFileSync(path.join(process.env.THREE_DIR, rel)), 'text/javascript');
  }
}

fs.writeFileSync(path.join(SORTIE, '_index.json'), JSON.stringify(index));
const parHote = {};
for (const [k, v] of Object.entries(index)) { const h = k.startsWith(new URL(PROCEDURES).host + new URL(PROCEDURES).pathname) ? 'Procédures' : k.split('/')[0]; parHote[h] = (parHote[h] || 0) + v[1]; }
for (const [h, o] of Object.entries(parHote)) console.log('  ' + h + ' : ' + (o / 1e6).toFixed(2) + ' Mo');
const gros = Object.entries(index).sort((a, b) => b[1][1] - a[1][1]).slice(0, 40);
console.log('plus gros fichiers :'); for (const [k, v] of gros) console.log('  ' + (v[1] / 1e6).toFixed(2).padStart(7) + ' Mo  ' + k);
console.log(Object.keys(index).length + ' fichiers prêts dans ' + path.relative(DEPOT, SORTIE));
