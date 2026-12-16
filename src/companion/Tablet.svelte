<script lang="ts">
  import { broadTouch } from './palm';
  import { taps } from './taps';
  import { onMount } from 'svelte';
  import Presenter from '../presenter/Presenter.svelte';
  import { fit, frame as layout, pinch, span, type Point } from './zoom';
  import { Link } from './link';
  import { tools, type Input, type Mirror, type PenPoint } from './protocol';
  let link: Link | undefined;
  let message = $state('Connexion…'),
    code = $state(''),
    mirror = $state.raw<Mirror | null>(null);
  let notes = $state(false),
    finger = $state(true),
    ready = $state(false);
  let frame = $state('');
  let video: HTMLVideoElement, canvas: HTMLCanvasElement;
  let mode: PenPoint['type'] = 'ink';
  let pointer: number | null = null,
    view = '',
    clearTimer = 0;
  const names: Record<string, string> = {
    d: 'pen',
    h: 'hl',
    e: 'eraser',
    l: 'laser',
    v: 'none',
    a: 'arrow',
    o: 'ellipse',
    q: 'rect'
  };
  const send = (value: Input) => link?.send(value);
  function tool(key: string) {
    send({ type: 'tool', key });
    expanded = false;
  }
  let expanded = $state(false);
  let camera = $state(fit);
  let viewport: HTMLDivElement;
  let width = $state(0),
    height = $state(0);
  const area = $derived(mirror?.area ?? { x: 0, y: 0, width: 1, height: 1 });
  const placement = $derived(layout(area, width, height, camera));
  const screen = $derived(mirror?.bounds.split(' ').map(Number) ?? []);
  const sw = $derived(screen[2] ?? 1),
    sh = $derived(screen[3] ?? 1);
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- gestes transitoires sans rendu direct
  const touches = new Map<number, Point>();
  let previous: ReturnType<typeof span> | undefined;
  let pen = false;
  function cancel() {
    if (pointer !== null) send({ type: mode, phase: 'cancel', x: 0, y: 0, pressure: 0, view });
    pointer = null;
    pen = false;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  }
  let rest = $state(0);
  let toolsAbove = $state(false);
  const visible = $derived(Math.min(height, area.height * placement.k));
  const boundary = $derived((height + visible) / 2 - (visible * rest) / 100);
  function protection(allowTouch: boolean, percent = 0, automatic = false) {
    // Conserver le repère du trait quand le stylet est détecté en cours de geste.
    if (!automatic) toolsAbove = !!percent || !allowTouch;
    cancel();
    finger = allowTouch;
    rest = percent;
    touches.clear();
    previous = undefined;
  }
  function reset() {
    cancel();
    camera = fit;
    touches.clear();
    previous = undefined;
  }
  function magnify(ratio: number) {
    cancel();
    camera = pinch(
      { ...camera, dx: placement.dx, dy: placement.dy },
      { x: 0, y: 0, distance: 1 },
      { x: 0, y: 0, distance: ratio }
    );
  }
  function handle(e: PointerEvent, phase: PenPoint['phase']) {
    if (!mirror || !ready || notes || (e.target instanceof Element && e.target.closest('button'))) return;
    if (e.pointerType === 'touch') {
      if (pen || !finger) return;
      if (broadTouch(e)) {
        if (touches.delete(e.pointerId)) previous = undefined;
        if (pointer === e.pointerId) cancel();
        return;
      }
      // Un contact ignoré au départ reste exclu même en quittant la bande.
      if (phase === 'down' && rest && (touches.size || e.clientY - viewport.getBoundingClientRect().top >= boundary))
        return;
    }
    if (phase === 'down') {
      if (pen) return;
      if (e.pointerType === 'pen') protection(false, 0, true);
      if (pointer !== null && e.pointerType !== 'touch') return;
      viewport.setPointerCapture(e.pointerId);
    }
    if (e.pointerType === 'touch') {
      if (phase === 'up' || phase === 'cancel') {
        touches.delete(e.pointerId);
        if (touches.size < 2) previous = undefined;
      } else {
        if (phase !== 'down' && !touches.has(e.pointerId)) return;
        const r = viewport.getBoundingClientRect();
        touches.set(e.pointerId, { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 });
        const [a, b] = touches.values();
        if (a && b) {
          if (pointer !== null) cancel();
          const next = span(a, b);
          if (previous) camera = pinch({ ...camera, dx: placement.dx, dy: placement.dy }, previous, next);
          previous = next;
          return;
        }
      }
    }
    if (phase === 'move') moves(e);
    else input(e, phase);
    if (phase === 'down' && pointer === e.pointerId) pen = e.pointerType === 'pen';
    if (pointer === null) pen = false;
  }
  onMount(() => {
    document.title = 'Compagnon · El Delil';
    const id = location.hash.slice(1);
    history.replaceState(null, '', location.pathname + location.search);
    if (!/^[a-f0-9]{48}$/.test(id)) {
      message = 'Scanne une nouvelle invitation depuis Studio.';
      return;
    }
    link = new Link(
      {
        status: (s) => (message = s),
        code: (c) => (code = c),
        image: (src) => (frame = src),
        video: (stream) => {
          frame = '';
          video.srcObject = stream;
          ready = false;
          if (stream) void video.play().catch(() => (message = 'Touche la vidéo pour la lire.'));
        },
        connected: (active) => {
          if (!active) {
            reset();
            mirror = null;
            notes = false;
          }
        },
        receive: (v) => {
          const next = v as Mirror;
          if (
            mirror &&
            (mirror.bounds !== next.bounds || mirror.workshop !== next.workshop || mirror.page !== next.page)
          )
            reset();
          mirror = next;
        },
        ended: () => {
          code = '';
          mirror = null;
        }
      },
      id
    );
    return () => {
      clearTimeout(clearTimer);
      link?.close();
    };
  });
  function input(e: PointerEvent, phase: PenPoint['phase']) {
    if (!mirror || !ready || notes) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left,
      py = e.clientY - rect.top;
    const x = px / rect.width,
      y = py / rect.height;
    if (!Number.isFinite(x + y)) return;
    const ctx = canvas.getContext('2d');
    if (phase === 'down') {
      if (
        pointer !== null ||
        (mirror.tool === 'none' && !mirror.state.anim && !mirror.workshop) ||
        e.button !== 0 ||
        x * sw < area.x ||
        x * sw > area.x + area.width ||
        y * sh < area.y ||
        y * sh > area.y + area.height
      )
        return;
      mode = mirror.tool === 'none' ? 'drag' : 'ink';
      pointer = e.pointerId;
      view = mirror.view;

      clearTimeout(clearTimer);
      const dpr = Math.min(devicePixelRatio, 3072 / Math.max(rect.width, rect.height));
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.strokeStyle = mirror.palette[Number(mirror.color.slice(1)) - 1] ?? '#fff';
        ctx.lineWidth = mirror.tool === 'hl' ? 12 : mirror.width === 'fin' ? 1 : mirror.width === 'epais' ? 4 : 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = mirror.tool === 'hl' ? 0.25 : 0.8;
        ctx.beginPath();
        ctx.moveTo(px, py);
      }
    }
    if (e.pointerId !== pointer) return;
    if (phase === 'move' && ctx && ['hl', 'pen'].includes(mirror.tool)) {
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, py);
    }
    send({
      type: mode,
      phase,
      view,
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
      pressure: Math.min(1, Math.max(0, e.pressure || 0.5))
    });
    if (phase === 'up' || phase === 'cancel') {
      pointer = null;
      clearTimer = window.setTimeout(() => ctx?.clearRect(0, 0, rect.width, rect.height), 140);
    }
  }
  function moves(e: PointerEvent) {
    if (pointer !== e.pointerId) return;
    if (mode === 'drag') return input(e, 'move');
    const samples = e.getCoalescedEvents?.();
    if (samples?.length) for (const p of samples) input(p, 'move');
    else input(e, 'move');
  }
