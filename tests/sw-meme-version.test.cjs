// Une page corrigée SANS changer le numéro de version (« version 253 (suite) ») doit quand même remplacer l'ancienne copie hors ligne.
// Le vrai sw.js tourne ici dans un bac à sable (caches et réseau simulés, liste réduite) : aucun navigateur, aucun réseau.
//   node --test tests/sw-meme-version.test.cjs
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), SITE = 'https://visite.test/v/';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function appareil() {
  const boites = new Map(), telecharges = [];
  const cle = (r) => (typeof r === 'string' ? r : r.url);
  const boite = (n) => { if (!boites.has(n)) boites.set(n, new Map()); const m = boites.get(n);
    return { match: async (r) => { const x = m.get(cle(r)); return x && x.clone(); }, put: async (r, x) => { m.set(cle(r), x); } }; };
  const caches = { open: async (n) => boite(n), keys: async () => [...boites.keys()], delete: async (n) => boites.delete(n) };
  // installe puis active la version du site donnée ; rend la fonction qui ouvre la page sans réseau
  return { boites, telecharges, async visite(fichiers) {
    const liste = Object.entries(fichiers).map(([u, t]) => ({ u, h: sha(t), o: Buffer.byteLength(t) }));
    const code = SW.replace(/const LISTE = \[.*?\];/, () => 'const LISTE = ' + JSON.stringify(liste) + ';').replace(/const EXTERNES = \[.*?\];/, 'const EXTERNES = [];').replace(/const POLICES = "[^"]*";/, 'const POLICES = null;');
    const ev = {}, self = { registration: { scope: SITE }, location: new URL(SITE), addEventListener: (n, f) => { ev[n] = f; }, clients: { matchAll: async () => [], claim: async () => {} }, skipWaiting() {} };
    let enLigne = true;
    const fetch = async (r) => { if (!enLigne) throw new Error('hors ligne'); const u = cle(r).slice(SITE.length); telecharges.push(u); return fichiers[u] === undefined ? new Response('', { status: 404 }) : new Response(fichiers[u]); };
    vm.runInNewContext(code, { self, caches, fetch, crypto: crypto.webcrypto, URL, Response, Promise, JSON, Date, Math, String, Array, Object, Uint8Array, Error });
    const attend = async (n) => { let p; ev[n]({ waitUntil: (x) => { p = x; } }); await p; };
    await attend('install'); await attend('activate'); enLigne = false;
    return async (u, mode) => { let p; ev.fetch({ request: { url: SITE + u, method: 'GET', mode: mode || 'cors' }, respondWith: (x) => { p = x; } }); return (await p).text(); };
  } };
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
