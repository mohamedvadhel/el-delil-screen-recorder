import { describe, expect, it } from 'vitest';
import { Timeline, type Clock, type Item } from '../../src/engine/timeline';

const clock: Clock = { cps: 10, shortMs: 400, longMs: 1000 };
const units = (n: number, w = 1): Item[] => Array.from({ length: n }, () => ({ kind: 'unit', w }));
const gate = (mode: 'court' | 'long' | 'stop', label = ''): Item => ({ kind: 'gate', mode, label });

describe('Timeline', () => {
  it('révèle au rythme demandé, indépendamment du découpage du temps', () => {
    const a = new Timeline(units(10), clock);
    const b = new Timeline(units(10), clock);
    const ra: number[] = [];
    const rb: number[] = [];
    a.advance(250, (i) => ra.push(i)); // 0,25 s à 10/s → 2 unités (2,5 accumulées)
    a.advance(250, (i) => ra.push(i)); // 0,5 s au total → 5 unités
    for (let k = 0; k < 20; k++) b.advance(25, (i) => rb.push(i));
    expect(ra).toEqual([0, 1, 2, 3, 4]);
    expect(rb).toEqual(ra);
    expect(a.state).toBe('writing');
    expect(a.progress).toBeCloseTo(0.5);
  });
  it('tient compte du poids des unités', () => {
    const t = new Timeline(units(4, 2), clock);
    expect(t.advance(200, () => {})).toBe(1);
    expect(t.advance(200, () => {})).toBe(1);
  });
  it('ne rattrape pas une longue interruption d’un coup', () => {
    const t = new Timeline(units(100), clock);
    expect(t.advance(10_000, () => {})).toBe(2); // plafonné à 250 ms
  });
  it('s’arrête à un arrêt et reprend', () => {
    const t = new Timeline([...units(2), gate('stop', 'avant « = »'), ...units(2)], clock);
    const r: number[] = [];
    t.advance(1000, (i) => r.push(i));
    expect(r).toEqual([0, 1]);
    expect(t.state).toBe('waiting');
    expect(t.waiting?.label).toBe('avant « = »');
    expect(t.advance(1000, () => {})).toBe(0);
    t.resume();
    t.advance(1000, (i) => r.push(i));
    expect(r).toEqual([0, 1, 3, 4]);
    expect(t.state).toBe('done');
  });
  it('respire le temps prévu sur une pause courte ou longue', () => {
    const t = new Timeline([...units(1), gate('court'), ...units(1), gate('long'), ...units(1)], clock);
    const r: number[] = [];
    t.advance(100, (i) => r.push(i)); // unité 0, puis entrée en pause courte
    expect(t.state).toBe('holding');
    t.advance(200, (i) => r.push(i));
    t.advance(199, (i) => r.push(i));
    expect(r).toEqual([0]);
    expect(t.state).toBe('holding');
    t.advance(1, () => {});
    expect(t.state).toBe('writing');
    t.advance(100, (i) => r.push(i)); // unité 2, puis pause longue
    expect(r).toEqual([0, 2]);
    for (let k = 0; k < 4; k++) t.advance(225, (i) => r.push(i));
    expect(r).toEqual([0, 2]);
    t.advance(100, () => {});
    t.advance(100, (i) => r.push(i));
    expect(r).toEqual([0, 2, 4]);
  });
  it('skipToStop saute les respirations et s’arrête au prochain arrêt', () => {
    const t = new Timeline([...units(2), gate('court'), ...units(2), gate('stop'), ...units(1)], clock);
    const r: number[] = [];
    t.skipToStop((i) => r.push(i));
    expect(r).toEqual([0, 1, 3, 4]);
    expect(t.state).toBe('waiting');
    t.skipToStop((i) => r.push(i));
    expect(r).toEqual([0, 1, 3, 4, 6]);
    expect(t.state).toBe('done');
  });
  it('finish révèle tout', () => {
    const t = new Timeline([...units(2), gate('stop'), ...units(2)], clock);
    const r: number[] = [];
    t.finish((i) => r.push(i));
    expect(r).toEqual([0, 1, 3, 4]);
    expect(t.state).toBe('done');
    expect(t.progress).toBe(1);
  });
  it('suit un changement de vitesse en cours d’écriture', () => {
    const c = { ...clock };
    const t = new Timeline(units(100), c);
    t.advance(100, () => {});
    c.cps = 100;
    expect(t.advance(100, () => {})).toBe(10);
  });
  it('gère une timeline vide', () => {
    const t = new Timeline([], clock);
    expect(t.state).toBe('done');
    expect(t.progress).toBe(1);
    expect(t.advance(0, () => {})).toBe(0);
  });
});
