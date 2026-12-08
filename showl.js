// Prints the examples and model answers of lessons:  node showl.js u10l1 u10l2 ...
const ctx = require('./course-files.js').load(__dirname);
const want = process.argv.slice(2), brief = want.indexOf('-b') >= 0;
for (const c of ctx.ALL) c.units.forEach(u => u.lessons.forEach(l => { if (want.indexOf(l.id) < 0) return; console.log('##### ' + l.id + ' ' + l.title); l.steps.forEach((s, i) => { const code = s.t === 'learn' ? s.code : (s.sol || s.code); console.log('--- #' + (i + 1) + ' ' + s.t + ' | ' + (s.h || s.q || '').slice(0, 110) + (brief ? '' : (s.md ? '\n   ' + s.md.slice(0, 260).replace(/\n/g, ' ') : '')) + (code ? '\n' + code.split('\n').map(x => '      ' + x).join('\n') : '')); }); }));
