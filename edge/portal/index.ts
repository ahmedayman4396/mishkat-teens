// ======================================================================
//   بوابة مشكاة على Supabase Edge — نفس كود Apps Script (Code.gs) بالظبط
//   الطلب: POST نص JSON { fn, args, tok } — نفس شكل doPost بتاع Apps Script
//   الرد: { ok, data, ms } أو { ok: false, error }
// ======================================================================
import postgres from 'npm:postgres@3.4.5';
import { compile, instantiate, makeStore } from './runtime.mjs';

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

// نسخة البيانات في ذاكرة السيرفر: بتتحدّث لما رقم النسخة يتغيّر
let snap: { version: number; base: Record<string, [number, unknown][]> } | null = null;
let loading: Promise<typeof snap> | null = null;

async function heads(): Promise<{ v: number; sha: string }> {
  const r = await sql`select (select version from portal.meta where id = 1) as v, (select sha from portal.code where id = 1) as sha`;
  return { v: Number(r[0].v), sha: r[0].sha };
}
async function loadSnap() {
  return await sql.begin('isolation level repeatable read read only', async (tx) => {
    const v = await tx`select version from portal.meta where id = 1`;
    const rows = await tx`select tab, r, data from portal.rows order by tab, r`;
    const base: Record<string, [number, unknown][]> = {};
    for (const x of rows) (base[x.tab] ||= []).push([x.r, x.data]);
    return { version: Number(v[0].version), base };
  });
}
async function getSnap(v: number | null) {
  if (snap && v !== null && v === snap.version) return snap;
  if (!loading) loading = loadSnap().then((s) => { snap = s; loading = null; return s; }, (e) => { loading = null; throw e; });
  return await loading;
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
  try {
    const body = JSON.parse(await req.text());
    let tries = 0;
    while (true) {
      const hd = await heads();
      const c = await getCode(hd.sha);
      const s = await getSnap(tries > 0 ? null : hd.v);
      const store = makeStore(s.base);
      const app = instantiate(c.factory, { store, props: { schema: c.schema } });
      const data = app.call(body.fn, body.args || [], body.tok || '', clientIp(req));
      if (store.ops.length) {
        const r = await sql`select public.portal_apply(${s.version}, ${sql.json(store.ops)}) as v`;
        const nv = Number(r[0].v);
        if (nv === -1) {   // حد تاني كتب في نفس اللحظة: نعيد الطلب على البيانات الجديدة
          if (++tries >= 4) throw new Error('السيستم مشغول، جرّب تاني');
          continue;
        }
      }
      out = { ok: true, data, ms: Date.now() - t0, edge: true };
      break;
    }
  } catch (err) {
    out = { ok: false, error: (err as Error)?.message || String(err) };
  }
  return new Response(JSON.stringify(out), { headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
});
