// Le PC pilote la vraie fenêtre de Studio via les contrôles d’accessibilité Windows.
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
const app = spawn(resolve(process.argv[2]), []);
const ui = (action) =>
  execFileSync('powershell.exe', ['-NoProfile', '-File', 'tests/desktop/webview-wifi.ps1', String(app.pid), action], {
    encoding: 'utf8',
    timeout: 30000
  }).trim();
let mobile;
try {
  const link = ui('open');
  assert.ok(link.startsWith('http://'), 'Lien absent');
  mobile = await chromium.launch({ channel: 'msedge', args: ['--no-proxy-server'] });
  const phone = await mobile.newPage({ hasTouch: true, isMobile: true, viewport: { width: 800, height: 360 } });
  await phone.goto(link);
  const code = await phone.locator('strong').textContent();
  assert.ok(code && code === ui('code'), 'Codes différents');
  ui('accept');
  await phone.locator('nav').waitFor();
  await phone.locator('.waiting').waitFor({ state: 'hidden' });
  await phone.getByRole('button', { name: 'Stylo' }).tap();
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
  await phone.getByRole('button', { name: 'Annuler' }).tap();
  await phone.getByRole('button', { name: 'Quitter' }).tap();
  console.log('WebView2 vérifié sans plein écran : tableau, geste tactile et annulation.');
} finally {
  await mobile?.close();

  app.kill();
}
