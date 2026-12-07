// A tiny static server for game/ (Node 22, standard library only), so an entry can be played
// locally without a build step: `node serve.ts` serves game/ on http://localhost:8080.
// It sends the MIME types a browser game needs, refuses any path outside game/, and otherwise
// does nothing clever: this is a development convenience, not a web server for the internet.
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { STAGE_DESCRIPTIONS } from './game/src/stage.js';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const requested = portIndex === -1 ? 8080 : Number(args[portIndex + 1]);
const port = Number.isInteger(requested) && requested > 0 && requested < 65536 ? requested : 8080;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(root, normalize(pathname)));
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  let size: number;
  try {
    const stats = statSync(file);
    if (!stats.isFile()) throw new Error('not a file');
    size = stats.size;
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': size,
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
});

const capture = args.includes('--capture');
if (capture) {
  await captureStages(new URL('./game/index.html', import.meta.url).href);
} else {
  server.listen(port, '127.0.0.1', () => console.log(`game/ is on http://127.0.0.1:${port}`));
}

async function captureStages(url: string) {
  const cached = join(homedir(), '.cache/ms-playwright');
  const candidates = [
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    ...[1255, 1243].map(version => join(cached, `chromium_headless_shell-${version}/chrome-headless-shell-linux64/chrome-headless-shell`)),
  ];
  const browser = process.env.MAKEFUN_CHROME || candidates.find(existsSync);
  if (!browser) throw new Error('Set MAKEFUN_CHROME to a local Chromium executable.');
  const profile = mkdtempSync(join(tmpdir(), 'linebreaker-browser-'));
  const directory = fileURLToPath(new URL('./screenshots/', import.meta.url));
  mkdirSync(directory, { recursive: true });
  const run = promisify(execFile);
  try {
    for (const { name, query } of STAGE_DESCRIPTIONS) {
      const file = join(directory, name);
      await run(browser, [
        '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
        '--force-device-scale-factor=1', '--window-size=768,480', '--virtual-time-budget=2000',
        `--user-data-dir=${profile}`, `--screenshot=${file}`, url + query,
      ], { timeout: 20000 });
      const png = readFileSync(file);
      if (png.readUInt32BE(16) !== 768 || png.readUInt32BE(20) !== 480 || png.length > 262144) {
        throw new Error(`${name} fails capture size limits`);
      }
      console.log(`${name}  768×480  ${png.length} bytes`);
    }
    writeFileSync(new URL('./shots.json', import.meta.url), JSON.stringify(STAGE_DESCRIPTIONS, null, 2) + '\n');
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}
