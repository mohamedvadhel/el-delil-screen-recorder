import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { parseAnimation, type Animation } from '../../src/core/anim';
import { sciDiagnostics } from '../../src/core/sci';
import type { Diagnostic } from '../../src/core/types';

const files = readdirSync('lessons').filter((f) => /^7d-complexes-.*\.tableau\.md$/.test(f));
files.sort();

const animations = (file: string): Animation[] => {
  const lesson = parseLesson(readFileSync('lessons/' + file, 'utf8'));
  const found: Animation[] = [];
  for (const step of lesson.steps)
    for (const b of step.blocks) {
      if (b.t !== 'sci' || b.kind !== 'animation') continue;
      const diag: Diagnostic[] = [];
      const a = parseAnimation(b.body, b.line, diag);
      if (!a) throw Error(file + ' ligne ' + b.line);
      found.push(a);
    }
  return found;
};

it('fournit les huit cours officiels du chapitre des nombres complexes', () => {
  expect(files).toHaveLength(8);
  files.forEach((f, i) => expect(f.startsWith(`7d-complexes-${i + 1}-`)).toBe(true));
});

describe.each(files)('%s', (file) => {
  const lesson = parseLesson(readFileSync('lessons/' + file, 'utf8'));

  it('se lit sans diagnostic et porte le niveau 7e D', () => {
    expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
    expect(lesson.meta.chapitre).toBe('Nombres complexes');
    expect(lesson.meta.niveau).toBe('7e D (sciences de la nature)');
  });

  it('fait suivre chaque exercice de sa correction et de sa conclusion', () => {
    const exercises = lesson.steps.filter((s) => s.kind === 'question');
    expect(exercises.length).toBeGreaterThanOrEqual(3);
    for (const ex of exercises) {
      const at = lesson.steps.indexOf(ex);
      expect(lesson.steps[at + 1]).toMatchObject({ kind: 'etape', label: ex.label + '.1' });
      expect(lesson.steps[at + 2]).toMatchObject({ kind: 'conclusion', label: ex.label });
    }
  });

  it('n’emploie que les types de blocs du prompt IA', () => {
    const allowed = ['etape', 'question', 'conclusion', 'note', 'rappel'];
    for (const s of lesson.steps) expect(allowed).toContain(s.kind);
    for (const s of lesson.steps) expect(['activite', 'bilan', 'remarque', 'exercice']).not.toContain(s.raw);
  });

  it('garde des animations définies sur toute la plage des réglages', () => {
    for (const { model, params } of animations(file))
      for (const p of model.params)
        for (const v of [p.min, p.max]) {
          const values = { ...params, [p.id]: v };
          model.validate?.(values);
          for (const time of [0, model.tmax(values) / 2, model.tmax(values)]) {
            expect(Number.isFinite(model.curve.y(time, values))).toBe(true);
            expect(model.scene(time, values).length).toBeGreaterThan(0);
          }
        }
  });
});

it('place les repères des animations sur les valeurs annoncées aux professeurs', () => {
  const expected: Record<string, number> = {
    'Module et argument': 135,
    'Inégalité triangulaire': 0,
    "Puissances d'un complexe": 180,
    'Alignement et quotient réel': 0,
    "Racines d'un trinôme": 0,
    'Triangle isocèle qui tourne': 3
  };
  const seen: string[] = [];
  for (const file of files)
    for (const { model, params } of animations(file)) {
      const title = model.title;
      const value = expected[title];
      const t = model.checkpoint?.(params).t;
      if (value === undefined || t === undefined) continue;
      expect(model.curve.y(t, params)).toBeCloseTo(value);
      seen.push(title);
    }
  expect(seen.sort()).toEqual(Object.keys(expected).sort());
});
