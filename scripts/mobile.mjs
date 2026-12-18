// Relais local facultatif. Le service HTTPS privé disparaît à la fermeture de Serve.
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { once } from 'node:events';

const cli =
  process.platform === 'win32'
    ? join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Tailscale', 'tailscale.exe')
    : 'tailscale';

function startAddress() {
  let info;
  try {
    info = JSON.parse(execFileSync(cli, ['status', '--json'], { encoding: 'utf8' }));
  } catch {
    throw Error('Installe Tailscale sur le PC et le mobile puis connecte les deux au même réseau Tailscale.');
  }
  const host = info.Self?.DNSName?.replace(/\.$/, '');
  if (info.BackendState !== 'Running' || !host || !/^[a-z0-9.-]+\.ts\.net$/i.test(host))
    throw Error('Connecte Tailscale sur le PC et active MagicDNS dans ton réseau privé.');
  return 'https://' + host + ':8443';
}

async function run() {
  const origin = startAddress();
  Object.assign(process.env, {
    PUBLIC_ORIGIN: origin,
    HOST: '127.0.0.1',
    PORT: '4174',
    STUDIO_DESKTOP: '1',
    TLS_CERT: '',
    TLS_KEY: ''
  });
  const { server } = await import('./companion.mjs');
  if (!server.listening) await once(server, 'listening');
  console.log('Autorise Serve si Tailscale le demande. Attends la confirmation du service HTTPS.');
  const proxy = spawn(cli, ['serve', '--https=8443', 'http://127.0.0.1:4174'], { stdio: 'inherit' });
  console.log('Dans Studio Tableau : F11, Partager, Connecter une tablette.');
  console.log('Si la capture Windows est indisponible, utilise Edge sur le PC : ' + origin);
  console.log('Garde cette fenêtre ouverte. Arrêt avec Ctrl+C.');
  const [code] = await once(proxy, 'exit');
  process.exit(code ?? 0);
}
run().catch((e) => {
  console.error(
    e.code === 'EADDRINUSE' ? 'Le port 4174 est occupé. Ferme le précédent Compagnon avant de relancer.' : e.message
  );
  process.exit(1);
});
