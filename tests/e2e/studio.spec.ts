import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  (page as Page & { problems: string[] }).problems = problems;
  await page.goto('/');
});

test.afterEach(async ({ page }) => {
  expect((page as Page & { problems: string[] }).problems).toEqual([]);
});

test('fenêtre présentateur : notes, étape suivante et pilotage', async ({ page, context }) => {
  const pres = await context.newPage();
  await pres.goto('/?presentateur');
  await expect(pres.getByRole('heading', { name: 'Espace pour commencer' })).toBeVisible();
  await pres.getByRole('button', { name: 'Suivant →' }).click();
  await expect(page.locator('.stat')).toContainText('Étape 1 / 15');
  await expect(pres.getByLabel('Étape en cours')).toContainText('Lecture active');
  await expect(pres.getByLabel('Étape suivante')).toContainText('Q1');
  await pres.getByRole('button', { name: 'Terminer l’étape' }).click();
  await expect(page.locator('.stat')).toContainText('terminée');
  // une étape avec des notes privées du professeur
  await pres.keyboard.press('ArrowRight');
  await pres.keyboard.press('ArrowRight');
  await expect(pres.getByLabel('Notes du professeur').or(pres.getByText('Aucune note'))).toBeVisible();
  await pres.close();
});

test('enregistre l’onglet en MP4 avec des chapitres', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'la capture d’onglet n’existe pas sur iPad (enregistrement d’écran d’iPadOS)');
  test.setTimeout(60_000);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  const menu = page.getByRole('dialog', { name: 'Enregistrer une vidéo' });
  await menu.getByRole('radio', { name: '720p' }).click();
  await menu.getByRole('button', { name: /Démarrer/ }).click();
  const timer = page.getByRole('timer');
  await expect(timer).toBeVisible();
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await page.keyboard.press('f');
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await expect(timer).toContainText('00:0');
  await page.getByRole('group', { name: 'Enregistrement' }).getByRole('button', { name: 'Arrêter' }).click();
  const videos = page.getByRole('dialog', { name: 'Mes vidéos' });
  await expect(videos.getByRole('status')).toContainText('Vidéo enregistrée');
  const item = videos.getByRole('listitem').first();
  await expect(item).toContainText(/rattrapage-2026-exercice-1-.*\.(mp4|webm)/);
  await expect(item.getByLabel('Chapitres')).toContainText('00:00');
  const download = page.waitForEvent('download');
  await item.getByRole('button', { name: 'Télécharger' }).click();
  const file = await download;
  const path = await file.path();
  const { statSync, readFileSync } = await import('node:fs');
  expect(statSync(path).size).toBeGreaterThan(1000);
  const head = readFileSync(path).subarray(0, 12).toString('latin1');
  // conteneur MP4 (« ftyp ») ou WebM (en-tête EBML) selon le moteur disponible
  expect(head.includes('ftyp') || head.startsWith('\x1aE\xdf\xa3')).toBe(true);
  await item.getByRole('button', { name: 'Supprimer' }).click();
  await item.getByRole('button', { name: 'Confirmer ?' }).click();
  await expect(videos.getByText('Aucune vidéo')).toBeVisible();
});

test('« Mes vidéos » s’ouvre directement depuis l’en-tête et dit où sont les fichiers', async ({ page }) => {
  await page.getByRole('button', { name: 'Mes vidéos' }).click();
  const videos = page.getByRole('dialog', { name: 'Mes vidéos' });
  await expect(videos).toBeVisible();
  await expect(videos).toContainText('sur cet appareil');
  await expect(videos).toContainText('Téléchargements');
});
