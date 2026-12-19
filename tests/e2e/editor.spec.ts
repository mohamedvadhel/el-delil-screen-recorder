import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  // « ResizeObserver loop » : avertissement bénin de WebKit quand l'éditeur change de taille
  const benign = (t: string): boolean => /ResizeObserver loop/.test(t);
  page.on('pageerror', (e) => {
    if (!benign(e.message)) problems.push(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !benign(m.text())) problems.push(m.text());
  });
  (page as Page & { problems: string[] }).problems = problems;
  await page.goto('/');
  await page.getByRole('button', { name: /Éditer/ }).click();
  await expect(page.getByRole('textbox', { name: 'Texte du cours' })).toBeVisible();
});

test.afterEach(async ({ page }) => {
  // aucune erreur, y compris de la politique de sécurité (styles de CodeMirror, worker)
  expect((page as Page & { problems: string[] }).problems).toEqual([]);
});

/**
 * Tape du texte ligne par ligne. Sur iPad, CodeMirror diffère la touche Entrée d'environ 50 ms
 * (clavier virtuel d'iOS) : on attend entre les lignes, et Échap ferme d'abord une suggestion
 * qui, sinon, serait acceptée par Entrée.
 */
async function write(page: Page, text: string): Promise<void> {
  const lines = text.split('\n');
  for (const [k, l] of lines.entries()) {
    if (l) await page.keyboard.type(l);
    if (k === lines.length - 1) break;
    await page.keyboard.press('Escape');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
}

const editor = (page: Page) => page.getByRole('textbox', { name: 'Texte du cours' });
const status = (page: Page) => page.getByRole('region', { name: 'Éditeur du cours' }).getByRole('status');

test('modifie le cours : le tableau et la bibliothèque suivent', async ({ page }) => {
  await expect(status(page)).toHaveText('Aucune erreur');
  // curseur posé au clic sur la ligne « titre: … » (fiable aussi avec le clavier de l'iPad)
  await page.locator('.cm-line', { hasText: /^titre:/ }).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' (corrigé)');
  await expect(page.locator('.crumb')).toContainText('Rattrapage 2026 — Exercice 1 (corrigé)');
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator('.crumb')).toContainText('(corrigé)');
});

/**
 * Saisie de plusieurs lignes : testée sous Chromium seulement. Sous WebKit avec l'agent iPad,
 * CodeMirror suit le chemin de saisie d'iOS (touche Entrée différée, lecture du DOM) que Playwright
 * n'émule pas fidèlement ; ces cas se vérifient sur un vrai iPad (voir docs/PLAN.md, étape 9).
 */
const ONLY_CHROMIUM = 'saisie multiligne iOS non émulée par Playwright WebKit';

test('souligne une erreur à la bonne ligne', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: etape 9 Essai\n$$ a = b\n:::\n');
  await expect(status(page)).toHaveText('1 erreur');
  await expect(page.locator('.cm-lintRange-error')).toHaveCount(1);
  await expect(page.locator('.cm-lint-marker-error')).toHaveCount(1);
});

test('signale une erreur de circuit (analyse chargée à la demande)', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: etape 9 Essai\n@circuit\nboucle: G - Q\n@fin\n:::\n');
  await expect(status(page)).toHaveText('1 erreur');
  await expect(page.locator('.cm-lintRange-error')).toHaveCount(1);
});

test('suggère les types de blocs et crée un cours depuis un modèle', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', ONLY_CHROMIUM);
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await write(page, '\n::: eta');
  await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('etape');
  await page.keyboard.press('Escape');

  await page.getByLabel('Nouveau cours').selectOption('correction');
  await expect(page.locator('.crumb')).toContainText('Exercice 1');
  await expect(page.locator('header select[aria-label="Cours"] option')).toHaveCount(41); // 2 exemples + 38 cours de 7e D + le nouveau
  await expect(editor(page)).toContainText('Recopie ici l');
});

test('aperçu : le curseur dans une étape l’affiche au tableau', async ({ page }) => {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await expect(page.locator('.stat')).toContainText('correction terminée');
});

test('bibliothèque de simulations, réglages, insertion et annulation', async ({ page, browserName }) => {
  await page
    .locator('.cm-line', { hasText: /^::: enonce/ })
    .first()
    .click();
  const open = page.getByRole('button', { name: 'Simulations', exact: true });
  await open.click();
  const d = page.getByRole('dialog', { name: 'Simulations' });
  await d.getByRole('button', { name: 'Chimie', exact: true }).click();
  const q = d.getByRole('searchbox');
  await q.fill('pendule');
  await expect(d.getByText('Aucune simulation trouvée.', { exact: false })).toBeVisible();
  await d.getByRole('button', { name: 'Physique', exact: true }).click();
  await d.getByRole('button', { name: /Pendule simple/ }).click();
  const a = d.locator('.anim');
  await expect(a).toHaveAttribute('aria-label', /Pendule simple/);
  await a.locator('input').first().fill('1.5');
  await d.getByRole('button', { name: 'Insérer une étape' }).click();
  await expect(d).toBeHidden();
  await expect(editor(page)).toContainText('modele: pendule | L=1.5');
  await expect(page.locator('.ps').first()).toContainText('Pendule simple');
  await expect(status(page)).toHaveText('Aucune erreur');
  if (browserName === 'chromium') {
    await page.keyboard.press('Control+z');
    await expect(page.locator('.ps').first()).not.toContainText('Pendule simple');
  }
});
test('réimporte les réglages JSON et refuse un modèle inconnu', async ({ page }) => {
  await page.getByRole('button', { name: 'Simulations', exact: true }).click();
  const d = page.getByRole('dialog', { name: 'Simulations' });
  const load = (model: string) =>
    d.locator('input[type=file]').setInputFiles({
      name: 'essai.simulation.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({ format: 'el-delil.simulation', version: 1, model, params: { p: 0.35 }, courbe: false })
      )
    });
  await load('inconnu');
  await expect(d.getByRole('alert')).toBeVisible();
  await load('binomiale');
  await expect(d.getByText('Réglages importés')).toBeVisible();
  await expect(d.locator('.anim input').first()).toHaveValue('0.35');
  await expect(d.locator('.anim-curve')).toHaveCount(0);
  await d.getByRole('button', { name: 'Insérer une étape' }).click();
  await expect(editor(page)).toContainText('modele: binomiale | p=0.35');
  await expect(editor(page)).toContainText('courbe: non');
  await expect(page.locator('.ps').last()).toContainText('Loi binomiale');
});

