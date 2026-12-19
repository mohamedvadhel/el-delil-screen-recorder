<script lang="ts">
  import { onMount } from 'svelte';
  import { parseInline, parseLesson, plainText, type Diagnostic, type Lesson } from '../core';
  import { LIMITS, SPEEDS, SPEED_NAMES, matchSpeed, type SpeedId } from '../engine/pauses';
  import { ensureRenderers, lazyKinds } from '../render/lazy';
  import { Writer, type WriterState } from '../engine/writer';
  import Ink from './Ink.svelte';
  import Library from './Library.svelte';
  import Share from './Share.svelte';
  import Shortcuts from './Shortcuts.svelte';
  import Studio from './Studio.svelte';
  import {
    CHANNEL,
    openPresenter,
    type AnimCmd,
    type AnimState,
    type PresenterState,
    type StepInfo,
    type ToBoard
  } from '../presenter/channel';
  import {
    allLessons,
    createLesson,
    importFiles,
    initLibrary,
    library,
    openLesson,
    updateSource
  } from './library-store.svelte';
  import { tick, untrack, type Component } from 'svelte';
  import RhythmDialog from './RhythmDialog.svelte';
  import { SKINS, prefs, savePrefs } from './prefs.svelte';
  import type { Input } from '../companion/protocol';
  import { desktop } from '../platform';
  import type { MenuCommand } from '../platform/menu';
  import { lessonFileName, saveBlob } from './files';
  import { setLucideProps } from '@lucide/svelte/context';
  import {
    ArrowRight,
    ChevronDown,
    ChevronLeft,
    CircleAlert,
    Eye,
    Film,
    FolderOpen,
    Keyboard,
    Library as LibraryIcon,
    Menu,
    Palette,
    Pause,
    PenLine,
    Play,
    Presentation,
    RotateCcw,
    ScanEye,
    Share as ShareIcon,
    SkipForward,
    SlidersHorizontal,
    Square,
    X
  } from './icons';

  // icônes au trait fin, comme les symboles du système
  setLucideProps({ size: 19, strokeWidth: 1.75 });

  const src = $derived(library.current.source);
  let showDiag = $state(false);
  let planOpen = $state(false);
  let cam = $state(false);
  let stage: HTMLElement | undefined = $state();
  let col: HTMLElement | undefined = $state();
  let rhythmDialog: RhythmDialog | undefined = $state();
  let inkLayer: Ink | undefined = $state();
  let libraryDialog: Library | undefined = $state();
  let studio: Studio | undefined = $state();
  let share: Share | undefined = $state();
  let shortcuts: Shortcuts | undefined = $state();
  /** Éditeur chargé à la demande (CodeMirror n'est pas téléchargé au démarrage). */
  let EditorPanel: Component<{
    source: string;
    title: string;
    onedit: (s: string) => void;
    oncursor: (line: number) => void;
    onnew: (s: string) => void;
    onclose: () => void;
  }> | null = $state(null);
  let editing = $state(false);
  let editLoading = $state(false);

  async function toggleEditor(): Promise<void> {
    if (editing) {
      editing = false;
      return;
    }
    if (!EditorPanel) {
      editLoading = true;
      try {
        EditorPanel = (await import('./EditorPanel.svelte')).default;
      } finally {
        editLoading = false;
      }
    }
    editing = true;
  }

  /** Aperçu : affiche le cours jusqu'à l'étape qui contient la ligne du curseur. */
  async function preview(line: number): Promise<void> {
    await tick();
    let k = -1;
    lesson.steps.forEach((s, i) => {
      if (s.line <= line) k = i;
    });
    if (k < 0) return;
    writer?.go(k);
    writer?.finish();
  }
  let previewLine = 0;
  async function edited(s: string): Promise<void> {
    updateSource(s);
    await preview(previewLine);
  }
  let writer: Writer | null = null;
  let ws: WriterState = $state({ step: -1, total: 0, phase: 'idle', waitLabel: '', progress: 0 });

  const lesson: Lesson = $derived(parseLesson(src));
  // erreurs des blocs de sciences (figures, circuits…) : leur analyse se charge à la demande
  let sciDiag = $state<Diagnostic[]>([]);
  $effect(() => {
    const L = lesson;
    sciDiag = [];
    if (!lazyKinds(L).length) return;
    void import('../core/sci').then((m) => {
      if (lesson === L) sciDiag = m.sciDiagnostics(L);
    });
  });
  const diagnostics = $derived([...lesson.diagnostics, ...sciDiag].sort((a, b) => a.line - b.line));
  const errors = $derived(diagnostics.filter((d) => d.severity === 'error').length);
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

  /* ---------- chapitres et fenêtre présentateur ---------- */

  const stepTitle = (i: number): string => {
    const s = lesson.steps[i];
    if (!s) return '';
    return s.kind === 'question' ? `${s.big} · ${title(s.title) || 'Énoncé'}` : `${s.big} ${title(s.title)}`.trim();
  };
  const stepInfo = (i: number): StepInfo | null => {
    const s = lesson.steps[i];
    return s ? { big: s.big, title: title(s.title), notes: s.notes } : null;
  };
  // chaque nouvelle étape devient un chapitre de la vidéo en cours
  $effect(() => {
    const k = ws.step;
    if (k >= 0) studio?.mark(stepTitle(k), k);
  });
  let channel: BroadcastChannel | null = null;

  /* ---------- animations pilotées : clavier et présentateur vers l'animation de l'étape affichée ---------- */

  let anim = $state<AnimState | null>(null);
  /** Animation de l'étape en cours, sinon la dernière affichée. */
  const liveAnim = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('.card.live .anim') ??
    [...document.querySelectorAll<HTMLElement>('.card .anim')].pop() ??
    null;
  function animCmd(cmd: AnimCmd): boolean {
    const el = liveAnim();
    el?.dispatchEvent(new CustomEvent<AnimCmd>('anim-cmd', { detail: cmd }));
    return !!el;
  }
  // à chaque étape, le présentateur reçoit l'animation qui s'affiche (ou plus aucune)
  $effect(() => {
    void ws.step;
    void ws.phase;
    const id = setTimeout(() => {
      if (!animCmd({ action: 'state' })) anim = null;
    }, 50);
    return () => clearTimeout(id);
  });
  const ANIM_KEYS: Record<string, AnimCmd['action']> = {
    j: 'toggle',
    '.': 'step',
    ',': 'back',
    u: 'slow',
    '0': 'reset'
  };
  let Pair = $state<typeof import('../companion/Pair.svelte').default | null>(null);
  let paired = $state(false);
  let showPair = $state(false);
  async function openPair() {
    Pair ??= (await import('../companion/Pair.svelte')).default;
    showPair = true;
  }
  function control(m: Input) {
    if (m.type === 'drag') return;
    if (m.type === 'ink') {
      inkLayer?.remote(m.phase, m.x * innerWidth, m.y * innerHeight, m.pressure);
      return;
    }
    if (m.type === 'tool') {
      inkLayer?.remoteTool(m.key);
      return;
    }
    if (m?.type === 'hello') channel?.postMessage({ type: 'state', state: $state.snapshot(presenterState()) });
    else if (m?.type === 'cmd') {
      if (m.cmd === 'primary') writer?.primary();
      else if (m.cmd === 'back') writer?.back();
      else if (m.cmd === 'pause') writer?.togglePause();
      else if (m.cmd === 'finish') writer?.finish();
      else if (m.cmd === 'center') writer?.centerFigure();
      else if (m.cmd === 'rec-pause') studio?.toggleRecordingPause();
      else if (m.cmd === 'rec-stop') studio?.stopRecording();
    } else if (m?.type === 'recall') inkLayer?.showRecall(m.anchor);
    else if (m?.type === 'recall-place') inkLayer?.moveRecall(m.where);
    else if (m?.type === 'anim') animCmd(m.cmd);
  }
  function presenterState(): PresenterState {
    return {
      lesson: library.current.title,
      step: ws.step,
      total: ws.total,
      status,
      current: stepInfo(ws.step),
      next: stepInfo(ws.step + 1),
      recording: studio?.recordingMs() ?? null,
      recPaused: studio?.recordingPaused() ?? false,
      recalls: inkLayer?.recallsInfo().list ?? [],
      recall: inkLayer?.recallsInfo().shown ?? null,
      anim
    };
  }
  $effect(() => {
    // envoie l'état à chaque changement (étape, phase, cours)
    const st = presenterState();
    channel?.postMessage({ type: 'state', state: $state.snapshot(st) });
  });

  onMount(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = (e: MessageEvent<ToBoard>) => control(e.data);
    }
    const onAnim = (e: Event): void => {
      // Une étape précédente reste manipulable sans prendre le contrôle du présentateur.
      if (e.target === liveAnim()) anim = (e as CustomEvent<AnimState>).detail;
    };
    window.addEventListener('anim-state', onAnim);
    return () => {
      channel?.close();
      window.removeEventListener('anim-state', onAnim);
    };
  });

  /* ---------- impression : la fiche contient toujours toute la correction ---------- */

  function beforePrint(): void {
    writer?.showAll();
  }
  async function printSheet(): Promise<void> {
    beforePrint();
    await tick();
    // laisse le navigateur poser la mise en page avant d'ouvrir la fenêtre d'impression
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.print();
  }

  /* ---------- application de bureau : menu natif et fichiers ouverts depuis le système ---------- */

  async function openFiles(files: File[]): Promise<void> {
    if (files.length && (await importFiles(files))) inkLayer?.reload();
  }

  function presenter(): void {
    const d = desktop();
    if (d) void d.then((m) => m.openPresenterWindow());
    else openPresenter();
  }

  /** Commandes du menu natif : les mêmes actions que les boutons et les raccourcis. */
  function command(id: MenuCommand): void {
    if (document.querySelector('dialog[open]') && !['open', 'save-as'].includes(id)) return;
    const d = desktop();
    const run: Record<MenuCommand, () => void> = {
      open: () => void d?.then(async (m) => openFiles(await m.pickLessonFiles())),
      'save-as': () =>
        void saveBlob(
          new Blob([library.current.source], { type: 'text/markdown' }),
          lessonFileName(library.current.title)
        ),
      library: () => void libraryDialog?.open(),
      share: () => share?.open(),
      editor: () => void toggleEditor(),
      camera: () => (cam = !cam),
      theme: nextSkin,
      'font-up': () => setFont(prefs.fontScale + 0.1),
      'font-down': () => setFont(prefs.fontScale - 0.1),
      primary: () => writer?.primary(),
      back: () => writer?.back(),
      pause: () => writer?.togglePause(),
      replay: () => writer?.replay(),
      finish: () => writer?.finish(),
      rhythm: () => rhythmDialog?.open(),
      // les fenêtres de l’enregistrement sont dans l’en-tête, caché en mode caméra
      record: () => {
        cam = false;
        studio?.openRecord();
      },
      videos: () => {
        cam = false;
        void studio?.openVideos();
      },
      'videos-folder': () => void d?.then((m) => m.openVideosFolder()),
      presenter,
      shortcuts: () => shortcuts?.open()
    };
    run[id]();
  }

  onMount(() => {
    const d = desktop();
    if (!d) return;
    let off: (() => void) | undefined;
    let gone = false;
    void d
      .then((m) => m.connect({ menu: command, open: openFiles }))
      .then((f) => {
        if (gone) f();
        else off = f;
      });
    return () => {
      gone = true;
      off?.();
    };
  });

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
    // repère mesuré par les tests de performance (ouverture hors ligne < 400 ms)
    performance.mark('studio:pret');
    void initLibrary();
    return () => writer?.destroy();
  });

  // recharge le tableau quand le cours change ; les rendus différés (figures…) sont chargés à côté,
  // et le tableau rechargé s'il en manquait un (rare : le temps d'ouvrir la première étape suffit)
  $effect(() => {
    const L = lesson;
    writer?.load(L);
    void ensureRenderers(L).then((fresh) => {
      if (!fresh || lesson !== L || !writer || !col?.querySelector('.fg-wait')) return;
      const k = writer.state.step;
      if (k < 0) writer.load(L);
      else writer.go(k);
    });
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

  /* ---------- mode caméra : rien à l’écran ; les commandes n’apparaissent qu’au bord ---------- */
  /** Commandes du bas (navigation, enregistrement) / barre d’annotations à droite. */
  let camBottom = $state(false);
  let camRight = $state(false);
  let camHint = $state(false);
  let camTimer: ReturnType<typeof setTimeout> | undefined;
  const EDGE = 110;
  function camPointer(e: PointerEvent): void {
    if (!cam) return;
    const bottom = e.clientY > innerHeight - EDGE;
    const right = e.clientX > innerWidth - EDGE;
    if (e.pointerType === 'mouse') {
      // à la souris : visibles tant qu’elle est près du bord
      camBottom = bottom;
      camRight = right;
      return;
    }
    // au doigt ou au stylet (pas de survol) : un appui près du bord les montre 4 s
    if (e.type !== 'pointerdown' || !(bottom || right)) return;
    camBottom ||= bottom;
    camRight ||= right;
    clearTimeout(camTimer);
    camTimer = setTimeout(() => (camBottom = camRight = false), 4000);
  }
  $effect(() => {
    document.body.classList.toggle('cam-right', cam && camRight);
  });
  $effect(() => {
    if (!cam) {
      camBottom = camRight = false;
      return;
    }
    // aide de 3 s à l’entrée, seulement hors enregistrement (sinon elle serait dans la vidéo)
    if ((untrack(() => studio?.recordingMs()) ?? null) !== null) return;
    camHint = true;
    const t = setTimeout(() => (camHint = false), 3000);
    return () => clearTimeout(t);
  });
  const recOn = $derived(cam && (studio?.recordingMs() ?? null) !== null);
  const recPaused = $derived(studio?.recordingPaused() ?? false);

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

  // choix et modification d’une image : la vidéo est en pause (ni la galerie ni les poignées ne sont filmées)
  let pausedForPicture = false;
  function pictureEditing(on: boolean): void {
    if (on) {
      if (studio && studio.recordingMs() !== null && !studio.recordingPaused()) {
        studio.toggleRecordingPause();
        pausedForPicture = true;
      }
    } else if (pausedForPicture) {
      pausedForPicture = false;
      if (studio?.recordingPaused()) studio.toggleRecordingPause();
    }
  }

  function onKey(e: KeyboardEvent): void {
    // composedPath : la vraie cible, même dans le shadow DOM de l’éditeur
    const t = (e.composedPath()[0] ?? e.target) as HTMLElement | null;
    if (t?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]'))
      return;
    // Maj+P / Maj+S : pause et arrêt de la vidéo, même en mode caméra (avant les outils d’annotation)
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'P' || e.key === 'S')) {
      if (studio && studio.recordingMs() !== null) {
        e.preventDefault();
        if (e.key === 'P') studio.toggleRecordingPause();
        else studio.stopRecording();
        return;
      }
    }
    if (t?.closest('.atelier button') && ['Enter', ' '].includes(e.key)) return;
    if (inkLayer?.key(e)) {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    const a = ANIM_KEYS[k.toLowerCase()];
    if (a && animCmd({ action: a })) {
      e.preventDefault();
      return;
    }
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
      '?': () => shortcuts?.open(),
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

<svelte:window onkeydown={onKey} onbeforeprint={beforePrint} onpointermove={camPointer} onpointerdown={camPointer} />

<div class="app" class:plan-open={planOpen}>
  <header class="top">
    <button class="ib only-s" aria-label="Plan" aria-expanded={planOpen} onclick={() => (planOpen = !planOpen)}>
      <Menu />
    </button>
    <div class="mark" aria-hidden="true">∫</div>
    <div class="lesson">
      <div class="crumb">
        <small>{lesson.meta.chapitre ?? 'Cours'}</small>
        <strong>{library.current.title}</strong>
      </div>
      <ChevronDown size={16} class="chev" />
      <select aria-label="Cours" value={library.current.id} onchange={(e) => openLesson(e.currentTarget.value)}>
        {#each allLessons() as l (l.id)}<option value={l.id}>{l.title}</option>{/each}
      </select>
    </div>
    {#if diagnostics.length}
      <button class="pill-warn" aria-expanded={showDiag} onclick={() => (showDiag = !showDiag)}>
        <CircleAlert size={16} />
        {errors ? `${errors} erreur${errors > 1 ? 's' : ''}` : `${diagnostics.length} avertissement(s)`}
      </button>
    {/if}
    <div class="segc speed hide-p" role="group" aria-label="Vitesse d’écriture">
      {#each ['lent', 'normal', 'rapide'] as SpeedId[] as id (id)}
        <button aria-pressed={speed === id} onclick={() => setCps(SPEEDS[id])}>{SPEED_NAMES[id]}</button>
      {/each}
      <button
        class="ry"
        aria-pressed={!speed || speed === 'eclair'}
        aria-label="Rythme…"
        data-tip="Rythme et pauses · K"
        onclick={() => rhythmDialog?.open()}
      >
        <SlidersHorizontal size={16} />
      </button>
    </div>
    <div class="tools">
      <label class="ib hide-p" data-tip="Ouvrir un fichier">
        <FolderOpen /><span class="sr">Ouvrir…</span>
        <input
          type="file"
          accept=".md,.txt,.zip,text/markdown,text/plain,application/zip"
          multiple
          hidden
          onchange={async (e) => {
            if (await importFiles([...(e.currentTarget.files ?? [])])) inkLayer?.reload();
          }}
        />
      </label>
      <button class="ib" aria-label="Bibliothèque" data-tip="Bibliothèque" onclick={() => void libraryDialog?.open()}>
        <LibraryIcon />
      </button>
      <button
        class="ib"
        aria-pressed={editing}
        disabled={editLoading}
        onclick={() => void toggleEditor()}
        data-tip="Éditer le cours"
        aria-label="Éditer"
      >
        <PenLine />
      </button>
      <label class="ib theme" data-tip="Thème · T">
        <Palette />
        <select aria-label="Thème (T)" bind:value={prefs.skin} onchange={savePrefs}>
          {#each SKINS as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
        </select>
      </label>
      <button
        class="ib"
        class:paired
        aria-label="Partager"
        data-tip="Imprimer ou partager"
        onclick={() => share?.open()}
      >
        <ShareIcon />
      </button>
      <button class="ib hide-t" aria-label="Présentateur" data-tip="Fenêtre présentateur" onclick={presenter}>
        <Presentation />
      </button>
      <button
        class="ib tip-end"
        aria-label="Mes vidéos"
        data-tip="Mes vidéos"
        onclick={() => void studio?.openVideos()}
      >
        <Film />
      </button>
    </div>
    <span class="sep" aria-hidden="true"></span>
    <Studio
      bind:this={studio}
      title={library.current.title}
      chapter={stepTitle(Math.max(0, ws.step))}
      onstop={() => (cam = false)}
      meta={lesson.meta}
      step={ws.step}
      onretake={(k) => writer?.go(k)}
    />
    <button class="btn camb" onclick={() => (cam = true)} aria-label="Mode caméra" data-tip="Masquer l’interface · M">
      <ScanEye /><span class="hide-s">Caméra</span>
    </button>
  </header>

  {#if library.error}<p class="banner" role="alert">{library.error}</p>{/if}
  {#if showDiag}
    <ul class="diag" aria-label="Problèmes du fichier">
      {#each diagnostics as d, k (k)}<li class={d.severity}><b>Ligne {d.line}</b> {d.message}</li>{/each}
    </ul>
  {/if}

  <div class="mid" class:editing>
    {#if editing && EditorPanel}
      <EditorPanel
        source={library.current.source}
        title={library.current.title}
        onedit={(s) => void edited(s)}
        oncursor={(l) => {
          previewLine = l;
          void preview(l);
        }}
        onnew={(s) => void createLesson(s)}
        onclose={() => (editing = false)}
      />
    {/if}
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
        <button onclick={() => writer?.showAll()}><Eye size={16} />Afficher toute la correction</button>
        <button onclick={() => writer?.restart()}><RotateCcw size={16} />Recommencer</button>
      </div>
    </nav>
    <div class="board">
      <div class="stage" bind:this={stage}>
        <div class="col" bind:this={col}></div>
      </div>
      <Ink
        bind:this={inkLayer}
        {stage}
        {col}
        {lesson}
        lessonId={library.current.id}
        step={ws.step}
        skin={prefs.skin}
        onediting={pictureEditing}
        onfigure={async (line) => {
          await tick();
          await ensureRenderers(lesson);
          await preview(line);
          requestAnimationFrame(() => writer?.centerFigure());
        }}
      />
    </div>
  </div>

  <footer class="trans">
    <div class="transport" role="group" aria-label="Lecture">
      <button
        class="ib tip-up"
        disabled={ws.step < 0}
        onclick={() => writer?.back()}
        aria-label="Précédent"
        data-tip="Étape précédente · ←"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        class="ib tip-up"
        disabled={!['writing', 'holding', 'waiting', 'paused'].includes(ws.phase)}
        onclick={() => writer?.togglePause()}
        aria-label={ws.phase === 'paused' ? 'Reprendre' : 'Pause'}
        data-tip={ws.phase === 'paused' ? 'Reprendre · P' : 'Pause · P'}
      >
        {#if ws.phase === 'paused'}<Play />{:else}<Pause />{/if}
      </button>
      <button
        class="ib tip-up"
        disabled={ws.step < 0}
        onclick={() => writer?.replay()}
        aria-label="Rejouer"
        data-tip="Réécrire l’étape · R"
      >
        <RotateCcw />
      </button>
      <button
        class="ib tip-up"
        disabled={!['writing', 'holding', 'waiting', 'paused'].includes(ws.phase)}
        onclick={() => writer?.finish()}
        aria-label="Terminer"
        data-tip="Terminer l’étape · F"
      >
        <SkipForward />
      </button>
    </div>
    <button
      class="ib tip-up hide-s"
      onclick={() => shortcuts?.open()}
      aria-label="Raccourcis clavier"
      data-tip="Raccourcis · ?"
    >
      <Keyboard />
    </button>
    <div class="meter">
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
    </div>
    <button class="btn main" disabled={ws.phase === 'end'} onclick={() => writer?.primary()}>
      {mainLabel}
      <ArrowRight size={17} />
      <kbd>Espace</kbd>
    </button>
  </footer>

  {#if cam}
    <div class="pill" class:show={camBottom} role="toolbar" aria-label="Mode caméra">
      <button aria-label="Précédent" onclick={() => writer?.back()}><ChevronLeft size={20} /></button>
      <span
        class="dot"
        class:wait={ws.phase === 'waiting'}
        class:type={ws.phase === 'writing' || ws.phase === 'holding'}
      ></span>
      <button class="nx" onclick={() => writer?.primary()}>Suivant →</button>
      {#if recOn}
        <span class="sep" aria-hidden="true"></span>
        <span class="recdot" class:paused={recPaused} aria-hidden="true"></span>
        <button
          aria-label={recPaused ? 'Reprendre la vidéo' : 'Mettre la vidéo en pause'}
          title="Maj+P"
          onclick={() => studio?.toggleRecordingPause()}
        >
          {#if recPaused}<Play size={18} />{:else}<Pause size={18} />{/if}
        </button>
        <button aria-label="Arrêter la vidéo" title="Maj+S" onclick={() => studio?.stopRecording()}>
          <Square size={16} />
        </button>
      {/if}
      <span class="sep" aria-hidden="true"></span>
      <button aria-label="Quitter le mode caméra" onclick={() => (cam = false)}><X size={18} /></button>
    </div>
    {#if camHint}
      <p class="camhint" role="status">
        Interface masquée · souris en bas : commandes · à droite : annotations · Échap : quitter
      </p>
    {/if}
  {/if}
</div>

<RhythmDialog bind:this={rhythmDialog} />
<Shortcuts bind:this={shortcuts} />
{#if Pair}
  <Pair
    show={showPair}
    {paired}
    onshow={(v) => (showPair = v)}
    onpaired={(v) => (paired = v)}
    {control}
    board={presenterState()}
    {stage}
    lessonId={library.current.id}
  />
{/if}
<Share
  companion={openPair}
  {paired}
  bind:this={share}
  {lesson}
  onprint={() => void printSheet()}
  ink={() => inkLayer?.snapshot() ?? null}
/>
<Library bind:this={libraryDialog} onrestore={() => inkLayer?.reload()} />

<style>
  .paired {
    box-shadow: inset 0 -3px var(--acc);
  }

  .app {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  /* ---------- en-tête ---------- */
  .top {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 60px;
    padding: 9px 16px;
    background: color-mix(in srgb, var(--chrome) 86%, transparent);
    backdrop-filter: blur(20px) saturate(160%);
    border-bottom: 1px solid var(--hair);
    flex-wrap: wrap;
  }
  .mark {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex: none;
    font:
      italic 700 19px/1 Georgia,
      'Times New Roman',
      serif;
    color: var(--acc-ink);
    background: var(--acc);
  }
  /* sélecteur de cours : le titre lui-même, la liste native par-dessus */
  .lesson {
    position: relative;
    flex: 1 1 200px;
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 140px;
    padding: 3px 10px 3px 8px;
    margin-right: 6px;
    border-radius: var(--r);
    transition: background 0.15s;
  }
  .lesson:hover,
  .lesson:focus-within {
    background: var(--fill);
  }
  .lesson:focus-within {
    outline: 2px solid var(--acc);
    outline-offset: 0;
  }
  .crumb {
    display: grid;
    min-width: 0;
    line-height: 1.2;
  }
  .crumb small {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--mute);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .crumb strong {
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .lesson :global(.chev) {
    color: var(--mute);
  }
  .lesson select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
    font-size: 16px;
  }
  .pill-warn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: color-mix(in srgb, var(--warn) 14%, transparent);
    color: var(--warn);
    font-size: 13px;
    font-weight: 650;
    cursor: pointer;
  }
  .speed .ry {
    padding: 0 9px;
    display: grid;
    place-items: center;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .theme select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
    font-size: 16px;
  }
  .sep {
    width: 1px;
    height: 24px;
    background: var(--hair);
    margin: 0 4px;
  }
  .camb {
    background: var(--fill);
  }

  .banner,
  .diag {
    margin: 0;
    padding: 10px 18px;
    background: color-mix(in srgb, var(--warn) 7%, var(--chrome));
    border-bottom: 1px solid var(--hair);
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

  /* ---------- plan ---------- */
  .mid {
    flex: 1;
    display: grid;
    grid-template-columns: 276px minmax(0, 1fr);
    min-height: 0;
  }
  .plan {
    background: var(--chrome);
    border-right: 1px solid var(--hair);
    overflow: auto;
    padding: 20px 12px 16px;
    font-size: 14px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  /* une entrée sur deux lignes garde sa hauteur au lieu d’être écrasée par la colonne qui défile */
  .plan > :global(*) {
    flex-shrink: 0;
  }
  .plan h2 {
    margin: 0 10px 12px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--mute);
  }
  .pg {
    margin: 12px 0 4px;
    font-weight: 650;
    letter-spacing: -0.01em;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 2px 10px;
  }
  .pg:first-of-type {
    margin-top: 0;
  }
  .pg em {
    font-style: normal;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border-radius: 6px;
    display: grid;
    place-items: center;
    background: var(--fill);
    font-size: 11px;
    font-weight: 700;
    color: var(--mute);
    font-variant-numeric: tabular-nums;
  }
  .ps {
    position: relative;
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 34px;
    padding: 6px 10px 6px 21px;
    border-radius: var(--r-sm);
    color: var(--mute);
    text-align: left;
    width: 100%;
    border: 0;
    background: none;
    cursor: pointer;
    line-height: 1.3;
    transition:
      background 0.15s,
      color 0.15s;
  }
  .ps::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    border: 1.5px solid var(--hair);
    flex: none;
  }
  .ps:hover {
    background: var(--fill);
    color: var(--ink);
  }
  .ps.done {
    color: var(--ink2);
  }
  .ps.done::before {
    background: var(--ok);
    border-color: var(--ok);
  }
  .ps.cur {
    background: color-mix(in srgb, var(--acc) 12%, transparent);
    color: var(--ink);
    font-weight: 600;
  }
  .ps.cur::before {
    background: var(--acc);
    border-color: var(--acc);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--acc) 22%, transparent);
  }
  .ps.cur::after {
    content: '';
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 3px;
    border-radius: 3px;
    background: var(--acc);
  }
  .pfoot {
    position: sticky;
    bottom: -16px;
    margin: auto -12px -16px;
    padding: 10px 12px 12px;
    background: var(--chrome);
    display: grid;
    gap: 2px;
    border-top: 1px solid var(--hair);
  }
  .pfoot button {
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
    min-height: 38px;
    padding: 0 10px;
    border-radius: var(--r-sm);
    color: var(--mute);
    font-size: 13px;
    font-weight: 600;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .pfoot button:hover {
    background: var(--fill);
    color: var(--ink);
  }

  /* ---------- tableau ---------- */
  .board {
    position: relative;
    min-height: 0;
    overflow: hidden;
  }
  .mid.editing {
    grid-template-columns: minmax(340px, 42%) minmax(0, 1fr);
  }
  .mid.editing .plan {
    display: none;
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

  /* ---------- barre de lecture ---------- */
  .trans {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 10px 16px;
    background: color-mix(in srgb, var(--chrome) 86%, transparent);
    backdrop-filter: blur(20px) saturate(160%);
    border-top: 1px solid var(--hair);
  }
  .transport {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 10px;
    background: var(--fill);
  }
  .transport .ib {
    width: 42px;
    height: 40px;
  }
  .meter {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 60px;
  }
  .stat {
    font-size: 13px;
    font-weight: 500;
    color: var(--mute);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-variant-numeric: tabular-nums;
    max-width: 50%;
  }
  .prog {
    flex: 1;
    min-width: 60px;
    height: 4px;
    border-radius: 9px;
    background: var(--fill-2);
    overflow: hidden;
  }
  .prog i {
    display: block;
    height: 100%;
    border-radius: 9px;
    background: linear-gradient(90deg, color-mix(in srgb, var(--acc) 55%, var(--ok)), var(--acc));
    transition: width 0.5s var(--ease);
  }
  .btn.main {
    min-height: 44px;
    padding: 0 10px 0 20px;
    border-radius: 8px;
    font-size: 15px;
    font-weight: 700;
  }
  kbd {
    font: 650 11px system-ui;
    border-radius: 6px;
    padding: 2px 7px;
    margin-left: 2px;
    background: rgb(0 0 0 / 12%);
    letter-spacing: 0;
  }
  .only-s {
    display: none;
  }

  /* ---------- mode caméra ---------- */
  .pill {
    position: fixed;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--chrome) 80%, transparent);
    backdrop-filter: blur(20px) saturate(160%);
    box-shadow: var(--shadow-pop);
    z-index: 5;
  }
  /* caché tant que la souris n’approche pas du bas : rien dans la vidéo */
  .pill:not(.show):not(:focus-within) {
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 12px);
  }
  .pill {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease,
      visibility 0.18s;
  }
  .pill .sep {
    width: 1px;
    height: 22px;
    margin: 0 4px;
    background: var(--line);
  }
  .recdot {
    width: 9px;
    height: 9px;
    margin: 0 4px 0 6px;
    border-radius: 50%;
    background: var(--rec);
  }
  .recdot.paused {
    opacity: 0.4;
  }
  .camhint {
    position: fixed;
    left: 50%;
    top: 18px;
    transform: translateX(-50%);
    margin: 0;
    padding: 10px 16px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--chrome) 88%, transparent);
    backdrop-filter: blur(20px);
    box-shadow: var(--shadow-pop);
    color: var(--ink2);
    font-size: 13px;
    z-index: 6;
    pointer-events: none;
    white-space: nowrap;
  }
  .pill button {
    min-width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    border: 0;
    background: none;
    cursor: pointer;
    color: var(--mute);
  }
  .pill button:hover {
    color: var(--ink);
    background: var(--fill);
  }
  .pill .nx {
    background: var(--acc);
    color: var(--acc-ink);
    font-weight: 700;
    padding: 0 16px;
  }
  .pill .nx:hover {
    background: var(--acc);
    color: var(--acc-ink);
  }
  .dot {
    width: 8px;
    height: 8px;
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
  :global(body.cam .sheet-btn) {
    visibility: hidden;
  }
  /* barre d’annotations : seulement quand la souris approche du bord droit */
  :global(body.cam:not(.cam-right) .inkbar:not(:focus-within)) {
    opacity: 0;
    visibility: hidden;
  }
  :global(body.cam .inkbar) {
    transition:
      opacity 0.18s ease,
      visibility 0.18s;
  }
  :global(body.cam) .mid {
    grid-template-columns: minmax(0, 1fr);
  }

  /* ---------- écrans moyens ---------- */
  @media (max-width: 1180px) {
    .camb span {
      display: none;
    }
    .camb {
      padding: 0;
      width: 40px;
    }
  }
  @media (max-width: 1000px) {
    .mid {
      grid-template-columns: minmax(0, 1fr);
    }
    .plan {
      position: fixed;
      left: 0;
      top: 60px;
      bottom: 64px;
      width: 296px;
      z-index: 9;
      transform: translateX(-105%);
      transition: transform 0.28s var(--ease);
      box-shadow: var(--shadow-pop);
    }
    .plan-open .plan {
      transform: none;
    }
    .mid.editing {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: 45% minmax(0, 1fr);
    }
    .only-s {
      display: inline-grid;
    }
  }
  /* tablette en portrait : le titre du cours passe sur sa propre ligne */
  @media (max-width: 900px) {
    .hide-t,
    .stat {
      display: none;
    }
    .top {
      row-gap: 4px;
      padding-bottom: 6px;
    }
    .lesson {
      order: 9;
      flex-basis: 100%;
      margin: 0;
    }
    .pill-warn {
      order: 10;
    }
    .speed {
      margin-right: auto;
    }
    .plan {
      top: 104px;
    }
    /* écran tactile : l'indication de la touche Espace prend de la place pour rien */
    .btn.main kbd {
      display: none;
    }
    .btn.main {
      padding: 0 16px 0 20px;
    }
  }
  @media (max-width: 720px) {
    .hide-s {
      display: none;
    }
    .top,
    .trans {
      gap: 8px;
      padding-left: 10px;
      padding-right: 10px;
    }
    .mark {
      display: none;
    }
    .tools .ib,
    .top > :global(.ib),
    .camb {
      width: 38px;
    }
    .segc.speed button {
      padding: 0 10px;
    }
  }
  /* téléphone */
  @media (max-width: 560px) {
    .hide-p {
      display: none;
    }
  }
</style>
