/**
 * Sauvegarde complète de la bibliothèque (cours, annotations, brouillons, réglages) dans un fichier .json,
 * et relecture : sauvegardes de l'application et « Sauvegarder toute la bibliothèque » du prototype.
 * TypeScript pur, sans DOM. Tout ce qui est lu est validé : un fichier abîmé ne casse rien.
 */
import { MAX_SOURCE_LENGTH, parseLesson } from '../core';
import {
  COLORS,
  LIMITS,
  STROKE_TOOLS,
  inkFromJSON,
  sheetFromJSON,
  strokeFromJSON,
  type InkColor,
  type InkData,
  type InkJSON,
  type Stroke,
  type StrokeTool
} from '../ink/model';

export const APP_ID = 'studio-tableau';
/** Taille maximale d'un fichier de sauvegarde accepté. */
export const MAX_BACKUP_BYTES = 60 * 1024 * 1024;

export interface LessonRow {
  id: string;
  source: string;
  title: string;
  chapitre: string;
  updatedAt: number;
}

export interface BackupJSON {
  app: typeof APP_ID;
  v: 1;
  exportedAt: string;
  lessons: { id: string; source: string; updatedAt: number }[];
  ink: Record<string, InkJSON>;
  prefs?: unknown;
}

/** Identifiant d'un cours : son `id`, sinon son titre (sert aussi de clé à ses annotations). */
export function lessonId(source: string, fallback = 'sans-titre'): string {
  const m = parseLesson(source).meta;
  return (m.id || m.titre || fallback).trim().slice(0, 120) || 'sans-titre';
}

/** Fiche d'un cours pour la bibliothèque. */
export function lessonRow(source: string, updatedAt: number, fallback?: string): LessonRow {
  const L = parseLesson(source);
  return {
    id: lessonId(source, fallback),
    source,
    title: L.meta.titre || fallback || 'Sans titre',
    chapitre: L.meta.chapitre ?? '',
    updatedAt
  };
}

export function makeBackup(
  lessons: readonly LessonRow[],
  ink: ReadonlyMap<string, InkJSON>,
  prefs: unknown
): BackupJSON {
  return {
    app: APP_ID,
    v: 1,
    exportedAt: new Date().toISOString(),
    lessons: lessons.map(({ id, source, updatedAt }) => ({ id, source, updatedAt })),
    ink: Object.fromEntries(ink),
    prefs
  };
}

