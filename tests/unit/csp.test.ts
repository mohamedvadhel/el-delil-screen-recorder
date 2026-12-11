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
