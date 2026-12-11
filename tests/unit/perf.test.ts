import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compile, parseLesson } from '../../src/core';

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
