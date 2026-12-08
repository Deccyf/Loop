// Counts for the review:  node stats.js
const ctx = require('./course-files.js').load(__dirname);
let T = { lessons: 0, steps: 0, tasks: 0, builds: 0, open: 0, real: 0, figs: 0, wide: 0, ex: 0 };
const rows = [];
for (const c of ctx.ALL) {
  const r = { id: c.id, units: c.units.length, lessons: 0, steps: 0, tasks: 0, builds: 0, open: 0, real: 0, figs: 0, l2wide: 0, l1wide: 0, l1ex: 0, l2ex: 0 };
  c.units.forEach((u, ui) => u.lessons.forEach(l => {
    r.lessons++; if (l.build && !l.open) r.builds++; if (l.open) r.open++; if (l.steps.some(s => s.t === 'do')) r.real++;
    l.steps.forEach(s => {
      r.steps++; if (/^(code|fix|open)$/.test(s.t)) r.tasks++; if (s.fig) r.figs++;
      if (s.t === 'learn' && s.code) { const w = Math.max(...s.code.split('\n').map(x => x.length)); if (ui >= 4) { r.l2ex++; if (w > 46) r.l2wide++; } else { r.l1ex++; if (w > 46) r.l1wide++; } }
    });
  }));
  rows.push(r); for (const k in T) if (k in r) T[k] += r[k];
}
console.log('course   units lessons steps tasks builds open real figs | examples wider than 46 chars: first 4 units, later units');
rows.forEach(r => console.log(r.id.padEnd(8), String(r.units).padStart(5), String(r.lessons).padStart(7), String(r.steps).padStart(5), String(r.tasks).padStart(5), String(r.builds).padStart(6), String(r.open).padStart(4), String(r.real).padStart(4), String(r.figs).padStart(4), '|', r.l1wide + '/' + r.l1ex, r.l2wide + '/' + r.l2ex));
console.log('TOTAL', JSON.stringify(T));
