/**
 * Diagrammes de prépa (bloc @diagramme) : diagrammes de Bode des filtres usuels, portraits de phase
 * (oscillateur amorti, pendule simple), cycles thermodynamiques dans le diagramme de Clapeyron (P, V),
 * diagramme potentiel-pH du fer et de l'eau. Tout est calculé ici. TypeScript pur, sans DOM.
 */
import { frn, linTicks, logTicks, type Ink, type P2, type Plot, type PlotItem } from './diagram';
import type { Diagnostic } from './types';

export class DiagError extends Error {}

export type DiagItem = { t: 'plot'; plot: Plot } | { t: 'note'; tex: string } | { t: 'pause' };

export function params(src: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of src.split(';')) {
    const p = part.trim();
    if (!p) continue;
    const m = /^([^\s=:]+)\s*[=:]?\s*([+-]?\d+(?:[.,]\d+)?(?:e-?\d+)?)$/i.exec(p);
    if (!m) throw new DiagError(`Paramètre « ${p} » : écrire « nom=nombre ».`);
    out.set((m[1] ?? '').toLowerCase(), Number((m[2] ?? '').replace(',', '.')));
  }
  return out;
}
export const get = (p: Map<string, number>, k: string, d: number): number => p.get(k) ?? d;

/* ---------- Bode ---------- */

type Cx = [number, number];
const cdiv = (a: Cx, b: Cx): Cx => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};

export const FILTRES = {
  'passe-bas': { name: 'passe-bas du premier ordre', H: (x: number): Cx => cdiv([1, 0], [1, x]) },
  'passe-haut': { name: 'passe-haut du premier ordre', H: (x: number): Cx => cdiv([0, x], [1, x]) },
  'passe-bas2': {
    name: 'passe-bas du second ordre',
    H: (x: number, Q: number): Cx => cdiv([1, 0], [1 - x * x, x / Q])
  },
  'passe-haut2': {
    name: 'passe-haut du second ordre',
    H: (x: number, Q: number): Cx => cdiv([-x * x, 0], [1 - x * x, x / Q])
  },
  'passe-bande': {
    name: 'passe-bande du second ordre',
    H: (x: number, Q: number): Cx => cdiv([1, 0], [1, Q * (x - 1 / x)])
  }
} as const;
type Filtre = keyof typeof FILTRES;

/** Gain en décibels et phase en degrés (déroulée, continue) de H(jx). */
export function bodePoint(f: Filtre, x: number, Q: number): { g: number; phi: number } {
  const [re, im] = FILTRES[f].H(x, Q);
  return { g: 20 * Math.log10(Math.hypot(re, im)), phi: (Math.atan2(im, re) * 180) / Math.PI };
}

