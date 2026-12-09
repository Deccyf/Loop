// Tests for the newer side of the practice spreadsheet: node t_xl2.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';this.K = CORE;', c);
const X = c.K.xl; let pass = 0, fail = 0;
function t(name, sheet, script, want, names) {
  const sc = X.script(script), cells = X.build(sheet, null, names); Object.keys(sc.cells).forEach(k => { cells[k] = sc.cells[k]; });
  const ev = X.evaluate(cells), got = Object.keys(want).map(k => k + '=' + ev.vals[k]).join(' | '), exp = Object.keys(want).map(k => k + '=' + want[k]).join(' | ');
  if (got === exp) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + exp + '\n  got:  ' + got); }
}
const D = [['Event', 'Date'], ['Order', '03/03/2026'], ['Delivered', '17/03/2026']];
t('date shown', D, 'C1: =B2', { B2: '03/03/2026', C1: '03/03/2026' });
t('date diff', D, 'B5: =B3-B2', { B5: '14' });
t('date plus', D, 'C2: =B2+30\nC3: =B3-7', { C2: '02/04/2026', C3: '10/03/2026' });
t('date parts', D, 'C2: =YEAR(B2)\nC3: =MONTH(B3)\nC4: =DAY(B3)', { C2: '2026', C3: '3', C4: '17' });
t('DATE', D, 'C2: =DATE(2027, 1, 31)\nC3: =DATE(YEAR(B2), 12, 25)\nC4: =DATE(2026, 14, 1)', { C2: '31/01/2027', C3: '25/12/2026', C4: '01/02/2027' });
t('EDATE', D, 'C2: =EDATE(B2, 12)\nC3: =EDATE(DATE(2026,1,31), 1)\nC4: =EDATE(B2, -1)', { C2: '03/03/2027', C3: '28/02/2026', C4: '03/02/2026' });
t('EOMONTH', D, 'C2: =EOMONTH(B2, 0)\nC3: =EOMONTH(DATE(2027,2,10), 0)\nC4: =EOMONTH(B2, -1)+1', { C2: '31/03/2026', C3: '28/02/2027', C4: '01/03/2026' });
t('WEEKDAY', D, 'C2: =WEEKDAY(B2)\nC3: =WEEKDAY(B2, 2)\nC4: =WEEKDAY(DATE(2026,12,6), 2)', { C2: '3', C3: '2', C4: '7' });
t('NETWORKDAYS', D, 'C2: =NETWORKDAYS(B2, B3)\nC3: =NETWORKDAYS(DATE(2026,3,6), DATE(2026,3,9))\nC4: =WORKDAY(DATE(2026,3,6), 1)', { C2: '11', C3: '2', C4: '09/03/2026' });
t('DATEDIF', D, 'C2: =DATEDIF(DATE(1990,5,20), DATE(2026,5,19), "Y")\nC3: =DATEDIF(B2, B3, "D")\nC4: =DATEDIF(DATE(2026,1,15), DATE(2026,3,14), "M")', { C2: '35', C3: '14', C4: '1' });
t('TEXT date', D, 'C2: =TEXT(B2, "d mmmm yyyy")\nC3: =TEXT(B2, "dddd")\nC4: =TEXT(B3, "mmm yy")\nC5: =TEXT(B3, "dd/mm/yyyy")\nC6: ="Due "&B2\nC7: ="Due "&TEXT(B2, "ddd d mmm")', { C2: '3 March 2026', C3: 'Tuesday', C4: 'Mar 26', C5: '17/03/2026', C6: 'Due 46084', C7: 'Due Tue 3 Mar' });
t('TEXT number', [[1234.5, 0.256, 7]], 'A2: =TEXT(A1, "#,##0.00")\nB2: =TEXT(B1, "0%")\nC2: =TEXT(C1, "000")\nD2: ="£"&TEXT(A1, "#,##0")\nE2: =TEXT(B1, "0.0%")\nF2: =TEXT(A1, "0")', { A2: '1,234.50', B2: '26%', C2: '007', D2: '£1,235', E2: '25.6%', F2: '1235' });
t('MIN MAX dates', D, 'C2: =MAX(B2:B3)\nC3: =MIN(B2:B3)\nC4: =MAX(B2:B3)-MIN(B2:B3)', { C2: '17/03/2026', C3: '03/03/2026', C4: '14' });
t('COUNTIF dates', D, 'C2: =COUNTIF(B2:B3, ">"&DATE(2026,3,10))\nC3: =COUNTIF(B2:B3, B2)', { C2: '1', C3: '1' });
const S = [['Region', 'Rep', 'Sales'], ['North', 'Ann', 120], ['South', 'Bo', 80], ['North', 'Cy', 200], ['West', 'Di', 50], ['South', 'Eve', 150], ['North', 'Fay', 90]];
t('IFS family', S, 'E1: =COUNTIFS(A2:A7, "North", C2:C7, ">100")\nE2: =SUMIFS(C2:C7, A2:A7, "North", C2:C7, ">100")\nE3: =MAXIFS(C2:C7, A2:A7, "South")\nE4: =MINIFS(C2:C7, A2:A7, "North")\nE5: =AVERAGEIFS(C2:C7, A2:A7, "South")', { E1: '2', E2: '320', E3: '150', E4: '90', E5: '115' });
t('UNIQUE spills', S, 'E2: =UNIQUE(A2:A7)', { E2: 'North', E3: 'South', E4: 'West' });
t('SORT UNIQUE', S, 'E2: =SORT(UNIQUE(A2:A7), 1, -1)', { E2: 'West', E3: 'South', E4: 'North' });
t('SORT rows', S, 'E2: =SORT(B2:C7, 2, -1)', { E2: 'Cy', F2: '200', E3: 'Eve', F3: '150', E7: 'Di', F7: '50' });
t('FILTER', S, 'E2: =FILTER(B2:C7, A2:A7="North")', { E2: 'Ann', F2: '120', E3: 'Cy', F4: '90', E5: undefined });
t('FILTER two tests', S, 'E2: =FILTER(B2:B7, (A2:A7="North")*(C2:C7>100))\nG2: =FILTER(B2:B7, C2:C7>500, "None")\nH2: =FILTER(B2:B7, C2:C7>500)', { E2: 'Ann', E3: 'Cy', E4: undefined, G2: 'None', H2: '#CALC!' });
t('SPILL blocked', S, 'E2: =UNIQUE(A2:A7)\nE3: x', { E2: '#SPILL!', E3: 'x' });
t('count distinct', S, 'E2: =COUNTA(UNIQUE(A2:A7))\nE3: =SUMPRODUCT((A2:A7="North")*(C2:C7))', { E2: '3', E3: '410' });
t('totals beside a spill', S, 'E2: =UNIQUE(A2:A7)\nF2: =SUMIFS($C$2:$C$7, $A$2:$A$7, E2)\nF3: =SUMIFS($C$2:$C$7, $A$2:$A$7, E3)\nF4: =SUMIFS($C$2:$C$7, $A$2:$A$7, E4)\nG2: =INDEX(E2:E4, MATCH(MAX(F2:F4), F2:F4, 0))', { F2: '410', F3: '230', F4: '50', G2: 'North' });
t('names', [['Rate', 0.2], ['Item', 'Net', 'VAT'], ['Desk', 100], ['Lamp', 30]], 'C3: =B3*Rate\nC4: =B4*Rate\nC5: =SUM(Prices)\nC6: =B3*Nope', { C3: '20', C4: '6', C5: '130', C6: '#NAME?' }, { Rate: 'B1', Prices: 'B3:B4' });
t('old behaviour', [['Item', 'Price'], ['Tea', 3], ['Jam', 2]], 'B4: =SUM(B2:B3)\nB5: =B2&B3\nB6: =IF(B2>2, "dear", "cheap")\nB7: =XLOOKUP("Jam", A2:A3, B2:B3)\nB8: =A2:A3\nB9: =B2/0', { B4: '5', B5: '32', B6: 'dear', B7: '2', B8: '#SPILL!', B9: '#DIV/0!' });
const ck = (name, s, code, ok) => { const r = X.check(s, code); if (r.ok === ok) pass++; else { fail++; console.log('FAIL check ' + name + ': ' + JSON.stringify(r)); } };
const task = { sheet: [['Project', 'Date'], ['Started', '05/01/2026'], ['Finished', '20/02/2026'], [], ['Days']], cell: 'B5', sol: '=B3-B2' };
ck('date task right', task, '=B3-B2', true); ck('date task typed in', task, '=46', false); ck('date task DAYS', task, '=DAYS(B3, B2)', true);
const sp = { sheet: S, cell: 'E2', also: ['E3', 'E4'], sol: '=SORT(UNIQUE(A2:A7))' };
ck('spill task right', sp, '=SORT(UNIQUE(A2:A7))', true); ck('spill task unsorted', sp, '=UNIQUE(A2:A7)', true); ck('spill task wrong', sp, '=UNIQUE(B2:B7)', false);
// ── Level 3: LET, lists built on lists, text taken apart, lookups in bands, ranks, money over time
t('LET', S, 'E1: =LET(x, SUM(C2:C7), n, COUNT(C2:C7), x/n)\nE2: =LET(net, 100, vat, net*0.2, net+vat)\nE3: =LET(q1, 5, q1)\nE4: =LET(r, 5, r)\nE5: =LET(a, 1)\nE6: =LET(sum, 2, sum*3)\nE7: =LET(a, 2, LET(b, a*5, a+b))', { E1: '115', E2: '120', E3: '#NAME?', E4: '#NAME?', E5: '#VALUE!', E6: '6', E7: '12' });
t('LET holds a list', S, 'E2: =LET(regions, UNIQUE(A2:A7), totals, SUMIFS(C2:C7, A2:A7, regions), SORT(HSTACK(regions, totals), 2, -1))', { E2: 'North', F2: '410', E3: 'South', F3: '230', E4: 'West', F4: '50', E5: undefined });
t('IFNA and IFERROR', S, 'E1: =IFNA(XLOOKUP("Zed", B2:B7, C2:C7), "none")\nE2: =IFNA(XLOKUP("Ann", B2:B7, C2:C7), "none")\nE3: =IFERROR(XLOKUP("Ann", B2:B7, C2:C7), "hidden")\nE4: =IFNA(1/0, "none")\nE5: =IFNA(XLOOKUP("Ann", B2:B7, C2:C7), "none")', { E1: 'none', E2: '#NAME?', E3: 'hidden', E4: '#DIV/0!', E5: '120' });
t('IFERROR keeps a list', S, 'E2: =IFERROR(FILTER(B2:B7, A2:A7="North"), "None")\nG2: =IFERROR(FILTER(B2:B7, A2:A7="East"), "None")', { E2: 'Ann', E3: 'Cy', E4: 'Fay', G2: 'None' });
t('SWITCH', S, 'E1: =SWITCH(A2, "North", 1, "South", 2, 0)\nE2: =SWITCH(A5, "North", 1, "South", 2, 0)\nE3: =SWITCH(A5, "North", 1, "South", 2)\nE4: =SWITCH(C2, 120, "a", 80, "b")\nE5: =SWITCH("north", "North", "same")', { E1: '1', E2: '0', E3: '#N/A', E4: 'a', E5: 'same' });
t('text before and after', [['ann.lee@x.example', 'a-b-c', 'Tea: 12']], 'A2: =TEXTBEFORE(A1, "@")\nA3: =TEXTAFTER(A1, "@")\nA4: =TEXTAFTER(B1, "-", -1)\nA5: =TEXTBEFORE(B1, "-", 2)\nA6: =TEXTBEFORE(B1, "#")\nA7: =TEXTAFTER(C1, ": ")+1\nA8: =VALUE(TEXTAFTER(C1, ": "))\nA9: =TEXTBEFORE(B1, "-", -1)\nA10: =TEXTAFTER(B1, "-", 3)', { A2: 'ann.lee', A3: 'x.example', A4: 'c', A5: 'a-b', A6: '#N/A', A7: '13', A8: '12', A9: 'a-b', A10: '#N/A' });
t('TEXTSPLIT', [['a, b, c', 'x=1;y=2']], 'A2: =TEXTSPLIT(A1, ", ")\nA4: =TEXTSPLIT(B1, "=", ";")\nA7: =COUNTA(TEXTSPLIT(A1, ", "))', { A2: 'a', B2: 'b', C2: 'c', A4: 'x', B4: '1', A5: 'y', B5: '2', A7: '3' });
t('cut-out text is text', [['Tea: 12'], ['Jam: 8']], 'B1: =TEXTAFTER(A1, ": ")\nB2: =TEXTAFTER(A2, ": ")\nB3: =SUM(B1:B2)\nC1: =VALUE(TEXTAFTER(A1, ": "))\nC2: =VALUE(TEXTAFTER(A2, ": "))\nC3: =SUM(C1:C2)', { B1: '12', B3: '0', C3: '20' });
t('SORTBY TAKE DROP', S, 'E2: =SORTBY(B2:B7, C2:C7, -1)\nF2: =TAKE(SORTBY(B2:B7, C2:C7, -1), 3)\nG2: =TAKE(SORT(C2:C7), -2)\nH2: =DROP(SORT(C2:C7), 4)\nI2: =TAKE(B2:B7, 0)\nJ2: =SORTBY(B2:B7, A2:A7, 1, C2:C7, -1)', { E2: 'Cy', E3: 'Eve', E7: 'Di', F2: 'Cy', F4: 'Ann', F5: undefined, G2: '150', G3: '200', H2: '150', H3: '200', I2: '#CALC!', J2: 'Cy', J3: 'Ann', J4: 'Fay', J5: 'Eve' });
t('SEQUENCE and the # sign', S, 'E2: =UNIQUE(A2:A7)\nF2: =SUMIFS(C2:C7, A2:A7, E2#)\nG2: =SEQUENCE(COUNTA(E2#))\nH1: =SUM(F2#)\nH2: =ROWS(E2#)\nH3: =SUM(G2#)\nH4: =C2#\nH5: =SEQUENCE(2, 3, 10, 5)', { F2: '410', F3: '230', F4: '50', G2: '1', G4: '3', G5: undefined, H1: '690', H2: '3', H3: '6', H4: '#REF!', H5: '10', I5: '15', J5: '20', H6: '25', J6: '35' });
t('a list made from another list’s cells', S, 'E2: =UNIQUE(A2:A7)\nF2: =SORT(E2:E4, 1, -1)\nG2: =COUNTA(F2:F4)', { E2: 'North', F2: 'West', F3: 'South', F4: 'North', G2: '3' });
t('functions across a list', S, 'E2: =LEN(B2:B4)\nF2: =UPPER(A2:A3)\nG2: =IF(C2:C7>100, "High", "Low")\nH2: =C2:C4*2\nI2: =SUM(IF(A2:A7="North", C2:C7, 0))\nI3: =SUMPRODUCT((MONTH(DATE(2026, C2:C7/10, 1))>10)*1)\nJ2: =XLOOKUP(E2:E4, C2:C7, B2:B7, "?")\nK2: =INDEX(B2:B7, SEQUENCE(2))', { E2: '3', E3: '2', E4: '2', F2: 'NORTH', F3: 'SOUTH', G2: 'High', G3: 'Low', G7: 'Low', H2: '240', H4: '400', I2: '410', I3: '1', J2: '?', K2: 'Ann', K3: 'Bo' });
t('stacking and choosing', S, 'E2: =HSTACK(B2:B3, C2:C3)\nE5: =VSTACK(A2:A3, A6:A7)\nG2: =CHOOSECOLS(A2:C3, 3, 1)\nG5: =CHOOSECOLS(A2:C3, -1)\nI2: =TRANSPOSE(A2:A4)\nI4: =CHOOSECOLS(A2:C3, 4)', { E2: 'Ann', F2: '120', E3: 'Bo', F3: '80', E5: 'North', E7: 'South', E8: 'North', G2: '120', H2: 'North', G5: '120', G6: '80', I2: 'North', J2: 'South', K2: 'North', I4: '#VALUE!' });
const BANDS = [['From', 'Charge'], [0, 4.5], [25, 2.5], [60, 0]];
t('XLOOKUP in bands', BANDS, 'D1: =XLOOKUP(40, A2:A4, B2:B4, , -1)\nD2: =XLOOKUP(25, A2:A4, B2:B4, , -1)\nD3: =XLOOKUP(40, A2:A4, B2:B4, , 1)\nD4: =XLOOKUP(70, A2:A4, B2:B4, "Too big", 1)\nD5: =XLOOKUP(40, A2:A4, B2:B4)\nD6: =XLOOKUP(-5, A2:A4, B2:B4, , -1)\nD7: =XLOOKUP(40, A2:A4, B2:B4, "none", 0)', { D1: '2.5', D2: '2.5', D3: '0', D4: 'Too big', D5: '#N/A', D6: '#N/A', D7: 'none' });
t('XLOOKUP from the end, and wildcards', S, 'E1: =XLOOKUP("North", A2:A7, B2:B7, , 0, -1)\nE2: =XLOOKUP("North", A2:A7, B2:B7)\nE3: =XLOOKUP("S*", A2:A7, B2:B7, , 2)\nE4: =XLOOKUP("S*", A2:A7, B2:B7)\nE5: =XMATCH("Cy", B2:B7)\nE6: =XMATCH(100, C2:C7, -1)\nE7: =XMATCH("North", A2:A7, 0, -1)', { E1: 'Fay', E2: 'Ann', E3: 'Bo', E4: '#N/A', E5: '3', E6: '6', E7: '6' });
t('XLOOKUP hands back a row or a column', [['', 'Jan', 'Feb', 'Mar'], ['Tea', 30, 42, 38], ['Jam', 12, 9, 15], ['Milk', 50, 55, 61]], 'A6: =XLOOKUP("Jam", A2:A4, XLOOKUP("Mar", B1:D1, B2:D4))\nA7: =XLOOKUP("Jam", A2:A4, B2:D4)\nA9: =SUM(XLOOKUP("Feb", B1:D1, B2:D4))', { A6: '15', A7: '12', B7: '9', C7: '15', A9: '106' });
t('RANK', S, 'E1: =RANK(C2, C2:C7)\nE2: =RANK(C2, C2:C7, 1)\nE3: =RANK.EQ(C4, C2:C7)\nE4: =RANK(999, C2:C7)\nE5: =RANK(C2:C4, C2:C7)', { E1: '3', E2: '4', E3: '1', E4: '#N/A', E5: '3', E6: '5', E7: '1' });
t('RANK with ties', [[120], [80], [200], [120], [50]], 'B1: =RANK(A1, $A$1:$A$5)\nB2: =RANK(A2, $A$1:$A$5)\nB4: =RANK(A4, $A$1:$A$5)\nB5: =RANK(A5, $A$1:$A$5)', { B1: '2', B2: '4', B4: '2', B5: '5' });
t('rounding to a step', [[7.13]], 'A2: =MROUND(A1, 0.05)\nA3: =CEILING(A1, 0.5)\nA4: =FLOOR(A1, 0.5)\nA5: =MROUND(17, 5)\nA6: =CEILING(16, 1)\nA7: =EXACT("Tea", "tea")\nA8: =EXACT("Tea", "Tea")', { A2: '7.15', A3: '7.5', A4: '7', A5: '15', A6: '16', A7: 'FALSE', A8: 'TRUE' });
t('money over time', [[5000, 0.06, 24]], 'A2: =ROUND(PMT(B1/12, C1, A1), 2)\nA3: =ROUND(-PMT(B1/12, C1, A1), 2)\nA4: =ROUND(FV(0.04, 10, 0, -1000), 2)\nA5: =ROUND(1000*(1+0.04)^10, 2)\nA6: =ROUND(FV(0.03/12, 36, -150), 2)\nA7: =ROUND(PMT(0, 10, 1000), 2)\nA8: =ROUND(PV(0.05, 1, 0, -105), 2)\nA9: =PMT(0.01, 0, 100)\nA10: =ROUND(-PMT(0.06/12, 48, 5000), 2)', { A2: '-221.6', A3: '221.6', A4: '1480.24', A5: '1480.24', A6: '5643.08', A7: '-100', A8: '100', A9: '#NUM!', A10: '117.43' });
const fillTask = { sheet: [['Order', 'Value', 'Discount', '', 'From', 'Discount'], ['A-1', 260, '', '', 0, 0], ['A-2', 45, '', '', 100, 0.05], ['A-3', 500, '', '', 250, 0.1]], fill: ['C2', 'C3', 'C4'], sol: '=XLOOKUP(B2, $E$2:$E$4, $F$2:$F$4, , -1)' };
const msg = (s, code) => X.check(s, code).msg || '';
ck('bands task right', fillTask, '=XLOOKUP(B2, $E$2:$E$4, $F$2:$F$4, , -1)', true); ck('bands task by VLOOKUP', fillTask, '=VLOOKUP(B2, $E$2:$F$4, 2, TRUE)', true); ck('bands task unpinned', fillTask, '=XLOOKUP(B2, E2:E4, F2:F4, , -1)', false);
if (/dollar signs/.test(msg(fillTask, '=XLOOKUP(B2, E2:E4, F2:F4, , -1)'))) pass++; else { fail++; console.log('FAIL an unpinned answer should be told about dollar signs: ' + msg(fillTask, '=XLOOKUP(B2, E2:E4, F2:F4, , -1)')); }
if (!/dollar signs/.test(msg(fillTask, '=XLOOKUP(B2, $E$2:$E$4, $F$2:$F$4, , 1)'))) pass++; else { fail++; console.log('FAIL a wrong answer that pinning would not fix should not be told about dollar signs'); }
const run = { sheet: [['Month', 'Sales', 'So far'], ['Jan', 30], ['Feb', 42], ['Mar', 38]], fill: ['C2', 'C3', 'C4'], sol: '=SUM($B$2:B2)' };
if (/dollar signs/.test(msg(run, '=SUM(B2:B2)'))) pass++; else { fail++; console.log('FAIL a running total with nothing pinned should be told about dollar signs: ' + msg(run, '=SUM(B2:B2)')); }
const rate = { sheet: [['Rate', 0.05], [], ['Rep', 'Sales', 'Commission'], ['Ann', 1200], ['Bo', 800]], fill: ['C4', 'C5'], sol: '=B4*$B$1' };
if (/dollar signs/.test(msg(rate, '=B4*B1'))) pass++; else { fail++; console.log('FAIL an unpinned rate should be told about dollar signs: ' + msg(rate, '=B4*B1')); }
const lst = { sheet: S.map((r, i) => i === 1 ? r.concat(['', '=UNIQUE(A2:A7)']) : r), cell: 'F2', also: ['F3', 'F4', 'F5'], sol: '=SUMIFS(C2:C7, A2:A7, E2#)' };
ck('list task right', lst, '=SUMIFS(C2:C7, A2:A7, E2#)', true); ck('list task SUMIF', lst, '=SUMIF(A2:A7, E2#, C2:C7)', true); ck('list task one cell only', lst, '=SUMIFS(C2:C7, A2:A7, E2)', false);
// SUMIF and AVERAGEIF read their sum range in the size and shape of the criteria range, from its top-left cell, as Excel does
const R = [['Region', 'Units', 'Sales'], ['North', 3, 120], ['South', 5, 200], ['North', 2, 80], ['West', 4, 160], ['North', 1, 50], [], [], ['Total', 999]];
t('SUMIF, sum range the same size', R, 'E1: =SUMIF(A2:A6, "North", C2:C6)', { E1: '250' });
t('SUMIF, short sum range stretches', R, 'E1: =SUMIF(A2:A6, "North", C2:C3)\nE2: =SUMIF(A2:A6, "North", C2)', { E1: '250', E2: '250' });
t('SUMIF, long sum range is cut to size', R, 'E1: =SUMIF(A2:A6, "North", C2:C9)', { E1: '250' });
t('SUMIF, sum range starting lower moves with it', R, 'E1: =SUMIF(A2:A6, "North", C3:C4)', { E1: '360' });
t('SUMIF, short criteria range is still short', R, 'E1: =SUMIF(A2:A5, "North", C2:C5)\nE2: =SUMIF(A2:A5, "North", C2:C6)', { E1: '200', E2: '200' });
t('AVERAGEIF, short range stretches', R, 'E1: =AVERAGEIF(A2:A6, "North", B2:B3)\nE2: =AVERAGEIF(A2:A6, "North", B2)', { E1: '2', E2: '2' });
t('SUMIF, a list of criteria with a short range', R, 'G1: North\nG2: West\nE1: =SUMIF(A2:A6, G1:G2, C2:C3)', { E1: '250', E2: '160' });
t('SUMIF, no sum range adds the criteria range', R, 'E1: =SUMIF(B2:B6, ">2")', { E1: '12' });
console.log(pass + ' passed, ' + fail + ' failed');
