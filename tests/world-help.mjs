// عالم وهمي مليان للمانيوال ولنسخة التدريب: الترم الثاني في الأسبوع 8، وفيه أمثلة لكل حاجة (غياب، بديل، زيارة، شكوى، اشتراك…)
import { build, R } from './world.mjs'; import { buildDar, RD } from './world-dar.mjs'; import { go, openClass, record } from './scenes.mjs';
const ok = (d, w) => { if (d && d.ERR) throw new Error(w + ': ' + d.ERR); return d; };
let rnd = 11; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
const NOTES = ['مشاركته اتحسنت النهارده', 'محتاج يراجع السورة في البيت', 'سأل أسئلة حلوة عن القصة', 'ساعد زميله في النشاط'];
const level = {}, fresh = () => { for (const k in level) delete level[k]; }; const pick = (absent, w) => (i, s) => { const base = level[s.code] ?? (level[s.code] = .55 + rand() * .4), ab = absent ? absent(i, s) : w % 2 === 0 && rand() < .1; return ab ? { att: 'غائب' } : { sup: base < .62, k: Math.min(1, Math.max(.35, base + (rand() - .5) * .25)), note: rand() < .12 ? NOTES[Math.floor(rand() * 4)] : '' }; };

const tdays = (b) => { const r = (b['الإعدادات'] || []).find((e) => e[1].key === 'tasksDays'); if (r) r[1].value = 10; };   // زي السيستم الشغال
export const NOW_TEENS = '2027-03-06T20:30:00+02:00';
export function helpTeens(app) {
  rnd = 11; fresh(); const b = build({ groups: 4, kids: 7, weeks: 13 }), old = b.__cls; delete b.__cls; const G = (now, who, fn, ...a) => ok(go(app, b, now, who, fn, ...a), fn), P = '2027-01-05T12:00:00+02:00', E = (tab) => b[tab] || (b[tab] = []), at = (d) => `2027-${d}T19:00:00+02:00`;
  b['الترمات'].find((e) => e[1].code === 'T26-1')[1].status = 'مقفول'; b['الترمات'] = b['الترمات'].filter((e) => !/^D26/.test(e[1].code)); b['البرامج'] = b['البرامج'].filter((e) => e[1].code === 'teens-main'); b['الأقسام'] = b['الأقسام'].filter((e) => e[1].code === 'teens'); b['المستويات'] = b['المستويات'].filter((e) => e[1].section === 'teens');
  E('أسعار_الاشتراك').push([2, { program: 'teens-main', branch: '', term: 'T27-1', price: 3000, note: '' }]);
  const T = 'T27-1', o = (branch, day, gender) => ({ term: T, branch, day, slot: '5:00', gender });
  const c1 = ok(openClass(app, b, P, 'coord', o('OCT', 'السبت', 'بنات'), 'coach'), 'c1').cls, c2 = ok(openClass(app, b, P, 'coord', o('OCT', 'الخميس', 'بنين'), 'coach2'), 'c2').cls, c3 = ok(openClass(app, b, P, 'coordTG', o('TG', 'السبت', 'بنات'), old[1].coach), 'c3').cls, c4 = ok(openClass(app, b, P, 'coordTG', o('TG', 'الخميس', 'بنين'), old[3].coach), 'c4').cls;
  for (const [who, c, ks] of [['coord', c1, old[0].ks], ['coord', c2, old[2].ks], ['coordTG', c3, old[1].ks], ['coordTG', c4, old[3].ks.slice(0, 5)]]) G(P, who, 'carrySave', T, c, ks);
  // الحلقات: كل المجموعات لحد الأسبوع 7، والخميس بنين أكتوبر ناقصه حلقتين
  const day = (w, thu) => new Date(Date.parse('2027-01-14T00:00:00+02:00') + ((w - 1) * 7 + (thu ? 0 : 2)) * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), gone = old[0].ks[2];
  for (let w = 1; w <= 7; w++) for (const [c, coach, thu] of [[c1, 'coach'], [c2, 'coach2', 1], [c3, old[1].coach], [c4, old[3].coach, 1]]) { if (c === c2 && w === 7) continue; ok(record(app, b, day(w, thu) + 'T21:30:00+02:00', coach, c, w, pick(c === c1 && w > 5 ? (i, s) => s.code === gone : null, w)), 'record ' + c + w); }
  // المهام (v8.0): متراجعة لحد الأسبوع 6 وفيها متأخر. حلقة 7: النيوزليتر اتبعت في ميعاده، واللينكات متأخرة، والتذكير بالتسميع لسه
  tdays(b); const TK = ['newsletter', 'reviewLinks', 'familyAsk'];
  for (let w = 1; w <= 6; w++) for (const [c, who, thu] of [[c1, 'coord'], [c2, 'coord', 1], [c3, 'coordTG'], [c4, 'coordTG', 1]]) for (const k of TK) if (c !== c2 || w > 3) G(day(w + 1, thu) + 'T10:00:00+02:00', who, 'followSetTask', c, w, k, w === 4 && k === 'reviewLinks' ? 'اتأخر' : 'تم');
  G('2027-02-28T17:00:00+02:00', 'coach', 'taskSent', c1, 7, 'newsletter'); G('2027-03-04T17:00:00+02:00', 'coach', 'taskSent', c1, 7, 'reviewLinks');
  for (const [c, co] of [[c3, old[1].coach], [c4, old[3].coach]]) for (const k of TK) G('2027-03-04T18:00:00+02:00', co, 'taskSent', c, 7, k);
  // تقييم الميد: نسخة من ميد الترم الأول
  const e1 = b['التقييمات'].find((e) => e[1].id === 'E1')[1], mid = { ...e1, id: 'E4', term: T, name: 'تقييم منتصف الترم الثاني', week: 7, classes: '', date: { $d: Date.parse('2027-02-27T12:00:00+02:00') }, created: { $d: Date.parse('2027-02-20T12:00:00+02:00') }, session: 7, dueHours: 240, due: '' }; E('التقييمات').push([5, mid]);
  const score = (who, c, now, n, send) => { const g = G(now, who, 'asmtGet', 'E4', c); const rows = g.students.slice(0, n).map((s, i) => { const data = {}; JSON.parse(mid.domains).forEach((d) => { if (d.ql && d.ql !== s.quran) return; const mx = d.max != null && d.max !== '' ? Number(d.max) : 4; data[d.k] = { v: Math.max(1, Math.round(mx * (.55 + rand() * .45))) }; }); return { student: s.code, att: 'حاضر', data }; }); return go(app, b, now, who, 'asmtScore', 'E4', c, rows, send); };
  ok(score(old[1].coach, c3, '2027-02-28T18:00:00+02:00', 7, true), 'asmt c3'); ok(score('coach', c1, '2027-02-28T19:00:00+02:00', 4, false), 'asmt c1');
  // اعتذار وبديل، زيارة صفية، تقييم منسق، اجتماعات، شكوى، خطة قرآن
  G('2027-03-05T12:00:00+02:00', 'coordTG', 'assignSub', c3, 8, old[3].coach, 'ظرف عائلي', old[1].coach);
  const vm = G(at('02-13'), 'coord', 'visitMeta'), vs = {}; vm.items.forEach((it, i) => { vs[it.key] = { v: 3 + (i % 3 === 0 ? 0 : 1) > 4 ? 4 : 3 + (i % 2) }; });
  G(at('02-13'), 'coord', 'saveVisit', c1, { kind: vm.kinds[0], stage: '', coach: 'هدى سالم', topic: 'اسم الله الودود', nStudents: 7, from: '17:00', to: '18:00', scores: vs, summary: 'حلقة منظمة وتفاعل البنات عالي', strengths: ['ربط النشاط بالآية', 'توزيع الوقت'], improve: ['مشاركة الهاديين'], plan: [], date: '2027-02-13' });
  const cm = G(at('02-14'), 'coord', 'coachEvalMeta'), cv = {}; cm.items.forEach((it, i) => { cv[it.key] = { v: 3 + (i % 2) }; }); G(at('02-14'), 'coord', 'saveCoachEval', R.coach, { from: '2027-01-14', to: '2027-02-14', scores: cv, strengths: ['بتحضّر كويس'], improve: ['تسجيل الحلقة بدري'], plan: [], notes: '' });
  for (const [d, kind, h] of [['01-10', 'تدريب', 3], ['02-01', 'المقرأة', 1], ['03-01', 'المقرأة', 1]]) G(at(d), 'coord', 'meetSave', { date: `2027-${d}`, kind, title: '', mode: 'أونلاين', hours: h, branch: 'OCT', rows: [{ coach: R.coach, att: 'حضر' }, { coach: R.coach2, att: d === '03-01' ? 'اعتذر' : 'حضر', note: '' }] });
  G(at('02-24'), 'coord', 'caseSave', 'complaint', { subject: old[0].ks[3], f: { cdate: '2027-02-24', topic: 'الحفظ', details: 'الأم شايفة إن الواجب كتير وعايزة نقسّمه', owner: 'منسق أكتوبر' } });
  G(at('02-25'), 'quranHead', 'caseSave', 'quran', { subject: old[0].ks[4], f: { goal: 'مراجعة أول 3 سور من جزء عم', weeks: 3, owner: 'منسق القرآن' } });
  // التسجيل: متاح، واقتراح من الفرونت ديسك، ومجموعة من غير مربي، واشتراكات ومدفوعات
  G(at('03-01'), 'coord', 'slotSave', { ...o('OCT', 'السبت', 'بنين'), slot: '3:00', level: 'السنة الأولى', capacity: 12, count: 1 });
  G(at('03-02'), 'desk', 'slotSave', { ...o('OCT', 'الجمعة', 'بنات'), slot: '4:00', level: 'السنة التانية', capacity: 10, kids: 5, note: '5 أهالي طلبوا الجمعة' });
  const s0 = G(at('03-02'), 'coord', 'slotSave', { ...o('OCT', 'الخميس', 'بنات'), slot: '6:00', level: 'السنة التانية', capacity: 12, count: 1 }); G(at('03-02'), 'desk', 'slotOpen', s0.id, {});
  old[0].ks.forEach((k, i) => { G(at('01-12'), 'desk', 'deskFee', k, T, { price: 3000, discount: i === 1 ? 10 : 0, discountReason: i === 1 ? 'خصم إخوات' : '', installments: i % 3 === 0 ? 2 : 1, note: '' }); if (i !== 2) G(at('01-12'), 'desk', 'deskPay', k, T, { amount: i % 3 === 0 ? 1500 : i === 1 ? 2700 : 3000, method: i % 2 ? 'إنستاباي' : 'كاش', date: '2027-01-12', kind: 'دفع', zoho: '', note: '' }); });
  return { b, now: NOW_TEENS, c1, c2, c3, c4, kid: old[0].ks[1], gone, old: old[0].name };
}

