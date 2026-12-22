// Une page corrigée SANS changer le numéro de version (« version 253 (suite) ») doit quand même remplacer l'ancienne copie hors ligne.
// Le vrai sw.js tourne ici dans un bac à sable (caches et réseau simulés, liste réduite) : aucun navigateur, aucun réseau.
//   node --test tests/sw-meme-version.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), SITE = 'https://visite.test/v/';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function appareil() {
  const boites = new Map(), telecharges = [];
  const cle = (r) => (typeof r === 'string' ? r : r.url), occupe = () => [...boites.values()].reduce((n, m) => n + [...m.values()].reduce((k, x) => k + x.octets, 0), 0);
  const boite = (n) => { if (!boites.has(n)) boites.set(n, new Map()); const m = boites.get(n);
    return { match: async (r) => { const x = m.get(cle(r)); return x && x.clone(); }, put: async (r, x) => { const o = (await x.clone().arrayBuffer()).byteLength; if (occupe() + o > A.place) throw Object.assign(new Error('Quota exceeded.'), { name: 'QuotaExceededError' }); x.octets = o; m.set(cle(r), x); } }; };
  const caches = { open: async (n) => boite(n), keys: async () => [...boites.keys()], delete: async (n) => boites.delete(n) };
  // installe puis active la version du site donnée ; rend la fonction qui ouvre la page sans réseau
  const A = { boites, telecharges, occupe, place: Infinity, async visite(fichiers) {
    const liste = Object.entries(fichiers).map(([u, t]) => ({ u, h: sha(t), o: Buffer.byteLength(t) }));
    const code = SW.replace(/const LISTE = \[.*?\];/, () => 'const LISTE = ' + JSON.stringify(liste) + ';');
    const ev = {}, self = { registration: { scope: SITE }, location: new URL(SITE), addEventListener: (n, f) => { ev[n] = f; }, clients: { matchAll: async () => [], claim: async () => {} }, skipWaiting() {} };
    let enLigne = true;
    const fetch = async (r) => { if (!enLigne) throw new Error('hors ligne'); const u = cle(r).slice(SITE.length); telecharges.push(u); return fichiers[u] === undefined ? new Response('', { status: 404 }) : new Response(fichiers[u]); };
    vm.runInNewContext(code, { self, caches, fetch, crypto: crypto.webcrypto, URL, Response, Promise, JSON, Date, Math, String, Array, Object, Uint8Array, Error });
    const attend = async (n) => { let p; ev[n]({ waitUntil: (x) => { p = x; } }); await p; };
    await attend('install'); await attend('activate'); enLigne = false;
    return async (u, mode) => { let p; ev.fetch({ request: { url: SITE + u, method: 'GET', mode: mode || 'cors' }, respondWith: (x) => { p = x; } }); return (await p).text(); };
  } };
  return A;
}

test('même numéro de version, page corrigée : la correction arrive hors ligne, le reste n\'est pas retéléchargé', async () => {
  const a = appareil();
  await a.visite({ 'index.html': 'page fautive', 'foreuse.txt': 'modele' });
  a.telecharges.length = 0;
  const ouvre = await a.visite({ 'index.html': 'page corrigée', 'foreuse.txt': 'modele' });
  assert.equal(await ouvre('', 'navigate'), 'page corrigée');
  assert.equal(await ouvre('index.html'), 'page corrigée');
  assert.equal(await ouvre('foreuse.txt'), 'modele');
  assert.deepEqual(a.telecharges, ['index.html']);
  assert.equal(a.boites.size, 1, 'une seule copie du site reste sur l\'appareil');
});

test('mise à jour sur un appareil plein : l\'ancienne version reste entière, et les copies en double sont rendues', async () => {
  const a = appareil(), v1 = { 'index.html': 'page 1', 'foreuse.txt': 'modele'.repeat(50), 'roche.txt': 'roche'.repeat(50) }, ouvre = await a.visite(v1), plein = a.occupe(); a.place = plein + 400;
  await assert.rejects(a.visite({ ...v1, 'index.html': 'page 2' }), /quota/i);
  assert.equal(a.occupe(), plein, 'la mise à jour ratée garde ' + (a.occupe() - plein) + ' octets'); assert.equal(await ouvre('', 'navigate'), 'page 1'); assert.equal(await ouvre('roche.txt'), v1['roche.txt']);
  a.place = Infinity; assert.equal(await (await a.visite({ ...v1, 'index.html': 'page 2' }))('', 'navigate'), 'page 2'); });

test('première installation sur un appareil plein : ce qui est déjà téléchargé reste pour la reprise', async () => {
  const a = appareil(), v = {}; for (let k = 0; k < 9; k++) v[k ? 'f' + k + '.txt' : 'index.html'] = 'contenu ' + k + ' '.repeat(90); a.place = 500;
  await assert.rejects(a.visite(v), /quota/i); const deja = a.occupe(); assert.ok(deja > 0, 'tout est à refaire'); a.telecharges.length = 0; a.place = Infinity; await a.visite(v); assert.ok(a.telecharges.length < 9, 'tout a été retéléchargé'); });
