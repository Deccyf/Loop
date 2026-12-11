  /* ── Ethical hacking, Level 4: who has logged in (last and who), a web server's own settings (nginx: headers, server_tokens, files),
     signed downloads (gpg), and what an intruder might leave behind, as scenes to find and clear up. Defensive throughout. ── */

  /* ── last and who: logins, newest first ── */
  var LOGINS = function () { return [
    { u: 'sam', tty: 'pts/0', from: '192.168.1.51', day: 'Sun Dec  6', at: '09:58', end: 'still logged in', k: 20958 },
    { u: 'sam', tty: 'pts/0', from: '192.168.1.51', day: 'Sat Dec  5', at: '18:20', end: '- 19:02  (00:42)', k: 11820 },
    { u: 'reboot', tty: 'system boot', from: '6.8.0-49-generic', day: 'Sat Dec  5', at: '08:01', end: 'still running', k: 10801 }
  ]; };
  var loginLine = function (l) { return padR(l.u, 8) + ' ' + padR(l.tty, 12) + ' ' + padR(l.from, 16) + ' ' + l.day + ' ' + l.at + '   ' + l.end; };

  /* ── nginx: the settings in /etc/nginx/sites-enabled/default, checked by nginx -t, and in force only after a reload ── */
  var NGINX_SITE = 'server {\n    listen 80 default_server;\n    root /var/www/html;\n    index index.html index.nginx-debian.html;\n    server_name _;\n\n    location / {\n        try_files $uri $uri/ =404;\n    }\n}\n';
  var NGINX_KNOWN = ['server', 'listen', 'root', 'index', 'server_name', 'location', 'try_files', 'add_header', 'server_tokens', 'return', 'error_page', 'include', 'ssl_certificate', 'ssl_certificate_key', 'rewrite', 'proxy_pass', 'expires', 'autoindex', 'gzip', 'charset', 'client_max_body_size', 'access_log', 'error_log', 'deny', 'allow',
    'proxy_set_header', 'proxy_http_version', 'proxy_read_timeout', 'proxy_connect_timeout', 'proxy_redirect', 'ssl_protocols', 'ssl_ciphers', 'ssl_prefer_server_ciphers', 'ssl_session_timeout', 'ssl_session_cache', 'ssl_session_tickets', 'ssl_ecdh_curve', 'http2'];
  P.nginxInstall = function () {
    var etc = this.node('/etc'), www = this.node('/var/www');
    etc.kids.nginx = D({ 'nginx.conf': F('user www-data;\nworker_processes auto;\n\nhttp {\n    include /etc/nginx/mime.types;\n    include /etc/nginx/sites-enabled/*;\n}\n'), 'sites-available': D({ 'default': F(NGINX_SITE) }), 'sites-enabled': D({}) });
    etc.kids.nginx.kids['sites-enabled'].kids['default'] = { t: 'l', to: '/etc/nginx/sites-available/default', mode: 511, own: 'root', grp: 'root', mt: NOW };
    if (www && !www.kids.html) www.kids.html = D({ 'index.nginx-debian.html': F('<!DOCTYPE html>\n<title>Welcome to nginx!</title>\n<h1>Welcome to nginx!</h1>\n') });
    this.svc.nginx = { active: true, enabled: true, port: 80, bind: '0.0.0.0' };
    this.svc.nginx.cfg = this.nginxRead().cfg;
  };
  P.nginxRead = function () {                         // -> { cfg: { headers, tokens, root, index, servers }, err: '…' }
    var self = this, en = this.node('/etc/nginx/sites-enabled'), names = en && en.t === 'd' ? keys(en.kids) : [], cfg = { headers: [], tokens: true, root: '/var/www/html', index: ['index.html'] }, err = null, files = [];
    if (!names.length) names = ['default'];
    names.forEach(function (nm) {                       // every site that's enabled, each read in turn as nginx's include does
      var path = '/etc/nginx/sites-enabled/' + nm, f = nm === 'default' && !(en && en.kids[nm]) ? self.node('/etc/nginx/sites-available/default') : self.node(path), depth = 0, pending = null;
      if (err) return;
      if (!f || f.t !== 'f') { err = 'nginx: [emerg] open() "' + path + '" failed (2: No such file or directory)'; return; }
      files.push({ path: path, data: f.data });
    lines(f.data).forEach(function (raw, i) {
      if (err) return;
      var l = raw.replace(/#.*$/, '').trim(), words, name, n = i + 1;
      if (!l) return;
      if (pending && !/^[;{}]/.test(l)) { err = 'nginx: [emerg] directive "' + pending.name + '" is not terminated by ";" in ' + path + ':' + pending.n; return; }
      pending = null;
      if (l === '}') { depth--; if (depth < 0) err = 'nginx: [emerg] unexpected "}" in ' + path + ':' + n; return; }
      words = l.replace(/[;{]\s*$/, '').match(/"[^"]*"|'[^']*'|\S+/g) || []; name = words[0];
      if (NGINX_KNOWN.indexOf(name) < 0) { err = 'nginx: [emerg] unknown directive "' + name + '" in ' + path + ':' + n; return; }
      if (/\{\s*$/.test(l)) { depth++; return; }
      if (!/;\s*$/.test(l)) { pending = { name: name, n: n }; return; }
      words = words.map(function (w) { return w.replace(/^["']|["']$/g, ''); });
      if (name === 'add_header') {
        if (words.length < 3 || words.length > 4 || (words[3] && words[3] !== 'always')) { err = 'nginx: [emerg] invalid number of arguments in "add_header" directive in ' + path + ':' + n; return; }
        cfg.headers.push({ name: words[1], value: words[2] });
      }
      if (name === 'server_tokens') { if (!/^(on|off)$/.test(words[1] || '')) { err = 'nginx: [emerg] invalid value "' + (words[1] || '') + '" in "server_tokens" directive, it must be "on" or "off" in ' + path + ':' + n; return; } cfg.tokens = words[1] === 'on'; }
      if (name === 'root' && words[1]) cfg.root = words[1];
      if (name === 'index') cfg.index = words.slice(1);
    });
    if (!err && pending) err = 'nginx: [emerg] unexpected end of file, expecting ";" or "}" in ' + path + ':' + pending.n;
    if (!err && depth > 0) err = 'nginx: [emerg] unexpected end of file, expecting "}" in ' + path + ':' + lines(f.data).length;
    });
    if (!err) { var st = nginxShape(this, files); if (st.err) err = st.err; else if (st.fancy) cfg.servers = st.servers; }      // servers, locations and TLS: in the part for Networking Level 5
    return { cfg: cfg, err: err };
  };
  /* What the local nginx sends back for a path: its headers in force, and a file from its root, or its own 404 page. */
  P.nginxServe = function (path) {
    var c = (this.svc.nginx && this.svc.nginx.cfg) || { headers: [], tokens: true, root: '/var/www/html', index: ['index.html'] }, self = this, p = (path || '/').split('?')[0], f = null, out;
    if (/\/$/.test(p)) c.index.some(function (ix) { f = self.node(c.root + p + ix); return f && f.t === 'f'; });
    else f = this.node(c.root + p);
    out = { server: c.tokens ? 'nginx/1.24.0 (Ubuntu)' : 'nginx', extra: c.headers.map(function (h) { return h.name + ': ' + h.value; }) };
    if (f && f.t === 'f') { out.code = 200; out.page = f.data; out.type = /\.txt$/.test(p) ? 'text/plain' : 'text/html'; }
    else { out.code = 404; out.page = '<html>\n<head><title>404 Not Found</title></head>\n<body>\n<center><h1>404 Not Found</h1></center>\n<hr><center>' + out.server + '</center>\n</body>\n</html>\n'; out.type = 'text/html'; out.extra = []; }
    return out;
  };

  /* ── gpg: public keys and signatures. A key or signature is a block of letters, as in real life; inside, it says whose it is. ── */
  var armour = function (kind, obj) { var b = b64enc(JSON.stringify(obj)), rows = []; while (b.length) { rows.push(b.slice(0, 64)); b = b.slice(64); } return '-----BEGIN PGP ' + kind + '-----\n\n' + rows.join('\n') + '\n-----END PGP ' + kind + '-----\n'; };
  var unarmour = function (kind, text) { var m = new RegExp('-----BEGIN PGP ' + kind + '-----([\\s\\S]*?)-----END PGP ' + kind + '-----').exec(text || ''), o; if (!m) return null; try { o = JSON.parse(b64dec(m[1].replace(/\s+/g, ''))); } catch (e) { return null; } return o; };
  var spaced = function (fp) { return fp.replace(/(.{4})/g, '$1 ').trim().replace(/^((?:\S{4} ){5})/, '$1 '); };
  var REAL_KEY = { fp: '6F1A2C3B4D5E6F708192A3B4C5D6E7F809123456', uid: 'Loop Release Signing <release@loop.example>', made: '2026-01-15' };
  var FAKE_KEY = { fp: '0B7E44D19A3C51F2E8D60A7B3C9F1E2D4A5B6C7D', uid: 'Loop Release Signing <release@loop.example>', made: '2026-11-30' };
  P.gpgSign = function (key, data) { return armour('SIGNATURE', { k: key.fp, h: sha256(data) }); };

  Object.assign(CMDS, {
    last: function (args) {
      var o = parse(args, 'last', 'ia', 'n'), who = o.rest[0], list = (this.logins || LOGINS()).slice().sort(function (a, b) { return b.k - a.k; });
      if (who) list = list.filter(function (l) { return l.u === who; });
      if (o.f.n) list = list.slice(0, +o.f.n);
      return unlines(list.map(loginLine)) + '\nwtmp begins Sun Nov  1 08:00:12 2026\n';
    },
    who: function () {
      return unlines((this.logins || LOGINS()).filter(function (l) { return l.end === 'still logged in'; }).map(function (l) { return padR(l.u, 8) + ' ' + padR(l.tty, 12) + ' 2026-12-0' + (l.day.slice(-1)) + ' ' + l.at + ' (' + l.from + ')'; }));
    },
    nginx: function (args) {
      var o = parse(args, 'nginx', 'tqTv', 's'), r;
      if (o.f.v) return 'nginx version: nginx/1.24.0 (Ubuntu)\n';
      if (!o.f.t && !o.f.T) throw new Fail('nginx: it already runs as a service. Test its settings with sudo nginx -t, then sudo systemctl reload nginx');
      if (!this.su) throw new Fail('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)\n(Testing the settings needs root: sudo nginx -t)', 1);
      r = this.nginxRead();
      if (r.err) throw new Fail(r.err + '\nnginx: configuration file /etc/nginx/nginx.conf test failed', 1);
      if (o.f.T) return this.node('/etc/nginx/sites-available/default').data;
      return o.f.q ? '' : 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n';
    },
    gpg: function (args, stdin, res) {
      var self = this, ring = this.gpgRing || (this.gpgRing = {}), cmd = null, rest = [], i, a, out = [], k, sig, data, key, made = function () { if (!self.node('~/.gnupg')) { self.node(HOME).kids['.gnupg'] = sd({}, oct('700')); out.push("gpg: directory '" + HOME + "/.gnupg' created", "gpg: keybox '" + HOME + "/.gnupg/pubring.kbx' created", 'gpg: ' + HOME + '/.gnupg/trustdb.gpg: trustdb created'); } };
      for (i = 0; i < args.length; i++) { a = args[i]; if (/^--(import|verify|list-keys|fingerprint|delete-keys)$/.test(a) || a === '-k') cmd = a === '-k' ? '--list-keys' : a; else if (a === '--batch' || a === '--yes' || a === '-q') continue; else rest.push(a); }
      if (!cmd) throw new Fail('gpg: this practice machine knows --import, --verify, --list-keys and --fingerprint', 2);
      if (cmd === '--import') {
        if (!rest.length) throw new Fail('gpg: give it a key file: gpg --import key.asc', 2);
        made();
        key = unarmour('PUBLIC KEY BLOCK', this.read(rest[0], 'gpg'));
        if (!key) throw new Fail(out.concat(['gpg: no valid OpenPGP data found.', 'gpg: Total number processed: 0']).join('\n'), 2);
        k = key.fp.slice(-16);
        if (ring[key.fp]) { res.err.push(out.concat(['gpg: key ' + k + ': "' + key.uid + '" not changed', 'gpg: Total number processed: 1', 'gpg:              unchanged: 1']).join('\n')); res.info = true; return ''; }
        ring[key.fp] = key;
        res.err.push(out.concat(['gpg: key ' + k + ': public key "' + key.uid + '" imported', 'gpg: Total number processed: 1', 'gpg:               imported: 1']).join('\n'));
        res.info = true; return '';
      }
      if (cmd === '--list-keys' || cmd === '--fingerprint') {
        made(); if (out.length) { res.err.push(out.join('\n')); res.info = true; }
        // as gpg does: a list of every key starts with the keyring's name, and a list of the keys asked for by name doesn't
        k = keys(ring).filter(function (f) { return !rest.length || ring[f].uid.toLowerCase().indexOf(rest[0].toLowerCase()) >= 0 || f.indexOf(rest[0].replace(/\s+/g, '').toUpperCase()) >= 0; });
        return k.length ? (!rest.length ? HOME + '/.gnupg/pubring.kbx\n' + '-'.repeat(HOME.length + 19) + '\n' : '') + k.map(function (f) { return 'pub   ed25519 ' + ring[f].made + ' [SC]\n      ' + (cmd === '--fingerprint' ? spaced(f) : f) + '\nuid           [ unknown] ' + ring[f].uid + '\n'; }).join('\n') : '';
      }
      if (cmd === '--delete-keys') { k = keys(ring).filter(function (f) { return rest[0] && f.indexOf(rest[0].replace(/\s+/g, '').toUpperCase()) >= 0; }); if (!k.length) throw new Fail('gpg: key "' + (rest[0] || '') + '" not found: Not found', 2); k.forEach(function (f) { delete ring[f]; }); return ''; }
      // --verify sig [data]
      if (!rest.length) throw new Fail('gpg: give it the signature, then the file it signs: gpg --verify SHA256SUMS.sig SHA256SUMS', 2);
      sig = unarmour('SIGNATURE', this.read(rest[0], 'gpg'));
      if (!sig) throw new Fail('gpg: no valid OpenPGP data found.\ngpg: the signature could not be verified.\nPlease remember that the signature file (.sig or .asc)\nshould be the first file given on the command line.', 2);
      data = this.read(rest[1] || rest[0].replace(/\.(sig|asc|gpg)$/, ''), 'gpg');
      out.push('gpg: Signature made Sun 06 Dec 2026 09:00:00 GMT', 'gpg:                using EDDSA key ' + sig.k);
      key = ring[sig.k];
      if (!key) throw new Fail(out.concat(["gpg: Can't check signature: No public key"]).join('\n'), 2);
      if (sha256(data) !== sig.h) throw new Fail(out.concat(['gpg: BAD signature from "' + key.uid + '" [unknown]']).join('\n'), 1);
      res.err.push(out.concat(['gpg: Good signature from "' + key.uid + '" [unknown]', 'gpg: WARNING: This key is not certified with a trusted signature!', 'gpg:          There is no indication that the signature belongs to the owner.', 'Primary key fingerprint: ' + spaced(key.fp)]).join('\n'));
      res.info = true; return '';
    }
  });
