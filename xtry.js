// Tries answers against an Excel task's checker:   node xtry.js cases.json [verbose]
// cases.json: [ { "at": "x9l1#8", "want": true, "code": "=…" }, … ]   want: should this answer pass?   code may be "@sol".
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-excel.js', 'ext-excel3.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const X = vm.runInContext('CORE.xl', c), course = vm.runInContext('COURSE_XL', c), steps = {};
course.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = s; })));
let ok = 0, bad = 0;
JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).forEach(t => {
  const s = steps[t.at]; if (!s || !s.sol) { console.log('no such task ' + t.at); bad++; return; }
  const r = X.check(s, t.code === '@sol' ? s.sol : t.code);
  if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' ' + t.code + ': ' + (r.ok ? 'passed' : 'failed: ' + r.msg).slice(0, 300)); }
  if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + t.code + ' -> ' + r.msg);
});
console.log(ok + ' as expected, ' + bad + ' not');
