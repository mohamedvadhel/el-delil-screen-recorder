import { describe, expect, it } from 'vitest';
import {
  arrowHead,
  boxesIntersect,
  hitStroke,
  pointSegDist,
  polylines,
  segSegDist,
  strokeBox,
  sweepBox,
  thin
} from '../../src/ink/geometry';
import {
  DEFAULT_SHEET_HEIGHT,
  LIMITS,
  inkFromJSON,
  inkToJSON,
  isShape,
  pageAnchor,
  sheetAnchor,
  sheetFromJSON,
  strokeFromJSON,
  strokeToJSON,
  strokeWidth,
  type Stroke
} from '../../src/ink/model';
import { REF, options, outline } from '../../src/ink/outline';
import { HISTORY_LIMIT, InkStore } from '../../src/ink/store';

const pen = (pts: [number, number][], w = 0.006): Stroke => ({
  t: 'pen',
  c: 'c1',
  w,
  pts: pts.map(([x, y]) => [x, y, 0.5])
});
const shape = (t: Stroke['t'], a: [number, number], b: [number, number]): Stroke => ({
  t,
  c: 'c2',
  w: 0.006,
  pts: [
    [a[0], a[1], 0.5],
    [b[0], b[1], 0.5]
  ]
});

describe('modèle des annotations', () => {
  it('nomme les ancres des brouillons et des pages blanches', () => {
    expect(sheetAnchor('etape-1.2')).toBe('etape-1.2~brouillon');
    expect(pageAnchor(3)).toBe('__page-3');
  });

  it('élargit le surligneur et reconnaît les formes', () => {
    expect(strokeWidth('hl', 'moyen')).toBeCloseTo(strokeWidth('pen', 'moyen') * 4);
    expect(strokeWidth('pen', 'epais')).toBeGreaterThan(strokeWidth('pen', 'fin'));
    expect(isShape('arrow') && isShape('ellipse') && isShape('rect')).toBe(true);
    expect(isShape('pen') || isShape('hl')).toBe(false);
  });

  it('enregistre un tracé en entiers et le relit à 1/10 000 près', () => {
    const s: Stroke = {
      ...pen([
        [0.123456, 0.5],
        [0.2, 0.75]
      ]),
      sim: true
    };
    const j = strokeToJSON(s);
    expect(j.p.every(Number.isInteger)).toBe(true);
    expect(j.s).toBe(1);
    const back = strokeFromJSON(JSON.parse(JSON.stringify(j)));
    expect(back?.sim).toBe(true);
    expect(back?.pts[0]?.[0]).toBeCloseTo(0.1235, 4);
    expect(back?.w).toBeCloseTo(0.006, 4);
    expect(strokeFromJSON(strokeToJSON(pen([[0, 0]])))?.sim).toBeUndefined();
  });

  it('rejette les tracés invalides', () => {
    const ok = strokeToJSON(pen([[0, 0]]));
    expect(strokeFromJSON(null)).toBeNull();
    expect(strokeFromJSON([])).toBeNull();
    expect(strokeFromJSON({ ...ok, t: 'pinceau' })).toBeNull();
    expect(strokeFromJSON({ ...ok, c: 'rouge' })).toBeNull();
    expect(strokeFromJSON({ ...ok, w: -1 })).toBeNull();
    expect(strokeFromJSON({ ...ok, w: 'x' })).toBeNull();
    expect(strokeFromJSON({ ...ok, p: [1, 2] })).toBeNull();
    expect(strokeFromJSON({ ...ok, p: [1, 2, 'a'] })).toBeNull();
    expect(strokeFromJSON({ ...ok, p: [1e9, 2, 3] })).toBeNull();
    // une forme garde exactement deux points
    expect(strokeFromJSON({ ...ok, t: 'rect' })).toBeNull();
    expect(strokeFromJSON(strokeToJSON(shape('rect', [0, 0], [1, 1])))?.t).toBe('rect');
  });

  it('borne la pression et le nombre de points', () => {
    const p: number[] = [];
    for (let i = 0; i < LIMITS.points + 10; i++) p.push(i, i, 250);
    const s = strokeFromJSON({ t: 'pen', c: 'c1', w: 60, p });
    expect(s?.pts).toHaveLength(LIMITS.points);
    expect(s?.pts[0]?.[2]).toBe(1);
  });

  it('valide les brouillons', () => {
    expect(sheetFromJSON(null)).toBeNull();
    expect(sheetFromJSON({})).toEqual({ open: false, height: DEFAULT_SHEET_HEIGHT, text: '' });
    expect(sheetFromJSON({ open: true, height: 10, text: 'abc' })).toEqual({ open: true, height: 120, text: 'abc' });
    expect(sheetFromJSON({ height: 99999, text: 'x'.repeat(30_000) })?.text).toHaveLength(LIMITS.sheetText);
  });

  it('fait l’aller-retour complet et ignore les parties abîmées', () => {
    const anchors = new Map([
      [
        'etape-1',
        [
          pen([
            [0, 0],
            [0.5, 0.5]
          ]),
          shape('arrow', [0, 0], [0.3, 0.1])
        ]
      ]
    ]);
    const sheets = new Map([
      ['etape-1', { open: true, height: 300, text: 'brouillon' }],
      ['etape-2', { open: false, height: DEFAULT_SHEET_HEIGHT, text: '' }]
    ]);
    const j = JSON.parse(JSON.stringify(inkToJSON({ anchors, sheets, pages: 3 })));
    expect(Object.keys(j.sheets)).toEqual(['etape-1']); // un brouillon fermé et vide n'est pas enregistré
    const back = inkFromJSON(j);
    expect(back.anchors.get('etape-1')).toHaveLength(2);
    expect(back.sheets.get('etape-1')?.text).toBe('brouillon');
    expect(back.pages).toBe(3);

    expect(inkFromJSON(null).anchors.size).toBe(0);
    expect(inkFromJSON({ v: 2, anchors: j.anchors }).anchors.size).toBe(0);
    const bad = inkFromJSON({
      v: 1,
      anchors: { a: 'x', b: [{ t: 'zz' }], ['x'.repeat(300)]: j.anchors['etape-1'], c: j.anchors['etape-1'] },
      sheets: { s: 1, ['y'.repeat(300)]: {} },
      pages: 999
    });
    expect([...bad.anchors.keys()]).toEqual(['c']);
    expect(bad.sheets.size).toBe(0);
    expect(bad.pages).toBe(LIMITS.pages);
  });
});

