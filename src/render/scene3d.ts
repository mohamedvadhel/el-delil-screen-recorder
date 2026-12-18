/**
 * Rendu des scènes 3D (src/core/scene3d.ts) avec un petit moteur WebGL maison : sphères, cylindres, flèches et
 * traits, éclairage simple. Rien ne bouge seul : on tourne la scène à la souris ou au doigt, ou avec les vues
 * préréglées (face, dessus, profil) de la barre qui apparaît au survol ; la rotation lente se lance à la main.
 * Pas de WebGL (navigateur ancien, tests) : la scène est remplacée par un message, les résultats restent.
 */
import type { Block, Diagnostic } from '../core';
import {
  extent,
  lookAt,
  mul4,
  normalMatrix,
  parseScene3d,
  perspective,
  project,
  segment,
  sphereAt,
  sphereMesh,
  tubeMesh,
  v3,
  type Mesh,
  type Obj3,
  type Scene3,
  type Vec3,
  type View
} from '../core/scene3d';
import { h, tex } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;

export function renderScene3d(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseScene3d(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Scène 3D : ${diag[0]?.message ?? 'erreur'}`);
  const box = h('div', 's3w');
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else {
      box.append(new Viewer(it.scene).el);
      for (const n of it.scene.notes) {
        const p = h('p', 's3-n bk');
        p.append(tex(n, 'gu'));
        box.append(p);
      }
    }
  }
  return box;
}

/* ---------- couleurs ---------- */

const ELEMENTS: Record<string, string> = {
  H: '#f2f2f2',
  C: '#8c8c8c',
  N: '#4f7cff',
  O: '#ff4d4d',
  F: '#9be05a',
  Cl: '#3fcf5f',
  Br: '#b5523a',
  B: '#ffb38a',
  S: '#ffd23f',
  P: '#ff9a3c',
  Na: '#ab5cf2'
};
const VARS: Record<string, [string, string]> = {
  ink: ['--ink', '#e8e6df'],
  pen2: ['--pen2', '#7fd3f0'],
  pen3: ['--pen3', '#ff8a7a']
};
/** « #rrggbb », « #rgb » ou « rgb(r, g, b) » → composantes 0..1. */
export function rgb(css: string): [number, number, number] | null {
  const s = css.trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) {
    const v = parseInt(m[1] ?? '0', 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [1, 2, 3].map((k) => parseInt(`${m?.[k]}${m?.[k]}`, 16) / 255) as [number, number, number];
  const r = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (r) return [1, 2, 3].map((k) => Number(r[k]) / 255) as [number, number, number];
  return null;
}

/* ---------- vues ---------- */

const VIEWS: Record<View, [number, number]> = {
  face: [0, 0],
  dessus: [0, 89],
  profil: [90, 0],
  perspective: [35, 22]
};
const VIEW_LABEL: [View, string][] = [
  ['face', 'Face'],
  ['dessus', 'Dessus'],
  ['profil', 'Profil'],
  ['perspective', 'Perspective']
];

const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 mvp;uniform mat4 model;uniform mat3 nm;varying vec3 vn;varying vec3 vw;
void main(){vn=nm*n;vw=(model*vec4(p,1.)).xyz;gl_Position=mvp*vec4(p,1.);}`;
const FS = `precision mediump float;uniform vec3 col;uniform float lit;uniform vec3 eye;varying vec3 vn;varying vec3 vw;
void main(){if(lit<.5){gl_FragColor=vec4(col,1.);return;}vec3 N=normalize(vn);vec3 V=normalize(eye-vw);if(dot(N,V)<0.)N=-N;
vec3 L=normalize(V+vec3(.3,.6,.2));float d=max(dot(N,L),0.);float s=pow(max(dot(N,normalize(L+V)),0.),40.);
gl_FragColor=vec4(col*(.3+.7*d)+vec3(.22)*s,1.);}`;

interface Gpu {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  meshes: Record<'sphere' | 'tube' | 'cone', { pos: WebGLBuffer; nrm: WebGLBuffer; idx: WebGLBuffer; count: number }>;
  lines: { buf: WebGLBuffer; count: number; color: string; loop: boolean }[];
  loc: Record<string, WebGLUniformLocation | null>;
  attr: { p: number; n: number };
}

class Viewer {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private labels: HTMLElement;
  private gpu: Gpu | null = null;
  private yaw: number;
  private pitch: number;
  private center: Vec3;
  private radius: number;
  private colors = new Map<string, [number, number, number]>();
  private pending = false;
  private spinning = false;
  private tries = 0;
  private spinBtn: HTMLButtonElement | null = null;
  private tags: { el: HTMLElement; p: Vec3 }[] = [];

  constructor(private s: Scene3) {
    const [yaw, pitch] = VIEWS[s.view];
    this.yaw = yaw;
    this.pitch = pitch;
    const e = extent(s.objects);
    this.center = e.c;
    this.radius = e.r;
    this.el = h('div', `cv s3 s3-${s.kind} bk`);
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', `Scène 3D : ${s.title}`);
    const stage = h('div', 'gu s3-stage');
    this.canvas = h('canvas', 's3-c') as HTMLCanvasElement;
    this.labels = h('div', 's3-lab');
    // la barre est dans l'unité graphique : elle n'est pas « écrite » lettre à lettre
    stage.append(this.canvas, this.labels, this.controls());
    this.el.append(stage);
    const gl = context(this.canvas);
    if (!gl) {
      stage.append(h('p', 's3-off', 'Scène 3D : WebGL n’est pas disponible dans ce navigateur.'));
      return;
    }
    this.gpu = setup(gl, s.objects);
    this.buildLabels();
    this.bindPointer();
    // redessine quand la taille change (mise en page, plein écran) et au survol si le premier dessin a manqué
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.request()).observe(this.canvas);
    this.el.addEventListener('pointerenter', () => this.request());
    this.request();
  }

  private controls(): HTMLElement {
    const bar = h('div', 'anim-ui s3-ui');
    for (const [v, text] of VIEW_LABEL) {
      const b = h('button', 'anim-b', text) as HTMLButtonElement;
      b.type = 'button';
      b.title = `Vue de ${text.toLowerCase()}`;
      b.addEventListener('click', () => this.setView(v));
      bar.append(b);
    }
    const spin = h('button', 'anim-b', 'Rotation') as HTMLButtonElement;
    spin.type = 'button';
    spin.title = 'Rotation lente (démarrer ou arrêter)';
    spin.setAttribute('aria-pressed', 'false');
    spin.addEventListener('click', () => this.toggleSpin());
    this.spinBtn = spin;
    bar.append(spin);
    return bar;
  }

  setView(v: View): void {
    [this.yaw, this.pitch] = VIEWS[v];
    this.request();
  }

  toggleSpin(): void {
    this.spinning = !this.spinning;
    this.spinBtn?.setAttribute('aria-pressed', String(this.spinning));
    this.request();
  }

  private buildLabels(): void {
    for (const o of this.s.objects) {
      const text =
        o.t === 'text' ? o.text : (o.t === 'sphere' && this.s.labels) || o.t === 'arrow' ? (o.label ?? '') : '';
      if (!text) continue;
      const p: Vec3 = o.t === 'sphere' ? o.c : o.t === 'arrow' ? o.b : o.t === 'text' ? o.p : [0, 0, 0];
      const el = text.startsWith('\\') ? tex(text, 's3-t') : h('span', 's3-t', text);
      if (o.t === 'arrow') el.classList.add('s3-tip');
      this.labels.append(el);
      this.tags.push({ el, p });
    }
  }

  private bindPointer(): void {
    let last: [number, number] | null = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      last = [e.clientX, e.clientY];
      this.canvas.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!last) return;
      this.yaw -= (e.clientX - last[0]) * 0.5;
      this.pitch = Math.max(-89, Math.min(89, this.pitch + (e.clientY - last[1]) * 0.5));
      last = [e.clientX, e.clientY];
      this.request();
    });
    const up = (): void => {
      last = null;
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
  }

  private request(): void {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      this.draw();
    });
  }

  private color(c: string): [number, number, number] {
    const hit = this.colors.get(c);
    if (hit) return hit;
    const el = ELEMENTS[c];
    const css = VARS[c];
    const v = el ? rgb(el) : css ? (rgb(getComputedStyle(this.el).getPropertyValue(css[0])) ?? rgb(css[1])) : rgb(c);
    const out = v ?? [1, 1, 1];
    this.colors.set(c, out);
    return out;
  }

  private draw(): void {
    const g = this.gpu;
    if (!g) return;
    if (!this.el.isConnected) {
      // pas encore dans la page : on réessaie quelques secondes, puis on attend une interaction
      if (this.tries++ < 300) this.request();
      return;
    }
    const { gl } = g;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const hh = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== hh) Object.assign(this.canvas, { width: w, height: hh });
    gl.viewport(0, 0, w, hh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(g.prog);
    if (this.spinning) this.yaw += 0.4;
    const [ya, pi] = [(this.yaw * Math.PI) / 180, (this.pitch * Math.PI) / 180];
    const dist = this.radius * 3.3;
    const eye = v3.add(this.center, [
      dist * Math.cos(pi) * Math.sin(ya),
      dist * Math.sin(pi),
      dist * Math.cos(pi) * Math.cos(ya)
    ]);
    const up: Vec3 = Math.abs(this.pitch) > 85 ? [-Math.sin(ya), 0, -Math.cos(ya)] : [0, 1, 0];
    const vp = mul4(perspective((35 * Math.PI) / 180, w / hh, dist / 20, dist * 4), lookAt(eye, this.center, up));
    gl.uniform3fv(g.loc.eye ?? null, new Float32Array(eye));
    const drawMesh = (name: 'sphere' | 'tube' | 'cone', model: Float32Array, color: string): void => {
      const m = g.meshes[name];
      gl.bindBuffer(gl.ARRAY_BUFFER, m.pos);
      gl.vertexAttribPointer(g.attr.p, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nrm);
      gl.vertexAttribPointer(g.attr.n, 3, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(g.attr.n);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
      gl.uniformMatrix4fv(g.loc.mvp ?? null, false, mul4(vp, model));
      gl.uniformMatrix4fv(g.loc.model ?? null, false, model);
      gl.uniformMatrix3fv(g.loc.nm ?? null, false, normalMatrix(model));
      gl.uniform3fv(g.loc.col ?? null, new Float32Array(this.color(color)));
      gl.uniform1f(g.loc.lit ?? null, 1);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    };
    gl.enableVertexAttribArray(g.attr.p);
    for (const o of this.s.objects) {
      if (o.t === 'sphere') drawMesh('sphere', sphereAt(o.c, o.r), o.color);
      else if (o.t === 'cylinder') drawMesh('tube', segment(o.a, o.b, o.r), o.color);
      else if (o.t === 'arrow') {
        const d = v3.sub(o.b, o.a);
        const L = v3.len(d);
        const head = Math.min(L * 0.35, o.r * 7);
        const neck = v3.add(o.a, v3.mul(d, (L - head) / L));
        drawMesh('tube', segment(o.a, neck, o.r), o.color);
        drawMesh('cone', segment(neck, o.b, o.r * 3), o.color);
      }
    }
    // traits : sans éclairage
    gl.disableVertexAttribArray(g.attr.n);
    gl.vertexAttrib3f(g.attr.n, 0, 0, 1);
    const id = sphereAt([0, 0, 0], 1);
    gl.uniformMatrix4fv(g.loc.mvp ?? null, false, vp);
    gl.uniformMatrix4fv(g.loc.model ?? null, false, id);
    gl.uniformMatrix3fv(g.loc.nm ?? null, false, normalMatrix(id));
    gl.uniform1f(g.loc.lit ?? null, 0);
    for (const l of g.lines) {
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      gl.vertexAttribPointer(g.attr.p, 3, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(g.loc.col ?? null, new Float32Array(this.color(l.color)));
      gl.drawArrays(l.loop ? gl.LINE_LOOP : gl.LINE_STRIP, 0, l.count);
    }
    // étiquettes : projetées à chaque image
    for (const t of this.tags) {
      const q = project(vp, t.p);
      t.el.style.display = q ? '' : 'none';
      if (q) {
        t.el.style.left = `${(q[0] * 100).toFixed(2)}%`;
        t.el.style.top = `${(q[1] * 100).toFixed(2)}%`;
      }
    }
    if (this.spinning) this.request();
  }
}

function context(canvas: HTMLCanvasElement): WebGLRenderingContext | null {
  try {
    return canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false });
  } catch {
    return null;
  }
}

