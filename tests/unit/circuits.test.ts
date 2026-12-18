import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { customAnimation } from '../../src/core/custom';
import { sciDiagnostics } from '../../src/core/sci';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

const lesson = parseLesson(readFileSync('lessons/circuits-transitoires.tableau.md', 'utf8'));

function simulation(step: number, settings: Record<string, number>) {
  const block = lesson.steps[step - 1]?.blocks.find((b) => b.t === 'sci');
  if (!block || block.t !== 'sci') throw Error('Animation absente');
  const source = block.body.map((row) => row.text).join('\n');
  const { model, params } = decodeSimulation(encodeSimulation(customAnimation(source)));
  const p = { ...params, ...settings };
  model.validate?.(p);
  const stop = model.checkpoint?.(p).t;
  if (stop === undefined) throw Error('Repère absent');
  const value = (t: number) => model.curve.y(t, p);
  function energy(label: string, t: number) {
    const point = model.scene(t, p).find((item) => item.t === 'dot' && item.label === label);
    if (point?.t !== 'dot') throw Error('Indicateur absent');
    return point.p[0] / 10;
  }
  return { stop, value, energy };
}

it('charge les quatre expériences sur les circuits sans diagnostic', () => {
  expect(lesson.steps).toHaveLength(4);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});

it('adapte les deux repères RL à la constante de temps après réimportation', () => {
  for (const r of [2, 3, 6]) {
    for (const l of [1, 3, 6]) {
      const on = simulation(1, { r, l });
      const off = simulation(2, { r, l });
      expect(on.stop).toBeCloseTo(l / r);
      expect(off.stop).toBeCloseTo(l / r);
      expect(on.value(0)).toBe(0);
      expect(off.value(0)).toBe(2);
      expect(on.value(on.stop)).toBeCloseTo((6 / r) * (1 - 1 / Math.E));
      expect(off.value(off.stop)).toBeCloseTo(2 / Math.E);
    }
  }
});

it('transfère toute l’énergie à la bobine au quart de période LC', () => {
  for (const l of [1, 2.5, 4]) {
    const { stop, value, energy } = simulation(3, { l });
    expect(stop).toBeCloseTo((Math.PI * Math.sqrt(l)) / 20);
    expect(value(stop)).toBeCloseTo(0);
    expect(value(2 * stop)).toBeCloseTo(-10);
    expect(energy('L', stop)).toBeCloseTo(0.5);
    for (let i = 0; i <= 60; i++) {
      expect(energy('C', i / 20) + energy('L', i / 20)).toBeCloseTo(0.5, 8);
    }
  }
});

it('retrouve le circuit LC à résistance nulle et la puissance Joule pour le RLC', () => {
  const lc = simulation(3, { l: 1 });
  const dt = 0.00001;
  for (const r of [0, 2, 6, 16]) {
    const { stop, value, energy } = simulation(4, { r });
    expect(value(stop)).toBeCloseTo(-10 * Math.exp((-r * stop) / 2));
    expect(energy('L', stop)).toBeCloseTo(0);
    for (let i = 1; i < 60; i++) {
      const t = i / 20;
      if (r === 0) expect(value(t)).toBeCloseTo(lc.value(t), 8);
      const current = (-0.01 * (value(t + dt) - value(t - dt))) / (2 * dt);
      const power = (energy('J', t + dt) - energy('J', t - dt)) / (2 * dt);
      expect(energy('C', t)).toBeCloseTo(0.005 * value(t) ** 2, 7);
      expect(energy('L', t)).toBeCloseTo(0.5 * current ** 2, 7);
      expect(power).toBeCloseTo(r * current ** 2, 6);
    }
  }
});
