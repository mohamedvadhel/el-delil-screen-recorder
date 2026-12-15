// Test isolé du binaire de production sur le runner Windows. Seule cette instance
// de test active le débogage local de WebView2. Aucun lien ni code dans les logs.
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
const app = spawn(resolve(process.argv[2]), [], {
  env: {
    ...process.env,
    WEBVIEW2_USER_DATA_FOLDER: resolve(process.env.RUNNER_TEMP, 'StudioTest'),
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9338'
  }
});
app.on('exit', (code) => console.log('Studio terminé', code));
app.stderr.on('data', (data) => console.log(String(data).slice(0, 300)));
let browser, mobile;
try {
  for (let i = 0; i < 40 && !browser; i++) {
    await delay(500);
    if (app.exitCode !== null) break;
    try {
      const info = await (await fetch('http://localhost:9338/json/version')).json();
      browser = await chromium.connectOverCDP(info.webSocketDebuggerUrl, { timeout: 5000, noDefaults: true });
    } catch (e) {
      if (i === 39 || i === 10) {
        console.log(e.message.slice(0, 250), e.cause?.code);
        console.log(
          execFileSync(
            'powershell.exe',
            [
              '-NoProfile',
              '-Command',
              `Get-Process -Id ${app.pid} | Select-Object ProcessName, MainWindowTitle, Responding; Get-CimInstance Win32_Process -Filter "ParentProcessId=${app.pid}" |Select-Object Name,@{n='TestPort';e={$_.CommandLine -like '*9338*'}} | Format-List`
            ],
            { encoding: 'utf8' }
          )
        );
      }
    }
  }
  assert.ok(browser, 'WebView2 indisponible');
  const ctx = browser.contexts()[0];
  const pc = ctx.pages()[0] ?? (await ctx.waitForEvent('page', { timeout: 10000 }));
  await ctx.grantPermissions(['local-network-access'], { origin: 'http://tauri.localhost' }).catch(() => {});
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
  await phone
    .locator('nav')
    .waitFor()
    .catch(async (err) => {
      console.log('État du PC', await pc.locator('dialog[open] [role=status]').allTextContents());
      throw err;
    });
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
