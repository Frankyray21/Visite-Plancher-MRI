// Pratique « prochaine action » (inter_pratique.js), sans navigateur : chaque choix et chaque règle vient d'un écran de la visite, la bonne réponse suit l'ordre
// affiché, et un appui sur « Suivante » pose la question une fois, avec une suite au bilan et après un rechargement.  Lancer : node --test tests/pratique.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RACINE = path.join(__dirname, '..'), HTML = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const entre = (a, b, de = 0) => { const i = HTML.indexOf(a, de), j = HTML.indexOf(b, i + a.length); assert.ok(i > 0 && j > i, a + ' introuvable'); return HTML.slice(i, j); };
const leScript = (nom) => entre('// ---- ' + nom, '\n</script>'), simple = (t) => String(t).replace(/\u00a0/g, ' ').replace(/’/g, "'").toLowerCase();

// textes affichés, écran par écran : étapes (avec leurs surcharges), écrans ajoutés, étapes du support à tiges
const TEXTES = {}, PAGE = {}, LIGNES = {}, chaines = (t) => (t.match(/"(?:[^"\\]|\\.)*"/g) || []).map((s) => JSON.parse(s)).join(' ');
{ const etapes = new Function(entre('var ETAPES = [', '\n  ') + ';return ETAPES;')(), F = new Function('grillageLa', entre('var FICHES = {\n      0: { texte: [', 'TN.FICHES = FICHES;') + ';return FICHES;')(() => true);
  etapes.forEach((e, n) => { const f = F[n] || {}, t = (f.texte || e.texte).slice(); for (const k in f.puces || {}) t[k] = f.puces[k]; LIGNES[n] = [...t, f.detail || '']; TEXTES[n] = simple([f.titre || e.titre, ...t, f.detail || ''].join(' ')); });
  for (const [id, marque] of [['materiel', 'push({ id: "materiel", apres: 0'], ['avoir18', '{ id: "avoir18", apres: 18'], ['angle147', 'push({ id: "angle147", apres: 18'], ['demontage', 'push({ id: K.ID, apres: DER']]) { TEXTES[id] = simple(chaines(entre(marque, 'cam:'))); LIGNES[id] = entre(marque, 'cam:').match(/"(?:[^"\\]|\\.)*"/g).map((s) => JSON.parse(s)); }
  const glb = Buffer.from(fs.readFileSync(path.join(RACINE, 'rack_installation.txt'), 'utf8'), 'base64'), noeuds = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).nodes;
  noeuds.find((n) => n.extras && n.extras.etapes).extras.etapes.forEach((e) => { TEXTES['r' + e.n] = simple(e.title + ' ' + e.text); PAGE['r' + e.n] = +e.page.slice(1) - 6; }); }   // P07 à P11 du dépôt = pages 1 à 5 imprimées
const ORDRE = [0, 'materiel', ...Array.from({ length: 18 }, (_, k) => k + 1), 'avoir18', 'angle147', 'demontage', 'retenir'], RACK = Array.from({ length: 16 }, (_, k) => 'r' + k);
const suivant = (p) => { const L = String(p)[0] === 'r' && RACK.includes(p) ? RACK : ORDRE; return L[L.indexOf(p) + 1]; };

// page simulée : le bouton « Suivante », la fiche de la question, le bilan
function monde(partie) {
  const M = { t: 1000, ecouteurs: [], clics: 0, ou: 0, rack: null }, elt = () => { const e = { id: '', className: '', innerHTML: '', hidden: false, L: {}, attrs: {}, setAttribute(k, v) { e.attrs[k] = v; }, addEventListener(t, f) { e.L[t] = f; }, insertBefore() {}, appendChild() {}, focus() {},
    querySelector: (s) => (e.innerHTML.includes('class="' + s.slice(1) + '"') ? elt() : null) }; return e; };
  const classes = new Set(), corps = new Set(), bas = elt(); M.cree = []; M.classes = classes; M.corps = corps;
  M.document = { head: elt(), body: { classList: { contains: (c) => corps.has(c) } }, documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } }, createElement: () => { const e = elt(); M.cree.push(e); return e; },
    getElementById: (id) => (id === 'bas' ? bas : id === 'etape-num' ? { textContent: typeof M.ou === 'number' ? `Étape ${M.ou} sur 18` : 'Écran' } : null), addEventListener: (t, f) => { if (t === 'click') M.ecouteurs.push(f); } };
  M.window = { get __ecransV19() { return { actif: typeof M.ou === 'string' ? M.ou : null }; }, __inter71: { get rackInstallation() { return { ouvert: M.rack !== null, etape: M.rack }; } }, sessionStorage: partie };
  new Function('window', 'document', 'performance', 'setInterval', 'clearInterval', leScript('inter_pratique.js'))(M.window, M.document, { now: () => M.t }, () => 1, () => {});
  M.K = M.window.__pratique; M.fiche = () => M.cree.find((e) => e.id === 'pratique');
  const bouton = (rack) => { const b = { id: rack ? '' : 'btn-suiv', disabled: false, getAttribute: () => 'suiv', closest: () => b, focus() {}, click() { M.appuie(rack, false); } }; return b; };
  M.appuie = (rack, vrai = true) => { let pris = false; const e = { isTrusted: vrai, target: bouton(rack), preventDefault() {}, stopImmediatePropagation() { pris = true; } }; M.ecouteurs.forEach((f) => f(e)); if (!pris) M.clics++; return pris; };
  M.touche = (sel, val) => { const t = { className: sel, getAttribute: (k) => (k === 'data-c' && val !== undefined ? String(val) : null) }; t.closest = () => t; M.fiche().L.click({ isTrusted: true, target: t }); };
  return M; }

