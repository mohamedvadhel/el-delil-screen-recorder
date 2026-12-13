/**
 * Rendu d'un circuit électrique (bloc @circuit), placé par src/core/circuit.ts.
 * Symboles normalisés (NF C 03-xxx, ceux des manuels) ; fils d'abord, puis chaque dipôle sur son calque,
 * avec son nom et sa flèche de tension : l'écriture animée trace le schéma comme au tableau.
 */
import type { Block, CircItem, CircPt, Diagnostic } from '../core';
import { parseCircuit } from '../core/circuit';
import { h, svg, tex } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;
type Dip = Extract<CircItem, { t: 'dipole' }>;

/** Pixels par unité de schéma. */
const U = 46;
const M = 1.3;
const f = (v: number): string => v.toFixed(1);

/** Tracé du symbole dans son repère : de (-U, 0) à (U, 0), courant vers +x. `upright` : partie qui ne tourne pas. */
function symbol(d: Dip['d']): { path: string; upright?: string; letter?: string; fill?: string } {
  const lead = (a: number): string => `M${-U} 0H${f(-a * U)}M${f(a * U)} 0H${U}`;
  switch (d) {
    case 'R':
      return { path: `${lead(0.5)}M${f(-0.5 * U)} ${f(-0.2 * U)}h${U}v${f(0.4 * U)}h${-U}Z` };
    case 'C':
      return {
        path: `${lead(0.12)}M${f(-0.12 * U)} ${f(-0.38 * U)}v${f(0.76 * U)}M${f(0.12 * U)} ${f(-0.38 * U)}v${f(0.76 * U)}`
      };
    case 'L': {
      const r = U / 8;
      let p = `${lead(0.5)}M${f(-0.5 * U)} 0`;
      for (let i = 0; i < 4; i++) p += `a${f(r)} ${f(r)} 0 0 1 ${f(2 * r)} 0`;
      return { path: p };
    }
    case 'G':
      return {
        path: `${lead(0.1)}M${f(0.1 * U)} ${f(-0.4 * U)}v${f(0.8 * U)}`,
        fill: `M${f(-0.14 * U)} ${f(-0.2 * U)}h${f(0.08 * U)}v${f(0.4 * U)}h${f(-0.08 * U)}Z`
      };
    case 'K':
    case 'KF': {
      const blade = d === 'K' ? `L${f(0.36 * U)} ${f(-0.34 * U)}` : `L${f(0.4 * U)} ${f(-0.1 * U)}`;
      const dot = (x: number): string => `M${f(x * U - 3)} 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`;
      return { path: `${lead(0.4)}M${f(-0.4 * U)} 0${blade}`, fill: dot(-0.4) + dot(0.4) };
    }
    case 'D':
    case 'DEL': {
      const t = `${lead(0.3)}M${f(-0.3 * U)} ${f(-0.28 * U)}L${f(0.3 * U)} 0L${f(-0.3 * U)} ${f(0.28 * U)}ZM${f(0.3 * U)} ${f(-0.28 * U)}v${f(0.56 * U)}`;
      if (d === 'D') return { path: t };
      // deux flèches qui sortent : la diode émet de la lumière
      const arrow = (x: number): string =>
        `M${f(x * U)} ${f(-0.34 * U)}l${f(0.2 * U)} ${f(-0.28 * U)}m${f(-0.12 * U)} ${f(0.02 * U)}l${f(0.12 * U)} ${f(-0.02 * U)}l${f(-0.01 * U)} ${f(0.12 * U)}`;
      return { path: t + arrow(-0.12) + arrow(0.1) };
    }
    case 'X': {
      const c = 0.35 * U * Math.SQRT1_2;
      return {
        path: lead(0.35),
        upright: `${circle(0.35)}M${f(-c)} ${f(-c)}L${f(c)} ${f(c)}M${f(-c)} ${f(c)}L${f(c)} ${f(-c)}`
      };
    }
    case 'GBF':
      return {
        path: lead(0.4),
        upright: `${circle(0.4)}M${f(-0.24 * U)} 0q${f(0.12 * U)} ${f(-0.3 * U)} ${f(0.24 * U)} 0t${f(0.24 * U)} 0`
      };
    case 'A':
    case 'V':
    case 'M':
      return { path: lead(0.36), upright: circle(0.36), letter: d };
    case 'I':
      return {
        path: `M${f(-U / 2)} 0H${f(U / 2)}`,
        fill: `M${f(0.14 * U)} 0l${f(-0.24 * U)} ${f(-0.12 * U)}v${f(0.24 * U)}Z`
      };
  }
}

