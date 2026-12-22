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

test('modèles, textures et images nommés dans la page : dans la liste hors ligne', () => {
  const noms = new Set([...HTML.matchAll(/["']((?:[\w-]+\/)*[\w-]+\.(?:txt|jpg|png|webmanifest))["']/g)].map((m) => m[1]));
  assert.ok(noms.size > 60, 'trop peu de fichiers trouvés dans la page : ' + noms.size);
  const absents = [...noms].filter((n) => fs.existsSync(path.join(DEPOT, n)) ? !DANS.has(n) : true);
  assert.deepEqual(absents, []);
});
