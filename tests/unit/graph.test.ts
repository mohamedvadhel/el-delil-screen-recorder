// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block } from '../../src/core';
import { renderCourbe, renderTableau } from '../../src/render/graph';
import { cobweb, frNumber, niceTicks, sample, sequence } from '../../src/render/plot';

const block = (src: string): Block => {
  const L = parseLesson(`::: etape 1 A\n${src}\n:::\n`);
  expect(L.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  const b = L.steps[0]?.blocks.find((x) => x.t === 'tableau' || x.t === 'courbe');
  if (!b) throw new Error('bloc introuvable');
  return b;
};

describe('géométrie des courbes', () => {
  it('choisit des graduations rondes', () => {
    expect(niceTicks(-3, 3)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
    expect(niceTicks(-0.1, 0.8)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
    expect(niceTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(1, 1)).toEqual([]);
    expect(niceTicks(0, Infinity)).toEqual([]);
  });

  it('écrit les nombres à la française', () => {
    expect(frNumber(0.5)).toBe('0,5');
    expect(frNumber(-2)).toBe('−2');
    expect(frNumber(1 / 3)).toBe('0,333');
  });

  it('coupe une courbe aux asymptotes et là où elle n’est pas définie', () => {
    expect(sample((x) => x * x, -1, 1, 0, 1)).toHaveLength(1);
    const inv = sample((x) => 1 / x, -2, 2, -5, 5, 400);
    expect(inv.length).toBe(2);
    const ln = sample(Math.log, -1, 3, -3, 2, 400);
    expect(ln).toHaveLength(1);
    expect(ln[0]?.[0]?.[0]).toBeGreaterThan(0);
    // les valeurs sont bornées autour de la fenêtre
    for (const line of inv) for (const [, y] of line) expect(Math.abs(y)).toBeLessThanOrEqual(25);
    expect(
      sample(
        () => {
          throw new Error('x');
        },
        0,
        1,
        0,
        1
      )
    ).toEqual([]);
  });

  it('calcule les termes d’une suite et son escalier', () => {
    const u = sequence((x) => x / 2, 1, 3);
    expect(u).toEqual([1, 0.5, 0.25, 0.125]);
    expect(sequence(Math.log, 1, 4)).toEqual([1, 0]); // ln(0) n'est pas défini : arrêt
    expect(
      sequence(
        () => {
          throw new Error('x');
        },
        1,
        2
      )
    ).toEqual([1]);
    const c = cobweb(u);
    expect(c).toHaveLength(6);
    expect(c[0]).toEqual([
      [1, 0],
      [1, 0.5]
    ]);
    expect(c[1]).toEqual([
      [1, 0.5],
      [0.5, 0.5]
    ]);
    expect(cobweb([])).toEqual([]);
  });
});

describe('rendu des tableaux', () => {
  it('construit une ligne par ligne du fichier, avec flèches et valeurs placées', () => {
    const t = renderTableau(
      block(
        "@tableau\nx: -\\infty ; -1 ; 1 ; +\\infty\nsigne f'(x): + ; 0 ; - ; 0 ; +\npause\nvariation f(x): b:-\\infty ; h:2 ; b:-2 ; h:+\\infty\n@fin"
      ) as Extract<Block, { t: 'tableau' }>
    );
    expect(t.querySelectorAll('.tvr')).toHaveLength(3);
    expect(t.querySelectorAll('.pz')).toHaveLength(1);
    expect(t.style.gridTemplateColumns.split(' minmax').length).toBe(8);
    expect(t.querySelectorAll('.tva line')).toHaveLength(3);
    const first = t.querySelector('.tva line');
    expect(first?.getAttribute('y1')).toBe('84%');
    expect(first?.getAttribute('y2')).toBe('16%');
    expect(t.querySelectorAll('.tvp-h')).toHaveLength(2);
    expect(t.querySelectorAll('.tvs')).toHaveLength(3);
    // pas de trait vertical aux extrémités de la ligne des signes
    const signs = [...t.querySelectorAll('.tvsg .tvv')];
    expect(signs.map((c) => c.classList.contains('tvline'))).toEqual([false, true, true, false]);
    expect(t.querySelectorAll('.gu').length).toBeGreaterThan(15);
  });

  it('affiche une valeur interdite par une double barre', () => {
    const t = renderTableau(
      block(
        '@tableau\nx: -\\infty ; 0 ; +\\infty\nsigne f(x): - ; || ; +\nvariation f(x): h:0 ; b:-\\infty || h:+\\infty ; b:0\n@fin'
      ) as Extract<Block, { t: 'tableau' }>
    );
    expect(t.querySelectorAll('.tvbar')).toHaveLength(2);
    expect(t.querySelectorAll('.tvforb .mi')).toHaveLength(2);
    const lines = [...t.querySelectorAll('.tva line')];
    expect(lines.map((l) => [l.getAttribute('y1'), l.getAttribute('y2')])).toEqual([
      ['16%', '84%'],
      ['16%', '84%']
    ]);
  });
});

describe('rendu des courbes', () => {
  it('trace les fonctions, les points, l’escalier et les étiquettes', () => {
    const c = renderCourbe(
      block(
        '@courbe\nx: -0.1 ; 0.8\ny: -0.1 ; 0.8\nrepere: orthonorme\nfonction: x - ln(2) + ln(1 + e^(-2x)) | \\mathcal{C}_f\ndroite: x\npoint: 0 ; 0 | O\npause\nescalier: ln(2) ; 3 | u\n@fin'
      ) as Extract<Block, { t: 'courbe' }>
    );
    const svg = c.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 600 600');
    expect(c.querySelectorAll('.cv-f')).toHaveLength(2);
    expect(c.querySelectorAll('.cv-f .draw')).toHaveLength(1);
    expect(c.querySelectorAll('.cv-f .dash')).toHaveLength(1);
    expect(c.querySelectorAll('.cv-esc .draw')).toHaveLength(6);
    expect(c.querySelectorAll('.cv-un')).toHaveLength(4);
    expect(c.querySelectorAll('.cv-pt circle')).toHaveLength(1);
    expect(c.querySelectorAll('.pz')).toHaveLength(1);
    expect(c.querySelectorAll('.cv-l').length).toBeGreaterThanOrEqual(2);
    expect(c.querySelector('.cv-axes')?.classList.contains('gu')).toBe(true);
  });

  it('repère non orthonormé, sans quadrillage, hors de l’origine', () => {
    const c = renderCourbe(
      block('@courbe\nx: 1 ; 5\ny: 2 ; 10\ngrille: non\nfonction: x^2 | 2\n@fin') as Extract<Block, { t: 'courbe' }>
    );
    expect(c.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 600 372');
    expect(c.querySelectorAll('.cv-grid')).toHaveLength(0);
    expect(c.querySelector('.cv-f')?.classList.contains('c2')).toBe(true);
  });
});

describe('courbes de physique', () => {
  const courbe = (src: string): Extract<Block, { t: 'courbe' }> => {
    const L = parseLesson(`::: etape 1 A\n@courbe\n${src}\n@fin\n:::\n`);
    expect(L.diagnostics.filter((d) => d.severity === 'error').map((d) => d.message)).toEqual([]);
    const b = L.steps[0]?.blocks.find((x) => x.t === 'courbe');
    if (b?.t !== 'courbe') throw new Error('courbe introuvable');
    return b;
  };

  it('charge d’un condensateur : axes nommés, tangente à l’origine, lecture de τ, mesures', () => {
    const b = courbe(
      [
        'x: 0 ; 5',
        'y: 0 ; 7',
        'axes: t\\,(\\text{ms}) ; u_C\\,(\\text{V})',
        'fonction: 6(1 - e^(-x)) | u_C(t)',
        'droite: 6 | E',
        'tangente: 0 | 2',
        'lecture: 1 | \\tau | 0{,}63\\,E',
        'lecture: y = 3 | t_{1/2}',
        'mesures: 0 0 ; 1 3.8 ; 2 5.2 | 3 | mesures',
        'asymptote: 4.5'
      ].join('\n')
    );
    expect(b.names).toEqual(['t\\,(\\text{ms})', 'u_C\\,(\\text{V})']);
    const half = b.items.find((i) => i.t === 'lecture' && i.lx === 't_{1/2}');
    expect(half?.t === 'lecture' && half.x).toBeCloseTo(Math.log(2), 6);
    const c = renderCourbe(b);
    expect(c.querySelectorAll('.cv-nx, .cv-ny')).toHaveLength(2);
    expect(c.querySelectorAll('.cv-tg .draw')).toHaveLength(1);
    expect(c.querySelectorAll('.cv-rd')).toHaveLength(2);
    expect(c.querySelectorAll('.cv-lx')).toHaveLength(2);
    expect(c.querySelectorAll('.cv-ly')).toHaveLength(1);
    expect(c.querySelectorAll('.cv-ms path.gu')).toHaveLength(3);
    expect(c.querySelectorAll('.cv-vl')).toHaveLength(1);
    // la tangente à l'origine passe par (1 ; 6) : pente 6
    const tg = c.querySelector('.cv-tg path')?.getAttribute('d') ?? '';
    expect(tg.startsWith('M0.0 ')).toBe(true);
  });

  it('diagramme de Bode : abscisses logarithmiques graduées en puissances de 10', () => {
    const b = courbe('x: 10 ; 100000 | log\ny: -40 ; 5\nfonction: -10 log(1 + (x/1000)^2) | G\ngrille: oui');
    expect(b.logx).toBe(true);
    const c = renderCourbe(b);
    const ticks = [...c.querySelectorAll('.cv-tick')].map((t) => t.textContent);
    expect(ticks).toEqual(expect.arrayContaining(['101', '102', '103', '104', '105']));
    expect(c.querySelectorAll('.cv-minor').length).toBeGreaterThan(20);
    expect(c.querySelectorAll('.cv-f .draw')).toHaveLength(1);
  });

  it('signale les erreurs des nouvelles lignes', () => {
    const L = parseLesson(
      '::: etape 1 A\n@courbe\nx: -1 ; 5 | log\ntangente: 0\naxes: t\nfonction: x\nlecture: y = 50\nlecture: 1 ; 3\nmesures: 1 ; 2 3\n@fin\n:::\n'
    );
    const errs = L.diagnostics.filter((d) => d.severity === 'error').map((d) => d.message);
    expect(errs).toHaveLength(6);
    expect(errs[0]).toContain('positives');
    expect(errs[1]).toContain('fonction');
    expect(errs[3]).toContain('atteint pas y = 50');
    expect(errs[4]).toContain('n° 3');
  });
});
