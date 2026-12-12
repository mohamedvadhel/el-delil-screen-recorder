/**
 * Qualités d'enregistrement, réglées pour un tableau : surtout du texte et des formules sur un
 * fond uni, qui changent peu d'une image à l'autre. TypeScript pur (sans DOM).
 *
 * Les débits visés sont bien plus bas que ceux d'une vidéo filmée : l'encodeur H.264 n'a presque
 * rien à transmettre quand l'image ne bouge pas, et l'indice « text » lui demande de garder le texte
 * net plutôt que fluide. Les encodeurs matériels (Windows, Mac) tendent à remplir le débit visé :
 * c'est donc lui qui fixe la taille du fichier.
 */

export type Quality = '360p' | '480p' | '720p' | '1080p';

export interface QualitySpec {
  width: number;
  height: number;
  /** Débit vidéo visé (bits/s), variable. */
  bitrate: number;
  /** Débit du micro (bits/s). */
  audio: number;
  /** Usage conseillé, affiché sous le choix. */
  hint: string;
}

export const QUALITIES: Record<Quality, QualitySpec> = {
  '360p': { width: 640, height: 360, bitrate: 300_000, audio: 64_000, hint: 'très léger, lisible sur téléphone' },
  '480p': { width: 854, height: 480, bitrate: 500_000, audio: 64_000, hint: 'léger, pour WhatsApp ou Drive' },
  '720p': { width: 1280, height: 720, bitrate: 900_000, audio: 96_000, hint: 'net, bon choix pour YouTube' },
  '1080p': { width: 1920, height: 1080, bitrate: 1_800_000, audio: 96_000, hint: 'le plus net, fichiers plus lourds' }
};

export const QUALITY_ORDER: readonly Quality[] = ['360p', '480p', '720p', '1080p'];

/** Qualité proposée par défaut : nette sur YouTube sans fichiers énormes. */
export const DEFAULT_QUALITY: Quality = '720p';

/**
 * Une image clé toutes les 5 s : chaque image clé est une image complète, coûteuse ; un tableau
 * immobile n'en a pas besoin souvent (2 s par défaut). YouTube et les lecteurs avancent quand même
 * à la seconde près.
 */
export const KEYFRAME_SECONDS = 5;

export const isQuality = (v: unknown): v is Quality => typeof v === 'string' && v in QUALITIES;

/** Taille maximale d'une minute de vidéo (Mo), micro compris : le débit visé est un plafond moyen. */
export function megabytesPerMinute(q: Quality, mic: boolean): number {
  const s = QUALITIES[q];
  return ((s.bitrate + (mic ? s.audio : 0)) * 60) / 8 / 1_000_000;
}
