// Fiche d'inspection et ronde d'entretien, sans navigateur : les vrais modules de la page, joués avec leurs vrais gestes dans un écran simulé,
// pour les deux foreuses. L'essai complet (tests/essai-visite.cjs) ne joue que la STM-1500.  Lancer : node --test tests/papiers.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = path.join(__dirname, '..'), HTML = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const THREE = require(path.join(RACINE, 'vendor', 'three-0.128.0', 'build', 'three.min.js'));

// texte d'un module de la page, de son titre au titre du suivant
function leModule(nom) { const i = HTML.indexOf('// ---- ' + nom), j = HTML.indexOf('\n  // ---- ', i + 10); assert.ok(i > 0 && j > i, nom + ' introuvable'); return HTML.slice(i, j); }
// élément simulé : garde ses écouteurs, ne dessine rien
function element() { const e = { ecouteurs: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: { setProperty() {} }, hidden: false, innerHTML: '', textContent: '',
  setAttribute() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], contains: () => false, getBoundingClientRect: () => ({ bottom: 0, height: 0 }), addEventListener(t, f) { (e.ecouteurs[t] = e.ecouteurs[t] || []).push(f); } }; return e; }
const evenement = (cible) => ({ isTrusted: false, target: cible, preventDefault() {}, stopPropagation() {} });
const cible = (attributs) => { const t = Object.assign(element(), { getAttribute: (k) => (k in attributs ? attributs[k] : null), hasAttribute: (k) => k in attributs, closest: () => t }); return t; };
const envoie = (el, type, c) => el.ecouteurs[type].forEach((f) => f(evenement(c)));

