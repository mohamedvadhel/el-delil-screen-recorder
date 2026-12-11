import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/**
 * Budgets du §1 de docs/PLAN.md mesurés dans le navigateur (Chromium : seul à exposer le
 * protocole DevTools pour ralentir le processeur et le réseau, et la mémoire).
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'mesures par le protocole DevTools de Chromium');

const suites = readFileSync('lessons/suites-rattrapage-2026-ex1.tableau.md', 'utf8');
const pret = (page: Page): Promise<number> =>
  page.evaluate(() => performance.getEntriesByName('studio:pret')[0]?.startTime ?? Infinity);

test('premier affichage < 1,5 s sur un iPad simulé (processeur ×4, 4G lente)', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/');
  await expect(page.locator('.enonce')).toBeVisible();
  const fcp = await page.evaluate(
    () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Infinity
  );
  console.log(`premier affichage : ${Math.round(fcp)} ms, prêt : ${Math.round(await pret(page))} ms`);
  expect(fcp).toBeLessThan(1500);
});

test('ouverture suivante, hors ligne < 400 ms', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // le service worker contrôle maintenant la page
  await expect(page.locator('.enonce')).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.enonce')).toBeVisible();
  const t = await pret(page);
  console.log(`ouverture hors ligne : ${Math.round(t)} ms`);
  expect(t).toBeLessThan(400);
  await context.setOffline(false);
});

test('ouvrir un cours de 30 étapes < 150 ms', async ({ page }) => {
  await page.goto('/');
  // cours de 30 étapes : les étapes du cours d'exemple répétées
  const body = suites.replace(/^---[\s\S]*?---/, '').replace(/^::: enonce[\s\S]*?^:::$/m, '');
  const steps = (body.match(/^::: /gm) ?? []).length;
  const copies = Math.ceil(30 / steps);
  const big = `---\nid: perf-30\ntitre: Trente étapes\n---\n${Array.from({ length: copies }, () => body).join('\n')}`;
  await page.locator('header input[type=file]').setInputFiles({
    name: 'perf.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(big)
  });
  await expect(page.locator('.crumb')).toContainText('Trente étapes');
  const n = await page.locator('nav.plan .ps').count();
  expect(n).toBeGreaterThanOrEqual(30);
  const select = page.getByRole('combobox', { name: 'Cours' });
  const other = await select.locator('option').nth(1).getAttribute('value');
  await select.selectOption(other ?? '');
  const ms = await page.evaluate(async (id) => {
    const sel = document.querySelector<HTMLSelectElement>('header select[aria-label="Cours"]');
    if (!sel) return Infinity;
    const t0 = performance.now();
    sel.value = id;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    // attend que le plan et le tableau soient à jour puis que l'image soit peinte
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    return performance.now() - t0;
  }, 'perf-30');
  await expect(page.locator('nav.plan .ps')).toHaveCount(n);
  console.log(`ouverture d'un cours de ${n} étapes : ${Math.round(ms)} ms`);
  expect(ms).toBeLessThan(150);
});

test('mémoire stable après de nombreux passages dans le cours', async ({ page }) => {
  await page.goto('/');
  const cdp = await page.context().newCDPSession(page);
  const heap = async (): Promise<number> => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    return usedSize;
  };
  const tour = async (): Promise<void> => {
    await page.getByRole('button', { name: 'Afficher toute la correction' }).click();
    await expect(page.locator('.stat')).toContainText('correction terminée');
    await page.getByRole('button', { name: 'Recommencer' }).click();
  };
  for (let i = 0; i < 3; i++) await tour(); // échauffement (caches KaTeX, JIT)
  const before = await heap();
  for (let i = 0; i < 20; i++) await tour();
  const after = await heap();
  console.log(`tas JS : ${(before / 1e6).toFixed(1)} Mo → ${(after / 1e6).toFixed(1)} Mo`);
  expect(after - before).toBeLessThan(3e6);
});
