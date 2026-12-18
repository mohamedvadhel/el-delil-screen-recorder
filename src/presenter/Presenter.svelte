<script lang="ts">
  import { onMount } from 'svelte';
  import { formatTime } from '../record/chapters';
  import { prefs } from '../ui/prefs.svelte';
  import { ArrowRight, ChevronLeft, EyeOff, Pause, Play, Presentation, SkipForward, Square } from '../ui/icons';
  import {
    CHANNEL,
    type AnimCmd,
    type BoardCmd,
    type PresenterState,
    type RecallPlace,
    type ToBoard,
    type ToPresenter
  } from './channel';

  let st = $state<PresenterState | null>(null);
  const { remote, sendRemote }: { remote?: PresenterState; sendRemote?: (m: ToBoard) => void } = $props();
  let local: BroadcastChannel | null = null;
  const ch = { postMessage: (m: ToBoard) => (sendRemote ? sendRemote(m) : local?.postMessage(m)) };
  $effect(() => {
    if (remote) {
      st = remote;
      since = performance.now();
    }
  });
  let since = $state(0);
  let now = $state(performance.now());

  onMount(() => {
    document.title = 'Présentateur · Studio Tableau';
    document.documentElement.dataset['skin'] = prefs.skin;
    if (sendRemote) {
      const timer = setInterval(() => (now = performance.now()), 500);
      return () => clearInterval(timer);
    }
    local = new BroadcastChannel(CHANNEL);
    local.onmessage = (e: MessageEvent<ToPresenter>): void => {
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
        f: { type: 'cmd', cmd: 'finish' },
        // Maj+P / Maj+S : pause et arrêt de l'enregistrement
        P: { type: 'cmd', cmd: 'rec-pause' },
        S: { type: 'cmd', cmd: 'rec-stop' },
        // animation de l'étape : lecture, pas à pas, ralenti, retour au début
        j: { type: 'anim', cmd: { action: 'toggle' } },
        '.': { type: 'anim', cmd: { action: 'step' } },
        ',': { type: 'anim', cmd: { action: 'back' } },
        u: { type: 'anim', cmd: { action: 'slow' } },
        '0': { type: 'anim', cmd: { action: 'reset' } }
      };
      const m = map[e.key];
      if (m) {
        e.preventDefault();
        ch.postMessage(m);
      }
    };
    addEventListener('keydown', key);
    return () => {
      clearInterval(id);
      removeEventListener('keydown', key);
      local?.close();
    };
  });

  const send = (cmd: BoardCmd): void => ch.postMessage({ type: 'cmd', cmd });
  const recallTo = (anchor: string | null): void => ch.postMessage({ type: 'recall', anchor } satisfies ToBoard);
  const placeTo = (where: RecallPlace): void => ch.postMessage({ type: 'recall-place', where } satisfies ToBoard);
  const animTo = (cmd: AnimCmd): void => ch.postMessage({ type: 'anim', cmd } satisfies ToBoard);
  const fr = (v: number): string => String(+v.toFixed(2)).replace('.', ',');
  const pct = $derived(st && st.total ? Math.round(((st.step + 1) / st.total) * 100) : 0);
  const rec = $derived(st && st.recording !== null ? formatTime(st.recording + (st.recPaused ? 0 : now - since)) : '');
</script>

