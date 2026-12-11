<script lang="ts">
  import { onMount } from 'svelte';
  import { formatTime } from '../record/chapters';
  import { Recorder, canRecord, type Quality } from '../record/recorder';
  import { listVideos, removeVideo, videoBlob, type VideoInfo } from '../record/videos';

  interface Props {
    /** Titre du cours (nom du fichier vidéo). */
    title: string;
    /** Titre de l'étape en cours, pour le premier chapitre. */
    chapter: string;
  }
  const { title, chapter }: Props = $props();

  const recorder = new Recorder();
  let phase = $state<'idle' | 'starting' | 'recording' | 'paused' | 'saving'>('idle');
  let elapsed = $state(0);
  let error = $state('');
  let notice = $state('');
  let mic = $state(true);
  let quality = $state<Quality>('1080p');
  let cam = $state(false);
  let camStream: MediaStream | null = $state(null);
  let camCorner = $state(0);
  let videos: VideoInfo[] = $state([]);
  let dialog: HTMLDialogElement | undefined = $state();
  let menu: HTMLDialogElement | undefined = $state();
  let timer: ReturnType<typeof setInterval> | undefined;
  let confirmName = $state('');

  const supported = canRecord();

  /** Durée de l'enregistrement en cours (ms), ou null. */
  export function recordingMs(): number | null {
    return phase === 'recording' || phase === 'paused' ? recorder.chrono.elapsed : null;
  }

  /** Nouveau chapitre (appelé à chaque nouvelle étape). */
  export function mark(t: string): void {
    recorder.mark(t);
  }

  async function start(): Promise<void> {
    error = '';
    notice = '';
    menu?.close();
    phase = 'starting';
    try {
      await recorder.start({ mic, quality }, title, () => void stop());
      recorder.mark(chapter || 'Introduction');
      phase = 'recording';
      timer = setInterval(() => (elapsed = recorder.chrono.elapsed), 250);
    } catch (e) {
      phase = 'idle';
      error =
        (e as DOMException)?.name === 'NotAllowedError'
          ? 'Enregistrement annulé : la capture de l’onglet a été refusée.'
          : `Enregistrement impossible : ${(e as Error).message || 'erreur inconnue'}.`;
    }
  }

  function togglePause(): void {
    if (phase === 'recording') {
      recorder.pause();
      phase = 'paused';
    } else if (phase === 'paused') {
      recorder.resume();
      phase = 'recording';
    }
  }

  async function stop(): Promise<void> {
    if (phase !== 'recording' && phase !== 'paused') return;
    clearInterval(timer);
    phase = 'saving';
    try {
      const r = await recorder.stop();
      if (r)
        notice = `Vidéo enregistrée : ${formatTime(r.ms)}, ${(r.size / 1048576).toFixed(1)} Mo${r.engine === 'mediarecorder' ? ' (mode compatible)' : ''}.`;
    } catch (e) {
      error = `La vidéo n’a pas pu être finalisée : ${(e as Error).message}.`;
    }
    phase = 'idle';
    elapsed = 0;
    await openVideos();
  }

  async function openVideos(): Promise<void> {
    confirmName = '';
    videos = await listVideos();
    if (!dialog?.open) dialog?.showModal();
  }

  async function download(v: VideoInfo): Promise<void> {
    const blob = await videoBlob(v.name);
    if (!blob) {
      error = 'Vidéo introuvable.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = v.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function copyChapters(v: VideoInfo): Promise<void> {
    try {
      await navigator.clipboard.writeText(v.chapters);
      notice = 'Chapitres copiés : colle-les dans la description YouTube.';
    } catch {
      notice = 'Copie impossible : sélectionne le texte des chapitres à la main.';
    }
  }

  async function remove(v: VideoInfo): Promise<void> {
    if (confirmName !== v.name) {
      confirmName = v.name;
      return;
    }
    confirmName = '';
    await removeVideo(v.name);
    videos = await listVideos();
  }

  async function toggleCam(): Promise<void> {
    error = '';
    if (camStream) {
      for (const t of camStream.getTracks()) t.stop();
      camStream = null;
      cam = false;
      return;
    }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640, facingMode: 'user' } });
      cam = true;
    } catch {
      error = 'Webcam indisponible ou refusée.';
    }
  }

  function camVideo(node: HTMLVideoElement, s: MediaStream | null): { update: (s: MediaStream | null) => void } {
    node.srcObject = s;
    return { update: (n) => (node.srcObject = n) };
  }

  onMount(() => () => {
    clearInterval(timer);
    for (const t of camStream?.getTracks() ?? []) t.stop();
  });

  const size = (n: number): string => `${(n / 1048576).toFixed(1)} Mo`;
