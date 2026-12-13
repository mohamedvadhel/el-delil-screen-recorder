/**
 * Rendu des tableaux de variations / de signes et des courbes.
 * Chaque élément qui apparaît d'un coup pendant l'écriture porte la classe `gu` (unité graphique) ;
 * les traits dessinés progressivement portent aussi `draw` (pathLength = 1, animé en CSS).
 * Les lignes d'un tableau portent `tvr bk` : le moteur insère une pause entre deux lignes.
 */
import { compile, type Block, type SignSlot, type VarValue } from '../core';
import { texToHtml } from './math';
import { cobweb, frNumber, niceTicks, sample, sequence, type Pt } from './plot';

type Tableau = Extract<Block, { t: 'tableau' }>;
type Courbe = Extract<Block, { t: 'courbe' }>;

const NS = 'http://www.w3.org/2000/svg';

export const h = (tag: string, cls?: string, text?: string): HTMLElement => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  cls?: string
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (cls) e.setAttribute('class', cls);
  return e;
}

/** Formule KaTeX en ligne (seul HTML inséré par innerHTML : sortie de KaTeX). */
export function tex(src: string, cls = ''): HTMLElement {
  const s = h('span', `mi ${cls}`.trim());
  const html = src ? texToHtml(src, false) : '';
  if (html) s.innerHTML = html;
  else s.textContent = src;
  return s;
}

/* ---------- tableau de variations ou de signes ---------- */

const LEVEL: Record<VarValue['pos'], number> = { h: 16, m: 50, b: 84 };

function signCell(s: SignSlot, value: boolean, edge: boolean): HTMLElement {
  const c = h('div', `tvc ${value ? 'tvv' : 'tvi'}`);
  if (s === '||') c.append(h('span', 'tvbar gu'));
  else if (s) {
    const t = s === '+' || s === '-' ? s.replace('-', '−') : s;
    c.append(s === '+' || s === '-' ? h('span', 'tvs gu', t) : tex(s, 'gu'));
    if (value && !edge) c.classList.add('tvline');
  } else if (value && !edge) c.classList.add('tvline');
  return c;
}

function arrow(from: number, to: number): HTMLElement {
  const c = h('div', 'tvc tvi tva');
  const s = svg('svg', { 'aria-hidden': 'true' }, 'gu');
  const id = `fl${Math.random().toString(36).slice(2, 9)}`;
  const defs = svg('defs');
  const m = svg('marker', {
    id,
    viewBox: '0 0 10 10',
    refX: 8,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: 'auto-start-reverse'
  });
  m.append(svg('path', { d: 'M0 0L10 5L0 10z', fill: 'currentColor' }));
  defs.append(m);
  s.append(defs, svg('line', { x1: '8%', y1: `${from}%`, x2: '92%', y2: `${to}%`, 'marker-end': `url(#${id})` }));
  c.append(s);
  return c;
}

export function renderTableau(b: Tableau): HTMLElement {
  const n = b.xs.length;
  const t = h('div', 'tv');
  const cols = Array.from({ length: n }, () => 'minmax(2.8em, auto)').join(' minmax(2.6em, 1fr) ');
  t.style.gridTemplateColumns = `max-content ${cols}`;
  t.setAttribute('role', 'table');
  t.setAttribute('aria-label', 'Tableau de variations');
  const row = (cls: string): HTMLElement => {
    const r = h('div', `tvr bk ${cls}`);
    r.setAttribute('role', 'row');
    t.append(r);
    return r;
  };
  // ligne des x
  const rx = row('tvx');
  rx.append(h('div', 'tvc tvl gu'));
  rx.lastElementChild?.append(tex(b.xLabel));
  b.xs.forEach((x, k) => {
    if (k) rx.append(h('div', 'tvc tvi'));
    const c = h('div', 'tvc tvv');
    c.append(tex(x, 'gu'));
    rx.append(c);
  });
  for (const r of b.rows) {
    if (r.t === 'pause') {
      t.append(h('i', 'pz'));
      continue;
    }
    const tr = row(r.t === 'signe' ? 'tvsg' : 'tvvar');
    const lab = h('div', 'tvc tvl gu');
    lab.append(tex(r.label));
    tr.append(lab);
    if (r.t === 'signe') {
      r.slots.forEach((s, k) => tr.append(signCell(s, k % 2 === 0, k === 0 || k === r.slots.length - 1)));
      continue;
    }
    // variation : valeurs placées en haut, au milieu ou en bas ; flèches entre deux valeurs
    r.points.forEach((p, k) => {
      if (k) {
        const prev = r.points[k - 1];
        const a = prev?.right ?? prev?.left;
        tr.append(arrow(LEVEL[a?.pos ?? 'm'], LEVEL[p.left.pos]));
      }
      const c = h('div', 'tvc tvv');
      if (p.right) {
        c.classList.add('tvforb');
        c.append(
          tex(p.left.tex, `gu tvp-${p.left.pos} tvl-side`),
          h('span', 'tvbar gu'),
          tex(p.right.tex, `gu tvp-${p.right.pos} tvr-side`)
        );
      } else c.append(tex(p.left.tex, `gu tvp-${p.left.pos}`));
      tr.append(c);
    });
  }
  return t;
}

/* ---------- courbe ---------- */

const W = 600;

