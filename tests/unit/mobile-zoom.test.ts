import { expect, it } from 'vitest';
import { fit, frame, pinch, span } from '../../src/companion/zoom';
import { validInput } from '../../src/companion/protocol';

it('cadre uniquement le tableau en conservant les proportions et le repère du PC', () => {
  const area = { x: 160, y: 80, width: 800, height: 400 };
  const view = frame(area, 400, 800, fit);
  expect(view.k).toBe(0.5);
  expect(view.left + view.k * 560).toBe(200);
  expect(view.top + view.k * 280).toBe(400);
});
it('conserve le point sous les doigts au zoom et borne les déplacements', () => {
  const first = span({ x: 0, y: 20 }, { x: 60, y: 20 });
  const last = span({ x: -10, y: 30 }, { x: 110, y: 30 });
  const camera = pinch(fit, first, last);
  expect(camera.scale).toBe(2);
  expect(first.x * camera.scale + camera.dx).toBe(last.x);
  expect(first.y * camera.scale + camera.dy).toBe(last.y);
  expect(pinch(camera, last, first)).toEqual(fit);
  const area = { x: 0, y: 0, width: 600, height: 400 };
  const crop = frame(area, 600, 400, { scale: 2, dx: -900, dy: 550 });
  expect([crop.left, crop.top]).toEqual([-600, 0]);
  expect(pinch(camera, first, { ...last, distance: 9000 }).scale).toBe(5);
});
it('limite les nouvelles commandes aux outils pédagogiques', () => {
  for (const key of ['a', 'o', 'q', 'z', 'w', 'new-page', 'prev-page', 'next-page'])
    expect(validInput({ type: 'tool', key })).toBe(true);
  expect(validInput({ type: 'tool', key: 'delete' })).toBe(false);
});
