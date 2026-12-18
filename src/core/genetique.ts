/**
 * Génétique (bloc @genetique) : échiquier de croisement calculé (gamètes, génotypes, proportions
 * phénotypiques ; gènes indépendants ou liés avec recombinaison ; hérédité liée à X), arbre généalogique
 * normalisé, carte factorielle, traduction ADN → ARNm → protéine avec le code génétique.
 * TypeScript pur, sans DOM : src/render/genetique.ts dessine ce qui est calculé ici.
 */
import type { Diagnostic } from './types';

class GenError extends Error {}

/* ---------- croisements ---------- */

/** Un gamète : un allèle par gène (« A », « b », « X^A », « Y »), avec sa fréquence. */
export interface Gamete {
  alleles: string[];
  p: number;
}
export interface Cross {
  t: 'croisement';
  /** Gamètes de chaque parent (fréquences exactes). */
  g1: Gamete[];
  g2: Gamete[];
  /** Génotype de chaque case : paires d'allèles par gène. */
  cells: string[][][][];
  /** Phénotypes et proportions (fractions réduites). */
  pheno: { label: string; num: number; den: number }[];
  linked: boolean;
  parents: [string, string];
}

/** Génotype écrit « AaBb », « AB/ab », « XAXa », « XAY » → paires d'allèles par gène, et liaison. */
export function genotype(src: string): { pairs: [string, string][]; linked: boolean } {
  const s = src.replace(/\s+/g, '');
  if (!s) throw new GenError('Génotype vide.');
  if (/^X/.test(s)) {
    const m = /^X\^?([A-Za-z])(X\^?([A-Za-z])|Y)$/.exec(s);
    if (!m) throw new GenError(`Génotype lié à X : « XAXa » ou « XAY », pas « ${src} ».`);
    return { pairs: [[`X^${m[1]}`, m[3] ? `X^${m[3]}` : 'Y']], linked: false };
  }
  if (s.includes('/')) {
    const [a = '', b = ''] = s.split('/').filter(Boolean);
    if (a.length !== b.length || !/^[A-Za-z]+$/.test(a + b))
      throw new GenError(`Gènes liés : chromosomes de même longueur, par exemple « AB/ab », pas « ${src} ».`);
    const pairs = [...a].map((c, k): [string, string] => [c, b[k] ?? '']);
    for (const [x, y] of pairs)
      if (x.toLowerCase() !== y.toLowerCase())
        throw new GenError(`« ${x} » et « ${y} » ne sont pas deux allèles du même gène.`);
    return { pairs, linked: true };
  }
  if (s.length % 2 || !/^[A-Za-z]+$/.test(s))
    throw new GenError(`Génotype : deux lettres par gène, par exemple « AaBb », pas « ${src} ».`);
  const pairs: [string, string][] = [];
  for (let k = 0; k < s.length; k += 2) {
    const [x = '', y = ''] = [s[k], s[k + 1]];
    if (x.toLowerCase() !== y.toLowerCase())
      throw new GenError(`« ${x} » et « ${y} » ne sont pas deux allèles du même gène.`);
    pairs.push([x, y]);
  }
  return { pairs, linked: false };
}

