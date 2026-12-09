/* Checks the SQL Server lessons without a browser: examples run, model answers pass, wrong and empty ones fail, and the prose keeps to the house rules.
   node check-tsql.js [--show t9l1] [--all]      (--all checks every level; the default is Levels 3 to 5, units 9 to 20) */
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-tsql.js', 'ext-tsql3.js', 'ext-tsql4.js', 'ext-tsql5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), course = vm.runInContext('COURSE_TSQL', c);
const at = process.argv.indexOf('--show'), SHOW = at > 0 ? process.argv[at + 1] || '' : null, ALL = process.argv.indexOf('--all') > 0;
let bad = 0, n = 0, tasks = 0, lessons = 0; const fail = (w, m) => { bad++; console.log('FAIL ' + w + ': ' + m); };
const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
(async () => {
  for (const u of course.units.slice(ALL ? 0 : 8)) for (const l of u.lessons) {
    const show = SHOW !== null && l.id.indexOf(SHOW) === 0; if (show) console.log('\n══ ' + l.id + ' ' + l.title);
    const l3 = /^t(9|1\d|20)l/.test(l.id); lessons++;
    prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
    for (let i = 0; i < l.steps.length; i++) {
      const s = l.steps[i], w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
      const runFn = code => K.tsql.run(code, { setup: s.setup || course.setup });
      ['h', 'md', 'q', 'why', 'hint', 'nudge', 'goalNote'].forEach(f => prose(w, s[f], f)); if (s.opts && !s.mono && s.t !== 'blank') s.opts.forEach(o => prose(w, o, 'option'));
      if (s.t === 'learn' && s.code && !s.norun) {
        const r = await runFn(s.code);
        if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + '\n' + s.code.split('\n').map(x => '   ' + x).join('\n') + '\n' + r.screen + (r.err ? '[' + r.err + ']' : ''));
        if (r.err && !s.oops) fail(w, 'the example stops with an error: ' + r.err);
        if (!r.err && s.oops) fail(w, 'marked oops, and runs without an error');
        if (!r.err && !r.screen.trim()) fail(w, 'the example shows nothing');
      }
      if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || !s.why)) fail(w, 'bad choice');
      if (s.t === 'blank') {
        if (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0) || !s.why) fail(w, 'bad blank');
        const r = await runFn(s.gaps.reduce((t, g) => t.replace('___', g), s.code)); if (r.err && !s.oops && l3) fail(w, 'the filled-in code stops with an error: ' + r.err);
        if (show) console.log('\n── #' + (i + 1) + ' blank: ' + s.q + '\n' + r.screen);
      }
      if (s.t === 'order' && !s.norun) { const r = await runFn(s.lines.join('\n')); if (r.err) fail(w, 'the lines in order stop with an error: ' + r.err); }
      if (s.t === 'spot' && !(s.a >= 1 && s.a <= s.code.split('\n').length)) fail(w, 'bad spot');
      if (s.t === 'code' || s.t === 'fix') {
        tasks++;
        if (l3 && (!s.nudge || !s.hint)) fail(w, 'no nudge or hint');
        let r = await K.tsql.check(s, s.sol, runFn); if (!r.ok) fail(w, 'model answer marked wrong: ' + (r.msg || r.kind + ' ' + ((r.res && r.res.err) || '')));
        const sr = await runFn(s.sol + (s.verify ? '\n;\n' + s.verify : '')); if (sr.err) fail(w, 'the model answer stops with an error: ' + sr.err);
        if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n' + s.sol.split('\n').map(x => '   ' + x).join('\n') + '\n' + sr.screen);
        for (const wrong of [s.starter || '', 'SELECT 1 AS n;', 'PRINT 1;']) { if (s.t === 'code' && wrong === '' && !s.verify) continue; r = await K.tsql.check(s, wrong, runFn); if (r.ok) fail(w, 'a wrong answer passes: ' + JSON.stringify(wrong).slice(0, 60)); }
      }
    }
  }
  console.log('\nsql server' + (ALL ? ', every level: ' : ' levels 3 to 5: ') + lessons + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('crashed:', e); process.exit(2); });
