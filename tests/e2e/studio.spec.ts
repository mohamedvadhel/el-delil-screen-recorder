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
  // kit YouTube : titre, description avec les chapitres, miniature PNG
  await item.getByRole('button', { name: 'Kit YouTube' }).click();
  const kit = page.getByRole('dialog', { name: 'Kit YouTube' });
  await expect(kit.getByLabel('Titre', { exact: true })).toHaveValue(/Rattrapage 2026/);
  await expect(kit.getByLabel('Description', { exact: true })).toHaveValue(/Chapitres :\n00:00/);
  const thumb = page.waitForEvent('download');
  await kit.getByRole('button', { name: /Télécharger la miniature/ }).click();
  const png = await (await thumb).path();
  const { readFileSync: readPng } = await import('node:fs');
  const header = readPng(png);
  expect(header.subarray(1, 4).toString('latin1')).toBe('PNG');
  // largeur et hauteur dans l’en-tête IHDR
  expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([1280, 720]);
  await kit.getByRole('button', { name: 'Fermer' }).click();
  await expect(kit).toBeHidden();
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

test('couper le début d’une vidéo, puis refaire une étape', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'la capture d’onglet n’existe pas sur iPad (enregistrement d’écran d’iPadOS)');
  test.setTimeout(90_000);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  const menu = page.getByRole('dialog', { name: 'Enregistrer une vidéo' });
  await menu.getByRole('radio', { name: '360p' }).click();
  await menu.getByRole('button', { name: /Démarrer/ }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(1200);
    await page.keyboard.press('f');
  }
  await page.getByRole('group', { name: 'Enregistrement' }).getByRole('button', { name: 'Arrêter' }).click();
  const videos = page.getByRole('dialog', { name: 'Mes vidéos' });
  await expect(videos.getByRole('status')).toContainText('Vidéo enregistrée');

  // couper : on retire la première demi-seconde
  await videos.getByRole('listitem').first().getByRole('button', { name: 'Couper' }).click();
  const cut = page.getByRole('dialog', { name: 'Couper la vidéo' });
  await expect(cut.getByRole('slider', { name: 'Début' })).toBeVisible();
  await cut.getByRole('slider', { name: 'Début' }).fill('0.5');
  await cut.getByRole('button', { name: /^Garder/ }).click();
  await expect(videos.getByRole('status')).toContainText('Vidéo coupée', { timeout: 20_000 });
  await expect(videos.getByRole('listitem')).toHaveCount(1);
  const trimmed = videos.getByRole('listitem').first();
  await expect(trimmed).toContainText(/-coupee-\d\dh\d\dm\d\d\.mp4/);

  // refaire l'étape 2 : l'enregistrement repart et s'arrête seul à l'étape suivante
  await trimmed.getByRole('button', { name: 'Refaire une étape' }).click();
  const redo = page.getByRole('dialog', { name: 'Refaire une étape' });
  const rows = redo.getByRole('listitem');
  expect(await rows.count()).toBeGreaterThanOrEqual(2);
  await rows.nth(1).getByRole('button', { name: 'Refaire' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.keyboard.press('f');
  await page.keyboard.press('Space');
  await expect(videos.getByRole('status')).toContainText('Étape refaite', { timeout: 30_000 });
  await expect(videos.getByRole('listitem')).toHaveCount(1);
  await expect(videos.getByRole('listitem').first()).toContainText(/-corrigee-\d\dh\d\dm\d\d\.mp4/);
  if (process.env['GARDER_VIDEO']) {
    const dl = page.waitForEvent('download');
    await videos.getByRole('listitem').first().getByRole('button', { name: 'Télécharger' }).click();
    await (await dl).saveAs(process.env['GARDER_VIDEO']);
  }
});

