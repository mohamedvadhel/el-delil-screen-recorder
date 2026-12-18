import { expect, test, type Page } from '@playwright/test';

async function openStep(page: Page, index: number): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Plan', exact: true });
  if (await toggle.isVisible()) await toggle.click();
  await page.locator('.ps').nth(index).click();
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

test('tableau de variations : lignes, signes et flèches', async ({ page }) => {
  await openStep(page, 2); // 1.1 Monotonie de f
  await page.keyboard.press('f');
  const tv = page.locator('.card.live .tv');
  await expect(tv).toBeVisible();
  await expect(tv.getByRole('row')).toHaveCount(3);
  await expect(tv.locator('.tva line')).not.toHaveCount(0);
  // flèches dans leur case : la flèche a une largeur et une hauteur réelles
  const box = await tv.locator('.tva svg').first().boundingBox();
  expect(box?.width).toBeGreaterThan(20);
  expect(box?.height).toBeGreaterThan(40);
});

test('courbe : le tracé s’arrête à la pause, l’escalier vient ensuite', async ({ page }) => {
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 14); // Illustration graphique
  const cv = page.locator('.card.live .cv');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  // à la pause : les courbes sont tracées, l'escalier pas encore
  await expect(cv.locator('.cv-f .draw:not(.h)')).toHaveCount(1);
  expect(await cv.locator('.cv-esc .gu.h').count()).toBeGreaterThan(0);
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(cv.locator('.cv-esc .draw')).toHaveCount(6);
  await expect(cv.locator('.h')).toHaveCount(0);
  await expect(cv.locator('.cv-l').first()).toBeVisible();
});

test('figure de géométrie : tracée dans l’ordre de la construction, s’arrête à la pause', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'figure.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Figure',
        '---',
        '::: etape 1 Triangle rectangle',
        '@figure',
        'point: A(0 ; 0)',
        'point: B(6 ; 0)',
        'point: C(0 ; 4)',
        'polygone: A B C',
        'angle: B A C | droit',
        'pause',
        'milieu: I de [BC]',
        'codage: [BI] [IC]',
        'cercle: c de centre I passant par A | \\mathcal{C}',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const fg = page.locator('.card.live .fg');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  // à la pause : le triangle et l'angle droit sont tracés, pas le cercle
  await expect(fg.locator('.fg-l:not(.h)')).toHaveCount(3);
  await expect(fg.locator('.draw:not(.h)')).toHaveCount(2);
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(fg.locator('.h')).toHaveCount(0);
  await expect(fg.locator('.fg-l')).toHaveCount(5);
  const box = await fg.boundingBox();
  expect(box?.height).toBeGreaterThan(150);
  if (process.env.SHOT) await fg.screenshot({ path: process.env.SHOT });
});

test('circuit électrique : schéma chargé à la demande, dipôles tracés un à un', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'circuit.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Circuit',
        '---',
        '::: etape 1 Charge d’un condensateur',
        '@circuit',
        'boucle: G[E | E] - K - I[i] - R[R | u_R] - (C[C | u_C] // V)',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const ck = page.locator('.card.live .ck');
  await expect(ck).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(ck.locator('.h')).toHaveCount(0);
  // E, R, C, i et les tensions E, u_R, u_C
  await expect(ck.locator('.fg-l')).toHaveCount(7);
  await expect(ck.locator('.ck-letter')).toHaveText('V');
  if (process.env.SHOT) await ck.screenshot({ path: process.env.SHOT });
});

test('schéma de mécanique : forces tracées dans l’ordre, arrêt à la pause', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'meca.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Plan incliné',
        '---',
        '::: etape 1 Bilan des forces',
        '@mecanique',
        'support: plan 30',
        'solide: S',
        'force: \\vec{P} | poids',
        'pause',
        'force: \\vec{R} | reaction',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const sc = page.locator('.card.live .meca');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  await expect(sc.locator('.sc-vec:not(.h)')).toHaveCount(1);
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(sc.locator('.h')).toHaveCount(0);
  await expect(sc.locator('.sc-vec')).toHaveCount(2);
});

