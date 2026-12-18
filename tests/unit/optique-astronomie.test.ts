import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { sciDiagnostics } from '../../src/core/sci';
import { defaults, MODELS } from '../../src/core/anim';
import { image, optics, orbit, refract } from '../../src/core/optics';
import { decodeSimulation, encodeSimulation } from '../../src/core/simulation-file';
import { search } from '../../src/editor/simulations';

const rad = Math.PI / 180;

it('applique Snell-Descartes, l’angle limite et Fresnel', () => {
  const p = { n1: 1.5, n2: 1 };
  const s = refract(30, p);
  expect(1.5 * Math.sin(30 * rad)).toBeCloseTo(Math.sin(s.i2 * rad), 12);
  expect(s.limit).toBeCloseTo(Math.asin(1 / 1.5) / rad, 12);
  expect(refract(s.limit + 0.01, p).total).toBe(true);
  expect(refract(s.limit + 0.01, p).R).toBe(1);
  expect(refract(s.limit - 0.01, p).total).toBe(false);
  // Incidence normale : R = ((n1 − n2) / (n1 + n2))², soit 4 % entre verre et air.
  expect(refract(0, p).R).toBeCloseTo(0.04, 12);
  // Vers un milieu plus réfringent : pas d’angle limite, le rayon se rapproche de la normale.
  const back = refract(60, { n1: 1, n2: 1.5 });
  expect(Number.isNaN(back.limit)).toBe(true);
  expect(back.i2).toBeLessThan(60);
  // Incidence de Brewster : la composante p n’est pas réfléchie, R = rs² / 2.
  const brewster = Math.atan(1.5) / rad;
  const t = Math.asin(Math.sin(brewster * rad) / 1.5);
  const rs = (Math.cos(brewster * rad) - 1.5 * Math.cos(t)) / (Math.cos(brewster * rad) + 1.5 * Math.cos(t));
  expect(refract(brewster, { n1: 1, n2: 1.5 }).R).toBeCloseTo((rs * rs) / 2, 12);
});

it('place l’image donnée par la lentille convergente', () => {
  const p = { f: 10, h: 3 };
  // Objet à 2f : image réelle renversée de même taille à 2f.
  expect(image(-20, p).OA2).toBeCloseTo(20, 12);
  expect(image(-20, p).gamma).toBeCloseTo(-1, 12);
  for (const OA of [-45, -15, -6]) {
    const { OA2 } = image(OA, p);
    expect(1 / OA2 - 1 / OA).toBeCloseTo(1 / 10, 12);
  }
  // Entre le foyer et la lentille : image virtuelle, droite et agrandie (loupe).
  const loupe = image(-6, p);
  expect(loupe.real).toBe(false);
  expect(loupe.gamma).toBeCloseTo(2.5, 12);
  // Les trois rayons de construction se croisent en B′ : vérification dans la scène.
  const scene = MODELS.lentille?.scene(-15, p) ?? [];
  const tip = scene.find((s) => s.t === 'vec' && s.label === "B'");
  expect(tip && tip.t === 'vec' ? tip.b : null).toEqual([30, 2 * image(-15, p).h2]);
});

it('suit l’orbite elliptique selon les trois lois de Kepler', () => {
  const p = { hp: 500, ha: 35800 };
  const s = orbit(0, p);
  const GM = 398600.4418;
  // Troisième loi : T² / a³ = 4π² / GM quelle que soit l’orbite.
  expect(s.ratio).toBeCloseTo((4 * Math.PI ** 2) / GM, 15);
  expect(orbit(0, { hp: 2000, ha: 3000 }).ratio).toBeCloseTo((4 * Math.PI ** 2) / GM, 15);
  // Première loi : la Terre est à un foyer, r va de rP au périgée à rA à l’apogée.
  expect(s.r).toBeCloseTo(6871, 6);
  expect(orbit(s.T / 2, p).r).toBeCloseTo(6371 + 35800, 6);
  // Vis viva : v² = GM (2/r − 1/a) à chaque instant.
  for (const t of [0.7, 2.5, 6.1]) {
    const o = orbit(t, p);
    expect(o.v ** 2).toBeCloseTo(GM * (2 / o.r - 1 / o.a), 9);
  }
  // Deuxième loi : aires égales en des durées égales, près du périgée et près de l’apogée.
  const area = (t0: number, t1: number) => {
    let A = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = orbit(t0 + ((t1 - t0) * i) / n, p).pos;
      const [x1, y1] = orbit(t0 + ((t1 - t0) * (i + 1)) / n, p).pos;
      A += (x0 * y1 - x1 * y0) / 2;
    }
    return A;
  };
  const dt = s.T / 12;
  expect(area(0, dt) / area(s.T / 2, s.T / 2 + dt)).toBeCloseTo(1, 6);
  expect(area(0, dt)).toBeCloseTo(s.areal * dt * 3600, -3);
  // Altitudes inversées : même orbite.
  expect(orbit(1, { hp: 35800, ha: 500 }).pos).toEqual(orbit(1, p).pos);
});

it('range les trois modèles, conserve les réglages et valide le cours', () => {
  const lesson = parseLesson(readFileSync('lessons/optique-astronomie.tableau.md', 'utf8'));
  expect(lesson.steps).toHaveLength(3);
  expect([...lesson.diagnostics, ...sciDiagnostics(lesson)]).toEqual([]);
  for (const id of Object.keys(optics)) {
    const m = MODELS[id];
    if (!m) throw Error(id);
    expect(search(id, 'Physique').some((s) => s.model === m)).toBe(true);
    for (const spec of m.params)
      for (const v of [spec.min, spec.max]) {
        const params = { ...defaults(m), [spec.id]: v };
        expect(decodeSimulation(encodeSimulation({ model: m, params, courbe: true })).params).toEqual(params);
        for (const t of [m.axis?.min ?? 0, m.tmax(params), m.checkpoint?.(params).t ?? 0]) {
          expect(m.scene(t, params).length).toBeGreaterThan(0);
          // Seules les grandeurs sans valeur (pas de rayon réfracté, pas d’angle limite) restent indéfinies.
          expect(m.readout(t, params).every((r) => Number.isFinite(r[1]) || Number.isNaN(r[1]))).toBe(true);
        }
      }
  }
});