test('poser une image pendant l’enregistrement : la vidéo est en pause pendant le choix et les réglages', async ({
  page,
  browserName
}) => {
  test.skip(browserName !== 'chromium', 'la capture d’onglet n’existe pas sur iPad (enregistrement d’écran d’iPadOS)');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page
    .getByRole('dialog', { name: 'Enregistrer une vidéo' })
    .getByRole('button', { name: /Démarrer/ })
    .click();
  const timer = page.getByRole('timer');
  await expect(timer).toBeVisible();
  await expect(timer).not.toHaveClass(/paused/);
  const chooser = page.waitForEvent('filechooser');
  // bouton de la palette (la touche I fait de même ; un clic ne dépend pas du focus après la capture)
  await page.getByRole('button', { name: 'Image', exact: true }).click();
  const fc = await chooser;
  // pendant le choix du fichier, rien n'est filmé
  await expect(timer).toHaveClass(/paused/);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 60;
    const g = c.getContext('2d');
    if (g) g.fillRect(0, 0, 120, 60);
    return c.toDataURL('image/png').split(',')[1] ?? '';
  });
  await fc.setFiles({ name: 'cours.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  const bar = page.getByRole('toolbar', { name: 'Modifier l’image' });
  await expect(bar).toBeVisible();
  await expect(timer).toHaveClass(/paused/);
  await bar.getByRole('button', { name: 'Terminé' }).click();
  // l'image posée, la vidéo reprend
  await expect(timer).not.toHaveClass(/paused/);
  await page.getByRole('group', { name: 'Enregistrement' }).getByRole('button', { name: 'Arrêter' }).click();
  await expect(page.getByRole('dialog', { name: 'Mes vidéos' }).getByRole('status')).toContainText('Vidéo enregistrée');
});

test('mode caméra : pause et arrêt de la vidéo au clavier et depuis le présentateur, sans rien à l’écran', async ({
  page,
  context,
  browserName
}) => {
  test.skip(browserName !== 'chromium', 'la capture d’onglet n’existe pas sur iPad (enregistrement d’écran d’iPadOS)');
  test.setTimeout(60_000);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  const menu = page.getByRole('dialog', { name: 'Enregistrer une vidéo' });
  // quatre qualités, avec la taille maximale par minute
  for (const q of ['360p', '480p', '720p', '1080p']) await expect(menu.getByRole('radio', { name: q })).toBeVisible();
  await menu.getByRole('radio', { name: '360p' }).click();
  await expect(menu).toContainText(/Mo\s+par minute/);
  await menu.getByRole('button', { name: /Démarrer/ }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  const pres = await context.newPage();
  await pres.goto('/?presentateur');
  const recGroup = pres.getByRole('group', { name: 'Enregistrement' });
  await expect(recGroup.getByRole('button', { name: /Pause vidéo/ })).toBeVisible();

  await page.keyboard.press('m');
  const pill = page.getByRole('toolbar', { name: 'Mode caméra' });
  await page.mouse.move(600, 300);
  await expect(pill).toBeHidden();
  // Maj+P : pause de la vidéo, visible dans les commandes du bas et chez le présentateur
  await page.keyboard.press('Shift+P');
  await expect(recGroup.getByRole('button', { name: /Reprendre/ })).toBeVisible();
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.mouse.move(size.width / 2, size.height - 30);
  await expect(pill.getByRole('button', { name: 'Reprendre la vidéo' })).toBeVisible();
  await pill.getByRole('button', { name: 'Reprendre la vidéo' }).click();
  await expect(pill.getByRole('button', { name: 'Mettre la vidéo en pause' })).toBeVisible();
  // arrêt depuis la fenêtre présentateur (hors de la vidéo)
  await recGroup.getByRole('button', { name: 'Arrêter' }).click();
  // (dans le test, les deux fenêtres sont des onglets : on revient sur le tableau, caché sinon)
  await page.bringToFront();
  const videos = page.getByRole('dialog', { name: 'Mes vidéos' });
  await expect(videos.getByRole('status')).toContainText('Vidéo enregistrée');
  await expect(recGroup).toBeHidden();
  const item = videos.getByRole('listitem').first();
  await item.getByRole('button', { name: 'Supprimer' }).click();
  await item.getByRole('button', { name: 'Confirmer ?' }).click();
  await pres.close();
});

test('« Mes vidéos » s’ouvre directement depuis l’en-tête et dit où sont les fichiers', async ({ page }) => {
  await page.getByRole('button', { name: 'Mes vidéos' }).click();
  const videos = page.getByRole('dialog', { name: 'Mes vidéos' });
  await expect(videos).toBeVisible();
  await expect(videos).toContainText('sur cet appareil');
  await expect(videos).toContainText('Téléchargements');
});
