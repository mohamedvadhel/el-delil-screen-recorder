import type { AnimModel, Params, ParamSpec } from './anim';
import { add, type Pt, type Ink, type SceneItem } from './scene';

function param(
  id: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  def: number
): ParamSpec {
  return { id, label, unit, min, max, step, def };
}
const line = (pts: Pt[], color: Ink = 1): SceneItem => ({ t: 'path', pts, color, style: 'line' });
const vector = (a: Pt, d: Pt, label: string, color: Ink): SceneItem => ({
  t: 'vec',
  a,
  b: add(a, d),
  label: '\\vec ' + label,
  color
});
const time = (t: number): [string, number, string] => ['t', t, 's'];

// Deux forces imposées, une troisième réglable. Masse ponctuelle de 1 kg au repos à t = 0.
function resultant({ fx = 3, fy = 4, p = 8 }: Params): Pt {
  return [fx - 3, fy + 4 - p];
}
function speed(t: number, p: Params) {
  return t * Math.hypot(...resultant(p));
}
const forces: AnimModel = {
  id: 'troisforces',
  title: 'Trois forces concourantes',
  relativePadding: 0.16,
  forceReadoutStart: 2,
  params: [
    param('fx', 'F_x', 'N', -8, 8, 0.5, 3),
    param('fy', 'F_y', 'N', -8, 8, 0.5, 4),
    param('p', 'P', 'N', 1, 12, 0.5, 8)
  ],
  handles: [
    { id: 'fx', point: ({ fx = 3, fy = 4 }) => [fx, fy], value: ([x]) => x, second: { id: 'fy', value: ([, y]) => y } }
  ],
  tmax: () => 1,
  curve: { label: 'v', unit: 'm/s', range: (p) => [0, Math.max(1, 1.1 * speed(1, p))], y: speed, marks: () => [] },
  scene(t, p) {
    const [x, y] = resultant(p),
      a: Pt = [(x * t * t) / 2, (y * t * t) / 2];
    const f: Pt = [p.fx ?? 3, p.fy ?? 4];
    return [
      { t: 'path', pts: [[0, 0], a], style: 'dash', color: 1 },
      { t: 'circle', c: a, r: 0.29, style: 'fill', color: 1 },
      vector(a, [-3, 4], 'T', 1),
      vector(a, [0, -(p.p ?? 8)], 'P', 3),
      vector(a, f, 'F', 2)
    ];
  },
  components: (t, p) => {
    const [x, y] = resultant(p),
      a: Pt = [(x * t * t) / 2, (y * t * t) / 2];
    const h: Pt = [p.fx ?? 3, 0],
      v: Pt = [0, p.fy ?? 4];
    return [
      vector(a, h, 'F_x', 2),
      vector(a, v, 'F_y', 2),
      { t: 'path', pts: [add(a, h), add(add(a, h), v), add(a, v)], style: 'dash', color: 2 }
    ];
  },
  readout(t, p) {
    const [x, y] = resultant(p);
    return [time(t), ['v', speed(t, p), 'm/s'], ['R_x', x, 'N'], ['R_y', y, 'N'], ['R', Math.hypot(x, y), 'N']];
  }
};

