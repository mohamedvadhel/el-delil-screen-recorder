/** Rendu d'un schéma de mécanique (bloc @mecanique), calculé par src/core/mecanique.ts. */
import type { Block, Diagnostic } from '../core';
import { parseMecanique } from '../core/mecanique';
import { h } from './graph';
import { renderScene } from './scene';

type Sci = Extract<Block, { t: 'sci' }>;

export function renderMecanique(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const m = parseMecanique(b.body, b.line, diag);
  if (!m) return h('div', 'err bk', `Mécanique : ${diag[0]?.message ?? 'erreur'}`);
  return renderScene(m.items, 'Schéma de mécanique', 'meca');
}
