import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContextOptions, type Page } from '@playwright/test';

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

const share = (page: Page) => page.getByRole('dialog', { name: 'Partager le cours' });

test('fiche imprimable : toute la correction, sans l’interface', async ({ page }) => {
  const steps = await page.locator('nav.plan .ps').count();
  // Ctrl+P (ou le menu du navigateur) : la correction est d'abord affichée en entier
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.col > .card')).toHaveCount(steps);
  for (const sel of ['header.top', 'footer.trans', 'nav.plan', '.inkbar', 'canvas.ink-dry'])
    await expect(page.locator(sel).first()).toBeHidden();
  await expect(page.locator('.col > .card').last()).toBeVisible();
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(255, 255, 255)');
});

test('correction élève : un fichier .html autonome, sans les notes du professeur', async ({ page }) => {
  await page.getByRole('button', { name: 'Partager' }).click();
  const download = page.waitForEvent('download');
  await share(page)
    .getByRole('button', { name: /Correction élève/ })
    .click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^rattrapage-2026-exercice-1-correction\.html$/);
  const html = readFileSync(await file.path(), 'utf8');
  expect(html).toContain('<details class="st-step">');
  expect(html).toContain('<math');
  expect(html).not.toContain('entourer les trois données');
  expect(html).not.toMatch(/<script/);
  await expect(share(page).getByRole('status')).toContainText('Correction élève téléchargée');

  // le fichier s'ouvre seul (page vierge, hors de l'application) : les étapes se déplient
  const alone = await page.context().newPage();
  const errors: string[] = [];
  alone.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await alone.setContent(html);
  const first = alone.locator('details.st-step').first();
  await expect(first.locator('.card')).toBeHidden();
  await first.locator('summary').click();
  await expect(first.locator('.card')).toBeVisible();
  await expect(alone.locator('math').first()).toBeVisible();
  expect(errors).toEqual([]);
  await alone.close();
});

test('cours et annotations (.tableau.zip) : se rouvrent sur un autre appareil', async ({ page, browser }, info) => {
  await page.keyboard.press('Space');
  await page.keyboard.press('f');
  await page.keyboard.press('d');
  const box = await page.locator('.stage').boundingBox();
  if (!box) throw new Error('tableau introuvable');
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole('toolbar', { name: 'Annotations' })).toHaveAttribute('data-strokes', '1');
  await page.waitForTimeout(600); // enregistrement des annotations

  await page.keyboard.press('v');
  await page.getByRole('button', { name: 'Partager' }).click();
  const download = page.waitForEvent('download');
  await share(page)
    .getByRole('button', { name: /tableau\.zip/ })
    .click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('rattrapage-2026-exercice-1.tableau.zip');
  const path = await file.path();

  // « autre appareil » : un navigateur vierge
  const other = await browser.newContext(info.project.use as BrowserContextOptions);
  const p2 = await other.newPage();
  await p2.goto('/');
  await p2.locator('header input[type=file]').setInputFiles({
    name: 'cours.tableau.zip',
    mimeType: 'application/zip',
    buffer: readFileSync(path)
  });
  await expect(p2.locator('.banner')).toHaveCount(0);
  await expect(p2.locator('.crumb')).toContainText('Rattrapage 2026');
  await expect(p2.getByRole('toolbar', { name: 'Annotations' })).toHaveAttribute('data-strokes', '1');
  await other.close();
});
