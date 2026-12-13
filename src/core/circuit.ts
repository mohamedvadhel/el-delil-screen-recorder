/**
 * Circuits électriques (bloc @circuit) : analyse d'une boucle écrite en série (`-`) et en dérivation (`//`),
 * puis placement automatique des dipôles sur un schéma normalisé (générateur à gauche, fils à angle droit).
 * TypeScript pur, sans DOM : le rendu (src/render/circuit.ts) ne fait que dessiner les éléments placés ici.
 * Coordonnées en unités de schéma, y vers le bas (comme à l'écran).
 */
import type { Diagnostic } from './types';

/** Dipôles reconnus : code écrit dans le cours → symbole. */
export const DIPOLES = {
  G: 'générateur (pile)',
  GBF: 'générateur basse fréquence',
  R: 'conducteur ohmique',
  C: 'condensateur',
  L: 'bobine',
  K: 'interrupteur ouvert',
  KF: 'interrupteur fermé',
  D: 'diode',
  DEL: 'diode électroluminescente',
  X: 'lampe',
  A: 'ampèremètre',
  V: 'voltmètre',
  M: 'moteur',
  I: 'flèche de courant'
} as const;
export type Dipole = keyof typeof DIPOLES;
const ALIAS: Record<string, Dipole> = { PILE: 'G', LAMPE: 'X', MOTEUR: 'M', LED: 'DEL' };

export type CircPt = [number, number];
/**
 * Élément placé. `a` : sens du courant à travers le dipôle (0 vers la droite, 90 vers le bas,
 * 180 vers la gauche, 270 vers le haut). Le nom s'écrit à gauche de ce sens, la tension de l'autre côté.
 */
export type CircItem =
  | { t: 'wire'; pts: CircPt[] }
  | { t: 'node'; x: number; y: number }
  /** `voie` : voie de l'oscilloscope branchée à l'entrée du dipôle (là où arrive le courant). */
  | {
      t: 'dipole';
      d: Dipole;
      x: number;
      y: number;
      a: 0 | 90 | 180 | 270;
      name?: string;
      u?: string;
      voie?: string;
    }
  /** Inverseur en haut à gauche : contact 1 vers le générateur, contact 2 vers la branche de décharge. */
  | { t: 'bascule'; c1: CircPt; c2: CircPt; pivot: CircPt; pos: 1 | 2; name?: string }
  /** Masse de l'oscilloscope sur le fil du bas. */
  | { t: 'masse'; x: number; y: number };

export interface Circuit {
  items: CircItem[];
  /** Cadre du schéma (hors étiquettes) : de (0, 0) à (w, h). */
  w: number;
  h: number;
}

/** Au plus : dipôles d'un circuit. */
export const CIRCUIT_LIMIT = 40;

type Node =
  | { k: 'dip'; d: Dipole; name?: string; u?: string; voie?: string }
  | { k: 'serie'; c: Node[] }
  | { k: 'par'; c: Node[] };

class CircuitError extends Error {}

