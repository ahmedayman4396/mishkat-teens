// بوابة تجربة على جهازك ببيانات وهمية:  node tests/server.mjs [الموقف] [المنفذ]   ← وبعدين افتح http://localhost:8200
//   open = الترم الأول شغال • closed = اتقفل • term2 = الثاني بدأ • ramadan = الثاني ومعاه برنامج رمضان • program = نفسه باسم «البرنامج الشتوي» (المانيوال)
//   GS=ملف Code.gs قديم  ← نفس الواجهة على سيرفر قديم (علشان نتأكد إن الواجهة الجديدة ما بتوقعش قبل ما السيرفر يتحدّث)
//   help = تينز في نص الترم وفيها أمثلة لكل حاجة (المانيوال والتدريب) • help-dar = دار والأونلاين زيها (افتح ?site=dar) • hr = حضور المربين (افتح /hr.html)
// الأكواد: admin 99999999 • منسق 60606060 • مربي 70010001 • جودة 90000003 • HR 90000010 • فرونت 90000009 (الباقي في tests/world.mjs)
// /reset بيرجّع البيانات زي الأول • /reset?scene=record&now=2027-02-19T20:30:00%2B02:00 = موقف وتاريخ تاني (لصور المانيوال)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { build } from './world.mjs'; import { load, call } from './lib.mjs'; import { term2, ramadan, record } from './scenes.mjs'; import { helpTeens, helpDar, healthSample, SCENES } from './world-help.mjs'; import { hrApp, NOW_HR } from './world-hr.mjs';
const [, , mode = 'open', port = '8200'] = process.argv, app = load(process.env.GS), ROOT = new URL('..', import.meta.url).pathname;
function make() {
  if (mode === 'hr') return [{}, NOW_HR];
  if (mode === 'help' || mode === 'help-dar') { const w = (mode === 'help' ? helpTeens : helpDar)(app); return [w.b, w.now, w]; }
  const START = { open: '2026-12-10T20:00:00+02:00', closed: '2026-12-30T22:00:00+02:00', term2: '2027-01-16T20:00:00+02:00', ramadan: '2027-02-14T20:00:00+02:00', program: '2027-02-14T20:00:00+02:00' }[mode], b = build({ groups: 4, kids: 8, weeks: 13 }), cls = b.__cls; delete b.__cls;
  if (mode !== 'open') b['الترمات'].find((e) => e[1].code === 'T26-1')[1].status = 'مقفول';
  if (mode === 'term2' || mode === 'ramadan' || mode === 'program') { const t = term2(app, b, cls);
    if (mode !== 'term2') { const r = ramadan(app, b, cls, undefined, mode === 'program' ? 'البرنامج الشتوي' : undefined); for (const [d, n] of [['02-08', 1], ['02-10', 2]]) record(app, b, `2027-${d}T22:00:00+02:00`, 'coach', r.oct, n, (i) => i === 0 ? { att: 'غائب' } : { k: .7 + i * .06 }); for (const [d, n] of [['01-16', 1], ['01-23', 2], ['01-30', 3], ['02-06', 4]]) record(app, b, `2027-${d}T21:00:00+02:00`, 'coach', t.oct, n, (i) => ({ k: .6 + i * .05 })); } }
  return [b, START];
}
const [w0, START, info = {}] = make(), SNAP = JSON.stringify(w0), log = []; let world = w0, T0 = Date.now(), B0 = Date.parse(START); const hr = mode === 'hr' ? hrApp(() => B0 + Date.now() - T0) : null;
const json = (r, o) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); };
http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (hr && q.method === 'POST') { let d = ''; q.on('data', (x) => d += x); q.on('end', () => { r.setHeader('content-type', 'application/json'); r.end(hr.post(d)); }); return; }
  if (u.pathname === '/reset') { if (hr) hr.reset(); world = JSON.parse(SNAP); T0 = Date.now(); B0 = Date.parse(u.searchParams.get('now') || START); const f = (SCENES[mode] || {})[u.searchParams.get('scene')]; if (f) f(app, { ...info, b: world }); return json(r, { ok: true, now: B0, scene: !!f }); }
  if (q.method === 'POST') { let d = ''; q.on('data', (x) => d += x); q.on('end', () => { let o; const j = JSON.parse(d); try { o = { ok: true, data: call(app, world, j.fn, j.args || [], B0 + Date.now() - T0).d, ms: 1 }; if (j.fn === 'sysHealth') Object.assign(o.data, healthSample(B0 + Date.now() - T0)); } catch (e) { o = { ok: false, error: e.message }; } log.push([j.fn, o.ok, o.error || '']); json(r, o); }); return; }
  if (u.pathname === '/hr.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(ROOT + 'hr.html', 'utf8').replace(/const API_URL = '[^']+'/, "const API_URL = '/hr'")); return; }
  if (u.pathname === '/training.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(ROOT + 'training.html', 'utf8').replace(/'https:\/\/[^']+\/portal'/g, "'/api'")); return; }
  if (u.pathname === '/help.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(ROOT + 'help.html', 'utf8').replace(/(teens|dar): 'https:\/\/[^']+'/g, "$1: '/api'").replace(/hr: 'https:\/\/[^']+'/, "hr: '/hr'")); return; }
  if (u.pathname === '/log') return json(r, log.splice(0));
  if (u.pathname === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(ROOT + 'index.html', 'utf8').replace(/api: 'https:\/\/[^']+'/g, "api: '/api'")); return; }
  const f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname)).replace(/^(\.\.[/\\])+/, '')), T = { svg: 'image/svg+xml', html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', mp4: 'video/mp4', gs: 'text/plain; charset=utf-8', webp: 'image/webp', png: 'image/png' }[f.split('.').pop()];
  if (T && f.startsWith(ROOT) && fs.existsSync(f)) { r.setHeader('content-type', T); r.end(fs.readFileSync(f)); return; } r.statusCode = 404; r.end();
}).listen(+port, () => console.log(`http://localhost:${port}/${mode === 'help-dar' ? '?site=dar' : mode === 'hr' ? 'hr.html' : ''}  (${mode}، التاريخ ${START.slice(0, 10)})`));
