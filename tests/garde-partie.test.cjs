// Garde de la partie (inter_garde_partie.js), sans navigateur : ce que la personne a rempli revient après un rechargement, et aussi dans l'application
// Android quand la page est tuée faute de mémoire (le sessionStorage part avec elle).  Lancer : node --test tests/garde-partie.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = path.join(__dirname, '..'), HTML = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8'), debut = HTML.indexOf('// ---- inter_garde_partie.js'), GARDE = HTML.slice(debut, HTML.indexOf('\n</script>', debut));
const stock = (m = {}) => ({ m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } });
// l'objet que MainActivity.java offre à la page : deux méthodes, null efface
const app = (m = {}) => ({ m, lit: (k) => (k in m ? m[k] : null), garde: (k, v) => { if (v === null) delete m[k]; else m[k] = v; } });

/** Une page qui s'ouvre : foreuse choisie, on est entré dans la visite. */
function page(session, pont, local = stock(), accueil = { ouvert: false, entrees: 1 }, plus = {}, classe = '') {
  const dit = [], crees = [], minuteries = [], I = { carteRemplir: { ACTIF: true, remplie: false, heure: '', rep: {}, txt: {}, nom: '' }, ronde: { ACTIF: true, vus: {}, actif: false, demarre() { this.actif = true; } }, message: (t) => dit.push(t) };
  const window = { __inter71: I, __foreuse: { type: 'stm' }, __accueil: accueil, __graissage: { faits: {}, remet(m) { this.faits = m; } }, addEventListener() {}, ...plus }; if (pont) window.VisitePartie = pont;
  const document = { body: { classList: { contains: (c) => c === classe } }, addEventListener() {}, getElementById: () => ({ parentNode: { insertBefore() {} } }), createElement: () => { const e = { appendChild() {}, addEventListener(t, f) { e[t] = f; } }; crees.push(e); return e; } };
  new Function('window', 'document', 'sessionStorage', 'localStorage', 'setTimeout', 'setInterval', GARDE)(window, document, session, local, (f) => { minuteries.push(f); }, () => {}); assert.equal(window.__garde.erreur, null);
  return { I, dit, crees, minuteries, window, G: window.__garde }; }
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

