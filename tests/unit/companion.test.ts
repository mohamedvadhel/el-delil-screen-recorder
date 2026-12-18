import { it, expect } from 'vitest';
import { validInput } from '../../src/companion/protocol';

it.each(['ink', 'drag'])('le geste %s utilise des fractions finies de la vidéo', (type) => {
  const p = { type, phase: 'down', view: '1', x: 0, y: 1, pressure: 0.4 };
  expect(validInput(p)).toBe(true);
  for (const patch of [{ x: -1 }, { y: 2 }, { pressure: NaN }, { x: Infinity }, { phase: 'other' }, { view: null }]) {
    expect(validInput({ ...p, ...patch })).toBe(false);
  }
});
it('la tablette dispose d’un vocabulaire limité de commandes', () => {
  expect(validInput({ type: 'tool', key: 'd' })).toBe(true);
  expect(validInput({ type: 'cmd', cmd: 'primary' })).toBe(true);
  expect(validInput({ type: 'anim', cmd: { action: 'checkpoint' } })).toBe(true);
  expect(validInput({ type: 'anim', cmd: { action: 'param', id: 'angle', value: 40 } })).toBe(true);
  for (const v of [
    null,
    {},
    { type: 'cmd', cmd: 'open' },
    { type: 'tool', key: 'c' },
    { type: 'anim', cmd: { action: 'seek', value: '0' } },
    { type: 'anim', cmd: { action: 'param', value: NaN } }
  ])
    expect(validInput(v)).toBe(false);
});
