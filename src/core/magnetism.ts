import { param } from './param';
import type { AnimModel, CurveSpec, Params } from './anim';
import { add, mul, unit, type Ink, type Pt, type SceneItem } from './scene';

/* Cas classiques d’électromagnétisme : particules chargées dans un champ magnétique uniforme,
   cyclotron, champ d’un solénoïde et induction par un aimant. Mécanique non relativiste. */

const line = (pts: Pt[], color: Ink = 1, style: 'line' | 'thin' | 'dash' = 'line'): SceneItem => ({
  t: 'path',
  pts,
  color,
  style
});
const vec = (a: Pt, d: Pt, label: string, color: Ink, force = true): SceneItem => ({
  t: 'vec',
  a,
  b: add(a, d),
  label,
  color,
  force
});
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const noMarks = () => [];
const rad = Math.PI / 180;
const MU0 = 4e-7 * Math.PI;
// Champ perpendiculaire à la page : point s’il sort (B > 0), croix s’il entre.
function fieldMark(c: Pt, r: number, out: boolean): SceneItem[] {
  const items: SceneItem[] = [{ t: 'circle', c, r, style: 'thin', color: 1 }];
  if (out) items.push({ t: 'circle', c, r: 0.22 * r, style: 'fill', color: 1 });
  else
    for (const s of [-1, 1])
      items.push({
        t: 'path',
        pts: [add(c, [-0.7 * r, s * 0.7 * r]), add(c, [0.7 * r, -s * 0.7 * r])],
        style: 'thin',
        color: 1
      });
  return items;
}
function fieldGrid(x0: number, x1: number, y0: number, y1: number, nx: number, ny: number, B: number) {
  const out: SceneItem[] = [];
  if (!B) return out;
  const r = 0.06 * Math.min((x1 - x0) / nx, (y1 - y0) / ny) * 2.5;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      out.push(...fieldMark([x0 + ((i + 0.5) * (x1 - x0)) / nx, y0 + ((j + 0.5) * (y1 - y0)) / ny], r, B > 0));
  return out;
}

/* ---------- Force de Lorentz ---------- */

// F = q v ∧ B avec B = B_z ez (ez sort de la page). q en e, v en Mm/s, B en T, F en pN.
const PICO = 0.1602177;
export function lorentzForce(alpha: number, { q = 1, v = 5, B = 0.5 }: Params): Pt {
  const vx = v * Math.cos(alpha * rad),
    vy = v * Math.sin(alpha * rad);
  return [q * vy * B * PICO, -q * vx * B * PICO];
}
const lorentz: AnimModel = {
  id: 'lorentz',
  title: 'Force de Lorentz sur une particule chargée',
  params: [
    { ...param('q', 'q', 'e', -2, 2, 1, 1), integer: true },
    param('B', 'B_z', 'T', -1, 1, 0.1, 0.5),
    param('v', 'v', 'Mm/s', 1, 10, 0.5, 5)
  ],
  axis: { symbol: 'α', label: 'Direction de la vitesse', unit: '°' },
  sceneSeek: (x, y) => Math.round(360 + (Math.atan2(y, x) * 180) / Math.PI) % 360,
  tmax: () => 360,
  presets: [
    { t: 90, label: 'Vitesse vers le haut' },
    { t: 180, label: 'Vitesse vers la gauche' }
  ],
  forceReadoutStart: 4,
  forceCurve: true,
  curve: {
    label: 'F_x',
    unit: 'pN',
    y: (t, p) => lorentzForce(t, p)[0],
    range: (p) => {
      const f = Math.max(0.05, Math.abs((p.q ?? 1) * (p.v ?? 5) * (p.B ?? 0.5)) * PICO * 1.15);
      return [-f, f];
    },
    marks: noMarks
  },
  scene(t, p) {
    const { q = 1, v = 5, B = 0.5 } = p;
    const F = lorentzForce(t, p);
    // Longueurs : 0,4 unité par Mm/s pour v ; la force à la même échelle que q·v·B avec |q B| = 1 → v.
    const out: SceneItem[] = fieldGrid(-5, 5, -5, 5, 5, 5, B);
    out.push(
      { t: 'circle', c: [0, 0], r: 0.3, style: q ? 'fill' : 'line', color: q > 0 ? 2 : 3 },
      label([0.45, -0.5], q > 0 ? '+' : q < 0 ? '-' : '0'),
      vec([0, 0], mul([Math.cos(t * rad), Math.sin(t * rad)], 0.4 * v), '\\vec v', 2, false),
      vec([0, 0], mul(F, 0.4 / PICO), '\\vec F', 3)
    );
    if (!B) out.push(label([0, 4], '\\vec B = \\vec 0'));
    return out;
  },
  readout(t, p) {
    const F = lorentzForce(t, p);
    return [
      ['\\alpha', t, '°'],
      ['q', p.q ?? 1, 'e'],
      ['v', p.v ?? 5, 'Mm/s'],
      ['B_z', p.B ?? 0.5, 'T'],
      ['F', Math.hypot(...F), 'pN'],
      ['F_x', F[0], 'pN'],
      ['F_y', F[1], 'pN']
    ];
  }
};

