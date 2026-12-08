  /* ── Networking, Level 4: a web API to talk to, jq for the JSON it sends back, SSH with a config file and tunnels, the SSH server's
     own settings, WireGuard, and DNS answers from a domain's own name server. Nothing here is random: keys and times are worked out. ── */

  /* The shop's API, at api.shop.example. It answers in JSON, as real APIs do, and remembers orders for the length of one run. */
  var API_TOKEN = 'demo-7f3k9q';
  var API_ITEMS = [{ id: 1, name: 'Green tea', price: 4.5 }, { id: 2, name: 'Black tea', price: 3.9 }, { id: 3, name: 'Mint tea', price: 4.2 }];
  P.api = function (method, path, heads, body) {
    var st = this.apiState || (this.apiState = { stock: { 1: 12, 2: 0, 3: 5 }, orders: [{ id: 'A-1001', product: 1, qty: 2, total: 9, status: 'sent' }, { id: 'A-1002', product: 3, qty: 1, total: 4.2, status: 'waiting' }], next: 1003, reports: 0 });
    var J = function (code, obj, extra) { return { code: code, body: obj === null ? '' : JSON.stringify(obj), extra: extra || [] }; };
    var head = function (n) { for (var i = heads.length - 1; i >= 0; i--) if (heads[i].name === n) return heads[i].value; return null; };
    var auth = function () {
      var a = head('authorization'), m = a && /^Bearer\s+(\S+)$/i.exec(a.trim());
      if (!a) return J(401, { error: 'missing token' }, ['www-authenticate: Bearer']);
      return !m || m[1] !== API_TOKEN ? J(401, { error: 'bad token' }, ['www-authenticate: Bearer']) : null;
    };
    var item = function (id) { var p = API_ITEMS.filter(function (x) { return x.id === id; })[0]; return p ? { id: p.id, name: p.name, price: st.price && st.price[p.id] !== undefined ? st.price[p.id] : p.price, stock: st.stock[p.id] } : null; };
    var get = method === 'GET' || method === 'HEAD', q = path.split('?')[0].replace(/\/+$/, '') || '/', m, p, data, err, o;
    if (st.down) return J(st.down, { error: st.down === 503 ? 'down for maintenance' : 'server error' }, st.down === 503 ? ['retry-after: 300'] : []);
    if (q === '/v1/status') return get ? J(200, { status: 'ok', version: '2.4.1' }) : J(405, { error: 'use GET' }, ['allow: GET']);
    if (q === '/v1/products') return get ? J(200, { count: API_ITEMS.length, items: API_ITEMS.map(function (x) { return item(x.id); }) }) : J(405, { error: 'use GET' }, ['allow: GET']);
    if ((m = /^\/v1\/products\/(\d+)$/.exec(q))) { if (!get) return J(405, { error: 'use GET' }, ['allow: GET']); p = item(+m[1]); return p ? J(200, p) : J(404, { error: 'no product ' + m[1] }); }
    if (q === '/v1/orders') {
      if ((err = auth())) return err;
      if (get) return J(200, { count: st.orders.length, orders: st.orders });
      if (method !== 'POST') return J(405, { error: 'use GET or POST' }, ['allow: GET, POST']);
      if (!/^application\/json\b/i.test(head('content-type') || '')) return J(415, { error: 'send JSON, with Content-Type: application/json' });
      try { data = JSON.parse(body || ''); } catch (e) { data = null; }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return J(400, { error: 'the body is not valid JSON' });
      if (data.product === undefined) return J(400, { error: 'product is required' });
      if (data.qty === undefined) return J(400, { error: 'qty is required' });
      if (typeof data.qty !== 'number' || data.qty < 1 || data.qty !== Math.floor(data.qty)) return J(400, { error: 'qty must be a whole number, 1 or more' });
      p = item(+data.product); if (!p) return J(404, { error: 'no product ' + data.product });
      if (p.stock < data.qty) return J(409, { error: p.stock ? 'only ' + p.stock + ' ' + p.name + ' left' : p.name + ' is out of stock' });
      st.stock[p.id] -= data.qty;
      o = { id: 'A-' + st.next++, product: p.id, qty: data.qty, total: Math.round(p.price * data.qty * 100) / 100, status: 'waiting' }; st.orders.push(o);
      return J(201, o, ['location: /v1/orders/' + o.id]);
    }
    if ((m = /^\/v1\/orders\/([A-Za-z0-9-]+)$/.exec(q))) {
      if ((err = auth())) return err;
      o = st.orders.filter(function (x) { return x.id === m[1]; })[0];
      if (!o) return J(404, { error: 'no order ' + m[1] });
      if (get) return J(200, o);
      if (method !== 'DELETE') return J(405, { error: 'use GET or DELETE' }, ['allow: GET, DELETE']);
      if (o.status !== 'waiting') return J(409, { error: o.id + ' has already been sent' });
      st.orders = st.orders.filter(function (x) { return x !== o; }); st.stock[o.product] += o.qty;
      return J(200, { deleted: o.id });
    }
    if (q === '/v1/report') {                            // allowed once a minute: a second call straight after is turned away
      if ((err = auth())) return err;
      st.reports++;
      return st.reports > 1 ? J(429, { error: 'too many requests' }, ['retry-after: 60']) : J(200, { orders: st.orders.length, takings: Math.round(st.orders.reduce(function (t, x) { return t + x.total; }, 0) * 100) / 100 });
    }
    return J(404, { error: 'no such endpoint' });
  };

  /* ── jq: picks things out of JSON. The everyday part of its language: paths, [] to go through a list, |, select, map, length,
     keys, comparisons, and "\(…)" inside text. ── */
  function JqErr(msg, code) { this.msg = msg; this.code = code || 5; }
  var jqType = function (v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'object' ? 'object' : typeof v === 'boolean' ? 'boolean' : typeof v; };
  var jqShow = function (v) { var s = JSON.stringify(v); return s.length > 11 ? s.slice(0, 10) + '...' : s; };
  var jqRank = function (v) { return { 'null': 0, 'boolean': 1, number: 2, string: 3, array: 4, object: 5 }[jqType(v)]; };
  var jqCmp = function (a, b) {
    var ra = jqRank(a), rb = jqRank(b), i, c, ka, kb;
    if (ra !== rb) return ra - rb;
    if (ra === 1) return (a ? 1 : 0) - (b ? 1 : 0);
    if (ra === 2) return a - b;
    if (ra === 3) return a < b ? -1 : a > b ? 1 : 0;
    if (ra === 4) { for (i = 0; i < Math.min(a.length, b.length); i++) if ((c = jqCmp(a[i], b[i]))) return c; return a.length - b.length; }
    if (ra === 5) { ka = Object.keys(a).sort(); kb = Object.keys(b).sort(); if ((c = jqCmp(ka, kb))) return c; for (i = 0; i < ka.length; i++) if ((c = jqCmp(a[ka[i]], b[ka[i]]))) return c; }
    return 0;
  };
  var jqTrue = function (v) { return v !== null && v !== false; };
  function jqTokens(src) {
    var out = [], i = 0, m, rest;
    while (i < src.length) {
      rest = src.slice(i);
      if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
      if ((m = /^\.([A-Za-z_][A-Za-z0-9_]*)/.exec(rest))) out.push({ t: 'field', v: m[1] });
      else if ((m = /^\d+(\.\d+)?/.exec(rest))) out.push({ t: 'num', v: parseFloat(m[0]) });
      else if (rest.charAt(0) === '"') {                   // text, with \(…) parts worked out
        var j = 1, parts = [], cur = '', depth, start;
        while (j < rest.length && rest.charAt(j) !== '"') {
          if (rest.charAt(j) === '\\' && rest.charAt(j + 1) === '(') {
            parts.push(cur); cur = ''; depth = 1; start = j + 2; j += 2;
            while (j < rest.length && depth) { if (rest.charAt(j) === '(') depth++; else if (rest.charAt(j) === ')') depth--; j++; }
            if (depth) throw new JqErr('syntax', 3);
            parts.push({ expr: rest.slice(start, j - 1) }); continue;
          }
          if (rest.charAt(j) === '\\') { j++; cur += ({ n: '\n', t: '\t', '"': '"', '\\': '\\' })[rest.charAt(j)] || rest.charAt(j); j++; continue; }
          cur += rest.charAt(j++);
        }
        if (j >= rest.length) throw new JqErr('syntax', 3);
        parts.push(cur); m = [rest.slice(0, j + 1)]; out.push({ t: 'str', parts: parts });
      }
      else if ((m = /^(==|!=|<=|>=|\/\/|[.|,()\[\]{}:;<>+\-*\/?])/.exec(rest))) out.push({ t: 'op', v: m[0] });
      else if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) out.push({ t: 'name', v: m[0] });
      else if ((m = /^@[a-z]+/.exec(rest))) out.push({ t: 'fmt', v: m[0] });
      else throw new JqErr('syntax', 3);
      i += m[0].length;
    }
    return out;
  }
  function jqParse(src) {
    var ts = jqTokens(src), p = 0;
    var peek = function (v) { return ts[p] && ts[p].t === 'op' && ts[p].v === v; };
    var take = function (v) { if (peek(v)) { p++; return true; } return false; };
    var need = function (v) { if (!take(v)) throw new JqErr('syntax', 3); };
    function pipe() { var a = comma(); while (take('|')) a = { k: 'pipe', a: a, b: comma() }; return a; }
    function comma() { var a = alt(); while (take(',')) a = { k: 'comma', a: a, b: alt() }; return a; }
    function alt() { var a = or(); while (take('//')) a = { k: 'alt', a: a, b: or() }; return a; }
    function or() { var a = and(); while (ts[p] && ts[p].t === 'name' && ts[p].v === 'or') { p++; a = { k: 'or', a: a, b: and() }; } return a; }
    function and() { var a = cmp(); while (ts[p] && ts[p].t === 'name' && ts[p].v === 'and') { p++; a = { k: 'and', a: a, b: cmp() }; } return a; }
    function cmp() { var a = add(), o; if (ts[p] && ts[p].t === 'op' && /^(==|!=|<|>|<=|>=)$/.test(ts[p].v)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: add() }; } return a; }
    function add() { var a = mul(), o; while (peek('+') || peek('-')) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: mul() }; } return a; }
    function mul() { var a = post(), o; while (peek('*') || peek('/')) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: post() }; } return a; }
    function post() {
      var a = prim(), e;
      for (;;) {
        if (ts[p] && ts[p].t === 'field') { a = { k: 'field', of: a, v: ts[p++].v }; continue; }
        if (peek('.') && ts[p + 1] && ts[p + 1].t === 'op' && ts[p + 1].v === '[') { p++; continue; }
        if (take('[')) { if (take(']')) { a = { k: 'each', of: a }; continue; } e = pipe(); need(']'); a = { k: 'index', of: a, at: e }; continue; }
        if (take('?')) { a = { k: 'try', a: a }; continue; }
        return a;
      }
    }
    function prim() {
      var t = ts[p], args, pairs, key;
      if (!t) throw new JqErr('syntax', 3);
      if (t.t === 'field') { p++; return { k: 'field', of: { k: 'dot' }, v: t.v }; }
      if (t.t === 'num') { p++; return { k: 'lit', v: t.v }; }
      if (t.t === 'str') { p++; return { k: 'str', parts: t.parts.map(function (x) { return typeof x === 'string' ? x : jqParse(x.expr); }) }; }
      if (t.t === 'fmt') { p++; return { k: 'call', name: t.v, args: [] }; }
      if (t.t === 'op' && t.v === '.') { p++; if (ts[p] && ts[p].t === 'str') { key = ts[p++]; return { k: 'field', of: { k: 'dot' }, v: key.parts.join('') }; } return { k: 'dot' }; }
      if (t.t === 'op' && t.v === '-') { p++; return { k: 'bin', op: '-', a: { k: 'lit', v: 0 }, b: post() }; }
      if (take('(')) { args = pipe(); need(')'); return args; }
      if (take('[')) { if (take(']')) return { k: 'lit', v: [] }; args = pipe(); need(']'); return { k: 'array', of: args }; }
      if (take('{')) {
        pairs = [];
        if (!take('}')) {
          do {
            t = ts[p++];
            if (!t) throw new JqErr('syntax', 3);
            key = t.t === 'name' ? t.v : t.t === 'str' ? t.parts.join('') : null;
            if (key === null) throw new JqErr('syntax', 3);
            pairs.push({ key: key, val: take(':') ? alt() : { k: 'field', of: { k: 'dot' }, v: key } });
          } while (take(','));
          need('}');
        }
        return { k: 'object', pairs: pairs };
      }
      if (t.t === 'name') {
        p++;
        if (t.v === 'true' || t.v === 'false' || t.v === 'null') return { k: 'lit', v: t.v === 'null' ? null : t.v === 'true' };
        args = [];
        if (take('(')) { do { args.push(pipe()); } while (take(';')); need(')'); }
        return { k: 'call', name: t.v, args: args };
      }
      throw new JqErr('syntax', 3);
    }
    var tree = pipe();
    if (p < ts.length) throw new JqErr('syntax', 3);
    return tree;
  }
  var JQF = {
    length: function (x) { return [x === null ? 0 : typeof x === 'number' ? Math.abs(x) : typeof x === 'boolean' ? (function () { throw new JqErr('boolean (' + x + ') has no length'); })() : typeof x === 'string' || Array.isArray(x) ? x.length : Object.keys(x).length]; },
    keys: function (x) { if (Array.isArray(x)) return [x.map(function (_, i) { return i; })]; if (jqType(x) !== 'object') throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') has no keys'); return [Object.keys(x).sort()]; },
    add: function (x) { var t = null; if (!Array.isArray(x)) throw new JqErr('Cannot iterate over ' + jqType(x)); x.forEach(function (v) { t = t === null ? v : jqBin('+', t, v); }); return [t]; },
    not: function (x) { return [!jqTrue(x)]; },
    first: function (x) { return [Array.isArray(x) ? (x.length ? x[0] : null) : null]; },
    last: function (x) { return [Array.isArray(x) && x.length ? x[x.length - 1] : null]; },
    sort: function (x) { if (!Array.isArray(x)) throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') cannot be sorted, as it is not an array'); return [x.slice().sort(jqCmp)]; },
    unique: function (x) { var s = JQF.sort(x)[0]; return [s.filter(function (v, i) { return !i || jqCmp(v, s[i - 1]) !== 0; })]; },
    reverse: function (x) { return [Array.isArray(x) ? x.slice().reverse() : typeof x === 'string' ? x.split('').reverse().join('') : []]; },
    tostring: function (x) { return [typeof x === 'string' ? x : JSON.stringify(x)]; },
    tonumber: function (x) { if (typeof x === 'number') return [x]; if (typeof x === 'string' && /^-?\d+(\.\d+)?$/.test(x.trim())) return [parseFloat(x)]; throw new JqErr('Cannot parse ' + jqShow(x) + ' as a number'); },
    type: function (x) { return [jqType(x)]; },
    empty: function () { return []; },
    ascii_downcase: function (x) { if (typeof x !== 'string') throw new JqErr('ascii_downcase input must be a string'); return [x.toLowerCase()]; },
    ascii_upcase: function (x) { if (typeof x !== 'string') throw new JqErr('ascii_upcase input must be a string'); return [x.toUpperCase()]; },
    '@csv': function (x) { if (!Array.isArray(x)) throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') cannot be csv-formatted, only an array can be'); return [x.map(function (v) { return typeof v === 'string' ? '"' + v.replace(/"/g, '""') + '"' : v === null ? '' : String(v); }).join(',')]; },
    '@tsv': function (x) { if (!Array.isArray(x)) throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') cannot be tsv-formatted, only an array can be'); return [x.map(function (v) { return v === null ? '' : typeof v === 'string' ? v : String(v); }).join('\t')]; }
  };
  var jqBin = function (op, a, b) {
    if (op === '==') return jqCmp(a, b) === 0; if (op === '!=') return jqCmp(a, b) !== 0;
    if (op === '<') return jqCmp(a, b) < 0; if (op === '>') return jqCmp(a, b) > 0; if (op === '<=') return jqCmp(a, b) <= 0; if (op === '>=') return jqCmp(a, b) >= 0;
    if (op === '+') {
      if (a === null) return b; if (b === null) return a;
      if (typeof a === 'number' && typeof b === 'number') return Math.round((a + b) * 1e10) / 1e10;
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
      if (jqType(a) === 'object' && jqType(b) === 'object') { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
    }
    if (typeof a === 'number' && typeof b === 'number') {
      if (op === '-') return Math.round((a - b) * 1e10) / 1e10; if (op === '*') return Math.round(a * b * 1e10) / 1e10;
      if (op === '/') { if (b === 0) throw new JqErr(jqType(a) + ' (' + jqShow(a) + ') and number (0) cannot be divided because the divisor is zero'); return Math.round(a / b * 1e10) / 1e10; }
    }
    throw new JqErr(jqType(a) + ' (' + jqShow(a) + ') and ' + jqType(b) + ' (' + jqShow(b) + ') cannot be ' + ({ '+': 'added', '-': 'subtracted', '*': 'multiplied', '/': 'divided' })[op]);
  };
  function jqEval(n, x) {
    var out = [], a, b;
    switch (n.k) {
      case 'dot': return [x];
      case 'lit': return [n.v];
      case 'field': return jqEval(n.of, x).map(function (v) { if (v === null) return null; if (jqType(v) !== 'object') throw new JqErr('Cannot index ' + jqType(v) + ' with "' + n.v + '"'); return Object.prototype.hasOwnProperty.call(v, n.v) ? v[n.v] : null; });
      case 'index':
        jqEval(n.of, x).forEach(function (v) { jqEval(n.at, x).forEach(function (i) {
          if (v === null) { out.push(null); return; }
          if (typeof i === 'number') { if (!Array.isArray(v)) throw new JqErr('Cannot index ' + jqType(v) + ' with number'); i = Math.floor(i); if (i < 0) i += v.length; out.push(i >= 0 && i < v.length ? v[i] : null); return; }
          if (typeof i === 'string') { if (jqType(v) !== 'object') throw new JqErr('Cannot index ' + jqType(v) + ' with "' + i + '"'); out.push(Object.prototype.hasOwnProperty.call(v, i) ? v[i] : null); return; }
          throw new JqErr('Cannot index ' + jqType(v) + ' with ' + jqType(i));
        }); });
        return out;
      case 'each':
        jqEval(n.of, x).forEach(function (v) {
          if (Array.isArray(v)) out = out.concat(v);
          else if (jqType(v) === 'object') out = out.concat(Object.keys(v).map(function (k) { return v[k]; }));
          else throw new JqErr('Cannot iterate over ' + jqType(v) + (v === null ? '' : ' (' + jqShow(v) + ')'));
        });
        return out;
      case 'try': try { return jqEval(n.a, x); } catch (e) { if (e instanceof JqErr) return []; throw e; }
      case 'pipe': jqEval(n.a, x).forEach(function (v) { out = out.concat(jqEval(n.b, v)); }); return out;
      case 'comma': return jqEval(n.a, x).concat(jqEval(n.b, x));
      case 'alt': a = []; try { a = jqEval(n.a, x).filter(jqTrue); } catch (e) { if (!(e instanceof JqErr)) throw e; } return a.length ? a : jqEval(n.b, x);
      case 'and': case 'or':
        jqEval(n.a, x).forEach(function (l) { if (n.k === 'and' && !jqTrue(l)) { out.push(false); return; } if (n.k === 'or' && jqTrue(l)) { out.push(true); return; } jqEval(n.b, x).forEach(function (r) { out.push(jqTrue(r)); }); });
        return out;
      case 'bin': a = jqEval(n.a, x); b = jqEval(n.b, x); b.forEach(function (r) { a.forEach(function (l) { out.push(jqBin(n.op, l, r)); }); }); return out;
      case 'array': return [jqEval(n.of, x)];
      case 'object':
        a = [{}];
        n.pairs.forEach(function (pr) { var next = []; jqEval(pr.val, x).forEach(function (v) { a.forEach(function (o) { var c = {}, k; for (k in o) c[k] = o[k]; c[pr.key] = v; next.push(c); }); }); a = next; });
        return a;
      case 'str':
        a = [''];
        n.parts.forEach(function (pt) { if (typeof pt === 'string') { a = a.map(function (s) { return s + pt; }); return; } var next = []; jqEval(pt, x).forEach(function (v) { a.forEach(function (s) { next.push(s + (typeof v === 'string' ? v : JSON.stringify(v))); }); }); a = next; });
        return a;
      case 'call':
        if (n.name === 'select') { if (n.args.length !== 1) throw new JqErr('select/' + n.args.length + ' is not defined', 3); jqEval(n.args[0], x).forEach(function (t) { if (jqTrue(t)) out.push(x); }); return out; }
        if (n.name === 'map') { if (n.args.length !== 1) throw new JqErr('map/' + n.args.length + ' is not defined', 3); return jqEval({ k: 'array', of: { k: 'pipe', a: { k: 'each', of: { k: 'dot' } }, b: n.args[0] } }, x); }
        if (n.name === 'sort_by') { if (!Array.isArray(x)) throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') cannot be sorted, as it is not an array'); return [x.map(function (v, i) { return { v: v, k: jqEval(n.args[0], v), i: i }; }).sort(function (p, q) { return jqCmp(p.k, q.k) || p.i - q.i; }).map(function (e) { return e.v; })]; }
        if (n.name === 'has') { return jqEval(n.args[0], x).map(function (k) { if (Array.isArray(x)) return typeof k === 'number' && k >= 0 && k < x.length; if (jqType(x) !== 'object') throw new JqErr('Cannot check whether ' + jqType(x) + ' has a key'); return Object.prototype.hasOwnProperty.call(x, k); }); }
        if (n.name === 'join') { return jqEval(n.args[0], x).map(function (sep) { if (!Array.isArray(x)) throw new JqErr('Cannot iterate over ' + jqType(x)); return x.map(function (v) { return v === null ? '' : typeof v === 'string' ? v : JSON.stringify(v); }).join(sep); }); }
        if (n.name === 'test') { return jqEval(n.args[0], x).map(function (re) { if (typeof x !== 'string') throw new JqErr(jqType(x) + ' (' + jqShow(x) + ') cannot be matched, as it is not a string'); return new RegExp(re).test(x); }); }
        if (Object.prototype.hasOwnProperty.call(JQF, n.name) && !n.args.length) return JQF[n.name](x);
        throw new JqErr(n.name + '/' + n.args.length + ' is not defined', 3);
    }
    return [x];
  }
  var jqOut = function (v, raw, compact) { return raw && typeof v === 'string' ? v : compact ? JSON.stringify(v) : JSON.stringify(v, null, 2); };

  /* ── WireGuard: keys, a config file, and an interface that a phone can connect to ── */
  var wgKey = function (seed) { return b64enc(sha256('wg:' + seed)).replace(/[^A-Za-z0-9+\/]/g, 'A').slice(0, 43) + '='; };
  var WG_PHONE = wgKey('the phone, public');           // the phone in these lessons: its public key is handed over in phone.pub
  var isWgKey = function (k) { return /^[A-Za-z0-9+\/]{43}=$/.test(String(k || '').trim()); };
  var wgPub = function (priv) { return isWgKey(priv) ? wgKey('public of ' + String(priv).trim()) : null; };
  var wgConf = function (text) {
    var cfg = { iface: {}, peers: [], bad: null }, cur = null, m;
    lines(text).forEach(function (l) {
      l = l.replace(/#.*$/, '').trim(); if (!l || cfg.bad) return;
      if ((m = /^\[(\w+)\]$/.exec(l))) { if (/^peer$/i.test(m[1])) { cur = {}; cfg.peers.push(cur); } else if (/^interface$/i.test(m[1])) cur = cfg.iface; else cfg.bad = l; return; }
      if ((m = /^(\w+)\s*=\s*(.*)$/.exec(l)) && cur) cur[m[1].toLowerCase()] = m[2].trim(); else cfg.bad = l;
    });
    return cfg;
  };
  var ipNum = function (ip) { var p = String(ip).split('.').map(Number); return p.length === 4 && p.every(function (x) { return x >= 0 && x <= 255; }) ? ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0 : null; };
  var inCidr = function (ip, cidr) { var m = /^([\d.]+)(?:\/(\d+))?$/.exec(String(cidr).trim()), a = ipNum(ip), b, bits, mask; if (!m || a === null || (b = ipNum(m[1])) === null) return false; bits = m[2] === undefined ? 32 : +m[2]; mask = bits ? (0xffffffff << (32 - bits)) >>> 0 : 0; return ((a & mask) >>> 0) === ((b & mask) >>> 0); };
  /* Whether the phone gets through: its own config must name this machine's key and port, this machine must know the phone's key,
     the phone's address must be one this machine allows from it, and the firewall must let the port in. */
  P.wgPeer = function (name, peer) {
    var cfg = this.wg[name], ph = this.node('~/phone.conf'), pc, port = cfg.iface.listenport || '51820', addr, self = this;
    if (!ph || ph.t !== 'f' || String(peer.publickey).trim() !== WG_PHONE) return false;
    pc = wgConf(ph.data); if (!pc.peers.length || !pc.iface.address) return false;
    if (String(pc.peers[0].publickey || '').trim() !== wgPub(cfg.iface.privatekey)) return false;
    if (!new RegExp(':' + port + '$').test(String(pc.peers[0].endpoint || '').trim())) return false;
    addr = String(pc.iface.address).split('/')[0].trim();
    if (!String(peer.allowedips || '').split(',').some(function (c) { return inCidr(addr, c); })) return false;
    if (this.fw.on && !this.fw.rules.some(function (r) { return r.act === 'ALLOW' && String(r.port) === String(port) && !r.from && r.proto !== 'tcp'; })) return false;
    return self === this;
  };

  /* ── SSH: the client's config file, and the server's own settings ── */
  P.sshConfig = function (alias) {                     // the settings ~/.ssh/config gives for a name, or null
    var f = this.node('~/.ssh/config'), found = null, on = false, m;
    if (!f || f.t !== 'f') return null;
    if (f.mode & 18) throw new Fail('Bad owner or permissions on ' + HOME + '/.ssh/config', 255);
    lines(f.data).forEach(function (l) {
      l = l.replace(/#.*$/, '').trim(); if (!l) return;
      m = /^(\w+)\s*(?:=\s*|\s+)(.*)$/.exec(l); if (!m) return;
      if (/^host$/i.test(m[1])) { on = m[2].split(/\s+/).some(function (p) { return p === alias || p === '*'; }); if (on && !found) found = {}; return; }
      if (on && found && !has(found, m[1].toLowerCase())) found[m[1].toLowerCase()] = m[2].trim();
    });
    return found;
  };
  var SSHD = '# This is the sshd server system-wide configuration file.  See\n# sshd_config(5) for more information.\n\nInclude /etc/ssh/sshd_config.d/*.conf\n\n#Port 22\n#PermitRootLogin prohibit-password\n#PubkeyAuthentication yes\n#PasswordAuthentication yes\n#PermitEmptyPasswords no\nKbdInteractiveAuthentication no\nUsePAM yes\nX11Forwarding yes\nPrintMotd no\nAcceptEnv LANG LC_*\nSubsystem sftp /usr/lib/openssh/sftp-server\n';
  var SSHD_KEYS = { port: '22', permitrootlogin: 'without-password', pubkeyauthentication: 'yes', passwordauthentication: 'yes', permitemptypasswords: 'no', kbdinteractiveauthentication: 'no', usepam: 'yes', x11forwarding: 'yes', printmotd: 'no', maxauthtries: '6', allowusers: '', include: '', acceptenv: '', subsystem: '' };
  P.sshdRead = function () {                            // -> { set: settings in force, bad: [line numbers and words it can't read] }
    var f = this.node('/etc/ssh/sshd_config'), set = {}, bad = [], k;
    for (k in SSHD_KEYS) set[k] = SSHD_KEYS[k];
    if (!f) return { set: set, bad: [], missing: true };
    lines(f.data).forEach(function (l, i) {
      var m; l = l.replace(/#.*$/, '').trim(); if (!l) return;
      m = /^(\w+)\s+(.*)$/.exec(l); if (!m) { bad.push({ n: i + 1, w: l.split(/\s+/)[0] }); return; }
      k = m[1].toLowerCase(); if (!has(SSHD_KEYS, k)) { bad.push({ n: i + 1, w: m[1] }); return; }
      if (k === 'permitrootlogin' && m[2].trim() === 'prohibit-password') m[2] = 'without-password';
      if (!set['@' + k]) { set[k] = m[2].trim().toLowerCase(); set['@' + k] = true; }     // the first one given wins, as in sshd
    });
    return { set: set, bad: bad };
  };
  var sshdText = function (sim) { var f = sim.node('/etc/ssh/sshd_config'); return f ? f.data : ''; };

  Object.assign(CMDS, {
    jq: function (args, stdin, res) {
      var o = parse(args, 'jq', 'rcen', '', { '--raw-output': 'r', '--compact-output': 'c', '--exit-status': 'e', '--null-input': 'n' }), filter = o.rest[0], files = o.rest.slice(1), text, docs = [], tree, out = [], last = null;
      if (filter === undefined) throw new Fail('Usage:\tjq [OPTIONS] FILTER [FILES...]\nTry: jq \'.\' file.json, or curl … | jq \'.name\'', 2);
      try { tree = jqParse(filter); } catch (e) { if (e instanceof JqErr) throw new Fail('jq: error: syntax error at <top-level>, line 1:\n' + filter + '\njq: 1 compile error', 3); throw e; }
      text = o.f.n ? 'null' : this.input(files, stdin, 'jq');
      if (text.trim() !== '') {
        try { docs = [JSON.parse(text)]; }
        catch (e) { try { docs = lines(text).filter(function (l) { return l.trim(); }).map(function (l) { return JSON.parse(l); }); } catch (e2) { throw new Fail('jq: parse error: Invalid numeric literal at line 1, column ' + Math.min(text.length, 1 + text.search(/[^\s{\["0-9.\-]/)), 2); } }
      }
      try { docs.forEach(function (d) { jqEval(tree, d).forEach(function (v) { out.push(jqOut(v, o.f.r, o.f.c)); last = v; }); }); }
      catch (e) {
        if (!(e instanceof JqErr)) throw e;
        if (e.code === 3) throw new Fail('jq: error: ' + e.msg + ' at <top-level>, line 1:\n' + filter + '\njq: 1 compile error', 3);
        res.out = out.length ? unlines(out) : ''; throw new Fail('jq: error (at <stdin>:1): ' + e.msg, 5);
      }
      if (o.f.e && !jqTrue(last)) { res.out = out.length ? unlines(out) : ''; throw new Fail('', last === null && !out.length ? 4 : 1); }
      return out.length ? unlines(out) : '';
    },
    wg: function (args, stdin) {
      var sub = args[0] || 'show', self = this, names, k;
      if (sub === 'genkey') { this.wgn = (this.wgn || 0) + 1; return wgKey('private ' + this.wgn) + '\n'; }
      if (sub === 'pubkey') { k = wgPub(stdin); if (!k) throw new Fail('wg: Key is not the correct length or format', 1); return k + '\n'; }
      if (sub !== 'show') throw new Fail('Invalid subcommand: `' + sub + '\'\nUsage: wg <cmd> [<args>]\n  show, genkey and pubkey are the ones this practice machine knows');
      if (!this.su) throw new Fail('Unable to access interface: Operation not permitted', 1);
      names = keys(this.wg || {}); if (args[1] && args[1] !== 'all') { if (names.indexOf(args[1]) < 0) throw new Fail('Unable to access interface: No such device', 1); names = [args[1]]; }
      if (args[2] === 'public-key') return names.map(function (n) { return wgPub(self.wg[n].iface.privatekey); }).join('\n') + (names.length ? '\n' : '');
      if (args[2] === 'listen-port') return names.map(function (n) { return self.wg[n].iface.listenport || '51820'; }).join('\n') + (names.length ? '\n' : '');
      return names.map(function (n) {
        var c = self.wg[n], out = ['interface: ' + n, '  public key: ' + wgPub(c.iface.privatekey), '  private key: (hidden)', '  listening port: ' + (c.iface.listenport || '51820')];
        c.peers.forEach(function (peer) {
          var on = self.wgPeer(n, peer);
          out.push('', 'peer: ' + String(peer.publickey).trim());
          if (on) out.push('  endpoint: 198.51.100.200:41641');
          out.push('  allowed ips: ' + String(peer.allowedips || '(none)').split(',').map(function (x) { return x.trim(); }).join(', '));
          if (on) out.push('  latest handshake: 14 seconds ago', '  transfer: 2.18 KiB received, 1.04 KiB sent');
        });
        return unlines(out);
      }).join('\n');
    },
    'wg-quick': function (args, stdin, res) {
      var sub = args[0], name = (args[1] || '').replace(/^\/etc\/wireguard\//, '').replace(/\.conf$/, ''), path = '/etc/wireguard/' + name + '.conf', f, cfg, err = [], bad;
      if ((sub !== 'up' && sub !== 'down') || !name) throw new Fail('Usage: wg-quick [ up | down ] [ CONFIG_FILE | INTERFACE ]', 1);
      if (!this.su) throw new Fail('wg-quick must be run as root. Try again with sudo: sudo wg-quick ' + sub + ' ' + name, 1);
      this.wg = this.wg || {};
      if (sub === 'down') { if (!this.wg[name]) throw new Fail('wg-quick: `' + name + '\' is not a WireGuard interface', 1); delete this.wg[name]; return '[#] ip link delete dev ' + name + '\n'; }
      f = this.node(path);
      if (!f || f.t !== 'f') throw new Fail('wg-quick: `' + path + '\' does not exist', 1);
      if (this.wg[name]) throw new Fail('wg-quick: `' + name + '\' already exists', 1);
      if (f.mode & 7) err.push('Warning: `' + path + '\' is world accessible');
      cfg = wgConf(f.data);
      bad = cfg.bad ? 'Line unrecognized: `' + cfg.bad + '\'' : !isWgKey(cfg.iface.privatekey) ? 'Key is not the correct length or format: `' + (cfg.iface.privatekey || '') + '\'' : null;
      cfg.peers.forEach(function (pr) { if (!bad && !isWgKey(pr.publickey)) bad = 'Key is not the correct length or format: `' + (pr.publickey || '') + '\''; });
      if (bad) throw new Fail(err.concat(['[#] ip link add ' + name + ' type wireguard', '[#] wg setconf ' + name + ' /dev/fd/63', bad, 'Configuration parsing error', '[#] ip link delete dev ' + name]).join('\n'), 1);
      this.wg[name] = cfg;
      if (err.length) res.err.push(err.join('\n'));
      return unlines(['[#] ip link add ' + name + ' type wireguard', '[#] wg setconf ' + name + ' /dev/fd/63'].concat(String(cfg.iface.address || '').split(',').filter(function (a) { return a.trim(); }).map(function (a) { return '[#] ip -4 address add ' + a.trim() + ' dev ' + name; }), ['[#] ip link set mtu 1420 up dev ' + name]));
    },
    sshd: function (args) {
      var o = parse(args, 'sshd', 'tTD', 'f'), r, out = [], k;
      if (!o.f.t && !o.f.T) throw new Fail('sshd: the server is already running as a service. Test its settings with sudo sshd -t, or list them with sudo sshd -T');
      if (!this.su) throw new Fail('sshd: no hostkeys available -- exiting.\n(Reading the server’s keys needs root: sudo sshd -t)', 1);
      r = this.sshdRead();
      if (r.bad.length) throw new Fail(r.bad.map(function (b) { return '/etc/ssh/sshd_config: line ' + b.n + ': Bad configuration option: ' + b.w; }).join('\n') + '\n/etc/ssh/sshd_config: terminating, ' + r.bad.length + ' bad configuration options', 255);
      if (o.f.t) return '';
      for (k in SSHD_KEYS) if (r.set[k] && ['include', 'acceptenv', 'subsystem', 'allowusers'].indexOf(k) < 0) out.push(k + ' ' + r.set[k]);
      if (r.set.allowusers) out.push('allowusers ' + r.set.allowusers);
      return unlines(out.sort());
    }
  });
  OPTIONAL.jq = 'jq'; CATALOGUE.jq = '1.7.1';
  OPTIONAL.wg = 'wireguard-tools'; OPTIONAL['wg-quick'] = 'wireguard-tools'; CATALOGUE['wireguard-tools'] = '1.0.20210914';
