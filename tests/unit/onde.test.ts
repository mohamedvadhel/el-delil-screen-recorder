// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { conjugue, fr, indice, params, parseOnde, quantity, snell, type OndeItem } from '../../src/core/onde';
import { sciDiagnostics } from '../../src/core/sci';
import { renderOnde } from '../../src/render/onde';

type Sci = Extract<Block, { t: 'sci' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const onde = (src: string): OndeItem[] => {
  const diag: Diagnostic[] = [];
  const r = parseOnde(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('onde attendue');
  return r;
};
const notes = (src: string): string[] => onde(src).flatMap((i) => (i.t === 'note' ? [i.tex] : []));
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseOnde(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};

describe('unités et paramètres', () => {
  it('convertit en SI', () => {
    expect(quantity('633nm', 'x')).toBeCloseTo(633e-9);
    expect(quantity('0,1 mm', 'x')).toBeCloseTo(1e-4);
    expect(quantity('2', 'x')).toBe(2);
    expect(quantity('20 Hz', 'x')).toBe(20);
    expect(quantity('-30cm', 'x')).toBeCloseTo(-0.3);
    expect(() => quantity('3 parsecs', 'Corde')).toThrow('Corde : nombre suivi');
    expect(params('lambda=0.2 ; v 2 ; λ: 3').get('lambda')).toBe('3');
    expect(() => params('=3')).toThrow('nom=valeur');
  });

  it('écrit les nombres à la française', () => {
    expect(fr(0.2)).toBe('0{,}2');
    expect(fr(0)).toBe('0');
    expect(fr(1.5e-6)).toBe('1{,}5\\times10^{-6}');
    expect(fr(Infinity)).toBe('\\infty');
  });
});

describe('physique', () => {
  it('relation de conjugaison', () => {
    const r = conjugue(0.1, -0.3);
    expect(r?.oa2).toBeCloseTo(0.15);
    expect(r?.gamma).toBeCloseTo(-0.5);
    expect(conjugue(0.1, -0.1)).toBeNull();
  });

  it('lois de Snell-Descartes et dispersion', () => {
    const u: [number, number] = [Math.sin(Math.PI / 6), -Math.cos(Math.PI / 6)];
    const r = snell(u, [0, 1], 1, 1.5);
    expect(r && Math.asin(r[0])).toBeCloseTo(Math.asin(0.5 / 1.5));
    expect(snell([Math.sin(1.2), -Math.cos(1.2)], [0, -1], 1.5, 1)).toBeNull();
    expect(indice(410)).toBeGreaterThan(indice(700));
  });
});

describe('bloc @onde', () => {
  it('corde : période, retards et phases', () => {
    const n = notes('corde: lambda=0.4 m ; v=2 m/s ; t=0.5 s\npoint: M 0.6\npoint: N 0.8\npoint: P 3');
    expect(n[0]).toContain('T = \\dfrac{\\lambda}{v} = 0{,}2');
    expect(n[1]).toContain('opposition de phase');
    expect(n[2]).toContain('en phase avec S');
    expect(n[3]).toContain('pas encore atteint');
  });

  it('cuve, diffraction, réfraction', () => {
    expect(notes('cuve: lambda=1cm ; n=3 ; f=20Hz')[0]).toContain('v = \\lambda f = 0{,}2');
    expect(notes('cuve: lambda=1cm')[0]).not.toContain('v =');
    expect(notes('diffraction: lambda=633nm ; a=0.1mm ; D=2m')[0]).toContain('= 25{,}3\\ \\text{mm}');
    expect(notes('refraction: n1=1 ; n2=1.5 ; i=30')[0]).toContain('i_2 = 19{,}5');
    expect(notes('réfraction: n1=1.5 ; n2=1 ; i=60')[0]).toContain('Réflexion totale');
  });

  it('prisme et lentilles', () => {
    expect(notes('prisme: A=60 ; i=50')[0]).toContain('le violet est le plus dévié');
    expect(notes('prisme: A=75 ; i=5')[0]).toContain('réflexion totale');
    const reelle = notes('lentille: f=10cm ; objet=-30cm ; h=2cm');
    expect(reelle[0]).toContain('= 15\\ \\text{cm}');
    expect(reelle[1]).toContain('réelle, renversée, réduite');
    expect(notes('lentille: f=10cm ; objet=-6cm')[1]).toContain('virtuelle, droite, agrandie');
    expect(notes('lentille: f=-10cm ; objet=-20cm')[1]).toContain('virtuelle, droite, réduite');
    expect(notes('lentille: f=10cm ; objet=-20cm')[1]).toContain('de même taille');
    expect(notes('lentille: f=10cm ; objet=-10cm')[0]).toContain('infini');
  });

  it('pauses, commentaires et alias', () => {
    const items = onde('% essai\nfente: lambda=500nm ; a=50um ; d=1m\npause');
    expect(items.map((i) => i.t)).toEqual(['scene', 'note', 'pause']);
  });

  it('erreurs situées', () => {
    expect(errors('')[0]).toContain('vide');
    expect(errors('bonjour')[0]).toContain('inconnue');
    expect(errors('corde: v=2')[0]).toContain('« lambda » manquant');
    expect(errors('corde: lambda=0 ; v=2')[0]).toContain('strictement positifs');
    expect(errors('point: M 1')[0]).toContain('suit une ligne « corde: »');
    expect(errors('corde: lambda=1 ; v=1\npoint: M')[0]).toContain('point: M 0.5 m');
    expect(errors('corde: lambda=1 ; v=1\npoint: M -2')[0]).toContain('positive');
    expect(errors('cuve: lambda=1 ; n=40')[0]).toContain('de 1 à 12');
    expect(errors('diffraction: lambda=1 ; a=0 ; d=1')[0]).toContain('strictement positifs');
    expect(errors('prisme: A=10')[0]).toContain('de 20° à 80°');
    expect(errors('refraction: n1=0.5 ; i=10')[0]).toContain('indices');
    expect(errors('lentille: f=10cm ; objet=5cm')[0]).toContain('objet réel');
  });

  it('diagnostics du cours', () => {
    const lesson = parseLesson('::: etape 1 O\n@optique\nlentille: f=1\n@fin\n:::');
    expect(sciDiagnostics(lesson).map((d) => d.message)[0]).toContain('« objet » manquant');
  });
});

describe('rendu', () => {
  const block = (src: string): Sci => ({ t: 'sci', line: 1, kind: 'onde', body: lines(src) });

  it('un schéma par élément, résultats dessous', () => {
    const el = renderOnde(block('corde: lambda=0.4 ; v=2 ; t=0.5\npoint: M 0.6\npause\nprisme: A=60 ; i=50'));
    expect(el.querySelectorAll('.sc')).toHaveLength(2);
    expect(el.querySelector('.ond-corde')?.getAttribute('aria-label')).toContain('corde');
    expect(el.querySelectorAll('.ond-n').length).toBeGreaterThanOrEqual(3);
    expect(el.querySelector('.pz')).not.toBeNull();
    // rayons colorés du spectre
    const colored = [...el.querySelectorAll<SVGElement>('.ond-prisme .fg-c')].filter((s) => s.style.stroke);
    expect(colored.length).toBeGreaterThanOrEqual(6);
  });

  it('erreur lisible', () => {
    expect(renderOnde(block('rien')).textContent).toContain('Onde : Ligne d');
  });
});
