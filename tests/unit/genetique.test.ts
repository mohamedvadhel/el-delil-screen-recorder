// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { cross, fraction, gametes, genotype, parseGenetique, translate, type GenItem } from '../../src/core/genetique';
import { sciDiagnostics } from '../../src/core/sci';
import { layoutPedigree, renderGenetique } from '../../src/render/genetique';

type Sci = Extract<Block, { t: 'sci' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const gen = (src: string): GenItem[] => {
  const diag: Diagnostic[] = [];
  const r = parseGenetique(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('génétique attendue');
  return r;
};
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseGenetique(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};
const props = (c: ReturnType<typeof cross>): string[] => c.pheno.map((p) => `${p.label} ${p.num}/${p.den}`);

describe('croisements', () => {
  it('génotypes : indépendants, liés, liés à X', () => {
    expect(genotype('AaBb')).toEqual({
      pairs: [
        ['A', 'a'],
        ['B', 'b']
      ],
      linked: false
    });
    expect(genotype('AB/ab')).toEqual({
      pairs: [
        ['A', 'a'],
        ['B', 'b']
      ],
      linked: true
    });
    expect(genotype('XAXa').pairs).toEqual([['X^A', 'X^a']]);
    expect(genotype('X^aY').pairs).toEqual([['X^a', 'Y']]);
    expect(() => genotype('Ab')).toThrow('allèles du même gène');
    expect(() => genotype('AaB')).toThrow('deux lettres par gène');
    expect(() => genotype('AB/a')).toThrow('même longueur');
    expect(() => genotype('XAZ')).toThrow('lié à X');
    expect(() => genotype(' ')).toThrow('vide');
  });

  it('gamètes : brassage indépendant et recombinaison', () => {
    expect(gametes(genotype('AaBb'), 0).map((g) => [g.alleles.join(''), g.p])).toEqual([
      ['AB', 0.25],
      ['Ab', 0.25],
      ['aB', 0.25],
      ['ab', 0.25]
    ]);
    const lie = gametes(genotype('AB/ab'), 0.2).map((g) => [g.alleles.join(''), +g.p.toFixed(3)]);
    expect(lie).toEqual([
      ['AB', 0.4],
      ['ab', 0.4],
      ['Ab', 0.1],
      ['aB', 0.1]
    ]);
    expect(gametes(genotype('AA'), 0)).toEqual([{ alleles: ['A'], p: 1 }]);
    expect(fraction(0.0625)).toEqual([1, 16]);
  });

  it('dihybridisme : 9/3/3/1 et croisement test', () => {
    expect(props(cross('AaBb', 'AaBb', 0, false))).toEqual(['A B 9/16', 'A b 3/16', 'a B 3/16', 'a b 1/16']);
    expect(props(cross('AaBb', 'aabb', 0, false))).toEqual(['A B 1/4', 'A b 1/4', 'a B 1/4', 'a b 1/4']);
    expect(props(cross('AB/ab', 'ab/ab', 0.2, false))).toEqual(['A B 2/5', 'a b 2/5', 'A b 1/10', 'a B 1/10']);
  });

  it('codominance et hérédité liée à X', () => {
    expect(props(cross('Aa', 'Aa', 0, true))).toEqual(['Aa 1/2', 'A 1/4', 'a 1/4']);
    expect(props(cross('XAXa', 'XAY', 0, false))).toEqual(['A ♀ 1/2', 'A ♂ 1/4', 'a ♂ 1/4']);
    expect(() => cross('Aa', 'AaBb', 0, false)).toThrow('mêmes gènes');
    expect(() => cross('AaBbCcDd', 'aabbccdd', 0, false)).toThrow('trois gènes');
  });
});

describe('traduction', () => {
  it('brin codant ou transcrit, arrêt au codon stop', () => {
    expect(translate('ATGGCCTGAAAA', 'codant')).toEqual({
      arn: 'AUGGCCUGAAAA',
      codons: ['AUG', 'GCC', 'UGA'],
      aa: ['Met', 'Ala', 'Stop']
    });
    expect(translate('TAC', 'transcrit').aa).toEqual(['Met']);
  });

  it('mutations : silencieuse, faux-sens, non-sens', () => {
    const effet = (m: string): string | undefined => {
      const items = gen(`adn: ATGGCCTTAGGA\nmutation: ${m}`);
      const last = items[1];
      return last?.t === 'traduction' ? last.mut?.effet : undefined;
    };
    expect(effet('6 C>T')).toBe('silencieuse');
    expect(effet('4 G>T')).toBe('faux-sens');
    expect(effet('8 T>A')).toBe('non-sens');
    expect(errors('adn: ATGG\nmutation: 2 A>C')[0]).toContain('la base 2 est T');
    expect(errors('mutation: 2 A>C')[0]).toContain('suit une ligne « adn: »');
    expect(errors('adn: ATGG\nmutation: deux')[0]).toContain('7 C>T');
    expect(errors('adn: ATGX')[0]).toContain('A, C, G, T');
    expect(errors('adn: AT')[0]).toContain('de 3 à 90');
  });
});

describe('bloc @genetique', () => {
  it('lit croisements, arbre, carte et pauses', () => {
    const items = gen(
      [
        'croisement: AB/ab x ab/ab',
        'recombinaison: 12,5 %',
        'pause',
        '% un commentaire',
        'I-1: homme atteint',
        'I-2: femme',
        'II-1: fille porteuse | parents: I-1 et I-2',
        'pause',
        'carte: b 12 ; a 0',
        'croisement: Aa × Aa',
        'codominance: oui'
      ].join('\n')
    );
    expect(items.map((i) => i.t)).toEqual(['croisement', 'pause', 'arbre', 'pause', 'carte', 'croisement']);
    const tree = items[2];
    expect(tree?.t === 'arbre' && tree.people[2]).toMatchObject({
      gen: 2,
      rank: 1,
      sexe: 'femme',
      etat: 'porteur',
      parents: ['I-1', 'I-2']
    });
    const carte = items[4];
    expect(carte?.t === 'carte' && carte.genes.map((g) => g.name)).toEqual(['a', 'b']);
  });

  it('erreurs situées', () => {
    expect(errors('')[0]).toContain('vide');
    expect(errors('bonjour')[0]).toContain('inconnue');
    expect(errors('truc: 1')[0]).toContain('inconnue');
    expect(errors('croisement: AaBb')[0]).toContain('AaBb x aabb');
    expect(errors('croisement: Ab x ab')[0]).toContain('allèles du même gène');
    expect(errors('recombinaison: 10')[0]).toContain('suit une ligne');
    expect(errors('codominance: oui')[0]).toContain('suit une ligne');
    expect(errors('croisement: AB/ab x ab/ab\nrecombinaison: 60')[0]).toContain('entre 0 et 50');
    expect(errors('carte: a 0')[0]).toContain('deux gènes');
    expect(errors('carte: a ; b 3')[0]).toContain('cM');
    expect(errors('VII-1: homme')[0]).toContain('inconnue');
    expect(errors('I-1: homme\nI-1: femme')[0]).toContain('déjà décrit');
    expect(errors('II-1: homme | parents: I-1 I-2')[0]).toContain('non décrit');
    expect(errors('II-1: homme | mère I-2')[0]).toContain('parents: I-1 I-2');
  });

  it('diagnostics du cours et mot accentué', () => {
    const lesson = parseLesson('::: etape 1 G\n@génétique\ncroisement: Aa x Ab\n@fin\n:::');
    expect(sciDiagnostics(lesson).map((d) => d.message)[0]).toContain('allèles du même gène');
  });
});

describe('rendu', () => {
  const block = (src: string): Sci => ({ t: 'sci', line: 1, kind: 'genetique', body: lines(src) });

  it('échiquier : une case par paire de gamètes, phénotypes', () => {
    const el = renderGenetique(block('croisement: AaBb x aabb\npause\ncroisement: XAXa x XAY'));
    const tables = el.querySelectorAll('.gen-e');
    expect(tables).toHaveLength(2);
    expect(tables[0]?.querySelectorAll('.tvr')).toHaveLength(5);
    expect(tables[0]?.querySelectorAll('.tvc')).toHaveLength(10);
    expect(el.querySelectorAll('.gen-p')).toHaveLength(2);
    expect(el.querySelector('.pz')).not.toBeNull();
    const lie = renderGenetique(block('croisement: AB/ab x ab/ab\nrecombinaison: 20'));
    expect(lie.querySelectorAll('.gen-e .tvr')).toHaveLength(5);
  });

  it('arbre : symboles remplis, fratries centrées', () => {
    const src = [
      'I-1: homme atteint',
      'I-2: femme saine',
      'II-1: homme | parents: I-1 I-2',
      'II-2: femme porteuse | parents: I-1 I-2',
      'II-3: inconnu',
      'III-1: garçon atteint | parents: II-2 II-3'
    ].join('\n');
    const el = renderGenetique(block(src));
    expect(el.querySelectorAll('.gen-a .gen-fill')).toHaveLength(3);
    expect(el.querySelectorAll('.gen-a .gen-sym')).toHaveLength(6);
    const items = gen(src);
    const tree = items[0];
    if (tree?.t !== 'arbre') throw new Error('arbre');
    const x = layoutPedigree(tree.people);
    expect([x.get('I-1'), x.get('I-2'), x.get('II-1'), x.get('II-2'), x.get('II-3'), x.get('III-1')]).toEqual([
      0, 1, 0, 1, 2, 1.5
    ]);
  });

  it('carte et traduction', () => {
    const el = renderGenetique(block('carte: a 0 ; b 12.5\nadn: ATGGCCTTA\nmutation: 8 T>A'));
    expect(el.querySelector('.gen-m')?.textContent).toContain('cM');
    expect(el.querySelectorAll('.gen-t')).toHaveLength(2);
    expect(el.querySelector('.gen-mut')?.textContent).toBe('TAA');
    expect(el.textContent).toContain('non-sens');
  });

  it('erreur lisible', () => {
    expect(renderGenetique(block('rien')).textContent).toContain('Génétique : Ligne de génétique inconnue');
  });
});
