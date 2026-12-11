/* SQL Server, Level 5, Expert (units 17 to 20): transactions in depth (XACT_ABORT, XACT_STATE, savepoints, other sessions), trees with
   recursive CTEs (the T-SQL way, MAXRECURSION, loops in the data, GENERATE_SERIES), windows further (frames, ROWS and RANGE, LAST_VALUE,
   gaps and islands, totals of totals) and keeping history with system-versioned temporal tables, ending in the course's last build.
   The practice server gained XACT_ABORT and XACT_STATE(), named transactions and savepoints, SQL Server's own rules and limits for
   recursive CTEs, GENERATE_SERIES, REPLICATE, SQL Server's RANGE rule, temporal tables with FOR SYSTEM_TIME, and a practice clock that
   WAITFOR DELAY moves on. */
var T5_STAFF = COURSE_SQL.setup + "CREATE TABLE staff (id INT PRIMARY KEY, name VARCHAR(30), job VARCHAR(30), boss_id INT);" +
  "INSERT INTO staff VALUES (1,'Maya','Director',NULL),(2,'Omar','Sales lead',1),(3,'Lena','Studio lead',1),(4,'Priya','Sales',2)," +
  "(5,'Tom','Sales',2),(6,'Ivo','Developer',3),(7,'Zoe','Developer',3),(8,'Finn','Tester',7);";
var T5_LOOP = T5_STAFF + "UPDATE staff SET boss_id = 8 WHERE id = 3;";     // someone typed Finn as Lena's boss, and Finn works under her
var T5_PARTS = COURSE_SQL.setup + "CREATE TABLE parts (id INT PRIMARY KEY, name VARCHAR(30), cost INT);" +
  "INSERT INTO parts VALUES (1,'Bike',NULL),(2,'Frame',120),(3,'Wheel',NULL),(4,'Rim',30),(5,'Spoke',1),(6,'Tyre',25),(7,'Brakes',40),(8,'Bolt',1);" +
  "CREATE TABLE bom (parent_id INT, part_id INT, qty INT);" +
  "INSERT INTO bom VALUES (1,2,1),(1,3,2),(1,7,1),(1,8,6),(3,4,1),(3,5,32),(3,6,1),(3,8,2);";
var T5_TAKINGS = COURSE_SQL.setup + "CREATE TABLE takings (sold_on DATE, shop VARCHAR(10), amount INT);" +
  "INSERT INTO takings VALUES ('2024-03-01','North',30),('2024-03-01','South',20),('2024-03-02','North',25),('2024-03-03','North',40)," +
  "('2024-03-03','South',30),('2024-03-04','South',35),('2024-03-05','North',15),('2024-03-05','South',15),('2024-03-07','North',50)," +
  "('2024-03-08','North',45),('2024-03-08','South',40);";
var T5_BASKET = COURSE_SQL.setup + "CREATE TABLE stock (game_id INT PRIMARY KEY, on_hand INT NOT NULL, CONSTRAINT ck_on_hand CHECK (on_hand >= 0));" +
  "INSERT INTO stock VALUES (1,5),(3,2),(4,1),(6,3);" +
  "CREATE TABLE basket_lines (basket INT, line INT, game_id INT, qty INT);" +
  "INSERT INTO basket_lines VALUES (1,1,1,2),(1,2,6,1),(2,1,3,1),(2,2,4,2),(2,3,1,1),(3,1,4,5),(3,2,3,9);" +
  "CREATE TABLE picked (basket INT, line INT, game_id INT, qty INT);";
var T5_PICKED = `SELECT p.basket, p.line, p.game_id, s.on_hand\nFROM picked p\nJOIN stock s ON s.game_id = p.game_id\nORDER BY p.basket, p.line;`;

/* Unit 17: one transfer, written several ways */
var T5_SEND = `  UPDATE credit SET balance = balance + 80\n  WHERE id = 2;\n  UPDATE credit SET balance = balance - 80\n  WHERE id = 1;\n`;

/* Unit 17's build: each stage's model answer is the next stage's starting script */
var T5_PB1 = `CREATE PROCEDURE PickBasket
  @basket INT
AS
BEGIN
  SET NOCOUNT ON;
  DECLARE @line INT = 1, @last INT,
    @game INT, @qty INT;
  SELECT @last = MAX(line)
  FROM basket_lines WHERE basket = @basket;
  BEGIN TRANSACTION;
  WHILE @line <= @last
  BEGIN
    SELECT @game = game_id, @qty = qty
    FROM basket_lines
    WHERE basket = @basket AND line = @line;
    UPDATE stock
    SET on_hand = on_hand - @qty
    WHERE game_id = @game;
    INSERT INTO picked
    VALUES (@basket, @line, @game, @qty);
    SET @line += 1;
  END;
  COMMIT;
END;
GO

EXEC PickBasket 1;`;
var T5_PB2 = T5_PB1.replace(`    UPDATE stock
    SET on_hand = on_hand - @qty
    WHERE game_id = @game;
    INSERT INTO picked
    VALUES (@basket, @line, @game, @qty);
`, `    SAVE TRANSACTION line_start;
    BEGIN TRY
      UPDATE stock
      SET on_hand = on_hand - @qty
      WHERE game_id = @game;
      INSERT INTO picked
      VALUES (@basket, @line, @game, @qty);
    END TRY
    BEGIN CATCH
      IF XACT_STATE() = 1
        ROLLBACK TRANSACTION line_start;
      PRINT 'Line '
        + CAST(@line AS VARCHAR(5))
        + ' skipped';
    END CATCH;
`) + `\nEXEC PickBasket 2;`;
var T5_PB3 = T5_PB2.replace(`    @game INT, @qty INT;`, `    @game INT, @qty INT, @done INT = 0;`)
  .replace(`      VALUES (@basket, @line, @game, @qty);
    END TRY`, `      VALUES (@basket, @line, @game, @qty);
      SET @done += 1;
    END TRY`)
  .replace(`  END;
  COMMIT;
END;`, `  END;
  IF @done = 0
  BEGIN
    ROLLBACK;
    PRINT 'Nothing picked';
  END
  ELSE
  BEGIN
    COMMIT;
    PRINT CAST(@done AS VARCHAR(5)) + ' of '
      + CAST(@last AS VARCHAR(5)) + ' picked';
  END;
END;`) + `\nEXEC PickBasket 3;\n\n` + T5_PICKED;

/* Unit 18 */
var T5_ORG = `WITH org AS (
  SELECT id, name, 0 AS lvl
  FROM staff
  WHERE boss_id IS NULL
  UNION ALL
  SELECT s.id, s.name, o.lvl + 1
  FROM staff s
  JOIN org o ON s.boss_id = o.id
)
`;
var T5_TEAM = `WITH team AS (
  SELECT id, name, 0 AS lvl
  FROM staff WHERE id = 3
  UNION ALL
  SELECT s.id, s.name, t.lvl + 1
  FROM staff s
  JOIN team t ON s.boss_id = t.id
)
SELECT name, lvl FROM team
ORDER BY lvl, name;`;
var T5_YEAR = `WITH days AS (
  SELECT CAST('2024-01-01' AS DATE) AS d
  UNION ALL
  SELECT DATEADD(day, 1, d)
  FROM days
  WHERE d < '2024-12-31'
)
SELECT COUNT(*) AS days_in_2024
FROM days`;
var T5_B1 = `WITH tree AS (
  SELECT id, name, 0 AS lvl
  FROM parts
  WHERE id = 1
  UNION ALL
  SELECT p.id, p.name, t.lvl + 1
  FROM tree t
  JOIN bom b ON b.parent_id = t.id
  JOIN parts p ON p.id = b.part_id
)
SELECT name, lvl FROM tree
ORDER BY lvl, name;`;
var T5_TREE2 = `WITH tree AS (
  SELECT id, name, 0 AS lvl, 1 AS qty
  FROM parts
  WHERE id = 1
  UNION ALL
  SELECT p.id, p.name, t.lvl + 1,
    t.qty * b.qty
  FROM tree t
  JOIN bom b ON b.parent_id = t.id
  JOIN parts p ON p.id = b.part_id
)
`;
var T5_LEAF = `WHERE NOT EXISTS (
  SELECT 1 FROM bom
  WHERE bom.parent_id = tree.id
)`;
var T5_B2 = T5_TREE2 + `SELECT name, SUM(qty) AS needed
FROM tree
` + T5_LEAF + `
GROUP BY name
ORDER BY name;`;
var T5_B3 = T5_TREE2 + `SELECT
  SUM(tree.qty * p.cost) AS bike_cost,
  10 * SUM(tree.qty * p.cost) AS ten_bikes
FROM tree
JOIN parts p ON p.id = tree.id
` + T5_LEAF + `;`;

/* Unit 19's build */
var T5_D1 = `SELECT sold_on,
  SUM(amount) AS total,
  SUM(SUM(amount)) OVER (
    ORDER BY sold_on
    ROWS UNBOUNDED PRECEDING
  ) AS running
FROM takings
GROUP BY sold_on
ORDER BY sold_on;`;
var T5_D2 = T5_D1.replace(`  ) AS running
`, `  ) AS running,
  SUM(amount) - LAG(SUM(amount)) OVER (
    ORDER BY sold_on
  ) AS change,
  MAX(SUM(amount)) OVER (
    ORDER BY sold_on
    ROWS UNBOUNDED PRECEDING
  ) AS best_so_far
`);
var T5_D3 = `WITH daily AS (
  SELECT sold_on,
    SUM(amount) AS total,
    MAX(SUM(amount)) OVER (
      ORDER BY sold_on
      ROWS BETWEEN UNBOUNDED PRECEDING
        AND 1 PRECEDING
    ) AS best_before
  FROM takings
  GROUP BY sold_on
)
SELECT sold_on, total
FROM daily
WHERE best_before IS NULL
   OR total > best_before
ORDER BY sold_on;`;

