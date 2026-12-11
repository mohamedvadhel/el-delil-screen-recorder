import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compile, parseLesson } from '../../src/core';
import type { Point, Stroke } from '../../src/ink/model';
import { InkStore } from '../../src/ink/store';

/** Médiane du temps d'exécution (ms) : plus stable que la moyenne sur une machine de CI partagée. */
function median(fn: () => void, runs = 15): number {
  fn(); // échauffement (compilation JIT)
  const t: number[] = [];
  for (let i = 0; i < runs; i++) {
    const s = performance.now();
    fn();
    t.push(performance.now() - s);
  }
  t.sort((a, b) => a - b);
  return t[Math.floor(runs / 2)] ?? Infinity;
}

const suites = readFileSync(new URL('../../lessons/suites-rattrapage-2026-ex1.tableau.md', import.meta.url), 'utf8');
const big = Array.from({ length: 30 }, () => suites.replace(/^---[\s\S]*?---/, '')).join('\n');

// Budgets volontairement larges (machines de CI lentes) : ils détectent une régression d'un ordre de grandeur.
describe('budgets de performance', () => {
  it('analyse du cours d’exemple < 5 ms', () => {
    expect(median(() => parseLesson(suites))).toBeLessThan(5);
  });
  it('analyse d’un cours de 450 étapes < 60 ms', () => {
    expect(parseLesson(big).steps.length).toBe(450);
    expect(median(() => parseLesson(big), 7)).toBeLessThan(60);
  });
  it('évaluation de 2 000 points d’une courbe < 2 ms', () => {
    const f = compile('x - ln(2) + ln(1 + e^(-2x))');
    let s = 0;
    expect(
      median(() => {
        for (let i = 0; i < 2000; i++) s += f(i / 1000);
      })
    ).toBeLessThan(2);
    expect(Number.isFinite(s)).toBe(true);
  });
});

describe('budget de la gomme', () => {
  it('passage de la gomme sur une ancre de 2 000 tracés < 2 ms', () => {
    // 2 000 traits de 40 points répartis sur une page (pseudo-aléatoire, reproductible)
    let seed = 7;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const strokes: Stroke[] = Array.from({ length: 2000 }, () => {
      const x = rnd();
      const y = rnd() * 1.5;
      return {
        t: 'pen',
        c: 'c1',
        w: 0.006,
        pts: Array.from({ length: 40 }, (_, i) => [x + i * 0.002, y + Math.sin(i / 4) * 0.01, 0.5] as Point)
      };
    });
    const store = new InkStore(new Map([['e', strokes]]));
    let k = 0;
    // un mouvement de gomme = une recherche dans l'index puis le test précis des tracés proches
    const t = median(() => {
      const x = (k++ % 100) / 100;
      store.erase('e', [x, 0.7], [x + 0.004, 0.702], 0.018);
    }, 31);
    expect(t).toBeLessThan(2);
  });
});
