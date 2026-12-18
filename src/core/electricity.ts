import { param } from './param';
import type { AnimModel, Params } from './anim';
import { add, mul, type Ink, type Pt, type SceneItem } from './scene';

const line = (pts: Pt[], color: Ink = 1): SceneItem => ({ t: 'path', pts, color, style: 'line' });
const dot = (c: Pt, r: number, color: Ink): SceneItem => ({ t: 'circle', c, r, style: 'fill', color });
const label = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
const vec = (a: Pt, d: Pt, color: Ink, label?: string): Extract<SceneItem, { t: 'vec' }> => ({
  t: 'vec',
  force: false,
  a,
  b: add(a, d),
  color,
  ...(label ? { label } : {})
});

// Électron lancé vers +x. Les positions sont en mm, les temps en ns, v en mm/ns (= Mm/s).
// |e|/m = 1,75882 × 10^11 C/kg. E en kV/m, B en mT. +z sort de la page.
const ratio = 0.175882;
const duration = 6;
export function electron(t: number, { v0 = 2, E = 0, B = 0 }: Params, magnetic: boolean) {
  const w = ratio * B,
    a = -ratio * E,
    theta = w * t;
  const v: Pt = magnetic ? [v0 * Math.cos(theta), v0 * Math.sin(theta)] : [v0, a * t];
  const pos: Pt =
    magnetic && w !== 0
      ? [(v0 * Math.sin(theta)) / w, (2 * v0 * Math.sin(theta / 2) ** 2) / w]
      : [v0 * t, magnetic ? 0 : (a * t * t) / 2];
  const acc: Pt = magnetic ? [-w * v[1], w * v[0]] : [0, a];
  return { pos, v, acc };
}

