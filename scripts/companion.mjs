// Serveur facultatif pour le build web. WebRTC en priorité, relais en mémoire si nécessaire.
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { readFileSync, readdirSync, createReadStream } from 'node:fs';
import { randomBytes, randomInt } from 'node:crypto';
import { extname, sep } from 'node:path';
import { WebSocketServer } from 'ws';
import qr from 'qrcode-generator';

const { PORT = '4174', HOST = '127.0.0.1', TLS_CERT, TLS_KEY, PUBLIC_ORIGIN } = process.env;
const origin = new URL(PUBLIC_ORIGIN ?? 'http://127.0.0.1:' + PORT);
if (
  origin.protocol !== 'https:' &&
  (origin.protocol !== 'http:' ||
    !(['localhost', '127.0.0.1'].includes(origin.hostname) && ['localhost', '127.0.0.1'].includes(HOST)))
)
  throw Error('Une origine HTTPS est requise hors de cet ordinateur.');
if (!TLS_CERT && !['localhost', '127.0.0.1'].includes(HOST))
  throw Error('Fournir TLS_CERT et TLS_KEY pour une écoute réseau.');
const files = new Set(readdirSync('dist', { recursive: true }).map((f) => '/' + f.split(sep).join('/')));
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon'
};
const headers = Object.fromEntries(
  readFileSync('public/_headers', 'utf8')
    .split('\n')
    .filter((l) => l.startsWith('  ') && l.includes(': '))
    .map((l) => {
      const i = l.indexOf(':');
      return [l.slice(0, i).trim(), l.slice(i + 2)];
    })
);
// Certains navigateurs ne couvrent pas WebSocket avec 'self' seul.
const socketOrigin = origin.origin.replace(/^http/, 'ws');
headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(
  "connect-src 'self';",
  "connect-src 'self' " + socketOrigin + ';'
);
const index = readFileSync('dist/index.html', 'utf8').replace(
  'connect-src &#39;self&#39;;',
  'connect-src &#39;self&#39; ' + socketOrigin + ';'
);
function serve(req, res) {
  const path = req.url.split('?')[0] || '/';
  const name = path === '/' ? '/index.html' : path;
  const type = types[extname(name)];
  if (!files.has(name) || !type || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Type': type, 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') res.end();
  else if (name === '/index.html') res.end(index);
  else
    createReadStream('dist' + name)
      .on('error', () => res.destroy())
      .pipe(res);
}
export const server = TLS_CERT
  ? https({ cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) }, serve)
  : http(serve);
const ws = new WebSocketServer({ noServer: true, maxPayload: 524288 });
server.on('upgrade', (req, socket, head) => {
  const desktop =
    process.env.STUDIO_DESKTOP === '1' &&
    HOST === '127.0.0.1' &&
    req.headers.host === '127.0.0.1:' + PORT &&
    !req.headers['x-forwarded-for'] &&
    ['http://tauri.localhost', 'https://tauri.localhost'].includes(req.headers.origin);
  if (req.url !== '/compagnon' || (!desktop && req.headers.origin !== origin.origin) || ws.clients.size >= 100)
    return socket.destroy();
  ws.handleUpgrade(req, socket, head, (c) => ws.emit('connection', c));
});
const rooms = new Map();
function send(c, data) {
  if (c?.readyState === 1) c.send(JSON.stringify(data));
}
function end(room) {
  rooms.delete(room.id);
  clearTimeout(room.expiry);
  for (const c of [room.host, room.guest]) c?.close(4000, 'Session terminée');
}
function paired(room) {
  if (!room.host || !room.guest) return;
  for (const c of [room.host, room.guest]) send(c, { type: 'paired', code: room.code });
}
ws.on('connection', (c) => {
  let room, role;

  const timeout = setTimeout(() => c.close(), 8000);
  c.on('message', (raw) => {
    let m;
    try {
      m = JSON.parse(raw.toString());
    } catch {
      return c.close(4000);
    }
    if (!room) {
      clearTimeout(timeout);
      if (typeof m?.key !== 'string' || !/^[a-f0-9]{32}$/.test(m.key)) return c.close(4000);
      if (m.type === 'create') {
        const id = randomBytes(24).toString('hex');
        role = 'host';
        room = { id, host: c, hostKey: m.key, expiry: setTimeout(() => end(room), 120000) };
        rooms.set(id, room);
        const link = origin.origin + '/?compagnon#' + id;
        const image = qr(0, 'M');
        image.addData(link);
        image.make();
        send(c, { type: 'invite', id, link, image: image.createDataURL(5, 20) });
        return;
      }
      const r = rooms.get(m.id);
      if (!r || !['host', 'guest'].includes(m.type)) return c.close(4000);
      role = m.type;
      if (role === 'guest' && !r.guestKey) {
        r.guestKey = m.key;
        r.code = String(randomInt(100000, 1000000));
      }
      if (r[role + 'Key'] !== m.key) return c.close(4000);
      room = r;
      clearTimeout(r[role + 'Timer']);
      const old = r[role];
      r[role] = c;
      old?.terminate();
      paired(room);
      return;
    }
    if (room[role] !== c || !rooms.has(room.id)) return;
    if (m?.type === 'end') return end(room);
    if (role === 'host' && m?.type === 'accept' && room.guest && !room.accepted) {
      room.accepted = true;
      clearTimeout(room.expiry);
      room.expiry = setTimeout(() => end(room), 8 * 3600000);
    }
    if (
      room.accepted &&
      (['ice', 'packet'].includes(m?.type) ||
        (role === 'host' ? ['offer', 'relay', 'image'] : ['answer', 'restart']).includes(m?.type))
    ) {
      const peer = room[role === 'host' ? 'guest' : 'host'];
      if (peer?.bufferedAmount > 262144 && m.type === 'image') return;
      if (peer?.bufferedAmount > 1048576) return end(room);
      send(peer, m);
    }
  });
  c.on('close', () => {
    clearTimeout(timeout);
    if (!room || room[role] !== c) return;
    room[role] = null;
    const r = room;
    send(r[role === 'host' ? 'guest' : 'host'], { type: 'offline' });
    r[role + 'Timer'] = setTimeout(() => {
      if (rooms.has(r.id) && !r[role]) end(r);
    }, 90000).unref();
  });
  c.on('error', () => c.terminate());
  c.on('pong', () => {
    c.alive = true;
  });
});
setInterval(() => {
  for (const c of ws.clients) {
    if (c.alive === false) c.terminate();
    else {
      c.alive = false;
      c.ping();
    }
  }
}, 15000).unref();
server.listen(Number(PORT), HOST, () => console.log('Studio et Compagnon sur ' + origin.origin));
