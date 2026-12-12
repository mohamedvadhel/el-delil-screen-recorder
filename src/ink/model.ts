/**
 * Annotations : modèle de données et validation des données enregistrées.
 * TypeScript pur, sans DOM : réutilisable par un worker, Tauri et Capacitor.
 *
 * Coordonnées : relatives au coin haut-gauche de l'ancre (étape, énoncé, brouillon, page blanche)
 * et divisées par sa largeur. Un tracé garde donc sa place et ses proportions quand la largeur
 * de l'écran, la taille du texte ou le zoom changent.
 */

/** Outils qui laissent un tracé enregistré. */
/** `poly` : ligne brisée nette (trait droit, triangle, rectangle tourné…), issue d'une forme reconnue. */
export type StrokeTool = 'pen' | 'hl' | 'arrow' | 'ellipse' | 'rect' | 'poly';
/** Tous les outils de la palette. */
export type Tool = 'none' | Exclude<StrokeTool, 'poly'> | 'eraser' | 'laser';
export type InkColor = 'c1' | 'c2' | 'c3';
export type WidthId = 'fin' | 'moyen' | 'epais';

/** Point d'un tracé : x, y (en largeurs d'ancre) et pression (0 à 1). */
export type Point = [x: number, y: number, p: number];

export interface Stroke {
  t: StrokeTool;
  c: InkColor;
  /** Épaisseur, en largeurs d'ancre. */
  w: number;
  pts: Point[];
  /** Pression simulée d'après la vitesse (souris, doigt) plutôt que mesurée (stylet). */
  sim?: true;
}

/** Brouillon ouvert sous une étape (zone quadrillée pour le stylet ou le clavier). */
export interface Sheet {
  open: boolean;
  /** Hauteur en pixels CSS. */
  height: number;
  text: string;
}

export const STROKE_TOOLS: readonly StrokeTool[] = ['pen', 'hl', 'arrow', 'ellipse', 'rect', 'poly'];
export const COLORS: readonly InkColor[] = ['c1', 'c2', 'c3'];

/** Épaisseurs du stylo, en largeurs d'ancre (une étape fait environ 800 px de large). */
export const WIDTHS: Record<WidthId, number> = { fin: 0.0035, moyen: 0.006, epais: 0.011 };
/** Le surligneur est plus large que le stylo. */
export const HL_FACTOR = 4;

export const LIMITS = {
  /** Points au plus par tracé (un trait très long est coupé au-delà). */
  points: 5000,
  /** Tracés au plus par ancre. */
  strokes: 5000,
  /** Ancres au plus par cours. */
  anchors: 2000,
  sheetHeight: [120, 2000] as const,
  sheetText: 20_000,
  pages: 50
} as const;

export const DEFAULT_SHEET_HEIGHT = 260;

/**
 * Image posée sur le tableau (exercice, extrait de cours). Mêmes coordonnées que les tracés.
 * `x`, `y` : centre de la partie visible ; `w` : largeur de l'image entière (avant rognage) ;
 * `rot` : angle en degrés, autour du centre visible ; `crop` : part retirée de chaque côté
 * (gauche, haut, droite, bas), de 0 à 1, mesurée sur l'image d'origine.
 */
export interface Picture {
  id: string;
  /** Image en data URL (JPEG, PNG ou WebP), réduite à l'import. */
  src: string;
  /** Hauteur / largeur de l'image d'origine. */
  ratio: number;
  x: number;
  y: number;
  w: number;
  rot: number;
  crop: [l: number, t: number, r: number, b: number];
}

export const PICTURE_LIMITS = {
  /** Images au plus par cours. */
  count: 60,
  /** Taille d'une image (caractères de la data URL, environ 3 Mo). */
  src: 4_000_000,
  /** Partie visible minimale, en fraction de l'image d'origine. */
  minPart: 0.02,
  w: [0.02, 4] as const
} as const;

const PICTURE_SRC = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

