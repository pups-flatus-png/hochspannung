#!/usr/bin/env node
/* Builds the STAGING copy of the game: exactly the files the service-worker manifest lists, plus a staging-info.json that records which
   commit it came from and whether tracked files were modified. Output is generated, never a second source tree and never part of this repository.
   node tools/stage.mjs                        build into hochspannung/.stage/ (git-ignored): local testing
   node tools/stage.mjs --serve [port]         build, then serve it to Mac and iPad on the local network (http: no service worker, no install)
   node tools/stage.mjs --out ../hochspannung-staging   build into a clone of the separate staging repository (permanent staging URL)
   It never commits, pushes or touches production files; it prints the commands and waits for you.
   The copy differs from the source in four ways, because staging and production share one browser origin
   (a GitHub Pages user site is one origin for all its repositories): save keys get a "stg:" prefix, the service worker uses its own
   "gm2s15-" stores, the title and app name say STAGING, and "?perf=1" shows the frame-time box (tools/perf-probe.js). */
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(ROOT, 'gm2-src');
const A = process.argv.slice(2), arg = (f) => (A.includes(f) ? A[A.indexOf(f) + 1] : null);
const external = arg('--out');
const OUT = external ? resolve(process.cwd(), external) : join(ROOT, '.stage');
const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return ''; } };

execFileSync('node', [join(ROOT, 'tools/swmanifest.mjs')], { stdio: 'inherit' });
const sandbox = { self: {} };
new Function('self', readFileSync(join(SRC, 'sw-manifest15.js'), 'utf8'))(sandbox.self);
const files = [...new Set([...sandbox.self.GM2_FILES, 'sw15.js', 'sw-manifest15.js'])];

/* allowlist: runtime file types only, and never private or development material, whatever the crawler found */
const OK_EXT = /\.(html|js|mjs|css|json|webmanifest|png|jpe?g|webp|svg|woff2?|ico)$/i, DENY = /(^|\/)(_private|references|prototypes|shots|refs|reviews|tests|design-system|mission-control|graphify-out|\.codegraph|\.stage)(\/|$)|\.(md|mp4|mov|mjs\.map)$/i;
const FILM = 'bauhaus/r15/intro16/faltwerk.mp4'; // the opening film (DEC-172): the one video that ships
const bad = files.filter((f) => f !== FILM && (!OK_EXT.test(f) || DENY.test(f)));
if (bad.length) throw new Error('refusing to stage non-runtime files: ' + bad.slice(0, 5).join(', '));

/* only ever clear a folder that is our own previous output, or a fresh clone with nothing but .git and a README */
if (existsSync(OUT)) {
  const names = readdirSync(OUT).filter((n) => n !== '.git' && n !== 'README.md');
  if (external && names.length && !existsSync(join(OUT, 'staging-info.json'))) throw new Error(`${OUT} holds files that are not staging output (no staging-info.json): refusing to clear it`);
  if (external && !existsSync(join(OUT, '.git'))) throw new Error(`${OUT} is not a git clone: clone the staging repository there first`);
  for (const n of names) rmSync(join(OUT, n), { recursive: true, force: true });
} else if (external) throw new Error(`${OUT} does not exist: clone the staging repository there first (see ARCHITECTURE.md)`);
mkdirSync(OUT, { recursive: true });
for (const f of files) { const d = join(OUT, f); mkdirSync(dirname(d), { recursive: true }); cpSync(join(SRC, f), d); }
cpSync(join(ROOT, 'tools/perf-probe.js'), join(OUT, 'perf-probe.js')); // staging only: add ?perf=1 to see what the iPad measures
writeFileSync(join(OUT, '.nojekyll'), '');

