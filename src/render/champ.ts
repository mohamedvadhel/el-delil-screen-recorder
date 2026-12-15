/** Rendu du bloc @champ (src/core/champ.ts) : lignes de champ, équipotentielles, sources. */
import type { Block, Diagnostic } from '../core';
import { parseChamp } from '../core/champ';
import { renderDiagItems } from './diagram';
import { h } from './graph';

type Sci = Extract<Block, { t: 'sci' }>;

export function renderChamp(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseChamp(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Champ : ${diag[0]?.message ?? 'erreur'}`);
  return renderDiagItems(items, 'dgm-c');
}
