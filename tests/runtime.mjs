// نفس runtime بتاع السيرفر، بس الساعة بنتحكم فيها (globalThis.__NOW) علشان نجرّب أي يوم في الترم
import fs from 'fs';
let s = fs.readFileSync(new URL('../edge/portal/runtime.mjs', import.meta.url), 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('runtime.mjs اتغيّر: ' + a); s = s.replace(a, b); };
rep('if (a.length === 0) { super(); return; }', 'if (a.length === 0) { super(globalThis.__NOW || NativeDate.now()); return; }');
rep('static now() { return NativeDate.now(); }', 'static now() { return globalThis.__NOW || NativeDate.now(); }');
export const { compile, instantiate, makeStore } = await import('data:text/javascript;base64,' + Buffer.from(s).toString('base64'));
