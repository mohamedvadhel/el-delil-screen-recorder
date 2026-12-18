import { param } from './param';
import type { AnimModel, Params } from './anim';
import { add, mul, type Ink, type Pt, type SceneItem } from './scene';

/* Optique géométrique et mouvement d’un satellite. Rayons lumineux rectilignes dans chaque milieu,
   lentille mince dans les conditions de Gauss, Terre à symétrie sphérique sans frottement. */

const line = (pts: Pt[], color: Ink = 1, style: 'line' | 'thin' | 'dash' = 'line'): SceneItem => ({
  t: 'path',
  pts,
  color,
  style
});
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const ray = (a: Pt, b: Pt, color: Ink, text?: string): SceneItem => ({
  t: 'vec',
  a,
  b,
  color,
  force: false,
  ...(text ? { label: text } : {})
});
const rad = Math.PI / 180;
const deg = (x: number) => x / rad;

/* ---------- Réfraction et réflexion totale ---------- */

// Lois de Snell-Descartes et coefficients de Fresnel en lumière non polarisée.
export function refract(i1: number, { n1 = 1.5, n2 = 1 }: Params) {
  const i = i1 * rad;
  const s = (n1 / n2) * Math.sin(i);
  const limit = n1 > n2 ? deg(Math.asin(n2 / n1)) : NaN;
  if (s > 1) return { total: true, i2: NaN, limit, R: 1 };
  const t = Math.asin(s);
  const ci = Math.cos(i),
    ct = Math.cos(t);
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct);
  const rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  return { total: false, i2: deg(t), limit, R: (rs * rs + rp * rp) / 2 };
}
const refraction: AnimModel = {
  id: 'refraction',
  title: 'Réfraction et réflexion totale',
  params: [param('n1', 'n_1', '', 1, 2.5, 0.01, 1.5), param('n2', 'n_2', '', 1, 2.5, 0.01, 1)],
  axis: { symbol: 'i_1', label: 'Angle d’incidence', unit: '°' },
  tmax: () => 89,
  sceneSeek: (x, y) => Math.max(0, Math.min(89, Math.round(deg(Math.atan2(-x, y))))),
  checkpoint: (p) => {
    const { limit } = refract(0, p);
    return Number.isFinite(limit) ? { t: limit, label: 'Angle limite' } : { t: 45, label: '45°' };
  },
  curve: {
    label: 'i_2',
    unit: '°',
    y: (t, p) => refract(t, p).i2,
    range: () => [0, 95],
    marks: (p) => {
      const { limit } = refract(0, p);
      return Number.isFinite(limit) ? [{ x: limit, label: 'i_{lim}' }] : [];
    }
  },
  energies: [
    {
      label: 'R',
      unit: '%',
      y: (t, p) => refract(t, p).R * 100,
      range: () => [0, 105],
      marks: () => []
    }
  ],
  scene(t, p) {
    const { n1 = 1.5, n2 = 1 } = p;
    const s = refract(t, p);
    const L = 5;
    const out: SceneItem[] = [
      // Le milieu le plus réfringent est teinté.
      {
        t: 'path',
        pts:
          n1 >= n2
            ? [
                [-6, 0],
                [6, 0],
                [6, 5.5],
                [-6, 5.5]
              ]
            : [
                [-6, 0],
                [6, 0],
                [6, -5.5],
                [-6, -5.5]
              ],
        closed: true,
        tint: true,
        style: 'thin',
        color: 1
      },
      line(
        [
          [0, -5.5],
          [0, 5.5]
        ],
        1,
        'dash'
      ),
      label([-5, 4.8], `n_1 = ${n1.toFixed(2).replace('.', ',')}`),
      label([-5, -4.8], `n_2 = ${n2.toFixed(2).replace('.', ',')}`)
    ];
    const i = t * rad;
    const start: Pt = [-L * Math.sin(i), L * Math.cos(i)];
    out.push(ray(start, [0, 0], 3, 'incident'));
    // Le rayon réfléchi existe toujours ; son trait s’affine quand peu d’énergie est réfléchie.
    out.push({
      t: 'vec',
      a: [0, 0],
      b: [L * Math.sin(i), L * Math.cos(i)],
      color: 2,
      force: false,
      label: s.total ? '\\text{réflexion totale}' : `R = ${Math.round(s.R * 100)}\\,\\%`
    });
    if (!s.total) {
      const r = s.i2 * rad;
      out.push(ray([0, 0], [L * Math.sin(r), -L * Math.cos(r)], 3, 'i_2'));
      out.push({ t: 'arc', c: [0, 0], r: 1.4, a0: -Math.PI / 2, a1: -Math.PI / 2 + r, color: 3 });
    }
    if (t > 0) out.push({ t: 'arc', c: [0, 0], r: 1.4, a0: Math.PI / 2, a1: Math.PI / 2 + i, label: 'i_1', color: 3 });
    return out;
  },
  readout(t, p) {
    const s = refract(t, p);
    const { n1 = 1.5, n2 = 1 } = p;
    return [
      ['i_1', t, '°'],
      ['i_2', s.i2, '°'],
      ['n_1 \\sin i_1', n1 * Math.sin(t * rad), ''],
      ['n_2 \\sin i_2', n2 * Math.sin(s.i2 * rad), ''],
      ['i_{lim}', s.limit, '°'],
      ['R', s.R * 100, '%']
    ];
  }
};

