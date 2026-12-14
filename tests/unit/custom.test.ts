import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { customAnimation, customSource } from '../../src/core/custom';
import { parseAnimation } from '../../src/core/anim';
import { encodeSimulation, decodeSimulation } from '../../src/core/simulation-file';
import { stepSource } from '../../src/editor/simulations';

const example = `modèle: libre
titre: Bras tournant
durée: 4
param: r ; 1 ; 5 ; 0.5 ; 2 ; m
point: O ; 0 ; 0
liaison: A ; O ; r ; pi*t/2
relation: altitude ; ya
mesure: h ; altitude ; m
repère: 1`;

it('respecte le rayon et le repère temporel', () => {
  const { model, params } = customAnimation(example);
  expect(model.curve.y(1, params)).toBeCloseTo(2);
  expect(model.curve.y(3, params)).toBeCloseTo(-2);
  expect(model.checkpoint?.(params).t).toBe(1);
  for (const t of [0, 0.3, 1, 2.6, 4]) {
    const a = model.scene(t, params).find((i) => i.t === 'dot' && i.label === 'A');
    if (a?.t !== 'dot') throw Error('Point absent');
    expect(Math.hypot(...a.p)).toBeCloseTo(2);
  }
});
it('rejoue les réglages du JSON et réinsère une étape valide sans notes', () => {
  const a = customAnimation('@animation\n' + example + '\ncourbe: non\n% note privée\n@fin');
  a.params['r'] = 3.5;
  const json = encodeSimulation(a);
  expect(json).not.toContain('privée');
  const b = decodeSimulation(json);
  expect(b.params['r']).toBe(3.5);
  expect(b.courbe).toBe(false);
  expect(b.model.curve.y(1, b.params)).toBeCloseTo(3.5);
  expect(customSource(b)).toBe(customSource(a));
  const lesson = parseLesson(stepSource(b));
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  expect(lesson.steps).toHaveLength(1);
});
it.each([
  'relation: a ; futur',
  'relation: a ; 1/(t-2)',
  'relation: t ; 2',
  'point: A ; 0 ; 1',
  'param: r ; 1 ; 3 ; 1 ; 2',
  'vecteur: A ; Z',
  'cercle: O ; -1',
  'script: alert(1)',
  'relation: a ; window.location',
  'mesure: b ; xa',
  '::: etape X',
  'relation: a ; 10^10'
])('refuse %s dans le cours et à l’import', (line) => {
  const source = example + '\n' + line;
  expect(() => customAnimation(source)).toThrow();
  expect(() =>
    decodeSimulation(JSON.stringify({ format: 'el-delil.simulation', version: 2, model: 'libre', source }))
  ).toThrow();
});
it('indique la ligne fautive et bloque les réglages invalides', () => {
  const body = example.split('\n').map((text, i) => ({ text, line: 20 + i }));
  const errors: import('../../src/core').Diagnostic[] = [];
  expect(parseAnimation([...body, { text: 'relation: a ; inconnu', line: 50 }], 19, errors)).toBeNull();
  expect(errors[0]?.line).toBe(50);
  const a = customAnimation(example.replace('altitude ; ya', 'altitude ; 1/(r-3)'));
  expect(() => a.model.validate?.({ r: 3 })).toThrow();
});
it('valide les quatre activités et la poignée à deux coordonnées', () => {
  const src = readFileSync('lessons/libre.tableau.md', 'utf8');
  const lesson = parseLesson(src);
  expect(lesson.steps).toHaveLength(4);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  const { model, params } = customAnimation(src.slice(src.lastIndexOf('@animation'), src.lastIndexOf('@fin') + 4));
  const h = model.handles?.[0];
  expect(h?.point(params)).toEqual([4, 3]);
  expect(h?.second?.id).toBe('b');
  expect(model.curve.y(4, params)).toBe(3);
});

it('reconstruit la trace de la cycloïde après un retour et une modification du rayon', () => {
  const source = readFileSync('lessons/libre.tableau.md', 'utf8').split('::: etape 3')[1] ?? '';
  const { model, params } = customAnimation(source.slice(source.indexOf('@animation'), source.indexOf('@fin') + 4));
  const end = (t: number) => {
    const trace = model.scene(t, params)[0];
    if (trace?.t !== 'path') throw Error('Trajectoire absente');
    return trace.pts.at(-1);
  };
  expect(end(4)?.[0]).toBeCloseTo(2 * Math.PI);
  expect(end(2)?.[1]).toBeCloseTo(2);
  params['r'] = 2;
  expect(end(2)?.[1]).toBeCloseTo(4);
  const path = model.scene(4, params)[0];
  if (path?.t !== 'path') throw Error('Trajectoire absente');
  expect(path.pts[50]?.[1]).toBeCloseTo(4);
});
