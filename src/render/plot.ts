/**
 * Géométrie des courbes : graduations, échantillonnage d'une fonction, escalier d'une suite.
 * TypeScript pur, sans DOM (testable et réutilisable par un worker).
 */

export type Pt = [number, number];

/** Graduations « rondes » (pas de 1, 2 ou 5 × 10^k), environ `target` dans l'intervalle. */
export function niceTicks(lo: number, hi: number, target = 8): number[] {
  if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  const raw = (hi - lo) / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) ?? 10 * p;
  const out: number[] = [];
  const first = Math.ceil(lo / step - 1e-9) * step;
  for (let v = first; v <= hi + step * 1e-9 && out.length < 200; v += step)
    out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
  return out;
}

/** Nombre à la française (virgule décimale, au plus 3 décimales). */
export function frNumber(v: number): string {
  const s = String(+v.toFixed(3));
  return s.replace('-', '−').replace('.', ',');
}

/**
 * Échantillonne y = f(x) sur [x0, x1] en lignes brisées. Coupe la courbe là où f n'est pas définie
 * ou fait un saut (asymptote verticale), et borne les valeurs à une marge autour de la fenêtre [y0, y1].
 */
export function sample(f: (x: number) => number, x0: number, x1: number, y0: number, y1: number, n = 480): Pt[][] {
  const lines: Pt[][] = [];
  let cur: Pt[] = [];
  const span = y1 - y0;
  const lo = y0 - span * 2;
  const hi = y1 + span * 2;
  let prev: number | null = null;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    let y: number;
    try {
      y = f(x);
    } catch {
      y = NaN;
    }
    const ok = Number.isFinite(y);
    // saut plus grand que trois fenêtres entre deux échantillons : asymptote, on coupe
    const jump = ok && prev !== null && Math.abs(y - prev) > span * 3;
    if (!ok || jump) {
      if (cur.length > 1) lines.push(cur);
      cur = [];
    }
    if (ok) cur.push([x, Math.min(hi, Math.max(lo, y))]);
    prev = ok ? y : null;
  }
  if (cur.length > 1) lines.push(cur);
  return lines;
}

/** Termes u0 … un de la suite u_{k+1} = f(u_k) (arrêt si un terme n'est pas défini). */
export function sequence(f: (x: number) => number, u0: number, n: number): number[] {
  const u = [u0];
  for (let k = 0; k < n; k++) {
    let v: number;
    try {
      v = f(u[k] ?? NaN);
    } catch {
      v = NaN;
    }
    if (!Number.isFinite(v)) break;
    u.push(v);
  }
  return u;
}

/**
 * Segments de l'escalier (ou de l'escargot) : de (u0, 0) vers la courbe, puis alternativement
 * vers la droite y = x et vers la courbe. Chaque segment est dessiné à son tour.
 */
export function cobweb(u: readonly number[]): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  const first = u[0];
  if (first === undefined) return out;
  let p: Pt = [first, 0];
  for (let k = 0; k + 1 < u.length; k++) {
    const a = u[k] as number;
    const b = u[k + 1] as number;
    const onCurve: Pt = [a, b];
    out.push([p, onCurve]);
    const onLine: Pt = [b, b];
    out.push([onCurve, onLine]);
    p = onLine;
  }
  return out;
}
