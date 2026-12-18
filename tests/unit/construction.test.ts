import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { customAnimation, customSource } from '../../src/core/custom';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { stepSource } from '../../src/editor/simulations';

const lesson = readFileSync('lessons/constructions-3d.tableau.md', 'utf8');
const examples = lesson
  .split('@animation')
  .slice(1)
  .map((x) => x.split('@fin')[0] ?? '');
const tetra = examples[0] ?? '';
it('valide le cours et les exemples proposés à l’IA', () => {
  const parsed = parseLesson(lesson);
  expect(parsed.steps).toHaveLength(4);
  expect([...parsed.diagnostics, ...sciDiagnostics(parsed)]).toEqual([]);
  const prompt = readFileSync('docs/PROMPT-IA.md', 'utf8');
  const source = prompt.split('@animation').find((x) => x.trim().startsWith('modele: libre\nespace:'));
  const a = customAnimation(source?.split('@fin')[0] ?? '');
  expect(a.model.curve.y(2, a.params)).toBe(0);
});
it('conserve la construction, la caméra et les paramètres après export et insertion', () => {
  for (const source of examples) {
    const a = customAnimation(source);
    expect(a.model.space).toBe(true);
    expect(a.model.handles).toBeUndefined();
    Object.assign(a.params, { azimut: -60, elevation: 20, zoom: 140 });
    const copy = decodeSimulation(encodeSimulation(a));
    expect(copy.params).toEqual(a.params);
    expect(customSource(copy)).toBe(customSource(a));
    expect(copy.model.scene(2, copy.params)).toEqual(a.model.scene(2, a.params));
    const parsed = parseLesson(stepSource(copy));
    expect([...parsed.diagnostics, ...sciDiagnostics(parsed)]).toEqual([]);
  }
});
it('relie la hauteur au volume et projette les six arêtes du tétraèdre', () => {
  const { model, params } = customAnimation(tetra);
  expect(model.scene(2, params).filter((q) => q.t === 'path')).toHaveLength(6);
  for (const v of [0, 0.5, 1]) {
    for (const t of [0, 1, 2, 4]) {
      expect(model.curve.y(t, { ...params, v, azimut: 0, elevation: 90 })).toBeCloseTo(2 * (1 + v * t));
    }
  }
});
it('distingue coïncidence spatiale et superposition dans une vue', () => {
  const { model, params } = customAnimation(examples[1] ?? '');
  const labels = (t: number) =>
    model
      .scene(t, { ...params, elevation: 90 })
      .filter((q) => q.t === 'dot')
      .map((q) => q.label);
  expect(labels(2)).toContain('M=H');
  expect(labels(1)).toEqual(expect.arrayContaining(['M', 'H']));
  expect(model.curve.y(1, params)).toBe(-1);
  expect(model.curve.y(3, params)).toBe(1);
});
it('trace douze arêtes et une sphère passant par les deux sommets opposés', () => {
  const { model, params } = customAnimation(examples[2] ?? '');
  const items = model.scene(4, params);
  expect(items.filter((q) => q.t === 'path')).toHaveLength(14);
  expect(items.find((q) => q.t === 'circle')?.r).toBeCloseTo(0.75);
  expect(model.curve.y(4, params)).toBe(3);
});
it('reprojette la trajectoire en changeant de caméra et en revenant en arrière', () => {
  const { model, params } = customAnimation(examples[3] ?? '');
  const trail = (t: number, elevation: number) => {
    const path = model.scene(t, { ...params, azimut: 0, elevation }).find((q) => q.t === 'path');
    return path?.pts ?? [];
  };
  const top = trail(8, 90);
  expect(top).toHaveLength(101);
  expect(top[0]?.[1]).toBeCloseTo(0);
  expect(trail(8, 0)[0]?.[1]).toBeCloseTo(-0.5);
  expect(trail(4, 0)).toHaveLength(51);
  expect(trail(0, 0)).toHaveLength(0);
});
it.each([
  'droite: A ; A',
  'plan: A ; B ; B',
  'tetraedre: A ; B ; C ; A',
  'pave: A ; B',
  'sphere: A ; -1',
  'segment: A ; Z',
  'liaison: E ; A ; 2 ; 0',
  'cercle: A ; 1',
  'param: zoom ; 0 ; 10 ; 1 ; 5',
  'relation: a ; azimut',
  'point: K ; 0 ; 0',
  'espace: 5'
])('refuse une construction invalide (%s)', (row) => {
  const source = tetra + '\n' + row;
  expect(() => customAnimation(source)).toThrow(/Ligne/);
  expect(() =>
    decodeSimulation(JSON.stringify({ format: 'el-delil.simulation', version: 2, model: 'libre', source }))
  ).toThrow();
});
it('bloque un réglage qui rend le solide plat au repère', () => {
  const { model, params } = customAnimation(tetra.replace('za+1+v*t', 'za+v'));
  expect(() => model.validate?.({ ...params, v: 0 })).toThrow(/dégénérée/);
  expect(() => customAnimation(tetra.replace('26 ; 100', '91 ; 100'))).toThrow(/Caméra/);
});
