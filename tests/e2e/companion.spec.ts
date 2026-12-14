import { spawn } from 'node:child_process';
import { expect, test } from '@playwright/test';

test('compagnon : invitation privée, stylet, commandes, reconnexion et arrêt', async ({
  page,
  browser,
  browserName
}) => {
  test.skip(browserName !== 'chromium', 'Le poste de capture requiert Chromium.');
  test.setTimeout(75000);
  const pc = page;
  const origin = 'http://127.0.0.1:4189';
  const service = spawn(process.execPath, ['scripts/companion.mjs'], {
    env: { ...process.env, PORT: '4189', HOST: '127.0.0.1', PUBLIC_ORIGIN: origin, TLS_CERT: '', TLS_KEY: '' }
  });
  const tablet = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors: string[] = [];
  for (const p of [tablet, pc]) p.on('pageerror', (e) => errors.push(e.message));
  try {
    await expect
      .poll(async () =>
        fetch(origin)
          .then((r) => r.ok)
          .catch(() => false)
      )
      .toBe(true);
    await pc.goto(origin);
    await pc.keyboard.press('Space');
    await pc.keyboard.press('f');
    await expect(pc.locator('.stat')).toContainText('terminée');
    await pc.getByRole('button', { name: 'Partager', exact: true }).click();
    await pc.getByText('Connecter une tablette').click();
    await expect(pc.getByRole('img', { name: 'QR code de connexion à Studio' })).toBeVisible();
    const url = await pc.getByLabel('Lien temporaire').inputValue();
    await tablet.goto(url);
    await expect(tablet.locator('strong')).toHaveText(/^\d{6}$/);
    await expect(pc.locator('dialog[open] strong')).toHaveText(await tablet.locator('strong').innerText());
    await expect(tablet.locator('nav')).toHaveCount(0);
    await pc.bringToFront();
    await pc.getByText('Autoriser et partager cet onglet').click();
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toBeVisible({ timeout: 20000 });
    await expect(tablet.locator('.waiting')).toHaveCount(0, { timeout: 12000 });
    await pc.keyboard.press('d');
    await expect(tablet.getByRole('button', { name: 'Stylo' })).toHaveAttribute('aria-pressed', 'true');
    await tablet.getByRole('button', { name: 'Couleur 2' }).click();
    await expect(tablet.getByRole('button', { name: 'Couleur 2' })).toHaveAttribute('aria-pressed', 'true');
    await pc.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    const recording = pc.getByRole('dialog', { name: 'Enregistrer une vidéo' });
    await recording.getByRole('radio', { name: '720p' }).click();
    await recording.getByRole('button', { name: /Démarrer/ }).click();
    await expect(pc.getByRole('timer')).toBeVisible({ timeout: 12000 });
    await tablet.bringToFront();
    const box = await tablet.locator('canvas').boundingBox();
    if (!box) throw Error('Tableau absent');
    const x = box.width / 2,
      y = box.y + box.height / 2;
    const pen = await tablet.context().newCDPSession(tablet);
    await pen.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      pointerType: 'pen',
      x,
      y,
      button: 'left',
      buttons: 1,
      clickCount: 1,
      force: 0.3
    });
    for (let n = 1; n <= 12; n++)
      await pen.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        pointerType: 'pen',
        x: x + n * 9,
        y: y + n * 2,
        buttons: 1,
        force: 0.3 + n / 20
      });
    await pen.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      pointerType: 'pen',
      x: x + 108,
      y: y + 24,
      button: 'left',
      buttons: 0,
      clickCount: 1
    });
    const strokes = pc.locator('.inkbar');
    await expect(strokes).toHaveAttribute('data-strokes', '1');
    await pc.keyboard.press('Control+z');
    await expect(strokes).toHaveAttribute('data-strokes', '0');
    await tablet.getByRole('button', { name: 'Rétablir' }).click();
    await expect(strokes).toHaveAttribute('data-strokes', '1');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await expect(tablet.getByLabel('Notes du professeur')).toBeVisible();
    await tablet.getByRole('button', { name: 'Arrêter', exact: true }).click();
    const videos = pc.getByRole('dialog', { name: 'Mes vidéos' });
    await expect(videos.getByRole('status')).toContainText('Vidéo enregistrée', { timeout: 15000 });
    await expect(videos.getByRole('listitem').first()).toContainText(/\.(mp4|webm)/);
    await pc.keyboard.press('Escape');
    await tablet.getByRole('button', { name: 'Suivant →' }).click();
    await expect(pc.locator('.stat')).toContainText('Étape 2');
    await tablet.context().setOffline(true);
    await expect(pc.locator('.paired')).toHaveCount(1);
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toHaveCount(0);
    await tablet.context().setOffline(false);
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toBeVisible({ timeout: 20000 });
    await expect(tablet.locator('.waiting')).toHaveCount(0, { timeout: 12000 });
    await pc.locator('header input[type=file]').setInputFiles('lessons/cinematique.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await tablet.getByRole('button', { name: 'Pas ▶' }).click();
    await expect(pc.locator('.card.live .anim-v').first()).not.toHaveText('0');
    await tablet.getByText('Quitter', { exact: true }).click();
    await expect(pc.locator('.paired')).toHaveCount(0);
    await expect(tablet.getByText('Session terminée.')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await tablet.close();
    service.kill();
  }
});
