import { param } from './param';
import type { AnimModel, Params } from './anim';
import { type Ink, type Pt, type SceneItem } from './scene';

/* Osmose d’une cellule végétale, réponse de la photosynthèse à la lumière, dosage d’un acide faible.
   Solutions diluées idéales à 25 °C. */

const path = (pts: Pt[], color: Ink = 1, fill = false, style: 'line' | 'thin' | 'dash' = 'line'): SceneItem => ({
  t: 'path',
  pts,
  color,
  style,
  ...(fill ? { closed: true, tint: true } : {})
});
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const rect = (x0: number, y0: number, x1: number, y1: number, color: Ink = 1, fill = false): SceneItem =>
  path(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0]
    ],
    color,
    fill
  );
const fmt = (x: number, d = 2) => x.toFixed(d).replace('.', '{,}');

/* ---------- Osmose et plasmolyse d’une cellule végétale ---------- */

// Loi de van ’t Hoff π = C R T ; paroi élastique : pression de turgescence P = ε (V/V0 − 1) au-delà
// du volume V0 de plasmolyse naissante, nulle en dessous. Flux d’eau : dV/dt = k V0 (πi − P − πe).
const RT = 8.314462618 * 298.15 * 1e-6; // MPa·L/mmol à 25 °C
const RATE = 0.5; // perméabilité de la membrane, en V0 par MPa et par minute
const DT = 1 / 200;
const osmo = (Ci: number, v: number) => (Ci * RT) / v; // v = V/V0
const turgor = (v: number, eps: number) => Math.max(0, eps * (v - 1));
// Volume d’équilibre dans une solution de concentration C (dichotomie, fonction décroissante de v).
export function balance(C: number, { Ci = 300, eps = 5 }: Params) {
  let lo = 1e-3,
    hi = 3;
  for (let i = 0; i < 80; i++) {
    const v = (lo + hi) / 2;
    if (osmo(Ci, v) - turgor(v, eps) - C * RT > 0) lo = v;
    else hi = v;
  }
  return (lo + hi) / 2;
}
const cellCache = new Map<string, number[]>();
// Cellule d’abord à l’équilibre dans l’eau pure, plongée à t = 0 dans la solution de concentration Ce.
export function cell(t: number, p: Params) {
  const { Ce = 600, Ci = 300, eps = 5 } = p;
  const key = [Ce, Ci, eps].join();
  let list = cellCache.get(key);
  if (!list) {
    list = [balance(0, p)];
    const f = (v: number) => RATE * (osmo(Ci, v) - turgor(v, eps) - Ce * RT);
    let v = list[0] ?? 1;
    for (let i = 0; i < 20 / DT; i++) {
      const k1 = f(v),
        k2 = f(v + (DT * k1) / 2),
        k3 = f(v + (DT * k2) / 2),
        k4 = f(v + DT * k3);
      v += (DT * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      list.push(v);
    }
    if (cellCache.size > 40) cellCache.clear();
    cellCache.set(key, list);
  }
  const x = Math.max(0, Math.min(t, 20)) / DT;
  const i = Math.min(Math.floor(x), list.length - 2);
  const a = list[i] ?? 1,
    b = list[i + 1] ?? a;
  const v = a + (b - a) * (x - i);
  return {
    v,
    P: turgor(v, eps),
    pi: osmo(Ci, v),
    pe: Ce * RT,
    flow: RATE * (osmo(Ci, v) - turgor(v, eps) - Ce * RT),
    end: balance(Ce, p)
  };
}
const osmosis: AnimModel = {
  id: 'osmose',
  title: 'Osmose et plasmolyse d’une cellule végétale',
  params: [
    param('Ce', 'C_{ext}', 'mOsm/L', 0, 1000, 10, 600),
    param('Ci', 'C_{int}', 'mOsm/L', 150, 600, 10, 300),
    param('eps', '\\varepsilon', 'MPa', 1, 20, 0.5, 5)
  ],
  axis: { symbol: 't', label: 'Temps', unit: 'min' },
  tmax: () => 15,
  checkpoint: (p) => {
    // Instant où la membrane se décolle de la paroi (plasmolyse naissante), s’il existe.
    if (cell(15, p).v >= 1) return { t: 5, label: '5 min' };
    let lo = 0,
      hi = 15;
    for (let i = 0; i < 50; i++) {
      const m = (lo + hi) / 2;
      if (cell(m, p).v > 1) lo = m;
      else hi = m;
    }
    return { t: hi, label: 'Plasmolyse naissante' };
  },
  curve: {
    label: 'V/V_0',
    unit: '%',
    y: (t, p) => cell(t, p).v * 100,
    range: () => [0, 130],
    marks: () => [{ y: 100, label: 'V_0' }]
  },
  energies: [
    {
      label: 'P',
      unit: 'MPa',
      y: (t, p) => cell(t, p).P,
      range: (p) => [0, Math.max(0.2, 1.1 * cell(0, p).P)],
      marks: () => []
    }
  ],
  scene(t, p) {
    const s = cell(t, p);
    const W = 4,
      H = 2.6;
    // Dessin à l’échelle linéaire du volume : côté proportionnel à V^{1/3}.
    const wall = Math.cbrt(Math.max(1, s.v));
    const proto = Math.cbrt(s.v);
    const out: SceneItem[] = [
      rect(-5.5, -3.2, 5.5, 3.2, 1, s.pe > 0),
      label([0, 2.75], s.pe > 0 ? `\\text{solution } ${Math.round(s.pe / RT)}\\,\\text{mOsm/L}` : '\\text{eau pure}')
    ];
    const w = (W / 2) * wall,
      h = (H / 2) * wall;
    out.push(rect(-w, -h, w, h, 3), rect(-w - 0.12, -h - 0.12, w + 0.12, h + 0.12, 3));
    // Protoplaste : collé à la paroi tant que V ≥ V0, puis il s’en détache en gardant sa forme arrondie.
    const pw = (W / 2) * proto * 0.98,
      ph = (H / 2) * proto * 0.98;
    const blob: Pt[] = [];
    const n = s.v >= 1 ? 16 : 3;
    for (let j = 0; j < 72; j++) {
      const a = (2 * Math.PI * j) / 72;
      const c = Math.cos(a),
        sn = Math.sin(a);
      const k = (Math.abs(c) ** n + Math.abs(sn) ** n) ** (-1 / n);
      blob.push([pw * k * c, ph * k * sn]);
    }
    out.push(path(blob, 2, true));
    out.push({ t: 'circle', c: [-0.55 * pw, 0.35 * ph], r: 0.28 * ph, style: 'fill', color: 2 });
    if (Math.abs(s.flow) > 0.002) {
      const dir = Math.sign(s.flow);
      for (const [x, y] of [
        [w + 0.7, 0],
        [-w - 0.7, 0],
        [0, h + 0.55],
        [0, -h - 0.55]
      ] as const) {
        const len = 0.45;
        const ux = x ? Math.sign(x) : 0,
          uy = y ? Math.sign(y) : 0;
        const a: Pt = dir > 0 ? [x + ux * len, y + uy * len] : [x - ux * len, y - uy * len];
        const b: Pt = dir > 0 ? [x - ux * len, y - uy * len] : [x + ux * len, y + uy * len];
        out.push({ t: 'vec', a, b, color: 1, force: false, ...(x > 0 ? { label: '\\mathrm{H_2O}' } : {}) });
      }
    }
    out.push(
      label(
        [0, -2.85],
        s.v < 0.995 ? '\\text{plasmolyse}' : s.P > 0.01 ? '\\text{cellule turgescente}' : '\\text{plasmolyse naissante}'
      )
    );
    return out;
  },
  readout(t, p) {
    const s = cell(t, p);
    return [
      ['t', t, 'min'],
      ['V/V_0', s.v * 100, '%'],
      ['\\pi_{int}', s.pi, 'MPa'],
      ['\\pi_{ext}', s.pe, 'MPa'],
      ['P', s.P, 'MPa'],
      ['V_{eq}/V_0', s.end * 100, '%']
    ];
  }
};

/* ---------- Photosynthèse et lumière ---------- */

// Courbe de réponse à la lumière en hyperbole non rectangulaire (courbure θ = 0,7) :
// θ P² − (φ I + Pmax) P + φ I Pmax = 0, production nette = P − Rd (respiration).
const THETA = 0.7;
export function light(I: number, { Pmax = 20, phi = 0.05, Rd = 1 }: Params) {
  const s = phi * I + Pmax;
  const gross = (s - Math.sqrt(Math.max(0, s * s - 4 * THETA * phi * I * Pmax))) / (2 * THETA);
  return { gross, net: gross - Rd };
}
// Point de compensation : production brute égale à la respiration.
export const compensation = ({ Pmax = 20, phi = 0.05, Rd = 1 }: Params) =>
  (Rd * (Pmax - THETA * Rd)) / (phi * (Pmax - Rd));
const photosynthesis: AnimModel = {
  id: 'photosynthese',
  title: 'Photosynthèse : dégagement de dioxygène selon la lumière',
  params: [
    param('Pmax', 'P_{max}', 'µmol/m²/s', 5, 40, 1, 20),
    param('phi', '\\phi', 'mol/mol', 0.02, 0.08, 0.005, 0.05),
    param('Rd', 'R_d', 'µmol/m²/s', 0.2, 4, 0.1, 1)
  ],
  axis: { symbol: 'I', label: 'Éclairement', unit: 'µmol/m²/s' },
  tmax: () => 2000,
  checkpoint: (p) => ({ t: compensation(p), label: 'Point de compensation' }),
  curve: {
    label: 'P_{nette}',
    unit: 'µmol\\,O_2/m^2/s',
    y: (I, p) => light(I, p).net,
    range: (p) => [-1.3 * (p.Rd ?? 1), 1.1 * (p.Pmax ?? 20)],
    marks: (p) => [
      { y: 0, label: '0' },
      { x: compensation(p), label: 'I_c' }
    ]
  },
  scene(I, p) {
    const { net } = light(I, p);
    const Pmax = p.Pmax ?? 20;
    const out: SceneItem[] = [
      // Tube à essai rempli d’eau, rameau d’élodée et lampe.
      path([
        [-1, 5],
        [-1, -2],
        [1, -2],
        [1, 5]
      ]),
      path(
        [
          [-1, -2],
          [-1, 4.4],
          [1, 4.4],
          [1, -2]
        ],
        1,
        true
      ),
      path(
        [
          [0, -1.8],
          [0.1, 0.5],
          [-0.05, 2.6]
        ],
        3
      )
    ];
    for (let j = 0; j < 6; j++) {
      const y = -1.4 + j * 0.65;
      out.push(
        path(
          [
            [0.05, y],
            [0.55, y + 0.3]
          ],
          3
        ),
        path(
          [
            [0.05, y + 0.2],
            [-0.5, y + 0.5]
          ],
          3
        )
      );
    }
    const lamp: Pt = [-5, 1.5];
    out.push({ t: 'circle', c: lamp, r: 0.55, style: I > 0 ? 'fill' : 'line', color: 2 });
    const rays = Math.round((I / 2000) * 6);
    for (let j = 0; j < rays; j++) {
      const a = ((j - (rays - 1) / 2) * 12 * Math.PI) / 180;
      out.push({
        t: 'path',
        pts: [
          [lamp[0] + 0.8 * Math.cos(a), lamp[1] + 0.8 * Math.sin(a)],
          [lamp[0] + 3 * Math.cos(a), lamp[1] + 3 * Math.sin(a)]
        ],
        style: 'thin',
        color: 2
      });
    }
    // Bulles de dioxygène : leur nombre suit la production nette, aucune sous le point de compensation.
    const bubbles = net > 0 ? Math.round((net / Pmax) * 10) : 0;
    for (let j = 0; j < bubbles; j++)
      out.push({ t: 'circle', c: [0.25 * Math.sin(j * 2.3), 2.9 + j * 0.15], r: 0.1, style: 'line', color: 1 });
    out.push(
      label([0, -2.6], net > 0 ? '\\mathrm{O_2}\\ \\text{dégagé}' : '\\mathrm{O_2}\\ \\text{consommé}'),
      label([lamp[0], lamp[1] - 1], `${Math.round(I)}`)
    );
    return out;
  },
  readout(I, p) {
    const s = light(I, p);
    return [
      ['I', I, 'µmol/m²/s'],
      ['P_{brute}', s.gross, 'µmol/m²/s'],
      ['P_{nette}', s.net, 'µmol/m²/s'],
      ['R_d', p.Rd ?? 1, 'µmol/m²/s'],
      ['I_c', compensation(p), 'µmol/m²/s']
    ];
  }
};

/* ---------- Dosage d’un acide faible par la soude ---------- */

// Électroneutralité [H3O+] + [Na+] = [A−] + [HO−], conservation de A, Ke = 10^{−14}.
// Résolution exacte par dichotomie sur le pH (le premier membre moins le second décroît avec le pH).
const KE = 1e-14;
export function weak(V: number, { Va = 20, Ca = 0.1, Cb = 0.1, pKa = 4.8 }: Params) {
  const total = Va + V;
  const A = (Ca * Va) / total,
    Na = (Cb * V) / total;
  const Ka = 10 ** -pKa;
  let lo = 0,
    hi = 14;
  for (let i = 0; i < 60; i++) {
    const pH = (lo + hi) / 2;
    const h = 10 ** -pH;
    if (h + Na - (A * Ka) / (Ka + h) - KE / h > 0) lo = pH;
    else hi = pH;
  }
  const pH = (lo + hi) / 2;
  const h = 10 ** -pH;
  const base = (A * Ka) / (Ka + h);
  return { pH, base, acid: A - base, ratio: base / A };
}
const equivalence = ({ Va = 20, Ca = 0.1, Cb = 0.1 }: Params) => (Va * Ca) / Cb;
const weakTitration: AnimModel = {
  id: 'dosagefaible',
  title: 'Dosage d’un acide faible par la soude',
  params: [
    param('Va', 'V_A', 'mL', 10, 30, 1, 20),
    param('Ca', 'C_A', 'mol/L', 0.01, 0.2, 0.01, 0.1),
    param('Cb', 'C_B', 'mol/L', 0.01, 0.2, 0.01, 0.1),
    param('pKa', '\\mathrm{p}K_A', '', 2, 10, 0.1, 4.8)
  ],
  axis: { symbol: 'V_B', label: 'Volume de soude versé', unit: 'mL' },
  tmax: (p) => 2 * equivalence(p),
  checkpoint: (p) => ({ t: equivalence(p), label: 'Équivalence' }),
  curve: {
    label: '\\mathrm{pH}',
    unit: '',
    y: (V, p) => weak(V, p).pH,
    range: () => [0, 14],
    marks: (p) => [
      { x: equivalence(p), label: 'V_E' },
      { x: equivalence(p) / 2, y: p.pKa ?? 4.8, label: '\\mathrm{p}K_A' }
    ]
  },
  energies: [
    {
      label: '\\frac{d\\mathrm{pH}}{dV}',
      unit: 'mL^{-1}',
      y: (V, p) => {
        const h = 1e-3;
        return (weak(V + h, p).pH - weak(Math.max(0, V - h), p).pH) / (V + h - Math.max(0, V - h));
      },
      range: (p) => {
        const Ve = equivalence(p),
          h = 1e-3;
        return [0, 1.1 * ((weak(Ve + h, p).pH - weak(Ve - h, p).pH) / (2 * h))];
      },
      marks: (p) => [{ x: equivalence(p), label: 'V_E' }]
    },
    {
      label: '[\\mathrm{A^-}]/C',
      unit: '%',
      y: (V, p) => weak(V, p).ratio * 100,
      range: () => [0, 105],
      marks: () => [{ y: 50, label: '50\\,\\%' }]
    }
  ],
  scene(V, p) {
    const s = weak(V, p);
    const Ve = equivalence(p);
    const fill = 1.2 + (2.3 * ((p.Va ?? 20) + V)) / (p.Va ?? 20) / 3;
    const out: SceneItem[] = [
      // Bécher : phénolphtaléine incolore, puis rose au-delà de pH 8,2.
      path([
        [-2, 4.5],
        [-2, 0],
        [2, 0],
        [2, 4.5]
      ]),
      path(
        [
          [-2, 0],
          [-2, fill],
          [2, fill],
          [2, 0]
        ],
        s.pH > 8.2 ? 2 : 1,
        true
      ),
      // Burette graduée : le niveau descend du volume versé.
      path([
        [-0.3, 11],
        [-0.3, 6],
        [0, 5.2],
        [0.3, 6],
        [0.3, 11]
      ]),
      path(
        [
          [-0.3, 6],
          [-0.3, 6 + 4.8 * (1 - V / (2 * Ve))],
          [0.3, 6 + 4.8 * (1 - V / (2 * Ve))],
          [0.3, 6]
        ],
        2,
        true
      ),
      label([1.4, 9.5], '\\mathrm{Na^+ + HO^-}'),
      label([0, -0.6], `\\mathrm{pH} = ${fmt(s.pH)}`)
    ];
    // Proportions des deux formes du couple HA / A−.
    const x0 = 3.2;
    out.push(
      rect(x0, 0, x0 + 0.8, 4 * (1 - s.ratio), 1, true),
      rect(x0 + 1.2, 0, x0 + 2, 4 * s.ratio, 2, true),
      label([x0 + 0.4, -0.6], '\\mathrm{HA}'),
      label([x0 + 1.6, -0.6], '\\mathrm{A^-}')
    );
    return out;
  },
  readout(V, p) {
    const s = weak(V, p);
    const total = ((p.Va ?? 20) + V) / 1000;
    return [
      ['V_B', V, 'mL'],
      ['\\mathrm{pH}', s.pH, ''],
      ['V_E', equivalence(p), 'mL'],
      ['n(\\mathrm{HA})', s.acid * total * 1000, 'mmol'],
      ['n(\\mathrm{A^-})', s.base * total * 1000, 'mmol']
    ];
  }
};

export const biology = { osmose: osmosis, photosynthese: photosynthesis };
export const acids = { dosagefaible: weakTitration };