// Le levier est maintenu horizontal. On étudie le signe du moment des deux charges.
function lever(t: number, { d = 0.8, f1 = 10, f2 = 8 }: Params) {
  const right = t / 2,
    leftMoment = d * f1,
    rightMoment = -right * f2;
  return { right, leftMoment, rightMoment, sum: leftMoment + rightMoment, balance: (2 * leftMoment) / f2 };
}
const levier: AnimModel = {
  id: 'levier',
  title: 'Moments autour du pivot',
  relativePadding: 0.13,
  forceReadoutStart: 2,
  params: [
    param('d', 'd_1', 'm', 0.2, 1, 0.05, 0.8),
    param('f1', 'F_1', 'N', 1, 10, 0.5, 10),
    param('f2', 'F_2', 'N', 5, 15, 0.5, 8)
  ],
  handles: [{ id: 'd', point: ({ d = 0.8 }) => [-d, 0], value: ([x]) => -x }],
  tmax: () => 4,
  checkpoint: (p) => ({ label: 'Équilibre', t: lever(0, p).balance }),
  curve: {
    label: 'M',
    unit: 'N·m',
    range: (p) => [lever(4, p).sum - 1, lever(0, p).sum + 1],
    y: (t, p) => lever(t, p).sum,
    marks: (p) => [{ x: lever(0, p).balance, y: 0, label: 'E' }]
  },
  scene(t, p) {
    const { right } = lever(t, p),
      d = p.d ?? 0.8;
    return [
      line([
        [-1.1, 0],
        [2.1, 0]
      ]),
      line([
        [0, 0],
        [-0.15, -0.25],
        [0.15, -0.25],
        [0, 0]
      ]),
      { t: 'label', p: [0, 0.25], text: 'O', color: 1 },
      { t: 'circle', c: [-d, 0], r: 0.055, style: 'fill', color: 2 },
      { t: 'circle', c: [right, 0], r: 0.055, style: 'fill', color: 3 },
      vector([-d, 0], [0, -(p.f1 ?? 10) / 10], 'F_1', 2),
      vector([right, 0], [0, -(p.f2 ?? 8) / 10], 'F_2', 3)
    ];
  },
  readout(t, p) {
    const z = lever(t, p);
    return [
      time(t),
      ['d_2', z.right, 'm'],
      ['M_1', z.leftMoment, 'N·m'],
      ['M_2', z.rightMoment, 'N·m'],
      ['M', z.sum, 'N·m']
    ];
  }
};

// Immersion imposée d'un cube. Le volume est exprimé en litres dans le cours.
function fluid(t: number, { rho = 1000, volume = 1, m = 0.8, g = 10 }: Params) {
  const displaced = volume * Math.min(1, t / 4);
  const buoyancy = (rho * g * displaced) / 1000,
    weight = m * g;
  return { displaced, buoyancy, weight, hold: weight - buoyancy };
}
const archimede: AnimModel = {
  id: 'archimede',
  title: 'Poussée d’Archimède',
  relativePadding: 0.08,
  forceReadoutStart: 2,
  params: [
    param('rho', '\\rho', 'kg/m³', 500, 1500, 10, 1000),
    param('volume', 'V', 'L', 0.5, 3, 0.1, 1),
    param('m', 'm', 'kg', 0.2, 3, 0.1, 0.8),
    param('g', 'g', 'm/s²', 1, 10, 0.01, 10)
  ],
  tmax: () => 6,
  checkpoint: () => ({ label: 'Immersion totale', t: 4 }),
  curve: {
    label: 'F_A',
    unit: 'N',
    range: (p) => [0, 1.2 * fluid(4, p).buoyancy],
    y: (t, p) => fluid(t, p).buoyancy,
    marks: (p) => [{ x: 4, y: fluid(4, p).buoyancy, label: 'I' }]
  },
  scene(t, p) {
    const { buoyancy, weight, hold } = fluid(t, p);
    const side = Math.cbrt(p.volume ?? 1),
      r = side / 2,
      b = (-side * t) / 4;
    const scale = 1.2 / Math.max(weight, fluid(4, p).buoyancy);
    return [
      {
        t: 'path',
        pts: [
          [-2, 0],
          [-2, -3],
          [2, -3],
          [2, 0]
        ],
        closed: true,
        tint: true,
        color: 2,
        style: 'thin'
      },
      {
        t: 'path',
        pts: [
          [-r, b],
          [r, b],
          [r, Math.min(0, b + side)],
          [-r, Math.min(0, b + side)]
        ],
        closed: true,
        tint: true,
        color: 2,
        style: 'thin'
      },
      line([
        [-2, 0.4],
        [-2, -3],
        [2, -3],
        [2, 0.4]
      ]),
      line(
        [
          [-2, 0],
          [2, 0]
        ],
        2
      ),
      line([
        [-r, b],
        [r, b],
        [r, b + side],
        [-r, b + side],
        [-r, b]
      ]),
      // Indicateur déporté pour distinguer les trois forces verticales.
      vector([1.42, b + r], [0, hold * scale], 'F_m', 1),
      vector([0, b + r], [0, -weight * scale], 'P', 3),
      vector([0, b + Math.min(side, -b) / 2], [0, buoyancy * scale], 'F_A', 2)
    ];
  },
  readout(t, p) {
    const z = fluid(t, p);
    return [time(t), ['V_i', z.displaced, 'L'], ['P', z.weight, 'N'], ['F_A', z.buoyancy, 'N'], ['F_m', z.hold, 'N']];
  }
};
export const statics = { troisforces: forces, levier, archimede };
