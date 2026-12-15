/**
 * Ondes et optique (bloc @onde) : corde et cuve à ondes, diffraction par une fente, dispersion par un
 * prisme, réfraction (lois de Snell-Descartes), construction de l'image par une lentille mince.
 * Chaque élément est calculé ici puis dessiné par le moteur de scène commun (src/render/scene.ts).
 * TypeScript pur, sans DOM.
 */
import type { Diagnostic } from './types';
import { add, dir, mul, sub, type Ink, type Pt, type SceneItem } from './scene';

class OndeError extends Error {}

export type OndeItem =
  | { t: 'scene'; kind: string; items: SceneItem[] }
  /** Résultats calculés, en LaTeX, écrits sous le schéma. */
  | { t: 'note'; tex: string }
  | { t: 'pause' };

/* ---------- nombres et unités ---------- */

const UNITS: Record<string, number> = {
  nm: 1e-9,
  µm: 1e-6,
  um: 1e-6,
  mm: 1e-3,
  cm: 1e-2,
  dm: 0.1,
  m: 1,
  km: 1e3,
  ms: 1e-3,
  s: 1,
  'm/s': 1,
  'km/s': 1e3,
  hz: 1,
  khz: 1e3,
  '°': 1,
  deg: 1
};

/** « 633nm », « 0,1 mm », « 2 » → valeur dans l'unité SI (degrés pour les angles). */
export function quantity(src: string, what: string): number {
  const m = /^\s*(-?\d+(?:[.,]\d+)?(?:e-?\d+)?)\s*([^\d\s]*)\s*$/i.exec(src);
  const unit = (m?.[2] ?? '').toLowerCase();
  const k = unit ? UNITS[unit] : 1;
  if (!m || k === undefined)
    throw new OndeError(`${what} : nombre suivi d'une unité (m, cm, mm, nm, s, °), pas « ${src.trim()} ».`);
  return Number((m[1] ?? '').replace(',', '.')) * k;
}

/** « lambda=0.2 ; v=2 » ou « lambda 0.2 ; v 2 » → dictionnaire (clés en minuscules, λ → lambda). */
export function params(src: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of src.split(';')) {
    const p = part.trim();
    if (!p) continue;
    const m = /^([^\s=:]+)\s*[=:]?\s*(.+)$/.exec(p);
    if (!m) throw new OndeError(`Paramètre « ${p} » : écrire « nom=valeur ».`);
    const key = (m[1] ?? '').toLowerCase().replace('λ', 'lambda');
    out.set(key, (m[2] ?? '').trim());
  }
  return out;
}

const need = (p: Map<string, string>, key: string, what: string): number => {
  const v = p.get(key);
  if (v === undefined) throw new OndeError(`${what} : paramètre « ${key} » manquant.`);
  return quantity(v, what);
};
const opt = (p: Map<string, string>, key: string, d: number, what: string): number => {
  const v = p.get(key);
  return v === undefined ? d : quantity(v, what);
};

/** Nombre en LaTeX, trois chiffres significatifs, virgule décimale. */
export function fr(v: number): string {
  if (!Number.isFinite(v)) return '\\infty';
  if (Math.abs(v) < 1e-12) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e < -3 || e > 4) return `${fr(v / 10 ** e)}\\times10^{${e}}`;
  return String(+v.toPrecision(3)).replace('.', '{,}');
}

/* ---------- petits outils de schéma ---------- */

const line = (pts: Pt[], color: Ink = 1, style: 'line' | 'thin' | 'dash' = 'line'): SceneItem => ({
  t: 'path',
  pts,
  style,
  color
});
/** Rayon lumineux : segment, avec une flèche au milieu dans le sens de propagation. */
function ray(a: Pt, b: Pt, color: Ink, out: SceneItem[], style: 'line' | 'dash' = 'line', rgb?: string): void {
  const p: SceneItem = { t: 'path', pts: [a, b], style, color };
  if (rgb) p.rgb = rgb;
  out.push(p);
  if (style === 'dash') return;
  const u = sub(b, a);
  const L = Math.hypot(u[0], u[1]);
  if (L < 0.6) return;
  const m = add(a, mul(u, 0.5));
  const e = mul(u, 0.18 / L);
  const v: SceneItem = { t: 'vec', a: sub(m, e), b: add(m, e), color };
  if (rgb) v.rgb = rgb;
  out.push(v);
}
/** Cote : double flèche de a à b, étiquette au milieu décalée de `off`. */
function cote(a: Pt, b: Pt, label: string, off: Pt, out: SceneItem[], color: Ink = 2): void {
  const m = add(a, mul(sub(b, a), 0.5));
  out.push(
    { t: 'vec', a: m, b: a, color },
    { t: 'vec', a: m, b, color },
    { t: 'label', p: add(m, off), text: label, color }
  );
}