/** Lecture de l'expression `G[E] - K - R[R_1 | u_R] - (C[C] // V)`. */
function parseExpr(src: string): Node {
  let i = 0;
  let count = 0;
  const ws = (): void => {
    while (i < src.length && /\s/.test(src[i] ?? '')) i++;
  };
  const isDash = (c: string | undefined): boolean => c === '-' || c === '–' || c === '—';
  const atom = (): Node => {
    ws();
    if (src[i] === '(') {
      i++;
      const n = serie();
      ws();
      if (src[i] !== ')') throw new CircuitError('Parenthèse non fermée : il manque « ) ».');
      i++;
      return n;
    }
    const m = /^[A-Za-z]+/.exec(src.slice(i));
    if (!m) {
      const c = src[i];
      throw new CircuitError(
        c === undefined ? 'Dipôle attendu en fin de ligne.' : `Dipôle attendu à la place de « ${src.slice(i, i + 8)} ».`
      );
    }
    i += m[0].length;
    const code = m[0].toUpperCase();
    const d = code in DIPOLES ? (code as Dipole) : ALIAS[code];
    if (!d)
      throw new CircuitError(
        `Dipôle inconnu « ${m[0]} » : ${Object.keys(DIPOLES).join(', ')} (ou pile, lampe, moteur).`
      );
    if (++count > CIRCUIT_LIMIT) throw new CircuitError(`Au plus ${CIRCUIT_LIMIT} dipôles par circuit.`);
    const n: Node = { k: 'dip', d };
    if (src[i] === '[') {
      let depth = 0;
      const s = i;
      for (; i < src.length; i++) {
        if (src[i] === '[') depth++;
        else if (src[i] === ']' && --depth === 0) break;
      }
      if (i >= src.length) throw new CircuitError(`Crochet non fermé après « ${m[0]} » : il manque « ] ».`);
      const [name = '', u = '', voie = ''] = src
        .slice(s + 1, i)
        .split('|')
        .map((x) => x.trim());
      i++;
      if (name) n.name = name;
      if (u) {
        if (d === 'I' || d === 'A' || d === 'V')
          throw new CircuitError(`Pas de tension sur « ${m[0]} » : seulement un nom.`);
        n.u = u;
      }
      if (voie) {
        if (d === 'I') throw new CircuitError('Pas de voie d’oscilloscope sur une flèche de courant.');
        n.voie = voie;
      }
    }
    return n;
  };
  const par = (): Node => {
    const c = [atom()];
    ws();
    while (src.startsWith('//', i)) {
      i += 2;
      c.push(atom());
      ws();
    }
    return c.length > 1 ? { k: 'par', c } : (c[0] as Node);
  };
  const serie = (): Node => {
    const c = [par()];
    ws();
    while (isDash(src[i])) {
      i++;
      c.push(par());
      ws();
    }
    return c.length > 1 ? { k: 'serie', c } : (c[0] as Node);
  };
  const n = serie();
  ws();
  if (i < src.length)
    throw new CircuitError(
      src[i] === ')' ? 'Parenthèse fermante en trop.' : `Attendu « - » ou « // » avant « ${src.slice(i, i + 8)} ».`
    );
  for (const p of walk(n))
    if (p.k === 'par' && p.c.some((b) => b.k === 'dip' && b.d === 'I'))
      throw new CircuitError('Une flèche de courant « I » se place dans une branche, pas seule en dérivation.');
  return n;
}

function* walk(n: Node): Generator<Node> {
  yield n;
  if (n.k !== 'dip') for (const c of n.c) yield* walk(c);
}

/** Écart vertical entre deux branches en dérivation. */
const GAP = 2;

const width = (n: Node): number =>
  n.k === 'dip'
    ? n.d === 'I'
      ? 1
      : 2
    : n.k === 'serie'
      ? n.c.reduce((s, c) => s + width(c), 0)
      : Math.max(...n.c.map(width)) + 1;

/** Profondeur sous la ligne principale (branches en dérivation). */
const depth = (n: Node): number =>
  n.k === 'dip'
    ? 0
    : n.k === 'serie'
      ? Math.max(...n.c.map(depth))
      : n.c.reduce((s, c) => s + depth(c), 0) + GAP * (n.c.length - 1);

function place(n: Node, x: number, y: number, out: CircItem[]): void {
  if (n.k === 'dip') {
    out.push(dip(n, x + width(n) / 2, y, 0));
    return;
  }
  if (n.k === 'serie') {
    for (const c of n.c) {
      place(c, x, y, out);
      x += width(c);
    }
    return;
  }
  const W = width(n);
  let oy = 0;
  let last = 0;
  n.c.forEach((b, i) => {
    const w = width(b);
    const bx = x + (W - w) / 2;
    const by = y + oy;
    if (bx > x)
      out.push({
        t: 'wire',
        pts: [
          [x, by],
          [bx, by]
        ]
      });
    place(b, bx, by, out);
    if (bx + w < x + W)
      out.push({
        t: 'wire',
        pts: [
          [bx + w, by],
          [x + W, by]
        ]
      });
    if (i > 0 && i < n.c.length - 1) out.push({ t: 'node', x, y: by }, { t: 'node', x: x + W, y: by });
    last = by;
    oy += depth(b) + GAP;
  });
  out.push(
    {
      t: 'wire',
      pts: [
        [x, y],
        [x, last]
      ]
    },
    {
      t: 'wire',
      pts: [
        [x + W, y],
        [x + W, last]
      ]
    }
  );
  out.push({ t: 'node', x, y }, { t: 'node', x: x + W, y });
}

function dip(n: Extract<Node, { k: 'dip' }>, x: number, y: number, a: 0 | 90 | 270): CircItem {
  const it: CircItem = { t: 'dipole', d: n.d, x, y, a };
  if (n.name) it.name = n.name;
  if (n.u) it.u = n.u;
  if (n.voie) it.voie = n.voie;
  return it;
}

export interface CircuitOptions {
  /** Inverseur K : position 1 (générateur dans la boucle) ou 2 (décharge, générateur hors circuit). */
  bascule?: { pos: 1 | 2; name?: string };
  masse?: boolean;
}

