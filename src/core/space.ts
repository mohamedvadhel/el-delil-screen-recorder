import type { AnimModel, Params } from './anim';
import { param } from './param';
import type { Pt, SceneItem, Ink } from './scene';

export type XYZ = [number, number, number];
const rad = Math.PI / 180;
export const camera = [
  param('azimut', '\\text{Azimut}', '°', -180, 180, 1, 32),
  param('elevation', '\\text{Élévation}', '°', -90, 90, 1, 23),
  param('zoom', '\\text{Zoom}', '%', 50, 180, 5, 100)
];

// Base orthonormée de la caméra. La troisième coordonnée croît vers l’observateur.
export function projection({ azimut = 32, elevation = 23 }: Params) {
  const c = Math.cos(rad * azimut),
    s = Math.sin(rad * azimut),
    u = Math.cos(rad * elevation),
    v = Math.sin(rad * elevation);
  return ([x, y, z]: XYZ): XYZ => [c * x + s * y, v * (-s * x + c * y) + u * z, u * (s * x - c * y) + v * z];
}
const origin: XYZ = [0, 0, 0];
export function view(p: Params, scale: number) {
  const rotate = projection(p);
  const project = (a: XYZ): Pt => {
    const [x, y] = rotate(a);
    return [x * scale, y * scale];
  };
  const path = (pts: XYZ[], color: Ink = 1, dash = false, tint = false): SceneItem => ({
    t: 'path',
    pts: pts.map(project),
    color,
    style: dash ? 'dash' : 'line',
    closed: tint,
    tint
  });
  const ball = (at: XYZ, r: number, color: Ink): SceneItem => ({
    t: 'circle',
    c: project(at),
    r,
    style: 'fill',
    color
  });
  return { project, path, ball, depth: (a: XYZ) => rotate(a)[2] };
}
const marks = () => [];
const section = (s: number, { a = 4 }: Params) => (a * (1 - s / 100)) ** 2;
const pyramid: AnimModel = {
  id: 'pyramide',
  title: 'Section d’une pyramide · 3D',
  space: true,
  params: [param('a', 'a', 'cm', 2, 6, 0.1, 4), param('h', 'H', 'cm', 2, 6, 0.1, 5), ...camera],
  axis: { symbol: 's', unit: '%', label: 'Hauteur relative' },
  tmax: () => 100,
  checkpoint: () => ({ label: 'Mi-hauteur', t: 50 }),
  curve: { label: 'S', unit: 'cm²', range: ({ a = 4 }) => [0, a * a * 1.1], y: section, marks },
  scene(s, p) {
    const { a = 4, h = 5 } = p;
    const { path, depth, project } = view(p, 1 / Math.hypot(a / Math.SQRT2, h / 2));
    const top: XYZ = [0, 0, h / 2];
    const corners: XYZ[] = [
      [-1, -1, 0],
      [1, -1, 0],
      [1, 1, 0],
      [-1, 1, 0]
    ];
    const square = (k: number): XYZ[] => corners.map(([x, y]) => [(x * a * k) / 2, (y * a * k) / 2, h * (0.5 - k)]);
    const base = square(1);
    // Une arête est cachée si ses deux faces adjacentes tournent le dos à la caméra.
    const facing = base.map(([x, y], i) => {
      const [x2, y2] = base[(i + 1) % 4] ?? origin;
      return depth([x + x2, y + y2, (a * a) / (2 * h)]) >= 0;
    });
    const back: SceneItem[] = [],
      front: SceneItem[] = [];
    function edge(a: XYZ, b: XYZ, visible: boolean) {
      (visible ? front : back).push(path([a, b], 1, !visible));
    }
    base.forEach((q, i) => {
      edge(q, base[(i + 1) % 4] ?? origin, !!facing[i] || depth([0, 0, -1]) >= 0);
      edge(q, top, !!facing[i] || !!facing[(i + 3) % 4]);
    });
    const cut = square(1 - s / 100);
    return [
      ...back,
      path([[0, 0, -h / 2], top], 1, true),
      path(cut, 2, false, true),
      ...front,
      { t: 'dot', p: project([0, 0, h * (s / 100 - 0.5)]), color: 3, dir: [1, 0] }
    ];
  },
  readout: (s, p) => [
    ['s', s, '%'],
    ['z', ((p.h ?? 5) * s) / 100, 'cm'],
    ['S', section(s, p), 'cm²']
  ]
};

