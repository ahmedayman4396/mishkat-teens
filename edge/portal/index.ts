// ======================================================================
//   بوابة مشكاة على Supabase Edge — نفس كود Apps Script (Code.gs) بالظبط
//   الطلب: POST نص JSON { fn, args, tok } — نفس شكل doPost بتاع Apps Script
//   الرد: { ok, data, ms } أو { ok: false, error }
// ======================================================================
import postgres from 'npm:postgres@3.4.5';
import { compile, instantiate, makeStore } from './runtime.mjs';
import { deltaSnap, errKind, fullSnap } from './snap.mjs';

const ORIGINS = ['https://ahmedayman4396.github.io'];
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 4, idle_timeout: 20 });
// الكود نفسه متخزن في portal.code، وبيتحمّل من جديد لما يتغيّر (sha)
let code: { sha: string; factory: ReturnType<typeof compile>; schema: string } | null = null;
async function getCode(sha: string) {
  if (code && code.sha === sha) return code;
  const r = await sql`select body, sha from portal.code where id = 1`;
  const body = String(r[0].body);
  code = { sha: r[0].sha, factory: compile(body), schema: (body.match(/var SCHEMA = '([^']+)'/) || [])[1] || '' };
  return code;
}

// نسخة البيانات في ذاكرة السيرفر. v8.3: بعد أي حفظ بنقرا اللي اتغيّر بس (snap.mjs)، ولو العدد ما ظبطش بنحمّل كله
type Snap = { version: number; n: number; base: Record<string, [number, unknown][]> };
let snap: Snap | null = null;
let loading: Promise<Snap> | null = null;
const STAT = { full: 0, delta: 0, hit: 0, rows: 0 };
// v8.4: لو setup-v83.sql لسه ما اتشغلش على القاعدة دي: السيستم شغال عادي، بس بيحمّل كل البيانات بعد كل حفظ وسجل الأخطاء واقف. بنسأل تاني كل 10 دقايق
let v83 = false, v83At = 0;
async function hasV83() {
  if (v83 || Date.now() - v83At < 600000) return v83;
  const [x] = await sql`select to_regclass('portal.errors') is not null and to_regclass('portal.dels') is not null and exists (select 1 from information_schema.columns where table_schema = 'portal' and table_name = 'rows' and column_name = 'ver') as ok`;
  v83At = Date.now(); if (x.ok && !v83) snap = null; return v83 = x.ok;
}

async function heads(): Promise<{ v: number; sha: string }> {
  const r = await sql`select (select version from portal.meta where id = 1) as v, (select sha from portal.code where id = 1) as sha`;
  return { v: Number(r[0].v), sha: r[0].sha };
}
async function loadSnap(old: Snap | null): Promise<Snap> {
  if (!await hasV83() || !snap) old = null;
  return await sql.begin('isolation level repeatable read read only', async (tx) => {
    const v = Number((await tx`select version from portal.meta where id = 1`)[0].version);
    if (old && old.version <= v) {
      if (old.version === v) return old;
      const rows = await tx`select tab, r, data from portal.rows where ver > ${old.version}`, dels = await tx`select tab, r from portal.dels where ver > ${old.version}`, [c] = await tx`select count(*)::int as n from portal.rows`;
      const s = deltaSnap(old, v, rows, dels, c.n); if (s) { STAT.delta++; STAT.rows += rows.length; return s as Snap; }
      console.log('delta mismatch', old.version, v);
    }
    STAT.full++; return fullSnap(v, await tx`select tab, r, data from portal.rows order by tab, r`) as Snap;
  }) as Snap;
}
async function getSnap(v: number | null): Promise<Snap> {
  if (snap && v !== null && v === snap.version) { STAT.hit++; return snap; }
  if (!loading) loading = loadSnap(snap).then((s) => { snap = s; loading = null; return s; }, (e) => { loading = null; throw e; });
  const s = await loading;
  if (v !== null && s.version < v) return await getSnap(v);   // التحميل بدأ قبل آخر حفظ
  return s;
}

// v8.3: سجل الأخطاء (portal.errors). «msg» = السيستم رفض وقال السبب، والباقي مشاكل حقيقية بتوصل للأدمن. مفيش بيانات من الطلب نفسه بتتسجل.
let budget = 40, budgetAt = 0;
async function logErr(o: Record<string, unknown>) {
  const now = Date.now(); if (now - budgetAt > 60000) { budget = 40; budgetAt = now; } if (budget-- <= 0) return;
  try { if (!await hasV83()) return; await sql`select portal.log_error(${sql.json(o as never)})`; } catch (e) { console.log('log_error', (e as Error).message); }
}
const cut = (v: unknown, n: number) => String(v ?? '').slice(0, n);
// deno-lint-ignore no-explicit-any
function whoIs(app: any, code: unknown): { who: string; name: string; role: string } {
  try { return app.evalIn('(function (c) { CACHE_ = {}; var u = userByCode_(c); return u ? { who: "~U" + u._r, name: u.name, role: u.roles.join("، ") } : null; })')(code) || { who: '', name: '', role: '' }; } catch { return { who: '', name: '', role: '' }; }
}
// «🩺 صحة السيستم»: الأرقام اللي في القاعدة نفسها. الصلاحية (أدمن بس) اتأكدت في Code.gs قبل ما نوصل هنا
async function health() {
  const [d] = await sql`select pg_database_size(current_database())::bigint as size, (select count(*)::int from portal.rows) as rows, (select updated_at from portal.code where id = 1) as code_at, (select count(*)::int from portal.push_subs) as devices`;
  const ok = await hasV83(), errors = !ok ? [] : await sql`select id, at, first, n, kind, fn, msg, stack, name, role, page, ua, ms from portal.errors where at > now() - interval '14 days' order by (kind = 'msg'), at desc limit 60`;
  const days = !ok ? [] : await sql`select kind, coalesce(sum(n) filter (where at > now() - interval '1 day'), 0)::int as d1, coalesce(sum(n) filter (where at > now() - interval '7 days'), 0)::int as d7 from portal.errors where at > now() - interval '7 days' group by kind`;
  let backup: Date | null = null, push: Date | null = null;
  const [t] = await sql`select to_regclass('public.teens_sync_runs') is not null as teens`;
  const [b] = t.teens ? await sql`select max(finished_at) as at from public.teens_sync_runs where status = 'ok'` : await sql`select max(finished_at) as at from public.dar_sync_runs where status = 'ok'`; backup = b.at;
  try { const [p] = await sql`select max(end_time) as at from cron.job_run_details where status = 'succeeded'`; push = p.at; } catch { /* من غير cron */ }
  const nights = await hasNightly() ? await sql`select day::text as day, n, at from portal.nightly order by day desc limit 45` : [];
  return { log: ok, nights, size: Number(d.size), rows: d.rows, codeAt: d.code_at, devices: d.devices, errors, days, backup, push };
}

// v8.4: النسخ الليلية (setup-v84.sql). كل البيانات في صف واحد مضغوط
let v84 = false;
async function hasNightly() { if (v84) return true; const [x] = await sql`select to_regclass('portal.nightly') is not null as ok`; return v84 = x.ok; }
async function nightRows(factory: ReturnType<typeof compile>, schema: string, day: string, name: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !await hasNightly()) throw new Error('النسخة دي مش موجودة');
  const [b] = await sql`select body from portal.nightly where day = ${day}::date`; if (!b) throw new Error('النسخة دي مش موجودة');
  const base: Record<string, [number, unknown][]> = {}; for (const [t, r, d] of JSON.parse(b.body)) (base[t] ||= []).push([r, d]);
  return instantiate(factory, { store: makeStore(base), props: { schema } }).evalIn('(function (n) { CACHE_ = {}; return swapDeep_(exportRows_(n), codeMaps_().out); })')(name);
}

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Vary': 'Origin',
  };
}

