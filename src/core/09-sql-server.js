  /* ── SQL Server: T-SQL, run on top of the SQL engine ──
     The script is split into statements here. Variables, IF, WHILE, procedures and TRY/CATCH are carried out here too.
     Each plain query is translated from T-SQL into the SQLite dialect and handed to the engine, with the variables bound in. */
  var TSQL = (function () {
    /* An engine message that starts with SQL Server's own words and then explains them keeps only SQL Server's words, as ERROR_MESSAGE()
       would give them. The explanation is kept aside in TIPFOR, for the tip under the error. */
    var TIPFOR = {};
    function Oops(msg) {
      var m = /^((?:Incorrect syntax near (?:the keyword )?\x27[^\x27]*\x27|\x27[^\x27]*\x27 is not a recognized built-in function name)\.) (\S[\s\S]*)$/.exec(msg);
      if (m) { msg = m[1]; TIPFOR[msg] = m[2]; }
      this.tsql = msg;
    }
    var E = function (msg) { return new Oops(msg); };
    var isOp = function (t, v) { return !!t && t.t === 'op' && t.v === v; };
    var isDbo = function (t) { return !!t && t.t === 'id' && String(t.v).toLowerCase() === 'dbo'; };   // the default schema, written dbo or [dbo]

    /* 1. Tokens. `u` is the upper-case word, set only for plain names, so [bracketed] names are never taken for keywords. */
    function toks(src) {
      var out = [], i = 0, n = src.length, c, m, rest, nl = true;
      var push = function (t, v, raw, len) { var o = { t: t, v: v, raw: raw === undefined ? v : raw, nl: nl }; out.push(o); nl = false; i += len; return o; };
      while (i < n) {
        c = src.charAt(i);
        if (c === '\n') { nl = true; i++; continue; }
        if (/\s/.test(c)) { i++; continue; }
        rest = src.slice(i);
        if (rest.slice(0, 2) === '--') { m = rest.indexOf('\n'); i += m < 0 ? rest.length : m; continue; }
        if (rest.slice(0, 2) === '/*') { m = rest.indexOf('*/'); i += m < 0 ? rest.length : m + 2; continue; }
        if ((m = /^N?'((?:[^']|'')*)'/.exec(rest))) { push('str', m[1].replace(/''/g, "'"), "'" + m[1] + "'", m[0].length); continue; }
        if (c === "'") throw E('Unclosed quotation mark after the character string.');
        if ((m = /^\[([^\]]*)\]/.exec(rest))) { push('id', m[1], m[0], m[0].length); continue; }
        if ((m = /^"([^"]*)"/.exec(rest))) { push('id', m[1], m[0], m[0].length); continue; }
        if ((m = /^@@?[A-Za-z_]\w*/.exec(rest))) { push('var', m[0].toLowerCase(), m[0], m[0].length); continue; }
        if ((m = /^##?[A-Za-z_]\w*/.exec(rest))) { push('id', m[0], '"' + m[0] + '"', m[0].length).temp = true; continue; }
        if ((m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(rest))) { push('num', m[0], m[0], m[0].length); continue; }
        if ((m = /^[A-Za-z_]\w*/.exec(rest))) { push('id', m[0], m[0], m[0].length).u = m[0].toUpperCase(); continue; }
        if ((m = /^(<>|!=|<=|>=|\+=|-=|\*=|\/=|\|\||[-+*\/%=<>(),;.:])/.exec(rest))) { push('op', m[0], m[0], m[0].length); continue; }
        throw E("Incorrect syntax near '" + c + "'.");
      }
      return out;
    }
    var words = function (list) { var o = {}; list.split(' ').forEach(function (w) { o[w] = true; }); return o; };
    var BODY = words('BEGIN SELECT INSERT UPDATE DELETE SET PRINT EXEC EXECUTE RETURN DECLARE IF WHILE BREAK CONTINUE THROW RAISERROR DROP CREATE TRUNCATE ALTER COMMIT ROLLBACK WITH SAVE WAITFOR');
    var ALWAYS = words('DECLARE PRINT WHILE EXEC EXECUTE RETURN GO TRUNCATE BEGIN END ELSE COMMIT ROLLBACK BREAK CONTINUE THROW RAISERROR USE SAVE WAITFOR');
    var SHORT = words('DECLARE SET PRINT EXEC EXECUTE RETURN BEGIN COMMIT ROLLBACK SAVE WAITFOR');      // statements that end where the next one starts, semicolon or not
    var QUERY = words('SELECT INSERT UPDATE DELETE');
    function boundary(kind, u, prev) {                    // does the word u start a new statement, given the one in hand?
      var pu = prev && prev.u;
      if (ALWAYS[u]) return true;
      if (u === 'IF') return !(pu === 'TABLE' || pu === 'VIEW' || pu === 'PROCEDURE' || pu === 'PROC' || pu === 'INDEX');
      if (u === 'CREATE' || u === 'DROP') return true;
      if (u === 'ALTER') return pu !== 'OR';
      if (u === 'SELECT') return (SHORT[kind] || kind === 'SELECT' || kind === 'UPDATE' || kind === 'DELETE') && !(pu === 'UNION' || pu === 'ALL' || pu === 'EXCEPT' || pu === 'INTERSECT');
      if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE' || u === 'MERGE') return (SHORT[kind] || QUERY[kind]) && pu !== 'ON';
      if (u === 'SET') return SHORT[kind] || kind === 'SELECT' || kind === 'INSERT' || kind === 'DELETE';
      return false;
    }

    /* 2. Statements: { k: 'sql' | 'if' | 'while' | 'block' | 'try' | 'proc', … } */
    function parse(ts) {
      var p = 0;
      var up = function (k) { return ts[k] ? ts[k].u : undefined; };
      var semis = function () { while (isOp(ts[p], ';')) p++; };
      function cond() {
        var start = p, depth = 0, t;
        while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) depth--; else if (depth === 0 && p > start && ((t.u && BODY[t.u]) || isOp(t, ';'))) break; p++; }
        if (p === start) throw E('An IF or WHILE needs a condition after it.');
        return ts.slice(start, p);
      }
      function simple() {
        var start = p, depth = 0, cas = 0, kind = ts[p].u || '', t, out;
        if (kind === 'GO' || kind === 'USE') { p = Math.min(ts.length, p + (kind === 'USE' ? 2 : 1)); out = ts.slice(start, p); semis(); return { k: 'sql', toks: out, kind: kind }; }   // a batch separator, and a change of database: one line each
        while (p < ts.length) {
          t = ts[p];
          if (isOp(t, '(')) depth++; else if (isOp(t, ')')) depth--;
          else if (isOp(t, ';') && depth === 0) break;
          else if (t.u === 'CASE') cas++;
          else if (t.u === 'END' && cas > 0) cas--;
          else if (p > start && depth === 0 && cas === 0 && t.u && boundary(kind, t.u, ts[p - 1])) break;
          p++;
        }
        out = ts.slice(start, p); semis();
        return { k: 'sql', toks: out, kind: kind };
      }
      function block() { var list = [], s; semis(); while (p < ts.length && up(p) !== 'END') { s = stmt(); if (s) list.push(s); semis(); } return list; }
      function proc(q, fn) {
        var name, params = [], body, t, par, depth, wrapped = false, what = fn ? 'function' : 'procedure', ret, j2;
        p = q;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('A ' + what + ' needs a name after CREATE ' + what.toUpperCase() + '.');
        name = ts[p].v.toLowerCase(); p++;
        if (isOp(ts[p], '(')) { wrapped = true; p++; }
        while (ts[p] && ts[p].t === 'var') {
          par = { name: ts[p].v, type: '', def: null }; p++;
          if (up(p) === 'AS') p++;
          depth = 0;
          while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) { if (depth === 0) break; depth--; } else if (depth === 0 && (isOp(t, ',') || isOp(t, '=') || t.u === 'AS' || t.u === 'OUTPUT' || t.u === 'OUT')) break; if (!par.type && t.u) par.type = t.u; p++; }
          if (isOp(ts[p], '=')) { p++; par.def = []; depth = 0; while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) { if (depth === 0) break; depth--; } else if (depth === 0 && (isOp(t, ',') || t.u === 'AS' || t.u === 'OUTPUT' || t.u === 'OUT')) break; par.def.push(t); p++; } }
          if (up(p) === 'OUTPUT' || up(p) === 'OUT') { par.out = true; p++; }
          params.push(par);
          if (isOp(ts[p], ',')) p++; else break;
        }
        if (wrapped) { if (!isOp(ts[p], ')')) throw E('The list of parameters is missing its closing bracket.'); p++; }
        else if (fn) throw E('A function’s parameters go in brackets after its name, even when there are none: CREATE FUNCTION dbo.' + name + '(…).');
        if (fn) {                                         // RETURNS type, or RETURNS TABLE AS RETURN (SELECT …)
          if (up(p) !== 'RETURNS') throw E("Incorrect syntax in the function '" + name + "'. After its parameters comes RETURNS and a type.");
          p++; ret = ts[p] && ts[p].u; if (!ret) throw E('RETURNS needs a type, such as INT, or TABLE.');
          p++; if (isOp(ts[p], '(')) { j2 = close(ts, p); p = j2 + 1; }
          if (up(p) !== 'AS') throw E("Incorrect syntax in the function '" + name + "'. The word AS has to come before its body.");
          p++;
          if (ret === 'TABLE') {
            if (up(p) !== 'RETURN') throw E('A function that RETURNS TABLE has a body of RETURN and a SELECT in brackets.');
            p++; var st0 = p, d0 = 0;
            while (p < ts.length) { if (isOp(ts[p], '(')) d0++; else if (isOp(ts[p], ')')) d0--; else if (d0 === 0 && (isOp(ts[p], ';') || ts[p].u === 'GO')) break; p++; }
            var q2 = ts.slice(st0, p); if (isOp(q2[0], '(') && close(q2, 0) === q2.length - 1) q2 = q2.slice(1, -1);
            var dq = 0, ord = false, topped = false;      // as in SQL Server, a stored query can't be sorted unless TOP or OFFSET says how many rows
            q2.forEach(function (t, k) { if (isOp(t, '(')) dq++; else if (isOp(t, ')')) dq--; else if (dq === 0 && t.u === 'ORDER' && q2[k + 1] && q2[k + 1].u === 'BY') ord = true; else if (dq === 0 && (t.u === 'TOP' || t.u === 'OFFSET')) topped = true; });
            if (ord && !topped) throw E('The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.');
            semis();
            return { k: 'func', name: name, params: params, table: true, query: q2 };
          }
          return { k: 'func', name: name, params: params, ret: ret, body: bodyOf('function') };
        }
        if (up(p) !== 'AS') throw E("Incorrect syntax in the procedure '" + name + "'. The word AS has to come before its body.");
        p++;
        if (up(p) === 'BEGIN' && up(p + 1) !== 'TRAN' && up(p + 1) !== 'TRANSACTION' && up(p + 1) !== 'TRY') { body = stmt(); goNext('procedure'); }
        else { body = { k: 'block', body: [] }; semis(); while (p < ts.length && up(p) !== 'GO') { body.body.push(stmt()); semis(); } }
        return { k: 'proc', name: name, params: params, body: body };
      }
      function bodyOf(what) {                              // what follows AS in a procedure or a trigger: one BEGIN … END, or everything up to GO
        if (up(p) === 'BEGIN' && up(p + 1) !== 'TRAN' && up(p + 1) !== 'TRANSACTION' && up(p + 1) !== 'TRY') { var b0 = stmt(); goNext(what); return b0; }
        var b = { k: 'block', body: [] }; semis(); while (p < ts.length && up(p) !== 'GO') { b.body.push(stmt()); semis(); } return b;
      }
      /* In SQL Server everything up to GO belongs to the procedure, trigger or function, even after its END. Rather than quietly
         swallowing the statements that follow, say so: they were almost always meant to run after it. */
      function goNext(what) {
        semis();
        if (p < ts.length && up(p) !== 'GO') throw E('Everything after CREATE ' + what.toUpperCase() + ', up to the next GO, belongs to it, so the lines after its END would become part of the ' + what + '. Put GO on a line of its own after its END.');
      }
      /* CREATE TRIGGER name ON table AFTER INSERT, UPDATE, DELETE AS … */
      function trigger(q) {
        var name, table, events = {}, how = "It reads CREATE TRIGGER name ON table AFTER INSERT AS, and then its body.";
        p = q;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('A trigger needs a name after CREATE TRIGGER.');
        name = ts[p].v.toLowerCase(); p++;
        if (up(p) !== 'ON') throw E("Incorrect syntax in the trigger '" + name + "'. " + how);
        p++;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('The trigger needs the name of its table after ON.');
        table = ts[p].v; p++;
        if (up(p) === 'INSTEAD') throw E('INSTEAD OF triggers aren’t available on this practice server. Use AFTER.');
        if (up(p) !== 'AFTER' && up(p) !== 'FOR') throw E("Incorrect syntax in the trigger '" + name + "'. " + how);
        p++;
        while (up(p) === 'INSERT' || up(p) === 'UPDATE' || up(p) === 'DELETE') { events[up(p)] = true; p++; if (isOp(ts[p], ',')) p++; }
        if (!Object.keys(events).length) throw E("The trigger '" + name + "' has to say what it follows: AFTER INSERT, AFTER UPDATE, AFTER DELETE, or a list of them.");
        if (up(p) !== 'AS') throw E("Incorrect syntax in the trigger '" + name + "'. The word AS has to come before its body.");
        p++;
        return { k: 'trigger', name: name, table: table, events: events, body: bodyOf('trigger') };
      }
      function stmt() {
        semis();
        if (p >= ts.length) return null;
        var u = up(p), c, node, tb, cb, q;
        if (u === 'IF') { p++; c = cond(); node = { k: 'if', cond: c, then: stmt(), els: null }; if (!node.then) throw E('The IF has nothing to do after its condition.'); semis(); if (up(p) === 'ELSE') { p++; node.els = stmt(); } return node; }
        if (u === 'WHILE') { p++; c = cond(); node = { k: 'while', cond: c, body: stmt() }; if (!node.body) throw E('The WHILE has nothing to repeat.'); return node; }
        if (u === 'ELSE') throw E("Incorrect syntax near the keyword 'ELSE'. It has to follow an IF.");
        if (u === 'END') throw E("Incorrect syntax near the keyword 'END'. There’s no BEGIN for it to close.");
        if (u === 'BEGIN') {
          if (up(p + 1) === 'TRAN' || up(p + 1) === 'TRANSACTION') return simple();
          if (up(p + 1) === 'TRY') {
            p += 2; tb = block();
            if (up(p) !== 'END' || up(p + 1) !== 'TRY') throw E('BEGIN TRY needs a matching END TRY.');
            p += 2; semis();
            if (up(p) !== 'BEGIN' || up(p + 1) !== 'CATCH') throw E('A TRY block has to be followed by BEGIN CATCH.');
            p += 2; cb = block();
            if (up(p) !== 'END' || up(p + 1) !== 'CATCH') throw E('BEGIN CATCH needs a matching END CATCH.');
            p += 2;
            return { k: 'try', body: tb, handler: cb };
          }
          p++; tb = block();
          if (up(p) !== 'END') throw E('A BEGIN is never closed. Every BEGIN needs an END.');
          p++;
          return { k: 'block', body: tb };
        }
        if (u === 'CREATE' || u === 'ALTER') { q = p + 1; if (up(q) === 'OR' && up(q + 1) === 'ALTER') q += 2; if (up(q) === 'PROC' || up(q) === 'PROCEDURE') return proc(q + 1); if (up(q) === 'TRIGGER') return trigger(q + 1); if (up(q) === 'FUNCTION') return proc(q + 1, true); }
        return simple();
      }
      var list = [], s;
      while (p < ts.length) { s = stmt(); if (s) list.push(s); }
      return list;
    }

    /* 3. Translation from T-SQL to the engine's dialect */
    var text = function (ts) { return ts.map(function (t) { return t.raw; }).join(' '); };
    function close(ts, i) { var d = 0, k; for (k = i; k < ts.length; k++) { if (isOp(ts[k], '(')) d++; else if (isOp(ts[k], ')')) { d--; if (d === 0) return k; } } throw E("Incorrect syntax: a bracket is never closed."); }
    function split(ts) { var parts = [[]], d = 0; ts.forEach(function (t) { if (isOp(t, '(')) d++; else if (isOp(t, ')')) d--; if (isOp(t, ',') && d === 0) parts.push([]); else parts[parts.length - 1].push(t); }); return parts; }
    var NOW = "DATETIME('now', 'localtime')";
    var yr = function (d) { return "CAST(STRFTIME('%Y', " + d + ") AS INTEGER)"; }, mo = function (d) { return "CAST(STRFTIME('%m', " + d + ") AS INTEGER)"; }, dy = function (d) { return "CAST(STRFTIME('%d', " + d + ") AS INTEGER)"; };
    var PART = { year: 'year', yy: 'year', yyyy: 'year', quarter: 'quarter', qq: 'quarter', q: 'quarter', month: 'month', mm: 'month', m: 'month', week: 'week', wk: 'week', ww: 'week', day: 'day', dd: 'day', d: 'day', weekday: 'weekday', dw: 'weekday', hour: 'hour', hh: 'hour', minute: 'minute', mi: 'minute', n: 'minute', second: 'second', ss: 'second', s: 'second' };
    var part = function (a) { var p = PART[String(a).trim().toLowerCase()]; if (!p) throw E("'" + String(a).trim() + "' is not a recognized datepart option."); return p; };
    var need = function (name, a, n) { if (a.length < n) throw E('The ' + name + ' function requires ' + n + ' argument' + (n === 1 ? '' : 's') + '.'); };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var typed = function (type, x) {                      // CAST and CONVERT
      var t = String(type).trim().toUpperCase().replace(/\s*\(.*$/, ''), sc = /^\s*(?:DECIMAL|NUMERIC)\s*\(\s*\d+\s*,\s*(\d+)\s*\)/i.exec(String(type));
      if (sc) return 'ROUND(CAST(' + x + ' AS REAL), ' + sc[1] + ')';
      if (t === 'DATE') return 'DATE(' + x + ')';
      if (t === 'DATETIME' || t === 'DATETIME2' || t === 'SMALLDATETIME') return 'DATETIME(' + x + ')';
      if (/^(INT|BIGINT|SMALLINT|TINYINT|BIT|INTEGER)$/.test(t)) return 'CAST(' + x + ' AS INTEGER)';
      if (/^(DECIMAL|NUMERIC|FLOAT|REAL|MONEY|SMALLMONEY)$/.test(t)) return 'CAST(' + x + ' AS REAL)';
      if (/^(VARCHAR|NVARCHAR|CHAR|NCHAR|TEXT|NTEXT)$/.test(t)) return 'CAST(' + x + ' AS TEXT)';
      throw E("Type " + String(type).trim() + " is not a defined system type.");
    };
    var FN = {
      /* JSON: SQL Server's functions, on the engine's own. A path may start with lax or strict; lax is what's done here. */
      JSON_VALUE: function (a) { need('JSON_VALUE', a, 2); var p = jpath(a[1]); return "(CASE WHEN JSON_TYPE(" + a[0] + ', ' + p + ") IN ('object', 'array') THEN NULL ELSE JSON_EXTRACT(" + a[0] + ', ' + p + ') END)'; },
      JSON_QUERY: function (a) { need('JSON_QUERY', a, 1); var p = a[1] ? jpath(a[1]) : "'$'"; return "(CASE WHEN JSON_TYPE(" + a[0] + ', ' + p + ") IN ('object', 'array') THEN JSON_EXTRACT(" + a[0] + ', ' + p + ') ELSE NULL END)'; },
      ISJSON: function (a) { need('ISJSON', a, 1); return 'JSON_VALID(' + a[0] + ')'; },
      JSON_MODIFY: function (a) { need('JSON_MODIFY', a, 3); var p = jpath(a[1]); return '(CASE WHEN (' + a[2] + ') IS NULL THEN JSON_REMOVE(' + a[0] + ', ' + p + ') ELSE JSON_SET(' + a[0] + ', ' + p + ', ' + a[2] + ') END)'; },
      QUOTENAME: function (a) { need('QUOTENAME', a, 1); return "('[' || REPLACE(" + a[0] + ", ']', ']]') || ']')"; },
      JSON_ARRAY: function (a) { return 'JSON_ARRAY(' + a.join(', ') + ')'; },
      JSON_ARRAYAGG: function (a) { need('JSON_ARRAYAGG', a, 1); return 'JSON_GROUP_ARRAY(' + a[0] + ')'; },
      JSON_OBJECT: function (a, inner) { return 'JSON_OBJECT(' + pairs(inner, 'JSON_OBJECT').join(', ') + ')'; },
      JSON_OBJECTAGG: function (a, inner) { var pr = pairs(inner, 'JSON_OBJECTAGG'); if (pr.length !== 2) throw E('JSON_OBJECTAGG takes one key and one value: JSON_OBJECTAGG(name: value).'); return 'JSON_GROUP_OBJECT(' + pr.join(', ') + ')'; },
      GETDATE: function () { return '(' + NOW + ')'; }, SYSDATETIME: function () { return '(' + NOW + ')'; }, GETUTCDATE: function () { return "(DATETIME('now'))"; },
      LEN: function (a) { need('LEN', a, 1); return 'LENGTH(RTRIM(' + a[0] + '))'; },
      ISNULL: function (a) { need('ISNULL', a, 2); return 'IFNULL(' + a[0] + ', ' + a[1] + ')'; },
      CHARINDEX: function (a) { need('CHARINDEX', a, 2); return 'INSTR(' + a[1] + ', ' + a[0] + ')'; },
      LEFT: function (a) { need('LEFT', a, 2); return 'SUBSTR(' + a[0] + ', 1, ' + a[1] + ')'; },
      RIGHT: function (a) { need('RIGHT', a, 2); return 'SUBSTR(' + a[0] + ', -(' + a[1] + '))'; },
      YEAR: function (a) { need('YEAR', a, 1); return yr(a[0]); }, MONTH: function (a) { need('MONTH', a, 1); return mo(a[0]); }, DAY: function (a) { need('DAY', a, 1); return dy(a[0]); },
      DATEADD: function (a) {
        need('DATEADD', a, 3);
        var p = part(a[0]), n = '(' + a[1] + ')', d = a[2], unit = { year: 'years', quarter: 'months', month: 'months', week: 'days', day: 'days', weekday: 'days', hour: 'hours', minute: 'minutes', second: 'seconds' }[p];
        var mod = (p === 'week' ? '(' + n + ' * 7)' : p === 'quarter' ? '(' + n + ' * 3)' : n) + " || ' " + unit + "'";
        return p === 'hour' || p === 'minute' || p === 'second' ? 'DATETIME(' + d + ', ' + mod + ')' : '(CASE WHEN LENGTH(' + d + ') > 10 THEN DATETIME(' + d + ', ' + mod + ') ELSE DATE(' + d + ', ' + mod + ') END)';
      },
      DATEDIFF: function (a) {
        need('DATEDIFF', a, 3);
        var p = part(a[0]), s = a[1], e = a[2], days = 'CAST(JULIANDAY(DATE(' + e + ')) - JULIANDAY(DATE(' + s + ')) AS INTEGER)';
        return p === 'day' || p === 'weekday' ? days : p === 'week' ? '(' + days + ' / 7)' : p === 'month' ? '((' + yr(e) + ' - ' + yr(s) + ') * 12 + ' + mo(e) + ' - ' + mo(s) + ')' : p === 'quarter' ? '(((' + yr(e) + ' - ' + yr(s) + ') * 12 + ' + mo(e) + ' - ' + mo(s) + ') / 3)'
          : p === 'year' ? '(' + yr(e) + ' - ' + yr(s) + ')' : 'CAST(ROUND((JULIANDAY(' + e + ') - JULIANDAY(' + s + ')) * ' + (p === 'hour' ? 24 : p === 'minute' ? 1440 : 86400) + ') AS INTEGER)';
      },
      DATEPART: function (a) {
        need('DATEPART', a, 2);
        var p = part(a[0]), d = a[1], f = function (c) { return "CAST(STRFTIME('" + c + "', " + d + ") AS INTEGER)"; };
        return p === 'year' ? yr(d) : p === 'month' ? mo(d) : p === 'day' ? dy(d) : p === 'quarter' ? '((' + mo(d) + ' + 2) / 3)' : p === 'weekday' ? '(' + f('%w') + ' + 1)' : p === 'week' ? '(' + f('%W') + ' + 1)' : f(p === 'hour' ? '%H' : p === 'minute' ? '%M' : '%S');
      },
      DATENAME: function (a) {
        need('DATENAME', a, 2);
        var p = part(a[0]), d = a[1];
        if (p === 'month') return '(CASE ' + mo(d) + MONTHS.map(function (m, i) { return ' WHEN ' + (i + 1) + " THEN '" + m + "'"; }).join('') + ' END)';
        if (p === 'weekday') return "(CASE CAST(STRFTIME('%w', " + d + ') AS INTEGER)' + DAYS.map(function (m, i) { return ' WHEN ' + i + " THEN '" + m + "'"; }).join('') + ' END)';
        return 'CAST(' + FN.DATEPART(a) + ' AS TEXT)';
      },
      DATEFROMPARTS: function (a) { need('DATEFROMPARTS', a, 3); return "PRINTF('%04d-%02d-%02d', " + a[0] + ', ' + a[1] + ', ' + a[2] + ')'; },
      EOMONTH: function (a) { need('EOMONTH', a, 1); return 'DATE(' + a[0] + ", 'start of month', '+1 month', '-1 day')"; },
      CONVERT: function (a) { need('CONVERT', a, 2); return typed(a[0], a[1]); },
      CAST: function (a, inner) {
        var d = 0, k, at = -1;
        for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; }
        if (at < 0) throw E("Incorrect syntax near 'CAST'. It’s written CAST(value AS type).");
        return typed(text(inner.slice(at + 1)), text(plus(fx(inner.slice(0, at)))));      // a + between pieces of text inside joins them, as anywhere else
      },
      REPLICATE: function (a) { need('REPLICATE', a, 2); return "(CASE WHEN (" + a[1] + ") < 0 THEN NULL ELSE REPLACE(HEX(ZEROBLOB(" + a[1] + ")), '00', " + a[0] + ') END)'; },
      STRING_AGG: function (a) { need('STRING_AGG', a, 2); return 'GROUP_CONCAT(' + a[0] + ', ' + a[1] + ')'; },
      CONCAT: function (a) { need('CONCAT', a, 2); return '(' + a.map(function (x) { return 'IFNULL(' + x + ", '')"; }).join(' || ') + ')'; },
      SCOPE_IDENTITY: function () { return 'LAST_INSERT_ROWID()'; },
      NEWID: function () { return 'LOWER(HEX(RANDOMBLOB(16)))'; },
      ERROR_MESSAGE: function () { return '@__error'; },
      ERROR_NUMBER: function () { return '@__errnum'; },
      CEILING: function (a) { need('CEILING', a, 1); return 'CEIL(' + a[0] + ')'; },
      FORMAT: function () { throw E('FORMAT isn’t available on this practice server. Use CONVERT, or the date parts, instead.'); }
    };
    var jpath = function (p) { return String(p).replace(/^'\s*(?:lax|strict)\s+/i, "'"); };
    var pairs = function (inner, name) {                  // 'key': value, … as key, value, …
      var out = [];
      split(inner).forEach(function (one) {
        var k = -1, d = 0, i;
        for (i = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && isOp(one[i], ':')) { k = i; break; } }
        if (k < 1) throw E('In ' + name + ', each item is a key, a colon and a value, such as \'name\': name.');
        out.push(text(plus(fx(one.slice(0, k)))), text(plus(fx(one.slice(k + 1)))));
      });
      return out;
    };
    /* OPENJSON(json [, path]) [WITH (column type ['path'] [AS JSON], …)] in a FROM: rows from a JSON array, made with the engine's json_each */
    var CASTS = { INT: 'INTEGER', INTEGER: 'INTEGER', BIGINT: 'INTEGER', SMALLINT: 'INTEGER', TINYINT: 'INTEGER', BIT: 'INTEGER', DECIMAL: 'REAL', NUMERIC: 'REAL', FLOAT: 'REAL', REAL: 'REAL', MONEY: 'REAL' };
    function tvf(a, ctx) {                              // dbo.f(1, 2) in a FROM: its query, with the arguments put where its parameters were
      var out = [], i = 0, j, f, args, body;
      if (!ctx || !ctx.funcs) return a;
      while (i < a.length) {
        f = a[i].t === 'id' && ctx.funcs[String(a[i].v).toLowerCase()];
        if (f && f.table && isOp(a[i + 1], '(') && !isOp(a[i - 1], '.')) {
          j = close(a, i + 1); args = j > i + 2 ? split(a.slice(i + 2, j)) : [];
          if (args.length > f.params.length) throw E('Procedure or function ' + f.name + ' has too many arguments specified.');
          body = [];
          f.query.forEach(function (t, q) {
            if ((isDbo(t) && isOp(f.query[q + 1], '.')) || (isOp(t, '.') && isDbo(f.query[q - 1]))) return;     // dbo. goes, as it does everywhere else
            var n = t.t === 'var' ? f.params.map(function (pp) { return pp.name; }).indexOf(t.v) : -1;
            if (n < 0) { body.push(t); return; }
            var arg = args[n] || f.params[n].def;
            if (!arg) throw E("An insufficient number of arguments were supplied for the procedure or function " + f.name + '.');
            body = body.concat([{ t: 'op', v: '(', raw: '(' }], arg, [{ t: 'op', v: ')', raw: ')' }]);
          });
          out.push({ t: 'op', v: '(', raw: '(' }); out = out.concat(tvf(body, ctx)); out.push({ t: 'op', v: ')', raw: ')' });
          if (!(a[j + 1] && (a[j + 1].u === 'AS' || (a[j + 1].t === 'id' && !a[j + 1].u) || (a[j + 1].t === 'id' && !/^(WHERE|JOIN|INNER|LEFT|RIGHT|ORDER|GROUP|ON|CROSS|UNION)$/.test(a[j + 1].u))))) out.push({ t: 'raw', raw: 'AS ' + f.name });
          i = j + 1; continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
        function openjson(a) {
      var out = [], i = 0, j, args, w, defs, cols;
      while (i < a.length) {
        if (a[i].u === 'OPENJSON' && isOp(a[i + 1], '(')) {
          j = close(a, i + 1); if (j < 0) throw E("The bracket after OPENJSON is never closed.");
          args = split(a.slice(i + 2, j)).map(function (x) { return text(plus(fx(x))); });
          if (!args.length) throw E('OPENJSON needs some JSON to read: OPENJSON(@json).');
          var src = 'JSON_EACH(' + args[0] + (args[1] ? ', ' + jpath(args[1]) : '') + ')';
          i = j + 1;
          if (a[i] && a[i].u === 'WITH' && isOp(a[i + 1], '(')) {
            w = close(a, i + 1); defs = split(a.slice(i + 2, w)); i = w + 1;
            cols = defs.map(function (d) {
              var name = d[0], type = d[1] && d[1].u, path = null, asJson = false, k;
              if (!name || name.t !== 'id' || !type) throw E('Each column after WITH needs a name and a type, such as name NVARCHAR(50).');
              for (k = 2; k < d.length; k++) { if (d[k].t === 'str') path = "'" + d[k].v.replace(/'/g, "''") + "'"; if (d[k].u === 'JSON' && d[k - 1] && d[k - 1].u === 'AS') asJson = true; }
              path = jpath(path || "'$." + name.v + "'");
              var v = 'JSON_EXTRACT(value, ' + path + ')';
              if (asJson) v = "(CASE WHEN JSON_TYPE(value, " + path + ") IN ('object', 'array') THEN " + v + ' ELSE NULL END)';
              else if (CASTS[type]) v = 'CAST(' + v + ' AS ' + CASTS[type] + ')';
              return v + ' AS ' + name.raw;
            });
            out.push({ t: 'raw', raw: '(SELECT ' + cols.join(', ') + ' FROM ' + src + ')' });
          } else out.push({ t: 'raw', raw: "(SELECT key, value, CASE type WHEN 'null' THEN 0 WHEN 'text' THEN 1 WHEN 'integer' THEN 2 WHEN 'real' THEN 2 WHEN 'true' THEN 3 WHEN 'false' THEN 3 WHEN 'array' THEN 4 ELSE 5 END AS type FROM " + src + ')' });
          continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    function fx(ts, ctx) {                                // rewrites the functions that differ
      var out = [], i = 0, t, j, inner, args;
      while (i < ts.length) {
        t = ts[i];
        if (t.u === 'XACT_STATE' && isOp(ts[i + 1], '(') && isOp(ts[i + 2], ')')) { out.push({ t: 'raw', raw: String(!ctx || !ctx.tran ? 0 : ctx.doomed ? -1 : 1) }); i += 3; continue; }     // 1: a transaction that can commit, -1: one that can only be rolled back, 0: none
        if (ctx && ctx.clock && CLOCK[t.u] && isOp(ts[i + 1], '(') && isOp(ts[i + 2], ')') && !isOp(ts[i - 1], '.') && (t.u === 'SYSUTCDATETIME' || ctx.offset)) { out.push({ t: 'raw', raw: CLOCK[t.u](ctx) }); i += 3; continue; }
        if (t.u && FN[t.u] && isOp(ts[i + 1], '(') && !isOp(ts[i - 1], '.')) {
          j = close(ts, i + 1); inner = ts.slice(i + 2, j);
          args = inner.length ? split(inner).map(function (a) { return text(plus(fx(a, ctx))); }) : [];
          out.push({ t: 'raw', raw: FN[t.u](args, inner), str: t.u === 'REPLICATE' || toText(t.u, inner) }); i = j + 1; continue;
        }
        if (t.t === 'var' && t.v === '@@trancount') { out.push({ t: 'raw', raw: String(ctx ? ctx.tran : 0) }); i++; continue; }
        if (t.t === 'var' && t.v === '@@rowcount') { out.push({ t: 'raw', raw: String(ctx ? ctx.rowcount : 0) }); i++; continue; }
        if (t.t === 'var' && t.v === '@@identity') { out.push({ t: 'raw', raw: 'LAST_INSERT_ROWID()' }); i++; continue; }
        if (t.t === 'var' && t.v === '@@version') { out.push({ t: 'raw', raw: "'Loop practice server (T-SQL)'" }); i++; continue; }
        out.push(t); i++;
      }
      return out;
    }
    var toText = function (u, inner) {                    // CAST(… AS VARCHAR(n)) or CONVERT(VARCHAR(n), …): text, so a + beside it joins
      var d = 0, k, at = -1, ty;
      if (u === 'CAST') { for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; } ty = at < 0 ? null : inner[at + 1]; }
      else if (u === 'CONVERT') ty = inner[0];
      return !!ty && /^N?(VAR)?CHAR$/.test(ty.u || '');
    };
    /* The practice clock, for SYSUTCDATETIME() and the times a temporal table keeps. It starts at the real time, to the whole second,
       moves on a millisecond with each statement, and jumps when the script says WAITFOR DELAY, which doesn't really wait.
       GETDATE() and the others keep reading the real clock unless a WAITFOR has moved it. */
    var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
    var stamp = function (ms, p) {                        // datetime2(p) as SQL Server shows it: 2026-12-09 14:31:05.0030000
      var d = new Date(ms), s = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1, 2) + '-' + pad(d.getUTCDate(), 2) + ' ' + pad(d.getUTCHours(), 2) + ':' + pad(d.getUTCMinutes(), 2) + ':' + pad(d.getUTCSeconds(), 2);
      p = p === undefined ? 7 : p;
      return p ? s + '.' + (pad(d.getUTCMilliseconds(), 3) + '0000').slice(0, p) : s;
    };
    var CLOCK = {
      SYSUTCDATETIME: function (m) { return "'" + stamp(m.clock()) + "'"; },
      GETUTCDATE: function (m) { return "DATETIME('now', '+" + Math.round(m.offset / 1000) + " seconds')"; },
      GETDATE: function (m) { return "DATETIME('now', 'localtime', '+" + Math.round(m.offset / 1000) + " seconds')"; },
      SYSDATETIME: function (m) { return "DATETIME('now', 'localtime', '+" + Math.round(m.offset / 1000) + " seconds')"; }
    };
    var NOT_TSQL = { IFNULL: 'ISNULL', LENGTH: 'LEN', SUBSTR: 'SUBSTRING', STRFTIME: 'YEAR, MONTH or DATEPART', GROUP_CONCAT: 'STRING_AGG', JULIANDAY: 'DATEDIFF' };
    var STOP = words('SELECT FROM WHERE AND OR AS THEN ELSE WHEN END ON BY HAVING SET VALUES IN LIKE BETWEEN IS NOT INTO TOP ORDER GROUP JOIN UNION CASE');
    function plus(ts) {                                   // T-SQL joins text with +, and the engine with ||
      var stack = [{ plus: [], str: false }], done = function (seg) { if (seg.str) seg.plus.forEach(function (k) { ts[k] = { t: 'op', v: '||', raw: '||' }; }); return seg.str; };
      ts.forEach(function (t, i) {
        var seg = stack[stack.length - 1], was;
        if (isOp(t, '(')) stack.push({ plus: [], str: false });
        else if (isOp(t, ')')) { if (stack.length > 1) { was = done(stack.pop()); if (was) stack[stack.length - 1].str = true; } }
        else if (t.t === 'str' || t.str) seg.str = true;
        else if (isOp(t, '+')) seg.plus.push(i);
        else if ((t.t === 'op' && /^(,|;|=|<>|!=|<|>|<=|>=)$/.test(t.v)) || (t.u && STOP[t.u])) { done(seg); stack[stack.length - 1] = { plus: [], str: false }; }
      });
      while (stack.length) done(stack.pop());
      return ts;
    }
    function top(ts) {                                    // SELECT TOP (n) … becomes … LIMIT n, wherever it sits
      var i, j, k, lim, d, e, q;
      for (i = 0; i < ts.length; i++) {
        if (ts[i].u !== 'SELECT') continue;
        j = i + 1; if (ts[j] && (ts[j].u === 'DISTINCT' || ts[j].u === 'ALL')) j++;
        if (!ts[j] || ts[j].u !== 'TOP') continue;
        if (!ts[j + 1]) throw E("Incorrect syntax near 'TOP'. It needs a number after it.");
        if (isOp(ts[j + 1], '(')) { k = close(ts, j + 1); lim = ts.slice(j + 1, k + 1); } else { k = j + 1; lim = [ts[k]]; }
        if (ts[k + 1] && (ts[k + 1].u === 'PERCENT' || (ts[k + 1].u === 'WITH' && ts[k + 2] && ts[k + 2].u === 'TIES'))) throw E('TOP … PERCENT and WITH TIES aren’t available on this practice server.');
        ts.splice(j, k - j + 1);
        d = 0; e = ts.length;
        for (q = i; q < ts.length; q++) { if (isOp(ts[q], '(')) d++; else if (isOp(ts[q], ')')) { d--; if (d < 0) { e = q; break; } } }
        Array.prototype.splice.apply(ts, [e, 0, { t: 'raw', raw: 'LIMIT' }].concat(lim));
      }
      return ts;
    }
    function paging(ts) {                                 // OFFSET n ROWS FETCH NEXT m ROWS ONLY becomes LIMIT m OFFSET n
      var i, a, b, c, off, take;
      for (i = 0; i < ts.length; i++) {
        if (ts[i].u !== 'OFFSET') continue;
        for (a = i + 1; a < ts.length && ts[a].u !== 'ROWS' && ts[a].u !== 'ROW'; a++);
        if (a >= ts.length) continue;
        off = ts.slice(i + 1, a); take = [{ t: 'raw', raw: '-1' }]; c = a + 1;
        if (ts[c] && ts[c].u === 'FETCH' && ts[c + 1] && (ts[c + 1].u === 'NEXT' || ts[c + 1].u === 'FIRST')) {
          for (b = c + 2; b < ts.length && ts[b].u !== 'ROWS' && ts[b].u !== 'ROW'; b++);
          take = ts.slice(c + 2, b); c = b + 1; if (ts[c] && ts[c].u === 'ONLY') c++;
        }
        Array.prototype.splice.apply(ts, [i, c - i, { t: 'raw', raw: 'LIMIT' }].concat(take, [{ t: 'raw', raw: 'OFFSET' }], off));
      }
      return ts;
    }
    function table(ts) {                                  // CREATE TABLE: IDENTITY, (MAX) and friends
      var open = -1, i, end, cols, out;
      for (i = 0; i < ts.length; i++) if (isOp(ts[i], '(')) { open = i; break; }
      if (open < 0) return ts;
      end = close(ts, open);
      cols = split(ts.slice(open + 1, end)).map(function (col) {
        var idx = -1, k, pk = -1;
        col = col.filter(function (t) { return t.u !== 'CLUSTERED' && t.u !== 'NONCLUSTERED'; });
        for (k = 0; k < col.length; k++) if (col[k].u === 'MAX' && isOp(col[k - 1], '(') && isOp(col[k + 1], ')')) { col.splice(k - 1, 3); k -= 2; }
        for (k = 0; k < col.length; k++) if (col[k].u === 'IDENTITY') idx = k;
        if (idx < 0) return col;
        col.splice(idx, isOp(col[idx + 1], '(') ? close(col, idx + 1) - idx + 1 : 1);
        if (col[1]) col[1] = { t: 'raw', raw: 'INTEGER' };
        for (k = 0; k < col.length; k++) if (col[k].u === 'PRIMARY' && col[k + 1] && col[k + 1].u === 'KEY') pk = k + 1;
        if (pk >= 0) col.splice(pk + 1, 0, { t: 'raw', raw: 'AUTOINCREMENT' }); else col.push({ t: 'raw', raw: 'PRIMARY KEY AUTOINCREMENT' });
        return col.filter(function (t, n) { return !(t.u === 'NULL' && col[n - 1] && col[n - 1].u === 'NOT') && !(t.u === 'NOT' && col[n + 1] && col[n + 1].u === 'NULL'); });
      });
      out = ts.slice(0, open + 1);
      cols.forEach(function (c, n) { if (n) out.push({ t: 'op', v: ',', raw: ',' }); out = out.concat(c); });
      return out.concat(ts.slice(end));
    }
    var RAW = function (r) { return { t: 'id', v: r, raw: r, u: r }; };      // a keyword put in by the translator: it carries its upper-case word, so that later passes see it as one
    var RAWS = function (words2) { return words2.split(' ').map(function (w) { return w === '(' || w === ')' ? { t: 'op', v: w, raw: w } : /^\d+$/.test(w) ? { t: 'num', v: w, raw: w } : RAW(w); }); };
    var topLevel = function (a, word, from) { var d = 0, i; for (i = from || 0; i < a.length; i++) { if (isOp(a[i], '(')) d++; else if (isOp(a[i], ')')) d--; else if (d === 0 && a[i].u === word) return i; } return -1; };
    var same = function (x, y) { return !!x && !!y && String(x.v).toLowerCase() === String(y.v).toLowerCase(); };
    var compound = function (sets) {                    // SET n += 1 : written out in full, as n = n + (1)
      var out = [];
      split(sets).forEach(function (one, k) {
        var at = -1, i, d = 0;
        for (i = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && one[i].t === 'op' && /^(\+=|-=|\*=|\/=)$/.test(one[i].v)) { at = i; break; } }
        if (k) out.push({ t: 'op', v: ',', raw: ',' });
        if (at < 1) { out = out.concat(one); return; }
        out = out.concat(one.slice(0, at), [{ t: 'op', v: '=', raw: '=' }], one.slice(0, at), [{ t: 'op', v: one[at].v.charAt(0), raw: one[at].v.charAt(0) }, { t: 'op', v: '(', raw: '(' }], one.slice(at + 1), [{ t: 'op', v: ')', raw: ')' }]);
      });
      return out;
    };
    var setList = function (a) {                         // the SET part of an UPDATE, with its short forms written out
      var set = topLevel(a, 'SET'), end, d = 0;
      if (set < 0) return a;
      for (end = set + 1; end < a.length; end++) { if (isOp(a[end], '(')) d++; else if (isOp(a[end], ')')) d--; else if (d === 0 && (a[end].u === 'FROM' || a[end].u === 'WHERE' || a[end].u === 'OUTPUT')) break; }
      return a.slice(0, set + 1).concat(compound(a.slice(set + 1, end)), a.slice(end));
    };
    var unprefix = function (sets, alias) {             // SET g.price = … : the engine wants the column alone on the left
      var out = [];
      split(sets).forEach(function (one, n) { if (n) out.push({ t: 'op', v: ',', raw: ',' }); if (one.length > 2 && one[0].t === 'id' && isOp(one[1], '.') && alias.some(function (x) { return same(one[0], x); })) one = one.slice(2); out = out.concat(one); });
      return out;
    };
    /* UPDATE g SET … FROM games g JOIN studios s ON … WHERE … : T-SQL's way of changing rows by looking at another table.
       The engine wants: UPDATE games AS g SET … FROM studios s WHERE (the join's test) AND (the rest). */
    function fromList(a, i, j, what) {                  // reads "games g JOIN studios s ON …" into its tables and its joining tests
      var refs = [], conds = [], ref;
      while (i < j) {
        if (a[i].u === 'LEFT' || a[i].u === 'RIGHT' || a[i].u === 'FULL' || a[i].u === 'CROSS' || a[i].u === 'OUTER') throw E('Only inner joins work in ' + what + ' on this practice server.');
        if (a[i].u === 'INNER' || a[i].u === 'JOIN' || isOp(a[i], ',')) { i++; continue; }
        if (a[i].u === 'ON') { ref = []; i++; while (i < j && a[i].u !== 'JOIN' && a[i].u !== 'INNER' && a[i].u !== 'LEFT' && a[i].u !== 'RIGHT' && a[i].u !== 'FULL' && a[i].u !== 'CROSS') ref.push(a[i++]); conds.push(ref); continue; }
        ref = { table: [], alias: null };
        if (isOp(a[i], '(')) { ref.table = a.slice(i, close(a, i) + 1); i = close(a, i) + 1; } else { ref.table = [a[i]]; i++; }
        if (i < j && a[i].u === 'AS') i++;
        if (i < j && a[i].t === 'id' && !/^(JOIN|INNER|ON|LEFT|RIGHT|FULL|CROSS|WHERE)$/.test(a[i].u || '')) { ref.alias = a[i]; i++; }
        refs.push(ref);
      }
      return { refs: refs, conds: conds };
    }
    var COMMA = { t: 'op', v: ',', raw: ',' }, OPEN = { t: 'op', v: '(', raw: '(' }, SHUT = { t: 'op', v: ')', raw: ')' };
    var allOf = function (list) { var out = []; list.forEach(function (c, n) { if (n) out.push(RAW('AND')); out = out.concat([OPEN], c, [SHUT]); }); return out; };
    function updateFrom(a) {
      var set = topLevel(a, 'SET'), from = topLevel(a, 'FROM', set), where, target = a[1], f, refs, mine = -1, out, rest;
      if (set < 0 || from < 0) return a;
      where = topLevel(a, 'WHERE', from); rest = where < 0 ? [] : a.slice(where + 1);
      f = fromList(a, from + 1, where < 0 ? a.length : where, 'UPDATE … FROM'); refs = f.refs;
      refs.forEach(function (r, n) { if (mine < 0 && r.table.length === 1 && (same(r.alias || r.table[0], target))) mine = n; });
      if (mine < 0) throw E("The table '" + target.raw + "' in the UPDATE doesn’t appear in its FROM. Name the table, or its alias, in both places.");
      out = [a[0]].concat(refs[mine].table, refs[mine].alias ? [RAW('AS'), refs[mine].alias] : [], [a[set]], unprefix(a.slice(set + 1, from), [target, refs[mine].table[0]]));
      refs.splice(mine, 1);
      if (refs.length) { out.push(RAW('FROM')); refs.forEach(function (r, n) { if (n) out.push(COMMA); out = out.concat(r.table, r.alias ? [r.alias] : []); }); }
      if (f.conds.length || rest.length) out = out.concat([RAW('WHERE')], allOf(f.conds.concat(rest.length ? [rest] : [])));
      return out;
    }
    /* DELETE s FROM sales s JOIN games g ON … WHERE … : the rows of one table, chosen by looking at another.
       The engine wants: DELETE FROM sales AS s WHERE EXISTS (SELECT 1 FROM games g WHERE (the join's test) AND (the rest)). */
    function deleteFrom(a) {
      var from2 = topLevel(a, 'FROM', 2), where, target = a[2], f, refs, mine = -1, out, rest, tests;
      if (!a[1] || a[1].raw !== 'FROM' || from2 < 0 || !target || target.t !== 'id') return a;
      where = topLevel(a, 'WHERE', from2); rest = where < 0 ? [] : a.slice(where + 1);
      f = fromList(a, from2 + 1, where < 0 ? a.length : where, 'DELETE … FROM'); refs = f.refs;
      refs.forEach(function (r, n) { if (mine < 0 && r.table.length === 1 && (same(r.alias || r.table[0], target))) mine = n; });
      if (mine < 0) throw E("The table '" + target.raw + "' after DELETE doesn’t appear in the FROM that follows. Name the table, or its alias, in both places.");
      out = [a[0], a[1]].concat(refs[mine].table, refs[mine].alias ? [RAW('AS'), refs[mine].alias] : []);
      refs.splice(mine, 1); tests = f.conds.concat(rest.length ? [rest] : []);
      if (!refs.length) return tests.length ? out.concat([RAW('WHERE')], allOf(tests)) : out;
      out = out.concat(RAWS('WHERE EXISTS ( SELECT 1 FROM'));
      refs.forEach(function (r, n) { if (n) out.push(COMMA); out = out.concat(r.table, r.alias ? [r.alias] : []); });
      if (tests.length) out = out.concat([RAW('WHERE')], allOf(tests));
      return out.concat([SHUT]);
    }
    /* OUTPUT inserted.id, deleted.title … : the rows a statement changed, handed back. The engine calls it RETURNING, and puts it last. */
    function output(a, u) {
      var at = topLevel(a, 'OUTPUT'), end, cols, i;
      if (at < 0) return a;
      for (end = at + 1, i = 0; end < a.length; end++) { if (isOp(a[end], '(')) i++; else if (isOp(a[end], ')')) i--; else if (i === 0 && (a[end].u === 'VALUES' || a[end].u === 'SELECT' || a[end].u === 'WHERE' || a[end].u === 'FROM' || a[end].u === 'INTO')) break; }
      if (a[end] && a[end].u === 'INTO') throw E('OUTPUT … INTO isn’t available on this practice server. Use OUTPUT alone, and read the rows it shows.');
      cols = a.slice(at + 1, end);
      if (!cols.length) throw E("Incorrect syntax near 'OUTPUT'. It needs columns after it, such as inserted.id.");
      cols.forEach(function (t, k) {
        if (!(t.u === 'INSERTED' || t.u === 'DELETED') || !isOp(cols[k + 1], '.')) return;
        if (u === 'INSERT' && t.u === 'DELETED') throw E("An INSERT has no deleted rows. Use inserted.");
        if (u === 'DELETE' && t.u === 'INSERTED') throw E("A DELETE has no inserted rows. Use deleted.");
        if (u === 'UPDATE' && t.u === 'DELETED') throw E('In an UPDATE, only the new values (inserted.) can be shown on this practice server.');
      });
      cols = cols.filter(function (t, k) { return !((t.u === 'INSERTED' || t.u === 'DELETED') && isOp(cols[k + 1], '.')) && !(isOp(t, '.') && cols[k - 1] && (cols[k - 1].u === 'INSERTED' || cols[k - 1].u === 'DELETED')); });
      a.ret = [RAW('RETURNING')].concat(cols);              // kept aside: it goes on the very end, once the statement has its final shape
      return Object.assign(a.slice(0, at).concat(a.slice(end)), { ret: a.ret });
    }
    /* OPTION (MAXRECURSION n) at the end of a statement: the limit is kept, and the hint taken off. Other hints are ignored. */
    function option(a, ctx) {
      var at = topLevel(a, 'OPTION'), j, k, n;
      if (ctx) ctx.maxrec = 100;
      if (at < 0 || !isOp(a[at + 1], '(')) return a;
      j = close(a, at + 1);
      for (k = at + 2; k < j; k++) if (a[k].u === 'MAXRECURSION') {
        if (!a[k + 1] || a[k + 1].t !== 'num') throw E("Incorrect syntax near 'MAXRECURSION'. It needs a whole number after it, such as MAXRECURSION 500.");
        n = Number(a[k + 1].v);
        if (n > 32767) throw Object.assign(E('The value ' + n + ' specified for the MAXRECURSION option exceeds the allowed maximum of 32767.'), { num: 310 });
        if (ctx) ctx.maxrec = n;
      }
      return a.slice(0, at).concat(a.slice(j + 1));
    }
    /* A window frame: SQL Server's RANGE only goes as far as UNBOUNDED or the CURRENT ROW. A number of rows needs ROWS. */
    function frames(a) {
      a.forEach(function (t, k) {
        if (t.u !== 'RANGE' || !a[k + 1] || !/^(BETWEEN|UNBOUNDED|CURRENT)$/.test(a[k + 1].u || '') && a[k + 1].t !== 'num') return;
        for (var q = k + 1; q < a.length && !isOp(a[q], ')'); q++) if ((a[q].t === 'num' || a[q].t === 'var') && a[q + 1] && (a[q + 1].u === 'PRECEDING' || a[q + 1].u === 'FOLLOWING')) throw Object.assign(E('RANGE is only supported with UNBOUNDED and CURRENT ROW window frame delimiters.'), { num: 4194 });
      });
    }
    /* GENERATE_SERIES(start, stop [, step]) in a FROM (SQL Server 2022): a column called value, made by a recursive query */
    function series(a) {
      var out = [], i = 0, j, args, step;
      while (i < a.length) {
        if (a[i].u === 'GENERATE_SERIES' && isOp(a[i + 1], '(') && !isOp(a[i - 1], '.')) {
          j = close(a, i + 1); args = split(a.slice(i + 2, j)).map(function (x) { return '(' + text(plus(fx(x))) + ')'; });
          if (args.length < 2) throw E('The generate_series function requires 2 to 3 arguments.');
          step = args[2] || '(CASE WHEN ' + args[0] + ' <= ' + args[1] + ' THEN 1 ELSE -1 END)';
          out.push({ t: 'raw', raw: '(WITH RECURSIVE __series(value) AS (SELECT ' + args[0] + ' WHERE ' + step + ' <> 0 AND ((' + step + ' > 0 AND ' + args[0] + ' <= ' + args[1] + ') OR (' + step + ' < 0 AND ' + args[0] + ' >= ' + args[1] + ')) UNION ALL SELECT value + ' + step +
            ' FROM __series WHERE (' + step + ' > 0 AND value + ' + step + ' <= ' + args[1] + ') OR (' + step + ' < 0 AND value + ' + step + ' >= ' + args[1] + ')) SELECT value FROM __series)' });
          i = j + 1;
          if (!(a[i] && (a[i].u === 'AS' || (a[i].t === 'id' && !/^(WHERE|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|ORDER|GROUP|ON|UNION|OPTION)$/.test(a[i].u || ''))))) out.push({ t: 'raw', raw: 'AS generate_series' });
          continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    /* Recursive common table expressions. SQL Server has no word RECURSIVE: a CTE that names itself is recursive. It stops with an error
       after 100 levels (or OPTION (MAXRECURSION n)), and insists on its own rules: UNION ALL between the parts, no outer join, grouping,
       DISTINCT or TOP in the recursive part, and columns of exactly the same type in both parts.
       To count the levels, the CTE is given a hidden column, __lvl, in a copy of itself; the CTE the query sees leaves it out. */
    var RKEYS = /^(WHERE|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|ON|GROUP|ORDER|UNION|OPTION|HAVING|OUTER|APPLY)$/;
    var memberEnd = function (m) { var d = 0, k; for (k = 1; k < m.length; k++) { if (isOp(m[k], '(')) d++; else if (isOp(m[k], ')')) d--; else if (d === 0 && /^(FROM|WHERE|GROUP|HAVING|ORDER|WINDOW)$/.test(m[k].u || '')) return k; } return m.length; };
    var selectItems = function (m) { var k = 1; if (m[k] && (m[k].u === 'DISTINCT' || m[k].u === 'ALL')) k++; if (m[k] && m[k].u === 'TOP') k += isOp(m[k + 1], '(') ? close(m, k + 1) - k + 1 : 2; return split(m.slice(k, memberEnd(m))); };
    var itemName = function (it) {                       // the name a select item gives its column, or null
      var n = it.length, last = it[n - 1];
      if (!last || last.t !== 'id' || last.u === 'END') return null;
      if (n === 1) return last.v;
      if (it[n - 2] && it[n - 2].u === 'AS') return last.v;
      if (isOp(it[n - 2], '.') && n === 3) return last.v;
      if (n >= 2 && !isOp(it[n - 2], '.') && it[n - 2].t !== 'op') return last.v;
      if (n >= 2 && isOp(it[n - 2], ')')) return last.v;
      return null;
    };
    var exprOf = function (it) { var n = it.length; if (n > 2 && it[n - 2].u === 'AS') return it.slice(0, n - 2); if (n > 1 && it[n - 1].t === 'id' && it[n - 1].u !== 'END' && !isOp(it[n - 2], '.') && (it[n - 2].t !== 'op' || isOp(it[n - 2], ')'))) return it.slice(0, n - 1); return it; };
    function kindOf(e) {                                  // enough of a column's type to see SQL Server's "Types don't match"
      var k, d = 0, plusTop = false, textTop = false, ty;
      if (e.length === 1 && e[0].t === 'str') return { k: 'str', len: e[0].v.length };
      if (e[0] && (e[0].u === 'CAST' || e[0].u === 'CONVERT') && isOp(e[1], '(') && close(e, 1) === e.length - 1) {
        var inner = e.slice(2, -1), at = -1;
        if (e[0].u === 'CAST') { for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; } ty = inner.slice(at + 1); }
        else ty = split(inner)[0];
        ty = text(ty).replace(/\s+/g, '').toUpperCase();
        return { k: 'cast', ty: ty, text: /^N?(VAR)?CHAR/.test(ty), max: /\(MAX\)$/.test(ty) };
      }
      if (e[0] && e[0].u === 'CONCAT' && isOp(e[1], '(') && close(e, 1) === e.length - 1) return { k: 'concat' };
      for (k = 0, d = 0; k < e.length; k++) {
        if (isOp(e[k], '(')) {
          var fn = d === 0 && e[k - 1] ? e[k - 1].u || '' : '';
          if (/^(REPLICATE|LEFT|RIGHT|CONCAT|UPPER|LOWER)$/.test(fn) || ((fn === 'CAST' || fn === 'CONVERT') && toText(fn, e.slice(k + 1, close(e, k))))) textTop = true;     // a function that gives text
          d++;
        }
        else if (isOp(e[k], ')')) d--;
        else if (d === 0 && isOp(e[k], '+')) plusTop = true;
        else if (d === 0 && e[k].t === 'str') textTop = true;
      }
      return plusTop && textTop ? { k: 'concat' } : { k: 'other' };
    }
    var clash = function (A, R) {
      if (A.k === 'str') return !(R.k === 'str' && R.len === A.len) && !(R.k === 'cast' && R.ty === 'VARCHAR(' + A.len + ')');
      if (A.k === 'cast' && A.text) return R.k === 'cast' ? R.ty !== A.ty : R.k === 'concat' ? !A.max : R.k === 'str';
      if (A.k === 'cast') return R.k === 'cast' && R.ty !== A.ty;
      return R.k === 'concat';
    };
    function recursive(a, ctx) {
      var i = 1, ctes = [], name, cols, j, cj, bj;
      if (a[1] && a[1].u === 'RECURSIVE' && a[2] && a[2].t === 'id') throw Object.assign(E("Incorrect syntax near '" + a[2].v + "'."), { num: 102, rec: true });
      while (i < a.length) {
        name = a[i]; if (!name || name.t !== 'id') return a;
        j = i + 1; cols = null;
        if (isOp(a[j], '(')) { cj = close(a, j); cols = split(a.slice(j + 1, cj)).map(function (c) { return c[0]; }); j = cj + 1; }
        if (!a[j] || a[j].u !== 'AS' || !isOp(a[j + 1], '(')) return a;
        bj = close(a, j + 1);
        ctes.push({ name: name, cols: cols, body: a.slice(j + 2, bj), from: i, to: bj });
        var ob = topLevel(ctes[ctes.length - 1].body, 'ORDER');                 // as in a view: a CTE can't promise an order
        if (ob >= 0 && topLevel(ctes[ctes.length - 1].body, 'TOP') < 0 && topLevel(ctes[ctes.length - 1].body, 'OFFSET') < 0) throw Object.assign(E('The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.'), { num: 1033 });
        i = bj + 1;
        if (isOp(a[i], ',')) { i++; continue; }
        break;
      }
      var res = [a[0]];
      ctes.forEach(function (c, n) {
        if (n) res.push(COMMA);
        var self = function (t, k, list) { return t.t === 'id' && same(t, c.name) && !isOp(list[k - 1], '.') && !isOp(list[k + 1], '(') && !isOp(list[k + 1], '.'); };
        if (!c.body.some(self)) { res = res.concat(a.slice(c.from, c.to + 1)); return; }
        res = res.concat(loopCte(c, self, ctx));
      });
      return res.concat(a.slice(i));
    }
    function loopCte(c, self, ctx) {
      var members = [], ops = [], cur = [], d = 0, k, b = c.body, nm = c.name.v, refs, r0, names, anchorItems, max = ctx && ctx.maxrec !== undefined ? ctx.maxrec : 100;
      var fail = function (msg, num) { return Object.assign(E(msg), { num: num }); };
      for (k = 0; k < b.length; k++) {
        if (isOp(b[k], '(')) d++; else if (isOp(b[k], ')')) d--;
        if (d === 0 && (b[k].u === 'UNION' || b[k].u === 'EXCEPT' || b[k].u === 'INTERSECT')) { members.push(cur); cur = []; if (b[k].u === 'UNION' && b[k + 1] && b[k + 1].u === 'ALL') { ops.push('UNION ALL'); k++; } else ops.push(b[k].u); continue; }
        cur.push(b[k]);
      }
      members.push(cur);
      refs = members.map(function (m) { return m.filter(self).length; });
      for (r0 = 0; r0 < members.length && !refs[r0]; r0++);
      if (r0 === 0) throw fail('No anchor member was found in recursive query "' + nm + '".', 246);
      if (ops[r0 - 1] !== 'UNION ALL') throw fail("Recursive common table expression '" + nm + "' does not contain a top-level UNION ALL operator.", 252);
      members.slice(r0).forEach(function (m, n) {
        if (refs[r0 + n] > 1) throw fail("Recursive member of a common table expression '" + nm + "' has multiple recursive references.", 253);
        m.forEach(function (t, q) {
          if ((t.u === 'LEFT' || t.u === 'RIGHT' || t.u === 'FULL') && m[q + 1] && (m[q + 1].u === 'JOIN' || m[q + 1].u === 'OUTER')) throw fail("Outer join is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 462);
          if (t.u === 'DISTINCT' && m[q - 1] && m[q - 1].u === 'SELECT') throw fail("DISTINCT operator is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 460);
          if (t.u === 'TOP' && m[q - 1] && m[q - 1].u === 'SELECT') throw fail("TOP operator is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 461);
          if ((t.u === 'GROUP' && m[q + 1] && m[q + 1].u === 'BY') || t.u === 'HAVING' || (/^(COUNT|SUM|AVG|MIN|MAX)$/.test(t.u || '') && isOp(m[q + 1], '(') && !(m[close(m, q + 1) + 1] && m[close(m, q + 1) + 1].u === 'OVER'))) throw fail("GROUP BY, HAVING, or aggregate functions are not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 467);
        });
      });
      anchorItems = selectItems(members[0]);
      members.forEach(function (m) { if (selectItems(m).length !== anchorItems.length) throw fail('All queries combined using a UNION, INTERSECT or EXCEPT operator must have an equal number of expressions in their target lists.', 205); });
      if (c.cols) {
        if (anchorItems.length > c.cols.length) throw fail("'" + nm + "' has more columns than were specified in the column list.", 8158);
        if (anchorItems.length < c.cols.length) throw fail("'" + nm + "' has fewer columns than were specified in the column list.", 8159);
        names = c.cols.map(function (t) { return t.v; });
      } else names = anchorItems.map(function (it, n) {
        if (it.length === 1 && isOp(it[0], '*') || isOp(it[it.length - 1], '*')) throw E('On this practice server, a recursive query needs its columns named, rather than *: list them after SELECT, or in brackets after ' + nm + '.');
        var x = itemName(it); if (x === null) throw fail('No column name was specified for column ' + (n + 1) + " of '" + nm + "'.", 8155);
        return x;
      });
      members.slice(r0).forEach(function (m) {
        selectItems(m).forEach(function (it, n) { if (clash(kindOf(exprOf(anchorItems[n])), kindOf(exprOf(it)))) throw fail("Types don't match between the anchor and the recursive part in column \"" + names[n] + '" of recursive query "' + nm + '".', 240); });
      });
      var Q = function (x) { return { t: 'id', v: x, raw: '"' + x.replace(/"/g, '""') + '"' }; }, rn = nm + '__loop', list = [], out;
      names.forEach(function (x, n) { if (n) list.push(COMMA); list.push(Q(x)); });
      out = [Q(rn), OPEN].concat(list, [COMMA, Q('__lvl'), SHUT, RAW('AS'), OPEN]);
      members.forEach(function (m, n) {
        if (n) out = out.concat(RAWS(ops[n - 1]));
        m = m.slice(); var e = memberEnd(m), at, alias;
        if (n < r0) { m.splice(e, 0, COMMA, { t: 'num', v: '0', raw: '0' }); out = out.concat(m); return; }
        for (at = 0; at < m.length && !self(m[at], at, m); at++);
        if (m[at + 1] && m[at + 1].u === 'AS' && m[at + 2]) alias = m[at + 2];
        else if (m[at + 1] && m[at + 1].t === 'id' && !RKEYS.test(m[at + 1].u || '')) alias = m[at + 1];
        else { alias = c.name; m.splice(at + 1, 0, RAW('AS'), c.name); }
        m[at] = Q(rn);
        m.splice(memberEnd(m), 0, COMMA, { t: 'raw', raw: '__loop_guard(' + alias.raw + '.__lvl + 1, ' + max + ')' });
        out = out.concat(m);
      });
      return out.concat([SHUT, COMMA, c.name, OPEN], list, [SHUT, RAW('AS'), OPEN, RAW('SELECT')], list, [RAW('FROM'), Q(rn), SHUT]);
    }
    /* System-versioned temporal tables: FROM t FOR SYSTEM_TIME AS OF … | FROM … TO … | BETWEEN … AND … | CONTAINED IN (…, …) | ALL
       reads the table and its history together, keeping the versions that were current in that time. Versions that lasted no time at all
       (changed twice in one transaction) are left out, as SQL Server leaves them out. */
    function sysTime(a, ctx) {
      var out = [], i = 0, tm, spec, j, e1, e2, cond, alias, cols, vf, vt;
      var one = function (k) { var s = k; if (!a[k]) throw E("Incorrect syntax near 'SYSTEM_TIME'."); if (isOp(a[k], '(')) return [s, close(a, k) + 1]; if (a[k].t === 'id' && isOp(a[k + 1], '(')) return [s, close(a, k + 1) + 1]; return [s, k + 1]; };
      while (i < a.length) {
        if (a[i].u === 'FOR' && a[i + 1] && a[i + 1].u === 'SYSTEM_TIME' && i > 0 && a[i - 1].t === 'id') {
          var tok = out.pop(), low = String(tok.v).toLowerCase(); tm = ctx.temporals && ctx.temporals[low];
          if (!tm || !tm.on) throw Object.assign(E("Temporal FOR SYSTEM_TIME clause can only be used with system-versioned tables. '" + DBNAME + '.dbo.' + tok.v + "' is not a system-versioned table."), { num: 13544 });
          vf = '"' + tm.start + '"'; vt = '"' + tm.end + '"'; j = i + 2; spec = a[j] && a[j].u;
          if (spec === 'ALL') { cond = '1 = 1'; j++; }
          else if (spec === 'AS' && a[j + 1] && a[j + 1].u === 'OF') { e1 = one(j + 2); j = e1[1]; e1 = text(plus(fx(a.slice(e1[0], e1[1]), ctx))); cond = vf + ' <= ' + e1 + ' AND ' + vt + ' > ' + e1; }
          else if (spec === 'FROM' || spec === 'BETWEEN') { e1 = one(j + 1); var mid = a[e1[1]]; if (!mid || mid.u !== (spec === 'FROM' ? 'TO' : 'AND')) throw E("Incorrect syntax near '" + (mid ? mid.raw : spec) + "'. It reads FOR SYSTEM_TIME " + (spec === 'FROM' ? 'FROM start TO end.' : 'BETWEEN start AND end.')); e2 = one(e1[1] + 1); j = e2[1];
            e1 = text(plus(fx(a.slice(e1[0], e1[1]), ctx))); e2 = text(plus(fx(a.slice(e2[0], e2[1]), ctx))); cond = vf + (spec === 'FROM' ? ' < ' : ' <= ') + e2 + ' AND ' + vt + ' > ' + e1; }
          else if (spec === 'CONTAINED' && a[j + 1] && a[j + 1].u === 'IN' && isOp(a[j + 2], '(')) { var cl = close(a, j + 2), pr = split(a.slice(j + 3, cl)); if (pr.length !== 2) throw E("Incorrect syntax near 'IN'. It reads FOR SYSTEM_TIME CONTAINED IN (start, end)."); e1 = text(plus(fx(pr[0], ctx))); e2 = text(plus(fx(pr[1], ctx))); cond = vf + ' >= ' + e1 + ' AND ' + vt + ' <= ' + e2; j = cl + 1; }
          else throw E("Incorrect syntax near 'SYSTEM_TIME'. It’s followed by AS OF, FROM … TO, BETWEEN … AND, CONTAINED IN (…) or ALL.");
          cols = tm.cols.map(function (x) { return '"' + x + '"'; }).join(', ');
          out.push({ t: 'raw', raw: '(SELECT * FROM (SELECT ' + cols + ' FROM main."' + tm.table + '" UNION ALL SELECT ' + cols + ' FROM main."' + tm.hist + '") WHERE ' + vf + ' <> ' + vt + ' AND ' + cond + ')' });
          alias = a[j] && (a[j].u === 'AS' || (a[j].t === 'id' && !RKEYS.test(a[j].u || '')));
          if (!alias) out.push({ t: 'raw', raw: 'AS ' + tok.raw });
          i = j; continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    var DBNAME = 'Shop';
    function xlate(ts, ctx) {
      var a = [], i, t, u = ts[0] && ts[0].u, d, into = -1, from = -1, name;
      ts.forEach(function (x, k) {                        // words from other dialects are turned away, as SQL Server would
        if (x.u === 'LIMIT') throw E("Incorrect syntax near 'LIMIT'. SQL Server uses TOP, or OFFSET with FETCH.");
        if (x.u && NOT_TSQL[x.u] && isOp(ts[k + 1], '(') && !isOp(ts[k - 1], '.')) throw E("'" + x.raw + "' is not a recognized built-in function name. In T-SQL it’s " + NOT_TSQL[x.u] + '.');
        var uf = x.t === 'id' && ctx && ctx.funcs && ctx.funcs[String(x.v).toLowerCase()];    // your own scalar function is called with its schema: dbo.name(…)
        if (uf && !uf.table && isOp(ts[k + 1], '(') && !isOp(ts[k - 1], '.')) throw E("'" + x.raw + "' is not a recognized built-in function name. A function of your own is called with its schema in front: dbo." + x.raw + '(…).');
      });
      for (i = 0; i < ts.length; i++) {                   // dbo. goes, and WITH (NOLOCK) with it
        t = ts[i];
        if (isDbo(t) && isOp(ts[i + 1], '.')) { i++; continue; }
        if (t.u === 'WITH' && isOp(ts[i + 1], '(') && ts[i + 2] && ts[i + 2].u === 'NOLOCK' && isOp(ts[i + 3], ')')) { i += 3; continue; }
        a.push(t);
      }
      a = option(a, ctx); frames(a);
      if (ctx && a.some(function (x) { return x.u === 'SYSTEM_TIME'; })) a = sysTime(a, ctx);
      if (a.some(function (x) { return x.u === 'GENERATE_SERIES'; })) a = series(a);
      if (u === 'WITH') a = recursive(a, ctx);
      if (u === 'TRUNCATE' && a[1] && a[1].u === 'TABLE') a.splice(0, 2, { t: 'raw', raw: 'DELETE FROM' });
      if (u === 'BEGIN' && a[1] && (a[1].u === 'TRAN' || a[1].u === 'TRANSACTION')) return 'BEGIN';
      if ((u === 'COMMIT' || u === 'ROLLBACK') && (!a[1] || a[1].u === 'TRAN' || a[1].u === 'TRANSACTION')) return u;
      if (u === 'INSERT' && a[1] && a[1].u !== 'INTO') a.splice(1, 0, { t: 'raw', raw: 'INTO' });
      if (u === 'DELETE' && a[1] && a[1].u !== 'FROM' && a[1].u !== 'TOP') a.splice(1, 0, { t: 'raw', raw: 'FROM' });
      if ((u === 'UPDATE' || u === 'DELETE') && a.some(function (x) { return x.u === 'TOP'; })) throw E('TOP in an UPDATE or DELETE isn’t available on this practice server.');
      var ret = [];
      if (u === 'UPDATE' && !ts[0].done) a = setList(a);
      if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE') { a = output(a, u); ret = a.ret || []; }
      if (u === 'UPDATE' && !ts[0].done) a = updateFrom(a);
      if (u === 'DELETE') a = deleteFrom(a);
      a = a.concat(ret);
      if (u === 'CREATE' && a.some(function (x, k) { return x.u === 'INDEX' && k < 4; })) {       // NONCLUSTERED goes; INCLUDE (…) joins the key, which is the nearest thing the engine has
        a = a.filter(function (x, k) { return !(k < 4 && (x.u === 'NONCLUSTERED' || x.u === 'CLUSTERED')); });
        for (i = 0; i < a.length; i++) if (a[i].u === 'INCLUDE' && isOp(a[i + 1], '(') && isOp(a[i - 1], ')')) { a.splice(i - 1, 3, { t: 'op', v: ',', raw: ',' }); break; }
      }
      if (u === 'CREATE' && a[1] && a[1].u === 'TABLE') { if (a[2] && a[2].temp) a.splice(1, 0, { t: 'raw', raw: 'TEMP' }); a = table(a); }
      if (u === 'SELECT') {                               // SELECT … INTO name FROM … makes a table
        for (i = 0, d = 0; i < a.length; i++) { if (isOp(a[i], '(')) d++; else if (isOp(a[i], ')')) d--; else if (d === 0 && a[i].u === 'INTO' && into < 0) into = i; else if (d === 0 && a[i].u === 'FROM' && from < 0) from = i; }
        if (into > 0 && (from < 0 || into < from) && a[into + 1] && a[into + 1].t === 'id') { name = a[into + 1]; a.splice(into, 2); a.unshift({ t: 'raw', raw: 'CREATE ' + (name.temp ? 'TEMP ' : '') + 'TABLE ' + name.raw + ' AS' }); }
      }
      return text(plus(paging(top(fx(openjson(tvf(a, ctx)), ctx)))));
    }

    /* 4. Running a script */
    var show = function (v) { return v === null || v === undefined ? '' : typeof v === 'number' ? String(Math.round(v * 1e10) / 1e10) : String(v); };
    function coerce(type, v) {
      if (v === null || v === undefined) return null;
      var t = String(type || '').toUpperCase(), n;
      if (/^(INT|BIGINT|SMALLINT|TINYINT|INTEGER)$/.test(t)) { n = Number(v); if (isNaN(n)) throw E("Conversion failed when converting the varchar value '" + v + "' to data type int."); return n < 0 ? Math.ceil(n) : Math.floor(n); }
      if (/^(DECIMAL|NUMERIC|FLOAT|REAL|MONEY|SMALLMONEY)$/.test(t)) { n = Number(v); if (isNaN(n)) throw E("Error converting data type varchar to numeric."); return n; }
      if (t === 'BIT') return v ? 1 : 0;
      if (/^(VARCHAR|NVARCHAR|CHAR|NCHAR|TEXT|NTEXT)$/.test(t)) return show(v);
      if (t === 'DATE') return String(v).slice(0, 10);
      if ((n = /^DATETIME2(?:\((\d)\))?$/.exec(t))) {      // datetime2(p): to p places of a second, 7 unless it says
        var dm = /^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?)?$/.exec(String(v).trim()), p = n[1] === undefined ? 7 : +n[1];
        if (!dm) throw E('Conversion failed when converting date and/or time from character string.');
        return dm[1] + ' ' + ((dm[2] || '00:00:00') + (dm[2] && dm[2].length === 5 ? ':00' : '')) + (p ? '.' + ((dm[3] || '') + '0000000').slice(0, p) : '');
      }
      return v;
    }
    function Machine(SQL, opts) {
      this.db = new SQL.Database(); if (opts.setup) this.db.run(opts.setup);
      this.db.run('PRAGMA foreign_keys = ON');            // a REFERENCES is a rule here, as it is on SQL Server
      this.scope = { vars: {}, types: {} }; this.procs = {}; this.parts = []; this.nocount = false; this.rowcount = 0; this.tran = 0; this.showplan = false; this.error = null; this.depth = 0; this.began = Date.now(); this.ticks = 0;
      this.saves = []; this.tname = null; this.doomed = false; this.xabort = false;              // savepoints, the outer transaction's name, and whether it can still commit
      this.base = Math.floor(Date.now() / 1000) * 1000; this.offset = 0; this.msteps = 0;     // the practice clock
      var self = this;
      this.db.create_function('__loop_guard', function (lvl, max) { if (max > 0 && lvl > max) { self.fnError = fail('The statement terminated. The maximum recursion ' + max + ' has been exhausted before statement completion.', 530); throw new Error(self.fnError.tsql); } return lvl; });
      this.db.create_function('__ttime', function (p) { return stamp(self.tran > 0 && self.ttime ? self.ttime : self.clock(), p); });
    }
    Machine.prototype.clock = function () { return this.base + this.offset + this.msteps; };
    Machine.prototype.endBatch = function () {              // a doomed transaction can't outlive its batch
      if (!this.doomed) return;
      try { this.db.run('ROLLBACK'); } catch (e) { }
      this.tran = 0; this.doomed = false; this.saves = []; this.tname = null;
      throw fail('Uncommittable transaction is detected at the end of the batch. The transaction is rolled back.', 3998);
    };
    var fail = function (msg, num) { return Object.assign(E(msg), { num: num }); };
    Machine.prototype.tick = function () { if (++this.ticks > 20000 || (this.ticks % 50 === 0 && Date.now() - this.began > 4000)) throw E('STOPPED'); };
    Machine.prototype.binds = function (ts) {
      var b = {}, self = this, any = false;
      ts.forEach(function (t) {
        if (t.t !== 'var' || t.v.slice(0, 2) === '@@') return;
        if (!Object.prototype.hasOwnProperty.call(self.scope.vars, t.v)) throw E('Must declare the scalar variable "' + t.raw + '".');
        b[t.raw] = self.scope.vars[t.v]; any = true;
      });
      return { b: b, any: any };
    };
    /* FOR JSON PATH or AUTO at the end of a SELECT: the rows become one piece of JSON text. With PATH, a column named "a.b" is put in a
       nested object. NULLs are left out unless INCLUDE_NULL_VALUES is given, and ROOT('name') and WITHOUT_ARRAY_WRAPPER work as in SQL Server. */
    var JSON_COL = 'JSON_F52E2B61-18A1-11d1-B105-00805F49916B';
    function forJson(ts) {
      var d = 0, k, o, i;
      for (k = 0; k < ts.length; k++) { if (isOp(ts[k], '(')) d++; else if (isOp(ts[k], ')')) d--; else if (d === 0 && ts[k].u === 'FOR' && ts[k + 1] && ts[k + 1].u === 'JSON') break; }
      if (k >= ts.length) return null;
      o = { ts: ts.slice(0, k), path: !(ts[k + 2] && ts[k + 2].u === 'AUTO'), root: null, bare: false, nulls: false };
      if (!ts[k + 2] || (ts[k + 2].u !== 'PATH' && ts[k + 2].u !== 'AUTO')) throw E("Incorrect syntax near 'JSON'. It reads FOR JSON PATH, or FOR JSON AUTO.");
      for (i = k + 3; i < ts.length; i++) {
        if (ts[i].u === 'ROOT') { o.root = ts[i + 2] && ts[i + 2].t === 'str' ? ts[i + 2].v : 'root'; }
        if (ts[i].u === 'WITHOUT_ARRAY_WRAPPER') o.bare = true;
        if (ts[i].u === 'INCLUDE_NULL_VALUES') o.nulls = true;
      }
      return o;
    }
    function jsonOf(r, o) {
      var list = r.rows.map(function (row) {
        var obj = {};
        r.cols.forEach(function (c, n) {
          var v = row[n], keys = o.path ? String(c).split('.') : [String(c)], at = obj, k;
          if (v === null && !o.nulls) return;
          for (k = 0; k < keys.length - 1; k++) { if (!at[keys[k]] || typeof at[keys[k]] !== 'object') at[keys[k]] = {}; at = at[keys[k]]; }
          at[keys[keys.length - 1]] = v;
        });
        return obj;
      });
      var out = o.bare ? (list.length ? JSON.stringify(list[0]) : '') : JSON.stringify(list);
      if (o.root) out = '{' + JSON.stringify(o.root) + ':' + (out || '[]') + '}';
      return out;
    }
    Machine.prototype.query = function (ts) {             // runs one translated statement; gives back { cols, rows }
      var fj = forJson(ts);
      if (fj) { var inner = this.query(fj.ts); return { cols: [JSON_COL], rows: [[inner.rows.length || fj.root ? jsonOf(inner, fj) : null]], seen: 1 }; }
      var sql = xlate(ts, this), bound = this.binds(ts), st, cols, rows = [], seen = 0;
      if (/@__error\b/.test(sql)) { bound.b['@__error'] = this.error; bound.any = true; }
      if (/@__errnum\b/.test(sql)) { bound.b['@__errnum'] = this.errnum === undefined ? null : this.errnum; bound.any = true; }
      this.tick();
      st = this.db.prepare(sql);
      this.fnError = null;
      try {
        if (bound.any) st.bind(bound.b);
        cols = st.getColumnNames();
        while (st.step()) { if (rows.length < 200) rows.push(st.get()); if (++seen > 5000) throw E('STOPPED'); }
      } catch (e) { if (this.fnError) { var fe = this.fnError; this.fnError = null; throw fe; } throw e; }      // the engine loses the words of an error raised in one of our functions, so they're kept aside
      finally { st.free(); }
      return { cols: cols, rows: rows, seen: seen };
    };
    Machine.prototype.value = function (ts) {             // works out one expression
      if (!ts.length) throw E('Incorrect syntax: a value is missing.');
      if (isOp(ts[0], '(') && close(ts, 0) === ts.length - 1 && ts[1] && ts[1].u === 'SELECT' && forJson(ts.slice(1, -1))) { var rj = this.query(ts.slice(1, -1)); return rj.rows.length ? rj.rows[0][0] : null; }
      var r = this.query([{ t: 'raw', raw: 'SELECT' }].concat(ts));
      return r.rows.length ? r.rows[0][0] : null;
    };
    Machine.prototype.assign = function (tok, v) {
      if (!Object.prototype.hasOwnProperty.call(this.scope.vars, tok.v)) throw E('Must declare the scalar variable "' + tok.raw + '".');
      this.scope.vars[tok.v] = coerce(this.scope.types[tok.v], v);
    };
    Machine.prototype.sql = function (node) {
      var ts = node.toks, u = node.kind, self = this, r, i, d, t, list, from, name, args, proc, scope, named, n, k;
      if (!ts.length) return;
      this.msteps++;                                      // the practice clock moves on a millisecond with each statement
      if (u === 'GO') this.endBatch();
      if (u === 'GO' || u === 'USE') return;
      if (u === 'DECLARE') {
        split(ts.slice(1)).forEach(function (one) {
          var v = one[0], eq = -1, type;
          if (!v || v.t !== 'var') throw E("Incorrect syntax near 'DECLARE'. A variable’s name starts with @.");
          for (i = 1, d = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && isOp(one[i], '=')) { eq = i; break; } }
          type = one.slice(1, eq < 0 ? one.length : eq).filter(function (x) { return x.u && x.u !== 'AS'; })[0];
          if (!type) throw E('The variable ' + v.raw + ' needs a type, such as INT or NVARCHAR(50).');
          if (type.u === 'TABLE') throw E('Table variables aren’t available on this practice server. Use a temporary table instead.');
          var at2 = one.indexOf(type);
          self.scope.types[v.v] = type.u === 'DATETIME2' && isOp(one[at2 + 1], '(') && one[at2 + 2] && one[at2 + 2].t === 'num' ? 'DATETIME2(' + one[at2 + 2].v + ')' : type.u; self.scope.vars[v.v] = null;
          if (eq >= 0) self.assign(v, self.value(one.slice(eq + 1)));
        });
        return;
      }
      if (u === 'SET') {
        if (ts[1] && ts[1].t === 'var') {
          t = ts[2];
          if (!t || t.t !== 'op' || !/^(=|\+=|-=|\*=|\/=)$/.test(t.v)) throw E("Incorrect syntax near '" + ts[1].raw + "'. SET needs an equals sign.");
          this.assign(ts[1], this.value(t.v === '=' ? ts.slice(3) : [ts[1], { t: 'op', v: t.v.charAt(0), raw: t.v.charAt(0) }, { t: 'op', v: '(', raw: '(' }].concat(ts.slice(3), [{ t: 'op', v: ')', raw: ')' }])));
          return;
        }
        if (ts[1] && ts[1].u === 'NOCOUNT') this.nocount = !!(ts[2] && ts[2].u === 'ON');
        if (ts[1] && ts[1].u === 'XACT_ABORT') this.xabort = !!(ts[2] && ts[2].u === 'ON');
        if (ts[1] && (ts[1].u === 'SHOWPLAN_TEXT' || ts[1].u === 'SHOWPLAN_ALL')) this.showplan = !!(ts[2] && ts[2].u === 'ON');
        return;
      }
      /* Transactions. Only the outermost BEGIN and COMMIT count: an inner COMMIT just counts down, and ROLLBACK undoes everything, unless it
         names a savepoint. A transaction that an error has doomed (XACT_STATE() = -1) can only be rolled back. */
      var tname = function (k) { return ts[k] && (ts[k].t === 'id' || ts[k].t === 'var') && !isOp(ts[k], ';') ? (ts[k].t === 'var' ? String(self.value([ts[k]])) : ts[k].v) : null; };
      if (u === 'BEGIN' && ts[1] && (ts[1].u === 'TRAN' || ts[1].u === 'TRANSACTION')) {
        if (this.tran++ === 0) { this.db.run('BEGIN'); this.tname = tname(2); this.saves = []; this.ttime = this.clock(); }
        return;
      }
      if (u === 'SAVE') {
        name = tname(2);
        if (!ts[1] || (ts[1].u !== 'TRAN' && ts[1].u !== 'TRANSACTION') || !name) throw E("Incorrect syntax near 'SAVE'. It reads SAVE TRANSACTION and a name.");
        if (!this.tran) throw fail('Cannot issue SAVE TRANSACTION when there is no active transaction.', 628);
        if (this.doomed) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
        this.db.run('SAVEPOINT ' + qn(name)); this.saves.push(name);
        return;
      }
      if (u === 'COMMIT') {
        if (!this.tran) throw fail('The COMMIT TRANSACTION request has no corresponding BEGIN TRANSACTION.', 3902);
        if (this.doomed) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
        if (--this.tran === 0) { this.db.run('COMMIT'); this.saves = []; this.tname = null; }
        return;
      }
      if (u === 'ROLLBACK' && this.inTrigger) throw { signal: 'trigrollback', trigRollback: true };
      if (u === 'ROLLBACK') {
        name = ts[1] && (ts[1].u === 'TRAN' || ts[1].u === 'TRANSACTION') ? tname(2) : null;
        if (!this.tran) throw fail('The ROLLBACK TRANSACTION request has no corresponding BEGIN TRANSACTION.', 3903);
        if (name !== null && name !== this.tname) {                       // names are matched exactly, capitals and all, as SQL Server matches them
          if (this.saves.indexOf(name) < 0) throw fail('Cannot roll back ' + name + '. No transaction or savepoint of that name was found.', 6401);
          if (this.doomed) throw fail('The current transaction cannot be committed and cannot be rolled back to a savepoint. Roll back the entire transaction.', 3931);
          this.db.run('ROLLBACK TO ' + qn(name)); this.saves = this.saves.slice(0, this.saves.lastIndexOf(name) + 1);
          return;
        }
        this.tran = 0; this.doomed = false; this.saves = []; this.tname = null; this.db.run('ROLLBACK');
        return;
      }
      if (u === 'WAITFOR') {                              // the practice server doesn't wait: its clock jumps on instead
        if (!ts[1] || (ts[1].u !== 'DELAY' && ts[1].u !== 'TIME') || !ts[2]) throw E("Incorrect syntax near 'WAITFOR'. It reads WAITFOR DELAY '00:10:00', for ten minutes.");
        var span = String(this.value([ts[2]])), hm = /^\s*(\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,3}))?)?\s*$/.exec(span);
        if (!hm) throw fail("Incorrect time syntax in time string '" + span + "' used with WAITFOR.", 148);
        if (ts[1].u === 'DELAY') this.offset += ((+hm[1] * 60 + +hm[2]) * 60 + +(hm[3] || 0)) * 1000 + +((hm[4] || '0') + '00').slice(0, 3);
        return;
      }
      if (this.doomed && /^(INSERT|UPDATE|DELETE|MERGE|TRUNCATE|CREATE|DROP|ALTER)$/.test(u)) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
      if (u === 'CREATE' && ts[1] && ts[1].u === 'TABLE' && ts.some(function (x) { return x.u === 'SYSTEM_TIME' || x.u === 'SYSTEM_VERSIONING' || x.u === 'GENERATED'; })) { this.temporal(ts); return; }
      if (u === 'ALTER' && ts[1] && ts[1].u === 'TABLE' && ts.some(function (x) { return x.u === 'SYSTEM_VERSIONING'; })) { this.versioning(ts); return; }
      if (this.temporals) ts = this.guardTemporal(ts, u) || ts;
      if (u === 'PRINT') { this.parts.push({ text: show(this.value(ts.slice(1))) + '\n' }); return; }
      if (u === 'RETURN') throw { signal: 'return', value: ts.length > 1 && !isOp(ts[1], ';') ? this.value(ts.slice(1)) : null, has: ts.length > 1 };
      if (u === 'BREAK') throw { signal: 'break' };
      if (u === 'CONTINUE') throw { signal: 'continue' };
      if (u === 'THROW') { list = split(ts.slice(1)); var ex = E(list[1] ? show(this.value(list[1])) : (this.error || 'An error was raised.')); ex.num = list[0] ? Number(this.value(list[0])) : this.errnum; throw ex; }
      if (u === 'RAISERROR') { list = split(ts.slice(2, ts.length - 1)); throw E(show(this.value(list[0]))); }
      if (u === 'DROP' && ts[1] && ts[1].u === 'TRIGGER') {
        i = 2; r = false; if (ts[i] && ts[i].u === 'IF') { r = true; i += 2; }
        if (isDbo(ts[i])) i += 2;
        name = ts[i] ? ts[i].v.toLowerCase() : '';
        if (!(this.triggers && this.triggers[name]) && !r) throw E("Cannot drop the trigger '" + name + "', because it does not exist or you do not have permission.");
        if (this.triggers) delete this.triggers[name];
        return;
      }
      if (u === 'DROP' && ts[1] && (ts[1].u === 'PROC' || ts[1].u === 'PROCEDURE')) {
        i = 2; r = false; if (ts[i] && ts[i].u === 'IF') { r = true; i += 2; }
        if (isDbo(ts[i])) i += 2;
        name = ts[i] ? ts[i].v.toLowerCase() : '';
        if (!this.procs[name] && !r) throw E("Cannot drop the procedure '" + name + "', because it does not exist.");
        delete this.procs[name];
        return;
      }
      if (u === 'EXEC' || u === 'EXECUTE') {
        if (isOp(ts[1], '(')) { this.dynamic(this.value(ts.slice(1)), [], {}); return; }      // EXEC (@sql): the text is run as a batch of its own
        if (ts[1] && ts[1].v && String(ts[1].v).toLowerCase() === 'sp_executesql') {
          list = split(ts.slice(2));
          if (!list.length) throw E("Procedure or function 'sp_executesql' expects parameter '@stmt', which was not supplied.");
          var stmtText = this.value(list[0]), defs = [], vals = {}, pos = [];
          if (list[1]) {
            var dt = toks(String(this.value(list[1]) || ''));
            split(dt).forEach(function (one) { if (one[0] && one[0].t === 'var') defs.push({ name: one[0].v, type: (one.filter(function (x) { return x.u; })[0] || {}).u || 'NVARCHAR' }); });
          }
          list.slice(2).forEach(function (a2, n2) {
            if (a2[0] && a2[0].t === 'var' && isOp(a2[1], '=')) vals[a2[0].v] = self.value(a2.slice(2)); else pos.push(self.value(a2));
          });
          defs.forEach(function (d2, n2) { if (!Object.prototype.hasOwnProperty.call(vals, d2.name) && n2 < pos.length) vals[d2.name] = pos[n2]; });
          this.dynamic(stmtText, defs, vals);
          return;
        }
        i = 1; if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2;
        if (!ts[i] || ts[i].t !== 'id') throw E("Incorrect syntax near 'EXEC'. It needs the name of a procedure.");
        name = ts[i].v; proc = this.procs[name.toLowerCase()];
        if (!proc) throw E("Could not find stored procedure '" + name + "'.");
        args = ts.length > i + 1 ? split(ts.slice(i + 1)) : []; named = {}; n = 0;
        scope = { vars: {}, types: {} };
        var outs = [];
        args.forEach(function (a) {
          var target, last = a[a.length - 1], back = null;
          if (last && (last.u === 'OUTPUT' || last.u === 'OUT')) { a = a.slice(0, -1); back = a[a.length - 1]; if (!back || back.t !== 'var' || (a.length !== 1 && !(a.length === 3 && isOp(a[1], '=')))) throw E('OUTPUT needs a variable in front of it, to receive the value.'); }
          if (back) outs.push({ tok: back, a: a });
          if (a[0] && a[0].t === 'var' && isOp(a[1], '=')) { target = proc.params.filter(function (p) { return p.name === a[0].v; })[0]; if (!target) throw E(a[0].raw + " is not a parameter for procedure " + name + "."); named[target.name] = self.value(a.slice(2)); }
          else { target = proc.params[n++]; if (!target) throw E('Procedure or function ' + name + ' has too many arguments specified.'); named[target.name] = self.value(a); }
        });
        if (++this.depth > 32) throw E('Maximum stored procedure nesting level exceeded (limit 32).');
        k = this.scope; this.scope = scope;
        var trans = this.tran;                            // a procedure must leave @@TRANCOUNT as it found it
        try {
          proc.params.forEach(function (p) {
            scope.types[p.name] = p.type; scope.vars[p.name] = null;
            if (Object.prototype.hasOwnProperty.call(named, p.name)) scope.vars[p.name] = coerce(p.type, named[p.name]);
            else if (p.def) scope.vars[p.name] = coerce(p.type, self.value(p.def));
            else throw E("Procedure or function '" + name + "' expects parameter '" + p.name + "', which was not supplied.");
          });
          try { this.run(proc.body); } catch (e) { if (!(e && e.signal === 'return')) throw e; }
        } finally { this.scope = k; this.depth--; }
        if (this.tran !== trans) throw fail('Transaction count after EXECUTE indicates a mismatching number of BEGIN and COMMIT statements. Previous count = ' + trans + ', current count = ' + this.tran + '.', 266);
        outs.forEach(function (o) {                       // hand each OUTPUT value back to the caller's variable
          var par = o.a.length === 3 ? proc.params.filter(function (x) { return x.name === o.a[0].v; })[0] : proc.params[args.indexOf(args.filter(function (x) { return x[0] === o.a[0] || x[x.length - 2] === o.tok; })[0])];
          if (!par) return;
          if (!par.out) throw E('The formal parameter "' + par.name + '" was not declared as an OUTPUT parameter, but the actual parameter passed in requested output.');
          self.assign(o.tok, scope.vars[par.name]);
        });
        return;
      }
      if (u === 'SELECT' && ts[1] && ts[1].t === 'var' && isOp(ts[2], '=')) {   // SELECT @a = …, @b = … FROM …
        for (i = 1, d = 0, from = ts.length; i < ts.length; i++) { if (isOp(ts[i], '(')) d++; else if (isOp(ts[i], ')')) d--; else if (d === 0 && ts[i].u === 'FROM') { from = i; break; } }
        list = split(ts.slice(1, from));
        list.forEach(function (one) { if (!one[0] || one[0].t !== 'var' || !isOp(one[1], '=')) throw E('A SELECT that assigns a value to a variable must not be combined with data-retrieval operations.'); });
        t = [{ t: 'raw', raw: 'SELECT' }];
        list.forEach(function (one, n2) { if (n2) t.push({ t: 'op', v: ',', raw: ',' }); t = t.concat(one.slice(2)); });
        r = this.query(t.concat(ts.slice(from)));
        if (r.rows.length) list.forEach(function (one, n2) { self.assign(one[0], r.rows[r.rows.length - 1][n2]); });
        this.rowcount = r.seen;
        return;
      }
      if ((u === 'CREATE' || u === 'ALTER') && ts.slice(1, 4).some(function (x) { return x.u === 'VIEW'; })) {   // CREATE OR ALTER VIEW, and ALTER VIEW: the old one goes first
        i = ts.map(function (x) { return x.u; }).indexOf('VIEW');
        if (u === 'ALTER' || (ts[1].u === 'OR' && ts[2] && ts[2].u === 'ALTER')) {
          name = ts[isDbo(ts[i + 1]) && isOp(ts[i + 2], '.') ? i + 3 : i + 1];
          if (!name || name.t !== 'id') throw E('A view needs a name after CREATE VIEW.');
          this.db.run('DROP VIEW IF EXISTS ' + name.raw);
          ts = [{ t: 'id', v: 'CREATE', raw: 'CREATE', u: 'CREATE' }].concat(ts.slice(i));
        }
        this.query(ts);
        return;
      }
      if (this.showplan && (u === 'SELECT' || u === 'UPDATE' || u === 'DELETE' || u === 'WITH')) { this.parts.push({ text: this.plan(ts) }); return; }
      this.doing = u; this.stmt = ts; this.target = targetOf(ts);
      if (u === 'MERGE') { this.guarded(function () { self.merge(ts); }); return; }
      if (/^(INSERT|UPDATE|DELETE|TRUNCATE)$/.test(u) && this.caps && Object.keys(this.caps).length) {
        r = this.guarded(function () { var r2 = self.query(ts), n2 = self.db.getRowsModified(); self.fire(); r2.changed = n2; return r2; });
      } else r = this.query(ts);
      if (u === 'SELECT' && !r.cols.length) {
        for (i = 0, d = 0, name = null; i < ts.length; i++) { if (isOp(ts[i], '(')) d++; else if (isOp(ts[i], ')')) d--; else if (d === 0 && ts[i].u === 'INTO' && ts[i + 1]) { name = ts[i + 1]; break; } }
        n = name ? this.query([{ t: 'raw', raw: 'SELECT COUNT(*) FROM ' + name.raw }]).rows[0][0] : 0;
        this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' });
        return;
      }
      if (r.cols.length) { this.parts.push({ table: sqlTable(r.cols, r.rows.slice(0, 60)) }); this.rowcount = r.seen; }
      else if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE' || u === 'TRUNCATE') { n = r.changed !== undefined ? r.changed : this.db.getRowsModified(); this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' }); }
    };
    /* MERGE target AS t USING source AS s ON … WHEN MATCHED THEN UPDATE SET … WHEN NOT MATCHED THEN INSERT (…) VALUES (…) [WHEN NOT MATCHED BY SOURCE THEN DELETE];
       Carried out as its parts: the update of the rows that match, the insert of the ones that don't, and the delete of rows the source no longer has. */
    Machine.prototype.merge = function (ts) {
      var i = 1, target, talias, source, salias, on, whens = [], w, j, n = 0, self = this, P = function (v) { return { t: 'op', v: v, raw: v }; }, name = function (t) { return t && t.t === 'id' && !/^(USING|ON|WHEN|AS)$/.test(t.u || ''); };
      var bad = function (near) { return E("Incorrect syntax near '" + near + "'. A MERGE reads: MERGE target AS t USING source AS s ON t.id = s.id WHEN MATCHED THEN UPDATE SET … WHEN NOT MATCHED THEN INSERT (…) VALUES (…);"); };
      if (ts[i] && ts[i].u === 'INTO') i++;
      if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2;
      if (!name(ts[i])) throw bad('MERGE'); target = ts[i++];
      if (ts[i] && ts[i].u === 'AS') i++;
      if (name(ts[i])) talias = ts[i++]; else talias = target;
      if (!ts[i] || ts[i].u !== 'USING') throw bad(ts[i] ? ts[i].raw : 'MERGE'); i++;
      if (isOp(ts[i], '(')) { j = close(ts, i); source = ts.slice(i, j + 1); i = j + 1; } else { if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2; if (!name(ts[i])) throw bad('USING'); source = [ts[i++]]; }
      if (ts[i] && ts[i].u === 'AS') i++;
      if (name(ts[i])) salias = ts[i++]; else if (source.length === 1) salias = source[0]; else throw E('The query after USING needs a name: put AS and an alias after its closing bracket.');
      if (!ts[i] || ts[i].u !== 'ON') throw bad(ts[i] ? ts[i].raw : 'USING'); i++;
      j = topLevel(ts, 'WHEN', i); if (j < 0) throw E('A MERGE needs at least one WHEN clause to say what to do.');
      on = ts.slice(i, j); i = j;
      while (i < ts.length) {
        if (ts[i].u !== 'WHEN') throw bad(ts[i].raw);
        w = { kind: '', and: [], body: [] }; i++;
        if (ts[i] && ts[i].u === 'MATCHED') { w.kind = 'matched'; i++; }
        else if (ts[i] && ts[i].u === 'NOT' && ts[i + 1] && ts[i + 1].u === 'MATCHED') { i += 2; w.kind = 'new'; if (ts[i] && ts[i].u === 'BY') { if (ts[i + 1] && ts[i + 1].u === 'SOURCE') w.kind = 'gone'; else if (!(ts[i + 1] && ts[i + 1].u === 'TARGET')) throw bad('BY'); i += 2; } }
        else throw bad('WHEN');
        j = topLevel(ts, 'THEN', i); if (j < 0) throw bad('WHEN');
        if (ts[i] && ts[i].u === 'AND') w.and = ts.slice(i + 1, j); else if (i !== j) throw bad(ts[i].raw);
        i = j + 1; j = topLevel(ts, 'WHEN', i); if (j < 0) j = ts.length;
        w.body = ts.slice(i, j); i = j; whens.push(w);
      }
      var src = source.concat([RAW('AS'), salias]), tgt = [target].concat(same(talias, target) ? [] : [RAW('AS'), talias]), also = function (x) { return x.and.length ? [RAW('AND'), P('(')].concat(x.and, [P(')')]) : []; };
      var run = function (toks2) { self.query(toks2); n += self.db.getRowsModified(); self.fire(); };
      var order = { matched: 0, 'new': 1, gone: 2 };
      whens.sort(function (x, y) { return order[x.kind] - order[y.kind]; }).forEach(function (x) {
        var b = x.body, k, cols, vals;
        if (x.kind === 'matched' && b[0] && b[0].u === 'UPDATE' && b[1] && b[1].u === 'SET') run([Object.assign(RAW('UPDATE'), { done: true })].concat(tgt, [RAW('SET')], unprefix(compound(b.slice(2)), [talias, target]), [RAW('FROM')], src, [RAW('WHERE'), P('(')], on, [P(')')], also(x)));
        else if (x.kind === 'matched' && b.length === 1 && b[0].u === 'DELETE') run(RAWS('DELETE FROM').concat(tgt, RAWS('WHERE EXISTS ( SELECT 1 FROM'), src, [RAW('WHERE'), P('(')], on, [P(')')], also(x), [P(')')]));
        else if (x.kind === 'new' && b[0] && b[0].u === 'INSERT') {
          k = 1; cols = [];
          if (isOp(b[k], '(')) { j = close(b, k); cols = b.slice(k, j + 1); k = j + 1; }
          if (!b[k] || b[k].u !== 'VALUES' || !isOp(b[k + 1], '(')) throw E("Incorrect syntax near 'INSERT'. In a MERGE it reads INSERT (columns) VALUES (values).");
          j = close(b, k + 1); vals = b.slice(k + 2, j);
          run(RAWS('INSERT INTO').concat([target], cols, [RAW('SELECT')], vals, [RAW('FROM')], src, RAWS('WHERE NOT EXISTS ( SELECT 1 FROM'), tgt, [RAW('WHERE'), P('(')], on, [P(')'), P(')')], also(x)));
        }
        else if (x.kind === 'gone' && b.length === 1 && b[0].u === 'DELETE') run(RAWS('DELETE FROM').concat(tgt, RAWS('WHERE NOT EXISTS ( SELECT 1 FROM'), src, [RAW('WHERE'), P('(')], on, [P(')'), P(')')], also(x)));
        else throw E('That WHEN clause isn’t available on this practice server. Use UPDATE SET for rows that match, INSERT for new ones, and DELETE for rows the source no longer has.');
      });
      this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' });
    };
    Machine.prototype.plan = function (ts) {              // SET SHOWPLAN_TEXT ON: how the query would be run, in SQL Server's words
      var sql = xlate(ts, this), bound = this.binds(ts), st = this.db.prepare('EXPLAIN QUERY PLAN ' + sql), out = [], m, d;
      try {
        if (bound.any) st.bind(bound.b);
        while (st.step()) {
          d = String(st.get()[3]);
          if ((m = /^SEARCH (\S+) USING INTEGER PRIMARY KEY/.exec(d))) out.push('Clustered Index Seek (' + m[1] + ', by its primary key)');
          else if ((m = /^SEARCH (\S+) USING COVERING INDEX (\S+)/.exec(d))) out.push('Index Seek (' + m[2] + ' on ' + m[1] + ')');
          else if ((m = /^SEARCH (\S+) USING INDEX (\S+)/.exec(d))) { out.push('Index Seek (' + m[2] + ' on ' + m[1] + ')'); out.push('Key Lookup (' + m[1] + ', to fetch the other columns)'); }
          else if ((m = /^SCAN (\S+) USING (?:COVERING )?INDEX (\S+)/.exec(d))) out.push('Index Scan (' + m[2] + ' on ' + m[1] + ')');
          else if ((m = /^SCAN (\S+)/.exec(d))) out.push('Clustered Index Scan (' + m[1] + ', every row)');
          else if (/TEMP B-TREE FOR (RIGHT PART OF )?ORDER BY/.test(d)) out.push('Sort');
          else if (/TEMP B-TREE FOR GROUP BY/.test(d)) out.push('Sort (for the grouping)');
          else if (/TEMP B-TREE FOR DISTINCT/.test(d)) out.push('Sort (to remove duplicates)');
        }
      } finally { st.free(); }
      return 'StmtText\n' + (out.length ? out.map(function (l) { return '  |--' + l; }).join('\n') : '  |--Constant Scan') + '\n';
    };
    /* Triggers. When the first trigger is made for a table, the engine's own row triggers start copying each changed row into two scratch
       tables. After each INSERT, UPDATE, DELETE or MERGE, fire() turns what was copied into the tables `inserted` and `deleted`, and runs
       the triggers that follow that kind of change, once for the whole statement, as SQL Server does. A table's own trigger changing the
       same table doesn't set it off again, as with SQL Server's default settings. */
    var qn = function (n) { return '"' + String(n).replace(/"/g, '""') + '"'; };
    Machine.prototype.addTrigger = function (node) {
      var t = node.table, low = t.toLowerCase(), info, cols, ins, del, nw, od;
      if (/^#/.test(t)) throw E('A trigger can’t be put on a temporary table.');
      info = this.db.exec('PRAGMA main.table_info(' + qn(t) + ')');
      if (!info.length) throw E('Cannot find the object "' + t + '" because it does not exist or you do not have permissions.');
      this.triggers = this.triggers || {}; this.caps = this.caps || {};
      this.triggers[node.name] = node;
      if (this.caps[low]) return;
      cols = info[0].values.map(function (r) { return r[1]; });
      ins = qn('__ins_' + low); del = qn('__del_' + low);
      nw = cols.map(function (c) { return 'NEW.' + qn(c); }).join(', '); od = cols.map(function (c) { return 'OLD.' + qn(c); }).join(', ');
      this.db.run('CREATE TEMP TABLE ' + ins + ' AS SELECT * FROM main.' + qn(t) + ' WHERE 0');
      this.db.run('CREATE TEMP TABLE ' + del + ' AS SELECT * FROM main.' + qn(t) + ' WHERE 0');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__ti_' + low) + ' AFTER INSERT ON main.' + qn(t) + ' BEGIN INSERT INTO ' + ins + ' VALUES (' + nw + '); END');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__tu_' + low) + ' AFTER UPDATE ON main.' + qn(t) + ' BEGIN INSERT INTO ' + del + ' VALUES (' + od + '); INSERT INTO ' + ins + ' VALUES (' + nw + '); END');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__td_' + low) + ' AFTER DELETE ON main.' + qn(t) + ' BEGIN INSERT INTO ' + del + ' VALUES (' + od + '); END');
      this.caps[low] = { ins: ins, del: del };
    };
    Machine.prototype.fire = function () {
      var self = this, low, cap, ni, nd, ev, list;
      if (!this.caps) return;
      this.firing = this.firing || {};
      for (low in this.caps) {
        cap = this.caps[low];
        ni = this.db.exec('SELECT COUNT(*) FROM ' + cap.ins)[0].values[0][0]; nd = this.db.exec('SELECT COUNT(*) FROM ' + cap.del)[0].values[0][0];
        if (!ni && !nd) continue;
        ev = ni && nd ? 'UPDATE' : ni ? 'INSERT' : 'DELETE';
        list = Object.keys(this.triggers).map(function (k) { return self.triggers[k]; }).filter(function (t) { return t.table.toLowerCase() === low && t.events[ev]; });
        if (!list.length || this.firing[low]) { this.db.run('DELETE FROM ' + cap.ins); this.db.run('DELETE FROM ' + cap.del); continue; }
        if (++this.depth > 32) throw E('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
        this.firing[low] = true;
        try {
          this.db.run('DROP TABLE IF EXISTS temp.inserted'); this.db.run('DROP TABLE IF EXISTS temp.deleted');
          this.db.run('CREATE TEMP TABLE inserted AS SELECT * FROM ' + cap.ins); this.db.run('CREATE TEMP TABLE deleted AS SELECT * FROM ' + cap.del);
          this.db.run('DELETE FROM ' + cap.ins); this.db.run('DELETE FROM ' + cap.del);
          list.forEach(function (t) {
            var k = self.scope, nc = self.nocount;
            self.scope = { vars: {}, types: {} }; self.inTrigger = (self.inTrigger || 0) + 1;
            try { try { self.run(t.body); } catch (e) { if (!(e && e.signal === 'return')) { if (e && typeof e === 'object' && !e.signal) e.fromTrigger = true; throw e; } } }
            finally { self.scope = k; self.nocount = nc; self.inTrigger--; }
          });
        } finally { this.depth--; delete this.firing[low]; }
      }
    };
    /* A change to a table with triggers runs inside a savepoint, so that a trigger that fails, or rolls back, undoes the change. */
    Machine.prototype.guarded = function (fn) {
      if (!this.caps || !Object.keys(this.caps).length) return fn();
      var sp = 'loop_trg_' + (this.spn = (this.spn || 0) + 1);
      this.db.run('SAVEPOINT ' + sp);
      try { var r = fn(); this.db.run('RELEASE ' + sp); return r; }
      catch (e) {
        try { this.db.run('ROLLBACK TO ' + sp); this.db.run('RELEASE ' + sp); } catch (e2) { }
        if (e && e.trigRollback) {
          if (this.inTrigger) throw e;
          if (this.tran) { try { this.db.run('ROLLBACK'); } catch (e3) { } this.tran = 0; }
          throw E('The transaction ended in the trigger. The batch has been aborted.');
        }
        throw e;
      }
    };
    /* System-versioned temporal tables (SQL Server 2016 and later). The period columns are filled by the engine: the row start gets the
       time of the transaction, by default; the row end is the largest datetime2. Changing or deleting a row copies the old version into
       the history table, its row end set to the time of the change, and gives the new version that time as its start. */
    var maxStamp = function (p) { return '9999-12-31 23:59:59' + (p ? '.' + '9999999'.slice(0, p) : ''); };
    var full = function (n) { return DBNAME + '.dbo.' + n; };
    Machine.prototype.temporal = function (ts) {
      var k = 2, tbl, open, end, items, keep = [], start = null, stop = null, period = null, pk = false, on = false, hist = null, w, out, cols, self = this;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      tbl = ts[k]; open = k + 1;
      if (!tbl || tbl.t !== 'id' || !isOp(ts[open], '(')) throw E('A table needs a name after CREATE TABLE, and then its columns in brackets.');
      end = close(ts, open); items = split(ts.slice(open + 1, end));
      items.forEach(function (it) {
        var g = -1, q, p = 7, se;
        if (it[0] && it[0].u === 'PERIOD') {
          q = 0; while (q < it.length && !isOp(it[q], '(')) q++;
          var two = q < it.length ? split(it.slice(q + 1, close(it, q))) : [];
          if (!(it[1] && it[1].u === 'FOR' && it[2] && it[2].u === 'SYSTEM_TIME') || two.length !== 2) throw E("Incorrect syntax near 'PERIOD'. It reads PERIOD FOR SYSTEM_TIME (start_column, end_column).");
          period = [two[0][0].v, two[1][0].v]; return;
        }
        if (it.some(function (x) { return x.u === 'PRIMARY'; })) pk = true;
        for (q = 0; q < it.length; q++) if (it[q].u === 'GENERATED') g = q;
        if (g < 0) { keep.push(it); return; }
        se = it.slice(g).filter(function (x) { return x.u === 'START' || x.u === 'END'; })[0];
        if (!(it[g + 1] && it[g + 1].u === 'ALWAYS') || !se) throw E("Incorrect syntax near 'GENERATED'. A period column reads: valid_from DATETIME2 GENERATED ALWAYS AS ROW START.");
        if (it.some(function (x) { return x.u === 'HIDDEN'; })) throw E('HIDDEN period columns aren’t available on this practice server. Leave out HIDDEN, and name the columns you want in each SELECT.');
        if (!it[1] || it[1].u !== 'DATETIME2') throw fail("Period column '" + it[0].v + "' in a system-versioned temporal table must be datetime2.", 13502);
        if (isOp(it[2], '(') && it[3] && it[3].t === 'num') p = Number(it[3].v);
        if (se.u === 'START') start = { name: it[0].v, p: p }; else stop = { name: it[0].v, p: p };
        keep.push([it[0], RAW('TEXT'), RAW('DEFAULT'), { t: 'raw', raw: se.u === 'START' ? '(__ttime(' + p + '))' : "'" + maxStamp(p) + "'" }]);
      });
      w = end + 1;
      if (ts[w] && ts[w].u === 'WITH' && isOp(ts[w + 1], '(')) {
        var inner = ts.slice(w + 2, close(ts, w + 1));
        inner.forEach(function (x, q) {
          if (x.u === 'SYSTEM_VERSIONING') on = !!(inner[q + 2] && inner[q + 2].u === 'ON');
          if (x.u === 'HISTORY_TABLE') { var h = q + 2; if (isDbo(inner[h]) && isOp(inner[h + 1], '.')) h += 2; if (!inner[h] || inner[h].t !== 'id') throw E('HISTORY_TABLE needs a name: HISTORY_TABLE = dbo.prices_history.'); hist = inner[h].v; }
        });
      }
      if ((start || stop || on) && !period) throw fail(on ? 'Cannot set SYSTEM_VERSIONING to ON when SYSTEM_TIME period is not defined.' : 'A SYSTEM_TIME period needs both its columns named: PERIOD FOR SYSTEM_TIME (valid_from, valid_to).', 13510);
      if (period && (!start || !stop || start.name.toLowerCase() !== period[0].toLowerCase() || stop.name.toLowerCase() !== period[1].toLowerCase())) throw E('PERIOD FOR SYSTEM_TIME names the ROW START column first and the ROW END column second, and both must be GENERATED ALWAYS.');
      if (on && !pk) throw fail("System versioned temporal table '" + full(tbl.v) + "' must have primary key defined.", 13553);
      out = ts.slice(0, open + 1); keep.forEach(function (it, n) { if (n) out.push(COMMA); out = out.concat(it); }); out.push(SHUT);
      this.query(out);
      cols = this.db.exec('PRAGMA main.table_info(' + qn(tbl.v) + ')')[0].values.map(function (r) { return r[1]; });
      this.temporals = this.temporals || {};
      var tm = { table: tbl.v, hist: hist || 'MSSQL_TemporalHistoryFor_' + (901578250 + Object.keys(this.temporals).length * 16), start: start.name, end: stop.name, p: start.p, cols: cols, on: false };
      this.temporals[tbl.v.toLowerCase()] = tm;
      if (on) this.version(tm, true);
    };
    Machine.prototype.version = function (tm, on) {           // switches the copying into history on or off
      var t = qn(tm.table), cols = tm.cols, hist = this.db.exec('PRAGMA main.table_info(' + qn(tm.hist) + ')');
      var old = cols.map(function (c) { return c === tm.end ? '__ttime(' + tm.p + ')' : 'OLD.' + qn(c); }).join(', ');
      ['u', 'd'].forEach(function (x) { this.db.run('DROP TRIGGER IF EXISTS ' + qn('__tv' + x + '_' + tm.table.toLowerCase())); }, this);
      if (on && !hist.length) this.db.run('CREATE TABLE ' + qn(tm.hist) + ' (' + cols.map(function (c) { return qn(c); }).join(', ') + ')');
      this.db.run('CREATE TRIGGER ' + qn('__tvu_' + tm.table.toLowerCase()) + ' AFTER UPDATE ON main.' + t + ' BEGIN ' + (on ? 'INSERT INTO ' + qn(tm.hist) + ' (' + cols.map(qn).join(', ') + ') VALUES (' + old + '); ' : '') +
        'UPDATE ' + t + ' SET ' + qn(tm.start) + ' = __ttime(' + tm.p + ') WHERE rowid = NEW.rowid; END');
      if (on) this.db.run('CREATE TRIGGER ' + qn('__tvd_' + tm.table.toLowerCase()) + ' AFTER DELETE ON main.' + t + ' BEGIN INSERT INTO ' + qn(tm.hist) + ' (' + cols.map(qn).join(', ') + ') VALUES (' + old + '); END');
      tm.on = on;
    };
    Machine.prototype.versioning = function (ts) {           // ALTER TABLE t SET (SYSTEM_VERSIONING = OFF | ON (HISTORY_TABLE = …))
      var k = 2, tm, on, q, h;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      tm = ts[k] && this.temporals && this.temporals[String(ts[k].v).toLowerCase()];
      for (q = k; q < ts.length && ts[q].u !== 'SYSTEM_VERSIONING'; q++);
      on = !!(ts[q + 2] && ts[q + 2].u === 'ON');
      if (!tm) { if (on) throw fail('Cannot set SYSTEM_VERSIONING to ON when SYSTEM_TIME period is not defined.', 13510); return; }
      for (; q < ts.length; q++) if (ts[q].u === 'HISTORY_TABLE') { h = q + 2; if (isDbo(ts[h]) && isOp(ts[h + 1], '.')) h += 2; if (ts[h]) tm.hist = ts[h].v; }
      this.version(tm, on);
    };
    Machine.prototype.guardTemporal = function (ts, u) {       // what SQL Server refuses to do to a temporal table, or to its history
      var a = ts.filter(function (x, k) { return !(isDbo(x) && isOp(ts[k + 1], '.')) && !(isOp(x, '.') && isDbo(ts[k - 1])); }), k = 1, name, tm = null, hist = null, low, self = this;
      if (u === 'DROP' && a[1] && a[1].u === 'TABLE') { k = 2; if (a[k] && a[k].u === 'IF') k += 2; }
      else if (u === 'INSERT' || u === 'DELETE') { if (a[1] && (a[1].u === 'INTO' || a[1].u === 'FROM')) k = 2; }
      else if (u !== 'UPDATE') return;
      name = a[k]; if (!name || name.t !== 'id') return;
      low = String(name.v).toLowerCase();
      Object.keys(this.temporals).forEach(function (x) { var t = self.temporals[x]; if (!t.on) return; if (x === low) tm = t; if (t.hist.toLowerCase() === low) hist = t; });
      if (u === 'DROP' && !tm && !hist && this.temporals[low]) delete this.temporals[low];          // versioning was switched off first, as it has to be
      if (u === 'DROP' && (tm || hist)) throw fail("Drop table operation failed on table '" + full(name.v) + "' because it is not a supported operation on system-versioned temporal tables.", 13552);
      if (hist) throw fail(u === 'INSERT' ? "Cannot insert rows in a temporal history table '" + full(name.v) + "'." : u === 'UPDATE' ? "Cannot update rows in a temporal history table '" + full(name.v) + "'." : "Cannot delete rows from a temporal history table '" + full(name.v) + "'.", u === 'INSERT' ? 13559 : u === 'UPDATE' ? 13561 : 13560);
      if (!tm) return;
      var mine = function (x) { return x && x.t === 'id' && (same(x, { v: tm.start }) || same(x, { v: tm.end })); };
      if (u === 'UPDATE') {
        var set = topLevel(a, 'SET'), d = 0, q;
        for (q = set + 1; set > 0 && q < a.length; q++) { if (isOp(a[q], '(')) d++; else if (isOp(a[q], ')')) d--; else if (d === 0 && /^(FROM|WHERE|OUTPUT)$/.test(a[q].u || '')) break; else if (d === 0 && mine(a[q]) && (isOp(a[q + 1], '=') || /^[-+*\/]=$/.test(a[q + 1] && a[q + 1].v || '')) && (q === set + 1 || isOp(a[q - 1], ',') || isOp(a[q - 1], '.'))) throw fail("Cannot update GENERATED ALWAYS columns in table '" + full(tm.table) + "'.", 13537); }
      }
      if (u === 'INSERT') {
        if (isOp(a[k + 1], '(')) { if (a.slice(k + 2, close(a, k + 1)).some(mine)) throw fail("Cannot insert an explicit value into a GENERATED ALWAYS column in table '" + full(tm.table) + "'. Use INSERT with a column list to exclude the GENERATED ALWAYS column, or insert a DEFAULT into GENERATED ALWAYS column.", 13536); }
        else if (a[k + 1] && a[k + 1].u === 'VALUES' && isOp(a[k + 2], '(')) {
          /* With no column list, every column needs a value, and DEFAULT is the only one a period column takes. The engine has no DEFAULT
             in VALUES, so the statement is written again with a column list that leaves the period columns out. */
          var q = k + 1, rows = [], c2, keep2 = [], cl = [], out = a.slice(0, k + 1);
          while (a[q] && (a[q].u === 'VALUES' || isOp(a[q], ',')) && isOp(a[q + 1], '(')) { c2 = close(a, q + 1); rows.push(split(a.slice(q + 2, c2))); q = c2 + 1; }
          rows.forEach(function (r) {
            if (r.length !== tm.cols.length) throw fail('Column name or number of supplied values does not match table definition.', 213);
            tm.cols.forEach(function (c, n) { if ((c === tm.start || c === tm.end) && !(r[n].length === 1 && r[n][0].u === 'DEFAULT')) throw fail("Cannot insert an explicit value into a GENERATED ALWAYS column in table '" + full(tm.table) + "'. Use INSERT with a column list to exclude the GENERATED ALWAYS column, or insert a DEFAULT into GENERATED ALWAYS column.", 13536); });
          });
          tm.cols.forEach(function (c, n) { if (c !== tm.start && c !== tm.end) { keep2.push(n); if (cl.length) cl.push(COMMA); cl.push({ t: 'id', v: c, raw: qn(c) }); } });
          out = out.concat([OPEN], cl, [SHUT, RAW('VALUES')]);
          rows.forEach(function (r, m) { if (m) out.push(COMMA); out.push(OPEN); keep2.forEach(function (n, j) { if (j) out.push(COMMA); out = out.concat(r[n]); }); out.push(SHUT); });
          return out.concat(a.slice(q));
        }
      }
    };
        /* Functions. A scalar function becomes one of the engine's own functions, which runs its T-SQL body when a query calls it. An inline
       table-valued function is kept as its query, and put in place, with its arguments, wherever it's used in a FROM. */
    Machine.prototype.addFunc = function (node) {
      var self = this;
      this.funcs = this.funcs || {};
      this.funcs[node.name] = node;
      if (node.table) return;
      var udf = function () {
        var args = Array.prototype.slice.call(arguments), k = self.scope, scope = { vars: {}, types: {} }, out = null;
        if (args.length > node.params.length) throw new Error('Procedure or function ' + node.name + ' has too many arguments specified.');
        if (++self.depth > 32) throw new Error('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
        self.scope = scope;
        try {
          node.params.forEach(function (pp, n2) { scope.types[pp.name] = pp.type; scope.vars[pp.name] = n2 < args.length ? coerce(pp.type, args[n2]) : pp.def ? coerce(pp.type, self.value(pp.def)) : null; });
          try { self.run(node.body); throw new Error('The last statement included within a function must be a return statement.'); }
          catch (e) { if (e && e.signal === 'return') out = coerce(node.ret, e.value); else throw e instanceof Oops ? new Error(e.tsql) : e; }
        } finally { self.scope = k; self.depth--; }
        return out === undefined ? null : out;
      };
      Object.defineProperty(udf, 'length', { value: node.params.length });      // the engine takes the number of arguments from the function's length
      this.db.create_function(node.name, udf);
    };
    Machine.prototype.dynamic = function (sqlText, defs, vals) {       // dynamic SQL runs in a scope of its own, with only its parameters
      var k = this.scope, scope = { vars: {}, types: {} }, tree, i;
      if (sqlText === null || sqlText === undefined) return;
      defs.forEach(function (d2) { scope.types[d2.name] = d2.type; scope.vars[d2.name] = Object.prototype.hasOwnProperty.call(vals, d2.name) ? coerce(d2.type, vals[d2.name]) : null; });
      if (++this.depth > 32) throw E('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
      this.scope = scope;
      try { tree = parse(toks(String(sqlText))); for (i = 0; i < tree.length; i++) { try { this.run(tree[i]); } catch (e) { if (e && e.signal === 'return') break; throw e; } } }
      finally { this.scope = k; this.depth--; }
    };
        Machine.prototype.truth = function (cond) { return !!this.value([{ t: 'raw', raw: 'CASE WHEN' }].concat(cond, [{ t: 'raw', raw: 'THEN 1 ELSE 0 END' }])); };
    Machine.prototype.run = function (node) {
      var i, n = 0;
      if (!node) return;
      this.tick();
      if (node.k === 'sql') this.sql(node);
      else if (node.k === 'block') { for (i = 0; i < node.body.length; i++) this.run(node.body[i]); }
      else if (node.k === 'if') { if (this.truth(node.cond)) this.run(node.then); else if (node.els) this.run(node.els); }
      else if (node.k === 'while') {
        while (this.truth(node.cond)) {
          if (++n > 2000) throw E('STOPPED');
          try { this.run(node.body); } catch (e) { if (e && e.signal === 'break') break; if (!(e && e.signal === 'continue')) throw e; }
        }
      }
      else if (node.k === 'proc') this.procs[node.name] = node;
      else if (node.k === 'trigger') this.addTrigger(node);
      else if (node.k === 'func') this.addFunc(node);
      else if (node.k === 'try') {
        try { for (i = 0; i < node.body.length; i++) this.run(node.body[i]); }
        catch (e) {
          if (e && e.signal) throw e;
          this.error = e instanceof Oops ? e.tsql : mssql(String((e && e.message) || e), this);
          if (this.error === 'STOPPED') throw e;
          this.errnum = e && e.num ? e.num : errNumber(this.error);
          /* Inside TRY, an error dooms an open transaction (XACT_STATE() = -1) when XACT_ABORT is ON, or when it would have ended the
             batch anyway (a failed conversion, or an error inside a trigger). Otherwise only the statement that failed is undone. */
          if (this.tran > 0 && (this.xabort || (e && e.fromTrigger) || /^(245|8114)$/.test(String(this.errnum)))) this.doomed = true;
          for (i = 0; i < node.handler.length; i++) this.run(node.handler[i]);
        }
      }
    };
    /* The table that an INSERT, UPDATE, DELETE or MERGE changes, for the words of a broken rule. UPDATE g … FROM games g changes games. */
    function targetOf(ts) {
      var u = ts[0] && ts[0].u, k = 1, name, from, j;
      if (u === 'INSERT' || u === 'MERGE') { if (ts[k] && ts[k].u === 'INTO') k++; }
      else if (u === 'DELETE') { if (ts[k] && ts[k].u === 'FROM') k++; }
      else if (u !== 'UPDATE') return null;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      name = ts[k]; if (!name || name.t !== 'id') return null;
      from = (u === 'UPDATE' || u === 'DELETE') ? topLevel(ts, 'FROM', k + 1) : -1;
      if (from > 0) for (j = from + 1; j < ts.length - 1; j++) if (ts[j].t === 'id' && !isDbo(ts[j]) && (same(ts[j + 1], name) || (ts[j + 1].u === 'AS' && same(ts[j + 2], name)))) return ts[j].v;
      return name.v;
    }
    /* SQL Server's names for rules that weren't given one: CK__orders__qty__3B75D760. The hex part is SQL Server's own number for the
       rule; here it's worked out from the names, so that it stays the same from one run to the next. */
    var hexOf = function (s, n) { var h = 2166136261, out = '', i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } while (out.length < n) { out += ('0000000' + h.toString(16)).slice(-8); h = Math.imul(h ^ 0x9e3779b9, 16777619) >>> 0; } return out.slice(0, n).toUpperCase(); };
    var sysName = function (kind, table, col) { var t = String(table).replace(/^#+/, ''), wide = kind === 'PK' || kind === 'UQ'; return kind + '__' + t.slice(0, wide ? 8 : 9) + '__' + (col && !wide ? String(col).slice(0, 5) + '__' : '') + hexOf(kind + table + (col || ''), wide ? 16 : 8); };
    function ddlItems(sql) {                              // the column definitions and table rules of a CREATE TABLE's text
      var a = sql.indexOf('('), b = sql.lastIndexOf(')'), out = [], d = 0, cur = '', q = null, i, c, body;
      if (a < 0 || b < a) return out;
      body = sql.slice(a + 1, b);
      for (i = 0; i < body.length; i++) {
        c = body.charAt(i);
        if (q) { cur += c; if (c === q) q = null; continue; }
        if (c === "'" || c === '"' || c === '[') { q = c === '[' ? ']' : c; cur += c; continue; }
        if (c === '(') d++; else if (c === ')') d--;
        if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
      }
      if (cur.trim()) out.push(cur.trim());
      return out;
    }
    var colOf = function (item) { return /^(CONSTRAINT|CHECK|PRIMARY|UNIQUE|FOREIGN)\b/i.test(item) ? null : ((/^["\[\x60]?([^"\]\x60\s]+)/.exec(item) || [])[1] || null); };
    var squash = function (x) { return String(x).replace(/\s+/g, '').toLowerCase(); };
    Machine.prototype.rowsOf = function (sql, params) { var st, out = []; try { st = this.db.prepare(sql); if (params) st.bind(params); while (st.step()) out.push(st.get()); } catch (e) { } finally { if (st) st.free(); } return out; };
    Machine.prototype.ddl = function (name) { var r = this.rowsOf("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ? COLLATE NOCASE UNION ALL SELECT sql FROM sqlite_temp_master WHERE type = 'table' AND name = ? COLLATE NOCASE", [name, name]); return r.length ? String(r[0][0] || '') : ''; };
    Machine.prototype.tableNames = function () { return this.rowsOf("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%' UNION ALL SELECT name FROM sqlite_temp_master WHERE type = 'table'").map(function (r) { return r[0]; }); };
    Machine.prototype.tableName = function (name) { var all = this.tableNames(), i; for (i = 0; i < all.length; i++) if (String(all[i]).toLowerCase() === String(name).toLowerCase()) return all[i]; return name; };
    Machine.prototype.fks = function (name) { return this.rowsOf('PRAGMA foreign_key_list("' + String(name).replace(/"/g, '""') + '")'); };    // [id, seq, table, from, to, …]
    Machine.prototype.pkCols = function (name) { return this.rowsOf('PRAGMA table_info("' + String(name).replace(/"/g, '""') + '")').filter(function (r) { return r[5] > 0; }).sort(function (x, y) { return x[5] - y[5]; }).map(function (r) { return r[1]; }); };
    /* The duplicate key in an INSERT … VALUES, when it can be read straight off the statement: the first row whose key is already in the
       table, or repeats a row before it. SQL Server shows it in brackets. */
    Machine.prototype.dupValue = function (table, cols) {
      var ts = this.stmt || [], k = topLevel(ts, 'VALUES'), names, idx, rows = [], seen = {}, i, e, vals, key, self = this, open = -1;
      if (!ts[0] || ts[0].u !== 'INSERT' || k < 0) return null;
      for (i = 1; i < k; i++) if (isOp(ts[i], '(')) { open = i; break; }
      names = open > 0 ? split(ts.slice(open + 1, close(ts, open))).map(function (c) { return String(c[0] && c[0].v).toLowerCase(); }) : this.rowsOf('PRAGMA table_info("' + String(table).replace(/"/g, '""') + '")').map(function (r) { return String(r[1]).toLowerCase(); });
      idx = cols.map(function (c) { return names.indexOf(String(c).toLowerCase()); });
      if (idx.some(function (x) { return x < 0; })) return null;
      for (i = k + 1; i < ts.length; i++) if (isOp(ts[i], '(')) { e = close(ts, i); rows.push(split(ts.slice(i + 1, e))); i = e; }
      for (i = 0; i < rows.length; i++) {
        vals = idx.map(function (x) { var t = rows[i][x]; return t && t.length === 1 && (t[0].t === 'num' || t[0].t === 'str') ? (t[0].t === 'num' ? Number(t[0].v) : t[0].v) : undefined; });
        if (vals.some(function (v) { return v === undefined; })) return null;
        key = JSON.stringify(vals);
        if (seen[key] || self.rowsOf('SELECT 1 FROM "' + String(table).replace(/"/g, '""') + '" WHERE ' + cols.map(function (c) { return '"' + c + '" = ?'; }).join(' AND ') + ' LIMIT 1', vals).length) return vals.join(', ');
        seen[key] = 1;
      }
      return null;
    };
    /* SQL Server's words for a broken rule, as ERROR_MESSAGE() gives them: the rule's name, then the database, table and column. */
    Machine.prototype.conflict = function (m) {
      var self = this, verb = this.doing === 'UPDATE' || this.doing === 'DELETE' || this.doing === 'MERGE' ? this.doing : 'INSERT', x, place, cands, i, t, items, item, name, col, f, p, pcol;
      place = function (tbl, c) { return 'The conflict occurred in database "' + DBNAME + '", table "dbo.' + tbl + '"' + (c ? ", column '" + c + "'" : '') + '.'; };
      cands = (this.target ? [this.tableName(this.target)] : []).concat(this.tableNames());
      if ((x = /CHECK constraint failed: (.+)$/.exec(m))) {
        for (i = 0; i < cands.length; i++) {
          t = cands[i]; items = ddlItems(this.ddl(t));
          item = items.filter(function (it) { return new RegExp('CONSTRAINT\\s+["\\[]?' + x[1].replace(/\W/g, '\\$&') + '\\b', 'i').test(it); })[0];
          if (item) { name = x[1]; break; }
          item = items.filter(function (it) { return squash(it).indexOf('check(' + squash(x[1]) + ')') >= 0; })[0];
          if (item) { name = (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1] || sysName('CK', t, colOf(item)); break; }
        }
        if (!item) return 'The ' + verb + ' statement conflicted with a CHECK constraint.';
        return 'The ' + verb + ' statement conflicted with the CHECK constraint "' + name + '". ' + place(t, colOf(item));
      }
      if (/FOREIGN KEY constraint failed/.test(m)) {
        t = cands[0];
        if (t && verb !== 'DELETE' && (f = this.fks(t)).length) {            // the changed row points at nothing
          f = f[0]; p = this.tableName(f[2]); pcol = f[4] || this.pkCols(p)[0] || 'id';
          item = ddlItems(this.ddl(t)).filter(function (it) { return squash(it).indexOf('references') >= 0 && (squash(colOf(it) || '') === squash(f[3]) || squash(it).indexOf('foreignkey(' + squash(f[3]) + ')') >= 0); })[0];
          name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName('FK', t, f[3]);
          return 'The ' + verb + ' statement conflicted with the FOREIGN KEY constraint "' + name + '". ' + place(p, pcol);
        }
        if (t) for (i = 0; i < cands.length; i++) {                           // other rows still point at the changed or deleted one
          f = this.fks(cands[i]).filter(function (r) { return String(r[2]).toLowerCase() === String(t).toLowerCase(); })[0];
          if (!f) continue;
          item = ddlItems(this.ddl(cands[i])).filter(function (it) { return squash(it).indexOf('references') >= 0 && (squash(colOf(it) || '') === squash(f[3]) || squash(it).indexOf('foreignkey(' + squash(f[3]) + ')') >= 0); })[0];
          name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName('FK', cands[i], f[3]);
          return 'The ' + verb + ' statement conflicted with the REFERENCE constraint "' + name + '". ' + place(cands[i], f[3]);
        }
        return 'The ' + verb + ' statement conflicted with a ' + (verb === 'DELETE' ? 'REFERENCE' : 'FOREIGN KEY') + ' constraint.';
      }
      if ((x = /UNIQUE constraint failed: (.+)$/.exec(m))) {
        var pairs = x[1].split(/,\s*/).map(function (q) { return q.split('.'); }), cols = pairs.map(function (q) { return q[q.length - 1]; }), key = squash(cols.join(','));
        t = this.tableName(pairs[0].length > 1 ? pairs[0][0] : cands[0]);
        var kind = squash(this.pkCols(t).join(',')) === key ? 'PRIMARY KEY' : 'UNIQUE KEY', idx = null, val = this.dupValue(t, cols);
        this.rowsOf('PRAGMA index_list("' + String(t).replace(/"/g, '""') + '")').forEach(function (r) {     // [seq, name, unique, origin, partial]
          if (!r[2] || idx) return;
          if (squash(self.rowsOf('PRAGMA index_info("' + String(r[1]).replace(/"/g, '""') + '")').map(function (c) { return c[2]; }).join(',')) === key) idx = r;
        });
        if (idx && idx[3] === 'c') return "Cannot insert duplicate key row in object 'dbo." + t + "' with unique index '" + idx[1] + "'." + (val !== null ? ' The duplicate key value is (' + val + ').' : '');
        if (idx && idx[3] === 'pk') kind = 'PRIMARY KEY';
        item = ddlItems(this.ddl(t)).filter(function (it) { return /\bCONSTRAINT\b/i.test(it) && new RegExp(kind === 'PRIMARY KEY' ? 'PRIMARY\\s+KEY' : 'UNIQUE', 'i').test(it) && (squash(colOf(it) || '') === key || squash(it).indexOf('(' + key + ')') >= 0); })[0];
        name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName(kind === 'PRIMARY KEY' ? 'PK' : 'UQ', t);
        return 'Violation of ' + kind + " constraint '" + name + "'. Cannot insert duplicate key in object 'dbo." + t + "'." + (val !== null ? ' The duplicate key value is (' + val + ').' : '');
      }
      if ((x = /NOT NULL constraint failed: (\S+)\.(\w+)/.exec(m))) return "Cannot insert the value NULL into column '" + x[2] + "', table '" + DBNAME + '.dbo.' + this.tableName(x[1]) + "'; column does not allow nulls. " + (verb === 'UPDATE' ? 'UPDATE' : 'INSERT') + ' fails.';
      return m;
    };
    var join = function (parts) { return parts.map(function (p, i) { return (i && (p.table || parts[i - 1].table) ? '\n' : '') + (p.table || p.text); }).join(''); };
    /* The engine's wording for common failures, put the way SQL Server would say it (for ERROR_MESSAGE). */
    var mssql = function (m, mach) {
      var x;
      if (RULES.test(m.replace(/^\w+:\s*/, ''))) return mach ? mach.conflict(m) : m;
      if ((x = /no such table: (\S+)/.exec(m))) return "Invalid object name '" + x[1] + "'.";
      if ((x = /no such column: (.+)$/.exec(m))) return "Invalid column name '" + x[1] + "'.";
      return m;
    };
    var RULES = /^(UNIQUE|NOT NULL|CHECK|FOREIGN KEY) constraint failed/;
    /* ERROR_NUMBER() for an error that wasn't thrown with a number of its own: SQL Server's numbers for the common ones */
    var errNumber = function (msg) {
      var nums = [[/duplicate key row/, 2601], [/duplicate key/, 2627], [/does not allow nulls/, 515], [/Invalid object name/, 208], [/Invalid column name/, 207], [/CHECK constraint|FOREIGN KEY|REFERENCE constraint/, 547], [/Divide by zero/i, 8134], [/date and\/or time/, 241], [/Conversion failed/, 245], [/maximum recursion/, 530]], i;
      for (i = 0; i < nums.length; i++) if (nums[i][0].test(msg || '')) return nums[i][1];
      return 50000;
    };
    /* opts: setup (engine SQL that builds the starting tables), onOut(text). Resolves to { out, screen, err, parts }. */
    function run(code, opts) {
      opts = opts || {};
      return sqlReady().then(function (SQL) {
        if (!SQL) return { out: '', screen: '', err: 'ENGINE', line: null, steps: [], parts: [] };
        var m = null, err = null, tree, i, screen;
        try {
          m = new Machine(SQL, opts);
          tree = parse(toks(String(code)));
          for (i = 0; i < tree.length; i++) {
            var nd = tree[i], isView = function (x) { return !!x && x.k === 'sql' && (x.kind === 'CREATE' || x.kind === 'ALTER') && x.toks.slice(1, 4).some(function (t) { return t.u === 'VIEW'; }); }, isGo = function (x) { return !x || (x.k === 'sql' && x.kind === 'GO'); };
            if (isView(nd) && !(isGo(tree[i - 1]) && isGo(tree[i + 1]))) throw E("'CREATE VIEW' must be the only statement in the batch.");
            if ((nd.k === 'trigger' || nd.k === 'func') && !isGo(tree[i - 1])) throw E("'CREATE " + (nd.k === 'trigger' ? 'TRIGGER' : 'FUNCTION') + "' must be the first statement in a query batch.");
            m.run(nd);
          }
          m.endBatch();
        } catch (e) {
          err = e instanceof Oops ? 'TSql: ' + e.tsql : e && e.signal ? null : RULES.test(String((e && e.message) || e)) ? 'TSql: ' + mssql(String(e.message), m) : 'SqlError: ' + ((e && e.message) || e);
        }
        var parts = m ? m.parts : [];
        try { if (m) m.db.close(); } catch (e2) { }
        if (m && m.tran > 0 && !err) parts.push({ text: '(A transaction is still open. Nothing in it is kept until COMMIT.)\n' });
        screen = join(parts);
        if (!err && !parts.length) screen = 'Commands completed successfully.\n';
        if (opts.onOut && screen) opts.onOut(screen);
        return { out: join(parts), screen: screen, err: err, line: null, steps: [], parts: parts };
      });
    }
    /* Judges an answer against what the model answer shows. step.verify is a query run after both, when the task changes data. */
    function check(step, code, runFn) {
      var src = stripComments(code, 'sql'), i;
      var canon = function (parts) {
        return parts.map(function (p) {
          var rows = (p.table || p.text).toLowerCase().split('\n').map(function (l) { return l.replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim(); }).filter(function (l) { return l !== ''; });
          return (p.table && step.unordered ? [rows[0]].concat(rows.slice(1).sort()) : rows).join('\n');
        }).join('\n\n');
      };
      var tail = step.verify ? '\n;\n' + step.verify : '';
      return Promise.all([runFn(code + tail), runFn(step.sol + tail)]).then(function (pair) {
        var got = pair[0], want = pair[1], g, w;
        if (got.err) return { ok: false, kind: 'err', res: got };
        g = step.verify || step.last ? got.parts.slice(-1) : got.parts; w = step.verify || step.last ? want.parts.slice(-1) : want.parts;      // step.last: only the final result counts, as in a build whose earlier stages still print
        if (canon(g) !== canon(w)) return { ok: false, kind: g.length ? 'out' : 'empty', res: got, got: norm(join(g)), want: norm(join(w)) };
        for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
        for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
        return { ok: true };
      });
    }
    var TIPS = [
      [/near 'LIMIT'|not a recognized built-in function name/, function (m, s2, more) { return more || s2; }],
      [/maximum recursion (\d+) has been exhausted/, function (m) { return 'The recursive query went more than ' + m[1] + ' levels deep. If the data has a loop, the second half never runs out of rows: stop it with a test on the level. If the depth is real, raise the limit with `OPTION (MAXRECURSION n)` at the end of the statement.'; }],
      [/Types don't match between the anchor and the recursive part/, function () { return 'Both halves of a recursive query must give exactly the same type, length and all. `CAST` the column to the same type in both halves, such as `CAST(… AS VARCHAR(200))`.'; }],
      [/does not contain a top-level UNION ALL/, function () { return 'The two halves of a recursive query are joined with `UNION ALL`, never `UNION`.'; }],
      [/not allowed in the recursive part/, function (m, s) { return 'The recursive half of the query can only use inner joins, with no grouping, `DISTINCT` or `TOP`. Do that work in the query that reads the CTE instead.'; }],
      [/No column name was specified for column/, function () { return 'Every column of a CTE needs a name. Give the calculated ones an alias with `AS`.'; }],
      [/cannot be committed and cannot support operations/, function () { return 'An error has doomed the transaction: `XACT_STATE()` is -1, so it can only be rolled back. In `CATCH`, roll back first, before writing anything.'; }],
      [/cannot be rolled back to a savepoint/, function () { return 'A doomed transaction can’t go back to a savepoint. Roll back the whole transaction with `ROLLBACK`.'; }],
      [/No transaction or savepoint of that name/, function () { return 'A `ROLLBACK TRANSACTION` name has to be a savepoint made with `SAVE TRANSACTION`, or the name of the outermost transaction. Check the spelling, capitals included.'; }],
      [/SAVE TRANSACTION when there is no active transaction/, function () { return 'A savepoint marks a place inside a transaction, so `BEGIN TRANSACTION` has to come first.'; }],
      [/Transaction count after EXECUTE/, function () { return 'The procedure ended with a different number of open transactions than it started with. A procedure that rolls back its caller’s transaction, or leaves one open, upsets the caller.'; }],
      [/Uncommittable transaction is detected/, function () { return 'A doomed transaction reached the end of its batch, so SQL Server rolled it back. In `CATCH`, test `XACT_STATE()` and roll back yourself.'; }],
      [/GENERATED ALWAYS column/, function () { return 'SQL Server fills in the period columns itself. Name the other columns in the `INSERT` or `UPDATE`, and leave those two out.'; }],
      [/temporal history table/, function () { return 'The history belongs to SQL Server while versioning is on. Change the main table, and the history follows by itself.'; }],
      [/not a supported operation on system-versioned/, function () { return 'Switch versioning off first: `ALTER TABLE … SET (SYSTEM_VERSIONING = OFF);`, then drop the table and its history.'; }],
      [/RANGE is only supported with UNBOUNDED/, function () { return 'For a number of rows before or after, use `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`. `RANGE` only goes to `UNBOUNDED` or `CURRENT ROW`.'; }],
      [/Must declare the scalar variable "(@\w+)"/, function (m) { return 'The variable `' + m[1] + '` is used before it’s declared. Add `DECLARE ' + m[1] + '` with a type, above this line.'; }],
      [/must be the first statement in a query batch/, function () { return 'Put `GO` on a line of its own just above it. Everything after it, up to the next `GO`, becomes part of it, so put a `GO` after it as well.'; }],
      [/A function of your own is called with its schema/, function () { return 'Put `dbo.` in front of the function’s name where you call it. SQL Server only looks among your own functions when the name has its schema.'; }],
      [/ORDER BY clause is invalid in views, inline functions/, function () { return 'A stored query can’t promise an order. Take the `ORDER BY` out of the function or view, and put it on the `SELECT` that uses it.'; }],
      [/must be the only statement in the batch/, function () { return 'A view needs a batch to itself. Put `GO` on a line of its own after the view, and before it too if anything comes first.'; }],
      [/has no corresponding BEGIN TRANSACTION/, function () { return 'There’s no open transaction to finish. Each `COMMIT` or `ROLLBACK` needs a `BEGIN TRANSACTION` before it. In a `CATCH` block, test first: `IF @@TRANCOUNT > 0 ROLLBACK;`.'; }],
      [/OUTPUT needs a variable|not declared as an OUTPUT parameter/, function () { return 'A value comes back through a parameter only when both sides say `OUTPUT`: in the procedure’s parameter list, and after the variable in the `EXEC`.'; }],
      [/Could not find stored procedure '(\w+)'/, function (m) { return 'There’s no procedure called `' + m[1] + '`. Check the spelling, and that the `CREATE PROCEDURE` comes first.'; }],
      [/expects parameter '(@\w+)'/, function (m) { return 'The procedure needs a value for `' + m[1] + '`. Pass one after the procedure’s name.'; }],
      [/too many arguments/, function () { return 'More values were passed than the procedure has parameters.'; }],
      [/is not a parameter for procedure/, function () { return 'That name isn’t one of the procedure’s parameters. Check it against the `CREATE PROCEDURE` line.'; }],
      [/Every BEGIN needs an END|no BEGIN for it to close/, function () { return 'The `BEGIN` and `END` words don’t pair up. Count them: each `BEGIN` needs one `END`.'; }],
      [/has to follow an IF/, function () { return 'An `ELSE` only makes sense straight after the `IF` it belongs to.'; }],
      [/needs a condition|nothing to do after|nothing to repeat/, function () { return 'Something is missing after `IF` or `WHILE`: first the test, and then the statement to run.'; }],
      [/CHECK constraint/, function () { return 'A rule on the table turned the value away. The message names the rule, and the column it guards: find its `CHECK` in the `CREATE TABLE`, and change the value so that it passes.'; }],
      [/FOREIGN KEY constraint/, function () { return 'The row points at something that isn’t there. Add the row it refers to first, or use an id that exists.'; }],
      [/REFERENCE constraint/, function () { return 'Other rows still refer to this one, so it can’t go. Remove or move those rows first, or declare the key with `ON DELETE CASCADE`.'; }],
      [/duplicate key/, function () { return 'A row with that key is already there. A primary key, and any column marked `UNIQUE`, can hold each value once.'; }],
      [/does not allow nulls/, function () { return 'That column must be given a value. Add it to the `INSERT`, or give the column a `DEFAULT`.'; }],
      [/Unclosed quotation mark/, function () { return 'A piece of text is missing its closing single quote.'; }],
      [/bracket is never closed|closing bracket/, function () { return 'A bracket is opened and never closed.'; }],
      [/Conversion failed|Error converting/, function () { return 'A piece of text is being put where a number is expected. Check the variable’s type and the value going into it.'; }],
      [/isn’t available on this practice server|aren’t available on this practice server/, function (m, s) { return s; }],
      [/not a recognized datepart/, function () { return 'The first part of a date function names a unit, such as `day`, `month` or `year`, with no quotes.'; }],
      [/requires \d+ argument/, function (m, s) { return s + ' Check what’s between its brackets.'; }],
      [/has to come before its body/, function () { return 'After the procedure’s name and parameters comes the word `AS`, and then its body.'; }],
      [/needs a type/, function (m, s) { return s; }],
      [/needs an equals sign|variable’s name starts with @/, function (m, s) { return s; }],
      [/STOPPED/, function () { return 'The script ran for too long and was stopped. Check that the `WHILE` loop changes something that makes its test false in the end.'; }]
    ];
    function friendly(err, code) {
      var m = String(err), body = m.replace(/^TSql:\s*/, '').replace(/^SqlError:\s*/, ''), i, x, f;
      if (/^Incorrect syntax near/.test(body) && /\bwith\s+recursive\b/i.test(stripComments(String(code || ''), 'sql'))) return { name: 'SQL Server', line: null, detail: body, tip: 'SQL Server has no word `RECURSIVE`. A CTE that names itself is recursive already: write `WITH org AS (`.' };
      var more = TIPFOR[body] || '', whole = more ? body + ' ' + more : body;     // an explanation kept aside from SQL Server's words
      for (i = 0; i < TIPS.length; i++) if ((x = TIPS[i][0].exec(whole))) return { name: 'SQL Server', line: null, detail: body === 'STOPPED' ? 'Stopped' : body, tip: TIPS[i][1](x, body, more) };
      if (more) return { name: 'SQL Server', line: null, detail: body, tip: more };
      if (/^TSql:/.test(m)) return { name: 'SQL Server', line: null, detail: body, tip: 'Check the statement against the examples in this lesson.' };
      f = friendlySql(m);
      if (/near "(LIMIT|limit)"/.test(m)) f.tip = 'Check the `TOP` or `OFFSET` part of the query.';
      return f;
    }
    return { run: run, check: check, friendly: friendly, xlate: function (sql) { return xlate(toks(sql), { rowcount: 0 }); } };
  })();

