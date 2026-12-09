// Tests for the practice spreadsheet's Level 4 side (LAMBDA and the functions that take functions, GROUPBY, PIVOTBY, PERCENTOF,
// the REGEX functions, CLEAN, SUBSTITUTE's fourth part, and tasks answered with a named LAMBDA): node t_xl4.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';this.K = CORE;', c);
const X = c.K.xl; let pass = 0, fail = 0;
function t(name, sheet, script, want, names) {
  const sc = X.script(script), cells = X.build(sheet, null, names); Object.keys(sc.cells).forEach(k => { cells[k] = sc.cells[k]; });
  const ev = X.evaluate(cells), got = Object.keys(want).map(k => k + '=' + (ev.vals[k] === undefined ? '' : ev.vals[k])).join(' | '), exp = Object.keys(want).map(k => k + '=' + want[k]).join(' | ');
  if (got === exp) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + exp + '\n  got:  ' + got); }
}
const ck = (name, s, code, ok, re) => { const r = X.check(s, code); if (r.ok === ok && (!re || re.test(r.msg || ''))) pass++; else { fail++; console.log('FAIL check ' + name + ': ' + JSON.stringify(r)); } };
const N = [['n'], [1], [2], [3], [4]];

/* LAMBDA */
t('LAMBDA called at once', N, 'B2: =LAMBDA(x, x*10)(A2)\nB3: =LAMBDA(a, b, a+b)(A2, A3)', { B2: '10', B3: '3' });
t('LAMBDA alone shows #CALC!', N, 'B2: =LAMBDA(x, x*10)', { B2: '#CALC!' });
t('LAMBDA with too few or too many values', N, 'B2: =LAMBDA(a, b, a+b)(A2)\nB3: =LAMBDA(a, a)(A2, A3)', { B2: '#VALUE!', B3: '#VALUE!' });
t('LAMBDA parameter that looks like a cell', N, 'B2: =LAMBDA(x1, x1)(A2)', { B2: '#VALUE!' });
t('LAMBDA r and c allowed', N, 'B2: =LAMBDA(r, c, r*c)(A3, A4)', { B2: '6' });
t('LAMBDA named with LET', N, 'B2: =LET(f, LAMBDA(x, x+1), f(f(A2)))\nB3: =LET(total, LAMBDA(r, SUM(r)), total(A2:A5))', { B2: '3', B3: '10' });
t('LAMBDA keeps the names around it', N, 'B2: =LET(rate, 3, f, LAMBDA(x, x*rate), f(A3))', { B2: '6' });
t('LAMBDA in the Name Manager', N, 'B2: =TWICE(A2)\nB3: =TWICE(A3)+1', { B2: '2', B3: '5' }, { TWICE: 'LAMBDA(x, 2*x)' });
t('named LAMBDA that calls itself', [['n'], [5]], 'B2: =FACT2(A2)', { B2: '120' }, { FACT2: 'LAMBDA(n, IF(n<=1, 1, n*FACT2(n-1)))' });
t('named LAMBDA for ever', [['n'], [5]], 'B2: =LOOPY(A2)', { B2: '#NUM!' }, { LOOPY: 'LAMBDA(n, LOOPY(n+1))' });
t('named LAMBDA cannot see the caller\u2019s names', [['n'], [5]], 'B2: =LET(k, 100, ADDK(A2))', { B2: '#NAME?' }, { ADDK: 'LAMBDA(n, n+k)' });
t('a function by name alone', N, 'B2: =SUM', { B2: '#CALC!' });
t('unknown name still #NAME?', N, 'B2: =NOSUCH(A2)\nB3: =nosuch', { B2: '#NAME?', B3: '#NAME?' });

