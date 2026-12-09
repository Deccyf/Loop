/* Checks every choice question in every course: the right answer must not stand out by being much longer than the wrong ones.
   Options are shuffled on screen, so length is the only giveaway left. Flags a right answer more than 1.6 times the longest
   wrong one and more than 15 characters longer. Run: node check-choice.js [--show] */
const vm = require('vm'), fs = require('fs'), path = require('path');
const dir = __dirname, ctx = { console }; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(require('./course-files.js')(dir)).forEach(f => { try { load(f); } catch (e) {} });
const names = fs.readdirSync(dir).filter(f => /^(ext-|course).*\.js$/.test(f))
  .flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').match(/COURSE_[A-Z]+(?=\.units)/g) || []);
const seen = new Set(), SHOW = process.argv.includes('--show'); let n = 0, bad = 0;
const listed = (() => { try { return vm.runInContext('COURSES', ctx); } catch (e) { return []; } })();   // the app's own list, then any course named in the files
[...listed, ...new Set(names)].forEach(nm => {
  let c; if (typeof nm === 'string') { try { c = vm.runInContext(nm, ctx); } catch (e) { return; } } else c = nm;
  if (!c || !c.units || seen.has(c)) return; seen.add(c);
  c.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => {
    if (s.t !== 'choice' || !s.opts) return; n++;
    const a = s.a || 0, L = s.opts.map(o => String(o).length), r = L[a], mx = Math.max(...L.filter((_, j) => j !== a));
    if (r > mx * 1.6 && r - mx > 15) { bad++; console.log('FAIL ' + l.id + ' #' + (i + 1) + ': the right answer is ' + r + ' characters, the longest wrong one ' + mx);
      if (SHOW) s.opts.forEach((o, j) => console.log((j === a ? '  * ' : '    ') + o)); }
  })));
});
if (seen.size < 15) { console.log('FAIL only ' + seen.size + ' courses found'); bad++; }
console.log('choice balance: ' + seen.size + ' courses, ' + n + ' choice questions, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