test('animation pilotée : rien ne démarre seul, clavier et commandes au survol', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'anim.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      ['---', 'titre: Oscillateur', '---', '::: etape 1 Ressort', '@animation', 'modele: ressort', '@fin', ':::'].join(
        '\n'
      )
    )
  });
  await openStep(page, 0);
  await page.keyboard.press('f');
  const an = page.locator('.card.live .anim');
  await expect(an).toBeVisible();
  const t = an.locator('.anim-v').first();
  await expect(t).toHaveText('0');
  await page.waitForTimeout(400);
  await expect(t).toHaveText('0');
  await page.keyboard.press('.');
  await expect(t).not.toHaveText('0');
  await page.keyboard.press('0');
  await expect(t).toHaveText('0');
  await page.keyboard.press('j');
  await page.waitForTimeout(300);
  await page.keyboard.press('j');
  await expect(t).not.toHaveText('0');
  // survol à la souris : sans objet sur iPad (commandes au clavier ou depuis le présentateur)
  if (browserName === 'webkit') return;
  const ui = an.locator('.anim-ui');
  await expect(ui).toHaveCSS('opacity', '0');
  await an.hover();
  await expect(ui).toHaveCSS('opacity', '1');
  await expect(ui.getByRole('button', { name: 'Lecture' })).toBeVisible();
});

test('chimie : tableau d’avancement calculé, écrit ligne par ligne', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'chimie.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Dismutation',
        '---',
        '::: etape 1 Avancement',
        '@chimie',
        'avancement: 2 H2O2 -> 2 H2O + O2',
        'initial: 0.02 ; 0 ; 0',
        'pause',
        'formule: CH3-CH2-OH | éthanol',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const card = page.locator('.card.live');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  await expect(card.locator('.tav-lim')).toHaveCount(1);
  await expect(card.locator('.chm-f .fg-l:not(.h)')).toHaveCount(0);
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(card.locator('.chm-f .fg-l')).toHaveCount(4);
  await expect(card.locator('.h')).toHaveCount(0);
});

test('cinématique : sommet, déplacement sur le graphe et export des réglages', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'balle.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Balle',
        '---',
        '::: etape 1 Balle',
        '@animation',
        'modele: parabole | g=10 ; angle=30',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await openStep(page, 0);
  await page.keyboard.press('f');
  const a = page.locator('.card.live .anim');
  const plot = a.locator('.anim-curve svg');
  await plot.click();
  const values = a.locator('.anim-v');
  await expect(values.first()).toHaveText('0,45');
  if (browserName === 'webkit') return;
  await a.hover();
  await a.getByRole('button', { name: 'Sommet' }).click();
  await expect(values.nth(2)).toHaveText('0');
  await expect(values.first()).toHaveText('0,5');
  await a.locator('input').first().fill('5');
  const download = page.waitForEvent('download');
  await a.getByRole('button', { name: 'Exporter' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('parabole.simulation.json');
  const stream = await file.createReadStream();
  let json = '';
  for await (const chunk of stream) json += String(chunk);
  expect(JSON.parse(json)).toMatchObject({ version: 1, model: 'parabole', params: { h: 5, g: 10 } });
});

test('plan incliné : déplacement, forces et référence', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/plans-inclines.tableau.md');
  await openStep(page, 0);
  await page.keyboard.press('f');
  const a = page.locator('.card.live .anim');
  await expect(a.locator('.anim-v').nth(3)).toHaveText('−3,27');
  if (browserName === 'webkit') return;
  const mass = a.locator('[data-handle="s0"]');
  await mass.hover();
  const box = await mass.boundingBox();
  if (!box) throw new Error('Solide absent');
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 32, box.y + box.height / 2 - 18, { steps: 5 });
  await page.mouse.up();
  await expect(a.locator('.anim-v').nth(1)).not.toHaveText('3');
  const angle = a.locator('[data-handle="angle"]');
  await angle.hover();
  const vertex = await angle.boundingBox();
  if (!vertex) throw new Error('Sommet absent');
  await page.mouse.down();
  await page.mouse.move(vertex.x + vertex.width / 2, vertex.y + vertex.height / 2 + 35, { steps: 4 });
  await page.mouse.up();
  await expect(a.locator('input').first()).not.toHaveValue('30');
  await expect(a.locator('.anim-ui .u')).toHaveCount(0);
  await a.hover();
  await a.getByRole('button', { name: 'Conserver cet essai' }).click();
  await a.locator('input').nth(2).fill('0.6');
  await expect(a.locator('.anim-v').nth(3)).toHaveText('0');
  await expect(a.locator('.anim-reference')).toHaveCount(1);
  await expect(a.locator('.anim-comparison')).toContainText('0,2');
  await a.getByRole('button', { name: 'Masquer les forces' }).click();
  await expect(a.locator('.sc-vec')).toHaveCount(0);
  await a.getByRole('button', { name: 'Afficher les forces' }).click();
  await expect(a.locator('.sc-vec')).toHaveCount(3);
  await a.getByRole('button', { name: 'Effacer la référence' }).click();
  await expect(a.locator('.anim-reference')).toHaveCount(0);
});

