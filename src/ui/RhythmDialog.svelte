<script lang="ts">
  import {
    LIMITS,
    PAUSE_GROUPS,
    PAUSE_MODES,
    PAUSE_PRESETS,
    SPEEDS,
    SPEED_NAMES,
    matchPreset,
    matchSpeed,
    type SpeedId
  } from '../engine/pauses';
  import { prefs, resetRhythm, savePrefs } from './prefs.svelte';

  let dialog: HTMLDialogElement | undefined = $state();
  const r = $derived(prefs.rhythm);
  const preset = $derived(matchPreset(r.pauses));
  const speed = $derived(matchSpeed(r.cps));
  const presetIds = Object.keys(PAUSE_PRESETS) as (keyof typeof PAUSE_PRESETS)[];
  const speedIds = Object.keys(SPEEDS) as SpeedId[];

  export function open(): void {
    dialog?.showModal();
  }
  const set = (fn: () => void): void => {
    fn();
    savePrefs();
  };
</script>

<dialog bind:this={dialog} aria-labelledby="ry-title">
  <div class="box">
    <header>
      <h2 id="ry-title">Rythme d’écriture et pauses</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}>✕</button>
    </header>

    <section>
      <h3>Vitesse</h3>
      <div class="chips" role="group" aria-label="Vitesses prédéfinies">
        {#each speedIds as id (id)}
          <button class="chip" aria-pressed={speed === id} onclick={() => set(() => (r.cps = SPEEDS[id]))}>
            {SPEED_NAMES[id]}
          </button>
        {/each}
      </div>
      <label class="rg">
        <span>Texte</span>
        <input type="range" min={LIMITS.cps[0]} max={LIMITS.cps[1]} step="1" bind:value={r.cps} onchange={savePrefs} />
        <output>{r.cps} car./s</output>
      </label>
      <label class="rg">
        <span>Formules</span>
        <input
          type="range"
          min={LIMITS.mathK[0]}
          max={LIMITS.mathK[1]}
          step="0.1"
          bind:value={r.mathK}
          onchange={savePrefs}
        />
        <output>×{r.mathK.toFixed(1)}</output>
      </label>
      <label class="rg">
        <span>Tableaux et courbes</span>
        <input
          type="range"
          min={LIMITS.gfxK[0]}
          max={LIMITS.gfxK[1]}
          step="0.1"
          bind:value={r.gfxK}
          onchange={savePrefs}
        />
        <output>×{r.gfxK.toFixed(1)}</output>
      </label>
      <p class="sub">Maj + ↑ accélère, Maj + ↓ ralentit, même pendant l’écriture.</p>
    </section>

    <section>
      <h3>Pauses</h3>
      <div class="chips" role="group" aria-label="Préréglages de pauses">
        {#each presetIds as id (id)}
          <button
            class="chip"
            aria-pressed={preset === id}
            onclick={() => set(() => (r.pauses = { ...PAUSE_PRESETS[id].map }))}
          >
            {PAUSE_PRESETS[id].name}
          </button>
        {/each}
      </div>
      <p class="sub">
        {preset ? PAUSE_PRESETS[preset].help : 'Réglage personnalisé.'}
        <b>Courte</b> et <b>longue</b> : respiration chronométrée. <b>Arrêt</b> : l’écriture attend la touche Espace.
      </p>
      <label class="rg">
        <span>Pause courte</span>
        <input
          type="range"
          min={LIMITS.shortMs[0]}
          max={LIMITS.shortMs[1]}
          step="50"
          bind:value={r.shortMs}
          onchange={savePrefs}
        />
        <output>{r.shortMs} ms</output>
      </label>
      <label class="rg">
        <span>Pause longue</span>
        <input
          type="range"
          min={LIMITS.longMs[0]}
          max={LIMITS.longMs[1]}
          step="100"
          bind:value={r.longMs}
          onchange={savePrefs}
        />
        <output>{(r.longMs / 1000).toFixed(1)} s</output>
      </label>

      {#each PAUSE_GROUPS as g (g.title)}
        <h4>{g.title}</h4>
        {#each g.rows as row (row.key)}
          <div class="prow">
            <span class="sym" aria-hidden="true">{row.sym}</span>
            <span id={`pz-${row.key}`}>{row.label}</span>
            <div class="seg" role="radiogroup" aria-labelledby={`pz-${row.key}`}>
              {#each PAUSE_MODES as m (m.id)}
                <button
                  role="radio"
                  aria-checked={r.pauses[row.key] === m.id}
                  class:stop={m.id === 'stop'}
                  onclick={() => set(() => (r.pauses[row.key] = m.id))}
                >
                  {m.label}
                </button>
              {/each}
            </div>
          </div>
        {/each}
      {/each}

      <h4>Options</h4>
      <label class="fld">
        <span>
          Arrêt sur un signe<small>Avant le signe pour faire deviner la suite, ou juste après l’avoir écrit.</small>
        </span>
        <select bind:value={r.pos} onchange={savePrefs}>
          <option value="avant">Avant le signe</option>
          <option value="apres">Après le signe</option>
        </select>
      </label>
      <label class="fld">
        <span>
          Formules dans les phrases<small>Appliquer aussi les signes aux formules écrites dans le texte.</small>
        </span>
        <input type="checkbox" bind:checked={r.inline} onchange={savePrefs} />
      </label>
      <label class="fld">
        <span>Bulle « Espace »<small>À côté du stylo pendant un arrêt (jamais en mode caméra).</small></span>
        <input type="checkbox" bind:checked={r.badge} onchange={savePrefs} />
      </label>
    </section>

    <footer>
      <p class="sub">
        S’applique à la prochaine étape écrite. R réécrit l’étape en cours. Les « @pause » arrêtent toujours.
      </p>
      <button class="btn" onclick={resetRhythm}>Réglages par défaut</button>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    border: 0;
    padding: 0;
    border-radius: 18px;
    background: var(--raise);
    color: var(--ink);
    width: min(860px, calc(100% - 24px));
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
  .x {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border: 0;
    background: var(--soft);
    cursor: pointer;
  }
  section {
    background: var(--soft);
    border-radius: 14px;
    padding: 14px 16px;
    margin-top: 14px;
  }
  h3 {
    margin: 0 0 10px;
    font-size: 16px;
  }
  h4 {
    margin: 16px 0 6px;
    font-size: 13px;
    color: var(--mute);
  }
  .sub {
    color: var(--mute);
    font-size: 13px;
    margin: 8px 0;
  }
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }
  .chip,
  .btn {
    padding: 8px 13px;
    border-radius: 99px;
    background: var(--soft);
    border: 1px solid var(--line);
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    min-height: 40px;
  }
  .chip[aria-pressed='true'] {
    background: var(--acc);
    color: var(--acc-ink);
    border-color: transparent;
  }
  .rg {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr) 90px;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
    font-size: 14px;
  }
  .rg input {
    width: 100%;
    accent-color: var(--acc);
    height: 30px;
  }
  output {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .prow {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 5px 0;
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .sym {
    font:
      700 16px ui-monospace,
      monospace;
    text-align: center;
    color: var(--acc);
  }
  .seg {
    display: flex;
    background: var(--bg);
    border-radius: 9px;
    padding: 2px;
    border: 1px solid var(--line);
  }
  .seg button {
    padding: 7px 10px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    color: var(--mute);
    background: none;
    border: 0;
    cursor: pointer;
    min-height: 36px;
  }
  .seg button[aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
  }
  .seg button.stop[aria-checked='true'] {
    background: var(--acc);
    color: var(--acc-ink);
  }
  .fld {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .fld > span {
    flex: 1;
  }
  .fld small {
    display: block;
    color: var(--mute);
    font-size: 13px;
  }
  .fld input[type='checkbox'] {
    width: 22px;
    height: 22px;
    accent-color: var(--acc);
  }
  select {
    background: var(--soft);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 10px;
    font-size: 16px;
  }
  footer {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
    flex-wrap: wrap;
  }
  footer .sub {
    flex: 1;
  }
  @media (max-width: 620px) {
    .rg {
      grid-template-columns: minmax(0, 1fr) 70px;
    }
    .rg span {
      grid-column: 1 / -1;
    }
    .prow {
      grid-template-columns: 30px minmax(0, 1fr);
    }
    .prow .seg {
      grid-column: 1 / -1;
    }
  }
</style>
