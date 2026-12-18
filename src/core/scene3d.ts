/**
 * Scènes 3D (bloc @3d) : molécules (géométrie VSEPR, chiralité), mailles cristallines, double hélice d'ADN,
 * particule chargée dans un champ magnétique, saisons. Tout est calculé ici (positions, maillages, matrices) ;
 * src/render/scene3d.ts dessine avec WebGL. TypeScript pur, sans DOM.
 */
import type { Diagnostic } from './types';

class Scene3Error extends Error {}

export type Vec3 = [number, number, number];
/** Couleur : symbole d'élément (C, H, O…), encre du tableau (ink, pen2, pen3) ou #rrggbb. */
export type Color = string;

export type Obj3 =
  | { t: 'sphere'; c: Vec3; r: number; color: Color; label?: string; alpha?: number }
  | { t: 'cylinder'; a: Vec3; b: Vec3; r: number; color: Color }
  | { t: 'line'; pts: Vec3[]; color: Color; closed?: boolean }
  | { t: 'arrow'; a: Vec3; b: Vec3; r: number; color: Color; label?: string }
  | { t: 'text'; p: Vec3; text: string; color: Color };

export type View = 'face' | 'dessus' | 'profil' | 'perspective';
export interface Scene3 {
  kind: string;
  title: string;
  objects: Obj3[];
  /** Résultats en LaTeX, écrits sous la scène. */
  notes: string[];
  view: View;
  labels: boolean;
}
export type Scene3Item = { t: 'scene3d'; scene: Scene3 } | { t: 'pause' };

/* ---------- vecteurs et matrices (colonne majeure, comme WebGL) ---------- */

export const v3 = {
  add: (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a: Vec3): number => Math.hypot(a[0], a[1], a[2]),
  unit: (a: Vec3): Vec3 => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
  }
};

export type Mat4 = Float32Array;

export function mul4(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
      o[c * 4 + r] = s;
    }
  return o;
}
export function perspective(fovy: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovy / 2);
  const o = new Float32Array(16);
  o[0] = f / aspect;
  o[5] = f;
  o[10] = (far + near) / (near - far);
  o[11] = -1;
  o[14] = (2 * far * near) / (near - far);
  return o;
}
export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const z = v3.unit(v3.sub(eye, target));
  const x = v3.unit(v3.cross(up, z));
  const y = v3.cross(z, x);
  return new Float32Array([
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -v3.dot(x, eye),
    -v3.dot(y, eye),
    -v3.dot(z, eye),
    1
  ]);
}
/** Matrice qui envoie l'axe z unité (0..1) sur le segment [a, b], avec un rayon r en x et y. */
export function segment(a: Vec3, b: Vec3, r: number): Mat4 {
  const d = v3.sub(b, a);
  const z = v3.unit(d);
  const ref: Vec3 = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const x = v3.unit(v3.cross(ref, z));
  const y = v3.cross(z, x);
  const L = v3.len(d);
  return new Float32Array([
    x[0] * r,
    x[1] * r,
    x[2] * r,
    0,
    y[0] * r,
    y[1] * r,
    y[2] * r,
    0,
    z[0] * L,
    z[1] * L,
    z[2] * L,
    0,
    a[0],
    a[1],
    a[2],
    1
  ]);
}
export function sphereAt(c: Vec3, r: number): Mat4 {
  return new Float32Array([r, 0, 0, 0, 0, r, 0, 0, 0, 0, r, 0, c[0], c[1], c[2], 1]);
}
/** Inverse transposée de la partie 3 × 3 (normales sous une échelle non uniforme). */
export function normalMatrix(m: Mat4): Float32Array {
  const [a, b, c, d, e, f, g, h, i] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]].map((x) => x ?? 0) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
  ];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C || 1;
  // cofacteurs / déterminant = inverse transposée
  return new Float32Array([
    A / det,
    B / det,
    C / det,
    -(b * i - c * h) / det,
    (a * i - c * g) / det,
    -(a * h - b * g) / det,
    (b * f - c * e) / det,
    -(a * f - c * d) / det,
    (a * e - b * d) / det
  ]);
}
/** Projette un point du monde en coordonnées de l'écran (0..1, y vers le bas) ; null derrière la caméra. */
export function project(mvp: Mat4, p: Vec3): [number, number] | null {
  const x = (mvp[0] ?? 0) * p[0] + (mvp[4] ?? 0) * p[1] + (mvp[8] ?? 0) * p[2] + (mvp[12] ?? 0);
  const y = (mvp[1] ?? 0) * p[0] + (mvp[5] ?? 0) * p[1] + (mvp[9] ?? 0) * p[2] + (mvp[13] ?? 0);
  const w = (mvp[3] ?? 0) * p[0] + (mvp[7] ?? 0) * p[1] + (mvp[11] ?? 0) * p[2] + (mvp[15] ?? 0);
  if (w <= 1e-6) return null;
  return [(x / w + 1) / 2, (1 - y / w) / 2];
}

