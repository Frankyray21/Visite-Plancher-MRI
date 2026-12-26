// Fiche d'inspection et ronde d'entretien, sans navigateur : les vrais modules de la page, joués avec leurs vrais gestes dans un écran simulé,
// pour les deux foreuses. L'essai complet (tests/essai-visite.cjs) ne joue que la STM-1500.  Lancer : node --test tests/papiers.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = path.join(__dirname, '..'), HTML = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const THREE = require(path.join(RACINE, 'vendor', 'three-0.128.0', 'build', 'three.min.js'));

// texte d'un module de la page, de son titre au titre du suivant (ou le texte lui-même)
function leModule(nom) { if (nom.startsWith('// ---- ')) return nom; const i = HTML.indexOf('// ---- ' + nom), j = HTML.indexOf('\n  // ---- ', i + 10); assert.ok(i > 0 && j > i, nom + ' introuvable'); return HTML.slice(i, j); }
// élément simulé : garde ses écouteurs, ne dessine rien
function element() { const e = { ecouteurs: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: { setProperty() {} }, hidden: false, innerHTML: '', textContent: '',
  setAttribute() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], contains: () => false, getBoundingClientRect: () => ({ bottom: 0, height: 0 }), addEventListener(t, f) { (e.ecouteurs[t] = e.ecouteurs[t] || []).push(f); } }; return e; }
const evenement = (cible) => ({ isTrusted: false, target: cible, preventDefault() {}, stopPropagation() {} });
const cible = (attributs) => { const t = Object.assign(element(), { getAttribute: (k) => (k in attributs ? attributs[k] : null), hasAttribute: (k) => k in attributs, closest: () => t }); return t; };
const envoie = (el, type, c) => el.ecouteurs[type].forEach((f) => f(evenement(c)));

function monde(type) {
  const M = { crees: [], messages: [], attente: [], minuteries: [], zones: [], images: [], maintenant: 1e6, scene: new THREE.Scene(), FOREUSE: { type: null, TYPES: {}, quand: (f) => M.attente.push(f) } };
  M.document = { createElement: () => { const e = element(); M.crees.push(e); return e; }, head: element(), body: element(), documentElement: element(), activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
  M.I = { ACTIF: true, etat: {}, partage: { groupeMarche: false }, inspectionSSE: {}, zones: M.zones, zone: (z) => { M.zones.push(z); return z; }, anime: (f) => { M.images.push(f); }, prepare() {}, vu: () => true, message: (t) => M.messages.push(t) };
  M.window = { __inter71: M.I, innerWidth: 900, innerHeight: 700, matchMedia: () => ({ matches: false }) };
  M.joue = (nom, plus) => { const E = { window: M.window, document: M.document, THREE, scene: M.scene, FOREUSE: M.FOREUSE, mobiles: {}, foreuse: null, renderer: null, etat: { x: 0, z: 0 }, cam: new THREE.PerspectiveCamera(), etape: 18, typo: (t) => t,
      innerWidth: 900, innerHeight: 700, matchMedia: M.window.matchMedia, localStorage: { getItem: () => null, setItem() {} }, setTimeout: (f) => { M.minuteries.push(f); }, setInterval() {}, performance: { now: () => M.maintenant }, fetch: () => new Promise(() => {}), ...plus };
    new Function(...Object.keys(E), leModule(nom))(...Object.values(E)); };
  M.choisit = () => { M.FOREUSE.type = type; M.attente.forEach((f) => f()); };
  return M; }

// pièces que la ronde va voir
function poseRonde(M, type) { ['Coupleur_600V', 'Piece_tubeEau', 'Poste_secours_15', 'Piece_trousseZenith', 'Piece_bacHuile', 'Poste_secours_4', 'SM_Porte_Battant', 'Rack_tiges'].concat(type === 'stm' ? ['Groupe_hydraulique', 'Graisseur_F_0_fixe', 'Graisseur_C_0_fixe', 'Graisseur_D_0_fixe'] : ['Groupe_DR1500U'])
  .forEach((nom, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); o.name = nom; o.position.x = k; M.scene.add(o); }); }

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
    const M = monde(type), t = {}, rouges = [4, 11, 21, 22]; poseRonde(M, type);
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

test('vue à vol d’oiseau, outil en main (VI-E11) : RANGER, ARROSER et JET ne se posent pas sur la commande de hauteur', () => {
  const [, boutons] = /\n  body\.vol201 :is\(([^)]*)\) \{ display: none !important; \}/.exec(HTML) || []; assert.deepEqual(boutons.split(', '), ['#btn-ranger229', '#btn-arroser', '#btn-jet254']); for (const b of boutons.split(', ')) assert.ok(HTML.includes(`"${b}{position:fixed;right:`), b + ' : le bouton a changé de nom'); });

test('téléphone couché, « Trouve les erreurs » (VI-E10) : le panneau se range à droite sans toucher le milieu ; la flèche reste à sa gauche, au-dessus du message', () => {
  const [, regle] = /\n  @media \(max-height: 500px\) and \(min-width: 561px\) \{\n    #jeu253:not\(\.fin\) \{([^}]*)\}/.exec(HTML) || []; assert.match(regle, /left: auto; right: max\(12px,/); const [, mini, part, maxi] = /; width: clamp\((\d+)px, (\d+)vw, (\d+)px\)/.exec(regle).map(Number);
  for (const W of [568, 640, 667, 740, 844, 932]) assert.ok(W - 12 - Math.min(maxi, Math.max(mini, W * part / 100)) > W / 2 + 15, W + ' px : le panneau couvre le milieu de la vue');
  assert.match(HTML, /body:has\(#jeu253:not\(\[hidden\], \.fin\)\) #vol201-haut \{ right: auto; left: /, 'vue à vol d’oiseau pendant la partie : « Monter » et « Descendre » passent sous le panneau');
  const [code] = /\n    function jMesure\(\)[\s\S]*?(?=\n    function boucle\(\))/.exec(HTML), libre = (W, H, rect, haut, on = true) => { const JEU = { on }, message = { hidden: haut === null, getBoundingClientRect: () => ({ top: haut }) }; const F = new Function('JEU', 'je', 'innerWidth', 'document', code + '\nreturn { jMesure, bordUtile, basUtile };')(JEU, { hidden: false, getBoundingClientRect: () => rect }, W, { getElementById: () => message }); F.jMesure(); return [F.bordUtile(W), F.basUtile(H)]; };
  assert.deepEqual([libre(740, 360, { left: 432, top: 80 }, 300), libre(740, 360, { left: 432, top: 80 }, null), libre(360, 740, { left: 10, top: 500 }, 270), libre(1280, 800, { left: 410, top: 600 }, 96), libre(740, 360, { left: 432, top: 80 }, 300, false)], [[432, 300], [432, 360], [360, 540], [1280, 640], [740, 360]]); });

test('au clavier (VI-D11) : Tab fait le tour de « Tes tâches » et du bilan ; question rouge de la ronde : foyer sur « Conforme », Échap la ferme sans réponse', () => {
  const M = monde('stm'), boutons = ['carte', 'fiche', 'libre'].map((nom) => ({ getClientRects: () => [1], focus() { foyer = nom; } })), dehors = {}; let foyer = '', touche;
  const el = Object.assign(element(), { contains: (t) => boutons.includes(t), querySelectorAll: () => boutons, querySelector: () => boutons[2] }); M.document.getElementById = (id) => (id === 'bilan214' ? el : null);
  M.window.addEventListener = (t, f) => { touche = f; }; const P = M.I.pointage = { ouvert: true, ferme() { this.ouvert = false; } }; M.joue('inter_clavier_formulaires_v255.js');
  const tape = (key, target, plus) => { let prise = false; foyer = ''; touche({ key, target, preventDefault() { prise = true; }, stopImmediatePropagation() {}, ...plus }); return foyer || prise; }, maj = { shiftKey: true };
  assert.deepEqual([tape('Tab', boutons[2]), tape('Tab', boutons[0]), tape('Tab', dehors), tape('Tab', boutons[0], maj), tape('Tab', boutons[2], maj), tape('Tab', dehors, maj)], ['carte', 'fiche', 'carte', 'libre', 'fiche', 'libre'], 'le premier Tab, depuis « Explorer librement », mène à la première tâche');
  assert.equal(tape('Escape', dehors), true); assert.equal(P.ouvert, false);
  const R = M.I.ronde = { la: true, question: () => R.la, passe() { R.la = false; } }; M.window.__retour = { pile: ['question', 'menu'] }; assert.equal(tape('Escape', dehors), false); assert.ok(R.la, 'le menu, ouvert après, se ferme d’abord'); M.window.__retour.pile.pop(); assert.equal(tape('Escape', dehors), true); assert.equal(R.la, false); assert.equal(tape('Escape', dehors), false, 'sans question, Échap reste aux autres');
  // le vrai module de la ronde : foyer sur le premier bouton, sauf si une fenêtre est par-dessus
  const N = monde('stm'), cree = N.document.createElement, liste = (nb) => Array.from({ length: nb }, (_, k) => ({ n: k + 1, q: 'item', r: k === 3 ? 1 : 0 })), conforme = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 9, height: 9 }), contains: (h) => h === conforme, focus() { pris++; } }; let pris = 0, dessus = null; poseRonde(N, 'stm');
  N.document.createElement = () => Object.assign(cree(), { querySelector: (q) => (q === 'button' ? conforme : null) }); N.document.elementFromPoint = () => dessus; N.I.ficheInspection = { ACTIF: true, ouvert: false, t: {}, SECTIONS: [{ id: 'av', L: liste(25) }, { id: 'ap', L: [] }], ouvre() {}, ferme() {}, coche() {} };
  N.joue('inter_ronde_entretien_v218.js'); N.choisit(); const K = N.window.__ronde; K.demarre(); N.zones.filter((z) => /^ronde c600/.test(z.marque)).forEach((z) => z.agit()); assert.deepEqual([K.question(), pris], [true, 0], 'foyer pris derrière une fenêtre'); K.arrete(); dessus = conforme; K.demarre(); assert.deepEqual([K.question(), pris], [true, 1]); });