/* ---------- Lentille convergente ---------- */

// Relation de conjugaison 1/OA' − 1/OA = 1/f' et grandissement γ = OA'/OA (mesures algébriques).
export function image(OA: number, { f = 10, h = 3 }: Params) {
  const OA2 = (OA * f) / (f + OA);
  const gamma = OA2 / OA;
  return { OA2, gamma, h2: gamma * h, real: OA2 > 0 };
}
// Segment limité au cadre [x0, x1] × [y0, y1] (Liang-Barsky) ; null s’il est entièrement dehors.
function clip(a: Pt, b: Pt, [x0, x1, y0, y1]: [number, number, number, number]): Pt[] | null {
  let u0 = 0,
    u1 = 1;
  const d: Pt = [b[0] - a[0], b[1] - a[1]];
  for (const [pk, qk] of [
    [-d[0], a[0] - x0],
    [d[0], x1 - a[0]],
    [-d[1], a[1] - y0],
    [d[1], y1 - a[1]]
  ] as const) {
    if (pk === 0) {
      if (qk < 0) return null;
      continue;
    }
    const r = qk / pk;
    if (pk < 0) u0 = Math.max(u0, r);
    else u1 = Math.min(u1, r);
    if (u0 > u1) return null;
  }
  return [add(a, mul(d, u0)), add(a, mul(d, u1))];
}
const lens: AnimModel = {
  id: 'lentille',
  title: 'Image donnée par une lentille convergente',
  params: [param('f', "f'", 'cm', 5, 20, 0.5, 10), param('h', '\\overline{AB}', 'cm', 1, 5, 0.5, 3)],
  axis: { symbol: '\\overline{OA}', label: 'Position de l’objet', unit: 'cm', min: -50 },
  tmax: () => -1,
  checkpoint: (p) => ({ t: -2 * (p.f ?? 10), label: 'Objet à 2f' }),
  presets: [{ t: -15, label: 'Entre F et 2F' }],
  curve: {
    label: "\\overline{OA'}",
    unit: 'cm',
    y: (t, p) => {
      const { OA2 } = image(t, p);
      return Math.abs(OA2) > 90 ? NaN : OA2;
    },
    range: () => [-90, 90],
    marks: (p) => [{ x: -(p.f ?? 10), label: 'F' }]
  },
  scene(t, p) {
    const { f = 10, h = 3 } = p;
    const { OA2, h2, real } = image(t, p);
    // Construction exacte dans les conditions de Gauss, dessinée avec les hauteurs multipliées par 2
    // (dilatation verticale : alignements, intersections et grandissement sont conservés).
    const H = Math.max(6 * h, 10);
    const left = -52,
      right = 62;
    const box: [number, number, number, number] = [left, right, -H, H];
    const out: SceneItem[] = [
      line([
        [left, 0],
        [right, 0]
      ]),
      ray([0, 0], [0, 0.85 * H], 1),
      ray([0, 0], [0, -0.85 * H], 1),
      { t: 'dot', p: [-f, 0], dir: [0, -1], label: 'F', mark: true, color: 1 },
      { t: 'dot', p: [f, 0], dir: [0, -1], label: "F'", mark: true, color: 1 },
      { t: 'dot', p: [0, 0], dir: [-1, -1], label: 'O', color: 1 },
      ray([t, 0], [t, 2 * h], 2, 'B'),
      label([t, -0.1 * H], 'A'),
      label([left + 12, -0.9 * H], '\\text{hauteurs} \\times 2')
    ];
    const B: Pt = [t, 2 * h];
    const segment = (a: Pt, b: Pt, style: 'thin' | 'dash' = 'thin') => {
      const seg = clip(a, b, box);
      if (seg) out.push(line(seg, 3, style));
    };
    // Rayon 1 : parallèle à l’axe, il ressort en passant par F'.
    segment(B, [0, 2 * h]);
    segment([0, 2 * h], [right, 2 * h * (1 - right / f)]);
    // Rayon 2 : passe par le centre optique sans être dévié.
    segment(B, [right, (2 * h * right) / t]);
    // Rayon 3 : passe par F (ou semble en venir) et ressort parallèle à l’axe.
    if (Math.abs(t + f) > 1e-6) {
      const y3 = (2 * h * f) / (f + t);
      segment(B, [0, y3]);
      segment([0, y3], [right, y3]);
      if (!real) {
        // Image virtuelle : prolongements des rayons émergents vers l’arrière.
        segment([0, 2 * h], [OA2, 2 * h2], 'dash');
        segment([0, y3], [OA2, y3], 'dash');
        segment(B, [OA2, 2 * h2], 'dash');
      }
    }
    if (Number.isFinite(OA2) && OA2 > left && OA2 < right && Math.abs(2 * h2) < H)
      out.push(
        real
          ? ray([OA2, 0], [OA2, 2 * h2], 2, "B'")
          : {
              t: 'path',
              pts: [
                [OA2, 0],
                [OA2, 2 * h2]
              ],
              style: 'dash',
              color: 2
            },
        label([OA2, h2 > 0 ? -0.1 * H : 0.1 * H], "A'")
      );
    else out.push(label([40, 0.85 * H], '\\text{image hors du cadre}'));
    return out;
  },
  readout(t, p) {
    const { OA2, gamma, h2 } = image(t, p);
    return [
      ['\\overline{OA}', t, 'cm'],
      ["\\overline{OA'}", OA2, 'cm'],
      ['\\gamma', gamma, ''],
      ["\\overline{A'B'}", h2, 'cm']
    ];
  }
};

