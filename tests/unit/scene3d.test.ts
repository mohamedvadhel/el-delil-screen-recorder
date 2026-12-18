// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseLesson, type Block, type Diagnostic } from '../../src/core';
import {
  compacite,
  extent,
  lookAt,
  mul4,
  normalMatrix,
  parseScene3d,
  perspective,
  project,
  segment,
  sphereAt,
  sphereMesh,
  tubeMesh,
  v3,
  type Scene3,
  type Scene3Item
} from '../../src/core/scene3d';
import { sciDiagnostics } from '../../src/core/sci';
import { renderScene3d, rgb } from '../../src/render/scene3d';

type Sci = Extract<Block, { t: 'sci' }>;

const lines = (src: string): { text: string; line: number }[] =>
  src.split('\n').map((text, i) => ({ text, line: i + 2 }));
const items = (src: string): Scene3Item[] => {
  const diag: Diagnostic[] = [];
  const r = parseScene3d(lines(src), 1, diag);
  expect(diag).toEqual([]);
  if (!r) throw new Error('scène attendue');
  return r;
};
const scene = (src: string): Scene3 => {
  const s = items(src).find((i) => i.t === 'scene3d');
  if (s?.t !== 'scene3d') throw new Error('scène attendue');
  return s.scene;
};
const errors = (src: string): string[] => {
  const diag: Diagnostic[] = [];
  expect(parseScene3d(lines(src), 1, diag)).toBeNull();
  return diag.map((d) => d.message);
};
const angle = (a: number[], b: number[]): number =>
  (Math.acos(v3.dot(v3.unit(a as never), v3.unit(b as never))) * 180) / Math.PI;

describe('mathématiques', () => {
  it('projection : le centre visé tombe au milieu de l’écran', () => {
    const vp = mul4(perspective(0.6, 4 / 3, 0.1, 100), lookAt([3, 2, 5], [0, 0, 0], [0, 1, 0]));
    const q = project(vp, [0, 0, 0]);
    expect(q?.[0]).toBeCloseTo(0.5);
    expect(q?.[1]).toBeCloseTo(0.5);
    expect(project(vp, [30, 20, 50])).toBeNull();
  });

  it('segment et normales', () => {
    const m = segment([1, 0, 0], [1, 0, 2], 0.5);
    // l'extrémité z = 1 de l'unité arrive en b
    expect([m[8], m[9], m[10]]).toEqual([0, 0, 2]);
    expect([m[12], m[13], m[14]]).toEqual([1, 0, 0]);
    const n = normalMatrix(sphereAt([0, 0, 0], 2));
    expect(n[0]).toBeCloseTo(0.5);
    const z = segment([0, 0, 0], [0, 0, 1], 1);
    expect(Math.hypot(z[0] ?? 0, z[1] ?? 0, z[2] ?? 0)).toBeCloseTo(1);
    expect(segment([0, 0, 0], [1, 0, 0], 1)[8]).toBeCloseTo(1);
  });

  it('maillages et étendue', () => {
    const s = sphereMesh(8, 6);
    expect(s.pos.length).toBe(9 * 7 * 3);
    expect(Math.max(...s.idx)).toBeLessThan(s.pos.length / 3);
    const t = tubeMesh(8, true);
    expect(Math.max(...t.idx)).toBeLessThan(t.pos.length / 3);
    expect(extent([]).r).toBe(1);
    expect(extent([{ t: 'text', p: [2, 0, 0], text: 'x', color: 'ink' }]).c).toEqual([2, 0, 0]);
  });

  it('compacités des mailles cubiques', () => {
    expect(compacite(1, 0.5)).toBeCloseTo(Math.PI / 6);
    expect(compacite(2, Math.sqrt(3) / 4)).toBeCloseTo(0.68, 2);
    expect(compacite(4, Math.sqrt(2) / 4)).toBeCloseTo(0.74, 2);
  });
});

