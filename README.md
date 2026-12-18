# El Delil — Studio Tableau

Studio de cours et de corrections de mathématiques pour l'enregistrement vidéo : le texte et les formules s'écrivent en direct au tableau, avec pauses configurables, annotations au stylet, tableaux de variations et courbes animés, et outils de présentation.

Application web installable (PWA) pour ordinateur, tablette et iPad, qui fonctionne hors ligne, et application de bureau Windows, macOS et Linux (vrais fichiers, vidéos dans le dossier Vidéos, présentateur sur second écran) : voir [docs/BUREAU.md](docs/BUREAU.md). Les cours s'écrivent dans un simple fichier texte (`.tableau.md`) : voir [docs/FORMAT.md](docs/FORMAT.md).

## État d'avancement

Le plan complet est dans [docs/PLAN.md](docs/PLAN.md).

| Étape | Contenu                                                      | État |
| ----- | ------------------------------------------------------------ | ---- |
| 0     | Fondations : outillage, tests, CI, sécurité                  | ✅   |
| 1     | Format de cours : analyse typée, erreurs ligne par ligne     | ✅   |
| 2     | Rendu KaTeX et moteur d'écriture, rythme et pauses           | ✅   |
| 3     | Annotations au stylet                                        | ✅   |
| 4     | Application installable, bibliothèque, hors ligne            | ✅   |
| 5     | Éditeur : coloration, autocomplétion, erreurs, aperçu        | ✅   |
| 6     | Tableaux de variations et courbes animés                     | ✅   |
| 7     | Production vidéo : MP4, chapitres, webcam, présentateur      | ✅   |
| 8     | Partage : fiche imprimable, correction élève, `.tableau.zip` | ✅   |
| 9     | Finition : performance, accessibilité clavier, documentation | ✅   |
| 10    | Application de bureau (Tauri 2) : fichiers, vidéos, menu     | ✅   |

## Écrire depuis une tablette

Pour écrire au doigt sur Samsung ou au stylet sur iPad depuis Studio Windows, suivre le [guide du kit Windows et mobile](docs/ESSAI-MOBILE.md).

Dans Studio Web, **Partager → Connecter une tablette** permet de voir le tableau du PC, écrire au stylet, consulter ses notes privées et piloter les simulations. Cette option requiert le serveur Compagnon avec WebSocket sur la même origine. Pour relier deux appareils, prévoir HTTPS et un réseau de confiance. Voir le [guide de démarrage et d’installation](docs/COMPAGNON.md).

## Démarrer

Prérequis : Node.js 22 (voir `.nvmrc`).

```bash
npm ci
npm run dev
```

| Commande                         | Rôle                                                 |
| -------------------------------- | ---------------------------------------------------- |
| `npm run dev`                    | serveur de développement                             |
| `npm run build`                  | build de production dans `dist/`                     |
| `npm run preview`                | sert le build sur http://localhost:4173              |
| `npm test`                       | tests unitaires et budgets de performance            |
| `npm run coverage`               | tests avec couverture (seuils dans `vite.config.ts`) |
| `npm run e2e`                    | tests navigateur (Chromium et iPad WebKit)           |
| `npm run lint` / `npm run check` | ESLint / vérification TypeScript et Svelte           |
| `npm run size`                   | budgets de taille du build (JS hors KaTeX ≤ 120 Ko)  |
| `npm run verify`                 | tout ce que la CI vérifie, en une commande           |
| `npm run tauri dev`              | application de bureau (voir docs/BUREAU.md)          |

## Mettre en ligne

Le build (`npm run build`, dossier `dist`) est un site statique. **Vercel** : importer le dépôt, tout est réglé par `vercel.json` (build, en-têtes de sécurité). **Cloudflare Pages** ou **Netlify** : commande `npm run build`, dossier `dist`, `NODE_VERSION=22` ; les en-têtes viennent de `public/_headers`. Sur la tablette, ouvrir l'adresse en HTTPS puis « Installer l'application » (Chrome Android) ou « Sur l'écran d'accueil » (Safari iPad).

Réserver l'accès : sur Vercel, Settings → Deployment Protection → **Vercel Authentication** avec **All Deployments** (gratuit : seuls les comptes Vercel autorisés ouvrent le site) ; le mot de passe simple (Password Protection) est payant. Sans Compagnon, les cours et les annotations restent sur chaque appareil. En mode Compagnon, la tablette reçoit le tableau et les notes privées. Si WebRTC échoue, le serveur Studio relaie les données de la séance.

