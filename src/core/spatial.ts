import type { XYZ } from './space';
export const sub = ([x, y, z]: XYZ, [a, b, c]: XYZ): XYZ => [x - a, y - b, z - c];
export const shift = ([x, y, z]: XYZ, [a, b, c]: XYZ, k: number): XYZ => [x + k * a, y + k * b, z + k * c];
export const dot = ([x, y, z]: XYZ, [a, b, c]: XYZ) => x * a + y * b + z * c;
export const cross = ([x, y, z]: XYZ, [a, b, c]: XYZ): XYZ => [y * c - z * b, z * a - x * c, x * b - y * a];
export const unit = (v: XYZ): XYZ => {
  const len = Math.hypot(...v);
  if (len === 0) throw Error('Direction indéfinie');
  return [v[0] / len, v[1] / len, v[2] / len];
};

const eps = 1e-12;
function normal(a: XYZ, b: XYZ, c: XYZ) {
  const n = cross(unit(sub(b, a)), unit(sub(c, a)));
  if (Math.hypot(...n) <= eps) throw Error('Le plan exige trois points non alignés');
  return unit(n);
}

export function projectPoint(m: XYZ, a: XYZ, b: XYZ, c?: XYZ): XYZ {
  if (c) {
    const n = normal(a, b, c);
    return shift(m, n, -dot(sub(m, a), n));
  }
  const u = unit(sub(b, a));
  return shift(a, u, dot(sub(m, a), u));
}

export function intersection(a: XYZ, b: XYZ, c: XYZ, d: XYZ, e?: XYZ): XYZ {
  const u = unit(sub(b, a)),
    delta = sub(c, a);
  if (e) {
    const n = normal(c, d, e),
      k = dot(u, n);
    if (Math.abs(k) <= eps) throw Error('Droite parallèle au plan ou incluse dans celui-ci');
    return shift(a, u, dot(delta, n) / k);
  }
  const v = unit(sub(d, c)),
    n = cross(u, v);
  if (Math.hypot(...n) <= eps) throw Error('Droites parallèles ou confondues');
  if (Math.abs(dot(delta, unit(n))) > eps * Math.hypot(...delta)) throw Error('Droites non coplanaires');
  return shift(a, u, dot(cross(delta, v), n) / dot(n, n));
}

export function angle(a: XYZ, b: XYZ, c: XYZ) {
  const u = unit(sub(a, b)),
    v = unit(sub(c, b));
  return (Math.atan2(Math.hypot(...cross(u, v)), dot(u, v)) * 180) / Math.PI;
}

// Le solide est défini par un centre et un rayon, deux sommets opposés ou quatre sommets.
export function section(
  a: XYZ,
  b: XYZ,
  c: XYZ,
  solid: XYZ[],
  radius?: number,
  draw = true
): { area: number; points: XYZ[] } {
  const n = normal(a, b, c),
    u = unit(sub(b, a)),
    v = cross(n, u);
  const signed = (p: XYZ) => dot(sub(p, a), n);
  const [first, last] = solid;
  if (!first) throw Error('Solide absent');
  if (radius !== undefined) {
    const h = signed(first),
      center = shift(first, n, -h);
    if (Math.abs(h) > radius * (1 + eps)) return { area: 0, points: [] };
    if (Math.abs(h) >= radius * (1 - eps)) return { area: 0, points: [center] };
    const r2 = (radius - h) * (radius + h),
      r = Math.sqrt(r2);
    const points = draw
      ? Array.from({ length: 80 }, (_, i) => {
          const t = (i * Math.PI) / 40;
          return shift(shift(center, u, r * Math.cos(t)), v, r * Math.sin(t));
        })
      : [];
    return { area: Math.PI * r2, points };
  }
  const points: XYZ[] = [];
  const tolerance = eps * Math.max(...solid.map((x) => Math.hypot(...sub(x, first))));
  // Inclure une arête contenue dans le plan sans répéter les sommets adjacents.
  function edge(p: XYZ, q: XYZ) {
    const h = signed(p),
      k = signed(q);
    if (Math.abs(h) <= tolerance || Math.abs(k) <= tolerance) {
      for (const x of [p, q]) if (Math.abs(signed(x)) <= tolerance && !points.includes(x)) points.push(x);
    } else if (h * k < 0) points.push(shift(p, sub(q, p), h / (h - k)));
  }
  if (solid.length === 2 && last) {
    const vertices = Array.from({ length: 8 }, (_, i): XYZ => [
      i & 1 ? first[0] : last[0],
      i & 2 ? first[1] : last[1],
      i & 4 ? first[2] : last[2]
    ]);
    for (const [i, p] of vertices.entries())
      for (const bit of [1, 2, 4]) {
        const q = vertices[i | bit];
        if (q && q !== p) edge(p, q);
      }
  } else {
    for (const [i, p] of solid.entries()) for (const q of solid.slice(i + 1)) edge(p, q);
  }
  if (points.length < 3) return { area: 0, points };
  // La section est convexe. Trier autour du barycentre dans une base du plan.
  const center = points.reduce<XYZ>((m, p) => shift(m, p, 1 / points.length), [0, 0, 0]);
  function polar(p: XYZ) {
    const d = sub(p, center);
    return Math.atan2(dot(d, v), dot(d, u));
  }
  points.sort((p, q) => polar(p) - polar(q));
  let area = 0;
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length] ?? p;
    area += dot(n, cross(sub(p, center), sub(q, center))) / 2;
  }
  return { area: Math.abs(area), points };
}
