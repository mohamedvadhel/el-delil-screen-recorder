import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  (page as Page & { problems: string[] }).problems = problems;
  await page.goto('/');
  await page.getByRole('button', { name: /Éditer/ }).click();
  await expect(page.getByRole('textbox', { name: 'Texte du cours' })).toBeVisible();
});

test.afterEach(async ({ page }) => {
  // aucune erreur, y compris de la politique de sécurité (styles de CodeMirror, worker)
  expect((page as Page & { problems: string[] }).problems).toEqual([]);
});

const editor = (page: Page) => page.getByRole('textbox', { name: 'Texte du cours' });
const status = (page: Page) => page.getByRole('region', { name: 'Éditeur du cours' }).getByRole('status');

test('modifie le cours : le tableau et la bibliothèque suivent', async ({ page }) => {
  await expect(status(page)).toHaveText('Aucune erreur');
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+Home');
  // la 3e ligne est « titre: … »
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.type(' (corrigé)');
  await expect(page.locator('.crumb')).toContainText('Rattrapage 2026 — Exercice 1 (corrigé)');
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator('.crumb')).toContainText('(corrigé)');
});

test('souligne une erreur à la bonne ligne', async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('\n::: etape 9 Essai\n$$ a = b\n:::\n');
  await expect(status(page)).toHaveText('1 erreur');
  await expect(page.locator('.cm-lintRange-error')).toHaveCount(1);
  await expect(page.locator('.cm-lint-marker-error')).toHaveCount(1);
});

test('suggère les types de blocs et crée un cours depuis un modèle', async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('\n::: eta');
  await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('etape');
  await page.keyboard.press('Escape');

  await page.getByLabel('Nouveau cours').selectOption('correction');
  await expect(page.locator('.crumb')).toContainText('Exercice 1');
  await expect(page.locator('header select[aria-label="Cours"] option')).toHaveCount(3);
  await expect(editor(page)).toContainText('Recopie ici l');
});

test('aperçu : le curseur dans une étape l’affiche au tableau', async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await expect(page.locator('.stat')).toContainText('correction terminée');
});
