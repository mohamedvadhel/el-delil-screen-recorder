import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS } from '../../src/core/anim';
import { acids, balance, biology, cell, compensation, light, weak } from '../../src/core/biochem';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

it('fait tendre la cellule vers l’équilibre osmotique', () => {
  const p = { Ce: 600, Ci: 300, eps: 5 };
  const RT = 8.314462618 * 298.15 * 1e-6; // MPa·L/mmol
  // Dans l’eau pure, la turgescence équilibre la pression osmotique de la vacuole.
  const water = cell(0, p);
  expect(water.v).toBeGreaterThan(1);
  expect(water.P).toBeCloseTo(water.pi, 9);
  expect(water.pi).toBeCloseTo((300 * RT) / water.v, 4);
  // Solution hypertonique : plasmolyse, V/V0 = Ci / Ce (loi de Boyle-van ’t Hoff).
  expect(balance(600, p)).toBeCloseTo(0.5, 9);
  expect(cell(15, p).v).toBeCloseTo(0.5, 4);
  expect(cell(15, p).P).toBe(0);
  // Le volume décroît sans dépasser l’équilibre.
  let last = Infinity;
  for (let t = 0; t <= 15; t += 0.5) {
    const v = cell(t, p).v;
    expect(v).toBeLessThanOrEqual(last + 1e-12);
    expect(v).toBeGreaterThanOrEqual(0.5 - 1e-9);
    last = v;
  }
  // Solution isotonique à la vacuole : plasmolyse naissante, V = V0 et aucune turgescence.
  expect(balance(300, p)).toBeCloseTo(1, 9);
  // Hypotonique : la cellule reste turgescente.
  expect(cell(15, { ...p, Ce: 100 }).P).toBeGreaterThan(0);
  const start = MODELS.osmose?.checkpoint?.(p).t ?? 0;
  expect(cell(start, p).v).toBeCloseTo(1, 6);
});

it('donne la production nette de dioxygène selon l’éclairement', () => {
  const p = { Pmax: 20, phi: 0.05, Rd: 1 };
  expect(light(0, p).net).toBeCloseTo(-1, 12);
  // Pente initiale égale au rendement quantique, plafond égal à Pmax.
  expect(light(1e-3, p).gross / 1e-3).toBeCloseTo(0.05, 4);
  expect(light(1e7, p).gross).toBeCloseTo(20, 2);
  // La production brute vérifie θ P² − (φ I + Pmax) P + φ I Pmax = 0.
  const I = 400,
    P = light(I, p).gross;
  expect(0.7 * P * P - (0.05 * I + 20) * P + 0.05 * I * 20).toBeCloseTo(0, 9);
  expect(light(compensation(p), p).net).toBeCloseTo(0, 9);
  for (let i = 0; i < 2000; i += 100) expect(light(i + 100, p).net).toBeGreaterThan(light(i, p).net);
});

it('calcule le pH exact du dosage d’un acide faible', () => {
  const p = { Va: 20, Ca: 0.1, Cb: 0.1, pKa: 4.8 };
  // Acide seul : h² / (C − h) = Ka.
  const h0 = 10 ** -weak(0, p).pH;
  expect((h0 * h0) / (0.1 - h0)).toBeCloseTo(10 ** -4.8, 9);
  // Demi-équivalence : pH très proche de pKa.
  expect(weak(10, p).pH).toBeCloseTo(4.8, 2);
  // Équivalence : solution de base faible A− à 0,05 mol/L, pH ≈ 7 + (pKa + log C) / 2.
  expect(weak(20, p).pH).toBeCloseTo(7 + (4.8 + Math.log10(0.05)) / 2, 2);
  expect(weak(20, p).pH).toBeGreaterThan(8);
  // Après l’équivalence, l’excès de soude impose le pH.
  expect(weak(30, p).pH).toBeCloseTo(14 + Math.log10((0.1 * 10) / 50), 3);
  // Électroneutralité vérifiée à chaque volume.
  for (const V of [3, 12, 19.5, 25]) {
    const s = weak(V, p);
    const h = 10 ** -s.pH;
    const Na = (0.1 * V) / (20 + V);
    expect(h + Na - s.base - 1e-14 / h).toBeCloseTo(0, 9);
    expect(s.acid + s.base).toBeCloseTo((0.1 * 20) / (20 + V), 12);
  }
  // Le saut de pH est le plus raide à l’équivalence.
  const slope = (V: number) => (weak(V + 0.01, p).pH - weak(V - 0.01, p).pH) / 0.02;
  expect(slope(20)).toBeGreaterThan(slope(18));
  expect(slope(20)).toBeGreaterThan(slope(22));
});

it('range les modèles en SVT et en chimie, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/svt-chimie.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(3);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const [group, subject] of [
    [biology, 'SVT'],
    [acids, 'Chimie']
  ] as const)
    for (const id of Object.keys(group)) {
      const m = MODELS[id];
      if (!m) throw Error(id);
      expect(search(id, subject).some((s) => s.model === m)).toBe(true);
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