test('forces, projection, pause au moment nul et courbes énergétiques', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/forces-energie.tableau.md');
  const a = page.locator('.card.live .anim');
  await openStep(page, 0);
  await page.keyboard.press('f');
  await expect(a.locator('.anim-v').last()).toHaveText('2,83');
  if (browserName === 'webkit') return;
  const tip = a.locator('[data-handle="fx"]');
  await tip.hover();
  const box = await tip.boundingBox();
  if (!box) throw new Error('Pointe absente');
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 22, box.y + box.height / 2 - 18, { steps: 3 });
  await page.mouse.up();
  await expect(a.locator('input').first()).not.toHaveValue('5');
  await expect(a.locator('input').nth(1)).not.toHaveValue('2');
  await a.hover();
  await a.getByRole('button', { name: 'Décomposer la force' }).click();
  await expect(a.locator('.sc-vec')).toHaveCount(5);
  await openStep(page, 1);
  await page.keyboard.press('f');
  await a.hover();
  await a.getByRole('button', { name: 'Pause auto au repère' }).click();
  await a.getByRole('button', { name: 'Lecture' }).click();
  await expect(a.getByRole('button', { name: 'Lecture' })).toBeVisible();
  await expect(a.locator('.anim-v').first()).toHaveText('2');
  await expect(a.locator('.anim-v').last()).toHaveText('0');
  await page.keyboard.press('j');
  await expect(a.locator('.anim-v').first()).toHaveText('4');
  await openStep(page, 3);
  await page.keyboard.press('f');
  await a.hover();
  const cycle = a.getByRole('button', { name: 'Changer de courbe' });
  for (const label of ['Énergie cinétique', 'Énergie potentielle', 'Énergie mécanique']) {
    await cycle.click();
    await expect(a.locator('.anim-read')).toContainText(label);
  }
  await expect(a.locator('.anim-read')).toContainText('20 J');
});

test('Archimède : la partie immergée est visible et la poussée atteint un plateau', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/forces-energie.tableau.md');
  await openStep(page, 2);
  await page.keyboard.press('f');
  const a = page.locator('.card.live .anim');
  const tints = a.locator('.anim-tint');
  await expect(tints).toHaveCount(2);
  await expect(tints.last()).not.toHaveCSS('fill', 'none');
  const time = a.getByRole('slider', { name: 'Temps' });
  await time.fill('2');
  await expect(a.locator('.anim-v').nth(3)).toHaveText('5');
  for (const t of ['4', '6']) {
    await time.fill(t);
    await expect(a.locator('.anim-v').nth(3)).toHaveText('10');
    await expect(a.locator('.anim-v').last()).toHaveText('−2');
  }
});

