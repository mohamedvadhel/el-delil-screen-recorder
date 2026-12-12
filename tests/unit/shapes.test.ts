import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/ink/geometry';
import { recognize, resample } from '../../src/ink/shapes';

/** Bruit déterministe, comme une main qui tremble un peu. */
function jitter(pts: Vec[], amp: number): Vec[] {
  let s = 7;
  const r = (): number => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647 - 0.5) * 2 * amp;
  };
  return pts.map(([x, y]) => [x + r(), y + r()]);
}
function ring(cx: number, cy: number, rx: number, ry: number, ang = 0, n = 80, over = 1.05): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2 * over;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    out.push([cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)]);
  }
  return out;
}
function path(corners: Vec[], per = 20): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const a = corners[i] as Vec;
    const b = corners[i + 1] as Vec;
    for (let k = 0; k < per; k++) out.push([a[0] + ((b[0] - a[0]) * k) / per, a[1] + ((b[1] - a[1]) * k) / per]);
  }
  out.push(corners[corners.length - 1] as Vec);
  return out;
}

describe('formes nettes', () => {
  it('répartit les points régulièrement', () => {
    const r = resample(
      [
        [0, 0],
        [1, 0],
        [1, 1]
      ],
      5
    );
    expect(r).toHaveLength(5);
    expect(r[2]?.[0]).toBeCloseTo(1);
    expect(r[2]?.[1]).toBeCloseTo(0);
  });

  it('redresse un trait presque droit et l’aimante à l’horizontale', () => {
    const r = recognize(
      jitter(
        path([
          [0.1, 0.2],
          [0.5, 0.21]
        ]),
        0.002
      )
    );
    expect(r?.kind).toBe('ligne');
    expect(r?.pts[1]?.[1]).toBeCloseTo(r?.pts[0]?.[1] ?? 0, 5);
  });

  it('ne touche pas à une courbe ouverte', () => {
    const arc = ring(0.5, 0.5, 0.2, 0.2, 0, 40, 0.5);
    expect(recognize(arc)).toBeNull();
  });

  it('reconnaît un cercle', () => {
    const r = recognize(jitter(ring(0.5, 0.5, 0.1, 0.1), 0.003));
    expect(r?.kind).toBe('cercle');
    expect(r?.t).toBe('ellipse');
    const [a, b] = r?.pts ?? [];
    expect((b?.[0] ?? 0) - (a?.[0] ?? 0)).toBeCloseTo(0.2, 1);
  });

  it('reconnaît un cercle pas tout à fait refermé', () => {
    expect(recognize(jitter(ring(0.5, 0.5, 0.1, 0.1, 0, 80, 0.93), 0.002))?.kind).toBe('cercle');
  });

  it('reconnaît une ellipse tournée', () => {
    const r = recognize(jitter(ring(0.5, 0.5, 0.2, 0.08, 0.6), 0.002));
    expect(r?.kind).toBe('ellipse');
    expect(r?.t).toBe('poly');
  });

  it('reconnaît un rectangle droit et un rectangle tourné', () => {
    const sq = recognize(
      jitter(
        path([
          [0.1, 0.1],
          [0.4, 0.1],
          [0.4, 0.3],
          [0.1, 0.3],
          [0.1, 0.105]
        ]),
        0.003
      )
    );
    expect(sq).toMatchObject({ t: 'rect', kind: 'rectangle' });
    const c = Math.cos(0.4);
    const s = Math.sin(0.4);
    const rot = (x: number, y: number): Vec => [0.5 + x * c - y * s, 0.5 + x * s + y * c];
    const tilted = recognize(
      path([rot(-0.15, -0.1), rot(0.15, -0.1), rot(0.15, 0.1), rot(-0.15, 0.1), rot(-0.15, -0.095)])
    );
    expect(tilted).toMatchObject({ t: 'poly', kind: 'rectangle' });
    expect(tilted?.pts).toHaveLength(5);
  });

  it('reconnaît un triangle', () => {
    const r = recognize(
      jitter(
        path([
          [0.3, 0.1],
          [0.5, 0.4],
          [0.1, 0.4],
          [0.3, 0.105]
        ]),
        0.003
      )
    );
    expect(r?.kind).toBe('triangle');
    expect(r?.pts).toHaveLength(4);
  });

  it('ignore les petits gestes et les gribouillis', () => {
    expect(recognize(ring(0.5, 0.5, 0.002, 0.002))).toBeNull();
    const zigzag = path([
      [0.1, 0.1],
      [0.2, 0.3],
      [0.3, 0.1],
      [0.4, 0.3],
      [0.5, 0.1]
    ]);
    expect(recognize(zigzag)).toBeNull();
  });
});
