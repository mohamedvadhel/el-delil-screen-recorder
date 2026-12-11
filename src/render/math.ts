import katex, { type KatexOptions } from 'katex';

/**
 * Rendu KaTeX avec cache. Les options limitent ce qu'un fichier de cours peut demander :
 * seule la commande interne \htmlClass (marqueur de pause) est autorisée parmi les commandes « de confiance ».
 */
const OPTIONS: KatexOptions = {
  throwOnError: false,
  strict: 'ignore',
  trust: (ctx) => ctx.command === '\\htmlClass' && ctx.class === 'pz',
  maxSize: 20,
  maxExpand: 500,
  macros: {
    '\\pause': '\\htmlClass{pz}{}',
    '\\R': '\\mathbb{R}',
    '\\N': '\\mathbb{N}',
    '\\Z': '\\mathbb{Z}',
    '\\Q': '\\mathbb{Q}',
    '\\C': '\\mathbb{C}'
  }
};

const MAX_ENTRIES = 2000;
const cache = new Map<string, string>();

/** HTML produit par KaTeX pour une formule (en ligne, ou centrée en style « display »). */
export function texToHtml(tex: string, display = false): string {
  const key = (display ? 'D' : 'I') + tex;
  const hit = cache.get(key);
  if (hit !== undefined) {
    // rafraîchit l'entrée (politique LRU simple)
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  // une macro trop gourmande lève une erreur même avec throwOnError: false
  let html: string;
  try {
    html = katex.renderToString((display ? '\\displaystyle ' : '') + tex, {
      ...OPTIONS,
      macros: { ...OPTIONS.macros }
    });
  } catch {
    html = '';
  }
  cache.set(key, html);
  if (cache.size > MAX_ENTRIES) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  return html;
}

export function clearMathCache(): void {
  cache.clear();
}

export const mathCacheSize = (): number => cache.size;
