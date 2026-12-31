// كل الاختبارات: node tests/run.mjs   (بيانات وهمية بالكامل، ومفيش اتصال بالنت ولا بقاعدة البيانات)
import fs from 'fs'; import { build, R } from './world.mjs'; import { load, call } from './lib.mjs'; import { buildDar, RD } from './world-dar.mjs'; import * as S from './scenes.mjs';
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

// ---------- 7) البرامج والترمات: الأسابيع والحلقات والساعات إجباري (v7.7) ----------
{ const b = copy(shut), P = S.RAMADAN, NOW = '2027-01-25T12:00:00+02:00', go2 = (n, w, f, ...a) => go(b, n, w, f, ...a);
  for (const [k, re] of [['weeks', /الأسابيع/], ['days', /حلقة في الأسبوع/], ['hours', /بالساعات/], ['name', /اسم/], ['section', /القسم/]]) is(`برنامج من غير ${k} مرفوض`, re.test(go2(NOW, 'admin', 'adminSaveProgram', { ...P, [k]: '' }).ERR || ''));
  for (const [k, v] of [['weeks', 0], ['weeks', 1.5], ['days', 8], ['hours', 0], ['hours', 13]]) is(`برنامج ${k}=${v} مرفوض`, !!go2(NOW, 'admin', 'adminSaveProgram', { ...P, [k]: v }).ERR);
  for (const r of ROLES.filter((x) => x !== 'admin')) is(`برنامج جديد: ${r} ما ينفعش`, !!go2(NOW, r, 'adminSaveProgram', P).ERR && !!go2(NOW, r, 'adminDropProgram', 'teens-main').ERR);
  const T2 = { program: 'teens-main', name: 'الترم الثالث', start: '2027-05-01', weeks: 10, days: 1, hours: 3 };
  for (const k of ['weeks', 'days', 'hours']) is(`ترم من غير ${k} مرفوض`, !!go2(NOW, 'admin', 'adminSaveTerm', { ...T2, [k]: '' }).ERR);
  is('كود الترم بيتعمل لوحده', go2(NOW, 'admin', 'adminSaveTerm', T2).code === 'T27-2'); is('الترم المتسجل عليه حلقات: حلقات الأسبوع ما بتتغيّرش', /ما بيتغيّرش/.test(go2(DAY.closed, 'admin', 'adminSaveTerm', { ...term(b, 'T26-1'), start: '2026-09-17', isEdit: true, days: 2, hours: 3 }).ERR || ''));
  is('والأسابيع ما بتقلّش عن المتسجل', /متسجلة خلاص/.test(go2(DAY.closed, 'admin', 'adminSaveTerm', { ...term(b, 'T26-1'), start: '2026-09-17', isEdit: true, weeks: 5, mid: 3, final: 5, supportWeeks: '', hours: 3 }).ERR || ''));
  const x = go2(NOW, 'admin', 'adminSaveProgram', { ...P, name: 'برنامج بالغلط' }); is('برنامج بالغلط بيتمسح بترمه', !go2(NOW, 'admin', 'adminDropProgram', x.code).ERR && !b['الترمات'].some((e) => e[1].program === x.code)); is('برنامج عليه شغل ما بيتمسحش', !!go2(NOW, 'admin', 'adminDropProgram', 'teens-main').ERR); }

