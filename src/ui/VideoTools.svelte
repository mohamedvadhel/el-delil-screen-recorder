<script lang="ts">
  /**
   * Montage d'une vidéo de « Mes vidéos » : couper le début et la fin, ou choisir une étape à refaire.
   * Chargé à la demande.
   */
  import { onDestroy, onMount, untrack } from 'svelte';
  import { chaptersText, editedName, formatTime, stepsOf, trimMarks } from '../record/chapters';
  import { openVideoFile, removeVideo, saveChapters, saveSteps, videoBlob, type VideoInfo } from '../record/videos';
  import { RotateCcw, Scissors, X } from './icons';

  interface Props {
    video: VideoInfo;
    mode: 'trim' | 'retake';
    /** Étape choisie pour une nouvelle prise. */
    onretake: (step: number) => void;
    /** Fin du montage (message à afficher), ou fermeture. */
    onclose: (notice?: string) => void;
  }
  const { video, mode, onretake, onclose }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let player: HTMLVideoElement | undefined = $state();
  let url = $state('');
  let total = $state(0); // s
  let start = $state(0);
  let end = $state(0);
  let busy = $state(false);
  let progress = $state(0);
  let error = $state('');
  let replace = $state(true);

  const steps = $derived(video.steps ? stepsOf(video.steps.marks, video.steps.ms) : []);

  onMount(() => {
    dialog?.showModal();
    if (untrack(() => mode) === 'trim') void load();
  });
  onDestroy(() => {
    if (url) URL.revokeObjectURL(url);
  });

  async function load(): Promise<void> {
    const blob = await videoBlob(video.name);
    if (!blob) {
      error = 'Vidéo introuvable.';
      return;
    }
    url = URL.createObjectURL(blob);
    const ed = await import('../record/edit');
    total = await ed.duration(blob);
    end = total;
  }

  const fmt = (s: number): string => `${formatTime(s * 1000)}.${Math.floor((s % 1) * 10)}`;

  function seek(t: number): void {
    if (player) player.currentTime = t;
  }
  function setStart(t: number): void {
    start = Math.min(Math.max(0, t), end - 0.5);
    seek(start);
  }
  function setEnd(t: number): void {
    end = Math.max(Math.min(total, t), start + 0.5);
    seek(end);
  }

  async function trim(): Promise<void> {
    error = '';
    busy = true;
    progress = 0;
    const name = editedName(video.name, 'coupee', new Date());
    const file = await openVideoFile(name);
    try {
      const blob = await videoBlob(video.name);
      if (!blob) throw new Error('vidéo introuvable');
      const ed = await import('../record/edit');
      await ed.trimVideo(blob, start, end, file, (p) => (progress = p));
      const ms = Math.round((end - start) * 1000);
      const marks = video.steps ? trimMarks(video.steps.marks, start * 1000, end * 1000) : [];
      const chapters = marks.length ? chaptersText(marks, ms) : '';
      await saveChapters(name, chapters);
      if (marks.length) saveSteps(name, { ms, marks });
      file.register(ms, chapters);
      if (replace) await removeVideo(video.name);
      onclose(`Vidéo coupée : ${formatTime(ms)}${replace ? '' : ' (l’original est gardé)'}.`);
    } catch (e) {
      file.discard();
      error = `Coupe impossible : ${(e as Error).message}.`;
    } finally {
      busy = false;
    }
  }
</script>

<dialog class="dlg l" bind:this={dialog} aria-labelledby="vt-title" onclose={() => onclose()}>
  <div class="box">
    <header class="dh">
      <h2 id="vt-title">{mode === 'trim' ? 'Couper la vidéo' : 'Refaire une étape'}</h2>
      <button class="x" aria-label="Fermer" disabled={busy} onclick={() => dialog?.close()}><X size={18} /></button>
    </header>
    {#if error}<p class="msg err" role="alert">{error}</p>{/if}

    {#if mode === 'trim'}
      <p class="sub">Choisis le début et la fin à garder : le reste est retiré. Les chapitres suivent.</p>
      {#if url}
        <!-- svelte-ignore a11y_media_has_caption -->
        <video bind:this={player} src={url} controls preload="metadata"></video>
        <div class="cuts">
          <label>
            <span>Début <b>{fmt(start)}</b></span>
            <input
              type="range"
              min="0"
              max={total}
              step="0.1"
              value={start}
              oninput={(e) => setStart(Number(e.currentTarget.value))}
              aria-label="Début"
            />
            <button class="btn" onclick={() => setStart(player?.currentTime ?? 0)}>Début ici</button>
          </label>
          <label>
            <span>Fin <b>{fmt(end)}</b></span>
            <input
              type="range"
              min="0"
              max={total}
              step="0.1"
              value={end}
              oninput={(e) => setEnd(Number(e.currentTarget.value))}
              aria-label="Fin"
            />
            <button class="btn" onclick={() => setEnd(player?.currentTime ?? total)}>Fin ici</button>
          </label>
        </div>
        <label class="keep">
          <input type="checkbox" bind:checked={replace} /> Remplacer la vidéo d’origine
        </label>
        <button class="btn main" disabled={busy || end - start < 0.5} onclick={() => void trim()}>
          <Scissors size={17} />{busy ? `Coupe… ${Math.round(progress * 100)} %` : `Garder ${fmt(end - start)}`}
        </button>
      {:else if !error}
        <p class="sub">Chargement…</p>
      {/if}
    {:else}
      <p class="sub">
        Choisis l’étape ratée : l’enregistrement repart au début de cette étape, et s’arrête tout seul quand tu passes à
        la suivante. La nouvelle prise remplace l’ancienne dans la vidéo.
      </p>
      {#if steps.length}
        <ul class="steps">
          {#each steps as s (s.step)}
            <li>
              <span class="t">{formatTime(s.from)} – {formatTime(s.to)}</span>
              <span class="n">{s.title}</span>
              <button class="btn" onclick={() => onretake(s.step)}><RotateCcw size={16} />Refaire</button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="msg">Cette vidéo n’a pas de repères d’étapes (enregistrée avec une version précédente).</p>
      {/if}
    {/if}
  </div>
</dialog>

<style>
  video {
    width: 100%;
    max-height: 46vh;
    border-radius: 10px;
    background: #000;
  }
  .cuts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .cuts label {
    display: grid;
    gap: 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .cuts b {
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  .cuts .btn {
    justify-self: start;
  }
  input[type='range'] {
    width: 100%;
    accent-color: var(--acc);
  }
  .keep {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 6px;
    max-height: 50vh;
    overflow: auto;
  }
  .steps li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--fill);
  }
  .steps .t {
    font-size: 12px;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .steps .n {
    font-weight: 600;
  }
</style>
