<script lang="ts">
  import { customAnimation, customSource } from '../core/custom';
  import { onMount } from 'svelte';
  import { defaults, type Animation } from '../core/anim';
  import { decodeSimulation } from '../core/simulation-file';
  import { previewAnimation } from '../render/animation';
  import { catalog, search, subjects, stepEnd, stepSource } from '../editor/simulations';
  import { X, SquarePlay, FolderOpen, Plus } from './icons';

  const {
    target,
    insert,
    close
  }: { target: { doc: string; head: number }; insert: (step: string, from: number) => void; close: () => void } =
    $props();
  const after = $derived(stepEnd(target.doc, target.head));
  const incomplete = $derived(/^:::\s*\S/.test(target.doc.match(/^:::.*$/gm)?.at(-1) ?? ''));
  let dialog: HTMLDialogElement;
  let file: HTMLInputElement;
  let query = $state('');
  let subject = $state('');
  let chosen = $state('');
  let imported = $state.raw<Animation>();
  let error = $state('');
  let atEnd = $state(false);
  const results = $derived(search(query, subject));
  const selected = $derived(results.find((i) => i.model.id === chosen) ?? results[0]);
  let free = $state(false);
  let draft = $state(`modele: libre
titre: Roue et projection
duree: 6
param: r ; 1 ; 4 ; 0.1 ; 2 ; m
param: w ; 1 ; 3 ; 0.1 ; 2 ; rad/s
point: O ; 0 ; 0
cercle: O ; r
liaison: A ; O ; r ; w*t+pi/4
point: B ; xa ; 0
segment: A ; B
mesure: h ; ya ; m
repere: 3`);
  let otherDraft = $state(`modele: libre
espace: 4.5 ; -32 ; 26 ; 100
titre: Volume du tétraèdre
duree: 4
param: v ; 0 ; 1 ; 0.1 ; 1 ; cm/s
point: A ; -2 ; -1 ; -1
point: B ; 2 ; -1 ; -1
point: C ; -2 ; 2 ; -1
point: D ; xa ; ya ; za+1+v*t
tetraedre: A ; B ; C ; D
distance: h ; D ; A ; B ; C
mesure: volume ; (xb-xa)*(yc-ya)*h/6 ; cm³
repere: 2`);
  let spatialDraft = $state(false);
  function switchDraft() {
    [draft, otherDraft] = [otherDraft, draft];
    spatialDraft = !spatialDraft;
    apply();
  }
  let custom = $state.raw<Animation>();
  function apply() {
    error = '';
    try {
      custom = customAnimation(draft);
    } catch (e) {
      custom = undefined;
      error = e instanceof Error ? e.message : 'Vérifie les formules';
    }
  }
  const preview = $derived.by(() => {
    if (free) return custom ? previewAnimation(custom) : undefined;
    if (!selected) return;
    const model = selected.model;
    return previewAnimation(imported?.model === model ? imported : { model, params: defaults(model), courbe: true });
  });
  onMount(() => {
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('input[type=search]')?.focus();
  });
  async function load(f: File) {
    error = '';
    try {
      if (f.size > 65536) throw new Error();
      const a = decodeSimulation(await f.text());
      free = !!a.model.definition;
      if (free) {
        if (spatialDraft !== !!a.model.space) {
          otherDraft = draft;
          spatialDraft = !!a.model.space;
        }
        custom = a;
        draft = customSource(a);
        return;
      }
      query = '';
      subject = '';
      chosen = a.model.id;
      imported = a;
    } catch {
      error = 'Fichier invalide. Choisis une simulation JSON exportée par Studio (64 Ko maximum).';
    }
  }
</script>