describe('géométrie', () => {
  it('décrit chaque forme par des lignes brisées', () => {
    expect(
      polylines(
        pen([
          [0, 0],
          [1, 1],
          [2, 0]
        ])
      )[0]
    ).toHaveLength(3);
    const r = polylines(shape('rect', [0, 0], [2, 1]))[0];
    expect(r).toHaveLength(5);
    expect(r?.[2]).toEqual([2, 1]);
    const e = polylines(shape('ellipse', [0, 0], [2, 1]))[0] ?? [];
    expect(e.length).toBeGreaterThan(30);
    for (const [x, y] of e) expect(((x - 1) / 1) ** 2 + ((y - 0.5) / 0.5) ** 2).toBeCloseTo(1, 6);
    const a = polylines(shape('arrow', [0, 0], [1, 0]));
    expect(a).toHaveLength(2);
    expect(a[1]?.[1]).toEqual([1, 0]);
  });

  it('place la pointe de flèche derrière l’extrémité, des deux côtés', () => {
    const [l, r] = arrowHead([0, 0], [1, 0], 0.006);
    expect(l[0]).toBeLessThan(1);
    expect(r[0]).toBeLessThan(1);
    expect(Math.sign(l[1])).toBe(-Math.sign(r[1]));
    // flèche de longueur nulle : pas de division par zéro
    expect(arrowHead([0, 0], [0, 0], 0.006).flat().every(Number.isFinite)).toBe(true);
  });

  it('calcule les boîtes englobantes avec l’épaisseur', () => {
    const b = strokeBox(
      pen(
        [
          [0.1, 0.2],
          [0.3, 0.1]
        ],
        0.01
      )
    );
    expect(b.minX).toBeCloseTo(0.09);
    expect(b.minY).toBeCloseTo(0.09);
    expect(b.maxX).toBeCloseTo(0.31);
    expect(b.maxY).toBeCloseTo(0.21);
    expect(boxesIntersect(b, { minX: 0.3, minY: 0.2, maxX: 1, maxY: 1 })).toBe(true);
    expect(boxesIntersect(b, { minX: 0.5, minY: 0, maxX: 1, maxY: 1 })).toBe(false);
    expect(sweepBox([0, 1], [1, 0], 0.1)).toEqual({ minX: -0.1, minY: -0.1, maxX: 1.1, maxY: 1.1 });
  });

  it('mesure les distances entre points et segments', () => {
    expect(pointSegDist([0, 1], [-1, 0], [1, 0])).toBe(1);
    expect(pointSegDist([3, 0], [-1, 0], [1, 0])).toBe(2);
    expect(pointSegDist([0, 2], [0, 0], [0, 0])).toBe(2);
    expect(segSegDist([0, -1], [0, 1], [-1, 0], [1, 0])).toBe(0);
    expect(segSegDist([0, 1], [1, 1], [0, 0], [1, 0])).toBe(1);
  });

  it('détecte le passage de la gomme sur un trait, une forme ou un point', () => {
    const line = pen([
      [0, 0],
      [1, 0]
    ]);
    expect(hitStroke(line, [0.5, -0.5], [0.5, 0.5], 0.01)).toBe(true); // la gomme traverse le trait
    expect(hitStroke(line, [0.5, 0.02], [0.5, 0.02], 0.02)).toBe(true);
    expect(hitStroke(line, [0.5, 0.2], [0.6, 0.2], 0.02)).toBe(false);
    const dot = pen([[0.5, 0.5]]);
    expect(hitStroke(dot, [0.5, 0.51], [0.5, 0.51], 0.02)).toBe(true);
    expect(hitStroke(dot, [0.9, 0.9], [0.9, 0.9], 0.02)).toBe(false);
    // le centre d'un cercle vide n'efface pas le cercle
    const circle = shape('ellipse', [0, 0], [1, 1]);
    expect(hitStroke(circle, [0.5, 0.5], [0.5, 0.5], 0.02)).toBe(false);
    expect(hitStroke(circle, [1, 0.5], [1, 0.5], 0.02)).toBe(true);
  });

  it('allège un trait sans perdre ses extrémités', () => {
    const pts: [number, number, number][] = Array.from({ length: 101 }, (_, i) => [i / 1000, 0, 0.5]);
    const t = thin(pts, 0.01);
    expect(t.length).toBeLessThan(15);
    expect(t[0]).toBe(pts[0]);
    expect(t[t.length - 1]).toBe(pts[100]);
    expect(thin(pts.slice(0, 2), 1)).toHaveLength(2);
  });
});