const SHIM = `<script>/* STAGING: own save data on the shared origin */(()=>{const P='stg:',s=Storage.prototype,g=s.getItem,t=s.setItem,r=s.removeItem;s.getItem=function(k){return g.call(this,P+k)};s.setItem=function(k,v){return t.call(this,P+k,v)};s.removeItem=function(k){return r.call(this,P+k)}})()</script>`;
const edit = (f, fn) => { const p = join(OUT, f); writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
edit('game15.html', (h) => h.replace('<head>', '<head>\n' + SHIM + '<script src="perf-probe.js"></script>').replace('<title>Grid Master</title>', '<title>Grid Master STAGING</title>').replace('content="Grid Master"', 'content="GM Staging"'));
edit('version15.js', (v) => v + "\nself.GM2_CHANNEL = 'stg';\n");
edit('manifest15.webmanifest', (m) => m.replace('"Grid Master · Round 15"', '"Grid Master STAGING"').replace('"short_name": "Grid Master"', '"short_name": "GM Staging"').replace('"id": "./game15.html"', '"id": "./game15.html?staging"'));

const dirtyNow = git('status', '--short', '--', 'gm2-src', 'tools').split('\n').filter((l) => l && !l.startsWith('??')).length;
if (external && dirtyNow && !process.argv.includes('--allow-dirty')) throw new Error('tracked files are modified: commit first so the published staging build is an exact commit (or pass --allow-dirty)');
const build = /GM2_BUILD = '([^']+)'/.exec(readFileSync(join(SRC, 'version15.js'), 'utf8'))[1];
const dirty = git('status', '--short', '--', 'gm2-src', 'tools').split('\n').filter((l) => l && !l.startsWith('??')).length;
const info = { build, builtAt: new Date().toISOString(), sourceBranch: git('rev-parse', '--abbrev-ref', 'HEAD'), sourceCommit: git('rev-parse', '--short', 'HEAD'), modifiedTrackedFilesAtBuild: dirty, files: files.length };
writeFileSync(join(OUT, 'staging-info.json'), JSON.stringify(info, null, 1) + '\n');

const lp = join(OUT, 'index.html');
writeFileSync(lp, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Grid Master STAGING</title><body style="font:16px/1.5 Helvetica,Arial,sans-serif;margin:32px;max-width:520px"><h1 style="margin:0 0 8px">Grid Master STAGING</h1><p>Test channel. Not the production game. Own saves, own offline cache.</p><table cellpadding="4"><tr><td>Build</td><td><b>${build}</b></td></tr><tr><td>Source commit</td><td><b>${info.sourceCommit}</b> (${info.sourceBranch})${dirty ? ' + uncommitted changes' : ''}</td></tr><tr><td>Built</td><td>${info.builtAt}</td></tr><tr><td>Files</td><td>${files.length}</td></tr></table><p><a href="game15.html">Play staging</a> &middot; <a href="game15.html?perf=1">with perf box</a> &middot; <a href="staging-info.json">staging-info.json</a></p></body>`);

const ip = Object.values(networkInterfaces()).flat().find((n) => n && n.family === 'IPv4' && !n.internal)?.address || '<mac-ip>';
console.log(`\nstaging built in ${OUT}: ${files.length} files, build ${build}, from ${info.sourceBranch}@${info.sourceCommit}${dirty ? ` (+${dirty} modified tracked files: the copy is NOT an exact commit)` : ''}.\nProduction files untouched.\n`);
if (external) console.log(`PUBLISH STAGING (your decision; the staging repository only ever contains generated output):
  cd ${OUT} && git add -A && git commit -m "Staging ${build} from ${info.sourceCommit}" && git push origin main
  then https://pups-flatus-png.github.io/${basename(OUT)}/game15.html  (build ${build})
ROLL BACK STAGING:  cd ${OUT} && git revert --no-edit HEAD && git push origin main   (production is not involved)`);
else console.log(`LOCAL: node tools/stage.mjs --serve   then http://${ip}:8799/game15.html on the iPad (same Wi-Fi)
PERMANENT: node tools/stage.mjs --out ../hochspannung-staging   (needs the staging repository, see ARCHITECTURE.md)`);

if (A.includes('--serve')) {
  const port = +arg('--serve') || 8799;
  console.log(`\nserving ${OUT} on 0.0.0.0:${port} (Ctrl+C to stop)`);
  execFileSync('python3', ['-m', 'http.server', String(port), '--directory', OUT], { stdio: 'inherit' });
}
