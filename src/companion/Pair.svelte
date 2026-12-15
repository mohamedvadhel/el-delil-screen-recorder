<script lang="ts">
  import { DESKTOP } from '../platform';
  import { onDestroy, untrack } from 'svelte';
  import type { PresenterState } from '../presenter/channel';
  import { ink } from '../ui/ink-store.svelte';
  import { beginGesture, type Gesture } from '../render/gesture';
  import { Link } from './link';
  import { validInput, type Input, type Mirror } from './protocol';

  const {
    show,
    paired,
    onshow,
    onpaired,
    board,
    stage,
    lessonId,
    control
  }: {
    show: boolean;
    paired: boolean;
    board: PresenterState;
    onshow: (v: boolean) => void;
    onpaired: (v: boolean) => void;
    stage: HTMLElement | undefined;
    lessonId: string;
    control: (m: Input) => void;
  } = $props();
  let dialog: HTMLDialogElement;
  let link: Link | null = null;
  let url = $state(''),
    image = $state(''),
    code = $state(''),
    message = $state(''),
    busy = $state(false),
    active = $state(false);
  let timer = 0;
  let last = '',
    view = '',
    drawing = false;
  let gesture: Gesture | undefined;
  let layout = '';
  function cancel() {
    gesture?.end?.();
    gesture = undefined;
    if (drawing) control({ type: 'ink', phase: 'cancel', x: 0, y: 0, pressure: 0, view });
    drawing = false;
  }
  const atelier = () => stage?.parentElement?.querySelector('.atelier');
  function viewport() {
    // L’atelier flotte au-dessus du cours, qui peut encore défiler sous la grille.
    const panel = atelier();
    return JSON.stringify([
      !!panel,
      lessonId,
      board.step,
      ink.tool,
      ink.page,
      ink.zoom,
      panel?.scrollTop ?? stage?.scrollTop,
      innerWidth,
      innerHeight
    ]);
  }
  function publish() {
    if (!active) return;
    const next = viewport();
    if (view !== next || document.querySelector('dialog[open]')) cancel();
    view = next;
    const css = getComputedStyle(document.documentElement);
    // Attendre deux mesures identiques après le chargement ou un défilement.
    const scene = !atelier() && ink.tool === 'none' && stage?.querySelector('.card.live .anim-scene');
    const geometry = scene ? JSON.stringify([view, scene.getBoundingClientRect()]) : '';
    const stable = geometry !== '' && geometry === layout;
    layout = geometry;
    const snapshot: Mirror = {
      workshop: !!atelier(),
      bounds: '0 0 ' + innerWidth + ' ' + innerHeight,
      handles:
        (stable || gesture) && stage
          ? Array.from(stage.querySelectorAll('.card.live .anim-handle'), (el) => {
              const b = el.getBoundingClientRect();
              return [b.x + b.width / 2, b.y + b.height / 2, b.width / 2] as [number, number, number];
            })
          : [],
      view,
      state: { ...board, recalls: board.recalls.map((r) => ({ ...r, thumb: '' })) },
      tool: ink.tool,
      width: ink.width,
      color: ink.color,
      palette: [1, 2, 3].map((n) => css.getPropertyValue('--pen' + n).trim())
    };
    const current = JSON.stringify(snapshot);
    if (current !== last) {
      last = current;
      link?.send(snapshot);
    }
  }
  function receive(m: unknown) {
    if (!active || !validInput(m)) return;
    if (document.querySelector('dialog[open]')) {
      cancel();
      return;
    }
    if (m.type === 'drag') {
      if (m.phase === 'cancel' || !stage || ink.tool !== 'none' || m.view !== viewport()) return cancel();
      const x = m.x * innerWidth,
        y = m.y * innerHeight;
      if (m.phase === 'down') {
        cancel();
        const target = document.elementFromPoint(x, y);
        const panel = atelier();
        if (panel) {
          if (!target || !panel.contains(target)) return;
          const button = target.closest<HTMLButtonElement>('button[data-atelier]');
          if (button) button.click();
          else gesture = beginGesture(target, x, y);
          return;
        }
        if (target?.closest('.card.live .anim') && stage.contains(target)) gesture = beginGesture(target, x, y);
      } else {
        gesture?.move(x, y);
        if (m.phase === 'up') cancel();
      }
      return;
    }
    if (atelier() && m.type !== 'hello') return;
    if (m.type === 'ink') {
      if (m.phase === 'cancel' || m.view !== viewport() || !stage) {
        cancel();
        return;
      }
      if (m.phase === 'down') {
        cancel();
        const box = stage.getBoundingClientRect(),
          x = m.x * innerWidth,
          y = m.y * innerHeight;
        if (x < box.left || x > box.right || y < box.top || y > box.bottom || ink.tool === 'none') return;
        drawing = true;
      }
      if (!drawing) return;
      if (m.phase === 'up') drawing = false;
    } else cancel();
    control(m);
    if (m.type === 'ink') return;
    publish();
  }
  function begin() {
    url = '';
    image = '';
    code = '';
    message = '';
    if (board.recording !== null && !board.recPaused) {
      message = 'Mets la vidéo en pause pour que le QR code reste privé.';
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getDisplayMedia || !window.RTCPeerConnection) {
      message = DESKTOP
        ? 'Capture indisponible. Ouvre dans Edge l’adresse HTTPS affichée par le lanceur Compagnon.'
        : 'Utilise Chrome ou Edge sur ordinateur avec une adresse HTTPS.';
      return;
    }
    link = new Link({
      status: (s) => (message = s),
      invite: (u, i) => {
        url = u;
        image = i;
      },
      code: (s) => {
        code = s;
        image = '';
        url = '';
      },
      connected: (v) => {
        active = v;
        cancel();
        last = '';
        clearInterval(timer);
        if (v) {
          onshow(false);
          publish();
          timer = window.setInterval(publish, 80);
        }
      },
      receive,
      ended: () => {
        cancel();
        clearInterval(timer);
        link = null;
        onpaired(false);
        active = false;
        code = '';
        url = '';
        image = '';
        busy = false;
      }
    });
  }
  $effect(() => {
    if (show) {
      dialog.showModal();
      untrack(() => {
        if (!paired && !link) begin();
      });
    } else dialog.close();
  });
  function dismiss() {
    onshow(false);
    if (!paired) link?.close();
  }
  async function allow() {
    if (!link || busy) return;
    busy = true;
    try {
      await link.accept();
      if (link) onpaired(true);
    } catch {
      link?.close();
      message = DESKTOP
        ? 'Fenêtre non vérifiée. Passe en plein écran avec F11 et sélectionne la fenêtre Studio Tableau, ou ouvre le lien du lanceur dans Edge.'
        : 'Partage annulé. Choisis uniquement cet onglet Studio lors du prochain essai.';
    } finally {
      busy = false;
    }
  }
  onDestroy(() => link?.close());
