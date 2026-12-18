/**
 * Rendus chargés à la demande : les blocs riches (figures de géométrie, puis circuits, schémas…) ne pèsent
 * pas sur le démarrage. Avant d'afficher un cours, `ensureRenderers` charge ceux dont il a besoin ;
 * tant qu'un rendu n'est pas chargé, le bloc affiche une place réservée.
 */
import type { Block, Lesson, SciKind } from '../core';

type Kind = SciKind;
/** Chaque rendu ne reçoit que son type de bloc (dom.ts aiguille). */
type Render = (b: Block) => HTMLElement;

const loaders: Record<Kind, () => Promise<Render>> = {
  figure: () => import('./figure').then((m) => m.renderFigureBlock as unknown as Render),
  circuit: () => import('./circuit').then((m) => m.renderCircuit as unknown as Render),
  mecanique: () => import('./mecanique').then((m) => m.renderMecanique as unknown as Render),
  animation: () => import('./animation').then((m) => m.renderAnimation as unknown as Render),
  chimie: () => import('./chimie').then((m) => m.renderChimie as unknown as Render),
  genetique: () => import('./genetique').then((m) => m.renderGenetique as unknown as Render),
  onde: () => import('./onde').then((m) => m.renderOnde as unknown as Render),
  schema: () => import('./schema').then((m) => m.renderSchema as unknown as Render),
  scene3d: () => import('./scene3d').then((m) => m.renderScene3d as unknown as Render),
  diagramme: () => import('./diagramme').then((m) => m.renderDiagramme as unknown as Render),
  champ: () => import('./champ').then((m) => m.renderChamp as unknown as Render)
};
const ready = new Map<Kind, Render>();

/** Rendu chargé pour ce type de bloc, s'il l'est déjà. */
export function lazyRender(t: Kind): Render | undefined {
  return ready.get(t);
}

/** Types de blocs à rendu différé présents dans le cours. */
export function lazyKinds(lesson: Lesson): Kind[] {
  const out = new Set<Kind>();
  const scan = (blocks: readonly Block[]): void => {
    for (const b of blocks) {
      if (b.t === 'sci') out.add(b.kind);
    }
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
