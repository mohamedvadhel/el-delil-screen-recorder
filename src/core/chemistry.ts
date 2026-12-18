import { param } from './param';
import type { AnimModel, Params } from './anim';
import type { SceneItem, Ink, Pt } from './scene';

const circle = (c: Pt, r: number, color: Ink, style: 'thin' | 'fill' = 'fill'): SceneItem => ({
  t: 'circle',
  c,
  r,
  color,
  style
});
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const path = (pts: Pt[], color: Ink = 1, tint = false): SceneItem => ({
  t: 'path',
  pts,
  color,
  tint,
  closed: tint,
  style: 'line'
});

// Hydrogène 1s, intégrale de la densité radiale 4 r² exp(-2r/a) / a³.
const bohr = 52.92;
export function probability(r: number) {
  const u = (2 * r) / bohr;
  return 100 * (1 - Math.exp(-u) * (1 + u + (u * u) / 2));
}
// Les frontières de couches équiprobables sont indépendantes du rayon examiné.
const shells = Array.from({ length: 25 }, (_, i) => {
  let lo = 0,
    hi = 300;
  for (let k = 0; k < 12; k++) {
    const mid = (lo + hi) / 2;
    if (probability(mid) < (100 * (i + 1)) / 26) lo = mid;
    else hi = mid;
  }
  return hi;
});
const atome: AnimModel = {
  id: 'atome',
  title: 'Hydrogène dans son état fondamental',
  params: [],
  axis: { symbol: 'r', label: 'Rayon', unit: 'pm' },
  tmax: () => 300,
  checkpoint: () => ({ t: bohr, label: 'Rayon de Bohr' }),
  curve: {
    label: 'P',
    unit: '\\%',
    y: probability,
    range: () => [0, 100],
    marks: () => [{ x: bohr, y: probability(bohr), label: 'a_0' }]
  },
  scene(r) {
    const items: SceneItem[] = [circle([0, 0], 5, 3), circle([0, 0], 300, 1, 'thin')];
    for (const radius of shells) items.push(circle([0, 0], radius, radius <= r ? 2 : 1, 'thin'));
    items.push(
      circle([0, 0], r, 2, 'thin'),
      path(
        [
          [0, 0],
          [r, 0]
        ],
        2
      ),
      circle([r, 0], 4, 2)
    );
    return items;
  },
  readout: (r) => [
    ['r', r, 'pm'],
    ['P(R\\le r)', probability(r), '%']
  ]
};

// H₂, potentiel de Morse approché. Rapprochement imposé à l'écran.
const bond = 74.14;
const distance = (t: number, { r0 = 200 }: Params) => r0 + ((45 - r0) * t) / 8;
export const potential = (r: number) => 458 * ((1 - Math.exp(-0.0194 * (r - bond))) ** 2 - 1);
const liaison: AnimModel = {
  id: 'liaison',
  title: 'Liaison entre deux atomes d’hydrogène',
  params: [param('r0', 'r_0', 'pm', 100, 250, 5, 200)],
  handles: [{ id: 'r0', point: ({ r0 = 200 }) => [r0, 0], value: ([x]) => x }],
  tmax: () => 8,
  relativePadding: 0.16,
  checkpoint: ({ r0 = 200 }) => ({ t: (8 * (r0 - bond)) / (r0 - 45), label: 'Équilibre' }),
  curve: {
    label: 'E_p',
    unit: 'kJ/mol',
    y: (t, p) => potential(distance(t, p)),
    range: () => [-500, 50],
    marks: () => [{ y: -458, label: 'E_{min}' }]
  },
  scene(t, p) {
    const r = distance(t, p);
    const out: SceneItem[] = [];
    for (const x of [0, r]) {
      out.push(circle([x, 0], 37, 2, 'thin'), circle([x, 0], 4, 3), label([x, 52], 'H'));
    }
    out.push(
      path([
        [0, -48],
        [r, -48]
      ]),
      label([r / 2, -65], 'r')
    );
    // Schéma de Lewis, le doublet partagé est mis en évidence au voisinage du minimum.
    const d = Math.max(0, (r - bond) / 2);
    for (const sign of [-1, 1]) out.push(circle([r / 2 + sign * d, sign * 6], 3, 2));
    return out;
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['r', distance(t, p), 'pm'],
    ['E_p', potential(distance(t, p)), 'kJ/mol']
  ]
};