export function renderCourbe(b: Courbe): HTMLElement {
  const [x0, x1] = b.x;
  const [y0, y1] = b.y;
  const ratio = b.ortho ? (y1 - y0) / (x1 - x0) : 0.62;
  const H = Math.round(Math.min(900, Math.max(220, W * ratio)));
  const sx = (x: number): number => ((x - x0) / (x1 - x0)) * W;
  const sy = (y: number): number => H - ((y - y0) / (y1 - y0)) * H;
  const pct = (x: number, y: number): [string, string] => [`${(sx(x) / W) * 100}%`, `${(sy(y) / H) * 100}%`];
  const d = (pts: readonly Pt[]): string =>
    pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('');

  const box = h('div', 'cv bk');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Courbe');
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' });
  const clip = `cv${Math.random().toString(36).slice(2, 9)}`;
  const defs = svg('defs');
  const cp = svg('clipPath', { id: clip });
  cp.append(svg('rect', { x: 0, y: 0, width: W, height: H }));
  defs.append(cp);
  s.append(defs);

  // repère : quadrillage, axes, graduations (une seule unité)
  const axes = svg('g', {}, 'gu cv-axes');
  const tx = niceTicks(x0, x1);
  const ty = niceTicks(y0, y1);
  if (b.grid) {
    for (const v of tx) axes.append(svg('line', { x1: sx(v), y1: 0, x2: sx(v), y2: H }, 'cv-grid'));
    for (const v of ty) axes.append(svg('line', { x1: 0, y1: sy(v), x2: W, y2: sy(v) }, 'cv-grid'));
  }
  const ax = y0 <= 0 && y1 >= 0 ? sy(0) : H;
  const ay = x0 <= 0 && x1 >= 0 ? sx(0) : 0;
  axes.append(svg('line', { x1: 0, y1: ax, x2: W, y2: ax }, 'cv-axis'));
  axes.append(svg('line', { x1: ay, y1: 0, x2: ay, y2: H }, 'cv-axis'));
  for (const v of tx) {
    if (v === 0) continue;
    axes.append(svg('line', { x1: sx(v), y1: ax - 4, x2: sx(v), y2: ax + 4 }, 'cv-axis'));
    const t = svg('text', { x: sx(v), y: Math.min(H - 4, ax + 18), 'text-anchor': 'middle' }, 'cv-tick');
    t.textContent = frNumber(v);
    axes.append(t);
  }
  for (const v of ty) {
    if (v === 0) continue;
    axes.append(svg('line', { x1: ay - 4, y1: sy(v), x2: ay + 4, y2: sy(v) }, 'cv-axis'));
    const t = svg(
      'text',
      { x: Math.max(4, ay - 8), y: sy(v) + 5, 'text-anchor': ay > 30 ? 'end' : 'start' },
      'cv-tick'
    );
    t.textContent = frNumber(v);
    axes.append(t);
  }
  if (ax < H && ay > 0) {
    const o = svg('text', { x: ay - 8, y: ax + 18, 'text-anchor': 'end' }, 'cv-tick');
    o.textContent = 'O';
    axes.append(o);
  }
  s.append(axes);

  const plot = svg('g', { 'clip-path': `url(#${clip})` });
  s.append(plot);
  const labels: HTMLElement[] = [];
  const label = (src: string, x: number, y: number, cls: string): void => {
    const l = tex(src, `gu cv-l ${cls}${x > x0 + (x1 - x0) * 0.6 ? ' cv-left' : ''}`);
    const [left, top] = pct(x, y);
    l.style.left = left;
    l.style.top = top;
    labels.push(l);
  };

  for (const it of b.items) {
    if (it.t === 'pause') {
      plot.append(svg('g', {}, 'pz'));
      continue;
    }
    if (it.t === 'fonction') {
      let f: (x: number) => number;
      try {
        f = compile(it.expr);
      } catch {
        continue; // déjà signalé par l'analyse
      }
      const g = svg('g', {}, `cv-f c${it.color}`);
      for (const line of sample(f, x0, x1, y0, y1))
        g.append(svg('path', { d: d(line), pathLength: 1 }, it.dashed ? 'gu dash' : 'gu draw'));
      plot.append(g);
      if (it.label) {
        // étiquette près du bord droit, là où la courbe est visible
        const xs = Array.from({ length: 40 }, (_, k) => x1 - ((x1 - x0) * (k + 2)) / 50);
        const at = xs.find((x) => {
          const y = f(x);
          return Number.isFinite(y) && y > y0 + (y1 - y0) * 0.08 && y < y1 - (y1 - y0) * 0.08;
        });
        if (at !== undefined) label(it.label, at, f(at), `c${it.color}`);
      }
    } else if (it.t === 'point') {
      const g = svg('g', {}, 'gu cv-pt');
      g.append(svg('circle', { cx: sx(it.x), cy: sy(it.y), r: 4.5 }));
      plot.append(g);
      if (it.label) label(it.label, it.x, it.y, 'cv-ptl');
    } else {
      const fi = b.items[it.f];
      if (!fi || fi.t !== 'fonction') continue;
      let f: (x: number) => number;
      try {
        f = compile(fi.expr);
      } catch {
        continue;
      }
      const u = sequence(f, it.u0, it.n);
      const g = svg('g', {}, 'cv-esc');
      for (const [a, c] of cobweb(u)) g.append(svg('path', { d: d([a, c]), pathLength: 1 }, 'gu draw'));
      // projections sur l'axe des abscisses et noms des termes
      u.forEach((v, k) => {
        if (k)
          g.append(
            svg(
              'path',
              {
                d: d([
                  [v, v],
                  [v, 0]
                ])
              },
              'gu dash cv-proj'
            )
          );
        const t = svg(
          'text',
          { x: sx(v), y: Math.min(H - 6, (y0 <= 0 && y1 >= 0 ? sy(0) : H) + 34), 'text-anchor': 'middle' },
          'gu cv-un'
        );
        t.append(document.createTextNode(it.name));
        const sub = svg('tspan', { 'baseline-shift': 'sub', 'font-size': '75%' });
        sub.textContent = String(k);
        t.append(sub);
        g.append(t);
      });
      plot.append(g);
    }
  }
  box.append(s, ...labels);
  return box;
}