<main class="pres">
  {#if !st}
    <div class="wait">
      <span class="glyph" aria-hidden="true"><Presentation size={28} strokeWidth={1.6} /></span>
      <p>En attente du tableau… Garde la fenêtre principale ouverte.</p>
    </div>
  {:else}
    <header>
      <span class="mark" aria-hidden="true">∫</span>
      <span class="lesson">{st.lesson}</span>
      {#if rec}
        <span
          class="rec"
          class:paused={st.recPaused}
          aria-label={st.recPaused ? 'Enregistrement en pause' : 'Enregistrement en cours'}
        >
          <i aria-hidden="true"></i>{rec}
        </span>
        <span class="recbtns" role="group" aria-label="Enregistrement">
          <button onclick={() => send('rec-pause')} title="Maj+P">
            {#if st.recPaused}<Play size={16} />Reprendre{:else}<Pause size={16} />Pause vidéo{/if}
          </button>
          <button class="stop" onclick={() => send('rec-stop')} title="Maj+S"><Square size={14} />Arrêter</button>
        </span>
      {/if}
      <span class="step">{st.step >= 0 ? `Étape ${st.step + 1} / ${st.total}` : 'Pas encore commencé'}</span>
    </header>
    <div class="bar" aria-hidden="true"><i style:width={`${pct}%`}></i></div>
    <section class="cur" aria-label="Étape en cours">
      <p class="eyebrow">En cours</p>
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
    {#if st.anim}
      <section class="anim" aria-label="Animation">
        <h2>
          {st.anim.title}
          <small>
            {st.anim.axis?.symbol ?? 't'} = {fr(st.anim.t)}
            {st.anim.axis?.unit ?? st.anim.timeUnit ?? 's'} / {fr(st.anim.tmax)}
            {st.anim.axis?.unit ?? st.anim.timeUnit ?? 's'}
          </small>
        </h2>
        <div class="abtns">
          <button onclick={() => send('center')}>Centrer la simulation</button>
          <button onclick={() => animTo({ action: 'reset' })} title="0">Début</button>
          <button onclick={() => animTo({ action: 'back' })} title=",">◀ Pas</button>
          <button class="aplay" onclick={() => animTo({ action: 'toggle' })} title="J">
            {st.anim.playing ? '❚❚ Pause' : '▶ Lecture'}
          </button>
          <button onclick={() => animTo({ action: 'step' })} title=".">Pas ▶</button>
          <button onclick={() => animTo({ action: 'slow' })} title="U">Vitesse {fr(st.anim.speed)}×</button>
        </div>
        <div class="aparams">
          <label>
            {st.anim.axis?.label ?? 'Temps'}<input
              type="range"
              min={st.anim.axis?.min ?? 0}
              max={st.anim.tmax}
              step={st.anim.axis?.discrete ? 1 : 'any'}
              value={st.anim.t}
              oninput={(e) => animTo({ action: 'seek', value: e.currentTarget.valueAsNumber })}
            />
          </label>
          {#if st.anim.forces !== undefined}
            <button onclick={() => animTo({ action: 'forces' })}>
              {st.anim.forces ? 'Masquer les forces' : 'Afficher les forces'}
            </button>
          {/if}
          {#if st.anim.comparing !== undefined}
            <button onclick={() => animTo({ action: 'compare' })}>
              {st.anim.comparing ? 'Effacer la référence' : 'Conserver cet essai'}
            </button>
          {/if}
          {#if st.anim.components !== undefined}
            <button
              disabled={st.anim.forces === false}
              aria-pressed={st.anim.components}
              onclick={() => animTo({ action: 'components' })}
            >
              Projections
            </button>
          {/if}
          {#if st.anim.energy}
            <button title="Changer de courbe" onclick={() => animTo({ action: 'energy' })}>{st.anim.energy}</button>
          {/if}
          {#each st.anim.presets ?? [] as preset (preset.t)}
            <button onclick={() => animTo({ action: 'seek', value: preset.t })}>{preset.label}</button>
          {/each}
          {#if st.anim.checkpoint}
            {@const point = st.anim.checkpoint}
            <button aria-pressed={st.anim.auto} onclick={() => animTo({ action: 'auto' })}>Pause auto</button>
            <button onclick={() => animTo({ action: 'checkpoint' })}>{point.label}</button>
          {/if}
          {#each st.anim.params as p (p.id)}
            <label>
              <span>{p.id}</span>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={p.step}
                value={p.value}
                oninput={(e) => animTo({ action: 'param', id: p.id, value: Number(e.currentTarget.value) })}
              />
              <output>{fr(p.value)} {p.unit}</output>
            </label>
          {/each}
        </div>
      </section>
    {/if}
    {#if st.recalls.length}
      <section class="recalls" aria-label="Rappels">
        <h2>Rappels <small>invisibles dans la vidéo : seule l’image apparaît</small></h2>
        <div class="rlist">
          {#each st.recalls as r, i (r.anchor)}
            <button
              class="rthumb"
              aria-label={`Rappel ${i + 1}`}
              aria-pressed={st.recall === r.anchor}
              onclick={() => recallTo(st?.recall === r.anchor ? null : r.anchor)}
            >
              {#if r.thumb}<img src={r.thumb} alt="" />{:else}{i + 1}{/if}
            </button>
          {/each}
          {#if st.recall}
            <span class="rsep" aria-hidden="true"></span>
            <button onclick={() => placeTo('gauche')}>Gauche</button>
            <button onclick={() => placeTo('centre')}>Centre</button>
            <button onclick={() => placeTo('droite')}>Droite</button>
            <button class="rhide" onclick={() => recallTo(null)}><EyeOff size={16} />Masquer</button>
          {/if}
        </div>
      </section>
    {/if}
    <footer>
      <button onclick={() => send('back')}><ChevronLeft size={20} />Précédent</button>
      <button onclick={() => send('pause')}><Pause size={18} />Pause</button>
      <button onclick={() => send('finish')}><SkipForward size={18} />Terminer l’étape</button>
      <button class="main" onclick={() => send('primary')} aria-label="Suivant →">
        Suivant<ArrowRight size={20} />
      </button>
    </footer>
  {/if}
</main>

<style>
  .pres {
    height: 100%;
    display: grid;
    grid-template-rows: auto auto 1fr auto auto auto;
    gap: 16px;
    padding: 18px 24px 22px;
    box-sizing: border-box;
    background: radial-gradient(900px 420px at 20% -10%, var(--glow), transparent 60%), var(--bg);
    color: var(--ink);
  }
  .wait {
    align-self: center;
    justify-self: center;
    display: grid;
    justify-items: center;
    gap: 14px;
    text-align: center;
    color: var(--mute);
    font-size: 17px;
    grid-row: 1 / -1;
  }
  .wait p {
    margin: 0;
  }
  .glyph {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    display: grid;
    place-items: center;
    background: var(--fill);
    color: var(--ink2);
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
  }
  .mark {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    flex: none;
    font:
      italic 700 18px/1 Georgia,
      serif;
    color: var(--acc-ink);
    background: var(--acc);
  }
  .lesson {
    flex: 1;
    font-weight: 650;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .step {
    padding: 5px 12px;
    border-radius: 8px;
    background: var(--fill);
    color: var(--ink2);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .rec {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 12px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--rec) 14%, transparent);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .rec i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--rec);
    animation: blink 1.2s ease-in-out infinite;
  }
  .rec.paused i {
    animation: none;
    opacity: 0.4;
  }
  .recbtns {
    display: inline-flex;
    gap: 6px;
  }
  .recbtns button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--fill);
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .recbtns .stop {
    background: color-mix(in srgb, var(--rec) 14%, transparent);
  }
  @keyframes blink {
    50% {
      opacity: 0.25;
    }
  }
  .bar {
    height: 4px;
    border-radius: 9px;
    background: var(--fill-2);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: 9px;
    background: var(--acc);
    transition: width 0.5s var(--ease);
  }
  .cur {
    overflow: auto;
    padding: 22px 26px;
    border-radius: 14px;
    background: var(--raise);
    box-shadow: var(--shadow-1);
  }
  .eyebrow,
  .next h2 {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--mute);
  }
  h1 {
    font-size: 30px;
    line-height: 1.2;
    letter-spacing: -0.02em;
    margin: 0 0 16px;
  }
  h1 b {
    color: var(--acc);
  }
  .notes {
    font-size: 24px;
    line-height: 1.45;
    padding: 0;
    margin: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  .notes li {
    position: relative;
    padding-left: 22px;
  }
  .notes li::before {
    content: '';
    position: absolute;
    left: 2px;
    top: 0.6em;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--acc);
  }
  .mute,
  .status {
    color: var(--mute);
  }
  .status {
    margin: 18px 0 0;
    font-size: 14px;
  }
  .anim {
    padding: 12px 20px;
    border-radius: 12px;
    background: var(--fill);
  }
  .anim h2 {
    margin: 0 0 8px;
    font-size: 15px;
  }
  .anim h2 small {
    font-weight: 400;
    color: var(--mute);
    margin-left: 8px;
  }
  .abtns button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .abtns .aplay {
    min-width: 120px;
    justify-content: center;
    background: var(--acc);
    border-color: transparent;
    color: var(--bg);
  }
  .abtns,
  .aparams {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .aparams {
    margin-top: 10px;
  }
  .aparams label {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 14px;
  }
  .aparams output {
    min-width: 64px;
    color: var(--ink2);
  }
  .next {
    padding: 14px 20px;
    border-radius: 12px;
    background: var(--fill);
  }
  .next h2 {
    margin-bottom: 4px;
  }
  .next p {
    margin: 0;
    font-size: 19px;
    font-weight: 600;
    color: var(--ink2);
  }
  .recalls h2 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .recalls h2 small {
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
    color: var(--mute);
    margin-left: 6px;
  }
  .rlist {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .rlist button {
    min-height: 44px;
    padding: 0 14px;
    border: 0;
    border-radius: 10px;
    background: var(--fill);
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .rlist .rthumb {
    width: 88px;
    height: 58px;
    padding: 0;
    overflow: hidden;
    border: 2px solid transparent;
    justify-content: center;
  }
  .rlist .rthumb[aria-pressed='true'] {
    border-color: var(--acc);
  }
  .rthumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .rsep {
    width: 1px;
    height: 30px;
    background: var(--hair);
  }
  footer {
    display: flex;
    gap: 10px;
  }
  footer button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 0 20px;
    border-radius: 12px;
    border: 0;
    background: var(--fill);
    color: var(--ink);
    font-size: 16px;
    font-weight: 650;
    cursor: pointer;
    transition:
      background 0.15s,
      transform 0.15s var(--ease);
  }
  footer button:hover {
    background: var(--fill-2);
  }
  footer button:active {
    transform: scale(0.97);
  }
  footer .main {
    margin-left: auto;
    justify-content: center;
    background: var(--acc);
    color: var(--acc-ink);
    min-width: 200px;
    font-size: 18px;
    font-weight: 700;
  }
  footer .main:hover {
    background: color-mix(in srgb, var(--acc) 88%, var(--ink));
  }
  @media (max-width: 640px) {
    footer {
      flex-wrap: wrap;
    }
    footer .main {
      flex-basis: 100%;
    }
  }
  .aparams button[aria-pressed='true'] {
    outline: 2px solid currentColor;
  }
</style>
