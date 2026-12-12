import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.locator('.stat');

/**
 * Ouvre une étape depuis le plan. Sous 1000 px de large (iPad en portrait), le plan est un
 * tiroir masqué : on l’ouvre d’abord avec le bouton « Plan », comme le ferait l’enseignant.
 */
async function openStep(page: Page, index: number): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Plan', exact: true });
  if (await toggle.isVisible()) {
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  }
  await page.locator('.ps').nth(index).click();
}

/** Écrit l'étape en cours jusqu'au bout en franchissant les arrêts ; renvoie les arrêts rencontrés. */
async function writeToEnd(page: Page, timeout = 30_000): Promise<string[]> {
  const stops: string[] = [];
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const t = (await status(page).textContent()) ?? '';
    if (t.includes('terminée')) return stops;
    if (t.includes('arrêt')) {
      stops.push(t.replace(/^.*arrêt /, ''));
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(150);
  }
  throw new Error(`étape non terminée : ${await status(page).textContent()}`);
}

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

test('charge le cours d’exemple', async ({ page }) => {
  await expect(page.locator('.ps')).toHaveCount(15);
  await expect(status(page)).toHaveText('Prêt · Espace pour commencer');
  await expect(page.locator('.enonce .katex').first()).toBeVisible();
});

test('écrit une étape, s’arrête avant « = », continue, termine', async ({ page }) => {
  await openStep(page, 2); // 1.1 Monotonie de f
  await expect(status(page)).toContainText('arrêt avant « = »', { timeout: 15_000 });
  await expect(page.locator('.pause-badge.on')).toContainText('Pause avant « = »');
  await page.keyboard.press('Space');
  await expect(page.locator('.pause-badge.on')).toHaveCount(0);
  await page.keyboard.press('f');
  await expect(status(page)).toHaveText('Étape 3 / 15 · terminée');
  // l'étape terminée n'a plus de <span> d'écriture
  await expect(page.locator('.card.live .u')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(status(page)).toContainText('Étape 4 / 15');
  await page.keyboard.press('ArrowLeft');
  await expect(status(page)).toHaveText('Étape 3 / 15 · terminée');
});

test('le rythme « Sans pause » écrit une étape d’un trait', async ({ page }) => {
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 2);
  // seul le « @pause » écrit dans le fichier arrête l'écriture
  expect(await writeToEnd(page)).toEqual(['marqué']);
  // le réglage est conservé après rechargement
  await page.reload();
  await page.keyboard.press('k');
  await expect(page.getByRole('button', { name: 'Sans pause' })).toHaveAttribute('aria-pressed', 'true');
});

test('signale les erreurs d’un fichier ouvert, avec le numéro de ligne', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'cours.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('---\ntitre: Test\n---\n::: etape 1 A\n$$ a = b\n:::\n')
  });
  await page.getByRole('button', { name: '1 erreur' }).click();
  await expect(page.getByText('Ligne 5')).toBeVisible();
  await expect(page.getByText(/Formule centrée non fermée/)).toBeVisible();
});

test('thèmes et mode caméra', async ({ page }) => {
  await page.getByLabel('Thème (T)').selectOption('blanc');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'blanc');
  await page.locator('body').click({ position: { x: 600, y: 400 } });
  await page.keyboard.press('t');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'cahier');
  await page.keyboard.press('m');
  await expect(page.locator('.top')).toBeHidden();
  // rien à l’écran (donc rien dans la vidéo) tant que la souris reste loin des bords
  const pill = page.getByRole('toolbar', { name: 'Mode caméra' });
  const inkbar = page.getByRole('toolbar', { name: 'Annotations' });
  await page.mouse.move(600, 400);
  await expect(pill).toBeHidden();
  await expect(inkbar).toBeHidden();
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.mouse.move(size.width / 2, size.height - 30);
  await expect(pill).toBeVisible();
  await expect(inkbar).toBeHidden();
  await page.mouse.move(size.width - 30, size.height / 2);
  await expect(inkbar).toBeVisible();
  await expect(pill).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.top')).toBeVisible();
});

test('la politique de sécurité est en place', async ({ page }) => {
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain('unsafe-eval');
});

test('écriture fluide : aucune tâche longue pendant l’écriture', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'PerformanceObserver « longtask » n’existe que dans Chromium');
  test.setTimeout(120_000);
  await page.evaluate(() => {
    const w = window as unknown as { longTasks: number[] };
    w.longTasks = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.longTasks.push(e.duration))).observe({
      type: 'longtask',
      buffered: false
    });
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Rapide', exact: true }).click();
  await page.keyboard.press('Escape');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Space');
    await writeToEnd(page);
  }
  const tasks = await page.evaluate(() => (window as unknown as { longTasks: number[] }).longTasks);
  // budget : aucune tâche de plus de 100 ms (une image sautée au plus au début d'une étape)
  expect(Math.max(0, ...tasks)).toBeLessThan(100);
});