const remaining = (t: number, { c0 = 80, k = 0.3 }: Params) => c0 * Math.exp(-k * t);
const half = ({ k = 0.3 }: Params) => Math.LN2 / k;
const kinetics: AnimModel = {
  id: 'cinetique',
  title: 'Transformation du premier ordre · A → B',
  params: [param('c0', 'C_0', 'mmol/L', 20, 100, 5, 80), param('k', 'k', 's⁻¹', 0.1, 1, 0.05, 0.3)],
  tmax: () => 10,
  checkpoint: (p) => ({ t: half(p), label: 'Demi-réaction' }),
  curve: {
    label: '[A]',
    unit: 'mmol/L',
    y: remaining,
    range: (p) => [0, (p.c0 ?? 80) * 1.1],
    marks: (p) => [{ x: half(p), y: (p.c0 ?? 80) / 2, label: 't_{1/2}' }]
  },
  handles: [{ id: 'c0', point: ({ c0 = 80 }) => [1, c0 / 20], value: ([, y]) => 20 * y }],
  scene(t, p) {
    const a = remaining(t, p),
      b = (p.c0 ?? 80) - a;
    const out: SceneItem[] = [
      path([
        [0, 0],
        [0, 5],
        [2, 5],
        [2, 0],
        [0, 0]
      ]),
      path([
        [4, 0],
        [4, 5],
        [6, 5],
        [6, 0],
        [4, 0]
      ]),
      label([1, -0.6], 'A'),
      label([5, -0.6], 'B'),
      label([3, 2.5], '\\longrightarrow')
    ];
    for (const [x, y, c] of [
      [0, a / 20, 2],
      [4, b / 20, 3]
    ] as const)
      out.push(
        path(
          [
            [x, 0],
            [x, y],
            [x + 2, y],
            [x + 2, 0]
          ],
          c,
          true
        )
      );
    return out;
  },
  readout(t, p) {
    const a = remaining(t, p);
    return [
      ['t', t, 's'],
      ['[A]', a, 'mmol/L'],
      ['[B]', (p.c0 ?? 80) - a, 'mmol/L'],
      ['v', (p.k ?? 0.3) * a, 'mmol/L/s']
    ];
  }
};

