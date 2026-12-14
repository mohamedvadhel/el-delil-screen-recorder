import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { projection, hydrogens, orbit, space } from '../../src/core/space';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

it('conserve les distances en incluant la profondeur de caméra', () => {
  for (const azimut of [-180, 0, 32, 180])
    for (const elevation of [-90, 0, 23, 90]) {
      const rotate = projection({ azimut, elevation });
      expect(Math.hypot(...rotate([2, -3, 6]))).toBeCloseTo(7);
    }
  expect(projection({ azimut: 0, elevation: 0 })([1, 2, 3])).toEqual([1, 3, -2]);
});
it('la section parallèle suit le carré du rapport des longueurs', () => {
  const p = { a: 6, h: 4, azimut: -12, elevation: 45, zoom: 120 };
  expect([0, 50, 100].map((s) => space.pyramide.curve.y(s, p))).toEqual([36, 9, 0]);
  expect(space.pyramide.readout(50, p).map((v) => v[1])).toEqual([50, 2, 9]);
  const json = encodeSimulation({ model: space.pyramide, params: p, courbe: true });
  expect(decodeSimulation(json).params).toEqual(p);
});
it('conserve les angles du tétraèdre et suit H₁ dans le repère fixe', () => {
  for (const t of [0, 42, 120, 240, 360]) {
    const atoms = hydrogens(t);
    expect(atoms).toHaveLength(4);
    expect(space.methane.curve.y(t, {})).toBeCloseTo(109 * (atoms[1]?.[0] ?? NaN));
    for (const [i, [x, y, z]] of atoms.entries()) {
      expect(Math.hypot(x, y, z)).toBeCloseTo(1);
      for (const [u, v, w] of atoms.slice(i + 1)) expect(x * u + y * v + z * w).toBeCloseTo(-1 / 3);
    }
  }
});
it('un tour ramène aux mêmes coordonnées transversales avec un pas signé', () => {
  for (const b of [1, 2, 5])
    for (const w of [-1, 0, 0.6, 1]) {
      const p = { b, w, v: 4 };
      const { period, radius } = orbit(0, p);
      expect(radius * b).toBeCloseTo(4 / 0.175882);
      const end = orbit(period, p);
      expect(end.x).toBeCloseTo(radius);
      expect(end.y).toBeCloseTo(0);
      expect(end.z).toBeCloseTo(w * period);
      expect(end.pitch).toBeCloseTo(end.z);
      expect(orbit(period / 4, p).y).toBeCloseTo(radius);
    }
});
it('valide les trois étapes du cours 3D', () => {
  const lesson = parseLesson(readFileSync('lessons/espace.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(3);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
