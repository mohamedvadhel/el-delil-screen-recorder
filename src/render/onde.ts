/** Rendu du bloc @onde (src/core/onde.ts) : un schéma par élément, résultats calculés écrits dessous. */
import type { Block, Diagnostic } from '../core';
import { parseOnde } from '../core/onde';
import { h, tex } from './graph';
import { renderScene } from './scene';

type Sci = Extract<Block, { t: 'sci' }>;

const ARIA: Record<string, string> = {
  corde: 'Onde progressive le long d’une corde',
  cuve: 'Cuve à ondes vue de dessus',
  diffraction: 'Diffraction de la lumière par une fente',
  prisme: 'Dispersion de la lumière blanche par un prisme',
  refraction: 'Réfraction de la lumière',
  lentille: 'Construction de l’image par une lentille mince'
};

export function renderOnde(b: Sci): HTMLElement {
  const diag: Diagnostic[] = [];
  const items = parseOnde(b.body, b.line, diag);
  if (!items) return h('div', 'err bk', `Onde : ${diag[0]?.message ?? 'erreur'}`);
  const box = h('div', 'ond');
  for (const it of items) {
    if (it.t === 'pause') box.append(h('i', 'pz'));
    else if (it.t === 'scene') box.append(renderScene(it.items, ARIA[it.kind] ?? 'Schéma', `ond-${it.kind}`));
    else {
      const p = h('p', 'ond-n bk');
      p.append(tex(it.tex, 'gu'));
      box.append(p);
    }
  }
  return box;
}