test('le nom de la personne (VI-F03) : il suit la partie, pas l’appareil ; onglet neuf ou 4 heures passées, il ne revient pas ; de la carte à la fiche, et d’une foreuse à l’autre, si', () => {
  const s = stock(), vieux = stock({ 'visite-carte-nom': 'Personne A' }), dr = { __foreuse: { type: 'dr' } }; remplit(page(s)); const p = page(s, null, vieux); assert.equal(p.I.carteRemplir.nom, 'Essai'); assert.deepEqual(vieux.m, {}, 'nom laissé par une version d’avant');
  assert.equal(page(s, null, stock(), undefined, dr).I.carteRemplir.nom, 'Essai', 'même onglet, autre foreuse : nom à réécrire'); assert.equal(page(stock(), null, vieux).I.carteRemplir.nom, '', 'onglet neuf');
  const g = JSON.parse(s.m['visite-partie-stm']); g.q -= 4 * 3600000 + 1; const tard = () => stock({ 'visite-partie-stm': JSON.stringify(g) }); assert.deepEqual([page(tard()), page(tard(), null, stock(), undefined, dr)].map((x) => x.I.carteRemplir.nom), ['', ''], '4 heures passées');
  // les vrais modules : rien n'est lu ni écrit sur l'appareil, et un papier au nom vide prend celui de l'autre
  assert.doesNotMatch(HTML, /localStorage\.(get|set)Item\("visite-carte-nom"/); const prend = (de, I, nom) => { const l = HTML.slice(HTML.indexOf('// ---- ' + de)).match(/\n    function ouvre\(\) \{[^\n]*?(if \(!K\.nom && [^;]*;)/)[1], K = { nom }; new Function('K', 'I', l)(K, I); return K.nom; };
  for (const [de, autre] of [['inter_fiche_inspection_v199.js', 'carteRemplir'], ['inter_carte_remplir_v193.js', 'ficheInspection']]) assert.deepEqual([prend(de, { [autre]: { nom: 'Essai' } }, ''), prend(de, { [autre]: { nom: 'Essai' } }, 'Autre'), prend(de, {}, '')], ['Essai', 'Autre', ''], de); });

test('construction : la page rechargée offre de reprendre à l’étape où la personne était', () => {
  const s = stock(), neuf = () => ({ ouvert: true, entrees: 0, choisit(m) { this.choix = m; } }); assert.equal(page(s, null, stock(), neuf()).crees.length, 0, 'offre sans partie');
  const p = page(s); p.window.__accueil.lieu = () => 18; p.window.__ecransV19 = { actif: 'demontage' }; p.G.garde();
  const A = neuf(), q = page(s, null, stock(), A), b = q.crees.find((e) => e.id === 'acc-reprend'); assert.match(b.textContent, /étape 18 sur 18/); q.window.__ouvertureV19 = { vu: false }; b.click(); assert.deepEqual([A.vers, A.choix, q.window.__ouvertureV19.vu], [18, 'construire', true]);
  A.ouvert = false; A.entrees = 1; let ouvert = null; q.window.__textesNavV19 = { ouvre: (id) => { ouvert = id; } }; for (let k = 0; k < 3; k++) q.minuteries.splice(0).forEach((f) => f()); assert.equal(ouvert, 'demontage'); assert.equal(q.G.erreur, null);
  q.G.efface(); assert.equal(page(s, null, stock(), neuf()).crees.length, 0, '« Nouvelle partie » laisse l’offre'); });

test('garde : le graissage revient, et le message dit que le groupe est arrêté', () => {
  const s = stock(), p = page(s); remplit(p); p.window.__graissage.faits = { Graisseur_A_0: 'ok' }; p.I.partage = { groupeMarche: true }; p.G.garde();
  const q = page(s); assert.deepEqual(q.window.__graissage.faits, { Graisseur_A_0: 'ok' }); assert.match(q.dit.join(' '), /carte de travail, ronde, graissage\. Le groupe est arrêté : redémarre-le/); });

test('reprise dans la place prête : « Tes tâches », qui s’ouvre à l’entrée, dit que le groupe est arrêté et comment effacer ; en construction, la bulle', () => {
  const s = stock(), p = page(s); remplit(p); p.I.partage = { groupeMarche: true }; p.G.garde();
  // le vrai module du bilan ; la fenêtre garde son texte
  const i = HTML.indexOf('// ---- inter_pointage_v216.js'), BILAN = HTML.slice(i, HTML.indexOf('\n</script>', i)), E = [];
  const el = () => { const e = { style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, focus() {}, addEventListener() {}, querySelector: el, querySelectorAll: () => [] }; E.push(e); return e; };
  const document = { createElement: el, head: el(), body: el(), getElementById: () => null, querySelector: () => null }, W = { __inter71: { ACTIF: true }, addEventListener() {} }; new Function('window', 'document', 'setTimeout', 'setInterval', BILAN)(W, document, () => {}, () => {});
  const texte = () => { W.__pointage.taches(); return E.find((e) => e.id === 'bilan214').innerHTML.replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' '); }, relance = (q) => { for (let k = 0; k < 2; k++) q.minuteries.splice(0).forEach((f) => f()); };
  for (const mode of ['pret', 'construire']) { const A = { ouvert: true, entrees: 0 }, q = page(s, null, stock(), A, { __pointage: W.__pointage }, mode === 'pret' ? 'acc-mode-pret' : ''); assert.match(W.__pointage.avis.join(' '), /groupe est arrêté/, 'pas prêt avant l’entrée'); A.ouvert = false; A.entrees = 1;
    if (mode === 'pret') { assert.match(texte(), /Repris où tu étais : carte de travail, ronde\..*Le groupe est arrêté : redémarre-le au bouton vert\..*Pour tout effacer : menu ☰, « Terminer la partie », « Nouvelle partie »\./); assert.doesNotMatch(texte(), /Repris/, 'redit à la deuxième ouverture'); relance(q); assert.deepEqual(q.dit, [], 'aussi dans la bulle, derrière la fenêtre'); }
    else { relance(q); assert.match(q.dit.join(' '), /groupe est arrêté.*Nouvelle partie/); assert.doesNotMatch(texte(), /Repris/); } assert.equal(q.G.erreur, null); } });

// Bouton Retour du téléphone (inter_retour.js, choix 16 de François), avec un historique simulé.
const iR = HTML.indexOf('// ---- inter_retour.js'), RETOUR = HTML.slice(iR, HTML.indexOf('\n</script>', iR)), fenetre = () => ({ ouvert: false, ferme() { this.ouvert = false; } });
function telephone(h = { L: [null], i: 0 }) {
  const ecoute = {}, tics = [], suite = [], sauts = [], T = { h, quittee: false, I: { carteRemplir: fenetre(), ficheInspection: fenetre(), message() {} }, elements: {} };
  const window = { __inter71: T.I, __accueil: { ouvert: false, entrees: 1 }, addEventListener(t, f) { (ecoute[t] = ecoute[t] || []).push(f); },
    history: { get state() { return h.L[h.i]; }, pushState(s) { h.L.splice(h.i + 1, h.L.length, s); h.i++; }, go(n) { sauts.push(n); } } };
  const document = { hidden: false, body: { classList: { contains: () => false } }, getElementById: (id) => T.elements['#' + id] || null, querySelector: (q) => T.elements[q] || null };
  new Function('window', 'document', 'setTimeout', 'setInterval', RETOUR)(window, document, (f) => { suite.push(f); }, (f) => { tics.push(f); }); T.R = window.__retour; T.window = window;
  const arrive = () => { while (sauts.length) { const n = sauts.shift(); if (h.i + n < 0) { T.quittee = true; continue; } h.i += n; ecoute.popstate.forEach((f) => f({})); } };
  T.touche = () => { T.R.touche({ isTrusted: true, type: 'click' }); suite.splice(0).forEach((f) => f()); }; T.retour = () => { sauts.push(-1); arrive(); }; T.passe = (s) => { for (let k = 0; k < s * 5; k++) { tics.forEach((f) => f()); arrive(); } };
  T.evenement = (t) => (ecoute[t] || []).forEach((f) => f({})); T.entrees = () => h.i; T.ouvre = (nom) => { T.I[nom].ouvert = true; T.touche(); }; return T; }

test('bouton Retour : ferme une chose à la fois, la dernière ouverte d’abord, puis quitte la page', () => {
  const T = telephone(); T.ouvre('carteRemplir'); T.ouvre('ficheInspection'); assert.equal(T.entrees(), 2); T.passe(5); assert.equal(T.entrees(), 2, 'une entrée de plus à chaque tour');
  T.retour(); assert.deepEqual([T.I.ficheInspection.ouvert, T.I.carteRemplir.ouvert, T.quittee], [false, true, false]); T.retour(); assert.deepEqual([T.I.carteRemplir.ouvert, T.quittee], [false, false]); T.passe(5); T.retour(); assert.equal(T.quittee, true, 'un Retour pour rien'); assert.equal(T.R.erreur, null); });

test('bouton Retour : une fenêtre fermée par son bouton ou par Échap retire son entrée, un rechargement aussi ; sans geste, rien n’est ajouté', () => {
  let T = telephone(); T.ouvre('carteRemplir'); T.I.carteRemplir.ferme(); T.I.ficheInspection.ouvert = true; T.touche(); T.passe(3); assert.equal(T.entrees(), 1, 'la fenêtre qui suit reprend l’entrée'); T.I.ficheInspection.ferme(); T.passe(3); assert.equal(T.entrees(), 0); T.retour(); assert.equal(T.quittee, true);
  T = telephone({ L: [null, { visite: 1 }, { visite: 2 }], i: 2 }); T.passe(3); assert.deepEqual([T.entrees(), T.quittee], [0, false], 'rechargée avec deux fenêtres ouvertes');
  T = telephone(); T.I.carteRemplir.ouvert = true; T.passe(3); assert.equal(T.entrees(), 0, 'entrée ajoutée sans geste : le navigateur la sauterait, et un Retour ferait quitter');
  T.touche(); assert.equal(T.entrees(), 1); T.R.touche({ isTrusted: true, type: 'keydown', key: 'Escape' }); T.retour(); assert.equal(T.quittee, false); });

test('bouton Retour, réseau lent : une fenêtre fermée juste avant « Nouvelle version : recharger » n’annule pas le rechargement', () => {
  const T = telephone(), vrai = Date.now; T.ouvre('carteRemplir'); T.I.carteRemplir.ferme(); T.evenement('beforeunload'); T.passe(5); assert.equal(T.entrees(), 1, 'un recul lancé avant l’arrivée de la nouvelle page annule le départ');
  try { Date.now = () => vrai() + 11000; T.passe(3); } finally { Date.now = vrai; } assert.equal(T.entrees(), 0, 'départ raté (pas de réseau) : l’entrée de trop reste, Retour pour rien'); });

test('bouton Retour avant que la prise en main s’ouvre : elle est passée, jamais ouverte sans son entrée', () => {
  const T = telephone(), P = { ACTIF: true, ouvert: false, vue: false, vu() { return this.vue; }, saute() { this.vue = true; } }; T.window.__priseEnMain = P; T.touche(); assert.deepEqual([T.R.pile.join(), T.entrees()], ['pm', 1]); T.retour(); assert.deepEqual([P.vue, T.R.pile.length, T.entrees(), T.quittee], [true, 0, 0, false]);
  // le vrai module : sans stockage (témoins bloqués), « Passer » compte pour toute la séance
  const [, lit, ecrit] = /\n  var vue = false;[^\n]*\n(  function lit\(\)[^\n]*)\n(  function ecrit\(v\)[^\n]*)\n/.exec(HTML), non = { getItem() { throw new Error('bloqué'); }, setItem() { throw new Error('bloqué'); }, removeItem() { throw new Error('bloqué'); } };
  const M = new Function('localStorage', 'PM', 'var vue = false;' + lit + ecrit + 'return { lit, ecrit };')(non, { CLE: 'x' }); assert.equal(M.lit(), false); M.ecrit(true); assert.equal(M.lit(), true, 'la fenêtre reviendrait sans fin'); M.ecrit(false); assert.equal(M.lit(), false); });

test('bouton Retour pendant « Trouve les erreurs » : le premier demande, le deuxième quitte la partie', () => {
  const T = telephone(), b = { textContent: 'Quitter', click() { if (this.textContent === 'Quitter') this.textContent = 'Quitter la partie?'; else T.I.inspectionSSE.jeu.on = false; } }; T.elements['#jeu253 [data-j="quitte"]'] = b;
  T.I.inspectionSSE = { jeu: { on: true, quitte() { this.on = false; } } }; T.touche(); T.retour(); assert.deepEqual([T.I.inspectionSSE.jeu.on, b.textContent, T.quittee], [true, 'Quitter la partie?', false]); T.retour(); assert.deepEqual([T.I.inspectionSSE.jeu.on, T.quittee], [false, false]); });

test('bouton Retour pendant une situation fictive (VI-B11) : il ramène au formulaire, exercice intact ; Retour après Retour demande, puis la termine ; jamais la page d’un coup', () => {
  const T = telephone(), dits = [], S = T.I.inspectionSSE = { ouvert: true, sit: { err: 3 }, vue: null, ouvre() { this.ouvert = true; }, ferme() { this.ouvert = false; }, finSit() { this.sit = null; } }, etat = () => [S.ouvert, !!S.sit, T.quittee]; T.I.message = (t) => dits.push(t);
  T.touche(); S.ferme(); T.touche(); T.passe(5); T.retour(); assert.deepEqual(etat(), [true, true, false], 'on cherchait les erreurs : le formulaire ne revient pas');
  T.touche(); T.retour(); assert.deepEqual(etat(), [false, true, false], 'formulaire rouvert et touché : Retour le ferme'); T.touche(); T.I.ficheInspection.ouvert = true; T.touche(); T.retour(); assert.deepEqual([T.I.ficheInspection.ouvert, ...etat()], [false, false, true, false], 'la dernière chose ouverte d’abord');
  T.touche(); T.retour(); assert.deepEqual([etat(), dits], [[true, true, false], []]); T.retour(); assert.deepEqual(etat(), [true, true, false]); assert.match(dits.join(), /terminer la situation fictive : Retour encore une fois/);
  T.retour(); assert.deepEqual(etat(), [false, false, false]); assert.match(dits[1], /Situation terminée/); T.passe(5); assert.equal(T.entrees(), 0, 'une entrée reste : Retour pour rien'); T.retour(); assert.equal(T.quittee, true); assert.equal(T.R.erreur, null); });

test('bouton Retour pendant le guidage (repère de la carte, « Voir dans la place de travail », VI-B11) : il ramène au formulaire, sur l’item ; « Arrêter le guidage » ne laisse pas d’entrée', () => {
  for (const [nom, id] of [['carteRemplir', '#guide220'], ['inspectionSSE', '#guide252']]) for (const vue of nom === 'inspectionSSE' ? [null, 'a1'] : [null]) {
    const T = telephone(), fleche = T.elements[id] = { hidden: true }, F = T.I[nom] = { ouvert: false, vue, ouvre() { this.ouvert = true; fleche.hidden = true; }, ferme() { this.ouvert = false; } }, va = () => { F.ferme(); fleche.hidden = false; T.touche(); T.passe(5); }; F.guide = { revient: () => F.ouvre() }; T.elements['#insp252 .v-f'] = { click() { F.vue = null; } };
    F.ouvre(); T.touche(); va(); T.retour(); assert.deepEqual([F.ouvert, F.vue, T.quittee], [true, vue, false], nom); if (vue) { T.retour(); assert.deepEqual([F.ouvert, F.vue], [true, null], 'le volet d’abord'); } T.retour(); assert.deepEqual([F.ouvert, T.quittee], [false, false]); T.passe(5); T.retour(); assert.equal(T.quittee, true, nom + ' : Retour pour rien');
    T.quittee = false; F.ouvre(); T.touche(); va(); fleche.hidden = true; T.touche(); T.passe(8); assert.equal(T.entrees(), 0, nom + ' : guidage arrêté, une entrée reste'); assert.equal(T.R.erreur, null); }
  // le vrai retour du formulaire SSE : l'item qu'on allait voir, ou le bilan de la situation
  const [, corps] = /G\.revient = function \(\) \{(.*?)\};   \/\//.exec(HTML), essai = (vue, actif, retour) => { const G = { actif, retour, arrete() { G.actif = G.retour = null; } }; let ouvert = 0; new Function('K', 'G', 'ouvre', corps)({ vue }, G, () => { ouvert++; }); return [G.actif, G.retour, ouvert]; };
  assert.deepEqual([essai('a1', 'a1', null), essai('a1', null, 'a1'), essai('bilan', 'q2', null)], [[null, 'a1', 1], [null, 'a1', 1], [null, null, 1]]); });

test('bouton Retour : les gestes sont écoutés avant tout le reste, changer de foreuse n’ajoute pas d’entrée, l’application Android recule puis passe à l’arrière-plan', () => {
  assert.ok(HTML.indexOf('R.touche(e)') > 0 && HTML.indexOf('R.touche(e)') < HTML.indexOf('stopImmediatePropagation'), 'un module arrête le geste avant'); assert.doesNotMatch(HTML, /location\.hash = /, 'une adresse changée ainsi ajoute une entrée : Retour pour rien');
  const J = fs.readFileSync(path.join(RACINE, 'android/app/src/main/java/io/github/frankyray21/visiteplancher/MainActivity.java'), 'utf8'), f = J.slice(J.indexOf('onBackPressed()')); assert.match(f, /canGoBack\(\)\) \{\s*web\.goBack\(\);\s*return;[\s\S]{0,200}?moveTaskToBack\(true\)/); });
