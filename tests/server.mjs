// بوابة تجربة على جهازك ببيانات وهمية:  node tests/server.mjs [open|closed|term2] [المنفذ]   ← وبعدين افتح http://localhost:8200
// الأكواد: admin 99999999 • منسق 60606060 • مربي 70010001 • جودة 90000003 • HR 90000010 • فرونت 90000009 (الباقي في tests/world.mjs)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { build, R } from './world.mjs'; import { load, call } from './lib.mjs';
const [, , mode = 'open', port = '8200'] = process.argv; const app = load(), ROOT = new URL('..', import.meta.url).pathname;
const START = { open: '2026-12-10T20:00:00+02:00', closed: '2026-12-30T22:00:00+02:00', term2: '2027-01-16T20:00:00+02:00' }[mode];
const world = build({ groups: 4, kids: 8, weeks: 13 }), cls = world.__cls; delete world.__cls;
if (mode !== 'open') world['الترمات'].find((e) => e[1].code === 'T26-1')[1].status = 'مقفول';
if (mode === 'term2') { const T = '2027-01-06T12:00:00+02:00', go = (f, ...a) => call(app, world, f, [R.coord, ...a], T).d; const lv = go('deskHome', 'T27-1').levels, s = go('slotSave', { term: 'T27-1', branch: 'OCT', level: lv[0], day: 'الخميس', slot: '5:00', gender: 'بنات', capacity: 10, count: 1 }), o = go('slotOpen', s.id, { coach: R.coach }); go('carrySave', 'T27-1', o.cls, cls[0].ks.slice(0, 5)); }
const T0 = Date.now(), B0 = Date.parse(START), log = [];
http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { let d = ''; q.on('data', (x) => d += x); q.on('end', () => { let o; const j = JSON.parse(d); try { o = { ok: true, data: call(app, world, j.fn, j.args || [], B0 + Date.now() - T0).d, ms: 1 }; } catch (e) { o = { ok: false, error: e.message }; } log.push([j.fn, o.ok, o.error || '']); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); }); return; }
  if (u.pathname === '/log') { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(log.splice(0))); return; }
  if (u.pathname === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(ROOT + 'index.html', 'utf8').replace(/api: 'https:\/\/[^']+'/g, "api: '/api'")); return; }
  const f = path.join(ROOT, path.basename(u.pathname)); if (/\.(svg|png|html)$/.test(f) && fs.existsSync(f)) { r.setHeader('content-type', f.endsWith('svg') ? 'image/svg+xml' : 'application/octet-stream'); r.end(fs.readFileSync(f)); return; } r.statusCode = 404; r.end();
}).listen(+port, () => console.log(`http://localhost:${port}  (${mode}، التاريخ ${START.slice(0, 10)})`));
