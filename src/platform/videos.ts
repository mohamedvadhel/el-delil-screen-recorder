/**
 * Vidéos de l'application de bureau : écrites au fil de l'eau dans Vidéos/Studio Tableau par les
 * commandes Rust (src-tauri/src/videos.rs). Seuls des noms de fichiers traversent l'IPC ; les
 * octets passent en binaire brut, avec leur position (le MP4 réécrit son en-tête à la fin).
 */
import { invoke } from '@tauri-apps/api/core';

export interface DiskVideo {
  name: string;
  size: number;
  date: number;
  chapters: string;
}

/** Morceau écrit par Mediabunny (StreamTarget) ; MediaRecorder envoie des Blob, à la suite. */
type Chunk = Blob | Uint8Array | { type: 'write'; data: Uint8Array; position: number };

export interface DiskWriter {
  writable: WritableStream<Chunk>;
  size(): number;
  discard(): void;
}

export async function openWriter(name: string): Promise<DiskWriter> {
  const id = await invoke<number>('video_open', { name });
  let end = 0;
  let closed = false;
  const write = async (data: Uint8Array, position: number): Promise<void> => {
    end = await invoke<number>('video_write', data, {
      headers: { 'x-id': String(id), 'x-position': String(position) }
    });
  };
  const close = async (keep: boolean): Promise<void> => {
    if (closed) return;
    closed = true;
    await invoke('video_close', { id, keep });
  };
  const writable = new WritableStream<Chunk>({
    async write(c) {
      if (c instanceof Blob) await write(new Uint8Array(await c.arrayBuffer()), end);
      else if (c instanceof Uint8Array) await write(c, end);
      else await write(c.data, c.position);
    },
    close: () => close(true),
    abort: () => close(false)
  });
  return {
    writable,
    size: () => end,
    discard() {
      void writable.abort().catch(() => close(false).catch(() => undefined));
    }
  };
}

/** Contenu d'une vidéo (montage). */
export async function readVideo(name: string): Promise<Blob> {
  const bytes = await invoke<ArrayBuffer>('video_read', { name });
  return new Blob([bytes], { type: name.endsWith('.webm') ? 'video/webm' : 'video/mp4' });
}

export const saveChapters = (name: string, text: string): Promise<void> => invoke('video_chapters', { name, text });

export const listVideos = (): Promise<DiskVideo[]> => invoke<DiskVideo[]>('video_list');

export const removeVideo = (name: string): Promise<void> => invoke('video_remove', { name });

/** Montre la vidéo dans l'explorateur de fichiers. */
export const revealVideo = (name: string): Promise<void> => invoke('video_reveal', { name });

export const openVideosFolder = (): Promise<void> => invoke('videos_open_folder');
