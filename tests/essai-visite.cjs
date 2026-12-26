// Essai automatique de la visite (idées reprises de threejs-game-skills, licence MIT :
// vérification du canevas, de l'interface et comparaison d'images entre versions).
//
//   node tests/essai-visite.cjs                     essai complet (ordi + téléphone)
//   node tests/essai-visite.cjs --profil telephone  un seul profil (ordi | telephone)
//   node tests/essai-visite.cjs --maj-references    remplace les images de référence
//   node tests/essai-visite.cjs --sans-comparaison  saute la comparaison d'images
//
// Variable : PW=/chemin/playwright si Playwright n'est pas trouvé par require('playwright').
//
// Ce que l'essai vérifie, pour chaque profil :
//   1. aucune erreur JavaScript ni fichier du dépôt manquant (404) ;
//   2. l'accueil puis le jeu (Visite libre > STM-1500, prise en main passée), détails de réalisme posés sans erreur ;
//   3. le canevas 3D n'est pas noir ni d'une seule couleur ;
//   4. chaque bouton visible est entier dans l'écran et n'est pas caché par un autre élément ;
//   5. chaque image ressemble à sa référence (tests/references/) ;
//   6. budget de rendu noté (appels de dessin, triangles, textures) et comparé à la référence ;
//   7. les formulaires et le jeu, joués avec leurs vrais boutons, après une coupure du réseau au chargement et une longue attente sur
//      la première page : fiche d'inspection (démarrage refusé puis permis, signature), fiche SSE (46 réponses, item rouge),
//      jeu « Trouve les erreurs » jusqu'au bilan (points recomptés, place remise en état).
// Résultats : tests/resultats/ (captures, différences en rouge, rapport.json). Sortie 1 si un point échoue.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require(process.env.PW || 'playwright');

const DEPOT = path.resolve(__dirname, '..');
const REF = path.join(__dirname, 'references');
const SORTIE = path.join(__dirname, 'resultats');
const args = process.argv.slice(2);
const opt = (n) => args.includes('--' + n);
const val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };

// Seuils de la comparaison d'images (faite sur une image réduite à 320 px de large)
const ECART_PIXEL = 48;        // un pixel « diffère » si un canal change de plus de 48 sur 255
const ECART_MAX = { accueil: 0.01, jeu: 0.025 }; // part des pixels qui peuvent différer (bruit mesuré : 0 % et ~1 %)
const BUDGET_MARGE = 0.25;     // +25 % d'appels de dessin ou de triangles par rapport à la référence = alerte

const ATTENTE_LENTE = 120000;  // ms : sans carte graphique, une image peut prendre 5 à 10 s sur l'écran ordi ; 30 s ne laissaient passer que 3 à 6 images
const ATTENTE_PIECES = 300000; // ms : pièces et détails posés un par un ; la limite ne sert que si l'état attendu n'arrive jamais
// Règle de l'essai : on attend un état de la page (une plaque, un message, un nombre de tours de sa boucle), jamais une durée choisie sur une machine rapide.

const POSE = { x: 17.6, z: 0.25, lacet: Math.PI / 2, tangage: -0.05, haut: false }; // DEPART de la page

const PROFILS = {
  ordi: { viewport: { width: 1280, height: 800 } },
  telephone: Object.assign({}, devices['iPhone 13'], { deviceScaleFactor: 1 }),
};

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.webmanifest': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };

