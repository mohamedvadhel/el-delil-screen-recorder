import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { defaults } from '../../src/core/anim';
import { chemistry, probability, potential, ph } from '../../src/core/chemistry';
import { sciDiagnostics } from '../../src/core/sci';

it('la probabilité cumulée de l’hydrogène croît et vaut 1 − 5/e² au rayon de Bohr', () => {
  expect(probability(0)).toBe(0);
  expect(probability(52.92)).toBeCloseTo(100 * (1 - 5 / Math.E ** 2), 8);
  for (let r = 1; r <= 300; r++) expect(probability(r)).toBeGreaterThan(probability(r - 1));
  expect(probability(300)).toBeLessThan(100);
});

it('le repère de liaison atteint le minimum de Morse pour toutes les distances initiales', () => {
  const m = chemistry.liaison;
  for (const r0 of [100, 200, 250]) {
    const t = m.checkpoint?.({ r0 }).t ?? NaN;
    expect(m.readout(t, { r0 })[1]?.[1]).toBeCloseTo(74.14);
    expect(m.curve.y(t, { r0 })).toBeCloseTo(-458);
  }
  expect(potential(45)).toBeGreaterThan(potential(74.14));
  expect(potential(200)).toBeGreaterThan(potential(74.14));
});

it('A → B conserve la somme des concentrations et divise la vitesse par deux à la demi-réaction', () => {
  const m = chemistry.cinetique;
  for (const k of [0.1, 0.3, 1]) {
    const p = { k, c0: 80 };
    const t = m.checkpoint?.(p).t ?? NaN;
    const values = m.readout(t, p).map((row) => row[1]);
    expect(values[1]).toBeCloseTo(40);
    expect(values[2]).toBeCloseTo(40);
    expect(values[3]).toBeCloseTo(k * 40);
    expect(m.curve.y(t * 2, p)).toBeCloseTo(20);
  }
});

it('doubler le volume conserve la quantité et divise la concentration par deux', () => {
  const m = chemistry.dilution,
    p = defaults(m);
  expect(m.curve.y(20, p)).toBe(25);
  expect(m.readout(20, p)[2]?.[1]).toBeCloseTo(-Math.log10(0.025));
  for (const v of [0, 20, 80]) expect(m.readout(v, p).at(-1)?.[1]).toBe(1);
});

it('HCl et NaOH à 25 °C donnent une courbe continue, croissante et centrée sur le volume stœchiométrique', () => {
  const m = chemistry.dosage;
  expect(ph(0)).toBe(7);
  expect(ph(-0.01)).toBeCloseTo(12, 7);
  for (const p of [
    { va: 20, ca: 50, cb: 100 },
    { va: 30, ca: 100, cb: 25 },
    { va: 17, ca: 35, cb: 65 }
  ]) {
    const ve = (p.va * p.ca) / p.cb;
    expect(m.checkpoint?.(p).t ?? NaN).toBeCloseTo(ve);
    expect(m.curve.y(ve, p)).toBeCloseTo(7, 7);
    expect(m.curve.y(ve - 0.01, p)).toBeLessThan(7);
    expect(m.curve.y(ve + 0.01, p)).toBeGreaterThan(7);
    expect(m.curve.y(2 * ve, p)).toBeCloseTo(14 + Math.log10((p.va * p.ca) / (p.va + 2 * ve) / 1000), 6);
  }
});

it('les poignées restituent les valeurs initiales et les courbes restent bornées', () => {
  for (const m of Object.values(chemistry)) {
    for (const key of ['min', 'max', 'def'] as const) {
      const p = Object.fromEntries(m.params.map((s) => [s.id, s[key]]));
      for (const h of m.handles ?? []) expect(h.value(h.point(p), p)).toBeCloseTo(p[h.id] ?? NaN);
      const [lo, hi] = m.curve.range(p);
      for (let i = 0; i <= 50; i++) {
        const t = (m.tmax(p) * i) / 50;
        expect(m.curve.y(t, p)).toBeGreaterThanOrEqual(lo);
        expect(m.curve.y(t, p)).toBeLessThanOrEqual(hi);
        expect(m.readout(t, p).every(([, n]) => Number.isFinite(n))).toBe(true);
      }
    }
  }
});
it('les cinq étapes du cours de chimie sont valides', () => {
  const lesson = parseLesson(readFileSync('lessons/chimie.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
