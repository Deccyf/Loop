/* Excel, Level 5, Expert (units 17 to 20): lists in any shape (VSTACK, CHOOSECOLS, CHOOSEROWS, TOCOL, WRAPROWS, TEXTSPLIT both ways),
   money over time in full (NPV, IRR, IPMT, PPMT, NPER, and a payment plan), models that answer questions (scenarios, a what-if grid
   from one formula, the best price), and checking a workbook somebody else built (FORMULATEXT, ISFORMULA, checks worked out again).
   The practice sheet gained CHOOSEROWS, TOCOL, TOROW, WRAPROWS, WRAPCOLS, EXPAND, NPV, IRR, IPMT, PPMT, NPER, ISFORMULA and FORMULATEXT;
   a column against a row in a sum gives every pair, as in Excel; a minus sign works on a whole list; INDEX hands back a whole row
   or column; FILTER keeps columns when its tests run along a row. */
var x5down = function (cell, n) { var c = cell.replace(/\d+/, ''), r = +cell.replace(/^[A-Z]+/, ''), out = [], i; for (i = 0; i < n; i++) out.push(c + (r + i)); return out; };
var x5box = function (from, to) {      // every cell from one corner to the other but the first, which holds the formula
  var col = function (s) { return s.replace(/\d+/, '').charCodeAt(0) - 64; }, row = function (s) { return +s.replace(/^[A-Z]+/, ''); }, out = [], r, c;
  for (r = row(from); r <= row(to); r++) for (c = col(from); c <= col(to); c++) out.push(String.fromCharCode(64 + c) + r);
  return out.slice(1);
};
/* Unit 17: two branches' sales, side by side, with room for the answer underneath */
var X5_TWO = [['Item', 'Sold', 'Price', '', 'Item', 'Sold', 'Price'], ['Tea', 30, 4, '', 'Tea', 22, 4], ['Jam', 12, 3, '', 'Honey', 9, 6], ['Milk', 50, 1.5, '', 'Milk', 41, 1.5], [], ['Both branches']];
var X5_TWO2 = [['Item', 'Sold', 'Price', '', 'Item', 'Sold', 'Price'], ['Oats', 14, 2.5, '', 'Rice', 30, 1.8], ['Rice', 25, 1.8, '', 'Oats', 8, 2.5], ['Tea', 40, 4, '', 'Jam', 11, 3], [], ['Both branches']];
var X5_ROTA = [['Day', 'Early', 'Late', 'Night', '', 'One list'], ['Mon', 'Ann', 'Bo', 'Cy'], ['Tue', 'Di', 'Ann', 'Fay'], ['Wed', 'Bo', 'Eve', 'Cy']];
var X5_GAP = [['Day', 'Early', 'Late', 'Night', '', 'One list', 'No gaps'], ['Mon', 'Ann', 'Bo', 'Cy'], ['Tue', 'Di', 'Ann', ''], ['Wed', 'Bo', 'Eve', 'Cy']];
var X5_ROTA4 = [['Day', 'Early', 'Late', 'Night', '', 'Everyone'], ['Mon', 'Di', 'Bo', 'Cy'], ['Tue', 'Ann', 'Di', ''], ['Wed', 'Bo', 'Eve', 'Cy'], ['Thu', 'Fay', 'Ann', 'Gus']];
var X5_ROTA4B = [['Day', 'Early', 'Late', 'Night', '', 'Everyone'], ['Mon', 'Zoe', 'Kit', ''], ['Tue', 'Lou', 'Zoe', 'Max'], ['Wed', 'Kit', '', 'Lou'], ['Thu', 'Ivy', 'Max', 'Kit']];
var X5_NAMES = [['Players', '', 'Teams'], ['Ann'], ['Bo'], ['Cy'], ['Di'], ['Eve'], ['Fay'], ['Gus'], ['Hal']];
var X5_TEN = [['Players', '', 'Teams'], ['Ann'], ['Bo'], ['Cy'], ['Di'], ['Eve'], ['Fay'], ['Gus'], ['Hal'], ['Ivy'], ['Jo']];
var X5_TEN2 = [['Players', '', 'Teams'], ['Kit'], ['Lou'], ['Max'], ['Ned'], ['Ola'], ['Pip'], ['Quin'], ['Rae'], ['Sam'], ['Tom']];
var X5_SPRING = [['Name', 'Tickets'], ['Ann Lee', 2], ['Bo Chen', 4], ['Cy Ward', 1], ['Di Patel', 3]];
var X5_SUMMER = [['Name', 'Tickets'], ['Eve Stone', 2], ['Bo Chen', 2], ['Fay Green', 5], ['Ann Lee', 1], ['Gus Hill', 3]];
var X5_SPRING2 = [['Name', 'Tickets'], ['Hal King', 1], ['Ivy Shaw', 3], ['Jo Reed', 2], ['Kit Moss', 4]];
var X5_SUMMER2 = [['Name', 'Tickets'], ['Jo Reed', 3], ['Lou Bell', 2], ['Hal King', 2], ['Max Ford', 1], ['Ned Ross', 6]];
var x5fairs = function (stage, a, b) {
  var rows = [], i, r;
  a = a || X5_SPRING; b = b || X5_SUMMER;
  for (i = 0; i < 6; i++) { r = [a[i] ? a[i][0] : '', a[i] ? a[i][1] : '', '', b[i][0], b[i][1]]; rows.push(r); }
  rows[0][0] = 'Spring'; rows[0][3] = 'Summer'; rows[0].push('', 'Everyone', 'Tickets', '', 'Person', 'Total');
  if (stage > 1) rows[1].push('', '=VSTACK(A2:B5, D2:E6)');
  if (stage > 2) rows[1].push('', '', '=GROUPBY(CHOOSECOLS(G2#, 1), CHOOSECOLS(G2#, 2), SUM, , 0)');
  return rows.concat([[], ['Badges']]);
};
/* Unit 18: money over time */
var X5_MACHINE = [['Rate', 0.06], [], ['Year', 'Cash'], [0, -5000], [1, 1400], [2, 1400], [3, 1400], [4, 1400], [], ['NPV'], ['IRR']];
var X5_VAN = [['Rate', 0.08], [], ['Year', 'Cash'], [0, -18000], [1, 5200], [2, 5200], [3, 4800], [4, 4400], [5, 4000], [], ['NPV']];
var x5plan = function (stage, loan, rate, months) {
  return [['Loan', loan || 5000], ['Yearly rate', rate || 0.09], ['Months', months || 12], ['Each month', '=ROUND(-PMT(B2/12, B3, B1), 2)'], [],
    ['Month', 'Interest', 'Capital', 'Owed'], ['=SEQUENCE(B3)', stage > 1 ? '=ROUND(-IPMT(B2/12, A7#, B3, B1), 2)' : '', stage > 2 ? '=ROUND(-PPMT(B2/12, A7#, B3, B1), 2)' : '']];
};
/* Unit 19: models */
var x5scen = function (pick, model) { return [['Inputs', 'Low', 'Base', 'High'], ['Price', 2.8, 3, 3.2], ['Cups a day', 70, 100, 130], ['Cost per cup', 1, 0.9, 0.85], [], ['Scenario', pick], [], ['Price'], ['Cups a day'], ['Cost per cup'], [], ['Profit a day', model || '']]; };
var X5_GRID = [['Cost per cup', 0.9], ['Fixed a day', 150], [], ['Cups / price', 2.5, 3, 3.5, 4], [60], [80], [100], [120]];
var X5_GRID2 = [['Cost per cup', 1.1], ['Fixed a day', 180], [], ['Cups / price', 2.5, 3, 3.5, 4, 4.5], [50], [75], [100], [125], [150]];
var x5even = function (cost, cups, fixed, from) { var rows = [['Cost per cup', cost], ['Cups a day', cups], ['Fixed a day', fixed], [], ['Price', 'Profit', '', 'Pays from']], i; for (i = 0; i < 7; i++) rows.push([from + i * 0.25]); rows[5][1] = '=(A6:A12-B1)*B2-B3'; return rows; };
var x5cake = function (stage, inp) {
  inp = inp || [1.2, 220, 40, 60];
  return [['Cost per cake', inp[0]], ['Sales start at', inp[1]], ['Lost per £1', inp[2]], ['Fixed a day', inp[3]], [], ['Best price'], [], ['Price', 'Profit'],
    [stage > 1 ? '=SEQUENCE(13, 1, 2, 0.25)' : '', stage > 2 ? '=LET(price, A9#, sold, B2-B3*price, (price-B1)*sold-B4)' : '']];
};
/* Unit 20: somebody else's workbook */
var X5_AUD = [['Item', 'Qty', 'Price', 'Total'], ['Desk', 2, 120, '=B2*C2'], ['Lamp', 3, 30, '=B3*C3'], ['Chair', 4, 85, 340], ['Rug', 1, 90, '=B5*C5']];
var X5_FLAGS = [['Item', 'Qty', 'Price', 'Total', 'Check'], ['Desk', 2, 120, '=B2*C2'], ['Lamp', 3, 30, 90], ['Chair', 4, 85, '=B4*C4'], ['Rug', 1, 90, '=B5*C5'], ['Mug', 6, 4.5, 30], ['Bin', 2, 12, '=B7*C7']];
var X5_FLAGS2 = [['Item', 'Qty', 'Price', 'Total', 'Check'], ['Desk', 2, 120, 240], ['Lamp', 3, 30, '=B3*C3'], ['Chair', 4, 85, '=B4*C4'], ['Rug', 1, 90, 90], ['Mug', 6, 4.5, '=B6*C6'], ['Bin', 2, 12, 24]];
var x5count = function (typed) { var items = [['Desk', 2, 120], ['Lamp', 3, 30], ['Chair', 4, 85], ['Rug', 1, 90], ['Mug', 6, 4.5], ['Bin', 2, 12], ['Pen', 10, 1.2], ['Tray', 3, 8]]; return [['Item', 'Qty', 'Price', 'Total']].concat(items.map(function (it, i) { return it.concat(typed.indexOf(i + 2) >= 0 ? it[1] * it[2] : '=B' + (i + 2) + '*C' + (i + 2)); })).concat([[], ['Typed in']]); };
var X5_SLIP = [['Item', 'Qty', 'Price', 'Total', 'Check'], ['Desk', 2, 120, '=B2*C2'], ['Lamp', 3, 30, '=B3*C3'], ['Chair', 4, 85, '=B4*C3'], ['Rug', 1, 90, '=B5*C5'], ['Mug', 6, 4.5, 26], ['Bin', 2, 12, '=B7*C7']];
var x5hide = function (kinds) {      // prices looked up plainly (x), with IFERROR round the lookup (i), or typed in (1)
  var items = [['Tea', 3], ['Jam', 2], ['Milk', 4], ['Honey', 1], ['Oats', 2]], list = [['Tea', 4], ['Milk', 1.5], ['Oats', 2.5]];
  return [['Item', 'Qty', 'Price', 'IFERROR?', '', 'Item', 'Price']].concat(items.map(function (it, i) {
    var k = kinds.charAt(i), f = 'XLOOKUP(A' + (i + 2) + ', $F$2:$F$4, $G$2:$G$4)', row = it.concat(k === 'i' ? '=IFERROR(' + f + ', 0)' : k === 'x' ? '=' + f : 1.5);
    if (list[i]) row.push('', '', list[i][0], list[i][1]);
    return row;
  }));
};
var X5_COMM = [['Rep', 'Sales', 'Rate', 'Commission', 'Typed?', 'Right?', '', 'Send back'], ['Ann', 4200, 0.05, '=ROUND(B2*C2, 2)'], ['Bo', 3100, 0.05, '=ROUND(B3*C3, 2)'], ['Cy', 5600, 0.06, 336], ['Di', 2800, 0.05, '=ROUND(B5*C4, 2)'], ['Eve', 6100, 0.06, '=ROUND(B6*C6, 2)'], ['Fay', 3900, 0.05, 210], ['Gus', 4700, 0.06, '=ROUND(B8*C8, 2)'], ['Hal', 2500, 0.05, '=ROUND(B9*C9, 2)']];
var X5_COMM2 = [['Rep', 'Sales', 'Rate', 'Commission', 'Typed?', 'Right?', '', 'Send back'], ['Ivy', 3300, 0.06, 198], ['Jo', 4100, 0.05, '=ROUND(B3*C3, 2)'], ['Kit', 2900, 0.06, '=ROUND(B4*C3, 2)'], ['Lou', 5200, 0.06, '=ROUND(B5*C5, 2)'], ['Max', 4400, 0.05, '=ROUND(B6*C6, 2)'], ['Ned', 3700, 0.06, '=ROUND(B7*C7, 2)'], ['Ola', 6000, 0.05, 300], ['Pip', 2600, 0.06, '=ROUND(B9*C9, 2)']];
var x5audit = function (stage, rows) {
  return (rows || X5_COMM).map(function (r, i) { var c = r.slice(); if (i && stage > 1) c[4] = '=IF(ISFORMULA(D' + (i + 1) + '), "OK", "Typed")'; if (i && stage > 2) c[5] = '=IF(ABS(D' + (i + 1) + '-ROUND(B' + (i + 1) + '*C' + (i + 1) + ', 2))<0.005, "OK", "Wrong")'; return c; }).concat([[], ['Total', '', '', '=SUM(D2:D9)']]);
};
COURSE_XL.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'x17', title: 'Lists in any shape',
    lessons: [
      {
        id: 'x17l1', title: 'Stacking and choosing', blurb: 'VSTACK, CHOOSECOLS and CHOOSEROWS',
        steps: [
          { t: 'learn', h: 'One list from two',
            md: 'Two branches keep their own sales lists: North’s in A to C, and South’s in E to G. To sort, filter or total them together, they need to be one list.\n\n`VSTACK` stacks lists one under another and spills the result. In a real workbook each list would usually be on a sheet of its own, and the formula would read `=VSTACK(North!A2:C4, South!A2:C4)`. This practice sheet has one sheet, so they sit side by side.\n\n`VSTACK`, and the new functions in this unit, are in Excel 2024 and Microsoft 365.',
            sheet: X5_TWO, code: `A7: =VSTACK(A2:C4, E2:G4)` },
          { t: 'learn', h: 'Headings, once',
            md: 'Stack two whole lists, headings and all, and the second list’s headings land in the middle. `DROP`, from Level 3, takes rows off the top: `DROP(E1:G4, 1)` is South’s list without its heading row.\n\nSo the first list goes in with its headings, and the second without.',
            sheet: X5_TWO, code: `A7: =VSTACK(A1:C4, DROP(E1:G4, 1))` },
          { t: 'choice', q: 'Each list has a row of headings and three rows of data. How many rows does `=VSTACK(A1:C4, E1:G4)` fill?',
            opts: ['Eight, with a row of headings in the middle', 'Seven, with one row of headings at the top', 'Six, because VSTACK leaves headings out', 'Four, with the two lists side by side'], a: 0,
            why: '`VSTACK` stacks everything it’s given, headings included. Drop the second list’s heading row first, and it’s seven.' },
          { t: 'learn', h: 'Columns in the order you want',
            md: '`CHOOSECOLS` keeps the columns you name, by number, in the order you name them. Here it keeps the item and the price, and leaves the number sold out.\n\nA negative number counts from the right, so -1 is the last column however wide the list is.',
            sheet: X5_TWO, code: `A7: =CHOOSECOLS(A1:C4, 1, 3)` },
          { t: 'learn', h: 'Rows by number',
            md: '`CHOOSEROWS` does the same with rows. 1 is the first row and -1 the last, so `CHOOSEROWS(A2:B5, 1, -1)` gives the first and the latest meter reading, wherever the list ends.',
            sheet: [['Date', 'Reading', '', 'First and latest'], ['01/09/2026', 4120], ['01/10/2026', 4388], ['01/11/2026', 4702], ['01/12/2026', 5011]], code: `D2: =CHOOSEROWS(A2:B5, 1, -1)` },
          { t: 'blank', q: 'Keep the last column, then the first', code: `=CHOOSECOLS(A2:D9, ___, 1)`, gaps: ['-1'],
            opts: ['-1', '1', '0', '-4'],
            why: '-1 counts from the right, so it’s the last column however many there are. -4 would be the first column again, and 0 isn’t a column at all: it gives #VALUE!.' },
          { t: 'code', q: 'In A7, one list of both branches’ sales, North’s rows first, with no headings.',
            sheet: X5_TWO, cell: 'A7', also: x5box('A7', 'C12'), starter: `=`, vary: [X5_TWO2],
            must: [[/\bVSTACK\s*\(/i, 'Stack the two lists with `VSTACK`.']],
            nudge: 'Give `VSTACK` North’s rows, then South’s, leaving out row 1 of each.',
            hint: '`VSTACK(A2:C4, E2:G4)`.',
            sol: `=VSTACK(A2:C4, E2:G4)` },
          { t: 'code', q: 'In A7, both branches’ sales as one list, with one row of headings at the top.',
            sheet: X5_TWO, cell: 'A7', also: x5box('A7', 'C13'), starter: `=`, vary: [X5_TWO2],
            must: [[/\bVSTACK\s*\(/i, 'Stack the two lists with `VSTACK`.']],
            nudge: 'North’s list goes in whole, headings and all. South’s goes in without its first row.',
            hint: '`VSTACK(A1:C4, DROP(E1:G4, 1))`, or `VSTACK(A1:C4, E2:G4)`.',
            sol: `=VSTACK(A1:C4, DROP(E1:G4, 1))` },
          { t: 'code', q: 'In A7, the item and the price from both branches, with no headings and no numbers sold: items in the first column, prices in the second.',
            sheet: X5_TWO, cell: 'A7', also: x5box('A7', 'B12').concat('C7'), starter: `=`, vary: [X5_TWO2],
            must: [[/\bCHOOSECOLS\s*\(/i, 'Pick the columns you want with `CHOOSECOLS`.']],
            nudge: 'Stack the two lists first. Then keep the first column and the third with `CHOOSECOLS`.',
            hint: '`CHOOSECOLS(VSTACK(A2:C4, E2:G4), 1, 3)`.',
            sol: `=CHOOSECOLS(VSTACK(A2:C4, E2:G4), 1, 3)` }
        ]
      },
      {
        id: 'x17l2', title: 'Grids into lists, and back', blurb: 'TOCOL, WRAPROWS, and TEXTSPLIT both ways',
        steps: [
          { t: 'learn', h: 'A grid, as one list',
            md: 'A rota is easy to read as a grid: days down the side, shifts across the top. It’s hard to count, though, because the names are spread over three columns.\n\n`TOCOL` reads a grid a row at a time and lists every value in one column.',
            sheet: X5_ROTA, code: `F2: =TOCOL(B2:D4)` },
          { t: 'learn', h: 'Gaps come through as 0',
            md: 'Nobody is on Tuesday night. An empty cell handed on in a list turns into a 0, so the list now has a 0 in it.\n\nA second part of 1 leaves the blanks out. 2 leaves out errors, and 3 leaves out both.',
            sheet: X5_GAP, code: `F2: =TOCOL(B2:D4)\nG2: =TOCOL(B2:D4, 1)` },
          { t: 'choice', q: 'B2 and C2 hold Ann and Bo. B3 and C3 hold Cy and Di. In what order does `=TOCOL(B2:C3)` list them?',
            sheet: [[], ['', 'Ann', 'Bo'], ['', 'Cy', 'Di']],
            opts: ['Ann, Bo, Cy and Di', 'Ann, Cy, Bo and Di', 'Di, Cy, Bo and Ann', 'Bo, Ann, Di and Cy'], a: 0,
            why: '`TOCOL` reads across each row before it moves down. A third part of `TRUE` makes it read down each column instead: Ann, Cy, Bo, Di.' },
          { t: 'learn', h: 'Everyone, once',
            md: 'Once the names are in one column, the functions you already know work on them. `UNIQUE` and `SORT` give everyone on the rota once, A to Z, and `COUNTIF` counts each person’s shifts in the grid itself.',
            sheet: [['Day', 'Early', 'Late', 'Night', '', 'Name', 'Shifts'], ['Mon', 'Ann', 'Bo', 'Cy'], ['Tue', 'Di', 'Ann', ''], ['Wed', 'Bo', 'Eve', 'Cy']], code: `F2: =SORT(UNIQUE(TOCOL(B2:D4, 1)))\nG2: =COUNTIF(B2:D4, F2#)` },
          { t: 'learn', h: 'A list into rows', oops: true,
            md: '`WRAPROWS` goes the other way. It cuts one long list into rows of so many: here, eight players into teams of three.\n\nEight doesn’t divide by three, so the last team is short, and its empty place shows #N/A.',
            sheet: X5_NAMES, code: `C2: =WRAPROWS(A2:A9, 3)` },
          { t: 'learn', h: 'Filling the gaps',
            md: 'A third part says what goes in the empty places. A pair of double quotes with nothing between them is empty text, so the gap looks blank.\n\n`WRAPCOLS` does the same down columns instead of across rows.',
            sheet: X5_NAMES, code: `C2: =WRAPROWS(A2:A9, 3, "")` },
          { t: 'blank', q: 'Cut the list into rows of four, leaving the gaps at the end looking blank', code: `=WRAPROWS(A2:A11, 4, ___)`, gaps: ['""'],
            opts: ['""', '0', '4', 'TRUE'],
            why: 'Empty text fills the gaps and shows nothing. Leave the part out, and the gaps show #N/A.' },
          { t: 'learn', h: 'Text into a grid',
            md: 'In Level 3, `TEXTSPLIT` cut text across a row. Give it a second marker, and it cuts into rows as well: here a comma moves on to the next column, and a semicolon to the next row.\n\nThe pieces are text, as they were in Level 3, so `VALUE` turns the quantities into numbers when sums need them.',
            sheet: [['Order', '', 'Item', 'Qty'], ['Tea,4;Jam,3;Milk,2']], code: `C2: =TEXTSPLIT(A2, ",", ";")` },
          { t: 'code', q: 'In F2, everyone on the rota once, A to Z, with no 0 where a shift has nobody on it.',
            sheet: X5_ROTA4, cell: 'F2', also: x5down('F3', 7), starter: `=`, vary: [X5_ROTA4B],
            must: [[/\bTOCOL\s*\(/i, 'Turn the grid into one list with `TOCOL`.']],
            nudge: 'Three functions, one inside another: one makes the grid a list, leaving the blanks out, one removes the repeats, and one sorts.',
            hint: '`SORT(UNIQUE(TOCOL(B2:D5, 1)))`.',
            sol: `=SORT(UNIQUE(TOCOL(B2:D5, 1)))` },
          { t: 'code', q: 'In C2, put the ten players in A2 to A11 into teams of four, one team to a row. Where the last team is short, the gaps should look blank.',
            sheet: X5_TEN, cell: 'C2', also: x5box('C2', 'F4'), starter: `=`, vary: [X5_TEN2],
            must: [[/\bWRAPROWS\s*\(/i, 'Cut the list into rows with `WRAPROWS`.']],
            nudge: 'The list, the size of a team, and what to put in the gaps.',
            hint: '`WRAPROWS(A2:A11, 4, "")`.',
            sol: `=WRAPROWS(A2:A11, 4, "")` },
          { t: 'code', q: 'A2 holds an order as text: each item, a comma and its quantity, with a semicolon between one item and the next. In C2, split it into a grid, with the items in the first column and the quantities in the second.',
            sheet: [['Order', '', 'Item', 'Qty'], ['Oats,2;Rice,5;Tea,1;Honey,3']], cell: 'C2', also: x5box('C2', 'D5'), starter: `=`,
            vary: [[['Order', '', 'Item', 'Qty'], ['Jam,6;Milk,2;Eggs,12;Flour,1']]],
            must: [[/\bTEXTSPLIT\s*\(/i, 'Cut the text up with `TEXTSPLIT`.']],
            nudge: 'Two markers: the one between columns comes first, and the one between rows second.',
            hint: '`TEXTSPLIT(A2, ",", ";")`.',
            sol: `=TEXTSPLIT(A2, ",", ";")` }
        ]
      },
      {
        id: 'x17l3', title: 'Build: one list from two fairs', blurb: 'Three stages: stacked, totalled, and badges', build: true,
        steps: [
          { t: 'learn', h: 'Two sign-up lists',
            md: 'A club ran two fairs, and each had its own sign-up list: Spring in A and B, and Summer in D and E. Some people came to both. The club wants one list of everyone, each person’s tickets added up, and a sheet of name badges.\n\nThis lesson builds all three from formulas, in three stages. Each gives you the sheet with the earlier answers in place. Nine sign-ups, as `COUNTA` counts them.',
            sheet: x5fairs(1).concat([[], ['Sign-ups']]), code: `B10: =COUNTA(A2:A5, D2:D6)` },
          { t: 'code', q: 'Stage 1. In G2, both lists as one, Spring’s rows first, without their headings.',
            sheet: x5fairs(1), cell: 'G2', also: x5box('G2', 'H10').concat('G11'), starter: `=`, vary: [x5fairs(1, X5_SPRING2, X5_SUMMER2)],
            must: [[/\bVSTACK\s*\(/i, 'Stack the two lists with `VSTACK`.']],
            nudge: 'Spring’s rows are A2 to B5, and Summer’s are D2 to E6.',
            hint: '`VSTACK(A2:B5, D2:E6)`.',
            sol: `=VSTACK(A2:B5, D2:E6)` },
          { t: 'code', q: 'Stage 2. In J2, each person once, A to Z, with their tickets from both fairs added up, and no total row. Build it from the stacked list that G2 spills.',
            sheet: x5fairs(2), cell: 'J2', also: x5box('J2', 'K9'), starter: `=`, vary: [x5fairs(2, X5_SPRING2, X5_SUMMER2)],
            must: [[/\bGROUPBY\s*\(/i, 'Add up each person’s tickets with `GROUPBY`, from Level 4.'], [/G2#/i, 'Build it from the stacked list, `G2#`, so that it follows when the lists change.']],
            nudge: '`GROUPBY` needs the names and the tickets as two lists. `CHOOSECOLS(G2#, 1)` is the names, and `CHOOSECOLS(G2#, 2)` the tickets. 0 in its fifth part leaves the total row out.',
            hint: '`GROUPBY(CHOOSECOLS(G2#, 1), CHOOSECOLS(G2#, 2), SUM, , 0)`. `GROUPBY` needs Microsoft 365.',
            sol: `=GROUPBY(CHOOSECOLS(G2#, 1), CHOOSECOLS(G2#, 2), SUM, , 0)` },
          { t: 'code', q: 'Stage 3. In A9, the badges: the names from the summary in J2, three to a row, with the gaps at the end looking blank.',
            sheet: x5fairs(3), cell: 'A9', also: x5box('A9', 'C11').concat('A12'), starter: `=`, vary: [x5fairs(3, X5_SPRING2, X5_SUMMER2)],
            must: [[/\bWRAPROWS\s*\(/i, 'Cut the names into rows with `WRAPROWS`.'], [/J2#/i, 'Take the names from the summary, `J2#`, so that each person has one badge.']],
            nudge: 'Take the first column of `J2#` with `CHOOSECOLS`, then cut it into rows of three, with empty text for the gaps.',
            hint: '`WRAPROWS(CHOOSECOLS(J2#, 1), 3, "")`.',
            sol: `=WRAPROWS(CHOOSECOLS(J2#, 1), 3, "")`,
            why: 'Three formulas, and nothing copied or pasted. When a third fair has its own list, it joins as one more part of the `VSTACK`, and the totals and the badges follow by themselves.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'x18', title: 'Money over time, in full',
    lessons: [
      {
        id: 'x18l1', title: 'Is it worth it?', blurb: 'Money later, valued today, with NPV and IRR',
        steps: [
          { t: 'learn', h: 'Money later is worth less',
            md: '£1,000 in a year’s time is worth less than £1,000 today, because today’s money could be earning in the meantime. At 5% a year, £952.38 put away today grows to £1,000 in a year. So £1,000 a year away is worth £952.38 now.\n\nDividing by one plus the rate, once for each year, is called discounting. The further away the money, the less it’s worth today.',
            sheet: [['Rate', 0.05], ['Paid later', 1000], [], ['Years away', 'Worth today'], [1], [2], [3]], code: `B5: =ROUND($B$2/(1+$B$1)^A5, 2)\nB6: =ROUND($B$2/(1+$B$1)^A6, 2)\nB7: =ROUND($B$2/(1+$B$1)^A7, 2)` },
          { t: 'learn', h: 'NPV does a whole list',
            md: '`NPV` takes a rate and a list of amounts, one for each year, discounts each by its year, and adds them up: the first by one year, the second by two, and so on. The name stands for net present value.\n\nThree payments of £1,000, a year apart, are worth £2,723.25 today at 5%.',
            sheet: [['Rate', 0.05], [], ['Year', 'Paid'], [1, 1000], [2, 1000], [3, 1000], [], ['Worth today']], code: `B8: =ROUND(NPV(B1, B4:B6), 2)` },
          { t: 'learn', h: 'Today stays outside',
            md: 'A machine costs £5,000 today and saves £1,400 a year for four years. Money that leaves your pocket is negative, as it was with `PMT` in Level 3.\n\n`NPV` treats the first amount it’s given as a year away. Money that changes hands today mustn’t be discounted, so it goes outside, added on.\n\nThe answer is below 0: at 6%, the £5,000 would do better somewhere else.',
            sheet: X5_MACHINE.slice(0, 10), code: `B10: =ROUND(B4+NPV(B1, B5:B8), 2)` },
          { t: 'choice', q: 'Year 0, today, is in B4, and years 1 to 5 are in B5 to B9. Which formula gives the NPV at the rate in B1?', mono: true,
            opts: ['=B4+NPV(B1, B5:B9)', '=NPV(B1, B4:B9)', '=NPV(B1, B5:B9)', '=NPV(B1, B4:B9)+B4'], a: 0,
            why: 'Inside `NPV`, B4 would be discounted by a year, and every later year by one too many. Today’s amount goes outside, as it is.' },
          { t: 'learn', h: 'IRR: the rate where it breaks even',
            md: 'The higher the rate, the less the future money is worth. At one rate, the NPV is exactly 0, and that rate is called the internal rate of return. `IRR` finds it.\n\nIt takes the whole list, today’s amount included, one amount for each period, in order. It needs at least one amount going out and one coming in. The machine returns about 4.69% a year: less than the 6% that the money could earn elsewhere, which is why its NPV at 6% was below 0.\n\n`NPV` and `IRR` are in every version of Excel.',
            sheet: X5_MACHINE, code: `B10: =ROUND(B4+NPV(B1, B5:B8), 2)\nB11: =ROUND(IRR(B4:B8), 4)` },
          { t: 'type', q: 'A project’s IRR is 9%, and the money to pay for it would cost 6% a year to borrow. Is it worth doing? Type yes or no.', answers: ['yes', 'Yes', 'YES', 'y'],
            why: 'It earns 9% a year on money that costs 6%. Its NPV at 6% would be above 0.' },
          { t: 'code', q: 'A customer offers to pay the amounts in B4 to B8 at the end of each of the next five years, or one sum today. In B10, the sum today that’s worth the same, at the rate in B1, rounded to 2 decimal places.',
            sheet: [['Rate', 0.07], [], ['Year', 'Payment'], [1, 3000], [2, 3000], [3, 3500], [4, 3500], [5, 4000], [], ['Worth today']], cell: 'B10', starter: `=`,
            vary: [[['Rate', 0.04], [], ['Year', 'Payment'], [1, 1200], [2, 1500], [3, 1500], [4, 2000], [5, 900], [], ['Worth today']], [['Rate', 0.1], [], ['Year', 'Payment'], [1, 5000], [2, 4000], [3, 3000], [4, 2000], [5, 1000], [], ['Worth today']]],
            must: [[/\bNPV\s*\(/i, 'Discount the payments with `NPV`.']],
            nudge: 'Every payment is at least a year away, so all five go inside `NPV`. Round the answer.',
            hint: '`ROUND(NPV(B1, B4:B8), 2)`.',
            sol: `=ROUND(NPV(B1, B4:B8), 2)` },
          { t: 'code', q: 'A van costs £18,000 today, in B4, and is expected to bring in the amounts in B5 to B9 over the next five years. In B11, its NPV at the rate in B1, rounded to 2 decimal places.',
            sheet: X5_VAN, cell: 'B11', starter: `=`,
            must: [[/\bNPV\s*\(/i, 'Discount the later amounts with `NPV`.']],
            nudge: 'Years 1 to 5 go inside `NPV`. The van is paid for today, so B4 is added on outside it.',
            hint: '`ROUND(B4+NPV(B1, B5:B9), 2)`.',
            sol: `=ROUND(B4+NPV(B1, B5:B9), 2)` },
          { t: 'code', q: 'In B12, the van’s IRR, rounded to 4 decimal places: 0.0625 would be 6.25%.',
            sheet: X5_VAN.concat([['IRR']]).map(function (r) { return r[0] === 'NPV' ? ['NPV', '=ROUND(B4+NPV(B1, B5:B9), 2)'] : r; }), cell: 'B12', starter: `=`,
            must: [[/\bIRR\s*\(/i, 'Find the rate with `IRR`.']],
            nudge: '`IRR` takes every amount, today’s included, as one list.',
            hint: '`ROUND(IRR(B4:B9), 4)`.',
            sol: `=ROUND(IRR(B4:B9), 4)` }
        ]
      },
      {
        id: 'x18l2', title: 'A loan, month by month', blurb: 'IPMT, PPMT, a whole plan, and NPER',
        steps: [
          { t: 'learn', h: 'Two parts to every payment',
            md: 'Each monthly payment on a loan does two jobs. Part of it pays that month’s interest, and the rest pays off some of the loan itself, called the capital.\n\n`IPMT` gives the interest part of one payment, and `PPMT` the capital part. They take the same parts as `PMT`, with the payment’s number second. Like `PMT`, they come out negative, as money leaving your pocket, so a minus sign shows them as plain amounts.\n\nThe first payment is £265.92: £30 of interest, and £235.92 off the loan.',
            sheet: [['Loan', 6000], ['Yearly rate', 0.06], ['Months', 24], [], ['Payment number', 1], ['Interest'], ['Capital'], ['Whole payment']], code: `B6: =-IPMT(B2/12, B5, B3, B1)\nB7: =ROUND(-PPMT(B2/12, B5, B3, B1), 2)\nB8: =ROUND(-PMT(B2/12, B3, B1), 2)` },
          { t: 'learn', h: 'Every month at once',
            md: 'With the month numbers in a list, one formula gives the interest for every month. `SEQUENCE` makes the months in A6, and `A6#` hands the whole list to `IPMT`. Lists that spill like this need Excel 2021 or later, or Microsoft 365.\n\nThe interest falls month by month, and the capital rises.',
            sheet: [['Loan', 3600], ['Yearly rate', 0.06], ['Months', 12], [], ['Month', 'Interest', 'Capital']], code: `A6: =SEQUENCE(B3)\nB6: =ROUND(-IPMT(B2/12, A6#, B3, B1), 2)\nC6: =ROUND(-PPMT(B2/12, A6#, B3, B1), 2)` },
          { t: 'choice', q: 'Over the life of a loan, what happens to the interest part of each payment?',
            opts: ['It falls, because less is owed each month', 'It stays the same, as the payment itself does', 'It rises, as the end of the loan comes nearer', 'It falls to nothing halfway through the loan'], a: 0,
            why: 'Each month’s interest is the rate times what’s still owed. Every payment takes a little off what’s owed, so the next month’s interest is smaller, and more of the same payment goes to the capital.' },
          { t: 'learn', h: 'What’s still owed',
            md: '`SCAN`, from Level 4, keeps a running figure. Start from the loan, take each month’s capital away, and keep every step: that’s what’s still owed after each payment. The last month brings it to 0.',
            sheet: [['Loan', 3600], ['Yearly rate', 0.06], ['Months', 12], [], ['Month', 'Interest', 'Capital', 'Owed'], ['=SEQUENCE(B3)', '=ROUND(-IPMT(B2/12, A6#, B3, B1), 2)', '=ROUND(-PPMT(B2/12, A6#, B3, B1), 2)']], code: `D6: =SCAN(B1, C6#, LAMBDA(owed, part, owed-part))` },
          { t: 'learn', h: 'How many months?',
            md: '`NPER` asks the question the other way round: paying a set amount each month, how many months will it take? The payment goes in negative, as it leaves your pocket, and the loan positive.\n\nPaying £300 a month in place of £265.92 clears the £6,000 in just over 21 months: 22 payments, the last of them smaller.',
            sheet: [['Loan', 6000], ['Yearly rate', 0.06], ['Pay each month', 300], [], ['Months'], ['Payments']], code: `B5: =NPER(B2/12, -B3, B1)\nB6: =ROUNDUP(B5, 0)` },
          { t: 'blank', q: 'How many months, paying the amount in B3 each month?', code: `=NPER(B2/12, ___, B1)`, gaps: ['-B3'],
            opts: ['-B3', 'B3', 'B3/12', '-B1'],
            why: 'The payment leaves your pocket, so it’s negative, while the loan came in, so it’s positive. Give both the same sign, and the answer makes no sense: a negative number of months.' },
          { t: 'code', q: 'In B6, the interest for every month of the loan, as positive amounts rounded to 2 decimal places, using the month numbers that A6 spills.',
            sheet: [['Loan', 4000], ['Yearly rate', 0.072], ['Months', 12], [], ['Month', 'Interest'], ['=SEQUENCE(B3)']], cell: 'B6', also: x5down('B7', 11), starter: `=`,
            must: [[/\bIPMT\s*\(/i, 'Work out the interest part with `IPMT`.']],
            nudge: 'The monthly rate, the list of month numbers, the number of months and the loan. A minus sign makes the answers positive.',
            hint: '`ROUND(-IPMT(B2/12, A6#, B3, B1), 2)`.',
            sol: `=ROUND(-IPMT(B2/12, A6#, B3, B1), 2)` },
          { t: 'code', q: 'In B7, how much of the payment numbered in B5 goes to paying off the loan, as a positive amount rounded to 2 decimal places.',
            sheet: [['Loan', 9000], ['Yearly rate', 0.072], ['Months', 36], [], ['Payment number', 12], [], ['Capital']], cell: 'B7', starter: `=`,
            must: [[/\bPPMT\s*\(/i, 'Work out the capital part with `PPMT`.']],
            nudge: 'The same parts as `IPMT`, with the payment’s number from B5.',
            hint: '`ROUND(-PPMT(B2/12, B5, B3, B1), 2)`.',
            sol: `=ROUND(-PPMT(B2/12, B5, B3, B1), 2)` },
          { t: 'code', q: 'You can pay the amount in B3 each month. In B5, how many monthly payments it takes to clear the loan, as a whole number.',
            sheet: [['Loan', 7500], ['Yearly rate', 0.084], ['Pay each month', 350], [], ['Payments']], cell: 'B5', starter: `=`,
            vary: [[['Loan', 5000], ['Yearly rate', 0.06], ['Pay each month', 260], [], ['Payments']], [['Loan', 12000], ['Yearly rate', 0.096], ['Pay each month', 500], [], ['Payments']]],
            must: [[/\bNPER\s*\(/i, 'Count the payments with `NPER`.']],
            nudge: 'The monthly rate, the payment as a negative amount, and the loan. A part payment at the end still counts, so round up.',
            hint: '`ROUNDUP(NPER(B2/12, -B3, B1), 0)`.',
            sol: `=ROUNDUP(NPER(B2/12, -B3, B1), 0)` }
        ]
      },
      {
        id: 'x18l3', title: 'Build: a payment plan', blurb: 'Three stages: interest, capital, and what’s still owed', build: true,
        steps: [
          { t: 'learn', h: 'A loan, laid out',
            md: 'A bank shows a payment plan with every loan: each month’s payment, cut into interest and capital, and what’s still owed afterwards. This lesson builds one for a loan of £5,000 at 9% over a year, in three stages, each with the earlier answers in place.\n\nThe four inputs are at the top, and the month numbers already spill from A7. Every payment is £437.26, worked out with `PMT` as in Level 3.',
            sheet: x5plan(1), code: `B4: =ROUND(-PMT(B2/12, B3, B1), 2)` },
          { t: 'code', q: 'Stage 1. In B7, the interest in every month, as positive amounts rounded to 2 decimal places.',
            sheet: x5plan(1), cell: 'B7', also: x5down('B8', 11), starter: `=`, vary: [x5plan(1, 6000, 0.072, 12)],
            must: [[/\bIPMT\s*\(/i, 'Work out the interest part with `IPMT`.']],
            nudge: 'The monthly rate, the months in `A7#`, the number of months and the loan, with a minus sign in front.',
            hint: '`ROUND(-IPMT(B2/12, A7#, B3, B1), 2)`.',
            sol: `=ROUND(-IPMT(B2/12, A7#, B3, B1), 2)` },
          { t: 'code', q: 'Stage 2. In C7, the capital paid off in every month, as positive amounts rounded to 2 decimal places.',
            sheet: x5plan(2), cell: 'C7', also: x5down('C8', 11), starter: `=`, vary: [x5plan(2, 6000, 0.072, 12)],
            must: [[/\bPPMT\s*\(/i, 'Work out the capital part with `PPMT`.']],
            nudge: 'The same parts as the interest, with `PPMT` in place of `IPMT`.',
            hint: '`ROUND(-PPMT(B2/12, A7#, B3, B1), 2)`.',
            sol: `=ROUND(-PPMT(B2/12, A7#, B3, B1), 2)` },
          { t: 'code', q: 'Stage 3. In D7, what’s still owed after each month, worked out from the loan in B1 and the capital that C7 spills.',
            sheet: x5plan(3), cell: 'D7', also: x5down('D8', 11), starter: `=`, vary: [x5plan(3, 6000, 0.072, 12)],
            must: [[/\bSCAN\s*\(/i, 'Keep a running figure with `SCAN`.']],
            nudge: 'Start `SCAN` from the loan. Its function takes what’s owed so far and the month’s capital, and takes one from the other.',
            hint: '`SCAN(B1, C7#, LAMBDA(owed, part, owed-part))`.',
            sol: `=SCAN(B1, C7#, LAMBDA(owed, part, owed-part))`,
            why: 'Change the loan, the rate or the months, and the whole plan redraws itself. `NPER` would then say how much sooner an extra £50 a month would finish it.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'x19', title: 'Models that answer questions',
    lessons: [
      {
        id: 'x19l1', title: 'Scenarios', blurb: 'Three sets of inputs, and one cell to choose between them',
        steps: [
          { t: 'learn', h: 'Three futures',
            md: 'Nobody knows next year’s sales. A model that holds one guess hides that. Lay out a few sets of inputs side by side instead: a low case, a base case and a high case, a column each.\n\nOne cell, B6, names the case in use, and the model reads its inputs from that column. `XLOOKUP` finds the name in the headings, and because its third part is three rows deep, it hands back the whole column under it.',
            sheet: x5scen('Base'), code: `B8: =XLOOKUP(B6, B1:D1, B2:D4)\nB12: =(B8-B10)*B9` },
          { t: 'learn', h: 'Another way to the column',
            md: '`XMATCH` gives the position of the name in the headings, and `CHOOSECOLS` takes the column at that position. It gives the same answer as `XLOOKUP`, and some people find it easier to read.\n\nHere B6 names the low case.',
            sheet: x5scen('Low'), code: `B8: =CHOOSECOLS(B2:D4, XMATCH(B6, B1:D1))\nB12: =(B8-B10)*B9` },
          { t: 'learn', h: 'A list to choose from',
            md: 'In Excel, make B6 a drop-down, so that only a real case can be chosen: Data, Data Validation, Allow: List, with `=$B$1:$D$1` as the source. Pick another case, and every answer follows.\n\nExcel also has a Scenario Manager, under Data, What-If Analysis, which swaps sets of inputs in and out. It keeps them out of sight, though. A table on the sheet can be seen, checked and compared.' },
          { t: 'choice', q: 'Why keep the three cases in a table, rather than typing each one over the inputs in turn?',
            opts: ['Every case stays on the sheet, to be seen, checked and compared', 'Excel can only work out a model whose inputs sit in a table', 'Typing over an input cell breaks the formulas that point at it', 'A table of cases makes the sheet work out its answers faster'], a: 0,
            why: 'Typed-over inputs leave no trace of what was tried. In a table, each case is written down once, and anyone can see what the model assumes.' },
          { t: 'learn', h: 'A model in one formula',
            md: 'With `LET`, the whole model fits in one cell: look the column up once, name each input, then use the names. Read aloud, it says what the model does.\n\nHere B6 names the high case.',
            sheet: x5scen('High'), code: `B12: =LET(col, XLOOKUP(B6, B1:D1, B2:D4), price, INDEX(col, 1), cups, INDEX(col, 2), cost, INDEX(col, 3), (price-cost)*cups)` },
          { t: 'order', q: 'Put the parts of this formula in order, so that every name is made before it’s used.',
            lines: ['=LET(col, XLOOKUP(B6, B1:D1, B2:D4),', 'price, INDEX(col, 1),', 'margin, price-INDEX(col, 3),', 'margin*INDEX(col, 2))'],
            why: '`col` comes first, because `price` is taken from it. `margin` needs `price`, and the last part, the answer, uses `margin`.' },
          { t: 'code', q: 'In B8, one formula that gives the three inputs for the case named in B6, from the table above.',
            sheet: x5scen('Base', '=(B8-B10)*B9'), cell: 'B8', also: ['B9', 'B10', 'B12', 'C8'], starter: `=`,
            vary: [x5scen('High', '=(B8-B10)*B9'), x5scen('Low', '=(B8-B10)*B9')],
            nudge: 'Look the name in B6 up in the headings, and hand back the block of inputs under them.',
            hint: '`XLOOKUP(B6, B1:D1, B2:D4)`, or `CHOOSECOLS(B2:D4, XMATCH(B6, B1:D1))`.',
            sol: `=XLOOKUP(B6, B1:D1, B2:D4)` },
          { t: 'code', q: 'In B12, the profit a day for the case named in B6, in one formula with `LET`: look the column up once, name the price, the cups and the cost, and work out the price less the cost, times the cups.',
            sheet: x5scen('Base'), cell: 'B12', starter: `=`,
            vary: [x5scen('High'), x5scen('Low')],
            must: [[/\bLET\s*\(/i, 'Name the parts with `LET`.']],
            nudge: 'The first name holds the whole column from `XLOOKUP`. `INDEX(col, 1)` is the price, 2 the cups, and 3 the cost.',
            hint: '`LET(col, XLOOKUP(B6, B1:D1, B2:D4), price, INDEX(col, 1), cups, INDEX(col, 2), cost, INDEX(col, 3), (price-cost)*cups)`.',
            sol: `=LET(col, XLOOKUP(B6, B1:D1, B2:D4), price, INDEX(col, 1), cups, INDEX(col, 2), cost, INDEX(col, 3), (price-cost)*cups)` }
        ]
      },
      {
        id: 'x19l2', title: 'Every answer at once', blurb: 'A what-if grid from one formula, and the point where it pays',
        steps: [
          { t: 'learn', h: 'Two questions at once',
            md: 'What if the price changes? What if sales do? A grid answers both at once: prices across the top, cups a day down the side, and the profit for every pair.\n\nWhen a list down a column meets a list along a row in a sum, Excel works the sum out for every pair, and spills the grid. One formula fills it. Excel’s Data Table, under Data, What-If Analysis, is the older way to fill a grid like this.',
            sheet: X5_GRID, code: `B5: =(B4:E4-B1)*A5:A8-B2` },
          { t: 'choice', q: '`=A2:A4*B1:E1` multiplies a column of three by a row of four. How many answers spill?',
            opts: ['Twelve, in three rows of four', 'Seven, one for each value', 'Three, one for each row', 'Four, one for each column'], a: 0,
            why: 'A column against a row gives every pair: three rows, each with four answers.' },
          { t: 'learn', h: 'Two columns don’t make a grid', oops: true,
            md: 'Two columns are paired up row by row, not every way. When one runs out before the other, the rows it can’t pair show #N/A.\n\nA grid needs one list across a row and one down a column.',
            sheet: [['Price', 'Cups', 'Takings'], [2.5, 60], [3, 80], [3.5, 100], ['', 120]], code: `C2: =A2:A4*B2:B5` },
          { t: 'learn', h: 'Where it starts to pay',
            md: 'Goal Seek, under Data, What-If Analysis, finds the input that gives the answer you want: set the profit to 0 by changing the price. It tries values until one works, and leaves that value typed in the input cell.\n\nA formula can find the same kind of answer, and keep it up to date. Work out the profit at a list of prices, then pick the first that isn’t a loss: `XLOOKUP` can look for `TRUE` in a list of tests.',
            sheet: x5even(0.9, 80, 150, 2), code: `D6: =XLOOKUP(TRUE, B6#>=0, A6:A12)` },
          { t: 'blank', q: 'Find the first price whose profit is 0 or more', code: `=XLOOKUP(___, B6:B12>=0, A6:A12)`, gaps: ['TRUE'],
            opts: ['TRUE', '0', 'B6', 'MAX'],
            why: 'The test turns the profits into `TRUE` and `FALSE`. `XLOOKUP` finds the first `TRUE`, and hands back the price beside it.' },
          { t: 'code', q: 'In B5, one formula that gives the profit a day for every price in B4 to F4 and every number of cups in A5 to A9: the price less the cost per cup, times the cups, less the fixed costs.',
            sheet: X5_GRID2, cell: 'B5', also: x5box('B5', 'F9'), starter: `=`,
            nudge: 'Take the cost from the whole row of prices, multiply by the whole column of cups, and take off the fixed costs. One formula fills the grid.',
            hint: '`(B4:F4-B1)*A5:A9-B2`.',
            sol: `=(B4:F4-B1)*A5:A9-B2` },
          { t: 'code', q: 'In D6, the lowest price in the list whose profit isn’t a loss.',
            sheet: x5even(1.2, 60, 120, 2.5), cell: 'D6', starter: `=`,
            vary: [x5even(1.2, 80, 120, 2.5), x5even(1, 50, 90, 2)],
            nudge: 'Test the profits for 0 or more, and look for the first `TRUE`.',
            hint: '`XLOOKUP(TRUE, B6#>=0, A6:A12)`.',
            sol: `=XLOOKUP(TRUE, B6#>=0, A6:A12)` }
        ]
      },
      {
        id: 'x19l3', title: 'Build: the best price', blurb: 'Three stages: prices to try, a profit for each, and the best of them', build: true,
        steps: [
          { t: 'learn', h: 'Dearer cakes, fewer sold',
            md: 'A café sells cakes at £1.20 each to make, with £60 a day of fixed costs. Raise the price and fewer sell: it sells 220 a day, less 40 for every £1 on the price, so at £3 it sells 100.\n\nToo cheap, and each cake makes little. Too dear, and few sell. This lesson builds the model that finds the price in between, in three stages, each with the earlier answers in place.\n\nOne new detail: `SEQUENCE`’s third and fourth parts are where to start and how big a step to take. `SEQUENCE(4, 1, 10, 5)` is 10, 15, 20 and 25.',
            sheet: x5cake(1).map(function (r, i) { return i ? r : r.concat('', 'Sold at £3'); }), code: `D2: =B2-B3*3` },
          { t: 'code', q: 'Stage 1. In A9, the prices to try: £2.00 to £5.00 in steps of 25p.',
            sheet: x5cake(1), cell: 'A9', also: x5down('A10', 12), starter: `=`,
            must: [[/\bSEQUENCE\s*\(/i, 'Make the prices with `SEQUENCE`.']],
            nudge: '13 prices in one column, starting at 2, with a step of 0.25.',
            hint: '`SEQUENCE(13, 1, 2, 0.25)`.',
            sol: `=SEQUENCE(13, 1, 2, 0.25)` },
          { t: 'code', q: 'Stage 2. In B9, the profit a day at every price in A9#, in one formula with `LET`: name the prices, name the cakes sold at each, from B2 and B3, and work out the price less the cost, times the cakes sold, less the fixed costs.',
            sheet: x5cake(2), cell: 'B9', also: x5down('B10', 12), starter: `=`, vary: [x5cake(2, [1.5, 300, 50, 80])],
            must: [[/\bLET\s*\(/i, 'Name the parts with `LET`.'], [/A9#/i, 'Use the whole list of prices, `A9#`.']],
            nudge: 'Three parts: the prices are `A9#`, the cakes sold are B2 less B3 times the price, and the profit uses both names.',
            hint: '`LET(price, A9#, sold, B2-B3*price, (price-B1)*sold-B4)`.',
            sol: `=LET(price, A9#, sold, B2-B3*price, (price-B1)*sold-B4)` },
          { t: 'code', q: 'Stage 3. In B6, the price with the highest profit.',
            sheet: x5cake(3), cell: 'B6', starter: `=`, vary: [x5cake(3, [1.5, 300, 50, 80]), x5cake(3, [0.8, 180, 45, 30])],
            nudge: 'Find the highest profit with `MAX`, then look it up in the profits and hand back the price beside it.',
            hint: '`XLOOKUP(MAX(B9#), B9#, A9#)`.',
            sol: `=XLOOKUP(MAX(B9#), B9#, A9#)`,
            why: '£3.25: dearer than £3, and cheaper than £3.50, which sells too few. Change the cost of a cake, or how quickly sales fall, and the best price moves by itself. That’s a model that answers a question.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'x20', title: 'Checking someone else’s workbook',
    lessons: [
      {
        id: 'x20l1', title: 'Seeing the formulas', blurb: 'Show Formulas, FORMULATEXT and ISFORMULA',
        steps: [
          { t: 'learn', h: 'A workbook you didn’t build',
            md: 'Somebody hands you a workbook. Every total looks right. Is it? A number typed into a cell looks just like a formula’s answer, until the inputs change and it doesn’t follow.\n\nIn Excel, press Ctrl with the grave accent key, usually just left of 1, or choose Formulas, Show Formulas. Every cell then shows its formula in place of its answer, and a plain number among formulas stands out. Press it again to go back.\n\nThis practice sheet shows answers only, as Excel does until you press it. Here, nothing looks wrong.',
            sheet: X5_AUD.concat([['Total']]), code: `D6: =SUM(D2:D5)` },
          { t: 'learn', h: 'FORMULATEXT', oops: true,
            md: '`FORMULATEXT` shows a cell’s formula as text, so it can sit beside the answer and be read.\n\nA cell that holds no formula gives #N/A, and here that’s the finding: the chair’s total was typed in. It’s right today, and it won’t follow if the price changes.',
            sheet: X5_AUD, code: `E2: =FORMULATEXT(D2)\nE3: =FORMULATEXT(D3)\nE4: =FORMULATEXT(D4)\nE5: =FORMULATEXT(D5)` },
          { t: 'learn', h: 'ISFORMULA',
            md: '`ISFORMULA` asks the question directly: `TRUE` when a cell holds a formula, and `FALSE` when it holds something typed. Inside an `IF`, it flags the typed ones.\n\n`ISFORMULA` and `FORMULATEXT` came in with Excel 2013.',
            sheet: X5_AUD, code: `E2: =IF(ISFORMULA(D2), "", "Typed")\nE3: =IF(ISFORMULA(D3), "", "Typed")\nE4: =IF(ISFORMULA(D4), "", "Typed")\nE5: =IF(ISFORMULA(D5), "", "Typed")` },
          { t: 'choice', q: 'D2 to D9 all show sensible totals. Copied down beside them, which formula shows the ones that were typed in?', mono: true,
            opts: ['=ISFORMULA(D2)', '=ISNUMBER(D2)', '=ISBLANK(D2)', '=ISTEXT(D2)'], a: 0,
            why: 'A typed total is still a number, so `ISNUMBER` says `TRUE` either way. Only `ISFORMULA` looks at what’s in the cell, rather than at the answer.' },
          { t: 'learn', h: 'Counting them',
            md: 'In Excel 2021 and Microsoft 365, `ISFORMULA` takes a whole range and gives a `TRUE` or `FALSE` for each cell. `NOT` turns them round. Two minus signs turn `TRUE` and `FALSE` into 1 and 0, so that `SUM` can add them up.',
            sheet: X5_AUD.concat([[], ['Typed in']]), code: `B7: =SUM(--NOT(ISFORMULA(D2:D5)))` },
          { t: 'learn', h: 'Following the arrows',
            md: 'Excel’s other tools for this are on the Formulas tab, in the Formula Auditing group.\n\nTrace Precedents draws arrows from the cells a formula uses. Trace Dependents draws them from a cell to every formula that uses it, which shows what a change would reach. Remove Arrows clears them.\n\nEvaluate Formula works a formula out one step at a time, showing each part’s value. It’s the way to find the part of a long formula that goes wrong.' },
          { t: 'order', inline: true, q: 'Put the pieces in order, to count the totals in D2 to D9 that were typed in.',
            lines: ['=SUM(', '--', 'NOT(', 'ISFORMULA(D2:D9)', '))'],
            why: '`ISFORMULA` gives a `TRUE` for each formula, `NOT` turns that into a `TRUE` for each typed value, the minus signs make them 1s, and `SUM` adds them up.' },
          { t: 'code', q: 'In E2, show `Typed` when the total in D2 was typed in, and `OK` when it’s a formula. It’s copied down to E7.',
            sheet: X5_FLAGS, fill: x5down('E2', 6), starter: `=`, vary: [X5_FLAGS2],
            must: [[/ISFORMULA|FORMULATEXT/i, 'Ask whether D2 holds a formula, with `ISFORMULA`.']],
            nudge: 'An `IF` whose test asks whether D2 holds a formula.',
            hint: '`IF(ISFORMULA(D2), "OK", "Typed")`.',
            sol: `=IF(ISFORMULA(D2), "OK", "Typed")` },
          { t: 'code', q: 'In B11, how many of the totals in D2 to D9 were typed in, in one formula.',
            sheet: x5count([4, 7]), cell: 'B11', starter: `=`, vary: [x5count([2, 3, 9]), x5count([])],
            must: [[/ISFORMULA/i, 'Ask each cell whether it holds a formula, with `ISFORMULA`.']],
            nudge: 'Ask `ISFORMULA` about the whole range, turn the answers round with `NOT`, and count the `TRUE`s.',
            hint: '`SUM(--NOT(ISFORMULA(D2:D9)))`.',
            sol: `=SUM(--NOT(ISFORMULA(D2:D9)))` }
        ]
      },
      {
        id: 'x20l2', title: 'Mistakes that hide', blurb: 'Short totals, odd formulas, and errors swept out of sight',
        steps: [
          { t: 'learn', h: 'A total that stops short',
            md: 'A row added at the foot of a list isn’t always added to the total below it. Here the total adds B2 to B5, and Eve’s row, added later, sits outside it. There’s no error to see: the total is simply too small.\n\nA check that adds the column a second way catches it. Better still, keep lists in a Table, from Level 2, whose totals grow with it.',
            sheet: [['Rep', 'Sales'], ['Ann', 120], ['Bo', 80], ['Cy', 200], ['Di', 50], ['Eve', 150], [], ['Total', '=SUM(B2:B5)'], [], ['Check']], code: `B10: =SUM(B2:B6)=B8` },
          { t: 'type', q: 'A total reads `=SUM(B2:B19)`, and the list runs from B2 to B21. How many rows does it leave out? Type the number.', answers: ['2', 'two', 'Two'],
            why: 'B20 and B21 sit below the range, so they aren’t counted, and nothing on the sheet says so.' },
          { t: 'learn', h: 'A formula unlike its neighbours',
            md: 'Every total should be the quantity times the price on its own row. The chair’s multiplies by the price on the row above, perhaps after a slip of the mouse. The answer looks reasonable, and it’s wrong.\n\nExcel puts a small green triangle on a formula that doesn’t match the ones around it. `FORMULATEXT` down a column shows the odd one out too.',
            sheet: X5_SLIP.slice(0, 5).map(function (r) { return r.slice(0, 4); }), code: `E2: =FORMULATEXT(D2)\nE3: =FORMULATEXT(D3)\nE4: =FORMULATEXT(D4)\nE5: =FORMULATEXT(D5)` },
          { t: 'choice', q: 'A total adds B2 to B9, and the list now runs to B12. What shows?',
            opts: ['A total that’s too small, with no error at all', 'The error #REF!, because rows are missing', 'A green triangle on each row it leaves out', 'The right total, since SUM finds new rows'], a: 0,
            why: '`SUM` adds exactly the cells it names. Rows below the range simply aren’t counted. A check, or a Table, catches it.' },
          { t: 'learn', h: 'Errors swept out of sight',
            md: '`IFERROR(…, 0)` turns any error into 0. Here the prices in C are looked up with `IFERROR(XLOOKUP(…), 0)`, and jam isn’t in the price list, so its price quietly becomes 0. Level 3 warned against hiding errors like this; in somebody else’s workbook, go looking for it.\n\n`SEARCH` gives the place where one piece of text starts inside another, and #VALUE! when it isn’t there, so `ISNUMBER(SEARCH(…))` asks whether the text holds it. Here it looks for `IFERROR` in the text that `FORMULATEXT` gives.',
            sheet: [['Item', 'Qty', 'Price', 'Hides errors?', '', 'Item', 'Price'], ['Tea', 3, '=IFERROR(XLOOKUP(A2, $F$2:$F$3, $G$2:$G$3), 0)', '', '', 'Tea', 4], ['Jam', 2, '=IFERROR(XLOOKUP(A3, $F$2:$F$3, $G$2:$G$3), 0)', '', '', 'Milk', 1.5]], code: `D2: =ISNUMBER(SEARCH("IFERROR", FORMULATEXT(C2)))\nD3: =ISNUMBER(SEARCH("IFERROR", FORMULATEXT(C3)))` },
          { t: 'blank', q: 'Find whether the formula in D2 hides its errors', code: `=ISNUMBER(SEARCH("IFERROR", ___(D2)))`, gaps: ['FORMULATEXT'],
            opts: ['FORMULATEXT', 'ISFORMULA', 'TEXT', 'VALUE'],
            why: '`FORMULATEXT` gives the formula as text, for `SEARCH` to look through. `ISFORMULA` only says whether there’s a formula at all.' },
          { t: 'learn', h: 'Work it out again',
            md: 'The strongest check of all is one of your own: a column that works each answer out again from the inputs, and compares. Where the two disagree, something is wrong, whichever of them it is.\n\nA tolerance, from Level 4, stops rounding from raising false alarms.',
            sheet: X5_SLIP.slice(0, 5), code: `E2: =IF(ABS(D2-B2*C2)<0.005, "OK", "Wrong")\nE3: =IF(ABS(D3-B3*C3)<0.005, "OK", "Wrong")\nE4: =IF(ABS(D4-B4*C4)<0.005, "OK", "Wrong")\nE5: =IF(ABS(D5-B5*C5)<0.005, "OK", "Wrong")` },
          { t: 'code', q: 'Each total in D should be the quantity times the price. In E2, show `Wrong` when D2 is half a penny or more away from B2 times C2, and `OK` when it isn’t. It’s copied down to E7.',
            sheet: X5_SLIP, fill: x5down('E2', 6), starter: `=`,
            nudge: 'Work the total out again, take it from D2, and drop the sign with `ABS`. Under 0.005 is OK.',
            hint: '`IF(ABS(D2-B2*C2)<0.005, "OK", "Wrong")`.',
            sol: `=IF(ABS(D2-B2*C2)<0.005, "OK", "Wrong")` },
          { t: 'code', q: 'In D2, `TRUE` when the formula in C2 uses `IFERROR`, and `FALSE` when it doesn’t, or when C2 holds no formula at all. It’s copied down to D6.',
            sheet: x5hide('xi1ix'), fill: x5down('D2', 5), starter: `=`, vary: [x5hide('i1xxi')],
            must: [[/FORMULATEXT/i, 'Read the formula as text with `FORMULATEXT`.']],
            nudge: 'Look for the word in the formula’s text with `SEARCH`. It gives a number when it finds it, so `ISNUMBER` turns that into `TRUE` or `FALSE`.',
            hint: '`ISNUMBER(SEARCH("IFERROR", FORMULATEXT(C2)))`.',
            sol: `=ISNUMBER(SEARCH("IFERROR", FORMULATEXT(C2)))` }
        ]
      },
      {
        id: 'x20l3', title: 'Build: an audit of a borrowed sheet', blurb: 'Three stages: typed values, wrong answers, and the rows to send back', build: true,
        steps: [
          { t: 'learn', h: 'Commission, checked',
            md: 'A sales manager sends you the commission sheet before it goes to payroll, and asks whether it’s right. Each rep’s commission should be their sales times their rate, rounded to the penny. The total is £1,852, and nothing looks wrong.\n\nThis lesson audits it in three stages, each with the earlier answers in place. You won’t change a single figure of theirs: the checks sit beside them.',
            sheet: x5audit(1), code: `D11: =SUM(D2:D9)` },
          { t: 'code', q: 'Stage 1. In E2, show `Typed` when the commission in D2 was typed in, and `OK` when it’s a formula. It’s copied down to E9.',
            sheet: x5audit(1), fill: x5down('E2', 8), starter: `=`, vary: [x5audit(1, X5_COMM2)],
            must: [[/ISFORMULA|FORMULATEXT/i, 'Ask whether D2 holds a formula, with `ISFORMULA`.']],
            nudge: 'An `IF` whose test asks whether D2 holds a formula.',
            hint: '`IF(ISFORMULA(D2), "OK", "Typed")`.',
            sol: `=IF(ISFORMULA(D2), "OK", "Typed")` },
          { t: 'code', q: 'Stage 2. In F2, show `Wrong` when the commission in D2 is half a penny or more away from the sales times the rate, rounded to the penny, and `OK` when it isn’t. It’s copied down to F9.',
            sheet: x5audit(2), fill: x5down('F2', 8), starter: `=`, vary: [x5audit(2, X5_COMM2)],
            must: [[/ABS\s*\(/i, 'Compare with a tolerance, using `ABS`.']],
            nudge: 'Work the commission out again from B2 and C2, take it from D2, and drop the sign with `ABS`. Under 0.005 is OK.',
            hint: '`IF(ABS(D2-ROUND(B2*C2, 2))<0.005, "OK", "Wrong")`.',
            sol: `=IF(ABS(D2-ROUND(B2*C2, 2))<0.005, "OK", "Wrong")` },
          { t: 'code', q: 'Stage 3. In H2, one formula that lists the reps whose rows need fixing: every row marked `Typed` in E, or `Wrong` in F.',
            sheet: x5audit(3), cell: 'H2', also: x5down('H3', 3), starter: `=`, vary: [x5audit(3, X5_COMM2)],
            must: [[/\bFILTER\s*\(/i, 'List the rows with `FILTER`.']],
            nudge: 'Two tests, either of which will do: each in brackets, with a `+` between them, as in Level 3.',
            hint: '`FILTER(A2:A9, (E2:E9="Typed")+(F2:F9="Wrong"))`.',
            sol: `=FILTER(A2:A9, (E2:E9="Typed")+(F2:F9="Wrong"))`,
            why: 'Cy’s figure is right today, and typed in; Di’s formula reaches for the rate on the row above; Fay’s is typed and wrong. Three names, each with its reason beside it, and not a figure of theirs touched. Stacking and reshaping lists, money over time, models that answer questions, and checks that find what others missed: that’s expert work. That completes Level 5, and the Excel course.' }
        ]
      }
    ]
  }
);