## Organisation

```
src/core/     format de cours : types, analyse, expressions (TypeScript pur, sans DOM)
src/render/   construction du DOM d'un cours, rendu KaTeX avec cache, tableaux et courbes (plot.ts : géométrie en pur TS)
src/engine/   moteur d'écriture : rythme et pauses, horloge, découpage en unités, pilotage
src/editor/   éditeur CodeMirror : coloration du format, autocomplétion, modèles (chargé à la demande)
src/workers/  analyse des cours hors du fil principal
src/record/   enregistrement (WebCodecs + Mediabunny → MP4 dans OPFS), chrono et chapitres (chapters.ts : pur TS)
src/presenter/ fenêtre présentateur (BroadcastChannel)
src/platform/ application de bureau : fichiers, menu, vidéos sur le disque (absent du paquet web)
src-tauri/    coque Rust de l'application de bureau (Tauri 2)
src/storage/  bibliothèque IndexedDB (Dexie), sauvegarde, archives .tableau.zip (backup.ts, bundle.ts, zip.ts : pur TS)
src/pwa/      service worker (cache de l'application pour le hors ligne)
src/ink/      annotations : modèle, géométrie, index de la gomme, historique (pur TS) ; calques canvas (layer.ts)
src/ui/       interface Svelte 5
lessons/      cours d'exemple (servent aussi de fichiers de test)
tests/unit/   tests Vitest (format, expressions, erreurs, annotations, performance)
tests/e2e/    tests Playwright
docs/         plan, format des cours, prompt pour générer un cours avec une IA
```

## Éditeur

Le bouton **✎ Éditer** ouvre le texte du cours à côté du tableau (au-dessus sur iPad en portrait). Les erreurs sont soulignées à leur ligne dès que la frappe s'arrête, `:::` ou `@` en début de ligne proposent les blocs et les commandes (`Ctrl+Espace` pour toutes les suggestions), et le tableau affiche l'étape où se trouve le curseur. **Nouveau…** part d'un modèle, **Prompt IA** copie le prompt de [docs/PROMPT-IA.md](docs/PROMPT-IA.md), **Télécharger** enregistre le `.tableau.md`. Les modifications sont gardées dans la bibliothèque ; un cours d'exemple modifié devient ton propre cours.

### Ajouter une simulation

