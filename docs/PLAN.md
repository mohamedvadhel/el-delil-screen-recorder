# Studio Tableau — plan de l'application web installable

Objectif : transformer le prototype `studio.html` (un seul fichier) en une application web
installable (PWA), rapide sur ordinateur et sur iPad, qui fonctionne hors ligne, et qui servira
de base aux versions bureau (Tauri) et iPad (Capacitor) plus tard.

Le format des cours (`::: etape …`, `@tableau`, `@courbe`, `@pause`…) ne change pas : tous les
cours existants restent compatibles. Le prototype sert de référence fonctionnelle.

---

## 1. Objectifs de performance

| Mesure | Cible | Comment on la mesure |
|---|---|---|
| Premier affichage (iPad, 1re visite) | < 1,5 s | Lighthouse CI, profil mobile |
| Ouverture suivante (hors ligne) | < 400 ms | Playwright + `performance.now()` |
| JavaScript au démarrage | < 125 Ko gzip (hors KaTeX ; 120 Ko avant les figures de géométrie) | `vite build` + rapport de taille en CI |
| Ouvrir un cours de 30 étapes | < 150 ms | test de performance Vitest (bench) |
| Écriture animée | 60 i/s stables (120 sur iPad ProMotion), 0 tâche > 50 ms | Performance panel, trace Playwright |
| Latence stylet (encre « mouillée ») | ≤ 1 image (8 à 16 ms) | test manuel au ralenti + `pointerrawupdate` |
| Gomme sur 2 000 tracés | < 2 ms par mouvement | bench Vitest |
| Mémoire après 1 h de cours | stable (pas de fuite) | heap snapshot avant/après |

Ces budgets sont vérifiés en CI : une PR qui les dépasse échoue.

---

## 2. Stack

| Rôle | Choix | Pourquoi |
|---|---|---|
| Langage | TypeScript strict | refactorisation sûre, le moteur devient testable |
| Build | Vite | démarrage instantané, code splitting, PWA facile |
| Interface | Svelte 5 | très peu de JS envoyé, réactivité fine sans DOM virtuel, idéal pour une UI d'outil |
| Formules | KaTeX (auto-hébergé) | déjà utilisé, rapide ; polices servies par l'app, donc hors ligne |
| Stylet | perfect-freehand | traits à pression de qualité, quelques Ko |
| Index spatial (gomme, sélection) | rbush | recherche des tracés sous le stylet en O(log n) |
| Éditeur | CodeMirror 6 + langage maison (StreamLanguage/Lezer) | coloration du format, autocomplétion, erreurs soulignées |
| Stockage | IndexedDB via Dexie ; OPFS pour les vidéos | gros volumes, transactions, hors ligne |
| Hors ligne / installation | vite-plugin-pwa (Workbox) | précache de l'app, des polices et de KaTeX |
| Calcul en arrière-plan | Web Worker + Comlink | analyse des cours, aperçu, exports hors du fil principal |
| Vidéo | WebCodecs (H.264 matériel) + mp4-muxer ; repli MediaRecorder | MP4 léger directement, sans conversion |
| Tests | Vitest (unitaires, bench), Playwright (Chromium **et WebKit**) | WebKit = comportement proche de l'iPad |
| Qualité | ESLint, Prettier, Lighthouse CI, rapport de taille | budgets tenus dans le temps |
| Hébergement | Cloudflare Pages ou GitHub Pages (statique) | gratuit, HTTPS (obligatoire pour une PWA), aperçu par PR |

Pas de serveur pour cette étape : tout est local à l'appareil. La synchronisation viendra
plus tard (voir §9).

---

## 3. Organisation du dépôt

```
studio-tableau/
├─ src/
│  ├─ core/          # format de cours : types, analyse, erreurs avec numéros de ligne (pur TS, sans DOM)
│  ├─ render/        # rendu riche : texte, KaTeX (avec cache), tableaux, courbes, expressions
│  ├─ engine/        # moteur d'écriture : unités, pauses, horloge, curseur, caméra
│  ├─ ink/           # annotations : saisie, lissage, rendu canvas, gomme, historique
│  ├─ storage/       # Dexie : cours, annotations, réglages, migrations, sauvegarde/restauration
│  ├─ editor/        # CodeMirror : langage, autocomplétion, diagnostics, aperçu
│  ├─ export/        # fiche imprimable, correction élève, fichiers .md / .zip
│  ├─ record/        # chrono, chapitres, enregistrement (WebCodecs / MediaRecorder), webcam
│  ├─ presenter/     # fenêtre présentateur (BroadcastChannel)
│  ├─ workers/       # worker d'analyse et d'export
│  ├─ ui/            # composants Svelte : barre, plan, palette, dialogues, thèmes
│  └─ main.ts
├─ public/           # icônes, manifeste, polices auto-hébergées
├─ lessons/          # cours d'exemple (.tableau.md) — servent aussi de fichiers de test
├─ tests/
│  ├─ unit/          # Vitest
│  ├─ bench/         # budgets de performance
│  └─ e2e/           # Playwright (Chromium + WebKit, tailles iPad et téléphone)
├─ docs/             # format de cours, prompt IA, ce plan
└─ .github/workflows/ci.yml
```

