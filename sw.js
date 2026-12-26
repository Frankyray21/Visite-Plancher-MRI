/* Service worker · Visite du plancher · hors ligne complet.
   Fichier fabriqué par C:/IA/banc/visite_web/pwa/fabrique_pwa.js : ne pas le modifier à la main, refaire la fabrication.
   - À l'installation, TOUT le site est mis en cache : la page, les modèles 3D, les icônes, three.js et les polices (vendor/).
     Sauf la vidéo de l'accueil et les 55 voix (voix/) : aucun bouton ne les joue depuis la version 206 (la vidéo a remplacé la visite narrée). L'adresse « #video » les lit en ligne.
   - Chaque fichier est vérifié octet pour octet (empreinte SHA-256) avant d'entrer dans le cache.
   - Un fichier inchangé depuis la version précédente est repris de l'ancien cache ; un fichier que la page vient de charger est repris du cache
     HTTP du navigateur : pas de second téléchargement.
   - Ensuite la page est servie depuis le cache d'abord : elle s'ouvre sans réseau.
   - Une nouvelle version s'installe en arrière-plan ; elle remplace l'ancienne à la prochaine ouverture, ou tout de suite si la page le demande. */
const VERSION = "262-94f1e534";
const PREFIXE = "visite-plancher-";
const LISTE = [{"u":"index.html","h":"1f3725af8ed7b2cb6b7440ea66055e248d6aa69b05b66e8645f4a356e22897ad","o":6509725},{"u":"manifest.webmanifest","h":"fe84e242cec360b357c59e2410ca0226b3103b356fb5ead9714ed982651b7f77","o":834},{"u":"icones/icone-192.png","h":"2dd74ecc7c597a57349cdd52513a052fdb206e7929a30dd73c9899004b3f0f23","o":31734},{"u":"icones/icone-512.png","h":"611a74af4ce8836b7ddc59d3251e278310cea03cf01e4e03afb359d15b802016","o":190158},{"u":"icones/icone-maskable-512.png","h":"611a74af4ce8836b7ddc59d3251e278310cea03cf01e4e03afb359d15b802016","o":190158},{"u":"icones/icone-180.png","h":"235a95abc0d334315d43075342f2f39860021d89fd078e8adfac5fcd882e5a01","o":28121},{"u":"icones/favicon.png","h":"a02380c3f8293d09437234df3ca32bd1bc268a71c70b450ad7ce052af7e5a568","o":3254},{"u":"avoir18_secondaire.txt","h":"b2dfeb5723e3d562c5a0f07332bcf33f24658fcfa3bb43cfb0f27218acf73d2c","o":1110732},{"u":"bac_huile.txt","h":"09482117c025ef303adc73c389ce11f0f91bc089a8c64b1a8fd071bb50c1c75a","o":733200},{"u":"coupleur_600v.txt","h":"1b75aaf04d8963aa917ad243a4f9f943915f03daa0c5dcb34771747a25e50d61","o":1707884},{"u":"carte_travail.txt","h":"5474846e0e725d2f6c9b5394d218fd2e3922e36bfc0dfc005302ba7390392c6a","o":237580},{"u":"fiche_inspection.txt","h":"74eef56b47e0ae26d718427ee545e77a90221f14c7df2c283294099b0115239c","o":304668},{"u":"cles_mixtes.txt","h":"bcb812e19eec15ecf185728ec3ec8d2ffdb5a97c4a1f318d8b402055005274c3","o":1262880},{"u":"cles_rack.txt","h":"826bc881b2300c30cec6e591d83e4ef72602e52503e099fe9d81c84d73462e47","o":454744},{"u":"cloture_cage.txt","h":"dea9b2de87ae36696df4b0799d06c84f30858f17596f3a2904bbe308463c7103","o":326384},{"u":"coffre.txt","h":"62910035ba6e489cb4c24fc86ed981b8136d7ce3901f22be1fa0b1c520098ec4","o":362956},{"u":"coffre_jeu.txt","h":"e046a4219caec8870e3771c8a62f0c118fb65dd862cbb542e2e62473d081bb54","o":1563344},{"u":"coffre_pieces_hd.txt","h":"200b505b9a22d20e08cd370917d84304bffa86239e454000ec00df0a11c61445","o":2269272},{"u":"console.txt","h":"31cc1ba3815e05ae86fb1c15f941a44d28c34d9d478778a3930380aab7b11832","o":1522440},{"u":"console_dr1500.txt","h":"245542523451f2bb5692a1d8a377b6a6ba46600808536fb55102f1e38f7b6b33","o":1063184},{"u":"core_knocker.txt","h":"828ee25efce0d059d72c0d773f79a23a029e3eceb0cfe5b3511e5ec9424ea9b1","o":124408},{"u":"dead_man.txt","h":"564547a6585a476f04c7daa8730ace5237c51a629093549cfe56971e98356d35","o":747648},{"u":"etiquettes_cotes_v27.txt","h":"816c336230ada9eb1851b82abf219685026c3d8b9cb27ad1adc82fa0d5e32ca3","o":115815},{"u":"etui_avec_cle.txt","h":"c32f7d6a461a4121c43bc0892e046a68569b60b31c7d0d114a2fce8593d50f26","o":710136},{"u":"foreuse.txt","h":"1e5ace15a3c00cb65be152ebf981951d7b357f9e7a36cd114ae36868c4a3da82","o":3658744},{"u":"foreuse_dr1500.txt","h":"3942f2c8b4f0ca9365f10f245bedb5d73cb764ef96f56a3582420892c901939e","o":9426072},{"u":"foreuse_v22.txt","h":"676c6edac7f5d484d5ad9aad40bb1500b078a52092671e4ab6737545ad788da7","o":7342656},{"u":"galerie.txt","h":"81b2146cd9ff39e26104f9fe9d0c909d259e8d9e2db2769fb5ab1feec2a3661f","o":7525672},{"u":"groupe_dr1500.txt","h":"3c539b34480d0779004f47709ba1e489c6391fedfcdc28e6694830f7decdd9cb","o":2444488},{"u":"groupe_hydraulique.txt","h":"a6ed9e5b58312195044ec3e4eee929965d655c888a86b0a62896838425767fdf","o":2337004},{"u":"laser_outils_bosch.txt","h":"ecf7145e74fabb16662020ee430a3dfaed022ce591ef29e46db077022eae93cb","o":274864},{"u":"laser_outils_niveau48.txt","h":"a325bd4fb9d87b23f88afc2eccfb12696a39843b03b85c99e1840b1cfe4b99a4","o":993804},{"u":"materiel_outils.txt","h":"189bd92a71e11fab7f15c6857b53b201fe45aad705fcdc091ff4270f5e82a403","o":4252252},{"u":"ouverture_fond.txt","h":"290f95baefd1ec355726ac6750db4c16bfd83f77b11d4a0ad20f456a83d1a943","o":508516},{"u":"palette_boites.txt","h":"182fd4c5a3f53d87638a19e237a8c9d55c19a414b41898aed94670db4436ac81","o":152024},{"u":"pince_a_sertir.txt","h":"eeaa22d14b133d7841782bf6dbabfd3228e507f47f8ccfcfce599afef16ea8eb","o":352496},{"u":"pince_monseigneur.txt","h":"367eef746558dc6b129d0d8138b04cd786f6bec39093a9547827eb4db81643c9","o":44600},{"u":"plancher.txt","h":"533f9a5b94b46991b032a141617f5574e9e6c895c940f5af337178b9228d5603","o":1595868},{"u":"porte_1801020.txt","h":"d06a4b8f2b2e7cd92e5e53db1d7337df0f3b10d77618fed0cd10e90ca28ac3e4","o":711640},{"u":"poste_secours.txt","h":"e774c52ba7b0f1dcea66e22d706e0d95cbcf88e582a3c6687e60ea81ad8c0a5b","o":321512},{"u":"poubelle_dd.txt","h":"086cf2cff1d8d777b34638ec0f21ea0a59b276a32de77e232fc65fe8cc167b61","o":176108},{"u":"rack_core_box.txt","h":"204d9ccce8c2f56114ad89924d50aca1173a1cf0dec7bec3a13475c60f0195b3","o":345516},{"u":"rack_installation.txt","h":"e37a80df0c80b0af29d643fba6e7e022a8737e52e0014334e7227bf1e17a8419","o":3449900},{"u":"rack_outil.txt","h":"673e243be55352a19e7105581aa38d8d64b48c19afa7ea7138344af271ce088b","o":289568},{"u":"rack_tiges.txt","h":"6590f6db0d295b314b9ce1559d2ee07114419a18cb637678e85758f5e58acd8e","o":1136344},{"u":"roc_mega_couleur_1k.txt","h":"a7c2041cc88cc188dbfbc502b595104a4c80594c6e3e8f8655d9474a4fe23c23","o":332192},{"u":"roc_mega_couleur_2k.txt","h":"5281c46690e9faeaf55b99166e1cc04a82240f9a3f88760243b5f1ba1fb341f8","o":1380344},{"u":"roc_mega_normale_1k.txt","h":"f503dcb25ba1255d9000b7d15065f4f05fb18226c1014c71b7874ccf13e2e946","o":778160},{"u":"roc_mega_normale_2k.txt","h":"b38d0b3a46838b224d56d79a70b50e585c5d88f26c162a7cce82c61a544d4d5a","o":2539420},{"u":"roc_mega_ord_1k.txt","h":"634c9011b269a7add09fc355c7eebd9d4d0c8e5776bfbaac1530560acc3ec0e5","o":276500},{"u":"roc_mega_ord_2k.txt","h":"7165916b48a2ce10fb192987a6e2c009b003e42257268d349b39657fd6b359be","o":933024},{"u":"sol_boue_cro_1k.txt","h":"8384ae7cf7ef007953205fc7bb3e9013e96d6fb2b80ee0b2f747e3630d90240c","o":679576},{"u":"sol_boue_cro_2k.txt","h":"75c07a4751e0b245409261a78564ea74a7bfed1d2635d935a862f65688cdd77d","o":2594524},{"u":"sol_boue_nnr_1k.txt","h":"4bfa157f193dbe543bd165c16b022917796c5bf91732c848c28316c37d5c530c","o":964848},{"u":"sol_boue_nnr_2k.txt","h":"b323cca4db368f85a857f97ee46fd4d5e755e6b832bd2d1624e239a9b36d868f","o":2870496},{"u":"stm_articulee.txt","h":"80d690fed55fc567c57d40869c0ff8509c1fc1b8a4b63348337ea9dd521f2209","o":9644892},{"u":"support_pipewrench.txt","h":"402fb679c84fcc66c864c1d648febfbbf26bb6f93171ceaedc7d722430f231f5","o":620300},{"u":"t1_web.txt","h":"87d23fa2c4f000b385d81d21bb44e07e6dae1ec45ac1c07401ed348de3a4111a","o":7967832},{"u":"table_core.txt","h":"ea3b47a854275678188df90c07a45caaac174ded90e31227fa858faf83c5a2a6","o":241560},{"u":"tube_eau_pompe.txt","h":"49f098ef5f8fdff1f5470961e8b2a4382858f769131f8d3f0f3a2eefc945bb7d","o":2231320},{"u":"variante8_v8.txt","h":"f05a941cab7cff7d6d60c8128de164b754356a5bc8cb3ffe15be945a406958b8","o":216140},{"u":"trousse_deversement.txt","h":"8989ae39bb8f6e9098aa99862ab56fcd17db2c2318ae550c88fc20e8dd9e1ea1","o":842008},{"u":"arret_urgence_cable.txt","h":"6e77dd9702b6ba3a60c1b7d09700868ee5b45d27aa99da2a60f2c109c34ba279","o":235944},{"u":"pistolet_graisse.txt","h":"05f639920bb65c573a9eebb017653fbc3334ac17ecfe6739c45053c5033393da","o":466520},{"u":"niveau_degres.txt","h":"c20d8f3da1d25bea7862d07879420ed4a124acd13b4e046b9bf8a616d872fd19","o":1156120},{"u":"cle_a_tube.txt","h":"5d5f47d3b1649474398fcf5a75b650f6304c96b99b17dbeb044d1ba9e06adf2c","o":490912},{"u":"pince_tube.txt","h":"873bda6a41afd45373a602c923d4b65f71b2f0ac699eff75c63b2411378df8cf","o":993132},{"u":"boite_lunch.txt","h":"40849d22bb38dfec83efe6e48d06ecbcf87ee2617ccbf7e333476099e5c07401","o":168760},{"u":"blocs_bois.txt","h":"1e4ca938798fa0ebeaeedd5607eeacfd042567e6f63b1fd73497cd3265feebed","o":1430432},{"u":"ruban_cerclage.txt","h":"012b8ca0d3870f9a0b16ff8b9c6a9fc4724d5b1b01595527ef9a51bd99bff4b1","o":80152},{"u":"boulon_ancrage.txt","h":"9124bc711414047ce6f01b3946cc1a0c862029a64c397a3eb13919c9975f59d2","o":103564},{"u":"niveau_rack.txt","h":"7987504d5c537d35e6e34d51fa2e5339258b17c669a59449c5d5ca7d6d27f4fb","o":1494464},{"u":"carte_p02.txt","h":"d33cf2baf99b90ebe5c0cbc292cb7d65ac5d5dad95ea4ebde39fd2e9f2911936","o":314296},{"u":"rack_bois.txt","h":"a90cb3ae196f3650c6f6a29d4a6d83cb8d1e7a36e833ced75ac7ec4500624aaa","o":1293308},{"u":"graisse_filets.txt","h":"856b3ef8b2ac8d5a879fbe727aba5b7a32dd8d523b0869b90cf8d2f07912fea5","o":826448},{"u":"chaudieres_savon.txt","h":"a4b2634db084978f53ccd7cf2bfef43b64ce27fd12ae417fd7144348fff0072f","o":453152},{"u":"visseuse_chocs.txt","h":"6f8f1873389f9ebf0f41d98cd3d2df14eec61e2c2f56617a9776ab5730e967f4","o":633760},{"u":"carte_p01.txt","h":"33edb24144eaf614267fd4ff9d04b2333a88a5bb6c3fda3f0844a9eeef14a913","o":216896},{"u":"inspection_sse.txt","h":"8cc23cff3d41469ce0f538285306229bc85ad06972367d9e3450d0fcc0b3310b","o":200228},{"u":"inspection_sse_p01.txt","h":"c1491e16528e8bb91c08751869dfd893314a93a6265bea8c5b5df4f2e19cf4ed","o":137072},{"u":"inspection_sse_p02.txt","h":"cbd747350f00c356eafc0af76ec1740635c99887f5da5bd95c3e918411104420","o":95228},{"u":"buse_eau.txt","h":"2b956ec1a71dfa80cc335c7d6ab9c247cd26362a84f9372b349ac0094561fca4","o":679888},{"u":"video/affiche.jpg","h":"123990fcfffe7588889b858d08fc046b540d7f209f405784ce8328e65006dad8","o":102759},{"u":"vendor/three-0.128.0/build/three.min.js","h":"9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2","o":603445},{"u":"vendor/three-0.128.0/examples/js/loaders/GLTFLoader.js","h":"5c15967ba830918a9caea6338712c994c354bccd4edc4569bde411c3ec06a3e6","o":96550},{"u":"vendor/three-0.128.0/examples/js/utils/SkeletonUtils.js","h":"cc2e2e1a3183ab55169d185565f86f43f80c6dfafe73610d991e741ea990ac1a","o":11872},{"u":"vendor/three-0.128.0/examples/js/libs/meshopt_decoder.js","h":"849c1e7c10ee574b7948b5e14fa774f839dbcaf499b00b6d8dff93dce56f7957","o":21761},{"u":"vendor/three-0.128.0/examples/js/lines/LineSegmentsGeometry.js","h":"03f1c34a034a815c5e3ed687329a2e8a8e9c24f62118826a95a4c2681baa09a4","o":4918},{"u":"vendor/three-0.128.0/examples/js/lines/LineMaterial.js","h":"35756381d94f709f46ba92dbc913d29ea828a22549693e87d21f74d267610d1f","o":8521},{"u":"vendor/three-0.128.0/examples/js/lines/LineSegments2.js","h":"c8696c809befa521f17c7024e8875a0492d69bc85d9eb88ccfad4c672295fda8","o":7798},{"u":"vendor/three-0.128.0/LICENSE","h":"7dddf7c5b8fd10ee654db8857d75d104b5557889aa5a91fc4ca545ea7c07062f","o":1081},{"u":"vendor/barlow/OFL.txt","h":"186d750eb496a4c17a76385f82be6aea2ac1cf2de074a811d63786cf374ea73f","o":4377},{"u":"vendor/barlow/barlow-400.woff2","h":"b0a8ad37ac45f5fb22ced461576db72e44e295107aad7a9c8a7a4bad728fd03b","o":22196},{"u":"vendor/barlow/barlow-500.woff2","h":"cd759df8ef9efc98fee14307b4eb5ba27f08b1f8f2f3ad2872432e25c89907a8","o":22008},{"u":"vendor/barlow/barlow-600.woff2","h":"4b52ddd4836b592df0e4832b8286956883cdc651b015126bdd18f184b7f90cc3","o":22772},{"u":"vendor/barlow/barlow-condensed-600.woff2","h":"215a93c696f442034a46fbb382958f753fda60e30490683aeea6b235fcbb2b66","o":22308},{"u":"vendor/barlow/barlow-condensed-700.woff2","h":"3787a5a419171630e6890cfa47c4da067474d005cd0ff8dc11ec090fdc3ee2b8","o":22444}];          // fichiers du site : { u: chemin relatif, h: empreinte SHA-256, o: octets }
// Le nom du cache porte aussi l'empreinte de la page : le suffixe de VERSION ne la compte pas, et une page corrigée sous le même numéro de version
// gardait le même cache, donc l'ancienne page (déjà « présente ») pour toujours. Les autres fichiers sont repris de l'ancien cache.
const CACHE = PREFIXE + VERSION + "-" + LISTE.find((f) => f.u === "index.html").h.slice(0, 8);
const INDEX = "__index";

