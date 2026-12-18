// Après npm run build. Le port 4174 doit être libre. Accepte aussi le dossier mobile extrait du NSIS.
import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';
import { addresses } from '../../scripts/wifi.mjs';

const entry = (address) => [{ address, family: 'IPv4', internal: false }];
assert.deepEqual(
  addresses({
    Ethernet: entry('10.8.0.3'),
    'Wi-Fi': entry('192.168.1.12'),
    vpn: entry('100.64.0.8'),
    external: entry('172.32.0.1')
  }),
  ['192.168.1.12', '10.8.0.3']
);
const dir = process.argv[2];
const child = spawn(dir ? resolve(dir, 'runtime/node.exe') : process.execPath, ['scripts/companion.mjs', '--wifi'], {
  cwd: dir || process.cwd(),
  stdio: ['pipe', 'pipe', 'inherit']
});
const finished = once(child, 'exit');
const timeout = setTimeout(() => {
  child.kill();
  throw Error('Délai de connexion dépassé');
}, 15000);
const sockets = [];
async function open(origin, source = origin) {
  const socket = new WebSocket(origin.replace('http:', 'ws:') + '/compagnon', { origin: source });
  sockets.push(socket);
  await once(socket, 'open');
  return socket;
}
function send(socket, type, data = {}) {
  socket.send(JSON.stringify({ type, key: randomBytes(16).toString('hex'), ...data }));
}
async function receive(socket) {
  const [raw] = await once(socket, 'message');
  return JSON.parse(raw.toString());
}
try {
  const [ready] = await Promise.race([once(child.stdout, 'data'), finished]);
  assert.equal(String(ready).trim(), 'ready');
  const host = await open('http://127.0.0.1:4174', 'http://tauri.localhost');
  send(host, 'create');
  const { id, link, image, alternatives } = await receive(host);
  assert.match(image, /^data:image\//);
  const url = new URL(link);
  const origin = url.origin;
  assert.ok(addresses().includes(url.hostname));
  assert.equal(url.hash, '#' + id);
  assert.equal((await fetch(link)).status, 200);
  for (const alt of alternatives) assert.equal(new URL(alt.link).hash, url.hash);
  const other = await open(origin);
  send(other, 'create');
  assert.equal((await once(other, 'close'))[0], 4000);
  const guest = await open(origin);
  send(guest, 'guest', { id });
  const [pc, mobile] = await Promise.all([receive(host), receive(guest)]);
  assert.match(pc.code, /^\d{6}$/);
  assert.equal(pc.code, mobile.code);
  send(host, 'packet', { payload: 'avant' });
  send(host, 'accept');
  send(host, 'packet', { payload: 'après' });
  assert.equal((await receive(guest)).payload, 'après');
  send(guest, 'packet', { payload: 'trait' });
  assert.equal((await receive(host)).payload, 'trait');
  send(guest, 'end');
  assert.equal((await finished)[0], 0);
  console.log('Wi-Fi vérifié, invitation privée, confirmation, transmission et arrêt.');
} finally {
  clearTimeout(timeout);
  for (const socket of sockets) socket.terminate();
  child.kill();
}
