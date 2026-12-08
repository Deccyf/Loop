  /* ── a small awk: patterns, fields, sums and counts ── */
  function awk(src, getText, fs, preset) {
    var toks = [], i = 0, m, c, s, e, j, r, canRe = true, pos = 0, rules = [], rule, out = '';
    var V = { NR: 0, NF: 0, FS: fs === undefined ? ' ' : fs, OFS: ' ' }, A = {}, F = [''];
    var KW = { print: 1, printf: 1, 'if': 1, 'else': 1, 'for': 1, 'in': 1, BEGIN: 1, END: 1, 'while': 1, next: 1 }, NEXT = {};
    var bad = function (why) { return new Fail('awk: ' + why, 2); };
    var num = function (v) { var n = typeof v === 'number' ? v : parseFloat(v); return isNaN(n) ? 0 : n; };
    var looksNum = function (v) { return typeof v === 'number' || /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v); };
    var str = function (v) { return typeof v === 'number' ? (v === Math.floor(v) ? String(v) : String(parseFloat(v.toPrecision(6)))) : String(v); };
    var truthy = function (v) { return typeof v === 'number' ? v !== 0 : looksNum(v) ? num(v) !== 0 : v !== ''; };
    var split = function (line) { var f = str(V.FS); F = [line].concat(line.trim() === '' ? [] : f === ' ' ? line.trim().split(/\s+/) : line.split(f.length === 1 ? f : new RegExp(f))); V.NF = F.length - 1; };
    var fmt = function (f, vals) {
      var k = 0;
      return f.replace(/%(-?)(\d*)(?:\.(\d+))?([sdifc%])/g, function (all, left, w, p, t) {
        var v, x;
        if (t === '%') return '%';
        v = vals[k++]; if (v === undefined) v = '';
        x = t === 's' ? str(v) : t === 'c' ? str(v).charAt(0) : t === 'f' ? num(v).toFixed(p === undefined ? 6 : +p) : String(num(v) < 0 ? Math.ceil(num(v)) : Math.floor(num(v)));
        if (t === 's' && p !== undefined) x = x.slice(0, +p);
        while (x.length < +w) x = left ? x + ' ' : ' ' + x;
        return x;
      });
    };
    var FN = {
      length: function (a) { return str(a.length ? a[0] : F[0]).length; },
      substr: function (a) { var t = str(a[0]), from = Math.max(1, Math.round(num(a[1]))); return a.length > 2 ? t.substr(from - 1, Math.max(0, Math.round(num(a[2])))) : t.slice(from - 1); },
      toupper: function (a) { return str(a[0]).toUpperCase(); },
      tolower: function (a) { return str(a[0]).toLowerCase(); },
      'int': function (a) { var n = num(a[0]); return n < 0 ? Math.ceil(n) : Math.floor(n); }
    };
    // 1. the program, cut into tokens
    while (i < src.length) {
      c = src.charAt(i);
      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '\n') { toks.push({ t: 'nl' }); i++; canRe = true; continue; }
      if (c === '#') { while (i < src.length && src.charAt(i) !== '\n') i++; continue; }
      if (c === '"') {
        s = ''; i++;
        while (i < src.length && src.charAt(i) !== '"') { if (src.charAt(i) === '\\') { i++; e = src.charAt(i); s += e === 'n' ? '\n' : e === 't' ? '\t' : e; } else s += src.charAt(i); i++; }
        if (i >= src.length) throw bad('a string is opened and never closed');
        i++; toks.push({ t: 'str', v: s }); canRe = false; continue;
      }
      if (c === '/' && canRe) {
        j = i + 1; r = '';
        while (j < src.length && src.charAt(j) !== '/') { if (src.charAt(j) === '\\' && src.charAt(j + 1) === '/') { r += '/'; j += 2; } else r += src.charAt(j++); }
        if (j >= src.length) throw bad('a /pattern/ is opened and never closed');
        try { toks.push({ t: 're', v: new RegExp(r) }); } catch (e2) { throw bad('that pattern isn’t valid: ' + r); }
        i = j + 1; canRe = false; continue;
      }
      if ((m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i)))) { toks.push({ t: 'num', v: parseFloat(m[1]) }); i += m[1].length; canRe = false; continue; }
      if ((m = /^[A-Za-z_]\w*/.exec(src.slice(i)))) { toks.push({ t: 'name', v: m[0] }); i += m[0].length; canRe = false; continue; }
      if ((m = /^(\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||!~|[-+*\/%(){}\[\],;$<>=!~])/.exec(src.slice(i)))) { toks.push({ t: m[1] }); i += m[1].length; canRe = !/^(\)|\]|\+\+|--)$/.test(m[1]); continue; }
      throw bad('it doesn’t understand ' + c);
    }
    // 2. the tokens, turned into small functions
    var peek = function (t) { return !!toks[pos] && toks[pos].t === t; };
    var word = function (v) { return !!toks[pos] && toks[pos].t === 'name' && toks[pos].v === v; };
    var shown = function () { var t = toks[pos]; return !t ? 'the end of the program' : t.v !== undefined && t.t !== 're' ? String(t.v) : t.t === 'nl' ? 'the end of the line' : t.t; };
    var eat = function (t) { if (!peek(t)) throw bad('expected ' + t + ' before ' + shown()); return toks[pos++]; };
    var gap = function () { while (peek('nl') || peek(';')) pos++; };
    var lval = null, expr, primary, postfix, unary, mul, add, concat, cmp, match, and, or, stmt, block, body;
    primary = function () {
      var t = toks[pos], f, a, name, args, lv;
      lval = null;
      if (!t) throw bad('the program stops too soon');
      if (t.t === 'num' || t.t === 'str') { pos++; return function () { return t.v; }; }
      if (t.t === 're') { pos++; return function () { return t.v.test(F[0]) ? 1 : 0; }; }
      if (t.t === '(') { pos++; f = expr(); eat(')'); lval = null; return f; }
      if (t.t === '$') { pos++; a = primary(); lval = null; return function () { var k = Math.round(num(a())); return F[k] === undefined ? '' : F[k]; }; }
      if (t.t === 'name' && !has(KW, t.v)) {
        pos++; name = t.v;
        if (peek('(')) {
          pos++; args = [];
          if (!peek(')')) { args.push(expr()); while (peek(',')) { pos++; args.push(expr()); } }
          eat(')'); lval = null;
          if (!has(FN, name)) throw bad('the function ' + name + '() isn’t available on this practice machine');
          return function () { return FN[name](args.map(function (x) { return x(); })); };
        }
        if (peek('[')) {
          pos++; a = expr(); eat(']');
          lv = { get: function () { var arr = A[name], k = str(a()); return arr && has(arr.v, k) ? arr.v[k] : ''; }, set: function (v) { var arr = A[name] || (A[name] = { k: [], v: {} }), k = str(a()); if (!has(arr.v, k)) arr.k.push(k); arr.v[k] = v; } };
        } else lv = { get: function () { return has(V, name) ? V[name] : ''; }, set: function (v) { V[name] = v; } };
        lval = lv; return function () { return lv.get(); };
      }
      throw bad('it doesn’t expect ' + shown() + ' there');
    };
    postfix = function () { var f = primary(), lv = lval, op; if (lv && (peek('++') || peek('--'))) { op = toks[pos++].t; lval = null; return function () { var old = num(lv.get()); lv.set(old + (op === '++' ? 1 : -1)); return old; }; } lval = lv; return f; };
    unary = function () { var f; if (peek('-')) { pos++; f = unary(); lval = null; return function () { return -num(f()); }; } if (peek('!')) { pos++; f = unary(); lval = null; return function () { return truthy(f()) ? 0 : 1; }; } return postfix(); };
    var binary = function (next, ops, fn) { return function () { var f = next(), lv = lval, op, g; while (toks[pos] && ops.indexOf(toks[pos].t) >= 0) { op = toks[pos++].t; g = next(); f = fn(f, g, op); lv = null; } lval = lv; return f; }; };
    mul = binary(unary, ['*', '/', '%'], function (a, b, op) { return function () { var x = num(a()), y = num(b()); if (op !== '*' && y === 0) throw bad('division by zero'); return op === '*' ? x * y : op === '/' ? x / y : x % y; }; });
    add = binary(mul, ['+', '-'], function (a, b, op) { return function () { var x = num(a()), y = num(b()); return op === '+' ? x + y : x - y; }; });
    concat = function () { var f = add(), lv = lval, g, t; for (;;) { t = toks[pos]; if (!t || !(t.t === 'num' || t.t === 'str' || t.t === '$' || t.t === '(' || (t.t === 'name' && !has(KW, t.v)))) break; g = add(); f = (function (a, b) { return function () { return str(a()) + str(b()); }; })(f, g); lv = null; } lval = lv; return f; };
    cmp = binary(concat, ['<', '<=', '>', '>=', '==', '!='], function (a, b, op) { return function () { var x = a(), y = b(); if (looksNum(x) && looksNum(y)) { x = num(x); y = num(y); } else { x = str(x); y = str(y); } return (op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : op === '>=' ? x >= y : op === '==' ? x === y : x !== y) ? 1 : 0; }; });
    match = function () {
      var f = cmp(), lv = lval, op, g, h;
      while (peek('~') || peek('!~')) {
        op = toks[pos++].t;
        if (peek('re')) g = (function (re) { return function () { return re; }; })(toks[pos++].v);
        else { h = cmp(); g = (function (h2) { return function () { try { return new RegExp(str(h2())); } catch (e3) { throw bad('that pattern isn’t valid'); } }; })(h); }
        f = (function (a, g2, op2) { return function () { return (op2 === '~') === g2().test(str(a())) ? 1 : 0; }; })(f, g, op); lv = null;
      }
      lval = lv; return f;
    };
    and = binary(match, ['&&'], function (a, b) { return function () { return truthy(a()) && truthy(b()) ? 1 : 0; }; });
    or = binary(and, ['||'], function (a, b) { return function () { return truthy(a()) || truthy(b()) ? 1 : 0; }; });
    expr = function () {
      var f = or(), lv = lval, op, g;
      if (lv && toks[pos] && ['=', '+=', '-=', '*=', '/='].indexOf(toks[pos].t) >= 0) {
        op = toks[pos++].t; g = expr(); lval = null;
        return function () { var v = g(), old; if (op !== '=') { old = num(lv.get()); v = num(v); if (op === '/=' && v === 0) throw bad('division by zero'); v = op === '+=' ? old + v : op === '-=' ? old - v : op === '*=' ? old * v : old / v; } lv.set(v); return v; };
      }
      lval = null; return f;
    };
    body = function () { while (peek('nl')) pos++; return peek('{') ? block() : stmt(); };
    stmt = function () {
      var t = toks[pos], list = [], cnd, a, b, name, arr, save, f;
      if (word('print') || word('printf')) {
        pos++;
        if (toks[pos] && !peek(';') && !peek('}') && !peek('nl')) { list.push(expr()); while (peek(',')) { pos++; list.push(expr()); } }
        if (t.v === 'print') return function () { out += (list.length ? list.map(function (x) { return str(x()); }).join(str(V.OFS)) : F[0]) + '\n'; };
        if (!list.length) throw bad('printf needs a format first, such as printf "%s\\n", $1');
        return function () { var vals = list.map(function (x) { return x(); }); out += fmt(str(vals[0]), vals.slice(1)); };
      }
      if (word('if')) {
        pos++; eat('('); cnd = expr(); eat(')'); a = body(); b = null;
        save = pos; gap();
        if (word('else')) { pos++; b = body(); } else pos = save;
        return function () { if (truthy(cnd())) a(); else if (b) b(); };
      }
      if (word('for')) {
        pos++; eat('('); name = eat('name').v;
        if (!word('in')) throw bad('the only for loop on this practice machine is: for (key in array)');
        pos++; arr = eat('name').v; eat(')'); a = body();
        return function () { var x = A[arr], k; if (!x) return; for (k = 0; k < x.k.length; k++) { V[name] = x.k[k]; a(); } };
      }
      if (word('next')) { pos++; return function () { throw NEXT; }; }      // next: on to the next line, skipping the rules after this one
      if (word('while')) throw bad('while loops aren’t available in this practice machine’s awk');
      f = expr();
      return function () { f(); };
    };
    block = function () {
      var list = [];
      eat('{'); gap();
      while (!peek('}')) {
        if (pos >= toks.length) throw bad('a { is opened and never closed');
        list.push(stmt());
        if (pos >= toks.length) throw bad('a { is opened and never closed');
        if (!peek('}') && !peek(';') && !peek('nl') && toks[pos - 1].t !== '}') throw bad('it doesn’t expect ' + shown() + ' there');
        gap();
      }
      pos++;
      return function () { for (var k = 0; k < list.length; k++) list[k](); };
    };
    gap();
    while (pos < toks.length) {
      rule = { kind: 'main', pat: null, act: null };
      if (word('BEGIN')) { pos++; rule.kind = 'begin'; } else if (word('END')) { pos++; rule.kind = 'end'; } else if (!peek('{')) rule.pat = expr();
      if (peek('{')) rule.act = block(); else if (rule.kind !== 'main') throw bad(rule.kind.toUpperCase() + ' needs something to do, inside { }');
      rules.push(rule); gap();
    }
    if (!rules.length) throw bad('the program is empty. Try \'{print $1}\'');
    // 3. the run: BEGIN, then each line, then END
    keys(preset).forEach(function (k) { V[k] = preset[k]; });
    rules.forEach(function (x) { if (x.kind === 'begin') x.act(); });
    if (rules.some(function (x) { return x.kind !== 'begin'; })) {
      lines(getText()).forEach(function (l) {
        V.NR++; split(l);
        try { rules.forEach(function (x) { if (x.kind !== 'main' || (x.pat && !truthy(x.pat()))) return; if (x.act) x.act(); else out += F[0] + '\n'; }); } catch (e) { if (e !== NEXT) throw e; }
      });
      rules.forEach(function (x) { if (x.kind === 'end') x.act(); });
    }
    return out;
  }