test('électricité : inversion du champ, vecteurs et fermeture des deux circuits', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/electricite.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  await openStep(page, 0);
  await page.keyboard.press('f');
  await expect(a.locator('.anim-read')).toContainText('ns');
  await expect(a.locator('.anim-curve')).toContainText('ns');
  if (browserName === 'webkit') return;
  const field = a.locator('[data-handle="E"]');
  await field.hover();
  const box = await field.boundingBox();
  if (!box) throw Error('Champ absent');
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 72, { steps: 6 });
  await page.mouse.up();
  await expect(values.nth(4)).toHaveText(/^−/);
  await a.hover();
  await a.getByRole('button', { name: 'Masquer les forces' }).click();
  await expect(a.locator('.sc-vec')).toHaveCount(13);
  await a.getByRole('button', { name: 'Afficher les forces' }).click();
  await expect(a.locator('.sc-vec')).toHaveCount(14);
  await openStep(page, 1);
  await page.keyboard.press('f');
  await a.locator('.anim-curve svg').click();
  await expect(values.nth(3)).toHaveText('2');
  await expect(a.locator('.sc-vec')).toHaveCount(2);
  for (const i of [2, 3]) {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(values.nth(1)).toHaveText('0');
    await expect(a.locator('.anim-handle')).toHaveCount(2);
    await a.hover();
    await a.getByRole('button', { name: 'Fermeture', exact: true }).click();
    await expect(values.nth(1)).toHaveText(i === 2 ? '20' : '90');
    await expect(values.last()).toHaveText('0');
    await expect(a.locator('.sc-vec')).toHaveCount(3);
  }
});

test('chimie : parcourir les cinq expériences et atteindre les repères', async ({ page, browserName }) => {
  const a = page.locator('.card.live .anim');
  await page.locator('header input[type=file]').setInputFiles('lessons/chimie.tableau.md');
  const cases = [
    ['Rayon de Bohr', 1, '32,33', 'pm'],
    ['Équilibre', 1, '74,14', 'pm'],
    ['Demi-réaction', 2, '40', 'mmol/L'],
    ['Volume doublé', 3, '25', 'mL'],
    ['Équivalence', 2, '7', 'mL']
  ] as const;
  for (const [i, [name, n, value, unit]] of cases.entries()) {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(a.locator('.anim-read')).toContainText(unit);
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (browserName === 'webkit') continue;
    await a.hover();
    await a.getByRole('button', { name, exact: true }).click();
    await expect(a.locator('.anim-v').nth(n)).toHaveText(value);
  }
  if (browserName === 'webkit') return;
  await a.locator('input').nth(2).fill('100');
  await a.getByRole('button', { name: 'Équivalence', exact: true }).click();
  await expect(a.locator('.anim-v').first()).toHaveText('10');
  await expect(a.locator('.anim-v').nth(2)).toHaveText('7');
});

test('mathématiques interactives au tableau', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/mathematiques.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  const show = async (i: number) => {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(values.first()).toBeVisible();
    await expect(a.locator('.katex-error')).toHaveCount(0);
  };
  await show(0);
  await expect(values.first()).toHaveText('−2');
  if (browserName === 'webkit') return;
  const scene = a.locator('.anim-scene svg');
  await scene.click();
  await expect(values.first()).not.toHaveText('−2');
  await page.keyboard.press('0');
  await expect(values.first()).toHaveText('−2');
  await a.locator('input').last().fill('1');
  await expect(values.nth(2)).toHaveText('2');
  await show(2);
  await page.keyboard.press('.');
  await expect(values.first()).toHaveText('1');
  await expect(a.locator('.anim-ghost')).toHaveAttribute('d', /h5/);
  for (const [i, name, result] of [
    [1, 'Borne initiale', '0'],
    [3, 'Cinq succès', '24,61'],
    [4, 'Quart de tour', '2'],
    [5, 'Symétrie centrale', '−1'],
    [6, 'Image finale', '3']
  ] as const) {
    await show(i);
    // Le retour à une étape précédente fait défiler le tableau sous la souris.
    // Le focus maintient les commandes visibles pendant ce déplacement.
    const jump = a.getByRole('button', { name, exact: true });
    await jump.focus();
    await jump.click();
    await expect(values.nth(2)).toHaveText(result);
    if (i === 3) await expect(values.nth(3)).toHaveText('62,3');
  }
});