function bode(kind: string, p: Map<string, number>, out: DiagItem[]): void {
  const f = kind as Filtre;
  if (!(f in FILTRES)) throw new DiagError(`Filtre « ${kind} » : ${Object.keys(FILTRES).join(', ')}.`);
  const Q = get(p, 'q', Math.SQRT1_2);
  if (!(Q > 0)) throw new DiagError('Bode : facteur de qualité Q > 0.');
  const x0 = 1e-2;
  const x1 = 1e2;
  const gain: P2[] = [];
  const phase: P2[] = [];
  let prev = 0;
  for (let i = 0; i <= 400; i++) {
    const x = x0 * (x1 / x0) ** (i / 400);
    const b = bodePoint(f, x, Q);
    // phase continue : on retire les sauts de 360°
    let phi = b.phi;
    while (i && phi - prev > 180) phi -= 360;
    while (i && phi - prev < -180) phi += 360;
    prev = phi;
    gain.push([x, b.g]);
    phase.push([x, phi]);
  }
  // asymptotes (droites en coordonnées log)
  const L = (x: number): number => 20 * Math.log10(x);
  const asym: Record<Filtre, [(x: number) => number, (x: number) => number]> = {
    'passe-bas': [() => 0, (x) => -L(x)],
    'passe-haut': [(x) => L(x), () => 0],
    'passe-bas2': [() => 0, (x) => -2 * L(x)],
    'passe-haut2': [(x) => 2 * L(x), () => 0],
    'passe-bande': [(x) => L(x) - L(Q), (x) => -L(x) - L(Q)]
  };
  const [lo, hi] = asym[f];
  const gs = gain.map((q) => q[1]);
  const gmin = Math.max(-80, Math.min(...gs, lo(x0), hi(x1)));
  const gmax = Math.max(...gs, 0) + 5;
  const ymin = Math.floor(gmin / 20) * 20;
  const xAxis = { min: x0, max: x1, log: true, label: 'x = \\omega/\\omega_0', ticks: logTicks(x0, x1) };
  const clip = (pts: P2[]): P2[] => pts.filter((q) => q[1] >= ymin - 1 && q[1] <= gmax + 1);
  const items: PlotItem[] = [
    {
      t: 'curve',
      pts: clip([
        [x0, lo(x0)],
        [1, lo(1)]
      ]),
      color: 2,
      style: 'dash'
    },
    {
      t: 'curve',
      pts: clip([
        [1, hi(1)],
        [x1, hi(x1)]
      ]),
      color: 2,
      style: 'dash'
    },
    { t: 'curve', pts: clip(gain), color: 3, style: 'line' }
  ];
  out.push({
    t: 'plot',
    plot: {
      title: `Gain du filtre ${FILTRES[f].name}`,
      x: xAxis,
      y: { min: ymin, max: gmax, label: 'G_{\\mathrm{dB}}', ticks: linTicks(ymin, gmax, 5) },
      items,
      ratio: 0.42
    }
  });
  const ph = phase.map((q) => q[1]);
  const pmin = Math.floor(Math.min(...ph) / 45) * 45;
  const pmax = Math.ceil(Math.max(...ph) / 45) * 45;
  out.push({
    t: 'plot',
    plot: {
      title: `Phase du filtre ${FILTRES[f].name}`,
      x: xAxis,
      y: {
        min: pmin - 5,
        max: pmax + 5,
        label: '\\varphi\\ (^\\circ)',
        ticks: Array.from({ length: (pmax - pmin) / 45 + 1 }, (_, k) => pmin + 45 * k)
          .filter((v) => (pmax - pmin > 180 ? v % 90 === 0 : true))
          .map((v) => ({ v, text: frn(v) }))
      },
      items: [{ t: 'curve', pts: phase, color: 3, style: 'line' }],
      ratio: 0.32
    }
  });
  const notes: string[] = [];
  const order2 = f.endsWith('2') || f === 'passe-bande';
  notes.push(
    order2
      ? `\\text{Pentes des asymptotes : } ${f === 'passe-bande' ? '\\pm 20' : '\\pm 40'}\\ \\text{dB/décade}\\qquad Q = ${frn(Q, 3)}`
      : `\\text{Pente de l’asymptote : } \\pm 20\\ \\text{dB/décade}\\qquad G(\\omega_0) = ${frn(bodePoint(f, 1, Q).g, 1)}\\ \\text{dB}`
  );
  if ((f === 'passe-bas2' || f === 'passe-haut2') && Q > Math.SQRT1_2) {
    const xr = Math.sqrt(1 - 1 / (2 * Q * Q));
    const r = f === 'passe-bas2' ? xr : 1 / xr;
    notes.push(
      `\\text{Résonance en } x_r = ${frn(r, 3)}\\ \\text{: } G_{\\max} = ${frn(bodePoint(f, r, Q).g, 1)}\\ \\text{dB}`
    );
  }
  if (f === 'passe-bande')
    notes.push(`\\text{Bande passante à } -3\\ \\text{dB : } \\Delta x = 1/Q = ${frn(1 / Q, 3)}`);
  for (const n of notes) out.push({ t: 'note', tex: n });
}

/* ---------- portraits de phase ---------- */

