# Visite Plancher MRI

Visite 3D de la galerie et du plancher de foreuse, étape par étape (PRO-DD-ST-003).
Application web installable, qui fonctionne sans réseau une fois son contenu téléchargé.

Projet d'études, non commercial.

## Ce dépôt est fabriqué

Aucun fichier ne se modifie à la main : tout sort de la chaîne de construction de la visite (outils gardés hors de ce dépôt).

```sh
node fabrique_pwa.js <dossier de la page construite> <ce dossier>
```

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page de la visite, avec le bouton « Installer » et l'état « hors ligne » |
| `sw.js` | Service worker : met tout le site en cache, vérifie chaque fichier (SHA-256) |
| `manifest.webmanifest`, `icones/` | Ce qu'il faut pour installer l'application |
| `*.txt` | Modèles 3D et textures (GLB et JPEG en base 64) |
| `voix/` | Voix de la visite narrée : un fichier `bloc_<id>.mp3` par bloc du script de narration (55 blocs, version 25), lues en ligne, hors du cache hors ligne |
| `video/` | Vidéo de la procédure (`procedure_plancher.mp4`, H.264, 57 Mo, 9 min 54), lue en continu, hors du cache hors ligne, et sa vignette (dans le cache) |
| `vendor/three-0.128.0/` | three.js r128 : les 7 fichiers que la page charge, copie exacte du paquet npm `three@0.128.0` (mêmes chemins), et sa licence MIT |
| `vendor/barlow/` | Polices Barlow et Barlow Condensed : les 5 fichiers latins de Google Fonts (v13) et leur licence OFL |
| `version.json` | Version du site (numéro de la page et empreinte du contenu) |
| `.gitattributes` | Interdit à git de convertir les fins de ligne : les empreintes en dépendent |

## Hors ligne

À la première visite, le service worker télécharge tout le site (environ 111 Mo, sans la vidéo ni les voix) et l'application affiche
« hors ligne ✓ » à côté de sa version quand chaque fichier est vérifié dans le cache. Une nouvelle version
s'installe en arrière-plan ; l'application propose alors « Nouvelle version : recharger ».

three.js est servi par le dépôt (`vendor/`) et vérifié comme les autres fichiers : la page ne demande rien à un autre site.
Même chose pour les polices Barlow (`vendor/barlow/`).

## Vidéo de l'accueil

Depuis la version 206, l'accueil montre « Vidéo de la procédure » à la place du bouton « Visite narrée » (décision du 25 novembre : la vidéo remplace la visite narrée).
Un clic ouvre un lecteur plein écran (✕ ou Échap pour fermer). La vidéo n'est pas dans `LISTE` de `sw.js` : l'installation hors ligne garde la même taille,
et `sw.js` laisse passer `video/` au réseau. Sans réseau, le lecteur dit que la vidéo se regarde en ligne seulement. Module `inter_video_v206.js` dans `index.html`,
ajouté hors de la chaîne de construction, comme les modules précédents : à reporter dans la source avant la prochaine fabrication.

## Visite narrée (remplacée par la vidéo)

