import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { maths as m, term, mass, polynomial } from '../../src/core/maths';

it('calcule pente et intégrale orientée indépendamment du tracé', () => {
  expect(polynomial(2, { a: 1, b: 0, c: -1, d: 0 })).toEqual({ y: 6, slope: 11, primitive: 2 });
  expect(m.tangente.curve.y(-2, {})).toBe(-4);
  expect(m.integrale.curve.y(1, {})).toBeCloseTo(-2 / 3);
  expect(m.integrale.curve.y(0, { base: 1 })).toBeCloseTo(2 / 3);
  expect(m.integrale.curve.y(2, { base: 2 })).toBe(0);
  expect(m.integrale.scene(2, {}).flatMap((i) => (i.t === 'path' && i.tint ? [i.color] : []))).toEqual([3, 2]);
});
it('inverse les signes des aires quand les bornes sont inversées', () => {
  const colors = (base: number, x: number) =>
    m.integrale.scene(x, { base }).flatMap((i) => (i.t === 'path' && i.tint ? [i.color] : []));
  expect(colors(2, 1)).toEqual([3]);
  expect(colors(1, 0)).toEqual([2]);
  expect(colors(1, 1)).toEqual([]);
});
it('alterne autour du point fixe par rang entier', () => {
  const p = { a: -0.5, b: 2 };
  expect([0, 1, 2, 3].map((n) => term(n, p))).toEqual([0, 2, 1, 1.5]);
  expect(term(10, p)).toBeCloseTo(4 / 3);
});
it.each([0, 0.25, 0.5, 1])('normalise la loi binomiale pour p=%s', (p) => {
  let sum = 0;
  for (let k = 0; k <= 10; k++) {
    sum += mass(k, p);
    expect(m.binomiale.curve.y(k, { p })).toBeCloseTo(100 * sum);
  }
  expect(sum).toBeCloseTo(1);
  expect(mass(5, 0.5)).toBe(252 / 1024);
});
it('transforme le sommet et conserve le rayon en rotation', () => {
  const r = m.rotation.readout(90, {});
  expect(r[1]?.[1]).toBeCloseTo(-1);
  expect(r[2]?.[1]).toBeCloseTo(2);
  expect(r[3]?.[1]).toBeCloseTo(Math.sqrt(5));
  expect(m.homothetie.curve.y(-1, {})).toBe(-1);
  expect(m.homothetie.readout(0, {})[3]?.[1]).toBe(0);
  expect(
    m.translation
      .readout(1, { dx: -3, dy: 2 })
      .slice(1, 3)
      .map((v) => v[1])
  ).toEqual([-1, 3]);
});
it('valide les sept étapes du cours de maths', () => {
  const lesson = parseLesson(readFileSync('lessons/mathematiques.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(7);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
