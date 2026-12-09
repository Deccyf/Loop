// Tests for the practice spreadsheet's Level 5 side (CHOOSEROWS, TOCOL, TOROW, WRAPROWS, WRAPCOLS, EXPAND; NPV, IRR, IPMT, PPMT,
// NPER and PMT or FV paid at the start of each period; ISFORMULA and FORMULATEXT; a column against a row in a sum; a minus sign on a
// whole list; INDEX handing back a whole row or column; FILTER along a row; FIND and SEARCH handing on an error): node t_xl5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(['sim-sh.js', 'sim-pc.js', 'core.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';this.K = CORE;', c);
const X = c.K.xl; let pass = 0, fail = 0;
function t(name, sheet, script, want, names) {
  const sc = X.script(script), cells = X.build(sheet, null, names); Object.keys(sc.cells).forEach(k => { cells[k] = sc.cells[k]; });
  const ev = X.evaluate(cells), got = Object.keys(want).map(k => k + '=' + (ev.vals[k] === undefined ? '' : ev.vals[k])).join(' | '), exp = Object.keys(want).map(k => k + '=' + want[k]).join(' | ');
  if (got === exp) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + exp + '\n  got:  ' + got); }
}
const ck = (name, s, code, ok, re) => { const r = X.check(s, code); if (r.ok === ok && (!re || re.test(r.msg || ''))) pass++; else { fail++; console.log('FAIL check ' + name + ': ' + JSON.stringify(r)); } };

/* Lists in any shape */
const G = [['g', 'a', 'b', 'c'], ['r1', 'Ann', 'Bo', 'Cy'], ['r2', 'Di', null, 'Eve'], ['r3', 'Fay', 'Gus', 'Hal']];
t('CHOOSEROWS first and last', G, 'F1: =CHOOSEROWS(B2:D4, 1, -1)', { F1: 'Ann', H1: 'Cy', F2: 'Fay', H2: 'Hal', F3: '' });
t('CHOOSEROWS out of range', G, 'F1: =CHOOSEROWS(B2:D4, 4)\nF2: =CHOOSEROWS(B2:D4, 0)', { F1: '#VALUE!', F2: '#VALUE!' });
t('TOCOL row by row, a gap as 0', G, 'F1: =TOCOL(B2:D3)', { F1: 'Ann', F2: 'Bo', F3: 'Cy', F4: 'Di', F5: '0', F6: 'Eve', F7: '' });
t('TOCOL leaving gaps out', G, 'F1: =TOCOL(B2:D3, 1)', { F4: 'Di', F5: 'Eve', F6: '' });
t('TOCOL down the columns', G, 'F1: =TOCOL(B2:C4, 1, TRUE)', { F1: 'Ann', F2: 'Di', F3: 'Fay', F4: 'Bo', F5: 'Gus', F6: '' });
t('TOCOL leaving errors out', [['x'], [1], ['=1/0'], [3]], 'B1: =TOCOL(A2:A4, 2)\nC1: =TOCOL(A2:A4)', { B1: '1', B2: '3', B3: '', C2: '#DIV/0!' });
t('TOCOL bad ignore', G, 'F1: =TOCOL(B2:D3, 4)', { F1: '#VALUE!' });
t('TOROW', G, 'A6: =TOROW(B2:C3, 1)', { A6: 'Ann', B6: 'Bo', C6: 'Di', D6: '' });
t('UNIQUE of TOCOL', G, 'F1: =SORT(UNIQUE(TOCOL(B2:D4, 1)))\nG1: =ROWS(F1#)', { F1: 'Ann', F8: 'Hal', G1: '8' });
const L = [['n'], ['a'], ['b'], ['c'], ['d'], ['e']];
t('WRAPROWS padded with #N/A', L, 'C1: =WRAPROWS(A2:A6, 2)', { C1: 'a', D1: 'b', C2: 'c', D2: 'd', C3: 'e', D3: '#N/A' });
t('WRAPROWS padded with empty text', L, 'C1: =WRAPROWS(A2:A6, 3, "")', { C1: 'a', E1: 'c', C2: 'd', D2: 'e', E2: '' });
t('WRAPCOLS', L, 'C1: =WRAPCOLS(A2:A6, 2, "-")', { C1: 'a', C2: 'b', D1: 'c', E1: 'e', E2: '-' });
t('WRAPROWS from a row, and from a grid', [['a', 'b', 'c', 'd']], 'A3: =WRAPROWS(A1:D1, 2)\nA6: =WRAPROWS(A1:D2, 2)\nA7: =WRAPROWS(A1:D1, 0)', { A3: 'a', B4: 'd', A6: '#VALUE!', A7: '#NUM!' });
t('EXPAND', [['a', 'b'], ['c', 'd']], 'D1: =EXPAND(A1:B2, 3, 3, 0)\nD5: =EXPAND(A1:B2, 1)\nD6: =EXPAND(A1:B1, 2)', { D1: 'a', F1: '0', F3: '0', E2: 'd', D5: '#VALUE!', D6: 'a', E7: '#N/A' });
const N = [['Item', 'Sold', 'Price', '', 'Item', 'Sold', 'Price'], ['Tea', 30, 4, '', 'Tea', 22, 4], ['Jam', 12, 3, '', 'Honey', 9, 6]];
t('VSTACK with one heading, CHOOSECOLS', N, 'A5: =VSTACK(A1:C3, DROP(E1:G3, 1))\nE5: =CHOOSECOLS(VSTACK(A2:C3, E2:G3), 1, 3)', { A5: 'Item', A8: 'Tea', A9: 'Honey', C9: '6', A10: '', E5: 'Tea', F6: '3', E8: 'Honey', F8: '6' });

