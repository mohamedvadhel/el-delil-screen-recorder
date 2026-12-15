<script lang="ts">
  import { ensureRenderers } from '../render/lazy';
  import { Archive, ChevronRight, FileCode, Printer, X } from './icons';
  import type { Lesson } from '../core';
  import type { InkJSON } from '../ink/model';
  import { fileBase } from '../storage/bundle';
  import { SAVED, downloadText, exportBundle, library } from './library-store.svelte';

  import { DESKTOP } from '../platform';
  interface Props {
    companion: () => void;
    paired: boolean;
    lesson: Lesson;
    /** Affiche toute la correction puis ouvre l'impression du navigateur. */
    onprint: () => void;
    /** Annotations du cours ouvert (null tant qu'elles ne sont pas chargées). */
    ink: () => InkJSON | null;
  }
  const { lesson, onprint, ink, companion, paired }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let busy = $state(false);
  let notice = $state('');

  export function open(): void {
    notice = '';
    dialog?.showModal();
  }

  function print(): void {
    dialog?.close();
    onprint();
  }

  async function student(): Promise<void> {
    busy = true;
    try {
      // chargés à la demande : rien de tout cela n'est utile au démarrage
      const [{ studentHtml }, theme, board] = await Promise.all([
        import('../render/student'),
        import('./theme.css?inline'),
        import('./board.css?inline'),
        ensureRenderers(lesson)
      ]);
      const title = library.current.title;
      const html = studentHtml(lesson, title, theme.default + board.default);
      if (await downloadText(html, `${fileBase(title)}-correction.html`, 'text/html'))
        notice = `Correction élève ${SAVED} : un seul fichier .html, à envoyer tel quel (il s’ouvre hors ligne).`;
    } catch {
      notice = 'La correction élève n’a pas pu être produite.';
    } finally {
      busy = false;
    }
  }

  async function bundle(): Promise<void> {
    if (await exportBundle(ink()))
      notice = `Archive .tableau.zip ${SAVED} : elle s’ouvre avec « Ouvrir… » sur un autre appareil.`;
  }
</script>

<dialog class="dlg s" bind:this={dialog} aria-labelledby="share-title">
  <div class="box">
    <header class="dh">
      <h2 id="share-title">Partager le cours</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}><X size={18} /></button>
    </header>
    {#if notice}<p class="msg" role="status">{notice}</p>{/if}
    {#if !DESKTOP || /Windows/.test(navigator.userAgent)}
      <button
        class="item"
        onclick={() => {
          dialog?.close();
          companion();
        }}
      >
        <span class="ic" aria-hidden="true"><ChevronRight size={20} /></span>
        <span class="tx">
          <b>{paired ? 'Gérer la tablette' : DESKTOP ? 'Connecter un appareil' : 'Connecter une tablette'}</b>
          <span>Compagnon · téléphone ou tablette, stylet et commandes privées.</span>
        </span>
      </button>
    {/if}
    <button class="item" onclick={print}>
      <span class="ic" aria-hidden="true"><Printer size={20} /></span>
      <span class="tx">
        <b>Imprimer la fiche</b>
        <span>
          Toute la correction sur fond blanc, sans les boutons ; « Enregistrer au format PDF » dans la fenêtre
          d’impression.
        </span>
      </span>
      <ChevronRight size={18} class="go" />
    </button>
    <button class="item" onclick={() => void student()} disabled={busy}>
      <span class="ic" aria-hidden="true"><FileCode size={20} /></span>
      <span class="tx">
        <b>Correction élève (.html)</b>
        <span>Un fichier autonome : l’élève ouvre les étapes une par une. Sans tes notes ni tes annotations.</span>
      </span>
      <ChevronRight size={18} class="go" />
    </button>
    <button class="item" onclick={() => void bundle()}>
      <span class="ic" aria-hidden="true"><Archive size={20} /></span>
      <span class="tx">
        <b>Cours et annotations (.tableau.zip)</b>
        <span>
          Le texte, les annotations et les brouillons, pour continuer sur un autre appareil ou les transmettre.
        </span>
      </span>
      <ChevronRight size={18} class="go" />
    </button>
  </div>
</dialog>

<style>
  .item {
    display: flex;
    align-items: center;
    gap: 14px;
    text-align: left;
    padding: 14px 14px 14px 14px;
    border-radius: 10px;
    border: 0;
    background: var(--fill);
    cursor: pointer;
    transition:
      background 0.15s,
      transform 0.15s var(--ease);
  }
  .item:hover {
    background: var(--fill-2);
  }
  .item:active {
    transform: scale(0.99);
  }
  .item:disabled {
    opacity: 0.5;
    cursor: wait;
  }
  .ic {
    width: 42px;
    height: 42px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    flex: none;
    background: var(--raise);
    color: var(--acc);
    box-shadow: var(--shadow-1);
  }
  .tx {
    flex: 1;
    display: grid;
    gap: 2px;
  }
  .tx b {
    font-weight: 650;
    letter-spacing: -0.01em;
  }
  .tx span {
    color: var(--mute);
    font-size: 13px;
    line-height: 1.45;
  }
  .item :global(.go) {
    color: var(--mute);
  }
</style>