<dialog class="dlg sims" aria-labelledby="sim-title" bind:this={dialog} onclose={close}>
  <div class="box">
    <header class="dh">
      <span class="glyph"><SquarePlay size={20} /></span>
      <h2 id="sim-title">Simulations</h2>
      <input
        hidden
        type="file"
        bind:this={file}
        accept=".json,application/json"
        onchange={() => {
          const f = file.files?.[0];
          if (f) void load(f);
          file.value = '';
        }}
      />
      <button class="btn" onclick={() => file.click()}><FolderOpen size={16} />Importer</button>
      <button class="x" aria-label="Fermer" onclick={() => dialog.close()}><X size={18} /></button>
    </header>
    {#if error}<div role="alert">{error}</div>{/if}
    <div class="filters">
      <button
        class="btn"
        aria-pressed={free}
        onclick={() => {
          free = !free;
          error = '';
          if (free) apply();
        }}
      >
        {free ? 'Retour au catalogue' : 'Créer par formules'}
      </button>
      {#if !free}
        <input
          type="search"
          aria-label="Rechercher une simulation"
          placeholder="Rechercher un phénomène…"
          bind:value={query}
        />
        <div class="subjects">
          {#each ['', ...subjects] as s (s)}
            <button
              aria-pressed={subject === s}
              onclick={() => {
                subject = s;
                chosen = '';
              }}
            >
              {s || 'Toutes'}
            </button>
          {/each}
        </div>
      {:else}
        <button class="btn" onclick={switchDraft}>{spatialDraft ? 'Brouillon 2D' : 'Brouillon 3D'}</button>
        <small>Colle une description ou adapte l’exemple. En 3D, glisse sur la figure pour la tourner.</small>
      {/if}
    </div>
    {#if free || (selected && preview)}
      <div class="columns" class:free>
        {#if free}
          <div class="list">
            <label for="formules">Description du modèle</label>
            <textarea
              id="formules"
              bind:value={draft}
              spellcheck="false"
              maxlength="12000"
              oninput={() => {
                custom = undefined;
                error = '';
              }}></textarea>
            <button class="btn" onclick={apply}>Actualiser l’aperçu</button>
          </div>
        {:else}
          <div class="list">
            <small aria-live="polite">{results.length} sur {catalog.length}</small>
            <div class="items">
              {#each results as item (item.model.id)}
                <button class="item" aria-pressed={selected === item} onclick={() => (chosen = item.model.id)}>
                  <span>{item.model.title}</span><small>{item.subject}</small>
                </button>
              {/each}
            </div>
          </div>
        {/if}
        <div class="detail">
          {#if preview}
            <h3>{free ? custom?.model.title : selected?.model.title}</h3>
            {#if !free && imported?.model === selected?.model}<small>Réglages importés</small>{/if}
            <div class="demo" {@attach preview.mount}></div>
            <div class="actions">
              {#if incomplete}
                <span role="alert">
                  Ferme le dernier bloc du cours avec <code>:::</code> avant d’insérer une étape.
                </span>
              {:else if after < target.doc.length}
                <select aria-label="Emplacement de la nouvelle étape" bind:value={atEnd}>
                  <option value={false}>Après le bloc du curseur</option>
                  <option value={true}>En fin de cours</option>
                </select>
              {:else}<small>En fin de cours</small>{/if}
              <button
                class="btn main"
                disabled={incomplete}
                onclick={() => {
                  if (preview) {
                    dialog.close();
                    insert(stepSource(preview.current()), atEnd ? target.doc.length : after);
                  }
                }}
              >
                <Plus size={16} />Insérer une étape
              </button>
            </div>
          {:else}<div class="empty">Actualise l’aperçu pour tester tes modifications.</div>{/if}
        </div>
      </div>
    {:else}
      <div class="empty" role="status">
        Aucune simulation trouvée.
        <button
          class="btn"
          onclick={() => {
            query = '';
            subject = '';
          }}
        >
          Tout afficher
        </button>
      </div>
    {/if}
  </div>
</dialog>

<style>
  textarea {
    resize: vertical;
    min-height: 330px;
    flex: 1;
    font: 13px/1.65 monospace;
    background: var(--bg);
    color: var(--ink);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 10px;
    min-width: 0;
  }
  dialog.sims {
    width: min(1100px, calc(100% - 24px));
  }
  .filters,
  .subjects,
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .filters input,
  select {
    border: 1px solid var(--line);
    background: var(--chrome);
    color: var(--ink);
    border-radius: 10px;
    padding: 10px;
    font: inherit;
    font-size: 14px;
  }
  .filters input {
    flex: 1;
    min-width: min(240px, 100%);
  }
  .subjects button,
  .item {
    border: none;
    border-radius: 10px;
    cursor: pointer;
    color: var(--ink);
    background: transparent;
    font: inherit;
    font-size: 14px;
    padding: 10px 12px;
  }
  .subjects button:hover,
  .item:hover {
    background: var(--fill);
  }
  .subjects button[aria-pressed='true'] {
    background: var(--acc);
    color: var(--acc-ink);
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(195px, 26%) minmax(0, 1fr);
    gap: 20px;
  }
  @media (min-width: 960px) {
    .columns.free {
      grid-template-columns: minmax(300px, 32%) minmax(0, 1fr);
    }
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
  }
  .items {
    height: clamp(300px, 59vh, 560px);
    overflow: auto;
    overscroll-behavior: contain;
    padding: 3px;
  }
  .item {
    display: grid;
    text-align: left;
    width: 100%;
    gap: 5px;
    line-height: 1.3;
  }
  .item[aria-pressed='true'] {
    background: color-mix(in srgb, var(--acc) 14%, transparent);
    box-shadow: inset 3px 0 var(--acc);
  }
  small {
    color: var(--mute);
    font-size: 12px;
  }
  .detail {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  h3 {
    margin: 0;
    font-size: 18px;
  }
  .detail h3 {
    text-transform: none;
    letter-spacing: normal;
    color: var(--ink);
  }
  .demo {
    background: var(--bg);
    border: 1px solid var(--hair);
    border-radius: 16px;
    padding: 14px;
    flex: 1;
  }
  .demo :global(.anim) {
    max-width: none;
    margin: 0;
    font-size: 16px;
  }
  .demo :global(.anim-ui) {
    opacity: 1;
    pointer-events: auto;
    position: static;
    transform: none;
    margin: 16px auto 0;
    width: 100%;
    font-size: 14px;
  }
  .demo :global(.anim-b) {
    font-variant-emoji: text;
    min-height: 36px;
  }
  .demo :global(.anim-handle) {
    opacity: 1;
  }
  .demo :global(.anim-scene),
  .demo :global(.anim-curve) {
    flex-basis: 190px;
  }
  .demo :global(.anim-read) {
    gap: 12px;
  }
  .actions {
    justify-content: space-between;
  }
  .empty {
    display: grid;
    place-items: center;
    padding: 50px 0;
    gap: 14px;
  }
  @media (max-width: 760px) {
    .columns {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .items {
      height: auto;
      display: flex;
      gap: 4px;
    }
    .item {
      flex: 0 0 175px;
    }
    .subjects {
      gap: 2px;
    }
    .subjects button {
      padding: 9px 7px;
      font-size: 13px;
    }
    .sims .box {
      padding: 0 12px 14px;
    }
    .sims .dh {
      margin: 0 -12px;
      padding: 12px;
      gap: 6px;
    }
    .sims .glyph {
      display: none;
    }
  }
</style>
