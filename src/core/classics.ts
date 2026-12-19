import { param } from './param';
import { rand } from './random';
import type { AnimModel, Params } from './anim';
import { add, dir, mul, sub, type Ink, type Pt, type SceneItem } from './scene';

/* Situations mathématiques classiques : Thalès, Pythagore et Al-Kashi, angle inscrit,
   cercle trigonométrique, planche de Galton et estimation de π par la méthode de Monte-Carlo.
   Toutes les grandeurs affichées sont calculées exactement à partir de la figure. */

const path = (pts: Pt[], color: Ink = 1, style: 'line' | 'thin' | 'dash' = 'line', fill = false): SceneItem => ({
  t: 'path',
  pts,
  color,
  style,
  ...(fill ? { closed: true, tint: true } : {})
});
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const point = (p: Pt, name: string, d: Pt, color: Ink = 1): SceneItem => ({ t: 'dot', p, label: name, dir: d, color });
const len = (p: Pt) => Math.hypot(p[0], p[1]);
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const fmt = (x: number, d = 1) => x.toFixed(d).replace('.', '{,}');
const turn = (d: number) => ((d % 360) + 360) % 360;
const seek = (x: number, y: number) => turn(deg(Math.atan2(y, x)));
/** Angle géométrique (0 à 180°) entre deux vecteurs. */
const angle = (u: Pt, v: Pt) => Math.abs(deg(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])));
/** Arc dans le sens direct du plus petit angle entre les directions u et v, vu depuis c. */
function sector(c: Pt, u: Pt, v: Pt, r: number, text: string, color: Ink = 3): SceneItem {
  let a0 = Math.atan2(u[1], u[0]),
    a1 = Math.atan2(v[1], v[0]);
  const sweep = (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (sweep > Math.PI) [a0, a1] = [a1, a0];
  if (a1 < a0) a1 += 2 * Math.PI;
  return { t: 'arc', c, r, a0, a1, label: text, color };
}
/** Petit carré qui marque un angle droit en p, côtés selon u et v. */
const square = (p: Pt, u: Pt, v: Pt, s = 0.35): SceneItem =>
  path([add(p, mul(u, s)), add(add(p, mul(u, s)), mul(v, s)), add(p, mul(v, s))], 1, 'thin');
const norm = (p: Pt): Pt => mul(p, 1 / (len(p) || 1));

/* ---------- Théorème de Thalès ---------- */

// A au sommet, M = A + k·AB et N = A + k·AC : (MN) est parallèle à (BC) et AM/AB = AN/AC = MN/BC = |k|.
// k < 0 donne la configuration « papillon », k > 1 place M et N au-delà de B et C.
export function thales(k: number, { b = 5, c = 6, A = 60 }: Params) {
  const O: Pt = [0, 0];
  const B = mul(dir(-90 - A / 2), c),
    C = mul(dir(-90 + A / 2), b);
  const M = mul(B, k),
    N = mul(C, k);
  return { A: O, B, C, M, N, BC: len(sub(C, B)), MN: len(sub(N, M)) };
}
const thalesModel: AnimModel = {
  id: 'thales',
  title: 'Théorème de Thalès',
  params: [
    param('c', 'AB', '', 2, 8, 0.5, 6),
    param('b', 'AC', '', 2, 8, 0.5, 5),
    param('A', '\\widehat{A}', '°', 20, 140, 1, 60)
  ],
  axis: { symbol: 'k', unit: '', label: 'Rapport \\overline{AM}/\\overline{AB}', min: -1 },
  tmax: () => 1.5,
  checkpoint: () => ({ t: 0.5, label: 'Droite des milieux' }),
  presets: [
    { label: 'Papillon', t: -0.6 },
    { label: 'M = B', t: 1 }
  ],
  scene(k, p) {
    const { A, B, C, M, N } = thales(k, p);
    const side: Pt = [0.3, 0];
    return [
      path([mul(B, -1.1), mul(B, 1.6)], 1, 'dash'),
      path([mul(C, -1.1), mul(C, 1.6)], 1, 'dash'),
      path([A, B, C], 1, 'line', true),
      path([B, C], 2),
      path([M, N], 3),
      point(A, 'A', [0, 1]),
      point(B, 'B', mul(side, -1)),
      point(C, 'C', side),
      point(M, 'M', [-1, 0.4], 3),
      point(N, 'N', [1, 0.4], 3),
      label(add(mul(add(B, C), 0.5), [0, -0.7]), '(MN)\\parallel(BC)')
    ];
  },
  curve: {
    label: 'MN',
    unit: '',
    y: (k, p) => thales(k, p).MN,
    range: (p) => [0, 1.6 * thales(1, p).BC],
    marks: (p) => [
      { y: thales(1, p).BC, label: 'BC' },
      { x: 1, label: 'M=B' }
    ]
  },
  energies: [
    {
      label: 'AM/AB',
      unit: '',
      y: (k) => Math.abs(k),
      range: () => [0, 1.6],
      marks: () => [{ y: 1, label: '1' }]
    }
  ],
  readout(k, p) {
    const { A, M, N, BC, MN } = thales(k, p);
    return [
      ['k', k, ''],
      ['AM', len(sub(M, A)), ''],
      ['AN', len(sub(N, A)), ''],
      ['MN', MN, ''],
      ['AM/AB', len(sub(M, A)) / (p.c ?? 6), ''],
      ['AN/AC', len(sub(N, A)) / (p.b ?? 5), ''],
      ['MN/BC', MN / BC, '']
    ];
  }
};

/* ---------- Pythagore : preuve par déplacement des quatre triangles ---------- */

// Carré de côté a + b. Les quatre triangles rectangles (côtés a, b, c) laissent d’abord libre un
// carré de côté c, puis, après trois translations, deux carrés de côtés a et b. L’ordre D, A, C évite
// tout chevauchement pendant les déplacements : l’aire libre reste (a + b)² − 2ab à chaque instant.
const ease = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
export function puzzle(t: number, { a = 3, b = 4 }: Params) {
  const s = a + b;
  const move = (pts: Pt[], d: Pt, u: number) => pts.map((q) => add(q, mul(d, ease(u))));
  return {
    s,
    tri: [
      move(
        [
          [0, 0],
          [a, 0],
          [0, b]
        ],
        [0, a],
        t - 1
      ),
      [
        [s, 0],
        [a, 0],
        [s, a]
      ] as Pt[],
      move(
        [
          [s, s],
          [b, s],
          [s, a]
        ],
        [-b, 0],
        t - 2
      ),
      move(
        [
          [0, s],
          [b, s],
          [0, b]
        ],
        [a, -b],
        t
      )
    ]
  };
}
const pythagore: AnimModel = {
  id: 'pythagore',
  title: 'Théorème de Pythagore · preuve par déplacement',
  params: [param('a', 'a', '', 1, 6, 0.5, 3), param('b', 'b', '', 1, 6, 0.5, 4)],
  axis: { symbol: 'n', unit: '', label: 'Étape' },
  tmax: () => 3,
  checkpoint: () => ({ t: 3, label: 'Carrés a² et b²' }),
  scene(t, p) {
    const { a = 3, b = 4 } = p;
    const { s, tri } = puzzle(t, p);
    const sq = (x: number, y: number, w: number): Pt[] => [
      [x, y],
      [x + w, y],
      [x + w, y + w],
      [x, y + w],
      [x, y]
    ];
    const out: SceneItem[] = [path(sq(0, 0, s), 1)];
    tri.forEach((q) => out.push(path([...q, q[0] ?? [0, 0]], 2, 'thin', true)));
    if (t < 0.02) {
      out.push(
        path(
          [
            [a, 0],
            [s, a],
            [b, s],
            [0, b],
            [a, 0]
          ],
          3
        ),
        label([s / 2, s / 2], 'c^2')
      );
    }
    if (t > 2.98)
      out.push(
        path(sq(0, 0, a), 3),
        path(sq(a, a, b), 3),
        label([a / 2, a / 2], 'a^2'),
        label([a + b / 2, a + b / 2], 'b^2')
      );
    out.push(
      label([a / 2, -0.5], 'a'),
      label([a + b / 2, -0.5], 'b'),
      label([s + 0.5, a / 2], 'a'),
      label([s + 0.5, a + b / 2], 'b')
    );
    return out;
  },
  curve: {
    label: '\\text{Aire libre}',
    unit: '',
    y: (_, { a = 3, b = 4 }) => (a + b) ** 2 - 2 * a * b,
    range: ({ a = 3, b = 4 }) => [0, (a + b) ** 2],
    marks: ({ a = 3, b = 4 }) => [{ y: a * a + b * b, label: 'a^2+b^2' }]
  },
  readout(_, { a = 3, b = 4 }) {
    return [
      ['a', a, ''],
      ['b', b, ''],
      ['c', Math.hypot(a, b), ''],
      ['a^2+b^2', a * a + b * b, ''],
      ['c^2', Math.hypot(a, b) ** 2, '']
    ];
  }
};

/* ---------- Al-Kashi : de Pythagore au triangle quelconque ---------- */

// C à l’origine, A sur l’axe, angle γ en C. Carrés construits vers l’extérieur sur les trois côtés.
// c² = a² + b² − 2ab cos γ : l’écart à Pythagore s’annule exactement pour γ = 90°.
export function kashi(g: number, { a = 4, b = 3 }: Params) {
  const C: Pt = [0, 0],
    A: Pt = [b, 0],
    B = mul(dir(g), a);
  return { A, B, C, c2: len(sub(B, A)) ** 2, gap: -2 * a * b * Math.cos(rad(g)) };
}
function outward(P: Pt, Q: Pt, other: Pt): Pt[] {
  const d = sub(Q, P);
  let n: Pt = [-d[1], d[0]];
  if ((other[0] - P[0]) * n[0] + (other[1] - P[1]) * n[1] > 0) n = mul(n, -1);
  return [P, Q, add(Q, n), add(P, n), P];
}
const alkashi: AnimModel = {
  id: 'alkashi',
  title: 'Al-Kashi · triangle quelconque',
  params: [param('a', 'a = CB', '', 2, 6, 0.5, 4), param('b', 'b = CA', '', 2, 6, 0.5, 3)],
  axis: { symbol: '\\gamma', unit: '°', label: 'Angle en C', min: 20 },
  tmax: () => 160,
  checkpoint: () => ({ t: 90, label: 'Triangle rectangle' }),
  scene(g, p) {
    const { A, B, C, c2 } = kashi(g, p);
    const { a = 4, b = 3 } = p;
    const right = Math.abs(g - 90) < 0.5;
    const centre = (sq: Pt[]) => mul(add(sq[0] ?? C, sq[2] ?? C), 0.5);
    const sa = outward(C, B, A),
      sb = outward(C, A, B),
      sc = outward(A, B, C);
    return [
      path(sa, 2, 'thin', true),
      path(sb, 2, 'thin', true),
      path(sc, 3, 'thin', true),
      path([A, B, C, A], 1),
      right ? square(C, [1, 0], dir(g)) : sector(C, [1, 0], dir(g), 0.8, '\\gamma'),
      label(centre(sa), 'a^2=' + fmt(a * a)),
      label(centre(sb), 'b^2=' + fmt(b * b)),
      label(centre(sc), 'c^2=' + fmt(c2)),
      point(A, 'A', [0.6, -1]),
      point(B, 'B', [0, 1]),
      point(C, 'C', [-1, -1])
    ];
  },
  curve: {
    label: 'c^2-(a^2+b^2)',
    unit: '',
    y: (g, p) => kashi(g, p).gap,
    range: ({ a = 4, b = 3 }) => [-2 * a * b, 2 * a * b],
    marks: () => [{ x: 90, label: '90°' }]
  },
  energies: [
    {
      label: 'c^2',
      unit: '',
      y: (g, p) => kashi(g, p).c2,
      range: ({ a = 4, b = 3 }) => [0, (a + b) ** 2],
      marks: ({ a = 4, b = 3 }) => [{ y: a * a + b * b, label: 'a^2+b^2' }]
    }
  ],
  readout(g, p) {
    const { a = 4, b = 3 } = p;
    const { c2, gap } = kashi(g, p);
    return [
      ['\\gamma', g, '°'],
      ['a^2+b^2', a * a + b * b, ''],
      ['c^2', c2, ''],
      ['-2ab\\cos\\gamma', gap, '']
    ];
  }
};

/* ---------- Angle inscrit et angle au centre ---------- */

const R = 4;
// Corde [AB] vue du centre sous l’angle w (arc inférieur). M parcourt le cercle.
export function inscribed(phi: number, { w = 100 }: Params) {
  const A = mul(dir(-90 - w / 2), R),
    B = mul(dir(-90 + w / 2), R),
    M = mul(dir(phi), R);
  const near = (q: Pt) => len(sub(M, q)) < R * rad(0.5);
  return { A, B, M, AMB: near(A) || near(B) ? NaN : angle(sub(A, M), sub(B, M)) };
}
const inscrit: AnimModel = {
  id: 'inscrit',
  title: 'Angle inscrit et angle au centre',
  params: [param('w', '\\widehat{AOB}', '°', 20, 340, 5, 100)],
  axis: { symbol: '\\varphi', unit: '°', label: 'Position de M' },
  tmax: () => 360,
  sceneSeek: seek,
  checkpoint: () => ({ t: 90, label: 'M en haut' }),
  scene(phi, p) {
    const { w = 100 } = p;
    const { A, B, M, AMB } = inscribed(phi, p);
    const O: Pt = [0, 0];
    const out: SceneItem[] = [
      { t: 'circle', c: O, r: R, style: 'line', color: 1 },
      path([A, O, B], 2),
      { t: 'arc', c: O, r: 0.9, a0: rad(-90 - w / 2), a1: rad(-90 + w / 2), label: fmt(w, 0) + '^\\circ', color: 2 },
      path([A, M, B], 3),
      path([A, B], 1, 'thin'),
      point(O, 'O', [-1, 0.6]),
      point(A, 'A', norm(A)),
      point(B, 'B', norm(B)),
      point(M, 'M', norm(M), 3)
    ];
    if (Number.isFinite(AMB)) out.push(sector(M, sub(A, M), sub(B, M), 0.9, fmt(AMB, 0) + '^\\circ'));
    return out;
  },
  curve: {
    label: '\\widehat{AMB}',
    unit: '°',
    y: (phi, p) => inscribed(phi, p).AMB,
    range: () => [0, 180],
    marks: ({ w = 100 }) => [
      { y: w / 2, label: '\\tfrac12\\widehat{AOB}' },
      { y: 180 - w / 2, label: '180°-\\tfrac12\\widehat{AOB}' },
      { x: turn(-90 - w / 2), label: 'A' },
      { x: turn(-90 + w / 2), label: 'B' }
    ]
  },
  readout(phi, p) {
    const { w = 100 } = p;
    return [
      ['\\widehat{AOB}', w, '°'],
      ['\\widehat{AMB}', inscribed(phi, p).AMB, '°'],
      ['\\tfrac12\\widehat{AOB}', w / 2, '°']
    ];
  }
};

/* ---------- Cercle trigonométrique ---------- */

const TAN = 1.5; // la tangente n’est dessinée que pour |tan θ| ≤ 1,5
export function trig(theta: number) {
  const c = Math.cos(rad(theta)),
    s = Math.sin(rad(theta));
  return { c, s, tan: Math.abs(c) < 1e-9 ? NaN : s / c };
}
const trigo: AnimModel = {
  id: 'trigo',
  title: 'Cercle trigonométrique',
  params: [],
  axis: { symbol: '\\theta', unit: '°', label: 'Angle' },
  tmax: () => 360,
  sceneSeek: seek,
  presets: [
    { label: 'π/6', t: 30 },
    { label: 'π/4', t: 45 },
    { label: 'π/3', t: 60 },
    { label: '2π/3', t: 120 }
  ],
  scene(theta) {
    const { c, s, tan } = trig(theta);
    const O: Pt = [0, 0],
      M: Pt = [R * c, R * s],
      H: Pt = [R * c, 0],
      K: Pt = [0, R * s];
    const out: SceneItem[] = [
      path([
        [-R - 1, 0],
        [R + 1.2, 0]
      ]),
      path([
        [0, -R - 1],
        [0, R + 1]
      ]),
      path(
        [
          [R, -TAN * R],
          [R, TAN * R]
        ],
        1,
        'thin'
      ),
      { t: 'circle', c: O, r: R, style: 'line', color: 1 },
      label([R + 0.35, -0.4], '1'),
      label([-0.35, R + 0.35], '1'),
      path([O, M], 1),
      path([M, H], 1, 'dash'),
      path([M, K], 1, 'dash'),
      path([O, H], 2),
      path([O, K], 3),
      { t: 'arc', c: O, r: 0.8, a0: 0, a1: rad(theta), label: '\\theta', color: 1 },
      label([(R * c) / 2, -0.45], '\\cos\\theta'),
      label([0.95, (R * s) / 2], '\\sin\\theta'),
      point(M, 'M', norm(M), 3)
    ];
    if (Math.abs(tan) <= TAN) {
      const T: Pt = [R, R * tan];
      out.push(path([O, T], 1, 'dash'), path([[R, 0], T], 1), label([R + 1.1, (R * tan) / 2], '\\tan\\theta'));
      // en θ = 0, T est confondu avec M : on ne répète pas le point
      if (Math.hypot(T[0] - M[0], T[1] - M[1]) > 0.2 * R) out.push(point(T, 'T', [1, 0]));
    }
    return out;
  },
  curve: { label: '\\sin\\theta', unit: '', y: (t) => trig(t).s, range: () => [-1.1, 1.1], marks: () => [] },
  energies: [
    { label: '\\cos\\theta', unit: '', y: (t) => trig(t).c, range: () => [-1.1, 1.1], marks: () => [] },
    {
      label: '\\tan\\theta',
      unit: '',
      y: (t) => {
        const v = trig(t).tan;
        return Math.abs(v) > 4 ? NaN : v;
      },
      range: () => [-4, 4],
      marks: () => [
        { x: 90, label: '90°' },
        { x: 270, label: '270°' }
      ]
    }
  ],
  readout(theta) {
    const { c, s, tan } = trig(theta);
    return [
      ['\\theta', theta, '°'],
      ['\\theta', rad(theta), 'rad'],
      ['\\cos\\theta', c, ''],
      ['\\sin\\theta', s, ''],
      ['\\tan\\theta', tan, '']
    ];
  }
};

/* ---------- Planche de Galton ---------- */

// À chaque rangée la bille part à droite avec la probabilité p : le numéro de la case d’arrivée suit
// la loi binomiale B(n, p). Tirages reproductibles, mêmes billes pour toutes les valeurs de p.
const BALLS = 300;
const H = 0.85;
const throws = (() => {
  const r = rand(7);
  return Array.from({ length: BALLS }, () => Array.from({ length: 12 }, r));
})();
export function choose(n: number, k: number) {
  let v = 1;
  for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i;
  return v;
}
export const pmf = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);
const rights = (ball: number, rows: number, p: number) => {
  const d = throws[ball] ?? [];
  let k = 0;
  for (let r = 0; r < rows; r++) if ((d[r] ?? 1) < p) k++;
  return k;
};
const memo = new Map<string, { bins: number[][]; sum: number[]; sq: number[] }>();
/** Effectifs des cases après les i premières billes, et sommes cumulées de k et k². */
function board(n: number, p: number) {
  const key = n + '|' + p;
  const hit = memo.get(key);
  if (hit) return hit;
  const bins = [new Array<number>(n + 1).fill(0)],
    sum = [0],
    sq = [0];
  for (let i = 0; i < BALLS; i++) {
    const k = rights(i, n, p);
    const next = [...(bins[i] ?? [])];
    next[k] = (next[k] ?? 0) + 1;
    bins.push(next);
    sum.push((sum[i] ?? 0) + k);
    sq.push((sq[i] ?? 0) + k * k);
  }
  const out = { bins, sum, sq };
  if (memo.size > 30) memo.clear();
  memo.set(key, out);
  return out;
}
export function galton(t: number, { n = 10, p = 0.5 }: Params) {
  const done = Math.max(0, Math.min(BALLS, Math.floor(t)));
  const { bins, sum, sq } = board(n, p);
  const mean = done ? (sum[done] ?? 0) / done : NaN;
  const sd = done ? Math.sqrt(Math.max(0, (sq[done] ?? 0) / done - mean * mean)) : NaN;
  return { done, counts: bins[done] ?? [], mean, sd };
}
const galtonModel: AnimModel = {
  id: 'galton',
  title: 'Planche de Galton',
  params: [{ ...param('n', 'n', '', 2, 12, 1, 10), integer: true }, param('p', 'p', '', 0.05, 0.95, 0.05, 0.5)],
  axis: { symbol: 'N', unit: '', label: 'Billes lâchées' },
  tmax: () => BALLS,
  checkpoint: () => ({ t: 100, label: 'Cent billes' }),
  scene(t, prm) {
    const { n = 10, p = 0.5 } = prm;
    const { done, counts } = galton(t, prm);
    const base = -n * H - 0.4;
    const top = Math.max(...Array.from({ length: n + 1 }, (_, k) => pmf(n, k, p)));
    const unit = 5 / (BALLS * top);
    const out: SceneItem[] = [
      path([
        [-n / 2 - 0.5, base],
        [-n / 2 - 0.5, base - 6.6],
        [n / 2 + 0.5, base - 6.6]
      ])
    ];
    for (let r = 0; r < n; r++)
      for (let j = 0; j <= r; j++) out.push({ t: 'circle', c: [j - r / 2, -r * H], r: 0.09, style: 'fill', color: 1 });
    for (let k = 0; k <= n; k++) {
      const x = k - n / 2,
        h = (counts[k] ?? 0) * unit,
        e = done * pmf(n, k, p) * unit;
      out.push(
        path(
          [
            [x + 0.5, base],
            [x + 0.5, base - 6.6]
          ],
          1,
          'thin'
        ),
        path(
          [
            [x - 0.4, base - 6.6],
            [x - 0.4, base - 6.6 + h],
            [x + 0.4, base - 6.6 + h],
            [x + 0.4, base - 6.6]
          ],
          2,
          'thin',
          true
        ),
        path(
          [
            [x - 0.45, base - 6.6 + e],
            [x + 0.45, base - 6.6 + e]
          ],
          3
        )
      );
    }
    const mu = n * p,
      sigma = Math.sqrt(n * p * (1 - p));
    if (done)
      out.push(
        path(
          Array.from({ length: 81 }, (_, i): Pt => {
            const x = -0.5 + ((n + 1) * i) / 80;
            const g = Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));
            return [x - n / 2, base - 6.6 + done * g * unit];
          }),
          3,
          'dash'
        )
      );
    if (done < BALLS) {
      // Bille en cours : elle touche un clou par rangée puis tombe dans sa case.
      const d = throws[done] ?? [];
      const way: Pt[] = [[0, H]];
      let k = 0;
      for (let r = 0; r < n; r++) {
        way.push([k - r / 2, -r * H + 0.18]);
        if ((d[r] ?? 1) < p) k++;
      }
      way.push([k - n / 2, base - 6.6 + (counts[k] ?? 0) * unit + 0.2]);
      const u = (t - done) * (way.length - 1);
      const i = Math.min(way.length - 2, Math.floor(u));
      const a = way[i] ?? [0, 0],
        b = way[i + 1] ?? a;
      const ball = add(a, mul(sub(b, a), u - i));
      out.push(path([...way.slice(0, i + 1), ball], 3, 'thin'), {
        t: 'circle',
        c: ball,
        r: 0.18,
        style: 'fill',
        color: 3
      });
    }
    return out;
  },
  curve: {
    label: '\\bar{k}',
    unit: '',
    y: (t, p) => galton(t, p).mean,
    range: ({ n = 10 }) => [0, n],
    marks: ({ n = 10, p = 0.5 }) => [{ y: n * p, label: 'np' }]
  },
  energies: [
    {
      label: 's',
      unit: '',
      y: (t, p) => galton(t, p).sd,
      range: ({ n = 10 }) => [0, Math.sqrt(n) / 2 + 1],
      marks: ({ n = 10, p = 0.5 }) => [{ y: Math.sqrt(n * p * (1 - p)), label: '\\sigma' }]
    }
  ],
  readout(t, prm) {
    const { n = 10, p = 0.5 } = prm;
    const { done, mean, sd } = galton(t, prm);
    return [
      ['N', done, ''],
      ['\\bar{k}', mean, ''],
      ['np', n * p, ''],
      ['s', sd, ''],
      ['\\sigma', Math.sqrt(n * p * (1 - p)), '']
    ];
  }
};