function field(magnetic: boolean): AnimModel {
  const id = magnetic ? 'B' : 'E';
  const state = (t: number, p: Params) => electron(t, p, magnetic);
  const height = (t: number, p: Params) => state(t, p).pos[1];
  const limit = (p: Params) => Math.min(duration, Math.PI / (ratio * Math.abs(p.B ?? 0)));
  const reach = (p: Params) => Math.max(2, Math.abs(height(limit(p), p)));
  return {
    id: magnetic ? 'champb' : 'champe',
    title: magnetic ? 'Électron dans un champ magnétique uniforme' : 'Électron dans un champ électrique uniforme',
    timeUnit: 'ns',
    forceReadoutStart: 5,
    componentLabel: magnetic ? 'Décomposer la force' : 'Décomposer la vitesse',
    fieldGrid: true,
    params: [
      param(id, magnetic ? 'B_z' : 'E_y', magnetic ? 'mT' : 'kV/m', -6, 6, 0.5, magnetic ? 6 : 3),
      param('v0', 'v_0', 'Mm/s', 1, 4, 0.25, 2)
    ],
    handles: [
      // Geste vertical relatif sur l’électron, à partir du champ au début du geste.
      { id, point: () => [0, 0], value: ([, dy], initial) => (initial[id] ?? 0) + 2 * dy },
      { id: 'v0', point: (p) => [p.v0 ?? 2, 0], value: ([x]) => x }
    ],
    tmax: () => duration,
    relativePadding: 0.12,
    curve: {
      label: 'y',
      unit: 'mm',
      y: height,
      range: (p) => {
        const r = reach(p);
        return height(limit(p), p) < 0 ? [-1.12 * r, 0.12 * r] : [-0.12 * r, 1.12 * r];
      },
      marks: () => []
    },
    scene(t, p) {
      const { pos, v, acc } = state(t, p);
      const value = p[id] ?? 0;
      const out: SceneItem[] = [];
      // Le quadrillage de fond reste fixe pendant le mouvement.
      const path: Pt[] = [];
      for (let i = 0; i <= 60; i++) path.push(state((i * t) / 60, p).pos);
      const end = height(limit(p), p);
      const width =
        magnetic && value
          ? Math.min(duration * (p.v0 ?? 2), (p.v0 ?? 2) / (ratio * Math.abs(value)))
          : duration * (p.v0 ?? 2);
      const left = magnetic && Math.abs(value) * ratio * duration > Math.PI ? -width : 0;
      const span = Math.max(width - left, reach(p), 5);
      const h = Math.max(Math.abs(end), 0.5 * span);
      const base = (end - h) / 2;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const c: Pt = [left + ((i + 0.5) * (width - left)) / 4, base + ((j + 0.5) * h) / 3];
          if (!value) continue;
          if (!magnetic) out.push(vec(c, [0, value * span * 0.024], 1));
          else {
            const r = span * 0.024;
            out.push({ t: 'circle', c, r, style: 'thin', color: 1 });
            if (value > 0) out.push(dot(c, 0.22 * r, 1));
            else
              for (const s of [-1, 1])
                out.push(line([add(c, [-0.7 * r, s * 0.7 * r]), add(c, [0.7 * r, -s * 0.7 * r])]));
          }
        }
      if (!magnetic) {
        // Armatures du condensateur plan : E va de la plaque positive vers la négative.
        const gap = 0.08 * span;
        for (const [y, sign] of [
          [base - gap, value > 0 ? '+' : value < 0 ? '-' : ''],
          [base + h + gap, value > 0 ? '-' : value < 0 ? '+' : '']
        ] as const) {
          out.push({
            t: 'path',
            pts: [
              [left, y],
              [width, y]
            ],
            style: 'line',
            color: 1
          });
          if (sign)
            for (let i = 1; i < 6; i++)
              out.push(label([left + ((width - left) * i) / 6, y + (y > base ? 1 : -1) * 0.45 * gap], sign));
        }
      }
      out.push(
        { t: 'path', pts: path, style: 'line', color: 3 },
        dot(pos, span * 0.018, 3),
        vec(pos, v, 2, '\\vec v'),
        { ...vec(pos, mul(acc, magnetic ? 1.4 : 3.2), 3, '\\vec F'), force: true }
      );
      return out;
    },
    components(t, p) {
      const {
        pos,
        acc: [x, y]
      } = state(t, p);
      if (!magnetic) return [vec(pos, [p.v0 ?? 2, 0], 2, 'v_x'), vec(pos, [0, -ratio * (p.E ?? 0) * t], 2, 'v_y')];
      return [vec(pos, [1.4 * x, 0], 3, 'F_x'), vec(pos, [0, 1.4 * y], 3, 'F_y')];
    },
    readout(t, p) {
      const { pos, v, acc } = state(t, p);
      return [
        ['t', t, 'ns'],
        ['x', pos[0], 'mm'],
        ['y', pos[1], 'mm'],
        ['v', Math.hypot(...v), 'Mm/s'],
        [magnetic ? 'B_z' : 'E_y', p[id] ?? 0, magnetic ? 'mT' : 'kV/m'],
        ['F', Math.hypot(...acc) * 0.910938, 'fN']
      ];
    }
  };
}

// Source idéale, contacts et fils de résistance nulle. Les intensités sont en mA.
export function network(t: number, { U = 6, R1 = 100, R2 = 200, fermeture = 1 }: Params, parallel: boolean) {
  const closed = t >= fermeture;
  const voltage = closed ? U : 0;
  const i = (1000 * voltage) / (R1 + R2);
  const i1 = parallel ? (1000 * voltage) / R1 : i,
    i2 = parallel ? (1000 * voltage) / R2 : i;
  const total = parallel ? i1 + i2 : i;
  return { closed, total, i1, i2, u1: (i1 * R1) / 1000, u2: (i2 * R2) / 1000, q: total * Math.max(0, t - fermeture) };
}

