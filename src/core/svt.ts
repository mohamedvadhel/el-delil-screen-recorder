import type { AnimModel, Params } from './anim';
import { param } from './param';
import type { Ink, Pt, SceneItem } from './scene';

const path = (pts: Pt[], color: Ink = 1, fill = false): SceneItem => ({
  t: 'path',
  pts,
  color,
  style: color === 1 ? 'thin' : 'line',
  closed: fill,
  tint: fill
});
const text = (x: number, y: number, s: string): SceneItem => ({
  t: 'label',
  p: [x, y],
  text: '\\text{' + s + '}',
  color: 1
});
const dot = (x: number, y: number, color: Ink = 3): SceneItem => ({ t: 'dot', p: [x, y], dir: [0, 1], color });
const ellipse = (x: number, y: number, w: number, h: number, color: Ink = 1): SceneItem =>
  path(
    Array.from({ length: 65 }, (_, i) => {
      const a = (i * Math.PI) / 32;
      return [x + w * Math.cos(a), y + h * Math.sin(a)];
    }),
    color,
    true
  );
const ramp = (x: number) => Math.max(0, Math.min(1, x));
const cycle = { symbol: 's', unit: '%', label: 'Progression' };
const hundred = () => 100;
const marks = () => [];

// Une seule paire d’homologues déjà répliqués. Chaque trait représente une chromatide.
function division(meiosis: boolean): AnimModel {
  const cells = (s: number) => (meiosis ? (s >= 90 ? 4 : s >= 45 ? 2 : 1) : s >= 90 ? 2 : 1);
  const dna = (s: number) => 4 / cells(s);
  return {
    id: meiosis ? 'meiose' : 'mitose',
    title: meiosis ? 'Méiose · deux divisions' : 'Mitose · une division',
    axis: cycle,
    params: [],
    tmax: hundred,
    checkpoint: () => (meiosis ? { label: 'Fin de méiose I', t: 45 } : { label: 'Métaphase', t: 30 }),
    curve: { label: 'ADN/C', unit: '', range: () => [0, 5], marks, y: dna, jumps: meiosis ? [45, 90] : [90] },
    readout: (s) => [
      ['s', s, '%'],
      ['N_{\\text{cellules}}', cells(s), ''],
      ['ADN/\\text{cellule}', dna(s), 'C']
    ],
    scene(s) {
      const out: SceneItem[] = [];
      const second = meiosis && s >= 45;
      const u = meiosis ? s * 2 - (second ? 90 : 0) : s;
      const align = ramp(u / 28),
        split = ramp((u - 36) / 42);
      const stage = u < 28 ? 'Prophase' : u < 36 ? 'Métaphase' : u < 78 ? 'Anaphase' : u < 90 ? 'Télophase' : 'Fin';
      out.push(
        text(0, 3.45, meiosis && s === 45 ? 'Fin de méiose I' : stage + (meiosis ? (second ? ' II' : ' I') : ''))
      );
      if (cells(s) === 1) out.push(ellipse(0, 0, 4.5, 2.85));
      else
        for (const side of [-1, 1]) {
          if (cells(s) === 2) out.push(ellipse(side * 2.25, 0, 2.1, 2.85));
          else for (const row of [-1, 1]) out.push(ellipse(side * 2.25, row * 1.45, 1.9, 1.32));
        }
      for (const side of [-1, 1]) {
        const color = side < 0 ? 2 : 3;
        for (const sister of [-1, 1]) {
          const x = second
            ? side * 2.25
            : meiosis
              ? side * (0.65 + 1.1 * (1 - align) + 1.6 * split)
              : side * 1.4 * (1 - align) + sister * 2.25 * split;
          const y = second ? sister * 1.45 * split : meiosis ? side * 0.6 * (1 - align) : side * 1.05;
          const open = meiosis && !second ? 1 : 1 - split;
          const w = sister * 0.37 * open;
          const ends: Pt[] = second
            ? [
                [x - 0.8, y - w],
                [x, y],
                [x + 0.8, y + w]
              ]
            : [
                [x - w, y - 0.78],
                [x, y],
                [x + w, y + 0.78]
              ];
          if (u >= 20 && u < 78) {
            const pole: Pt = second ? [x, sister * 2.45] : [3.65 * (meiosis ? side : sister), 0];
            out.push(path([pole, [x, y]]));
          }
          out.push(path(ends, color), dot(x, y, color));
        }
      }
      return out;
    }
  };
}

