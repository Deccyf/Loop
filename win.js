// Try commands on the practice Windows PC (sim-win.js) from the shell:  node win.js "dir\ncd Documents" ["@admin\n@unplug"]
const W = require('./sim-win.js');
const code = (process.argv[2] || 'dir').replace(/\\n/g, '\n'), setup = (process.argv[3] || '').replace(/\\n/g, '\n');
const r = W.run(code, { setup });
console.log(r.screen);
if (r.err) console.log('\n[err] ' + r.err.split('\n').slice(-1)[0]);
if (r.sim.setupErr) console.log('[setup] ' + r.sim.setupErr);