// v7.1: عنوان الشبكة — علشان قفل المحاولات الغلط يبقى على اللي بيخمّن بس.
// آخر قيمة في x-forwarded-for هي اللي بتتكتب من شبكة Supabase، واللي قبلها ممكن تتزوّر.
function clientIp(req: Request) {
  const cf = req.headers.get('cf-connecting-ip'); if (cf) return cf.trim();
  const x = (req.headers.get('x-forwarded-for') || '').split(',').map((v) => v.trim()).filter(Boolean);
  return x[x.length - 1] || '';
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const t0 = Date.now();
  let out: Record<string, unknown>;
  // deno-lint-ignore no-explicit-any
  let body: any = {}, app: any = null;
  try {
    if (req.method === 'GET') body = { fn: '__ping' };   // فتح اللينك في المتصفح = «السيرفر شغال»، من غير أي بيانات
    else { try { body = JSON.parse(await req.text()); } catch { body = null; } }
    if (!body || typeof body !== 'object') return new Response('{"ok":false,"error":"طلب غير معروف"}', { status: 400, headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
    if (body.fn === '__ping') { const hd = await heads(), s = await getSnap(hd.v); return new Response(JSON.stringify({ ok: true, v: s.version, n: s.n, stat: STAT, ms: Date.now() - t0 }), { headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } }); }
    let tries = 0;
    while (true) {
      const hd = await heads();
      const c = await getCode(hd.sha);
      const s = await getSnap(tries > 0 ? null : hd.v);
      const store = makeStore(s.base);
      app = instantiate(c.factory, { store, props: { schema: c.schema } });
      const data = app.call(body.fn, body.args || [], body.tok || '', clientIp(req));
      if (store.ops.length) {
        const r = await sql`select public.portal_apply(${s.version}, ${sql.json(store.ops)}) as v`;
        const nv = Number(r[0].v);
        if (nv === -1) {   // حد تاني كتب في نفس اللحظة: نعيد الطلب على البيانات الجديدة
          if (++tries >= 8) throw new Error('السيستم مشغول، جرّب تاني');
          await new Promise((ok) => setTimeout(ok, 40 * tries + Math.random() * 120));   // v8.3: فرق بسيط علشان الاتنين ما يخبطوش في بعض تاني
          continue;
        }
      }
      if (body.fn === 'exportAll' && (body.args || [])[2] && data.name) data.rows = await nightRows(c.factory, c.schema, String(body.args[2]), String(data.name));   // الصلاحية (أدمن) اتأكدت في app.call
      if (body.fn === 'sysHealth') Object.assign(data, await health());
      if (body.fn === 'clientErr') { const x = (body.args || [])[1] || {}; await logErr({ kind: 'client', fn: cut(x.fn, 60), msg: cut(x.m, 300), stack: cut(x.at, 600), page: cut(x.page, 60), ua: cut(req.headers.get('user-agent'), 180), ...whoIs(app, (body.args || [])[0]) }); }
      const ms = Date.now() - t0;
      if (ms > 5000) await logErr({ kind: 'slow', fn: cut(body.fn, 60), msg: 'الطلب أخد وقت طويل', ms, ...whoIs(app, (body.args || [])[0]) });
      out = { ok: true, data, ms, edge: true };
      break;
    }
  } catch (err) {
    const e = err as Error, kind = errKind(e); let msg = e?.message || String(err);
    const w = app ? whoIs(app, (body.args || [])[0]) : { who: '', name: '', role: '' };
    if (kind !== 'msg' || w.who) await logErr({ kind, fn: cut(body.fn, 60), msg: cut(msg, 300), stack: kind === 'msg' ? '' : cut(e?.stack, 900), ua: cut(req.headers.get('user-agent'), 180), ms: Date.now() - t0, ...w });
    if (kind === 'crash' || kind === 'db') msg = 'حصلت مشكلة عندنا واتسجلت للأدمن. جرّب تاني بعد شوية';
    out = { ok: false, error: msg };
  }
  return new Response(JSON.stringify(out), { headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
});
