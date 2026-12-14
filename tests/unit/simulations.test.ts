import { it, expect } from 'vitest';
import { parseLesson } from '../../src/core';
import { defaults, MODELS, parseAnimation } from '../../src/core/anim';
import { catalog, stepEnd, stepSource, search } from '../../src/editor/simulations';

it('propose chaque modèle une fois et retrouve ses paramètres après insertion', () => {
  expect(catalog.map((i) => i.model.id).sort()).toEqual(Object.keys(MODELS).sort());
  for (const { model } of catalog) {
    const params = defaults(model);
    for (const courbe of [true, false]) {
      const lesson = parseLesson(stepSource({ model, params, courbe }));
      expect(lesson.diagnostics).toEqual([]);
      const block = lesson.steps[0]?.blocks[0];
      if (block?.t !== 'sci') throw Error(model.id);
      expect(parseAnimation(block.body, block.line, [])).toEqual({ model, params, courbe });
    }
  }
});
it('combine les mots, les synonymes et la matière', () => {
  expect(search('COEUR', 'SVT')[0]?.model.id).toBe('coeur');
  expect(search('circuit electrique', 'Physique').length).toBeGreaterThan(1);
  expect(search('genetique', 'Chimie')).toEqual([]);
  expect(search('probabilite', 'Mathématiques')[0]?.model.id).toBe('binomiale');
});
it('insère après tout le bloc, même depuis une note ou une formule', () => {
  const doc = '---\ntitre: Cours\n---\n::: etape A\n> prof: privé\n$x$\n:::\n\n::: etape B\nFin\n:::';
  for (const anchor of ['::: etape A', 'privé', '$x$', ':::\n\n']) {
    expect(stepEnd(doc, doc.indexOf(anchor))).toBe(doc.indexOf('\n\n'));
  }
  expect(stepEnd(doc, 0)).toBe(doc.length);
  expect(stepEnd(doc, doc.length)).toBe(doc.length);
});