/** Gamètes d'un génotype : brassage indépendant, ou liaison avec un taux de recombinaison r (deux gènes). */
export function gametes(g: { pairs: [string, string][]; linked: boolean }, r: number): Gamete[] {
  const acc = new Map<string, Gamete>();
  const add = (alleles: string[], p: number): void => {
    const k = alleles.join(',');
    const e = acc.get(k);
    if (e) e.p += p;
    else acc.set(k, { alleles, p });
  };
  if (g.linked) {
    const c1 = g.pairs.map((p) => p[0]);
    const c2 = g.pairs.map((p) => p[1]);
    add(c1, (1 - r) / 2);
    add(c2, (1 - r) / 2);
    if (r > 0 && g.pairs.length >= 2) {
      // recombinaison entre le premier gène et les suivants
      add([c1[0] ?? '', ...c2.slice(1)], r / 2);
      add([c2[0] ?? '', ...c1.slice(1)], r / 2);
    }
  } else {
    let list: Gamete[] = [{ alleles: [], p: 1 }];
    for (const [a, b] of g.pairs)
      list = list.flatMap((x) => [
        { alleles: [...x.alleles, a], p: x.p / 2 },
        { alleles: [...x.alleles, b], p: x.p / 2 }
      ]);
    for (const x of list) add(x.alleles, x.p);
  }
  return [...acc.values()].filter((x) => x.p > 0);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Fraction réduite proche de p (dénominateur au plus 10 000). */
export function fraction(p: number): [number, number] {
  const den = 10000;
  const num = Math.round(p * den);
  const g = gcd(num, den) || 1;
  return [num / g, den / g];
}

/** Allèle dominant d'une paire (majuscule), ou les deux en codominance. */
function phenotype(pairs: [string, string][], codom: boolean): string {
  return pairs
    .map(([a, b]) => {
      if (b === 'Y') return a.replace('X^', ''); // mâle : un seul X
      const [x, y] = [a.replace('X^', ''), b.replace('X^', '')];
      if (codom && x !== y) return [x, y].sort().join('');
      return x === x.toUpperCase() ? x : y === y.toUpperCase() ? y : x;
    })
    .join(' ');
}

const dominants = (label: string): number => label.replace(/[^A-Z]/g, '').length;

export function cross(p1: string, p2: string, r: number, codom: boolean): Cross {
  const a = genotype(p1);
  const b = genotype(p2);
  if (a.pairs.length !== b.pairs.length) throw new GenError('Les deux parents doivent avoir les mêmes gènes.');
  if (a.pairs.length > 3) throw new GenError('Au plus trois gènes (64 cases).');
  const g1 = gametes(a, r);
  const g2 = gametes(b, r);
  const cells = g1.map((x) => g2.map((y) => x.alleles.map((al, k): string[] => [al, y.alleles[k] ?? ''])));
  const count = new Map<string, number>();
  g1.forEach((x, i) =>
    g2.forEach((y, j) => {
      const pairs = (cells[i]?.[j] ?? []) as [string, string][];
      const label = phenotype(
        pairs.map(
          ([u, v]) => (u.startsWith('X') || v === 'Y' ? (u === 'Y' ? [v, u] : [u, v]) : [u, v]) as [string, string]
        ),
        codom
      );
      const sex = pairs.some(([u, v]) => u === 'Y' || v === 'Y')
        ? ' ♂'
        : pairs.some(([u]) => u.startsWith('X'))
          ? ' ♀'
          : '';
      const k = label + sex;
      count.set(k, (count.get(k) ?? 0) + x.p * y.p);
    })
  );
  const pheno = [...count.entries()]
    .sort((u, v) => v[1] - u[1] || dominants(v[0]) - dominants(u[0]) || (u[0] < v[0] ? -1 : 1))
    .map(([label, p]) => {
      const [num, den] = fraction(p);
      return { label, num, den };
    });
  return { t: 'croisement', g1, g2, cells, pheno, linked: a.linked || b.linked, parents: [p1.trim(), p2.trim()] };
}

/* ---------- arbre généalogique ---------- */

export interface Person {
  id: string;
  gen: number;
  rank: number;
  sexe: 'homme' | 'femme' | 'inconnu';
  etat: 'sain' | 'atteint' | 'porteur';
  parents: [string, string] | null;
}
export interface Pedigree {
  t: 'arbre';
  people: Person[];
}

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };

function person(id: string, desc: string): Person {
  const m = /^(I{1,3}|IV|V|VI)[-.](\d+)$/.exec(id);
  if (!m) throw new GenError(`Individu « ${id} » : génération en chiffres romains et rang, par exemple « II-3 ».`);
  const [what = '', par = ''] = desc.split('|').map((x) => x.trim());
  const w = what.toLowerCase();
  const sexe = /homme|garçon|fils|père|♂/.test(w) ? 'homme' : /femme|fille|mère|♀/.test(w) ? 'femme' : 'inconnu';
  const etat = /atteint/.test(w) ? 'atteint' : /porteu/.test(w) ? 'porteur' : 'sain';
  let parents: [string, string] | null = null;
  if (par) {
    const pm = /^parents?\s*:?\s*(\S+)\s+(?:et\s+)?(\S+)$/i.exec(par);
    if (!pm) throw new GenError(`Parents de « ${id} » : « parents: I-1 I-2 ».`);
    parents = [pm[1] ?? '', pm[2] ?? ''];
  }
  return { id, gen: ROMAN[m[1] ?? 'I'] ?? 1, rank: Number(m[2]), sexe, etat, parents };
}

