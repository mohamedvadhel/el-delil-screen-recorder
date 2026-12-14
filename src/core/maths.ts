import type { AnimModel, Params } from './anim';
import { param } from './param';
import { add, dir, mul, type Pt, type Ink, type SceneItem } from './scene';

const line = (pts: Pt[], color: Ink = 1, fill = false): SceneItem => ({
  t: 'path',
  pts,
  color,
  style: color === 1 ? 'thin' : 'line',
  closed: fill,
  tint: fill
});
const mark = (p: Pt, color: Ink = 3): SceneItem => ({ t: 'dot', p, dir: [0, 1], color });
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const axis = (symbol: string, label: string, min = 0, discrete = false) => ({ symbol, label, unit: '', min, discrete });
const axes = (lo: number, hi: number): SceneItem[] => [
  line([
    [lo, 0],
    [hi, 0]
  ]),
  line([
    [0, lo],
    [0, hi]
  ])
];
const between = (a: number, b: number, f: (x: number) => Pt) =>
  Array.from({ length: 81 }, (_, i) => f(a + ((b - a) * i) / 80));
const range = (ys: number[]): Pt => {
  const lo = Math.min(0, ...ys),
    hi = Math.max(0, ...ys),
    pad = (hi - lo || 1) * 0.12;
  return [lo - pad, hi + pad];
};

// Valeurs exactes pour les polynômes de degré au plus trois, indépendantes du tracé.
export function polynomial(x: number, { a = 0, b = 1, c = 0, d = -1 }: Params) {
  return {
    y: ((a * x + b) * x + c) * x + d,
    slope: (3 * a * x + 2 * b) * x + c,
    primitive: ((((a * x) / 4 + b / 3) * x + c / 2) * x + d) * x
  };
}
const area = (x: number, p: Params) => polynomial(x, p).primitive - polynomial(p.base ?? 0, p).primitive;
function calculus(integral: boolean): AnimModel {
  const y = (x: number, p: Params) => (integral ? area(x, p) : polynomial(x, p).slope);
  return {
    id: integral ? 'integrale' : 'tangente',
    title: integral ? 'Intégrale algébrique' : 'Tangente et dérivée',
    params: [
      param('a', 'a', '', -2, 2, 0.1, 0),
      param('b', 'b', '', -2, 2, 0.1, 1),
      param('c', 'c', '', -3, 3, 0.1, 0),
      param('d', 'd', '', -4, 4, 0.1, -1),
      ...(integral ? [param('base', 'x_0', '', -2, 2, 0.1, 0)] : [])
    ],
    axis: axis('x', 'Abscisse', -2),
    tmax: () => 2,
    sceneSeek: (x) => x / 2,
    checkpoint: (p) =>
      integral ? { t: p.base ?? 0, label: 'Borne initiale' } : { t: 0, label: 'Origine des abscisses' },
    curve: {
      label: integral ? 'I(x)' : "f'(x)",
      unit: '',
      y,
      range: (p) => range(between(-2, 2, (x) => [x, y(x, p)]).map((v) => v[1])),
      marks: () => []
    },
    scene(x, p) {
      const { y: v, slope } = polynomial(x, p);
      const points = between(-2, 2, (u) => [2 * u, polynomial(u, p).y]);
      const k = 2.6 / Math.max(1, ...points.map((q) => Math.abs(q[1])));
      for (const q of points) q[1] *= k;
      const out: SceneItem[] = [
        line([
          [-4, 0],
          [4, 0]
        ]),
        line([
          [0, -2.8],
          [0, 2.8]
        ]),
        label([-4, -0.42], '-2'),
        label([4, -0.42], '2')
      ];
      if (integral) {
        const start = p.base ?? 0;
        const arc = between(start, x, (u) => [2 * u, k * polynomial(u, p).y]);
        // Scinder à chaque passage par zéro pour distinguer les contributions de signes opposés.
        let last: Pt = arc[0] ?? [0, 0],
          segment: Pt[] = [[last[0], 0], last];
        const fill = () => {
          const sample = segment.find((q) => q[1] !== 0);
          if (sample && x !== start)
            out.push(line([...segment, [last[0], 0]], sample[1] * (x - start) < 0 ? 3 : 2, true));
        };
        for (const q of arc.slice(1)) {
          if (q[1] < 0 !== last[1] < 0) {
            const cross: Pt = [last[0] - (last[1] * (q[0] - last[0])) / (q[1] - last[1]), 0];
            segment.push(cross);
            fill();
            segment = [cross];
          }
          segment.push(q);
          last = q;
        }
        fill();
        out.push(mark([2 * start, 0], 2));
      } else {
        const dx = 1.7 / Math.hypot(2, k * slope);
        out.push(
          line(
            [
              [-dx * 2 + x * 2, k * (v - dx * slope)],
              [dx * 2 + x * 2, k * (v + dx * slope)]
            ],
            3
          )
        );
      }
      out.push(
        line(points, 2),
        {
          t: 'path',
          style: 'dash',
          pts: [
            [2 * x, 0],
            [2 * x, k * v]
          ],
          color: 1
        },
        mark([2 * x, k * v])
      );
      return out;
    },
    readout: (x, p) => [
      ['x', x, ''],
      ['f(x)', polynomial(x, p).y, ''],
      [integral ? 'I(x)' : "f'(x)", y(x, p), '']
    ]
  };
}

