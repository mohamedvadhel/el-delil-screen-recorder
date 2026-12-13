import { describe, expect, it } from 'vitest';
import {
  GuidedStroke,
  PROTRACTOR_R,
  RULER,
  arcPoints,
  edges,
  magnet,
  nearestEdge,
  project,
  roundAngle,
  turn,
  type Instrument
} from '../../src/ink/instruments';

const first = <T>(a: readonly T[]): T => {
  const v = a[0];
  if (v === undefined) throw new Error('bord attendu');
  return v;
};
const ruler: Instrument = { k: 'regle', x: 100, y: 100, a: 0, r: 0 };

describe('instruments de géométrie', () => {
  it('donne les bords de la règle, tournée ou non', () => {
    const [top, bottom] = edges(ruler);
    expect(top).toEqual({ k: 'line', a: [100, 100], b: [100 + RULER.len, 100] });
    expect(bottom?.k).toBe('line');
    const [t90] = edges({ ...ruler, a: 90 });
    if (t90?.k !== 'line') throw new Error('bord attendu');
    expect(t90.b[0]).toBeCloseTo(100, 6);
    expect(t90.b[1]).toBeCloseTo(100 + RULER.len, 6);
    expect(edges({ k: 'compas', x: 0, y: 0, a: 0, r: 50 })).toEqual([]);
    expect(edges({ k: 'equerre', x: 0, y: 0, a: 0, r: 0 })).toHaveLength(3);
  });

  it('choisit le bord proche et y projette le stylo', () => {
    const list = edges(ruler);
    expect(nearestEdge(list, [200, 80])).toBe(list[0]);
    expect(nearestEdge(list, [200, 20])).toBeNull();
    expect(project(first(list), [50, 90])).toEqual([100, 100]);
  });

  it('trace un segment droit le long de la règle, aimanté sur un point', () => {
    const g = new GuidedStroke(first(edges(ruler)), [150, 92], [[300, 104]]);
    g.move([297, 85]);
    expect(g.path()).toEqual([
      [150, 100],
      [300, 100]
    ]);
    expect(g.length()).toBe(150);
  });

  it('suit la mine du compas sur plus d’un demi-tour, sans dépasser un tour', () => {
    const g = new GuidedStroke({ k: 'arc', c: [0, 0], r: 10, a0: 0, a1: 2 * Math.PI }, [10, 0]);
    for (let i = 1; i <= 30; i++) {
      const a = (i / 30) * Math.PI * 1.5;
      g.move([Math.cos(a) * 10, Math.sin(a) * 10]);
    }
    expect(g.length()).toBeCloseTo(15 * Math.PI, 6);
    for (let i = 1; i <= 40; i++) {
      const a = Math.PI * 1.5 + (i / 40) * Math.PI;
      g.move([Math.cos(a), Math.sin(a)]);
    }
    expect(g.length()).toBeCloseTo(20 * Math.PI, 6);
    expect(g.path().length).toBeLessThanOrEqual(65);
  });

  it('aide au calcul : arcs, angles ronds, aimant', () => {
    const pts = arcPoints([0, 0], 1, 0, Math.PI);
    expect(pts[0]).toEqual([1, 0]);
    expect(pts[pts.length - 1]?.[0]).toBeCloseTo(-1, 6);
    expect(turn(3, -3)).toBeCloseTo(2 * Math.PI - 6, 6);
    expect(roundAngle(46)).toBe(45);
    expect(roundAngle(50)).toBe(50);
    expect(roundAngle(-1)).toBe(0);
    expect(magnet([[0, 0]], [5, 5])).toEqual([0, 0]);
    expect(magnet([[0, 0]], [20, 0])).toBeNull();
  });

  it('guide le long du demi-cercle du rapporteur, sans en sortir', () => {
    const prot: Instrument = { k: 'rapporteur', x: 0, y: 0, a: 0, r: 0 };
    const [diam, arcEdge] = edges(prot);
    expect(diam?.k).toBe('line');
    if (arcEdge?.k !== 'arc') throw new Error('arc attendu');
    // un point sous le diamètre est ramené à l'extrémité la plus proche de l'arc
    const q = project(arcEdge, [100, 30]);
    expect(q[0]).toBeCloseTo(PROTRACTOR_R, 6);
    expect(q[1]).toBeCloseTo(0, 6);
    const q2 = project(arcEdge, [-100, 30]);
    expect(q2[0]).toBeCloseTo(-PROTRACTOR_R, 6);
    // départ en haut, on tourne loin vers la droite puis dessous : l'arc s'arrête au bord
    const g = new GuidedStroke(arcEdge, [0, -PROTRACTOR_R]);
    for (let i = 1; i <= 30; i++) {
      const a = -Math.PI / 2 + (i / 30) * Math.PI;
      g.move([Math.cos(a) * 50, Math.sin(a) * 50]);
    }
    expect(g.length()).toBeCloseTo((Math.PI / 2) * PROTRACTOR_R, 6);
  });
});
