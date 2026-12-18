import { param } from './param';
import type { AnimModel, CurveSpec, Params } from './anim';
import { add, dir, mul, perp, type Ink, type Pt, type SceneItem } from './scene';

/* Cas classiques de dynamique du point : fils et poulies idéaux, ressorts sans masse. */

const line = (pts: Pt[], color: Ink = 1, style: 'line' | 'thin' | 'dash' = 'line'): SceneItem => ({
  t: 'path',
  pts,
  color,
  style
});
const box = (c: Pt, w: number, h: number, color: Ink = 2, u: Pt = [1, 0]): SceneItem => {
  const n = perp(u);
  const corner = (a: number, b: number) => add(c, add(mul(u, (a * w) / 2), mul(n, (b * h) / 2)));
  return {
    t: 'path',
    pts: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
    closed: true,
    style: 'line',
    color
  };
};
const vec = (a: Pt, d: Pt, label: string, color: Ink, force = true): SceneItem => ({
  t: 'vec',
  a,
  b: add(a, d),
  label,
  color,
  force
});
const ground = (x0: number, x1: number, y = 0): SceneItem[] => {
  const pts: Pt[] = [];
  for (let x = x0 + 0.15; x < x1; x += 0.3) pts.push([x, y], [x - 0.2, y - 0.25]);
  return [
    line([
      [x0, y],
      [x1, y]
    ]),
    { t: 'path', pts, style: 'hatch', color: 1 }
  ];
};
const spring = (a: Pt, b: Pt, turns = 12, amp = 0.2): Pt[] => {
  const d: Pt = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(...d) || 1e-9;
  const u = mul(d, 1 / L),
    n = perp(u),
    e = Math.min(0.25, L * 0.1);
  const out: Pt[] = [a, add(a, mul(u, e))];
  for (let i = 0; i < turns; i++)
    out.push(add(add(a, mul(u, e + ((L - 2 * e) * (i + 0.5)) / turns)), mul(n, i % 2 ? -amp : amp)));
  out.push(add(a, mul(u, L - e)), b);
  return out;
};
const energyCurves = (labels: string[], values: (t: number, p: Params) => number[], top: (p: Params) => number) =>
  labels.map((label, i): CurveSpec => ({
    label,
    unit: 'J',
    y: (t, p) => values(t, p)[i] ?? 0,
    range: (p) => {
      const v = Math.max(0.1, top(p) * 1.1);
      return [-v, v];
    },
    marks: () => []
  }));
const gravity = param('g', 'g', 'm/s²', 1, 10, 0.01, 9.8);
const rad = Math.PI / 180;

/* ---------- Machine d’Atwood ---------- */

