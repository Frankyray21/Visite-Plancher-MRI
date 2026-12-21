// Empreintes du site : sw.js (LISTE, VERSION), version.json et le numéro écrit dans index.html.
//
//   node tests/empreintes.mjs                 vérifie seulement (sortie 1 au moindre écart)
//   node tests/empreintes.mjs --maj           recalcule les empreintes, même numéro de page
//   node tests/empreintes.mjs --page 255      passe à la page 255 (textes « · version N », PWA.VERSION, sw.js, version.json)
//   node tests/empreintes.mjs --ajoute f.txt  ajoute un fichier à la liste hors ligne (avec --maj ou --page)
//
// Règle : VERSION = <page>-<8 premiers caractères du SHA-256 de JSON.stringify(LISTE sans index.html)>. index.html n'y entre pas (il contient
// lui-même la version) : le suffixe ne change que si un autre fichier change. Chaque entrée de LISTE : u = adresse, h = SHA-256, o = octets.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DEPOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const page = val('--page'), ajoute = val('--ajoute'), ecrit = args.includes('--maj') || !!page;
if (page !== null && !/^\d+$/.test(page)) { console.error('--page attend un numéro'); process.exit(2); }
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const lit = (f) => fs.readFileSync(path.join(DEPOT, f));
const RE_LISTE = /const LISTE = (\[.*?\]);/, RE_SW = /const VERSION = "([^"]*)"/, RE_PWA = /(var PWA = \{ ACTIF: true, VERSION: ")([^"]*)"/, RE_VUE = /· version \d+/g;

let sw = lit('sw.js').toString('utf8'), html = lit('index.html').toString('utf8');
const liste = JSON.parse(sw.match(RE_LISTE)[1]), vj = JSON.parse(lit('version.json')), ecarts = [];
if (ajoute && !liste.some((f) => f.u === ajoute)) liste.push({ u: ajoute, h: '', o: 0 });
const suffixe = (L) => sha(JSON.stringify(L.filter((f) => f.u !== 'index.html'))).slice(0, 8);
const somme = (L) => L.reduce((s, f) => s + f.o, 0);

if (ecrit) {
  for (const f of liste) if (f.u !== 'index.html') { const b = lit(f.u); f.h = sha(b); f.o = b.length; }
  const n = page ? +page : vj.page, version = n + '-' + suffixe(liste);
  html = html.replace(RE_PWA, (_, a) => a + version + '"').replace(RE_VUE, '· version ' + n);
  fs.writeFileSync(path.join(DEPOT, 'index.html'), html);
  const i = liste.find((f) => f.u === 'index.html'), b = lit('index.html'); i.h = sha(b); i.o = b.length;
  sw = sw.replace(RE_LISTE, () => 'const LISTE = ' + JSON.stringify(liste) + ';').replace(RE_SW, () => 'const VERSION = "' + version + '"');
  fs.writeFileSync(path.join(DEPOT, 'sw.js'), sw);
  Object.assign(vj, { version, page: n, fichiers: liste.length, octets: somme(liste) });
  fs.writeFileSync(path.join(DEPOT, 'version.json'), JSON.stringify(vj));
}

// vérification, toujours relue sur le disque
sw = lit('sw.js').toString('utf8'); html = lit('index.html').toString('utf8');
const L = JSON.parse(sw.match(RE_LISTE)[1]), v = JSON.parse(lit('version.json'));
for (const f of L) { let b; try { b = lit(f.u); } catch (e) { ecarts.push(f.u + ' : fichier absent'); continue; }
  if (b.length !== f.o) ecarts.push(f.u + ' : ' + b.length + ' octets, liste ' + f.o); if (sha(b) !== f.h) ecarts.push(f.u + ' : empreinte différente'); }
const attendu = v.page + '-' + suffixe(L);
for (const [ou, x] of [['version.json', v.version], ['sw.js', sw.match(RE_SW)[1]], ['index.html (PWA.VERSION)', html.match(RE_PWA)[2]]]) if (x !== attendu) ecarts.push(ou + ' : ' + x + ', attendu ' + attendu);
for (const t of html.match(RE_VUE)) if (t !== '· version ' + v.page) ecarts.push('index.html : « ' + t + ' », attendu version ' + v.page);
if (v.fichiers !== L.length) ecarts.push('version.json : ' + v.fichiers + ' fichiers, liste ' + L.length);
if (v.octets !== somme(L)) ecarts.push('version.json : ' + v.octets + ' octets, liste ' + somme(L));
if (ecarts.length) { console.error('✗ ' + ecarts.length + ' écart(s) :\n  ' + ecarts.join('\n  ')); process.exit(1); }
console.log('✓ version ' + v.version + ' : ' + L.length + ' fichiers, ' + v.octets + ' octets, toutes les empreintes correspondent');
