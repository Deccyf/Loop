/* Tries other answers to the Excel tasks against their own checker, without a browser: right ones must pass, wrong ones must fail.
   node xlcases.js xlcases-x.json      a list of { lesson, step (1-based), name, code, want: "ok" | "no", has } */
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-excel.js', 'ext-excel3.js', 'ext-excel4.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const X = vm.runInContext('CORE.xl', c), course = vm.runInContext('COURSE_XL', c), cases = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let bad = 0;
['ext-excel5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));      // Level 5, units 17 to 20, which the default checks too
cases.forEach(k => {
  let s = null; course.units.forEach(u => u.lessons.forEach(l => { if (l.id === k.lesson) s = l.steps[k.step - 1]; }));
  const tag = k.lesson + '#' + k.step + ' ' + k.name;
  if (!s || s.t !== 'code') { bad++; console.log('BROKEN  ' + tag + ': no such task'); return; }
  const r = X.check(s, k.code), got = r.ok ? 'ok' : 'no', fine = got === k.want && (!k.has || String(r.msg || '').toLowerCase().indexOf(k.has.toLowerCase()) >= 0);
  if (!fine) bad++;
  console.log((fine ? 'as expected  ' : 'SURPRISE     ') + tag + ' -> ' + got + (r.msg ? ': ' + r.msg.slice(0, 160) : ''));
});
console.log('\n' + cases.length + ' cases, ' + bad + ' not as expected');
process.exit(bad ? 1 : 0);
