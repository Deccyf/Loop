// Colouring code never changes it:  node t_colour.js   (after node build.js)
// Every piece of code in every course is split into coloured parts, and the parts joined up again are the code, character for character.
// (`-At 5pm` once lost its 5 on the way to the screen.)
const vm = require('vm'), fs = require('fs'), c = { console }; vm.createContext(c);
fs.readdirSync(__dirname).filter(f => /^sim-.*\.js$/.test(f)).concat('core.js').sort((a, b) => (a === 'core.js') - (b === 'core.js')).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext(/^var (\w+)/m.exec(fs.readFileSync(__dirname + '/core.js', 'utf8'))[1], c);
let n = 0, bad = 0;
const join = (code, lang) => K.tokenize(code, lang).map(t => t.s).join('');
const t = (where, code, lang) => { n++; const got = join(code, lang); if (got !== code) { bad++; let i = 0; while (got[i] === code[i]) i++; console.log('FAIL ' + where + ': the code changes at ' + JSON.stringify(code.slice(Math.max(0, i - 15), i + 15))); } };
const all = (v, where, lang) => { if (typeof v === 'string') t(where, v, lang); else if (Array.isArray(v)) v.forEach(x => all(x, where, lang)); };
require('./course-files.js').load(__dirname).ALL.forEach(C => C.units.forEach(u => u.lessons.forEach(l => l.steps.forEach((s, i) => ['code', 'starter', 'sol', 'lines', 'items', 'before', 'after'].forEach(k => all(s[k], l.id + '#' + (i + 1) + ' ' + k, s.lang || C.lang))))));
['-At 5pm', '7zip 3a.b', 'a#b # note', '$x[0]..3d "un', "'", '`"', 'é 1e5x', '[int]3x', '-5', '--x', '@{ a = 1b }', '$', '#', '5'].forEach(s => Object.keys(K.LANG || { ps: 1, win: 1, py: 1, js: 1, sh: 1, rs: 1, cw: 1, lua: 1, ts: 1, git: 1, tsql: 1, html: 1, css: 1, xl: 1, pc: 1 }).forEach(g => { try { t('a hard one, in ' + g, s, g); } catch (e) { if (!/undefined/.test(e.message)) throw e; } }));
console.log(n + ' pieces of code, ' + bad + ' changed by colouring');
process.exit(bad ? 1 : 0);
