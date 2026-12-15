<script lang="ts">
  import { onMount } from 'svelte';
  import Presenter from '../presenter/Presenter.svelte';
  import { Link } from './link';
  import { tools, type Input, type Mirror, type PenPoint } from './protocol';
  let link: Link | undefined;
  let message = $state('Connexion…'),
    code = $state(''),
    mirror = $state.raw<Mirror | null>(null);
  let notes = $state(false),
    finger = $state(false),
    ready = $state(false);
  let frame = $state('');
  let video: HTMLVideoElement, canvas: HTMLCanvasElement;
  let mode: PenPoint['type'] = 'ink';
  let pointer: number | null = null,
    view = '',
    clearTimer = 0;
  const names: Record<string, string> = { d: 'pen', h: 'hl', e: 'eraser', l: 'laser', v: 'none' };
  const send = (value: Input) => link?.send(value);
  const tool = (key: string) => send({ type: 'tool', key });
  onMount(() => {
    document.title = 'Compagnon · El Delil';
    const id = location.hash.slice(1);
    history.replaceState(null, '', location.pathname + location.search);
    if (!/^[a-f0-9]{48}$/.test(id) || !window.RTCPeerConnection) {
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
            pointer = null;
            canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
            mirror = null;
            notes = false;
          }
        },
        receive: (v) => {
          mirror = v as Mirror;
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
    // Même repère que les anneaux, y compris pendant le décodage des images du relais.
    const [, , width = 0, height = 0] = mirror.bounds.split(' ').map(Number);
    const k = Math.min(rect.width / width, rect.height / height);
    const w = k * width,
      h = k * height;
    const px = e.clientX - rect.left,
      py = e.clientY - rect.top;
    const x = (px - (rect.width - w) / 2) / w,
      y = (py - (rect.height - h) / 2) / h;
    if (!Number.isFinite(x + y)) return;
    const ctx = canvas.getContext('2d');
    if (phase === 'down') {
      if (
        pointer !== null ||
        (mirror.tool === 'none' && !mirror.state.anim && !mirror.workshop) ||
        e.button !== 0 ||
        x < 0 ||
        x > 1 ||
        y < 0 ||
        y > 1 ||
        (e.pointerType === 'touch' && !finger)
      )
        return;
      mode = mirror.tool === 'none' ? 'drag' : 'ink';
      pointer = e.pointerId;
      view = mirror.view;
      canvas.setPointerCapture(pointer);
      clearTimeout(clearTimer);
      canvas.width = Math.round(rect.width * devicePixelRatio);
      canvas.height = Math.round(rect.height * devicePixelRatio);
      if (ctx) {
        ctx.scale(devicePixelRatio, devicePixelRatio);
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
      pressure: e.pressure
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

<main class="tablet">
  <header>
    <b>El Delil</b>
    {#if mirror}
      <span>{mirror.state.lesson}</span>
      <button class:chosen={!notes} onclick={() => (notes = false)}>Tableau</button>
      <button
        class:chosen={notes}
        onclick={() => {
          if (pointer !== null) {
            send({ type: mode, phase: 'cancel', x: 0, y: 0, pressure: 0, view });
            pointer = null;
            canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
          }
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
  <div class="surface" hidden={notes}>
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
      onpointerdown={(e) => input(e, 'down')}
      onpointermove={moves}
      onpointerup={(e) => input(e, 'up')}
      onpointercancel={(e) => input(e, 'cancel')}
      onlostpointercapture={(e) => input(e, 'cancel')}
    ></canvas>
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
    <nav aria-label="Outils du tableau">
      {#if mirror.workshop}
        <span>Atelier 3D · Choisis les outils sur le tableau</span>
        <button aria-pressed={finger} onclick={() => (finger = !finger)}>Doigt</button>
      {:else}
        <button aria-pressed={finger} onclick={() => (finger = !finger)}>Doigt</button>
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
        <button onclick={() => tool('undo')}>Annuler</button>
        <button onclick={() => tool('redo')}>Rétablir</button>
      {/if}
    </nav>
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
  .surface,
  .notes {
    flex: 1;
    min-height: 0;
    position: relative;
    background: #101715;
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
    object-fit: contain;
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
