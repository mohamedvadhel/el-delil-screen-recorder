import { COLORS, inkFromJSON, inkToJSON, type InkColor, type InkData, type Tool, type WidthId } from '../ink/model';
import { askPersist, db } from '../storage/db';

/** État de la palette d'annotations (outil, couleur, épaisseur, projecteur, loupe, page blanche). */
export const ink = $state({
  tool: 'none' as Tool,
  color: 'c1' as InkColor,
  width: 'moyen' as WidthId,
  spot: false,
  zoom: false,
  /** Fond du tableau : uni, quadrillé ou pointé (repris d'une séance à l'autre). */
  fond: '' as '' | 'quad' | 'points',
  /** Page blanche affichée (0 : aucune). */
  page: 0,
  pages: 1,
  canUndo: false,
  canRedo: false,
  strokes: 0,
  saveError: ''
});

const PREFS_KEY = 'studio-tableau:ink-prefs:v1';
/** Ancien emplacement (étape 3) : repris une fois dans IndexedDB puis supprimé. */
const LEGACY_PREFIX = 'studio-tableau:ink:v1:';

/** Couleur et épaisseur reprises d'une séance à l'autre. */
export function loadInkPrefs(): void {
  try {
    const r = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Record<string, unknown> | null;
    if (COLORS.includes(r?.['color'] as InkColor)) ink.color = r?.['color'] as InkColor;
    if (['fin', 'moyen', 'epais'].includes(r?.['width'] as string)) ink.width = r?.['width'] as WidthId;
    if (r?.['fond'] === 'quad' || r?.['fond'] === 'points') ink.fond = r['fond'];
  } catch {
    /* préférences illisibles : valeurs par défaut */
  }
}

export function saveInkPrefs(): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ color: ink.color, width: ink.width, fond: ink.fond }));
  } catch {
    /* stockage indisponible */
  }
}

function legacy(id: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(LEGACY_PREFIX + id) ?? 'null');
  } catch {
    return null;
  }
}

/** Annotations d'un cours (IndexedDB ; reprise de l'ancien stockage si besoin). */
export async function loadInk(id: string): Promise<InkData> {
  try {
    const row = await db().ink.get(id);
    if (row) return inkFromJSON(row.data);
    const old = legacy(id);
    if (old) {
      const d = inkFromJSON(old);
      await saveInk(id, d);
      localStorage.removeItem(LEGACY_PREFIX + id);
      return d;
    }
  } catch {
    /* base indisponible (navigation privée…) : on part de zéro */
  }
  return inkFromJSON(null);
}

const isEmpty = (d: InkData): boolean =>
  ![...d.anchors.values()].some((l) => l.length) &&
  ![...d.sheets.values()].some((s) => s.open || s.text) &&
  ![...(d.pics?.values() ?? [])].some((l) => l.length) &&
  d.pages === 1;

/** Enregistre ; renvoie un message d'erreur si l'enregistrement échoue. */
export async function saveInk(id: string, d: InkData): Promise<string> {
  try {
    if (isEmpty(d)) await db().ink.delete(id);
    else {
      await db().ink.put({ lessonId: id, data: inkToJSON(d), updatedAt: Date.now() });
      askPersist();
    }
    return '';
  } catch {
    return 'Enregistrement impossible (mémoire pleine ou navigation privée) : les dernières annotations sont perdues à la fermeture.';
  }
}
