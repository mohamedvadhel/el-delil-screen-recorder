/**
 * Schémas annotés de SVT (bloc @schema) : une bibliothèque de dessins faits une fois en SVG, légendés en
 * français. Le cours choisit le schéma, sa variante et les légendes à écrire, dans l'ordre, avec des pauses.
 * Le sarcomère est calculé (bandes A, I et zone H selon l'état de contraction).
 * Coordonnées : boîte de 200 × 140, y vers le bas. TypeScript pur, sans DOM.
 */
import type { Diagnostic } from './types';

class SchemaError extends Error {}

export type Ink = 1 | 2 | 3;
/** Trait : `line` plein, `thin` fin, `dash` pointillés, `tint` surface teintée, `fill` surface pleine. */
export interface Part {
  d: string;
  style: 'line' | 'thin' | 'dash' | 'tint' | 'fill';
  color: Ink;
}
/** Légende : point désigné et texte ; `inline` place le texte à ce décalage du point, sans trait de rappel. */
export interface Legend {
  key: string;
  text: string;
  at: [number, number];
  inline?: [number, number];
}
export interface SchemaDef {
  title: string;
  parts: Part[];
  legends: Legend[];
}

export type SchemaItem =
  { t: 'schema'; name: string; title: string; parts: Part[]; steps: (Legend | 'pause')[] } | { t: 'pause' };

/* ---------- outils de dessin ---------- */