const copies = (id: string, label: string) => ({ ...param(id, label, '', 0, 2, 1, 1), integer: true });
const allele = (i: number, n: number) => (i < n ? 'A' : 'a');
function outcomes({ p1 = 1, p2 = 1 }: Params) {
  return Array.from({ length: 4 }, (_, i) => [allele(i % 2, p1), allele(Math.floor(i / 2), p2)].sort().join(''));
}
const cross: AnimModel = {
  id: 'croisement',
  title: 'Croisement à un locus',
  params: [copies('p1', 'A_1'), copies('p2', 'A_2')],
  axis: { symbol: 'k', unit: '', label: 'Cases révélées', discrete: true },
  tmax: () => 4,
  checkpoint: () => ({ label: 'Échiquier complet', t: 4 }),
  curve: {
    label: 'P_k(aa)',
    unit: '\\%',
    range: () => [0, 100],
    marks,
    y: (k, p) =>
      25 *
      outcomes(p)
        .slice(0, k)
        .filter((g) => g === 'aa').length
  },
  scene(k, p) {
    const out: SceneItem[] = [];
    for (const i of [0, 1, 2]) {
      out.push(
        path([
          [i * 2, 0],
          [i * 2, -4]
        ]),
        path([
          [0, -i * 2],
          [4, -i * 2]
        ])
      );
      if (i < 2) out.push(text(1 + i * 2, 1, allele(i, p.p1 ?? 1)), text(-1, -1 - i * 2, allele(i, p.p2 ?? 1)));
    }
    outcomes(p).forEach((g, i) => {
      if (i >= k) return;
      const x = 2 * (i % 2),
        y = -2 * Math.floor(i / 2);
      out.push(
        path(
          [
            [x, y],
            [x + 2, y],
            [x + 2, y - 2],
            [x, y - 2]
          ],
          g === 'aa' ? 3 : 2,
          true
        ),
        text(x + 1, y - 1, g)
      );
    });
    return out;
  },
  readout(k, p) {
    const seen = outcomes(p).slice(0, k);
    return [
      ['k', k, ''],
      ...['AA', 'Aa', 'aa'].map((g): [string, number, string] => [
        'P_k(' + g + ')',
        25 * seen.filter((v) => v === g).length,
        '%'
      ])
    ];
  }
};

// Profil illustratif en millisecondes, décalé selon la distance au point d’observation.
export function voltage(t: number) {
  return -70 + 100 * ramp(t / 0.8) - 110 * ramp((t - 0.8) / 1.2) + 10 * ramp((t - 2) / 1.5);
}
const potential = (t: number, { x = 40, v = 20 }: Params) => voltage(t - x / v);
const nerve: AnimModel = {
  id: 'axone',
  title: 'Propagation du potentiel d’action',
  axis: { symbol: 't', unit: 'ms', label: 'Temps' },
  tmax: () => 12,
  params: [param('x', 'x', 'mm', 10, 80, 1, 40), param('v', 'v', 'm/s', 10, 40, 1, 20)],
  handles: [{ id: 'x', point: ({ x = 40 }) => [x, 16], value: ([x]) => x }],
  checkpoint: ({ x = 40, v = 20 }) => ({ label: 'Pic à la sonde', t: x / v + 0.8 }),
  curve: { label: 'V_m', unit: 'mV', range: () => [-90, 45], marks, y: potential },
  scene(t, { x = 40, v = 20 }) {
    const out: SceneItem[] = [
      path([
        [0, 6],
        [90, 6]
      ]),
      path([
        [0, -6],
        [90, -6]
      ]),
      { t: 'vec', a: [15, -17], b: [75, -17], color: 1 },
      path(
        [
          [x, 16],
          [x, 0]
        ],
        2
      ),
      dot(x, 16, 2),
      text(x, 23, 'Sonde')
    ];
    for (let i = 0; i <= 90; i += 3) {
      const value = voltage(t - i / v);
      if (Math.abs(value + 70) > 0.01)
        out.push(
          path(
            [
              [i, -5],
              [i, 5]
            ],
            value > -70 ? 3 : 2
          )
        );
    }
    return out;
  },
  readout: (t, p) => [
    ['t', t, 'ms'],
    ['x', p.x ?? 40, 'mm'],
    ['v', p.v ?? 20, 'm/s'],
    ['V_m', potential(t, p), 'mV']
  ]
};