test('SVT : suivre les divisions, révéler les génotypes et sonder les cycles', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/svt.tableau.md');
  const a = page.locator('.card.live .anim');
  for (const [i, [name, index, result]] of (
    [
      ['Métaphase', 2, '4'],
      ['Fin de méiose I', 1, '2'],
      ['Échiquier complet', 2, '50'],
      ['Pic à la sonde', 3, '30'],
      ['Fin de l’éjection', 1, '50']
    ] as const
  ).entries()) {
    await openStep(page, i);
    await page.keyboard.press('f');
    const values = a.locator('.anim-v');
    await expect(values.first()).toBeVisible();
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (browserName === 'webkit') continue;
    await a.hover();
    await a.getByRole('button', { name, exact: true }).click();
    await expect(values.nth(index)).toHaveText(result);
    if (i === 1) {
      await expect(a.locator('.anim-ghost')).toHaveAttribute('d', /H.*V.*H.*V/);
      await a.locator('input').last().fill('100');
      await expect(values.nth(1)).toHaveText('4');
    }
    if (i === 2) {
      await a.locator('input').nth(1).fill('0');
      await expect(values.last()).toHaveText('50');
    }
  }
});

test('3D : tourner et zoomer sans déplacer la mesure', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/espace.tableau.md');
  const a = page.locator('.card.live .anim');
  const scene = a.locator('.orbit');
  const slider = (id: string) => a.getByRole('slider', { name: new RegExp('Paramètre ' + id) });
  for (const [i, [name, index, result]] of (
    [
      ['Mi-hauteur', 2, '4'],
      ['Tiers de tour', 3, '109,47'],
      ['Un tour', 0, '17,86']
    ] as const
  ).entries()) {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(scene).toBeVisible();
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (browserName === 'webkit') continue;
    const jump = a.getByRole('button', { name, exact: true });
    await jump.focus();
    await jump.click();
    const values = a.locator('.anim-v');
    await expect(values.nth(index)).toHaveText(result);
    const measured = await values.allTextContents();
    const initial = await slider('azimut').inputValue();
    await scene.hover();
    const box = await scene.boundingBox();
    if (!box) throw Error('Scène absente');
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 55, box.y + box.height / 2 + 30, { steps: 5 });
    await page.mouse.up();
    await expect(slider('azimut')).not.toHaveValue(initial);
    await page.mouse.wheel(0, -100);
    await expect(slider('zoom')).toHaveValue('105');
    await a.getByRole('button', { name: 'Dessus', exact: true }).click();
    await expect(slider('elevation')).toHaveValue('90');
    await expect(values).toHaveText(measured);
    await a.getByRole('button', { name: 'Vue initiale', exact: true }).click();
    await expect(slider('azimut')).toHaveValue(initial);
    await expect(slider('zoom')).toHaveValue('100');
    await expect(values).toHaveText(measured);
  }
});

test('Géométrie 3D : comparer les positions exactes du cours', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/geometrie-3d.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  const jump = async (name: string, i: number, text: string) => {
    const btn = a.getByRole('button', { name, exact: true });
    await btn.focus();
    await btn.click();
    await expect(values.nth(i)).toHaveText(text);
  };
  for (let i = 0; i < 4; i++) {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(a.locator('.orbit')).toBeVisible();
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (browserName === 'webkit') continue;
    if (i === 0) {
      await jump('Distance minimale', 2, '0');
      await a.getByRole('slider', { name: 'Paramètre k', exact: true }).fill('0');
      await expect(values.last()).toHaveText('1');
      await a.getByRole('slider', { name: /Paramètre h/ }).fill('0');
      await expect(values.last()).toHaveText('0');
    } else if (i === 1) {
      await jump('Triangle · 1', 1, '3');
      await jump('Hexagone régulier', 1, '6');
      await jump('Triangle · 2', 1, '3');
    } else if (i === 2) {
      await jump('−60 %', 2, '4');
      await jump('Grand cercle', 2, '5');
      await jump('+60 %', 2, '4');
    } else {
      await jump('60°', 2, '6');
      await jump('Orthogonalité', 2, '0');
      await jump('120°', 2, '−6');
      await a.getByRole('slider', { name: /Paramètre inclinaison/ }).fill('90');
      await expect(values.last()).toHaveText('−6');
    }
  }
});