function circuit(parallel: boolean): AnimModel {
  const state = (t: number, p: Params) => network(t, p, parallel);
  const y1 = parallel ? 3 : 2,
    y2 = parallel ? 1 : -2;
  const contact = (r: number) => 3 + (r - 50) / 125;
  const resistance = ([x]: Pt) => 50 + 125 * (x - 3);
  return {
    id: parallel ? 'derivation' : 'serie',
    title: parallel ? 'Résistances en dérivation' : 'Résistances en série',
    params: [
      param('U', 'U', 'V', 1, 12, 0.5, 6),
      param('R1', 'R_1', 'Ω', 50, 300, 10, 100),
      param('R2', 'R_2', 'Ω', 50, 300, 10, 200),
      param('fermeture', 't_f', 's', 0, 4, 0.1, 1)
    ],
    handles: [
      { id: 'R1', point: ({ R1 = 100 }) => [contact(R1), y1], value: resistance },
      { id: 'R2', point: ({ R2 = 200 }) => [contact(R2), y2], value: resistance }
    ],
    tmax: () => 5,
    checkpoint: ({ fermeture = 1 }) => ({ t: fermeture, label: 'Fermeture' }),
    curve: {
      label: 'Q',
      unit: 'mC',
      y: (t, p) => state(t, p).q,
      range: (p) => [0, 1.1 * state(5, p).q],
      marks: ({ fermeture = 1 }) => [{ x: fermeture, label: 't_f' }]
    },
    scene(t, p) {
      const { closed, total, i1, i2 } = state(t, p);
      const out: SceneItem[] = [
        line([
          [0, 0.2],
          [0, 2],
          [0.65, 2]
        ]),
        line(
          [
            [0.65, 2],
            [1.65, closed ? 2 : 2.7]
          ],
          2
        ),
        dot([0.65, 2], 0.07, 1),
        dot([1.65, 2], 0.07, 1),
        line([
          [1.65, 2],
          [2, 2]
        ]),
        line([
          [-0.45, 0.2],
          [0.45, 0.2]
        ]),
        line([
          [-0.22, -0.2],
          [0.22, -0.2]
        ]),
        label([-0.65, 0.55], '+'),
        label([-0.65, -0.55], '-'),
        label([1, 0], 'U'),
        line([
          [0, -0.2],
          [0, -2],
          [2, -2]
        ]),
        line([
          [6, 2],
          [6, -2]
        ])
      ];
      if (parallel)
        out.push(
          line([
            [2, 1],
            [2, 3]
          ]),
          line([
            [6, 2],
            [6, 3]
          ]),
          line([
            [2, -2],
            [6, -2]
          ]),
          dot([2, 2], 0.08, 1),
          dot([6, 1], 0.08, 1)
        );
      for (const [y, n, current] of [
        [y1, 1, i1],
        [y2, 2, i2]
      ] as const) {
        out.push(
          line([
            [2, y],
            [3, y]
          ]),
          line([
            [5, y],
            [6, y]
          ]),
          line(
            [
              [3, y - 0.22],
              [5, y - 0.22],
              [5, y + 0.22],
              [3, y + 0.22],
              [3, y - 0.22]
            ],
            n === 1 ? 2 : 3
          ),
          label(
            [4, y + 0.67],
            'R_' + n + '=' + String(n === 1 ? (p.R1 ?? 100) : (p.R2 ?? 200)).replace('.', '{,}') + '\\,\\Omega'
          )
        );
        const sign = n === 2 && !parallel ? -1 : 1;
        const color = n === 1 ? 2 : 3;
        out.push(dot([contact(n === 1 ? (p.R1 ?? 100) : (p.R2 ?? 200)), y], 0.11, color));
        if (current) {
          out.push(vec([sign === 1 ? 2 : 3, y], [sign * 0.9, 0], color, 'I_' + n));
          // Un passage sur le fil représente 40 mC dans le sens conventionnel.
          const phase = ((current * (t - (p.fermeture ?? 1))) / 40) % 1;
          out.push(dot([sign === 1 ? 5 + phase : 6 - phase, y], 0.09, color));
        }
      }

      if (total) out.push(vec([0, -1.8], [0, 1], 1, 'I'));
      return out;
    },
    readout(t, p) {
      const { total, i1, i2, u1, u2, q } = state(t, p);
      return [
        ['t', t, 's'],
        ['I', total, 'mA'],
        ['I_1', i1, 'mA'],
        ['I_2', i2, 'mA'],
        ['U_1', u1, 'V'],
        ['U_2', u2, 'V'],
        ['Q', q, 'mC']
      ];
    }
  };
}
export const electricity = {
  champe: field(false),
  champb: field(true),
  serie: circuit(false),
  derivation: circuit(true)
};
