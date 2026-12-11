import { describe, expect, it } from 'vitest';
import { parseInline, plainText } from '../../src/core';

describe('parseInline', () => {
  it('reconnaît formules, gras, italique, surligné et code', () => {
    expect(parseInline('Soit $f(x)$ **croissante** et *ici* ==important== `@tableau`')).toEqual([
      { t: 'text', v: 'Soit ' },
      { t: 'math', tex: 'f(x)' },
      { t: 'text', v: ' ' },
      { t: 'text', v: 'croissante', bold: true },
      { t: 'text', v: ' et ' },
      { t: 'text', v: 'ici', italic: true },
      { t: 'text', v: ' ' },
      { t: 'text', v: 'important', mark: true },
      { t: 'text', v: ' ' },
      { t: 'code', v: '@tableau' }
    ]);
  });
  it('garde une formule à l’intérieur du gras', () => {
    expect(parseInline('**la fonction $f$ est croissante**')).toEqual([
      { t: 'text', v: 'la fonction ', bold: true },
      { t: 'math', tex: 'f', bold: true },
      { t: 'text', v: ' est croissante', bold: true }
    ]);
  });
  it('ne lit pas les marqueurs dans une formule', () => {
    expect(parseInline('$a*b*c$')).toEqual([{ t: 'math', tex: 'a*b*c' }]);
  });
  it('laisse un marqueur orphelin en texte', () => {
    expect(parseInline('2 ** 3')).toEqual([{ t: 'text', v: '2 ** 3' }]);
  });
  it('reconnaît @pause', () => {
    expect(parseInline('a @pause b')).toEqual([{ t: 'text', v: 'a ' }, { t: 'pause' }, { t: 'text', v: ' b' }]);
  });
  it('donne le texte brut', () => {
    expect(plainText(parseInline('Signe de $u_n$ **ici**'))).toBe('Signe de u_n ici');
  });
});
