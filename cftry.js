// Tries answers against a Cloudflare task's checker:   node cftry.js cases.json [verbose]
// cases.json: [ { "at": "c9l1#8", "want": true, "name": "…", "mut": [["find", "replace"], …] } ]   each case is the model answer with those pieces swapped (or "code": "…" for a whole answer).
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, unescape, encodeURIComponent }; c.self = c; c.globalThis = c; vm.createContext(c);
['sval.patched.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-cf.js', 'ext-cf3.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), course = vm.runInContext('COURSE_CF', c), steps = {};
course.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = s; })));
(async () => {
  let ok = 0, bad = 0;
  for (const t of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
    const s = steps[t.at]; if (!s || !s.sol) { console.log('no such task ' + t.at); bad++; continue; }
    let code = t.code !== undefined ? t.code : s.sol, missed = false;
    (t.mut || []).forEach(p => { if (code.indexOf(p[0]) < 0) missed = true; code = code.split(p[0]).join(p[1]); });
    if (missed) { console.log('NOT FOUND in the model answer: ' + t.at + ' (' + t.name + ')'); bad++; continue; }
    const r = await K.cf.check(s, code);
    if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' (' + (t.name || '') + '): ' + (r.ok ? 'passed' : 'failed: ' + r.msg).slice(0, 330)); }
    if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + (t.name || '') + ' -> ' + String(r.msg).slice(0, 230));
  }
  console.log(ok + ' as expected, ' + bad + ' not');
})().catch(e => { console.error('crashed:', e); process.exit(2); });