/* Unit 20: a price list that keeps its own history */
var T5_TABLE = function (name, col) {
  return `CREATE TABLE ${name} (
  game_id INT PRIMARY KEY,
  ${col} INT NOT NULL,
  valid_from DATETIME2(0)
    GENERATED ALWAYS AS ROW START,
  valid_to DATETIME2(0)
    GENERATED ALWAYS AS ROW END,
  PERIOD FOR SYSTEM_TIME
    (valid_from, valid_to)
)
WITH (SYSTEM_VERSIONING = ON
  (HISTORY_TABLE = dbo.${name}_history));
`;
};
var T5_PRICES = T5_TABLE('prices', 'price') + `
INSERT INTO prices (game_id, price)
VALUES (1, 20), (2, 15), (3, 10);
`;
var T5_THEN = T5_PRICES + `DECLARE @before DATETIME2(0)
  = SYSUTCDATETIME();

WAITFOR DELAY '00:10:00';
UPDATE prices SET price = 18
WHERE game_id = 1;
DELETE FROM prices WHERE game_id = 3;
`;
var T5_OFFERS = T5_TABLE('offers', 'pct');
var T5_P1 = T5_TABLE('shop_prices', 'price') + `
INSERT INTO shop_prices (game_id, price)
SELECT id, price FROM games;

SELECT COUNT(*) AS games FROM shop_prices;`;
var T5_RACING = `WHERE game_id IN (
  SELECT id FROM games
  WHERE genre = 'Racing'
);`;
var T5_P2 = T5_P1 + `

WAITFOR DELAY '01:00:00';
UPDATE shop_prices SET price = price - 5
` + T5_RACING + `
DECLARE @during DATETIME2(0)
  = SYSUTCDATETIME();

WAITFOR DELAY '02:00:00';
UPDATE shop_prices SET price = price + 5
` + T5_RACING + `

SELECT game_id, price
FROM shop_prices
  FOR SYSTEM_TIME AS OF @during
WHERE game_id IN (2, 4)
ORDER BY game_id;`;
var T5_P3 = T5_P2 + `

WITH versions AS (
  SELECT game_id, price, valid_from,
    LAG(price) OVER (
      PARTITION BY game_id
      ORDER BY valid_from) AS old_price,
    LAG(valid_from) OVER (
      PARTITION BY game_id
      ORDER BY valid_from) AS old_from
  FROM shop_prices FOR SYSTEM_TIME ALL
)
SELECT g.title, v.old_price,
  v.price AS new_price,
  DATEDIFF(minute, v.old_from, v.valid_from)
    AS after_mins
FROM versions v
JOIN games g ON g.id = v.game_id
WHERE v.old_price IS NOT NULL
ORDER BY v.valid_from, g.title;`;

