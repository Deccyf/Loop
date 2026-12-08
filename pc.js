// Quick look at the parts checker:  node pc.js 'cpu: am5-6 ;; board: am5-matx'
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-pc.js', 'utf8'), c);
const r = c.LOOP_PC.run(process.argv[2].split(/\s*;;\s*/).join('\n'));
console.log(r.screen + (r.err ? '\n[err] ' + r.err : ''));
