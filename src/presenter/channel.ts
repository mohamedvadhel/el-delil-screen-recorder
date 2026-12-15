/**
 * Fenêtre présentateur : échange avec le tableau par BroadcastChannel (même appareil, même origine).
 * Le présentateur voit l'étape en cours, les notes privées du professeur, l'étape suivante et le chrono,
 * et peut piloter l'écriture. Rien ne passe par le réseau.
 */

export const CHANNEL = 'studio-tableau:presentateur';

export interface StepInfo {
  big: string;
  title: string;
  /** Notes privées « > prof: … » de l'étape. */
  notes: string[];
}

import type { AnimCmd, AnimState } from '../core/anim';

export type { AnimCmd, AnimState };

export interface PresenterState {
  lesson: string;
  step: number;
  total: number;
  status: string;
  current: StepInfo | null;
  next: StepInfo | null;
  /** Durée de l'enregistrement en cours (ms), ou null. */
  recording: number | null;
  /** Enregistrement en pause. */
  recPaused: boolean;
  /** Images de rappel (miniatures légères) et rappel affiché. */
  recalls: RecallInfo[];
  recall: string | null;
  /** Animation de l'étape affichée, pilotable depuis le présentateur. */
  anim: AnimState | null;
}

export interface RecallInfo {
  anchor: string;
  /** Miniature JPEG en data URL (quelques Ko), pas l'image entière. */
  thumb: string;
}

export type RecallPlace = 'gauche' | 'centre' | 'droite';

/** Commandes du présentateur : écriture, puis enregistrement (invisibles dans la vidéo). */
export type BoardCmd = 'primary' | 'back' | 'pause' | 'finish' | 'center' | 'rec-pause' | 'rec-stop';
export type ToBoard =
  | { type: 'hello' }
  | { type: 'cmd'; cmd: BoardCmd }
  /** Affiche un rappel (null : masque celui qui est affiché). */
  | { type: 'recall'; anchor: string | null }
  | { type: 'recall-place'; where: RecallPlace }
  | { type: 'anim'; cmd: AnimCmd };
export type ToPresenter = { type: 'state'; state: PresenterState };

export const isPresenter = (search: string): boolean => new URLSearchParams(search).has('presentateur');

/** Ouvre la fenêtre présentateur (à placer sur le second écran). */
export function openPresenter(): Window | null {
  return window.open(`${location.pathname}?presentateur`, 'studio-presentateur', 'popup,width=960,height=640');
}