const n = (v: number): string => String(Math.round(v * 10) / 10);
const P = (d: string, style: Part['style'] = 'line', color: Ink = 1): Part => ({ d, style, color });
const L = (key: string, text: string, at: [number, number], inline?: [number, number]): Legend =>
  inline ? { key, text, at, inline } : { key, text, at };

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(cy)}Z`;
}
/** Courbe fermée lisse passant par les points (Catmull-Rom → Bézier). */
export function smooth(pts: [number, number][], closed = true): string {
  const k = pts.length;
  const at = (i: number): [number, number] => pts[closed ? (i + k) % k : Math.max(0, Math.min(k - 1, i))] ?? [0, 0];
  let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
  const end = closed ? k : k - 1;
  for (let i = 0; i < end; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${n(c1[0] ?? 0)} ${n(c1[1] ?? 0)} ${n(c2[0] ?? 0)} ${n(c2[1] ?? 0)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}
/** Contour irrégulier autour d'un centre (rayons relatifs donnés). */
const blob = (cx: number, cy: number, rx: number, ry: number, r: number[]): string =>
  smooth(
    r.map((f, i): [number, number] => {
      const a = (i / r.length) * 2 * Math.PI;
      return [cx + rx * f * Math.cos(a), cy + ry * f * Math.sin(a)];
    })
  );
/** Gélule (mitochondrie, chloroplaste) orientée selon l'angle `deg`. */
function capsule(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const p = (x: number, y: number): string => `${n(cx + x * c - y * s)} ${n(cy + x * s + y * c)}`;
  return `M${p(-rx + ry, -ry)}L${p(rx - ry, -ry)}A${n(ry)} ${n(ry)} 0 0 1 ${p(rx - ry, ry)}L${p(-rx + ry, ry)}A${n(ry)} ${n(ry)} 0 0 1 ${p(-rx + ry, -ry)}Z`;
}
/** Crêtes d'une petite mitochondrie : traits en travers, alternés. */
function cristae(cx: number, cy: number, rx: number, ry: number, deg: number, k = 4): string {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const p = (x: number, y: number): string => `${n(cx + x * c - y * s)} ${n(cy + x * s + y * c)}`;
  let d = '';
  for (let i = 0; i < k; i++) {
    const x = -rx * 0.6 + (i * 1.2 * rx) / (k - 1);
    const y0 = i % 2 ? ry * 0.8 : -ry * 0.8;
    d += `M${p(x, y0)}L${p(x, y0 * -0.2)}`;
  }
  return d;
}

/* ---------- bibliothèque ---------- */

function celluleAnimale(): SchemaDef {
  const parts: Part[] = [
    P(blob(100, 70, 88, 60, [1, 0.97, 1.02, 0.95, 1, 1.03, 0.97, 1, 0.96, 1.02, 0.99, 0.95])),
    P(ellipse(94, 72, 25, 22), 'tint', 2),
    P(ellipse(94, 72, 25, 22), 'line', 2),
    P(ellipse(94, 72, 22, 19), 'thin', 2),
    P(ellipse(99, 67, 7, 6), 'fill', 2),
    P(capsule(42, 45, 14, 6, -25)),
    P(cristae(42, 45, 14, 6, -25), 'thin'),
    P(capsule(150, 104, 15, 6, 15)),
    P(cristae(150, 104, 15, 6, 15), 'thin'),
    P('M124 52Q134 72 124 94M130 48Q142 72 130 98M136 46Q150 72 136 100', 'thin', 3),
    P('M148 30q12 -6 24 0M146 37q14 -6 28 0M147 44q12 -6 24 0', 'line', 3),
    P(
      [
        [127, 60],
        [133, 70],
        [128, 84],
        [139, 57],
        [140, 88]
      ]
        .map(([x, y]) => `M${(x ?? 0) - 1} ${y}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0`)
        .join(''),
      'line',
      3
    )
  ];
  return {
    title: 'Cellule animale',
    parts,
    legends: [
      L('membrane', 'membrane plasmique', [12, 70]),
      L('cytoplasme', 'cytoplasme', [55, 105]),
      L('noyau', 'noyau', [80, 84]),
      L('enveloppe', 'enveloppe nucléaire', [80, 52]),
      L('nucleole', 'nucléole', [99, 67]),
      L('mitochondrie', 'mitochondrie', [42, 45]),
      L('reticulum', 'réticulum endoplasmique', [142, 74]),
      L('ribosomes', 'ribosomes', [140, 88]),
      L('golgi', 'appareil de Golgi', [172, 37])
    ]
  };
}

function celluleVegetale(): SchemaDef {
  const rr = (o: number): string => {
    const [x0, y0, x1, y1, r] = [10 + o, 8 + o, 190 - o, 132 - o, 10];
    return `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
  };
  const chloro = (x: number, y: number, deg: number): Part[] => [
    P(capsule(x, y, 13, 6, deg), 'tint', 2),
    P(capsule(x, y, 13, 6, deg), 'line', 2),
    P(cristae(x, y, 13, 5, deg, 5), 'thin', 2)
  ];
  return {
    title: 'Cellule végétale',
    parts: [
      P(rr(0)),
      P(rr(5)),
      P(rr(8), 'thin'),
      P(blob(112, 74, 58, 40, [1, 0.96, 1.03, 0.98, 1, 1.02, 0.97, 1.01]), 'tint', 3),
      P(blob(112, 74, 58, 40, [1, 0.96, 1.03, 0.98, 1, 1.02, 0.97, 1.01]), 'line', 3),
      P(ellipse(36, 38, 15, 13), 'tint', 1),
      P(ellipse(36, 38, 15, 13)),
      P(ellipse(39, 36, 4, 4), 'fill'),
      ...chloro(36, 108, -15),
      ...chloro(172, 30, 30),
      ...chloro(172, 112, -30),
      P(capsule(32, 74, 10, 5, 80)),
      P(cristae(32, 74, 10, 5, 80, 3), 'thin')
    ],
    legends: [
      L('paroi', 'paroi (pectocellulosique)', [10, 100]),
      L('membrane', 'membrane plasmique', [190, 74]),
      L('cytoplasme', 'cytoplasme', [55, 120]),
      L('vacuole', 'vacuole', [112, 74], [0, 0]),
      L('noyau', 'noyau', [24, 30]),
      L('chloroplaste', 'chloroplaste', [172, 112]),
      L('mitochondrie', 'mitochondrie', [32, 74])
    ]
  };
}