/* ---------- carte factorielle ---------- */

export interface Carte {
  t: 'carte';
  genes: { name: string; pos: number }[];
}

/* ---------- traduction ---------- */

// prettier-ignore
const AA: Record<string, string> = {
  UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu', CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', AUG: 'Met', GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser', CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr', GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  UAU: 'Tyr', UAC: 'Tyr', UAA: 'Stop', UAG: 'Stop', CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
  AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys', GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
  UGU: 'Cys', UGC: 'Cys', UGA: 'Stop', UGG: 'Trp', CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
  AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg', GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly'
};
export const codon = (c: string): string => AA[c] ?? '?';
const COMP: Record<string, string> = { A: 'U', T: 'A', C: 'G', G: 'C' };

export interface Traduction {
  t: 'traduction';
  /** Brin d'ADN tel qu'écrit, ARNm, codons et acides aminés (jusqu'au codon stop compris). */
  adn: string;
  brin: 'codant' | 'transcrit';
  arn: string;
  codons: string[];
  aa: string[];
  /** Position (codon) modifiée par la mutation, s'il y en a une. */
  mut: { index: number; pos: number; from: string; to: string; effet: 'silencieuse' | 'faux-sens' | 'non-sens' } | null;
}

export function translate(adn: string, brin: 'codant' | 'transcrit'): { arn: string; codons: string[]; aa: string[] } {
  const s = adn.toUpperCase().replace(/[^ACGT]/g, '');
  const arn = brin === 'codant' ? s.replace(/T/g, 'U') : [...s].map((b) => COMP[b] ?? '').join('');
  const codons: string[] = [];
  const aa: string[] = [];
  for (let k = 0; k + 3 <= arn.length; k += 3) {
    const c = arn.slice(k, k + 3);
    codons.push(c);
    aa.push(codon(c));
    if (codon(c) === 'Stop') break;
  }
  return { arn, codons, aa };
}

export type GenItem = Cross | Pedigree | Carte | Traduction | { t: 'pause' };

/* ---------- analyse du bloc ---------- */

