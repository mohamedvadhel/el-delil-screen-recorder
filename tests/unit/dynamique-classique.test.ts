import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS } from '../../src/core/anim';
import { atwood, dynamics as mechanics, slope, sphereState, twoMasses, work } from '../../src/core/dynamics';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

it('donne l’accélération et les tensions de la machine d’Atwood', () => {
  const p = { m1: 1, m2: 1.5, M: 0, g: 10 };
  const z = atwood(0.5, p);
  expect(z.a).toBeCloseTo(2, 10);
  expect(z.T1).toBeCloseTo(12, 10);
  expect(z.T2).toBeCloseTo(12, 10);
  expect(z.x).toBeCloseTo(0.25, 10);
  // Une poulie de 1 kg (J = MR²/2) ajoute 0,5 kg à la masse entraînée et sépare les tensions.
  const heavy = atwood(0, { ...p, M: 1 });
  expect(heavy.a).toBeCloseTo(5 / 3, 10);
  expect(heavy.T2 - heavy.T1).toBeCloseTo(0.5 * heavy.a, 10);
  expect(atwood(0, { ...p, m2: 1 }).a).toBe(0);
  // La course s’arrête à 1,6 m.
  expect(atwood(9, p).x).toBeCloseTo(1.6, 10);
});

it('fait glisser le solide quand tan α dépasse μs', () => {
  const p = { m: 2, mus: 0.5, muk: 0.3, g: 10 };
  const limit = (Math.atan(0.5) * 180) / Math.PI;
  expect(mechanics.glissement.checkpoint?.(p).t).toBeCloseTo(limit, 10);
  const before = slope(limit - 0.1, p),
    after = slope(limit + 0.1, p);
  expect(before.sliding).toBe(false);
  expect(before.friction).toBeLessThanOrEqual(before.max);
  expect(before.a).toBe(0);
  expect(after.sliding).toBe(true);
  expect(after.friction).toBeCloseTo(0.3 * after.normal, 10);
  const r = (30 * Math.PI) / 180;
  expect(slope(30, p).a).toBeCloseTo(10 * (Math.sin(r) - 0.3 * Math.cos(r)), 10);
  // μk ne peut pas dépasser μs.
  expect(slope(40, { ...p, muk: 0.9 }).friction).toBeCloseTo(0.5 * slope(40, p).normal, 10);
});

it('détache le solide de la demi-sphère quand cos θ = (2/3) cos θ0', () => {
  for (const theta0 of [1, 5, 20]) {
    const p = { R: 1.5, theta0, m: 0.5, g: 9.8 };
    const t = mechanics.demisphere.checkpoint?.(p).t ?? NaN;
    const z = sphereState(t - 1e-6, p);
    expect(Math.cos(z.theta)).toBeCloseTo((2 / 3) * Math.cos((theta0 * Math.PI) / 180), 4);
    expect(z.normal).toBeLessThan(1e-3);
    // Conservation de l’énergie pendant le contact et après.
    for (const s of [0.3 * t, 0.8 * t, t + 0.1]) {
      const q = sphereState(s, p);
      const energy = 0.5 * Math.hypot(...q.vel) ** 2 + 9.8 * q.pos[1];
      expect(energy).toBeCloseTo(9.8 * 1.5 * Math.cos((theta0 * Math.PI) / 180), 3);
    }
    // N = mg(3 cos θ − 2 cos θ0) pendant le contact.
    const q = sphereState(0.5 * t, p);
    expect(q.normal).toBeCloseTo(0.5 * 9.8 * (3 * Math.cos(q.theta) - 2 * Math.cos((theta0 * Math.PI) / 180)), 6);
    expect(sphereState(mechanics.demisphere.tmax(p), p).pos[1]).toBeCloseTo(0, 6);
  }
});

it('garde immobile le centre d’inertie de deux masses reliées par un ressort', () => {
  const p = { m1: 1, m2: 3, k: 12, c: 0.8 };
  const omega = Math.sqrt((12 * 4) / 3);
  for (const t of [0, 0.3, 1.1, 2.5]) {
    const z = twoMasses(t, p);
    expect(z.x1 + 3 * z.x2).toBeCloseTo(0, 10);
    expect(z.v1 + 3 * z.v2).toBeCloseTo(0, 10);
    expect(z.stretch).toBeCloseTo(-0.8 * Math.cos(omega * t), 10);
    const energy = 0.5 * z.v1 ** 2 + 1.5 * z.v2 ** 2 + 6 * z.stretch ** 2;
    expect(energy).toBeCloseTo(6 * 0.64, 10);
  }
});

it('vérifie le théorème de l’énergie cinétique', () => {
  const p = { F: 10, beta: 30, m: 2, mu: 0.2, g: 10 };
  const r = (30 * Math.PI) / 180;
  const z = work(1, p);
  expect(z.normal).toBeCloseTo(20 - 10 * Math.sin(r), 10);
  for (const t of [0.4, 1, work(0, p).end]) {
    const q = work(t, p);
    expect(q.Ec).toBeCloseTo(q.WF + q.Wf, 10);
  }
  expect(work(9, p).d).toBeCloseTo(5, 10);
  // Force trop faible : le solide reste immobile et aucun travail n’est fourni.
  const still = work(2, { ...p, F: 2 });
  expect([still.d, still.WF, still.Ec]).toEqual([0, 0, 0]);
});

it('range les cinq modèles en physique, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/mecanique-classique.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of Object.keys(mechanics)) {
    const m = MODELS[id];
    if (!m) throw Error(id);
    expect(search(id, 'Physique').some((s) => s.model === m)).toBe(true);
    for (const spec of m.params)
      for (const v of [spec.min, spec.max]) {
        const params = { ...defaults(m), [spec.id]: v };
        expect(decodeSimulation(encodeSimulation({ model: m, params, courbe: true })).params).toEqual(params);
        for (const t of [0, m.tmax(params), m.checkpoint?.(params).t ?? 0]) {
          expect(m.scene(t, params).length).toBeGreaterThan(0);
          expect(m.readout(t, params).every((r) => Number.isFinite(r[1]))).toBe(true);
          expect(Number.isFinite(m.curve.y(t, params))).toBe(true);
        }
      }
  }
});
