/**
 * Enregistrer un fichier produit par l'application : téléchargement dans le navigateur,
 * boîte « Enregistrer sous » dans l'application de bureau.
 */
import { desktop } from '../platform';

/** Chemin choisi (bureau), nom du fichier (navigateur), ou `null` si l'utilisateur a annulé. */
export async function saveBlob(blob: Blob, name: string): Promise<string | null> {
  const d = desktop();
  if (d) return (await d).saveBlob(blob, name);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}

/** Nom de fichier d'un cours : caractères interdits par Windows remplacés. */
export const lessonFileName = (title: string): string =>
  `${(title || 'cours').replace(/[\\/:*?"<>|]+/g, '-')}.tableau.md`;
