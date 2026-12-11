/** Analyse des cours hors du fil principal : l'éditeur reste fluide pendant la frappe. */
import { parseLesson, type Diagnostic } from '../core';

export interface ParseRequest {
  id: number;
  source: string;
}
export interface ParseResponse {
  id: number;
  diagnostics: Diagnostic[];
  steps: { line: number }[];
}

self.onmessage = (e: MessageEvent<ParseRequest>): void => {
  const { id, source } = e.data;
  const L = parseLesson(source);
  const res: ParseResponse = { id, diagnostics: L.diagnostics, steps: L.steps.map((s) => ({ line: s.line })) };
  self.postMessage(res);
};
