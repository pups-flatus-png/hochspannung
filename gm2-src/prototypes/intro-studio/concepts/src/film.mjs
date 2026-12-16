// render FALTWERK:  node film.mjs <outdir> <width> <spp> <slices> <t,t,t | all>      (30 fps; existing frames are kept)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
const [out, width, spp, slices, which] = process.argv.slice(2), W = +width, H = Math.round(W * 820 / 1180 / 2) * 2, FPS = 30;
mkdirSync(out, { recursive: true });
const dir = import.meta.dirname + '/';
const srv = http.createServer((q, s) => { if (q.url === '/') { s.writeHead(200, {'content-type':'text/html'}); return s.end('<canvas id=c></canvas>'); }
  try { const b = readFileSync(dir + q.url.slice(1)); s.writeHead(200, {'content-type':'text/javascript'}); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(8942);
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new','--use-angle=metal','--enable-gpu','--disable-gpu-watchdog','--remote-debugging-port=9349','--user-data-dir='+tmpdir()+'/gm-intro-film','--no-first-run','about:blank'], {stdio:'ignore'});
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let bad = 0;
try {
  let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://127.0.0.1:9349/json')).json(); if (list.find(x=>x.type==='page')) break; } catch {} await wait(250); }
  const ws = new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id=0; const P = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { P.get(m.id)(m); P.delete(m.id); } };
  const send = (method, params={}) => new Promise(r => { P.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', {awaitPromise:true, returnByValue:true, expression:x}); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 900)); return r.result.result.value; };
  await send('Page.navigate', {url:'http://127.0.0.1:8942/'}); await wait(800);
  const DUR = await ev(`(async () => { const {createTracer} = await import('/tracer.js'); window.F = await import('/film.js'); window.TR = createTracer(document.querySelector('#c'), ${W}, ${H}); return F.DUR; })()`);
  const all = which === 'all', frames = all ? Array.from({length: Math.round(DUR * FPS)}, (_, i) => i) : which.split(',').map(t => Math.round(t * FPS));
  const t0 = Date.now();
  for (const [n, f] of frames.entries()) {
    const file = `${out}/f${String(f).padStart(4, '0')}.jpg`;
    if (all && existsSync(file)) continue;
    const v = await ev(`(async () => { await TR.frame(u => F.scene((${f} + (u - .5) * .5) / ${FPS}), ${spp}, ${slices}); return document.querySelector('#c').toDataURL('image/jpeg', .95); })()`);
    writeFileSync(file, Buffer.from(v.split(',')[1], 'base64'));
    if (!all || f % 30 === 29) console.log(`frame ${f}  ${n + 1}/${frames.length}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} catch (e) { console.error(e.message); bad = 1; } finally { c.kill(); srv.close(); }
process.exit(bad);
