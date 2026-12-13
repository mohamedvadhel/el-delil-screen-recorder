import { parseInline, type Block, type Inline, type Lesson, type Step } from '../core';
import { renderCourbe, renderTableau } from './graph';
import { lazyRender } from './lazy';
import { texToHtml } from './math';

/**
 * Construit le DOM d'un cours à partir de sa structure analysée.
 * Tout texte venant du fichier est inséré comme nœud texte ; seul le HTML produit par KaTeX passe par innerHTML.
 * Classes utilisées par le moteur d'écriture : .bk (bloc qui apparaît en entier), .pz (pause forcée).
 */

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

function math(tex: string, display: boolean): HTMLElement {
  const html = texToHtml(tex, display);
  if (!html) return h('span', 'err', tex);
  const s = h('span', display ? 'md' : 'mi');
  s.innerHTML = html; // sortie KaTeX (texte échappé, commandes de confiance limitées à \htmlClass{pz})
  return s;
}

export function renderInline(nodes: readonly Inline[], parent: HTMLElement): void {
  for (const n of nodes) {
    let el: Node;
    if (n.t === 'pause') el = h('i', 'pz');
    else if (n.t === 'code') el = h('code', undefined, n.v);
    else {
      el = n.t === 'math' ? math(n.tex, false) : document.createTextNode(n.v);
      if (n.mark) {
        const w = h('mark');
        w.append(el);
        el = w;
      }
      if (n.italic) {
        const w = h('em');
        w.append(el);
        el = w;
      }
      if (n.bold) {
        const w = h('strong');
        w.append(el);
        el = w;
      }
    }
    parent.append(el);
  }
}

export function renderBlock(b: Block): HTMLElement {
  switch (b.t) {
    case 'p': {
      const p = h('p', 'bk');
      b.lines.forEach((l, k) => {
        if (k) p.append(h('br'));
        renderInline(l, p);
      });
      return p;
    }
    case 'list': {
      const l = h(b.ordered ? 'ol' : 'ul');
      for (const it of b.items) {
        const li = h('li', 'bk');
        renderInline(it, li);
        l.append(li);
      }
      return l;
    }
    case 'math': {
      const d = h('div', b.aligned ? 'dm al' : 'dm');
      for (const r of b.rows) {
        const row = h('div', 'row bk');
        if (b.aligned) {
          const l = h('span', 'cl');
          if (r.left) l.append(math(r.left, true));
          const rt = h('span', 'cr');
          rt.append(math(r.right, true));
          row.append(l, rt);
        } else {
          const c = h('span', 'cc');
          c.append(math(r.right, true));
          row.append(c);
        }
        d.append(row);
      }
      return d;
    }
    case 'pause':
      return h('i', 'pz');
    case 'tableau':
      return renderTableau(b);
    case 'courbe':
      return renderCourbe(b);
    case 'figure': {
      const r = lazyRender('figure');
      if (r) return r(b);
      // rendu pas encore chargé (le cours vient de changer) : place réservée, remplacée au rechargement
      const d = h('div', 'cv fg-wait bk', 'Figure…');
      d.setAttribute('role', 'img');
      return d;
    }
    case 'sci': {
      const r = lazyRender(b.kind);
      if (r) return r(b);
      const d = h('div', 'cv fg-wait bk', 'Schéma…');
      d.setAttribute('role', 'img');
      return d;
    }
    case 'blank': {
      const d = h('div', 'blank bk');
      d.style.height = `${b.height}px`;
      return d;
    }
    case 'error':
      return h('div', 'err bk', b.message);
  }
}

export function renderBlocks(blocks: readonly Block[]): HTMLElement {
  const body = h('div', 'body');
  for (const b of blocks) body.append(renderBlock(b));
  return body;
}

/** Carte d'une étape. `data-anchor` sert d'ancre aux annotations. */
export function renderStep(s: Step, index: number): HTMLElement {
  const card = h('section', `card k-${s.kind}`);
  card.dataset['i'] = String(index);
  card.dataset['anchor'] = s.id;
  const tag = h('div', 'tag');
  tag.append(h('b', undefined, s.big));
  if (s.title !== s.big) {
    const t = h('span');
    renderInline(parseInline(s.title), t);
    tag.append(t);
  }
  card.append(tag, renderBlocks(s.blocks));
  return card;
}

export function renderEnonce(e: NonNullable<Lesson['enonce']>, niveau?: string): HTMLElement {
  const s = h('section', 'enonce');
  s.dataset['anchor'] = '__enonce';
  const head = h('header');
  const t = h('span');
  renderInline(parseInline(e.title), t);
  head.append(t);
  if (niveau) head.append(h('small', undefined, niveau));
  s.append(head, renderBlocks(e.blocks));
  return s;
}

/** Bouton « + » de la marge qui ouvre ou ferme le brouillon d'une étape. */
export function renderSheetToggle(open: boolean): HTMLButtonElement {
  const b = h('button', 'sheet-btn', 'Brouillon');
  b.type = 'button';
  b.title = 'Brouillon (B)';
  b.setAttribute('aria-label', open ? 'Fermer le brouillon' : 'Ouvrir le brouillon');
  b.setAttribute('aria-expanded', String(open));
  return b;
}

/**
 * Brouillon d'une étape : zone quadrillée pour écrire au stylet (ancre d'annotations à part)
 * ou au clavier. Le texte est posé par `value`, jamais interprété comme du HTML.
 */
export function renderSheet(anchor: string, height: number, text: string): HTMLElement {
  const d = h('div', 'sheet');
  d.dataset['anchor'] = anchor;
  d.style.height = `${height}px`;
  const t = h('textarea', 'sheet-text');
  t.setAttribute('aria-label', 'Brouillon');
  t.placeholder = 'Brouillon : écris au clavier, ou choisis le stylo (D) pour écrire à la main.';
  t.spellcheck = false;
  t.value = text;
  d.append(t);
  return d;
}
