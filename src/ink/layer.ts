/**
 * Calques d'annotation au-dessus du tableau : saisie au stylet, rendu, gomme, laser.
 *
 * - Calque « sec » : les tracés terminés, redessinés seulement dans la zone modifiée
 *   (ou en entier au défilement et au redimensionnement), Path2D en cache par tracé.
 * - Calque « mouillé » : le trait en cours, la gomme et le laser, en contexte `desynchronized`
 *   pour la latence la plus faible ; dessiné dès l'événement du stylet, sans attendre l'image suivante.
 * - Saisie : `pointerrawupdate` quand il existe, points regroupés (`getCoalescedEvents`) et prédits
 *   (`getPredictedEvents`, affichés mais jamais enregistrés).
 * - Rejet de la paume : dès qu'un stylet a été vu, le doigt fait défiler au lieu de dessiner.
 */
import { boxesIntersect, polylines, thin, type Box, type Vec } from './geometry';
import {
  hitPicture,
  isShape,
  pictureBox,
  strokeWidth,
  type InkColor,
  type Picture,
  type Point,
  type Stroke,
  type Tool,
  type WidthId
} from './model';
import { REF, outline } from './outline';
import { recognize } from './shapes';
import type { Change, InkStore } from './store';

export interface InkLayerOptions {
  /** Conteneur qui défile (le tableau). */
  stage: HTMLElement;
  /** Contenu du tableau, observé pour redessiner quand la mise en page change. */
  content: HTMLElement;
  dry: HTMLCanvasElement;
  wet: HTMLCanvasElement;
  store: () => InkStore;
  /** Où chercher les ancres `[data-anchor]` (le tableau, ou la page blanche ouverte). */
  root: () => ParentNode;
  tool: () => Tool;
  color: () => InkColor;
  width: () => WidthId;
  /** Après chaque modification des tracés (enregistrer, mettre à jour les boutons). */
  onCommit: () => void;
  /** Calque au-dessus du tableau (images de rappel) : ses ancres passent avant celles du tableau. */
  overlay?: () => ParentNode | null;
  /** Images posées, par ancre (dessinées sous les tracés). */
  pictures?: () => ReadonlyMap<string, readonly Picture[]>;
  /** Instruments posés : trait guidé qui commence en (x, y) pixels de l'écran, s'il est près d'un bord. */
  guide?: (x: number, y: number) => Guided | null;
}

/** Trait guidé par un instrument (voir ink/instruments.ts, chargé à la demande). */
export interface Guided {
  move(p: Vec): void;
  path(): Vec[];
  length(): number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Anchor {
  id: string;
  el: Element;
  rect: DOMRect;
}

type Gesture =
  | {
      k: 'stroke';
      id: number;
      anchor: string;
      el: Element;
      s: Stroke;
      predicted: Point[];
      /** Dernière position où le stylet s'est arrêté (forme nette après un temps d'arrêt). */
      hold: Vec;
      /** Forme reconnue, affichée à la place du trait ; enregistrée si le stylet se lève sans bouger. */
      snap: Stroke | null;
    }
  /** Trait le long d'un instrument (règle, équerre, rapporteur) ou à la mine du compas. */
  | { k: 'guided'; id: number; anchor: string; el: Element; s: Stroke; gs: Guided }
  | { k: 'erase'; id: number; anchor: string | null; last: Vec | null }
  | { k: 'laser'; id: number }
  | { k: 'pan'; id: number; x: number; y: number };

/** Rayon de la gomme, en pixels CSS. */
const ERASER_PX = 14;
/** Durée de la traînée du laser. */
const LASER_MS = 700;
/** Distance minimale entre deux points enregistrés, en pixels CSS. */
const MIN_STEP_PX = 0.6;
const HL_ALPHA = 0.38;
/** Temps d'arrêt en fin de trait qui le change en forme nette. */
const HOLD_MS = 550;
/** Mouvement (pixels CSS) qui compte comme une reprise du trait. */
const HOLD_PX = 5;

const hasRaw = typeof window !== 'undefined' && 'onpointerrawupdate' in window;

export class InkLayer {
  private readonly dry: CanvasRenderingContext2D;
  private readonly wet: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private colors: Record<InkColor, string> = { c1: '#f4d35e', c2: '#8fd6e8', c3: '#ff8a7a' };
  private readonly paths = new WeakMap<Stroke, Path2D>();
  /** Images décodées, par data URL. */
  private readonly images = new Map<string, HTMLImageElement>();
  private dirty: Rect | 'all' | null = 'all';
  private raf = 0;
  private refreshUntil = 0;
  private g: Gesture | null = null;
  private penSeen = false;
  private holdTimer: ReturnType<typeof setTimeout> | undefined;
  private hover: { x: number; y: number } | null = null;
  private laser: { x: number; y: number; t: number }[] = [];
  private laserRaf = 0;
  private readonly ro: ResizeObserver;
  private sizeRaf = 0;
  private readonly mo: MutationObserver;
  private readonly off: (() => void)[] = [];

