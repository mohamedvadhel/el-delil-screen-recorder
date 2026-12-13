/**
 * Figures de géométrie (bloc @figure) : analyse des constructions et calcul de la figure.
 * Chaque ligne crée des points (coordonnées, milieu, intersection, projeté, symétrique, rotation, point sur un objet)
 * ou trace un objet (segment, droite, demi-droite, polygone, cercle, parallèle, perpendiculaire, médiatrice,
 * bissectrice) ou un codage (angle, angle droit, longueurs égales, longueur écrite).
 * TypeScript pur, sans DOM : le rendu (src/render/figure.ts) ne fait que dessiner les éléments calculés ici.
 */
import { evalConst, ExprError } from './expr';
import type { Diagnostic, FigColor, FigItem, FigPt, FigureData } from './types';

type Pt = FigPt;
type LineKind = 'droite' | 'segment' | 'demi';
export type Obj = { k: 'line'; a: Pt; b: Pt; kind: LineKind } | { k: 'circle'; c: Pt; r: number };
type Draft =
  | Exclude<FigItem, { t: 'path' }>
  | { t: 'path'; pts: Pt[]; closed: boolean; color: FigColor; dashed: boolean; label?: string }
  | { t: 'line'; a: Pt; b: Pt; kind: LineKind; color: FigColor; dashed: boolean; label?: string };

/** Au plus : objets d'une figure (garde le rendu léger). */
export const FIGURE_LIMIT = 120;

const EPS = 1e-9;
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const mul = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];
const dot = (p: Pt, q: Pt): number => p[0] * q[0] + p[1] * q[1];
const cross = (p: Pt, q: Pt): number => p[0] * q[1] - p[1] * q[0];
const len = (p: Pt): number => Math.hypot(p[0], p[1]);
const unit = (p: Pt): Pt => {
  const l = len(p);
  return l > EPS ? [p[0] / l, p[1] / l] : [1, 0];
};
const rot = (p: Pt, a: number): Pt => [
  p[0] * Math.cos(a) - p[1] * Math.sin(a),
  p[0] * Math.sin(a) + p[1] * Math.cos(a)
];
const near = (p: Pt, q: Pt): boolean => len(sub(p, q)) < 1e-7;

/** Intersections de deux objets, rangées dans un ordre stable. */
export function intersect(u: Obj, v: Obj): Pt[] {
  if (u.k === 'line' && v.k === 'line') {
    const d1 = sub(u.b, u.a);
    const d2 = sub(v.b, v.a);
    const den = cross(d1, d2);
    if (Math.abs(den) < EPS) return [];
    return [add(u.a, mul(d1, cross(sub(v.a, u.a), d2) / den))];
  }
  if (u.k === 'circle' && v.k === 'line') return intersect(v, u);
  if (u.k === 'line' && v.k === 'circle') {
    // dans le sens de la droite (de son premier point vers le second)
    const d = unit(sub(u.b, u.a));
    const f = sub(u.a, v.c);
    const b = dot(f, d);
    const disc = b * b - (dot(f, f) - v.r * v.r);
    if (disc < -EPS) return [];
    const s = Math.sqrt(Math.max(0, disc));
    const out = [add(u.a, mul(d, -b - s)), add(u.a, mul(d, -b + s))];
    return s < 1e-7 ? out.slice(0, 1) : out;
  }
  if (u.k === 'circle' && v.k === 'circle') {
    const d = sub(v.c, u.c);
    const D = len(d);
    if (D < EPS || D > u.r + v.r + 1e-7 || D < Math.abs(u.r - v.r) - 1e-7) return [];
    const a = (u.r * u.r - v.r * v.r + D * D) / (2 * D);
    const h = Math.sqrt(Math.max(0, u.r * u.r - a * a));
    const m = add(u.c, mul(d, a / D));
    const n: Pt = [-d[1] / D, d[0] / D];
    // d'abord le point à gauche du trajet du premier centre vers le second
    const out = [add(m, mul(n, h)), sub(m, mul(n, h))];
    return h < 1e-7 ? out.slice(0, 1) : out;
  }
  return [];
}

