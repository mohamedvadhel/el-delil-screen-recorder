import type { AnimModel, Params } from './anim';
import { param } from './param';
import { dir, mul, type Pt, type Ink, type SceneItem } from './scene';

const line = (pts: Pt[], color: Ink = 1): SceneItem => ({ t: 'path', pts, color, style: 'line' });
const label = (p: Pt, text: string, color: Ink = 1): SceneItem => ({ t: 'label', p, text, color });
const arrow = (a: Pt, b: Pt, label: string, color: Ink, force = false): SceneItem => ({
  t: 'vec',
  a,
  b,
  label,
  color,
  force
});
const knob = (p: Pt): SceneItem => ({ t: 'dot', p, color: 2, dir: [0, 1] });
const path = (fn: (x: number) => Pt, n = 80) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const tau = 2 * Math.PI;
const frequency = { symbol: 'f', label: 'Fréquence', unit: 'Hz' };
const current = param('I', 'I', 'A', -4, 4, 0.1, 2);
const field = param('B', 'B', 'T', -0.5, 0.5, 0.01, 0.3);
const noMarks = () => [];

// Fil orienté vers +x, B dans le plan xy. L est sa longueur active en cm.
const force = (angle: number, { I = 2, L = 20, B = 0.3 }: Params) =>
  angle % 180 === 0 ? 0 : 10 * I * L * B * dir(angle)[1];
const laplace: AnimModel = {
  id: 'laplace',
  title: 'Force de Laplace et orientation du champ',
  params: [current, field, param('L', 'L', 'cm', 10, 30, 1, 20)],
  sceneSeek: (x, y) => Math.round(360 + (Math.atan2(y, x) * 180) / Math.PI) % 360,
  axis: { symbol: 'θ', label: 'Angle du champ', unit: '°' },
  tmax: () => 360,
  checkpoint: () => ({ t: 90, label: 'Champ perpendiculaire' }),
  presets: [
    { t: 180, label: 'Demi-tour' },
    { t: 270, label: 'Trois quarts de tour' }
  ],
  handles: [{ id: 'I', point: ({ I = 2 }) => [I, -3.7], value: ([x]) => x }],
  forceReadoutStart: 4,
  forceCurve: true,
  curve: {
    label: 'F_z',
    unit: 'mN',
    y: force,
    range: (p) => {
      const v = Math.max(10, Math.abs(force(90, p)) * 1.15);
      return [-v, v];
    },
    marks: noMarks
  },
  scene(t, p) {
    const { I = 2, L = 20, B = 0.3 } = p;
    const f = force(t, p),
      r = L / 6;
    const out: SceneItem[] = [
      line([
        [-r, 0],
        [r, 0]
      ]),
      line([
        [-r, 0.14],
        [r, 0.14]
      ]),
      line([
        [-4, -3.7],
        [4, -3.7]
      ]),
      label([-4.6, -3.7], 'I'),
      knob([I, -3.7]),
      label([-4, -4.2], '-4'),
      label([4, -4.2], '4'),
      { t: 'circle', c: [0, 0], r: 3, color: 1, style: 'dash' }
    ];
    if (I) out.push(arrow([-Math.sign(I) * r, -0.42], [Math.sign(I) * r, -0.42], 'I', 2));
    if (B) out.push(arrow([0, 0], mul(dir(t), 6 * B), '\\vec B', 1));
    out.push({
      t: 'label',
      p: [0, 3.65],
      color: 3,
      force: true,
      text: f === 0 ? 'F=0' : f > 0 ? '\\odot\\; F_z>0\\;\\text{(sortant)}' : '\\otimes\\; F_z<0\\;\\text{(entrant)}'
    });
    return out;
  },
  readout: (t, p) => [
    ['\\theta', t, '°'],
    ['I', p.I ?? 2, 'A'],
    ['B', p.B ?? 0.3, 'T'],
    ['L', p.L ?? 20, 'cm'],
    ['F_z', force(t, p), 'mN']
  ]
};

