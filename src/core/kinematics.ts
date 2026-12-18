import { param } from './param';
import type { AnimModel, Params } from './anim';
import type { Pt, SceneItem } from './scene';

const time = (t: number): [string, number, string] => ['t', t, 's'];
const ball = (c: Pt, r: number): SceneItem => ({ t: 'circle', c, r, style: 'fill', color: 3 });
const line = (a: Pt, b: Pt): SceneItem => ({ t: 'path', pts: [a, b], style: 'thin', color: 1 });
const velocity = (a: Pt, x: number, y: number): SceneItem => ({
  t: 'vec',
  a,
  b: [a[0] + x, a[1] + y],
  color: 2,
  label: '\\vec v'
});

function straight(accelerated: boolean): AnimModel {
  const x = (t: number, { x0 = 0, v0 = 2, a = 0 }: Params) => x0 + v0 * t + (a * t * t) / 2;
  const v = (t: number, { v0 = 2, a = 0 }: Params) => v0 + a * t;
  const end = ({ duree = 6 }: Params) => duree;
  function range(p: Params): Pt {
    const turn = p.a ? Math.max(0, Math.min(end(p), -v(0, p) / p.a)) : 0;
    const xs = [0, x(0, p), x(end(p), p), x(turn, p)];
    const lo = Math.min(...xs),
      hi = Math.max(...xs),
      pad = Math.max(1, (hi - lo) * 0.12);
    return [lo - pad, hi + pad];
  }
  return {
    relativePadding: 0.115,
    id: accelerated ? 'mruv' : 'mru',
    handles: [{ id: 'x0', point: (p) => [x(0, p), 0], value: ([u]) => u }],
    title: accelerated ? 'Mouvement rectiligne uniformément varié' : 'Mouvement rectiligne uniforme',
    params: [
      param('x0', 'x_0', 'm', -20, 20, 1, 0),
      param('v0', 'v_0', 'm/s', -10, 10, 0.5, 2),
      ...(accelerated ? [param('a', 'a', 'm/s²', -5, 5, 0.1, 1)] : []),
      param('duree', 'T', 's', 1, 20, 1, 6)
    ],
    tmax: end,
    curve: { label: 'x', unit: 'm', y: x, range, marks: () => [] },
    scene(t, p) {
      const [lo, hi] = range(p),
        span = hi - lo;
      const c: Pt = [x(t, p), 0];
      const trail: SceneItem[] = [];
      for (let i = 0; i <= 12 && (end(p) * i) / 12 <= t; i++)
        trail.push(ball([x((end(p) * i) / 12, p), 0], span * 0.008));
      return [
        line([lo, 0], [hi, 0]),
        { t: 'dot', p: [0, 0], dir: [0, -1], label: 'O', color: 1, mark: true },
        ...trail,
        ball(c, span * 0.025),
        velocity(c, (v(t, p) * span * 0.23) / Math.max(1, Math.abs(v(0, p)), Math.abs(v(end(p), p))), 0)
      ];
    },
    readout: (t, p) => [time(t), ['x', x(t, p), 'm'], ['v', v(t, p), 'm/s'], ['a', p.a ?? 0, 'm/s²']]
  };
}

