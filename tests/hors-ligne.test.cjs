// Tout ce que la page demande doit venir du dépôt et être dans la liste hors ligne de sw.js (visite utilisée sous terre, sans réseau).
//   node --test tests/hors-ligne.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const DEPOT = path.join(__dirname, '..'), lit = (f) => fs.readFileSync(path.join(DEPOT, f));
const HTML = lit('index.html').toString('utf8'), SW = lit('sw.js').toString('utf8');
const LISTE = JSON.parse(SW.match(/const LISTE = (\[.*?\]);/)[1]), DANS = new Map(LISTE.map((f) => [f.u, f]));

test('aucun script, style ou police ne vient d\'un autre site', () => {
  const scripts = [...HTML.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 4, 'balises <script src> introuvables');
  for (const s of scripts) { assert.ok(!/^(https?:)?\/\//.test(s), s + ' vient d\'un autre site'); assert.ok(DANS.has(s), s + ' absent de la liste hors ligne'); }
  assert.ok(!/cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(HTML + SW), 'adresse de CDN restée dans la page ou le service worker');
  const polices = [...HTML.matchAll(/@font-face \{[^}]*url\(([^)]+)\)/g)].map((m) => m[1]); assert.equal(polices.length, 5, 'polices Barlow : ' + polices.length + ' au lieu de 5');
  for (const u of polices) assert.ok(DANS.has(u), u + ' absent de la liste hors ligne');
  assert.ok(!/<link\b[^>]*rel="stylesheet"/.test(HTML), 'feuille de style externe dans la page');
});

test('three.js et polices : chaque fichier de vendor/ est dans la liste, avec sa vraie empreinte', () => {
  const fichiers = []; (function va(d) { for (const n of fs.readdirSync(path.join(DEPOT, d))) { const f = d + '/' + n; if (fs.statSync(path.join(DEPOT, f)).isDirectory()) va(f); else fichiers.push(f); } })('vendor');
  for (const n of ['/LICENSE', '/OFL.txt']) assert.ok(fichiers.some((f) => f.endsWith(n)), 'licence absente : ' + n);
  for (const f of fichiers) { const e = DANS.get(f), b = lit(f); assert.ok(e, f + ' absent de la liste hors ligne');
    assert.equal(e.o, b.length, f + ' : taille'); assert.equal(e.h, crypto.createHash('sha256').update(b).digest('hex'), f + ' : empreinte'); }
  // les trois scripts du trait épais sont demandés plus tard, par un dossier et des noms séparés
  const m = HTML.match(/var base = "([^"]+)", fichiers = (\[[^\]]+\]), i = 0;/); assert.ok(m, 'chargement du trait épais introuvable');
  for (const n of JSON.parse(m[2])) assert.ok(DANS.has(m[1] + n), m[1] + n + ' absent de la liste hors ligne');
});

test('les voix de la visite narrée, que plus aucun bouton ne joue, ne se téléchargent plus ; « #video » le dit quand le réseau manque', async () => {
  assert.deepEqual(LISTE.filter((f) => f.u.startsWith('voix/')), []); assert.match(HTML, /#accueil \.acc-narree\{display:none!important\}/, 'un bouton joue les voix : les remettre dans la liste');
  const i = HTML.indexOf('// ---- inter_voix_v157.js'), MODULE = HTML.slice(i, HTML.indexOf('\n  // ---- ', i + 10)), blocs = ['1', '2', '3'].map((id) => ({ id })), joues = [], crees = [];
  for (const { id } of [...HTML.matchAll(/\{"id":"(\w+)","o":"[FT]","c":\{/g)].map((m) => ({ id: m[1] }))) assert.ok(fs.existsSync(path.join(DEPOT, 'voix', 'bloc_' + id + '.mp3')), 'voix/bloc_' + id + '.mp3 absent du site');
  const element = () => { const e = { style: {}, classList: { add() {}, remove() {} }, hidden: false, enfants: {}, ecoute: {}, appendChild() {}, insertBefore() {}, addEventListener(t, f) { e.ecoute[t] = f; }, querySelector: (s) => e.enfants[s] || (e.enfants[s] = { textContent: '' }) }; Object.defineProperty(e, 'firstChild', { get: () => e.enfants.premier || (e.enfants.premier = element()) }); crees.push(e); return e; };
  const NV = { ACTIF: true, BLOCS: blocs, joue: (d) => joues.push(d), arrete() {} }, demandes = []; let reseau = false, absent = null; class Son { play() { return Promise.resolve(); } pause() {} }
  const fen = { __narrationV155: NV, Audio: Son, URL: { createObjectURL: () => 'blob:x' }, fetch: (u) => { demandes.push(u); return !reseau && u !== 'voix/bloc_1.mp3' ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve({ ok: u !== absent, status: 404, blob: () => Promise.resolve({}) }); } };
  new Function('window', 'document', 'fetch', 'URL', MODULE)(fen, { createElement: element, head: element(), body: element(), getElementById: () => null }, fen.fetch, fen.URL); const attend = () => new Promise((ok) => setTimeout(ok, 20)), K = fen.__voixV157;
  NV.joue(0); const boite = crees.find((e) => e.id === 'voix157-invite'), dit = () => boite.querySelector('span').textContent, clic = async () => { boite.firstChild.ecoute.click(); await attend(); };
  await clic(); assert.equal(K.etat, 'reseau'); assert.deepEqual(joues, [], 'la visite part muette'); assert.equal(boite.hidden, false); assert.match(dit(), /en ligne seulement.*réseau/); assert.equal(boite.querySelector('b').textContent, '▶ Réessayer');
  reseau = true; absent = 'voix/bloc_3.mp3'; demandes.length = 0; await clic(); assert.deepEqual(demandes, ['voix/bloc_2.mp3', 'voix/bloc_3.mp3'], 'la voix déjà chargée est redemandée'); assert.deepEqual(joues, [0], 'un fichier absent du site bloque la visite'); assert.equal(boite.hidden, true); });

test('modèles, textures et images nommés dans la page : dans la liste hors ligne', () => {
  const noms = new Set([...HTML.matchAll(/["']((?:[\w-]+\/)*[\w-]+\.(?:txt|jpg|png|webmanifest))["']/g)].map((m) => m[1]));
  assert.ok(noms.size > 60, 'trop peu de fichiers trouvés dans la page : ' + noms.size);
  const absents = [...noms].filter((n) => fs.existsSync(path.join(DEPOT, n)) ? !DANS.has(n) : true);
  assert.deepEqual(absents, []);
});