/* Money over time */
t('NPV, Microsoft’s example', [[]], 'A1: =ROUND(NPV(0.1, -10000, 3000, 4200, 6800), 2)', { A1: '1188.44' });
t('NPV of a range skips text and blanks', [['r', 0.05], ['x', 1000], ['y', 'n/a'], ['z'], ['w', 1000]], 'C1: =ROUND(NPV(B1, B2:B5), 2)', { C1: '1859.41' });
t('NPV with today outside', [['Rate', 0.06], [-5000], [1400], [1400], [1400], [1400]], 'C1: =ROUND(A2+NPV(B1, A3:A6), 2)', { C1: '-148.85' });
const I = [['v'], [-70000], [12000], [15000], [18000], [21000], [26000]];
t('IRR, Microsoft’s examples', I, 'B1: =ROUND(IRR(A2:A6), 4)\nB2: =ROUND(IRR(A2:A7), 4)\nB3: =ROUND(IRR(A2:A4, -0.1), 4)', { B1: '-0.0212', B2: '0.0866', B3: '-0.4435' });
t('IRR needs money both ways', I, 'B1: =IRR(A3:A7)', { B1: '#NUM!' });
t('NPV at the IRR is nothing', I, 'B1: =ROUND(A2+NPV(IRR(A2:A7), A3:A7), 6)', { B1: '0' });
const M = [['Loan', 5000], ['Rate', 0.06], ['Months', 24]];
t('IPMT and PPMT make PMT', M, 'D1: =IPMT(B2/12, 1, B3, B1)\nD2: =ROUND(PPMT(B2/12, 1, B3, B1), 2)\nD3: =ROUND(IPMT(B2/12, 7, B3, B1)+PPMT(B2/12, 7, B3, B1)-PMT(B2/12, B3, B1), 9)', { D1: '-25', D2: '-196.6', D3: '0' });
t('IPMT for a payment that doesn’t exist', M, 'D1: =IPMT(B2/12, 25, B3, B1)\nD2: =PPMT(B2/12, 0, B3, B1)', { D1: '#NUM!', D2: '#NUM!' });
t('IPMT over a list of months', M, 'D1: =SEQUENCE(3)\nE1: =ROUND(-IPMT(B2/12, D1#, B3, B1), 2)', { E1: '25', E2: '24.02', E3: '23.03' });
t('interest over the whole loan', M, 'D1: =ROUND(SUM(-IPMT(B2/12, SEQUENCE(B3), B3, B1)), 2)\nD2: =ROUND(-PMT(B2/12, B3, B1)*B3-B1, 2)', { D1: '318.47', D2: '318.47' });
t('paid at the start of each period', M, 'D1: =ROUND(PMT(B2/12, B3, B1, 0, 1), 2)\nD2: =IPMT(B2/12, 1, B3, B1, 0, 1)\nD3: =ROUND(IPMT(B2/12, 2, B3, B1, 0, 1), 4)\nD4: =ROUND(FV(B2/12, 10, -200, 0, 1), 2)', { D1: '-220.5', D2: '0', D3: '-23.8975', D4: '2055.83' });
t('NPER', M, 'D1: =ROUND(NPER(B2/12, -300, B1), 4)\nD2: =ROUNDUP(NPER(B2/12, -300, B1), 0)\nD3: =NPER(0, -250, B1)\nD4: =NPER(B2/12, -20, B1)', { D1: '17.4457', D2: '18', D3: '20', D4: '#NUM!' });
t('NPER with a payment the wrong way round', M, 'D1: =ROUND(NPER(B2/12, 300, B1), 2)', { D1: '-16.05' });
t('a schedule with SCAN', [['Loan', 3000], ['Rate', 0.06], ['Months', 12]], 'A5: =SEQUENCE(B3)\nB5: =-PPMT(B2/12, A5#, B3, B1)\nC5: =ROUND(SCAN(B1, B5#, LAMBDA(owed, part, owed-part)), 2)', { C5: '2756.8', C15: '256.91', C16: '0' });