export const NOW_DAR = '2027-02-13T20:30:00+02:00';
export function helpDar(app) {
  rnd = 23; fresh(); const b = buildDar({ kids: 6, sat: true }), cls = b.__cls; delete b.__cls; const G = (now, who, fn, ...a) => ok(go(app, b, now, RD[who] || who, fn, ...a), fn), at = (d) => `2027-${d}T19:00:00+02:00`, E = (tab) => b[tab] || (b[tab] = []);
  b['الترمات'] = b['الترمات'].filter((e) => e[1].code !== 'D26-2'); E('أسعار_الاشتراك').push([2, { program: 'dar-main', branch: '', term: 'D27-1', price: 2500, note: '' }], [3, { program: 'dar-online', branch: '', term: 'O27-1', price: 1800, note: '' }]);
  // مجموعة ومربي تاني في أكتوبر (للضم والنقل والزيارات) + الأكاديمي والمحتوى
  const usr = (r, code, name, roles, branch, gender = 'ذكر') => b['المستخدمين'].push([r, { ...b['المستخدمين'][4][1], code, name, roles, branch, gender }]); usr(18, '70010004', 'سارة حمدي', 'مربي', 'OCT', 'أنثى'); usr(19, '90000004', 'الهيد الأكاديمي', 'هيد أكاديمي', ''); usr(20, '90000005', 'مسؤول المحتوى', 'مسؤول محتوى', '');
  { const now = '2027-01-15T12:00:00+02:00', name = 'تالت – السبت 1.00 – أكتوبر'; G(now, 'admin', 'saveClass', { name, branch: 'OCT', program: 'dar-main', level: 'تالت', day: 'السبت', slot: '1:00', coach: '70010004', assistant: '', quranSlot: '', quranTeach: '', quranTo: '' }, true);
    const ks = [['فريدة حازم رضا', '2019-03-12'], ['كنزي أدهم صبري', '2019-05-20'], ['لينا مروان حسن', '2019-07-08'], ['تيم عماد نبيل', '2019-02-25', 1], ['مازن باسم فؤاد', '2019-09-14', 1]].map(([n, birth, boy]) => G(now, 'admin', 'addStudent', name, { name: n, birth, quran: 'مقرر المستوى', gender: boy ? 'ولد' : 'بنت', from: 1, force: true }).code); cls.push({ name, branch: 'OCT', coach: '70010004', ks }); }
  const [A, B, O, C] = cls, d = (s, n) => new Date(Date.parse(s + 'T00:00:00+02:00') + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), gone = A.ks[2];
  for (let w = 1; w <= 4; w++) { ok(record(app, b, d('2027-01-16', (w - 1) * 7) + 'T21:30:00+02:00', RD.coach, A.name, w, pick(w > 2 ? (i, s) => s.code === gone : null, w)), 'A' + w); ok(record(app, b, d('2027-01-16', (w - 1) * 7) + 'T21:30:00+02:00', RD.coachTG, B.name, w, pick(null, w)), 'B' + w); ok(record(app, b, d('2027-01-16', (w - 1) * 7) + 'T21:40:00+02:00', '70010004', C.name, w, pick(null, w + 1)), 'C' + w); }
  for (let w = 1; w <= 5; w++) for (const p of [1, 2]) ok(record(app, b, d('2027-01-09', (w - 1) * 7 + (p === 1 ? 0 : 5)) + 'T21:30:00+02:00', RD.coachONL, O.name, (w - 1) * 2 + p, pick(null, p)), 'O' + w + p);
  tdays(b); const TK = ['newsletter', 'reviewLinks', 'familyAsk'];
  for (let w = 1; w <= 3; w++) for (const [c, who] of [[A, 'coord'], [C, 'coord'], [B, 'coordTG']]) for (const k of TK) if (c !== C) G(d('2027-01-16', w * 7) + 'T10:00:00+02:00', who, 'followSetTask', c.name, w, k, w === 2 && k === 'reviewLinks' ? 'اتأخر' : 'تم');
  for (let n = 1; n <= 8; n++) for (const k of n % 2 ? ['reviewLinks'] : TK) G('2027-02-09T10:00:00+02:00', 'coordONL', 'followSetTask', O.name, n, k, 'تم');
  G('2027-02-07T17:00:00+02:00', 'coach', 'taskSent', A.name, 4, 'newsletter'); G('2027-02-11T17:00:00+02:00', 'coach', 'taskSent', A.name, 4, 'reviewLinks'); for (const k of TK) for (const [c, co] of [[C, '70010004'], [B, RD.coachTG]]) G('2027-02-11T18:00:00+02:00', co, 'taskSent', c.name, 4, k);
  G(at('02-05'), 'coach', 'caseSave', 'weak', { subject: A.ks[4], f: { wtype: 'حفظ', reason: 'غياب', details: 'بينسى الآيات القديمة ومحتاج مراجعة قصيرة كل يوم', signs: 'لا ينطبق', cause: 'ضعف المتابعة المنزلية', solutions: 'مقطع صوتي للمراجعة مع الأم', nowAct: 'إشراك ولي الأمر', needFollow: 'نعم' } });
  G(at('02-10'), 'coord', 'caseSave', 'complaint', { subject: A.ks[3], f: { cdate: '2027-02-10', topic: 'الحفظ', details: 'الأم عايزة جدول المراجعة يوصلها أول الأسبوع', owner: 'منسق أكتوبر' } });
  for (const [x, kind, h] of [['01-12', 'تدريب', 3], ['02-01', 'المقرأة', 1]]) G(at(x), 'coord', 'meetSave', { date: `2027-${x}`, kind, title: '', mode: 'أونلاين', hours: h, branch: 'OCT', rows: [{ coach: RD.coach, att: 'حضر' }, { coach: '70010004', att: 'حضر' }] });
  G(at('02-11'), 'coord', 'slotSave', { term: 'D27-1', branch: 'OCT', level: 'تاني', day: 'السبت', slot: '11:00', gender: 'مختلط', capacity: 12, count: 1 }); G(at('02-11'), 'desk', 'slotSave', { term: 'D27-1', branch: 'OCT', level: 'تالت', day: 'الخميس', slot: '4:00', gender: 'مختلط', capacity: 10, kids: 4, note: '4 أهالي طلبوا الخميس' });
  A.ks.forEach((k, i) => { G(at('01-14'), 'desk', 'deskFee', k, 'D27-1', { price: 2500, discount: 0, discountReason: '', installments: i % 3 === 0 ? 2 : 1, note: '' }); if (i !== 2) G(at('01-14'), 'desk', 'deskPay', k, 'D27-1', { amount: i % 3 === 0 ? 1250 : 2500, method: i % 2 ? 'إنستاباي' : 'كاش', date: '2027-01-14', kind: 'دفع', zoho: '', note: '' }); });
  return { b, now: NOW_DAR, c1: A.name, c2: B.name, c4: C.name, on: O.name, kid: A.ks[1], gone, kids: A.ks };
}

