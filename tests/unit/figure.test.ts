// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseFigure, parseLesson, type Diagnostic, type FigItem, type FigureData } from '../../src/core';
import { circumcenter, clip, intersect, project, type Obj } from '../../src/core/figure';
import { renderFigure } from '../../src/render/figure';

type Figure = FigureData;

const parse = (body: string): { fig: Figure; errors: string[] } => {
  // le bloc reste tel quel dans le cours ; son analyse se fait à la demande (rendu, éditeur)
  const L = parseLesson(`::: etape 1 A\n@figure\n${body}\n@fin\n:::\n`);
  const b = L.steps[0]?.blocks.find((x) => x.t === 'sci');
  if (!b || b.t !== 'sci' || b.kind !== 'figure') throw new Error('figure introuvable');
  const diag: Diagnostic[] = [...L.diagnostics];
  const fig = parseFigure(b.body, b.line, diag);
  return { fig, errors: diag.filter((d) => d.severity === 'error').map((d) => d.message) };
};
const fig = (body: string): Figure => {
  const r = parse(body);
  expect(r.errors).toEqual([]);
  return r.fig;
};
const pointsOf = (f: Figure): Record<string, [number, number]> =>
  Object.fromEntries(
    f.items.filter((i): i is Extract<FigItem, { t: 'point' }> => i.t === 'point').map((p) => [p.label, [p.x, p.y]])
  );
const close = (p: [number, number] | undefined, q: [number, number]): void => {
  expect(p?.[0]).toBeCloseTo(q[0], 6);
  expect(p?.[1]).toBeCloseTo(q[1], 6);
};

describe('géométrie de base', () => {
  it('coupe droites et cercles', () => {
    const d1: Obj = { k: 'line', a: [0, 0], b: [1, 1], kind: 'droite' };
    const d2: Obj = { k: 'line', a: [0, 2], b: [2, 0], kind: 'droite' };
    close(intersect(d1, d2)[0], [1, 1]);
    const c: Obj = { k: 'circle', c: [0, 0], r: 5 };
    const s = intersect({ k: 'line', a: [-10, 3], b: [10, 3], kind: 'droite' }, c);
    close(s[0], [-4, 3]);
    close(s[1], [4, 3]);
    expect(intersect(c, { k: 'circle', c: [20, 0], r: 1 })).toEqual([]);
    expect(intersect(d1, { k: 'line', a: [0, 1], b: [1, 2], kind: 'droite' })).toEqual([]);
  });

  it('projette, trouve le centre du cercle circonscrit, coupe au cadre', () => {
    close(project([3, 4], [0, 0], [10, 0]), [3, 0]);
    close(circumcenter([0, 0], [4, 0], [0, 4]) ?? undefined, [2, 2]);
    expect(circumcenter([0, 0], [1, 1], [2, 2])).toBeNull();
    const seg = clip([0, 0], [1, 0], 'droite', [-5, 5, -1, 1]);
    close(seg?.[0], [-5, 0]);
    close(seg?.[1], [5, 0]);
    const ray = clip([0, 0], [1, 0], 'demi', [-5, 5, -1, 1]);
    close(ray?.[0], [0, 0]);
    expect(clip([0, 5], [1, 5], 'droite', [-1, 1, -1, 1])).toBeNull();
  });
});

