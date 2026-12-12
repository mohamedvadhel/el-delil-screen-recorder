import { describe, expect, it } from 'vitest';
import { LIMITS, clip, hashtag, youtubeKit } from '../../src/record/youtube';
import { fitTitle, wrap } from '../../src/ui/thumbnail';

const chapters = '00:00 Introduction\n00:41 Q1 · Initialisation\n01:30 Q2 · Hérédité';

describe('kit YouTube', () => {
  it('compose titre, description avec chapitres et mots-clés depuis l’en-tête du cours', () => {
    const k = youtubeKit({
      title: 'Rattrapage 2026 — Exercice 1',
      chapitre: 'Suites numériques',
      niveau: '2ème Bac',
      chapters,
      channel: 'El Delil'
    });
    expect(k.title).toBe('Rattrapage 2026 — Exercice 1 | Suites numériques · 2ème Bac');
    expect(k.description).toContain('Chapitres :\n00:00 Introduction\n00:41 Q1 · Initialisation');
    expect(k.description).toContain('#2èmeBac');
    expect(k.description).toContain('#SuitesNumériques');
    expect(k.description.endsWith('— El Delil')).toBe(true);
    expect(k.tags).toContain('suites numériques 2ème bac');
    expect(new Set(k.tags).size).toBe(k.tags.length);
  });

  it('respecte les limites de YouTube', () => {
    const long = 'Étude complète '.repeat(30);
    const k = youtubeKit({ title: long, chapitre: long, niveau: long, chapters: chapters.repeat(200) });
    expect(k.title.length).toBeLessThanOrEqual(LIMITS.title);
    expect(k.title.endsWith('…')).toBe(true);
    expect(k.description.length).toBeLessThanOrEqual(LIMITS.description);
    expect(k.tags.join(',').length).toBeLessThanOrEqual(LIMITS.tags);
  });

  it('fonctionne sans en-tête ni chapitres', () => {
    const k = youtubeKit({ title: '', chapters: '' });
    expect(k.title).toBe('Cours de mathématiques');
    expect(k.description).not.toContain('Chapitres');
    expect(k.tags.length).toBeGreaterThan(0);
  });

  it('coupe aux mots et forme des hashtags valides', () => {
    expect(clip('Rattrapage deux mille vingt six', 20)).toBe('Rattrapage deux…');
    expect(clip('court', 12)).toBe('court');
    expect(hashtag("nombres complexes d'ordre 2")).toBe('#NombresComplexesDOrdre2');
  });
});

describe('miniature', () => {
  // police à chasse fixe simulée : 10 px par caractère à la taille 20
  const measureAt = (size: number, s: string): number => s.length * size * 0.5;

  it('répartit le titre en lignes de mots entiers', () => {
    expect(wrap((s) => s.length, 'aa bb cc dd', 5)).toEqual(['aa bb', 'cc dd']);
    expect(wrap((s) => s.length, 'motbeaucouptroplong x', 5)).toEqual(['motbeaucouptroplong', 'x']);
  });

  it('choisit la plus grande taille qui tient en trois lignes, sinon tronque', () => {
    const short = fitTitle(measureAt, 'Suites', 1000);
    expect(short).toEqual({ size: 104, lines: ['Suites'] });
    const mid = fitTitle(measureAt, 'Rattrapage 2026 Exercice 1 sur les suites numériques et récurrence', 1000);
    expect(mid.lines.length).toBeLessThanOrEqual(3);
    expect(mid.size).toBeLessThan(104);
    const huge = fitTitle(measureAt, 'mot '.repeat(200), 1000);
    expect(huge.size).toBe(52);
    expect(huge.lines).toHaveLength(3);
    expect(huge.lines[2]?.endsWith('…')).toBe(true);
  });
});
