<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import type { Lesson } from '../core';
  import { InkLayer } from '../ink/layer';
  import type { Guided } from '../ink/layer';
  import {
    DEFAULT_SHEET_HEIGHT,
    LIMITS,
    inkToJSON,
    pageAnchor,
    sheetAnchor,
    type InkColor,
    type InkJSON,
    type Picture,
    PICTURE_LIMITS,
    RECALL_PREFIX,
    isRecall,
    placePicture,
    type Sheet,
    type Tool,
    type WidthId
  } from '../ink/model';
  import { InkStore, type Change } from '../ink/store';
  import { renderSheet, renderSheetToggle } from '../render/dom';
  import {
    ChevronLeft,
    ChevronRight,
    Circle,
    Crosshair,
    DraftingCompass,
    Eraser,
    File,
    Flashlight,
    Highlighter,
    ImagePlus,
    Images,
    EyeOff,
    Pencil,
    MousePointer,
    MoveUpRight,
    Pen,
    Plus,
    Redo,
    Square,
    Trash,
    Undo,
    X,
    ZoomIn
  } from './icons';
  import type { Component } from 'svelte';
  import { ink, loadInk, loadInkPrefs, saveInk, saveInkPrefs } from './ink-store.svelte';

  interface Props {
    stage: HTMLElement | undefined;
    col: HTMLElement | undefined;
    lesson: Lesson;
    /** Identifiant du cours dans la bibliothèque : clé de ses annotations. */
    lessonId: string;
    /** Étape en cours (-1 avant le début) : cible de la touche B. */
    step: number;
    skin: string;
    onfigure: (line: number) => void;
    /** Choix ou modification d'une image : la vidéo est mise en pause pendant ce temps. */
    onediting?: (on: boolean) => void;
  }
  const { onfigure, stage, col, lesson, lessonId, step, skin, onediting }: Props = $props();

  let dry: HTMLCanvasElement | undefined = $state();
  let wet: HTMLCanvasElement | undefined = $state();
  let pageWrap: HTMLElement | undefined = $state();
  let layer: InkLayer | null = null;
  let store = new InkStore();
  // état interne non réactif : le DOM des brouillons est mis à jour à la main
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  let sheets = new Map<string, Sheet>();
  // images posées, par ancre (dessinées par le calque sec)
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  let pics = new Map<string, Picture[]>();
  let editing = $state<{ anchor: string; pic: Picture } | null>(null);
  let Editor = $state<typeof import('./PictureEditor.svelte').default | null>(null);
  let fileInput: HTMLInputElement | undefined = $state();
  let picMsg = $state('');
  let removed = $state<{ anchor: string; pic: Picture; i: number } | null>(null);
  let removedTimer: ReturnType<typeof setTimeout> | undefined;
  // images de rappel : liste (pour le panneau) et rappel affiché
  let recalls = $state<{ anchor: string; src: string }[]>([]);
  // miniatures pour la fenêtre présentateur, par image (data URL d'origine → miniature)
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const thumbCache = new Map<string, string>();
  let thumbs = $state<Record<string, string>>({});
  let recall = $state<string | null>(null);
  let recallWrap: HTMLElement | undefined = $state();
  let trayOpen = $state(false);
  /** Choix de fichier en cours : pour le tableau, ou pour un nouveau rappel. */
  let target: 'board' | 'recall' = 'board';
  let recallBefore: string | null = null;
  let current = '';
  /** Les annotations du cours courant sont chargées : on peut les enregistrer. */
  let loaded = false;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  // instruments de géométrie (chargés à la première ouverture du panneau)
  let Geo = $state<typeof import('./Geometrie.svelte').default | null>(null);
  let Atelier = $state<typeof import('./Atelier.svelte').default | null>(null);
  let workshop = $state<import('./Atelier.svelte').default>();
  let figureLine = $state<number | null>(null);
  async function openFigure(line = 0) {
    Atelier ??= (await import('./Atelier.svelte')).default;
    geoOpen = false;
    ink.tool = 'none';
    figureLine = line;
  }
  $effect(() => {
    const el = col;
    const edit = (e: Event) => void openFigure((e as CustomEvent<number>).detail);
    el?.addEventListener('edit-figure', edit);
    return () => el?.removeEventListener('edit-figure', edit);
  });
  $effect(() => {
    void lessonId;
    figureLine = null;
  });
  let geoOpen = $state(false);
  let guideFn: ((x: number, y: number) => Guided | null) | null = null;
  const pointer = { x: -1, y: -1 };
  let spotAt = $state({ x: -1000, y: -1000 });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- composants d'icônes Lucide
  type Icon = Component<any>;
  const TOOLS: { id: Tool; label: string; key: string; icon: Icon }[] = [
    { id: 'none', label: 'Pointeur', key: 'V', icon: MousePointer },
    { id: 'pen', label: 'Stylo', key: 'D', icon: Pen },
    { id: 'hl', label: 'Surligneur', key: 'H', icon: Highlighter },
    { id: 'arrow', label: 'Flèche', key: 'A', icon: MoveUpRight },
    { id: 'ellipse', label: 'Cercle', key: 'O', icon: Circle },
    { id: 'rect', label: 'Cadre', key: 'Q', icon: Square },
    { id: 'eraser', label: 'Gomme', key: 'E', icon: Eraser },
    { id: 'laser', label: 'Laser', key: 'L', icon: Crosshair }
  ];
  const WIDTH_NAMES: [WidthId, string][] = [
    ['fin', 'fin'],
    ['moyen', 'moyen'],
    ['epais', 'épais']
  ];
  const widthIndex = $derived(
    Math.max(
      0,
      WIDTH_NAMES.findIndex(([w]) => w === ink.width)
    )
  );
  const widthName = $derived(WIDTH_NAMES[widthIndex]?.[1] ?? '');
  const COLOR_LIST: InkColor[] = ['c1', 'c2', 'c3'];

  /* ---------- calques ---------- */

  $effect(() => {
    if (!stage || !col || !dry || !wet) return;
    const content = col;
    const l = new InkLayer({
      stage,
      content,
      dry,
      wet,
      store: () => store,
      root: () => (ink.page && pageWrap ? pageWrap : content),
      tool: () => ink.tool,
      color: () => ink.color,
      width: () => ink.width,
      onCommit: commit,
      pictures: () => pics,
      overlay: () => recallWrap ?? null,
      guide: (x, y) => guideFn?.(x, y) ?? null
    });
    layer = l;
    untrack(readColors);
    return () => {
      l.destroy();
      layer = null;
    };
  });

  /* ---------- instruments de géométrie ---------- */

  async function toggleGeo(): Promise<void> {
    trayOpen = false;
    Geo ??= (await import('./Geometrie.svelte')).default;
    geoOpen = !geoOpen;
  }

  function setFond(f: '' | 'quad' | 'points'): void {
    ink.fond = f;
    saveInkPrefs();
  }

  $effect(() => {
    const st = stage;
    const f = ink.fond;
    if (!st) return;
    if (f) st.dataset['fond'] = f;
    else delete st.dataset['fond'];
  });

  const arc = {
    start: (g: Guided, x: number, y: number): boolean => layer?.guideStart(g, x, y) ?? false,
    move: (x: number, y: number): void => layer?.guideMove(x, y),
    end: (): void => layer?.guideEnd()
  };

  function readColors(): void {
    const cs = getComputedStyle(document.documentElement);
    const v = (n: number, d: string): string => cs.getPropertyValue(`--pen${n}`).trim() || d;
    layer?.setColors({ c1: v(1, '#f4d35e'), c2: v(2, '#8fd6e8'), c3: v(3, '#ff8a7a') });
  }

  // le thème est appliqué par App dans son propre effet : on relit les couleurs à l'image suivante
  $effect(() => {
    void skin;
    const id = requestAnimationFrame(readColors);
    return () => cancelAnimationFrame(id);
  });

  /* ---------- données du cours ---------- */

  $effect(() => {
    const k = lessonId;
    untrack(() => {
      if (k !== current) void open(k);
    });
  });

  async function open(k: string): Promise<void> {
    flush();
    current = k;
    loaded = false;
    store = new InkStore();
    sheets = new Map();
    pics = new Map();
    recall = null;
    if (editing) endEditing();
    ink.page = 0;
    ink.pages = 1;
    sync();
    layer?.refresh();
    const d = await loadInk(k);
    if (current !== k) return; // un autre cours a été ouvert entre-temps
    // ce qui a été fait pendant le chargement (tracé, brouillon ouvert) s'ajoute aux données lues
    const early = store.snapshot();
    // une page blanche ouverte ou ajoutée pendant le chargement reste à l'écran
    const changed = early.size > 0 || sheets.size > 0 || ink.pages > d.pages;
    for (const [a, list] of early) d.anchors.set(a, [...(d.anchors.get(a) ?? []), ...list]);
    for (const [id, sh] of sheets) d.sheets.set(id, sh);
    for (const [a, list] of pics) d.pics?.set(a, [...(d.pics.get(a) ?? []), ...list]);
    const changedPics = pics.size > 0;
    loaded = true;
    pics = d.pics ?? new Map();
    store = new InkStore(d.anchors);
    sheets = d.sheets;
    ink.pages = Math.max(d.pages, ink.pages);
    ink.page = Math.min(ink.page, ink.pages);
    if (changed || changedPics) commit();
    listRecalls();
    if (ink.zoom) toggleZoom();
    sync();
    layer?.refresh();
    // les cartes déjà affichées reçoivent leurs brouillons
    for (const c of col?.querySelectorAll<HTMLElement>(':scope > .card') ?? []) {
      c.querySelector('.sheet-btn')?.remove();
      c.querySelector(':scope > .sheet')?.remove();
      decorate(c, Number(c.dataset['i']));
    }
  }

  function sync(): void {
    ink.canUndo = store.canUndo;
    ink.canRedo = store.canRedo;
    ink.strokes = store.count();
  }

  function commit(): void {
    sync();
    listRecalls();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);
  }

  function flush(): void {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (!current || !loaded) return;
    const id = current;
    void saveInk(id, { anchors: store.snapshot(), sheets, pages: ink.pages, pics }).then((e) => (ink.saveError = e));
  }

  onMount(() => {
    loadInkPrefs();
    const hide = (): void => {
      if (document.visibilityState === 'hidden') flush();
    };
    const move = (e: PointerEvent): void => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (ink.spot) placeSpot();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', flush);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      flush();
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('pointermove', move);
    };
  });

  /* ---------- actions ---------- */

  function apply(list: Change[]): void {
    layer?.changed(list);
    commit();
  }
  const undo = (): void => apply(store.undo());
  const redo = (): void => apply(store.redo());
  const clearAll = (): void => apply(store.clear());

  function setTool(t: Tool): void {
    ink.tool = ink.tool === t && t !== 'none' ? 'none' : t;
  }
  function setColor(c: InkColor): void {
    ink.color = c;
    if (ink.tool === 'none' || ink.tool === 'eraser' || ink.tool === 'laser') ink.tool = 'pen';
    saveInkPrefs();
  }
  function cycleWidth(): void {
    ink.width = WIDTH_NAMES[(widthIndex + 1) % WIDTH_NAMES.length]?.[0] ?? 'moyen';
    saveInkPrefs();
  }

  function placeSpot(): void {
    const host = stage?.parentElement;
    if (!host) return;
    const r = host.getBoundingClientRect();
    const x = pointer.x < 0 ? r.width / 2 : pointer.x - r.left;
    const y = pointer.y < 0 ? r.height / 2 : pointer.y - r.top;
    spotAt = { x, y };
  }
  function toggleSpot(): void {
    ink.spot = !ink.spot;
    if (ink.spot) placeSpot();
  }

  /** Loupe : agrandit le tableau autour du pointeur (ou du centre de l'écran). */
  function toggleZoom(): void {
    if (!col || !stage) return;
    ink.zoom = !ink.zoom;
    if (ink.zoom) {
      const r = col.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      const inside = pointer.x >= s.left && pointer.x <= s.right && pointer.y >= s.top && pointer.y <= s.bottom;
      const x = inside ? pointer.x : s.left + s.width / 2;
      const y = inside ? pointer.y : s.top + s.height / 2;
      col.style.transformOrigin = `${Math.round(x - r.left)}px ${Math.round(y - r.top)}px`;
      col.classList.add('zoomed');
    } else col.classList.remove('zoomed');
    layer?.refreshFor(450);
  }

  async function showPage(n: number): Promise<void> {
    ink.page = Math.max(0, Math.min(ink.pages, n));
    await tick();
    layer?.refresh();
  }
  function newPage(): void {
    if (ink.pages >= LIMITS.pages) return;
    ink.pages += 1;
    commit();
    void showPage(ink.pages);
  }
  const togglePage = (): Promise<void> => showPage(ink.page ? 0 : 1);

  /* ---------- images ---------- */

  const picCount = (): number => [...pics.values()].reduce((n, l) => n + l.length, 0);

  function listRecalls(): void {
    const next = [...pics.entries()]
      .filter(([a, l]) => isRecall(a) && l.length)
      .map(([anchor, l]) => ({ anchor, src: l[0]?.src ?? '' }));
    if (
      next.length !== recalls.length ||
      next.some((r, i) => r.anchor !== recalls[i]?.anchor || r.src !== recalls[i]?.src)
    )
      recalls = next;
    for (const r of next) void makeThumb(r.src);
  }

  /** Miniature JPEG de 160 px (envoyée à la fenêtre présentateur à la place de l'image entière). */
  async function makeThumb(src: string): Promise<void> {
    if (!src || thumbCache.has(src)) return;
    thumbCache.set(src, '');
    const img = new Image();
    img.src = src;
    try {
      await img.decode();
    } catch {
      return;
    }
    const k = 160 / Math.max(img.naturalWidth, img.naturalHeight, 1);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    const t = c.toDataURL('image/jpeg', 0.7);
    thumbCache.set(src, t);
    thumbs = { ...thumbs, [src]: t };
  }

  /** Rappels pour la fenêtre présentateur (réactif). */
  export function recallsInfo(): { list: { anchor: string; thumb: string }[]; shown: string | null } {
    return { list: recalls.map((r) => ({ anchor: r.anchor, thumb: thumbs[r.src] ?? '' })), shown: recall };
  }

  /** Fenêtre présentateur : affiche ce rappel (null : masque). */
  export function showRecall(anchor: string | null): void {
    if (anchor !== null && !recalls.some((r) => r.anchor === anchor)) return;
    if (recall !== anchor) void toggleRecall(anchor ?? recall);
  }

  /** Fenêtre présentateur : place le rappel affiché. */
  export function moveRecall(where: 'gauche' | 'centre' | 'droite'): void {
    placeRecall(where);
  }

  /** Affiche ou masque une image de rappel (le tableau reste dessous). */
  async function toggleRecall(anchor: string | null): Promise<void> {
    if (editing) endEditing();
    recall = recall === anchor ? null : anchor;
    await tick();
    layer?.refresh();
  }

  async function addRecall(): Promise<void> {
    recallBefore = recall;
    recall = `${RECALL_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    await tick();
    target = 'recall';
    addPicture(true);
  }

  function placeRecall(where: 'gauche' | 'centre' | 'droite'): void {
    const a = recall;
    const p = a ? pics.get(a)?.[0] : undefined;
    const r = a ? layer?.anchorRect(a) : null;
    if (!a || !p || !r) return;
    // la palette occupe le bord droit du tableau
    const bar = document.querySelector('.inkbar')?.getBoundingClientRect();
    const right = bar?.width ? Math.max(0, r.right - bar.left) + 16 : 24;
    const m: [number, number] = [24 / r.width, right / r.width];
    pics.set(a, [placePicture(p, where, r.height / r.width, m), ...(pics.get(a) ?? []).slice(1)]);
    layer?.refresh();
    commit();
  }

  function editRecall(): void {
    const a = recall;
    const p = a ? pics.get(a)?.[0] : undefined;
    if (a && p) void select(a, p);
  }

  /** Choix de fichier annulé ou raté : un rappel vide n'est pas gardé. */
  function pickEnded(): void {
    onediting?.(false);
    if (target === 'recall' && recall && !pics.get(recall)?.length) void toggleRecall(recallBefore);
    target = 'board';
  }

  /** Choisir une image dans les fichiers : la vidéo est en pause pendant le choix. */
  function addPicture(keepTarget = false): void {
    if (!keepTarget) target = 'board';
    if (editing) endEditing();
    if (picCount() >= PICTURE_LIMITS.count) {
      picMsg = `${PICTURE_LIMITS.count} images au plus par cours : supprime-en une d’abord.`;
      return;
    }
    if (!fileInput) return;
    fileInput.value = '';
    onediting?.(true);
    fileInput.click();
  }

  async function picked(): Promise<void> {
    const file = fileInput?.files?.[0];
    if (!file) return pickEnded();
    try {
      const [{ loadPicture }, ed] = await Promise.all([import('./picture'), import('./PictureEditor.svelte')]);
      Editor = ed.default;
      const img = await loadPicture(file);
      const c = layer?.centerAnchor();
      if (!c) throw new Error('aucune zone du tableau n’est affichée');
      let w = Math.min(0.7, c.width * 0.6);
      w = Math.max(PICTURE_LIMITS.w[0], Math.min(w, (c.height * 0.7) / img.ratio));
      const pic: Picture = {
        id: `img-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        src: img.src,
        ratio: img.ratio,
        x: c.x,
        y: c.y,
        w,
        rot: 0,
        crop: [0, 0, 0, 0]
      };
      pics.set(c.anchor, [...(pics.get(c.anchor) ?? []), pic]);
      editing = { anchor: c.anchor, pic };
      target = 'board';
      layer?.refresh();
      commit();
    } catch (e) {
      picMsg = `Image non ajoutée : ${(e as Error).message}.`;
      pickEnded();
    }
  }

  async function select(anchor: string, pic: Picture): Promise<void> {
    Editor ??= (await import('./PictureEditor.svelte')).default;
    onediting?.(true);
    editing = { anchor, pic };
  }

  function updatePic(p: Picture): void {
    const e = editing;
    if (!e) return;
    const list = pics.get(e.anchor) ?? [];
    pics.set(
      e.anchor,
      list.map((x) => (x.id === p.id ? p : x))
    );
    editing = { anchor: e.anchor, pic: p };
    layer?.refresh();
  }

  function endEditing(): void {
    editing = null;
    onediting?.(false);
  }

  function deletePic(): void {
    const e = editing;
    if (!e) return;
    const list = pics.get(e.anchor) ?? [];
    const i = list.findIndex((x) => x.id === e.pic.id);
    pics.set(
      e.anchor,
      list.filter((x) => x.id !== e.pic.id)
    );
    removed = { anchor: e.anchor, pic: e.pic, i };
    if (isRecall(e.anchor)) {
      layer?.changed(store.clear((a) => a === e.anchor));
      void toggleRecall(null);
    }
    clearTimeout(removedTimer);
    removedTimer = setTimeout(() => (removed = null), 8000);
    endEditing();
    layer?.refresh();
    commit();
  }

  function restorePic(): void {
    const r = removed;
    if (!r) return;
    const list = [...(pics.get(r.anchor) ?? [])];
    list.splice(Math.max(0, r.i), 0, r.pic);
    pics.set(r.anchor, list);
    removed = null;
    layer?.refresh();
    commit();
  }

  // pointeur : un clic sur une image la sélectionne
  $effect(() => {
    const host = stage?.parentElement;
    if (!host) return;
    const down = (e: PointerEvent): void => {
      if (ink.tool !== 'none' || editing || !layer) return;
      // palette, panneaux et barres au-dessus du tableau : ce ne sont pas des clics sur l'image
      if (
        (e.target as Element | null)?.closest(
          'button, input, .inkbar, .tray, .recallbar, .pagebar, .pic-toast, .instruments, .atelier'
        )
      )
        return;
      const hit = layer.pictureAt(e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      void select(hit.anchor, hit.pic);
    };
    host.addEventListener('pointerdown', down, true);
    return () => host.removeEventListener('pointerdown', down, true);
  });

  /* ---------- brouillons ---------- */

  const sheetRO = new ResizeObserver((entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement;
      const id = (el.dataset['anchor'] ?? '').replace(/~brouillon$/, '');
      const sh = sheets.get(id);
      const hgt = Math.round(el.offsetHeight);
      if (!sh || !sh.open || !hgt || Math.abs(hgt - sh.height) < 2) continue;
      sh.height = Math.min(LIMITS.sheetHeight[1], Math.max(LIMITS.sheetHeight[0], hgt));
      commit();
    }
  });

  function cardFor(stepId: string): HTMLElement | null {
    if (!col) return null;
    for (const c of col.querySelectorAll<HTMLElement>(':scope > .card')) if (c.dataset['anchor'] === stepId) return c;
    return null;
  }

  function attachSheet(card: HTMLElement, stepId: string, sh: Sheet): void {
    const el = renderSheet(sheetAnchor(stepId), sh.height, sh.text);
    card.append(el);
    sheetRO.observe(el);
  }

  /** Annotations et brouillons du cours ouvert (export .tableau.zip). */
  export function snapshot(): InkJSON | null {
    return loaded ? inkToJSON({ anchors: store.snapshot(), sheets, pages: ink.pages, pics }) : null;
  }

  /** Relit les annotations du cours ouvert (après la restauration d'une sauvegarde). */
  export function reload(): void {
    const k = current;
    current = '';
    loaded = false;
    void open(k);
  }

  /** Appelé par le moteur d'écriture pour chaque carte créée. */
  export function decorate(card: HTMLElement, index: number): void {
    const s = lesson.steps[index];
    if (!s) return;
    const sh = sheets.get(s.id);
    card.querySelector('.tag')?.append(renderSheetToggle(!!sh?.open));
    if (sh?.open) attachSheet(card, s.id, sh);
  }

  function toggleSheet(stepId: string): void {
    const sh = sheets.get(stepId) ?? { open: false, height: DEFAULT_SHEET_HEIGHT, text: '' };
    sh.open = !sh.open;
    sheets.set(stepId, sh);
    const card = cardFor(stepId);
    if (card) {
      card.querySelector('.sheet-btn')?.replaceWith(renderSheetToggle(sh.open));
      const old = card.querySelector<HTMLElement>(':scope > .sheet');
      if (old) {
        sheetRO.unobserve(old);
        old.remove();
      }
      if (sh.open) attachSheet(card, stepId, sh);
    }
    commit();
  }

  $effect(() => {
    const c = col;
    if (!c) return;
    const click = (e: MouseEvent): void => {
      const b = (e.target as Element | null)?.closest('.sheet-btn');
      const id = b?.closest<HTMLElement>('.card')?.dataset['anchor'];
      if (id) toggleSheet(id);
    };
    const input = (e: Event): void => {
      const t = e.target as HTMLTextAreaElement;
      if (!t.classList.contains('sheet-text')) return;
      const id = t.closest<HTMLElement>('.card')?.dataset['anchor'];
      const sh = id ? sheets.get(id) : undefined;
      if (!sh) return;
      sh.text = t.value.slice(0, LIMITS.sheetText);
      commit();
    };
    c.addEventListener('click', click);
    c.addEventListener('input', input);
    return () => {
      c.removeEventListener('click', click);
      c.removeEventListener('input', input);
    };
  });

  export function remote(phase: 'down' | 'move' | 'up' | 'cancel', x: number, y: number, pressure: number): void {
    layer?.remote(phase, x, y, pressure);
  }
  export function remoteTool(k: string): void {
    if (editing) return;
    const tool = TOOLS.find((t) => t.key.toLowerCase() === k);
    if (tool) ink.tool = tool.id;
    else if (k === 'z' && !ink.page) toggleZoom();
    else if (k === 'w') void togglePage();
    else if (k === 'new-page' && ink.page) newPage();
    else if (k === 'prev-page' && ink.page > 1) void showPage(ink.page - 1);
    else if (k === 'next-page' && ink.page && ink.page < ink.pages) void showPage(ink.page + 1);
    else if (k === 'undo') undo();
    else if (k === 'redo') redo();
    else if (k === 'g') cycleWidth();
    else if (['1', '2', '3'].includes(k)) setColor(k === '1' ? 'c1' : k === '2' ? 'c2' : 'c3');
  }
  /* ---------- raccourcis ---------- */

  /** Raccourcis des annotations ; renvoie true si la touche a été utilisée. */
  export function key(e: KeyboardEvent): boolean {
    if (workshop) {
      workshop.key(e);
      if (e.key === 'Tab') return false;
      return true;
    }
    const k = e.key.toLowerCase();
    if (editing) {
      if (e.ctrlKey || e.metaKey) return false;
      if (k === 'escape' || k === 'enter') endEditing();
      else if (k === 'delete' || k === 'backspace') deletePic();
      // pendant la modification d'une image, les autres touches ne pilotent pas le tableau
      return true;
    }
    if (k === 'i' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      addPicture();
      return true;
    }
    if (e.ctrlKey || e.metaKey) {
      if (e.altKey) return false;
      if (k === 'z' && !e.shiftKey) undo();
      else if ((k === 'z' && e.shiftKey) || k === 'y') redo();
      else return false;
      return true;
    }
    if (e.altKey) return false;
    if (k === 'escape') {
      if (geoOpen) geoOpen = false;
      else if (trayOpen) trayOpen = false;
      else if (recall) void toggleRecall(null);
      else if (ink.page) void showPage(0);
      else if (ink.zoom) toggleZoom();
      else if (ink.spot) ink.spot = false;
      else if (ink.tool !== 'none') ink.tool = 'none';
      else return false;
      return true;
    }
    const tool = TOOLS.find((t) => t.key.toLowerCase() === k);
    if (tool) {
      setTool(tool.id);
      return true;
    }
    const actions: Record<string, () => void> = {
      '1': () => setColor('c1'),
      '2': () => setColor('c2'),
      '3': () => setColor('c3'),
      c: clearAll,
      g: cycleWidth,
      b: () => {
        const s = lesson.steps[step];
        if (s) toggleSheet(s.id);
      },
      w: () => void togglePage(),
      s: toggleSpot,
      z: toggleZoom
    };
    const f = actions[k];
    if (!f) return false;
    f();
    return true;
  }