type Deriv = (x: number, v: number) => [number, number];
function rk4(f: Deriv, x: number, v: number, h: number, n: number, stop: (x: number, v: number) => boolean): P2[] {
  const pts: P2[] = [[x, v]];
  for (let i = 0; i < n; i++) {
    const [a1, b1] = f(x, v);
    const [a2, b2] = f(x + (h / 2) * a1, v + (h / 2) * b1);
    const [a3, b3] = f(x + (h / 2) * a2, v + (h / 2) * b2);
    const [a4, b4] = f(x + h * a3, v + h * b3);
    x += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    v += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    pts.push([x, v]);
    if (stop(x, v)) break;
  }
  return pts;
}

function phase(kind: string, p: Map<string, number>, out: DiagItem[]): void {
  const items: PlotItem[] = [];
  if (kind === 'pendule') {
    // ω²/2 − cos θ = E : orbites fermées (E < 1), séparatrice (E = 1), révolutions (E > 1)
    const lim = 1.5 * Math.PI;
    const N = 200;
    for (const E of [-0.6, 0, 0.6, 1, 1.6, 2.4]) {
      const sep = E === 1;
      const style = sep ? 'dash' : 'line';
      const color: Ink = sep ? 2 : 3;
      // demi-largeur en θ : point de rebroussement (ω = 0) ou toute la fenêtre
      const half = E < 1 ? Math.acos(-E) : sep ? Math.PI : lim;
      for (const c of E <= 1 ? [-2 * Math.PI, 0, 2 * Math.PI] : [0]) {
        const up: P2[] = [];
        for (let i = 0; i <= N; i++) {
          const th = E <= 1 ? -half * Math.cos((Math.PI * i) / N) : -half + (2 * half * i) / N;
          up.push([c + th, Math.sqrt(Math.max(0, 2 * (E + Math.cos(th))))]);
        }
        // θ̇ > 0 : θ croît (vers la droite) ; θ̇ < 0 : vers la gauche
        const down = up.map((q): P2 => [q[0], -q[1]]).reverse();
        const arrows = sep || c ? 0 : E > 1 ? 2 : 1;
        items.push({ t: 'curve', pts: up, color, style, arrows }, { t: 'curve', pts: down, color, style, arrows });
      }
    }
    for (const k of [-1, 0, 1]) items.push({ t: 'point', p: [k * Math.PI, 0], color: k ? 2 : 1 });
    out.push({
      t: 'plot',
      plot: {
        title: 'Portrait de phase du pendule simple',
        x: {
          min: -lim,
          max: lim,
          label: '\\theta',
          ticks: [-1, 0, 1].map((k) => ({ v: k * Math.PI, text: k ? `${k < 0 ? '-' : ''}\\pi` : '0' }))
        },
        y: { min: -2.6, max: 2.6, label: '\\dot\\theta/\\omega_0', ticks: linTicks(-2, 2, 4) },
        items,
        ratio: 0.55
      }
    });
    out.push({
      t: 'note',
      tex: '\\text{Orbites fermées : oscillations ; courbes ouvertes : révolutions}'
    });
    return;
  }
  if (kind !== 'oscillateur') throw new DiagError('Portrait de phase : oscillateur ou pendule.');
  const Q = get(p, 'q', 2);
  if (!(Q > 0)) throw new DiagError('Oscillateur : facteur de qualité Q > 0 (Q grand : peu amorti).');
  const f: Deriv = (x, v) => [v, -x - v / Q];
  for (const a of [0, 90, 180, 270]) {
    const r = (a * Math.PI) / 180;
    const pts = rk4(f, 2 * Math.cos(r), 2 * Math.sin(r), 0.02, 4000, (x, v) => Math.hypot(x, v) < 0.03);
    items.push({ t: 'curve', pts, color: 3, style: 'line', arrows: 2 });
  }
  items.push({ t: 'point', p: [0, 0], color: 1 });
  const regime = Q > 0.5 ? 'pseudo-périodique' : Q === 0.5 ? 'critique' : 'apériodique';
  out.push({
    t: 'plot',
    plot: {
      title: 'Portrait de phase de l’oscillateur amorti',
      x: { min: -2.5, max: 2.5, label: 'x', ticks: linTicks(-2, 2, 4) },
      y: { min: -2.5, max: 2.5, label: '\\dot x/\\omega_0', ticks: linTicks(-2, 2, 4) },
      items,
      equal: true
    }
  });
  out.push({
    t: 'note',
    tex: `\\ddot x + \\dfrac{\\omega_0}{Q}\\dot x + \\omega_0^2 x = 0\\qquad Q = ${frn(Q, 2)}\\ \\text{: régime ${regime}}`
  });
}