// Poulie en disque homogène de masse M : moment d’inertie M R²/2, fil sans glissement.
export function atwood(t: number, { m1 = 1, m2 = 1.5, M = 0, g = 9.8 }: Params) {
  const a = ((m2 - m1) * g) / (m1 + m2 + M / 2);
  const end = a ? Math.min(5, Math.sqrt((2 * 1.6) / Math.abs(a))) : 5;
  const s = Math.min(t, end);
  return { a, end, x: (a * s * s) / 2, v: a * s, T1: m1 * (g + a), T2: m2 * (g - a) };
}
const atwoodModel: AnimModel = {
  id: 'atwood',
  title: 'Machine d’Atwood',
  params: [
    param('m1', 'm_1', 'kg', 0.1, 3, 0.1, 1),
    param('m2', 'm_2', 'kg', 0.1, 3, 0.1, 1.5),
    param('M', 'M', 'kg', 0, 2, 0.1, 0),
    gravity
  ],
  tmax: (p) => atwood(0, p).end,
  forceReadoutStart: 4,
  relativePadding: 0.12,
  checkpoint: (p) => ({ t: atwood(0, p).end, label: 'Fin de la course' }),
  curve: { label: 'x_2', unit: 'm', y: (t, p) => atwood(t, p).x, range: () => [-1.8, 1.8], marks: () => [] },
  energies: energyCurves(
    ['E_c', 'E_p', 'E_m'],
    (t, p) => {
      const { v, x } = atwood(t, p);
      const { m1 = 1, m2 = 1.5, M = 0, g = 9.8 } = p;
      const kinetic = 0.5 * (m1 + m2 + M / 2) * v * v,
        potential = (m1 - m2) * g * x;
      return [kinetic, potential, kinetic + potential];
    },
    (p) => {
      const { v } = atwood(atwood(0, p).end, p);
      return 0.5 * ((p.m1 ?? 1) + (p.m2 ?? 1.5) + (p.M ?? 0) / 2) * v * v;
    }
  ),
  scene(t, p) {
    const { x, T1, T2 } = atwood(t, p);
    const { m1 = 1, m2 = 1.5, g = 9.8 } = p;
    const side = (m: number) => 0.45 * Math.cbrt(m);
    const y1 = 2.6 + x,
      y2 = 2.6 - x;
    const scale = 1.4 / Math.max(m1 * g, m2 * g, T1, T2);
    const items: SceneItem[] = [
      ...ground(-2.2, 2.2),
      line([
        [-1.2, 7],
        [1.2, 7]
      ]),
      line([
        [0, 7],
        [0, 6]
      ]),
      { t: 'circle', c: [0, 6], r: 0.5, style: 'line', color: 1 },
      { t: 'dot', p: [0, 6], dir: [0, 1], color: 1 },
      line([
        [-0.5, 6],
        [-0.5, y1 + side(m1) / 2]
      ]),
      line([
        [0.5, 6],
        [0.5, y2 + side(m2) / 2]
      ]),
      box([-0.5, y1], side(m1), side(m1)),
      box([0.5, y2], side(m2), side(m2)),
      { t: 'label', p: [-1.25, y1], text: 'm_1', color: 2 },
      { t: 'label', p: [1.25, y2], text: 'm_2', color: 2 }
    ];
    for (const [cx, y, m, T] of [
      [-0.5, y1, m1, T1],
      [0.5, y2, m2, T2]
    ] as const)
      items.push(
        vec([cx, y], [0, -m * g * scale], '\\vec P', 3),
        vec([cx, y + side(m) / 2], [0, T * scale], '\\vec T', 1)
      );
    return items;
  },
  readout(t, p) {
    const z = atwood(t, p);
    return [
      ['t', t, 's'],
      ['x_2', z.x, 'm'],
      ['v', z.v, 'm/s'],
      ['a', z.a, 'm/s²'],
      ['T_1', z.T1, 'N'],
      ['T_2', z.T2, 'N']
    ];
  }
};

/* ---------- Angle de glissement ---------- */

