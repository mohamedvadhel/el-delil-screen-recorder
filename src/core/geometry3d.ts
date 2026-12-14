import type { AnimModel, Params } from './anim';
import { param } from './param';
import type { SceneItem } from './scene';
import { camera, view, type XYZ } from './space';

const marks = () => [];
const rad = Math.PI / 180;
const origin: XYZ = [0, 0, 0];

// Le plan x+y+z=s coupe les arêtes du cube unité. Les points sont ordonnés
// autour de la normale (1,1,1) et les sommets communs ne sont comptés qu'une fois.
export function cubeCut(s: number): XYZ[] {
  const lo = Math.min(1, s),
    mid = Math.max(0, Math.min(1, s - 1)),
    hi = Math.max(0, s - 2);
  const ring: XYZ[] = [
    [lo, mid, hi],
    [mid, lo, hi],
    [hi, lo, mid],
    [hi, mid, lo],
    [mid, hi, lo],
    [lo, hi, mid]
  ];
  return ring.filter((p, i) => ring.findIndex((q) => p.every((x, j) => x === q[j])) === i);
}
// L'aire de la projection sur xy vaut la dérivée du volume sous le plan.
// Symétrie autour de s=1,5 et retrait des trois coins dès que s dépasse 1.
function cubeArea(s: number, { a = 4 }: Params) {
  const u = Math.min(s, 3 - s);
  return (Math.sqrt(3) * a * a * (u * u - 3 * Math.max(0, u - 1) ** 2)) / 2;
}
const cube: AnimModel = {
  id: 'cube',
  title: 'Sections obliques du cube · 3D',
  space: true,
  params: [param('a', 'a', 'cm', 2, 6, 0.1, 4), ...camera.map((p) => (p.id === 'azimut' ? { ...p, def: 76 } : p))],
  axis: { symbol: 's', unit: '', label: 'Position du plan' },
  tmax: () => 3,
  presets: [
    { label: 'Triangle · 1', t: 1 },
    { label: 'Triangle · 2', t: 2 }
  ],
  checkpoint: () => ({ label: 'Hexagone régulier', t: 1.5 }),
  curve: { label: 'S', unit: 'cm²', y: cubeArea, range: (p) => [0, cubeArea(1.5, p) * 1.1], marks },
  scene(s, p) {
    const { depth, path, ball } = view(p, 1.12);
    const out: SceneItem[] = [];
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5]) {
          const start: XYZ = [x, y, z];
          for (const i of [0, 1, 2] as const) {
            if (start[i] > 0) continue;
            const end: XYZ = [x, y, z];
            end[i] = 0.5;
            const visible = start.some((c, j) => {
              if (i === j) return false;
              const normal: XYZ = [0, 0, 0];
              normal[j] = c;
              return depth(normal) >= 0;
            });
            out.push(path([start, end], 1, !visible));
          }
        }
    const cut = cubeCut(s).map(([x, y, z]): XYZ => [x - 0.5, y - 0.5, z - 0.5]);
    if (cut.length > 1) out.push(path(cut, 2, false, true));
    return [...out, ...cut.map((q) => ball(q, 0.037, 3))];
  },
  readout: (s, p) => [
    ['s', s, ''],
    ['N', cubeCut(s).length, ''],
    ['S', cubeArea(s, p), 'cm²']
  ]
};

const circleRadius = (s: number, { r = 5 }: Params) => r * Math.sqrt(Math.max(0, 1 - (s / 100) ** 2));
const sphere: AnimModel = {
  id: 'sphere',
  title: 'Sphère et plan de coupe · 3D',
  space: true,
  params: [param('r', 'R', 'cm', 1, 8, 0.1, 5), ...camera],
  axis: { symbol: 's', unit: '%', min: -100, label: 'Altitude relative' },
  tmax: () => 100,
  presets: [
    { label: '−60 %', t: -60 },
    { label: '+60 %', t: 60 }
  ],
  checkpoint: () => ({ label: 'Grand cercle', t: 0 }),
  curve: { label: 'r', unit: 'cm', y: circleRadius, range: ({ r = 5 }) => [0, r * 1.1], marks },
  scene(s, p) {
    const { path, project, ball } = view(p, 0.9);
    const z = s / 100,
      r = circleRadius(s, { r: 1 });
    const center: XYZ = [0, 0, z],
      rim: XYZ = [r, 0, z];
    const circle = (f: (c: number, u: number) => XYZ) =>
      Array.from({ length: 96 }, (_, i) => f(Math.cos((i * Math.PI) / 48), Math.sin((i * Math.PI) / 48)));
    const out: SceneItem[] = [
      { t: 'circle', c: [0, 0], r: 0.9, style: 'line', color: 1 },
      path(
        circle((x, y) => [0, x, y]),
        1,
        true
      ),
      path(
        circle((x, y) => [x, y, 0]),
        1,
        true
      ),
      path(
        [
          [0, 0, -1],
          [0, 0, 1]
        ],
        1,
        true
      )
    ];
    if (r > 0)
      out.push(
        path(
          circle((x, y) => [r * x, r * y, z]),
          2,
          false,
          true
        )
      );
    out.push(path([origin, rim], 1), path([origin, center, rim], 3), ball(center, 0.035, 3), {
      t: 'dot',
      p: project(origin),
      label: 'O',
      dir: [-1, 0],
      color: 1
    });
    return out;
  },
  readout: (s, p) => [
    ['s', s, '%'],
    ['d', (Math.abs(s) * (p.r ?? 5)) / 100, 'cm'],
    ['r', circleRadius(s, p), 'cm']
  ]
};

