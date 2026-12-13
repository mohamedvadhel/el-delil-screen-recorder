// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { formula, legendTex, parseChimie, semi, type ChimItem } from '../../src/core/chimie';
import { sciDiagnostics } from '../../src/core/sci';
import { qty, renderChimie } from '../../src/render/chimie';

type Sci = Extract<Block, { t: 'sci' }>;
type Av = Extract<ChimItem, { t: 'avancement' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const chimie = (src: string): ChimItem[] => {
  const diag: Diagnostic[] = [];
  const r = parseChimie(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('chimie attendue');
  return r;
};
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseChimie(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};

describe('formules chimiques', () => {
  it('indices, charges, états physiques', () => {
    expect(formula('H2O2')).toBe('\\mathrm{H_{2}O_{2}}');
    expect(formula('Cu2+')).toBe('\\mathrm{Cu^{2+}}');
    expect(formula('MnO4-')).toBe('\\mathrm{MnO_{4}^{-}}');
    expect(formula('SO4^2-')).toBe('\\mathrm{SO_{4}^{2-}}');
    expect(formula('SO4--')).toBe('\\mathrm{SO_{4}^{2-}}');
    expect(formula('NH4+')).toBe('\\mathrm{NH_{4}^{+}}');
    expect(formula('H+')).toBe('\\mathrm{H^{+}}');
    expect(formula('Cu(s)')).toBe('\\mathrm{Cu}_{(\\text{s})}');
    expect(formula('Ca(OH)2')).toBe('\\mathrm{Ca(OH)_{2}}');
    expect(formula('\\mathrm{X}')).toBe('\\mathrm{X}');
    expect(formula('')).toBe('');
  });

  it('légendes : texte et formules entre $', () => {
    expect(legendTex('soude, $c_B$ mol/L')).toBe('\\text{soude, }c_B\\text{ mol/L}');
    expect(legendTex('a_b{c}')).toBe('\\text{abc}');
  });

  it('quantités : trois chiffres significatifs, puissances de dix', () => {
    expect(qty(0)).toBe('0');
    expect(qty(0.02)).toBe('0{,}02');
    expect(qty(2e-4)).toBe('2\\times10^{-4}');
    expect(qty(123456)).toBe('1{,}23\\times10^{5}');
  });
});

describe('tableau d’avancement', () => {
  it('x_max et réactif limitant', () => {
    const [t] = chimie('avancement: 2 H2O2 -> 2 H2O + O2\ninitial: 0.02 ; 0 ; 0') as [Av];
    expect(t.xmax).toBeCloseTo(0.01, 12);
    expect(t.limit).toEqual([0]);
    expect(t.species.map((s) => s.coef)).toEqual([2, 2, 1]);
  });

  it('mélange stœchiométrique : deux limitants ; excès ignoré', () => {
    const [t] = chimie('avancement: 2 Fe3+ + 2 I- -> 2 Fe2+ + I2\ninitial: 0.02 ; 0.02 ; 0 ; 0') as [Av];
    expect(t.limit).toEqual([0, 1]);
    const [u] = chimie(
      'avancement: CH3COOH + H2O ⇌ CH3COO- + H3O+\ninitial: 1e-3 ; excès ; 0 ; 0\nxf: 1.2e-4\nunite: mmol'
    ) as [Av];
    expect(u.xmax).toBeCloseTo(1e-3, 12);
    expect(u.xf).toBe(1.2e-4);
    expect(u.unit).toBe('mmol');
  });

  it('quantités symboliques : pas de valeur numérique', () => {
    const [t] = chimie('avancement: A + 2 B -> C\ninitial: n_1 ; n_2 ; 0') as [Av];
    expect(t.xmax).toBeNull();
  });

  it('erreurs claires', () => {
    expect(errors('avancement: A + B')[0]).toContain('réactifs -> produits');
    expect(errors('avancement: -> B')[0]).toContain('de part et d’autre');
    expect(errors('avancement: A -> B\ninitial: 1')[0]).toContain('2 valeurs attendues');
    expect(errors('avancement: A -> B\ninitial: -1 ; 0')[0]).toContain('positives');
    expect(errors('avancement: A -> B\ninitial: excès ; 0')[0]).toContain('pas en excès');
    expect(errors('avancement: A -> B\ninitial: 1 ; 0\nxf: 2')[0]).toContain('entre 0 et x_max');
    expect(errors('initial: 1 ; 0')[0]).toContain('suit une ligne « avancement: »');
    expect(errors('avancement: A -> B\nxf: z')[0]).toContain('Nombre attendu');
  });
});

describe('pH, formules, montages', () => {
  it('couples acide-base et mesure', () => {
    const [p] = chimie('ph: pKa = 4,8 | CH3COOH | CH3COO-\nph: 9.2 | NH4+ | NH3\nmesure: 7');
    expect(p).toMatchObject({ t: 'ph', couples: [{ pka: 4.8 }, { pka: 9.2 }], mark: { v: 7 } });
    expect(errors('ph: 15 | A | B')[0]).toContain('entre 0 et 14');
    expect(errors('ph: 4 | A')[0]).toContain('Couple');
    expect(errors('mesure: 7')[0]).toContain('suit une ligne « ph: »');
  });

  it('formule semi-développée : chaîne, ramifications, liaisons multiples, groupes', () => {
    const s = semi('CH3-C(=O)-O-CH2-CH3');
    expect(s.atoms.map((a) => a.tex)).toEqual([
      '\\mathrm{CH_{3}}',
      '\\mathrm{C}',
      '\\mathrm{O}',
      '\\mathrm{O}',
      '\\mathrm{CH_{2}}',
      '\\mathrm{CH_{3}}'
    ]);
    expect(s.atoms[2]).toMatchObject({ x: 1, y: 1 });
    expect(s.bonds.find((b) => b.b === 2)?.order).toBe(2);
    const t = semi('CH2=C(CH3)(CH3)#N');
    expect(t.atoms.filter((a) => a.y === -1)).toHaveLength(1);
    expect(t.bonds.at(-1)?.order).toBe(3);
    const [f] = chimie('formule: CH3-CH(OH)-CH3 | propan-2-ol\ngroupe: OH | hydroxyle');
    expect(f).toMatchObject({ t: 'formule', name: 'propan-2-ol', groups: [{ atoms: [2], label: 'hydroxyle' }] });
    expect(errors('formule: CH3-')[0]).toContain('groupe d’atomes attendu');
    expect(errors('formule: CH3-CH(OH')[0]).toContain('parenthèse non fermée');
    expect(errors('formule: C(H)(H)(H)')[0]).toContain('au plus deux');
    expect(errors('formule: CH3*CH3')[0]).toContain('caractère inattendu');
    expect(errors('formule: CH3\ngroupe: NH2')[0]).toContain('absent');
    expect(errors('groupe: OH')[0]).toContain('suit une ligne « formule: »');
    expect(errors(`formule: ${Array.from({ length: 45 }, () => 'C').join('-')}`)[0]).toContain('au plus 40');
  });

  it('montages et légendes', () => {
    const items = chimie(
      'montage: dosage\nburette: soude\npause\nmontage: pile\nanode: Fe\nmontage: reflux\neau: froide'
    );
    expect(items.map((i) => i.t)).toEqual(['montage', 'pause', 'montage', 'montage']);
    const pile = items[2];
    expect(pile?.t === 'montage' && pile.items.some((i) => i.t === 'label' && i.text === '\\mathrm{Fe}')).toBe(true);
    expect(errors('montage: four')[0]).toContain('Montage inconnu');
    expect(errors('couleur: bleu')[0]).toContain('Ligne de chimie inconnue');
    expect(errors('pas de deux-points')[0]).toContain('Ligne de chimie inconnue');
    expect(errors('% vide')[0]).toContain('vide');
  });
});

describe('rendu de la chimie', () => {
  const sci = (body: string): Sci =>
    parseLesson(`::: etape 1 A\n@chimie\n${body}\n@fin\n:::\n`).steps[0]?.blocks[0] as Sci;

  it('tableau d’avancement ligne par ligne, limitant en évidence, taux', () => {
    const el = renderChimie(sci('avancement: 2 H2O2 -> 2 H2O + O2\ninitial: 0.02 ; 0 ; 0\nxf: 0.005'));
    expect(el.querySelectorAll('.tvr.bk')).toHaveLength(7);
    expect(el.querySelectorAll('.tav-lim')).toHaveLength(1);
    expect(el.textContent).toContain('Réactif limitant');
    const sym = renderChimie(sci('avancement: A + 2 B -> C\ninitial: n_1 ; excès ; 0'));
    expect(sym.querySelectorAll('.tvr.bk')).toHaveLength(5);
  });

  it('axe des pH, formule, montage, pause', () => {
    const el = renderChimie(
      sci(
        'ph: 4.8 | CH3COOH | CH3COO-\nmesure: 3 | \\text{estomac}\npause\nformule: CH3-COOH | acide éthanoïque\ngroupe: COOH | carboxyle\nmontage: pile'
      )
    );
    expect(el.querySelector('.chm-ph')).not.toBeNull();
    expect(el.querySelector('.chm-f')).not.toBeNull();
    expect(el.querySelector('.chm-m')).not.toBeNull();
    expect(el.querySelectorAll('.pz')).toHaveLength(1);
    expect(el.querySelectorAll('.chm-f .dash')).toHaveLength(1);
  });

  it('erreur affichée à la place du bloc ; diagnostics du cours', () => {
    expect(renderChimie(sci('montage: four')).className).toBe('err bk');
    const L = parseLesson('::: etape 1 A\n@chimie\nmontage: four\n@fin\n:::\n');
    expect(sciDiagnostics(L).map((d) => d.line)).toEqual([3]);
  });
});