  constructor(private readonly o: InkLayerOptions) {
    const dry = o.dry.getContext('2d');
    const wet = o.wet.getContext('2d', { desynchronized: true }) ?? o.wet.getContext('2d');
    if (!dry || !wet) throw new Error('Canvas 2D indisponible : les annotations sont désactivées.');
    this.dry = dry;
    this.wet = wet;
    // redimensionné à l'image suivante, hors du rappel : changer la taille des calques pendant
    // la notification provoque une boucle « ResizeObserver loop » (WebKit)
    this.ro = new ResizeObserver(() => {
      cancelAnimationFrame(this.sizeRaf);
      this.sizeRaf = requestAnimationFrame(() => this.resize());
    });
    this.ro.observe(o.stage);
    this.ro.observe(o.content);
    this.mo = new MutationObserver(() => this.refresh());
    this.mo.observe(o.content, { childList: true });
    this.listen(o.stage, 'scroll', () => this.refresh(), { passive: true });
    const c = o.wet;
    this.listen(c, 'pointerdown', (e) => this.down(e as PointerEvent));
    this.listen(c, hasRaw ? 'pointerrawupdate' : 'pointermove', (e) => this.move(e as PointerEvent));
    this.listen(c, 'pointerup', (e) => this.up(e as PointerEvent, false));
    this.listen(c, 'pointercancel', (e) => this.up(e as PointerEvent, true));
    this.listen(c, 'pointerleave', () => this.leave());
    this.listen(c, 'wheel', (e) => this.wheel(e as WheelEvent), { passive: false });
    // empêche le menu contextuel et la loupe de sélection d'iPadOS pendant le dessin
    this.listen(c, 'contextmenu', (e) => e.preventDefault());
    this.listen(c, 'touchstart', (e) => e.preventDefault(), { passive: false });
    this.resize();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.laserRaf);
    cancelAnimationFrame(this.sizeRaf);
    clearTimeout(this.holdTimer);
    this.ro.disconnect();
    this.mo.disconnect();
    for (const f of this.off) f();
  }

  private listen(t: EventTarget, type: string, f: (e: Event) => void, opts?: AddEventListenerOptions): void {
    t.addEventListener(type, f, opts);
    this.off.push(() => t.removeEventListener(type, f, opts));
  }

  /* ---------- réglages ---------- */

  setColors(c: Record<InkColor, string>): void {
    this.colors = c;
    this.refresh();
  }

  /** Redessine tout à la prochaine image. */
  refresh(): void {
    this.dirty = 'all';
    this.schedule();
  }

  /** Redessine à chaque image pendant `ms` (animation du zoom, par exemple). */
  refreshFor(ms: number): void {
    this.refreshUntil = performance.now() + ms;
    this.refresh();
  }

  /** Redessine la zone des tracés modifiés (ajout, gomme, annuler, rétablir). */
  changed(list: readonly Change[]): void {
    if (!list.length) return;
    if (list.length > 40) return this.refresh();
    const origin = this.o.dry.getBoundingClientRect();
    for (const c of list) {
      const a = this.anchorEl(c.anchor);
      if (!a) continue;
      const r = a.getBoundingClientRect();
      const k = r.width;
      this.invalidate({
        x: r.left - origin.left + c.box.minX * k - 2,
        y: r.top - origin.top + c.box.minY * k - 2,
        w: (c.box.maxX - c.box.minX) * k + 4,
        h: (c.box.maxY - c.box.minY) * k + 4
      });
    }
  }

