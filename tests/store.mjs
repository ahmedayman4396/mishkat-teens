// اختبار استقبال الطلبات edge/portal/index.ts على Postgres حقيقي في الذاكرة (PGlite): قراية اللي اتغيّر بس، وحفظ ناس كتير مع بعض، وسجل الأخطاء.
//   npm i @electric-sql/pglite esbuild     وبعدين     node tests/store.mjs        (MODS=مسار لو متسطّبين في مكان تاني)
import fs from 'fs'; import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import { build, R } from './world.mjs'; import { CODE } from './lib.mjs'; import { errKind } from '../edge/portal/snap.mjs';
const req = createRequire(process.env.MODS || import.meta.url), { PGlite } = await import(pathToFileURL(req.resolve('@electric-sql/pglite'))), { transformSync } = req('esbuild'), F = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
let ok = 0; const bad = [], is = (n, c, m) => c ? ok++ : bad.push(n + '  ← ' + JSON.stringify(m ?? '').slice(0, 300));
const db = new PGlite(), Q = []; await db.exec(F('../edge/portal/setup.sql') + 'create trigger rows_bump after insert or delete or update on portal.rows for each statement execute function portal.bump_version(); create table portal.push_subs (id int); create table public.teens_sync_runs (finished_at timestamptz, status text);');
const { b, cls } = (() => { const w = build({ groups: 4, kids: 8, weeks: 13 }), cls = w.__cls; delete w.__cls; return { b: w, cls }; })();
await db.query(`insert into portal.rows (tab, r, data) select x->>0, (x->>1)::int, x->2 from jsonb_array_elements($1::jsonb) x`, [JSON.stringify(Object.entries(b).flatMap(([t, l]) => l.map(([r, d]) => [t, r, d])))]);
await db.query('insert into portal.code (body, sha) values ($1, $2)', [fs.readFileSync(CODE, 'utf8'), 'a']);
await db.exec(F('../edge/portal/setup-v83.sql')); await db.exec(F('../edge/portal/setup-v83.sql'));   // على بيانات موجودة، ومرتين
// بديل postgres.js على PGlite
const J = Symbol('j'), runner = (c) => { const f = (s, ...v) => { const t = s.reduce((a, x, i) => a + (i ? '$' + i + (v[i - 1] && v[i - 1][J] ? '::jsonb' : '') : '') + x, ''); Q.push(t.replace(/\s+/g, ' ').trim()); return c.query(t, v.map((x) => x && x[J] ? JSON.stringify(x.v) : x)).then((r) => r.rows); }; f.json = (v) => ({ [J]: 1, v }); return f; };
const sql = runner(db); sql.begin = (o, fn) => db.transaction(async (tx) => { await tx.exec('set transaction ' + o); return await (fn || o)(runner(tx)); });
let handler; globalThis.Deno = { env: { get: () => 'x' }, serve: (h) => { handler = h; } }; globalThis.__sql = () => sql;
const src = transformSync(F('../edge/portal/index.ts'), { loader: 'ts', format: 'esm' }).code.replace("import postgres from \"npm:postgres@3.4.5\";", 'const postgres = globalThis.__sql;').replace(/from "\.\/(runtime|snap)\.mjs"/g, (_, n) => `from ${JSON.stringify(new URL(`../edge/portal/${n}.mjs`, import.meta.url).href)}`);
const boot = async () => { await import('data:text/javascript;base64,' + Buffer.from(src + '\n//' + Math.random()).toString('base64')); return handler; };   // كل مرة = سيرفر جديد بذاكرته
const post = async (h, fn, args, ip = '1.1.1.1') => (await h(new Request('http://x', { method: 'POST', headers: { 'cf-connecting-ip': ip, 'user-agent': 'test' }, body: JSON.stringify({ fn, args }) }))).json();
const A = await boot(), B = await boot(), full = async (fn, args) => post(await boot(), fn, args), v = async () => Number((await db.query('select version v from portal.meta')).rows[0].v);
is('__ping', (await post(A, '__ping')).ok); await post(B, '__ping');
// 1) كل حفظ على A لازم B يشوفه، وبالتحميل الجزئي بس
const coach = cls[0].coach, ks = cls[0].ks, screens = [['followHome', [R.admin]], ['followClass', [R.admin, cls[0].name]], ['adminData', [R.admin]], ['studentReport', [R.admin, ks[0]]], ['meetHome', [R.admin, 'all']], ['absenceWatch', [R.admin]]];
const same = async (t) => { for (const [f, a] of screens) { const x = await post(B, f, a), y = await full(f, a); is(t + ' / ' + f, x.ok && JSON.stringify(x.data) === JSON.stringify(y.data), x.error || y.error || 'مختلف'); } };
let r = await post(A, 'meetSave', [R.admin, { date: '2026-12-10', kind: 'تدريب', title: 'أ', mode: 'حضور', hours: 2, branch: 'OCT', rows: [{ coach, att: 'حضر' }] }]); is('حفظ', r.ok, r.error); await same('بعد إضافة');
r = await post(B, 'renameStudent', [R.admin, cls[0].name, ks[0], 'اسم جديد']); is('تعديل', r.ok, r.error); r = await post(A, 'adminSetActive', [R.admin, cls[1].coach, false]); is('تعديل خانة', r.ok, r.error); await same('بعد تعديل');
await db.query(`delete from portal.rows where tab = 'سجل_التقييمات' and r in (select r from portal.rows where tab = 'سجل_التقييمات' order by r limit 5)`); await same('بعد مسح من SQL');
await db.query(`with d as (delete from portal.rows where tab = 'حضور_المربين' returning *) select 1`); await db.query(`insert into portal.rows (tab, r, data) select 'سجل_التقييمات', 2, data from portal.rows where tab = 'سجل_التقييمات' limit 1`); await same('بعد مسح تاب كامل ورجوع صف');
let p = await post(B, '__ping'); is('B حمّل كله مرة واحدة بس', p.stat.full === 1 && p.stat.delta >= 4, p.stat);
await db.exec(`alter table portal.rows disable trigger rows_stamp; delete from portal.rows where tab = 'سجل_التقييمات' and r = 2; alter table portal.rows enable trigger rows_stamp;`); await same('مسح من غير تسجيل: لازم يحمّل كله'); p = await post(B, '__ping'); is('العدد كشف الفرق', p.stat.full === 2, p.stat);
// 2) 30 حفظ مع بعض على سيرفرين: كلهم لازم يتحفظوا، مرة واحدة لكل واحد
const v0 = await v(), all = await Promise.all(Array.from({ length: 30 }, (_, i) => post(i % 2 ? A : B, 'meetSave', [R.admin, { date: '2026-12-09', kind: 'تدريب', title: 'مع بعض ' + i, mode: 'حضور', hours: 1, branch: 'OCT', rows: [{ coach, att: 'حضر' }] }], '2.2.2.' + i)));
const n = (await db.query(`select count(*)::int n, count(distinct data->>'id')::int d from portal.rows where tab = 'اجتماعات_المربين' and data->>'title' like 'مع بعض%'`)).rows[0]; is('اللي اتقال له «اتحفظ» اتحفظ فعلًا', all.filter((x) => x.ok).length === n.n && n.n === n.d, [all.filter((x) => x.ok).length, n]);
console.log(`30 حفظ في نفس اللحظة: ${n.n} اتحفظوا، ${all.filter((x) => !x.ok).length} اتقال لهم «${(all.find((x) => !x.ok) || {}).error || ''}»`); is('معظمهم نجح', n.n >= 20, n); await same('بعد الزحمة'); is('الرقم زاد', await v() > v0);
// 3) سجل الأخطاء
const errs = async () => (await db.query('select * from portal.errors order by id')).rows; await db.exec('delete from portal.errors');
r = await post(A, 'meetSave', [R.admin, {}]); is('رفض عادي بنفس الرسالة', r.error === 'اختار تاريخ الاجتماع', r); await post(A, 'meetSave', [R.admin, {}]); let e = await errs(); is('اتسجل مرة بعدّاد', e.length === 1 && e[0].kind === 'msg' && e[0].n === 2 && e[0].name === 'الأدمن' && e[0].who.startsWith('~U') && !JSON.stringify(e).includes(R.admin), e);
await post(A, 'login', ['12345']); is('كود غلط ما بيتسجلش', (await errs()).length === 1);
await db.query(`update portal.code set body = body || $1, sha = 'b'`, ['\nAPI_FUNCS.boom = function (c) { need_(c); return null.x; };']);
r = await post(A, 'boom', [coach]); e = await errs(); is('عطل حقيقي: رسالة مفهومة للمستخدم والتفاصيل في السجل', !r.ok && /واتسجلت للأدمن/.test(r.error) && e.length === 2 && e[1].kind === 'crash' && e[1].fn === 'boom' && e[1].stack && e[1].name === 'هدى سالم', [r, e[1]]);
is('أنواع الأخطاء', errKind({ name: 'PostgresError', message: 'x' }) === 'db' && errKind(new TypeError('x')) === 'crash' && errKind(new Error('اختار')) === 'msg' && errKind(new Error('السيستم مشغول، جرّب تاني')) === 'busy');
r = await post(A, 'clientErr', [coach, { m: 'x is not a function', at: 'index.html:10:5', page: 'follow' }]); e = await errs(); is('خطأ من صفحة المربي', r.ok && e.some((x) => x.kind === 'client' && x.msg === 'x is not a function' && x.name === 'هدى سالم'), [r, e]);
r = await post(A, 'sysHealth', [R.admin]); is('صحة السيستم للأدمن', r.ok && r.data.errors.length >= 2 && r.data.size > 0 && r.data.rows > 500, r.error || r.data); is('لغير الأدمن لأ', !(await post(A, 'sysHealth', [coach])).ok); is('والمنسق لأ', !(await post(A, 'sysHealth', [R.coord])).ok);
is('من غير كود مفيش تسجيل من برا', !(await post(A, 'clientErr', ['', { m: 'spam' }])).ok && !(await errs()).some((x) => x.msg === 'spam'));
const g0 = await A(new Request('http://x')), j0 = await g0.json(); is('GET = فحص بس', g0.status === 200 && j0.ok && Object.keys(j0).sort().join() === 'ms,n,ok,stat,v', j0); is('طلب مكسور ما بيعملش عطل في السجل', (await A(new Request('http://x', { method: 'POST', body: 'xx' }))).status === 400 && !(await errs()).some((x) => x.kind === 'crash' && !x.name));
const reads = Q.filter((x) => /^select tab, r, data from portal\.rows order/.test(x)).length; console.log(`التحميل الكامل حصل ${reads} مرة (كل مرة سيرفر جديد)`);
console.log(bad.length ? '❌ ' + bad.join('\n❌ ') : '', `\n${ok} نجح، ${bad.length} فشل`); process.exit(bad.length ? 1 : 0);