Pour préparer une vidéo, consulter le [programme de maths par classe et série](docs/MATHS-MAURITANIE.md) ou les [séances de physique-chimie et de sciences naturelles](docs/SIMULATIONS.md#physique-chimie-et-sciences-naturelles-à-filmer).

Dans **Éditer → Simulations**, choisis une matière ou saisis un mot comme « trajectoire », « génétique » ou « condensateur ». Sélectionne un modèle, essaie ses commandes et règle les curseurs. **Insérer une étape** ajoute la simulation après le bloc du curseur ou à la fin du cours. Hors d’un bloc, Studio propose uniquement la fin du cours. L’annulation de l’éditeur permet de retirer l’étape.

Pour réutiliser des réglages dans un autre cours, clique sur **Exporter** dans le lecteur puis sur **Importer** dans la bibliothèque de simulations. Le modèle et ses paramètres sont repris depuis le début de l’expérience. Les notes du professeur restent dans le cours.

**Calculs géométriques** — [Cinq exercices interactifs](lessons/calculs-3d.tableau.md) pour construire une intersection, projeter un point, mesurer une distance ou un angle et suivre l’aire d’une section. [Syntaxe pour les cours](docs/FORMAT.md#calculs-géométriques-automatiques).

**Brouillon 3D** dans **Créer par formules** permet de définir une [construction personnalisée](docs/FORMAT.md#simulation-libre-en-3d). Essaie [les quatre exercices en 3D](lessons/constructions-3d.tableau.md) puis règle la caméra avant l’export JSON.

**Créer par formules** ouvre un exemple modifiable. Colle les équations proposées par ton IA au format [simulation libre](docs/FORMAT.md#simulation-libre-en-2d), puis teste-les avant insertion. Essaie [la roue, les deux mobiles, la cycloïde et la distance minimale](lessons/libre.tableau.md). Le calcul se fait localement.

## Filmer

- **Enregistrer** (ordinateur) : capture de l'onglet, encodage H.264 matériel (WebCodecs) et MP4 écrit au fil de l'eau dans le stockage privé du navigateur, micro en option, 360p, 480p, 720p ou 1080p (débits réglés pour un tableau : environ 7 Mo par minute au plus en 720p, images clés espacées, encodeur réglé pour le texte ; voir `src/record/quality.ts`). Repli automatique sur MediaRecorder. Chaque étape devient un chapitre ; **Mes vidéos** (icône pellicule de l'en-tête) permet de télécharger la vidéo et de copier les chapitres au format YouTube. Les vidéos restent dans l'espace privé du navigateur sur cet appareil : effacer les données du site les supprime, d'où l'intérêt de les télécharger.
- **Kit YouTube** (bouton de chaque vidéo dans **Mes vidéos**) : titre, description avec les chapitres et hashtags, mots-clés, prêts à copier, et miniature 1280×720 aux couleurs El Delil générée sur l'appareil (`src/record/youtube.ts`, `src/ui/thumbnail.ts`).
- **Formes nettes** : au stylo, garde la pointe immobile une demi-seconde à la fin du trait, et il devient une forme propre (trait droit aimanté à l'horizontale, à la verticale et aux diagonales, cercle, ellipse, rectangle, triangle). Lève le stylet sans attendre pour garder le trait à main levée ; reprends le mouvement pour annuler la forme proposée. Reconnaissance sur l'appareil (`src/ink/shapes.ts`).
- **Image** (palette d'annotations, touche I) : une photo ou une capture d'exercice prise dans les fichiers de l'ordinateur ou de la tablette, posée au centre du tableau. On la déplace, l'agrandit, la pivote (poignée ou angle précis), la rogne bord par bord jusqu'à ne garder qu'une phrase, ou la supprime (avec « Remettre » quelques secondes). Pendant le choix du fichier et les réglages, la vidéo est en pause : on ne voit que l'image posée. L'image est réduite à 2000 px et gardée avec les annotations du cours (`src/ui/picture.ts`, `src/ui/PictureEditor.svelte`).
- **Rappels** (palette d'annotations) : des images qu'on affiche et masque d'un clic par-dessus le tableau, pour rappeler un résultat ou un énoncé sans perdre de temps. On les place à gauche, au centre ou à droite, on les rogne et pivote comme une image posée, et on peut écrire, souligner ou encadrer dessus : ces annotations restent avec le rappel et réapparaissent avec lui. Échap masque le rappel affiché. Les rappels se pilotent aussi depuis la **fenêtre présentateur** (miniatures, Gauche/Centre/Droite, Masquer) : aucun bouton n'apparaît alors dans la vidéo, seulement l'image.
- **Géométrie** (palette d'annotations) : règle, équerre, rapporteur et compas posés sur le tableau, visibles dans la vidéo. On les déplace en les faisant glisser et on les tourne avec ↻ (aimantés tous les 15°). Au stylo, un trait commencé près d'un bord suit ce bord : segment droit le long de la règle ou de l'équerre, arc le long du rapporteur. Le compas se règle en posant sa mine (l'écartement s'affiche en carreaux) et trace en tournant sa tête. La pointe du compas, le centre du rapporteur et les extrémités des traits s'aimantent sur les points des figures `@figure`. Le même panneau choisit le fond du tableau : uni, quadrillé ou pointé (un carreau = une graduation).
- **Atelier visuel** — Dans **Géométrie → Atelier 3D**, pose des points, relie-les et déplace un sommet ou un objet entier. Avec **Volume**, touche les trois sommets de la base puis le quatrième point pour suivre l’aire, la hauteur et le volume. **Vue seule** masque les outils et garde les mesures à l’écran. **Ajouter au cours** crée une étape rééditable et exportable. [Essayer trois figures](lessons/atelier-3d.tableau.md) · [Construire un tétraèdre sans formule](docs/FORMAT.md#atelier-visuel-3d).
- **Géométrie dans l’espace** — [De la droite aux sections de solides](lessons/geometrie-3d.tableau.md). Comparez les sections du cube et de la sphère, projetez un point sur un plan et faites varier l’angle entre deux vecteurs.
- **Scènes 3D** — [Explorer l’espace en 3D](lessons/espace.tableau.md). Faites pivoter une pyramide, une molécule de méthane et une trajectoire hélicoïdale par glissement. Utilisez la molette ou le curseur de zoom pour cadrer la démonstration.
- **SVT interactives** — [Du chromosome au cœur](lessons/svt.tableau.md) pour comparer mitose et méiose, compléter un échiquier de croisement, déplacer une sonde sur un axone et suivre le volume du ventricule gauche.
- **Mathématiques interactives** — [Sept expériences à ouvrir dans Studio](lessons/mathematiques.tableau.md) pour déplacer une tangente, comparer des aires signées, parcourir une suite et une loi binomiale ou transformer un triangle.
- **Sciences** : schémas électriques `@circuit`, schémas de mécanique `@mecanique`, chimie `@chimie` (tableau d'avancement calculé, axe des pH, formules semi-développées, montages), ondes et optique `@onde` (corde, cuve à ondes, diffraction, prisme, réfraction, image par une lentille mince), schémas de SVT légendés en français `@schema` (cellules, mitochondrie, sarcomère calculé, chromosome, neurone, subduction, plante, cycle de l'eau), scènes 3D `@3d` (molécules VSEPR et chiralité, mailles cristallines, ADN, particule dans un champ magnétique, saisons ; WebGL maison chargé à la demande, rotation à la main et vues préréglées), diagrammes de prépa `@diagramme` (Bode, portraits de phase, cycles P-V, diagrammes potentiel-pH) et cartes de champ `@champ` (charges, aimant, fils ; lignes fléchées et équipotentielles), génétique `@genetique` (échiquier de croisement calculé, gènes liés et liés à X, arbre généalogique, carte factorielle, traduction et mutations) et animations pilotées `@animation` (oscillateurs, chute, [champs et circuits électriques](lessons/electricite.tableau.md), [chimie interactive](lessons/chimie.tableau.md), charge d'un condensateur, radioactivité, onde progressive). Une animation ne démarre jamais seule : `J` lecture ou pause, `.` et `,` pas à pas, `U` ralenti, `0` retour au début ; boutons et curseurs des paramètres au survol ou dans la fenêtre présentateur. Format détaillé dans `docs/FORMAT.md`.
- **Couper** (dans **Mes vidéos**) : on choisit le début et la fin à garder, sur l'aperçu ; la coupe copie les images sans réencodage quand c'est possible, et les chapitres suivent (`src/record/edit.ts`).
- **Refaire une étape** : on choisit l'étape ratée, l'enregistrement repart au début de cette étape et s'arrête seul au passage à la suivante ; l'app recolle la vidéo (début d'origine, nouvelle prise, suite) et recalcule les chapitres. Les repères précis des étapes sont gardés dans le stockage local pour les vidéos enregistrées avec cette version.
- **Webcam** : une bulle ronde, déplaçable d'un coin à l'autre, filmée avec le tableau.
- **Présentateur** : une seconde fenêtre (à mettre sur l'autre écran) avec l'étape en cours, les notes `> prof:`, l'étape suivante, le chrono, les boutons de pilotage, et la pause et l'arrêt de la vidéo : hors de l'onglet filmé, rien de tout cela n'apparaît dans la vidéo.
- **Mode caméra** (`M`) : plus rien à l'écran. Les commandes (étapes, pause et arrêt de la vidéo) n'apparaissent que si la souris approche du bas, la barre d'annotations du bord droit ; au doigt, un appui près du bord les montre 4 s. `Maj+P` / `Maj+S` mettent en pause et arrêtent la vidéo sans rien afficher.
- Sur iPad, la capture d'onglet n'existe pas : utiliser l'enregistrement d'écran d'iPadOS avec le mode caméra (`M`).

## Partager

Le bouton **Partager** propose :

- **Imprimer la fiche** : toute la correction sur fond blanc, sans les boutons ni les annotations, une étape jamais coupée entre deux pages ; choisir « Enregistrer au format PDF » dans la fenêtre d'impression (Chrome comme Safari). `Ctrl+P` donne la même fiche.
- **Correction élève (.html)** : un seul fichier, sans script, qui s'ouvre hors ligne sur n'importe quel appareil. Les questions sont visibles et chaque étape de solution se déplie quand l'élève le décide ; les notes `> prof:` et les pages blanches n'y figurent pas. Les formules sont en MathML (rendu natif du navigateur), d'où un fichier léger.
- **Cours et annotations (.tableau.zip)** : le texte, les annotations, les brouillons et les pages blanches, à rouvrir avec **Ouvrir…** sur un autre appareil (format décrit dans [docs/FORMAT.md](docs/FORMAT.md#archive-tableauzip)).

## Bibliothèque et hors ligne

- **Ouvrir…** (icône dossier de l'en-tête) ajoute un ou plusieurs fichiers `.tableau.md` ou `.tableau.zip` à la bibliothèque ; le dernier cours ouvert est rouvert au lancement.
- **Bibliothèque** : liste des cours, suppression, **Sauvegarder toute la bibliothèque** (un `.json` avec cours, annotations, brouillons et réglages) et **Restaurer une sauvegarde** (accepte aussi la sauvegarde du prototype `studio.html`).
- Installation : bouton Partager de Safari puis « Sur l'écran d'accueil » sur iPad, icône d'installation de la barre d'adresse dans Chrome ou Edge. Après une première ouverture, l'application fonctionne en mode avion.

## Annotations

Une palette à droite du tableau regroupe les outils ; chacun a sa touche.

| Touche                  | Outil                                                         |
| ----------------------- | ------------------------------------------------------------- |
| `D` / `H`               | stylo (sensible à la pression de l'Apple Pencil) / surligneur |
| `A` / `O` / `Q`         | flèche / cercle / cadre                                       |
| `E` / `L`               | gomme / laser                                                 |
| `1` `2` `3` / `G`       | couleur / épaisseur                                           |
| `V` ou `Échap`          | pointeur (le tableau redevient cliquable)                     |
| `Ctrl+Z` / `Ctrl+Maj+Z` | annuler / rétablir                                            |
| `C`                     | effacer toutes les annotations du cours (annulable)           |
| `B`                     | brouillon sous l'étape en cours (stylet ou clavier)           |
| `W`                     | pages blanches                                                |
| `S` / `Z`               | projecteur / loupe sur le pointeur                            |

Les tracés sont attachés à l'étape où ils ont été faits (coordonnées relatives à sa largeur) et enregistrés dans ce navigateur, par cours. Dès qu'un stylet est détecté, le doigt fait défiler le tableau au lieu de dessiner.

## Accessibilité

- Tout se pilote au clavier ; `?` affiche la liste des raccourcis (aussi le bouton **?** en bas). Le focus est toujours visible et les raccourcis sont ignorés pendant la saisie.
- Les cinq thèmes respectent les contrastes WCAG 2.1 AA ; un audit automatique (axe-core) de l'écran principal, des fenêtres et de l'éditeur tourne à chaque pull request.

## Sécurité et performance

- Politique de sécurité du contenu stricte (aucun script en ligne ou distant, aucun `eval`), en-têtes HTTP de sécurité dans `public/_headers`. Détails dans [SECURITY.md](SECURITY.md).
- Aucune donnée ne quitte l'appareil : pas de serveur, pas de traceur.
- Budgets de performance vérifiés à chaque pull request (`tests/unit/perf.test.ts`, `tests/e2e/perf.spec.ts`, `scripts/check-size.mjs`) :

  | Mesure                                                   | Budget          | Mesuré (Chromium, machine de dev) |
  | -------------------------------------------------------- | --------------- | --------------------------------- |
  | Premier affichage, iPad simulé (processeur ×4, 4G lente) | < 1,5 s         | 0,5 s                             |
  | Ouverture suivante, hors ligne                           | < 400 ms        | 85 ms                             |
  | JavaScript au démarrage (gzip, hors KaTeX)               | < 120 Ko        | 98 Ko                             |
  | Ouvrir un cours de 30 étapes                             | < 150 ms        | 12 ms                             |
  | Écriture animée                                          | 0 tâche > 50 ms | 0                                 |
  | Gomme sur 2 000 tracés                                   | < 2 ms          | < 0,1 ms                          |
  | Mémoire après 20 passages dans le cours                  | < 3 Mo de plus  | 0,6 Mo                            |

  La latence du stylet et le rendu à 120 i/s se vérifient sur un vrai iPad : voir [docs/TESTS-IPAD.md](docs/TESTS-IPAD.md).

- Dépendances épinglées, audit `npm audit` en CI, mises à jour hebdomadaires par Dependabot, actions GitHub épinglées par empreinte.