export interface Restored {
  format: 'application' | 'prototype';
  lessons: LessonRow[];
  ink: Map<string, InkData>;
  prefs: unknown;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const SOURCE_KEYS = ['source', 'src', 'md', 'markdown', 'texte', 'text', 'contenu', 'content'];
const TIME_KEYS = ['updatedAt', 'updated', 'modifie', 'date', 'savedAt'];

function pickTime(o: Record<string, unknown>): number {
  for (const k of TIME_KEYS) {
    const v = o[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string') {
      const t = Date.parse(v);
      if (Number.isFinite(t)) return t;
    }
  }
  return Date.now();
}

/** Liste de cours : tableau ou objet { id: cours }, chaque cours étant un texte ou un objet. */
function readLessons(v: unknown, idMap: Map<string, string>): LessonRow[] {
  const entries: [string | undefined, unknown][] = Array.isArray(v)
    ? v.map((x) => [undefined, x])
    : isObj(v)
      ? Object.entries(v)
      : [];
  const out = new Map<string, LessonRow>();
  for (const [key, x] of entries.slice(0, 5000)) {
    let source: string | undefined;
    let time = Date.now();
    let oldId = key;
    if (typeof x === 'string') source = x;
    else if (isObj(x)) {
      source = SOURCE_KEYS.map((k) => x[k]).find((s): s is string => typeof s === 'string');
      time = pickTime(x);
      if (typeof x['id'] === 'string') oldId = x['id'];
    }
    if (!source || !source.trim() || source.length > MAX_SOURCE_LENGTH) continue;
    const row = lessonRow(source, time, oldId);
    if (oldId) idMap.set(oldId, row.id);
    const prev = out.get(row.id);
    if (!prev || prev.updatedAt < row.updatedAt) out.set(row.id, row);
  }
  return [...out.values()];
}

/** Tracé au format du prototype : { t, c, w, pts: [[x, y, p], …] } en valeurs décimales. */
export function strokeFromPrototype(v: unknown): Stroke | null {
  if (!isObj(v)) return null;
  const pts = v['pts'];
  if (!Array.isArray(pts)) return strokeFromJSON(v); // déjà au format de l'application
  const t = v['t'] as StrokeTool;
  const c = (typeof v['c'] === 'number' ? `c${v['c']}` : v['c']) as InkColor;
  if (!STROKE_TOOLS.includes(t) || !COLORS.includes(c)) return null;
  const p: number[] = [];
  for (const q of pts.slice(0, LIMITS.points)) {
    if (!Array.isArray(q) || typeof q[0] !== 'number' || typeof q[1] !== 'number') return null;
    const pr = typeof q[2] === 'number' ? q[2] : 0.5;
    p.push(Math.round(q[0] * 10_000), Math.round(q[1] * 10_000), Math.round(pr * 100));
  }
  const w = typeof v['w'] === 'number' ? Math.round(v['w'] * 10_000) : NaN;
  return strokeFromJSON({ t, c, w, p, ...(v['sim'] ? { s: 1 } : {}) });
}

/** Annotations d'un cours : format de l'application ({ v: 1, anchors }) ou du prototype ({ ancre: tracés[] }). */
function readInk(v: unknown): InkData | null {
  if (!isObj(v)) return null;
  if (v['v'] === 1) return inkFromJSON(v);
  const d = inkFromJSON(null);
  const anchors = isObj(v['anchors']) ? v['anchors'] : v;
  for (const [a, list] of Object.entries(anchors).slice(0, LIMITS.anchors)) {
    if (!Array.isArray(list) || a.length > 200) continue;
    const strokes = list
      .slice(0, LIMITS.strokes)
      .map(strokeFromPrototype)
      .filter((s): s is Stroke => !!s);
    if (strokes.length) d.anchors.set(a, strokes);
  }
  return d.anchors.size ? d : null;
}

/** Relit un fichier de sauvegarde. Lance une erreur lisible si ce n'en est pas un. */
export function readBackup(v: unknown): Restored {
  if (!isObj(v)) throw new Error('Ce fichier n’est pas une sauvegarde de Studio Tableau.');
  const format = v['app'] === APP_ID ? 'application' : 'prototype';
  const idMap = new Map<string, string>();
  const rawLessons = v['lessons'] ?? v['cours'] ?? v['library'] ?? v['bibliotheque'];
  const lessons = readLessons(rawLessons, idMap);
  const ink = new Map<string, InkData>();
  const rawInk = v['ink'] ?? v['annotations'] ?? v['inks'];
  const target = (id: string): string => idMap.get(id) ?? id;
  if (isObj(rawInk)) {
    for (const [id, x] of Object.entries(rawInk)) {
      const d = readInk(x);
      if (d) ink.set(target(id), d);
    }
  } else if (Array.isArray(rawInk)) {
    // liste de documents { lessonId, anchorId, strokes } (un document par ancre)
    for (const x of rawInk) {
      if (!isObj(x) || typeof x['lessonId'] !== 'string' || typeof x['anchorId'] !== 'string') continue;
      const d = readInk({ [x['anchorId']]: x['strokes'] });
      if (!d) continue;
      const id = target(x['lessonId']);
      const cur = ink.get(id) ?? inkFromJSON(null);
      for (const [a, s] of d.anchors) cur.anchors.set(a, [...(cur.anchors.get(a) ?? []), ...s]);
      ink.set(id, cur);
    }
  }
  // brouillons du prototype : [{ lessonId, stepId, open, height, text }]
  const rawSheets = v['sheets'] ?? v['brouillons'];
  if (Array.isArray(rawSheets)) {
    for (const x of rawSheets) {
      if (!isObj(x) || typeof x['lessonId'] !== 'string' || typeof x['stepId'] !== 'string') continue;
      const s = sheetFromJSON(x);
      if (!s) continue;
      const id = target(x['lessonId']);
      const cur = ink.get(id) ?? inkFromJSON(null);
      cur.sheets.set(x['stepId'], s);
      ink.set(id, cur);
    }
  }
  if (!lessons.length && !ink.size) throw new Error('Aucun cours ni annotation trouvés dans ce fichier.');
  return { format, lessons, ink, prefs: v['prefs'] ?? v['reglages'] ?? null };
}