const rank = (n: number) => Math.max(0, Math.min(10, Math.floor(n)));
export function term(n: number, { a = 0.5, b = 1, u0 = 0 }: Params) {
  let u = u0;
  for (let i = 0; i < rank(n); i++) u = a * u + b;
  return u;
}
const suite: AnimModel = {
  id: 'suite',
  title: 'Suite récurrente affine',
  axis: axis('n', 'Rang', 0, true),
  tmax: () => 10,
  params: [
    param('a', 'a', '', -0.9, 0.9, 0.05, 0.5),
    param('b', 'b', '', -2, 2, 0.1, 1),
    param('u0', 'u_0', '', -5, 5, 0.1, 0)
  ],
  handles: [{ id: 'u0', point: (p) => [term(0, p), 0], value: ([x]) => x }],
  curve: {
    label: 'u_n',
    unit: '',
    y: term,
    range: (p) => range([term(0, p), term(1, p), term(10, p)]),
    marks: () => []
  },
  scene(n, p) {
    const { a = 0.5, b = 1 } = p;
    const [lo, hi] = range([term(0, p), term(1, p), term(10, p), b / (1 - a)]);
    const stair: Pt[] = [[term(0, p), 0]];
    for (let i = 1; i <= rank(n); i++) {
      const u = term(i, p);
      stair.push([term(i - 1, p), u], [u, u]);
    }
    return [
      ...axes(lo, hi),
      line([
        [lo, lo],
        [hi, hi]
      ]),
      line(
        [
          [lo, a * lo + b],
          [hi, a * hi + b]
        ],
        2
      ),
      line(stair, 3),
      mark(rank(n) ? [term(n, p), term(n, p)] : [term(0, p), 0])
    ];
  },
  readout: (n, p) => [
    ['n', rank(n), ''],
    ['u_n', term(n, p), ''],
    ['u_{n+1}', (p.a ?? 0.5) * term(n, p) + (p.b ?? 1), ''],
    ['\\ell', (p.b ?? 1) / (1 - (p.a ?? 0.5)), '']
  ]
};

// Dix épreuves indépendantes de Bernoulli. La formule reste définie pour p=0 et p=1.
const choose = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
export const mass = (k: number, p: number) => (choose[k] ?? 0) * p ** k * (1 - p) ** (10 - k);
const cumulative = (k: number, { p = 0.5 }: Params) =>
  100 * choose.reduce((s, _, j) => s + (j <= k ? mass(j, p) : 0), 0);
