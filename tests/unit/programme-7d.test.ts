import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { PROGRAMME_7D, programmeLesson, programmeUrl } from '../../src/ui/programme';
import { programmeId } from '../../vite.config';

const files = readdirSync('lessons').filter((f) => /^7d-.*\.tableau\.md$/.test(f));
const fileOf = (id: string): string => {
  const f = files.find((x) => programmeId(x) === id);
  if (!f) throw Error(`Fichier absent : ${id}`);
  return f;
};
const chapters = [
  'Nombres complexes',
  'Suites numériques',
  'Généralités sur les fonctions',
  'Primitives et calcul intégral',
  'Fonctions logarithmes',
  'Fonctions exponentielles',
  'Équations différentielles',
  'Probabilités et échantillonnage'
];

describe('cours du programme de 7e D fournis avec le Studio', () => {
  it('liste chaque fichier lessons/7d-* une seule fois', () => {
    expect(PROGRAMME_7D).toHaveLength(38);
    expect(PROGRAMME_7D.map((l) => l.id).sort()).toEqual(files.map(programmeId).sort());
    expect(new Set(PROGRAMME_7D.map((l) => l.id)).size).toBe(38);
  });

  it("reprend l'identifiant, le titre et le chapitre de chaque cours", () => {
    for (const l of PROGRAMME_7D) {
      const meta = parseLesson(readFileSync(`lessons/${fileOf(l.id)}`, 'utf8')).meta;
      expect({ id: meta.id, title: meta.titre, chapitre: meta.chapitre }).toEqual({
        id: l.id,
        title: l.title,
        chapitre: l.chapitre
      });
    }
  });

  it("suit l'ordre du programme, chapitre par chapitre puis cours par cours", () => {
    const keys = PROGRAMME_7D.map((l) => chapters.indexOf(l.chapitre) * 100 + Number(l.title.match(/ (\d+) ·/)?.[1]));
    for (const l of PROGRAMME_7D) expect(chapters).toContain(l.chapitre);
    expect(keys.every((k) => Number.isFinite(k))).toBe(true);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });

  it('donne une adresse dans le build pour chaque cours', () => {
    for (const l of PROGRAMME_7D) {
      expect(programmeUrl(l)).toBe(`/cours/${l.id}.tableau.md`);
      expect(existsSync(`lessons/${fileOf(l.id)}`)).toBe(true);
    }
    expect(programmeLesson('7d-complexes-1')?.title).toMatch(/^Nombres complexes 1/);
    expect(programmeLesson('guide-demarrage')).toBeUndefined();
  });
});
