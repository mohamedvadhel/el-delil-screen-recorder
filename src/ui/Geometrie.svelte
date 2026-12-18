<script lang="ts">
  /**
   * Instruments de géométrie (chargé à la première ouverture) : panneau, règle, équerre, rapporteur,
   * compas et fond du tableau. Les instruments sont dessinés au-dessus du tableau, donc visibles dans la vidéo.
   */
  import type { Component } from 'svelte';
  import {
    GuidedStroke,
    PROTRACTOR_R,
    RULER,
    SQUARE,
    UNIT,
    edges,
    local,
    magnet,
    nearestEdge,
    roundAngle,
    type Edge,
    type Instrument,
    type InstrumentKind
  } from '../ink/instruments';
  import type { Vec } from '../ink/geometry';
  import type { Guided } from '../ink/layer';
  import { DraftingCompass, Gauge, Ruler, TriangleRight } from './icons';

  type Fond = '' | 'quad' | 'points';
  interface Props {
    /** Panneau ouvert. */
    open: boolean;
    create: () => void;
    /** Le tableau (qui défile) : repère des instruments et emplacement de départ. */
    stage: HTMLElement;
    /** Contenu du tableau : on y cherche les points des figures (aimantation). */
    col: HTMLElement;
    fond: Fond;
    onfond: (f: Fond) => void;
    /** Un instrument est posé : le stylo est choisi. */
    onpen: () => void;
    /** Donne au calque d'annotation la fonction qui commence un trait guidé (null : aucun instrument). */
    onguide: (g: ((x: number, y: number) => Guided | null) | null) => void;
    /** Tracé à la mine du compas, par le calque d'annotation (coordonnées de l'écran). */
    arc: {
      start: (g: Guided, x: number, y: number) => boolean;
      move: (x: number, y: number) => void;
      end: () => void;
    };
  }
  const { create, open, stage, col, fond, onfond, onpen, onguide, arc }: Props = $props();

  const list = $state<Instrument[]>([]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- composants d'icônes Lucide
  const GEO: { k: InstrumentKind; label: string; icon: Component<any> }[] = [
    { k: 'regle', label: 'Règle', icon: Ruler },
    { k: 'equerre', label: 'Équerre', icon: TriangleRight },
    { k: 'rapporteur', label: 'Rapporteur', icon: Gauge },
    { k: 'compas', label: 'Compas', icon: DraftingCompass }
  ];
  const FONDS: { id: Fond; label: string }[] = [
    { id: '', label: 'Uni' },
    { id: 'quad', label: 'Quadrillé' },
    { id: 'points', label: 'Pointé' }
  ];

  /** Coin haut gauche du tableau à l'écran : repère des instruments. */
  function origin(): Vec {
    const r = stage.parentElement?.getBoundingClientRect();
    return [r?.left ?? 0, r?.top ?? 0];
  }

  /** Points des figures affichées, en pixels de l'écran. */
  function points(): Vec[] {
    const out: Vec[] = [];
    for (const el of col.querySelectorAll('.fg-pt')) {
      const r = el.getBoundingClientRect();
      if (r.width) out.push([r.left + r.width / 2, r.top + r.height / 2]);
    }
    return out;
  }

  /** Trait guidé si (x, y) est près d'un bord d'instrument. */
  function guide(x: number, y: number): Guided | null {
    const [ox, oy] = origin();
    const tr = (p: Vec): Vec => [p[0] + ox, p[1] + oy];
    const all = list
      .flatMap((i) => edges(i))
      .map((e): Edge => (e.k === 'line' ? { k: 'line', a: tr(e.a), b: tr(e.b) } : { ...e, c: tr(e.c) }));
    const e = nearestEdge(all, [x, y]);
    return e ? new GuidedStroke(e, [x, y], points()) : null;
  }

  $effect(() => {
    onguide(list.length ? guide : null);
  });
  $effect(() => () => onguide(null));

  function toggle(k: InstrumentKind): void {
    const at = list.findIndex((i) => i.k === k);
    if (at >= 0) {
      list.splice(at, 1);
      return;
    }
    const r = stage.getBoundingClientRect();
    const [ox, oy] = origin();
    const cx = r.left - ox + r.width / 2 - 40;
    const cy = r.top - oy + r.height / 2;
    const place: Record<InstrumentKind, Instrument> = {
      // posés côte à côte, pour ne pas se chevaucher
      regle: { k, x: cx - RULER.len / 2, y: cy - 150, a: 0, r: 0 },
      equerre: { k, x: cx - SQUARE.a - 20, y: cy + 150, a: 0, r: 0 },
      rapporteur: { k, x: cx + PROTRACTOR_R + 30, y: cy + 150, a: 0, r: 0 },
      compas: { k, x: cx - 1.5 * UNIT, y: cy, a: 0, r: 3 * UNIT }
    };
    list.push(place[k]);
    onpen();
  }

  type Drag =
    | { k: 'move'; i: Instrument; dx: number; dy: number }
    | { k: 'rotate'; i: Instrument; base: number; a0: number }
    | { k: 'spread'; i: Instrument }
    | { k: 'draw'; i: Instrument; off: number };
  let drag: Drag | null = null;
  let hint = $state<{ x: number; y: number; text: string } | null>(null);

  const deg = (r: number): number => (r * 180) / Math.PI;
  const rad = (d: number): number => (d * Math.PI) / 180;

  /** Pointeur en pixels du tableau. */
  function at(e: PointerEvent): Vec {
    const [ox, oy] = origin();
    return [e.clientX - ox, e.clientY - oy];
  }
  /** Points de la figure en pixels du tableau. */
  function figPoints(): Vec[] {
    const [ox, oy] = origin();
    return points().map(([x, y]) => [x - ox, y - oy]);
  }

  function start(e: PointerEvent, d: Drag): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = d;
    if (d.k === 'draw') {
      const [ox, oy] = origin();
      const c: Vec = [d.i.x + ox, d.i.y + oy];
      const t = rad(d.i.a);
      const tip: Vec = [c[0] + d.i.r * Math.cos(t), c[1] + d.i.r * Math.sin(t)];
      const g = new GuidedStroke({ k: 'arc', c, r: d.i.r, a0: t, a1: t + 2 * Math.PI }, tip, points());
      if (!arc.start(g, tip[0], tip[1])) drag = null;
    }
  }

  function onMove(e: PointerEvent): void {
    const d = drag;
    if (!d) return;
    const p = at(e);
    const i = d.i;
    switch (d.k) {
      case 'move': {
        let q: Vec = [p[0] - d.dx, p[1] - d.dy];
        // pointe du compas et centre du rapporteur : aimantés sur les points de la figure
        if (i.k === 'compas' || i.k === 'rapporteur') q = magnet(figPoints(), q) ?? q;
        i.x = q[0];
        i.y = q[1];
        break;
      }
      case 'rotate': {
        i.a = roundAngle(d.a0 + deg(Math.atan2(p[1] - i.y, p[0] - i.x)) - d.base);
        hint = { x: p[0], y: p[1] - 28, text: `${Math.round((360 - i.a) % 360)}°` };
        break;
      }
      case 'spread': {
        // la mine se pose sur un point de la figure s'il est proche : rayon exact
        const q = magnet(figPoints(), p) ?? p;
        i.r = Math.max(UNIT / 2, Math.min(16 * UNIT, Math.hypot(q[0] - i.x, q[1] - i.y)));
        i.a = deg(Math.atan2(q[1] - i.y, q[0] - i.x));
        hint = { x: p[0], y: p[1] - 28, text: `r = ${(i.r / UNIT).toFixed(1).replace('.', ',')} carreaux` };
        break;
      }
      case 'draw': {
        // la tête tourne autour de la pointe : la mine suit, l'arc avec elle
        i.a = deg(Math.atan2(p[1] - i.y, p[0] - i.x)) - d.off;
        const [ox, oy] = origin();
        const tip = local(i, i.r, 0);
        arc.move(tip[0] + ox, tip[1] + oy);
        break;
      }
    }
  }

  function onUp(): void {
    if (drag?.k === 'draw') arc.end();
    drag = null;
    hint = null;
  }

  function moveStart(e: PointerEvent, i: Instrument): void {
    const p = at(e);
    start(e, { k: 'move', i, dx: p[0] - i.x, dy: p[1] - i.y });
  }
  function rotateStart(e: PointerEvent, i: Instrument): void {
    const p = at(e);
    start(e, { k: 'rotate', i, base: deg(Math.atan2(p[1] - i.y, p[0] - i.x)), a0: i.a });
  }

  /* graduations */
  const rulerTicks = Array.from({ length: (RULER.len / UNIT) * 4 + 1 }, (_, k) => k);
  const squareTicksA = Array.from({ length: (SQUARE.a / UNIT) * 4 - 3 }, (_, k) => k);
  const squareTicksB = Array.from({ length: (SQUARE.b / UNIT) * 4 - 3 }, (_, k) => k);
  const protTicks = Array.from({ length: 37 }, (_, k) => k * 5);
  const tickLen = (k: number): number => (k % 4 === 0 ? 16 : k % 2 === 0 ? 10 : 6);

  /** Charnière du compas : au-dessus du milieu des deux pointes. */
  const hinge = (i: Instrument): Vec => {
    const h = Math.max(70, i.r * 0.75);
    return local(i, i.r / 2, -h);
  };
