import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { parseAnimation, type Animation } from '../../src/core/anim';
import { sciDiagnostics } from '../../src/core/sci';
import type { Diagnostic } from '../../src/core/types';

const chapters: Record<string, { titre: string; cours: number }> = {
  complexes: { titre: 'Nombres complexes', cours: 8 },
  suites: { titre: 'Suites numériques', cours: 6 },
  fonctions: { titre: 'Généralités sur les fonctions', cours: 6 },
  integrales: { titre: 'Primitives et calcul intégral', cours: 5 },
  logarithmes: { titre: 'Fonctions logarithmes', cours: 3 },
  exponentielles: { titre: 'Fonctions exponentielles', cours: 3 },
  equadiff: { titre: 'Équations différentielles', cours: 2 },
  probabilites: { titre: 'Probabilités et échantillonnage', cours: 5 }
};

const files = readdirSync('lessons').filter((f) => /^7d-[a-z]+-\d+-.*\.tableau\.md$/.test(f));
files.sort();
const prefix = (file: string): string => file.split('-')[1] ?? '';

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

it.each(Object.entries(chapters))('fournit les cours officiels du chapitre %s', (key, { cours }) => {
  const own = files.filter((f) => prefix(f) === key);
  expect(own).toHaveLength(cours);
  own.forEach((f, i) => expect(f.startsWith(`7d-${key}-${i + 1}-`)).toBe(true));
});

it('ne contient que des chapitres connus', () => {
  for (const f of files) expect(Object.keys(chapters)).toContain(prefix(f));
});

describe.each(files)('%s', (file) => {
  const lesson = parseLesson(readFileSync('lessons/' + file, 'utf8'));

  it('se lit sans diagnostic et porte le niveau 7e D', () => {
    expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
    expect(lesson.meta.chapitre).toBe(chapters[prefix(file)]?.titre);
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

  it('n’écrit dans les tableaux que des signes, des zéros et des valeurs interdites', () => {
    for (const step of lesson.steps)
      for (const b of step.blocks) {
        if (b.t !== 'tableau') continue;
        for (const row of b.rows)
          if (row.t === 'signe') for (const slot of row.slots) expect(['', '+', '-', '0', '||']).toContain(slot);
      }
  });

  it('garde des animations définies sur toute la plage des réglages', () => {
    for (const { model, params } of animations(file))
      for (const p of model.params)
        for (const v of [p.min, p.max]) {
          const values = { ...params, [p.id]: v };
          model.validate?.(values);
          // la variable va de son début (0 pour le temps) à sa fin
          const start = model.axis?.min ?? 0;
          for (const time of [start, (start + model.tmax(values)) / 2, model.tmax(values)]) {
            // Galton et Monte-Carlo n'ont pas encore de moyenne avant le premier tirage.
            const drawn = time > start || !['galton', 'montecarlo'].includes(model.id);
            if (drawn) expect(Number.isFinite(model.curve.y(time, values))).toBe(true);
            expect(model.scene(time, values).length).toBeGreaterThan(0);
          }
        }
  });
});

it('place les repères des animations sur les valeurs annoncées aux professeurs', () => {
  const expected: Record<string, number> = {
    'Module et argument': -Math.SQRT2,
    'Inégalité triangulaire': 0,
    "Puissances d'un complexe": 180,
    'Alignement et quotient réel': 0,
    "Racines d'un trinôme": 0,
    'Triangle isocèle qui tourne': 3,
    'Croissante et majorée': 2.6,
    'Bande autour de la limite': 0.25,
    'Suites adjacentes': 0.24,
    'Suite arithmétique': 3.5,
    'Balle qui rebondit': 1.024,
    'Effet domino': 90,
    'Centre de symétrie': 0,
    'Asymptote oblique': 0.25,
    'Valeurs intermédiaires': -1,
    'Sécante et tangente': 2.3,
    "Point d'inflexion": 0,
    'Courbe réciproque': 0.5,
    'Famille de primitives': 1,
    'Somme de rectangles': 0.44,
    'Aire entre deux courbes': 1 / 6,
    'Valeur moyenne': (1 - Math.cos(3.14)) / 3.14,
    'Rectangle partagé': 1 / 3,
    'Le logarithme comme une aire': Math.log(2.71828),
    'La courbe du logarithme': 1,
    'Logarithmes de base a': 1,
    'Exponentielle et logarithme': 1,
    "Tangente à l'exponentielle": 1,
    'Exponentielles de base a': 2,
    'Champ de directions': 0.5,
    'Refroidissement de Newton': 20 + 70 * Math.exp(-1),
    'Loi exponentielle': 1 - Math.exp(-1),
    'Intervalle de fluctuation': 0.196,
    "Précision d'un sondage": 0.1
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
