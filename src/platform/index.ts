/**
 * Plateforme d'exécution : navigateur (PWA) ou application de bureau (Tauri).
 *
 * `DESKTOP` est une constante de build (`vite --mode desktop`) : dans la version web, tout le
 * code propre au bureau disparaît du paquet (aucun octet de plus au démarrage).
 */
export const DESKTOP: boolean = import.meta.env.MODE === 'desktop';

export type DesktopApi = typeof import('./desktop');

let api: Promise<DesktopApi> | null = null;

/** Module du bureau, chargé à la demande ; `null` dans le navigateur. */
export function desktop(): Promise<DesktopApi> | null {
  if (!DESKTOP) return null;
  api ??= import('./desktop');
  return api;
}

export type DiskVideosApi = typeof import('./videos');

let videos: Promise<DiskVideosApi> | null = null;

/** Vidéos écrites sur le disque (bureau), chargées à la demande ; `null` dans le navigateur. */
export function diskVideos(): Promise<DiskVideosApi> | null {
  if (!DESKTOP) return null;
  videos ??= import('./videos');
  return videos;
}
