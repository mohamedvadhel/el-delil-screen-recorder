<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import type { Lesson } from '../core';
  import { InkLayer } from '../ink/layer';
  import {
    DEFAULT_SHEET_HEIGHT,
    LIMITS,
    inkToJSON,
    pageAnchor,
    sheetAnchor,
    type InkColor,
    type InkJSON,
    type Sheet,
    type Tool,
    type WidthId
  } from '../ink/model';
  import { InkStore, type Change } from '../ink/store';
  import { renderSheet, renderSheetToggle } from '../render/dom';
  import { ChevronLeft, ChevronRight, Plus, X } from './icons';
  import { ink, loadInk, loadInkPrefs, saveInk, saveInkPrefs } from './ink.svelte';

  interface Props {
    stage: HTMLElement | undefined;
    col: HTMLElement | undefined;
    lesson: Lesson;
    /** Identifiant du cours dans la bibliothèque : clé de ses annotations. */
    lessonId: string;
    /** Étape en cours (-1 avant le début) : cible de la touche B. */
    step: number;
    skin: string;
  }
  const { stage, col, lesson, lessonId, step, skin }: Props = $props();

  let dry: HTMLCanvasElement | undefined = $state();
  let wet: HTMLCanvasElement | undefined = $state();
  let pageWrap: HTMLElement | undefined = $state();
  let layer: InkLayer | null = null;
  let store = new InkStore();
  // état interne non réactif : le DOM des brouillons est mis à jour à la main
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  let sheets = new Map<string, Sheet>();
  let current = '';
  /** Les annotations du cours courant sont chargées : on peut les enregistrer. */
  let loaded = false;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const pointer = { x: -1, y: -1 };
  let spotAt = $state({ x: -1000, y: -1000 });

  const TOOLS: { id: Tool; label: string; key: string }[] = [
    { id: 'none', label: 'Pointeur', key: 'V' },
    { id: 'pen', label: 'Stylo', key: 'D' },
    { id: 'hl', label: 'Surligneur', key: 'H' },
    { id: 'arrow', label: 'Flèche', key: 'A' },
    { id: 'ellipse', label: 'Cercle', key: 'O' },
    { id: 'rect', label: 'Cadre', key: 'Q' },
    { id: 'eraser', label: 'Gomme', key: 'E' },
    { id: 'laser', label: 'Laser', key: 'L' }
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
      onCommit: commit
    });
    layer = l;
    untrack(readColors);
    return () => {
      l.destroy();
      layer = null;
    };
  });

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
    loaded = true;
    store = new InkStore(d.anchors);
    sheets = d.sheets;
    ink.pages = Math.max(d.pages, ink.pages);
    ink.page = Math.min(ink.page, ink.pages);
    if (changed) commit();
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
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);
  }

  function flush(): void {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (!current || !loaded) return;
    const id = current;
    void saveInk(id, { anchors: store.snapshot(), sheets, pages: ink.pages }).then((e) => (ink.saveError = e));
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
    return loaded ? inkToJSON({ anchors: store.snapshot(), sheets, pages: ink.pages }) : null;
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

  /* ---------- raccourcis ---------- */

  /** Raccourcis des annotations ; renvoie true si la touche a été utilisée. */
  export function key(e: KeyboardEvent): boolean {
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (e.altKey) return false;
      if (k === 'z' && !e.shiftKey) undo();
      else if ((k === 'z' && e.shiftKey) || k === 'y') redo();
      else return false;
      return true;
    }
    if (e.altKey) return false;
    if (k === 'escape') {
      if (ink.page) void showPage(0);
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
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#if t.id === 'none'}
          <path d="M6 3l12 9-5.5 1 3 6-2.5 1.2-3-6L6 18z" />
        {:else if t.id === 'pen'}
          <path d="M4 20l1.2-4.5L16 4.7a2 2 0 0 1 2.8 0l.5.5a2 2 0 0 1 0 2.8L8.5 18.8z" />
        {:else if t.id === 'hl'}
          <path d="M9 4h6v7l-1.5 2v4h-3v-4L9 11zM6 21h12" />
        {:else if t.id === 'arrow'}
          <path d="M5 19L19 5M10 5h9v9" />
        {:else if t.id === 'ellipse'}
          <ellipse cx="12" cy="12" rx="8.5" ry="6.5" />
        {:else if t.id === 'rect'}
          <rect x="4" y="6" width="16" height="12" rx="1.5" />
        {:else if t.id === 'eraser'}
          <path d="M8 20h12M4.5 14.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 18H8z" />
        {:else}
          <circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
        {/if}
      </svg>
    </button>
  {/each}
  <hr />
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
  <button class="tb wd" aria-label={`Épaisseur : ${widthName}`} title="Épaisseur du trait (G)" onclick={cycleWidth}>
    <i style:width={`${4 + widthIndex * 4}px`} style:height={`${4 + widthIndex * 4}px`}></i>
  </button>
  <hr />
  <button class="tb" aria-label="Projecteur" aria-pressed={ink.spot} title="Projecteur (S)" onclick={toggleSpot}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" /><path d="M3 3l3 3M21 3l-3 3" /></svg>
  </button>
  <button class="tb" aria-label="Loupe" aria-pressed={ink.zoom} title="Loupe (Z)" onclick={toggleZoom}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M8 10.5h5M10.5 8v5" />
    </svg>
  </button>
  <button class="tb" aria-label="Page blanche" aria-pressed={!!ink.page} title="Page blanche (W)" onclick={togglePage}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4" /></svg>
  </button>
  <hr />
  <button class="tb" aria-label="Annuler" title="Annuler (Ctrl+Z)" disabled={!ink.canUndo} onclick={undo}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12" /></svg>
  </button>
  <button class="tb" aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)" disabled={!ink.canRedo} onclick={redo}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12" /></svg>
  </button>
  <button
    class="tb"
    aria-label="Effacer les annotations"
    title="Effacer les annotations (C), Ctrl+Z pour revenir"
    disabled={!ink.strokes}
    onclick={clearAll}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg>
  </button>
</div>

{#if ink.saveError}<p class="ink-err" role="alert">{ink.saveError}</p>{/if}

<style>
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
    border-radius: 99px;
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
    border-radius: 99px;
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
    right: 18px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 6;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 5px;
    max-height: calc(100% - 20px);
    overflow: auto;
    scrollbar-width: none;
    border-radius: 14px;
    background: color-mix(in srgb, var(--chrome) 90%, transparent);
    box-shadow:
      0 8px 24px rgb(0 0 0 / 25%),
      0 0 0 1px var(--line);
  }
  .inkbar hr {
    border: 0;
    border-top: 1px solid var(--line);
    margin: 3px 4px;
  }
  .tb {
    width: 38px;
    height: 33px;
    flex: none;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 9px;
    background: none;
    color: var(--mute);
    cursor: pointer;
  }
  .tb:hover {
    color: var(--ink);
    background: var(--soft);
  }
  .tb[aria-pressed='true'] {
    background: color-mix(in srgb, var(--acc) 20%, transparent);
    color: var(--acc);
  }
  .tb:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .tb svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .tb i {
    display: block;
    border-radius: 50%;
  }
  .sw i {
    width: 18px;
    height: 18px;
    box-shadow: 0 0 0 1px var(--line);
  }
  .sw[aria-pressed='true'] i {
    box-shadow:
      0 0 0 2px var(--chrome),
      0 0 0 4px currentColor;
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
    .tb {
      width: 34px;
      height: 32px;
    }
  }
</style>