// مواقف صغيرة فوق العالم المليان، لصور المانيوال: /reset?scene=…
// «🩺 صحة السيستم» في النسخة الوهمية: السجل الحقيقي في قاعدة البيانات، وهنا مثال (أسامي متألفة)
export const healthSample = (now) => { const at = (m) => new Date(now - m * 6e4).toISOString(); return { nights: [1, 2, 3, 4].map((d) => ({ day: new Date(now - d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), n: 1751 - d * 6, at: at(d * 1440) })), size: 51 * 1048576, rows: 1751, devices: 9, backup: at(640), push: at(25), days: [{ kind: 'client', d1: 1, d7: 1 }, { kind: 'msg', d1: 4, d7: 9 }],
  errors: [{ id: 3, at: at(95), n: 1, kind: 'client', fn: 'followClass', msg: 'الصفحة وقفت وهي بتفتح المجموعة', stack: 'index.html:2210:14', name: 'كريم عادل', role: 'مربي', page: 'coach/session', ua: 'Android Chrome', ms: null }, { id: 2, at: at(140), n: 4, kind: 'msg', fn: 'saveSession', msg: 'تقييم ناقص في «الحفظ»', stack: '', name: 'هدى سالم', role: 'مربي', page: '', ua: '', ms: 90 }] }; };