/* ---------- corde et cuve à ondes ---------- */

interface Point {
  name: string;
  d: number;
}

function corde(p: Map<string, string>, points: Point[], out: OndeItem[]): void {
  const lambda = need(p, 'lambda', 'Corde');
  const v = need(p, 'v', 'Corde');
  if (lambda <= 0 || v <= 0) throw new OndeError('Corde : λ et v strictement positifs.');
  const T = lambda / v;
  const t = opt(p, 't', 2 * T, 'Corde');
  const front = v * t;
  const dmax = Math.max(0, ...points.map((q) => q.d));
  const len = opt(p, 'longueur', Math.max(front * 1.2, dmax * 1.15, 2.5 * lambda), 'Corde');
  const X = 11 / len; // échelle du schéma
  const A = 0.7;
  const y = (x: number): number => (x > front ? 0 : A * Math.sin(2 * Math.PI * (t / T - x / lambda)));
  const items: SceneItem[] = [];
  items.push(
    line(
      [
        [0, 0],
        [11.4, 0]
      ],
      1,
      'dash'
    )
  );
  const pts: Pt[] = [];
  const N = 400;
  for (let k = 0; k <= N; k++) {
    const x = (k / N) * len;
    pts.push([x * X, y(x)]);
  }
  items.push(line(pts, 1));
  items.push({ t: 'dot', p: [0, y(0)], label: '\\mathrm{S}', dir: [-1, 0.6], color: 1 });
  if (front < len) {
    items.push({ t: 'vec', a: [front * X, 1.1], b: [front * X + 1, 1.1], label: '\\vec v', color: 3 });
    items.push(
      line(
        [
          [front * X, 0.95],
          [front * X, -0.95]
        ],
        3,
        'dash'
      )
    );
    items.push({ t: 'label', p: [front * X, -1.25], text: '\\text{front}', color: 3 });
  }
  for (const q of points)
    items.push({ t: 'dot', p: [q.d * X, y(q.d)], label: `\\mathrm{${q.name}}`, dir: [0.4, 1], color: 3 });
  // une longueur d'onde mesurée entre deux crêtes, si l'onde en contient une entière
  const crest = (t / T - 0.25) * lambda;
  const c0 = crest - Math.floor(crest / lambda) * lambda;
  if (c0 + lambda <= front) cote([c0 * X, -1.05], [(c0 + lambda) * X, -1.05], `\\lambda`, [0, -0.38], items);
  out.push({ t: 'scene', kind: 'corde', items });
  const notes = [
    `T = \\dfrac{\\lambda}{v} = ${fr(T)}\\ \\text{s}\\qquad d_{\\text{front}} = v\\,t = ${fr(front)}\\ \\text{m}`
  ];
  for (const q of points) {
    const r = q.d / lambda;
    const phase =
      Math.abs(r - Math.round(r)) < 1e-6
        ? `\\ \\text{en phase avec S}`
        : Math.abs(r - Math.round(r - 0.5) - 0.5) < 1e-6
          ? `\\ \\text{en opposition de phase avec S}`
          : '';
    const reached = q.d <= front ? '' : `\\ \\text{(pas encore atteint)}`;
    notes.push(
      `\\tau_{\\mathrm{${q.name}}} = \\dfrac{\\mathrm{S${q.name}}}{v} = ${fr(q.d / v)}\\ \\text{s}${phase}${reached}`
    );
  }
  for (const n of notes) out.push({ t: 'note', tex: n });
}

