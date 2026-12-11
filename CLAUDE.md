# Conventions du dépôt

- Interface, messages d'erreur, commits et documentation en **français**.
- Avant chaque commit : `npm run verify` (format, lint, types, tests, build, budget de taille) ; `npm run e2e` si l'interface change.
- `src/core/`, `src/engine/pauses.ts`, `src/engine/timeline.ts` `src/ink/` (sauf `layer.ts`) `src/storage/backup.ts`, `src/storage/bundle.ts` et `src/storage/zip.ts` restent en TypeScript pur sans DOM ni Svelte : ils seront réutilisés par un worker, Tauri et Capacitor.
- Le HTML n'est produit que dans `src/render/` (texte en nœuds texte, KaTeX seul en innerHTML).
- Sécurité : pas de `eval`/`new Function`, pas de `{@html}` dans les composants, aucun script ou ressource distante (tout est auto-hébergé), CSP de `vite.config.ts` et `public/_headers` identiques, `vercel.json` identique à `public/_headers` (vérifié par `tests/unit/csp.test.ts`).
- Performance : budgets dans `scripts/check-size.mjs` et `tests/unit/perf.test.ts` ; ne pas les relâcher sans le justifier dans la PR.
- Dépendances : versions exactes, `npm audit` sans vulnérabilité élevée.
- Le format des cours est décrit dans `docs/FORMAT.md` ; toute évolution du format met à jour ce document, `docs/PROMPT-IA.md` et les tests.