</script>

<canvas class="ink-dry" bind:this={dry} aria-hidden="true"></canvas>

<input
  class="pic-file"
  type="file"
  accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,image/*"
  bind:this={fileInput}
  onchange={() => void picked()}
  oncancel={pickEnded}
  aria-hidden="true"
  tabindex="-1"
/>

{#if recall}
  <div class="recallwrap" bind:this={recallWrap}>
    <div class="recall" data-anchor={recall} role="img" aria-label="Image de rappel affichée"></div>
  </div>
{/if}

{#if trayOpen}
  <div class="tray" role="dialog" aria-label="Images de rappel">
    <p class="tray-h">Rappels <small>un clic : afficher · encore un : masquer</small></p>
    <div class="tray-list">
      {#each recalls as r, i (r.anchor)}
        <button
          class="thumb"
          aria-label={`Rappel ${i + 1}`}
          aria-pressed={recall === r.anchor}
          onclick={() => void toggleRecall(r.anchor)}
        >
          <img src={r.src} alt="" />
        </button>
      {/each}
      <button class="thumb add" onclick={() => void addRecall()}><ImagePlus size={18} />Ajouter</button>
    </div>
  </div>
{/if}

{#if recall && !editing && recalls.some((r) => r.anchor === recall)}
  <div class="recallbar" role="toolbar" aria-label="Rappel affiché">
    <button onclick={() => placeRecall('gauche')}>Gauche</button>
    <button onclick={() => placeRecall('centre')}>Centre</button>
    <button onclick={() => placeRecall('droite')}>Droite</button>
    <span class="sep" aria-hidden="true"></span>
    <button onclick={editRecall}><Pencil size={15} />Modifier</button>
    <button class="hide" onclick={() => void toggleRecall(null)}><EyeOff size={15} />Masquer</button>
  </div>
{/if}

{#if Editor && editing}
  <Editor
    pic={editing.pic}
    rect={() => (editing ? (layer?.anchorRect(editing.anchor) ?? null) : null)}
    onchange={updatePic}
    oncommit={commit}
    ondelete={deletePic}
    ondone={endEditing}
  />
{/if}

{#if picMsg}
  <p class="pic-toast" role="alert">
    {picMsg}<button aria-label="Fermer" onclick={() => (picMsg = '')}><X size={16} /></button>
  </p>
{:else if removed}
  <p class="pic-toast" role="status">
    Image supprimée.<button class="undo" onclick={restorePic}>Remettre</button>
  </p>
{/if}

{#if ink.page}
  <div class="pagewrap" bind:this={pageWrap}>
    <div
      class="blankpage"
      data-anchor={pageAnchor(ink.page)}
      role="img"
      aria-label={`Page blanche ${ink.page} sur ${ink.pages}`}
    ></div>
  </div>
{/if}

<canvas
  class="ink-wet"
  class:on={ink.tool !== 'none'}
  class:erase={ink.tool === 'eraser'}
  bind:this={wet}
  aria-hidden="true"
></canvas>

{#if ink.spot}
  <div
    class="spot"
    aria-hidden="true"
    style:background={`radial-gradient(circle at ${spotAt.x}px ${spotAt.y}px, transparent 0 120px, rgb(0 0 0 / 66%) 150px)`}
  ></div>
{/if}

{#if ink.page}
  <div class="pagebar" role="toolbar" aria-label="Pages blanches">
    <button
      class="pb-ic"
      aria-label="Page précédente"
      disabled={ink.page <= 1}
      onclick={() => void showPage(ink.page - 1)}
    >
      <ChevronLeft size={18} />
    </button>
    <span class="pb-n">Page {ink.page} / {ink.pages}</span>
    <button
      class="pb-ic"
      aria-label="Page suivante"
      disabled={ink.page >= ink.pages}
      onclick={() => void showPage(ink.page + 1)}
    >
      <ChevronRight size={18} />
    </button>
    <span class="pb-sep" aria-hidden="true"></span>
    <button class="pb-add" onclick={newPage} disabled={ink.pages >= LIMITS.pages}>
      <Plus size={16} />Nouvelle page
    </button>
    <button class="pb-ic" aria-label="Fermer la page" title="Fermer (W ou Échap)" onclick={() => void showPage(0)}>
      <X size={18} />
    </button>
  </div>
{/if}

<div class="inkbar" role="toolbar" aria-label="Annotations" aria-orientation="vertical" data-strokes={ink.strokes}>
  {#each TOOLS as t (t.id)}
    <button
      class="tb"
      aria-label={t.label}
      aria-pressed={ink.tool === t.id}
      title={`${t.label} (${t.key})`}
      onclick={() => (ink.tool = t.id)}
    >
      <t.icon size={18} strokeWidth={1.75} />
      <span class="lb" aria-hidden="true">{t.label}</span>
    </button>
  {/each}
  <button class="tb" aria-label="Image" title="Poser une image (I)" onclick={() => addPicture()}>
    <ImagePlus size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Image</span>
  </button>
  <button
    class="tb"
    aria-label="Rappels"
    aria-pressed={trayOpen || !!recall}
    aria-expanded={trayOpen}
    title="Images de rappel : afficher ou masquer d’un clic"
    onclick={() => {
      trayOpen = !trayOpen;
      geoOpen = false;
    }}
  >
    <Images size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Rappels</span>
  </button>
  <button
    class="tb"
    aria-label="Géométrie"
    aria-pressed={geoOpen}
    aria-expanded={geoOpen}
    title="Règle, équerre, rapporteur, compas et fond quadrillé"
    onclick={() => void toggleGeo()}
  >
    <DraftingCompass size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Géométrie</span>
  </button>
  <hr />
  <div class="grid2">
    {#each COLOR_LIST as c, i (c)}
      <button
        class="tb sw"
        aria-label={`Couleur ${i + 1}`}
        aria-pressed={ink.color === c}
        title={`Couleur ${i + 1} (${i + 1})`}
        onclick={() => setColor(c)}
      >
        <i style:background={`var(--pen${i + 1})`}></i>
      </button>
    {/each}
    <button
      class="tb sw wd"
      aria-label={`Épaisseur : ${widthName}`}
      title="Épaisseur du trait (G)"
      onclick={cycleWidth}
    >
      <i style:width={`${4 + widthIndex * 4}px`} style:height={`${4 + widthIndex * 4}px`}></i>
    </button>
  </div>
  <span class="lb sec" aria-hidden="true">Couleur · trait</span>
  <hr />
  <button class="tb" aria-label="Projecteur" aria-pressed={ink.spot} title="Projecteur (S)" onclick={toggleSpot}>
    <Flashlight size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Projecteur</span>
  </button>
  <button class="tb" aria-label="Loupe" aria-pressed={ink.zoom} title="Loupe (Z)" onclick={toggleZoom}>
    <ZoomIn size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Loupe</span>
  </button>
  <button class="tb" aria-label="Page blanche" aria-pressed={!!ink.page} title="Page blanche (W)" onclick={togglePage}>
    <File size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Page</span>
  </button>
  <hr />
  <button class="tb" aria-label="Annuler" title="Annuler (Ctrl+Z)" disabled={!ink.canUndo} onclick={undo}>
    <Undo size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Annuler</span>
  </button>
  <button class="tb" aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)" disabled={!ink.canRedo} onclick={redo}>
    <Redo size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Rétablir</span>
  </button>
  <button
    class="tb"
    aria-label="Effacer les annotations"
    title="Effacer les annotations (C), Ctrl+Z pour revenir"
    disabled={!ink.strokes}
    onclick={clearAll}
  >
    <Trash size={18} strokeWidth={1.75} />
    <span class="lb" aria-hidden="true">Effacer</span>
  </button>
</div>

{#if Geo && stage && col}
  <Geo
    open={geoOpen}
    create={() => void openFigure()}
    {stage}
    {col}
    fond={ink.fond}
    onfond={setFond}
    onpen={() => (ink.tool = 'pen')}
    onguide={(g) => (guideFn = g)}
    {arc}
  />
{/if}

{#if Atelier && figureLine !== null}
  <Atelier
    bind:this={workshop}
    line={figureLine}
    close={(line) => {
      figureLine = null;
      if (line) onfigure(line);
    }}
  />
{/if}
{#if ink.saveError}<p class="ink-err" role="alert">{ink.saveError}</p>{/if}

<style>
  .recallwrap {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }
  .recall {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--bg, #0b1210) 55%, transparent);
  }
  .tray {
    position: absolute;
    right: 84px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 7;
    width: 236px;
    max-height: 70%;
    overflow: auto;
    padding: 10px;
    border-radius: 12px;
    background: var(--raise);
    box-shadow: var(--shadow-pop);
  }
  .tray-h {
    margin: 0 0 8px;
    font-weight: 650;
    font-size: 14px;
    display: grid;
  }
  .tray-h small {
    font-weight: 400;
    font-size: 12px;
    color: var(--mute);
  }
  .tray-list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .thumb {
    height: 72px;
    padding: 0;
    border: 2px solid transparent;
    border-radius: 9px;
    overflow: hidden;
    background: var(--fill);
    color: var(--ink2);
    cursor: pointer;
    font: inherit;
    font-size: 12px;
  }
  .thumb[aria-pressed='true'] {
    border-color: var(--acc);
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .thumb.add {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 2px;
    border: 1px dashed var(--hair);
  }
  .recallbar {
    position: absolute;
    left: 50%;
    top: 12px;
    transform: translateX(-50%);
    z-index: 7;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 10px;
    background: var(--raise);
    box-shadow: var(--shadow-pop);
  }
  .recallbar button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .recallbar button:hover {
    background: var(--fill);
  }
  .recallbar .hide {
    background: var(--fill);
  }
  .recallbar .sep {
    width: 1px;
    height: 20px;
    background: var(--hair);
    margin: 0 2px;
  }
  .pic-file {
    position: fixed;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
    left: -10px;
    top: -10px;
  }
  .pic-toast {
    position: fixed;
    left: 50%;
    bottom: 96px;
    transform: translateX(-50%);
    z-index: 31;
    margin: 0;
    padding: 8px 8px 8px 16px;
    border-radius: 10px;
    background: var(--raise);
    color: var(--ink);
    box-shadow: var(--shadow-pop);
    display: flex;
    gap: 10px;
    align-items: center;
    font-size: 14px;
  }
  .pic-toast button {
    display: grid;
    place-items: center;
    min-width: 30px;
    height: 30px;
    padding: 0 10px;
    border: 0;
    border-radius: 8px;
    background: var(--fill);
    cursor: pointer;
    color: var(--ink);
    font: inherit;
    font-weight: 600;
  }
  canvas {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
  }
  .ink-dry {
    z-index: 2;
  }
  .ink-wet {
    z-index: 4;
  }
  .ink-wet.on {
    pointer-events: auto;
    touch-action: none;
    cursor: crosshair;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .ink-wet.on.erase {
    cursor: cell;
  }
  .pagewrap {
    position: absolute;
    inset: 0;
    z-index: 1;
    padding: 56px 16px 16px;
    background: var(--bg);
  }
  .blankpage {
    height: 100%;
    border-radius: 18px;
    border: 1px solid color-mix(in srgb, var(--ink) 10%, transparent);
    background-color: color-mix(in srgb, var(--ink) 2%, transparent);
    background-image:
      linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
    background-size: 26px 26px;
  }
  .pagebar {
    position: absolute;
    left: 50%;
    top: 10px;
    translate: -50% 0;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--chrome) 82%, transparent);
    backdrop-filter: blur(20px) saturate(160%);
    box-shadow: var(--shadow-pop);
    font-size: 13px;
    font-weight: 600;
    color: var(--ink2);
    white-space: nowrap;
  }
  .pagebar button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--ink);
    font-weight: 600;
    cursor: pointer;
  }
  .pagebar button:hover:not(:disabled) {
    background: var(--fill);
  }
  .pagebar button:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .pb-ic {
    width: 36px;
  }
  .pb-n {
    padding: 0 6px;
    font-variant-numeric: tabular-nums;
  }
  .pb-sep {
    width: 1px;
    height: 20px;
    margin: 0 4px;
    background: var(--hair);
  }
  .pagebar .pb-add {
    padding: 0 14px 0 10px;
    background: var(--acc);
    color: var(--acc-ink);
  }
  .pagebar .pb-add:hover:not(:disabled) {
    background: color-mix(in srgb, var(--acc) 88%, var(--ink));
  }
  .spot {
    position: absolute;
    inset: 0;
    z-index: 5;
    pointer-events: none;
  }
  .inkbar {
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 6;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    width: 64px;
    padding: 6px 4px;
    max-height: calc(100% - 20px);
    overflow: auto;
    scrollbar-width: none;
    border-radius: 12px;
    background: color-mix(in srgb, var(--chrome) 92%, transparent);
    backdrop-filter: blur(20px) saturate(160%);
    box-shadow:
      0 8px 24px rgb(0 0 0 / 18%),
      0 0 0 1px var(--hair);
  }
  .inkbar hr {
    align-self: stretch;
    border: 0;
    border-top: 1px solid var(--hair);
    margin: 4px 6px;
  }
  .tb {
    width: 56px;
    min-height: 42px;
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 4px 0 3px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--mute);
    cursor: pointer;
  }
  .tb:hover:not(:disabled) {
    color: var(--ink);
    background: var(--fill);
  }
  .tb[aria-pressed='true'] {
    background: color-mix(in srgb, var(--acc) 16%, transparent);
    color: var(--acc);
  }
  .tb:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .lb {
    font-size: 9.5px;
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .lb.sec {
    margin: 1px 0 2px;
    color: var(--mute);
    font-size: 9px;
    font-weight: 500;
  }
  .grid2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
  }
  .grid2 .tb {
    width: 27px;
    min-height: 30px;
    padding: 0;
  }
  .tb i {
    display: block;
    border-radius: 50%;
  }
  .sw i {
    width: 16px;
    height: 16px;
    box-shadow: 0 0 0 1px var(--hair);
  }
  .sw[aria-pressed='true'] {
    background: none;
  }
  .sw[aria-pressed='true'] i {
    box-shadow:
      0 0 0 2px var(--chrome),
      0 0 0 3.5px var(--ink2);
  }
  .wd i {
    background: currentColor;
  }
  .ink-err {
    position: absolute;
    left: 50%;
    bottom: 12px;
    transform: translateX(-50%);
    z-index: 6;
    margin: 0;
    padding: 8px 14px;
    border-radius: 10px;
    background: var(--chrome);
    color: var(--warn);
    font-size: 14px;
    box-shadow: 0 0 0 1px var(--line);
  }
  @media (max-width: 720px) {
    .inkbar {
      right: 8px;
    }
  }
</style>
