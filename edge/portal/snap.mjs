// نسخة البيانات في ذاكرة السيرفر (v8.3). بعد أي حفظ بيتقري اللي اتغيّر بس (ver أكبر من نسختنا)، مش كل الجداول.
// snap = { version, n, base: { تاب: [[r, data], …] مترتبة بـ r } }
export function fullSnap(version, rows) {
  const base = {}; for (const x of rows) (base[x.tab] ||= []).push([x.r, x.data]);
  return { version, n: rows.length, base };
}
// rows = الصفوف اللي ver بتاعها أكبر من snap.version، dels = الممسوح بعدها، n = عدد الصفوف كلها دلوقتي في القاعدة.
// بترجّع نسخة جديدة من غير ما تلمس القديمة (طلب تاني ممكن يكون شغال عليها)، أو null لو العدد ما ظبطش = حمّل كله من الأول.
export function deltaSnap(snap, version, rows, dels, n) {
  const base = { ...snap.base }, mine = {};
  const tab = (t) => mine[t] ||= new Map(base[t] || []);
  for (const d of dels) tab(d.tab).delete(d.r);
  for (const x of rows) tab(x.tab).set(x.r, x.data);   // الممسوح اللي اترجّع تاني بيبقى هنا
  for (const t in mine) { const l = [...mine[t]].sort((a, b) => a[0] - b[0]); if (l.length) base[t] = l; else delete base[t]; }
  let c = 0; for (const t in base) c += base[t].length;
  return c === n ? { version, n, base } : null;
}
// الخطأ ده رسالة عادية للمستخدم («اختار التاريخ») ولا مشكلة في السيستم؟
export function errKind(e) {
  const n = e && e.name || '', m = String(e && e.message || e);
  if (n === 'PostgresError' || /^(CONNECT|CONNECTION|ECONN)/.test(String(e && e.code || ''))) return 'db';
  if (m.includes('السيستم مشغول')) return 'busy';
  if (/^(Type|Reference|Range|Syntax|Eval|URI)Error$/.test(n) || !/[\u0600-\u06FF]/.test(m)) return 'crash';
  return 'msg';
}
