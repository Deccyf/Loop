// Lists each lesson's teaching cards, and the card chosen for each of its tasks, for review:  node cards.js courseId…
const ctx = require('./course-files.js').load(__dirname);
const BACK = ctx.LOOP_BACK || {}, want = process.argv.slice(2), one = s => String(s || '').replace(/\s+/g, ' ');
for (const C of ctx.ALL) if (want.indexOf(C.id) >= 0) C.units.forEach(u => u.lessons.forEach(l => {
  if (l.build || l.real || l.project || l.open) return;
  const tasks = l.steps.map((s, i) => [s, i]).filter(x => (x[0].t === 'code' || x[0].t === 'fix') && !x[0].long && !x[0].nudge);
  if (!tasks.length) return;
  console.log(l.id + ' [' + l.steps.map((s, i) => s.t === 'learn' ? (i + 1) + ' ' + s.h : null).filter(Boolean).join(' | ') + '] ' +
    tasks.map(([s, i]) => { const b = (BACK[l.id] || {})[i]; return '#' + (i + 1) + '→' + (b === undefined ? '-' : b + 1) + ' ' + one(s.q).slice(0, 62); }).join(' ;; '));
}));