COURSE_TSQL.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 't17', title: 'Transactions in depth',
    lessons: [
      {
        id: 't17l1', title: 'When one statement fails', blurb: 'XACT_ABORT, XACT_STATE, and a transaction that can only roll back',
        steps: [
          { t: 'learn', h: 'Half a transfer, committed', norun: true, setup: T2_DB,
            md: 'Back to the store credit from Level 2. Asha, id 1, has 50, and sends 80 to Ben, id 2. The rule that no balance goes below nought stops the second `UPDATE`.\n\nMost people expect the whole transaction to fail. It doesn’t: by default, SQL Server ends only the statement that broke the rule, and carries on with the next. `COMMIT` then keeps Ben’s 80, which came from nowhere.\n\nThe practice server stops at the first error, so this one is shown rather than run.',
            code: `BEGIN TRANSACTION;\n` + T5_SEND.replace(/^  /gm, '') + `COMMIT;` },
          { t: 'learn', h: 'Inside TRY, the transaction lives on', setup: T2_DB,
            md: 'Level 2 put the transaction inside `TRY`, so the failure jumps to `CATCH`. But the transaction is still open there, with Ben’s 80 in it.\n\n`XACT_STATE()` says what state it’s in. 1 means a transaction is open and could still commit, half done as it is. 0 means there’s none. The `ROLLBACK` here is what saves the day, not the `TRY`.',
            code: `BEGIN TRY\n  BEGIN TRANSACTION;\n` + T5_SEND + `  COMMIT;\nEND TRY\nBEGIN CATCH\n  PRINT XACT_STATE();\n  ROLLBACK;\nEND CATCH;\n\nSELECT customer, balance FROM credit;` },
          { t: 'choice', q: 'In a `CATCH` block, `XACT_STATE()` gives 1. What does that mean?',
            opts: ['A transaction is open, and could still commit what worked', 'The transaction has already been rolled back for you', 'One statement failed, and nothing after it ran at all', 'The error was the first of its kind in this batch'], a: 0,
            why: 'With 1, whatever worked before the error is still there, waiting for `COMMIT` or `ROLLBACK`. Which one is up to your code.' },
          { t: 'learn', h: 'SET XACT_ABORT ON', setup: T2_DB,
            md: 'With `XACT_ABORT` on, any run-time error dooms the transaction. Now `XACT_STATE()` gives -1: a transaction is open, but it can only be rolled back.\n\nOutside `TRY`, it’s stronger still: the error rolls the whole transaction back at once and ends the batch. Either way, a run-time error can’t leave half a transaction behind, which is why many teams set it at the top of every procedure that changes data.',
            code: `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRANSACTION;\n` + T5_SEND + `  COMMIT;\nEND TRY\nBEGIN CATCH\n  PRINT XACT_STATE();\n  ROLLBACK;\nEND CATCH;\n\nSELECT customer, balance FROM credit;` },
          { t: 'learn', h: 'A doomed transaction can’t commit', oops: true, setup: T2_DB,
            md: 'Try to commit a doomed transaction, and SQL Server refuses, in some of its longest words.',
            code: `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRANSACTION;\n` + T5_SEND + `  COMMIT;\nEND TRY\nBEGIN CATCH\n  PRINT XACT_STATE();\n  COMMIT;\nEND CATCH;` },
          { t: 'learn', h: 'The pattern to keep', setup: T2_DB,
            md: 'Put the pieces together. `XACT_ABORT ON`, the work in a transaction inside `TRY`, and in `CATCH`, `IF XACT_STATE() <> 0 ROLLBACK`, which rolls back whatever is open, doomed or not.\n\nIn a procedure, the `CATCH` would end with `THROW;`, from Level 2, so that whoever called it hears about the error. Here it prints the error’s number instead.',
            code: `SET XACT_ABORT ON;\nSET NOCOUNT ON;\nBEGIN TRY\n  BEGIN TRANSACTION;\n` + T5_SEND + `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF XACT_STATE() <> 0 ROLLBACK;\n  PRINT 'Failed with error '\n    + CAST(ERROR_NUMBER() AS VARCHAR(10));\nEND CATCH;` },
          { t: 'blank', q: 'Roll back whatever is open, doomed or not', setup: T2_DB,
            code: `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRANSACTION;\n` + T5_SEND + `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF XACT_STATE() ___ 0 ROLLBACK;\nEND CATCH;\nSELECT customer, balance FROM credit;`, gaps: ['<>'],
            opts: ['<>', '=', '>', '<'],
            why: '`<> 0` catches both 1 and -1. Testing `= 1` would leave a doomed transaction open, and `@@TRANCOUNT > 0` works too, but says less about why.' },
          { t: 'choice', q: 'Why is `XACT_ABORT ON` safer for a script with no `TRY` at all?',
            opts: ['An error rolls back the whole transaction, instead of one statement', 'It stops SQL Server from reporting errors on the screen at all', 'It retries the statement that failed until it finally works', 'It commits each statement on its own, as soon as it has run'], a: 0,
            why: 'Without it, the statements after an error carry on, and a `COMMIT` keeps whatever worked. With it, the first error undoes the lot.' },
          { t: 'code', q: 'Ben, id 2, is sending 30 to Cleo, id 3, and he has only 20. Write it with the pattern: `XACT_ABORT` on, a transaction inside `TRY` that adds to Cleo first and then takes from Ben, and in `CATCH`, roll back if `XACT_STATE()` isn’t 0 and print Transfer failed. Then show every customer and balance.', starter: ``,
            setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, every balance should be as it was',
            must: [[/set\s+xact_abort\s+on/i, 'Start with `SET XACT_ABORT ON;`.'], [/begin\s+try\b[\s\S]*begin\s+tran[\s\S]*commit[\s\S]*end\s+try/i, 'Put `BEGIN TRANSACTION;`, the two updates and `COMMIT;` inside `BEGIN TRY … END TRY`.'], [/begin\s+catch\b[\s\S]*xact_state\s*\(\s*\)[\s\S]*rollback[\s\S]*end\s+catch/i, 'In `CATCH`, roll back with `IF XACT_STATE() <> 0 ROLLBACK;`.'], [/print\s+N?'transfer failed'/i, 'In `CATCH`, add `PRINT \'Transfer failed\';`.']],
            nudge: 'It’s the pattern from the card before, with 30 in place of 80, Cleo’s id for the first update and Ben’s for the second.',
            hint: '`SET XACT_ABORT ON;` then `BEGIN TRY BEGIN TRANSACTION; UPDATE credit SET balance = balance + 30 WHERE id = 3; UPDATE credit SET balance = balance - 30 WHERE id = 2; COMMIT; END TRY BEGIN CATCH IF XACT_STATE() <> 0 ROLLBACK; PRINT \'Transfer failed\'; END CATCH;` and the `SELECT`.',
            sol: `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + 30\n  WHERE id = 3;\n  UPDATE credit SET balance = balance - 30\n  WHERE id = 2;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF XACT_STATE() <> 0 ROLLBACK;\n  PRINT 'Transfer failed';\nEND CATCH;\n\nSELECT customer, balance FROM credit;` },
          { t: 'fix', q: 'Asha has 50, so taking 60 from her fails, but Cleo still gets her 60: this `CATCH` commits whatever worked. Fix the `CATCH`, so that a failure leaves every balance as it was.',
            setup: T2_DB,
            starter: `BEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + 60\n  WHERE id = 3;\n  UPDATE credit SET balance = balance - 60\n  WHERE id = 1;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  PRINT 'Error '\n    + CAST(ERROR_NUMBER() AS VARCHAR(10));\n  COMMIT;\nEND CATCH;\n\nSELECT customer, balance FROM credit;`,
            mustNot: [[/begin\s+catch\b(?:(?!end\s+catch)[\s\S])*\bcommit\b/i, 'A `CATCH` block should never commit. Roll back instead.']],
            nudge: 'In `CATCH`, the transaction holds Cleo’s 60 and nothing else. Which word throws that away?',
            hint: 'Change the `COMMIT;` inside `CATCH` to `IF XACT_STATE() <> 0 ROLLBACK;`.',
            sol: `BEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE credit SET balance = balance + 60\n  WHERE id = 3;\n  UPDATE credit SET balance = balance - 60\n  WHERE id = 1;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  PRINT 'Error '\n    + CAST(ERROR_NUMBER() AS VARCHAR(10));\n  IF XACT_STATE() <> 0 ROLLBACK;\nEND CATCH;\n\nSELECT customer, balance FROM credit;`,
            why: 'A `CATCH` that commits turns every failure into half a success. Roll back first, then report.' }
        ]
      },
      {
        id: 't17l2', title: 'Savepoints, and other sessions', blurb: 'Going back part of the way, and what other people see',
        steps: [
          { t: 'learn', h: 'A transaction inside a transaction', setup: T2_DB,
            md: 'SQL Server lets `BEGIN TRANSACTION` run while one is already open, but it doesn’t start a second transaction. It just counts: `@@TRANCOUNT` goes up by one.\n\nAn inner `COMMIT` counts down, and makes nothing permanent. Only the outermost one does. And `ROLLBACK`, at any depth, undoes everything back to the first `BEGIN`, and sets the count to 0.',
            code: `BEGIN TRANSACTION;\nPRINT @@TRANCOUNT;\nBEGIN TRANSACTION;\nPRINT @@TRANCOUNT;\nUPDATE credit SET balance = 0 WHERE id = 1;\nCOMMIT;\nPRINT @@TRANCOUNT;\nROLLBACK;\nPRINT @@TRANCOUNT;\n\nSELECT customer, balance FROM credit;` },
          { t: 'choice', q: 'A procedure begins and commits a transaction of its own. It’s called inside the caller’s transaction, and then the caller rolls back. What happens to the procedure’s changes?',
            opts: ['They’re undone: its COMMIT only counted down', 'They stay, because the procedure committed them', 'Only the procedure’s last statement is undone', 'SQL Server refuses to run the procedure at all'], a: 0,
            why: 'There was only ever one transaction, the caller’s. The procedure’s `COMMIT` took `@@TRANCOUNT` from 2 to 1, and the caller’s `ROLLBACK` undid the lot.' },
          { t: 'learn', h: 'Savepoints', setup: T2_DB,
            md: '`SAVE TRANSACTION` marks a place in a transaction, with a name. `ROLLBACK TRANSACTION` and that name undoes only the work since the mark, and the transaction stays open: `@@TRANCOUNT` is still 1, and `COMMIT` keeps the rest.\n\nWithout a name, `ROLLBACK` still undoes everything.',
            code: `BEGIN TRANSACTION;\nUPDATE credit SET balance = balance + 10\nWHERE id = 2;\nSAVE TRANSACTION before_cleo;\nUPDATE credit SET balance = balance + 10\nWHERE id = 3;\nROLLBACK TRANSACTION before_cleo;\nPRINT @@TRANCOUNT;\nCOMMIT;\n\nSELECT customer, balance FROM credit;` },
          { t: 'learn', h: 'Not once it’s doomed', oops: true, setup: T2_DB,
            md: 'A savepoint can rescue the rest of a transaction from an error, but only an error that leaves it alive. With `XACT_ABORT` on, every error dooms the whole transaction, and going back to a savepoint is refused.\n\nSo savepoints go with `XACT_ABORT` off, the default, and a check that `XACT_STATE()` is 1 before rolling back to one.',
            code: `SET XACT_ABORT ON;\nBEGIN TRANSACTION;\nUPDATE credit SET balance = balance + 10\nWHERE id = 2;\nSAVE TRANSACTION before_asha;\nBEGIN TRY\n  UPDATE credit SET balance = balance - 90\n  WHERE id = 1;\nEND TRY\nBEGIN CATCH\n  PRINT XACT_STATE();\n  ROLLBACK TRANSACTION before_asha;\nEND CATCH;` },
          { t: 'choice', q: 'What does undoing part of a transaction after an error need?',
            opts: ['A savepoint, XACT_ABORT off, and XACT_STATE() at 1', 'XACT_ABORT on, so that the error is caught at once', 'A second BEGIN TRANSACTION inside the first one', 'A COMMIT straight after each SAVE TRANSACTION'], a: 0,
            why: 'A nested `BEGIN TRANSACTION` only counts, and `XACT_ABORT ON` dooms the transaction. A savepoint, in a transaction that’s still alive, is the way back part of the way.' },
          { t: 'learn', h: 'Two people at once', norun: true, setup: T2_DB,
            md: 'So far, everything has run in one session. On a real server, many run at once, and the isolation level decides what one sees of another’s unfinished work.\n\nSQL Server’s default is `READ COMMITTED`: a query reads only committed data. With SQL Server’s default settings, window 2 waits, blocked, until window 1 commits or rolls back: Level 2’s lunch break, seen from the other side.\n\nThe practice server runs one session at a time, so this card and the next two are shown, not run.',
            code: `-- Window 1\nBEGIN TRANSACTION;\nUPDATE credit SET balance = 0 WHERE id = 1;\n-- (not committed yet)\n\n-- Window 2, at the same time\nSELECT balance FROM credit WHERE id = 1;` },
          { t: 'learn', h: 'NOLOCK reads what may never happen', norun: true, setup: T2_DB,
            md: '`WITH (NOLOCK)`, which is the same as the isolation level `READ UNCOMMITTED`, doesn’t wait. It reads the 0 straight away, though window 1 hasn’t committed it. If window 1 then rolls back, window 2 has reported a balance that never existed. That’s a dirty read.\n\n`NOLOCK` can also miss rows, or read one twice, while other sessions move data about. It’s common in old code, and rarely worth the risk.',
            code: `-- Window 2\nSELECT balance\nFROM credit WITH (NOLOCK)\nWHERE id = 1;` },
          { t: 'learn', h: 'Snapshot: the last committed version', norun: true, setup: T2_DB,
            md: 'Under `SNAPSHOT`, a reader neither waits nor reads unfinished work. SQL Server keeps the previous version of each changed row, so window 2 reads 50: the last value anyone committed. Readers and writers stop blocking each other.\n\nThe database has to allow it first. A second setting, `READ_COMMITTED_SNAPSHOT`, makes plain `READ COMMITTED` read row versions the same way, for every query. It’s off by default in SQL Server, and on by default in Azure SQL Database.',
            code: `-- Once, for the database\nALTER DATABASE Shop\nSET ALLOW_SNAPSHOT_ISOLATION ON;\n\n-- Window 2\nSET TRANSACTION ISOLATION LEVEL SNAPSHOT;\nSELECT balance FROM credit WHERE id = 1;` },
          { t: 'choice', q: 'Window 1 has changed a balance and not committed. Under `SNAPSHOT` isolation, what does window 2’s `SELECT` see?',
            opts: ['The last committed balance, without waiting', 'The new balance, before it has been committed', 'Nothing yet: it waits until window 1 commits', 'An error, because the row is locked by window 1'], a: 0,
            why: 'A snapshot reads the newest committed version of each row. Waiting is what the default `READ COMMITTED` does, and the new balance is what `NOLOCK` would show.' },
          { t: 'choice', q: 'Why is `WITH (NOLOCK)` risky in a report?',
            opts: ['It can read changes that are later rolled back', 'It locks the whole table until the report ends', 'It only reads rows that nobody has changed today', 'It makes the report wait for every other session'], a: 0,
            why: 'It doesn’t wait for anyone, so it can see work in progress, including work that never happens. A snapshot gets the speed without that.' },
          { t: 'code', q: 'In one transaction, give Ben, id 2, 15 of credit. Then make a savepoint called before_cleo, give Cleo, id 3, 15, and change your mind about Cleo by rolling back to the savepoint. Commit, then show every customer and balance.', starter: ``,
            setup: T2_DB, verify: `SELECT customer, balance FROM credit;`, goalNote: 'Afterwards, the balances should be',
            must: [[/save\s+tran(saction)?\s+before_cleo/i, 'Mark the place with `SAVE TRANSACTION before_cleo;`.'], [/rollback\s+tran(saction)?\s+before_cleo/i, 'Go back with `ROLLBACK TRANSACTION before_cleo;`.'], [/\bcommit\b/i, 'Finish with `COMMIT;`, which keeps Ben’s 15.']],
            nudge: 'Ben’s update, the savepoint, Cleo’s update, the rollback to the savepoint, and then `COMMIT`.',
            hint: '`BEGIN TRANSACTION;` `UPDATE credit SET balance = balance + 15 WHERE id = 2;` `SAVE TRANSACTION before_cleo;` `UPDATE credit SET balance = balance + 15 WHERE id = 3;` `ROLLBACK TRANSACTION before_cleo;` `COMMIT;` and the `SELECT`.',
            sol: `BEGIN TRANSACTION;\nUPDATE credit SET balance = balance + 15\nWHERE id = 2;\nSAVE TRANSACTION before_cleo;\nUPDATE credit SET balance = balance + 15\nWHERE id = 3;\nROLLBACK TRANSACTION before_cleo;\nCOMMIT;\n\nSELECT customer, balance FROM credit;` }
        ]
      },
      {
        id: 't17l3', title: 'Build: a basket that keeps what it can', blurb: 'Three stages: pick a basket, skip what can’t be picked, and report', build: true,
        steps: [
          { t: 'learn', h: 'Some of it is better than none', setup: T5_BASKET,
            md: 'A warehouse picks each basket of games in one transaction. When one line can’t be picked, because there aren’t enough left, the rest of the basket should still go out, and the line that failed should leave no trace.\n\nThat’s a job for savepoints. The stock table has a rule, `ck_on_hand`, that no level goes below nought. Picked lines go into picked. It’s built in three stages, and your script carries over from each stage to the next.',
            code: `SELECT basket, line, game_id, qty\nFROM basket_lines\nORDER BY basket, line;\n\nSELECT game_id, on_hand FROM stock;` },
          { t: 'code', q: 'Stage 1. Create a procedure called PickBasket that takes @basket, an INT. Starting with `SET NOCOUNT ON`, it finds the basket’s last line number, then in one transaction goes through the lines with `WHILE`: for each, it takes the qty off the game’s stock and adds the line to picked as basket, line, game_id and qty. Then run it for basket 1.', starter: ``,
            setup: T5_BASKET, verify: T5_PICKED, goalNote: 'Afterwards, each picked line, with its game’s stock left, should be',
            must: [[/create\s+(or\s+alter\s+)?proc(edure)?\s+(\[?dbo\]?\s*\.\s*)?\[?pickbasket\]?/i, 'Start with `CREATE PROCEDURE PickBasket`.'], [/begin\s+tran/i, 'Do the lines inside `BEGIN TRANSACTION;` and `COMMIT;`.'], [/\bwhile\b/i, 'Go through the lines with `WHILE @line <= @last`.']],
            nudge: 'Keep a counter, @line, from 1 up to @last, which is `MAX(line)` for the basket. Inside the loop, read that line’s game and qty into variables, then the `UPDATE` and the `INSERT`.',
            hint: 'Declare `@line INT = 1, @last INT, @game INT, @qty INT`. `SELECT @last = MAX(line) FROM basket_lines WHERE basket = @basket;` then `BEGIN TRANSACTION;` and `WHILE @line <= @last BEGIN … SET @line += 1; END;` then `COMMIT;`. After `END;` and `GO`, `EXEC PickBasket 1;`.',
            sol: T5_PB1 },
          { t: 'code', carry: true, q: 'Stage 2. Basket 2 asks for two of game 4, and there’s one. Make each line skippable: before it, `SAVE TRANSACTION line_start`; put its `UPDATE` and `INSERT` in `TRY`; in `CATCH`, roll back to line_start if `XACT_STATE()` is 1, and print Line and its number and skipped, such as Line 2 skipped. Then run basket 2 as well.',
            starter: T5_PB1 + `\n`, setup: T5_BASKET, verify: T5_PICKED, goalNote: 'Afterwards, the picked lines should be',
            must: [[/save\s+tran(saction)?\s+line_start/i, 'Mark each line with `SAVE TRANSACTION line_start;`.'], [/rollback\s+tran(saction)?\s+line_start/i, 'In `CATCH`, go back with `ROLLBACK TRANSACTION line_start;`.'], [/xact_state\s*\(\s*\)\s*=\s*1/i, 'Only go back to the savepoint `IF XACT_STATE() = 1`.'], [/exec(ute)?\s+(\[?dbo\]?\s*\.\s*)?\[?pickbasket\]?\s+2/i, 'Add `EXEC PickBasket 2;` at the end.']],
            mustNot: [[/set\s+xact_abort\s+on/i, 'Leave `XACT_ABORT` off here: with it on, the first error dooms the whole basket, and the savepoint can’t help.']],
            nudge: 'The savepoint goes inside the loop, before the `TRY`, so each line has its own place to go back to. A savepoint name can be used again: rolling back goes to the newest one.',
            hint: 'Inside the loop, after reading the line: `SAVE TRANSACTION line_start; BEGIN TRY` the `UPDATE` and `INSERT` `END TRY BEGIN CATCH IF XACT_STATE() = 1 ROLLBACK TRANSACTION line_start; PRINT \'Line \' + CAST(@line AS VARCHAR(5)) + \' skipped\'; END CATCH;`',
            sol: T5_PB2 },
          { t: 'code', carry: true, q: 'Stage 3. Count the lines picked in @done. After the loop, if none were picked, roll back and print Nothing picked; otherwise commit and print how many, such as 2 of 3 picked. Then run basket 3, which can’t be picked at all, before the query at the end.',
            starter: T5_PB2 + `\n\n` + T5_PICKED + `\n`, setup: T5_BASKET,
            must: [[/rollback\s*;?\s*print\s+N?'nothing picked'|print\s+N?'nothing picked'\s*;?\s*rollback/i, 'When @done is 0, `ROLLBACK;` and `PRINT \'Nothing picked\';`.'], [/@done\s*\+=\s*1|@done\s*=\s*@done\s*\+\s*1/i, 'Add 1 to @done after a line’s `INSERT`, inside `TRY`.'], [/exec(ute)?\s+(\[?dbo\]?\s*\.\s*)?\[?pickbasket\]?\s+3/i, 'Add `EXEC PickBasket 3;` at the end.']],
            nudge: 'Inside `TRY`, a line only reaches the statement after its `INSERT` if both worked, so that’s where @done goes up.',
            hint: 'Declare `@done INT = 0`. After the `INSERT`: `SET @done += 1;`. In place of the final `COMMIT;`: `IF @done = 0 BEGIN ROLLBACK; PRINT \'Nothing picked\'; END ELSE BEGIN COMMIT; PRINT CAST(@done AS VARCHAR(5)) + \' of \' + CAST(@last AS VARCHAR(5)) + \' picked\'; END;`',
            sol: T5_PB3,
            why: 'One transaction a basket, a savepoint a line: a line that fails is undone on its own, and the rest go out together. It works because `XACT_ABORT` is off and the error, a broken rule, leaves the transaction alive, which is exactly what `XACT_STATE() = 1` checks.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 't18', title: 'Trees and hierarchies',
    lessons: [
      {
        id: 't18l1', title: 'An org chart', blurb: 'A query that follows a chain of bosses',
        steps: [
          { t: 'learn', h: 'A table that points at itself', setup: T5_STAFF,
            md: 'The studio keeps its people in staff(id, name, job, boss_id), and boss_id points at another row of the same table. Maya, the director, has no boss.\n\nA self-join puts each person beside their boss. But it only reaches one level up, and an org chart can be any number of levels deep.',
            code: `SELECT s.name, s.job, b.name AS boss\nFROM staff s\nLEFT JOIN staff b ON b.id = s.boss_id\nORDER BY s.id;` },
          { t: 'learn', h: 'Following the chain', setup: T5_STAFF,
            md: 'A recursive CTE has two halves. The first, the anchor, says where to start: the person with no boss, at level 0. The second joins staff to org itself, so it finds the people whose boss is already in the list, a level further down each time, until a round finds nobody.\n\n`UNION ALL` joins the halves. The SQL course met recursion in SQLite. SQL Server has no word `RECURSIVE`: a CTE that names itself is recursive.',
            code: T5_ORG + `SELECT name, lvl FROM org\nORDER BY lvl, name;` },
          { t: 'choice', q: 'In the second half, what does `JOIN org o ON s.boss_id = o.id` find?',
            opts: ['The staff whose boss was found in the round before', 'Every member of staff, once for each boss there is', 'The boss of each person who is already in the list', 'Only the people at the very top of the whole tree'], a: 0,
            why: 'Each round, org holds the rows the round before added. Joining staff on boss_id finds their direct reports, one level down.' },
          { t: 'learn', h: 'Not WITH RECURSIVE', oops: true, setup: T5_STAFF,
            md: 'PostgreSQL and MySQL want the word `RECURSIVE`, and the SQL course used it. SQL Server takes it for the CTE’s name, and then stumbles on the real one.',
            code: `WITH RECURSIVE org AS (\n  SELECT id, name FROM staff\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT s.id, s.name\n  FROM staff s\n  JOIN org o ON s.boss_id = o.id\n)\nSELECT name FROM org;` },
          { t: 'learn', h: 'A path, and a tree', setup: T5_STAFF,
            md: 'Each row can carry its path down from the top. Sorted by path, every team comes straight after its boss, and `REPLICATE` adds two spaces for each level, which draws the tree.\n\nThe `CAST` in both halves matters, as the next card shows.',
            code: `WITH org AS (\n  SELECT id, name, 0 AS lvl,\n    CAST(name AS VARCHAR(200)) AS path\n  FROM staff\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT s.id, s.name, o.lvl + 1,\n    CAST(o.path + ' > ' + s.name\n      AS VARCHAR(200))\n  FROM staff s\n  JOIN org o ON s.boss_id = o.id\n)\nSELECT REPLICATE('  ', lvl) + name AS tree,\n  path\nFROM org\nORDER BY path;` },
          { t: 'learn', h: 'Types must match exactly', oops: true, setup: T5_STAFF,
            md: 'Both halves must give each column exactly the same type, length and all. name is a `VARCHAR(30)`, and joining a name onto a path makes something longer, so SQL Server refuses. A `CAST` to the same type in both halves, as on the card before, settles it.',
            code: `WITH org AS (\n  SELECT id, name AS path\n  FROM staff\n  WHERE boss_id IS NULL\n  UNION ALL\n  SELECT s.id, o.path + ' > ' + s.name\n  FROM staff s\n  JOIN org o ON s.boss_id = o.id\n)\nSELECT path FROM org;` },
          { t: 'blank', q: 'Give the path the same type in both halves', setup: T5_STAFF,
            code: `WITH org AS (\n  SELECT id,\n    CAST(name AS VARCHAR(200)) AS path\n  FROM staff WHERE boss_id IS NULL\n  UNION ALL\n  SELECT s.id,\n    CAST(o.path + ' > ' + s.name AS ___)\n  FROM staff s\n  JOIN org o ON s.boss_id = o.id\n)\nSELECT path FROM org ORDER BY path;`, gaps: ['VARCHAR(200)'],
            opts: ['VARCHAR(200)', 'VARCHAR(30)', 'VARCHAR(MAX)', 'NVARCHAR(200)'],
            why: 'The same type and the same length as the anchor’s `CAST`. Even `NVARCHAR(200)` or `VARCHAR(MAX)` counts as different.' },
          { t: 'code', q: 'List Lena, id 3, and everyone under her at any depth: name and lvl, with Lena at 0. Order by lvl, then name.', starter: ``, setup: T5_STAFF,
            must: [[/\bwith\s+\[?\w+\]?\s*(\([^)]*\))?\s*as\s*\(/i, 'Write a recursive CTE: `WITH team AS (`.'], [/union\s+all/i, 'Join the two halves with `UNION ALL`.']],
            nudge: 'The same as the org chart, with a different anchor: start at the row whose id is 3.',
            hint: '`WITH team AS (SELECT id, name, 0 AS lvl FROM staff WHERE id = 3 UNION ALL SELECT s.id, s.name, t.lvl + 1 FROM staff s JOIN team t ON s.boss_id = t.id) SELECT name, lvl FROM team ORDER BY lvl, name;`',
            sol: T5_TEAM },
          { t: 'code', q: 'Go the other way. Show Finn’s chain of bosses, from Finn, id 8, up to the top: name and steps, with Finn at 0, in order of steps.', starter: ``, setup: T5_STAFF,
            must: [[/union\s+all/i, 'Write a recursive CTE, its halves joined with `UNION ALL`.']],
            nudge: 'This time, the second half finds the boss of the row before, so the CTE has to carry boss_id, and the join is on `b.id = c.boss_id`.',
            hint: '`WITH chain AS (SELECT id, name, boss_id, 0 AS steps FROM staff WHERE id = 8 UNION ALL SELECT b.id, b.name, b.boss_id, c.steps + 1 FROM staff b JOIN chain c ON b.id = c.boss_id) SELECT name, steps FROM chain ORDER BY steps;`',
            sol: `WITH chain AS (\n  SELECT id, name, boss_id, 0 AS steps\n  FROM staff\n  WHERE id = 8\n  UNION ALL\n  SELECT b.id, b.name, b.boss_id,\n    c.steps + 1\n  FROM staff b\n  JOIN chain c ON b.id = c.boss_id\n)\nSELECT name, steps FROM chain\nORDER BY steps;` }
        ]
      },
      {
        id: 't18l2', title: 'Loops and limits', blurb: 'MAXRECURSION, bad data, and a year of dates',
        steps: [
          { t: 'learn', h: 'A hundred levels, then stop', oops: true,
            md: 'A row for each day of a year is a classic job for recursion: start at 1 January, and add a day until 31 December. 2024 has 366 days, so it takes 365 levels.\n\nSQL Server stops any recursive query after 100 levels, in case it’s going round for ever.',
            code: T5_YEAR + `;` },
          { t: 'learn', h: 'OPTION (MAXRECURSION n)',
            md: 'A hint at the end of the statement that reads the CTE raises the limit. The most it can be is 32767.\n\n`MAXRECURSION 0` takes the limit away altogether, which leaves nothing to stop a real loop. A number a little above what you need is the safer habit.',
            code: T5_YEAR + `\nOPTION (MAXRECURSION 400);` },
          { t: 'choice', q: 'Where does `OPTION (MAXRECURSION 400)` go?',
            opts: ['At the end of the statement that uses the CTE', 'Inside the CTE, straight after its UNION ALL', 'On a line of its own, just before the WITH', 'After GO, at the very end of the batch'], a: 0,
            why: 'Hints come last in a statement, after `ORDER BY` if there is one. The CTE is part of that statement.' },
          { t: 'learn', h: 'A loop in the data', oops: true, setup: T5_LOOP,
            md: 'Someone has typed Finn as Lena’s boss, though Finn works under her. Now the chain goes round and round: Lena, Zoe, Finn, Lena again.\n\nHere the limit is a safety net. It stops the query at 100 levels, rather than letting it run until the server gives up.',
            code: T5_TEAM },
          { t: 'learn', h: 'Stopping at the first repeat', setup: T5_LOOP,
            md: 'One way out is to carry the ids met so far, and refuse a row whose id is already among them. The chain stops just before Lena comes round again, and the loop is there to see in the ids.\n\nA blunter guard is a test on the level in the second half, such as `WHERE t.lvl < 10`.',
            code: `WITH team AS (\n  SELECT id, name, 0 AS lvl,\n    CAST('/' + CAST(id AS VARCHAR(10)) + '/'\n      AS VARCHAR(200)) AS ids\n  FROM staff WHERE id = 3\n  UNION ALL\n  SELECT s.id, s.name, t.lvl + 1,\n    CAST(t.ids + CAST(s.id AS VARCHAR(10))\n      + '/' AS VARCHAR(200))\n  FROM staff s\n  JOIN team t ON s.boss_id = t.id\n  WHERE t.ids NOT LIKE\n    '%/' + CAST(s.id AS VARCHAR(10)) + '/%'\n)\nSELECT name, lvl, ids FROM team\nORDER BY lvl, name;` },
          { t: 'learn', h: 'GENERATE_SERIES',
            md: 'SQL Server 2022 added `GENERATE_SERIES`, which makes a column called value, from one number to another, with no recursion and so no limit. Add each value to a start date, and you have a calendar.\n\nIt needs the database’s compatibility level to be 160 or more, as it is for new databases on SQL Server 2022. On older servers, the recursive CTE is still the way.',
            code: `DECLARE @start DATE = '2024-01-01';\n\nSELECT DATEADD(day, value, @start) AS d\nFROM GENERATE_SERIES(0, 4);` },
          { t: 'choice', q: 'Why can `GENERATE_SERIES(0, 365)` make a year of dates with no `MAXRECURSION` hint?',
            opts: ['It isn’t recursive, so the recursion limit doesn’t apply', 'It quietly sets MAXRECURSION 0 for the whole query', 'It stops at 100 rows as well, unless it’s told not to', 'Dates are allowed past the recursion limit, numbers aren’t'], a: 0,
            why: 'It hands back the numbers in one go. The 100-level limit belongs to recursive CTEs alone.' },
          { t: 'code', q: 'How many days from 1 January to 30 June 2024 had no sales at all? Make the days with a recursive CTE, and show one number, in a column called quiet_days.', starter: ``,
            must: [[/union\s+all/i, 'Make the days with a recursive CTE, its halves joined with `UNION ALL`.'], [/option\s*\(\s*maxrecursion\s+\d+\s*\)/i, 'The half year is 182 days, past the limit: end with `OPTION (MAXRECURSION 200)`.']],
            nudge: 'The CTE from this lesson, stopping at 30 June. Then count the days for which `NOT EXISTS` finds a sale on that date, and put the hint at the very end.',
            hint: '`WITH days AS (SELECT CAST(\'2024-01-01\' AS DATE) AS d UNION ALL SELECT DATEADD(day, 1, d) FROM days WHERE d < \'2024-06-30\') SELECT COUNT(*) AS quiet_days FROM days WHERE NOT EXISTS (SELECT 1 FROM sales WHERE sold_on = days.d) OPTION (MAXRECURSION 200);`',
            sol: `WITH days AS (\n  SELECT CAST('2024-01-01' AS DATE) AS d\n  UNION ALL\n  SELECT DATEADD(day, 1, d)\n  FROM days\n  WHERE d < '2024-06-30'\n)\nSELECT COUNT(*) AS quiet_days\nFROM days\nWHERE NOT EXISTS (\n  SELECT 1 FROM sales\n  WHERE sold_on = days.d\n)\nOPTION (MAXRECURSION 200);` },
          { t: 'fix', q: 'Lena’s team still has the loop in it. Stop the query with a test on the level, so that it never goes more than 4 levels below Lena.',
            setup: T5_LOOP, starter: T5_TEAM,
            must: [[/lvl\s*<\s*4|lvl\s*<=\s*3|4\s*>\s*\w*\.?lvl/i, 'Add `WHERE t.lvl < 4` to the second half.']],
            nudge: 'The test goes in the second half, after its join, and looks at the level of the row it’s building on.',
            hint: 'After `JOIN team t ON s.boss_id = t.id`, add `WHERE t.lvl < 4`.',
            sol: T5_TEAM.replace(`  JOIN team t ON s.boss_id = t.id\n`, `  JOIN team t ON s.boss_id = t.id\n  WHERE t.lvl < 4\n`),
            why: 'The names come round again at level 3, which shows the loop. The real fix is in the data: Lena’s boss should be Maya.' }
        ]
      },
      {
        id: 't18l3', title: 'Build: a bill of materials', blurb: 'Three stages: what a bike is made of, how many of each, and what it costs', build: true,
        steps: [
          { t: 'learn', h: 'Parts made of parts', setup: T5_PARTS,
            md: 'A bill of materials says what a product is made of. A bike is a frame, two wheels, brakes and six bolts, and each wheel is a rim, 32 spokes, a tyre and two bolts. bom holds one row for each part inside another, with how many. Parts that are made of other parts have no cost of their own in parts.\n\nIt’s built in three stages, and your query carries over from each stage to the next.',
            code: `SELECT p.name AS part, c.name AS made_of,\n  b.qty\nFROM bom b\nJOIN parts p ON p.id = b.parent_id\nJOIN parts c ON c.id = b.part_id\nORDER BY p.id, c.name;` },
          { t: 'code', q: 'Stage 1. Write a recursive CTE called tree that starts at the bike, part 1, at level 0, and follows bom down. Show the name and lvl of every part in the bike, ordered by lvl, then name.', starter: ``, setup: T5_PARTS,
            must: [[/\bwith\s+\[?tree\]?\b/i, 'Call the CTE tree: `WITH tree AS (`.'], [/union\s+all/i, 'Join the halves with `UNION ALL`.']],
            nudge: 'The second half joins tree to bom on the parent, and bom to parts on the part, to fetch its name.',
            hint: '`SELECT id, name, 0 AS lvl FROM parts WHERE id = 1 UNION ALL SELECT p.id, p.name, t.lvl + 1 FROM tree t JOIN bom b ON b.parent_id = t.id JOIN parts p ON p.id = b.part_id`, inside `WITH tree AS ( … )`.',
            sol: T5_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Carry a qty down the tree: 1 for the bike, and for each part, the qty of the part it’s in times its own qty in bom. Then list only the parts made of nothing else, with the total one bike needs, as name and needed, in name order.',
            starter: T5_B1 + `\n`, setup: T5_PARTS,
            must: [[/\*\s*b\.qty|b\.qty\s*\*/i, 'Multiply down the tree: `t.qty * b.qty`.'], [/not\s+exists/i, 'Keep the parts made of nothing else with `NOT EXISTS` on bom.'], [/group\s+by/i, 'Add up each part’s rows with `GROUP BY name` in the outer query.']],
            nudge: 'Bolts appear twice, straight in the bike and inside each wheel, so the outer query adds them up. Grouping isn’t allowed inside the recursive half, but it’s fine outside.',
            hint: 'Add `1 AS qty` to the anchor and `t.qty * b.qty` to the second half. Then `SELECT name, SUM(qty) AS needed FROM tree WHERE NOT EXISTS (SELECT 1 FROM bom WHERE bom.parent_id = tree.id) GROUP BY name ORDER BY name;`',
            sol: T5_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Price it. Show what the parts for one bike cost, in a column called bike_cost, and what the parts for ten cost, in ten_bikes.',
            starter: T5_B2 + `\n`, setup: T5_PARTS,
            must: [[/cost/i, 'Join parts to bring in each part’s cost, and add up qty times cost.']],
            nudge: 'Join tree to parts on id to reach each part’s cost. The leaves, the parts made of nothing else, are the ones to pay for.',
            hint: 'Keep the CTE. Then `SELECT SUM(tree.qty * p.cost) AS bike_cost, 10 * SUM(tree.qty * p.cost) AS ten_bikes FROM tree JOIN parts p ON p.id = tree.id` with the same `NOT EXISTS` test.',
            sol: T5_B3,
            why: 'Quantities multiply down a tree, and costs add up across its leaves. Change a wheel to 36 spokes in bom, and the price of every bike follows.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 't19', title: 'Windows, further',
    lessons: [
      {
        id: 't19l1', title: 'Frames: ROWS or RANGE', blurb: 'Running totals that tie, and LAST_VALUE’s surprise',
        steps: [
          { t: 'learn', h: 'A running total that jumps', setup: T5_TAKINGS,
            md: 'A shop chain keeps its takings in takings(sold_on, shop, amount), one row a shop a day. Here’s a running total, as in Level 2.\n\nOn days when both shops traded, both rows show the same total, as though the first row had already counted the second.',
            code: `SELECT sold_on, shop, amount,\n  SUM(amount) OVER (ORDER BY sold_on)\n    AS running\nFROM takings\nORDER BY sold_on, shop;` },
          { t: 'learn', h: 'The default frame', setup: T5_TAKINGS,
            md: 'With an `ORDER BY` and no frame, SQL Server uses `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. `RANGE` treats every row with the same sold_on as the current row, so tied rows are added in together.\n\n`ROWS` counts one row at a time. Give it an order with no ties, here the shop as well, so that which row comes first is settled.\n\nOn a big table, `ROWS` is often quicker too: SQL Server can keep its working rows in memory, where the default `RANGE` uses a work table on disk.',
            code: `SELECT sold_on, shop, amount,\n  SUM(amount) OVER (\n    ORDER BY sold_on, shop\n    ROWS BETWEEN UNBOUNDED PRECEDING\n      AND CURRENT ROW\n  ) AS running\nFROM takings\nORDER BY sold_on, shop;` },
          { t: 'choice', q: 'With `SUM(amount) OVER (ORDER BY sold_on)`, why do two rows from the same day show the same total?',
            opts: ['The default frame is RANGE, which counts tied rows together', 'SQL Server adds up each day once, and then copies it', 'The second row is taken for a duplicate, and ignored', 'ORDER BY sorts the rows after the totals are made'], a: 0,
            why: 'Rows that tie on the `ORDER BY` are peers, and `RANGE` takes all of a row’s peers into its frame. `ROWS` doesn’t.' },
          { t: 'learn', h: 'RANGE with a number', oops: true, setup: T5_TAKINGS,
            md: 'Some databases let `RANGE` reach back by a value, such as two days. SQL Server’s `RANGE` only goes as far as `UNBOUNDED` or the `CURRENT ROW`. A number of rows back needs `ROWS`.',
            code: `SELECT sold_on, amount,\n  SUM(amount) OVER (\n    ORDER BY sold_on\n    RANGE BETWEEN 2 PRECEDING\n      AND CURRENT ROW\n  ) AS recent\nFROM takings;` },
          { t: 'learn', h: 'LAST_VALUE’s surprise', setup: T5_TAKINGS,
            md: '`FIRST_VALUE` and `LAST_VALUE` fetch a value from the first or last row of the frame. This should put each shop’s latest amount on every row. Instead, every row gets its own.\n\nThe default frame ends at the current row, so the current row is always the last one in it.',
            code: `SELECT shop, sold_on, amount,\n  LAST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n  ) AS latest\nFROM takings\nWHERE sold_on >= '2024-03-05'\nORDER BY shop, sold_on;` },
          { t: 'learn', h: 'The whole partition', setup: T5_TAKINGS,
            md: 'Stretch the frame to the end of the partition, with `UNBOUNDED FOLLOWING`, and the last row really is the last.',
            code: `SELECT shop, sold_on, amount,\n  LAST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n    ROWS BETWEEN UNBOUNDED PRECEDING\n      AND UNBOUNDED FOLLOWING\n  ) AS latest\nFROM takings\nWHERE sold_on >= '2024-03-05'\nORDER BY shop, sold_on;` },
          { t: 'choice', q: 'Why does `LAST_VALUE` with only an `ORDER BY` in its window give each row its own value?',
            opts: ['The default frame ends at the current row', 'LAST_VALUE ignores the ORDER BY altogether', 'It needs a PARTITION BY before it looks ahead', 'The rows are sorted newest first by default'], a: 0,
            why: 'With no frame given, the window runs from the first row up to the current one. Its last row is the current row.' },
          { t: 'blank', q: 'Reach to the end of each shop’s rows', setup: T5_TAKINGS,
            code: `SELECT shop, sold_on,\n  LAST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n    ROWS BETWEEN UNBOUNDED PRECEDING\n      AND ___ FOLLOWING\n  ) AS latest\nFROM takings\nORDER BY shop, sold_on;`, gaps: ['UNBOUNDED'],
            opts: ['UNBOUNDED', 'CURRENT', 'ALL', 'LAST'],
            why: '`UNBOUNDED FOLLOWING` is the last row of the partition. `CURRENT ROW` is written without `FOLLOWING`.' },
          { t: 'code', q: 'For each shop, show shop, sold_on, amount, and a running total of its own takings called running, using `ROWS`. Order by shop, then sold_on.', starter: ``, setup: T5_TAKINGS,
            must: [[/\brows\s+(between\s+)?unbounded\s+preceding/i, 'Give the window a frame: `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.'], [/partition\s+by\s+shop/i, 'Start again for each shop with `PARTITION BY shop`.']],
            nudge: 'A running total with `PARTITION BY shop`, ordered by sold_on, and a `ROWS` frame.',
            hint: '`SUM(amount) OVER (PARTITION BY shop ORDER BY sold_on ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running`.',
            sol: `SELECT shop, sold_on, amount,\n  SUM(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n    ROWS BETWEEN UNBOUNDED PRECEDING\n      AND CURRENT ROW\n  ) AS running\nFROM takings\nORDER BY shop, sold_on;` },
          { t: 'fix', q: 'This should put each shop’s first and latest amounts beside every one of its days. The first is right, and the latest isn’t. Fix the window for latest.', setup: T5_TAKINGS,
            starter: `SELECT shop, sold_on, amount,\n  FIRST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n  ) AS earliest,\n  LAST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n  ) AS latest\nFROM takings\nORDER BY shop, sold_on;`,
            nudge: '`FIRST_VALUE` only needs the start of the frame, which the default gives it. `LAST_VALUE` needs the frame to reach the end.',
            hint: 'In the window for latest, add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` after the `ORDER BY`.',
            sol: `SELECT shop, sold_on, amount,\n  FIRST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n  ) AS earliest,\n  LAST_VALUE(amount) OVER (\n    PARTITION BY shop ORDER BY sold_on\n    ROWS BETWEEN UNBOUNDED PRECEDING\n      AND UNBOUNDED FOLLOWING\n  ) AS latest\nFROM takings\nORDER BY shop, sold_on;`,
            why: 'Another way: `FIRST_VALUE` over `ORDER BY sold_on DESC` gives the latest, with the default frame.' }
        ]
      },
      {
        id: 't19l2', title: 'Change over time', blurb: 'Gaps between days, streaks, and totals of totals',
        steps: [
          { t: 'learn', h: 'Days between', setup: T5_TAKINGS,
            md: '`LAG` brings back the row before. Inside `DATEDIFF`, it says how many days each shop went between one day’s trading and the next. Each shop’s first day has nothing before it, so its gap is NULL.',
            code: `SELECT shop, sold_on,\n  DATEDIFF(day,\n    LAG(sold_on) OVER (\n      PARTITION BY shop\n      ORDER BY sold_on),\n    sold_on) AS gap\nFROM takings\nORDER BY shop, sold_on;` },
          { t: 'learn', h: 'Looking ahead, with a default', setup: T5_TAKINGS,
            md: '`LEAD` looks forward. Its second argument says how many rows away, and its third what to give when there’s no such row, in place of NULL.',
            code: `SELECT sold_on, amount,\n  LEAD(amount, 1, 0) OVER (\n    ORDER BY sold_on\n  ) AS next_amount\nFROM takings\nWHERE shop = 'South'\nORDER BY sold_on;` },
          { t: 'choice', q: 'What does `LAG(amount, 2, 0)` give on a shop’s second row?',
            opts: ['0', 'NULL', 'The first row’s amount', 'The row’s own amount'], a: 0,
            why: 'Two rows back from the second row is before the first. There’s no such row, so the default, 0, is used.' },
          { t: 'learn', h: 'Streaks: gaps and islands', setup: T5_TAKINGS,
            md: 'A classic puzzle: runs of days in a row. Number the days in order, and take each day’s number away from its date. Within a run, the date and the number both go up by one a day, so what’s left stays the same. Each run gets a value of its own, and `GROUP BY` that value gives one row a run.\n\nIt’s known as gaps and islands. The runs are the islands.',
            code: `WITH n AS (\n  SELECT sold_on,\n    DATEADD(day,\n      -ROW_NUMBER() OVER (ORDER BY sold_on),\n      sold_on) AS grp\n  FROM takings\n  WHERE shop = 'North'\n)\nSELECT MIN(sold_on) AS first_day,\n  MAX(sold_on) AS last_day,\n  COUNT(*) AS days\nFROM n\nGROUP BY grp\nORDER BY first_day;` },
          { t: 'choice', q: 'North traded on 1, 2 and 3 March, numbered 1, 2 and 3. Why do all three give the same grp?',
            opts: ['Date and number both rise by one a day, so the difference stays put', 'ROW_NUMBER restarts at 1 for each new run of days', 'DATEADD rounds every date down to the start of its week', 'GROUP BY puts any dates that are close together in one group'], a: 0,
            why: '1 March minus 1 day, 2 March minus 2 and 3 March minus 3 are all 29 February. After a gap, the date jumps further than the number, and grp moves on.' },
          { t: 'learn', h: 'Totals of totals', setup: T5_TAKINGS,
            md: 'A window is worked out after `GROUP BY`, so it can use the groups’ totals. `SUM(SUM(amount))` reads from the inside out: the inner `SUM` is each day’s total, and the outer one, with `OVER`, adds those up as it goes.\n\nThere’s one row a day, so there are no ties to worry about.',
            code: `SELECT sold_on, SUM(amount) AS total,\n  SUM(SUM(amount)) OVER (\n    ORDER BY sold_on\n    ROWS UNBOUNDED PRECEDING\n  ) AS running\nFROM takings\nGROUP BY sold_on\nORDER BY sold_on;` },
          { t: 'learn', h: 'Name a window once', setup: T5_TAKINGS,
            md: 'When several functions share a window, SQL Server 2022 lets you name it once, in a `WINDOW` clause between `HAVING` and `ORDER BY`. Like `GENERATE_SERIES`, it needs compatibility level 160.',
            code: `SELECT shop, sold_on, amount,\n  MIN(amount) OVER w AS lowest,\n  MAX(amount) OVER w AS highest\nFROM takings\nWINDOW w AS (PARTITION BY shop)\nORDER BY shop, sold_on;` },
          { t: 'code', q: 'For North, show sold_on and the number of days since North’s day of trading before, in a column called gap. Order by sold_on.', starter: ``, setup: T5_TAKINGS,
            must: [[/\blag\s*\(/i, 'Fetch the day before with `LAG(sold_on) OVER (ORDER BY sold_on)`.'], [/datediff\s*\(\s*day/i, 'Count the days with `DATEDIFF(day, …, sold_on)`.']],
            nudge: 'Keep only North’s rows with `WHERE`, and `DATEDIFF` from the day before to this one.',
            hint: '`SELECT sold_on, DATEDIFF(day, LAG(sold_on) OVER (ORDER BY sold_on), sold_on) AS gap FROM takings WHERE shop = \'North\' ORDER BY sold_on;`',
            sol: `SELECT sold_on,\n  DATEDIFF(day,\n    LAG(sold_on) OVER (ORDER BY sold_on),\n    sold_on) AS gap\nFROM takings\nWHERE shop = 'North'\nORDER BY sold_on;` },
          { t: 'code', q: 'Find South’s runs of trading on days in a row: first_day, last_day and days for each, in order.', starter: ``, setup: T5_TAKINGS,
            must: [[/row_number\s*\(\s*\)\s*over/i, 'Number the days with `ROW_NUMBER() OVER (ORDER BY sold_on)`, and take it away from the date.']],
            nudge: 'The streaks query from this lesson, for South.',
            hint: 'In a CTE: `DATEADD(day, -ROW_NUMBER() OVER (ORDER BY sold_on), sold_on) AS grp` for South’s rows. Then `MIN`, `MAX` and `COUNT(*)` with `GROUP BY grp ORDER BY first_day`.',
            sol: `WITH n AS (\n  SELECT sold_on,\n    DATEADD(day,\n      -ROW_NUMBER() OVER (ORDER BY sold_on),\n      sold_on) AS grp\n  FROM takings\n  WHERE shop = 'South'\n)\nSELECT MIN(sold_on) AS first_day,\n  MAX(sold_on) AS last_day,\n  COUNT(*) AS days\nFROM n\nGROUP BY grp\nORDER BY first_day;` }
        ]
      },
      {
        id: 't19l3', title: 'Build: a daily report', blurb: 'Three stages: one row a day, how it’s going, and the record days', build: true,
        steps: [
          { t: 'learn', h: 'A report for the morning meeting', setup: T5_TAKINGS,
            md: 'The chain wants one line for each day: what both shops took, the total so far, the change from the day before, and the days that set a record.\n\nIt’s built in three stages, and your query carries over from each stage to the next.',
            code: `SELECT sold_on, shop, amount\nFROM takings\nORDER BY sold_on, shop;` },
          { t: 'code', q: 'Stage 1. Show one row for each day: sold_on, total (both shops’ takings added up), and running, the total of every day so far. Use `ROWS` for the frame, and order by sold_on.', starter: ``, setup: T5_TAKINGS,
            must: [[/\brows\b/i, 'Give the running total a `ROWS` frame.'], [/group\s+by\s+sold_on/i, 'Make one row a day with `GROUP BY sold_on`.']],
            nudge: 'Group by the day. The running total is a `SUM` of the day’s `SUM`, with `OVER`.',
            hint: '`SELECT sold_on, SUM(amount) AS total, SUM(SUM(amount)) OVER (ORDER BY sold_on ROWS UNBOUNDED PRECEDING) AS running FROM takings GROUP BY sold_on ORDER BY sold_on;`',
            sol: T5_D1 },
          { t: 'code', carry: true, q: 'Stage 2. Add two columns: change, the day’s total less the day before’s, and best_so_far, the highest daily total up to and including that day.',
            starter: T5_D1 + `\n`, setup: T5_TAKINGS,
            must: [[/\blag\s*\(\s*sum\s*\(/i, 'The day before’s total is `LAG(SUM(amount)) OVER (ORDER BY sold_on)`.'], [/\bmax\s*\(\s*sum\s*\(/i, 'The best so far is `MAX(SUM(amount))` with a `ROWS` frame.']],
            nudge: 'Both are windows over the daily totals, like running: `LAG` for the day before, and `MAX` over every day so far.',
            hint: '`SUM(amount) - LAG(SUM(amount)) OVER (ORDER BY sold_on) AS change, MAX(SUM(amount)) OVER (ORDER BY sold_on ROWS UNBOUNDED PRECEDING) AS best_so_far`.',
            sol: T5_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Keep only the record days: the days whose total beat every day before them, and the first day. In a CTE called daily, work out each day’s total and best_before, the best of the days before it, with a frame that ends at `1 PRECEDING`. Show sold_on and total.',
            starter: T5_D2 + `\n`, setup: T5_TAKINGS,
            must: [[/\bwith\s+\[?daily\]?\s+as\s*\(/i, 'Start with `WITH daily AS (`.'], [/and\s+1\s+preceding/i, 'End best_before’s frame at the day before: `ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING`.']],
            nudge: 'The first day has no days before it, so its best_before is NULL. Keep it with `IS NULL`, and the others where total is greater.',
            hint: 'In daily: `SUM(amount) AS total, MAX(SUM(amount)) OVER (ORDER BY sold_on ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS best_before`, grouped by sold_on, with no `ORDER BY`. Then `SELECT sold_on, total FROM daily WHERE best_before IS NULL OR total > best_before ORDER BY sold_on;`',
            sol: T5_D3,
            why: 'A frame can end before the current row, which is how a window compares a day with everything before it and nothing after. The `ORDER BY` has to leave the CTE, since a CTE, like a view, can’t promise an order.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 't20', title: 'Keeping history',
    lessons: [
      {
        id: 't20l1', title: 'Tables that remember', blurb: 'System-versioned temporal tables keep every change',
        steps: [
          { t: 'learn', h: 'History, kept for you',
            md: 'Level 4 kept a price history with a trigger. Since SQL Server 2016, a table can keep its own: a system-versioned temporal table.\n\nIt has two period columns that SQL Server fills in: when each version of a row began, and when it ended. A row that’s still current ends at the largest `DATETIME2` there is. The times are in UTC, and `DATETIME2(0)` keeps them to the second. The table needs a primary key.',
            code: T5_PRICES + `\nSELECT * FROM prices;` },
          { t: 'learn', h: 'Every change goes into history',
            md: 'Changing or deleting a row moves its old version into the history table, with valid_to set to the moment it changed. The new version starts at that same moment.\n\n`WAITFOR DELAY` pauses a script, here for ten minutes of a working day. The practice server doesn’t make you wait: it moves its clock on instead. Its clock starts at the real time.',
            code: T5_PRICES + `
WAITFOR DELAY '00:10:00';
UPDATE prices SET price = 18
WHERE game_id = 1;
DELETE FROM prices WHERE game_id = 3;

SELECT * FROM prices_history
ORDER BY game_id;` },
          { t: 'choice', q: 'After `UPDATE prices SET price = 18 WHERE game_id = 1`, where is the old price, 20?',
            opts: ['In prices_history, its valid_to set to the time of the change', 'In prices, as a second row for game 1 with a later valid_to', 'Nowhere: an UPDATE overwrites the old value for good', 'In a log table, but only if a trigger was written for it'], a: 0,
            why: 'The current table holds one version of each row. Every older version moves into the history table.' },
          { t: 'learn', h: 'Hands off the period columns', oops: true,
            md: 'SQL Server fills in the period columns itself, so nobody can backdate a change.',
            code: T5_PRICES + `
UPDATE prices SET valid_from = '2024-01-01'
WHERE game_id = 1;` },
          { t: 'learn', h: 'Hands off the history', oops: true,
            md: 'Nor can anyone tidy the history away while versioning is on. That’s the point of it: an auditor can trust it.',
            code: T5_PRICES + `
DELETE FROM prices_history;` },
          { t: 'choice', q: 'Which of these does SQL Server refuse while versioning is on?',
            opts: ['Deleting rows from prices_history', 'Deleting rows from prices itself', 'Changing the price column of prices', 'Reading prices_history with a SELECT'], a: 0,
            why: 'The current table is changed as usual, and every change is recorded. The history can be read, but not changed.' },
          { t: 'code', q: 'Create a system-versioned table called offers: game_id, an `INT` primary key; pct, a required `INT`; and period columns valid_from and valid_to, keeping its history in dbo.offers_history. Add offers of 10 for game 2 and 25 for game 4, then change game 4’s to 30.', starter: ``,
            verify: `UPDATE offers SET pct = 5 WHERE game_id = 2;\nSELECT game_id, pct FROM offers_history\nORDER BY game_id, pct;`, goalNote: 'Loop then changes game 2’s offer too. The history should hold',
            must: [[/period\s+for\s+system_time/i, 'Add `PERIOD FOR SYSTEM_TIME (valid_from, valid_to)` to the columns.'], [/system_versioning\s*=\s*on/i, 'Finish the table with `WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.offers_history))`.'], [/history_table\s*=\s*(\[?dbo\]?\s*\.\s*)?\[?offers_history\]?/i, 'Name the history table: `HISTORY_TABLE = dbo.offers_history`.']],
            nudge: 'The prices table from this lesson, with pct for price. The `INSERT` names its two columns, and leaves the period columns to SQL Server.',
            hint: 'The columns: `game_id INT PRIMARY KEY, pct INT NOT NULL, valid_from DATETIME2(0) GENERATED ALWAYS AS ROW START, valid_to DATETIME2(0) GENERATED ALWAYS AS ROW END, PERIOD FOR SYSTEM_TIME (valid_from, valid_to)`. Then `INSERT INTO offers (game_id, pct) VALUES (2, 10), (4, 25);` and `UPDATE offers SET pct = 30 WHERE game_id = 4;`',
            sol: T5_OFFERS + `\nINSERT INTO offers (game_id, pct)\nVALUES (2, 10), (4, 25);\n\nUPDATE offers SET pct = 30\nWHERE game_id = 4;` },
          { t: 'fix', q: 'This `INSERT` is refused. Fix it, so that it adds game 2’s offer of 10 and leaves the period columns to SQL Server.',
            starter: T5_OFFERS + `\nINSERT INTO offers\nVALUES (2, 10, '2024-01-01',\n  '9999-12-31 23:59:59');\n\nSELECT game_id, pct FROM offers;`,
            nudge: 'Name the columns you’re filling after the table’s name, and give only their values.',
            hint: '`INSERT INTO offers (game_id, pct) VALUES (2, 10);`',
            why: 'The error itself offers another way: `VALUES (2, 10, DEFAULT, DEFAULT)`. A column list is clearer, and keeps working when a column is added.',
            sol: T5_OFFERS + `\nINSERT INTO offers (game_id, pct)\nVALUES (2, 10);\n\nSELECT game_id, pct FROM offers;` }
        ]
      },
      {
        id: 't20l2', title: 'Travelling in time', blurb: 'AS OF, ALL, and putting back what was lost',
        steps: [
          { t: 'learn', h: 'As it was',
            md: '`FOR SYSTEM_TIME AS OF` reads a table as it stood at a moment. It brings the current rows and the history together, and keeps the versions that were current then.\n\nHere the moment is kept in a variable before the changes. `SYSUTCDATETIME()` gives the time now, in UTC, which is what the period columns hold.',
            code: T5_THEN + `
SELECT game_id, price
FROM prices FOR SYSTEM_TIME AS OF @before
ORDER BY game_id;` },
          { t: 'learn', h: 'Every version',
            md: '`FOR SYSTEM_TIME ALL` gives every version of every row, current and past. In order of valid_from, each game’s story reads from top to bottom.',
            code: T5_THEN + `
SELECT game_id, price, valid_from
FROM prices FOR SYSTEM_TIME ALL
ORDER BY game_id, valid_from;` },
          { t: 'choice', q: 'Which versions does `FOR SYSTEM_TIME AS OF @t` return?',
            opts: ['Those with valid_from at or before @t, and valid_to after it', 'Only the versions that were changed at exactly @t', 'Every version of a row that began at some time after @t', 'Only the rows in the history table, not the current ones'], a: 0,
            why: 'A version was current at @t if it had begun by then and hadn’t yet ended. Exactly one version of each row passes that test, if the row existed at all.' },
          { t: 'learn', h: 'A stretch of time',
            md: 'Three more forms ask about a stretch of time rather than a moment: `FROM start TO end` and `BETWEEN start AND end` give every version that was current at any point in it, and `CONTAINED IN (start, end)` only the ones that began and ended inside it.\n\nHere, `CONTAINED IN` finds the versions that came and went in the last hour: game 1’s old price, and game 3, deleted.',
            code: T5_THEN + `
SELECT game_id, price
FROM prices FOR SYSTEM_TIME CONTAINED IN (
  DATEADD(hour, -1, SYSUTCDATETIME()),
  SYSUTCDATETIME())
ORDER BY game_id;` },
          { t: 'learn', h: 'Putting back what was lost',
            md: 'Game 3 was deleted by mistake. Its last version is still in the history, so a query `AS OF` a moment before the delete can put it back, as a new version. The history keeps a record of the mistake as well.',
            code: T5_THEN + `
INSERT INTO prices (game_id, price)
SELECT game_id, price
FROM prices FOR SYSTEM_TIME AS OF @before
WHERE game_id = 3;

SELECT game_id, price FROM prices
ORDER BY game_id;` },
          { t: 'blank', q: 'Read the prices as they stood at @before',
            code: T5_THEN + `\nSELECT game_id, price\nFROM prices FOR SYSTEM_TIME ___ OF @before\nORDER BY game_id;`, gaps: ['AS'],
            opts: ['AS', 'ALL', 'FROM', 'IN'],
            why: '`AS OF` is a single moment. `ALL` has nothing after it, and `FROM` goes with `TO`.' },
          { t: 'learn', h: 'Switching it off',
            md: 'A versioned table can’t be dropped, and nor can its history. Switching versioning off first turns them into two ordinary tables, which can then go.',
            code: T5_TABLE('prices', 'price') + `
ALTER TABLE prices
SET (SYSTEM_VERSIONING = OFF);
DROP TABLE prices;
DROP TABLE prices_history;` },
          { t: 'code', q: 'Show each game_id and its price as they were at @before, in game_id order.',
            starter: T5_THEN,
            must: [[/for\s+system_time\s+as\s+of\s+@before/i, 'Read the table `FOR SYSTEM_TIME AS OF @before`.']],
            nudge: 'Add one `SELECT` at the end, with `FOR SYSTEM_TIME AS OF @before` straight after the table’s name.',
            hint: '`SELECT game_id, price FROM prices FOR SYSTEM_TIME AS OF @before ORDER BY game_id;`',
            sol: T5_THEN + `
SELECT game_id, price
FROM prices FOR SYSTEM_TIME AS OF @before
ORDER BY game_id;` },
          { t: 'code', q: 'Game 2 has been deleted by mistake as well. Put it back with the price it had at @before, then show every game_id and price, in order.',
            starter: T5_THEN + `DELETE FROM prices WHERE game_id = 2;\n`,
            must: [[/insert\s+into[\s\S]*for\s+system_time\s+as\s+of\s+@before/i, 'Put it back with `INSERT INTO prices (game_id, price) SELECT … FROM prices FOR SYSTEM_TIME AS OF @before`.']],
            mustNot: [[/values\s*\(\s*2\s*,/i, 'Read the old price from the history, rather than typing it in.']],
            nudge: 'An `INSERT … SELECT`, reading game 2’s row as it was at @before. Then the `SELECT`.',
            hint: '`INSERT INTO prices (game_id, price) SELECT game_id, price FROM prices FOR SYSTEM_TIME AS OF @before WHERE game_id = 2;` then `SELECT game_id, price FROM prices ORDER BY game_id;`',
            sol: T5_THEN + `DELETE FROM prices WHERE game_id = 2;

INSERT INTO prices (game_id, price)
SELECT game_id, price
FROM prices FOR SYSTEM_TIME AS OF @before
WHERE game_id = 2;

SELECT game_id, price FROM prices
ORDER BY game_id;` }
        ]
      },
      {
        id: 't20l3', title: 'Build: prices with a memory', blurb: 'Three stages: a versioned price list, a sale, and a report of every change', build: true,
        steps: [
          { t: 'learn', h: 'Who changed the price, and when?',
            md: 'This is the last build of the SQL Server course. The shop keeps its prices in a system-versioned table, runs a sale on its Racing games, and then reports every change, with how long each price lasted, using a window over the history.\n\nIt’s built in three stages, and your script carries over from each stage to the next.',
            code: `SELECT id, title, genre, price\nFROM games\nORDER BY id;` },
          { t: 'code', q: 'Stage 1. Create a system-versioned table called shop_prices: game_id, an `INT` primary key; price, a required `INT`; and period columns valid_from and valid_to, keeping its history in dbo.shop_prices_history. Fill it with every game’s id and price from games, then show how many rows it has, in a column called games.', starter: ``,
            must: [[/system_versioning\s*=\s*on/i, 'Finish the table with `WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.shop_prices_history))`.'], [/insert\s+into\s+(\[?dbo\]?\s*\.\s*)?\[?shop_prices\]?\s*\([^)]*\)\s*select/i, 'Fill it with `INSERT INTO shop_prices (game_id, price) SELECT id, price FROM games;`.']],
            nudge: 'The table is the prices table from this unit, with its own name. An `INSERT … SELECT` copies every game in one go.',
            hint: 'The columns: `game_id INT PRIMARY KEY, price INT NOT NULL`, the two period columns, and `PERIOD FOR SYSTEM_TIME (valid_from, valid_to)`. Then `INSERT INTO shop_prices (game_id, price) SELECT id, price FROM games;` and `SELECT COUNT(*) AS games FROM shop_prices;`',
            sol: T5_P1 },
          { t: 'code', carry: true, q: 'Stage 2. An hour later, take 5 off every Racing game’s price. Keep the time in @during, a `DATETIME2(0)`, then two hours later put the prices back up by 5. Finally, show the game_id and price of games 2 and 4 as they were at @during.',
            starter: T5_P1 + `\n`, last: true,
            must: [[/waitfor\s+delay\s+'01:00(:00)?'/i, 'An hour later: `WAITFOR DELAY \'01:00:00\';`.'], [/waitfor\s+delay\s+'02:00(:00)?'/i, 'Two hours later: `WAITFOR DELAY \'02:00:00\';`.'], [/for\s+system_time\s+as\s+of\s+@during/i, 'Read the prices `FOR SYSTEM_TIME AS OF @during`.']],
            nudge: 'Each price change is an `UPDATE` with `WHERE game_id IN (SELECT id FROM games WHERE genre = \'Racing\')`. Keep the time between the two.',
            hint: '`WAITFOR DELAY \'01:00:00\';`, the first `UPDATE`, `DECLARE @during DATETIME2(0) = SYSUTCDATETIME();`, `WAITFOR DELAY \'02:00:00\';`, the second `UPDATE`, then `SELECT game_id, price FROM shop_prices FOR SYSTEM_TIME AS OF @during WHERE game_id IN (2, 4) ORDER BY game_id;`',
            sol: T5_P2 },
          { t: 'code', carry: true, q: 'Stage 3. Report every change. In a CTE called versions, read every version `FOR SYSTEM_TIME ALL`, with `LAG` for each game’s old_price and old_from, the price and valid_from of its version before. Then show title, old_price, new_price and after_mins, the minutes the old price lasted, for every change, in order of valid_from, then title.',
            starter: T5_P2 + `\n`, last: true,
            must: [[/for\s+system_time\s+all/i, 'Read every version with `FOR SYSTEM_TIME ALL`.'], [/\blag\s*\(\s*price\s*\)\s*over/i, 'Fetch the price before with `LAG(price) OVER (PARTITION BY game_id ORDER BY valid_from)`.'], [/datediff\s*\(\s*minute/i, 'Count the minutes with `DATEDIFF(minute, v.old_from, v.valid_from)`.']],
            nudge: 'A game’s first version has no price before it, so its old_price is NULL. Leave those rows out, and join games for the titles.',
            hint: 'In versions: `game_id, price, valid_from`, `LAG(price) OVER (PARTITION BY game_id ORDER BY valid_from) AS old_price` and the same for valid_from `AS old_from`, `FROM shop_prices FOR SYSTEM_TIME ALL`. Then join games, `WHERE v.old_price IS NOT NULL ORDER BY v.valid_from, g.title`.',
            sol: T5_P3,
            why: 'That completes Level 5, and the SQL Server course. The table keeps its own history, a moment in the past is one `AS OF` away, and a window turns the history into a report of who paid what, and for how long. From one `SELECT TOP 3` to here, that’s the T-SQL a working database developer reaches for every day.' }
        ]
      }
    ]
  }
);
