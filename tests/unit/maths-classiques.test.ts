import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS } from '../../src/core/anim';
import { classics, galton, inscribed, kashi, montecarlo, pmf, puzzle, thales, trig } from '../../src/core/classics';
import type { Pt } from '../../src/core/scene';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

const cross = (u: Pt, v: Pt) => u[0] * v[1] - u[1] * v[0];
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const len = (p: Pt) => Math.hypot(p[0], p[1]);

it('garde (MN) parallèle à (BC) et des rapports égaux', () => {
  const p = { c: 6, b: 4, A: 75 };
  for (const k of [-0.8, 0.3, 0.5, 1, 1.4]) {
    const { A, B, C, M, N, BC, MN } = thales(k, p);
    expect(cross(sub(N, M), sub(C, B))).toBeCloseTo(0, 12);
    expect(len(sub(M, A)) / len(sub(B, A))).toBeCloseTo(Math.abs(k), 12);
    expect(len(sub(N, A)) / len(sub(C, A))).toBeCloseTo(Math.abs(k), 12);
    expect(MN / BC).toBeCloseTo(Math.abs(k), 12);
  }
});

it('déplace les triangles de Pythagore sans chevauchement', () => {
  // Deux triangles convexes sont disjoints s’il existe un axe séparateur parmi leurs normales.
  const apart = (P: Pt[], Q: Pt[]) =>
    [P, Q].some((poly) =>
      poly.some((p, i) => {
        const q = poly[(i + 1) % 3] ?? p;
        const n: Pt = [q[1] - p[1], p[0] - q[0]];
        const proj = (S: Pt[]) => S.map((s) => s[0] * n[0] + s[1] * n[1]);
        return (
          Math.max(...proj(P)) <= Math.min(...proj(Q)) + 1e-9 || Math.max(...proj(Q)) <= Math.min(...proj(P)) + 1e-9
        );
      })
    );
  for (const [a, b] of [
    [3, 4],
    [1, 6],
    [6, 1],
    [2.5, 2.5]
  ] as const)
    for (let t = 0; t <= 3; t += 0.02) {
      const { s, tri } = puzzle(t, { a, b });
      for (let i = 0; i < 4; i++) {
        const T = tri[i] ?? [];
        for (const [x, y] of T) {
          expect(x).toBeGreaterThanOrEqual(-1e-9);
          expect(y).toBeLessThanOrEqual(s + 1e-9);
        }
        for (let j = i + 1; j < 4; j++) expect(apart(T, tri[j] ?? [])).toBe(true);
      }
    }
  // À la fin, les triangles pavent les deux rectangles a × b, laissant les carrés a² et b².
  const { tri } = puzzle(3, { a: 3, b: 4 });
  const inside = (T: Pt[], x0: number, y0: number, x1: number, y1: number) =>
    T.every(([x, y]) => x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9);
  expect(inside(tri[0] ?? [], 0, 3, 3, 7) && inside(tri[2] ?? [], 0, 3, 3, 7)).toBe(true);
  expect(inside(tri[1] ?? [], 3, 0, 7, 3) && inside(tri[3] ?? [], 3, 0, 7, 3)).toBe(true);
});

it('retrouve la loi d’Al-Kashi et l’angle inscrit', () => {
  for (const g of [30, 90, 135]) {
    const { c2, gap } = kashi(g, { a: 5, b: 2 });
    expect(c2).toBeCloseTo(25 + 4 - 20 * Math.cos((g * Math.PI) / 180), 10);
    expect(c2 - 29).toBeCloseTo(gap, 10);
  }
  expect(kashi(90, { a: 5, b: 2 }).gap).toBeCloseTo(0, 12);
  for (const w of [40, 100, 180, 260]) {
    // Grand arc : moitié de l’angle au centre ; petit arc (autour de −90°) : supplémentaire.
    expect(inscribed(90, { w }).AMB).toBeCloseTo(w / 2, 10);
    expect(inscribed(-90, { w }).AMB).toBeCloseTo(180 - w / 2, 10);
  }
  expect(inscribed(-90 - 50, { w: 100 }).AMB).toBeNaN();
  for (const th of [0, 30, 135, 250]) {
    const { c, s, tan } = trig(th);
    expect(c * c + s * s).toBeCloseTo(1, 14);
    expect(tan).toBeCloseTo(s / c, 12);
  }
  expect(trig(90).tan).toBeNaN();
});

it('fait suivre aux billes la loi binomiale et estime π', () => {
  for (const [n, p] of [
    [10, 0.5],
    [12, 0.3]
  ] as const) {
    const law = Array.from({ length: n + 1 }, (_, k) => pmf(n, k, p));
    expect(law.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(law.reduce((a, b, k) => a + k * b, 0)).toBeCloseTo(n * p, 12);
    const g = galton(300, { n, p });
    expect(g.counts.reduce((a, b) => a + b, 0)).toBe(300);
    // La moyenne de 300 billes reste à moins de trois écarts-types de np.
    expect(Math.abs(g.mean - n * p)).toBeLessThan((3 * Math.sqrt(n * p * (1 - p))) / Math.sqrt(300));
    expect(g.sd).toBeGreaterThan(0.8 * Math.sqrt(n * p * (1 - p)));
    expect(g.sd).toBeLessThan(1.2 * Math.sqrt(n * p * (1 - p)));
  }
  expect(galton(0, { n: 10, p: 0.5 }).mean).toBeNaN();
  for (let serie = 1; serie <= 5; serie++) {
    const { N, k, pi } = montecarlo(600, { serie });
    expect(N).toBe(600);
    expect(pi).toBe((4 * k) / 600);
    // Écart-type de l’estimateur : 4 √(p(1 − p)/N) avec p = π/4.
    const sd = 4 * Math.sqrt(((Math.PI / 4) * (1 - Math.PI / 4)) / 600);
    expect(Math.abs(pi - Math.PI)).toBeLessThan(3 * sd);
  }
});

it('range les modèles en mathématiques, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/maths-classiques.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(7);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of Object.keys(classics)) {
    const m = MODELS[id];
    if (!m) throw Error(id);
    expect(search(id, 'Mathématiques').some((s) => s.model === m)).toBe(true);
    const settings = [
      defaults(m),
      ...m.params.flatMap((spec) => [spec.min, spec.max].map((v) => ({ ...defaults(m), [spec.id]: v })))
    ];
    for (const params of settings) {
      expect(decodeSimulation(encodeSimulation({ model: m, params, courbe: true })).params).toEqual(params);
      for (const t of [m.tmax(params), m.checkpoint?.(params).t ?? m.tmax(params)]) {
        expect(m.scene(t, params).length).toBeGreaterThan(0);
        expect(m.readout(t, params).every((r) => Number.isFinite(r[1]))).toBe(true);
        expect(Number.isFinite(m.curve.y(t, params))).toBe(true);
      }
    }
  }
});
