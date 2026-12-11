/* SQL Server, Level 4 (units 13 to 16): triggers, JSON in and out, functions of your own, and dynamic SQL done safely.
   The practice server gained AFTER triggers with inserted and deleted, FOR JSON, OPENJSON and the JSON functions, scalar and
   inline table-valued functions, EXEC (@sql), sp_executesql, QUOTENAME and ERROR_NUMBER for this level. */
var T4_LOG = COURSE_SQL.setup + "CREATE TABLE game_log (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id INTEGER, note TEXT);";
var T4_STUDIO_LOG = COURSE_SQL.setup + "CREATE TABLE studio_log (id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER, name TEXT);";
var T4_SALE_LOG = COURSE_SQL.setup + "CREATE TABLE sale_log (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id INTEGER, copies INTEGER);";
var T4_NAMES = COURSE_SQL.setup + "CREATE TABLE studio_names (id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER, old_name TEXT, new_name TEXT);";
var T4_GONE = COURSE_SQL.setup + "CREATE TABLE games_gone (id INTEGER, title TEXT, price INTEGER);";
var T4_HIST = COURSE_SQL.setup + "CREATE TABLE price_history (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id INTEGER, old_price INTEGER, new_price INTEGER);";
var T4_WEB = COURSE_SQL.setup + "CREATE TABLE web_orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer TEXT, game_id INTEGER, qty INTEGER);";
var T4_ROOK = COURSE_SQL.setup + "INSERT INTO games VALUES (9, 'Rook''s Gambit', 'Puzzle', 2002, 14, 1);";

var T4_ADDED = `CREATE TRIGGER trg_game_added\nON games\nAFTER INSERT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO game_log (game_id, note)\n  SELECT id, 'Added ' + title\n  FROM inserted;\nEND;\nGO\n`;
var T4_BAND = `CREATE FUNCTION dbo.price_band (@price INT)\nRETURNS VARCHAR(10)\nAS\nBEGIN\n  IF @price < 12 RETURN 'Budget';\n  IF @price < 20 RETURN 'Standard';\n  RETURN 'Premium';\nEND;\nGO\n`;
var T4_FROM = `CREATE FUNCTION dbo.games_from (@studio INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT id, title, genre, price\n  FROM games\n  WHERE studio_id = @studio\n);\nGO\n`;
var T4_ORDER = `DECLARE @order NVARCHAR(MAX) = N'{\n  "customer": "Sam",\n  "lines": [\n    {"game": 3, "qty": 2},\n    {"game": 6, "qty": 1}\n  ]\n}';\n`;
var T4_FEED = `DECLARE @feed NVARCHAR(MAX) = N'{\n  "customer": "Sam",\n  "lines": [\n    {"game": 3, "qty": 2},\n    {"game": 42, "qty": 1},\n    {"game": 6, "qty": 1}\n  ]\n}';\n`;

/* The builds: each stage's model answer is the next stage's starting script */
var T4_H1 = `CREATE TRIGGER trg_price_history\nON games\nAFTER UPDATE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO price_history\n    (game_id, old_price, new_price)\n  SELECT d.id, d.price, i.price\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id\n  WHERE i.price <> d.price;\nEND;\nGO\n\nUPDATE games SET price = price - 5\nWHERE genre = 'Racing';\n\nUPDATE games SET year = 2002\nWHERE id = 5;`;
var T4_H2 = T4_H1.replace(`\n\nUPDATE games SET price = price - 5`, `\n\nCREATE TRIGGER trg_price_floor\nON games\nAFTER UPDATE\nAS\nBEGIN\n  IF EXISTS (SELECT * FROM inserted\n             WHERE price < 5)\n    THROW 50001, 'Prices start at 5', 1;\nEND;\nGO\n\nUPDATE games SET price = price - 5`) +
  `\n\nBEGIN TRY\n  UPDATE games SET price = price - 6\n  WHERE genre = 'Puzzle';\nEND TRY\nBEGIN CATCH\n  PRINT ERROR_MESSAGE();\nEND CATCH;`;
var T4_H3 = T4_H2.replace(`\n\nUPDATE games SET price = price - 5`, `\n\nCREATE TRIGGER trg_price_withdrawn\nON games\nAFTER DELETE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO price_history\n    (game_id, old_price, new_price)\n  SELECT id, price, NULL\n  FROM deleted;\nEND;\nGO\n\nUPDATE games SET price = price - 5`) +
  `\n\nDELETE FROM games WHERE id = 2;`;

var T4_J1 = T4_FEED + `\nSELECT\n  JSON_VALUE(@feed, '$.customer') AS customer,\n  game, qty\nFROM OPENJSON(@feed, '$.lines')\nWITH (game INT, qty INT);`;
var T4_J2 = T4_J1 + `\n\nINSERT INTO web_orders (customer, game_id, qty)\nSELECT JSON_VALUE(@feed, '$.customer'),\n  l.game, l.qty\nFROM OPENJSON(@feed, '$.lines')\nWITH (game INT, qty INT) AS l\nJOIN games g ON g.id = l.game;`;
var T4_J3 = T4_J2 + `\n\nSELECT o.id, g.title, o.qty\nFROM web_orders o\nJOIN games g ON g.id = o.game_id\nORDER BY o.id\nFOR JSON PATH, ROOT('accepted');`;

var T4_F1 = `CREATE FUNCTION dbo.sale_price\n  (@price INT, @off INT)\nRETURNS INT\nAS\nBEGIN\n  RETURN @price - @price * @off / 100;\nEND;\nGO\n\nSELECT title, price,\n  dbo.sale_price(price, 25) AS sale\nFROM games\nWHERE genre = 'Racing'\nORDER BY title;`;
var T4_F2 = T4_F1.replace(`\n\nSELECT title, price,`, `\n\nCREATE FUNCTION dbo.deals\n  (@genre VARCHAR(20), @off INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT id, title, price,\n    dbo.sale_price(price, @off) AS sale\n  FROM games\n  WHERE genre = @genre\n);\nGO\n\nSELECT title, price,`) +
  `\n\nSELECT * FROM dbo.deals('Puzzle', 50)\nORDER BY sale;`;
var T4_F3 = T4_F2 + `\n\nSELECT title, sale\nFROM dbo.deals('Adventure', 20)\nORDER BY sale\nFOR JSON PATH, ROOT('deals');`;