describe('scènes', () => {
  it('molécules : géométrie VSEPR', () => {
    const ch4 = scene('molecule: CH4');
    const hs = ch4.objects.filter((o) => o.t === 'sphere' && o.color === 'H');
    expect(hs).toHaveLength(4);
    const [a, b] = hs.map((o) => (o.t === 'sphere' ? o.c : [0, 0, 0]));
    expect(angle(a ?? [], b ?? [])).toBeCloseTo(109.47, 1);
    expect(ch4.notes[0]).toContain('tétraédrique');
    const h2o = scene('molecule: h2o').objects.filter((o) => o.t === 'sphere' && o.color === 'H');
    const [h1, h2] = h2o.map((o): number[] => (o.t === 'sphere' ? o.c : []));
    expect(angle(h1 ?? [], h2 ?? [])).toBeCloseTo(104.5, 1);
    // liaisons multiples : 2 cylindres par double liaison, 3 pour la triple
    expect(scene('molecule: CO2').objects.filter((o) => o.t === 'cylinder')).toHaveLength(4);
    expect(scene('molecule: C2H2').objects.filter((o) => o.t === 'cylinder')).toHaveLength(5);
    for (const m of ['NH3', 'HCl', 'BF3', 'PCl5', 'SF6', 'C2H4'])
      expect(scene(`molecule: ${m}`).objects.length).toBeGreaterThan(2);
  });

  it('chiralité : deux énantiomères de part et d’autre du miroir', () => {
    const s = scene('molecule: CHFClBr | miroir');
    expect(s.objects.filter((o) => o.t === 'sphere')).toHaveLength(10);
    expect(s.objects.some((o) => o.t === 'line')).toBe(true);
    expect(s.notes[1]).toContain('énantiomères');
  });

  it('cristaux', () => {
    const cfc = scene('cristal: cfc');
    expect(cfc.objects.filter((o) => o.t === 'sphere')).toHaveLength(14);
    expect(cfc.objects.filter((o) => o.t === 'line')).toHaveLength(12);
    expect(cfc.notes[1]).toContain('0{,}74');
    expect(scene('cristal: cubique centré | compact').notes[0]).toContain('Z = 2');
    expect(scene('cristal: cubique').notes[0]).toContain('coordinence } 6');
    expect(scene('cristal: NaCl').objects.filter((o) => o.t === 'sphere')).toHaveLength(14 + 13);
  });

  it('ADN, particule, saisons', () => {
    const adn = scene('adn: ATGC');
    expect(adn.objects.filter((o) => o.t === 'cylinder' && o.r === 0.07)).toHaveLength(8);
    expect(scene('adn: 12').notes[0]).toContain('12 paires');
    const p = scene('particule: m=9.1e-31 ; q=-1.6e-19 ; v=1e7 ; B=0.01 ; angle=90');
    expect(p.notes[0]).toContain('R = ');
    expect(p.notes[1]).toContain('circulaire');
    expect(scene('particule: angle=30').notes[1]).toContain('Hélice');
    expect(scene('saisons').objects.filter((o) => o.t === 'text')).toHaveLength(4);
  });

  it('vue, étiquettes, titre et pauses', () => {
    const r = items('molecule: NH3\nvue: dessus\netiquettes: non\ntitre: Ammoniac\npause\n% c\ncristal: cs');
    expect(r.map((i) => i.t)).toEqual(['scene3d', 'pause', 'scene3d']);
    const s = r[0];
    expect(s?.t === 'scene3d' && [s.scene.view, s.scene.labels, s.scene.title]).toEqual(['dessus', false, 'Ammoniac']);
  });

  it('erreurs situées', () => {
    expect(errors('')[0]).toContain('vide');
    expect(errors('molecule: XeF4')[0]).toContain('Molécules : CH4');
    expect(errors('cristal: hc')[0]).toContain('inconnu');
    expect(errors('adn: AUG')[0]).toContain('A, C, G, T');
    expect(errors('particule: v=-1')[0]).toContain('m, v, B > 0');
    expect(errors('particule: v=abc')[0]).toContain('nombre attendu');
    expect(errors('particule: =3')[0]).toContain('nom=valeur');
    expect(errors('vue: face')[0]).toContain('suit une scène');
    expect(errors('saisons\nvue: biais')[0]).toContain('face, dessus');
    expect(errors('planete: mars')[0]).toContain('inconnue');
  });

  it('diagnostics du cours', () => {
    const lesson = parseLesson('::: etape 1 M\n@3d\nmolecule: O3\n@fin\n:::');
    expect(sciDiagnostics(lesson).map((d) => d.message)[0]).toContain('« O3 » inconnue');
  });
});