function monde(type) {
  const M = { crees: [], messages: [], attente: [], minuteries: [], zones: [], scene: new THREE.Scene(), FOREUSE: { type: null, TYPES: {}, quand: (f) => M.attente.push(f) } };
  M.document = { createElement: () => { const e = element(); M.crees.push(e); return e; }, head: element(), body: element(), documentElement: element(), activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
  M.I = { ACTIF: true, etat: {}, partage: { groupeMarche: false }, inspectionSSE: {}, zones: M.zones, zone: (z) => { M.zones.push(z); return z; }, anime() {}, prepare() {}, vu: () => true, message: (t) => M.messages.push(t) };
  M.window = { __inter71: M.I, innerWidth: 900, innerHeight: 700, matchMedia: () => ({ matches: false }) };
  M.joue = (nom) => { const E = { window: M.window, document: M.document, THREE, scene: M.scene, FOREUSE: M.FOREUSE, mobiles: {}, foreuse: null, renderer: null, etat: { x: 0, z: 0 }, cam: new THREE.PerspectiveCamera(), etape: 18, typo: (t) => t,
      innerWidth: 900, innerHeight: 700, matchMedia: M.window.matchMedia, localStorage: { getItem: () => null, setItem() {} }, setTimeout: (f) => { M.minuteries.push(f); }, setInterval() {}, performance: { now: () => 1e6 }, fetch: () => new Promise(() => {}) };
    new Function(...Object.keys(E), leModule(nom))(...Object.values(E)); };
  M.choisit = () => { M.FOREUSE.type = type; M.attente.forEach((f) => f()); };
  return M; }

for (const type of ['stm', 'dr']) {
  test(`fiche d'inspection : remplie et signée avec ses boutons (${type})`, () => {
    const M = monde(type); M.joue('inter_fiche_inspection_v199.js'); M.choisit(); const F = M.window.__ficheInspection, el = M.crees.find((e) => e.id === 'fiche199'), n = (id) => F.SECTIONS.find((s) => s.id === id).L.length;
    F.ouvre(); envoie(el, 'click', cible({ 'data-k': 'ap', 'data-n': '1' })); assert.equal(F.t.ap1, undefined, 'après démarrage coché avant les vérifications avant démarrage');
    for (let k = 1; k <= n('av'); k++) envoie(el, 'click', cible({ 'data-k': 'av', 'data-n': String(k) }));
    if (type === 'stm') M.I.partage.groupeMarche = true;   // bouton vert du groupe ; celui de la DR1500-U n'en a pas dans le jeu
    for (let k = 1; k <= n('ap'); k++) envoie(el, 'click', cible({ 'data-k': 'ap', 'data-n': String(k) }));
    for (const [c, v] of [['nom', 'Essai'], ['foreuse', 'F-1']]) envoie(el, 'input', Object.assign(cible({ 'data-c': c }), { value: v }));
    envoie(el, 'click', cible({ 'data-quart': 'JOUR' })); envoie(el, 'click', cible({ 'data-a': 'signe' }));
    assert.equal(Object.keys(F.t).length, n('av') + n('ap')); assert.equal(F.signee, true); });

  test(`ronde d'entretien : se termine, et demande si un item rouge est conforme (${type})`, () => {
    const M = monde(type), t = {}, rouges = [4, 11, 21, 22];
    ['Coupleur_600V', 'Piece_tubeEau', 'Poste_secours_15', 'Piece_trousseZenith', 'Piece_bacHuile', 'Poste_secours_4', 'SM_Porte_Battant', 'Rack_tiges'].concat(type === 'stm' ? ['Groupe_hydraulique', 'Graisseur_F_0_fixe', 'Graisseur_C_0_fixe', 'Graisseur_D_0_fixe'] : ['Groupe_DR1500U'])
      .forEach((nom, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); o.name = nom; o.position.x = k; M.scene.add(o); });
    const liste = (nb, r) => Array.from({ length: nb }, (_, k) => ({ n: k + 1, q: 'item ' + (k + 1), r: r.includes(k + 1) ? 1 : 0 }));
    M.I.ficheInspection = { ACTIF: true, ouvert: false, t, SECTIONS: [{ id: 'av', L: liste(25, rouges) }, { id: 'ap', L: liste(10, []) }], ouvre() {}, ferme() {}, coche(s, n) { const v = t[s + n]; if (!v) t[s + n] = 'c'; else if (v === 'c') t[s + n] = 'x'; else delete t[s + n]; } };
    M.joue('inter_ronde_entretien_v218.js'); M.choisit(); const K = M.window.__ronde, question = () => M.crees.find((e) => e.id === 'ronde-q'), repond = (v) => envoie(question(), 'click', cible({ 'data-v': v }));
    K.demarre(); M.zones.filter((z) => /^ronde /.test(z.marque) && z.actif()).forEach((z) => z.agit());
    assert.deepEqual(K.ARRETS.filter((a) => !K.fait(a.id)).map((a) => a.id), type === 'stm' ? ['gr'] : [], 'arrêts impossibles à faire');   // STM : les graisseurs se font au pistolet
    const bulles = M.zones.filter((z) => /^ronde /.test(z.marque)).map((z) => z.fiche()).join(''); for (const [k, [phrase]] of Object.entries(K.VOIR)) assert.equal(bulles.includes(phrase), type === 'stm' || k !== '23', 'quoi regarder, item ' + k);
    assert.ok(question().innerHTML.includes(K.VOIR[4][0]), 'la question ne dit pas quoi regarder');
    assert.equal(t.av4, undefined, 'item rouge coché sans rien demander'); K.arrete(); assert.ok(question().hidden); K.demarre(); assert.ok(!question().hidden, 'la question sans réponse ne revient pas');
    repond('x'); assert.equal(t.av4, 'x'); let n = 1; while (!question().hidden && n < 9) { repond('c'); n++; }
    assert.equal(n, type === 'stm' ? 4 : 2); assert.equal(t.av11, 'c'); });
}

test('ronde : « quoi regarder » reprend les mots de sa source', () => {
  const M = monde('stm'); M.I.ficheInspection = { ACTIF: true, t: {}, SECTIONS: [{ id: 'av', L: [] }] }; M.joue('inter_ronde_entretien_v218.js'); const V = M.window.__ronde.VOIR;
  const glb = Buffer.from(fs.readFileSync(path.join(RACINE, 'rack_installation.txt'), 'utf8'), 'base64'), support = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).nodes.find((n) => n.extras && n.extras.etapes).extras.etapes;
  const nu = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // le formulaire écrit « accéssibles »
  const source = (id) => (/^r\d/.test(id) ? support[+id.slice(1)].text : JSON.parse('"' + new RegExp('\\{ id: "' + id + '",[^\\n]*? q: "((?:[^"\\\\]|\\\\.)*)"').exec(HTML)[1] + '"'));
  for (const [k, [phrase, ids]] of Object.entries(V)) { if (/STM-1500/.test(ids)) continue; const textes = nu(ids.split(' ').map(source).join(' ')); for (const mot of nu(phrase).split(/[^a-z0-9]+/).filter((m) => m.length > 3)) assert.ok(textes.includes(mot.slice(0, 5)), `item ${k} : « ${mot} » absent de « ${textes} »`); } });

