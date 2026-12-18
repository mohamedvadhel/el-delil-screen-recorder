import { spawn } from 'node:child_process';
import { expect, test } from '@playwright/test';

test('compagnon : invitation privée, stylet, commandes, reconnexion et arrêt', async ({
  page,
  browser,
  browserName
}) => {
  test.skip(browserName !== 'chromium', 'Le poste de capture requiert Chromium.');
  test.setTimeout(75000);
  const pc = page;
  const origin = 'http://127.0.0.1:4189';
  const service = spawn(process.execPath, ['scripts/companion.mjs'], {
    env: { ...process.env, PORT: '4189', HOST: '127.0.0.1', PUBLIC_ORIGIN: origin, TLS_CERT: '', TLS_KEY: '' }
  });
  const tablet = await browser.newPage({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  const errors: string[] = [];
  for (const p of [tablet, pc]) p.on('pageerror', (e) => errors.push(e.message));
  try {
    await expect
      .poll(async () =>
        fetch(origin)
          .then((r) => r.ok)
          .catch(() => false)
      )
      .toBe(true);
    await pc.goto(origin);
    await pc.keyboard.press('Space');
    await pc.keyboard.press('f');
    await expect(pc.locator('.stat')).toContainText('terminée');
    await pc.getByRole('button', { name: 'Partager', exact: true }).click();
    await pc.getByText('Connecter une tablette').click();
    await expect(pc.getByRole('img', { name: 'QR code de connexion à Studio' })).toBeVisible();
    const url = await pc.getByLabel('Lien temporaire').inputValue();
    await tablet.goto(url);
    await expect(tablet.locator('strong')).toHaveText(/^\d{6}$/);
    await expect(pc.locator('dialog[open] strong')).toHaveText(await tablet.locator('strong').innerText());
    await expect(tablet.locator('nav')).toHaveCount(0);
    await pc.bringToFront();
    await pc.getByText('Autoriser et partager cet onglet').click();
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toBeVisible({ timeout: 20000 });
    await expect(tablet.locator('.waiting')).toHaveCount(0, { timeout: 12000 });
    await tablet.getByRole('button', { name: 'Stylo', exact: true }).tap();
    await expect(tablet.getByRole('button', { name: 'Stylo' })).toHaveAttribute('aria-pressed', 'true');
    await tablet.getByRole('button', { name: 'Couleur 2' }).click();
    await expect(tablet.getByRole('button', { name: 'Couleur 2' })).toHaveAttribute('aria-pressed', 'true');
    await pc.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    const recording = pc.getByRole('dialog', { name: 'Enregistrer une vidéo' });
    await recording.getByRole('radio', { name: '720p' }).click();
    await recording.getByRole('button', { name: /Démarrer/ }).click();
    await expect(pc.getByRole('timer')).toBeVisible({ timeout: 12000 });
    await tablet.bringToFront();
    const box = await tablet.locator('canvas').boundingBox();
    if (!box) throw Error('Tableau absent');
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const pen = await tablet.context().newCDPSession(tablet);
    await pen.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x - 20, y: y + 30 }] });
    await pen.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      pointerType: 'pen',
      x,
      y,
      button: 'left',
      buttons: 1,
      clickCount: 1,
      force: 0.3
    });
    for (let n = 1; n <= 12; n++)
      await pen.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        pointerType: 'pen',
        x: x + n * 9,
        y: y + n * 2,
        buttons: 1,
        force: 0.3 + n / 20
      });
    await pen.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      pointerType: 'pen',
      x: x + 108,
      y: y + 24,
      button: 'left',
      buttons: 0,
      clickCount: 1
    });
    await pen.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const strokes = pc.locator('.inkbar');
    await expect(strokes).toHaveAttribute('data-strokes', '1');
    await pc.keyboard.press('Control+z');
    await expect(strokes).toHaveAttribute('data-strokes', '0');
    await tablet.getByRole('button', { name: 'Rétablir' }).click();
    await expect(strokes).toHaveAttribute('data-strokes', '1');
    // Le même tableau doit recevoir les traits du doigt dans les deux orientations du téléphone.
    const finger = tablet.getByRole('button', { name: 'Doigt' });
    await expect(finger).toHaveAttribute('aria-pressed', 'false');
    await expect(tablet.getByRole('button', { name: 'Stylet seul' })).toHaveAttribute('aria-pressed', 'true');
    await finger.tap();
    await expect(finger).toHaveAttribute('aria-pressed', 'true');
    for (const size of [
      { width: 360, height: 800 },
      { width: 800, height: 360 }
    ]) {
      await tablet.setViewportSize(size);
      await expect.poll(() => tablet.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
      await expect(tablet.locator('.viewport')).toHaveAttribute('data-width', String(size.width));
      const surface = await tablet.locator('canvas').boundingBox();
      if (!surface) throw Error('Tableau mobile absent');
      const point = { x: surface.x + surface.width / 2, y: surface.y + surface.height / 2 };
      await pen.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      for (const dx of [22, 42])
        await pen.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x + dx }] });
      await pen.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(strokes).toHaveAttribute('data-strokes', '2');
      await pc.keyboard.press('Control+z');
      await expect(strokes).toHaveAttribute('data-strokes', '1');
    }
    await tablet.setViewportSize({ width: 1024, height: 768 });
    await tablet.getByRole('button', { name: 'Stylet seul' }).tap();
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await expect(tablet.getByLabel('Notes du professeur')).toBeVisible();
    await tablet.getByRole('button', { name: 'Arrêter', exact: true }).click();
    const videos = pc.getByRole('dialog', { name: 'Mes vidéos' });
    await expect(videos.getByRole('status')).toContainText('Vidéo enregistrée', { timeout: 15000 });
    await expect(videos.getByRole('listitem').first()).toContainText(/\.(mp4|webm)/);
    await pc.keyboard.press('Escape');
    await tablet.getByRole('button', { name: 'Suivant →' }).click();
    await expect(pc.locator('.stat')).toContainText('Étape 2');
    await tablet.context().setOffline(true);
    await expect(pc.locator('.paired')).toHaveCount(1);
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toHaveCount(0);
    await tablet.context().setOffline(false);
    await expect(tablet.getByRole('button', { name: 'Présentateur' })).toBeVisible({ timeout: 20000 });
    await expect(tablet.locator('.waiting')).toHaveCount(0, { timeout: 12000 });
    await pc.locator('header input[type=file]').setInputFiles('lessons/cinematique.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await tablet.getByRole('button', { name: 'Pas ▶' }).click();
    await expect(pc.locator('.card.live .anim-v').first()).not.toHaveText('0');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await pc.keyboard.press('v');
    await expect(tablet.getByRole('button', { name: 'Manipuler' })).toHaveAttribute('aria-pressed', 'true');
    await tablet.getByRole('button', { name: 'Centrer la simulation' }).click();
    await expect(pc.locator('.card.live .anim-scene')).toBeInViewport();
    await tablet.getByText('Retour à zéro', { exact: true }).click();
    const ring = tablet.locator('.surface > svg circle').first();
    await expect(ring).toBeVisible();
    const count = await strokes.getAttribute('data-strokes');
    const drag = async (dx: number, dy: number) => {
      // Deux étapes successives peuvent toutes deux avoir des poignées. Attendre la position
      // de la nouvelle scène dans le repère du PC avant de poser le stylet sur la tablette.
      await pc.mouse.move(1, 1);
      await pc
        .locator('.card.live .anim-scene')
        .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      let x = 0,
        y = 0,
        previous = '';
      await expect
        .poll(async () => {
          const target = await pc
            .locator('.card.live .anim-handle')
            .first()
            .evaluate((el) => {
              const box = el.getBoundingClientRect();
              // Une poignée peut encore être masquée lors du passage d’une étape à l’autre.
              if (document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) !== el) return null;
              return box.toJSON() as { x: number; y: number; width: number; height: number };
            });
          const [handle] = await ring.evaluateAll((nodes) =>
            nodes.map((el) => {
              const r = el.getBoundingClientRect();
              return {
                cx: Number(el.getAttribute('cx')),
                cy: Number(el.getAttribute('cy')),
                x: r.x + r.width / 2,
                y: r.y + r.height / 2
              };
            })
          );
          if (
            !target ||
            !handle ||
            Math.hypot(handle.cx - target.x - target.width / 2, handle.cy - target.y - target.height / 2) >= 1
          ) {
            previous = '';
            return false;
          }
          x = handle.x;
          y = handle.y;
          const current = JSON.stringify(handle);
          const stable = previous === current;
          previous = current;
          return stable;
        })
        .toBe(true);
      await pen.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        pointerType: 'pen',
        x,
        y,
        button: 'left',
        buttons: 1,
        clickCount: 1,
        force: 0.5
      });
      await pen.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        pointerType: 'pen',
        x: x + dx,
        y: y + dy,
        buttons: 1,
        force: 0.5
      });
      await pen.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        pointerType: 'pen',
        x: x + dx,
        y: y + dy,
        button: 'left',
        buttons: 0,
        clickCount: 1
      });
    };
    const a = pc.locator('.card.live .anim');
    await drag(45, 0);
    await expect(a.locator('.anim-v').nth(1)).not.toHaveText('1');
    expect(await strokes.getAttribute('data-strokes')).toBe(count);
    const plot = await a.locator('.anim-curve svg').boundingBox();
    const surface = await tablet.locator('canvas').boundingBox();
    const size = pc.viewportSize();
    if (!plot || !surface || !size) throw Error('Graphe absent');
    const scale = Math.min(surface.width / size.width, surface.height / size.height);
    await tablet.mouse.click(
      surface.x + surface.width / 2 + (plot.x + plot.width / 2 - size.width / 2) * scale,
      surface.y + surface.height / 2 + (plot.y + plot.height / 2 - size.height / 2) * scale
    );
    await expect(a.locator('.anim-v').first()).not.toHaveText('0');
    await expect(ring).toHaveCount(0);
    await tablet.setViewportSize({ width: 768, height: 1024 });
    await pc.locator('header input[type=file]').setInputFiles('lessons/plans-inclines.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await expect(tablet.locator('.surface > svg circle')).toHaveCount(2);
    await expect(a.locator('input').first()).toHaveValue('30');
    await drag(0, 32);
    await expect(a.locator('input').first()).not.toHaveValue('30');
    await tablet.getByRole('button', { name: 'Stylo', exact: true }).click();
    await expect(ring).toHaveCount(0);
    await tablet.getByRole('button', { name: 'Manipuler' }).click();
    await expect(ring).toBeVisible();
    await pc.locator('header input[type=file]').setInputFiles('lessons/electricite.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await expect(a.locator('[data-handle="E"]')).toBeVisible();
    await expect(tablet.locator('header')).toContainText('Champs et circuits');
    await expect(ring).toBeVisible();
    await drag(0, 48);
    await expect(a.locator('.anim-v').nth(4)).toHaveText(/^−/);
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await expect(tablet.locator('.anim h2')).toContainText('ns');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await pc.locator('.ps').nth(3).click();
    await pc.keyboard.press('f');
    await expect(a.locator('[data-handle="R1"]')).toBeVisible();
    await expect(ring).toBeVisible();
    await drag(18, 0);
    await expect(a.locator('input').nth(1)).not.toHaveValue('100');
    const R1 = Number(await a.locator('input').nth(1).inputValue());
    await a.hover();
    const file = pc.waitForEvent('download');
    await a.getByRole('button', { name: 'Exporter' }).click();
    const stream = await (await file).createReadStream();
    let json = '';
    for await (const chunk of stream) json += String(chunk);
    expect(JSON.parse(json)).toEqual({
      format: 'el-delil.simulation',
      version: 1,
      model: 'derivation',
      params: { U: 6, R1, R2: 200, fermeture: 1 },
      courbe: true
    });
    await pc.locator('header input[type=file]').setInputFiles('lessons/chimie.tableau.md');
    await pc.locator('.ps').nth(4).click();
    await pc.keyboard.press('f');
    await expect(tablet.locator('header')).toContainText('De l’atome au dosage');
    await expect(tablet.locator('.surface > svg circle')).toHaveCount(1);
    await drag(0, -14);
    await expect(a.locator('input').first()).not.toHaveValue('20');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await expect(tablet.locator('.anim h2')).toContainText('mL');
    await tablet.getByRole('button', { name: 'Équivalence', exact: true }).click();
    await expect(a.locator('.anim-v').nth(2)).toHaveText('7');
    await pc.locator('header input[type=file]').setInputFiles('lessons/mathematiques.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    const abscissa = tablet.getByRole('slider', { name: 'Abscisse' });
    await expect(abscissa).toHaveValue('-2');
    await abscissa.fill('-1');
    await expect(a.locator('.anim-v').nth(2)).toHaveText('−2');
    await pc.keyboard.press('0');
    await expect(abscissa).toHaveValue('-2');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await pc.locator('header input[type=file]').setInputFiles('lessons/maths-7e.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await expect(tablet.locator('header')).toContainText('Cinq expériences');
    await drag(-22, 16);
    await expect(a.locator('input').first()).not.toHaveValue('2');
    await expect(a.locator('input').nth(1)).not.toHaveValue('1');
    await pc.locator('header input[type=file]').setInputFiles('lessons/physique-avancee.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await expect(tablet.locator('header')).toContainText('Laplace');
    await drag(-24, 0);
    await expect(a.locator('input').first()).not.toHaveValue('2');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await tablet.getByRole('button', { name: 'Champ perpendiculaire', exact: true }).click();
    await expect(a.locator('.anim-v').first()).toHaveText('90');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await pc.locator('header input[type=file]').setInputFiles('lessons/libre.tableau.md');
    await pc.locator('.ps').nth(3).click();
    await pc.keyboard.press('f');
    await expect(tablet.locator('header')).toContainText('Quatre expériences');
    await expect(a.locator('[data-handle="a"]')).toBeVisible();
    await expect(ring).toBeVisible();
    await drag(18, 14);
    await expect(a.locator('input').first()).not.toHaveValue('4');
    await expect(a.locator('input').nth(1)).not.toHaveValue('3');
    await pc.locator('header input[type=file]').setInputFiles('lessons/espace.tableau.md');
    await pc.locator('.ps').first().click();
    await pc.keyboard.press('f');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await expect(tablet.locator('.anim h2')).toContainText('pyramide');
    await tablet.getByRole('slider', { name: /zoom/i }).fill('125');
    await expect(a.getByRole('slider', { name: /Paramètre zoom/ })).toHaveValue('125');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await expect(tablet.locator('canvas')).toBeVisible();
    const canvas = await tablet.locator('canvas').boundingBox();
    const scene = await a.locator('.orbit').boundingBox();
    if (!canvas || !scene) throw Error('Scène 3D absente');
    const k = Math.min(canvas.width / size.width, canvas.height / size.height);
    const sx = canvas.x + canvas.width / 2 + (scene.x + scene.width / 2 - size.width / 2) * k;
    const sy = canvas.y + canvas.height / 2 + (scene.y + scene.height / 2 - size.height / 2) * k;
    await tablet.mouse.move(sx, sy);
    await tablet.mouse.down();
    await tablet.mouse.move(sx + 25, sy + 10, { steps: 5 });
    await tablet.mouse.up();
    await expect(a.getByRole('slider', { name: /Paramètre azimut/ })).not.toHaveValue('32');
    await pc.locator('header input[type=file]').setInputFiles('lessons/geometrie-3d.tableau.md');
    await pc.locator('.ps').nth(2).click();
    await pc.keyboard.press('f');
    await tablet.getByRole('button', { name: 'Présentateur' }).click();
    await tablet.getByRole('button', { name: '−60 %', exact: true }).click();
    await expect(a.locator('.anim-v').first()).toHaveText('−60');
    await expect(a.locator('.anim-v').last()).toHaveText('4');
    await tablet.getByRole('button', { name: 'Grand cercle', exact: true }).click();
    await expect(a.locator('.anim-v').last()).toHaveText('5');
    await tablet.getByRole('button', { name: 'Tableau', exact: true }).click();
    await pc.getByRole('button', { name: 'Géométrie', exact: true }).click();
    await pc.getByRole('button', { name: 'Atelier 3D' }).click();
    const panel = pc.locator('.atelier');
    const surface3d = tablet.getByLabel('Manipuler la figure');
    await expect(surface3d).toBeVisible();
    const rect = await surface3d.boundingBox();
    const grid = await panel.locator('svg').boundingBox();
    if (!rect || !grid) throw Error('Atelier absent');
    const factor = Math.min(rect.width / size.width, rect.height / size.height);
    const px = rect.x + rect.width / 2 + (grid.x + grid.width / 2 - size.width / 2) * factor;
    const py = rect.y + rect.height / 2 + (grid.y + grid.height / 2 - size.height / 2) * factor;
    const press = () =>
      pen.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        pointerType: 'pen',
        x: px,
        y: py,
        button: 'left',
        buttons: 1,
        clickCount: 1,
        force: 0.5
      });
    const release = (x: number) =>
      pen.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        pointerType: 'pen',
        x,
        y: py,
        button: 'left',
        buttons: 0
      });
    await press();
    await release(px);
    await expect(panel.getByLabel('Coordonnée x')).toHaveValue('0');
    await press();
    // Le défilement du cours masqué ne doit pas annuler le geste sur la grille fixe.
    await pc.locator('.stage').evaluate((el) => {
      el.scrollTop = el.scrollTop > 0 ? 0 : el.scrollHeight;
    });
    await pen.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      pointerType: 'pen',
      x: px + 28,
      y: py,
      buttons: 1,
      force: 0.5
    });
    await release(px + 28);
    await expect(panel.getByLabel('Coordonnée x')).not.toHaveValue('0');
    await expect(panel.locator('[data-vertex]')).toHaveCount(1);
    await panel.getByRole('button', { name: 'Ajouter au cours' }).click();
    await expect(panel).toHaveCount(0);
    await tablet.getByText('Quitter', { exact: true }).click();
    await expect(pc.locator('.paired')).toHaveCount(0);
    await expect(tablet.getByText('Session terminée.')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await tablet.close();
    service.kill();
  }
});
