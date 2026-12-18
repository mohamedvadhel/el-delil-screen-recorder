import { expect, test } from 'vitest';
import { broadTouch } from '../../src/companion/palm';

test('filtre les grandes surfaces tactiles dans les deux orientations', () => {
  for (const [width, height] of [
    [70, 48],
    [48, 70]
  ] as const) {
    expect(broadTouch({ pointerType: 'touch', width, height })).toBe(true);
    expect(broadTouch({ pointerType: 'pen', width, height })).toBe(false);
  }
});

test('préserve les contacts fins et les dimensions inconnues', () => {
  for (const [width, height] of [
    [1, 1],
    [25, 25],
    [60, 14]
  ] as const) {
    expect(broadTouch({ pointerType: 'touch', width, height })).toBe(false);
  }
});
