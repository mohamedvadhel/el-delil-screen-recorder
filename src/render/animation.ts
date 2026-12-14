/**
 * Animation pilotée (bloc @animation) : scène et courbe synchronisées sur le même instant t.
 * Rien ne démarre seul : lecture, pause, pas à pas, ralenti, retour au début et curseurs des paramètres,
 * au clavier (touches routées par l'application vers l'animation de l'étape affichée), à la souris sur la
 * barre qui n'apparaît qu'au survol, ou depuis la fenêtre présentateur (rien de visible dans la vidéo).
 */
import { registerGesture } from './gesture';
import { saveBlob } from '../ui/files';
import { encodeSimulation } from '../core/simulation-file';
import type { Block, Diagnostic } from '../core';
import {
  defaults,
  parseAnimation,
  type AnimAction,
  type AnimCmd,
  type AnimState,
  type Animation,
  type Params
} from '../core/anim';
import { bounds, type Pt, type SceneItem } from '../core/scene';
import { h, svg, tex } from './graph';
import { frNumber, niceTicks } from './plot';

type Sci = Extract<Block, { t: 'sci' }>;

const SPEEDS = [1, 0.5, 0.25];
/** Valeur lue : deux décimales au plus, virgule française. */
const fr2 = (v: number): string => frNumber(Math.round(v * 100) / 100 || 0);
const f = (v: number): string => v.toFixed(1);
const SW = 420;
const SH = 300;
const CW = 300;
const CH = 220;

export function renderAnimation(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const a = parseAnimation(b.body, b.line, diag);
  if (!a) return h('div', 'err bk', `Animation : ${diag[0]?.message ?? 'erreur'}`);
  return new Player(a).el;
}

class Player {
  readonly el: HTMLElement;
  private readonly a: Animation;
  private p: Params;
  private t = 0;
  private playing = false;
  private speed = 1;
  private last = 0;
  private raf = 0;
  private sent = 0;
  private readonly scene: SVGSVGElement;
  private readonly labels: HTMLElement;
  private readonly plot: SVGSVGElement;
  private readonly plotLabels: HTMLElement;
  private readonly readout: HTMLElement;
  private readonly ui: HTMLElement;
  private view = { x0: 0, x1: 1, y0: 0, y1: 1, k: 1 };
  private cache = new Map<string, HTMLElement>();
  private traced: SVGPathElement | null = null;
  private dot: SVGCircleElement | null = null;
  private curveMap = { tx: (t: number) => t, ty: (y: number) => y };
  private values: HTMLElement[] = [];
  private reference: Params | null = null;
  private comparison = h('div', 'anim-comparison');
  private components = false;
  private auto = false;
  private energyIndex = 0;
  private componentsBtn?: HTMLButtonElement;
  private autoBtn?: HTMLButtonElement;
  private energyBtn?: HTMLButtonElement;
  private energyValue = h('span', 'anim-r');
  private get curve() {
    const m = this.a.model;
    return m.energies?.[this.energyIndex - 1] ?? m.curve;
  }
  private get graphLabel() {
    return (
      ['Position', 'Énergie cinétique', 'Énergie potentielle', 'Énergie mécanique'][this.energyIndex] ?? 'Position'
    );
  }
  private forces = true;
  private forcesBtn?: HTMLButtonElement;
  private compareBtn?: HTMLButtonElement;
  private dragging = false;
  private timeline = h('input') as HTMLInputElement;
  private playBtn!: HTMLButtonElement;
  private speedBtn!: HTMLButtonElement;
  private sliders = new Map<string, { input: HTMLInputElement; out: HTMLElement }>();

