import { expect, test, type Page } from '@playwright/test';

/** Nombre de tracés enregistrés, exposé par la palette. */
const strokes = (page: Page) => page.getByRole('toolbar', { name: 'Annotations' });

/** Trace un trait à la souris ; coordonnées en fraction de la zone du tableau. */
async function draw(page: Page, pts: [number, number][]): Promise<void> {
  const box = await page.locator('.stage').boundingBox();
  if (!box) throw new Error('tableau introuvable');
  const at = ([x, y]: [number, number]): [number, number] => [box.x + x * box.width, box.y + y * box.height];
  const [first, ...rest] = pts.map(at);
  if (!first) return;
  await page.mouse.move(...first);
  await page.mouse.down();
  for (const p of rest) await page.mouse.move(...p, { steps: 6 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  (page as Page & { problems: string[] }).problems = problems;
  await page.goto('/');
  // première étape écrite en entier : le tableau contient l'énoncé et une carte
  await page.keyboard.press('Space');
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
});

test.afterEach(async ({ page }) => {
  expect((page as Page & { problems: string[] }).problems).toEqual([]);
});

test('dessine, gomme, annule et retrouve les tracés après rechargement', async ({ page }) => {
  await page.keyboard.press('d');
  await expect(page.getByRole('button', { name: 'Stylo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await draw(page, [
    [0.2, 0.45],
    [0.35, 0.5],
    [0.5, 0.45]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  await page.keyboard.press('a');
  await draw(page, [
    [0.2, 0.7],
    [0.5, 0.65]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');

  // la gomme efface le trait qu'elle traverse, et seulement lui
  await page.keyboard.press('e');
  await draw(page, [
    [0.35, 0.4],
    [0.35, 0.56]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  await page.keyboard.press('Control+z');
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');
  await page.getByRole('button', { name: 'Rétablir' }).click();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');

  // enregistré dans le navigateur
  await page.waitForTimeout(700);
  await page.reload();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');

  // C efface tout, Ctrl+Z revient
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('c');
  await expect(strokes(page)).toHaveAttribute('data-strokes', '0');
  await page.keyboard.press('Control+z');
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');
});

test('sans outil actif, le tableau reste cliquable et le dessin ne démarre pas', async ({ page }) => {
  await page.keyboard.press('d');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Pointeur' })).toHaveAttribute('aria-pressed', 'true');
  await draw(page, [
    [0.2, 0.45],
    [0.5, 0.5]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '0');
});

test('brouillon d’une étape : ouvert avec B, texte conservé', async ({ page }) => {
  await page.keyboard.press('b');
  const sheet = page.locator('.card.live .sheet');
  await expect(sheet).toBeVisible();
  await sheet.locator('textarea').fill('u(n+1) - u(n) = f(u(n)) - u(n)');
  // les raccourcis ne se déclenchent pas pendant la saisie
  await expect(page.getByRole('button', { name: 'Stylo', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(700);
  await page.reload();
  await page.keyboard.press('Space');
  await page.keyboard.press('f');
  await expect(page.locator('.card.live .sheet textarea')).toHaveValue('u(n+1) - u(n) = f(u(n)) - u(n)');
  await page.locator('.card.live .sheet-btn').click();
  await expect(page.locator('.card.live .sheet')).toHaveCount(0);
});

test('page blanche, projecteur et loupe', async ({ page }) => {
  await page.keyboard.press('w');
  const bar = page.getByRole('toolbar', { name: 'Pages blanches' });
  await expect(bar).toContainText('Page 1 / 1');
  await page.keyboard.press('d');
  await draw(page, [
    [0.2, 0.5],
    [0.5, 0.6]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  await bar.getByRole('button', { name: '+ Nouvelle page' }).click();
  await expect(bar).toContainText('Page 2 / 2');
  await page.keyboard.press('Escape'); // outil → pointeur
  await page.keyboard.press('Escape'); // ferme la page
  await expect(bar).toHaveCount(0);

  await page.keyboard.press('s');
  await expect(page.locator('.spot')).toBeVisible();
  await page.keyboard.press('z');
  await expect(page.locator('.col')).toHaveClass(/zoomed/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.col')).not.toHaveClass(/zoomed/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.spot')).toHaveCount(0);
});
