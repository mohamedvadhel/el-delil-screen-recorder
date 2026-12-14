import type { AnimModel, Params, ParamSpec, CurveSpec } from './anim';
import { add, dir, mul, perp, type Pt, type SceneItem } from './scene';

type Kind = 'plan' | 'poulie' | 'planressort';
const spec = (
  id: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  def: number
): ParamSpec => ({ id, label, unit, min, max, step, def });

/** Axe s ascendant. Le déplacement de la masse suspendue est positif vers le bas. */
export function inclineState(kind: Kind, t: number, p: Params) {
  const { angle = 30, m = 1, g = 9.8, s0 = 3, mu = 0 } = p;
  const u = dir(angle);
  const M = kind === 'poulie' ? (p.m2 ?? 1) : 0;
  const weight = m * g,
    normal = weight * u[0];
  const drive = M * g - weight * u[1];
  const friction = kind === 'planressort' ? 0 : -Math.sign(drive) * Math.min(Math.abs(drive), mu * normal);
  if (kind === 'planressort') {
    // Ressort idéal de longueur naturelle 2,5 m, ancré en s=6.
    const k = p.k ?? 40;
    const eq = 3.5 + drive / k,
      omega = Math.sqrt(k / m);
    const s = eq + (s0 - eq) * Math.cos(omega * t);
    const elastic = k * (3.5 - s);
    return {
      u,
      s,
      v: -(s0 - eq) * omega * Math.sin(omega * t),
      a: (drive + elastic) / m,
      normal,
      weight,
      friction,
      tension: 0,
      elastic,
      end: (4 * Math.PI) / omega
    };
  }
  const a = Math.abs(drive + friction) < 1e-10 ? 0 : (drive + friction) / (m + M);
  // Arrêt à la limite de la zone d'observation, avant tout choc.
  const end = a === 0 ? 4 : Math.min(20, Math.sqrt((2 * (a > 0 ? 5.5 - s0 : s0 - 0.5)) / Math.abs(a)));
  return { u, s: s0 + (a * t * t) / 2, v: a * t, a, normal, weight, friction, tension: M * (g - a), elastic: 0, end };
}

