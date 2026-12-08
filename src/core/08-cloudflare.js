  /* ── Cloudflare Workers: an imitation of the runtime, so a Worker really answers requests ──
     The Worker runs in the same interpreter as the JavaScript course. env can hold plain settings, KV namespaces and D1 databases (real SQL, on the SQL engine). */
  var CF = (function () {
    var ORIGIN = 'https://my-worker.example.workers.dev';
    var TEXTS = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Content', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
    var lower = function (h) { var o = {}; Object.keys(h || {}).forEach(function (k) { o[k.toLowerCase()] = String(h[k]); }); return o; };
    var fromHeaders = function (h) { var o = {}; if (!h) return o; if (typeof h.forEach === 'function' && typeof h.get === 'function') h.forEach(function (v, k) { o[String(k).toLowerCase()] = String(v); }); else return lower(h); return o; };
    function Res(body, init) {
      if (!(this instanceof Res)) throw new TypeError("Response has to be created with new: new Response(…)");
      init = init || {};
      var waiting = !!body && typeof body.then === 'function';
      this._b = body === undefined || body === null ? '' : typeof body === 'string' ? body : waiting ? '[object Promise]' : typeof body === 'object' ? '[object Object]' : String(body);
      this._obj = waiting ? 'promise' : body !== null && typeof body === 'object';
      this.status = init.status === undefined ? 200 : +init.status; this.ok = this.status >= 200 && this.status < 300;
      this._h = fromHeaders(init.headers);
      this.headers = { get: (function (k) { var v = this._h[String(k).toLowerCase()]; return v === undefined ? null : v; }).bind(this), set: (function (k, v) { this._h[String(k).toLowerCase()] = String(v); }).bind(this), has: (function (k) { return String(k).toLowerCase() in this._h; }).bind(this),
        delete: (function (k) { delete this._h[String(k).toLowerCase()]; }).bind(this), forEach: (function (fn) { var h = this._h; Object.keys(h).forEach(function (k) { fn(h[k], k); }); }).bind(this) };
      this.body = this._b;                                // so that new Response(res.body, res) makes a copy whose headers can be changed
    }
    Res.json = function (data, init) { init = init || {}; var h = fromHeaders(init.headers); if (!h['content-type']) h['content-type'] = 'application/json'; return new Res(JSON.stringify(data === undefined ? null : data), { status: init.status, headers: h }); };
    Res.redirect = function (url, status) { return new Res(null, { status: status || 302, headers: { location: String(url) } }); };
    Res.prototype.json = function () { var b = this._b; return Promise.resolve().then(function () { return JSON.parse(b); }); };
    Res.prototype.text = function () { return Promise.resolve(this._b); };
    function Req(url, init) {
      init = init || {};
      this.url = String(url); this.method = String(init.method || 'GET').toUpperCase();
      var h = lower(init.headers), b = init.body === undefined || init.body === null ? '' : String(init.body);
      this.headers = { get: function (k) { var v = h[String(k).toLowerCase()]; return v === undefined ? null : v; }, has: function (k) { return String(k).toLowerCase() in h; } };
      this.json = function () { return Promise.resolve().then(function () { if (b === '') throw new SyntaxError('Unexpected end of JSON input'); return JSON.parse(b); }); };
      this.text = function () { return Promise.resolve(b); };
      this.body = b === '' ? null : b;                     // a stream in a real Worker; here the text itself, which put() and new Response() accept
    }
    function Hdrs(init) {                                  // new Headers(): enough of it for building a response
      if (!(this instanceof Hdrs)) throw new TypeError("Headers has to be created with new: new Headers()");
      this._h = fromHeaders(init && init._h ? init._h : init);
    }
    Hdrs.prototype.get = function (k) { var v = this._h[String(k).toLowerCase()]; return v === undefined ? null : v; };
    Hdrs.prototype.set = function (k, v) { this._h[String(k).toLowerCase()] = String(v); };
    Hdrs.prototype.append = function (k, v) { k = String(k).toLowerCase(); this._h[k] = k in this._h ? this._h[k] + ', ' + v : String(v); };
    Hdrs.prototype.has = function (k) { return String(k).toLowerCase() in this._h; };
    Hdrs.prototype.delete = function (k) { delete this._h[String(k).toLowerCase()]; };
    Hdrs.prototype.forEach = function (fn) { var h = this._h; Object.keys(h).forEach(function (k) { fn(h[k], k); }); };
    function kv(store, now) {                             // a KV namespace: text values by key. `now` gives the pretend clock, in seconds
      var data = {}, meta = {}, dies = {}; Object.keys(store || {}).forEach(function (k) { data[k] = String(store[k]); });
      now = now || function () { return 0; };
      var has = function (k) { if (Object.prototype.hasOwnProperty.call(dies, k) && dies[k] <= now()) { delete data[k]; delete meta[k]; delete dies[k]; } return Object.prototype.hasOwnProperty.call(data, k); };
      var kind = function (t) { return t && typeof t === 'object' ? t.type : t; };
      var read = function (key, type) { var v = has(key) ? data[key] : null; return v !== null && kind(type) === 'json' ? JSON.parse(v) : v; };
      return {
        get: function (key, type) { return Promise.resolve().then(function () { return read(key, type); }); },
        getWithMetadata: function (key, type) { return Promise.resolve().then(function () { var v = read(key, type); return { value: v, metadata: v !== null && meta[key] !== undefined ? meta[key] : null }; }); },
        put: function (key, value, o) {
          if (typeof key !== 'string' || key === '') return Promise.reject(new TypeError('KV needs a key, as text'));
          o = o || {};
          if (o.expirationTtl !== undefined && !(+o.expirationTtl >= 60)) return Promise.reject(new Error('KV PUT failed: 400 Invalid expiration_ttl of ' + o.expirationTtl + '. Expiration TTL must be at least 60.'));
          if (o.expiration !== undefined && !(+o.expiration >= now() + 60)) return Promise.reject(new Error('KV PUT failed: 400 Invalid expiration of ' + o.expiration + '. Expiration times must be at least 60 seconds in the future.'));
          data[key] = typeof value === 'string' ? value : value !== null && typeof value === 'object' ? '[object Object]' : String(value);
          delete dies[key]; delete meta[key];
          if (o.expirationTtl !== undefined) dies[key] = now() + (+o.expirationTtl); else if (o.expiration !== undefined) dies[key] = +o.expiration;
          if (o.metadata !== undefined) meta[key] = JSON.parse(JSON.stringify(o.metadata));
          return Promise.resolve();
        },
        delete: function (key) { delete data[key]; delete meta[key]; delete dies[key]; return Promise.resolve(); },
        _dump: function () { var o = {}; Object.keys(data).sort().forEach(function (k) { if (has(k)) o[k] = data[k]; }); return o; },
        _left: function () { var o = {}; Object.keys(data).forEach(function (k) { if (has(k) && Object.prototype.hasOwnProperty.call(dies, k)) o[k] = dies[k] - now(); }); return o; },      // seconds each key has left, for the keys that expire
        list: function (o) {
          o = o || {};
          var p = o.prefix || '', lim = Math.max(1, Math.min(1000, +o.limit || 1000)), from = o.cursor ? +o.cursor || 0 : 0;
          var all = Object.keys(data).filter(function (k) { return has(k) && k.indexOf(p) === 0; }).sort(), page = all.slice(from, from + lim), more = from + lim < all.length;
          var out = { keys: page.map(function (k) { var e = { name: k }; if (k in dies) e.expiration = dies[k]; if (meta[k] !== undefined) e.metadata = meta[k]; return e; }), list_complete: !more };
          if (more) out.cursor = String(from + lim);
          return Promise.resolve(out);
        }
      };
    }
    function r2(store) {                                  // an R2 bucket: whole objects by key
      var data = {}, size = function (t) { try { return unescape(encodeURIComponent(t)).length; } catch (e) { return t.length; } };
      Object.keys(store || {}).forEach(function (k) { var v = store[k]; data[k] = v && typeof v === 'object' ? { body: String(v.body), http: v.type ? { contentType: v.type } : {}, custom: {} } : { body: String(v), http: {}, custom: {} }; });
      var info = function (k) { var d = data[k], n = 0, i; for (i = 0; i < d.body.length; i++) n = (n * 31 + d.body.charCodeAt(i)) >>> 0; return { key: k, size: size(d.body), etag: ('0000000' + n.toString(16)).slice(-8), httpMetadata: d.http, customMetadata: d.custom, uploaded: new Date(1796630400000) }; };
      var own = function (k) { return Object.prototype.hasOwnProperty.call(data, k); };
      return {
        head: function (key) { return Promise.resolve(own(key) ? info(key) : null); },
        get: function (key) {
          if (!own(key)) return Promise.resolve(null);
          var o = info(key), body = data[key].body;
          o.body = body; o.text = function () { return Promise.resolve(body); }; o.json = function () { return Promise.resolve().then(function () { return JSON.parse(body); }); };
          return Promise.resolve(o);
        },
        put: function (key, value, o) {
          if (typeof key !== 'string' || key === '') return Promise.reject(new TypeError('R2 needs a key, as text'));
          if (value && typeof value.then === 'function') return Promise.reject(new TypeError('R2 was given a promise to store. Put `await` in front of the value, or pass `request.body` itself.'));
          o = o || {};
          data[key] = { body: value === null || value === undefined ? '' : typeof value === 'string' ? value : typeof value === 'object' ? '[object Object]' : String(value), http: Object.assign({}, o.httpMetadata || {}), custom: Object.assign({}, o.customMetadata || {}) };
          return Promise.resolve(info(key));
        },
        delete: function (key) { (Array.isArray(key) ? key : [key]).forEach(function (k) { delete data[k]; }); return Promise.resolve(); },
        list: function (o) {
          o = o || {};
          var p = o.prefix || '', lim = Math.max(1, Math.min(1000, +o.limit || 1000)), from = o.cursor ? +o.cursor || 0 : 0;
          var all = Object.keys(data).filter(function (k) { return k.indexOf(p) === 0; }).sort(), page = all.slice(from, from + lim), more = from + lim < all.length;
          var out = { objects: page.map(info), truncated: more, delimitedPrefixes: [] };
          if (more) out.cursor = String(from + lim);
          return Promise.resolve(out);
        }
      };
    }
    function d1(SQL, setup, opened) {                     // a D1 database: SQLite, behind D1's prepare / bind / all / first / run
      var db = new SQL.Database(); if (opened) opened.push(db); if (setup) db.run(setup);
      var rows = function (sql, args) {
        var st, out = [];
        if (/^\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|END)\b/i.test(sql)) throw new Error('D1_ERROR: D1 doesn’t take ' + sql.trim().split(/\s+/)[0].toUpperCase() + '. To run several statements as one transaction, hand them to batch()');
        try { st = db.prepare(sql); st.bind((args || []).map(function (a) { return a === undefined ? null : typeof a === 'boolean' ? (a ? 1 : 0) : a; })); while (st.step()) out.push(st.getAsObject()); st.free(); }
        catch (e) { throw new Error('D1_ERROR: ' + ((e && e.message) || e)); }
        return out;
      };
      var done = function (sql, args) { var r = rows(sql, args), id = db.exec('SELECT last_insert_rowid()'); return { results: r, success: true, meta: { changes: db.getRowsModified(), last_row_id: id[0] ? id[0].values[0][0] : 0 } }; };
      var stmt = function (sql, args) {
        return {
          bind: function () { return stmt(sql, Array.prototype.slice.call(arguments)); },
          all: function () { return Promise.resolve().then(function () { return { results: rows(sql, args), success: true, meta: {} }; }); },
          first: function (col) { return Promise.resolve().then(function () { var r = rows(sql, args)[0]; return r === undefined ? null : col ? r[col] : r; }); },
          run: function () { return Promise.resolve().then(function () { return done(sql, args); }); },
          _now: function () { return done(sql, args); },
          raw: function () { return Promise.resolve().then(function () { return rows(sql, args).map(function (r) { return Object.keys(r).map(function (k) { return r[k]; }); }); }); }
        };
      };
      return { prepare: function (sql) { if (typeof sql !== 'string') throw new TypeError('prepare needs the SQL as text'); return stmt(sql, []); }, exec: function (sql) { return Promise.resolve().then(function () { try { db.run(sql); } catch (e) { throw new Error('D1_ERROR: ' + ((e && e.message) || e)); } return { count: 1 }; }); },
        batch: function (list) {
          return Promise.resolve().then(function () {
            if (!Array.isArray(list) || list.some(function (x) { return !x || typeof x._now !== 'function'; })) throw new TypeError('batch needs a list of prepared statements: env.DB.batch([first, second])');
            var out = [], i;
            db.run('BEGIN');
            try { for (i = 0; i < list.length; i++) out.push(list[i]._now()); db.run('COMMIT'); }
            catch (e) { try { db.run('ROLLBACK'); } catch (e2) { } throw e; }
            return out;
          });
        } };
    }
    /* ── Durable Objects: one instance of a class for each name, with storage of its own ──
       env.ROOMS.getByName("kitchen") (or get(idFromName(…))) hands back a stub. Calling a method on the stub runs it on that one instance,
       which is made the first time it's needed and then kept for the rest of the run. Arguments and answers are copied, as they are when
       they really travel between a Worker and an object. ctx.storage has the async and the synchronous key-value APIs, SQL (one SQLite
       database per object) and alarms, which go off when the practice clock reaches them. */
    var copyVal = function (v) { if (v === undefined || v === null || typeof v !== 'object' || v instanceof Res || v instanceof Req) return v; try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } };
    function doState(id, SQL, opened) {
      var data = {}, alarmAt = null, db = null;
      var keys = function (o) { o = o || {}; var p = o.prefix || '', ks = Object.keys(data).filter(function (k) { return k.indexOf(p) === 0 && (o.start === undefined || k >= o.start) && (o.end === undefined || k < o.end); }).sort(); if (o.reverse) ks.reverse(); return o.limit ? ks.slice(0, o.limit) : ks; };
      var kvApi = {
        get: function (k) { if (Array.isArray(k)) { var m = new Map(); k.forEach(function (x) { if (Object.prototype.hasOwnProperty.call(data, x)) m.set(x, copyVal(data[x])); }); return m; } return Object.prototype.hasOwnProperty.call(data, k) ? copyVal(data[k]) : undefined; },
        put: function (k, v) { if (k && typeof k === 'object') { Object.keys(k).forEach(function (x) { data[x] = copyVal(k[x]); }); return; } if (v === undefined) throw new TypeError('A value has to be given: storage.put(key, value)'); data[String(k)] = copyVal(v); },
        delete: function (k) { if (Array.isArray(k)) { var n = 0; k.forEach(function (x) { if (Object.prototype.hasOwnProperty.call(data, x)) { n++; delete data[x]; } }); return n; } var had = Object.prototype.hasOwnProperty.call(data, k); delete data[k]; return had; },
        list: function (o) { var m = new Map(); keys(o).forEach(function (k) { m.set(k, copyVal(data[k])); }); return m; }
      };
      var later = function (fn) { return new Promise(function (resolve, reject) { try { resolve(fn()); } catch (e) { reject(e); } }); };
      var sql = {
        exec: function (query) {
          var args = Array.prototype.slice.call(arguments, 1), rows = [], cols = [], st, written;
          if (!SQL) throw new Error('SQL storage isn’t available in this lesson');
          if (!db) { db = new SQL.Database(); if (opened) opened.push(db); }
          try {
            var many = String(query).trim().replace(/;\s*$/, '').indexOf(';') >= 0;
            if (many && !args.length) db.run(query);
            else { st = db.prepare(query); st.bind(args.map(function (a) { return a === undefined ? null : typeof a === 'boolean' ? (a ? 1 : 0) : a; })); while (st.step()) rows.push(st.getAsObject()); cols = st.getColumnNames(); st.free(); }
          } catch (e) { throw new Error('SQLITE_ERROR: ' + ((e && e.message) || e)); }
          written = db.getRowsModified();
          var i = 0, cur = {
            toArray: function () { var r = rows.slice(i); i = rows.length; return r; },
            one: function () { if (rows.length !== 1) throw new Error('Expected exactly one result from SQL query, but got ' + (rows.length ? rows.length + ' results' : 'no results') + '.'); return rows[0]; },
            raw: function () { var r = rows.map(function (x) { return cols.map(function (c) { return x[c]; }); }); r.toArray = function () { return r.slice(); }; return r; },
            next: function () { return i < rows.length ? { done: false, value: rows[i++] } : { done: true, value: undefined }; },
            columnNames: cols, rowsRead: rows.length, rowsWritten: written
          };
          if (typeof Symbol !== 'undefined') cur[Symbol.iterator] = function () { return cur; };
          return cur;
        }
      };
      var storage = {
        get: function (k) { return later(function () { return kvApi.get(k); }); }, put: function (k, v) { return later(function () { kvApi.put(k, v); }); },
        delete: function (k) { return later(function () { return kvApi.delete(k); }); }, list: function (o) { return later(function () { return kvApi.list(o); }); },
        deleteAll: function () { return later(function () { data = {}; alarmAt = null; }); },
        kv: kvApi, sql: sql,
        setAlarm: function (t) { return later(function () { alarmAt = +(t instanceof Date ? t.getTime() : t); }); },
        getAlarm: function () { return later(function () { return alarmAt; }); },
        deleteAlarm: function () { return later(function () { alarmAt = null; }); },
        transactionSync: function (fn) { if (!db && SQL) { db = new SQL.Database(); if (opened) opened.push(db); } if (db) db.run('SAVEPOINT tx'); try { var r = fn(); if (db) db.run('RELEASE tx'); return r; } catch (e) { if (db) { db.run('ROLLBACK TO tx'); db.run('RELEASE tx'); } throw e; } }
      };
      var gate = Promise.resolve();
      return { id: id, storage: storage, waitUntil: function () { },
        blockConcurrencyWhile: function (fn) { var p = later(fn); gate = gate.then(function () { return p; }); return p; },      // calls wait until it's done
        _ready: function () { return gate; }, _alarm: function () { return alarmAt; }, _ring: function () { alarmAt = null; } };
    }
    function doSpace(cls, getClass, env, SQL, opened) {
      var objs = {}, made = 0;
      var idOf = function (key) { var h = sha256(bytesOf('do:' + cls + ':' + key)), x = '', i; for (i = 0; i < 32; i++) x += (h[i] + 256).toString(16).slice(1); return { name: key, toString: function () { return x; }, equals: function (o) { return !!o && String(o) === x; } }; };
      var obj = function (id) {
        var k = String(id);
        if (!objs[k]) objs[k] = { state: doState(id, SQL, opened), inst: null };
        if (!objs[k].inst) {
          var C = getClass(cls);
          if (typeof C !== 'function') throw new TypeError('NODOCLASS:' + cls);
          objs[k].inst = new C(objs[k].state, env);
          if (!objs[k].inst.ctx) objs[k].inst.ctx = objs[k].state;      // a class with no constructor of its own: the interpreter's default one doesn't pass these on
          if (!objs[k].inst.env) objs[k].inst.env = env;
        }
        return objs[k];
      };
      var stub = function (id) {
        if (!id || typeof id.toString !== 'function' || id.name === undefined && !/^[0-9a-f]{64}$/.test(String(id))) throw new TypeError('get() needs an id: env.' + cls + '.get(env.' + cls + '.idFromName("…")), or use getByName("…")');
        var t = { id: id, name: id.name };
        return new Proxy(t, { get: function (tt, p) {
          if (Object.prototype.hasOwnProperty.call(tt, p)) return tt[p];
          if (p === 'then' || typeof p === 'symbol') return undefined;
          return function () {
            var args = Array.prototype.map.call(arguments, copyVal);
            return Promise.resolve().then(function () { var o = obj(id); return o.state._ready().then(function () { var f = o.inst[p]; if (typeof f !== 'function') throw new TypeError('NODOMETHOD:' + String(p)); return f.apply(o.inst, args); }); }).then(copyVal);
          };
        } });
      };
      return {
        idFromName: function (n) { return idOf(String(n)); }, newUniqueId: function () { return idOf('unique:' + (++made)); },
        idFromString: function (x) { var k; for (k in objs) if (k === String(x)) return objs[k].state.id; return { name: undefined, toString: function () { return String(x); }, equals: function (o) { return String(o) === String(x); } }; },
        get: function (id) { return stub(id); }, getByName: function (n) { return stub(idOf(String(n))); },
        _ring: function (ms) {                            // the alarms that are due by now, each run once, in turn
          var due = Object.keys(objs).filter(function (k) { var a = objs[k].state._alarm(); return a !== null && a <= ms; });
          return due.reduce(function (p, k) { return p.then(function () { var o = obj(objs[k].state.id); o.state._ring(); return o.state._ready().then(function () { if (typeof o.inst.alarm === 'function') return o.inst.alarm({ retryCount: 0, isRetry: false }); }); }); }, Promise.resolve());
        },
        _sleep: function () { Object.keys(objs).forEach(function (k) { objs[k].inst = null; }); }      // idle objects are put away: what's in memory goes, and storage stays
      };
    }
    var spec = function (r) {                             // "GET /path", "/path" or { method, path, body, headers }
      if (r && r.cron) return { cron: String(r.cron) };
      if (r && r.wait) return { wait: +r.wait };
      if (r && r.queue) return { queue: String(r.queue) };
      var q0 = typeof r === 'string' && /^\s*queue\s+(\S+)\s*$/i.exec(r); if (q0) return { queue: q0[1] };
      var c = typeof r === 'string' && /^\s*cron\s+(\S.*?)\s*$/i.exec(r), w = typeof r === 'string' && /^\s*wait\s+(\d+)\s*$/i.exec(r);
      if (c) return { cron: c[1] };
      if (w) return { wait: +w[1] };
      if (typeof r === 'string') {                        // "POST /path {json} | Header: value | Header: value": the body and the headers are optional
        var m = /^\s*(?:([A-Za-z]+)\s+)?(\/\S*)\s*(.*)$/.exec(r), o, bits;
        if (!m) return { method: 'GET', path: '/', headers: {} };
        o = { method: (m[1] || 'GET').toUpperCase(), path: m[2], headers: {} };
        bits = (' ' + m[3]).split(/\s\|\s*/);
        if (bits[0].trim()) o.body = bits[0].trim();
        bits.slice(1).forEach(function (h) { var at = h.indexOf(':'); if (at > 0) o.headers[h.slice(0, at).trim()] = h.slice(at + 1).trim(); });
        return o;
      }
      return { method: String(r.method || 'GET').toUpperCase(), path: r.path || '/', body: r.body, headers: r.headers || {} };
    };
    /* Loads a Worker. Resolves to { err, line } or { send(request) → { status, headers, body, shown, err, line }, logs }. */
    /* SHA-256 and HMAC, for crypto.subtle: enough of Web Crypto to hash, and to sign and check a message with a shared secret. */
    var SHA_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var bytesOf = function (d) {                           // text, an ArrayBuffer or a typed array, as plain bytes
      var i, out;
      if (typeof d === 'string') { d = unescape(encodeURIComponent(d)); out = new Uint8Array(d.length); for (i = 0; i < d.length; i++) out[i] = d.charCodeAt(i); return out; }
      if (d && d.buffer && typeof d.byteLength === 'number') return new Uint8Array(d.buffer, d.byteOffset || 0, d.byteLength);
      if (d && typeof d.byteLength === 'number') return new Uint8Array(d);
      throw new TypeError('The data has to be bytes: use new TextEncoder().encode(text)');
    };
    function sha256(msg) {
      var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], l = msg.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n), w = new Array(64), i, j, a, b, c, d, e, f, g, hh, t1, t2, s0, s1, out;
      m.set(msg); m[l] = 0x80;
      var bits = l * 8; m[n - 4] = (bits >>> 24) & 255; m[n - 3] = (bits >>> 16) & 255; m[n - 2] = (bits >>> 8) & 255; m[n - 1] = bits & 255; m[n - 5] = Math.floor(l / 536870912) & 255;
      for (i = 0; i < n; i += 64) {
        for (j = 0; j < 16; j++) w[j] = (m[i + j * 4] << 24) | (m[i + j * 4 + 1] << 16) | (m[i + j * 4 + 2] << 8) | m[i + j * 4 + 3];
        for (j = 16; j < 64; j++) { s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3); s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
        a = h[0]; b = h[1]; c = h[2]; d = h[3]; e = h[4]; f = h[5]; g = h[6]; hh = h[7];
        for (j = 0; j < 64; j++) {
          s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)); t1 = (hh + s1 + ((e & f) ^ (~e & g)) + SHA_K[j] + w[j]) | 0;
          s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)); t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
          hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
      }
      out = new Uint8Array(32);
      for (i = 0; i < 8; i++) { out[i * 4] = (h[i] >>> 24) & 255; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
      return out;
    }
    function hmac256(key, msg) {
      var k = key.length > 64 ? sha256(key) : key, ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96), i;
      for (i = 0; i < 64; i++) { ip[i] = (k[i] || 0) ^ 0x36; op[i] = (k[i] || 0) ^ 0x5c; }
      ip.set(msg, 64); op.set(sha256(ip), 64);
      return sha256(op);
    }
    var sameBytes = function (a, b) { var d = 0, i; for (i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };      // looks at every byte, however early they differ
    function makeCrypto() {
      var made = 0, hmacOnly = function (alg) { var n = String(alg && alg.name ? alg.name : alg).toUpperCase(); if (n !== 'HMAC') throw new TypeError('This practice runtime signs with HMAC only.'); };
      var later = function (fn) { return new Promise(function (resolve, reject) { try { resolve(fn()); } catch (e) { reject(e); } }); };
      return {
        randomUUID: function () {                          // not random here: the same run always gives the same ids, so that answers can be compared
          var h = sha256(bytesOf('loop-uuid-' + (++made))), x = '', i;
          for (i = 0; i < 16; i++) x += (h[i] + 256).toString(16).slice(1);
          return x.slice(0, 8) + '-' + x.slice(8, 12) + '-4' + x.slice(13, 16) + '-' + '89ab'.charAt(h[16] & 3) + x.slice(17, 20) + '-' + x.slice(20, 32);
        },
        subtle: {
          digest: function (alg, data) { return later(function () { var n = String(alg && alg.name ? alg.name : alg).toUpperCase(); if (n !== 'SHA-256') throw new TypeError('This practice runtime hashes with SHA-256 only.'); return sha256(bytesOf(data)).buffer; }); },
          importKey: function (format, data, alg, extractable, usages) { return later(function () { if (format !== 'raw') throw new TypeError('This practice runtime imports keys in the "raw" format only.'); hmacOnly(alg); var h = String((alg && alg.hash && alg.hash.name) || (alg && alg.hash) || '').toUpperCase(); if (h !== 'SHA-256') throw new TypeError('Give the key a hash: { name: "HMAC", hash: "SHA-256" }'); return { type: 'secret', extractable: !!extractable, algorithm: { name: 'HMAC', hash: { name: 'SHA-256' } }, usages: usages || [], _k: bytesOf(data) }; }); },
          sign: function (alg, key, data) { return later(function () { hmacOnly(alg); if (!key || !key._k) throw new TypeError('The second part has to be a key made by crypto.subtle.importKey.'); if (key.usages.indexOf('sign') < 0) throw new TypeError('This key wasn’t imported for signing: add "sign" to its list of uses.'); return hmac256(key._k, bytesOf(data)).buffer; }); },
          verify: function (alg, key, sig, data) { return later(function () { hmacOnly(alg); if (!key || !key._k) throw new TypeError('The second part has to be a key made by crypto.subtle.importKey.'); if (key.usages.indexOf('verify') < 0) throw new TypeError('This key wasn’t imported for checking: add "verify" to its list of uses.'); var want = hmac256(key._k, bytesOf(data)), got = bytesOf(sig); return got.length === want.length && sameBytes(got, want); }); },
          timingSafeEqual: function (a, b) { a = bytesOf(a); b = bytesOf(b); if (a.length !== b.length) throw new TypeError('Input buffers must have the same byte length'); return sameBytes(a, b); }
        }
      };
    }
    function start(code, o) {
      o = o || {};
      var SvalX = (typeof Sval !== 'undefined') ? Sval : null, logs = [], cur = null, t0 = 0, ticks = 0, clock = 1796630400, calls = 0;
      var now = function () { return clock; };
      if (!SvalX || typeof URL === 'undefined') return Promise.resolve({ err: 'ENGINE' });
      var need = (o.d1 && Object.keys(o.d1).length) || (o.dos && Object.keys(o.dos).length) ? sqlReady() : Promise.resolve(true);
      return need.then(function (SQL) {
        if (!SQL) return { err: 'ENGINE' };
        var env = {}, it, ast, handler, k;
        for (k in (o.vars || {})) env[k] = o.vars[k];
        var stores = {};
        for (k in (o.kv || {})) env[k] = stores[k] = kv(o.kv[k], now);
        for (k in (o.r2 || {})) env[k] = r2(o.r2[k]);
        var opened = [], shut = function () { opened.splice(0).forEach(function (db) { try { db.close(); } catch (e) { } }); };      // each run's databases are closed when it ends: left open, they would use the engine's memory up
        try { for (k in (o.d1 || {})) env[k] = d1(SQL, o.d1[k], opened); } catch (e) { shut(); return { err: 'Error: the practice database couldn’t be set up' }; }
        var spaces = [], classOf = function (n) { return it && it.exports ? it.exports[n] : undefined; };
        /* Queues: a producer binding puts messages on a named queue, and a "queue NAME" step delivers what's due (up to 10) to the Worker's
           queue() handler. A message that isn't retried is acknowledged when queue() returns; if queue() throws, every message that wasn't
           acknowledged goes back. After maxRetries retries (3 unless the lesson says otherwise) a message is given up on, or moved to the
           dead letter queue if one is named. */
        var queues = {}, qconf = {}, qmade = 0;
        var qOf = function (n) { return queues[n] || (queues[n] = []); };
        for (k in (o.queues || {})) (function (bind, conf) {
          conf = typeof conf === 'string' ? { name: conf } : conf; qconf[conf.name] = conf; qOf(conf.name);
          var put = function (body, opt) { qOf(conf.name).push({ id: 'msg-' + (++qmade), body: copyVal(body), attempts: 0, due: clock + ((opt && +opt.delaySeconds) || 0), sent: clock }); };
          env[bind] = {
            send: function (body, opt) { return Promise.resolve().then(function () { if (body === undefined) throw new TypeError('send() needs a message'); put(body, opt); }); },
            sendBatch: function (list, opt) { return Promise.resolve().then(function () { (list || []).forEach(function (m) { put(m && m.body !== undefined ? m.body : m, m && m.delaySeconds !== undefined ? m : opt); }); }); }
          };
        })(k, o.queues[k]);
        /* Static assets: files served before the Worker runs, unless the path is one the Worker goes first for. env.ASSETS.fetch serves one. */
        var files = o.assets || null, TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png' };
        var assetAt = function (path) {
          if (!files) return null;
          var tries = [path], f = null, i; if (/\/$/.test(path)) tries.push(path + 'index.html'); else tries.push(path + '.html', path + '/index.html');
          for (i = 0; i < tries.length && !f; i++) if (Object.prototype.hasOwnProperty.call(files, tries[i])) f = tries[i];
          if (!f) return null;
          var v = files[f], ext = (/\.(\w+)$/.exec(f) || [])[1];
          return new Res(typeof v === 'string' ? v : String(v.body), { status: 200, headers: { 'content-type': (v && v.type) || TYPES[ext] || 'application/octet-stream' } });
        };
        var firstFor = function (path) { var wf = o.workerFirst; if (wf === true) return true; if (!Array.isArray(wf)) return false; var hit = function (pat) { return new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(path); }; return wf.some(function (p) { return p.charAt(0) !== '!' && hit(p); }) && !wf.some(function (p) { return p.charAt(0) === '!' && hit(p.slice(1)); }); };
        if (files) env.ASSETS = { fetch: function (x) { return Promise.resolve().then(function () { var u = new URL(String(x && x.url ? x.url : x), ORIGIN); return assetAt(u.pathname) || new Res('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }); } };
        for (k in (o.dos || {})) { env[k] = doSpace(o.dos[k], classOf, env, SQL === true ? null : SQL, opened); spaces.push(env[k]); }
        var fail = function (e) {
          var nm = (e && e.name) || 'Error', msg = (e && e.message !== undefined) ? e.message : String(e), lm = /\((\d+):(\d+)\)\s*$/.exec(msg), line = cur;
          if (nm === 'SyntaxError' && lm) { line = +lm[1]; msg = msg.replace(/\s*\(\d+:\d+\)\s*$/, ''); }
          return { err: nm + ': ' + msg + (line ? ' on line ' + line : ''), line: line };
        };
        var say = function () { logs.push(Array.prototype.map.call(arguments, function (a) { return jsFmt(a); }).join(' ')); };
        try {
          // module mode runs out of step with the rest, so the one export a Worker needs is rewritten in place (line numbers are unchanged)
          var src = code.replace(/^([ \t]*)export\s+default\s+/m, '$1exports.default = ');
          // a Durable Object class is exported by name: "export class Room" becomes "class Room", and Room is exported at the end.
          // The import of DurableObject from "cloudflare:workers" is blanked out (its lines kept), and DurableObject is provided instead.
          var named = [];
          src = src.replace(/^([ \t]*)export\s+class\s+(\w+)/gm, function (m0, sp, n) { named.push(n); return sp + 'class ' + n; });
          src = src.replace(/^[ \t]*import\s*\{[^}]*\}\s*from\s*["']cloudflare:workers["'];?[ \t]*$/m, function (m0) { return m0.replace(/[^\n]/g, ''); });
          if (named.length) src += '\n;' + named.map(function (n) { return 'exports.' + n + ' = ' + n + ';'; }).join(' ');
          it = new SvalX({ ecmaVer: 'latest', sandBox: true });
          ast = it.parse(src); jsInstrument(ast, src, null, null);
          var RealDate = Date, Clock = function (a, b, c, d, e, f, g) {      // the Worker's clock is the practice clock, so that "an hour later" can be played out
            if (!(this instanceof Clock)) return new RealDate(clock * 1000).toString();
            var n = arguments.length; return n === 0 ? new RealDate(clock * 1000) : n === 1 ? new RealDate(a) : new RealDate(a, b, c === undefined ? 1 : c, d || 0, e || 0, f || 0, g || 0);
          };
          Clock.now = function () { return clock * 1000; }; Clock.parse = RealDate.parse; Clock.UTC = RealDate.UTC; Clock.prototype = RealDate.prototype;
          var extra = { crypto: makeCrypto() };
          if (typeof TextEncoder !== 'undefined') extra.TextEncoder = TextEncoder; if (typeof TextDecoder !== 'undefined') extra.TextDecoder = TextDecoder;
          if (typeof btoa !== 'undefined') { extra.btoa = function (x) { return btoa(String(x)); }; extra.atob = function (x) { return atob(String(x)); }; }
          extra.DurableObject = function DurableObject(ctx, env) { this.ctx = ctx; this.env = env; };
          extra.WorkerEntrypoint = function WorkerEntrypoint(ctx, env) { this.ctx = ctx; this.env = env; };
          it.import(extra);
          it.import({ Response: Res, Request: Req, Headers: Hdrs, URL: URL, URLSearchParams: URLSearchParams, JSON: JSON, Math: Math, Date: Clock, Promise: Promise, console: { log: say, error: say, warn: say, info: say },
            fetch: function (u) {
              u = String(u && u.url ? u.url : u); calls++;
              var v = o.net && Object.prototype.hasOwnProperty.call(o.net, u) ? o.net[u] : undefined;
              if (v && typeof v === 'object' && v.$status) return Promise.resolve(v.$body === undefined ? new Res(v.$text || '', { status: v.$status }) : Res.json(v.$body, { status: v.$status }));
              if (v !== undefined) return Promise.resolve(Res.json(v));
              if (/^https:\/\/api\.loop\.dev\//.test(u)) return Promise.resolve(Res.json({ error: 'Not found' }, { status: 404 }));
              return Promise.reject(new TypeError('fetch failed'));
            },
            __L: function (line) { cur = line; if ((++ticks & 1023) === 0 && Date.now() - t0 > 2500) throw { name: 'TimeLimitError', message: 'ran too long' }; if (ticks > 3000000) throw { name: 'TimeLimitError', message: 'ran too long' }; } });
          t0 = Date.now(); it.run(ast);
          handler = it.exports.default;
        } catch (e) { shut(); return fail(e); }
        if (!handler || (typeof handler.fetch !== 'function' && typeof handler.scheduled !== 'function' && typeof handler.queue !== 'function')) { shut(); return { err: 'NOFETCH' }; }
        var send = function (r) {
          r = spec(r); cur = null; t0 = Date.now(); ticks = 0; calls = 0;
          if (r.wait) {
            clock += r.wait;
            if (r.wait >= 120) spaces.forEach(function (sp) { sp._sleep(); });      // a Durable Object left idle for a couple of minutes is shut down
            return spaces.reduce(function (p, sp) { return p.then(function () { return sp._ring(clock * 1000); }); }, Promise.resolve())
              .then(function () { return { status: 0, headers: {}, body: '', wait: r.wait }; }, function (e) { return fail(e); });
          }
          var later = [], ctx = { waitUntil: function (p) { later.push(Promise.resolve(p).then(null, function (e) { logs.push('waitUntil: ' + fail(e).err); })); }, passThroughOnException: function () { } };
          var after = function () { var n = later.length; return Promise.all(later).then(function () { return later.length > n ? after() : null; }); };
          if (r.cron) {
            if (typeof handler.scheduled !== 'function') return Promise.resolve({ err: 'NOSCHEDULED' });
            return new Promise(function (resolve) {
              var over = false, t = setTimeout(function () { if (!over) { over = true; resolve({ err: 'TimeLimitError: the scheduled run never finished' }); } }, 3000);
              Promise.resolve().then(function () { return handler.scheduled({ cron: r.cron, type: 'scheduled', scheduledTime: clock * 1000, noRetry: function () { } }, env, ctx); }).then(after).then(function () {
                if (over) return; over = true; clearTimeout(t); resolve({ status: 0, headers: {}, body: '', cron: r.cron, calls: calls });
              }, function (e) { if (over) return; over = true; clearTimeout(t); resolve(fail(e)); });
            });
          }
          if (r.queue) {
            if (typeof handler.queue !== 'function') return Promise.resolve({ err: 'NOQUEUE' });
            var list = qOf(r.queue), due = list.filter(function (m) { return m.due <= clock; }).slice(0, (qconf[r.queue] && qconf[r.queue].batch) || 10);
            if (!due.length) return Promise.resolve({ status: 0, headers: {}, body: 'nothing to deliver', queue: r.queue });
            due.forEach(function (m) { list.splice(list.indexOf(m), 1); m.attempts++; m.how = null; m.delay = 0; });
            var batch = { queue: r.queue, messages: due.map(function (m) {
              return { id: m.id, timestamp: new Date(m.sent * 1000), body: copyVal(m.body), attempts: m.attempts,
                ack: function () { if (!m.how) m.how = 'ack'; }, retry: function (opt) { if (!m.how) { m.how = 'retry'; m.delay = (opt && +opt.delaySeconds) || 0; } } };
            }), ackAll: function () { due.forEach(function (m) { if (!m.how) m.how = 'ackAll'; }); }, retryAll: function (opt) { due.forEach(function (m) { if (!m.how) { m.how = 'retryAll'; m.delay = (opt && +opt.delaySeconds) || 0; } }); } };
            var qlater = [], qctx = { waitUntil: function (p) { qlater.push(Promise.resolve(p)); }, passThroughOnException: function () { } };
            var settle = function (threw) {
              var acked = 0, back = 0, gone = 0, conf = qconf[r.queue] || {}, max = conf.maxRetries === undefined ? 3 : conf.maxRetries;
              due.forEach(function (m) {
                var again = m.how === 'retry' || m.how === 'retryAll' || (threw && m.how !== 'ack' && m.how !== 'ackAll');
                if (!again) { acked++; return; }
                if (m.attempts > max) { gone++; if (conf.dlq) qOf(conf.dlq).push({ id: m.id, body: m.body, attempts: 0, due: clock, sent: m.sent }); else logs.push('gave up on ' + m.id + ' after ' + m.attempts + ' attempts'); return; }
                back++; m.due = clock + (m.delay || 0); list.push(m);
              });
              return 'batch of ' + due.length + ': ' + acked + ' acknowledged' + (back ? ', ' + back + ' to retry' : '') + (gone ? ', ' + gone + (conf.dlq ? ' moved to ' + conf.dlq : ' given up') : '') + (threw ? ' (queue() threw)' : '');
            };
            return Promise.resolve().then(function () { return handler.queue(batch, env, qctx); }).then(function () { return Promise.all(qlater); })
              .then(function () { return { status: 0, headers: {}, body: settle(false), queue: r.queue, calls: calls }; },
                function (e) { logs.push('queue() threw: ' + fail(e).err); return { status: 0, headers: {}, body: settle(true), queue: r.queue, calls: calls }; });
          }
          if (files && !firstFor(r.path.split('?')[0]) && (r.method === 'GET' || r.method === 'HEAD')) {
            var hitA = assetAt(r.path.split('?')[0]);
            if (hitA) return Promise.resolve({ status: hitA.status, headers: hitA._h, body: hitA._b, calls: 0 });
          }
          if (typeof handler.fetch !== 'function') return Promise.resolve({ err: 'NOFETCH' });
          var body = r.body === undefined ? undefined : typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
          var req = new Req(ORIGIN + r.path, { method: r.method, body: body, headers: r.headers });
          return new Promise(function (resolve) {
            var done = false, timer = setTimeout(function () { if (!done) { done = true; resolve({ err: 'TimeLimitError: the Worker never answered' }); } }, 3000);
            Promise.resolve().then(function () { return handler.fetch(req, env, ctx); }).then(function (res) { return after().then(function () { return res; }); }).then(function (res) {
              if (done) return; done = true; clearTimeout(timer);
              if (!(res instanceof Res)) { resolve({ err: 'NORESPONSE' }); return; }
              resolve({ status: res.status, headers: res._h, body: res._b, obj: res._obj, calls: calls });
            }, function (e) { if (done) return; done = true; clearTimeout(timer); resolve(fail(e)); });
          });
        };
        return { send: send, logs: logs, close: shut, dump: function () { var out = {}, n; for (n in stores) out[n] = stores[n]._dump(); return out; }, left: function () { var out = {}, n; for (n in stores) out[n] = stores[n]._left(); return out; } };
      });
    }
    var reqLine = function (r) { r = spec(r); if (r.queue) return 'Queue ' + r.queue + ' delivers a batch'; if (r.cron) return 'Cron Trigger  ' + r.cron; if (r.wait) return '(' + (r.wait % 3600 === 0 ? r.wait / 3600 + (r.wait === 3600 ? ' hour passes' : ' hours pass') : r.wait % 60 === 0 ? r.wait / 60 + (r.wait === 60 ? ' minute passes' : ' minutes pass') : r.wait + ' seconds pass') + ')'; var h = Object.keys(r.headers || {}).map(function (k) { return '\n' + k + ': ' + r.headers[k]; }).join(''); return r.method + ' ' + r.path + (r.body !== undefined ? '  ' + (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) : '') + h; };
    var resText = function (x) { if (x.cron) return 'the scheduled function ran'; if (x.queue) return x.body; return x.status + ' ' + (TEXTS[x.status] || '') + Object.keys(x.headers || {}).sort().map(function (k) { return '\n' + k + ': ' + x.headers[k]; }).join('') + (x.body !== '' ? '\n' + x.body : ''); };
    var tryLines = function (code) { var out = [], re = /^\s*\/\/\s*try:\s*(.+)$/gim, m; while ((m = re.exec(code))) out.push(m[1].trim()); return out.length ? out : ['GET /']; };
    /* Runs a Worker against some requests. opts: reqs, vars, kv, d1, net. Resolves to { screen, err, line, exchanges }. */
    function run(code, opts) {
      opts = opts || {};
      var reqs = opts.reqs && opts.reqs.length ? opts.reqs : tryLines(code);
      return start(code, opts).then(function (w) {
        if (w.err) return { out: '', screen: '', err: w.err, line: w.line || null, steps: [], exchanges: [] };
        var screen = [], ex = [], err = null, line = null, i = 0;
        var next = function () {
          if (i >= reqs.length || err) { var logs = w.logs.length ? '\n\nconsole:\n' + w.logs.join('\n') : '', kept = w.dump(), left = w.left(); w.close(); return { out: screen.join('\n\n') + '\n', screen: screen.join('\n\n') + logs, err: err, line: line, steps: [], exchanges: ex, kvs: kept, ttls: left }; }
          var r = reqs[i++];
          return w.send(r).then(function (x) {
            ex.push(x);
            if (x.err) { err = x.err; line = x.line || null; screen.push(reqLine(r)); }
            else screen.push(x.wait ? reqLine(r) : reqLine(r) + '\n' + resText(x));
            return next();
          });
        };
        return next();
      });
    }
    var canon = function (v) { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object' && !Array.isArray(x)) { var o = {}; Object.keys(x).sort().forEach(function (kk) { o[kk] = x[kk]; }); return o; } return x; }); };
    var bodyKey = function (b) { try { return 'json:' + canon(JSON.parse(b)); } catch (e) { return 'text:' + String(b).replace(/\s+/g, ' ').trim(); } };
    var NOTE = { NOQUEUE: 'A batch of messages arrived, and this Worker has no `queue` function to take it. Add `async queue(batch, env) { … }` beside `fetch` in the exported object.', NOFETCH: 'A Worker has to export an object with a `fetch` function: `export default { async fetch(request, env) { … } };`.', NOSCHEDULED: 'A Cron Trigger fired, and this Worker has no `scheduled` function for it to run. Add `async scheduled(controller, env, ctx) { … }` beside `fetch`.', NORESPONSE: 'The `fetch` function has to return a `Response`. Check that every route through it ends in `return new Response(…)` or `return Response.json(…)`.', ENGINE: 'ENGINE' };
    function check(s, code) {
      var i, src = String(code || '');
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return Promise.resolve({ ok: false, kind: 'dom', msg: s.must[i][1] });
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return Promise.resolve({ ok: false, kind: 'dom', msg: s.mustNot[i][1] });
      var worlds = [{ vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst }].concat(s.alt ? [Object.assign({ vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst }, s.alt)] : []);
      var one = function (w, second) {
        var o = Object.assign({ reqs: s.reqs }, w);
        return Promise.all([run(s.sol, o), run(src, o)]).then(function (pair) {
          var want = pair[0], got = pair[1], j, a, b, r, k;
          if (got.err === 'ENGINE' || want.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
          for (j = 0; j < want.exchanges.length; j++) {
            a = want.exchanges[j]; b = got.exchanges[j]; r = reqLine(s.reqs[j]).split('\n')[0];
            if (second && (!b || b.err) && s.alt && s.alt.msg) return { ok: false, kind: 'dom', msg: s.alt.msg };
            if (!b || b.err) { var e = (b && b.err) || got.err; return { ok: false, kind: 'dom', msg: NOTE[e] || ('For the request `' + r + '` the Worker stopped with an error. ' + friendly(e, src).tip), err: e }; }
            if (second && (b.status !== a.status || bodyKey(b.body) !== bodyKey(a.body))) return { ok: false, kind: 'dom', msg: (s.alt && s.alt.msg) || 'That gives the right answer for the data shown, but not when the stored data is different. Read the value rather than typing it in.' };
            if (b.status !== a.status) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the status should be ' + a.status + ', and yours is ' + b.status + '.' };
            if (s.calls && (b.calls || 0) > (a.calls || 0)) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the Worker called the other service ' + (b.calls === 1 ? 'once' : b.calls + ' times') + ', and it should ' + (a.calls ? 'only need ' + (a.calls === 1 ? 'one call' : a.calls + ' calls') : 'answer from what it stored, with no call at all') + '.' };
            if (bodyKey(b.body) !== bodyKey(a.body)) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the answer should be `' + (a.body === '' ? '(nothing)' : a.body.length > 90 ? a.body.slice(0, 90) + '…' : a.body) + '`, and yours is `' + (b.obj === 'promise' ? 'a promise that was never waited for' : b.obj ? 'an object that was never turned into JSON' : b.body === '' ? '(nothing)' : b.body.length > 90 ? b.body.slice(0, 90) + '…' : b.body) + '`.' + (b.obj === 'promise' ? ' Put `await` in front of the call that fetches the value.' : b.obj ? ' Use `Response.json(…)`.' : '') };
            for (k in a.headers) if (k === 'set-cookie' || k === 'cache-control') {      // a list of parts, where the order doesn't matter and every part does
              var parts = function (v) { return String(v || '').toLowerCase().split(k === 'set-cookie' ? ';' : ',').map(function (x) { return x.replace(/\s+/g, ''); }).filter(Boolean).sort().join('|'); };
              if (parts(b.headers[k]) !== parts(a.headers[k])) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the `' + (k === 'set-cookie' ? 'Set-Cookie' : 'Cache-Control') + '` header should be `' + a.headers[k] + '`' + (b.headers[k] ? ', and yours is `' + b.headers[k] + '`.' : ', and yours is missing.') };
            }
            for (k in a.headers) if (k !== 'set-cookie' && k !== 'cache-control') if (k !== 'content-type' || s.types || /json/.test(a.headers[k])) { if ((b.headers[k] || '').replace(/\s+/g, '').toLowerCase().indexOf(a.headers[k].replace(/\s+/g, '').toLowerCase().split(';')[0]) !== 0) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the `' + k + '` header should be `' + a.headers[k] + '`' + (b.headers[k] ? ', and yours is `' + b.headers[k] + '`.' : ', and yours is missing.') + (k === 'content-type' && /json/.test(a.headers[k]) ? ' `Response.json(…)` sets it for you.' : k === 'content-type' ? ' Set it in the second argument: `{ headers: { "Content-Type": … } }`.' : '') }; }
          }
          if (got.err && !want.err) return { ok: false, kind: 'dom', msg: NOTE[got.err] || friendly(got.err, src).tip };
          if (s.stored && want.kvs && got.kvs) {
            var ns, key, short = function (t) { t = String(t); return t.length > 60 ? t.slice(0, 60) + '…' : t; };
            for (ns in want.kvs) {
              for (key in want.kvs[ns]) {
                if (!(key in (got.kvs[ns] || {}))) return { ok: false, kind: 'dom', msg: 'After those requests, `' + ns + '` should hold the key `' + key + '`, and it isn’t there. Save it with `env.' + ns + '.put(…)`, and `await` the call.' };
                if (got.kvs[ns][key] !== want.kvs[ns][key]) return { ok: false, kind: 'dom', msg: 'After those requests, the key `' + key + '` in `' + ns + '` should hold `' + short(want.kvs[ns][key]) + '`, and yours holds `' + short(got.kvs[ns][key]) + '`.' };
                var wl = ((want.ttls || {})[ns] || {})[key], gl = ((got.ttls || {})[ns] || {})[key];      // a key that should run out must be saved so that it does, and for the same length of time
                if (wl !== undefined && gl === undefined) return { ok: false, kind: 'dom', msg: 'The key `' + key + '` in `' + ns + '` should run out by itself, and yours would stay for ever. Save it with an `expirationTtl`.' };
                if (wl !== undefined && gl !== wl) return { ok: false, kind: 'dom', msg: 'The key `' + key + '` in `' + ns + '` is saved for the wrong length of time. Check the number after `expirationTtl`.' };
              }
              for (key in (got.kvs[ns] || {})) if (!(key in want.kvs[ns])) return { ok: false, kind: 'dom', msg: 'After those requests, `' + ns + '` holds a key it shouldn’t: `' + key + '`.' };
            }
          }
          return { ok: true };
        });
      };
      return one(worlds[0], false).then(function (r) { return !r.ok || worlds.length < 2 ? r : one(worlds[1], true); });
    }
    function friendly(err, code) {
      var m = String(err);
      if (m === 'NOFETCH') return { name: 'No fetch handler', line: null, detail: '', tip: NOTE.NOFETCH };
      if (m === 'NOQUEUE') return { name: 'No queue handler', line: null, detail: '', tip: 'A batch of messages arrived, and this Worker has no `queue` function to take it. Add `async queue(batch, env) { … }` beside `fetch` in the exported object.' };
      var dx;
      if ((dx = /NODOCLASS:(\w+)/.exec(m))) return { name: 'No Durable Object class', line: null, detail: 'There’s no class called ' + dx[1], tip: 'The binding expects a class called `' + dx[1] + '`. Write `export class ' + dx[1] + ' extends DurableObject { … }`, with `DurableObject` imported from `cloudflare:workers`.' };
      if ((dx = /NODOMETHOD:(\w+)/.exec(m))) return { name: 'No such method', line: null, detail: 'The Durable Object has no method called ' + dx[1], tip: 'The stub passes `' + dx[1] + '()` on to the object, and its class has no method of that name. Check the spelling, or add `async ' + dx[1] + '(…) { … }` to the class.' };
      if (/SQLITE_ERROR/.test(m)) { var fs2 = friendlySql(m.replace(/^.*SQLITE_ERROR:\s*/, '').replace(/ on line \d+$/, '')); return { name: 'SQL error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: m.replace(/^.*SQLITE_ERROR:\s*/, '').replace(/ on line \d+$/, ''), tip: fs2.tip }; }
      if (/Expected exactly one result from SQL query/.test(m)) return { name: 'Error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'one() found no row, or more than one', tip: '`one()` only works when the query finds exactly one row. Use `toArray()` when there may be none or several.' };
      if (m === 'NORESPONSE') return { name: 'No response', line: null, detail: '', tip: NOTE.NORESPONSE };
      if (m === 'NOSCHEDULED') return { name: 'No scheduled handler', line: null, detail: '', tip: NOTE.NOSCHEDULED };
      if (/Expiration TTL must be at least 60/.test(m)) return { name: 'KV error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'expirationTtl is too short', tip: 'KV won’t keep a value for less than 60 seconds. Make `expirationTtl` 60 or more.' };
      if (/D1 doesn’t take/.test(m)) return { name: 'D1 error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'D1 runs transactions through batch', tip: 'Prepare each statement, and pass them together: `await env.DB.batch([first, second]);`. Either all of them happen, or none do.' };
      if (/batch needs a list/.test(m)) return { name: 'TypeError', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: '', tip: '`batch` takes prepared statements that haven’t been run: `env.DB.batch([env.DB.prepare("…").bind(1), env.DB.prepare("…").bind(2)])`. Don’t call `.run()` or `.all()` on them first.' };
      if (/Headers has to be created with new/.test(m)) return { name: 'TypeError', line: null, detail: '', tip: 'Headers are made with `new`: `new Headers()`.' };
      if (/D1_ERROR/.test(m)) { var f = friendlySql(m.replace(/^.*D1_ERROR:\s*/, '').replace(/ on line \d+$/, '')); return { name: 'D1 error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: m.replace(/^.*D1_ERROR:\s*/, '').replace(/ on line \d+$/, ''), tip: f.tip }; }
      if (/never answered/.test(m)) return { name: 'No answer', line: null, detail: '', tip: 'The Worker never returned a response. Check for an `await` on something that never finishes.' };
      if (/has to be created with new/.test(m)) return { name: 'TypeError', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: '', tip: 'A response is made with `new`: `new Response("text")`. Or use `Response.json(…)` for data.' };
      if (/Cannot read propert/.test(m) && / on line (\d+)$/.test(m)) {
        var ln = +(/ on line (\d+)$/.exec(m))[1], near = String(code || '').split('\n').slice(Math.max(0, ln - 4), ln).join('\n');
        if (/=\s*(?!await\b)[\w.]*env\.\w+\s*\.\s*(get|getWithMetadata|list|head|prepare|put|batch)\b/.test(near.replace(/\n\s*/g, ' '))) return { name: 'TypeError', line: ln, detail: 'A value was used before it had arrived', tip: 'Reading from storage takes a moment, and gives a promise. Put `await` in front of the call, or the value isn’t there yet when the next line uses it.' };
      }
      if (/Unexpected end of JSON input/.test(m)) return { name: 'SyntaxError', line: null, detail: 'The request had no body', tip: 'The Worker tried to read a JSON body, and the request didn’t have one. Check the method before calling `request.json()`.' };
      return friendlyJs(err, code);
    }
    return { run: run, check: check, friendly: friendly, start: start };
  })();

