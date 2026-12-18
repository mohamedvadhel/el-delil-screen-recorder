import { expect, test } from '@playwright/test';

test('Atelier 3D : construire, déplacer, annuler et rouvrir une figure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Géométrie', exact: true }).click();
  await page.getByRole('button', { name: 'Atelier 3D' }).click();
  const panel = page.locator('.atelier');
  const click = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const svg = panel.locator('svg');
  const screen = (x: number, y: number) =>
    svg.evaluate(
      (el, [x, y]: [number, number]) => {
        const matrix = (el as SVGSVGElement).getScreenCTM();
        if (!matrix) throw Error('Grille indisponible');
        const pt = new DOMPoint(32 * x, -32 * y).matrixTransform(matrix);
        return { x: pt.x, y: pt.y };
      },
      [x, y] as [number, number]
    );
  const add = async (x: number, y: number) => {
    const p = await screen(x, y);
    await page.mouse.click(p.x, p.y);
  };
  const drag = async (x: number, y: number, u: number, v: number) => {
    const p = await screen(x, y),
      q = await screen(u, v);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(q.x, q.y, { steps: 6 });
    await page.mouse.up();
  };
  await add(-3, -2);
  await add(3, -2);
  await add(0, 3);
  await click('Segment');
  await add(-3, -2);
  await add(3, -2);
  await expect(panel.locator('[data-link]')).toHaveCount(1);
  await drag(0, -2, 0, -1);
  const vertex = (id: string) => panel.locator('[data-vertex="' + id + '"]');
  await expect(vertex('A')).toHaveAttribute('transform', 'translate(-96,32)');
  await expect(vertex('B')).toHaveAttribute('transform', 'translate(96,32)');
  await click('Annuler');
  await expect(vertex('A')).toHaveAttribute('transform', 'translate(-96,64)');
  await click('Rétablir');
  await drag(-3, -1, -2, -1);
  await expect(vertex('A')).toHaveAttribute('transform', 'translate(-64,32)');
  await add(0, 1);
  const tetra = async () => {
    await click('Tétraèdre');
    for (const id of 'ABCD') await click(id);
  };
  await tetra();
  await expect(panel.getByRole('status')).toContainText('hauteur');
  await panel.getByLabel('Coordonnée z').fill('4');
  await tetra();
  await click('Oblique');
  await expect(panel.locator('[data-link="1"] .edge')).toHaveCount(6);
  await click('Volume');
  for (const id of 'ABCD') await click(id);
  const reading = panel.locator('.reading');
  await expect(reading).toContainText('Aire ABC = 10 u² · h = 4 u · V = 13,333 u³');
  await click('Vue seule');
  await expect(reading).toBeVisible();
  await expect(panel.locator('aside')).toHaveCount(0);
  await click('Modifier');
  const count = await page.locator('.ps').count();
  await click('Ajouter au cours');
  const scene = page.locator('.card.live .anim');
  await expect(scene).toBeInViewport();
  await expect(scene.locator('.anim-read')).toContainText('V = 13,333 u³');
  await expect(page.locator('.ps')).toHaveCount(count + 1);
  await scene.hover();
  await scene.getByRole('button', { name: 'Modifier la figure' }).click();
  await expect(panel.getByText('Tétraèdre ABCD')).toBeVisible();
  await click('D');
  await expect(panel.getByLabel('Coordonnée z')).toHaveValue('4');
  await click('Augmenter z');
  await expect(reading).toContainText('h = 4,25 u · V = 14,167 u³');
  await click('Enregistrer');
  await expect(page.locator('.ps')).toHaveCount(count + 1);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<boolean>((resolve) => {
            const req = indexedDB.open('studio-tableau');
            req.onsuccess = () => {
              const all = req.result.transaction('lessons').objectStore('lessons').getAll();
              all.onsuccess = () => {
                resolve(all.result.some((r: { source: string }) => r.source.includes('point: D ; 0 ; 1 ; 4.25')));
                req.result.close();
              };
            };
          })
      )
    )
    .toBe(true);
  await page.reload();
  await expect(page.locator('.ps')).toHaveCount(count + 1);
  // Sur iPad, le plan est un tiroir qu’il faut ouvrir avant de choisir l’étape.
  const plan = page.getByRole('button', { name: 'Plan', exact: true });
  if (await plan.isVisible()) await plan.click();
  await page.locator('.ps').last().click();
  await page.keyboard.press('f');
  await scene.hover();
  await scene.getByRole('button', { name: 'Modifier la figure' }).click();
  await click('D');
  await expect(panel.getByLabel('Coordonnée z')).toHaveValue('4.25');
  await expect(reading).toContainText('V = 14,167 u³');
  await click('Retirer D et ses liens');
  await expect(reading).toHaveCount(0);
  await expect(panel.locator('[data-link]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