function mitochondrie(): SchemaDef {
  const outer = capsule(100, 70, 92, 50, 0);
  // membrane interne : contour intérieur, avec des crêtes en doigts de gant alternées
  let inner = '';
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 23;
    const top = i % 2 === 0;
    const [y0, y1] = top ? [28, 78] : [112, 62];
    inner += `M${x - 4} ${y0}L${x - 4} ${y1}Q${x} ${y1 + (top ? 6 : -6)} ${x + 4} ${y1}L${x + 4} ${y0}`;
  }
  return {
    title: 'Mitochondrie (coupe longitudinale)',
    parts: [
      P(outer),
      P(capsule(100, 70, 86, 44, 0), 'tint', 2),
      P(capsule(100, 70, 86, 44, 0), 'line', 2),
      P(inner, 'line', 2),
      P('M150 88q6 -8 12 0t12 0M60 52q6 -8 12 0', 'thin', 3),
      P(
        'M120 46a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0M88 96a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0M140 60a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0',
        'fill',
        1
      )
    ],
    legends: [
      L('externe', 'membrane externe', [40, 25]),
      L('interne', 'membrane interne', [160, 30]),
      L('espace', 'espace intermembranaire', [14, 70]),
      L('cretes', 'crête mitochondriale', [145, 50]),
      L('matrice', 'matrice', [110, 96]),
      L('adn', 'ADN mitochondrial', [162, 88]),
      L('ribosomes', 'ribosomes', [89, 97])
    ]
  };
}

/** Sarcomère : stries Z, filaments fins d'actine et épais de myosine ; bandes calculées selon l'état. */
export function sarcomere(contracte: boolean): SchemaDef & { bands: { A: number; I: number; H: number } } {
  const half = contracte ? 60 : 80; // demi-longueur du sarcomère (Z au centre)
  const [z1, z2] = [100 - half, 100 + half];
  const actin = 60;
  const myo = 45; // demi-longueur de la myosine
  const parts: Part[] = [];
  // stries Z en zigzag
  for (const z of [z1, z2]) parts.push(P(`M${z} 40l-3 6l6 6l-6 6l6 6l-6 6l6 6l-6 6l6 6l-3 6`, 'line', 1));
  // myosine : trois filaments épais, avec têtes
  let heads = '';
  for (const y of [58, 70, 82]) {
    parts.push(P(`M${100 - myo} ${y}H${100 + myo}`, 'line', 3));
    for (let x = 100 - myo + 4; x < 100 + myo - 2; x += 7) {
      if (Math.abs(x - 100) < 6) continue;
      const s = x < 100 ? -1 : 1;
      heads += `M${x} ${y}l${s * 3} -4M${x} ${y}l${s * 3} 4`;
    }
  }
  parts.push(P(heads, 'thin', 3));
  // actine : quatre filaments fins de chaque côté, depuis chaque strie Z
  let act = '';
  for (const y of [52, 64, 76, 88]) act += `M${z1} ${y}h${actin}M${z2} ${y}h${-actin}`;
  // filaments des sarcomères voisins, au-delà des stries Z
  for (const y of [52, 64, 76, 88]) act += `M${z1} ${y}h-12M${z2} ${y}h12`;
  parts.push(P(act, 'line', 2));
  // ligne M
  parts.push(P('M100 48V92', 'dash', 1));
  // accolades : sarcomère (en haut), bande A, demi-bande I, zone H
  const brace = (x0: number, x1: number, y: number, up: boolean): string => {
    const s = up ? -1 : 1;
    return `M${x0} ${y - 4 * s}V${y}H${x1}V${y - 4 * s}`;
  };
  parts.push(P(brace(z1, z2, 18, true), 'thin', 1));
  parts.push(P(brace(100 - myo, 100 + myo, 104, false), 'thin', 3));
  parts.push(P(brace(z1, 100 - myo, 118, false), 'thin', 2));
  const hx0 = z1 + actin;
  const hx1 = z2 - actin;
  if (hx1 > hx0) parts.push(P(brace(hx0, hx1, 38, true), 'thin', 3));
  const A = 2 * myo;
  const I = 2 * (100 - myo - z1);
  const H = Math.max(0, hx1 - hx0);
  const legends: Legend[] = [
    L('sarcomere', 'sarcomère', [100, 18], [0, -9]),
    L('strie', 'strie Z', [z1, 94], [0, 9]),
    L('actine', 'filament fin d’actine', [z1 + 20, 52]),
    L('myosine', 'filament épais de myosine', [100 + myo - 6, 82]),
    L('ligne', 'ligne M', [100, 92], [0, 7]),
    L('bandeA', 'bande A', [100, 104], [0, 9]),
    L('bandeI', 'demi-bande I', [(z1 + 100 - myo) / 2, 118], [0, 9])
  ];
  if (hx1 > hx0) legends.push(L('zoneH', 'zone H', [100, 38], [0, -8]));
  return {
    title: contracte ? 'Sarcomère contracté' : 'Sarcomère relâché',
    parts,
    legends,
    bands: { A, I, H }
  };
}

function chromosome(deux: boolean): SchemaDef {
  const rod = (c: number): string => {
    const [w, y0, yc, y1] = [8, 18, 52, 124];
    return `M${c - w} ${y0 + w}A${w} ${w} 0 0 1 ${c + w} ${y0 + w}L${c + w} ${yc - 9}Q${c + 3} ${yc} ${c + w} ${yc + 9}L${c + w} ${y1 - w}A${w} ${w} 0 0 1 ${c - w} ${y1 - w}L${c - w} ${yc + 9}Q${c - 3} ${yc} ${c - w} ${yc - 9}Z`;
  };
  const cs = deux ? [90, 110] : [100];
  const parts: Part[] = [];
  for (const c of cs) parts.push(P(rod(c), 'tint', 2), P(rod(c), 'line', 2));
  parts.push(P(ellipse(100, 52, deux ? 8 : 4, 4), 'fill', 3));
  const right = cs[cs.length - 1] ?? 100;
  return {
    title: deux ? 'Chromosome à deux chromatides' : 'Chromosome à une chromatide',
    parts,
    legends: [
      L('chromatide', deux ? 'chromatide (sœur)' : 'chromatide', [right + 8, 90]),
      L('centromere', 'centromère', [100, 52]),
      L('brascourt', 'bras court', [(cs[0] ?? 100) - 8, 32]),
      L('braslong', 'bras long', [(cs[0] ?? 100) - 8, 100])
    ]
  };
}

function neurone(): SchemaDef {
  const soma = blob(36, 70, 17, 15, [1, 1.3, 0.8, 1.05, 0.85, 1.35, 0.8, 1.2, 0.9, 1.25]);
  const dend =
    'M22 58L8 40l-4 -10M8 40l-6 2M20 66L2 64M20 76L6 92l-4 8M6 92l-6 0M30 54L26 30l4 -10M26 30l-8 -6M44 56L50 36l8 -8M34 86L30 108l-6 8M30 108l6 6M46 84L56 104';
  let myel = '';
  for (let x = 66; x < 150; x += 22) myel += capsule(x + 9, 70, 9, 6, 0);
  return {
    title: 'Neurone',
    parts: [
      P(soma),
      P(ellipse(34, 70, 6, 5), 'fill', 2),
      P(dend, 'line', 1),
      P('M54 70H170', 'line', 1),
      P(myel, 'tint', 3),
      P(myel, 'line', 3),
      P('M170 70L188 54M170 70L192 70M170 70L188 86', 'line', 1),
      P(
        [
          [188, 54],
          [192, 70],
          [188, 86]
        ]
          .map(([x, y]) => ellipse(x ?? 0, y ?? 0, 3, 3))
          .join(''),
        'fill',
        1
      )
    ],
    legends: [
      L('corps', 'corps cellulaire', [44, 80]),
      L('noyau', 'noyau', [34, 70]),
      L('dendrite', 'dendrite', [8, 40]),
      L('axone', 'axone', [158, 70]),
      L('myeline', 'gaine de myéline', [119, 64]),
      L('ranvier', 'nœud de Ranvier', [128, 70], [0, 12]),
      L('terminaison', 'arborisation terminale', [188, 86])
    ]
  };
}

function subduction(): SchemaDef {
  return {
    title: 'Zone de subduction',
    parts: [
      P('M0 40H116L112 56L0 56Z', 'tint', 2),
      P('M0 40H118', 'thin', 2),
      // lithosphère océanique qui plonge
      P('M0 56H96Q110 58 116 66L196 128M0 78H90Q104 80 110 88L176 140', 'line', 1),
      P('M0 56H96Q110 58 116 66L196 128L176 140L110 88Q104 80 90 78H0Z', 'tint', 1),
      // lithosphère continentale, arc volcanique
      P('M118 40L128 36H150L160 16L170 36H200M128 36L134 62L200 98', 'line', 1),
      P('M116 42L130 38L132 58Z', 'tint', 3),
      P('M116 42L130 38L132 58Z', 'thin', 3),
      P('M160 98Q156 70 160 22', 'dash', 3),
      P(ellipse(160, 96, 5, 4), 'fill', 3),
      P('M30 67H62M56 63L62 67L56 71', 'line', 3)
    ],
    legends: [
      L('ocean', 'océan', [40, 47], [0, 0]),
      L('lithoOcean', 'lithosphère océanique', [40, 74]),
      L('fosse', 'fosse océanique', [114, 58]),
      L('prisme', 'prisme d’accrétion', [126, 42]),
      L('lithoCont', 'lithosphère continentale', [186, 60]),
      L('volcan', 'volcan (arc volcanique)', [160, 18]),
      L('magma', 'magma', [160, 96]),
      L('asthenosphere', 'asthénosphère', [60, 120], [0, 0]),
      L('mouvement', 'sens du déplacement', [46, 67])
    ]
  };
}

function plante(): SchemaDef {
  const leaf = (x: number, y: number, s: number): string =>
    `M${x} ${y}Q${x + s * 16} ${y - 18} ${x + s * 38} ${y - 10}Q${x + s * 20} ${y + 8} ${x} ${y}ZM${x} ${y}L${x + s * 30} ${y - 9}`;
  let petals = '';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 2 * Math.PI;
    petals += ellipse(100 + 9 * Math.cos(a), 22 + 9 * Math.sin(a), 6, 6);
  }
  return {
    title: 'Plante à fleurs',
    parts: [
      P('M10 100H190', 'line', 1),
      P('M100 100V30', 'line', 2),
      P(leaf(100, 74, -1), 'tint', 2),
      P(leaf(100, 74, -1), 'line', 2),
      P(leaf(100, 56, 1), 'tint', 2),
      P(leaf(100, 56, 1), 'line', 2),
      P(petals, 'line', 3),
      P(ellipse(100, 22, 5, 5), 'fill', 3),
      P(
        'M100 100L96 116L88 128M96 116L104 132M100 100L112 112L122 120M112 112L110 126M100 100L84 108L72 112',
        'line',
        1
      )
    ],
    legends: [
      L('fleur', 'fleur', [108, 14]),
      L('feuille', 'feuille', [128, 48]),
      L('tige', 'tige', [100, 88]),
      L('racines', 'racines', [110, 126]),
      L('sol', 'sol', [20, 100])
    ]
  };
}

function cycleEau(): SchemaDef {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI;
    rays += `M${n(26 + 13 * Math.cos(a))} ${n(22 + 13 * Math.sin(a))}L${n(26 + 18 * Math.cos(a))} ${n(22 + 18 * Math.sin(a))}`;
  }
  return {
    title: 'Cycle de l’eau',
    parts: [
      P(ellipse(26, 22, 9, 9), 'tint', 3),
      P(ellipse(26, 22, 9, 9), 'line', 3),
      P(rays, 'thin', 3),
      P('M0 104q10 -4 20 0t20 0t20 0t20 0t20 0V140H0Z', 'tint', 2),
      P('M0 104q10 -4 20 0t20 0t20 0t20 0t20 0', 'line', 2),
      P('M100 140L150 56L200 120', 'line', 1),
      P('M100 128H200V140H100Z', 'tint', 2),
      P(blob(130, 26, 26, 11, [1, 0.8, 1, 0.85, 1.1, 0.8, 1, 0.9]), 'tint', 1),
      P(blob(130, 26, 26, 11, [1, 0.8, 1, 0.85, 1.1, 0.8, 1, 0.9])),
      P('M120 42l-4 10M132 42l-4 10M144 42l-4 10M126 54l-4 10M138 54l-4 10', 'thin', 2),
      P('M40 98q-6 -14 4 -26t4 -30M44 48L48 42L53 47M60 98q-6 -14 4 -26t4 -30M64 48L68 42L73 47', 'dash', 3),
      P('M158 74L120 112M126 112H120V106', 'line', 2),
      P('M176 104V122M172 118L176 122L180 118', 'line', 2)
    ],
    legends: [
      L('evaporation', 'évaporation', [44, 70]),
      L('condensation', 'condensation (nuage)', [150, 20]),
      L('precipitations', 'précipitations', [126, 58]),
      L('ruissellement', 'ruissellement', [140, 92]),
      L('infiltration', 'infiltration', [176, 112]),
      L('nappe', 'nappe phréatique', [180, 134]),
      L('mer', 'mer', [30, 120], [0, 0])
    ]
  };
}

