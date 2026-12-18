import { measure, measures, type Measure } from './workshop-measure';
import { construction, validShape, type Shape } from './construction';
import type { Params } from './anim';
import { projection, type XYZ } from './space';
import type { Pt } from './scene';

export const tools = [
  ['segment', 'Segment', 2],
  ['droite', 'Droite', 2],
  ['vecteur', 'Vecteur', 2],
  ['plan', 'Plan', 3],
  ['tetraedre', 'Tétraèdre', 4],
  ['pave', 'Pavé', 2],
  ['sphere', 'Sphère', 2]
] as const;
export type Link = { kind: (typeof tools)[number][0]; ids: string[] };
export type Drawing = { points: Record<string, XYZ>; links: Link[]; measure?: Measure };
export type Camera = { azimut: number; elevation: number };
export const topView: Camera = { azimut: 0, elevation: 90 };
export const empty = (): Drawing => ({ points: {}, links: [] });
export const snap = (n: number) => Math.max(-5, Math.min(5, Math.round(n * 4) / 4));
export const radius = 9;
export function position([x, y]: Pt, camera: Camera, anchor: XYZ): XYZ {
  // En vue de face, le geste modifie x et z. Sinon on conserve z.
  if (camera.elevation === 0) return [snap(x), anchor[1], snap(y)];
  const a = (camera.azimut * Math.PI) / 180,
    b = (camera.elevation * Math.PI) / 180;
  const v = (y - anchor[2] * Math.cos(b)) / Math.sin(b);
  return [snap(x * Math.cos(a) - v * Math.sin(a)), snap(x * Math.sin(a) + v * Math.cos(a)), anchor[2]];
}
function build(d: Drawing, camera: Camera) {
  const s: Params = { ...camera };
  const keys = Object.keys(d.points);
  for (const id of keys) {
    const p = d.points[id];
    if (!p) throw Error('Point absent');
    p.forEach((x, i) => (s['xyz'.charAt(i) + id.toLowerCase()] = x));
  }
  const shapes = d.links.map(({ kind, ids }, index): Shape => {
    if (kind === 'sphere') {
      const [a, b] = ids.map((id) => d.points[id]);
      if (!a || !b) throw Error('Deux points requis');
      const radius = 'r' + index;
      s[radius] = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      return { kind, ids: ids.slice(0, 1), radius };
    }
    return { kind, ids };
  });
  return { shapes, s };
}
export function problem(d: Drawing) {
  const { shapes, s } = build(d, topView);
  for (const shape of shapes) {
    if (!validShape(shape, s)) {
      switch (shape.kind) {
        case 'plan':
          return 'Choisis trois points non alignés.';
        case 'tetraedre':
          return 'Donne une hauteur à un sommet pour sortir du plan.';
        case 'pave':
          return 'Les deux sommets opposés doivent différer en x, y et z.';
        default:
          return 'Choisis deux positions distinctes.';
      }
    }
  }
  try {
    const m = measure(d);
    if (m && 5 + Object.keys(d.points).length + d.links.length + m.rows.length > 40)
      return 'Retire un objet pour ajouter cette construction.';
  } catch (e) {
    return e instanceof Error ? e.message : 'Mesure impossible';
  }
  return '';
}
export function figure(d: Drawing, camera: Camera) {
  const { shapes, s } = build(d, camera);
  return shapes.map((shape) => construction(s, radius, new Set(), [shape], []));
}
export function projected(camera: Camera) {
  const rotate = projection(camera);
  return (p: XYZ): Pt => {
    const [x, y] = rotate(p);
    return [x, y];
  };
}
export function removePoint(d: Drawing, id: string): Drawing {
  const points = Object.fromEntries(Object.entries(d.points).filter(([key]) => key !== id));
  return {
    ...(d.measure && !d.measure.ids.includes(id) ? { measure: d.measure } : {}),
    points,
    links: d.links.filter((l) => !l.ids.includes(id))
  };
}

export function translate(d: Drawing, ids: string[], delta: XYZ): Drawing {
  const points = { ...d.points };
  for (const id of ids) {
    const p = d.points[id];
    if (!p) return d;
    const next: XYZ = [p[0] + delta[0], p[1] + delta[1], p[2] + delta[2]];
    if (next.some((x) => Math.abs(x) > 5)) return d;
    points[id] = next;
  }
  return { ...d, points };
}

