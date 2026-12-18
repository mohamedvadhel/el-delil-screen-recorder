/**
 * Fonctions propres à l'application de bureau (Tauri). Chargé seulement dans cette version.
 *
 * Les droits sont limités côté Rust (src-tauri/capabilities) : lecture et écriture des seuls
 * fichiers choisis dans une boîte de dialogue ou reçus au lancement ; les vidéos passent par
 * les commandes de l'application (./videos.ts), qui n'écrivent que dans Vidéos/Studio Tableau.
 */
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { basename } from '@tauri-apps/api/path';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile } from '@tauri-apps/plugin-fs';
import { WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { availableMonitors, currentMonitor } from '@tauri-apps/api/window';
import { isMenuCommand, type MenuCommand } from './menu';

/** Types de fichiers proposés dans les boîtes de dialogue. */
const LESSONS = [
  { name: 'Cours Studio Tableau', extensions: ['md', 'zip', 'txt'] },
  { name: 'Tous les fichiers', extensions: ['*'] }
];

const filterFor = (name: string): { name: string; extensions: string[] }[] => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  const label: Record<string, string> = {
    md: 'Cours (.tableau.md)',
    zip: 'Archive (.zip)',
    html: 'Page web (.html)',
    json: 'Sauvegarde (.json)',
    mp4: 'Vidéo MP4',
    webm: 'Vidéo WebM'
  };
  return ext ? [{ name: label[ext] ?? ext.toUpperCase(), extensions: [ext] }] : [];
};

const MIME: Record<string, string> = {
  md: 'text/markdown',
  txt: 'text/plain',
  zip: 'application/zip',
  json: 'application/json'
};

/** Lit des fichiers du disque comme des `File` du navigateur (même chemin d'import que le web). */
export async function readFiles(paths: readonly string[]): Promise<File[]> {
  return Promise.all(
    paths.map(async (p) => {
      const name = await basename(p);
      const ext = name.split('.').pop()?.toLowerCase() ?? '';
      return new File([(await readFile(p)) as BlobPart], name, { type: MIME[ext] ?? '' });
    })
  );
}

/** Boîte « Ouvrir » : cours .md, .txt ou .zip. Liste vide si annulée. */
export async function pickLessonFiles(): Promise<File[]> {
  const picked = await open({ multiple: true, directory: false, filters: LESSONS, title: 'Ouvrir des cours' });
  if (!picked) return [];
  return readFiles(Array.isArray(picked) ? picked : [picked]);
}

/** Boîte « Enregistrer sous » puis écriture. Chemin du fichier, ou `null` si annulée. */
export async function saveBlob(blob: Blob, name: string): Promise<string | null> {
  const path = await save({ defaultPath: name, filters: filterFor(name), title: 'Enregistrer sous' });
  if (!path) return null;
  await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
  return path;
}

export { openVideosFolder } from './videos';

/**
 * Fenêtre présentateur : une vraie fenêtre de l'application, placée sur le second écran s'il y
 * en a un (la position est ensuite mémorisée). Elle reçoit l'état du tableau par BroadcastChannel,
 * comme dans le navigateur.
 */
export async function openPresenterWindow(): Promise<void> {
  const open = await WebviewWindow.getByLabel('presenter');
  if (open) {
    await open.unminimize();
    await open.setFocus();
    return;
  }
  const [all, here] = await Promise.all([availableMonitors(), currentMonitor()]);
  const other = all.find((m) => m.name !== here?.name);
  const place = other
    ? {
        x: other.position.x / other.scaleFactor + 40,
        y: other.position.y / other.scaleFactor + 40
      }
    : { center: true };
  new WebviewWindow('presenter', {
    url: 'index.html?presentateur',
    title: 'Présentateur · Studio Tableau',
    width: 960,
    height: 640,
    minWidth: 520,
    minHeight: 420,
    ...place
  });
}

interface Handlers {
  /** Commande choisie dans le menu natif. */
  menu: (id: MenuCommand) => void;
  /** Cours reçus au lancement ou par double-clic pendant que l'application tourne. */
  open: (files: File[]) => void | Promise<void>;
}

/** Branche le menu natif et l'ouverture de fichiers ; ouvre ceux reçus au lancement. */
export async function connect(h: Handlers): Promise<() => void> {
  const offMenu = await listen<string>('menu', (e) => {
    if (isMenuCommand(e.payload)) h.menu(e.payload);
  });
  const offFiles = await listen<string[]>('open-files', async (e) => {
    if (e.payload.length) await h.open(await readFiles(e.payload));
  });
  const first = await invoke<string[]>('take_opened_files');
  if (first.length) await h.open(await readFiles(first));
  return () => {
    offMenu();
    offFiles();
  };
}

export const startCompanion = () => invoke<null>('start_companion');
export const companionFrame = () => invoke<string>('companion_frame');
