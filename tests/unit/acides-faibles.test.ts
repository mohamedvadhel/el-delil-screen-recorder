import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { customAnimation } from '../../src/core/custom';
import { sciDiagnostics } from '../../src/core/sci';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

const lesson = parseLesson(readFileSync('lessons/acides-faibles.tableau.md', 'utf8'));

function experiment(step: number, settings: Record<string, number>) {
  const block = lesson.steps[step - 1]?.blocks.find((b) => b.t === 'sci');
  if (!block || block.t !== 'sci') throw Error('Animation absente');
  const source = block.body.map((row) => row.text).join('\n');
  const { model, params } = decodeSimulation(encodeSimulation(customAnimation(source)));
  const p = { ...params, ...settings };
  model.validate?.(p);
  const stop = model.checkpoint?.(p).t;
  if (stop === undefined) throw Error('Repère absent');
  return { stop, value: (t: number) => model.curve.y(t, p) };
}

it('charge les trois étapes du cours sur les acides faibles', () => {
  expect(lesson.steps).toHaveLength(3);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});

it('respecte la constante d’acidité pendant la dilution', () => {
  for (const c of [20, 100]) {
    for (const pka of [3, 4.76, 6]) {
      const { value, stop } = experiment(1, { c, pka });
      expect(stop).toBe(9);
      for (const t of [0, 1, stop, 10]) {
        const h = 10 ** -value(t);
        const ka = h ** 2 / (c / (1000 * (1 + t)) - h);
        expect(-Math.log10(ka)).toBeCloseTo(pka, 8);
      }
    }
  }
});

it('retrouve les proportions de base pour trois pKa', () => {
  for (const pka of [3, 4.76, 6]) {
    const { value, stop } = experiment(2, { pka });
    expect(stop + 2).toBeCloseTo(pka);
    expect(value(stop)).toBeCloseTo(50);
    expect(value(stop - 1)).toBeCloseTo(100 / 11);
    expect(value(stop + 1)).toBeCloseTo(1000 / 11);
  }
});

it('conserve le pH à demi-équivalence quand la concentration du titrant varie', () => {
  for (const cb of [100, 150, 200]) {
    for (const pka of [4.5, 4.76, 5.5]) {
      const { value, stop } = experiment(3, { cb, pka });
      expect(stop).toBeCloseTo(800 / cb);
      expect(value(stop)).toBeCloseTo(pka);
      expect(value(0)).toBeCloseTo(pka - Math.log10(9));
    }
  }
});