// erreurs du jeu d'inspection, lues dans la page
const ERREURS = new Function(/\n    (var ERREURS = \[[\s\S]*?\];)\n/.exec(HTML)[1] + ' return ERREURS;')();
test('jeu d’inspection : l’affiche de la porte est expliquée par ses deux règles, et « item rouge » n’est dit que d’un item rouge du formulaire', () => {
  const a = ERREURS.find((e) => e.id === 'interverrou'); for (const mot of ['interverrouillage', 'défectueux', 'inactif', 'mis hors service', '1,5 m', 'handling']) assert.ok(a.pq.includes(mot), `« ${mot} » : écrit sur l’affiche, absent du « Pourquoi »`);
  const rouges = [...HTML.matchAll(/\{ id: "([a-z]\d+)", p: [12],[^\n]*?(?:, r: 1)[,\s]/g)].map((m) => m[1]); assert.ok(rouges.includes('q3') && !rouges.includes('u3'));
  for (const e of ERREURS) if (/item rouge/i.test(e.dit + e.pq + e.faire)) assert.ok(rouges.includes(e.item), `${e.id} : annoncé « item rouge », compté comme une erreur ordinaire`); });

test('poste de secours : chaque rangée des cartons d’inspection porte une date, des initiales et un crochet, jusqu’à la dernière', () => {
  const stylo = new Function(/ function stylo\(x, X, Y, w, h, n, s\)[\s\S]*?\n(?=    var CASES)/.exec(HTML)[0] + ' return stylo;')();
  for (const n of [12, 5]) { const P = [], x = { save() {}, restore() {}, beginPath() {}, stroke() {}, moveTo: (u, v) => P.push([u, v]), lineTo: (u, v) => P.push([u, v]), quadraticCurveTo: (a, b, u, v) => P.push([u, v]) };
    stylo(x, 0, 0, 1, n, n, 7 + n); assert.ok(P.every(([u, v]) => u > 0 && u < 1 && v > 0 && v < n), 'écrit hors de la grille');
    for (let i = 0; i < n; i++) [[0, 0.3], [0.3, 0.65], [0.65, 1]].forEach(([a, b], k) => assert.ok(P.some(([u, v]) => u > a && u < b && v > i && v < i + 1), `carton de ${n} rangées : rangée ${i + 1}, colonne ${k + 1} vide`)); }
  assert.match(HTML, /\["jaune", [^\n]*, 12\], \["bleue", [^\n]*, 5\]\]\.forEach[\s\S]{0,1200}? stylo\(x, X \+ w \* G\[0\]/, 'les cartons ne passent plus par stylo()'); });

test('barricade : les deux feux battent, rouge vif puis éteint, une fois par seconde environ, chacun à son rythme', () => {
  const M = monde('stm'), piece = (nom, pere, mat) => { const o = mat ? new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat) : new THREE.Group(); o.name = nom; pere.add(o); return o; }, lentille = new THREE.MeshStandardMaterial({ name: 'lampRed' });
  const b = piece('Entree_s00_001', M.scene), L = [['Entree_s00_020', 'Entree_s00_023'], ['Entree_s00_026', 'Entree_s00_029']].map(([boitier, feu]) => piece(feu, piece(boitier, b), lentille)); M.joue('inter_ruban_v151.js'); for (let i = 0; i < 60; i++) M.images.forEach((f) => f(0.016));
  assert.equal(M.I.ruban.feux, 2); assert.notEqual(L[0].material, L[1].material, 'une seule matière : les deux feux battraient ensemble'); let ensemble = 0;
  const vif = (o) => { o.onBeforeRender(); return o.material.emissive.r * o.material.emissiveIntensity; }, S = [[], []]; for (let ms = 0; ms < 60000; ms += 50) { M.maintenant = 1e6 + ms; const [u, v] = L.map(vif); S[0].push(u); S[1].push(v); ensemble += (u > 0) === (v > 0); }
  for (const s of S) { assert.ok(Math.min(...s) === 0 && Math.max(...s) > 1, 'jamais éteint, ou pas rouge vif'); const n = s.filter((v, i) => i && v > 0 && !s[i - 1]).length; assert.ok(n >= 40 && n <= 60, `${n} éclats par minute`); }
  assert.ok(ensemble > 200 && ensemble < 1000, 'les deux feux battent au même rythme');
  const e = ERREURS.find((x) => x.id === 'lampes'); assert.deepEqual(e.cache, L.map((o) => o.parent.name), 'l’erreur « lampes » n’enlève plus les deux feux'); });

test('câble 600 V : à 3 cm ou plus de tous les bois du garde-corps, passé entre les deux lisses, où que soit le groupe', () => {
  const bloc = (scene, nom, [x0, y0, z0], [x1, y1, z1], matiere = 'woodPlaned') => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ name: matiere })); o.name = nom; o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(o); return o; };
  for (const [type, dx, dz] of [['stm', 0, 0], ['stm', -0.6, 0], ['stm', 0, 0.35], ['dr', 0, 0], ['dr', -0.6, 0], ['dr', 0, 0.35]]) {
    const M = monde(type), S = M.scene, bois = []; M.FOREUSE.type = type; bloc(S, 'Galerie_Roc_1', [7, -1, -2.6], [21, 5, -2.5], 'Roc');
    for (const z of [-2.483, -1.308, -0.133]) bois.push(bloc(S, 'P16_s15_00' + bois.length, [9.754, 0.23, z], [9.792, 1.299, z + 0.089])); for (const [y0, y1] of [[0.229, 0.33], [0.719, 0.808], [1.21, 1.299]]) bois.push(bloc(S, 'P16_s15_00' + bois.length, [9.715, y0, -2.483], [9.754, y1, 1.2]));   // mesurés dans plancher.txt
    const G = new THREE.Group(); G.position.set(dx, 0, dz); S.add(G); if (type === 'stm') { bloc(G, 'armoire', [7.629, 0.4, -1.6], [9.422, 1.657, -1.18], 'grey'); bloc(G, 'chassis', [7.629, 0.23, -2.185], [9.72, 0.4, -1.14], 'red'); } else { bloc(G, 'bout', [7.221, 0.23, -2.273], [9.693, 1.642, -0.967], 'red'); bloc(G, 'dessus', [9.6, 1.6, -2.27], [9.74, 1.642, -0.97], 'red'); }
    S.updateMatrixWorld(true); M.joue('inter_cable_600v_v172.js', { mobiles: { groupe: { o: G } }, chantier: [], ETAPE_EQ: 18, setTimeout: (f) => f(), telecharge: () => ({ then: (f) => { f({ scene: new THREE.Group() }); return { catch() {} }; } }) });
    const K = M.window.__v172, c = S.getObjectByName('Cable_600V_bas').geometry.parameters.path, ou = `${type}, groupe déplacé de ${dx} / ${dz}`; assert.equal(K.etat, 'pret'); const passe = [];
    for (let i = 0; i <= 600; i++) { const p = c.getPointAt(i / 600); if (Math.abs(p.x - 9.735) < 0.02) passe.push(p.y); for (const o of bois) { const d = new THREE.Box3().setFromObject(o).distanceToPoint(p) - K.R; assert.ok(d >= 0.03, `${ou} : le câble est à ${(d * 100).toFixed(1)} cm de ${o.name}`); } }
    assert.ok(passe.length && passe.every((y) => y > 0.808 && y < 1.21), ou + ' : ne passe pas entre les deux lisses'); assert.ok(c.getPointAt(1).x - K.bilan.entree[0] < 0.02, ou + ' : n’arrive pas au groupe'); } });

test('vidéo : quand la voix dit encore « sans mesurer », la page écrit par-dessus ce que demande l’étape 15', () => {
  const REGLES = new Function(/\n  (var REGLES = \[\[[\s\S]*?\]\];)/.exec(HTML)[1] + ' return REGLES;')(), etape = /"titre":"Garde-corps et coup de pied","texte":\[(.*?)\]/.exec(HTML)[1], dit = (t) => REGLES.filter((r) => t >= r[0] && t < r[1]).map((r) => r[2]);
  assert.match(HTML, /"id":"43"[^}]*\}[^}]*à la bonne hauteur sans mesurer/); for (const t of [423.4, 427.5, 429.4]) { assert.equal(dit(t).length, 1, `à ${t} s : rien d’écrit`); assert.match(dit(t)[0], /\nMesurer la lisse : 1 à 1,2 m\.$/); }   // phrase mesurée dans la bande son : 423,4 à 429,4 s
  assert.ok(etape.includes('environ 6 po plus bas que le dessus. Mesurer la lisse : 1 à 1,2 m.'), 'l’étape 15 ne le dit plus'); REGLES.forEach((r, i) => { assert.ok(r[0] < r[1] && (!i || r[0] >= REGLES[i - 1][1]), 'deux règles à la fois'); for (const l of r[2].split('\n')) assert.ok(l.split(/\s+/).length <= 20, l); }); });

test('étape 17 : un écart de 12 po ou moins avec le mur demande un grillage de 24 po (procédure, p. 16, point 17), partout où la page le dit', () => {
  const lit = (a, z) => HTML.slice(HTML.indexOf(a), HTML.indexOf(z, HTML.indexOf(a))), base = new Function(lit('var ETAPES = [', '\n  ') + ';return ETAPES;')()[17], fiche = (la) => new Function('grillageLa', lit('var FICHES = {\n      0: { texte: [', 'TN.FICHES = FICHES;') + ';return FICHES;')(() => la)[17];
  for (const e of [base, fiche(true), fiche(false)]) { assert.match(e.texte[0], /^Écart de 12 po ou moins entre le plancher et le mur : ajouter un grillage\. Il a 24 po de haut, fixé au bas du mur\.$/); assert.ok(!e.si, 'la règle dépend encore du grillage 3D'); assert.match(e.texte[e.texte.length - 1], /^Plus de 12 po : garde-corps/); }
  assert.equal(base.titre, 'Écart avec la paroi'); assert.match(fiche(false).detail, /n'est pas montré ici.*il en faut un/); assert.equal(fiche(true).detail, '');
  assert.ok(HTML.includes('"cle":"Écart de 12 po ou moins : grillage de 24 po au bas du mur"'), 'bulle du plan de l’étape 17'); assert.ok(!/"[^"]*rien à ajouter/i.test(HTML), '« rien à ajouter » se lit encore'); });