// Fraction du volume d’éjection systolique déjà sortie ou rentrée. L’éjection suit un
// débit nul au début et à la fin, maximal vers le premier tiers. Le remplissage est
// rapide au début de la diastole (environ 65 %), presque nul pendant la diastasis,
// puis la contraction de l’oreillette apporte le dernier quart.
const ejected = (u: number) => 6 * u * u - 8 * u ** 3 + 3 * u ** 4;
const filled = (s: number) => {
  const fast = ramp((s - 50) / 18),
    slow = ramp((s - 68) / 17),
    atrial = ramp((s - 85) / 15);
  return 0.65 * (1 - (1 - fast) ** 2) + 0.1 * slow + 0.25 * atrial * atrial * (3 - 2 * atrial);
};
const volume = (s: number, { vtd = 120, vts = 50 }: Params) =>
  s < 8 ? vtd : s < 40 ? vtd - (vtd - vts) * ejected((s - 8) / 32) : s < 50 ? vts : vts + (vtd - vts) * filled(s);
const phase = (s: number) =>
  s < 8
    ? 'Contraction isovolumique'
    : s < 40
      ? 'Éjection'
      : s < 50
        ? 'Relaxation isovolumique'
        : s < 68
          ? 'Remplissage rapide'
          : s < 85
            ? 'Remplissage lent'
            : s < 100
              ? 'Contraction de l’oreillette'
              : 'Fin de diastole';

// Ventricule en demi-ellipsoïde allongé, une unité du dessin vaut 1 cm : 5 cm de
// diamètre et 9 mm de paroi pour 120 mL. Le petit axe varie plus que le grand axe,
// comme dans un vrai ventricule, et le muscle garde un volume constant : la paroi
// s’épaissit quand la cavité se vide.
const BASE = 1.95,
  CENTER = 1.3;
const cavity = (v: number) => {
  const r = Math.max(0.05, v / 120);
  return { a: 2.5 * r ** 0.4, l: 4.2 * r ** 0.2 };
};
const MUSCLE = 3.4 * 3.4 * 5.1 - 2.5 * 2.5 * 4.2;
export function wall(v: number) {
  const { a, l } = cavity(v);
  let lo = 0,
    hi = 4;
  for (let i = 0; i < 40; i++) {
    const w = (lo + hi) / 2;
    if ((a + w) ** 2 * (l + w) - a * a * l > MUSCLE) hi = w;
    else lo = w;
  }
  return { a, l, w: (lo + hi) / 2 };
}
const arc = (a: number, l: number, from: number, to: number): Pt[] =>
  Array.from({ length: 41 }, (_, i) => {
    const t = from + ((to - from) * i) / 40;
    return [a * Math.cos(t), CENTER + l * Math.sin(t)];
  });