function setup(gl: WebGLRenderingContext, objects: readonly Obj3[]): Gpu {
  const sh = (type: number, src: string): WebGLShader => {
    const s = gl.createShader(type) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram() as WebGLProgram;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  const upload = (m: Mesh): { pos: WebGLBuffer; nrm: WebGLBuffer; idx: WebGLBuffer; count: number } => {
    const buf = (target: number, data: ArrayBufferView): WebGLBuffer => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    return {
      pos: buf(gl.ARRAY_BUFFER, m.pos),
      nrm: buf(gl.ARRAY_BUFFER, m.nrm),
      idx: buf(gl.ELEMENT_ARRAY_BUFFER, m.idx),
      count: m.idx.length
    };
  };
  const lines = objects
    .filter((o): o is Extract<Obj3, { t: 'line' }> => o.t === 'line')
    .map((o) => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o.pts.flat()), gl.STATIC_DRAW);
      return { buf: b, count: o.pts.length, color: o.color, loop: !!o.closed };
    });
  const loc: Gpu['loc'] = {};
  for (const k of ['mvp', 'model', 'nm', 'col', 'lit', 'eye']) loc[k] = gl.getUniformLocation(prog, k);
  return {
    gl,
    prog,
    meshes: { sphere: upload(sphereMesh()), tube: upload(tubeMesh()), cone: upload(tubeMesh(18, true)) },
    lines,
    loc,
    attr: { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n') }
  };
}
