import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS } from '../../src/core/anim';
import {
  axisField,
  beam,
  beams,
  coilField,
  cyclotron,
  lenz,
  loopField,
  lorentzForce,
  magnetism
} from '../../src/core/magnetism';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

const e = 1.602177e-19,
  me = 9.10938e-31,
  mp = 1.672622e-27,
  mu0 = 4e-7 * Math.PI;

it('oriente la force de Lorentz selon q v ∧ B', () => {
  // Proton vers +x, B sortant : la force est dirigée vers −y et vaut e v B.
  const F = lorentzForce(0, { q: 1, v: 5, B: 0.5 });
  expect(F[0]).toBeCloseTo(0, 12);
  expect(F[1] * 1e-12).toBeCloseTo(-e * 5e6 * 0.5, 25);
  for (const alpha of [30, 135, 250]) {
    const f = lorentzForce(alpha, { q: -2, v: 3, B: -0.7 });
    expect(f[0] * Math.cos((alpha * Math.PI) / 180) + f[1] * Math.sin((alpha * Math.PI) / 180)).toBeCloseTo(0, 12);
    expect(Math.hypot(...f) * 1e-12).toBeCloseTo(2 * e * 3e6 * 0.7, 25);
  }
  expect(Math.hypot(...lorentzForce(80, { q: 0, v: 5, B: 1 }))).toBe(0);
});

it('donne des rayons proportionnels à la vitesse et une période commune', () => {
  const p = { B: 2, v1: 1.5, v2: 3, v3: 4.5 };
  const { period } = beams(0, p);
  const [r1, r2, r3] = [0, 1, 2].map((i) => beam(0, p, i).r) as [number, number, number];
  // R = m v / (e B) en mm, T = 2π m / (e B) en ns.
  expect(r2).toBeCloseTo(((me * 3e6) / (e * 2e-3)) * 1e3, 4);
  expect(period).toBeCloseTo(((2 * Math.PI * me) / (e * 2e-3)) * 1e9, 3);
  expect(r3 / r1).toBeCloseTo(3, 12);
  for (const t of [0.1 * period, 0.3 * period]) {
    for (const el of beams(t, p).electrons) {
      // Électron (charge négative), B sortant : centre du cercle à gauche du point d’entrée.
      expect(Math.hypot(el.pos[0] + el.r, el.pos[1])).toBeCloseTo(el.r, 9);
      expect(el.acc[0] * el.vel[0] + el.acc[1] * el.vel[1]).toBeCloseTo(0, 9);
    }
  }
  // Tous ressortent ensemble après un demi-tour, à 2R du point d’entrée.
  for (const el of beams(period / 2, p).electrons) {
    expect(el.pos[0]).toBeCloseTo(-2 * el.r, 9);
    expect(el.pos[1]).toBeCloseTo(0, 9);
  }
  expect(beam(0.7 * period, p, 0).vel).toEqual([0, -1.5]);
  // Champ entrant : déviation de l’autre côté.
  const T = beams(0, { ...p, B: -2 }).period;
  expect(beam(T / 2, { ...p, B: -2 }, 0).pos[0]).toBeGreaterThan(0);
});

it('accélère le proton du cyclotron de qU par passage à fréquence constante', () => {
  const p = { B: 1, U: 50, R: 20 };
  const s = cyclotron(0, p);
  expect(s.f * 1e6).toBeCloseTo((e * 1) / (2 * Math.PI * mp), -3);
  expect(s.Emax).toBeCloseTo(((e * 0.2 ** 2) / (2 * mp)) * 1e-6, 2);
  expect(s.r).toBeCloseTo((100 * Math.sqrt((2 * e * 50e3) / mp)) / ((e / mp) * 1), 2);
  const exit = cyclotron(s.exit, p);
  expect(exit.E).toBeCloseTo((exit.n * 50) / 1000, 12);
  expect(exit.E).toBeLessThanOrEqual(s.Emax);
  for (let k = 1; k < s.n; k++) {
    const a = cyclotron((k - 0.5) * s.half, p);
    expect(a.r / s.r).toBeCloseTo(Math.sqrt(k), 9);
    // Chaque demi-tour se termine dans l’intervalle entre les dees.
    const b = cyclotron(k * s.half - 1e-9, p);
    expect(Math.abs(b.pos[0])).toBeCloseTo(s.gap / 2, 4);
  }
  // La trajectoire reste dans les dees jusqu’à l’extraction.
  for (let t = 0; t <= s.exit; t += s.half / 7) {
    const q = cyclotron(t, p);
    expect(Math.hypot(Math.abs(q.pos[0]) - s.gap / 2, q.pos[1])).toBeLessThanOrEqual(20 + 1e-9);
  }
  expect(cyclotron(s.exit + 10, p).out).toBe(true);
});