function cuve(p: Map<string, string>, out: OndeItem[]): void {
  const lambda = need(p, 'lambda', 'Cuve à ondes');
  const n = Math.round(opt(p, 'n', 4, 'Cuve à ondes'));
  if (lambda <= 0 || n < 1 || n > 12) throw new OndeError('Cuve à ondes : λ > 0 et de 1 à 12 rides.');
  const R = 5 / n;
  const items: SceneItem[] = [];
  for (let k = 1; k <= n; k++) items.push({ t: 'circle', c: [0, 0], r: k * R, style: 'line', color: 1 });
  items.push({ t: 'dot', p: [0, 0], label: '\\mathrm{S}', dir: [-0.7, 0.7], color: 1 });
  cote([R * (n - 1), 0], [R * n, 0], '\\lambda', [0, 0.45], items);
  out.push({ t: 'scene', kind: 'cuve', items });
  const v = p.get('f') !== undefined ? lambda * quantity(p.get('f') ?? '', 'Cuve à ondes') : null;
  out.push({
    t: 'note',
    tex: `\\lambda = ${fr(lambda)}\\ \\text{m}${v === null ? '' : `\\qquad v = \\lambda f = ${fr(v)}\\ \\text{m/s}`}`
  });
}

/* ---------- diffraction ---------- */

function diffraction(p: Map<string, string>, out: OndeItem[]): void {
  const lambda = need(p, 'lambda', 'Diffraction');
  const a = need(p, 'a', 'Diffraction');
  const D = need(p, 'd', 'Diffraction');
  if (lambda <= 0 || a <= 0 || D <= 0) throw new OndeError('Diffraction : λ, a et D strictement positifs.');
  const theta = lambda / a;
  const L = 2 * D * Math.tan(theta);
  const items: SceneItem[] = [];
  // laser, faisceau, fente, demi-angle (agrandi sur le schéma), écran et taches
  const xs = 3;
  const xe = 11;
  const half = 1.3; // demi-largeur de la tache centrale sur le schéma
  items.push(
    line(
      [
        [-0.4, -0.35],
        [1.2, -0.35],
        [1.2, 0.35],
        [-0.4, 0.35]
      ],
      1
    ),
    line(
      [
        [-0.4, -0.35],
        [-0.4, 0.35]
      ],
      1
    )
  );
  items.push({ t: 'label', p: [0.4, -0.75], text: '\\text{laser}', color: 1 });
  ray([1.2, 0], [xs, 0], 3, items);
  items.push(
    line(
      [
        [xs, 1.8],
        [xs, 0.12]
      ],
      1
    ),
    line(
      [
        [xs, -0.12],
        [xs, -1.8]
      ],
      1
    )
  );
  items.push({ t: 'label', p: [xs, 2.15], text: '\\text{fente } a', color: 1 });
  items.push(
    line(
      [
        [xs, 0],
        [xe + 0.4, 0]
      ],
      1,
      'dash'
    )
  );
  items.push(
    line(
      [
        [xs, 0],
        [xe, half]
      ],
      3,
      'thin'
    ),
    line(
      [
        [xs, 0],
        [xe, -half]
      ],
      3,
      'thin'
    )
  );
  const ang = Math.atan2(half, xe - xs);
  items.push({ t: 'arc', c: [xs, 0], r: 2.2, a0: 0, a1: ang, label: '\\theta', color: 3 });
  items.push(
    line(
      [
        [xe, 2.6],
        [xe, -2.6]
      ],
      1
    )
  );
  items.push({ t: 'label', p: [xe + 0.2, 2.95], text: '\\text{écran}', color: 1 });
  items.push({
    t: 'path',
    pts: [
      [xe - 0.06, half],
      [xe - 0.06, -half]
    ],
    style: 'line',
    color: 3,
    width: 5
  });
  for (const s of [1, -1])
    items.push({
      t: 'path',
      pts: [
        [xe - 0.06, s * (half + 0.25)],
        [xe - 0.06, s * (2 * half - 0.2)]
      ],
      style: 'line',
      color: 3,
      width: 2.5
    });
  cote([xe + 0.55, -half], [xe + 0.55, half], 'L', [0.4, 0], items);
  cote([xs, -2.2], [xe, -2.2], 'D', [0, -0.4], items);
  out.push({ t: 'scene', kind: 'diffraction', items });
  out.push({
    t: 'note',
    tex: `\\theta = \\dfrac{\\lambda}{a} = ${fr(theta)}\\ \\text{rad}\\qquad L = 2D\\tan\\theta \\approx \\dfrac{2\\lambda D}{a} = ${fr(L * 1000)}\\ \\text{mm}`
  });
}

/* ---------- prisme ---------- */