// Hasard fixe (graine) pour que deux essais donnent la même scène
const HASARD_FIXE = `(() => { let a = 20261204; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;

// Première page laissée ouverte longtemps (la vidéo de la procédure dure 10 min) : les attentes de 700 ms des modules vont 35 fois plus vite.
// Un module qui abandonne après un nombre d'essais perdait sa pièce (formulaire SSE et jeu absents de toute la partie).
const LONGUE_ATTENTE = '(() => { const st = window.setTimeout; window.setTimeout = function (f, d) { const a = [].slice.call(arguments); if (d === 700) a[1] = 20; return st.apply(window, a); }; })();';
// Réseau instable : la première demande de ces fichiers est coupée ; les trois formulaires doivent arriver quand même
const COUPES = ['/carte_travail.txt', '/fiche_inspection.txt', '/inspection_sse.txt'];
let aCouper = new Set();

const echecs = [], alertes = [];
const echec = (profil, quoi) => { echecs.push(`[${profil}] ${quoi}`); console.log(`  ✗ ${quoi}`); };
const ok = (quoi) => console.log(`  ✓ ${quoi}`);
const alerte = (profil, quoi) => { alertes.push(`[${profil}] ${quoi}`); console.log(`  ! ${quoi}`); };

async function sert(route) {
  const u = new URL(route.request().url());
  if (u.host === 'visite.test') {
    if (aCouper.delete(u.pathname)) return route.abort('connectionreset');
    const f = path.join(DEPOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!f.startsWith(DEPOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    // les images de référence sont prises avec la police de l'appareil : on retire les polices Barlow (à enlever au prochain --maj-references)
    if (f.endsWith('index.html')) body = body.toString().replace(/  @font-face \{[^\n]*vendor\/barlow[^\n]*\n/g, '').replace('renderer.render(scene, cam); requestAnimationFrame(boucle);   // v201',
      '{ var essai = window.__essai = window.__essai || { pause: false, tours: 0, images: 0, renderer: renderer, scene: scene, etat: etat, libre: function () { guide = null; var g = document.getElementById("guide"); if (g) g.hidden = true; } };' +
      ' essai.tours++; if (!essai.pause) { renderer.render(scene, cam); essai.images++; } else if (fluidite.depart && !fluidite.fait) { fluidite.fait = true; fluidite.mediane = fluidite.moyenne = 1 / 60; } } requestAnimationFrame(boucle);   // v201');
    return route.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  }
  return route.abort(); // aucune adresse externe pendant l'essai
}

// Analyse d'images dans une page vierge (décodage PNG par le navigateur, sans dépendance npm)
async function analyse(outil, png, refPng, diffChemin) {
  const r = await outil.evaluate(async ([a, b, seuil]) => {
    const charge = async (b64) => { const bl = await (await fetch('data:image/png;base64,' + b64)).blob(); return createImageBitmap(bl); };
    const ia = await charge(a), W = 320, H = Math.round(ia.height * W / ia.width);
    const lis = (im) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H); return x.getImageData(0, 0, W, H); };
    const da = lis(ia).data; let s = 0, s2 = 0, noirs = 0; const n = W * H;
    for (let i = 0; i < da.length; i += 4) { const l = 0.2126 * da[i] + 0.7152 * da[i + 1] + 0.0722 * da[i + 2]; s += l; s2 += l * l; if (l < 12) noirs++; }
    const moy = s / n, ecart = Math.sqrt(Math.max(0, s2 / n - moy * moy)), res = { moyenne: +moy.toFixed(1), ecartType: +ecart.toFixed(1), partNoire: +(noirs / n).toFixed(3) };
    if (b) {
      const ib = await charge(b); const db = lis(ib).data; const c = new OffscreenCanvas(W, H), x = c.getContext('2d'), out = x.createImageData(W, H); let diff = 0;
      // un pixel compte comme changé seulement s'il ne retrouve son pareil nulle part autour de lui (±1 px) :
      // un décalage d'un pixel sur les arêtes (anticrénelage, tremblement de caméra) n'est pas un changement
      const ecartA = (i, j) => Math.max(Math.abs(da[i] - db[j]), Math.abs(da[i + 1] - db[j + 1]), Math.abs(da[i + 2] - db[j + 2]));
      for (let i = 0; i < da.length; i += 4) { const px = (i / 4) % W, py = Math.floor(i / 4 / W); let d = 255;
        for (let oy = -1; oy <= 1 && d > seuil; oy++) for (let ox = -1; ox <= 1 && d > seuil; ox++) { const qx = px + ox, qy = py + oy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; d = Math.min(d, ecartA(i, (qy * W + qx) * 4)); }
        const g = (da[i] + da[i + 1] + da[i + 2]) / 9; if (d > seuil) { diff++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 0; } else { out.data[i] = out.data[i + 1] = out.data[i + 2] = g; } out.data[i + 3] = 255; }
      x.putImageData(out, 0, 0); const bl = await c.convertToBlob({ type: 'image/png' }); const buf = new Uint8Array(await bl.arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      res.partDifferente = +(diff / n).toFixed(4); res.diff = btoa(bin);
      res.memeTaille = ia.width === ib.width && ia.height === ib.height;
    }
    return res;
  }, [png.toString('base64'), refPng ? refPng.toString('base64') : null, ECART_PIXEL]);
  if (r.diff) { fs.writeFileSync(diffChemin, Buffer.from(r.diff, 'base64')); delete r.diff; }
  return r;
}

// Boutons visibles : entiers dans l'écran et atteignables (pas cachés par un autre élément)
async function verifieInterface(p, profil, vue) {
  const pb = await p.evaluate(() => {
    const L = [], W = innerWidth, H = innerHeight;
    const vu = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[hidden]');
    // Si une fenêtre modale est ouverte (accueil, fiche…), seuls ses boutons comptent : le reste est derrière, exprès
    const modales = [...document.querySelectorAll('[aria-modal="true"]')].filter(vu);
    const defile = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowY; if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight + 1) return true; } return false; };
    const nom = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ((e.getAttribute('aria-label') || e.textContent || '').trim() ? ' « ' + (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30) + ' »' : '');
    document.querySelectorAll('button, a[href], [role="button"], input, select').forEach((e) => {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || !vu(e)) return;
      if (modales.length && !modales.some((m) => m.contains(e))) return;
      if (r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) return; // hors écran exprès (panneau replié)
      const horsCadreV = r.top < -1 || r.bottom > H + 1;
      if (r.left < -1 || r.right > W + 1 || (horsCadreV && !defile(e))) { L.push(['coupe', nom(e), [r.left, r.top, r.right, r.bottom].map(Math.round)]); return; }
      if (horsCadreV) return; // dans une liste qui défile : on y arrive en faisant défiler
      const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
      if (h && h !== e && !e.contains(h) && !h.contains(e) && getComputedStyle(h).pointerEvents !== 'none') L.push(['cache', nom(e), nom(h)]);
    });
    return L;
  });
  if (!pb.length) ok(`${vue} : interface en place (aucun bouton coupé ni caché)`);
  pb.forEach(([genre, e, d]) => echec(profil, `${vue} : bouton ${genre === 'coupe' ? 'coupé par le bord de l\'écran' : 'caché par ' + d} : ${e}${genre === 'coupe' ? ' ' + JSON.stringify(d) : ''}`));
  return pb;
}

// La plaque « Hors ligne impossible ici » vient du service worker bloqué pour l'essai : on la ferme
async function fermePlaque(p) {
  await p.evaluate(() => { const hl = document.getElementById('pwa-hl'), x = hl && hl.querySelector('[data-a="ferme"]');
    if (hl && !hl.hidden && /hors ligne impossible/i.test(hl.textContent) && x) x.click(); });
  await p.waitForFunction(() => { const hl = document.getElementById('pwa-hl'); return !hl || hl.hidden || !/hors ligne impossible/i.test(hl.textContent); }, null, { timeout: ATTENTE_LENTE, polling: 200 }).catch(() => {});
}
// n tours de la boucle de la page (elle tourne même quand le dessin est en pause)
async function tours(p, n) {
  const k = await p.evaluate(() => (window.__essai ? window.__essai.tours : 0));
  await p.waitForFunction((v) => !window.__essai || window.__essai.tours >= v, k + n, { timeout: ATTENTE_LENTE, polling: 200 }).catch(() => {});
}

async function capture(p, outil, profil, vue, rapport, canevasSeul) {
  const nom = `${profil}_${vue}.png`, chemin = path.join(SORTIE, nom), ref = path.join(REF, nom);
  await p.screenshot({ path: chemin, timeout: 120000 });
  let png = fs.readFileSync(chemin);
  if (canevasSeul) { // canevas seul, interface masquée, pour juger l'écran noir
    await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } .essai-cache {}' });
    const box = await p.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(innerWidth, r.width), height: Math.min(innerHeight, r.height) }; });
    const brut = await p.screenshot({ clip: box, timeout: 120000 });
    await p.evaluate(() => { const s = [...document.querySelectorAll('style')].find((x) => x.textContent.includes('.essai-cache')); if (s) s.remove(); });
    const a = await analyse(outil, brut);
    rapport[vue + '_canevas'] = a;
    if (a.moyenne < 15 || a.partNoire > 0.85) echec(profil, `${vue} : canevas noir (luminosité moyenne ${a.moyenne}, ${Math.round(a.partNoire * 100)} % de pixels noirs)`);
    else if (a.ecartType < 6) echec(profil, `${vue} : canevas d'une seule couleur (écart-type ${a.ecartType})`);
    else ok(`${vue} : canevas 3D rendu (luminosité ${a.moyenne}, contraste ${a.ecartType})`);
  }
  if (opt('maj-references')) { fs.mkdirSync(REF, { recursive: true }); fs.copyFileSync(chemin, ref); ok(`${vue} : référence mise à jour (${path.relative(DEPOT, ref)})`); return; }
  if (opt('sans-comparaison')) return;
  if (!fs.existsSync(ref)) { alerte(profil, `${vue} : pas d'image de référence (lancer avec --maj-references)`); return; }
  const a = await analyse(outil, png, fs.readFileSync(ref), path.join(SORTIE, `${profil}_${vue}_diff.png`));
  rapport[vue + '_comparaison'] = a;
  const max = ECART_MAX[vue] || 0.05;
  if (!a.memeTaille) echec(profil, `${vue} : taille d'image différente de la référence`);
  else if (a.partDifferente > max) echec(profil, `${vue} : ${(a.partDifferente * 100).toFixed(1)} % de l'image a changé (max ${max * 100} %) ; voir ${profil}_${vue}_diff.png`);
  else ok(`${vue} : semblable à la référence (${(a.partDifferente * 100).toFixed(1)} % changé)`);
}

