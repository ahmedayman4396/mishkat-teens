// بيبني نسخة التدريب: demo/engine.js (نفس كود الاختبارات بس للمتصفح) و demo/teens.json و demo/dar.json (البيانات الوهمية)
//   npm i esbuild     وبعدين     node demo/build.mjs        (MODS=مسار لو esbuild متسطّب في مكان تاني)
import { createRequire } from 'module'; import fs from 'fs'; import { load } from '../tests/lib.mjs'; import { helpTeens, helpDar } from '../tests/world-help.mjs'; import { R as RR } from '../tests/world.mjs'; import { RD } from '../tests/world-dar.mjs';
import crypto from 'crypto'; import { pathToFileURL } from 'url';
const ROOT = new URL('..', import.meta.url).pathname;
// بصمة الملفات اللي المحرك بيتبني منها: tests/run.mjs بيقول لو محتاج يتبني من جديد
export const ENGINE_SRC = () => ['demo/entry.mjs', 'tests/lib.mjs', 'tests/scenes.mjs', 'tests/world-help.mjs', 'tests/world-hr.mjs', 'edge/portal/runtime.mjs'].map((f) => fs.readFileSync(ROOT + f, 'utf8')).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
async function main() { const app = load();
for (const [n, f] of [['teens', helpTeens], ['dar', helpDar]]) { const s = JSON.stringify(f(app)); fs.writeFileSync(`${ROOT}demo/${n}.json`, s); console.log(n, (s.length / 1024).toFixed(0) + ' KB'); }
// بدايل صغيرة للمتصفح. التوقيع (HMAC) للدخول بجوجل بس، ومش موجود في التدريب
const SHIM = { fs: 'export default {};', crypto: "export const createHmac = () => { throw new Error('مش متاح في نسخة التدريب'); };", buffer: "export const Buffer = { from() { throw new Error('مش متاح في نسخة التدريب'); } };",
  vm: "export default { createContext: (o) => o, runInContext(code, c) { const k = Object.keys(c); new Function('globalThis', ...k, code)(c, ...k.map((x) => c[x])); } };" };
if (process.argv[2] !== 'data') {
  const { build } = createRequire(process.env.MODS || import.meta.url)('esbuild'), js = (contents, resolveDir) => ({ contents, loader: 'js', resolveDir });
  const rt = () => { let s = fs.readFileSync(ROOT + 'edge/portal/runtime.mjs', 'utf8'); const rep = (a, b) => { if (!s.includes(a)) throw new Error('runtime.mjs اتغيّر: ' + a); s = s.replace(a, b); };
    rep('if (a.length === 0) { super(); return; }', 'if (a.length === 0) { super(globalThis.__NOW || NativeDate.now()); return; }'); rep('static now() { return NativeDate.now(); }', 'static now() { return globalThis.__NOW || NativeDate.now(); }'); return s; };
  await build({ entryPoints: [ROOT + 'demo/entry.mjs'], outfile: ROOT + 'demo/engine.js', bundle: true, format: 'iife', globalName: 'MK', target: 'es2022', minify: true, legalComments: 'none', banner: { js: '/* ' + crypto.createHash('sha1').update(ENGINE_SRC()).digest('hex') + ' */' }, charset: 'utf8', plugins: [{ name: 'web', setup(b) {
    b.onResolve({ filter: /^(node:)?(fs|vm|crypto|buffer)$/ }, (a) => ({ path: a.path.replace('node:', ''), namespace: 'web' })); b.onLoad({ filter: /.*/, namespace: 'web' }, (a) => js(SHIM[a.path]));
    b.onLoad({ filter: /edge\/portal\/runtime\.mjs$/ }, () => js(rt(), ROOT + 'edge/portal'));
    b.onLoad({ filter: /tests\/lib\.mjs$/ }, () => { let s = fs.readFileSync(ROOT + 'tests/lib.mjs', 'utf8'); s = s.replace(/^import fs.*\n/m, '').replace(/^const \{compile.*\n/m, "import {compile,instantiate,makeStore} from '../edge/portal/runtime.mjs';\n").replace(/^export const CODE.*\n/m, '').replace(/^export const load=.*\n/m, "export const load=(c)=>({fac:compile(c),schema:c.match(/var SCHEMA = '([^']+)'/)[1]});\n"); if (/fs\.|import\.meta/.test(s)) throw new Error('tests/lib.mjs اتغيّر'); return js(s, ROOT + 'tests'); });
    b.onLoad({ filter: /tests\/world-hr\.mjs$/ }, () => { let s = fs.readFileSync(ROOT + 'tests/world-hr.mjs', 'utf8').replace("process.env.TZ = 'Africa/Cairo';", '').replace("new URL('../apps-script/hr-attendance/Code.gs', import.meta.url)", "''").replace("fs.readFileSync(CODE, 'utf8')", 'globalThis.__HRCODE'); return js(s, ROOT + 'tests'); });
    b.onLoad({ filter: /tests\/(world|world-dar)\.mjs$/ }, () => js('export const R = ' + JSON.stringify(RR) + ', RD = ' + JSON.stringify(RD) + '; export const build = 0, buildDar = 0;')); } }] });
  console.log('engine.js', (fs.statSync(ROOT + 'demo/engine.js').size / 1024).toFixed(0) + ' KB');
}
}