function vertical(fall: boolean): AnimModel {
  function data({ h = 0, v0 = 0, angle = 0, g = 9.8 }: Params) {
    const rad = (angle * Math.PI) / 180,
      vx = v0 * Math.cos(rad),
      vy = v0 * Math.sin(rad);
    const peak = vy / g,
      top = h + (vy * vy) / (2 * g),
      end = peak + Math.sqrt((2 * top) / g);
    const y = (t: number) => Math.max(0, h + t * (vy - (g * t) / 2));
    const span = Math.max(top, vx * end);
    const k = span ? (span * 0.22) / Math.hypot(vx, vy - g * end) : 0;
    return { vx, vy, g, peak, top, end, y, span, k };
  }
  return {
    relativePadding: 0.115,
    id: fall ? 'chutelibre' : 'parabole',
    handles: [
      { id: 'h', point: (p) => [0, data(p).y(0)], value: ([, y]) => y },
      ...(fall
        ? []
        : [
            {
              id: 'angle',
              point: (p: Params): Pt => {
                const { vx, vy, k, y } = data(p);
                return [vx * k, y(0) + vy * k];
              },
              value: ([x, y]: Pt, p: Params) => (Math.atan2(y - (p.h ?? 0), Math.max(0, x)) * 180) / Math.PI
            }
          ])
    ],
    title: fall ? 'Chute libre sans vitesse initiale' : 'Mouvement parabolique',
    params: [
      param('h', 'h_0', 'm', fall ? 1 : 0, 50, 0.5, fall ? 10 : 0),
      param('g', 'g', 'm/s²', 1, 25, 0.01, 9.8),
      ...(fall ? [] : [param('v0', 'v_0', 'm/s', 1, 30, 0.5, 10), param('angle', '\\alpha', '°', 5, 85, 1, 45)])
    ],
    tmax: (p) => data(p).end,
    ...(!fall ? { checkpoint: (p: Params) => ({ label: 'Sommet', t: data(p).peak }) } : {}),
    curve: {
      label: 'y',
      unit: 'm',
      y: (t, p) => data(p).y(t),
      range: (p) => [0, data(p).top * 1.15],
      marks: (p) => (fall ? [] : [{ x: data(p).peak, y: data(p).top, label: 'S' }])
    },
    scene(t, p) {
      const { vx, vy, g, end, top, y, peak, k, span } = data(p);
      const r = span * 0.019;
      const point = (s: number): Pt => [vx * s, y(s)];
      const items: SceneItem[] = [line([-span * 0.12, 0], [vx * end + span * 0.12, 0]), line([0, 0], [0, top])];
      for (let i = 0; i <= 20 && (i * end) / 20 <= t; i++) items.push(ball(point((i * end) / 20), r / 3));
      if (!fall) {
        const summit = point(peak);
        items.push(
          { t: 'path', pts: Array.from({ length: 61 }, (_, i) => point((end * i) / 60)), style: 'dash', color: 1 },
          { t: 'path', pts: [[0, top], summit, [summit[0], 0]], style: 'dash', color: 1 },
          { t: 'label', p: [summit[0], top + 4 * r], text: 'S', color: 1 },
          { t: 'label', p: [vx * end + 7 * r, -3 * r], text: 'x', color: 1 }
        );
      }
      items.push({ t: 'label', p: [-3 * r, top], text: 'y', color: 1 });
      items.push(ball(point(t), r), velocity(point(t), vx * k, (vy - g * t) * k));
      return items;
    },
    readout(t, p) {
      const { vx, vy, g, y } = data(p);
      const out: [string, number, string][] = [time(t), ['y', y(t), 'm'], ['v_y', vy - g * t, 'm/s']];
      if (!fall) out.push(['x', vx * t, 'm'], ['v_x', vx, 'm/s']);
      return out;
    }
  };
}

const omega = ({ periode = 4 }: Params) => (2 * Math.PI) / periode;
const mcu: AnimModel = {
  relativePadding: 0.115,
  id: 'mcu',
  handles: [{ id: 'r', point: ({ r = 2 }) => [r, 0], value: ([x]) => x }],
  title: 'Mouvement circulaire uniforme',
  params: [param('r', 'R', 'm', 0.1, 10, 0.1, 2), param('periode', 'T', 's', 0.5, 10, 0.1, 4)],
  tmax: (p) => 2 * (p.periode ?? 4),
  curve: {
    label: 'y',
    unit: 'm',
    y: (t, p) => (p.r ?? 2) * Math.sin(omega(p) * t),
    range: ({ r = 2 }) => [-1.1 * r, 1.1 * r],
    marks: ({ periode = 4 }) => [{ x: periode, label: 'T' }]
  },
  scene(t, p) {
    const r = p.r ?? 2,
      a = omega(p) * t,
      x = r * Math.cos(a),
      y = r * Math.sin(a);
    return [
      { t: 'circle', c: [0, 0], r, style: 'dash', color: 1 },
      line([0, 0], [x, y]),
      line([0, y], [x, y]),
      ball([x, y], 0.06 * r),
      velocity([x, y], -y / 2, x / 2),
      { t: 'vec', a: [x, y], b: [x / 2, y / 2], label: '\\vec a', color: 3 }
    ];
  },
  readout: (t, p) => [
    time(t),
    ['\\omega', omega(p), 'rad/s'],
    ['v', omega(p) * (p.r ?? 2), 'm/s'],
    ['a', omega(p) ** 2 * (p.r ?? 2), 'm/s²']
  ]
};
export const kinematics = {
  mru: straight(false),
  mruv: straight(true),
  mcu,
  chutelibre: vertical(true),
  parabole: vertical(false)
};