/* MAP, BYROW, BYCOL, REDUCE, SCAN, MAKEARRAY */
t('MAP', N, 'B2: =MAP(A2:A5, LAMBDA(v, v*10))', { B2: '10', B3: '20', B5: '40' });
t('MAP with a name', N, 'B2: =MAP(A2:A3, TWICE)', { B2: '2', B3: '4' }, { TWICE: 'LAMBDA(x, 2*x)' });
t('MAP with two lists', [['a', 'b'], [1, 10], [2, 20]], 'C2: =MAP(A2:A3, B2:B3, LAMBDA(x, y, x+y))', { C2: '11', C3: '22' });
t('MAP lists of different sizes', [['a', 'b'], [1, 10], [2, 20], [3]], 'C2: =MAP(A2:A4, B2:B3, LAMBDA(x, y, x+y))', { C2: '#VALUE!' });
t('MAP with no function', N, 'B2: =MAP(A2:A5, 3)', { B2: '#VALUE!' });
t('MAP answer that is a list', N, 'B2: =MAP(A2:A3, LAMBDA(v, A2:A3))', { B2: '#CALC!', B3: '#CALC!' });
const R = [['a', 'b', 'c'], [1, 2, 3], [4, 5, 6]];
t('BYROW', R, 'D2: =BYROW(A2:C3, LAMBDA(row, SUM(row)))', { D2: '6', D3: '15' });
t('BYROW by name', R, 'D2: =BYROW(A2:C3, MAX)', { D2: '3', D3: '6' });
t('BYCOL', R, 'A5: =BYCOL(A2:C3, SUM)', { A5: '5', B5: '7', C5: '9' });
t('REDUCE', N, 'B2: =REDUCE(0, A2:A5, LAMBDA(t, v, t+v*v))\nB3: =REDUCE(1, A2:A5, LAMBDA(t, v, t*v))', { B2: '30', B3: '24' });
t('SCAN', N, 'B2: =SCAN(0, A2:A5, LAMBDA(t, v, t+v))', { B2: '1', B3: '3', B4: '6', B5: '10' });
t('SCAN from a cell, over a spilled list', [['start', 100], ['x'], [5], [-20]], 'C3: =SEQUENCE(2)\nD3: =SCAN(B1, C3#, LAMBDA(t, v, t+v))', { D3: '101', D4: '103' });
t('MAKEARRAY', N, 'C2: =MAKEARRAY(2, 3, LAMBDA(r, c, r*c))', { C2: '1', E2: '3', E3: '6' });

/* GROUPBY */
const S = [['Region', 'Rep', 'Sales'], ['North', 'Ann', 120], ['South', 'Bo', 80], ['North', 'Cy', 200], ['West', 'Di', 50], ['South', 'Eve', 150]];
t('GROUPBY sum, sorted, with a total', S, 'E2: =GROUPBY(A2:A6, C2:C6, SUM)', { E2: 'North', F2: '320', E3: 'South', F3: '230', E4: 'West', F4: '50', E5: 'Total', F5: '600', E6: '' });
t('GROUPBY no total, largest first', S, 'E2: =GROUPBY(B2:B6, C2:C6, SUM, , 0, -2)', { E2: 'Cy', F2: '200', E3: 'Eve', E5: 'Bo', E6: 'Di', F6: '50', E7: '' });
t('GROUPBY total first', S, 'E2: =GROUPBY(A2:A6, C2:C6, MAX, , -1)', { E2: 'Total', F2: '200', E3: 'North', F3: '200' });
t('GROUPBY count and average', S, 'E2: =GROUPBY(A2:A6, C2:C6, COUNT)\nH2: =GROUPBY(A2:A6, C2:C6, AVERAGE)', { F2: '2', F5: '5', I2: '160', I5: '120' });
t('GROUPBY sorted Z to A', S, 'E2: =GROUPBY(A2:A6, C2:C6, SUM, , 0, -1)', { E2: 'West', E4: 'North' });
t('GROUPBY with headings shown', S, 'E2: =GROUPBY(A1:A6, C1:C6, SUM, 3)', { E2: 'Region', F2: 'Sales', E3: 'North', E6: 'Total', F6: '600' });
t('GROUPBY headings found by themselves', S, 'E2: =GROUPBY(A1:A6, C1:C6, SUM)', { E2: 'North', F2: '320', E5: 'Total' });
t('GROUPBY with a test', S, 'E2: =GROUPBY(A2:A6, C2:C6, SUM, , , , C2:C6>=100)', { E2: 'North', F2: '320', E3: 'South', F3: '150', E4: 'Total', F4: '470' });
t('GROUPBY test that keeps nothing', S, 'E2: =GROUPBY(A2:A6, C2:C6, SUM, , , , C2:C6>1000)', { E2: '#CALC!' });
t('GROUPBY PERCENTOF', S, 'E2: =GROUPBY(A2:A6, C2:C6, PERCENTOF)', { F2: '0.5333333333', F4: '0.0833333333', F5: '1' });
t('GROUPBY a LAMBDA of your own', S, 'E2: =GROUPBY(A2:A6, C2:C6, LAMBDA(x, MAX(x)-MIN(x)), , 0)', { F2: '80', F3: '70', F4: '0' });
t('GROUPBY two value columns', [['g', 'a', 'b'], ['x', 1, 10], ['y', 2, 20], ['x', 3, 30]], 'E2: =GROUPBY(A2:A4, B2:C4, SUM)', { E2: 'x', F2: '4', G2: '40', E4: 'Total', G4: '60' });
t('GROUPBY sizes that differ', S, 'E2: =GROUPBY(A2:A6, C2:C5, SUM)', { E2: '#VALUE!' });
t('GROUPBY by a spilled list', S, 'E2: =GROUPBY(A2:A6, C2:C6, SUM)\nH2: =INDEX(E2#, 1, 2)', { H2: '320' });

