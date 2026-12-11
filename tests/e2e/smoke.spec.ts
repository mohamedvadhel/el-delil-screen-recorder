import { expect, test } from '@playwright/test';

test('affiche le plan du cours d’exemple sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Plan · 15 étapes/ })).toBeVisible();
  await expect(page.getByText('aucun problème')).toBeVisible();
  await page.getByRole('button', { name: 'Bien démarrer' }).click();
  await expect(page.getByRole('heading', { name: /Plan · \d+ étapes/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('signale les erreurs d’un fichier ouvert, avec le numéro de ligne', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type=file]').setInputFiles({
    name: 'cours.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('---\ntitre: Test\n---\n::: etape 1 A\n$$ a = b\n:::\n')
  });
  await expect(page.getByText('Ligne 5')).toBeVisible();
  await expect(page.getByText(/Formule centrée non fermée/)).toBeVisible();
});

test('la politique de sécurité est en place', async ({ page }) => {
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain('unsafe-eval');
});