test('vidéo : quand la voix et la légende gravée disent « 12 po ou moins : on laisse comme ça », la page écrit le grillage par-dessus', () => {
  const REGLES = new Function(/\n  (var REGLES = \[\[[\s\S]*?\]\];)/.exec(HTML)[1] + ' return REGLES;')(), VOIX = new Function('REGLES', 'return ' + /VOIX: (\{[^}]*\})/.exec(HTML)[1])(REGLES);
  assert.match(HTML, /"id":"45"[^}]*\}[^}]*Douze pouces ou moins, on laisse comme ça/); for (const t of [445.2, 446.5, 447.1, 448.95]) { const r = REGLES.filter((x) => t >= x[0] && t < x[1]); assert.equal(r.length, 1, `à ${t} s : rien d’écrit`); assert.match(r[0][2], /écart de 12 po ou moins.*\ngrillage de 24 po de haut fixé au bas du mur\.$/); }   // phrase : 445,2 à 447,1 s ; légende gravée : 446,0 à 448,95 s (relevée image par image)
  const r = REGLES.find((x) => x[3]); assert.ok(r[3][0] <= 445.75 && r[1] <= 449.05, 'la légende gravée fausse se voit, ou la juste (449 s) est cachée'); assert.equal(r[3][1], '12 po ou moins : grillage de 24 po au bas du mur');
  assert.deepEqual(Object.keys(VOIX), ['4', '43', '45']); assert.match(VOIX[4], /2 piles/); assert.match(VOIX[43], /Mesurer la lisse/); assert.match(VOIX[45], /grillage de 24 po/); });   // mêmes phrases pendant la visite narrée (#video)

// un vrai modèle de la page (les formes, sans les images), lu avec les chargeurs du dépôt
async function modele(fichier) { const lib = (f) => fs.readFileSync(path.join(RACINE, 'vendor', 'three-0.128.0', 'examples', 'js', f), 'utf8'), b = Buffer.from(fs.readFileSync(path.join(RACINE, fichier), 'latin1'), 'base64'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
  j.materials = (j.materials || []).map((m) => ({ name: m.name })); for (const k of ['images', 'textures', 'samplers']) delete j[k]; for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = (j[k] || []).filter((x) => /meshopt|quantization/i.test(x));
  let texte = JSON.stringify(j); while (Buffer.byteLength(texte) % 4) texte += ' '; const t = Buffer.from(texte), tete = Buffer.alloc(20), reste = b.subarray(20 + n); [0x46546c67, 2, 20 + t.length + reste.length, t.length, 0x4e4f534a].forEach((v, k) => tete.writeUInt32LE(v, 4 * k)); const tout = Uint8Array.from(Buffer.concat([tete, t, reste])).buffer;
  const D = new Function(lib('libs/meshopt_decoder.js') + '\nreturn MeshoptDecoder;')(), Chargeur = new Function('THREE', lib('loaders/GLTFLoader.js') + '\nreturn THREE.GLTFLoader;')({ ...THREE }), C = new Chargeur(); C.setMeshoptDecoder(D); await D.ready;
  const s = (await new Promise((ok, ko) => C.parse(tout, '', ok, ko))).scene; s.updateMatrixWorld(true); return s; }

test('jeu, erreur « clôture » : un seul panneau part, et il ne porte rien ; les poteaux, la lisse et le panneau du poste de secours restent', async () => {
  const m = (await modele('cloture_cage.txt')).getObjectByName('Cloture_cage001'), rc = new THREE.Raycaster(), V = THREE.Vector3;
  const triangles = (o, a, b) => { const P = o.geometry.attributes.position, I = o.geometry.index.array; let n = 0; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every((k) => P.getZ(I[i + k]) > a && P.getZ(I[i + k]) < b)) n++; return n; }, ZONES = [[-9, 9], [-2.45, -1.14], [-1.14, -1.1], [-0.285, -0.24], [0.88, 0.932], [0.932, 2.4]], avant = ZONES.map(([a, b]) => triangles(m, a, b));
  const p = new Function('THREE', /  function rayonParBoites[\s\S]*?\n(?=  \/\/ ---- v169)/.exec(HTML)[0] + /  var CAGE_PANNEAU[\s\S]*?\n(?=  function rhabilleCage)/.exec(HTML)[0] + ' return separePanneau;')(THREE)(m);
  assert.deepEqual(ERREURS.find((e) => e.id === 'cloture').cache, [p.name], 'l’erreur du jeu n’enlève pas ce panneau, ou pas lui seul'); assert.match(HTML, /separePanneau\(cl\.getObjectByName\("Cloture_cage001"\)\)/);
  assert.equal(triangles(m, -9, 9) + triangles(p, -9, 9), avant[0], 'des fils ont disparu'); ZONES.slice(1).forEach(([a, b], k) => { assert.ok(avant[k + 1] > 0); assert.equal(triangles(m, a, b), avant[k + 1], `un poteau ou un autre panneau (z ${a} à ${b} m) part avec lui`); });
  const b = new THREE.Box3().setFromObject(p); assert.ok(b.min.z > -1.1 && b.max.z < -0.285 && b.max.z - b.min.z > 0.7 && b.min.y < 0.02, 'ce n’est pas le panneau à côté de la porte'); assert.ok(b.max.z < 1.45 - 0.43, 'le poste de secours est accroché dessus');
  const touche = (y, z, vrai) => { const L = []; rc.set(new V(1, y, z), new V(-1, 0, 0)); if (vrai) THREE.Mesh.prototype.raycast.call(m, rc, L); else for (const o of [m, p]) o.raycast(rc, L); return L.sort((u, v) => u.distance - v.distance).map((h) => h.object.name)[0] || null; };
  assert.equal(touche(1.755, -0.69, true), m.name, 'la lisse haute ne passe plus au-dessus de l’ouverture'); assert.equal(touche(1, -0.69), p.name); assert.equal(touche(1, 1.45), m.name); assert.equal(touche(1, -1.12), m.name);
  p.visible = false; assert.equal(touche(1, -0.69), null, 'panneau enlevé : on doit pointer au travers'); assert.equal(touche(1, 1.45), m.name); });

