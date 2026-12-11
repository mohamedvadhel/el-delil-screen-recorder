import { expect, test } from '@playwright/test';

/** Tablettes Android en portrait (Galaxy Tab S4 : 712 px ; tablettes 10″ : 800 px). */
for (const [width, height] of [
  [712, 1138],
  [800, 1280]
] as const)
  test.describe(`tablette en portrait, ${width} px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true });

    test('commandes accessibles au doigt, en-tête sur deux lignes, rien sous la palette', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('.enonce')).toBeVisible();
      // sans clavier, ces commandes doivent rester à l'écran
      for (const name of ['Rythme…', 'Partager', 'Bibliothèque', 'Rejouer', 'Terminer'])
        await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
      await expect(page.locator('header label', { hasText: 'Ouvrir' })).toBeVisible();

      const top = await page.locator('header.top').boundingBox();
      expect(top?.height).toBeLessThan(120);
      // les boutons du bas tiennent sur une ligne
      const main = await page.locator('footer .btn.main').boundingBox();
      expect(main?.height).toBeLessThan(50);

      await page.getByRole('button', { name: /Commencer/ }).click();
      await page.getByRole('button', { name: 'Terminer', exact: true }).click();
      await expect(page.locator('.card.live .sheet-btn')).toBeVisible();
      // ni le texte ni le bouton du brouillon ne passent sous la palette d'annotations
      const covered = await page.evaluate(() => {
        const bar = document.querySelector('.inkbar')?.getBoundingClientRect();
        if (!bar) return ['palette absente'];
        return [...document.querySelectorAll<HTMLElement>('.col .sheet-btn, .col p, .col li, .col .katex')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && r.right > bar.left && r.bottom > bar.top && r.top < bar.bottom;
          })
          .map((e) => e.className || e.tagName);
      });
      expect(covered).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });
