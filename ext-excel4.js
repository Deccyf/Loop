/* Excel, Level 4 (units 13 to 16): data tidied with TRIM, PROPER and the REGEX functions, functions of your own with LAMBDA (and MAP,
   BYROW and SCAN), summaries by formula with GROUPBY and PIVOTBY, and sheets that check themselves.
   The practice sheet gained LAMBDA (called straight away, named with LET, or named in the Name Manager), functions passed by name,
   MAP, BYROW, BYCOL, REDUCE, SCAN, MAKEARRAY, GROUPBY, PIVOTBY, PERCENTOF, REGEXTEST, REGEXEXTRACT, REGEXREPLACE, CLEAN, and
   SUBSTITUTE's fourth part. A task with asName is answered with a LAMBDA, which the sheet keeps under that name and uses in its cells. */
var x4box = function (from, to) {      // every cell from one corner to the other, such as F2 to I8
  var col = function (s) { return s.replace(/\d+/, '').charCodeAt(0) - 64; }, row = function (s) { return +s.replace(/^[A-Z]+/, ''); }, out = [], r, c;
  for (r = row(from); r <= row(to); r++) for (c = col(from); c <= col(to); c++) out.push(String.fromCharCode(64 + c) + r);
  return out;
};
var x4down = function (cell, n) { var c = cell.replace(/\d+/, ''), r = +cell.replace(/^[A-Z]+/, ''), out = [], i; for (i = 0; i < n; i++) out.push(c + (r + i)); return out; };
var X4_SHIP = 'LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))';
var X4_MILES = 'LAMBDA(miles, IF(miles<=100, miles*0.45, 45+(miles-100)*0.25))';
var X4_CONTACTS = [['Name', 'Email', 'Phone', 'Clean name', 'Clean phone', 'Repeat?'], ['  ann lee', 'ann.lee@mail.example', '07700 900123'], ['BO CHEN', 'bo.chen@mail.example', '(07700) 900456'], ['cy  ward ', 'cy.ward@mail.example', '07700-900-789'], ['Ann Lee', 'ANN.LEE@mail.example', '07700 900 123'], ['di patel', 'di@post.example', '07700.900.321'], ['bo chen', 'Bo.Chen@mail.example', '07700900456']];
var X4_CONTACTS2 = [['Name', 'Email', 'Phone', 'Clean name', 'Clean phone', 'Repeat?'], ['eve stone ', 'eve@mail.example', '07700 900 555'], ['FAY  GREEN', 'fay.green@post.example', '(07700) 900 666'], ['Eve Stone', 'EVE@mail.example', '07700-900-555'], [' gus hill', 'gus@mail.example', '07700.900.777'], ['hal king', 'hal@mail.example', '07700 900888'], ['fay green', 'fay.green@post.example', '07700900666']];
var x4contacts = function (stage, rows) { return (rows || X4_CONTACTS).map(function (r, i) { if (!i) return r.slice(); var c = r.slice(0, 3); c.push(stage > 1 ? '=PROPER(TRIM(A' + (i + 1) + '))' : '', stage > 2 ? '=REGEXREPLACE(C' + (i + 1) + ', "[^0-9]", "")' : ''); return c; }); };
var X4_SALES = [['Region', 'Rep', 'Sales'], ['North', 'Ann', 120], ['South', 'Bo', 80], ['North', 'Cy', 200], ['West', 'Di', 50], ['South', 'Eve', 150], ['North', 'Ann', 90], ['West', 'Di', 110]];
var X4_SALES2 = [['Region', 'Rep', 'Sales'], ['East', 'Gus', 70], ['North', 'Ann', 40], ['East', 'Hal', 160], ['North', 'Cy', 95], ['East', 'Gus', 30], ['South', 'Bo', 220], ['North', 'Ann', 65]];
var X4_Q = [['Region', 'Rep', 'Quarter', 'Sales'], ['North', 'Ann', 'Q1', 120], ['South', 'Bo', 'Q1', 80], ['North', 'Cy', 'Q2', 200], ['West', 'Di', 'Q1', 50], ['South', 'Bo', 'Q2', 150], ['North', 'Ann', 'Q2', 90], ['West', 'Di', 'Q1', 110], ['South', 'Eve', 'Q1', 40]];
var X4_Q2 = [['Region', 'Rep', 'Quarter', 'Sales'], ['East', 'Gus', 'Q2', 60], ['North', 'Ann', 'Q1', 75], ['East', 'Hal', 'Q2', 140], ['North', 'Ann', 'Q2', 30], ['South', 'Bo', 'Q1', 95], ['East', 'Gus', 'Q1', 45], ['North', 'Cy', 'Q2', 210], ['South', 'Bo', 'Q2', 20]];
var X4_SHOP = [['Week', 'Product', 'Takings'], ['Wk 1', 'Tea', 84], ['Wk 1', 'Cake', 126], ['Wk 1', 'Soup', 60], ['Wk 2', 'Tea', 96], ['Wk 2', 'Cake', 110], ['Wk 2', 'Soup', 75], ['Wk 3', 'Tea', 90], ['Wk 3', 'Cake', 150], ['Wk 3', 'Toast', 40]];
var X4_SHOP2 = [['Week', 'Product', 'Takings'], ['Wk 1', 'Soup', 140], ['Wk 1', 'Tea', 66], ['Wk 2', 'Soup', 120], ['Wk 2', 'Pie', 95], ['Wk 2', 'Tea', 70], ['Wk 3', 'Pie', 180], ['Wk 3', 'Tea', 64], ['Wk 3', 'Soup', 30], ['Wk 3', 'Cake', 55]];
var x4shop = function (stage, rows) { return (rows || X4_SHOP).map(function (r, i) { var c = r.slice(); if (i === 1 && stage > 1) { c.push('', '=GROUPBY(B2:B10, C2:C10, SUM, , 0, -2)'); } if (i === 7 && stage > 2) { c.push('', '=PIVOTBY(B2:B10, A2:A10, C2:C10, SUM)'); } return c; }); };
var X4_TRIPS = [['Trip', 'Miles', 'Pay', 'So far', '', 'Try', 'Pay'], ['Trip 1', 42, '', '', '', 50], ['Trip 2', 130, '', '', '', 100], ['Trip 3', 75, '', '', '', 160], ['Trip 4', 210], ['Trip 5', 18]];
var x4trips = function (stage) { return X4_TRIPS.map(function (r, i) { var c = r.slice(); if (stage > 1 && i >= 1 && i <= 3) c[6] = '=MILEAGE(F' + (i + 1) + ')'; if (stage > 2 && i === 1) c[2] = '=MAP(B2:B6, MILEAGE)'; return c; }); };
var X4_CLAIM = [['Date', 'What', 'Amount', 'Receipt', 'Check'], ['02/11/2026', 'Train', 48.6, 'Yes'], ['03/11/2026', 'Lunch', 12.4, 'No'], ['03/11/2026', 'Hotel', 95, 'No'], ['04/11/2026', 'Taxi', '18.50', 'Yes'], ['05/11/2026', 'Parking', 6, 'No'], ['05/11/2026', 'Dinner', 31.2, 'Yes']];
var X4_CLAIM2 = [['Date', 'What', 'Amount', 'Receipt', 'Check'], ['09/11/2026', 'Train', 22.5, 'No'], ['09/11/2026', 'Hotel', 110, 'Yes'], ['10/11/2026', 'Lunch', 9.8, 'No'], ['10/11/2026', 'Taxi', 18.5, 'Yes'], ['11/11/2026', 'Parking', 6, 'No'], ['11/11/2026', 'Dinner', 27, 'Yes']];
var x4claim = function (stage, rows) {
  var out = (rows || X4_CLAIM).map(function (r, i) { var c = r.slice(); if (i && stage > 1) c[4] = '=IF(OR(NOT(ISNUMBER(C' + (i + 1) + ')), AND(C' + (i + 1) + '>25, D' + (i + 1) + '<>"Yes")), "Check", "OK")'; return c; });
  out.push([], ['', 'OK total', stage > 2 ? '=SUMIFS(C2:C7, E2:E7, "OK")' : ''], [], ['', 'Verdict']);
  return out;
};
COURSE_XL.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'x13', title: 'Cleaning up data',
    lessons: [
      {
        id: 'x13l1', title: 'Spaces and capitals', blurb: 'TRIM, PROPER, UPPER and CLEAN',
        steps: [
          { t: 'learn', h: 'Text that looks right, and isn’t',
            md: 'Lists copied in from other systems are full of things you can’t see: a space before a name, two in the middle, one on the end. To you, `Ann Lee` and `Ann Lee ` look the same. To Excel they’re different, so counts and lookups quietly miss.\n\nHere `COUNTIF` should find Ann twice. It finds her once, because of the space after the second one.',
            sheet: [['Name'], ['Ann Lee'], ['Bo Chen'], ['Ann Lee '], [], ['Count of Ann Lee']], code: `B6: =COUNTIF(A2:A4, "Ann Lee")` },
          { t: 'learn', h: 'TRIM',
            md: '`TRIM` takes the spaces off both ends, and squeezes any run of spaces in the middle down to one. Put the tidy version in a column of its own, and count that instead.',
            sheet: [['Name', 'Tidy'], ['Ann Lee'], ['Bo  Chen'], ['Ann Lee '], [], ['Count of Ann Lee']], code: `B2: =TRIM(A2)\nB3: =TRIM(A3)\nB4: =TRIM(A4)\nB6: =COUNTIF(B2:B4, "Ann Lee")` },
          { t: 'choice', q: 'A2 holds `"  Tea   and  cake "`. What does `=TRIM(A2)` give?',
            opts: ['`Tea and cake`', '`Tea   and  cake`', '`Teaandcake`', '`  Tea and cake`'], a: 0,
            why: 'Both ends lose their spaces, and every run of spaces inside becomes a single one. The words themselves are left alone.' },
          { t: 'learn', h: 'Capitals: UPPER, LOWER and PROPER',
            md: '`UPPER` and `LOWER` change every letter. `PROPER` gives each word a capital and makes the rest small, which suits names.\n\nIt starts a new word after anything that isn’t a letter, so `anne-marie` becomes `Anne-Marie`. It can’t know every name, though: `mcdonald` becomes `Mcdonald`. A tidy column is a good start, not a promise.',
            sheet: [['Typed', 'UPPER', 'PROPER'], ['ann lee'], ['ANNE-MARIE BELL'], ['mcdonald']], code: `B2: =UPPER(A2)\nC2: =PROPER(A2)\nB3: =UPPER(A3)\nC3: =PROPER(A3)\nB4: =UPPER(A4)\nC4: =PROPER(A4)` },
          { t: 'code', q: 'In B2, tidy the name in A2: no stray spaces, and a capital at the start of each word. It’s copied down to B5.',
            sheet: [['Name', 'Tidy'], ['  ann lee'], ['BO CHEN '], ['cy   ward'], ['di patel']], fill: ['B2', 'B3', 'B4', 'B5'], starter: `=`,
            vary: [[['Name', 'Tidy'], [' eve  stone '], ['FAY GREEN'], ['gus  hill '], ['hal  KING']]],
            must: [[/TRIM\s*\(/i, 'Take the stray spaces out with `TRIM`.'], [/PROPER\s*\(/i, 'Give each word its capital with `PROPER`.']],
            nudge: 'Two functions, one inside the other. Either order works, but tidying the spaces first reads best.',
            hint: '`PROPER(TRIM(A2))`.',
            sol: `=PROPER(TRIM(A2))` },
          { t: 'learn', h: 'Characters you can’t see',
            md: 'Text copied from other programs can also carry line breaks and other characters that never print. `CLEAN` takes them out.\n\n`LEN` counts characters, so it shows when something is hiding. Here A2 looks like three characters, and holds four.',
            sheet: [['Code', 'Length', 'Cleaned'], ['T12\n']], code: `B2: =LEN(A2)\nC2: =LEN(CLEAN(A2))` },
          { t: 'blank', q: 'Make every code capitals, with no stray spaces', code: `=___(TRIM(A2))`, gaps: ['UPPER'],
            opts: ['UPPER', 'PROPER', 'CLEAN', 'LOWER'],
            why: '`UPPER` makes every letter a capital. `PROPER` would leave the letters after the first one small.' },
          { t: 'code', q: 'Product codes have been typed in every way. In B2, make the code in A2 capitals, with no spaces at either end, so that `t12`, ` T12` and `T12 ` all become `T12`. It’s copied down to B5.',
            sheet: [['Typed', 'Code'], [' t12'], ['T12 '], ['j9'], ['  m2  ']], fill: ['B2', 'B3', 'B4', 'B5'], starter: `=`,
            vary: [[['Typed', 'Code'], ['h5 '], [' Q7'], ['t12'], [' z1 ']]],
            must: [[/UPPER\s*\(/i, 'Make the letters capitals with `UPPER`.'], [/TRIM\s*\(/i, 'Take the spaces off with `TRIM`.']],
            nudge: 'The same shape as the names, with a different function on the outside.',
            hint: '`UPPER(TRIM(A2))`.',
            sol: `=UPPER(TRIM(A2))` }
        ]
      },
      {
        id: 'x13l2', title: 'Patterns in text', blurb: 'REGEXTEST, REGEXEXTRACT and REGEXREPLACE',
        steps: [
          { t: 'learn', h: 'Describing the shape of text',
            md: 'Some checks are about shape, not exact words: two capital letters, a dash, then four digits. A pattern, called a regular expression, says that in a few characters:\n\n`[A-Z]` one capital letter · `\\d` one digit · `{4}` four of the thing before it · `^` the start · `$` the end\n\n`REGEXTEST` says `TRUE` when the text fits the pattern. So `^[A-Z]{2}-\\d{4}$` means: the start, two capitals, a dash, four digits, the end.\n\nThe REGEX functions are in Excel for Microsoft 365 and Excel for the web.',
            sheet: [['Code', 'Fits?'], ['AB-1234'], ['AB-123'], ['ab-1234'], ['AB-12345']], code: `B2: =REGEXTEST(A2, "^[A-Z]{2}-\\d{4}$")\nB3: =REGEXTEST(A3, "^[A-Z]{2}-\\d{4}$")\nB4: =REGEXTEST(A4, "^[A-Z]{2}-\\d{4}$")\nB5: =REGEXTEST(A5, "^[A-Z]{2}-\\d{4}$")` },
          { t: 'choice', q: 'Which of these fits `^[A-Z]{2}-\\d{4}$`?', mono: true,
            opts: ['XY-0042', 'XY-42', 'xy-0042', 'XYZ-0042'], a: 0,
            why: 'Two capitals, a dash and exactly four digits, with nothing before or after. The others have too few digits, small letters, or one letter too many.' },
          { t: 'learn', h: 'Capitals, and the whole text or part of it',
            md: 'Patterns care about capitals unless you say otherwise. A third part of 1 tells `REGEXTEST` to ignore them.\n\nWithout `^` and `$`, the pattern only has to turn up somewhere in the text. With them, it has to be the whole text.',
            sheet: [['Code', 'Exact', 'Any case', 'Anywhere'], ['ab-1234'], ['Ref AB-1234']], code: `B2: =REGEXTEST(A2, "^[A-Z]{2}-\\d{4}$")\nC2: =REGEXTEST(A2, "^[A-Z]{2}-\\d{4}$", 1)\nD2: =REGEXTEST(A2, "[A-Z]{2}-\\d{4}")\nB3: =REGEXTEST(A3, "^[A-Z]{2}-\\d{4}$")\nC3: =REGEXTEST(A3, "^[A-Z]{2}-\\d{4}$", 1)\nD3: =REGEXTEST(A3, "[A-Z]{2}-\\d{4}")` },
          { t: 'code', q: 'Order numbers should be `ORD` and then exactly five digits. In B2, show `TRUE` when A2 fits, and `FALSE` when it doesn’t. It’s copied down to B5.',
            sheet: [['Order', 'Valid?'], ['ORD10442'], ['ORD1044'], ['ord10442'], ['ORD104425']], fill: ['B2', 'B3', 'B4', 'B5'], starter: `=`,
            vary: [[['Order', 'Valid?'], ['ORD55555'], ['ORD00001'], ['XORD12345'], ['ORD 12345']]],
            must: [[/REGEXTEST\s*\(/i, 'Test the shape with `REGEXTEST`.']],
            nudge: 'The pattern is `ORD`, then a digit five times, between the marks for the start and the end.',
            hint: '`REGEXTEST(A2, "^ORD\\d{5}$")`.',
            sol: `=REGEXTEST(A2, "^ORD\\d{5}$")` },
          { t: 'learn', h: 'Pulling a piece out',
            md: '`REGEXEXTRACT` gives the first piece of the text that fits. A `+` means one or more of the thing before it, so `\\d+` picks out a whole number, however long.\n\nWhat comes out is text, as with `TEXTAFTER` in Level 3. Wrap it in `VALUE` to do sums with it.',
            sheet: [['Description', 'Qty'], ['Box of 12 mugs'], ['Pack of 6 cups'], ['Crate of 144 jars']], code: `B2: =VALUE(REGEXEXTRACT(A2, "\\d+"))\nB3: =VALUE(REGEXEXTRACT(A3, "\\d+"))\nB4: =VALUE(REGEXEXTRACT(A4, "\\d+"))` },
          { t: 'learn', h: 'Replacing what fits',
            md: '`REGEXREPLACE` swaps every piece that fits for something else. Square brackets list the characters that may fit, and a `^` just inside them turns the list round: `[^0-9]` is anything that isn’t a digit. Replace those with nothing, and only the digits are left.\n\nThe answer stays text, so a phone number keeps the 0 at its front.',
            sheet: [['Phone', 'Digits'], ['07700 900123'], ['(07700) 900-456'], ['07700.900.789']], code: `B2: =REGEXREPLACE(A2, "[^0-9]", "")\nB3: =REGEXREPLACE(A3, "[^0-9]", "")\nB4: =REGEXREPLACE(A4, "[^0-9]", "")` },
          { t: 'choice', q: 'What does `=REGEXREPLACE("Room 4B, floor 2", "[^0-9]", "")` give?', mono: true,
            opts: ['42', '4B2', 'Room , floor', '4'], a: 0,
            why: 'Everything that isn’t a digit goes, the letter B and the spaces included. What’s left is the two digits, side by side.' },
          { t: 'code', q: 'In B2, take everything out of the phone number in A2 except its digits. It’s copied down to B5.',
            sheet: [['Phone', 'Digits'], ['07700 900-321'], ['(07700) 900654'], ['07700/900/987'], [' 07700 900 111 ']], fill: ['B2', 'B3', 'B4', 'B5'], starter: `=`,
            vary: [[['Phone', 'Digits'], ['01632 960 001'], ['(01632) 960-002'], ['01632.960.003'], ['01632960004']]],
            must: [[/REGEXREPLACE\s*\(/i, 'Swap the characters you don’t want for nothing with `REGEXREPLACE`.']],
            nudge: 'Describe what should go: anything that isn’t a digit. Replace it with an empty pair of quotes.',
            hint: '`REGEXREPLACE(A2, "[^0-9]", "")`.',
            sol: `=REGEXREPLACE(A2, "[^0-9]", "")` },
          { t: 'code', q: 'In B2, the number of items in the description in A2, as a real number that sums can use. It’s copied down to B4, and B6 adds them up.',
            sheet: [['Description', 'Items'], ['Tray of 24 cups'], ['Bag of 8 rolls'], ['Box of 100 pins'], [], ['Total', '=SUM(B2:B4)']], fill: ['B2', 'B3', 'B4'], also: ['B6'], starter: `=`,
            vary: [[['Description', 'Items'], ['Set of 3 bowls'], ['Roll of 50 bags'], ['Pack of 12 pens'], [], ['Total', '=SUM(B2:B4)']]],
            must: [[/REGEXEXTRACT\s*\(/i, 'Pick the number out with `REGEXEXTRACT`.']],
            nudge: 'Pick out the run of digits with a pattern, then turn the text into a number.',
            hint: '`VALUE(REGEXEXTRACT(A2, "\\d+"))`.',
            sol: `=VALUE(REGEXEXTRACT(A2, "\\d+"))` }
        ]
      },
      {
        id: 'x13l3', title: 'Build: a clean contact list', blurb: 'Three stages: names, phone numbers and repeats', build: true,
        steps: [
          { t: 'learn', h: 'A list from a sign-up form',
            md: 'A sign-up list, exported from a website. The same people turn up more than once, typed differently, and the phone numbers come in every format. Six rows, as `COUNTA` counts them.\n\nThis lesson tidies it in three stages, and each gives you the sheet with the earlier answers in place.',
            sheet: x4contacts(1), code: `H1: =COUNTA(A2:A7)` },
          { t: 'code', q: 'Stage 1. In D2, the name from A2, tidied: no stray spaces, and a capital at the start of each word. It’s copied down to D7.',
            sheet: x4contacts(1), fill: x4down('D2', 6), starter: `=`, vary: [x4contacts(1, X4_CONTACTS2)],
            must: [[/TRIM\s*\(/i, 'Take the stray spaces out with `TRIM`.'], [/PROPER\s*\(/i, 'Give each word its capital with `PROPER`.']],
            nudge: 'The same tidy as earlier in the unit: one function inside another.',
            hint: '`PROPER(TRIM(A2))`.',
            sol: `=PROPER(TRIM(A2))` },
          { t: 'code', q: 'Stage 2. In E2, the phone number from C2 with everything but its digits taken out. It’s copied down to E7.',
            sheet: x4contacts(2), fill: x4down('E2', 6), starter: `=`, vary: [x4contacts(2, X4_CONTACTS2)],
            must: [[/REGEXREPLACE\s*\(/i, 'Take out what isn’t a digit with `REGEXREPLACE`.']],
            nudge: 'Anything that isn’t a digit is replaced with nothing.',
            hint: '`REGEXREPLACE(C2, "[^0-9]", "")`.',
            sol: `=REGEXREPLACE(C2, "[^0-9]", "")` },
          { t: 'code', q: 'Stage 3. In F2, show `Repeat` when the email in B2 has already appeared higher up the list, and `First` when it hasn’t. Capitals don’t matter in an email. It’s copied down to F7.',
            sheet: x4contacts(3), fill: x4down('F2', 6), starter: `=`, vary: [x4contacts(3, X4_CONTACTS2)],
            must: [[/COUNTIF\s*\(/i, 'Count how often the email has appeared so far with `COUNTIF`.']],
            nudge: 'Count the email from B2 down to this row. Pin the top of the range with a dollar sign, so that the range grows as the formula is copied down.',
            hint: '`IF(COUNTIF(B$2:B2, B2)>1, "Repeat", "First")`.',
            sol: `=IF(COUNTIF(B$2:B2, B2)>1, "Repeat", "First")`,
            why: '`COUNTIF` ignores capitals, so it knew `ANN.LEE@mail.example` for Ann again. Filter the list on Repeat, and you have the rows to merge.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'x14', title: 'Functions of your own',
    lessons: [
      {
        id: 'x14l1', title: 'LAMBDA', blurb: 'A formula with parts to fill in, and a name of its own',
        steps: [
          { t: 'learn', h: 'A rule you use everywhere',
            md: 'Shipping costs £3.50 for anything up to 2 kg, and £1.20 for each kg after that. That rule might be copied into a dozen sheets, and the day it changes, every copy has to be found.\n\n`LAMBDA` turns a formula into a function. First come names for the values it needs, then the calculation that uses them. Put values in brackets straight after it to try it out.',
            sheet: [['Parcel', 'kg', 'Cost'], ['A', 1.5], ['B', 4]], code: `C2: =LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))(B2)\nC3: =LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))(B3)` },
          { t: 'learn', h: 'Give it a name',
            md: 'Trying it in a cell is only the first step. On the Formulas tab, open Name Manager and make a new name, `SHIPPING`, that refers to the `LAMBDA` alone, with nothing after it.\n\nNow `=SHIPPING(B2)` works anywhere in the workbook, just like a built-in function. Change the rule in Name Manager, and every cell that uses it follows.\n\n`LAMBDA` is in Excel 2024 and Microsoft 365.',
            sheet: [['Parcel', 'kg', 'Cost'], ['A', 1.5], ['B', 4]], names: { SHIPPING: X4_SHIP }, code: `C2: =SHIPPING(B2)\nC3: =SHIPPING(B3)` },
          { t: 'choice', q: 'A cell holds `=LAMBDA(x, x*2)` and nothing more. What does it show?',
            opts: ['`#CALC!`: the function has no value to work on', '`0`, because `x` has no value yet', 'The formula, written out as text', 'Nothing, until a value is typed beside it'], a: 0,
            why: 'A function needs its values before it can give an answer. Give it some in brackets, or give it a name in Name Manager and use it from there.' },
          { t: 'learn', h: 'More than one value',
            md: 'A `LAMBDA` can take several values. They arrive in the order the names are listed, so `PRICED(B2, C2)` gives B2 to `net` and C2 to `rate`.',
            sheet: [['Item', 'Net', 'VAT rate', 'Price'], ['Desk', 120, 0.2], ['Book', 15, 0]], names: { PRICED: 'LAMBDA(net, rate, net*(1+rate))' }, code: `D2: =PRICED(B2, C2)\nD3: =PRICED(B3, C3)` },
          { t: 'blank', q: 'Fill in the name of the value this function needs', code: `=LAMBDA(___, ROUND(miles*0.45, 2))`, gaps: ['miles'],
            opts: ['miles', 'B2', '"miles"', 'x*0.45'],
            why: 'The names come first, plain, with no quotes. The calculation at the end uses them.' },
          { t: 'code', q: 'The sheet uses a name, `SHIPPING`, in C2 to C5, as `=SHIPPING(B2)`. Write the `LAMBDA` that the name refers to: £3.50 for parcels up to 2 kg, and £1.20 for each kg after that.',
            sheet: [['Parcel', 'kg', 'Cost'], ['A', 1.5], ['B', 2], ['C', 3.5], ['D', 6]], asName: 'SHIPPING', use: '=SHIPPING(B2)', fill: ['C2', 'C3', 'C4', 'C5'], starter: `=LAMBDA(`,
            must: [[/^\s*=\s*LAMBDA\s*\(/i, 'The name refers to a function, so start with `=LAMBDA(`.']],
            mustNot: [[/\$?\b[A-Z]{1,2}\$?\d+\b/i, 'Inside the `LAMBDA`, use the name of its value, not a cell. The sheet hands it the cell.']],
            nudge: 'One name for the weight, then an `IF`: up to 2 kg it’s 3.5, and above that it’s 3.5 plus 1.2 for each kg over 2.',
            hint: '`=LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))`.',
            sol: `=LAMBDA(kg, IF(kg<=2, 3.5, 3.5+(kg-2)*1.2))` },
          { t: 'code', q: 'Write the `LAMBDA` for a name, `SALEPRICE`, that takes a price and a discount, such as 0.25 for 25% off, and gives the price after the discount, rounded to 2 decimal places. The sheet uses it in D2 to D4 as `=SALEPRICE(B2, C2)`.',
            sheet: [['Item', 'Price', 'Off', 'Sale price'], ['Lamp', 40, 0.25], ['Rug', 89.99, 0.1], ['Mug', 6, 0.5]], asName: 'SALEPRICE', use: '=SALEPRICE(B2, C2)', fill: ['D2', 'D3', 'D4'], starter: `=LAMBDA(`,
            must: [[/^\s*=\s*LAMBDA\s*\(/i, 'The name refers to a function, so start with `=LAMBDA(`.']],
            mustNot: [[/\$?\b[A-Z]{1,2}\$?\d+\b/i, 'Inside the `LAMBDA`, use the names of its values, not cells. The sheet hands it the cells.']],
            nudge: 'Two names, in the order the sheet gives the values: the price, then the discount. The calculation takes the discount off and rounds.',
            hint: '`=LAMBDA(price, off, ROUND(price*(1-off), 2))`.',
            sol: `=LAMBDA(price, off, ROUND(price*(1-off), 2))` }
        ]
      },
      {
        id: 'x14l2', title: 'One formula for a whole list', blurb: 'MAP, BYROW and SCAN',
        steps: [
          { t: 'learn', h: 'MAP: the same function on every value',
            md: '`MAP` takes a list and a function, runs the function on each value in turn, and spills the answers. One formula in C2 fills the whole column.\n\nA named function can go in on its own: `MAP(B2:B5, SHIPPING)`. With no brackets after it, `SHIPPING` means the function itself, not an answer from it.',
            sheet: [['Parcel', 'kg', 'Cost'], ['A', 1.5], ['B', 2], ['C', 3.5], ['D', 6]], names: { SHIPPING: X4_SHIP }, code: `C2: =MAP(B2:B5, SHIPPING)` },
          { t: 'code', q: 'The name `WITHVAT` adds 20% to a price. In C2, one formula that gives every price in B2 to B6 with VAT added, using `MAP`.',
            sheet: [['Item', 'Price', 'With VAT'], ['Desk', 120], ['Lamp', 30], ['Mug', 6.5], ['Rug', 85], ['Pen', 2]], names: { WITHVAT: 'LAMBDA(price, price*1.2)' }, cell: 'C2', also: x4down('C3', 4), starter: `=`,
            must: [[/\bMAP\s*\(/i, 'Use `MAP`, so that one formula fills the column.']],
            nudge: 'The list first, then the function, by its name alone.',
            hint: '`MAP(B2:B6, WITHVAT)`.',
            sol: `=MAP(B2:B6, WITHVAT)` },
          { t: 'learn', h: 'BYROW: one answer for each row',
            md: '`BYROW` hands the function one row at a time, and gives one answer for each row. Here each runner has three times, and the function picks the best, which is the smallest.\n\nIn Microsoft 365, a built-in function works too, by name: `BYROW(B2:D4, MIN)` does the same.',
            sheet: [['Runner', 'Run 1', 'Run 2', 'Run 3', 'Best'], ['Ann', 31.2, 30.8, 31.5], ['Bo', 29.9, 30.4, 30.1], ['Cy', 33, 32.1, 32.6]], code: `E2: =BYROW(B2:D4, LAMBDA(times, MIN(times)))` },
          { t: 'choice', q: 'How many answers does `=BYROW(B2:D6, SUM)` give?',
            opts: ['Five, one for each row', 'Fifteen, one for each cell', 'Three, one for each column', 'One, the total of them all'], a: 0,
            why: 'B2 to D6 is five rows of three cells. `BYROW` gives each row to `SUM`, and lists the five totals down a column.' },
          { t: 'code', q: 'In E2, one formula that gives each player’s highest score across the three rounds in B to D.',
            sheet: [['Player', 'Round 1', 'Round 2', 'Round 3', 'Best'], ['Ann', 12, 18, 9], ['Bo', 15, 11, 20], ['Cy', 7, 14, 13], ['Di', 19, 16, 18]], cell: 'E2', also: x4down('E3', 3), starter: `=`,
            must: [[/\bBYROW\s*\(/i, 'Use `BYROW`, so that one formula gives an answer for every row.']],
            nudge: 'Give `BYROW` the block of scores, and a function that takes one row and finds its largest value.',
            hint: '`BYROW(B2:D5, MAX)`, or `BYROW(B2:D5, LAMBDA(row, MAX(row)))`.',
            sol: `=BYROW(B2:D5, MAX)` },
          { t: 'learn', h: 'SCAN: a total that builds up',
            md: '`SCAN` starts from a value, then takes each item in turn and works out a new running value, keeping every step. Its function gets two values: the running total so far, and the next item.\n\n`REDUCE` works the same way and keeps only the last step, so `REDUCE(0, B2:B6, LAMBDA(total, x, total+x))` is just the sum.',
            sheet: [['Day', 'Sold', 'So far'], ['Mon', 12], ['Tue', 9], ['Wed', 15], ['Thu', 7], ['Fri', 20]], code: `C2: =SCAN(0, B2:B6, LAMBDA(total, x, total+x))` },
          { t: 'choice', q: 'On the list 2, 3 and 5, what does `SCAN(0, list, LAMBDA(total, x, total+x))` give?',
            opts: ['2, 5 and 10', '10 on its own', '2, 3 and 5', '0, 2 and 5'], a: 0,
            why: 'Each step adds the next item to the total so far: 0 + 2, then 2 + 3, then 5 + 5. `SCAN` keeps every step.' },
          { t: 'code', q: 'B1 holds the balance at the start of the month. B4 to B9 are money in, as positive numbers, and money out, as negative ones. In C4, one formula that gives the balance after each line.',
            sheet: [['Start', 250], [], ['Item', 'Amount', 'Balance'], ['Wages', 1200], ['Rent', -650], ['Food', -84.5], ['Phone', -18], ['Refund', 25], ['Cinema', -22]], cell: 'C4', also: x4down('C5', 5), starter: `=`,
            must: [[/\bSCAN\s*\(/i, 'Use `SCAN`, so that one formula keeps every step of the balance.']],
            nudge: 'Start `SCAN` from B1, not from 0. The function adds each amount to the balance so far.',
            hint: '`SCAN(B1, B4:B9, LAMBDA(balance, x, balance+x))`.',
            sol: `=SCAN(B1, B4:B9, LAMBDA(balance, x, balance+x))` }
        ]
      },
      {
        id: 'x14l3', title: 'Build: mileage pay', blurb: 'Three stages: a rule with a name, every trip, and a running total', build: true,
        steps: [
          { t: 'learn', h: 'A rule worth naming',
            md: 'A club pays its drivers 45p a mile for the first 100 miles of a trip, and 25p a mile after that. This lesson builds the sheet that works out what a driver is owed, in three stages. Each gives you the sheet with the earlier answers in place.\n\nOff to the right, F2 to F4 are test distances. Trying a new function on cases you can work out by hand is the quickest way to trust it. 160 miles, for example, is 100 at 45p and 60 at 25p: £60.',
            sheet: x4trips(1), code: `G4: =100*0.45+60*0.25` },
          { t: 'code', q: 'Stage 1. Write the `LAMBDA` for a name, `MILEAGE`, that takes the miles and gives the pay in pounds. The sheet tries it on the test distances, in G2 to G4, as `=MILEAGE(F2)`.',
            sheet: x4trips(1), asName: 'MILEAGE', use: '=MILEAGE(F2)', fill: ['G2', 'G3', 'G4'], starter: `=LAMBDA(`,
            must: [[/^\s*=\s*LAMBDA\s*\(/i, 'The name refers to a function, so start with `=LAMBDA(`.']],
            mustNot: [[/\$?\b[A-Z]{1,2}\$?\d+\b/i, 'Inside the `LAMBDA`, use the name of its value, not a cell. The sheet hands it the cell.']],
            nudge: 'One name for the miles. Up to 100, it’s the miles times 0.45. Above that, it’s 45 for the first 100, plus 0.25 for each mile over.',
            hint: '`=LAMBDA(miles, IF(miles<=100, miles*0.45, 45+(miles-100)*0.25))`.',
            sol: `=LAMBDA(miles, IF(miles<=100, miles*0.45, 45+(miles-100)*0.25))` },
          { t: 'code', q: 'Stage 2. In C2, one formula that gives the pay for every trip in B2 to B6, using `MAP` and the name.',
            sheet: x4trips(2), names: { MILEAGE: X4_MILES }, cell: 'C2', also: x4down('C3', 4), starter: `=`,
            must: [[/\bMAP\s*\(/i, 'Use `MAP`, so that one formula fills the column.'], [/MILEAGE/i, 'Use the name `MILEAGE`, so that the rule stays in one place.']],
            nudge: 'The list of miles, then the function by its name alone.',
            hint: '`MAP(B2:B6, MILEAGE)`.',
            sol: `=MAP(B2:B6, MILEAGE)` },
          { t: 'code', q: 'Stage 3. In D2, one formula for the running total of the pay, built with `SCAN` from the list that C2 spills.',
            sheet: x4trips(3), names: { MILEAGE: X4_MILES }, cell: 'D2', also: x4down('D3', 4), starter: `=`,
            must: [[/\bSCAN\s*\(/i, 'Use `SCAN`, so that one formula keeps every step of the total.']],
            nudge: 'Start from 0. `C2#` is the whole list that the formula in C2 spills.',
            hint: '`SCAN(0, C2#, LAMBDA(total, pay, total+pay))`.',
            sol: `=SCAN(0, C2#, LAMBDA(total, pay, total+pay))`,
            why: 'The rule lives in one place now. If the club changes its rates, one edit in Name Manager changes the tests, every trip and the running total together.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'x15', title: 'Summaries by formula',
    lessons: [
      {
        id: 'x15l1', title: 'GROUPBY', blurb: 'A summary that keeps itself up to date',
        steps: [
          { t: 'learn', h: 'A summary in one formula',
            md: 'In Level 2, a PivotTable summed a list by region. It works, but it usually has to be refreshed when the list changes, and other formulas can’t easily build on it.\n\n`GROUPBY` does the same job as a formula. Give it the column to group by, the values, and a function to sum them up with. The answer spills: one row for each region, sorted A to Z, and a total at the foot.\n\n`GROUPBY` is in Excel for Microsoft 365 and Excel for the web.',
            sheet: X4_SALES, code: `E2: =GROUPBY(A2:A8, C2:C8, SUM)` },
          { t: 'choice', q: 'In `=GROUPBY(A2:A8, C2:C8, SUM)`, what does `SUM` do?',
            opts: ['Adds up the sales within each region', 'Adds the regions’ names together', 'Sorts the regions by their sales', 'Counts the rows in the whole list'], a: 0,
            why: 'The first part says how to group, the second what to sum up, and the third how. `SUM` adds each region’s sales, and then all of them for the total.' },
          { t: 'learn', h: 'Other ways to sum up',
            md: 'Any function that turns a list into one value can go third: `AVERAGE`, `COUNT`, `MAX`, `MIN`. It goes in by its name alone, with no brackets. A `LAMBDA` of your own works too.',
            sheet: X4_SALES, code: `E2: =GROUPBY(A2:A8, C2:C8, MAX)` },
          { t: 'code', q: 'In E2, the number of sales each region made, with `GROUPBY`.',
            sheet: X4_SALES, cell: 'E2', also: x4box('E3', 'F5').concat('F2'), starter: `=`, vary: [X4_SALES2],
            must: [[/\bGROUPBY\s*\(/i, 'Use `GROUPBY`, so that the summary keeps itself up to date.']],
            nudge: 'Group by the regions, and sum up the sales column with a function that counts.',
            hint: '`GROUPBY(A2:A8, C2:C8, COUNT)`.',
            sol: `=GROUPBY(A2:A8, C2:C8, COUNT)` },
          { t: 'learn', h: 'No total, and the biggest first',
            md: 'More parts change the layout. The fifth part is the total: 0 leaves it out. The sixth sorts: 1 by the first column, 2 by the second, and a minus sign puts the largest first.\n\nThe fourth part, about headings, is left empty here, with nothing between its commas.',
            sheet: X4_SALES, code: `E2: =GROUPBY(A2:A8, C2:C8, SUM, , 0, -2)` },
          { t: 'blank', q: 'Sort the reps by their sales, largest first', code: `=GROUPBY(B2:B8, C2:C8, SUM, , 0, ___)`, gaps: ['-2'],
            opts: ['-2', '2', '-1', '0'],
            why: '2 points at the second column, the sales, and the minus sign puts the largest first. -1 would sort the names from Z to A.' },
          { t: 'code', q: 'In E2, each rep’s total sales, largest first, with no total row.',
            sheet: X4_SALES, cell: 'E2', also: x4box('E3', 'F7').concat('F2'), starter: `=`, vary: [X4_SALES2],
            must: [[/\bGROUPBY\s*\(/i, 'Use `GROUPBY`, so that the summary keeps itself up to date.']],
            nudge: 'Group by the reps. Leave the fourth part empty, put 0 in the fifth for no total, and sort by the second column, largest first.',
            hint: '`GROUPBY(B2:B8, C2:C8, SUM, , 0, -2)`.',
            sol: `=GROUPBY(B2:B8, C2:C8, SUM, , 0, -2)` },
          { t: 'learn', h: 'Shares of the whole',
            md: '`PERCENTOF` as the function gives each group’s share of the total: 0.5 means half. Format the column as a percentage to show it as 50%. The total row shows 1, the whole.',
            sheet: X4_SALES, code: `E2: =GROUPBY(A2:A8, C2:C8, PERCENTOF)` },
          { t: 'code', q: 'In E2, each rep’s share of all the sales, with the total row left in.',
            sheet: X4_SALES, cell: 'E2', also: x4box('E3', 'F7').concat('F2'), starter: `=`, vary: [X4_SALES2],
            must: [[/\bGROUPBY\s*\(/i, 'Use `GROUPBY`, so that the summary keeps itself up to date.'], [/PERCENTOF/i, 'Sum each group up with `PERCENTOF`.']],
            nudge: 'Group by the reps, and use `PERCENTOF` as the function.',
            hint: '`GROUPBY(B2:B8, C2:C8, PERCENTOF)`.',
            sol: `=GROUPBY(B2:B8, C2:C8, PERCENTOF)` }
        ]
      },
      {
        id: 'x15l2', title: 'PIVOTBY', blurb: 'Groups down the side and across the top',
        steps: [
          { t: 'learn', h: 'Two ways at once',
            md: '`PIVOTBY` groups down the side and across the top at the same time, like a PivotTable with a field in both places. It takes the rows to group by, the columns to group by, the values, and the function.\n\nTotals come at the end of each row and the foot of each column. A gap means there were no sales for that pair: the West made none in Q2.',
            sheet: X4_Q, code: `F2: =PIVOTBY(A2:A9, C2:C9, D2:D9, SUM)` },
          { t: 'choice', q: 'Three regions and two quarters go into `PIVOTBY`, with its totals. How many rows does the answer fill?',
            opts: ['Five', 'Three', 'Four', 'Six'], a: 0,
            why: 'A row of headings across the top, one row for each region, and the total row at the foot: 1 + 3 + 1.' },
          { t: 'code', q: 'In F2, each rep’s sales in each quarter, with `PIVOTBY`: reps down the side, and quarters across the top.',
            sheet: X4_Q, cell: 'F2', also: x4box('G2', 'I8').concat(x4down('F3', 6)), starter: `=`, vary: [X4_Q2],
            must: [[/\bPIVOTBY\s*\(/i, 'Use `PIVOTBY`, so that the grid keeps itself up to date.']],
            nudge: 'Reps first, then quarters, then the sales, then the function that adds them.',
            hint: '`PIVOTBY(B2:B9, C2:C9, D2:D9, SUM)`.',
            sol: `=PIVOTBY(B2:B9, C2:C9, D2:D9, SUM)` },
          { t: 'learn', h: 'Only some of the rows',
            md: '`GROUPBY` has a seventh part: a test for each row, and only the rows that pass are counted. Here only sales of 100 or more count. The commas before it skip the parts in between.\n\n`PIVOTBY` takes the same kind of test as its tenth part.',
            sheet: X4_Q, code: `F2: =GROUPBY(A2:A9, D2:D9, SUM, , , , D2:D9>=100)` },
          { t: 'code', q: 'In F2, each region’s sales in Q2 only, with `GROUPBY`. The quarter is in column C.',
            sheet: X4_Q, cell: 'F2', also: x4box('F3', 'G6').concat('G2'), starter: `=`, vary: [X4_Q2],
            must: [[/\bGROUPBY\s*\(/i, 'Use `GROUPBY`, with a test as its seventh part.']],
            nudge: 'Group the sales by region as usual, and add a seventh part that tests whether each quarter is Q2. Three commas skip the parts in between.',
            hint: '`GROUPBY(A2:A9, D2:D9, SUM, , , , C2:C9="Q2")`.',
            sol: `=GROUPBY(A2:A9, D2:D9, SUM, , , , C2:C9="Q2")` },
          { t: 'learn', h: 'Formula or PivotTable?',
            md: 'A PivotTable is quick to drag about while you explore, and it works in every recent version of Excel. `GROUPBY` and `PIVOTBY` keep themselves up to date, other formulas can build on their answers, and they can be checked like any formula. They need Microsoft 365.\n\nA good habit: explore with a PivotTable, then build the summary that goes in the report as a formula.' },
          { t: 'code', q: 'In F2, how many sales each rep made in each quarter, with `PIVOTBY`, and no totals at all.',
            sheet: X4_Q, cell: 'F2', also: x4box('G2', 'I8').concat(x4down('F3', 6)), starter: `=`, vary: [X4_Q2],
            must: [[/\bPIVOTBY\s*\(/i, 'Use `PIVOTBY`, so that the grid keeps itself up to date.']],
            nudge: 'Count instead of sum. The sixth part is the row totals, and the eighth the column totals: 0 in both, with an empty part between.',
            hint: '`PIVOTBY(B2:B9, C2:C9, D2:D9, COUNT, , 0, , 0)`.',
            sol: `=PIVOTBY(B2:B9, C2:C9, D2:D9, COUNT, , 0, , 0)` }
        ]
      },
      {
        id: 'x15l3', title: 'Build: a weekly report', blurb: 'Three stages: the best sellers, a grid by week, and a headline', build: true,
        steps: [
          { t: 'learn', h: 'A café’s three weeks',
            md: 'A café’s takings for three weeks, one row for each product each week: £831 in all. This lesson builds its report from formulas alone, in three stages, each with the earlier answers in place.',
            sheet: x4shop(1), code: `H1: =SUM(C2:C10)` },
          { t: 'code', q: 'Stage 1. In E2, each product’s total takings, largest first, with no total row.',
            sheet: x4shop(1), cell: 'E2', also: x4box('E3', 'F6').concat('F2'), starter: `=`, vary: [x4shop(1, X4_SHOP2)],
            must: [[/\bGROUPBY\s*\(/i, 'Use `GROUPBY`, so that the summary keeps itself up to date.']],
            nudge: 'Group by product, leave the headings part empty, 0 for no total, and sort by the second column, largest first.',
            hint: '`GROUPBY(B2:B10, C2:C10, SUM, , 0, -2)`.',
            sol: `=GROUPBY(B2:B10, C2:C10, SUM, , 0, -2)` },
          { t: 'code', q: 'Stage 2. In E8, the takings for each product in each week: products down the side, weeks across the top, and totals both ways.',
            sheet: x4shop(2), cell: 'E8', also: x4box('F8', 'I14').concat(x4down('E9', 6)), starter: `=`, vary: [x4shop(2, X4_SHOP2)],
            must: [[/\bPIVOTBY\s*\(/i, 'Use `PIVOTBY`, so that the grid keeps itself up to date.']],
            nudge: 'Products, then weeks, then the takings, then the function that adds them.',
            hint: '`PIVOTBY(B2:B10, A2:A10, C2:C10, SUM)`.',
            sol: `=PIVOTBY(B2:B10, A2:A10, C2:C10, SUM)` },
          { t: 'code', q: 'Stage 3. In H2, a headline for the report, built from the summary that E2 spills: the best seller and its takings, as `Best seller: Cake (386)`.',
            sheet: x4shop(3), cell: 'H2', starter: `=`, vary: [x4shop(3, X4_SHOP2)],
            must: [[/E2#/i, 'Build it from the summary, with `E2#`, so that it follows when the takings change.']],
            nudge: 'The best seller is the first row of the summary. `INDEX(E2#, 1, 1)` is its name, and `INDEX(E2#, 1, 2)` its takings. Join them with `&`.',
            hint: '`"Best seller: " & INDEX(E2#, 1, 1) & " (" & INDEX(E2#, 1, 2) & ")"`.',
            sol: `="Best seller: " & INDEX(E2#, 1, 1) & " (" & INDEX(E2#, 1, 2) & ")"`,
            why: 'Add a week of takings to the list, and every part of the report follows: the order, the grid and the headline. Nothing needs refreshing.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'x16', title: 'Sheets that check themselves',
    lessons: [
      {
        id: 'x16l1', title: 'Checks that catch mistakes', blurb: 'Totals that must agree, and flags on odd values',
        steps: [
          { t: 'learn', h: 'Wrong looks just like right',
            md: 'A sheet with a mistake in it looks exactly like one without. A check is a cell whose only job is to notice. A classic one: a table’s grand total, added up across the rows, must equal the same total added up down the columns.\n\nChange any figure here and the check stays `TRUE`, because both totals follow. Type over a total by hand, and it turns `FALSE`.',
            sheet: [['', 'Jan', 'Feb', 'Mar', 'Total'], ['Tea', 30, 42, 38, '=SUM(B2:D2)'], ['Jam', 12, 9, 15, '=SUM(B3:D3)'], ['Milk', 50, 55, 61, '=SUM(B4:D4)'], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)'], [], ['Check']], code: `B7: =SUM(E2:E4)=SUM(B5:D5)` },
          { t: 'learn', h: 'Close enough',
            md: 'Two routes to the same total can disagree by a tiny amount, because computers store most decimals as near misses: a sum can come out as 137.33000000000001. Then `=` fails on two figures that are really the same. Compare the difference with a small tolerance instead. `ABS` drops the minus sign, so the check passes whenever the two are within half a penny of each other.',
            sheet: [['', 'Net', 'VAT', 'Total'], ['Desk', 99.99, '=ROUND(B2*0.2, 2)', '=ROUND(B2*1.2, 2)'], ['Lamp', 14.45, '=ROUND(B3*0.2, 2)', '=ROUND(B3*1.2, 2)'], ['Total', '=SUM(B2:B3)', '=SUM(C2:C3)', '=SUM(D2:D3)'], [], ['Check']], code: `B6: =ABS(B4+C4-D4)<0.005` },
          { t: 'choice', q: 'Why compare totals with `ABS(a-b)<0.005` rather than `a=b`?',
            opts: ['Rounding can leave tiny differences that `=` would fail', '`=` can’t compare two numbers worked out by formulas', '`ABS` makes the check run faster on big sheets', 'Totals are never exactly equal in Excel'], a: 0,
            why: 'Two routes to the same money can differ by a tiny fraction after rounding. A tolerance lets those through, and still catches a real mistake.' },
          { t: 'code', q: 'Somebody typed the grand total into E5 by hand. In B7, a check that shows `TRUE` when the month totals in B5 to D5 add up to E5, to within half a penny.',
            sheet: [['', 'Jan', 'Feb', 'Mar', 'Total'], ['Tea', 30, 42, 38], ['Jam', 12, 9, 15], ['Milk', 50, 55, 61], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 312], [], ['Check']], cell: 'B7', starter: `=`,
            vary: [[['', 'Jan', 'Feb', 'Mar', 'Total'], ['Tea', 30, 42, 38], ['Jam', 12, 9, 15], ['Milk', 50, 55, 61], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 321], [], ['Check']], [['', 'Jan', 'Feb', 'Mar', 'Total'], ['Tea', 31, 40, 38], ['Jam', 12, 9, 15], ['Milk', 50, 55, 61], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 311], [], ['Check']]],
            must: [[/ABS\s*\(/i, 'Compare the difference with a tolerance, using `ABS`.']],
            nudge: 'Add up B5 to D5, take E5 away, drop the sign with `ABS`, and ask whether what’s left is under 0.005.',
            hint: '`ABS(SUM(B5:D5)-E5)<0.005`.',
            sol: `=ABS(SUM(B5:D5)-E5)<0.005` },
          { t: 'learn', h: 'Counting what doesn’t belong',
            md: '`COUNT` counts numbers, and `COUNTA` counts anything that isn’t empty. The difference is the number of entries that aren’t numbers: a typed `n/a`, or `12 kg` where `12` was meant. `SUM` skips those without a word, so this count is worth having.',
            sheet: [['Item', 'Amount'], ['Tea', 12], ['Jam', 'n/a'], ['Milk', 8.5], ['Eggs', '12 kg'], ['Bread', 3], [], ['Not numbers']], code: `B8: =COUNTA(B2:B6)-COUNT(B2:B6)` },
          { t: 'code', q: 'In B9, how many of the amounts in B2 to B7 aren’t numbers. Empty cells don’t count.',
            sheet: [['Item', 'Amount'], ['Desk', 120], ['Lamp', 'thirty'], ['Rug', 85], ['Mug'], ['Pen', '2.50 '], ['Bin', 14], [], ['Not numbers']], cell: 'B9', starter: `=`,
            vary: [[['Item', 'Amount'], ['Desk', 'tbc'], ['Lamp', 30], ['Rug', '85.00 '], ['Mug', 'six'], ['Pen'], ['Bin', 14], [], ['Not numbers']], [['Item', 'Amount'], ['Desk', 120], ['Lamp', 30], ['Rug', 85], ['Mug', 6], ['Pen', 2.5], ['Bin', 14], [], ['Not numbers']]],
            nudge: 'Count everything that isn’t empty, and take away the count of numbers.',
            hint: '`COUNTA(B2:B7)-COUNT(B2:B7)`.',
            sol: `=COUNTA(B2:B7)-COUNT(B2:B7)` },
          { t: 'code', q: 'In C2, show `Check` when the amount in B2 is below 0 or above 500, and `OK` otherwise. It’s copied down to C7.',
            sheet: [['Item', 'Amount', 'Flag'], ['Desk', 120], ['Lamp', -30], ['Rug', 850], ['Mug', 6], ['Bin', 'n/a'], ['Pen', 500]], fill: x4down('C2', 6), starter: `=`,
            nudge: 'An `IF` whose test is an `OR` of the two conditions.',
            hint: '`IF(OR(B2<0, B2>500), "Check", "OK")`.',
            sol: `=IF(OR(B2<0, B2>500), "Check", "OK")`,
            why: 'Excel counts any text as larger than every number, so the `n/a` is flagged too, which is just what a check should do.' }
        ]
      },
      {
        id: 'x16l2', title: 'Rules for what goes in', blurb: 'Data validation and conditional formatting, from formulas',
        steps: [
          { t: 'learn', h: 'Stopping mistakes at the door',
            md: 'Checks find mistakes after they’re made. Data validation stops them going in. Select the cells, then Data, Data Validation, and choose Custom. The rule is a formula, written for the first cell, that gives `TRUE` for an entry that’s allowed. Excel moves it for each cell, as when a formula is copied.\n\nThis practice sheet can’t refuse what you type, so try rules in a column beside the data, where they show what they’d let in.',
            sheet: [['Code', 'Allowed?'], ['ORD123'], ['ORD12'], ['ABC123']], code: `B2: =AND(LEN(A2)=6, LEFT(A2, 3)="ORD")\nB3: =AND(LEN(A3)=6, LEFT(A3, 3)="ORD")\nB4: =AND(LEN(A4)=6, LEFT(A4, 3)="ORD")` },
          { t: 'choice', q: 'A column has the rule `=B2<=100`. Someone types 150 into B2. What happens?',
            opts: ['Excel refuses it, with a message', 'It goes in, and turns red', 'It’s changed to 100 for them', 'It goes in, and the rule is removed'], a: 0,
            why: 'The rule gives `FALSE` for 150, so the entry is refused. The message can be your own, set on the Error Alert tab.' },
          { t: 'code', q: 'Booking references must be exactly 8 characters long and start with `BK`. In B2, write the rule, and try it on the reference in A2. It’s copied down to B6.',
            sheet: [['Ref', 'Allowed?'], ['BK204411'], ['BK2044'], ['XB204411'], ['BK20441'], ['BK2044110']], fill: x4down('B2', 5), starter: `=`,
            vary: [[['Ref', 'Allowed?'], ['BK000001'], ['BK99'], ['KB123456'], ['BK1234567'], ['BX123456']]],
            nudge: 'Two tests that must both pass: the length, and the first two characters.',
            hint: '`AND(LEN(A2)=8, LEFT(A2, 2)="BK")`.',
            sol: `=AND(LEN(A2)=8, LEFT(A2, 2)="BK")`,
            why: 'One thing to know: `=` ignores capitals, so `bk204411` would be allowed too. If capitals matter, `EXACT(LEFT(A2, 2), "BK")` insists on them.' },
          { t: 'learn', h: 'No repeats',
            md: 'A rule can look at the whole column. `COUNTIF` counts how often the entry appears in the list, and the rule allows it only when that’s once. The dollar signs keep the list fixed while the cell being checked moves.\n\nBoth copies show `FALSE` here, because each now appears twice. In real use, the second would have been refused as it was typed.',
            sheet: [['Email', 'Allowed?'], ['ann@mail.example'], ['bo@mail.example'], ['ann@mail.example']], code: `B2: =COUNTIF($A$2:$A$4, A2)=1\nB3: =COUNTIF($A$2:$A$4, A3)=1\nB4: =COUNTIF($A$2:$A$4, A4)=1` },
          { t: 'code', q: 'Staff numbers must be unique. In B2, write a rule that allows the number in A2 only when it appears once in A2 to A7. It’s copied down to B7.',
            sheet: [['Staff no.', 'Allowed?'], [1041], [1042], [1077], [1042], [1090], [1103]], fill: x4down('B2', 6), starter: `=`,
            vary: [[['Staff no.', 'Allowed?'], [2001], [2002], [2001], [2003], [2003], [2004]]],
            nudge: 'Count the number in the whole list, pinned with dollar signs, and allow it when the count is 1.',
            hint: '`COUNTIF($A$2:$A$7, A2)=1`.',
            sol: `=COUNTIF($A$2:$A$7, A2)=1` },
          { t: 'learn', h: 'Colour from a rule',
            md: 'Conditional formatting can use the same kind of formula: Home, Conditional Formatting, New Rule, then “Use a formula to determine which cells to format”. Cells where it gives `TRUE` take the format you choose.\n\nTo colour whole rows from one column, select the rows and pin the column with a dollar sign, but not the row. `=$D2>$C2` colours a row whenever its spend is over its budget, whichever cell of the row is being coloured.',
            sheet: [['Project', 'Owner', 'Budget', 'Spent', 'Over?'], ['Website', 'Ann', 5000, 4200], ['Move', 'Bo', 1200, 1350], ['Launch', 'Cy', 8000, 8100]], code: `E2: =$D2>$C2\nE3: =$D3>$C3\nE4: =$D4>$C4` },
          { t: 'choice', q: 'To colour rows 2 to 9, from column A to E, when the spend in D is over the budget in C, which rule?', mono: true,
            opts: ['=$D2>$C2', '=D2>C2', '=$D$2>$C$2', '=D$2>C$2'], a: 0,
            why: 'The dollar before each letter keeps every cell in the row looking at columns C and D. Leaving the row number free lets each row check its own figures.' },
          { t: 'code', q: 'Write the rule that colours a row when its spend in D is more than 10% over its budget in C. The sheet tries it in E2 to E6, and in F2 to F6 as well, as conditional formatting would for each cell of the row.',
            sheet: [['Project', 'Owner', 'Budget', 'Spent', 'Rule', 'Rule'], ['Website', 'Ann', 5000, 5600], ['Move', 'Bo', 1200, 1300], ['Launch', 'Cy', 8000, 8100], ['Party', 'Di', 400, 460], ['Fair', 'Eve', 2500, 2700]], fill: x4down('E2', 5).concat(x4down('F2', 5)), starter: `=`,
            nudge: 'Compare the spend with the budget times 1.1. Pin both columns with a dollar sign, and leave the rows free.',
            hint: '`$D2>$C2*1.1`.',
            sol: `=$D2>$C2*1.1` }
        ]
      },
      {
        id: 'x16l3', title: 'Build: an expense claim that checks itself', blurb: 'Three stages: line checks, a safe total, and one verdict', build: true,
        steps: [
          { t: 'learn', h: 'Ready to send?',
            md: 'An expense claim, ready to send, except that nobody has checked it. Two rules apply: every amount must be a real number, and anything over £25 needs a receipt. This lesson makes the sheet check itself, in three stages, each with the earlier answers in place.\n\nThere’s already one trap. `SUM` gives 193.2, quietly skipping the taxi, whose amount was typed in as text.',
            sheet: x4claim(1), code: `C9: =SUM(C2:C7)` },
          { t: 'code', q: 'Stage 1. In E2, show `Check` when the amount in C2 isn’t a number, or is over 25 with no receipt, and `OK` otherwise. It’s copied down to E7.',
            sheet: x4claim(1), fill: x4down('E2', 6), starter: `=`, vary: [x4claim(1, X4_CLAIM2)],
            must: [[/ISNUMBER\s*\(/i, 'Test for a real number with `ISNUMBER`.']],
            nudge: 'An `IF` whose test is an `OR` of two things: `NOT(ISNUMBER(C2))`, and an `AND` of the amount over 25 with the receipt not `Yes`.',
            hint: '`IF(OR(NOT(ISNUMBER(C2)), AND(C2>25, D2<>"Yes")), "Check", "OK")`.',
            sol: `=IF(OR(NOT(ISNUMBER(C2)), AND(C2>25, D2<>"Yes")), "Check", "OK")` },
          { t: 'code', q: 'Stage 2. In C9, the total of the lines marked `OK` only, so that nothing doubtful is paid by mistake.',
            sheet: x4claim(2), cell: 'C9', starter: `=`, vary: [x4claim(2, X4_CLAIM2)],
            nudge: 'Add up the amounts whose check column says `OK`.',
            hint: '`SUMIFS(C2:C7, E2:E7, "OK")`.',
            sol: `=SUMIFS(C2:C7, E2:E7, "OK")` },
          { t: 'code', q: 'Stage 3. In C11, one verdict for the top of the claim: `Ready to send` when every line is OK, and otherwise `Lines to check: ` followed by how many.',
            sheet: x4claim(3), cell: 'C11', starter: `=`, vary: [x4claim(3, X4_CLAIM2)],
            nudge: 'Count the lines marked `Check`. Name the count with `LET`, then an `IF`: no lines to check, or the words joined to the count with `&`.',
            hint: '`LET(n, COUNTIF(E2:E7, "Check"), IF(n=0, "Ready to send", "Lines to check: " & n))`.',
            sol: `=LET(n, COUNTIF(E2:E7, "Check"), IF(n=0, "Ready to send", "Lines to check: " & n))`,
            why: 'That completes Level 4. The claim checks every line, pays only what passes, and says in one line whether it’s ready. Tidy data, functions with names, summaries that keep up, and sheets that check themselves: that’s Excel the way the people who are best at it use it.' }
        ]
      }
    ]
  }
);