/* Models: a column against a row, and other sums on whole lists */
const P = [['Cost', 0.9], ['Fixed', 150], [], ['', 2.5, 3, 3.5], [60], [80]];
t('a column against a row gives every pair', P, 'B5: =(B4:D4-B1)*A5:A6-B2', { B5: '-54', D5: '6', B6: '-22', D6: '58', E5: '', B7: '' });
t('two columns of different lengths', [['a', 'b'], [1, 10], [2, 20], [3, 30], [null, 40]], 'C2: =A2:A4*B2:B5', { C2: '10', C4: '90', C5: '#N/A' });
t('a row against a grid', [[1, 2], [3, 4], [10, 100]], 'D1: =A1:B2*A3:B3', { D1: '10', E1: '200', D2: '30', E2: '400' });
t('grids of different sizes', [[1, 2, 3], [4, 5, 6]], 'A4: =A1:B2+A1:C1', { A4: '2', B4: '4', C4: '#N/A', A5: '5', C5: '#N/A' });
t('a minus sign on a list', [['x'], [2], ['t'], [5]], 'B2: =-A2:A4\nC2: =SUM(--(A2:A4>1))\nD2: =A2:A4%', { B2: '-2', B3: '#VALUE!', B4: '-5', C2: '3', D2: '0.02', D3: '#VALUE!', D4: '0.05' });
t('the first price that pays', [['Price', 'Profit'], [2, -62], [2.5, -22], [3, 18], [3.5, 58]], 'D1: =XLOOKUP(TRUE, B2:B5>=0, A2:A5)\nD2: =MINIFS(A2:A5, B2:B5, ">=0")', { D1: '3', D2: '3' });
const SC = [['', 'Low', 'Base', 'High'], ['Price', 2.8, 3, 3.2], ['Cups', 70, 100, 130], ['Cost', 1, 0.9, 0.85], [], ['Scenario', 'High']];
t('a scenario’s whole column, four ways', SC, 'F1: =XLOOKUP(B6, B1:D1, B2:D4)\nG1: =CHOOSECOLS(B2:D4, XMATCH(B6, B1:D1))\nH1: =INDEX(B2:D4, , MATCH(B6, B1:D1, 0))\nI1: =FILTER(B2:D4, B1:D1=B6)', { F1: '3.2', F3: '0.85', G2: '130', H1: '3.2', H3: '0.85', I1: '3.2', I2: '130', J1: '' });
t('INDEX with a column of 0, and a row of 0', SC, 'F1: =INDEX(B2:D4, 2, 0)\nF3: =INDEX(B2:D4, 0, 1)\nF6: =INDEX(B2:D4, , 4)', { F1: '70', H1: '130', F3: '2.8', F5: '1', F6: '#REF!' });
t('FILTER along a row finding nothing', SC, 'F1: =FILTER(B2:D4, B1:D1="None", "no such case")', { F1: 'no such case' });
t('a model in one LET', SC, 'F1: =LET(col, XLOOKUP(B6, B1:D1, B2:D4), price, INDEX(col, 1), cups, INDEX(col, 2), cost, INDEX(col, 3), (price-cost)*cups)', { F1: '305.5' });
t('LET over a list of prices', [['Cost', 1.2], ['Start', 220], ['Lost', 40], ['Fixed', 60]], 'D1: =SEQUENCE(13, 1, 2, 0.25)\nE1: =LET(price, D1#, sold, B2-B3*price, (price-B1)*sold-B4)\nF1: =XLOOKUP(MAX(E1#), E1#, D1#)', { D1: '2', D13: '5', E1: '52', E6: '124.5', F1: '3.25' });