/* ---------- maillages ---------- */

export interface Mesh {
  pos: Float32Array;
  nrm: Float32Array;
  idx: Uint16Array;
}
export function sphereMesh(seg = 24, rings = 16): Mesh {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const th = (r / rings) * Math.PI;
    for (let s = 0; s <= seg; s++) {
      const ph = (s / seg) * 2 * Math.PI;
      pos.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    }
  }
  for (let r = 0; r < rings; r++)
    for (let s = 0; s < seg; s++) {
      const a = r * (seg + 1) + s;
      const b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const p = new Float32Array(pos);
  return { pos: p, nrm: p, idx: new Uint16Array(idx) };
}
/** Cylindre (cone = true : cône) d'axe z, de z = 0 à z = 1, rayon 1. */
export function tubeMesh(seg = 18, cone = false): Mesh {
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (let s = 0; s <= seg; s++) {
    const a = (s / seg) * 2 * Math.PI;
    const [c, si] = [Math.cos(a), Math.sin(a)];
    const nz = cone ? 0.7 : 0;
    pos.push(c, si, 0, cone ? 0 : c, cone ? 0 : si, 1);
    nrm.push(c, si, nz, c, si, nz);
  }
  for (let s = 0; s < seg; s++) {
    const a = 2 * s;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  // fond (disque)
  const base = pos.length / 3;
  pos.push(0, 0, 0);
  nrm.push(0, 0, -1);
  for (let s = 0; s <= seg; s++) {
    const a = (s / seg) * 2 * Math.PI;
    pos.push(Math.cos(a), Math.sin(a), 0);
    nrm.push(0, 0, -1);
  }
  for (let s = 0; s < seg; s++) idx.push(base, base + s + 2, base + s + 1);
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
}

/** Boîte englobante des objets : centre et rayon. */
export function extent(objs: readonly Obj3[]): { c: Vec3; r: number } {
  const pts: { p: Vec3; r: number }[] = [];
  for (const o of objs) {
    if (o.t === 'sphere') pts.push({ p: o.c, r: o.r });
    else if (o.t === 'cylinder' || o.t === 'arrow') pts.push({ p: o.a, r: o.r }, { p: o.b, r: o.r });
    else if (o.t === 'line') for (const p of o.pts) pts.push({ p, r: 0 });
    else pts.push({ p: o.p, r: 0 });
  }
  if (!pts.length) return { c: [0, 0, 0], r: 1 };
  const lo: Vec3 = [Infinity, Infinity, Infinity];
  const hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const { p, r } of pts)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k] ?? 0, (p[k] ?? 0) - r);
      hi[k] = Math.max(hi[k] ?? 0, (p[k] ?? 0) + r);
    }
  const c = v3.mul(v3.add(lo, hi), 0.5);
  return { c, r: Math.max(0.5, v3.len(v3.sub(hi, lo)) / 2) };
}

/* ---------- molécules ---------- */

