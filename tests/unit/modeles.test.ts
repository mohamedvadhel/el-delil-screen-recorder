import { expect, it } from 'vitest';
import { defaults, MODELS, type AnimModel, type CurveSpec, type Params } from '../../src/core/anim';
import type { Pt, SceneItem } from '../../src/core/scene';

/* Contrôle commun à toutes les simulations : pour les réglages par défaut et chaque borne de chaque
   paramètre accepté, la scène, les valeurs affichées, les courbes, les repères et les poignées
   restent calculables sur toute la durée, sans coordonnée infinie ni valeur NaN inattendue. */

const finite = (p: Pt) => Number.isFinite(p[0]) && Number.isFinite(p[1]);
function points(item: SceneItem): Pt[] {
  switch (item.t) {
    case 'path':
      return item.pts;
    case 'circle':
      return [item.c, [item.r, 0]];
    case 'vec':
      return [item.a, item.b];
    case 'arc':
      return [item.c, [item.r, item.a0], [item.a1, 0]];
    case 'dot':
      return [item.p, item.dir];
    case 'label':
      return [item.p];
    default:
      return [];
  }
}
// Réglages à essayer : défauts, puis chaque borne seule, en ignorant ceux que le modèle refuse.
function settings(m: AnimModel): Params[] {
  const base = defaults(m);
  const all = [base, ...m.params.flatMap((s) => [s.min, s.max].map((v) => ({ ...base, [s.id]: v })))];
  return all.filter((p) => {
    try {
      m.validate?.(p);
      return true;
    } catch {
      return false;
    }
  });
}
function times(m: AnimModel, p: Params) {
  const lo = m.axis?.min ?? 0,
    hi = m.tmax(p);
  const ts = Array.from({ length: 9 }, (_, i) => lo + ((hi - lo) * i) / 8);
  const extra = [m.checkpoint?.(p).t, ...(m.presets ?? []).map((x) => x.t)];
  return [...ts, ...extra.filter((t): t is number => t !== undefined && t >= lo && t <= hi)];
}
function curve(c: CurveSpec, p: Params, ts: number[]) {
  const [lo, hi] = c.range(p);
  expect(Number.isFinite(lo) && Number.isFinite(hi) && hi > lo).toBe(true);
  for (const mark of c.marks(p)) expect(mark.x ?? mark.y).not.toBeUndefined();
  // Une courbe peut s’interrompre (NaN) mais jamais devenir infinie.
  for (const t of ts) expect(c.y(t, p)).not.toBe(Infinity);
}

it.each(Object.keys(MODELS))('le modèle %s se calcule sur toute sa plage', (id) => {
  const m = MODELS[id];
  if (!m) throw Error(id);
  expect(m.params.every((s) => s.min <= s.def && s.def <= s.max && s.step > 0)).toBe(true);
  const list = settings(m);
  expect(list.length).toBeGreaterThan(0);
  for (const p of list) {
    const ts = times(m, p);
    expect(m.tmax(p)).toBeGreaterThan(m.axis?.min ?? 0);
    for (const t of ts) {
      const scene = m.scene(t, p);
      expect(scene.length).toBeGreaterThan(0);
      for (const item of scene) expect(points(item).every(finite), `${id} t=${t} ${item.t}`).toBe(true);
      for (const item of m.components?.(t, p) ?? []) expect(points(item).every(finite)).toBe(true);
      for (const [name, value] of m.readout(t, p)) {
        expect(typeof name).toBe('string');
        expect(Math.abs(value)).not.toBe(Infinity);
      }
    }
    curve(m.curve, p, ts);
    for (const e of m.energies ?? []) curve(e, p, ts);
    for (const h of m.handles ?? []) {
      const at = h.point(p);
      expect(finite(at)).toBe(true);
      // Relâcher une poignée là où elle est déjà ne doit pas déplacer le réglage.
      const spec = m.params.find((s) => s.id === h.id);
      if (spec) {
        const v = h.value(at, p);
        expect(Number.isFinite(v)).toBe(true);
        expect(Math.abs(v - (p[h.id] ?? spec.def))).toBeLessThanOrEqual(Math.max(spec.step, 1e-9) * 1.0001);
      }
      if (h.second) expect(Number.isFinite(h.second.value(at))).toBe(true);
    }
    if (m.sceneSeek) {
      const t = m.sceneSeek(1, 1);
      expect(Number.isFinite(t)).toBe(true);
    }
  }
});

// Les valeurs de repli écrites dans le code doivent être celles annoncées par les réglages.
// L’application passe toujours tous les réglages (parseAnimation part de defaults). Les modèles
// ci-dessous partagent leurs fonctions entre plusieurs variantes aux valeurs par défaut différentes
// (MRUV et MRU, chute libre et parabole…) ou n’ont pas de repli : ils exigent tous leurs réglages.
const complete = new Set(['methane', 'cube', 'champe', 'champb', 'mruv', 'chutelibre', 'parabole', 'planressort']);
it.each(Object.keys(MODELS).filter((id) => !complete.has(id)))(
  'le modèle %s sans réglage retombe sur ses valeurs par défaut',
  (id) => {
    const m = MODELS[id];
    if (!m) throw Error(id);
    const p = defaults(m);
    for (const t of times(m, p)) {
      expect(JSON.stringify(m.scene(t, {}))).toBe(JSON.stringify(m.scene(t, p)));
      expect(JSON.stringify(m.readout(t, {}))).toBe(JSON.stringify(m.readout(t, p)));
      expect(Object.is(m.curve.y(t, {}), m.curve.y(t, p))).toBe(true);
      for (const e of m.energies ?? []) expect(Object.is(e.y(t, {}), e.y(t, p))).toBe(true);
    }
    expect(m.tmax({})).toBe(m.tmax(p));
    expect(m.curve.range({})).toEqual(m.curve.range(p));
    expect(m.curve.marks({})).toEqual(m.curve.marks(p));
  }
);