// ---- formulaires et jeu (60 s au plus, chargement compris) : chaque appel fait plusieurs gestes d'un coup, car sous SwiftShader
// chaque aller-retour avec la page attend la fin d'une image (1 à 2 s). Gestes = boutons de la page (el.click()) et champs remplis.
async function outilsPage(p) {
  await p.evaluate(() => {
    const O = window.__essaiOutils = {};
    O.clic = (boite, sel) => { const b = document.querySelector(boite + ' ' + sel); if (!b) throw new Error(boite + ' ' + sel + ' introuvable'); b.click(); return b; };
    O.ecrit = (boite, sel, v) => { const c = document.querySelector(boite + ' ' + sel); if (!c) throw new Error(boite + ' ' + sel + ' introuvable'); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); };
    O.texte = (sel) => { const e = document.querySelector(sel); return e ? e.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : ''; };
    // le bouton est entier dans l'écran et rien ne le couvre (on fait défiler jusqu'à lui au besoin)
    O.atteint = (boite, sel) => { const b = document.querySelector(boite + ' ' + sel); if (!b) return 'absent'; b.scrollIntoView({ block: 'center', inline: 'center' });
      const r = b.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return 'coupé';
      const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && (h === b || b.contains(h)) ? '' : 'caché par ' + (h ? h.id || h.className || h.tagName : 'rien'); };
    // bouton vert du groupe hydraulique : la zone de la scène que le joueur touche
    O.vert = () => { const z = window.__inter71.zones.find((q) => { let t = ''; try { t = String(q.texte()[0]); } catch (e) {} return /bouton vert|^Carte de travail : remplis|^Fiche d.inspection : fais|^Item rouge non conforme : arr/.test(t); });
      if (!z) throw new Error('bouton vert du groupe introuvable'); z.agit(); return !!window.__inter71.partage.groupeMarche; };
  });
}
async function joueFormulaires(p, profil, rapport) {
  const t0 = Date.now(), juge = (bon, quoi, detail) => (bon ? ok(quoi) : echec(profil, quoi + (detail ? ' : ' + detail : '')));
  await p.waitForFunction(() => { const S = window.__inspection252, F = window.__ficheInspection, C = window.__carteTravail, E = window.__inter71 && window.__inter71.etat;
    return !!(S && S.pose && F && F.pose && C && C.pose && E.groupe === 'pret' && E.inspectionSSE === 'pret'); }, null, { timeout: ATTENTE_PIECES, polling: 500 });
  // toutes les pièces en place (elles arrivent une à une après l'entrée) : sans elles, le jeu se joue avec moins d'endroits
  await p.waitForFunction(() => window.__inspection252.ERREURS.filter((e) => !e.horsTirage).every((e) => e.cache.some((n) => window.__essai.scene.getObjectByName(n))), null, { timeout: ATTENTE_PIECES, polling: 500 })
    .catch(() => alerte(profil, 'jeu : des pièces à inspecter ne sont jamais arrivées dans la scène'));
  await outilsPage(p);

  // a) fiche d'inspection : le groupe refuse de partir sans la carte signée, puis sans les vérifications avant démarrage ; signature à la fin
  const f = await p.evaluate(() => { const O = window.__essaiOutils, I = window.__inter71, F = window.__ficheInspection, B = '#fiche199', R = {};
    O.dits = []; new MutationObserver(() => { const t = O.texte('#inter-aide'); if (t !== O.dits[O.dits.length - 1]) O.dits.push(t); }).observe(document.body, { childList: true, characterData: true, subtree: true });
    const signe = (sid) => document.querySelectorAll(B + ' .f-t[data-k=' + sid + ']').length, coche = (sid, n) => O.clic(B, '.f-t[data-k=' + sid + '][data-n="' + n + '"]');
    const valeur = (sid, n) => document.querySelector(B + ' .f-t[data-k=' + sid + '][data-n="' + n + '"]').getAttribute('data-v');
    R.sansCarte = O.vert(); I.carteRemplir.essai(null, true); R.carte = I.carteRemplir.remplie; R.sansFiche = O.vert();
    F.ouvre(); coche('ap', 1); R.apArret = valeur('ap', 1); O.ecrit(B, '[data-c=nom]', 'Essai automatique'); O.ecrit(B, '[data-c=foreuse]', 'STM-1500'); O.clic(B, '[data-quart=JOUR]');
    for (let n = 1, m = signe('av'); n <= m; n++) coche('av', n);
    const rouge = F.SECTIONS[0].L.find((x) => x.r).n; coche('av', rouge); R.x = valeur('av', rouge); R.rouge = O.vert(); coche('av', rouge); coche('av', rouge); R.remis = valeur('av', rouge);
    O.clic(B, '[data-a=signe]'); R.tropTot = !!F.signee; O.clic(B, '.f-tard'); R.demarre = O.vert();
    F.ouvre(); for (let n = 1, m = signe('ap'); n <= m; n++) coche('ap', n); return R; });
  // le message de la carte signée (0,9 s après) passe avant celui de la fiche
  await p.waitForFunction(() => window.__essaiOutils.dits.some((t) => /^Carte de travail signée à/.test(t)), null, { timeout: ATTENTE_LENTE, polling: 200 }).catch(() => alerte(profil, 'carte de travail : son message de signature n\'a pas paru'));
  Object.assign(f, await p.evaluate(() => { const O = window.__essaiOutils, B = '#fiche199', a = O.atteint(B, '[data-a=signe]'); O.clic(B, '[data-a=signe]'); return { atteint: a, signee: !!window.__ficheInspection.signee }; }));
  juge(!f.sansCarte && f.carte && !f.sansFiche && !f.rouge && f.demarre, 'groupe : refusé sans carte signée, sans vérifications et avec un item rouge à X, puis démarré', JSON.stringify(f));
  juge(f.apArret === '' && f.x === 'x' && f.remis === 'c' && !f.tropTot && f.signee && !f.atteint, "fiche d'inspection : remplie et signée avec ses boutons", JSON.stringify(f));
  const fermee = await p.waitForFunction(() => document.getElementById('fiche199').hidden && document.getElementById('carte192').hidden && /^Fiche d.inspection signée à/.test(window.__essaiOutils.texte('#inter-aide')), null, { timeout: ATTENTE_LENTE, polling: 200 }).then(() => true, () => false);
  juge(fermee, "fiche d'inspection : se ferme et annonce l'heure de la signature");

  // b) fiche SSE : les 46 items, un item rouge à Non, une action écrite ; tout suit d'une vue à l'autre (liste, page imprimée)
  await p.evaluate(() => { const S = window.__inspection252; S.ouvre(); });
  await p.waitForFunction(() => { const S = window.__inspection252; return !!(S.img[1] && S.img[2]); }, null, { timeout: ATTENTE_LENTE, polling: 200 });
  const s = await p.evaluate(() => { const O = window.__essaiOutils, S = window.__inspection252, B = '#insp252', R = {}, oui = () => document.querySelectorAll(B + ' [data-q][data-v=o]:not(.s-volet *)');
    const coches = () => [...oui()].filter((b) => b.getAttribute('aria-pressed') === 'true').length;
    R.items = oui().length; [...oui()].forEach((b) => b.click()); R.coches = coches(); R.pied = O.texte(B + ' .s-reste');
    O.clic(B, '[data-q=q3][data-v=n]'); R.rouge = O.texte(B + ' .s-reste'); O.clic(B, '[data-q=q3][data-v=o]'); R.rendu = O.texte(B + ' .s-reste');
    O.clic(B, '[data-l=e7]'); O.ecrit(B + ' .s-volet', '[data-a=e7]', 'Remettre le couvercle'); O.clic(B, '[data-b=vferme]');
    O.clic(B, '[data-b=vue]'); R.autreVue = coches(); O.clic(B, '[data-b=vue]'); R.atteint = O.atteint(B, '.s-pied [data-b=jeu]'); return R; });
  juge(s.items === 46 && s.coches === 46 && s.autreVue === 46 && /46 items sur 46/.test(s.pied) && !/arrêt/.test(s.pied + s.rendu) && /arrêt des travaux immédiat/.test(s.rouge) && !s.atteint, 'fiche SSE : 46 items répondus, item rouge signalé, mêmes réponses dans les deux vues', JSON.stringify(s));

  // c) jeu « Trouve les erreurs », lancé par le bouton de la fiche ; 1er endroit atteint en marchant (distance), les autres comme si on touchait le repère
  const d = await p.evaluate(() => { const O = window.__essaiOutils, J = window.__inspection252.jeu, s = window.__essai.scene; O.clic('#insp252', '[data-b=jeu]');
    const E = J.etat(), cache = new Set(); window.__inspection252.ERREURS.filter((e) => E.erreurs.includes(e.id)).forEach((e) => e.cache.forEach((n) => { const o = s.getObjectByName(n); if (o && !o.visible) cache.add(n); }));
    // on se place à 2 m du 1er repère, du côté du point de départ
    O.caches = [...cache]; const v = J.pts[0].getWorldPosition(new J.pts[0].position.constructor()), a = window.__essai.etat, k = Math.min(1, 2 / (Math.hypot(a.x - v.x, a.z - v.z) || 1));
    window.__essai.libre(); Object.assign(a, { x: v.x + (a.x - v.x) * k, z: v.z + (a.z - v.z) * k, haut: false });
    return { on: E.on, n: E.n, erreurs: E.erreurs, max: E.max, caches: cache.size, ouvert: window.__inspection252.ouvert }; });
  juge(d.on && !d.ouvert && d.n >= 10 && d.erreurs.length === 3 && d.caches >= 3, `jeu : ${d.n} endroits, 3 erreurs placées dans la scène (${d.erreurs.join(', ')})`, JSON.stringify(d));
  const arrive = await p.waitForFunction(() => !!document.querySelector('#jeu253 .j-rep'), null, { timeout: ATTENTE_LENTE, polling: 200 }).then(() => true, () => false);
  juge(arrive, 'jeu : les boutons Conforme / Non conforme paraissent en arrivant près du repère');
  const g = await p.evaluate(() => { const O = window.__essaiOutils, J = window.__inspection252.jeu, B = '#jeu253', L = J.etapes, R = { faux: [], attendu: 0, attendusMax: 0, atteint: [] };
    const rouge = (id) => window.__inspection252.ITEMS.some((x) => x.id === id && x.r), bon1 = L.findIndex((e) => !e.err), err1 = L.reduce((m, e, i) => (e.err ? i : m), -1);
    // une fausse alerte (1er endroit conforme) et une erreur manquée (la dernière) ; tout le reste est juste. Barème écrit au bilan du jeu.
    L.forEach((e, i) => { const r = rouge(e.id), juste = i !== bon1 && i !== err1, pts = e.err ? (juste ? (r ? 30 : 20) : (r ? -20 : -10)) : (juste ? 5 : -5), v = !!e.err === juste ? 'n' : 'o';
      R.attendu += pts; R.attendusMax += e.err ? (r ? 30 : 20) : 5; if (J.i !== i) R.faux.push('rang ' + J.i + ' au lieu de ' + i); if (!document.querySelector(B + ' .j-rep')) J.arrive();
      if (i < 2) R.atteint.push(O.atteint(B, '[data-j=o]'), O.atteint(B, '[data-j=n]')); if (!i) document.querySelector(B + ' [data-j=' + v + ']').focus(); O.clic(B, '[data-j=' + v + ']');
      if (!i && document.activeElement !== document.querySelector(B + ' .j-suiv')) R.faux.push('au clavier, la suite n\'est pas sélectionnée après la réponse');
      const ret = document.querySelector(B + ' .j-ret'); if (!ret || ret.classList.contains('ok') !== juste || J.points !== R.attendu) R.faux.push(e.id + ' : ' + O.texte(B + ' .j-ret') + ' (' + J.points + ' pts)');
      if (e.err && !/Pourquoi : .+Quoi faire : /.test(O.texte(B + ' .j-ret'))) R.faux.push(e.id + ' : ni pourquoi ni quoi faire');
      if (i < 2) R.atteint.push(O.atteint(B, '[data-j=suivant]')); O.clic(B, '[data-j=suivant]'); });
    R.atteint = R.atteint.filter(Boolean); R.titre = O.texte(B + ' h3'); R.bilan = O.texte(B + ' .j-fin h3 + p'); R.lignes = document.querySelectorAll(B + ' .j-fin li').length; R.n = L.length;
    R.remis = O.caches.filter((n) => { const o = window.__essai.scene.getObjectByName(n); return !o || !o.visible; });
    O.clic(B, '[data-j=fiche]'); const oui = () => document.querySelectorAll('#insp252 [data-q][aria-pressed=true]').length; R.ficheJeu = oui(); O.clic('#insp252', '[data-b=reprend]'); R.maFiche = oui(); R.action = window.__inspection252.act.e7;
    O.clic('#insp252', '.s-pied [data-b=ferme]'); return R; });
  juge(!g.faux.length && g.titre === `${g.attendu} points sur ${g.attendusMax}` && g.bilan.includes('2 erreurs trouvées sur 3') && g.bilan.includes(`${g.n - 2} bonnes réponses sur ${g.n}`) && g.lignes === g.n && !g.atteint.length,
    `jeu : joué jusqu'au bilan (${g.titre}, ${g.bilan})`, JSON.stringify(g));
  juge(!g.remis.length, 'jeu : les objets retirés sont revenus dans la place de travail', g.remis.join(', '));
  juge(g.ficheJeu === g.n && g.maFiche === 46 && g.action === 'Remettre le couvercle', 'jeu : « Reprendre ma fiche » rend les 46 réponses du joueur', JSON.stringify(g));

  // d) après le jeu : l'erreur manquée compte au bilan sécurité ; la fiche d'un inspecteur fictif arrive toute conforme (« Signe de fuite? » : Non) ;
  //    les papiers sont gardés si la page se recharge (sans recharger ici : le chargement prend plusieurs minutes sans carte graphique)
  const h = await p.evaluate(() => { const S = window.__inspection252, b = window.__pointage.bilan(), m = b.groupes.filter((x) => /^jeu/.test(x.type)), R = { manquees: m.map((x) => x.n), points: b.points, reste: b.reste.map((x) => x[0]).join(' ') };
    S.ouvre(); S.demarreSit('corrige'); R.fuite = S.rep.l2; R.autres = S.verifie().autres; S.finSit(true); S.ferme(); R.rendue = Object.keys(S.rep).length;
    window.__garde.garde(); const e = JSON.parse(sessionStorage.getItem('visite-partie-stm') || '{}').e || {}; R.garde = [!!(e.carte && e.carte.remplie), !!(e.fiche && e.fiche.signee), e.sse ? Object.keys(e.sse.rep).length : 0];
    // ronde : un arrêt vu avec un item rouge vide pose la question ; « Non conforme » met un X, pas un ✔
    const K = window.__ronde, F = window.__ficheInspection, a = K.ARRETS.find((x) => x.items.includes(4)), t4 = F.t.av4; delete F.t.av4; a.rep.forEach((r, i) => { K.vus[a.id + i] = true; }); K.demarre();
    R.question = window.__essaiOutils.texte('#ronde-q:not([hidden]) .q-t'); if (R.question) window.__essaiOutils.clic('#ronde-q', '[data-v=x]'); R.rouge = F.t.av4;
    // puis la question laisse place à l'appel au superviseur, et se range une fois l'appel dit
    R.appel = window.__essaiOutils.texte('#ronde-q:not([hidden]) .q-t'); if (/superviseur/.test(R.appel)) window.__essaiOutils.clic('#ronde-q', '[data-v=s]'); R.avise = F.avise; R.rangee = document.getElementById('ronde-q').hidden; F.t.av4 = t4; F.avise = ''; K.arrete(); return R; });
  juge(h.manquees.length === 1 && h.manquees[0] === 1 && h.points < 100, "bilan sécurité : l'erreur manquée au jeu est comptée", JSON.stringify(h));
  juge(h.reste === 'ronde graisse etapes', 'bilan sécurité : ce qui reste à faire est nommé', JSON.stringify(h));
  juge(/600/.test(h.question) && h.rouge === 'x' && /superviseur/.test(h.appel) && h.avise && h.rangee, "ronde : un item rouge demande « Conforme » ou « Non conforme », puis l'appel au superviseur", JSON.stringify(h));
  juge(h.fuite === 'n' && h.autres === 0, 'fiche SSE à corriger : « Signe de fuite? Non » est une réponse conforme', JSON.stringify(h));
  juge(h.rendue === 46 && h.garde[0] && h.garde[1] && h.garde[2] === 46, 'carte, fiche et formulaire SSE gardés en cas de rechargement', JSON.stringify(h));
  rapport.secondesFormulaires = Math.round((Date.now() - t0) / 1000);
  console.log(`    (formulaires et jeu : ${rapport.secondesFormulaires} s)`);
}