test('textes des étapes et des écrans : phrases de 20 mots au plus', () => {
  const mots = (p) => p.replace(/\([^)]*\)/g, '').split(/\s+/).filter((m) => /[a-zà-ÿœ0-9]/.test(m) && !/^\d+$/.test(m)).length;   // « 6 × 6 » ou « 16 pi » se lit d'un coup ; une parenthèse = une source ou une liste
  const longues = Object.entries(LIGNES).flatMap(([ou, L]) => L.flatMap((t) => t.toLowerCase().replace(/art\. /g, 'art.').split(/(?<=[.!?]) /)).filter((p) => mots(p) > 20).map((p) => `écran ${ou}, ${mots(p)} mots : ${p}`)); assert.deepEqual(longues, []); assert.equal(Object.keys(LIGNES).length, 23); });

test('pratique : au moins une décision par partie du bandeau, deux au support à tiges', () => {
  const { K } = monde(), P = new Function(entre('var PARTIES = [\n    { nom: "Avant de construire"', '\n  PV.PARTIES') + ';return PARTIES;')();
  const partie = (de) => P.findIndex((p) => p.etapes.includes(de) || p.ecrans.includes(de) || (de === 'avoir18' && p.etapes.includes(18)));
  for (let i = 0; i < 6; i++) assert.ok(K.QUESTIONS.some((q) => partie(q.de) === i), 'aucune question dans « ' + P[i].nom + ' »');
  assert.equal(K.QUESTIONS.filter((q) => RACK.includes(q.de)).length, 2);
  assert.equal(new Set(K.QUESTIONS.map((q) => q.de)).size, K.QUESTIONS.length); assert.equal(new Set(K.QUESTIONS.map((q) => q.bon)).size, 3, 'la bonne réponse est toujours à la même place'); });

test('pratique : choix, ordre et règle viennent des écrans de la visite', () => {
  const { K } = monde(), radical = (t) => simple(t).replace(/\b[ld]'/g, '').split(/[^a-zà-ÿœ0-9]+/).filter((m) => m.length > 3).map((m) => m.slice(0, 4));
  for (const q of K.QUESTIONS) { const source = q.choix[q.bon][1], rang = (p) => ORDRE.concat(RACK).indexOf(p); assert.equal(q.choix.length, 3, q.id); assert.equal(new Set(q.choix.map((c) => c[0])).size, 3, q.id);
    assert.ok([q.de, suivant(q.de)].includes(source), q.id + ' : la bonne réponse n’est pas l’écran suivant');
    for (const [texte, ou] of q.choix) { assert.ok(TEXTES[ou], q.id + ' : écran ' + ou); for (const m of radical(texte)) assert.ok(TEXTES[ou].includes(m), `${q.id} : « ${texte} » absent de l’écran ${ou}`);
      if (texte !== q.choix[q.bon][0] && ou !== source) assert.notEqual(rang(ou), rang(q.de) + 1, q.id + ' : deux bonnes réponses'); }
    for (const phrase of q.regle.split(/(?<=[.)]) (?=[A-ZÀ-Ü])/)) assert.ok([source, q.aussi].some((e) => e !== undefined && TEXTES[e].includes(simple(phrase).replace(/[.)]+$/, ''))), `${q.id} : règle « ${phrase} » absente de l’écran ${source}`);
    if (RACK.includes(q.de)) assert.equal(q.src, 'PRO-DD-ST-008, p. ' + PAGE[source]); else assert.match(q.src, /^PRO-DD-ST-003, p\. \d+( et \d+)?$/); }
  const num = {}, ligne = entre('fiche.querySelector(\'[data-r="num"]\').textContent', '\n', HTML.indexOf('// ---- inter_rack_installation.js')); new Function('fiche', 'E', 'K', ligne)({ querySelector: () => num }, { n: 5, page: 'P08' }, { etapes: Array(16) });
  assert.match(num.textContent, /étape 5 sur 15 · page 2 sur 5$/, 'la fiche du support cite une page qui n’est pas dans la procédure'); });