const fr = (v: number, d = 1): string => v.toFixed(d).replace(/\.0+$/, '').replace('.', '{,}');
const BOND = 1.1;
const TETRA: Vec3[] = [
  [1, 1, 1],
  [1, -1, -1],
  [-1, 1, -1],
  [-1, -1, 1]
].map((p) => v3.unit(p as Vec3));
/** Rayons d'affichage par élément (unités du schéma). */
const RADIUS: Record<string, number> = {
  H: 0.25,
  C: 0.38,
  N: 0.36,
  O: 0.36,
  F: 0.34,
  Cl: 0.45,
  B: 0.36,
  S: 0.46,
  P: 0.44
};

interface Mol {
  name: string;
  geo: string;
  angle: string;
  atoms: { el: string; p: Vec3 }[];
  bonds: [number, number, number][];
}
function around(el: string, ligand: string, dirs: Vec3[], L = BOND): Mol['atoms'] {
  return [{ el, p: [0, 0, 0] }, ...dirs.map((d) => ({ el: ligand, p: v3.mul(v3.unit(d), L) }))];
}
const star = (n: number, order = 1): [number, number, number][] =>
  Array.from({ length: n }, (_, k) => [0, k + 1, order]);
const plane = (k: number, deg0 = 90): Vec3[] =>
  Array.from({ length: k }, (_, i) => {
    const a = ((deg0 + (360 * i) / k) * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a), 0];
  });

const MOLECULES: Record<string, () => Mol> = {
  CH4: () => ({
    name: 'méthane',
    geo: 'tétraédrique',
    angle: '\\widehat{HCH} = 109{,}5^\\circ',
    atoms: around('C', 'H', TETRA),
    bonds: star(4)
  }),
  NH3: () => ({
    name: 'ammoniac',
    geo: 'pyramidale (un doublet non liant)',
    angle: '\\widehat{HNH} \\approx 107^\\circ',
    atoms: around('N', 'H', TETRA.slice(1)),
    bonds: star(3)
  }),
  H2O: () => {
    const a = (104.5 / 2) * (Math.PI / 180);
    return {
      name: 'eau',
      geo: 'coudée (deux doublets non liants)',
      angle: '\\widehat{HOH} \\approx 104{,}5^\\circ',
      atoms: around('O', 'H', [
        [Math.sin(a), -Math.cos(a), 0],
        [-Math.sin(a), -Math.cos(a), 0]
      ]),
      bonds: star(2)
    };
  },
  CO2: () => ({
    name: 'dioxyde de carbone',
    geo: 'linéaire',
    angle: '\\widehat{OCO} = 180^\\circ',
    atoms: around('C', 'O', [
      [1, 0, 0],
      [-1, 0, 0]
    ]),
    bonds: star(2, 2)
  }),
  HCL: () => ({
    name: 'chlorure d’hydrogène',
    geo: 'linéaire',
    angle: '',
    atoms: [
      { el: 'Cl', p: [0, 0, 0] },
      { el: 'H', p: [1.3, 0, 0] }
    ],
    bonds: [[0, 1, 1]]
  }),
  BF3: () => ({
    name: 'trifluorure de bore',
    geo: 'triangulaire plane',
    angle: '\\widehat{FBF} = 120^\\circ',
    atoms: around('B', 'F', plane(3)),
    bonds: star(3)
  }),
  PCL5: () => ({
    name: 'pentachlorure de phosphore',
    geo: 'bipyramide à base triangulaire',
    angle: '90^\\circ \\text{ et } 120^\\circ',
    atoms: around('P', 'Cl', [...plane(3, 0).map((d): Vec3 => [d[0], 0, d[1]]), [0, 1, 0], [0, -1, 0]], 1.3),
    bonds: star(5)
  }),
  SF6: () => ({
    name: 'hexafluorure de soufre',
    geo: 'octaédrique',
    angle: '\\widehat{FSF} = 90^\\circ',
    atoms: around('S', 'F', [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1]
    ]),
    bonds: star(6)
  }),
  C2H4: () => {
    const h = (s: number, t: number): Vec3 => [s * 0.67 + s * 0.55, t * 0.95, 0];
    return {
      name: 'éthylène',
      geo: 'plane',
      angle: '\\widehat{HCH} \\approx 120^\\circ',
      atoms: [
        { el: 'C', p: [0.67, 0, 0] },
        { el: 'C', p: [-0.67, 0, 0] },
        { el: 'H', p: h(1, 1) },
        { el: 'H', p: h(1, -1) },
        { el: 'H', p: h(-1, 1) },
        { el: 'H', p: h(-1, -1) }
      ],
      bonds: [
        [0, 1, 2],
        [0, 2, 1],
        [0, 3, 1],
        [1, 4, 1],
        [1, 5, 1]
      ]
    };
  },
  C2H2: () => ({
    name: 'acétylène',
    geo: 'linéaire',
    angle: '\\widehat{HCC} = 180^\\circ',
    atoms: [
      { el: 'C', p: [0.6, 0, 0] },
      { el: 'C', p: [-0.6, 0, 0] },
      { el: 'H', p: [1.65, 0, 0] },
      { el: 'H', p: [-1.65, 0, 0] }
    ],
    bonds: [
      [0, 1, 3],
      [0, 2, 1],
      [1, 3, 1]
    ]
  }),
  CHFCLBR: () => ({
    name: 'bromochlorofluorométhane',
    geo: 'tétraédrique, carbone asymétrique',
    angle: '',
    atoms: [
      { el: 'C', p: [0, 0, 0] },
      { el: 'H', p: v3.mul(TETRA[0] ?? [0, 0, 1], BOND) },
      { el: 'F', p: v3.mul(TETRA[1] ?? [0, 0, 1], BOND * 1.2) },
      { el: 'Cl', p: v3.mul(TETRA[2] ?? [0, 0, 1], BOND * 1.4) },
      { el: 'Br', p: v3.mul(TETRA[3] ?? [0, 0, 1], BOND * 1.5) }
    ],
    bonds: star(4)
  })
};
export const MOLECULE_NAMES = ['CH4', 'NH3', 'H2O', 'CO2', 'HCl', 'BF3', 'PCl5', 'SF6', 'C2H4', 'C2H2', 'CHFClBr'];