/** Projeté orthogonal de p sur la droite (ab). */
export function project(p: Pt, a: Pt, b: Pt): Pt {
  const d = sub(b, a);
  return add(a, mul(d, dot(sub(p, a), d) / Math.max(EPS, dot(d, d))));
}

/** Centre du cercle passant par trois points (null s'ils sont alignés). */
export function circumcenter(a: Pt, b: Pt, c: Pt): Pt | null {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < EPS) return null;
  const sa = dot(a, a);
  const sb = dot(b, b);
  const sc = dot(c, c);
  return [
    (sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d,
    (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d
  ];
}

/** Partie visible d'une droite, d'une demi-droite ou d'un segment dans le cadre (Liang–Barsky). */
export function clip(a: Pt, b: Pt, kind: LineKind, box: [number, number, number, number]): [Pt, Pt] | null {
  const [x0, x1, y0, y1] = box;
  const d = sub(b, a);
  let lo = kind === 'droite' ? -Infinity : 0;
  let hi = kind === 'segment' ? 1 : Infinity;
  const edges: [number, number][] = [
    [-d[0], a[0] - x0],
    [d[0], x1 - a[0]],
    [-d[1], a[1] - y0],
    [d[1], y1 - a[1]]
  ];
  for (const [p, q] of edges) {
    if (Math.abs(p) < EPS) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) lo = Math.max(lo, t);
    else hi = Math.min(hi, t);
  }
  if (!(lo <= hi) || !Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  return [add(a, mul(d, lo)), add(a, mul(d, hi))];
}

/* ---------- lecture des lignes ---------- */

const POINT = /^[A-Z][0-9]*'*$/;
const STOP = new Set([
  'de',
  'du',
  'des',
  'la',
  'le',
  'l',
  'à',
  'a',
  'au',
  'par',
  'et',
  'sur',
  'angle',
  'passant',
  'qui',
  'passe',
  'autour',
  'centre',
  'rayon',
  'diametre',
  'diamètre',
  'circonscrit',
  'au',
  'triangle',
  'avec'
]);

type Tok =
  | { t: 'pt'; v: string }
  | { t: 'name'; v: string }
  | { t: 'num'; v: number }
  | { t: 'word'; v: string }
  | { t: 'ref'; kind: LineKind; a: string; b: string }
  | { t: 'obj'; v: string };

/** Noms de points collés (« ABC », « A'B ») ou séparés par des espaces. */
function pointNames(s: string): string[] | null {
  const out = s.replace(/\s+/g, '').match(/[A-Z][0-9]*'*/g) ?? [];
  return out.join('') === s.replace(/\s+/g, '') ? out : null;
}

function tokens(s: string): Tok[] {
  const out: Tok[] = [];
  const re = /\[([^\][()]+)([\])])|\(([^()]+)\)|\[([^\][()]+)\)|(-?\d+(?:[.,]\d+)?)|([\p{L}_][\p{L}\d_]*'*)|(\S)/gu;
  for (const m of s.replace(/(^|\s)[ldLD][’']/g, '$1').matchAll(re)) {
    const inner = m[1] ?? m[4];
    if (inner !== undefined) {
      const p = pointNames(inner);
      const kind: LineKind = m[4] !== undefined || m[2] === ')' ? 'demi' : 'segment';
      if (!p || p.length !== 2) throw new ExprError(`« ${m[0]} » : il faut deux points, par exemple [AB]`);
      out.push({ t: 'ref', kind, a: p[0] ?? '', b: p[1] ?? '' });
    } else if (m[3] !== undefined) {
      const p = pointNames(m[3]);
      if (p && p.length === 2) out.push({ t: 'ref', kind: 'droite', a: p[0] ?? '', b: p[1] ?? '' });
      else if (/^[a-z]\w*'*$/i.test(m[3].trim())) out.push({ t: 'obj', v: m[3].trim() });
      else throw new ExprError(`« ${m[0]} » non compris : écris (AB) ou le nom d'une droite`);
    } else if (m[5] !== undefined) out.push({ t: 'num', v: Number(m[5].replace(',', '.')) });
    else if (m[6] !== undefined) {
      const w = m[6];
      if (POINT.test(w)) out.push({ t: 'pt', v: w });
      else if (STOP.has(w.toLowerCase())) out.push({ t: 'word', v: w.toLowerCase() });
      else {
        // points collés : « ABC » pour un polygone ou un angle
        const p = /^[A-Z]/.test(w) ? pointNames(w) : null;
        if (p && p.length > 1) for (const v of p) out.push({ t: 'pt', v });
        else out.push({ t: 'name', v: w });
      }
    } else if (m[7] !== undefined && m[7] !== '=' && m[7] !== ',' && m[7] !== ';')
      throw new ExprError(`caractère « ${m[7]} » inattendu`);
  }
  return out;
}

interface Opts {
  color: FigColor;
  dashed: boolean;
  hidden: boolean;
  right: boolean;
  other: boolean;
  n: number;
  label?: string;
}

function options(parts: string[], color: FigColor): Opts {
  const o: Opts = { color, dashed: false, hidden: false, right: false, other: false, n: 1 };
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if (/^[123]$/.test(p)) o.color = Number(p) as FigColor;
    else if (/^pointill/i.test(p)) o.dashed = true;
    else if (/^(cach|invisible)/i.test(p)) o.hidden = true;
    else if (/^droit$/i.test(p)) o.right = true;
    else if (/^autre$/i.test(p)) o.other = true;
    else if (/^(double|x2|2 traits)$/i.test(p)) o.n = 2;
    else if (/^(triple|x3|3 traits)$/i.test(p)) o.n = 3;
    else o.label = p;
  }
  return o;
}

const KINDS =
  'point, milieu, intersection, projete, symetrique, rotation, segment, droite, demi-droite, polygone, cercle, ' +
  'parallele, perpendiculaire, mediatrice, bissectrice, angle, codage, longueur, cadre, repere, grille, pause';

function norm(k: string): string {
  return k
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\s_]+/g, '-');
}

/** Analyse un bloc @figure (lignes entre « @figure » et « @fin »). */
export function parseFigure(
  lines: readonly { text: string; line: number }[],
  start: number,
  diag: Diagnostic[]
): FigureData {
  const pts = new Map<string, Pt>();
  const objs = new Map<string, Obj>();
  const drafts: Draft[] = [];
  let box: [number, number, number, number] | null = null;
  let grid = false;
  let axes = false;

  const P = (n: string): Pt => {
    const p = pts.get(n);
    if (!p) throw new ExprError(`point ${n} inconnu (définis-le avant de l'utiliser)`);
    return p;
  };
  const objOf = (t: Tok): Obj => {
    if (t.t === 'ref') return { k: 'line', a: P(t.a), b: P(t.b), kind: t.kind };
    if (t.t === 'obj' || t.t === 'name') {
      const o = objs.get(t.v);
      if (!o)
        throw new ExprError(`objet « ${t.v} » inconnu (donne-lui un nom quand tu le crées : « droite: d = (AB) »)`);
      return o;
    }
    throw new ExprError('il manque une droite, un segment ou un cercle');
  };
  const lineOf = (t: Tok | undefined): { a: Pt; b: Pt } => {
    if (!t) throw new ExprError('il manque une droite, par exemple (AB)');
    const o = objOf(t);
    if (o.k !== 'line') throw new ExprError('il faut une droite, pas un cercle');
    return o;
  };
  const setPoint = (n: string, p: Pt, o: Opts): void => {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) throw new ExprError(`le point ${n} n'existe pas`);
    pts.set(n, p);
    if (!o.hidden) drafts.push({ t: 'point', x: p[0], y: p[1], label: o.label ?? n, color: o.color, dir: [0, 0] });
  };
  const name = (o: Obj, n: string | undefined): void => {
    if (n) objs.set(n, o);
  };
  const drawLine = (a: Pt, b: Pt, kind: LineKind, o: Opts): void => {
    if (near(a, b)) throw new ExprError('les deux points sont confondus');
    if (!o.hidden)
      drafts.push({ t: 'line', a, b, kind, color: o.color, dashed: o.dashed, ...(o.label ? { label: o.label } : {}) });
  };

  for (const { text, line } of lines) {
    const l = text.trim();
    if (!l || l.startsWith('%')) continue;
    if (/^pause$/i.test(l)) {
      drafts.push({ t: 'pause' });
      continue;
    }
    const m = /^([\p{L} _-]+?)\s*:\s*(.*)$/u.exec(l);
    if (!m) {
      diag.push({ line, severity: 'error', message: `Figure : ligne « ${l} » non comprise.` });
      continue;
    }
    const k = norm(m[1] ?? '');
    const [body = '', ...rest] = (m[2] ?? '').split('|');
    try {
      if (drafts.length >= FIGURE_LIMIT) throw new ExprError(`au plus ${FIGURE_LIMIT} éléments par figure`);
      if (k === 'cadre' || k === 'x' || k === 'y') {
        const a = body.split(';').map((s) => evalConst(s.trim()));
        const ok = (lo?: number, hi?: number): boolean => lo !== undefined && hi !== undefined && hi > lo;
        if (k === 'cadre' && a.length === 4 && ok(a[0], a[1]) && ok(a[2], a[3]))
          box = [a[0] ?? 0, a[1] ?? 1, a[2] ?? 0, a[3] ?? 1];
        else if (k !== 'cadre' && a.length === 2 && ok(a[0], a[1])) {
          const b: [number, number, number, number] = box ?? [0, 1, 0, 1];
          box = k === 'x' ? [a[0] ?? 0, a[1] ?? 1, b[2], b[3]] : [b[0], b[1], a[0] ?? 0, a[1] ?? 1];
        } else throw new ExprError('cadre : écris « cadre: xmin ; xmax ; ymin ; ymax »');
        continue;
      }
      if (k === 'repere') {
        axes = !/^(non|no|0)$/i.test(body.trim());
        grid = grid || axes;
        continue;
      }
      if (k === 'grille' || k === 'quadrillage') {
        grid = !/^(non|no|0)$/i.test(body.trim());
        continue;
      }
      const o = options(rest, k === 'point' || k === 'polygone' || k === 'segment' ? 1 : 2);
      if (k === 'point') {
        // point: A(2 ; 3) — point: A = 2 ; 3 — point: M sur c 40 — point: M sur [AB] 0.3
        const c = /^([A-Z][0-9]*'*)\s*(?:=\s*)?\(?\s*([^()]*?(?:\([^()]*\)[^()]*?)*)\s*\)?$/.exec(body.trim());
        const sur = /^([A-Z][0-9]*'*)\s+sur\s+(.+)$/i.exec(body.trim());
        if (sur) {
          const t = tokens(sur[2] ?? '');
          const ob = objOf(t[0] ?? { t: 'word', v: '' });
          const num = t.find((x) => x.t === 'num');
          const v = num?.t === 'num' ? num.v : ob.k === 'circle' ? 60 : 0.5;
          const p: Pt =
            ob.k === 'circle'
              ? add(ob.c, mul([Math.cos((v * Math.PI) / 180), Math.sin((v * Math.PI) / 180)], ob.r))
              : add(ob.a, mul(sub(ob.b, ob.a), v));
          setPoint(sur[1] ?? '', p, o);
        } else if (c && c[2]) {
          const a = c[2].split(';').map((s) => evalConst(s.trim()));
          if (a.length !== 2) throw new ExprError('point : écris « point: A(2 ; 3) »');
          setPoint(c[1] ?? '', [a[0] ?? 0, a[1] ?? 0], o);
        } else throw new ExprError('point : écris « point: A(2 ; 3) » ou « point: M sur c 40 »');
        continue;
      }
      const t = tokens(body);
      const ptsT = t.filter((x): x is { t: 'pt'; v: string } => x.t === 'pt').map((x) => x.v);
      const refs = t.filter((x) => x.t === 'ref' || x.t === 'obj' || (x.t === 'name' && objs.has(x.v)));
      // nom donné à l'objet créé : « d = (AB) » ou premier mot qui n'est pas un point ni un objet connu
      const own = t.find((x): x is { t: 'name'; v: string } => x.t === 'name' && !objs.has(x.v))?.v;
      const nums = t.filter((x): x is { t: 'num'; v: number } => x.t === 'num').map((x) => x.v);

      switch (k) {
        case 'milieu': {
          const [n, ...src] = ptsT;
          const r = refs[0];
          const [a, b] =
            r?.t === 'ref' ? [P(r.a), P(r.b)] : src.length === 2 ? [P(src[0] ?? ''), P(src[1] ?? '')] : [null, null];
          if (!n || !a || !b) throw new ExprError('milieu : écris « milieu: I de [AB] »');
          setPoint(n, mul(add(a, b), 0.5), o);
          break;
        }
        case 'intersection': {
          const [u, v] = refs;
          if (!u || !v || !ptsT.length) throw new ExprError('intersection : écris « intersection: M de (AB) et (CD) »');
          const sol = intersect(objOf(u), objOf(v));
          const names = ptsT;
          if (sol.length < names.length + (o.other ? 1 : 0))
            throw new ExprError(sol.length ? 'un seul point d’intersection' : 'ces objets ne se coupent pas');
          names.forEach((n, i) => setPoint(n, sol[i + (o.other ? 1 : 0)] ?? [NaN, NaN], o));
          break;
        }
        case 'projete': {
          const [n, src] = ptsT;
          const ln = lineOf(refs[0]);
          if (!n || !src) throw new ExprError('projeté : écris « projete: H de A sur (BC) »');
          setPoint(n, project(P(src), ln.a, ln.b), o);
          break;
        }
        case 'symetrique': {
          const [n, src, c] = ptsT;
          if (!n || !src) throw new ExprError("symétrique : écris « symetrique: A' de A par O » ou « par (d) »");
          const p = P(src);
          if (c) setPoint(n, sub(mul(P(c), 2), p), o);
          else {
            const ln = lineOf(refs[0]);
            setPoint(n, sub(mul(project(p, ln.a, ln.b), 2), p), o);
          }
          break;
        }
        case 'rotation': {
          const [n, src, c] = ptsT;
          const ang = nums[0];
          if (!n || !src || !c || ang === undefined)
            throw new ExprError("rotation : écris « rotation: B' de B autour de O 60 » (angle en degrés)");
          setPoint(n, add(P(c), rot(sub(P(src), P(c)), (ang * Math.PI) / 180)), o);
          break;
        }
        case 'segment':
        case 'droite':
        case 'demi-droite': {
          const kind: LineKind = k === 'segment' ? 'segment' : k === 'droite' ? 'droite' : 'demi';
          const list = refs.filter((x): x is Extract<Tok, { t: 'ref' }> => x.t === 'ref');
          if (!list.length && ptsT.length === 2) list.push({ t: 'ref', kind, a: ptsT[0] ?? '', b: ptsT[1] ?? '' });
          if (!list.length)
            throw new ExprError(`${k} : écris par exemple « ${k}: ${k === 'segment' ? '[AB]' : '(AB)'} »`);
          for (const r of list) {
            const a = P(r.a);
            const b = P(r.b);
            drawLine(a, b, kind, o);
            name({ k: 'line', a, b, kind }, own);
          }
          break;
        }
        case 'polygone':
        case 'triangle':
        case 'quadrilatere': {
          if (ptsT.length < 2) throw new ExprError('polygone : écris « polygone: A B C »');
          const p = ptsT.map(P);
          if (!o.hidden)
            drafts.push({
              t: 'path',
              pts: p,
              closed: ptsT.length > 2,
              color: o.color,
              dashed: o.dashed,
              ...(o.label ? { label: o.label } : {})
            });
          break;
        }
        case 'cercle': {
          // cercle: c de centre O passant par A — de centre O rayon 3 — de diamètre [AB] — circonscrit à ABC
          const words = new Set(t.filter((x) => x.t === 'word').map((x) => x.v));
          let c: Pt;
          let r: number;
          let from: Pt | null = null;
          const diam = t.find((x) => x.t === 'ref');
          if (words.has('circonscrit') && ptsT.length >= 3) {
            const [a, b, d] = ptsT.map(P);
            const cc = a && b && d ? circumcenter(a, b, d) : null;
            if (!cc || !a) throw new ExprError('les trois points sont alignés');
            c = cc;
            r = len(sub(a, cc));
            from = a;
          } else if ((words.has('diametre') || words.has('diamètre')) && diam?.t === 'ref') {
            const a = P(diam.a);
            const b = P(diam.b);
            c = mul(add(a, b), 0.5);
            r = len(sub(a, b)) / 2;
            from = a;
          } else if (ptsT[0] && (ptsT[1] || nums[0] !== undefined)) {
            c = P(ptsT[0]);
            if (ptsT[1]) {
              from = P(ptsT[1]);
              r = len(sub(from, c));
            } else r = nums[0] ?? 1;
          } else
            throw new ExprError('cercle : écris « cercle: c de centre O passant par A » ou « de centre O rayon 3 »');
          if (!(r > EPS)) throw new ExprError('rayon nul');
          name({ k: 'circle', c, r }, own);
          if (!o.hidden)
            drafts.push({
              t: 'circle',
              cx: c[0],
              cy: c[1],
              r,
              start: from ? Math.atan2(from[1] - c[1], from[0] - c[0]) : 0,
              color: o.color,
              dashed: o.dashed,
              ...(o.label ? { label: o.label } : {})
            });
          break;
        }
        case 'parallele':
        case 'perpendiculaire': {
          const ln = lineOf(refs[0]);
          const through = ptsT[0];
          if (!through) throw new ExprError(`${k} : écris « ${k}: d à (BC) par A »`);
          const p = P(through);
          const d = sub(ln.b, ln.a);
          const dir: Pt = k === 'parallele' ? d : [-d[1], d[0]];
          const b = add(p, dir);
          drawLine(p, b, 'droite', o);
          name({ k: 'line', a: p, b, kind: 'droite' }, own);
          break;
        }
        case 'mediatrice': {
          const r = refs[0];
          const [a, b] = r?.t === 'ref' ? [P(r.a), P(r.b)] : [ptsT[0] && P(ptsT[0]), ptsT[1] && P(ptsT[1])];
          if (!a || !b) throw new ExprError('médiatrice : écris « mediatrice: m de [AB] »');
          const mid = mul(add(a, b), 0.5);
          const d = sub(b, a);
          const q = add(mid, [-d[1], d[0]]);
          drawLine(mid, q, 'droite', o);
          name({ k: 'line', a: mid, b: q, kind: 'droite' }, own);
          break;
        }
        case 'bissectrice': {
          const [b, a, c] = ptsT.map(P);
          if (!a || !b || !c) throw new ExprError('bissectrice : écris « bissectrice: b de l’angle B A C »');
          const dir = add(unit(sub(b, a)), unit(sub(c, a)));
          const q = add(a, len(dir) > EPS ? dir : rot(unit(sub(b, a)), Math.PI / 2));
          drawLine(a, q, 'demi', o);
          name({ k: 'line', a, b: q, kind: 'demi' }, own);
          break;
        }
        case 'angle': {
          const [b, a, c] = ptsT.map(P);
          if (!a || !b || !c) throw new ExprError('angle : écris « angle: B A C » (sommet au milieu)');
          const u = unit(sub(b, a));
          const v = unit(sub(c, a));
          if (!o.hidden)
            drafts.push({
              t: 'angle',
              x: a[0],
              y: a[1],
              u,
              v,
              right: o.right,
              arcs: o.n,
              color: o.color,
              ...(o.label ? { label: o.label } : {})
            });
          break;
        }
        case 'codage': {
          const segs = refs
            .filter((x): x is Extract<Tok, { t: 'ref' }> => x.t === 'ref')
            .map((r): [Pt, Pt] => [P(r.a), P(r.b)]);
          if (!segs.length) throw new ExprError('codage : écris « codage: [AI] [IB] »');
          if (!o.hidden) drafts.push({ t: 'marks', segs, n: o.n, color: o.color });
          break;
        }
        case 'longueur': {
          const r = refs.find((x) => x.t === 'ref');
          if (r?.t !== 'ref' || !o.label) throw new ExprError('longueur : écris « longueur: [AB] | 5 cm »');
          const a = P(r.a);
          const b = P(r.b);
          drafts.push({
            t: 'text',
            x: (a[0] + b[0]) / 2,
            y: (a[1] + b[1]) / 2,
            dir: [0, 0],
            label: o.label,
            color: o.color
          });
          break;
        }
        default:
          throw new ExprError(`type de ligne « ${m[1]} » inconnu (${KINDS})`);
      }
    } catch (e) {
      diag.push({ line, severity: 'error', message: `Figure : ${e instanceof Error ? e.message : String(e)}.` });
    }
  }
  return finish(drafts, [...pts.values()], box, grid, axes, start);
}

/** Cadre, droites coupées au cadre, position des étiquettes (à l'opposé du centre de la figure). */
function finish(
  drafts: Draft[],
  all: Pt[],
  given: [number, number, number, number] | null,
  grid: boolean,
  axes: boolean,
  line: number
): FigureData {
  let box = given;
  if (!box) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const p of all) {
      xs.push(p[0]);
      ys.push(p[1]);
    }
    for (const d of drafts)
      if (d.t === 'circle') {
        xs.push(d.cx - d.r, d.cx + d.r);
        ys.push(d.cy - d.r, d.cy + d.r);
      }
    if (!xs.length) {
      xs.push(0, 1);
      ys.push(0, 1);
    }
    let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const m = Math.max(1, 0.12 * Math.max(x1 - x0, y1 - y0));
    [x0, x1, y0, y1] = [x0 - m, x1 + m, y0 - m, y1 + m];
    // proportions raisonnables à l'écran (repère orthonormé : on élargit, on ne déforme jamais)
    const w = x1 - x0;
    const h = y1 - y0;
    if (h < 0.4 * w) {
      const e = (0.4 * w - h) / 2;
      [y0, y1] = [y0 - e, y1 + e];
    } else if (h > w) {
      const e = (h - w) / 2;
      [x0, x1] = [x0 - e, x1 + e];
    }
    box = [x0, x1, y0, y1];
  }
  const c: Pt = all.length
    ? mul(
        all.reduce((s, p) => add(s, p), [0, 0] as Pt),
        1 / all.length
      )
    : [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  const items: FigItem[] = [];
  for (const d of drafts) {
    if (d.t === 'line') {
      const seg = clip(d.a, d.b, d.kind, box);
      if (!seg) continue;
      items.push({
        t: 'path',
        pts: seg,
        closed: false,
        color: d.color,
        dashed: d.dashed,
        ...(d.label ? { label: d.label } : {})
      });
    } else if (d.t === 'point' || d.t === 'text') {
      const away = sub([d.x, d.y], c);
      items.push({ ...d, dir: len(away) > 1e-6 ? unit(away) : [0.6, 0.8] });
    } else items.push(d);
  }
  return { t: 'figure', line, x: [box[0], box[1]], y: [box[2], box[3]], grid, axes, items };
}
