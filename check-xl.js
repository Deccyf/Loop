/* Checks the Excel lessons without a browser: examples work out, model answers pass, wrong and empty ones fail, and the prose keeps to the house rules.
   node check-xl.js [--show x9l1] [--all]      (--all checks every level; the default is Levels 3 and 4, units 9 to 16) */
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-excel.js', 'ext-excel3.js', 'ext-excel4.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const X = vm.runInContext('CORE.xl', c), course = vm.runInContext('COURSE_XL', c);
const at = process.argv.indexOf('--show'), SHOW = at > 0 ? process.argv[at + 1] || '' : null, ALL = process.argv.indexOf('--all') > 0;
let bad = 0, n = 0, tasks = 0, lessons = 0; const fail = (w, m) => { bad++; console.log('FAIL ' + w + ': ' + m); };
['ext-excel5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));      // Level 5, units 17 to 20, which the default checks too
const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
const grid = ev => { const keys = Object.keys(ev.vals).filter(k => ev.vals[k] !== '' && ev.vals[k] !== undefined && /^[A-Z]+\d+$/.test(k)); if (!keys.length) return '(empty)'; const maxR = Math.max(...keys.map(k => +k.replace(/\D/g, ''))), cols = [...new Set(keys.map(k => k.replace(/\d/g, '')))].sort((a, b) => a.length - b.length || (a < b ? -1 : 1)); let out = '     ' + cols.map(x => x.padEnd(13)).join(''); for (let r = 1; r <= maxR; r++) out += '\n' + String(r).padStart(3) + '  ' + cols.map(x => String(ev.vals[x + r] === undefined ? '' : ev.vals[x + r]).slice(0, 12).padEnd(13)).join(''); return out; };
course.units.slice(ALL ? 0 : 8).forEach(u => u.lessons.forEach(l => {
  const show = SHOW !== null && l.id.indexOf(SHOW) === 0; if (show) console.log('\n══ ' + l.id + ' ' + l.title);
  const l3 = /^x(9|1\d|20)l/.test(l.id); lessons++;
  prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
  l.steps.forEach((s, i) => {
    const w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
    ['h', 'md', 'q', 'why', 'hint', 'nudge'].forEach(f => prose(w, s[f], f)); if (s.opts && !s.mono && s.t !== 'blank') s.opts.forEach(o => prose(w, o, 'option'));
    if (s.t === 'learn' && s.code) {
      const sc = X.script(s.code), cells = X.build(s.sheet, null, s.names); sc.order.forEach(k => { cells[k] = sc.cells[k]; });
      const ev = X.evaluate(cells), errs = sc.order.filter(k => ev.kinds[k] === 'e');
      if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + '\n' + s.code.split('\n').map(x => '   ' + x).join('\n') + '\n' + grid(ev) + (errs.length ? '\n   [shows an error in ' + errs.join(', ') + ']' : ''));
      if (!sc.order.length) fail(w, 'the example has no cell: formula lines');
      if (errs.length && !s.oops) fail(w, 'the example shows ' + ev.vals[errs[0]] + ' in ' + errs[0] + ' (mark the step oops: true if that is the point)');
      if (s.oops && !errs.length && !(ev.spilled || []).some(k => ev.kinds[k] === 'e') && s.oops !== 'quiet') fail(w, 'marked oops, and shows no error');      // the error may be in a cell a list spills into
      sc.order.forEach(k => { if ((ev.vals[k] === '' || ev.vals[k] === undefined) && String(sc.cells[k]).indexOf('""') < 0 && !/PIVOTBY/i.test(sc.cells[k])) fail(w, k + ' shows nothing'); });      // PIVOTBY leaves its own top-left cell blank, as in Excel
    }
    if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || !s.why)) fail(w, 'bad choice');
    if (s.t === 'blank') {
      if (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0) || !s.why) fail(w, 'bad blank');
      const filled = s.gaps.reduce((t, g) => t.replace('___', g), s.code); if (/^=/.test(filled.trim()) && X.syntaxOf(filled.trim())) fail(w, 'the filled-in formula does not parse: ' + X.syntaxOf(filled.trim()));
    }
    if (s.t === 'code') {
      tasks++;
      if (l3 && (!s.nudge || !s.hint)) fail(w, 'no nudge or hint');
      let r = X.check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong: ' + r.msg);
      const ev = X.evaluate(X.place(s, s.sol)), targets = (s.fill || [s.cell]).concat(s.also || []);
      targets.forEach(k => { if (ev.kinds[k] === 'e' && !s.oops) fail(w, 'the model answer shows ' + ev.vals[k] + ' in ' + k); if ((ev.vals[k] === undefined || ev.vals[k] === '') && (s.also || []).indexOf(k) < 0 && !/PIVOTBY/i.test(s.sol)) fail(w, 'the model answer leaves ' + k + ' empty'); });
      if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n   ' + (s.fill ? s.fill.join(', ') : s.cell) + ': ' + s.sol + '\n' + grid(ev));
      r = X.check(s, s.starter || '='); if (r.ok) fail(w, 'the starter passes as it stands');
      r = X.check(s, '=1'); if (r.ok) fail(w, 'a wrong answer passes');
      // an answer that types the shown results in must not pass
      const typed = ev.vals[targets[0]]; if (typed !== undefined && targets.length === 1) { r = X.check(s, ev.kinds[targets[0]] === 'n' && /^-?[\d.]+$/.test(typed) ? '=' + typed : '="' + typed + '"'); if (r.ok) fail(w, 'typing the answer in as a value passes'); }
    }
  });
}));
console.log('\nexcel' + (ALL ? ', every level: ' : ' levels 3 to 5: ') + lessons + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