/** Couleurs du spectre et indices d'un verre flint (loi de Cauchy). */
const SPECTRE: { nom: string; nm: number; rgb: string }[] = [
  { nom: 'rouge', nm: 700, rgb: '#e8483d' },
  { nom: 'orange', nm: 610, rgb: '#f08c2e' },
  { nom: 'jaune', nm: 580, rgb: '#e9cf3a' },
  { nom: 'vert', nm: 530, rgb: '#4cbf5a' },
  { nom: 'bleu', nm: 470, rgb: '#3f86e0' },
  { nom: 'violet', nm: 410, rgb: '#9a5ce0' }
];
export const indice = (nm: number): number => 1.58 + 15000 / (nm * nm);

/** Réfraction d'une direction u sur une surface de normale n (unitaires), d'indice n1 vers n2 ; null si réflexion totale. */
export function snell(u: Pt, nrm: Pt, n1: number, n2: number): Pt | null {
  let N = nrm;
  let c = -(u[0] * N[0] + u[1] * N[1]);
  if (c < 0) {
    N = [-N[0], -N[1]];
    c = -c;
  }
  const r = n1 / n2;
  const k = 1 - r * r * (1 - c * c);
  if (k < 0) return null;
  const s = r * c - Math.sqrt(k);
  return [r * u[0] + s * N[0], r * u[1] + s * N[1]];
}

/** Intersection de la demi-droite p + t·u (t > 0) avec le segment [a, b]. */
function hit(p: Pt, u: Pt, a: Pt, b: Pt): Pt | null {
  const e = sub(b, a);
  const den = u[0] * e[1] - u[1] * e[0];
  if (Math.abs(den) < 1e-12) return null;
  const w = sub(a, p);
  const t = (w[0] * e[1] - w[1] * e[0]) / den;
  const s = (w[0] * u[1] - w[1] * u[0]) / den;
  return t > 1e-9 && s >= 0 && s <= 1 ? add(p, mul(u, t)) : null;
}

function prisme(p: Map<string, string>, out: OndeItem[]): void {
  const A = opt(p, 'a', 60, 'Prisme');
  const i = opt(p, 'i', 50, 'Prisme');
  if (!(A >= 20 && A <= 80) || !(i > 0 && i < 89))
    throw new OndeError('Prisme : angle A de 20° à 80°, incidence i de 0° à 89°.');
  const side = 4;
  const top: Pt = [0, side * Math.cos(((A / 2) * Math.PI) / 180)];
  const half = side * Math.sin(((A / 2) * Math.PI) / 180);
  const L: Pt = [-half, 0];
  const R: Pt = [half, 0];
  const items: SceneItem[] = [line([L, top, R, L], 1)];
  items.push({ t: 'label', p: [top[0], top[1] + 0.35], text: '\\text{A}', color: 1 });
  // face d'entrée : point d'incidence au milieu, normale sortante
  const I = add(L, mul(sub(top, L), 0.5));
  const e1 = sub(top, L);
  const n1: Pt = [-e1[1] / side, e1[0] / side];
  // direction incidente : fait l'angle i avec la normale, vers le prisme
  const inward: Pt = [-n1[0], -n1[1]];
  const rot = (v: Pt, deg: number): Pt => {
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
  };
  const u0 = rot(inward, i);
  const src = sub(I, mul(u0, 4));
  ray(src, I, 1, items);
  items.push({ t: 'label', p: add(src, [0.3, 1.1]), text: '\\text{lumière blanche}', color: 1 });
  items.push(line([add(I, mul(n1, 1.4)), sub(I, mul(n1, 1.4))], 1, 'dash'));
  const e2 = sub(R, top);
  const n2: Pt = [-e2[1] / side, e2[0] / side];
  let total = false;
  const ends: { pt: Pt; nom: string; rgb: string }[] = [];
  for (const c of SPECTRE) {
    const n = indice(c.nm);
    const u1 = snell(u0, n1, 1, n);
    if (!u1) continue;
    const J = hit(I, u1, top, R);
    if (!J) {
      total = true; // sort par la base : ne traverse pas la seconde face
      continue;
    }
    const u2 = snell(u1, n2, n, 1);
    if (!u2) {
      total = true;
      continue;
    }
    items.push({ t: 'path', pts: [I, J], style: 'thin', color: 1, rgb: c.rgb });
    const end = add(J, mul(u2, 6));
    ray(J, end, 1, items, 'line', c.rgb);
    ends.push({ pt: end, nom: c.nom, rgb: c.rgb });
  }
  const first = ends[0];
  const last = ends[ends.length - 1];
  if (first && last && first !== last) {
    items.push({ t: 'label', p: add(first.pt, [0.75, 0]), text: `\\text{${first.nom}}`, color: 3 });
    items.push({ t: 'label', p: add(last.pt, [0.75, 0]), text: `\\text{${last.nom}}`, color: 3 });
  }
  out.push({ t: 'scene', kind: 'prisme', items });
  const nr = indice(700);
  const nv = indice(410);
  out.push({
    t: 'note',
    tex: total
      ? '\\text{Une partie du spectre ne ressort pas par la seconde face (réflexion totale) : augmenter l’incidence } i.'
      : `n_{\\text{rouge}} = ${fr(nr)} < n_{\\text{violet}} = ${fr(nv)}\\ \\text{: le violet est le plus dévié.}`
  });
}

