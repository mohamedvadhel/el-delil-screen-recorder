import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Violations des règles WCAG 2.1 A et AA, dans la zone donnée ou toute la page. */
async function audit(page: Page, include?: string, skip: string[] = []): Promise<string[]> {
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (include) b = b.include(include);
  if (skip.length) b = b.disableRules(skip);
  // axe mesure les couleurs du moment : pendant le fondu d’ouverture d’une fenêtre, le texte
  // semble pâle. On attend la fin des animations qui se terminent (pas des clignotements sans fin).
  await page.evaluate(async (selector) => {
    const root = selector ? document.querySelector(selector) : document.documentElement;
    const running = (root?.getAnimations({ subtree: true }) ?? []).filter(
      (a) => a.effect?.getComputedTiming().endTime !== Infinity
    );
    await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
  }, include ?? null);
  const r = await b.analyze();
  return r.violations.map((v) => `${v.id} (${v.impact}) : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.enonce')).toBeVisible();
});

for (const skin of ['ardoise', 'vert', 'nuit', 'blanc', 'cahier'])
  test(`écran principal, thème ${skin}`, async ({ page }) => {
    await page.getByRole('combobox', { name: /Thème/ }).selectOption(skin);
    await page.locator('.stage').click();
    await page.keyboard.press('Space');
    await page.keyboard.press('f');
    await expect(page.locator('.stat')).toContainText('terminée');
    expect(await audit(page)).toEqual([]);
  });

test('fenêtres de dialogue', async ({ page }) => {
  const dialogs: [string, string][] = [
    ['Bibliothèque', 'Bibliothèque'],
    ['Partager', 'Partager le cours'],
    ['Rythme…', 'Rythme d’écriture et pauses'],
    ['Enregistrer', 'Enregistrer une vidéo'],
    // le bouton « ? » est masqué sur tablette (aide du clavier) : ouvert par la touche
    ['?', 'Raccourcis clavier']
  ];
  for (const [button, name] of dialogs) {
    if (button === '?') {
      await page.locator('.stage').click();
      await page.keyboard.press('?');
    } else await page.getByRole('button', { name: button, exact: true }).click();
    const d = page.getByRole('dialog', { name });
    await expect(d).toBeVisible();
    expect(await audit(page, 'dialog[open]'), name).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(d).toBeHidden();
  }
});

test('éditeur', async ({ page }) => {
  await page.getByRole('button', { name: /Éditer/ }).click();
  await expect(page.getByRole('textbox', { name: 'Texte du cours' })).toBeVisible();
  // la zone qui défile contient le texte éditable (atteint par Tab), qu'axe ne voit pas dans le shadow DOM
  expect(await audit(page, '.ed', ['scrollable-region-focusable'])).toEqual([]);
  await page.getByRole('button', { name: 'Simulations', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Simulations' })).toBeVisible();
  expect(await audit(page, 'dialog[open]')).toEqual([]);
});

test('clavier : aide avec ?, focus toujours visible', async ({ page, browserName }) => {
  await page.locator('.stage').click();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Safari ne met pas les boutons dans l'ordre de tabulation par défaut (réglage du système)
  test.skip(browserName === 'webkit', 'tabulation des boutons désactivée par défaut dans WebKit');
  const seen = new Set<string>();
  const hidden: string[] = [];
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      return {
        name: e.getAttribute('aria-label') ?? e.textContent?.trim().slice(0, 30) ?? e.tagName,
        visible: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2
      };
    });
    if (!f) continue;
    seen.add(f.name);
    if (!f.visible) hidden.push(f.name);
  }
  expect(hidden, 'éléments sans focus visible').toEqual([]);
  for (const name of ['Bibliothèque', 'Partager', 'Stylo']) expect([...seen].some((n) => n.includes(name))).toBe(true);
});