/**
 * Schéma d'une boucle : le premier dipôle sur le côté gauche, le dernier à droite dès quatre éléments.
 * Avec un inverseur, une branche de décharge relie son contact 2 au fil du bas.
 */
export function layoutCircuit(n: Node, opt: CircuitOptions = {}): Circuit {
  const list = n.k === 'serie' ? n.c : [n];
  const first = list[0];
  const left = list.length >= 2 && first?.k === 'dip' && first.d !== 'I' ? first : null;
  const end = list[list.length - 1];
  const right = list.length >= 4 && end?.k === 'dip' && end.d !== 'I' ? end : null;
  const top = list.slice(left ? 1 : 0, right ? -1 : undefined);
  const tw = top.reduce((s, c) => s + width(c), 0);
  const x0 = opt.bascule ? 2.5 : 0.5;
  const w = tw + x0 + 0.5;
  const h = Math.max(3, Math.max(0, ...top.map(depth)) + 1.5);
  const items: CircItem[] = [];
  const m = h / 2;
  // côté gauche (courant vers le haut), haut, côté droit (vers le bas), retour par le bas
  const tl: CircPt = opt.bascule ? [1.6, 0] : [0.5, 0];
  items.push({ t: 'wire', pts: left ? [[0, m - 1], [0, 0], tl] : [[0, h], [0, 0], tl] });
  if (opt.bascule) {
    const b: CircItem = { t: 'bascule', c1: [1.6, 0], c2: [1.6, 0.6], pivot: [2.5, 0], pos: opt.bascule.pos };
    if (opt.bascule.name) b.name = opt.bascule.name;
    items.push(
      b,
      {
        t: 'wire',
        pts: [
          [1.6, 0.6],
          [1.6, h]
        ]
      },
      { t: 'node', x: 1.6, y: h }
    );
  }
  items.push({
    t: 'wire',
    pts: [
      [w - 0.5, 0],
      [w, 0],
      [w, right ? m - 1 : h]
    ]
  });
  items.push({
    t: 'wire',
    pts: right
      ? [
          [w, m + 1],
          [w, h],
          [0, h]
        ]
      : [
          [w, h],
          [0, h]
        ]
  });
  if (left)
    items.push({
      t: 'wire',
      pts: [
        [0, h],
        [0, m + 1]
      ]
    });
  if (left) items.push(dip(left, 0, m, 270));
  let x = x0;
  for (const c of top) {
    place(c, x, 0, items);
    x += width(c);
  }
  if (right) items.push(dip(right, w, m, 90));
  if (opt.masse) items.push({ t: 'masse', x: w - 0.6, y: h });
  return { items, w, h };
}

/** Analyse du corps d'un bloc @circuit ; renvoie null (et des diagnostics) si le circuit est faux. */
export function parseCircuit(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): Circuit | null {
  let expr: Node | null = null;
  const opt: CircuitOptions = {};
  const before = diag.length;
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    const o = /^(bascule|inverseur|masse)\s*:\s*(.*)$/i.exec(t);
    if (o) {
      const [v = '', name = ''] = (o[2] ?? '').split('|').map((x) => x.trim());
      if (o[1]?.toLowerCase() === 'masse') opt.masse = !/^(non|0)$/i.test(v);
      else if (v === '1' || v === '2')
        opt.bascule = name ? { pos: Number(v) as 1 | 2, name } : { pos: Number(v) as 1 | 2 };
      else
        diag.push({
          line: ln,
          severity: 'error',
          message: 'Position de l’inverseur : « bascule: 1 » ou « bascule: 2 ».'
        });
      continue;
    }
    const m = /^(boucle|circuit)\s*:\s*(.*)$/i.exec(t);
    if (!m) {
      diag.push({
        line: ln,
        severity: 'error',
        message: `Ligne de circuit inconnue : « ${t} » (attendu « boucle: », « bascule: » ou « masse: »).`
      });
      continue;
    }
    if (expr) {
      diag.push({ line: ln, severity: 'error', message: 'Une seule ligne « boucle: » par circuit.' });
      continue;
    }
    try {
      expr = parseExpr(m[2] ?? '');
    } catch (e) {
      if (!(e instanceof CircuitError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
      return null;
    }
  }
  if (diag.length > before) return null;
  if (!expr) {
    diag.push({ line, severity: 'error', message: 'Circuit vide : écrire « boucle: G - R - X ».' });
    return null;
  }
  if (opt.bascule && !(expr.k === 'serie' && expr.c[0]?.k === 'dip')) {
    diag.push({ line, severity: 'error', message: 'Inverseur : la boucle doit commencer par le générateur.' });
    return null;
  }
  return layoutCircuit(expr, opt);
}
