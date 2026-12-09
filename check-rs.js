// Every step of the Routers and switches course in its practice network:  node check-rs.js [lesson-id ...]
// Examples run with a set-up the devices accept; every task's model answer passes; its starter (or an empty answer) fails;
// show tasks have something to show; and the wrong answers in rscases.json fail with the message they name, and the right ones pass.
const fs = require('fs');
const RS = require('./sim-rs.js');
const ctx = require('./course-files.js').load(__dirname), c = { COURSE_RS: ctx.ALL.find(k => k.id === 'rs') };
const only = process.argv.slice(2);
let fails = 0, steps = 0, tasks = 0;
const bad = (id, msg) => { fails++; console.log('FAIL ' + id + ': ' + msg); };
c.COURSE_RS.units.forEach(u => u.lessons.forEach(l => {
  if (only.length && !only.includes(l.id)) return;
  l.steps.forEach((s, i) => {
    const id = l.id + '#' + (i + 1); steps++;
    if (s.code && (s.t === 'learn' || s.t === 'do') && s.t !== 'do') {
      const r = RS.run(s.code, { setup: s.setup });
      if (r.sim.setupErr) bad(id, 'setup: ' + r.sim.setupErr);
      if (/Loop’s practice devices don’t have/.test(r.screen)) bad(id, 'example uses a command the practice devices lack');
    }
    if (s.t === 'code') {
      tasks++;
      const w = RS.run(s.sol, { setup: s.setup });
      if (w.sim.setupErr) bad(id, 'setup: ' + w.sim.setupErr);
      if (w.err) bad(id, 'model answer has an error: ' + w.err.split('\n').slice(-1)[0]);
      const ok = RS.check(s, s.sol); if (!ok.ok) bad(id, 'model answer fails: ' + ok.msg);
      const st = RS.check(s, s.starter || ''); if (st.ok) bad(id, 'the starter passes');
      if (s.show && !RS.goal(s)) bad(id, 'show task with nothing to show');
      if (RS.help(s.sol, s.setup).length === 0) bad(id, 'no help for its commands');
    }
    if (s.t === 'open') {
      tasks++;
      const r = RS.run(s.sol, { setup: s.setup });
      s.checks.forEach((k, j) => {
        let ok = true;
        if (k.re) ok = [].concat(k.re).every(x => x.test(s.sol));
        if (ok && k.probe !== undefined) { const got = k.probe.split('\n').map(p => r.sim.probe(p)).join('\n').trim(); ok = typeof k.want === 'string' ? got === k.want : k.want.test(got); }
        if (!ok) bad(id, 'model answer misses check ' + (j + 1) + ': ' + k.text);
      });
    }
  });
}));
const cases = fs.existsSync(__dirname + '/rscases.json') ? JSON.parse(fs.readFileSync(__dirname + '/rscases.json', 'utf8')) : [];
const stepOf = id => { const [lid, n] = id.split('#'); for (const u of c.COURSE_RS.units) for (const l of u.lessons) if (l.id === lid) return l.steps[n - 1]; return null; };
let nc = 0;
cases.forEach(k => {
  if (only.length && !only.includes(k.step.split('#')[0])) return;
  const s = stepOf(k.step); if (!s) { bad(k.step, 'no such step'); return; }
  const r = RS.check(s, k.code); nc++;
  if (k.ok && !r.ok) bad(k.step, 'should pass: ' + JSON.stringify(k.code) + ' -> ' + r.msg);
  if (!k.ok && r.ok) bad(k.step, 'should fail: ' + JSON.stringify(k.code));
  if (!k.ok && !r.ok && k.msg && !new RegExp(k.msg).test(r.msg)) bad(k.step, 'wrong message for ' + JSON.stringify(k.code) + ': ' + r.msg);
});
console.log(steps + ' steps, ' + tasks + ' tasks, ' + nc + ' other answers: ' + fails + ' failures');
process.exit(fails ? 1 : 0);