/* ---------- Électrons de vitesses différentes dans un champ uniforme ---------- */

// Unités : mm, ns, Mm/s (= mm/ns), mT. |e|/m = 1,75882 × 10^11 C/kg → ω = 0,175882 B rad/ns.
const ELECTRON = 0.175882;
const SPEEDS = ['v1', 'v2', 'v3'] as const;
export function beam(t: number, p: Params, i: number) {
  const B = p.B ?? 2;
  const w = ELECTRON * Math.abs(B);
  const s = Math.sign(B);
  const v = p[SPEEDS[i] ?? 'v1'] ?? 1.5 * (i + 1);
  // Entrée en O vers +y dans la région y > 0 ; la force −e v ∧ B dévie vers −x si B sort de la page.
  if (!w) return { v, r: Infinity, pos: [0, v * t] as Pt, vel: [0, v] as Pt, acc: [0, 0] as Pt };
  const r = v / w;
  const half = Math.PI / w;
  if (t <= half) {
    const a = w * t;
    return {
      v,
      r,
      pos: [-s * r * (1 - Math.cos(a)), r * Math.sin(a)] as Pt,
      vel: [-s * v * Math.sin(a), v * Math.cos(a)] as Pt,
      acc: [-s * v * w * Math.cos(a), -v * w * Math.sin(a)] as Pt
    };
  }
  // Sortie du champ après un demi-tour : mouvement rectiligne uniforme.
  return { v, r, pos: [-2 * s * r, -v * (t - half)] as Pt, vel: [0, -v] as Pt, acc: [0, 0] as Pt };
}
export function beams(t: number, p: Params) {
  const w = ELECTRON * Math.abs(p.B ?? 2);
  return { period: w ? (2 * Math.PI) / w : Infinity, w, electrons: SPEEDS.map((_, i) => beam(t, p, i)) };
}
const turned = (t: number, p: Params) => {
  const { w, period } = beams(0, p);
  return Math.min(t, period / 2) * w * (180 / Math.PI);
};
const rays: AnimModel = {
  id: 'rayons',
  title: 'Électrons de vitesses différentes dans un champ magnétique',
  timeUnit: 'ns',
  params: [
    param('B', 'B_z', 'mT', -5, 5, 0.5, 2),
    param('v1', 'v_1', 'Mm/s', 0.5, 6, 0.25, 1.5),
    param('v2', 'v_2', 'Mm/s', 0.5, 6, 0.25, 3),
    param('v3', 'v_3', 'Mm/s', 0.5, 6, 0.25, 4.5)
  ],
  tmax: (p) => {
    const { period } = beams(0, p);
    return Number.isFinite(period) ? 0.75 * period : 30;
  },
  checkpoint: (p) => {
    const { period } = beams(0, p);
    return { t: Number.isFinite(period) ? period / 2 : 15, label: 'Demi-tour' };
  },
  forceReadoutStart: 5,
  curve: {
    label: '\\theta',
    unit: '°',
    y: turned,
    range: () => [0, 200],
    marks: (p) => {
      const { period } = beams(0, p);
      return Number.isFinite(period)
        ? [
            { x: period / 2, label: 'T/2' },
            { y: 180, label: '180°' }
          ]
        : [];
    }
  },
  scene(t, p) {
    const { electrons, period } = beams(t, p);
    const B = p.B ?? 2;
    const fast = Math.max(...electrons.map((e) => e.v));
    const reach = Number.isFinite(period) ? Math.max(...electrons.map((e) => 2 * e.r)) : fast * 30;
    const size = Math.max(reach, 1);
    const k = (0.18 * size) / fast;
    const s = Math.sign(B) || 1;
    const out: SceneItem[] = fieldGrid(
      s > 0 ? -1.1 * size : -0.1 * size,
      s > 0 ? 0.1 * size : 1.1 * size,
      0,
      0.6 * size,
      6,
      3,
      B
    );
    out.push(
      line(
        [
          [-1.15 * size, 0],
          [1.15 * size, 0]
        ],
        1,
        'dash'
      ),
      label([s * 0.55 * size, -0.12 * size], '\\text{hors champ}')
    );
    electrons.forEach((e, i) => {
      const color = (i + 1) as Ink;
      const full: Pt[] = [],
        done: Pt[] = [];
      const end = Number.isFinite(period) ? 0.75 * period : 30;
      for (let j = 0; j <= 90; j++) {
        full.push(beam((end * j) / 90, p, i).pos);
        done.push(beam((t * j) / 90, p, i).pos);
      }
      out.push(
        line(full, color, 'thin'),
        line(done, color),
        { t: 'circle', c: e.pos, r: 0.025 * size, style: 'fill', color },
        label(add(e.pos, [0.05 * size, 0.06 * size]), `e_${i + 1}`),
        vec(e.pos, mul(e.vel, k), `\\vec v_${i + 1}`, color, false)
      );
      // F = m a : même rapport F/v pour les trois électrons (ω commune).
      if (e.acc[0] || e.acc[1]) out.push(vec(e.pos, mul(e.acc, k / (beams(0, p).w || 1)), `\\vec F_${i + 1}`, color));
    });
    return out;
  },
  readout(t, p) {
    const { electrons, period } = beams(t, p);
    return [
      ['t', t, 'ns'],
      ['T', period, 'ns'],
      ...electrons.map((e, i): [string, number, string] => [`R_${i + 1}`, e.r, 'mm']),
      ...electrons.map((e, i): [string, number, string] => [`F_${i + 1}`, Math.hypot(...e.acc) * 0.910938, 'fN'])
    ];
  }
};