test('jeu, erreur « trousse » : l’extincteur reste entier, de près comme de loin', async () => {
  const ps = await modele('poste_secours.txt'), suivis = [], o = (n) => ps.getObjectByName(n), bloc = /    Z\.quand\(trouve, function \(\) \{ var ro = ps[\s\S]*?\n(?=\n)/.exec(HTML)[0];
  new Function('THREE', 'Z', 'ps', 'trouve', bloc)(THREE, { quand: (t, f) => f(), suit: (a, m, opt) => { suivis.push({ m, opt }); return m; }, chaque() {}, auRetrait() {} }, ps, () => true);
  const { m, opt } = suivis[0], rouge = o('Poste_secours_8'), P = rouge.geometry.attributes.position, I = rouge.geometry.index.array, B = new THREE.Box3(), v = new THREE.Vector3(); for (const s of m.geometry.index.array) B.expandByPoint(v.fromBufferAttribute(P, s));
  let n = 0; for (let i = 0; i < I.length; i += 3) if (P.getX(I[i]) > 0.12) n++; assert.equal(m.geometry.index.count / 3, n); assert.ok(B.min.x > 0.1 && B.max.y - B.min.y > 0.25, 'le corps de l’extincteur n’est pas complet');
  assert.equal(opt.proche, 0, 'passé 8 m (4,8 m au téléphone), l’extincteur perd son corps rouge : il ne reste que sa bande blanche et ses cartons'); assert.match(HTML, /if \(v && s\.d > 0\) \{ var d = vC\.distanceTo/);
  assert.equal(opt.si(), false, 'dessiné en double'); const E = ERREURS.find((e) => e.id === 'trousse'); E.cache.forEach((k) => { assert.ok(o(k), k); o(k).visible = false; }); assert.equal(opt.si(), true);
  for (const k of ['Poste_secours_15', 'Poste_secours_18', 'Poste_secours_24', 'Poste_secours_27']) assert.ok(o(k).visible, k + ' : une pièce de l’extincteur part avec la trousse');
  E.cache.forEach((k) => { o(k).visible = true; }); assert.equal(opt.si(), false); });

test('affiche de la porte : se touche, s’ouvre avec ses deux règles et se ferme ; « À retenir » les reprend', () => {
  const M = monde('stm'), prets = []; M.I.prepare = (f) => prets.push(f); globalThis.AFFICHE_V169 = { LISTE: [{ nom: 'Affiche_Important_Interverrouillage', L: 0.216, H: 0.299, COULEUR: 'data:,' }] }; M.joue('inter_affiche_porte.js'); const K = M.window.__affichePorte, el = M.crees.find((e) => e.id === 'affiche-porte');
  assert.equal(prets[0](), false, 'l’affiche n’est pas encore posée'); const g = new THREE.Group(); g.name = K.NOM; M.scene.add(g); assert.equal(prets[0](), true);
  const z = M.zones[0]; assert.ok(z.actif()); assert.match(z.texte()[1], /^Touche pour voir en grand/); z.agit(); assert.equal(el.hidden, false); assert.equal(z.actif(), false);
  for (const mot of ['interverrouillage', '1,5 m', 'handling', 'congédiement', '<img']) assert.ok(el.innerHTML.includes(mot), mot + ' absent');
  envoie(el, 'click', cible({ 'data-a': 'ferme' })); assert.equal(el.hidden, true);
  const retenir = /titre: "À retenir", etiquette[\s\S]*?\]\.map\(insec\)/.exec(HTML)[0]; assert.ok(/interverrouillage/i.test(retenir) && retenir.includes('1,5 m') && retenir.includes('handling')); });

// la carte de travail, avec la vraie fiche ; remplit(o) : tout répondu sans case ombrée, sauf o
function carte(type) { const M = monde(type); M.joue('inter_fiche_inspection_v199.js'); M.joue('inter_carte_remplir_v193.js'); M.choisit(); const C = M.I.carteRemplir, F = M.window.__ficheInspection, el = M.crees.find((e) => e.id === 'carte192');
  const remplit = (o = {}) => { C.QUESTIONS.forEach((q) => { if (q.t) C.txt[q.n] = q.n === 18 ? 'Refuge du niveau' : 'Poste de secours'; else C.rep[q.n] = o[q.n] || (q.a === 'o' ? 'n' : 'o'); }); C.nom = 'Essai Un'; };
  const ficheFaite = () => { for (let k = 1; k <= 25; k++) F.coche('av', k); }, choisit = (n, k, v, tagName = 'SELECT') => envoie(el, tagName === 'SELECT' ? 'change' : 'input', Object.assign(cible({ 'data-p': String(n), 'data-k': k }), { tagName, value: v }));
  return { M, C, F, el, remplit, ficheFaite, choisit, signe: () => { envoie(el, 'click', cible({ 'data-a': 'signe' })); return C.remplie; }, manque: () => C.manque().map((m) => m.id) }; }

for (const type of ['stm', 'dr']) test(`carte de travail : « x » ne répond pas, et « Oui » à la question 16 demande une fiche finie (${type})`, () => {
  const K = carte(type); K.C.ouvre(); K.remplit(); K.ficheFaite(); assert.deepEqual(K.manque(), []);
  for (const v of ['x', 'XX', '...', ' ']) { K.C.txt[19] = v; assert.deepEqual(K.manque(), ['q19'], `extincteur « ${v} »`); assert.equal(K.signe(), false); } K.C.txt[19] = 'Poste de secours'; K.C.nom = 'x'; assert.deepEqual(K.manque(), ['sig']); assert.equal(K.signe(), false); K.C.nom = 'Essai Un';
  K.F.coche('av', 7); K.F.coche('av', 7); K.F.t.av7 = undefined; assert.deepEqual(K.manque(), ['q16']); assert.match(K.C.manque()[0].mot, /fiche d’inspection n’est pas finie/); assert.equal(K.signe(), false);
  K.F.t.av7 = 'x'; assert.deepEqual(K.manque(), [], 'un défaut noté est une inspection faite'); assert.equal(K.signe(), true); });

test('refuge, plans de forage et deuxième extincteur : pas montrés ici, on le dit et on n’oblige à rien inventer', () => {
  for (const type of ['stm', 'dr']) { const K = carte(type); K.C.ouvre(); K.remplit(); K.ficheFaite(); K.C.txt[18] = ''; delete K.C.rep[21]; assert.deepEqual(K.manque(), []); K.C.vueListe = true; K.C.tourne('int'); const L = K.el.innerHTML;
    for (const n of [18, 21]) assert.match(L, new RegExp(`id="c192-q${n}"><p>.*?Pas montré ici : tu peux laisser la case vide\\. Sur le terrain, réponds toujours\\.</small></p>`), `question ${n} : rien ne le dit`); assert.equal(L.match(/Pas montré ici/g).length, 2);
    K.C.rep[21] = 'n'; assert.deepEqual(K.manque(), [], '« Non » aux plans : un moyen de contrôle à inventer'); K.C.tourne('int'); assert.match(K.el.innerHTML, /id="c192-p21">.*?pas montré ici : tu peux laisser vide/); assert.equal(K.signe(), true);
    const F = K.F, f = K.M.crees.find((e) => e.id === 'fiche199'); F.ouvre(); assert.match(f.innerHTML, /id="f199-av11">.*?Un seul est montré ici\. Sur le terrain, il en faut deux\./); assert.equal(f.innerHTML.match(/Un seul est montré ici/g).length, 1); }
  const M = monde('stm'); poseRonde(M, 'stm'); M.joue('inter_fiche_inspection_v199.js'); M.joue('inter_ronde_entretien_v218.js'); M.choisit(); M.window.__ronde.demarre();
  const z = M.zones.filter((x) => /^ronde /.test(x.marque || '') && /il en faut deux/.test(x.fiche())); assert.equal(z.length, 1, 'l’arrêt Extincteur ne le dit pas'); z[0].agit(); assert.match(M.crees.find((e) => e.id === 'ronde-q').innerHTML, /item rouge 11<.*?Un seul est montré ici/); });

test('carte de travail : le risque et le moyen se choisissent dans les listes de la carte ; « Autres » s’écrit', () => {
  const K = carte('stm'); K.C.ouvre(); K.remplit({ 4: 'o' }); K.ficheFaite(); assert.deepEqual(K.manque(), ['p4']); assert.deepEqual([K.C.LISTES.type.length, K.C.LISTES.ctrl.length], [21, 17]);
  K.choisit(4, 'type', 'Chute de hauteur'); assert.deepEqual(K.manque(), ['p4']); K.choisit(4, 'ctrl', 'Autres : '); assert.deepEqual(K.manque(), ['p4'], '« Autres » sans rien écrire'); K.choisit(4, 'ctrl', 'x', 'INPUT'); assert.deepEqual(K.manque(), ['p4']);
  K.choisit(4, 'ctrl', 'garde-corps posé', 'INPUT'); assert.deepEqual(K.C.plan[4], { type: 'Chute de hauteur', ctrl: 'Autres : garde-corps posé' }); assert.equal(K.signe(), true); K.choisit(4, 'type', ''); assert.equal(K.C.remplie, false, 'risque effacé : à resigner'); });

test('carte de travail : la 10e case ombrée est demandée comme les autres, dans la vue liste', () => {
  const K = carte('stm'), oui = {}; K.C.ouvre(); K.C.QUESTIONS.filter((q) => q.a).slice(0, 10).forEach((q) => { oui[q.n] = q.a; }); K.remplit(oui); K.ficheFaite(); const L = K.manque(); assert.equal(L.length, 10);
  L.slice(0, 9).forEach((id) => { K.C.plan[+id.slice(1)] = { type: 'Coincé', ctrl: 'Travail d’équipe' }; }); assert.deepEqual(K.manque(), L.slice(9)); assert.equal(K.C.vueListe, false); assert.equal(K.signe(), false); assert.equal(K.C.vueListe, true); assert.ok(K.el.innerHTML.includes('id="c192-' + L[9] + '"'));
  K.C.plan[+L[9].slice(1)] = { type: 'ancien texte', ctrl: 'écrit à la main' }; assert.equal(K.signe(), true, 'un texte écrit avant les listes reste bon'); });

test('carte de travail : au téléphone, la liste d’office debout ou couché ; tournée, la vue suit, sauf celle que la personne a choisie', () => {
  const taille = (K, w, h) => { K.w = w; K.h = h; K.ev.resize(); }, liste = (K) => K.el.innerHTML.includes('class="c-liste"'), bouton = (K) => /data-a="vue">([^<]+)</.exec(K.el.innerHTML)?.[1];
  const telephone = (w, h, doigt, ecran = [w, h]) => { const K = { w, h, ev: {} }; globalThis.screen = { width: ecran[0], height: ecran[1] }; const M = monde('stm'); M.window.addEventListener = (t, f) => { K.ev[t] = f; }; M.window.matchMedia = () => ({ matches: doigt });
    const E = Object.defineProperties({}, { innerWidth: { get: () => K.w }, innerHeight: { get: () => K.h } }); const code = leModule('inter_carte_remplir_v193.js').replace(/\binnerWidth\b/g, 'E0.innerWidth'); globalThis.E0 = E; M.joue('// ---- ' + code.slice(8)); M.choisit(); K.el = M.crees.find((e) => e.id === 'carte192'); K.C = M.I.carteRemplir; K.C.ouvre(); return K; };
  let K = telephone(740, 360, true); assert.equal(liste(K), true, 'couché : la page imprimée'); assert.equal(bouton(K), 'Vue formulaire'); envoie(K.el, 'click', cible({ 'data-q': '1', 'data-v': 'n' })); taille(K, 360, 740); assert.equal(liste(K), true); assert.deepEqual(K.C.rep, { 1: 'n' });
  envoie(K.el, 'click', cible({ 'data-a': 'vue' })); assert.equal(liste(K), false); taille(K, 740, 360); assert.equal(liste(K), false, 'le choix de la personne est perdu'); assert.equal(bouton(K), 'Vue liste', 'aucun retour à la liste');
  K = telephone(800, 1280, true); assert.equal(liste(K), false, 'tablette : la page imprimée, comme avant'); taille(K, 1280, 800); assert.equal(liste(K), false);
  K = telephone(1280, 800, false); assert.equal(liste(K), false); taille(K, 600, 800); assert.equal(liste(K), true, 'fenêtre rétrécie : Oui et Non hors de l’écran'); taille(K, 1280, 800); assert.equal(liste(K), false); delete globalThis.screen; delete globalThis.E0; });

test('première page : les trois choix dans l’ordre du conseil, avec ses numéros : vidéo, construire, place prête (VI-D10)', () => {
  const choix = HTML.slice(HTML.indexOf('id="acc-choix-depart"'), HTML.indexOf('id="acc-choix-foreuse"')); assert.ok(choix.indexOf('id="acc-construire"') > 0 && choix.indexOf('id="acc-construire"') < choix.indexOf('id="acc-pret"'), 'construire avant la place prête');
  assert.match(HTML, /acc\.insertBefore\(rang, document\.getElementById\("acc-choix-depart"\) \|\| pied\);/, 'la vidéo avant les deux cartes');
  assert.match(HTML, /#acc-video \.vid-sur::before[^{]*\{ content: "1";/); assert.match(HTML, /#acc-construire \.acc-sur::before \{ content: "2"; \}/); assert.match(HTML, /#acc-pret \.acc-sur::before \{ content: "3"; \}/);
  for (const r of ['acc-video', 'acc-fin214']) assert.ok(HTML.includes('#accueil:has(#acc-choix-depart[hidden]) .' + r + '{display:none}'), r + ' : placée avant les cartes, elle se cache au choix de la foreuse'); });

test('« Tes tâches » : le titre dit combien il y en a, et la liste dit quand elle continue sous le bord de l’écran (VI-E07)', () => {
  const P = pointage({ ACTIF: true, zones: [], carteRemplir: { ACTIF: true, remplie: false }, ficheInspection: { ACTIF: true, signee: false }, ronde: { ACTIF: true, ARRETS: [{ id: 'a' }], compte: () => 0, fait: () => false } }, null), F = (P.taches(), P.fenetre()), n = F.innerHTML.split('class="bl-l reste"').length - 1, vus = {}; assert.ok(n > 2);
  F.querySelector = (s) => vus[s] || (vus[s] = Object.assign(element(), { focus() {} })); let bas = 60; const suite = { parentNode: { getBoundingClientRect: () => ({ top: 200 }) } }, lignes = Array.from({ length: n }, (_, i) => ({ getBoundingClientRect: () => ({ bottom: bas * (i + 1) }) }));
  vus['.bl-taches'] = Object.assign(element(), { querySelector: () => suite, querySelectorAll: () => lignes }); P.taches(); assert.equal(vus.h2.textContent, `Tes ${n} tâches`); assert.equal(suite.hidden, false, 'la suite est sous le bord, et rien ne le dit');
  bas = 200 / n; P.taches(); assert.equal(suite.hidden, true, 'toute la liste est à l’écran'); });

// bilan de fin de partie : le vrai script, sans sa fenêtre ; I = les modules simulés que la partie a remplis
function pointage(I, sse, graissage = { ACTIF: false }) { const debut = HTML.indexOf('// ---- inter_pointage_v216.js'), crees = [], el = () => { const e = element(); e.querySelector = () => element(); crees.push(e); return e; };
  const document = { createElement: el, head: element(), body: element(), documentElement: element(), getElementById: () => null, querySelector: () => null }, window = { __inter71: I, __inspection252: sse, __graissage: graissage };
  new Function('window', 'document', 'setTimeout', 'setInterval', HTML.slice(debut, HTML.indexOf('\n</script>', debut)))(window, document, () => 0, () => 0); return Object.assign(window.__pointage, { fenetre: () => crees.find((e) => e.id === 'bilan214') }); }

test('première page : dit ce qu’on va apprendre et l’ordre conseillé ; « Tes tâches » les nomme dès l’entrée', () => {
  const but = /<p class="acc-but">([\s\S]*?)<\/p>/.exec(HTML)[1].replace(/&nbsp;/g, ' '); assert.match(but, /apprendre/); assert.match(but, /1\. Regarde la vidéo.*2\. Construis le plancher.*3\. Entre dans la place/);
  const P = pointage({ ACTIF: true, zones: [], carteRemplir: { ACTIF: true, remplie: false }, ficheInspection: { ACTIF: true, signee: false }, ronde: { ACTIF: true, ARRETS: [{ id: 'a' }], compte: () => 0, fait: () => false } }, null);
  P.taches(); const h = P.fenetre().innerHTML; assert.equal(P.fenetre().hidden, false); for (const mot of ['Carte de travail', 'Fiche d&#39;inspection|Fiche d\'inspection', 'Ronde d', 'Étapes du plancher', 'Explorer librement']) assert.match(h, new RegExp(mot)); });

for (const type of ['stm', 'dr']) test(`« Tes tâches », faites dans l’ordre affiché : la ronde pose ses questions, la fiche se finit, la question 16 accepte « Oui » ; un seul nombre d’arrêts (${type})`, () => {
  const { M, C, F, remplit, manque } = carte(type), stm = type === 'stm'; poseRonde(M, type); M.joue('inter_ronde_entretien_v218.js'); M.choisit(); const zone = { marque: 'graissage A fixe', o: { userData: {} } }; if (stm) M.zones.push(zone);
  const R = M.window.__ronde, P = pointage(M.I, null), liste = () => P.reste().map((r) => r[0]).filter((k) => k !== 'etapes'), panneau = () => M.crees.find((e) => e.id === 'ronde213').innerHTML, question = () => M.crees.find((e) => e.id === 'ronde-q');
  assert.deepEqual(liste(), stm ? ['ronde', 'graisse', 'fiche', 'carte'] : ['ronde', 'fiche', 'carte']); assert.match(P.reste()[stm ? 2 : 1][2], /ronde la remplit/); const N = stm ? 9 : 8;
  assert.equal(P.reste()[0][2], `0 arrêt vu sur ${N}`); R.demarre(); assert.ok(panneau().includes(`<em>0/${N}</em>`), 'la ronde ne compte pas les mêmes arrêts que la liste');
  M.zones.filter((z) => /^ronde /.test(z.marque) && z.actif()).forEach((z) => z.agit()); let q = 0; while (question() && !question().hidden && q < 9) { envoie(question(), 'click', cible({ 'data-v': 'c' })); q++; } assert.equal(q, stm ? 4 : 2, 'questions d’items rouges posées par la ronde');
  assert.ok(panneau().includes(`<em>${N}/${N}</em>`)); assert.ok(panneau().includes(stm ? 'Reste le graissage' : 'finis et signe la fiche')); assert.ok(P.bilan().bien.includes(`Ronde d'entretien : ${N} arrêts sur ${N} vus`)); assert.equal(liste()[0], stm ? 'graisse' : 'fiche');
  if (stm) { zone.o.userData.fait = true; for (let i = 0; i < 40; i++) M.images.forEach((f) => { try { f(0.016); } catch (e) { /* écran absent */ } }); assert.equal(F.t.av16, 'c', 'graissage fait : item 16 coché'); assert.ok(panneau().includes('finis la partie « avant démarrage » de la fiche'), 'signer la fiche demande encore la carte et le groupe'); assert.doesNotMatch(panneau(), /signe la fiche/); assert.equal(liste()[0], 'fiche'); }
  F.restants('av').forEach((x) => F.coche('av', x.n)); assert.deepEqual(liste(), stm ? ['carte', 'fiche'] : ['fiche', 'carte'], 'la suite de la fiche attend le groupe, donc la carte signée');
  remplit({ 16: 'o' }); assert.deepEqual(manque(), []); });

// le vrai formulaire SSE (jeu et situation fictive), avec ses éléments posés dans la scène ; le bilan le lit
function sse(type) { const M = monde(type), pose = (nom) => { if (M.scene.getObjectByName(nom)) return; const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); o.name = nom; M.scene.add(o); }; ERREURS.forEach((e) => e.cache.forEach(pose));
  const d = HTML.indexOf('// ---- inter_inspection_sse_v252.js'), code = HTML.slice(d, HTML.indexOf('\n  // ---- inter_inspection_etapes_v255.js', d)); M.FOREUSE.type = type; const cree = M.document.createElement; M.document.createElement = () => { const e = cree(); e.querySelector = () => element(); return e; };
  globalThis.requestAnimationFrame = () => 0; M.joue(code); const S = M.window.__inspection252; S.ITEMS.forEach((x) => (x.v || []).forEach(pose)); M.I.inspectionSSE = S; return { M, S, P: pointage({ ACTIF: true, zones: [], inspectionSSE: S }, S) }; }

test('situation fictive ratée : le bilan nomme les erreurs manquées et ne dit plus « Aucune erreur », sans changer la note', () => {
  const { S, P } = sse('stm'), note = () => P.bilan().points; S.demarreSit('vierge', ['pullcord', 'lampes', 'poubelle']); S.ITEMS.forEach((x) => S.repond(x.id, x.inv ? 'n' : 'o')); const avant = note(); S.verifie(); const b = P.bilan();
  assert.equal(b.points, avant); assert.equal(b.erreurs, 0); assert.equal(b.infos.length, 1); assert.match(b.infos[0].titre, /3 erreurs manquées sur 3/); for (const mot of ['pull corde', 'lumières clignotantes', 'poubelle']) assert.ok(b.infos[0].detail.includes(mot), mot);
  P.ouvre(); const h = P.fenetre().innerHTML; assert.doesNotMatch(h, /Aucune erreur|Partie sans erreur/); assert.match(h, /3 erreurs manquées sur 3/); S.finSit(true);
  S.demarreSit('vierge', ['pullcord']); S.ITEMS.forEach((x) => S.repond(x.id, x.id === ERREURS.find((e) => e.id === 'pullcord').item ? (x.inv ? 'o' : 'n') : x.inv ? 'n' : 'o')); S.verifie(); assert.deepEqual(P.bilan().infos, []); assert.ok(P.bilan().bien.some((t) => /Situation fictive : 1 erreur trouvée sur 1/.test(t))); });

test('items impossibles à voir dans la scène : marqués dans les deux formulaires, sortis du compte, jamais une fausse alerte', () => {
  for (const [type, sans] of [['stm', [2, 15, 17, 18, 19, 20, 25]], ['dr', [2, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25]]]) { const M = monde(type); M.joue('inter_fiche_inspection_v199.js'); M.I.ronde = null; M.joue('inter_ronde_entretien_v218.js'); M.choisit(); const F = M.window.__ficheInspection, el = M.crees.find((e) => e.id === 'fiche199'), R = M.window.__ronde;
    F.ouvre(); const lignes = [...el.innerHTML.matchAll(/id="f199-av(\d+)">(.*?)<\/div>/g)]; assert.equal(lignes.length, 25); assert.deepEqual(lignes.filter((l) => /pas vérifiable ici/.test(l[2])).map((l) => +l[1]), sans, type);
    const arrets = R.ARRETS.flatMap((a) => a.items); for (const n of sans) assert.ok(!arrets.includes(n), `item ${n} : « pas vérifiable ici », mais la ronde a un arrêt`); for (let n = 2; n <= 25; n++) assert.ok(arrets.includes(n) || sans.includes(n), `item ${n} : ni arrêt, ni marque`);
    for (let n = 1; n <= 25; n++) if (!sans.includes(n)) { assert.equal(F.bloque(), 'avant'); F.coche('av', n); } assert.equal(F.bloque(), '', 'le groupe attend encore un item impossible à voir'); assert.equal(F.t['av' + sans[0]], undefined); }
  const { S } = sse('stm'), absents = S.ITEMS.filter((x) => x.abs).map((x) => x.id); assert.deepEqual(absents.sort(), ['e2', 'e5', 'p5', 'q8', 'q9', 'u1', 'u2', 'u4', 'u6', 'u7', 'u8']); assert.ok(!S.jeu.PARCOURS.some((id) => absents.includes(id)));
  S.demarreSit('vierge', ['pullcord']); S.ITEMS.forEach((x) => S.repond(x.id, x.abs ? (x.inv ? 'o' : 'n') : x.inv ? 'n' : 'o')); assert.equal(S.verifie().autres, 0);
  // l'arrêt d'urgence à câble n'est posé que sur la STM-1500 : le signaler avec la DR1500-U n'est pas une fausse alerte
  assert.match(HTML, /if \(FOREUSE\.type !== "stm"\) return;\s+if \(!foreuse/); for (const type of ['stm', 'dr']) { const { M, S } = sse(type); M.choisit(); S.demarreSit('vierge', ['poubelle']); S.ITEMS.forEach((x) => S.repond(x.id, x.id === 'q3' || x.id === 'e7' ? 'n' : x.inv ? 'n' : 'o'));
    assert.equal(S.verifie().autres, type === 'stm' ? 1 : 0, type); } });

test('écran « Angle » : avec la DR1500-U, aucun curseur demandé, ni bouton, ni invite sur la foreuse', () => {
  for (const type of ['stm', 'dr']) { const M = monde(type), rond = element(); Object.assign(globalThis, { maillesPlancher: [], montre() {}, telecharge: () => new Promise(() => {}) }); M.window.__foreuse = { type }; M.document.body.classList.contains = (c) => c === 'acc-mode-pret';
    rond.insertBefore = () => {}; M.document.getElementById = (id) => (id === 'haut-droit' ? rond : null); const anim = []; M.I.anime = (f) => anim.push(f); M.joue('inter_angle_stm_v147.js'); M.choisit(); const s = M.window.__ecransV19.liste.find((x) => x.id === 'angle147'), K = M.I.angleStm;
    anim.forEach((f) => f()); const b = M.crees.find((e) => e.id === 'btn-angle'); assert.equal(b.hidden, type === 'dr'); assert.equal(/Glisse le curseur/.test(s.texte.join(' ')), type === 'stm'); if (type === 'dr') { s.ouvre(); assert.equal(K.ouvert, true); assert.ok(!M.crees.some((e) => e.id === 'angle147'), 'panneau sans curseur'); assert.match(s.texte.join(' '), /à moins de 3 po/); s.ferme(); }
    assert.equal(K.erreurs, 0, K.erreur); } });

test('jeu d’inspection : « Non » partout, le bilan compte les fausses alertes et ne félicite pas', () => {
  const joue = (v) => { const { S, P } = sse('stm'), J = S.jeu; J.demarre(['pullcord', 'lampes', 'poubelle']); for (let k = 0; k < 60 && J.on; k++) { J.arrive(); J.repond(v(J.etapes[J.i])); J.suivant(); } assert.ok(J.dernier); return { d: J.dernier, b: P.bilan(), P }; };
  const non = joue(() => 'n'); assert.equal(non.d.trouvees, 3); assert.equal(non.d.fausses, non.d.n - 3); assert.ok(non.d.fausses > 3); assert.ok(!non.b.bien.some((t) => /Jeu d'inspection/.test(t)), JSON.stringify(non.b.bien)); assert.ok(non.b.infos.some((x) => x.titre.includes(non.d.fausses + ' fausses alertes')));
  non.P.ouvre(); assert.doesNotMatch(non.P.fenetre().innerHTML, /Aucune erreur|Partie sans erreur/);
  const juste = joue((E) => (E.err ? 'n' : 'o')); assert.equal(juste.d.fausses, 0); assert.deepEqual(juste.b.infos, []); assert.ok(juste.b.bien.some((t) => /3 erreurs trouvées sur 3$/.test(t))); });

// la vraie ronde, la vraie fiche, le vrai bilan et la vraie garde ; s = ce que l'appareil garde d'une page à l'autre
for (const type of ['stm', 'dr']) test(`ronde fermée avec son × : le bilan garde les arrêts vus et la note, la fiche garde « vu en ronde » ; « Nouvelle partie » efface (VI-C21, ${type})`, () => {
  const N = type === 'stm' ? 9 : 8, s = { getItem: (k) => (k in s.m ? s.m[k] : null), setItem: (k, v) => { s.m[k] = String(v); }, removeItem: (k) => { delete s.m[k]; }, m: {} }, d = HTML.indexOf('// ---- inter_garde_partie.js');
  const page = () => { const M = monde(type); poseRonde(M, type); M.joue('inter_fiche_inspection_v199.js'); M.joue('inter_ronde_entretien_v218.js'); M.choisit(); M.I.carteRemplir = { ACTIF: false }; Object.assign(M.window, { __foreuse: { type }, addEventListener() {} }); M.document.addEventListener = () => {};
    new Function('window', 'document', 'sessionStorage', 'localStorage', 'setTimeout', 'setInterval', HTML.slice(d, HTML.indexOf('\n</script>', d)))(M.window, M.document, s, s, () => 0, () => 0); const F = M.window.__ficheInspection, R = M.window.__ronde, P = pointage(M.I, null), cree = (id) => M.crees.find((e) => e.id === id);
    const reperes = () => M.zones.filter((z) => /^ronde /.test(z.marque) && z.actif()), voit = (z) => { z.agit(); for (let g = 0; cree('ronde-q') && !cree('ronde-q').hidden && g < 9; g++) envoie(cree('ronde-q'), 'click', cible({ 'data-v': 'c' })); };
    const dit = () => { const b = P.bilan(); F.ouvre(); const h = cree('fiche199').innerHTML; F.ferme(); return { note: b.vide ? null : b.points, bien: b.bien, marques: [...h.matchAll(/id="f199-av(\d+)">(.*?)<\/div>/g)].filter((l) => /vu en ronde/.test(l[2])).map((l) => +l[1]) }; };
    return { M, R, G: M.window.__garde, reperes, voit, dit, ferme: () => { envoie(cree('ronde213'), 'click', cible({ 'data-a': 'ferme' })); assert.equal(R.actif, false); } }; };
  const p = page(); p.R.demarre(); assert.deepEqual(p.dit(), { note: null, bien: [], marques: [] }, 'liste ouverte, rien vu : rien à féliciter'); p.voit(p.reperes()[0]); let ouverte = p.dit(); assert.deepEqual(ouverte.bien, [`Ronde d'entretien : 1 arrêt sur ${N} vu`]); assert.ok(ouverte.marques.length); p.ferme(); assert.deepEqual(p.dit(), ouverte, 'fermée à moitié : comptée à moitié');
  p.R.demarre(); p.reperes().forEach(p.voit); assert.equal(p.reperes().length, 0); ouverte = p.dit(); assert.deepEqual(ouverte.bien, [`Ronde d'entretien : ${N} arrêts sur ${N} vus`]); assert.deepEqual(ouverte.marques, p.R.ARRETS.filter((a) => !a.auto).flatMap((a) => a.items).sort((a, b) => a - b)); p.ferme(); assert.deepEqual(p.dit(), ouverte, 'fermer la liste efface la ronde');
  p.G.garde(); const q = page(); assert.equal(q.R.actif, false); assert.deepEqual([q.dit().note, q.dit().bien, q.dit().marques], [ouverte.note, ouverte.bien, ouverte.marques], 'perdue en rechargeant la page'); q.G.efface(); assert.deepEqual(page().dit(), { note: null, bien: [], marques: [] }, '« Nouvelle partie » n’efface pas la ronde');
  if (type === 'stm') { const graisse = (x) => { x.M.zones.push({ marque: 'graissage A fixe', o: { userData: { fait: 'ok' } } }); for (let i = 0; i < 40; i++) x.M.images.forEach((f) => { try { f(0.016); } catch (e) { /* écran absent */ } }); return [x.dit().marques.includes(16), x.M.window.__ficheInspection.t.av16]; };
    assert.deepEqual(graisse(page()), [false, undefined], 'graissé sans jamais faire la ronde : item 16 « vu en ronde » ou coché'); assert.deepEqual(graisse(p), [true, 'c'], 'ronde finie et fermée, puis graissage : item 16 resté vide'); } });

test('étapes du plancher : 18 partout ; « Avant de commencer » (étape 0) ne compte pas, et l’étape 4 donne « 4 étapes vues » (VI-C20)', () => {
  const etapes = JSON.parse(/\n  var ETAPES = (\[.*\]);/.exec(HTML)[1]), N = etapes.length - 1, P = pointage({ ACTIF: true, zones: [] }, null), toutes = Array.from({ length: N }, (_, k) => k + 1); assert.equal(etapes[0].titre, 'Avant de commencer');
  const ligne = (...n) => { P.vues = Object.fromEntries(n.map((k) => [k, 1])); const r = P.reste().find((x) => x[0] === 'etapes'); return r ? r[2] : 'faite'; };
  assert.deepEqual([ligne(), ligne(0), ligne(0, 1), ligne(0, 1, 2, 3, 4), ligne(0, ...toutes.slice(1))], ['Pas encore vues', 'Pas encore vues', `1 étape vue sur ${N}`, `4 étapes vues sur ${N}`, `${N - 1} étapes vues sur ${N}`]);
  assert.equal(ligne(0, 1, 2, 3, 4, N), `4 étapes vues sur ${N}`, 'arrêté à l’étape 4, puis « Entrer dans la place » (elle affiche l’étape 18) : 5 étapes');
  assert.deepEqual([ligne(0, ...toutes), ligne(...toutes)], ['faite', 'faite'], 'toutes les étapes vues, mais la tâche reste à faire'); assert.equal(P.bilan().reste.length, 0);
  assert.ok(HTML.includes(`Les ${N} étapes, de la galerie vide`), 'première page'); assert.ok(HTML.includes(`id="etape-num">Étape 0 sur ${N}<`), 'fiche'); assert.doesNotMatch(HTML, /sur 19\b|19 étapes/); });

test('bilan sans rien de fait : renvoie au haut de la liste, sans dire de démarrer le groupe avant de graisser', () => {
  const zone = { marque: 'graissage A fixe', o: { userData: {} } }, P = pointage({ ACTIF: true, zones: [zone], carteRemplir: { ACTIF: true, remplie: false }, ficheInspection: { ACTIF: true, signee: false }, ronde: { ACTIF: true, ARRETS: [{ id: 'a' }], fait: () => false } }, null);
  P.ouvre(); const h = P.fenetre().innerHTML.replace(/\u00a0/g, ' '), i = h.indexOf('Commence par le haut de la liste « Reste à faire »'); assert.ok(i > 0 && h.indexOf('<h3>Reste à faire</h3>') > i); assert.doesNotMatch(h, /démarre le groupe/); assert.deepEqual([...h.matchAll(/data-va="(\w+)"/g)].map((m) => m[1]), ['ronde', 'graisse', 'fiche', 'carte', 'etapes']); });

test('bilan : les points graissés se comptent par lettre, comme dans la ronde et « Tes tâches »', () => {
  const zones = ['A_1', 'A_2', 'B_1', 'C_1', 'C_2'].map((n) => ({ marque: `graissage ${n[0]} fixe`, o: { name: `${n}_fixe`, userData: { fait: true } } })), P = pointage({ ACTIF: true, zones }, null);
  for (const n of ['A_1', 'A_2', 'B_1', 'C_1']) P.graisse[n] = 'ok'; P.graisse.C_2 = 'trop'; assert.ok(P.bilan().bien.includes('2 points graissés juste à la graisse propre'), P.bilan().bien.join(' | '));
  P.graisse.C_2 = 'ok'; assert.ok(P.bilan().bien.includes('3 points graissés juste à la graisse propre')); });

test('bilan : un graissage oublié n’enlève des points qu’une fois', () => {
  const ARRETS = [{ id: 'a' }, { id: 'b' }, { id: 'gr', auto: true }], zone = { marque: 'graissage A fixe', o: { userData: {} } }, ronde = { ACTIF: true, actif: true, ARRETS, compte: () => 2, fait: (id) => id !== 'gr' };
  const P = pointage({ ACTIF: true, zones: [zone], ronde }, null), cles = () => P.bilan().reste.map((r) => r[0]); assert.deepEqual(cles(), ['graisse', 'etapes']); assert.ok(P.bilan().bien.includes("Ronde d'entretien : 2 arrêts sur 2 vus"));
  zone.o.userData.fait = true; assert.deepEqual(cles(), ['etapes']); ronde.fait = (id) => id === 'a'; assert.deepEqual(P.bilan().reste.map((r) => r[2])[0], '1 arrêt vu sur 2'); });

for (const type of ['stm', 'dr']) test(`item rouge à X : superviseur appelé, fiche signée avec son X, et le bilan l’écrit (${type})`, () => {
  const M = monde(type); M.joue('inter_fiche_inspection_v199.js'); M.choisit(); const F = M.window.__ficheInspection, el = M.crees.find((e) => e.id === 'fiche199'), clic = (a) => envoie(el, 'click', cible(a)), P = pointage(M.I, null);
  F.ouvre(); for (let k = 1; k <= 25; k++) clic({ 'data-k': 'av', 'data-n': String(k) }); F.nom = 'Essai'; F.foreuse = 'F-1'; F.quart = 'JOUR'; clic({ 'data-k': 'av', 'data-n': '11' }); assert.equal(F.t.av11, 'x');
  clic({ 'data-a': 'signe' }); assert.equal(F.signee, false, 'signée sans avoir appelé le superviseur'); assert.match(P.reste().find((r) => r[0] === 'fiche')[2], /appelle ton superviseur/);
  clic({ 'data-a': 'avise' }); assert.match(F.avise, /^\d\d h \d\d$/); assert.match(M.messages.at(-1), /^Superviseur appelé à .* Les travaux restent arrêtés/); assert.deepEqual(F.manque(), []);
  clic({ 'data-a': 'signe' }); assert.equal(F.signee, true); assert.equal(F.t.av11, 'x'); assert.equal(F.bloque(), 'rouge', 'le groupe redémarrerait avec un item rouge non conforme');
  const b = P.bilan(); assert.ok(b.bien.some((t) => /^Défaut signalé, travaux arrêtés, superviseur appelé à .*extincteur/.test(t)), JSON.stringify(b.bien)); assert.ok(!b.reste.some((r) => r[0] === 'fiche')); assert.equal(b.erreurs, 0);
  clic({ 'data-k': 'av', 'data-n': '4' }); assert.equal(F.t.av4, 'x'); assert.equal(F.avise, '', 'un deuxième item rouge : l’appel est à refaire'); assert.equal(F.signee, false); });

test('ronde : « Non conforme » à un item rouge propose « Superviseur appelé » sur place', () => {
  const M = monde('stm'); ['Coupleur_600V', 'Poste_secours_15'].forEach((nom, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); o.name = nom; o.position.x = k; M.scene.add(o); });
  M.joue('inter_fiche_inspection_v199.js'); M.joue('inter_ronde_entretien_v218.js'); M.choisit(); const F = M.window.__ficheInspection, K = M.window.__ronde, q = () => M.crees.find((e) => e.id === 'ronde-q'), repond = (v) => envoie(q(), 'click', cible({ 'data-v': v }));
  K.demarre(); M.zones.filter((z) => /^ronde /.test(z.marque) && z.actif()).forEach((z) => z.agit()); assert.match(q().innerHTML, /item rouge 4/); repond('x'); assert.equal(F.t.av4, 'x'); assert.match(q().innerHTML, /Superviseur appelé/); assert.equal(F.avise, '');
  repond('s'); assert.notEqual(F.avise, ''); assert.match(q().innerHTML, /item rouge 11/); repond('x'); assert.equal(F.avise, ''); repond('p'); assert.equal(F.avise, '', '« Plus tard » n’appelle personne'); assert.ok(q().hidden); });

test('ronde : bouton Retour pendant la question, rien n’est coché et le repère revient ; pendant l’appel, comme « Plus tard »', () => {
  const M = monde('stm'); ['Coupleur_600V', 'Poste_secours_15'].forEach((nom, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); o.name = nom; o.position.x = k; M.scene.add(o); });
  M.joue('inter_fiche_inspection_v199.js'); M.joue('inter_ronde_entretien_v218.js'); M.choisit(); const F = M.window.__ficheInspection, K = M.window.__ronde, q = () => M.crees.find((e) => e.id === 'ronde-q'), reperes = () => M.zones.filter((z) => /^ronde /.test(z.marque) && z.actif());
  assert.equal(K.question(), false); K.demarre(); const n = reperes().length; reperes().forEach((z) => z.agit()); assert.equal(K.question(), true);
  K.passe(); assert.equal(K.question(), false); assert.equal(q().hidden, true); assert.deepEqual([F.t.av4, F.t.av11], [undefined, undefined]); assert.equal(reperes().length, n, 'repères perdus : la ronde ne finirait plus'); assert.match(M.messages.at(-1), /reste à voir/);
  reperes().forEach((z) => z.agit()); assert.match(q().innerHTML, /item rouge 4/); envoie(q(), 'click', cible({ 'data-v': 'x' })); assert.match(q().innerHTML, /Superviseur appelé/); K.passe(); assert.deepEqual([F.t.av4, F.avise, K.question()], ['x', '', false]); });

test('ronde : « quoi regarder » reprend les mots de sa source', () => {
  const M = monde('stm'); M.I.ficheInspection = { ACTIF: true, t: {}, SECTIONS: [{ id: 'av', L: [] }] }; M.joue('inter_ronde_entretien_v218.js'); const V = M.window.__ronde.VOIR;
  const glb = Buffer.from(fs.readFileSync(path.join(RACINE, 'rack_installation.txt'), 'utf8'), 'base64'), support = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).nodes.find((n) => n.extras && n.extras.etapes).extras.etapes;
  const nu = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // le formulaire écrit « accéssibles »
  const source = (id) => (/^r\d/.test(id) ? support[+id.slice(1)].text : JSON.parse('"' + new RegExp('\\{ id: "' + id + '",[^\\n]*? q: "((?:[^"\\\\]|\\\\.)*)"').exec(HTML)[1] + '"'));
  // hors du dépôt : phrases recopiées de pieces-3d (dr1500-u P007 ; pompe-bean-420 P02, repère 19 ; figure 6 du manuel ; tube-eau P02)
  const CITE = { 5: 'Réservoir hydraulique : jauge de niveau et thermomètre sur la face +Z (groupe)', 8: 'Petcock (robinet de niveau d’huile). Au bas du couvercle arrière (« PETCOCK OIL LEVEL », figure 7) de la pompe',
    9: 'DISCHARGE LINE (sortie de la pompe) : PRESSURE GAUGE (manomètre), PRESSURE RELIEF VALVE (soupape de sûreté)', 10: 'Flotte : un cylindre fermé par deux joues, et un bras en tube carré qui le porte, dans le réservoir d’eau' };
  for (const n of [21, 22]) assert.equal(V[n], undefined, `item ${n} : aucune source au dépôt`);
  for (const [k, [phrase, ids]] of Object.entries(V)) { assert.ok(ids, 'item ' + k + ' : sans source'); assert.ok(phrase.split(/\s+/).length <= 20, 'item ' + k + ' : phrase trop longue'); if (!CITE[k] && /STM-1500/.test(ids)) continue; const textes = nu(CITE[k] || ids.split(' ').map(source).join(' ')); for (const mot of nu(phrase).split(/[^a-z0-9]+/).filter((m) => m.length > 3)) assert.ok(textes.includes(mot.slice(0, 5)), `item ${k} : « ${mot} » absent de « ${textes} »`); } });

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
    assert.equal(/marqués en ambre/.test(K.MSG), type === 'stm'); assert.match(K.MSG, /groupe arrêté \(avant démarrage\), porte de cage ouverte/); if (type === 'dr') { assert.match(K.MSG, /pas de graisseurs/); assert.match(K.MSG, /item 16/); }
    assert.equal(K.prend(), false); assert.match(M.messages.at(-1) || '', /pistolet à graisse arrive.*Réessaie/, '« Prendre le pistolet » pendant le chargement : rien ne se passe, rien ne le dit'); } });

