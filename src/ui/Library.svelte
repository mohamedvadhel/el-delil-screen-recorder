<script lang="ts">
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
  } from './library.svelte';

  interface Props {
    /** Après la restauration d'une sauvegarde (relire les annotations affichées). */
    onrestore: () => void;
  }
  const { onrestore }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let confirmId = $state('');
  let usage = $state('');
  let installEvent: (Event & { prompt: () => Promise<void> }) | null = $state(null);
  const standalone = typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches;
  const ios =
    typeof navigator !== 'undefined' && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;

  const lessons = $derived(allLessons());
  const date = (t: number): string =>
    t ? new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'exemple';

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

<dialog bind:this={dialog} aria-labelledby="lib-title">
  <div class="box">
    <header>
      <h2 id="lib-title">Bibliothèque</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}>✕</button>
    </header>

    {#if library.error}<p class="msg err" role="alert">{library.error}</p>{/if}
    {#if library.notice}<p class="msg" role="status">{library.notice}</p>{/if}

    <ul class="list" aria-label="Cours de la bibliothèque">
      {#each lessons as l (l.id)}
        <li class:cur={l.id === library.current.id}>
          <button class="open" onclick={() => choose(l.id)}>
            <b>{l.title}</b>
            <small>{l.chapitre ? `${l.chapitre} · ` : ''}{date(l.updatedAt)}</small>
          </button>
          {#if !isBuiltin(l.id) || l.updatedAt}
            <button
              class="del"
              class:confirm={confirmId === l.id}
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
      <label class="btn">
        Ajouter des cours (.md, .zip)…
        <input
          type="file"
          accept=".md,.txt,.zip,text/markdown,text/plain,application/zip"
          multiple
          hidden
          onchange={(e) => void add([...(e.currentTarget.files ?? [])])}
        />
      </label>
      <button class="btn" onclick={() => void exportBackup()}>Sauvegarder toute la bibliothèque</button>
      <label class="btn">
        Restaurer une sauvegarde…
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
  dialog {
    border: 0;
    padding: 0;
    border-radius: 18px;
    background: var(--raise);
    color: var(--ink);
    width: min(720px, calc(100% - 24px));
    max-height: calc(100% - 24px);
    box-shadow:
      0 30px 80px rgb(0 0 0 / 45%),
      0 0 0 1px var(--line);
  }
  dialog::backdrop {
    background: rgb(5 10 8 / 55%);
  }
  .box {
    padding: 0 18px 16px;
  }
  header {
    position: sticky;
    top: 0;
    display: flex;
    align-items: center;
    padding: 16px 0 12px;
    background: var(--raise);
    border-bottom: 1px solid var(--line);
    z-index: 1;
  }
  h2 {
    margin: 0;
    font-size: 20px;
    flex: 1;
  }
  h3 {
    margin: 0 0 8px;
    font-size: 16px;
  }
  .x {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border: 0;
    background: var(--soft);
    cursor: pointer;
  }
  .msg {
    margin: 12px 0 0;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--okbg);
    font-size: 14px;
  }
  .msg.err {
    background: var(--soft);
    color: var(--warn);
  }
  .list {
    list-style: none;
    margin: 14px 0 0;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .list li {
    display: flex;
    align-items: center;
    gap: 8px;
    border-radius: 12px;
    padding: 2px 6px 2px 2px;
  }
  .list li.cur {
    background: color-mix(in srgb, var(--acc) 13%, transparent);
  }
  .open {
    flex: 1;
    display: grid;
    text-align: left;
    gap: 2px;
    padding: 9px 12px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: inherit;
    cursor: pointer;
    min-height: 44px;
  }
  .open:hover {
    background: var(--soft);
  }
  .open small {
    color: var(--mute);
  }
  .del {
    border: 1px solid var(--line);
    background: none;
    color: var(--mute);
    border-radius: 9px;
    padding: 6px 10px;
    font-size: 13px;
    cursor: pointer;
    min-height: 36px;
  }
  .del.confirm {
    color: #fff;
    background: var(--warn);
    border-color: transparent;
  }
  section {
    background: var(--soft);
    border-radius: 14px;
    padding: 14px 16px;
    margin-top: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  section h3,
  section .sub {
    flex-basis: 100%;
  }
  .sub {
    color: var(--mute);
    font-size: 13px;
    margin: 4px 0 0;
  }
  .btn {
    padding: 8px 13px;
    border-radius: 99px;
    background: var(--soft);
    border: 1px solid var(--line);
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    min-height: 40px;
    display: inline-flex;
    align-items: center;
  }
  .btn.main {
    background: var(--acc);
    color: var(--acc-ink);
    border: 0;
  }
</style>
