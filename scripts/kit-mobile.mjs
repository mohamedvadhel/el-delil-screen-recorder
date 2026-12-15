import { copyFileSync, cpSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const base = process.argv[2];
if (!base) throw Error('Dossier de sortie manquant');
mkdirSync(join(base, 'runtime'), { recursive: true });
for (const name of [
  'dist',
  'public/_headers',
  'scripts/wifi.mjs',
  'scripts/companion.mjs',
  'node_modules/ws',
  'node_modules/qrcode-generator'
])
  cpSync(name, join(base, name), { recursive: true });
copyFileSync(process.execPath, join(base, 'runtime', 'node.exe'));
if (process.platform === 'win32')
  copyFileSync(join(dirname(process.execPath), 'LICENSE'), join(base, 'runtime', 'LICENSE.txt'));
