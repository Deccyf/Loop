/* The three largest scripts are kept as parts in src/, each small enough to read and change in one go:
     src/app/*.js  ->  app.js         src/core/*.js  ->  core.js         src/sim-sh/*.js  ->  sim-sh.js
   This joins the parts, in name order, into those three files, which the build and the tests read.
   Run: node join.js            (build.js runs it first, every time)
        node join.js --check    (say whether the joined files are up to date, and change nothing)
   The joined files are made by this script: change the parts, not them. If a joined file has been edited by hand,
   this stops instead of overwriting the edit (--force overwrites). */
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const ROOT = __dirname, SETS = ['app', 'core', 'sim-sh'], MEMO = ROOT + '/src/.joined.json';
const sha = t => crypto.createHash('sha1').update(t, 'utf8').digest('hex');
const CHECK = process.argv.includes('--check'), FORCE = process.argv.includes('--force');

function join() {
  let memo = {}, stale = 0;
  try { memo = JSON.parse(fs.readFileSync(MEMO, 'utf8')); } catch (e) { /* first run */ }
  SETS.forEach(set => {
    const dir = ROOT + '/src/' + set, names = fs.readdirSync(dir).filter(f => /\.js$/.test(f)).sort();
    const parts = names.map(f => fs.readFileSync(dir + '/' + f, 'utf8'));
    // Every part between the opening and the closing one is a run of whole statements, so it must make sense on its own.
    names.forEach((f, i) => {
      if (i === 0 || i === names.length - 1) return;
      try { new vm.Script('(function () { "use strict";\n' + parts[i] + '\n})', { filename: 'src/' + set + '/' + f, lineOffset: -1 }); }
      catch (e) { throw new Error('src/' + set + '/' + f + ' is not a run of whole statements: ' + e.message); }
    });
    const text = parts.join(''), out = ROOT + '/' + set + '.js';
    const now = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null;
    if (now === text) { memo[set] = sha(text); return; }
    if (CHECK) { stale++; console.log(set + '.js is out of date: run node join.js'); return; }
    if (now !== null && memo[set] && memo[set] !== sha(now) && !FORCE)
      throw new Error(set + '.js has been edited by hand since it was last joined. Move the change into the right file in src/' + set + '/ and run again, or use --force to throw the edit away.');
    fs.writeFileSync(out, text); memo[set] = sha(text);
    console.log('joined ' + names.length + ' parts into ' + set + '.js');
  });
  if (!CHECK) fs.writeFileSync(MEMO, JSON.stringify(memo) + '\n');
  return stale;
}
module.exports = join;
if (require.main === module) { try { process.exit(join() ? 1 : 0); } catch (e) { console.error(String(e.message || e)); process.exit(1); } }
