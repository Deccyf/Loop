// Every step of the Electronics course on its practice Pico:  node check-el.js [--show] [lesson-id ...]
// Examples run (an error only where the lesson is about one, and `out` matches where it's given); a "what does this print" question's
// answer is what the code prints; an order question's lines print its `out`; every task's model answer passes, and its starter (or an
// empty answer) fails; an open project's model answer ticks every check; and the other answers in elcases.json pass or fail as they say.
// --show prints what each example and model answer printed, and its timeline, for reading over.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(require('./course-files.js')(__dirname))
  .forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), C = vm.runInContext('COURSES', c).find(k => k.id === 'el');
const SHOW = process.argv.includes('--show'), only = process.argv.slice(2).filter(a => a[0] !== '-');
let fails = 0, steps = 0, tasks = 0, nc = 0;
const bad = (id, msg) => { fails++; console.log('FAIL ' + id + ': ' + msg); };
const run = (code, s) => K.run('mpy', code, { setup: s.setup });
const show = (id, r) => { if (!SHOW) return; console.log('── ' + id + (r.err ? '  ERROR ' + r.err : '')); if (K.norm(r.out)) console.log(K.norm(r.out).split('\n').map(l => '   | ' + l).join('\n')); if (r.board && r.board.log.length) console.log('   ' + K.el.tell(r.board)); };
(async () => {
  for (const u of C.units) for (const l of u.lessons) {
    if (only.length && !only.includes(l.id)) continue;
    for (let i = 0; i < l.steps.length; i++) {
      const s = l.steps[i], id = l.id + '#' + (i + 1); steps++;
      if (s.t === 'learn' && s.code && !s.norun) {
        const r = await run(s.code, s); show(id, r);
        if (r.err && !/Error/.test((s.md || '') + (s.out || ''))) bad(id, 'example stops with ' + r.err);
        if (s.out !== undefined && K.norm(r.out) !== K.norm(s.out)) bad(id, 'example prints ' + JSON.stringify(K.norm(r.out)) + ', not ' + JSON.stringify(s.out));
        if (!K.norm(r.out) && !(r.board && (r.board.log.length || Object.keys(r.board.used).length)) && !r.err) bad(id, 'example shows nothing');
      }
      if (s.t === 'choice' && s.code && /print/i.test(s.q)) {
        const r = await run(s.code, s);
        if (K.norm(r.out) !== s.opts[s.a]) bad(id, 'the right option is ' + JSON.stringify(s.opts[s.a]) + ' but the code prints ' + JSON.stringify(K.norm(r.out)));
      }
      if (s.t === 'order' && s.out !== undefined) {
        const r = await run(s.lines.join('\n'), s);
        if (K.norm(r.out) !== K.norm(s.out)) bad(id, 'the lines print ' + JSON.stringify(K.norm(r.out)) + ', not ' + JSON.stringify(s.out));
      }
      if (s.t === 'code' || s.t === 'fix') {
        tasks++;
        const r = await run(s.sol, s); show(id + ' (model)', r);
        if (r.err) bad(id, 'model answer stops with ' + r.err);
        const ok = await K.checkCode('mpy', s, s.sol);
        if (!ok.ok) bad(id, 'model answer fails: ' + (ok.msg || ok.kind + ' ' + JSON.stringify(ok.got)));
        const st = await K.checkCode('mpy', s, s.starter || '');
        if (st.ok) bad(id, 'the starter passes');
        if (s.sol.split('\n').some(x => x.length > 46)) bad(id, 'a model answer line is over 46 characters: ' + s.sol.split('\n').find(x => x.length > 46));
      }
      if (s.t === 'open') {
        tasks++;
        const r = await run(s.sol, s); show(id + ' (model)', r);
        const src = K.stripComments(s.sol, 'mpy'), out = K.norm(r.screen), v = K.el.view(r.board);
        s.checks.forEach((k, j) => {
          let ok = true;
          if (k.re) ok = [].concat(k.re).every(x => x.test(src));
          if (ok && k.not) ok = ![].concat(k.not).some(x => x.test(src));
          if (ok && k.out) ok = k.out.test(out);
          if (ok && k.lines) ok = !r.err && out.split('\n').filter(x => x.trim()).length >= k.lines;
          if (ok && k.board) ok = !r.err && !!k.board(v);
          if (!ok) bad(id, 'model answer misses check ' + (j + 1) + ': ' + k.text);
        });
        // and the starter ticks off no more than the checks that are about the code alone
        const r0 = await run(s.starter || '', s), v0 = K.el.view(r0.board);
        if (s.checks.every(k => !k.board || (!r0.err && k.board(v0)))) bad(id, 'the starter already passes every board check');
      }
    }
  }
  const cases = fs.existsSync(__dirname + '/elcases.json') ? JSON.parse(fs.readFileSync(__dirname + '/elcases.json', 'utf8')) : [];
  const stepOf = id => { const [lid, n] = id.split('#'); for (const u of C.units) for (const l of u.lessons) if (l.id === lid) return l.steps[n - 1]; return null; };
  for (const k of cases) {
    if (only.length && !only.includes(k.step.split('#')[0])) continue;
    const s = stepOf(k.step); if (!s) { bad(k.step, 'no such step'); continue; }
    let r;
    if (s.t === 'open') {
      const run1 = await run(k.code, s), v = K.el.view(run1.board), src = K.stripComments(k.code, 'mpy');
      const done = s.checks.map(ch => (!ch.re || [].concat(ch.re).every(x => x.test(src))) && (!ch.out || ch.out.test(K.norm(run1.screen))) && (!ch.board || (!run1.err && !!ch.board(v))));
      r = { ok: done.every(Boolean), msg: 'checks ' + done.map(x => x ? 'Y' : 'n').join('') };
    } else r = await K.checkCode('mpy', s, k.code);
    nc++;
    const msg = r.msg || (r.kind === 'err' ? r.res.err : r.kind === 'out' || r.kind === 'empty' ? 'prints ' + JSON.stringify(r.got) : r.kind || '');
    if (k.ok && !r.ok) bad(k.step, 'should pass: ' + JSON.stringify(k.code) + ' -> ' + msg);
    if (!k.ok && r.ok) bad(k.step, 'should fail: ' + JSON.stringify(k.code));
    if (!k.ok && !r.ok && k.msg && !new RegExp(k.msg).test(msg)) bad(k.step, 'wrong message for ' + JSON.stringify(k.code) + ': ' + msg);
  }
  console.log(steps + ' steps, ' + tasks + ' tasks, ' + nc + ' other answers: ' + fails + ' failures');
  process.exit(fails ? 1 : 0);
})();
