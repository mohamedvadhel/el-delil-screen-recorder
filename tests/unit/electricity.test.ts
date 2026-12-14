import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { defaults } from '../../src/core/anim';
import { electricity, electron, network } from '../../src/core/electricity';
import { sciDiagnostics } from '../../src/core/sci';

it('la force électrique est opposée au champ et la déviation est quadratique', () => {
  const p = { v0: 2, E: 3 };
  const a = electron(1, p, false),
    b = electron(2, p, false);
  expect(b.pos[0]).toBe(4);
  expect(a.acc[1]).toBeCloseTo(-0.527646, 6);
  expect(b.pos[1]).toBeCloseTo(4 * a.pos[1]);
  expect(electron(2, { ...p, E: -3 }, false).pos[1]).toBeCloseTo(-b.pos[1]);
  expect(electricity.champe.readout(1, p).at(-1)?.[1]).toBeCloseTo(0.48065, 4);
});

it('la force magnétique reste normale et la vitesse garde sa norme pendant un tour', () => {
  const w = 0.175882 * 6,
    r = 2 / w;
  for (let i = 0; i <= 40; i++) {
    const t = (i * Math.PI) / 20 / w;
    const {
      pos: [x, y],
      v,
      acc
    } = electron(t, { B: 6 }, true);
    expect(Math.hypot(x, y - r)).toBeCloseTo(r, 8);
    expect(Math.hypot(...v)).toBeCloseTo(2, 8);
    expect(acc[0] * v[0] + acc[1] * v[1]).toBeCloseTo(0, 8);
    expect(electron(t, { B: -6 }, true).pos[1]).toBeCloseTo(-y, 8);
  }
});

it('sans champ le mouvement est rectiligne, y compris à la limite B → 0', () => {
  for (const b of [false, true]) {
    expect(electron(4, {}, b).pos[0]).toBe(8);
    expect(Math.abs(electron(4, {}, b).pos[1])).toBe(0);
  }
  expect(electron(4, { B: 1e-10 }, true).pos[0]).toBeCloseTo(8, 8);
});

it.each([true, false])('charge continue à la fermeture et lois de Kirchhoff, dérivation = %s', (parallel) => {
  expect(network(0.99, {}, parallel)).toMatchObject({ closed: false, total: 0, q: 0 });
  expect(network(1, {}, parallel)).toMatchObject({ closed: true, q: 0 });
  const { i1, i2, total, u1, u2, q } = network(5, {}, parallel);
  expect(total).toBe(parallel ? 90 : 20);
  expect(q).toBe(parallel ? 360 : 80);
  if (parallel) {
    expect(total).toBe(i1 + i2);
    expect(u1).toBe(u2);
    expect(u1).toBe(6);
  } else {
    expect(i1).toBe(i2);
    expect(u1 + u2).toBe(6);
  }
});

it('les poignées suivent les paramètres et les courbes restent dans leur cadre', () => {
  for (const m of Object.values(electricity)) {
    for (const limit of ['min', 'max', 'def'] as const) {
      const p = defaults(m);
      for (const s of m.params) p[s.id] = s[limit];
      for (const h of m.handles ?? []) expect(h.value(h.point(p), p)).toBeCloseTo(p[h.id] ?? NaN);
      const [lo, hi] = m.curve.range(p);
      for (let i = 0; i <= 50; i++) {
        const t = (m.tmax(p) * i) / 50;
        expect(m.curve.y(t, p)).toBeGreaterThanOrEqual(lo);
        expect(m.curve.y(t, p)).toBeLessThanOrEqual(hi);
        expect(m.readout(t, p).every(([, v]) => Number.isFinite(v))).toBe(true);
      }
    }
  }
});
it('les quatre expériences du cours sont valides', () => {
  const lesson = parseLesson(readFileSync('lessons/electricite.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(4);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
