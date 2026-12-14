import { angle, cross, dot, intersection, projectPoint, sub } from './spatial';
import type { XYZ } from './space';
import type { Drawing } from './workshop';

export const measures = [
  ['distance', 'Distance', 2, 'deux extrémités'],
  ['angle', 'Angle', 3, 'sommet en deuxième'],
  ['aire', 'Aire', 3, 'trois sommets du triangle'],
  ['volume', 'Volume', 4, 'base puis sommet'],
  ['pied', 'Projeté sur droite', 3, 'point puis droite'],
  ['projection', 'Projeté sur plan', 4, 'point puis plan'],
  ['croisement', 'Deux droites', 4, 'deux points par droite'],
  ['intersection', 'Droite et plan', 5, 'deux points puis trois']
] as const;
export type Measure = { kind: (typeof measures)[number][0]; ids: string[] };

export function measure(d: Drawing) {
  if (!d.measure) return;
  const { kind, ids } = d.measure;
  const points = ids.map((id) => d.points[id]);
  const [a, b, c, f, g] = points;
  if (!a || !b) throw Error('Points manquants');
  const name = ids.join('');
  const rows: string[] = [];
  const paths: XYZ[][] = [];
  const number = (x: number) => Number(x.toFixed(3)).toLocaleString('fr-FR');
  const segments: string[] = [];
  function outline(chain: string) {
    for (let i = 1; i < chain.length; i++) {
      const pair = chain.slice(i - 1, i + 1);
      if (!d.links.some((l) => l.kind === 'segment' && l.ids.every((id) => pair.includes(id))))
        segments.push('segment: ' + pair.split('').join(' ; '));
    }
  }
  function result(label: string, value: number, unit: string, text: string, marker?: { id: string; p: XYZ }) {
    rows.push('mesure: ' + label + ' ; ' + Number(value.toFixed(10)) + ' ; ' + unit);
    return { text, paths, marker, rows: [...rows, ...segments] };
  }
  if (kind === 'distance') {
    const length = Math.hypot(...sub(a, b));
    paths.push([a, b]);
    outline(name);
    return result('distance', length, 'u', name + ' = ' + number(length) + ' u');
  }
  if (!c) throw Error('Trois points requis');
  if (kind === 'angle') {
    const degrees = angle(a, b, c);
    paths.push([a, b, c]);
    outline(name);
    rows.push('angle: alpha ; ' + ids.join(' ; '));
    return result('angle', degrees, '°', '∠' + name + ' = ' + number(degrees) + '°');
  }
  if (kind === 'aire' || kind === 'volume') {
    const n = cross(sub(b, a), sub(c, a));
    const area = Math.hypot(...n) / 2;
    const base = 'Aire ' + name.slice(0, 3) + ' = ' + number(area) + ' u²';
    paths.push([a, b, c, a]);
    const triangle = name.slice(0, 3) + name.charAt(0);
    if (!f || !d.links.some((l) => l.kind === 'tetraedre' && l.ids.every((id) => name.includes(id)))) {
      outline(triangle);
      if (f)
        for (const [i, v] of [a, b, c].entries()) {
          const id = name.charAt(i);
          paths.push([f, v]);
          outline(id + name.charAt(3));
        }
    }
    if (!f) return result('aire', area, 'u²', base);
    const foot = projectPoint(f, a, b, c);
    paths.push([f, foot]);
    const height = Math.hypot(...sub(f, foot));
    const volume = Math.abs(dot(n, sub(f, a))) / 6;
    return result('volume', volume, 'u³', base + ' · h = ' + number(height) + ' u · V = ' + number(volume) + ' u³');
  }
  const id = [...'HIJKLMNOPQRSTUVWXYZ'].find((k) => !d.points[k]);
  if (!id || Object.keys(d.points).length >= 10)
    throw Error('Réserve un point pour le résultat (9 points libres maximum).');
  const proj = kind === 'projection' || kind === 'pied';
  if (!proj && !f) throw Error('Quatre points requis');
  const p = f && !proj ? intersection(a, b, c, f, g) : projectPoint(a, b, c, f);
  if (Math.hypot(...p) > 1e6 || Math.hypot(...sub(a, p)) > 1e6)
    throw Error('Résultat hors du cadre. Rapproche les points ou change la direction.');

  rows.push([proj ? 'projection: ' + id : 'intersection: ' + id, ...ids].join(' ; '));
  if (proj) {
    paths.push([a, p], f ? [b, c, f, b] : [b, p, c]);
    if (f) outline(name.slice(1) + name.charAt(1));
    else outline(name.charAt(1) + id + name.charAt(2));
    rows.push('segment: ' + ids[0] + ' ; ' + id);
  } else if (f) {
    paths.push([a, p, b]);
    if (!g) paths.push([c, p, f]);
    else paths.push([c, f, g, c]);
    segments.push('segment: ' + ids[0] + ' ; ' + id, 'segment: ' + ids[1] + ' ; ' + id);
    if (!g) segments.push('segment: ' + ids[2] + ' ; ' + id, 'segment: ' + ids[3] + ' ; ' + id);
    else outline(name.slice(2) + name.charAt(2));
  }
  const length = Math.hypot(...sub(a, p));
  return result(
    'distance',
    length,
    'u',
    id + ' (' + p.map(number).join(' ; ') + ') · ' + ids[0] + id + ' = ' + number(length) + ' u',
    { id, p }
  );
}