const adresse = (u) => new URL(u, self.registration.scope).href;
async function dit(m) { try { const cl = await self.clients.matchAll({ includeUncontrolled: true, type: "window" }); for (const c of cl) c.postMessage(m); } catch (e) {} }

async function empreinte(buf) { const d = await crypto.subtle.digest("SHA-256", buf); return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, "0")).join(""); }
// D'abord le cache HTTP du navigateur (ce que la page vient de charger n'est pas retéléchargé), sinon le réseau ; le contenu doit être exactement
// celui de cette version (taille et empreinte), sinon l'installation échoue et sera reprise à la prochaine ouverture.
// v255 : une coupure passagère ne fait plus échouer toute l'installation : le fichier est redemandé deux fois avant d'abandonner.
async function charge(url, f) {
  for (let n = 1; ; n++) { try { return await chargeUneFois(url, f); } catch (e) { if (n >= 3 || e.contenu) throw e; await new Promise((ok) => setTimeout(ok, 1500 * n)); } }
}
async function chargeUneFois(url, f) {
  for (const mode of ["default", "reload"]) {
    const r = await fetch(url, { cache: mode }); if (!r.ok) { if (mode === "reload") throw new Error(f.u + " : " + r.status); continue; }
    const buf = await r.arrayBuffer();
    if (buf.byteLength === f.o && (await empreinte(buf)) === f.h) return new Response(buf, { headers: { "Content-Type": r.headers.get("Content-Type") || "application/octet-stream", "Content-Length": String(buf.byteLength) } });
  }
  throw Object.assign(new Error(f.u + " : contenu inattendu"), { contenu: true });
}