/* ---------- réfraction ---------- */

function refraction(p: Map<string, string>, out: OndeItem[]): void {
  const n1 = opt(p, 'n1', 1, 'Réfraction');
  const n2 = opt(p, 'n2', 1.5, 'Réfraction');
  const i = need(p, 'i', 'Réfraction');
  if (n1 < 1 || n2 < 1 || !(i >= 0 && i < 90))
    throw new OndeError('Réfraction : indices ≥ 1 et incidence de 0° à 90°.');
  const m1 = p.get('milieu1') ?? (n1 === 1 ? 'air' : 'milieu 1');
  const m2 = p.get('milieu2') ?? (n2 === 1.33 ? 'eau' : n2 === 1 ? 'air' : 'verre');
  const R = 4;
  const items: SceneItem[] = [];
  items.push({
    t: 'path',
    pts: [
      [-5, 0],
      [5, 0]
    ],
    style: 'line',
    color: 1
  });
  items.push(
    line(
      [
        [0, 3.6],
        [0, -3.6]
      ],
      1,
      'dash'
    )
  );
  items.push({ t: 'label', p: [1.1, 3.3], text: '\\text{normale}', color: 1 });
  const ri = (i * Math.PI) / 180;
  const I: Pt = [0, 0];
  const S: Pt = [-R * Math.sin(ri), R * Math.cos(ri)];
  ray(S, I, 1, items);
  items.push({ t: 'arc', c: I, r: 1.3, a0: Math.PI / 2, a1: Math.PI / 2 + ri, label: 'i_1', color: 3 });
  ray(I, [R * Math.sin(ri), R * Math.cos(ri)], 2, items);
  const s = (n1 / n2) * Math.sin(ri);
  let tex: string;
  if (s <= 1) {
    const r = Math.asin(s);
    ray(I, [R * Math.sin(r), -R * Math.cos(r)], 3, items);
    items.push({ t: 'arc', c: I, r: 1.3, a0: -Math.PI / 2, a1: -Math.PI / 2 + r, label: 'i_2', color: 3 });
    tex = `n_1\\sin i_1 = n_2\\sin i_2 \\;\\Rightarrow\\; i_2 = ${fr((r * 180) / Math.PI)}^\\circ`;
  } else {
    const lim = (Math.asin(n2 / n1) * 180) / Math.PI;
    tex = `\\text{Réflexion totale : } i_1 > i_{\\text{lim}} = \\arcsin\\dfrac{n_2}{n_1} = ${fr(lim)}^\\circ`;
  }
  items.push({ t: 'label', p: [-3.4, 0.45], text: `\\text{${m1}} \\ (n_1 = ${fr(n1)})`, color: 1 });
  items.push({ t: 'label', p: [-3.4, -0.45], text: `\\text{${m2}} \\ (n_2 = ${fr(n2)})`, color: 1 });
  out.push({ t: 'scene', kind: 'refraction', items });
  out.push({ t: 'note', tex });
}

/* ---------- lentille mince ---------- */

/** Image par une lentille mince (relation de conjugaison avec origine au centre O, distances algébriques). */
export function conjugue(f: number, oa: number): { oa2: number; gamma: number } | null {
  if (Math.abs(oa + f) < 1e-12) return null; // objet au foyer objet : image à l'infini
  const oa2 = (f * oa) / (f + oa);
  return { oa2, gamma: oa2 / oa };
}

