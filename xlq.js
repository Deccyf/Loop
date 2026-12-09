// Tries formulas in the practice spreadsheet:   node xlq.js sheet.json 'E2: =SORT(A2:A7)' 'F2: =…' …      (sheet.json: rows as an array of arrays; or - for an empty sheet)
// Prints the whole grid afterwards, so lists that spread can be seen.
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';this.K = CORE;', c);
const X = c.K.xl, rows = process.argv[2] === '-' ? [[]] : JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const sheet = Array.isArray(rows) ? rows : rows.sheet, names = Array.isArray(rows) ? null : rows.names;
const sc = X.script(process.argv.slice(3).join('\n')), cells = X.build(sheet, null, names); Object.keys(sc.cells).forEach(k => { cells[k] = sc.cells[k]; });
const ev = X.evaluate(cells);
Object.keys(sc.cells).forEach(k => console.log(k + ' ' + sc.cells[k] + '  ->  ' + ev.vals[k]));
const keys = Object.keys(ev.vals).filter(k => ev.vals[k] !== '' && ev.vals[k] !== undefined), maxR = Math.max(1, ...keys.map(k => +k.replace(/\D/g, ''))), cols = [...new Set(keys.map(k => k.replace(/\d/g, '')))].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
console.log('\n     ' + cols.map(x => x.padEnd(12)).join(''));
for (let r = 1; r <= maxR; r++) console.log(String(r).padStart(3) + '  ' + cols.map(x => String(ev.vals[x + r] === undefined ? '' : ev.vals[x + r]).slice(0, 11).padEnd(12)).join(''));
