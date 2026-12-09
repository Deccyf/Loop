/* Tries changed versions of terminal model answers against their tasks' own checker, without a browser.
   node shcases.js shcases-x.json      a list of { lesson, step (1-based), name, sub: [[find, replace], …] or code, from: "starter", want: "ok" | "no", has } */
const fs = require('fs'), vm = require('vm');
const ctx = { console, window: {} }; vm.createContext(ctx);
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(require('./course-files.js')(__dirname)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), ctx, { filename: f }));
const SH = ctx.LOOP_SH, cases = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const courses = ['COURSE_LINUX', 'COURSE_NET', 'COURSE_SEC'].map(n => [ctx[n], { COURSE_LINUX: 'sh', COURSE_NET: 'net', COURSE_SEC: 'sec' }[n]]).filter(x => x[0]);
let bad = 0;
for (const k of cases) {
  let s = null, world = 'sh';
  courses.forEach(([C, w]) => C.units.forEach(u => u.lessons.forEach(l => { if (l.id === k.lesson) { s = l.steps[k.step - 1]; world = w; } })));
  const tag = k.lesson + '#' + k.step + ' ' + k.name;
  if (!s || !s.sol) { bad++; console.log('BROKEN  ' + tag + ': no such task'); continue; }
  let code = k.code !== undefined ? k.code : (k.from === 'starter' ? s.starter : s.sol), miss = null;
  (k.sub || []).forEach(p => { if (code.indexOf(p[0]) < 0) miss = p[0]; else code = code.split(p[0]).join(p[1]); });
  if (miss) { bad++; console.log('BROKEN  ' + tag + ': nothing to replace: ' + miss.slice(0, 60)); continue; }
  const r = SH.check(s, code, world), got = r.ok ? 'ok' : 'no', fine = got === k.want && (!k.has || String(r.msg || '').toLowerCase().indexOf(k.has.toLowerCase()) >= 0);
  if (!fine) bad++;
  console.log((fine ? 'as expected  ' : 'SURPRISE     ') + tag + ' -> ' + got + (r.msg ? ': ' + String(r.msg).slice(0, 200) : ''));
}
console.log('\n' + cases.length + ' cases, ' + bad + ' not as expected');
process.exit(bad ? 1 : 0);
