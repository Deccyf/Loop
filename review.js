/* A quick static look over the sources, for the code review:  node review.js */
const fs = require('fs'), vm = require('vm');
const rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const LESSONS = require('./course-files.js')(__dirname);
const src = ['app.js', 'core.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js'].concat(LESSONS, ['style.css', 'build.js', 'sval.patched.js']);
console.log('== sizes (KB) and longest line');
src.forEach(f => { const t = rd(f), l = t.split('\n'); console.log('  ' + f.padEnd(20) + String(Math.round(t.length / 1024)).padStart(5) + ' KB ' + String(l.length).padStart(6) + ' lines, longest ' + Math.max.apply(null, l.map(x => x.length)) + ', over 300 chars: ' + l.filter(x => x.length > 300).length); });
// every course loaded as the app loads them
const c = { console, window: {} }; vm.createContext(c);
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(LESSONS).forEach(f => vm.runInContext(rd(f), c, { filename: f }));
const C = vm.runInContext('COURSES', c);
console.log('== ids');
const seen = {}, dup = []; let lessons = 0, steps = 0; const kinds = {};
C.forEach(k => k.units.forEach(u => { if (seen['u:' + u.id]) dup.push('unit ' + u.id); seen['u:' + u.id] = 1; u.lessons.forEach(l => { lessons++; if (seen[l.id]) dup.push('lesson ' + l.id); seen[l.id] = 1; l.steps.forEach(s => { steps++; kinds[s.t] = (kinds[s.t] || 0) + 1; }); }); }));
console.log('  ' + C.length + ' courses, ' + lessons + ' lessons, ' + steps + ' steps; duplicate ids: ' + (dup.join(', ') || 'none'));
console.log('  step kinds: ' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join(', '));
console.log('== globals the course files add');
const g = Object.keys(c).filter(k => !/^(console|window)$/.test(k)); console.log('  ' + g.length + ': ' + g.filter(k => !/^COURSE/.test(k)).join(' ').slice(0, 900));
console.log('== things worth a look in app.js and core.js');
['app.js', 'core.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js'].forEach(f => {
  const t = rd(f), n = re => (t.match(re) || []).length;
  console.log('  ' + f + ': innerHTML ' + n(/\.innerHTML\s*=/g) + ', insertAdjacentHTML ' + n(/insertAdjacentHTML/g) + ', eval/new Function ' + n(/\beval\(|new Function\(/g) + ', console.log ' + n(/console\.log\(/g) + ', debugger ' + n(/\bdebugger\b/g) + ', TODO/FIXME ' + n(/TODO|FIXME|XXX/g) + ', == (loose) ' + n(/[^=!<>]==[^=]/g) + ', try ' + n(/\btry\s*\{/g) + ', empty catch ' + n(/catch\s*\(\w*\)\s*\{\s*\}/g) + ', localStorage ' + n(/localStorage/g) + ', setTimeout ' + n(/setTimeout\(/g) + ', addEventListener ' + n(/addEventListener\(/g));
});
// functions that are defined and never mentioned again
const app = rd('app.js'), names = [...app.matchAll(/(?:function\s+([A-Za-z_$][\w$]*)\s*\(|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>)/g)].map(m => m[1] || m[2]);
const unused = [...new Set(names)].filter(nm => (app.match(new RegExp('(?<![\\w$.])' + nm.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')) || []).length < 2);
console.log('== app.js: ' + new Set(names).size + ' named functions; defined but not used again: ' + (unused.join(', ') || 'none'));
const core = rd('core.js'), cn = [...core.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]);
const cu = [...new Set(cn)].filter(nm => (core.match(new RegExp('(?<![\\w$.])' + nm + '(?![\\w$])', 'g')) || []).length < 2);
console.log('== core.js: ' + new Set(cn).size + ' named functions; defined but not used again: ' + (cu.join(', ') || 'none'));
// the biggest functions
const big = []; let m, re = /\n  (?:async )?function ([\w$]+)\(/g, marks = [];
while ((m = re.exec(app))) marks.push([m[1], m.index]);
marks.forEach((x, i) => big.push([x[0], (marks[i + 1] ? marks[i + 1][1] : app.length) - x[1]]));
console.log('== app.js biggest functions (KB): ' + big.sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0] + ' ' + (x[1] / 1024).toFixed(1)).join(', '));