export function parseGenetique(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): GenItem[] | null {
  const before = diag.length;
  const items: GenItem[] = [];
  let tree: Pedigree | null = null;
  let tr: Traduction | null = null;
  let pending: { p1: string; p2: string; line: number } | null = null;
  let r = 0;
  let codom = false;
  const flushCross = (): void => {
    if (!pending) return;
    try {
      items.push(cross(pending.p1, pending.p2, r, codom));
    } catch (e) {
      if (!(e instanceof GenError)) throw e;
      diag.push({ line: pending.line, severity: 'error', message: e.message });
    }
    pending = null;
    r = 0;
    codom = false;
  };
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        flushCross();
        items.push({ t: 'pause' });
        tree = null;
        continue;
      }
      const ind = /^((?:I{1,3}|IV|V|VI)[-.]\d+)\s*:\s*(.*)$/.exec(t);
      if (ind) {
        flushCross();
        if (!tree) {
          tree = { t: 'arbre', people: [] };
          items.push(tree);
        }
        const p = person(ind[1] ?? '', ind[2] ?? '');
        if (tree.people.some((q) => q.id === p.id)) throw new GenError(`Individu « ${p.id} » déjà décrit.`);
        if (tree.people.length >= 40) throw new GenError('Arbre : au plus 40 individus.');
        tree.people.push(p);
        continue;
      }
      const m = /^([\wÀ-ÿ]+)\s*:\s*(.*)$/.exec(t);
      if (!m) throw new GenError(`Ligne de génétique inconnue : « ${t} ».`);
      const key = (m[1] ?? '').toLowerCase();
      const val = (m[2] ?? '').trim();
      switch (key) {
        case 'croisement': {
          flushCross();
          tree = null;
          const [p1 = '', p2 = ''] = val.split(/\s+[x×]\s+/);
          if (!p1 || !p2) throw new GenError('Croisement : « AaBb x aabb ».');
          pending = { p1, p2, line: ln };
          break;
        }
        case 'recombinaison': {
          if (!pending) throw new GenError('« recombinaison: » suit une ligne « croisement: ».');
          const v = Number(val.replace('%', '').replace(',', '.'));
          if (!(v >= 0 && v <= 50)) throw new GenError('Recombinaison : pourcentage entre 0 et 50.');
          r = v / 100;
          break;
        }
        case 'codominance':
          if (!pending) throw new GenError('« codominance: » suit une ligne « croisement: ».');
          codom = !/^(non|0)$/i.test(val);
          break;
        case 'carte': {
          flushCross();
          const genes = val.split(';').map((g) => {
            const gm = /^\s*(\S+)\s+(-?\d+(?:[.,]\d+)?)\s*$/.exec(g);
            if (!gm) throw new GenError('Carte factorielle : « carte: a 0 ; b 12 ; c 20 » (positions en cM).');
            return { name: gm[1] ?? '', pos: Number((gm[2] ?? '0').replace(',', '.')) };
          });
          if (genes.length < 2) throw new GenError('Carte factorielle : au moins deux gènes.');
          items.push({ t: 'carte', genes: genes.sort((a, b) => a.pos - b.pos) });
          break;
        }
        case 'adn': {
          flushCross();
          const [seq = '', b = 'codant'] = val.split('|').map((x) => x.trim());
          const clean = seq.toUpperCase().replace(/\s+/g, '');
          if (!/^[ACGT]+$/.test(clean)) throw new GenError('Séquence d’ADN : lettres A, C, G, T seulement.');
          if (clean.length < 3 || clean.length > 90) throw new GenError('Séquence d’ADN : de 3 à 90 nucléotides.');
          const brin = /transcrit|matrice/i.test(b) ? 'transcrit' : 'codant';
          tr = { t: 'traduction', adn: clean, brin, ...translate(clean, brin), mut: null };
          items.push(tr);
          break;
        }
        case 'mutation': {
          if (!tr) throw new GenError('« mutation: » suit une ligne « adn: ».');
          const mm = /^(\d+)\s*:?\s*([ACGT])\s*(?:>|→|->)\s*([ACGT])$/i.exec(val);
          if (!mm) throw new GenError('Mutation : « mutation: 7 C>T » (position dans la séquence, base remplacée).');
          const pos = Number(mm[1]) - 1;
          const from = (mm[2] ?? '').toUpperCase();
          const to = (mm[3] ?? '').toUpperCase();
          if (tr.adn[pos] !== from)
            throw new GenError(`Mutation : la base ${pos + 1} est ${tr.adn[pos] ?? '?'}, pas ${from}.`);
          const adn = tr.adn.slice(0, pos) + to + tr.adn.slice(pos + 1);
          const muted = { t: 'traduction' as const, adn, brin: tr.brin, ...translate(adn, tr.brin) };
          const index = Math.floor(pos / 3);
          const [a0, a1] = [tr.aa[index], muted.aa[index]];
          const effet = a0 === a1 ? 'silencieuse' : a1 === 'Stop' ? 'non-sens' : 'faux-sens';
          items.push({ ...muted, mut: { index, pos: pos + 1, from, to, effet } });
          break;
        }
        default:
          throw new GenError(
            `Ligne de génétique inconnue : « ${t} » (croisement, recombinaison, codominance, I-1: …, carte, adn, mutation, pause).`
          );
      }
    } catch (e) {
      if (!(e instanceof GenError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  flushCross();
  for (const it of items)
    if (it.t === 'arbre')
      for (const p of it.people)
        for (const q of p.parents ?? [])
          if (!it.people.some((x) => x.id === q))
            diag.push({ line, severity: 'error', message: `Arbre : parent « ${q} » de « ${p.id} » non décrit.` });
  if (diag.length > before) return null;
  if (!items.length) {
    diag.push({ line, severity: 'error', message: 'Bloc de génétique vide : croisement, arbre, carte ou adn.' });
    return null;
  }
  return items;
}
