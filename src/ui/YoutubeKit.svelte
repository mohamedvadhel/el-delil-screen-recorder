<script lang="ts">
  /**
   * Kit YouTube d'une vidéo : miniature, titre, description (avec chapitres) et mots-clés, prêts à
   * copier dans YouTube Studio. Chargé à la demande depuis « Mes vidéos ».
   */
  import { onMount, untrack } from 'svelte';
  import type { Meta } from '../core';
  import { LIMITS, youtubeKit } from '../record/youtube';
  import { saveBlob } from './files';
  import { Check, Copy, Download, X } from './icons';
  import { THUMB, drawThumbnail, thumbnailBlob } from './thumbnail';

  interface Props {
    /** Titre du cours. */
    title: string;
    meta: Meta;
    /** Chapitres de la vidéo. */
    chapters: string;
    /** Nom du fichier vidéo (pour nommer la miniature). */
    video: string;
    onclose: () => void;
  }
  const { title, meta, chapters, video, onclose }: Props = $props();

  const BRAND = 'El Delil';
  // valeurs de départ, modifiables ensuite (le cours ne change pas pendant que la fenêtre est ouverte)
  const kit = untrack(() =>
    youtubeKit({ title, chapitre: meta.chapitre, niveau: meta.niveau, chapters, channel: BRAND })
  );
  let ytTitle = $state(kit.title);
  let description = $state(kit.description);
  let tags = $state(kit.tags.join(', '));
  let thumbText = $state(untrack(() => title));
  const eyebrow = $derived([meta.niveau, meta.chapitre].filter(Boolean).join(' · ') || 'Mathématiques');

  let dialog: HTMLDialogElement | undefined = $state();
  let canvas: HTMLCanvasElement | undefined = $state();
  let copied = $state('');
  let notice = $state('');

  $effect(() => {
    if (canvas) drawThumbnail(canvas, { title: thumbText, eyebrow, brand: BRAND });
  });

  onMount(() => dialog?.showModal());

  async function copy(what: string, text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      copied = what;
      setTimeout(() => {
        if (copied === what) copied = '';
      }, 1500);
    } catch {
      notice = 'Copie impossible : sélectionne le texte à la main.';
    }
  }

  async function downloadThumb(): Promise<void> {
    const blob = await thumbnailBlob({ title: thumbText, eyebrow, brand: BRAND });
    if (!blob) return;
    const saved = await saveBlob(blob, video.replace(/\.(mp4|webm)$/i, '') + '-miniature.png');
    if (saved) notice = 'Miniature enregistrée : dans YouTube Studio, « Importer une miniature ».';
  }
</script>

<dialog class="dlg l" bind:this={dialog} aria-labelledby="kit-title" {onclose}>
  <div class="box">
    <header class="dh">
      <h2 id="kit-title">Kit YouTube</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}><X size={18} /></button>
    </header>
    <p class="sub">Tout est prêt à coller dans YouTube Studio ; modifie ce que tu veux avant de copier.</p>
    {#if notice}<p class="msg" role="status">{notice}</p>{/if}

    <div class="grid">
      <section class="thumb" aria-label="Miniature">
        <canvas bind:this={canvas} width={THUMB.width} height={THUMB.height} aria-label="Aperçu de la miniature"
        ></canvas>
        <label class="field">
          <span>Texte de la miniature</span>
          <input bind:value={thumbText} maxlength="90" />
        </label>
        <button class="btn main" onclick={() => void downloadThumb()}>
          <Download size={17} />Télécharger la miniature (1280×720)
        </button>
      </section>

      <section class="texts">
        <div class="field">
          <span class="lbl">
            <label for="kit-t">Titre</label>
            <small>{ytTitle.length} / {LIMITS.title}</small>
          </span>
          <div class="row">
            <input id="kit-t" bind:value={ytTitle} maxlength={LIMITS.title} />
            <button class="btn" onclick={() => void copy('title', ytTitle)} aria-label="Copier le titre">
              {#if copied === 'title'}<Check size={17} />{:else}<Copy size={17} />{/if}
            </button>
          </div>
        </div>
        <div class="field">
          <span class="lbl">
            <label for="kit-d">Description</label>
            <small>{description.length} / {LIMITS.description}</small>
          </span>
          <textarea id="kit-d" bind:value={description} rows="10" maxlength={LIMITS.description}></textarea>
          <button class="btn" onclick={() => void copy('desc', description)}>
            {#if copied === 'desc'}<Check size={17} />Copiée{:else}<Copy size={17} />Copier la description{/if}
          </button>
        </div>
        <div class="field">
          <span class="lbl">
            <label for="kit-k">Mots-clés</label>
            <small>{tags.length} / {LIMITS.tags}</small>
          </span>
          <div class="row">
            <input id="kit-k" bind:value={tags} maxlength={LIMITS.tags} />
            <button class="btn" onclick={() => void copy('tags', tags)} aria-label="Copier les mots-clés">
              {#if copied === 'tags'}<Check size={17} />{:else}<Copy size={17} />{/if}
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</dialog>

<style>
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }
  @media (max-width: 820px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .thumb,
  .texts {
    display: grid;
    gap: 14px;
  }
  canvas {
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
  }
  .field {
    display: grid;
    gap: 6px;
    font-size: 13px;
    color: var(--ink2);
  }
  .lbl {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .lbl small {
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  .row input {
    flex: 1;
    min-width: 0;
  }
  input,
  textarea {
    box-sizing: border-box;
    width: 100%;
    padding: 9px 12px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--fill);
    color: var(--ink);
    font-size: 14px;
  }
  textarea {
    resize: vertical;
    line-height: 1.5;
    font-family: inherit;
  }
  .field > .btn {
    justify-self: start;
  }
</style>
