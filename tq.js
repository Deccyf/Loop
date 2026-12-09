// Runs T-SQL in the app's own engine, from the command line:   node tq.js 'SELECT 1;' ['more…']   (each argument is a fresh database; \n in the text is a new line)
// With --setup 'SQL' first, that SQL builds the starting tables for every run.
const fs = require('fs'), vm = require('vm');
const initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c);
let args = process.argv.slice(2), setup = '';
if (args[0] === '--setup') { setup = args[1].replace(/\\n/g, '\n'); args = args.slice(2); }
(async () => {
  for (const a of args) {
    const r = await K.tsql.run(a.replace(/\\n/g, '\n'), { setup });
    console.log('── ' + a.replace(/\\n/g, ' ⏎ ').slice(0, 200) + '\n' + (r.screen || '') + (r.err ? '[error] ' + (r.err.message || JSON.stringify(r.err)) : ''));
  }
})().catch(e => { console.error('crashed:', e); process.exit(1); });