/* ---------- Estimation de π par la méthode de Monte-Carlo ---------- */

// Points uniformes dans le carré [0 ; 1]² : la proportion dans le quart de disque tend vers π/4.
const DOTS = 600;
const SIDE = 8;
const cloud = Array.from({ length: 5 }, (_, i) => {
  const r = rand(101 + i);
  return Array.from({ length: DOTS }, (): Pt => [r(), r()]);
});
const hits = cloud.map((pts) => {
  const out = [0];
  pts.forEach(([x, y], i) => out.push((out[i] ?? 0) + (x * x + y * y <= 1 ? 1 : 0)));
  return out;
});
export function montecarlo(t: number, { serie = 1 }: Params) {
  const N = Math.max(0, Math.min(DOTS, Math.floor(t)));
  const k = hits[serie - 1]?.[N] ?? 0;
  return { N, k, pi: N ? (4 * k) / N : NaN };
}
const montecarloModel: AnimModel = {
  id: 'montecarlo',
  title: 'Estimer π par la méthode de Monte-Carlo',
  params: [{ ...param('serie', 'S', '', 1, 5, 1, 1), integer: true }],
  axis: { symbol: 'N', unit: '', label: 'Nombre de points', min: 1 },
  tmax: () => DOTS,
  checkpoint: () => ({ t: 100, label: 'Cent points' }),
  scene(t, p) {
    const { N } = montecarlo(t, p);
    const pts = cloud[(p.serie ?? 1) - 1] ?? [];
    const out: SceneItem[] = [
      path([
        [0, 0],
        [SIDE, 0],
        [SIDE, SIDE],
        [0, SIDE],
        [0, 0]
      ]),
      path(
        Array.from({ length: 61 }, (_, i): Pt => mul(dir((90 * i) / 60), SIDE)),
        1
      ),
      label([SIDE + 0.4, -0.4], '1'),
      label([-0.4, SIDE + 0.3], '1')
    ];
    for (let i = 0; i < N; i++) {
      const [x, y] = pts[i] ?? [0, 0];
      out.push({ t: 'circle', c: [x * SIDE, y * SIDE], r: 0.07, style: 'fill', color: x * x + y * y <= 1 ? 3 : 2 });
    }
    return out;
  },
  curve: {
    label: '4k/N',
    unit: '',
    y: (t, p) => montecarlo(t, p).pi,
    range: () => [2.4, 4],
    marks: () => [{ y: Math.PI, label: '\\pi' }]
  },
  readout(t, p) {
    const { N, k, pi } = montecarlo(t, p);
    return [
      ['N', N, ''],
      ['k', k, ''],
      ['4k/N', pi, ''],
      ['\\pi', Math.PI, ''],
      ['\\text{écart}', Math.abs(pi - Math.PI), '']
    ];
  }
};

export const classics = {
  thales: thalesModel,
  pythagore,
  alkashi,
  inscrit,
  trigo,
  galton: galtonModel,
  montecarlo: montecarloModel
};
