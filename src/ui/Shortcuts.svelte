<script lang="ts">
  /** Aide des raccourcis clavier (touche ?). */
  let dialog: HTMLDialogElement | undefined = $state();

  export function open(): void {
    dialog?.showModal();
  }

  const GROUPS: [string, [string, string][]][] = [
    [
      'Écriture',
      [
        ['Espace, →, Page suivante', 'commencer, continuer, étape suivante'],
        ['←, Page précédente', 'étape précédente'],
        ['P', 'pause / reprendre'],
        ['F', 'terminer l’étape'],
        ['R', 'rejouer l’étape'],
        ['Maj+↑ / Maj+↓', 'écrire plus vite / plus lentement'],
        ['K', 'rythme et pauses']
      ]
    ],
    [
      'Affichage',
      [
        ['T', 'thème suivant'],
        ['+ / −', 'agrandir / réduire le texte'],
        ['M', 'mode caméra (cache l’interface)'],
        ['Échap', 'quitter le mode caméra, fermer une fenêtre'],
        ['?', 'cette aide']
      ]
    ],
    [
      'Annotations',
      [
        ['D / H', 'stylo / surligneur'],
        ['A / O / Q', 'flèche / cercle / cadre'],
        ['E / L', 'gomme / laser'],
        ['1 2 3 / G', 'couleur / épaisseur'],
        ['V', 'pointeur'],
        ['Ctrl+Z / Ctrl+Maj+Z', 'annuler / rétablir'],
        ['C', 'effacer les annotations du cours'],
        ['B', 'brouillon de l’étape'],
        ['W', 'pages blanches'],
        ['S / Z', 'projecteur / loupe']
      ]
    ]
  ];
</script>

<dialog bind:this={dialog} aria-labelledby="keys-title">
  <div class="box">
    <header>
      <h2 id="keys-title">Raccourcis clavier</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}>✕</button>
    </header>
    <p class="sub">
      Tout se pilote au clavier ; <kbd>Tab</kbd> parcourt les boutons. Les raccourcis sont ignorés pendant la saisie d’un
      texte.
    </p>
    <div class="cols">
      {#each GROUPS as [title, keys] (title)}
        <section>
          <h3>{title}</h3>
          <dl>
            {#each keys as [k, what] (k)}
              <dt><kbd>{k}</kbd></dt>
              <dd>{what}</dd>
            {/each}
          </dl>
        </section>
      {/each}
    </div>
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
    padding: 0 18px 18px;
    display: grid;
    gap: 12px;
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
  h3 {
    margin: 0 0 8px;
    font-size: 15px;
    color: var(--mute);
  }
  .x {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border: 0;
    background: var(--soft);
    cursor: pointer;
  }
  .sub {
    color: var(--mute);
    font-size: 14px;
    margin: 0;
  }
  .cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 18px;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 6px 10px;
    margin: 0;
    font-size: 14px;
  }
  dt {
    text-align: right;
  }
  dd {
    margin: 0;
  }
  kbd {
    font: 600 12px system-ui;
    border-radius: 5px;
    padding: 1px 6px;
    background: var(--soft);
    border: 1px solid var(--line);
    white-space: nowrap;
  }
</style>
