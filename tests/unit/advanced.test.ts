import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS, type Params } from '../../src/core/anim';
import { advanced } from '../../src/core/advanced';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

const { laplace, rails, rlc, interferences } = advanced;
function model(id: string) {
  const m = MODELS[id];
  if (!m) throw Error(id);
  return m;
}
it('respecte le produit vectoriel, les longueurs en cm et la force en mN', () => {
  const y = laplace.curve.y;
  for (const t of [0, 180, 360]) expect(y(t, {})).toBe(0);
  expect(y(30, {})).toBeCloseTo(60);
  expect(y(90, {})).toBeCloseTo(120);
  expect(y(270, {})).toBeCloseTo(-120);
  expect(y(90, { B: -0.3 })).toBeCloseTo(-120);
  expect(y(90, { B: -0.3, I: -2 })).toBeCloseTo(120);
  expect(y(90, { L: 10 })).toBeCloseTo(60);
  expect(y(90, { I: 0 })).toBe(0);
  expect(y(90, { B: 0 })).toBe(0);
});
it('sur les rails, x est quadratique et change de signe avec le champ', () => {
  expect(rails.curve.y(1, {})).toBeCloseTo(0.3);
  expect(rails.curve.y(2, { B: -0.3 })).toBeCloseTo(-1.2);
  expect(rails.readout(2, {}).map((r) => r[1])).toEqual([2, 1.2, 1.2, 120, 0.6]);
  expect(rails.curve.y(2, { I: 0 })).toBe(0);
});
it('dessine les rails à l’échelle et arrête la barre à la butée', () => {
  const p = { I: 2, B: 0.3 };
  const end = rails.tmax(p);
  expect(rails.curve.y(end, p)).toBeCloseTo(0.45, 10);
  expect(rails.checkpoint?.(p)).toEqual({ t: end, label: 'Bout des rails' });
  expect(Math.abs(rails.curve.y(rails.tmax({ I: -4, B: 0.5 }), { I: -4, B: 0.5 }))).toBeCloseTo(0.45, 10);
  expect(rails.tmax({ I: 0, B: 0.3 })).toBe(5);
  // Même échelle pour l’écart des rails (20 cm) et pour le déplacement de la barre.
  const xs = (t: number) => {
    for (const s of rails.scene(t, p)) if (s.t === 'path' && s.color === 2 && s.pts.length === 5) return s.pts;
    return [];
  };
  const width = Math.max(...xs(0).map((q) => q[1])) - Math.min(...xs(0).map((q) => q[1]));
  const moved = (xs(end)[0]?.[0] ?? 0) - (xs(0)[0]?.[0] ?? 0);
  expect(moved / 0.45).toBeCloseTo(width / 0.22, 6);
});
it('le régime permanent vérifie la dynamique de la masse et la période imposée', () => {
  const m = model('forcee');
  for (const f of [0.2, 1, 2]) {
    const x = (t: number) => m.curve.y(t, { h: 2, f }) / 100;
    const t = 0.23,
      dt = 1e-4;
    const v = (x(t + dt) - x(t - dt)) / (2 * dt);
    const a = (x(t + dt) + x(t - dt) - 2 * x(t)) / (dt * dt);
    expect(0.5 * a + 2 * v + 20 * x(t)).toBeCloseTo(0.4 * Math.cos(2 * Math.PI * f * t), 5);
    expect(x(t + 1 / f)).toBeCloseTo(x(t), 9);
  }
});
function peak(id: string, p: Params) {
  const m = model(id);
  const f = m.checkpoint?.(p).t;
  if (f === undefined) throw Error('Pic absent');
  const height = m.curve.y(f, p);
  for (const delta of [-0.01, 0.01]) expect(height).toBeGreaterThan(m.curve.y(f + delta, p));
  return { f, height };
}
it('le maximum mécanique descend et se décale avec l’amortissement', () => {
  const low = peak('resonance', { h: 1 }),
    high = peak('resonance', { h: 4 });
  expect(high.height).toBeLessThan(low.height);
  expect(high.f).toBeLessThan(low.f);
  expect(low.f).toBeCloseTo(Math.sqrt(38) / (2 * Math.PI));
  expect(model('forcee').readout(0, { h: 1, f: low.f })[2]?.[1]).toBeCloseTo(low.height);
});
it('le maximum du courant RLC vaut U/R à la fréquence propre', () => {
  expect(rlc.curve.y(0, {})).toBe(0);
  for (const L of [50, 100, 200])
    for (const C of [50, 100, 200])
      for (const R of [10, 20, 60]) {
        const { f, height } = peak('rlc', { R, L, C });
        expect(f).toBeCloseTo(1 / (2 * Math.PI * Math.sqrt(L * C * 1e-9)));
        expect(height).toBeCloseTo(6000 / R);
      }
});
it('la superposition respecte le déphasage à tous les instants', () => {
  for (let i = 0; i < 30; i++) {
    const t = i / 10;
    expect(interferences.curve.y(t, { phase: 180 })).toBeCloseTo(0, 10);
    expect(interferences.curve.y(t, { phase: 360 })).toBeCloseTo(2 * Math.sin(2 * Math.PI * t), 10);
  }
  expect(interferences.readout(0, { phase: 90 }).at(-1)?.[1]).toBeCloseTo(Math.SQRT2);
});
it('retrouve les six modèles en physique, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/physique-avancee.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(7);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of ['laplace', 'rails', 'forcee', 'resonance', 'interferences', 'rlc']) {
    const m = model(id);
    expect(search(id, 'Physique').some((s) => s.model === m)).toBe(true);
    for (const spec of m.params)
      for (const v of [spec.min, spec.max]) {
        const params = { ...defaults(m), [spec.id]: v };
        const a = decodeSimulation(encodeSimulation({ model: m, params, courbe: true }));
        expect(a.params).toEqual(params);
        for (const t of [0, m.tmax(params), m.checkpoint?.(params).t ?? 0]) {
          expect(m.scene(t, params).length).toBeGreaterThan(0);
          expect(m.readout(t, params).every((r) => Number.isFinite(r[1]))).toBe(true);
        }
      }
  }
});
