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
  await bar.getByRole('button', { name: 'Nouvelle page' }).click();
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

/** Petite image PNG (rectangle clair avec une bande sombre), fabriquée dans la page. */
async function samplePng(page: Page): Promise<Buffer> {
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 200;
    const g = c.getContext('2d');
    if (!g) return '';
    g.fillStyle = '#f6f1e3';
    g.fillRect(0, 0, 400, 200);
    g.fillStyle = '#123';
    g.fillRect(40, 80, 320, 40);
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1] ?? '', 'base64');
}

test('pose une image, la rogne, la pivote, la retrouve après rechargement et la supprime', async ({ page }) => {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Image', exact: true }).click();
  await (await chooser).setFiles({ name: 'exercice.png', mimeType: 'image/png', buffer: await samplePng(page) });
  const bar = page.getByRole('toolbar', { name: 'Modifier l’image' });
  await expect(bar).toBeVisible();
  const frame = page.getByRole('application', { name: /Image sélectionnée/ });
  const before = await frame.boundingBox();
  if (!before) throw new Error('cadre introuvable');
  // rognage : le bas remonte jusqu'à ne garder qu'une bande
  await bar.getByRole('button', { name: 'Rogner' }).click();
  const bottom = frame.locator('.edge.b');
  const hb = await bottom.boundingBox();
  if (!hb) throw new Error('poignée introuvable');
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2, hb.y - before.height * 0.4, { steps: 5 });
  await page.mouse.up();
  await bar.getByRole('button', { name: 'Fin du rognage' }).click();
  const after = await frame.boundingBox();
  expect(after?.height ?? 0).toBeLessThan(before.height * 0.7);
  // angle précis
  await bar.getByRole('spinbutton', { name: 'Angle' }).fill('-12');
  await bar.getByRole('spinbutton', { name: 'Angle' }).press('Tab');
  await expect(frame).toHaveAttribute('style', /rotate\(-12deg\)/);
  await bar.getByRole('button', { name: 'Terminé' }).click();
  await expect(bar).toBeHidden();
  // l'image est dessinée sur le tableau
  const box = (await page.locator('.stage').boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.waitForTimeout(600);
  await page.reload();
  await page.keyboard.press('Space');
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await page.waitForTimeout(300);
  // pointeur : un clic sur l'image la sélectionne
  await page.keyboard.press('v');
  await page.mouse.click(after ? after.x + after.width / 2 : cx, after ? after.y + after.height / 2 : cy);
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('spinbutton', { name: 'Angle' })).toHaveValue('-12');
  await page.keyboard.press('Delete');
  await expect(bar).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: 'Image supprimée' })).toBeVisible();
  await page.getByRole('button', { name: 'Remettre' }).click();
  await page.mouse.click(after ? after.x + after.width / 2 : cx, after ? after.y + after.height / 2 : cy);
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: 'Supprimer' }).click();
  await expect(bar).toBeHidden();
});

test('image de rappel : affichée et masquée d’un clic, annotée, placée à droite, supprimée', async ({ page }) => {
  await page.getByRole('button', { name: 'Rappels' }).click();
  const tray = page.getByRole('dialog', { name: 'Images de rappel' });
  const chooser = page.waitForEvent('filechooser');
  await tray.getByRole('button', { name: 'Ajouter' }).click();
  await (await chooser).setFiles({ name: 'rappel.png', mimeType: 'image/png', buffer: await samplePng(page) });
  const bar = page.getByRole('toolbar', { name: 'Modifier l’image' });
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: 'Terminé' }).click();
  const shown = page.getByRole('img', { name: 'Image de rappel affichée' });
  const recallBar = page.getByRole('toolbar', { name: 'Rappel affiché' });
  await expect(shown).toBeVisible();
  await expect(recallBar).toBeVisible();
  // on écrit sur le rappel
  await page.keyboard.press('Escape'); // ferme le panneau
  await page.keyboard.press('d');
  await draw(page, [
    [0.4, 0.5],
    [0.6, 0.52]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  await recallBar.getByRole('button', { name: 'Masquer' }).click();
  await expect(shown).toBeHidden();
  // un clic dans le panneau le réaffiche, avec son annotation
  await page.getByRole('button', { name: 'Rappels' }).click();
  await tray.getByRole('button', { name: 'Rappel 1' }).click();
  await expect(shown).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Rappel 1' })).toHaveAttribute('aria-pressed', 'true');
  await recallBar.getByRole('button', { name: 'Droite' }).click();
  await recallBar.getByRole('button', { name: 'Modifier' }).click();
  const frame = page.getByRole('application', { name: /Image sélectionnée/ });
  const fb = await frame.boundingBox();
  const sb = await page.locator('.stage').boundingBox();
  expect((fb?.x ?? 0) + (fb?.width ?? 0) / 2).toBeGreaterThan((sb?.x ?? 0) + (sb?.width ?? 0) / 2);
  await bar.getByRole('button', { name: 'Supprimer' }).click();
  await expect(shown).toBeHidden();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '0');
  await expect(tray.getByRole('button', { name: 'Rappel 1' })).toHaveCount(0);
});

/** Outils des tracés enregistrés (IndexedDB), dans l'ordre. */
async function savedTools(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const req = indexedDB.open('studio-tableau');
        req.onsuccess = () => {
          const all = req.result.transaction('ink').objectStore('ink').getAll();
          all.onsuccess = () =>
            resolve(
              (all.result as { data: { anchors: Record<string, { t: string }[]> } }[]).flatMap((r) =>
                Object.values(r.data.anchors).flatMap((l) => l.map((s) => s.t))
              )
            );
        };
      })
  );
}

