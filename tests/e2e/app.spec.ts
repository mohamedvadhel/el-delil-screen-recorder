import { expect, test, type Page } from '@playwright/test';

const cours = (titre: string): Buffer =>
  Buffer.from(
    `---\nid: ${titre.toLowerCase()}\ntitre: ${titre}\nchapitre: Essais\n---\n::: etape 1 Début\nPremière étape de ${titre}.\n:::\n`
  );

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

test('bibliothèque : ajoute des cours, les garde, rouvre le dernier, supprime', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles([
    { name: 'limites.tableau.md', mimeType: 'text/markdown', buffer: cours('Limites') },
    { name: 'derivees.tableau.md', mimeType: 'text/markdown', buffer: cours('Dérivées') }
  ]);
  const select = page.locator('header select[aria-label="Cours"]');
  await expect(select).toHaveValue('dérivées');
  await expect(select.locator('option')).toHaveCount(42); // 2 ajoutés + 2 exemples + 38 cours de 7e D
  await page.reload();
  // le dernier cours ouvert est rouvert, la bibliothèque est conservée
  await expect(page.locator('header select[aria-label="Cours"]')).toHaveValue('dérivées');
  await expect(page.locator('.crumb')).toContainText('Dérivées');

  await page.getByRole('button', { name: 'Bibliothèque' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bibliothèque' });
  await expect(dialog.getByRole('list', { name: 'Cours de la bibliothèque' }).getByRole('listitem')).toHaveCount(42);
  await dialog.getByRole('button', { name: 'Supprimer Dérivées' }).click();
  await dialog.getByRole('button', { name: 'Confirmer la suppression de Dérivées' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(41);
  await dialog.getByRole('button', { name: /^Limites/ }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.crumb')).toContainText('Limites');
});

test('sauvegarde puis restauration de la bibliothèque avec ses annotations', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'limites.tableau.md',
    mimeType: 'text/markdown',
    buffer: cours('Limites')
  });
  await expect(page.locator('.crumb')).toContainText('Limites');
  await page.locator('.stage').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('Space');
  await page.keyboard.press('f');
  await page.keyboard.press('d');
  const box = await page.locator('.stage').boundingBox();
  if (!box) throw new Error('tableau introuvable');
  await page.mouse.move(box.x + box.width * 0.3, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + 140, { steps: 6 });
  await page.mouse.up();
  const strokes = page.getByRole('toolbar', { name: 'Annotations' });
  await expect(strokes).toHaveAttribute('data-strokes', '1');
  await page.waitForTimeout(700);

  await page.getByRole('button', { name: 'Bibliothèque' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bibliothèque' });
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Sauvegarder toute la bibliothèque' }).click();
  const file = await (await download).path();
  await expect(dialog.getByRole('status')).toContainText('1 cours, annotations de 1 cours');

  // on efface tout, puis on restaure
  await page.evaluate(async () => {
    localStorage.clear();
    await new Promise((ok) => {
      const r = indexedDB.deleteDatabase('studio-tableau');
      r.onsuccess = r.onerror = r.onblocked = ok;
    });
  });
  await page.reload();
  await expect(page.locator('header select[aria-label="Cours"]').locator('option')).toHaveCount(40);
  await page.getByRole('button', { name: 'Bibliothèque' }).click();
  await dialog.locator('input[accept*="json"]').setInputFiles(file);
  await expect(dialog.getByRole('status')).toContainText('Sauvegarde restaurée : 1 cours');
  await dialog.getByRole('button', { name: /^Limites/ }).click();
  await expect(strokes).toHaveAttribute('data-strokes', '1');
});

test('fichier de restauration invalide : message clair', async ({ page }) => {
  await page.getByRole('button', { name: 'Bibliothèque' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bibliothèque' });
  await dialog.locator('input[accept*="json"]').setInputFiles({
    name: 'mauvais.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ pas du json')
  });
  await expect(dialog.getByRole('alert')).toContainText('n’est pas un fichier JSON valide');
});

test('application installable et utilisable hors ligne', async ({ page, context }) => {
  const manifest = await page.locator('link[rel=manifest]').getAttribute('href');
  expect(manifest).toBe('/manifest.webmanifest');
  const m = await (await page.request.get(manifest ?? '')).json();
  expect(m.display).toBe('standalone');
  expect(m.icons.length).toBeGreaterThanOrEqual(3);
  // le service worker a mis l'application en cache
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.ps')).toHaveCount(15);
  await expect(page.locator('.enonce .katex').first()).toBeVisible();
  await context.setOffline(false);
});

test('cours de 7e D fournis : le texte est lu à l’ouverture', async ({ page }) => {
  const select = page.locator('header select[aria-label="Cours"]');
  await select.selectOption('7d-complexes-1');
  await expect(page.locator('.crumb')).toContainText('Nombres complexes 1');
  await expect(page.getByRole('button', { name: 'La somme dessine un parallélogramme' })).toBeVisible();
  await select.selectOption('7d-probabilites-5');
  await expect(page.locator('.crumb')).toContainText('Intervalle de confiance');
  await page.getByRole('button', { name: 'Bibliothèque' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bibliothèque' });
  await expect(dialog.getByRole('button', { name: /^Nombres complexes 1/ })).toContainText('programme 7e D');
  await expect(
    dialog.getByRole('button', { name: 'Supprimer Nombres complexes 1 · Forme algébrique et opérations' })
  ).toHaveCount(0);
});
