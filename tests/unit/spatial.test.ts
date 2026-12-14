import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { customAnimation } from '../../src/core/custom';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { projectPoint, intersection, angle, section } from '../../src/core/spatial';
import type { XYZ } from '../../src/core/space';

const o: XYZ = [0, 0, 0],
  x: XYZ = [1, 0, 0],
  y: XYZ = [0, 1, 0],
  z: XYZ = [0, 0, 1];
const lesson = readFileSync('lessons/calculs-3d.tableau.md', 'utf8');
const blocks = lesson
  .split('@animation')
  .slice(1)
  .map((s) => s.split('@fin')[0] ?? '');
it('relit les cinq exercices et conserve les mesures après export et rotation', () => {
  const parsed = parseLesson(lesson);
  expect([...parsed.diagnostics, ...sciDiagnostics(parsed)]).toEqual([]);
  expect(blocks).toHaveLength(5);
  for (const [i, expected] of [Math.sqrt(52) / 3, 90, 4 * Math.PI, 3 * Math.sqrt(3), 1.5].entries()) {
    const a = customAnimation(blocks[i] ?? '');
    const copy = decodeSimulation(encodeSimulation(a));
    const p = { ...copy.params, azimut: -123, elevation: 80 };
    const t = copy.model.checkpoint?.(p).t ?? NaN;
    expect(copy.model.curve.y(t, p)).toBeCloseTo(expected, 9);
    expect(copy.model.scene(t, p)).toEqual(a.model.scene(t, p));
  }
});
it('projette sur la droite entière et sur un plan oblique', () => {
  expect(projectPoint([4, 2, 1], o, x)).toEqual([4, 0, 0]);
  for (const v of projectPoint(o, x, y, z)) expect(v).toBeCloseTo(1 / 3);
  expect(intersection(o, [1, 1, 1], x, y, z)[0]).toBeCloseTo(1 / 3);
  expect(intersection(o, x, [4, -1, 0], [4, 1, 0])).toEqual([4, 0, 0]);
});
it('distingue les droites gauches et les cas sans point unique', () => {
  expect(() => intersection(o, x, y, [1, 1, 0])).toThrow(/parallèles/);
  expect(() => intersection(o, x, z, [0, 1, 1])).toThrow(/coplanaires/);
  expect(() => intersection(o, x, o, x, y)).toThrow(/incluse/);
  expect(() => projectPoint(o, o, x, [2, 0, 0])).toThrow(/alignés/);
  expect(() => angle(o, o, y)).toThrow();
});
it('mesure les angles en degrés au deuxième point', () => {
  expect(angle(x, o, x)).toBe(0);
  expect(angle(x, o, [-1, 0, 0])).toBe(180);
  expect(angle(x, o, [-1, 1, 0])).toBeCloseTo(135);
});
it('distingue un cercle, un point tangent et une section vide', () => {
  const cut = (r: number) => section(x, y, z, [o], r);
  expect(cut(1).area).toBeCloseTo((2 * Math.PI) / 3);
  expect(cut(Math.sqrt(1 / 3)).points).toHaveLength(1);
  expect(cut(0.5).points).toHaveLength(0);
});
it('traite une face, une arête, un sommet et un plan extérieur au cube', () => {
  const cube: XYZ[] = [o, [1, 1, 1]];
  expect(section(o, x, y, cube).area).toBeCloseTo(1);
  expect(section(o, z, [1, -1, 0], cube).points).toHaveLength(2);
  expect(section(o, [1, -1, 0], [1, 0, -1], cube).points).toHaveLength(1);
  expect(section([0, 0, 2], [1, 0, 2], [0, 1, 2], cube).points).toHaveLength(0);
  expect(section(x, y, z, cube).area).toBeCloseTo(Math.sqrt(3) / 2);
  expect(section(x, y, z, [o, x, y, z]).area).toBeCloseTo(Math.sqrt(3) / 2);
});
it('recalcule une projection dépendante et sa distance au déplacement du point', () => {
  const src = `modele: libre
espace: 5
duree: 2
point: A ; 0 ; 0 ; 0
point: B ; 1 ; 0 ; 0
point: M ; t ; 3 ; 4
projection: H ; M ; A ; B
distance: d ; M ; A ; B
mesure: total ; d+xh`;
  const { model } = customAnimation(src);
  expect(model.curve.y(1, {})).toBe(6);
  expect(model.curve.y(2, {})).toBe(7);
  expect(() => customAnimation(src.replace('point: B ; 1', 'point: B ; 1-t'))).toThrow(/Ligne 7.*t = 1/);
});
it('refuse les objets absents, ambigus et les constructions impossibles', () => {
  const sphere = blocks[2] ?? '';
  expect(() => customAnimation(sphere.replace('sphere: O ; r', ''))).toThrow(/solide/);
  expect(() => customAnimation(sphere.replace('sphere: O ; r', 'sphere: O ; r\nsphere: O ; 1'))).toThrow(/Plusieurs/);
  expect(() => customAnimation(sphere.replace('masquer: A', 'masquer: V'))).toThrow(/inconnu/);
  expect(() => customAnimation((blocks[0] ?? '').replace('intersection: I', 'intersection: P'))).toThrow(/distincte/);
});
