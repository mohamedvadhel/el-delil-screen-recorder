/**
 * Reconnaissance des formes dessinées à main levée : le trait est gardé immobile un instant à la
 * fin, et il devient une forme nette (trait droit, cercle, ellipse, rectangle, triangle).
 * TypeScript pur, sans DOM : tout se passe sur l'appareil.
 */
import type { Vec } from './geometry';

export interface Recognized {
  /** `ellipse` et `rect` : deux coins opposés (axes droits) ; `poly` : ligne brisée. */
  t: 'ellipse' | 'rect' | 'poly';
  kind: 'ligne' | 'cercle' | 'ellipse' | 'rectangle' | 'triangle' | 'quadrilatère';
  pts: Vec[];
}

const dist = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

function length(pts: readonly Vec[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1] as Vec, pts[i] as Vec);
  return l;
}

/** Points répartis à intervalles réguliers le long du trait (la vitesse ne pèse plus). */
export function resample(pts: readonly Vec[], n: number): Vec[] {
  const total = length(pts);
  const first = pts[0];
  if (!first || total === 0) return first ? [first] : [];
  const step = total / (n - 1);
  const out: Vec[] = [first];
  let acc = 0;
  for (let i = 1; i < pts.length && out.length < n; i++) {
    let a = pts[i - 1] as Vec;
    const b = pts[i] as Vec;
    let d = dist(a, b);
    while (d > 0 && acc + d >= step && out.length < n) {
      const t = (step - acc) / d;
      const q: Vec = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      out.push(q);
      a = q;
      d = dist(a, b);
      acc = 0;
    }
    acc += d;
  }
  const last = pts[pts.length - 1] as Vec;
  if (out.length < n) out.push(last);
  return out;
}

function perpDist(p: Vec, a: Vec, b: Vec): number {
  const l = dist(a, b);
  if (!l) return dist(p, a);
  return Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l;
}

/** Simplification de Ramer-Douglas-Peucker : les sommets d'une ligne brisée. */
export function simplify(pts: readonly Vec[], eps: number): Vec[] {
  if (pts.length < 3) return pts.slice();
  const a = pts[0] as Vec;
  const b = pts[pts.length - 1] as Vec;
  let best = -1;
  let far = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDist(pts[i] as Vec, a, b);
    if (d > far) {
      far = d;
      best = i;
    }
  }
  if (far <= eps || best < 0) return [a, b];
  return [...simplify(pts.slice(0, best + 1), eps).slice(0, -1), ...simplify(pts.slice(best), eps)];
}

const deg = (r: number): number => (r * 180) / Math.PI;
/** Écart (en degrés) entre un angle et le multiple de `step` le plus proche. */
const offGrid = (a: number, step: number): number => Math.abs(a - Math.round(a / step) * step);

function rotate(p: Vec, c: Vec, ang: number): Vec {
  const x = p[0] - c[0];
  const y = p[1] - c[1];
  const co = Math.cos(ang);
  const si = Math.sin(ang);
  return [c[0] + x * co - y * si, c[1] + x * si + y * co];
}

