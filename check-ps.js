// Every step of the PowerShell course on its practice Windows PC:  node check-ps.js [lesson-id ...]
// Examples run with a set-up the PC accepts; every task's model answer passes, with no error; its starter (or an empty answer) fails;
// show tasks have something to show; open projects' model answers tick every check and an empty answer doesn't;
// and the answers in pscases.json pass or fail as they say, with the message they name.
const fs = require('fs');
const W = require('./sim-win.js').ps;
const ctx = require('./course-files.js').load(__dirname), C = ctx.ALL.find(k => k.id === 'ps');
const only = process.argv.slice(2);
let fails = 0, steps = 0, tasks = 0;
const bad = (id, msg) => { fails++; console.log('FAIL ' + id + ': ' + msg); };
const MISSING = /Loop’s practice PC doesn’t have that command/;
const openRun = (s, code, k) => {
  const r = W.run(code, { setup: s.setup });
  let ok = true;
  if (k.re) ok = [].concat(k.re).every(x => x.test(code));
  if (ok && k.not) ok = ![].concat(k.not).some(x => x.test(code));
  if (ok && k.probe !== undefined) { const got = k.probe.split('\n').map(p => r.sim.probe(p)).join('\n').trim(); ok = typeof k.want === 'string' ? got === k.want : k.want.test(got); }
  return ok;
};
C.units.forEach(u => u.lessons.forEach(l => {
  if (only.length && !only.includes(l.id)) return;
  l.steps.forEach((s, i) => {
    const id = l.id + '#' + (i + 1); steps++;
    if (s.code && (s.t === 'learn' || s.t === 'do')) {
      let r; try { r = W.run(s.code, { setup: s.setup }); } catch (e) { bad(id, 'example throws: ' + e.message); return; }
      if (r.sim.setupErr) bad(id, 'setup: ' + r.sim.setupErr);
      if (MISSING.test(r.screen)) bad(id, 'example uses a command the practice PC lacks');
      if (!!r.err !== !!s.oops && !/^ps4l1#5$|^ps3l1#4$/.test(id) || (r.err && /^ps4l1#5$|^ps3l1#4$/.test(id))) bad(id, s.oops && !r.err ? 'an oops example with no error' : 'example has an error: ' + r.err.split('\n')[0]);
      s.code.split('\n').forEach(x => { if (x.length > (/\.ShouldProcess\(/.test(x) ? 53 : 46) && !/^Set-ExecutionPolicy/.test(x)) bad(id, 'a line of ' + x.length + ' characters: ' + x); });
    }
    if (s.t === 'fix') {
      const w = W.run(s.sol, { setup: s.setup }); if (w.err) bad(id, 'mended code has an error: ' + w.err);
      const ok = W.check(s, s.sol); if (!ok.ok) bad(id, 'the mended code fails: ' + ok.msg);
      if (W.check(s, s.starter).ok) bad(id, 'the broken code passes');
      tasks++;
    }
    if (s.t === 'code') {
      tasks++;
      let w; try { w = W.run(s.sol, { setup: s.setup }); } catch (e) { bad(id, 'model answer throws: ' + e.stack); return; }
      if (w.sim.setupErr) bad(id, 'setup: ' + w.sim.setupErr);
      if (w.err) bad(id, 'model answer has an error: ' + w.err.split('\n').slice(-1)[0]);
      if (MISSING.test(w.screen)) bad(id, 'model answer uses a command the practice PC lacks');
      const ok = W.check(s, s.sol); if (!ok.ok) bad(id, 'model answer fails: ' + ok.msg);
      const st = W.check(s, s.starter || ''); if (st.ok) bad(id, 'the starter passes');
      (s.also || []).forEach(x => { const o = w.sim.probe(x[0]); if (MISSING.test(o) || /is not recognized as the name|Unexpected token|Cannot find path/.test(o)) bad(id, 'a hidden check that tests nothing: ' + x[0] + ' -> ' + o.trim().split('\n')[0]); });
      if (s.show && !W.goal(s)) bad(id, 'show task with nothing to show');
      if (W.help(s.sol, s.setup).length === 0) bad(id, 'no help for its commands');
      if (s.carry) { const prev = l.steps.slice(0, i).reverse().find(x => x.t === 'code'); if (!prev || prev.sol.trim() !== String(s.starter).trim()) bad(id, 'a carried stage should start from the stage before’s answer'); }
    }
    if (s.t === 'open') {
      tasks++;
      s.checks.forEach((k, j) => { if (!openRun(s, s.sol, k)) bad(id, 'model answer misses check ' + (j + 1) + ': ' + k.text); });
      if (s.checks.every(k => openRun(s, s.starter || '', k))) bad(id, 'an empty answer ticks every check');
    }
  });
}));
const cases = fs.existsSync(__dirname + '/pscases.json') ? JSON.parse(fs.readFileSync(__dirname + '/pscases.json', 'utf8')) : [];
const stepOf = id => { const [lid, n] = id.split('#'); for (const u of C.units) for (const l of u.lessons) if (l.id === lid) return l.steps[n - 1]; return null; };
let nc = 0;
cases.forEach(k => {
  if (only.length && !only.includes(k.step.split('#')[0])) return;
  const s = stepOf(k.step); if (!s) { bad(k.step, 'no such step'); return; }
  const r = W.check(s, k.code); nc++;
  if (k.ok && !r.ok) bad(k.step, 'should pass: ' + JSON.stringify(k.code) + ' -> ' + r.msg);
  if (!k.ok && r.ok) bad(k.step, 'should fail: ' + JSON.stringify(k.code));
  if (!k.ok && !r.ok && k.msg && !new RegExp(k.msg).test(r.msg)) bad(k.step, 'wrong message for ' + JSON.stringify(k.code) + ': ' + r.msg);
});
console.log(steps + ' steps, ' + tasks + ' tasks, ' + nc + ' other answers: ' + fails + ' failures');
process.exit(fails ? 1 : 0);
