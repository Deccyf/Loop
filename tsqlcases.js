/* Tries changed versions of SQL Server model answers against their tasks' own checker, without a browser.
   node tsqlcases.js tsqlcases-x.json      a list of { lesson, step (1-based), name, sub: [[find, replace], …] or code, from: "starter", want: "ok" | "no", has } */
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, unescape, encodeURIComponent }; c.self = c; c.globalThis = c; vm.createContext(c);
['sval.patched.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-tsql.js', 'ext-tsql3.js', 'ext-tsql4.js', 'ext-tsql5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), course = vm.runInContext('COURSE_TSQL', c), cases = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => {
  let bad = 0;
  for (const k of cases) {
    let s = null; course.units.forEach(u => u.lessons.forEach(l => { if (l.id === k.lesson) s = l.steps[k.step - 1]; }));
    const tag = k.lesson + '#' + k.step + ' ' + k.name;
    if (!s || !s.sol) { bad++; console.log('BROKEN  ' + tag + ': no such task'); continue; }
    let code = k.code !== undefined ? k.code : (k.from === 'starter' ? s.starter : s.sol), miss = null;
    (k.sub || []).forEach(p => { if (code.indexOf(p[0]) < 0) miss = p[0]; else code = code.split(p[0]).join(p[1]); });
    if (miss) { bad++; console.log('BROKEN  ' + tag + ': nothing to replace: ' + miss.slice(0, 60)); continue; }
    const r = await K.tsql.check(s, code, x => K.tsql.run(x, { setup: s.setup || course.setup })), got = r.ok ? 'ok' : 'no', fine = got === k.want && (!k.has || String(r.msg || '').toLowerCase().indexOf(k.has.toLowerCase()) >= 0);
    if (!fine) bad++;
    console.log((fine ? 'as expected  ' : 'SURPRISE     ') + tag + ' -> ' + got + (r.msg ? ': ' + r.msg.slice(0, 200) : ''));
  }
  console.log('\n' + cases.length + ' cases, ' + bad + ' not as expected');
  process.exit(bad ? 1 : 0);
})();
