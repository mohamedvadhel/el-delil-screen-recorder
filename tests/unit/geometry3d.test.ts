import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { parseAnimation } from '../../src/core/anim';
import { cubeCut, geometry3d as models } from '../../src/core/geometry3d';
import { search } from '../../src/editor/simulations';

it('retrouve les arêtes du cube et vérifie l’aire indépendamment par les sommets', () => {
  for (const [s, n] of [
    [0, 1],
    [0.25, 3],
    [1, 3],
    [1.2, 6],
    [1.5, 6],
    [1.99, 6],
    [2, 3],
    [2.4, 3],
    [3, 1]
  ] as const) {
    const pts = cubeCut(s);
    expect(pts).toHaveLength(n);
    let twiceArea = 0;
    for (const [i, p] of pts.entries()) {
      const [x, y, z] = p;
      expect(x + y + z).toBeCloseTo(s);
      expect(p.filter((v) => v === 0 || v === 1).length).toBeGreaterThanOrEqual(2);
      const [u, v] = pts[(i + 1) % pts.length] ?? p;
      twiceArea += x * v - y * u;
    }
    for (const a of [2, 4, 6])
      expect(models.cube.curve.y(s, { a })).toBeCloseTo((Math.abs(twiceArea) * Math.sqrt(3) * a * a) / 2);
  }
});
it('vérifie Pythagore du point de tangence au grand cercle', () => {
  for (const r of [1, 5, 8])
    for (const s of [-100, -60, 0, 60, 100]) {
      const radius = models.sphere.curve.y(s, { r });
      expect(radius ** 2 + ((r * s) / 100) ** 2).toBeCloseTo(r ** 2);
    }
});
it('distingue intersection, parallélisme strict et inclusion', () => {
  const m = models.droiteplan;
  for (const h of [-2, -0.1, 0, 1, 2])
    for (const k of [-2, -1, 0, 1, 2]) {
      const t = m.checkpoint?.({ h, k }).t ?? NaN;
      expect(Math.abs(t)).toBeLessThanOrEqual(3);
      expect(m.curve.y(t, { h, k })).toBeCloseTo(k === 0 ? Math.abs(h) : 0);
      if (k === 0) expect(m.curve.y(-3, { h, k })).toBe(Math.abs(h));
    }
  expect(parseAnimation([{ text: 'modele: droiteplan | k=0.1', line: 1 }], 1, [])).toBeNull();
});
it('le produit scalaire change de signe indépendamment de l’inclinaison', () => {
  for (const inclinaison of [0, 55, 90]) {
    const p = { u: 5, v: 2, inclinaison };
    for (const [angle, expected] of [
      [0, 10],
      [60, 5],
      [90, 0],
      [120, -5],
      [180, -10]
    ] as const) {
      expect(models.vecteurs.curve.y(angle, p)).toBeCloseTo(expected);
      const vectors = models.vecteurs
        .scene(angle, { ...p, azimut: 0, elevation: 90 - inclinaison })
        .filter((item) => item.t === 'vec');
      const [a, b] = vectors;
      if (!a || !b) throw Error('Vecteurs absents');
      expect((a.b[0] * b.b[0] + a.b[1] * b.b[1]) / (0.94 / 5) ** 2).toBeCloseTo(expected);
    }
  }
});
it('valide le cours et retrouve chaque construction dans les mathématiques', () => {
  const lesson = parseLesson(readFileSync('lessons/geometrie-3d.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(4);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of Object.keys(models))
    expect(search(id, 'Mathématiques').some((item) => item.model.id === id)).toBe(true);
});
