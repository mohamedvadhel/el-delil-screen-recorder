/* eslint-disable svelte/prefer-svelte-reactivity -- ensembles et dates locaux à une fonction, jamais réactifs */
import { MAX_SOURCE_LENGTH } from '../core';
import { inkToJSON, type InkJSON } from '../ink/model';
import { MAX_BACKUP_BYTES, lessonRow, makeBackup, readBackup, type LessonRow } from '../storage/backup';
import { fileBase, makeBundle, readBundle } from '../storage/bundle';
import { askPersist, db } from '../storage/db';
import suites from '../../lessons/suites-rattrapage-2026-ex1.tableau.md?raw';
import guide from '../../lessons/guide-demarrage.tableau.md?raw';
import { saveBlob } from './files';
import { PROGRAMME_7D, loadProgramme, programmeLesson } from './programme';
import { applyPrefs, prefs } from './prefs.svelte';
import { DESKTOP } from '../platform';

/**
 * Cours fournis avec l'application (toujours disponibles, non supprimables) : les deux exemples, puis les
 * cours du programme de 7e D, dont le texte n'est lu qu'à leur ouverture (`source` vide jusque-là).
 */
export const BUILTIN: readonly LessonRow[] = [
  lessonRow(suites, 0),
  lessonRow(guide, 0),
  ...PROGRAMME_7D.map(({ id, title, chapitre }) => ({ id, title, chapitre, source: '', updatedAt: 0 }))
];
const FIRST = BUILTIN[0] as LessonRow;
const LAST_KEY = 'studio-tableau:dernier-cours';

export const library = $state({
  /** Cours ajoutés par l'utilisateur (IndexedDB), du plus récent au plus ancien. */
  rows: [] as LessonRow[],
  current: FIRST as LessonRow,
  /** Message à afficher après une action (import, sauvegarde…). */
  notice: '',
  error: ''
});

export const isBuiltin = (id: string): boolean => BUILTIN.some((b) => b.id === id);

/** Tous les cours : ceux de l'utilisateur d'abord ; un cours importé remplace l'exemple de même identifiant. */
export function allLessons(): LessonRow[] {
  const mine = new Set(library.rows.map((r) => r.id));
  return [...library.rows, ...BUILTIN.filter((b) => !mine.has(b.id))];
}

function remember(id: string): void {
  try {
    localStorage.setItem(LAST_KEY, id);
  } catch {
    /* stockage indisponible */
  }
}

export function openLesson(id: string): void {
  const row = allLessons().find((r) => r.id === id);
  if (!row) return;
  library.current = row;
  remember(id);
  const p = row.source ? undefined : programmeLesson(id);
  if (p)
    loadProgramme(p).then(
      (source) => {
        // un autre cours a pu être ouvert pendant la lecture
        if (library.current.id === id && !library.current.source) library.current = { ...row, source };
      },
      (e: unknown) => {
        if (library.current.id === id) library.error = `${(e as Error).message} Vérifie la connexion et réessaie.`;
      }
    );
}

/** Charge la bibliothèque et rouvre le dernier cours. */
export async function initLibrary(): Promise<void> {
  try {
    const stored = (await db().lessons.orderBy('updatedAt').reverse().toArray()).filter(
      (r) => typeof r.source === 'string'
    );
    // Un cours importé pendant la lecture de la base est gardé (il n’y est peut-être pas encore écrit).
    const added = library.rows;
    library.rows = [...added, ...stored.filter((r) => !added.some((a) => a.id === r.id))];
  } catch {
    library.error =
      'Bibliothèque indisponible dans ce navigateur (navigation privée ?) : les cours importés ne seront pas gardés.';
  }
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_KEY);
  } catch {
    /* rien */
  }
  // rouvre le dernier cours (ou la version modifiée d'un exemple)
  openLesson(last && allLessons().some((r) => r.id === last) ? last : library.current.id);
}

async function store(row: LessonRow): Promise<void> {
  library.rows = [row, ...library.rows.filter((r) => r.id !== row.id)];
  try {
    await db().lessons.put($state.snapshot(row));
    askPersist();
  } catch {
    library.error = `« ${row.title} » est ouvert mais n’a pas pu être enregistré dans la bibliothèque.`;
  }
}

/** Taille maximale d'une archive .tableau.zip importée. */
const MAX_ZIP_BYTES = 40 * 1024 * 1024;

/**
 * Ajoute des fichiers .tableau.md ou .tableau.zip à la bibliothèque et ouvre le dernier.
 * Renvoie `true` si des annotations ont été importées (le calque doit les relire).
 */
export async function importFiles(files: readonly File[]): Promise<boolean> {
  library.error = '';
  library.notice = '';
  let last: LessonRow | null = null;
  let inked = false;
  const saves: Promise<void>[] = [];
  const refused: string[] = [];
  for (const f of files) {
    const name = f.name.replace(/(\.tableau)?\.(md|txt|zip)$/i, '');
    if (/\.zip$/i.test(f.name)) {
      if (f.size > MAX_ZIP_BYTES) {
        refused.push(`« ${f.name} » est trop volumineux (40 Mo au maximum)`);
        continue;
      }
      try {
        const b = await readBundle(new Uint8Array(await f.arrayBuffer()), name);
        last = b.lesson;
        await store(last);
        if (b.ink) {
          await db().ink.put({ lessonId: last.id, data: inkToJSON(b.ink), updatedAt: Date.now() });
          inked = true;
        }
      } catch (e) {
        refused.push(`« ${f.name} » : ${(e as Error).message.replace(/\.$/, '')}`);
      }
      continue;
    }
    if (f.size > MAX_SOURCE_LENGTH) {
      refused.push(`« ${f.name} » est trop volumineux (2 Mo au maximum)`);
      continue;
    }
    let text: string;
    try {
      text = await f.text();
    } catch {
      refused.push(`« ${f.name} » est illisible`);
      continue;
    }
    last = lessonRow(text, Date.now(), name);
    saves.push(store(last));
  }
  // le cours s'ouvre tout de suite ; l'écriture dans IndexedDB se termine ensuite
  if (last) openLesson(last.id);
  await Promise.all(saves);
  if (refused.length) library.error = refused.join(' ; ') + '.';
  else if (files.length > 1) library.notice = `${files.length} cours ajoutés à la bibliothèque.`;
  return inked;
}