`core/`, `render/` (hors DOM), `engine/` (logique) et `ink/` (géométrie) n'importent ni Svelte
ni le navigateur là où c'est possible : ils seront réutilisés tels quels par Tauri et Capacitor.

---

## 4. Choix techniques qui font la performance

### Moteur d'écriture
- **Analyse une seule fois** : le cours est analysé dans un worker et renvoyé sous forme d'arbre
  typé ; l'interface ne refait jamais l'analyse à chaque frappe (l'éditeur envoie des diffs).
- **Cache KaTeX** : `Map<formule, html>` ; une formule déjà rendue n'est jamais recalculée.
- **Découpage paresseux** : seule l'étape en cours d'écriture est découpée en unités
  (lettres, glyphes). Les étapes terminées repassent en HTML simple (sans milliers de `<span>`).
- **`content-visibility: auto`** sur les étapes terminées : le navigateur ne met pas en page ce
  qui est hors écran.
- **Une seule lecture de mise en page par image** : la position du stylo et la caméra lisent la
  géométrie une fois par `requestAnimationFrame`, toutes les écritures DOM sont groupées.
- **Horloge à temps réel** : la vitesse est en unités par seconde (indépendante du nombre
  d'images par seconde), les pauses sont des événements de la timeline (déjà le cas dans le prototype).

### Annotations
- **Deux calques** : un canvas « sec » (tracés terminés) et un canvas « mouillé » (le trait en cours),
  ce dernier en `getContext('2d', { desynchronized: true })` pour une latence minimale.
- **`pointerrawupdate` + `getCoalescedEvents()` + `getPredictedEvents()`** : tous les points du
  stylet, et une prédiction pour réduire le retard perçu.
- **Path2D en cache** par tracé, recalculé seulement si la largeur de l'ancre change.
- **Redessin partiel** : seule la zone modifiée est effacée et redessinée ; au défilement on décale
  le calque au lieu de tout redessiner, avec un redessin complet en différé.
- **rbush par ancre** pour la gomme et la sélection.
- **Rejet de la paume** : dès qu'un stylet est détecté, le doigt fait défiler ; `touch-action: none`
  seulement sur la zone de dessin.
- Coordonnées **relatives à l'ancre** (l'étape), normalisées par sa largeur, comme dans le prototype.

### Démarrage et hors ligne
- Code splitting : l'éditeur, les exports, l'enregistrement et le présentateur sont chargés à la
  demande (`import()`), pas au démarrage.
- KaTeX et les polices (Figtree, Caveat, KaTeX) sont auto-hébergés en `woff2` et précachés.
- `navigator.storage.persist()` demandé à la première sauvegarde : évite que Safari efface les
  données d'une PWA peu utilisée.

### Vidéo
- **WebCodecs** : capture de l'onglet → `VideoEncoder` H.264 matériel (débit réglable,
  `contentHint: 'text'`) → MP4 via mp4-muxer. Fichiers 3 à 5 fois plus légers que du WebM,
  directement acceptés par YouTube et les téléphones.
- Repli `MediaRecorder` si WebCodecs est absent.
- Les vidéos sont écrites au fil de l'eau dans **OPFS** (pas en mémoire) : un cours d'une heure ne
  sature pas la RAM.

---

## 5. Modèle de données

```ts
type Lesson   = { id: string; source: string; meta: Meta; updatedAt: number; edited: boolean };
type Ink      = { lessonId: string; anchorId: string; strokes: Stroke[] };   // un document par ancre
type Stroke   = { t: 'pen'|'hl'|'arrow'|'ellipse'|'rect'; c: 'c1'|'c2'|'c3'; w: number; pts: [x: number, y: number, p: number][] };
type Sheet    = { lessonId: string; stepId: string; open: boolean; height: number; text: string };
type Prefs    = { skin; cps; mathK; gfxK; shortMs; longMs; pauses: Record<string, 'aucun'|'court'|'long'|'stop'>; … };
type Session  = { lessonId: string; startedAt: number; marks: { t: number; step: number }[] };  // chapitres
```

- Fichiers échangés : `.tableau.md` (le texte du cours, identique au prototype) et
  `.tableau.zip` (texte + annotations + images éventuelles).
- **Reprise du prototype** : le bouton « Sauvegarder toute la bibliothèque » du prototype produit
  un `.json` ; l'application saura l'importer (cours + annotations + réglages).

---

## 6. Étapes de réalisation

Durées pour un développeur à temps plein, à titre indicatif.