</script>

<dialog class="dlg" bind:this={dialog} oncancel={dismiss} aria-labelledby="pair-title">
  <div class="box">
    <h2 id="pair-title">Tablette du professeur</h2>
    <p role="status">{message}</p>
    {#if image}
      <img src={image} alt="QR code de connexion à Studio" />
      <p>Scanne avec ta tablette ou ton téléphone. Garde cette invitation privée.</p>
      {#if ['localhost', '127.0.0.1'].includes(location.hostname)}<p>
          Adresse locale à cet ordinateur. Pour un iPad, ouvre le serveur avec son adresse HTTPS réseau.
        </p>{/if}
      <label>Lien temporaire<input readonly value={url} onfocus={(e) => e.currentTarget.select()} /></label>
    {:else if code && !paired}
      <strong>{code}</strong>
      <p>
        Autorise uniquement ta tablette si elle affiche ce code. Elle recevra l’image de {DESKTOP
          ? 'la fenêtre Studio'
          : 'cet onglet'} sans audio, les notes privées et les commandes du cours et de l’enregistrement. Si la liaison directe
        échoue, ces données transitent par le serveur Studio.
      </p>
      {#if DESKTOP}<p>
          En plein écran (F11), sélectionne uniquement la fenêtre Studio Tableau. Un motif coloré permet de vérifier la
          fenêtre.
        </p>{/if}
      <button class="yes" disabled={busy} onclick={allow}>
        {DESKTOP ? 'Autoriser et partager Studio' : 'Autoriser et partager cet onglet'}
      </button>
    {/if}
    {#if paired}
      <button
        onclick={() => {
          link?.close();
          onshow(false);
        }}
      >
        Déconnecter la tablette
      </button>
    {/if}
    <button onclick={dismiss}>{paired ? 'Fermer' : 'Annuler'}</button>
  </div>
</dialog>

<style>
  dialog {
    width: min(92vw, 440px);
  }
  .box {
    display: grid;
    gap: 14px;
    padding: 24px;
    text-align: center;
  }
  img {
    width: min(230px, 100%);
    justify-self: center;
    image-rendering: pixelated;
  }
  strong {
    font-size: 2rem;
    letter-spacing: 0.18em;
  }
  p,
  h2 {
    margin: 0;
  }
  p {
    font-size: 0.94rem;
    line-height: 1.5;
    color: var(--ink2);
  }
  label {
    font-size: 0.9rem;
  }
  input,
  button {
    box-sizing: border-box;
    width: 100%;
    padding: 12px;
    border-radius: 10px;
    color: var(--ink);
    background: var(--fill);
    border: 1px solid var(--line);
  }
  input {
    margin-top: 6px;
  }
  button {
    cursor: pointer;
  }
  .yes {
    background: var(--acc);
    color: var(--acc-ink);
  }
</style>
