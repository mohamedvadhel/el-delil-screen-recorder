import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLesson, parseDisplay, splitTop, type Block } from '../../src/core';

const read = (n: string): string => readFileSync(new URL(`../../lessons/${n}.tableau.md`, import.meta.url), 'utf8');
const only = <T extends Block['t']>(b: Block | undefined, t: T): Extract<Block, { t: T }> => {
  if (!b || b.t !== t) throw new Error(`bloc ${t} attendu, reçu ${b?.t}`);
  return b as Extract<Block, { t: T }>;
};

describe('cours d’exemple', () => {
  it('suites : structure complète sans erreur', () => {
    const L = parseLesson(read('suites-rattrapage-2026-ex1'));
    expect(L.diagnostics).toEqual([]);
    expect(L.meta).toMatchObject({
      id: 'suites-rattrapage-2026-ex1',
      titre: 'Rattrapage 2026 — Exercice 1',
      chapitre: 'Suites numériques'
    });
    expect(L.enonce?.title).toBe("Suite liée à l'étude d'une fonction");
    expect(L.steps).toHaveLength(15);
    expect(L.steps.map((s) => s.big)).toEqual([
      'Note',
      'Q1',
      '1.1',
      '1.2',
      '1.3',
      '1.4',
      'Q2',
      '2.1',
      '2.2',
      'Q3',
      '3.1',
      'Rappel',
      '3.2',
      '3.3',
      'Note'
    ]);
    expect(L.groups.map((g) => g.title)).toEqual(['Introduction', 'Question 1', 'Question 2', 'Question 3']);
    expect(L.steps.map((s) => s.id)).toContain('etape-1-1');
    const ids = new Set(L.steps.map((s) => s.id));
    expect(ids.size).toBe(L.steps.length);
  });
  it('suites : notes du professeur retirées du contenu', () => {
    const L = parseLesson(read('suites-rattrapage-2026-ex1'));
    const s = L.steps.find((x) => x.id === 'etape-1-1');
    expect(s?.notes).toEqual(['demander aux élèves pourquoi on a besoin de la croissance de f.']);
    expect(JSON.stringify(s?.blocks)).not.toContain('prof');
  });
  it('suites : calcul aligné, tableau et courbe', () => {
    const L = parseLesson(read('suites-rattrapage-2026-ex1'));
    const s11 = L.steps.find((x) => x.id === 'etape-1-1');
    const m = only(
      s11?.blocks.find((b) => b.t === 'math'),
      'math'
    );
    expect(m.aligned).toBe(true);
    expect(m.rows).toHaveLength(3);
    expect(m.rows[0]?.left).toBe("f'(x)");
    const tv = only(
      s11?.blocks.find((b) => b.t === 'tableau'),
      'tableau'
    );
    expect(tv.xs).toEqual(['-\\infty', '0', '+\\infty']);
    expect(tv.rows[0]).toEqual({ t: 'signe', label: "f'(x)", slots: ['', '-', '0', '+', ''] });
    expect(tv.rows[1]).toMatchObject({
      t: 'variation',
      points: [{ left: { pos: 'h' } }, { left: { pos: 'b', tex: '0' } }, { left: { pos: 'h' } }]
    });
    const last = L.steps.at(-1);
    const c = only(
      last?.blocks.find((b) => b.t === 'courbe'),
      'courbe'
    );
    expect(c.ortho).toBe(true);
    expect(c.items.map((i) => i.t)).toEqual(['fonction', 'fonction', 'pause', 'escalier']);
    expect(c.items[3]).toMatchObject({ t: 'escalier', n: 3, name: 'u', f: 0 });
  });
  it('guide : sans erreur', () => {
    const L = parseLesson(read('guide-demarrage'));
    expect(L.diagnostics).toEqual([]);
    expect(L.steps.find((s) => s.kind === 'page')?.blocks.at(-1)).toEqual({
      t: 'blank',
      line: expect.any(Number),
      height: 260
    });
  });
});

describe('diagnostics avec numéros de ligne', () => {
  it('signale bloc non fermé, type inconnu et texte hors bloc', () => {
    const L = parseLesson('texte perdu\n::: bizarre 1 Titre\ncontenu\n');
    expect(L.diagnostics).toEqual([
      { line: 1, severity: 'warning', message: expect.stringContaining('hors') },
      { line: 2, severity: 'warning', message: expect.stringContaining('inconnu') },
      { line: 2, severity: 'error', message: expect.stringContaining('non fermé') }
    ]);
    expect(L.steps[0]?.kind).toBe('etape');
  });
  it('donne la bonne ligne dans un tableau', () => {
    const src = '::: etape 1 T\nIntro\n@tableau\nx: 0 ; 1 ; 2\nsigne f: + ; - ; + ; - \n@fin\n:::\n';
    const L = parseLesson(src);
    expect(L.diagnostics).toEqual([{ line: 5, severity: 'error', message: expect.stringContaining('Ligne de signe') }]);
  });
  it('donne la bonne ligne pour une expression de courbe invalide', () => {
    const L = parseLesson('::: etape 1 T\n@courbe\nx: 0 ; 1\nfonction: ln(x\n@fin\n:::');
    expect(L.diagnostics).toEqual([{ line: 4, severity: 'error', message: expect.stringContaining('parenthèse') }]);
  });
  it('signale une formule centrée non fermée', () => {
    const L = parseLesson('::: etape 1 T\n$$ a = b\nc\n:::');
    expect(L.diagnostics[0]).toMatchObject({ line: 2, severity: 'error' });
  });
  it('les numéros de ligne restent justes après une note prof', () => {
    const L = parseLesson('::: etape 1 T\n> prof: une note\n$$ x\n:::');
    expect(L.diagnostics[0]).toMatchObject({ line: 3 });
  });
});

describe('robustesse', () => {
  it('identifiants uniques même en cas de doublon', () => {
    const L = parseLesson('::: etape 1 A\nx\n:::\n::: etape 1 B\ny\n:::');
    expect(L.steps.map((s) => s.id)).toEqual(['etape-1', 'etape-1-2']);
  });
  it('ignore les clés dangereuses de l’en-tête', () => {
    const L = parseLesson('---\n__proto__: x\nconstructor: y\ntitre: T\n---\n');
    expect(L.meta.titre).toBe('T');
    expect(Object.keys(L.meta)).not.toContain('constructor');
    expect(Object.getPrototypeOf(L.meta)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>)['x']).toBeUndefined();
  });
  it('accepte BOM, fins de ligne Windows et entrée vide', () => {
    expect(parseLesson('﻿---\r\ntitre: A\r\n---\r\n').meta.titre).toBe('A');
    expect(parseLesson('').steps).toEqual([]);
  });
  it('limite la taille', () => {
    const L = parseLesson('x'.repeat(2_000_001));
    expect(L.diagnostics[0]?.message).toMatch(/volumineux/);
  });
  it('analyse un gros cours rapidement', () => {
    const big = Array.from(
      { length: 300 },
      (_, i) => `::: etape ${i} Titre\nTexte **gras** $x^2$.\n$$ a &= b \\\\ &= c $$\n:::`
    ).join('\n');
    const t = performance.now();
    const L = parseLesson(big);
    expect(L.steps).toHaveLength(300);
    expect(performance.now() - t).toBeLessThan(200);
  });
});

describe('formules', () => {
  it('splitTop respecte accolades et environnements', () => {
    expect(splitTop('a & {b & c} & d', '&')).toEqual(['a ', ' {b & c} ', ' d']);
    expect(splitTop('\\begin{cases} a & b \\\\ c \\end{cases} \\\\ x', '\\\\')).toEqual([
      '\\begin{cases} a & b \\\\ c \\end{cases} ',
      ' x'
    ]);
    expect(splitTop('a \\& b', '&')).toEqual(['a \\& b']);
  });
  it('parseDisplay distingue aligné et centré', () => {
    expect(parseDisplay('a = b')).toEqual({ aligned: false, rows: [{ right: 'a = b' }] });
    expect(parseDisplay('a &= b \\\\ &= c')).toEqual({
      aligned: true,
      rows: [
        { left: 'a', right: '= b' },
        { left: '', right: '= c' }
      ]
    });
  });
});
