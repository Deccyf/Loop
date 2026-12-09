/* Checks the Cloudflare lessons without a browser: examples run, model answers pass, starters and wrong answers fail, and the prose keeps to the house rules.
   node check-cf.js [--show c9l1] [--all]      (--all checks every level; the default is Levels 3 to 5, units 9 to 20) */
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, unescape, encodeURIComponent }; c.self = c; c.globalThis = c; vm.createContext(c);
['sval.patched.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-cf.js', 'ext-cf3.js', 'ext-cf4.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
['ext-cf5.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));      // Level 5
const K = vm.runInContext('CORE', c), course = vm.runInContext('COURSE_CF', c);
const at = process.argv.indexOf('--show'), SHOW = at > 0 ? process.argv[at + 1] || '' : null, ALL = process.argv.indexOf('--all') > 0;
let bad = 0, n = 0, tasks = 0, lessons = 0, wide = 0; const fail = (w, m) => { bad++; console.log('FAIL ' + w + ': ' + m); };
const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
const world = s => ({ vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst, cache: s.cache, limits: s.limits });
const WRONG = 'export default {\n  async fetch(request, env) {\n    return new Response("zzz");\n  },\n};';
(async () => {
  for (const u of course.units.slice(ALL ? 0 : 8)) for (const l of u.lessons) {
    const show = SHOW !== null && l.id.indexOf(SHOW) === 0; if (show) console.log('\n══ ' + l.id + ' ' + l.title);
    const l3 = /^c(9|1\d|20)l/.test(l.id); lessons++; let prev = null;
    prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
    for (let i = 0; i < l.steps.length; i++) {
      const s = l.steps[i], w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
      ['h', 'md', 'q', 'why', 'hint', 'nudge'].forEach(f => prose(w, s[f], f)); if (s.opts && !s.mono && s.t !== 'blank') s.opts.forEach(o => prose(w, o, 'option'));
      [s.code, s.sol, s.starter].forEach(src => { if (typeof src === 'string' && l3) src.split('\n').forEach(line => { if (line.length > 46) { wide++; if (show) console.log('   (wide line, ' + line.length + ') ' + line); } }); });
      if (s.t === 'learn' && s.code && !s.norun) {
        const r = await K.cf.run(s.code, Object.assign({ reqs: s.req }, world(s)));
        if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + '\n' + r.screen + (r.err ? '\n[' + r.err + ']' : ''));
        if (r.err && !s.oops) fail(w, 'the example stops with an error: ' + r.err);
        if (!r.screen.trim()) fail(w, 'the example shows nothing');
      }
      if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || !s.why)) fail(w, 'bad choice');
      if (s.t === 'blank' && (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0) || !s.why)) fail(w, 'bad blank');
      if (s.t === 'order' && (!Array.isArray(s.lines) || s.lines.length < 3 || !s.why)) fail(w, 'bad order step');
      if (s.t === 'spot' && !(s.a >= 1 && s.a <= s.code.split('\n').length)) fail(w, 'bad spot');
      if (s.t === 'code' || s.t === 'fix') {
        tasks++;
        if (l3 && (!s.nudge || !s.hint)) fail(w, 'no nudge or hint');
        let r = await K.cf.check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong: ' + r.msg);
        const sr = await K.cf.run(s.sol, Object.assign({ reqs: s.reqs }, world(s))); if (sr.err) fail(w, 'the model answer stops with an error: ' + sr.err);
        if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n' + sr.screen);
        r = await K.cf.check(s, s.starter || ''); if (r.ok) fail(w, 'the starter passes as it stands');
        r = await K.cf.check(s, WRONG); if (r.ok) fail(w, 'a wrong answer passes');
        prev = s.sol;
      }
    }
  }
  console.log('\ncloudflare' + (ALL ? ', every level: ' : ' levels 3 to 5: ') + lessons + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures' + (wide ? ', ' + wide + ' lines over 46 characters' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('crashed:', e); process.exit(2); });
