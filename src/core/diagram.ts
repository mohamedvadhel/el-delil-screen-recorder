/**
 * Diagramme scientifique à deux axes indépendants (linéaires ou logarithmiques) : courbes, surfaces, points,
 * textes. Sert aux blocs @diagramme (Bode, portraits de phase, P-V, E-pH) et @champ (lignes de champ).
 * TypeScript pur, sans DOM : src/render/diagram.ts dessine ce qui est décrit ici.
 */

export type P2 = [number, number];
export type Ink = 1 | 2 | 3;

export interface Axis {
  min: number;
  max: number;
  log?: boolean;
  /** Titre de l'axe (LaTeX). */
  label: string;
  /** Graduations (valeur, texte LaTeX) ; vide : pas de graduation. */
  ticks: { v: number; text: string }[];
}

export type PlotItem =
  /** `arrows` : nombre de flèches de sens réparties sur la courbe. */
  | { t: 'curve'; pts: P2[]; color: Ink; style: 'line' | 'thin' | 'dash'; arrows?: number }
  | { t: 'area'; pts: P2[]; color: Ink }
  | { t: 'point'; p: P2; label?: string; color: Ink; dir?: P2 }
  | { t: 'text'; p: P2; text: string; color: Ink }
  | { t: 'pause' };

export interface Plot {
  title: string;
  x: Axis;
  y: Axis;
  items: PlotItem[];
  /** Même échelle sur les deux axes (lignes de champ). */
  equal?: boolean;
  /** Cadre et axes masqués (schéma plutôt que graphique). */
  bare?: boolean;
  /** Rapport hauteur / largeur de la zone de tracé. */
  ratio?: number;
}

/** Nombre en LaTeX à la française (virgule décimale, au plus `d` décimales). */
export function frn(v: number, d = 2): string {
  if (Math.abs(v) < 1e-12) return '0';
  const s = String(+v.toFixed(d));
  return s.replace('-', '-').replace('.', '{,}');
}

/** Graduations « rondes » d'un axe linéaire. */
export function linTicks(lo: number, hi: number, target = 6): { v: number; text: string }[] {
  const span = hi - lo;
  if (!(span > 0)) return [];
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  const out: { v: number; text: string }[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
    const r = Math.abs(v) < step * 1e-6 ? 0 : v;
    out.push({ v: r, text: frn(r, 3) });
  }
  return out;
}

/** Graduations d'un axe logarithmique : une par décade, écrites 10^k. */
export function logTicks(lo: number, hi: number): { v: number; text: string }[] {
  const out: { v: number; text: string }[] = [];
  for (let k = Math.ceil(Math.log10(lo) - 1e-9); k <= Math.floor(Math.log10(hi) + 1e-9); k++)
    out.push({ v: 10 ** k, text: k === 0 ? '1' : k === 1 ? '10' : `10^{${k}}` });
  return out;
}

/** Sens de parcours : extrémités des flèches réparties sur une courbe (positions et directions). */
export function arrowMarks(pts: readonly P2[], n: number): { p: P2; d: P2 }[] {
  if (pts.length < 2 || n < 1) return [];
  const seg: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1] ?? [0, 0];
    const b = pts[i] ?? [0, 0];
    seg.push((seg[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = seg[seg.length - 1] ?? 0;
  const out: { p: P2; d: P2 }[] = [];
  let i = 1;
  for (let k = 0; k < n; k++) {
    const target = ((k + 0.5) / n) * total;
    while (i < pts.length - 1 && (seg[i] ?? 0) < target) i++;
    const a = pts[i - 1] ?? [0, 0];
    const b = pts[i] ?? [0, 0];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const s = (target - (seg[i - 1] ?? 0)) / L;
    out.push({ p: [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] });
  }
  return out;
}