/** « téléchargé(e) » dans le navigateur, « enregistré(e) » dans l'application de bureau. */
export const SAVED = DESKTOP ? 'enregistrée' : 'téléchargée';

/** Télécharge le cours ouvert avec ses annotations et brouillons (.tableau.zip). */
export async function exportBundle(ink: InkJSON | null): Promise<boolean> {
  const row = $state.snapshot(library.current);
  const bytes = makeBundle(row, ink);
  return (
    (await saveBlob(
      new Blob([bytes as BlobPart], { type: 'application/zip' }),
      `${fileBase(row.title)}.tableau.zip`
    )) !== null
  );
}

/** Télécharge un fichier produit à partir du cours ouvert (correction élève…). */
export async function downloadText(text: string, name: string, type: string): Promise<boolean> {
  return (await saveBlob(new Blob([text], { type }), name)) !== null;
}

export async function removeLesson(id: string): Promise<void> {
  if (!library.rows.some((r) => r.id === id)) return;
  library.rows = library.rows.filter((r) => r.id !== id);
  try {
    await db().transaction('rw', db().lessons, db().ink, async () => {
      await db().lessons.delete(id);
      await db().ink.delete(id);
    });
  } catch {
    library.error = 'Suppression impossible dans ce navigateur.';
  }
  if (library.current.id === id) openLesson(allLessons().find((r) => r.id === id)?.id ?? FIRST.id);
}

/** Télécharge une sauvegarde complète (.json) : cours, annotations, brouillons, réglages. */
export async function exportBackup(): Promise<void> {
  library.error = '';
  const ink = new Map<string, InkJSON>();
  try {
    for (const r of await db().ink.toArray()) ink.set(r.lessonId, r.data);
  } catch {
    /* pas d'annotations lisibles */
  }
  const backup = makeBackup($state.snapshot(library.rows), ink, $state.snapshot(prefs));
  const saved = await saveBlob(
    new Blob([JSON.stringify(backup)], { type: 'application/json' }),
    `studio-tableau-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
  );
  if (saved === null) return;
  library.notice = `Sauvegarde ${SAVED} : ${library.rows.length} cours, annotations de ${ink.size} cours.`;
}

/** Restaure une sauvegarde de l'application ou du prototype (les cours de même identifiant sont remplacés). */
export async function importBackup(file: File): Promise<boolean> {
  library.error = '';
  library.notice = '';
  if (file.size > MAX_BACKUP_BYTES) {
    library.error = `« ${file.name} » est trop volumineux (60 Mo au maximum).`;
    return false;
  }
  let data;
  try {
    data = readBackup(JSON.parse(await file.text()));
  } catch (e) {
    library.error =
      e instanceof SyntaxError ? `« ${file.name} » n’est pas un fichier JSON valide.` : (e as Error).message;
    return false;
  }
  for (const r of data.lessons)
    if (!isBuiltin(r.id) || r.source !== BUILTIN.find((b) => b.id === r.id)?.source) await store(r);
  try {
    await db().ink.bulkPut(
      [...data.ink].map(([lessonId, d]) => ({ lessonId, data: inkToJSON(d), updatedAt: Date.now() }))
    );
  } catch {
    library.error = 'Les annotations n’ont pas pu être enregistrées.';
  }
  if (data.prefs) applyPrefs(data.prefs);
  const what = data.format === 'prototype' ? 'Bibliothèque du prototype importée' : 'Sauvegarde restaurée';
  library.notice = `${what} : ${data.lessons.length} cours, annotations de ${data.ink.size} cours.`;
  const cur = library.current.id;
  openLesson(allLessons().some((r) => r.id === cur) ? cur : (data.lessons[0]?.id ?? FIRST.id));
  return true;
}

let editTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Texte du cours ouvert modifié dans l'éditeur. L'identifiant ne change pas pendant l'édition
 * (les annotations restent attachées) ; un exemple modifié devient un cours de l'utilisateur.
 */
export function updateSource(source: string): void {
  const row: LessonRow = { ...lessonRow(source, Date.now()), id: library.current.id };
  library.current = row;
  library.rows = [row, ...library.rows.filter((r) => r.id !== row.id)];
  clearTimeout(editTimer);
  editTimer = setTimeout(() => void store(row), 600);
}

/** Nouveau cours créé à partir d'un modèle (identifiant rendu unique). */
export async function createLesson(source: string): Promise<void> {
  const base = lessonRow(source, Date.now());
  const taken = new Set(allLessons().map((r) => r.id));
  let id = base.id;
  for (let n = 2; taken.has(id); n++) id = `${base.id} (${n})`;
  const row = { ...base, id };
  await store(row);
  openLesson(id);
}
