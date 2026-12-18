// On vérifie les tracés confirmés par le PC, indépendamment de l'encre locale provisoire.
import { strict as assert } from 'node:assert';

export async function gestures(phone) {
  const button = (name) => phone.getByRole('button', { name, exact: true });
  const touch = await phone.context().newCDPSession(phone);
  const points = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
  const count = async (n) =>
    phone
      .locator('output')
      .filter({ hasText: new RegExp('^' + n + '$') })
      .waitFor({ timeout: 6000 });
  const select = async (name) => {
    await button(name).tap();
    await phone.locator('button[aria-pressed=true]').filter({ hasText: name }).waitFor({ timeout: 4000 });
  };
  if (await button('Commencer le cours').isVisible()) await button('Ouvrir une page blanche').tap();
  await select('Stylo');
  assert.equal(await button('Doigt').getAttribute('aria-pressed'), 'true');
  const start = Number(await phone.locator('output').textContent());
  const center = async () => {
    const b = await phone.locator('.viewport').boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  async function draw() {
    const { x, y } = await center();
    await points('touchStart', [{ x: x - 40, y }]);
    for (const dx of [-20, 0, 25, 55]) await points('touchMove', [{ x: x + dx, y }]);
    await points('touchEnd', []);
  }
  await draw();
  await count(start + 1);
  await button('Zoomer').tap();
  await button('Recentrer le tableau').filter({ hasText: '140%' }).waitFor();
  await select('Surligneur');
  await draw();
  await count(start + 2);
  await button('Dézoomer').tap();
  await button('Recentrer le tableau').filter({ hasText: '100%' }).waitFor();
  const { x, y } = await center();
  const pair = (d) => [
    { id: 1, x: x - d, y },
    { id: 2, x: x + d, y }
  ];
  await points('touchStart', pair(35));
  for (const d of [42, 52, 70]) await points('touchMove', pair(d));
  await points('touchEnd', []);
  await button('Recentrer le tableau').filter({ hasText: '200%' }).waitFor({ timeout: 4000 });
  await count(start + 2);
  await button('Recentrer le tableau').tap();
  await button('Tous les outils').tap();
  await button('Annuler').tap();
  await count(start + 1);
  await select('Gomme');
  await draw();
  await count(start);
  await select('Stylo');
  await button('Repose-main').tap();
  const band = await phone.locator('.rest').boundingBox();
  const tip = await center();
  const hand = { id: 1, x: tip.x, y: band.y + 10 };
  await points('touchStart', [hand]);
  await points('touchMove', [{ ...hand, y: tip.y }]);
  await points('touchEnd', []);
  await points('touchStart', [hand]);
  for (const dx of [-40, -10, 30]) {
    await points(dx === -40 ? 'touchStart' : 'touchMove', [hand, { id: 2, x: tip.x + dx, y: tip.y }]);
  }
  await points('touchEnd', []);
  await count(start + 1);
  await button('Repose-main 25 %').tap();
  await button('Repose-main 40 %').tap();
  await button('Repose-main 55 %').tap();
  await points('touchStart', [{ x, y, radiusX: 36, radiusY: 36 }]);
  await points('touchMove', [{ x: x + 60, y, radiusX: 36, radiusY: 36 }]);
  await points('touchEnd', []);
  await points('touchStart', [{ x, y: y + 24 }]);
  for (const [type, dx] of [
    ['mousePressed', -45],
    ['mouseMoved', 10],
    ['mouseReleased', 40]
  ]) {
    await touch.send('Input.dispatchMouseEvent', {
      type,
      pointerType: 'pen',
      x: x + dx,
      y,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
      force: 0.5
    });
  }
  await points('touchEnd', []);
  await count(start + 2);
  assert.equal(await button('Stylet seul').getAttribute('aria-pressed'), 'true');
  await draw();
  await points('touchStart', pair(35));
  await points('touchMove', pair(70));
  await points('touchEnd', []);
  await select('Surligneur');
  assert.equal(Number(await phone.locator('output').textContent()), start + 2);
  await button('Recentrer le tableau').filter({ hasText: '100%' }).waitFor({ timeout: 4000 });
  await button('Doigt').tap();
  await draw();
  await count(start + 3);
  await button('Quitter').tap();
  console.log(
    'PC vérifié : stylo, surligneur, zoom, pincement sans trait, annulation, gomme, repose-main et stylet seul.'
  );
}
