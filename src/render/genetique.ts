/**
 * Rendu du bloc @genetique (src/core/genetique.ts) : échiquier de croisement, arbre généalogique,
 * carte factorielle, tableau de traduction ADN → ARNm → protéine.
 */
import type { Block, Diagnostic } from '../core';
import {
  parseGenetique,
  type Carte,
  type Cross,
  type Gamete,
  type Pedigree,
  type Person,
  type Traduction
} from '../core/genetique';
import { h, svg, tex } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;

export function renderGenetique(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseGenetique(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Génétique : ${diag[0]?.message ?? 'erreur'}`);
  const box = h('div', 'gen');
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else if (it.t === 'croisement') box.append(...echiquier(it));
    else if (it.t === 'arbre') box.append(arbre(it));
    else if (it.t === 'carte') box.append(carte(it));
    else box.append(...traduction(it));
  }
  return box;
}

const frac = (num: number, den: number): string => (den === 1 ? String(num) : `\\tfrac{${num}}{${den}}`);
/** Allèle en LaTeX : « X^A » → X^{A}. */
const al = (a: string): string => (a.startsWith('X^') ? `X^{${a.slice(2)}}` : a);
/** Paire d'allèles, dominant d'abord (« aA » → « Aa », « X^aX^A » → « X^AX^a », Y en second). */
function pair([u, v]: string[]): string {
  const [x = '', y = ''] = [u, v];
  if (x === 'Y' || y === 'Y') return al(x === 'Y' ? y : x) + 'Y';
  const key = (s: string): string => s.replace('X^', '');
  const first = key(x) === key(x).toUpperCase() || key(y) !== key(y).toUpperCase() ? [x, y] : [y, x];
  return first.map(al).join('');
}
const gameteTex = (g: Gamete, linked: boolean): string =>
  `${linked ? `\\underline{${g.alleles.map(al).join('')}}` : g.alleles.map(al).join('\\,')}`;

/* ---------- échiquier ---------- */

function echiquier(it: Cross): HTMLElement[] {
  const t = h('div', 'tv gen-e');
  t.style.gridTemplateColumns = `max-content repeat(${it.g2.length}, max-content)`;
  t.setAttribute('role', 'table');
  t.setAttribute('aria-label', 'Échiquier de croisement');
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
  const genoTex = (cellPairs: string[][]): string =>
    it.linked
      ? `\\dfrac{${cellPairs.map((p) => al(p[0] ?? '')).join('')}}{${cellPairs.map((p) => al(p[1] ?? '')).join('')}}`
      : cellPairs.map(pair).join('');
  const head = row('tvx');
  cell(head, '\\text{gamètes}', 'tvl gen-c');
  for (const g of it.g2) cell(head, `${gameteTex(g, it.linked)}\\ \\scriptstyle(${frac(...fr(g.p))})`, 'gen-g');
  it.g1.forEach((g, i) => {
    const r = row();
    cell(r, `${gameteTex(g, it.linked)}\\ \\scriptstyle(${frac(...fr(g.p))})`, 'tvl gen-g');
    it.g2.forEach((_, j) => cell(r, genoTex(it.cells[i]?.[j] ?? [])));
  });
  // proportions phénotypiques, phénotypes entre crochets
  const p = h('p', 'gen-p bk');
  const parts = it.pheno.map((x) => {
    const sex = x.label.endsWith(' ♂') ? '\\ \\text{(mâles)}' : x.label.endsWith(' ♀') ? '\\ \\text{(femelles)}' : '';
    const lab = x.label
      .replace(/ [♂♀]$/, '')
      .split(' ')
      .map(al)
      .join(',');
    return `[${lab}]${sex} : ${frac(x.num, x.den)}`;
  });
  p.append(tex(`\\text{Phénotypes : }${parts.join('\\quad ; \\quad ')}`, 'gu'));
  return [t, p];
}
const fr = (p: number): [number, number] => {
  for (let d = 1; d <= 1000; d++) {
    const n = Math.round(p * d);
    if (Math.abs(n / d - p) < 1e-9) return [n, d];
  }
  return [Math.round(p * 1000), 1000];
};

/* ---------- arbre généalogique ---------- */

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

/** Abscisses : génération I dans l'ordre des rangs ; les fratries centrées sous leurs parents, sans chevauchement. */
export function layoutPedigree(people: readonly Person[]): Map<string, number> {
  const x = new Map<string, number>();
  const gens = [...new Set(people.map((p) => p.gen))].sort((a, b) => a - b);
  for (const g of gens) {
    const row = people.filter((p) => p.gen === g).sort((a, b) => a.rank - b.rank);
    let prev = -Infinity;
    for (const p of row) {
      let target = prev + 1;
      if (p.parents) {
        const [a = 0, b = 0] = p.parents.map((q) => x.get(q) ?? 0);
        const sibs = row.filter((q) => q.parents && q.parents.join() === p.parents?.join());
        const k = sibs.indexOf(p);
        target = (a + b) / 2 - (sibs.length - 1) / 2 + k;
      } else if (prev === -Infinity) target = 0;
      const v = Math.max(prev + 1, target);
      x.set(p.id, v);
      prev = v;
    }
  }
  return x;
}

function arbre(it: Pedigree): HTMLElement {
  const xs = layoutPedigree(it.people);
  const all = [...xs.values()];
  const minX = Math.min(...all);
  const maxX = Math.max(...all);
  const gens = [...new Set(it.people.map((p) => p.gen))].sort((a, b) => a - b);
  const U = 70;
  const S = 26; // côté du symbole
  const left = 60;
  const W = left + (maxX - minX) * U + 50;
  const H = 30 + (gens.length - 1) * 100 + 60;
  const P = (p: Person): [number, number] => [
    left + ((xs.get(p.id) ?? 0) - minX) * U,
    30 + (p.gen - (gens[0] ?? 1)) * 100 + S / 2
  ];
  const box = h('div', 'cv fg gen-a bk');
  box.style.maxWidth = `${Math.round(W)}px`;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Arbre généalogique');
  const view = { viewBox: `0 0 ${W.toFixed(0)} ${H.toFixed(0)}` };
  box.append(svg('svg', view));
  const label = (src: string, px: number, py: number, cls: string): void => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    box.append(l);
  };
  const byId = new Map(it.people.map((p) => [p.id, p]));
  const f = (v: number): string => v.toFixed(1);
  // génération par génération : les individus, puis les liens vers la génération suivante
  for (const g of gens) {
    const row = it.people.filter((p) => p.gen === g);
    label(`\\text{${ROMAN[g] ?? g}}`, 22, 30 + (g - (gens[0] ?? 1)) * 100 + S / 2, 'fc1 gen-gn');
    for (const p of row) {
      const [cx, cy] = P(p);
      const s = svg('svg', view, `fg-c ${p.etat === 'sain' ? 'fc1' : 'fc3'}`);
      const r = S / 2;
      const d =
        p.sexe === 'homme'
          ? `M${f(cx - r)} ${f(cy - r)}h${S}v${S}h${-S}Z`
          : p.sexe === 'femme'
            ? `M${f(cx + r)} ${f(cy)}A${r} ${r} 0 1 0 ${f(cx - r)} ${f(cy)}A${r} ${r} 0 1 0 ${f(cx + r)} ${f(cy)}Z`
            : `M${f(cx)} ${f(cy - r - 3)}l${r + 3} ${r + 3}l${-r - 3} ${r + 3}l${-r - 3} ${-r - 3}Z`;
      if (p.etat === 'atteint') s.append(svg('path', { d }, 'gu gen-fill'));
      s.append(svg('path', { d, pathLength: 1, fill: 'none' }, 'gu draw gen-sym'));
      if (p.etat === 'porteur') s.append(svg('circle', { cx: f(cx), cy: f(cy), r: 4 }, 'gu gen-fill'));
      box.append(s);
      label(String(p.rank), cx, cy + r + 13, 'fc1 gen-rk');
    }
    // couples ayant des enfants dans la génération suivante
    const kids = it.people.filter((c) => c.parents && byId.get(c.parents[0])?.gen === g);
    const couples = [...new Set(kids.map((c) => c.parents?.join(' ') ?? ''))];
    for (const cp of couples) {
      const [a, b] = cp.split(' ').map((id) => byId.get(id));
      if (!a || !b) continue;
      const [ax, ay] = P(a);
      const [bx, by] = P(b);
      const [lx, rx] = ax < bx ? [ax, bx] : [bx, ax];
      const mid = (ax + bx) / 2;
      const sibs = kids.filter((c) => c.parents?.join(' ') === cp).map(P);
      const ky = (sibs[0]?.[1] ?? ay + 100) - S / 2;
      const bar = ky - 22;
      const sx = sibs.map((q) => q[0]);
      let dd = `M${f(lx + S / 2)} ${f(ay)}H${f(rx - S / 2)}M${f(mid)} ${f(Math.max(ay, by))}V${f(bar)}`;
      dd += `M${f(Math.min(mid, ...sx))} ${f(bar)}H${f(Math.max(mid, ...sx))}`;
      for (const q of sx) dd += `M${f(q)} ${f(bar)}V${f(ky)}`;
      const s = svg('svg', view, 'fg-c fc1');
      s.append(svg('path', { d: dd, pathLength: 1, fill: 'none' }, 'gu draw fg-line'));
      box.append(s);
    }
  }
  return box;
}

/* ---------- carte factorielle ---------- */

function carte(it: Carte): HTMLElement {
  const W = 600;
  const H = 120;
  const p0 = it.genes[0]?.pos ?? 0;
  const p1 = it.genes[it.genes.length - 1]?.pos ?? 1;
  const x = (v: number): number => 40 + ((v - p0) / (p1 - p0 || 1)) * (W - 80);
  const y = 58;
  const box = h('div', 'cv fg gen-m bk');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Carte factorielle');
  const view = { viewBox: `0 0 ${W} ${H}` };
  box.append(svg('svg', view));
  const label = (src: string, px: number, py: number, cls: string): void => {
    const l = tex(src, `gu fg-l ${cls}`);
    l.style.left = `${(px / W) * 100}%`;
    l.style.top = `${(py / H) * 100}%`;
    box.append(l);
  };
  const s = svg('svg', view, 'fg-c fc1');
  s.append(
    svg('rect', { x: 20, y: y - 9, width: W - 40, height: 18, rx: 9, pathLength: 1, fill: 'none' }, 'gu draw fg-line')
  );
  box.append(s);
  it.genes.forEach((g, k) => {
    const t = svg('svg', view, 'fg-c fc3');
    t.append(svg('path', { d: `M${x(g.pos)} ${y - 15}V${y + 15}`, pathLength: 1, fill: 'none' }, 'gu draw fg-line'));
    box.append(t);
    label(g.name, x(g.pos), y - 28, 'fc3');
    const next = it.genes[k + 1];
    if (next) {
      const d = next.pos - g.pos;
      label(
        `${String(+d.toFixed(2)).replace('.', '{,}')}\\ \\text{cM}`,
        (x(g.pos) + x(next.pos)) / 2,
        y + 32,
        'fc2 gen-d'
      );
    }
  });
  return box;
}

/* ---------- traduction ---------- */

const EFFET: Record<string, string> = {
  silencieuse: 'mutation silencieuse : même acide aminé',
  'faux-sens': 'mutation faux-sens : un acide aminé change',
  'non-sens': 'mutation non-sens : codon stop, protéine raccourcie'
};

function traduction(it: Traduction): HTMLElement[] {
  const n = it.codons.length;
  const t = h('div', 'tv gen-t');
  t.style.gridTemplateColumns = `max-content repeat(${n}, max-content)`;
  t.setAttribute('role', 'table');
  t.setAttribute('aria-label', it.mut ? 'Traduction après mutation' : 'Traduction');
  const row = (head: string, vals: string[], cls = ''): void => {
    const r = h('div', `tvr bk ${cls}`.trim());
    r.setAttribute('role', 'row');
    const c0 = h('div', 'tvc tvl');
    c0.append(tex(`\\text{${head}}`, 'gu'));
    r.append(c0);
    vals.forEach((v, k) => {
      const c = h('div', `tvc gen-cod${it.mut?.index === k ? ' gen-mut' : ''}`);
      c.append(h('span', 'gu', v));
      r.append(c);
    });
    t.append(r);
  };
  const adn = Array.from({ length: n }, (_, k) => it.adn.slice(3 * k, 3 * k + 3));
  row(it.brin === 'codant' ? 'ADN (brin codant)' : 'ADN (brin transcrit)', adn, 'tvx');
  row('ARNm', it.codons);
  row('Acides aminés', it.aa);
  if (!it.mut) return [t];
  const p = h('p', 'gen-p bk');
  p.append(h('span', 'gu', `Base ${it.mut.pos} : ${it.mut.from} → ${it.mut.to}, ${EFFET[it.mut.effet] ?? ''}.`));
  return [t, p];
}
