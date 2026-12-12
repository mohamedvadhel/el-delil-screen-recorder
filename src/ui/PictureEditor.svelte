<script lang="ts">
  /**
   * Modification d'une image posée sur le tableau : déplacer, agrandir, pivoter (poignée ou angle
   * précis), rogner bord par bord, supprimer. Chargé à la demande.
   */
  import { onMount } from 'svelte';
  import { PICTURE_LIMITS, cropSide, normAngle, pictureSize, type Picture } from '../ink/model';
  import { Check, Crop, RotateCcw, RotateCw, Trash } from './icons';

  interface Props {
    pic: Picture;
    /** Position de l'ancre de l'image à l'écran (null si elle n'est plus affichée). */
    rect: () => DOMRect | null;
    /** Modification en cours (aperçu). */
    onchange: (p: Picture) => void;
    /** Fin d'un geste : enregistrer. */
    oncommit: () => void;
    ondelete: () => void;
    ondone: () => void;
  }
  const { pic, rect, onchange, oncommit, ondelete, ondone }: Props = $props();

  let cropping = $state(false);
  let r = $state<DOMRect | null>(null);
  let raf = 0;
  onMount(() => {
    const loop = (): void => {
      const n = rect();
      if (!n || !r || n.left !== r.left || n.top !== r.top || n.width !== r.width) r = n;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  });

  const k = $derived(r?.width ?? 1);
  const size = $derived(pictureSize(pic));
  const cx = $derived((r?.left ?? 0) + pic.x * k);
  const cy = $derived((r?.top ?? 0) + pic.y * k);
  const wpx = $derived(size.w * k);
  const hpx = $derived(size.h * k);
  // barre d'outils sous l'image, quelle que soit sa rotation
  const reach = $derived(
    (Math.abs(Math.sin((pic.rot * Math.PI) / 180)) * wpx + Math.abs(Math.cos((pic.rot * Math.PI) / 180)) * hpx) / 2
  );
  const barTop = $derived(Math.min(window.innerHeight - 64, Math.max(8, cy + reach + 16)));

  type Drag = { k: 'move' } | { k: 'scale'; d0: number } | { k: 'rotate' } | { k: 'crop'; sides: (0 | 1 | 2 | 3)[] };
  let drag: { g: Drag; id: number; x: number; y: number; p0: Picture } | null = null;

  function begin(e: PointerEvent, g: Drag): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { g, id: e.pointerId, x: e.clientX, y: e.clientY, p0: pic };
  }

  function startScale(e: PointerEvent): void {
    begin(e, { k: 'scale', d0: Math.max(4, Math.hypot(e.clientX - cx, e.clientY - cy)) });
  }

  function move(e: PointerEvent): void {
    if (!drag || drag.id !== e.pointerId) return;
    const { g, p0 } = drag;
    const dx = (e.clientX - drag.x) / k;
    const dy = (e.clientY - drag.y) / k;
    if (g.k === 'move') onchange({ ...p0, x: p0.x + dx, y: p0.y + dy });
    else if (g.k === 'scale') {
      const f = Math.hypot(e.clientX - cx, e.clientY - cy) / g.d0;
      const w = Math.min(PICTURE_LIMITS.w[1], Math.max(PICTURE_LIMITS.w[0], p0.w * f));
      onchange({ ...p0, w });
    } else if (g.k === 'rotate') {
      let a = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
      const step = e.shiftKey ? 15 : 90;
      const near = Math.round(a / step) * step;
      if (e.shiftKey || Math.abs(a - near) < 4) a = near;
      onchange({ ...p0, rot: normAngle(a) });
    } else {
      // déplacement dans le repère de l'image (tournée)
      const t = (-p0.rot * Math.PI) / 180;
      const lx = dx * Math.cos(t) - dy * Math.sin(t);
      const ly = dx * Math.sin(t) + dy * Math.cos(t);
      let p = p0;
      for (const s of g.sides) p = cropSide(p, s, s === 0 ? lx : s === 1 ? ly : s === 2 ? -lx : -ly);
      onchange(p);
    }
  }

  function end(e: PointerEvent): void {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    oncommit();
  }

  function rotateBy(d: number): void {
    onchange({ ...pic, rot: normAngle(pic.rot + d) });
    oncommit();
  }
  function setAngle(v: string): void {
    const a = Number(v.replace(',', '.'));
    if (!Number.isFinite(a)) return;
    onchange({ ...pic, rot: normAngle(a) });
    oncommit();
  }
  function uncrop(): void {
    // retour à l'image entière, au même endroit
    let p = pic;
    for (const s of [0, 1, 2, 3] as const) p = cropSide(p, s, -10);
    onchange(p);
    oncommit();
  }

  const CORNERS: { c: string; sides: (0 | 1 | 2 | 3)[] }[] = [
    { c: 'tl', sides: [0, 1] },
    { c: 'tr', sides: [2, 1] },
    { c: 'br', sides: [2, 3] },
    { c: 'bl', sides: [0, 3] }
  ];
  const EDGES: { c: string; side: 0 | 1 | 2 | 3 }[] = [
    { c: 'l', side: 0 },
    { c: 't', side: 1 },
    { c: 'r', side: 2 },
    { c: 'b', side: 3 }
  ];
  const cropped = $derived(pic.crop.some((v) => v > 0.0005));