Sur l'accueil, le bouton « Visite narrée » construit le plancher puis enchaîne les 55 blocs du script : la caméra suit les plans de chaque
étape et les voix jouent (formateur et apprenti, environ 9 minutes). À la place des sous-titres, un fil en haut situe la partie en cours
(sept parties, d'« Avant de construire » à « À retenir »), une carte donne l'étape, et une carte annonce chaque partie avec ses étapes. L'adresse terminée par `#video` fait le même
parcours sans l'interface, pour enregistrer une vidéo : un bouton « Lancer la visite narrée » attend un clic, exigé par les navigateurs avant
de jouer du son. Depuis la ronde 4, elle demande du réseau : aucun bouton ne joue plus les voix, elles ne sont plus dans `LISTE` de `sw.js` (7 Mo de moins à
télécharger) ni dans l'app Android. Sans réseau, la boîte de départ le dit et offre de réessayer.

Les voix et leurs modules (`inter_voix_v157.js` et `inter_sequence_v157.js`, dans `index.html`) ont été ajoutés à la version 157 déjà déployée, hors de la chaîne de
construction : `index.html`, `sw.js` et `version.json` ont alors reçu une nouvelle empreinte (`157-63fd50dc`). À reporter dans la source de la visite
avant la prochaine fabrication, sinon les voix disparaîtront.

## Sol de la galerie

Le sol de la galerie est une boue piétinée scannée (« Brown Mud 03 », Poly Haven, CC0), teintée en gris comme le roc, posée par-dessus le sol
fabriqué, qui garde ses flaques, ses ornières et ses éboulis. Le relief du scan sert trois fois : parallaxe (empreintes de bottes en creux,
mode normal, à moins de 7 m), bord des flaques (l'eau remplit d'abord les creux) et dépôts de cuttings, la boue fine grise du forage, autour
des flaques et dans les creux humides (mouillée et sombre au bord de l'eau, sèche et pâle plus loin).

Quatre fichiers `sol_boue_*.txt` : clarté, rugosité et occlusion (`cro`), normales et relief (`nnr`), en 1K puis en 2K quand le relevé du roc
passe lui-même en 2K. Deux textures seulement : le nuanceur du sol en lisait déjà 15 et beaucoup d'appareils en acceptent 16 ; avec le scan
il en lit toujours 15. Si un fichier manque ou si le nuanceur ne compile pas, la page garde le sol fabriqué. Tout se règle et se coupe dans
`ROC` (`SOL_SCAN`, `CUTTINGS`, `FLAQUES_RELIEF`…), dans `index.html`.

Comme les voix, ce sol a été ajouté à la version 157 déjà déployée, hors de la chaîne de construction (`patch_sol_scan`, 2026-11-24) :
`index.html`, `sw.js` et `version.json` portent une nouvelle empreinte (`157-99f946da`). À reporter dans la source de la visite avant la
prochaine fabrication, sinon le sol scanné disparaîtra.

## Rack à boîtes à carottes et palette (version 164)

À l'entrée de la place de travail, contre la paroi de gauche, la pile de 3 × 8 rangée laisse la place au rack à boîtes à carottes du dépôt
pieces-3d (modèle `rack-core-box`, P01 : rack plein, 5 boîtes de large et 8 de haut) ; en face, contre la paroi de droite, 20 boîtes vides du
même modèle, sans couvercle, sur une palette de bois de 60 × 48 po. Les deux arrivent avec l'équipement (étape 18) et se déplacent comme les autres
pièces. L'escalier reste libre : le rack commence à 0,9 m de son pied et l'allée garde 1,8 m entre le rack et la palette. Pendant la démonstration
« Levage et transport », la pile revient à la place où le travailleur prend sa planche et le rack s'efface le temps de la démonstration.

Fichiers `rack_core_box.txt` et `palette_boites.txt` (GLB en base 64, mailles fusionnées par matière, coordonnées de texture du bois calculées
pièce par pièce), module `inter_rack_core_v164.js` et deux lignes de `PIECES` dans `index.html`. Comme les voix et le sol scanné, ils ont été
ajoutés à la page déjà construite, hors de la chaîne de construction : `index.html`, `sw.js` et `version.json` portent une nouvelle empreinte
(`164-e9e030c0`). À reporter dans la source de la visite avant la prochaine fabrication, sinon le rack et la palette disparaîtront.

Version 165 (demande de l'utilisateur : « le rack nuit accès marche » et « prend [les boîtes] qu'on utilise sur la table à core ») : le rack est
tourné le long de la paroi de gauche et avancé vers l'entrée (x 12,4 à 14,0 m, z 0,92 à 2,11 m) ; le pied des marches est dégagé sur 1,8 m.
Toutes les boîtes sont maintenant celles de la table à carottes (1,50 × 0,197 × 0,060 m, 3 rangées NQ) : la page copie les triangles de la
boîte pleine du milieu de la table (40 boîtes dans le rack, 5 par étage sur 8) et de la boîte vide du fond
(60 boîtes sur la palette, 5 de large sur 12 de haut, « fait x3 en hauteur ») ; toutes sont fermées par un couvercle (« les boîtes ne doivent pas être ouvertes »). Le rack du dépôt pieces-3d a été recalculé pour 5 de ces boîtes par étage (1,19 m de
large) ; `rack_core_box.txt` n'a plus que la plate-forme, les arceaux et les couvercles, `palette_boites.txt` la palette de 60 × 40 po et ses 60 couvercles. Version 166 : boîtes fermées (couvercles) et palette trois fois plus haute (12 boîtes de haut). Version 168 : rack bleu au complet, deux passages de fourche en travers des boîtes (modèle pieces-3d corrigé), tourné de 180°. Version 183 : tourné de 90° (« pour que les fourches puissent rentrer dans les trous sous le rack ») : passages de fourche le long de la galerie, ouverts vers l'entrée ; x 12,85 à 14,03 m, z 0,50 à 2,10 m. Empreinte `166-60c7b1b3`.

## Boyaux du poste de commande et power pack (version 167)

D'après les photos de l'arrière du poste de commande de la STM-1500 : sur les 9 traversées du panneau arrière (pression, retour et drain du
groupe, rotation A et B, quatre boyaux du traîneau), un raccord rapide (coupleur femelle six-pans, manchon moleté, nez du mâle), dont deux
avec une étiquette jaune ; ils sont enfants de la console et la suivent dans le mode Déplacer. Les boyaux posés au sol serpentent de 5,5 cm
de part et d'autre de leur tracé, en phase d'un boyau à l'autre : le faisceau ondule sans que les boyaux se croisent ; l'ondulation s'efface
aux bouts et près de la clôture. La DR1500-U n'a aucune connexion hydraulique sur sa console : pas de raccords, ses conduits ondulent comme
les autres.

Le power pack de la STM-1500 (`groupe_hydraulique.txt`, cotes du manuel : cadre 1,405 m) est réduit à 0,85 : cadre à 1,19 m, sous le dessus du
caisson de la console (48 po), oreilles de levage à 1,32 m, sous le haut du poste (1,50 m). Il garde son coin au bout du plancher, contre la
clôture ; les bouts des boyaux qui y arrivent suivent la réduction.

Module `inter_boyaux_console_v167.js` dans `index.html` (tout se coupe par `v167Conf().ACTIF`), deux appels dans la fabrication des conduits et
le chargement des équipements. Comme le rack, ajouté à la page déjà construite, hors de la chaîne de construction : `index.html`, `sw.js` et
`version.json` portent l'empreinte `167-60c7b1b3`. À reporter dans la source de la visite avant la prochaine fabrication, sinon les raccords,
l'ondulation et la réduction du power pack disparaîtront.

## Affiches sur la porte grillagée (version 169)

D'après les photos de François, deux affiches de Machines Roger International sont fixées au grillage du battant de la porte de la cage
(`porte_1801020.txt`), au milieu de sa largeur, du côté de l'entrée quand la porte est fermée :

- « Production sécuritaire » : panneau blanc usé à bordure rouge (46 × 31 cm), dans le bas du battant (centre à 0,45 m du plancher,
  version 171 ; à 1,50 m en version 169). La photo est redressée en
  perspective ; le bord tordu et le grillage visible derrière deviennent transparents (masque).
- Au-dessus, l'avis « IMPORTANT » (feuille lettre, 21,6 × 29,9 cm, centre à 1,83 m) : interdiction d'utiliser la foreuse si les dispositifs
  d'interverrouillage sont défectueux, inactifs ou mis hors service ; approche à moins de 1,5 m seulement en mode « handling ».

Les deux images (JPEG en base 64) sont dans `index.html`, module `AFFICHE_V169` (coupé par `AFFICHE_V169.ACTIF = false`), appelé dans
`rhabilleCage` quand le battant est en place. Les affiches suivent le battant, ne reçoivent pas d'ombre (à 6 mm du grillage, ses fils y
dessinaient une grille d'ombre) et ne bloquent ni les rayons ni le passage. Ajouté à la page déjà construite, hors de la chaîne de
construction : empreinte `169-a00cbb9c`. À reporter dans la source de la visite avant la prochaine fabrication.

## Bac de rétention et chaudières d'huile (version 170)

Demande de l'utilisateur (2026-11-25) : « ajoute aussi bac de rétention avec max 5 chaudière huile 5 gallons ». Modèle `chaudieres-5-gal`, P02,
du dépôt pieces-3d : le mini bac de rétention 100 L (modèle `bac-retention-100l`, 990 × 645 mm, caillebotis, affiche « MAX 100 LITRES ») et
5 chaudières d'huile hydraulique de 5 gallons, fermées (5 × 18,9 L = 94,6 L, sous les 100 L du bac ; d'où le maximum de 5), 3 au fond et 2 devant.
Sur le sol de la galerie, contre la paroi de droite, entre le tube à l'eau et la palette de boîtes vides (x 11,16 à 11,80 m, z −2,42 à −1,44 m),
à environ 2 m du power pack ; les étiquettes regardent le plancher. L'allée et le pied de l'escalier restent libres. Il arrive avec l'équipement
(étape 18) et se déplace comme les autres pièces.

Fichier `bac_huile.txt` (GLB en base 64 exporté dans un navigateur pour garder les étiquettes dessinées, mailles fusionnées par matière,
facettes allégées de moitié) et une ligne de `PIECES` dans `index.html`. Comme le rack à boîtes, ajouté à la page déjà construite, hors de la
chaîne de construction : empreinte `170-d324417e`. À reporter dans la source de la visite avant la prochaine fabrication.

## Prise 600 V du power pack (version 172)

Demande de l'utilisateur (2026-11-25) : « j'ai ajouté connecteur prise 600 V dans le dépôt pièces 3D, ajoute-le au 3D place de travail, qu'il se
connecte au power pack en descendant d'en haut du bac en longeant paroi ». Modèle `coupleur-quik-loc`, P01, du dépôt pieces-3d : coupleur
Quik-Loc 600 V de Crouse-Hinds, 4/0 AWG 325 A (fiche femelle en haut, fiche mâle en bas, support en inox fabriqué à la mine), exporté tel quel
(`scripts/export-glb.mjs`) dans `coupleur_600v.txt`. Il pend à la verticale contre le grillage de la paroi de droite, au-dessus du bac (tube à
l'eau, x 10,45 m, bague à 1,85 m), tiges à crochet côté paroi. Le câble portatif 3 × 4/0 (Ø 57 mm) arrive de la galerie d'accès le long du haut
de la paroi de droite (3,3 m, attaché au grillage tous les 1,5 m), descend la paroi jusqu'à la fiche femelle ; de la fiche mâle, il descend
encore, longe la paroi jusqu'au bout du power pack côté bac, longe ce bout et entre dans l'armoire électrique par la face du bout
(presse-étoupe). La paroi est relevée par rayons : le câble la suit à 5 cm. Visible avec l'équipement (étape 18) ; le bout qui entre au groupe
est refait si on déplace le groupe.

Version 174 (utilisateur : « le câble 600 V est jaune », puis « n'est pas à l'échelle, trop gros ») : gaine jaune ; coupleur réduit à 0,65
(`K.ECHELLE`), soit la taille #2 AWG 160 A du même catalogue (Ø 106 × 362 mm par fiche au lieu de Ø 163 × 557 mm), et câble de Ø 37 mm
(3 × #2 AWG) au lieu de 57 mm.

Module `inter_cable_600v_v172.js` dans `index.html` (tout se coupe par `K.ACTIF`), ajouté à la page déjà construite, hors de la chaîne de
construction : empreinte `172-eff0cc19`. À reporter dans la source de la visite avant la prochaine fabrication.

## Carte de travail sur le power pack (version 175)

Demande de l'utilisateur (2026-11-25) : « ajoute la carte de travail sur le power pack derrière le siège du foreur fait dans le dépôt pièces 3D ».
Modèle `carte-forage-dd`, P01, du dépôt pieces-3d : formulaire MA4657078 « Forage au diamant sous-terre » de Machines Roger International,
feuille lettre pliée en deux (carte fermée de 5 1/2 × 8 1/2 po). Comme sur la photo du poste, la carte est rangée dans une pochette de
plastique transparent (6 1/4 × 9 1/2 po) fixée sur la face du power pack tournée vers la chaise de l'opérateur, en haut (centre à 0,86 m du
plancher), près du montant côté paroi ; la couverture se lit depuis le siège. La face est relevée par rayons (pochette à 4 mm de la tôle) et
la pochette est un enfant du groupe : elle le suit dans le mode Déplacer. Couverture (moitié droite de la page 1 du PDF) dans
`carte_travail.txt` (JPEG 1024 × 1582 en base 64) ; le dos est contre la tôle, donc absent.

Module `inter_carte_travail_v175.js` dans `index.html` (tout se coupe par `K.ACTIF`), ajouté à la page déjà construite, hors de la chaîne de
construction : empreinte `175-f7697287`. À reporter dans la source de la visite avant la prochaine fabrication.

## Dix modèles de pieces-3d ajoutés (version 185)

Demande de l'utilisateur (2026-11-26), devant la liste des modèles du dépôt pieces-3d absents de la place de travail : « ajoute 1, 2, 3, 6, 7, 8,
10, 11, 12, 13 ». Chaque objet est exporté de pieces-3d tel quel (P01, facettes à 0,5, mailles fusionnées par matière, GLB en base 64) :

| Objet (modèle pieces-3d) | Fichier | Place |
| --- | --- | --- |
| Trousse de déversement Zenith, baril de 30 gal (`trousse-deversement-zenith`) | `trousse_deversement.txt` | Sol de la galerie, paroi de droite, entre la palette de boîtes vides et la barricade, à 2 m du bac d'huile |
| Arrêt d'urgence à câble de la STM-1500 (`stm-1500`, P023 et P025) | `arret_urgence_cable.txt` | Flanc −Z du mât, sur la foreuse fixe (pose de rig.js à −30°) et sur l'os `Mat` de la STM articulée (écran Angle de forage) |
| Pistolet à graisse Lincoln 1142 (`pistolet-graisse-1142`) | `pistolet_graisse.txt` | Sur le dessus du coffre |
| Niveau à degrés Tajima (`niveau-a-degres`, `outil()` et `niveler()`) | `niveau_degres.txt` | Aimanté au poteau du rack à tiges côté allée ; la fiole est de niveau, l'aiguille lit l'angle du poteau (75,7°) |
| Clé à tube au carbure N (`cle-a-tube`), pince pour tube intérieur (`pince-tube-interieur`), blocs de bois (`blocs-de-bois`), ruban de cerclage Uline S-5736 (`ruban-cerclage-s5736`) | `cle_a_tube.txt`, `pince_tube.txt`, `blocs_bois.txt`, `ruban_cerclage.txt` | Tablette du bas de la table à carottes |
| Boîte à lunch de mineur (`boite-lunch-mineur`), boulon d'ancrage TIME 83-52 de 5 pi (`boulon-ancrage-time`) | `boite_lunch.txt`, `boulon_ancrage.txt` | Sol de la galerie, paroi de gauche, avant le rack à boîtes à carottes |

La trousse, le boulon et la boîte à lunch se déplacent comme les autres pièces ; les objets posés sur le coffre, la table et le rack sont leurs enfants
et les suivent. Visibles avec l'équipement (étape 18). Module `inter_pieces_v185.js` dans `index.html` (tout se coupe par `K.ACTIF`), et deux lignes
dans `inter_angle_stm_v147.js` (`K.matMonde`, appel de `surArticulee`). Ajouté à la page déjà construite, hors de la chaîne de construction :
empreinte `185-5a8dd56c`. À reporter dans la source de la visite avant la prochaine fabrication.

Version 186 (remarques de l'utilisateur sur les captures) : le niveau à degrés n'est plus collé au rack, il est debout sur le coffre à côté du
pistolet (« ajoute au coffre pas sur le rack ») ; la clé à tube au carbure pend à un clou planté dans la tôle de face de la table à carottes, au bout
côté galerie, et la pince pour tube intérieur est sur le plancher près de la foreuse, côté console (« c'est la clé à tube avec carbide qui est sur le
clou de la table à core, l'autre pince va près foreuse »). Installation du rack, étape 5 « Vérifier l'angle » (« inclure l'animation de cette angle à
la séquence de construction de ce rack ») : le niveau Tajima (`niveau_rack.txt`, pièces mobiles séparées, mise à niveau calculée par `niveler()` de
pieces-3d) glisse contre la face intérieure du poteau du fond, puis le tambour tourne jusqu'à ce que la bulle soit au centre ; l'aiguille lit 78°,
l'angle de la séquence, dans la zone verte de 75° à 80°. Il remplace le niveau numérique de l'ancien export à cette étape. Empreinte `186-a2cae99f`.

## Revue après la version 258 (22 décembre 2026)

Corrections faites dans la page déjà construite, hors de la chaîne de construction. À reporter dans la source de la visite avant la prochaine
fabrication, sinon elles disparaîtront (`git log` donne le scénario de chacune) :

- `vendor/` : three.js et les polices viennent du dépôt (balises de `patch_accueil_v123.js`, styles du début de la page, liste de `sw.js`) ;
- `inter_garde_partie.js`, nouveau, dernier `<script>` : carte, fiche, formulaire SSE, ronde et bilan reviennent après un rechargement
  (`sessionStorage`, une partie par foreuse, 4 h au plus ; `K.ACTIF = false` : rien n'est gardé) ;
- `inter_pointage_v216.js` : le bilan compte les erreurs manquées au jeu et nomme ce qui reste à faire ;
- `inter_inspection_sse_v252.js` : question à l'envers (`inv`), éléments absents de la place (`abs`), pourquoi et quoi faire (`pq`, `faire`),
  liste sur tablette, clavier, double appui ;
- `inter_ronde_entretien_v218.js`, `inter_fiche_inspection_v199.js` : question à chaque item rouge ; ronde et fiche qui se terminent avec la DR1500-U ;
- `inter_graissage_v189.js`, `inter_carte_remplir_v193.js`, `inter_pochettes_dessus_v220.js`, `inter_ouverture_v19.js`, `inter_angle_stm_v147.js`,
  `inter_rack_installation.js`, `inter_video_v206.js`, `patch_accueil_v123.js`, `patch_prise_en_main_v176.js`, `patch_socle_v46.js` et le module
  hors ligne : textes et petites corrections.

Ajouts de la ronde 5, graissage, ronde et bilan (26 décembre 2026) :

- `inter_graissage_v189.js` (`K.MSG`, `enMarche`, `K.MSG_MARCHE`, `K.MSG_DEPART`) : on graisse groupe arrêté (avant démarrage : fiche MA4657056,
  item 16), porte de cage ouverte. Groupe en marche, le pistolet ne se branche pas et dit pourquoi ; si le groupe démarre pendant qu'on pompe, il se
  débranche (`K.debrancher(silence, coupe)`) sans la faute « trop peu ». Aucun cadenassage demandé : règle de François ;
- `inter_groupe.js` : le bouton rouge porte `zone.arret` : il répond même pistolet en main, quand tout le reste est coupé (`coupee`) ;
- `inter_ronde_entretien_v218.js` (`K.vu`, `coche16`), `inter_fiche_inspection_v199.js`, `inter_pointage_v216.js` : la ronde fermée avec son × garde ses
  arrêts au bilan et ses marques « vu en ronde » sur la fiche ; l'item 16 se coche aussi liste fermée. Un écran qui lit la ronde regarde `R.vus` ou
  `R.fait(id)`, jamais `R.actif`, qui dit seulement si la liste est ouverte ;
- `inter_pointage_v216.js` (`K.reste`) : 18 étapes partout ; `K.vues` note aussi l'étape 0 « Avant de commencer », qui ne compte pas, et l'étape 18,
  affichée par la place prête, qui compte une fois la 17 vue ;
- `tests/papiers.test.cjs` : `pistolet()` monte le vrai pistolet, les vrais boutons du groupe et le vrai bilan, image par image.

Ajouts de la ronde 4, contenu et règles (même jour) :

- `patch_cage.js` (`CAGE_PANNEAU`, `separePanneau`) : le panneau à côté de la porte est une maille à part (`Cloture_panneau`), la seule que l'erreur
  « clôture » du jeu enlève ; dans la zone `cloture`, ses soudures et ses ombres partent et reviennent avec lui ;
- `inter_ruban_v151.js` (`K.FEUX`, `K.VIF`) : les deux feux de la barricade battent ; `inter_cable_600v_v172.js` : le câble 600 V ne touche plus au
  garde-corps ; zone `cloture` (`stylo`) : les cartons d'inspection de l'extincteur sont remplis jusqu'à la dernière rangée ;
- `inter_carte_remplir_v193.js` (`abs`, `ABSENT`, `vides`), `inter_fiche_inspection_v199.js` (`K.ICI`), `inter_inspection_sse_v252.js` (`abs` sur u4) :
  refuge, plans de forage et deuxième extincteur ne sont pas montrés ici ; la page le dit et n'exige plus de réponse inventée ;
- `inter_ronde_entretien_v218.js` (`K.VOIR`) : où regarder pour 5, 8, 9 et 10, avec la source de chaque phrase ; 21 et 22 attendent une source ;
- `inter_pointage_v216.js` (`K.reste`) : « Tes tâches » dans l'ordre de travail, même nombre d'arrêts que la ronde et le bilan ;
- `inter_video_v206.js` (`REGLES`) : à 7 min 02, « Mesurer la lisse : 1 à 1,2 m », quand la voix dit encore « sans mesurer » ;
- étape 17 (`ETAPES`, `FICHES` de `inter_textes_nav_v19.js`, `PLANS`) : écart de 12 po ou moins avec le mur, grillage de 24 po de haut fixé au bas du mur
  (procédure, p. 16, point 17). La page disait « rien à ajouter ». Le grillage 3D reste retiré : la fiche dit qu'il n'est pas montré ;
- à 7 min 20, la voix et la légende jaune de la vidéo disent encore « on laisse comme ça » (bloc de voix 45) : la règle s'écrit par-dessus (`REGLES`, 4e case :
  légende juste, posée sur l'ancienne). La visite narrée écrit les mêmes phrases sur la carte des blocs 4, 43 et 45 (`__video203.VOIX`). Un nouvel
  enregistrement de ces trois blocs les rendrait inutiles ;
- `sw.js` (`LISTE`), `inter_voix_v157.js` (`charge`, `invite`) : les 55 voix sortent du téléchargement hors ligne ; `#video` les lit en ligne ou le dit ;
- acier neuf et un peu sale, jamais rouillé (choix de François) : zones `tiges`, `outils`, `table`, `groupe`, `foreuse_tete`, `secondaire`, `cloture`,
  `contenants` et `services` : chaque brun rouille devient un gris acier ; `inter_cle.js` (`acierPropre`) refait l'image des clés à tuyau (le brun devient gris,
  la peinture rouge reste) ; `acierTige` donne aux tiges du rack leur gris dès le chargement. `tests/papiers.test.cjs` refuse toute teinte de rouille dans
  ces nuanceurs. Orange gardé où c'est de la peinture : cloche de la pompe à eau, raccords des conduites, coins de la tablette. Le soutènement de la
  galerie (grillage, plaques) n'est pas touché ;
- `inter_inspection_sse_v252.js` : l'item « gardes-corps » (e4) donne la règle du grillage de 24 po et dit qu'il n'est pas montré ici ; avec la DR1500-U,
  l'arrêt d'urgence à câble (q3) n'est pas dans la scène : `abs`, « Non » n'y est plus une fausse alerte.

Ajouts de la ronde 3, textes, formulaires et bilan (même jour) :

- `inter_affiche_porte.js`, nouveau : l'affiche rouge de la porte de la cage s'ouvre en grand, avec ses deux règles en mots simples ;
  6e point de « À retenir » (`inter_textes_nav_v19.js`) ;
- `inter_fiche_inspection_v199.js` : item rouge à X : `K.appelle` et le bouton « Superviseur appelé » (`.f-avise`), puis la fiche se signe avec son X ;
  `SANS` et `SANS_DR`, items pas vérifiables dans la place, plus exigés ; `MOTS`, les mots de métier de la fiche ;
- `inter_ronde_entretien_v218.js` (`appel`) : le même appel au superviseur pendant la ronde ;
- `inter_carte_remplir_v193.js` : `LISTES`, types de risques et moyens de contrôle recopiés du dos de la carte MA4657078 ; `bon` refuse « x » ;
  `ficheFaite`, la question 16 n'accepte « Oui » que si la fiche est faite ; la 10e case ombrée est demandée aussi ;
- `inter_inspection_sse_v252.js` : règles de l'affiche et de l'extincteur ; `abs` sur e2, e5, p5, u6, u8, q8 ; erreurs manquées et fausses alertes
  gardées pour le bilan (`dernier.manquees`, `dernier.fausses`) ;
- `inter_pointage_v216.js` : `arrets` (mêmes arrêts comptés partout), `alertes` (erreurs manquées et fausses alertes, sans points), `K.taches`
  (« Tes tâches », aussi au Menu ☰) ; `inter_garde_partie.js` garde l'heure de l'appel (`FICHE.push("avise")`) et la situation fictive ;
- `inter_angle_stm_v147.js` (`estDR`) : avec la DR1500-U, ni curseur d'angle ni bouton qui ne mène à rien ;
- `inter_materiel_v19.js`, écrans et textes des étapes : phrases de 20 mots au plus, mots de métier expliqués sur place ; première page : `.acc-but` ;
- `inter_video_v206.js` (`REGLES`) : la correction de la place du bois paraît dès 0 min 20, où la voix commence à le dire.

Ajouts de la ronde 2 (même jour) :

- `inter_pratique.js`, nouveau, dans son propre `<script>` juste avant `inter_garde_partie.js` : avant 10 étapes clés, « Suivante » demande la
  prochaine action parmi trois. Les choix, l'ordre, la règle et la page viennent des écrans déjà affichés (`K.QUESTIONS`). Le bilan donne le compte,
  sans points (`K.ACTIF = false` : comme avant) ;
- `inter_video_v206.js` : le texte des règles est écrit par la page (`.vid-regle`), les sous-titres du lecteur servent seulement en plein écran ; de
  0 min 27 à 0 min 33 il corrige la place du bois, que la voix dit encore à l'ancienne ;
- `inter_ronde_entretien_v218.js` : `K.VOIR`, quoi regarder pour chaque item qui a une source ;
- liste du coffre et panneau de l'angle (`placeQuai`, `place`) : plus rien dessous ;
- `inter_garde_partie.js` et `android/…/MainActivity.java` : moteur d'affichage tué faute de mémoire (`onRenderProcessGone`), l'app le dit, ouvre une
  page neuve et rend la partie, gardée en mémoire par `VisitePartie` (le `sessionStorage` disparaît avec la page).

Ajouts de la ronde 3, écran et reprise (même jour) :

- dernier `<style>` de la page : téléphone couché (la fiche de l'étape reste sous les boutons du haut, ronde, SSE), place prête (les sept boutons
  sur une rangée dès 641 px), textes d'au moins 12 px, cibles d'au moins 44 px au doigt ; style de `patch_accueil_v123.js` : les deux cartes gardent leur hauteur au téléphone couché ;
- `inter_plans_etapes_v156.js` (`poseCle`) : la bulle jaune à côté de la fiche (couché) ou sous « Vue guidée » (debout) ; module du téléphone (`range`) : marge comptée une seule fois ;
- `#inv-bois` : textes de 13 px, bande à deux piles au téléphone couché ;
- `inter_carte_remplir_v193.js` (`suite`), `inter_fiche_inspection_v199.js` (`ROUGE`), `inter_graissage_v189.js` (DR1500-U) : la vraie raison d'un refus ;
- `inter_garde_partie.js`, `patch_accueil_v123.js` (`ACC.lieu`, `ACC.vers`), `inter_graissage_v189.js` (`K.faits`, `K.remet`) : la construction se reprend
  à l'étape où la personne était, les points graissés sont gardés ; `inter_pointage_v216.js` : « Nouvelle partie » en deux touchers, nom effacé ;
- `sw.js` et le module hors ligne : mise à jour sur un appareil plein, copies en double rendues, et la page le dit.

Ajouts de la ronde 4, écran et reprise (même jour) :

- `inter_garde_partie.js` (`phrases`, `annonce`) et `inter_pointage_v216.js` (`K.avis`) : dans la place prête, « Tes tâches » dit elle-même que la
  partie est reprise, que le groupe est arrêté et comment tout effacer ; la liste donne son compte, des numéros, et « La liste continue plus bas »
  (`suite`) ; deux colonnes au téléphone couché ;
- `inter_carte_remplir_v193.js` (`petit`, `serre`, `K.vueChoisie`) : la liste d'office au téléphone, debout ou couché ; la vue suit l'écran qu'on tourne ;
- liste du coffre (`placeQuai`, `laisse`) et dernier `<style>` : les messages du jeu se posent au-dessus ou à côté d'elle ;
- `inter_angle_stm_v147.js` (`suitLEcran`), `inter_plans_etapes_v156.js` (`poseCle`) et dernier `<style>` : au petit téléphone couché (640 × 360,
  667 × 375), le réglage de l'angle à gauche et la fiche à droite ; le panneau se replace dès qu'on tourne l'écran ;
- première page (balises, `patch_accueil_v123.js`, `inter_video_v206.js`, `inter_pointage_v216.js`, `inter_garde_partie.js`, module hors ligne) : vidéo,
  construire, place prête, dans cet ordre et numérotées ; les deux cartes côte à côte au téléphone couché, dès 561 px ; « Reprendre la construction » au-dessus des cartes ; plaques hors ligne sous la rangée de la vidéo ;
- zone `objets_photo` : les clés du râtelier attendent leur image de rugosité ; `inter_pointage_v216.js` : « Étapes vues » relevé toutes les 0,3 s, plus aux 30 images ;
- `sw.js` (`ANCIENS`, `menage`) et module hors ligne (`PWA.depassee`) : un onglet resté ouvert pendant une mise à jour garde ses fichiers ;
- `inter_retour.js` (juste avant `inter_garde_partie.js`) et tout premier script de la page : le bouton Retour du téléphone ferme d'abord la dernière chose
  ouverte, une par geste ; rien d'ouvert, il quitte la page et la partie est gardée. **Une nouvelle fenêtre = une ligne dans `CHOSES`** (nom, est-elle
  ouverte, comment la fermer). `window.__retour.pile` dit ce qui est ouvert. Jamais de `location.hash = ` : chaque changement ajoute une entrée, donc un
  Retour pour rien. À essayer au vrai bouton (téléphone, ou bouton Retour de Chrome) : `page.goBack()` de Playwright ne saute pas les entrées ajoutées
  sans geste, Chrome oui. `inter_ronde_entretien_v218.js` (`K.question`, `K.passe`) : Retour pendant la question, l'endroit reste à voir ;
- `tests/essai-visite.cjs` : attend des états de la page (plaque, message, tours de boucle), plus des durées.

Ajouts de la ronde 5, écran et reprise (26 décembre 2026) :

- `inter_retour.js` (`carte-voir`, `sse-voir`, `finsit`, `cherche`) et `inter_inspection_sse_v252.js` (`G.revient`) : un formulaire fermé pour aller voir
  (repère de la carte, « Voir dans la place de travail », situation fictive) reste ouvert dessous. Retour y ramène, réponses et exercice intacts. Pendant une
  situation fictive, un Retour qui suit un Retour demande d'abord, puis la termine ; la page ne se quitte jamais d'un coup. Fenêtre fermée juste avant
  « Nouvelle version : recharger » (`depart`) : l'entrée en trop attend, sinon le recul annulait le rechargement sur un réseau lent ;
- nom de la personne (`inter_garde_partie.js`, `ouvre` de la carte et de la fiche) : il suit la partie (onglet, 4 heures), plus l'appareil. Un papier au
  nom vide prend celui de l'autre ; l'autre foreuse aussi, dans le même onglet ;
- dernier `<style>` : en vue à vol d'oiseau, les boutons de l'outil en main ne couvrent plus « Monter » et « Descendre » ;
- `inter_clavier_formulaires_v255.js` (`tour`, `echapRonde`) et `inter_ronde_entretien_v218.js` (`foyer`) : au clavier, Tab fait le tour de « Tes tâches » et
  du bilan ; la question rouge de la ronde prend le foyer (« Conforme »), Échap la ferme sans réponse, comme Retour ;
- jeu « Trouve les erreurs », téléphone couché (dernier `<style>`, `jMesure`, `bordUtile`, `basUtile`) : le panneau de la question se range à droite et le
  milieu de la vue reste libre. La flèche et son étiquette restent entières, à gauche du panneau et au-dessus du message. Glisser de côté sur le panneau
  tourne la vue, comme sur le reste de la moitié droite. Debout et sur tablette, le panneau ne change pas de place.

## Réalisme et détails (version 261, 22 décembre 2026)

Un bloc de 33 modules ajouté juste avant `patch_version.js`, hors de la chaîne de construction : de la ligne `inter_realisme_v261.js` jusqu'à
`patch_version.js`. À reporter tel quel dans la source avant la prochaine fabrication, sinon il disparaîtra.

- `inter_realisme_v261.js` est le socle (`window.__real`) : matières communes, usure, pose des détails selon la distance, budget par image. Chaque
  zone s'inscrit par `REAL.zone("nom", …)` : `eclairage`, `personnages`, `boyaux`, `carottes`, `cloture`, `coffre`, `console`, `contenants`,
  `dr1500`, `eau`, `escalier`, `foreuse_mat`, `foreuse_tete`, `grillage`, `groupe`, `lampes`, `lunch`, `mains_outils`, `objets_photo`, `outils`,
  `papiers`, `pile_bois`, `plancher`, `pompe`, `roc`, `secondaire`, `services`, `siege`, `sol`, `table`, `tiges`, et `perf` en dernier.
- Règles suivies : d'après les photos et les manuels ; équipement en service, sale et usé, jamais rouillé ni défectueux (le jeu enseigne
  l'inspection : un détail ne doit pas passer pour une anomalie) ; aucune poussière, aucun voile dans l'air ; boyaux hydrauliques noirs.
- `perf` dessine la même image avec moins de travail (tri par nuanceur, pièces regroupées, ombres des objets immobiles gardées).
  `__perf.actif = false` revient au dessin d'origine ; `__perf.erreurs` doit rester vide.
- Diagnostic dans la console : `__real.bilan()` (temps et attentes par zone), `__real.erreurs`.

Retouches faites en même temps dans des modules existants, à reporter aussi (chercher « v261 » dans la page) :

- `matières` (listes de familles, `MT.balaye`), `patch_fluidite_v52.js` (`RETOUCHES_FOND` : le nuanceur d'une matière retouchée se prépare en
  arrière-plan pendant que l'ancien reste affiché ; `sceneJumelle` : les ombres de contact ne changent plus le compte de lampes) ;
- collisions (les détails `userData.real` n'en font pas partie), surbrillance de Déplacer et du pistolet (jamais sur une matière partagée) ;
- rack à tiges (une tige est un morceau d'un seul tenant), pattes de la tour (acier terni), prises de la console et du groupe DR1500-U ;
- messages du jeu (`I.message`) : affichés tout de suite. La bulle n'était relue que toutes les 8 images ; sur un appareil lent, un message de
  4,5 secondes passait sans être vu.

## Vérifier

```sh
node verifie_depot.js <ce dossier>
node essai_pwa.js <ce dossier> <dossier des images> pc
```

Essai automatique du jeu (Playwright, ordi 1280×800 et iPhone 13, environ 5 min par profil sous SwiftShader) :

```sh
node tests/essai-visite.cjs                    # essai complet
node tests/essai-visite.cjs --maj-references   # après un changement voulu de l'image
```

Il ouvre l'accueil puis le jeu (Visite libre > STM-1500), dessin arrêté le temps que tout se charge et que les détails de réalisme soient
posés, et échoue si : une erreur JavaScript ou un fichier manque, une zone de détails n'est pas posée ou signale une erreur,
le canevas 3D est noir ou d'une seule couleur, un bouton visible est coupé par le bord de l'écran ou caché par un
autre élément, si les formulaires ou le jeu « Trouve les erreurs », remplis et joués jusqu'au bilan (environ 15 s), ne répondent pas comme
prévu, ou si l'image s'écarte de sa référence (`tests/references/`, caméra figée au point de départ, hasard à
graine fixe). Il note aussi le budget de rendu (appels de dessin, triangles, textures) et alerte au-delà de +25 %.
Captures, différences en rouge et `rapport.json` dans `tests/resultats/` (non versionné). Idées reprises de
[threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (MIT).

Images de la première page (place prête, construction, les deux foreuses), refaites depuis la scène du moment, dans `index.html`. À relancer quand la
scène ou les matières des machines changent, l'une après l'autre (vrai rendu, environ 3 min et 3 Go de mémoire chacune), puis regarder les quatre
images dans `tests/resultats/` et lancer `essai-visite.cjs --maj-references` (la première page fait partie des images de référence) :

```sh
node tests/images-accueil.cjs stm    # place prête, construction et STM-1500
node tests/images-accueil.cjs dr     # DR1500-U
```

Sans navigateur, en quelques secondes : `node --test tests/sw-meme-version.test.cjs tests/hors-ligne.test.cjs
tests/papiers.test.cjs tests/pratique.test.cjs tests/garde-partie.test.cjs` (cache, fichiers servis, fiche et ronde des deux foreuses, questions
« prochaine action », partie gardée au rechargement et dans l'app Android) et `node tests/empreintes.mjs`.

## Crédits et licences

Ils sont dans l'application, sous le mot « Crédits » en bas de l'écran. Les modèles, textures et mouvements
de tiers ne sont fournis que pour faire fonctionner cette visite : ne pas les réutiliser ailleurs.
