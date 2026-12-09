// Quick look at the Git simulator:  node g.js 'cmd ;; cmd' ['setup ;; lines']
const vm = require('vm'), fs = require('fs'); const c = { console, window: {} }; vm.createContext(c);
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c));
const G = vm.runInContext('CORE.git', c);
const r = G.run(process.argv[2].split(/\s*;;\s*/).join('\n'), { setup: (process.argv[3] || '').split(/\s*;;\s*/).join('\n') });
console.log(r.screen + (r.err ? '\n[err] ' + r.err : ''));