/* PIVOTBY */
const Q = [['Region', 'Quarter', 'Sales'], ['North', 'Q1', 120], ['South', 'Q1', 80], ['North', 'Q2', 200], ['West', 'Q1', 50], ['South', 'Q2', 150]];
t('PIVOTBY with totals', Q, 'E2: =PIVOTBY(A2:A6, B2:B6, C2:C6, SUM)', { E2: '', F2: 'Q1', G2: 'Q2', H2: 'Total', E3: 'North', F3: '120', G3: '200', H3: '320', E5: 'West', G5: '', H5: '50', E6: 'Total', F6: '250', G6: '350', H6: '600' });
t('PIVOTBY no totals', Q, 'E2: =PIVOTBY(A2:A6, B2:B6, C2:C6, COUNT, , 0, , 0)', { H2: '', E6: '', F3: '1', G4: '1' });
t('PIVOTBY rows Z to A', Q, 'E2: =PIVOTBY(A2:A6, B2:B6, C2:C6, SUM, , 0, -1, 0)', { E3: 'West', E5: 'North' });

/* PERCENTOF, REGEX, CLEAN, SUBSTITUTE */
t('PERCENTOF', S, 'E2: =PERCENTOF(C2, C2:C6)\nE3: =PERCENTOF(C2:C3, C2:C6)\nE4: =PERCENTOF(C2, D2:D3)', { E2: '0.2', E3: '0.3333333333', E4: '#DIV/0!' });
const T = [['t'], ['AB-1234'], ['ab-1234'], ['Ref AB-1234']];
t('REGEXTEST', T, 'B2: =REGEXTEST(A2, "^[A-Z]{2}-\\d{4}$")\nB3: =REGEXTEST(A3, "^[A-Z]{2}-\\d{4}$")\nC3: =REGEXTEST(A3, "^[A-Z]{2}-\\d{4}$", 1)\nB4: =REGEXTEST(A4, "[A-Z]{2}-\\d{4}")', { B2: 'TRUE', B3: 'FALSE', C3: 'TRUE', B4: 'TRUE' });
t('REGEXTEST over a list', T, 'B2: =REGEXTEST(A2:A4, "^[A-Z]")', { B2: 'TRUE', B3: 'FALSE', B4: 'TRUE' });
t('REGEXTEST on a number', [['n'], [12345]], 'B2: =REGEXTEST(A2, "^\\d{5}$")', { B2: 'TRUE' });
t('REGEXTEST bad pattern', T, 'B2: =REGEXTEST(A2, "[")', { B2: '#VALUE!' });
const P = [['t'], ['Box of 12 mugs'], ['no number'], ['DylanWilliams']];
t('REGEXEXTRACT first match', P, 'B2: =REGEXEXTRACT(A2, "\\d+")\nC2: =VALUE(REGEXEXTRACT(A2, "\\d+"))', { B2: '12', C2: '12' });
t('REGEXEXTRACT no match', P, 'B3: =REGEXEXTRACT(A3, "\\d+")\nC3: =IFNA(REGEXEXTRACT(A3, "\\d+"), "none")', { B3: '#N/A', C3: 'none' });
t('REGEXEXTRACT every match and groups', P, 'B4: =REGEXEXTRACT(A4, "[A-Z][a-z]+", 1)\nB6: =REGEXEXTRACT(A2, "(\\w+) of (\\d+)", 2)', { B4: 'Dylan', C4: 'Williams', B6: 'Box', C6: '12' });
const H = [['t'], ['07700 900-123'], ['Lee, Ann'], ['a-b-c']];
t('REGEXREPLACE every match', H, 'B2: =REGEXREPLACE(A2, "[^0-9]", "")', { B2: '07700900123' });
t('REGEXREPLACE with groups', H, 'B3: =REGEXREPLACE(A3, "(\\w+), (\\w+)", "$2 $1")', { B3: 'Ann Lee' });
t('REGEXREPLACE one match only', H, 'B4: =REGEXREPLACE(A4, "-", "+", 1)\nC4: =REGEXREPLACE(A4, "-", "+", -1)\nD4: =REGEXREPLACE(A4, "-", "+", 5)', { B4: 'a+b-c', C4: 'a-b+c', D4: 'a-b-c' });
t('REGEXREPLACE ignoring capitals', [['t'], ['Tea tea TEA']], 'B2: =REGEXREPLACE(A2, "tea", "x")\nC2: =REGEXREPLACE(A2, "tea", "x", 0, 1)', { B2: 'Tea x TEA', C2: 'x x x' });
t('CLEAN', [['t'], ['T12\n']], 'B2: =LEN(A2)\nC2: =LEN(CLEAN(A2))\nD2: =CLEAN(A2)', { B2: '4', C2: '3', D2: 'T12' });
t('SUBSTITUTE which one', H, 'B4: =SUBSTITUTE(A4, "-", "+", 2)\nC4: =SUBSTITUTE(A4, "-", "+")\nD4: =SUBSTITUTE(A4, "-", "+", 9)\nE4: =SUBSTITUTE(A4, "", "+")', { B4: 'a-b+c', C4: 'a+b+c', D4: 'a-b-c', E4: 'a-b-c' });
t('SUBSTITUTE bad instance', H, 'B4: =SUBSTITUTE(A4, "-", "+", 0)', { B4: '#VALUE!' });