it('calcule le champ d’une spire et d’un solénoïde', () => {
  // Spire : sur l’axe, μ0 I a² / (2 (a² + z²)^{3/2}) ; hors de l’axe, comparaison avec Biot et Savart.
  const a = 0.03,
    I = 2;
  expect(loopField(a, I, 0, 0.02)[1]).toBeCloseTo((mu0 * I * a * a) / (2 * (a * a + 0.0004) ** 1.5), 12);
  const [r, z] = [0.02, 0.015];
  let Br = 0,
    Bz = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const phi = ((i + 0.5) * 2 * Math.PI) / n;
    // dl ∧ d avec dl = (−sin φ, cos φ, 0) a dφ et d = M − P.
    const k = (a * 2 * Math.PI) / n;
    const [lx, ly] = [-Math.sin(phi) * k, Math.cos(phi) * k];
    const [dx, dy] = [r - a * Math.cos(phi), -a * Math.sin(phi)];
    const d3 = Math.hypot(dx, dy, z) ** 3;
    Br += (ly * z) / d3;
    Bz += (lx * dy - ly * dx) / d3;
  }
  const [br, bz] = loopField(a, I, r, z);
  expect(br).toBeCloseTo((mu0 / (4 * Math.PI)) * I * Br, 10);
  expect(bz).toBeCloseTo((mu0 / (4 * Math.PI)) * I * Bz, 10);
  // Solénoïde : formule exacte sur l’axe et somme des spires concordantes.
  const p = { I: 2, N: 500, L: 20, R: 3 };
  const inf = ((mu0 * 500 * 2) / 0.2) * 1000;
  expect(axisField(0, p)).toBeCloseTo((inf * 10) / Math.hypot(10, 3), 9);
  expect(axisField(10, p)).toBeCloseTo((inf / 2) * (20 / Math.hypot(20, 3)), 9);
  expect(coilField(0, 0, p)[1] / axisField(0, p)).toBeCloseTo(1, 3);
  expect(coilField(0, 30, p)[1] / axisField(30, p)).toBeCloseTo(1, 3);
  expect(axisField(0, { ...p, I: -2 })).toBeCloseTo(-axisField(0, p), 12);
});

it('suit la loi de Lenz quand l’aimant traverse la bobine', () => {
  const p = { v: 1, pole: 1, m: 2, N: 400, a: 2, R: 20 };
  const A = 0.02;
  // Flux d’un dipôle à travers une spire, comparé à l’intégrale de Bz sur le disque.
  const z = 0.013;
  let flux = 0;
  const n = 20000;
  for (let i = 0; i < n; i++) {
    const rho = ((i + 0.5) * A) / n;
    const d = Math.hypot(rho, z);
    flux += ((mu0 * 2) / (4 * Math.PI)) * ((3 * z * z - d * d) / d ** 5) * 2 * Math.PI * rho * (A / n);
  }
  const t = (z + 0.12) / 1;
  expect(lenz(t, p).flux).toBeCloseTo(400 * flux, 8);
  // e = −dΦ/dt, nulle au centre, impaire autour du centre.
  for (const time of [0.05, 0.1, 0.13, 0.2]) {
    const h = 1e-6;
    expect(lenz(time, p).e).toBeCloseTo(-(lenz(time + h, p).flux - lenz(time - h, p).flux) / (2 * h), 6);
  }
  expect(lenz(0.12, p).e).toBeCloseTo(0, 12);
  expect(lenz(0.1, p).e).toBeCloseTo(-lenz(0.14, p).e, 12);
  // Pôle nord qui approche : courant négatif (moment induit vers l’aimant), la bobine le repousse.
  const near = lenz(0.1, p);
  expect(near.i).toBeLessThan(0);
  expect(near.F).toBeLessThan(0);
  expect(lenz(0.14, p).F).toBeLessThan(0);
  expect(lenz(0.1, { ...p, pole: -1 }).i).toBeGreaterThan(0);
  // Puissance mécanique fournie = puissance électrique dissipée.
  expect(-near.F * 1).toBeCloseTo(near.e * near.i, 12);
});

it('range les cinq modèles en physique, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/electromagnetisme-classique.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(5);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of Object.keys(magnetism)) {
    const m = MODELS[id];
    if (!m) throw Error(id);
    expect(search(id, 'Physique').some((s) => s.model === m)).toBe(true);
    for (const spec of m.params)
      for (const v of [spec.min, spec.max]) {
        const params = { ...defaults(m), [spec.id]: v };
        expect(decodeSimulation(encodeSimulation({ model: m, params, courbe: true })).params).toEqual(params);
        for (const t of [m.axis?.min ?? 0, m.tmax(params), m.checkpoint?.(params).t ?? 0]) {
          expect(m.scene(t, params).length).toBeGreaterThan(0);
          expect(m.readout(t, params).every((r) => Number.isFinite(r[1]))).toBe(true);
          expect(Number.isFinite(m.curve.y(t, params))).toBe(true);
        }
      }
  }
});
