import { describe, expect, it } from 'vitest';
import { editedName, spliceMarks, stepRange, stepsOf, trimMarks, type Mark } from '../../src/record/chapters';

const marks: Mark[] = [
  { t: 0, title: 'Énoncé', step: 0 },
  { t: 10_000, title: '1) Dérivée', step: 1 },
  { t: 25_000, title: '2) Variations', step: 2 }
];

describe('montage des vidéos', () => {
  it('donne la plage de chaque étape', () => {
    expect(stepRange(marks, 1, 40_000)).toEqual({ from: 10_000, to: 25_000 });
    expect(stepRange(marks, 2, 40_000)).toEqual({ from: 25_000, to: 40_000 });
    expect(stepRange(marks, 5, 40_000)).toBeNull();
    expect(stepsOf(marks, 40_000).map((s) => s.step)).toEqual([0, 1, 2]);
  });

  it('ignore une étape revisitée et les étapes trop courtes', () => {
    const m: Mark[] = [...marks, { t: 30_000, title: '1) Dérivée', step: 1 }, { t: 39_800, title: 'x', step: 3 }];
    expect(stepsOf(m, 40_000).map((s) => s.step)).toEqual([0, 1, 2]);
  });

  it('décale les repères après une coupe', () => {
    expect(trimMarks(marks, 12_000, 30_000)).toEqual([
      { t: 0, title: '1) Dérivée', step: 1 },
      { t: 13_000, title: '2) Variations', step: 2 }
    ]);
  });

  it('recolle une nouvelle prise plus longue', () => {
    const take: Mark[] = [
      { t: 300, title: '1) Dérivée', step: 1 },
      { t: 20_300, title: '2) Variations', step: 2 }
    ];
    expect(spliceMarks(marks, take, 10_000, 25_000, 300, 20_300)).toEqual([
      { t: 0, title: 'Énoncé', step: 0 },
      { t: 10_000, title: '1) Dérivée', step: 1 },
      { t: 30_000, title: '2) Variations', step: 2 }
    ]);
  });

  it('nomme la vidéo montée sans empiler les suffixes', () => {
    const d = new Date(2026, 11, 12, 14, 5, 9);
    expect(editedName('cours-x.mp4', 'coupee', d)).toBe('cours-x-coupee-14h05m09.mp4');
    expect(editedName('cours-x-coupee-10h00m00.mp4', 'corrigee', d)).toBe('cours-x-corrigee-14h05m09.mp4');
  });
});
