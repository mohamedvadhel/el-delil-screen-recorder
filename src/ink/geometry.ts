/** Géométrie des tracés : formes, boîtes englobantes, test de la gomme. TypeScript pur, sans DOM. */
import type { Stroke } from './model';

export type Vec = [number, number];

export interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Nombre de côtés du polygone qui approche une ellipse. */
const ELLIPSE_SEGMENTS = 64;

/** Pointe de flèche : longueur et demi-angle. */
export function arrowHead(a: Vec, b: Vec, w: number): [Vec, Vec] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const L = Math.min(len * 0.45, Math.max(0.022, w * 6));
  const ang = Math.atan2(dy, dx);
  const s = 0.5; // ≈ 28,6°
  return [
    [b[0] - L * Math.cos(ang - s), b[1] - L * Math.sin(ang - s)],
    [b[0] - L * Math.cos(ang + s), b[1] - L * Math.sin(ang + s)]
  ];
}

/**
 * Lignes brisées qui décrivent un tracé (le trait au stylo, ou le contour d'une forme).
 * Sert au rendu des formes et au test de la gomme.
 */
export function polylines(s: Stroke): Vec[][] {
  const p = s.pts;
  const a: Vec = [p[0]?.[0] ?? 0, p[0]?.[1] ?? 0];
  const last = p[p.length - 1];
  const b: Vec = [last?.[0] ?? a[0], last?.[1] ?? a[1]];
  switch (s.t) {
    case 'pen':
    case 'hl':
    case 'poly':
      return [p.map(([x, y]) => [x, y] as Vec)];
    case 'rect':
      return [
        [
          [a[0], a[1]],
          [b[0], a[1]],
          [b[0], b[1]],
          [a[0], b[1]],
          [a[0], a[1]]
        ]
      ];
    case 'ellipse': {
      const cx = (a[0] + b[0]) / 2;
      const cy = (a[1] + b[1]) / 2;
      const rx = Math.abs(b[0] - a[0]) / 2;
      const ry = Math.abs(b[1] - a[1]) / 2;
      const ring: Vec[] = [];
      for (let i = 0; i <= ELLIPSE_SEGMENTS; i++) {
        const t = (i / ELLIPSE_SEGMENTS) * Math.PI * 2;
        ring.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
      }
      return [ring];
    }
    case 'arrow': {
      const [l, r] = arrowHead(a, b, s.w);
      return [
        [a, b],
        [l, b, r]
      ];
    }
  }
}

/** Boîte englobante d'un tracé, épaisseur comprise. */
export function strokeBox(s: Stroke): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const line of polylines(s))
    for (const [x, y] of line) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  // le contour lissé peut dépasser un peu la ligne centrale : marge d'une épaisseur entière
  const m = s.w;
  return { minX: minX - m, minY: minY - m, maxX: maxX + m, maxY: maxY + m };
}

export const boxesIntersect = (a: Box, b: Box): boolean =>
  a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;

/** Distance d'un point à un segment. */
export function pointSegDist(p: Vec, a: Vec, b: Vec): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

const cross = (o: Vec, a: Vec, b: Vec): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Les segments [a, b] et [c, d] se coupent-ils (cas strict, suffisant ici) ? */
function segsCross(a: Vec, b: Vec, c: Vec, d: Vec): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Distance entre deux segments. */
export function segSegDist(a: Vec, b: Vec, c: Vec, d: Vec): number {
  if (segsCross(a, b, c, d)) return 0;
  return Math.min(pointSegDist(a, c, d), pointSegDist(b, c, d), pointSegDist(c, a, b), pointSegDist(d, a, b));
}

/** La gomme (rayon r) passée de a à b touche-t-elle le tracé ? */
export function hitStroke(s: Stroke, a: Vec, b: Vec, r: number): boolean {
  const lim = r + s.w / 2;
  for (const line of polylines(s)) {
    if (line.length === 1) {
      const p = line[0];
      if (p && pointSegDist(p, a, b) <= lim) return true;
      continue;
    }
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1];
      const q = line[i];
      if (p && q && segSegDist(a, b, p, q) <= lim) return true;
    }
  }
  return false;
}

/** Boîte du passage de la gomme de a à b. */
export function sweepBox(a: Vec, b: Vec, r: number): Box {
  return {
    minX: Math.min(a[0], b[0]) - r,
    minY: Math.min(a[1], b[1]) - r,
    maxX: Math.max(a[0], b[0]) + r,
    maxY: Math.max(a[1], b[1]) + r
  };
}

/**
 * Allège un trait : retire les points trop proches du précédent (moins de `min`),
 * en gardant toujours le premier et le dernier. Réduit la taille enregistrée sans changer le rendu.
 */
export function thin<T extends readonly number[]>(pts: readonly T[], min: number): T[] {
  if (pts.length <= 2) return pts.slice();
  const first = pts[0] as T;
  const out: T[] = [first];
  let last = first;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i] as T;
    if (Math.hypot((p[0] ?? 0) - (last[0] ?? 0), (p[1] ?? 0) - (last[1] ?? 0)) >= min) {
      out.push(p);
      last = p;
    }
  }
  out.push(pts[pts.length - 1] as T);
  return out;
}
