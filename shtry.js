// Tries answers against a shell task's checker:   node shtry.js cases.json
// cases.json: [ { "at": "lx9l1#8", "want": true, "code": "..." }, … ]   want: should this answer pass?
const fs = require('fs'), vm = require('vm'); const ctx = { console }; vm.createContext(ctx);
const files = ['sim-sh.js', 'sim-pc.js', 'sim-rs.js'].concat(require('./course-files.js')(__dirname));
vm.runInContext(files.map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';globalThis.ALL=[COURSE_LINUX, COURSE_NET, COURSE_SEC]', ctx);
const steps = {};
for (const c of ctx.ALL) c.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = { s, world: c.lang }; })));
let ok = 0, bad = 0;
JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).forEach(t => {
  const x = steps[t.at]; if (!x) { console.log('no such task ' + t.at); bad++; return; }
  const src = t.code === '@sol' ? x.s.sol : t.code === '@starter' ? x.s.starter : t.code;
  // the same two gates the app applies: the words a task insists on, and then the machine's verdict
  let r = null;
  (x.s.must || []).forEach(m => { if (!r && !m[0].test(src)) r = { ok: false, kind: 'must', msg: m[1] }; });
  (x.s.mustNot || []).forEach(m => { if (!r && m[0].test(src)) r = { ok: false, kind: 'must', msg: m[1] }; });
  if (!r) r = ctx.LOOP_SH.check(x.s, src, x.world);
  if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' (' + (t.name || '') + '): ' + (r.ok ? 'passed' : 'failed: ' + (r.msg || r.kind + ' want[' + r.want + '] got[' + r.got + ']')).slice(0, 300)); }
  if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + (t.name || '') + ' -> ' + (r.msg || r.kind + ' got[' + String(r.got).slice(0, 120) + ']'));
});
console.log(ok + ' as expected, ' + bad + ' not');
