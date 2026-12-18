import type { Lesson } from '../core';
import { renderBlocks, renderEnonce, renderStep } from '../render/dom';
import type { Rhythm } from './pauses';
import { Timeline, type Clock } from './timeline';
import { prepare, type Unit } from './units';

export type Phase = 'idle' | 'writing' | 'holding' | 'waiting' | 'paused' | 'done' | 'end';

export interface WriterState {
  /** Étape en cours (-1 avant le début). */
  step: number;
  total: number;
  phase: Phase;
  /** Description de l'arrêt en cours (« avant « = » »…). */
  waitLabel: string;
  /** Avancement global du cours, de 0 à 1. */
  progress: number;
}

export interface WriterOptions {
  /** Conteneur qui défile. */
  stage: HTMLElement;
  /** Colonne qui reçoit l'énoncé et les cartes. */
  col: HTMLElement;
  rhythm: () => Rhythm;
  onChange: (s: WriterState) => void;
  follow?: () => boolean;
  /** Appelé pour chaque carte créée (ajout du bouton et du brouillon des annotations). */
  decorate?: (card: HTMLElement, index: number) => void;
}

interface Run {
  k: number;
  card: HTMLElement;
  tl: Timeline;
  units: (Unit | null)[];
  last: Element | null;
  paused: boolean;
}

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Pilote l'écriture d'un cours dans le DOM. Une seule boucle requestAnimationFrame, active seulement pendant l'écriture. */
export class Writer {
  private lesson: Lesson | null = null;
  private run: Run | null = null;
  private raf = 0;
  private lastTs = 0;
  private lastEmit = 0;
  private readonly pen: HTMLElement;
  private readonly badge: HTMLButtonElement;
  private readonly clock: Clock;
  private camTarget: number | null = null;
  private camRaf = 0;
  private userScrollAt = 0;
  private readonly onUserScroll = (): void => {
    this.userScrollAt = performance.now();
    this.camTarget = null;
  };

  constructor(private readonly o: WriterOptions) {
    this.pen = document.createElement('div');
    this.pen.className = 'pen';
    this.pen.setAttribute('aria-hidden', 'true');
    this.badge = document.createElement('button');
    this.badge.type = 'button';
    this.badge.className = 'pause-badge';
    this.badge.addEventListener('click', () => this.primary());
    const r = o.rhythm;
    this.clock = {
      get cps() {
        return r().cps;
      },
      get shortMs() {
        return r().shortMs;
      },
      get longMs() {
        return r().longMs;
      }
    };
    o.stage.addEventListener('wheel', this.onUserScroll, { passive: true });
    o.stage.addEventListener('touchmove', this.onUserScroll, { passive: true });
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.camRaf);
    this.o.stage.removeEventListener('wheel', this.onUserScroll);
    this.o.stage.removeEventListener('touchmove', this.onUserScroll);
  }

  get state(): WriterState {
    const n = this.lesson?.steps.length ?? 0;
    const r = this.run;
    let phase: Phase = 'idle';
    let waitLabel = '';
    if (r) {
      const s = r.tl.state;
      if (r.paused && s !== 'done') phase = 'paused';
      else if (s === 'waiting') {
        phase = 'waiting';
        waitLabel = r.tl.waiting?.label ?? '';
      } else if (s === 'done') phase = r.k >= n - 1 ? 'end' : 'done';
      else phase = s;
    }
    const progress = n && r ? (r.k + (r.tl.state === 'done' ? 1 : r.tl.progress)) / n : 0;
    return { step: r?.k ?? -1, total: n, phase, waitLabel, progress };
  }

  private emit(force = true): void {
    const now = performance.now();
    if (!force && now - this.lastEmit < 120) return;
    this.lastEmit = now;
    this.o.onChange(this.state);
  }

  /* ---------- chargement ---------- */

  load(lesson: Lesson): void {
    this.stop();
    this.lesson = lesson;
    this.run = null;
    const col = this.o.col;
    col.replaceChildren();
    if (lesson.enonce) col.append(renderEnonce(lesson.enonce, lesson.meta.niveau));
    col.append(this.pen, this.badge);
    this.hideCursor();
    this.o.stage.scrollTop = 0;
    this.emit();
  }

  private cardOf(k: number): HTMLElement | null {
    return this.o.col.querySelector<HTMLElement>(`:scope > .card[data-i="${k}"]`);
  }

  /* ---------- navigation ---------- */

  /** Commence l'écriture de l'étape k (les étapes précédentes sont affichées en entier). */
  go(k: number): void {
    const L = this.lesson;
    if (!L || !L.steps.length) return;
    k = Math.max(0, Math.min(L.steps.length - 1, k));
    this.stop();
    for (const c of this.o.col.querySelectorAll<HTMLElement>(':scope > .card'))
      if (Number(c.dataset['i']) >= k) c.remove();
    for (let i = 0; i < k; i++) {
      const c = this.cardOf(i);
      if (!c) this.insert(this.staticCard(i));
      else this.settle(c);
    }
    const step = L.steps[k];
    if (!step) return;
    const card = renderStep(step, k);
    card.classList.add('live');
    this.o.decorate?.(card, k);
    this.insert(card);
    const body = card.querySelector<HTMLElement>('.body');
    const prep = body ? prepare(body, this.o.rhythm()) : { items: [], units: [] };
    this.run = { k, card, tl: new Timeline(prep.items, this.clock), units: prep.units, last: null, paused: false };
    this.camTo(card);
    if (!prep.items.length) this.complete();
    else this.loop();
    this.emit();
  }

  private insert(card: HTMLElement): void {
    this.o.col.insertBefore(card, this.pen);
  }

  private staticCard(i: number): HTMLElement {
    const s = this.lesson?.steps[i];
    if (!s) throw new Error(`étape ${i} introuvable`);
    const c = renderStep(s, i);
    c.classList.add('done');
    this.o.decorate?.(c, i);
    return c;
  }

  /** Remplace le corps d'une carte écrite par une version statique (sans les milliers de <span> d'écriture). */
  private settle(card: HTMLElement): void {
    card.classList.remove('live');
    card.classList.add('done');
    const i = Number(card.dataset['i']);
    const s = this.lesson?.steps[i];
    const body = card.querySelector('.body');
    if (s && body && body.querySelector('.u')) body.replaceWith(renderBlocks(s.blocks));
  }

  /** Espace / → : continuer après un arrêt, accélérer jusqu'au prochain arrêt, ou passer à l'étape suivante. */
  primary(): void {
    const L = this.lesson;
    if (!L) return;
    const r = this.run;
    if (!r) return this.go(0);
    if (r.paused) return this.togglePause();
    const s = r.tl.state;
    if (s === 'waiting') {
      r.tl.resume();
      this.hideBadge();
      this.loop();
      return this.emit();
    }
    if (s !== 'done') {
      r.tl.skipToStop((i) => this.reveal(i));
      this.afterReveal(true);
      if (r.tl.state === 'done') this.complete();
      else {
        this.stop();
        this.showWait();
      }
      return this.emit();
    }
    if (r.k < L.steps.length - 1) this.go(r.k + 1);
  }

  back(): void {
    const r = this.run;
    if (!r) return;
    this.stop();
    r.card.remove();
    const k = r.k - 1;
    if (k < 0) {
      this.run = null;
      this.hideCursor();
      return this.emit();
    }
    const prev = this.cardOf(k) ?? this.insertReturn(this.staticCard(k));
    prev.classList.add('live');
    this.run = { k, card: prev, tl: new Timeline([], this.clock), units: [], last: null, paused: false };
    this.hideCursor();
    this.camTo(prev);
    this.emit();
  }

  private insertReturn(c: HTMLElement): HTMLElement {
    this.insert(c);
    return c;
  }

  replay(): void {
    if (this.run) this.go(this.run.k);
  }

  finish(): void {
    const r = this.run;
    if (!r || r.tl.state === 'done') return;
    r.tl.finish((i) => this.reveal(i));
    this.afterReveal(true);
    this.complete();
  }

  togglePause(): void {
    const r = this.run;
    if (!r || r.tl.state === 'done') return;
    r.paused = !r.paused;
    if (r.paused) this.stop();
    else this.loop();
    this.emit();
  }

  showAll(): void {
    const n = this.lesson?.steps.length ?? 0;
    if (!n) return;
    this.go(n - 1);
    this.finish();
  }

  restart(): void {
    this.stop();
    for (const c of this.o.col.querySelectorAll(':scope > .card')) c.remove();
    this.run = null;
    this.hideCursor();
    this.o.stage.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    this.emit();
  }

  /* ---------- boucle d'écriture ---------- */

  private loop(): void {
    cancelAnimationFrame(this.raf);
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly tick = (ts: number): void => {
    const r = this.run;
    if (!r || r.paused) return;
    const dt = ts - this.lastTs;
    this.lastTs = ts;
    const n = r.tl.advance(dt, (i) => this.reveal(i));
    if (n) this.afterReveal(false);
    const s = r.tl.state;
    if (s === 'done') return this.complete();
    if (s === 'waiting') {
      this.showWait();
      return this.emit();
    }
    this.emit(false);
    this.raf = requestAnimationFrame(this.tick);
  };

  private reveal(i: number): void {
    const r = this.run;
    const u = r?.units[i];
    if (!r || !u) return;
    if (u.blk?.classList.contains('pend')) u.blk.classList.remove('pend');
    u.el.classList.remove('h');
    r.last = u.el;
  }

  /** Une seule lecture de géométrie par image : curseur puis caméra. */
  private afterReveal(force: boolean): void {
    const el = this.run?.last;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    this.placePen(rect);
    const group = el.classList.contains('anim-u') && el.parentElement;
    this.follow(group ? group.getBoundingClientRect() : rect, force, !!group);
  }

  private complete(): void {
    const r = this.run;
    if (!r) return;
    this.stop();
    this.hideCursor();
    this.settle(r.card);
    r.card.classList.add('live');
    this.emit();
  }

  /* ---------- curseur et bulle de pause ---------- */

  private placePen(rect: DOMRect): void {
    const c = this.o.col.getBoundingClientRect();
    const h = Math.max(rect.height, 4);
    this.pen.style.transform = `translate(${rect.right - c.left - 2}px, ${rect.top - c.top + h * 0.78 - 27}px)`;
    this.pen.classList.add('on');
  }

  private showWait(): void {
    this.pen.classList.add('wait');
    const r = this.run;
    if (!r?.last || !this.o.rhythm().badge) return;
    const rect = r.last.getBoundingClientRect();
    const c = this.o.col.getBoundingClientRect();
    const label = r.tl.waiting?.label;
    this.badge.textContent = `Pause${label ? ' ' + label : ''} · Espace`;
    const x = Math.min(rect.right - c.left + 34, this.o.col.clientWidth - 240);
    this.badge.style.transform = `translate(${Math.max(0, x)}px, ${rect.top - c.top + rect.height / 2 - 14}px)`;
    this.badge.classList.add('on');
  }

  private hideBadge(): void {
    this.badge.classList.remove('on');
    this.pen.classList.remove('wait');
  }

  private hideCursor(): void {
    this.hideBadge();
    this.pen.classList.remove('on');
  }

  /* ---------- caméra ---------- */

  centerFigure(): void {
    this.camTarget = null;
    this.run?.card.querySelector('.anim')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  private camTo(card: HTMLElement): void {
    if (this.o.follow && !this.o.follow()) return;
    const st = this.o.stage;
    const y = card.getBoundingClientRect().top - st.getBoundingClientRect().top;
    if (y > st.clientHeight * 0.55 || y < 0) this.aim(st.scrollTop + y - st.clientHeight * 0.18);
  }

  private follow(rect: DOMRect, force: boolean, animation: boolean): void {
    if (this.o.follow && !this.o.follow()) return;
    if (!force && performance.now() - this.userScrollAt < 2500) return;
    const st = this.o.stage;
    const y = rect.bottom - st.getBoundingClientRect().top;
    const h = st.clientHeight;
    // Garder le haut des grandes figures visible quand la caméra suit leur bas.
    const target = animation ? rect.height + Math.max(0, Math.min(h * 0.18, h - rect.height - 12)) : h * 0.45;
    if (y > h * 0.62 || y < h * 0.05 || (animation && y < rect.height + h * 0.05)) this.aim(st.scrollTop + y - target);
  }

  private aim(t: number): void {
    const st = this.o.stage;
    this.camTarget = Math.max(0, Math.min(st.scrollHeight - st.clientHeight, t));
    if (reducedMotion()) {
      st.scrollTop = this.camTarget;
      this.camTarget = null;
      return;
    }
    if (this.camRaf) return;
    let placed = st.scrollTop;
    const end = (snap: boolean): void => {
      if (snap && this.camTarget !== null) st.scrollTop = this.camTarget;
      this.camTarget = null;
      this.camRaf = 0;
    };
    const step = (): void => {
      if (this.camTarget === null) return end(false);
      const from = st.scrollTop;
      // Défilement venu d’ailleurs (clavier, focus, barre de défilement) : la caméra lui cède la place.
      if (Math.abs(from - placed) > 1) return end(false);
      const d = this.camTarget - from;
      // Un déplacement de moins de 0,5 px peut être arrondi à zéro par le navigateur.
      if (Math.abs(d * 0.12) < 0.5) return end(true);
      st.scrollTop = from + d * 0.12;
      // WebKit arrondit le défilement au pixel entier : sans progrès, la caméra tournerait sans fin.
      if (st.scrollTop === from) return end(true);
      placed = st.scrollTop;
      this.camRaf = requestAnimationFrame(step);
    };
    this.camRaf = requestAnimationFrame(step);
  }
}
