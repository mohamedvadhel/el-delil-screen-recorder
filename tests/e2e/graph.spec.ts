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