test('Calculs 3D : mesures et sections indépendantes de la vue', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/calculs-3d.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  for (const [i, result] of ['2,4', '90', '12,57', '5,2', '1,5'].entries()) {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(a.locator('.orbit')).toBeVisible();
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (browserName === 'webkit') continue;
    const jump = a.getByRole('button', { name: 'Repère', exact: true });
    await jump.focus();
    await jump.click();
    await expect(values.last()).toHaveText(result);
    await a.getByRole('button', { name: 'Face', exact: true }).click();
    await expect(values.last()).toHaveText(result);
    if (i === 2) {
      await a.getByRole('slider', { name: /Paramètre r/ }).fill('1');
      await expect(values.last()).toHaveText('3,14');
    }
  }
});

test('7e : déplacer le complexe et retrouver les cinq repères du cours', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/maths-7e.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  for (const [i, name, expected] of [
    [0, 'Quart de tour', '3'],
    [1, 'Distance unité', '1'],
    [2, 'Petit axe', '5'],
    [3, 'Borne à sept', '50'],
    [4, 'Cinquante essais', '58']
  ] as const) {
    await openStep(page, i);
    await page.keyboard.press('f');
    const ring = a.locator('.anim-handle');
    await expect(ring).toHaveCount(1);
    const jump = a.getByRole('button', { name, exact: true });
    await jump.focus();
    await jump.click();
    await expect(values.nth(2)).toHaveText(expected);
    await expect(a.locator('.katex-error')).toHaveCount(0);
    if (i === 4) await expect(a.locator('.anim-scene circle')).toHaveCount(101);
    if (i === 0 && browserName === 'chromium') {
      await page.keyboard.press('0');
      await expect(ring).toBeVisible();
      await ring.scrollIntoViewIfNeeded();
      const box = await ring.boundingBox();
      if (!box) throw Error('Point absent');
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 38, y + 18, { steps: 5 });
      await page.mouse.up();
      await expect(values.nth(1)).not.toHaveText('3');
      await expect(values.nth(2)).not.toHaveText('1,5');
    }
  }
});

// Le cours de physique avancée compte sept étapes : le parcourir en un seul test
// dépassait le délai de 30 s sur l’iPad émulé (WebKit). Il est vérifié en deux temps.
async function avancee(page: Page) {
  await page.locator('header input[type=file]').setInputFiles('lessons/physique-avancee.tableau.md');
  const a = page.locator('.card.live .anim');
  const values = a.locator('.anim-v');
  const click = async (name: string) => {
    const button = a.getByRole('button', { name, exact: true });
    await button.focus();
    await button.click();
  };
  const show = async (i: number, name: string) => {
    await openStep(page, i);
    await page.keyboard.press('f');
    await expect(a.locator('.anim-handle')).toHaveCount(1);
    await click(name);
    await expect(a.locator('.katex-error')).toHaveCount(0);
  };
  return { a, values, click, show };
}

test('Laplace : force et rails au tableau', async ({ page }) => {
  const { a, values, click, show } = await avancee(page);
  await show(0, 'Champ perpendiculaire');
  await expect(values.last()).toHaveText('120');
  await click('Masquer les forces');
  await expect(a.locator('.anim-curve')).toBeHidden();
  await expect(values.last()).toBeHidden();
  await click('Afficher les forces');
  await a.locator('input').first().fill('-2');
  await expect(values.last()).toHaveText('−120');
  await a.locator('input').nth(1).fill('-0.3');
  await expect(values.last()).toHaveText('120');
  await click('Demi-tour');
  await expect(values.last()).toHaveText('0');
  await show(1, 'Bout des rails');
  await expect(values.nth(1)).toHaveText('0,45');
});

test('Résonances et superposition au tableau', async ({ page }) => {
  const { a, values, show } = await avancee(page);
  await show(3, 'Une période');
  await expect(values.nth(2)).toHaveText('6,36');
  await show(4, 'Amplitude maximale');
  await expect(values.nth(1)).toHaveText('6,41');
  await show(5, 'Résonance');
  await expect(values.nth(1)).toHaveText('300');
  await a.locator('input').first().fill('40');
  await expect(values.nth(1)).toHaveText('150');
  await show(6, 'Crête à l’origine');
  await expect(values.last()).toHaveText('2');
  await a.locator('input').first().fill('180');
  await expect(values.last()).toHaveText('0');
});

