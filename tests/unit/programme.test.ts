import { MODELS, parseAnimation } from '../../src/core/anim';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { customAnimation } from '../../src/core/custom';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';

const source = readFileSync('lessons/maths-mauritanie.tableau.md', 'utf8');
const lesson = parseLesson(source);
it('charge les huit expériences du secondaire sans diagnostic', () => {
  expect(lesson.steps).toHaveLength(8);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
});
const examples = lesson.steps.map((step) => {
  const block = step.blocks.find((b) => b.t === 'sci');
  if (!block || block.t !== 'sci') throw Error('Expérience absente');
  return customAnimation(block.body.map((r) => r.text).join('\n'));
});
for (const [i, a] of examples.entries()) {
  it(a.model.title + ' au repère après réimportation', () => {
    const { model, params } = decodeSimulation(encodeSimulation(a));
    const t = model.checkpoint?.(params).t;
    if (t === undefined) throw Error('Repère absent');
    expect(model.curve.y(t, params)).toBeCloseTo([4, 5, 5, 4, 2, 0, 4 / Math.E, 10][i] ?? NaN);
    for (const p of model.params)
      for (const v of [p.min, p.max]) {
        const values = { ...params, [p.id]: v };
        model.validate?.(values);
        for (const time of [0, t, model.tmax(values)]) {
          expect(model.scene(time, values).length).toBeGreaterThan(0);
          if (i === 7) expect(model.curve.y(time, values)).toBeCloseTo(10);
        }
      }
  });
}

it('propose un exemple valide pour chaque modèle du catalogue', () => {
  const found = new Set<string>();
  for (const file of readdirSync('lessons').filter((f) => f.endsWith('.tableau.md'))) {
    const parsed = parseLesson(readFileSync('lessons/' + file, 'utf8'));
    for (const step of parsed.steps)
      for (const b of step.blocks) {
        if (b.t !== 'sci' || b.kind !== 'animation') continue;
        const a = parseAnimation(b.body, b.line, []);
        if (!a) throw Error(file + ' ligne ' + b.line);
        if (a.model.id !== 'libre') found.add(a.model.id);
      }
  }
  expect([...found].sort()).toEqual(Object.keys(MODELS).sort());
});
