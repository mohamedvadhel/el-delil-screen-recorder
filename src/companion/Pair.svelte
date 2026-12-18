<script lang="ts">
  import { DESKTOP, desktop } from '../platform';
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
  let link = $state.raw<Link | null>(null);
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
    const sheet = atelier() ? null : stage?.getBoundingClientRect();
    const bar = stage?.parentElement?.querySelector('.inkbar')?.getBoundingClientRect();
    const area = sheet
      ? {
          x: sheet.left,
          y: sheet.top,
          width:
            bar && bar.left > sheet.left + sheet.width / 2 ? Math.min(sheet.right, bar.left) - sheet.left : sheet.width,
          height: sheet.height
        }
      : { x: 0, y: 0, width: innerWidth, height: innerHeight };
    const snapshot: Mirror = {
      area,
      strokes: ink.strokes,
      page: ink.page,
      zoom: ink.zoom,
      canUndo: ink.canUndo,
      canRedo: ink.canRedo,
      empty: !ink.page && !atelier() && !stage?.querySelector('[data-anchor]'),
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
        if (target?.closest('.card.live .anim') && stage.contains(target)) {
          const button = target.closest<HTMLButtonElement>('.anim-ui button');
          if (button) button.click();
          else gesture = beginGesture(target, x, y);
        }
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
  let choices = $state<{ link: string; image: string }[]>([]);
  let attempt = 0;
  let retry = $state(false);
  let external = $state(false);
  async function begin(browser = false) {
    const current = ++attempt;
    if (DESKTOP) {
      retry = false;
      external = false;
    }
    if (DESKTOP) choices = [];
    url = '';
    image = '';
    code = '';
    message = '';
    if (board.recording !== null && !board.recPaused) {
      message = 'Mets la vidéo en pause pour que le QR code reste privé.';
      return;
    }
    if (DESKTOP) {
      message = 'Préparation du Wi-Fi local…';
      try {
        await (await desktop())?.startCompanion();
      } catch (error) {
        message =
          error === 'network'
            ? 'Connecte le PC à un Wi-Fi privé puis réessaie.'
            : error === 'port'
              ? 'Port 4174 occupé. Ferme l’ancien Compagnon puis réessaie.'
              : 'Service local indisponible. Vérifie l’installation de Studio.';
        return;
      }
      if (current !== attempt || !show) return;
      if (browser) {
        external = true;
        message =
          'Sur ce PC, ouvre http://127.0.0.1:4174 dans Edge ou Chrome avant deux minutes. Charge ton cours puis choisis Partager → Connecter une tablette. Garde Studio ouvert.';
        return;
      }
    }
    if (
      !DESKTOP &&
      (!window.isSecureContext || !navigator.mediaDevices?.getDisplayMedia || !window.RTCPeerConnection)
    ) {
      message = 'Utilise Chrome ou Edge avec HTTPS.';
      return;
    }
    let initial = true;
    link = new Link({
      status: (s) => (message = s),
      invite: (u, i, others) => {
        if (DESKTOP) choices = [{ link: u, image: i }, ...others];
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
          if (initial && !atelier() && ink.tool === 'none' && !board.anim) control({ type: 'tool', key: 'd' });
          initial = false;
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
    attempt++;
    onshow(false);
    if (!paired) link?.close();
  }
  async function allow() {
    if (!link || busy) return;
    busy = true;
    try {
      const current = link;
      await current.accept();
      if (current === link) onpaired(true);
    } catch {
      if (!link) return;
      if (DESKTOP) {
        message =
          'Capture du tableau indisponible. Garde Studio visible et réessaie avec le même code, ou utilise Edge.';
        retry = true;
        link.retryCapture();
      } else {
        link.close();
        message = 'Choisis uniquement cet onglet Studio.';
      }
    } finally {
      busy = false;
    }
  }
  onDestroy(() => link?.close());
</script>

<dialog class="dlg" bind:this={dialog} oncancel={dismiss} aria-labelledby="pair-title">
  <div class="box">
    <h2 id="pair-title">Appareil du professeur</h2>
    <p role="status">{message}</p>
    {#if image}
      {#if DESKTOP}
        <p>Sur le même Wi-Fi privé, ouvre le QR dans Chrome ou Safari. Connexion locale HTTP non chiffrée.</p>
        {#if choices.length > 1}
          <label>
            Réseau du PC
            <select
              value={url}
              onchange={(e) => {
                const choice = choices.find((item) => item.link === e.currentTarget.value);
                if (choice) {
                  url = choice.link;
                  image = choice.image;
                }
              }}
            >
              {#each choices as item (item.link)}<option value={item.link}>{new URL(item.link).hostname}</option>{/each}
            </select>
          </label>
        {/if}
      {/if}
      <img src={image} alt="QR code de connexion à Studio" />
      <p>Scanne ce QR privé.</p>
      {#if url.startsWith('http://127.0.0.1:') || url.startsWith('http://localhost:')}<p>
          Adresse réservée au PC.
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
      {#if DESKTOP}<p>Seul le contenu de Studio est partagé. Garde la fenêtre visible.</p>{/if}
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
    {#if DESKTOP && !paired && !external && (!link || (code && retry)) && message && message !== 'Préparation du Wi-Fi local…' && board.recording === null}
      <button
        onclick={() => {
          link?.close();
          void begin(true);
        }}
      >
        Essayer dans Edge ou Chrome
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