function molecule(src: string, mirror: boolean): Scene3 {
  const key = src.replace(/\s+/g, '').toUpperCase();
  const make = MOLECULES[key];
  if (!make) throw new Scene3Error(`Molécule « ${src} » inconnue. Molécules : ${MOLECULE_NAMES.join(', ')}.`);
  const m = make();
  const objects: Obj3[] = [];
  const draw = (dx: number, flip: boolean): void => {
    const P = (p: Vec3): Vec3 => [(flip ? -p[0] : p[0]) + dx, p[1], p[2]];
    for (const [a, b, order] of m.bonds) {
      const A = P(m.atoms[a]?.p ?? [0, 0, 0]);
      const B = P(m.atoms[b]?.p ?? [0, 0, 0]);
      const side = v3.mul(
        v3.unit(v3.cross(v3.sub(B, A), Math.abs(B[1] - A[1]) > 0.9 * v3.len(v3.sub(B, A)) ? [1, 0, 0] : [0, 1, 0])),
        0.12
      );
      const offs = order === 1 ? [0] : order === 2 ? [-1, 1] : [-1.6, 0, 1.6];
      for (const o of offs)
        objects.push({
          t: 'cylinder',
          a: v3.add(A, v3.mul(side, o)),
          b: v3.add(B, v3.mul(side, o)),
          r: 0.07,
          color: '#b9c2c9'
        });
    }
    for (const at of m.atoms)
      objects.push({ t: 'sphere', c: P(at.p), r: RADIUS[at.el] ?? 0.4, color: at.el, label: at.el });
  };
  if (mirror) {
    draw(-2.2, false);
    draw(2.2, true);
    objects.push({
      t: 'line',
      pts: [
        [0, -1.8, -1.8],
        [0, 1.8, -1.8],
        [0, 1.8, 1.8],
        [0, -1.8, 1.8]
      ],
      closed: true,
      color: 'pen2'
    });
  } else draw(0, false);
  const notes = [`\\text{${m.name} : géométrie ${m.geo}}${m.angle ? `\\qquad ${m.angle}` : ''}`];
  if (mirror) notes.push('\\text{Deux énantiomères : images l’un de l’autre dans un miroir, non superposables.}');
  return { kind: 'molecule', title: `Molécule ${m.name}`, objects, notes, view: 'perspective', labels: true };
}