describe('rendu', () => {
  const block = (src: string): Sci => ({ t: 'sci', line: 1, kind: 'scene3d', body: lines(src) });

  it('couleurs CSS', () => {
    expect(rgb('#ff0000')).toEqual([1, 0, 0]);
    expect(rgb('#0f0')).toEqual([0, 1, 0]);
    expect(rgb('rgb(0, 0, 255)')).toEqual([0, 0, 1]);
    expect(rgb('bleu')).toBeNull();
  });

  it('sans WebGL : message, vues et résultats restent', () => {
    const el = renderScene3d(block('molecule: CH4\npause\ncristal: cfc'));
    expect(el.querySelectorAll('.s3')).toHaveLength(2);
    expect(el.querySelector('.s3')?.getAttribute('aria-label')).toBe('Scène 3D : Molécule méthane');
    expect(el.querySelector('.s3-off')?.textContent).toContain('WebGL');
    expect(el.querySelectorAll('.s3-n')).toHaveLength(3);
    expect([...el.querySelectorAll('.s3 .anim-b')].map((b) => b.textContent).slice(0, 5)).toEqual([
      'Face',
      'Dessus',
      'Profil',
      'Perspective',
      'Rotation'
    ]);
    expect(el.querySelector('.pz')).not.toBeNull();
  });

  it('erreur lisible', () => {
    expect(renderScene3d(block('rien')).textContent).toContain('Scène 3D : Ligne de scène 3D inconnue');
  });
});

describe('moteur WebGL (contexte simulé)', () => {
  /** Contexte WebGL factice : constantes numériques, fonctions sans effet qui comptent les tracés. */
  const fakeGl = (): { gl: unknown; draws: () => number } => {
    let draws = 0;
    const gl = new Proxy(
      {},
      {
        get: (_t, k) => {
          if (typeof k !== 'string') return undefined;
          if (/^[A-Z_0-9]+$/.test(k)) return 1;
          if (k === 'getAttribLocation') return () => 0;
          if (k === 'drawElements' || k === 'drawArrays')
            return () => {
              draws++;
            };
          return () => ({});
        }
      }
    );
    return { gl, draws: () => draws };
  };
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });
  const mount = (src: string): { el: HTMLElement; draws: () => number } => {
    const f = fakeGl();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => f.gl as never);
    const el = renderScene3d({ t: 'sci', line: 1, kind: 'scene3d', body: lines(src) });
    document.body.append(el);
    return { el, draws: f.draws };
  };
  const left = (el: Element | null | undefined): string => (el as HTMLElement | null)?.style.left ?? '';

  it('dessine, projette les étiquettes et tourne à la main', async () => {
    const { el, draws } = mount('molecule: CH4');
    const label = el.querySelectorAll('.s3-t')[1];
    await vi.waitFor(() => expect(left(label)).not.toBe(''));
    expect(draws()).toBeGreaterThan(5);
    const before = left(label);
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 10, clientY: 10 }));
    canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: 90, clientY: 30 }));
    canvas.dispatchEvent(new PointerEvent('pointerup'));
    canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 30 }));
    await vi.waitFor(() => expect(left(label)).not.toBe(before));
    const turned = left(label);
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.anim-b')];
    buttons[1]?.click(); // dessus
    await vi.waitFor(() => expect(left(label)).not.toBe(turned));
    const spin = buttons[4];
    spin?.click();
    expect(spin?.getAttribute('aria-pressed')).toBe('true');
    const n = draws();
    await vi.waitFor(() => expect(draws()).toBeGreaterThan(n + 10));
    spin?.click();
    expect(spin?.getAttribute('aria-pressed')).toBe('false');
  });

  it('traits, flèches et textes', async () => {
    const { el, draws } = mount('cristal: cfc\nparticule: angle=45\nsaisons\nvue: dessus');
    await vi.waitFor(() => expect(draws()).toBeGreaterThan(30));
    expect(el.querySelectorAll('.s3-tip').length).toBeGreaterThan(0);
    expect([...el.querySelectorAll('.s3-t')].map((t) => t.textContent)).toContain('solstice de juin');
  });

  it('scène hors de la page : dessin différé', async () => {
    const f = fakeGl();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => f.gl as never);
    const el = renderScene3d({ t: 'sci', line: 1, kind: 'scene3d', body: lines('adn: 6') });
    await new Promise((r) => setTimeout(r, 60));
    expect(f.draws()).toBe(0);
    document.body.append(el);
    el.querySelector('.s3')?.dispatchEvent(new PointerEvent('pointerenter'));
    await vi.waitFor(() => expect(f.draws()).toBeGreaterThan(0));
  });

  it('contexte refusé par le navigateur', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('refusé');
    });
    const el = renderScene3d({ t: 'sci', line: 1, kind: 'scene3d', body: lines('molecule: H2O') });
    expect(el.querySelector('.s3-off')).not.toBeNull();
  });
});