const binomiale: AnimModel = {
  id: 'binomiale',
  title: 'Loi binomiale · dix essais',
  axis: axis('k', 'Nombre de succès', 0, true),
  tmax: () => 10,
  params: [param('p', 'p', '', 0, 1, 0.01, 0.5)],
  handles: [{ id: 'p', point: ({ p = 0.5 }) => [10 * p, -1.4], value: ([x]) => x / 10 }],
  checkpoint: () => ({ t: 5, label: 'Cinq succès' }),
  curve: { label: 'P(X\\le k)', unit: '\\%', y: cumulative, range: () => [0, 100], marks: () => [] },
  scene(k, { p = 0.5 }) {
    const out: SceneItem[] = [
      line([
        [-0.5, 0],
        [10.5, 0]
      ]),
      line([
        [0, -1.4],
        [10, -1.4]
      ]),
      mark([10 * p, -1.4], 2),
      label([-0.7, -1.4], 'p')
    ];
    const scale = 5 / Math.max(...choose.map((_, i) => mass(i, p)));
    for (let j = 0; j <= 10; j++) {
      const h = scale * mass(j, p);
      out.push(
        line(
          [
            [j - 0.35, 0],
            [j - 0.35, h],
            [j + 0.35, h],
            [j + 0.35, 0]
          ],
          j === rank(k) ? 3 : j < k ? 2 : 1,
          true
        ),
        label([j, -0.55], String(j))
      );
    }
    return out;
  },
  readout: (k, p) => [
    ['p', p.p ?? 0.5, ''],
    ['k', rank(k), ''],
    ['P(X=k)', 100 * mass(rank(k), p.p ?? 0.5), '%'],
    ['P(X\\le k)', cumulative(k, p), '%'],
    ['E(X)', 10 * (p.p ?? 0.5), '']
  ]
};

function transform(id: 'rotation' | 'homothetie' | 'translation'): AnimModel {
  const rot = id === 'rotation',
    scale = id === 'homothetie';
  const point = ({ x = 2, y = 1 }: Params): Pt => [x, y];
  const image = (t: number, p: Params, a: Pt): Pt => {
    if (scale) return mul(a, t);
    if (!rot) return add(a, mul([p.dx ?? 2, p.dy ?? 1], t));
    const [c, s] = dir(t);
    return [c * a[0] - s * a[1], s * a[0] + c * a[1]];
  };
  const end = rot ? 360 : scale ? 2 : 1;
  const y = (t: number, p: Params) => image(t, p, point(p))[1];
  return {
    id,
    title: rot ? 'Rotation de centre O' : scale ? 'Homothétie de centre O' : 'Translation',
    axis: rot
      ? { symbol: 'θ', label: 'Angle', unit: '°' }
      : scale
        ? axis('k', 'Rapport', -2)
        : axis('s', 'Progression'),
    tmax: () => end,
    checkpoint: () =>
      rot
        ? { t: 90, label: 'Quart de tour' }
        : scale
          ? { t: -1, label: 'Symétrie centrale' }
          : { t: 1, label: 'Image finale' },
    params: [
      param('x', 'x_A', '', -3, 3, 0.1, 2),
      param('y', 'y_A', '', -3, 3, 0.1, 1),
      ...(rot || scale ? [] : [param('dx', 'u_x', '', -4, 4, 0.1, 2), param('dy', 'u_y', '', -4, 4, 0.1, 1)])
    ],
    handles: [{ id: 'x', point, value: ([x]) => x, second: { id: 'y', value: ([, y]) => y } }],
    curve: {
      label: "y_{A'}",
      unit: '',
      y,
      range: (p) => {
        const r = Math.hypot(...point(p));
        return rot ? range([-r, r]) : range([y(scale ? -2 : 0, p), y(end, p)]);
      },
      marks: () => []
    },
    scene(t, p) {
      const a = point(p),
        tri: Pt[] = [a, add(a, [-1.5, 0]), add(a, [0, 1]), a],
        b = image(t, p, a);
      const out: SceneItem[] = [
        ...axes(-3, 3),
        line(tri, 1),
        label(add(a, [0.4, -0.4]), 'A'),
        mark([0, 0], 1),
        label([-0.3, -0.35], 'O'),
        line(
          tri.map((q) => image(t, p, q)),
          2,
          true
        ),
        mark(b),
        label(add(b, [0.35, 0.4]), "A'")
      ];
      if (rot) out.push({ t: 'circle', c: [0, 0], r: Math.hypot(...a), style: 'dash', color: 1 });
      out.push(rot || scale ? line([a, [0, 0], b]) : { t: 'vec', a, b, color: 3 });
      return out;
    },
    readout(t, p) {
      const b = image(t, p, point(p));
      return [
        [rot ? '\\theta' : scale ? 'k' : 's', t, rot ? '°' : ''],
        ["x_{A'}", b[0], ''],
        ["y_{A'}", b[1], ''],
        ["OA'", Math.hypot(...b), '']
      ];
    }
  };
}
export const maths = {
  tangente: calculus(false),
  integrale: calculus(true),
  suite,
  binomiale,
  rotation: transform('rotation'),
  homothetie: transform('homothetie'),
  translation: transform('translation')
};