// On incline lentement le plan : frottement statique tant que tan α ≤ μs, puis frottement de glissement μk N.
export function slope(alpha: number, { m = 1, mus = 0.5, muk = 0.4, g = 9.8 }: Params) {
  const limit = Math.atan(mus) / rad;
  const kinetic = Math.min(muk, mus);
  const [c, s] = dir(alpha);
  const normal = m * g * c;
  const sliding = alpha > limit;
  const friction = sliding ? kinetic * normal : m * g * s;
  return { limit, normal, friction, max: mus * normal, sliding, a: sliding ? g * (s - kinetic * c) : 0 };
}
const slip: AnimModel = {
  id: 'glissement',
  title: 'Angle de glissement sur un plan incliné',
  axis: { symbol: 'α', label: 'Inclinaison', unit: '°' },
  params: [
    param('m', 'm', 'kg', 0.2, 5, 0.1, 1),
    param('mus', '\\mu_s', '', 0.1, 1.2, 0.01, 0.5),
    param('muk', '\\mu_k', '', 0.05, 1.2, 0.01, 0.4),
    gravity
  ],
  tmax: () => 60,
  forceReadoutStart: 2,
  forceCurve: true,
  checkpoint: (p) => ({ t: slope(0, p).limit, label: 'Début du glissement' }),
  curve: {
    label: 'f',
    unit: 'N',
    y: (alpha, p) => slope(alpha, p).friction,
    range: (p) => [0, 1.1 * (p.m ?? 1) * (p.g ?? 9.8)],
    marks: (p) => [{ x: slope(0, p).limit, label: '\\alpha_{lim}' }]
  },
  scene(alpha, p) {
    const z = slope(alpha, p);
    const u = dir(alpha),
      n = perp(u);
    const top = mul(u, 6);
    const c = add(mul(u, 3.4), mul(n, 0.35));
    const scale = 1.6 / ((p.m ?? 1) * (p.g ?? 9.8));
    const items: SceneItem[] = [
      ...ground(-0.3, 6.6),
      line([[0, 0], top, [top[0], 0]], 1, 'thin'),
      { t: 'arc', c: [0, 0], r: 1, a0: 0, a1: alpha * rad, label: '\\alpha', color: 1 },
      box(c, 0.9, 0.7, 2, u),
      vec(c, [0, -(p.m ?? 1) * (p.g ?? 9.8) * scale], '\\vec P', 3),
      vec(c, mul(n, z.normal * scale), '\\vec N', 2),
      vec(add(mul(u, 3.4), mul(n, 0.02)), mul(u, z.friction * scale), '\\vec f', 3),
      {
        t: 'label',
        p: [3, -1],
        text: z.sliding ? '\\text{Le solide glisse}' : '\\text{Le solide reste immobile}',
        color: z.sliding ? 3 : 2
      }
    ];
    if (z.sliding) items.push(vec(add(c, mul(n, 0.6)), mul(u, -1.2), '\\vec a', 2, false));
    return items;
  },
  readout(alpha, p) {
    const z = slope(alpha, p);
    return [
      ['\\alpha', alpha, '°'],
      ['\\tan\\alpha', Math.tan(alpha * rad), ''],
      ['N', z.normal, 'N'],
      ['f', z.friction, 'N'],
      ['f_{max}', z.max, 'N'],
      ['a', z.a, 'm/s²']
    ];
  }
};

/* ---------- Solide sur une demi-sphère ---------- */

