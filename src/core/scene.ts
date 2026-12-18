/**
 * Scène de schéma scientifique (mécanique, puis ondes, optique, montages…) : éléments géométriques simples
 * en coordonnées du monde (y vers le haut), tracés dans l'ordre par src/render/scene.ts.
 * TypeScript pur, sans DOM.
 */

export type Pt = [number, number];
export type Ink = 1 | 2 | 3;

export type SceneItem =
  /** `style` : trait plein, fin, en pointillés, ou hachures (sol, mur, support). */
  /** `rgb` : couleur imposée (spectre de la lumière) ; `width` : épaisseur du trait en pixels. */
  | {
      t: 'path';
      pts: Pt[];
      closed?: boolean;
      tint?: boolean;
      style: 'line' | 'thin' | 'dash' | 'hatch';
      color: Ink;
      rgb?: string;
      width?: number;
    }
  | { t: 'circle'; c: Pt; r: number; style: 'line' | 'thin' | 'dash' | 'fill'; color: Ink }
  /** Vecteur de a vers b, étiquette près de la pointe. */
  | { t: 'vec'; force?: boolean; a: Pt; b: Pt; label?: string; color: Ink; rgb?: string }
  /** Arc de cercle (angles en radians, sens direct de a0 à a1), étiquette au milieu. */
  | { t: 'arc'; c: Pt; r: number; a0: number; a1: number; label?: string; color: Ink }
  /** Point marqué (croix si `mark`), étiquette dans la direction `dir`. */
  | { t: 'dot'; p: Pt; label?: string; dir: Pt; mark?: boolean; color: Ink }
  | { t: 'label'; force?: boolean; p: Pt; text: string; color: Ink }
  | { t: 'pause' };

export const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
export const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
export const mul = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];
export const dir = (deg: number): Pt => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
/** Normale (rotation d'un quart de tour dans le sens direct). */
export const perp = (p: Pt): Pt => [-p[1], p[0]];
export const unit = (p: Pt): Pt => {
  const l = Math.hypot(p[0], p[1]);
  return l > 1e-12 ? [p[0] / l, p[1] / l] : [0, 1];
};

/** Boîte englobante des éléments (sans les étiquettes). */
export function bounds(items: readonly SceneItem[]): [number, number, number, number] {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  const see = (p: Pt, r = 0): void => {
    x0 = Math.min(x0, p[0] - r);
    x1 = Math.max(x1, p[0] + r);
    y0 = Math.min(y0, p[1] - r);
    y1 = Math.max(y1, p[1] + r);
  };
  for (const it of items) {
    if (it.t === 'path') it.pts.forEach((p) => see(p));
    else if (it.t === 'circle') see(it.c, it.r);
    else if (it.t === 'vec') {
      see(it.a);
      see(it.b);
    } else if (it.t === 'arc') see(it.c, it.r);
    else if (it.t === 'dot' || it.t === 'label') see(it.p);
  }
  return x0 <= x1 ? [x0, x1, y0, y1] : [0, 1, 0, 1];
}
