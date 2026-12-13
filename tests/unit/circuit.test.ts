// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseLesson, type Block, type CircItem, type Diagnostic } from '../../src/core';
import { CIRCUIT_LIMIT, parseCircuit } from '../../src/core/circuit';
import { sciDiagnostics } from '../../src/core/sci';
import { renderCircuit } from '../../src/render/circuit';

type Sci = Extract<Block, { t: 'sci' }>;
type Dip = Extract<CircItem, { t: 'dipole' }>;

const lines = (...l: string[]): { text: string; line: number }[] => l.map((text, i) => ({ text, line: i + 2 }));
const circuit = (expr: string): { items: CircItem[]; w: number; h: number } => {
  const diag: Diagnostic[] = [];
  const c = parseCircuit(lines(`boucle: ${expr}`), 1, diag);
  expect(diag).toEqual([]);
  if (!c) throw new Error('circuit attendu');
  return c;
};
const errors = (...body: string[]): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseCircuit(lines(...body), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};
const dips = (items: CircItem[]): Dip[] => items.filter((i): i is Dip => i.t === 'dipole');

describe('analyse des circuits', () => {
  it('garde le corps du bloc pour l’analyse différée', () => {
    const L = parseLesson('::: etape 1 A\n@circuit\nboucle: G - R\n@fin\n:::\n');
    const b = L.steps[0]?.blocks[0] as Sci;
    expect(b).toMatchObject({ t: 'sci', kind: 'circuit', body: [{ text: 'boucle: G - R', line: 3 }] });
    expect(L.diagnostics).toEqual([]);
  });

  it('place le générateur à gauche, le dernier dipôle à droite dès quatre éléments', () => {
    const c = circuit('G[E | E] - K - R[R | u_R] - C[C | u_C]');
    const [g, k, r, cc] = dips(c.items);
    expect(g).toMatchObject({ d: 'G', x: 0, a: 270, name: 'E', u: 'E' });
    expect(k).toMatchObject({ d: 'K', x: 1.5, y: 0, a: 0 });
    expect(r).toMatchObject({ d: 'R', x: 3.5, y: 0, a: 0, u: 'u_R' });
    expect(cc).toMatchObject({ d: 'C', x: c.w, a: 90 });
    expect(c.w).toBe(5);
    expect(c.h).toBe(3);
  });

  it('dérivations : branches empilées, nœuds aux jonctions, cadre agrandi', () => {
    const c = circuit('pile[E] - (X // X // M) - D');
    const d = dips(c.items);
    expect(d.map((x) => x.d)).toEqual(['G', 'X', 'X', 'M', 'D']);
    expect(d.slice(1, 4).map((x) => x.y)).toEqual([0, 2, 4]);
    expect(c.items.filter((i) => i.t === 'node')).toHaveLength(4);
    expect(c.h).toBe(5.5);
  });

  it('branches de largeurs différentes : fils de raccord, groupes imbriqués', () => {
    const c = circuit('G - ((R - L) // V) - I[i]');
    const v = dips(c.items).find((x) => x.d === 'V');
    expect(v?.x).toBe(3);
    expect(c.items.filter((i) => i.t === 'wire').length).toBeGreaterThan(5);
    expect(dips(c.items).at(-1)).toMatchObject({ d: 'I', y: 0, name: 'i' });
  });

  it('un seul dipôle, alias et majuscules indifférentes', () => {
    expect(dips(circuit('lampe').items)[0]).toMatchObject({ d: 'X', y: 0 });
    expect(dips(circuit('gbf – moteur — led').items).map((x) => x.d)).toEqual(['GBF', 'M', 'DEL']);
  });

  it('erreurs claires', () => {
    expect(errors('boucle: G - Z')[0]).toContain('Dipôle inconnu « Z »');
    expect(errors('boucle: G - (R // C')[0]).toContain('Parenthèse non fermée');
    expect(errors('boucle: G - R)')[0]).toContain('Parenthèse fermante en trop');
    expect(errors('boucle: G R')[0]).toContain('Attendu « - » ou « // »');
    expect(errors('boucle: G -')[0]).toContain('fin de ligne');
    expect(errors('boucle: G - 3')[0]).toContain('à la place de « 3 »');
    expect(errors('boucle: G - R[R')[0]).toContain('Crochet non fermé');
    expect(errors('boucle: G - A[A | u]')[0]).toContain('Pas de tension');
    expect(errors('boucle: G - (R // I)')[0]).toContain('flèche de courant');
    expect(errors(`boucle: ${Array.from({ length: CIRCUIT_LIMIT + 1 }, () => 'R').join(' - ')}`)[0]).toContain(
      `Au plus ${CIRCUIT_LIMIT}`
    );
    expect(errors('% rien', '')[0]).toContain('Circuit vide');
    const diag: Diagnostic[] = [];
    parseCircuit(lines('fil: G', 'boucle: G - R', 'boucle: G'), 1, diag);
    expect(diag.map((d) => d.line)).toEqual([2, 4]);
  });

  it('inverseur, voie d’oscilloscope et masse (charge et décharge d’un condensateur)', () => {
    const diag: Diagnostic[] = [];
    const c = parseCircuit(lines('bascule: 2 | K', 'masse: oui', 'boucle: G[E] - R[R] - C[C | u_C | Y_1]'), 1, diag);
    expect(diag).toEqual([]);
    expect(c?.items.find((i) => i.t === 'bascule')).toMatchObject({ pos: 2, name: 'K', pivot: [2.5, 0] });
    expect(c?.items.find((i) => i.t === 'masse')).toMatchObject({ y: 3 });
    expect(dips(c?.items ?? []).at(-1)).toMatchObject({ d: 'C', voie: 'Y_1', u: 'u_C' });
    expect(dips(circuit('G - R[R | | Y_2]').items)[1]).toMatchObject({ voie: 'Y_2' });
    expect(parseCircuit(lines('masse: non', 'boucle: G - R'), 1, diag)?.items.some((i) => i.t === 'masse')).toBe(false);
    expect(errors('bascule: 3', 'boucle: G - R')[0]).toContain('Position de l’inverseur');
    expect(errors('bascule: 1', 'boucle: (G // R) - C')[0]).toContain('commencer par le générateur');
    expect(errors('boucle: G - I[i | | Y_1]')[0]).toContain('Pas de voie');
  });

  it('crochets imbriqués dans les noms', () => {
    expect(dips(circuit('G[E_{[1]}] - R').items)[0]?.name).toBe('E_{[1]}');
  });

  it('diagnostics du cours (worker d’analyse)', () => {
    const L = parseLesson(
      '::: enonce\n@circuit\nboucle: G - Q\n@fin\n:::\n::: etape 1 A\n@circuit\nboucle: G - R\n@fin\n:::\n'
    );
    expect(sciDiagnostics(L).map((d) => d.line)).toEqual([3]);
  });
});

