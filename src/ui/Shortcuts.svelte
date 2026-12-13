<script lang="ts">
  import { X } from './icons';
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
        ['M', 'mode caméra : rien à l’écran, commandes en approchant la souris du bas'],
        ['Échap', 'quitter le mode caméra, fermer une fenêtre'],
        ['?', 'cette aide']
      ]
    ],
    [
      'Animation de l’étape',
      [
        ['J', 'lecture / pause'],
        ['. / ,', 'pas en avant / en arrière'],
        ['U', 'ralenti (1×, ½×, ¼×)'],
        ['0', 'retour au début'],
        ['Survol de l’animation', 'boutons et curseurs des paramètres (aussi dans la fenêtre présentateur)']
      ]
    ],
    [
      'Enregistrement',
      [
        ['Maj+P', 'pause / reprise de la vidéo'],
        ['Maj+S', 'arrêter la vidéo'],
        ['Fenêtre présentateur', 'mêmes commandes, invisibles dans la vidéo']
      ]
    ],
    [
      'Annotations',
      [
        ['D / H', 'stylo / surligneur'],
        ['Stylo immobile ½ s', 'le trait devient une forme nette (droite, cercle, rectangle, triangle)'],
        ['A / O / Q', 'flèche / cercle / cadre'],
        ['E / L', 'gomme / laser'],
        ['1 2 3 / G', 'couleur / épaisseur'],
        ['V', 'pointeur (clic sur une image pour la modifier)'],
        ['I', 'poser une image (exercice, extrait de cours)'],
        ['Échap', 'masquer l’image de rappel affichée'],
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
              <div class="row">
                <dt>{what}</dt>
                <dd><kbd>{k}</kbd></dd>
              </div>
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
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 12px;
  }
  section {
    padding: 14px 16px 8px;
    border-radius: 10px;
    background: var(--fill);
  }
  dl {
    margin: 0;
    font-size: 14px;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 0;
  }
  .row + .row {
    border-top: 1px solid var(--hair);
  }
  dt {
    color: var(--ink2);
    line-height: 1.35;
  }
  dt::first-letter {
    text-transform: uppercase;
  }
  dd {
    margin: 0;
    flex: none;
    max-width: 55%;
    text-align: right;
  }
  kbd {
    display: inline-block;
    font: 600 12px/1.6 system-ui;
    border-radius: 6px;
    padding: 1px 7px;
    background: var(--raise);
    color: var(--ink);
    box-shadow:
      0 1px 0 var(--hair),
      0 0 0 1px var(--hair);
    white-space: normal;
  }
</style>