  /**
   * Ancres affichées. Quand une image de rappel est affichée, seul son calque compte (dessin,
   * saisie) : le tableau est dessous, voilé. `all` : toutes, pour retrouver une ancre par son nom.
   */
  private anchorEls(all = false): Element[] {
    const o = this.o.overlay?.();
    const top = o ? [...o.querySelectorAll('[data-anchor]')] : [];
    if (top.length && !all) return top;
    return [...this.o.root().querySelectorAll('[data-anchor]'), ...top];
  }

  /** Position d'une ancre à l'écran (null si elle n'est pas affichée). */
  anchorRect(id: string): DOMRect | null {
    const r = this.anchorEl(id)?.getBoundingClientRect();
    return r?.width ? r : null;
  }

  /** Image sous un point de l'écran (la plus haute), avec son ancre. */
  pictureAt(x: number, y: number): { anchor: string; pic: Picture } | null {
    const all = this.o.pictures?.();
    if (!all?.size) return null;
    let found: { anchor: string; pic: Picture } | null = null;
    for (const el of this.anchorEls()) {
      const id = (el as HTMLElement).dataset['anchor'] ?? '';
      const list = all.get(id);
      if (!list?.length) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const [nx, ny] = [(x - r.left) / r.width, (y - r.top) / r.width];
      for (const p of list) if (hitPicture(p, nx, ny)) found = { anchor: id, pic: p };
    }
    return found;
  }

  /** Ancre au centre de la zone visible et position de ce centre (pour poser une image). */
  centerAnchor(): { anchor: string; x: number; y: number; width: number; height: number } | null {
    const s = this.o.stage.getBoundingClientRect();
    const cx = s.left + s.width / 2;
    const cy = s.top + s.height / 2;
    const a = this.pick(cx, cy);
    if (!a) return null;
    const [x, y] = this.norm(a, cx, cy);
    return { anchor: a.id, x, y, width: s.width / a.rect.width, height: s.height / a.rect.width };
  }

