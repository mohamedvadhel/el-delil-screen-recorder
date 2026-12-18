import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { customAnimation, customSource } from '../../src/core/custom';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import {
  describe as describeFigure,
  figure,
  position,
  problem,
  projected,
  removePoint,
  restore,
  tools,
  topView,
  translate,
  writeFigure,
  type Drawing
} from '../../src/core/workshop';
import type { XYZ } from '../../src/core/space';

const drawing: Drawing = {
  points: { A: [-2, -1, 0], B: [2, -1, 0], C: [0, 3, 0], D: [0, 0, 3] },
  links: [
    { kind: 'segment', ids: ['A', 'B'] },
    { kind: 'tetraedre', ids: ['A', 'B', 'C', 'D'] }
  ]
};
it('retrouve la position du sommet depuis une vue tournée', () => {
  const p: XYZ = [-2, 1.25, 3];
  for (const camera of [
    topView,
    { azimut: 0, elevation: 0 },
    { azimut: -147, elevation: 15 },
    { azimut: 32, elevation: 30 }
  ]) {
    expect(position(projected(camera)(p), camera, p)).toEqual(p);
  }
  expect(position([1, 3], { azimut: 0, elevation: 0 }, p)).toEqual([1, 1.25, 3]);
  expect(position([9, -14], topView, p)).toEqual([5, -5, 3]);
});
it('déplace les sommets communs sans déformer le segment ni altérer l’historique', () => {
  const next = translate(drawing, ['A', 'B'], [1, 2, 0]);
  expect(next.points['A']).toEqual([-1, 1, 0]);
  expect(next.points['B']).toEqual([3, 1, 0]);
  expect(drawing.points['A']).toEqual([-2, -1, 0]);
  expect(translate(drawing, ['A', 'B'], [4, 0, 0])).toBe(drawing);
  expect(removePoint(next, 'D').links).toEqual(drawing.links.slice(0, 1));
  expect(removePoint(next, 'A').links).toEqual([]);
});
it('refuse un plan aligné, un pavé plat ou un tétraèdre coplanaire', () => {
  expect(problem(drawing)).toBe('');
  expect(problem({ ...drawing, points: { ...drawing.points, D: [1, 1, 0] } })).toMatch(/hauteur/);
  expect(problem({ points: drawing.points, links: [{ kind: 'pave', ids: ['A', 'B'] }] })).toMatch(/sommets/);
  expect(
    problem({ points: { ...drawing.points, C: [0, -1, 0] }, links: [{ kind: 'plan', ids: ['A', 'B', 'C'] }] })
  ).toMatch(/alignés/);
});
for (const [kind, name, n] of tools) {
  it('conserve les liens et la caméra après export JSON pour ' + name, () => {
    const d: Drawing = { points: drawing.points, links: [{ kind, ids: ['A', 'D', 'C', 'B'].slice(0, n) }] };
    const camera = { azimut: 45, elevation: 36 };
    const source = describeFigure(d, camera);
    const a = decodeSimulation(encodeSimulation(customAnimation(source.join('\n'))));
    expect(restore(customSource(a).split('\n'))).toEqual({ d, camera });
    expect(figure(d, camera)[0]?.length).toBeGreaterThan(0);
    expect(a.model.scene(0, a.params).length).toBeGreaterThan(4);
  });
}
it('modifie uniquement le bloc sélectionné et refuse une formule libre', () => {
  const src = '::: etape Test\nTexte initial\n:::';
  const first = writeFigure(src, 0, drawing, topView);
  const second = writeFigure(first.source, 0, drawing, topView);
  const parsed = parseLesson(second.source);
  expect([...parsed.diagnostics, ...sciDiagnostics(parsed)]).toEqual([]);
  const line = parsed.steps[1]?.blocks[0]?.line ?? 0;
  expect(line).toBeGreaterThan(0);
  const edit = writeFigure(second.source, line, removePoint(drawing, 'D'), topView);
  expect(edit.source.startsWith(src)).toBe(true);
  expect(edit.source.match(/tetraedre:/g)).toHaveLength(1);
  expect(parseLesson(edit.source).steps).toHaveLength(3);
  expect(() => writeFigure(second.source.replace('point: A ; -2', 'point: A ; t'), line, drawing, topView)).toThrow();
});

it('ouvre et réenregistre les trois figures du cours sans toucher aux notes', () => {
  const source = readFileSync('lessons/atelier-3d.tableau.md', 'utf8');
  const lesson = parseLesson(source);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  expect(lesson.steps).toHaveLength(3);
  for (const step of lesson.steps) {
    const block = step.blocks.find((b) => b.t === 'sci');
    if (block?.t !== 'sci') throw Error('Bloc manquant');
    const decoded = restore(block.body.map((r) => r.text));
    if (!decoded) throw Error('Figure non modifiable');
    expect(problem(decoded.d)).toBe('');
    expect(writeFigure(source, block.line, decoded.d, decoded.camera).source).toBe(source);
  }
});

const fixtures: [NonNullable<Drawing['measure']>['kind'], string, number][] = [
  ['distance', 'AB', 4],
  ['angle', 'BAE', 90],
  ['aire', 'ABC', 8],
  ['volume', 'ABCD', 8],
  ['pied', 'CAB', 4],
  ['projection', 'DABC', 3],
  ['croisement', 'ABCE', 2],
  ['intersection', 'DFABC', 3]
];
for (const [kind, letters, value] of fixtures) {
  it('recalcule puis réimporte la mesure ' + kind, () => {
    const d: Drawing = {
      points: { ...drawing.points, E: [-2, 1, 0], F: [0, 0, -1] },
      links: [],
      measure: { kind, ids: [...letters] }
    };
    expect(problem(d)).toBe('');
    const source = describeFigure(d, topView);
    const a = decodeSimulation(encodeSimulation(customAnimation(source.join('\n'))));
    expect(a.model.curve.y(0, a.params)).toBeCloseTo(value);
    expect(restore(customSource(a).split('\n'))).toEqual({ d, camera: topView });
    expect(removePoint(d, letters.charAt(0)).measure).toBeUndefined();
  });
}
it('refuse les intersections ambiguës et les mesures altérées', () => {
  const d: Drawing = { ...drawing, measure: { kind: 'croisement', ids: [...'ABCD'] } };
  expect(problem(d)).toMatch(/coplanaires/);
  const rows = describeFigure({ ...drawing, measure: { kind: 'volume', ids: [...'ABCD'] } }, topView);
  rows[rows.length - 1] = 'mesure: volume ; 99 ; u³';
  expect(restore(rows)).toBeUndefined();
});
