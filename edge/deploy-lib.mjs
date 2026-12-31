// تجهيز الكود للنشر: نسخة الريبو + ثوابت المشروع من الكود الشغال + golden.gs في الآخر.
// مستخدمة من edge/deploy.mjs. مفيهاش أي اتصال ولا أسرار.
export const NAMES = ['APP_NAME', 'SHEET_ID', 'PORTAL_URL', 'AUTH_SECRET'], MARK = '//   v6.2 (اختبار)';
const line = (n) => new RegExp('^var ' + n + " = '[^'\\n]*';", 'mg'), HEAD = '// ======================================================================\n';
export async function sha256(s) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join(''); }
export function buildBody(src, live) {
  live = String(live);
  for (const n of NAMES) { const a = src.match(line(n)), b = live.match(line(n)); if (!a || a.length !== 1 || !b || b.length !== 1) throw new Error('الثابت مش موجود مرة واحدة: ' + n); src = src.replace(line(n), () => b[0]); }
  const i = live.indexOf(MARK); if (i < 0) throw new Error('golden مش موجود في الكود الشغال');
  const body = src.replace(/\s+$/, '') + '\n\n' + HEAD + live.slice(i);
  if (body.includes('__AUTH_' + 'SECRET__') || body.includes('__SHEET_' + 'ID__')) throw new Error('فيه علامة ما اتبدّلتش بقيمتها');
  const names = {}; for (const m of body.matchAll(/^function (\w+)\s*\(/gm)) { if (names[m[1]]) throw new Error('دالة متكررة: ' + m[1]); names[m[1]] = 1; }
  new Function(body); return body;   // الكود بيتقري من غير خطأ كتابة
}