  private image(src: string): HTMLImageElement | null {
    let img = this.images.get(src);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.onload = () => this.refresh();
      img.src = src;
      this.images.set(src, img);
    }
    return img.complete && img.naturalWidth ? img : null;
  }

  private drawPicture(ctx: CanvasRenderingContext2D, p: Picture): void {
    const img = this.image(p.src);
    if (!img) return;
    const [l, t, r, b] = p.crop;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const W = p.w * REF;
    const H = p.w * p.ratio * REF;
    const dw = W * (1 - l - r);
    const dh = H * (1 - t - b);
    ctx.save();
    ctx.translate(p.x * REF, p.y * REF);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, l * nw, t * nh, (1 - l - r) * nw, (1 - t - b) * nh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  private anchorEl(id: string): Element | null {
    for (const el of this.anchorEls(true)) if ((el as HTMLElement).dataset['anchor'] === id) return el;
    return null;
  }

  private invalidate(r: Rect): void {
    if (this.dirty === 'all') return;
    if (!this.dirty) this.dirty = r;
    else {
      const d = this.dirty;
      const x = Math.min(d.x, r.x);
      const y = Math.min(d.y, r.y);
      this.dirty = { x, y, w: Math.max(d.x + d.w, r.x + r.w) - x, h: Math.max(d.y + d.h, r.y + r.h) - y };
    }
    this.schedule();
  }

  private schedule(): void {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  /* ---------- taille des calques ---------- */

  private resize(): void {
    const st = this.o.stage;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = st.clientWidth;
    const h = st.clientHeight;
    if (w !== this.w || h !== this.h || dpr !== this.dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      for (const c of [this.o.dry, this.o.wet]) {
        c.width = Math.max(1, Math.round(w * dpr));
        c.height = Math.max(1, Math.round(h * dpr));
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
      }
    }
    this.refresh();
  }

  /* ---------- rendu du calque sec ---------- */

  private readonly frame = (): void => {
    this.raf = 0;
    const d = this.dirty;
    this.dirty = null;
    if (performance.now() < this.refreshUntil) this.refresh();
    if (!d) return;
    const ctx = this.dry;
    const full: Rect = { x: 0, y: 0, w: this.w, h: this.h };
    const area = d === 'all' ? full : d;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (d !== 'all') {
      ctx.beginPath();
      ctx.rect(area.x, area.y, area.w, area.h);
      ctx.clip();
    }
    ctx.clearRect(area.x, area.y, area.w, area.h);
    const store = this.o.store();
    const ids = new Set(store.anchors());
    const pics = this.o.pictures?.();
    if (pics?.size) this.drawPictures(ctx, pics, area);
    if (ids.size) {
      const origin = this.o.dry.getBoundingClientRect();
      for (const el of this.anchorEls()) {
        const id = (el as HTMLElement).dataset['anchor'] ?? '';
        if (!ids.has(id)) continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const k = r.width;
        const ox = r.left - origin.left;
        const oy = r.top - origin.top;
        // zone visible, en largeurs d'ancre
        const box: Box = {
          minX: (area.x - ox) / k,
          minY: (area.y - oy) / k,
          maxX: (area.x + area.w - ox) / k,
          maxY: (area.y + area.h - oy) / k
        };
        const ext = store.extent(id);
        if (!ext || !boxesIntersect(ext, box)) continue;
        const s = (k / REF) * this.dpr;
        ctx.setTransform(s, 0, 0, s, ox * this.dpr, oy * this.dpr);
        for (const st of store.search(id, box)) this.draw(ctx, st, this.path(st));
      }
    }
    ctx.restore();
  };

  /** Images d'abord : les tracés passent par-dessus. */
  private drawPictures(ctx: CanvasRenderingContext2D, pics: ReadonlyMap<string, readonly Picture[]>, area: Rect): void {
    const origin = this.o.dry.getBoundingClientRect();
    const used = new Set<string>();
    for (const el of this.anchorEls()) {
      const id = (el as HTMLElement).dataset['anchor'] ?? '';
      const list = pics.get(id);
      if (!list?.length) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const k = r.width;
      const ox = r.left - origin.left;
      const oy = r.top - origin.top;
      const box: Box = {
        minX: (area.x - ox) / k,
        minY: (area.y - oy) / k,
        maxX: (area.x + area.w - ox) / k,
        maxY: (area.y + area.h - oy) / k
      };
      const s = (k / REF) * this.dpr;
      for (const p of list) {
        used.add(p.src);
        if (!boxesIntersect(pictureBox(p), box)) continue;
        ctx.setTransform(s, 0, 0, s, ox * this.dpr, oy * this.dpr);
        this.drawPicture(ctx, p);
      }
    }
    // images retirées : on libère la mémoire
    if (this.images.size > used.size + 8) for (const k of this.images.keys()) if (!used.has(k)) this.images.delete(k);
  }

  private path(s: Stroke): Path2D {
    let p = this.paths.get(s);
    if (!p) {
      p = buildPath(s);
      this.paths.set(s, p);
    }
    return p;
  }

  private draw(ctx: CanvasRenderingContext2D, s: Stroke, p: Path2D): void {
    const col = this.colors[s.c];
    ctx.globalAlpha = s.t === 'hl' ? HL_ALPHA : 1;
    if (isShape(s.t)) {
      ctx.strokeStyle = col;
      ctx.lineWidth = s.w * REF;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(p);
    } else {
      ctx.fillStyle = col;
      ctx.fill(p);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- ancres ---------- */

  /** Ancre sous le point (la plus profonde), sinon la plus proche verticalement. */
  private pick(x: number, y: number): Anchor | null {
    let best: Anchor | null = null;
    let bestD = Infinity;
    for (const el of this.anchorEls()) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const id = (el as HTMLElement).dataset['anchor'] ?? '';
      const inX = x >= r.left && x <= r.right;
      const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      const d = dy + (inX ? 0 : Math.min(Math.abs(x - r.left), Math.abs(x - r.right)) * 0.25);
      // à distance égale (0 pour une ancre imbriquée), la dernière trouvée est la plus profonde
      if (d <= bestD) {
        bestD = d;
        best = { id, el, rect: r };
      }
    }
    return best;
  }

  private norm(a: { rect: DOMRect }, x: number, y: number): Vec {
    const r = a.rect;
    return [(x - r.left) / r.width, (y - r.top) / r.width];
  }

  /* ---------- saisie ---------- */

  /** Le stylet distant est déjà capturé sur la tablette. Aucun événement sur les boutons du PC. */
  remote(phase: 'down' | 'move' | 'up' | 'cancel', x: number, y: number, pressure: number): void {
    const pointerId = -2;
    if (this.g && this.g.id !== pointerId) return;
    const e = new PointerEvent('pointer' + phase, { pointerId, pointerType: 'pen', clientX: x, clientY: y, pressure });
    if (phase === 'down') {
      if (!this.g) this.down(e, true);
    } else if (this.g) {
      if (phase === 'move') this.move(e);
      else this.up(e, phase === 'cancel');
    }
  }

  private down(e: PointerEvent, remote = false): void {
    if (!remote && e.pointerType === 'pen') this.penSeen = true;
    if (this.g) {
      // un deuxième doigt pendant un trait au doigt : c'est un geste de défilement
      if (e.pointerType === 'touch' && this.g.k === 'stroke' && !this.penSeen) {
        this.clearWet();
        this.g = { k: 'pan', id: e.pointerId, x: e.clientX, y: e.clientY };
        this.o.wet.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (!remote) this.o.wet.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && this.penSeen) {
      this.g = { k: 'pan', id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    const tool = this.o.tool();
    if (tool === 'none') return;
    if (tool === 'laser') {
      this.g = { k: 'laser', id: e.pointerId };
      this.addLaser(e);
      return;
    }
    const a = this.pick(e.clientX, e.clientY);
    if (tool === 'eraser') {
      this.g = { k: 'erase', id: e.pointerId, anchor: null, last: null };
      this.eraseTo(e.clientX, e.clientY);
      return;
    }
    if (!a) return;
    if (tool === 'pen') {
      const gs = this.o.guide?.(e.clientX, e.clientY);
      if (gs && this.guideStart(gs, e.clientX, e.clientY, e.pointerId)) return;
    }
    const [x, y] = this.norm(a, e.clientX, e.clientY);
    const s: Stroke = {
      t: tool,
      c: this.o.color(),
      w: strokeWidth(tool, this.o.width()),
      pts: [[x, y, pressure(e)]]
    };
    if (e.pointerType !== 'pen') s.sim = true;
    if (isShape(tool)) s.pts.push([x, y, 0.5]);
    this.g = { k: 'stroke', id: e.pointerId, anchor: a.id, el: a.el, s, predicted: [], hold: [x, y], snap: null };
    if (tool === 'pen') this.armHold();
    this.drawWet();
  }

  private move(e: PointerEvent): void {
    const g = this.g;
    if (!g || g.id !== e.pointerId) {
      if (!g && e.pointerType !== 'touch') this.hoverAt(e);
      return;
    }
    const evs = e.getCoalescedEvents?.() ?? [];
    const list = evs.length ? evs : [e];
    switch (g.k) {
      case 'pan': {
        this.o.stage.scrollBy({ left: g.x - e.clientX, top: g.y - e.clientY, behavior: 'instant' });
        g.x = e.clientX;
        g.y = e.clientY;
        return;
      }
      case 'laser':
        for (const p of list) this.addLaser(p);
        return;
      case 'guided':
        this.guideMove(e.clientX, e.clientY, e.pointerId);
        return;
      case 'erase':
        for (const p of list) this.eraseTo(p.clientX, p.clientY);
        this.hover = { x: e.clientX, y: e.clientY };
        this.drawWet();
        return;
      case 'stroke': {
        const a = { rect: g.el.getBoundingClientRect() };
        const s = g.s;
        if (isShape(s.t)) {
          const [x, y] = this.norm(a, e.clientX, e.clientY);
          s.pts[1] = [x, y, 0.5];
        } else {
          const min = MIN_STEP_PX / a.rect.width;
          for (const p of list) {
            const [x, y] = this.norm(a, p.clientX, p.clientY);
            const last = s.pts[s.pts.length - 1];
            if (last && Math.hypot(x - last[0], y - last[1]) < min) continue;
            if (s.pts.length < 5000) s.pts.push([x, y, pressure(p)]);
          }
          const pred = e.getPredictedEvents?.() ?? [];
          g.predicted = pred.slice(0, 2).map((p) => [...this.norm(a, p.clientX, p.clientY), pressure(p)] as Point);
          // le stylet repart : la forme proposée est abandonnée, le temps d'arrêt recommence
          const last = s.pts[s.pts.length - 1];
          if (s.t === 'pen' && last && Math.hypot(last[0] - g.hold[0], last[1] - g.hold[1]) * a.rect.width > HOLD_PX) {
            g.hold = [last[0], last[1]];
            g.snap = null;
            this.armHold();
          }
        }
        this.drawWet();
        return;
      }
    }
  }

  /**
   * Commence un trait guidé (bord d'un instrument, ou mine du compas quand `id` vaut -1).
   * Renvoie false si aucun tracé n'est possible à cet endroit.
   */
  guideStart(gs: Guided, cx: number, cy: number, id = -1): boolean {
    if (this.g) return false;
    const [p0] = gs.path();
    const a = p0 && this.pick(p0[0], p0[1]);
    if (!a) return false;
    const s: Stroke = { t: 'poly', c: this.o.color(), w: strokeWidth('pen', this.o.width()) * 0.7, pts: [] };
    this.g = { k: 'guided', id, anchor: a.id, el: a.el, s, gs };
    this.guideMove(cx, cy, id);
    return true;
  }

  guideMove(cx: number, cy: number, id = -1): void {
    const g = this.g;
    if (g?.k !== 'guided' || g.id !== id) return;
    g.gs.move([cx, cy]);
    const a = { rect: g.el.getBoundingClientRect() };
    g.s.pts = g.gs.path().map(([x, y]) => [...this.norm(a, x, y), 0.5] as Point);
    this.drawWet();
  }

  /** Termine le trait guidé : enregistré s'il mesure au moins 6 pixels. */
  guideEnd(cancel = false, id = -1): void {
    const g = this.g;
    if (g?.k !== 'guided' || g.id !== id) return;
    this.g = null;
    this.clearWet();
    if (cancel || g.gs.length() < 6 || g.s.pts.length < 2) return;
    const c = this.o.store().add(g.anchor, g.s);
    if (c) {
      this.changed([c]);
      this.o.onCommit();
    }
  }

  /** Relance l'attente : après HOLD_MS sans bouger, le trait devient une forme nette s'il en ressemble à une. */
  private armHold(): void {
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => {
      const g = this.g;
      if (g?.k !== 'stroke' || g.s.t !== 'pen') return;
      const w = g.el.getBoundingClientRect().width || 1;
      const r = recognize(
        g.s.pts.map(([x, y]) => [x, y] as Vec),
        24 / w
      );
      if (!r) return;
      // trait d'une forme : un peu plus fin, pour garder le poids visuel du stylo (affiné par la vitesse)
      g.snap = { t: r.t, c: g.s.c, w: g.s.w * 0.7, pts: r.pts.map(([x, y]) => [x, y, 0.5] as Point) };
      this.drawWet();
    }, HOLD_MS);
  }

  private up(e: PointerEvent, cancel: boolean): void {
    const g = this.g;
    if (!g || g.id !== e.pointerId) return;
    this.g = null;
    clearTimeout(this.holdTimer);
    if (e.pointerId !== -2 && this.o.wet.hasPointerCapture(e.pointerId)) this.o.wet.releasePointerCapture(e.pointerId);
    if (g.k === 'guided') {
      this.g = g;
      this.guideEnd(cancel, g.id);
      return;
    }
    switch (g.k) {
      case 'stroke': {
        this.clearWet();
        if (cancel) return;
        const s = g.snap ?? g.s;
        const w = g.el.getBoundingClientRect().width || 1;
        if (s.t === 'poly') {
          /* forme reconnue : déjà assez grande */
        } else if (isShape(s.t)) {
          const [a, b] = s.pts;
          if (!a || !b || Math.hypot(b[0] - a[0], b[1] - a[1]) * w < 6) return;
        } else s.pts = thin(s.pts, MIN_STEP_PX / w);
        const c = this.o.store().add(g.anchor, s);
        if (c) {
          this.changed([c]);
          this.o.onCommit();
        }
        return;
      }
      case 'erase':
        this.o.store().endErase();
        this.o.onCommit();
        this.drawWet();
        return;
      default:
        return;
    }
  }

  private leave(): void {
    this.hover = null;
    if (!this.g) this.drawWet();
  }

  private hoverAt(e: PointerEvent): void {
    if (this.o.tool() !== 'eraser') {
      if (this.hover) {
        this.hover = null;
        this.drawWet();
      }
      return;
    }
    this.hover = { x: e.clientX, y: e.clientY };
    this.drawWet();
  }

  private wheel(e: WheelEvent): void {
    // le calque est au-dessus du tableau : on transmet le défilement
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.h : 1;
    this.o.stage.scrollBy({ left: e.deltaX * k, top: e.deltaY * k, behavior: 'instant' });
  }

  /* ---------- gomme ---------- */

  private eraseTo(x: number, y: number): void {
    const g = this.g;
    if (!g || g.k !== 'erase') return;
    const a = this.pick(x, y);
    if (!a) return;
    const p = this.norm(a, x, y);
    const last = g.anchor === a.id && g.last ? g.last : p;
    const removed = this.o.store().erase(a.id, last, p, ERASER_PX / a.rect.width);
    g.anchor = a.id;
    g.last = p;
    if (removed.length) this.changed(removed);
  }

  /* ---------- calque mouillé ---------- */

  private clearWet(): void {
    const ctx = this.wet;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.o.wet.width, this.o.wet.height);
  }

  private drawWet(): void {
    this.clearWet();
    const ctx = this.wet;
    const g = this.g;
    const origin = this.o.wet.getBoundingClientRect();
    if (g?.k === 'stroke' || (g?.k === 'guided' && g.s.pts.length > 1)) {
      const r = g.el.getBoundingClientRect();
      const s = (r.width / REF) * this.dpr;
      ctx.setTransform(s, 0, 0, s, (r.left - origin.left) * this.dpr, (r.top - origin.top) * this.dpr);
      const shown = g.k === 'stroke' ? (g.snap ?? g.s) : g.s;
      const p = isShape(shown.t)
        ? buildPath(shown)
        : polygon(outline(shown, false, g.k === 'stroke' ? g.predicted : []));
      this.draw(ctx, shown, p);
    }
    if (this.hover && (g?.k === 'erase' || (!g && this.o.tool() === 'eraser'))) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.beginPath();
      ctx.arc(this.hover.x - origin.left, this.hover.y - origin.top, ERASER_PX, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(255 255 255 / 14%)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgb(128 128 128 / 90%)';
      ctx.stroke();
    }
    if (this.laser.length) this.drawLaser(origin);
  }

  /* ---------- laser ---------- */

  private addLaser(e: PointerEvent): void {
    this.laser.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (!this.laserRaf) this.laserRaf = requestAnimationFrame(this.laserFrame);
  }

  private readonly laserFrame = (): void => {
    this.laserRaf = 0;
    const now = performance.now();
    while (this.laser.length && now - (this.laser[0]?.t ?? now) > LASER_MS) this.laser.shift();
    this.drawWet();
    if (this.laser.length || this.g?.k === 'laser') this.laserRaf = requestAnimationFrame(this.laserFrame);
  };

  private drawLaser(origin: DOMRect): void {
    const ctx = this.wet;
    const now = performance.now();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, -origin.left * this.dpr, -origin.top * this.dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#ff2d2d';
    ctx.shadowBlur = 12;
    for (let i = 1; i < this.laser.length; i++) {
      const a = this.laser[i - 1];
      const b = this.laser[i];
      if (!a || !b) continue;
      const life = 1 - (now - b.t) / LASER_MS;
      ctx.globalAlpha = Math.max(0, life);
      ctx.strokeStyle = '#ff4040';
      ctx.lineWidth = 2 + 4 * life;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const head = this.laser[this.laser.length - 1];
    if (head && this.g?.k === 'laser') {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff5252';
      ctx.beginPath();
      ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

/** Pression du stylet ; 0,5 pour la souris et le doigt (la vitesse simule alors la pression). */
function pressure(e: PointerEvent): number {
  return e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
}

/** Polygone lissé (courbes de Bézier entre les milieux), comme le rendu SVG de perfect-freehand. */
function polygon(pts: number[][]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const f = pts[0];
  if (!f || n < 2) return p;
  p.moveTo(f[0] ?? 0, f[1] ?? 0);
  for (let i = 0; i < n; i++) {
    const a = pts[i] ?? f;
    const b = pts[(i + 1) % n] ?? f;
    p.quadraticCurveTo(a[0] ?? 0, a[1] ?? 0, ((a[0] ?? 0) + (b[0] ?? 0)) / 2, ((a[1] ?? 0) + (b[1] ?? 0)) / 2);
  }
  p.closePath();
  return p;
}

function buildPath(s: Stroke): Path2D {
  if (!isShape(s.t)) return polygon(outline(s));
  const p = new Path2D();
  for (const line of polylines(s))
    line.forEach(([x, y], i) => (i ? p.lineTo(x * REF, y * REF) : p.moveTo(x * REF, y * REF)));
  return p;
}
