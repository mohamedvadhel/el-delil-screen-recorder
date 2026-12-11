<script lang="ts">
  import { parseLesson, parseInline, plainText, MAX_SOURCE_LENGTH, type Lesson } from '../core';
  import suites from '../../lessons/suites-rattrapage-2026-ex1.tableau.md?raw';
  import guide from '../../lessons/guide-demarrage.tableau.md?raw';

  const samples = [
    { name: 'Rattrapage 2026 — Exercice 1', src: suites },
    { name: 'Bien démarrer', src: guide }
  ];

  let src = $state(suites);
  let fileName = $state('');
  let error = $state('');
  let dragging = $state(false);
  let skin = $state<'ardoise' | 'blanc'>('ardoise');

  const lesson: Lesson = $derived(parseLesson(src));
  const errors = $derived(lesson.diagnostics.filter((d) => d.severity === 'error').length);
  const warnings = $derived(lesson.diagnostics.length - errors);
  const title = (t: string): string => plainText(parseInline(t));
  const plural = (n: number, w: string): string => `${n} ${w}${n > 1 ? 's' : ''}`;

  $effect(() => {
    document.documentElement.dataset['skin'] = skin;
  });

  async function load(file: File | undefined): Promise<void> {
    error = '';
    if (!file) return;
    if (file.size > MAX_SOURCE_LENGTH) {
      error = `« ${file.name} » est trop volumineux (2 Mo au maximum).`;
      return;
    }
    try {
      src = await file.text();
      fileName = file.name;
    } catch {
      error = `Impossible de lire « ${file.name} ».`;
    }
  }

  function onDrop(e: DragEvent): void {
    e.preventDefault();
    dragging = false;
    void load(e.dataTransfer?.files[0]);
  }
</script>

<svelte:window
  ondragover={(e) => {
    e.preventDefault();
    dragging = true;
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) dragging = false;
  }}
  ondrop={onDrop}
/>

<header class="top">
  <div class="logo"><b aria-hidden="true">∫</b>Studio Tableau</div>
  <div class="crumb">
    {lesson.meta.chapitre ?? 'Cours'} · <strong>{lesson.meta.titre || fileName || 'Sans titre'}</strong>
  </div>
  <label class="btn">
    Ouvrir un fichier
    <input
      type="file"
      accept=".md,.txt,text/markdown,text/plain"
      onchange={(e) => void load(e.currentTarget.files?.[0])}
      hidden
    />
  </label>
  <button class="btn" onclick={() => (skin = skin === 'ardoise' ? 'blanc' : 'ardoise')}>
    Thème : {skin === 'ardoise' ? 'Ardoise' : 'Studio blanc'}
  </button>
</header>

