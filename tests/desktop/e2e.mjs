// Tests de bout en bout de l'application de bureau (Linux, WebKitGTK), par WebDriver.
//
// Prérequis : `npx tauri build --debug --no-bundle`, tauri-driver et WebKitWebDriver installés,
// un serveur X (xvfb-run en CI). Aucune dépendance : le protocole WebDriver est appelé avec fetch.
//
//   xvfb-run node tests/desktop/e2e.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const APP = resolve(process.env.STUDIO_APP ?? 'src-tauri/target/debug/studio-tableau');
const DRIVER = 'http://127.0.0.1:4444';

const driver = spawn('tauri-driver', [], { stdio: ['ignore', 'inherit', 'inherit'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wd(method, path, body) {
  const res = await fetch(DRIVER + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${method} ${path} : ${JSON.stringify(json.value)}`);
  return json.value;
}

async function ready() {
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(DRIVER + '/status');
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error('tauri-driver ne répond pas');
}

/** Lance l'application (avec des arguments éventuels) et rend une petite API de test. */
async function launch(args = []) {
  const { sessionId } = await wd('POST', '/session', {
    capabilities: { alwaysMatch: { 'tauri:options': { application: APP, args } } }
  });
  const s = `/session/${sessionId}`;
  const run = (script, a = []) => wd('POST', `${s}/execute/sync`, { script, args: a });
  const runAsync = (script, a = []) => wd('POST', `${s}/execute/async`, { script, args: a });
  async function waitFor(fn, what, ms = 15000) {
    const end = Date.now() + ms;
    let last;
    while (Date.now() < end) {
      last = await run(fn);
      if (last) return last;
      await sleep(150);
    }
    throw new Error(`délai dépassé : ${what} (dernière valeur : ${JSON.stringify(last)})`);
  }
  const windows = () => wd('GET', `${s}/window/handles`);
  const window = (handle) => wd('POST', `${s}/window`, { handle });
  return { run, runAsync, waitFor, windows, window, quit: () => wd('DELETE', s) };
}

const results = [];
async function test(name, fn) {
  const t = Date.now();
  try {
    await fn();
    results.push(`✓ ${name} (${Date.now() - t} ms)`);
  } catch (e) {
    results.push(`✗ ${name}\n    ${e.message}`);
    process.exitCode = 1;
  }
}

try {
  await ready();

  await test('démarre, affiche le cours d’exemple et parle au processus Rust', async () => {
    const app = await launch();
    try {
      await app.waitFor("return document.querySelector('.enonce') !== null", 'énoncé affiché');
      assert.equal(await app.run('return document.title'), 'Studio Tableau');
      // version bureau : pas de service worker, CSP envoyée par Tauri
      assert.equal(await app.run('return navigator.serviceWorker?.controller ?? null'), null);
      const pending = await app.runAsync(
        "const done = arguments[arguments.length - 1]; window.__TAURI_INTERNALS__.invoke('take_opened_files').then(done, (e) => done('erreur : ' + e));"
      );
      assert.deepEqual(pending, []);
      // l'écriture fonctionne : Espace puis F termine la première étape
      await app.run("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));");
      await sleep(300);
      await app.run("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }));");
      await app
        .waitFor("return document.querySelector('.stat')?.textContent.includes('terminée')", 'étape terminée')
        .catch(async (e) => {
          const why = await app.run(
            "return document.querySelector('.stat')?.textContent + ' | ' + document.activeElement?.tagName + ' | ' + !!document.querySelector('dialog[open]')"
          );
          throw new Error(e.message + ' / ' + why);
        });
    } finally {
      await app.quit();
    }
  });

  await test('écrit une vidéo dans Vidéos/Studio Tableau et la montre dans « Mes vidéos »', async () => {
    const app = await launch();
    const call = (cmd, args, opts) =>
      app.runAsync(
        `const done = arguments[arguments.length - 1];
         const [cmd, args, opts] = arguments;
         const body = args && args.bytes ? new Uint8Array(args.bytes) : args;
         window.__TAURI_INTERNALS__.invoke(cmd, body, opts).then((v) => done({ ok: v instanceof ArrayBuffer ? [...new Uint8Array(v)] : (v ?? null) }), (e) => done({ err: String(e) }));`,
        [cmd, args, opts]
      );
    const name = `essai-bureau-${process.pid}.mp4`;
    try {
      await app.waitFor("return document.querySelector('.enonce') !== null", 'interface prête');
      // un nom de fichier qui sort du dossier est refusé par Rust
      assert.match((await call('video_open', { name: '../evasion.mp4' })).err ?? '', /refusé/);
      const { ok: id } = await call('video_open', { name });
      assert.equal(typeof id, 'number');
      const head = { 'x-id': String(id) };
      assert.deepEqual(
        await call('video_write', { bytes: [0, 0, 0, 0, 5, 6, 7, 8] }, { headers: { ...head, 'x-position': '0' } }),
        { ok: 8 }
      );
      // retour au début pour l'en-tête, comme Mediabunny à la fin d'un MP4
      assert.deepEqual(
        await call('video_write', { bytes: [1, 2, 3, 4] }, { headers: { ...head, 'x-position': '0' } }),
        { ok: 8 }
      );
      assert.deepEqual(await call('video_close', { id, keep: true }), { ok: null });
      // relecture binaire (couper, refaire une étape), toujours limitée au dossier
      assert.deepEqual(await call('video_read', { name }), { ok: [1, 2, 3, 4, 5, 6, 7, 8] });
      assert.match((await call('video_read', { name: '../evasion.mp4' })).err ?? '', /refusé/);
      assert.deepEqual(await call('video_chapters', { name, text: '00:00 Introduction' }), { ok: null });
      const list = (await call('video_list')).ok;
      const v = list.find((x) => x.name === name);
      assert.equal(v?.size, 8);
      assert.equal(v?.chapters, '00:00 Introduction');
      // l'interface liste la vidéo, avec le bouton du dossier à la place du téléchargement
      await app.run('document.querySelector(\'[aria-label="Mes vidéos"], button[title*="vidéos"]\')?.click();');
      await app.waitFor(
        `return [...document.querySelectorAll('dialog[open] .list b')].some((b) => b.textContent === ${JSON.stringify(name)})`,
        'vidéo listée dans « Mes vidéos »'
      );
      assert.match(
        await app.run("return document.querySelector('dialog[open] .where').textContent"),
        /Vidéos › Studio Tableau/
      );
      assert.match(
        await app.run("return document.querySelector('dialog[open] .acts .main').textContent"),
        /Afficher dans le dossier/
      );
    } finally {
      await call('video_remove', { name }).catch(() => undefined);
      await app.quit();
    }
  });

  await test('ouvre la fenêtre présentateur, qui n’a accès à aucune commande de l’app', async () => {
    const app = await launch();
    try {
      await app.waitFor("return document.querySelector('.enonce') !== null", 'interface prête');
      const main = (await app.windows())[0];
      await app.run('document.querySelector(\'button[aria-label="Présentateur"]\').click();');
      let other;
      for (let i = 0; i < 50 && !other; i++) {
        other = (await app.windows()).find((h) => h !== main);
        if (!other) await sleep(200);
      }
      assert.ok(other, 'fenêtre présentateur ouverte');
      await app.window(other);
      await app.waitFor(
        "return location.search.includes('presentateur') && document.body.textContent.length > 0",
        'présentateur chargé'
      );
      // l'état du tableau arrive de la fenêtre principale (BroadcastChannel, comme dans le navigateur)
      await app.waitFor(
        "return document.body.innerText.includes('Espace pour commencer')",
        'présentateur relié au tableau'
      );
      const denied = await app.runAsync(
        "const done = arguments[arguments.length - 1]; window.__TAURI_INTERNALS__.invoke('video_list').then(() => done('permis'), (e) => done(String(e)));"
      );
      assert.notEqual(denied, 'permis');
      assert.match(denied, /not allowed|denied|permission/i);
      await app.window(main);
    } finally {
      await app.quit();
    }
  });

  await test('ouvre un cours passé en argument (double-clic sur un .tableau.md)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'studio-tableau-'));
    const file = join(dir, 'Cours de test.tableau.md');
    writeFileSync(
      file,
      '---\nid: test-bureau\ntitre: Cours ouvert depuis le bureau\nchapitre: Tests\n---\n\n::: etape 1 Première étape\nBonjour.\n:::\n'
    );
    const app = await launch([file]);
    try {
      await app.waitFor(
        "return document.querySelector('.crumb')?.textContent.includes('Cours ouvert depuis le bureau')",
        'cours du fichier ouvert'
      );
    } finally {
      await app.quit();
    }
  });
} finally {
  driver.kill();
  console.log(results.join('\n'));
}