| # | Étape | Contenu | Durée | Terminé quand… |
|---|---|---|---|---|
| 0 | Fondations | Dépôt, Vite + TS + Svelte, ESLint/Prettier, Vitest, Playwright (Chromium + WebKit), CI GitHub Actions, déploiement d'aperçu par PR | 2 j | une PR affiche son lien d'aperçu et les tests passent |
| 1 | Format de cours | Portage de l'analyse avec types et erreurs ligne par ligne ; tests « golden » sur `lessons/` | 3 j | les deux cours d'exemple donnent le même arbre que le prototype |
| 2 | Rendu + moteur d'écriture | Texte, KaTeX avec cache, calculs alignés, unités, pauses configurables, curseur, caméra, transport et raccourcis | 5 j | parité avec le prototype ; 60 i/s sur un cours de 30 étapes |
| 3 | Annotations | Calques sec/mouillé, perfect-freehand, formes, laser, projecteur, zoom, gomme rbush, annuler/rétablir, brouillons, pages blanches | 5 j | latence ≤ 1 image sur iPad ; bench gomme tenu |
| 4 | Application | Coque Svelte, thèmes, bibliothèque Dexie, réglages, PWA installable et hors ligne, import de la sauvegarde du prototype | 4 j | installée sur iPad et PC, ouvre un cours en mode avion |
| 5 | Éditeur | CodeMirror 6 : coloration, autocomplétion des blocs et commandes, erreurs soulignées, aperçu en direct dans un worker, modèles, prompt IA | 3 j | une faute de format est soulignée à la bonne ligne |
| 6 | Graphiques | Tableaux de variations/signes, courbes, escalier, avec tests visuels (captures Playwright) | 3 j | captures identiques au prototype |
| 7 | Production vidéo | Chrono et chapitres, enregistrement WebCodecs → MP4 dans OPFS, webcam, présentateur | 4 j | 10 min en 1080p ≤ 120 Mo, sans perte d'images |
| 8 | Partage | Fiche imprimable (CSS d'impression), correction élève autonome, `.tableau.zip` | 2 j | PDF propre depuis Chrome et Safari |
| 9 | Finition | Passe performance (budgets), accessibilité clavier, tests iPad réels, documentation | 3 j | budgets du §1 tenus en CI |

**Total : environ 7 semaines.** Une version utilisable au quotidien (étapes 0 à 4) arrive en
3 semaines environ.

---

## 7. Particularités de l'iPad (Safari / PWA)

- **Apple Pencil** : pression via Pointer Events, rejet de la paume, survol du Pencil (iPad Pro)
  utilisable pour l'aperçu de la gomme.
- **Pas de capture d'écran depuis le web** sur iPadOS : on utilise l'enregistrement d'écran intégré
  d'iPadOS ; l'enregistrement intégré viendra avec la version Capacitor (module natif ReplayKit).
- **Stockage** : PWA installée = stockage plus durable ; on demande `storage.persist()` et on
  propose une sauvegarde régulière.
- **Second écran** : pas de vraie fenêtre présentateur sur iPad ; le présentateur fonctionnera
  sur un autre appareil (téléphone) une fois la synchronisation en place (§9).
- Tests Playwright **WebKit** en CI + vérification manuelle sur un iPad à chaque version.

---

## 8. Tests et CI

- **Unitaires** (Vitest) : analyse du format, expressions des courbes, géométrie des tracés,
  pauses (séquence attendue pour chaque réglage), migrations de données.
- **Bench** (Vitest bench) : ouverture d'un cours de 30 étapes, gomme sur 2 000 tracés, rendu KaTeX
  avec et sans cache.
- **Bout en bout** (Playwright, Chromium + WebKit, formats iPad / PC / téléphone) : écrire une étape
  avec pauses, dessiner puis effacer, hors ligne, import/export, impression.
- **Tests visuels** : captures de référence pour tableaux, courbes et thèmes.
- **CI** (GitHub Actions) à chaque PR : lint → tests → build → rapport de taille → Lighthouse →
  aperçu déployé.

---

## 9. Après la PWA

1. **Bureau** (Tauri 2) : vrais fichiers sur disque, enregistrement fiable, fenêtre présentateur
   sur second écran, conversion ffmpeg ; même code `src/`. **Livré** (voir [BUREAU.md](BUREAU.md)),
   sauf la conversion ffmpeg, écartée : les vidéos sortent déjà en MP4 H.264.
2. **iPad App Store** (Capacitor) : enregistrement intégré (ReplayKit), fichiers iCloud.
3. **Synchronisation** (facultative) : Supabase ou PocketBase, ou simplement un dossier
   iCloud/Drive avec l'application de bureau ; présentateur sur téléphone.

---

## 10. Suivi

- Dépôt : `mohamedvadhel/el-delil-screen-recorder`. Chaque étape est livrée par une pull request, avec les tests et la CI.
- Reprise des données du prototype : dans `studio.html`, Bibliothèque → **Sauvegarder toute la bibliothèque**, puis **Restaurer une sauvegarde** dans l'application (étape 4).
- Les étapes 0 à 9 sont livrées (PR 1 à 11), puis l'application de bureau (§9.1, [BUREAU.md](BUREAU.md)). Les budgets du §1 sont vérifiés en CI (taille, analyse, gomme, premier affichage simulé, ouverture hors ligne, 30 étapes, tâches longues, mémoire) ; la latence du stylet et le 120 i/s se vérifient à la main sur iPad avec [TESTS-IPAD.md](TESTS-IPAD.md).
- Le premier affichage est mesuré par Playwright (protocole DevTools : processeur ×4, 4G lente) plutôt que par Lighthouse CI, pour ne pas ajouter de dépendance lourde.
