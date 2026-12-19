<script lang="ts">
  import { DESKTOP } from '../platform';
  import { BookOpen, Download, FolderOpen, RotateCcw, X } from './icons';
  import { onMount } from 'svelte';
  import {
    allLessons,
    exportBackup,
    importBackup,
    importFiles,
    isBuiltin,
    library,
    openLesson,
    removeLesson
  } from './library-store.svelte';
  import { programmeLesson } from './programme';

  interface Props {
    /** Après la restauration d'une sauvegarde (relire les annotations affichées). */
    onrestore: () => void;
  }
  const { onrestore }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let confirmId = $state('');
  let usage = $state('');
  let installEvent: (Event & { prompt: () => Promise<void> }) | null = $state(null);
  // déjà installée : PWA en mode autonome, ou application de bureau
  const standalone = DESKTOP || (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches);
  const ios =
    typeof navigator !== 'undefined' && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;

  const lessons = $derived(allLessons());
  const date = (id: string, t: number): string =>
    t
      ? new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
      : programmeLesson(id)
        ? 'programme 7e D'
        : 'exemple';

  export async function open(): Promise<void> {
    confirmId = '';
    dialog?.showModal();
    try {
      const e = await navigator.storage?.estimate?.();
      if (e?.usage !== undefined) usage = `${(e.usage / 1048576).toFixed(1)} Mo utilisés sur cet appareil`;
    } catch {
      usage = '';
    }
  }

  onMount(() => {
    const f = (e: Event): void => {
      e.preventDefault();
      installEvent = e as Event & { prompt: () => Promise<void> };
    };
    window.addEventListener('beforeinstallprompt', f);
    return () => window.removeEventListener('beforeinstallprompt', f);
  });

  function choose(id: string): void {
    openLesson(id);
    dialog?.close();
  }

  async function remove(id: string): Promise<void> {
    if (confirmId !== id) {
      confirmId = id;
      return;
    }
    confirmId = '';
    await removeLesson(id);
  }

  async function restore(f: File | undefined): Promise<void> {
    if (f && (await importBackup(f))) onrestore();
  }

  async function add(files: File[]): Promise<void> {
    if (await importFiles(files)) onrestore();
  }

  async function install(): Promise<void> {
    await installEvent?.prompt();
    installEvent = null;
  }
</script>

<dialog class="dlg" bind:this={dialog} aria-labelledby="lib-title">
  <div class="box">
    <header class="dh">
      <h2 id="lib-title">Bibliothèque</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}><X size={18} /></button>
    </header>

    {#if library.error}<p class="msg err" role="alert">{library.error}</p>{/if}
    {#if library.notice}<p class="msg" role="status">{library.notice}</p>{/if}

    <ul class="list" aria-label="Cours de la bibliothèque">
      {#each lessons as l (l.id)}
        <li class:cur={l.id === library.current.id}>
          <button class="open" onclick={() => choose(l.id)}>
            <span class="doc" aria-hidden="true"><BookOpen size={18} /></span>
            <span>
              <b>{l.title}</b>
              <small>{l.chapitre ? `${l.chapitre} · ` : ''}{date(l.id, l.updatedAt)}</small>
            </span>
          </button>
          {#if !isBuiltin(l.id) || l.updatedAt}
            <button
              class="btn ghost del"
              class:danger={confirmId === l.id}
              aria-label={confirmId === l.id ? `Confirmer la suppression de ${l.title}` : `Supprimer ${l.title}`}
              onclick={() => void remove(l.id)}
            >
              {confirmId === l.id ? 'Confirmer ?' : 'Supprimer'}
            </button>
          {/if}
        </li>
      {/each}
    </ul>

    <section>
      <h3>Fichiers</h3>
      <label class="btn">
        <FolderOpen size={17} />Ajouter des cours (.md, .zip)…
        <input
          type="file"
          accept=".md,.txt,.zip,text/markdown,text/plain,application/zip"
          multiple
          hidden
          onchange={(e) => void add([...(e.currentTarget.files ?? [])])}
        />
      </label>
      <button class="btn" onclick={() => void exportBackup()}>
        <Download size={17} />Sauvegarder toute la bibliothèque
      </button>
      <label class="btn">
        <RotateCcw size={17} />Restaurer une sauvegarde…
        <input
          type="file"
          accept=".json,application/json"
          hidden
          onchange={(e) => void restore(e.currentTarget.files?.[0])}
        />
      </label>
      <p class="sub">
        Les cours, annotations et brouillons restent sur cet appareil. La restauration accepte aussi la sauvegarde du
        prototype (« Sauvegarder toute la bibliothèque » dans <code>studio.html</code>).
        {#if usage}<br />{usage}.{/if}
      </p>
    </section>

    {#if !standalone}
      <section>
        <h3>Installer l’application</h3>
        {#if installEvent}
          <button class="btn main" onclick={() => void install()}>Installer Studio Tableau</button>
        {:else if ios}
          <p class="sub">Sur iPad : bouton Partager de Safari, puis « Sur l’écran d’accueil ».</p>
        {:else}
          <p class="sub">Dans Chrome ou Edge : icône d’installation dans la barre d’adresse.</p>
        {/if}
        <p class="sub">Une fois ouverte une première fois, l’application fonctionne sans connexion.</p>
      </section>
    {/if}
  </div>
</dialog>

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 4px;
    display: grid;
    gap: 2px;
    border-radius: 10px;
    background: var(--fill);
  }
  .list li {
    display: flex;
    align-items: center;
    gap: 8px;
    border-radius: 11px;
    padding: 2px 8px 2px 2px;
  }
  .list li.cur {
    background: var(--raise);
    box-shadow: var(--shadow-1);
  }
  .open {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    padding: 8px 10px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: inherit;
    cursor: pointer;
    min-height: 48px;
  }
  .open .doc {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex: none;
    background: var(--fill);
    color: var(--mute);
  }
  .cur .open .doc {
    background: color-mix(in srgb, var(--acc) 16%, transparent);
    color: var(--acc);
  }
  .open span:last-child {
    display: grid;
    gap: 1px;
    min-width: 0;
  }
  .open b {
    font-weight: 650;
    letter-spacing: -0.01em;
  }
  .open small {
    color: var(--mute);
    font-size: 13px;
  }
  .del {
    min-height: 34px;
    padding: 0 12px;
    font-size: 13px;
  }
  section {
    border-radius: 10px;
    padding: 16px 18px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    border: 1px solid var(--hair);
  }
  section h3,
  section .sub {
    flex-basis: 100%;
  }
  section h3 {
    margin: 0 0 4px;
  }
  section .sub {
    font-size: 13px;
  }
</style>
