import { copyFileSync, cpSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2];
if (!base) throw Error('Dossier de sortie manquant');
mkdirSync(join(base, 'runtime'), { recursive: true });
for (const name of [
  'Compagnon-Windows.cmd',
  'dist',
  'public/_headers',
  'lessons',
  'scripts/mobile.mjs',
  'scripts/companion.mjs',
  'node_modules/ws',
  'node_modules/qrcode-generator',
  'docs/ESSAI-MOBILE.md'
])
  cpSync(name, join(base, name), { recursive: true });
copyFileSync(process.execPath, join(base, 'runtime', 'node.exe'));