test('pratique : « Suivante » pose la question, explique, continue, et ne la repose qu’en repartant du début', () => {
  const M = monde(), K = M.K; M.ou = 3; assert.equal(M.appuie(), false, 'question hors des étapes clés'); M.ou = 4; assert.equal(M.appuie(false, false), false, 'le bandeau des parties est arrêté'); M.corps.add('mode-video'); assert.equal(M.appuie(), false); M.corps.clear(); M.clics = 0;
  assert.equal(M.appuie(), true); assert.equal(K.ouverte.id, 'niveau'); assert.ok(M.classes.has('pratique')); M.t += 100; M.touche('', 1); assert.deepEqual(K.rep, {}, 'le double appui a répondu à la place de la personne');
  M.t += 500; M.touche('', 1); assert.equal(K.rep.niveau.ok, false); const h = simple(M.fiche().innerHTML); for (const m of ['À revoir', 'Mettre de niveau', 'Au moins 6 appuis par madrier', 'PRO-DD-ST-003, p. 4 et 5']) assert.ok(h.includes(simple(m)), m); assert.equal(M.clics, 0);
  M.t += 500; M.touche('pr-suite'); assert.equal(M.clics, 1); assert.equal(K.ouverte, null); assert.equal(M.classes.size, 0); M.t += 100; assert.equal(M.appuie(), true, 'double appui sur « Continuer » : une étape de trop'); assert.equal(M.clics, 1);
  M.t += 500; assert.equal(M.appuie(), false, 'question reposée dans la même visite'); M.ou = 0; M.appuie(); M.ou = 4; assert.equal(M.appuie(), true, 'réponse à revoir : pas reposée en recommençant'); M.t += 500; M.touche('', 0); assert.equal(K.rep.niveau.ok, true); M.t += 500; M.touche('pr-suite');
  M.t += 500; M.ou = 0; M.appuie(); M.ou = 4; assert.equal(M.appuie(), false, 'bonne réponse redemandée'); M.ou = 6; M.appuie(); M.t += 500; const c = M.clics; M.touche('pr-passe'); assert.equal(M.clics, c + 1, '« Passer » ne continue pas'); assert.deepEqual(K.rep.serrer, { passe: true });
  M.t += 500; M.rack = 4; assert.equal(M.appuie(true), true); assert.equal(K.ouverte.id, 'support-angle'); M.t += 500; M.touche('', 0);
  const b = K.bilan(); assert.deepEqual([b.bonnes, b.repondues, b.passees, b.revoir.map((q) => q.id)], [1, 2, 1, ['support-angle']]); const t = simple(K.html({ ok: '' })); for (const m of ['1 bonne réponse sur 2, 1 passée', "À revoir : Vérifier l'angle", "S'assurer d'avoir un angle entre 75° et 80°", 'PRO-DD-ST-008, p. 2']) assert.ok(t.includes(simple(m)), m); });

test('pratique : au bilan sans toucher aux points, et gardée au rechargement', () => {
  const bilan = leScript('inter_pointage_v216.js'); assert.match(bilan, /__pratique\.html\(/); assert.ok(!/__pratique/.test(bilan.slice(bilan.indexOf('K.bilan = function'), bilan.indexOf('// ---- fenetre de fin'))), 'la pratique change les points');
  const boite = {}, stock = { getItem: (k) => (k in boite ? boite[k] : null), setItem: (k, v) => { boite[k] = v; }, removeItem: (k) => { delete boite[k]; } };
  const garde = (M) => { Object.assign(M.window, { __foreuse: { type: 'stm' }, addEventListener() {}, __accueil: { ouvert: false, entrees: 1 } }); const dit = [], I = { carteRemplir: { ACTIF: false }, message: (t) => dit.push(t) }; Object.defineProperty(M.window, '__inter71', { value: I });
    new Function('window', 'document', 'sessionStorage', 'setTimeout', 'setInterval', leScript('inter_garde_partie.js'))(M.window, { addEventListener() {} }, stock, () => {}, () => {}); return { G: M.window.__garde, dit }; };
  const A = monde(); A.ou = 4; A.appuie(); A.t += 500; A.touche('', 2); const a = garde(A); A.K.rep.ras = { ok: true }; a.G.garde(); assert.equal(a.G.erreur, null);
  const B = monde(), b = garde(B); assert.equal(b.G.erreur, null); assert.deepEqual(B.K.rep, { niveau: { ok: false }, ras: { ok: true } }); assert.match(b.dit.join(' '), /pratique/); });