var T4_S1 = `CREATE PROCEDURE find_games\n  @genre NVARCHAR(50) = NULL,\n  @max INT = NULL\nAS\nBEGIN\n  DECLARE @sql NVARCHAR(MAX) =\n    N'SELECT title, genre, price FROM games\n      WHERE 1 = 1';\n  IF @genre IS NOT NULL\n    SET @sql += N' AND genre = @g';\n  IF @max IS NOT NULL\n    SET @sql += N' AND price <= @m';\n  SET @sql += N' ORDER BY title';\n  EXEC sp_executesql @sql,\n    N'@g NVARCHAR(50), @m INT',\n    @g = @genre, @m = @max;\nEND;\nGO\n\nEXEC find_games @genre = N'Racing', @max = 20;`;
var T4_S2 = `CREATE PROCEDURE find_games\n  @genre NVARCHAR(50) = NULL,\n  @max INT = NULL,\n  @sort NVARCHAR(50) = N'title'\nAS\nBEGIN\n  IF @sort NOT IN (N'title', N'genre', N'price')\n    THROW 50001,\n      'Sort by title, genre or price', 1;\n  DECLARE @sql NVARCHAR(MAX) =\n    N'SELECT title, genre, price FROM games\n      WHERE 1 = 1';\n  IF @genre IS NOT NULL\n    SET @sql += N' AND genre = @g';\n  IF @max IS NOT NULL\n    SET @sql += N' AND price <= @m';\n  SET @sql += N' ORDER BY ' + QUOTENAME(@sort);\n  EXEC sp_executesql @sql,\n    N'@g NVARCHAR(50), @m INT',\n    @g = @genre, @m = @max;\nEND;\nGO\n\nEXEC find_games @genre = N'Racing', @max = 20;\nEXEC find_games @genre = N'Puzzle',\n  @sort = N'price';`;
var T4_S3 = `CREATE PROCEDURE find_games\n  @genre NVARCHAR(50) = NULL,\n  @max INT = NULL,\n  @sort NVARCHAR(50) = N'title',\n  @q NVARCHAR(50) = NULL\nAS\nBEGIN\n  IF @sort NOT IN (N'title', N'genre', N'price')\n    THROW 50001,\n      'Sort by title, genre or price', 1;\n  DECLARE @sql NVARCHAR(MAX) =\n    N'SELECT title, genre, price FROM games\n      WHERE 1 = 1';\n  IF @genre IS NOT NULL\n    SET @sql += N' AND genre = @g';\n  IF @max IS NOT NULL\n    SET @sql += N' AND price <= @m';\n  IF @q IS NOT NULL\n    SET @sql += N' AND title LIKE @p';\n  SET @sql += N' ORDER BY ' + QUOTENAME(@sort);\n  DECLARE @pattern NVARCHAR(60) =\n    N'%' + @q + N'%';\n  EXEC sp_executesql @sql,\n    N'@g NVARCHAR(50), @m INT, @p NVARCHAR(60)',\n    @g = @genre, @m = @max, @p = @pattern;\nEND;\nGO\n\nEXEC find_games @genre = N'Racing', @max = 20;\nEXEC find_games @genre = N'Puzzle',\n  @sort = N'price';\nEXEC find_games @q = N'er', @sort = N'price';`;
var T4_GLUED = [/'''\s*\+\s*@\w+|''%'\s*\+\s*@q\b|\+\s*@(genre|max)\b|@(genre|max)\s*\+|(cast|convert|str)\s*\([^)]*@max\b/i, 'A value is being glued into the text. Name a parameter in the query, such as `@g`, and pass the value in through `sp_executesql`.'];

COURSE_TSQL.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 't13', title: 'Tables that react',
    lessons: [
      {
        id: 't13l1', title: 'Triggers that keep a record', blurb: 'AFTER INSERT, and the inserted table',
        steps: [
          { t: 'learn', h: 'Code that runs by itself',
            md: 'A trigger is a piece of T-SQL that belongs to a table. Nobody runs it with `EXEC`. SQL Server runs it by itself, straight after rows are added, changed or removed.\n\nThis one writes a line in game_log whenever a game is added. Like a view, `CREATE TRIGGER` has to start its batch, so `GO` marks where it ends.\n\nThere are two `(1 row affected)` lines. One of them is the trigger’s own `INSERT`: more on that shortly.',
            setup: T4_LOG, code: `CREATE TRIGGER trg_game_added\nON games\nAFTER INSERT\nAS\nBEGIN\n  INSERT INTO game_log (game_id, note)\n  SELECT id, 'Added ' + title\n  FROM inserted;\nEND;\nGO\n\nINSERT INTO games (id, title, genre, year, price)\nVALUES (9, 'Star Courier', 'Action', 2006, 24);\n\nSELECT * FROM game_log;` },
          { t: 'learn', h: 'The inserted table',
            md: 'Inside the trigger, `inserted` is a table of the rows that were just added, with the same columns as games. It only exists while the trigger runs.\n\nThe trigger runs once for each statement, not once for each row. Add three games in one `INSERT`, and it runs once, with all three in `inserted`. That’s why it uses `INSERT … SELECT … FROM inserted`, which copes with any number of rows.',
            setup: T4_LOG, code: `CREATE TRIGGER trg_game_added\nON games\nAFTER INSERT\nAS\nBEGIN\n  INSERT INTO game_log (game_id, note)\n  SELECT id, 'Added ' + title\n  FROM inserted;\nEND;\nGO\n\nINSERT INTO games (id, title, genre, year, price)\nVALUES (9, 'Star Courier', 'Action', 2006, 24),\n       (10, 'Deep Reef', 'Puzzle', 2007, 11),\n       (11, 'Hill Climb', 'Racing', 2008, 16);\n\nSELECT * FROM game_log;` },
          { t: 'choice', q: 'One `INSERT` adds four rows to a table with an `AFTER INSERT` trigger. How does the trigger run?',
            opts: ['Once, with all four rows in inserted', 'Four times, with one row in inserted each time', 'Once, with only the first row in inserted', 'Not at all, because triggers follow single rows'], a: 0,
            why: 'A trigger follows statements. Whatever one statement changes arrives together, so a trigger has to be written for a whole set of rows.' },
          { t: 'learn', h: 'SET NOCOUNT ON',
            md: 'Every `INSERT` reports how many rows it changed, and that includes the one inside the trigger. That’s why each `INSERT` so far has shown its count twice.\n\nThe extra count confuses programs that read those numbers, so a trigger starts with `SET NOCOUNT ON`. It lasts until the trigger ends, and the statement that set the trigger off still reports its own count.',
            setup: T4_LOG, code: T4_ADDED + `\nINSERT INTO games (id, title, genre, year, price)\nVALUES (9, 'Star Courier', 'Action', 2006, 24);\n\nSELECT * FROM game_log;` },
          { t: 'blank', q: 'Copy only the new rows into the log', setup: T4_LOG,
            code: `CREATE TRIGGER trg_game_added\nON games\nAFTER INSERT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO game_log (game_id, note)\n  SELECT id, title FROM ___;\nEND;\nGO\nINSERT INTO games (id, title, genre, year, price)\nVALUES (9, 'Star Courier', 'Action', 2006, 24);\nSELECT * FROM game_log;`, gaps: ['inserted'],
            opts: ['inserted', 'games', 'game_log', 'deleted'],
            why: '`inserted` holds only the rows this statement added. Reading from games would copy every game into the log, every time.' },
          { t: 'choice', q: 'Why does the trigger use `INSERT … SELECT … FROM inserted`, and not `INSERT … VALUES`?',
            opts: ['inserted can hold many rows, and INSERT … SELECT copies them all', 'VALUES isn’t allowed anywhere inside a trigger', 'SELECT is quicker for a single row', 'VALUES would set the trigger off again'], a: 0,
            why: '`VALUES` writes a fixed number of rows. `SELECT … FROM inserted` writes one for each row that arrived, however many that is.' },
          { t: 'code', q: 'Create a trigger called trg_new_studio on studios. After an insert, it writes one row into studio_log for each new studio: its id as studio_id, and its name. Then add two studios in one `INSERT`: 4, Tall Ship, Norway and 5, Blue Fern, Canada.', starter: ``,
            setup: T4_STUDIO_LOG, verify: `INSERT INTO studios (id, name, country) VALUES (6, 'Quay Games', 'Ireland');\nSELECT studio_id, name FROM studio_log ORDER BY studio_id;`,
            goalNote: 'Loop then adds a third studio, to check the trigger catches it too. Afterwards, the log should hold',
            must: [[/create\s+trigger/i, 'Do this with `CREATE TRIGGER`, so the log fills itself.']],
            nudge: 'The trigger’s body is one `INSERT INTO studio_log … SELECT … FROM inserted`. Put `GO` after the trigger, before the `INSERT` that adds the studios.',
            hint: '`CREATE TRIGGER trg_new_studio ON studios AFTER INSERT AS BEGIN SET NOCOUNT ON; INSERT INTO studio_log (studio_id, name) SELECT id, name FROM inserted; END;` then `GO`, then `INSERT INTO studios (id, name, country) VALUES (4, \'Tall Ship\', \'Norway\'), (5, \'Blue Fern\', \'Canada\');`',
            sol: `CREATE TRIGGER trg_new_studio\nON studios\nAFTER INSERT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO studio_log (studio_id, name)\n  SELECT id, name FROM inserted;\nEND;\nGO\n\nINSERT INTO studios (id, name, country)\nVALUES (4, 'Tall Ship', 'Norway'),\n       (5, 'Blue Fern', 'Canada');` },
          { t: 'fix', q: 'Two sales were added in one `INSERT`, but sale_log only got one of them. Fix the trigger so that every new sale is logged.',
            setup: T4_SALE_LOG, starter: `CREATE TRIGGER trg_sale_log\nON sales\nAFTER INSERT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  DECLARE @game INT, @copies INT;\n  SELECT @game = game_id, @copies = copies\n  FROM inserted;\n  INSERT INTO sale_log (game_id, copies)\n  VALUES (@game, @copies);\nEND;\nGO\n\nINSERT INTO sales (game_id, sold_on, copies)\nVALUES (2, '2024-04-02', 1),\n       (5, '2024-04-02', 2);`,
            verify: `SELECT game_id, copies FROM sale_log ORDER BY game_id;`, goalNote: 'Afterwards, the log should hold',
            nudge: 'The variables can only hold one row’s values, so the second sale is lost. Copy straight from `inserted` instead.',
            hint: 'Take out the `DECLARE` and the `SELECT @game = …`, and write the log with `INSERT INTO sale_log (game_id, copies) SELECT game_id, copies FROM inserted;`',
            sol: `CREATE TRIGGER trg_sale_log\nON sales\nAFTER INSERT\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO sale_log (game_id, copies)\n  SELECT game_id, copies FROM inserted;\nEND;\nGO\n\nINSERT INTO sales (game_id, sold_on, copies)\nVALUES (2, '2024-04-02', 1),\n       (5, '2024-04-02', 2);`,
            why: 'Putting `inserted` into variables is one of the commonest trigger mistakes there is. It works in every test that adds one row, and quietly loses data the first time a statement adds two.' }
        ]
      },
      {
        id: 't13l2', title: 'Old values and new', blurb: 'AFTER UPDATE and AFTER DELETE, and triggers that say no',
        steps: [
          { t: 'learn', h: 'Before and after',
            md: 'An `AFTER UPDATE` trigger gets two tables. `deleted` holds each changed row as it was before, and `inserted` holds it as it is now. Join them on the key, and the old and new values sit side by side.\n\nThis one keeps a record of studios that change their name.',
            setup: T4_NAMES, code: `CREATE TRIGGER trg_studio_renamed\nON studios\nAFTER UPDATE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO studio_names\n    (studio_id, old_name, new_name)\n  SELECT d.id, d.name, i.name\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id;\nEND;\nGO\n\nUPDATE studios SET name = 'Red Barn Games'\nWHERE id = 3;\n\nSELECT * FROM studio_names;` },
          { t: 'learn', h: 'Only the rows that really changed',
            md: 'An `UPDATE` can touch a row without changing what the trigger cares about. Here every studio’s country is rewritten in capitals, and the trigger above would have logged three renames that never happened.\n\nA `WHERE` that compares the old name with the new keeps the record honest.',
            setup: T4_NAMES, code: `CREATE TRIGGER trg_studio_renamed\nON studios\nAFTER UPDATE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO studio_names\n    (studio_id, old_name, new_name)\n  SELECT d.id, d.name, i.name\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id\n  WHERE i.name <> d.name;\nEND;\nGO\n\nUPDATE studios SET country = UPPER(country);\n\nUPDATE studios SET name = 'Kumo'\nWHERE id = 2;\n\nSELECT * FROM studio_names;` },
          { t: 'choice', q: 'In an `AFTER UPDATE` trigger, where are a row’s values from before the change?',
            opts: ['In deleted', 'In inserted', 'In the table itself', 'Nowhere: they’re gone once the update runs'], a: 0,
            why: 'By the time an `AFTER` trigger runs, the update has happened, so the table and `inserted` both hold the new values. `deleted` keeps the old ones until the trigger ends.' },
          { t: 'learn', h: 'After a delete',
            md: 'An `AFTER DELETE` trigger has only `deleted`: the rows that were just removed. It’s a last chance to keep a copy of them.\n\nThis one keeps withdrawn games in games_gone.',
            setup: T4_GONE, code: `CREATE TRIGGER trg_game_removed\nON games\nAFTER DELETE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO games_gone (id, title, price)\n  SELECT id, title, price FROM deleted;\nEND;\nGO\n\nDELETE FROM games WHERE genre = 'Puzzle';\n\nSELECT * FROM games_gone ORDER BY id;` },
          { t: 'learn', h: 'Saying no',
            md: 'A trigger can also refuse a change. A `CHECK` only ever sees the new row, but a trigger can compare it with the old one.\n\nThe rule here: a price may rise by half at most in one go. If any row breaks it, `THROW` stops the trigger, and the whole `UPDATE` is undone, every row of it.',
            code: `CREATE TRIGGER trg_price_guard\nON games\nAFTER UPDATE\nAS\nBEGIN\n  IF EXISTS (\n    SELECT * FROM inserted i\n    JOIN deleted d ON d.id = i.id\n    WHERE i.price > d.price * 1.5\n  )\n    THROW 50001,\n      'A price can rise by half at most', 1;\nEND;\nGO\n\nUPDATE games SET price = price + 6\nWHERE genre = 'Puzzle';`, oops: true },
          { t: 'learn', h: 'Catching the refusal',
            md: 'Wrapped in `TRY`, the refusal is caught like any other error. Afterwards, the prices show that nothing changed, not even Castle Keys, whose rise kept to the rule.',
            code: `CREATE TRIGGER trg_price_guard\nON games\nAFTER UPDATE\nAS\nBEGIN\n  IF EXISTS (\n    SELECT * FROM inserted i\n    JOIN deleted d ON d.id = i.id\n    WHERE i.price > d.price * 1.5\n  )\n    THROW 50001,\n      'A price can rise by half at most', 1;\nEND;\nGO\n\nBEGIN TRY\n  UPDATE games SET price = price + 6\n  WHERE genre = 'Puzzle';\nEND TRY\nBEGIN CATCH\n  PRINT ERROR_MESSAGE();\nEND CATCH;\n\nSELECT title, price FROM games\nWHERE genre = 'Puzzle' ORDER BY id;` },
          { t: 'spot', q: 'This trigger should log each price change, old and new. Every row it writes shows the same price twice. Which line is the mistake?',
            code: `CREATE TRIGGER trg_price_log\nON games\nAFTER UPDATE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO price_log\n    (game_id, old_price, new_price)\n  SELECT i.id, d.price, i.price\n  FROM inserted i\n  JOIN games d ON d.id = i.id;\nEND;`, a: 11,
            why: 'In an `AFTER` trigger, games already holds the new prices. The old ones are only in `deleted`, so the join should be `JOIN deleted d`.' },
          { t: 'code', q: 'Create a trigger called trg_game_gone on games. After a delete, it copies the id, title and price of each removed game into games_gone. Then delete every game made before 1999.', starter: ``,
            setup: T4_GONE, verify: `DELETE FROM games WHERE id = 8;\nSELECT id, title, price FROM games_gone ORDER BY id;`,
            goalNote: 'Loop then deletes Block Party as well. Afterwards, games_gone should hold',
            must: [[/create\s+trigger/i, 'Do this with `CREATE TRIGGER`, so the copies are kept whoever deletes a game.']],
            nudge: 'After a delete, only `deleted` has rows. Copy from it with `INSERT … SELECT`, then `GO`, then the `DELETE`.',
            hint: '`CREATE TRIGGER trg_game_gone ON games AFTER DELETE AS BEGIN SET NOCOUNT ON; INSERT INTO games_gone (id, title, price) SELECT id, title, price FROM deleted; END;` then `GO`, then `DELETE FROM games WHERE year < 1999;`',
            sol: `CREATE TRIGGER trg_game_gone\nON games\nAFTER DELETE\nAS\nBEGIN\n  SET NOCOUNT ON;\n  INSERT INTO games_gone (id, title, price)\n  SELECT id, title, price FROM deleted;\nEND;\nGO\n\nDELETE FROM games WHERE year < 1999;` },
          { t: 'fix', q: 'The rule is that no price may go below 5, but this cut to Moon Miner and Block Party got through. Fix the trigger, so that the whole cut is refused.',
            starter: `CREATE TRIGGER trg_price_floor\nON games\nAFTER UPDATE\nAS\nBEGIN\n  IF EXISTS (SELECT * FROM deleted\n             WHERE price < 5)\n    THROW 50002, 'Prices start at 5', 1;\nEND;\nGO\n\nBEGIN TRY\n  UPDATE games SET price = price - 7\n  WHERE genre = 'Puzzle';\nEND TRY\nBEGIN CATCH\n  PRINT ERROR_MESSAGE();\nEND CATCH;\n\nSELECT title, price FROM games\nWHERE genre = 'Puzzle' ORDER BY id;`,
            nudge: 'The test looks at the prices from before the cut, which were all fine. Which table holds the prices after it?',
            hint: 'Change `FROM deleted` to `FROM inserted`.',
            sol: `CREATE TRIGGER trg_price_floor\nON games\nAFTER UPDATE\nAS\nBEGIN\n  IF EXISTS (SELECT * FROM inserted\n             WHERE price < 5)\n    THROW 50002, 'Prices start at 5', 1;\nEND;\nGO\n\nBEGIN TRY\n  UPDATE games SET price = price - 7\n  WHERE genre = 'Puzzle';\nEND TRY\nBEGIN CATCH\n  PRINT ERROR_MESSAGE();\nEND CATCH;\n\nSELECT title, price FROM games\nWHERE genre = 'Puzzle' ORDER BY id;` }
        ]
      },
      {
        id: 't13l3', title: 'Build: a price history', blurb: 'Three stages: a record of changes, a floor, and withdrawn games', build: true,
        steps: [
          { t: 'learn', h: 'A history nobody can forget to write',
            md: 'The shop wants a record of every price it has charged. If programs had to write it, one would forget. Triggers write it every time, whatever makes the change.\n\nThe history goes in price_history, which has game_id, old_price and new_price. It’s built in three stages, and your script carries over from each stage to the next.',
            setup: T4_HIST, code: `SELECT id, title, genre, price\nFROM games ORDER BY id;` },
          { t: 'code', q: 'Stage 1. Create a trigger called trg_price_history on games. After an update, it writes a row into price_history for each game whose price changed: its id, the old price and the new price. Then take 5 off every Racing game, and change Castle Keys’ year to 2002, which mustn’t be logged.', starter: ``,
            setup: T4_HIST, verify: `UPDATE games SET title = 'Moon Miner DX' WHERE id = 3;\nUPDATE games SET price = 9 WHERE id = 8;\nSELECT game_id, old_price, new_price FROM price_history ORDER BY game_id;`,
            goalNote: 'Loop then renames one game and reprices another. The history should hold',
            must: [[/create\s+trigger/i, 'Do this with `CREATE TRIGGER`.']],
            nudge: 'Join `deleted` to `inserted` on id, and keep only the rows where the two prices differ.',
            hint: 'In the body: `SET NOCOUNT ON;` then `INSERT INTO price_history (game_id, old_price, new_price) SELECT d.id, d.price, i.price FROM deleted d JOIN inserted i ON i.id = d.id WHERE i.price <> d.price;` After `GO`, the two `UPDATE` statements.',
            sol: T4_H1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a second trigger, trg_price_floor, that refuses any update leaving a price below 5, with `THROW 50001, \'Prices start at 5\', 1`. Then, at the end, try taking 6 off every Puzzle game inside `TRY`, and print the error in `CATCH`.',
            starter: T4_H1 + `\n`, setup: T4_HIST, verify: `BEGIN TRY UPDATE games SET price = 4 WHERE id = 1; END TRY BEGIN CATCH END CATCH;\nSELECT game_id, old_price, new_price FROM price_history ORDER BY game_id;`,
            goalNote: 'Loop then tries to price Pixel Quest at 4. Both cuts should be refused, so the history should still hold only',
            must: [[/create\s+trigger\s+(dbo\s*\.\s*)?trg_price_floor/i, 'Add a second trigger, `CREATE TRIGGER trg_price_floor`.'], [/begin\s+catch[\s\S]*error_message/i, 'Print the error in `CATCH`, with `PRINT ERROR_MESSAGE();`.']],
            nudge: 'The new trigger tests `inserted` for a price below 5. Give it a batch of its own, between `GO` lines, before the updates.',
            hint: '`CREATE TRIGGER trg_price_floor ON games AFTER UPDATE AS BEGIN IF EXISTS (SELECT * FROM inserted WHERE price < 5) THROW 50001, \'Prices start at 5\', 1; END;` then `GO`. At the end: `BEGIN TRY UPDATE games SET price = price - 6 WHERE genre = \'Puzzle\'; END TRY BEGIN CATCH PRINT ERROR_MESSAGE(); END CATCH;`',
            sol: T4_H2 },
          { t: 'code', carry: true, q: 'Stage 3. When a game is withdrawn, the history should say so. Add a trigger, trg_price_withdrawn, that after a delete writes each removed game’s id and last price, with NULL as the new price. Then, at the end, withdraw Turbo Lane.',
            starter: T4_H2 + `\n`, setup: T4_HIST, verify: `DELETE FROM games WHERE id = 7;\nSELECT game_id, old_price, new_price FROM price_history ORDER BY id;`,
            goalNote: 'Loop then withdraws Night Shift too. In the order it was written, the history should be',
            must: [[/after\s+delete/i, 'The new trigger follows deletes: `AFTER DELETE`.']],
            nudge: 'A delete only has `deleted`. Select its id and price, and `NULL` for the new price.',
            hint: '`CREATE TRIGGER trg_price_withdrawn ON games AFTER DELETE AS BEGIN SET NOCOUNT ON; INSERT INTO price_history (game_id, old_price, new_price) SELECT id, price, NULL FROM deleted; END;` then `GO`. At the end: `DELETE FROM games WHERE id = 2;`',
            sol: T4_H3,
            why: 'Every price the shop charges is now on record, and no program has to remember to write it. The floor lives in one place, and nothing gets round it, not even a hurried update typed straight into SSMS.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 't14', title: 'Talking JSON',
    lessons: [
      {
        id: 't14l1', title: 'Rows into JSON', blurb: 'FOR JSON PATH, objects inside objects, and NULLs',
        steps: [
          { t: 'learn', h: 'The language of apps',
            md: 'Websites and phone apps pass data around as JSON: objects in curly brackets, made of names and values, and lists in square ones.\n\nAdd `FOR JSON PATH` to the end of a `SELECT`, and SQL Server hands back the whole result as one piece of JSON text, ready to send. Each row becomes an object, and the column names become its names. SSMS shows the JSON under a long column name that SQL Server makes up.',
            code: `SELECT id, title, price\nFROM games\nWHERE genre = 'Racing'\nORDER BY id\nFOR JSON PATH;` },
          { t: 'learn', h: 'Objects inside objects',
            md: 'A dot in a column’s alias makes a nested object. `[studio.name]` and `[studio.country]` both go inside one object called studio.\n\nThe square brackets are needed because of the dot.',
            code: `SELECT g.title,\n  s.name AS [studio.name],\n  s.country AS [studio.country]\nFROM games g\nJOIN studios s ON s.id = g.studio_id\nWHERE g.genre = 'Racing'\nORDER BY g.id\nFOR JSON PATH;` },
          { t: 'choice', q: 'In a `FOR JSON PATH` query, what does the alias `[price.full]` do?',
            opts: ['Puts the value in an object called price, under the name full', 'Names the value price.full, dot and all', 'Rounds the price to a whole number', 'Reads the full column from a table called price'], a: 0,
            why: 'With `PATH`, each dot in an alias steps one object deeper. Columns that share the part before the dot share the object.' },
          { t: 'learn', h: 'Missing values',
            md: 'A NULL is left out of the JSON altogether. Block Party has no studio, so its object has no studio at all.\n\nSome apps expect every name to be there. `INCLUDE_NULL_VALUES` keeps them, as `null`.',
            code: `SELECT g.title, s.name AS [studio.name]\nFROM games g\nLEFT JOIN studios s ON s.id = g.studio_id\nWHERE g.id IN (5, 8)\nORDER BY g.id\nFOR JSON PATH;\n\nSELECT g.title, s.name AS [studio.name]\nFROM games g\nLEFT JOIN studios s ON s.id = g.studio_id\nWHERE g.id IN (5, 8)\nORDER BY g.id\nFOR JSON PATH, INCLUDE_NULL_VALUES;` },
          { t: 'learn', h: 'One object, or a named list',
            md: '`ROOT(\'games\')` wraps the list in an object, under that name. `WITHOUT_ARRAY_WRAPPER` leaves off the square brackets, which suits a query that returns a single row.\n\nJSON can also go into a variable, for a procedure to pass on.',
            code: `SELECT title, price FROM games\nWHERE genre = 'Racing' ORDER BY id\nFOR JSON PATH, ROOT('games');\n\nDECLARE @one NVARCHAR(MAX) = (\n  SELECT id, title FROM games WHERE id = 6\n  FOR JSON PATH, WITHOUT_ARRAY_WRAPPER\n);\nPRINT @one;` },
          { t: 'blank', q: 'Turn the result into JSON', code: `SELECT title, year FROM games\nWHERE studio_id = 1 ORDER BY id\nFOR JSON ___;`, gaps: ['PATH'],
            opts: ['PATH', 'OBJECT', 'TEXT', 'LIST'],
            why: '`FOR JSON PATH` lets the aliases shape the JSON. There’s also `FOR JSON AUTO`, which shapes it from the tables in the query.' },
          { t: 'code', q: 'Make the JSON for the Puzzle games: each one’s title and price, cheapest first, wrapped in an object called puzzles.', starter: ``,
            must: [[/for\s+json\s+(path|auto)/i, 'Finish the query with `FOR JSON PATH`.']],
            nudge: 'A normal `SELECT` with `WHERE` and `ORDER BY`, and then `FOR JSON PATH` with `ROOT` added after a comma.',
            hint: '`SELECT title, price FROM games WHERE genre = \'Puzzle\' ORDER BY price FOR JSON PATH, ROOT(\'puzzles\');`',
            sol: `SELECT title, price\nFROM games\nWHERE genre = 'Puzzle'\nORDER BY price\nFOR JSON PATH, ROOT('puzzles');` },
          { t: 'fix', q: 'The app wants each game to hold a studio object with the name inside, like `{"studio":{"name":"Kumo Works"}}`. This gives it a plain studio_name instead. Fix it.',
            starter: `SELECT g.title, s.name AS studio_name\nFROM games g\nJOIN studios s ON s.id = g.studio_id\nWHERE g.year > 2002\nORDER BY g.id\nFOR JSON PATH;`,
            nudge: 'The shape comes from the alias. A dot in it makes an object, and the alias then needs square brackets.',
            hint: 'Change `AS studio_name` to `AS [studio.name]`.',
            sol: `SELECT g.title, s.name AS [studio.name]\nFROM games g\nJOIN studios s ON s.id = g.studio_id\nWHERE g.year > 2002\nORDER BY g.id\nFOR JSON PATH;` }
        ]
      },
      {
        id: 't14l2', title: 'JSON into rows', blurb: 'JSON_VALUE, ISJSON and OPENJSON',
        steps: [
          { t: 'learn', h: 'Picking out one value',
            md: '`JSON_VALUE` reads a single value out of some JSON. Its path starts with `$`, which means the whole thing, and each `.name` steps inside. `[0]` picks the first item of a list, because counting starts at 0.\n\nThe `N` before the string makes it `NVARCHAR`, the type JSON is usually kept in. SQL Server 2025 adds a `json` type of its own.',
            code: T4_ORDER + `\nSELECT\n  JSON_VALUE(@order, '$.customer') AS who,\n  JSON_VALUE(@order, '$.lines[0].game')\n    AS first_game;` },
          { t: 'learn', h: 'Is it JSON at all?',
            md: 'Text from outside can be broken. `ISJSON` gives 1 for JSON that’s well formed and 0 for anything else, so code can check before it reads.\n\n`JSON_VALUE` only reads single values. For an object or a list, it gives NULL. `JSON_QUERY` hands back that part as JSON.',
            code: `DECLARE @good NVARCHAR(MAX) = N'{"qty":2}';\nDECLARE @bad NVARCHAR(MAX) = N'{"qty":2';\nSELECT ISJSON(@good) AS good,\n  ISJSON(@bad) AS bad;\n\nDECLARE @o NVARCHAR(MAX) = N'{"lines":[3,6]}';\nSELECT JSON_VALUE(@o, '$.lines') AS v,\n  JSON_QUERY(@o, '$.lines') AS q;` },
          { t: 'choice', q: 'What does `JSON_VALUE(@o, \'$.lines\')` give when lines is a list?',
            opts: ['NULL, because JSON_VALUE only reads single values', 'The list, as JSON text', 'The first item of the list', 'The number of items in the list'], a: 0,
            why: 'For a list or an object, use `JSON_QUERY`. Or, to work with the items one by one, turn the list into rows, which comes next.' },
          { t: 'learn', h: 'A list becomes rows',
            md: '`OPENJSON` turns a JSON list into rows, so it goes in a `FROM`, like a table. `WITH` names the columns to make, and gives each a type.\n\nA column takes the value with the same name. If the JSON calls it something else, a path after the type says where to look, such as `qty INT \'$.count\'`.',
            code: T4_ORDER + `\nSELECT game, qty\nFROM OPENJSON(@order, '$.lines')\nWITH (game INT, qty INT);` },
          { t: 'learn', h: 'Joining JSON to tables',
            md: 'Once it’s rows, it joins like any table. Here each line of the order picks up its game’s title and price, and works out what it costs.',
            code: T4_ORDER + `\nSELECT g.title, l.qty,\n  l.qty * g.price AS cost\nFROM OPENJSON(@order, '$.lines')\nWITH (game INT, qty INT) AS l\nJOIN games g ON g.id = l.game\nORDER BY g.title;` },
          { t: 'blank', q: 'Read the list into rows', code: T4_ORDER + `\nSELECT game, qty\nFROM ___(@order, '$.lines')\nWITH (game INT, qty INT);`, gaps: ['OPENJSON'],
            opts: ['OPENJSON', 'JSON_VALUE', 'JSON_QUERY', 'ISJSON'],
            why: '`OPENJSON` is the one that makes rows. The other three each give back a single value.' },
          { t: 'code', q: 'A basket arrives as JSON. Show the title, qty and cost (qty times the game’s price) of each line, in title order.',
            starter: `DECLARE @basket NVARCHAR(MAX) = N'[\n  {"id": 1, "qty": 1},\n  {"id": 4, "qty": 2},\n  {"id": 8, "qty": 3}\n]';\n`,
            must: [[/openjson/i, 'Read the basket with `OPENJSON`.']],
            nudge: 'The basket is a list on its own, so `OPENJSON(@basket)` needs no path. Name the columns id and qty in `WITH`, then join games on id.',
            hint: '`SELECT g.title, b.qty, b.qty * g.price AS cost FROM OPENJSON(@basket) WITH (id INT, qty INT) AS b JOIN games g ON g.id = b.id ORDER BY g.title;`',
            sol: `DECLARE @basket NVARCHAR(MAX) = N'[\n  {"id": 1, "qty": 1},\n  {"id": 4, "qty": 2},\n  {"id": 8, "qty": 3}\n]';\n\nSELECT g.title, b.qty,\n  b.qty * g.price AS cost\nFROM OPENJSON(@basket)\nWITH (id INT, qty INT) AS b\nJOIN games g ON g.id = b.id\nORDER BY g.title;` },
          { t: 'fix', q: 'This should list the title and quantity of each line in the feed, but it finds nothing. The feed’s names aren’t game and qty. Fix the `WITH`, so each column reads the right value.',
            starter: `DECLARE @feed NVARCHAR(MAX) = N'[\n  {"sku": 6, "count": 2},\n  {"sku": 7, "count": 1}\n]';\n\nSELECT g.title, f.qty\nFROM OPENJSON(@feed)\nWITH (game INT, qty INT) AS f\nJOIN games g ON g.id = f.game\nORDER BY g.title;`,
            nudge: 'With no path, a column looks for a name the same as its own, and finds none. Add a path after each type.',
            hint: 'Make it `WITH (game INT \'$.sku\', qty INT \'$.count\')`.',
            sol: `DECLARE @feed NVARCHAR(MAX) = N'[\n  {"sku": 6, "count": 2},\n  {"sku": 7, "count": 1}\n]';\n\nSELECT g.title, f.qty\nFROM OPENJSON(@feed)\nWITH (game INT '$.sku', qty INT '$.count') AS f\nJOIN games g ON g.id = f.game\nORDER BY g.title;` }
        ]
      },
      {
        id: 't14l3', title: 'Build: orders that arrive as JSON', blurb: 'Three stages: read an order, store what makes sense, and answer in JSON', build: true,
        steps: [
          { t: 'learn', h: 'Behind a website',
            md: 'The shop’s website sends each order as JSON. This build reads one, stores the lines that make sense in web_orders, and sends back an answer the website can read.\n\nweb_orders has an id that counts up by itself, then customer, game_id and qty. It’s built in three stages, and your script carries over from each stage to the next.',
            setup: T4_WEB, code: T4_FEED + `\nSELECT ISJSON(@feed) AS ok,\n  JSON_VALUE(@feed, '$.customer') AS customer;` },
          { t: 'code', q: 'Stage 1. Show each line of the order as a row, with three columns: customer, holding the customer’s name in every row, then game and qty.',
            starter: T4_FEED, setup: T4_WEB,
            must: [[/openjson/i, 'Turn the lines into rows with `OPENJSON`.']],
            nudge: 'The lines come from `OPENJSON(@feed, \'$.lines\')` with a `WITH`. The name isn’t in the lines, so read it with `JSON_VALUE` in the `SELECT`.',
            hint: '`SELECT JSON_VALUE(@feed, \'$.customer\') AS customer, game, qty FROM OPENJSON(@feed, \'$.lines\') WITH (game INT, qty INT);`',
            sol: T4_J1 },
          { t: 'code', carry: true, q: 'Stage 2. There’s no game 42. Store the other lines in web_orders, with the customer, game_id and qty, and leave out any line whose game isn’t in games.',
            starter: T4_J1 + `\n`, setup: T4_WEB, verify: `SELECT customer, game_id, qty FROM web_orders ORDER BY id;`,
            goalNote: 'Afterwards, web_orders should hold',
            must: [[/insert\s+into\s+web_orders/i, 'Add the rows with `INSERT INTO web_orders`.']],
            nudge: 'Use `INSERT … SELECT`, with the same `OPENJSON` as before. Joining to games keeps only the lines whose game exists.',
            hint: '`INSERT INTO web_orders (customer, game_id, qty) SELECT JSON_VALUE(@feed, \'$.customer\'), l.game, l.qty FROM OPENJSON(@feed, \'$.lines\') WITH (game INT, qty INT) AS l JOIN games g ON g.id = l.game;`',
            sol: T4_J2 },
          { t: 'code', carry: true, last: true, q: 'Stage 3. Send the answer back. At the end, select the order id, title and qty of each stored line, in id order, as JSON in an object called accepted.',
            starter: T4_J2 + `\n`, setup: T4_WEB, goalNote: 'The last thing your script shows should be',
            must: [[/for\s+json\s+path/i, 'Finish with `FOR JSON PATH`.']],
            nudge: 'Join web_orders to games for the title, sort by the order id, and finish with `FOR JSON PATH, ROOT(\'accepted\')`.',
            hint: '`SELECT o.id, g.title, o.qty FROM web_orders o JOIN games g ON g.id = o.game_id ORDER BY o.id FOR JSON PATH, ROOT(\'accepted\');`',
            sol: T4_J3,
            why: 'JSON came in, its lines were checked against the real tables, and JSON went back out. That’s how SQL Server sits behind a website: the checking happens where the data lives.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 't15', title: 'Functions of your own',
    lessons: [
      {
        id: 't15l1', title: 'Functions that work out a value', blurb: 'Scalar functions, and why they need dbo.',
        steps: [
          { t: 'learn', h: 'Your own function',
            md: 'SQL Server has functions such as `UPPER` and `YEAR`, and you can add your own. A scalar function takes some values and gives back one.\n\nAfter `RETURNS` comes the type it gives back. Its body, between `BEGIN` and `END`, hands back the answer with `RETURN`. Like a trigger, it has a batch to itself.',
            code: T4_BAND + `\nSELECT title, price,\n  dbo.price_band(price) AS band\nFROM games\nORDER BY price;` },
          { t: 'learn', h: 'Always with dbo.',
            md: 'A function of your own has to be called with its schema in front, `dbo.` here. Leave it off, and SQL Server looks only among its built-in functions, and gives up.',
            code: T4_BAND + `\nSELECT title, price_band(price) AS band\nFROM games;`, oops: true },
          { t: 'choice', q: 'Why does `SELECT price_band(price) FROM games` fail when `dbo.price_band` exists?',
            opts: ['Your own functions must be called with their schema: dbo.price_band', 'Functions can’t be used inside a SELECT list', 'The function has to be run once with EXEC first', 'price is a reserved word, so it needs brackets'], a: 0,
            why: 'Without a schema, SQL Server only checks its own built-in functions. With `dbo.` in front, it looks among yours.' },
          { t: 'learn', h: 'Wherever a value can go',
            md: 'A function can go anywhere a value can: in a `WHERE`, a `GROUP BY` or an `ORDER BY`. Here the games are counted by band.\n\nThe rule is written once. If Budget comes to mean under 10, one change to the function fixes every query that uses it.',
            code: T4_BAND + `\nSELECT dbo.price_band(price) AS band,\n  COUNT(*) AS games\nFROM games\nGROUP BY dbo.price_band(price)\nORDER BY band;` },
          { t: 'learn', h: 'What a function can’t do',
            md: 'A function reads data, but never changes it: no `INSERT`, `UPDATE` or `DELETE` on a table, and no `PRINT`. That’s what makes it safe to call in the middle of a query, once for every row. Work that changes data belongs in a procedure.\n\nVariables are fine, so longer working out can happen inside.',
            code: `CREATE FUNCTION dbo.age_in (@year INT, @at INT)\nRETURNS VARCHAR(20)\nAS\nBEGIN\n  DECLARE @age INT = @at - @year;\n  RETURN CAST(@age AS VARCHAR(5)) + ' years';\nEND;\nGO\n\nSELECT title, dbo.age_in(year, 2024) AS age\nFROM games\nWHERE studio_id = 1;` },
          { t: 'choice', q: 'Which of these can a function do?',
            opts: ['Work something out with variables and IF', 'Add a row to the sales table', 'Print a message', 'Delete old rows'], a: 0,
            why: 'A function only reads and works things out. Anything that changes data, or prints, belongs in a procedure.' },
          { t: 'blank', q: 'Say what the function gives back', code: `CREATE FUNCTION dbo.double_it (@n INT)\n___ INT\nAS\nBEGIN\n  RETURN @n * 2;\nEND;\nGO\nSELECT title, dbo.double_it(price) AS twice\nFROM games WHERE id < 3;`, gaps: ['RETURNS'],
            opts: ['RETURNS', 'RETURN', 'OUTPUT', 'AS'],
            why: '`RETURNS`, in the heading, names the type. `RETURN`, in the body, hands back the value itself.' },
          { t: 'code', q: 'Create a function called dbo.decade that takes a year as an `INT` and returns its decade as text, such as 1990s. Then show each game’s title and decade (as decade), in title order.', starter: ``,
            must: [[/create\s+function\s+(\[?dbo\]?\s*\.\s*)?\[?decade\]?/i, 'Start with `CREATE FUNCTION dbo.decade`.'], [/dbo\s*\.\s*decade\s*\(\s*(g\s*\.\s*)?year\s*\)/i, 'Use the function in the `SELECT`: `dbo.decade(year)`.']],
            nudge: 'Dividing an `INT` by 10 drops what’s left over, so `@year / 10 * 10` turns 1996 into 1990. Turn that into text with `CAST`, and add an s.',
            hint: '`CREATE FUNCTION dbo.decade (@year INT) RETURNS VARCHAR(5) AS BEGIN RETURN CAST(@year / 10 * 10 AS VARCHAR(4)) + \'s\'; END;` then `GO`, then `SELECT title, dbo.decade(year) AS decade FROM games ORDER BY title;`',
            sol: `CREATE FUNCTION dbo.decade (@year INT)\nRETURNS VARCHAR(5)\nAS\nBEGIN\n  RETURN CAST(@year / 10 * 10 AS VARCHAR(4))\n    + 's';\nEND;\nGO\n\nSELECT title, dbo.decade(year) AS decade\nFROM games\nORDER BY title;` },
          { t: 'fix', q: 'The function is fine, but the report stops with an error. Fix the report.',
            starter: `CREATE FUNCTION dbo.price_band (@price INT)\nRETURNS VARCHAR(10)\nAS\nBEGIN\n  IF @price < 12 RETURN 'Budget';\n  IF @price < 20 RETURN 'Standard';\n  RETURN 'Premium';\nEND;\nGO\n\nSELECT title, price\nFROM games\nWHERE price_band(price) = 'Premium'\nORDER BY price DESC;`,
            must: [[/where\s+dbo\s*\.\s*price_band\s*\(/i, 'Keep the function in the `WHERE`, and call it the way SQL Server needs.']],
            nudge: 'Read the error: SQL Server can’t find the function, because of how it’s called.',
            hint: 'Write `dbo.price_band(price)` in the `WHERE`.',
            sol: `CREATE FUNCTION dbo.price_band (@price INT)\nRETURNS VARCHAR(10)\nAS\nBEGIN\n  IF @price < 12 RETURN 'Budget';\n  IF @price < 20 RETURN 'Standard';\n  RETURN 'Premium';\nEND;\nGO\n\nSELECT title, price\nFROM games\nWHERE dbo.price_band(price) = 'Premium'\nORDER BY price DESC;` }
        ]
      },
      {
        id: 't15l2', title: 'Functions that return tables', blurb: 'Inline table-valued functions: views that take parameters',
        steps: [
          { t: 'learn', h: 'A view with parameters',
            md: 'A view is a stored query, but it can’t take parameters. An inline table-valued function can. It `RETURNS TABLE`, and its body is a single `SELECT` in brackets after `RETURN`.\n\nIt’s used in a `FROM` like a table, with its arguments in brackets.',
            code: T4_FROM + `\nSELECT * FROM dbo.games_from(2)\nORDER BY id;` },
          { t: 'learn', h: 'It works like a table',
            md: 'Everything a table allows works on what it returns: `WHERE`, joins and totals. SQL Server folds the function’s query into yours, so it runs as fast as writing the whole query out.',
            code: T4_FROM + `\nSELECT f.title, SUM(s.copies) AS sold\nFROM dbo.games_from(2) AS f\nJOIN sales s ON s.game_id = f.id\nGROUP BY f.title\nORDER BY sold DESC;` },
          { t: 'choice', q: 'What can an inline table-valued function do that a view can’t?',
            opts: ['Take parameters', 'Join two tables', 'Be used in a FROM', 'Hold a WHERE'], a: 0,
            why: 'Both store a query that can be selected from. Only the function can be told, each time it’s used, which rows to work on.' },
          { t: 'blank', q: 'Say that the function returns rows', code: `CREATE FUNCTION dbo.made_in (@year INT)\nRETURNS ___\nAS\nRETURN (\n  SELECT title FROM games\n  WHERE year = @year\n);\nGO\nSELECT * FROM dbo.made_in(2001);`, gaps: ['TABLE'],
            opts: ['TABLE', 'ROWS', 'VIEW', 'INT'],
            why: '`RETURNS TABLE` makes it a table-valued function, whose body is one `RETURN` and a `SELECT`.' },
          { t: 'learn', h: 'No ORDER BY inside',
            md: 'A stored query can’t promise an order, so SQL Server refuses an `ORDER BY` inside the function, as it does in a view. Sort on the outside, in the query that uses it.',
            code: `CREATE FUNCTION dbo.cheap (@max INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT title, price FROM games\n  WHERE price <= @max\n  ORDER BY price\n);`, oops: true },
          { t: 'code', q: 'Create an inline table-valued function called dbo.sales_in that takes a month number as an `INT`, and returns the game_id and copies of each sale in that month of 2024. Then use it to show the title and copies of February’s sales, most copies first.', starter: ``,
            must: [[/returns\s+table/i, 'Make it a table-valued function: `RETURNS TABLE`.'], [/sales_in\s*\(\s*2\s*\)/i, 'Call it for February: `dbo.sales_in(2)`.']],
            nudge: 'The function’s `SELECT` filters sales with `YEAR(sold_on)` and `MONTH(sold_on)`. Outside it, join its rows to games for the titles.',
            hint: '`CREATE FUNCTION dbo.sales_in (@month INT) RETURNS TABLE AS RETURN (SELECT game_id, copies FROM sales WHERE YEAR(sold_on) = 2024 AND MONTH(sold_on) = @month);` then `GO`, then `SELECT g.title, s.copies FROM dbo.sales_in(2) AS s JOIN games g ON g.id = s.game_id ORDER BY s.copies DESC;`',
            sol: `CREATE FUNCTION dbo.sales_in (@month INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT game_id, copies\n  FROM sales\n  WHERE YEAR(sold_on) = 2024\n    AND MONTH(sold_on) = @month\n);\nGO\n\nSELECT g.title, s.copies\nFROM dbo.sales_in(2) AS s\nJOIN games g ON g.id = s.game_id\nORDER BY s.copies DESC;` },
          { t: 'fix', q: 'SQL Server refuses to create this function. Make it work, and keep the list cheapest first.',
            starter: `CREATE FUNCTION dbo.cheap (@max INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT title, price FROM games\n  WHERE price <= @max\n  ORDER BY price\n);\nGO\n\nSELECT * FROM dbo.cheap(12);`,
            nudge: 'The sorting can’t live inside the function. Where else can it go?',
            hint: 'Take `ORDER BY price` out of the function, and put it at the end of `SELECT * FROM dbo.cheap(12)`.',
            sol: `CREATE FUNCTION dbo.cheap (@max INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT title, price FROM games\n  WHERE price <= @max\n);\nGO\n\nSELECT * FROM dbo.cheap(12)\nORDER BY price;` }
        ]
      },
      {
        id: 't15l3', title: 'Build: a sale price kit', blurb: 'Three stages: a price rule, a list of deals, and JSON for the website', build: true,
        steps: [
          { t: 'learn', h: 'One rule, used everywhere',
            md: 'The shop runs sales by genre. This build writes the rule for a sale price once, then a function that lists the deals, and then hands them to the website as JSON.\n\nIt’s built in three stages, and your script carries over from each stage to the next.',
            code: `SELECT genre, COUNT(*) AS games,\n  MIN(price) AS cheapest\nFROM games\nGROUP BY genre\nORDER BY genre;` },
          { t: 'code', q: 'Stage 1. Create a function called dbo.sale_price that takes a price and a percentage off, both `INT`, and returns the sale price as an `INT`. The money off is rounded down to whole pounds, which dividing one `INT` by another does by itself. Then show the title, price and sale price (as sale) of each Racing game at 25% off, in title order.', starter: ``,
            must: [[/create\s+function\s+(\[?dbo\]?\s*\.\s*)?\[?sale_price\]?/i, 'Start with `CREATE FUNCTION dbo.sale_price`.'], [/dbo\s*\.\s*sale_price\s*\(\s*price\s*,\s*25\s*\)/i, 'Use the function in the `SELECT`: `dbo.sale_price(price, 25)`.']],
            nudge: 'Work out the money off first, `@price * @off / 100`, which drops any part of a pound. Take that away from the price.',
            hint: '`CREATE FUNCTION dbo.sale_price (@price INT, @off INT) RETURNS INT AS BEGIN RETURN @price - @price * @off / 100; END;` then `GO`, then `SELECT title, price, dbo.sale_price(price, 25) AS sale FROM games WHERE genre = \'Racing\' ORDER BY title;`',
            sol: T4_F1 },
          { t: 'code', carry: true, last: true, q: 'Stage 2. Create an inline table-valued function called dbo.deals that takes a genre, as `VARCHAR(20)`, and a percentage off, as `INT`. It returns the id, title, price and sale price (as sale) of each game in that genre, using dbo.sale_price. Then, at the end, select everything from it for Puzzle games at 50% off, cheapest sale first.',
            starter: T4_F1 + `\n`, goalNote: 'The last thing your script shows should be',
            must: [[/returns\s+table/i, 'Make dbo.deals a table-valued function: `RETURNS TABLE`.'], [/returns\s+table\s+as\s+return\s*\([^;]*dbo\s*\.\s*sale_price\s*\(/i, 'Work out the sale column with `dbo.sale_price(price, @off)`, so the rule stays in one place.'], [/deals\s*\(\s*'puzzle'\s*,\s*50\s*\)/i, 'Call it for the Puzzle sale: `dbo.deals(\'Puzzle\', 50)`.']],
            nudge: 'The new function goes in its own batch, between `GO` lines, after dbo.sale_price. Inside its `SELECT`, call `dbo.sale_price(price, @off)`.',
            hint: '`CREATE FUNCTION dbo.deals (@genre VARCHAR(20), @off INT) RETURNS TABLE AS RETURN (SELECT id, title, price, dbo.sale_price(price, @off) AS sale FROM games WHERE genre = @genre);` then `GO`. At the end: `SELECT * FROM dbo.deals(\'Puzzle\', 50) ORDER BY sale;`',
            sol: T4_F2 },
          { t: 'code', carry: true, last: true, q: 'Stage 3. The website’s banner wants the Adventure deals at 20% off as JSON: each title and sale price, cheapest first, in an object called deals. Add that at the end.',
            starter: T4_F2 + `\n`, goalNote: 'The last thing your script shows should be',
            must: [[/deals\s*\(\s*'adventure'\s*,\s*20\s*\)/i, 'Take the deals from `dbo.deals(\'Adventure\', 20)`.'], [/for\s+json\s+path/i, 'Finish with `FOR JSON PATH`.']],
            nudge: 'Select title and sale from the function, sort by sale, and finish with `FOR JSON PATH, ROOT(\'deals\')`.',
            hint: '`SELECT title, sale FROM dbo.deals(\'Adventure\', 20) ORDER BY sale FOR JSON PATH, ROOT(\'deals\');`',
            sol: T4_F3,
            why: 'The sale rule lives in one function, and everything else is built on top of it. If the shop decides to round differently, one change reaches the price list, the deals and the website at once.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 't16', title: 'Dynamic SQL, safely',
    lessons: [
      {
        id: 't16l1', title: 'Queries made from text', blurb: 'EXEC, the danger of gluing values in, and sp_executesql',
        steps: [
          { t: 'learn', h: 'Running a string',
            md: 'Sometimes the query isn’t known until the code runs: which boxes on a search page were filled in, say. T-SQL can build a query as text, and run it with `EXEC` and the variable in brackets. This is called dynamic SQL.\n\n`PRINT` the text before running it. It’s the easiest way to see what will really run.',
            code: `DECLARE @sql NVARCHAR(200) =\n  N'SELECT title FROM games WHERE id < 3';\nPRINT @sql;\nEXEC (@sql);` },
          { t: 'learn', h: 'Gluing in a value',
            md: 'A value can be glued into the text with `+`. A text value needs quotes around it in the query, and inside a string a quote is written twice. That’s where the runs of quotes come from.',
            code: `DECLARE @genre NVARCHAR(50) = N'Racing';\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title FROM games WHERE genre = '''\n  + @genre + N'''';\nPRINT @sql;\nEXEC (@sql);` },
          { t: 'learn', h: 'When the value is an attack',
            md: 'Suppose @genre comes from a search box, and someone types `x\' OR 1=1 --`. Glued in, it changes the query itself. `OR 1=1` is true for every row, and `--` turns the closing quote into a comment.\n\nThis is SQL injection. It’s behind some of the biggest data leaks there have been, and the same trick can rewrite a query to change or delete data.',
            code: `DECLARE @genre NVARCHAR(50) = N'x'' OR 1=1 --';\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title FROM games WHERE genre = '''\n  + @genre + N'''';\nPRINT @sql;\nEXEC (@sql);` },
          { t: 'choice', q: 'Why did every game come back?',
            opts: ['The typed text became part of the query, and OR 1=1 is always true', 'EXEC ignores the WHERE in a string it runs', 'NVARCHAR can’t hold quotes, so the filter was dropped', 'The query ran once for each genre in the table'], a: 0,
            why: 'Glued-in text is read as SQL. Whoever types the value gets to write part of the query.' },
          { t: 'learn', h: 'Parameters keep values as values',
            md: '`sp_executesql` runs dynamic SQL with parameters. The query names a parameter, `@g` here, and the value travels separately, never as part of the text. Whatever it holds, it’s only ever compared with genre.\n\nIt takes the query, then a list of its parameters with their types, then the values. The first two have to be `NVARCHAR`, which is what the `N` before each string is for.',
            code: `DECLARE @genre NVARCHAR(50) = N'x'' OR 1=1 --';\nEXEC sp_executesql\n  N'SELECT title FROM games WHERE genre = @g',\n  N'@g NVARCHAR(50)',\n  @g = @genre;\n\nSET @genre = N'Racing';\nEXEC sp_executesql\n  N'SELECT title FROM games WHERE genre = @g',\n  N'@g NVARCHAR(50)',\n  @g = @genre;` },
          { t: 'choice', q: 'In `EXEC sp_executesql @sql, N\'@g NVARCHAR(50)\', @g = @genre`, what is the second argument?',
            opts: ['The list of parameters the query uses, with their types', 'The value to search for, as a string', 'The name of the table the query reads', 'A note that goes into the server’s log'], a: 0,
            why: 'First the query, then the parameters it names, with their types, and last the values for them.' },
          { t: 'blank', q: 'Run it with a parameter', code: `EXEC ___\n  N'SELECT title FROM games WHERE price < @p',\n  N'@p INT',\n  @p = 12;`, gaps: ['sp_executesql'],
            opts: ['sp_executesql', 'sp_help', 'PRINT', 'QUOTENAME'],
            why: '`sp_executesql` is the procedure that takes parameters. `EXEC (@sql)` can’t.' },
          { t: 'code', q: 'Use `sp_executesql` to list the title and price of every game cheaper than @max, cheapest first, passing @max in as a parameter.',
            starter: `DECLARE @max INT = 15;\n`,
            must: [[/sp_executesql/i, 'Run the query with `EXEC sp_executesql`.']],
            mustNot: [[/\+\s*@max|@max\s*\+|cast\s*\(\s*@max/i, 'Pass @max in as a parameter, rather than gluing it into the text.']],
            nudge: 'The query names a parameter, such as `@m`. The second argument declares it as `INT`, and the third passes `@m = @max`.',
            hint: '`EXEC sp_executesql N\'SELECT title, price FROM games WHERE price < @m ORDER BY price\', N\'@m INT\', @m = @max;`',
            sol: `DECLARE @max INT = 15;\n\nEXEC sp_executesql\n  N'SELECT title, price FROM games\n    WHERE price < @m ORDER BY price',\n  N'@m INT',\n  @m = @max;` },
          { t: 'fix', q: 'A customer searched for `Rook\'s Gambit`, and the search fell over: the apostrophe in the title ended the quotes early. Rewrite it with `sp_executesql` and a parameter, so that any title works.',
            setup: T4_ROOK, starter: `DECLARE @find NVARCHAR(50) = N'Rook''s Gambit';\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT id, title, price FROM games\n    WHERE title = ''' + @find + N'''';\nEXEC (@sql);`,
            must: [[/sp_executesql/i, 'Run it with `EXEC sp_executesql`.']],
            mustNot: [[/\+\s*@find|@find\s*\+|'''\s*\+/i, 'Pass @find in as a parameter, rather than gluing it into the text.']],
            nudge: 'Put a parameter such as `@t` in the query where the glued-in title was, with no quotes round it. The value goes in through `sp_executesql`.',
            hint: '`EXEC sp_executesql N\'SELECT id, title, price FROM games WHERE title = @t\', N\'@t NVARCHAR(50)\', @t = @find;`',
            sol: `DECLARE @find NVARCHAR(50) = N'Rook''s Gambit';\nEXEC sp_executesql\n  N'SELECT id, title, price FROM games\n    WHERE title = @t',\n  N'@t NVARCHAR(50)',\n  @t = @find;`,
            why: 'The same mistake that lets an attacker in also breaks on an honest name with an apostrophe in it. Parameters fix both at once.' }
        ]
      },
      {
        id: 't16l2', title: 'Names that can’t be parameters', blurb: 'QUOTENAME, and a list of the names that are allowed',
        steps: [
          { t: 'learn', h: 'Names go in the text',
            md: 'A parameter can stand for a value, but never for the name of a column or a table. To let people choose the sort order, the column’s name has to go into the text itself.\n\nThat brings the danger back, because a name glued in is read as SQL, just as a value was. This works only while @sort holds an honest name.',
            code: `DECLARE @sort NVARCHAR(50) = N'price';\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title, price FROM games\n    WHERE genre = ''Racing''\n    ORDER BY ' + @sort;\nPRINT @sql;\nEXEC (@sql);` },
          { t: 'learn', h: 'QUOTENAME',
            md: '`QUOTENAME` wraps a name in square brackets, the way SQL Server writes any name that needs it. A `]` inside the name is doubled, so nothing can break out of the brackets.\n\nWhatever goes in comes out as exactly one name. A name that doesn’t exist makes the query fail, rather than changing what it does.',
            code: `SELECT QUOTENAME(N'price') AS a,\n  QUOTENAME(N'my column') AS b,\n  QUOTENAME(N'odd]name') AS c;` },
          { t: 'learn', h: 'A list of allowed names',
            md: 'Better still, check the name against the ones you allow, before building anything. `THROW` stops the code if it isn’t one of them.\n\nWith the check and `QUOTENAME` together, nothing strange gets into the query.',
            code: `DECLARE @sort NVARCHAR(50) = N'year';\nIF @sort NOT IN (N'title', N'price', N'year')\n  THROW 50001, 'Sort by title, price or year', 1;\n\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title, year FROM games\n    WHERE studio_id = 1\n    ORDER BY ' + QUOTENAME(@sort);\nPRINT @sql;\nEXEC (@sql);` },
          { t: 'choice', q: 'Why can’t @sort be passed to `sp_executesql` as a parameter?',
            opts: ['Parameters stand for values, and a column name isn’t a value', 'sp_executesql only takes numbers as parameters', 'ORDER BY can’t be used in dynamic SQL', 'It can, as long as it’s NVARCHAR'], a: 0,
            why: 'SQL Server works out which columns a query uses before any parameter values arrive. So names have to be in the text, which is why they need checking.' },
          { t: 'learn', h: 'Names in the text, values as parameters',
            md: 'A real search needs both. The column’s name goes in through the allowed list and `QUOTENAME`, and the values go in as parameters, exactly as before.',
            code: `DECLARE @sort NVARCHAR(50) = N'price';\nDECLARE @genre NVARCHAR(50) = N'Puzzle';\nIF @sort NOT IN (N'title', N'price', N'year')\n  THROW 50001, 'Sort by title, price or year', 1;\n\nDECLARE @sql NVARCHAR(300) =\n  N'SELECT title, price FROM games\n    WHERE genre = @g\n    ORDER BY ' + QUOTENAME(@sort);\nEXEC sp_executesql @sql,\n  N'@g NVARCHAR(50)', @g = @genre;` },
          { t: 'blank', q: 'Make the name safe to put in the text', code: `DECLARE @sort NVARCHAR(50) = N'year';\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title, year FROM games\n    WHERE genre = ''Puzzle''\n    ORDER BY ' + ___(@sort);\nEXEC (@sql);`, gaps: ['QUOTENAME'],
            opts: ['QUOTENAME', 'UPPER', 'TRIM', 'ISJSON'],
            why: '`QUOTENAME` makes whatever it’s given into one bracketed name, which can’t change what the query does.' },
          { t: 'code', last: true, q: 'Check @sort against the allowed names title, price and year, and throw error 50001 if it isn’t one of them. Then list the title and year of every Adventure game, sorted by @sort, using `QUOTENAME`.',
            starter: `DECLARE @sort NVARCHAR(50) = N'year';\n`, goalNote: 'The last thing your script shows should be',
            must: [[/not\s+in\s*\(/i, 'Check @sort with `IF @sort NOT IN (…)` before using it.'], [/\bthrow\b/i, 'When the name isn’t allowed, stop with `THROW`.'], [/quotename\s*\(\s*@sort\s*\)/i, 'Put the name into the text with `QUOTENAME(@sort)`.']],
            nudge: 'First the `IF … NOT IN … THROW`. Then build the text with `ORDER BY \' + QUOTENAME(@sort)` on the end, and run it.',
            hint: '`IF @sort NOT IN (N\'title\', N\'price\', N\'year\') THROW 50001, \'Sort by title, price or year\', 1;` then `DECLARE @sql NVARCHAR(200) = N\'SELECT title, year FROM games WHERE genre = \'\'Adventure\'\' ORDER BY \' + QUOTENAME(@sort);` and `EXEC (@sql);`',
            sol: `DECLARE @sort NVARCHAR(50) = N'year';\n\nIF @sort NOT IN (N'title', N'price', N'year')\n  THROW 50001, 'Sort by title, price or year', 1;\n\nDECLARE @sql NVARCHAR(200) =\n  N'SELECT title, year FROM games\n    WHERE genre = ''Adventure''\n    ORDER BY ' + QUOTENAME(@sort);\nEXEC (@sql);` },
          { t: 'fix', q: 'The shop wants the dearest Racing games first, so price DESC went into @sort. `QUOTENAME` made that one name, `[price DESC]`, and there’s no such column. Keep @sort as price, and add @dir for the direction. Check @dir against ASC and DESC, and add it to the text without `QUOTENAME`.',
            starter: `DECLARE @sort NVARCHAR(50) = N'price DESC';\nDECLARE @sql NVARCHAR(300) =\n  N'SELECT title, price FROM games\n    WHERE genre = ''Racing''\n    ORDER BY ' + QUOTENAME(@sort);\nEXEC (@sql);`,
            must: [[/not\s+in\s*\(\s*N?'(asc|desc)'\s*,\s*N?'(asc|desc)'\s*\)/i, 'Check @dir with `IF @dir NOT IN (N\'ASC\', N\'DESC\')` before it goes into the text.'], [/quotename\s*\(\s*@sort\s*\)/i, 'Keep `QUOTENAME(@sort)` for the column’s name.']],
            mustNot: [[/quotename\s*\(\s*@dir/i, 'ASC and DESC are words of SQL, not names, so `QUOTENAME` would break them. The check on @dir is what keeps it safe.']],
            nudge: 'Declare `@dir` as `N\'DESC\'`, check it with `NOT IN`, and add `N\' \' + @dir` after the `QUOTENAME`.',
            hint: '`DECLARE @dir NVARCHAR(4) = N\'DESC\'; IF @dir NOT IN (N\'ASC\', N\'DESC\') THROW 50002, \'Use ASC or DESC\', 1;` and end the text with `ORDER BY \' + QUOTENAME(@sort) + N\' \' + @dir;`',
            sol: `DECLARE @sort NVARCHAR(50) = N'price';\nDECLARE @dir NVARCHAR(4) = N'DESC';\nIF @dir NOT IN (N'ASC', N'DESC')\n  THROW 50002, 'Use ASC or DESC', 1;\n\nDECLARE @sql NVARCHAR(300) =\n  N'SELECT title, price FROM games\n    WHERE genre = ''Racing''\n    ORDER BY ' + QUOTENAME(@sort)\n  + N' ' + @dir;\nEXEC (@sql);` }
        ]
      },
      {
        id: 't16l3', title: 'Build: a search procedure', blurb: 'Three stages: optional filters, a safe sort, and a title search', build: true,
        steps: [
          { t: 'learn', h: 'One procedure, any mix of boxes',
            md: 'A search page has boxes that people can leave empty. Writing a query for every mix of boxes would take dozens. This build writes one procedure that puts together just the query it needs, safely.\n\nIt starts from `WHERE 1 = 1`, which is always true, so that every filter can be added the same way, with `AND`. It’s built in three stages, and your script carries over from each stage to the next.',
            code: `SELECT title, genre, price\nFROM games\nWHERE 1 = 1\n  AND genre = 'Puzzle'\nORDER BY title;` },
          { t: 'code', q: 'Stage 1. Create a procedure called find_games with two parameters that default to NULL: @genre `NVARCHAR(50)` and @max `INT`. It starts from `SELECT title, genre, price FROM games WHERE 1 = 1`, adds `AND genre = @g` when @genre isn’t NULL and `AND price <= @m` when @max isn’t NULL, then `ORDER BY title`, and runs it with `sp_executesql`. Then run it for Racing games up to 20.', starter: ``,
            verify: `EXEC find_games @max = 12;`, goalNote: 'Loop then runs it with only @max, set to 12. That should show',
            must: [[/create\s+proc(edure)?\s+(\[?dbo\]?\s*\.\s*)?\[?find_games\]?/i, 'Start with `CREATE PROCEDURE find_games`.'], [/sp_executesql/i, 'Run the query with `EXEC sp_executesql`.']],
            mustNot: [T4_GLUED],
            nudge: 'Keep the query in `@sql NVARCHAR(MAX)`, and add to it with `SET @sql += …` inside each `IF`. Pass both values every time: a filter that wasn’t added simply ignores its parameter.',
            hint: 'Parameters: `@genre NVARCHAR(50) = NULL, @max INT = NULL`. In the body: `IF @genre IS NOT NULL SET @sql += N\' AND genre = @g\';`, the same for @max, then `EXEC sp_executesql @sql, N\'@g NVARCHAR(50), @m INT\', @g = @genre, @m = @max;`',
            sol: T4_S1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a third parameter, @sort `NVARCHAR(50)`, defaulting to title. If it isn’t title, genre or price, throw error 50001 with the message Sort by title, genre or price. Use it, through `QUOTENAME`, in place of the fixed `ORDER BY title`. Then, at the end, list the Puzzle games, cheapest first.',
            starter: T4_S1 + `\n`, verify: `EXEC find_games @genre = N'Adventure', @sort = N'price';`, goalNote: 'Loop then lists the Adventure games by price. That should show',
            must: [[/not\s+in\s*\(/i, 'Check @sort with `IF @sort NOT IN (…)` first.'], [/\bthrow\s+50001/i, 'When the name isn’t allowed, stop with `THROW 50001, …`.'], [/quotename\s*\(\s*@sort\s*\)/i, 'Put the column in with `QUOTENAME(@sort)`.']],
            mustNot: [T4_GLUED],
            nudge: 'The check goes first in the body. At the end of the text, `ORDER BY title` becomes `ORDER BY \' + QUOTENAME(@sort)`.',
            hint: 'Add `@sort NVARCHAR(50) = N\'title\'` to the parameters. First in the body: `IF @sort NOT IN (N\'title\', N\'genre\', N\'price\') THROW 50001, \'Sort by title, genre or price\', 1;` Then `SET @sql += N\' ORDER BY \' + QUOTENAME(@sort);`',
            sol: T4_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Add @q `NVARCHAR(50)`, defaulting to NULL, to search titles. When it’s given, add `AND title LIKE @p` to the text, and pass `@p` the value `N\'%\' + @q + N\'%\'`. Then, at the end, search for er, sorted by price.',
            starter: T4_S2 + `\n`, verify: `EXEC find_games @q = N'u', @sort = N'genre';`, goalNote: 'Loop then searches for u, sorted by genre. That should show',
            must: [[/like\s+@\w+/i, 'Compare with a parameter: `AND title LIKE @p`.']],
            mustNot: [T4_GLUED],
            nudge: 'Build the pattern in a variable first, `DECLARE @pattern NVARCHAR(60) = N\'%\' + @q + N\'%\';`. It’s a value, so it goes in as a third parameter.',
            hint: 'Add `@q NVARCHAR(50) = NULL` to the parameters, and `IF @q IS NOT NULL SET @sql += N\' AND title LIKE @p\';` before the sort. Then `EXEC sp_executesql @sql, N\'@g NVARCHAR(50), @m INT, @p NVARCHAR(60)\', @g = @genre, @m = @max, @p = @pattern;`',
            sol: T4_S3,
            why: 'That completes Level 4. The procedure answers any mix of filters with one small, exact query, and nothing typed into a box can change what that query does. Triggers that keep records, JSON in and out, functions that hold the rules, and dynamic SQL done safely: that’s the everyday toolkit of a SQL Server developer.' }
        ]
      }
    ]
  }
);