</script>

{#if phase === 'idle' || phase === 'starting'}
  <button
    class="btn rec hide-s"
    onclick={() => menu?.showModal()}
    disabled={phase === 'starting'}
    title="Enregistrer une vidéo"
  >
    <i aria-hidden="true"></i>Enregistrer
  </button>
{:else}
  <div class="chip" role="group" aria-label="Enregistrement">
    <span class="t" class:paused={phase === 'paused'} role="timer">● {formatTime(elapsed)}</span>
    <button onclick={togglePause} disabled={phase === 'saving'}>{phase === 'paused' ? 'Reprendre' : 'Pause'}</button>
    <button onclick={() => void stop()} disabled={phase === 'saving'}>
      {phase === 'saving' ? 'Enregistrement…' : 'Arrêter'}
    </button>
  </div>
{/if}

<dialog bind:this={menu} aria-labelledby="rec-title">
  <div class="box">
    <header>
      <h2 id="rec-title">Enregistrer une vidéo</h2>
      <button class="x" aria-label="Fermer" onclick={() => menu?.close()}>✕</button>
    </header>
    {#if supported}
      <p class="sub">
        Choisis <b>cet onglet</b> dans la fenêtre du navigateur. La vidéo (MP4 H.264) est écrite au fil de l’eau sur cet appareil
        ; chaque étape devient un chapitre.
      </p>
      <label class="opt"><input type="checkbox" bind:checked={mic} /> Micro</label>
      <div class="seg" role="radiogroup" aria-label="Qualité">
        {#each ['720p', '1080p'] as Quality[] as q (q)}
          <button role="radio" aria-checked={quality === q} onclick={() => (quality = q)}>{q}</button>
        {/each}
      </div>
      <button class="btn main" onclick={() => void start()}>● Démarrer l’enregistrement</button>
    {:else}
      <p class="sub">
        Ce navigateur ne sait pas capturer un onglet. Sur iPad, utilise l’enregistrement d’écran d’iPadOS (Centre de
        contrôle) : le mode caméra (M) cache l’interface.
      </p>
    {/if}
    <hr />
    <div class="row">
      <button class="btn" onclick={() => void toggleCam()} aria-pressed={cam}>
        {cam ? 'Masquer la webcam' : 'Afficher la webcam'}
      </button>
      <button
        class="btn"
        onclick={() => {
          menu?.close();
          void openVideos();
        }}
      >
        Mes vidéos…
      </button>
    </div>
  </div>
</dialog>

<dialog bind:this={dialog} aria-labelledby="vid-title">
  <div class="box">
    <header>
      <h2 id="vid-title">Mes vidéos</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}>✕</button>
    </header>
    {#if notice}<p class="msg" role="status">{notice}</p>{/if}
    {#if !videos.length}
      <p class="sub">Aucune vidéo pour l’instant.</p>
    {/if}
    <ul class="list">
      {#each videos as v (v.name)}
        <li>
          <div class="meta">
            <b>{v.name}</b>
            <small>{size(v.size)}{v.ms ? ` · ${formatTime(v.ms)}` : ''}</small>
            {#if v.chapters}<pre aria-label="Chapitres">{v.chapters}</pre>{/if}
          </div>
          <div class="acts">
            <button class="btn" onclick={() => void download(v)}>Télécharger</button>
            {#if v.chapters}<button class="btn" onclick={() => void copyChapters(v)}>Copier les chapitres</button>{/if}
            <button class="btn" class:danger={confirmName === v.name} onclick={() => void remove(v)}>
              {confirmName === v.name ? 'Confirmer ?' : 'Supprimer'}
            </button>
          </div>
        </li>
      {/each}
    </ul>
  </div>
</dialog>

{#if error}<p class="toast" role="alert">
    {error} <button aria-label="Fermer" onclick={() => (error = '')}>✕</button>
  </p>{/if}

{#if cam && camStream}
  <button class="webcam c{camCorner}" title="Changer de coin" onclick={() => (camCorner = (camCorner + 1) % 4)}>
    <video use:camVideo={camStream} autoplay muted playsinline aria-label="Webcam"></video>
  </button>
{/if}

<style>
  .btn {
    background: var(--soft);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 7px 11px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    min-height: 40px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .rec i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--warn);
  }
  .main {
    background: var(--warn);
    color: #fff;
    border: 0;
  }
  .danger {
    background: var(--warn);
    color: #fff;
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 4px 3px 10px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--warn) 18%, transparent);
  }
  .chip .t {
    color: var(--warn);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .chip .t.paused {
    opacity: 0.55;
  }
  .chip button {
    border: 0;
    border-radius: 99px;
    padding: 6px 10px;
    background: var(--soft);
    font-weight: 600;
    cursor: pointer;
    min-height: 32px;
  }
  dialog {
    border: 0;
    padding: 0;
    border-radius: 18px;
    background: var(--raise);
    color: var(--ink);
    width: min(640px, calc(100% - 24px));
    max-height: calc(100% - 24px);
    box-shadow:
      0 30px 80px rgb(0 0 0 / 45%),
      0 0 0 1px var(--line);
  }
  dialog::backdrop {
    background: rgb(5 10 8 / 55%);
  }
  .box {
    padding: 0 18px 18px;
    display: grid;
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    padding: 16px 0 10px;
    border-bottom: 1px solid var(--line);
  }
  h2 {
    margin: 0;
    font-size: 20px;
    flex: 1;
  }
  .x {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border: 0;
    background: var(--soft);
    cursor: pointer;
  }
  .sub {
    color: var(--mute);
    font-size: 14px;
    margin: 0;
  }
  .opt {
    display: flex;
    gap: 8px;
    align-items: center;
    font-weight: 600;
  }
  .seg {
    display: flex;
    gap: 6px;
  }
  .seg button {
    padding: 7px 14px;
    border-radius: 99px;
    border: 1px solid var(--line);
    background: var(--soft);
    cursor: pointer;
    font-weight: 600;
  }
  .seg button[aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
  }
  hr {
    border: 0;
    border-top: 1px solid var(--line);
    width: 100%;
  }
  .row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .msg {
    margin: 0;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--okbg);
    font-size: 14px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
  }
  .list li {
    background: var(--soft);
    border-radius: 12px;
    padding: 10px 12px;
    display: grid;
    gap: 8px;
  }
  .meta {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .meta b {
    overflow-wrap: anywhere;
  }
  .meta small {
    color: var(--mute);
  }
  pre {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--ink2);
    white-space: pre-wrap;
    max-height: 120px;
    overflow: auto;
  }
  .acts {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .toast {
    position: fixed;
    left: 50%;
    top: 70px;
    transform: translateX(-50%);
    z-index: 20;
    margin: 0;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--raise);
    color: var(--warn);
    box-shadow: 0 0 0 1px var(--line);
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .toast button {
    border: 0;
    background: none;
    cursor: pointer;
    color: var(--mute);
  }
  .webcam {
    position: fixed;
    z-index: 8;
    width: 190px;
    height: 190px;
    padding: 0;
    border: 3px solid var(--acc);
    border-radius: 50%;
    overflow: hidden;
    cursor: pointer;
    background: #000;
    box-shadow: 0 10px 30px rgb(0 0 0 / 35%);
  }
  .webcam video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scaleX(-1);
  }
  .c0 {
    right: 24px;
    bottom: 84px;
  }
  .c1 {
    left: 24px;
    bottom: 84px;
  }
  .c2 {
    left: 24px;
    top: 74px;
  }
  .c3 {
    right: 80px;
    top: 74px;
  }
  @media (max-width: 720px) {
    .hide-s {
      display: none;
    }
  }
</style>
