import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Tous les fichiers sous `dir`, chemins relatifs. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('noms de fichiers', () => {
  // macOS et Windows ignorent la casse : « ./library.svelte » y désignait Library.svelte au lieu
  // de library.svelte.ts, et le build des installateurs échouait (Linux, sensible à la casse, passait).
  it('aucun import sans extension ne peut désigner deux fichiers sur un disque insensible à la casse', () => {
    const seen = new Map<string, string>();
    for (const f of files('src')) {
      const key = f.replace(/\.(ts|js)$/, '').toLowerCase();
      expect(seen.get(key), `${f} et ${seen.get(key)} se confondent sur macOS et Windows`).toBeUndefined();
      seen.set(key, f);
    }
  });
});
