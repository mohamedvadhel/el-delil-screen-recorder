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

it('suit une variable mathématique au lieu du temps, avec sa notation', () => {
  const { model, params } = customAnimation(`modele: libre
variable: x ; -2 ; 2 ; Abscisse de M
point: M ; t ; t^2
trace: M
mesure: y ; t^2
notation: f(x)
repere: 1`);
  expect(model.axis).toEqual({ symbol: 'x', unit: '', label: 'Abscisse de M', min: -2 });
  expect(model.tmax(params)).toBe(2);
  expect(model.readout(-1, params)).toEqual([
    ['x', -1, ''],
    ['f(x)', 1, '']
  ]);
  expect(model.curve.label).toBe('f(x)');
  expect(model.still).toBeUndefined();
  expect(model.scene(-2, params).some((i) => i.t === 'path')).toBe(false);
  const path = model.scene(0, params).find((i) => i.t === 'path');
  if (path?.t !== 'path') throw Error('Trace absente');
  expect(path.pts[0]?.[0]).toBeCloseTo(-2);
});

it('affiche l’unité d’une variable angulaire et la notation d’un curseur', () => {
  const { model, params } = customAnimation(`modele: libre
variable: \\theta ; 0 ; 360 ; Angle ; °
param: rho ; 1 ; 2 ; 0.5 ; 1
notation: rho ; \\rho
point: O ; 0 ; 0
liaison: M ; O ; rho ; pi*t/180
mesure: y ; ym
notation: y_M`);
  expect(model.axis).toEqual({ symbol: '\\theta', unit: '°', label: 'Angle' });
  expect(model.readout(90, params)[0]).toEqual(['\\theta', 90, '°']);
  expect(model.params[0]?.label).toBe('\\rho');
  expect(model.readout(90, params)[1]?.[1]).toBeCloseTo(1);
});

it('n’affiche pas le temps pour une figure qui n’en dépend pas', () => {
  const { model, params } = customAnimation(`modele: libre
duree: 1
param: a ; 0 ; 3 ; 1 ; 2
point: A ; a ; 0
mesure: oa ; xa
notation: OA`);
  expect(model.readout(0, params)).toEqual([['OA', 2, '']]);
  expect(model.still).toBe(true);
});

it('accepte une variable entière pour les suites', () => {
  const { model, params } = customAnimation(`modele: libre
variable: n ; 0 ; 8 ; Rang ; discret
point: P ; t ; 3-2/(t+1)
mesure: u ; 3-2/(t+1)
notation: u_n`);
  expect(model.axis).toEqual({ symbol: 'n', unit: '', label: 'Rang', discrete: true });
  expect(model.readout(3, params)[1]).toEqual(['u_n', 2.5, '']);
});

it.each([
  ['duree: 2\nvariable: x ; 0 ; 1 ; Abscisse', 'pas les deux'],
  ['variable: x ; 1 ; 1 ; Abscisse', 'Intervalle'],
  ['variable: n ; 0 ; 2.5 ; Rang ; discret', 'Intervalle'],
  ['variable: n ; 0 ; 300 ; Rang ; discret', 'Intervalle'],
  ['variable: x ; 0 ; 1 ; Abscisse ; 2x', 'Unité'],
  ['variable: $x$ ; 0 ; 1 ; Abscisse', 'Notation'],
  ['duree: 1\nnotation: $x$', 'Notation']
])('refuse %s', (lines, message) => {
  const diag: { message: string }[] = [];
  const a = parseAnimation(
    `modele: libre\n${lines}\npoint: A ; t ; 0\nmesure: m ; t`.split('\n').map((text, i) => ({ text, line: i + 1 })),
    1,
    diag as never
  );
  expect(a).toBeNull();
  expect(diag[0]?.message).toContain(message);
});
