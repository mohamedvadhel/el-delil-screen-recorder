<script lang="ts">
  import { onMount } from 'svelte';
  import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
  import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
  import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
  import { linter, lintGutter, type Diagnostic as CMDiagnostic } from '@codemirror/lint';
  import { EditorState } from '@codemirror/state';
  import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
  import { tags as t } from '@lezer/highlight';
  import { completeTableau } from '../editor/complete';
  import { tableauLanguage } from '../editor/language';
  import { TEMPLATES } from '../editor/templates';
  import type { ParseRequest, ParseResponse } from '../workers/parse.worker';
  import prompt from '../../docs/PROMPT-IA.md?raw';
  import { lessonFileName, saveBlob } from './files';
  import { ChevronDown, Download, FilePlus, Sparkles, SquarePlay, X } from './icons';

  interface Props {
    source: string;
    title: string;
    /** Le texte a changé (après une courte pause dans la frappe). */
    onedit: (source: string) => void;
    /** Le curseur est passé sur une autre ligne (aperçu de l'étape correspondante). */
    oncursor: (line: number) => void;
    /** Nouveau cours créé à partir d'un modèle. */
    onnew: (source: string) => void;
    onclose: () => void;
  }
  const { source, title, onedit, oncursor, onnew, onclose }: Props = $props();

  let host: HTMLDivElement | undefined = $state();
  let view: EditorView | null = null;
  let errors = $state(0);
  let warnings = $state(0);
  let notice = $state('');
  let lastSent = '';
  let editTimer: ReturnType<typeof setTimeout> | undefined;
  let cursorTimer: ReturnType<typeof setTimeout> | undefined;
  let lastLine = 0;

  /* ---------- analyse dans un worker ---------- */

  const worker = new Worker(new URL('../workers/parse.worker.ts', import.meta.url), { type: 'module' });
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- table interne des réponses du worker
  const waiting = new Map<number, (r: ParseResponse) => void>();
  let seq = 0;
  worker.onmessage = (e: MessageEvent<ParseResponse>): void => {
    waiting.get(e.data.id)?.(e.data);
    waiting.delete(e.data.id);
  };
  function parse(src: string): Promise<ParseResponse> {
    const id = ++seq;
    return new Promise((ok) => {
      waiting.set(id, ok);
      worker.postMessage({ id, source: src } satisfies ParseRequest);
    });
  }

  const lint = linter(
    async (v): Promise<CMDiagnostic[]> => {
      const doc = v.state.doc;
      const res = await parse(doc.toString());
      if (res.sci.length) {
        const { checkSci } = await import('../core/sci');
        for (const b of res.sci) checkSci(b, res.diagnostics);
        res.diagnostics.sort((a, b) => a.line - b.line);
      }
      errors = res.diagnostics.filter((d) => d.severity === 'error').length;
      warnings = res.diagnostics.length - errors;
      return res.diagnostics
        .filter((d) => d.line >= 1 && d.line <= doc.lines)
        .map((d) => {
          const l = doc.line(d.line);
          return { from: l.from, to: Math.max(l.from, l.to), severity: d.severity, message: d.message };
        });
    },
    { delay: 300 }
  );

  /* ---------- apparence (couleurs du thème) ---------- */

  const highlight = HighlightStyle.define([
    { tag: t.keyword, color: 'var(--acc)', fontWeight: '700' },
    { tag: t.meta, color: 'var(--mute)' },
    { tag: t.propertyName, color: 'var(--mathi)' },
    { tag: t.string, color: 'var(--ok)' },
    { tag: t.comment, color: 'var(--mute)', fontStyle: 'italic' },
    { tag: t.heading, fontWeight: '700' },
    { tag: t.strong, fontWeight: '700', color: 'var(--hl)' },
    { tag: t.emphasis, fontStyle: 'italic' },
    { tag: t.special(t.string), background: 'var(--mark)' },
    { tag: t.monospace, color: 'var(--ink2)' },
    { tag: t.list, color: 'var(--mute)' },
    { tag: [t.number, t.atom], color: 'var(--ink2)' },
    { tag: t.punctuation, color: 'var(--acc)' }
  ]);

  const theme = EditorView.theme({
    '&': { height: '100%', color: 'var(--ink)', backgroundColor: 'transparent', fontSize: '13.5px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', lineHeight: '1.65' },
    '.cm-content': { caretColor: 'var(--acc)', padding: '12px 0 40px' },
    '.cm-line': { padding: '0 16px 0 10px' },
    '.cm-cursor': { borderLeftColor: 'var(--acc)', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--mute)', border: 'none', paddingLeft: '6px' },
    '.cm-lineNumbers .cm-gutterElement': { fontSize: '12px', minWidth: '28px' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink)' },
    '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--ink) 4%, transparent)', borderRadius: '6px' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
      backgroundColor: 'color-mix(in srgb, var(--acc) 28%, transparent)'
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--raise)',
      color: 'var(--ink)',
      border: 'none',
      borderRadius: '10px',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-pop)'
    },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--acc)', color: 'var(--acc-ink)' }
  });

  function emit(v: EditorView): void {
    clearTimeout(editTimer);
    editTimer = setTimeout(() => {
      lastSent = v.state.doc.toString();
      onedit(lastSent);
    }, 350);
  }

  function cursor(v: EditorView): void {
    const line = v.state.doc.lineAt(v.state.selection.main.head).number;
    if (line === lastLine) return;
    lastLine = line;
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(() => oncursor(line), 250);
  }

  onMount(() => {
    if (!host) return;
    lastSent = source;
    // CodeMirror dans un shadow DOM : ses styles passent alors par des feuilles construites
    // (adoptedStyleSheets) au lieu de balises <style>, interdites par la CSP (style-src 'self').
    const shadow = host.attachShadow({ mode: 'open' });
    const parent = document.createElement('div');
    parent.style.height = '100%';
    shadow.append(parent);
    view = new EditorView({
      root: shadow,
      parent,
      state: EditorState.create({
        doc: source,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          highlightActiveLine(),
          EditorView.lineWrapping,
          tableauLanguage,
          syntaxHighlighting(highlight),
          autocompletion({ override: [completeTableau] }),
          lint,
          lintGutter(),
          keymap.of([...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
          theme,
          EditorView.contentAttributes.of({ 'aria-label': 'Texte du cours', spellcheck: 'false' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) emit(u.view);
            if (u.selectionSet) cursor(u.view);
          })
        ]
      })
    });
    return () => {
      clearTimeout(editTimer);
      clearTimeout(cursorTimer);
      view?.destroy();
      worker.terminate();
    };
  });

  // un autre cours a été ouvert pendant que l'éditeur est affiché : on remplace le texte
  $effect(() => {
    const s = source;
    if (!view || s === lastSent || s === view.state.doc.toString()) return;
    lastSent = s;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: s } });
  });

  async function copyPrompt(): Promise<void> {
    const text = prompt
      .split(/\n---\n/)
      .slice(1)
      .join('\n---\n')
      .trim();
    try {
      await navigator.clipboard.writeText(text);
      notice = 'Prompt copié : colle-le dans ton IA, puis ajoute ton exercice à la fin.';
    } catch {
      notice = 'Copie impossible dans ce navigateur : le prompt est dans docs/PROMPT-IA.md.';
    }
  }

  function download(): void {
    const src = view?.state.doc.toString() ?? source;
    void saveBlob(new Blob([src], { type: 'text/markdown' }), lessonFileName(title));
  }

  let simulations = $state.raw<{ doc: string; head: number }>();
  function openSimulations() {
    if (view) simulations = { doc: view.state.doc.toString(), head: view.state.selection.main.head };
  }
  function insertStep(step: string, from: number) {
    if (!view) return;
    if (view.state.doc.toString() !== simulations?.doc) {
      simulations = undefined;
      notice = 'Le cours a changé. Rouvre les simulations pour choisir le nouvel emplacement.';
      return;
    }

    const insert = (from ? '\n\n' : '') + step + '\n';
    view.dispatch({
      changes: { from, insert },
      selection: { anchor: from + insert.length - 1 },
      scrollIntoView: true,
      userEvent: 'input.simulation'
    });
    clearTimeout(editTimer);
    clearTimeout(cursorTimer);
    lastSent = view.state.doc.toString();
    onedit(lastSent);
    oncursor(view.state.doc.lineAt(view.state.selection.main.head).number);
    simulations = undefined;
    queueMicrotask(() => view?.focus());
  }

  function fromTemplate(id: string): void {
    const tpl = TEMPLATES.find((x) => x.id === id);
    if (tpl) onnew(tpl.source);
  }
