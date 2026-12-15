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
  await button('Quitter').tap();
  console.log('PC vérifié : stylo, surligneur, zoom, pincement sans trait, annulation et gomme.');
}