<main>
  <p class="banner">
    Phase 1 : analyse du format des cours. Ouvre ou dépose un fichier <code>.tableau.md</code> pour vérifier sa structure
    et ses erreurs. L’écriture en direct arrive à la phase 2.
  </p>

  <div class="samples">
    {#each samples as s (s.name)}
      <button
        class="chip"
        class:on={src === s.src}
        onclick={() => {
          src = s.src;
          fileName = '';
          error = '';
        }}
      >
        {s.name}
      </button>
    {/each}
  </div>

  {#if error}<p class="err" role="alert">{error}</p>{/if}

  <div class="grid">
    <section aria-labelledby="plan-h">
      <h2 id="plan-h">Plan · {lesson.steps.length} étapes</h2>
      {#if lesson.enonce}
        <p class="enonce">Énoncé : {title(lesson.enonce.title)} · {plural(lesson.enonce.blocks.length, 'bloc')}</p>
      {/if}
      {#each lesson.groups as g (g.title + g.steps[0])}
        <h3><em>{g.badge}</em>{g.title}</h3>
        <ol>
          {#each g.steps as i (i)}
            {@const s = lesson.steps[i]}
            {#if s}
              <li>
                <b>{s.big}</b>
                <span>{s.kind === 'question' ? 'Énoncé de la question' : title(s.title)}</span>
                <small>
                  {plural(s.blocks.length, 'bloc')}{s.notes.length
                    ? ` · ${s.notes.length} note${s.notes.length > 1 ? 's' : ''}`
                    : ''} · ligne
                  {s.line}
                </small>
              </li>
            {/if}
          {/each}
        </ol>
      {/each}
    </section>

    <section aria-labelledby="diag-h">
      <h2 id="diag-h">
        Vérification
        {#if errors === 0 && warnings === 0}<span class="ok">aucun problème</span>{:else}<span class="bad">
            {errors} erreur{errors > 1 ? 's' : ''}, {warnings} avertissement{warnings > 1 ? 's' : ''}
          </span>{/if}
      </h2>
      <ul class="diag">
        {#each lesson.diagnostics as d, k (k)}
          <li class={d.severity}><span>Ligne {d.line}</span>{d.message}</li>
        {/each}
      </ul>
      <h2>En-tête</h2>
      <dl>
        {#each Object.entries(lesson.meta) as [k, v] (k)}
          <dt>{k}</dt>
          <dd>{v}</dd>
        {/each}
      </dl>
    </section>
  </div>
</main>

{#if dragging}<div class="drop" aria-hidden="true">Dépose ton fichier de cours</div>{/if}

<style>
  .top {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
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
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .crumb strong {
    color: var(--ink);
  }
  .btn,
  .chip {
    border: 1px solid var(--line);
    background: var(--soft);
    border-radius: 10px;
    padding: 8px 12px;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
  }
  .chip.on {
    background: var(--acc);
    color: var(--acc-ink);
  }
  main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px 16px 60px;
  }
  .banner {
    color: var(--ink2);
    background: var(--soft);
    border-radius: 12px;
    padding: 12px 14px;
    margin: 0 0 14px;
  }
  .samples {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 18px;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: 24px;
  }
  h2 {
    font-size: 18px;
    margin: 0 0 12px;
    display: flex;
    gap: 10px;
    align-items: baseline;
    flex-wrap: wrap;
  }
  h3 {
    font-size: 15px;
    margin: 16px 0 6px;
    display: flex;
    gap: 8px;
    align-items: center;
  }
  h3 em {
    font-style: normal;
    min-width: 24px;
    height: 24px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    background: var(--soft);
    font-size: 12px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 0 12px;
    padding: 6px 8px;
    border-radius: 8px;
  }
  li:hover {
    background: var(--soft);
  }
  li b {
    grid-row: span 2;
    color: var(--acc);
  }
  li small,
  .enonce {
    color: var(--mute);
    font-size: 13px;
  }
  .ok {
    color: var(--ok);
    font-size: 14px;
  }
  .bad {
    color: var(--warn);
    font-size: 14px;
  }
  .diag {
    list-style: none;
    margin: 0 0 24px;
    padding: 0;
    display: grid;
    gap: 6px;
  }
  .diag li {
    display: block;
    background: var(--soft);
    border-left: 3px solid var(--mute);
  }
  .diag li.error {
    border-left-color: var(--warn);
  }
  .diag span {
    font-weight: 700;
    margin-right: 8px;
  }
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 14px;
    margin: 0;
    font-size: 14px;
  }
  dt {
    color: var(--mute);
  }
  dd {
    margin: 0;
  }
  .err {
    color: var(--warn);
  }
  code {
    font-size: 0.9em;
  }
  .drop {
    position: fixed;
    inset: 12px;
    border: 3px dashed var(--acc);
    border-radius: 20px;
    display: grid;
    place-items: center;
    font-size: 22px;
    font-weight: 700;
    color: var(--acc);
    background: color-mix(in srgb, var(--bg) 85%, transparent);
    pointer-events: none;
  }
  @media (max-width: 800px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