function lentille(p: Map<string, string>, out: OndeItem[]): void {
  const f = need(p, 'f', 'Lentille');
  const oa = need(p, 'objet', 'Lentille');
  const hb = opt(p, 'h', Math.abs(f) / 5, 'Lentille');
  if (f === 0 || oa >= 0 || hb <= 0)
    throw new OndeError(
      'Lentille : f non nulle, objet réel placé avant la lentille (objet négatif, par exemple « objet=-30cm »).'
    );
  const im = conjugue(f, oa);
  const span = Math.max(Math.abs(oa), Math.abs(f) * 2, im ? Math.min(Math.abs(im.oa2), 6 * Math.abs(f)) : 0) * 1.15;
  const X = 6 / span;
  const Y = 1.6 / Math.max(hb, im ? Math.min(Math.abs(im.gamma * hb), 4 * hb) : hb);
  const P = (x: number, y: number): Pt => [x * X, y * Y];
  const items: SceneItem[] = [];
  const xmin = Math.min(oa, im && im.oa2 < 0 ? im.oa2 : 0, -Math.abs(f)) * X - 0.8;
  const xmax = Math.max(Math.abs(f), im && im.oa2 > 0 ? im.oa2 : 0) * X + 1.4;
  items.push(
    line(
      [
        [xmin, 0],
        [xmax, 0]
      ],
      1,
      'thin'
    )
  );
  // lentille : flèches vers l'extérieur (convergente) ou vers l'intérieur (divergente)
  const hl = 2.6;
  const conv = f > 0;
  items.push(
    line(
      [
        [0, -hl],
        [0, hl]
      ],
      1
    )
  );
  for (const s of [1, -1]) {
    const tip: Pt = [0, s * hl];
    const d = conv ? -0.3 : 0.3;
    items.push(line([[-0.3, s * (hl + d)], tip, [0.3, s * (hl + d)]], 1));
  }
  const Fo = f * -1;
  items.push({ t: 'dot', p: P(0, 0), label: '\\mathrm{O}', dir: [0.6, -1], color: 1 });
  items.push({ t: 'dot', p: P(Fo, 0), label: '\\mathrm{F}', dir: [0, -1], color: 1 });
  items.push({ t: 'dot', p: P(f, 0), label: "\\mathrm{F'}", dir: [0, -1], color: 1 });
  const A = P(oa, 0);
  const B = P(oa, hb);
  items.push({ t: 'vec', a: A, b: B, color: 2 });
  items.push(
    { t: 'label', p: add(A, [0, -0.4]), text: '\\mathrm{A}', color: 2 },
    { t: 'label', p: add(B, [0, 0.4]), text: '\\mathrm{B}', color: 2 }
  );
  const toward = (a: Pt, b: Pt, x: number): Pt => {
    const u = sub(b, a);
    return u[0] === 0 ? b : add(a, mul(u, (x - a[0]) / u[0]));
  };
  const xEnd = xmax;
  const Fp = P(f, 0);
  const Fobj = P(Fo, 0);
  const O: Pt = [0, 0];
  // rayon 1 : parallèle à l'axe, puis passe par F' (ou semble venir de F' pour une divergente)
  const I1: Pt = [0, B[1]];
  ray(B, I1, 3, items);
  const out1 = conv ? toward(I1, Fp, xEnd) : toward(Fp, I1, xEnd);
  ray(I1, out1, 3, items);
  // rayon 2 : par le centre optique, sans déviation
  ray(B, toward(B, O, xEnd), 3, items);
  // rayon 3 : passe par F (ou se dirige vers F) puis ressort parallèle à l'axe
  const I3 = toward(B, Fobj, 0);
  if (Math.abs(I3[1]) < hl * 1.6) {
    ray(B, I3, 3, items);
    ray(I3, [xEnd, I3[1]], 3, items);
  }
  let tex: string;
  let extra = '';
  if (!im) {
    tex = '\\text{Objet au foyer objet : l’image est rejetée à l’infini.}';
  } else {
    const A2 = P(im.oa2, 0);
    const B2 = P(im.oa2, im.gamma * hb);
    const virt = im.oa2 < 0;
    items.push({ t: 'path', pts: [A2, B2], style: virt ? 'dash' : 'line', color: 2 });
    items.push({ t: 'vec', a: add(A2, mul(sub(B2, A2), 0.85)), b: B2, color: 2 });
    items.push({ t: 'label', p: add(A2, [0, im.gamma > 0 ? -0.4 : 0.4]), text: "\\mathrm{A'}", color: 2 });
    items.push({ t: 'label', p: add(B2, [0, im.gamma > 0 ? 0.4 : -0.4]), text: "\\mathrm{B'}", color: 2 });
    if (virt) {
      // prolongements des rayons émergents, en pointillés, jusqu'à l'image virtuelle
      items.push(line([I1, B2], 3, 'dash'), line([O, B2], 3, 'dash'));
      if (Math.abs(I3[1]) < hl * 1.6) items.push(line([I3, B2], 3, 'dash'));
    }
    const nature = [
      virt ? 'virtuelle' : 'réelle',
      im.gamma > 0 ? 'droite' : 'renversée',
      Math.abs(Math.abs(im.gamma) - 1) < 1e-9 ? 'de même taille' : Math.abs(im.gamma) > 1 ? 'agrandie' : 'réduite'
    ].join(', ');
    const cm = (v: number): string => `${fr(v * 100)}\\ \\text{cm}`;
    tex = `\\dfrac{1}{\\overline{OA'}} - \\dfrac{1}{\\overline{OA}} = \\dfrac{1}{f'} \\;\\Rightarrow\\; \\overline{OA'} = ${cm(im.oa2)}`;
    extra = `\\gamma = \\dfrac{\\overline{OA'}}{\\overline{OA}} = ${fr(im.gamma)}\\qquad \\text{image ${nature}}`;
  }
  out.push({ t: 'scene', kind: 'lentille', items });
  out.push({ t: 'note', tex });
  if (extra) out.push({ t: 'note', tex: extra });
}

