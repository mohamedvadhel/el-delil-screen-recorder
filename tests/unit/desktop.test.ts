import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CSP } from '../../vite.config';
import { MENU_COMMANDS, isMenuCommand } from '../../src/platform/menu';

const read = (p: string): string => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const conf = JSON.parse(read('src-tauri/tauri.conf.json')) as {
  version: string;
  identifier: string;
  app: { withGlobalTauri: boolean; security: { csp: string; freezePrototype: boolean } };
  build: { frontendDist: string };
};

describe('application de bureau (Tauri)', () => {
  it('reprend la CSP de la version web, plus l’IPC et la liaison locale du Compagnon', () => {
    expect(conf.app.security.csp).toBe(
      CSP.replace("connect-src 'self'", "connect-src 'self' ipc: http://ipc.localhost ws://127.0.0.1:4174/compagnon")
    );
    expect(conf.app.security.freezePrototype).toBe(true);
    expect(conf.app.withGlobalTauri).toBe(false);
  });

  it('a la même version que package.json et Cargo.toml', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    expect(conf.version).toBe('../package.json');
    expect(/^version = "(.+)"$/m.exec(read('src-tauri/Cargo.toml'))?.[1]).toBe(pkg.version);
  });

  it('le menu natif n’envoie que des commandes connues de l’interface', () => {
    const rust = read('src-tauri/src/menu.rs');
    const ids = [...rust.matchAll(/\(\s*"([a-z-]+)",\s*"/g)].map((m) => m[1]);
    expect(ids).toEqual([...MENU_COMMANDS]);
    expect(isMenuCommand('open')).toBe(true);
    expect(isMenuCommand('fullscreen')).toBe(false);
    expect(isMenuCommand(42)).toBe(false);
  });

  it('limite les droits : fichiers choisis par l’utilisateur, vidéos par les seules commandes de l’app', () => {
    const cap = JSON.parse(read('src-tauri/capabilities/default.json')) as { permissions: unknown[] };
    // que des droits nommés, sans portée élargie (pas de chemins autorisés en bloc)
    expect(cap.permissions.every((p) => typeof p === 'string')).toBe(true);
    const perms = cap.permissions as string[];
    for (const bad of ['shell:', 'opener:', 'fs:default', 'fs:scope', 'read-dir', 'fs:allow-remove', 'fs:allow-open'])
      expect(perms.some((p) => p.includes(bad))).toBe(false);
    // chaque commande Rust est déclarée (build.rs), enregistrée (lib.rs) et permise à la seule fenêtre principale
    const declared = [...read('src-tauri/build.rs').matchAll(/^\s+"([a-z_]+)",$/gm)].map((m) => m[1] ?? '');
    const lib = read('src-tauri/src/lib.rs');
    expect(declared.length).toBeGreaterThan(0);
    for (const c of declared) {
      expect(lib).toMatch(new RegExp(`(videos::)?${c},?\\s`));
      expect(perms).toContain(`allow-${c.replaceAll('_', '-')}`);
    }
    const pres = JSON.parse(read('src-tauri/capabilities/presenter.json')) as { permissions: string[] };
    expect(pres.permissions).toEqual(['core:default']);
  });
});