describe('rendu des circuits', () => {
  const sci = (body: string): Sci => {
    const b = parseLesson(`::: etape 1 A\n@circuit\n${body}\n@fin\n:::\n`).steps[0]?.blocks[0];
    return b as Sci;
  };

  it('dessine fils, nœuds, dipôles, noms et tensions', () => {
    const el = renderCircuit(
      sci('boucle: G[E | E] - K - I[i] - R[R | u_R] - (C[C | u_C] // V) - KF - D - DEL - X - L[L | u_L]')
    );
    expect(el.classList.contains('ck')).toBe(true);
    expect(el.querySelectorAll('.ck-nodes circle')).toHaveLength(2);
    expect(el.querySelectorAll('.fg-l')).toHaveLength(9);
    expect(el.querySelectorAll('.ck-u')).toHaveLength(4);
    expect(el.querySelector('.ck-letter')?.textContent).toBe('V');
    expect(el.querySelector('.fc3 .ck-fill')).not.toBeNull();
  });

  it('côtés verticaux : étiquettes alignées sur leur bord', () => {
    const el = renderCircuit(sci('boucle: GBF[e | u_G] - A - M - R[R | u]'));
    const ls = [...el.querySelectorAll<HTMLElement>('.fg-l')];
    expect(ls.map((l) => l.style.transform)).toEqual([
      'translate(-100%, -50%)',
      'translate(0, -50%)',
      'translate(0, -50%)',
      'translate(-100%, -50%)'
    ]);
  });

  it('inverseur dans ses deux positions, masse et voie', () => {
    for (const pos of [1, 2]) {
      const el = renderCircuit(sci(`bascule: ${pos} | K\nmasse: oui\nboucle: G[E] - R[R] - C[C | u_C | Y_1]`));
      expect(el.querySelectorAll('.ck-pos')).toHaveLength(2);
      expect(el.querySelectorAll('.fg-l.fc3')).toHaveLength(1);
    }
  });

  it('erreur affichée à la place du schéma', () => {
    const el = renderCircuit(sci('boucle: G - Q'));
    expect(el.className).toBe('err bk');
    expect(el.textContent).toContain('Dipôle inconnu');
    expect(renderCircuit(sci('')).textContent).toContain('Circuit vide');
  });

  it('rendu différé : place réservée puis schéma', async () => {
    const { renderBlock } = await import('../../src/render/dom');
    const { ensureRenderers, lazyKinds } = await import('../../src/render/lazy');
    const L = parseLesson('::: etape 1 A\n@circuit\nboucle: G - R\n@fin\n:::\n');
    const b = L.steps[0]?.blocks[0] as Sci;
    expect(lazyKinds(L)).toEqual(['circuit']);
    expect(renderBlock(b).classList.contains('fg-wait')).toBe(true);
    await ensureRenderers(L);
    expect(renderBlock(b).classList.contains('ck')).toBe(true);
  });
});