/* ---------- cristaux ---------- */

const CRISTAUX: Record<string, { name: string; sites: Vec3[]; z: number; coord: number; r: number }> = {
  cs: { name: 'cubique simple', sites: [], z: 1, coord: 6, r: 0.5 },
  cc: { name: 'cubique centré', sites: [[0.5, 0.5, 0.5]], z: 2, coord: 8, r: Math.sqrt(3) / 4 },
  cfc: {
    name: 'cubique à faces centrées',
    sites: [
      [0.5, 0.5, 0],
      [0.5, 0.5, 1],
      [0.5, 0, 0.5],
      [0.5, 1, 0.5],
      [0, 0.5, 0.5],
      [1, 0.5, 0.5]
    ],
    z: 4,
    coord: 12,
    r: Math.sqrt(2) / 4
  }
};
const CORNERS: Vec3[] = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z): Vec3 => [x, y, z])));
const EDGES: [number, number][] = [];
for (let i = 0; i < 8; i++)
  for (let j = i + 1; j < 8; j++) {
    const a = CORNERS[i] ?? [0, 0, 0];
    const b = CORNERS[j] ?? [0, 0, 0];
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) === 1) EDGES.push([i, j]);
  }

/** Compacité d'une maille cubique : volume des atomes propres / volume de la maille. */
export const compacite = (z: number, r: number): number => (z * 4 * Math.PI * r ** 3) / 3;

function cristal(src: string, compact: boolean): Scene3 {
  const key = src
    .toLowerCase()
    .replace(/[\s.]+/g, '')
    .replace(/^cubique(simple)?$/, 'cs')
    .replace(/^cubiquecentre$|^cubiquecentré$/, 'cc')
    .replace(/^cubiqueafacescentrees$|^cubiqueàfacescentrées$/, 'cfc');
  const S = 2.4; // arête affichée
  const objects: Obj3[] = [];
  for (const [i, j] of EDGES)
    objects.push({
      t: 'line',
      pts: [v3.mul(CORNERS[i] ?? [0, 0, 0], S), v3.mul(CORNERS[j] ?? [0, 0, 0], S)],
      color: 'ink'
    });
  if (key === 'nacl') {
    // Cl⁻ sur un réseau cfc, Na⁺ au centre et aux milieux des arêtes (sites octaédriques)
    const cl = [...CORNERS, ...(CRISTAUX.cfc?.sites ?? [])];
    const na: Vec3[] = [[0.5, 0.5, 0.5]];
    for (const [i, j] of EDGES) na.push(v3.mul(v3.add(CORNERS[i] ?? [0, 0, 0], CORNERS[j] ?? [0, 0, 0]), 0.5));
    const rc = compact ? 0.3 : 0.17;
    for (const p of cl) objects.push({ t: 'sphere', c: v3.mul(p, S), r: rc * S, color: 'Cl', label: 'Cl⁻' });
    for (const p of na)
      objects.push({ t: 'sphere', c: v3.mul(p, S), r: (compact ? 0.2 : 0.11) * S, color: 'Na', label: 'Na⁺' });
    return {
      kind: 'cristal',
      title: 'Maille du chlorure de sodium',
      objects,
      notes: [
        '\\text{Chlorure de sodium : 4 ions } \\mathrm{Cl^-} \\text{ et 4 ions } \\mathrm{Na^+} \\text{ par maille, coordinence 6/6}'
      ],
      view: 'perspective',
      labels: false
    };
  }
  const c = CRISTAUX[key];
  if (!c) throw new Scene3Error(`Cristal « ${src} » inconnu : cs (cubique simple), cc (cubique centré), cfc, nacl.`);
  const rr = compact ? c.r : 0.12;
  for (const p of [...CORNERS, ...c.sites]) objects.push({ t: 'sphere', c: v3.mul(p, S), r: rr * S, color: 'pen2' });
  const C = compacite(c.z, c.r);
  return {
    kind: 'cristal',
    title: `Maille ${c.name}`,
    objects,
    notes: [
      `\\text{Maille ${c.name} : } Z = ${c.z} \\text{ atomes par maille}\\qquad \\text{coordinence } ${c.coord}`,
      `\\text{compacité } C = \\dfrac{Z \\cdot \\frac{4}{3}\\pi r^3}{a^3} = ${fr(C, 2)}`
    ],
    view: 'perspective',
    labels: false
  };
}

