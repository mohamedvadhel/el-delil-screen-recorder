/**
 * Instruments de géométrie posés sur le tableau (règle, équerre, rapporteur, compas) :
 * bords qui guident le stylo, aimantation sur les points, arcs du compas.
 * TypeScript pur, sans DOM : coordonnées en pixels CSS de l'écran (comme les événements du stylet).
 */
import type { Vec } from './geometry';

export type InstrumentKind = 'regle' | 'equerre' | 'rapporteur' | 'compas';

export interface Instrument {
  k: InstrumentKind;
  /** Origine : bord gauche de la règle, angle droit de l'équerre, centre du rapporteur, pointe du compas. */
  x: number;
  y: number;
  /** Orientation en degrés (sens horaire à l'écran) ; pour le compas, direction de la mine. */
  a: number;
  /** Écartement du compas, en pixels. */
  r: number;
}

/** Bord qui guide le stylo : segment, ou arc de cercle (angles en radians, sens de l'écran). */
export type Edge = { k: 'line'; a: Vec; b: Vec } | { k: 'arc'; c: Vec; r: number; a0: number; a1: number };

/** Un carreau du fond quadrillé, en pixels : unité des graduations. */
export const UNIT = 32;
export const RULER = { len: 16 * UNIT, h: 64 };
export const SQUARE = { a: 10 * UNIT, b: 6 * UNIT };
export const PROTRACTOR_R = 5.5 * UNIT;
/** Distance (pixels) en deçà de laquelle le stylo suit un bord. */
export const EDGE_PX = 30;
/** Distance (pixels) d'aimantation sur un point de la figure. */
export const MAGNET_PX = 12;
/** Points d'un arc au plus (limite des formes enregistrées). */
const ARC_POINTS = 64;

const rad = (d: number): number => (d * Math.PI) / 180;
const add = (p: Vec, q: Vec): Vec => [p[0] + q[0], p[1] + q[1]];
const sub = (p: Vec, q: Vec): Vec => [p[0] - q[0], p[1] - q[1]];
const mul = (p: Vec, k: number): Vec => [p[0] * k, p[1] * k];
const dist = (p: Vec, q: Vec): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Point du repère de l'instrument (u le long de son axe, v perpendiculaire, vers le bas à angle nul). */
export function local(i: Instrument, u: number, v: number): Vec {
  const t = rad(i.a);
  return [i.x + u * Math.cos(t) - v * Math.sin(t), i.y + u * Math.sin(t) + v * Math.cos(t)];
}

/** Bords utilisables de l'instrument. Le compas trace par sa mine : il n'a pas de bord. */
export function edges(i: Instrument): Edge[] {
  const L = (u0: number, v0: number, u1: number, v1: number): Edge => ({
    k: 'line',
    a: local(i, u0, v0),
    b: local(i, u1, v1)
  });
  switch (i.k) {
    case 'regle':
      return [L(0, 0, RULER.len, 0), L(0, RULER.h, RULER.len, RULER.h)];
    case 'equerre':
      return [L(0, 0, SQUARE.a, 0), L(0, 0, 0, -SQUARE.b), L(SQUARE.a, 0, 0, -SQUARE.b)];
    case 'rapporteur': {
      const t = rad(i.a);
      return [
        L(-PROTRACTOR_R, 0, PROTRACTOR_R, 0),
        { k: 'arc', c: [i.x, i.y], r: PROTRACTOR_R, a0: t + Math.PI, a1: t + 2 * Math.PI }
      ];
    }
    case 'compas':
      return [];
  }
}

/** Point du bord le plus proche de p (sur le segment, ou sur l'arc). */
export function project(e: Edge, p: Vec): Vec {
  if (e.k === 'line') {
    const d = sub(e.b, e.a);
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - e.a[0]) * d[0] + (p[1] - e.a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))
    );
    return add(e.a, mul(d, t));
  }
  let ang = Math.atan2(p[1] - e.c[1], p[0] - e.c[0]);
  if (e.a1 - e.a0 < 2 * Math.PI - 1e-9) {
    // ramené dans [a0, a1], sinon à l'extrémité la plus proche
    while (ang < e.a0) ang += 2 * Math.PI;
    while (ang > e.a0 + 2 * Math.PI) ang -= 2 * Math.PI;
    if (ang > e.a1) ang = ang - e.a1 < e.a0 + 2 * Math.PI - ang ? e.a1 : e.a0;
  }
  return [e.c[0] + e.r * Math.cos(ang), e.c[1] + e.r * Math.sin(ang)];
}

