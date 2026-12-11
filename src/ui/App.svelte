<script lang="ts">
  import { onMount } from 'svelte';
  import { MAX_SOURCE_LENGTH, parseInline, parseLesson, plainText, type Lesson } from '../core';
  import { LIMITS, SPEEDS, SPEED_NAMES, matchSpeed, type SpeedId } from '../engine/pauses';
  import { Writer, type WriterState } from '../engine/writer';
  import Ink from './Ink.svelte';
  import RhythmDialog from './RhythmDialog.svelte';
  import { SKINS, prefs, savePrefs } from './prefs.svelte';
  import suites from '../../lessons/suites-rattrapage-2026-ex1.tableau.md?raw';
  import guide from '../../lessons/guide-demarrage.tableau.md?raw';

  const samples = [
    { id: 'suites', name: 'Rattrapage 2026 — Exercice 1', src: suites },
    { id: 'guide', name: 'Bien démarrer', src: guide }
  ];

  let src = $state(suites);
  let fileName = $state('');
  let loadError = $state('');
  let showDiag = $state(false);
  let planOpen = $state(false);
  let cam = $state(false);
  let stage: HTMLElement | undefined = $state();
  let col: HTMLElement | undefined = $state();
  let rhythmDialog: RhythmDialog | undefined = $state();
  let inkLayer: Ink | undefined = $state();
  let writer: Writer | null = null;
  let ws: WriterState = $state({ step: -1, total: 0, phase: 'idle', waitLabel: '', progress: 0 });

  const lesson: Lesson = $derived(parseLesson(src));
  const errors = $derived(lesson.diagnostics.filter((d) => d.severity === 'error').length);
  const speed = $derived(matchSpeed(prefs.rhythm.cps));
  const title = (t: string): string => plainText(parseInline(t));

  const where = $derived(ws.step >= 0 ? `Étape ${ws.step + 1} / ${ws.total}` : '');
  const status = $derived.by(() => {
    switch (ws.phase) {
      case 'idle':
        return ws.total ? 'Prêt · Espace pour commencer' : 'Ce cours ne contient aucune étape';
      case 'writing':
      case 'holding':
        return `${where} · écriture…`;
      case 'waiting':
        return `${where} · arrêt ${ws.waitLabel || 'marqué'}`;
      case 'paused':
        return `${where} · en pause`;
      case 'done':
        return `${where} · terminée`;
      case 'end':
        return `${where} · correction terminée`;
    }
  });
  const mainLabel = $derived(
    {
      idle: 'Commencer',
      writing: 'Accélérer',
      holding: 'Accélérer',
      waiting: 'Continuer',
      paused: 'Reprendre',
      done: 'Étape suivante',
      end: 'Fin'
    }[ws.phase]
  );

  onMount(() => {
    if (!stage || !col) return;
    writer = new Writer({
      stage,
      col,
      rhythm: () => prefs.rhythm,
      follow: () => prefs.follow,
      decorate: (card, i) => inkLayer?.decorate(card, i),
      onChange: (s) => (ws = s)
    });
    writer.load(lesson);
    return () => writer?.destroy();
  });

  // recharge le tableau quand le cours change
  $effect(() => {
    const L = lesson;
    writer?.load(L);
  });
  $effect(() => {
    document.documentElement.dataset['skin'] = prefs.skin;
  });
  $effect(() => {
    col?.style.setProperty('--fs', String(prefs.fontScale));
  });
  $effect(() => {
    document.body.classList.toggle('cam', cam);
  });

  async function openFile(file: File | undefined): Promise<void> {
    loadError = '';
    if (!file) return;
    if (file.size > MAX_SOURCE_LENGTH) {
      loadError = `« ${file.name} » est trop volumineux (2 Mo au maximum).`;
      return;
    }
    try {
      src = await file.text();
      fileName = file.name;
    } catch {
      loadError = `Impossible de lire « ${file.name} ».`;
    }
  }

  function setCps(v: number): void {
    prefs.rhythm.cps = Math.round(Math.min(LIMITS.cps[1], Math.max(LIMITS.cps[0], v)));
    savePrefs();
  }
  function setFont(v: number): void {
    prefs.fontScale = Math.round(Math.min(1.6, Math.max(0.75, v)) * 100) / 100;
    savePrefs();
  }
  function nextSkin(): void {
    const i = SKINS.findIndex((s) => s.id === prefs.skin);
    prefs.skin = SKINS[(i + 1) % SKINS.length]?.id ?? 'ardoise';
    savePrefs();
  }

  function onKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement | null;
    if (t?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]'))
      return;
    if (inkLayer?.key(e)) {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (e.shiftKey && (k === 'ArrowUp' || k === 'ArrowDown')) {
      e.preventDefault();
      setCps(prefs.rhythm.cps * (k === 'ArrowUp' ? 1.25 : 0.8));
      return;
    }
    const actions: Record<string, () => void> = {
      ' ': () => writer?.primary(),
      ArrowRight: () => writer?.primary(),
      PageDown: () => writer?.primary(),
      ArrowLeft: () => writer?.back(),
      PageUp: () => writer?.back(),
      p: () => writer?.togglePause(),
      f: () => writer?.finish(),
      r: () => writer?.replay(),
      k: () => rhythmDialog?.open(),
      t: nextSkin,
      m: () => (cam = !cam),
      '+': () => setFont(prefs.fontScale + 0.1),
      '=': () => setFont(prefs.fontScale + 0.1),
      '-': () => setFont(prefs.fontScale - 0.1),
      Escape: () => {
        cam = false;
        planOpen = false;
        showDiag = false;
      }
    };
    const f = actions[k] ?? actions[k.toLowerCase()];
    if (f) {
      e.preventDefault();
      f();
    }
  }

  const stepClass = (i: number): string =>
    i === ws.step ? 'cur' : i < ws.step || (i === ws.step && (ws.phase === 'done' || ws.phase === 'end')) ? 'done' : '';
