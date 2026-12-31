// تطبيق حضور المربين (HR) ببيانات وهمية: بيشغّل apps-script/hr-attendance/Code.gs على شيت صغير في الذاكرة
//   node tests/server.mjs hr 8203   ← افتح /hr.html   (الأكواد: أدمن 99999999 • منسقة أكتوبر 60606060 • HR 90000010 • مدير 90000001)
import fs from 'fs'; import vm from 'vm';
process.env.TZ = 'Africa/Cairo';
export const NOW_HR = '2027-03-04T20:30:00+02:00';
const CODE = new URL('../apps-script/hr-attendance/Code.gs', import.meta.url), blank = (v) => v === '' || v === null || v === undefined;
class Sheet {
  constructor(name, rows = []) { this.name = name; this.rows = rows; }
  getName() { return this.name; } getMaxColumns() { return 40; } getLastRow() { for (let i = this.rows.length; i > 0; i--) if (this.rows[i - 1].some((v) => !blank(v))) return i; return 0; }
  getLastColumn() { return this.rows.reduce((m, r) => { for (let i = r.length; i > m; i--) if (!blank(r[i - 1])) return i; return m; }, 0); }
  setRightToLeft() { return this; } setFrozenRows() { return this; } autoResizeColumns() { return this; } deleteRow(n) { this.rows.splice(n - 1, 1); } insertColumnsAfter() {} clear() { this.rows = []; }
  getRange(r, c, nr = 1, nc = 1) { const sh = this; if (typeof r === 'string') return chain({});
    return chain({ getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (sh.rows[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })), getValue() { return this.getValues()[0][0]; },
      setValues(v) { v.forEach((row, i) => { while (sh.rows.length < r + i) sh.rows.push([]); const t = sh.rows[r - 1 + i]; row.forEach((x, j) => { while (t.length < c + j) t.push(''); t[c - 1 + j] = x; }); }); return this; }, setValue(v) { return this.setValues([[v]]); },
      deleteCells() { for (let i = r - 1; i < sh.rows.length; i++) { const nx = sh.rows[i + 1]; while (sh.rows[i].length < c) sh.rows[i].push(''); sh.rows[i][c - 1] = nx && nx[c - 1] !== undefined ? nx[c - 1] : ''; } } }); }
}
function chain(o) { for (const k of ['setFontWeight', 'setBackground', 'setFontColor', 'setNumberFormat', 'setDataValidation', 'setHorizontalAlignment', 'setWrap', 'setFontSize']) o[k] = () => o; return o; }