// pied d'un papier : ce qu'il dit de faire ensuite
function pied(M) { const R = {}, cree = M.document.createElement; M.document.createElement = () => { const e = cree(); e.querySelector = (s) => (R[s] = R[s] || element()); return e; };
  return () => { const r = R['[data-r="reste"]']; return (r.innerHTML || r.textContent).replace(/<[^>]+>/g, ''); }; }

test('carte signée : « tu peux démarrer le groupe » seulement si le bouton vert accepte', () => {
  for (const [type, fiche, marche, attendu] of [['stm', '', false, /Tu peux démarrer le groupe/], ['stm', '', true, /^Carte signée à \d\d h \d\d\.$/], ['stm', 'avant', false, /Fais maintenant les vérifications avant démarrage.*, puis démarre le groupe/],
    ['stm', 'rouge', false, /non conforme : arrêt des travaux et appel au superviseur/], ['dr', '', false, /^Carte signée à \d\d h \d\d\.$/], ['dr', 'avant', false, /Fais maintenant les vérifications avant démarrage[^,]*$/]]) {
    const M = monde(type), lit = pied(M); M.I.partage.groupeMarche = marche; M.I.ficheInspection = { ACTIF: true, bloque: () => fiche }; M.joue('inter_carte_remplir_v193.js'); M.choisit(); const C = M.I.carteRemplir;
    C.ouvre(); C.essai(null, true); assert.equal(C.remplie, true); assert.match(lit(), attendu, type + ' ' + fiche); if (fiche) assert.doesNotMatch(lit(), /tu peux démarrer/i); } });

test('fiche d’inspection : « tu peux démarrer le groupe » seulement si la carte est signée', () => {
  for (const signee of [false, true]) { const M = monde('stm'), lit = pied(M); M.I.carteRemplir = { ACTIF: true, bloque: () => !signee }; M.joue('inter_fiche_inspection_v199.js'); M.choisit(); const F = M.window.__ficheInspection; F.ouvre();
    for (let k = 1; k <= 25; k++) F.coche('av', k); assert.match(lit(), signee ? /tu peux démarrer le groupe/ : /signe d'abord la carte de travail/i); if (!signee) assert.doesNotMatch(lit(), /tu peux démarrer/i); } });

test('fiche d’inspection : un item rouge non conforme est la raison du refus, pas l’avant-démarrage déjà fait', () => {
  for (const type of ['stm', 'dr']) { const M = monde(type); M.joue('inter_fiche_inspection_v199.js'); M.choisit(); const F = M.window.__ficheInspection, el = M.crees.find((e) => e.id === 'fiche199'), touche = (s, n) => envoie(el, 'click', cible({ 'data-k': s, 'data-n': String(n) }));
    F.ouvre(); touche('ap', 1); assert.match(M.messages.at(-1), type === 'dr' ? /avant démarrage/ : /groupe en marche/); for (let k = 1; k <= 25; k++) touche('av', k); touche('av', 4);   // item 4, rouge : ✔ puis X
    assert.equal(F.bloque(), 'rouge'); touche('ap', 1); assert.equal(F.t.ap1, undefined); assert.match(M.messages.at(-1), /^Item rouge non conforme : arrêt des travaux et appel au superviseur/); assert.match(el.innerHTML, /f-off">Item rouge non conforme/); } });

test('pistolet à graisse : la DR1500-U ne promet pas de graisseurs en ambre', () => {
  for (const type of ['stm', 'dr']) { const M = monde(type), cree = M.document.createElement, encre = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }); M.document.createElement = () => Object.assign(cree(), { getContext: () => encre });
    const K = (M.joue('inter_graissage_v189.js'), M.window.__graissage); M.FOREUSE.type = type; for (let k = 0; k < 4; k++) M.minuteries.splice(0).forEach((f) => f());
    assert.equal(/marqués en ambre/.test(K.MSG), type === 'stm'); if (type === 'dr') { assert.match(K.MSG, /pas de graisseurs/); assert.match(K.MSG, /item 16/); } } });