// ---------- 8) برنامج رمضان جنب الترم الأساسي، في الفرعين ----------
{ const b = copy(base), t = S.term2(app, b, cls), r = S.ramadan(app, b, cls), at = (d) => `2027-${d}T21:00:00+02:00`; const RM = 'S27-1';
  is('الترم والبرنامج اتعملوا', r.term === RM && r.oct === 'رمضان_T1_بنات01' && r.tg === 'رمضان_T1_بنات02', r);
  is('عدد الأيام لازم يساوي حلقات الأسبوع', /3 أيام/.test(S.openClass(app, b, at('01-25'), 'coord', { term: RM, branch: 'OCT', day: 'السبت', slot: '8:00', gender: 'بنات' }).ERR || ''));
  is('يوم متكرر مرفوض', !!S.openClass(app, b, at('01-25'), 'coord', { term: RM, branch: 'OCT', day: 'السبت + السبت + الأحد', slot: '8:00', gender: 'بنات' }).ERR);
  const w = S.openClass(app, copy(b), at('01-25'), 'coord', { term: RM, branch: 'OCT', day: 'الاتنين + السبت + الأربع', slot: '5:00', gender: 'بنات' }, 'coach'); is('بيحذّر لو المربي عنده مجموعة في الترم الأساسي نفس الميعاد', /عنده/.test(w.warn || ''), w);
  const cl = go(b, at('01-25'), 'coord', 'carryList', RM); is('أطفال رمضان من الترم الأساسي، والعلامات فاضية', cl.pick === true && /الثاني/.test(cl.prev) && cl.groups.length === 1 && cl.groups[0].kids.length === 3, cl);
  const n0 = go(b, at('01-25'), 'coord', 'planTodo').next; is('تذكير البرنامج الصغير بعدد مجموعاته وأطفاله', n0 && n0.small && n0.groups === 1 && n0.kids === 5, n0);
  const L = go(b, at('02-13'), 'coach', 'login'); is('المربي شايف المجموعتين', L.classes.length === 2 && L.term.now === 'الترم الثاني 2026/2027', L.classes);
  const g = go(b, at('02-13'), 'coach', 'getSession', r.oct, null, false); is('12 حلقة بأرقامها ومن غير أجزاء', g.sessions.length === 12 && !g.sessions.some((s) => s.part) && g.sessions[3].week === 2 && g.term.hours === 2, g.term);
  is('رصد حلقات رمضان والأساسي', [['02-08', 1], ['02-10', 2], ['02-13', 3]].every(([d, n]) => S.record(app, b, at(d), 'coach', r.oct, n).timing === 'في ميعاده') && S.record(app, b, at('02-13'), 'coach', t.oct, 5).status === 'ok');
  is('التجمع بيسجّل مجموعته', S.record(app, b, at('02-09'), cls[1].coach, r.tg, 1).timing === 'في ميعاده');
  const hrs = go(b, '2027-02-14T12:00:00+02:00', 'hr', 'coachSessions', '2027-02-08', '2027-02-14').list, me = hrs.find((c) => c.name === 'هدى سالم'); is('الساعات: 3 حلقات رمضان × 2 + حلقة أساسية × 3 = 9', me.main === 4 && me.hS === 9 && me.missing === 0, me);
  const kid = cls[0].ks[1], a = go(b, at('02-14'), 'coord', 'studentReport', kid), c = go(b, at('02-14'), 'coord', 'studentReport', kid, r.oct); is('تقرير الطفل: الأساسي أولًا، ومن صفحة رمضان أرقام رمضان', /الثاني/.test(a.term) && a.total === 1 && c.term === 'برنامج رمضان 2027' && c.total === 3 && a.journey.length === 3, [a.term, c.term]);
  is('منسق أكتوبر ما بيشوفش مجموعة رمضان التجمع', !go(b, at('02-14'), 'coord', 'followDashboard', 0).classes.some((x) => x.name === r.tg) && go(b, at('02-14'), 'coordTG', 'followDashboard', 0).classes.some((x) => x.name === r.tg));
  is('الشهادات: رمضان من غير امتحان ما بيظهرش', !go(b, at('02-14'), 'coord', 'certClasses').some((x) => x.name === r.oct)); is('الـ KPIs بفترة الترم الأساسي', go(b, at('02-14'), 'coord', 'coachKpis', '').months[0] === '2027-01');
  is('إلغاء حلقة رمضان ما بيلمسش الأساسي', !go(b, at('02-14'), 'coord', 'cancelSession', r.oct, 5, 'تجربة', false).ERR && go(b, at('02-17'), 'coach', 'getSession', t.oct, 5, false).session.status === 'done');
  is('14 مارس: لسه شغال', go(b, at('03-14'), 'coach', 'login').classes.length === 2); const e = go(b, at('03-15'), 'coach', 'login'); is('15 مارس: اتقفل لوحده والأساسي مكمّل', e.classes.length === 1 && e.classes[0].name === t.oct && e.term.old.some((o) => o.code === RM), e.classes);
  is('بعد القفل بيتفتح من «الترمات اللي فاتت»', go(b, at('03-20'), 'coord', 'followDashboard', 0, { __vt: RM }).classes.map((x) => x.name).join() === r.oct && !go(b, at('03-20'), 'coach', 'getSession', r.oct, 1, false, { __vt: RM }).ERR); is('والتسجيل فيه مرفوض', /اتقفل/.test(go(b, at('03-20'), 'coach', 'saveSession', r.oct, 6, {}, false).ERR || ''));
  for (const who of ROLES) for (const [fn, ...x] of [['followDashboard', 0], ['progress'], ['deskHome', RM], ['classAdmin'], ['adminTerms'], ['certClasses'], ['coachKpis', ''], ['qualityBoard'], ['planTodo'], ['coachSessions', '2027-02-01', '2027-02-28'], ['monthlyReport', '2027-02'], ['asmtHome']]) { const d = go(b, at('02-14'), who, fn, ...x), j = JSON.stringify(d); is(`رمضان: ${fn} لـ ${who} سليمة`, !(d && d.ERR && /[A-Za-z]{5,}/.test(d.ERR)) && (who === 'admin' || !codes.some((k) => k !== R[who] && j.includes(k))), d && d.ERR); } }

