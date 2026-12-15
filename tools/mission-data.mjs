#!/usr/bin/env node
/* Collects Mission Control's data from the repository's own records into gm2-src/mission-control/data.json (generated: never edit, never commit).
   Sources: BACKLOG.md, gm2-src/ROADMAP.md, DECISION_LOG.md, LIFECYCLE.md, RELEASES.md, version15.js, tests/out/gm-test-report.json,
   git, and a scan of prototypes/. Nothing is stored twice: a fact changes where it is written, then this is re-run.
   node tools/mission-data.mjs */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(REPO, 'gm2-src'), PROJ = resolve(REPO, '..');
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const git = (...a) => { try { return execFileSync('git', a, { cwd: REPO, encoding: 'utf8' }).trim(); } catch { return ''; } };
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
const rows = (md, re) => md.split('\n').filter((l) => re.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const title = (t) => { const s = plain(t); const b = /^\*\*(.+?)\*\*/.exec(t.trim()); return (b ? plain(b[1]) : s.split(/(?<=[.:])\s/)[0]).slice(0, 150); };

const backlog = rows(read(join(PROJ, 'BACKLOG.md')), /^\|\s*GM-\d+/).map(([id, status, task]) => ({ id, status, title: title(task), text: plain(task).slice(0, 900) }));
const decisions = rows(read(join(SRC, 'design-system/DECISION_LOG.md')), /^\|\s*DEC-\d+/).map(([id, date, text, state, refs, source]) => ({ id, date, title: title(text), state: plain(state).split(/[ ;(]/)[0], area: /\[Product\]/.test(text) ? 'Product' : 'Design', source: plain(source || '') }));
const lifecycle = rows(read(join(SRC, 'design-system/LIFECYCLE.md')), /^\|(?!\s*Design\s*\||\s*---)/).map(([name, state, decs, where, next]) => ({ name: plain(name), state: plain(state), decisions: plain(decs), where: plain(where), next: plain(next) }));
const releases = rows(read(join(SRC, 'RELEASES.md')), /^\|\s*\d{10}[a-z]/).map(([build, date, channel, contents, verified]) => ({ build, date, channel, contents, verified }));
const rm = read(join(SRC, 'ROADMAP.md'));
const milestones = [...rm.matchAll(/^- \*\*(\d\.\d)([^*]*)\*\*(.*)$/gm)].map((m) => ({ name: (m[1] + m[2]).replace(/:$/, '').trim(), text: plain(m[3]).replace(/^:\s*/, ''), ids: [...new Set(m[0].match(/GM-\d+/g) || [])], ranges: [...m[0].matchAll(/GM-(\d+) to GM-(\d+)/g)].map((r) => [+r[1], +r[2]]) }));
for (const m of milestones) for (const [a, b] of m.ranges) for (let i = a; i <= b; i++) m.ids.push('GM-' + i);
const sprint = (/Current sprint[^:]*:\s*([^\n]+)/.exec(rm) || [])[1] || '', nextSprint = (/Next sprint[^:]*:\s*([^\n]+)/.exec(rm) || [])[1] || '';
const expand = (t) => { const o = new Set(t.match(/GM-\d+/g) || []); for (const r of t.matchAll(/GM-(\d+) to GM-(\d+)/g)) for (let i = +r[1]; i <= +r[2]; i++) o.add('GM-' + i); return [...o]; };
const deps = [...rm.matchAll(/^- (GM-\d+) before (GM-\d+)[^:\n]*:?\s*(.*)$/gm)].map((m) => ({ before: m[1], after: m[2], why: m[3] }));

/* prototypes and pages */
const tracked = new Set(git('ls-files', 'gm2-src/prototypes').split('\n').map((p) => p.split('/')[2]));
const protoOf = (d, base, archived) => {
  const dir = join(SRC, base, d), idx = existsSync(join(dir, 'index.html')) ? join(dir, 'index.html') : readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => join(dir, f))[0];
  const t = idx ? /<title>([^<]*)<\/title>/i.exec(read(idx)) : null; const lc = lifecycle.find((l) => l.where.includes(`prototypes/${d}/`) || l.where.includes(`prototypes/_archive/${d}/`));
  return { name: d, archived, url: idx ? `../${base.replace('gm2-src/', '')}/${d}/${idx.split('/').pop()}`.replace('..//', '../') : null, title: t ? t[1].trim() : '', modified: idx ? new Date(statSync(idx).mtime).toISOString().slice(0, 10) : '', inGit: tracked.has(d) || (archived && git('ls-files', `gm2-src/prototypes/_archive/${d}`) !== ''), state: lc ? lc.state : archived ? 'SUPERSEDED' : 'unclassified' }; };
const isDir = (p) => statSync(p).isDirectory();
const protos = [
  ...readdirSync(join(SRC, 'prototypes')).filter((d) => d !== '_archive' && isDir(join(SRC, 'prototypes', d))).map((d) => protoOf(d, 'prototypes', false)),
  ...(existsSync(join(SRC, 'prototypes/_archive')) ? readdirSync(join(SRC, 'prototypes/_archive')).filter((d) => isDir(join(SRC, 'prototypes/_archive', d))).map((d) => protoOf(d, 'prototypes/_archive', true)) : [])];
const pages = readdirSync(SRC).filter((f) => f.endsWith('.html')).map((f) => ({ name: f, url: '../' + f, title: (/<title>([^<]*)<\/title>/i.exec(read(join(SRC, f))) || [])[1] || '' }));

/* build, git, tests, staging */
const bld = (f) => (/GM2_BUILD = '([^']+)'/.exec(read(f)) || [])[1] || null;
const status = git('status', '--short').split('\n').filter(Boolean);
const report = existsSync(join(SRC, 'tests/out/gm-test-report.json')) ? JSON.parse(read(join(SRC, 'tests/out/gm-test-report.json'))) : null;
const section = (md, h) => { const m = md.split(new RegExp(`^## ${h}`, 'm')); return m.length > 1 ? m[1].split(/^## /m)[0] : ''; };
const openDecisions = read(join(SRC, 'design-system/OPEN-DECISIONS.md')).split(/^## /m).slice(1).filter((b) => /^GM-\d+/.test(b)).map((b) => { const [head, ...rest] = b.split('\n'); const f = {}; for (const l of rest) { const m = /^- \*\*([^:*]+):\*\*\s*(.*)$/.exec(l); if (m) f[m[1].toLowerCase()] = m[2]; } return { id: head.split(' ')[0], title: head.replace(/^GM-\d+\s*/, ''), ...f }; });
const ledger = rows(section(read(join(SRC, 'RULES-MATRIX.md')), 'Map data verification ledger'), /^\|\s*[a-z]{2,3} /).map(([map, plants, market, links, regions, start, exceptions]) => ({ map, plants, market, links, regions, start, exceptions }));
const jr = (f) => (existsSync(f) ? JSON.parse(read(f)) : null);
const perf = jr(join(SRC, 'tests/out/gm-perf-report.json'));
const stg = jr(join(REPO, '.stage/staging-info.json'));
const data = {
  generatedAt: new Date().toISOString(),
  build: { current: bld(join(SRC, 'version15.js')), note: (/GM2_NOTE = '([^']*)'/.exec(read(join(SRC, 'version15.js'))) || [])[1] || '', staging: stg ? stg.build : null, stagingInfo: stg, liveUrl: 'https://pups-flatus-png.github.io/hochspannung/gm2-src/version15.js', stagingUrl: 'https://pups-flatus-png.github.io/hochspannung-staging/version15.js' },
  git: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), head: git('rev-parse', '--short', 'HEAD'), aheadOfOriginMain: +git('rev-list', '--count', 'origin/main..HEAD') || 0, modified: status.filter((l) => !l.startsWith('??')).length, untracked: status.filter((l) => l.startsWith('??')).length, recent: git('log', '-12', '--format=%h|%ad|%s', '--date=short').split('\n').map((l) => l.split('|')) },
  tests: report, perf, openDecisions, ledger, backlog, decisions, lifecycle, releases, milestones, sprint: expand(sprint), nextSprint: expand(nextSprint), deps, protos, pages,
};
mkdirSync(join(SRC, 'mission-control'), { recursive: true });
writeFileSync(join(SRC, 'mission-control/data.json'), JSON.stringify(data));
console.log(`mission-control/data.json: ${backlog.length} backlog rows, ${decisions.length} decisions, ${protos.length} prototypes, ${pages.length} pages, ${milestones.length} milestones, sprint ${data.sprint.length} tasks`);