/** Taille affichée de la partie visible (largeurs d'ancre). */
export function pictureSize(p: Picture): { w: number; h: number } {
  const [l, t, r, b] = p.crop;
  return { w: p.w * (1 - l - r), h: p.w * p.ratio * (1 - t - b) };
}

/** Boîte englobante d'une image tournée (largeurs d'ancre). */
export function pictureBox(p: Picture): { minX: number; minY: number; maxX: number; maxY: number } {
  const { w, h } = pictureSize(p);
  const a = (p.rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const sn = Math.abs(Math.sin(a));
  const hw = (w * c + h * sn) / 2;
  const hh = (w * sn + h * c) / 2;
  return { minX: p.x - hw, minY: p.y - hh, maxX: p.x + hw, maxY: p.y + hh };
}

/** Le point (largeurs d'ancre) est-il sur la partie visible de l'image ? */
export function hitPicture(p: Picture, x: number, y: number, margin = 0): boolean {
  const { w, h } = pictureSize(p);
  const a = (-p.rot * Math.PI) / 180;
  const dx = x - p.x;
  const dy = y - p.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= w / 2 + margin && Math.abs(ly) <= h / 2 + margin;
}

/** Angle ramené dans ]-180, 180]. */
export function normAngle(deg: number): number {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return Math.round(a * 10) / 10;
}

/**
 * Rogne un bord de l'image : `side` (0 gauche, 1 haut, 2 droite, 3 bas) avance de `d` (largeurs
 * d'ancre, vers l'intérieur si positif). Le bord opposé ne bouge pas : le centre se déplace.
 */
export function cropSide(p: Picture, side: 0 | 1 | 2 | 3, d: number): Picture {
  const crop: Picture['crop'] = [...p.crop];
  const full = side % 2 === 0 ? p.w : p.w * p.ratio;
  const other = ((side + 2) % 4) as 0 | 1 | 2 | 3;
  const max = 1 - crop[other] - PICTURE_LIMITS.minPart;
  const next = Math.min(max, Math.max(0, crop[side] + d / full));
  const moved = (next - crop[side]) * full;
  crop[side] = next;
  // déplacement du centre, dans le repère de l'image puis dans celui de l'ancre
  const sign = side < 2 ? 1 : -1;
  const lx = side % 2 === 0 ? (sign * moved) / 2 : 0;
  const ly = side % 2 === 1 ? (sign * moved) / 2 : 0;
  const a = (p.rot * Math.PI) / 180;
  return {
    ...p,
    crop,
    x: p.x + lx * Math.cos(a) - ly * Math.sin(a),
    y: p.y + lx * Math.sin(a) + ly * Math.cos(a)
  };
}

/**
 * Images de rappel : chacune a sa propre ancre (`__rappel-…`), un calque de la taille du tableau
 * affiché ou masqué d'un clic. Les tracés faits dessus restent liés à cette ancre.
 */
export const RECALL_PREFIX = '__rappel-';
export const isRecall = (anchor: string): boolean => anchor.startsWith(RECALL_PREFIX);

/**
 * Place une image de rappel à gauche, au centre ou à droite d'un calque de proportions `aspect` (h / l),
 * en laissant les marges données (en largeurs de calque : la palette occupe le bord droit).
 */
export function placePicture(
  p: Picture,
  where: 'gauche' | 'centre' | 'droite',
  aspect: number,
  margins: [left: number, right: number] = [0.03, 0.03]
): Picture {
  const b = pictureBox(p);
  const half = (b.maxX - b.minX) / 2;
  const [ml, mr] = margins;
  const x = where === 'gauche' ? ml + half : where === 'droite' ? 1 - mr - half : (1 + ml - mr) / 2;
  return { ...p, x: Math.max(half, Math.min(1 - half, x)) || 0.5, y: aspect / 2 };
}

const round = (v: number, n = 10_000): number => Math.round(v * n) / n;

export function pictureFromJSON(v: unknown): Picture | null {
  if (!isObj(v)) return null;
  const { id, src, ratio, x, y, w, rot, crop } = v;
  if (typeof id !== 'string' || !/^[\w-]{1,40}$/.test(id)) return null;
  if (typeof src !== 'string' || src.length > PICTURE_LIMITS.src || !PICTURE_SRC.test(src)) return null;
  if (!finite(ratio) || ratio <= 0.01 || ratio > 100) return null;
  if (!finite(x) || !finite(y) || Math.abs(x) > 10 || Math.abs(y) > 100) return null;
  if (!finite(w) || w < PICTURE_LIMITS.w[0] || w > PICTURE_LIMITS.w[1]) return null;
  const c = Array.isArray(crop) && crop.length === 4 && crop.every(finite) ? (crop as number[]) : [0, 0, 0, 0];
  const [l, t, r, b] = c.map((k) => clamp(k ?? 0, 0, 1)) as Picture['crop'];
  const m = PICTURE_LIMITS.minPart;
  if (l + r > 1 - m || t + b > 1 - m) return null;
  return { id, src, ratio, x, y, w, rot: normAngle(finite(rot) ? rot : 0), crop: [l, t, r, b] };
}

export function pictureToJSON(p: Picture): Picture {
  return {
    id: p.id,
    src: p.src,
    ratio: round(p.ratio, 1e6),
    x: round(p.x),
    y: round(p.y),
    w: round(p.w),
    rot: normAngle(p.rot),
    crop: p.crop.map((k) => round(k)) as Picture['crop']
  };
}

/** Suffixe de l'ancre du brouillon d'une étape. */
export const sheetAnchor = (stepId: string): string => `${stepId}~brouillon`;
/** Ancre de la page blanche numéro n (à partir de 1). */
export const pageAnchor = (n: number): string => `__page-${n}`;

/** Épaisseur effective d'un tracé pour un outil donné. */
export function strokeWidth(tool: StrokeTool, width: WidthId): number {
  return WIDTHS[width] * (tool === 'hl' ? HL_FACTOR : 1);
}

/** Les formes (flèche, ellipse, cadre) ne gardent que deux points : départ et arrivée. */
export const isShape = (t: StrokeTool): boolean => t === 'arrow' || t === 'ellipse' || t === 'rect' || t === 'poly';

/** Points au plus d'une ligne brisée nette (`poly`). */
export const POLY_POINTS = 65;

/* ---------- enregistrement compact ---------- */

/** Précision d'enregistrement : 1/10 000 de largeur d'ancre (moins d'un dixième de pixel). */
const Q = 10_000;
const q = (v: number): number => Math.round(v * Q);

/** Tracé enregistré : points aplatis et entiers (x, y, pression en centièmes). */
export interface StrokeJSON {
  t: StrokeTool;
  c: InkColor;
  w: number;
  s?: 1;
  p: number[];
}

export interface InkJSON {
  v: 1;
  anchors: Record<string, StrokeJSON[]>;
  sheets?: Record<string, Sheet>;
  pages?: number;
  /** Images posées, par ancre. */
  pics?: Record<string, Picture[]>;
}

export function strokeToJSON(s: Stroke): StrokeJSON {
  const p: number[] = [];
  for (const [x, y, pr] of s.pts) p.push(q(x), q(y), Math.round(pr * 100));
  const o: StrokeJSON = { t: s.t, c: s.c, w: q(s.w), p };
  if (s.sim) o.s = 1;
  return o;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Relit un tracé enregistré ; renvoie null s'il est invalide (fichier abîmé ou modifié à la main). */
export function strokeFromJSON(v: unknown): Stroke | null {
  if (!isObj(v)) return null;
  const { t, c, w, s, p } = v;
  if (!STROKE_TOOLS.includes(t as StrokeTool) || !COLORS.includes(c as InkColor)) return null;
  if (!finite(w) || w <= 0 || w > Q / 10 || !Array.isArray(p) || p.length < 3 || p.length % 3) return null;
  const n = Math.min(p.length / 3, LIMITS.points);
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    const x = p[3 * i];
    const y = p[3 * i + 1];
    const pr = p[3 * i + 2];
    if (!finite(x) || !finite(y) || !finite(pr)) return null;
    // marge large : un tracé peut déborder un peu de son ancre
    if (Math.abs(x) > 10 * Q || Math.abs(y) > 100 * Q) return null;
    pts.push([x / Q, y / Q, clamp(pr / 100, 0, 1)]);
  }
  const tool = t as StrokeTool;
  if (tool === 'poly' ? pts.length < 2 || pts.length > POLY_POINTS : isShape(tool) && pts.length !== 2) return null;
  const out: Stroke = { t: tool, c: c as InkColor, w: w / Q, pts };
  if (s === 1) out.sim = true;
  return out;
}

export function sheetFromJSON(v: unknown): Sheet | null {
  if (!isObj(v)) return null;
  const h = finite(v['height']) ? v['height'] : DEFAULT_SHEET_HEIGHT;
  const text = typeof v['text'] === 'string' ? v['text'].slice(0, LIMITS.sheetText) : '';
  return {
    open: v['open'] === true,
    height: Math.round(clamp(h, LIMITS.sheetHeight[0], LIMITS.sheetHeight[1])),
    text
  };
}

export interface InkData {
  anchors: Map<string, Stroke[]>;
  sheets: Map<string, Sheet>;
  pages: number;
  pics?: Map<string, Picture[]>;
}

/** Valide des données enregistrées. Les parties invalides sont ignorées, jamais lancées en exception. */
export function inkFromJSON(v: unknown): InkData {
  const out: InkData = { anchors: new Map(), sheets: new Map(), pages: 1, pics: new Map() };
  if (!isObj(v) || v['v'] !== 1) return out;
  const anchors = v['anchors'];
  if (isObj(anchors)) {
    for (const [id, list] of Object.entries(anchors).slice(0, LIMITS.anchors)) {
      if (!Array.isArray(list) || id.length > 200) continue;
      const strokes: Stroke[] = [];
      for (const j of list.slice(0, LIMITS.strokes)) {
        const s = strokeFromJSON(j);
        if (s) strokes.push(s);
      }
      if (strokes.length) out.anchors.set(id, strokes);
    }
  }
  const sheets = v['sheets'];
  if (isObj(sheets)) {
    for (const [id, j] of Object.entries(sheets).slice(0, LIMITS.anchors)) {
      const s = id.length <= 200 ? sheetFromJSON(j) : null;
      if (s) out.sheets.set(id, s);
    }
  }
  const pages = v['pages'];
  if (finite(pages)) out.pages = Math.round(clamp(pages, 1, LIMITS.pages));
  const pics = v['pics'];
  if (isObj(pics)) {
    let n = 0;
    const ids = new Set<string>();
    for (const [id, list] of Object.entries(pics).slice(0, LIMITS.anchors)) {
      if (!Array.isArray(list) || id.length > 200) continue;
      const ok: Picture[] = [];
      for (const j of list) {
        const p = n < PICTURE_LIMITS.count ? pictureFromJSON(j) : null;
        if (!p || ids.has(p.id)) continue;
        ids.add(p.id);
        ok.push(p);
        n++;
      }
      if (ok.length) out.pics?.set(id, ok);
    }
  }
  return out;
}

export function inkToJSON(d: InkData): InkJSON {
  const anchors: Record<string, StrokeJSON[]> = {};
  for (const [id, list] of d.anchors) if (list.length) anchors[id] = list.map(strokeToJSON);
  const sheets: Record<string, Sheet> = {};
  for (const [id, s] of d.sheets) if (s.open || s.text || s.height !== DEFAULT_SHEET_HEIGHT) sheets[id] = { ...s };
  const out: InkJSON = { v: 1, anchors, sheets, pages: d.pages };
  const pics: Record<string, Picture[]> = {};
  for (const [id, list] of d.pics ?? []) if (list.length) pics[id] = list.map(pictureToJSON);
  if (Object.keys(pics).length) out.pics = pics;
  return out;
}
