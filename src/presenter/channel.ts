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
}

/** Commandes du présentateur : écriture, puis enregistrement (invisibles dans la vidéo). */
export type BoardCmd = 'primary' | 'back' | 'pause' | 'finish' | 'rec-pause' | 'rec-stop';
export type ToBoard = { type: 'hello' } | { type: 'cmd'; cmd: BoardCmd };
export type ToPresenter = { type: 'state'; state: PresenterState };

export const isPresenter = (search: string): boolean => new URLSearchParams(search).has('presentateur');

/** Ouvre la fenêtre présentateur (à placer sur le second écran). */
export function openPresenter(): Window | null {
  return window.open(`${location.pathname}?presentateur`, 'studio-presentateur', 'popup,width=960,height=640');
}
