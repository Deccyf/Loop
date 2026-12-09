  /* ── Excel formulas: a small evaluator, so the spreadsheet lessons run for real ──
     Values are numbers, text, true/false, null for a blank cell, an Err such as #DIV/0!, or a Range (rows of values). */
  var XL = (function () {
    function Err(code) { this.code = code; }
    function Range(rows) { this.rows = rows; }
    function Syntax(msg) { this.syntax = msg; }
    function Fn(params, body, scope, builtin) { this.params = params; this.body = body; this.scope = scope; this.builtin = builtin; }      // a LAMBDA, or a function such as SUM passed by name
    var isErr = function (v) { return v instanceof Err; };
    var colNum = function (s) { var n = 0, i; s = s.toUpperCase(); for (i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n; };
    var colName = function (n) { var s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
    var splitRef = function (ref) { var m = /^\$?([A-Za-z]{1,2})\$?(\d{1,4})$/.exec(String(ref).trim()); return m ? { col: colNum(m[1]), row: +m[2] } : null; };
    var tidy = function (src) { return String(src).replace(/[\u201C\u201D\u201E\u2033]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u00A0/g, ' '); };

    function tokens(src) {
      var out = [], i = 0, m, rest, t;
      while (i < src.length) {
        rest = src.slice(i); t = null;
        if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
        if ((m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(rest))) t = { t: 'num', v: parseFloat(m[0]) };
        else if ((m = /^"((?:[^"]|"")*)"/.exec(rest))) t = { t: 'str', v: m[1].replace(/""/g, '"') };
        else if ((m = /^(\$?)([A-Za-z]{1,2})(\$?)(\d{1,4})(?![A-Za-z0-9_.(])/.exec(rest))) t = { t: 'ref', ac: !!m[1], col: colNum(m[2]), ar: !!m[3], row: +m[4] };
        else if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) t = { t: 'name', v: m[0].toUpperCase(), raw: m[0] };
        else if ((m = /^(<=|>=|<>|[-+*\/^&=<>(),:%#])/.exec(rest))) t = { t: 'op', v: m[0] };
        else if (rest.charAt(0) === '"') throw new Syntax('A piece of text is missing its closing double quote.');
        else throw new Syntax('Excel can’t read the character ' + rest.charAt(0) + ' in a formula.');
        t.at = i; t.len = m[0].length; out.push(t); i += m[0].length;
      }
      return out;
    }

    function parse(src) {
      var ts = tokens(src), p = 0;
      var take = function (v) { if (ts[p] && ts[p].t === 'op' && ts[p].v === v) { p++; return true; } return false; };
      var isOp = function (re) { return ts[p] && ts[p].t === 'op' && re.test(ts[p].v); };
      var word = function (t) { return t.t === 'num' ? String(t.v) : t.t === 'str' ? 'the text "' + t.v + '"' : t.t === 'ref' ? 'the cell ' + colName(t.col) + t.row : t.t === 'name' ? t.raw : t.v; };
      function cmp() { var a = cat(), o; while (isOp(/^(=|<>|<|>|<=|>=)$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: cat() }; } return a; }
      function cat() { var a = add(); while (take('&')) a = { k: 'bin', op: '&', a: a, b: add() }; return a; }
      function add() { var a = mul(), o; while (isOp(/^[-+]$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: mul() }; } return a; }
      function mul() { var a = pow(), o; while (isOp(/^[*\/]$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: pow() }; } return a; }
      function pow() { var a = unary(); while (take('^')) a = { k: 'bin', op: '^', a: a, b: unary() }; return a; }
      function unary() { if (take('-')) return { k: 'neg', a: unary() }; if (take('+')) return unary(); return post(); }
      function post() { var a = atom(); while (take('%')) a = { k: 'pct', a: a }; return a; }
      function atom() {
        var t = ts[p], u, args, e;
        if (!t) throw new Syntax('The formula stops too soon. Something is missing at the end.');
        if (t.t === 'num') { p++; return { k: 'num', v: t.v }; }
        if (t.t === 'str') { p++; return { k: 'str', v: t.v }; }
        if (t.t === 'ref') {
          p++;
          if (take(':')) { u = ts[p]; if (!u || u.t !== 'ref') throw new Syntax('A range needs a cell on both sides of the colon, like A1:A5.'); p++; return { k: 'range', a: t, b: u }; }
          if (take('#')) return { k: 'spill', r: t };      // E2# : the whole list that the formula in E2 hands back
          return { k: 'ref', r: t };
        }
        if (t.t === 'name') {
          p++;
          if (take('(')) {
            args = [];
            if (!take(')')) {
              do { args.push(isOp(/^[,)]$/) ? { k: 'blank' } : cmp()); } while (take(','));
              if (!take(')')) throw new Syntax(ts[p] ? 'Excel didn’t expect ' + word(ts[p]) + ' there. Is a comma missing between two parts of ' + t.v + '?' : 'A bracket is never closed. Every opening bracket needs a closing one.');
            }
            return tail({ k: 'call', name: t.v, args: args });
          }
          if (t.v === 'TRUE') return { k: 'bool', v: true };
          if (t.v === 'FALSE') return { k: 'bool', v: false };
          return { k: 'name', v: t.raw };
        }
        if (take('(')) { e = cmp(); if (!take(')')) throw new Syntax('A bracket is never closed. Every opening bracket needs a closing one.'); return tail(e); }
        throw new Syntax('Excel didn’t expect ' + word(t) + ' there.');
      }
      function tail(f) {                                   // LAMBDA(x, x*2)(5): a function, then the values to give it
        var args;
        while (take('(')) {
          args = [];
          if (!take(')')) { do { args.push(isOp(/^[,)]$/) ? { k: 'blank' } : cmp()); } while (take(',')); if (!take(')')) throw new Syntax('A bracket is never closed. Every opening bracket needs a closing one.'); }
          f = { k: 'apply', f: f, args: args };
        }
        return f;
      }
      var tree = cmp();
      if (p < ts.length) throw new Syntax(ts[p].t === 'op' && ts[p].v === ')' ? 'There’s a closing bracket with no opening one to match.' : 'Excel didn’t expect ' + word(ts[p]) + ' there. Is a sign or a comma missing before it?');
      return tree;
    }

    /* A date is a count of days with a flag on it, so that it shows as a date and still does sums. */
    function XD(n) { this.n = n; }
    var isD = function (v) { return v instanceof XD; };
    var DAY0 = Date.UTC(1899, 11, 30);
    var serial = function (y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - DAY0) / 86400000); };
    var ymd = function (n) { var t = new Date(DAY0 + Math.floor(n) * 86400000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var dateText = function (n) { var p = ymd(n); return two(p.d) + '/' + two(p.m) + '/' + p.y; };
    var asDate = function (s) { var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s).trim()); return m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 ? new XD(serial(+m[3], +m[2], +m[1])) : null; };
    var wide = function (v) { return v instanceof Range && (v.rows.length > 1 || v.rows[0].length > 1); };
    var numText = function (n) { if (!isFinite(n)) return '#NUM!'; var r = Math.round(n * 1e10) / 1e10; return String(r === 0 ? 0 : r); };
    var show = function (v) { return v === null || v === undefined ? '' : v instanceof Fn ? '#CALC!' : isErr(v) ? v.code : isD(v) ? dateText(v.n) : v === true ? 'TRUE' : v === false ? 'FALSE' : typeof v === 'number' ? numText(v) : v instanceof Range ? show(v.rows[0][0]) : String(v); };
    var toNum = function (v) {
      if (isErr(v)) return v;
      if (v instanceof Range) return v.rows.length === 1 && v.rows[0].length === 1 ? toNum(v.rows[0][0]) : new Err('#VALUE!');
      if (typeof v === 'number') return v;
      if (isD(v)) return v.n;
      if (v === null) return 0;
      if (typeof v === 'boolean') return v ? 1 : 0;
      var s = String(v).trim();
      return s !== '' && /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/i.test(s) ? (/%$/.test(s) ? parseFloat(s) / 100 : parseFloat(s)) : new Err('#VALUE!');
    };
    var toText = function (v) { return v instanceof Range ? toText(v.rows[0][0]) : show(v); };
    var joinText = function (v) { v = v instanceof Range ? v.rows[0][0] : v; return show(isD(v) ? v.n : v); };      // joined to other text, a date shows its day count, as in Excel
    var one = function (v) { return v instanceof Range ? (v.rows.length === 1 && v.rows[0].length === 1 ? v.rows[0][0] : new Err('#VALUE!')) : v; };
    var toBool = function (v) { v = one(v); if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === null) return false; if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; return new Err('#VALUE!'); };
    var kind = function (v) { return v === null ? 0 : typeof v === 'number' || isD(v) ? 1 : typeof v === 'string' ? 2 : 3; };
    var compare = function (a, b) {                       // Excel ordering: numbers, then text, then true/false; text ignores case
      if (isD(a)) a = a.n; if (isD(b)) b = b.n;
      if (a === null && typeof b === 'string') a = ''; if (b === null && typeof a === 'string') b = '';
      if (a === null && typeof b === 'number') a = 0; if (b === null && typeof a === 'number') b = 0;
      if (a === null && typeof b === 'boolean') a = false; if (b === null && typeof a === 'boolean') b = false;
      var ka = kind(a), kb = kind(b);
      if (ka !== kb) return ka < kb ? -1 : 1;
      if (ka === 2) { a = a.toLowerCase(); b = b.toLowerCase(); }
      return a < b ? -1 : a > b ? 1 : 0;
    };
    var list = function (vals) {                          // flattens arguments; items from ranges are marked, since SUM and friends skip text there
      var out = [];
      vals.forEach(function (v) {
        if (v instanceof Range) v.rows.forEach(function (r) { r.forEach(function (x) { out.push({ v: x, cell: true }); }); });
        else out.push({ v: v, cell: false });
      });
      return out;
    };
    var nums = function (vals, strict) {                  // the numbers SUM, AVERAGE and so on would use
      var out = [], bad = null, dates = 0;
      list(vals).forEach(function (it) {
        var v = it.v, n;
        if (isErr(v)) { bad = bad || v; return; }
        if (isD(v)) { out.push(v.n); dates++; return; }
        if (typeof v === 'number') out.push(v);
        else if (!it.cell && v !== null) { n = toNum(v); if (isErr(n)) bad = bad || n; else out.push(n); }
      });
      out.dates = out.length > 0 && dates === out.length;
      return bad || out;
    };
    var criterion = function (c) {
      c = one(c); if (isD(c)) c = c.n;
      var m, op = '=', rhs = c, n, re;
      if (typeof c === 'string') { m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(c); op = m[1] || '='; rhs = m[2]; n = toNum(rhs); if (!isErr(n) && String(rhs).trim() !== '') rhs = n; }
      if (typeof rhs === 'string' && /[*?]/.test(rhs)) re = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
      return function (v) {
        if (isErr(v)) return false;
        if (isD(v)) v = v.n;
        if (typeof rhs === 'number') { if (typeof v !== 'number') return op === '<>'; var d = v - rhs; return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0; }
        if (typeof rhs === 'boolean') return (op === '=') === (v === rhs);
        var s = v === null ? '' : typeof v === 'string' ? v : null, eq;
        if (s === null) return op === '<>';
        eq = re ? re.test(s) : s.toLowerCase() === String(rhs).toLowerCase();
        if (op === '=') return eq; if (op === '<>') return !eq;
        var k = compare(s, String(rhs)); return op === '<' ? k < 0 : op === '>' ? k > 0 : op === '<=' ? k <= 0 : k >= 0;
      };
    };
    var cellsOf = function (v) { var out = []; if (v instanceof Range) v.rows.forEach(function (r) { r.forEach(function (x) { out.push(x); }); }); else out.push(v); return out; };
    /* A range read straight from the sheet remembers where it starts (at). SUMIF and AVERAGEIF read their sum range from its top-left cell, in
       the size and shape of the criteria range, as Excel does: =SUMIF(A2:A6, "x", C2:C3) adds up C2:C6. */
    var fit = function (v, like) {
      if (!(v instanceof Range) || !v.at || !(like instanceof Range)) return v;
      var h = like.rows.length, w = like.rows[0].length, rows = [], r, c, row;
      if (v.rows.length === h && v.rows[0].length === w) return v;
      for (r = 0; r < h; r++) { row = []; for (c = 0; c < w; c++) row.push(v.at.cell(v.at.col + c, v.at.row + r)); rows.push(row); }
      return new Range(rows);
    };
    var roundTo = function (n, d, mode) { var f = Math.pow(10, d), x = n * f, s = x < 0 ? -1 : 1, a = Math.abs(x); a = mode === 'up' ? Math.ceil(a - 1e-9) : mode === 'down' ? Math.floor(a + 1e-9) : Math.round(a + 1e-9); return s * a / f; };
    var firstErr = function (vals) { for (var i = 0; i < vals.length; i++) { var c = cellsOf(vals[i]); for (var j = 0; j < c.length; j++) if (isErr(c[j])) return c[j]; } return null; };
    var numArg = function (v, dflt) { if (v === undefined || v === null) return dflt === undefined ? 0 : dflt; return toNum(one(v)); };

    /* Each function gets its arguments already worked out, except the ones listed in LAZY, which get the unevaluated parts. */
    var F = {
      SUM: function (a) { var n = nums(a); return isErr(n) ? n : n.reduce(function (t, x) { return t + x; }, 0); },
      AVERAGE: function (a) { var n = nums(a); return isErr(n) ? n : n.length ? n.reduce(function (t, x) { return t + x; }, 0) / n.length : new Err('#DIV/0!'); },
      MIN: function (a) { var n = nums(a), r; if (isErr(n)) return n; r = n.length ? Math.min.apply(null, n) : 0; return n.dates ? new XD(r) : r; },
      MAX: function (a) { var n = nums(a), r; if (isErr(n)) return n; r = n.length ? Math.max.apply(null, n) : 0; return n.dates ? new XD(r) : r; },
      MEDIAN: function (a) { var n = nums(a); if (isErr(n)) return n; if (!n.length) return new Err('#NUM!'); n.sort(function (x, y) { return x - y; }); var h = n.length >> 1; return n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2; },
      COUNT: function (a) { return list(a).filter(function (it) { return typeof it.v === 'number' || isD(it.v) || (!it.cell && !isErr(toNum(it.v)) && it.v !== null); }).length; },
      COUNTA: function (a) { return list(a).filter(function (it) { return it.v !== null && it.v !== ''; }).length; },
      COUNTBLANK: function (a) { return list(a).filter(function (it) { return it.v === null || it.v === ''; }).length; },
      LARGE: function (a) { var n = nums([a[0]]), k = numArg(a[1], 1); if (isErr(n)) return n; n.sort(function (x, y) { return y - x; }); return k >= 1 && k <= n.length ? n[k - 1] : new Err('#NUM!'); },
      SMALL: function (a) { var n = nums([a[0]]), k = numArg(a[1], 1); if (isErr(n)) return n; n.sort(function (x, y) { return x - y; }); return k >= 1 && k <= n.length ? n[k - 1] : new Err('#NUM!'); },
      ROUND: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d); },
      ROUNDUP: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d, 'up'); },
      ROUNDDOWN: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d, 'down'); },
      INT: function (a) { var n = numArg(a[0]); return isErr(n) ? n : Math.floor(n); },
      ABS: function (a) { var n = numArg(a[0]); return isErr(n) ? n : Math.abs(n); },
      SQRT: function (a) { var n = numArg(a[0]); return isErr(n) ? n : n < 0 ? new Err('#NUM!') : Math.sqrt(n); },
      POWER: function (a) { var n = numArg(a[0]), e = numArg(a[1]); return isErr(n) ? n : isErr(e) ? e : Math.pow(n, e); },
      MOD: function (a) { var n = numArg(a[0]), d = numArg(a[1]); return isErr(n) ? n : isErr(d) ? d : d === 0 ? new Err('#DIV/0!') : n - d * Math.floor(n / d); },
      AND: function (a) { var c = [], e = null; a.forEach(function (v) { cellsOf(v).forEach(function (x) { if (x === null || typeof x === 'string' && v instanceof Range) return; var b = toBool(x); if (isErr(b)) e = e || b; else c.push(b); }); }); return e || (c.length ? c.every(Boolean) : new Err('#VALUE!')); },
      OR: function (a) { var c = [], e = null; a.forEach(function (v) { cellsOf(v).forEach(function (x) { if (x === null || typeof x === 'string' && v instanceof Range) return; var b = toBool(x); if (isErr(b)) e = e || b; else c.push(b); }); }); return e || (c.length ? c.some(Boolean) : new Err('#VALUE!')); },
      NOT: function (a) { var b = toBool(a[0]); return isErr(b) ? b : !b; },
      COUNTIF: function (a) { if (!(a[0] instanceof Range)) return new Err('#VALUE!'); return cellsOf(a[0]).filter(criterion(a[1])).length; },
      SUMIF: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var test = criterion(a[1]), keys = cellsOf(a[0]), vals = a[2] instanceof Range ? cellsOf(fit(a[2], a[0])) : keys, t = 0, i, e = null;
        for (i = 0; i < keys.length; i++) if (test(keys[i])) { if (isErr(vals[i])) e = e || vals[i]; else if (typeof vals[i] === 'number') t += vals[i]; }
        return e || t;
      },
      AVERAGEIF: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var test = criterion(a[1]), keys = cellsOf(a[0]), vals = a[2] instanceof Range ? cellsOf(fit(a[2], a[0])) : keys, t = 0, n = 0, i;
        for (i = 0; i < keys.length; i++) if (test(keys[i]) && typeof vals[i] === 'number') { t += vals[i]; n++; }
        return n ? t / n : new Err('#DIV/0!');
      },
      COUNTIFS: function (a) { var i, k, n = 0, cols = [], tests = []; for (i = 0; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); } for (k = 0; k < (cols[0] || []).length; k++) if (tests.every(function (t, j) { return t(cols[j][k]); })) n++; return n; },
      SUMIFS: function (a) { if (!(a[0] instanceof Range)) return new Err('#VALUE!'); var vals = cellsOf(a[0]), i, k, t = 0, cols = [], tests = []; for (i = 1; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); } for (k = 0; k < vals.length; k++) if (typeof vals[k] === 'number' && tests.every(function (tt, j) { return tt(cols[j][k]); })) t += vals[k]; return t; },
      SUMPRODUCT: function (a) { var cols = a.map(cellsOf), t = 0, k, len = cols[0].length; if (cols.some(function (c) { return c.length !== len; })) return new Err('#VALUE!'); for (k = 0; k < len; k++) t += cols.reduce(function (m, c) { return m * (typeof c[k] === 'number' ? c[k] : 0); }, 1); return t; },
      LEN: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).length; },
      LEFT: function (a) { var v = one(a[0]), n = numArg(a[1], 1); return isErr(v) ? v : isErr(n) ? n : toText(v).slice(0, Math.max(0, n)); },
      RIGHT: function (a) { var v = one(a[0]), n = numArg(a[1], 1), s; if (isErr(v)) return v; if (isErr(n)) return n; s = toText(v); return n <= 0 ? '' : s.slice(-n); },
      MID: function (a) { var v = one(a[0]), st = numArg(a[1], 1), n = numArg(a[2], 0); return isErr(v) ? v : isErr(st) ? st : isErr(n) ? n : st < 1 ? new Err('#VALUE!') : toText(v).substr(st - 1, Math.max(0, n)); },
      UPPER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toUpperCase(); },
      LOWER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toLowerCase(); },
      PROPER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); },
      TRIM: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).replace(/ +/g, ' ').replace(/^ | $/g, ''); },
      CONCAT: function (a) { var e = firstErr(a); return e || list(a).map(function (it) { return joinText(it.v); }).join(''); },
      TEXTJOIN: function (a) { var sep = toText(one(a[0])), skip = toBool(a[1]), e = firstErr(a.slice(2)); return e || list(a.slice(2)).map(function (it) { return toText(it.v); }).filter(function (s) { return !(skip === true && s === ''); }).join(sep); },
      FIND: function (a) { var e = firstErr([one(a[0]), one(a[1])]); if (e) return e; var n = toText(one(a[0])), h = toText(one(a[1])), i = h.indexOf(n, Math.max(0, numArg(a[2], 1) - 1)); return i < 0 ? new Err('#VALUE!') : i + 1; },      // an error handed in is handed on
      SEARCH: function (a) { var e = firstErr([one(a[0]), one(a[1])]); if (e) return e; var n = toText(one(a[0])).toLowerCase(), h = toText(one(a[1])).toLowerCase(), i = h.indexOf(n, Math.max(0, numArg(a[2], 1) - 1)); return i < 0 ? new Err('#VALUE!') : i + 1; },
      SUBSTITUTE: function (a) {                         // SUBSTITUTE(text, old, new, [which one]): every one, or only the one counted
        var v = one(a[0]), t, o, nw, k, at = -1, i; if (isErr(v)) return v;
        t = toText(v); o = toText(one(a[1])); nw = toText(one(a[2]));
        if (o === '') return t;
        if (a[3] === undefined || a[3] === null) return t.split(o).join(nw);
        k = numArg(a[3]); if (isErr(k)) return k; if (k < 1) return new Err('#VALUE!');
        for (i = 0; i < Math.floor(k); i++) { at = t.indexOf(o, at + 1); if (at < 0) return t; }
        return t.slice(0, at) + nw + t.slice(at + o.length);
      },
      CLEAN: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).replace(/[\x00-\x1F]/g, ''); },      // takes out characters that can't be printed, such as line breaks
      VALUE: function (a) { return toNum(one(a[0])); },
      ISBLANK: function (a) { return one(a[0]) === null; },
      ISNUMBER: function (a) { var v = one(a[0]); return typeof v === 'number' || isD(v); },
      ISTEXT: function (a) { return typeof one(a[0]) === 'string'; },
      ISERROR: function (a) { return isErr(one(a[0])); },
      MATCH: function (a) {
        var want = one(a[0]), cells = cellsOf(a[1]), mode = a[2] === undefined ? 1 : numArg(a[2], 1), i, best = -1;
        if (isErr(want)) return want;
        if (mode === 0) { var test = typeof want === 'string' ? criterion('=' + want) : function (v) { return compare(v, want) === 0 && kind(v) === kind(want); }; for (i = 0; i < cells.length; i++) if (test(cells[i])) return i + 1; return new Err('#N/A'); }
        for (i = 0; i < cells.length; i++) { if (cells[i] === null || kind(cells[i]) !== kind(want)) continue; var k = compare(cells[i], want); if (mode > 0 ? k <= 0 : k >= 0) best = i; else if (mode > 0) break; }
        return best < 0 ? new Err('#N/A') : best + 1;
      },
      INDEX: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var rows = a[0].rows, r = numArg(a[1], 1), c = a[2] === undefined || a[2] === null ? null : numArg(a[2], 1);
        if (isErr(r)) return r; if (isErr(c)) return c;
        if (c !== null && (a[1] === null || r === 0)) return c >= 1 && c <= rows[0].length ? new Range(rows.map(function (x) { return [x[c - 1]]; })) : new Err('#REF!');      // a row of 0, or none: the whole column
        if (c === 0 && r >= 1 && r <= rows.length) return new Range([rows[r - 1]]);      // a column of 0: the whole row
        if (c === null) { if (rows.length === 1) { c = r; r = 1; } else c = 1; }
        return r >= 1 && r <= rows.length && c >= 1 && c <= rows[0].length ? rows[r - 1][c - 1] : new Err('#REF!');
      },
      VLOOKUP: function (a) {
        var want = one(a[0]), col = numArg(a[2], 1), exact = a[3] === undefined || a[3] === null ? false : toBool(a[3]) === false, rows, i, best = -1;
        if (isErr(want)) return want; if (!(a[1] instanceof Range)) return new Err('#VALUE!'); if (isErr(col)) return col;
        rows = a[1].rows; if (col < 1 || col > rows[0].length) return new Err('#REF!');
        for (i = 0; i < rows.length; i++) { var v = rows[i][0]; if (v === null || kind(v) !== kind(want)) continue; var k = compare(v, want); if (k === 0) { best = i; break; } if (!exact && k < 0) best = i; }
        if (best >= 0 && exact && compare(rows[best][0], want) !== 0) best = -1;
        return best < 0 ? new Err('#N/A') : rows[best][col - 1];
      },
      XLOOKUP: function (a) {
        var want = one(a[0]), keys, i, k, hit = -1, best = -1, mode = numArg(a[4], 0), dir = numArg(a[5], 1), n, order = [], test, tall, at;
        if (isErr(want)) return want; if (!(a[1] instanceof Range) || !(a[2] instanceof Range)) return new Err('#VALUE!');
        if (isErr(mode)) return mode; if (isErr(dir)) return dir;
        keys = cellsOf(a[1]); n = keys.length; tall = a[1].rows.length >= a[1].rows[0].length;
        if (tall ? a[2].rows.length !== n : a[2].rows[0].length !== n) return new Err('#VALUE!');
        at = function (j) {                                  // one value, or a whole row or column when the answers are several cells wide
          if (tall) return a[2].rows[0].length > 1 ? new Range([a[2].rows[j]]) : a[2].rows[j][0];
          return a[2].rows.length > 1 ? new Range(a[2].rows.map(function (r) { return [r[j]]; })) : a[2].rows[0][j];
        };
        for (i = 0; i < n; i++) order.push(dir < 0 ? n - 1 - i : i);      // search mode -1 starts from the end
        test = mode === 2 && typeof want === 'string' ? criterion('=' + want) : function (v) { return v !== null && kind(v) === kind(want) && compare(v, want) === 0; };
        for (i = 0; i < n && hit < 0; i++) if (test(keys[order[i]])) hit = order[i];
        if (hit < 0 && (mode === -1 || mode === 1)) {        // no exact match: the next one down (-1), or the next one up (1)
          for (i = 0; i < n; i++) {
            if (keys[i] === null || kind(keys[i]) !== kind(want)) continue;
            k = compare(keys[i], want);
            if (mode === -1 ? k < 0 && (best < 0 || compare(keys[i], keys[best]) > 0) : k > 0 && (best < 0 || compare(keys[i], keys[best]) < 0)) best = i;
          }
          hit = best;
        }
        if (hit >= 0) return at(hit);
        return a[3] !== undefined && a[3] !== null ? one(a[3]) : new Err('#N/A');
      }
    };
    var many = function (a, from) {                       // the rows that pass every range-and-test pair, for COUNTIFS and its relatives
      var cols = [], tests = [], i, k, keep = [];
      for (i = from; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); }
      if (!cols.length) return new Err('#VALUE!');
      for (k = 0; k < cols[0].length; k++) if (cols.every(function (c, j) { return tests[j](c[k]); })) keep.push(k);
      return keep;
    };
    var pick = function (a) { var vals, keep; if (!(a[0] instanceof Range)) return new Err('#VALUE!'); vals = cellsOf(a[0]); keep = many(a, 1); if (isErr(keep)) return keep; return keep.map(function (k) { return vals[k]; }).filter(function (v) { return typeof v === 'number' || isD(v); }); };
    var textFmt = function (v, f) {                       // TEXT: a date layout such as "d mmmm yyyy", or a number layout such as "#,##0.00"
      var n = toNum(v), p, dec, neg, parts, m;
      if (isErr(n)) return typeof v === 'string' ? v : n;
      if (/[dmy]/i.test(f) && !/[0#]/.test(f)) {
        p = ymd(n);
        return f.replace(/dddd|ddd|dd|d|mmmm|mmm|mm|m|yyyy|yy/gi, function (c) { c = c.toLowerCase(); return c === 'dddd' ? DAYS[p.w] : c === 'ddd' ? DAYS[p.w].slice(0, 3) : c === 'dd' ? two(p.d) : c === 'd' ? String(p.d) : c === 'mmmm' ? MONTHS[p.m - 1] : c === 'mmm' ? MONTHS[p.m - 1].slice(0, 3) : c === 'mm' ? two(p.m) : c === 'm' ? String(p.m) : c === 'yyyy' ? String(p.y) : two(p.y % 100); });
      }
      m = /^([^0#]*)([0#,]*)(?:\.(0+))?(%?)(.*)$/.exec(f);
      if (!m || (!m[2] && !m[3])) return new Err('#VALUE!');
      if (m[4]) n *= 100;
      dec = m[3] ? m[3].length : 0; neg = n < 0; parts = roundTo(Math.abs(n), dec).toFixed(dec).split('.');
      while (parts[0].length < (m[2].match(/0/g) || []).length) parts[0] = '0' + parts[0];
      if (m[2].indexOf(',') >= 0) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (neg ? '-' : '') + m[1] + parts.join('.') + m[4] + m[5];
    };
    var dayArg = function (v) { var n = numArg(v); return isErr(n) ? n : Math.floor(n); };
    var offDays = function (v) { var o = {}; if (v !== undefined && v !== null) cellsOf(v).forEach(function (x) { var n = toNum(x); if (!isErr(n) && x !== null) o[Math.floor(n)] = 1; }); return o; };
    var working = function (n, off) { var w = ymd(n).w; return w !== 0 && w !== 6 && !off[n]; };
    F.TODAY = function () { var t = new Date(); return new XD(serial(t.getFullYear(), t.getMonth() + 1, t.getDate())); };
    F.DATE = function (a) { var y = numArg(a[0]), m = numArg(a[1]), d = numArg(a[2]); return isErr(y) ? y : isErr(m) ? m : isErr(d) ? d : new XD(serial(y, m, d)); };
    F.YEAR = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).y; };
    F.MONTH = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).m; };
    F.DAY = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).d; };
    F.WEEKDAY = function (a) { var n = dayArg(a[0]), t = numArg(a[1], 1), w; if (isErr(n)) return n; if (isErr(t)) return t; w = ymd(n).w; return t === 2 ? (w === 0 ? 7 : w) : t === 3 ? (w + 6) % 7 : w + 1; };
    F.EDATE = function (a) { var n = dayArg(a[0]), k = numArg(a[1]), p, last; if (isErr(n)) return n; if (isErr(k)) return k; p = ymd(n); last = ymd(serial(p.y, p.m + Math.trunc(k) + 1, 0)).d; return new XD(serial(p.y, p.m + Math.trunc(k), Math.min(p.d, last))); };
    F.EOMONTH = function (a) { var n = dayArg(a[0]), k = numArg(a[1], 0), p; if (isErr(n)) return n; if (isErr(k)) return k; p = ymd(n); return new XD(serial(p.y, p.m + Math.trunc(k) + 1, 0)); };
    F.DAYS = function (a) { var e = dayArg(a[0]), b = dayArg(a[1]); return isErr(e) ? e : isErr(b) ? b : e - b; };
    F.NETWORKDAYS = function (a) { var b = dayArg(a[0]), e = dayArg(a[1]), off = offDays(a[2]), n = 0, i, lo, hi; if (isErr(b)) return b; if (isErr(e)) return e; lo = Math.min(b, e); hi = Math.max(b, e); if (hi - lo > 40000) return new Err('#NUM!'); for (i = lo; i <= hi; i++) if (working(i, off)) n++; return b <= e ? n : -n; };
    F.WORKDAY = function (a) { var b = dayArg(a[0]), k = numArg(a[1]), off = offDays(a[2]), step, n; if (isErr(b)) return b; if (isErr(k)) return k; k = Math.trunc(k); if (Math.abs(k) > 20000) return new Err('#NUM!'); step = k < 0 ? -1 : 1; n = b; while (k !== 0) { n += step; if (working(n, off)) k -= step; } return new XD(n); };
    F.DATEDIF = function (a) { var b = dayArg(a[0]), e = dayArg(a[1]), u = toText(one(a[2])).toUpperCase(), p, q, months; if (isErr(b)) return b; if (isErr(e)) return e; if (b > e) return new Err('#NUM!'); if (u === 'D') return e - b; p = ymd(b); q = ymd(e); months = (q.y - p.y) * 12 + (q.m - p.m) - (q.d < p.d ? 1 : 0); return u === 'M' ? months : u === 'Y' ? Math.floor(months / 12) : new Err('#NUM!'); };
    F.TEXT = function (a) { var v = one(a[0]), f = one(a[1]); return isErr(v) ? v : isErr(f) ? f : textFmt(v, toText(f)); };
    F.COUNTIFS = function (a) { var k = many(a, 0); return isErr(k) ? k : k.length; };
    F.MAXIFS = function (a) { var v = pick(a); if (isErr(v)) return v; var d = v.length > 0 && v.every(isD), n = v.map(toNum), r = n.length ? Math.max.apply(null, n) : 0; return d ? new XD(r) : r; };
    F.MINIFS = function (a) { var v = pick(a); if (isErr(v)) return v; var d = v.length > 0 && v.every(isD), n = v.map(toNum), r = n.length ? Math.min.apply(null, n) : 0; return d ? new XD(r) : r; };
    F.AVERAGEIFS = function (a) { var v = pick(a); if (isErr(v)) return v; return v.length ? v.map(toNum).reduce(function (t, x) { return t + x; }, 0) / v.length : new Err('#DIV/0!'); };
    F.UNIQUE = function (a) { var seen = {}, rows = []; if (!(a[0] instanceof Range)) return a[0]; a[0].rows.forEach(function (r) { var k = r.map(function (x) { return show(isD(x) ? x.n : x).toLowerCase(); }).join('\u0001'); if (!seen[k]) { seen[k] = 1; rows.push(r); } }); return new Range(rows); };
    F.SORT = function (a) { var idx = numArg(a[1], 1), ord = numArg(a[2], 1), rows; if (!(a[0] instanceof Range)) return a[0]; if (isErr(idx)) return idx; if (isErr(ord)) return ord; rows = a[0].rows; if (idx < 1 || idx > rows[0].length) return new Err('#VALUE!'); return new Range(rows.map(function (r, i) { return { r: r, i: i }; }).sort(function (x, y) { return compare(x.r[idx - 1], y.r[idx - 1]) * (ord < 0 ? -1 : 1) || x.i - y.i; }).map(function (x) { return x.r; })); };
    F.FILTER = function (a) {
      var inc, rows, out = [], i, b, keep = [];
      if (!(a[0] instanceof Range) || !(a[1] instanceof Range)) return new Err('#VALUE!');
      inc = cellsOf(a[1]); rows = a[0].rows;
      if (a[1].rows.length === 1 && inc.length > 1 && inc.length === rows[0].length) {      // tests along a row keep columns, as in Excel
        for (i = 0; i < inc.length; i++) { b = toBool(inc[i]); if (isErr(b)) return b; if (b) keep.push(i); }
        return keep.length ? new Range(rows.map(function (r) { return keep.map(function (k) { return r[k]; }); })) : a[2] !== undefined && a[2] !== null ? a[2] : new Err('#CALC!');
      }
      if (inc.length !== rows.length) return new Err('#VALUE!');
      for (i = 0; i < rows.length; i++) { b = toBool(inc[i]); if (isErr(b)) return b; if (b) out.push(rows[i]); }
      return out.length ? new Range(out) : a[2] !== undefined && a[2] !== null ? a[2] : new Err('#CALC!');
    };
    F.CONCATENATE = F.CONCAT;
    /* ── Level 3: lists that do more, text taken apart, ranks, rounding to a step, and money over time ── */
    var asRange = function (v) { return v instanceof Range ? v : new Range([[v]]); };
    var intArg = function (v, dflt) { var n = numArg(v, dflt); return isErr(n) ? n : Math.trunc(n); };
    F.SORTBY = function (a) {                              // SORTBY(list, by1, order1, by2, order2, …): sorted by other columns, which needn't be in the list
      var rows, bys = [], i, c, o;
      if (!(a[0] instanceof Range)) return a[0];
      rows = a[0].rows;
      for (i = 1; i < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); c = cellsOf(a[i]); if (c.length !== rows.length) return new Err('#VALUE!'); o = numArg(a[i + 1], 1); if (isErr(o)) return o; bys.push({ c: c, o: o < 0 ? -1 : 1 }); }
      if (!bys.length) return new Err('#VALUE!');
      return new Range(rows.map(function (r, k) { return { r: r, k: k }; }).sort(function (x, y) { for (var j = 0; j < bys.length; j++) { var d = compare(bys[j].c[x.k], bys[j].c[y.k]) * bys[j].o; if (d) return d; } return x.k - y.k; }).map(function (x) { return x.r; }));
    };
    var slice = function (a, drop) {                       // TAKE and DROP: so many rows (and columns) from the start, or from the end when negative
      var v = asRange(a[0]), nr = a[1] === undefined || a[1] === null ? null : intArg(a[1]), nc = a[2] === undefined || a[2] === null ? null : intArg(a[2]), rows = v.rows, cut;
      if (isErr(nr)) return nr; if (isErr(nc)) return nc;
      cut = function (list, n) { if (n === null) return list; if (!drop && n === 0) return []; return drop ? (n >= 0 ? list.slice(n) : list.slice(0, Math.max(0, list.length + n))) : (n > 0 ? list.slice(0, n) : list.slice(Math.max(0, list.length + n))); };
      rows = cut(rows, nr).map(function (r) { return cut(r, nc); });
      return rows.length && rows[0].length ? new Range(rows) : new Err('#CALC!');
    };
    F.TAKE = function (a) { return slice(a, false); };
    F.DROP = function (a) { return slice(a, true); };
    F.SEQUENCE = function (a) { var r = intArg(a[0], 1), c = intArg(a[1], 1), st = numArg(a[2], 1), step = numArg(a[3], 1), rows = [], i, j, row; if (isErr(r)) return r; if (isErr(c)) return c; if (isErr(st)) return st; if (isErr(step)) return step; if (r < 1 || c < 1 || r * c > 2000) return new Err('#VALUE!'); for (i = 0; i < r; i++) { row = []; for (j = 0; j < c; j++) row.push(st + step * (i * c + j)); rows.push(row); } return new Range(rows); };
    F.CHOOSECOLS = function (a) { var v = asRange(a[0]), w = v.rows[0].length, idx = [], i, n; for (i = 1; i < a.length; i++) { n = intArg(a[i]); if (isErr(n)) return n; if (n === 0 || Math.abs(n) > w) return new Err('#VALUE!'); idx.push(n > 0 ? n - 1 : w + n); } if (!idx.length) return new Err('#VALUE!'); return new Range(v.rows.map(function (r) { return idx.map(function (k) { return r[k]; }); })); };
    F.VSTACK = function (a) { var rows = [], w = 0; a.forEach(function (v) { asRange(v).rows.forEach(function (r) { rows.push(r.slice()); w = Math.max(w, r.length); }); }); rows.forEach(function (r) { while (r.length < w) r.push(new Err('#N/A')); }); return new Range(rows); };
    F.HSTACK = function (a) { var h = 0, parts = a.map(asRange), rows = [], i; parts.forEach(function (v) { h = Math.max(h, v.rows.length); }); for (i = 0; i < h; i++) rows.push([]); parts.forEach(function (v) { for (i = 0; i < h; i++) for (var j = 0; j < v.rows[0].length; j++) rows[i].push(i < v.rows.length ? v.rows[i][j] : new Err('#N/A')); }); return new Range(rows); };
    F.TRANSPOSE = function (a) { var v = asRange(a[0]); return new Range(v.rows[0].map(function (_, c) { return v.rows.map(function (r) { return r[c]; }); })); };
    F.ROWS = function (a) { return asRange(a[0]).rows.length; };
    F.COLUMNS = function (a) { return asRange(a[0]).rows[0].length; };
    F.XMATCH = function (a) {                              // like MATCH, with an exact match unless told otherwise
      var want = one(a[0]), cells = cellsOf(a[1]), mode = numArg(a[2], 0), dir = numArg(a[3], 1), i, j, k, best = -1, test;
      if (isErr(want)) return want; if (isErr(mode)) return mode; if (isErr(dir)) return dir;
      test = mode === 2 && typeof want === 'string' ? criterion('=' + want) : function (v) { return v !== null && kind(v) === kind(want) && compare(v, want) === 0; };
      for (i = 0; i < cells.length; i++) { j = dir < 0 ? cells.length - 1 - i : i; if (test(cells[j])) return j + 1; }
      if (mode === -1 || mode === 1) for (i = 0; i < cells.length; i++) { if (cells[i] === null || kind(cells[i]) !== kind(want)) continue; k = compare(cells[i], want); if (mode === -1 ? k < 0 && (best < 0 || compare(cells[i], cells[best]) > 0) : k > 0 && (best < 0 || compare(cells[i], cells[best]) < 0)) best = i; }
      return best < 0 ? new Err('#N/A') : best + 1;
    };
    F.RANK = F['RANK.EQ'] = function (a) { var n = numArg(a[0]), all = nums([a[1]]), asc = numArg(a[2], 0), r = 1, i; if (isErr(n)) return n; if (isErr(all)) return all; if (isErr(asc)) return asc; if (all.indexOf(n) < 0) return new Err('#N/A'); for (i = 0; i < all.length; i++) if (asc ? all[i] < n : all[i] > n) r++; return r; };
    F.EXACT = function (a) { var x = one(a[0]), y = one(a[1]); return isErr(x) ? x : isErr(y) ? y : toText(x) === toText(y); };
    var textCut = function (a, after) {                    // TEXTBEFORE and TEXTAFTER: the text on one side of a marker; a negative count starts from the end
      var v = one(a[0]), d = one(a[1]), k = intArg(a[2], 1), s, at = -1, i, from;
      if (isErr(v)) return v; if (isErr(d)) return d; if (isErr(k)) return k;
      s = toText(v); d = toText(d); if (d === '' || k === 0) return new Err('#VALUE!');
      if (k > 0) { from = 0; for (i = 0; i < k; i++) { at = s.indexOf(d, from); if (at < 0) break; from = at + d.length; } }
      else { from = s.length; for (i = 0; i < -k; i++) { at = from - d.length < 0 ? -1 : s.lastIndexOf(d, from - d.length); if (at < 0) break; from = at; } }
      if (at < 0) return a[3] !== undefined && a[3] !== null ? one(a[3]) : new Err('#N/A');
      return after ? s.slice(at + d.length) : s.slice(0, at);
    };
    F.TEXTBEFORE = function (a) { return textCut([a[0], a[1], a[2], a[5]], false); };
    F.TEXTAFTER = function (a) { return textCut([a[0], a[1], a[2], a[5]], true); };
    F.TEXTSPLIT = function (a) {                           // TEXTSPLIT(text, across, down): pieces spread across the row, and down the column when a second marker is given
      var v = one(a[0]), cd = a[1] === undefined || a[1] === null ? null : toText(one(a[1])), rd = a[2] === undefined || a[2] === null ? null : toText(one(a[2])), rows, w = 0;
      if (isErr(v)) return v; if ((cd === null || cd === '') && (rd === null || rd === '')) return new Err('#VALUE!');
      rows = (rd ? toText(v).split(rd) : [toText(v)]).map(function (line) { var r = cd ? line.split(cd) : [line]; w = Math.max(w, r.length); return r; });
      rows.forEach(function (r) { while (r.length < w) r.push(new Err('#N/A')); });
      return new Range(rows);
    };
    F.MROUND = function (a) { var n = numArg(a[0]), m = numArg(a[1]); return isErr(n) ? n : isErr(m) ? m : m === 0 ? 0 : (n < 0) !== (m < 0) && n !== 0 ? new Err('#NUM!') : roundTo(Math.round(n / m + (n / m >= 0 ? 1e-9 : -1e-9)) * m, 10); };
    F.CEILING = function (a) { var n = numArg(a[0]), m = numArg(a[1], 1); return isErr(n) ? n : isErr(m) ? m : m === 0 ? 0 : roundTo(Math.ceil(n / m - 1e-9) * m, 10); };
    F.FLOOR = function (a) { var n = numArg(a[0]), m = numArg(a[1], 1); return isErr(n) ? n : isErr(m) ? m : m === 0 ? new Err('#DIV/0!') : roundTo(Math.floor(n / m + 1e-9) * m, 10); };
    /* Money over time. As in Excel, money you pay out is negative: a loan you receive is positive, so its repayments come out negative. */
    var grow = function (r, n) { return Math.pow(1 + r, n); };
    F.PMT = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pv = numArg(a[2]), fv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pv)) return pv; if (isErr(fv)) return fv; if (n === 0) return new Err('#NUM!'); if (r === 0) return -(pv + fv) / n; g = grow(r, n); return -(pv * g + fv) * r / (g - 1); };
    F.FV = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0), pv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pmt)) return pmt; if (isErr(pv)) return pv; if (r === 0) return -(pv + pmt * n); g = grow(r, n); return -(pv * g + pmt * (g - 1) / r); };
    F.PV = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0), fv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pmt)) return pmt; if (isErr(fv)) return fv; if (r === 0) return -(fv + pmt * n); g = grow(r, n); return -(fv + pmt * (g - 1) / r) / g; };
    /* Part of a whole: the first range's total over the second's. */
    F.PERCENTOF = function (a) { var p = F.SUM([a[0]]), w = F.SUM([a[1]]); if (isErr(p)) return p; if (isErr(w)) return w; return w === 0 ? new Err('#DIV/0!') : p / w; };
    /* Patterns, as Excel's REGEX functions use them. Excel's patterns are PCRE2; the everyday parts are written the same way in JavaScript. */
    var rx = function (pat, flags) { try { return new RegExp(pat, flags); } catch (e) { return null; } };
    var rxArgs = function (a, caseAt) { var t = one(a[0]), p = one(a[1]), cs = numArg(a[caseAt], 0); if (isErr(t)) return t; if (isErr(p)) return p; if (isErr(cs)) return cs; return { text: toText(t), pat: toText(p), flags: cs === 1 ? 'i' : '' }; };
    var groupsOf = function (args) { var n = args.length - 2; if (typeof args[args.length - 1] === 'object' && args[args.length - 1] !== null) n--; return Array.prototype.slice.call(args, 0, n); };
    var expand = function (rep, m) { return rep.replace(/\$\$|\$\{(\d+)\}|\$(\d+)/g, function (all, p, q) { if (all === '$$') return '$'; var g = m[+(p || q)]; return g === undefined ? '' : g; }); };
    F.REGEXTEST = function (a) { var x = rxArgs(a, 2), r; if (isErr(x)) return x; r = rx(x.pat, x.flags); return r ? r.test(x.text) : new Err('#VALUE!'); };
    F.REGEXEXTRACT = function (a) {                      // REGEXEXTRACT(text, pattern, [0 the first match, 1 every match, 2 the first match's groups], [case])
      var x = rxArgs(a, 3), mode = numArg(a[2], 0), r, m, all;
      if (isErr(x)) return x; if (isErr(mode)) return mode;
      r = rx(x.pat, x.flags + (mode === 1 ? 'g' : '')); if (!r) return new Err('#VALUE!');
      if (mode === 1) { all = x.text.match(r); return all ? (all.length > 1 ? new Range([all]) : all[0]) : new Err('#N/A'); }
      m = r.exec(x.text); if (!m) return new Err('#N/A');
      if (mode === 2) { m = m.slice(1).map(function (g) { return g === undefined ? '' : g; }); return !m.length ? new Err('#N/A') : m.length > 1 ? new Range([m]) : m[0]; }
      return mode === 0 ? m[0] : new Err('#VALUE!');
    };
    F.REGEXREPLACE = function (a) {                      // REGEXREPLACE(text, pattern, replacement, [which match: 0 for all], [case])
      var x = rxArgs(a, 4), rep = one(a[2]), occ = numArg(a[3], 0), r, n = 0, k = 0, want;
      if (isErr(x)) return x; if (isErr(rep)) return rep; if (isErr(occ)) return occ;
      r = rx(x.pat, 'g' + x.flags); if (!r) return new Err('#VALUE!'); rep = toText(rep);
      x.text.replace(r, function () { n++; return ''; });
      want = occ > 0 ? occ : occ < 0 ? n + occ + 1 : 0;
      return x.text.replace(r, function () { k++; var m = groupsOf(arguments); return !want || k === want ? expand(rep, m) : m[0]; });
    };
    /* ── Level 5: lists in any shape, money over time in full ── */
    var blank0 = function (v) { return v === null ? 0 : v; };      // an empty cell handed on in a list shows 0, as in Excel
    F.CHOOSEROWS = function (a) { var v = asRange(a[0]), h = v.rows.length, idx = [], i, n; for (i = 1; i < a.length; i++) { n = intArg(a[i]); if (isErr(n)) return n; if (n === 0 || Math.abs(n) > h) return new Err('#VALUE!'); idx.push(n > 0 ? n - 1 : h + n); } if (!idx.length) return new Err('#VALUE!'); return new Range(idx.map(function (k) { return v.rows[k].slice(); })); };
    var flat = function (a) {                              // TOCOL and TOROW: every value of a grid in one line, row by row or column by column, leaving out blanks (1), errors (2) or both (3)
      var v = asRange(a[0]), ig = intArg(a[1], 0), down = a[2] === undefined || a[2] === null ? false : toBool(a[2]), out = [], r, c, x, h = v.rows.length, w = v.rows[0].length;
      if (isErr(ig)) return ig; if (isErr(down)) return down; if (ig < 0 || ig > 3) return new Err('#VALUE!');
      for (var i = 0; i < h * w; i++) {
        r = down ? i % h : Math.floor(i / w); c = down ? Math.floor(i / h) : i % w; x = v.rows[r][c];
        if ((ig === 1 || ig === 3) && x === null) continue;
        if ((ig === 2 || ig === 3) && isErr(x)) continue;
        out.push(blank0(x));
      }
      return out.length ? out : new Err('#CALC!');
    };
    F.TOCOL = function (a) { var o = flat(a); return isErr(o) ? o : new Range(o.map(function (x) { return [x]; })); };
    F.TOROW = function (a) { var o = flat(a); return isErr(o) ? o : new Range([o]); };
    var wrap = function (a, across) {                      // WRAPROWS and WRAPCOLS: one line of values, cut into rows (or columns) of so many, the last one padded
      var v = asRange(a[0]), n = intArg(a[1]), pad = a[2] === undefined || a[2] === null ? new Err('#N/A') : one(a[2]), list = [], out = [], i, j, k;
      if (isErr(n)) return n;
      if (v.rows.length > 1 && v.rows[0].length > 1) return new Err('#VALUE!');
      if (n < 1) return new Err('#NUM!');
      v.rows.forEach(function (r) { r.forEach(function (x) { list.push(blank0(x)); }); });
      k = Math.ceil(list.length / n);
      for (i = 0; i < k; i++) { out.push([]); for (j = 0; j < n; j++) out[i].push(i * n + j < list.length ? list[i * n + j] : pad); }
      return new Range(across ? out : out[0].map(function (_, c) { return out.map(function (r) { return r[c]; }); }));
    };
    F.WRAPROWS = function (a) { return wrap(a, true); };
    F.WRAPCOLS = function (a) { return wrap(a, false); };
    F.EXPAND = function (a) {                              // EXPAND(list, rows, [columns], [pad]): made bigger, the new cells padded
      var v = asRange(a[0]), h = v.rows.length, w = v.rows[0].length, nr = a[1] === undefined || a[1] === null ? h : intArg(a[1]), nc = a[2] === undefined || a[2] === null ? w : intArg(a[2]), pad = a[3] === undefined || a[3] === null ? new Err('#N/A') : one(a[3]), out = [], i, j;
      if (isErr(nr)) return nr; if (isErr(nc)) return nc;
      if (nr < h || nc < w) return new Err('#VALUE!');
      for (i = 0; i < nr; i++) { out.push([]); for (j = 0; j < nc; j++) out[i].push(i < h && j < w ? blank0(v.rows[i][j]) : pad); }
      return new Range(out);
    };
    /* Money over time, in full: values discounted to today, the rate of return, and each payment cut into interest and capital. */
    var npv = function (r, vals) { var t = 0; for (var i = 0; i < vals.length; i++) t += vals[i] / Math.pow(1 + r, i + 1); return t; };
    F.NPV = function (a) { var r = numArg(a[0]), v = nums(a.slice(1)); if (isErr(r)) return r; if (isErr(v)) return v; if (r === -1) return new Err('#DIV/0!'); return npv(r, v); };
    F.IRR = function (a) {                                // IRR(values, [guess]): the rate at which the values, one a period starting today, are worth nothing
      var v = nums([a[0]]), g = numArg(a[1], 0.1), f, df, r, i, lo, hi, x, fl;
      if (isErr(v)) return v; if (isErr(g)) return g;
      if (!v.some(function (n) { return n > 0; }) || !v.some(function (n) { return n < 0; })) return new Err('#NUM!');
      f = function (q) { var t = 0; for (var k = 0; k < v.length; k++) t += v[k] / Math.pow(1 + q, k); return t; };
      df = function (q) { var t = 0; for (var k = 1; k < v.length; k++) t -= k * v[k] / Math.pow(1 + q, k + 1); return t; };
      r = g;
      for (i = 0; i < 100; i++) { x = df(r); if (!x || !isFinite(x)) break; x = r - f(r) / x; if (!isFinite(x) || x <= -1) break; if (Math.abs(x - r) < 1e-12) return x; r = x; }
      lo = -0.9999; hi = 10; fl = f(lo);                   // Newton's method wandered off: halve the gap instead
      if (fl * f(hi) > 0) return new Err('#NUM!');
      for (i = 0; i < 200; i++) { x = (lo + hi) / 2; if ((f(x) > 0) === (fl > 0)) { lo = x; fl = f(x); } else hi = x; }
      return (lo + hi) / 2;
    };
    var money = function (a, k) { var out = [], i, n; for (i = 0; i < k; i++) { n = numArg(a[i], 0); if (isErr(n)) return n; out.push(n); } return out; };
    var ipmt = function (r, per, n, pv, fv, type) { var pmt = F.PMT([r, n, pv, fv, type]); if (type && per === 1) return 0; return type ? (F.FV([r, per - 2, pmt, pv, 1]) - pmt) * r : F.FV([r, per - 1, pmt, pv, 0]) * r; };
    F.PMT = (function (pmt) { return function (a) { var t = numArg(a[4], 0), p; if (isErr(t)) return t; p = pmt(a); return t && !isErr(p) ? p / (1 + numArg(a[0])) : p; }; })(F.PMT);      // a fifth part of 1: paid at the start of each period
    F.FV = (function (fv) { return function (a) { var t = numArg(a[4], 0), r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0); if (isErr(t)) return t; if (!t || isErr(r) || isErr(n) || isErr(pmt) || r === 0) return fv(a); return fv([r, n, pmt * (1 + r), a[3]]); }; })(F.FV);
    F.IPMT = function (a) {                               // IPMT(rate, period, periods, loan, [future value], [type]): the interest part of one payment
      var m = money(a, 6); if (isErr(m)) return m;
      if (m[1] < 1 || m[1] > m[2]) return new Err('#NUM!');
      return ipmt(m[0], m[1], m[2], m[3], m[4], m[5] ? 1 : 0);
    };
    F.PPMT = function (a) {                               // PPMT: the part of the same payment that pays the loan down
      var m = money(a, 6), p; if (isErr(m)) return m;
      if (m[1] < 1 || m[1] > m[2]) return new Err('#NUM!');
      p = F.PMT([m[0], m[2], m[3], m[4], m[5] ? 1 : 0]); if (isErr(p)) return p;
      return p - ipmt(m[0], m[1], m[2], m[3], m[4], m[5] ? 1 : 0);
    };
    F.NPER = function (a) {                               // NPER(rate, payment, loan, [future value], [type]): how many payments it takes
      var m = money(a, 5), r, pmt, pv, fv, t, top, bot; if (isErr(m)) return m;
      r = m[0]; pmt = m[1]; pv = m[2]; fv = m[3]; t = m[4] ? 1 : 0;
      if (r === 0) return pmt === 0 ? new Err('#NUM!') : -(pv + fv) / pmt;
      top = pmt * (1 + r * t) - fv * r; bot = pmt * (1 + r * t) + pv * r;
      if (bot === 0 || top / bot <= 0) return new Err('#NUM!');
      return Math.log(top / bot) / Math.log(1 + r);
    };
    var LAZY = {
      IF: function (args, ev) {
        if (args.length < 2) return new Err('#VALUE!');
        var t = ev(args[0]), yes, no, at;
        if (wide(t)) {                                       // a test on a whole list gives a list of answers, one for each cell
          yes = ev(args[1]); no = args.length > 2 ? ev(args[2]) : false;
          at = function (v, r, c) { return wide(v) ? (r < v.rows.length && c < v.rows[0].length ? v.rows[r][c] : new Err('#N/A')) : one(v); };
          return new Range(t.rows.map(function (row, r) { return row.map(function (x, c) { var b = toBool(x); return isErr(b) ? b : at(b ? yes : no, r, c); }); }));
        }
        t = toBool(t); if (isErr(t)) return t; return t ? one(ev(args[1])) : args.length > 2 ? one(ev(args[2])) : false;
      },
      IFERROR: function (args, ev) { var v = ev(args[0]); if (!wide(v)) v = one(v); return isErr(v) ? (args.length > 1 ? one(ev(args[1])) : '') : v; },
      IFNA: function (args, ev) { var v = ev(args[0]); if (!wide(v)) v = one(v); return isErr(v) && v.code === '#N/A' ? (args.length > 1 ? one(ev(args[1])) : '') : v; },      // catches a failed lookup, and lets every other error show
      SWITCH: function (args, ev) {                         // SWITCH(value, match1, result1, match2, result2, …, otherwise)
        var v = one(ev(args[0])), i, m;
        if (isErr(v)) return v; if (args.length < 3) return new Err('#VALUE!');
        for (i = 1; i + 1 < args.length; i += 2) { m = one(ev(args[i])); if (isErr(m)) return m; if (kind(m) === kind(v) && compare(m, v) === 0) return one(ev(args[i + 1])); }
        return args.length % 2 === 0 ? one(ev(args[args.length - 1])) : new Err('#N/A');
      },
      IFS: function (args, ev) { for (var i = 0; i + 1 < args.length; i += 2) { var t = toBool(ev(args[i])); if (isErr(t)) return t; if (t) return one(ev(args[i + 1])); } return new Err('#N/A'); }
    };

    /* Given a list where one value is expected, these work the answer out for each item and hand back a list: the test says which parts expect one value. */
    var EACH = function () { return true; }, FIRST = function (i) { return i === 0; }, SECOND = function (i) { return i === 1; }, PAIRED = function (i) { return i >= 2 && i % 2 === 0; };
    var LIFT = { COUNTIF: SECOND, SUMIF: SECOND, AVERAGEIF: SECOND, COUNTIFS: function (i) { return i % 2 === 1; }, SUMIFS: PAIRED, AVERAGEIFS: PAIRED, MAXIFS: PAIRED, MINIFS: PAIRED, XLOOKUP: FIRST, XMATCH: FIRST, MATCH: FIRST, VLOOKUP: FIRST, RANK: FIRST, 'RANK.EQ': FIRST, INDEX: function (i) { return i >= 1; } };
    'LEN LEFT RIGHT MID UPPER LOWER PROPER TRIM VALUE ROUND ROUNDUP ROUNDDOWN INT ABS SQRT POWER MOD TEXT TEXTBEFORE TEXTAFTER SUBSTITUTE YEAR MONTH DAY WEEKDAY EDATE EOMONTH ISNUMBER ISTEXT ISBLANK ISERROR FIND SEARCH NOT MROUND CEILING FLOOR EXACT DATE CLEAN REGEXTEST REGEXREPLACE PMT FV PV IPMT PPMT NPER'.split(' ').forEach(function (k) { LIFT[k] = EACH; });
    var lift = function (name, a) {
      var which = LIFT[name], shape = null, i;
      for (i = 0; i < a.length; i++) if (which(i) && wide(a[i])) { shape = a[i]; break; }
      if (!shape) return null;
      return new Range(shape.rows.map(function (row, ri) { return row.map(function (_, ci) {
        var out = F[name](a.map(function (v, k) { return which(k) && wide(v) ? (ri < v.rows.length && ci < v.rows[0].length ? v.rows[ri][ci] : new Err('#N/A')) : v; }));
        return out instanceof Range ? out.rows[0][0] : out;
      }); }));
    };

    /* Functions that take a function: each is handed the values already worked out, and apply, which runs a function on some values. */
    var cellAt = function (v, r, c) { return v instanceof Range ? (r < v.rows.length && c < v.rows[0].length ? v.rows[r][c] : new Err('#N/A')) : v; };
    var asRows = function (v) { return v instanceof Range ? v : new Range([[v]]); };
    /* Two lists in one sum, paired up as Excel pairs them: a single row or column is stretched to meet the other, so a column
       against a row gives every pair; where one list runs out before the other, those cells show #N/A. */
    var spread = function (a, b, fn) {
      var dims = function (v) { return wide(v) ? [v.rows.length, v.rows[0].length] : [1, 1]; }, da = dims(a), db = dims(b), out = [], r, c;
      var size = function (p, q) { return p === 1 ? q : q === 1 ? p : Math.max(p, q); }, nr = size(da[0], db[0]), nc = size(da[1], db[1]);
      var at = function (v, d, i, j) { if (!wide(v)) return one(v); i = d[0] === 1 ? 0 : i; j = d[1] === 1 ? 0 : j; return i < d[0] && j < d[1] ? v.rows[i][j] : new Err('#N/A'); };
      for (r = 0; r < nr; r++) { out.push([]); for (c = 0; c < nc; c++) out[r].push(fn(at(a, da, r, c), at(b, db, r, c))); }
      return out;
    };
    var single = function (v) { return v instanceof Fn || wide(v) ? new Err('#CALC!') : one(v); };      // one value for one cell: a list inside a list can't be shown
    var notFn = function (f) { return !(f instanceof Fn); };
    var argNum = function (v, dflt) { return v === undefined || v === null ? dflt : toNum(one(v)); };
    var HOF = {
      MAP: function (a, apply) {                         // MAP(list, [more lists], LAMBDA): the function on each value in turn
        var fn = a[a.length - 1], lists = a.slice(0, -1), shape, i;
        if (notFn(fn) || !lists.length) return new Err('#VALUE!');
        shape = asRows(lists[0]);
        for (i = 1; i < lists.length; i++) if (lists[i] instanceof Range && (lists[i].rows.length !== shape.rows.length || lists[i].rows[0].length !== shape.rows[0].length)) return new Err('#VALUE!');
        return new Range(shape.rows.map(function (row, r) { return row.map(function (_, c) { return single(apply(fn, lists.map(function (v) { return cellAt(v, r, c); }))); }); }));
      },
      BYROW: function (a, apply) { var fn = a[1], v = asRows(a[0]); if (notFn(fn)) return new Err('#VALUE!'); return new Range(v.rows.map(function (row) { return [single(apply(fn, [new Range([row])]))]; })); },
      BYCOL: function (a, apply) { var fn = a[1], v = asRows(a[0]), out = [], c; if (notFn(fn)) return new Err('#VALUE!'); for (c = 0; c < v.rows[0].length; c++) out.push(single(apply(fn, [new Range(v.rows.map(function (row) { return [row[c]]; }))]))); return new Range([out]); },
      REDUCE: function (a, apply) { var acc = a[0] === undefined ? null : a[0], fn = a[2]; if (notFn(fn)) return new Err('#VALUE!'); cellsOf(a[1]).forEach(function (x) { acc = apply(fn, [acc, x]); }); return acc; },      // REDUCE(start, list, LAMBDA(so_far, value)): one answer
      SCAN: function (a, apply) { var acc = a[0] === undefined ? null : a[0], fn = a[2], v = asRows(a[1]); if (notFn(fn)) return new Err('#VALUE!'); return new Range(v.rows.map(function (row) { return row.map(function (x) { acc = apply(fn, [acc, x]); return single(acc); }); })); },      // as REDUCE, keeping every step
      MAKEARRAY: function (a, apply) { var r = argNum(a[0], 0), c = argNum(a[1], 0), fn = a[2], rows = [], i, j; if (isErr(r)) return r; if (isErr(c)) return c; if (notFn(fn) || r < 1 || c < 1 || r * c > 2000) return new Err('#VALUE!'); for (i = 1; i <= r; i++) { rows.push([]); for (j = 1; j <= c; j++) rows[i - 1].push(single(apply(fn, [i, j]))); } return new Range(rows); },
      GROUPBY: function (a, apply) { return summary(a[0], null, a[1], a[2], a[3], a[4], a[5], null, null, a[6], apply); },
      PIVOTBY: function (a, apply) { return summary(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], apply); }
    };
    /* GROUPBY and PIVOTBY: one column of groups down the side (and for PIVOTBY one across the top), each summed up by the function.
       Sorted A to Z unless told otherwise, with a Total row (and column) unless the depth is 0. A negative depth puts the totals first. */
    function summary(keys, across, vals, fn, heads, depth, sort, cdepth, csort, filt, apply) {
      var i, j, k, b, ks, cs, groups = [], at = {}, cols = [], cat = {}, kept = [], out, top, nv, hasHead;
      if (notFn(fn)) return new Err('#VALUE!');
      keys = asRows(keys); vals = asRows(vals); if (across) across = asRows(across);
      if (keys.rows[0].length !== 1 || (across && across.rows[0].length !== 1)) return new Err('#VALUE!');      // one column of groups each way, in this practice sheet
      if (keys.rows.length !== vals.rows.length || (across && across.rows.length !== vals.rows.length)) return new Err('#VALUE!');
      heads = argNum(heads, null); depth = argNum(depth, 1); sort = argNum(sort, 1); cdepth = argNum(cdepth, 1); csort = argNum(csort, 1);
      if ([heads, depth, sort, cdepth, csort].some(isErr)) return new Err('#VALUE!');
      hasHead = heads === null ? (typeof vals.rows[0][0] === 'string' && vals.rows.length > 1 && typeof vals.rows[1][0] === 'number') : heads === 1 || heads === 3;      // left out: there are headings when the first value is text and the next a number
      var kr = keys.rows.slice(hasHead ? 1 : 0), vr = vals.rows.slice(hasHead ? 1 : 0), cr = across ? across.rows.slice(hasHead ? 1 : 0) : null, fl = filt === undefined || filt === null ? null : cellsOf(filt);
      if (fl && hasHead && fl.length === kr.length + 1) fl = fl.slice(1);
      if (fl && fl.length !== kr.length) return new Err('#VALUE!');
      nv = vr.length ? vr[0].length : vals.rows[0].length; if (across && nv !== 1) return new Err('#VALUE!');
      var keyOf = function (v) { return show(v).toLowerCase(); };
      for (i = 0; i < kr.length; i++) {
        if (fl) { b = toBool(fl[i]); if (isErr(b)) return b; if (!b) continue; }
        kept.push(i);
        k = keyOf(kr[i][0]); if (!at[k]) { at[k] = { key: kr[i][0], rows: [] }; groups.push(at[k]); } at[k].rows.push(i);
        if (across) { k = keyOf(cr[i][0]); if (!cat[k]) { cat[k] = { key: cr[i][0] }; cols.push(cat[k]); } }
      }
      if (!kept.length) return new Err('#CALC!');
      var part = function (idx, j2) { return new Range(idx.map(function (x) { return [vr[x][j2]]; })); };
      var sum = function (idx, j2) { return fn.builtin === 'PERCENTOF' ? F.PERCENTOF([part(idx, j2), part(kept, j2)]) : single(apply(fn, [part(idx, j2)])); };
      var order = function (list, n) { if (!isFinite(n) || n === 0) return; list.sort(function (x, y) { return (n < 0 ? -1 : 1) * compare(x.key, y.key); }); };
      if (!across) {
        if (Math.abs(sort) > nv + 1 || sort === 0) return new Err('#VALUE!');
        out = groups.map(function (g) { var row = [g.key]; for (j = 0; j < nv; j++) row.push(sum(g.rows, j)); return row; });
        ks = Math.abs(sort) - 1; out.sort(function (x, y) { return (sort < 0 ? -1 : 1) * compare(x[ks], y[ks]); });
        if (depth !== 0) { top = ['Total']; for (j = 0; j < nv; j++) top.push(sum(kept, j)); if (depth < 0) out.unshift(top); else out.push(top); }
        if (heads === 3) out.unshift([kr.length ? keys.rows[0][0] : ''].concat(vals.rows[0]));
        return new Range(out);
      }
      order(groups, sort); order(cols, csort);
      var both = function (g, c) { return g.rows.filter(function (x) { return keyOf(cr[x][0]) === keyOf(c.key); }); };
      top = [null].concat(cols.map(function (c) { return c.key; }));
      if (cdepth !== 0) { if (cdepth < 0) top.splice(1, 0, 'Total'); else top.push('Total'); }
      out = groups.map(function (g) {
        var row = [g.key].concat(cols.map(function (c) { var idx = both(g, c); return idx.length ? sum(idx, 0) : null; }));
        if (cdepth !== 0) { if (cdepth < 0) row.splice(1, 0, sum(g.rows, 0)); else row.push(sum(g.rows, 0)); }
        return row;
      });
      if (depth !== 0) {
        cs = ['Total'].concat(cols.map(function (c) { return sum(kept.filter(function (x) { return keyOf(cr[x][0]) === keyOf(c.key); }), 0); }));
        if (cdepth !== 0) { if (cdepth < 0) cs.splice(1, 0, sum(kept, 0)); else cs.push(sum(kept, 0)); }
        if (depth < 0) out.unshift(cs); else out.push(cs);
      }
      out.unshift(top);
      return new Range(out);
    }

    /* A sheet is a map from cell name to what's typed in it: a number, some text, or a formula starting with =. */
    function Sheet(cells) { this.raw = cells || {}; this.memo = {}; this.busy = {}; this.map = null; this.mapping = false; }
    Sheet.prototype.spills = function () {                // which empty cells are filled by a formula that hands back a list
      var self = this, prev = {}, next, pass, same, keys, busy0 = this.busy;
      if (this.map) return this.map;
      this.busy = {};                                    // asked for in the middle of working a cell out: start clean, and put things back afterwards
      keys = Object.keys(this.raw).filter(function (k) { var raw = self.raw[k]; return splitRef(k) && typeof raw === 'string' && raw.charAt(0) === '='; });
      for (pass = 0; pass < 5; pass++) {                 // a list can be built from another list's cells, so go round until nothing changes
        this.partial = prev; this.mapping = true; this.memo = {}; next = {};
        keys.forEach(function (k) {
          var p = splitRef(k), v = self.whole(k, self.raw[k]), r, c;
          if (!wide(v) || !self.fits(p, v)) return;
          for (r = 0; r < v.rows.length; r++) for (c = 0; c < v.rows[r].length; c++) if (r || c) next[colName(p.col + c) + (p.row + r)] = v.rows[r][c];
        });
        this.mapping = false;
        same = Object.keys(next).length === Object.keys(prev).length && Object.keys(next).every(function (k) { return Object.prototype.hasOwnProperty.call(prev, k) && show(prev[k]) === show(next[k]); });
        prev = next;
        if (same) break;
      }
      this.memo = {}; this.partial = null; this.map = prev; this.busy = busy0;
      return this.map;
    };
    Sheet.prototype.whole = function (key, raw) { var v; if (this.busy[key]) return new Err('#REF!'); this.busy[key] = true; v = this.formula(raw); this.busy[key] = false; return v; };
    Sheet.prototype.fits = function (p, v) { var r, c, x; for (r = 0; r < v.rows.length; r++) for (c = 0; c < v.rows[r].length; c++) { if (!r && !c) continue; x = this.raw[colName(p.col + c) + (p.row + r)]; if (x !== undefined && x !== null && x !== '') return false; } return true; };
    Sheet.prototype.cell = function (col, row) {
      var key = colName(col) + row, raw, v;
      if (Object.prototype.hasOwnProperty.call(this.memo, key)) return this.memo[key];
      raw = this.raw[key];
      if (raw === undefined || raw === null || raw === '') { if (this.mapping) return this.partial && Object.prototype.hasOwnProperty.call(this.partial, key) ? this.partial[key] : null; v = this.spills(); v = Object.prototype.hasOwnProperty.call(v, key) ? v[key] : null; }
      else if (typeof raw === 'string' && raw.charAt(0) === '=') {
        if (this.busy[key]) return new Err('#REF!');
        v = this.whole(key, raw);
        v = wide(v) ? (this.fits({ col: col, row: row }, v) ? v.rows[0][0] : new Err('#SPILL!')) : one(v);
      } else v = raw;
      this.memo[key] = v;
      return v;
    };
    Sheet.prototype.formula = function (src) {
      var tree, self = this;
      try { tree = parse(tidy(src).replace(/^\s*=/, '')); } catch (e) { if (e instanceof Syntax) return new Err('#SYNTAX'); throw e; }
      var scope = [], depth = 0;                           // names made by LET and by a LAMBDA's parameters, innermost last
      var named = function (nm) {                          // a name in scope, or one made in the Name Manager; undefined when there's neither
        var x, d, saved, v;
        for (x = scope.length - 1; x >= 0; x--) if (scope[x].name === nm) return scope[x].v;
        d = self.raw['@' + nm]; if (typeof d !== 'string') return undefined;
        saved = scope; scope = [];                         // a name's formula sees only the sheet, not the names of the formula that uses it
        try { v = ev(parse(tidy(d).replace(/^\s*=/, ''))); } catch (e2) { v = new Err('#NAME?'); }
        scope = saved; return v;
      };
      var apply = function (fn, vals) {                    // gives a function its values: a LAMBDA, or a function passed by name such as SUM
        var saved, r, nm;
        if (!(fn instanceof Fn)) return isErr(fn) ? fn : new Err('#VALUE!');
        nm = fn.builtin;
        if (nm) return LAZY[nm] ? LAZY[nm](vals.map(function (v) { return { k: 'val', v: v }; }), ev) : HOF[nm] ? HOF[nm](vals, apply) : (LIFT[nm] && lift(nm, vals)) || F[nm](vals);
        if (vals.length !== fn.params.length) return new Err('#VALUE!');
        if (++depth > 400) { depth--; return new Err('#NUM!'); }       // a function that calls itself for ever
        saved = scope; scope = fn.scope.concat(fn.params.map(function (p, i) { var v = vals[i]; return { name: p, v: wide(v) ? v : one(v) }; }));
        r = ev(fn.body); scope = saved; depth--;
        return r;
      };
      var ev = function (n) {
        var a, b, x, y, r, c, rows, row;
        switch (n.k) {
          case 'num': case 'str': case 'bool': return n.v;
          case 'val': return n.v;
          case 'blank': return null;
          case 'apply': return apply(ev(n.f), n.args.map(ev));
          case 'spill':                                      // E2#: everything the formula in E2 hands back
            x = colName(n.r.col) + n.r.row; y = self.raw[x];
            if (typeof y !== 'string' || y.charAt(0) !== '=') return new Err('#REF!');
            r = self.whole(x, y); return wide(r) ? r : one(r);
          case 'name':
            y = String(n.v).toUpperCase(); x = named(y);
            if (x !== undefined) return x;
            if (F[y] || LAZY[y] || HOF[y]) return new Fn(null, null, null, y);      // SUM on its own: the function itself, as GROUPBY and MAP take it
            return new Err('#NAME?');
          case 'ref': return self.cell(n.r.col, n.r.row);
          case 'range':
            rows = [];
            for (r = Math.min(n.a.row, n.b.row); r <= Math.max(n.a.row, n.b.row); r++) { row = []; for (c = Math.min(n.a.col, n.b.col); c <= Math.max(n.a.col, n.b.col); c++) row.push(self.cell(c, r)); rows.push(row); }
            rows = new Range(rows); rows.at = { col: Math.min(n.a.col, n.b.col), row: Math.min(n.a.row, n.b.row), cell: function (c2, r2) { return self.cell(c2, r2); } };
            return rows;
          case 'neg': case 'pct':                          // a minus sign or a % on a whole list works on each value in it
            a = ev(n.a);
            x = function (v) { v = toNum(v); return isErr(v) ? v : n.k === 'neg' ? -v : v / 100; };
            return wide(a) ? new Range(a.rows.map(function (rw) { return rw.map(x); })) : x(a);
          case 'call':
            if (n.name === 'LAMBDA') {                       // LAMBDA(name, name, …, the sum that uses them): a function, to be given its values later
              if (!n.args.length) return new Err('#VALUE!');
              for (x = 0; x + 1 < n.args.length; x++) { y = n.args[x]; if (y.k !== 'name' || F[String(y.v).toUpperCase()]) return new Err('#VALUE!'); }      // Microsoft’s own examples name them r and c, so LAMBDA allows those
              return new Fn(n.args.slice(0, -1).map(function (q) { return String(q.v).toUpperCase(); }), n.args[n.args.length - 1], scope.slice());
            }
            if (n.name === 'LET') {                          // LET(name, value, name, value, …, the sum that uses them)
              if (n.args.length < 3 || n.args.length % 2 === 0) return new Err('#VALUE!');
              c = scope.length;
              for (x = 0; x + 1 < n.args.length; x += 2) {
                if (n.args[x].k !== 'name' || /^[rc]$/i.test(n.args[x].v)) { scope.length = c; return new Err('#NAME?'); }      // a name can't be a cell, or the letters R and C, which Excel keeps for rows and columns
                y = ev(n.args[x + 1]); scope.push({ name: String(n.args[x].v).toUpperCase(), v: wide(y) ? y : one(y) });
              }
              r = ev(n.args[n.args.length - 1]); scope.length = c; return r;
            }
            if (n.name === 'ISFORMULA' || n.name === 'FORMULATEXT') {      // these look at what is typed in a cell, not at its answer
              y = n.args[0]; if (!y || n.args.length > 1 || (y.k !== 'ref' && y.k !== 'range')) return new Err('#VALUE!');
              x = function (col, row) { var raw = self.raw[colName(col) + row], f = typeof raw === 'string' && raw.charAt(0) === '='; return n.name === 'ISFORMULA' ? f : f ? '=' + tidy(raw).replace(/^\s*=\s*/, '') : new Err('#N/A'); };
              if (y.k === 'ref') return x(y.r.col, y.r.row);
              rows = [];
              for (r = Math.min(y.a.row, y.b.row); r <= Math.max(y.a.row, y.b.row); r++) { row = []; for (c = Math.min(y.a.col, y.b.col); c <= Math.max(y.a.col, y.b.col); c++) row.push(x(c, r)); rows.push(row); }
              return new Range(rows);
            }
            for (x = scope.length - 1; x >= 0; x--) if (scope[x].name === n.name) return apply(scope[x].v, n.args.map(ev));      // a function named with LET
            if (LAZY[n.name]) return LAZY[n.name](n.args, ev);
            if (HOF[n.name]) return HOF[n.name](n.args.map(ev), apply);
            if (!F[n.name]) { y = named(n.name); return y === undefined ? new Err('#NAME?') : apply(y, n.args.map(ev)); }      // a LAMBDA named in the Name Manager
            // SUMIF and AVERAGEIF take one cell as their sum range too, and stretch it from there: read it as a range that knows where it is
            a = n.args.map(function (g, i) { return i === 2 && g && g.k === 'ref' && (n.name === 'SUMIF' || n.name === 'AVERAGEIF') ? ev({ k: 'range', a: g.r, b: g.r }) : ev(g); });
            if (LIFT[n.name] && (r = lift(n.name, a))) return r;
            return F[n.name](a);
          case 'bin':
            a = ev(n.a); b = ev(n.b);
            if (wide(a) || wide(b)) {                     // a whole range in a sum: work it out cell by cell, as FILTER's tests need
              return new Range(spread(a, b, function (x, y) { return calc(n.op, x, y); }));
            }
            return calc(n.op, one(a), one(b));
        }
        return new Err('#VALUE!');
      };
      var calc = function (op, a, b) {
        var r, x, y, n = { op: op };
            if (isErr(a)) return a; if (isErr(b)) return b;
            if (n.op === '&') return joinText(a) + joinText(b);
            if (/^(=|<>|<|>|<=|>=)$/.test(n.op)) { r = compare(a, b); return n.op === '=' ? r === 0 : n.op === '<>' ? r !== 0 : n.op === '<' ? r < 0 : n.op === '>' ? r > 0 : n.op === '<=' ? r <= 0 : r >= 0; }
            x = toNum(a); y = toNum(b); if (isErr(x)) return x; if (isErr(y)) return y;
            if (n.op === '+' && isD(a) !== isD(b)) return new XD(x + y);          // a date plus some days is a date
            if (n.op === '-' && isD(a) && !isD(b)) return new XD(x - y);          // and so is a date less some days
            return n.op === '+' ? x + y : n.op === '-' ? x - y : n.op === '*' ? x * y : n.op === '/' ? (y === 0 ? new Err('#DIV/0!') : x / y) : Math.pow(x, y);
      };
      var res = ev(tree);
      return res instanceof Fn ? new Err('#CALC!') : res;      // a function with no values given to it can't be shown in a cell
    };

    /* Moves a formula's relative references, the way copying it to another cell does. */
    function shift(formula, dRow, dCol) {
      var src = tidy(formula), body = src.replace(/^\s*=/, ''), lead = src.length - body.length, ts, i, t, out = body;
      try { ts = tokens(body); } catch (e) { return formula; }
      for (i = ts.length - 1; i >= 0; i--) {
        t = ts[i]; if (t.t !== 'ref') continue;
        var col = t.ac ? t.col : t.col + dCol, row = t.ar ? t.row : t.row + dRow;
        out = out.slice(0, t.at) + (col < 1 || row < 1 ? '#REF!' : (t.ac ? '$' : '') + colName(col) + (t.ar ? '$' : '') + row) + out.slice(t.at + t.len);
      }
      return src.slice(0, lead) + out;
    }
    /* Turns rows of values (row 1 first, column A first) into a sheet's cells. */
    function build(rows, extra, names) {
      var cells = {}, r, c;
      (rows || []).forEach(function (row, ri) { row.forEach(function (v, ci) { if (v !== null && v !== undefined && v !== '') cells[colName(ci + 1) + (ri + 1)] = typeof v === 'string' ? (asDate(v) || v) : v; }); });
      Object.keys(extra || {}).forEach(function (k) { cells[k.toUpperCase()] = extra[k]; });
      if (names) { cells['@@'] = Object.keys(names).map(function (k) { return [k, names[k]]; }); Object.keys(names).forEach(function (k) { cells['@' + k.toUpperCase()] = '=' + names[k]; }); }
      return cells;
    }
    /* Reads lines such as "B5: =SUM(B2:B4)" into cells. */
    function script(text) {
      var cells = {}, order = [];
      tidy(text).split('\n').forEach(function (line) {
        var m = /^\s*(\$?[A-Za-z]{1,2}\$?\d{1,4})\s*:\s?([\s\S]*)$/.exec(line), v, n;
        if (!m) return;
        v = m[2].replace(/\s+$/, ''); n = toNum(v);
        cells[m[1].replace(/\$/g, '').toUpperCase()] = v.charAt(0) === '=' ? v : (!isErr(n) && v.trim() !== '' && !/%$/.test(v.trim()) ? n : (asDate(v) || v));
        order.push(m[1].replace(/\$/g, '').toUpperCase());
      });
      return { cells: cells, order: order };
    }
    function syntaxOf(formula) { try { parse(tidy(formula).replace(/^\s*=/, '')); return ''; } catch (e) { if (e instanceof Syntax) return e.syntax; throw e; } }
    /* Works out every cell. Returns { vals: shown text by cell, kinds: 'n' | 't' | 'b' | 'e' | '', rows, cols }. */
    function evaluate(cells) {
      var sh = new Sheet(cells), vals = {}, kinds = {}, rows = 0, cols = 0;
      sh.spills();                                       // lists first, so that every cell sees them
      Object.keys(cells).forEach(function (k) {
        var p = splitRef(k); if (!p) return;
        var v = sh.cell(p.col, p.row);
        vals[k] = show(v); kinds[k] = isErr(v) ? 'e' : typeof v === 'number' || isD(v) ? 'n' : typeof v === 'boolean' ? 'b' : v === null ? '' : 't';
        rows = Math.max(rows, p.row); cols = Math.max(cols, p.col);
      });
      var spilled = Object.keys(sh.spills());             // cells filled by a list from the formula above or beside them
      spilled.forEach(function (k) {
        var p = splitRef(k), v = sh.cell(p.col, p.row);
        vals[k] = show(v); kinds[k] = isErr(v) ? 'e' : typeof v === 'number' || isD(v) ? 'n' : typeof v === 'boolean' ? 'b' : v === null ? '' : 't';
        rows = Math.max(rows, p.row); cols = Math.max(cols, p.col);
      });
      return { vals: vals, kinds: kinds, rows: rows, cols: cols, spilled: spilled, names: cells['@@'] || [] };
    }
    var TIPS = {
      '#NAME?': 'Excel doesn’t recognise a name in the formula. Check the spelling of the function, and put any text inside double quotes.',
      '#DIV/0!': 'The formula divides by zero, or by an empty cell.',
      '#VALUE!': 'The formula is doing sums with something that isn’t a number, such as a piece of text.',
      '#N/A': 'The lookup didn’t find what it was looking for. Check that the value really is in the list, spelt the same way.',
      '#REF!': 'The formula points at a cell that doesn’t exist, or refers back to itself.',
      '#NUM!': 'A number in the formula is outside what the function can work with.',
      '#SPILL!': 'The list has nowhere to go: something is already in one of the cells it needs. Clear them, and it spreads out.',
      '#CALC!': 'FILTER found nothing that matches. Give it a third part to say what to show when that happens.',
      '#SYNTAX': 'Excel couldn’t read the formula. Look for a missing bracket, comma or quote.'
    };
    /* The cells a task asks for: the formula goes in the first, and is copied to the rest. */
    function place(s, formula, rows) {
      var targets = s.fill || [s.cell], first = splitRef(targets[0]), names = s.names, src = formula, cells, k;
      if (s.asName) {                                    // the formula is a LAMBDA, saved under a name in the Name Manager; the cells use the name
        names = {}; for (k in s.names || {}) names[k] = s.names[k];
        names[s.asName] = tidy(formula).replace(/^\s*=\s*/, ''); src = s.use;
      }
      cells = build(rows || s.sheet, null, names);
      targets.forEach(function (t) { var p = splitRef(t); cells[t] = shift(src, p.row - first.row, p.col - first.col); });
      return cells;
    }
    /* A changed copy of the data, to catch answers that only work for the numbers on show. */
    function varied(rows) { var k = 0; return (rows || []).map(function (row) { return row.map(function (v) { var d = typeof v === 'string' ? asDate(v) : null; k++; return typeof v === 'number' ? v * 2 + (k % 3) + 1 : d ? dateText(d.n + 20 + (k % 7) * 9) : v; }); }); }
    function check(s, code) {
      var formula = tidy(code).split('\n').filter(function (l) { return l.trim(); })[0] || '', i, msg;
      formula = formula.trim();
      if (formula.charAt(0) !== '=') return { ok: false, kind: 'dom', msg: 'A formula always starts with an equals sign.' };
      if ((msg = syntaxOf(formula))) return { ok: false, kind: 'dom', msg: msg };
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(formula)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(formula)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
      var targets = (s.fill || [s.cell]).concat(s.also || []);
      var diff = function (rows) {
        var got = evaluate(place(s, formula, rows)), want = evaluate(place(s, s.sol, rows));
        for (var j = 0; j < targets.length; j++) if (got.vals[targets[j]] !== want.vals[targets[j]]) return { cell: targets[j], got: got.vals[targets[j]], want: want.vals[targets[j]], kind: got.kinds[targets[j]] };
        return null;
      };
      /* Would dollar signs put a copied formula right? Tries the answer again with its ranges pinned, whole or at one end, and with the cells the model answer pins. */
      var pinFix = function (f) {
        var abs = {}, m, re = /(\$?)([A-Za-z]{1,2})(\$?)(\d+)/g, one = function (r) { return '$' + r.replace(/\$/g, '').replace(/(\d+)$/, '$$$1'); }, tries, i;
        var RANGE = /(\$?[A-Za-z]{1,2}\$?\d+):(\$?[A-Za-z]{1,2}\$?\d+)/g, lone = String(s.sol).replace(RANGE, ' ');
        while ((m = re.exec(lone))) if (m[1] || m[3]) abs[(m[2] + m[4]).toUpperCase()] = m[0].toUpperCase();      // the single cells that the model answer pins, as it pins them: $B$1, or only the column as in $D2
        var singles = function (x) { return x.replace(/(^|[^$A-Za-z0-9:])([A-Za-z]{1,2}\d+)(?![\d:(#A-Za-z])/g, function (all, pre, r) { return abs[r.toUpperCase()] ? pre + abs[r.toUpperCase()] : all; }); };
        tries = [singles(f.replace(RANGE, function (all, p, q) { return one(p) + ':' + one(q); })), singles(f.replace(RANGE, function (all, p, q) { return one(p) + ':' + q; })), singles(f.replace(RANGE, function (all, p, q) { return p + ':' + one(q); })), singles(f)];
        for (i = 0; i < tries.length; i++) if (tries[i] !== f && !syntaxOf(tries[i]) && !diffOf(tries[i], s.sheet)) return true;
        return false;
      };
      var diffOf = function (f, rows) {
        var got = evaluate(place(s, f, rows)), want = evaluate(place(s, s.sol, rows));
        for (var j = 0; j < targets.length; j++) if (got.vals[targets[j]] !== want.vals[targets[j]]) return true;
        return false;
      };
      var d = diff(s.sheet);
      if (d) {
        var copied = !s.long && targets.length > 1 && d.cell !== targets[0] && pinFix(formula) ? ' The formula is right in ' + targets[0] + ', but goes wrong when it’s copied. Check which references need dollar signs.' : '';
        return { ok: false, kind: 'dom', msg: d.kind === 'e' ? d.cell + ' shows ' + d.got + '.' + (copied || ' ' + (TIPS[d.got] || '')) : d.cell + ' shows ' + (d.got === '' || d.got === undefined ? 'nothing' : d.got) + ', and it should show ' + (d.want === '' || d.want === undefined ? 'nothing' : d.want) + '.' + copied };
      }
      var alts = s.vary === false ? [] : (s.vary || [varied(s.sheet)]);
      for (i = 0; i < alts.length; i++) if (diff(alts[i])) return { ok: false, kind: 'dom', msg: 'That gives the right answer for these numbers, but it wouldn’t if they changed. Build the formula from cell references rather than typing the values in.' };
      return { ok: true };
    }
    return { evaluate: evaluate, build: build, script: script, shift: shift, check: check, place: place, syntaxOf: syntaxOf, colName: colName, splitRef: splitRef, TIPS: TIPS, names: Object.keys(F).concat(Object.keys(LAZY), Object.keys(HOF), ['LAMBDA', 'LET', 'ISFORMULA', 'FORMULATEXT']) };
  })();

