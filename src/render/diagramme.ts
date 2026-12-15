/** Rendu du bloc @diagramme (src/core/diagramme.ts) : Bode, portraits de phase, cycles P-V, E-pH. */
import type { Block, Diagnostic } from '../core';
import { parseDiagramme } from '../core/diagramme';
import { renderDiagItems } from './diagram';
import { h } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;

export function renderDiagramme(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseDiagramme(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Diagramme : ${diag[0]?.message ?? 'erreur'}`);
  return renderDiagItems(items, 'dgm-d');
}
