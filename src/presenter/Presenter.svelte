<script lang="ts">
  import { onMount } from 'svelte';
  import { formatTime } from '../record/chapters';
  import { prefs } from '../ui/prefs.svelte';
  import { CHANNEL, type PresenterState, type ToBoard, type ToPresenter } from './channel';

  let st = $state<PresenterState | null>(null);
  let ch: BroadcastChannel | null = null;
  let since = $state(0);
  let now = $state(performance.now());

  onMount(() => {
    document.title = 'Présentateur · Studio Tableau';
    document.documentElement.dataset['skin'] = prefs.skin;
    ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e: MessageEvent<ToPresenter>): void => {
      if (e.data?.type !== 'state') return;
      st = e.data.state;
      since = performance.now();
    };
    ch.postMessage({ type: 'hello' } satisfies ToBoard);
    const id = setInterval(() => (now = performance.now()), 500);
    const key = (e: KeyboardEvent): void => {
      const map: Record<string, ToBoard> = {
        ' ': { type: 'cmd', cmd: 'primary' },
        ArrowRight: { type: 'cmd', cmd: 'primary' },
        PageDown: { type: 'cmd', cmd: 'primary' },
        ArrowLeft: { type: 'cmd', cmd: 'back' },
        PageUp: { type: 'cmd', cmd: 'back' },
        p: { type: 'cmd', cmd: 'pause' },
        f: { type: 'cmd', cmd: 'finish' }
      };
      const m = map[e.key];
      if (m) {
        e.preventDefault();
        ch?.postMessage(m);
      }
    };
    addEventListener('keydown', key);
    return () => {
      clearInterval(id);
      removeEventListener('keydown', key);
      ch?.close();
    };
  });

  const send = (cmd: Extract<ToBoard, { type: 'cmd' }>['cmd']): void => ch?.postMessage({ type: 'cmd', cmd });
  const rec = $derived(st && st.recording !== null ? formatTime(st.recording + (now - since)) : '');
</script>

<main class="pres">
  {#if !st}
    <p class="wait">En attente du tableau… Garde la fenêtre principale ouverte.</p>
  {:else}
    <header>
      <span class="lesson">{st.lesson}</span>
      <span>{st.step >= 0 ? `Étape ${st.step + 1} / ${st.total}` : 'Pas encore commencé'}</span>
      {#if rec}<span class="rec" aria-label="Enregistrement en cours">● {rec}</span>{/if}
    </header>
    <section class="cur" aria-label="Étape en cours">
      {#if st.current}
        <h1><b>{st.current.big}</b> {st.current.title}</h1>
        {#if st.current.notes.length}
          <ul class="notes" aria-label="Notes du professeur">
            {#each st.current.notes as n, i (i)}<li>{n}</li>{/each}
          </ul>
        {:else}
          <p class="mute">Aucune note pour cette étape.</p>
        {/if}
      {:else}
        <h1>Espace pour commencer</h1>
      {/if}
      <p class="status" role="status">{st.status}</p>
    </section>
    <section class="next" aria-label="Étape suivante">
      <h2>Ensuite</h2>
      <p>{st.next ? `${st.next.big} ${st.next.title}` : 'Fin de la correction'}</p>
    </section>
    <footer>
      <button onclick={() => send('back')}>← Précédent</button>
      <button onclick={() => send('pause')}>Pause</button>
      <button onclick={() => send('finish')}>Terminer l’étape</button>
      <button class="main" onclick={() => send('primary')}>Suivant →</button>
    </footer>
  {/if}
</main>

<style>
  .pres {
    height: 100%;
    display: grid;
    grid-template-rows: auto 1fr auto auto;
    gap: 14px;
    padding: 18px 22px;
    box-sizing: border-box;
    background: var(--bg);
    color: var(--ink);
  }
  .wait {
    align-self: center;
    text-align: center;
    color: var(--mute);
    font-size: 18px;
  }
  header {
    display: flex;
    gap: 16px;
    color: var(--mute);
    font-size: 15px;
  }
  .lesson {
    flex: 1;
    color: var(--ink);
    font-weight: 700;
  }
  .rec {
    color: var(--warn);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .cur {
    overflow: auto;
  }
  h1 {
    font-size: 28px;
    margin: 0 0 12px;
  }
  h1 b {
    color: var(--acc);
  }
  .notes {
    font-size: 24px;
    line-height: 1.45;
    padding-left: 1.1em;
    margin: 0;
  }
  .notes li {
    margin-bottom: 0.4em;
  }
  .mute,
  .status {
    color: var(--mute);
  }
  .next {
    border-top: 1px solid var(--line);
    padding-top: 10px;
  }
  .next h2 {
    margin: 0;
    font-size: 13px;
    color: var(--mute);
    text-transform: uppercase;
  }
  .next p {
    margin: 4px 0 0;
    font-size: 18px;
  }
  footer {
    display: flex;
    gap: 10px;
  }
  footer button {
    min-height: 54px;
    padding: 0 18px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--soft);
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
  }
  footer .main {
    margin-left: auto;
    background: var(--acc);
    color: var(--acc-ink);
    border: 0;
    min-width: 180px;
  }
</style>
