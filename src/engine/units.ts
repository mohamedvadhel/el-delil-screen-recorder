import { PUNCTUATION, SIGN_KEY, type PauseKey, type Rhythm } from './pauses';
import type { GateMode, Item } from './timeline';

/**
 * Prépare le corps d'une étape pour l'écriture animée :
 * - découpe le texte en lettres et les formules KaTeX en glyphes, dans l'ordre où on les écrirait à la main
 *   (numérateur avant dénominateur, exposant avant indice) ;
 * - masque chaque unité (classe .h) et chaque bloc (.pend) ;
 * - insère les pauses demandées par le rythme (ponctuation, signes, structure, @pause).
 * Renvoie les éléments de la timeline et, pour chaque unité, l'élément DOM à révéler.
 */

export interface Unit {
  el: Element;
  /** Bloc (.bk) à afficher quand l'unité apparaît. */
  blk: Element | null;
}

export interface Prepared {
  items: Item[];
  /** units[i] est défini pour chaque item de type « unit ». */
  units: (Unit | null)[];
}

const LINE_CLASSES = ['frac-line', 'hline', 'rule', 'overline-line', 'underline-line', 'sqrt-line'];
const RANK: Record<GateMode, number> = { court: 1, long: 2, stop: 3 };

type Raw = { unit: Unit; w: number } | { gate: GateMode; label: string } | { br: true };

export function prepare(root: HTMLElement, r: Rhythm): Prepared {
  const seq: Raw[] = [];
  const gate = (key: PauseKey | null, label: string, force?: GateMode): void => {
    const mode = force ?? (key ? r.pauses[key] : 'aucun');
    if (mode !== 'aucun') seq.push({ gate: mode, label });
  };
  const add = (el: Element, w: number): void => {
    el.classList.add('u', 'h');
    seq.push({ unit: { el, blk: el.closest('.bk') }, w });
  };

  const walkMath = (el: Element, display: boolean): void => {
    const cl = el.classList;
    if (cl.contains('pz')) return gate(null, '', 'stop');
    if (el.tagName.toLowerCase() === 'svg' || LINE_CLASSES.some((c) => cl.contains(c))) return add(el, 2 / r.mathK);
    let rel: { k: PauseKey; t: string } | null = null;
    if (cl.contains('mrel') && (display || r.inline) && !el.closest('.msupsub, .op-limits')) {
      const t = (el.textContent ?? '').replace(/\s/g, '');
      const k = SIGN_KEY[t];
      if (k) rel = { k, t };
    }
    if (rel && r.pos === 'avant') gate(rel.k, `avant « ${rel.t} »`);
    const kids = [...el.children];
    if (!kids.length) {
      if ((el.textContent ?? '').replace(/[\s\u200b]/g, '')) add(el, (display ? 2.2 : 1.6) / r.mathK);
    } else {
      // dans une pile verticale KaTeX, l'élément le plus haut (top le plus négatif) s'écrit en premier
      if (cl.contains('vlist'))
        kids.sort(
          (a, b) => (parseFloat((a as HTMLElement).style.top) || 0) - (parseFloat((b as HTMLElement).style.top) || 0)
        );
      for (const k of kids) walkMath(k, display);
    }
    if (rel && r.pos === 'apres') gate(rel.k, `après « ${rel.t} »`);
  };

  const walk = (n: Node): void => {
    if (n.nodeType === Node.TEXT_NODE) {
      const chars = [...(n.nodeValue ?? '')];
      if (!chars.length) return;
      const frag = document.createDocumentFragment();
      const blk = n.parentElement?.closest('.bk') ?? null;
      chars.forEach((ch, k) => {
        const sp = document.createElement('span');
        sp.textContent = ch;
        sp.className = 'u h';
        frag.append(sp);
        seq.push({ unit: { el: sp, blk }, w: /\s/.test(ch) ? 0.3 : 1 });
        const next = chars[k + 1];
        if (PUNCTUATION.has(ch) && (next === undefined || /\s/.test(next))) {
          const key = SIGN_KEY[ch];
          if (key) gate(key, `après « ${ch} »`);
        }
      });
      (n as ChildNode).replaceWith(frag);
      return;
    }
    if (!(n instanceof Element)) return;
    const cl = n.classList;
    // Les commandes du professeur ne font pas partie du texte à écrire.
    if (cl.contains('anim-ui')) return;
    if (cl.contains('pz')) return gate(null, '', 'stop');
    // unité graphique (case de tableau, flèche, trait de courbe) : apparaît d'un coup
    if (cl.contains('gu')) return add(n, (cl.contains('draw') ? 14 : 3) / r.gfxK);
    if (cl.contains('katex')) {
      const html = n.querySelector('.katex-html');
      if (html) walkMath(html, !!n.closest('.dm'));
      return;
    }
    if (cl.contains('err') || cl.contains('todo') || cl.contains('blank')) return add(n, 3);
    if (n.tagName === 'BR') {
      seq.push({ br: true });
      return;
    }
    for (const c of [...n.childNodes]) walk(c);
  };

  walk(root);
  for (const b of root.querySelectorAll('.bk')) b.classList.add('pend');

  // pauses de structure : nouveau bloc, retour à la ligne
  const kindOf = (b: Element): PauseKey =>
    b.tagName === 'LI'
      ? 'liste'
      : b.classList.contains('row')
        ? b.previousElementSibling
          ? 'ligne'
          : 'formule'
        : b.classList.contains('todo') || b.classList.contains('cv')
          ? 'figure'
          : b.classList.contains('tvr')
            ? b.previousElementSibling
              ? 'tableau'
              : 'figure'
            : 'para';
  const withStructure: Raw[] = [];
  let last: Element | null | undefined;
  for (const it of seq) {
    if ('br' in it) {
      const m = r.pauses.para;
      if (m !== 'aucun') withStructure.push({ gate: m, label: 'fin de ligne' });
      continue;
    }
    if ('unit' in it && it.unit.blk !== last) {
      if (last !== undefined && it.unit.blk) {
        const m = r.pauses[kindOf(it.unit.blk)];
        if (m !== 'aucun') withStructure.push({ gate: m, label: '' });
      }
      last = it.unit.blk;
    }
    withStructure.push(it);
  }

  // nettoyage : pas de pause au début ni à la fin ; deux pauses voisines → la plus forte
  const out: Exclude<Raw, { br: true }>[] = [];
  let seen = false;
  for (const it of withStructure) {
    if ('br' in it) continue;
    if ('gate' in it) {
      if (!seen) continue;
      const prev = out[out.length - 1];
      if (prev && 'gate' in prev) {
        if (RANK[it.gate] > RANK[prev.gate] || (RANK[it.gate] === RANK[prev.gate] && !prev.label))
          out[out.length - 1] = it;
        continue;
      }
    } else seen = true;
    out.push(it);
  }
  while (out.length && 'gate' in (out[out.length - 1] ?? {})) out.pop();

  return {
    items: out.map((it) =>
      'gate' in it ? { kind: 'gate', mode: it.gate, label: it.label } : { kind: 'unit', w: it.w }
    ),
    units: out.map((it) => ('unit' in it ? it.unit : null))
  };
}
