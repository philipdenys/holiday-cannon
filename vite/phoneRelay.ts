import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import { homedir, networkInterfaces } from 'node:os';
import { join } from 'node:path';
import type { Duplex } from 'node:stream';
import QRCode from 'qrcode';
import { generate } from 'selfsigned';
import type { Plugin } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';

const PATH = '/phone-relay';
const PORT = 5174;
const HEARTBEAT = 1500;
/** Close codes the phone page explains to the player. */
const BUSY = 4001;
const WRONG_TOKEN = 4003;
/** Holds the private key, so it stays outside the project folder, which Vite serves. */
const CERT_DIR = join(homedir(), '.holiday-cannon');

/** Everything the phone page loads. The rest of the project stays off the network. */
const PHONE_FILES = new Set([
  '/phone.html',
  '/src/phone/main.ts',
  '/src/phone/style.css',
  '/src/game/config.ts',
  '/src/systems/phoneAim.ts',
  '/@vite/client',
  '/node_modules/vite/dist/client/env.mjs',
]);
const PHONE_FONTS = /^\/node_modules\/@fontsource\/(inter|patrick-hand)\/(latin-400\.css|files\/[\w-]+\.woff2?)$/;

/** Compares the address as sent, so an encoded or relative path never matches. */
export function phoneMayLoad(url = '') {
  const path = url.split('?')[0];
  return PHONE_FILES.has(path) || PHONE_FONTS.test(path);
}

/** Nothing for an address that makes no sense; anyone on the Wi-Fi can send one. */
export function parseAddress(url = '/') {
  try {
    return new URL(url, 'http://relay');
  } catch {
    return null;
  }
}

/** The Mac's address on the home network. Skips VPNs, which a phone on the Wi-Fi cannot reach. */
function lanAddress() {
  const all = Object.entries(networkInterfaces()).flatMap(([name, list]) => (list ?? []).map((a) => ({ name, ...a })));
  const home = all.filter((a) => a.family === 'IPv4' && !a.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address));
  return (home.find((a) => a.name.startsWith('en')) ?? home[0])?.address;
}

/** Kept between runs, so Safari warns only once for each address. */
async function certificate(ip: string) {
  const file = join(CERT_DIR, `phone-cert-${ip}.json`);
  try {
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { key: string; cert: string; until: number };
    if (saved.until > Date.now()) return saved;
  } catch {
    // None yet.
  }
  const days = 365;
  const end = new Date(Date.now() + days * 864e5);
  const made = await generate([{ name: 'commonName', value: 'Holiday Cannon' }], {
    algorithm: 'sha256',
    keySize: 2048,
    notAfterDate: end,
    extensions: [
      { name: 'extKeyUsage', serverAuth: true },
      { name: 'subjectAltName', altNames: [{ type: 7, ip }] },
    ],
  });
  const kept = { key: made.private, cert: made.cert, until: end.getTime() - 7 * 864e5 };
  mkdirSync(CERT_DIR, { recursive: true, mode: 0o700 });
  writeFileSync(file, JSON.stringify(kept), { mode: 0o600 });
  return kept;
}

/** Passes messages from one phone on the Wi-Fi to the game on this computer. */
export function phoneRelay(): Plugin {
  return {
    name: 'phone-relay',
    apply: 'serve',
    async configureServer(server) {
      const ip = lanAddress();
      if (!ip) return server.config.logger.warn('Phone controller: no Wi-Fi or network connection found.');
      const token = randomBytes(12).toString('base64url');
      const games = new Set<WebSocket>();
      const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024 });
      let phone: { ws: WebSocket; id: string } | null = null;
      let link = '';
      let qr = '';
      let tries = 0;

      const tell = (message: object) => games.forEach((g) => g.send(JSON.stringify(message)));

      /** A dropped Wi-Fi connection says nothing, so silence counts as gone. */
      const watch = (ws: WebSocket) => {
        let alive = true;
        ws.on('pong', () => (alive = true));
        ws.on('error', () => ws.terminate());
        const timer = setInterval(() => {
          if (!alive) return ws.terminate();
          alive = false;
          ws.ping();
        }, HEARTBEAT);
        ws.on('close', () => clearInterval(timer));
      };

      const onGame = (ws: WebSocket) => {
        watch(ws);
        games.add(ws);
        ws.on('close', () => games.delete(ws));
        ws.send(JSON.stringify({ t: 'link', link, qr }));
        ws.send(JSON.stringify({ t: 'phone', on: !!phone }));
      };

      const onPhone = (ws: WebSocket, url: URL) => {
        ws.on('error', () => ws.terminate());
        if (url.searchParams.get('token') !== token) return ws.close(WRONG_TOKEN);
        const id = url.searchParams.get('id') ?? '';
        // The same phone may come back before its old connection is noticed to be dead.
        if (phone && phone.id !== id) return ws.close(BUSY);
        const old = phone;
        phone = { ws, id };
        old?.ws.terminate();
        watch(ws);
        tell({ t: 'phone', on: true });
        ws.on('message', (data, binary) => {
          if (!binary && phone?.ws === ws) for (const g of games) g.send(data.toString());
        });
        ws.on('close', () => {
          if (phone?.ws !== ws) return;
          phone = null;
          tell({ t: 'phone', on: false });
        });
      };

      // Vite's own hot-reload socket shares this server, so other paths are left alone.
      server.httpServer?.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
        if (parseAddress(req.url)?.pathname !== PATH) return;
        // Other websites open in the browser may not listen in.
        if (req.headers.origin !== `http://${req.headers.host}`) return void socket.destroy();
        sockets.handleUpgrade(req, socket, head, onGame);
      });

      const { key, cert } = await certificate(ip);
      const lan = createServer({ key, cert }, (req, res) => {
        if (phoneMayLoad(req.url)) return server.middlewares(req, res);
        res.writeHead(404).end();
      });
      lan.on('upgrade', (req, socket, head) => {
        const url = parseAddress(req.url);
        if (url?.pathname !== PATH) return void socket.destroy();
        sockets.handleUpgrade(req, socket, head, (ws) => onPhone(ws, url));
      });
      lan.on('error', (e: NodeJS.ErrnoException) => {
        // After a restart the previous listener needs a moment to let go of the port.
        if (e.code === 'EADDRINUSE') setTimeout(() => lan.listen(tries++ < 10 ? PORT : 0, ip), 200);
        else server.config.logger.error(`Phone controller: ${e.message}`);
      });
      lan.on('listening', async () => {
        link = `https://${ip}:${(lan.address() as AddressInfo).port}/phone.html#${token}`;
        qr = await QRCode.toDataURL(link, { margin: 2, width: 440, color: { dark: '#1d2747', light: '#f5f1e8' } });
        tell({ t: 'link', link, qr });
        server.config.logger.info(`  Phone controller: ${link}`);
      });
      lan.listen(PORT, ip);
      server.httpServer?.on('close', () => {
        for (const ws of sockets.clients) ws.terminate();
        lan.close();
      });
    },
  };
}
