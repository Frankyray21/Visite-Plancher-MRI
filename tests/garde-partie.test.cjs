// Garde de la partie (inter_garde_partie.js), sans navigateur : ce que la personne a rempli revient après un rechargement, et aussi dans l'application
// Android quand la page est tuée faute de mémoire (le sessionStorage part avec elle).  Lancer : node --test tests/garde-partie.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = path.join(__dirname, '..'), HTML = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8'), debut = HTML.indexOf('// ---- inter_garde_partie.js'), GARDE = HTML.slice(debut, HTML.indexOf('\n</script>', debut));
const stock = (m = {}) => ({ m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } });
// l'objet que MainActivity.java offre à la page : deux méthodes, null efface
const app = (m = {}) => ({ m, lit: (k) => (k in m ? m[k] : null), garde: (k, v) => { if (v === null) delete m[k]; else m[k] = v; } });

/** Une page qui s'ouvre : foreuse choisie, on est entré dans la visite. */
function page(session, pont, local = stock()) {
  const dit = [], I = { carteRemplir: { ACTIF: true, remplie: false, heure: '', rep: {}, txt: {}, nom: '' }, ronde: { ACTIF: true, vus: {}, actif: false, demarre() { this.actif = true; } }, message: (t) => dit.push(t) };
  const window = { __inter71: I, __foreuse: { type: 'stm' }, __accueil: { ouvert: false, entrees: 1 }, addEventListener() {} }; if (pont) window.VisitePartie = pont;
  new Function('window', 'document', 'sessionStorage', 'localStorage', 'setTimeout', 'setInterval', GARDE)(window, { addEventListener() {} }, session, local, () => {}, () => {}); assert.equal(window.__garde.erreur, null);
  return { I, dit, G: window.__garde }; }
const remplit = (p) => { p.I.carteRemplir.rep.q1 = 'oui'; p.I.carteRemplir.nom = 'Essai'; p.I.ronde.vus.pp0 = true; p.I.ronde.actif = true; p.G.garde(); assert.equal(p.G.erreur, null); };

test('garde : carte et ronde reviennent après un rechargement, et la personne le sait', () => {
  const s = stock(); remplit(page(s)); const p = page(s); assert.deepEqual(p.I.carteRemplir.rep, { q1: 'oui' }); assert.equal(p.I.carteRemplir.nom, 'Essai'); assert.equal(p.I.ronde.actif, true); assert.match(p.dit.join(' '), /carte de travail, ronde/);
  p.G.efface(); assert.deepEqual(page(s).I.carteRemplir.rep, {}, '« Nouvelle partie » n’efface pas'); });

test('garde : application Android, page tuée faute de mémoire', () => {
  const pont = app(), s = stock(); remplit(page(s, pont)); assert.deepEqual(s.m, {}, 'écrit dans le sessionStorage de la page');
  const p = page(stock(), pont); assert.deepEqual(p.I.carteRemplir.rep, { q1: 'oui' }, 'partie perdue avec la page'); assert.equal(p.I.ronde.actif, true);
  p.G.efface(); assert.deepEqual(pont.m, {}); assert.deepEqual(page(stock(), pont).I.carteRemplir.rep, {}); });

test('application Android : l’arrêt du moteur d’affichage est traité, le pont porte les mêmes noms', () => {
  const J = fs.readFileSync(path.join(RACINE, 'android/app/src/main/java/io/github/frankyray21/visiteplancher/MainActivity.java'), 'utf8'), f = J.slice(J.indexOf('public boolean onRenderProcessGone'));
  assert.match(f.slice(0, f.indexOf('\n            }')), /return true;/, 'Android ferme l’app d’un coup'); assert.match(J, /addJavascriptInterface\(partie, "VisitePartie"\)/); assert.equal((J.match(/@JavascriptInterface\n\s+public (String lit\(String cle\)|void garde\(String cle, String valeur\))/g) || []).length, 2); });

test('« Nouvelle partie » : deux touchers, et le nom de la personne d’avant part aussi', () => {
  const local = stock({ 'visite-carte-nom': 'Personne A' }), s = stock(), p = page(s, null, local); remplit(p); p.G.efface(); assert.deepEqual(s.m, {}); assert.deepEqual(local.m, {}, 'le nom reste sur l’appareil');
  const i = HTML.indexOf('// ---- inter_pointage_v216.js'), BILAN = HTML.slice(i, HTML.indexOf('\n</script>', i)), E = {}, minuteries = []; let recharges = 0, effaces = 0;
  const element = () => ({ ecouteurs: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, focus() {}, addEventListener(t, f) { (this.ecouteurs[t] = this.ecouteurs[t] || []).push(f); }, querySelector(q) { return E[q] || (E[q] = element()); }, querySelectorAll: () => [] });
  const document = { createElement: element, head: element(), body: element(), addEventListener() {}, getElementById: () => null, querySelector: () => null }, window = { __inter71: { ACTIF: true }, __garde: { efface() { effaces++; } }, addEventListener() {} };
  new Function('window', 'document', 'location', 'setTimeout', 'setInterval', BILAN)(window, document, { reload() { recharges++; } }, (f, ms) => { minuteries.push([f, ms]); }, () => {});
  window.__pointage.ouvre(); const b = E['.bl-neuf'], touche = (t) => b.ecouteurs.click.forEach((f) => f({ timeStamp: t, isTrusted: true, preventDefault() {}, stopPropagation() {} }));
  touche(1000); assert.equal(recharges, 0, 'un seul toucher efface tout'); assert.match(b.textContent, /Tout effacer/); touche(1200); assert.equal(recharges, 0, 'un double appui efface tout');
  minuteries.filter((m) => m[1] === 3000).forEach((m) => m[0]()); assert.equal(b.textContent, 'Nouvelle partie'); touche(9000); assert.equal(recharges, 0, 'le premier toucher compte encore après 3 s'); touche(9800); assert.deepEqual([recharges, effaces], [1, 1]); });