const circle = (r: number): string =>
  `M${f(-r * U)} 0a${f(r * U)} ${f(r * U)} 0 1 0 ${f(2 * r * U)} 0a${f(r * U)} ${f(r * U)} 0 1 0 ${f(-2 * r * U)} 0`;

/** Direction du courant à l'écran et normale côté nom (à gauche du sens du courant). */
function axes(a: Dip['a']): { t: CircPt; n: CircPt } {
  const t: CircPt = a === 0 ? [1, 0] : a === 90 ? [0, 1] : a === 180 ? [-1, 0] : [0, -1];
  return { t, n: [t[1], -t[0]] };
}

/** Dipôles qui fournissent l'énergie : leur tension est fléchée dans le sens du courant (convention générateur). */
const SOURCE = new Set<Dip['d']>(['G', 'GBF']);

export function renderCircuit(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const c = parseCircuit(b.body, b.line, diag);
  if (!c) {
    const e = h('div', 'err bk', `Circuit : ${diag[0]?.message ?? 'erreur'}`);
    return e;
  }
  const W = (c.w + 2 * M) * U;
  const H = (c.h + 2 * M) * U;
  const P = (x: number, y: number): CircPt => [(x + M) * U, (y + M) * U];
  const view = { viewBox: `0 0 ${f(W)} ${f(H)}`, preserveAspectRatio: 'xMidYMid meet' };

  const box = h('div', 'cv fg ck bk');
  box.style.maxWidth = `${Math.round(W)}px`;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Circuit électrique');
  box.append(svg('svg', view));

  const layer = (color: 1 | 2 | 3): SVGSVGElement => {
    const s = svg('svg', view, `fg-c fc${color}`);
    box.append(s);
    return s;
  };
  /** Étiquette du côté `side` du point : sur un côté vertical, elle s'aligne sur son bord pour ne pas déborder. */
  const label = (src: string, px: number, py: number, side: number, cls: string): void => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    if (side) l.style.transform = side < 0 ? 'translate(-100%, -50%)' : 'translate(0, -50%)';
    box.append(l);
  };
  const draw = (d: string, cls = 'ck-line'): SVGPathElement =>
    svg('path', { d, pathLength: 1, fill: 'none' }, `gu draw ${cls}`);

  // fils d'un seul tenant, puis nœuds
  const wires = layer(1);
  let d = '';
  for (const it of c.items)
    if (it.t === 'wire') d += it.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(P(x, y)[0])} ${f(P(x, y)[1])}`).join('');
  wires.append(draw(d));
  const nodes = c.items.filter((it) => it.t === 'node');
  if (nodes.length) {
    const g = svg('g', {}, 'gu ck-nodes');
    for (const n of nodes) {
      const [x, y] = P(n.x, n.y);
      g.append(svg('circle', { cx: f(x), cy: f(y), r: 4 }));
    }
    wires.append(g);
  }

  const dot = (x: number, y: number): string => `M${f(x - 3.5)} ${f(y)}a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0`;
  for (const it of c.items) {
    if (it.t === 'bascule') {
      const s = layer(1);
      const [c1, c2, p] = [P(...it.c1), P(...it.c2), P(...it.pivot)];
      const to = it.pos === 1 ? c1 : c2;
      s.append(draw(`M${f(p[0])} ${f(p[1])}L${f(to[0] + 5)} ${f(to[1] - (it.pos === 1 ? 7 : 3))}`));
      s.append(svg('path', { d: dot(...c1) + dot(...c2) + dot(...p) }, 'gu ck-fill'));
      label('1', c1[0] - 2, c1[1] - 16, 0, 'fc1 ck-pos');
      label('2', c2[0] - 14, c2[1], 0, 'fc1 ck-pos');
      if (it.name) label(it.name, (c1[0] + p[0]) / 2, p[1] - 0.62 * U, 0, 'fc1');
      continue;
    }
    if (it.t === 'masse') {
      const s = layer(1);
      const [x, y] = P(it.x, it.y);
      s.append(
        draw(
          `M${f(x)} ${f(y)}v14M${f(x - 12)} ${f(y + 14)}h24M${f(x - 7.5)} ${f(y + 19)}h15M${f(x - 3)} ${f(y + 24)}h6`
        )
      );
      continue;
    }
    if (it.t !== 'dipole') continue;
    const s = layer(it.d === 'I' ? 3 : 1);
    const [x, y] = P(it.x, it.y);
    const { t, n } = axes(it.a);
    const sym = symbol(it.d);
    const g = svg('g', { transform: `translate(${f(x)} ${f(y)}) rotate(${it.a})` });
    // le fond du tableau masque le fil sous le symbole
    g.append(draw(sym.path));
    if (sym.fill) g.append(svg('path', { d: sym.fill }, 'gu ck-fill'));
    s.append(g);
    if (sym.upright) {
      const up = svg('g', { transform: `translate(${f(x)} ${f(y)})` });
      up.append(draw(sym.upright));
      if (sym.letter) {
        const l = svg('text', { x: 0, y: 6, 'text-anchor': 'middle' }, 'gu ck-letter');
        l.textContent = sym.letter;
        up.append(l);
      }
      s.append(up);
    }
    const round = sym.upright ? 0.12 * U : 0;
    if (it.name) {
      const o = (it.d === 'I' ? 0.4 : n[0] ? 0.42 : 0.62) * U + round;
      label(it.name, x + n[0] * o, y + n[1] * o, n[0], it.d === 'I' ? 'fc3' : 'fc1');
    }
    if (it.voie) {
      // voie de l'oscilloscope : flèche qui arrive sur la borne d'entrée, du côté du nom
      const sv = layer(3);
      const [ex, ey] = [x - t[0] * U, y - t[1] * U];
      const L = 0.55 * U;
      const [sx, sy] = [ex + n[0] * L - t[0] * 0.3 * U, ey + n[1] * L - t[1] * 0.3 * U];
      const len = Math.hypot(ex - sx, ey - sy);
      const [ux, uy] = [(ex - sx) / len, (ey - sy) / len];
      const hd = 8;
      sv.append(
        draw(
          `M${f(sx)} ${f(sy)}L${f(ex)} ${f(ey)}M${f(ex - ux * hd + uy * hd * 0.5)} ${f(ey - uy * hd - ux * hd * 0.5)}L${f(ex)} ${f(ey)}L${f(ex - ux * hd - uy * hd * 0.5)} ${f(ey - uy * hd + ux * hd * 0.5)}`,
          'ck-u'
        )
      );
      label(it.voie, sx - ux * 12, sy - uy * 12, 0, 'fc3');
    }
    if (it.u) {
      // flèche de tension parallèle au dipôle, de l'autre côté que le nom
      const sl = layer(2);
      const o = 0.62 * U + round;
      const sign = SOURCE.has(it.d) ? 1 : -1;
      const ax = x - n[0] * o;
      const ay = y - n[1] * o;
      const L = 0.7 * U;
      const [ex, ey] = [ax + t[0] * L * sign, ay + t[1] * L * sign];
      const [bx, by] = [ax - t[0] * L * sign, ay - t[1] * L * sign];
      const head = 9;
      const [hx, hy] = [t[0] * sign, t[1] * sign];
      sl.append(
        draw(
          `M${f(bx)} ${f(by)}L${f(ex)} ${f(ey)}M${f(ex - hx * head + hy * head * 0.5)} ${f(ey - hy * head - hx * head * 0.5)}L${f(ex)} ${f(ey)}L${f(ex - hx * head - hy * head * 0.5)} ${f(ey - hy * head + hx * head * 0.5)}`,
          'ck-u'
        )
      );
      const lo = (n[0] ? 0.14 : 0.36) * U;
      label(it.u, ax - n[0] * lo, ay - n[1] * lo, -n[0], 'fc2');
    }
  }
  return box;
}
