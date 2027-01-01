// نسخة تجربة أونلاين، وبعدها النشر:
//   node tools/ship.mjs next          بيعمل كل الفحوصات، ويجهّز نسخة تجربة ببيانات وهمية في next/ (بتتفتح أونلاين من غير ما حد يحس)
//   node tools/ship.mjs live          بيعمل كل الفحوصات، ويتأكد إن اللي في next/ هو نفس اللي هينزل. بعده: git push، وبعده edge/deploy.mjs للسيرفر
// بعد الـ push: نسخة التجربة على https://ahmedayman4396.github.io/mishkat-teens/next/training.html?as=coord&s=teens
import fs from 'fs'; import crypto from 'crypto'; import path from 'path'; import { spawnSync } from 'child_process';
const ROOT = new URL('..', import.meta.url).pathname, mode = process.argv[2], FILES = ['index.html', 'hr.html', 'training.html', 'help/training.js', 'help.html', 'help/roles.js', 'present.html', 'help/present.js', 'help/qr.js', 'help/tasks.mjs', 'help/teens.json', 'help/dar.json', 'help/hr.json', 'demo/engine.js', 'demo/teens.json', 'demo/dar.json', 'edge/Code.gs', 'apps-script/hr-attendance/Code.gs', 'logo-teens.svg', 'logo-dar.svg'];
const hash = () => crypto.createHash('sha1').update(FILES.map((f) => fs.readFileSync(ROOT + f)).join('|')).digest('hex').slice(0, 12), V = ROOT + 'next/version.json';
if (!['next', 'live'].includes(mode)) { console.log('node tools/ship.mjs next | live'); process.exit(1); }
if (spawnSync(process.execPath, [ROOT + 'tools/check.mjs'], { stdio: 'inherit', cwd: ROOT }).status) process.exit(1);
if (mode === 'next') { fs.rmSync(ROOT + 'next', { recursive: true, force: true }); for (const f of FILES) { fs.mkdirSync(path.dirname(ROOT + 'next/' + f), { recursive: true }); fs.copyFileSync(ROOT + f, ROOT + 'next/' + f); } fs.writeFileSync(V, JSON.stringify({ hash: hash(), at: new Date().toISOString() })); console.log('✅ next/ جاهزة (' + hash() + '). اعمل commit على فرع أو على main، وجرّبها أونلاين.'); }
else { const v = fs.existsSync(V) ? JSON.parse(fs.readFileSync(V)) : {}; if (v.hash !== hash()) { console.log('❌ اللي في next/ مش هو اللي هينزل. اعمل: node tools/ship.mjs next وجرّبه الأول.'); process.exit(1); } console.log('✅ نفس النسخة اللي اتجربت (' + v.hash + '). انزل بيها.'); }