/* ---------- cycles dans le diagramme de Clapeyron ---------- */

/** Points d'une transformation entre deux volumes : isotherme (PV = cte) ou adiabatique (PV^γ = cte). */
function trans(V1: number, P1: number, V2: number, kind: 'T' | 'Q' | 'P', g: number): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i <= 60; i++) {
    const V = V1 + ((V2 - V1) * i) / 60;
    pts.push([V, kind === 'P' ? P1 : kind === 'T' ? (P1 * V1) / V : P1 * (V1 / V) ** g]);
  }
  return pts;
}

function cycle(kind: string, p: Map<string, number>, out: DiagItem[]): void {
  const g = get(p, 'gamma', 1.4);
  if (!(g > 1)) throw new DiagError('Cycle : γ > 1.');
  const states: { n: string; V: number; P: number }[] = [];
  const legs: P2[][] = [];
  let eta: string;
  let title: string;
  if (kind === 'carnot') {
    const Tc = get(p, 'tc', 600);
    const Tf = get(p, 'tf', 300);
    if (!(Tc > Tf && Tf > 0)) throw new DiagError('Carnot : Tc > Tf > 0 (températures en kelvins).');
    const k = (Tc / Tf) ** (1 / (g - 1));
    const [VA, VB] = [1, 3.5];
    const [VC, VD] = [VB * k, VA * k];
    const PA = Tc / VA;
    const PB = Tc / VB;
    const PC = Tf / VC;
    const PD = Tf / VD;
    states.push({ n: 'A', V: VA, P: PA }, { n: 'B', V: VB, P: PB }, { n: 'C', V: VC, P: PC }, { n: 'D', V: VD, P: PD });
    legs.push(
      trans(VA, PA, VB, 'T', g),
      trans(VB, PB, VC, 'Q', g),
      trans(VC, PC, VD, 'T', g),
      trans(VD, PD, VA, 'Q', g)
    );
    eta = `\\eta = 1 - \\dfrac{T_f}{T_c} = ${frn(1 - Tf / Tc, 3)}`;
    title = 'Cycle de Carnot';
  } else if (kind === 'beau-de-rochas' || kind === 'otto') {
    const r = get(p, 'r', 8);
    if (!(r > 1)) throw new DiagError('Beau de Rochas : taux de compression r > 1.');
    const [VA, VB] = [r, 1];
    const PA = 1;
    const PB = PA * r ** g;
    const PC = PB * 2.5;
    const PD = PC / r ** g;
    states.push({ n: 'A', V: VA, P: PA }, { n: 'B', V: VB, P: PB }, { n: 'C', V: VB, P: PC }, { n: 'D', V: VA, P: PD });
    legs.push(
      trans(VA, PA, VB, 'Q', g),
      [
        [VB, PB],
        [VB, PC]
      ],
      trans(VB, PC, VA, 'Q', g),
      [
        [VA, PD],
        [VA, PA]
      ]
    );
    eta = `\\eta = 1 - r^{1-\\gamma} = ${frn(1 - r ** (1 - g), 3)}`;
    title = 'Cycle de Beau de Rochas (moteur à essence)';
  } else if (kind === 'diesel') {
    const r = get(p, 'r', 16);
    const rc = get(p, 'rc', 2);
    if (!(r > rc && rc > 1)) throw new DiagError('Diesel : r > rc > 1.');
    const [VA, VB, VC] = [r, 1, rc];
    const PA = 1;
    const PB = r ** g;
    const PD = PB * (VC / VA) ** g;
    states.push({ n: 'A', V: VA, P: PA }, { n: 'B', V: VB, P: PB }, { n: 'C', V: VC, P: PB }, { n: 'D', V: VA, P: PD });
    legs.push(trans(VA, PA, VB, 'Q', g), trans(VB, PB, VC, 'P', g), trans(VC, PB, VA, 'Q', g), [
      [VA, PD],
      [VA, PA]
    ]);
    eta = `\\eta = 1 - \\dfrac{r_c^{\\gamma} - 1}{\\gamma\\, r^{\\gamma-1}(r_c - 1)} = ${frn(1 - (rc ** g - 1) / (g * r ** (g - 1) * (rc - 1)), 3)}`;
    title = 'Cycle Diesel';
  } else throw new DiagError('Cycle : carnot, beau-de-rochas ou diesel.');
  const all = legs.flat();
  const Vmax = Math.max(...all.map((q) => q[0]));
  const Pmax = Math.max(...all.map((q) => q[1]));
  const items: PlotItem[] = [{ t: 'area', pts: all, color: 2 }];
  for (const leg of legs) items.push({ t: 'curve', pts: leg, color: 3, style: 'line', arrows: 1 });
  const cx = all.reduce((s, q) => s + q[0], 0) / all.length;
  const cy = all.reduce((s, q) => s + q[1], 0) / all.length;
  for (const s of states) {
    const d: P2 = [s.V - cx, s.P - cy];
    const L = Math.hypot(d[0] / Vmax, d[1] / Pmax) || 1;
    items.push({
      t: 'point',
      p: [s.V, s.P],
      label: `\\mathrm{${s.n}}`,
      color: 1,
      dir: [d[0] / Vmax / L, d[1] / Pmax / L]
    });
  }
  items.push({ t: 'text', p: [cx, cy], text: '|W|', color: 2 });
  out.push({
    t: 'plot',
    plot: {
      title,
      x: { min: 0, max: Vmax * 1.12, label: 'V', ticks: [] },
      y: { min: 0, max: Pmax * 1.1, label: 'P', ticks: [] },
      items,
      ratio: 0.62
    }
  });
  out.push({ t: 'note', tex: `\\text{Cycle moteur (sens horaire) : } W < 0\\qquad ${eta}` });
}

