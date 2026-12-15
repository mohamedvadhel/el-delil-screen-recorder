/**
 * Rendu des diagrammes à deux axes (src/core/diagram.ts), communs aux blocs @diagramme et @champ : un calque
 * SVG par élément dans l'ordre du cours, axes et graduations révélés d'un coup, courbes dessinées
 * progressivement, flèches de sens calculées à l'écran, textes en KaTeX.
 */
import { arrowMarks, type Axis, type P2, type Plot, type PlotItem } from '../core/diagram';
import type { DiagItem } from '../core/diagramme';
import { h, svg, tex } from './graph';

const W = 600;

/** Correspondance valeur → abscisse (ou ordonnée) à l'écran, sur [a, b]. */
export function scale(ax: Axis, a: number, b: number): (v: number) => number {
  const f = (v: number): number => (ax.log ? Math.log10(v) : v);
  const u0 = f(ax.min);
  const u1 = f(ax.max);
  return (v) => a + ((f(v) - u0) / (u1 - u0)) * (b - a);
}

/** Tracé SVG d'une ligne brisée ; un point NaN coupe le tracé (segments d'une courbe de niveau). */
export function pathData(pts: readonly P2[]): string {
  let out = '';
  let move = true;
  for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      move = true;
      continue;
    }
    out += `${move ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    move = false;
  }
  return out;
}

export function renderPlot(plot: Plot): HTMLElement[] {
  const m = plot.bare ? { l: 8, r: 8, t: 8, b: 8 } : { l: 58, r: 18, t: 30, b: 44 };
  const pw = W - m.l - m.r;
  const ratio = plot.equal ? (plot.y.max - plot.y.min) / (plot.x.max - plot.x.min) : (plot.ratio ?? 0.62);
  const ph = Math.round(Math.min(900, Math.max(120, pw * ratio)));
  const H = m.t + ph + m.b;
  const sx = scale(plot.x, m.l, m.l + pw);
  const sy = scale(plot.y, m.t + ph, m.t);
  const scr = (p: P2): P2 => [sx(p[0]), sy(p[1])];
  const px = (x: number): string => `${((x / W) * 100).toFixed(2)}%`;
  const py = (y: number): string => `${((y / H) * 100).toFixed(2)}%`;
  const place = (e: HTMLElement, x: number, y: number): HTMLElement => {
    e.style.left = px(x);
    e.style.top = py(y);
    return e;
  };

  const box = h('div', 'cv fg dg bk');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', plot.title);
  const view = { viewBox: `0 0 ${W} ${H}` };
  const base = svg('svg', view);
  const clip = `dg${Math.random().toString(36).slice(2, 9)}`;
  const defs = svg('defs');
  const cp = svg('clipPath', { id: clip });
  cp.append(svg('rect', { x: m.l, y: m.t, width: pw, height: ph }));
  defs.append(cp);
  base.append(defs);
  box.append(base);
  const layer = (color: number): SVGSVGElement => {
    const s = svg('svg', view, `fg-c fc${color}`);
    box.append(s);
    return s;
  };

  // cadre, graduations et noms des axes : une seule unité, révélée d'un coup
  if (!plot.bare) {
    const ax = h('div', 'gu dg-ax');
    const s = svg('svg', view, 'fg-c fc1');
    const x0 = m.l;
    const x1 = m.l + pw;
    const y0 = m.t + ph;
    const y1 = m.t;
    s.append(svg('path', { d: `M${x0} ${y1}V${y0}H${x1}`, fill: 'none' }, 'dg-frame'));
    const zero = plot.y.min < 0 && plot.y.max > 0 && !plot.y.log ? sy(0) : null;
    if (zero !== null) s.append(svg('path', { d: `M${x0} ${zero}H${x1}`, fill: 'none' }, 'dg-zero'));
    const zx = plot.x.min < 0 && plot.x.max > 0 && !plot.x.log ? sx(0) : null;
    if (zx !== null) s.append(svg('path', { d: `M${zx} ${y0}V${y1}`, fill: 'none' }, 'dg-zero'));
    ax.append(s);
    for (const t of plot.x.ticks) {
      const x = sx(t.v);
      s.append(svg('path', { d: `M${x} ${y0}v5` }, 'dg-tick'));
      ax.append(place(tex(t.text, 'fg-l dg-tx'), x, y0 + 16));
    }
    for (const t of plot.y.ticks) {
      const y = sy(t.v);
      s.append(svg('path', { d: `M${x0} ${y}h-5` }, 'dg-tick'));
      ax.append(place(tex(t.text, 'fg-l dg-ty'), x0 - 8, y));
    }
    ax.append(place(tex(plot.x.label, 'fg-l dg-nx'), x1, y0 + 34));
    ax.append(place(tex(plot.y.label, 'fg-l dg-ny'), x0, y1 - 16));
    box.append(ax);
  }

  for (const it of plot.items) item(it);
  return [box, h('p', 'dg-t bk', plot.title)];

  function item(it: PlotItem): void {
    if (it.t === 'pause') {
      box.append(h('i', 'pz'));
      return;
    }
    if (it.t === 'text') {
      const [x, y] = scr(it.p);
      box.append(place(tex(it.text, `gu fg-l dg-l dgc${it.color}`), x, y));
      return;
    }
    if (it.t === 'point') {
      const [x, y] = scr(it.p);
      const s = layer(it.color);
      s.append(svg('circle', { cx: x, cy: y, r: 3.6 }, 'gu dg-pt'));
      if (it.label) {
        const d = it.dir ?? [0.7, 0.7];
        box.append(place(tex(it.label, `gu fg-l dg-l dgc${it.color}`), x + d[0] * 18, y - d[1] * 18));
      }
      return;
    }
    const pts = it.pts.map(scr);
    const s = layer(it.color);
    if (it.t === 'area') {
      s.append(svg('path', { d: `${pathData(pts)}Z`, 'clip-path': `url(#${clip})` }, 'gu dg-tint'));
      return;
    }
    const cls = it.style === 'dash' ? 'gu dash dg-thin' : `gu draw dg-${it.style}`;
    const attrs: Record<string, string | number> = { d: pathData(pts), fill: 'none', 'clip-path': `url(#${clip})` };
    if (it.style !== 'dash') attrs.pathLength = 1;
    s.append(svg('path', attrs, cls));
    if (it.arrows) {
      // pointe de flèche dans le repère de l'écran : même taille quelle que soit l'échelle des axes
      const inPlot = (p: P2): boolean => p[0] >= m.l && p[0] <= m.l + pw && p[1] >= m.t && p[1] <= m.t + ph;
      let d = '';
      for (const a of arrowMarks(pts, it.arrows)) {
        if (!inPlot(a.p)) continue;
        const [ux, uy] = a.d;
        const [x, y] = [a.p[0] + ux * 4, a.p[1] + uy * 4];
        d += `M${(x - ux * 9 - uy * 4.5).toFixed(1)} ${(y - uy * 9 + ux * 4.5).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(x - ux * 9 + uy * 4.5).toFixed(1)} ${(y - uy * 9 - ux * 4.5).toFixed(1)}Z`;
      }
      if (d) s.append(svg('path', { d }, 'gu dg-arrow'));
    }
  }
}

/** Diagrammes et notes d'un bloc, dans l'ordre. */
export function renderDiagItems(items: readonly DiagItem[], cls: string): HTMLElement {
  const box = h('div', `dgm ${cls}`);
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else if (it.t === 'plot') box.append(...renderPlot(it.plot));
    else {
      const p = h('p', 'dg-n bk');
      p.append(tex(it.tex, 'gu'));
      box.append(p);
    }
  }
  return box;
}
