/**
 * Diagnostics des blocs de sciences (@circuit…). Leur analyse ne fait pas partie du démarrage :
 * l'éditeur la charge quand le cours contient un tel bloc (le worker d'analyse lui transmet leur corps),
 * le tableau au moment du rendu.
 */
import { parseCircuit } from './circuit';
import { parseFigure } from './figure';
import { parseMecanique } from './mecanique';
import { parseAnimation } from './anim';
import type { Block, Diagnostic, Lesson } from './types';

type Sci = Extract<Block, { t: 'sci' }>;

/** Erreurs d'un bloc de sciences. */
export function checkSci(b: Sci, diag: Diagnostic[]): void {
  const parse = { figure: parseFigure, circuit: parseCircuit, mecanique: parseMecanique, animation: parseAnimation }[
    b.kind
  ];
  parse(b.body, b.line, diag);
}

/** Erreurs de tous les blocs de sciences du cours, ajoutées à ses diagnostics. */
export function sciDiagnostics(lesson: Lesson): Diagnostic[] {
  const diag: Diagnostic[] = [];
  const scan = (blocks: readonly Block[]): void => {
    for (const b of blocks) if (b.t === 'sci') checkSci(b, diag);
  };
  if (lesson.enonce) scan(lesson.enonce.blocks);
  for (const s of lesson.steps) scan(s.blocks);
  return diag;
}
