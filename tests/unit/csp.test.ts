import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CSP } from '../../vite.config';

const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
const served = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1]?.trim();

describe('politique de sécurité du contenu', () => {
  it('est identique au build et dans les en-têtes HTTP (frame-ancestors en plus, interdit en balise meta)', () => {
    expect(served).toBe(`${CSP}; frame-ancestors 'none'`);
  });
  it('interdit les scripts en ligne, distants et eval', () => {
    const script = CSP.split('; ').find((d) => d.startsWith('script-src '));
    expect(script).toBe("script-src 'self'");
    expect(CSP).not.toMatch(/unsafe-eval|https?:|\*/);
    expect(CSP).toContain("object-src 'none'");
    expect(CSP).toContain("base-uri 'none'");
  });
  it('n’utilise pas upgrade-insecure-requests (WebKit l’applique à localhost)', () => {
    expect(`${CSP} ${served}`).not.toContain('upgrade-insecure-requests');
  });
});

/** Blocs de public/_headers : chemin → en-têtes. */
function readHeaders(text: string): { path: string; h: { key: string; value: string }[] }[] {
  const blocks: { path: string; h: { key: string; value: string }[] }[] = [];
  for (const l of text.split('\n')) {
    if (!l.trim() || l.startsWith('#')) continue;
    if (!/^\s/.test(l)) blocks.push({ path: l.trim(), h: [] });
    else {
      const i = l.indexOf(':');
      blocks.at(-1)?.h.push({ key: l.slice(0, i).trim(), value: l.slice(i + 1).trim() });
    }
  }
  return blocks;
}

describe('en-têtes Vercel', () => {
  it('vercel.json reprend exactement public/_headers', () => {
    const vercel = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    const source = (p: string): string => (p === '/*' ? '/(.*)' : p.replace(/\*$/, '(.*)'));
    expect(vercel.headers).toEqual(readHeaders(headers).map((b) => ({ source: source(b.path), headers: b.h })));
  });
});
