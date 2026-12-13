// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import { G, MODELS, defaults, integrate, parseAnimation, type AnimState } from '../../src/core/anim';
import { sciDiagnostics } from '../../src/core/sci';
import { renderAnimation } from '../../src/render/animation';

type Sci = Extract<Block, { t: 'sci' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseAnimation(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};

describe('modèles physiques', () => {
  it('oscillateur harmonique : période 2π√(m/k), amplitude conservée sans frottement', () => {
    const m = MODELS.ressort;
    if (!m) throw new Error('modèle');
    const p = { ...defaults(m), k: 20, m: 0.5, x0: 5, h: 0 };
    const T0 = 2 * Math.PI * Math.sqrt(0.5 / 20);
    expect(m.curve.y(0, p)).toBeCloseTo(5, 6);
    expect(m.curve.y(T0, p)).toBeCloseTo(5, 3);
    expect(m.curve.y(T0 / 2, p)).toBeCloseTo(-5, 3);
    // amorti : l'amplitude décroît
    const q = { ...p, h: 1 };
    expect(Math.abs(m.curve.y(2 * T0, q))).toBeLessThan(4);
    expect(m.curve.marks(p)[0]?.x).toBeCloseTo(T0, 9);
  });

  it('pendule : petites oscillations de période 2π√(L/g)', () => {
    const m = MODELS.pendule;
    if (!m) throw new Error('modèle');
    const p = { L: 1, th0: 5, h: 0 };
    const T0 = 2 * Math.PI * Math.sqrt(1 / G);
    expect(m.curve.y(T0, p)).toBeCloseTo(5, 1);
    expect(m.curve.y(T0 / 2, p)).toBeCloseTo(-5, 1);
    expect(m.scene(0.3, { L: 1, th0: 30, h: 0 }).some((i) => i.t === 'arc')).toBe(true);
  });

  it('chute avec frottement : vitesse limite mg/k', () => {
    const m = MODELS.chute;
    if (!m) throw new Error('modèle');
    const p = { m: 0.1, k: 0.2 };
    expect(m.curve.y(0, p)).toBe(0);
    expect(m.curve.y(100, p)).toBeCloseTo((0.1 * G) / 0.2, 6);
    expect(m.curve.y(0.5, p)).toBeCloseTo(4.9 * (1 - Math.exp(-1)), 6);
    expect(m.scene(m.tmax(p), p).filter((i) => i.t === 'circle').length).toBe(22);
  });

  it('charge du condensateur : 63 % de E à t = τ', () => {
    const m = MODELS.rc;
    if (!m) throw new Error('modèle');
    const p = { E: 6, R: 1, C: 100 };
    expect(m.tmax(p)).toBeCloseTo(0.5, 9);
    expect(m.curve.y(0.1, p)).toBeCloseTo(6 * (1 - Math.exp(-1)), 9);
    expect(m.scene(0, p).some((i) => i.t === 'vec')).toBe(true);
    expect(m.scene(10, p).some((i) => i.t === 'vec')).toBe(false);
  });

  it('décroissance radioactive : N0/2 à t½, mêmes noyaux à chaque lecture', () => {
    const m = MODELS.radioactivite;
    if (!m) throw new Error('modèle');
    const p = { t12: 10 };
    expect(m.curve.y(10, p)).toBeCloseTo(50, 9);
    const live = (t: number): number => m.scene(t, p).filter((i) => i.t === 'circle' && i.color === 3).length;
    expect(live(0)).toBe(100);
    expect(live(10)).toBeGreaterThan(30);
    expect(live(10)).toBeLessThan(70);
    expect(live(10)).toBe(live(10));
    expect(m.readout(10, p)[1]?.[1]).toBe(live(10));
  });

  it('onde progressive : le point M reproduit la source avec un retard d/v', () => {
    const m = MODELS.onde;
    if (!m) throw new Error('modèle');
    const p = { lambda: 0.4, v: 1, A: 2, d: 0.6 };
    expect(m.curve.y(0.5, p)).toBe(0);
    expect(m.curve.y(0.6 + 0.1, p)).toBeCloseTo(2, 9); // quart de période après l'arrivée
    expect(m.curve.marks(p)[0]?.x).toBeCloseTo(0.6, 9);
  });

  it('intégration mise en cache', () => {
    const a = integrate('test', (x) => -x, 1, 1);
    expect(integrate('test', () => 0, 0, 1)).toBe(a);
  });
});

describe('bloc @animation', () => {
  it('modèle, paramètres sur une ligne ou plusieurs, courbe masquée', () => {
    const diag: Diagnostic[] = [];
    const a = parseAnimation(lines('modele: ressort | k = 30 ; m = 0,2\nx0: 3\ncourbe: non'), 1, diag);
    expect(diag).toEqual([]);
    expect(a?.params).toMatchObject({ k: 30, m: 0.2, x0: 3, h: 0 });
    expect(a?.courbe).toBe(false);
  });

  it('erreurs claires', () => {
    expect(errors('modele: toupie')[0]).toContain('Modèle d’animation inconnu');
    expect(errors('modele: ressort\nzz: 1')[0]).toContain('Paramètre inconnu');
    expect(errors('k: 20')[0]).toContain('sans modèle');
    expect(errors('% rien')[0]).toContain('sans modèle');
    expect(errors('modele: ressort\nk: 500')[0]).toContain('entre 5 et 100');
    expect(errors('modele: ressort\nk')[0]).toContain('entre 5 et 100');
    expect(errors('modele: rc\nZ: 1')[0]).toContain('E, R, C');
  });

  it('diagnostics du cours', () => {
    const L = parseLesson('::: etape 1 A\n@animation\nmodele: toupie\n@fin\n:::\n');
    expect(sciDiagnostics(L).map((d) => d.line)).toEqual([3]);
  });
});

describe('lecteur', () => {
  const sci = (body: string): Sci =>
    parseLesson(`::: etape 1 A\n@animation\n${body}\n@fin\n:::\n`).steps[0]?.blocks[0] as Sci;
  const send = (el: HTMLElement, detail: object): void => {
    el.dispatchEvent(new CustomEvent('anim-cmd', { detail }));
  };

  it('pas à pas, retour, ralenti, paramètres, état publié', () => {
    const el = renderAnimation(sci('modele: ressort'));
    document.body.append(el);
    const states: AnimState[] = [];
    el.addEventListener('anim-state', (e) => states.push((e as CustomEvent<AnimState>).detail));
    expect(el.querySelector('.anim-read')?.textContent).toContain('= 0 s');
    send(el, { action: 'step' });
    expect(states.at(-1)?.t).toBeGreaterThan(0);
    send(el, { action: 'back' });
    send(el, { action: 'back' });
    expect(states.at(-1)?.t).toBe(0);
    send(el, { action: 'slow' });
    expect(states.at(-1)?.speed).toBe(0.5);
    send(el, { action: 'param', id: 'k', value: 1000 });
    expect(states.at(-1)?.params.find((p) => p.id === 'k')?.value).toBe(100);
    send(el, { action: 'param', id: 'zz', value: 1 });
    send(el, { action: 'state' });
    expect(states.at(-1)?.title).toBe('Pendule élastique horizontal');
    const range = el.querySelector<HTMLInputElement>('input[type=range]');
    if (!range) throw new Error('curseur');
    range.value = '40';
    range.dispatchEvent(new Event('input'));
    expect(states.at(-1)?.params[0]?.value).toBe(40);
    el.remove();
  });

  it('lecture puis pause, retour au début', async () => {
    vi.useFakeTimers();
    const el = renderAnimation(sci('modele: chute'));
    document.body.append(el);
    const seen: AnimState[] = [];
    el.addEventListener('anim-state', (e) => seen.push((e as CustomEvent<AnimState>).detail));
    const last = (): AnimState | undefined => seen.at(-1);
    el.querySelector<HTMLButtonElement>('[aria-label="Lecture"]')?.click();
    expect(last()?.playing).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    send(el, { action: 'toggle' });
    expect(last()?.playing).toBe(false);
    send(el, { action: 'reset' });
    expect(last()?.t).toBe(0);
    vi.useRealTimers();
    el.remove();
  });

  it('erreur affichée à la place de l’animation', () => {
    expect(renderAnimation(sci('modele: toupie')).className).toBe('err bk');
  });
});
