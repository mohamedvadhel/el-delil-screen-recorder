import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { maths as m, term, mass, polynomial, calculusFrame } from '../../src/core/maths';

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

it('multiplie les modules et additionne les arguments', () => {
  const values = m.complexe.readout(90, { x: 2, y: 1, r: 1.5 });
  expect(values[1]?.[1]).toBeCloseTo(-1.5);
  expect(values[2]?.[1]).toBeCloseTo(3);
  expect(values[4]?.[1]).toBeCloseTo(1.5 * Math.sqrt(5));
  expect(m.complexe.curve.range({ x: 0, y: 0 })).toEqual([-0.12, 0.12]);
  expect(m.complexe.scene(0, { x: 0, y: 0 }).some((i) => i.t === 'vec')).toBe(false);
});
it('sépare les branches et rapproche les deux abscisses du pôle', () => {
  for (const s of [0, 0.5, 1]) {
    const p = { a: -2, b: 2 };
    const branches = m.asymptotes.scene(s, p).filter((i) => i.t === 'path' && i.color !== 1);
    expect(branches).toHaveLength(2);
    for (const [i, item] of branches.entries()) {
      if (item.t !== 'path') throw Error('Branche absente');
      for (const [x, y] of item.pts) {
        expect(Math.sign(x - p.a)).toBe(i ? 1 : -1);
        expect((x - p.a) * (y - p.b)).toBeCloseTo(1);
      }
    }
    const d = 4 ** (1 - 2 * s);
    expect(m.asymptotes.readout(s, p).map((a) => a[1])).toEqual([-2, 2, d, 2 - 1 / d, 2 + 1 / d]);
  }
});
it('conserve la somme des distances focales jusque dans le cas circulaire', () => {
  for (const b of [1, 3, 4.9, 5])
    for (let t = 0; t <= 360; t += 5) {
      const values = m.ellipse.readout(t, { b });
      expect(values[3]?.[1]).toBeCloseTo(10);
      if (b === 5) expect(values[1]?.[1]).toBeCloseTo(5);
    }
});
it('ne compte aucune aire avant la borne et normalise la densité', () => {
  expect(m.uniforme.curve.y(1, { a: 3 })).toBe(0);
  expect(m.uniforme.curve.y(7, { a: 2 })).toBe(50);
  expect(m.uniforme.curve.y(10, { a: 0 })).toBe(100);
});
it('compte seulement les essais révélés et rejoue les mêmes tirages', () => {
  for (const p of [0, 0.5, 1])
    for (const n of [1, 50, 100]) {
      const drawn = m.echantillon.scene(n, { p }).filter((i) => i.t === 'circle' && i.style === 'fill');
      expect(drawn).toHaveLength(n);
      const hits = drawn.filter((i) => i.t !== 'pause' && i.color === 3).length;
      expect(m.echantillon.curve.y(n, { p })).toBeCloseTo((100 * hits) / n);
      if (p !== 0.5) expect(hits).toBe(n * p);
    }
  expect(m.echantillon.curve.y(50, {})).toBe(58);
  expect(m.echantillon.curve.y(50, { serie: 2 })).not.toBe(58);
});
it('valide les cinq étapes et refuse un numéro de série fractionnaire', () => {
  const source = readFileSync('lessons/maths-7e.tableau.md', 'utf8');
  const lesson = parseLesson(source);
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  expect(sciDiagnostics(parseLesson(source.replace('serie=1', 'serie=1.5')))).not.toHaveLength(0);
});
it('trace la courbe dans un repère orthonormé quand elle tient dans la hauteur', () => {
  expect(calculusFrame({}).orthonormal).toBe(true);
  // f(x) = x² − 1 : en x = 1, la pente 2 doit se lire telle quelle sur le dessin.
  const tangent = m.tangente.scene(1, {}).find((s) => s.t === 'path' && s.color === 3);
  if (tangent?.t !== 'path') throw Error('Tangente absente');
  const [[x0, y0], [x1, y1]] = tangent.pts as [[number, number], [number, number]];
  expect((y1 - y0) / (x1 - x0)).toBeCloseTo(2, 10);
});
it('gradue l’axe des ordonnées quand le repère ne peut pas rester orthonormé', () => {
  const p = { a: 2, b: 2, c: 3, d: 4 };
  const frame = calculusFrame(p);
  expect(frame.orthonormal).toBe(false);
  const ticks = frame.items.filter((s) => s.t === 'label' && /^-?\d/.test(s.text) && s.p[0] === -0.55);
  expect(ticks.length).toBeGreaterThan(2);
  for (const t of ticks)
    if (t.t === 'label') expect(t.p[1]).toBeCloseTo(Number(t.text.replace('{,}', '.')) * frame.k, 10);
});
it('étend les axes pour contenir la figure et toutes ses images', () => {
  for (const [model, times] of [
    [m.homothetie, [-2, -1, 0.5, 2]],
    [m.translation, [0, 0.5, 1]],
    [m.rotation, [0, 90, 225]]
  ] as const)
    for (const t of times) {
      const p = { x: 3, y: -3, dx: 4, dy: 4 };
      const items = model.scene(t, p);
      const axis = items[0];
      if (axis?.t !== 'path') throw Error('Axe absent');
      const half = Math.max(...axis.pts.map((q) => q[0]));
      for (const s of items)
        if (s.t === 'path' && s.color === 2)
          for (const q of s.pts) expect(Math.max(...q.map(Math.abs))).toBeLessThanOrEqual(half);
    }
});
