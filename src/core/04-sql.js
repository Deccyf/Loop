  /* ════════════ SQL (SQLite, via sql.js) ════════════ */
  var SQLP = null;
  function sqlReady() {
    if (!SQLP) {
      var init = (typeof initSqlJs !== 'undefined') ? initSqlJs : null;
      if (!init) return Promise.resolve(null);
      SQLP = init();
    }
    return SQLP.then(function (x) { return x; }, function () { SQLP = null; return null; });
  }
  function sqlCell(v) { return v === null ? 'NULL' : typeof v === 'number' && v % 1 !== 0 ? String(Math.round(v * 100) / 100) : String(v); }
  function sqlTable(cols, rows) {
    var all = [cols].concat(rows.map(function (r) { return r.map(sqlCell); }));
    var w = cols.map(function (_, i) { return Math.max.apply(null, all.map(function (r) { return r[i].length; })); });
    var lines = all.map(function (r) { return r.map(function (c, i) { return i === r.length - 1 ? c : c + new Array(w[i] - c.length + 1).join(' '); }).join(' | '); });
    if (!rows.length) lines.push('(no rows)');
    return lines.join('\n') + '\n';
  }
  /* opts: setup (SQL that builds the starting tables), onOut(text), last (keep only the final result as `out`) */
  function runSql(code, opts) {
    opts = opts || {};
    return sqlReady().then(function (SQL) {
      if (!SQL) return { out: '', screen: '', err: 'ENGINE', line: null, steps: [] };
      var db = new SQL.Database(), outs = [], screen = '', err = null, shown = 0;
      var show = function (t) { screen += t; if (opts.onOut) opts.onOut(t); };
      try {
        if (opts.setup) db.run(opts.setup);
        var it = db.iterateStatements(code), step = it.next();
        while (!step.done) {
          var stmt = step.value, cols = stmt.getColumnNames(), rows = [], kind = (stmt.getSQL().replace(/^(\s|--[^\n]*\n?)+/, '').match(/^\w+/) || [''])[0].toUpperCase();
          // a recursive query with no stopping condition would otherwise run for ever
          var seen = 0, began = Date.now();
          while (stmt.step()) {
            if (rows.length < 60) rows.push(stmt.get());
            if (++seen > 5000 || (seen % 250 === 0 && Date.now() - began > 2500)) { try { stmt.free(); } catch (e3) { } throw new Error('STOPPED'); }
          }
          if (shown++) show('\n');
          if (cols.length) { var t = sqlTable(cols, rows); outs.push(t); show(t); }
          else if (kind === 'INSERT' || kind === 'UPDATE' || kind === 'DELETE') { var n = db.getRowsModified(); show(n + (n === 1 ? ' row ' : ' rows ') + (kind === 'INSERT' ? 'added' : kind === 'UPDATE' ? 'changed' : 'removed') + '\n'); }
          else show('Done\n');
          step = it.next();
        }
      } catch (e) { err = 'SqlError: ' + ((e && e.message) || e); }
      try { db.close(); } catch (e2) { }
      return { out: opts.last ? (outs[outs.length - 1] || '') : outs.join('\n'), screen: screen, err: err, line: null, steps: [] };
    });
  }
  function friendlySql(err) {
    var m = String(err), detail = m.replace(/^\w+:\s*/, ''), tip, x;
    if (/STOPPED/.test(m)) return { name: 'Stopped', line: null, detail: 'the query kept producing rows', tip: 'It passed 5,000 rows without finishing. That usually means a recursive query with no stopping condition. Check the `WHERE` in its second half.' };
    if ((x = m.match(/no such table: (\S+)/))) tip = 'There’s no table called `' + x[1] + '`. Check the spelling of the table name.';
    else if ((x = m.match(/no such column: (\S+)/))) tip = 'There’s no column called `' + x[1] + '`. Check the spelling. If it’s meant to be a piece of text, it needs single quotes around it.';
    else if (/incomplete input/.test(m)) tip = 'The query stops before it’s finished. Look for a missing bracket, quote or value at the end.';
    else if (/unrecognized token/.test(m)) tip = 'There’s something SQL can’t read, most often a quote that opens but never closes. Text goes in single quotes.';
    else if ((x = m.match(/near "([^"]+)": syntax error/))) tip = 'SQL got lost at `' + x[1] + '`. The slip is usually just before it: a misspelt keyword, a missing comma, or the parts of the query in the wrong order.';
    else if (/misuse of aggregate/.test(m)) tip = 'A function such as COUNT or SUM can’t be used in WHERE. Test it with HAVING instead.';
    else if (/values for \d+ columns|has \d+ columns but/.test(m)) tip = 'The number of values doesn’t match the number of columns in the table.';
    else if (/within a transaction/.test(m)) tip = 'A transaction is already open. Finish it with `COMMIT` or `ROLLBACK` before starting another.';
    else if (/no transaction is active/.test(m)) tip = 'There’s no open transaction to finish. Start one with `BEGIN` first.';
    else if ((x = m.match(/misuse of window function (\w+)/))) tip = '`' + x[1] + '` is a window function, so it needs `OVER (...)` after it to say which rows to look at.';
    else if (/do not have the same number of result columns/.test(m)) tip = 'Both halves of a `UNION` need the same number of columns.';
    else if ((x = m.match(/(view|index) (\S+) already exists/))) tip = 'There’s already ' + (x[1] === 'index' ? 'an index' : 'a view') + ' called `' + x[2] + '`. Check that the code doesn’t create it twice.';
    else if (/FOREIGN KEY constraint failed/.test(m)) tip = 'That row points at something that isn’t in the other table, or something else still points at the row you’re removing. Check the id it refers to.';
    else if ((x = m.match(/NOT NULL constraint failed: (\S+)/))) tip = 'The column `' + x[1].split('.').pop() + '` can’t be left empty. Give it a value in the insert.';
    else if ((x = m.match(/UNIQUE constraint failed: (\S+)/))) tip = 'There’s already a row with that value in `' + x[1].split('.').pop() + '`, and that column only allows each value once.';
    else if (/CHECK constraint failed/.test(m)) tip = 'That row fails a `CHECK` rule on the table, so the database refused it.';
    else if (/constraint failed/.test(m)) tip = 'That would break one of the table’s rules, such as two rows sharing the same id.';
    else if ((x = m.match(/table (\S+) already exists/))) tip = 'There’s already a table called `' + x[1] + '`. Check that the code doesn’t create it twice.';
    else if ((x = m.match(/table (\S+) has (\d+) columns but (\d+) values/))) tip = 'The table `' + x[1] + '` has ' + x[2] + ' columns, but the insert gives ' + x[3] + ' values. Either give every column a value, or list the columns you’re filling after the table name.';
    else tip = 'Read the message, then check the query a word at a time.';
    return { name: 'SQL error', line: null, detail: detail, tip: tip };
  }

