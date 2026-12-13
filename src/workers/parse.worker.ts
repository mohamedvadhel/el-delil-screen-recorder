/** Analyse des cours hors du fil principal : l'éditeur reste fluide pendant la frappe. */
import { parseLesson, type Block, type Diagnostic } from '../core';

export interface ParseRequest {
  id: number;
  source: string;
}
export interface ParseResponse {
  id: number;
  diagnostics: Diagnostic[];
  steps: { line: number }[];
  /**
   * Blocs de sciences (@circuit…) : l'éditeur les vérifie lui-même avec l'analyse chargée à la demande,
   * partagée avec leur rendu, plutôt que d'en copier le code dans ce worker.
   */
  sci: Extract<Block, { t: 'sci' }>[];
}

self.onmessage = (e: MessageEvent<ParseRequest>): void => {
  const { id, source } = e.data;
  const L = parseLesson(source);
  const sci = [...(L.enonce?.blocks ?? []), ...L.steps.flatMap((s) => s.blocks)].filter(
    (b): b is Extract<Block, { t: 'sci' }> => b.t === 'sci'
  );
  const res: ParseResponse = { id, diagnostics: L.diagnostics, steps: L.steps.map((s) => ({ line: s.line })), sci };
  self.postMessage(res);
};
