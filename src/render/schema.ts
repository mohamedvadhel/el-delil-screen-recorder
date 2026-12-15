/**
 * Rendu des schémas de SVT (src/core/schema.ts) : le dessin d'abord, puis chaque légende avec son trait de
 * rappel, dans l'ordre du cours. Les légendes se rangent en colonnes à gauche et à droite sans se chevaucher.
 */
import type { Block, Diagnostic } from '../core';
import { parseSchema, type Legend, type SchemaItem } from '../core/schema';
import { h, svg } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;

const X0 = -92;
const Y0 = -16;
const W = 384;
const H = 166;
const GAP = 13;

export function renderSchema(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseSchema(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Schéma : ${diag[0]?.message ?? 'erreur'}`);
  const box = h('div', 'sch');
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else box.append(...drawing(it));
  }
  return box;
}

/** Hauteur d'une étiquette (unités du schéma) : une ligne, ou deux pour une légende longue. */
export const labelSize = (text: string): number => (text.length > 16 ? 2 * GAP - 2 : GAP);

/**
 * Ordonnées des étiquettes d'une colonne : au plus près de leur point, sans chevauchement
 * (deux centres voisins sont distants d'au moins la demi-somme de leurs hauteurs).
 */
export function spread(ys: number[], sizes: number[] = [], lo = -8, hi = 146): number[] {
  const order = ys.map((y, i) => ({ y, i, s: sizes[i] ?? GAP })).sort((a, b) => a.y - b.y);
  const out = new Array<number>(ys.length);
  let prev = -Infinity;
  let ps = 0;
  for (const o of order) {
    prev = Math.max(o.y, prev + (ps + o.s) / 2, lo);
    ps = o.s;
    out[o.i] = prev;
  }
  let next = Infinity;
  let ns = 0;
  for (let k = order.length - 1; k >= 0; k--) {
    const o = order[k];
    if (!o) continue;
    next = Math.min(out[o.i] ?? 0, next - (ns + o.s) / 2, hi);
    ns = o.s;
    out[o.i] = next;
  }
  return out;
}

function drawing(it: Extract<SchemaItem, { t: 'schema' }>): HTMLElement[] {
  const box = h('div', `cv fg sch-d sch-${it.name} bk`);
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `Schéma : ${it.title}`);
  const view = { viewBox: `${X0} ${Y0} ${W} ${H}` };
  box.append(svg('svg', view));
  for (const p of it.parts) {
    const s = svg('svg', view, `fg-c fc${p.color}`);
    const cls =
      p.style === 'tint' || p.style === 'fill'
        ? `gu sch-${p.style}`
        : `gu ${p.style === 'dash' ? 'dash' : 'draw'} sch-${p.style}`;
    const attrs: Record<string, string | number> = { d: p.d };
    if (p.style !== 'tint' && p.style !== 'fill') Object.assign(attrs, { pathLength: 1, fill: 'none' });
    s.append(svg('path', attrs, cls));
    box.append(s);
  }
  // colonnes de légendes
  const legends = it.steps.filter((s): s is Legend => s !== 'pause');
  const side = (l: Legend): 'g' | 'd' | 'i' => (l.inline ? 'i' : l.at[0] < 100 ? 'g' : 'd');
  const pos = new Map<Legend, number>();
  for (const sd of ['g', 'd'] as const) {
    const col = legends.filter((l) => side(l) === sd);
    spread(
      col.map((l) => l.at[1]),
      col.map((l) => labelSize(l.text))
    ).forEach((y, k) => {
      const l = col[k];
      if (l) pos.set(l, y);
    });
  }
  const px = (x: number): string => `${(((x - X0) / W) * 100).toFixed(2)}%`;
  const py = (y: number): string => `${(((y - Y0) / H) * 100).toFixed(2)}%`;
  for (const step of it.steps) {
    if (step === 'pause') {
      box.append(h('i', 'pz'));
      continue;
    }
    const sd = side(step);
    const [ax, ay] = step.at;
    let lx = ax + (step.inline?.[0] ?? 0);
    let ly = ay + (step.inline?.[1] ?? 0);
    if (sd !== 'i') {
      ly = pos.get(step) ?? ay;
      const cx = sd === 'g' ? -6 : 206;
      lx = sd === 'g' ? -8 : 208;
      const s = svg('svg', view, 'fg-c fc1');
      s.append(
        svg('path', { d: `M${ax} ${ay}L${cx} ${ly}`, pathLength: 1, fill: 'none' }, 'gu draw sch-lead'),
        svg('circle', { cx: ax, cy: ay, r: 1.3 }, 'gu sch-fill')
      );
      box.append(s);
    }
    const label = h('span', `fg-l sch-l sch-l${sd}`, step.text);
    label.style.left = px(lx);
    label.style.top = py(ly);
    box.append(label);
  }
  const title = h('p', 'sch-t bk', it.title);
  return [box, title];
}