// le vrai pistolet, les vrais boutons du groupe et le vrai bilan ; image() = une image de la page
function pistolet() { const M = monde('stm'), R = {}, prets = [], cree = M.document.createElement, encre = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }), bloc = (nom, pere = M.scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial()); o.name = nom; pere.add(o); return o; };
  M.document.createElement = () => Object.assign(cree(), { dataset: {}, getContext: () => encre, querySelector: (s) => (R[s] = R[s] || element()) }); M.document.addEventListener = () => {}; M.FOREUSE.type = 'stm'; const bulle = { hidden: false, get textContent() { return M.messages.at(-1) || ''; } }; M.document.getElementById = (id) => (id === 'inter-aide' ? bulle : null);
  Object.assign(M.I, { prepare: (f) => prets.push(f), cage: { veut: true }, viseEcran: () => null, actionne() {}, angleStm: { matOs: () => new THREE.Matrix4() } }); bloc('Piece185_pistolet_graisse', bloc('Rack')); const autre = M.I.zone({ o: bloc('Console'), actif: () => true, texte: () => ['console', 'console'], agit() {} });
  M.window.__g63 = { groupe: { details: bloc('details'), racine: M.scene }, COMMANDES: [{ n: 'vert', y: 1 }, { n: 'rouge', y: 0.9 }] }; M.joue('inter_groupe.js'); prets.forEach((f) => f());
  M.joue('inter_graissage_v189.js', { canvas: element(), foreuse: bloc('foreuse') }); const K = M.window.__graissage, P = pointage(M.I, null, K); for (let k = 0; k < 4; k++) M.minuteries.splice(0).forEach((f) => f()); assert.deepEqual([K.etat, K.erreurs.join()], ['pret', '']);
  const zone = (re) => M.zones.find((z) => !/^graissage/.test(z.marque) && re.test(z.texte()[0])), image = (ms = 16) => { M.maintenant += ms; M.window.__avantRendu.forEach((f) => f()); M.images.forEach((f) => f(0.016)); }; image();
  return { M, K, P, image, autre, prise: zone(/prendre le pistolet/), rouge: zone(/bouton rouge/), vert: zone(/bouton vert/), F: M.zones.find((z) => z.marque === 'graissage F fixe'), dit: () => M.messages.at(-1), panneau: () => R['.etat'].innerHTML.replace(/<[^>]+>/g, ' ') }; }

