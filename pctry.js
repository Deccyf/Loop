// Tries parts lists against a PC task's rules:   node pctry.js cases.json
// cases.json: [ { "at": "pc9l1#7", "want": true, "code": "cpu: …" }, … ]   code may be @sol or @starter, or "@sol" with "swap": { "psu": "450" }
const fs = require('fs'), vm = require('vm'); const ctx = { console }; vm.createContext(ctx);
const files = ['sim-sh.js', 'sim-pc.js', 'sim-rs.js'].concat(require('./course-files.js')(__dirname));
vm.runInContext(files.map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';globalThis.C=COURSE_PC', ctx);
const steps = {}; ctx.C.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => { steps[l.id + '#' + (i + 1)] = s; })));
let ok = 0, bad = 0;
JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).forEach(t => {
  const s = steps[t.at]; if (!s) { console.log('no such task ' + t.at); bad++; return; }
  let code = t.code === '@sol' ? s.sol : t.code === '@starter' ? s.starter : t.code;
  Object.keys(t.swap || {}).forEach(k => { code = code.split('\n').map(l => l.indexOf(k + ':') === 0 ? (t.swap[k] === null ? null : k + ': ' + t.swap[k]) : l).filter(l => l !== null).join('\n'); });
  if (t.add) code += '\n' + t.add;
  const r = ctx.LOOP_PC.check(s, code);
  if (!!r.ok === !!t.want) ok++; else { bad++; console.log('UNEXPECTED ' + t.at + ' (' + (t.name || '') + '): ' + (r.ok ? 'passed' : 'failed: ' + (r.msg || (r.res && r.res.err)))); }
  if (process.argv[3] && !r.ok) console.log('  ' + t.at + ' ' + (t.name || '') + ' -> ' + (r.msg || (r.res && r.res.err)));
});
console.log(ok + ' as expected, ' + bad + ' not');