test('Le repère de l’alternateur suit le réglage de fréquence', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/induction.tableau.md');
  await openStep(page, 4);
  await page.keyboard.press('f');
  const scene = page.locator('.card.live .anim');
  const jump = scene.getByRole('button', { name: 'Repère', exact: true });
  const values = scene.locator('.anim-v');
  await jump.focus();
  await jump.click();
  await expect(values.first()).toHaveText('0,5');
  await expect(values.last()).toHaveText('0,63');
  await scene.getByRole('slider', { name: 'Paramètre f Hz' }).fill('1');
  await jump.click();
  await expect(values.first()).toHaveText('0,25');
  await expect(values.last()).toHaveText('1,26');
});

test('les commandes restent dans leur étape et accessibles après la suivante', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 810 });
  await page.locator('header input[type=file]').setInputFiles('lessons/essai-studio.tableau.md');
  for (const index of [0, 1]) {
    await openStep(page, index);
    await page.keyboard.press('f');
    await expect(page.locator('.card.live .anim')).toBeVisible();
  }
  const first = page.locator('.card .anim').first();
  await first.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await first.hover();
  const panel = first.locator('.anim-ui');
  await expect(panel).toHaveCSS('opacity', '1');
  expect(
    await panel.evaluate(
      (el) => el.getBoundingClientRect().bottom <= (el.closest('.card')?.getBoundingClientRect().bottom ?? 0)
    )
  ).toBe(true);
  await panel.getByRole('button', { name: 'Champ perpendiculaire' }).click();
  await expect(first.locator('.anim-v').last()).toHaveText('120');
  await expect(page.locator('.card.live .anim')).toHaveAttribute('aria-label', /Tension induite/);
});

test('le geste sur le cercle de Laplace oriente directement le champ', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles('lessons/essai-studio.tableau.md');
  await openStep(page, 0);
  await page.keyboard.press('f');
  const scene = page.locator('.card.live .anim');
  const circle = scene.locator('.anim-scene circle.anim-dash');
  await circle.scrollIntoViewIfNeeded();
  const box = await circle.boundingBox();
  if (!box) throw Error('Cercle manquant');
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 4);
  await page.mouse.down();
  await expect(scene.locator('.anim-v').last()).toHaveText('120');
  await page.mouse.move(x, box.y + box.height - 4, { steps: 4 });
  await page.mouse.up();
  await expect(scene.locator('.anim-v').last()).toHaveText('−120');
});

test('génétique : échiquier calculé et arbre généalogique', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'genetique.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Dihybridisme',
        '---',
        '::: etape 1 Croisement test',
        '@genetique',
        'croisement: AaBb x aabb',
        'pause',
        'I-1: homme atteint',
        'I-2: femme saine',
        'II-1: fille porteuse | parents: I-1 I-2',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const card = page.locator('.card.live');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  await expect(card.getByRole('table', { name: 'Échiquier de croisement' }).getByRole('row')).toHaveCount(5);
  await expect(card.locator('.gen-p')).toContainText('Phénotypes');
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(card.getByRole('img', { name: 'Arbre généalogique' }).locator('.gen-sym')).toHaveCount(3);
  await expect(card.locator('.h')).toHaveCount(0);
});

test('optique : image par une lentille calculée et tracée', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'optique.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Lentille convergente',
        '---',
        '::: etape 1 Construction',
        '@onde',
        'lentille: f=10 cm ; objet=-30 cm ; h=2 cm',
        'pause',
        'prisme: A=60 ; i=50',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const card = page.locator('.card.live');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  await expect(card.getByRole('img', { name: 'Construction de l’image par une lentille mince' })).toBeVisible();
  await expect(card.locator('.ond-n').first()).toContainText('15');
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(card.getByRole('img', { name: /Dispersion/ })).toBeVisible();
  await expect(card.locator('.h')).toHaveCount(0);
});

