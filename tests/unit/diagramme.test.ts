// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { arrowMarks, frn, linTicks, logTicks, type P2, type Plot, type PlotItem } from '../../src/core/diagram';
import { bodePoint, parseDiagramme, params, type DiagItem } from '../../src/core/diagramme';
import { chain, contour, field, fieldLine, joinNaN, parseChamp, potential } from '../../src/core/champ';
import { sciDiagnostics } from '../../src/core/sci';
import { pathData, renderPlot, scale } from '../../src/render/diagram';
import { renderDiagramme } from '../../src/render/diagramme';
import { renderChamp } from '../../src/render/champ';

type Sci = Extract<Block, { t: 'sci' }>;
type Curve = Extract<PlotItem, { t: 'curve' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const parse = (fn: typeof parseDiagramme, src: string): DiagItem[] => {
  const diag: Diagnostic[] = [];
  const r = fn(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('diagramme attendu');
  return r;
};
const plots = (items: DiagItem[]): Plot[] => items.flatMap((i) => (i.t === 'plot' ? [i.plot] : []));
const notes = (items: DiagItem[]): string => items.flatMap((i) => (i.t === 'note' ? [i.tex] : [])).join(' | ');
const curves = (p: Plot): Curve[] => p.items.filter((i): i is Curve => i.t === 'curve');
const errors = (fn: typeof parseDiagramme, src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(fn(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};

describe('outils', () => {
  it('nombres, graduations et flèches', () => {
    expect(frn(0.5)).toBe('0{,}5');
    expect(frn(1e-15)).toBe('0');
    expect(linTicks(0, 14, 7).map((t) => t.v)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    expect(linTicks(1, 1)).toEqual([]);
    expect(logTicks(0.01, 100).map((t) => t.text)).toEqual(['10^{-2}', '10^{-1}', '1', '10', '10^{2}']);
    const m = arrowMarks(
      [
        [0, 0],
        [10, 0],
        [10, 10]
      ],
      2
    );
    expect(m[0]).toEqual({ p: [5, 0], d: [1, 0] });
    expect(m[1]?.d).toEqual([0, 1]);
    expect(arrowMarks([[0, 0]], 1)).toEqual([]);
    expect(params('q=+1 ; x=-2,5 ; I 3').get('x')).toBe(-2.5);
    expect(() => params('q=deux')).toThrow('nom=nombre');
  });

  it('échelles linéaire et logarithmique, tracés coupés', () => {
    expect(scale({ min: 0, max: 10, label: '', ticks: [] }, 0, 100)(5)).toBe(50);
    expect(scale({ min: 1, max: 100, log: true, label: '', ticks: [] }, 0, 100)(10)).toBe(50);
    expect(
      pathData([
        [0, 0],
        [1, 1],
        [NaN, NaN],
        [2, 2]
      ])
    ).toBe('M0.0 0.0L1.0 1.0M2.0 2.0');
  });
});

describe('Bode', () => {
  it('gain et phase des filtres usuels', () => {
    expect(bodePoint('passe-bas', 1, 1).g).toBeCloseTo(-3.01, 2);
    expect(bodePoint('passe-bas', 1, 1).phi).toBeCloseTo(-45);
    expect(bodePoint('passe-haut', 100, 1).g).toBeCloseTo(0, 2);
    expect(bodePoint('passe-bas2', 1, 2).g).toBeCloseTo(20 * Math.log10(2));
    expect(bodePoint('passe-bande', 1, 5).g).toBeCloseTo(0);
    expect(bodePoint('passe-haut2', 0.01, 1).g).toBeCloseTo(-80, 0);
  });

  it('deux diagrammes en abscisse logarithmique, asymptotes, phase continue', () => {
    const items = parse(parseDiagramme, 'bode: passe-bas2 | Q=3');
    const [g, ph] = plots(items);
    expect(g?.x.log).toBe(true);
    expect(g && curves(g).filter((c) => c.style === 'dash')).toHaveLength(2);
    const phase = ph ? (curves(ph)[0]?.pts ?? []) : [];
    expect(phase[phase.length - 1]?.[1]).toBeCloseTo(-180, 0);
    expect(ph?.y.ticks.map((t) => t.v)).toEqual([-180, -135, -90, -45, 0]);
    expect(notes(items)).toContain('Résonance');
    expect(notes(parse(parseDiagramme, 'bode: passe-bande | Q=5'))).toContain('Bande passante');
    expect(notes(parse(parseDiagramme, 'bode: passe-haut'))).toContain('\\pm 20');
    expect(notes(parse(parseDiagramme, 'bode: passe-haut2 | Q=2'))).toContain('Résonance');
    // phase du passe-haut du second ordre : de +180° à 0° sans saut
    const hp = plots(parse(parseDiagramme, 'bode: passe-haut2 | Q=0.5'))[1];
    const pts = hp ? (curves(hp)[0]?.pts ?? []) : [];
    for (let i = 1; i < pts.length; i++) expect(Math.abs((pts[i]?.[1] ?? 0) - (pts[i - 1]?.[1] ?? 0))).toBeLessThan(10);
  });
});

describe('portraits de phase', () => {
  it('oscillateur amorti : spirales vers l’origine, régime nommé', () => {
    const items = parse(parseDiagramme, 'phase: oscillateur | Q=2');
    const p = plots(items)[0];
    const end = p ? curves(p)[0]?.pts.at(-1) : undefined;
    expect(Math.hypot(end?.[0] ?? 1, end?.[1] ?? 1)).toBeLessThan(0.05);
    expect(p?.equal).toBe(true);
    expect(notes(items)).toContain('pseudo-périodique');
    expect(notes(parse(parseDiagramme, 'phase: oscillateur | Q=0.5'))).toContain('critique');
    expect(notes(parse(parseDiagramme, 'portrait: oscillateur | Q=0.3'))).toContain('apériodique');
  });

  it('pendule : orbites, séparatrice, sens de parcours', () => {
    const p = plots(parse(parseDiagramme, 'phase: pendule'))[0];
    const cs = p ? curves(p) : [];
    expect(cs.some((c) => c.style === 'dash')).toBe(true);
    // moitié haute (θ̇ > 0) parcourue vers les θ croissants
    for (const c of cs) {
      const a = c.pts[0] ?? [0, 0];
      const b = c.pts.at(-1) ?? [0, 0];
      const mid = c.pts[c.pts.length >> 1] ?? [0, 0];
      if (mid[1] > 0.01) expect(b[0]).toBeGreaterThan(a[0]);
      if (mid[1] < -0.01) expect(b[0]).toBeLessThan(a[0]);
    }
  });
});

describe('cycles et E-pH', () => {
  it('cycles moteurs : états, aire, rendement', () => {
    const c = parse(parseDiagramme, 'cycle: carnot | Tc=600 ; Tf=300');
    expect(notes(c)).toContain('0{,}5');
    const p = plots(c)[0];
    expect(p?.items.filter((i) => i.t === 'point').map((i) => (i.t === 'point' ? i.label : ''))).toEqual([
      '\\mathrm{A}',
      '\\mathrm{B}',
      '\\mathrm{C}',
      '\\mathrm{D}'
    ]);
    expect(p?.items[0]?.t).toBe('area');
    expect(notes(parse(parseDiagramme, 'cycle: beau-de-rochas | r=8'))).toContain(frn(1 - 8 ** -0.4, 3));
    expect(notes(parse(parseDiagramme, 'pv: diesel | r=16 ; rc=2'))).toContain('r_c');
  });

  it('diagramme E-pH : frontières du fer, domaine de l’eau', () => {
    const items = parse(parseDiagramme, 'eph: fer | c=0.01');
    expect(notes(items)).toContain('pH } 2');
    expect(notes(items)).toContain('pH } 7{,}5');
    expect(plots(parse(parseDiagramme, 'pourbaix: eau'))[0]?.title).toContain('eau');
  });

  it('pauses, erreurs, diagnostics du cours', () => {
    expect(parse(parseDiagramme, 'bode: passe-bas\npause\neph: eau').some((i) => i.t === 'pause')).toBe(true);
    expect(errors(parseDiagramme, 'bode: coupe-bande')[0]).toContain('passe-bas');
    expect(errors(parseDiagramme, 'bode: passe-bas2 | Q=0')[0]).toContain('Q > 0');
    expect(errors(parseDiagramme, 'phase: toupie')[0]).toContain('oscillateur ou pendule');
    expect(errors(parseDiagramme, 'phase: oscillateur | Q=-1')[0]).toContain('Q > 0');
    expect(errors(parseDiagramme, 'cycle: stirling')[0]).toContain('carnot');
    expect(errors(parseDiagramme, 'cycle: carnot | Tc=200 ; Tf=300')[0]).toContain('Tc > Tf');
    expect(errors(parseDiagramme, 'cycle: otto | r=1')[0]).toContain('r > 1');
    expect(errors(parseDiagramme, 'cycle: diesel | rc=20')[0]).toContain('r > rc');
    expect(errors(parseDiagramme, 'cycle: carnot | gamma=1')[0]).toContain('γ > 1');
    expect(errors(parseDiagramme, 'eph: cuivre')[0]).toContain('eau ou fer');
    expect(errors(parseDiagramme, 'eph: fer | c=2')[0]).toContain('0 < c');
    expect(errors(parseDiagramme, 'spectre: x')[0]).toContain('inconnue');
    expect(errors(parseDiagramme, 'bonjour')[0]).toContain('inconnue');
    expect(errors(parseDiagramme, '% rien')[0]).toContain('vide');
    const lesson = parseLesson('::: etape 1 S\n@diagramme\nbode: coupe-bande\n@fin\n@champ\n@fin\n:::');
    expect(sciDiagnostics(lesson).map((d) => d.message)).toHaveLength(2);
  });
});

describe('champs', () => {
  const dip = [
    { q: 1, x: -1, y: 0 },
    { q: -1, x: 1, y: 0 }
  ];
  const win = { x0: -3, x1: 3, y0: -2, y1: 2 };

  it('champ, potentiel, ligne de champ qui aboutit à la charge négative', () => {
    const [ex, ey] = field(dip, 0, 0);
    expect(ex).toBeCloseTo(2);
    expect(ey).toBeCloseTo(0);
    expect(potential(dip, 0, 1)).toBeCloseTo(0);
    const l = fieldLine(dip, [-0.95, 0.01], 1, win);
    expect(l.end).toBe(dip[1]);
    expect(l.pts.at(-1)).toEqual([1, 0]);
    // obstacle : la ligne s'arrête en y entrant
    const stop = fieldLine(dip, [-0.95, 0.3], 1, win, (p) => p[0] > 0);
    expect(stop.end).toBeNull();
    expect(Math.max(...stop.pts.map((p) => p[0]))).toBeLessThanOrEqual(0.02);
    // départ dans l'obstacle : les premiers points sont retirés
    const out = fieldLine(dip, [-0.95, 0], 1, win, (p) => p[0] > -0.97 && p[0] < -0.5 && Math.abs(p[1]) < 0.2);
    expect(out.pts[0]?.[0]).toBeGreaterThan(-0.53); // dernier point dans l'obstacle : la ligne touche son bord
    expect(out.end).toBe(dip[1]);
  });

  it('courbes de niveau raccordées en lignes', () => {
    const circle = contour((x, y) => x * x + y * y, win, 1);
    expect(circle).toHaveLength(1);
    const c = circle[0] ?? [];
    expect(c.length).toBeGreaterThan(40);
    for (const [x, y] of c) expect(Math.hypot(x, y)).toBeCloseTo(1, 1);
    expect(joinNaN([[[0, 0]], [[1, 1]]]).filter((p) => Number.isNaN(p[0]))).toHaveLength(2);
    const k = (p: P2): string => p.join(',');
    expect(
      chain(
        [
          [
            [1, 0],
            [2, 0]
          ],
          [
            [0, 0],
            [1, 0]
          ]
        ],
        k
      )
    ).toEqual([
      [
        [0, 0],
        [1, 0],
        [2, 0]
      ]
    ]);
  });

  it('dipôle : lignes fléchées, équipotentielles, étiquettes', () => {
    const items = parse(parseChamp, 'charge: q=1 ; x=-1\ncharge: q=-1 ; x=1\néquipotentielles\npause');
    const p = plots(items)[0];
    expect(p?.bare).toBe(true);
    const cs = p ? curves(p) : [];
    expect(cs.filter((c) => c.arrows).length).toBeGreaterThanOrEqual(10);
    expect(cs.filter((c) => c.style === 'dash').length).toBeGreaterThan(3);
    expect(p?.items.filter((i) => i.t === 'pause')).toHaveLength(2);
    expect(p?.items.flatMap((i) => (i.t === 'point' ? [i.label] : []))).toEqual(['+q', '-q']);
    expect(notes(items)).toContain('Équipotentielles');
  });

  it('charges de même signe, charges négatives seules, lignes venues de l’infini', () => {
    const neg = plots(parse(parseChamp, 'charge: q=-2\nlignes: n=4\ntitre: Charge négative'))[0];
    expect(neg?.title).toBe('Charge négative');
    const cs = neg ? curves(neg) : [];
    expect(cs).toHaveLength(8);
    // parcourues de l'extérieur vers la charge
    const l = cs[0]?.pts ?? [];
    expect(Math.hypot(...(l[0] ?? [0, 0]))).toBeGreaterThan(Math.hypot(...(l.at(-1) ?? [0, 0])));
    const plus = plots(parse(parseChamp, 'charge: q=1 ; x=-1\ncharge: q=1 ; x=1\nfenetre: x=4 ; y=3'))[0];
    expect(plus?.x.max).toBe(4);
    expect(plus && curves(plus).length).toBe(24);
  });

  it('aimant droit et fils rectilignes orientés', () => {
    const mag = parse(parseChamp, 'aimant: L=2 ; angle=90');
    expect(notes(mag)).toContain('pôle nord');
    const m = plots(mag)[0];
    expect(m?.items.filter((i) => i.t === 'area')).toHaveLength(2);
    expect(m && curves(m).length).toBeGreaterThan(20);
    const one = plots(parse(parseChamp, 'fil: I=1'))[0];
    const ring = one ? curves(one).find((c) => c.arrows) : undefined;
    // I > 0 : sens trigonométrique (produit vectoriel r ∧ dr positif)
    const a: P2 = ring?.pts[0] ?? [0, 0];
    const b: P2 = ring?.pts[3] ?? [0, 0];
    expect(a[0] * b[1] - a[1] * b[0]).toBeGreaterThan(0);
    const two = parse(parseChamp, 'fil: I=1 ; x=-1\nfil: I=-1 ; x=1');
    expect(plots(two)[0]?.items.some((i) => i.t === 'text' && i.text === '\\otimes')).toBe(true);
  });

  it('erreurs', () => {
    expect(errors(parseChamp, 'charge: q=0')[0]).toContain('non nulle');
    expect(errors(parseChamp, 'aimant: L=-1')[0]).toContain('L > 0');
    expect(errors(parseChamp, 'fil: I=0')[0]).toContain('non nulle');
    expect(errors(parseChamp, 'lignes: n=50')[0]).toContain('entre 2 et 24');
    expect(errors(parseChamp, 'fenetre: x=0')[0]).toContain('x > 0');
    expect(errors(parseChamp, 'masse: m=1')[0]).toContain('inconnue');
    expect(errors(parseChamp, 'titre: Vide')[0]).toContain('vide');
    expect(errors(parseChamp, 'charge: q=1\nfil: I=1')[0]).toContain('soit des fils');
    expect(errors(parseChamp, 'charge: q=1\naimant: L=1')[0]).toContain('soit des aimants');
  });
});

describe('rendu', () => {
  const block = (kind: 'diagramme' | 'champ', src: string): Sci => ({ t: 'sci', line: 1, kind, body: lines(src) });

  it('axes, graduations, courbes dessinées, flèches, notes', () => {
    const el = renderDiagramme(block('diagramme', 'phase: oscillateur\npause\ncycle: diesel'));
    const figs = el.querySelectorAll('.dg');
    expect(figs).toHaveLength(2);
    expect(figs[0]?.getAttribute('aria-label')).toContain('oscillateur');
    expect(el.querySelectorAll('.dg-ax')).toHaveLength(2);
    expect(el.querySelectorAll('.dg-tx').length).toBeGreaterThan(2);
    expect(el.querySelectorAll('path.draw').length).toBeGreaterThan(4);
    expect(el.querySelectorAll('.dg-arrow').length).toBeGreaterThan(3);
    expect(el.querySelectorAll('.dg-tint')).toHaveLength(1);
    expect(el.querySelectorAll('.dg-n').length).toBe(2);
    expect(el.querySelectorAll(':scope > .pz')).toHaveLength(1);
    expect(el.querySelector('.dg-t')?.textContent).toContain('oscillateur');
  });

  it('carte de champ sans axes, pointillés, pauses', () => {
    const el = renderChamp(block('champ', 'charge: q=1 ; x=-1\ncharge: q=-1 ; x=1\néquipotentielles\npause'));
    expect(el.querySelector('.dg-ax')).toBeNull();
    expect(el.querySelectorAll('path.dash').length).toBeGreaterThan(3);
    expect(el.querySelectorAll('.dg .pz')).toHaveLength(2);
    expect([...el.querySelectorAll('.dg-l')].map((l) => l.textContent?.trim())).toHaveLength(2);
  });

  it('flèches hors du cadre ignorées, axe des abscisses au zéro', () => {
    const [box] = renderPlot({
      title: 'T',
      x: { min: -1, max: 1, label: 'x', ticks: [] },
      y: { min: 0, max: 1, label: 'y', ticks: [] },
      items: [
        {
          t: 'curve',
          pts: [
            [5, 5],
            [6, 6]
          ],
          color: 1,
          style: 'thin',
          arrows: 1
        },
        { t: 'point', p: [0, 0.5], color: 2, label: 'M' }
      ]
    });
    expect(box?.querySelector('.dg-arrow')).toBeNull();
    expect(box?.querySelectorAll('.dg-zero')).toHaveLength(1);
    expect(box?.querySelector('.dg-l')?.textContent).toContain('M');
  });

  it('erreurs lisibles', () => {
    expect(renderDiagramme(block('diagramme', 'rien')).textContent).toContain(
      'Diagramme : Ligne de diagramme inconnue'
    );
    expect(renderChamp(block('champ', 'rien')).textContent).toContain('Champ : Ligne de champ inconnue');
  });
});