describe('bloc @figure', () => {
  it('construit un triangle, ses milieux, son cercle circonscrit et un projeté', () => {
    const f = fig(
      [
        'point: A(0 ; 0)',
        'point: B(4 ; 0)',
        'point: C = 0 ; 4',
        'polygone: ABC',
        'milieu: I de [BC]',
        'cercle: c circonscrit à ABC | \\mathcal{C}',
        'projete: H de C sur (AB)',
        "symetrique: A' de A par I",
        'symetrique: D de C par (AB)',
        'rotation: E de B autour de A 90',
        'angle: B A C | droit',
        'codage: [BI] [IC]'
      ].join('\n')
    );
    const p = pointsOf(f);
    close(p.I, [2, 2]);
    close(p.H, [0, 0]);
    close(p["A'"], [4, 4]);
    close(p.D, [0, -4]);
    close(p.E, [0, 4]);
    const circle = f.items.find((i) => i.t === 'circle');
    expect(circle).toMatchObject({ cx: 2, cy: 2, label: '\\mathcal{C}' });
    expect(f.items.find((i) => i.t === 'angle')).toMatchObject({ right: true });
    expect(f.items.find((i) => i.t === 'path')).toMatchObject({ closed: true });
  });

  it('nomme les droites et les cercles pour les couper ensuite', () => {
    const f = fig(
      [
        'point: A(0 ; 0)',
        'point: B(6 ; 0)',
        'mediatrice: m de [AB] | pointillé',
        'cercle: c de centre A passant par B',
        'intersection: M N de m et c',
        'perpendiculaire: p à (AB) par B',
        'parallele: q à (AB) par M',
        'intersection: K de p et q'
      ].join('\n')
    );
    const p = pointsOf(f);
    expect(p.M?.[0]).toBeCloseTo(3, 6);
    expect(Math.abs(p.M?.[1] ?? 0)).toBeCloseTo(Math.sqrt(27), 6);
    expect(p.N?.[1]).toBeCloseTo(-(p.M?.[1] ?? 0), 6);
    close(p.K, [6, p.M?.[1] ?? 0]);
    // les droites sont coupées au cadre
    for (const it of f.items)
      if (it.t === 'path')
        for (const [x, y] of it.pts) {
          expect(x).toBeGreaterThanOrEqual(f.x[0] - 1e-9);
          expect(y).toBeLessThanOrEqual(f.y[1] + 1e-9);
        }
  });

  it('place un point sur un cercle ou un segment, et respecte le cadre donné', () => {
    const f = fig(
      [
        'cadre: -2 ; 8 ; -2 ; 4',
        'point: O(0 ; 0)',
        'cercle: c de centre O rayon 2 | cache',
        'point: M sur c 90',
        'point: A(4 ; 0)',
        'point: P sur [OA] 0.25'
      ].join('\n')
    );
    const p = pointsOf(f);
    close(p.M, [0, 2]);
    close(p.P, [1, 0]);
    expect(f.x).toEqual([-2, 8]);
    expect(f.items.some((i) => i.t === 'circle')).toBe(false);
  });

  it('signale les erreurs en français, sans bloquer le reste', () => {
    const r = parse(['point: A(0 ; 0)', 'segment: [AZ]', 'milieu: I', 'truc: A', 'point: B(1 ; 0)'].join('\n'));
    expect(r.errors).toHaveLength(3);
    expect(r.errors[0]).toContain('point Z inconnu');
    expect(r.errors[2]).toContain('inconnu');
    expect(pointsOf(r.fig).B).toEqual([1, 0]);
  });

  it('dessine un calque par élément, dans l’ordre de la construction, avec les pauses', () => {
    const f = fig(
      'point: A(0 ; 0)\npoint: B(4 ; 0)\nsegment: [AB]\npause\ncercle: c de centre A passant par B\nlongueur: [AB] | 4\\text{ cm}'
    );
    const el = renderFigure(f);
    expect(el.classList.contains('fg')).toBe(true);
    const kinds = [...el.children].map((c) => (c.classList.contains('pz') ? 'pause' : c.tagName.toLowerCase()));
    // socle, A (calque + nom), B, segment, pause, cercle, longueur
    expect(kinds).toEqual(['svg', 'svg', 'span', 'svg', 'span', 'svg', 'pause', 'svg', 'span']);
    expect(el.querySelectorAll('path.draw')).toHaveLength(2);
  });
});

