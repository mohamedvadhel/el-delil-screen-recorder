// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { DEFAULT_RHYTHM, PAUSE_PRESETS, type Rhythm } from '../../src/engine/pauses';
import { prepare } from '../../src/engine/units';
import { renderBlocks, renderStep } from '../../src/render/dom';
import { texToHtml } from '../../src/render/math';

const body = (content: string): HTMLElement =>
  renderBlocks(parseLesson(`::: etape 1 T\n${content}\n:::`).steps[0]?.blocks ?? []);
const rhythm = (over: Partial<Rhythm> = {}): Rhythm => ({
  ...DEFAULT_RHYTHM,
  pauses: { ...DEFAULT_RHYTHM.pauses },
  ...over
});
/** Résumé lisible : lettres et glyphes en clair, pauses entre crochets. */
const trace = (content: string, r = rhythm()): string => {
  const b = body(content);
  const p = prepare(b, r);
  return p.items
    .map((it, i) =>
      it.kind === 'gate' ? `[${it.mode}${it.label ? ' ' + it.label : ''}]` : (p.units[i]?.el.textContent ?? '?') || '_'
    )
    .join('');
};

describe('découpage en unités', () => {
  it('lettre par lettre, avec respiration après la ponctuation', () => {
    expect(trace('Oui. Non, peut-être')).toBe('Oui.[court après « . »] Non, peut-être');
  });
  it('pas de pause sur un point qui n’est pas suivi d’un espace', () => {
    expect(trace('Pi vaut 3.14 environ')).toBe('Pi vaut 3.14 environ');
  });
  it('arrêt avant le signe égal d’une formule centrée, ligne par ligne', () => {
    const t = trace('$$ a &= b \\\\ &= c $$');
    expect(t).toBe('a[stop avant « = »]=b[stop avant « = »]=c');
  });
  it('arrêt après le signe si demandé', () => {
    expect(trace('$$ a = b $$', rhythm({ pos: 'apres' }))).toBe('a=[stop après « = »]b');
  });
  it('les formules du texte ne s’arrêtent pas, sauf option', () => {
    expect(trace('Donc $a = b$.')).toBe('Donc a=b.');
    expect(trace('Donc $a = b$ ici', rhythm({ inline: true }))).toBe('Donc a[stop avant « = »]=b ici');
  });
  it('équivalences et implications', () => {
    expect(trace('$$ a \\iff b \\implies c $$')).toBe('a[stop avant « ⟺ »]⟺b[stop avant « ⟹ »]⟹c');
  });
  it('ignore un signe = en indice ou dans les bornes d’une somme', () => {
    expect(trace('$$ \\sum_{k=0}^{n} k $$')).not.toContain('[stop');
    expect(trace('$$ x_{n=1} $$')).not.toContain('[stop');
  });
  it('écrit le numérateur avant le dénominateur', () => {
    const t = trace('$$ \\frac{1}{2} $$');
    expect(t.indexOf('1')).toBeLessThan(t.indexOf('2'));
  });
  it('@pause et \\pause forcent un arrêt', () => {
    expect(trace('a\n@pause\nb')).toBe('a[stop]b');
    expect(trace('$$ a \\pause b $$', rhythm({ pauses: { ...PAUSE_PRESETS.continu.map } }))).toBe('a[stop]b');
  });
  it('pauses de structure : liste, retour à la ligne', () => {
    const r = rhythm({ pauses: { ...PAUSE_PRESETS.continu.map, liste: 'long', para: 'court' } });
    expect(trace('- a\n- b', r)).toBe('a[long]b');
    expect(trace('ligne un\nligne deux', r)).toBe('ligne_un[court fin de ligne]ligne_deux'.replace(/_/g, ' '));
  });
  it('deux pauses voisines gardent la plus forte ; aucune au début ni à la fin', () => {
    const r = rhythm({ pauses: { ...PAUSE_PRESETS.demo.map, '.': 'court' } });
    expect(trace('a.\n@pause\nb.', r)).toBe('a.[stop]b.');
  });
  it('masque unités et blocs, puis révélation possible', () => {
    const b = body('Bonjour\n\n$$ x = 1 $$');
    const p = prepare(b, rhythm());
    expect(b.querySelectorAll('.u.h').length).toBe(p.units.filter(Boolean).length);
    expect(b.querySelectorAll('.bk.pend').length).toBe(2);
    expect(p.units.every((u) => !u || u.blk)).toBe(true);
  });
});

describe('rendu', () => {
  it('insère le texte comme texte, jamais comme HTML', () => {
    const b = body('<img src=x onerror=alert(1)> **<b>gras</b>**');
    expect(b.querySelector('img')).toBeNull();
    expect(b.querySelector('strong b')).toBeNull();
    expect(b.textContent).toContain('<img src=x onerror=alert(1)>');
  });
  it('KaTeX refuse les commandes dangereuses', () => {
    const d = document.createElement('div');
    d.innerHTML = texToHtml(
      '\\href{javascript:alert(1)}{x} \\htmlId{a}{b} \\url{javascript:x} \\htmlStyle{color:red}{y}'
    );
    expect(d.querySelector('[href], a, #a, [style*="color:red"]')).toBeNull();
    // la source n'apparaît que comme texte (annotation MathML)
    expect(d.querySelector('annotation')?.textContent).toContain('\\href{');
  });
  it('une formule invalide reste lisible', () => {
    const b = body('$$ \\frac{1 $$');
    expect(b.textContent).toContain('frac');
  });
  it('met en cache le rendu des formules', () => {
    expect(texToHtml('x^2')).toBe(texToHtml('x^2'));
  });
  it('carte d’étape : ancre, numéro, titre avec formule', () => {
    const L = parseLesson('::: etape 2.1 Signe de $u_n$\nTexte\n:::');
    const s = L.steps[0];
    if (!s) throw new Error('étape attendue');
    const c = renderStep(s, 4);
    expect(c.dataset['anchor']).toBe('etape-2-1');
    expect(c.dataset['i']).toBe('4');
    expect(c.querySelector('.tag b')?.textContent).toBe('2.1');
    expect(c.querySelector('.tag .katex')).not.toBeNull();
  });
});
