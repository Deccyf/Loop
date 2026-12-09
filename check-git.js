/* Checks Levels 2 to 5 of the Git course (ext-git.js to ext-git5.js) without a browser: examples run, model answers pass, wrong and empty ones fail.
   node check-git.js [--show g5l1] */
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-git.js', 'ext-git3.js', 'ext-git4.js', 'ext-git5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const G = vm.runInContext('CORE.git', c), course = vm.runInContext('COURSE_GIT', c);
const at = process.argv.indexOf('--show'), SHOW = at > 0 ? process.argv[at + 1] || '' : null;
let bad = 0, n = 0, tasks = 0; const fail = (w, m) => { bad++; console.log('FAIL ' + w + ': ' + m); };
const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
course.units.slice(4).forEach(u => u.lessons.forEach(l => {
  const show = SHOW !== null && l.id.indexOf(SHOW) === 0; if (show) console.log('\n══ ' + l.id + ' ' + l.title);
  prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
  l.steps.forEach((s, i) => {
    const w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
    ['h', 'md', 'q', 'why', 'hint', 'nudge'].forEach(f => prose(w, s[f], f)); if (s.lines && s.norun) s.lines.forEach(o => prose(w, o, 'line')); if (s.opts && !s.mono) s.opts.forEach(o => prose(w, o, 'option'));
    if (s.t === 'learn' && s.code) { const r = G.run(s.code, { setup: s.setup }); if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + (r.err ? '  [error: ' + String(r.err).split('\n')[0] + ']' : '') + '\n' + r.screen); if (!r.screen) fail(w, 'shows nothing'); }
    if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || !s.why)) fail(w, 'bad choice');
    if (s.t === 'blank' && (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0))) fail(w, 'bad blank');
    if (s.t === 'order' && !s.norun) { const r = G.run(s.lines.join('\n'), { setup: s.setup || 'git init' }); if (show) console.log('\n── #' + (i + 1) + ' order' + (r.err ? '  [error: ' + String(r.err).split('\n')[0] + ']' : '')); }
    if (s.t === 'code' || s.t === 'fix') {
      tasks++; if (/^g(9|1\d|20)/.test(l.id) && (!s.nudge || !s.hint)) fail(w, 'no nudge or hint');
      if (s.t === 'fix' && s.starter !== undefined && G.check(s, s.starter).ok) fail(w, 'the starter passes as it stands');
      if (s.carry && s.starter !== undefined && G.check(s, s.starter).ok) fail(w, 'the carried-over stage passes as it stands');
      let r = G.check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong: ' + r.msg);
      const sr = G.run(s.sol, { setup: s.setup }); if (sr.err) fail(w, 'model answer ends with an error: ' + String(sr.err).split('\n')[0]);
      if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n' + sr.screen);
      r = G.check(s, ''); if (r.ok) fail(w, 'an empty answer passes');
      r = G.check(s, 'git status'); if (r.ok) fail(w, 'a wrong answer passes');
    }
  });
}));
console.log('\ngit levels 2 to 5: ' + course.units.slice(4).reduce((a, u) => a + u.lessons.length, 0) + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
