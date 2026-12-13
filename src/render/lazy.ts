/**
 * Rendus chargés à la demande : les blocs riches (figures de géométrie, puis circuits, schémas…) ne pèsent
 * pas sur le démarrage. Avant d'afficher un cours, `ensureRenderers` charge ceux dont il a besoin ;
 * tant qu'un rendu n'est pas chargé, le bloc affiche une place réservée.
 */
import type { Block, Lesson } from '../core';

type Kind = 'figure';
type Render = (b: Block) => HTMLElement;

const loaders: Record<Kind, () => Promise<Render>> = {
  figure: () => import('./figure').then((m) => m.renderFigure as Render)
};
const ready = new Map<Kind, Render>();

const isLazy = (t: string): t is Kind => t in loaders;

/** Rendu chargé pour ce type de bloc, s'il l'est déjà. */
export function lazyRender(t: Kind): Render | undefined {
  return ready.get(t);
}

/** Types de blocs à rendu différé présents dans le cours. */
export function lazyKinds(lesson: Lesson): Kind[] {
  const out = new Set<Kind>();
  const scan = (blocks: readonly Block[]): void => {
    for (const b of blocks) if (isLazy(b.t)) out.add(b.t);
  };
  if (lesson.enonce) scan(lesson.enonce.blocks);
  for (const s of lesson.steps) scan(s.blocks);
  return [...out];
}

/** Charge les rendus dont le cours a besoin ; renvoie true si quelque chose vient d'être chargé. */
export async function ensureRenderers(lesson: Lesson): Promise<boolean> {
  const missing = lazyKinds(lesson).filter((k) => !ready.has(k));
  await Promise.all(missing.map(async (k) => ready.set(k, await loaders[k]())));
  return missing.length > 0;
}
