import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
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

/**
 * Ne garde que les polices woff2 de KaTeX (lues par tous les navigateurs visés) :
 * 296 Ko servis au lieu de 1,2 Mo, et un cache hors ligne plus léger.
 */
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('katex') || !id.split('?')[0]?.endsWith('.css')) return null;
      return code.replace(
        /,url\(fonts\/[\w-]+\.woff\) format\("woff"\),url\(fonts\/[\w-]+\.ttf\) format\("truetype"\)/g,
        ''
      );
    }
  };
}

/** Fichiers de public/ (icônes, manifeste…), sauf ceux propres à l'hébergeur. */
function publicFiles(dir = 'public'): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...publicFiles(p));
    else if (f !== '_headers') out.push('/' + relative('public', p).split('\\').join('/'));
  }
  return out;
}

/**
 * Service worker sans dépendance : src/pwa/sw.js complété avec la liste des fichiers du build
 * et une version (empreinte de cette liste : les noms des fichiers contiennent leur empreinte).
 */
function serviceWorker(): Plugin {
  return {
    name: 'studio-sw',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = ['/index.html', ...Object.keys(bundle).map((f) => '/' + f), ...publicFiles()]
        .filter((f) => f !== '/sw.js')
        .sort();
      const unique = [...new Set(files)];
      const version = createHash('sha256').update(unique.join('\n')).digest('hex').slice(0, 12);
      const source = readFileSync('src/pwa/sw.js', 'utf8')
        .replace("'__VERSION__'", JSON.stringify(version))
        .replace('const FILES = __FILES__', `const FILES = ${JSON.stringify(unique)}`);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    }
  };
}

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

export default defineConfig(({ mode }) => ({
  // application de bureau (Tauri) : la CSP est envoyée par Tauri (src-tauri/tauri.conf.json),
  // et les fichiers sont déjà sur le disque, sans service worker
  plugins: mode === 'desktop' ? [katexWoff2Only(), svelte()] : [katexWoff2Only(), svelte(), cspMeta(), serviceWorker()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    reportCompressedSize: false,
    rolldownOptions: {
      // KaTeX dans un fichier à part : budget séparé (scripts/check-size.mjs) et mis en cache indépendamment de l'app
      output: { codeSplitting: { groups: [{ name: 'katex', test: /node_modules[\\/]katex[\\/]/ }] } }
    }
  },
  server: { strictPort: true, port: 5173 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: [
        'src/core/**',
        'src/engine/pauses.ts',
        'src/engine/timeline.ts',
        'src/engine/units.ts',
        'src/render/**',
        'src/ink/model.ts',
        'src/ink/geometry.ts',
        'src/ink/instruments.ts',
        'src/ink/outline.ts',
        'src/ink/store.ts',
        'src/storage/backup.ts',
        'src/storage/bundle.ts',
        'src/storage/zip.ts',
        'src/editor/**',
        'src/record/chapters.ts'
      ],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 }
    }
  }
}));
