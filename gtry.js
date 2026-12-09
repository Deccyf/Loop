// Tries answers against a Git task's checker:   node gtry.js cases.json [verbose]
// cases.json: [ { "at": "g9l1#8", "want": true, "code": "..." }, … ]   want: should this answer pass?   code may be "@sol", "@starter", or begin "@starter\n" / "@sol\n" to add lines to either.
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-git.js', 'ext-git3.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const G = vm.runInContext('CORE.git', c), course = vm.runInContext('COURSE_GIT', c), steps = {};
course.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = s; })));
let ok = 0, bad = 0;
JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).forEach(t => {
  const s = steps[t.at]; if (!s || !s.sol) { console.log('no such task ' + t.at); bad++; return; }
  const src = String(t.code).replace(/^@sol/, s.sol).replace(/^@starter/, s.starter || '');
  const r = G.check(s, src);
  if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' (' + (t.name || '') + '): ' + (r.ok ? 'passed' : 'failed: ' + r.msg).slice(0, 300)); }
  if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + (t.name || '') + ' -> ' + r.msg);
});
console.log(ok + ' as expected, ' + bad + ' not');
