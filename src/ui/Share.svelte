<script lang="ts">
  import type { Lesson } from '../core';
  import type { InkJSON } from '../ink/model';
  import { fileBase } from '../storage/bundle';
  import { downloadText, exportBundle, library } from './library.svelte';

  interface Props {
    lesson: Lesson;
    /** Affiche toute la correction puis ouvre l'impression du navigateur. */
    onprint: () => void;
    /** Annotations du cours ouvert (null tant qu'elles ne sont pas chargées). */
    ink: () => InkJSON | null;
  }
  const { lesson, onprint, ink }: Props = $props();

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
        import('./theme.css?raw'),
        import('./board.css?raw')
      ]);
      const title = library.current.title;
      const html = studentHtml(lesson, title, theme.default + board.default);
      downloadText(html, `${fileBase(title)}-correction.html`, 'text/html');
      notice = 'Correction élève téléchargée : un seul fichier .html, à envoyer tel quel (il s’ouvre hors ligne).';
    } catch {
      notice = 'La correction élève n’a pas pu être produite.';
    } finally {
      busy = false;
    }
  }

  function bundle(): void {
    exportBundle(ink());
    notice = 'Archive .tableau.zip téléchargée : elle s’ouvre avec « Ouvrir… » sur un autre appareil.';
  }
</script>

<dialog bind:this={dialog} aria-labelledby="share-title">
  <div class="box">
    <header>
      <h2 id="share-title">Partager le cours</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}>✕</button>
    </header>
    {#if notice}<p class="msg" role="status">{notice}</p>{/if}
    <button class="item" onclick={print}>
      <b>Imprimer la fiche</b>
      <span>
        Toute la correction sur fond blanc, sans les boutons ; « Enregistrer au format PDF » dans la fenêtre
        d’impression.
      </span>
    </button>
    <button class="item" onclick={() => void student()} disabled={busy}>
      <b>Correction élève (.html)</b>
      <span>Un fichier autonome : l’élève ouvre les étapes une par une. Sans tes notes ni tes annotations.</span>
    </button>
    <button class="item" onclick={bundle}>
      <b>Cours et annotations (.tableau.zip)</b>
      <span>Le texte, les annotations et les brouillons, pour continuer sur un autre appareil ou les transmettre.</span>
    </button>
  </div>
</dialog>

<style>
  dialog {
    border: 0;
    padding: 0;
    border-radius: 18px;
    background: var(--raise);
    color: var(--ink);
    width: min(560px, calc(100% - 24px));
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
    gap: 10px;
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
  .item {
    display: grid;
    gap: 3px;
    text-align: left;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--soft);
    cursor: pointer;
  }
  .item:hover {
    border-color: var(--acc);
  }
  .item:disabled {
    opacity: 0.5;
    cursor: wait;
  }
  .item span {
    color: var(--mute);
    font-size: 14px;
  }
  .msg {
    margin: 0;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--okbg);
    font-size: 14px;
  }
</style>