test('simulation libre : corriger, manipuler, exporter et insérer', async ({ page, browserName }) => {
  await page.getByRole('button', { name: 'Simulations', exact: true }).click();
  const d = page.getByRole('dialog', { name: 'Simulations' });
  await d.getByRole('button', { name: 'Créer par formules' }).click();
  const field = d.getByLabel('Description du modèle');
  const refresh = d.getByRole('button', { name: 'Actualiser l’aperçu' });
  const insert = d.getByRole('button', { name: 'Insérer une étape' });
  await expect(d.getByRole('heading', { name: 'Roue et projection' })).toBeVisible();
  const text = `@animation
modele: libre
titre: Essai du mobile
duree: 5
param: a ; 1 ; 5 ; 1 ; 2 ; m
point: P ; a ; 1
point: M ; t ; 0
segment: M ; P
mesure: d ; sqrt((xm-xp)^2+1) ; m
repere: 4
@fin`;
  await field.fill(text.replace('xm-xp', 'xm-z'));
  await refresh.click();
  await expect(d.getByRole('alert')).toContainText('Ligne 9');
  await expect(insert).toHaveCount(0);
  await field.fill(text);
  await refresh.click();
  const scene = d.locator('.anim');
  await expect(scene.locator('.anim-handle')).toHaveCount(1);
  await scene.getByRole('slider', { name: /Paramètre a/ }).fill('4');
  await scene.getByRole('button', { name: 'Repère', exact: true }).click();
  await expect(scene.locator('.anim-v').last()).toHaveText('1');
  if (browserName === 'chromium') {
    const download = page.waitForEvent('download');
    await scene.getByRole('button', { name: 'Exporter' }).click();
    const stream = await (await download).createReadStream();
    let json = '';
    for await (const chunk of stream) json += String(chunk);
    expect(JSON.parse(json)).toMatchObject({ version: 2, model: 'libre' });
    await field.fill('');
    await d
      .locator('input[type=file]')
      .setInputFiles({ name: 'libre.simulation.json', mimeType: 'application/json', buffer: Buffer.from(json) });
    await expect(scene.getByRole('slider', { name: /Paramètre a/ })).toHaveValue('4');
  }
  await insert.click();
  await expect(page.locator('.ps').last()).toContainText('Essai du mobile');
  await expect(editor(page)).toContainText('param: a ; 1 ; 5 ; 1 ; 4 ;');
  await expect(status(page)).toHaveText('Aucune erreur');
});

test('construction libre 3D : conserver volume, caméra et brouillons', async ({ page, browserName }) => {
  await page.getByRole('button', { name: 'Simulations', exact: true }).click();
  const d = page.getByRole('dialog', { name: 'Simulations' });
  await d.getByRole('button', { name: 'Créer par formules' }).click();
  const field = d.getByLabel('Description du modèle');
  const source = await field.inputValue();
  await d.getByRole('button', { name: 'Brouillon 3D' }).click();
  const a = d.locator('.anim');
  await expect(a.locator('.orbit')).toBeVisible();
  const text = await field.inputValue();
  await field.fill(text.replace('tetraedre: A ; B ; C ; D', 'tetraedre: A ; B ; C ; A'));
  await d.getByRole('button', { name: 'Actualiser l’aperçu' }).click();
  await expect(d.getByRole('alert')).toContainText('dégénérée');
  await field.fill(text);
  await d.getByRole('button', { name: 'Brouillon 2D' }).click();
  await expect(field).toHaveValue(source);
  await d.getByRole('button', { name: 'Brouillon 3D' }).click();
  await a.getByRole('button', { name: 'Repère', exact: true }).click();
  await expect(a.locator('.anim-v').last()).toHaveText('6');
  await a.getByRole('slider', { name: /Paramètre v / }).fill('0.5');
  await a.getByRole('button', { name: 'Dessus', exact: true }).click();
  await a.getByRole('slider', { name: /Paramètre zoom/ }).fill('120');
  await expect(a.locator('.anim-v').last()).toHaveText('4');
  if (browserName === 'chromium') {
    const download = page.waitForEvent('download');
    await a.getByRole('button', { name: 'Exporter' }).click();
    let json = '';
    for await (const chunk of await (await download).createReadStream()) json += String(chunk);
    await field.fill('');
    await d
      .locator('input[type=file]')
      .setInputFiles({ name: 'tetra.simulation.json', mimeType: 'application/json', buffer: Buffer.from(json) });
    await expect(a.getByRole('slider', { name: /Paramètre zoom/ })).toHaveValue('120');
    await expect(a.getByRole('slider', { name: /Paramètre elevation/ })).toHaveValue('90');
  }
  await d.getByRole('button', { name: 'Insérer une étape' }).click();
  await expect(editor(page)).toContainText('espace: 4.5 ; 0 ; 90 ; 120');
  await expect(status(page)).toHaveText('Aucune erreur');
});
