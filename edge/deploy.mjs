// نشر edge/Code.gs على مشروع Supabase واحد، بأمر واحد:
//   npm i postgres
//   DB='postgresql://…' node edge/deploy.mjs            تجربة من غير كتابة: بيقول هيتغيّر إيه
//   DB='postgresql://…' node edge/deploy.mjs --go       نسخة احتياطية في bak ثم النشر
//   DB='postgresql://…' node edge/deploy.mjs --back bak.code_before_…      رجوع لنسخة قديمة
// DB = Connection string من Supabase ← Connect. سرّ: ما يتكتبش في ملف ولا في الريبو.
// كل مشروع لوحده: تينز الأول، جرّبه، وبعده دار.
import fs from 'fs'; import { execFileSync } from 'child_process'; import { buildBody, sha256 } from './deploy-lib.mjs';
const { default: postgres } = await import('postgres'), DB = process.env.DB, back = process.argv.indexOf('--back') + 1, go = process.argv.includes('--go');
if (!DB) { console.error('محتاج DB'); process.exit(1); } const sql = postgres(DB, { prepare: false, max: 1 });
try {
  const [cur] = await sql`select body, sha from portal.code where id = 1`;
  if (back) { const t = process.argv[back]; if (!/^bak\.code_[a-z0-9_]+$/.test(t || '')) throw new Error('اسم النسخة غلط'); const [o] = await sql.unsafe(`select body, sha from ${t} where id = 1`);
    await sql`update portal.code set body = ${o.body}, sha = ${o.sha} where id = 1`; console.log('رجع لـ', t, o.sha.slice(0, 12)); }
  else {
    execFileSync(process.execPath, [new URL('../tests/run.mjs', import.meta.url).pathname], { stdio: 'inherit' });
    const body = buildBody(fs.readFileSync(new URL('./Code.gs', import.meta.url), 'utf8'), cur.body), sha = await sha256(body);
    console.log('الشغال :', cur.sha.slice(0, 12), cur.body.length, 'حرف\nالجديد :', sha.slice(0, 12), body.length, 'حرف');
    if (sha === cur.sha) console.log('مفيش تغيير.');
    else if (!go) console.log('دي تجربة. للنشر الفعلي ضيف --go');
    else { const t = 'code_' + new Date().toISOString().slice(0, 16).replace(/\D/g, '');
      await sql.begin(async (tx) => { await tx.unsafe(`create schema if not exists bak; create table bak.${t} as select * from portal.code; alter table bak.${t} enable row level security;`); const r = await tx`update portal.code set body = ${body}, sha = ${sha} where id = 1 and sha = ${cur.sha} returning id`; if (r.length !== 1) throw new Error('حد نشر في نفس اللحظة'); });
      console.log('اتنشر ✅  للرجوع: --back bak.' + t); } }
} finally { await sql.end(); }
