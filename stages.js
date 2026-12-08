// Lists the tasks that need a written nudge (stages of builds, bridge lessons, projects):  node stages.js [courseId…] [--missing] [--upper]
const ctx = require('./course-files.js').load(__dirname);
const BACK = ctx.LOOP_BACK || {}, NUDGE = ctx.LOOP_NUDGE || {}, args = process.argv.slice(2), want = args.filter(a => a[0] !== '-'), missing = args.indexOf('--missing') >= 0, upper = args.indexOf('--upper') >= 0, one = s => String(s || '').replace(/\s*\n\s*/g, ' ⏎ ');
const count = {};
for (const C of ctx.ALL) C.units.forEach((u, ui) => u.lessons.forEach(l => {
  let prev = '';
  l.steps.forEach((s, i) => {
    if (s.t !== 'code' && s.t !== 'fix') return;
    const base = (s.carry || l.build) && prev ? prev : (s.starter || ''), lines = x => String(x || '').split('\n').map(y => y.trim()).filter(Boolean);
    const fresh = (base.trim() ? lines(s.sol).filter(x => lines(base).indexOf(x) < 0).join(' ⏎ ') : '') || one(s.sol);
    if (s.sol) prev = s.sol;
    const carded = (BACK[l.id] || {})[i] !== undefined;
    if (s.nudge || s.long) return;
    if (upper ? !(carded && ui >= (C.units.length > 8 ? 8 : 4)) : carded) return;      // --upper: the ordinary tasks of the upper levels, which have a card and could do with a sentence too
    const key = l.id + '#' + (i + 1);
    if (missing && NUDGE[key]) return;
    count[C.id] = (count[C.id] || 0) + 1;
    if (want.indexOf(C.id) >= 0) console.log(key + ' | ' + one(s.q).replace(/^Stage \d+\. /, '').slice(0, upper ? 150 : 175) + (upper ? '' : ' | NEW: ' + fresh.slice(0, 120)) + ' | HINT: ' + one(s.hint).slice(0, upper ? 125 : 150));
  });
}));
if (!want.length) console.log(JSON.stringify(count));
