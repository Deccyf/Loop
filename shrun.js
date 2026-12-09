// Runs the examples of shell lessons on the practice machine and shows what the learner would see:
//   node shrun.js lx9l1 lx9l2 …          every teaching card's example, and each task's model answer with its check
const fs = require('fs'), vm = require('vm'); const ctx = { console }; vm.createContext(ctx);
const files = ['sim-sh.js', 'sim-pc.js', 'sim-rs.js'].concat(require('./course-files.js')(__dirname));
vm.runInContext(files.map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';globalThis.ALL=[COURSE_LINUX, COURSE_NET, COURSE_SEC]', ctx);
const want = process.argv.slice(2);
for (const c of ctx.ALL) c.units.forEach(u => u.lessons.forEach(l => {
  if (want.indexOf(l.id) < 0) return;
  console.log('\n##### ' + l.id + ' ' + l.title);
  l.steps.forEach((s, i) => {
    const world = c.lang;
    if (s.t === 'learn' && s.code) { const r = ctx.LOOP_SH.run(s.code, { world, setup: s.setup || '' }); console.log('--- #' + (i + 1) + ' learn: ' + s.h + '\n' + r.screen); }
    if (s.t === 'blank' && s.code) { let k = 0; const code = s.code.replace(/___/g, () => s.gaps[k++]); const r = ctx.LOOP_SH.run(code, { world, setup: s.setup || '' }); console.log('--- #' + (i + 1) + ' blank, filled in\n' + r.screen); }
    if (s.t === 'code' || s.t === 'fix') {
      const r = ctx.LOOP_SH.run(s.sol, { world, setup: s.setup || '' });
      console.log('--- #' + (i + 1) + ' task: ' + s.q.slice(0, 90) + '\n' + r.screen.split('\n').filter(x => !/^> /.test(x)).join('\n'));
      if (s.verify) console.log('  verify -> ' + JSON.stringify(r.sim.exec(s.verify)));
      console.log('  check: ' + JSON.stringify(ctx.LOOP_SH.check(s, s.sol, world)).slice(0, 200));
    }
  });
}));