/** Trait droit : l'arrivée est aimantée à l'horizontale, à la verticale et aux diagonales. */
function line(a: Vec, b: Vec): Vec[] {
  const ang = deg(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const near = Math.round(ang / 45) * 45;
  if (Math.abs(ang - near) > 7) return [a, b];
  const l = dist(a, b);
  const r = (near * Math.PI) / 180;
  return [a, [a[0] + l * Math.cos(r), a[1] + l * Math.sin(r)]];
}

/** Axes principaux d'un nuage de points (angle du grand axe, en radians). */
function principalAngle(pts: readonly Vec[], c: Vec): number {
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    const dx = x - c[0];
    const dy = y - c[1];
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  return 0.5 * Math.atan2(2 * sxy, sxx - syy);
}

function ellipseFit(ring: readonly Vec[]): { c: Vec; rx: number; ry: number; ang: number; err: number } {
  const n = ring.length;
  const c0: Vec = [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  const ang = principalAngle(ring, c0);
  const local = ring.map((p) => rotate(p, c0, -ang));
  const xs = local.map((p) => p[0]);
  const ys = local.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const rx = (x1 - x0) / 2 || 1e-9;
  const ry = (y1 - y0) / 2 || 1e-9;
  const lc: Vec = [(x0 + x1) / 2, (y0 + y1) / 2];
  let err = 0;
  for (const [x, y] of local) err += Math.abs(Math.hypot((x - lc[0]) / rx, (y - lc[1]) / ry) - 1);
  return { c: rotate(lc, c0, ang), rx, ry, ang, err: err / n };
}

/**
 * Forme reconnue dans un trait (coordonnées de l'ancre), ou null s'il ne ressemble à aucune.
 * `minSize` : taille en dessous de laquelle on ne reconnaît rien (un point, une virgule).
 */
export function recognize(raw: readonly Vec[], minSize = 0.01): Recognized | null {
  if (raw.length < 3) return null;
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const D = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (D < minSize) return null;
  const pts = resample(raw, 96);
  const first = pts[0] as Vec;
  const last = pts[pts.length - 1] as Vec;
  const L = length(pts);
  const chord = dist(first, last);

  // trait ouvert, presque droit
  if (chord > 0.5 * D && L < 1.2 * chord) {
    const dev = Math.max(...pts.map((p) => perpDist(p, first, last)));
    if (dev < 0.08 * chord) return { t: 'poly', kind: 'ligne', pts: line(first, last) };
    return null;
  }

  // forme fermée : les deux bouts se rejoignent
  if (chord > 0.35 * D || L < 2 * D) return null;
  const ring = pts.slice(0, -1);

  // sommets : on part du point le plus éloigné du centre, pour ne pas couper un coin en deux
  const n = ring.length;
  const c: Vec = [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  let k0 = 0;
  ring.forEach((p, i) => {
    if (dist(p, c) > dist(ring[k0] as Vec, c)) k0 = i;
  });
  const loop = [...ring.slice(k0), ...ring.slice(0, k0), ring[k0] as Vec];
  const corners = simplify(loop, 0.06 * D).slice(0, -1);

  const fit = ellipseFit(ring);
  if (corners.length >= 5 && fit.err < 0.09) {
    const round = Math.abs(fit.rx - fit.ry) / Math.max(fit.rx, fit.ry) < 0.18;
    const kind = round ? 'cercle' : 'ellipse';
    const [rx, ry] = round ? [(fit.rx + fit.ry) / 2, (fit.rx + fit.ry) / 2] : [fit.rx, fit.ry];
    const a = deg(fit.ang);
    // axes droits : forme `ellipse` (deux coins) ; sinon contour tourné
    if (round || offGrid(a, 90) < 8) {
      const swap = !round && Math.abs(offGrid(a - 90, 180)) < 8;
      const [hx, hy] = swap ? [ry, rx] : [rx, ry];
      return {
        t: 'ellipse',
        kind,
        pts: [
          [fit.c[0] - hx, fit.c[1] - hy],
          [fit.c[0] + hx, fit.c[1] + hy]
        ]
      };
    }
    const out: Vec[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      out.push(rotate([fit.c[0] + rx * Math.cos(t), fit.c[1] + ry * Math.sin(t)], fit.c, fit.ang));
    }
    return { t: 'poly', kind, pts: out };
  }

  if (corners.length === 3) return { t: 'poly', kind: 'triangle', pts: [...corners, corners[0] as Vec] };
  if (corners.length === 4) {
    const angles = corners.map((p, i) => {
      const a = corners[(i + 3) % 4] as Vec;
      const b = corners[(i + 1) % 4] as Vec;
      const v1: Vec = [a[0] - p[0], a[1] - p[1]];
      const v2: Vec = [b[0] - p[0], b[1] - p[1]];
      return deg(Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)));
    });
    if (angles.every((a) => Math.abs(a - 90) < 16)) {
      const p0 = corners[0] as Vec;
      const p1 = corners[1] as Vec;
      const edge = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const tilt = deg(edge);
      if (offGrid(tilt, 90) < 8) {
        const cx = corners.map((p) => p[0]);
        const cy = corners.map((p) => p[1]);
        return {
          t: 'rect',
          kind: 'rectangle',
          pts: [
            [Math.min(...cx), Math.min(...cy)],
            [Math.max(...cx), Math.max(...cy)]
          ]
        };
      }
      // rectangle tourné : angles droits, côtés parallèles
      const local = corners.map((p) => rotate(p, c, -edge));
      const lx = local.map((p) => p[0]);
      const ly = local.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...lx), Math.max(...lx), Math.min(...ly), Math.max(...ly)];
      const box: Vec[] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ].map((p) => rotate(p as Vec, c, edge));
      return { t: 'poly', kind: 'rectangle', pts: [...box, box[0] as Vec] };
    }
    return { t: 'poly', kind: 'quadrilatère', pts: [...corners, corners[0] as Vec] };
  }
  return null;
}
