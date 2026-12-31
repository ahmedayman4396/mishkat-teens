// ======================================================================
//   🔔 إشعارات الموبايل (v8.0) — Edge Function: notify
//   من البوابة (بكود الدخول):  { a: 'key' | 'sub' | 'unsub' | 'test' | 'diag', code, sub | ep | s }
//   من pg_cron كل ساعة:        { a: 'run', key }  — المفتاح في vault بس
//   مين يوصله إيه وإمتى: pushDue_ في Code.gs. كل إشعار بيتبعت مرة واحدة (portal.push_log).
// ======================================================================
import postgres from 'npm:postgres@3.4.5';
import { compile, instantiate, makeStore } from '../portal/runtime.mjs';
import { digest, hourCairo, newKeys, okEndpoint, send, unb64u } from './push.mjs';

const ORIGIN = 'https://ahmedayman4396.github.io', CONTACT = ORIGIN + '/mishkat-teens/', FROM = 10, TO = 21, MAX_DEVICES = 5;
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3, idle_timeout: 20 });

let code: { sha: string; factory: ReturnType<typeof compile>; schema: string } | null = null;
// deno-lint-ignore no-explicit-any
async function app(): Promise<{ inner: (fn: string, arg: unknown, ip?: string) => any; name: string }> {
  const [h] = await sql`select sha from portal.code where id = 1`;
  if (!code || code.sha !== h.sha) { const [r] = await sql`select body, sha from portal.code where id = 1`, b = String(r.body); code = { sha: r.sha, factory: compile(b), schema: (b.match(/var SCHEMA = '([^']+)'/) || [])[1] || '' }; }
  const base: Record<string, [number, unknown][]> = {}; for (const x of await sql`select tab, r, data from portal.rows order by tab, r`) (base[x.tab] ||= []).push([x.r, x.data]);
  const c = code!, a = instantiate(c.factory, { store: makeStore(base), props: { schema: c.schema } });   // قراية بس: ops ما بتتكتبش
  const inner = a.evalIn('(function (fn, arg, ip) { CLIENT_IP_ = ip || ""; CACHE_ = {}; SC_GEN_ = null; SS_ = null; SB_CFG_ = null; ensureSchema_(); return { who: pushWho_, due: pushDue_ }[fn](arg); })');
  return { inner, name: a.appName };
}
async function keys(): Promise<{ pub: string; jwk: JsonWebKey }> {
  const get = async () => { const [r] = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'notify_vapid'`; return r && JSON.parse(r.s); };
  let k = await get(); if (k) return k;
  await sql.begin(async (tx) => { await tx`select pg_advisory_xact_lock(80800)`; const [r] = await tx`select 1 from vault.secrets where name = 'notify_vapid'`; if (!r) await tx`select vault.create_secret(${JSON.stringify(await newKeys())}, 'notify_vapid')`; });
  k = await get(); return k;
}
const names: Record<string, string> = {};
async function siteName() { return names.n ||= (await sql`select exists(select 1 from portal.rows where tab = 'الأقسام' and data->>'code' = 'teens') as t`)[0].t ? 'مشكاة Teens' : 'دار مشكاة'; }
// deno-lint-ignore no-explicit-any
async function push(s: any, msg: unknown) {
  let st = 0; try { st = await send(s, msg, await keys(), CONTACT); } catch (e) { console.log('push', (e as Error).message); }
  if (st === 404 || st === 410) await sql`delete from portal.push_subs where id = ${s.id}`;   // الاشتراك اتلغى من الموبايل
  else if (st >= 200 && st < 300) await sql`update portal.push_subs set last_ok = now(), fails = 0 where id = ${s.id}`;
  else { console.log('push status', st, new URL(s.endpoint).hostname); await sql`update portal.push_subs set fails = fails + 1 where id = ${s.id}`; await sql`delete from portal.push_subs where id = ${s.id} and fails >= 20`; }
  return st;
}
const log = async (who: string, ks: string[]) => { if (ks.length) await sql`insert into portal.push_log (who, k) select ${who}, x from unnest(${ks}::text[]) x on conflict do nothing`; };

// v8.3: ⚠️ عطل جديد في السيستم (portal.errors) = إشعار واحد للأدمن
// deno-lint-ignore no-explicit-any
async function bugs(subs: any[], name: string) {
  const e = await sql`select id, name from portal.errors where not told and kind in ('crash', 'db', 'client', 'busy') and at > now() - interval '2 days' order by id`; if (!e.length) return 0;
  const adm = new Set((await sql`select data->>'code' as c from portal.rows where tab = 'المستخدمين' and data->>'roles' like '%أدمن%' and coalesce(data->>'active', '') <> 'لا'`).map((r) => r.c)), who = [...new Set(e.map((x) => x.name).filter(Boolean))]; let ok = 0;
  for (const s of subs.filter((x) => adm.has(x.who))) { const st = await push(s, { t: `⚠️ ${name}: ${e.length === 1 ? 'مشكلة جديدة' : e.length + ' مشاكل جديدة'} في السيستم`, b: (who.length ? 'حصلت مع ' + who.slice(0, 3).join('، ') + (who.length > 3 ? ' وغيرهم' : '') + '. ' : '') + 'التفاصيل: ⚙️ الأدمن ← 🩺 صحة السيستم', g: 'bugs' }); if (st >= 200 && st < 300) ok++; }
  if (ok) await sql`update portal.errors set told = true where id = any(${e.map((x) => x.id)})`; return ok;
}

async function run(force = false) {   // force: للتجربة بالليل
  const [has] = await sql`select to_regclass('portal.errors') is not null as ok`;   // v8.4: القاعدة لسه من غير setup-v83.sql؟ الإشعارات شغالة، وسجل الأخطاء واقف
  if (has.ok) { await sql`delete from portal.dels where at < now() - interval '2 days'`; await sql`delete from portal.errors where at < now() - interval '60 days'`; }   // v8.3
  const h = hourCairo(Date.now()); if (!force && (h < FROM || h > TO)) return { quiet: true };
  const subs = await sql`select id, who, endpoint, p256dh, auth from portal.push_subs`; if (!subs.length) return { sent: 0 };
  const who = [...new Set(subs.map((s) => s.who as string))], due = (await app()).inner('due', who) as Record<string, { k: string; t: string; b: string; hot: number }[] | null>, name = await siteName(); let sent = 0;
  const bad = (due as Record<string, unknown>)['!']; if (bad && has.ok) await sql`select portal.log_error(${sql.json({ kind: 'crash', fn: 'notify', msg: String(bad) } as never)})`;   // حساب واحد فيه عطل: الباقي وصلهم، والعطل اتسجل
  for (const w of who) {
    const l = due[w]; if (l === null) { await sql`delete from portal.push_subs where who = ${w}`; continue; } if (!l.length) continue;
    const old = new Set((await sql`select k from portal.push_log where who = ${w} and k = any(${l.map((x) => x.k)})`).map((r) => r.k)), fresh = l.filter((x) => !old.has(x.k)); if (!fresh.length) continue;
    let ok = false; for (const m of digest(fresh, name)) for (const s of subs.filter((x) => x.who === w)) { const st = await push(s, m); if (st >= 200 && st < 300) { ok = true; sent++; } }
    if (ok) await log(w, fresh.map((x) => x.k));   // لو ولا جهاز وصله: نجرّب الساعة الجاية
  }
  await sql`delete from portal.push_log where at < now() - interval '90 days'`; return { sent, bugs: has.ok ? await bugs(subs, name) : 0 };
}

function ip(req: Request) { const cf = req.headers.get('cf-connecting-ip'); if (cf) return cf.trim(); const x = (req.headers.get('x-forwarded-for') || '').split(',').map((v) => v.trim()).filter(Boolean); return x[x.length - 1] || ''; }

Deno.serve(async (req) => {
  const h = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  let out: Record<string, unknown>, status = 200;
  try {
    const b = JSON.parse((await req.text()).slice(0, 6000));
    if (b.a === 'run') {
      const [r] = await sql`select decrypted_secret = ${String(b.key || '')} as ok from vault.decrypted_secrets where name = 'notify_cron'`;
      if (!r || !r.ok) { status = 403; throw new Error('no'); } out = { ok: true, data: await run(b.force === true) };
    } else {
      const who = String((await app()).inner('who', String(b.code || ''), ip(req)));   // بيرمي خطأ لو الكود غلط، وبنفس قفل المحاولات
      if (b.a === 'key') out = { ok: true, data: { key: (await keys()).pub } };
      else if (b.a === 'sub') {
        const s = b.sub || {}, k = s.keys || {}; if (!okEndpoint(s.endpoint)) throw new Error('المتصفح ده مش مدعوم'); if (unb64u(k.p256dh || '').length !== 65 || unb64u(k.auth || '').length !== 16) throw new Error('الاشتراك مش كامل، جرّب تاني');
        await sql`insert into portal.push_subs (who, endpoint, p256dh, auth) values (${who}, ${s.endpoint}, ${k.p256dh}, ${k.auth}) on conflict (endpoint) do update set who = excluded.who, p256dh = excluded.p256dh, auth = excluded.auth, fails = 0`;
        await sql`delete from portal.push_subs where who = ${who} and id not in (select id from portal.push_subs where who = ${who} order by id desc limit ${MAX_DEVICES})`;
        const now = (await app()).inner('due', [who])[who] || []; await log(who, now.map((x: { k: string }) => x.k));   // اللي ظاهر قدامه دلوقتي ما يتبعتش تاني
        out = { ok: true, data: {} };
      } else if (b.a === 'unsub') { await sql`delete from portal.push_subs where who = ${who} and endpoint = ${String(b.ep || '')}`; out = { ok: true, data: {} }; }
      else if (b.a === 'test') {
        const [s] = await sql`update portal.push_subs set tested = now() where who = ${who} and endpoint = ${String(b.ep || '')} and (tested is null or tested < now() - interval '15 seconds') returning *`;
        if (!s) throw new Error('استنى ثواني وجرّب تاني. لو فضلت كده، اقفل الإشعارات وفعّلها من جديد');
        const st = await push(s, { t: `🔔 ${await siteName()}`, b: 'الإشعارات شغالة على الموبايل ده ✅', g: 'test' }); if (st < 200 || st > 299) throw new Error('ما اتبعتش، اقفل الإشعارات وفعّلها من جديد'); out = { ok: true, data: {} };
      } else if (b.a === 'diag') { console.log('diag', String(b.s || '').replace(/[^\w: .-]/g, '').slice(0, 80)); out = { ok: true, data: {} };   // v8.2: التفعيل وقف فين، من غير أسامي
      } else throw new Error('طلب غير معروف');
    }
  } catch (e) { out = { ok: false, error: (e as Error)?.message || String(e) }; }
  return new Response(JSON.stringify(out), { status, headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
});
