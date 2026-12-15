import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { customAnimation } from '../../src/core/custom';
import { sciDiagnostics } from '../../src/core/sci';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

const lesson = parseLesson(readFileSync('lessons/induction.tableau.md', 'utf8'));

function imported(step: number) {
  const block = lesson.steps[step - 1]?.blocks.find((b) => b.t === 'sci');
  if (!block || block.t !== 'sci') throw Error('Animation absente à l’étape ' + step);
  const animation = customAnimation(block.body.map((row) => row.text).join('\n'));
  return decodeSimulation(encodeSimulation(animation));
}

function experience(step: number) {
  const { model, params } = imported(step);
  return (t: number, changes: Record<string, number> = {}) => model.curve.y(t, { ...params, ...changes });
}

it('charge les cinq expériences d’induction sans diagnostic', () => {
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});

it('distingue flux et tension quand la barre s’arrête ou change de sens', () => {
  const flux = experience(1);
  const fem = experience(2);
  expect(flux(2)).toBeCloseTo(2.1);
  expect(flux(2, { v: 0 })).toBeCloseTo(1.5);
  expect(fem(2, { v: 0 })).toBeCloseTo(0);
  expect(fem(2)).toBeCloseTo(-0.3);
  expect(fem(2, { v: -0.5 })).toBeCloseTo(0.3);
  expect(fem(2, { v: -0.5, champ: -0.3 })).toBeCloseTo(-0.3);
});

it('freine moins la barre quand la résistance augmente', () => {
  const vitesse = experience(3);
  expect(vitesse(0)).toBeCloseTo(1);
  expect(vitesse(2)).toBeCloseTo(Math.exp(-1));
  expect(vitesse(2, { r: 0.2 })).toBeCloseTo(Math.exp(-0.5));
});

it('relie la tension de l’alternateur à la dérivée du flux après réimportation', () => {
  const flux = experience(4);
  const fem = experience(5);
  expect(flux(0)).toBeCloseTo(0.2);
  expect(flux(0.5)).toBeCloseTo(0);
  expect(fem(0.5)).toBeCloseTo(0.2 * Math.PI);
  expect(fem(0.25, { f: 1 })).toBeCloseTo(0.4 * Math.PI);
  const dt = 0.00001;
  for (const f of [0.25, 0.5, 1]) {
    for (const t of [0.125, 0.5, 1, 1.75, 3.25]) {
      const slope = (flux(t + dt, { f }) - flux(t - dt, { f })) / (2 * dt);
      expect(fem(t, { f })).toBeCloseTo(-slope, 6);
    }
  }
});

it('fait suivre le premier quart de tour aux deux repères après export', () => {
  for (const step of [4, 5]) {
    const { model, params } = imported(step);
    for (const f of [0.25, 0.5, 0.75, 1]) {
      const p = { ...params, f };
      model.validate?.(p);
      const t = model.checkpoint?.(p).t;
      if (t === undefined) throw Error('Repère absent');
      expect(t).toBeCloseTo(1 / (4 * f));
      expect(model.curve.y(t, p)).toBeCloseTo(step === 4 ? 0 : 0.4 * Math.PI * f);
    }
  }
});

it('refuse les repères indéfinis, hors durée ou dépendants de la scène', () => {
  const source = `modele: libre
duree: 2
param: f ; -1 ; 1 ; 0.1 ; 1
point: A ; t ; 0
mesure: position ; xa ; m
repere: `;
  for (const expr of ['t', 'xa', 'position', 'inconnu', '1/0', '-1', '3']) {
    expect(() => customAnimation(source + expr)).toThrow();
  }
  const { model } = customAnimation(source + '1/f');
  for (const f of [-1, 0, 0.1]) expect(() => model.validate?.({ f })).toThrow('Repère hors de la durée');
  expect(() => model.validate?.({ f: 0.5 })).not.toThrow();
});

it('trace des conducteurs mobiles et refuse les coordonnées hors domaine', () => {
  const source = `modele: libre
duree: 2
point: O ; 0 ; 0
mesure: position ; t ; m
`;
  const { model, params } = customAnimation(source + 'ligne: 0 ; 1 ; t ; 1 ; t ; 2\nlegende: R ; t ; 3');
  expect(model.scene(1, params)).toMatchObject([
    { t: 'dot' },
    {
      t: 'path',
      pts: [
        [0, 1],
        [1, 1],
        [1, 2]
      ]
    },
    { t: 'label', p: [1, 3], text: 'R' }
  ]);
  for (const bad of ['ligne: 0 ; 0 ; 1', 'ligne: 0 ; 0 ; 1 ; 1/t', 'legende: <b> ; 0 ; 1']) {
    expect(() => customAnimation(source + bad)).toThrow();
  }
});