// Sans frottement, départ au repos à θ0 du sommet : v² = 2gR(cos θ0 − cos θ) et
// N = mg(3 cos θ − 2 cos θ0). Le contact cesse quand cos θ = (2/3) cos θ0, puis chute libre.
const DT = 1 / 2000;
const cache = new Map<string, { theta: Float64Array; leave: number; end: number; frac: number }>();
function dome({ R = 1.5, theta0 = 5, g = 9.8 }: Params) {
  const key = `${R}:${theta0}:${g}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c0 = Math.cos(theta0 * rad);
  const thetas: number[] = [];
  let x = theta0 * rad,
    v = 0;
  const acc = (q: number) => (g / R) * Math.sin(q);
  while (Math.cos(x) > (2 / 3) * c0 && thetas.length < 400000) {
    thetas.push(x);
    const k1x = v,
      k1v = acc(x),
      k2x = v + (DT / 2) * k1v,
      k2v = acc(x + (DT / 2) * k1x),
      k3x = v + (DT / 2) * k2v,
      k3v = acc(x + (DT / 2) * k2x),
      k4x = v + DT * k3v,
      k4v = acc(x + DT * k3x);
    x += (DT / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (DT / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  // Dernier pas raccourci pour tomber exactement sur l’angle de décollage.
  const last = thetas.at(-1) ?? x;
  const off = Math.acos((2 / 3) * c0);
  const frac = x === last ? 0 : (off - last) / (x - last);
  thetas.push(off);
  const leave = (thetas.length - 2 + frac) * DT;
  // Chute libre jusqu’au sol (y = 0) depuis le point de décollage.
  const speed = Math.sqrt(2 * g * R * (c0 - Math.cos(off)));
  const vy = -speed * Math.sin(off),
    y0 = R * Math.cos(off);
  const fall = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
  const out = { theta: Float64Array.from(thetas), leave, end: leave + fall, frac };
  if (cache.size > 20) cache.clear();
  cache.set(key, out);
  return out;
}
export function sphereState(t: number, p: Params) {
  const { R = 1.5, theta0 = 5, g = 9.8, m = 0.5 } = p;
  const d = dome(p);
  const c0 = Math.cos(theta0 * rad);
  const time = Math.max(0, Math.min(t, d.end));
  if (time < d.leave) {
    const f = time / DT,
      i = Math.floor(f),
      last = i === d.theta.length - 2,
      r = last && d.frac > 0 ? Math.min(1, (f - i) / d.frac) : f - i;
    const th = (d.theta[i] ?? 0) * (1 - r) + (d.theta[Math.min(i + 1, d.theta.length - 1)] ?? 0) * r;
    const speed = Math.sqrt(Math.max(0, 2 * g * R * (c0 - Math.cos(th))));
    return {
      contact: true,
      theta: th,
      pos: [R * Math.sin(th), R * Math.cos(th)] as Pt,
      vel: mul([Math.cos(th), -Math.sin(th)], speed),
      normal: Math.max(0, m * g * (3 * Math.cos(th) - 2 * c0))
    };
  }
  const off = Math.acos((2 / 3) * c0);
  const speed = Math.sqrt(2 * g * R * (c0 - Math.cos(off)));
  const s = time - d.leave;
  const v0: Pt = mul([Math.cos(off), -Math.sin(off)], speed);
  const pos: Pt = [R * Math.sin(off) + v0[0] * s, R * Math.cos(off) + v0[1] * s - (g * s * s) / 2];
  return { contact: false, theta: Math.atan2(pos[0], pos[1]), pos, vel: [v0[0], v0[1] - g * s] as Pt, normal: 0 };
}
const sphere: AnimModel = {
  id: 'demisphere',
  title: 'Solide glissant sur une demi-sphère',
  params: [
    param('R', 'R', 'm', 0.5, 3, 0.1, 1.5),
    param('theta0', '\\theta_0', '°', 1, 30, 1, 5),
    param('m', 'm', 'kg', 0.1, 2, 0.1, 0.5),
    gravity
  ],
  tmax: (p) => dome(p).end,
  forceReadoutStart: 4,
  forceCurve: true,
  relativePadding: 0.1,
  checkpoint: (p) => ({ t: dome(p).leave, label: 'Décollage' }),
  curve: {
    label: 'N',
    unit: 'N',
    y: (t, p) => sphereState(t, p).normal,
    range: (p) => [0, 1.1 * (p.m ?? 0.5) * (p.g ?? 9.8)],
    marks: (p) => [{ x: dome(p).leave, label: 't_d' }]
  },
  scene(t, p) {
    const { R = 1.5, theta0 = 5, m = 0.5, g = 9.8 } = p;
    const z = sphereState(t, p);
    const off = Math.acos((2 / 3) * Math.cos(theta0 * rad));
    const scale = (0.9 * R) / (m * g);
    const trail: Pt[] = [];
    for (let i = 0; i <= 40; i++) trail.push(sphereState((i * t) / 40, p).pos);
    const radial: Pt = [Math.sin(z.theta), Math.cos(z.theta)];
    const items: SceneItem[] = [
      ...ground(-R - 0.6, 2.4 * R + 1),
      { t: 'arc', c: [0, 0], r: R, a0: 0, a1: Math.PI, color: 1 },
      line(
        [
          [0, 0],
          [0, R + 0.4]
        ],
        1,
        'dash'
      ),
      line([[0, 0], mul([Math.sin(off), Math.cos(off)], R)], 1, 'dash'),
      { t: 'arc', c: [0, 0], r: 0.35 * R, a0: Math.PI / 2 - off, a1: Math.PI / 2, label: '\\theta_d', color: 1 },
      { t: 'dot', p: mul([Math.sin(off), Math.cos(off)], R), dir: [1, 1], mark: true, color: 1 },
      line(trail, 3, 'thin'),
      { t: 'circle', c: add(z.pos, mul(radial, 0.08 * R)), r: 0.08 * R, style: 'fill', color: 2 },
      vec(z.pos, [0, -m * g * scale], '\\vec P', 3),
      vec(z.pos, mul(z.vel, (0.35 * R) / Math.sqrt(g * R)), '\\vec v', 2, false)
    ];
    if (z.contact && z.normal > 1e-9) items.push(vec(z.pos, mul(radial, z.normal * scale), '\\vec N', 1));
    return items;
  },
  readout(t, p) {
    const z = sphereState(t, p);
    return [
      ['t', t, 's'],
      ['\\theta', z.theta / rad, '°'],
      ['\\cos\\theta', Math.cos(z.theta), ''],
      ['v', Math.hypot(...z.vel), 'm/s'],
      ['N', z.normal, 'N']
    ];
  }
};

/* ---------- Deux masses reliées par un ressort ---------- */

// Sur un rail horizontal sans frottement, lâchées au repos, ressort comprimé de c.
// Le centre d’inertie reste immobile, l’allongement oscille à ω = √(k/μ) avec μ = m1 m2/(m1 + m2).
const NATURAL = 3;
export function twoMasses(t: number, { m1 = 1, m2 = 2, k = 20, c = 1 }: Params) {
  const total = m1 + m2,
    omega = Math.sqrt((k * total) / (m1 * m2));
  const stretch = -c * Math.cos(omega * t),
    rate = c * omega * Math.sin(omega * t);
  const d = NATURAL + stretch;
  return {
    omega,
    stretch,
    x1: (-m2 / total) * d,
    x2: (m1 / total) * d,
    v1: (-m2 / total) * rate,
    v2: (m1 / total) * rate,
    force: -k * stretch
  };
}
const pair: AnimModel = {
  id: 'deuxmasses',
  title: 'Deux masses reliées par un ressort',
  params: [
    param('m1', 'm_1', 'kg', 0.2, 3, 0.1, 1),
    param('m2', 'm_2', 'kg', 0.2, 3, 0.1, 2),
    param('k', 'k', 'N/m', 5, 100, 1, 20),
    param('c', 'c', 'm', 0.2, 1.5, 0.1, 1)
  ],
  tmax: (p) => (3 * 2 * Math.PI) / twoMasses(0, p).omega,
  relativePadding: 0.1,
  checkpoint: (p) => ({ t: (2 * Math.PI) / twoMasses(0, p).omega, label: 'Une période' }),
  curve: {
    label: '\\Delta\\ell',
    unit: 'm',
    y: (t, p) => twoMasses(t, p).stretch,
    range: (p) => [-1.15 * (p.c ?? 1), 1.15 * (p.c ?? 1)],
    marks: () => []
  },
  energies: energyCurves(
    ['E_{c1}', 'E_{c2}', 'E_e'],
    (t, p) => {
      const z = twoMasses(t, p);
      return [0.5 * (p.m1 ?? 1) * z.v1 ** 2, 0.5 * (p.m2 ?? 2) * z.v2 ** 2, 0.5 * (p.k ?? 20) * z.stretch ** 2];
    },
    (p) => 0.5 * (p.k ?? 20) * (p.c ?? 1) ** 2
  ),
  scene(t, p) {
    const z = twoMasses(t, p);
    const { m1 = 1, m2 = 2 } = p;
    const s1 = 0.5 * Math.cbrt(m1),
      s2 = 0.5 * Math.cbrt(m2);
    const items: SceneItem[] = [
      ...ground(-4.5, 4.5),
      line(
        [
          [0, -0.4],
          [0, 2]
        ],
        1,
        'dash'
      ),
      { t: 'label', p: [0, 2.3], text: 'G', color: 1 },
      line(spring([z.x1 + s1 / 2, 0.3], [z.x2 - s2 / 2, 0.3]), 3, 'thin'),
      box([z.x1, s1 / 2], s1, s1),
      box([z.x2, s2 / 2], s2, s2),
      { t: 'label', p: [z.x1, -0.55], text: 'm_1', color: 2 },
      { t: 'label', p: [z.x2, -0.55], text: 'm_2', color: 2 }
    ];
    const scale = 0.8 / Math.max(1e-9, (p.k ?? 20) * (p.c ?? 1));
    if (Math.abs(z.force) > 1e-9)
      items.push(
        vec([z.x1, s1 + 0.15], [-z.force * scale, 0], '\\vec F_1', 1),
        vec([z.x2, s2 + 0.15], [z.force * scale, 0], '\\vec F_2', 1)
      );
    return items;
  },
  readout(t, p) {
    const z = twoMasses(t, p);
    return [
      ['t', t, 's'],
      ['x_1', z.x1, 'm'],
      ['x_2', z.x2, 'm'],
      ['\\Delta\\ell', z.stretch, 'm'],
      ['p_1+p_2', (p.m1 ?? 1) * z.v1 + (p.m2 ?? 2) * z.v2, 'kg·m/s']
    ];
  }
};

/* ---------- Travail d’une force constante ---------- */

// Solide tiré sur un sol horizontal par F inclinée de β. N = mg − F sin β (sans décoller),
// frottement de glissement μN, départ au repos, course de 5 m. ΔEc = W(F) + W(f).
const COURSE = 5;
export function work(t: number, { F = 10, beta = 30, m = 2, mu = 0.2, g = 9.8 }: Params) {
  const [c, s] = dir(beta);
  const normal = Math.max(0, m * g - F * s);
  const drive = F * c - mu * normal;
  const a = drive > 0 ? drive / m : 0;
  const end = a ? Math.sqrt((2 * COURSE) / a) : 4;
  const time = Math.min(t, end);
  const d = (a * time * time) / 2,
    v = a * time;
  const friction = a ? mu * normal : Math.min(F * c, mu * normal);
  return { a, end, d, v, normal, friction, WF: F * c * d, Wf: a ? -mu * normal * d : 0, Ec: 0.5 * m * v * v };
}
const workModel: AnimModel = {
  id: 'travail',
  title: 'Travail d’une force et énergie cinétique',
  params: [
    param('F', 'F', 'N', 0, 30, 0.5, 10),
    param('beta', '\\beta', '°', 0, 80, 1, 30),
    param('m', 'm', 'kg', 0.5, 5, 0.1, 2),
    param('mu', '\\mu', '', 0, 0.8, 0.01, 0.2),
    gravity
  ],
  tmax: (p) => work(0, p).end,
  // Le bouton des forces masque les vecteurs, pas les travaux.
  forceReadoutStart: 7,
  checkpoint: (p) => ({ t: work(0, p).end, label: 'Fin de la course' }),
  curve: {
    label: 'E_c',
    unit: 'J',
    y: (t, p) => work(t, p).Ec,
    range: (p) => [0, Math.max(1, 1.1 * work(work(0, p).end, p).WF)],
    marks: () => []
  },
  energies: energyCurves(
    ['W(\\vec F)', 'W(\\vec f)', 'E_c'],
    (t, p) => {
      const z = work(t, p);
      return [z.WF, z.Wf, z.Ec];
    },
    (p) => work(work(0, p).end, p).WF
  ),
  scene(t, p) {
    const z = work(t, p);
    const { F = 10, beta = 30, m = 2, g = 9.8 } = p;
    const x = -2.5 + z.d;
    const c: Pt = [x, 0.4];
    const scale = 1.5 / Math.max(F, m * g);
    const items: SceneItem[] = [
      ...ground(-3.4, 3.8),
      line(
        [
          [-2.5, -0.6],
          [2.5, -0.6]
        ],
        1,
        'dash'
      ),
      { t: 'label', p: [-2.5, -1], text: 'A', color: 1 },
      { t: 'label', p: [2.5, -1], text: 'B', color: 1 },
      box(c, 0.9, 0.8),
      vec(c, [0, -m * g * scale], '\\vec P', 3),
      vec(c, [0, z.normal * scale], '\\vec N', 2)
    ];
    if (z.d > 1e-6) items.push(vec([-2.5, -0.6], [z.d, 0], '', 2, false));
    if (F) items.push(vec(add(c, [0.45, 0]), mul(dir(beta), F * scale), '\\vec F', 1));
    if (z.friction > 1e-9) items.push(vec([x - 0.45, 0.05], [-z.friction * scale, 0], '\\vec f', 3));
    return items;
  },
  readout(t, p) {
    const z = work(t, p);
    return [
      ['t', t, 's'],
      ['AM', z.d, 'm'],
      ['v', z.v, 'm/s'],
      ['W(\\vec F)', z.WF, 'J'],
      ['W(\\vec f)', z.Wf, 'J'],
      ['W(\\vec P)', 0, 'J'],
      ['E_c', z.Ec, 'J']
    ];
  }
};

export const dynamics = {
  atwood: atwoodModel,
  glissement: slip,
  demisphere: sphere,
  deuxmasses: pair,
  travail: workModel
};