// ---------- 9) دار والأونلاين ----------
{ const b = buildDar(), dc = b.__cls; delete b.__cls; const G = (n, w, f, ...a) => go(b, n, RD[w], f, ...a), on = dc[2].name;
  const g = G('2027-01-16T21:00:00+02:00', 'coachONL', 'getSession', on, 3, false); is('الأونلاين: حلقة على جزئين', g.session.week === 2 && g.session.part === 1 && g.term.hours === 1.75, g.session);
  const od = go(b, '2027-01-16T21:00:00+02:00', RD.coordONL, 'deskHome', 'O27-1'); is('الأونلاين: أيامه أزواج', od.nums.parts && od.twoParts && od.days.includes('السبت + الخميس'), od.nums);
  is('الأونلاين: مجموعة بيوم واحد مرفوضة', /يومين/.test(G('2027-01-16T21:00:00+02:00', 'coordONL', 'slotSave', { term: 'O27-1', branch: 'ONL', level: 'أول', day: 'السبت', count: 1 }).ERR || '')); is('الأونلاين: كروت المتابعة برقم الجزء', G('2027-01-16T21:00:00+02:00', 'coordONL', 'followDashboard', 0).classes[0].sessions.map((s) => s.week + '.' + s.part).join() === '2.1,2.2');
  const p = G('2027-01-20T12:00:00+02:00', 'admin', 'adminSaveProgram', { name: 'برنامج رمضان', section: 'dar', type: 'صغير', weeks: 4, days: 2, hours: 1.5, start: '2027-02-08' }), cl = G('2027-01-20T12:00:00+02:00', 'admin', 'carryList', p.term); is('رمضان دار: أطفاله من الأساسي والأونلاين', cl.groups.length === 3 && /ترم الأونلاين/.test(cl.prev), cl.prev);
  const s = G('2027-01-20T12:00:00+02:00', 'coord', 'slotSave', { term: p.term, branch: 'OCT', level: 'أول', day: 'الأحد + التلات', slot: '4:00', gender: 'مختلط', count: 1 }), o = G('2027-01-20T12:00:00+02:00', 'coord', 'slotOpen', s.id, {}); is('اسم مجموعة رمضان دار', o.cls === 'رمضان – أول 4.00 – أكتوبر' || /^رمضان – أول/.test(o.cls || ''), o);
  is('رمضان دار من غير ميد وفاينال: ما بيظهرش في الاختبارات', !(G('2027-02-10T12:00:00+02:00', 'coord', 'asmtHome').exams || []).some((x) => x.cls === o.cls)); }

