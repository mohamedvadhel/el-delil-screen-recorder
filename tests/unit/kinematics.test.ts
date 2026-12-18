import { readFileSync } from 'node:fs';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { expect, it } from 'vitest';
import { defaults, MODELS, parseAnimation } from '../../src/core/anim';
import { kinematics as k } from '../../src/core/kinematics';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

it('MRU signé et demi-tour du MRUV inclus dans les bornes', () => {
  expect(k.mru.curve.y(3, { v0: -2, x0: 5 })).toBe(-1);
  const p = { v0: 4, a: -2, duree: 4 };
  expect(k.mruv.curve.y(2, p)).toBe(4);
  expect(k.mruv.curve.range(p)[1]).toBeGreaterThan(4);
  expect(k.mruv.curve.y(4, p)).toBe(0);
});
it('MCU : un quart de tour puis un tour entier', () => {
  const p = { periode: 4, r: 3 };
  expect(k.mcu.curve.y(1, p)).toBeCloseTo(3);
  expect(k.mcu.curve.y(4, p)).toBeCloseTo(0);
});
it('chute libre et sommet depuis une hauteur non nulle', () => {
  const p = { h: 20, g: 10 };
  expect(k.chutelibre.tmax(p)).toBe(2);
  const q = { ...p, v0: 10, angle: 30 };
  const t = k.parabole.checkpoint?.(q)?.t ?? NaN;
  expect(t).toBeCloseTo(0.5);
  expect(k.parabole.curve.y(t, q)).toBeCloseTo(21.25);
  expect(k.parabole.readout(t, q)[2]?.[1]).toBeCloseTo(0);
  expect(k.parabole.curve.y(k.parabole.tmax(q), q)).toBeCloseTo(0);
});
it('export et relecture de chaque modèle sans données privées', () => {
  for (const model of Object.values(MODELS)) {
    const params = defaults(model);
    const file = encodeSimulation({ model, params: { ...params, note: 123 }, courbe: false });
    expect(file).not.toContain('note');
    expect(decodeSimulation(file)).toEqual({ model, params, courbe: false });
  }
});
it('refuse les paramètres hors limites, modèles inconnus et versions incompatibles', () => {
  const a = parseAnimation([{ text: 'modele: parabole | g=10', line: 2 }], 1, []);
  if (!a) throw new Error('parabole');
  const file = encodeSimulation(a);
  for (const invalid of [
    file.replace('"g": 10', '"g": 0'),
    file.replace('parabole', 'constructor'),
    file.replace('"version": 1', '"version": 2')
  ])
    expect(() => decodeSimulation(invalid)).toThrow();
});

it('le cours de démonstration contient cinq étapes valides', () => {
  const lesson = parseLesson(readFileSync('lessons/cinematique.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});

it.each([
  [k.mru, 'x0', -4, 0],
  [k.mruv, 'x0', 3, 0],
  [k.mcu, 'r', 2.5, 0],
  [k.chutelibre, 'h', 0, 12],
  [k.parabole, 'h', 0, 4.5]
] as const)('la poignée de $0.id suit la position initiale', (model, id, x, y) => {
  const h = model.handles?.[0];
  const p = { ...defaults(model), [id]: x || y };
  expect(h?.id).toBe(id);
  expect(h?.point(p)).toEqual([x, y]);
  expect(h?.value([x, y], p)).toBe(p[id]);
});

it('oriente la vitesse initiale depuis la balle et projette le sommet', () => {
  const p = { h: 3, v0: 10, g: 10, angle: 30 };
  const handle = k.parabole.handles?.find((h) => h.id === 'angle');
  if (!handle) throw Error('Angle non manipulable');
  expect(handle.value(handle.point(p), p)).toBeCloseTo(30);
  expect(handle.value([1, 4], p)).toBeCloseTo(45);
  const guides = k.parabole.scene(0, p).find((i) => i.t === 'path' && i.style === 'dash' && i.pts.length === 3);
  if (guides?.t !== 'path') throw Error('Projections absentes');
  expect(guides.pts[1]?.[1]).toBeCloseTo(4.25);
  expect(guides.pts[1]?.[0]).toBeCloseTo(5 * Math.cos(Math.PI / 6));
});