const heading = 'titre: Figure interactive';
export function describe(d: Drawing, camera: Camera) {
  let extent = Math.max(2, ...Object.values(d.points).map((p) => Math.hypot(...p)));
  for (const link of d.links)
    if (link.kind === 'sphere') {
      const [a, b] = link.ids.map((id) => d.points[id]);
      if (a && b) extent = Math.max(extent, Math.hypot(...a) + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
  const m = measure(d);
  if (m?.marker) extent = Math.max(extent, Math.hypot(...m.marker.p));
  const rows = [
    'modele: libre',
    d.measure ? heading + ' – ' + d.measure.kind + ' ' + d.measure.ids.join('') : heading,
    'espace: ' + [Math.ceil(extent), camera.azimut, camera.elevation, 100].join(' ; '),
    'duree: 1',
    'courbe: non'
  ];
  for (const [id, p] of Object.entries(d.points)) rows.push('point: ' + [id, ...p].join(' ; '));
  for (const { kind, ids } of d.links) {
    if (kind === 'sphere') {
      const [a, b] = ids.map((x) => x.toLowerCase());
      rows.push(
        'sphere: ' + ids[0] + ' ; sqrt(' + [...'xyz'].map((k) => '(' + k + b + '-' + k + a + ')^2').join('+') + ')'
      );
    } else rows.push(kind + ': ' + ids.join(' ; '));
  }
  if (m) rows.push(...m.rows);
  else rows.push('mesure: points ; ' + Object.keys(d.points).length);
  return rows;
}
// Réouverture sans perte uniquement si la description est exactement reproductible.
export function restore(rows: string[]) {
  const [title, info] = rows[1]?.split(' – ') ?? [];
  if (title !== heading) return;
  const d = empty();
  const [, azimut, elevation] = (rows[2] ?? '').slice(8).split(' ; ').map(Number);
  if (azimut === undefined || elevation === undefined || (elevation < 15 && (elevation !== 0 || azimut !== 0))) return;
  const camera = { azimut, elevation };
  for (const row of rows.slice(5, -1)) {
    const [kind, body = ''] = row.split(': ');
    const ids = body.split(' ; ');
    const [id = '', x, y, z] = ids;
    if (info && ['projection', 'intersection', 'angle', 'mesure'].includes(kind ?? '')) break;
    if (kind === 'point') {
      if (!/^[A-Z]$/.test(id)) return;
      const p: XYZ = [Number(x), Number(y), Number(z)];
      if (!p.every((v) => snap(v) === v)) return;
      d.points[id] = p;
    } else {
      const spec = tools.find((t) => t[0] === kind);
      if (!spec) return;
      if (kind === 'sphere') ids[1] = /sqrt\(\(x([a-z])/.exec(x ?? '')?.[1]?.toUpperCase() ?? '';
      if (ids.length !== spec[2] || ids.some((k) => !Object.hasOwn(d.points, k))) return;
      d.links.push({ kind: spec[0], ids });
    }
  }
  if (info) {
    const [kind, letters = ''] = info.split(' ');
    const spec = measures.find((t) => t[0] === kind);
    if (!spec || letters.length !== spec[2] || [...letters].some((id) => !d.points[id])) return;
    d.measure = { kind: spec[0], ids: [...letters] };
    if (problem(d)) return;
  }
  if (describe(d, camera).join('\n') !== rows.join('\n')) return;
  return { d, camera };
}

export function writeFigure(src: string, line: number, d: Drawing, camera: Camera) {
  const rows = src.split(/\r?\n/);
  const block = ['@animation', ...describe(d, camera), '@fin'];
  if (!line) {
    const start = src.length ? src + '\n\n' : '';
    return {
      source: start + ['::: etape Figure interactive', ...block, ':::'].join('\n'),
      line: start.split('\n').length
    };
  }
  const end = rows.indexOf('@fin', line);
  if (rows[line - 1] !== '@animation' || end < 0 || !restore(rows.slice(line, end)))
    throw Error('La figure a changé. Rouvre-la depuis le cours.');
  rows.splice(line - 1, end - line + 2, ...block);
  return { source: rows.join('\n'), line };
}