</script>

<svelte:window onkeydown={onKey} />

<div class="app" class:plan-open={planOpen}>
  <header class="top">
    <button class="ib only-s" aria-label="Plan" aria-expanded={planOpen} onclick={() => (planOpen = !planOpen)}>
      ☰
    </button>
    <div class="logo"><b aria-hidden="true">∫</b><span class="hide-s">Studio Tableau</span></div>
    <div class="crumb">
      {lesson.meta.chapitre ?? 'Cours'} · <strong>{lesson.meta.titre || fileName || 'Sans titre'}</strong>
    </div>
    <div class="seg hide-s" role="group" aria-label="Vitesse d’écriture">
      {#each ['lent', 'normal', 'rapide'] as SpeedId[] as id (id)}
        <button aria-pressed={speed === id} onclick={() => setCps(SPEEDS[id])}>{SPEED_NAMES[id]}</button>
      {/each}
      <button
        aria-pressed={!speed || speed === 'eclair'}
        title="Rythme et pauses (K)"
        onclick={() => rhythmDialog?.open()}
      >
        Rythme…
      </button>
    </div>
    {#if lesson.diagnostics.length}
      <button class="pill-warn" aria-expanded={showDiag} onclick={() => (showDiag = !showDiag)}>
        {errors ? `${errors} erreur${errors > 1 ? 's' : ''}` : `${lesson.diagnostics.length} avertissement(s)`}
      </button>
    {/if}
    <select
      aria-label="Cours"
      value={samples.find((s) => s.src === src)?.id ?? ''}
      onchange={(e) => {
        const s = samples.find((x) => x.id === e.currentTarget.value);
        if (s) {
          src = s.src;
          fileName = '';
        }
      }}
    >
      {#if !samples.some((s) => s.src === src)}<option value="">{fileName || 'Fichier ouvert'}</option>{/if}
      {#each samples as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
    </select>
    <label class="btn hide-s">
      Ouvrir…
      <input
        type="file"
        accept=".md,.txt,text/markdown,text/plain"
        hidden
        onchange={(e) => void openFile(e.currentTarget.files?.[0])}
      />
    </label>
    <select aria-label="Thème (T)" bind:value={prefs.skin} onchange={savePrefs}>
      {#each SKINS as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
    </select>
    <button class="camb" onclick={() => (cam = true)} title="Mode caméra (M)">
      <i aria-hidden="true"></i>Mode caméra
    </button>
  </header>

  {#if loadError}<p class="banner" role="alert">{loadError}</p>{/if}
  {#if showDiag}
    <ul class="diag" aria-label="Problèmes du fichier">
      {#each lesson.diagnostics as d, k (k)}<li class={d.severity}><b>Ligne {d.line}</b> {d.message}</li>{/each}
    </ul>
  {/if}

  <div class="mid">
    <nav class="plan" aria-label="Plan de la correction">
      <h2>Plan de la correction</h2>
      {#each lesson.groups as g (g.title + g.steps[0])}
        <div class="pg"><em>{g.badge}</em>{g.title}</div>
        {#each g.steps as i (i)}
          {@const s = lesson.steps[i]}
          {#if s}
            <button
              class="ps {stepClass(i)}"
              aria-current={i === ws.step ? 'step' : undefined}
              onclick={() => {
                writer?.go(i);
                planOpen = false;
              }}
            >
              {s.kind === 'question' ? 'Énoncé de la question' : title(s.title)}
            </button>
          {/if}
        {/each}
      {/each}
      <div class="pfoot">
        <button onclick={() => writer?.showAll()}>Afficher toute la correction</button>
        <button onclick={() => writer?.restart()}>Recommencer</button>
      </div>
    </nav>
    <div class="board">
      <div class="stage" bind:this={stage}>
        <div class="col" bind:this={col}></div>
      </div>
      <Ink bind:this={inkLayer} {stage} {col} {lesson} step={ws.step} skin={prefs.skin} />
    </div>
  </div>

  <footer class="trans">
    <button class="btn" disabled={ws.step < 0} onclick={() => writer?.back()} title="Étape précédente (←)">
      ← <span class="hide-s">Précédent</span>
    </button>
    <button
      class="btn"
      disabled={!['writing', 'holding', 'waiting', 'paused'].includes(ws.phase)}
      onclick={() => writer?.togglePause()}
      title="Pause (P)"
    >
      {ws.phase === 'paused' ? 'Reprendre' : 'Pause'}
    </button>
    <button class="btn hide-s" disabled={ws.step < 0} onclick={() => writer?.replay()} title="Rejouer (R)">
      Rejouer
    </button>
    <button
      class="btn hide-s"
      disabled={!['writing', 'holding', 'waiting', 'paused'].includes(ws.phase)}
      onclick={() => writer?.finish()}
      title="Terminer l’étape (F)"
    >
      Terminer l’étape
    </button>
    <span class="stat" aria-live="polite">{status}</span>
    <span
      class="prog"
      role="progressbar"
      aria-label="Avancement"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(ws.progress * 100)}
    >
      <i style:width={`${ws.progress * 100}%`}></i>
    </span>
    <button class="btn main" disabled={ws.phase === 'end'} onclick={() => writer?.primary()}>
      {mainLabel} <kbd>Espace</kbd>
    </button>
  </footer>

  {#if cam}
    <div class="pill" role="toolbar" aria-label="Mode caméra">
      <button aria-label="Précédent" onclick={() => writer?.back()}>←</button>
      <span
        class="dot"
        class:wait={ws.phase === 'waiting'}
        class:type={ws.phase === 'writing' || ws.phase === 'holding'}
      ></span>
      <button class="nx" onclick={() => writer?.primary()}>Suivant →</button>
      <button aria-label="Quitter le mode caméra" onclick={() => (cam = false)}>✕</button>
    </div>
  {/if}
</div>

<RhythmDialog bind:this={rhythmDialog} />

<style>
  .app {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px;
    background: var(--chrome);
    border-bottom: 1px solid var(--line);
    flex-wrap: wrap;
  }
  .logo {
    display: flex;
    align-items: center;
    gap: 9px;
    font-weight: 800;
  }
  .logo b {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: var(--acc);
    color: var(--acc-ink);
    display: grid;
    place-items: center;
  }
  .crumb {
    flex: 1;
    color: var(--mute);
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .crumb strong {
    color: var(--ink);
  }
  .seg {
    display: flex;
    background: var(--soft);
    border-radius: 10px;
    padding: 3px;
  }
  .seg button {
    padding: 6px 11px;
    border-radius: 8px;
    font-size: 13px;
    color: var(--mute);
    font-weight: 600;
    border: 0;
    background: none;
    cursor: pointer;
    min-height: 34px;
  }
  .seg button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--bg);
  }
  select,
  .btn,
  .ib,
  .pill-warn {
    background: var(--soft);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 7px 11px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    min-height: 40px;
  }
  .pill-warn {
    color: var(--warn);
  }
  .camb {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 13px;
    border-radius: 10px;
    border: 0;
    background: var(--warn);
    color: #fff;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    min-height: 40px;
  }
  .camb i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: currentColor;
  }
  .banner,
  .diag {
    margin: 0;
    padding: 10px 16px;
    background: var(--soft);
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .diag {
    list-style: none;
    max-height: 30vh;
    overflow: auto;
  }
  .diag li {
    padding: 4px 0;
  }
  .diag .error b {
    color: var(--warn);
  }
  .mid {
    flex: 1;
    display: grid;
    grid-template-columns: 268px minmax(0, 1fr);
    min-height: 0;
  }
  .plan {
    background: var(--chrome);
    border-right: 1px solid var(--line);
    overflow: auto;
    padding: 16px 12px 20px;
    font-size: 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .plan h2 {
    margin: 0 6px 10px;
    font-size: 13px;
    color: var(--mute);
  }
  .pg {
    margin: 6px 0 4px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 6px;
  }
  .pg em {
    font-style: normal;
    min-width: 24px;
    height: 24px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    background: var(--soft);
    font-size: 12px;
    color: var(--mute);
  }
  .ps {
    display: flex;
    gap: 9px;
    align-items: center;
    padding: 7px 8px 7px 14px;
    border-radius: 9px;
    color: var(--mute);
    text-align: left;
    width: 100%;
    border: 0;
    background: none;
    cursor: pointer;
    line-height: 1.3;
  }
  .ps::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--line);
    flex: none;
  }
  .ps:hover {
    background: var(--soft);
    color: var(--ink);
  }
  .ps.done {
    color: var(--ink2);
  }
  .ps.done::before {
    background: var(--ok);
  }
  .ps.cur {
    background: color-mix(in srgb, var(--acc) 13%, transparent);
    color: var(--acc);
    font-weight: 600;
  }
  .ps.cur::before {
    background: var(--acc);
  }
  .pfoot {
    margin-top: auto;
    padding-top: 16px;
    display: grid;
    gap: 6px;
  }
  .pfoot button {
    text-align: left;
    padding: 8px 10px;
    border-radius: 9px;
    color: var(--mute);
    font-size: 13px;
    font-weight: 600;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .pfoot button:hover {
    background: var(--soft);
    color: var(--ink);
  }
  .board {
    position: relative;
    min-height: 0;
    overflow: hidden;
  }
  .stage {
    height: 100%;
    overflow: auto;
    overscroll-behavior: contain;
    background: radial-gradient(1200px 520px at 30% -10%, var(--glow), transparent 60%), var(--bg);
  }
  :global([data-skin='cahier']) .stage {
    background-image:
      linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
    background-size: 28px 28px;
  }
  .trans {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 14px;
    background: var(--chrome);
    border-top: 1px solid var(--line);
  }
  .btn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .btn.main {
    background: var(--acc);
    color: var(--acc-ink);
    border: 0;
    font-weight: 800;
    margin-left: auto;
    padding: 9px 18px;
  }
  kbd {
    font: 700 11px system-ui;
    border-radius: 5px;
    padding: 1px 6px;
    background: rgb(0 0 0 / 14%);
  }
  .stat {
    font-size: 14px;
    color: var(--mute);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .prog {
    flex: 1;
    min-width: 60px;
    height: 6px;
    border-radius: 9px;
    background: var(--soft);
    overflow: hidden;
  }
  .prog i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, var(--ok), var(--acc));
    transition: width 0.4s;
  }
  .only-s {
    display: none;
  }
  .pill {
    position: fixed;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--chrome) 92%, transparent);
    box-shadow:
      0 10px 30px rgb(0 0 0 / 30%),
      0 0 0 1px var(--line);
    z-index: 5;
  }
  .pill button {
    min-width: 40px;
    height: 40px;
    border-radius: 99px;
    border: 0;
    background: none;
    cursor: pointer;
    color: var(--mute);
  }
  .pill .nx {
    background: color-mix(in srgb, var(--acc) 18%, transparent);
    color: var(--acc);
    font-weight: 700;
    padding: 0 14px;
  }
  .dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--mute);
    margin: 0 8px;
  }
  .dot.wait {
    background: var(--acc);
  }
  .dot.type {
    background: var(--ok);
  }
  :global(body.cam) .top,
  :global(body.cam) .trans,
  :global(body.cam) .plan {
    display: none;
  }
  :global(body.cam) .mid {
    grid-template-columns: minmax(0, 1fr);
  }
  @media (max-width: 1000px) {
    .mid {
      grid-template-columns: minmax(0, 1fr);
    }
    .plan {
      position: fixed;
      left: 0;
      top: 58px;
      bottom: 62px;
      width: 290px;
      z-index: 9;
      transform: translateX(-105%);
      transition: transform 0.25s;
    }
    .plan-open .plan {
      transform: none;
    }
    .only-s {
      display: inline-block;
    }
  }
  @media (max-width: 720px) {
    .hide-s,
    .crumb,
    .stat {
      display: none;
    }
  }
</style>