/* ---------- Cyclotron ---------- */

// Proton : q/m = 9,5788 × 10^7 C/kg. Passage instantané entre les dees (largeur de l’intervalle
// négligée), tension U appliquée au bon signe à chaque passage, extraction par un déflecteur au
// dernier demi-tour. Unités : cm, ns, B en T, U en kV, énergie en MeV.
const PROTON = 9.5788e7;
// Demi-tours successifs : ordonnée du point d’entrée, rayon et sens de parcours. La source est placée
// pour que les centres des demi-cercles restent proches du centre des dees ; l’extraction a lieu au
// dernier demi-tour qui tient entièrement dans les dees de rayon R.
type Turn = { y: number; r: number; d: number };
const tracks = new Map<string, Turn[]>();
function track(most: number, radius: (k: number) => number, R: number, key: string): Turn[] {
  const hit = tracks.get(key);
  if (hit) return hit;
  const all: Turn[] = [];
  let y = 0,
    d = 1;
  for (let k = 1; k <= most; k++) {
    const r = radius(k);
    all.push({ y, r, d });
    y -= 2 * d * r;
    d = -d;
  }
  const centre = (t: Turn) => t.y - t.d * t.r;
  const cs = all.map(centre);
  let list = all;
  for (let n = most; n >= 1; n--) {
    const shift = n > 1 ? -((cs[n - 1] ?? 0) + (cs[n - 2] ?? 0)) / 2 : -(cs[0] ?? 0);
    list = all.slice(0, n).map((t) => ({ ...t, y: t.y + shift }));
    if (n === 1 || list.every((t) => t.r + Math.abs(centre(t)) <= R)) break;
  }
  if (tracks.size > 30) tracks.clear();
  tracks.set(key, list);
  return list;
}
export function cyclotron(t: number, { B = 1, U = 50, R = 20 }: Params) {
  const w = PROTON * B * 1e-9; // rad/ns
  const half = Math.PI / w;
  const Emax = (PROTON * B * B * (R / 100) ** 2) / 2 / 1e6; // MeV
  const speed = (k: number) => Math.sqrt(2 * k * PROTON * U * 1e3); // m/s
  const most = Math.max(1, Math.floor((Emax * 1000) / U + 1e-9));
  const turns = track(most, (k) => (100 * speed(k)) / (PROTON * B), R, [B, U, R].join());
  const n = turns.length;
  const exit = (n - 0.5) * half;
  const gap = 0.06 * R;
  const k = Math.max(0, Math.min(n - 1, Math.floor(Math.min(t, exit) / half)));
  const { y, r, d } = turns[k] ?? { y: 0, r: 0, d: 1 };
  const v = speed(k + 1);
  const c: Pt = [(d * gap) / 2, y - d * r];
  const phi = (Math.min(t, exit) - k * half) * w;
  let pos: Pt = add(c, [d * r * Math.sin(phi), d * r * Math.cos(phi)]);
  let u: Pt = [d * Math.cos(phi), -d * Math.sin(phi)];
  // Après le déflecteur, mouvement rectiligne uniforme tangent à la trajectoire.
  if (t > exit) {
    pos = add(pos, mul(u, ((v * (t - exit)) / 1e9) * 100));
    u = [0, -d];
  }
  return {
    n,
    k: k + 1,
    half,
    exit,
    gap,
    Emax,
    E: ((k + 1) * U) / 1000,
    v,
    r,
    pos,
    u,
    center: c,
    out: t > exit,
    f: (w / (2 * Math.PI)) * 1000, // MHz
    d,
    turns
  };
}
const cyclotronModel: AnimModel = {
  id: 'cyclotron',
  title: 'Cyclotron : accélération d’un proton',
  timeUnit: 'ns',
  params: [
    param('B', 'B', 'T', 0.5, 1.5, 0.05, 1),
    param('U', 'U', 'kV', 20, 100, 5, 50),
    param('R', 'R', 'cm', 10, 30, 1, 20)
  ],
  tmax: (p) => {
    const s = cyclotron(0, p);
    return s.exit + s.half / 3;
  },
  checkpoint: (p) => ({ t: cyclotron(0, p).exit, label: 'Extraction' }),
  forceReadoutStart: 7,
  curve: {
    label: 'E_c',
    unit: 'MeV',
    y: (t, p) => cyclotron(t, p).E,
    range: (p) => [0, 1.1 * cyclotron(0, p).Emax],
    marks: (p) => [{ y: cyclotron(0, p).Emax, label: 'E_{max}' }]
  },
  energies: [
    {
      label: 'r',
      unit: 'cm',
      y: (t, p) => cyclotron(t, p).r,
      range: (p) => [0, 1.1 * (p.R ?? 20)],
      marks: (p) => [{ y: p.R ?? 20, label: 'R' }]
    }
  ],
  scene(t, p) {
    const s = cyclotron(t, p);
    const R = p.R ?? 20;
    const g = s.gap / 2;
    const out: SceneItem[] = [];
    for (const side of [-1, 1]) {
      const pts: Pt[] = [];
      for (let j = 0; j <= 40; j++) {
        const a = -Math.PI / 2 + (Math.PI * j) / 40;
        pts.push([side * (g + R * Math.cos(a)), R * Math.sin(a)]);
      }
      out.push({ t: 'path', pts, closed: true, style: 'line', tint: true, color: 1 });
      out.push(label([side * (g + 0.55 * R), 0.75 * R], side > 0 ? 'D_1' : 'D_2'));
    }
    for (const [x, y] of [
      [0.5, 0.4],
      [-0.5, 0.4],
      [0.5, -0.4],
      [-0.5, -0.4]
    ] as const)
      out.push(...fieldMark([x * R, y * R], 0.035 * R, true));
    // Trajectoire parcourue : demi-cercles de rayons croissants raccordés dans l’intervalle.
    const path: Pt[] = [];
    s.turns.slice(0, s.k).forEach(({ y, r, d }, j) => {
      const end = j < s.k - 1 ? Math.PI : (Math.min(t, s.exit) - j * s.half) * (Math.PI / s.half);
      for (let i = 0; i <= 16; i++) {
        const a = (end * i) / 16;
        path.push([(d * s.gap) / 2 + d * r * Math.sin(a), y - d * r + d * r * Math.cos(a)]);
      }
    });
    path.push(s.pos);
    out.push(line(path, 3, 'thin'), { t: 'circle', c: s.pos, r: 0.02 * R, style: 'fill', color: 3 });
    const k = (0.35 * R) / Math.sqrt(2 * s.n * PROTON * (p.U ?? 50) * 1e3);
    out.push(vec(s.pos, mul(s.u, k * s.v), '\\vec v', 2, false));
    if (!s.out)
      out.push(vec(s.pos, mul(unit([s.center[0] - s.pos[0], s.center[1] - s.pos[1]]), k * s.v), '\\vec F', 3));
    // Champ accélérateur dans l’intervalle, orienté dans le sens du prochain passage.
    const next = s.out ? 0 : -s.d;
    if (next) out.push(vec([-1.2 * next * g, -0.88 * R], [2.4 * next * g, 0], '\\vec E', 1, false));
    out.push(label([0, -1.05 * R], 'U'));
    return out;
  },
  readout(t, p) {
    const s = cyclotron(t, p);
    return [
      ['t', t, 'ns'],
      ['n', s.k, ''],
      ['E_c', s.E, 'MeV'],
      ['E_{max}', s.Emax, 'MeV'],
      ['v', s.v / 1e6, 'Mm/s'],
      ['r', s.r, 'cm'],
      ['f', s.f, 'MHz'],
      ['F', 1.602177e-19 * s.v * (p.B ?? 1) * 1e12, 'pN']
    ];
  }
};

