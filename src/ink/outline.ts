/**
 * Contour des traits à main levée (perfect-freehand) : un polygone par trait, rempli au rendu.
 * TypeScript pur, sans DOM. Le calcul se fait à l'échelle REF (une ancre de REF unités de large),
 * puis le rendu met simplement à l'échelle : le contour ne dépend pas de la largeur affichée.
 */
import { getStroke, type StrokeOptions } from 'perfect-freehand';
import type { Point, Stroke } from './model';

/** Largeur de référence d'une ancre pour le calcul du contour. */
export const REF = 1000;

const BASE: StrokeOptions = {
  thinning: 0.55,
  smoothing: 0.55,
  streamline: 0.4,
  start: { cap: true },
  end: { cap: true }
};

/** Options de perfect-freehand pour un trait. Le surligneur garde une largeur constante. */
export function options(s: Pick<Stroke, 't' | 'w' | 'sim'>, last: boolean): StrokeOptions {
  const hl = s.t === 'hl';
  return {
    ...BASE,
    size: s.w * REF,
    thinning: hl ? 0 : (BASE.thinning ?? 0),
    simulatePressure: !hl && !!s.sim,
    last
  };
}

/** Contour d'un trait à main levée, en unités REF. `extra` : points prédits (affichés, jamais enregistrés). */
export function outline(
  s: Pick<Stroke, 't' | 'w' | 'sim' | 'pts'>,
  last = true,
  extra: readonly Point[] = []
): number[][] {
  const pts = [...s.pts, ...extra].map(([x, y, p]) => [x * REF, y * REF, p]);
  return getStroke(pts, options(s, last));
}
