import type { Inline, Marks } from './types';

/**
 * Texte en ligne : **gras**, *italique*, ==surligné==, `code`, $formule$, @pause.
 * Les formules et le code sont atomiques (aucun marqueur n'est interprété à l'intérieur).
 * Un marqueur sans partenaire reste du texte.
 */

type Raw = { t: 'text'; v: string } | { t: 'math'; tex: string } | { t: 'code'; v: string } | { t: 'pause' };
type Delim = { kind: 'bold' | 'mark' | 'italic'; at: number; len: number; seg: number };

function atoms(src: string): Raw[] {
  const out: Raw[] = [];
  const re = /`([^`]+)`|\$([^$]+?)\$|@pause\b/g;
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    if (m.index > last) out.push({ t: 'text', v: src.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: 'code', v: m[1] });
    else if (m[2] !== undefined) out.push({ t: 'math', tex: m[2].trim() });
    else out.push({ t: 'pause' });
    last = re.lastIndex;
  }
  if (last < src.length) out.push({ t: 'text', v: src.slice(last) });
  return out;
}

function findDelims(parts: Raw[]): Delim[] {
  const ds: Delim[] = [];
  parts.forEach((p, seg) => {
    if (p.t !== 'text') return;
    const s = p.v;
    for (let i = 0; i < s.length; i++) {
      if (s.startsWith('**', i)) {
        ds.push({ kind: 'bold', at: i, len: 2, seg });
        i++;
      } else if (s.startsWith('==', i)) {
        ds.push({ kind: 'mark', at: i, len: 2, seg });
        i++;
      } else if (s[i] === '*') {
        ds.push({ kind: 'italic', at: i, len: 1, seg });
      }
    }
  });
  // apparier par type : 1er avec 2e, 3e avec 4e… ; un délimiteur orphelin redevient du texte
  const keep: Delim[] = [];
  for (const kind of ['bold', 'mark', 'italic'] as const) {
    const list = ds.filter((d) => d.kind === kind);
    if (list.length % 2) list.pop();
    keep.push(...list);
  }
  return keep;
}

export function parseInline(src: string): Inline[] {
  const parts = atoms(src);
  const delims = findDelims(parts);
  const bySeg = new Map<number, Delim[]>();
  for (const d of delims) {
    const l = bySeg.get(d.seg) ?? [];
    l.push(d);
    bySeg.set(d.seg, l);
  }
  const out: Inline[] = [];
  const state: Record<Delim['kind'], boolean> = { bold: false, mark: false, italic: false };
  const marks = (): Marks => {
    const m: Marks = {};
    if (state.bold) m.bold = true;
    if (state.italic) m.italic = true;
    if (state.mark) m.mark = true;
    return m;
  };
  const pushText = (v: string): void => {
    if (!v) return;
    const prev = out[out.length - 1];
    const m = marks();
    if (
      prev &&
      prev.t === 'text' &&
      !!prev.bold === !!m.bold &&
      !!prev.italic === !!m.italic &&
      !!prev.mark === !!m.mark
    )
      prev.v += v;
    else out.push({ t: 'text', v, ...m });
  };
  parts.forEach((p, seg) => {
    if (p.t === 'math') out.push({ t: 'math', tex: p.tex, ...marks() });
    else if (p.t === 'code') out.push({ t: 'code', v: p.v });
    else if (p.t === 'pause') out.push({ t: 'pause' });
    else {
      const ds = (bySeg.get(seg) ?? []).sort((a, b) => a.at - b.at);
      let pos = 0;
      for (const d of ds) {
        pushText(p.v.slice(pos, d.at));
        state[d.kind] = !state[d.kind];
        pos = d.at + d.len;
      }
      pushText(p.v.slice(pos));
    }
  });
  return out;
}

/** Texte brut (sans marqueurs), utile pour les titres de chapitres vidéo et la recherche. */
export function plainText(inl: Inline[]): string {
  return inl
    .map((n) => (n.t === 'text' || n.t === 'code' ? n.v : n.t === 'math' ? n.tex : ''))
    .join('')
    .trim();
}