test('graissage : groupe arrêté ET porte ouverte ; groupe en marche, le pistolet ne se branche pas et le dit, et le bouton rouge répond (VI-A17)', () => {
  const AVANT = /groupe arrêté \(avant démarrage\), porte de cage ouverte/i, { M, K, P, image, autre, prise, rouge, vert, F, dit, panneau } = pistolet(), pompe = () => { image(500); assert.equal(K.pomper(), true); image(800); };
  prise.agit(); assert.match(dit(), AVANT); image(); F.agit(); assert.ok(K.branche, 'groupe arrêté, porte ouverte : le pistolet se branche'); assert.match(panneau(), AVANT); assert.doesNotMatch(dit() + panneau(), /rotation/, 'la porte ouverte présentée comme suffisante');
  K.branche.propre = 3; pompe(); assert.equal(K.branche.n, 1); M.I.groupeMarche(true); image(); assert.equal(K.branche, null, 'le groupe démarre : le pistolet reste branché'); assert.match(dit(), /groupe a démarré.*débranché/i); assert.deepEqual(P.liste, [], '« trop peu de graisse » compté à la personne : c’est le groupe qui a démarré'); assert.equal(F.o.userData.fait, undefined);
  image(); F.agit(); assert.equal(K.branche, null, 'groupe en marche : branché quand même'); assert.match(dit(), /arrête-le avant de graisser/); assert.match(dit(), /porte de la cage ne suffit pas/); assert.deepEqual([P.liste.length, P.bilan().bien.filter((t) => /graiss/.test(t)).length], [0, 0]);
  assert.deepEqual([rouge.actif(), vert.actif(), autre.actif()], [true, false, false], 'pistolet en main : le bouton rouge demandé doit répondre, lui seul'); rouge.agit(); image(); assert.equal(M.I.partage.groupeMarche, false); assert.equal(dit(), '', '« groupe en marche » reste à l’écran, groupe arrêté'); assert.equal(rouge.actif(), false);
  F.agit(); assert.ok(K.branche); K.branche.propre = 2; pompe(); pompe(); K.debrancher(); assert.equal(F.o.userData.fait, 'ok'); assert.ok(P.bilan().bien.includes('1 point graissé juste à la graisse propre'));
  // la même règle partout où la page parle de la porte pour graisser ; aucun cadenassage demandé (règle de François)
  assert.match(P.TYPES.porte.src, /porte ouverte, groupe arrêté/); assert.doesNotMatch(P.TYPES.porte.src, /rotation/); assert.doesNotMatch(HTML, /Porte de cage ouverte : la rotation|Ouvre la porte de la cage avant de graisser|<small>Avant<\/small>Porte de cage/); assert.doesNotMatch(leModule('inter_graissage_v189.js').replace(/\/\/.*/g, ''), /cadenas/i);
  const mots = [...HTML.matchAll(/interverrouillage ; porte ouverte, la rotation est coupée([^"]*)"/g)].map((m) => m[1]); assert.equal(mots.length, 2, 'la fiche et le formulaire SSE expliquent « interlock »'); for (const t of mots) assert.match(t, /ne remplace pas l’arrêt du groupe$/); });

test('machines et outils : acier gris un peu sale, jamais rouillé (choix de François, ronde 4)', () => {
  // teinte rouille : orange à brun (10 à 36°), franche et pas trop sombre à l'écran ; les vec3 des nuanceurs sont en lumière linéaire
  const ecran = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const rouille = (r, v, b) => { const M = Math.max(r, v, b), d = M - Math.min(r, v, b), t = 60 * (v - b) / (d || 1); return M === r && v >= b && t >= 10 && t <= 36 && d / M > 0.42 && M > 0.2; };
  assert.ok(rouille(...[0.112, 0.047, 0.020].map(ecran)) && !rouille(...[0.058, 0.053, 0.048].map(ecran)), 'la mesure ne sépare plus la rouille de l’acier');
  const zones = {}; HTML.split(/(?=REAL\.zone\(")/).slice(1).forEach((t) => { zones[/^REAL\.zone\("(\w+)"/.exec(t)[1]] = t; });
  for (const nom of ['groupe', 'pompe', 'eau', 'foreuse_mat', 'foreuse_tete', 'dr1500', 'outils', 'table', 'tiges', 'cloture']) { assert.ok(zones[nom], 'zone ' + nom + ' introuvable');
    for (const q of zones[nom].matchAll(/vec3\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/g)) assert.ok(!rouille(...q.slice(1, 4).map((x) => ecran(+x))), 'zone ' + nom + ' : ' + q[0] + ' est une teinte de rouille'); }
  // tiges du rack et de son installation : brunes dans les modèles, grises dès leur arrivée, avant les détails de la zone « tiges »
  const acier = HTML.match(/var TIGE_ACIER = \{ ([^}]+) \};/)[1]; for (const nom of ['rodRust', 'rodRustDark', 'rodWorn']) assert.ok(acier.includes(nom + ': 0x'), nom + ' garde la couleur du modèle');
  for (const c of acier.matchAll(/0x(\w{2})(\w{2})(\w{2})/g)) assert.ok(!rouille(...c.slice(1).map((x) => parseInt(x, 16) / 255)), c[0] + ' est une teinte de rouille'); assert.equal(HTML.split('acierTige(m);').length, 3, 'le rack et son installation');
  // image des clés à tuyau : le brun devient gris, la peinture rouge et le gris restent
  const p = new Uint8ClampedArray([90, 55, 32, 255, 205, 48, 46, 255, 150, 158, 164, 255]), t = { image: { width: 0 } }, plusTard = [], toile = { getContext: () => ({ drawImage() {}, getImageData: () => ({ data: p }), putImageData() {} }) };
  new Function('document', 'K', 'm', 'setTimeout', leModule('inter_cle.js').match(/function acierPropre\(m, n\) \{[\s\S]*?K\.acier = true; \}/)[0] + '; acierPropre(m);')({ createElement: () => toile }, {}, { map: t }, (f) => plusTard.push(f));
  assert.equal(p[0], 90); t.image = { width: 3, height: 1 }; plusTard.shift()();   // image lue en retard : refaite quand même
  assert.ok(Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]) < 8 && p[0] > 80, 'brun resté brun : ' + p.slice(0, 3)); assert.deepEqual([...p.slice(4, 7), ...p.slice(8, 11)], [205, 48, 46, 150, 158, 164]); assert.equal(t.needsUpdate, true); });
