// Test isolé du binaire de production sur le runner Windows. Seule cette instance
// de test active le débogage local de WebView2. Aucun lien ni code dans les logs.
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
const app = spawn(resolve(process.argv[2]), [], {
  env: {
    ...process.env,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9338 --remote-debugging-address=127.0.0.1'
  }
});
let browser, mobile;
try {
  for (let i = 0; i < 40 && !browser; i++) {
    await delay(500);
    browser = await chromium.connectOverCDP('http://127.0.0.1:9338', { timeout: 2000 }).catch(() => undefined);
  }
  assert.ok(browser, 'WebView2 indisponible');
  const pc = browser.contexts()[0].pages()[0];
  pc.setDefaultTimeout(15000);
  await pc.getByRole('button', { name: 'Partager', exact: true }).waitFor();
  await pc.keyboard.press('Space');
  await pc.keyboard.press('f');
  await pc.getByRole('button', { name: 'Partager', exact: true }).click();
  await pc.getByText('Connecter un appareil').click();
  const link = await pc.getByLabel('Lien temporaire').inputValue();
  mobile = await chromium.launch({ channel: 'msedge', args: ['--no-proxy-server'] });
  const phone = await mobile.newPage({ hasTouch: true, isMobile: true, viewport: { width: 800, height: 360 } });
  await phone.goto(link);
  const code = await phone.locator('strong').textContent();
  assert.ok(code && code === (await pc.locator('dialog[open] strong').textContent()), 'Codes différents');
  await pc.getByText('Autoriser et partager Studio').click();
  await phone.locator('nav').waitFor();
  await phone.locator('.waiting').waitFor({ state: 'hidden' });
  await pc.keyboard.press('d');
  await phone.getByRole('button', { name: 'Doigt' }).tap();
  await phone.locator('button[aria-pressed="true"]').filter({ hasText: 'Stylo' }).waitFor();
  const area = await phone.locator('canvas').boundingBox();
  const touch = await phone.context().newCDPSession(phone);
  for (const [type, dx] of [
    ['touchStart', 0],
    ['touchMove', 20],
    ['touchMove', 70],
    ['touchEnd', null]
  ]) {
    await touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: dx === null ? [] : [{ x: area.x + area.width / 2 + dx, y: area.y + area.height / 2 }]
    });
  }
  await pc.locator('.inkbar[data-strokes="1"]').waitFor();
  await pc.keyboard.press('Control+z');
  await pc.locator('.inkbar[data-strokes="0"]').waitFor();
  await phone.getByRole('button', { name: 'Quitter' }).tap();
  console.log('WebView2 vérifié sans plein écran : tableau, geste tactile et annulation.');
} finally {
  await mobile?.close();
  await browser?.close();
  app.kill();
}
