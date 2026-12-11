<script lang="ts">
  import { Keyboard, X } from './icons';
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

<dialog class="dlg l" bind:this={dialog} aria-labelledby="keys-title">
  <div class="box">
    <header class="dh">
      <span class="glyph" aria-hidden="true"><Keyboard /></span>
      <h2 id="keys-title">Raccourcis clavier</h2>
      <button class="x" aria-label="Fermer" onclick={() => dialog?.close()}><X size={18} /></button>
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
