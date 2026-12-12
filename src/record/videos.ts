/**
 * Vidéos enregistrées : stockage privé du navigateur (OPFS, dossier « videos »), avec à côté
 * le fichier des chapitres. Sans OPFS en écriture (anciens Safari), la vidéo reste en mémoire
 * le temps de la séance et se télécharge aussitôt. Dans l'application de bureau, les vidéos sont
 * de vrais fichiers, dans Vidéos/Studio Tableau (src/platform/videos.ts).
 */
import { diskVideos } from '../platform';
import type { Mark } from './chapters';

const STEPS_KEY = 'studio-tableau:etapes:';

/** Repères gardés dans le stockage local (quelques centaines d'octets par vidéo). */
export function saveSteps(name: string, data: StepsData): void {
  try {
    localStorage.setItem(STEPS_KEY + name, JSON.stringify(data));
  } catch {
    /* stockage plein ou indisponible : la vidéo reste utilisable, sans « refaire une étape » */
  }
}

export function loadSteps(name: string): StepsData | undefined {
  try {
    const raw = localStorage.getItem(STEPS_KEY + name);
    const d = raw ? (JSON.parse(raw) as StepsData) : undefined;
    return d && typeof d.ms === 'number' && Array.isArray(d.marks) ? d : undefined;
  } catch {
    return undefined;
  }
}

/** Stockage sur disque de l'application de bureau ; `null` dans le navigateur (et hors du paquet web). */
export const disk = diskVideos;

/** Repères précis des étapes d'une vidéo (pour couper ou refaire une étape). */
export interface StepsData {
  /** Durée (ms). */
  ms: number;
  marks: Mark[];
}

export interface VideoInfo {
  name: string;
  /** Repères des étapes, si la vidéo a été enregistrée par cette version de l'application. */
  steps?: StepsData;
  size: number;
  /** Durée connue (vidéos de la séance). */
  ms?: number;
  chapters: string;
  date: number;
}

export interface VideoFile {
  name: string;
  /** Flux d'écriture dans OPFS (null : vidéo gardée en mémoire). */
  writable: WritableStream | null;
  /** Vidéo en mémoire, quand OPFS n'est pas disponible. */
  blob?: Blob;
  size(): Promise<number>;
  /** Abandon (repli vers un autre moteur) : supprime le fichier commencé. */
  discard(): void;
  /** Fin de l'enregistrement : la vidéo rejoint la liste. */
  register(ms: number, chapters: string): void;
}

const DIR = 'videos';
const CHAPTERS = '.chapitres.txt';
/** Vidéos de la séance (durée connue, ou vidéos en mémoire). */
const session = new Map<string, { ms: number; chapters: string; blob?: Blob; date: number }>();

async function dir(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(DIR, { create: true });
  } catch {
    return null;
  }
}

export async function openVideoFile(name: string): Promise<VideoFile> {
  const desk = disk();
  if (desk) {
    const w = await (await desk).openWriter(name);
    return {
      name,
      writable: w.writable as WritableStream,
      size: () => Promise.resolve(w.size()),
      discard: w.discard,
      register(ms, chapters) {
        session.set(name, { ms, chapters, date: Date.now() });
      }
    };
  }
  const d = await dir();
  let handle: FileSystemFileHandle | null = null;
  let writable: WritableStream | null;
  try {
    handle = (await d?.getFileHandle(name, { create: true })) ?? null;
    const h = handle as
      (FileSystemFileHandle & { createWritable?: () => Promise<FileSystemWritableFileStream> }) | null;
    writable = (await h?.createWritable?.()) ?? null;
  } catch {
    writable = null;
  }
  if (!writable && handle) void d?.removeEntry(name).catch(() => undefined);
  const f: VideoFile = {
    name,
    writable,
    async size() {
      if (f.blob) return f.blob.size;
      try {
        return (await handle?.getFile())?.size ?? 0;
      } catch {
        return 0;
      }
    },
    discard() {
      void f.writable?.abort().catch(() => undefined);
      if (handle) void d?.removeEntry(name).catch(() => undefined);
    },
    register(ms, chapters) {
      session.set(name, { ms, chapters, date: Date.now(), ...(f.blob ? { blob: f.blob } : {}) });
    }
  };
  return f;
}

export async function saveChapters(name: string, text: string): Promise<void> {
  if (!text) return;
  try {
    const desk = disk();
    if (desk) return await (await desk).saveChapters(name, text);
    const d = await dir();
    const h = (await d?.getFileHandle(name + CHAPTERS, { create: true })) as
      (FileSystemFileHandle & { createWritable?: () => Promise<FileSystemWritableFileStream> }) | undefined;
    const w = await h?.createWritable?.();
    if (!w) return;
    await w.write(text);
    await w.close();
  } catch {
    /* les chapitres restent visibles pendant la séance */
  }
}

/** Liste des vidéos, de la plus récente à la plus ancienne. */
export async function listVideos(): Promise<VideoInfo[]> {
  const out = new Map<string, VideoInfo>();
  const desk = disk();
  if (desk) {
    try {
      for (const v of await (await desk).listVideos()) out.set(v.name, v);
    } catch {
      /* dossier illisible */
    }
  }
  const d = desk ? null : await dir();
  if (d) {
    try {
      const entries = (d as unknown as { values(): AsyncIterable<FileSystemHandle> }).values();
      const texts = new Map<string, FileSystemFileHandle>();
      for await (const h of entries) {
        if (h.kind !== 'file') continue;
        if (h.name.endsWith(CHAPTERS)) texts.set(h.name.slice(0, -CHAPTERS.length), h as FileSystemFileHandle);
        else {
          const file = await (h as FileSystemFileHandle).getFile();
          out.set(h.name, { name: h.name, size: file.size, chapters: '', date: file.lastModified });
        }
      }
      for (const [name, h] of texts) {
        const v = out.get(name);
        if (v) v.chapters = await (await h.getFile()).text();
      }
    } catch {
      /* dossier illisible */
    }
  }
  for (const [name, s] of session) {
    const v = out.get(name);
    if (v) {
      v.ms = s.ms;
      v.chapters ||= s.chapters;
    } else if (s.blob) out.set(name, { name, size: s.blob.size, ms: s.ms, chapters: s.chapters, date: s.date });
  }
  return [...out.values()]
    .filter((v) => v.size > 0)
    .map((v) => {
      const steps = loadSteps(v.name);
      return steps ? { ...v, steps } : v;
    })
    .sort((a, b) => b.date - a.date);
}

/** Fichier d'une vidéo, pour la télécharger. */
export async function videoBlob(name: string): Promise<Blob | null> {
  const s = session.get(name)?.blob;
  if (s) return s;
  try {
    const desk = disk();
    if (desk) return await (await desk).readVideo(name);
    return (await (await dir())?.getFileHandle(name))?.getFile() ?? null;
  } catch {
    return null;
  }
}

export async function removeVideo(name: string): Promise<void> {
  session.delete(name);
  try {
    localStorage.removeItem(STEPS_KEY + name);
  } catch {
    /* rien à nettoyer */
  }
  const desk = disk();
  if (desk) return (await desk).removeVideo(name);
  const d = await dir();
  for (const n of [name, name + CHAPTERS]) await d?.removeEntry(n).catch(() => undefined);
}