</script>

<main class="tablet" use:taps={() => pen}>
  <header>
    <b>El Delil</b>
    {#if mirror}
      <span>{mirror.state.lesson}</span>
      {#if !notes}
        <button aria-label="Dézoomer" disabled={camera.scale <= 1} onclick={() => magnify(1 / 1.4)}>−</button>
        <button class="ratio" aria-label="Recentrer le tableau" onclick={reset}>
          {Math.round(camera.scale * 100)}%
        </button>
        <button aria-label="Zoomer" disabled={camera.scale >= 5} onclick={() => magnify(1.4)}>+</button>
      {/if}
      <button class:chosen={!notes} onclick={() => (notes = false)}>Tableau</button>
      <button
        class:chosen={notes}
        onclick={() => {
          reset();
          expanded = false;
          notes = true;
        }}
      >
        Présentateur
      </button>
      <button
        onclick={() => {
          link?.close();
          message = 'Session terminée.';
        }}
      >
        Quitter
      </button>
    {:else}
      <span>Compagnon</span>
      {#if code}<button
          onclick={() => {
            link?.close();
            message = 'Session terminée.';
          }}
        >
          Quitter
        </button>{/if}
    {/if}
  </header>
  <div
    class="viewport"
    class:protectedArea={toolsAbove}
    data-width={width}
    role="application"
    aria-label="Tableau tactile"
    bind:this={viewport}
    bind:clientWidth={
      null,
      (value) => {
        if (typeof value === 'number' && value > 0) width = value;
      }
    }
    bind:clientHeight={
      null,
      (value) => {
        if (typeof value === 'number' && value > 0) height = value;
      }
    }
    hidden={notes}
    onpointerdown={(e) => handle(e, 'down')}
    onpointermove={(e) => handle(e, 'move')}
    onpointerup={(e) => handle(e, 'up')}
    onpointercancel={(e) => handle(e, 'cancel')}
    onlostpointercapture={(e) => {
      if (e.target === viewport) handle(e, 'cancel');
    }}
  >
    <div
      class="surface"
      style:left={placement.left + 'px'}
      style:top={placement.top + 'px'}
      style:width={sw * placement.k + 'px'}
      style:height={sh * placement.k + 'px'}
      style:clip-path={'inset(' +
        [area.y, sw - area.x - area.width, sh - area.y - area.height, area.x]
          .map((n) => n * placement.k + 'px')
          .join(' ') +
        ')'}
    >
      <video muted autoplay playsinline bind:this={video} onplaying={() => (ready = true)}></video>
      {#if frame}<img src={frame} alt="Tableau partagé" onload={() => (ready = true)} />{/if}
      {#if mirror?.handles.length}
        <svg aria-hidden="true" viewBox={mirror.bounds}>
          {#each mirror.handles as [cx, cy, r], i (i)}
            <circle {cx} {cy} {r} fill="#33c7ed44" stroke="#0bbbea" stroke-width="2" stroke-dasharray="4 3" />
          {/each}
        </svg>
      {/if}
      <canvas
        bind:this={canvas}
        aria-label={mirror?.workshop
          ? 'Manipuler la figure'
          : mirror?.tool === 'none' && mirror.state.anim
            ? 'Manipuler la simulation'
            : 'Écrire sur le tableau'}
      ></canvas>
    </div>
    {#if rest && mirror && ready && !mirror.empty}
      <div class="rest" style:top={boundary + 'px'}>Pose la main ici</div>
    {/if}
    {#if mirror && ready && mirror.empty}
      <div class="empty">
        <button onclick={() => send({ type: 'cmd', cmd: 'primary' })}>Commencer le cours</button>
        <button onclick={() => tool('w')}>Ouvrir une page blanche</button>
      </div>
    {/if}
    {#if !mirror || !ready}
      <div class="waiting">
        <h1>{message}</h1>
        {#if code && !mirror}<strong>{code}</strong>{/if}
        {#if mirror}<button onclick={() => void video.play()}>Afficher le tableau</button>{/if}
      </div>
    {/if}
  </div>
  {#if mirror && notes}
    <div class="notes"><Presenter remote={mirror.state} sendRemote={send} /></div>
  {:else if mirror}
    <div class="tray">
      <nav class:expanded aria-label="Outils du tableau">
        <button aria-pressed={finger && !rest} onclick={() => protection(true)}>Doigt</button>
        <button
          aria-pressed={!!rest}
          onclick={() => protection(true, rest === 0 ? 25 : rest === 25 ? 40 : rest === 40 ? 55 : 0)}
        >
          Repose-main{rest ? ' ' + rest + ' %' : ''}
        </button>
        <button aria-pressed={!finger} onclick={() => protection(false)}>Stylet seul</button>
        {#if mirror.workshop}
          <span>Atelier 3D · Choisis les outils sur le tableau</span>
        {:else}
          <output aria-label="Tracés sur le PC">{mirror.strokes}</output>
          {#each tools as t (t[0])}
            <button aria-pressed={mirror.tool === names[t[0]]} onclick={() => tool(t[0])}>
              {t[0] === 'v' && mirror.state.anim ? 'Manipuler' : t[1]}
            </button>
          {/each}
          {#if mirror.state.anim && mirror.tool === 'none'}
            <button onclick={() => send({ type: 'cmd', cmd: 'center' })}>Centrer la simulation</button>
            <button onclick={() => send({ type: 'anim', cmd: { action: 'reset' } })}>
              {mirror.state.anim.axis?.min ? 'Début' : 'Retour à zéro'}
            </button>
            <button onclick={() => send({ type: 'anim', cmd: { action: 'toggle' } })}>
              {mirror.state.anim.playing ? 'Pause' : 'Lire'}
            </button>
          {/if}
          {#each mirror.palette as color, i (i)}
            <button
              aria-label={'Couleur ' + (i + 1)}
              aria-pressed={mirror.color === 'c' + (i + 1)}
              onclick={() => tool(String(i + 1))}
            >
              <i style:background={color}></i>
            </button>
          {/each}
          <button onclick={() => tool('g')}>Trait {mirror.width}</button>
          <button aria-pressed={mirror.zoom} disabled={!!mirror.page} onclick={() => tool('z')}>Loupe PC</button>
          <button aria-pressed={!!mirror.page} onclick={() => tool('w')}>
            {mirror.page ? 'Retour au cours' : 'Page blanche'}
          </button>
          {#if mirror.page}
            <button onclick={() => tool('prev-page')}>Page précédente</button>
            <button onclick={() => tool('next-page')}>Page suivante</button>
            <button onclick={() => tool('new-page')}>Nouvelle page</button>
          {/if}
          <button disabled={!mirror.canUndo} onclick={() => tool('undo')}>Annuler</button>
          <button disabled={!mirror.canRedo} onclick={() => tool('redo')}>Rétablir</button>
        {/if}
      </nav>
      {#if !mirror.workshop}
        <button
          class="more"
          aria-label="Tous les outils"
          aria-expanded={expanded}
          onclick={() => (expanded = !expanded)}
        >
          {expanded ? '×' : '•••'}
        </button>
      {/if}
    </div>
  {/if}
</main>

<style>
  .tablet {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
    color: var(--ink);
    background: var(--bg);
    user-select: none;
  }
  header,
  nav {
    display: flex;
    gap: 7px;
    align-items: center;
    padding: 9px 12px;
    flex-shrink: 0;
    overflow: auto;
  }
  header b {
    color: var(--acc);
    white-space: nowrap;
  }
  header span {
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  button {
    touch-action: manipulation;
    font: inherit;
    white-space: nowrap;
    min-height: 44px;
    min-width: 44px;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 8px 12px;
    background: var(--fill);
    color: var(--ink);
    cursor: pointer;
  }
  button.chosen,
  button[aria-pressed='true'] {
    border-color: var(--acc);
    box-shadow: inset 0 0 0 1px var(--acc);
  }
  .viewport,
  .notes {
    flex: 1;
    min-height: 0;
    position: relative;
    background: #101715;
  }
  .surface {
    position: absolute;
    pointer-events: none;
  }
  .viewport {
    overflow: hidden;
    touch-action: none;
    -webkit-touch-callout: none;
  }
  .protectedArea {
    order: 1;
  }
  .rest {
    position: absolute;
    inset: auto 0 0;
    background: #132621aa;
    border-top: 2px dashed var(--acc);
    color: white;
    text-align: center;
    padding-top: 6px;
    pointer-events: none;
  }
  .empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex-wrap: wrap;
    align-content: center;
  }
  .empty button {
    background: var(--chrome);
  }
  button:disabled {
    opacity: 0.45;
  }
  button[aria-pressed='true'] {
    background: color-mix(in srgb, var(--acc) 18%, var(--bg));
  }
  .tray {
    display: flex;
    align-items: center;
    background: var(--chrome);
    padding-right: 5px;
  }
  nav {
    flex: 1;
    min-width: 0;
  }
  nav.expanded {
    flex-wrap: wrap;
    max-height: 50dvh;
    justify-content: center;
  }
  .more {
    font-weight: bold;
    color: var(--acc);
    padding: 4px;
  }
  output {
    flex: none;
    min-width: 30px;
    white-space: nowrap;
    font-size: 13px;
    color: var(--acc);
  }
  output::before {
    content: '✓ ';
  }
  header button,
  nav button {
    flex: none;
  }
  .ratio {
    min-width: 56px;
  }
  @media (max-width: 530px) {
    header span {
      display: none;
    }
    header {
      justify-content: space-between;
    }
    header button {
      font-size: 12px;
      min-width: 36px;
      padding: 3px;
    }
  }
  .notes {
    overflow: auto;
  }
  svg,
  img,
  video,
  canvas,
  .waiting {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: fill;
  }
  canvas {
    touch-action: none;
    -webkit-touch-callout: none;
  }
  .waiting {
    display: grid;
    align-content: center;
    justify-items: center;
    background: var(--bg);
    text-align: center;
  }
  h1 {
    font-size: 1.25rem;
  }
  strong {
    letter-spacing: 0.2em;
    font-size: 2.5rem;
    color: var(--acc);
  }
  i {
    display: block;
    width: 18px;
    height: 18px;
    border-radius: 50%;
  }
  nav {
    padding-bottom: max(9px, env(safe-area-inset-bottom));
  }
  @media (max-height: 500px), (max-width: 560px) {
    header,
    nav {
      padding: 3px 6px;
      gap: 4px;
      font-size: 14px;
    }
    header b {
      display: none;
    }
    button {
      padding: 4px 8px;
      flex-shrink: 0;
    }
    .waiting h1 {
      font-size: 16px;
    }
  }
</style>
