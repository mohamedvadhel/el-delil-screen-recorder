import { angle, sub, shift, dot, cross, unit, section } from './spatial';
import type { Params } from './anim';
import type { SceneItem } from './scene';
import { view, type XYZ } from './space';

export const arities = new Map([
  ['segment', 2],
  ['vecteur', 2],
  ['droite', 2],
  ['plan', 3],
  ['tetraedre', 4],
  ['pave', 2],
  ['sphere', 1]
]);
export type Shape = { kind: string; ids: string[]; radius?: string; cut?: Shape };
export function coords(id: string, s: Params): XYZ {
  const n = id.toLowerCase();
  return [s['x' + n] ?? NaN, s['y' + n] ?? NaN, s['z' + n] ?? NaN];
}
export function validShape({ kind, ids, radius }: Shape, s: Params) {
  const [a, b, c, d] = ids.map((id) => coords(id, s));
  if (radius) return (s[radius] ?? 0) > 0;
  if (!a || !b) return false;
  const ab = sub(b, a);
  if (kind === 'pave') return ab.every((x) => x !== 0);
  if (kind === 'droite') return Math.hypot(...ab) > 0;
  if (!c) return true;
  const ac = sub(c, a),
    normal = cross(ab, ac);
  const area = Math.hypot(...normal);
  if (area <= 1e-12 * Math.hypot(...ab) * Math.hypot(...ac)) return false;
  if (!d) return true;
  const ad = sub(d, a);
  return Math.abs(dot(normal, ad)) > 1e-12 * area * Math.hypot(...ad);
}

// Les plans et les droites sont représentés par des portions finies dans le cadre du cours.
export function construction(s: Params, size: number, points: Set<string>, shapes: Shape[], trail: XYZ[]): SceneItem[] {
  const { path, project, depth } = view(s, 1 / size);
  const out: SceneItem[] = [];
  for (const shape of shapes) {
    const [a, b, c, d] = shape.ids.map((id) => coords(id, s));
    if (!a) continue;
    if (shape.cut && b && c) {
      const solid = shape.cut;
      const { points: cut } = section(
        a,
        b,
        c,
        solid.ids.map((id) => coords(id, s)),
        solid.radius ? s[solid.radius] : undefined
      );
      if (cut.length > 1) out.push(path(cut, 3, false, cut.length > 2));
      if (cut.length <= 6) for (const p of cut) out.push({ t: 'dot', p: project(p), dir: [0, 1], color: 3 });
      continue;
    }
    if (shape.radius) {
      const r = s[shape.radius] ?? 0;
      out.push({ t: 'circle', c: project(a), r: r / size, color: 2, style: 'line' });
      out.push(
        path(
          Array.from({ length: 65 }, (_, i): XYZ => [
            a[0] + r * Math.cos((i * Math.PI) / 32),
            a[1] + r * Math.sin((i * Math.PI) / 32),
            a[2]
          ]),
          2,
          true
        )
      );
      continue;
    }
    if (!b) continue;
    switch (shape.kind) {
      case 'angle': {
        if (!c) break;
        const ba = sub(a, b),
          bc = sub(c, b),
          u = unit(ba),
          n = cross(u, unit(bc));
        if (Math.hypot(...n) < 1e-12) break;
        const v = cross(unit(n), u);
        const r = Math.min(size * 0.17, Math.hypot(...ba) * 0.5, Math.hypot(...bc) * 0.5);
        const end = (angle(a, b, c) * Math.PI) / 180;
        out.push(
          path(
            Array.from({ length: 33 }, (_, i) => {
              const t = (end * i) / 32;
              return shift(shift(b, u, r * Math.cos(t)), v, r * Math.sin(t));
            }),
            3
          )
        );
        break;
      }
      case 'segment':
        out.push(path([a, b]));
        break;
      case 'vecteur':
        out.push({ t: 'vec', a: project(a), b: project(b), color: 3 });
        break;
      case 'droite': {
        const u = unit(sub(b, a));
        const foot = shift(a, u, -dot(a, u));
        out.push(path([shift(foot, u, -size), shift(foot, u, size)], 2));
        break;
      }
      case 'plan': {
        if (!c) break;
        const u = unit(sub(b, a)),
          v = unit(cross(cross(u, sub(c, a)), u));
        const corners = [a, b, c].map((q) => [dot(sub(q, a), u), dot(sub(q, a), v)] as const);
        const xs = corners.map((q) => q[0]),
          ys = corners.map((q) => q[1]);
        const margin = size * 0.16;
        const x0 = Math.min(...xs) - margin,
          x1 = Math.max(...xs) + margin,
          y0 = Math.min(...ys) - margin,
          y1 = Math.max(...ys) + margin;
        const at = (x: number, y: number) => shift(shift(a, u, x), v, y);
        out.unshift(path([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], 2, false, true));
        break;
      }
      case 'tetraedre': {
        if (!c || !d) break;
        const vertices = [a, b, c, d];
        for (const [i, p] of vertices.entries())
          for (const q of vertices.slice(i + 1)) {
            const [r, t] = vertices.filter((x) => x !== p && x !== q);
            if (!r || !t) continue;
            const front = (x: XYZ, y: XYZ) => {
              const n = cross(sub(q, p), sub(x, p));
              return depth(n) * dot(n, sub(y, p)) <= 0;
            };
            out.push(path([p, q], 1, !front(r, t) && !front(t, r)));
          }
        break;
      }
      case 'pave': {
        for (const x of [a[0], b[0]])
          for (const y of [a[1], b[1]])
            for (const z of [a[2], b[2]]) {
              const p: XYZ = [x, y, z];
              for (const i of [0, 1, 2] as const) {
                if (p[i] !== a[i]) continue;
                const end: XYZ = [...p];
                end[i] = b[i];
                const visible = p.some((v, j) => {
                  if (i === j) return false;
                  const n: XYZ = [0, 0, 0];
                  n[j] = 2 * v - (a[j] ?? 0) - (b[j] ?? 0);
                  return depth(n) >= 0;
                });
                out.push(path([p, end], 1, !visible));
              }
            }
        break;
      }
    }
  }
  if (trail.length > 1) out.push(path(trail, 3));
  // Confondre les étiquettes uniquement si les positions coïncident dans l’espace.
  const groups = new Map<string, string>();
  for (const id of points) {
    const key = coords(id, s).join(',');
    groups.set(key, groups.has(key) ? groups.get(key) + '=' + id : id);
  }
  const labels = [...groups.values()].map((label) => ({ label, p: project(coords(label.charAt(0), s)) }));
  for (const [i, { label, p }] of labels.entries()) {
    const nearby = labels.slice(0, i).filter((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 0.22).length;
    const dx = (p[0] < 0 ? -1 : 1) * (nearby % 2 ? -1 : 1);
    out.push({
      t: 'dot',
      p,
      label,
      dir: [dx * (label.length > 1 ? 2.2 : 1), p[1] < 0 ? -0.95 : 0.95],
      color: i % 2 ? 3 : 2
    });
  }
  return out;
}
