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
  // abscisses en échelle logarithmique : on trace en u = log10(x)
  const X = (x: number): number => (b.logx ? Math.log10(x) : x);
  const u0 = X(x0);
  const u1 = X(x1);
  const ratio = b.ortho && !b.logx ? (y1 - y0) / (x1 - x0) : 0.62;
  const H = Math.round(Math.min(900, Math.max(220, W * ratio)));
  const sx = (x: number): number => ((X(x) - u0) / (u1 - u0)) * W;
  const sy = (y: number): number => H - ((y - y0) / (y1 - y0)) * H;
  const pct = (x: number, y: number): [string, string] => [`${(sx(x) / W) * 100}%`, `${(sy(y) / H) * 100}%`];
  const d = (pts: readonly Pt[]): string =>
    pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('');
  /** Lignes brisées de y = f(x) dans la fenêtre (échantillonnées en log si besoin). */
  const curve = (f: (x: number) => number): Pt[][] =>
    b.logx
      ? sample((u) => f(10 ** u), u0, u1, y0, y1).map((l) => l.map(([u, y]): Pt => [10 ** u, y]))
      : sample(f, x0, x1, y0, y1);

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
  const decades: number[] = [];
  if (b.logx) for (let k = Math.ceil(u0 - 1e-9); k <= u1 + 1e-9 && decades.length < 40; k++) decades.push(k);
  const tx = b.logx ? decades.map((k) => 10 ** k) : niceTicks(x0, x1);
  const ty = niceTicks(y0, y1);
  if (b.grid) {
    for (const v of tx) axes.append(svg('line', { x1: sx(v), y1: 0, x2: sx(v), y2: H }, 'cv-grid'));
    if (b.logx)
      for (let k = Math.floor(u0); k < u1; k++)
        for (let m = 2; m < 10; m++) {
          const v = m * 10 ** k;
          if (v > x0 && v < x1) axes.append(svg('line', { x1: sx(v), y1: 0, x2: sx(v), y2: H }, 'cv-grid cv-minor'));
        }
    for (const v of ty) axes.append(svg('line', { x1: 0, y1: sy(v), x2: W, y2: sy(v) }, 'cv-grid'));
  }
  const ax = y0 <= 0 && y1 >= 0 ? sy(0) : H;
  const ay = !b.logx && x0 <= 0 && x1 >= 0 ? sx(0) : 0;
  axes.append(svg('line', { x1: 0, y1: ax, x2: W, y2: ax }, 'cv-axis'));
  axes.append(svg('line', { x1: ay, y1: 0, x2: ay, y2: H }, 'cv-axis'));
  tx.forEach((v, i) => {
    if (v === 0) return;
    axes.append(svg('line', { x1: sx(v), y1: ax - 4, x2: sx(v), y2: ax + 4 }, 'cv-axis'));
    // graduation au bord : alignée vers l'intérieur pour rester lisible
    const anchor = sx(v) < 14 ? 'start' : sx(v) > W - 14 ? 'end' : 'middle';
    const t = svg('text', { x: sx(v), y: Math.min(H - 4, ax + 18), 'text-anchor': anchor }, 'cv-tick');
    if (b.logx) {
      // 10 puissance k
      t.textContent = '10';
      const sup = svg('tspan', { 'baseline-shift': 'super', 'font-size': '75%' });
      sup.textContent = String(decades[i] ?? 0).replace('-', '−');
      t.append(sup);
    } else t.textContent = frNumber(v);
    axes.append(t);
  });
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

  // noms des axes : apparaissent avec le repère (avant les tracés dans l'ordre d'écriture)
  const named: HTMLElement[] = [];
  if (b.names) {
    const [nx, ny] = b.names;
    const lx = tex(nx, 'gu cv-l cv-nx');
    lx.style.top = `${(ax / H) * 100}%`;
    const ly = tex(ny, 'gu cv-l cv-ny');
    ly.style.left = `${(ay / W) * 100}%`;
    named.push(lx, ly);
  }

  const plot = svg('g', { 'clip-path': `url(#${clip})` });
  s.append(plot);
  const labels: HTMLElement[] = [];
  const label = (src: string, x: number, y: number, cls: string): HTMLElement => {
    const l = tex(src, `gu cv-l ${cls}${X(x) > u0 + (u1 - u0) * 0.6 ? ' cv-left' : ''}`);
    const [left, top] = pct(x, y);
    l.style.left = left;
    l.style.top = top;
    labels.push(l);
    return l;
  };
  const fnOf = (i: number): ((x: number) => number) | null => {
    const fi = b.items[i];
    if (!fi || fi.t !== 'fonction') return null;
    try {
      return compile(fi.expr);
    } catch {
      return null; // déjà signalé par l'analyse
    }
  };
  /** Bas du repère et bord gauche, pour les projections des lectures. */
  const yBase = y0 <= 0 && y1 >= 0 ? 0 : y0;
  const xBase = !b.logx && x0 <= 0 && x1 >= 0 ? 0 : x0;

  b.items.forEach((it, idx) => {
    switch (it.t) {
      case 'pause':
        plot.append(svg('g', {}, 'pz'));
        return;
      case 'fonction': {
        const f = fnOf(idx);
        if (!f) return;
        const g = svg('g', {}, `cv-f c${it.color}`);
        for (const line of curve(f))
          g.append(svg('path', { d: d(line), pathLength: 1 }, it.dashed ? 'gu dash' : 'gu draw'));
        plot.append(g);
        if (it.label) {
          // étiquette vers la droite, là où la courbe est visible ; un peu en retrait pour une courbe pleine,
          // afin de ne pas chevaucher l'étiquette d'une droite (asymptote) posée au bord
          const start = it.dashed ? 2 : 12;
          const us = Array.from({ length: 40 }, (_, k) => u1 - ((u1 - u0) * (k + start)) / 50);
          const at = us
            .map((u) => (b.logx ? 10 ** u : u))
            .find((x) => {
              const y = f(x);
              return Number.isFinite(y) && y > y0 + (y1 - y0) * 0.08 && y < y1 - (y1 - y0) * 0.08;
            });
          if (at !== undefined) label(it.label, at, f(at), `c${it.color}`);
        }
        return;
      }
      case 'point': {
        const g = svg('g', {}, 'gu cv-pt');
        g.append(svg('circle', { cx: sx(it.x), cy: sy(it.y), r: 4.5 }));
        plot.append(g);
        if (it.label) label(it.label, it.x, it.y, 'cv-ptl');
        return;
      }
      case 'tangente': {
        const f = fnOf(it.f);
        if (!f) return;
        const e = Math.max(1e-7, Math.abs(it.a) * 1e-6);
        const m = (f(it.a + e) - f(it.a - e)) / (2 * e);
        const fa = f(it.a);
        if (!Number.isFinite(m) || !Number.isFinite(fa)) return;
        const g = svg('g', {}, `cv-f cv-tg c${it.color}`);
        for (const line of curve((x) => fa + m * (x - it.a)))
          g.append(svg('path', { d: d(line), pathLength: 1 }, 'gu draw'));
        plot.append(g);
        if (it.label) {
          const at = it.a + (b.logx ? it.a : (x1 - x0) * 0.18);
          label(it.label, at, fa + m * (at - it.a), `c${it.color}`);
        }
        return;
      }
      case 'verticale': {
        const g = svg('g', {}, `cv-f c${it.color}`);
        g.append(svg('path', { d: `M${sx(it.x).toFixed(1)} 0V${H}` }, 'gu dash'));
        plot.append(g);
        if (it.label) label(it.label, it.x, y1 - (y1 - y0) * 0.04, `c${it.color} cv-vl`);
        return;
      }
      case 'lecture': {
        const f = fnOf(it.f);
        const y = f?.(it.x);
        if (y === undefined || !Number.isFinite(y)) return;
        const g = svg('g', {}, 'cv-rd');
        g.append(
          svg(
            'path',
            {
              d: d([
                [it.x, yBase],
                [it.x, y],
                [xBase, y]
              ])
            },
            'gu dash'
          )
        );
        const pt = svg('g', {}, 'gu cv-pt');
        pt.append(svg('circle', { cx: sx(it.x), cy: sy(y), r: 4 }));
        g.append(pt);
        plot.append(g);
        if (it.lx) label(it.lx, it.x, yBase, 'cv-lx');
        if (it.ly) label(it.ly, xBase, y, 'cv-ly');
        return;
      }
      case 'mesures': {
        const g = svg('g', {}, `cv-ms c${it.color}`);
        for (const [mx, my] of it.pts) {
          const px = sx(mx);
          const py = sy(my);
          g.append(
            svg('path', { d: `M${px - 5} ${py - 5}L${px + 5} ${py + 5}M${px - 5} ${py + 5}L${px + 5} ${py - 5}` }, 'gu')
          );
        }
        plot.append(g);
        const last = it.pts[it.pts.length - 1];
        if (it.label && last) label(it.label, last[0], last[1], `c${it.color}`);
        return;
      }
      case 'escalier': {
        const f = fnOf(it.f);
        if (!f) return;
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
        return;
      }
    }
  });
  box.append(...named, s, ...labels);
  return box;
}