const height = (t: number, { h = 1, k = 1 }: Params) => h + k * t;
const distance = (t: number, p: Params) => Math.abs(height(t, p));
const nearest = ({ h = 1, k = 1 }: Params) => (k === 0 ? 0 : -h / k);
const droiteplan: AnimModel = {
  id: 'droiteplan',
  title: 'Droite, plan et projeté orthogonal · 3D',
  space: true,
  params: [param('h', 'h', 'cm', -2, 2, 0.1, 1), { ...param('k', 'k', '', -2, 2, 1, 1), integer: true }, ...camera],
  axis: { symbol: 't', unit: 'cm', min: -3, label: 'Abscisse du point M' },
  tmax: () => 3,
  checkpoint: (p) => ({ label: 'Distance minimale', t: nearest(p) }),
  curve: {
    label: 'MH',
    unit: 'cm',
    y: distance,
    range: (p) => [0, 1.1 * Math.max(1, distance(-3, p), distance(3, p))],
    marks
  },
  scene(t, p) {
    const at = (x: number): XYZ => [x, 0, height(x, p)];
    const { project, path, ball } = view(p, 1 / Math.max(4, Math.hypot(...at(-3)), Math.hypot(...at(3))));
    const m = at(t),
      foot: XYZ = [t, 0, 0];
    const out: SceneItem[] = [
      path(
        [
          [-3.5, -2, 0],
          [3.5, -2, 0],
          [3.5, 2, 0],
          [-3.5, 2, 0]
        ],
        2,
        false,
        true
      ),
      path(
        [
          [-3.5, 0, 0],
          [3.5, 0, 0]
        ],
        1,
        true
      ),
      path([at(-3), at(3)], 1)
    ];
    if (p.k !== 0 && Math.abs(t - nearest(p)) > 1e-8) out.push(ball(at(nearest(p)), 0.042, 2));
    if (distance(t, p) > 1e-8) {
      const dz = Math.sign(m[2]) * Math.min(0.28, distance(t, p));
      out.push(
        path([m, foot], 3, true),
        path(
          [
            [t + 0.28, 0, 0],
            [t + 0.28, 0, dz],
            [t, 0, dz]
          ],
          3
        ),
        { t: 'dot', p: project(foot), label: 'H', dir: [1, -Math.sign(dz)], color: 2 }
      );
    }
    out.push({
      t: 'dot',
      p: project(m),
      label: distance(t, p) < 1e-8 ? 'M=H' : 'M',
      dir: distance(t, p) < 1e-8 ? [-1, 2.6] : [-1, Math.sign(m[2])],
      color: 3
    });
    return out;
  },
  readout: (t, p) => [
    ['t', t, 'cm'],
    ['z_M', height(t, p), 'cm'],
    ['MH', distance(t, p), 'cm']
  ]
};

const dot = (angle: number, { u = 4, v = 3 }: Params) => (angle === 90 ? 0 : u * v * Math.cos(angle * rad));
const vecteurs: AnimModel = {
  id: 'vecteurs',
  title: 'Vecteurs et produit scalaire · 3D',
  space: true,
  params: [
    param('u', '\\|\\vec u\\|', '', 1, 5, 0.1, 4),
    param('v', '\\|\\vec v\\|', '', 1, 5, 0.1, 3),
    param('inclinaison', '\\beta', '°', 0, 90, 1, 55),
    ...camera
  ],
  axis: { symbol: 'θ', unit: '°', label: 'Angle entre les vecteurs' },
  tmax: () => 180,
  presets: [
    { label: '60°', t: 60 },
    { label: '120°', t: 120 }
  ],
  checkpoint: () => ({ label: 'Orthogonalité', t: 90 }),
  curve: { label: '\\vec u\\cdot\\vec v', unit: '', y: dot, range: (p) => [-1.1 * dot(0, p), 1.1 * dot(0, p)], marks },
  scene(angle, p) {
    const { u = 4, v = 3, inclinaison = 55 } = p;
    const { path, project } = view(p, 0.94 / Math.max(u, v));
    const point = (x: number, y: number): XYZ => [x, y * Math.cos(inclinaison * rad), y * Math.sin(inclinaison * rad)];
    const x = dot(angle, p) / u,
      tip = point(x, v * Math.sin(angle * rad)),
      foot = point(x, 0);
    const size = Math.min(u, v) * 0.28;
    const out: SceneItem[] = [
      path([point(-v, 0), point(Math.max(u, v), 0)], 1, true),
      path([tip, foot], 2, true),
      path(
        Array.from({ length: 41 }, (_, i) =>
          point(size * Math.cos((angle * rad * i) / 40), size * Math.sin((angle * rad * i) / 40))
        ),
        3
      )
    ];
    if (angle === 90) out.push(path([point(size, 0), point(size, size), point(0, size)], 3));
    const a = project(point(u, 0)),
      b = project(tip);
    // Les pointes peuvent se superposer à l’écran, même pour deux vecteurs distincts.
    const close = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.22;
    if (close) out.push({ t: 'label', p: [b[0], b[1] + 0.19], text: '\\vec v', color: 2 });
    out.push(
      { t: 'vec', a: project(origin), b: a, color: 1, label: '\\vec u' },
      { t: 'vec', a: project(origin), b, color: 2, ...(close ? {} : { label: '\\vec v' }) },
      { t: 'dot', p: project(foot), dir: [0, -1], color: 3 }
    );
    return out;
  },
  readout: (angle, p) => [
    ['\\theta', angle, '°'],
    ['x_H', dot(angle, p) / (p.u ?? 4), ''],
    ['\\vec u\\cdot\\vec v', dot(angle, p), '']
  ]
};
export const geometry3d = { cube, sphere, droiteplan, vecteurs };