// Barre de 20 cm et 200 g, courant imposé vers +y, champ suivant +z.
// Dessin à l’échelle : une unité vaut 5 cm, les rails mesurent 1 m et la barre
// part de leur milieu. L’animation s’arrête quand elle atteint une butée.
const accel = ({ I = 2, B = 0.3 }: Params) => I * B;
const displacement = (t: number, p: Params) => 0.5 * accel(p) * t * t;
const RAIL_SCALE = 20,
  RAIL_TRAVEL = 0.45;
const railsEnd = (p: Params) => {
  const a = Math.abs(accel(p));
  return a ? Math.min(5, Math.sqrt((2 * RAIL_TRAVEL) / a)) : 5;
};
const rails: AnimModel = {
  id: 'rails',
  title: 'Rails de Laplace',
  params: [current, { ...field, label: 'B_z' }],
  tmax: railsEnd,
  handles: [{ id: 'I', point: ({ I = 2 }) => [0, I / 2], value: ([, y]) => 2 * y }],
  forceReadoutStart: 3,
  checkpoint: (p) => (accel(p) ? { t: railsEnd(p), label: 'Bout des rails' } : { t: 1, label: 'Une seconde' }),
  curve: { label: 'x', unit: 'm', y: displacement, range: () => [-0.5, 0.5], marks: noMarks },
  scene(t, p) {
    const { B = 0.3, I = 2 } = p;
    const x = RAIL_SCALE * displacement(Math.min(t, railsEnd(p)), p);
    const out: SceneItem[] = [
      line([
        [-11.5, 0.65],
        [-11.5, 2],
        [10, 2]
      ]),
      line([
        [-11.5, -0.65],
        [-11.5, -2],
        [10, -2]
      ])
    ];
    for (const end of [-RAIL_SCALE * RAIL_TRAVEL - 0.35, RAIL_SCALE * RAIL_TRAVEL + 0.35])
      for (const y of [-2, 2])
        out.push({
          t: 'path',
          pts: [
            [end, y - 0.35],
            [end, y + 0.35]
          ],
          color: 1,
          style: 'thin'
        });
    out.push(
      { t: 'circle', c: [-11.5, 0], r: 0.65, style: 'line', color: 1 },
      label([x, 2.75], 'M'),
      label([x, -2.75], 'N'),
      label([0, -3.4], '0'),
      label([RAIL_SCALE * RAIL_TRAVEL, -3.4], '45\\,\\text{cm}')
    );
    if (I) out.push(arrow([-11.5, 0.43 * Math.sign(I)], [-11.5, -0.43 * Math.sign(I)], '', 2));
    if (B)
      for (let i = -9; i <= 9; i += 3)
        if (Math.abs(i - x) > 0.9) for (const y of [-1.2, 1.2]) out.push(label([i, y], B > 0 ? '\\odot' : '\\otimes'));
    out.push(
      line(
        [
          [x - 0.12, -2.2],
          [x - 0.12, 2.2],
          [x + 0.12, 2.2],
          [x + 0.12, -2.2],
          [x - 0.12, -2.2]
        ],
        2
      ),
      arrow([x, 0], [x, I / 2], 'I', 2),
      knob([x, I / 2]),
      arrow([x, 0], [x + 1.6 * accel(p), 0], '\\vec F', 3, true)
    );
    return out;
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['x', displacement(t, p), 'm'],
    ['v', t * accel(p), 'm/s'],
    ['F_x', 200 * accel(p), 'mN'],
    ['a', accel(p), 'm/s²']
  ]
};