</script>

{#if open}
  <div class="tray geo" role="dialog" aria-label="Géométrie">
    <p class="tray-h">Instruments <small>glisser pour déplacer · ↻ pour tourner · le stylo suit les bords</small></p>
    <div class="geo-list">
      {#each GEO as g (g.k)}
        <button aria-pressed={list.some((i) => i.k === g.k)} onclick={() => toggle(g.k)}>
          <g.icon size={18} strokeWidth={1.75} />{g.label}
        </button>
      {/each}
    </div>
    <div class="geo-list"><button onclick={create}>Atelier 3D</button></div>
    <p class="tray-h">Fond du tableau</p>
    <div class="geo-list">
      {#each FONDS as f (f.id)}
        <button aria-pressed={fond === f.id} onclick={() => onfond(f.id)}>{f.label}</button>
      {/each}
    </div>
  </div>
{/if}

<svg class="instruments" aria-hidden="true">
  {#each list as i (i.k)}
    {#if i.k === 'regle'}
      <g transform={`translate(${i.x} ${i.y}) rotate(${i.a})`}>
        <rect
          class="body"
          width={RULER.len}
          height={RULER.h}
          rx="6"
          role="presentation"
          onpointerdown={(e) => moveStart(e, i)}
        />
        {#each rulerTicks as k (k)}
          <line x1={k * (UNIT / 4)} y1="0" x2={k * (UNIT / 4)} y2={tickLen(k)} />
          {#if k % 4 === 0}<text x={k * (UNIT / 4)} y="30">{k / 4}</text>{/if}
        {/each}
        <circle
          class="knob"
          cx={RULER.len - 24}
          cy={RULER.h / 2 + 8}
          r="13"
          role="presentation"
          onpointerdown={(e) => rotateStart(e, i)}
        />
        <text class="knob-t" x={RULER.len - 24} y={RULER.h / 2 + 13}>↻</text>
      </g>
    {:else if i.k === 'equerre'}
      <g transform={`translate(${i.x} ${i.y}) rotate(${i.a})`}>
        <polygon
          class="body"
          points={`0,0 ${SQUARE.a},0 0,${-SQUARE.b}`}
          role="presentation"
          onpointerdown={(e) => moveStart(e, i)}
        />
        <path d="M0 -18 H18 V0" />
        {#each squareTicksA as k (k)}
          <line x1={k * (UNIT / 4)} y1="0" x2={k * (UNIT / 4)} y2={-tickLen(k)} />
          {#if k % 4 === 0 && k}<text x={k * (UNIT / 4)} y="-22">{k / 4}</text>{/if}
        {/each}
        {#each squareTicksB as k (k)}
          <line x1="0" y1={-k * (UNIT / 4)} x2={tickLen(k)} y2={-k * (UNIT / 4)} />
          {#if k % 4 === 0 && k}<text x="26" y={-k * (UNIT / 4) + 5}>{k / 4}</text>{/if}
        {/each}
        <circle
          class="knob"
          cx={SQUARE.a * 0.32}
          cy={-SQUARE.b * 0.3}
          r="13"
          role="presentation"
          onpointerdown={(e) => rotateStart(e, i)}
        />
        <text class="knob-t" x={SQUARE.a * 0.32} y={-SQUARE.b * 0.3 + 5}>↻</text>
      </g>
    {:else if i.k === 'rapporteur'}
      <g transform={`translate(${i.x} ${i.y}) rotate(${i.a})`}>
        <path
          class="body"
          d={`M${-PROTRACTOR_R} 0 A${PROTRACTOR_R} ${PROTRACTOR_R} 0 0 1 ${PROTRACTOR_R} 0 Z`}
          role="presentation"
          onpointerdown={(e) => moveStart(e, i)}
        />
        {#each protTicks as d (d)}
          {@const c = Math.cos(rad(d))}
          {@const s = -Math.sin(rad(d))}
          {@const L = d % 30 === 0 ? 18 : d % 10 === 0 ? 12 : 7}
          <line x1={c * PROTRACTOR_R} y1={s * PROTRACTOR_R} x2={c * (PROTRACTOR_R - L)} y2={s * (PROTRACTOR_R - L)} />
          {#if d % 30 === 0}
            <text x={c * (PROTRACTOR_R - 32)} y={s * (PROTRACTOR_R - 32) + 5}>{d}</text>
          {/if}
        {/each}
        <path d="M-10 0 H10 M0 -10 V0" />
        <circle
          class="knob"
          cx="0"
          cy={-PROTRACTOR_R * 0.42}
          r="13"
          role="presentation"
          onpointerdown={(e) => rotateStart(e, i)}
        />
        <text class="knob-t" x="0" y={-PROTRACTOR_R * 0.42 + 5}>↻</text>
      </g>
    {:else}
      {@const tip = local(i, i.r, 0)}
      {@const hg = hinge(i)}
      <g class="compas">
        <line class="leg" x1={i.x} y1={i.y} x2={hg[0]} y2={hg[1]} />
        <line class="leg" x1={tip[0]} y1={tip[1]} x2={hg[0]} y2={hg[1]} />
        <circle class="knob pointe" cx={i.x} cy={i.y} r="9" role="presentation" onpointerdown={(e) => moveStart(e, i)}>
          <title>Pointe : déplacer le compas</title>
        </circle>
        <circle
          class="knob mine"
          cx={tip[0]}
          cy={tip[1]}
          r="9"
          role="presentation"
          onpointerdown={(e) => start(e, { k: 'spread', i })}
        >
          <title>Mine : régler l’écartement</title>
        </circle>
        <circle
          class="knob tete"
          cx={hg[0]}
          cy={hg[1]}
          r="14"
          role="presentation"
          onpointerdown={(e) => {
            const p = at(e);
            start(e, { k: 'draw', i, off: deg(Math.atan2(p[1] - i.y, p[0] - i.x)) - i.a });
          }}
        >
          <title>Tête : tourner pour tracer</title>
        </circle>
        <text class="knob-t" x={hg[0]} y={hg[1] + 5}>↻</text>
      </g>
    {/if}
  {/each}
  {#if hint}<text class="hint" x={hint.x} y={hint.y}>{hint.text}</text>{/if}
</svg>

<svelte:window onpointermove={onMove} onpointerup={onUp} onpointercancel={onUp} />

<style>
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
  .geo-list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-bottom: 8px;
  }
  .geo-list button {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 10px;
    border: 2px solid transparent;
    border-radius: 9px;
    background: var(--fill);
    color: var(--ink2);
    cursor: pointer;
    font: inherit;
    font-size: 13px;
  }
  .geo-list button[aria-pressed='true'] {
    border-color: var(--acc);
    color: var(--ink);
  }
  .instruments {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 5;
    pointer-events: none;
    overflow: visible;
    color: var(--ink);
  }
  .body {
    fill: color-mix(in srgb, var(--ink) 9%, transparent);
    stroke: color-mix(in srgb, var(--ink) 55%, transparent);
    stroke-width: 1.2;
    pointer-events: auto;
    cursor: move;
    touch-action: none;
  }
  line,
  path:not(.body) {
    stroke: color-mix(in srgb, var(--ink) 70%, transparent);
    stroke-width: 1;
    fill: none;
  }
  text {
    fill: var(--ink);
    font:
      11px system-ui,
      sans-serif;
    text-anchor: middle;
    user-select: none;
    pointer-events: none;
  }
  .knob {
    fill: color-mix(in srgb, var(--acc) 30%, transparent);
    stroke: var(--acc);
    stroke-width: 1.5;
    pointer-events: auto;
    cursor: grab;
    touch-action: none;
  }
  .knob-t {
    font-size: 15px;
    fill: var(--ink);
  }
  .leg {
    stroke: color-mix(in srgb, var(--ink) 75%, transparent);
    stroke-width: 5;
    stroke-linecap: round;
  }
  .pointe {
    cursor: move;
  }
  .mine {
    fill: color-mix(in srgb, var(--pen1) 60%, transparent);
    stroke: var(--pen1);
  }
  .hint {
    font-size: 14px;
    font-weight: 600;
    paint-order: stroke;
    stroke: var(--bg);
    stroke-width: 4px;
  }
</style>