/* Looking at what's typed in a cell */
const A = [['Item', 'Qty', 'Price', 'Total'], ['Desk', 2, 120, '=B2*C2'], ['Lamp', 3, 30, '=B3*C3'], ['Chair', 4, 85, 340], ['Rug', 1, 90, '=ROUND(B5*C5, 2)']];
t('ISFORMULA', A, 'E2: =ISFORMULA(D2)\nE4: =ISFORMULA(D4)\nE6: =ISFORMULA(A1)', { E2: 'TRUE', E4: 'FALSE', E6: 'FALSE' });
t('FORMULATEXT', A, 'E2: =FORMULATEXT(D2)\nE4: =FORMULATEXT(D4)\nE5: =FORMULATEXT(D5)\nF4: =IFNA(FORMULATEXT(D4), "Typed in")', { E2: '=B2*C2', E4: '#N/A', E5: '=ROUND(B5*C5, 2)', F4: 'Typed in' });
t('ISFORMULA over a range, counted', A, 'F1: =ISFORMULA(D2:D5)\nG1: =SUM(--NOT(ISFORMULA(D2:D5)))\nG2: =SUMPRODUCT(--ISFORMULA(D2:D5))', { F1: 'TRUE', F3: 'FALSE', F4: 'TRUE', G1: '1', G2: '3' });
t('ISFORMULA and FORMULATEXT need a cell', A, 'F1: =ISFORMULA(5)\nF2: =FORMULATEXT("D2")\nF3: =ISFORMULA(D2, D3)', { F1: '#VALUE!', F2: '#VALUE!', F3: '#VALUE!' });
t('a spilled cell holds no formula of its own', A, 'F1: =SEQUENCE(2)\nG1: =ISFORMULA(F1)\nG2: =ISFORMULA(F2)', { G1: 'TRUE', G2: 'FALSE' });
t('looking for IFERROR in a formula', [['x', '=IFERROR(1/0, 0)', '=1+1', 5]], 'A3: =ISNUMBER(SEARCH("IFERROR", FORMULATEXT(B1)))\nB3: =ISNUMBER(SEARCH("IFERROR", FORMULATEXT(C1)))\nC3: =ISNUMBER(SEARCH("IFERROR", FORMULATEXT(D1)))\nD3: =SEARCH("N", FORMULATEXT(D1))', { A3: 'TRUE', B3: 'FALSE', C3: 'FALSE', D3: '#N/A' });
t('FIND and SEARCH hand an error on', [['=1/0']], 'B1: =FIND("x", A1)\nC1: =SEARCH(A1, "abc")\nD1: =SEARCH("b", "abc")', { B1: '#DIV/0!', C1: '#DIV/0!', D1: '2' });

/* Tasks: other right answers pass, and answers that only fit the sheet on show don't */
const aud = { sheet: A.concat([[], ['Typed']]), cell: 'B7', sol: '=SUM(--NOT(ISFORMULA(D2:D5)))', vary: [[['Item', 'Qty', 'Price', 'Total'], ['Desk', 2, 120, 240], ['Lamp', 3, 30, 90], ['Chair', 4, 85, '=B4*C4'], ['Rug', 1, 90, 90], [], ['Typed']]] };
ck('typed count right', aud, '=SUM(--NOT(ISFORMULA(D2:D5)))', true);
ck('typed count, another way', aud, '=ROWS(D2:D5)-SUMPRODUCT(--ISFORMULA(D2:D5))', true);
ck('typed count typed in', aud, '=1', false, /wouldn’t if they changed/);
ck('typed count of numbers', aud, '=COUNT(D2:D5)', false);
const grid = { sheet: P, cell: 'B5', also: ['C5', 'D5', 'B6', 'C6', 'D6'], sol: '=(B4:D4-B1)*A5:A6-B2' };
ck('grid right', grid, '=A5:A6*(B4:D4-B1)-B2', true);
ck('grid in one cell only', grid, '=(B4-$B$1)*$A5-$B$2', false, /C5 shows nothing/);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
