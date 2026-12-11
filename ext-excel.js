/* Excel, Level 2 (units 5 to 8): dates, several tests at once and INDEX with MATCH, lists that build themselves, names, PivotTables and charts.
   The practice sheet gained dates, TEXT, the …IFS family, UNIQUE, SORT, FILTER with lists that spread into the cells below, and named cells for this level. */
var X2_SALES = [['Region', 'Rep', 'Sales'], ['North', 'Ann', 120], ['South', 'Bo', 80], ['North', 'Cy', 200], ['West', 'Di', 50], ['South', 'Eve', 150], ['North', 'Fay', 90]];
var X2_REG = [['Region', 'Sales'], ['North', 120], ['South', 80], ['North', 200], ['West', 50], ['South', 150], ['North', 90]];
var X2_GRID = [['', 'Jan', 'Feb', 'Mar'], ['Tea', 30, 42, 38], ['Jam', 12, 9, 15], ['Milk', 50, 55, 61]];
var X2_TASKS = [['Task', 'Who', 'Due', 'Left', 'Status'], ['Quote', 'Ann', '10/12/2026'], ['Order parts', 'Bo', '02/01/2027'], ['Install', 'Ann', '20/02/2027'], ['Sign off', 'Cy', '15/11/2026'], [], ['Today', '01/12/2026']];
var x2with = function (rows, more) { return rows.map(function (r) { return r.slice(); }).concat(more); };
var x2col = function (rows, col, vals) { return rows.map(function (r, i) { var c = r.slice(); if (i >= 1 && i <= vals.length) { while (c.length < col) c.push(''); c[col] = vals[i - 1]; } return c; }); };
COURSE_XL.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'x5', title: 'Dates',
    lessons: [
      {
        id: 'x5l1', title: 'Dates are numbers', blurb: 'What Excel really stores',
        steps: [
          { t: 'learn', h: 'A count of days',
            md: 'Excel stores a date as a number: a count of days from the start of 1900. The cell only dresses it up as a date. That’s why one date can be taken away from another, and the answer is a plain number of days.',
            sheet: [['Event', 'Date'], ['Ordered', '03/03/2026'], ['Delivered', '17/03/2026'], [], ['Days taken']], code: `B5: =B3-B2` },
          { t: 'learn', h: 'Adding days',
            md: 'Add a number to a date, and the answer is the date that many days later. Excel carries it across the end of the month by itself.',
            sheet: [['Order', 'Placed', 'Pay by'], ['A-101', '03/03/2026'], ['A-102', '20/03/2026']], code: `C2: =B2+30\nC3: =B3+30` },
          { t: 'choice', q: 'B2 holds 10/03/2026 and B3 holds 03/03/2026. What does `=B2-B3` show?',
            opts: ['7', '7 days', '07/03/2026', '#VALUE!'], a: 0,
            why: 'Taking one date from another leaves a number. Any words, such as “days”, would have to be joined on.' },
          { t: 'learn', h: 'Today',
            md: '`TODAY()` gives the current date, and moves on each day. Take it from a deadline to count the days that are left. The brackets are empty, and still needed.',
            sheet: [['Task', 'Due'], ['Passport renewal', '31/01/2030'], [], ['Today'], ['Days left']], code: `B4: =TODAY()\nB5: =B2-B4` },
          { t: 'learn', h: 'Taking a date apart, and building one',
            md: '`YEAR`, `MONTH` and `DAY` pull the numbers out of a date. `DATE` goes the other way, and builds a date from a year, a month and a day.',
            sheet: [['Born', '14/08/1990'], ['Year'], ['Month'], ['Birthday in 2027']], code: `B2: =YEAR(B1)\nB3: =MONTH(B1)\nB4: =DATE(2027, MONTH(B1), DAY(B1))` },
          { t: 'blank', q: 'Build the first day of March 2027', code: `=DATE(2027, ___, 1)`, gaps: ['3'],
            opts: ['3', 'March', '03/2027', '1'],
            why: '`DATE` takes three numbers: the year, the month and the day.' },
          { t: 'code', q: 'In B5, work out how many days the project took, from the start date in B2 to the finish in B3.',
            sheet: [['Project', 'Date'], ['Started', '05/01/2026'], ['Finished', '20/02/2026'], [], ['Days']], cell: 'B5', starter: `=`,
            hint: 'Take the earlier date from the later one: `B3-B2`.',
            sol: `=B3-B2` },
          { t: 'code', q: 'Write the formula for C2: the date 14 days after the order was placed. It’s copied down to C4.',
            sheet: [['Order', 'Placed', 'Chase on'], ['A-101', '03/03/2026'], ['A-102', '20/03/2026'], ['A-103', '02/04/2026']], fill: ['C2', 'C3', 'C4'], starter: `=`,
            hint: '`B2+14`.',
            sol: `=B2+14` }
        ]
      },
      {
        id: 'x5l2', title: 'Months and working days', blurb: 'Month ends, weekdays and deadlines',
        steps: [
          { t: 'learn', h: 'A month isn’t 30 days',
            md: 'Months differ in length, so adding 30 drifts. `EDATE` moves a date by whole months, and lands on the same day of the month. Where that day doesn’t exist, it stops at the month’s last day, as the second row shows.',
            sheet: [['Plan', 'Started', 'Renews'], ['Phone', '15/01/2026'], ['Gym', '31/01/2026']], code: `C2: =EDATE(B2, 12)\nC3: =EDATE(B3, 1)` },
          { t: 'learn', h: 'The end of the month',
            md: '`EOMONTH` gives the last day of a month. Its second part says how many months to move first, and 0 means stay in the same month. Add 1 to the result for the first day of the next month.',
            sheet: [['Invoice', 'Sent', 'Month end', 'Next month'], ['INV-7', '10/02/2027']], code: `C2: =EOMONTH(B2, 0)\nD2: =EOMONTH(B2, 0)+1` },
          { t: 'choice', q: 'B2 holds 10/02/2027. What does `=EOMONTH(B2, 0)` give?',
            opts: ['28/02/2027', '31/02/2027', '10/03/2027', '01/02/2027'], a: 0,
            why: 'The last day of the same month. Excel knows how long each month is, leap years included.' },
          { t: 'learn', h: 'Which day of the week?',
            md: '`WEEKDAY` gives a date’s day as a number. With 2 as its second part, Monday is 1 and Sunday is 7, so anything above 5 is a weekend.',
            sheet: [['Date', 'Day no.', 'Weekend?'], ['05/12/2026'], ['07/12/2026']], code: `B2: =WEEKDAY(A2, 2)\nC2: =WEEKDAY(A2, 2)>5\nB3: =WEEKDAY(A3, 2)\nC3: =WEEKDAY(A3, 2)>5` },
          { t: 'learn', h: 'Working days',
            md: '`NETWORKDAYS` counts the working days from one date to another, with both ends included. It leaves out Saturdays and Sundays. A third part can point at a list of bank holidays to leave out as well.',
            sheet: [['Job', 'Start', 'End', 'Days'], ['Kitchen', '02/03/2026', '13/03/2026']], code: `D2: =NETWORKDAYS(B2, C2)` },
          { t: 'choice', q: 'What does `NETWORKDAYS` leave out, unless it’s told about more?',
            opts: ['Saturdays and Sundays', 'Bank holidays', 'The first and last days', 'Every Friday afternoon'], a: 0,
            why: 'Weekends are built in. Bank holidays differ from country to country, so they’re only left out if you list them.' },
          { t: 'blank', q: 'Move a date on by twelve months', code: `=___(B2, 12)`, gaps: ['EDATE'],
            opts: ['EDATE', 'EOMONTH', 'DATE', 'MONTH'],
            why: '`EDATE` moves by whole months. `EOMONTH` would jump to the last day of the month as well.' },
          { t: 'code', q: 'Write the formula for C2: the end of each warranty, 24 months after the date it was bought. It’s copied down to C4.',
            sheet: [['Item', 'Bought', 'Ends'], ['Laptop', '15/01/2026'], ['Phone', '31/08/2026'], ['TV', '02/11/2026']], fill: ['C2', 'C3', 'C4'], starter: `=`,
            hint: '`EDATE(B2, 24)`.',
            sol: `=EDATE(B2, 24)` },
          { t: 'code', q: 'Write the formula for D2: the number of working days each job takes, from its start to its end, counting both. It’s copied down to D3.',
            sheet: [['Job', 'Start', 'End', 'Days'], ['Kitchen', '02/03/2026', '13/03/2026'], ['Bathroom', '16/03/2026', '01/04/2026']], fill: ['D2', 'D3'], starter: `=`,
            hint: '`NETWORKDAYS(B2, C2)`.',
            sol: `=NETWORKDAYS(B2, C2)` }
        ]
      },
      {
        id: 'x5l3', title: 'Dates and numbers as text', blurb: 'TEXT, for labels and sentences',
        steps: [
          { t: 'learn', h: 'Why a joined date goes wrong',
            md: 'Join a date to some words with `&`, and the day count shows through. `TEXT` turns a value into text in a layout you choose, given as a code in double quotes.',
            sheet: [['Invoice', 'Due'], ['INV-104', '30/04/2026'], [], ['Plain'], ['With TEXT']], code: `B4: ="Due "&B2\nB5: ="Due "&TEXT(B2, "d mmmm yyyy")` },
          { t: 'learn', h: 'Codes for dates',
            md: 'In a date code, `d` is the day, `m` the month and `y` the year. Repeating a letter asks for more: `d` gives 5, `dd` gives 05, `ddd` gives Thu and `dddd` gives Thursday. Months work the same way, from `m` to `mmmm`.',
            sheet: [['Date', '05/03/2026'], ['dd/mm/yy'], ['d mmm'], ['dddd'], ['mmmm yyyy']], code: `B2: =TEXT(B1, "dd/mm/yy")\nB3: =TEXT(B1, "d mmm")\nB4: =TEXT(B1, "dddd")\nB5: =TEXT(B1, "mmmm yyyy")` },
          { t: 'choice', q: 'B1 holds 05/03/2026. What does `=TEXT(B1, "mmm yyyy")` show?',
            opts: ['Mar 2026', '03 2026', 'March 2026', '5 Mar'], a: 0,
            why: 'Three letters give the short name of the month. Four would give March in full.' },
          { t: 'learn', h: 'Codes for numbers',
            md: 'For numbers, `0` stands for a digit that’s always shown. `0.00` means two decimal places. `#,##0` puts commas between the thousands, and `0%` shows a share as a percentage.',
            sheet: [['Total', 1234.5], ['Share', 0.256], [], ['Money'], ['Percent']], code: `B4: ="£"&TEXT(B1, "#,##0.00")\nB5: =TEXT(B2, "0%")` },
          { t: 'choice', q: 'What’s the catch with a value made by `TEXT`?',
            opts: ['It’s text, so it can’t be used in sums', 'It’s limited to ten characters', 'It alters the cell it reads from', 'It only works with today’s date'], a: 0,
            why: 'Keep the real number or date in a cell of its own, and use `TEXT` only for the label that people read.' },
          { t: 'blank', q: 'Show the name of the day, such as Monday', code: `=TEXT(B2, "___")`, gaps: ['dddd'],
            opts: ['dddd', 'dd', 'day', 'mmmm'],
            why: 'Four of the letter give the full name. `dd` would give the day of the month as two digits.' },
          { t: 'code', q: 'In B4, build a sentence from the date in B2, in the form Payment due 30 April 2026. Use TEXT for the date.',
            sheet: [['Invoice', 'Due'], ['INV-104', '30/04/2026'], [], ['Message']], cell: 'B4', starter: `=`,
            must: [[/text\s*\(/i, 'Lay the date out with `TEXT(B2, "d mmmm yyyy")`.']],
            hint: '`"Payment due "&TEXT(B2, "d mmmm yyyy")`. Mind the space after due.',
            sol: `="Payment due "&TEXT(B2, "d mmmm yyyy")` },
          { t: 'code', q: 'In B5, show the total from B4 as text, with a pound sign, commas between thousands and two decimal places.',
            sheet: [['Item', 'Cost'], ['Flights', 980], ['Hotel', 1250.5], ['Total', 2230.5], ['As text']], cell: 'B5', starter: `=`,
            must: [[/text\s*\(/i, 'Lay the number out with `TEXT(B4, "#,##0.00")`.']],
            hint: '`"£"&TEXT(B4, "#,##0.00")`.',
            sol: `="£"&TEXT(B4, "#,##0.00")` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'x6', title: 'Bigger questions',
    lessons: [
      {
        id: 'x6l1', title: 'Several tests at once', blurb: 'COUNTIFS, SUMIFS and their relatives',
        steps: [
          { t: 'learn', h: 'Counting with two tests',
            md: '`COUNTIF` asks one question. `COUNTIFS` takes as many pairs as you like, each a range and a test, and counts the rows that pass them all. Here it counts the North sales over 100.',
            sheet: x2with(X2_SALES, [[], ['Big North sales']]), code: `C9: =COUNTIFS(A2:A7, "North", C2:C7, ">100")` },
          { t: 'learn', h: 'Adding up with two tests',
            md: '`SUMIFS` works the same way, with one difference from `SUMIF` that catches everyone: the range to add up comes first, and the pairs follow it.',
            sheet: x2with(X2_SALES, [[], ['Big North total']]), code: `C9: =SUMIFS(C2:C7, A2:A7, "North", C2:C7, ">100")` },
          { t: 'choice', q: 'In `SUMIFS`, which part comes first?',
            opts: ['The range to add up', 'The first test', 'The first range to test', 'The number of tests'], a: 0,
            why: 'In `SUMIF` it comes last, and in `SUMIFS` first. Many people use `SUMIFS` every time, even for one test, so there’s only one order to remember.' },
          { t: 'learn', h: 'Tests that live in cells',
            md: 'A test can be read from a cell. Then the question changes by typing in that cell, and nobody has to edit a formula. This total follows whatever region is in B9.',
            sheet: x2with(X2_SALES, [[], ['Region', 'South'], ['Total']]), code: `B10: =SUMIFS(C2:C7, A2:A7, B9)` },
          { t: 'learn', h: 'Highest, lowest and average',
            md: '`MAXIFS`, `MINIFS` and `AVERAGEIFS` follow the same pattern: the range to work on, then the pairs.',
            sheet: x2with(X2_SALES, [[], ['Region', 'South'], ['Best sale'], ['Average']]), code: `B10: =MAXIFS(C2:C7, A2:A7, B9)\nB11: =AVERAGEIFS(C2:C7, A2:A7, B9)` },
          { t: 'blank', q: 'Count the South sales of 100 or more', code: `=COUNTIFS(A2:A7, "South", C2:C7, "___")`, gaps: ['>=100'],
            opts: ['>=100', '>100', '100', '=>100'],
            why: 'The test goes in double quotes, and “or more” is written `>=`.' },
          { t: 'code', q: 'In B10, add up the sales of the region named in B9, counting only sales of 100 or more.',
            sheet: x2with(X2_SALES, [[], ['Region', 'North'], ['Big sales']]), cell: 'B10', starter: `=`,
            vary: [x2with(X2_SALES, [[], ['Region', 'South'], ['Big sales']]), x2with([['Region', 'Rep', 'Sales'], ['North', 'Ann', 100], ['South', 'Bo', 300], ['North', 'Cy', 99], ['West', 'Di', 150], ['South', 'Eve', 20], ['North', 'Fay', 400]], [[], ['Region', 'North'], ['Big sales']])],
            hint: '`SUMIFS(C2:C7, A2:A7, B9, C2:C7, ">=100")`. The range to add up comes first.',
            sol: `=SUMIFS(C2:C7, A2:A7, B9, C2:C7, ">=100")` },
          { t: 'code', q: 'In B10, find the biggest single sale in the region named in B9.',
            sheet: x2with(X2_SALES, [[], ['Region', 'South'], ['Best sale']]), cell: 'B10', starter: `=`,
            vary: [x2with(X2_SALES, [[], ['Region', 'North'], ['Best sale']])],
            hint: '`MAXIFS(C2:C7, A2:A7, B9)`.',
            sol: `=MAXIFS(C2:C7, A2:A7, B9)` }
        ]
      },
      {
        id: 'x6l2', title: 'INDEX and MATCH', blurb: 'Look anything up, in any direction',
        steps: [
          { t: 'learn', h: 'MATCH finds the position',
            md: '`MATCH` looks for a value in a list, and says where it is: 1 for the first cell, 2 for the second. The 0 at the end asks for an exact match.',
            sheet: [['Item', 'Price', 'Stock'], ['Tea', 3, 40], ['Jam', 2, 12], ['Milk', 1.5, 0], [], ['Find', 'Jam'], ['Position']], code: `B7: =MATCH(B6, A2:A4, 0)` },
          { t: 'learn', h: 'INDEX fetches from a position',
            md: '`INDEX` does the opposite. Give it a range and a position, and it hands back what’s there.',
            sheet: [['Item', 'Price', 'Stock'], ['Tea', 3, 40], ['Jam', 2, 12], ['Milk', 1.5, 0], [], ['Second stock']], code: `B6: =INDEX(C2:C4, 2)` },
          { t: 'learn', h: 'Together, they’re a lookup',
            md: 'Put `MATCH` inside `INDEX`, and the pair finds a value and fetches what goes with it. It does the same job as `XLOOKUP`, works in every version of Excel, and is in a great many workbooks you’ll inherit.',
            sheet: [['Item', 'Price', 'Stock'], ['Tea', 3, 40], ['Jam', 2, 12], ['Milk', 1.5, 0], [], ['Find', 'Tea'], ['Stock']], code: `B7: =INDEX(C2:C4, MATCH(B6, A2:A4, 0))` },
          { t: 'choice', q: 'A2 to A4 hold Tea, Jam and Milk. What does `=MATCH("Milk", A2:A4, 0)` give?',
            opts: ['3', 'Milk', '1.5', 'A4'], a: 0,
            why: '`MATCH` gives a position within the range it searched, counting from 1. It never gives the value itself.' },
          { t: 'learn', h: 'Rows and columns at once',
            md: 'Give `INDEX` a block and two positions, a row and then a column, and it finds the cell where they cross. One `MATCH` finds the row, and another finds the column.',
            sheet: x2with(X2_GRID, [[], ['Item', 'Jam'], ['Month', 'Mar'], ['Sold']]), code: `B8: =INDEX(B2:D4, MATCH(B6, A2:A4, 0), MATCH(B7, B1:D1, 0))` },
          { t: 'choice', q: 'Why does the 0 at the end of `MATCH` matter?',
            opts: ['It asks for an exact match', 'It starts the count from zero', 'It sorts the list first', 'It ignores capital letters'], a: 0,
            why: 'Without it, `MATCH` assumes the list is sorted and settles for the nearest value below. On an unsorted list, that gives wrong answers with no warning.' },
          { t: 'blank', q: 'Find the row, then fetch the price from it', code: `=INDEX(B2:B4, ___(B6, A2:A4, 0))`, gaps: ['MATCH'],
            opts: ['MATCH', 'FIND', 'INDEX', 'ROW'],
            why: '`MATCH` turns the name into a position, and `INDEX` uses the position.' },
          { t: 'code', q: 'In B8, look up how many of the item named in B6 were sold in the month named in B7.',
            sheet: x2with(X2_GRID, [[], ['Item', 'Milk'], ['Month', 'Feb'], ['Sold']]), cell: 'B8', starter: `=`,
            vary: [x2with(X2_GRID, [[], ['Item', 'Tea'], ['Month', 'Jan'], ['Sold']]), x2with(X2_GRID, [[], ['Item', 'Jam'], ['Month', 'Mar'], ['Sold']])],
            must: [[/index\s*\(/i, 'Fetch the cell with `INDEX(B2:D4, row, column)`.'], [/match\s*\([\s\S]*match\s*\(/i, 'Use `MATCH` twice: once down the items in A2:A4, and once across the months in B1:D1.']],
            hint: '`INDEX(B2:D4, MATCH(B6, A2:A4, 0), MATCH(B7, B1:D1, 0))`.',
            sol: `=INDEX(B2:D4, MATCH(B6, A2:A4, 0), MATCH(B7, B1:D1, 0))` }
        ]
      },
      {
        id: 'x6l3', title: 'Build: a project tracker', blurb: 'Three stages, one sheet that chases deadlines', build: true,
        steps: [
          { t: 'learn', h: 'Dates, a decision and a count',
            md: 'This lesson builds a tracker for a small project. It works out the days left on each task, labels each one, and counts what a person still has to do.\n\nToday’s date is typed into B7 here, so that the answers don’t change from day to day. A real tracker would have `=TODAY()` in that cell. It’s built in three stages, and each gives you the sheet with the earlier answers filled in.',
            sheet: X2_TASKS, code: `B7: =DATE(2026, 12, 1)` },
          { t: 'code', q: 'Stage 1. Write the formula for D2: the days from today’s date in B7 to the task’s due date. It’s copied down to D5, so B7 needs pinning.',
            sheet: X2_TASKS, fill: ['D2', 'D3', 'D4', 'D5'], starter: `=`,
            hint: '`C2-$B$7`. The dollar signs keep every row pointing at the same today.',
            sol: `=C2-$B$7` },
          { t: 'code', q: 'Stage 2. Write the formula for E2: Overdue if the days left are below 0, Soon if they’re 14 or fewer, and OK otherwise. It’s copied down to E5.',
            sheet: x2col(X2_TASKS, 3, [9, 32, 81, -16]), fill: ['E2', 'E3', 'E4', 'E5'], starter: `=`,
            vary: [x2col(X2_TASKS, 3, [-1, 0, 14, 15])],
            hint: '`IFS(D2<0, "Overdue", D2<=14, "Soon", TRUE, "OK")`. Two `IF`s, one inside the other, work as well.',
            sol: `=IFS(D2<0, "Overdue", D2<=14, "Soon", TRUE, "OK")` },
          { t: 'code', q: 'Stage 3. In B10, count the tasks that belong to the person named in B9 and aren’t overdue.',
            sheet: x2with(x2col(x2col(X2_TASKS, 3, [9, 32, 81, -16]), 4, ['Soon', 'OK', 'OK', 'Overdue']), [[], ['Who', 'Ann'], ['Still to do']]), cell: 'B10', starter: `=`,
            vary: [x2with(x2col(x2col(X2_TASKS, 3, [9, 32, 81, -16]), 4, ['Soon', 'OK', 'OK', 'Overdue']), [[], ['Who', 'Cy'], ['Still to do']]), x2with(x2col(x2col(X2_TASKS, 3, [-3, 32, 81, -16]), 4, ['Overdue', 'OK', 'OK', 'Overdue']), [[], ['Who', 'Ann'], ['Still to do']])],
            hint: '`COUNTIFS(B2:B5, B9, E2:E5, "<>Overdue")`. `<>` means “not equal to”.',
            sol: `=COUNTIFS(B2:B5, B9, E2:E5, "<>Overdue")`,
            why: 'Dates that do sums, a label chosen by rule and a count with two tests: that’s a working tracker, and nobody has to update it by hand.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'x7', title: 'Formulas that adapt',
    lessons: [
      {
        id: 'x7l1', title: 'UNIQUE and SORT', blurb: 'Lists that write themselves',
        steps: [
          { t: 'learn', h: 'One formula, several cells',
            md: 'Newer versions of Excel have formulas that hand back a whole list. `UNIQUE` gives each different value once. The formula sits in one cell, and its answers spill into the cells below. Change the data, and the list changes with it.',
            sheet: x2col(X2_REG, 3, []).map(function (r, i) { return i ? r : ['Region', 'Sales', '', 'Regions']; }), code: `D2: =UNIQUE(A2:A7)` },
          { t: 'learn', h: 'In order',
            md: '`SORT` puts a list in order. Wrapped round `UNIQUE`, it gives a tidy, sorted list of whatever appears in the column. The `1, -1` here asks for Z to A, as a later card explains.',
            sheet: x2col(X2_REG, 3, []).map(function (r, i) { return i ? r : ['Region', 'Sales', '', 'Regions']; }), code: `D2: =SORT(UNIQUE(A2:A7), 1, -1)` },
          { t: 'choice', q: 'A formula in D2 hands back three values. Where do they appear?',
            opts: ['In D2, D3 and D4', 'All in D2, with commas between', 'In D2, E2 and F2', 'Only the first is kept'], a: 0,
            why: 'A list from a column spills downwards from the cell that holds the formula. Only D2 has anything typed in it.' },
          { t: 'learn', h: 'When something is in the way',
            md: 'A list needs empty cells to spill into. If one of them already holds something, the formula shows `#SPILL!` and waits. Clear the cell, and the list appears.',
            sheet: [['Region', 'Sales', '', 'Regions'], ['North', 120], ['South', 80, '', ''], ['North', 200, '', 'Notes'], ['West', 50], ['South', 150], ['North', 90]], code: `D2: =UNIQUE(A2:A7)` },
          { t: 'learn', h: 'Sorting a whole table',
            md: '`SORT` takes two more parts: which column to sort by, and 1 for smallest first or -1 for largest first. The original rows stay where they are, and a sorted copy spills out beside them.',
            sheet: [['Region', 'Sales', '', 'Region', 'Sales']].concat(X2_REG.slice(1)), code: `D2: =SORT(A2:B7, 2, -1)` },
          { t: 'choice', q: 'In `=SORT(A2:B7, 2, -1)`, what do the 2 and the -1 say?',
            opts: ['Sort by the second column, largest first', 'Sort two rows, and drop the last one', 'Sort twice, the second time in reverse', 'Skip two rows before sorting'], a: 0,
            why: 'The second part picks the column to sort by, and the third picks the direction.' },
          { t: 'learn', h: 'How many different ones?',
            md: 'A list can be handed straight to another function without ever appearing on the sheet. `COUNTA` counts what `UNIQUE` found, which answers “how many different regions are there?” in one cell.',
            sheet: x2with(X2_REG, [[], ['Regions']]), code: `B9: =COUNTA(UNIQUE(A2:A7))` },
          { t: 'code', q: 'In D2, list each rep once, in alphabetical order.',
            sheet: [['Rep', 'Sale', '', 'Reps'], ['Cy', 200], ['Ann', 120], ['Bo', 80], ['Ann', 60], ['Cy', 40], ['Bo', 150]], cell: 'D2', also: ['D3', 'D4'], starter: `=`,
            vary: [[['Rep', 'Sale', '', 'Reps'], ['Zed', 200], ['Kim', 120], ['Kim', 80], ['Abe', 60], ['Zed', 40], ['Abe', 150]]],
            hint: '`SORT(UNIQUE(A2:A7))`.',
            sol: `=SORT(UNIQUE(A2:A7))` },
          { t: 'code', q: 'In D2, show the whole list of reps and sales again, sorted by sale with the biggest first.',
            sheet: [['Rep', 'Sale', '', 'Rep', 'Sale'], ['Cy', 200], ['Ann', 120], ['Bo', 80], ['Di', 60], ['Eve', 40], ['Fay', 150]], cell: 'D2', also: ['E2', 'D3', 'E3', 'D7', 'E7'], starter: `=`,
            hint: '`SORT(A2:B7, 2, -1)`.',
            sol: `=SORT(A2:B7, 2, -1)` }
        ]
      },
      {
        id: 'x7l2', title: 'FILTER', blurb: 'Pull out the rows you want',
        steps: [
          { t: 'learn', h: 'Keep the rows that pass a test',
            md: '`FILTER` takes a range and a test, and hands back the rows where the test is true. The test compares a whole column at once, so it gives a TRUE or a FALSE for every row.',
            sheet: x2with(X2_SALES, [[], ['North only']]), code: `A10: =FILTER(B2:C7, A2:A7="North")` },
          { t: 'learn', h: 'A test from a cell',
            md: 'Read the test from a cell, and the list becomes a small search tool. Type a different region into B9, and the rows below change.',
            sheet: x2with(X2_SALES, [[], ['Region', 'South'], ['Their sales']]), code: `A11: =FILTER(B2:C7, A2:A7=B9)` },
          { t: 'choice', q: 'What does `FILTER` need as its second part?',
            opts: ['A test that’s true or false for each row', 'The number of rows to keep', 'The heading of a column', 'A cell to put the answer in'], a: 0,
            why: 'Something like `A2:A7="North"` produces one TRUE or FALSE for each row, and `FILTER` keeps the TRUE ones.' },
          { t: 'learn', h: 'Two tests',
            md: 'To demand two things at once, put each test in brackets and multiply them. TRUE counts as 1 and FALSE as 0, so the product is 1 only when both are true. A plus sign in place of the star means either will do.',
            sheet: x2with(X2_SALES, [[], ['North, over 100']]), code: `A10: =FILTER(B2:C7, (A2:A7="North")*(C2:C7>100))` },
          { t: 'learn', h: 'When nothing matches',
            md: 'If no row passes, `FILTER` shows `#CALC!`. A third part says what to show in its place.',
            sheet: x2with(X2_SALES, [[], ['Over 500'], ['With a fallback']]), code: `B9: =FILTER(B2:B7, C2:C7>500)\nB10: =FILTER(B2:B7, C2:C7>500, "Nobody")` },
          { t: 'blank', q: 'Keep the rows with sales above 100', code: `=FILTER(A2:C7, C2:C7___100)`, gaps: ['>'],
            opts: ['>', '=', '<', '&'],
            why: 'The test is written the same way as in `IF`: the column, a comparison and a value.' },
          { t: 'code', q: 'In A11, list the rep and the sales for every sale in the region named in B9.',
            sheet: x2with(X2_SALES, [[], ['Region', 'South'], ['Their sales']]), cell: 'A11', also: ['B11', 'A12', 'B12', 'A13'], starter: `=`,
            vary: [x2with(X2_SALES, [[], ['Region', 'North'], ['Their sales']])],
            hint: '`FILTER(B2:C7, A2:A7=B9)`.',
            sol: `=FILTER(B2:C7, A2:A7=B9)` },
          { t: 'code', q: 'In A11, list the reps in the region named in B9 whose sale was 100 or more.',
            sheet: x2with(X2_SALES, [[], ['Region', 'North'], ['Big sellers']]), cell: 'A11', also: ['A12', 'A13'], starter: `=`,
            vary: [x2with(X2_SALES, [[], ['Region', 'South'], ['Big sellers']])],
            hint: '`FILTER(B2:B7, (A2:A7=B9)*(C2:C7>=100))`. Each test has brackets of its own.',
            sol: `=FILTER(B2:B7, (A2:A7=B9)*(C2:C7>=100))` }
        ]
      },
      {
        id: 'x7l3', title: 'When formulas go wrong', blurb: 'Reading error values, and catching them',
        steps: [
          { t: 'learn', h: 'Every error is a message',
            md: 'The codes that start with a hash each mean something particular. `#DIV/0!` is a division by zero or by an empty cell. `#N/A` is a lookup that found nothing. `#VALUE!` is a sum done on text. `#NAME?` is a word Excel doesn’t know, which is often a misspelt function.',
            sheet: [['Tried', 'Result'], ['10 / 0'], ['Look up Eggs'], ['"ten" + 1'], ['SUMM(1, 2)']], code: `B2: =10/0\nB3: =XLOOKUP("Eggs", A2:A5, A2:A5)\nB4: ="ten"+1\nB5: =SUMM(1, 2)` },
          { t: 'choice', q: 'A cell shows `#NAME?`. What’s the likeliest cause?',
            opts: ['A function’s name is misspelt', 'A number was divided by zero', 'A lookup found nothing', 'A column is too narrow'], a: 0,
            why: 'Excel met a word it doesn’t recognise. Text that’s missing its double quotes causes it too.' },
          { t: 'learn', h: 'Catching an error you expect',
            md: '`IFERROR` tries a calculation, and shows something else if it fails. It suits failures you expect, such as a rep with no calls yet.',
            sheet: [['Rep', 'Sales', 'Calls', 'Per call'], ['Ann', 120, 4], ['Bo', 0, 0], ['Cy', 90, 3]], code: `D2: =IFERROR(B2/C2, "No calls")\nD3: =IFERROR(B3/C3, "No calls")\nD4: =IFERROR(B4/C4, "No calls")` },
          { t: 'learn', h: 'Don’t hide what you didn’t expect',
            md: '`IFERROR` catches every kind of error, including the ones caused by a typing mistake in the formula. Wrapped round everything, it turns a workbook’s faults into tidy blanks that nobody notices.\n\nUse it where failure is normal. Where a narrower tool exists, prefer that: the fourth part of `XLOOKUP` only handles “not found”.' },
          { t: 'choice', q: 'Why is wrapping every formula in `IFERROR` a bad habit?',
            opts: ['It hides real mistakes as well as expected ones', 'It makes every number show as text', 'It stops a formula from being copied', 'It only works in the newest Excel'], a: 0,
            why: 'An error value is useful: it says where to look. A blank cell that should have held a total says nothing.' },
          { t: 'learn', h: 'Errors travel',
            md: 'A formula that reads an error becomes an error. One `#DIV/0!` in a column makes its `SUM` fail, and then everything that reads the sum. When a sheet fills with errors, look for the first one, and fix that.',
            sheet: [['Rep', 'Per call'], ['Ann', 30], ['Bo'], ['Cy', 30], ['Total']], code: `B3: =0/0\nB5: =SUM(B2:B4)` },
          { t: 'blank', q: 'Show 0 if the division fails', code: `=___(B2/C2, 0)`, gaps: ['IFERROR'],
            opts: ['IFERROR', 'IF', 'ISERROR', 'ERROR'],
            why: '`IFERROR` takes the calculation, and then what to show if it goes wrong.' },
          { t: 'code', q: 'Write the formula for D2: the sales divided by the calls, or the words No calls where that can’t be worked out. It’s copied down to D4.',
            sheet: [['Rep', 'Sales', 'Calls', 'Per call'], ['Ann', 120, 4], ['Bo', 0, 0], ['Cy', 90, 3]], fill: ['D2', 'D3', 'D4'], starter: `=`,
            vary: [[['Rep', 'Sales', 'Calls', 'Per call'], ['Ann', 50, 0], ['Bo', 80, 2], ['Cy', 0, 0]]],
            hint: '`IFERROR(B2/C2, "No calls")`.',
            sol: `=IFERROR(B2/C2, "No calls")` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'x8', title: 'Presenting data',
    lessons: [
      {
        id: 'x8l1', title: 'Names and tables', blurb: 'Formulas you can read',
        steps: [
          { t: 'learn', h: 'Give a cell a name',
            md: 'A cell can be given a name. Click the cell, type the name into the Name Box at the left of the formula bar, and press Enter. Formulas can then use the name in place of the reference, and say what they mean.',
            sheet: [['VAT rate', 0.2], [], ['Item', 'Net', 'VAT'], ['Desk', 100], ['Lamp', 30]], names: { Rate: 'B1' }, code: `C4: =B4*Rate\nC5: =B5*Rate` },
          { t: 'learn', h: 'A name doesn’t move',
            md: 'A name always means the same cell, wherever the formula is copied. It does the job of the dollar signs in `$B$1`, and it’s easier to read.\n\nA name can cover a range too. With B4 to B5 named Prices, `=SUM(Prices)` adds them up.',
            sheet: [['VAT rate', 0.2], [], ['Item', 'Net'], ['Desk', 100], ['Lamp', 30], ['Total']], names: { Prices: 'B4:B5' }, code: `B6: =SUM(Prices)` },
          { t: 'choice', q: 'C4 holds `=B4*Rate`, and it’s copied down one row. What does C5 hold?',
            opts: ['`=B5*Rate`', '`=B5*Rate2`', '`=B4*Rate`', '`=B5*B2`'], a: 0,
            why: 'The ordinary reference moves down a row. The name stays put, as a pinned reference would.' },
          { t: 'learn', h: 'Tables',
            md: 'Click anywhere in a list and press Ctrl and T, and Excel turns it into a table. The headings gain filter buttons. A row typed underneath joins the table by itself. A formula typed in one row fills the whole column.\n\nFormulas can use the table’s own names: `=SUM(Sales[Amount])` adds up the Amount column of the table called Sales, however long it grows. Loop’s practice sheet doesn’t have tables, so try that one in Excel itself.' },
          { t: 'choice', q: 'A SUM and a chart both read from a table. A new row is typed underneath it. What happens?',
            opts: ['Both include the new row straight away', 'Neither changes until the ranges are edited', 'The SUM updates, and the chart doesn’t', 'The new row is refused'], a: 0,
            why: 'A table grows to take in the row, and everything that refers to the table follows. That’s the main reason to use one.' },
          { t: 'choice', q: 'What does `=SUM(Orders[Total])` add up?',
            opts: ['The Total column of the table called Orders', 'A cell named Orders, plus a cell named Total', 'Every number on the sheet called Orders', 'The row of totals under any table'], a: 0,
            why: 'The table’s name comes first, and the column’s heading goes in square brackets.' },
          { t: 'code', q: 'B1 has been given the name Rate. Write the formula for C4: the saving on each item, which is its price times the rate. It’s copied down to C6.',
            sheet: [['Discount', 0.15], [], ['Item', 'Price', 'Saving'], ['Desk', 200], ['Lamp', 40], ['Rug', 90]], names: { Rate: 'B1' }, fill: ['C4', 'C5', 'C6'], starter: `=`,
            must: [[/\brate\b/i, 'Use the name: `Rate`.']],
            hint: '`B4*Rate`. No dollar signs are needed, because a name never moves.',
            sol: `=B4*Rate` }
        ]
      },
      {
        id: 'x8l2', title: 'PivotTables, charts and colour', blurb: 'Summaries and pictures without formulas',
        steps: [
          { t: 'learn', h: 'A summary by dragging',
            md: 'A PivotTable summarises a long list without a single formula. Choose Insert, then PivotTable, and drag the column headings into four boxes. Whatever goes in Rows becomes the labels down the side, Columns go across the top, and Values are the numbers being added up.\n\nRegion in Rows and Sales in Values gives a total for each region in about five seconds.' },
          { t: 'choice', q: 'A list has 5,000 sales, each with a Region, a Rep and an Amount. You want the total for each region. What goes where?',
            opts: ['Region in Rows, Amount in Values', 'Amount in Rows, Region in Values', 'Region in Filters, Rep in Rows', 'Rep in Columns, Region in Columns'], a: 0,
            why: 'The thing you’re grouping by labels the rows, and the thing you’re adding up goes in Values.' },
          { t: 'learn', h: 'A snapshot, not a live view',
            md: 'A PivotTable is worked out when it’s made, and doesn’t notice later changes to the data. Right-click it and choose Refresh. If the source is a table, new rows are picked up when you do.\n\nMicrosoft is trying out an Auto Refresh setting with its Microsoft 365 Insiders, for data in the same workbook.' },
          { t: 'choice', q: 'New sales are added to the list, and the PivotTable’s totals stay the same. Why?',
            opts: ['It needs refreshing', 'PivotTables can’t take new rows', 'The workbook has to be saved first', 'Its totals were typed in by hand'], a: 0,
            why: 'Forgetting to refresh is a common PivotTable mistake. Formulas update by themselves, and PivotTables usually wait to be asked.' },
          { t: 'learn', h: 'The same summary, by formula',
            md: 'A `UNIQUE` list with a `SUMIFS` beside it gives the same totals, and updates the moment the data changes. A PivotTable is quicker for exploring. Formulas suit a report with a fixed layout.',
            sheet: [['Region', 'Sales', '', 'Region', 'Total']].concat(X2_REG.slice(1)), code: `D2: =UNIQUE(A2:A7)\nE2: =SUMIFS(B2:B7, A2:A7, D2)\nE3: =SUMIFS(B2:B7, A2:A7, D3)\nE4: =SUMIFS(B2:B7, A2:A7, D4)` },
          { t: 'learn', h: 'Choosing a chart',
            md: 'Pick the chart by the question. Columns or bars compare separate things, such as regions. A line shows change over time. A pie shows the parts of one whole, and only works with a few slices.\n\nWhatever the kind, give it a title that says what it shows, and start the scale of a column chart at zero, so that the heights compare fairly.' },
          { t: 'choice', q: 'Which chart suits monthly sales over three years?',
            opts: ['A line chart', 'A pie chart', 'A doughnut chart', 'A single stacked bar'], a: 0,
            why: 'Thirty-six points in time order are a trend, and a line shows a trend at a glance. A pie with thirty-six slices shows nothing.' },
          { t: 'learn', h: 'Colour by rule',
            md: 'Conditional formatting colours cells according to their values. It’s on the Home tab, with ready-made rules such as “above average”. You can also write a rule as a formula that gives TRUE for the cells to colour.\n\nThe rule is written for the first cell, and Excel copies it to the rest, so the dollar signs matter as much as they do when filling down.',
            sheet: [['Rep', 'Sale', 'Colour it?'], ['Ann', 120], ['Bo', 80], ['Cy', 200]], code: `C2: =B2>=100\nC3: =B3>=100\nC4: =B4>=100` },
          { t: 'code', q: 'Write the rule for C2: TRUE when the sale in B2 is above the average of all the sales in B2 to B7. It’s copied down to C7, so pin the range.',
            sheet: [['Rep', 'Sale', 'Colour it?'], ['Ann', 120], ['Bo', 80], ['Cy', 200], ['Di', 50], ['Eve', 150], ['Fay', 90]], fill: ['C2', 'C3', 'C4', 'C5', 'C6', 'C7'], starter: `=`,
            hint: '`B2>AVERAGE($B$2:$B$7)`. B2 moves down the rows, and the range stays where it is.',
            sol: `=B2>AVERAGE($B$2:$B$7)` }
        ]
      },
      {
        id: 'x8l3', title: 'Build: a sales summary', blurb: 'Three stages, from a raw list to one sentence', build: true,
        steps: [
          { t: 'learn', h: 'From a list to an answer',
            md: 'Someone hands you a list of sales and asks which region did best. This lesson builds the summary that answers it, and keeps answering it as the list changes.\n\nIt’s built in three stages. Each stage gives you the sheet with the earlier answers filled in.',
            sheet: [['Region', 'Sales', '', 'Region', 'Total']].concat(X2_REG.slice(1)), code: `D2: =UNIQUE(A2:A7)` },
          { t: 'code', q: 'Stage 1. In D2, list each region once, in alphabetical order.',
            sheet: [['Region', 'Sales', '', 'Region', 'Total']].concat(X2_REG.slice(1)), cell: 'D2', also: ['D3', 'D4'], starter: `=`,
            vary: [[['Region', 'Sales', '', 'Region', 'Total'], ['West', 120], ['East', 80], ['West', 200], ['Mid', 50], ['East', 150], ['Mid', 90]]],
            hint: '`SORT(UNIQUE(A2:A7))`.',
            sol: `=SORT(UNIQUE(A2:A7))` },
          { t: 'code', q: 'Stage 2. Write the formula for E2: the total sales of the region in D2. It’s copied down to E4, so pin the two ranges.',
            sheet: [['Region', 'Sales', '', 'Region', 'Total'], ['North', 120, '', 'North'], ['South', 80, '', 'South'], ['North', 200, '', 'West'], ['West', 50], ['South', 150], ['North', 90]], fill: ['E2', 'E3', 'E4'], starter: `=`,
            hint: '`SUMIFS($B$2:$B$7, $A$2:$A$7, D2)`. Only D2 should move when it’s copied.',
            sol: `=SUMIFS($B$2:$B$7, $A$2:$A$7, D2)` },
          { t: 'code', q: 'Stage 3. In B9, write a sentence that names the best region and its total, in the form Best: North with 410.',
            sheet: [['Region', 'Sales', '', 'Region', 'Total'], ['North', 120, '', 'North', 410], ['South', 80, '', 'South', 230], ['North', 200, '', 'West', 50], ['West', 50], ['South', 150], ['North', 90], [], ['Summary']], cell: 'B9', starter: `=`,
            vary: [[['Region', 'Sales', '', 'Region', 'Total'], ['North', 20, '', 'North', 110], ['South', 280, '', 'South', 430], ['North', 0, '', 'West', 650], ['West', 650], ['South', 150], ['North', 90], [], ['Summary']]],
            hint: 'The biggest total is `MAX(E2:E4)`. Its region is `INDEX(D2:D4, MATCH(MAX(E2:E4), E2:E4, 0))`. Join the pieces with `&`: `"Best: "&` the region `&" with "&` the total.',
            sol: `="Best: "&INDEX(D2:D4, MATCH(MAX(E2:E4), E2:E4, 0))&" with "&MAX(E2:E4)`,
            why: 'That completes Level 2. A list that builds itself, totals that follow it and a sentence anyone can read: this is how a spreadsheet stops being a table of numbers and starts answering questions.' }
        ]
      }
    ]
  }
);
