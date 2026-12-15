// Une seule session par lancement. Aucun service sur les adresses publiques ou VPN Tailscale.
import { networkInterfaces } from 'node:os';
import { createServer } from 'node:http';
import { once } from 'node:events';

export function addresses(interfaces = networkInterfaces()) {
  return Object.entries(interfaces)
    .sort(([a], [b]) => rank(a) - rank(b))
    .flatMap(([, list]) => list ?? [])
    .filter(
      ({ family, internal, address }) =>
        family === 'IPv4' && !internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)
    )
    .map(({ address }) => address);
}

function rank(name) {
  if (/virtual|vethernet|docker|vmware|vpn/i.test(name)) return 2;
  return /wi-?fi|wlan|wireless/i.test(name) ? 0 : 1;
}

export async function listenWifi(serve, upgrade) {
  const origins = [];
  for (const ip of new Set(addresses())) {
    const lan = createServer((req, res) => {
      if (req.headers.host !== ip + ':4174') return res.writeHead(403).end();
      serve(req, res, 'ws://' + ip + ':4174');
    });
    lan.on('upgrade', (req, socket, head) => {
      if (req.headers.host !== ip + ':4174' || req.headers.origin !== 'http://' + ip + ':4174') return socket.destroy();
      upgrade(req, socket, head, true);
    });
    lan.maxConnections = 32;
    lan.requestTimeout = 10000;
    try {
      lan.listen(4174, ip);
      await once(lan, 'listening');
      origins.push('http://' + ip + ':4174');
    } catch {
      lan.close();
    }
  }
  return origins;
}
