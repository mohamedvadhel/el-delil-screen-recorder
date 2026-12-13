// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { parseMecanique } from '../../src/core/mecanique';
import { bounds, type SceneItem } from '../../src/core/scene';
import { sciDiagnostics } from '../../src/core/sci';
import { renderMecanique } from '../../src/render/mecanique';

type Sci = Extract<Block, { t: 'sci' }>;
type Vec = Extract<SceneItem, { t: 'vec' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const scene = (src: string): SceneItem[] => {
  const diag: Diagnostic[] = [];
  const m = parseMecanique(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!m) throw new Error('schéma attendu');
  return m.items;
};
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseMecanique(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};
const vecs = (items: SceneItem[]): Record<string, Vec> =>
  Object.fromEntries(items.filter((i): i is Vec => i.t === 'vec').map((v) => [v.label ?? '', v]));
const direction = (v: Vec | undefined): [number, number] => {
  if (!v) throw new Error('vecteur attendu');
  const d: [number, number] = [v.b[0] - v.a[0], v.b[1] - v.a[1]];
  const l = Math.hypot(...d);
  return [+(d[0] / l).toFixed(6) + 0, +(d[1] / l).toFixed(6) + 0];
};

describe('schémas de mécanique', () => {
  it('plan incliné : poids vertical, réaction normale, frottement opposé au mouvement', () => {
    const v = vecs(
      scene(
        'support: plan 30\nsolide: S\nmouvement: monte\nforce: P | poids\nforce: R | reaction\nforce: f | frottement | 0.5\nforce: F | 30\nrepere: x ; y'
      )
    );
    const c = Math.cos(Math.PI / 6);
    expect(direction(v.P)).toEqual([0, -1]);
    expect(direction(v.R)).toEqual([-0.5, +c.toFixed(6)]);
    expect(direction(v.f)).toEqual([-+c.toFixed(6), -0.5]);
    expect(direction(v.F)).toEqual([+c.toFixed(6), 0.5]);
    expect(direction(v.x)).toEqual([+c.toFixed(6), 0.5]);
    // la réaction part du contact, le poids du centre d'inertie
    expect(v.R?.a).not.toEqual(v.P?.a);
  });

  it('plan incliné en descente : repère au sommet, orienté vers le bas de la pente', () => {
    const v = vecs(
      scene('support: plan 20 | \\beta\nsolide: S | bille\nmouvement: descend\nrepere:\nressort: k\nforce: T | tension')
    );
    expect(direction(v.x)[0]).toBeLessThan(0);
    expect(direction(v.T)[1]).toBeGreaterThan(0);
  });

  it('sol, mur et ressort, plafond et ressort vertical', () => {
    expect(direction(vecs(scene('support: sol\nsolide: S\nmouvement: gauche\nforce: f | frottement')).f)).toEqual([
      1, 0
    ]);
    const mur = vecs(scene('support: mur\nsolide: S\nressort: k\nforce: T | rappel\nforce: R | réaction'));
    expect(direction(mur.T)).toEqual([-1, 0]);
    expect(direction(mur.R)).toEqual([0, 1]);
    const v = vecs(
      scene('support: plafond\nsolide: S\nressort:\nmouvement: haut\nforce: T | tension\nvitesse: v\nrepere: x ; y')
    );
    expect(direction(v.T)).toEqual([0, 1]);
    expect(direction(v.v)).toEqual([0, 1]);
    expect(direction(v.x)).toEqual([0, -1]);
  });

  it('pendule : tension vers le point d’attache, vitesse perpendiculaire au fil', () => {
    const items = scene('solide: m\nfil: 30\nforce: T | tension\nvitesse: v\nmouvement: gauche');
    const v = vecs(items);
    const [tx, ty] = direction(v.T);
    const [vx, vy] = direction(v.v);
    expect(tx * vx + ty * vy).toBeCloseTo(0, 6);
    expect(items.some((i) => i.t === 'arc' && i.label === '\\theta')).toBe(true);
    expect(scene('fil: 0').some((i) => i.t === 'arc')).toBe(false);
  });

  it('satellite : attraction vers le centre, vitesse tangente, accélération centripète', () => {
    const v = vecs(
      scene('support: astre | T\nsatellite: S | 3 | 90\nforce: F | gravitation\nvitesse: v\nacceleration: a')
    );
    expect(direction(v.F)).toEqual([0, -1]);
    expect(direction(v.v)).toEqual([-1, 0]);
    expect(direction(v.a)).toEqual(direction(v.F));
    expect(scene('satellite: S').some((i) => i.t === 'circle' && i.style === 'dash')).toBe(true);
  });

  it('projectile : parabole, sommet, portée et chronophotographie', () => {
    const items = scene('trajectoire: 10 ; 45\nchrono: 8\nforce: P | poids');
    const range = 100 / 9.8;
    const P = items.find((i) => i.t === 'dot' && i.label === 'P');
    expect(P?.t === 'dot' && P.p[0]).toBeCloseTo(range, 6);
    const S = items.find((i) => i.t === 'dot' && i.label === 'S');
    expect(S?.t === 'dot' && S.p[1]).toBeCloseTo(25 / 9.8, 6);
    expect(items.filter((i) => i.t === 'circle' && i.style === 'fill')).toHaveLength(9);
    // tir horizontal depuis une hauteur : ni sommet ni angle
    const flat = scene('support: aucun\ntrajectoire: 5 ; 0 ; 2');
    expect(flat.some((i) => i.t === 'dot' && i.label === 'S')).toBe(false);
    expect(flat.some((i) => i.t === 'arc')).toBe(false);
  });

  it('sans support : solide seul, chute', () => {
    const v = vecs(scene('solide: S\nmouvement: bas\nvitesse: v | 2 | 2\nforce: P | poids\npause\nforce: F | poussée'));
    expect(direction(v.v)).toEqual([0, -1]);
    expect(v.v?.color).toBe(2);
    expect(direction(v.F)).toEqual([0, 1]);
    expect(scene('solide: S\nmouvement: haut\nvitesse: v').length).toBeGreaterThan(1);
    expect(scene('force: F | 90').length).toBe(1);
  });

  it('erreurs claires', () => {
    expect(errors('support: lune')[0]).toContain('Support inconnu');
    expect(errors('support: plan 90')[0]).toContain('entre 0 et 80');
    expect(errors('support: plan x')[0]).toContain('nombre attendu');
    expect(errors('fil: 95')[0]).toContain('entre −80 et 80');
    expect(errors('mouvement: vite')[0]).toContain('Mouvement inconnu');
    expect(errors('trajectoire: 0 ; 45')[0]).toContain('nombre positif');
    expect(errors('trajectoire: 5 ; 95')[0]).toContain('angle entre');
    expect(errors('chrono: 0')[0]).toContain('de 1 à 40');
    expect(errors('satellite: S | 1')[0]).toContain('Rayon de l’orbite');
    expect(errors('couleur: rouge')[0]).toContain('Ligne de mécanique inconnue');
    expect(errors('support: sol\nressort: k')[0]).toContain('Ressort');
    expect(errors('support: sol\nfil: 30')[0]).toContain('Pendule');
    expect(errors('support: sol\ntrajectoire: 5 ; 30')[0]).toContain('Trajectoire');
    expect(errors('support: sol\nforce: P')[0]).toContain('« force: nom | poids »');
    expect(errors('support: aucun\nforce: R | reaction')[0]).toContain('pas de contact');
    expect(errors('support: sol\nforce: T | tension')[0]).toContain('pas de fil');
    expect(errors('support: sol\nforce: F | gravitation')[0]).toContain('astre');
    expect(errors('support: sol\nforce: F | vers le haut')[0]).toContain('type inconnu');
    expect(errors('% vide\n')[0]).toContain('Schéma vide');
  });

  it('cadre ajusté aux éléments', () => {
    const [x0, x1, y0, y1] = bounds(scene('support: sol\nsolide: S'));
    expect(x0).toBeCloseTo(-3.05, 6);
    expect(x1).toBe(3);
    expect(y0).toBeLessThan(0);
    expect(y1).toBeCloseTo(1.2, 6); // nom du solide au-dessus
    expect(bounds([])).toEqual([0, 1, 0, 1]);
  });
});

describe('rendu des schémas de mécanique', () => {
  const sci = (body: string): Sci =>
    parseLesson(`::: etape 1 A\n@mecanique\n${body}\n@fin\n:::\n`).steps[0]?.blocks[0] as Sci;

  it('bloc @mecanique (avec ou sans accent) gardé pour l’analyse différée', () => {
    const b = parseLesson('::: etape 1 A\n@mécanique\nsupport: sol\n@fin\n:::\n').steps[0]?.blocks[0];
    expect(b).toMatchObject({ t: 'sci', kind: 'mecanique' });
  });

  it('calques, vecteurs, hachures, étiquettes et pauses', () => {
    const el = renderMecanique(
      sci(
        'support: plan 30\nsolide: S | bille\nforce: \\vec{P} | poids\npause\nforce: \\vec{R} | reaction\nrepere: x ; y'
      )
    );
    expect(el.classList.contains('meca')).toBe(true);
    expect(el.querySelectorAll('.sc-vec')).toHaveLength(4);
    expect(el.querySelectorAll('.sc-hatch')).toHaveLength(1);
    expect(el.querySelectorAll('.pz')).toHaveLength(1);
    expect(el.querySelectorAll('.fg-l').length).toBeGreaterThanOrEqual(6);
    const tir = renderMecanique(sci('trajectoire: 10 ; 45\nchrono: 4'));
    expect(tir.querySelectorAll('.sc-fill').length).toBeGreaterThanOrEqual(5);
    expect(tir.querySelectorAll('.dash').length).toBe(1);
    expect(renderMecanique(sci('support: astre | T\nsatellite: S')).querySelectorAll('.dash')).toHaveLength(1);
  });

  it('erreur affichée à la place du schéma', () => {
    const el = renderMecanique(sci('support: lune'));
    expect(el.className).toBe('err bk');
    expect(el.textContent).toContain('Support inconnu');
  });

  it('diagnostics du cours', () => {
    const L = parseLesson('::: etape 1 A\n@mecanique\nsupport: lune\n@fin\n:::\n');
    expect(sciDiagnostics(L).map((d) => d.line)).toEqual([3]);
  });
});