// Angles où l’ellipse rejoint la base du ventricule, côté gauche et côté droit.
const baseAngles = (l: number) => {
  const t = Math.asin(Math.min(1, (BASE - CENTER) / l));
  return [Math.PI - t, 2 * Math.PI + t] as const;
};
const heart: AnimModel = {
  id: 'coeur',
  title: 'Cycle du ventricule gauche',
  axis: cycle,
  tmax: hundred,
  params: [
    param('fc', 'f', 'bpm', 50, 120, 1, 75),
    param('vtd', 'V_{TD}', 'mL', 100, 150, 5, 120),
    param('vts', 'V_{TS}', 'mL', 30, 80, 5, 50)
  ],
  checkpoint: () => ({ label: 'Fin de l’éjection', t: 40 }),
  presets: [
    { t: 8, label: 'Ouverture aortique' },
    { t: 50, label: 'Ouverture mitrale' },
    { t: 85, label: 'Systole auriculaire' }
  ],
  curve: { label: 'V', unit: 'mL', range: () => [0, 160], marks, y: volume },
  scene(s, p) {
    const { a, l, w } = wall(volume(s, p));
    const [inL, inR] = baseAngles(l),
      [outL, outR] = baseAngles(l + w);
    const inner = arc(a, l, inL, inR),
      outer = arc(a + w, l + w, outL, outR);
    // L’oreillette se contracte légèrement à la fin de la diastole.
    const squeeze = 1 - 0.12 * Math.sin(Math.PI * ramp((s - 85) / 15));
    const atrium = (
      [
        [-1.75, 1.95],
        [-2.65, 2.2],
        [-3.05, 3],
        [-2.8, 3.85],
        [-2.2, 4.2],
        [-1.4, 4.25],
        [-0.8, 3.8],
        [-0.55, 3],
        [-0.75, 1.95]
      ] as Pt[]
    ).map(([x, y]): Pt => [-1.25 + (x + 1.25) * squeeze, 1.95 + (y - 1.95) * squeeze]);
    const out: SceneItem[] = [
      // Coupe schématique du cœur gauche, de l’oreillette à la crosse aortique.
      path(atrium, 3),
      text(-1.95, 3.25, 'OG'),
      path(
        [
          [0.75, 1.95],
          [1, 3.4],
          [1.4, 4],
          [2, 4.3],
          [2.8, 4.3],
          [3.5, 4],
          [3.9, 3.4],
          [4, 1.3],
          [3.15, 1.3],
          [3.05, 3],
          [2.75, 3.35],
          [2.3, 3.35],
          [2, 3.1],
          [1.75, 1.95]
        ],
        3
      ),
      text(2.5, 5, 'Aorte'),
      path(
        [
          [-0.75, 1.95],
          [0.75, 1.95]
        ],
        3
      ),
      // Myocarde : anneau entre la cavité et la surface externe.
      path([...outer, ...inner.slice().reverse()], 3, true),
      path([[-1.75, BASE], inner[0] ?? [-a, BASE]], 3),
      path([inner.at(-1) ?? [a, BASE], [1.75, BASE]], 3),
      text(0, CENTER - 0.4 * l, 'VG'),
      text(0, CENTER - 6.4, phase(s))
    ];
    for (const side of [-1, 1]) {
      const x = side * 1.25;
      const open = side === 1 ? s >= 8 && s < 40 : s >= 50 && s < 100;
      for (const d of [-1, 1])
        out.push(
          path(
            [
              [x + d * 0.48, 1.9],
              [x + (open ? d * 0.38 : 0), 1.9 + side * (open ? 0.56 : 0.16)]
            ],
            1
          )
        );
      if (open) out.push({ t: 'vec', a: [x, 1.9 - side * 0.96], b: [x, 1.9 + side * 0.96], color: 2 });
    }
    return out;
  },
  readout(s, p) {
    const ves = (p.vtd ?? 120) - (p.vts ?? 50),
      f = p.fc ?? 75;
    return [
      ['t', (0.6 * s) / f, 's'],
      ['V', volume(s, p), 'mL'],
      ['VES', ves, 'mL'],
      ['Q', (ves * f) / 1000, 'L/min'],
      ['e', 10 * wall(volume(s, p)).w, 'mm']
    ];
  }
};
export const svt = { mitose: division(false), meiose: division(true), croisement: cross, axone: nerve, coeur: heart };
