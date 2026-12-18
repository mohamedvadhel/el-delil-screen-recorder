import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { inclines, inclineState } from '../../src/core/incline';
import { defaults } from '../../src/core/anim';
import { bounds } from '../../src/core/scene';

const p = { angle: 30, g: 10, m: 1, s0: 3 };
it('le frottement compense le poids tangentiel au repos et ralentit la descente', () => {
  const rest = inclineState('plan', 3, { ...p, mu: 0.6 });
  expect(rest.s).toBe(3);
  expect(rest.friction).toBeCloseTo(5);
  expect(rest.normal).toBeCloseTo(5 * Math.sqrt(3));
  const slide = inclineState('plan', 0, { ...p, mu: 0.2 });
  expect(slide.a).toBeCloseTo(-5 + Math.sqrt(3));
  expect(inclines.plan.curve.y(slide.end, { ...p, mu: 0.2 })).toBeCloseTo(0.5);
});
it('équilibre, montée et descente avec une poulie idéale', () => {
  for (const m2 of [0.2, 0.5, 1]) {
    const z = inclineState('poulie', 0, { ...p, m2 });
    expect(z.a).toBeCloseTo((10 * m2 - 5) / (1 + m2));
    expect(z.tension - 5).toBeCloseTo(z.a);
    expect(z.tension).toBeCloseTo(m2 * (10 - z.a));
  }
});
it('ressort incliné : équilibre déplacé et conservation de l’énergie', () => {
  expect(inclineState('planressort', 1, { ...p, k: 40, s0: 3.375 }).v).toBeCloseTo(0);
  const energy = (t: number) => {
    const z = inclineState('planressort', t, { ...p, k: 40 });
    return z.v ** 2 / 2 + 5 * z.s + 20 * (z.s - 3.5) ** 2;
  };
  expect(energy(0.35)).toBeCloseTo(energy(0));
});
it('scènes finies et coordonnées dans la zone utile aux limites des paramètres', () => {
  for (const model of Object.values(inclines)) {
    for (let mask = 0; mask < 2 ** model.params.length; mask++) {
      const q = defaults(model);
      model.params.forEach((d, i) => (q[d.id] = mask & (1 << i) ? d.min : d.max));
      const end = model.tmax(q);
      expect(end).toBeGreaterThan(0);
      for (let i = 0; i <= 8; i++) {
        const t = (end * i) / 8;
        expect(bounds(model.scene(t, q)).every(Number.isFinite)).toBe(true);
        expect(model.curve.y(t, q)).toBeGreaterThan(0.36);
        expect(model.curve.y(t, q)).toBeLessThan(5.64);
      }
    }
  }
});
it('les trois exercices du cours sont valides', () => {
  const lesson = parseLesson(readFileSync('lessons/plans-inclines.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(3);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
