/* SQL Server, Level 2 (units 5 to 8): CTEs and window functions, transactions and error handling, views and indexes, procedures in depth.
   The practice server gained OUTPUT parameters, @@TRANCOUNT, views in batches, CREATE INDEX with INCLUDE and a simplified SHOWPLAN for this level. */
var T2_DB = COURSE_SQL.setup +
  "CREATE TABLE credit (id INTEGER PRIMARY KEY, customer TEXT, balance INTEGER NOT NULL CHECK (balance >= 0));" +
  "INSERT INTO credit VALUES (1,'Asha',50),(2,'Ben',20),(3,'Cleo',0);";
var T2_P1 = `CREATE PROCEDURE Transfer\n  @from INT, @to INT, @amount INT\nAS\nBEGIN\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + @amount WHERE id = @to;\n  UPDATE credit SET balance = balance - @amount WHERE id = @from;\n  COMMIT;\nEND;\nGO\n\nEXEC Transfer 1, 2, 30;`;
var T2_P2 = `CREATE PROCEDURE Transfer\n  @from INT, @to INT, @amount INT\nAS\nBEGIN\n  BEGIN TRY\n    BEGIN TRANSACTION;\n    UPDATE credit SET balance = balance + @amount WHERE id = @to;\n    UPDATE credit SET balance = balance - @amount WHERE id = @from;\n    COMMIT;\n  END TRY\n  BEGIN CATCH\n    IF @@TRANCOUNT > 0 ROLLBACK;\n    PRINT 'Transfer failed';\n  END CATCH\nEND;\nGO\n\nEXEC Transfer 1, 2, 30;\nEXEC Transfer 2, 3, 500;`;
var T2_P3 = `CREATE PROCEDURE Transfer\n  @from INT, @to INT, @amount INT\nAS\nBEGIN\n  IF @amount <= 0\n  BEGIN\n    PRINT 'Amount must be positive';\n    RETURN;\n  END\n  IF NOT EXISTS (SELECT 1 FROM credit WHERE id = @from)\n    OR NOT EXISTS (SELECT 1 FROM credit WHERE id = @to)\n  BEGIN\n    PRINT 'No such customer';\n    RETURN;\n  END\n  BEGIN TRY\n    BEGIN TRANSACTION;\n    UPDATE credit SET balance = balance + @amount WHERE id = @to;\n    UPDATE credit SET balance = balance - @amount WHERE id = @from;\n    COMMIT;\n  END TRY\n  BEGIN CATCH\n    IF @@TRANCOUNT > 0 ROLLBACK;\n    PRINT 'Transfer failed';\n  END CATCH\nEND;\nGO\n\nEXEC Transfer 1, 2, 30;\nEXEC Transfer 2, 3, 500;`;
var T2_M1 = `CREATE PROCEDURE MonthReport\n  @month INT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  SELECT g.title, SUM(s.copies) AS copies\n  FROM sales s\n  JOIN games g ON g.id = s.game_id\n  WHERE MONTH(s.sold_on) = @month\n  GROUP BY g.title\n  ORDER BY copies DESC, g.title;\nEND;\nGO\n\nEXEC MonthReport 3;`;
var T2_M2 = `CREATE PROCEDURE MonthReport\n  @month INT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  SELECT g.title, SUM(s.copies) AS copies,\n    RANK() OVER (ORDER BY SUM(s.copies) DESC) AS rnk\n  FROM sales s\n  JOIN games g ON g.id = s.game_id\n  WHERE MONTH(s.sold_on) = @month\n  GROUP BY g.title\n  ORDER BY copies DESC, g.title;\nEND;\nGO\n\nEXEC MonthReport 3;`;
var T2_M3 = `CREATE PROCEDURE MonthReport\n  @month INT = 3\nAS\nBEGIN\n  SET NOCOUNT ON;\n  IF NOT EXISTS (SELECT 1 FROM sales WHERE MONTH(sold_on) = @month)\n  BEGIN\n    PRINT 'No sales that month';\n    RETURN;\n  END\n  SELECT g.title, SUM(s.copies) AS copies,\n    RANK() OVER (ORDER BY SUM(s.copies) DESC) AS rnk\n  FROM sales s\n  JOIN games g ON g.id = s.game_id\n  WHERE MONTH(s.sold_on) = @month\n  GROUP BY g.title\n  ORDER BY copies DESC, g.title;\nEND;\nGO\n\nEXEC MonthReport;\nEXEC MonthReport 2;\nEXEC MonthReport 7;`;
COURSE_TSQL.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 't5', title: 'Queries in layers',
    lessons: [
      {
        id: 't5l1', title: 'Common table expressions', blurb: 'Name a query, then build on it',
        steps: [
          { t: 'learn', h: 'A query with a name',
            md: 'A common table expression, or CTE, gives a query a name so that the next query can use it like a table. It starts with `WITH`, and lasts for that one statement only.\n\nHere the CTE adds up each game’s sales, and the main query joins the totals to the titles.',
            code: `WITH sold AS (\n  SELECT game_id, SUM(copies) AS copies\n  FROM sales\n  GROUP BY game_id\n)\nSELECT g.title, s.copies\nFROM sold s\nJOIN games g ON g.id = s.game_id\nORDER BY s.copies DESC, g.title;` },
          { t: 'choice', q: 'How long does a CTE last?',
            opts: ['For the one statement that follows it', 'Until the connection is closed', 'Until it’s dropped', 'For ever, like a table'], a: 0,
            why: 'It’s part of a single statement. The next statement in the script can’t see it.' },
          { t: 'learn', h: 'One after another',
            md: 'Several CTEs can be chained with commas, and each can use the ones before it. A long query becomes a series of small, named steps that read from top to bottom.',
            code: `WITH sold AS (\n  SELECT game_id, SUM(copies) AS copies\n  FROM sales\n  GROUP BY game_id\n),\nbest AS (\n  SELECT MAX(copies) AS top_copies FROM sold\n)\nSELECT g.title, s.copies\nFROM sold s\nJOIN games g ON g.id = s.game_id\nJOIN best b ON b.top_copies = s.copies\nORDER BY g.title;` },
          { t: 'learn', h: 'The semicolon before WITH',
            md: 'SQL Server uses the word `WITH` for other things too, so the statement before a CTE must end in a semicolon. That’s why scripts found online often begin a CTE with `;WITH`. Ending every statement with a semicolon is the tidier habit.' },
          { t: 'blank', q: 'Start a CTE', code: `___ cheap AS (\n  SELECT title, price FROM games WHERE price < 15\n)\nSELECT title FROM cheap ORDER BY price;`, gaps: ['WITH'],
            opts: ['WITH', 'AS', 'DECLARE', 'CREATE'],
            why: '`WITH`, then the name, then `AS` and the query in brackets.' },
          { t: 'choice', q: 'When is a temporary table a better choice than a CTE?',
            opts: ['When several statements need the same result', 'When the query has a GROUP BY', 'When the result has more than one column', 'When the query joins two tables'], a: 0,
            why: 'A CTE vanishes after one statement. A temporary table stays until the session ends, so a script can fill it once and use it many times.' },
          { t: 'code', q: 'Write a CTE called per_genre that holds each genre with its average price, in a column called avg_price. Then show the genres whose average is above 15, dearest first.', starter: ``,
            must: [[/\bwith\s+\[?per_genre\]?\s+as\b/i, 'Start with `WITH per_genre AS (`.']],
            hint: 'Inside the brackets: `SELECT genre, AVG(price) AS avg_price FROM games GROUP BY genre`. Then `SELECT genre, avg_price FROM per_genre WHERE avg_price > 15 ORDER BY avg_price DESC;`.',
            sol: `WITH per_genre AS (\n  SELECT genre, AVG(price) AS avg_price\n  FROM games\n  GROUP BY genre\n)\nSELECT genre, avg_price\nFROM per_genre\nWHERE avg_price > 15\nORDER BY avg_price DESC;` }
        ]
      },
      {
        id: 't5l2', title: 'Ranking rows', blurb: 'Number rows without collapsing them',
        steps: [
          { t: 'learn', h: 'A calculation across rows',
            md: '`GROUP BY` squashes many rows into one. A window function looks across rows too, but every row stays. `ROW_NUMBER()` numbers them, and `OVER` says in what order.',
            code: `SELECT title, price,\n  ROW_NUMBER() OVER (ORDER BY price DESC) AS place\nFROM games;` },
          { t: 'learn', h: 'Starting again for each group',
            md: '`PARTITION BY` splits the rows into groups, and the numbering starts again in each one.',
            code: `SELECT genre, title, price,\n  ROW_NUMBER() OVER (\n    PARTITION BY genre ORDER BY price DESC\n  ) AS place\nFROM games;` },
          { t: 'choice', q: 'In `OVER (PARTITION BY genre ORDER BY price DESC)`, what does `PARTITION BY genre` do?',
            opts: ['Starts the numbering again for each genre', 'Removes all but one row for each genre', 'Sorts the final result by genre', 'Hides the genre column'], a: 0,
            why: 'Each genre becomes a separate window. No rows are removed, which is the difference from `GROUP BY`.' },
          { t: 'learn', h: 'Ties',
            md: 'Two games came out in 2001. `ROW_NUMBER` would number them 4 and 5 in no particular order. `RANK` gives both the same place and then skips one. `DENSE_RANK` gives both the same place and doesn’t skip.',
            code: `SELECT title, year,\n  RANK() OVER (ORDER BY year) AS rnk,\n  DENSE_RANK() OVER (ORDER BY year) AS dense\nFROM games;` },
          { t: 'choice', q: 'Two games tie for second place. What does `RANK()` give the game after them?',
            opts: ['4', '3', '2', '5'], a: 0,
            why: 'Places 2 and 3 are both used up by the tie. `DENSE_RANK()` would give 3.' },
          { t: 'learn', h: 'The top one in each group',
            md: 'A window function can’t be used in `WHERE`, because it’s worked out after the filtering. So the numbering goes in a CTE, and the outer query keeps the rows numbered 1. This is one of the most useful patterns in T-SQL.',
            code: `WITH ranked AS (\n  SELECT genre, title, price,\n    ROW_NUMBER() OVER (\n      PARTITION BY genre ORDER BY price DESC\n    ) AS rn\n  FROM games\n)\nSELECT genre, title, price\nFROM ranked\nWHERE rn = 1;` },
          { t: 'blank', q: 'Number the games from oldest to newest', code: `SELECT title, year,\n  ROW_NUMBER() ___ (ORDER BY year) AS n\nFROM games;`, gaps: ['OVER'],
            opts: ['OVER', 'BY', 'ON', 'FOR'],
            why: '`OVER` turns a function into a window function, and its brackets describe the window.' },
          { t: 'code', q: 'Show the cheapest game in each genre: genre, title and price, in genre order.', starter: ``,
            must: [[/\b(row_number|rank|dense_rank)\s*\(\s*\)\s*over\b/i, 'Number the games in each genre with `ROW_NUMBER() OVER (PARTITION BY genre ORDER BY price)`.']],
            hint: 'Put `ROW_NUMBER() OVER (PARTITION BY genre ORDER BY price) AS rn` in a CTE, then select from it `WHERE rn = 1 ORDER BY genre`.',
            sol: `WITH ranked AS (\n  SELECT genre, title, price,\n    ROW_NUMBER() OVER (PARTITION BY genre ORDER BY price) AS rn\n  FROM games\n)\nSELECT genre, title, price\nFROM ranked\nWHERE rn = 1\nORDER BY genre;` }
        ]
      },
      {
        id: 't5l3', title: 'Running totals and neighbours', blurb: 'Totals so far, shares, and the row before',
        steps: [
          { t: 'learn', h: 'A total that grows',
            md: 'Give `SUM` an `OVER` with an `ORDER BY`, and it adds up everything from the first row to the current one. That’s a running total.',
            code: `SELECT sold_on, copies,\n  SUM(copies) OVER (ORDER BY sold_on) AS running\nFROM sales\nORDER BY sold_on;` },
          { t: 'choice', q: 'What does the `ORDER BY` inside `OVER` do to `SUM`?',
            opts: ['Makes it add up only as far as the current row', 'Sorts the final result', 'Makes it skip rows that repeat', 'Nothing: it’s there for neatness'], a: 0,
            why: 'With an order, “so far” has a meaning. Without one, the window is every row.' },
          { t: 'learn', h: 'A share of the whole',
            md: 'An empty `OVER ()` means every row. So `SUM(price) OVER ()` puts the grand total on each row, where it can be used to work out a percentage. The `100.0` makes the division keep its decimals.',
            code: `SELECT title, price,\n  CAST(100.0 * price / SUM(price) OVER ()\n    AS DECIMAL(5,1)) AS pct\nFROM games\nORDER BY price DESC;` },
          { t: 'learn', h: 'The row before',
            md: '`LAG` fetches a value from the previous row, in the order you give. `LEAD` does the same for the next row. They’re how a report shows the change since last time.',
            code: `SELECT sold_on, copies,\n  LAG(copies) OVER (ORDER BY sold_on) AS previous\nFROM sales\nORDER BY sold_on;` },
          { t: 'choice', q: 'What does `LAG` give for the very first row?',
            opts: ['NULL', '0', 'The row’s own value', 'An error'], a: 0,
            why: 'There’s no row before the first, so there’s no value. `LAG(copies, 1, 0)` would give 0 in its place.' },
          { t: 'blank', q: 'Put each game’s total copies on every one of its sales', code: `SELECT game_id, sold_on, copies,\n  SUM(copies) OVER (___ BY game_id) AS game_total\nFROM sales\nORDER BY game_id, sold_on;`, gaps: ['PARTITION'],
            opts: ['PARTITION', 'GROUP', 'ORDER', 'SPLIT'],
            why: '`PARTITION BY` makes a window for each game. `GROUP BY` isn’t allowed inside `OVER`.' },
          { t: 'code', q: 'Show each sale’s sold_on and copies, with a running total of copies in a column called running, in date order.', starter: ``,
            hint: '`SELECT sold_on, copies, SUM(copies) OVER (ORDER BY sold_on) AS running FROM sales ORDER BY sold_on;`.',
            sol: `SELECT sold_on, copies,\n  SUM(copies) OVER (ORDER BY sold_on) AS running\nFROM sales\nORDER BY sold_on;` },
          { t: 'code', q: 'Show each sale’s sold_on and copies, and how many more copies it was than the sale before, in a column called change. Use LAG, and put the rows in date order.', starter: ``,
            must: [[/\blag\s*\(/i, 'Fetch the previous sale’s copies with `LAG(copies) OVER (ORDER BY sold_on)`.']],
            hint: '`SELECT sold_on, copies, copies - LAG(copies) OVER (ORDER BY sold_on) AS change FROM sales ORDER BY sold_on;`.',
            sol: `SELECT sold_on, copies,\n  copies - LAG(copies) OVER (ORDER BY sold_on) AS change\nFROM sales\nORDER BY sold_on;` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 't6', title: 'Changing data safely',
    lessons: [
      {
        id: 't6l1', title: 'Transactions', blurb: 'All of it, or none of it',
        steps: [
          { t: 'learn', h: 'Two statements that belong together',
            md: 'The shop keeps store credit for its customers in a table called credit. Moving 30 from Asha to Ben takes two updates. If the second failed after the first had run, 30 would have vanished.\n\nA transaction makes them one unit. Nothing is final until `COMMIT`.',
            setup: T2_DB,
            code: `BEGIN TRANSACTION;\nUPDATE credit SET balance = balance - 30 WHERE id = 1;\nUPDATE credit SET balance = balance + 30 WHERE id = 2;\nCOMMIT;\n\nSELECT customer, balance FROM credit;` },
          { t: 'learn', h: 'Changing your mind',
            md: '`ROLLBACK` undoes everything since the transaction began, as though it had never run. It’s also the safest way to try a risky statement: begin, run it, look at the result, and roll back.',
            setup: T2_DB,
            code: `BEGIN TRANSACTION;\nDELETE FROM credit;\nSELECT COUNT(*) AS during FROM credit;\nROLLBACK;\n\nSELECT COUNT(*) AS afterwards FROM credit;` },
          { t: 'choice', q: 'A script runs BEGIN TRANSACTION, then two updates, then ROLLBACK. What has changed in the database?',
            opts: ['Nothing', 'Only the first update', 'Only the second update', 'Both updates'], a: 0,
            why: 'A transaction is all or nothing. Rolling back discards every change made inside it.' },
          { t: 'learn', h: 'Open transactions hold things up',
            md: 'Until a transaction ends, the rows it changed are locked, and on SQL Server’s usual settings other people’s queries on them wait. `@@TRANCOUNT` says how many transactions this session has open.\n\nIn SSMS, running `BEGIN TRANSACTION` and an update, and then walking away, can freeze an application for everyone else.',
            setup: T2_DB,
            code: `BEGIN TRANSACTION;\nPRINT @@TRANCOUNT;\nCOMMIT;\nPRINT @@TRANCOUNT;` },
          { t: 'choice', q: 'You run BEGIN TRANSACTION and an UPDATE in SSMS, then go to lunch without committing. What happens to colleagues who need those rows?',
            opts: ['Their queries wait until you commit or roll back', 'They see your changes straight away', 'Their queries fail at once with an error', 'Your update is cancelled after a minute'], a: 0,
            why: 'The locks stay until the transaction ends. Keep transactions short, and never leave one open while you think.' },
          { t: 'blank', q: 'Make the changes permanent', code: `BEGIN TRANSACTION;\nUPDATE games SET price = price + 1 WHERE genre = 'Racing';\n___;\n\nSELECT title, price FROM games WHERE genre = 'Racing';`, gaps: ['COMMIT'],
            opts: ['COMMIT', 'ROLLBACK', 'END', 'SAVE'],
            why: '`COMMIT` keeps the work. `ROLLBACK` would throw it away.' },
          { t: 'code', q: 'Move 20 of credit from Ben, who is id 2, to Cleo, who is id 3, inside one transaction, and commit it. Then show every customer and balance.', starter: ``,
            setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, the balances should be',
            must: [[/begin\s+tran(saction)?\b/i, 'Start with `BEGIN TRANSACTION;`.'], [/\bcommit\b/i, 'Finish the transaction with `COMMIT;`.']],
            hint: '`BEGIN TRANSACTION;`, then `UPDATE credit SET balance = balance - 20 WHERE id = 2;`, the matching `+ 20` for id 3, then `COMMIT;` and the `SELECT`.',
            sol: `BEGIN TRANSACTION;\nUPDATE credit SET balance = balance - 20 WHERE id = 2;\nUPDATE credit SET balance = balance + 20 WHERE id = 3;\nCOMMIT;\n\nSELECT customer, balance FROM credit;` }
        ]
      },
      {
        id: 't6l2', title: 'When something fails', blurb: 'TRY, CATCH and rolling back',
        steps: [
          { t: 'learn', h: 'Half a transfer',
            md: 'The credit table has a rule: a balance can’t go below zero. Ben has 20. Sending 40 from Ben to Cleo fails on the second update, after the first has already paid Cleo.\n\nThe result is 40 of credit that came from nowhere.',
            setup: T2_DB,
            code: `BEGIN TRY\n  UPDATE credit SET balance = balance + 40 WHERE id = 3;\n  UPDATE credit SET balance = balance - 40 WHERE id = 2;\nEND TRY\nBEGIN CATCH\n  PRINT ERROR_MESSAGE();\nEND CATCH\n\nSELECT customer, balance FROM credit;` },
          { t: 'learn', h: 'The standard pattern',
            md: 'Put the transaction inside `TRY`. If every statement works, it commits. If anything fails, control jumps to `CATCH`, which rolls the whole thing back.\n\nThe `IF @@TRANCOUNT > 0` is there because the failure may have come before the transaction began.',
            setup: T2_DB,
            code: `BEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + 40 WHERE id = 3;\n  UPDATE credit SET balance = balance - 40 WHERE id = 2;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  PRINT 'Transfer failed: nothing was changed';\nEND CATCH\n\nSELECT customer, balance FROM credit;` },
          { t: 'choice', q: 'Why does the CATCH block test `@@TRANCOUNT > 0` before `ROLLBACK`?',
            opts: ['With no transaction open, ROLLBACK is itself an error', 'ROLLBACK only works on the second attempt', 'It makes the rollback faster', 'It commits the statements that worked'], a: 0,
            why: 'An error can happen before `BEGIN TRANSACTION` is reached. Rolling back nothing would raise a second error from inside the handler.' },
          { t: 'learn', h: 'Raising your own errors',
            md: '`THROW` raises an error on purpose. Give it a number of 50000 or more, a message and a state, which is usually 1. On its own inside a `CATCH` block, `THROW;` passes the original error on, so that whoever called the code finds out.',
            setup: T2_DB,
            code: `BEGIN TRY\n  IF NOT EXISTS (SELECT 1 FROM credit WHERE id = 9)\n    THROW 50001, 'No such customer', 1;\nEND TRY\nBEGIN CATCH\n  PRINT 'Caught: ' + ERROR_MESSAGE();\nEND CATCH` },
          { t: 'choice', q: 'Inside a CATCH block, what does `THROW;` on its own do?',
            opts: ['Passes the original error on to the caller', 'Clears the error and carries on', 'Rolls back the transaction', 'Runs the TRY block again'], a: 0,
            why: 'A handler that swallows every error hides faults. Tidy up, then let the caller know.' },
          { t: 'learn', h: 'One more safety catch',
            md: 'Some errors leave a transaction open but unusable. `SET XACT_ABORT ON;` tells SQL Server to roll back the whole transaction on any run-time error, without being asked. Many teams put it at the top of every procedure that changes data, next to `SET NOCOUNT ON;`.' },
          { t: 'fix', q: 'Asha, who is id 1, is sending 80 to Ben, who is id 2, and she has only 50. As written, Ben is paid and then the script fails. Wrap the two updates in the standard pattern, so that the failure rolls everything back and prints Transfer failed.',
            starter: `UPDATE credit SET balance = balance + 80 WHERE id = 2;\nUPDATE credit SET balance = balance - 80 WHERE id = 1;\n`,
            setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, the balances should be untouched',
            must: [[/begin\s+try\b[\s\S]*begin\s+tran[\s\S]*update[\s\S]*update[\s\S]*commit[\s\S]*end\s+try\b/i, 'Inside `BEGIN TRY` and `END TRY`, put `BEGIN TRANSACTION;`, the two updates, and `COMMIT;`.'], [/begin\s+catch\b[\s\S]*rollback[\s\S]*end\s+catch\b/i, 'In the `CATCH` block, roll back: `IF @@TRANCOUNT > 0 ROLLBACK;`.'], [/print\s+N?'transfer failed'/i, 'In the `CATCH` block, add `PRINT \'Transfer failed\';`.']],
            hint: '`BEGIN TRY`, `BEGIN TRANSACTION;`, the two updates, `COMMIT;`, `END TRY`. Then `BEGIN CATCH`, `IF @@TRANCOUNT > 0 ROLLBACK;`, `PRINT \'Transfer failed\';`, `END CATCH`.',
            sol: `BEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + 80 WHERE id = 2;\n  UPDATE credit SET balance = balance - 80 WHERE id = 1;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  PRINT 'Transfer failed';\nEND CATCH` }
        ]
      },
      {
        id: 't6l3', title: 'Build: a safe transfer', blurb: 'Three stages, one procedure you could trust with money', build: true,
        steps: [
          { t: 'learn', h: 'Money moves through procedures',
            md: 'Real systems don’t let applications update balances directly. They call a procedure, which holds every rule in one place. This build writes one for store credit.\n\nIt’s built in three stages, and your script carries over from each stage to the next.',
            setup: T2_DB, code: `SELECT id, customer, balance FROM credit;` },
          { t: 'code', q: 'Stage 1. Create a procedure called Transfer that takes @from, @to and @amount, all INT, and moves that much credit from one customer to the other inside a transaction. Then run it to move 30 from customer 1 to customer 2.', starter: ``,
            setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, the balances should be',
            must: [[/create\s+(or\s+alter\s+)?proc(edure)?\s+(\[?dbo\]?\s*\.\s*)?\[?transfer\]?/i, 'Start with `CREATE PROCEDURE Transfer`.'], [/begin\s+tran/i, 'Do the two updates inside `BEGIN TRANSACTION;` and `COMMIT;`.']],
            hint: 'The parameters are `@from INT, @to INT, @amount INT`. In the body: `BEGIN TRANSACTION;`, add `@amount` to the balance `WHERE id = @to`, take it from `WHERE id = @from`, then `COMMIT;`. After `GO`, `EXEC Transfer 1, 2, 30;`.',
            sol: T2_P1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the safety net. Put the transaction in TRY, and in CATCH roll back and print Transfer failed. Then add a second run, moving 500 from customer 2 to customer 3, which must fail and change nothing.',
            starter: T2_P1 + `\n`, setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, the balances should be',
            must: [[/begin\s+try\b[\s\S]*begin\s+tran[\s\S]*commit[\s\S]*end\s+try\b/i, 'Put `BEGIN TRANSACTION` to `COMMIT` between `BEGIN TRY` and `END TRY`.'], [/begin\s+catch\b[\s\S]*rollback[\s\S]*end\s+catch\b/i, 'In `BEGIN CATCH`, roll back with `IF @@TRANCOUNT > 0 ROLLBACK;`.'], [/exec(ute)?\s+(\[?dbo\]?\s*\.\s*)?\[?transfer\]?\s+2\s*,\s*3\s*,\s*500/i, 'Add `EXEC Transfer 2, 3, 500;` at the end.']],
            hint: 'Inside the procedure: `BEGIN TRY`, the transaction, `END TRY`, then `BEGIN CATCH`, `IF @@TRANCOUNT > 0 ROLLBACK;`, `PRINT \'Transfer failed\';`, `END CATCH`. At the end of the script, `EXEC Transfer 2, 3, 500;`.',
            sol: T2_P2 },
          { t: 'code', carry: true, q: 'Stage 3. Check the request before touching anything. If @amount is zero or less, print Amount must be positive and return. If either customer doesn’t exist, print No such customer and return.',
            starter: T2_P2 + `\n`, setup: T2_DB, goalNote: 'Loop then tries a negative amount and a missing customer. The balances should stay at',
            verify: `EXEC Transfer 1, 2, -10; EXEC Transfer 1, 99, 5; EXEC Transfer 99, 3, 5; SELECT customer, balance FROM credit;`,
            must: [[/print\s+N?'amount must be positive'/i, 'For a bad amount, `PRINT \'Amount must be positive\';` and then `RETURN;`.'], [/print\s+N?'no such customer'/i, 'For a missing customer, `PRINT \'No such customer\';` and then `RETURN;`.']],
            hint: 'At the top of the body: `IF @amount <= 0`, then a `BEGIN … END` holding the `PRINT` and `RETURN;`. Then `IF NOT EXISTS (SELECT 1 FROM credit WHERE id = @from) OR NOT EXISTS (SELECT 1 FROM credit WHERE id = @to)` with its own `BEGIN … END`.',
            sol: T2_P3,
            why: 'Check the input, do the work in a transaction, and undo it all if anything fails. Every procedure that moves money or stock follows this shape.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 't7', title: 'Views and speed',
    lessons: [
      {
        id: 't7l1', title: 'Views', blurb: 'A saved query that behaves like a table',
        steps: [
          { t: 'learn', h: 'Save a query under a name',
            md: 'A view is a query stored in the database under a name. After that, it can be selected from like a table.\n\n`CREATE VIEW` has to be alone in its batch, so there’s a `GO` on a line of its own after it. `GO` tells SSMS to send what’s above it to the server before carrying on.',
            code: `CREATE VIEW puzzle_games AS\nSELECT title, year, price\nFROM games\nWHERE genre = 'Puzzle';\nGO\n\nSELECT title, price FROM puzzle_games ORDER BY price;` },
          { t: 'choice', q: 'What does a view store?',
            opts: ['The query, which is run afresh each time', 'A copy of the rows, taken when it was made', 'A copy of the rows, refreshed every night', 'Only the names of the columns'], a: 0,
            why: 'A view holds no data of its own. Change the games table, and the view shows the change at once.' },
          { t: 'learn', h: 'Hide a join for good',
            md: 'Views earn their keep when the query behind them is awkward. This one joins games to their sales once, so that every report afterwards can ask a simple question.',
            code: `CREATE VIEW game_sales AS\nSELECT g.title, g.genre, SUM(s.copies) AS copies\nFROM games g\nJOIN sales s ON s.game_id = g.id\nGROUP BY g.title, g.genre;\nGO\n\nSELECT title, copies\nFROM game_sales\nWHERE genre = 'Racing';` },
          { t: 'learn', h: 'Two more reasons',
            md: 'A view can leave columns out, so people can be given the view without seeing salaries or balances. And a view is a stable front: the tables behind it can be reorganised, and reports that use the view carry on working.\n\n`CREATE OR ALTER VIEW` replaces a view’s query without dropping it first.' },
          { t: 'choice', q: 'A colleague should be able to see customers’ names, but not their balances. What’s the tidy way?',
            opts: ['A view of the permitted columns, with access to the view alone', 'A second copy of the table without the balances', 'Asking them not to look at that column', 'Renaming the balance column'], a: 0,
            why: 'A copy goes stale the moment the real table changes. A view is always current, and permissions can be set on it separately.' },
          { t: 'blank', q: 'Save this query as a view', code: `CREATE ___ dear_games AS\nSELECT title, price FROM games WHERE price >= 20;\nGO\n\nSELECT * FROM dear_games;`, gaps: ['VIEW'],
            opts: ['VIEW', 'TABLE', 'QUERY', 'PROCEDURE'],
            why: '`CREATE VIEW`, the name, `AS`, and the query.' },
          { t: 'code', q: 'Create a view called old_games that holds the title and year of every game from before 2000. Then select everything from it, oldest first.', starter: ``,
            must: [[/create\s+(or\s+alter\s+)?view\s+(\[?dbo\]?\s*\.\s*)?\[?old_games\]?/i, 'Start with `CREATE VIEW old_games AS`.']],
            hint: '`CREATE VIEW old_games AS SELECT title, year FROM games WHERE year < 2000;`, then `GO` on a line of its own, then `SELECT * FROM old_games ORDER BY year;`.',
            sol: `CREATE VIEW old_games AS\nSELECT title, year\nFROM games\nWHERE year < 2000;\nGO\n\nSELECT * FROM old_games ORDER BY year;` }
        ]
      },
      {
        id: 't7l2', title: 'Indexes', blurb: 'Why some queries are instant',
        steps: [
          { t: 'learn', h: 'Reading every row',
            md: 'To find the Puzzle games, the server has nothing to go on, so it reads the whole table. That’s a scan. On eight rows it doesn’t matter. On eighty million it can be the difference between an instant and a minute.\n\n`SET SHOWPLAN_TEXT ON` asks for the plan in place of the rows. This practice server shows a simplified one. In SSMS, Ctrl and L draws it as a diagram.',
            code: `SET SHOWPLAN_TEXT ON;\nGO\nSELECT title FROM games WHERE genre = 'Puzzle';` },
          { t: 'learn', h: 'The index you already have',
            md: 'A table’s primary key comes with an index: the rows are stored in key order, so a row can be found by its id in a few steps. That’s a seek. This one is called the clustered index, because it is the table itself, in order.',
            code: `SET SHOWPLAN_TEXT ON;\nGO\nSELECT title FROM games WHERE id = 3;` },
          { t: 'choice', q: 'A table has ten million rows, and no index on its email column. What must `WHERE email = \'jo@example.com\'` do?',
            opts: ['Read every row, checking each email', 'Jump straight to the right row', 'Fail with an error', 'Return a guess, and check it later'], a: 0,
            why: 'With no index on the column there’s no short cut. This is one of the commonest reasons for a slow query.' },
          { t: 'learn', h: 'An index of your own',
            md: '`CREATE INDEX` builds a sorted list of one column’s values, each with a pointer back to its row, much like the index of a book. The plan changes to a seek on the index, and then a key lookup to fetch the title from the table.',
            code: `CREATE INDEX ix_games_genre ON games (genre);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT title FROM games WHERE genre = 'Puzzle';` },
          { t: 'learn', h: 'Saving the second trip',
            md: '`INCLUDE` stores extra columns in the index, so that a query needing only those never touches the table. An index that holds everything a query asks for is called a covering index. The key lookup has gone from the plan.',
            code: `CREATE INDEX ix_games_genre ON games (genre)\n  INCLUDE (title);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT title FROM games WHERE genre = 'Puzzle';` },
          { t: 'choice', q: 'If indexes make queries faster, why not index every column?',
            opts: ['Every change to the table has to update every index', 'A table is limited to two indexes of any kind', 'Indexes only work on columns that hold numbers', 'Each index makes every SELECT a little slower'], a: 0,
            why: 'Each index is one more thing to write to, and it takes space. Index the columns that queries filter and join on, and leave the rest.' },
          { t: 'blank', q: 'Build an index on the column that reports filter by', code: `CREATE ___ ix_sales_date ON sales (sold_on);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT copies FROM sales WHERE sold_on = '2024-02-14';`, gaps: ['INDEX'],
            opts: ['INDEX', 'KEY', 'SORT', 'VIEW'],
            why: '`CREATE INDEX`, its name, `ON`, the table, and the column in brackets.' },
          { t: 'code', q: 'Sales are often looked up by game. Above the lines that are here, create an index called ix_sales_game on the game_id column of sales, so that the plan changes from a scan to a seek.',
            starter: `\n\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT sold_on FROM sales WHERE game_id = 6;`,
            hint: 'At the top: `CREATE INDEX ix_sales_game ON sales (game_id);`, then `GO` on a line of its own.',
            sol: `CREATE INDEX ix_sales_game ON sales (game_id);\nGO\n\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT sold_on FROM sales WHERE game_id = 6;` }
        ]
      },
      {
        id: 't7l3', title: 'Queries an index can use', blurb: 'Small habits that keep queries fast',
        steps: [
          { t: 'learn', h: 'A function hides the column',
            md: 'There’s an index on sold_on here, and the first query can’t use it properly. Wrapping the column in `YEAR( )` means the server has to work the function out for every row before it can compare. The second query asks for a range of the column itself, and gets a seek.',
            code: `CREATE INDEX ix_sales_date ON sales (sold_on)\n  INCLUDE (copies);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT copies FROM sales\nWHERE YEAR(sold_on) = 2024;\n\nSELECT copies FROM sales\nWHERE sold_on >= '2024-01-01'\n  AND sold_on < '2025-01-01';` },
          { t: 'choice', q: 'Which filter can seek on an index over sold_on?',
            opts: ['`sold_on >= \'2024-02-01\' AND sold_on < \'2024-03-01\'`', '`MONTH(sold_on) = 2`', '`DATENAME(month, sold_on) = \'February\'`', '`YEAR(sold_on) = 2024`'], a: 0,
            why: 'Leave the column bare on one side of the comparison, and put the work on the other side. The usual word for a filter like that is sargable.' },
          { t: 'learn', h: 'Other ways to lose the index',
            md: 'Arithmetic on the column does the same damage: write `price > 20`, not `price * 2 > 40`. So does a pattern that starts with a wildcard: `LIKE \'Iron%\'` can seek, and `LIKE \'%Tide\'` can’t, for the same reason a phone book is no help if you only know how a surname ends.\n\nComparing a text column with a number makes the server convert every row, which is the same problem in disguise.' },
          { t: 'choice', q: 'Which filter can seek on an index over title?',
            opts: ['`title LIKE \'Iron%\'`', '`title LIKE \'%Tide\'`', '`LEN(title) = 9`', '`UPPER(title) = \'IRON TIDE\'`'], a: 0,
            why: 'The index is sorted by the start of the title, so a known beginning can be looked up. The others have to examine every title.' },
          { t: 'learn', h: 'Ask for the columns you need',
            md: '`SELECT *` fetches every column, so a covering index can’t help, and more data crosses the network than anyone reads. It also breaks reports when a column is added. In anything that’s kept, name the columns.\n\nTo measure a real query in SSMS, run `SET STATISTICS IO ON;` first. The Messages tab then reports “logical reads”: the number of pages the server had to read. Fewer is better.' },
          { t: 'spot', q: 'There’s an index on genre. Which line stops this query from seeking on it?',
            code: `SELECT title, price\nFROM games\nWHERE UPPER(genre) = 'PUZZLE'\nORDER BY price;`, a: 3,
            why: '`UPPER(genre)` has to be worked out for every row. SQL Server’s usual settings ignore case anyway, so `genre = \'Puzzle\'` finds the same rows.' },
          { t: 'fix', q: 'This report on March 2024 reads every row, because of how its WHERE is written. Rewrite the WHERE as a range on sold_on, so that the plan shows a seek.',
            starter: `CREATE INDEX ix_sales_date ON sales (sold_on);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT sold_on, copies\nFROM sales\nWHERE MONTH(sold_on) = 3;`,
            must: [[/2024-03-01/, 'Start the range at the first day of the month: `sold_on >= \'2024-03-01\'`.']],
            mustNot: [[/month\s*\(/i, 'Take `MONTH( )` off the column, and compare sold_on with two dates.']],
            hint: '`WHERE sold_on >= \'2024-03-01\' AND sold_on < \'2024-04-01\';`.',
            sol: `CREATE INDEX ix_sales_date ON sales (sold_on);\nGO\nSET SHOWPLAN_TEXT ON;\nGO\nSELECT sold_on, copies\nFROM sales\nWHERE sold_on >= '2024-03-01'\n  AND sold_on < '2024-04-01';` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 't8', title: 'Procedures in depth',
    lessons: [
      {
        id: 't8l1', title: 'Parameters that do more', blurb: 'Defaults, OUTPUT and counting rows',
        steps: [
          { t: 'learn', h: 'Default values',
            md: 'A parameter can have a default, written after an equals sign. Callers may then leave it out. Naming a parameter in the call, as in `@max = 8`, makes long calls readable.',
            code: `CREATE PROCEDURE CheapGames\n  @max INT = 15\nAS\nBEGIN\n  SET NOCOUNT ON;\n  SELECT title, price FROM games\n  WHERE price <= @max ORDER BY price;\nEND;\nGO\n\nEXEC CheapGames;\nEXEC CheapGames @max = 8;` },
          { t: 'learn', h: 'Handing a value back',
            md: 'A parameter marked `OUTPUT` carries a value back to the caller. The caller passes a variable, and says `OUTPUT` as well. It’s how one procedure hands a single answer to another.',
            code: `CREATE PROCEDURE CountGenre\n  @genre NVARCHAR(50), @n INT OUTPUT\nAS\nBEGIN\n  SELECT @n = COUNT(*) FROM games\n  WHERE genre = @genre;\nEND;\nGO\n\nDECLARE @count INT;\nEXEC CountGenre 'Puzzle', @count OUTPUT;\nPRINT CONCAT('Puzzle games: ', @count);` },
          { t: 'choice', q: 'What must the caller write to receive an OUTPUT parameter’s value?',
            opts: ['A variable, followed by the word OUTPUT', 'The word RETURN', 'A SELECT after the EXEC', 'Nothing: it arrives automatically'], a: 0,
            why: 'Both sides have to say `OUTPUT`. Leave it off the call, and the variable keeps its old value with no error at all.' },
          { t: 'learn', h: 'Quiet procedures',
            md: 'By default, every statement reports how many rows it touched. Those messages confuse some programs that call procedures, and cost a little time. `SET NOCOUNT ON;` as the first line switches them off, and nearly every production procedure starts with it.' },
          { t: 'learn', h: 'Did anything happen?',
            md: '`@@ROWCOUNT` holds the number of rows the last statement touched. Read it straight away, because the next statement overwrites it. It’s the simplest way to notice an update that matched nothing.',
            code: `UPDATE games SET price = 5 WHERE id = 99;\nIF @@ROWCOUNT = 0\n  PRINT 'No game has that id';` },
          { t: 'choice', q: 'Straight after an UPDATE, @@ROWCOUNT is 0. What does that mean?',
            opts: ['No row matched the WHERE', 'The update failed with an error', 'The table is empty', 'The transaction was rolled back'], a: 0,
            why: 'An update that matches nothing isn’t an error. If it should have matched, the procedure has to check, and say so.' },
          { t: 'blank', q: 'Let the procedure hand a total back', code: `CREATE PROCEDURE TotalCopies\n  @game INT, @total INT ___\nAS\nBEGIN\n  SELECT @total = SUM(copies) FROM sales\n  WHERE game_id = @game;\nEND;\nGO\n\nDECLARE @t INT;\nEXEC TotalCopies 6, @t OUTPUT;\nPRINT @t;`, gaps: ['OUTPUT'],
            opts: ['OUTPUT', 'RETURN', 'BACK', 'AS'],
            why: '`OUTPUT` after the type, in the procedure. `OUTPUT` after the variable, in the call.' },
          { t: 'code', q: 'Create a procedure called GenreTotal that takes @genre NVARCHAR(50), and hands back the total price of that genre’s games through an OUTPUT parameter called @total, an INT. Then call it for Puzzle, and print the result.', starter: ``,
            must: [[/@total\s+int\s+out(put)?\b/i, 'Declare the second parameter as `@total INT OUTPUT`.'], [/exec(ute)?\s[\s\S]*\bout(put)?\b/i, 'In the call, pass a variable followed by `OUTPUT`.']],
            hint: 'In the body: `SELECT @total = SUM(price) FROM games WHERE genre = @genre;`. After `GO`: `DECLARE @t INT;`, `EXEC GenreTotal \'Puzzle\', @t OUTPUT;`, `PRINT @t;`.',
            sol: `CREATE PROCEDURE GenreTotal\n  @genre NVARCHAR(50), @total INT OUTPUT\nAS\nBEGIN\n  SELECT @total = SUM(price) FROM games\n  WHERE genre = @genre;\nEND;\nGO\n\nDECLARE @t INT;\nEXEC GenreTotal 'Puzzle', @t OUTPUT;\nPRINT @t;` }
        ]
      },
      {
        id: 't8l2', title: 'Thinking in sets', blurb: 'One statement where a loop would do',
        steps: [
          { t: 'learn', h: 'The whole set at once',
            md: 'Level 1 taught `WHILE`, and it’s tempting to loop over rows and change them one at a time. SQL Server is built to do the opposite: say what should happen to all the rows, in one statement, and let the server work out how.',
            code: `UPDATE games SET price = price + 1\nWHERE genre = 'Puzzle';\n\nSELECT title, price FROM games\nWHERE genre = 'Puzzle';` },
          { t: 'choice', q: 'Why is one UPDATE over 10,000 rows better than a loop of 10,000 single-row UPDATEs?',
            opts: ['The server plans and records one statement, not ten thousand', 'Loops aren’t allowed inside a stored procedure', 'A loop stops by itself after the first 1,000 rows', 'A single UPDATE isn’t written to the transaction log'], a: 0,
            why: 'Each statement has a fixed cost. Row by row, that cost is paid ten thousand times, and it can be a hundred times slower.' },
          { t: 'learn', h: 'A different change for different rows',
            md: 'The usual reason for reaching for a loop is “it depends on the row”. `CASE` handles that inside a single statement.',
            code: `UPDATE games\nSET price = CASE\n  WHEN year < 2000 THEN price - 2\n  ELSE price + 2\nEND;\n\nSELECT title, year, price FROM games ORDER BY year;` },
          { t: 'learn', h: 'Many rows in',
            md: '`INSERT` can take its rows from a query. This adds a sale for every Racing game in one go.',
            code: `INSERT INTO sales (game_id, sold_on, copies)\nSELECT id, '2024-04-01', 1\nFROM games\nWHERE genre = 'Racing';\n\nSELECT game_id, sold_on, copies FROM sales\nWHERE sold_on = '2024-04-01';` },
          { t: 'learn', h: 'Update it, or insert it',
            md: 'Often a row should be updated if it exists, and inserted if it doesn’t. People call that an upsert. The plain pattern is an `IF EXISTS` with an `ELSE`.\n\nSQL Server also has a `MERGE` statement that does both at once. It has enough pitfalls that many teams prefer the plain pattern.',
            code: `IF EXISTS (SELECT 1 FROM sales\n           WHERE game_id = 8 AND sold_on = '2024-04-02')\n  UPDATE sales SET copies = copies + 1\n  WHERE game_id = 8 AND sold_on = '2024-04-02';\nELSE\n  INSERT INTO sales (game_id, sold_on, copies)\n  VALUES (8, '2024-04-02', 1);\n\nSELECT game_id, sold_on, copies FROM sales\nWHERE game_id = 8;` },
          { t: 'choice', q: 'What is an “upsert”?',
            opts: ['Update the row if it’s there, and insert it if it isn’t', 'Insert the same row twice, in case one is lost', 'Update every row in a table with one statement', 'Undo the last insert, and then repeat it'], a: 0,
            why: 'The word is “update” and “insert” run together. It keeps one row for each key, however many times it runs.' },
          { t: 'code', q: 'In a single UPDATE, put the price of every game from before 2000 up by 2, and every other game down by 1. Then show title and price, in id order.', starter: ``,
            verify: `SELECT title, price FROM games ORDER BY id;`, goalNote: 'Afterwards, the prices should be',
            must: [[/\bcase\b[\s\S]*\bend\b/i, 'Choose the change for each row with `CASE WHEN year < 2000 THEN … ELSE … END`.']],
            mustNot: [[/\bwhile\b/i, 'No loop is needed: one `UPDATE` reaches every row.'], [/update[\s\S]*update/i, 'Do it in a single `UPDATE`, with `CASE` choosing the change.']],
            hint: '`UPDATE games SET price = CASE WHEN year < 2000 THEN price + 2 ELSE price - 1 END;`, then the `SELECT`.',
            sol: `UPDATE games\nSET price = CASE\n  WHEN year < 2000 THEN price + 2\n  ELSE price - 1\nEND;\n\nSELECT title, price FROM games ORDER BY id;` },
          { t: 'code', q: 'Record 2 more copies of game 5 sold on 2024-03-30 as an upsert: if there’s a sale of that game on that date, add 2 to its copies, and otherwise insert one. Then show the sold_on and copies of game 5’s sales.', starter: ``,
            verify: `SELECT sold_on, copies FROM sales WHERE game_id = 5 ORDER BY sold_on;`, goalNote: 'Afterwards, the sales of game 5 should be',
            must: [[/if\s+exists\s*\(/i, 'Test first with `IF EXISTS (SELECT 1 FROM sales WHERE …)`.'], [/\belse\b[\s\S]*\binsert\b/i, 'After the `UPDATE`, add an `ELSE` with the `INSERT` for when there’s no such row.']],
            hint: '`IF EXISTS (SELECT 1 FROM sales WHERE game_id = 5 AND sold_on = \'2024-03-30\')`, then the `UPDATE … SET copies = copies + 2` with the same WHERE, then `ELSE` and an `INSERT INTO sales (game_id, sold_on, copies) VALUES (5, \'2024-03-30\', 2);`.',
            sol: `IF EXISTS (SELECT 1 FROM sales\n           WHERE game_id = 5 AND sold_on = '2024-03-30')\n  UPDATE sales SET copies = copies + 2\n  WHERE game_id = 5 AND sold_on = '2024-03-30';\nELSE\n  INSERT INTO sales (game_id, sold_on, copies)\n  VALUES (5, '2024-03-30', 2);\n\nSELECT sold_on, copies FROM sales\nWHERE game_id = 5 ORDER BY sold_on;` }
        ]
      },
      {
        id: 't8l3', title: 'Build: a monthly report', blurb: 'Three stages, one procedure a manager could run', build: true,
        steps: [
          { t: 'learn', h: 'A report on demand',
            md: 'Someone asks for the same figures every month. The answer is a procedure: they run one line, and the query, the ranking and the checks are all inside.\n\nIt’s built in three stages, and your script carries over from each stage to the next.',
            code: `SELECT sold_on, game_id, copies FROM sales\nWHERE MONTH(sold_on) = 3;` },
          { t: 'code', q: 'Stage 1. Create a procedure called MonthReport that takes @month, an INT. It shows each game sold in that month with its total copies, as title and copies, biggest first, and by title where copies are equal. Start its body with SET NOCOUNT ON. Then run it for month 3.', starter: ``,
            must: [[/create\s+(or\s+alter\s+)?proc(edure)?\s+(\[?dbo\]?\s*\.\s*)?\[?monthreport\]?/i, 'Start with `CREATE PROCEDURE MonthReport`.']],
            hint: 'Join sales to games, filter with `WHERE MONTH(s.sold_on) = @month`, `GROUP BY g.title`, and `ORDER BY copies DESC, g.title`. After `GO`, `EXEC MonthReport 3;`.',
            sol: T2_M1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a third column called rnk, which ranks the games by their total copies, biggest first, using RANK.',
            starter: T2_M1 + `\n`,
            must: [[/\brank\s*\(\s*\)\s*over\b/i, 'Add `RANK() OVER (ORDER BY SUM(s.copies) DESC) AS rnk` to the SELECT.']],
            hint: 'A window function can sit on top of a `GROUP BY`. After the copies column, add `RANK() OVER (ORDER BY SUM(s.copies) DESC) AS rnk`.',
            sol: T2_M2 },
          { t: 'code', carry: true, q: 'Stage 3. Make it dependable. Give @month a default of 3. If there are no sales in the month asked for, print No sales that month and return. Then run it three times: with no argument, for month 2, and for month 7.',
            starter: T2_M2 + `\n`,
            must: [[/@month\s+int\s*=\s*3\b/i, 'Give the parameter its default: `@month INT = 3`.']],
            hint: 'After `SET NOCOUNT ON;`: `IF NOT EXISTS (SELECT 1 FROM sales WHERE MONTH(sold_on) = @month)`, then a `BEGIN … END` holding the `PRINT` and `RETURN;`. At the end: `EXEC MonthReport;`, `EXEC MonthReport 2;` and `EXEC MonthReport 7;`.',
            sol: T2_M3,
            why: 'That completes Level 2. A default, a check, a join, a grouping and a window function, all behind one short line that anyone can run. That’s what most of the T-SQL in a working business looks like.' }
        ]
      }
    ]
  }
);