/* ---------- diagramme E-pH ---------- */

function eph(kind: string, p: Map<string, number>, out: DiagItem[]): void {
  const c = get(p, 'c', 1e-2);
  if (!(c > 0 && c <= 1)) throw new DiagError('E-pH : concentration de tracé 0 < c ≤ 1 mol/L.');
  const items: PlotItem[] = [
    {
      t: 'curve',
      pts: [
        [0, 1.23],
        [14, 1.23 - 0.06 * 14]
      ],
      color: 2,
      style: 'dash'
    },
    {
      t: 'curve',
      pts: [
        [0, 0],
        [14, -0.84]
      ],
      color: 2,
      style: 'dash'
    },
    { t: 'text', p: [12.6, 0.62], text: '\\mathrm{O_2}', color: 2 },
    { t: 'text', p: [13.2, -1.02], text: '\\mathrm{H_2}', color: 2 }
  ];
  const notes: string[] = [];
  if (kind === 'fer') {
    const lc = Math.log10(c);
    const pH3 = 14 + (-38 - lc) / 3; // Fe(OH)3 : Ks = 10^-38
    const pH2 = 14 + (-15 - lc) / 2; // Fe(OH)2 : Ks = 10^-15
    const E32 = 0.77;
    const E2 = -0.44 + 0.03 * lc;
    const Ea = E32 - 0.18 * (pH2 - pH3);
    const line = (pts: P2[]): PlotItem => ({ t: 'curve', pts, color: 3, style: 'line' });
    items.push(
      line([
        [0, E32],
        [pH3, E32]
      ]),
      line([
        [pH3, E32],
        [pH3, 1.6]
      ]),
      line([
        [pH3, E32],
        [pH2, Ea],
        [14, Ea - 0.06 * (14 - pH2)]
      ]),
      line([
        [0, E2],
        [pH2, E2],
        [14, E2 - 0.06 * (14 - pH2)]
      ]),
      line([
        [pH2, E2],
        [pH2, Ea]
      ]),
      { t: 'text', p: [pH3 / 2, 1.25], text: '\\mathrm{Fe^{3+}}', color: 3 },
      { t: 'text', p: [(pH3 + 14) / 2 + 1, 0.95], text: '\\mathrm{Fe(OH)_3}', color: 3 },
      { t: 'text', p: [pH3 + 1, 0.05], text: '\\mathrm{Fe^{2+}}', color: 3 },
      { t: 'text', p: [10.4, -0.54], text: '\\mathrm{Fe(OH)_2}', color: 3 },
      { t: 'text', p: [4, -0.9], text: '\\mathrm{Fe}', color: 3 }
    );
    notes.push(
      `\\text{Fer, } c = ${frn(c, 4)}\\ \\text{mol/L : précipitation de } \\mathrm{Fe(OH)_3} \\text{ à pH } ${frn(pH3, 1)}\\text{, de } \\mathrm{Fe(OH)_2} \\text{ à pH } ${frn(pH2, 1)}`
    );
  } else if (kind !== 'eau') throw new DiagError('E-pH : eau ou fer.');
  notes.push('\\text{Eau (pointillés) : } E = 1{,}23 - 0{,}06\\,\\text{pH} \\text{ et } E = -0{,}06\\,\\text{pH}');
  out.push({
    t: 'plot',
    plot: {
      title: kind === 'fer' ? 'Diagramme potentiel-pH du fer' : 'Domaine de stabilité de l’eau',
      x: { min: 0, max: 14, label: '\\text{pH}', ticks: linTicks(0, 14, 7) },
      y: { min: -1.2, max: 1.6, label: 'E\\ (\\text{V})', ticks: linTicks(-1, 1.5, 5) },
      items,
      ratio: 0.62
    }
  });
  for (const n of notes) out.push({ t: 'note', tex: n });
}

