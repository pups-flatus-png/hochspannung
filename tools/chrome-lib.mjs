/* Shared by tools/gm-test.mjs and tools/gm-perf.mjs: a static server for gm2-src plus a headless local Google Chrome driven over CDP.
   No dependencies. Own temporary profile; everything is closed and removed at the end. Desktop Chrome only: never an iPad. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(ROOT, 'gm2-src');
export const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const ALL_MAPS = readdirSync(join(SRC, 'bauhaus/r15/maps')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(300); } return null; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

/* fn receives { base, open(url, pre?), version, setBuildOverride(name|null) }; open() returns { ev, send, errs, close } */
export async function withChrome(fn, { root = SRC } = {}) {
  if (!existsSync(CHROME)) throw new Error('Chrome not found: ' + CHROME + ' (set CHROME=...)');
  let buildOverride = null; // the service-worker test pretends a new release by serving another build name
  const srv = createServer((q, s) => {
    if (buildOverride && q.url.startsWith('/version15.js')) { s.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); return s.end(readFileSync(join(root, 'version15.js')) + `\nself.GM2_BUILD='${buildOverride}';`); }
    const p = join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(readFileSync(p)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const prof = mkdtempSync(join(tmpdir(), 'gm-chrome-'));
  const ch = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--enable-gpu', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--window-size=1180,820', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((res, rej) => { let b = ''; ch.stderr.on('data', (d) => { b += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(b); if (m) res(+m[1]); }); setTimeout(() => rej(new Error('Chrome did not start')), 20000); });
  const open = async (url, pre) => {
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
    let id = 0; const wait = new Map(), errs = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) return wait.get(d.id)(d);
      if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0] || d.params.exceptionDetails.text);
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console.error ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 160)); };
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    await send('Runtime.enable'); await send('Page.enable'); if (pre) await pre(send); await send('Page.navigate', { url });
    const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
    /* a real (trusted) click at viewport coordinates: produces Event Timing entries like a finger would */
    const click = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
    return { ev, send, click, errs, close: async () => { ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); } };
  };
  try {
    const version = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).Browser;
    return await fn({ base, open, version, setBuildOverride: (b) => { buildOverride = b; } });
  } finally { try { ch.kill(); } catch {} srv.close(); setTimeout(() => rmSync(prof, { recursive: true, force: true }), 800); }
}
