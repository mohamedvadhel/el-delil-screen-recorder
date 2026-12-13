/**
 * Rendu d'une figure de géométrie (bloc @figure), calculée par src/core/figure.ts.
 * Chaque élément est un calque SVG à part, suivi de ses étiquettes : l'écriture animée les révèle
 * dans l'ordre de la construction (les traits se tracent comme à la règle et au compas).
 */
import type { Block, Diagnostic, FigItem, FigPt, FigureData } from '../core';
import { parseFigure } from '../core/figure';
import { h, svg, tex } from './graph';
import { niceTicks, frNumber } from './plot';

type Figure = FigureData;

/** Bloc @figure : analyse (les erreurs sont signalées par l'éditeur) puis dessin de ce qui est juste. */
export function renderFigureBlock(b: Extract<Block, { t: 'sci' }>): HTMLElement {
  const diag: Diagnostic[] = [];
  return renderFigure(parseFigure(b.body, b.line, diag));
}

const W = 600;

/** Nom de point en LaTeX : A1 → A_{1}, les primes sont gardés. */
const pointTex = (s: string): string => s.replace(/^([A-Z])(\d+)/, '$1_{$2}');

export function renderFigure(b: Figure): HTMLElement {
  const [x0, x1] = b.x;
  const [y0, y1] = b.y;
  const H = Math.round(Math.min(900, Math.max(150, (W * (y1 - y0)) / (x1 - x0))));
  const k = Math.min(W / (x1 - x0), H / (y1 - y0));
  const sx = (x: number): number => (x - x0) * k;
  const sy = (y: number): number => H - (y - y0) * k;
  const P = (p: FigPt): FigPt => [sx(p[0]), sy(p[1])];
  const f = (v: number): string => v.toFixed(1);
  const view = { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' };

  const box = h('div', 'cv fg bk');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Figure');
  const base = svg('svg', view);
  box.append(base);

  if (b.grid || b.axes) {
    const g = svg('g', {}, 'gu cv-axes');
    const step = x1 - x0 <= 30 && y1 - y0 <= 30 ? 1 : 0;
    const ticks = (lo: number, hi: number): number[] =>
      step
        ? Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, i) => Math.ceil(lo) + i)
        : niceTicks(lo, hi);
    const tx = ticks(x0, x1);
    const ty = ticks(y0, y1);
    if (b.grid) {
      for (const v of tx) g.append(svg('line', { x1: sx(v), y1: 0, x2: sx(v), y2: H }, 'cv-grid'));
      for (const v of ty) g.append(svg('line', { x1: 0, y1: sy(v), x2: W, y2: sy(v) }, 'cv-grid'));
    }
    if (b.axes) {
      const ax = y0 <= 0 && y1 >= 0 ? sy(0) : H;
      const ay = x0 <= 0 && x1 >= 0 ? sx(0) : 0;
      g.append(svg('line', { x1: 0, y1: ax, x2: W, y2: ax }, 'cv-axis'));
      g.append(svg('line', { x1: ay, y1: 0, x2: ay, y2: H }, 'cv-axis'));
      for (const v of tx)
        if (v) {
          const t = svg('text', { x: sx(v), y: Math.min(H - 4, ax + 18), 'text-anchor': 'middle' }, 'cv-tick');
          t.textContent = frNumber(v);
          g.append(t);
        }
      for (const v of ty)
        if (v) {
          const t = svg('text', { x: ay - 6, y: sy(v) + 5, 'text-anchor': 'end' }, 'cv-tick');
          t.textContent = frNumber(v);
          g.append(t);
        }
    }
    base.append(g);
  }

  /** Étiquette LaTeX centrée en (px, py) pixels, décalée de (dx, dy). */
  const label = (src: string, px: number, py: number, cls: string): HTMLElement => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    return l;
  };
  const layer = (it: FigItem): SVGSVGElement => {
    const s = svg('svg', view, `fg-c fc${'color' in it ? it.color : 1}`);
    box.append(s);
    return s;
  };
  const path = (d: string, dashed: boolean, cls = ''): SVGPathElement =>
    svg('path', { d, pathLength: 1 }, `${dashed ? 'gu dash' : 'gu draw'} ${cls}`.trim());

  for (const it of b.items) {
    if (it.t === 'pause') {
      box.append(h('i', 'pz'));
      continue;
    }
    const s = layer(it);
    const cls = `fc${it.color}`;
    switch (it.t) {
      case 'point': {
        const [px, py] = P([it.x, it.y]);
        const g = svg('g', {}, 'gu fg-pt');
        const r = 4.5;
        g.append(
          svg('path', {
            d: `M${f(px - r)} ${f(py - r)}L${f(px + r)} ${f(py + r)}M${f(px - r)} ${f(py + r)}L${f(px + r)} ${f(py - r)}`
          })
        );
        s.append(g);
        box.append(label(pointTex(it.label), px + it.dir[0] * 15, py - it.dir[1] * 15, cls));
        break;
      }
      case 'path': {
        const pts = it.pts.map(P);
        const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') + (it.closed ? 'Z' : '');
        s.append(path(d, it.dashed, 'fg-line'));
        const [a, c] = [pts[pts.length - 2], pts[pts.length - 1]];
        if (it.label && a && c) {
          const t = 0.85;
          const n = norm([c[1] - a[1], a[0] - c[0]]);
          box.append(label(it.label, a[0] + (c[0] - a[0]) * t + n[0] * 16, a[1] + (c[1] - a[1]) * t + n[1] * 16, cls));
        }
        break;
      }
      case 'circle': {
        const [cx, cy] = P([it.cx, it.cy]);
        const r = it.r * k;
        const p0: FigPt = [cx + r * Math.cos(it.start), cy - r * Math.sin(it.start)];
        const p1: FigPt = [2 * cx - p0[0], 2 * cy - p0[1]];
        const A = `A${f(r)} ${f(r)} 0 1 0`;
        s.append(
          path(`M${f(p0[0])} ${f(p0[1])}${A} ${f(p1[0])} ${f(p1[1])}${A} ${f(p0[0])} ${f(p0[1])}`, it.dashed, 'fg-line')
        );
        if (it.label) box.append(label(it.label, cx + r * 0.78, cy - r * 0.78 - 12, cls));
        break;
      }
      case 'angle': {
        const p = P([it.x, it.y]);
        const u: FigPt = [it.u[0], -it.u[1]];
        const v: FigPt = [it.v[0], -it.v[1]];
        const at = (q: FigPt, r: number): string => `${f(p[0] + q[0] * r)} ${f(p[1] + q[1] * r)}`;
        let d = '';
        if (it.right) {
          const s2 = 14;
          d = `M${at(u, s2)}L${f(p[0] + (u[0] + v[0]) * s2)} ${f(p[1] + (u[1] + v[1]) * s2)}L${at(v, s2)}`;
        } else {
          const sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
          for (let i = 0; i < it.arcs; i++) {
            const r = 22 + 5 * i;
            d += `M${at(u, r)}A${r} ${r} 0 0 ${sweep} ${at(v, r)}`;
          }
        }
        s.append(path(d, false, 'fg-mark'));
        if (it.label) {
          const m = norm([u[0] + v[0], u[1] + v[1]]);
          box.append(label(it.label, p[0] + m[0] * 42, p[1] + m[1] * 42, cls));
        }
        break;
      }
      case 'marks': {
        let d = '';
        for (const [a, c] of it.segs) {
          const [pa, pc] = [P(a), P(c)];
          const t = norm([pc[0] - pa[0], pc[1] - pa[1]]);
          const n: FigPt = [-t[1], t[0]];
          const mid: FigPt = [(pa[0] + pc[0]) / 2, (pa[1] + pc[1]) / 2];
          for (let i = 0; i < it.n; i++) {
            const o = (i - (it.n - 1) / 2) * 5;
            const q: FigPt = [mid[0] + t[0] * o, mid[1] + t[1] * o];
            d += `M${f(q[0] - n[0] * 7 - t[0] * 2)} ${f(q[1] - n[1] * 7 - t[1] * 2)}L${f(q[0] + n[0] * 7 + t[0] * 2)} ${f(q[1] + n[1] * 7 + t[1] * 2)}`;
          }
        }
        s.append(path(d, false, 'fg-mark'));
        break;
      }
      case 'text': {
        const [px, py] = P([it.x, it.y]);
        box.append(label(it.label, px + it.dir[0] * 18, py - it.dir[1] * 18, cls));
        s.remove();
        break;
      }
    }
  }
  return box;
}

function norm(p: FigPt): FigPt {
  const l = Math.hypot(p[0], p[1]);
  return l > 1e-9 ? [p[0] / l, p[1] / l] : [0, -1];
}