// Réponse harmonique permanente pour m=0,5 kg, k=20 N/m, F₀=0,4 N.
const damping = param('h', 'h', 'kg/s', 1, 4, 0.1, 1);
function response(f: number, { h = 1 }: Params) {
  const w = tau * f,
    re = 20 - 0.5 * w * w,
    im = h * w;
  return { amplitude: 40 / Math.hypot(re, im), lag: Math.atan2(im, re) };
}
const peak = ({ h = 1 }: Params) => Math.sqrt(40 - 2 * h * h) / tau;
const springHandle = { id: 'h', point: ({ h = 1 }: Params): Pt => [2 * h - 1, -1.6], value: ([x]: Pt) => (x + 1) / 2 };
const slider = (p: Params) => [
  line([
    [1, -1.6],
    [7, -1.6]
  ]),
  label([0.4, -1.6], 'h'),
  knob(springHandle.point(p))
];
function forcedMotion(t: number, p: Params) {
  const f = p.f ?? 1;
  const { amplitude, lag } = response(f, p);
  return amplitude * Math.cos(tau * f * t - lag);
}
export function oscillations(spring: (x: number) => SceneItem[]): Record<'forcee' | 'resonance', AnimModel> {
  return {
    forcee: {
      id: 'forcee',
      title: 'Oscillation forcée et amortissement',
      params: [damping, param('f', 'f', 'Hz', 0.2, 2, 0.01, 1)],
      handles: [springHandle],
      tmax: () => 5,
      checkpoint: (p) => ({ t: 1 / (p.f ?? 1), label: 'Une période' }),
      curve: { label: 'x', unit: 'cm', y: forcedMotion, range: () => [-7, 7], marks: noMarks },
      scene(t, p) {
        const displacement = forcedMotion(t, p);
        const x = 4.2 + 0.32 * displacement;
        return [
          ...spring(displacement),
          ...slider(p),
          arrow([x, 1.55], [x + 1.4 * Math.cos(tau * (p.f ?? 1) * t), 1.55], 'F', 3)
        ];
      },
      readout: (t, p) => [
        ['t', t, 's'],
        ['x', forcedMotion(t, p), 'cm'],
        ['A', response(p.f ?? 1, p).amplitude, 'cm'],
        ['\\varphi', (response(p.f ?? 1, p).lag * 360) / tau, '°']
      ]
    },
    resonance: {
      id: 'resonance',
      title: 'Résonance mécanique en amplitude',
      params: [damping],
      handles: [springHandle],
      axis: frequency,
      tmax: () => 2,
      checkpoint: (p) => ({ t: peak(p), label: 'Amplitude maximale' }),
      curve: {
        label: 'A',
        unit: 'cm',
        y: (f, p) => response(f, p).amplitude,
        range: () => [0, 7],
        marks: (p) => [{ x: peak(p), label: 'f_r' }]
      },
      scene(f, p) {
        const a = response(f, p).amplitude;
        return [
          ...spring(a),
          ...slider(p),
          line(
            [
              [4.2 - 0.32 * a, 1.6],
              [4.2 + 0.32 * a, 1.6]
            ],
            3
          ),
          label([4.2, 2.1], '2A')
        ];
      },
      readout: (f, p) => [
        ['f', f, 'Hz'],
        ['A', response(f, p).amplitude, 'cm'],
        ['f_r', peak(p), 'Hz'],
        ['f_0', Math.sqrt(40) / tau, 'Hz']
      ]
    }
  };
}

