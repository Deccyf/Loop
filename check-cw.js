// Every step of the How computers work course on its workbench (sim-cw.js):  node check-cw.js [lesson-id ...]
// Examples run, and only those marked `oops` stop with a message; programs among them step through to the end. Every task's model
// answer passes, and its starter and an empty answer fail; goals show something unless hidden; a build stage starts from the stage
// before; code keeps within 46 characters a line; an open project's model answer ticks every check, and its starter doesn't.
// An example marked `norun` (Level 5's real assembly language) is only measured, not run. A task with `fast` must have a model answer
// that meets it and a starter that doesn't, on its own CPU.
// Then the other answers in cwcases.json pass or fail as they say, with the message they name.
const fs = require('fs');
const CW = require('./sim-cw.js');
const ctx = require('./course-files.js').load(__dirname), C = ctx.ALL.find(k => k.id === 'cw');
const only = process.argv.slice(2);
let fails = 0, steps = 0, tasks = 0, examples = 0;
const bad = (id, msg) => { fails++; console.log('FAIL ' + id + ': ' + msg); };
const long = (id, what, code) => String(code || '').split('\n').forEach((l, i) => { if (l.length > 46) bad(id, what + ' line ' + (i + 1) + ' is ' + l.length + ' characters: ' + l); });
const probeOk = (s, code, k) => {
  let ok = true;
  if (k.re) ok = [].concat(k.re).every(x => x.test(code.replace(/#[^\n]*/g, '')));
  if (ok && k.probe !== undefined) { const got = CW.probe(code, s.setup, k.probe); ok = got !== null && (typeof k.want === 'string' ? got === k.want : k.want.test(got)); }
  return ok;
};
C.units.forEach(u => u.lessons.forEach(l => {
  if (only.length && !only.includes(l.id)) return;
  let prevSol = null;
  l.steps.forEach((s, i) => {
    const id = l.id + '#' + (i + 1); steps++;
    if (s.t === 'learn' && s.code && s.norun) { long(id, 'example', s.code); return; }      // real assembly language, shown and not run (Level 5)
    if (s.t === 'learn' && s.code) {
      examples++; long(id, 'example', s.code);
      const r = CW.run(s.code, { setup: s.setup });
      if (r.err && !s.oops) bad(id, 'the example stops: ' + r.err.split('\n')[0]);
      if (!r.err && s.oops) bad(id, 'marked oops, and runs without a message');
      if (!r.err && !r.screen) bad(id, 'the example shows nothing');
      if (!r.err && CW.isProgram(s.code, s.setup)) {
        const tr = CW.run(s.code, { setup: s.setup, trace: true }), end = tr.steps[tr.steps.length - 1];
        if (tr.steps.length < 2 || !end.end || end.err) bad(id, 'the example can’t be stepped through to the end');
      }
    }
    if (s.t === 'code' || s.t === 'fix') {
      tasks++; long(id, 'model answer', s.sol); long(id, 'starter', s.starter);
      const w = CW.run(s.sol, { setup: s.setup });
      if (w.err) bad(id, 'the model answer stops: ' + w.err.split('\n')[0]);
      const ok = CW.check(s, s.sol); if (!ok.ok) bad(id, 'the model answer fails: ' + ok.msg);
      if (CW.check(s, s.starter || '').ok) bad(id, 'the starter passes');
      if (s.starter && CW.check(s, '').ok) bad(id, 'an empty answer passes');
      if (!s.hideGoal && !CW.goal(s)) bad(id, 'nothing in the goal box');
      if (s.hideGoal && w.kind !== 'circuit') bad(id, 'only light tasks hide their goal');
      if (s.carry && (prevSol === null || String(s.starter || '').trim() !== prevSol.trim())) bad(id, 'a later stage should start from the stage before');
      if (w.kind === 'program' && !s.alt && (w.stored || []).length) bad(id, 'a program task that stores should try other numbers too (alt)');
      if (s.fast) { const st = CW.run(s.starter || '', { setup: s.setup }); if (!w.ticks || w.ticks > s.fast) bad(id, 'the model answer takes ' + w.ticks + ' ticks, more than fast: ' + s.fast); if (!st.err && st.ticks <= s.fast && CW.check(Object.assign({}, s, { fast: 0 }), s.starter || '').ok) bad(id, 'the starter is already fast enough'); }
      prevSol = s.sol;
    }
    if (s.t === 'open') {
      tasks++; long(id, 'model answer', s.sol);
      s.checks.forEach((k, j) => { if (!probeOk(s, s.sol, k)) bad(id, 'the model answer misses check ' + (j + 1) + ': ' + k.text); });
      if (s.checks.every(k => probeOk(s, s.starter || '', k))) bad(id, 'the starter ticks every check');
    }
  });
}));
const cases = fs.existsSync(__dirname + '/cwcases.json') ? JSON.parse(fs.readFileSync(__dirname + '/cwcases.json', 'utf8')) : [];
const stepOf = id => { const [lid, n] = id.split('#'); for (const u of C.units) for (const l of u.lessons) if (l.id === lid) return l.steps[n - 1]; return null; };
let nc = 0;
cases.forEach(k => {
  if (only.length && !only.includes(k.step.split('#')[0])) return;
  const s = stepOf(k.step); if (!s) { bad(k.step, 'no such step'); return; }
  const r = CW.check(s, k.code); nc++;
  if (k.ok && !r.ok) bad(k.step, 'should pass: ' + JSON.stringify(k.code) + ' -> ' + r.msg);
  if (!k.ok && r.ok) bad(k.step, 'should fail: ' + JSON.stringify(k.code));
  if (!k.ok && !r.ok && k.msg && !new RegExp(k.msg).test(r.msg)) bad(k.step, 'wrong message for ' + JSON.stringify(k.code) + ': ' + r.msg);
});
console.log(steps + ' steps, ' + examples + ' examples, ' + tasks + ' tasks, ' + nc + ' other answers: ' + fails + ' failures');
process.exit(fails ? 1 : 0);