// ---------- 10) أول ترم بيفتح لكل فرع + أسامي الفروع (v7.8) ----------
{ const b = buildDar(); delete b.__cls; const G = (n, w, f, ...a) => go(b, n, RD[w], f, ...a), N1 = '2027-01-20T12:00:00+02:00';
  for (const w of ['desk', 'deskTG', 'coord', 'coordTG', 'admin']) is(`دار: ${w} بيفتح على ترم الفروع مش الأونلاين`, G(N1, w, 'deskHome', '').term === 'D27-1', G(N1, w, 'deskHome', '').term);
  is('دار: منسقة الأونلاين بتفتح على ترم الأونلاين', G(N1, 'coordONL', 'deskHome', '').term === 'O27-1'); is('والاختيار من القايمة شغال', G(N1, 'desk', 'deskHome', 'O27-1').term === 'O27-1');
  const nm = G(N1, 'coach', 'login').names; is('أسامي الفروع مع الدخول', nm.OCT === 'أكتوبر' && nm.TG === 'التجمع' && !!nm.dar, nm); is('التقرير الشهري بأسامي مش أكواد', /^أكتوبر \//.test(G(N1, 'bm', 'monthlyReport', '2027-01').scopeName), G(N1, 'bm', 'monthlyReport', '2027-01').scopeName); }
{ const b = copy(base); S.term2(app, b, cls); S.ramadan(app, b, cls); for (const w of ['coord', 'coordTG', 'desk']) is(`رمضان شغال: ${w} لسه بيفتح على الترم الأساسي`, go(b, '2027-02-14T12:00:00+02:00', w, 'deskHome', '').term === 'T27-1'); }

// ---------- 11) المانيوال ماشي مع السيستم (help/) ----------
{ const F = (f) => new URL('../' + f, import.meta.url), txt = (f) => fs.readFileSync(F(f), 'utf8'), { TASKS, GROUPS } = await import('../help/tasks.mjs'), ids = TASKS.map((t) => t.id);
  is('أسامي المهام مش مكررة', new Set(ids).size === ids.length); is('كل مهمة في قسم وليها دور وخطوات', TASKS.every((t) => GROUPS[t.g] && t.r.length && t.steps.length && t.q), TASKS.filter((t) => !GROUPS[t.g]).map((t) => t.id)); is('الأسئلة القريبة موجودة', TASKS.every((t) => (t.see || []).every((x) => ids.includes(x))));
  // أي زرار مكتوب بين «» لازم يبقى موجود في الواجهة بنفس الاسم
  const flat = (x) => x.replace(/<[^>]*>/g, ' ').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D⏰⏳⬇↩↔ⓘ]/gu, '').replace(/['"+]/g, ' ').replace(/\s+/g, ' ').trim(), cfg = (o) => Object.values(o).flat(9).filter((x) => typeof x === 'string');
  const ui = flat(txt('index.html')) + flat(txt('edge/Code.gs')), hr = flat(txt('hr.html')), OK = ['إضافة إلى الشاشة الرئيسية', 'الجزء 1', 'الجزء 2', 'أسعار الاشتراك', 'جهّز إرسال الميد', 'خطة طفل أكاديمية', 'خطة تطوير مربي', 'حالة سلوك', 'الإعدادات العامة'], gone = [];
  for (const t of TASKS) for (const x of [...(t.when && typeof t.when === 'object' ? Object.values(t.when) : [t.when]), ...(t.tips || []), ...t.steps.map((q) => q.t)].filter(Boolean)) for (const m of x.matchAll(/«([^»]+)»/g)) { const l = flat(m[1].replace(/…$/, '')); if (l.length > 1 && !OK.includes(l) && !(t.s === 'hr' ? hr : ui).includes(l)) gone.push(t.id + ': ' + l); }
  is('أسامي الزراير في المانيوال زي الواجهة', !gone.length, gone);
  for (const site of ['teens', 'dar', 'hr']) { const d = JSON.parse(txt(`help/${site}.json`)), want = TASKS.filter((t) => (t.s || (site === 'hr' ? '' : site)) === site), st = (t) => t.steps.filter((q) => !q.s || q.s === site);
    is(`${site}: كل المهام متصوّرة وبآخر كلام (لو فشل: node help/build.mjs)`, d.tasks.length === want.length && want.every((t, i) => d.tasks[i].id === t.id && d.tasks[i].q === t.q && d.tasks[i].steps.length === st(t).length && st(t).every((q, k) => d.tasks[i].steps[k].t === q.t && !!d.tasks[i].steps[k].i === !!q.hi)), want.filter((t, i) => !d.tasks[i] || d.tasks[i].steps.length !== st(t).length).map((t) => t.id));
    is(`${site}: لكل سؤال فيديو (لو فشل: node help/video.mjs)`, d.tasks.every((t) => t.v && t.vs > 4 && fs.existsSync(F(`help/vid/${site}/${t.v.split('?')[0]}`))), d.tasks.filter((t) => !t.v).map((t) => t.id));
    is(`${site}: الصور موجودة`, d.tasks.every((t) => t.steps.every((q) => !q.i || fs.existsSync(F(`help/img/${site}/${q.i.split('?')[0]}`))))); } }

// ---------- 12) الإشعارات ومواعيد المهام (v8.0) ----------
{ const { helpTeens, helpDar } = await import('./world-help.mjs'), w = helpTeens(app); for (const e of w.b['سجل_الحلقات']) { delete e[1].coachSent; if (e[1].reviewLinks === 'اتأخر') e[1].reviewLinks = 'تم'; } const W = (n, who, f, ...a) => go(w.b, n, who, f, ...a), D = (d, h = 12) => `2027-${d}T${String(h).padStart(2, '0')}:00:00+02:00`, AL = (n, who, pre = '') => (W(n, who, 'myAlerts').list || []).filter((x) => x.key.startsWith(pre)), tk = (n, k) => AL(n, 'coach', 'task|').filter((x) => x.key.endsWith('|7|' + k));
  // حلقة 7 يوم السبت 27/2: نيوزليتر الأحد، لينكات التلات، تسميع الخميس
  for (const [k, due, prev] of [['newsletter', '02-28', '02-27'], ['reviewLinks', '03-02', '03-01'], ['familyAsk', '03-04', '03-03']]) {
    is(`${k}: ما بيظهرش قبل ميعاده`, !tk(D(prev), k).length); const x = tk(D(due), k)[0]; is(`${k}: بيظهر في يومه وعليه زرار «بعتها»`, x && !x.hot && x.act.k === k && /النهارده/.test(x.title), x); is(`${k}: إشعاره الساعة 11 في يومه`, x && x.push[0].at === Date.parse(`2027-${due}T11:00:00+02:00`), x && x.push);
    is(`${k}: بعد يومه يبقى مهم`, (tk(`2027-${due.slice(0, 3)}${String(+due.slice(3) + 1 > 28 && due < '03' ? 28 : +due.slice(3) + 1).padStart(2, '0')}T12:00:00+02:00`, k)[0] || {}).hot === (due !== '02-28')); }
  is('الجاي: قبل الميعاد بيبان في «الجاي»', W(D('03-01'), 'coach', 'myAlerts').next.some((x) => /لينكات/.test(x.title)));
  is('المربي ما يعلّمش على مجموعة غيره', !!W(D('03-02'), 'coach2', 'taskSent', w.c1, 7, 'reviewLinks').ERR);
  is('«بعتها» بتتسجل', W(D('03-02'), 'coach', 'taskSent', w.c1, 7, 'reviewLinks').status === 'ok' && !tk(D('03-03'), 'reviewLinks').length); const fc = () => W(D('03-05'), 'coord', 'followClass', w.c1).tasksLog.find((x) => x.n === 7).tasks;
  is('المنسق بيشوف إنها اتبعتت في ميعادها', fc().reviewLinks.sent === '2027-03-02' && fc().reviewLinks.off === 0 && !fc().reviewLinks.v, fc()); W(D('03-02'), 'coach', 'taskSent', w.c1, 7, 'newsletter'); is('واللي اتبعتت متأخر: اتأخرت يومين', fc().newsletter.off === 2, fc().newsletter);
  is('التراجع بيرجّع التذكير', W(D('03-02'), 'coach', 'taskSent', w.c1, 7, 'newsletter', true).status === 'ok' && tk(D('03-02'), 'newsletter').length === 1);
  const kp = () => W(D('03-05'), 'coord', 'coachKpis', R.coach).list.find((x) => x.name === 'هدى سالم').info.tasks; const k0 = kp().match(/(\d+(?:\.\d+)?) من (\d+) اتبعت/); is('المنسق يقدر يحط «اتأخر»', W(D('03-05'), 'coord', 'followSetTask', w.c1, 7, 'newsletter', 'اتأخر').status === 'ok' && fc().newsletter.v === 'اتأخر');
  const k1 = kp().match(/(\d+(?:\.\d+)?) من (\d+) اتبعت، (\d+) اتأخر/); is('«اتأخر» محسوبة لوحدها في الـ KPI', !!k1 && k1[1] === k0[1] && +k1[2] === +k0[2] + 1 && k1[3] === '1', [k0 && k0[0], k1 && k1[0]]); is('قيمة غريبة مرفوضة', !!W(D('03-05'), 'coord', 'followSetTask', w.c1, 7, 'newsletter', 'يمكن').ERR);
  is('لما المنسق يراجع التذكير بيقف', !tk(D('03-05'), 'newsletter').length); W(D('03-05'), 'coord', 'followSetTask', w.c1, 7, 'familyAsk', 'لم يتم'); const nd = tk(D('03-05'), 'familyAsk')[0]; is('«ما اتبعتش» بترجع للمربي مهمة', nd && nd.hot && /ما اتبعتش/.test(nd.text), nd);
  is('ولما يبعتها ترجع للمنسق يراجعها', W(D('03-05'), 'coach', 'taskSent', w.c1, 7, 'familyAsk').status === 'ok' && !fc().familyAsk.v && fc().familyAsk.sent === '2027-03-05' && fc().familyAsk.off === 1, fc().familyAsk);
  const N = D('03-06', 20), al = AL(N, 'coord'); is('المنسق: حلقة فاتت، غياب مرتين، شكوى، مجموعة من غير مربي', ['clog|', 'cabs|', 'comp|', 'nocoach|', 'ask|'].every((k) => al.some((x) => x.key.startsWith(k))), al.map((x) => x.key)); is('منسقة التجمع ما بتشوفش أكتوبر', !AL(N, 'coordTG').some((x) => [w.c1, w.c2].some((c) => JSON.stringify(x).includes(c))));
  is('البديل بيوصله', W(D('03-05', 13), 'coordTG', 'assignSub', w.c3, 8, R.coach, 'ظرف عائلي').ERR === undefined && AL(D('03-05', 14), 'coach', 'sub|').length === 1); is('سبب الاعتذار مش على شاشة الموبايل', !/ظرف/.test(AL(D('03-05', 14), 'coach', 'sub|')[0].pt));
  for (const who of ['desk', 'hr', 'quality', 'content', 'gm', 'bm', 'academic', 'quranHead', 'behavior']) if (R[who]) is(`${who}: من غير إشعارات`, W(N, who, 'myAlerts').on === false);
  is('دوال الإشعارات الداخلية مش متاحة من برّا', ['pushDue_', 'pushWho_', 'nudgeBox_'].every((f) => /طلب غير معروف/.test(W(N, 'admin', f, [R.coach]).ERR)));
  { const { makeStore, instantiate } = await import('./runtime.mjs'), due = (now, codes) => { globalThis.__NOW = Date.parse(now); const a = instantiate(app.fac, { store: makeStore(w.b), props: { schema: app.schema } }); a.call('login', [R.coach], '', '1.1.1.1'); const r = JSON.parse(JSON.stringify(a.evalIn('pushDue_')(codes))); globalThis.__NOW = undefined; return r; };
    const kids = w.b['الطلاب'].map((e) => e[1].name), r = due(D('03-07', 11), [R.coach, R.coach2, R.coord, 'مش موجود']); is('الإشعارات المستحقة لكل واحد', r[R.coach].length > 0 && r[R.coord].length > 0 && r['مش موجود'] === null, r); is('مفيش اسم طفل في كلام الموبايل', !kids.some((n) => JSON.stringify(r).includes(n)));
    is('إشعار النيوزليتر يوم الأحد الساعة 11 مش قبلها', !due(D('02-28', 10), [R.coach3 || R.coach])[R.coach3 || R.coach].some((x) => /newsletter#a/.test(x.k))); }
  is('الإشعارات ممكن تتقفل من الإعدادات', (() => { const b = copy(w.b); (b['الإعدادات'] || (b['الإعدادات'] = [])).push([999, { key: 'notify', value: 0 }]); const r = go(b, N, 'coach', 'myAlerts'); return r.on === false && !r.list.length; })());
  const q = copy(base); is('التذكير بالتسميع مش مطلوب في الترم الأول', go(q, DAY.open, 'coord', 'followClass', A.name).tasksLog.every((x) => x.tasks.familyAsk.v === 'مش مطلوب')); is('ومفيش إشعارات مهام لحلقات الترم المقفول', !(go(copy(shut), DAY.closed, 'coach', 'myAlerts').list || []).length);
  const h = helpDar(app), on = go(h.b, '2027-02-07T12:00:00+02:00', RD.coachONL, 'myAlerts').list.filter((x) => x.key.startsWith('task|')); is('الأونلاين: النيوزليتر والتسميع مرة في الأسبوع (بعد الجزء التاني)', on.filter((x) => /newsletter|familyAsk/.test(x.key)).every((x) => +x.act.n % 2 === 0), on.map((x) => x.key)); }

// ---------- 13) نسخة التدريب ودليل المدرّب (v8.0) ----------
{ const F = (f) => new URL('../' + f, import.meta.url), txt = (f) => fs.readFileSync(F(f), 'utf8'), { TASKS } = await import('../help/tasks.mjs'), { createHash } = await import('crypto'), { helpTeens, helpDar } = await import('./world-help.mjs'), { ENGINE_SRC } = await import('../demo/build.mjs'), T = new Function(txt('help/training.js').replace(/^if \(typeof module.*$/m, '') + ';return TRAIN;')();
  for (const [n, f] of [['teens', helpTeens], ['dar', helpDar]]) is(`نسخة التدريب: بيانات ${n} آخر نسخة (لو فشل: node demo/build.mjs)`, JSON.stringify(f(app)) === txt(`demo/${n}.json`));
  is('نسخة التدريب: engine.js آخر نسخة (لو فشل: node demo/build.mjs)', txt('demo/engine.js').includes(createHash('sha1').update(ENGINE_SRC()).digest('hex')));
  const by = (id, s) => TASKS.find((t) => t.id === id && (!t.s || t.s === s)), dead = [], RL = { coachONL: 'coach', coordONL: 'coord' };
  for (const t of T.tracks) { t.plan.forEach((p) => { (p.tasks || []).forEach((id) => { if (!TASKS.some((x) => x.id === id)) dead.push(t.id + ':' + id); }); (p.ex || []).forEach((i) => { if (!t.ex[i]) dead.push(t.id + ' تمرين ' + i); }); }); is(`تدريب ${t.id}: كل التمارين في الخطة`, new Set(t.plan.flatMap((p) => p.ex || [])).size === t.ex.length);
    for (const s of t.sites) t.ex.forEach((x, i) => { const q = x.q && typeof x.q === 'object' ? x.q[s] : x.q, r = x.as || t.as, k = by(q, s); if (!k || !k.r.includes(RL[r] || r)) dead.push(`${t.id}/${s} تمرين ${i + 1}: ${q}`); }); }
  { const page = txt('index.html') + txt('hr.html'); for (const t of T.tracks) t.ex.forEach((x, i) => { for (const m of String(x.ok).matchAll(/did\('(\w+)'/g)) if (!page.includes(`call('${m[1]}'`)) dead.push(`${t.id} تمرين ${i + 1}: ${m[1]}`); for (const m of String(x.ok).matchAll(/more\('([^']+)'/g)) if (!txt('edge/Code.gs').includes(`name: '${m[1]}'`)) dead.push(m[1]); }); }
  is('دليل المدرّب: كل سؤال وتمرين موجود وللدور ده', !dead.length, dead);
  const flat = (x) => x.replace(/<[^>]*>/g, ' ').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D⏰⏳⬇↩↔ⓘ]/gu, '').replace(/['"+]/g, ' ').replace(/\s+/g, ' ').trim(), ui = flat(txt('index.html')) + flat(txt('hr.html')) + flat(txt('edge/Code.gs')) + flat(txt('training.html')), OK = ['هرد عليك النهارده', 'إيه الأخبار؟', 'محتاج يتحسن', 'تحسين الحفظ', 'محتاجين متابعة', 'كنزي', 'خطة طفل أكاديمية', 'حالة سلوك', 'رسايل جاهزة', 'اقتراح السيستم', 'مستني تأكيد', 'متأخر', 'برافو', 'ع', 'غ', 'ع اعتذر', 'غ غاب', 'ب مربي بديل', 'اختبار'], gone = new Set();
  for (const m of JSON.stringify(T).matchAll(/«([^»]+)»/g)) { const l = flat(m[1].replace(/…$/, '')); if (l.length > 1 && !OK.includes(l) && !ui.includes(l)) gone.add(m[1]); } is('دليل المدرّب: أسامي الزراير زي الواجهة', !gone.size, [...gone]);
  // المحرك نفسه شغال: دخول، وحلقة، وتمرين
  { const g = globalThis, f0 = g.fetch; g.fetch = async (u) => ({ ok: true, text: async () => txt(u) }); const N0 = g.__NOW, MK = new Function(txt('demo/engine.js') + ';return MK;')(); await MK.open('teens'); const l = MK.api('login', [R.coach]); is('نسخة التدريب: المربي بيدخل', l.ok && l.data.success, l); MK.reset('record'); is('نسخة التدريب: موقف «اتسجلت»', MK.has('سجل_الحلقات', (r) => r.cls === MK.info().c1 && +r.session === 8)); MK.reset(''); is('نسخة التدريب: من الأول', !MK.has('سجل_الحلقات', (r) => r.cls === MK.info().c1 && +r.session === 8));
    MK.reset('record'); MK.shift(1, 12); is('نسخة التدريب: بعد يوم تذكير النيوزليتر بيظهر', MK.api('myAlerts', [R.coach]).data.list.some((x) => /newsletter/.test(x.key) && /النهارده/.test(x.title))); await MK.open('hr'); is('نسخة التدريب: حضور المربين', MK.hrApi(JSON.stringify({ code: '60606060', action: 'bootstrap', payload: {} })).ok); g.fetch = f0; g.__NOW = N0; } }

// ---------- 14) نوع الحلقة: عادية / شغل مشروع / بريزنتيشن / نزول (v8.1) ----------
{ const { helpTeens, helpDar } = await import('./world-help.mjs'), w = helpTeens(app), NOW = '2027-03-06T20:00:00+02:00', W = (who, fn, ...a) => go(w.b, NOW, who, fn, ...a);
  const s0 = W('coach', 'getSession', w.c1, null, false), n = s0.session.n, ty = Object.fromEntries((s0.types || []).map((t) => [t.key, t])), Q = ['hifz', 'tajweed', 'maani'];
  is('تينز: 3 أنواع بمعاييرها', Object.keys(ty).join() === 'project,present,trip' && ty.project.criteria.map((c) => c.key).join() === 'y1,y2' && ty.present.criteria.length === 3 && ty.trip.criteria.map((c) => c.key).sort().join() === 'y2,y6,y7' && ty.trip.criteria.every((c) => c.max === 4 && c.na), s0.types);
  is('المعايير العادية ما فيهاش معايير النوع', !s0.criteria.some((c) => /^y/.test(c.key)) && s0.focus.length === 2 && !s0.focus.some((k) => /^y/.test(k)));
  const pay = (type, noQ, sc, base) => ({ date: '2027-03-06', stype: type, noQ, guests: [], qGuests: [], students: s0.students.map((s, i) => ({ code: s.code, att: i === 1 ? 'غائب' : 'حاضر', scores: { ...(base || { hifz: 4, tajweed: 3, maani: 5 }), ...sc }, follow: {}, notes: '', behavior: '', support: s0.session.support ? 'لأ' : '', project: s0.project ? { status: 'لسه', scores: {} } : null })) });
  const REG = Object.fromEntries(s0.criteria.filter((c) => c.na).map((c) => [c.key, 2])), ok1 = (b, p) => go(b, NOW, 'coach', 'saveSession', w.c1, n, p, false);
  const fixP = (p) => { const b = copy(w.b); let r = ok1(b, p); if (r.ERR && /المشروع/.test(r.ERR)) { const L = go(b, NOW, 'coach', 'login').projectStatuses || []; for (const x of L.filter((v) => v !== 'سلّم')) { p.students.forEach((s) => { s.project = { status: x, scores: {} }; }); r = ok1(b, p); if (!r.ERR) break; } } return { b, r }; };
  const pr = fixP(pay('project', false, { y1: 3, y2: 4, ...REG })); is('حلقة مشروع بتتحفظ', pr.r.status === 'ok', pr.r);
  const ev = (b) => b['سجل_التقييمات'].map((e) => e[1]).filter((e) => e.cls === w.c1 && Number(e.session) === n), lg = (b) => b['سجل_الحلقات'].map((e) => e[1]).filter((e) => e.cls === w.c1 && Number(e.session) === n)[0];
  is('النوع في سجل الحلقات، والدرجات في أعمدتها بس', lg(pr.b).stype === 'شغل مشروع' && ev(pr.b).filter((e) => e.att === 'حاضر').every((e) => e.y1 === 3 && e.y2 === 4 && e.hifz === 4 && !e.x1 && !e.ask), ev(pr.b)[0]);
  const sv = go(pr.b, NOW, 'coach', 'getSession', w.c1, n, false), fs1 = go(pr.b, NOW, 'coord', 'followSession', w.c1, n); is('العرض بعد الحفظ بمعايير النوع بس', sv.readonly && sv.saved.stype === 'شغل مشروع' && sv.criteria.map((c) => c.key).join() === 'hifz,tajweed,maani,y1,y2' && fs1.criteria.map((c) => c.key).join() === sv.criteria.map((c) => c.key).join() && fs1.saved.stype === 'شغل مشروع', sv.criteria);
  is('النوع في قايمة الحلقات والسجل', sv.sessions[n - 1].stype === 'شغل مشروع' && go(pr.b, NOW, 'coach', 'myHistory', w.c1, false).sessions.some((x) => x.n === n && x.stype === 'شغل مشروع'));
  const kid = ev(pr.b).find((e) => e.att === 'حاضر').student, C = (f, v) => go(pr.b, NOW, 'coord', 'correctEval', w.c1, n, kid, f, v); is('التصحيح بحدود معيار النوع', C('y1', '4').status === 'ok' && /من 1 لـ 4/.test(C('y1', '5').ERR || ''));
  const rep = go(pr.b, NOW, 'coord', 'studentReport', kid); is('تقرير الطالب فيه معايير النوع', rep.criteria.some((c) => c.key === 'y1' && c.name === 'تحمّل المسؤولية') && rep.averages.y1 === 4, rep.averages);
  const pg = (b) => JSON.stringify(go(b, NOW, 'coord', 'progress').groups.find((g) => g.cls === w.c1).domains.filter((d) => d.group !== 'قرآن')); is('تقدّم الأطفال: معايير الحلقات العادية ما اتأثرتش', !/تحمّل المسؤولية/.test(pg(pr.b)));
  const xl = go(pr.b, NOW, 'coord', 'exportData', w.c1).sheets.find((s) => s.name === 'التقييمات').rows[0], xl0 = go(copy(w.b), NOW, 'coord', 'exportData', w.c1).sheets.find((s) => s.name === 'التقييمات').rows[0]; is('Excel: معايير النوع بأساميها لو اتسجلت بس', xl.includes('تحمّل المسؤولية') && !xl.some((x) => /نوع الحلقة/.test(x)) && !xl0.some((x) => /نوع الحلقة|تحمّل/.test(x)), xl);
  const mm = go(pr.b, NOW, 'admin', 'monthlyReport', '2027-03'); is('التقرير الشهري بيسمّي معايير النوع', mm.criteriaNames.some((c) => c[0] === 'y1' && c[1] === 'تحمّل المسؤولية' && c[2] === 4), mm.criteriaNames);
  const pq = pay('trip', true, { y6: 3, y7: 2, y2: 4 }, {}), tr = fixP(pq); is('نزول من غير تسميع: القرآن NA ومش ناقص', tr.r.status === 'ok' && ev(tr.b).filter((e) => e.att === 'حاضر').every((e) => Q.every((k) => e[k] === 'NA') && !e.quranBy && e.y6 === 3) && ev(tr.b).filter((e) => e.att === 'غائب').every((e) => !e.hifz && !e.y6), tr.r);
  { const q0 = (go(copy(w.b), NOW, 'coord', 'followClass', w.c1).qPending || []).length, q1 = (go(tr.b, NOW, 'coord', 'followClass', w.c1).qPending || []).length; is('نزول من غير تسميع: مفيش «قرآن لسه ما اتسجلش»', q1 === q0, [q0, q1]); }
  const yes = pay('present', false, { y3: 3, y4: 3, y5: 2 }); yes.students[2].scores = { hifz: 4, tajweed: 3, maani: 5, y3: 'NA', y4: 'NA', y5: 'NA' }; const pe = fixP(yes); is('بريزنتيشن: اللي لسه ما عرضش NA', pe.r.status === 'ok' && ev(pe.b).some((e) => e.y3 === 'NA') && ev(pe.b).some((e) => e.y3 === 3), pe.r);
  is('معيار نوع ناقص بيترفض', /تقييم ناقص/.test(fixP(pay('present', false, { y3: 3 })).r.ERR || '')); is('نوع مش موجود بيترفض', /نوع الحلقة/.test(ok1(copy(w.b), pay('zzz', false, REG)).ERR || ''));
  const nq = fixP(pay('', true, REG, {})); is('«من غير تسميع» في الحلقة العادية ما بيعدّيش', /تقييم ناقص/.test(nq.r.ERR || ''), nq.r);
  const rg = fixP(pay('', false, REG)); is('الحلقة العادية زي ما هي', rg.r.status === 'ok' && !lg(rg.b).stype && ev(rg.b).filter((e) => e.att === 'حاضر').every((e) => !e.y1 && e.ask === 2), rg.r);
  const del = go(pr.b, NOW, 'coord', 'sessionDelete', w.c1, n, 'تجربة النوع'); if (!del.ERR) { const id = pr.b['حلقات_اتمسحت'].slice(-1)[0][1].id; is('مسح ورجوع حلقة ليها نوع', !lg(pr.b) && go(pr.b, NOW, 'coord', 'sessionRestore', id).status === 'ok' && lg(pr.b).stype === 'شغل مشروع' && ev(pr.b).some((e) => e.y1 === 3)); } else is('مسح حلقة ليها نوع', false, del);
  const h = helpDar(app), dcl = go(h.b, '2027-02-07T12:00:00+02:00', RD.coachONL, 'login'), dn = ((dcl.classes || [])[0] || {}).name; if (dn) is('دار: من غير أنواع', !(go(h.b, '2027-02-07T12:00:00+02:00', RD.coachONL, 'getSession', dn, null, false).types || []).length); else bad.push('دار: مفيش مجموعة للاختبار'); }

// ---------- 15) أمر النشر (edge/deploy-lib.mjs) ----------
{ const { buildBody, MARK } = await import('../edge/deploy-lib.mjs'), src = fs.readFileSync(new URL('../edge/Code.gs', import.meta.url), 'utf8'), gold = '// ====\n' + MARK + '\nfunction goldenX() { return 1; }\n', K = { APP_NAME: 'اسم', SHEET_ID: 'S1', PORTAL_URL: 'https://x.y/', AUTH_SECRET: 'sec$&ret' };
  const live = Object.entries(K).map(([k, v]) => `var ${k} = '${v}';`).join('\n') + '\n' + gold, out = buildBody(src, live), th = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  is('النشر: ثوابت المشروع من الكود الشغال', Object.entries(K).every(([k, v]) => out.includes(`var ${k} = '${v}';`)) && !/__AUTH_SECRET__|__SHEET_ID__/.test(out) && out.endsWith(gold.slice(gold.indexOf(MARK)))); is('النشر: من غير ثابت بيقف', /AUTH_SECRET/.test(th(() => buildBody(src, live.replace(/^var AUTH.*$/m, ''))))); is('النشر: دالة متكررة بتقف', /متكررة/.test(th(() => buildBody(src + '\nfunction login() {}\n', live)))); }

console.log(bad.length ? `❌ ${bad.length} فشل و${ok} نجح\n` + bad.map((x) => '  - ' + x).join('\n') : `✅ ${ok} اختبار نجحوا`); process.exit(bad.length ? 1 : 0);