/* tasks answered with a LAMBDA that the sheet keeps under a name */
const ship = { sheet: [['Parcel', 'kg', 'Cost'], ['A', 1.5], ['B', 2], ['C', 3.5], ['D', 6]], asName: 'SHIPPING', use: '=SHIPPING(B2)', fill: ['C2', 'C3', 'C4', 'C5'], sol: '=LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))' };
ck('named task right', ship, '=LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))', true);
ck('named task, other names and shape', ship, '=LAMBDA(w, 3.5+MAX(w-2, 0)*1.2)', true);
ck('named task wrong rate', ship, '=LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.5))', false);
ck('named task, a value not a function', ship, '=3.5', false, /#VALUE!/);
ck('named task, a cell inside', ship, '=LAMBDA(kg, IF(B2<=2, 3.5, 3.5+(B2-2)*1.2))', false);
const ev = X.evaluate(X.place(ship, '=LAMBDA(kg, kg*2)'));
if (ev.vals.C4 === '7' && ev.names.some(n => n[0] === 'SHIPPING' && /kg\*2/.test(n[1]))) pass++; else { fail++; console.log('FAIL the named answer should be shown as a name: ' + JSON.stringify(ev.names) + ' ' + ev.vals.C4); }
const vat = { sheet: [['Item', 'Price', 'With VAT'], ['Desk', 120], ['Lamp', 30]], names: { WITHVAT: 'LAMBDA(price, price*1.2)' }, cell: 'C2', also: ['C3'], sol: '=MAP(B2:B3, WITHVAT)' };
ck('MAP task right', vat, '=MAP(B2:B3, WITHVAT)', true);
ck('MAP task with a LAMBDA written out', vat, '=MAP(B2:B3, LAMBDA(p, p*1.2))', true);
ck('MAP task in one cell only', vat, '=WITHVAT(B2)', false);
const grp = { sheet: S, cell: 'E2', also: ['E3', 'E4', 'E5', 'F2', 'F3', 'F4', 'F5'], sol: '=GROUPBY(A2:A6, C2:C6, COUNT)' };
ck('GROUPBY task right', grp, '=GROUPBY(A2:A6, C2:C6, COUNT)', true);
ck('GROUPBY task with COUNTA on another column', grp, '=GROUPBY(A2:A6, B2:B6, COUNTA)', true);
ck('GROUPBY task with SUM', grp, '=GROUPBY(A2:A6, C2:C6, SUM)', false);
ck('GROUPBY task with no total', grp, '=GROUPBY(A2:A6, C2:C6, COUNT, , 0)', false);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
