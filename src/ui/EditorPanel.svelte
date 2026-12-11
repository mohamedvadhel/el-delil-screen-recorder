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
    '&': { height: '100%', color: 'var(--ink)', backgroundColor: 'transparent', fontSize: '14px' },
    '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', lineHeight: '1.55' },
    '.cm-content': { caretColor: 'var(--acc)' },
    '.cm-cursor': { borderLeftColor: 'var(--acc)', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'var(--chrome)', color: 'var(--mute)', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'var(--soft)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
      backgroundColor: 'color-mix(in srgb, var(--acc) 28%, transparent)'
    },
    '.cm-tooltip': { backgroundColor: 'var(--raise)', color: 'var(--ink)', border: '1px solid var(--line)' },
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
    const url = URL.createObjectURL(new Blob([src], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'cours').replace(/[\\/:*?"<>|]+/g, '-')}.tableau.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  function fromTemplate(id: string): void {
    const tpl = TEMPLATES.find((x) => x.id === id);
    if (tpl) onnew(tpl.source);
  }
</script>

<section class="ed" aria-label="Éditeur du cours">
  <div class="bar">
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
    <button onclick={() => void copyPrompt()} title="Copier le prompt pour générer un cours avec une IA">
      Prompt IA
    </button>
    <button onclick={download} title="Télécharger le fichier .tableau.md">Télécharger</button>
    <span class="count" class:bad={errors > 0} role="status">
      {errors
        ? `${errors} erreur${errors > 1 ? 's' : ''}`
        : warnings
          ? `${warnings} avertissement(s)`
          : 'Aucune erreur'}
    </span>
    <button class="x" aria-label="Fermer l’éditeur" onclick={onclose}>✕</button>
  </div>
  {#if notice}<p class="notice" role="status">{notice}</p>{/if}
  <div class="host" bind:this={host}></div>
  <p class="help">
    Ctrl+Espace : suggestions · <code>:::</code> ou <code>@</code> en début de ligne pour les blocs et les commandes
  </p>
</section>

<style>
  .ed {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    background: var(--chrome);
    border-right: 1px solid var(--line);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
    flex-wrap: wrap;
  }
  .bar select,
  .bar button {
    min-height: 36px;
    padding: 0 10px;
    border-radius: 9px;
    border: 1px solid var(--line);
    background: var(--soft);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .count {
    margin-left: auto;
    font-size: 13px;
    color: var(--ok);
  }
  .count.bad {
    color: var(--warn);
  }
  .x {
    width: 36px;
  }
  .notice {
    margin: 0;
    padding: 6px 12px;
    font-size: 13px;
    color: var(--mute);
    border-bottom: 1px solid var(--line);
  }
  .host {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .help {
    margin: 0;
    padding: 6px 12px;
    font-size: 12px;
    color: var(--mute);
    border-top: 1px solid var(--line);
  }
</style>