</script>

<!-- fond : un clic à côté termine la modification -->
<div class="veil" role="presentation" onpointerdown={ondone}></div>

{#if r}
  <div
    class="pe"
    class:cropping
    role="application"
    aria-label="Image sélectionnée : glisser pour déplacer"
    style:left={`${cx}px`}
    style:top={`${cy}px`}
    style:width={`${wpx}px`}
    style:height={`${hpx}px`}
    style:transform={`translate(-50%, -50%) rotate(${pic.rot}deg)`}
    onpointerdown={(e) => begin(e, { k: 'move' })}
    onpointermove={move}
    onpointerup={end}
    onpointercancel={end}
  >
    {#if cropping}
      <img
        class="ghost"
        src={pic.src}
        alt=""
        style:width={`${pic.w * k}px`}
        style:height={`${pic.w * pic.ratio * k}px`}
        style:left={`${-pic.crop[0] * pic.w * k}px`}
        style:top={`${-pic.crop[1] * pic.w * pic.ratio * k}px`}
      />
      {#each EDGES as h (h.c)}
        <span class="h edge {h.c}" role="presentation" onpointerdown={(e) => begin(e, { k: 'crop', sides: [h.side] })}
        ></span>
      {/each}
      {#each CORNERS as h (h.c)}
        <span
          class="h corner crop {h.c}"
          role="presentation"
          onpointerdown={(e) => begin(e, { k: 'crop', sides: h.sides })}
        ></span>
      {/each}
    {:else}
      {#each CORNERS as h (h.c)}
        <span class="h corner {h.c}" role="presentation" aria-label="Agrandir ou réduire" onpointerdown={startScale}
        ></span>
      {/each}
      <span
        class="rot"
        role="presentation"
        aria-label="Pivoter"
        title="Pivoter (Maj : par pas de 15°)"
        onpointerdown={(e) => begin(e, { k: 'rotate' })}
      >
        <RotateCw size={14} />
      </span>
    {/if}
  </div>

  <div
    class="pbar"
    role="toolbar"
    aria-label="Modifier l’image"
    style:left={`${Math.min(window.innerWidth - 8, Math.max(8, cx))}px`}
    style:top={`${barTop}px`}
  >
    <button class:on={cropping} aria-pressed={cropping} onclick={() => (cropping = !cropping)}>
      <Crop size={16} />{cropping ? 'Fin du rognage' : 'Rogner'}
    </button>
    {#if cropping && cropped}<button onclick={uncrop}>Image entière</button>{/if}
    <span class="sep" aria-hidden="true"></span>
    <button aria-label="Pivoter de 90° à gauche" title="−90°" onclick={() => rotateBy(-90)}>
      <RotateCcw size={16} />
    </button>
    <label class="ang">
      <span class="vh">Angle en degrés</span>
      <input
        type="number"
        step="1"
        min="-180"
        max="180"
        value={pic.rot}
        aria-label="Angle"
        onchange={(e) => setAngle(e.currentTarget.value)}
      />°
    </label>
    <button aria-label="Pivoter de 90° à droite" title="+90°" onclick={() => rotateBy(90)}>
      <RotateCw size={16} />
    </button>
    <span class="sep" aria-hidden="true"></span>
    <button class="del" onclick={ondelete}><Trash size={16} />Supprimer</button>
    <button class="ok" onclick={ondone}><Check size={16} />Terminé</button>
  </div>
{/if}

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 28;
    background: transparent;
  }
  .pe {
    position: fixed;
    z-index: 29;
    box-sizing: border-box;
    outline: 2px solid var(--acc);
    outline-offset: 0;
    cursor: move;
    touch-action: none;
  }
  .pe.cropping {
    outline-style: dashed;
  }
  .ghost {
    position: absolute;
    max-width: none;
    opacity: 0.28;
    pointer-events: none;
    user-select: none;
  }
  .h {
    position: absolute;
    width: 16px;
    height: 16px;
    margin: -8px 0 0 -8px;
    border-radius: 50%;
    background: #fff;
    border: 2px solid var(--acc);
    box-shadow: 0 1px 4px rgb(0 0 0 / 35%);
    touch-action: none;
  }
  /* zone de prise plus large au doigt */
  .h::after {
    content: '';
    position: absolute;
    inset: -12px;
  }
  .corner.tl {
    left: 0;
    top: 0;
    cursor: nwse-resize;
  }
  .corner.tr {
    left: 100%;
    top: 0;
    cursor: nesw-resize;
  }
  .corner.br {
    left: 100%;
    top: 100%;
    cursor: nwse-resize;
  }
  .corner.bl {
    left: 0;
    top: 100%;
    cursor: nesw-resize;
  }
  .corner.crop {
    border-radius: 3px;
  }
  .edge {
    border-radius: 4px;
  }
  .edge.l,
  .edge.r {
    top: 50%;
    height: 28px;
    width: 10px;
    margin: -14px 0 0 -5px;
    cursor: ew-resize;
  }
  .edge.l {
    left: 0;
  }
  .edge.r {
    left: 100%;
  }
  .edge.t,
  .edge.b {
    left: 50%;
    width: 28px;
    height: 10px;
    margin: -5px 0 0 -14px;
    cursor: ns-resize;
  }
  .edge.t {
    top: 0;
  }
  .edge.b {
    top: 100%;
  }
  .rot {
    position: absolute;
    left: 50%;
    top: -40px;
    width: 28px;
    height: 28px;
    margin-left: -14px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--acc);
    color: #fff;
    cursor: grab;
    touch-action: none;
    box-shadow: 0 2px 8px rgb(0 0 0 / 35%);
  }
  .rot::before {
    content: '';
    position: absolute;
    top: 28px;
    left: 13px;
    width: 2px;
    height: 12px;
    background: var(--acc);
  }
  .pbar {
    position: fixed;
    z-index: 30;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 12px;
    background: var(--raise);
    box-shadow: var(--shadow-pop);
    white-space: nowrap;
    max-width: calc(100vw - 16px);
    overflow-x: auto;
  }
  .pbar button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .pbar button:hover,
  .pbar button.on {
    background: var(--fill);
  }
  .pbar .del {
    color: var(--warn);
  }
  .pbar .ok {
    background: var(--acc);
    color: #fff;
  }
  .pbar .ok:hover {
    background: var(--acc);
    filter: brightness(1.08);
  }
  .sep {
    width: 1px;
    height: 22px;
    background: var(--hair);
    margin: 0 2px;
  }
  .ang {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 13px;
    color: var(--ink2);
  }
  .ang input {
    width: 58px;
    min-height: 32px;
    padding: 0 6px;
    border: 1px solid var(--hair);
    border-radius: 7px;
    background: var(--fill);
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    text-align: right;
  }
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