// essai = { id, rate } : une installation (ou une réparation) = un essai ; après un échec, plus aucun message de progression de cet essai
async function installe(essai) {
  const cache = await caches.open(CACHE), anciens = [];
  for (const n of await caches.keys()) {
    if (!n.startsWith(PREFIXE) || n === CACHE) continue;
    try { const c = await caches.open(n), r = await c.match(adresse(INDEX)); anciens.push({ c, idx: r ? await r.json() : null }); } catch (e) {}
  }
  const total = LISTE.reduce((s, f) => s + f.o, 0); let fait = 0;
  const un = async (f) => {
    const url = adresse(f.u);
    if (!(await cache.match(url))) {
      let rep = null;
      for (const a of anciens) {
        if (a.idx) { if (a.idx[f.u] === f.h) rep = await a.c.match(url); }
        else { // v255 : version dont le téléchargement s'est arrêté en route (pas d'index) : ses fichiers servent aussi, empreinte revérifiée
          const q = await a.c.match(url), buf = q && await q.clone().arrayBuffer(); if (buf && buf.byteLength === f.o && (await empreinte(buf)) === f.h) rep = q; }
        if (rep) break; }
      await cache.put(url, rep || (await charge(url, f)));
    }
    fait += f.o; if (!essai.rate) dit({ pwa: "progres", version: VERSION, essai: essai.id, fait, total });
  };
  try { for (let i = 0; i < LISTE.length; i += 4) await Promise.all(LISTE.slice(i, i + 4).map(un)); }
  catch (e) { // appareil plein pendant une mise à jour : les fichiers repris de l'ancienne version (en double, jusqu'à tout le site) sont rendus ; elle reste entière et servie
    if (essai.maj && e && /quota/i.test(e.name + " " + e.message) && anciens.some((a) => a.idx)) await caches.delete(CACHE);
    throw e; }
  // la racine du site rend la même page que index.html
  const page = await cache.match(adresse("index.html")); if (page) await cache.put(adresse("./"), page.clone());
  const idx = {}; for (const f of LISTE) idx[f.u] = f.h;
  await cache.put(adresse(INDEX), new Response(JSON.stringify(idx), { headers: { "Content-Type": "application/json" } }));
  dit({ pwa: "pret", version: VERSION, total });
}

