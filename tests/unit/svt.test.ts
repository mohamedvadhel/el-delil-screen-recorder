import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { parseAnimation } from '../../src/core/anim';
import { svt, voltage, wall } from '../../src/core/svt';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

it('conserve la quantité totale d’ADN pendant les divisions', () => {
  for (const model of [svt.mitose, svt.meiose]) {
    for (const s of [0, 44, 45, 89, 90, 100]) {
      const cells = model.readout(s, {})[1]?.[1] ?? 0;
      expect(cells * model.curve.y(s, {})).toBe(4);
      expect(model.scene(s, {}).filter((i) => i.t === 'dot')).toHaveLength(4);
    }
  }
  expect(svt.mitose.curve.y(100, {})).toBe(2);
  expect(svt.meiose.curve.y(45, {})).toBe(2);
  expect(svt.meiose.curve.y(100, {})).toBe(1);
});
it('révèle les quatre cases équiprobables pour chaque couple de génotypes', () => {
  for (const p1 of [0, 1, 2])
    for (const p2 of [0, 1, 2]) {
      const p = { p1, p2 };
      for (let k = 0; k <= 4; k++) {
        const values = svt.croisement
          .readout(k, p)
          .slice(1)
          .map((v) => v[1]);
        expect(values.reduce((a, b) => a + b, 0)).toBe(25 * k);
        expect(values[2]).toBe(svt.croisement.curve.y(k, p));
      }
      expect(svt.croisement.curve.y(4, p)).toBe(25 * (2 - p1) * (2 - p2));
    }
});
it('rejette les nombres fractionnaires de copies dans un cours et un export', () => {
  expect(parseAnimation([{ text: 'modele: croisement | p1=0.5', line: 1 }], 1, [])).toBeNull();
  const json = encodeSimulation({ model: svt.croisement, params: { p1: 1.5, p2: 1 }, courbe: true });
  expect(() => decodeSimulation(json)).toThrow();
});
it('décale le potentiel sans en changer l’amplitude', () => {
  expect(voltage(0)).toBe(-70);
  expect(voltage(2)).toBe(-80);
  expect(voltage(4)).toBe(-70);
  for (const x of [10, 40, 80])
    for (const v of [10, 20, 40]) {
      const t = x / v + 0.8;
      expect(svt.axone.checkpoint?.({ x, v }).t).toBe(t);
      expect(svt.axone.curve.y(t, { x, v })).toBeCloseTo(30);
    }
});
it('relie les phases cardiaques au volume et au débit', () => {
  expect([0, 8, 40, 50, 100].map((s) => svt.coeur.curve.y(s, {}))).toEqual([120, 120, 50, 50, 120]);
  const values = svt.coeur.readout(100, {}).map((v) => v[1]);
  expect(values.slice(0, 4)).toEqual([0.8, 120, 70, 5.25]);
  expect(values[4]).toBeCloseTo(9, 3);
});
it('éjecte et remplit le ventricule comme un vrai cycle cardiaque', () => {
  const v = (s: number) => svt.coeur.curve.y(s, {});
  // Débit d’éjection maximal vers le premier tiers, puis remplissage surtout précoce.
  const flow = (s: number) => v(s) - v(s + 1);
  expect(flow(18)).toBeGreaterThan(flow(9));
  expect(flow(18)).toBeGreaterThan(flow(38));
  expect((v(68) - 50) / 70).toBeCloseTo(0.65, 5);
  expect((v(85) - 50) / 70).toBeCloseTo(0.75, 5);
  for (let s = 8; s < 40; s++) expect(v(s + 1)).toBeLessThanOrEqual(v(s));
  for (let s = 50; s < 100; s++) expect(v(s + 1)).toBeGreaterThanOrEqual(v(s));
});
it('garde le volume du muscle et épaissit la paroi pendant la systole', () => {
  const muscle = (mL: number) => {
    const { a, l, w } = wall(mL);
    return (a + w) ** 2 * (l + w) - a * a * l;
  };
  for (const mL of [30, 50, 80, 120, 150]) expect(muscle(mL)).toBeCloseTo(muscle(120), 6);
  expect(wall(50).w).toBeGreaterThan(1.3 * wall(120).w);
  expect(wall(50).a).toBeLessThan(wall(120).a);
});
it('valide le cours de SVT', () => {
  const lesson = parseLesson(readFileSync('lessons/svt.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