/* ---------- Champ d’un solénoïde ---------- */

// Intégrales elliptiques complètes K(m) et E(m) par la moyenne arithmético-géométrique.
function elliptic(m: number): [number, number] {
  let a = 1,
    b = Math.sqrt(1 - m),
    c = Math.sqrt(m),
    sum = m / 2,
    pow = 0.5;
  for (let i = 0; i < 30 && Math.abs(c) > 1e-15; i++) {
    const an = (a + b) / 2;
    c = (a - b) / 2;
    b = Math.sqrt(a * b);
    a = an;
    pow *= 2;
    sum += pow * c * c;
  }
  const K = Math.PI / (2 * a);
  return [K, K * (1 - sum)];
}
// Champ d’une spire de rayon a, d’axe Oz, parcourue par I (unités SI) au point (r, z).
export function loopField(a: number, I: number, r: number, z: number): [number, number] {
  const alpha2 = (a - r) ** 2 + z * z,
    beta2 = (a + r) ** 2 + z * z;
  const beta = Math.sqrt(beta2);
  const [K, E] = elliptic(Math.min(1 - 1e-15, (4 * a * r) / beta2));
  const C = (MU0 * I) / Math.PI;
  const Bz = (C / (2 * alpha2 * beta)) * ((a * a - r * r - z * z) * E + alpha2 * K);
  const Br = r < 1e-12 ? 0 : ((C * z) / (2 * alpha2 * beta * r)) * ((a * a + r * r + z * z) * E - alpha2 * K);
  return [Br, Bz];
}
// Solénoïde de N spires régulièrement réparties (modélisé par au plus 60 spires portant N I au total).
export function coilField(r: number, z: number, { I = 2, N = 500, L = 20, R = 3 }: Params): [number, number] {
  const M = Math.min(60, N);
  let Br = 0,
    Bz = 0;
  for (let i = 0; i < M; i++) {
    const zi = (L / 100) * ((i + 0.5) / M - 0.5);
    const [br, bz] = loopField(R / 100, (N * I) / M, r / 100, z / 100 - zi);
    Br += br;
    Bz += bz;
  }
  return [Br * 1000, Bz * 1000]; // mT
}
// Valeur exacte sur l’axe d’un enroulement continu de longueur L.
export function axisField(x: number, { I = 2, N = 500, L = 20, R = 3 }: Params) {
  const a = x + L / 2,
    b = x - L / 2;
  return ((MU0 * N * I) / (2 * (L / 100))) * (a / Math.hypot(a, R) - b / Math.hypot(b, R)) * 1000;
}
const longField = ({ I = 2, N = 500, L = 20 }: Params) => ((MU0 * N * I) / (L / 100)) * 1000;
const lineCache = new Map<string, Pt[][]>();
// Lignes de champ dans un plan contenant l’axe : intégration de dX/ds = B/|B| (RK2) depuis le plan médian.
function fieldLines(p: Params): Pt[][] {
  const key = ['I', 'N', 'L', 'R'].map((k) => p[k]).join();
  const hit = lineCache.get(key);
  if (hit) return hit;
  const { I = 2, L = 20, R = 3 } = p;
  const lines: Pt[][] = [];
  if (I) {
    const zmax = 30,
      rmax = Math.max(4 * R, 0.6 * L);
    const ds = 0.04 * Math.min(R, L / 2) + 0.02;
    const sign = Math.sign(I);
    const step = ([z, r]: Pt): Pt => {
      const [br, bz] = coilField(r, z, p);
      const n = Math.hypot(br, bz) || 1;
      return [(sign * bz) / n, (sign * br) / n];
    };
    for (const f of [0.2, 0.4, 0.6, 0.8]) {
      let P: Pt = [0, R * Math.sqrt(f)];
      const half: Pt[] = [P];
      for (let i = 0; i < 4000; i++) {
        const k1 = step(P);
        const mid: Pt = [P[0] + (k1[0] * ds) / 2, P[1] + (k1[1] * ds) / 2];
        const k2 = step(mid);
        const Q: Pt = [P[0] + k2[0] * ds, P[1] + k2[1] * ds];
        if (Q[0] <= 0) {
          // Retour dans le plan médian : la ligne se referme par symétrie.
          const u = P[0] / (P[0] - Q[0]);
          half.push([0, P[1] + u * (Q[1] - P[1])]);
          break;
        }
        half.push(Q);
        P = Q;
        if (Q[0] > zmax || Q[1] > rmax || Q[1] < 0) break;
      }
      for (const sz of [1, -1])
        for (const sr of [1, -1]) {
          const pts = half.map(([z, r]): Pt => [sz * z, sr * r]);
          lines.push(sz > 0 ? pts : pts.reverse());
        }
    }
  }
  if (lineCache.size > 30) lineCache.clear();
  lineCache.set(key, lines);
  return lines;
}
const solenoid: AnimModel = {
  id: 'solenoide',
  title: 'Champ magnétique d’un solénoïde',
  params: [
    param('I', 'I', 'A', -5, 5, 0.5, 2),
    param('N', 'N', 'spires', 50, 1000, 50, 500),
    param('L', 'L', 'cm', 10, 40, 1, 20),
    param('R', 'R', 'cm', 1, 6, 0.5, 3)
  ],
  axis: { symbol: 'x', label: 'Position de la sonde sur l’axe', unit: 'cm', min: -30 },
  tmax: () => 30,
  checkpoint: (p) => ({ t: (p.L ?? 20) / 2, label: 'Extrémité' }),
  presets: [{ t: 0, label: 'Centre' }],
  curve: {
    label: 'B_x',
    unit: 'mT',
    y: axisField,
    range: (p) => {
      const b = longField(p);
      const v = Math.max(0.5, Math.abs(b) * 1.12);
      return b < 0 ? [-v, 0.06 * v] : [-0.06 * v, v];
    },
    marks: (p) => [
      { y: longField(p), label: 'B_\\infty' },
      { x: -(p.L ?? 20) / 2, label: '-L/2' },
      { x: (p.L ?? 20) / 2, label: 'L/2' }
    ]
  },
  scene(t, p) {
    const { I = 2, L = 20, R = 3 } = p;
    const out: SceneItem[] = [];
    for (const pts of fieldLines(p)) out.push(line(pts, 1, 'thin'));
    // Sens des lignes : flèches au point le plus éloigné du plan médian, à l’intérieur.
    if (I)
      out.push(
        vec([-L / 4, 0], [Math.sign(I) * Math.min(4, L / 4), 0], '', 1, false),
        line(
          [
            [-30, 0],
            [30, 0]
          ],
          1,
          'dash'
        )
      );
    const turns = Math.max(8, Math.round(L / 1.2));
    for (let i = 0; i < turns; i++) {
      const x = -L / 2 + (L * (i + 0.5)) / turns;
      const w = Math.min(0.3 * R, (0.4 * L) / turns);
      out.push(...fieldMark([x, R], w, I >= 0), ...fieldMark([x, -R], w, I < 0));
    }
    if (I) {
      out.push(label([(Math.sign(I) * (L / 2 + 1.5 * R)) / 1, R + 1.2], 'N'));
      out.push(label([(-Math.sign(I) * (L / 2 + 1.5 * R)) / 1, R + 1.2], 'S'));
    }
    const B = axisField(t, p);
    const b0 = Math.abs(longField(p)) || 1;
    out.push(
      { t: 'circle', c: [t, 0], r: 0.4, style: 'fill', color: 3 },
      vec([t, 0], [(B / b0) * Math.max(3, R), 0], '\\vec B', 3, false)
    );
    return out;
  },
  readout(t, p) {
    return [
      ['x', t, 'cm'],
      ['B', axisField(t, p), 'mT'],
      ['B_\\infty', longField(p), 'mT'],
      ['n', (p.N ?? 500) / ((p.L ?? 20) / 100), 'spires/m']
    ];
  }
};