  constructor(a: Animation) {
    this.a = a;
    this.p = { ...a.params };
    this.el = h('div', 'cv anim bk');
    this.el.setAttribute('role', 'group');
    this.el.setAttribute('aria-label', `Animation : ${a.model.title}`);
    const unit = h('div', 'gu anim-u');
    const panes = h('div', 'anim-panes');
    const sp = h('div', 'anim-scene');
    this.scene = svg('svg', { viewBox: `0 0 ${SW} ${SH}`, preserveAspectRatio: 'xMidYMid meet' });
    this.labels = h('div', 'anim-labels');
    if (a.model.fieldGrid) sp.classList.add('anim-field');
    sp.append(this.scene, this.labels);
    panes.append(sp);
    if (a.model.handles) this.installHandles();
    const cp = h('div', 'anim-curve');
    this.plot = svg('svg', { viewBox: `0 0 ${CW} ${CH}`, preserveAspectRatio: 'xMidYMid meet' });
    this.plotLabels = h('div', 'anim-labels');
    cp.append(this.plot, this.plotLabels);
    if (a.courbe) {
      panes.append(cp);
      registerGesture(this.plot, (_, x) => {
        const matrix = this.plot.getScreenCTM()?.inverse();
        if (!matrix) return;
        const move = (clientX: number) => {
          const u = new DOMPoint(clientX, 0).matrixTransform(matrix).x;
          const end = this.a.model.tmax(this.p);
          const left = this.curveMap.tx(0);
          this.cmd({ action: 'seek', value: (end * (u - left)) / (this.curveMap.tx(end) - left) });
        };
        move(x);
        return { move };
      });
    }
    this.readout = h('div', 'anim-read');
    unit.append(panes, this.readout, this.comparison);
    this.ui = this.controls();
    this.el.append(unit, this.ui);
    this.el.addEventListener('anim-cmd', (e) => this.cmd((e as CustomEvent<AnimCmd>).detail));
    this.rebuild();
  }

  /* ---------- commandes ---------- */

  /** Le repère reste fixe pendant le geste. On pose les conditions initiales à t = 0. */
  private installHandles(): void {
    const scene = this.scene;
    registerGesture(scene, (target, x, y) => {
      if (this.t !== 0 || this.playing || this.dragging) return;
      if (!(target instanceof SVGElement)) return;
      const handle = this.a.model.handles?.find((h) => h.id === target.dataset.handle);
      const spec = this.a.model.params.find((s) => s.id === handle?.id);
      const matrix = scene.getScreenCTM()?.inverse();
      if (!handle || !spec || !matrix) return;
      const start = new DOMPoint(x, y).matrixTransform(matrix);
      const initial = { ...this.p };
      const origin = handle.point(initial);
      const k = this.view.k;

      this.dragging = true;
      return {
        move: (clientX, clientY) => {
          if (this.t !== 0 || this.playing) return;
          const here = new DOMPoint(clientX, clientY).matrixTransform(matrix);
          const point: Pt = [origin[0] + (here.x - start.x) / k, origin[1] - (here.y - start.y) / k];
          if (handle.second) {
            const second = this.a.model.params.find((s) => s.id === handle.second?.id);
            if (second) {
              const value = Number(
                (
                  second.min +
                  Math.round((handle.second.value(point) - second.min) / second.step) * second.step
                ).toFixed(8)
              );
              if (value !== this.p[second.id]) this.cmd({ action: 'param', id: second.id, value });
            }
          }
          const v = handle.value(point, initial);
          const value = Number((spec.min + Math.round((v - spec.min) / spec.step) * spec.step).toFixed(8));
          if (value !== this.p[spec.id]) this.cmd({ action: 'param', id: spec.id, value });
        },
        end: () => {
          this.dragging = false;
          this.rebuild();
        }
      };
    });
  }

