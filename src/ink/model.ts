/**
 * Annotations : modèle de données et validation des données enregistrées.
 * TypeScript pur, sans DOM : réutilisable par un worker, Tauri et Capacitor.
 *
 * Coordonnées : relatives au coin haut-gauche de l'ancre (étape, énoncé, brouillon, page blanche)
 * et divisées par sa largeur. Un tracé garde donc sa place et ses proportions quand la largeur
 * de l'écran, la taille du texte ou le zoom changent.
 */

/** Outils qui laissent un tracé enregistré. */
export type StrokeTool = 'pen' | 'hl' | 'arrow' | 'ellipse' | 'rect';
/** Tous les outils de la palette. */
export type Tool = 'none' | StrokeTool | 'eraser' | 'laser';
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

export const STROKE_TOOLS: readonly StrokeTool[] = ['pen', 'hl', 'arrow', 'ellipse', 'rect'];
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

/** Suffixe de l'ancre du brouillon d'une étape. */
export const sheetAnchor = (stepId: string): string => `${stepId}~brouillon`;
/** Ancre de la page blanche numéro n (à partir de 1). */
export const pageAnchor = (n: number): string => `__page-${n}`;

/** Épaisseur effective d'un tracé pour un outil donné. */
export function strokeWidth(tool: StrokeTool, width: WidthId): number {
  return WIDTHS[width] * (tool === 'hl' ? HL_FACTOR : 1);
}

/** Les formes (flèche, ellipse, cadre) ne gardent que deux points : départ et arrivée. */
export const isShape = (t: StrokeTool): boolean => t === 'arrow' || t === 'ellipse' || t === 'rect';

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
  if (isShape(tool) && pts.length !== 2) return null;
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
}

/** Valide des données enregistrées. Les parties invalides sont ignorées, jamais lancées en exception. */
export function inkFromJSON(v: unknown): InkData {
  const out: InkData = { anchors: new Map(), sheets: new Map(), pages: 1 };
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
  return out;
}

export function inkToJSON(d: InkData): InkJSON {
  const anchors: Record<string, StrokeJSON[]> = {};
  for (const [id, list] of d.anchors) if (list.length) anchors[id] = list.map(strokeToJSON);
  const sheets: Record<string, Sheet> = {};
  for (const [id, s] of d.sheets) if (s.open || s.text || s.height !== DEFAULT_SHEET_HEIGHT) sheets[id] = { ...s };
  return { v: 1, anchors, sheets, pages: d.pages };
}
