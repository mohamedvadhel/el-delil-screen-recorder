import { advanced, oscillations } from './advanced';
import { rand } from './random';
import { geometry3d } from './geometry3d';
import { space } from './space';
import { parseCustom } from './custom';
import { svt } from './svt';
import { maths } from './maths';
import { param as P } from './param';
import { chemistry } from './chemistry';
import { electricity } from './electricity';
import { statics } from './statics';
import { inclines } from './incline';
import { kinematics } from './kinematics';
import { dynamics } from './dynamics';
import { magnetism } from './magnetism';
import { optics } from './optics';
import { acids, biology } from './biochem';
import { classics } from './classics';
/**
 * Animations pilotées (bloc @animation) : modèles physiques calculés à chaque instant t.
 * Chaque modèle donne la scène à l'instant t (src/core/scene.ts), la grandeur suivie sur sa courbe
 * et la lecture des valeurs. Le professeur pilote le temps (lecture, pause, pas à pas, ralenti)
 * et les paramètres (curseurs) : rien ne démarre seul.
 * TypeScript pur, sans DOM.
 */
import { add, mul, type Pt, type SceneItem } from './scene';
import type { Diagnostic } from './types';

export const G = 9.8;

export interface ParamSpec {
  integer?: boolean;
  id: string;
  /** Nom en LaTeX. */
  label: string;
  /** Unité en texte simple (affichée telle quelle). */
  unit: string;
  min: number;
  max: number;
  step: number;
  def: number;
}
export type Params = Record<string, number>;

export interface CurveSpec {
  jumps?: number[];
  /** Nom de la grandeur et de son unité (LaTeX). */
  label: string;
  unit: string;
  y: (t: number, p: Params) => number;
  range: (p: Params) => [number, number];
  /** Repères : temps caractéristique, asymptote… */
  marks: (p: Params) => { x?: number; y?: number; label: string }[];
}

