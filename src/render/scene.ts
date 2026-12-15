/**
 * Rendu d'une scène de schéma (src/core/scene.ts) : un calque SVG par élément, étiquettes KaTeX au-dessus.
 * Le cadre s'ajuste aux éléments ; l'écriture animée les trace un à un, avec un arrêt à chaque pause.
 */
import { bounds, type Pt, type SceneItem } from '../core/scene';
import { h, svg, tex } from './graph';

const f = (v: number): string => v.toFixed(1);

export function renderScene(items: readonly SceneItem[], aria: string, cls: string): HTMLElement {
  const [x0, x1, y0, y1] = bounds(items);
  const pad = 0.9;
  const k = Math.min(560 / (x1 - x0 + 2 * pad), 440 / (y1 - y0 + 2 * pad), 56);
  const W = (x1 - x0 + 2 * pad) * k;
  const H = (y1 - y0 + 2 * pad) * k;
  const P = (p: Pt): Pt => [(p[0] - x0 + pad) * k, (y1 + pad - p[1]) * k];
  const view = { viewBox: `0 0 ${f(W)} ${f(H)}`, preserveAspectRatio: 'xMidYMid meet' };

  const box = h('div', `cv fg sc bk ${cls}`);
  box.style.maxWidth = `${Math.round(W)}px`;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', aria);
  box.append(svg('svg', view));

  const layer = (c: number): SVGSVGElement => {
    const s = svg('svg', view, `fg-c fc${c}`);
    box.append(s);
    return s;
  };
  const label = (src: string, px: number, py: number, c: number): void => {
    const l = tex(src, `gu fg-l fc${c}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    box.append(l);
  };
  const path = (d: string, style: string): SVGPathElement =>
    svg('path', { d, pathLength: 1, fill: 'none' }, `${style === 'dash' ? 'gu dash' : 'gu draw'} sc-${style}`);
  const poly = (pts: Pt[], closed = false): string =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${f(P(p)[0])} ${f(P(p)[1])}`).join('') + (closed ? 'Z' : '');

  for (const it of items) {
    if (it.t === 'pause') {
      box.append(h('i', 'pz'));
      continue;
    }
    if (it.t === 'label') {
      const [px, py] = P(it.p);
      label(it.text, px, py, it.color);
      continue;
    }
    const s = layer(it.color);
    if ((it.t === 'path' || it.t === 'vec') && it.rgb) {
      s.style.color = it.rgb;
      s.style.stroke = it.rgb;
    }
    switch (it.t) {
      case 'path': {
        // hachures : segments séparés, deux points par trait
        const el = path(
          it.style === 'hatch'
            ? it.pts.map((p, i) => `${i % 2 ? 'L' : 'M'}${f(P(p)[0])} ${f(P(p)[1])}`).join('')
            : poly(it.pts, it.closed),
          it.style
        );
        if (it.width) el.style.strokeWidth = String(it.width);
        s.append(el);
        break;
      }
      case 'circle': {
        const [cx, cy] = P(it.c);
        const r = it.r * k;
        if (it.style === 'fill')
          s.append(svg('circle', { cx: f(cx), cy: f(cy), r: f(Math.max(2.5, r)) }, 'gu sc-fill'));
        else {
          const A = `A${f(r)} ${f(r)} 0 1 0`;
          s.append(path(`M${f(cx + r)} ${f(cy)}${A} ${f(cx - r)} ${f(cy)}${A} ${f(cx + r)} ${f(cy)}`, it.style));
        }
        break;
      }
      case 'vec': {
        const [ax, ay] = P(it.a);
        const [bx, by] = P(it.b);
        const L = Math.hypot(bx - ax, by - ay) || 1;
        const [ux, uy] = [(bx - ax) / L, (by - ay) / L];
        const hd = Math.min(11, L / 3);
        s.append(
          path(
            `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}M${f(bx - ux * hd + uy * hd * 0.5)} ${f(by - uy * hd - ux * hd * 0.5)}L${f(bx)} ${f(by)}L${f(bx - ux * hd - uy * hd * 0.5)} ${f(by - uy * hd + ux * hd * 0.5)}`,
            'vec'
          )
        );
        if (it.label) label(it.label, bx + ux * 12 - uy * 20, by + uy * 12 + ux * 20, it.color);
        break;
      }
      case 'arc': {
        const [cx, cy] = P(it.c);
        const r = it.r * k;
        const at = (a: number): string => `${f(cx + r * Math.cos(a))} ${f(cy - r * Math.sin(a))}`;
        const large = it.a1 - it.a0 > Math.PI ? 1 : 0;
        s.append(path(`M${at(it.a0)}A${f(r)} ${f(r)} 0 ${large} 0 ${at(it.a1)}`, 'thin'));
        if (it.label) {
          const m = (it.a0 + it.a1) / 2;
          label(it.label, cx + (r + 16) * Math.cos(m), cy - (r + 16) * Math.sin(m), it.color);
        }
        break;
      }
      case 'dot': {
        const [px, py] = P(it.p);
        s.append(svg('circle', { cx: f(px), cy: f(py), r: 3.5 }, 'gu sc-fill'));
        if (it.label) label(it.label, px + it.dir[0] * 16, py - it.dir[1] * 16, it.color);
        break;
      }
    }
  }
  return box;
}