/** Nom normalisé : minuscules, sans accents, espaces et tirets supprimés. */
export const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\s_'’-]+/g, '');

export const LIBRARY: Record<string, (variant: string) => SchemaDef> = {
  celluleanimale: () => celluleAnimale(),
  cellulevegetale: () => celluleVegetale(),
  mitochondrie: () => mitochondrie(),
  sarcomere: (v) => sarcomere(/contract/.test(norm(v))),
  chromosome: (v) => chromosome(/2|deux/.test(norm(v))),
  neurone: () => neurone(),
  subduction: () => subduction(),
  plante: () => plante(),
  cycledeleau: () => cycleEau()
};
const ALIAS: Record<string, string> = { cellule: 'celluleanimale', cycleeau: 'cycledeleau', fleur: 'plante' };
export const SCHEMA_NAMES = [
  'cellule animale',
  'cellule végétale',
  'mitochondrie',
  'sarcomère (relâché | contracté)',
  'chromosome (1 | 2 chromatides)',
  'neurone',
  'subduction',
  'plante',
  'cycle de l’eau'
];

/* ---------- analyse du bloc ---------- */

export function parseSchema(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): SchemaItem[] | null {
  const before = diag.length;
  const out: SchemaItem[] = [];
  let cur: { item: Extract<SchemaItem, { t: 'schema' }>; def: SchemaDef; explicit: boolean } | null = null;
  const finish = (): void => {
    if (cur && !cur.explicit) cur.item.steps.push(...cur.def.legends);
    cur = null;
  };
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        if (cur) cur.item.steps.push('pause');
        else out.push({ t: 'pause' });
        continue;
      }
      const m = /^([\wÀ-ÿ]+)\s*:\s*(.*)$/.exec(t);
      const key = norm(m?.[1] ?? '');
      const val = (m?.[2] ?? '').trim();
      if (m && key === 'schema') {
        finish();
        const [name = '', variant = ''] = val.split('|').map((x) => x.trim());
        const k = norm(name);
        const build = LIBRARY[ALIAS[k] ?? k];
        if (!build)
          throw new SchemaError(`Schéma « ${name} » inconnu. Schémas disponibles : ${SCHEMA_NAMES.join(', ')}.`);
        const def = build(variant);
        cur = {
          item: { t: 'schema', name: ALIAS[k] ?? k, title: def.title, parts: def.parts, steps: [] },
          def,
          explicit: false
        };
        out.push(cur.item);
        continue;
      }
      if (m && (key === 'legende' || key === 'legendes')) {
        if (!cur) throw new SchemaError('« legende: » suit une ligne « schema: ».');
        cur.explicit = true;
        const [what = '', custom] = val.split('|').map((x) => x.trim());
        const shown = new Set(cur.item.steps.filter((s): s is Legend => s !== 'pause').map((s) => s.key));
        if (/^toutes?$/i.test(what)) {
          cur.item.steps.push(...cur.def.legends.filter((l) => !shown.has(l.key)));
          continue;
        }
        const w = norm(what);
        const found =
          cur.def.legends.find((l) => norm(l.key) === w) ?? cur.def.legends.find((l) => norm(l.text).startsWith(w));
        if (!w || !found)
          throw new SchemaError(
            `Légende « ${what} » absente du schéma « ${cur.def.title} ». Légendes : ${cur.def.legends.map((l) => l.text).join(', ')}.`
          );
        cur.item.steps.push(custom ? { ...found, text: custom } : found);
        continue;
      }
      if (m && key === 'titre') {
        if (!cur) throw new SchemaError('« titre: » suit une ligne « schema: ».');
        cur.item.title = val;
        continue;
      }
      throw new SchemaError(`Ligne de schéma inconnue : « ${t} » (schema, legende, titre, pause).`);
    } catch (e) {
      if (!(e instanceof SchemaError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  finish();
  if (diag.length > before) return null;
  if (!out.some((i) => i.t === 'schema')) {
    diag.push({
      line,
      severity: 'error',
      message: `Bloc de schéma vide : « schema: » suivi de l'un de : ${SCHEMA_NAMES.join(', ')}.`
    });
    return null;
  }
  return out;
}
