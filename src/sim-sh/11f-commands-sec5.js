  /* ── Ethical hacking, Level 5: logs that rotate and are compressed (gzip, zcat, zgrep), sending an alert to the log (logger),
     an API key that leaked and is replaced (keys at api.shop.example), times in UTC (date -u), and scenes for each. The TLS and the
     services these lessons lean on come from the Networking and Linux parts. Defensive throughout. ── */
  var GZ = '\u0001LOOPGZ';                               // a compressed file on this machine: the marker, then the text, packed
  var isGz = function (d) { return String(d || '').indexOf(GZ) === 0; };
  var gzPack = function (text) { return GZ + b64enc(text) + '\n'; };
  var gzOpen = function (d) { return b64dec(d.slice(GZ.length).trim()); };
  P.gzRead = function (p, who) {                         // what zcat and zgrep see: the text, whether or not it was compressed
    var d = this.read(p, who);
    if (isGz(d)) return gzOpen(d);
    if (who === 'zcat' || who === 'gunzip') throw new Fail('gzip: ' + p + ': not in gzip format', 1);
    return d;
  };
  Object.assign(CMDS, {
    gzip: function (args, stdin, res, name) {
      var self = this, o = parse(args, name, 'dkcfv', ''), un = o.f.d || name === 'gunzip', out = [];
      if (!o.rest.length) throw new Fail(name + ': compressed data not written to a terminal. Use -f to force compression.\nFor help, type: gzip -h', 1);
      o.rest.forEach(function (p) {
        try {
          var n = self.get(p, name, p), at = self.parent(p), d = self.node(at.dir), to, made;
          if (n.t === 'd') { res.err.push(name + ': ' + p + ' is a directory -- ignored'); res.code = 2; return; }
          if (un && !/\.gz$/.test(p)) { res.err.push('gzip: ' + p + ': unknown suffix -- ignored'); res.code = 2; return; }
          if (!un && /\.gz$/.test(p)) { res.err.push('gzip: ' + p + ' already has .gz suffix -- unchanged'); res.code = 2; return; }
          if (un && !isGz(n.data)) { res.err.push('gzip: ' + p + ': not in gzip format'); res.code = 1; return; }
          if (!self.can(n, 'r')) throw new Fail(name + ': ' + p + ': Permission denied');
          if (o.f.c) { out.push(un ? gzOpen(n.data) : gzPack(n.data)); return; }
          to = un ? at.name.replace(/\.gz$/, '') : at.name + '.gz';
          if (has(d.kids, to)) { res.err.push('gzip: ' + p.replace(/[^\/]*$/, '') + to + ' already exists; not overwritten'); res.code = 2; return; }
          if (!self.can(d, 'w')) throw new Fail(name + ': ' + p.replace(/[^\/]*$/, '') + to + ': Permission denied');
          made = F(un ? gzOpen(n.data) : gzPack(n.data), n.mode, n.own, n.grp); made.mt = n.mt; if (n.age !== undefined) made.age = n.age;      // the new file keeps the old one's permissions, owner and time, as gzip does
          d.kids[to] = made;
          if (!o.f.k) delete d.kids[at.name];
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return out.join('');
    },
    zcat: function (args, stdin, res) {
      var self = this, out = '';
      if (!args.length) { if (stdin === null || stdin === undefined) throw new Fail('gzip: compressed data not read from a terminal. Use -f to force decompression.', 1); if (!isGz(stdin)) throw new Fail('gzip: stdin: not in gzip format', 1); return gzOpen(stdin); }
      args.forEach(function (p) { try { out += self.gzRead(p, 'zcat'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg.replace(/^zcat: /, 'gzip: ')); res.code = 1; } });
      return out;
    },
    zgrep: function (args, stdin, res) {                 // grep through files that may or may not be compressed, as zgrep does
      var self = this, opts = [], pat = null, files = [], i, a, outs = [], hit = false, many, noName, countOnly, listOnly;
      for (i = 0; i < args.length; i++) {
        a = args[i];
        if (a === '-e' || a === '-f') { opts.push(a, args[++i]); pat = pat === null ? '' : pat; continue; }
        if (a.charAt(0) === '-' && a.length > 1 && pat === null) { opts.push(a); continue; }
        if (pat === null) { pat = a; continue; }
        files.push(a);
      }
      if (pat === null) throw new Fail('Usage: zgrep [OPTION]... PATTERN [FILE]...', 2);
      noName = opts.some(function (x) { return /^-\w*h/.test(x); }); countOnly = opts.some(function (x) { return /^-\w*c/.test(x); }); listOnly = opts.some(function (x) { return /^-\w*l/.test(x); });
      if (!files.length) { var r0 = { err: [], code: 0 }; outs.push(CMDS.grep.call(this, opts.concat(pat === '' ? [] : [pat]), stdin === null ? '' : stdin, r0)); res.code = r0.code; return outs.join(''); }
      many = files.length > 1;
      files.forEach(function (p) {
        var text, r = { err: [], code: 0 }, got;
        try { text = self.gzRead(p, 'zgrep'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg.replace(/^zgrep: /, 'gzip: ')); res.code = 2; return; }
        got = CMDS.grep.call(self, opts.filter(function (x) { return !/^-h$/.test(x); }).map(function (x) { return /^-\w+$/.test(x) ? x.replace(/h/g, '') : x; }).filter(function (x) { return x !== '-'; }).concat(pat === '' ? [] : [pat]), text, r);
        if (r.code === 0) hit = true;
        if (listOnly) { if (r.code === 0) outs.push(p + '\n'); return; }
        if (many && !noName) got = unlines(lines(got).map(function (l) { return p + ':' + l; }));
        outs.push(got);
      });
      if (!hit && !res.code) res.code = 1;
      return outs.join('');
    },
    logger: function (args) {                            // a line in the system's log, from a script: logger -t TAG message
      var a = args.slice(), tag = this.me(), x, msg = [], n;
      while (a.length) { x = a.shift(); if (x === '-t' || x === '--tag') tag = a.shift(); else if (x === '-p' || x === '--priority') a.shift(); else if (x === '-s' || x === '-i') continue; else msg.push(x); }
      n = this.node('/var/log/syslog');
      if (n) n.data += 'Dec  6 10:30:00 loop ' + tag + ': ' + msg.join(' ') + '\n';
      return '';
    }
  });
  CMDS.gunzip = CMDS.gzip;
  var oldFile = CMDS.file;
  CMDS.file = function (args, stdin, res) {
    var self = this;
    if (!args.some(function (p) { var n = self.node(p); return n && n.t === 'f' && isGz(n.data); })) return oldFile.call(this, args, stdin, res);
    return unlines(args.map(function (p) { var n = self.node(p); return n && isGz(n.data) ? p + ': gzip compressed data, was "' + self.parent(p).name.replace(/\.gz$/, '') + '", from Unix' : oldFile.call(self, [p], stdin, res).replace(/\n$/, ''); }));
  };
  var oldDate5 = CMDS.date;
  CMDS.date = function (args, stdin, res) {             // date -u: the same moment, in UTC. In December, Britain's time is UTC anyway
    if (args[0] !== '-u' && args[0] !== '--utc') return oldDate5.call(this, args, stdin, res);
    if (args.length === 1) return oldDate5.call(this, [], stdin, res).replace(/ GMT /, ' UTC ');
    return oldDate5.call(this, args.slice(1), stdin, res).replace(/\bGMT\b/g, 'UTC');
  };

  /* ── the shop's API keys: list them, make a new one, revoke an old one ── */
  P.apiKeys = function () {
    var st = this.apiState || (this.api('GET', '/', [], null), this.apiState);
    return st.keys || (st.keys = [{ id: 'key_1', token: API_TOKEN, created: '2026-03-02', last_used: '2026-12-06T09:58:11Z', last_ip: '203.0.113.77', revoked: false }]);
  };
  var oldApi = P.api;
  P.api = function (method, path, heads, body) {
    var self = this, q = String(path).split('?')[0].replace(/\/+$/, ''), m, a, tok, keysList, k, J = function (code, obj, extra) { return { code: code, body: JSON.stringify(obj), extra: extra || [] }; };
    if ((!this.apiState || !this.apiState.keys) && !/^\/v1\/keys/.test(q)) return oldApi.call(this, method, path, heads, body);      // until its keys are looked at, the API is as Level 4 knew it
    keysList = this.apiKeys();
    for (k = heads.length - 1; k >= 0; k--) if (heads[k].name === 'authorization') { a = heads[k].value; break; }
    m = a && /^Bearer\s+(\S+)$/i.exec(a.trim()); tok = m ? m[1] : null;
    var known = keysList.filter(function (x) { return x.token === tok; })[0];
    if (/^\/v1\/(orders|report|keys)/.test(q)) {
      if (!a) return J(401, { error: 'missing token' }, ['www-authenticate: Bearer']);
      if (!known || known.revoked) return J(401, { error: known ? 'token revoked' : 'bad token' }, ['www-authenticate: Bearer']);
    }
    if (q === '/v1/keys') {
      if (method === 'GET' || method === 'HEAD') return J(200, { keys: keysList.map(function (x) { return { id: x.id, created: x.created, last_used: x.last_used, last_ip: x.last_ip, revoked: x.revoked }; }) });
      if (method !== 'POST') return J(405, { error: 'use GET or POST' }, ['allow: GET, POST']);
      var n = keysList.length + 1, nk = { id: 'key_' + n, token: 'live-' + sha256('key' + n).slice(0, 6), created: '2026-12-06', last_used: null, last_ip: null, revoked: false };
      keysList.push(nk);
      return J(201, { id: nk.id, token: nk.token, created: nk.created }, ['location: /v1/keys/' + nk.id]);
    }
    if ((m = /^\/v1\/keys\/(key_\d+)$/.exec(q))) {
      k = keysList.filter(function (x) { return x.id === m[1]; })[0];
      if (!k) return J(404, { error: 'no key ' + m[1] });
      if (method !== 'DELETE') return J(405, { error: 'use DELETE' }, ['allow: DELETE']);
      if (k === known) return J(409, { error: 'a key can’t revoke itself: use another key' });
      k.revoked = true;
      return J(200, { revoked: k.id });
    }
    known.last_used = '2026-12-06T10:30:00Z'; known.last_ip = '203.0.113.77';
    return oldApi.call(this, method, path, [{ name: 'authorization', value: 'Bearer ' + API_TOKEN }].concat(heads.filter(function (h) { return h.name !== 'authorization'; })), body);
  };
  P.apiLeak = function () {                              // sim keyleak: the service's key was used at 03:12 from an address that isn't this house's
    var k = this.apiKeys()[0]; k.last_used = '2026-12-06T03:12:44Z'; k.last_ip = '203.0.113.66';
  };

  /* ── scenes: weeks of logins, kept as logrotate keeps them, and a night that needs writing up ── */
  var failLine = function (day, t, ip, user, pid) { return day + ' ' + t + ' loop sshd[' + pid + ']: Failed password for ' + (user === 'root' ? 'root' : 'invalid user ' + user) + ' from ' + ip + ' port ' + (40000 + (pid * 37) % 20000) + ' ssh2'; };
  P.authLogs = function () {
    var self = this, mk = function (day, rows) { return rows.map(function (r, i) { return failLine(day, r[0], r[1], r[2], 1400 + i * 3); }); }, log = this.node('/var/log'), cur = log.kids['auth.log'];
    var w1 = mk('Nov 29', [['02:14:07', '203.0.113.66', 'root'], ['02:14:11', '203.0.113.66', 'admin']]).concat(mk('Dec  3', [['02:00:11', '192.0.2.77', 'root'], ['02:00:19', '192.0.2.77', 'root'], ['02:00:26', '192.0.2.77', 'pi'], ['02:01:02', '192.0.2.77', 'admin'], ['02:01:40', '192.0.2.77', 'root'], ['02:02:05', '192.0.2.77', 'test'], ['02:02:31', '192.0.2.77', 'root'], ['02:02:58', '192.0.2.77', 'ubuntu'], ['02:03:20', '192.0.2.77', 'root'], ['23:40:12', '198.51.100.200', 'root']])).concat(mk('Dec  4', [['04:02:51', '203.0.113.66', 'root'], ['04:03:07', '203.0.113.66', 'oracle']]));
    var w2 = mk('Nov 23', [['01:11:40', '192.0.2.77', 'root'], ['01:12:02', '192.0.2.77', 'admin'], ['01:12:30', '192.0.2.77', 'root']]).concat(mk('Nov 26', [['22:05:14', '203.0.113.66', 'root'], ['22:05:30', '192.0.2.77', 'pi'], ['22:06:01', '203.0.113.66', 'root'], ['22:06:44', '192.0.2.77', 'root']]));
    var w3 = mk('Nov 17', [['03:30:00', '192.0.2.77', 'root'], ['03:30:41', '192.0.2.77', 'git'], ['03:31:15', '192.0.2.77', 'root']]);
    var today = mk('Dec  6', [['03:10:02', '203.0.113.66', 'root'], ['03:10:09', '203.0.113.66', 'root'], ['03:10:15', '203.0.113.66', 'admin'], ['03:10:31', '203.0.113.66', 'root'], ['03:11:02', '203.0.113.66', 'root'], ['03:11:48', '203.0.113.66', 'user'], ['07:42:19', '198.51.100.200', 'root']]);
    var ok = function (day, t) { return day + ' ' + t + ' loop sshd[1288]: Accepted publickey for sam from 192.168.1.51 port 50310 ssh2: ED25519 SHA256:Qm8v0bXwTkG0dpNz1fRyH0kq4jvJx3c0b1mN2s7e9fA'; };
    var at = function (l) { return (l.slice(0, 3) === 'Dec' ? 12 : 11) * 1e6 + +l.slice(4, 6) * 1e4 + +l.slice(7, 9) * 100 + +l.slice(10, 12) + +l.slice(13, 15) / 100; };
    var sorted = function (a) { return a.slice().sort(function (x, y) { return at(x) - at(y); }); };      // in time order, as syslog writes them
    var put = function (name, text, age, gz) { var f = F(gz ? gzPack(text) : text, oct('640'), 'root', 'adm'); f.age = age; log.kids[name] = f; };
    put('auth.log.1', unlines(sorted(w1.concat([ok('Nov 30', '09:12:44'), ok('Dec  2', '18:03:10')]))), 1, false);      // rotated each Sunday: a week in each, the older ones compressed
    put('auth.log.2.gz', unlines(sorted(w2.concat([ok('Nov 24', '08:55:02')]))), 8, true);
    put('auth.log.3.gz', unlines(sorted(w3.concat([ok('Nov 18', '19:21:37')]))), 15, true);
    cur.data = unlines(sorted(lines(cur.data).concat(today))); cur.age = 0;
  };
  P.incident = function () {                             // a night that needs writing up: a root login from outside, an export, and an account added
    var log = this.node('/var/log'), add = function (p, text) { var n = log.kids[p]; n.data = unlines(lines(n.data).concat(text).sort(function (x, y) { return x.slice(0, 15) < y.slice(0, 15) ? -1 : x.slice(0, 15) > y.slice(0, 15) ? 1 : 0; })); };
    add('auth.log', ['Dec  6 03:12:40 loop sshd[2211]: Accepted password for root from 203.0.113.66 port 51220 ssh2', 'Dec  6 03:16:05 loop useradd[2240]: new user: name=support, UID=1001, GID=1001, home=/home/support, shell=/bin/bash, from=/dev/pts/1', 'Dec  6 03:40:02 loop sshd[2211]: pam_unix(sshd:session): session closed for user root']);
    if (!log.kids.nginx) log.kids.nginx = D({}, 493, 'root', 'adm');
    log.kids.nginx.kids['access.log'] = F('192.168.1.51 - - [06/Dec/2026:02:58:12 +0000] "GET / HTTP/1.1" 200 612 "-" "Mozilla/5.0"\n203.0.113.66 - - [06/Dec/2026:03:14:02 +0000] "GET /admin/ HTTP/1.1" 200 1204 "-" "curl/8.5.0"\n203.0.113.66 - - [06/Dec/2026:03:15:28 +0000] "POST /admin/export HTTP/1.1" 200 88211 "-" "curl/8.5.0"\n192.168.1.51 - - [06/Dec/2026:08:01:44 +0000] "GET / HTTP/1.1" 200 612 "-" "Mozilla/5.0"\n', oct('640'), 'www-data', 'adm');
    log.kids['app.log'].data = '2026-12-06 03:15:29 WARN  export of 1204 customer records started by admin\n2026-12-06 03:15:31 INFO  export finished: customers.csv\n' + log.kids['app.log'].data;
  };
