import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/**
 * Politique de sécurité du contenu (CSP) appliquée au build de production.
 * - aucun script en ligne ni distant ; aucun eval ;
 * - styles : fichiers de l'application ; attributs style autorisés (positions calculées, rendu KaTeX) ;
 * - aucune connexion externe : l'application fonctionne entièrement en local.
 * Pas de « upgrade-insecure-requests » : inutile (tout est servi par l'application, HSTS impose HTTPS)
 * et WebKit l'applique aussi à http://localhost, ce qui casse le développement et les tests.
 * Les mêmes règles sont envoyées en en-têtes HTTP par public/_headers.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-src 'none'"
].join('; ');

function cspMeta(): Plugin {
  return {
    name: 'studio-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }
      ]
    }
  };
}

export default defineConfig({
  plugins: [svelte(), cspMeta()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    reportCompressedSize: false
  },
  server: { strictPort: true, port: 5173 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 }
    }
  }
});
