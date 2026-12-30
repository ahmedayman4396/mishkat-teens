// تشغيل كود السيرفر على بيانات في الذاكرة. b = { اسم التاب: [[رقم الصف, بيانات]] }
import fs from 'fs'; globalThis.__NOW=globalThis.__NOW||Date.parse('2026-12-30T19:30:00+02:00');
const {compile,instantiate,makeStore}=await import('./runtime.mjs');
export const CODE = new URL('../edge/Code.gs', import.meta.url);
export const load=(f)=>{f=f||CODE;const c=fs.readFileSync(f,'utf8');return {fac:compile(c),schema:c.match(/var SCHEMA = '([^']+)'/)[1]}};
export function apply(b,ops){for(const o of ops){const t=b[o.tab]||(b[o.tab]=[]);
 if(o.op==='append')t.push(...o.rows); else if(o.op==='update')t.find(e=>e[0]===o.r)[1]=o.data;
 else if(o.op==='set_cell'){const e=t.find(e=>e[0]===o.r);e[1]={...e[1],[o.key]:o.value};} else b[o.tab]=t.filter(e=>!o.rs.includes(e[0]));}}
export function run(app,b,fn,args,now){const N0=globalThis.__NOW;if(now)globalThis.__NOW=typeof now==='string'?Date.parse(now):now;try{const s=makeStore(b);const a=instantiate(app.fac,{store:s,props:{schema:app.schema}});const d=a.call(fn,args,'');apply(b,JSON.parse(JSON.stringify(s.ops)));return JSON.parse(JSON.stringify(d===undefined?null:d));}finally{globalThis.__NOW=N0}}
let k=0;
// نداء زي ما الواجهة بتنده بالظبط (بالصلاحيات وإخفاء الأكواد). بيرجّع الرد واللي اتكتب
export function call(app,b,fn,args,now){const N0=globalThis.__NOW;globalThis.__NOW=typeof now==='string'?Date.parse(now):(now||N0);try{const s=makeStore(b);const a=instantiate(app.fac,{store:s,props:{schema:app.schema}});const d=a.call(fn,args,'','10.0.'+((k++)>>8)+'.'+(k&255));apply(b,JSON.parse(JSON.stringify(s.ops)));return {d:JSON.parse(JSON.stringify(d===undefined?null:d)),ops:s.ops}}finally{globalThis.__NOW=N0}}
