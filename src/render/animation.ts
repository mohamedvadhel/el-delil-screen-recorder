/**
 * Animation pilotée (bloc @animation) : scène et courbe synchronisées sur le même instant t.
 * Rien ne démarre seul : lecture, pause, pas à pas, ralenti, retour au début et curseurs des paramètres,
 * au clavier (touches routées par l'application vers l'animation de l'étape affichée), à la souris sur la
 * barre qui n'apparaît qu'au survol, ou depuis la fenêtre présentateur (rien de visible dans la vidéo).
 */
import { measure } from '../core/workshop-measure';
import { restore } from '../core/workshop';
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
let nextShade = 0;
const cameraKeys = ['azimut', 'elevation', 'zoom'];
const SH = 300;
const CW = 300;
const CH = 220;

export function renderAnimation(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const a = parseAnimation(b.body, b.line, diag);
  if (!a) return h('div', 'err bk', `Animation : ${diag[0]?.message ?? 'erreur'}`);
  const visual = a.model.definition && restore(a.model.definition);
  const el = new Player(a, !!visual).el;
  if (visual) {
    const reading = measure(visual.d);
    if (reading) el.querySelector('.anim-u')?.append(h('div', 'anim-read', reading.text));
    const button = h('button', 'anim-b', 'Modifier la figure') as HTMLButtonElement;
    button.type = 'button';
    button.onclick = () => el.dispatchEvent(new CustomEvent('edit-figure', { bubbles: true, detail: b.line }));
    el.querySelector('.anim-ui')?.prepend(button);
  }
  return el;
}

/** Aperçu isolé du tableau et de son présentateur. */
export function previewAnimation(a: Animation) {
  const player = new Player(a);
  player.el.addEventListener('anim-state', (e) => e.stopPropagation());
  return {
    mount: (node: HTMLElement) => {
      node.append(player.el);
      return () => player.el.remove();
    },
    current: () => ({ ...a, params: Object.fromEntries(player.state().params.map((p) => [p.id, p.value])) })
  };
}

class Player {
  readonly el: HTMLElement;
  private readonly a: Animation;
  private p: Params;
  private t = 0;
  private get min() {
    return this.a.model.axis?.min ?? 0;
  }
  private get discrete() {
    return this.a.model.axis?.discrete;
  }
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
  private warning = h('div', 'err');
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
  private shade?: SVGRadialGradientElement;
  private timeline = h('input') as HTMLInputElement;
  private playBtn!: HTMLButtonElement;
  private speedBtn!: HTMLButtonElement;
  private sliders = new Map<string, { input: HTMLInputElement; out: HTMLElement }>();

