import { CompletionContext } from '@codemirror/autocomplete';
import { StringStream } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { completeTableau } from '../../src/editor/complete';
import { tableauParser } from '../../src/editor/language';
import { TEMPLATES } from '../../src/editor/templates';

/** Styles produits pour chaque ligne d'un texte. */
function tokens(text: string): string[][] {
  const st = tableauParser.startState?.(2) ?? { front: false, started: false, math: false, graph: false };
  return text.split('\n').map((line) => {
    const s = new StringStream(line, 2, 2);
    const out: string[] = [];
    while (!s.eol()) {
      const style = tableauParser.token(s, st);
      if (style && out[out.length - 1] !== style) out.push(style);
      s.start = s.pos;
    }
    return out;
  });
}

function complete(doc: string, explicit = false) {
  const state = EditorState.create({ doc });
  return completeTableau(new CompletionContext(state, doc.length, explicit));
}

describe('éditeur : coloration', () => {
  it('reconnaît l’en-tête, les blocs, les formules et les commandes', () => {
    const t = tokens(
      '---\ntitre: A\n---\n::: etape 1 Titre\nTexte **gras** et $x$.\n$$\na &= b \\pause\n$$\n@tableau\nx: 0 ; 1\n@fin\n> prof: dire\n:::'
    );
    expect(t[0]).toEqual(['meta']);
    expect(t[1]).toEqual(['propertyName', 'string']);
    expect(t[3]).toEqual(['keyword']);
    expect(t[4]).toContain('strong');
    expect(t[4]).toContain('string');
    expect(t[6]).toContain('keyword'); // \pause
    expect(t[9]).toEqual(['propertyName', 'number', 'punctuation', 'number']);
    expect(t[11]).toEqual(['comment']);
    expect(t[12]).toEqual(['keyword']);
  });
});

describe('éditeur : autocomplétion', () => {
  it('propose les types de blocs après « ::: »', () => {
    const r = complete('::: eta');
    expect(r?.from).toBe(4);
    expect(r?.options.map((o) => o.label)).toContain('etape');
  });

  it('propose les commandes et les blocs en début de ligne', () => {
    expect(complete('Texte\n@ta')?.options.map((o) => o.label)).toContain('@tableau');
    expect(complete('::')?.options.map((o) => o.label)).toContain('::: etape');
    expect(complete('', true)?.options.length).toBeGreaterThan(4);
    expect(complete('du texte')).toBeNull();
  });

  it('adapte les suggestions à l’en-tête, aux tableaux et aux courbes', () => {
    expect(complete('---\nti')?.options.map((o) => o.label)).toContain('titre: ');
    expect(complete('@tableau\nvar')?.options.map((o) => o.label)).toContain('variation ');
    expect(complete('@courbe\nfon')?.options.map((o) => o.label)).toContain('fonction: ');
    expect(complete('@courbe\nx: 1\n@fin\nfon')).toBeNull();
  });
});

describe('éditeur : modèles', () => {
  it('chaque modèle est un cours valide', () => {
    for (const t of TEMPLATES) {
      const L = parseLesson(t.source);
      expect(
        L.diagnostics.filter((d) => d.severity === 'error'),
        t.name
      ).toEqual([]);
      expect(L.steps.length, t.name).toBeGreaterThan(0);
    }
  });
});
