// كل الاختبارات: node tests/run.mjs   (بيانات وهمية بالكامل، ومفيش اتصال بالنت ولا بقاعدة البيانات)
import { build, R } from './world.mjs'; import { load, call } from './lib.mjs';
const app = load(process.argv[2]); let ok = 0; const bad = [];
const is = (name, cond, more) => { if (cond) ok++; else bad.push(name + (more !== undefined ? '  ← ' + JSON.stringify(more).slice(0, 220) : '')); };
const copy = (x) => JSON.parse(JSON.stringify(x));
const go = (b, now, who, fn, ...a) => { try { return call(app, b, fn, [R[who] || who, ...a], now).d; } catch (e) { return { ERR: e.message }; } };
const DAY = { open: '2026-12-10T20:00:00+02:00', closed: '2026-12-30T22:00:00+02:00', eve: '2027-01-13T22:00:00+02:00', start: '2027-01-14T08:00:00+02:00', in2: '2027-01-20T20:00:00+02:00' };

const base = build({ groups: 4, kids: 8, weeks: 13 }), cls = base.__cls; delete base.__cls;
const [A, B] = [cls[0], cls[1]];          // A = أكتوبر (مربي: coach) • B = التجمع
const users = base['المستخدمين'], codes = users.map((e) => String(e[1].code)), ref = (r) => '~U' + users.find((e) => e[1].code === R[r])[0];
const term = (b, code) => b['الترمات'].find((e) => e[1].code === code)[1];
const shut = (() => { const b = copy(base); term(b, 'T26-1').status = 'مقفول'; return b; })();
const ROLES = Object.keys(R).filter((r) => r !== 'off');