</script>

<section class="ed" aria-label="Éditeur du cours">
  <div class="bar">
    <div class="ttl">
      <span class="nm">
        <small>Source du cours</small>
        <b>{title}</b>
      </span>
    </div>
    <span class="count" class:bad={errors > 0} class:warn={!errors && warnings > 0} role="status">
      <i aria-hidden="true"></i>
      {errors
        ? `${errors} erreur${errors > 1 ? 's' : ''}`
        : warnings
          ? `${warnings} avertissement(s)`
          : 'Aucune erreur'}
    </span>
    <button class="ib x" aria-label="Fermer l’éditeur" onclick={onclose}><X size={18} /></button>
  </div>
  <div class="tools">
    <label class="btn pick">
      <FilePlus size={16} />Nouveau…
      <ChevronDown size={14} />
      <select
        aria-label="Nouveau cours"
        onchange={(e) => {
          fromTemplate(e.currentTarget.value);
          e.currentTarget.value = '';
        }}
      >
        <option value="">Nouveau…</option>
        {#each TEMPLATES as tpl (tpl.id)}<option value={tpl.id}>{tpl.name}</option>{/each}
      </select>
    </label>
    <button class="btn" onclick={openSimulations}><SquarePlay size={16} />Simulations</button>
    <button class="btn" onclick={() => void copyPrompt()} title="Copier le prompt pour générer un cours avec une IA">
      <Sparkles size={16} />Prompt IA
    </button>
    <button class="btn" onclick={download} title="Télécharger le fichier .tableau.md">
      <Download size={16} />Télécharger
    </button>
  </div>
  {#if notice}<p class="notice" role="status">{notice}</p>{/if}
  <div class="host" bind:this={host}></div>
  <p class="help">
    <kbd>Ctrl</kbd>+<kbd>Espace</kbd> suggestions <span aria-hidden="true">·</span> <kbd>:::</kbd> ou <kbd>@</kbd> en début
    de ligne pour les blocs et les commandes
  </p>
</section>

{#if simulations}
  {#await import('./Simulations.svelte')}
    <p class="notice" role="status">Ouverture des simulations…</p>
  {:then module}
    <module.default target={simulations} insert={insertStep} close={() => (simulations = undefined)} />
  {:catch}
    <p class="notice" role="alert">
      Bibliothèque indisponible. <button onclick={() => (simulations = undefined)}>Fermer</button>
    </p>
  {/await}
{/if}

<style>
  .ed {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    background: var(--chrome);
    border-right: 1px solid var(--hair);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 12px 8px 16px;
  }
  .ttl {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .nm {
    display: grid;
    min-width: 0;
    line-height: 1.25;
  }
  .nm small {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--mute);
  }
  .nm b {
    font-size: 14px;
    font-weight: 650;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .count {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 28px;
    padding: 0 11px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 650;
    white-space: nowrap;
    color: var(--ok);
    background: var(--okbg);
  }
  .count i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }
  .count.warn,
  .count.bad {
    color: var(--warn);
    background: color-mix(in srgb, var(--warn) 12%, transparent);
  }
  .x {
    width: 34px;
    height: 34px;
  }
  .tools {
    display: flex;
    gap: 6px;
    padding: 0 12px 12px 16px;
    border-bottom: 1px solid var(--hair);
    flex-wrap: wrap;
  }
  .tools .btn {
    min-height: 34px;
    padding: 0 12px;
    font-size: 13px;
    border-radius: 10px;
  }
  .pick {
    position: relative;
  }
  .pick select {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
    font-size: 16px;
  }
  .notice {
    margin: 0;
    padding: 8px 16px;
    font-size: 13px;
    color: var(--ink2);
    background: var(--infobg);
    border-bottom: 1px solid var(--hair);
  }
  .host {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .help {
    margin: 0;
    padding: 8px 16px;
    font-size: 12px;
    color: var(--mute);
    border-top: 1px solid var(--hair);
  }
  kbd {
    font:
      600 11px ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--fill);
    color: var(--ink2);
  }
</style>