/* ---------- Satellite et lois de Kepler ---------- */

// Terre : GM = 398 600,4 km³/s², rayon 6 371 km. Orbite fixée par les altitudes du périgée et de l’apogée.
const GM = 398600.4418;
const EARTH = 6371;
export function orbit(t: number, { hp = 500, ha = 35786 }: Params) {
  const rp = EARTH + Math.min(hp, ha),
    ra = EARTH + Math.max(hp, ha);
  const a = (rp + ra) / 2,
    e = (ra - rp) / (ra + rp);
  const n = Math.sqrt(GM / a ** 3); // rad/s
  const T = (2 * Math.PI) / n / 3600; // h
  // Équation de Kepler M = E − e sin E, résolue par la méthode de Newton.
  const M = n * ((t * 3600) % (T * 3600));
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-14) break;
  }
  const b = a * Math.sqrt(1 - e * e);
  // Foyer (centre de la Terre) à l’origine, périgée sur +x.
  const pos: Pt = [a * (Math.cos(E) - e), b * Math.sin(E)];
  const r = Math.hypot(...pos);
  const k = (n * a) / (1 - e * Math.cos(E));
  const vel: Pt = [-k * Math.sin(E), k * Math.sqrt(1 - e * e) * Math.cos(E)];
  return {
    a,
    e,
    b,
    T,
    r,
    pos,
    vel,
    v: Math.hypot(...vel),
    // Aire balayée par unité de temps : C/2 avec C = r² dθ/dt = √(GM a (1 − e²)).
    areal: Math.sqrt(GM * a * (1 - e * e)) / 2,
    ratio: (T * 3600) ** 2 / a ** 3
  };
}
const kepler: AnimModel = {
  id: 'kepler',
  title: 'Satellite de la Terre et lois de Kepler',
  params: [param('hp', 'h_P', 'km', 200, 40000, 100, 500), param('ha', 'h_A', 'km', 200, 40000, 100, 35800)],
  axis: { symbol: 't', label: 'Temps', unit: 'h' },
  tmax: (p) => orbit(0, p).T,
  checkpoint: (p) => ({ t: orbit(0, p).T / 2, label: 'Apogée' }),
  curve: {
    label: 'r',
    unit: '10^3\\,km',
    y: (t, p) => orbit(t, p).r / 1000,
    range: (p) => {
      const { a, e } = orbit(0, p);
      return [0, (a * (1 + e) * 1.1) / 1000];
    },
    marks: (p) => [{ x: orbit(0, p).T / 2, label: 'T/2' }]
  },
  energies: [
    {
      label: 'v',
      unit: 'km/s',
      y: (t, p) => orbit(t, p).v,
      range: (p) => {
        const { a, e } = orbit(0, p);
        return [0, 1.1 * Math.sqrt((GM / a) * ((1 + e) / (1 - e)))];
      },
      marks: () => []
    }
  ],
  scene(t, p) {
    const s = orbit(t, p);
    const out: SceneItem[] = [];
    const ellipse: Pt[] = [];
    for (let j = 0; j <= 120; j++) {
      const E = (2 * Math.PI * j) / 120;
      ellipse.push([s.a * (Math.cos(E) - s.e), s.b * Math.sin(E)]);
    }
    out.push(
      line(ellipse, 1, 'thin'),
      { t: 'circle', c: [0, 0], r: EARTH, style: 'fill', color: 1 },
      label([0, -1.4 * EARTH], '\\text{Terre}'),
      { t: 'dot', p: [-2 * s.a * s.e, 0], dir: [0, -1], label: "F'", mark: true, color: 1 }
    );
    // Aire balayée pendant le dernier douzième de période (deuxième loi).
    const dt = s.T / 12;
    const sector: Pt[] = [[0, 0]];
    for (let j = 0; j <= 30; j++) sector.push(orbit(Math.max(0, t - dt) + (Math.min(t, dt) * j) / 30, p).pos);
    if (t > 0) out.push({ t: 'path', pts: sector, closed: true, tint: true, style: 'thin', color: 2 });
    const scale = (0.25 * s.a) / Math.sqrt((GM / s.a) * ((1 + s.e) / (1 - s.e)));
    out.push(
      line([[0, 0], s.pos], 2, 'dash'),
      { t: 'circle', c: s.pos, r: 0.04 * s.a, style: 'fill', color: 3 },
      { t: 'vec', a: s.pos, b: add(s.pos, mul(s.vel, scale)), label: '\\vec v', color: 3, force: false },
      {
        t: 'vec',
        a: s.pos,
        b: add(s.pos, mul(s.pos, (-0.25 * s.a * (s.a * (1 - s.e)) ** 2) / s.r ** 3)),
        label: '\\vec F',
        color: 2
      }
    );
    return out;
  },
  readout(t, p) {
    const s = orbit(t, p);
    return [
      ['t', t, 'h'],
      ['T', s.T, 'h'],
      ['r', s.r, 'km'],
      ['v', s.v, 'km/s'],
      ['e', s.e, ''],
      ['\\frac{T^2}{a^3}', s.ratio * 1e5, '10^{-5}\\,s^2/km^3'],
      ['\\frac{dA}{dt}', s.areal, 'km^2/s']
    ];
  }
};

export const optics = { refraction, lentille: lens, kepler };
