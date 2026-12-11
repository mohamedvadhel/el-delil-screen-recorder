/**
 * Tracés d'un cours, rangés par ancre, avec un index spatial (rbush) par ancre et l'historique
 * annuler / rétablir. TypeScript pur, sans DOM.
 */
import RBush from 'rbush';
import { hitStroke, strokeBox, sweepBox, type Box, type Vec } from './geometry';
import { LIMITS, type Stroke } from './model';

interface Item extends Box {
  s: Stroke;
  /** Ordre de dessin : un tracé rétabli reprend sa place au-dessus ou au-dessous des autres. */
  seq: number;
}

interface Doc {
  tree: RBush<Item>;
  items: Map<Stroke, Item>;
}

/** Un tracé et son ancre. */
export interface Change {
  anchor: string;
  s: Stroke;
  box: Box;
}

type Entry = { op: 'add' | 'remove'; list: Change[] };

/** Nombre d'actions annulables conservées. */
export const HISTORY_LIMIT = 300;

export class InkStore {
  private docs = new Map<string, Doc>();
  private seqs = new WeakMap<Stroke, number>();
  private seq = 0;
  private undos: Entry[] = [];
  private redos: Entry[] = [];
  /** Tracés effacés par le geste de gomme en cours (une seule action à annuler). */
  private erasing: Change[] = [];
  /** Augmente à chaque modification : sert à savoir quand enregistrer. */
  version = 0;

  constructor(initial?: Map<string, Stroke[]>) {
    if (initial) for (const [a, list] of initial) for (const s of list) this.insert(a, s);
  }

  /* ---------- lecture ---------- */

  get canUndo(): boolean {
    return this.undos.length > 0;
  }
  get canRedo(): boolean {
    return this.redos.length > 0;
  }

  /** Ancres qui portent au moins un tracé. */
  anchors(): string[] {
    return [...this.docs.keys()].filter((a) => (this.docs.get(a)?.items.size ?? 0) > 0);
  }

  count(anchor?: string): number {
    if (anchor !== undefined) return this.docs.get(anchor)?.items.size ?? 0;
    let n = 0;
    for (const d of this.docs.values()) n += d.items.size;
    return n;
  }

  /** Tracés d'une ancre, dans l'ordre de dessin. */
  strokes(anchor: string): Stroke[] {
    const d = this.docs.get(anchor);
    return d ? this.ordered([...d.items.values()]) : [];
  }

  /** Tracés d'une ancre qui touchent une zone, dans l'ordre de dessin. */
  search(anchor: string, box: Box): Stroke[] {
    const d = this.docs.get(anchor);
    return d ? this.ordered(d.tree.search(box)) : [];
  }

  /** Boîte englobante de tous les tracés d'une ancre (null s'il n'y en a pas). */
  extent(anchor: string): Box | null {
    const d = this.docs.get(anchor);
    if (!d || !d.items.size) return null;
    const { minX, minY, maxX, maxY } = d.tree.toJSON() as Box;
    return { minX, minY, maxX, maxY };
  }

  boxOf(s: Stroke, anchor: string): Box | null {
    const it = this.docs.get(anchor)?.items.get(s);
    return it ? { minX: it.minX, minY: it.minY, maxX: it.maxX, maxY: it.maxY } : null;
  }

  /** Copie des tracés, pour l'enregistrement. */
  snapshot(): Map<string, Stroke[]> {
    const m = new Map<string, Stroke[]>();
    for (const a of this.anchors()) m.set(a, this.strokes(a));
    return m;
  }

  private ordered(items: Item[]): Stroke[] {
    return items.sort((x, y) => x.seq - y.seq).map((i) => i.s);
  }

  /* ---------- modifications bas niveau (sans historique) ---------- */

  private doc(anchor: string): Doc {
    let d = this.docs.get(anchor);
    if (!d) {
      d = { tree: new RBush<Item>(), items: new Map() };
      this.docs.set(anchor, d);
    }
    return d;
  }

  private insert(anchor: string, s: Stroke): Change | null {
    const d = this.doc(anchor);
    if (d.items.has(s) || d.items.size >= LIMITS.strokes) return null;
    let seq = this.seqs.get(s);
    if (seq === undefined) {
      seq = ++this.seq;
      this.seqs.set(s, seq);
    }
    const box = strokeBox(s);
    const it: Item = { ...box, s, seq };
    d.items.set(s, it);
    d.tree.insert(it);
    this.version++;
    return { anchor, s, box };
  }

  private remove(anchor: string, s: Stroke): Change | null {
    const d = this.docs.get(anchor);
    const it = d?.items.get(s);
    if (!d || !it) return null;
    d.items.delete(s);
    d.tree.remove(it);
    this.version++;
    return { anchor, s, box: { minX: it.minX, minY: it.minY, maxX: it.maxX, maxY: it.maxY } };
  }

  private record(e: Entry): void {
    if (!e.list.length) return;
    this.undos.push(e);
    if (this.undos.length > HISTORY_LIMIT) this.undos.shift();
    this.redos = [];
  }

  /* ---------- actions (annulables) ---------- */

  /** Ajoute un tracé ; renvoie la zone à redessiner, ou null si l'ancre est pleine. */
  add(anchor: string, s: Stroke): Change | null {
    const c = this.insert(anchor, s);
    if (c) this.record({ op: 'add', list: [c] });
    return c;
  }

  /**
   * Gomme : efface les tracés touchés par un passage de a à b (rayon r).
   * Les tracés effacés pendant un même geste forment une seule action : voir endErase().
   */
  erase(anchor: string, a: Vec, b: Vec, r: number): Change[] {
    const d = this.docs.get(anchor);
    if (!d) return [];
    const out: Change[] = [];
    for (const it of d.tree.search(sweepBox(a, b, r))) {
      if (!hitStroke(it.s, a, b, r)) continue;
      const c = this.remove(anchor, it.s);
      if (c) out.push(c);
    }
    this.erasing.push(...out);
    return out;
  }

  endErase(): void {
    this.record({ op: 'remove', list: this.erasing });
    this.erasing = [];
  }

  /** Efface tous les tracés des ancres retenues (toutes par défaut). */
  clear(keep: (anchor: string) => boolean = () => true): Change[] {
    const out: Change[] = [];
    for (const a of this.anchors()) {
      if (!keep(a)) continue;
      for (const s of this.strokes(a)) {
        const c = this.remove(a, s);
        if (c) out.push(c);
      }
    }
    this.record({ op: 'remove', list: out });
    return out;
  }

  /** Annule la dernière action ; renvoie les tracés touchés (pour redessiner). */
  undo(): Change[] {
    const e = this.undos.pop();
    if (!e) return [];
    this.apply(e.op === 'add' ? 'remove' : 'add', e.list);
    this.redos.push(e);
    return e.list;
  }

  redo(): Change[] {
    const e = this.redos.pop();
    if (!e) return [];
    this.apply(e.op, e.list);
    this.undos.push(e);
    return e.list;
  }

  private apply(op: Entry['op'], list: Change[]): void {
    for (const c of list) {
      if (op === 'add') this.insert(c.anchor, c.s);
      else this.remove(c.anchor, c.s);
    }
  }
}