/* ---------- Induction : aimant traversant une bobine (loi de Lenz) ---------- */

// Aimant assimilé à un dipôle de moment m, sur l’axe d’une bobine plate de N spires de rayon a,
// à vitesse constante. Flux d’un dipôle à travers une spire : Φ = μ0 m a² / (2 (a² + z²)^{3/2}).
// Inductance propre de la bobine négligée : i = e / R. Unités du calcul : SI.
// L’aimant part de 6 a avant la bobine (flux résiduel inférieur à 0,5 % du maximum).
const travel = (p: Params) => 0.06 * (p.a ?? 2);
export function lenz(t: number, { v = 1, m = 2, N = 400, a = 2, R = 20, pole = 1 }: Params) {
  const A = a / 100;
  const z = -0.06 * a + v * t;
  const flux = (N * pole * MU0 * m * A * A) / (2 * (A * A + z * z) ** 1.5);
  const e = (1.5 * N * pole * MU0 * m * A * A * v * z) / (A * A + z * z) ** 2.5;
  const i = e / R;
  return { z, flux, e, i, F: v ? -(e * e) / (R * v) : 0 };
}
const peak = (p: Params) => Math.abs(lenz((travel(p) - (p.a ?? 2) / 200) / (p.v ?? 1), p).e);
const lenzModel: AnimModel = {
  id: 'lenz',
  title: 'Aimant traversant une bobine : loi de Lenz',
  params: [
    param('v', 'v', 'm/s', 0.2, 3, 0.1, 1),
    { ...param('pole', '\\text{pôle avant}', 'N = 1, S = −1', -1, 1, 2, 1), integer: true },
    param('m', '\\mathcal M', 'A·m²', 0.5, 5, 0.5, 2),
    param('N', 'N', 'spires', 50, 1000, 50, 400),
    param('a', 'a', 'cm', 1, 5, 0.5, 2),
    param('R', 'R', 'Ω', 1, 100, 1, 20)
  ],
  validate: (p) => {
    if (Math.abs(p.pole ?? 1) !== 1) throw Error('pole vaut 1 (pôle nord en avant) ou −1 (pôle sud en avant).');
  },
  tmax: (p) => (2 * travel(p)) / (p.v ?? 1),
  checkpoint: (p) => ({ t: travel(p) / (p.v ?? 1), label: 'Aimant au centre' }),
  forceReadoutStart: 5,
  forceCurve: true,
  curve: {
    label: 'e',
    unit: 'mV',
    y: (t, p) => lenz(t, p).e * 1000,
    range: (p) => {
      const v = Math.max(1, peak(p) * 1150);
      return [-v, v];
    },
    marks: (p) => [{ x: travel(p) / (p.v ?? 1), label: '\\text{centre}' }]
  },
  energies: [
    {
      label: 'N\\Phi',
      unit: 'mWb',
      y: (t, p) => lenz(t, p).flux * 1000,
      range: (p) => {
        const f = Math.abs(lenz(travel(p) / (p.v ?? 1), p).flux) * 1150;
        return [-f, f];
      },
      marks: noMarks
    },
    {
      label: 'i',
      unit: 'mA',
      y: (t, p) => lenz(t, p).i * 1000,
      range: (p) => {
        const v = Math.max(0.1, (peak(p) / (p.R ?? 20)) * 1150);
        return [-v, v];
      },
      marks: noMarks
    }
  ] satisfies CurveSpec[],
  scene(t, p) {
    const { a = 2, pole = 1 } = p;
    const s = lenz(t, p);
    const x = s.z * 100; // cm
    const out: SceneItem[] = [];
    // Bobine vue de côté : spires en ellipses, la moitié arrière en pointillés.
    for (let j = 0; j < 5; j++) {
      const cx = (j - 2) * 0.12 * a;
      const front: Pt[] = [],
        back: Pt[] = [];
      for (let k = 0; k <= 24; k++) {
        const u = -Math.PI / 2 + (Math.PI * k) / 24;
        front.push([cx + 0.25 * a * Math.cos(u), a * Math.sin(u)]);
        back.push([cx - 0.25 * a * Math.cos(u), a * Math.sin(u)]);
      }
      out.push(line(front, 1), line(back, 1, 'dash'));
    }
    // Courant induit sur le devant de la bobine : vers le bas si i > 0 (sens positif autour de +x).
    const peakI = peak(p) / (p.R ?? 20) || 1;
    if (Math.abs(s.i) > 0.02 * peakI) out.push(vec([0.5 * a, 0], [0, -Math.sign(s.i) * 0.9 * a], 'i', 3, false));
    // Face de la bobine tournée vers l’aimant : nord si le moment induit pointe vers l’aimant.
    if (Math.abs(s.i) > 0.02 * peakI) {
      const side = Math.sign(s.z) || 1;
      out.push(label([side * 0.9 * a, 1.35 * a], Math.sign(s.i) === side ? 'N' : 'S'));
    }
    // Galvanomètre : aiguille proportionnelle à i.
    const g: Pt = [0, -2.4 * a];
    const angle = Math.max(-1, Math.min(1, s.i / peakI)) * 60 * rad;
    out.push(
      { t: 'circle', c: g, r: 0.6 * a, style: 'line', color: 1 },
      line([g, add(g, [0.5 * a * Math.sin(angle), 0.5 * a * Math.cos(angle)])], 3),
      line([
        [0, -a],
        [0, -1.8 * a]
      ])
    );
    // Aimant : pôle avant dans le sens du mouvement (+x).
    const len = 1.6 * a,
      h = 0.5 * a;
    const front = pole > 0 ? 'N' : 'S',
      back = pole > 0 ? 'S' : 'N';
    for (const [x0, x1, txt] of [
      [x - len / 2, x, back],
      [x, x + len / 2, front]
    ] as const) {
      out.push({
        t: 'path',
        pts: [
          [x0, -h / 2],
          [x1, -h / 2],
          [x1, h / 2],
          [x0, h / 2]
        ],
        closed: true,
        tint: txt === 'N',
        style: 'line',
        color: 2
      });
      out.push(label([(x0 + x1) / 2, 0], txt));
    }
    out.push(vec([x, h], [0.8 * a, 0], '\\vec v', 2, false));
    const Fmax = peak(p) ** 2 / ((p.R ?? 20) * (p.v ?? 1)) || 1;
    if (Math.abs(s.F) > 0.02 * Fmax) out.push(vec([x, -h], [(s.F / Fmax) * 0.8 * a, 0], '\\vec F', 3));
    out.push(
      line(
        [
          [-travel(p) * 100 - len, 0],
          [travel(p) * 100 + len, 0]
        ],
        1,
        'dash'
      )
    );
    return out;
  },
  readout(t, p) {
    const s = lenz(t, p);
    return [
      ['t', t, 's'],
      ['x', s.z * 100, 'cm'],
      ['N\\Phi', s.flux * 1000, 'mWb'],
      ['e', s.e * 1000, 'mV'],
      ['i', s.i * 1000, 'mA'],
      ['F', s.F * 1000, 'mN']
    ];
  }
};

export const magnetism = {
  lorentz,
  rayons: rays,
  cyclotron: cyclotronModel,
  solenoide: solenoid,
  lenz: lenzModel
};
