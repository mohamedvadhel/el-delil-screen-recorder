import { DEFAULT_RHYTHM, sanitizeRhythm, type Rhythm } from '../engine/pauses';

export const SKINS = [
  { id: 'ardoise', name: 'Ardoise', bg: '#17231e', acc: '#f4d35e' },
  { id: 'vert', name: 'Tableau vert', bg: '#1f3a2c', acc: '#ffe08a' },
  { id: 'nuit', name: 'Nuit', bg: '#0f1626', acc: '#7cc4ff' },
  { id: 'blanc', name: 'Studio blanc', bg: '#fbfcfd', acc: '#1d3fbf' },
  { id: 'cahier', name: 'Cahier quadrillé', bg: '#f6f8fb', acc: '#c2185b' }
] as const;
export type SkinId = (typeof SKINS)[number]['id'];

export interface Prefs {
  rhythm: Rhythm;
  skin: SkinId;
  follow: boolean;
  fontScale: number;
}

const KEY = 'studio-tableau:prefs:v1';

function read(): Prefs {
  let raw: unknown;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    raw = null;
  }
  return sanitize(raw);
}

/** Valide des préférences (enregistrées ou importées d'une sauvegarde). */
export function sanitize(raw: unknown): Prefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const skin = SKINS.find((s) => s.id === r['skin'])?.id ?? 'ardoise';
  const fs = typeof r['fontScale'] === 'number' && Number.isFinite(r['fontScale']) ? r['fontScale'] : 1;
  return {
    rhythm: sanitizeRhythm(r['rhythm']),
    skin,
    follow: r['follow'] !== false,
    fontScale: Math.min(1.6, Math.max(0.75, fs))
  };
}

/** Préférences réactives, enregistrées dans ce navigateur (jamais envoyées ailleurs). */
export const prefs: Prefs = $state(read());

let timer: ReturnType<typeof setTimeout> | undefined;
export function savePrefs(): void {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify($state.snapshot(prefs)));
    } catch {
      /* stockage plein ou désactivé : les préférences restent valables pour la session */
    }
  }, 200);
}

/** Applique des préférences importées d'une sauvegarde. */
export function applyPrefs(raw: unknown): void {
  Object.assign(prefs, sanitize(raw));
  savePrefs();
}

export function resetRhythm(): void {
  prefs.rhythm = structuredClone(DEFAULT_RHYTHM);
  savePrefs();
}