  cmd(c: AnimCmd): void {
    const tmax = this.a.model.tmax(this.p);
    const dt = tmax / 100;
    switch (c.action) {
      case 'auto':
        if (!this.autoBtn) return;
        this.auto = !this.auto;
        this.autoBtn.setAttribute('aria-pressed', String(this.auto));
        break;
      case 'components':
        if (!this.componentsBtn) return;
        this.components = !this.components;
        this.componentsBtn.setAttribute('aria-pressed', String(this.components));
        this.frame();
        break;
      case 'energy':
        if (!this.energyBtn || !this.a.model.energies) return;
        this.energyIndex = (this.energyIndex + 1) % (1 + this.a.model.energies.length);
        this.energyBtn.textContent = 'Courbe · ' + this.graphLabel + ' ↻';
        this.rebuild();
        break;
      case 'forces': {
        if (!this.forcesBtn) return;
        this.forces = !this.forces;
        if (this.componentsBtn) this.componentsBtn.disabled = !this.forces;
        const label = this.forces ? 'Masquer les forces' : 'Afficher les forces';
        this.forcesBtn.title = label;
        this.forcesBtn.textContent = label;
        this.forcesBtn.setAttribute('aria-label', label);
        this.el.classList.toggle('anim-hide-forces', !this.forces);
        this.frame();
        break;
      }
      case 'compare':
        if (!this.a.courbe || !this.compareBtn) return;
        this.reference = this.reference ? null : { ...this.p };
        this.compareBtn.textContent = this.reference ? 'Effacer la référence' : 'Conserver cet essai';
        this.compareBtn.setAttribute('aria-label', this.compareBtn.textContent);
        this.compareBtn.title = this.compareBtn.textContent;
        this.rebuild();
        break;
      case 'toggle':
        if (this.playing) this.pause();
        else this.play();
        break;
      case 'seek':
        if (c.value === undefined || !Number.isFinite(c.value)) return;
        this.pause();
        this.seek(c.value);
        break;
      case 'step':
        this.pause();
        this.seek(this.t + dt);
        break;
      case 'back':
        this.pause();
        this.seek(this.t - dt);
        break;
      case 'slow':
        this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length] ?? 1;
        this.speedBtn.textContent = `${frNumber(this.speed)}×`;
        break;
      case 'reset':
        this.pause();
        this.seek(0);
        break;
      case 'param': {
        const spec = this.a.model.params.find((s) => s.id === c.id);
        if (!spec || c.value === undefined || !Number.isFinite(c.value)) return;
        this.p[spec.id] = Math.min(spec.max, Math.max(spec.min, c.value));
        const s = this.sliders.get(spec.id);
        if (s) {
          s.input.value = String(this.p[spec.id]);
          s.out.textContent = `${frNumber(this.p[spec.id] ?? 0)} ${spec.unit}`.trim();
        }
        this.rebuild();
        break;
      }
    }
    this.publish(true);
  }

  private play(): void {
    if (this.t >= this.a.model.tmax(this.p) - 1e-9) this.t = 0;
    this.playing = true;
    this.playBtn.textContent = '❚❚';
    this.playBtn.setAttribute('aria-label', 'Pause');
    this.last = performance.now();
    const loop = (now: number): void => {
      if (!this.playing) return;
      if (!this.el.isConnected) {
        this.playing = false;
        return;
      }
      const tmax = this.a.model.tmax(this.p);
      const stop = this.auto ? this.a.model.checkpoint?.(this.p).t : undefined;
      const limit = stop !== undefined && stop > this.t ? Math.min(tmax, stop) : tmax;
      this.t = Math.min(
        limit,
        this.t + Math.max(0, (now - this.last) / 1000) * this.speed * (this.a.model.axis ? tmax / 10 : 1)
      );
      this.last = now;
      this.frame();
      if (this.t >= limit) {
        this.pause();
        this.publish(true);
        return;
      }
      this.publish(false);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  private pause(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.playBtn.textContent = '▶';
    this.playBtn.setAttribute('aria-label', 'Lecture');
  }
  private seek(t: number): void {
    this.t = Math.min(this.a.model.tmax(this.p), Math.max(0, t));
    this.frame();
  }

  /** État pour la fenêtre présentateur (au plus 5 fois par seconde pendant la lecture). */
  private publish(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.sent < 200) return;
    this.sent = now;
    this.el.dispatchEvent(new CustomEvent<AnimState>('anim-state', { bubbles: true, detail: this.state() }));
  }
  state(): AnimState {
    const m = this.a.model;
    return {
      title: m.title,
      ...(m.axis ? { axis: m.axis } : {}),
      ...(m.timeUnit ? { timeUnit: m.timeUnit } : {}),
      ...(this.componentsBtn ? { components: this.components } : {}),
      ...(this.autoBtn ? { auto: this.auto } : {}),
      ...(this.energyBtn ? { energy: this.graphLabel } : {}),
      ...(m.forceReadoutStart !== undefined ? { forces: this.forces } : {}),
      ...(this.a.courbe ? { comparing: !!this.reference } : {}),
      ...(m.checkpoint ? { checkpoint: m.checkpoint(this.p) } : {}),
      playing: this.playing,
      speed: this.speed,
      t: this.t,
      tmax: m.tmax(this.p),
      params: m.params.map((s) => ({ ...s, value: this.p[s.id] ?? s.def }))
    };
  }

  private controls(): HTMLElement {
    const bar = h('div', 'anim-ui');
    const btn = (label: string, text: string, action: AnimAction): HTMLButtonElement => {
      const b = h('button', 'anim-b', text) as HTMLButtonElement;
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.title = label;
      b.addEventListener('click', () => this.cmd({ action }));
      return b;
    };
    this.playBtn = btn('Lecture', '▶', 'toggle');
    this.speedBtn = btn('Ralenti', '1×', 'slow');
    bar.append(
      btn('Retour au début', '⏮', 'reset'),
      btn('Pas en arrière', '◀', 'back'),
      this.playBtn,
      btn('Pas en avant', '▶▏', 'step'),
      this.speedBtn
    );
    const def = defaults(this.a.model);
    for (const s of this.a.model.params) {
      const lab = h('label', 'anim-p');
      const name = tex(s.label);
      const input = h('input') as HTMLInputElement;
      Object.assign(input, { type: 'range', min: String(s.min), max: String(s.max), step: String(s.step) });
      input.value = String(this.p[s.id] ?? def[s.id]);
      const out = h('output', '', `${frNumber(this.p[s.id] ?? 0)} ${s.unit}`.trim());
      input.addEventListener('input', () => this.cmd({ action: 'param', id: s.id, value: Number(input.value) }));
      lab.append(name, input, out);
      this.sliders.set(s.id, { input, out });
      bar.append(lab);
    }
    const time = h('label', 'anim-p', this.a.model.axis?.label ?? 'Temps');
    Object.assign(this.timeline, { type: 'range', min: '0', step: 'any' });
    this.timeline.addEventListener('input', () => this.cmd({ action: 'seek', value: this.timeline.valueAsNumber }));
    time.append(this.timeline);
    bar.append(time);
    const checkpoint = this.a.model.checkpoint;
    if (checkpoint) {
      const jump = h('button', 'anim-b', checkpoint(this.p).label) as HTMLButtonElement;
      jump.type = 'button';
      jump.addEventListener('click', () => this.cmd({ action: 'seek', value: checkpoint(this.p).t }));
      this.autoBtn = btn('Pause automatique au repère', 'Pause auto', 'auto');
      this.autoBtn.setAttribute('aria-pressed', 'false');
      bar.append(jump, this.autoBtn);
    }
    if (this.a.courbe) {
      this.compareBtn = btn('Conserver cet essai', 'Conserver cet essai', 'compare');
      bar.append(this.compareBtn);
    }
    if (this.a.model.forceReadoutStart !== undefined) {
      this.forcesBtn = btn('Masquer les forces', 'Masquer les forces', 'forces');
      bar.append(this.forcesBtn);
    }
    if (this.a.model.components) {
      this.componentsBtn = btn(this.a.model.componentLabel ?? 'Décomposer la force', 'Projections', 'components');
      this.componentsBtn.setAttribute('aria-pressed', 'false');
      bar.append(this.componentsBtn);
    }
    if (this.a.courbe && this.a.model.energies) {
      this.energyBtn = btn(
        'Changer de courbe de position ou d’énergie',
        'Courbe · ' + this.graphLabel + ' ↻',
        'energy'
      );
      bar.append(this.energyBtn);
    }
    const download = h('button', 'anim-b', 'Exporter') as HTMLButtonElement;
    download.type = 'button';
    download.title = 'Enregistrer la simulation avec les réglages actuels';
    download.addEventListener('click', async () => {
      const data = encodeSimulation({ ...this.a, params: this.p });
      try {
        await saveBlob(new Blob([data], { type: 'application/json' }), this.a.model.id + '.simulation.json');
        download.textContent = 'Exporter';
      } catch {
        download.textContent = 'Échec · réessayer';
      }
    });
    bar.append(download);
    return bar;
  }

  /* ---------- dessin ---------- */

  /** Cadre fixe pour toute la durée (la scène ne « saute » pas), courbe complète et repères. */
  private rebuild(): void {
    const m = this.a.model;
    const tmax = m.tmax(this.p);
    this.timeline.max = String(tmax);
    this.t = Math.min(this.t, tmax);
    if (!this.dragging) {
      const all: SceneItem[] = [];
      for (let i = 0; i <= 24; i++) all.push(...m.scene((tmax * i) / 24, this.p));
      const [x0, x1, y0, y1] = bounds(all);
      const pad = m.relativePadding ? Math.max(x1 - x0, y1 - y0) * m.relativePadding : 0.8;
      const k = Math.min(SW / (x1 - x0 + 2 * pad), SH / (y1 - y0 + 2 * pad));
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      this.view = { x0: cx - SW / k / 2, x1: cx + SW / k / 2, y0: cy - SH / k / 2, y1: cy + SH / k / 2, k };
    }
    this.comparison.textContent = '';
    const ref = this.reference;
    if (ref) {
      const changed = m.params
        .filter((s) => ref[s.id] !== this.p[s.id])
        .map((s) => s.id + ' = ' + frNumber(ref[s.id] ?? s.def) + ' ' + s.unit);
      this.comparison.textContent = 'Référence en pointillés · ' + (changed.join(' · ') || 'mêmes réglages');
    }
    if (this.a.courbe) this.drawCurve(tmax);
    this.readout.replaceChildren();
    this.values = [];
    for (const [name, , unit] of m.readout(0, this.p)) {
      const v = h('span', 'anim-v');
      const item = h('span', 'anim-r');
      if (m.forceReadoutStart !== undefined && this.values.length >= m.forceReadoutStart)
        item.classList.add('anim-force');
      item.append(tex(name), document.createTextNode(' = '), v, document.createTextNode(unit ? ` ${unit}` : ''));
      this.readout.append(item);
      this.values.push(v);
    }
    if (this.energyIndex) this.readout.append(this.energyValue);
    this.frame();
  }

  private P(p: Pt): Pt {
    const v = this.view;
    return [(p[0] - v.x0) * v.k, (v.y1 - p[1]) * v.k];
  }

  private label(src: string, x: number, y: number, used: Set<string>, box: HTMLElement, W: number, H: number): void {
    const key = `${box === this.labels ? 's' : 'c'}:${src}:${used.size}`;
    let el = this.cache.get(key);
    if (!el) {
      el = tex(src, 'anim-l');
      this.cache.set(key, el);
    }
    used.add(key);
    el.style.left = `${(x / W) * 100}%`;
    el.style.top = `${(y / H) * 100}%`;
    if (el.parentNode !== box) box.append(el);
  }

  private frame(): void {
    this.timeline.value = String(this.t);
    const m = this.a.model;
    const items = m.scene(this.t, this.p);
    if (this.components && this.forces && m.components) items.push(...m.components(this.t, this.p));
    if (this.energyIndex)
      this.energyValue.textContent = this.graphLabel + ' = ' + fr2(this.curve.y(this.t, this.p)) + ' J';
    const g = svg('g');
    const used = new Set<string>();
    const pts = (a: Pt[], closed = false): string =>
      a.map((p, i) => `${i ? 'L' : 'M'}${f(this.P(p)[0])} ${f(this.P(p)[1])}`).join('') + (closed ? 'Z' : '');
    for (const it of items) {
      const cls = `fc${'color' in it ? it.color : 1}`;
      switch (it.t) {
        case 'path':
          g.append(
            svg(
              'path',
              {
                d:
                  it.style === 'hatch'
                    ? it.pts.map((p, i) => `${i % 2 ? 'L' : 'M'}${f(this.P(p)[0])} ${f(this.P(p)[1])}`).join('')
                    : pts(it.pts, it.closed),
                fill: 'none'
              },
              `${cls} sc-${it.style}${it.style === 'dash' ? ' anim-dash' : ''}${it.tint ? ' anim-tint' : ''}`
            )
          );
          break;
        case 'circle': {
          const [x, y] = this.P(it.c);
          const r = Math.max(it.style === 'fill' ? 2 : 1, it.r * this.view.k);
          g.append(
            svg(
              'circle',
              { cx: f(x), cy: f(y), r: f(r), fill: it.style === 'fill' ? 'currentColor' : 'none' },
              `${cls} sc-${it.style === 'fill' ? 'fill' : it.style}${it.style === 'dash' ? ' anim-dash' : ''}`
            )
          );
          break;
        }
        case 'vec': {
          if (!this.forces && it.force !== false) break;
          const [ax, ay] = this.P(it.a);
          const [bx, by] = this.P(it.b);
          const L = Math.hypot(bx - ax, by - ay);
          if (L < 2) break;
          const [ux, uy] = [(bx - ax) / L, (by - ay) / L];
          const hd = Math.min(10, L / 3);
          g.append(
            svg(
              'path',
              {
                d: `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}M${f(bx - ux * hd + uy * hd * 0.5)} ${f(by - uy * hd - ux * hd * 0.5)}L${f(bx)} ${f(by)}L${f(bx - ux * hd - uy * hd * 0.5)} ${f(by - uy * hd + ux * hd * 0.5)}`,
                fill: 'none'
              },
              `${cls} sc-vec`
            )
          );
          if (it.label) this.label(it.label, bx + ux * 12 - uy * 18, by + uy * 12 + ux * 18, used, this.labels, SW, SH);
          break;
        }
        case 'arc': {
          const [cx, cy] = this.P(it.c);
          const r = it.r * this.view.k;
          const at = (a: number): string => `${f(cx + r * Math.cos(a))} ${f(cy - r * Math.sin(a))}`;
          g.append(
            svg('path', { d: `M${at(it.a0)}A${f(r)} ${f(r)} 0 0 0 ${at(it.a1)}`, fill: 'none' }, `${cls} sc-thin`)
          );
          if (it.label) {
            const mid = (it.a0 + it.a1) / 2;
            this.label(
              it.label,
              cx + (r + 14) * Math.cos(mid),
              cy - (r + 14) * Math.sin(mid),
              used,
              this.labels,
              SW,
              SH
            );
          }
          break;
        }
        case 'dot': {
          const [x, y] = this.P(it.p);
          g.append(svg('circle', { cx: f(x), cy: f(y), r: 3.5, fill: 'currentColor' }, `${cls} sc-fill`));
          if (it.label) this.label(it.label, x + it.dir[0] * 15, y - it.dir[1] * 15, used, this.labels, SW, SH);
          break;
        }
        case 'label': {
          const [x, y] = this.P(it.p);
          this.label(it.text, x, y, used, this.labels, SW, SH);
          break;
        }
        case 'pause':
          break;
      }
    }
    if (!this.playing && this.t === 0)
      for (const handle of m.handles ?? []) {
        const [cx, cy] = this.P(handle.point(this.p));
        const ring = svg('circle', { cx, cy, r: 15, 'data-handle': handle.id }, 'anim-handle');
        const title = svg('title');
        title.textContent = 'Faire glisser pour régler ' + handle.id;
        ring.append(title);
        g.append(ring);
      }
    this.scene.replaceChildren(g);
    for (const [key, el] of this.cache)
      if (key.startsWith('s:') && !used.has(key)) {
        el.remove();
        this.cache.delete(key);
      }
    // courbe : partie déjà parcourue et point courant
    if (this.traced && this.dot) {
      const n = 120;
      const d: string[] = [];
      for (let i = 0; i <= n; i++) {
        const t = (this.t * i) / n;
        d.push(`${i ? 'L' : 'M'}${f(this.curveMap.tx(t))} ${f(this.curveMap.ty(this.curve.y(t, this.p)))}`);
      }
      this.traced.setAttribute('d', d.join(''));
      this.dot.setAttribute('cx', f(this.curveMap.tx(this.t)));
      this.dot.setAttribute('cy', f(this.curveMap.ty(this.curve.y(this.t, this.p))));
    }
    m.readout(this.t, this.p).forEach(([, v], i) => {
      const el = this.values[i];
      if (el) el.textContent = fr2(v);
    });
  }

  private drawCurve(tmax: number): void {
    const c = this.curve;
    const ref = this.reference;
    const range = c.range(this.p);
    const other = ref ? c.range(ref) : range;
    const lo = Math.min(range[0], other[0]),
      hi = Math.max(range[1], other[1]);
    const total = ref ? Math.max(tmax, this.a.model.tmax(ref)) : tmax;
    const L = 38;
    const R = CW - 12;
    const T = 16;
    const B = CH - 26;
    const tx = (t: number): number => L + (t / total) * (R - L);
    const ty = (y: number): number => B - ((y - lo) / (hi - lo)) * (B - T);
    this.curveMap = { tx, ty };
    const g = svg('g');
    const y0 = lo <= 0 && hi >= 0 ? ty(0) : B;
    g.append(svg('path', { d: `M${L} ${f(y0)}H${R}M${L} ${B}V${T}`, fill: 'none' }, 'cv-axis'));
    for (const v of niceTicks(lo, hi, 4)) {
      const tk = svg('text', { x: L - 5, y: f(ty(v) + 4), 'text-anchor': 'end' }, 'cv-tick');
      tk.textContent = frNumber(v);
      g.append(tk);
    }
    for (const v of niceTicks(0, total, 4)) {
      if (!v) continue;
      const tk = svg('text', { x: f(tx(v)), y: B + 16, 'text-anchor': 'middle' }, 'cv-tick');
      tk.textContent = frNumber(v);
      g.append(tk);
    }
    if (ref) {
      const d: string[] = [];
      const end = this.a.model.tmax(ref);
      for (let i = 0; i <= 200; i++) {
        const t = (end * i) / 200;
        d.push((i ? 'L' : 'M') + f(tx(t)) + ' ' + f(ty(c.y(t, ref))));
      }
      g.append(svg('path', { d: d.join(''), fill: 'none' }, 'anim-reference'));
    }
    const full: string[] = [];
    for (let i = 0; i <= 200; i++) {
      const t = (tmax * i) / 200;
      full.push(`${i ? 'L' : 'M'}${f(tx(t))} ${f(ty(c.y(t, this.p)))}`);
    }
    g.append(svg('path', { d: full.join(''), fill: 'none' }, 'anim-ghost'));
    this.plotLabels.replaceChildren();
    const put = (src: string, x: number, y: number): void => {
      const l = tex(src, 'anim-l');
      l.style.left = `${(x / CW) * 100}%`;
      l.style.top = `${(y / CH) * 100}%`;
      this.plotLabels.append(l);
    };
    for (const mk of c.marks(this.p)) {
      if (mk.x !== undefined && mk.x <= tmax) {
        const x = tx(mk.x);
        const y = mk.y !== undefined ? ty(mk.y) : T;
        g.append(svg('path', { d: `M${f(x)} ${B}V${f(y)}`, fill: 'none' }, 'anim-dash anim-mark'));
        if (mk.y !== undefined)
          g.append(svg('path', { d: `M${L} ${f(y)}H${f(x)}`, fill: 'none' }, 'anim-dash anim-mark'));
        put(mk.label, x + 12, T + 20);
      } else if (mk.y !== undefined) {
        const y = ty(mk.y);
        g.append(svg('path', { d: `M${L} ${f(y)}H${R}`, fill: 'none' }, 'anim-dash anim-mark'));
        put(mk.label, R - 10, y - 10);
      }
    }
    put(`${c.label}${c.unit ? `\\,(\\text{${c.unit}})` : ''}`, L + 34, T - 6);
    put(
      `${this.a.model.axis?.symbol ?? 't'}\\,(\\text{${this.a.model.axis?.unit ?? this.a.model.timeUnit ?? 's'}})`,
      R - 24,
      y0 - 12
    );
    this.traced = svg('path', { fill: 'none' }, 'anim-trace');
    this.dot = svg('circle', { r: 4.5, fill: 'currentColor' }, 'anim-dot');
    g.append(this.traced, this.dot);
    this.plot.replaceChildren(g);
  }
}