export function hydrogens(angle: number): XYZ[] {
  const r = Math.sqrt(8) / 3;
  return [
    [0, 0, 1],
    ...[0, 120, 240].map((offset): XYZ => [
      r * Math.cos((angle + offset) * rad),
      r * Math.sin((angle + offset) * rad),
      -1 / 3
    ])
  ];
}
const hx = (angle: number) => ((109 * Math.sqrt(8)) / 3) * Math.cos(angle * rad);
const methane: AnimModel = {
  id: 'methane',
  space: true,
  title: 'Méthane tétraédrique · 3D',
  params: camera.map((p) => (p.id === 'azimut' ? { ...p, def: 0 } : p)),
  axis: { symbol: 'θ', unit: '°', label: 'Rotation de la molécule' },
  tmax: () => 360,
  checkpoint: () => ({ label: 'Tiers de tour', t: 120 }),
  curve: { label: 'x_{H_1}', unit: 'pm', range: () => [-120, 120], y: hx, marks },
  scene(angle, p) {
    const { depth, ball, path } = view(p, 0.92);
    const atoms = hydrogens(angle)
      .map((at, i) => ({ at, color: i === 1 ? (3 as const) : (2 as const) }))
      .sort((a, b) => depth(a.at) - depth(b.at));
    const out: SceneItem[] = [];
    const bonds = (near: boolean) => {
      for (const { at, color } of atoms)
        if (depth(at) >= 0 === near) {
          const start: XYZ = near ? [at[0] * 0.27, at[1] * 0.27, at[2] * 0.27] : origin;
          out.push(path([start, at], 1), ball(at, 0.15, color));
        }
    };
    bonds(false);
    out.push(ball(origin, 0.25, 1));
    bonds(true);
    return out;
  },
  readout: (angle) => [
    ['\\theta', angle, '°'],
    ['x_{H_1}', hx(angle), 'pm'],
    ['CH', 109, 'pm'],
    ['\\widehat{HCH}', Math.acos(-1 / 3) / rad, '°']
  ]
};

// Électron non relativiste. En mT, ns et Mm/s, les distances sont en mm.
export function orbit(t: number, { b = 2, v = 2, w = 0.6 }: Params) {
  const omega = 0.175882 * b;
  const radius = v / omega,
    period = (2 * Math.PI) / omega;
  return {
    radius,
    period,
    pitch: w * period,
    x: radius * Math.cos(omega * t),
    y: radius * Math.sin(omega * t),
    z: w * t
  };
}
const helix: AnimModel = {
  id: 'helice',
  space: true,
  title: 'Électron en champ magnétique · 3D',
  params: [
    param('b', 'B', 'mT', 1, 5, 0.1, 2),
    param('v', 'v_{\\perp}', 'Mm/s', 1, 4, 0.1, 2),
    param('w', 'v_{\\parallel}', 'Mm/s', -1, 1, 0.1, 0.6),
    ...camera
  ],
  axis: { symbol: 't', unit: 'ns', label: 'Temps' },
  tmax: (p) => 2 * orbit(0, p).period,
  checkpoint: (p) => ({ label: 'Un tour', t: orbit(0, p).period }),
  curve: {
    label: 'x',
    unit: 'mm',
    range: (p) => {
      const r = 1.2 * orbit(0, p).radius;
      return [-r, r];
    },
    y: (t, p) => orbit(t, p).x,
    marks
  },
  scene(t, p) {
    const { radius, pitch, period } = orbit(0, p);
    const extent = Math.hypot(radius, pitch);
    const { project, ball, path } = view(p, 1 / extent);
    const at = (time: number): XYZ => {
      const { x, y, z } = orbit(time, p);
      return [x, y, z - pitch];
    };
    const length = Math.max(Math.abs(pitch), radius * 0.7);
    const out: SceneItem[] = [];
    for (const side of [-1, 0, 1]) {
      const x = side * radius * 1.25;
      out.push({
        t: 'vec',
        a: project([x, 0, -length]),
        b: project([x, 0, length]),
        color: 1,
        ...(side === 0 ? { label: 'B' } : {})
      });
    }
    out.push(
      path(
        Array.from({ length: 145 }, (_, i) => at((period * i) / 72)),
        1,
        true
      ),
      path(
        Array.from({ length: 145 }, (_, i) => at((t * i) / 144)),
        2
      ),
      ball(at(t), 0.066, 3)
    );
    return out;
  },
  readout(t, p) {
    const { radius, pitch, period } = orbit(t, p);
    return [
      ['t', t, 'ns'],
      ['R', radius, 'mm'],
      ['T', period, 'ns'],
      ['\\Delta z', pitch, 'mm']
    ];
  }
};
export const space = { pyramide: pyramid, methane, helice: helix };
