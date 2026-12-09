// Runs a Worker in the app's own engine, from the command line:   node cfq.js worker.js 'GET /' 'POST /notes {"text":"hi"}' …
// A request is "METHOD /path [body]" or a JSON object such as {"method":"GET","path":"/","headers":{…}}. Options come from a JSON file with --opts file (vars, kv, d1, net, r2).
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob, unescape, encodeURIComponent }; c.self = c; c.globalThis = c; vm.createContext(c);
['sval.patched.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c);
let args = process.argv.slice(2), opts = {};
if (args[0] === '--opts') { opts = JSON.parse(fs.readFileSync(args[1], 'utf8')); args = args.slice(2); }
const code = fs.readFileSync(args[0], 'utf8'), reqs = args.slice(1).map(a => a.trim().charAt(0) === '{' ? JSON.parse(a) : a);
K.cf.run(code, Object.assign({}, opts, reqs.length ? { reqs } : {})).then(r => { console.log(r.screen + (r.err ? '\n[error] ' + JSON.stringify(r.err) + (r.line ? ' at line ' + r.line : '') : '')); }).catch(e => { console.error('crashed:', e); process.exit(1); });