// vrai seulement si chaque fichier de la liste est réellement dans le cache (vérification, pas supposition)
async function etat() {
  const cache = await caches.open(CACHE); let fait = 0, manque = 0; const total = LISTE.reduce((s, f) => s + f.o, 0);
  for (const f of LISTE) { if (await cache.match(adresse(f.u))) fait += f.o; else manque++; }
  return { pwa: "etat", version: VERSION, complet: manque === 0, manque, fait, total, fichiers: LISTE.length };
}

let enCours = null;
function lance(maj) { if (enCours) return enCours; const essai = { maj: maj === true, id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8), rate: false };
  enCours = installe(essai).then(() => { enCours = null; }, (err) => { enCours = null; essai.rate = true; dit({ pwa: "echec", version: VERSION, essai: essai.id, raison: String(err && err.message || err) }); throw err; });
  return enCours; }

self.addEventListener("install", (e) => { e.waitUntil(lance(true)); });

// Ronde 4 : deux onglets ouverts, « Nouvelle version : recharger » touché dans l'un. L'autre montre encore l'ancienne page : son cache était effacé sous lui, et ses
// demandes suivantes recevaient les fichiers de la nouvelle version (ou rien, sans réseau, pour un fichier retiré). Il garde maintenant l'ancien cache, effacé quand
// plus aucune page ne s'en sert. ANCIENS = { id de la page : nom de son cache }, écrit dans le cache : le service worker est arrêté entre deux demandes.
const ANCIENS = "__anciens"; let gardees = null;
async function lisAnciens(nom) { const r = await (await caches.open(nom)).match(adresse(ANCIENS)); return r ? r.json() : null; }
async function ecritAnciens(m) { gardees = m; await (await caches.open(CACHE)).put(adresse(ANCIENS), new Response(JSON.stringify(m), { headers: { "Content-Type": "application/json" } })); }
async function menage() {
  const m = gardees || (gardees = (await lisAnciens(CACHE)) || {}); if (!Object.keys(m).length) return;
  const la = (await self.clients.matchAll({ type: "window" })).map((c) => c.id), r = {}; for (const id in m) if (la.includes(id)) r[id] = m[id];
  if (Object.keys(r).length === Object.keys(m).length) return;
  await ecritAnciens(r); for (const n of new Set(Object.values(m))) if (!Object.values(r).includes(n)) await caches.delete(n);
}