describe('bloc @figure : toutes les constructions et options', () => {
  const full = [
    'cadre: -3 ; 9 ; -4 ; 7',
    'repere: oui',
    'point: A(0 ; 0)',
    'point: B(6 ; 0) | 3',
    'point: C(1 ; sqrt(16)) | C_0',
    'point: O = 3 ; 1 | cache',
    'triangle: ABC | pointillé',
    'segment: A B | 2 | [AB]',
    'droite: d = (AB) | (d)',
    'demi-droite: [AC) | 3',
    'demi-droite: [CA]',
    'cercle: c de diametre [AB] | \\mathcal{C}',
    'cercle: k de centre A rayon 2 | pointillé',
    'parallele: p à d par C',
    'perpendiculaire: q à (AB) par C | 1',
    'bissectrice: b de l’angle B A C',
    "bissectrice: e de l'angle BAC",
    'mediatrice: m de A B',
    'milieu: I de A B',
    'intersection: J de c et k | autre',
    'intersection: K L de c et (AC)',
    'point: M sur k',
    'point: N sur [BC]',
    'angle: B A C | double | \\alpha',
    'angle: A B C | triple',
    'angle: A C B | 1',
    'codage: [AI] [IB] | double',
    'codage: [AC] | triple',
    'longueur: [AB] | 6',
    '% commentaire',
    'grille: non',
    'quadrillage: oui'
  ].join('\n');

  it('analyse et dessine tout sans erreur', () => {
    const f = fig(full);
    expect(f.axes).toBe(true);
    expect(f.grid).toBe(true);
    const el = renderFigure(f);
    expect(el.querySelectorAll('.fg-l').length).toBeGreaterThan(10);
    expect(el.querySelectorAll('.cv-tick').length).toBeGreaterThan(5);
    expect(el.querySelectorAll('path.dash').length).toBeGreaterThan(1);
    const p = pointsOf(f);
    expect(p.C_0).toEqual([1, 4]);
    expect(p.N?.[0]).toBeCloseTo(3.5, 6);
  });

  it('ajuste le cadre automatiquement, même pour une figure très plate ou très haute', () => {
    const flat = fig('point: A(0 ; 0)\npoint: B(20 ; 0)\nsegment: [AB]');
    expect(flat.y[1] - flat.y[0]).toBeGreaterThanOrEqual(0.4 * (flat.x[1] - flat.x[0]) - 1e-9);
    const tall = fig('point: A(0 ; 0)\npoint: B(0 ; 20)\nsegment: [AB]\ncercle: c de centre A rayon 1');
    expect(tall.x[1] - tall.x[0]).toBeGreaterThanOrEqual(tall.y[1] - tall.y[0] - 1e-9);
    const empty = fig('grille: oui');
    expect(empty.items).toEqual([]);
    expect(renderFigure(fig('x: 0 ; 50\ny: 0 ; 40\nrepere: oui')).querySelectorAll('.cv-tick').length).toBeGreaterThan(
      3
    );
  });

  it('explique chaque erreur', () => {
    const r = parse(
      [
        'point: A(0 ; 0)',
        'point: B(4 ; 0)',
        'point: C(0 ; 0)',
        'cadre: 1 ; 0',
        'point: Z(1)',
        'point: z',
        'point: M sur zz',
        'segment:',
        'segment: [AC]',
        'polygone: A',
        'cercle: c de centre A',
        'cercle: c de centre A rayon 0',
        'cercle: c circonscrit à A B C',
        'intersection: M de (AB)',
        'intersection: M de (AB) et (AB)',
        'intersection: M N de (AB) et (AC)',
        'projete: H de A',
        'symetrique: A1',
        'rotation: B1 de B autour de A',
        'parallele: p à (AB)',
        'mediatrice: m',
        'bissectrice: b de A B',
        'angle: A B',
        'codage: A',
        'longueur: [AB]',
        'milieu: I de (x y)',
        'segment: [A]',
        'segment: [AB] €',
        'cercle: k de centre A rayon 1',
        'parallele: p à k par A',
        'ligne sans deux-points'
      ].join('\n')
    );
    expect(r.errors.length).toBeGreaterThanOrEqual(26);
    for (const m of r.errors) expect(m).toMatch(/^Figure : /);
  });

  it('refuse plus de 120 éléments', () => {
    const lines = ['point: A(0 ; 0)', ...Array.from({ length: 125 }, (_, i) => `point: P${i}(${i} ; 1)`)];
    const r = parse(lines.join('\n'));
    expect(r.errors.some((m) => m.includes('au plus 120'))).toBe(true);
  });
});

describe('rendu différé des figures', () => {
  it('place réservée tant que le rendu n’est pas chargé, puis la figure', async () => {
    const { renderBlock } = await import('../../src/render/dom');
    const { ensureRenderers, lazyKinds } = await import('../../src/render/lazy');
    const L = parseLesson('::: etape 1 A\n@figure\npoint: A(0 ; 0)\n@fin\n:::\n');
    const b = L.steps[0]?.blocks[0];
    if (!b) throw new Error('bloc attendu');
    expect(lazyKinds(L)).toEqual(['figure']);
    expect(renderBlock(b).classList.contains('fg-wait')).toBe(true);
    expect(await ensureRenderers(L)).toBe(true);
    expect(await ensureRenderers(L)).toBe(false);
    expect(renderBlock(b).classList.contains('fg')).toBe(true);
    expect(lazyKinds(parseLesson('::: etape 1 A\nTexte\n:::\n'))).toEqual([]);
  });
});