// Détails de réalisme (v261) : posés un par un, un travail toutes les 3 images, après le chargement. En place quand la file ne bouge plus pendant 8 s
// ET 200 tours de boucle (sur une machine lente, 8 s ne font que quelques images) ; seuls les travaux de la DR1500-U peuvent rester en attente
// (l'essai choisit la STM-1500).
async function detailsPoses(p, profil, rapport) {
  const d = await p.evaluate(async (max) => { const R = window.__real; if (!R) return null; const tour = () => (window.__essai ? window.__essai.tours : Infinity);
    const file = () => { const B = R.bilan(); return Object.keys(B).filter((k) => B[k] && B[k].attente).map((k) => k + ' ' + B[k].attente).join(', '); };
    const t0 = performance.now(); let reste = file(), t = t0, n = tour();
    while ((performance.now() - t < 8000 || tour() - n < 200) && performance.now() - t0 < max) { await new Promise((q) => setTimeout(q, 500)); const v = file(); if (v !== reste) { reste = v; t = performance.now(); n = tour(); } }
    return { zones: R.ordre.length, reste, erreurs: R.erreurs.concat(window.__perf ? window.__perf.erreurs : []), secondes: Math.round((performance.now() - t0) / 1000) }; }, ATTENTE_PIECES);
  rapport.details = d;
  if (!d) { alerte(profil, 'détails de réalisme introuvables (window.__real)'); return; }
  if (d.erreurs.length) echec(profil, 'détails de réalisme : ' + d.erreurs.slice(0, 5).join(' ; '));
  else if (d.reste && !/^dr1500 \d+$/.test(d.reste)) echec(profil, 'détails de réalisme jamais posés : ' + d.reste);
  else ok(`détails de réalisme : ${d.zones} zones en place, aucune erreur (${d.secondes} s)`);
}