/* ---------- ADN ---------- */

const PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
const BASE_COLOR: Record<string, string> = { A: '#e8483d', T: '#e9cf3a', G: '#4cbf5a', C: '#3f86e0' };

function adn(src: string): Scene3 {
  const seq = /^\d+$/.test(src.trim())
    ? 'ATGCGTACGTTAGCCATGCA'.repeat(4).slice(0, Math.max(4, Math.min(40, Number(src))))
    : src.toUpperCase().replace(/\s+/g, '');
  if (!/^[ACGT]{4,40}$/.test(seq)) throw new Scene3Error('ADN : de 4 à 40 bases A, C, G, T, ou un nombre de paires.');
  const R = 1;
  const rise = 0.34;
  const turn = (2 * Math.PI) / 10; // 10 paires de bases par tour
  const offset = (150 * Math.PI) / 180; // sillons majeur et mineur
  const s1: Vec3[] = [];
  const s2: Vec3[] = [];
  const objects: Obj3[] = [];
  [...seq].forEach((b, k) => {
    const a = k * turn;
    const y = k * rise - (seq.length * rise) / 2;
    const p1: Vec3 = [R * Math.cos(a), y, R * Math.sin(a)];
    const p2: Vec3 = [R * Math.cos(a + offset), y, R * Math.sin(a + offset)];
    s1.push(p1);
    s2.push(p2);
    const mid = v3.mul(v3.add(p1, p2), 0.5);
    objects.push({ t: 'cylinder', a: p1, b: mid, r: 0.07, color: BASE_COLOR[b] ?? 'ink' });
    objects.push({ t: 'cylinder', a: mid, b: p2, r: 0.07, color: BASE_COLOR[PAIR[b] ?? 'A'] ?? 'ink' });
  });
  const smoothen = (pts: Vec3[], phase: number): Vec3[] => {
    const out: Vec3[] = [];
    const n = (pts.length - 1) * 6;
    for (let i = 0; i <= n; i++) {
      const k = i / 6;
      const a = k * turn + phase;
      const y = k * rise - (seq.length * rise) / 2;
      out.push([R * Math.cos(a), y, R * Math.sin(a)]);
    }
    return out;
  };
  const b1 = smoothen(s1, 0);
  const b2 = smoothen(s2, offset);
  for (let i = 0; i + 1 < b1.length; i++) {
    objects.push({ t: 'cylinder', a: b1[i] ?? [0, 0, 0], b: b1[i + 1] ?? [0, 0, 0], r: 0.09, color: 'pen2' });
    objects.push({ t: 'cylinder', a: b2[i] ?? [0, 0, 0], b: b2[i + 1] ?? [0, 0, 0], r: 0.09, color: 'pen3' });
  }
  return {
    kind: 'adn',
    title: 'Double hélice d’ADN',
    objects,
    notes: [
      `\\text{${seq.length} paires de bases complémentaires : A–T et G–C}`,
      '\\text{10 paires de bases par tour d’hélice, soit 3,4 nm}'
    ],
    view: 'face',
    labels: false
  };
}

/* ---------- particule chargée dans un champ magnétique ---------- */

const num = (s: string | undefined, d: number, what: string): number => {
  if (s === undefined) return d;
  const v = Number(s.replace(',', '.'));
  if (!Number.isFinite(v)) throw new Scene3Error(`${what} : nombre attendu, « ${s} » reçu.`);
  return v;
};
function params(src: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of src.split(';')) {
    const m = /^\s*([^\s=:]+)\s*[=:]?\s*(\S+)\s*$/.exec(part);
    if (m) out.set((m[1] ?? '').toLowerCase(), m[2] ?? '');
    else if (part.trim()) throw new Scene3Error(`Paramètre « ${part.trim()} » : écrire « nom=valeur ».`);
  }
  return out;
}