self.addEventListener("activate", (e) => { e.waitUntil((async () => {
  const noms = (await caches.keys()).filter((n) => n.startsWith(PREFIXE) && n !== CACHE), m = {}; let avant = null, dit = null;
  // la version d'avant : la dernière à avoir servi (elle porte ANCIENS), sinon la dernière complète ; les pages suivies à cet instant viennent d'elle, ou d'une plus ancienne encore
  for (const n of noms) { if (!(await (await caches.open(n)).match(adresse(INDEX)))) continue; const a = await lisAnciens(n); if (a || !dit) { avant = n; dit = a; } }
  if (avant) for (const c of await self.clients.matchAll({ type: "window" })) m[c.id] = dit && noms.includes(dit[c.id]) ? dit[c.id] : avant;
  await ecritAnciens(m); for (const n of noms) if (!Object.values(m).includes(n)) await caches.delete(n);
  await self.clients.claim();
})()); });

self.addEventListener("message", (e) => { const d = e.data || {};
  if (d.pwa === "etat?") e.waitUntil(menage().catch(() => {}).then(etat).then((r) => { if (e.source) e.source.postMessage(r); }));
  if (d.pwa === "repare") e.waitUntil(lance().catch(() => {}));   // v255 : version déjà active dont le cache a perdu des fichiers : elle ne se réinstalle pas toute seule
  if (d.pwa === "active") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const q = e.request; if (q.method !== "GET") return;
  const u = new URL(q.url), racine = new URL(self.registration.scope).pathname;
  if (u.origin !== self.location.origin || !u.pathname.startsWith(racine)) return;
  if (u.pathname.startsWith(racine + "video/") && u.pathname.endsWith(".mp4")) return;   // v206 : la vidéo de l'accueil n'est pas en cache (sa vignette l'est, v255), le lecteur la lit en continu (requêtes partielles)
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), page = q.mode === "navigate", sans = { ignoreVary: true, ignoreSearch: true };
    if (!gardees) gardees = (await lisAnciens(CACHE)) || {};
    const vieux = !page && gardees[e.clientId], r = vieux && await (await caches.open(vieux)).match(q.url, sans);   // page restée ouverte pendant la mise à jour
    return r || (await cache.match(page ? adresse("index.html") : q.url, sans)) || fetch(q);
  })());
});