// Excès analytique d’acide fort en mol/L, avec autoprotolyse de l’eau à 25 °C.
export const ph = (excess: number) => 7 - Math.asinh(excess / 2e-7) / Math.LN10;
const eq = ({ va = 20, ca = 50, cb = 50 }: Params) => (va * ca) / cb;
function solution(titration: boolean): AnimModel {
  const excess = (v: number, { va = 20, ca = 50, cb = 50 }: Params) => (va * ca - (titration ? cb * v : 0)) / (va + v);
  const acidity = (v: number, p: Params) => ph(excess(v, p) / 1000);
  const end = (p: Params) => (titration ? 2 * eq(p) : 4 * (p.va ?? 20));
  // Échelle commune à tous les volumes initiaux pour un même rapport de concentrations.
  const scale = (p: Params) => 6 * (1 + end(p) / (p.va ?? 20));
  return {
    id: titration ? 'dosage' : 'dilution',
    title: titration ? 'Dosage de HCl par NaOH' : 'Dilution de HCl',
    axis: { symbol: 'V', label: 'Volume versé', unit: 'mL' },
    params: [
      param('va', 'V_A', 'mL', 10, 30, 1, 20),
      param('ca', 'C_A', 'mmol/L', 25, 100, 5, 50),
      ...(titration ? [param('cb', 'C_B', 'mmol/L', 25, 100, 5, 50)] : [])
    ],
    handles: [{ id: 'va', point: (p) => [2, (p.va ?? 20) / scale(p)], value: ([, y], p) => scale(p) * y }],
    tmax: end,
    checkpoint: (p) => (titration ? { t: eq(p), label: 'Équivalence' } : { t: p.va ?? 20, label: 'Volume doublé' }),
    curve: titration
      ? {
          label: '\\mathrm{pH}',
          unit: '',
          y: acidity,
          range: () => [0, 14],
          marks: (p) => [{ x: eq(p), y: 7, label: 'E' }]
        }
      : { label: 'C', unit: 'mmol/L', y: excess, range: (p) => [0, 1.1 * (p.ca ?? 50)], marks: () => [] },
    scene(v, p) {
      const level = ((p.va ?? 20) + v) / scale(p);
      const h = 6.5 + 4 * (1 - v / end(p));
      const color = titration && v >= eq(p) ? (v > eq(p) ? 2 : 1) : 3;
      const items: SceneItem[] = [
        path([
          [-2, 5.3],
          [-2, 0],
          [2, 0],
          [2, 5.3]
        ]),
        path(
          [
            [-2, 0],
            [-2, level],
            [2, level],
            [2, 0]
          ],
          color,
          true
        ),
        path([
          [-0.32, 10.7],
          [-0.32, 6.5],
          [0, 5.6],
          [0.32, 6.5],
          [0.32, 10.7]
        ]),
        path(
          [
            [-0.32, 6.5],
            [-0.32, h],
            [0.32, h],
            [0.32, 6.5]
          ],
          2,
          true
        ),
        label([2.35, 9.5], titration ? '\\mathrm{NaOH}' : '\\mathrm{H_2O}'),
        label(
          [0, -0.65],
          titration
            ? v < eq(p)
              ? '\\mathrm{H_3O^+}'
              : v > eq(p)
                ? '\\mathrm{OH^-}'
                : '\\mathrm{pH}=7'
            : '\\mathrm{HCl}'
        )
      ];
      // Support, pince, graduations et robinet. L’échelle suit le volume maximal de l’essai.
      items.push(
        path([
          [-4, 0],
          [-2.6, 0],
          [-3.3, 0],
          [-3.3, 10.6]
        ]),
        path([
          [-3.3, 8.8],
          [-0.32, 8.8]
        ]),
        path([
          [-0.55, 6.15],
          [0.55, 6.15]
        ]),
        circle([0, 6.15], 0.16, 1, 'thin')
      );
      for (let j = 0; j <= 20; j++)
        items.push(
          path([
            [-0.32, 6.5 + j / 5],
            [j % 5 ? -0.12 : 0.12, 6.5 + j / 5]
          ])
        );
      if (titration)
        items.push(
          path([
            [1.2, 0.12],
            [1.2, 6.2],
            [3, 6.2],
            [3, 5.2]
          ]),
          path([
            [2.6, 5.2],
            [5.6, 5.2],
            [5.6, 3.6],
            [2.6, 3.6],
            [2.6, 5.2]
          ]),
          label([4.1, 4.4], '\\mathrm{pH}'),
          circle([1.2, 0.15], 0.1, 1),
          path(
            [
              [-0.55, 0.15],
              [0.55, 0.15]
            ],
            1
          )
        );
      if (v > 0 && v < end(p)) items.push(circle([0, 5.6 - (((v / end(p)) * 24) % 1) * (5.6 - level)], 0.09, 2));
      if (!titration)
        for (let i = 0; i < 12; i++)
          items.push(circle([(i % 4) - 1.5, (level * (Math.floor(i / 4) + 0.5)) / 3], 0.07, 3));
      return items;
    },
    readout(v, p) {
      const rows: [string, number, string][] = [
        ['V', v, 'mL'],
        ['V_{tot}', (p.va ?? 20) + v, 'mL'],
        ['\\mathrm{pH}', acidity(v, p), '']
      ];
      if (titration) rows.push(['V_E', eq(p), 'mL']);
      else rows.push(['C', excess(v, p), 'mmol/L'], ['n', ((p.va ?? 20) * (p.ca ?? 50)) / 1000, 'mmol']);
      return rows;
    }
  };
}
export const chemistry = { atome, liaison, cinetique: kinetics, dilution: solution(false), dosage: solution(true) };
