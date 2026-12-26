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
  const A = { boites, telecharges, occupe, place: Infinity, pages: [], async visite(fichiers) {
    const liste = Object.entries(fichiers).map(([u, t]) => ({ u, h: sha(t), o: Buffer.byteLength(t) }));
    const code = SW.replace(/const LISTE = \[.*?\];/, () => 'const LISTE = ' + JSON.stringify(liste) + ';');
    const ev = {}, self = { registration: { scope: SITE }, location: new URL(SITE), addEventListener: (n, f) => { ev[n] = f; }, clients: { matchAll: async () => A.pages.map((id) => ({ id, postMessage() {} })), claim: async () => {} }, skipWaiting() {} };
    let enLigne = true;
    const fetch = async (r) => { if (!enLigne) throw new Error('hors ligne'); const u = cle(r).slice(SITE.length); telecharges.push(u); return fichiers[u] === undefined ? new Response('', { status: 404 }) : new Response(fichiers[u]); };
    vm.runInNewContext(code, { self, caches, fetch, crypto: crypto.webcrypto, URL, Response, Promise, JSON, Date, Math, String, Array, Object, Uint8Array, Error });
    const attend = async (n) => { let p; ev[n]({ waitUntil: (x) => { p = x; } }); await p; };
    await attend('install'); await attend('activate'); enLigne = false;
    const ouvre = async (u, mode, page) => { let p; ev.fetch({ clientId: page || '', request: { url: SITE + u, method: 'GET', mode: mode || 'cors' }, respondWith: (x) => { p = x; } }); return (await p).text(); };
    ouvre.etat = async () => { let p; ev.message({ data: { pwa: 'etat?' }, waitUntil: (x) => { p = x; } }); await p; }; return ouvre;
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

test('deux onglets pendant une mise à jour : celui qui n\'est pas rechargé garde ses fichiers, même retirés, sans réseau ; l\'ancien cache part avec lui', async () => {
  const a = appareil(), v1 = { 'index.html': 'page 1', 'foreuse.txt': 'modele 1', 'retire.txt': 'fichier retiré' }, v2 = { 'index.html': 'page 2', 'foreuse.txt': 'modele 2' }, v3 = { 'index.html': 'page 3', 'foreuse.txt': 'modele 3' };
  await a.visite(v1); a.pages = ['A', 'B']; let ouvre = await a.visite(v2);   // « recharger » dans l'onglet A : il revient sous un autre nom
  assert.equal(await ouvre('', 'navigate', 'A'), 'page 2'); a.pages = ['A2', 'B']; assert.equal(await ouvre('foreuse.txt', 'cors', 'A2'), 'modele 2');
  assert.equal(await ouvre('foreuse.txt', 'cors', 'B'), 'modele 1', 'l\'onglet resté ouvert reçoit les fichiers de la nouvelle version'); assert.equal(await ouvre('retire.txt', 'cors', 'B'), 'fichier retiré');
  await ouvre.etat(); assert.equal(a.boites.size, 2, 'ancien cache effacé sous l\'onglet ouvert'); assert.equal(await ouvre('retire.txt', 'cors', 'B'), 'fichier retiré');
  // une 2e mise à jour, B toujours ouvert : B garde la version 1, A2 la version 2
  ouvre = await a.visite(v3); assert.deepEqual([await ouvre('foreuse.txt', 'cors', 'B'), await ouvre('foreuse.txt', 'cors', 'A2'), await ouvre('foreuse.txt', 'cors', 'C')], ['modele 1', 'modele 2', 'modele 3']); assert.equal(a.boites.size, 3);
  a.pages = ['A2', 'C']; await ouvre.etat(); assert.equal(a.boites.size, 2, 'cache de l\'onglet fermé'); a.pages = ['C']; await ouvre.etat(); assert.equal(a.boites.size, 1, 'une seule copie du site à la fin'); assert.equal(await ouvre('foreuse.txt', 'cors', 'C'), 'modele 3'); });