test('forme nette : un cercle tenu immobile à la fin devient un vrai cercle, un trait rapide reste à main levée', async ({
  page
}) => {
  await page.keyboard.press('d');
  // L’écriture est terminée avant la fin du déplacement de la caméra.
  // Un tracé à coordonnées écran fixes exige un tableau immobile.
  const stage = page.locator('.stage');
  let previous = -1;
  await expect
    .poll(async () => {
      const top = await stage.evaluate((el) => el.scrollTop);
      const stable = top === previous;
      previous = top;
      return stable;
    })
    .toBe(true);
  const box = await page.locator('.stage').boundingBox();
  if (!box) throw new Error('tableau introuvable');
  const cx = box.x + box.width * 0.5;
  const cy = box.y + box.height * 0.6;
  const r = 70;
  await page.mouse.move(cx + r, cy);
  await page.mouse.down();
  for (let i = 1; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2 * 1.04;
    await page.mouse.move(cx + r * Math.cos(t) * (1 + 0.04 * Math.sin(5 * t)), cy + r * Math.sin(t));
  }
  // le stylet reste immobile : la forme apparaît
  await page.waitForTimeout(800);
  await page.mouse.up();
  // trait libre, levé tout de suite (ordre des ancres non garanti : on trie)
  await draw(page, [
    [0.2, 0.3],
    [0.25, 0.36],
    [0.3, 0.31],
    [0.36, 0.38]
  ]);
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');
  await page.waitForTimeout(700);
  expect((await savedTools(page)).sort()).toEqual(['ellipse', 'pen']);
});

test('rappels pilotés depuis la fenêtre présentateur', async ({ page, context }) => {
  // un rappel ajouté puis masqué sur le tableau
  await page.getByRole('button', { name: 'Rappels' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('dialog', { name: 'Images de rappel' }).getByRole('button', { name: 'Ajouter' }).click();
  await (await chooser).setFiles({ name: 'rappel.png', mimeType: 'image/png', buffer: await samplePng(page) });
  await page.getByRole('toolbar', { name: 'Modifier l’image' }).getByRole('button', { name: 'Terminé' }).click();
  const shown = page.getByRole('img', { name: 'Image de rappel affichée' });
  await page.getByRole('toolbar', { name: 'Rappel affiché' }).getByRole('button', { name: 'Masquer' }).click();
  await page.keyboard.press('Escape');
  await expect(shown).toBeHidden();

  const pres = await context.newPage();
  await pres.goto('/?presentateur');
  const recalls = pres.getByRole('region', { name: 'Rappels' });
  const thumb = recalls.getByRole('button', { name: 'Rappel 1' });
  await expect(thumb.locator('img')).toHaveAttribute('src', /^data:image\/jpeg/);
  await thumb.click();
  await expect(shown).toBeVisible();
  await expect(thumb).toHaveAttribute('aria-pressed', 'true');
  // aucun bouton du rappel sur le tableau n'est nécessaire : tout se fait d'ici
  await recalls.getByRole('button', { name: 'Droite' }).click();
  await recalls.getByRole('button', { name: 'Masquer' }).click();
  await expect(shown).toBeHidden();
  await expect(thumb).toHaveAttribute('aria-pressed', 'false');
  await pres.close();
});

test('géométrie : le stylo suit la règle, le compas trace un arc, fond quadrillé', async ({ page }) => {
  await page.getByRole('button', { name: 'Géométrie' }).click();
  const tray = page.getByRole('dialog', { name: 'Géométrie' });
  await tray.getByRole('button', { name: 'Quadrillé' }).click();
  await expect(page.locator('.stage')).toHaveAttribute('data-fond', 'quad');
  await tray.getByRole('button', { name: 'Règle' }).click();
  await expect(page.getByRole('button', { name: 'Stylo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const ruler = page.locator('.instruments rect.body');
  await expect(ruler).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tray).toBeHidden();
  // trait tremblé juste au-dessus du bord de la règle : enregistré comme un segment droit
  const rb = await ruler.boundingBox();
  if (!rb) throw new Error('règle introuvable');
  const y = rb.y - 12;
  await page.mouse.move(rb.x + 40, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(rb.x + 40 + i * 25, y + (i % 2 ? 6 : -6));
  await page.mouse.up();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '1');
  // compas : la tête tourne autour de la pointe, la mine trace un arc
  await page.getByRole('button', { name: 'Géométrie' }).click();
  await tray.getByRole('button', { name: 'Règle' }).click();
  await tray.getByRole('button', { name: 'Compas' }).click();
  await page.keyboard.press('Escape');
  const head = page.locator('.instruments .tete');
  const pt = page.locator('.instruments .pointe');
  const hb = await head.boundingBox();
  const pb = await pt.boundingBox();
  if (!hb || !pb) throw new Error('compas introuvable');
  const c = [pb.x + pb.width / 2, pb.y + pb.height / 2] as const;
  const h = [hb.x + hb.width / 2, hb.y + hb.height / 2] as const;
  const R = Math.hypot(h[0] - c[0], h[1] - c[1]);
  const a0 = Math.atan2(h[1] - c[1], h[0] - c[0]);
  await page.mouse.move(...h);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) {
    const a = a0 + (i / 20) * Math.PI;
    await page.mouse.move(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a));
  }
  await page.mouse.up();
  await expect(strokes(page)).toHaveAttribute('data-strokes', '2');
  await expect.poll(() => savedTools(page)).toEqual(['poly', 'poly']);
  if (process.env.SHOT) await page.locator('.board').screenshot({ path: process.env.SHOT });
});
