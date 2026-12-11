import { describe, expect, it } from 'vitest';
import { parseLesson, type Block } from '../../src/core';

const step = (body: string): { blocks: Block[]; msgs: string[] } => {
  const L = parseLesson(`::: etape 1 T\n${body}\n:::`);
  return { blocks: L.steps[0]?.blocks ?? [], msgs: L.diagnostics.map((d) => d.message) };
};

describe('en-tête et structure', () => {
  it('en-tête non fermé, ligne invalide, titre #', () => {
    expect(parseLesson('---\ntitre: A\n').diagnostics[0]?.message).toMatch(/non fermé/);
    expect(parseLesson('---\nn’importe quoi\n---\n').diagnostics[0]?.severity).toBe('warning');
    expect(parseLesson('# Mon titre\n').meta.titre).toBe('Mon titre');
  });
  it('fermeture orpheline et énoncés multiples', () => {
    expect(parseLesson(':::\n').diagnostics[0]?.message).toMatch(/sans bloc/);
    const L = parseLesson('::: enonce A\nx\n:::\n::: enonce B\ny\n:::');
    expect(L.enonce?.title).toBe('B');
    expect(L.diagnostics[0]?.message).toMatch(/Plusieurs/);
  });
  it('types de blocs et grandes étiquettes', () => {
    const L = parseLesson(
      '::: theoreme\nx\n:::\n::: conclusion\ny\n:::\n::: question\nz\n:::\n::: page\nhauteur: 50\n:::'
    );
    expect(L.steps.map((s) => s.big)).toEqual(['Théorème', 'Bilan', 'Q', 'Page']);
    expect(L.steps[2]?.title).toBe('Question');
    expect(L.steps[3]?.blocks).toEqual([{ t: 'blank', line: 10, height: 120 }]);
    expect(L.groups.map((g) => g.title)).toEqual(['Introduction', 'Question']);
  });
});

describe('blocs de texte', () => {
  it('listes numérotées, formule sur une ligne, @pause', () => {
    const { blocks } = step('1. un\n2. deux\n- puce\n$$ a = b $$\n@pause\ntexte');
    expect(blocks.map((b) => b.t)).toEqual(['list', 'list', 'math', 'pause', 'p']);
    expect(blocks[0]).toMatchObject({ ordered: true });
  });
  it('formule vide ignorée', () => {
    expect(step('$$ $$').blocks).toEqual([]);
  });
});

describe('tableaux', () => {
  it('sans ligne x', () => {
    const { blocks, msgs } = step('@tableau\nsigne f: + ; -\n@fin');
    expect(blocks[0]?.t).toBe('error');
    expect(msgs.join()).toMatch(/x: a/);
  });
  it('lignes invalides, type inconnu, @fin manquant', () => {
    const { msgs } = step('@tableau\nx: 0 ; 1\nfoo\nbidule f: 1\nvariation f: h:1\n');
    expect(msgs.join('|')).toMatch(/non comprise/);
    expect(msgs.join('|')).toMatch(/inconnu/);
    expect(msgs.join('|')).toMatch(/Ligne de variation/);
    expect(msgs.join('|')).toMatch(/sans « @fin »/);
  });
  it('valeur interdite, double barre, pause, signes seuls', () => {
    const { blocks, msgs } = step(
      '@tableau\nx: 0 ; 1 ; 2\nsigne f: + ; d ; -\npause\nsigne g: + ; -\nvariation f: b:0 ; b:-\\infty || h:+\\infty ; 3\n@fin'
    );
    expect(msgs).toEqual([]);
    const tv = blocks[0];
    if (tv?.t !== 'tableau') throw new Error('tableau attendu');
    expect(tv.rows[0]).toEqual({ t: 'signe', label: 'f', slots: ['', '+', '||', '-', ''] });
    expect(tv.rows[1]).toEqual({ t: 'pause' });
    expect(tv.rows[2]).toEqual({ t: 'signe', label: 'g', slots: ['', '+', '', '-', ''] });
    expect(tv.rows[3]).toEqual({
      t: 'variation',
      label: 'f',
      points: [
        { left: { pos: 'b', tex: '0' } },
        { left: { pos: 'b', tex: '-\\infty' }, right: { pos: 'h', tex: '+\\infty' } },
        { left: { pos: 'm', tex: '3' } }
      ]
    });
  });
});

describe('courbes', () => {
  it('réglages et éléments', () => {
    const { blocks, msgs } = step(
      '@courbe\nx: -2 ; 2\ny: -1 ; ln(4)\ngrille: non\nfonction: f(x) = x^2 | C_f | 3\ncourbe: x | pointillé\npoint: 1 ; 1 | A\npoint: 0 ; 0\nsuite: u0 = 0.5 ; 99\n@fin'
    );
    expect(msgs).toEqual([]);
    const c = blocks[0];
    if (c?.t !== 'courbe') throw new Error('courbe attendue');
    expect(c.grid).toBe(false);
    expect(c.y[1]).toBeCloseTo(Math.log(4));
    expect(c.items).toEqual([
      { t: 'fonction', expr: 'x^2', color: 3, dashed: false, label: 'C_f' },
      { t: 'fonction', expr: 'x', color: 3, dashed: true },
      { t: 'point', x: 1, y: 1, label: 'A' },
      { t: 'point', x: 0, y: 0 },
      { t: 'escalier', u0: 0.5, n: 12, name: 'u', f: 0 }
    ]);
  });
  it('erreurs', () => {
    const { msgs } = step('@courbe\nx: 2 ; 1\nbla\npoint: 1\nescalier: 1 ; 2\nzoom: 2\ny: a ; b\n@fin');
    expect(msgs).toHaveLength(6);
    expect(msgs.join('|')).toMatch(/intervalle x invalide/);
    expect(msgs.join('|')).toMatch(/non comprise/);
    expect(msgs.join('|')).toMatch(/point : écris/);
    expect(msgs.join('|')).toMatch(/ajoute d’abord/);
    expect(msgs.join('|')).toMatch(/inconnu/);
  });
});
