/**
 * Rendu du bloc @chimie (src/core/chimie.ts) : tableau d'avancement (ligne par ligne, comme au tableau),
 * axe des pH avec domaines de prédominance, formules semi-développées, montages.
 */
import type { Block, Diagnostic } from '../core';
import { parseChimie, type ChimItem, type Species } from '../core/chimie';
import { h, svg, tex } from './graph';
import { renderScene } from './scene';

type Sci = Extract<Block, { t: 'sci' }>;
type Avancement = Extract<ChimItem, { t: 'avancement' }>;

/** Nombre en LaTeX, trois chiffres significatifs, puissance de dix pour les petites quantités. */
export function qty(v: number): string {
  if (Math.abs(v) < 1e-15) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e < -2 || e > 4) {
    const m = v / 10 ** e;
    return `${fr(m)}\\times10^{${e}}`;
  }
  return fr(v);
}
const fr = (v: number): string => String(+v.toPrecision(3)).replace('-', '-').replace('.', '{,}');

export function renderChimie(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseChimie(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Chimie : ${diag[0]?.message ?? 'erreur'}`);
  const box = h('div', 'chm');
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else if (it.t === 'avancement') box.append(table(it));
    else if (it.t === 'ph') box.append(phAxis(it));
    else if (it.t === 'formule') box.append(formule(it));
    else box.append(renderScene(it.items, `Montage : ${it.kind}`, 'chm-m'));
  }
  return box;
}

/* ---------- tableau d'avancement ---------- */

/** Quantité « en cours » : n0 − a·x pour un réactif, n0 + a·x pour un produit. */
function during(s: Species): string {
  const ax = `${s.coef === 1 ? '' : fr(s.coef)}x`;
  if (s.n0 === 'exces') return '\\text{excès}';
  const n0 = typeof s.n0 === 'number' ? qty(s.n0) : s.n0;
  if (s.side === 'p') return n0 === '0' ? ax : `${n0} + ${ax}`;
  return `${n0} - ${ax}`;
}
function at(s: Species, x: number): string {
  if (s.n0 === 'exces') return '\\text{excès}';
  if (typeof s.n0 !== 'number') return during(s).replace(/x$/, `x`);
  return qty(s.n0 + (s.side === 'p' ? 1 : -1) * s.coef * x);
}

function table(it: Avancement): HTMLElement {
  const n = it.species.length;
  const t = h('div', 'tv tav');
  t.style.gridTemplateColumns = `max-content max-content repeat(${n}, max-content)`;
  t.setAttribute('role', 'table');
  t.setAttribute('aria-label', 'Tableau d’avancement');
  const row = (cls = ''): HTMLElement => {
    const r = h('div', `tvr bk ${cls}`.trim());
    r.setAttribute('role', 'row');
    t.append(r);
    return r;
  };
  const cell = (r: HTMLElement, src: string, cls = ''): void => {
    const c = h('div', `tvc ${cls}`.trim());
    c.append(tex(src, 'gu'));
    r.append(c);
  };
  // équation : une cellule par espèce, la flèche entre réactifs et produits
  const eq = row('tvx');
  cell(eq, '\\text{Équation}', 'tvl');
  cell(eq, '');
  it.species.forEach((s, k) => {
    const prev = it.species[k - 1];
    const sign = k === 0 ? '' : prev && prev.side !== s.side ? '\\longrightarrow\\;' : '+\\;';
    cell(eq, `${sign}${s.coef === 1 ? '' : fr(s.coef)}\\,${s.tex}`);
  });
  const head = row();
  cell(head, '\\text{État}', 'tvl');
  cell(head, `\\text{Avancement (${it.unit})}`);
  cell(head, `\\text{Quantités de matière (${it.unit})}`, 'tav-span');
  (head.lastElementChild as HTMLElement).style.gridColumn = `span ${n}`;
  const line = (state: string, x: string, vals: string[], cls = ''): void => {
    const r = row(cls);
    cell(r, state, 'tvl');
    cell(r, x);
    vals.forEach((v, k) => cell(r, v, it.limit.includes(k) && cls === 'tav-fin' ? 'tav-lim' : ''));
  };
  line(
    '\\text{initial}',
    'x = 0',
    it.species.map((s) => (s.n0 === 'exces' ? '\\text{excès}' : typeof s.n0 === 'number' ? qty(s.n0) : s.n0))
  );
  line('\\text{en cours}', 'x', it.species.map(during));
  if (it.xmax !== null) {
    const xm = it.xmax;
    line(
      '\\text{final}',
      `x_{\\max} = ${qty(xm)}`,
      it.species.map((s) => at(s, xm)),
      'tav-fin'
    );
    if (it.xf !== null) {
      const xf = it.xf;
      line(
        '\\text{final réel}',
        `x_f = ${qty(xf)}`,
        it.species.map((s) => at(s, xf))
      );
    }
  } else
    line(
      '\\text{final}',
      'x_{\\max}',
      it.species.map((s) => during(s).replace(/x$/, 'x_{\\max}')),
      'tav-fin'
    );
  // bilan : réactif limitant, taux d'avancement final
  const lim = it.limit.map((k) => it.species[k]?.tex ?? '').join(',\\ ');
  const notes: string[] = [];
  if (lim) notes.push(`\\text{Réactif limitant : }${lim}`);
  if (it.xmax !== null && it.xf !== null) notes.push(`\\tau = \\dfrac{x_f}{x_{\\max}} = ${fr(it.xf / it.xmax)}`);
  if (notes.length) {
    const r = row('tav-note');
    const c = h('div', 'tvc tvl');
    c.style.gridColumn = `1 / span ${n + 2}`;
    c.append(tex(notes.join('\\qquad'), 'gu'));
    r.append(c);
  }
  return t;
}

/* ---------- axe des pH ---------- */

function phAxis(it: Extract<ChimItem, { t: 'ph' }>): HTMLElement {
  const W = 600;
  const rowH = 46;
  const H = 90 + rowH * it.couples.length;
  const x = (ph: number): number => 24 + (ph / 14) * (W - 80);
  const box = h('div', 'cv fg chm-ph bk');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Diagramme de prédominance');
  const view = { viewBox: `0 0 ${W} ${H}` };
  const base = svg('svg', view);
  box.append(base);
  const label = (src: string, px: number, py: number, cls: string): void => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    box.append(l);
  };
  const y0 = H - 54;
  const axis = svg('svg', view, 'fg-c fc1');
  const ticks = Array.from({ length: 15 }, (_, k) => `M${x(k)} ${y0 - 4}v8`).join('');
  axis.append(
    svg(
      'path',
      {
        d: `M${x(0)} ${y0}H${x(14) + 12}M${x(14) + 4} ${y0 - 5}L${x(14) + 12} ${y0}L${x(14) + 4} ${y0 + 5}${ticks}`,
        pathLength: 1,
        fill: 'none'
      },
      'gu draw fg-line'
    )
  );
  box.append(axis);
  for (let k = 0; k <= 14; k += 2) label(String(k), x(k), y0 + 18, 'fc1 chm-tk');
  label('\\text{pH}', x(14) + 22, y0, 'fc1');
  const sorted = [...it.couples].sort((a, b) => a.pka - b.pka);
  sorted.forEach((c, k) => {
    const y = 26 + k * rowH;
    const s = svg('svg', view, 'fg-c fc1');
    const px = x(c.pka);
    s.append(
      svg('path', { d: `M${px} ${y + 10}V${y0}`, pathLength: 1, fill: 'none' }, 'gu dash chm-pka'),
      svg('path', { d: `M${x(0)} ${y + 10}H${px - 3}`, pathLength: 1, fill: 'none' }, 'gu draw chm-acid'),
      svg('path', { d: `M${px + 3} ${y + 10}H${x(14)}`, pathLength: 1, fill: 'none' }, 'gu draw chm-base')
    );
    box.append(s);
    label(c.acid, (x(0) + px) / 2, y - 4, 'fc3');
    label(c.base, (px + x(14)) / 2, y - 4, 'fc2');
    label(`\\text{p}K_a = ${fr(c.pka)}`, px, y0 - 14 - k * 0, 'fc1 chm-pk');
  });
  if (it.mark) {
    const s = svg('svg', view, 'fg-c fc3');
    const px = x(it.mark.v);
    s.append(
      svg(
        'path',
        {
          d: `M${px} ${y0 + 2}V${y0 - 22}M${px - 5} ${y0 - 8}L${px} ${y0 + 2}L${px + 5} ${y0 - 8}`,
          pathLength: 1,
          fill: 'none'
        },
        'gu draw fg-line'
      )
    );
    box.append(s);
    label(it.mark.label, px, y0 + 40, 'fc3');
  }
  return box;
}

/* ---------- formule semi-développée ---------- */

function formule(it: Extract<ChimItem, { t: 'formule' }>): HTMLElement {
  const DX = 74;
  const DY = 58;
  const xs = it.atoms.map((a) => a.x);
  const ys = it.atoms.map((a) => a.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 50;
  const W = (x1 - x0) * DX + 2 * pad;
  const H = (y1 - y0) * DY + 2 * pad + (it.name ? 30 : 0);
  const P = (a: { x: number; y: number }): [number, number] => [pad + (a.x - x0) * DX, pad + (y1 - a.y) * DY];
  const box = h('div', 'cv fg chm-f bk');
  box.style.maxWidth = `${Math.round(W)}px`;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Formule semi-développée');
  const view = { viewBox: `0 0 ${W.toFixed(0)} ${H.toFixed(0)}` };
  box.append(svg('svg', view));
  const put = (src: string, px: number, py: number, cls: string): void => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    box.append(l);
  };
  // chaque groupe puis la liaison qui le relie au précédent : la formule s'écrit de gauche à droite
  const s = svg('svg', view, 'fg-c fc1');
  box.append(s);
  it.atoms.forEach((a, k) => {
    const bond = it.bonds.find((b) => b.b === k);
    if (bond) {
      const from = it.atoms[bond.a];
      if (from) {
        const [ax, ay] = P(from);
        const [bx, by] = P(a);
        const L = Math.hypot(bx - ax, by - ay);
        const [ux, uy] = [(bx - ax) / L, (by - ay) / L];
        const gap = Math.abs(ux) > 0.5 ? 26 : 13;
        const [sx, sy, ex, ey] = [ax + ux * gap, ay + uy * gap, bx - ux * gap, by - uy * gap];
        let d = '';
        const offs = bond.order === 1 ? [0] : bond.order === 2 ? [-3, 3] : [-5, 0, 5];
        for (const o of offs)
          d += `M${(sx - uy * o).toFixed(1)} ${(sy + ux * o).toFixed(1)}L${(ex - uy * o).toFixed(1)} ${(ey + ux * o).toFixed(1)}`;
        const line = svg('svg', view, 'fg-c fc1');
        line.append(svg('path', { d, pathLength: 1, fill: 'none' }, 'gu draw fg-mark'));
        box.append(line);
      }
    }
    const [px, py] = P(a);
    put(a.tex, px, py, 'fc1');
  });
  for (const g of it.groups) {
    const pts = g.atoms
      .map((k) => it.atoms[k])
      .filter((a): a is NonNullable<typeof a> => !!a)
      .map(P);
    const gx = pts.map((p) => p[0]);
    const gy = pts.map((p) => p[1]);
    const [l, r, t, b] = [Math.min(...gx) - 34, Math.max(...gx) + 34, Math.min(...gy) - 20, Math.max(...gy) + 20];
    const layer = svg('svg', view, 'fg-c fc3');
    layer.append(
      svg('rect', { x: l, y: t, width: r - l, height: b - t, rx: 12, pathLength: 1, fill: 'none' }, 'gu dash fg-mark')
    );
    box.append(layer);
    if (g.label) put(`\\text{${g.label}}`, (l + r) / 2, b + 14, 'fc3 chm-g');
  }
  if (it.name) put(`\\text{${it.name}}`, W / 2, H - 18, 'fc2');
  return box;
}
