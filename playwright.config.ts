import { defineConfig, devices } from '@playwright/test';

/** Navigateur Chromium local optionnel (ex. environnement sans téléchargement de navigateurs). */
const chromiumPath = process.env['PW_CHROMIUM_PATH'];

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env['CI'] },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          ...(chromiumPath ? { executablePath: chromiumPath } : {}),
          // capture de l'onglet et micro simulés, sans fenêtre de choix (tests d'enregistrement)
          args: [
            '--auto-accept-this-tab-capture',
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream'
          ]
        }
      }
    },
    ...(chromiumPath ? [] : [{ name: 'ipad-webkit', use: { ...devices['iPad Pro 11'] } }])
  ]
});
