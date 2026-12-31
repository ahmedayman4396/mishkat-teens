// مواقف جاهزة على العالم الوهمي: الترم الثاني بمجموعاته، وبرنامج رمضان جنبه
import { R } from './world.mjs'; import { call } from './lib.mjs';
export const go = (app, b, now, who, fn, ...a) => { try { return call(app, b, fn, [R[who] || who, ...a], now).d; } catch (e) { return { ERR: e.message }; } };
// فتح مجموعة: المنسق بيتيحها وبيفتحها بمربيها
export function openClass(app, b, now, who, o, coach) { const s = go(app, b, now, who, 'slotSave', { level: 'السنة الأولى', capacity: 12, count: 1, ...o }); return s.ERR ? s : go(app, b, now, who, 'slotOpen', s.id, { coach: R[coach] || coach || '' }); }
// تسجيل حلقة كاملة زي المربي. pick(i, student) بترجع { att, k } — k نسبة الدرجة من النهاية
export function record(app, b, now, who, cls, n, pick = () => ({})) {
  const g = go(app, b, now, who, 'getSession', cls, n, false); if (!g.students) return g;
  const students = g.students.map((s, i) => { const p = pick(i, s), ab = p.att === 'غائب', scores = {}; (g.criteriaByBand[s.band] || g.criteria).forEach((c) => { const na = g.focus && c.na && !g.focus.includes(c.key); scores[c.key] = ab ? '' : na ? 'NA' : Math.max(c.min || 1, Math.round(c.max * (p.k || .9))); });
    return { code: s.code, att: p.att || 'حاضر', scores, follow: {}, notes: p.note || '', behavior: '', absReason: '', project: {}, support: g.session.support ? (p.sup ? 'نعم' : 'لأ') : '' }; });
  return go(app, b, now, who, 'saveSession', cls, n, { date: now.slice(0, 10), tasks: {}, qGuests: [], guests: [], students }, false);
}
// الترم الثاني (T27-1): مجموعة في كل فرع بأطفال الترم الأول
export function term2(app, b, cls, now = '2027-01-08T12:00:00+02:00') {
  b['الترمات'].find((e) => e[1].code === 'T26-1')[1].status = 'مقفول';
  const o = { term: 'T27-1', day: 'السبت', slot: '5:00', gender: 'بنات' }, oct = openClass(app, b, now, 'coord', { ...o, branch: 'OCT' }, 'coach'), tg = openClass(app, b, now, 'coordTG', { ...o, branch: 'TG' }, cls[1].coach);
  go(app, b, now, 'coord', 'carrySave', 'T27-1', oct.cls, cls[0].ks); go(app, b, now, 'coordTG', 'carrySave', 'T27-1', tg.cls, cls[1].ks); return { oct: oct.cls, tg: tg.cls };
}
// برنامج رمضان جنب الترم: 4 أسابيع × 3 حلقات × ساعتين، في الفرعين
export const RAMADAN = { name: 'برنامج رمضان', section: 'teens', type: 'صغير', weeks: 4, days: 3, hours: 2, start: '2027-02-08' };
export function ramadan(app, b, cls, now = '2027-01-25T12:00:00+02:00', name = RAMADAN.name) {   // أي برنامج صغير جنب الترم
  const p = go(app, b, now, 'admin', 'adminSaveProgram', { ...RAMADAN, name }), o = { term: p.term, slot: '8:30', gender: 'بنات' };
  const oct = openClass(app, b, now, 'coord', { ...o, branch: 'OCT', day: 'السبت + الاتنين + الأربع' }, 'coach'), tg = openClass(app, b, now, 'coordTG', { ...o, branch: 'TG', day: 'الأحد + التلات + الخميس' }, cls[1].coach);
  go(app, b, now, 'coord', 'carrySave', p.term, oct.cls, cls[0].ks.slice(0, 5)); go(app, b, now, 'coordTG', 'carrySave', p.term, tg.cls, cls[1].ks.slice(0, 5)); return { program: p.code, term: p.term, oct: oct.cls, tg: tg.cls };
}
