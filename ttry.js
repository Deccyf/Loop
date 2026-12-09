// Tries answers against a SQL Server task's checker:   node ttry.js cases.json [verbose]
// cases.json: [ { "at": "t9l1#8", "want": true, "name": "…", "code": "…" }, … ]   code may be "@sol" or "@starter".
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-tsql.js', 'ext-tsql3.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), course = vm.runInContext('COURSE_TSQL', c), steps = {};
course.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = s; })));
(async () => {
  let ok = 0, bad = 0;
  for (const t of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
    const s = steps[t.at]; if (!s || !s.sol) { console.log('no such task ' + t.at); bad++; continue; }
    const code = t.code === '@sol' ? s.sol : t.code === '@starter' ? (s.starter || '') : t.code;
    const r = await K.tsql.check(s, code, x => K.tsql.run(x, { setup: s.setup || course.setup }));
    const why = r.ok ? 'passed' : 'failed: ' + (r.msg || (r.kind === 'err' ? r.res.err : r.kind + ' got[' + String(r.got).replace(/\n/g, ' / ').slice(0, 150) + ']'));
    if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' (' + (t.name || '') + '): ' + why.slice(0, 330)); }
    if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + (t.name || '') + ' -> ' + why.slice(0, 200));
  }
  console.log(ok + ' as expected, ' + bad + ' not');
})().catch(e => { console.error('crashed:', e); process.exit(2); });
