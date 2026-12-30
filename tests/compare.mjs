// مقارنة كل شاشات القراية لكل مستخدم بين نسختين من السيرفر على نفس البيانات، قبل أي نشر:
//   node tests/compare.mjs <الكود القديم> <الكود الجديد> [بيانات.json]
// من غير ملف بيانات بيشتغل على العالم الوهمي. لو هتستخدم نسخة من البيانات الحقيقية: برا الريبو، وامسحها أول ما تخلص.
import fs from 'fs'; import { load, call } from './lib.mjs'; import { build } from './world.mjs';
const [, , fa, fb, data, now = '2026-12-10T20:00:00+02:00'] = process.argv; const X = load(fa), Y = load(fb); let D;
if (data) D = JSON.parse(fs.readFileSync(data)); else { D = build({ groups: 4, kids: 8, weeks: 13 }); delete D.__cls; }
const G = (t) => (D[t] || []).map((e) => e[1]), users = G('المستخدمين').filter((u) => u.active !== 'لا'), cls = G('المجموعات'), asm = G('التقييمات').map((a) => a.id), kids = [...new Set(G('تسجيل_الترم').map((e) => e.student))], calls = [];
for (const u of users) { const k = String(u.pin || u.code), staff = /أدمن|منسق|جودة|مدير|هيد|محتوى/.test(String(u.roles));
  for (const f of ['login', 'followHome', 'asmtHome', 'progress', 'qualityBoard', 'casesHome', 'myTodo', 'quranHome', 'certClasses', 'adminTerms', 'visitMeta', 'coordEvalMeta', 'coachEvalMeta', 'classAdmin', 'myWarns', 'myMeetings', 'myQuranEvals', 'kpiAdmin', 'kpiTrack', 'holidayList', 'coachNudges', 'planTodo', 'absenceWatch', 'absenceMine', 'myExtra', 'subLog', 'classNews', 'substituteClasses', 'cfgList', 'asmtMeta']) calls.push([f, [k]]);
  for (const a of [0, -1, -3, -6]) calls.push(['followDashboard', [k, a]]); for (const a of ['mid', 'final', 'all']) calls.push(['gradeBoard', [k, a]]); for (const a of ['', '2026-10', '2026-11']) calls.push(['coachKpis', [k, a]]); for (const a of asm) calls.push(['asmtReport', [k, a]]);
  calls.push(['monthlyReport', [k, '2026-11']], ['meetHome', [k, 'all']], ['coordBoard', [k, '2026-09-01', '2026-12-30']], ['coachSessions', [k, '2026-11-01', '2026-12-31']], ['exportData', [k, '']], ['surveyResults', [k, 'coach']], ['deskHome', [k, 'T27-1']]);
  for (const c of cls) { const mine = c.coach === u.code || c.assistant === u.code; if (!staff && !mine) continue; for (const f of ['followClass', 'classStudents', 'certData', 'visitHistory', 'classWarns', 'classSubs', 'quranClass']) calls.push([f, [k, c.name]]); for (const s of [6, 7, 9, 12, 13]) { calls.push(['followSession', [k, c.name, s]]); if (mine) calls.push(['getSession', [k, c.name, s, false]]); } for (const a of asm) calls.push(['asmtGet', [k, a, c.name]]); }
  if (staff) for (const s of kids) calls.push(['studentReport', [k, s]]); }
const go = (app, c) => { try { return JSON.stringify(call(app, D, c[0], c[1], now).d); } catch (e) { return 'ERR ' + e.message; } };
// خانة زيادة في الجديد = عادي. خانة قديمة اتغيّرت أو اختفت = مختلف (وبيتكتب مكانها)
const diff = (x, y, at = '') => { if (x === y) return ''; if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x) !== Array.isArray(y) || Array.isArray(x) && x.length !== y.length) return `${at}: ${JSON.stringify(x) ?? 'مفيش'} ← ${JSON.stringify(y) ?? 'مفيش'}`; for (const k of Object.keys(x)) { const d = diff(x[k], y[k], at + '.' + k); if (d) return d; } return ''; };
let same = 0, more = 0; const dif = {};
for (const c of calls) { const x = go(X, c), y = go(Y, c); if (x === y) { same++; continue; } const d = x.startsWith('ERR') || y.startsWith('ERR') ? `${x.slice(0, 90)} ← ${y.slice(0, 90)}` : diff(JSON.parse(x), JSON.parse(y)); if (!d) more++; else (dif[c[0]] = dif[c[0]] || []).push(d.slice(0, 200)); }
console.log(`شاشات ${calls.length} • متطابق ${same} • فيه خانات زيادة بس ${more} • مختلف ${calls.length - same - more}`); for (const f in dif) console.log('  ', f, dif[f].length, '| مثال:', dif[f][0]);
