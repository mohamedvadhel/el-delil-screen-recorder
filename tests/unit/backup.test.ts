import { describe, expect, it } from 'vitest';
import { inkToJSON, inkFromJSON, strokeToJSON, type Stroke } from '../../src/ink/model';
import { APP_ID, lessonId, lessonRow, makeBackup, readBackup, strokeFromPrototype } from '../../src/storage/backup';

const cours = (titre: string, id?: string): string =>
  `---\n${id ? `id: ${id}\n` : ''}titre: ${titre}\nchapitre: Suites\n---\n::: etape 1 Début\nTexte.\n:::\n`;
const stroke: Stroke = {
  t: 'pen',
  c: 'c2',
  w: 0.006,
  pts: [
    [0.1, 0.2, 0.5],
    [0.3, 0.4, 0.7]
  ]
};

describe('bibliothèque : identifiants', () => {
  it('prend l’id du cours, sinon son titre, sinon le nom de fichier', () => {
    expect(lessonId(cours('Limites', 'lim-1'))).toBe('lim-1');
    expect(lessonId(cours('Limites'))).toBe('Limites');
    expect(lessonId('::: etape 1 A\nx\n:::\n', 'mon-fichier')).toBe('mon-fichier');
    expect(lessonId('')).toBe('sans-titre');
  });

  it('décrit un cours pour la liste', () => {
    expect(lessonRow(cours('Limites', 'lim-1'), 5)).toMatchObject({
      id: 'lim-1',
      title: 'Limites',
      chapitre: 'Suites',
      updatedAt: 5
    });
    expect(lessonRow('x', 1, 'brouillon').title).toBe('brouillon');
  });
});

describe('sauvegarde de l’application', () => {
  it('fait l’aller-retour complet', () => {
    const rows = [lessonRow(cours('A', 'a'), 10), lessonRow(cours('B', 'b'), 20)];
    const ink = new Map([
      [
        'a',
        inkToJSON({
          anchors: new Map([['etape-1', [stroke]]]),
          sheets: new Map([['etape-1', { open: true, height: 300, text: 'brouillon' }]]),
          pages: 2
        })
      ]
    ]);
    const b = JSON.parse(JSON.stringify(makeBackup(rows, ink, { skin: 'nuit' })));
    expect(b.app).toBe(APP_ID);
    const r = readBackup(b);
    expect(r.format).toBe('application');
    expect(r.lessons.map((l) => l.id).sort()).toEqual(['a', 'b']);
    expect(r.lessons.find((l) => l.id === 'b')?.updatedAt).toBe(20);
    const d = r.ink.get('a');
    expect(d?.anchors.get('etape-1')?.[0]?.pts[1]?.[2]).toBeCloseTo(0.7);
    expect(d?.sheets.get('etape-1')?.text).toBe('brouillon');
    expect(d?.pages).toBe(2);
    expect(r.prefs).toEqual({ skin: 'nuit' });
  });

  it('refuse ce qui n’est pas une sauvegarde', () => {
    expect(() => readBackup(null)).toThrow(/pas une sauvegarde/);
    expect(() => readBackup([])).toThrow(/pas une sauvegarde/);
    expect(() => readBackup({ foo: 1 })).toThrow(/Aucun cours/);
  });
});

describe('sauvegarde du prototype', () => {
  it('lit les cours sous plusieurs formes et rattache les annotations au nouvel identifiant', () => {
    const r = readBackup({
      lessons: [
        { id: 'proto-17', src: cours('Suites', 'suites-ex1'), updatedAt: '2026-05-01T10:00:00Z' },
        { id: 'proto-18', texte: cours('Dérivées') },
        cours('Intégrales'),
        { id: 'vide', src: '   ' },
        { id: 'rien' },
        42
      ],
      annotations: {
        'proto-17': {
          'etape-1': [
            {
              t: 'pen',
              c: 'c1',
              w: 0.005,
              pts: [
                [0.1, 0.1, 0.4],
                [0.2, 0.2]
              ]
            },
            { t: '?' }
          ]
        },
        'proto-18': { v: 1, anchors: { e: [strokeToJSON(stroke)] } },
        cassé: 'x'
      },
      sheets: [{ lessonId: 'proto-17', stepId: 'etape-1', open: true, height: 200, text: 'notes' }, { lessonId: 3 }],
      reglages: { skin: 'blanc' }
    });
    expect(r.format).toBe('prototype');
    expect(r.lessons.map((l) => l.id)).toEqual(['suites-ex1', 'Dérivées', 'Intégrales']);
    expect(r.lessons[0]?.updatedAt).toBe(Date.parse('2026-05-01T10:00:00Z'));
    const ink = r.ink.get('suites-ex1');
    expect(ink?.anchors.get('etape-1')).toHaveLength(1);
    expect(ink?.anchors.get('etape-1')?.[0]?.pts[1]?.[2]).toBe(0.5); // pression absente : 0,5
    expect(ink?.sheets.get('etape-1')?.text).toBe('notes');
    expect(r.ink.get('Dérivées')?.anchors.get('e')).toHaveLength(1);
    expect(r.prefs).toEqual({ skin: 'blanc' });
  });

  it('accepte les cours en objet et les annotations en liste de documents par ancre', () => {
    const r = readBackup({
      cours: { 'p-1': { md: cours('Un'), date: 3 }, 'p-2': cours('Un') },
      ink: [
        {
          lessonId: 'p-1',
          anchorId: 'etape-1',
          strokes: [
            {
              t: 'arrow',
              c: 2,
              w: 0.006,
              pts: [
                [0, 0],
                [0.5, 0.5]
              ]
            }
          ]
        },
        { lessonId: 'p-1', anchorId: 'etape-2', strokes: [{ t: 'pen', c: 'c1', w: 0.006, pts: [[0, 0]] }] },
        { lessonId: 'p-1', anchorId: 'etape-3', strokes: [] },
        { anchorId: 'x' }
      ]
    });
    // deux versions du même cours : on garde la plus récente
    expect(r.lessons).toHaveLength(1);
    const d = r.ink.get('Un');
    expect(d?.anchors.get('etape-1')?.[0]?.c).toBe('c2');
    expect(d?.anchors.get('etape-2')).toHaveLength(1);
    expect(d?.anchors.has('etape-3')).toBe(false);
  });

  it('valide chaque tracé du prototype', () => {
    expect(strokeFromPrototype(null)).toBeNull();
    expect(strokeFromPrototype({ t: 'pen', c: 'c9', w: 0.01, pts: [[0, 0]] })).toBeNull();
    expect(strokeFromPrototype({ t: 'pen', c: 'c1', w: 0.01, pts: [['a', 0]] })).toBeNull();
    expect(strokeFromPrototype({ t: 'pen', c: 'c1', pts: [[0, 0]] })).toBeNull();
    expect(strokeFromPrototype({ t: 'hl', c: 'c3', w: 0.02, sim: true, pts: [[0, 0, 1]] })?.sim).toBe(true);
    expect(inkFromJSON(null).pages).toBe(1);
  });
});