function particule(src: string): Scene3 {
  const p = params(src);
  const m = num(p.get('m'), 1.67e-27, 'Masse');
  const q = num(p.get('q'), 1.6e-19, 'Charge');
  const v = num(p.get('v'), 1e6, 'Vitesse');
  const B = num(p.get('b'), 0.1, 'Champ');
  const ang = num(p.get('angle'), 90, 'Angle');
  if (m <= 0 || v <= 0 || B <= 0 || q === 0 || !(ang > 0 && ang <= 90))
    throw new Scene3Error('Particule : m, v, B > 0, q non nulle, angle entre (v⃗, B⃗) de 0 à 90°.');
  const a = (ang * Math.PI) / 180;
  const Rr = (m * v * Math.sin(a)) / (Math.abs(q) * B);
  const T = (2 * Math.PI * m) / (Math.abs(q) * B);
  const pas = v * Math.cos(a) * T;
  // schéma : rayon 1, pas à la même échelle (borné pour rester lisible)
  const k = 1 / Rr;
  const P = Math.min(2.5, pas * k);
  const turns = P > 0.05 ? 2 : 1;
  const pts: Vec3[] = [];
  const s = q > 0 ? -1 : 1; // sens de rotation autour de B (force q v ∧ B)
  for (let i = 0; i <= turns * 64; i++) {
    const th = (i / 64) * 2 * Math.PI;
    pts.push([Math.cos(s * th) - 1, (P * th) / (2 * Math.PI) - (turns * P) / 2, Math.sin(s * th)]);
  }
  const objects: Obj3[] = [];
  for (let i = 0; i + 1 < pts.length; i++)
    objects.push({ t: 'cylinder', a: pts[i] ?? [0, 0, 0], b: pts[i + 1] ?? [0, 0, 0], r: 0.035, color: 'pen3' });
  const h = Math.max(1.6, (turns * P) / 2 + 0.6);
  for (const [x, z] of [
    [-2.3, -1.2],
    [0.6, -1.2],
    [-2.3, 1.2],
    [0.6, 1.2]
  ])
    objects.push({
      t: 'arrow',
      a: [x ?? 0, -h, z ?? 0],
      b: [x ?? 0, h, z ?? 0],
      r: 0.03,
      color: 'pen2',
      ...(x === 0.6 && z === 1.2 ? { label: '\\vec B' } : {})
    });
  const p0 = pts[0] ?? [0, 0, 0];
  const p1 = pts[3] ?? [0, 0, 0];
  objects.push({ t: 'sphere', c: p0, r: 0.12, color: 'pen3', label: q > 0 ? '+' : '−' });
  objects.push({
    t: 'arrow',
    a: p0,
    b: v3.add(p0, v3.mul(v3.unit(v3.sub(p1, p0)), 0.9)),
    r: 0.04,
    color: 'ink',
    label: '\\vec v'
  });
  const e = (x: number): string => {
    const ex = Math.floor(Math.log10(Math.abs(x)));
    const mnt = x / 10 ** ex;
    return ex >= -2 && ex <= 3 ? fr(x, 3) : `${fr(mnt, 2)}\\times10^{${ex}}`;
  };
  const notes = [
    `R = \\dfrac{m v \\sin\\alpha}{|q| B} = ${e(Rr)}\\ \\text{m}\\qquad T = \\dfrac{2\\pi m}{|q| B} = ${e(T)}\\ \\text{s}`
  ];
  notes.push(
    ang === 90
      ? '\\text{Mouvement circulaire uniforme dans le plan perpendiculaire à } \\vec B'
      : `\\text{Hélice de pas } p = v\\cos\\alpha\\, T = ${e(pas)}\\ \\text{m}`
  );
  return {
    kind: 'particule',
    title: 'Particule chargée dans un champ magnétique uniforme',
    objects,
    notes,
    view: 'perspective',
    labels: true
  };
}