// v8.4: قبل التسجيل: طفل لسه من غير طلب، وطفلة جاية تجربة مع مربي c1، وولد مستني مكان وتحديد مستوى
const leads = (R1, T, desk, coordCap) => (app, w) => { const g = (who, fn, ...a) => ok(go(app, w.b, w.now, R1[who] || who, fn, ...a), fn), kid = (name, gender, birth) => g(desk, 'deskSaveStudent', { name, gender, birth, branch: 'OCT', force: true }).code;
  const c = w.b['المجموعات'].find((e) => e[1].name === w.c1)[1]; c.capacity = c.capacity || 12; kid('يحيى كريم سعد', 'ولد', T.b); const a = kid('تالا عمرو سامي', 'بنت', T.b), n = g(desk, 'leadGet', a, T.t).trials.find((x) => x.cls === w.c1); g(desk, 'leadSave', a, T.t, { wait: 1, tCls: w.c1, tSession: n.n, note: 'صاحبتها معانا في المجموعة' }); const z = kid('زين فادي مراد', 'ولد', T.b); g(desk, 'leadSave', z, T.t, { wait: 1, place: 1, note: 'كان في دار تحفيظ قبل كده' }); };
// v8.5: كو-كوتش مع مربي c1، تدريب فات وتدريب جاي، آراء المربيين في الحلقات، وأطفال ما كملوش
const team = (R1, o) => (app, w) => { const g = (now, who, fn, ...a) => ok(go(app, w.b, now, R1[who] || who, fn, ...a), fn), row = (t) => (w.b[t] = w.b[t] || []), nr = (t) => Math.max(1, ...row(t).map((e) => e[0])) + 1, day = (n) => new Date(Date.parse(w.now) + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const co = '70010009', u0 = w.b['المستخدمين'].find((e) => e[1].code === R1.coach)[1]; row('المستخدمين').push([nr('المستخدمين'), { ...u0, code: co, pin: '', name: 'نور الدين هشام', gender: 'ذكر', branch: 'OCT' }]);
  g(day(-20) + 'T12:00:00+02:00', 'coord', 'coSet', w.c1, co, true); g(day(-12) + 'T21:00:00+02:00', 'coach', 'coNote', co, w.c1, { did: ['استقبال الأطفال', 'قرآن مع مجموعة صغيرة'], good: 'صبور مع الأطفال وعارف أساميهم', next: 'يقدّم جزء صغير من المحتوى المرة الجاية' }); g(day(-5) + 'T21:00:00+02:00', 'coord', 'coNote', co, w.c1, { did: ['قدّم جزء من المحتوى'], good: 'بدأ بسؤال شد الأطفال', next: 'ياخد باله من الوقت', ready: 'قرّب' });
  const tr = { kind: 'تدريب', branch: 'OCT', mode: 'حضور', notes: '' }; g(o.past + 'T20:00:00+02:00', 'coord', 'meetSave', { ...tr, date: o.past, title: 'أهداف الترم ومحاوره', hours: 2, track: 'المنهج', at: '18:00', content: 'كل حلقة ليها هدف واحد واضح. ابدأ بسؤال من حياة الأطفال، وبعده الآية.', rows: [{ coach: R1.coach, att: 'حضر' }, { coach: o.c2, att: 'اعتذر', note: 'سفر' }] }); g(w.now, 'coord', 'meetSave', { ...tr, date: day(3), title: 'التعلم باللعب والسؤال', hours: 2, track: 'استراتيجيات التعلم', at: '18:00', content: '', rows: [] });
  const say = { 2: ['القصة شدتهم جدًا', ''], 3: ['النشاط التاني أخد نص الوقت', 'محتاجين وقت أطول للنشاط'], 5: ['', 'الكلمات صعبة على الصغيرين'] }, up = (r) => row('ردود_الاستبيانات').push([nr('ردود_الاستبيانات'), r]);
  const tm = o.teams(w); tm.forEach(([cls, coach, lv], k) => { for (let n = 1; n <= o.n; n++) up({ time: { $d: Date.parse(day(-60 + n * 7) + 'T21:00:00+02:00') }, survey: 'coach', term: o.t, cls, session: n, level: lv, branch: 'OCT', coachCode: coach, coachName: '', child: '', answers: JSON.stringify({ overall: n === 3 ? 3 - k : 4 + ((n + k) % 2), fit: n === 5 ? 3 : 4 + (n % 2), plan: 4 + (k % 2), ppt: n === 3 ? '3' : '5', time: n === 3 ? 'لا' : 'نعم', ...(say[n] && say[n][k] ? { note: say[n][k] } : {}) }) }); });
  g(w.now, 'coord', 'sesMemoSave', o.p, tm[0][2], 3, { status: 'محتاجة تعديل', note: 'نشاط واحد بس بدل اتنين، ونبدأ بالقصة' }); g(w.now, 'coord', 'sesMemoSave', o.p, tm[0][2], o.n + 1, { status: 'اتعدّلت', note: 'ابدأ بالسؤال قبل الآية، والنشاط 10 دقايق بالكتير' });
  o.left(app, w, { g, row, nr }); };
// تلات أطفال ما كملوش: اتنين الفرونت ديسك كتب سببهم، وواحد لسه
const gone3 = (g, w, ks, t) => { g(w.now, 'desk', 'leftSave', t, ks[0], { reason: 'المواعيد مش مناسبة', note: 'الميعاد بيتعارض مع التمرين، وميعاد السبت يناسبهم', back: 'أيوه' }); g(w.now, 'desk', 'leftSave', t, ks[1], { reason: 'دراسة وامتحانات', note: '', back: 'ممكن' }); g(w.now, 'coord', 'leftSave', t, ks[1], { co: 'نكلمهم تاني بعد الامتحانات' }); g(w.now, 'coord', 'leftSend', t); };
const teamT = team(R, { p: 'teens-main', t: 'T27-1', n: 7, past: '2027-01-08', c2: R.coach2, teams: (w) => [[w.c1, R.coach, 'السنة الأولى'], [w.c2, R.coach2, 'السنة الأولى']],
  left(app, w, { g, row }) { const ks = row('تسجيل_الترم').filter((e) => e[1].term === 'T27-1' && e[1].cls === w.c2).slice(-3), del = new Set(ks.map((e) => e[0])); w.b['تسجيل_الترم'] = row('تسجيل_الترم').filter((e) => !del.has(e[0])); gone3(g, w, ks.map((e) => e[1].student), 'T27-1'); } });
const teamD = team(RD, { p: 'dar-main', t: 'D27-1', n: 4, past: '2027-01-12', c2: '70010004', teams: (w) => [[w.c1, RD.coach, 'أول'], [w.c4, '70010004', 'تالت']],
  left(app, w, { g, row, nr }) { row('الترمات').push([nr('الترمات'), { ...row('الترمات').find((e) => e[1].code === 'D27-1')[1], code: 'D26-2', name: 'الترم الأول 2026/2027', start: { $d: Date.parse('2026-09-19T00:00:00+02:00') }, status: 'مقفول' }]);
    const kids = [['سيف علاء منير', 'ولد'], ['ليان مازن شكري', 'بنت'], ['عبد الله طارق فهمي', 'ولد']].map(([name, gender]) => g(w.now, 'desk', 'deskSaveStudent', { name, gender, birth: '2020-06-10', branch: 'OCT', force: true }).code), nm = Object.fromEntries(row('الطلاب').map((e) => [e[1].code, e[1].name]));
    [...w.kids, ...kids].forEach((k) => row('تسجيل_الترم').push([nr('تسجيل_الترم'), { term: 'D26-2', cls: w.c1, student: k, studentName: nm[k], quran: '', from: 1, status: 'مسجل', by: '' }])); gone3(g, w, kids, 'D27-1'); } });
export const SCENES = {
  help: {
    team: teamT,
    lead: leads(R, { t: 'T27-1', b: '2013-05-05' }, 'desk'),
    record: (app, w) => ok(record(app, w.b, '2027-03-06T20:15:00+02:00', 'coach', w.c1, 8, pick(null, 1)), 'record'),
    pending: (app, w) => ok(go(app, w.b, w.now, 'coach', 'requestStudent', w.c1, 'ريتاج أحمد سمير', 8, ''), 'pending'),
    subme: (app, w) => ok(go(app, w.b, w.now, 'coordTG', 'assignSub', w.c3, 8, R.coach, 'ظرف عائلي'), 'subme'),
    join: (app, w) => { const m = ok(go(app, w.b, w.now, 'coord', 'splitMeta', w.c2, 8), 'splitMeta'); ok(go(app, w.b, w.now, 'coord', 'splitSave', w.c2, 8, [{ into: w.c1, kids: m.kids.map((k) => k.code) }], 'ظرف عائلي'), 'join'); },
    // ساعة القرآن: بنات أكتوبر والتجمع بيتبادلوا، كل مربية لمستوى
    qhour: (app, w) => { const set = (n, o) => Object.assign(w.b['المجموعات'].find((e) => e[1].name === n)[1], { quranSlot: 'بنات – السبت', ...o }), lv = (c, from, to) => w.b['تسجيل_الترم'].filter((e) => e[1].cls === c && e[1].term === 'T27-1').slice(from, to).forEach((e) => { e[1].quran = 'سورة الممتحنة'; }); set(w.c1, { quranTeach: 'جزء عم' }); set(w.c3, { quranTeach: 'سورة الممتحنة' }); lv(w.c1, 4, 6); lv(w.c3, 2, 7); },
  },
  'help-dar': {
    team: teamD,
    lead: leads(RD, { t: 'D27-1', b: '2019-05-05' }, 'desk'),
    record: (app, w) => ok(record(app, w.b, '2027-02-13T20:15:00+02:00', RD.coach, w.c1, 5, pick(null, 1)), 'record'),
    pending: (app, w) => ok(go(app, w.b, w.now, RD.coach, 'requestStudent', w.c1, 'ريتاج أحمد سمير', 5, ''), 'pending'),
    subme: (app, w) => ok(go(app, w.b, w.now, RD.coordTG, 'assignSub', w.c2, 5, RD.coach, 'ظرف عائلي'), 'subme'),
    join: (app, w) => { const m = ok(go(app, w.b, w.now, RD.coord, 'splitMeta', w.c4, 5), 'splitMeta'); ok(go(app, w.b, w.now, RD.coord, 'splitSave', w.c4, 5, [{ into: w.c1, kids: m.kids.map((k) => k.code) }], 'ظرف عائلي'), 'join'); },
    exams: (app, w) => { ok(record(app, w.b, '2027-02-13T21:00:00+02:00', RD.coach, w.c1, 5, pick(null, 1)), 'record');
      w.kids.forEach((k, i) => ok(go(app, w.b, '2027-02-20T19:00:00+02:00', RD.coach, 'saveExam', w.c1, 'ميد', k, { att: 'حاضر', q: [3 + (i % 2), 4, 3], h: [3.5, 4.5 - (i % 3) * .5], t: [0, .5 + (i % 2) * .5] }), 'exam')); },
  },
};