// RLC série alimenté par 6 V efficaces. La forme multipliée par ωC admet f=0.
const natural = ({ L = 100, C = 100 }: Params) => 1 / (tau * Math.sqrt(L * C * 1e-9));
function rms(f: number, { R = 20, L = 100, C = 100 }: Params) {
  const w = tau * f,
    wc = w * C * 1e-6;
  return (6000 * wc) / Math.hypot(R * wc, w * L * 1e-3 * wc - 1);
}
const rlc: AnimModel = {
  id: 'rlc',
  title: 'Circuit RLC série et résonance',
  params: [
    param('R', 'R', 'Ω', 10, 60, 1, 20),
    param('L', 'L', 'mH', 50, 200, 5, 100),
    param('C', 'C', 'µF', 50, 200, 5, 100)
  ],
  handles: [{ id: 'R', point: ({ R = 20 }) => [R / 10, -1], value: ([x]) => 10 * x }],
  axis: frequency,
  tmax: () => 120,
  checkpoint: (p) => ({ t: natural(p), label: 'Résonance' }),
  curve: { label: 'I', unit: 'mA', y: rms, range: () => [0, 650], marks: (p) => [{ x: natural(p), label: 'f_0' }] },
  scene(f, p) {
    const i = rms(f, p);
    return [
      line([
        [0, 1.7],
        [0, 2.5],
        [1, 2.5]
      ]),
      line([
        [1, 2.2],
        [3, 2.2],
        [3, 2.8],
        [1, 2.8],
        [1, 2.2]
      ]),
      label([2, 3.35], 'R'),
      line([
        [3, 2.5],
        [4, 2.5]
      ]),
      line(path((s) => [4 + 2 * s, 2.5 + 0.38 * Math.abs(Math.sin(4 * Math.PI * s))])),
      label([5, 3.35], 'L'),
      line([
        [6, 2.5],
        [7, 2.5],
        [7, 1.45]
      ]),
      line([
        [6.5, 1.45],
        [7.5, 1.45]
      ]),
      line([
        [6.5, 1.15],
        [7.5, 1.15]
      ]),
      label([7.9, 1.3], 'C'),
      line([
        [7, 1.15],
        [7, 0],
        [0, 0],
        [0, 0.8]
      ]),
      { t: 'circle', c: [0, 1.25], r: 0.45, style: 'line', color: 1 },
      label([0, 1.25], '\\sim'),
      line([
        [1, -1],
        [6, -1]
      ]),
      knob([(p.R ?? 20) / 10, -1]),
      label([0.5, -1], 'R'),
      line([
        [1, -2],
        [7, -2]
      ]),
      line(
        [
          [1, -2],
          [1 + i / 100, -2]
        ],
        3
      ),
      label([0.5, -2], 'I')
    ];
  },
  readout: (f, p) => [
    ['f', f, 'Hz'],
    ['I', rms(f, p), 'mA'],
    ['U_R', (rms(f, p) * (p.R ?? 20)) / 1000, 'V'],
    ['f_0', natural(p), 'Hz']
  ]
};

const sum = (t: number, { phase = 0 }: Params) => Math.sin(tau * t) + Math.sin(tau * t + (phase * tau) / 360);
const interferences: AnimModel = {
  id: 'interferences',
  title: 'Interférences de deux ondes',
  params: [param('phase', '\\varphi', '°', 0, 360, 5, 0)],
  handles: [{ id: 'phase', point: ({ phase = 0 }) => [phase / 45, -5.5], value: ([x]) => 45 * x }],
  tmax: () => 3,
  checkpoint: () => ({ t: 0.25, label: 'Crête à l’origine' }),
  curve: { label: 'y', unit: 'cm', y: sum, range: () => [-2.2, 2.2], marks: noMarks },
  scene(t, p) {
    const phase = p.phase ?? 0;
    const out = [
      line([
        [0, -5.5],
        [8, -5.5]
      ]),
      knob([phase / 45, -5.5]),
      label([-0.6, -5.5], '\\varphi')
    ];
    for (const [y, id, color] of [
      [4, 'y_1', 2],
      [1.3, 'y_2', 2],
      [-2.4, 'y', 3]
    ] as const) {
      const wave = (x: number): Pt => [
        x,
        y + (color === 3 ? sum(t - x / 4, p) : Math.sin(tau * (t - x / 4 + (y === 4 ? 0 : phase / 360))))
      ];
      out.push(
        label([-0.65, y], id),
        line([
          [0, y],
          [8, y]
        ]),
        line(
          path((s) => wave(8 * s)),
          color
        ),
        { t: 'dot', p: wave(0), dir: [0, 1], color }
      );
    }
    return out;
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['\\varphi', p.phase ?? 0, '°'],
    ['y', sum(t, p), 'cm'],
    ['A', 2 * Math.abs(Math.cos(((p.phase ?? 0) * Math.PI) / 360)), 'cm']
  ]
};
export const advanced = { laplace, rails, rlc, interferences };