/* ---------- saisons ---------- */

function saisons(): Scene3 {
  const R = 4;
  const tilt = (23.4 * Math.PI) / 180;
  const axis: Vec3 = [Math.sin(tilt), Math.cos(tilt), 0];
  const orbit: Vec3[] = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * 2 * Math.PI;
    return [R * Math.cos(a), 0, R * Math.sin(a)];
  });
  const objects: Obj3[] = [
    { t: 'line', pts: orbit, closed: true, color: 'ink' },
    { t: 'sphere', c: [0, 0, 0], r: 0.9, color: '#f0b030', label: 'Soleil' }
  ];
  const names = ['solstice de juin', 'équinoxe de septembre', 'solstice de décembre', 'équinoxe de mars'];
  names.forEach((n, i) => {
    const a = Math.PI - (i * Math.PI) / 2;
    const c: Vec3 = [R * Math.cos(a), 0, R * Math.sin(a)];
    objects.push({ t: 'sphere', c, r: 0.35, color: '#3f86e0' });
    objects.push({
      t: 'cylinder',
      a: v3.sub(c, v3.mul(axis, 0.6)),
      b: v3.add(c, v3.mul(axis, 0.6)),
      r: 0.03,
      color: 'ink'
    });
    objects.push({ t: 'text', p: v3.add(c, [0, -0.75, 0]), text: n, color: 'pen2' });
  });
  return {
    kind: 'saisons',
    title: 'Les saisons',
    objects,
    notes: [
      '\\text{L’axe de rotation de la Terre garde une direction fixe,}',
      '\\text{incliné de } 23{,}4^\\circ \\text{ sur la perpendiculaire au plan de l’orbite.}'
    ],
    view: 'perspective',
    labels: true
  };
}

/* ---------- analyse du bloc ---------- */

const VIEWS: Record<string, View> = { face: 'face', dessus: 'dessus', profil: 'profil', perspective: 'perspective' };

export function parseScene3d(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): Scene3Item[] | null {
  const before = diag.length;
  const out: Scene3Item[] = [];
  let last: Scene3 | null = null;
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        out.push({ t: 'pause' });
        continue;
      }
      const m = /^([\wÀ-ÿ]+)\s*(?::\s*(.*))?$/.exec(t);
      const key = (m?.[1] ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const [val = '', opt = ''] = (m?.[2] ?? '').split('|').map((x) => x.trim());
      let scene: Scene3 | null = null;
      if (key === 'molecule') scene = molecule(val, /miroir|enantiomere|énantiomère/i.test(opt));
      else if (key === 'cristal') scene = cristal(val, /compact/i.test(opt));
      else if (key === 'adn') scene = adn(val || '20');
      else if (key === 'particule') scene = particule(val);
      else if (key === 'saisons') scene = saisons();
      else if (key === 'vue' || key === 'etiquettes' || key === 'titre') {
        if (!last)
          throw new Scene3Error(`« ${m?.[1] ?? key}: » suit une scène (molecule, cristal, adn, particule, saisons).`);
        if (key === 'titre') last.title = m?.[2]?.trim() ?? last.title;
        else if (key === 'etiquettes') last.labels = !/^(non|0|aucune)$/i.test(val);
        else {
          const v = VIEWS[val.toLowerCase()];
          if (!v) throw new Scene3Error('Vue : face, dessus, profil ou perspective.');
          last.view = v;
        }
        continue;
      } else
        throw new Scene3Error(
          `Ligne de scène 3D inconnue : « ${t} » (molecule, cristal, adn, particule, saisons, vue, etiquettes, titre, pause).`
        );
      last = scene;
      out.push({ t: 'scene3d', scene });
    } catch (e) {
      if (!(e instanceof Scene3Error)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  if (diag.length > before) return null;
  if (!out.some((i) => i.t === 'scene3d')) {
    diag.push({ line, severity: 'error', message: 'Bloc 3D vide : molecule, cristal, adn, particule ou saisons.' });
    return null;
  }
  return out;
}
