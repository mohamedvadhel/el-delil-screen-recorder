// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { LIBRARY, norm, parseSchema, sarcomere, smooth, type SchemaItem } from '../../src/core/schema';
import { sciDiagnostics } from '../../src/core/sci';
import { labelSize, renderSchema, spread } from '../../src/render/schema';

type Sci = Extract<Block, { t: 'sci' }>;
type Sch = Extract<SchemaItem, { t: 'schema' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const schema = (src: string): SchemaItem[] => {
  const diag: Diagnostic[] = [];
  const r = parseSchema(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('schéma attendu');
  return r;
};
const first = (src: string): Sch => {
  const s = schema(src).find((i): i is Sch => i.t === 'schema');
  if (!s) throw new Error('schéma attendu');
  return s;
};
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseSchema(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};
const texts = (s: Sch): string[] => s.steps.map((x) => (x === 'pause' ? '|' : x.text));

describe('bibliothèque', () => {
  it('chaque schéma a un titre, un dessin et des légendes en français', () => {
    for (const [name, build] of Object.entries(LIBRARY)) {
      for (const v of ['', 'contracté', '2 chromatides']) {
        const d = build(v);
        expect(d.title, name).toMatch(/^[A-ZÉ]/);
        expect(d.parts.length, name).toBeGreaterThan(2);
        expect(d.legends.length, name).toBeGreaterThanOrEqual(4);
        for (const p of d.parts) expect(p.d, name).not.toContain('NaN');
        for (const l of d.legends) {
          expect(l.at[0], `${name} ${l.key}`).toBeGreaterThanOrEqual(0);
          expect(l.at[0], `${name} ${l.key}`).toBeLessThanOrEqual(200);
        }
        expect(new Set(d.legends.map((l) => l.key)).size, name).toBe(d.legends.length);
      }
    }
  });

  it('sarcomère : seules les bandes I et H raccourcissent', () => {
    const r = sarcomere(false).bands;
    const c = sarcomere(true).bands;
    expect(c.A).toBe(r.A);
    expect(c.I).toBeLessThan(r.I);
    expect(c.H).toBeLessThan(r.H);
    expect(c.H).toBe(0);
    expect(sarcomere(true).legends.some((l) => l.key === 'zoneH')).toBe(false);
  });

  it('outils', () => {
    expect(norm('Cycle de l’eau')).toBe('cycledeleau');
    expect(
      smooth(
        [
          [0, 0],
          [10, 0],
          [10, 10]
        ],
        false
      )
    ).not.toContain('Z');
  });
});

describe('bloc @schema', () => {
  it('toutes les légendes par défaut', () => {
    const s = first('schema: Cellule animale');
    expect(s.title).toBe('Cellule animale');
    expect(s.steps.length).toBe(LIBRARY.celluleanimale?.('').legends.length);
  });

  it('légendes choisies, texte libre, pauses et « toutes »', () => {
    const s = first(
      'schema: sarcomère | contracté\ntitre: Muscle contracté\nlegende: strie Z\nlegende: actine | actine\npause\nlegende: toutes'
    );
    expect(s.title).toBe('Muscle contracté');
    const t = texts(s);
    expect(t.slice(0, 3)).toEqual(['strie Z', 'actine', '|']);
    expect(t).toContain('bande A');
    expect(t.filter((x) => x === 'strie Z')).toHaveLength(1);
  });

  it('alias, variantes, pause en tête, plusieurs schémas', () => {
    const items = schema(
      'pause\nschema: cellule\n% commentaire\nschema: chromosome | 2 chromatides\nlegende: centromère'
    );
    expect(items.map((i) => i.t)).toEqual(['pause', 'schema', 'schema']);
    const c = items[2];
    expect(c?.t === 'schema' && c.title).toBe('Chromosome à deux chromatides');
    expect(c?.t === 'schema' && c.steps).toHaveLength(1);
  });

  it('erreurs situées', () => {
    expect(errors('')[0]).toContain('vide');
    expect(errors('schema: dinosaure')[0]).toContain('Schémas disponibles');
    expect(errors('legende: noyau')[0]).toContain('suit une ligne « schema: »');
    expect(errors('titre: x')[0]).toContain('suit une ligne « schema: »');
    expect(errors('schema: plante\nlegende: pétale')[0]).toContain('Légendes : fleur');
    expect(errors('schema: plante\nlegende:')[0]).toContain('absente');
    expect(errors('schema: plante\ncouleur: rouge')[0]).toContain('inconnue');
    expect(errors('bonjour')[0]).toContain('inconnue');
  });

  it('diagnostics du cours', () => {
    const lesson = parseLesson('::: etape 1 S\n@schéma\nschema: coeur\n@fin\n:::');
    expect(sciDiagnostics(lesson).map((d) => d.message)[0]).toContain('« coeur » inconnu');
  });
});

describe('rendu', () => {
  const block = (src: string): Sci => ({ t: 'sci', line: 1, kind: 'schema', body: lines(src) });

  it('étiquettes sans chevauchement', () => {
    const ys = spread([10, 11, 12, 140], [13, 24, 13, 13]);
    expect((ys[1] ?? 0) - (ys[0] ?? 0)).toBeGreaterThanOrEqual(18.5);
    expect((ys[2] ?? 0) - (ys[1] ?? 0)).toBeGreaterThanOrEqual(18.5);
    expect(ys[3]).toBeLessThanOrEqual(146);
    expect(labelSize('noyau')).toBeLessThan(labelSize('réticulum endoplasmique'));
    expect(spread([150, 150])).toEqual([133, 146]);
  });

  it('dessin, traits de rappel et légendes dans l’ordre', () => {
    const el = renderSchema(
      block('schema: neurone\nlegende: axone\npause\nlegende: noyau\nlegende: myéline | myéline')
    );
    expect(el.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('Schéma : Neurone');
    expect([...el.querySelectorAll('.sch-l')].map((l) => l.textContent)).toEqual(['axone', 'noyau', 'myéline']);
    expect(el.querySelectorAll('.sch-lead')).toHaveLength(3);
    expect(el.querySelectorAll('.sch-d .pz')).toHaveLength(1);
    expect(el.querySelector('.sch-t')?.textContent).toBe('Neurone');
    const inline = renderSchema(block('schema: cellule végétale\nlegende: vacuole\npause\nschema: plante'));
    expect(inline.querySelector('.sch-li')?.textContent).toBe('vacuole');
    expect(inline.querySelectorAll('.sch-d')).toHaveLength(2);
  });

  it('erreur lisible', () => {
    expect(renderSchema(block('rien')).textContent).toContain('Schéma : Ligne de schéma inconnue');
  });
});
