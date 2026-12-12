/**
 * Fichier d'échange `.tableau.zip` : le texte du cours, ses annotations et ses brouillons.
 * TypeScript pur, sans DOM : réutilisable par un worker, Tauri ou Capacitor.
 *
 * Contenu de l'archive :
 * - `cours.tableau.md` : le texte du cours (format décrit dans docs/FORMAT.md) ;
 * - `annotations.json` : annotations, brouillons et pages blanches (facultatif) ;
 * - `studio-tableau.json` : identifiant du cours et version du format.
 */
import { MAX_SOURCE_LENGTH } from '../core';
import { inkFromJSON, type InkData, type InkJSON } from '../ink/model';
import { APP_ID, lessonRow, type LessonRow } from './backup';
import { readZip, writeZip } from './zip';

export const BUNDLE_LESSON = 'cours.tableau.md';
export const BUNDLE_INK = 'annotations.json';
export const BUNDLE_META = 'studio-tableau.json';

export interface Bundle {
  lesson: LessonRow;
  ink: InkData | null;
}

/** Nom de fichier sûr tiré d'un titre (sans accents ni caractères spéciaux). */
export function fileBase(title: string): string {
  return (
    title
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 60) || 'cours'
  );
}

export function makeBundle(row: LessonRow, ink: InkJSON | null, when = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const entries = [
    { name: BUNDLE_LESSON, data: enc.encode(row.source) },
    {
      name: BUNDLE_META,
      data: enc.encode(JSON.stringify({ app: APP_ID, v: 1, id: row.id, exportedAt: when.toISOString() }))
    }
  ];
  const hasInk =
    ink &&
    (Object.keys(ink.anchors).length ||
      Object.keys(ink.sheets ?? {}).length ||
      Object.keys(ink.pics ?? {}).length ||
      (ink.pages ?? 1) > 1);
  if (hasInk) entries.push({ name: BUNDLE_INK, data: enc.encode(JSON.stringify(ink)) });
  return writeZip(entries, when);
}

const json = (b: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder().decode(b));
  } catch {
    return null;
  }
};

/** Relit un `.tableau.zip`. Lève une erreur lisible si l'archive ne contient pas de cours. */
export async function readBundle(bytes: Uint8Array, fallback?: string): Promise<Bundle> {
  const entries = await readZip(bytes);
  const base = (n: string): string => n.slice(n.lastIndexOf('/') + 1);
  const md =
    entries.find((e) => base(e.name) === BUNDLE_LESSON) ??
    entries.find((e) => /\.(md|txt)$/i.test(e.name) && !base(e.name).startsWith('.'));
  if (!md) throw new Error('Cette archive ne contient pas de cours (.tableau.md).');
  if (md.data.length > MAX_SOURCE_LENGTH) throw new Error('Le cours de cette archive est trop volumineux.');
  const source = new TextDecoder().decode(md.data);
  const meta = json(entries.find((e) => base(e.name) === BUNDLE_META)?.data ?? new Uint8Array());
  const lesson = lessonRow(source, Date.now(), fallback);
  // l'identifiant d'origine garde le lien avec les annotations, même si le cours n'a pas d'en-tête `id`
  const metaId = meta && typeof meta === 'object' ? (meta as Record<string, unknown>)['id'] : undefined;
  if (typeof metaId === 'string' && metaId.trim() && metaId.length <= 120) lesson.id = metaId.trim();
  const rawInk = entries.find((e) => base(e.name) === BUNDLE_INK);
  const ink = rawInk ? inkFromJSON(json(rawInk.data)) : null;
  return { lesson, ink: ink && (ink.anchors.size || ink.sheets.size || ink.pics?.size || ink.pages > 1) ? ink : null };
}