export function hrApp(clock) {   // clock() = الوقت التجريبي بالملي ثانية. بيرجّع { post(body) , reset() }
  let S; const make = () => {
    class D extends Date { constructor(...a) { if (a.length) super(...a); else super(clock()); } static now() { return clock(); } }
    const book = { sheets: {}, getSheetByName: (n) => book.sheets[n] || null, insertSheet: (n) => book.sheets[n] = new Sheet(n), getUrl: () => '#' }, cache = {};
    const fmt = (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(d).map((x) => [x.type, x.value])); return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second); };
    const ctx = vm.createContext({ Date: D, console, JSON, Math, SpreadsheetApp: { openById: () => book, Dimension: { ROWS: 1 }, flush() {} }, Utilities: { formatDate: fmt, sleep() {} }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) }, CacheService: { getScriptCache: () => ({ get: (k) => cache[k], put: (k, v) => { cache[k] = v; } }) }, Logger: { log() {} } });
    vm.runInContext(fs.readFileSync(CODE, 'utf8') + '\n;globalThis.__api = api; globalThis.__d = parseDate_;', ctx); const d = ctx.__d, put = (n, rows) => { book.sheets[n] = new Sheet(n, rows); };
    put('القوائم', [['الفروع', 'الأقسام', 'الترمات', 'المنسقين', 'حالة الحلقة', 'حضور المقرأة', 'حالة المربي'], ['أكتوبر', 'تينز', '', '', 'حضر', 'حضر', 'نشط'], ['التجمع', 'دار مشكاة', '', '', 'اعتذر بإبلاغ', 'اعتذر بإبلاغ', 'متوقف'], ['', '', '', '', 'غاب بدون إبلاغ', 'غاب بدون إبلاغ', ''], ['', '', '', '', 'الحلقة ملغية', '', '']]);
    put('المستخدمين', [['الاسم', 'الكود', 'الدور', 'القسم', 'الفرع', 'نشط', 'الإيميل'], ['الأدمن', '99999999', 'أدمن', 'الكل', 'الكل', 'نعم', ''], ['منسقة أكتوبر', '60606060', 'منسق', 'الكل', 'أكتوبر', 'نعم', ''], ['منسقة التجمع', '61616161', 'منسق', 'الكل', 'التجمع', 'نعم', ''], ['الموارد البشرية', '90000010', 'HR', 'الكل', 'الكل', 'نعم', 'hr@example.com'], ['المدير العام', '90000001', 'مدير', 'الكل', 'الكل', 'نعم', '']]);
    put('الترمات', [['الترم', 'القسم', 'تاريخ البداية', 'عدد الأسابيع', 'مدة الحلقة (ساعات)'], ['T27-1', 'تينز', d('2027-01-14'), 14, 3], ['D27-1', 'دار مشكاة', d('2027-01-15'), 12, 3.5]]);
    put('الأنشطة', [['النشاط', 'المدة الافتراضية (ساعات)'], ['حلقة', ''], ['مقرأة', 1], ['ليسون بلان', ''], ['تدريب', '']]);
    const C = [['هدى سالم', 'أكتوبر', 'تينز', 'فول تايم'], ['كريم عادل', 'أكتوبر', 'تينز', 'بارت تايم'], ['منى رامي', 'أكتوبر', 'تينز، دار مشكاة', 'بارت تايم'], ['يوسف حمدي', 'أكتوبر', 'تينز', 'بارت تايم'], ['سارة حمدي', 'أكتوبر', 'دار مشكاة', 'بارت تايم'], ['رنا ماهر', 'أكتوبر', 'دار مشكاة', 'فول تايم'], ['عمر فتحي', 'التجمع', 'تينز', 'بارت تايم'], ['دينا صلاح', 'التجمع', 'دار مشكاة', 'فول تايم']];
    put('المربين', [['الاسم', 'الفرع', 'القسم', 'المنسق', 'البداية', 'الحالة', 'ملاحظات', 'نوع التعاقد'], ...C.map((c) => [c[0], c[1], c[2], c[1] === 'أكتوبر' ? 'منسقة أكتوبر' : 'منسقة التجمع', '', 'نشط', '', c[3]])]);
    put('سجل المقرأة', [['الترم', 'الأسبوع', 'التاريخ', 'الفرع', 'المربي', 'الحضور', 'الساعات', 'سجّله', 'ملاحظات']]); const H = [['الترم', 'الأسبوع', 'التاريخ', 'الفرع', 'القسم', 'المجموعة', 'المربي', 'الحالة', 'البديل', 'سجّله', 'ملاحظات', 'الساعات', 'النشاط']], by = 'منسقة أكتوبر — 2027-03-04 20:00', iso = (s, n) => new Date(Date.parse(s + 'T12:00:00+02:00') + n * 864e5).toISOString().slice(0, 10);
    const add = (date, coach, dept, st = 'حضر', o = {}) => H.push([o.act ? '' : dept === 'تينز' ? 'T27-1' : 'D27-1', o.act ? '' : Math.floor((Date.parse(date) - Date.parse(dept === 'تينز' ? '2027-01-14' : '2027-01-15')) / 6048e5) + 1, d(date), o.br || 'أكتوبر', dept, o.wave ? 'ويف ' + o.wave : '', coach, st, '', by, o.why || '', /حضر|بديل|ضعاف|فلوتر/.test(st) ? o.h || (dept === 'تينز' ? 3 : 3.5) : '', o.act || 'حلقة']);
    for (let w = 0; w < 7; w++) { const sat = iso('2027-01-16', w * 7), thu = iso('2027-01-14', w * 7), last = w === 6; add(sat, 'هدى سالم', 'تينز', 'حضر', { wave: 1 }); add(sat, 'منى رامي', 'تينز', w === 2 ? 'اعتذر بإبلاغ' : 'حضر', { wave: 2, why: w === 2 ? 'مرض' : '' }); if (w === 2) add(sat, 'يوسف حمدي', 'تينز', 'مربي بديل', { wave: 2 });
      add(thu, 'كريم عادل', 'تينز', w === 4 ? 'غاب بدون إبلاغ' : 'حضر'); add(thu, 'يوسف حمدي', 'تينز', w === 5 ? 'مربي ضعاف' : 'حضر'); add(sat, 'سارة حمدي', 'دار مشكاة', 'حضر', { wave: 1 }); add(sat, 'رنا ماهر', 'دار مشكاة', 'حضر', { wave: last ? 1 : 2 }); add(sat, 'عمر فتحي', 'تينز', 'حضر', { wave: 1, br: 'التجمع' }); add(sat, 'دينا صلاح', 'دار مشكاة', 'حضر', { wave: 1, br: 'التجمع' }); }
    for (const [x, act, h] of [['2027-02-22', 'مقرأة', 1], ['2027-02-15', 'مقرأة', 1], ['2027-02-24', 'ليسون بلان', 2]]) for (const c of C.slice(0, 4)) add(x, c[0], 'تينز', c[0] === 'كريم عادل' && act === 'مقرأة' && x > '2027-02-20' ? 'اعتذر بإبلاغ' : 'حضر', { act, h, why: 'ظرف عائلي' }); H.forEach((r, i) => { if (i && !/اعتذر|غاب/.test(r[7])) r[10] = ''; }); put('سجل الحلقات', H);
    return ctx; };
  S = make(); return { post: (s) => { const b = JSON.parse(s); return S.__api(b.code, b.action, b.payload); }, reset: () => { S = make(); } };
}