function make(kind: Kind, title: string): AnimModel {
  const spring = kind === 'planressort',
    pulley = kind === 'poulie';
  const forceScale = (p: Params, weight: number, tension: number, u: Pt) =>
    1.45 / Math.max(weight, tension, spring ? (p.k ?? 40) * Math.abs(3.5 - (p.s0 ?? 4)) + 2 * weight * u[1] : 0);
  const state = (t: number, p: Params) => inclineState(kind, t, p);
  // Origine de l’énergie potentielle au pied du plan. Pour la poulie,
  // l'altitude du contrepoids est comptée depuis sa position en s=6.
  const energy = (t: number, p: Params) => {
    const z = state(t, p);
    const M = pulley ? (p.m2 ?? 1) : 0;
    const kinetic = 0.5 * ((p.m ?? 1) + M) * z.v * z.v;
    const potential =
      z.weight * z.s * z.u[1] + M * (p.g ?? 9.8) * (6 - z.s) + (spring ? 0.5 * (p.k ?? 40) * (3.5 - z.s) ** 2 : 0);
    return [kinetic, potential, kinetic + potential] as const;
  };
  const energies: CurveSpec[] = (['E_c', 'E_p', 'E_m'] as const).map((label, i) => ({
    label,
    unit: 'J',
    y: (t, p) => energy(t, p)[i] ?? 0,
    range: (p) => [0, Math.max(0.1, energy(0, p)[2] * 1.1)],
    marks: () => []
  }));
  const at = (p: Params, s: number, h = 0): Pt => {
    const u = dir(p.angle ?? 30);
    return add(mul(u, s), mul(perp(u), h));
  };
  return {
    id: kind,
    title,
    forceReadoutStart: 4,
    energies,
    components: (t, p) => {
      const { s, u, weight, tension } = state(t, p);
      const origin = at(p, s, 0.28);
      const length = forceScale(p, weight, tension, u) * weight;
      const along = add(origin, mul(u, -length * u[1]));
      const across = add(origin, mul(perp(u), -length * u[0]));
      return [
        { t: 'vec', a: origin, b: along, label: 'P_s', color: 2 },
        { t: 'vec', a: origin, b: across, label: 'P_n', color: 2 },
        { t: 'path', pts: [along, add(origin, [0, -length]), across], style: 'dash', color: 2 }
      ];
    },
    relativePadding: 0.14,
    params: [
      spec('angle', '\\alpha', '°', 5, 70, 1, 30),
      spec('m', 'm', 'kg', 0.5, 2, 0.1, 1),
      ...(pulley ? [spec('m2', 'm_2', 'kg', 0.2, 2, 0.1, 1)] : []),
      spring ? spec('k', 'k', 'N/m', 30, 80, 1, 40) : spec('mu', '\\mu', '', 0, 1, 0.01, 0),
      spec('s0', 's_0', 'm', spring ? 2 : 1, spring ? 4.5 : 5, 0.1, spring ? 4 : 3),
      spec('g', 'g', 'm/s²', 1, 10, 0.01, 9.8)
    ],
    handles: [
      { id: 'angle', point: (p) => at(p, 6), value: ([x, y]) => (Math.atan2(y, x) * 180) / Math.PI },
      {
        id: 's0',
        point: (p) => at(p, p.s0 ?? 3, 0.28),
        value: ([x, y], p) => {
          const [c, s] = dir(p.angle ?? 30);
          return x * c + y * s;
        }
      }
    ],
    tmax: (p) => state(0, p).end,
    curve: { label: 's', unit: 'm', range: () => [0, 6], marks: () => [], y: (t, p) => state(t, p).s },
    scene(t, p) {
      const { u, s, normal, weight, tension, friction, elastic } = state(t, p);
      const pos = (x: number, h = 0) => at(p, x, h);
      const c = pos(s, 0.28),
        top = pos(6);
      const items: SceneItem[] = [
        { t: 'path', pts: [[0, 0], top, [top[0], 0], [0, 0]], style: 'thin', color: 1 },
        { t: 'arc', c: [0, 0], r: 0.85, a0: 0, a1: ((p.angle ?? 30) * Math.PI) / 180, label: '\\alpha', color: 1 },
        {
          t: 'path',
          pts: [pos(s - 0.36), pos(s + 0.36), pos(s + 0.36, 0.56), pos(s - 0.36, 0.56)],
          closed: true,
          style: 'line',
          color: 2
        },
        { t: 'dot', p: c, dir: [0, 1], color: 2 }
      ];
      if (pulley) {
        const x = top[0] + 0.28;
        items.push(
          { t: 'circle', c: top, r: 0.28, color: 1, style: 'line' },
          { t: 'path', pts: [pos(s + 0.36, 0.28), pos(6, 0.28)], color: 1, style: 'line' },
          {
            t: 'path',
            pts: [
              [x, top[1]],
              [x, top[1] - s]
            ],
            color: 1,
            style: 'line'
          },
          { t: 'circle', c: [x, top[1] - s], r: 0.22, color: 2, style: 'fill' },
          { t: 'label', p: [x + 0.55, top[1] - s], text: 'm_2', color: 2 }
        );
      }
      if (spring) {
        const pts: Pt[] = [pos(s + 0.36, 0.28)];
        for (let i = 1; i < 20; i++) pts.push(pos(s + 0.36 + ((5.64 - s) * i) / 20, 0.28 + (i % 2 ? 0.13 : -0.13)));
        pts.push(pos(6, 0.28), top);
        items.push({ t: 'path', pts, style: 'thin', color: 1 });
      }
      // Même échelle pour toutes les forces sur le solide, constante pendant un essai.
      const scale = forceScale(p, weight, tension, u);
      function force(d: Pt, n: number, label: string, color: 1 | 2 | 3, origin = c) {
        if (Math.abs(n) > 1e-8)
          items.push({ t: 'vec', a: origin, b: add(origin, mul(d, n * scale)), color, label: '\\vec ' + label });
      }
      force([0, -1], weight, 'P', 3);
      force(perp(u), normal, 'N', 2);
      force(u, friction, 'f', 3, pos(s));
      force(u, tension, 'T', 1);
      force(u, elastic, 'F', 1);
      return items;
    },
    readout(t, p) {
      const z = state(t, p);
      const values: [string, number, string][] = [
        ['t', t, 's'],
        ['s', z.s, 'm'],
        ['v', z.v, 'm/s'],
        ['a', z.a, 'm/s²'],
        ['N', z.normal, 'N']
      ];
      if (!spring) values.push(['f_s', z.friction, 'N']);
      if (pulley) values.push(['T', z.tension, 'N']);
      if (spring) values.push(['F_s', z.elastic, 'N']);
      return values;
    }
  };
}
export const inclines = {
  plan: make('plan', 'Plan incliné'),
  poulie: make('poulie', 'Plan incliné avec poulie'),
  planressort: make('planressort', 'Plan incliné avec ressort')
};
