// Quick look at what the practice machine shows:  node sh.js [world] 'cmd; cmd' ['setup lines']
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
const world = /^(sh|net|sec)$/.test(process.argv[2]) ? process.argv[2] : 'sh', a = process.argv.slice(world === process.argv[2] ? 3 : 2);
const r = c.LOOP_SH.run(a[0].split(/\s*;;\s*/).join('\n'), { world, setup: (a[1] || '').split(/\s*;;\s*/).join('\n') });
console.log(r.screen + (r.err ? '\n[err] ' + r.err : ''));
