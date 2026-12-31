// نسخة التدريب: نفس كود السيرفر شغال جوه المتصفح على بيانات وهمية. بيتبني بأمر: node demo/build.mjs  →  demo/engine.js
import { load, call } from '../tests/lib.mjs'; import { SCENES, healthSample } from '../tests/world-help.mjs'; import { hrApp, NOW_HR } from '../tests/world-hr.mjs';
const text = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('تعذر التحميل'); return r.text(); });
const copy = (x) => JSON.parse(JSON.stringify(x)), W = {}; let app = null, hr = null, base = 0, t0 = 0, cur = '';
const now = () => base + Date.now() - t0;
// بيجهّز سيستم: teens / dar / hr
export async function open(site) {
  if (site === 'hr') { if (!hr) { globalThis.__HRCODE = await text('apps-script/hr-attendance/Code.gs'); hr = hrApp(now); } }
  else { if (!app) app = load(await text('edge/Code.gs')); if (!W[site]) W[site] = JSON.parse(await text(`demo/${site}.json`)); }
  cur = site; reset();
}
export function reset(scene, at) {
  base = Date.parse(at || (cur === 'hr' ? NOW_HR : W[cur].now)); t0 = Date.now(); if (cur === 'hr') { hr.reset(); return; }
  W[cur].b = copy(W[cur].b0 || (W[cur].b0 = W[cur].b)); const f = scene && SCENES[cur === 'dar' ? 'help-dar' : 'help'][scene]; if (f) f(app, W[cur]);
}
export const shift = (days, hour) => { const d = new Date(now() + days * 864e5); if (hour !== undefined) { const c = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(d)); d.setTime(d.getTime() + (hour - c) * 36e5); } base = d.getTime(); t0 = Date.now(); };
export function api(fn, args) { try { const data = call(app, W[cur].b, fn, args, now()).d; return { ok: true, data: fn === 'sysHealth' ? { ...data, ...healthSample(Date.now()) } : data, ms: 1 }; } catch (e) { return { ok: false, error: e.message }; } }
export const hrApi = (body) => JSON.parse(hr.post(body));
// للتمارين: السيستم يعرف لوحده إن التمرين اتعمل
export const info = () => (cur === 'hr' ? {} : W[cur]);
export const has = (tab, f) => cur !== 'hr' && (W[cur].b[tab] || []).some((e) => f(e[1]));
export const count = (tab) => (cur === 'hr' ? 0 : (W[cur].b[tab] || []).length);
export const counts = () => (cur === 'hr' ? {} : Object.fromEntries(Object.keys(W[cur].b).map((k) => [k, W[cur].b[k].length])));
export { now };
