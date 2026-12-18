// Serveur facultatif pour le build web. WebRTC en priorité, relais en mémoire si nécessaire.
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { readFileSync, readdirSync, createReadStream } from 'node:fs';
import { randomBytes, randomInt } from 'node:crypto';
import { extname, sep } from 'node:path';
import { WebSocketServer } from 'ws';
import qr from 'qrcode-generator';

const wifi = process.argv.includes('--wifi');
let origins = [];
if (wifi) {
  Object.assign(process.env, {
    HOST: '127.0.0.1',
    PORT: '4174',
    PUBLIC_ORIGIN: 'http://127.0.0.1:4174',
    STUDIO_DESKTOP: '1',
    TLS_CERT: '',
    TLS_KEY: ''
  });
  // Le tube est fermé par Windows même si Studio est arrêté brutalement.
  process.stdin.on('end', () => process.exit(0)).resume();
  setTimeout(() => {
    if (!rooms.size) process.exit(0);
  }, 120000).unref();
}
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
      return [l.slice(0, i).trim(), l.slice(i + 2).trim()];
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
if (wifi) delete headers['Cross-Origin-Opener-Policy'];
function serve(req, res, endpoint = socketOrigin) {
  const path = req.url.split('?')[0] || '/';
  const name = path === '/' ? '/index.html' : path;
  const type = types[extname(name)];
  if (!files.has(name) || !type || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    ...headers,
    'Content-Security-Policy': headers['Content-Security-Policy'].replace(socketOrigin, endpoint),
    'Content-Type': type,
    'Cache-Control': 'no-cache'
  });
  if (req.method === 'HEAD') res.end();
  else if (name === '/index.html') res.end(index.replace(socketOrigin, endpoint));
  else
    createReadStream('dist' + name)
      .on('error', () => res.destroy())
      .pipe(res);
}
export const server = TLS_CERT
  ? https({ cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) }, serve)
  : http(serve);
const ws = new WebSocketServer({ noServer: true, maxPayload: 524288 });
server.on('upgrade', (req, socket, head) => upgrade(req, socket, head, false));
function upgrade(req, socket, head, guestOnly) {
  const desktop =
    process.env.STUDIO_DESKTOP === '1' &&
    HOST === '127.0.0.1' &&
    req.headers.host === '127.0.0.1:' + PORT &&
    !req.headers['x-forwarded-for'] &&
    ['http://tauri.localhost', 'https://tauri.localhost'].includes(req.headers.origin);
  if (
    req.url !== '/compagnon' ||
    (!guestOnly && !desktop && req.headers.origin !== origin.origin) ||
    ws.clients.size >= 100
  )
    return socket.destroy();
  ws.handleUpgrade(req, socket, head, (c) => ws.emit('connection', c, guestOnly));
}
const rooms = new Map();
function send(c, data) {
  if (c?.readyState === 1) c.send(JSON.stringify(data));
}
function end(room) {
  rooms.delete(room.id);
  if (wifi) setTimeout(() => process.exit(0), 200).unref();
  clearTimeout(room.expiry);
  for (const c of [room.host, room.guest]) c?.close(4000, 'Session terminée');
}
function paired(room) {
  if (!room.host || !room.guest) return;
  for (const c of [room.host, room.guest]) send(c, { type: 'paired', code: room.code });
}
ws.on('connection', (c, guestOnly) => {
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
      if (guestOnly && m?.type !== 'guest') return c.close(4000);
      if (typeof m?.key !== 'string' || !/^[a-f0-9]{32}$/.test(m.key)) return c.close(4000);
      if (m.type === 'create') {
        if (wifi && rooms.size) return c.close(4000);
        const id = randomBytes(24).toString('hex');
        role = 'host';
        room = { id, host: c, hostKey: m.key, expiry: setTimeout(() => end(room), 120000) };
        rooms.set(id, room);
        const choices = (wifi ? origins : [origin.origin]).map((base) => {
          const link = base + '/?compagnon#' + id;
          const image = qr(0, 'M');
          image.addData(link);
          image.make();
          return { link, image: image.createDataURL(5, 20) };
        });
        send(c, { type: 'invite', id, ...choices[0], alternatives: choices.slice(1) });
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
    if (role === 'host' && m?.type === 'retry' && !room.accepted) return send(room.guest, { type: 'retry' });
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
if (wifi) {
  const { listenWifi } = await import('./wifi.mjs');
  origins = await listenWifi(serve, upgrade);
  if (!origins.length) {
    console.log('network');
    process.exit(1);
  }
  server.on('error', () => {
    console.log('port');
    process.exit(1);
  });
}
server.listen(Number(PORT), HOST, () => console.log(wifi ? 'ready' : 'Studio et Compagnon sur ' + origin.origin));