/** Bord le plus proche du point, s'il est à moins de `max` pixels. */
export function nearestEdge(list: readonly Edge[], p: Vec, max = EDGE_PX): Edge | null {
  let best: Edge | null = null;
  let bd = max;
  for (const e of list) {
    const d = dist(project(e, p), p);
    if (d <= bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

/** Point de la figure le plus proche, s'il est à moins de `max` pixels. */
export function magnet(points: readonly Vec[], p: Vec, max = MAGNET_PX): Vec | null {
  let best: Vec | null = null;
  let bd = max;
  for (const q of points) {
    const d = dist(p, q);
    if (d <= bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}

/** Points d'un arc de centre c, de rayon r, de l'angle a0 à a0 + sweep (radians, au plus un tour). */
export function arcPoints(c: Vec, r: number, a0: number, sweep: number): Vec[] {
  const s = Math.max(-2 * Math.PI, Math.min(2 * Math.PI, sweep));
  const n = Math.max(2, Math.min(ARC_POINTS, Math.ceil((Math.abs(s) / (2 * Math.PI)) * ARC_POINTS)));
  return Array.from({ length: n + 1 }, (_, k): Vec => {
    const t = a0 + (s * k) / n;
    return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
  });
}

/** Écart d'angle ramené dans ]−π, π] : additionné pas à pas, il suit la rotation de la mine. */
export function turn(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Angle « rond » : aimanté sur les multiples de 15° à moins de 2°. */
export function roundAngle(deg: number): number {
  const n = ((deg % 360) + 360) % 360;
  const r = Math.round(n / 15) * 15;
  return Math.abs(n - r) < 2 ? r % 360 : n;
}

/**
 * Trait guidé par un bord : point de départ projeté, puis, à chaque mouvement, la partie du bord parcourue.
 * Le long d'une règle : un segment ; le long du rapporteur ou au compas : un arc qui suit la rotation.
 */
export class GuidedStroke {
  private start: Vec;
  private ang = 0;
  private sweep = 0;
  private end: Vec;

  constructor(
    readonly edge: Edge,
    p: Vec,
    private readonly points: readonly Vec[] = []
  ) {
    this.start = this.snap(project(edge, p));
    this.end = this.start;
    if (edge.k === 'arc') this.ang = Math.atan2(this.start[1] - edge.c[1], this.start[0] - edge.c[0]);
  }

  /** Aimantation sur un point de la figure proche du bord. */
  private snap(q: Vec): Vec {
    const m = magnet(this.points, q);
    return m ? project(this.edge, m) : q;
  }

  move(p: Vec): void {
    const e = this.edge;
    if (e.k === 'line') {
      this.end = this.snap(project(e, p));
      return;
    }
    const a = Math.atan2(p[1] - e.c[1], p[0] - e.c[0]);
    const s = this.sweep + turn(this.ang + this.sweep, a);
    const full = e.a1 - e.a0 >= 2 * Math.PI - 1e-9;
    if (full) this.sweep = Math.max(-2 * Math.PI, Math.min(2 * Math.PI, s));
    else {
      // le long du rapporteur : on reste sur le demi-cercle
      const a0 = Math.atan2(this.start[1] - e.c[1], this.start[0] - e.c[0]);
      let rel = a0 - e.a0;
      while (rel < 0) rel += 2 * Math.PI;
      this.sweep = Math.max(-rel, Math.min(e.a1 - e.a0 - rel, s));
    }
  }

  /** Points du trait (au moins deux). */
  path(): Vec[] {
    const e = this.edge;
    if (e.k === 'line') return [this.start, this.end];
    return arcPoints(e.c, e.r, this.ang, this.sweep);
  }

  /** Longueur parcourue, en pixels. */
  length(): number {
    const e = this.edge;
    return e.k === 'line' ? dist(this.start, this.end) : Math.abs(this.sweep) * e.r;
  }
}