test('schéma de SVT : dessin puis légendes une à une', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'svt.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Contraction musculaire',
        '---',
        '::: etape 1 Sarcomère',
        '@schema',
        'schema: sarcomère | relâché',
        'legende: strie Z',
        'pause',
        'legende: bande A',
        'legende: zone H',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await page.keyboard.press('k');
  const dialog = page.getByRole('dialog', { name: 'Rythme d’écriture et pauses' });
  await dialog.getByRole('button', { name: 'Sans pause' }).click();
  await dialog.getByRole('button', { name: 'Très rapide' }).click();
  await page.keyboard.press('Escape');
  await openStep(page, 0);
  const card = page.locator('.card.live');
  await expect(page.locator('.stat')).toContainText('arrêt marqué', { timeout: 20_000 });
  const img = card.getByRole('img', { name: 'Schéma : Sarcomère relâché' });
  await expect(img).toBeVisible();
  await expect(img.locator('.sch-l')).toHaveCount(3);
  await page.keyboard.press('f');
  await expect(page.locator('.stat')).toContainText('terminée');
  await expect(img.locator('.sch-l').nth(2)).toHaveText('zone H');
  await expect(card.locator('.h')).toHaveCount(0);
});

test('scène 3D : molécule tournée à la main et vues préréglées', async ({ page, browserName }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: '3d.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      ['---', 'titre: VSEPR', '---', '::: etape 1 Méthane', '@3d', 'molecule: CH4', '@fin', ':::'].join('\n')
    )
  });
  await openStep(page, 0);
  await page.keyboard.press('f');
  const card = page.locator('.card.live');
  const scene = card.getByRole('img', { name: 'Scène 3D : Molécule méthane' });
  await expect(scene).toBeVisible();
  await expect(card.locator('.s3-n')).toContainText('tétraédrique');
  const canvas = scene.locator('canvas');
  // les étiquettes suivent la rotation : glisser fait bouger l'étiquette du premier hydrogène
  const label = scene.locator('.s3-t').nth(1);
  await expect(label).toBeVisible();
  const before = await label.evaluate((e) => (e as HTMLElement).style.left);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canevas invisible');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => label.evaluate((e) => (e as HTMLElement).style.left)).not.toBe(before);
  // barre au survol : pas de survol sur la tablette tactile émulée
  if (browserName === 'webkit') return;
  await scene.hover();
  await expect(scene.locator('.anim-ui')).toHaveCSS('opacity', '1');
  // vue de dessus : l'étiquette change encore de place ; la rotation lente reste arrêtée
  const turned = await label.evaluate((e) => (e as HTMLElement).style.top);
  await scene.getByRole('button', { name: 'Dessus' }).dispatchEvent('click');
  await expect.poll(() => label.evaluate((e) => (e as HTMLElement).style.top)).not.toBe(turned);
  await expect(scene.getByRole('button', { name: 'Rotation' })).toHaveAttribute('aria-pressed', 'false');
});

test('prépa : diagramme de Bode et carte de champ dessinés étape par étape', async ({ page }) => {
  await page.locator('header input[type=file]').setInputFiles({
    name: 'prepa.tableau.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      [
        '---',
        'titre: Prépa',
        '---',
        '::: etape 1 Filtre',
        '@diagramme',
        'bode: passe-bas2 | Q=3',
        '@fin',
        '@champ',
        'charge: q=1 ; x=-1',
        'charge: q=-1 ; x=1',
        'équipotentielles',
        '@fin',
        ':::'
      ].join('\n')
    )
  });
  await openStep(page, 0);
  await page.keyboard.press('f');
  const card = page.locator('.card.live');
  const gain = card.getByRole('img', { name: 'Gain du filtre passe-bas du second ordre' });
  await expect(gain).toBeVisible();
  await expect(gain.locator('.dg-tx')).toHaveCount(5);
  await expect(card.locator('.dg-n').nth(1)).toContainText('Résonance');
  const champ = card.getByRole('img', { name: 'Champ électrique de charges ponctuelles' });
  await expect(champ).toBeVisible();
  // courbes dessinées dans le cadre : chaque calque a la taille de la figure
  const box = await champ.boundingBox();
  const layer = await champ.locator('svg.fg-c').first().boundingBox();
  expect(Math.round(layer?.width ?? 0)).toBe(Math.round(box?.width ?? 1));
  await expect(champ.locator('.dg-arrow').first()).toBeVisible();
});
