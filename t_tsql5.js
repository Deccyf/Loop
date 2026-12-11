// Tests for what the practice SQL Server gained for Level 5 of the SQL Server course, and for its words for broken rules: XACT_ABORT and XACT_STATE(), named transactions and
// savepoints, a procedure that upsets @@TRANCOUNT, recursive CTEs with SQL Server's own rules and limit, GENERATE_SERIES, REPLICATE, the
// RANGE rule, system-versioned temporal tables with FOR SYSTEM_TIME, and the practice clock that WAITFOR DELAY moves on.
// Run: node t_tsql5.js
const fs = require('fs'), vm = require('vm'), initSqlJs = require('./vendor/sql-asm.js');
const c = { console, window: {}, initSqlJs, setTimeout, clearTimeout, Promise }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'core.js', 'figs.js', 'courses.all.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), DB = vm.runInContext('COURSE_SQL.setup', c);
const CREDIT = DB + "CREATE TABLE credit (id INTEGER PRIMARY KEY, customer TEXT, balance INTEGER NOT NULL CHECK (balance >= 0));INSERT INTO credit VALUES (1,'Asha',50),(2,'Ben',20),(3,'Cleo',0);";
const STAFF = DB + "CREATE TABLE staff (id INT PRIMARY KEY, name VARCHAR(30), boss_id INT);INSERT INTO staff VALUES (1,'Ada',NULL),(2,'Ben',1),(3,'Cy',1),(4,'Di',2),(5,'Ed',4);";
const T = (name, col) => `CREATE TABLE ${name} (id INT PRIMARY KEY, ${col} INT, a DATETIME2(0) GENERATED ALWAYS AS ROW START, b DATETIME2(0) GENERATED ALWAYS AS ROW END, PERIOD FOR SYSTEM_TIME (a, b)) WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.${name}_h));\n`;
const SEND = 'UPDATE credit SET balance = balance + 80 WHERE id = 2;\nUPDATE credit SET balance = balance - 80 WHERE id = 1;\n';
let pass = 0, fail = 0;
const out = async (code, setup) => { const r = await K.tsql.run(code, { setup: setup || DB }); return r.screen + (r.err ? '\nERR ' + r.err : ''); };
const norm = s => s.replace(/\s*\|\s*/g, '|').replace(/[ \t]+\n/g, '\n');
async function has(name, code, bit, setup) { const got = await out(code, setup); if (norm(got).indexOf(norm(bit)) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got: ' + JSON.stringify(got.slice(-500))); } }
async function hasnt(name, code, bit, setup) { const got = await out(code, setup); if (norm(got).indexOf(norm(bit)) < 0) pass++; else { fail++; console.log('FAIL ' + name + ': should not show ' + JSON.stringify(bit) + '\n  got: ' + JSON.stringify(got.slice(-500))); } }

(async () => {
  /* ── XACT_STATE and XACT_ABORT ── */
  await has('no transaction: 0', 'PRINT XACT_STATE();', '0\n');
  await has('an open transaction: 1', 'BEGIN TRAN;\nPRINT XACT_STATE();\nROLLBACK;', '1\n');
  await has('a broken rule leaves it alive', 'BEGIN TRY\nBEGIN TRAN;\n' + SEND + 'COMMIT;\nEND TRY\nBEGIN CATCH\nPRINT XACT_STATE();\nPRINT ERROR_NUMBER();\nROLLBACK;\nEND CATCH;', '(1 row affected)\n1\n547\n', CREDIT);
  await has('committing it keeps half', 'BEGIN TRY\nBEGIN TRAN;\n' + SEND + 'COMMIT;\nEND TRY\nBEGIN CATCH\nCOMMIT;\nEND CATCH;\nSELECT balance FROM credit WHERE id = 2;', 'balance\n100', CREDIT);
  await has('XACT_ABORT ON dooms it', 'SET XACT_ABORT ON;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'COMMIT;\nEND TRY\nBEGIN CATCH\nPRINT XACT_STATE();\nROLLBACK;\nEND CATCH;\nSELECT balance FROM credit WHERE id = 2;', '-1\n\nbalance\n20', CREDIT);
  await has('a doomed transaction can’t commit', 'SET XACT_ABORT ON;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'END TRY\nBEGIN CATCH\nCOMMIT;\nEND CATCH;', 'ERR TSql: The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', CREDIT);
  await has('nor write', 'SET XACT_ABORT ON;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'END TRY\nBEGIN CATCH\nUPDATE credit SET balance = 1;\nEND CATCH;', 'cannot support operations that write to the log file', CREDIT);
  await has('but it can read', 'SET XACT_ABORT ON;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'END TRY\nBEGIN CATCH\nSELECT COUNT(*) AS n FROM credit;\nROLLBACK;\nEND CATCH;', 'n\n3', CREDIT);
  await has('a doomed transaction at the end of the batch', 'SET XACT_ABORT ON;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'END TRY\nBEGIN CATCH\nPRINT 1;\nEND CATCH;', 'ERR TSql: Uncommittable transaction is detected at the end of the batch. The transaction is rolled back.', CREDIT);
  await has('XACT_ABORT OFF again', 'SET XACT_ABORT ON;\nSET XACT_ABORT OFF;\nBEGIN TRY\nBEGIN TRAN;\n' + SEND + 'END TRY\nBEGIN CATCH\nPRINT XACT_STATE();\nROLLBACK;\nEND CATCH;', '(1 row affected)\n1\n', CREDIT);

  /* ── nesting, names and savepoints ── */
  await has('an inner COMMIT only counts down', 'BEGIN TRAN;\nBEGIN TRAN;\nPRINT @@TRANCOUNT;\nCOMMIT;\nPRINT @@TRANCOUNT;\nROLLBACK;\nPRINT @@TRANCOUNT;', '2\n1\n0\n');
  await has('statements after BEGIN TRAN with no semicolons', 'BEGIN TRAN\nUPDATE games SET price = 1 WHERE id = 1\nCOMMIT\nSELECT price FROM games WHERE id = 1', 'price\n1');
  await has('a savepoint undoes part', 'BEGIN TRAN;\nUPDATE credit SET balance = 5 WHERE id = 1;\nSAVE TRANSACTION s1;\nUPDATE credit SET balance = 6 WHERE id = 2;\nROLLBACK TRANSACTION s1;\nPRINT @@TRANCOUNT;\nCOMMIT;\nSELECT balance FROM credit ORDER BY id;', '1\n\nbalance\n5\n20\n0', CREDIT);
  await has('SAVE TRAN with no transaction', 'SAVE TRAN s1;', 'ERR TSql: Cannot issue SAVE TRANSACTION when there is no active transaction.');
  await has('no such savepoint', 'BEGIN TRAN;\nROLLBACK TRAN nope;', 'ERR TSql: Cannot roll back nope. No transaction or savepoint of that name was found.');
  await has('names are matched with their capitals', 'BEGIN TRAN;\nSAVE TRAN Mark;\nROLLBACK TRAN mark;', 'Cannot roll back mark.');
  await has('only the outer transaction’s name', 'BEGIN TRAN outer_t;\nBEGIN TRAN inner_t;\nROLLBACK TRAN inner_t;', 'Cannot roll back inner_t.');
  await has('the outer name rolls back everything', 'BEGIN TRAN outer_t;\nBEGIN TRAN inner_t;\nROLLBACK TRAN outer_t;\nPRINT @@TRANCOUNT;', '0\n');
  await has('no going back to a savepoint once doomed', 'SET XACT_ABORT ON;\nBEGIN TRAN;\nSAVE TRAN s1;\nBEGIN TRY\nUPDATE credit SET balance = -1 WHERE id = 1;\nEND TRY\nBEGIN CATCH\nROLLBACK TRAN s1;\nEND CATCH;', 'ERR TSql: The current transaction cannot be committed and cannot be rolled back to a savepoint. Roll back the entire transaction.', CREDIT);
  await has('a procedure that rolls back its caller', 'CREATE PROCEDURE p AS BEGIN ROLLBACK; END;\nGO\nBEGIN TRAN;\nEXEC p;', 'ERR TSql: Transaction count after EXECUTE indicates a mismatching number of BEGIN and COMMIT statements. Previous count = 1, current count = 0.');
  await has('and its number', 'CREATE PROCEDURE p AS BEGIN BEGIN TRAN; END;\nGO\nBEGIN TRY\nEXEC p;\nEND TRY\nBEGIN CATCH\nPRINT ERROR_NUMBER();\nEND CATCH;\nROLLBACK;', '266\n');
  await has('a balanced procedure is fine', 'CREATE PROCEDURE p AS BEGIN BEGIN TRAN; COMMIT; END;\nGO\nBEGIN TRAN;\nEXEC p;\nPRINT @@TRANCOUNT;\nCOMMIT;', '1\n');

  /* ── recursive CTEs ── */
  const ORG = "WITH org AS (\nSELECT id, name, 0 AS lvl FROM staff WHERE boss_id IS NULL\nUNION ALL\nSELECT s.id, s.name, o.lvl + 1 FROM staff s JOIN org o ON s.boss_id = o.id\n)\n";
  await has('an org chart', ORG + 'SELECT name, lvl FROM org ORDER BY lvl, name;', 'name|lvl\nAda|0\nBen|1\nCy|1\nDi|2\nEd|3', STAFF);
  await has('SELECT * leaves the level counter out', ORG + 'SELECT * FROM org ORDER BY id;', 'id|name|lvl\n1|Ada|0', STAFF);
  await has('a column list', "WITH n (x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 3) SELECT x FROM n;", 'x\n1\n2\n3');
  await has('101 rows is within the limit', 'WITH n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 101) SELECT COUNT(*) AS c FROM n;', 'c\n101');
  await has('102 rows is not', 'WITH n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 102) SELECT COUNT(*) AS c FROM n;', 'ERR TSql: The statement terminated. The maximum recursion 100 has been exhausted before statement completion.');
  await has('MAXRECURSION raises it', 'WITH n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 500) SELECT COUNT(*) AS c FROM n OPTION (MAXRECURSION 499);', 'c\n500');
  await has('MAXRECURSION lowers it', 'WITH n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT COUNT(*) AS c FROM n OPTION (MAXRECURSION 3);', 'The maximum recursion 3 has been exhausted');
  await has('the limit has a number', 'BEGIN TRY\nWITH n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n) SELECT x FROM n;\nEND TRY\nBEGIN CATCH\nPRINT ERROR_NUMBER();\nEND CATCH;', '530\n');
  await has('MAXRECURSION has a ceiling', 'WITH n AS (SELECT 1 AS x) SELECT x FROM n OPTION (MAXRECURSION 40000);', 'The value 40000 specified for the MAXRECURSION option exceeds the allowed maximum of 32767.');
  await has('no word RECURSIVE', 'WITH RECURSIVE n AS (SELECT 1 AS x) SELECT x FROM n;', "ERR TSql: Incorrect syntax near 'n'.");
  await has('UNION ALL, not UNION', 'WITH n AS (SELECT 1 AS x UNION SELECT x + 1 FROM n WHERE x < 3) SELECT x FROM n;', "Recursive common table expression 'n' does not contain a top-level UNION ALL operator.");
  await has('no anchor', 'WITH n AS (SELECT x + 1 AS x FROM n) SELECT x FROM n;', 'No anchor member was found in recursive query "n".');
  await has('no outer join', ORG.replace('JOIN org o', 'LEFT JOIN org o') + 'SELECT name FROM org;', "Outer join is not allowed in the recursive part of a recursive common table expression 'org'.", STAFF);
  await has('no grouping', "WITH n AS (SELECT 1 AS x UNION ALL SELECT MAX(x) + 1 FROM n WHERE x < 3) SELECT x FROM n;", 'GROUP BY, HAVING, or aggregate functions are not allowed in the recursive part');
  await has('no DISTINCT', "WITH n AS (SELECT 1 AS x UNION ALL SELECT DISTINCT x + 1 FROM n WHERE x < 3) SELECT x FROM n;", 'DISTINCT operator is not allowed in the recursive part');
  await has('every column needs a name', "WITH n AS (SELECT 1 UNION ALL SELECT 2 FROM n WHERE 1 = 0) SELECT * FROM n;", "No column name was specified for column 1 of 'n'.");
  await has('a path that grows needs a CAST', "WITH org AS (SELECT id, name AS path FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, o.path + ' > ' + s.name FROM staff s JOIN org o ON s.boss_id = o.id) SELECT path FROM org;", 'Types don\'t match between the anchor and the recursive part in column "path" of recursive query "org".', STAFF);
  await has('a CAST in one half only', "WITH org AS (SELECT id, CAST(name AS VARCHAR(100)) AS path FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, o.path + ' > ' + s.name FROM staff s JOIN org o ON s.boss_id = o.id) SELECT path FROM org;", "Types don't match", STAFF);
  await has('two different CASTs', "WITH org AS (SELECT id, CAST(name AS VARCHAR(100)) AS path FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, CAST(o.path + ' > ' + s.name AS NVARCHAR(100)) FROM staff s JOIN org o ON s.boss_id = o.id) SELECT path FROM org;", "Types don't match", STAFF);
  await has('the same CAST in both', "WITH org AS (SELECT id, CAST(name AS VARCHAR(100)) AS path FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, CAST(o.path + ' > ' + s.name AS VARCHAR(100)) FROM staff s JOIN org o ON s.boss_id = o.id) SELECT path FROM org ORDER BY path;", 'path\nAda\nAda > Ben\nAda > Ben > Di\nAda > Ben > Di > Ed\nAda > Cy', STAFF);
  await has('VARCHAR(MAX) in the anchor is enough', "WITH org AS (SELECT id, CAST(name AS VARCHAR(MAX)) AS path FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, o.path + '/' + s.name FROM staff s JOIN org o ON s.boss_id = o.id) SELECT COUNT(*) AS n FROM org;", 'n\n5', STAFF);
  await has('a text literal in the anchor', "WITH org AS (SELECT id, 'top' AS boss FROM staff WHERE boss_id IS NULL UNION ALL SELECT s.id, o.boss FROM staff s JOIN org o ON s.boss_id = o.id) SELECT boss FROM org;", "Types don't match", STAFF);
  await has('numbers that grow are fine', "WITH n AS (SELECT 1 AS x, 0 AS lvl UNION ALL SELECT x * 2, lvl + 1 FROM n WHERE lvl < 3) SELECT x FROM n;", 'x\n1\n2\n4\n8');
  await has('a CTE can’t be sorted', 'WITH c AS (SELECT title FROM games ORDER BY title) SELECT title FROM c;', 'The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions');
  await has('a CTE with TOP can', 'WITH c AS (SELECT TOP 1 title FROM games ORDER BY price) SELECT title FROM c;', 'title\nBlock Party');
  await has('a plain CTE is untouched', 'WITH c AS (SELECT genre, COUNT(*) AS n FROM games GROUP BY genre) SELECT genre, n FROM c WHERE n > 2;', 'genre|n\nPuzzle|3');

  /* ── GENERATE_SERIES, REPLICATE, joining text ── */
  await has('GENERATE_SERIES', 'SELECT value FROM GENERATE_SERIES(1, 3);', 'value\n1\n2\n3');
  await has('GENERATE_SERIES with a step', 'SELECT value FROM GENERATE_SERIES(10, 1, -4) AS s;', 'value\n10\n6\n2');
  await has('GENERATE_SERIES going down', 'SELECT COUNT(*) AS n FROM GENERATE_SERIES(5, 1);', 'n\n5');
  await has('dates from GENERATE_SERIES', "DECLARE @d DATE = '2024-02-28';\nSELECT DATEADD(day, value, @d) AS d FROM GENERATE_SERIES(0, 2);", 'd\n2024-02-28\n2024-02-29\n2024-03-01');
  await has('REPLICATE, joined with +', "SELECT REPLICATE('ab', 3) + '!' AS r;", 'r\nababab!');
  await has('+ inside a CAST joins text', "SELECT CAST('a' + 'b' AS VARCHAR(5)) AS x;", 'x\nab');
  await has('a CAST to text joins with +', "SELECT CAST(id AS VARCHAR(5)) + title AS x FROM games WHERE id = 1;", 'x\n1Pixel Quest');

  /* ── frames ── */
  await has('RANGE with a number', 'SELECT SUM(copies) OVER (ORDER BY sold_on RANGE BETWEEN 2 PRECEDING AND CURRENT ROW) AS x FROM sales;', 'ERR TSql: RANGE is only supported with UNBOUNDED and CURRENT ROW window frame delimiters.');
  await has('RANGE to UNBOUNDED is fine', 'SELECT TOP 2 SUM(copies) OVER (ORDER BY sold_on RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS x FROM sales ORDER BY sold_on;', 'x\n3\n5');
  await has('ROWS with a number is fine', 'SELECT TOP 2 SUM(copies) OVER (ORDER BY sold_on ROWS 1 PRECEDING) AS x FROM sales ORDER BY sold_on;', 'x\n3\n5');
  await has('a named window', 'SELECT TOP 1 genre, MAX(price) OVER w AS top_price FROM games WINDOW w AS (PARTITION BY genre) ORDER BY genre;', 'genre|top_price\nAction|30');

  /* ── temporal tables ── */
  await has('a versioned table fills its period columns', T('p', 'v') + 'INSERT INTO p (id, v) VALUES (1, 10);\nSELECT b FROM p;', 'b\n9999-12-31 23:59:59');
  await has('an UPDATE keeps the old version', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nWAITFOR DELAY '00:10:00';\nUPDATE p SET v = 11;\nSELECT v, DATEDIFF(minute, a, b) AS mins FROM p_h;", 'v|mins\n10|10');
  await has('a DELETE does too', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nDELETE FROM p;\nSELECT COUNT(*) AS n FROM p_h;", 'n\n1');
  await has('AS OF', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nDECLARE @t DATETIME2(0) = SYSUTCDATETIME();\nWAITFOR DELAY '00:01:00';\nUPDATE p SET v = 11;\nSELECT v FROM p FOR SYSTEM_TIME AS OF @t;", 'v\n10');
  await has('ALL', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nWAITFOR DELAY '00:01:00';\nUPDATE p SET v = 11;\nSELECT v FROM p FOR SYSTEM_TIME ALL ORDER BY a;", 'v\n10\n11');
  await hasnt('a version that lasted no time is left out', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nWAITFOR DELAY '00:01:00';\nBEGIN TRAN;\nUPDATE p SET v = 11;\nUPDATE p SET v = 12;\nCOMMIT;\nSELECT v FROM p FOR SYSTEM_TIME ALL ORDER BY a;", '11');
  await has('FROM … TO', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nDECLARE @t DATETIME2(0) = SYSUTCDATETIME();\nWAITFOR DELAY '00:01:00';\nUPDATE p SET v = 11;\nSELECT COUNT(*) AS n FROM p FOR SYSTEM_TIME FROM @t TO SYSUTCDATETIME();", 'n\n2');
  await has('CONTAINED IN', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nWAITFOR DELAY '00:01:00';\nUPDATE p SET v = 11;\nSELECT v FROM p FOR SYSTEM_TIME CONTAINED IN (DATEADD(hour, -1, SYSUTCDATETIME()), SYSUTCDATETIME()) AS x;", 'v\n10');
  await has('putting a row back', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nDECLARE @t DATETIME2(0) = SYSUTCDATETIME();\nWAITFOR DELAY '00:01:00';\nDELETE FROM p;\nINSERT INTO p (id, v) SELECT id, v FROM p FOR SYSTEM_TIME AS OF @t;\nSELECT v FROM p;", 'v\n10');
  await has('the period columns are SQL Server’s', T('p', 'v') + "INSERT INTO p (id, v) VALUES (1, 10);\nUPDATE p SET a = '2020-01-01';", "ERR TSql: Cannot update GENERATED ALWAYS columns in table 'Shop.dbo.p'.");
  await has('even in an INSERT', T('p', 'v') + "INSERT INTO p (id, v, a) VALUES (1, 10, '2020-01-01');", "ERR TSql: Cannot insert an explicit value into a GENERATED ALWAYS column in table 'Shop.dbo.p'. Use INSERT with a column list to exclude the GENERATED ALWAYS column, or insert a DEFAULT into GENERATED ALWAYS column.");
  await has('DEFAULT is allowed', T('p', 'v') + "INSERT INTO p VALUES (1, 10, DEFAULT, DEFAULT);\nSELECT v FROM p;", 'v\n10');
  await has('too few values', T('p', 'v') + "INSERT INTO p VALUES (1, 10);", 'ERR TSql: Column name or number of supplied values does not match table definition.');
  await has('the history is read-only', T('p', 'v') + 'DELETE FROM p_h;', "ERR TSql: Cannot delete rows from a temporal history table 'Shop.dbo.p_h'.");
  await has('and can’t be added to', T('p', 'v') + 'INSERT INTO p_h (id, v) VALUES (1, 1);', "Cannot insert rows in a temporal history table 'Shop.dbo.p_h'.");
  await has('the table can’t be dropped', T('p', 'v') + 'DROP TABLE p;', "ERR TSql: Drop table operation failed on table 'Shop.dbo.p' because it is not a supported operation on system-versioned temporal tables.");
  await has('until versioning is off', T('p', 'v') + 'ALTER TABLE p SET (SYSTEM_VERSIONING = OFF);\nDROP TABLE p;\nDROP TABLE p_h;\nSELECT 1 AS gone;', 'gone\n1');
  await has('a temporal table needs a primary key', "CREATE TABLE p (id INT, a DATETIME2 GENERATED ALWAYS AS ROW START, b DATETIME2 GENERATED ALWAYS AS ROW END, PERIOD FOR SYSTEM_TIME (a, b)) WITH (SYSTEM_VERSIONING = ON);", "System versioned temporal table 'Shop.dbo.p' must have primary key defined.");
  await has('FOR SYSTEM_TIME on an ordinary table', 'SELECT title FROM games FOR SYSTEM_TIME ALL;', "Temporal FOR SYSTEM_TIME clause can only be used with system-versioned tables. 'Shop.dbo.games' is not a system-versioned table.");
  await has('DATETIME2(7) keeps seven places', "CREATE TABLE p (id INT PRIMARY KEY, a DATETIME2 GENERATED ALWAYS AS ROW START, b DATETIME2 GENERATED ALWAYS AS ROW END, PERIOD FOR SYSTEM_TIME (a, b)) WITH (SYSTEM_VERSIONING = ON);\nINSERT INTO p (id) VALUES (1);\nSELECT b FROM p;", 'b\n9999-12-31 23:59:59.9999999');

  /* ── the practice clock ── */
  await has('WAITFOR moves the clock', "DECLARE @a DATETIME2 = SYSUTCDATETIME();\nWAITFOR DELAY '01:30:00';\nPRINT DATEDIFF(minute, @a, SYSUTCDATETIME());", '90\n');
  await has('GETDATE moves with it', "DECLARE @a DATETIME = GETDATE();\nWAITFOR DELAY '02:00:00';\nPRINT DATEDIFF(hour, @a, GETDATE());", '2\n');
  await has('a bad time', "WAITFOR DELAY 'soon';", "ERR TSql: Incorrect time syntax in time string 'soon' used with WAITFOR.");
  await has('DATETIME2(0) to the second', "DECLARE @d DATETIME2(0) = '2024-03-01 10:15:30.75';\nPRINT @d;", '2024-03-01 10:15:30\n');
  await has('DATETIME2 to seven places', "DECLARE @d DATETIME2 = '2024-03-01';\nPRINT @d;", '2024-03-01 00:00:00.0000000\n');

  /* ── broken rules, in SQL Server's words (Msg 547, 2627, 2601 and 515): the rule's name, then the database, table and column ── */
  const ORD = 'CREATE TABLE orders (id INT IDENTITY(1,1) PRIMARY KEY, game_id INT NOT NULL REFERENCES games(id), qty INT NOT NULL CHECK (qty > 0));\n';
  await has('an unnamed CHECK, with a name of SQL Server’s making', ORD + 'INSERT INTO orders (game_id, qty) VALUES (1, 0);', 'ERR TSql: The INSERT statement conflicted with the CHECK constraint "CK__orders__qty__F0A21F42". The conflict occurred in database "Shop", table "dbo.orders", column \'qty\'.');
  await has('a named CHECK', 'CREATE TABLE o (id INT PRIMARY KEY, qty INT CONSTRAINT ck_o_qty CHECK (qty > 0));\nINSERT INTO o VALUES (1, -3);', 'conflicted with the CHECK constraint "ck_o_qty". The conflict occurred in database "Shop", table "dbo.o", column \'qty\'.');
  await has('a CHECK across columns names no column', "CREATE TABLE bk (id INT PRIMARY KEY, a DATE, b DATE, CONSTRAINT ck_bk CHECK (b >= a));\nINSERT INTO bk VALUES (1, '2026-03-10', '2026-03-08');", 'conflicted with the CHECK constraint "ck_bk". The conflict occurred in database "Shop", table "dbo.bk".');
  await has('an UPDATE that breaks a CHECK, caught', 'BEGIN TRY\n' + SEND + 'END TRY\nBEGIN CATCH\nPRINT ERROR_MESSAGE();\nPRINT ERROR_NUMBER();\nEND CATCH;', 'The UPDATE statement conflicted with the CHECK constraint "CK__credit__balan__F4F37756". The conflict occurred in database "Shop", table "dbo.credit", column \'balance\'.\n547\n', CREDIT);
  await has('a row that points at nothing', ORD + 'INSERT INTO orders (game_id, qty) VALUES (99, 1);', 'The INSERT statement conflicted with the FOREIGN KEY constraint "FK__orders__game___AD52288B". The conflict occurred in database "Shop", table "dbo.games", column \'id\'.');
  await has('a row still pointed at', ORD + 'INSERT INTO orders (game_id, qty) VALUES (6, 1);\nDELETE FROM games WHERE id = 6;', 'The DELETE statement conflicted with the REFERENCE constraint "FK__orders__game___AD52288B". The conflict occurred in database "Shop", table "dbo.orders", column \'game_id\'.');
  await has('a named foreign key', 'CREATE TABLE r (id INT PRIMARY KEY, game_id INT CONSTRAINT fk_r_game REFERENCES games(id));\nINSERT INTO r VALUES (1, 42);', 'FOREIGN KEY constraint "fk_r_game"');
  await has('a primary key twice', "INSERT INTO studios VALUES (2, 'Tall Ship', 'Norway');", "ERR TSql: Violation of PRIMARY KEY constraint 'PK__studios__761D6D63543ED32E'. Cannot insert duplicate key in object 'dbo.studios'. The duplicate key value is (2).");
  await has('a UNIQUE value twice', "CREATE TABLE m (id INT IDENTITY(1,1) PRIMARY KEY, email VARCHAR(60) UNIQUE);\nINSERT INTO m (email) VALUES ('a@x.example'), ('b@x.example'), ('a@x.example');", "Violation of UNIQUE KEY constraint 'UQ__m__");
  await has('… with the value', "CREATE TABLE m (id INT IDENTITY(1,1) PRIMARY KEY, email VARCHAR(60) UNIQUE);\nINSERT INTO m (email) VALUES ('a@x.example'), ('b@x.example'), ('a@x.example');", "Cannot insert duplicate key in object 'dbo.m'. The duplicate key value is (a@x.example).");
  await has('a unique index', "CREATE TABLE u (a INT, c VARCHAR(5));\nCREATE UNIQUE INDEX ix_c ON u (c);\nINSERT INTO u VALUES (1, 'x'), (2, 'x');", "Cannot insert duplicate key row in object 'dbo.u' with unique index 'ix_c'. The duplicate key value is (x).");
  await has('its number is 2601', "CREATE TABLE u (a INT, c VARCHAR(5));\nCREATE UNIQUE INDEX ix_c ON u (c);\nBEGIN TRY\nINSERT INTO u VALUES (1, 'x'), (2, 'x');\nEND TRY\nBEGIN CATCH\nPRINT ERROR_NUMBER();\nEND CATCH;", '2601\n');
  await has('a missing value', 'CREATE TABLE g2 (id INT PRIMARY KEY, guest VARCHAR(40) NOT NULL);\nINSERT INTO g2 VALUES (1, NULL);', "Cannot insert the value NULL into column 'guest', table 'Shop.dbo.g2'; column does not allow nulls. INSERT fails.");
  await has('an UPDATE through an alias names the real table', 'UPDATE c SET c.balance = -5 FROM credit c WHERE c.id = 1;', 'table "dbo.credit", column \'balance\'', CREDIT);

  /* ── SQL Server's own words, and the engine's explanation under them as a tip ── */
  const tip = async (code) => { const r = await K.tsql.run(code, { setup: DB }); const f = K.tsql.friendly(r.err, code); return f.detail + ' | ' + f.tip; };
  const tipIs = async (name, code, want) => { const got = await tip(code); if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + want + '\n  got:  ' + got); } };
  await tipIs('LIMIT', 'SELECT title FROM games LIMIT 2;', "Incorrect syntax near 'LIMIT'. | SQL Server uses TOP, or OFFSET with FETCH.");
  await tipIs('LENGTH', 'SELECT LENGTH(title) FROM games;', "'LENGTH' is not a recognized built-in function name. | In T-SQL it’s LEN.");
  await tipIs('your own function, without dbo.', 'CREATE FUNCTION dbo.pb (@p INT) RETURNS INT AS BEGIN RETURN @p; END;\nGO\nSELECT pb(price) FROM games;', "'pb' is not a recognized built-in function name. | A function of your own is called with its schema in front: dbo.pb(…).");
  await has('ERROR_MESSAGE gives SQL Server’s words only', 'BEGIN TRY\nEXEC (\'SELECT title FROM games LIMIT 2\');\nEND TRY\nBEGIN CATCH\nPRINT ERROR_MESSAGE();\nEND CATCH;', "Incorrect syntax near 'LIMIT'.\n");

  console.log(pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('crashed:', e); process.exit(2); });