  private readonly visual: boolean;
  constructor(a: Animation, visual = false) {
    this.visual = visual;
    this.a = a;
    this.t = this.min;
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
    if (a.model.space) this.installCamera();
    if (a.model.handles || a.model.sceneSeek) this.installHandles();
    if (a.model.sceneSeek) sp.classList.add('anim-scrub');
    const cp = h('div', 'anim-curve');
    if (a.model.forceCurve) cp.classList.add('anim-force');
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
          const left = this.curveMap.tx(this.min);
          this.cmd({
            action: 'seek',
            value: this.min + ((end - this.min) * (u - left)) / (this.curveMap.tx(end) - left)
          });
        };
        move(x);
        return { move };
      });
    }
    this.readout = h('div', 'anim-read');
    unit.append(panes);
    if (!this.visual) unit.append(this.readout, this.comparison);
    this.ui = this.controls();
    if (a.model.validate) {
      this.warning.setAttribute('role', 'alert');
      this.warning.hidden = true;
      unit.append(this.warning);
    }
    this.el.append(unit, this.ui);
    this.el.addEventListener('anim-cmd', (e) => this.cmd((e as CustomEvent<AnimCmd>).detail));
    this.rebuild();
  }

  private setParam(id: string | undefined, value: number | undefined) {
    const spec = this.a.model.params.find((s) => s.id === id);
    if (!spec || value === undefined || !Number.isFinite(value)) return false;
    const previous = this.p[spec.id] ?? spec.def;
    this.p[spec.id] = Math.min(spec.max, Math.max(spec.min, spec.integer ? Math.round(value) : value));
    if (this.a.model.validate && !(this.a.model.space && cameraKeys.includes(spec.id))) {
      try {
        this.a.model.validate(this.p);
        this.warning.hidden = true;
      } catch (e) {
        this.p[spec.id] = previous;
        this.warning.hidden = false;
        this.warning.textContent = e instanceof Error ? e.message : 'Réglage impossible';
      }
    }
    const s = this.sliders.get(spec.id);
    if (s) {
      s.input.value = String(this.p[spec.id]);
      s.out.textContent = `${frNumber(this.p[spec.id] ?? 0)} ${spec.unit}`.trim();
    }
    return true;
  }

  private orient(azimut: number, elevation: number, zoom?: number) {
    const yaw = ((((Math.round(azimut) + 180) % 360) + 360) % 360) - 180;
    this.setParam('azimut', yaw);
    this.setParam('elevation', Math.round(elevation));
    if (zoom !== undefined) this.setParam('zoom', zoom);
    this.frame();
    this.publish(true);
  }

  private installCamera() {
    this.scene.classList.add('orbit');
    const shade = svg('radialGradient', { id: 'shade-' + ++nextShade, cx: '32%', cy: '26%', r: '76%' });
    for (const [offset, color, opacity] of [
      [0, 'white', 0.85],
      [0.33, 'white', 0],
      [0.55, 'black', 0.04],
      [1, 'black', 0.65]
    ] as const)
      shade.append(svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
    this.shade = shade;
    registerGesture(this.scene, (_, x, y) => {
      const { azimut = 0, elevation = 0 } = this.p;
      const unit = 240 / Math.max(1, this.scene.getBoundingClientRect().width);
      return { move: (u, v) => this.orient(azimut - (u - x) * unit, elevation + (v - y) * unit) };
    });
    this.scene.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || !e.deltaY) return;
        e.preventDefault();
        this.cmd({ action: 'param', id: 'zoom', value: (this.p['zoom'] ?? 100) - Math.sign(e.deltaY) * 5 });
      },
      { passive: false }
    );
  }

  /* ---------- commandes ---------- */

  /** Le repère reste fixe pendant le geste. On pose les conditions initiales au début de l’axe. */
  private installHandles(): void {
    const scene = this.scene;
    registerGesture(scene, (target, x, y) => {
      if (this.dragging || !(target instanceof SVGElement)) return;
      const handle = this.a.model.handles?.find((h) => h.id === target.dataset.handle);
      const spec = this.a.model.params.find((s) => s.id === handle?.id);
      const matrix = scene.getScreenCTM()?.inverse();
      if (!matrix) return;
      const seek = this.a.model.sceneSeek;
      if (!handle && seek) {
        const move = (cx: number, cy: number) => {
          const pt = new DOMPoint(cx, cy).matrixTransform(matrix);
          this.cmd({
            action: 'seek',
            value: seek(this.view.x0 + pt.x / this.view.k, this.view.y1 - pt.y / this.view.k)
          });
        };
        move(x, y);
        return { move };
      }
      if (!handle || !spec || this.t !== this.min || this.playing) return;
      const start = new DOMPoint(x, y).matrixTransform(matrix);
      const initial = { ...this.p };
      const origin = handle.point(initial);
      const k = this.view.k;

      this.dragging = true;
      return {
        move: (clientX, clientY) => {
          if (this.t !== this.min || this.playing) return;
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
    const dt = this.discrete ? 1 : (tmax - this.min) / 100;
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
        this.energyLabel();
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
      case 'checkpoint':
        // Les paramètres peuvent avoir changé depuis le dernier état reçu par la tablette.
        if (!this.a.model.checkpoint) return;
        this.pause();
        this.seek(this.a.model.checkpoint(this.p).t);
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
        this.speedBtn.setAttribute('aria-label', 'Ralenti ' + this.speedBtn.textContent);
        break;
      case 'reset':
        this.pause();
        this.seek(this.min);
        break;
      case 'param': {
        if (!this.setParam(c.id, c.value)) return;
        if (this.a.model.space && cameraKeys.includes(c.id ?? '')) this.frame();
        else this.rebuild();
        break;
      }
    }
    this.publish(true);
  }

  private play(): void {
    if (this.t >= this.a.model.tmax(this.p) - 1e-9) this.t = this.min;
    this.playing = true;
    this.playBtn.textContent = '❚❚';
    this.playBtn.setAttribute('aria-label', 'Pause');
    this.last = performance.now();
    let progress = this.t;
    const loop = (now: number): void => {
      if (!this.playing) return;
      if (!this.el.isConnected) {
        this.playing = false;
        return;
      }
      const tmax = this.a.model.tmax(this.p);
      const stop = this.auto ? this.a.model.checkpoint?.(this.p).t : undefined;
      const limit = stop !== undefined && stop > this.t ? Math.min(tmax, stop) : tmax;
      progress = Math.min(
        limit,
        progress + Math.max(0, (now - this.last) / 1000) * this.speed * (this.a.model.axis ? (tmax - this.min) / 10 : 1)
      );
      this.last = now;
      this.t = this.discrete ? Math.floor(progress) : progress;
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
    this.t = Math.min(this.a.model.tmax(this.p), Math.max(this.min, this.discrete ? Math.round(t) : t));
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
      ...(m.presets ? { presets: m.presets } : {}),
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
    this.speedBtn = btn('Ralenti 1×', '1×', 'slow');
    const fixed = this.visual || !!this.a.model.still;
    if (!fixed)
      bar.append(
        btn('Retour au début', '⏮', 'reset'),
        btn('Pas en arrière', '◀', 'back'),
        this.playBtn,
        btn('Pas en avant', '▶▏', 'step'),
        this.speedBtn
      );
    if (this.a.model.space) {
      for (const [name, az, el] of [
        ['Face', 0, 0],
        ['Dessus', 0, 90],
        ['Vue initiale', this.a.params['azimut'] ?? 32, this.a.params['elevation'] ?? 23]
      ] as const) {
        const b = h('button', 'anim-b', name) as HTMLButtonElement;
        b.type = 'button';
        b.onclick = () => this.orient(az, el, name === 'Vue initiale' ? (this.a.params['zoom'] ?? 100) : undefined);
        bar.append(b);
      }
    }
    const def = defaults(this.a.model);
    for (const s of this.a.model.params) {
      const lab = h('label', 'anim-p');
      const name = tex(s.label);

      const input = h('input') as HTMLInputElement;
      Object.assign(input, { type: 'range', min: String(s.min), max: String(s.max), step: String(s.step) });
      input.setAttribute('aria-label', ('Paramètre ' + s.id + ' ' + s.unit).trim());
      input.value = String(this.p[s.id] ?? def[s.id]);
      const out = h('output', '', `${frNumber(this.p[s.id] ?? 0)} ${s.unit}`.trim());
      input.addEventListener('input', () => this.cmd({ action: 'param', id: s.id, value: Number(input.value) }));
      lab.append(name, input, out);
      this.sliders.set(s.id, { input, out });
      bar.append(lab);
    }
    const time = h('label', 'anim-p', this.a.model.axis?.label ?? 'Temps');
    Object.assign(this.timeline, { type: 'range', min: String(this.min), step: this.discrete ? '1' : 'any' });
    this.timeline.addEventListener('input', () => this.cmd({ action: 'seek', value: this.timeline.valueAsNumber }));
    time.append(this.timeline);
    if (!fixed) bar.append(time);
    for (const { label, t } of this.a.model.presets ?? []) {
      const preset = h('button', 'anim-b', label) as HTMLButtonElement;
      preset.type = 'button';
      preset.onclick = () => this.cmd({ action: 'seek', value: t });
      bar.append(preset);
    }
    const checkpoint = this.a.model.checkpoint;
    if (checkpoint) {
      const jump = h('button', 'anim-b', checkpoint(this.p).label) as HTMLButtonElement;
      jump.type = 'button';
      jump.addEventListener('click', () => this.cmd({ action: 'checkpoint' }));
      this.autoBtn = btn('Pause auto au repère', 'Pause auto', 'auto');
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
      this.componentsBtn = btn(
        'Projections : ' + (this.a.model.componentLabel ?? 'Décomposer la force'),
        'Projections',
        'components'
      );
      this.componentsBtn.setAttribute('aria-pressed', 'false');
      bar.append(this.componentsBtn);
    }
    if (this.a.courbe && this.a.model.energies) {
      this.energyBtn = btn('Changer de courbe de position ou d’énergie', '', 'energy');
      this.energyLabel();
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

  // Le nom accessible commence par le texte visible (règle axe label-content-name-mismatch).
  private energyLabel(): void {
    const b = this.energyBtn,
      text = 'Courbe · ' + this.graphLabel;
    b?.setAttribute('aria-label', text + ' : changer de courbe');
    if (b) b.textContent = text + ' ↻';
  }

  /** Cadre fixe pour toute la durée (la scène ne « saute » pas), courbe complète et repères. */
  private rebuild(): void {
    const m = this.a.model;
    const tmax = m.tmax(this.p);
    this.timeline.max = String(tmax);
    this.t = Math.min(this.t, tmax);
    if (!this.dragging && !m.space) {
      const all: SceneItem[] = [];
      for (let i = 0; i <= 24; i++) all.push(...m.scene(this.min + ((tmax - this.min) * i) / 24, this.p));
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
    if (m.space) {
      const k = (115 * (this.p['zoom'] ?? 100)) / 100;
      this.view = { x0: -SW / (2 * k), x1: SW / (2 * k), y0: -SH / (2 * k), y1: SH / (2 * k), k };
    }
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
          if (this.shade && it.style === 'fill')
            g.append(
              svg('circle', { cx: f(x), cy: f(y), r: f(r), fill: 'url(#' + this.shade.id + ')', stroke: 'none' })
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
          if (it.force && !this.forces) break;
          const [x, y] = this.P(it.p);
          this.label(it.text, x, y, used, this.labels, SW, SH);
          break;
        }
        case 'pause':
          break;
      }
    }
    if (!this.playing && this.t === this.min)
      for (const handle of m.handles ?? []) {
        const [cx, cy] = this.P(handle.point(this.p));
        const ring = svg('circle', { cx, cy, r: 15, 'data-handle': handle.id }, 'anim-handle');
        const title = svg('title');
        title.textContent = 'Faire glisser pour régler ' + handle.id;
        ring.append(title);
        g.append(ring);
      }
    this.scene.replaceChildren(g);
    if (this.shade) this.scene.prepend(this.shade);
    for (const [key, el] of this.cache)
      if (key.startsWith('s:') && !used.has(key)) {
        el.remove();
        this.cache.delete(key);
      }
    // courbe : partie déjà parcourue et point courant
    if (this.traced && this.dot) {
      this.traced.setAttribute('d', this.curvePath(this.t, this.p, 120));
      this.dot.setAttribute('cx', f(this.curveMap.tx(this.t)));
      const value = this.curve.y(this.t, this.p);
      this.dot.style.display = Number.isFinite(value) ? '' : 'none';
      if (Number.isFinite(value)) this.dot.setAttribute('cy', f(this.curveMap.ty(value)));
    }
    m.readout(this.t, this.p).forEach(([, v], i) => {
      const el = this.values[i];
      if (el) el.textContent = Number.isFinite(v) ? fr2(v) : '—';
    });
  }

  // Ne jamais interpoler entre deux rangs entiers d’une suite ou d’une loi discrète.
  private curvePath(end: number, p: Params, samples = 200) {
    const { tx, ty } = this.curveMap;
    if (this.curve.jumps) {
      const steps = this.curve.jumps
        .filter((t) => t <= end)
        .map((t) => 'H' + f(tx(t)) + 'V' + f(ty(this.curve.y(t, p))));
      return 'M' + f(tx(this.min)) + ' ' + f(ty(this.curve.y(this.min, p))) + steps.join('') + 'H' + f(tx(end));
    }
    const d: string[] = [];
    const n = this.discrete ? end : samples;
    let pen = false;
    for (let i = this.discrete ? this.min : 0; i <= n; i++) {
      const t = this.discrete ? i : this.min + ((end - this.min) * i) / n;
      const x = tx(t),
        y = ty(this.curve.y(t, p));
      if (!Number.isFinite(y)) {
        pen = false;
        continue;
      }
      d.push(this.discrete ? `M${f(x - 2.5)} ${f(y)}h5` : `${pen ? 'L' : 'M'}${f(x)} ${f(y)}`);
      pen = true;
    }
    return d.join('');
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
    const tx = (t: number): number => L + ((t - this.min) / (total - this.min)) * (R - L);
    const ty = (y: number): number => B - ((y - lo) / (hi - lo)) * (B - T);
    this.curveMap = { tx, ty };
    const g = svg('g');
    const y0 = lo <= 0 && hi >= 0 ? ty(0) : B;
    g.append(svg('path', { d: `M${L} ${f(y0)}H${R}M${f(tx(0))} ${B}V${T}`, fill: 'none' }, 'cv-axis'));
    for (const v of niceTicks(lo, hi, 4)) {
      const tk = svg('text', { x: L - 5, y: f(ty(v) + 4), 'text-anchor': 'end' }, 'cv-tick');
      tk.textContent = frNumber(v);
      g.append(tk);
    }
    for (const v of niceTicks(this.min, total, 4)) {
      if (!v && this.min === 0) continue;
      const tk = svg('text', { x: f(tx(v)), y: B + 16, 'text-anchor': 'middle' }, 'cv-tick');
      tk.textContent = frNumber(v);
      g.append(tk);
    }
    if (ref) g.append(svg('path', { d: this.curvePath(this.a.model.tmax(ref), ref), fill: 'none' }, 'anim-reference'));
    g.append(svg('path', { d: this.curvePath(tmax, this.p), fill: 'none' }, 'anim-ghost'));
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
    put(`${c.label}${c.unit ? `\\,(\\text{${c.unit}})` : ''}`, this.discrete ? CW / 2 : L + 34, T - 6);
    put(
      this.a.model.axis?.unit === ''
        ? this.a.model.axis.symbol
        : `${this.a.model.axis?.symbol ?? 't'}\\,(\\text{${(this.a.model.axis?.unit ?? this.a.model.timeUnit ?? 's').replace('%', '\\%')}})`,
      R - 24,
      y0 - 12
    );
    this.traced = svg('path', { fill: 'none' }, 'anim-trace');
    this.dot = svg('circle', { r: 4.5, fill: 'currentColor' }, 'anim-dot');
    g.append(this.traced, this.dot);
    this.plot.replaceChildren(g);
  }
}