describe('contour des traits', () => {
  it('calcule un polygone à l’échelle de référence', () => {
    const o = outline(
      pen([
        [0.1, 0.1],
        [0.2, 0.12],
        [0.3, 0.1]
      ])
    );
    expect(o.length).toBeGreaterThan(8);
    const xs = o.map((p) => p[0] ?? 0);
    expect(Math.min(...xs)).toBeGreaterThan(0.1 * REF - 10);
    expect(Math.max(...xs)).toBeLessThan(0.3 * REF + 10);
  });

  it('garde au surligneur une largeur constante et simule la pression sans stylet', () => {
    expect(options({ t: 'hl', w: 0.02 }, true)).toMatchObject({ thinning: 0, simulatePressure: false, size: 20 });
    expect(options({ t: 'pen', w: 0.006, sim: true }, false)).toMatchObject({ simulatePressure: true, last: false });
    // points prédits : affichés en plus des points saisis
    const s = pen([
      [0.1, 0.1],
      [0.2, 0.1]
    ]);
    expect(outline(s, false, [[0.4, 0.1, 0.5]]).length).toBeGreaterThan(0);
  });
});

describe('tracés, gomme et historique', () => {
  it('ajoute, cherche dans l’ordre de dessin et compte', () => {
    const st = new InkStore();
    const a = pen([
      [0, 0],
      [0.5, 0]
    ]);
    const b = pen([
      [0, 0.1],
      [0.5, 0.1]
    ]);
    st.add('e1', a);
    st.add('e1', b);
    st.add('e2', pen([[0.9, 0.9]]));
    expect(st.count()).toBe(3);
    expect(st.count('e1')).toBe(2);
    expect(st.count('rien')).toBe(0);
    expect(st.strokes('e1')).toEqual([a, b]);
    expect(st.strokes('rien')).toEqual([]);
    expect(st.search('e1', { minX: 0, minY: 0.05, maxX: 1, maxY: 0.2 })).toEqual([b]);
    expect(st.search('rien', { minX: 0, minY: 0, maxX: 1, maxY: 1 })).toEqual([]);
    expect(st.extent('e1')?.maxY).toBeCloseTo(0.106);
    expect(st.extent('rien')).toBeNull();
    expect(st.boxOf(a, 'e1')?.minX).toBeCloseTo(-0.006);
    expect(st.boxOf(a, 'e2')).toBeNull();
    expect(st.snapshot().get('e1')).toEqual([a, b]);
    // le même tracé n'est pas ajouté deux fois
    expect(st.add('e1', a)).toBeNull();
  });

  it('efface au passage de la gomme, en une seule action annulable', () => {
    const st = new InkStore();
    const lines = [0, 0.1, 0.2].map((y) =>
      pen([
        [0, y],
        [1, y]
      ])
    );
    for (const l of lines) st.add('e', l);
    expect(st.erase('e', [0.5, -0.05], [0.5, 0.05], 0.01)).toHaveLength(1);
    expect(st.erase('e', [0.5, 0.05], [0.5, 0.25], 0.01)).toHaveLength(2);
    expect(st.erase('rien', [0, 0], [1, 1], 1)).toEqual([]);
    st.endErase();
    expect(st.count()).toBe(0);
    const back = st.undo();
    expect(back).toHaveLength(3);
    // l'ordre de dessin d'origine est conservé
    expect(st.strokes('e')).toEqual(lines);
    expect(st.canRedo).toBe(true);
    st.redo();
    expect(st.count()).toBe(0);
  });

  it('annule et rétablit l’ajout et l’effacement complet', () => {
    const st = new InkStore(new Map([['a', [pen([[0, 0]])]]]));
    expect(st.canUndo).toBe(false); // les tracés chargés ne sont pas annulables
    st.add('b', pen([[0.2, 0.2]]));
    st.clear((x) => x === 'b');
    expect(st.anchors()).toEqual(['a']);
    st.clear();
    expect(st.count()).toBe(0);
    st.undo();
    st.undo();
    expect(st.count()).toBe(2);
    st.undo();
    expect(st.count()).toBe(1);
    expect(st.undo()).toEqual([]);
    st.redo();
    expect(st.count()).toBe(2);
    st.add('c', pen([[0.3, 0.3]]));
    expect(st.canRedo).toBe(false); // une nouvelle action vide « rétablir »
    expect(st.redo()).toEqual([]);
    // un effacement sans effet n'est pas une action
    const v = st.version;
    st.endErase();
    st.clear(() => false);
    expect(st.version).toBe(v);
  });

  it('limite l’historique et le nombre de tracés par ancre', () => {
    const st = new InkStore();
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) st.add('e', pen([[i / 1000, 0]]));
    let n = 0;
    while (st.undo().length) n++;
    expect(n).toBe(HISTORY_LIMIT);
    const full = new InkStore(new Map([['e', Array.from({ length: LIMITS.strokes }, () => pen([[0, 0]]))]]));
    expect(full.add('e', pen([[0, 0]]))).toBeNull();
  });
});
