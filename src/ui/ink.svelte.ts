import type { Lesson } from '../core';
import { COLORS, inkFromJSON, inkToJSON, type InkColor, type InkData, type Tool, type WidthId } from '../ink/model';

/** État de la palette d'annotations (outil, couleur, épaisseur, projecteur, loupe, page blanche). */
export const ink = $state({
  tool: 'none' as Tool,
  color: 'c1' as InkColor,
  width: 'moyen' as WidthId,
  spot: false,
  zoom: false,
  /** Page blanche affichée (0 : aucune). */
  page: 0,
  pages: 1,
  canUndo: false,
  canRedo: false,
  strokes: 0,
  saveError: ''
});

const PREFS_KEY = 'studio-tableau:ink-prefs:v1';
const DATA_PREFIX = 'studio-tableau:ink:v1:';

/** Couleur et épaisseur reprises d'une séance à l'autre. */
export function loadInkPrefs(): void {
  try {
    const r = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Record<string, unknown> | null;
    if (COLORS.includes(r?.['color'] as InkColor)) ink.color = r?.['color'] as InkColor;
    if (['fin', 'moyen', 'epais'].includes(r?.['width'] as string)) ink.width = r?.['width'] as WidthId;
  } catch {
    /* préférences illisibles : valeurs par défaut */
  }
}

export function saveInkPrefs(): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ color: ink.color, width: ink.width }));
  } catch {
    /* stockage indisponible */
  }
}

/** Clé d'un cours : son `id` s'il en a un, sinon son titre. */
export function lessonKey(l: Lesson): string {
  return (l.meta.id || l.meta.titre || 'sans-titre').slice(0, 120);
}

export function loadInk(key: string): InkData {
  try {
    return inkFromJSON(JSON.parse(localStorage.getItem(DATA_PREFIX + key) ?? 'null'));
  } catch {
    return inkFromJSON(null);
  }
}

/** Enregistre dans ce navigateur ; renvoie un message d'erreur si le stockage est plein. */
export function saveInk(key: string, d: InkData): string {
  try {
    const j = inkToJSON(d);
    if (!Object.keys(j.anchors).length && !Object.keys(j.sheets ?? {}).length && j.pages === 1)
      localStorage.removeItem(DATA_PREFIX + key);
    else localStorage.setItem(DATA_PREFIX + key, JSON.stringify(j));
    return '';
  } catch {
    return 'Mémoire du navigateur pleine : les dernières annotations ne sont pas enregistrées.';
  }
}
