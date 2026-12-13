import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  // « ResizeObserver loop » : avertissement bénin de WebKit quand l'éditeur change de taille
  const benign = (t: string): boolean => /ResizeObserver loop/.test(t);
  page.on('pageerror', (e) => {
    if (!benign(e.message)) problems.push(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !benign(m.text())) problems.push(m.text());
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

/**
 * Tape du texte ligne par ligne. Sur iPad, CodeMirror diffère la touche Entrée d'environ 50 ms
 * (clavier virtuel d'iOS) : on attend entre les lignes, et Échap ferme d'abord une suggestion
 * qui, sinon, serait acceptée par Entrée.
 */
async function write(page: Page, text: string): Promise<void> {
  const lines = text.split('\n');
  for (const [k, l] of lines.entries()) {
    if (l) await page.keyboard.type(l);
    if (k === lines.length - 1) break;
    await page.keyboard.press('Escape');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
}

const editor = (page: Page) => page.getByRole('textbox', { name: 'Texte du cours' });
const status = (page: Page) => page.getByRole('region', { name: 'Éditeur du cours' }).getByRole('status');

test('modifie le cours : le tableau et la bibliothèque suivent', async ({ page }) => {
  await expect(status(page)).toHaveText('Aucune erreur');
  // curseur posé au clic sur la ligne « titre: … » (fiable aussi avec le clavier de l'iPad)
  await page.locator('.cm-line', { hasText: /^titre:/ }).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' (corrigé)');
  await expect(page.locator('.crumb')).toContainText('Rattrapage 2026 — Exercice 1 (corrigé)');
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator('.crumb')).toContainText('(corrigé)');
});

/**
 * Saisie de plusieurs lignes : testée sous Chromium seulement. Sous WebKit avec l'agent iPad,
 * CodeMirror suit le chemin de saisie d'iOS (touche Entrée différée, lecture du DOM) que Playwright
 * n'émule pas fidèlement ; ces cas se vérifient sur un vrai iPad (voir docs/PLAN.md, étape 9).
 */
const ONLY_CHROMIUM = 'saisie multiligne iOS non émulée par Playwright WebKit';

test('souligne une erreur à la bonne ligne', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: etape 9 Essai\n$$ a = b\n:::\n');
  await expect(status(page)).toHaveText('1 erreur');
  await expect(page.locator('.cm-lintRange-error')).toHaveCount(1);
  await expect(page.locator('.cm-lint-marker-error')).toHaveCount(1);
});

test('signale une erreur de circuit (analyse chargée à la demande)', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: etape 9 Essai\n@circuit\nboucle: G - Q\n@fin\n:::\n');
  await expect(status(page)).toHaveText('1 erreur');
  await expect(page.locator('.cm-lintRange-error')).toHaveCount(1);
});

test('suggère les types de blocs et crée un cours depuis un modèle', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: eta');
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
