import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults } from '../../src/core/anim';
import { statics } from '../../src/core/statics';
import { inclines } from '../../src/core/incline';
import { add, sub } from '../../src/core/scene';

it('trois forces : équilibre et norme de la vitesse depuis le repos', () => {
  const m = statics.troisforces;
  const p = defaults(m);
  expect(m.curve.y(1, p)).toBe(0);
  expect(m.curve.y(0.5, { ...p, fx: 6, fy: 0 })).toBeCloseTo(2.5);
});
it('les deux projections reconstituent le poids', () => {
  const m = inclines.plan,
    p = { ...defaults(m), angle: 41, m: 2, g: 10 };
  const parts = m
    .components?.(0, p)
    .filter((x) => x.t === 'vec')
    .map((x) => sub(x.b, x.a));
  if (!parts?.[0] || !parts[1]) throw new Error('Projections absentes');
  const sum = add(parts[0], parts[1]);
  const weight = m.scene(0, p).find((x) => x.t === 'vec');
  if (!weight) throw new Error('Poids absent');
  expect(sum[0]).toBeCloseTo(0);
  expect(sum[1]).toBeCloseTo(sub(weight.b, weight.a)[1]);
});
it('le moment change de signe à l’équilibre, même après modification de la charge', () => {
  const m = statics.levier;
  const p = { ...defaults(m), f2: 10 };
  const t = m.checkpoint?.(p).t ?? NaN;
  expect(t).toBeCloseTo(1.6);
  expect(m.curve.y(t, p)).toBeCloseTo(0);
  expect(m.curve.y(t - 0.1, p)).toBeGreaterThan(0);
  expect(m.curve.y(t + 0.1, p)).toBeLessThan(0);
});
it('poussée proportionnelle au volume immergé puis constante, maintien signé', () => {
  const m = statics.archimede,
    p = defaults(m);
  expect([0, 2, 4, 6].map((t) => m.curve.y(t, p))).toEqual([0, 5, 10, 10]);
  expect(m.readout(2, p).at(-1)?.[1]).toBe(3);
  expect(m.readout(6, p).at(-1)?.[1]).toBe(-2);
  expect(m.curve.y(4, { ...p, rho: 800, volume: 2 })).toBe(16);
});
it('énergie mécanique des trois systèmes conservée sans frottement', () => {
  for (const m of Object.values(inclines)) {
    const p = defaults(m);
    const [c, v, e] = m.energies ?? [];
    if (!c || !v || !e) throw new Error('Énergies absentes');
    for (let i = 0; i <= 20; i++) {
      const t = (m.tmax(p) * i) / 20;
      expect(c.y(t, p) + v.y(t, p)).toBeCloseTo(e.y(0, p), 8);
      expect(e.y(t, p)).toBeCloseTo(e.y(0, p), 8);
    }
  }
});
it('la perte mécanique correspond au travail du frottement', () => {
  const m = inclines.plan,
    p = { ...defaults(m), g: 10, mu: 0.2 };
  const energy = m.energies?.[2];
  if (!energy) throw new Error('Énergie absente');
  expect(energy.y(0, p) - energy.y(m.tmax(p), p)).toBeCloseTo(Math.sqrt(3) * 2.5);
});
it('le cours de forces et énergie est valide', () => {
  const lesson = parseLesson(readFileSync('lessons/forces-energie.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(4);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