/* ---------- analyse du bloc ---------- */

const KINDS = ['corde', 'cuve', 'diffraction', 'prisme', 'refraction', 'lentille'] as const;
type Kind = (typeof KINDS)[number];
const ALIAS: Record<string, Kind> = { réfraction: 'refraction', fente: 'diffraction', ondes: 'cuve' };

export function parseOnde(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): OndeItem[] | null {
  const before = diag.length;
  const out: OndeItem[] = [];
  let pending: { kind: Kind; p: Map<string, string>; line: number; points: Point[] } | null = null;
  const flush = (): void => {
    if (!pending) return;
    const { kind, p, points } = pending;
    try {
      if (kind === 'corde') corde(p, points, out);
      else if (kind === 'cuve') cuve(p, out);
      else if (kind === 'diffraction') diffraction(p, out);
      else if (kind === 'prisme') prisme(p, out);
      else if (kind === 'refraction') refraction(p, out);
      else lentille(p, out);
    } catch (e) {
      if (!(e instanceof OndeError)) throw e;
      diag.push({ line: pending.line, severity: 'error', message: e.message });
    }
    pending = null;
  };
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        flush();
        out.push({ t: 'pause' });
        continue;
      }
      const m = /^([\wÀ-ÿ]+)\s*:\s*(.*)$/.exec(t);
      const key = (m?.[1] ?? '').toLowerCase();
      const kind = (KINDS as readonly string[]).includes(key) ? (key as Kind) : ALIAS[key];
      if (m && kind) {
        flush();
        pending = { kind, p: params(m[2] ?? ''), line: ln, points: [] };
        continue;
      }
      if (m && key === 'point') {
        if (pending?.kind !== 'corde') throw new OndeError('« point: » suit une ligne « corde: ».');
        const pm = /^(\S+)\s+(.+)$/.exec((m[2] ?? '').trim());
        if (!pm) throw new OndeError('Point : « point: M 0.5 m » (nom, distance à la source).');
        const d = quantity(pm[2] ?? '', 'Point');
        if (d < 0) throw new OndeError('Point : distance à la source positive.');
        pending.points.push({ name: pm[1] ?? 'M', d });
        continue;
      }
      throw new OndeError(`Ligne d'onde inconnue : « ${t} » (${KINDS.join(', ')}, point, pause).`);
    } catch (e) {
      if (!(e instanceof OndeError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  flush();
  if (diag.length > before) return null;
  if (!out.length) {
    diag.push({ line, severity: 'error', message: `Bloc d'onde vide : ${KINDS.join(', ')}.` });
    return null;
  }
  return out;
}

/** Direction utile aux tests : angle en degrés → vecteur unitaire. */
export const unitDir = dir;
