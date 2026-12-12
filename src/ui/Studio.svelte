<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { chaptersText, editedName, formatTime, spliceMarks, stepRange } from '../record/chapters';
  import { Recorder, canRecord } from '../record/recorder';
  import {
    DEFAULT_QUALITY,
    QUALITIES,
    QUALITY_ORDER,
    isQuality,
    megabytesPerMinute,
    type Quality
  } from '../record/quality';
  import {
    disk,
    listVideos,
    openVideoFile,
    removeVideo,
    saveChapters,
    saveSteps,
    videoBlob,
    type VideoInfo
  } from '../record/videos';
  import type { Meta } from '../core';
  import { DESKTOP } from '../platform';
  import { saveBlob } from './files';
  import {
    Copy,
    Download,
    Film,
    FolderOpen,
    HardDrive,
    Mic,
    Pause,
    Play,
    Square,
    Trash,
    Video,
    Webcam,
    X,
    SquarePlay,
    RotateCcw,
    Scissors
  } from './icons';

  interface Props {
    /** Titre du cours (nom du fichier vidéo). */
    title: string;
    /** Titre de l'étape en cours, pour le premier chapitre. */
    chapter: string;
    /** Fin d'un enregistrement (pour quitter le mode caméra et montrer « Mes vidéos »). */
    onstop?: () => void;
    /** En-tête du cours (niveau, chapitre), pour le kit YouTube. */
    meta?: Meta;
    /** Étape en cours (repères pour « Refaire une étape »). */
    step?: number;
    /** Nouvelle prise : se placer au début de l'étape et l'écrire. */
    onretake?: (step: number) => void;
  }
  const { title, chapter, onstop, meta = {}, step = -1, onretake }: Props = $props();

  // montage (couper, refaire une étape) : chargé à la demande
  let Tools = $state<typeof import('./VideoTools.svelte').default | null>(null);
  let tools = $state<{ video: VideoInfo; mode: 'trim' | 'retake' } | null>(null);
  async function openTools(video: VideoInfo, mode: 'trim' | 'retake'): Promise<void> {
    Tools ??= (await import('./VideoTools.svelte')).default;
    dialog?.close();
    tools = { video, mode };
  }
  function toolsClosed(msg?: string): void {
    tools = null;
    if (msg) notice = msg;
    void openVideos();
  }
  /** Nouvelle prise en cours : vidéo d'origine et étape refaite. */
  let retake: { video: VideoInfo; step: number } | null = null;
  async function startRetake(video: VideoInfo, k: number): Promise<void> {
    tools = null;
    retake = { video, step: k };
    await start();
    if (phase !== 'recording') {
      retake = null;
      return;
    }
    onretake?.(k);
    await tick();
    recorder.mark(chapter, k);
  }

  // kit YouTube : chargé seulement quand on l’ouvre (hors du JavaScript de démarrage)
  let Kit = $state<typeof import('./YoutubeKit.svelte').default | null>(null);
  let kitFor = $state<VideoInfo | null>(null);
  async function openKit(v: VideoInfo): Promise<void> {
    Kit ??= (await import('./YoutubeKit.svelte')).default;
    kitFor = v;
  }

  const recorder = new Recorder();
  let phase = $state<'idle' | 'starting' | 'recording' | 'paused' | 'saving'>('idle');
  let elapsed = $state(0);
  let error = $state('');
  let notice = $state('');
  let mic = $state(true);
  const QUALITY_KEY = 'studio-tableau:qualite-video';
  const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(QUALITY_KEY);
  let quality = $state<Quality>(isQuality(saved) ? saved : DEFAULT_QUALITY);
  function setQuality(q: Quality): void {
    quality = q;
    try {
      localStorage.setItem(QUALITY_KEY, q);
    } catch {
      /* stockage indisponible : le choix vaut pour la séance */
    }
  }
  const perMinute = $derived(megabytesPerMinute(quality, mic));
  const sizeText = $derived(
    `${perMinute < 10 ? perMinute.toFixed(1).replace('.', ',') : Math.round(perMinute)} Mo par minute`
  );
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

  /** Enregistrement en pause ? (réactif : lit l’état du composant) */
  export function recordingPaused(): boolean {
    return phase === 'paused';
  }

  /** Pause ou reprise de l’enregistrement (Maj+P, mode caméra, fenêtre présentateur). */
  export function toggleRecordingPause(): void {
    togglePause();
  }

  /** Arrête l’enregistrement (Maj+S, mode caméra, fenêtre présentateur). */
  export function stopRecording(): void {
    void stop();
  }

  /** Nouveau chapitre (appelé à chaque nouvelle étape). */
  export function mark(t: string, k?: number): void {
    recorder.mark(t, k);
    // nouvelle prise : passer à l'étape suivante la termine
    if (retake && k !== undefined && k > retake.step && phase === 'recording') void stop();
  }

  async function start(): Promise<void> {
    error = '';
    notice = '';
    menu?.close();
    phase = 'starting';
    try {
      await recorder.start({ mic, quality }, title, () => void stop());
      if (!retake) recorder.mark(chapter || 'Introduction', step >= 0 ? step : undefined);
      phase = 'recording';
      timer = setInterval(() => (elapsed = recorder.chrono.elapsed), 250);
    } catch (e) {
      phase = 'idle';
      error =
        (e as DOMException)?.name === 'NotAllowedError'
          ? DESKTOP
            ? 'Capture refusée par le système : autorise l’enregistrement de l’écran pour Studio Tableau, ou utilise l’enregistreur du système (le mode caméra, M, cache l’interface).'
            : 'Enregistrement annulé : la capture de l’onglet a été refusée.'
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
    onstop?.();
    clearInterval(timer);
    phase = 'saving';
    try {
      const r = await recorder.stop();
      const re = retake;
      retake = null;
      if (r && re) await splice(re.video, re.step, r);
      else if (r)
        notice = `Vidéo enregistrée : ${formatTime(r.ms)}, ${(r.size / 1048576).toFixed(1)} Mo${r.engine === 'mediarecorder' ? ' (mode compatible)' : ''}.`;
    } catch (e) {
      error = `La vidéo n’a pas pu être finalisée : ${(e as Error).message}.`;
    }
    phase = 'idle';
    elapsed = 0;
    await openVideos();
  }

  let splicing = $state(0);
  /** Recolle la vidéo d'origine avec la nouvelle prise de l'étape `k`. */
  async function splice(
    orig: VideoInfo,
    k: number,
    take: { name: string; ms: number; marks: { t: number; title: string; step?: number }[] }
  ): Promise<void> {
    const steps = orig.steps;
    const range = steps && stepRange(steps.marks, k, steps.ms);
    const sorted = [...take.marks].sort((a, b) => a.t - b.t);
    const takeStart = sorted.find((m) => m.step === k)?.t;
    const takeEnd = Math.min(take.ms, sorted.find((m) => m.step !== undefined && m.step > k)?.t ?? take.ms);
    if (!steps || !range || takeStart === undefined || takeEnd - takeStart < 300) {
      error = 'Nouvelle prise trop courte : la vidéo d’origine est gardée telle quelle.';
      await removeVideo(take.name);
      return;
    }
    const name = editedName(orig.name, 'corrigee', new Date());
    const file = await openVideoFile(name);
    phase = 'saving';
    splicing = 0.001;
    try {
      const [a, b] = [await videoBlob(orig.name), await videoBlob(take.name)];
      if (!a || !b) throw new Error('vidéo introuvable');
      const ed = await import('../record/edit');
      await ed.spliceVideo(
        a,
        { blob: b, start: takeStart / 1000, end: takeEnd / 1000 },
        range.from / 1000,
        range.to / 1000,
        file,
        (p) => (splicing = Math.max(0.001, p))
      );
      const marks = spliceMarks(steps.marks, take.marks, range.from, range.to, takeStart, takeEnd);
      const ms = Math.round(range.from + (takeEnd - takeStart) + (steps.ms - range.to));
      const chapters = chaptersText(marks, ms);
      await saveChapters(name, chapters);
      saveSteps(name, { ms, marks });
      file.register(ms, chapters);
      await removeVideo(orig.name);
      notice = `Étape refaite : nouvelle vidéo de ${formatTime(ms)}.`;
    } catch (e) {
      file.discard();
      error = `La nouvelle prise n’a pas pu être recollée : ${(e as Error).message}. La vidéo d’origine est gardée.`;
    } finally {
      splicing = 0;
      await removeVideo(take.name);
    }
  }

  /** Ouvre la fenêtre « Enregistrer une vidéo » (menu de l’application de bureau). */
  export function openRecord(): void {
    if (phase === 'idle' && !menu?.open) menu?.showModal();
  }

  /** Ouvre « Mes vidéos » (aussi depuis l’en-tête). */
  export async function openVideos(): Promise<void> {
    confirmName = '';
    videos = await listVideos();
    if (!dialog?.open) dialog?.showModal();
  }

  /** Bureau : le fichier est déjà dans Vidéos/Studio Tableau, on le montre dans l’explorateur. */
  async function reveal(v: VideoInfo): Promise<void> {
    try {
      await (await disk())?.revealVideo(v.name);
    } catch (e) {
      error = `Impossible d’ouvrir le dossier : ${String(e)}`;
    }
  }

  async function openFolder(): Promise<void> {
    try {
      await (await disk())?.openVideosFolder();
    } catch (e) {
      error = `Impossible d’ouvrir le dossier : ${String(e)}`;
    }
  }

  async function download(v: VideoInfo): Promise<void> {
    if (DESKTOP) return reveal(v);
    const blob = await videoBlob(v.name);
    if (!blob) {
      error = 'Vidéo introuvable.';
      return;
    }
    await saveBlob(blob, v.name);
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
    class="btn rec hide-p"
    aria-label="Enregistrer"
    onclick={() => menu?.showModal()}
    disabled={phase === 'starting'}
    data-tip="Enregistrer une vidéo"
  >
    <i aria-hidden="true"></i><span class="lbl">Enregistrer</span>
  </button>
{:else}
  <div class="chip" role="group" aria-label="Enregistrement">
    <span class="t" class:paused={phase === 'paused'} role="timer">
      <i aria-hidden="true"></i>{formatTime(elapsed)}
    </span>
    <button
      onclick={togglePause}
      disabled={phase === 'saving'}
      aria-label={phase === 'paused' ? 'Reprendre' : 'Pause'}
      data-tip={phase === 'paused' ? 'Reprendre' : 'Pause'}
    >
      {#if phase === 'paused'}<Play size={16} />{:else}<Pause size={16} />{/if}
    </button>
    <button
      class="stop"
      onclick={() => void stop()}
      disabled={phase === 'saving'}
      aria-label={phase === 'saving' ? 'Enregistrement…' : 'Arrêter'}
      data-tip="Arrêter et enregistrer"
    >
      <Square size={14} />
    </button>
  </div>
{/if}

<dialog class="dlg s" bind:this={menu} aria-labelledby="rec-title">
  <div class="box">
    <header class="dh">
      <h2 id="rec-title">Enregistrer une vidéo</h2>
      <button class="x" aria-label="Fermer" onclick={() => menu?.close()}><X size={18} /></button>
    </header>
    {#if supported}
      <p class="sub">
        {#if DESKTOP}
          Choisis <b>la fenêtre Studio Tableau</b> (ou l’écran) quand le système le demande. La vidéo (MP4 H.264) est
          écrite au fil de l’eau dans <b>Vidéos › Studio Tableau</b> ; chaque étape devient un chapitre.
        {:else}
          Choisis <b>cet onglet</b> dans la fenêtre du navigateur. La vidéo (MP4 H.264) est écrite au fil de l’eau sur cet
          appareil ; chaque étape devient un chapitre.
        {/if}
      </p>
      <div class="card-g rows">
        <label class="row-opt">
          <span class="ic" aria-hidden="true"><Mic size={18} /></span>
          <span class="txt">Micro<small>Ta voix pendant l’explication</small></span>
          <input class="switch" type="checkbox" role="switch" bind:checked={mic} />
        </label>
        <div class="row-opt">
          <span class="ic" aria-hidden="true"><Film size={18} /></span>
          <span class="txt" id="q-lbl">Qualité<small>{QUALITIES[quality].hint} · au plus {sizeText}</small></span>
          <div class="segc" role="radiogroup" aria-label="Qualité">
            {#each QUALITY_ORDER as q (q)}
              <button role="radio" aria-checked={quality === q} onclick={() => setQuality(q)}>{q}</button>
            {/each}
          </div>
        </div>
      </div>
      <button class="btn rec-btn go" onclick={() => void start()}>
        <i aria-hidden="true"></i>Démarrer l’enregistrement
      </button>
    {:else}
      <p class="sub">
        {#if DESKTOP}
          Ce système ne permet pas à l’application de capturer sa fenêtre. Utilise l’enregistreur d’écran du système
          (Windows + Alt + R, Cmd + Maj + 5 sur Mac, ou OBS) : le mode caméra (M) cache l’interface.
        {:else}
          Ce navigateur ne sait pas capturer un onglet. Sur iPad, utilise l’enregistrement d’écran d’iPadOS (Centre de
          contrôle) : le mode caméra (M) cache l’interface.
        {/if}
      </p>
    {/if}
    <div class="row">
      <button class="btn" onclick={() => void toggleCam()} aria-pressed={cam}>
        <Webcam size={17} />{cam ? 'Masquer la webcam' : 'Afficher la webcam'}
      </button>
      <button
        class="btn"
        onclick={() => {
          menu?.close();
          void openVideos();
        }}
      >
        <Film size={17} />Mes vidéos…
      </button>
    </div>
  </div>
</dialog>

<dialog class="dlg" bind:this={dialog} aria-labelledby="vid-title">
  <div class="box">
    <header class="dh">
      <h2 id="vid-title">Mes vidéos</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}><X size={18} /></button>
    </header>
    {#if notice}<p class="msg" role="status">{notice}</p>{/if}
    <p class="where">
      <HardDrive size={16} />
      {#if DESKTOP}
        <span>
          Les vidéos sont de vrais fichiers, dans le dossier <b>Vidéos › Studio Tableau</b> de cet ordinateur : prêtes à monter
          ou à mettre en ligne.
        </span>
        <button class="btn" onclick={() => void openFolder()}><FolderOpen size={17} />Ouvrir le dossier</button>
      {:else}
        <span>
          Les vidéos restent <b>sur cet appareil</b>, dans l’espace privé du navigateur.
          <b>Télécharger</b> en fait une copie dans le dossier Téléchargements : fais-le avant d’effacer les données du site.
        </span>
      {/if}
    </p>
    {#if !videos.length}
      <div class="empty">
        <span aria-hidden="true"><Video size={26} /></span>
        <p class="sub">Aucune vidéo pour l’instant. Lance un enregistrement depuis le bouton <b>Enregistrer</b>.</p>
      </div>
    {/if}
    <ul class="list">
      {#each videos as v (v.name)}
        <li>
          <div class="head">
            <span class="thumb" aria-hidden="true"><Play size={18} /></span>
            <div class="meta">
              <b>{v.name}</b>
              <small>{size(v.size)}{v.ms ? ` · ${formatTime(v.ms)}` : ''}</small>
            </div>
          </div>
          {#if v.chapters}<pre aria-label="Chapitres">{v.chapters}</pre>{/if}
          <div class="acts">
            <button class="btn main" onclick={() => void download(v)}>
              {#if DESKTOP}<FolderOpen size={17} />Afficher dans le dossier{:else}<Download size={17} />Télécharger{/if}
            </button>
            <button class="btn" onclick={() => void openKit(v)}><SquarePlay size={17} />Kit YouTube</button>
            <button class="btn" onclick={() => void openTools(v, 'trim')}><Scissors size={17} />Couper</button>
            {#if v.steps}<button class="btn" onclick={() => void openTools(v, 'retake')}>
                <RotateCcw size={17} />Refaire une étape
              </button>{/if}
            {#if v.chapters}<button class="btn" onclick={() => void copyChapters(v)}>
                <Copy size={17} />Copier les chapitres
              </button>{/if}
            <button class="btn ghost del" class:danger={confirmName === v.name} onclick={() => void remove(v)}>
              <Trash size={17} />{confirmName === v.name ? 'Confirmer ?' : 'Supprimer'}
            </button>
          </div>
        </li>
      {/each}
    </ul>
  </div>
</dialog>

{#if Tools && tools}
  <Tools
    video={tools.video}
    mode={tools.mode}
    onretake={(k) => tools && void startRetake(tools.video, k)}
    onclose={toolsClosed}
  />
{/if}

{#if splicing}<p class="toast info" role="status">Montage de la nouvelle prise… {Math.round(splicing * 100)} %</p>{/if}

{#if Kit && kitFor}
  <Kit {title} {meta} chapters={kitFor.chapters} video={kitFor.name} onclose={() => (kitFor = null)} />
{/if}

{#if error}<p class="toast" role="alert">
    {error} <button aria-label="Fermer" onclick={() => (error = '')}><X size={16} /></button>
  </p>{/if}

{#if cam && camStream}
  <button class="webcam c{camCorner}" title="Changer de coin" onclick={() => (camCorner = (camCorner + 1) % 4)}>
    <video use:camVideo={camStream} autoplay muted playsinline aria-label="Webcam"></video>
  </button>
{/if}

<style>
  .rec {
    background: color-mix(in srgb, var(--rec) 12%, transparent);
    color: var(--ink);
    padding: 0 14px 0 12px;
  }
  .rec:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rec) 20%, transparent);
  }
  .rec i,
  .go i,
  .t i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: currentColor;
    flex: none;
  }
  .rec i {
    background: var(--rec);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--rec) 22%, transparent);
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 3px 3px 12px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--rec) 14%, transparent);
  }
  .chip .t {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-right: 4px;
    color: var(--ink);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .chip .t i {
    background: var(--rec);
    animation: blink 1.2s ease-in-out infinite;
  }
  .chip .t.paused {
    opacity: 0.55;
  }
  .chip .t.paused i {
    animation: none;
  }
  @keyframes blink {
    50% {
      opacity: 0.25;
    }
  }
  .chip button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: 50%;
    background: var(--raise);
    color: var(--ink);
    cursor: pointer;
  }
  .chip .stop {
    background: #c62828;
    color: #fff;
  }
  .glyph.rec-g {
    background: color-mix(in srgb, var(--rec) 14%, transparent);
    color: var(--rec);
  }
  .rows {
    display: grid;
    padding: 4px 16px;
  }
  .row-opt {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
  }
  .row-opt + .row-opt {
    border-top: 1px solid var(--hair);
  }
  .ic {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    background: var(--raise);
    color: var(--ink2);
    box-shadow: var(--shadow-1);
    flex: none;
  }
  .txt {
    flex: 1;
    display: grid;
    font-weight: 600;
  }
  .txt small {
    font-weight: 400;
    font-size: 13px;
    color: var(--mute);
  }
  /* interrupteur façon iOS */
  .switch {
    appearance: none;
    width: 46px;
    height: 28px;
    margin: 0;
    border-radius: 8px;
    background: var(--fill-2);
    position: relative;
    cursor: pointer;
    transition: background 0.2s var(--ease);
    flex: none;
  }
  .switch::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 2px 6px rgb(0 0 0 / 25%);
    transition: transform 0.2s var(--ease);
  }
  .switch:checked {
    background: var(--ok);
  }
  .switch:checked::after {
    transform: translateX(18px);
  }
  .go {
    min-height: 50px;
    border-radius: 10px;
    font-size: 16px;
    gap: 10px;
  }
  .row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .row .btn {
    flex: 1;
  }
  .where {
    margin: 0;
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 12px 14px;
    border-radius: var(--r);
    background: var(--infobg);
    color: var(--ink2);
    font-size: 13px;
    line-height: 1.5;
  }
  .where > :global(svg) {
    margin-top: 2px;
    color: var(--acc);
  }
  .where .btn {
    flex: none;
    align-self: center;
  }
  .empty {
    display: grid;
    justify-items: center;
    gap: 10px;
    padding: 24px 12px;
    text-align: center;
  }
  .empty span {
    width: 56px;
    height: 56px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    background: var(--fill);
    color: var(--mute);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
  }
  .list:empty {
    display: none;
  }
  .list li {
    border-radius: 10px;
    padding: 14px;
    display: grid;
    gap: 12px;
    background: var(--fill);
  }
  .head {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .thumb {
    width: 64px;
    height: 44px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex: none;
    color: var(--ink2);
    background: var(--raise);
    box-shadow: 0 0 0 1px var(--hair);
  }
  .meta {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .meta b {
    overflow-wrap: anywhere;
    font-size: 14px;
    font-weight: 650;
  }
  .meta small {
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  pre {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--raise);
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
  .acts .del {
    margin-left: auto;
  }
  .toast {
    position: fixed;
    left: 50%;
    top: 74px;
    transform: translateX(-50%);
    z-index: 20;
    margin: 0;
    padding: 10px 10px 10px 16px;
    border-radius: 10px;
    background: var(--raise);
    color: var(--warn);
    box-shadow: var(--shadow-pop);
    display: flex;
    gap: 10px;
    align-items: center;
    font-size: 14px;
  }
  .toast.info {
    color: var(--ink);
  }
  .toast button {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 50%;
    background: var(--fill);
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
  @media (max-width: 1180px) {
    .rec {
      width: 40px;
      padding: 0;
    }
    .rec .lbl {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
  @media (max-width: 560px) {
    .hide-p {
      display: none;
    }
  }
</style>
