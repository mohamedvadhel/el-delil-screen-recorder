/**
 * Horloge de l'écriture : avance dans une suite d'unités (lettres, glyphes, traits) et de pauses,
 * en fonction du temps réel écoulé. Sans DOM : testable et indépendante du nombre d'images par seconde.
 */

export type GateMode = 'court' | 'long' | 'stop';

export type Item = { kind: 'unit'; w: number } | { kind: 'gate'; mode: GateMode; label: string };

export interface Clock {
  /** Unités de texte par seconde. */
  cps: number;
  shortMs: number;
  longMs: number;
}

export type TimelineState = 'writing' | 'holding' | 'waiting' | 'done';

export class Timeline {
  /** Index du prochain élément à traiter. */
  i = 0;
  private acc = 0;
  private hold = 0;
  /** Pause « arrêt » en cours (attend resume()). */
  waiting: Extract<Item, { kind: 'gate' }> | null = null;

  constructor(
    readonly items: readonly Item[],
    private readonly clock: Clock
  ) {}

  get state(): TimelineState {
    if (this.waiting) return 'waiting';
    if (this.i >= this.items.length) return 'done';
    return this.hold > 0 ? 'holding' : 'writing';
  }

  /** Part des éléments traités (0 à 1). */
  get progress(): number {
    return this.items.length ? this.i / this.items.length : 1;
  }

  /**
   * Avance de `dtMs` millisecondes. Appelle `reveal(index)` pour chaque unité qui apparaît.
   * Renvoie le nombre d'unités révélées.
   */
  advance(dtMs: number, reveal: (index: number) => void): number {
    if (this.waiting || dtMs <= 0) return 0;
    let dt = Math.min(dtMs, 250); // une longue interruption (onglet masqué) ne fait pas tout apparaître d'un coup
    if (this.hold > 0) {
      const used = Math.min(this.hold, dt);
      this.hold -= used;
      dt -= used;
      if (this.hold > 0 || dt <= 0) return 0;
    }
    this.acc += (dt / 1000) * this.clock.cps;
    let n = 0;
    while (this.i < this.items.length) {
      const it = this.items[this.i];
      if (!it) break;
      if (it.kind === 'gate') {
        this.i++;
        this.acc = 0;
        if (it.mode === 'stop') this.waiting = it;
        else this.hold = it.mode === 'long' ? this.clock.longMs : this.clock.shortMs;
        break;
      }
      if (this.acc < it.w) break;
      this.acc -= it.w;
      reveal(this.i);
      this.i++;
      n++;
    }
    return n;
  }

  /** Reprend après un arrêt. */
  resume(): void {
    this.waiting = null;
  }

  /** Révèle tout jusqu'au prochain arrêt (les respirations sont sautées). */
  skipToStop(reveal: (index: number) => void): void {
    this.waiting = null;
    this.hold = 0;
    this.acc = 0;
    while (this.i < this.items.length) {
      const it = this.items[this.i];
      if (!it) break;
      this.i++;
      if (it.kind === 'gate') {
        if (it.mode === 'stop') {
          this.waiting = it;
          return;
        }
        continue;
      }
      reveal(this.i - 1);
    }
  }

  /** Révèle tout ce qui reste, sans s'arrêter. */
  finish(reveal: (index: number) => void): void {
    this.waiting = null;
    this.hold = 0;
    for (; this.i < this.items.length; this.i++) if (this.items[this.i]?.kind === 'unit') reveal(this.i);
  }
}