// ---------- 1) الصلاحيات ----------
const READ = { getSession: [A.name, 6, false], followClass: [A.name], followSession: [A.name, 5], studentReport: [A.ks[0]], certData: [A.name], gradeBoard: ['final'], certGuide: [A.name, 'final'], asmtGet: ['E2', A.name], asmtReport: ['E2'], progress: [], coachKpis: [''], qualityBoard: [], monthlyReport: ['2026-11'], coachProfile: [ref('coach'), '2026-09-01', '2026-12-20'], classAdmin: [], adminData: [], exportData: [A.name], login: [], followHome: [], followDashboard: [0], findStudents: ['سامح', ''], deskHome: ['T27-1'], casesHome: [], absenceWatch: [], coachNudges: [], coachSessions: ['2026-11-01', '2026-12-20'], surveyResults: ['coach'], quranHome: [], meetHome: [''] };
for (const [lab, b, now] of [['مفتوح', base, DAY.open], ['مقفول', shut, DAY.closed]]) for (const fn in READ) for (const r of ROLES) {
  const d = go(copy(b), now, r, fn, ...READ[fn]), s = JSON.stringify(d);
  if (r !== 'admin') is(`${lab}: ${fn} ما بيطلّعش كود حد لـ ${r}`, !codes.some((c) => c !== R[r] && s.includes(c)));
  is(`${lab}: ${fn} مفيش خطأ برمجي لـ ${r}`, !d || !d.ERR || !/[A-Za-z]{5,}/.test(d.ERR.replace(/T\d\S*|Google|Excel/g, '')), d && d.ERR);
}
is('الموقوف ما بيدخلش', (go(copy(base), DAY.open, 'off', 'followHome').ERR || '') !== '');
is('المربي ما بيفتحش مجموعة غيره', !!go(copy(base), DAY.open, 'coach', 'getSession', B.name, 5, false).ERR);
is('منسق أكتوبر ما بيفتحش مجموعة التجمع', !!go(copy(base), DAY.open, 'coord', 'followClass', B.name).ERR);
is('الـ HR ما بيدوّرش في أسماء الأطفال', !!go(copy(base), DAY.open, 'hr', 'findStudents', 'سامح', '').ERR);
is('المنسق ما بيشوفش فلوس', !/"(fees?|pays?|price|paid)":\[?\{?"?\d/.test(JSON.stringify(go(copy(base), DAY.open, 'coord', 'deskHome', 'T26-1'))));

// ---------- 2) قفل الترم: التسجيل بيقف والنتايج بتفضل ----------
const same = (fn, who, args, drop) => { const x = go(copy(base), DAY.closed, who, fn, ...args), y = go(copy(shut), DAY.closed, who, fn, ...args); [x, y].forEach((o) => (drop || []).forEach((k) => delete o[k])); is(`بعد القفل: ${fn} زي قبله بالظبط`, !x.ERR && JSON.stringify(x) === JSON.stringify(y), y.ERR || 'مختلف'); };
same('certData', 'coord', [A.name]); same('gradeBoard', 'coord', ['final']); same('certGuide', 'coord', [A.name, 'final']); same('progress', 'coord', []); same('asmtReport', 'coord', ['E2']); same('monthlyReport', 'admin', ['2026-11']); same('studentReport', 'coord', [A.ks[0]], ['journey']);
for (const [who, fn, ...a] of [['coach', 'saveSession', A.name, 13, {}, false], ['coord', 'correctEval', A.name, 5, A.ks[0], 'hifz', '3'], ['coord', 'cancelSession', A.name, 13, 'x', false], ['coord', 'setEnrollment', A.name, A.ks[0], 'withdraw', ''], ['coach', 'asmtScore', 'E2', A.name, [], false], ['coord', 'addStudent', A.name, { name: 'طفل جديد جدا', birth: '2013-01-01', gender: 'بنت', from: 13, force: true }]]) { const d = go(copy(shut), DAY.closed, who, fn, ...a); is(`بعد القفل: ${fn} مرفوضة برسالة واضحة`, /اتقفل/.test(d.ERR || ''), d); }
{ const b = copy(shut); is('بعد القفل: إيميل ولي الأمر بيتعدل', !go(b, DAY.closed, 'coord', 'setEnrollment', A.name, A.ks[0], 'pemail', 'a@b.com').ERR); is('بعد القفل: تاريخ الشهادة بيتعدل', !go(b, DAY.closed, 'coord', 'certDateSave', A.name, 'final', '2026-12-20').ERR);
  const m = go(b, DAY.closed, 'coord', 'caseMeta', 'complaint'), f = {}; m.fields.forEach((x) => { f[x[0]] = 'تجربة'; }); is('بعد القفل: شكوى جديدة بتتسجل', !!go(b, DAY.closed, 'coord', 'caseSave', 'complaint', { subject: (m.subjects[0] || {}).code, f }).id);
  const t = go(b, DAY.closed, 'coach', 'login').term || {}; is('شريط القفل: اسم الترم واليوم الجاي', t.now === '' && t.closed === 'الترم الأول' && t.next && /14 يناير/.test(t.next.day), t); }

// ---------- 3) الترم الجاي بيبدأ لوحده، والقديم للعرض ----------
{ const b = copy(shut); is('13 يناير: لسه مقفول', (go(b, DAY.eve, 'coach', 'login').term || {}).now === ''); const t = go(b, DAY.start, 'coach', 'login').term || {}; is('14 يناير: الترم الثاني بدأ لوحده', /الثاني/.test(t.now || '') && t.old.length === 1, t);
  const V = { __vt: 'T26-1' }, x = go(copy(shut), DAY.closed, 'coord', 'certData', A.name), y = go(b, DAY.in2, 'coord', 'certData', A.name, V); is('شهادات الترم الأول زي ما هي من «الترمات اللي فاتت»', JSON.stringify(x) === JSON.stringify(y));
  is('الكتابة على ترم قديم مرفوضة', !!go(b, DAY.in2, 'coord', 'correctEval', A.name, 5, A.ks[0], 'hifz', '3', V).ERR);
  is('مجموعات الترم القديم ما بتظهرش في المتابعة', (go(b, DAY.in2, 'admin', 'followDashboard', 0).classes || [1]).length === 0);
  const old = term(b, 'T26-1'), form = (o, status) => ({ ...o, start: '2026-09-17', status, isEdit: true }); is('فتح القديم والجديد شغال مرفوض', /شغال دلوقتي/.test(go(b, DAY.in2, 'admin', 'adminSaveTerm', form(old, 'حالي')).ERR || '')); is('فتح القديم قبل ما الجديد يبدأ ممكن', !go(b, DAY.closed, 'admin', 'adminSaveTerm', form(old, 'حالي')).ERR && term(b, 'T26-1').status === 'حالي'); }

// ---------- 4) {الفصل} في الشهادة ----------
{ const b = copy(shut), row = b['قالب_الشهادات'][0][1], t = JSON.parse(row.tpl); t.info[0].value = '{الفصل}'; row.tpl = JSON.stringify(t); is('الشهادة: الفصل الأول', ((go(b, DAY.closed, 'coord', 'certData', A.name).tpl || {}).info || [{}])[0].value === 'الأول'); is('الشهادة: الفصل الثاني', go(b, DAY.in2, 'admin', 'certData', A.name).tpl === undefined || go(b, DAY.in2, 'admin', 'certData', A.name).tpl.info[0].value === 'الثاني'); }

// ---------- 5) KPIs وأكواد الدخول ----------
{ const d = go(copy(base), DAY.open, 'coord', 'coachKpis', ''); is('KPI: من غير بيانات كفاية مفيش درجة', d.list.every((c) => c.cover && (c.cover.pct < d.minData) === (c.score === null)), d.list.map((c) => [c.cover && c.cover.pct, c.score]));
  const b = copy(base); is('أكواد جديدة: غير الأدمن مرفوض', !!go(b, DAY.open, 'coord', 'adminSetPins', { [ref('coach')]: '73918264' }).ERR); is('أكواد جديدة: الأدمن', !go(b, DAY.open, 'admin', 'adminSetPins', { [R.coach]: '73918264' }).ERR);
  is('الكود القديم وقف', !go(b, DAY.open, 'coach', 'login').success); is('الكود الجديد بيدخل', go(b, DAY.open, '73918264', 'login').success === true); }

// ---------- 6) تذكير الترم الجاي + اتجاه الدرجات ----------
{ const t = go(copy(shut), DAY.closed, 'coord', 'planTodo').next; is('تذكير التسكين: عدد أطفال فرع المنسق بس', t && t.code === 'T27-1' && t.all === 16 && t.left === 16, t); is('التذكير بيختفي بعد ما الترم يبدأ', !go(copy(shut), DAY.in2, 'coord', 'planTodo').next); is('التذكير آخر شهر قبل البداية بس', !go(copy(base), '2026-11-20T20:00:00+02:00', 'coord', 'planTodo').next);
  const world = (f) => { const b = copy(base); b['سجل_التقييمات'].forEach((e) => { const o = e[1]; if (o.cls === A.name && o.att === 'حاضر') { o.hifz = f(o.session); o.tajweed = o.maani = 4; ['x1', 'qlink', 'ask', 'reflect', 'act'].forEach((k) => { o[k] = 'NA'; }); } }); return go(b, DAY.open, 'coord', 'progress').groups.find((g) => g.cls === A.name).needs.filter((k) => k.why.some((w) => /الحفظ بينزل/.test(w))).length; };
  is('مستوى ثابت (بيطلع وينزل درجة) مش «بينزل»', world((n) => 3 + n % 2) === 0); const kids = A.ks.length; is('نزول واضح من 5 لـ 3 بيبان', world((n) => (n <= 4 ? 5 : n <= 9 ? 4 : 3)) >= kids - 1, world((n) => (n <= 4 ? 5 : n <= 9 ? 4 : 3))); }

console.log(bad.length ? `❌ ${bad.length} فشل و${ok} نجح\n` + bad.map((x) => '  - ' + x).join('\n') : `✅ ${ok} اختبار نجحوا`); process.exit(bad.length ? 1 : 0);