interface Axis {
  symbol: string;
  unit: string;
  label: string;
  min?: number;
  discrete?: boolean;
}
export interface AnimModel {
  space?: boolean;
  definition?: string[];
  validate?: (p: Params) => void;
  sceneSeek?: (x: number, y: number) => number;
  fieldGrid?: boolean;
  componentLabel?: string;
  timeUnit?: 'ns';
  axis?: Axis;
  handles?: {
    second?: { id: string; value: (point: Pt) => number };
    id: string;
    point: (p: Params) => Pt;
    value: (point: Pt, p: Params) => number;
  }[];
  components?: (t: number, p: Params) => SceneItem[];
  energies?: CurveSpec[];
  forceReadoutStart?: number;
  /** Figure fixe (rien ne dépend de t) : ni lecture ni barre de temps. */
  still?: boolean;
  forceCurve?: boolean;
  relativePadding?: number;
  presets?: { label: string; t: number }[];
  checkpoint?: (p: Params) => { label: string; t: number };
  id: string;
  title: string;
  params: ParamSpec[];
  tmax: (p: Params) => number;
  scene: (t: number, p: Params) => SceneItem[];
  curve: CurveSpec;
  /** Valeurs affichées : [nom, valeur, unité]. */
  readout: (t: number, p: Params) => [string, number, string][];
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/* ---------- intégration numérique (oscillateurs) ---------- */

const DT = 1 / 400;
const memo = new Map<string, Float64Array>();

/** Solution de x'' = acc(x, v), x(0) = x0, v(0) = 0, échantillonnée tous les DT (Runge-Kutta 4), mise en cache. */
export function integrate(key: string, acc: (x: number, v: number) => number, x0: number, tmax: number): Float64Array {
  const hit = memo.get(key);
  if (hit) return hit;
  const n = Math.ceil(tmax / DT) + 2;
  const out = new Float64Array(n);
  let x = x0;
  let v = 0;
  for (let i = 0; i < n; i++) {
    out[i] = x;
    const k1x = v;
    const k1v = acc(x, v);
    const k2x = v + (DT / 2) * k1v;
    const k2v = acc(x + (DT / 2) * k1x, v + (DT / 2) * k1v);
    const k3x = v + (DT / 2) * k2v;
    const k3v = acc(x + (DT / 2) * k2x, v + (DT / 2) * k2v);
    const k4x = v + DT * k3v;
    const k4v = acc(x + DT * k3x, v + DT * k3v);
    x += (DT / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (DT / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  if (memo.size > 40) memo.clear();
  memo.set(key, out);
  return out;
}
const at = (a: Float64Array, t: number): number => {
  const f = clamp(t / DT, 0, a.length - 1);
  const i = Math.floor(f);
  const r = f - i;
  return (a[i] ?? 0) * (1 - r) + (a[Math.min(i + 1, a.length - 1)] ?? 0) * r;
};

/* ---------- éléments de décor ---------- */

function hatch(p: Pt, q: Pt, side: Pt): SceneItem[] {
  const pts: Pt[] = [];
  const d: Pt = [q[0] - p[0], q[1] - p[1]];
  const L = Math.hypot(d[0], d[1]);
  const u: Pt = [d[0] / L, d[1] / L];
  for (let s = 0.15; s < L; s += 0.3) {
    const a = add(p, mul(u, s));
    pts.push(a, add(add(a, mul(side, 0.25)), mul(u, -0.2)));
  }
  return [
    { t: 'path', pts: [p, q], style: 'line', color: 1 },
    { t: 'path', pts, style: 'hatch', color: 1 }
  ];
}
function zigzag(a: Pt, b: Pt, amp = 0.22, turns = 10): Pt[] {
  const d: Pt = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(d[0], d[1]) || 1e-9;
  const u: Pt = [d[0] / L, d[1] / L];
  const n: Pt = [-u[1], u[0]];
  const e = Math.min(0.25, L * 0.1);
  const out: Pt[] = [a, add(a, mul(u, e))];
  for (let i = 0; i < turns; i++)
    out.push(add(add(a, mul(u, e + ((L - 2 * e) * (i + 0.5)) / turns)), mul(n, i % 2 ? -amp : amp)));
  out.push(add(a, mul(u, L - e)), b);
  return out;
}
const vec = (a: Pt, d: Pt, label: string, color: 1 | 2 | 3): SceneItem => ({ t: 'vec', a, b: add(a, d), label, color });

/* ---------- modèles ---------- */

function springScene(x: number): SceneItem[] {
  const X = 4.2 + x * 0.32;
  return [
    ...hatch([0, 0], [7.5, 0], [0, -1]),
    ...hatch([0, 2], [0, 0], [-1, 0]),
    {
      t: 'path',
      pts: [
        [4.2, -0.6],
        [4.2, 1.9]
      ],
      style: 'dash',
      color: 1
    },
    { t: 'dot', p: [4.2, -0.6], label: 'O', dir: [0, -1], color: 1 },
    { t: 'path', pts: zigzag([0, 0.45], [X - 0.7, 0.45]), style: 'line', color: 2 },
    {
      t: 'path',
      pts: [
        [X - 0.7, 0],
        [X + 0.7, 0],
        [X + 0.7, 0.9],
        [X - 0.7, 0.9]
      ],
      closed: true,
      style: 'line',
      color: 1
    },
    { t: 'dot', p: [X, 0.45], dir: [0, 1], color: 3 },
    vec([4.2, -0.6], [x * 0.32 || 1e-6, 0], 'x', 3)
  ];
}
const ressortX = (p: Params): Float64Array => {
  const k = p.k ?? 20;
  const m = p.m ?? 0.5;
  const h = p.h ?? 0;
  return integrate(`r${k}:${m}:${h}:${p.x0}`, (x, v) => (-k * x - h * v) / m, p.x0 ?? 5, ressort.tmax(p));
};
const ressort: AnimModel = {
  id: 'ressort',
  handles: [{ id: 'x0', point: (p) => [4.2 + (p.x0 ?? 5) * 0.32, 0.45], value: ([x]) => (x - 4.2) / 0.32 }],
  title: 'Pendule élastique horizontal',
  params: [
    P('k', 'k', 'N/m', 5, 100, 1, 20),
    P('m', 'm', 'kg', 0.1, 2, 0.05, 0.5),
    P('x0', 'X_0', 'cm', 1, 8, 0.5, 5),
    P('h', 'h', 'kg/s', 0, 3, 0.05, 0)
  ],
  tmax: (p) => clamp(4 * 2 * Math.PI * Math.sqrt((p.m ?? 0.5) / (p.k ?? 20)), 2, 20),
  scene: (t, p) => {
    const x = at(ressortX(p), t);
    return springScene(x);
  },
  curve: {
    label: 'x',
    unit: 'cm',
    y: (t, p) => at(ressortX(p), t),
    range: (p) => [-(p.x0 ?? 5), p.x0 ?? 5],
    marks: (p) => [{ x: 2 * Math.PI * Math.sqrt((p.m ?? 0.5) / (p.k ?? 20)), label: 'T_0' }]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['x', at(ressortX(p), t), 'cm']
  ]
};

const penduleTh = (p: Params): Float64Array => {
  const L = p.L ?? 1;
  const h = p.h ?? 0;
  const th0 = ((p.th0 ?? 30) * Math.PI) / 180;
  return integrate(`p${L}:${h}:${th0}`, (x, v) => -(G / L) * Math.sin(x) - h * v, th0, pendule.tmax(p));
};
const pendule: AnimModel = {
  id: 'pendule',
  handles: [
    {
      id: 'th0',
      point: (p) => {
        const th = ((p.th0 ?? 30) * Math.PI) / 180;
        return [4 * Math.sin(th), -4 * Math.cos(th)];
      },
      value: ([x, y]) => (Math.atan2(x, -y) * 180) / Math.PI
    }
  ],
  title: 'Pendule simple',
  params: [
    P('L', 'L', 'm', 0.2, 2, 0.05, 1),
    P('th0', '\\theta_0', '°', 5, 80, 1, 30),
    P('h', 'h', 's⁻¹', 0, 1, 0.02, 0)
  ],
  tmax: (p) => clamp(4 * 2 * Math.PI * Math.sqrt((p.L ?? 1) / G), 2, 20),
  scene: (t, p) => {
    const th = at(penduleTh(p), t);
    const l = 4;
    const B: Pt = [l * Math.sin(th), -l * Math.cos(th)];
    const out: SceneItem[] = [
      ...hatch([-2.5, 0], [2.5, 0], [0, 1]),
      {
        t: 'path',
        pts: [
          [0, 0],
          [0, -l - 0.6]
        ],
        style: 'dash',
        color: 1
      },
      { t: 'path', pts: [[0, 0], B], style: 'line', color: 1 },
      { t: 'circle', c: B, r: 0.35, style: 'fill', color: 2 }
    ];
    if (Math.abs(th) > 0.02)
      out.push({
        t: 'arc',
        c: [0, 0],
        r: 1.4,
        a0: Math.min(-Math.PI / 2, -Math.PI / 2 + th),
        a1: Math.max(-Math.PI / 2, -Math.PI / 2 + th),
        label: '\\theta',
        color: 3
      });
    return out;
  },
  curve: {
    label: '\\theta',
    unit: '°',
    y: (t, p) => (at(penduleTh(p), t) * 180) / Math.PI,
    range: (p) => [-(p.th0 ?? 30), p.th0 ?? 30],
    marks: (p) => [{ x: 2 * Math.PI * Math.sqrt((p.L ?? 1) / G), label: 'T_0' }]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['\\theta', (at(penduleTh(p), t) * 180) / Math.PI, '°']
  ]
};

/** Chute verticale avec frottement f = k·v : vitesse limite m·g/k atteinte en quelques τ = m/k. */
const chuteV = (t: number, p: Params): number => {
  const tau = (p.m ?? 0.1) / (p.k ?? 0.2);
  return G * tau * (1 - Math.exp(-t / tau));
};
const chuteY = (t: number, p: Params): number => {
  const tau = (p.m ?? 0.1) / (p.k ?? 0.2);
  return G * tau * (t - tau * (1 - Math.exp(-t / tau)));
};
const chute: AnimModel = {
  id: 'chute',
  title: 'Chute verticale avec frottement',
  params: [P('m', 'm', 'kg', 0.01, 2, 0.01, 0.1), P('k', 'k', 'kg/s', 0.01, 2, 0.01, 0.2)],
  tmax: (p) => clamp((5 * (p.m ?? 0.1)) / (p.k ?? 0.2), 1, 20),
  scene: (t, p) => {
    const T = chute.tmax(p);
    const s = 8 / Math.max(chuteY(T, p), 1e-9);
    const vl = chuteV(T * 10, p);
    const out: SceneItem[] = [
      {
        t: 'path',
        pts: [
          [0, 0.6],
          [0, -8.4]
        ],
        style: 'dash',
        color: 1
      }
    ];
    // chronophotographie : positions à intervalles réguliers déjà parcourues
    for (let i = 0; i <= 20 && (T * i) / 20 <= t + 1e-9; i++)
      out.push({ t: 'circle', c: [0, -chuteY((T * i) / 20, p) * s], r: 0.08, style: 'fill', color: 1 });
    const c: Pt = [0, -chuteY(t, p) * s];
    const v = chuteV(t, p);
    out.push(
      { t: 'circle', c, r: 0.3, style: 'fill', color: 2 },
      vec(add(c, [0.45, 0]), [0, -1.6], '\\vec{P}', 2),
      vec(add(c, [-0.45, 0]), [0, (1.6 * v) / vl || 1e-6], '\\vec{f}', 3)
    );
    return out;
  },
  curve: {
    label: 'v',
    unit: 'm/s',
    y: chuteV,
    range: (p) => [0, chuteV(1e6, p) * 1.15],
    marks: (p) => [
      { y: chuteV(1e6, p), label: 'v_{\\text{lim}}' },
      { x: (p.m ?? 0.1) / (p.k ?? 0.2), label: '\\tau' }
    ]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['v', chuteV(t, p), 'm/s']
  ]
};

const tauRC = (p: Params): number => (p.R ?? 1) * 1e3 * (p.C ?? 100) * 1e-6;
const uC = (t: number, p: Params): number => (p.E ?? 6) * (1 - Math.exp(-t / tauRC(p)));
const rc: AnimModel = {
  id: 'rc',
  title: 'Charge d’un condensateur',
  params: [P('E', 'E', 'V', 1, 12, 0.5, 6), P('R', 'R', 'kΩ', 0.1, 10, 0.1, 1), P('C', 'C', 'µF', 10, 1000, 10, 100)],
  tmax: (p) => 5 * tauRC(p),
  scene: (t, p) => {
    const E = p.E ?? 6;
    const u = uC(t, p);
    const i = (E - u) / E;
    const out: SceneItem[] = [
      // boucle : générateur à gauche, R en haut, C à droite
      {
        t: 'path',
        pts: [
          [0, 1.6],
          [0, 3],
          [2, 3]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [0, 1.4],
          [0, 0],
          [5, 0],
          [5, 1.3]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [3.4, 3],
          [5, 3],
          [5, 1.7]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [-0.4, 1.6],
          [0.4, 1.6]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [-0.2, 1.4],
          [0.2, 1.4]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [2, 2.8],
          [3.4, 2.8],
          [3.4, 3.2],
          [2, 3.2]
        ],
        closed: true,
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [4.4, 1.7],
          [5.6, 1.7]
        ],
        style: 'line',
        color: 1
      },
      {
        t: 'path',
        pts: [
          [4.4, 1.3],
          [5.6, 1.3]
        ],
        style: 'line',
        color: 1
      },
      { t: 'label', p: [-0.8, 1.5], text: 'E', color: 1 },
      { t: 'label', p: [2.7, 3.6], text: 'R', color: 1 },
      { t: 'label', p: [6.1, 1.5], text: 'C', color: 1 }
    ];
    // charges sur les armatures : autant de + que de − ; proportionnelles à u_C
    const n = Math.round((8 * u) / E);
    for (let k = 0; k < n; k++) {
      const x = 4.5 + (k * 1) / 7;
      out.push({ t: 'circle', c: [x, 1.85], r: 0.06, style: 'fill', color: 3 });
      out.push({ t: 'circle', c: [x, 1.15], r: 0.06, style: 'fill', color: 2 });
    }
    if (i > 0.02) out.push(vec([0.5, 3], [1.2 * i, 0], 'i', 3));
    return out;
  },
  curve: {
    label: 'u_C',
    unit: 'V',
    y: uC,
    range: (p) => [0, (p.E ?? 6) * 1.12],
    marks: (p) => [
      { y: p.E ?? 6, label: 'E' },
      { x: tauRC(p), label: '\\tau' }
    ]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['u_C', uC(t, p), 'V']
  ]
};

const N0 = 100;
const decays = (() => {
  const r = rand(7);
  return Array.from({ length: N0 }, () => -Math.log(1 - r()));
})();
const lambda = (p: Params): number => Math.LN2 / (p.t12 ?? 10);
const alive = (t: number, p: Params): number => decays.filter((d) => d / lambda(p) > t).length;
const radio: AnimModel = {
  id: 'radioactivite',
  title: 'Décroissance radioactive',
  params: [P('t12', 't_{1/2}', 's', 1, 100, 1, 10)],
  tmax: (p) => 5 * (p.t12 ?? 10),
  scene: (t, p) => {
    const l = lambda(p);
    return decays.map((d, i): SceneItem => ({
      t: 'circle',
      c: [(i % 10) * 0.6, -Math.floor(i / 10) * 0.6],
      r: d / l > t ? 0.22 : 0.1,
      style: 'fill',
      color: d / l > t ? 3 : 1
    }));
  },
  curve: {
    label: 'N',
    unit: '',
    y: (t, p) => N0 * Math.exp(-lambda(p) * t),
    range: () => [0, N0 * 1.08],
    marks: (p) => [{ x: p.t12 ?? 10, y: N0 / 2, label: 't_{1/2}' }]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['N', alive(t, p), '']
  ]
};

/** Onde progressive le long d'une corde : la source S démarre à t = 0, le point M reproduit son mouvement avec un retard d/v. */
const yAt = (x: number, t: number, p: Params): number => {
  const v = p.v ?? 1;
  const T = (p.lambda ?? 0.4) / v;
  const s = t - x / v;
  return s < 0 ? 0 : (p.A ?? 2) * Math.sin((2 * Math.PI * s) / T);
};
const onde: AnimModel = {
  id: 'onde',
  title: 'Onde progressive le long d’une corde',
  params: [
    P('lambda', '\\lambda', 'm', 0.1, 1, 0.05, 0.4),
    P('v', 'v', 'm/s', 0.2, 5, 0.1, 1),
    P('A', 'A', 'cm', 0.5, 5, 0.5, 2),
    P('d', 'd', 'm', 0.1, 2, 0.05, 0.6)
  ],
  tmax: (p) => (2 / (p.v ?? 1)) * 1.1,
  scene: (t, p) => {
    const k = 4;
    const amp = 0.25;
    const d = p.d ?? 0.6;
    const pts: Pt[] = Array.from({ length: 241 }, (_, i) => {
      const x = (2 * i) / 240;
      return [x * k, yAt(x, t, p) * amp];
    });
    return [
      {
        t: 'path',
        pts: [
          [0, 0],
          [8.4, 0]
        ],
        style: 'dash',
        color: 1
      },
      { t: 'path', pts, style: 'line', color: 2 },
      { t: 'dot', p: [0, yAt(0, t, p) * amp], label: 'S', dir: [-1, 0.6], color: 3 },
      {
        t: 'path',
        pts: [
          [d * k, -1.6],
          [d * k, 1.6]
        ],
        style: 'dash',
        color: 3
      },
      { t: 'dot', p: [d * k, yAt(d, t, p) * amp], label: 'M', dir: [0.7, 0.7], color: 3 }
    ];
  },
  curve: {
    label: 'y_M',
    unit: 'cm',
    y: (t, p) => yAt(p.d ?? 0.6, t, p),
    range: (p) => [-(p.A ?? 2) * 1.1, (p.A ?? 2) * 1.1],
    marks: (p) => [{ x: (p.d ?? 0.6) / (p.v ?? 1), label: '\\tau' }]
  },
  readout: (t, p) => [
    ['t', t, 's'],
    ['y_M', yAt(p.d ?? 0.6, t, p), 'cm']
  ]
};

export const MODELS: Readonly<Record<string, AnimModel>> = {
  ...space,
  ...geometry3d,
  ...svt,
  ...maths,
  ...chemistry,
  ...electricity,
  ...magnetism,
  ...optics,
  ...biology,
  ...acids,
  ...classics,
  ...kinematics,
  ...inclines,
  ...dynamics,
  ...statics,
  ...advanced,
  ...oscillations(springScene),
  ressort,
  pendule,
  chute,
  rc,
  radioactivite: radio,
  onde
};

/** Commandes reçues par l'élément (événement « anim-cmd » sur l'élément) et état publié (événement « anim-state »). */
/** `state` : ne change rien, republie l'état (étape qui s'affiche, présentateur qui se connecte). */
export type AnimAction =
  | 'toggle'
  | 'step'
  | 'back'
  | 'slow'
  | 'reset'
  | 'param'
  | 'components'
  | 'energy'
  | 'auto'
  | 'forces'
  | 'compare'
  | 'checkpoint'
  | 'seek'
  | 'state';
export interface AnimCmd {
  action: AnimAction;
  id?: string;
  value?: number;
}
export interface AnimState {
  timeUnit?: 'ns';
  axis?: Axis;
  components?: boolean;
  energy?: string;
  auto?: boolean;
  forces?: boolean;
  comparing?: boolean;
  presets?: { label: string; t: number }[];
  checkpoint?: { label: string; t: number };
  title: string;
  playing: boolean;
  speed: number;
  t: number;
  tmax: number;
  params: { id: string; label: string; unit: string; min: number; max: number; step: number; value: number }[];
}

export interface Animation {
  model: AnimModel;
  params: Params;
  /** Courbe de la grandeur suivie à côté de la scène. */
  courbe: boolean;
}

export function defaults(m: AnimModel): Params {
  return Object.fromEntries(m.params.map((s) => [s.id, s.def]));
}

/** Analyse du corps d'un bloc @animation : `modele: ressort` puis les paramètres (`k: 20`, ou `k = 20 ; m = 0.5`). */
export function parseAnimation(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): Animation | null {
  const before = diag.length;
  if (body.some((r) => /^mod[eè]le\s*:\s*libre$/i.test(r.text.trim()))) return parseCustom(body, line, diag);
  let model: AnimModel | null = null;
  let courbe = true;
  const given: { id: string; v: string; line: number }[] = [];
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    const m = /^(mod[eè]le|courbe)\s*:\s*(.*)$/i.exec(t);
    if (m) {
      const v = (m[2] ?? '').trim();
      if (m[1]?.toLowerCase() === 'courbe') courbe = !/^(non|0)$/i.test(v);
      else {
        const id = (v.split('|')[0] ?? '').trim().toLowerCase();
        model = Object.hasOwn(MODELS, id) ? (MODELS[id] ?? null) : null;
        if (!model)
          diag.push({
            line: ln,
            severity: 'error',
            message: `Modèle d’animation inconnu « ${id} » : ${Object.keys(MODELS).join(', ')}.`
          });
        const rest = v.split('|')[1];
        if (rest) for (const part of rest.split(';')) given.push({ ...kv(part), line: ln });
      }
      continue;
    }
    for (const part of t.split(';')) given.push({ ...kv(part), line: ln });
  }
  if (!model) {
    if (diag.length === before)
      diag.push({ line, severity: 'error', message: 'Animation sans modèle : écrire « modele: ressort ».' });
    return null;
  }
  const params = defaults(model);
  for (const g of given) {
    const spec = model.params.find((s) => s.id.toLowerCase() === g.id.toLowerCase());
    const v = Number(g.v.replace(',', '.'));
    if (!spec)
      diag.push({
        line: g.line,
        severity: 'error',
        message: `Paramètre inconnu « ${g.id} » pour « ${model.id} » : ${model.params.map((s) => s.id).join(', ')}.`
      });
    else if (spec.integer && !Number.isInteger(v))
      diag.push({ line: g.line, severity: 'error', message: 'Nombre entier requis pour ' + spec.id });
    else if (!g.v || !Number.isFinite(v) || v < spec.min || v > spec.max)
      diag.push({
        line: g.line,
        severity: 'error',
        message: `« ${spec.id} » : nombre entre ${spec.min} et ${spec.max} (${spec.unit || 'sans unité'}).`
      });
    else params[spec.id] = v;
  }
  return diag.length > before ? null : { model, params, courbe };
}

function kv(s: string): { id: string; v: string } {
  const m = /^\s*([\wÀ-ÿ]+)\s*[:=]\s*(.*?)\s*$/.exec(s);
  return m ? { id: m[1] ?? '', v: m[2] ?? '' } : { id: s.trim(), v: '' };
}
