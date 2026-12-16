// render concept stills in headless Chrome:  node render.mjs <outdir> <width> <spp> fold:sculpture fold:docking ...
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const [out, width, spp, ...shots] = process.argv.slice(2), W = +width, H = Math.round(W * 820 / 1180);
const dir = import.meta.dirname + '/';
const srv = http.createServer((q, s) => { if (q.url === '/') { s.writeHead(200, {'content-type':'text/html'}); return s.end('<canvas id=c></canvas>'); }
  try { const b = readFileSync(q.url.startsWith('/@/') ? dir + '../../../../' + q.url.slice(3) : dir + q.url.slice(1)); s.writeHead(200, {'content-type':'text/javascript'}); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(8941);
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new','--use-angle=metal','--enable-gpu','--disable-gpu-watchdog','--remote-debugging-port=9348','--user-data-dir='+tmpdir()+'/gm-intro-render','--no-first-run','about:blank'], {stdio:'ignore'});
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://127.0.0.1:9348/json')).json(); if (list.find(x=>x.type==='page')) break; } catch {} await wait(250); }
const ws = new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id=0; const P = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { P.get(m.id)(m); P.delete(m.id); } };
const send = (method, params={}) => new Promise(r => { P.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
let bad = 0;
try {
  for (const shot of shots) {
    const [mod, fn] = shot.split(':'), t0 = Date.now();
    await send('Page.navigate', {url:'http://127.0.0.1:8941/'}); await wait(600);
    const r = await send('Runtime.evaluate', {awaitPromise:true, returnByValue:true, expression:`(async () => {
      const {render} = await import('/tracer.js'); const m = await import('/${mod}.js'); const cv = document.querySelector('#c');
      await render(cv, await m.${fn}(), ${W}, ${H}, ${spp}); return cv.toDataURL('image/jpeg', .93); })()`});
    const v = r.result?.result?.value;
    if (typeof v !== 'string') { console.error(shot, 'FAILED', JSON.stringify(r.result?.exceptionDetails ?? r).slice(0, 900)); bad++; continue; }
    writeFileSync(`${out}/${mod}-${fn}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
    console.log(shot, ((Date.now()-t0)/1000).toFixed(0) + 's');
  }
} finally { c.kill(); srv.close(); }
process.exit(bad);