/* ---------- analyse du bloc ---------- */

export function parseDiagramme(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): DiagItem[] | null {
  const before = diag.length;
  const out: DiagItem[] = [];
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        out.push({ t: 'pause' });
        continue;
      }
      const m = /^([\wÀ-ÿ-]+)\s*:\s*([\w-]+)\s*(?:\|\s*(.*))?$/.exec(t);
      if (!m) throw new DiagError(`Ligne de diagramme inconnue : « ${t} » (bode, phase, cycle, eph, pause).`);
      const key = (m[1] ?? '').toLowerCase().replace('é', 'e');
      const kind = (m[2] ?? '').toLowerCase();
      const p = params(m[3] ?? '');
      if (key === 'bode') bode(kind, p, out);
      else if (key === 'phase' || key === 'portrait') phase(kind, p, out);
      else if (key === 'cycle' || key === 'pv') cycle(kind, p, out);
      else if (key === 'eph' || key === 'e-ph' || key === 'pourbaix') eph(kind, p, out);
      else throw new DiagError(`Ligne de diagramme inconnue : « ${t} » (bode, phase, cycle, eph, pause).`);
    } catch (e) {
      if (!(e instanceof DiagError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  if (diag.length > before) return null;
  if (!out.some((i) => i.t === 'plot')) {
    diag.push({ line, severity: 'error', message: 'Bloc de diagramme vide : bode, phase, cycle ou eph.' });
    return null;
  }
  return out;
}

export type { Ink };