async function essaie(nomProfil) {
  console.log(`\n== ${nomProfil}`);
  const t0 = Date.now(), rapport = { profil: nomProfil };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const ctx = await b.newContext(Object.assign({}, PROFILS[nomProfil], { serviceWorkers: 'block', locale: 'fr-CA', timezoneId: 'America/Toronto' }));
    await ctx.addInitScript(HASARD_FIXE + LONGUE_ATTENTE);
    aCouper = new Set(COUPES);
    const p = await ctx.newPage(), outil = await ctx.newPage();
    const erreurs = [];
    p.on('pageerror', (e) => erreurs.push('erreur JS : ' + e.message.slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error' && !COUPES.some((c) => (m.location().url || '').endsWith(c))) erreurs.push('console : ' + m.text().slice(0, 200)); });
    p.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).host === 'visite.test') erreurs.push(`fichier manquant (${r.status()}) : ${new URL(r.url()).pathname}`); });
    await p.route('**/*', sert);

    // 1. Accueil
    await p.goto('http://visite.test/index.html', { timeout: 180000 });
    await p.waitForSelector('#acc-pret', { state: 'visible', timeout: 120000 });
    // la plaque « Hors ligne impossible ici » paraît 2,5 s après le départ des scripts : sur une machine lente, elle arrivait après l'attente de 3 s, sur la capture
    await p.waitForFunction(() => { const hl = document.getElementById('pwa-hl'); return hl && !hl.hidden && [...document.querySelectorAll('#accueil img')].every((i) => i.complete || !i.checkVisibility()); }, null, { timeout: ATTENTE_LENTE, polling: 200 }).catch(() => {});
    await fermePlaque(p);
    await verifieInterface(p, nomProfil, 'accueil');
    await capture(p, outil, nomProfil, 'accueil', rapport, false);

    // 2. Visite libre > STM-1500 ; on attend la prise en main (scène prête)
    // (clics par el.click() : sous SwiftShader, page.click expire en attendant que la page soit « stable »)
    await p.evaluate(() => document.getElementById('acc-pret').click());
    await p.waitForSelector('#acc-stm', { state: 'visible', timeout: 180000 });   // 30 s ne suffisaient pas sur une machine sans carte graphique (écran ordi)
    // Sans carte graphique, une image prend 3 à 10 s : le dessin attend que tout soit en place (chargement 4 fois plus court). La page mesure aussi
    // la vitesse de l'appareil sur 100 images avant de poser les détails de réalisme (v261) : l'essai la déclare faite, appareil rapide. Sinon
    // l'image de référence dépendrait de la vitesse de la machine, et les détails ne seraient jamais essayés.
    const pause = (oui) => p.evaluate((o) => { if (window.__essai) window.__essai.pause = o; }, oui);
    await pause(true);
    await p.evaluate(() => document.getElementById('acc-stm').click());
    await p.waitForSelector('#pm-passer', { state: 'visible', timeout: 420000 });
    rapport.secondesAvantJeu = Math.round((Date.now() - t0) / 1000);
    ok(`jeu chargé en ${rapport.secondesAvantJeu} s (prise en main affichée)`);
    await p.evaluate(() => document.getElementById('pm-passer').click());
    // La liste des tâches s'ouvre à l'entrée dans la place prête : elle nomme les tâches, et « Explorer librement » la ferme
    await p.waitForSelector('#bilan214 .bl-taches', { state: 'visible', timeout: ATTENTE_LENTE }).then(async () => {
      const L = await p.evaluate(() => [...document.querySelectorAll('#bilan214 .bl-va')].map((b) => b.getAttribute('data-va')).join(' '));
      if (L === 'carte fiche ronde graisse jeu etapes') ok('liste des tâches à l\u2019entrée : ' + L); else echec(nomProfil, 'liste des tâches à l\u2019entrée incomplète : ' + L);
      await p.evaluate(() => document.querySelector('#bilan214 .bl-cont').click()); }, () => echec(nomProfil, 'la liste des tâches ne s\u2019ouvre pas à l\u2019entrée dans la place prête'));
    await detailsPoses(p, nomProfil, rapport);
    await fermePlaque(p);
    // Caméra figée au point de départ (la « vue guidée » bouge sinon la caméra et l'image change d'un essai à l'autre). Dessin encore en pause :
    // la page tourne à pleine vitesse et la caméra se pose en quelques secondes, quelle que soit la machine (écran debout : le champ de vision
    // se resserre image par image, de 72° vers 68°). Posée = 3 relevés de suite sans changement ; la respiration du visiteur la bouge de 5 mm.
    for (let i = 0; i < 3; i++) {
      await p.evaluate((d) => { const E = window.__essai; if (!E) return; E.libre(); Object.assign(E.etat, d); }, POSE);
      await tours(p, 30);
    }
    const cam = () => p.evaluate(() => { const E = window.__essai; const c = E && E.scene.children.find((o) => o.isCamera); if (!c) return null;
      return { tours: E.tours, v: [c.position.x, c.position.y, c.position.z, c.fov / 10, c.rotation.x, c.rotation.y, c.rotation.z] }; });
    let av = await cam(), calme = 0;
    const tPose = Date.now();
    while (av && calme < 3 && Date.now() - tPose < 120000) {
      await p.waitForTimeout(1000);
      const c = await cam();
      if (!c) break;
      if (c.tours - av.tours < 10) continue;
      calme = c.v.every((x, k) => Math.abs(x - av.v[k]) < (k < 3 ? 0.008 : 1e-3)) ? calme + 1 : 0;
      av = c;
    }
    if (!av) alerte(nomProfil, 'caméra introuvable (accroche window.__essai) : attente de la pose impossible');
    else if (calme < 3) alerte(nomProfil, `caméra toujours en mouvement après ${Math.round((Date.now() - tPose) / 1000)} s`);
    else rapport.secondesPoseCamera = Math.round((Date.now() - tPose) / 1000);
    // Le dessin repart : 3 images, la première avec tous les nuanceurs à compiler
    const tImage = Date.now(), deja = await p.evaluate(() => (window.__essai ? window.__essai.images : 0));
    await pause(false);
    await p.waitForFunction((n) => !window.__essai || window.__essai.images >= n + 3, deja, { timeout: 420000, polling: 500 });
    rapport.secondesTroisImages = Math.round((Date.now() - tImage) / 1000);
    await verifieInterface(p, nomProfil, 'jeu');
    await capture(p, outil, nomProfil, 'jeu', rapport, true);

    // 3. Budget de rendu (comme threejs-debug-profiler : appels de dessin, triangles, mémoire)
    const info = await p.evaluate(() => { const r = window.__essai && window.__essai.renderer; if (!r) return null;
      return { appelsDessin: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programmes: (r.info.programs || []).length }; });
    rapport.budget = info;
    if (!info) alerte(nomProfil, 'budget de rendu illisible (accroche window.__essai introuvable)');
    else {
      ok(`budget : ${info.appelsDessin} appels de dessin, ${(info.triangles / 1e6).toFixed(2)} M triangles, ${info.textures} textures, ${info.programmes} shaders`);
      const fr = path.join(REF, `${nomProfil}_budget.json`);
      if (opt('maj-references')) fs.writeFileSync(fr, JSON.stringify(info, null, 2) + '\n');
      else if (fs.existsSync(fr)) { const ref = JSON.parse(fs.readFileSync(fr, 'utf8'));
        ['appelsDessin', 'triangles', 'textures'].forEach((k) => { if (info[k] > ref[k] * (1 + BUDGET_MARGE)) alerte(nomProfil, `budget : ${k} ${info[k]} contre ${ref[k]} à la référence (+${Math.round((info[k] / ref[k] - 1) * 100)} %)`); }); }
    }

    // 4. Formulaires et jeu
    try { await joueFormulaires(p, nomProfil, rapport); } catch (e) { echec(nomProfil, 'formulaires et jeu interrompus : ' + e.message.split('\n')[0]); }

    // 5. Erreurs relevées pendant tout l'essai
    rapport.erreurs = erreurs;
    if (!erreurs.length) ok('aucune erreur JavaScript ni fichier manquant');
    [...new Set(erreurs)].forEach((e) => echec(nomProfil, e));
  } catch (e) {
    echec(nomProfil, 'essai interrompu : ' + e.message.split('\n')[0]);
    rapport.interrompu = e.message;
  } finally { await b.close(); }
  rapport.secondes = Math.round((Date.now() - t0) / 1000);
  return rapport;
}

module.exports = { analyse };
if (require.main === module) (async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const profils = val('profil') ? [val('profil')] : Object.keys(PROFILS);
  const rapports = [];
  for (const pr of profils) { if (!PROFILS[pr]) { console.error('profil inconnu : ' + pr); process.exit(2); } rapports.push(await essaie(pr)); }
  const v = (fs.readFileSync(path.join(DEPOT, 'index.html'), 'utf8').match(/· version (\d+)/) || [])[1];
  fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify({ version: v, date: new Date().toISOString(), echecs, alertes, rapports }, null, 2) + '\n');
  console.log(`\nVersion ${v} : ${echecs.length ? echecs.length + ' échec(s)' : 'tout passe'}${alertes.length ? ', ' + alertes.length + ' alerte(s)' : ''}. Rapport : tests/resultats/rapport.json`);
  process.exit(echecs.length ? 1 : 0);
})();
