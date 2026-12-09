  /* ── Networking, Level 5: nginx in front of apps (proxy_pass, return, TLS), certificates and their chains (openssl), packets
     too big for the path (ping -M do), the resolver's cache (resolvectl), a DNS and DHCP server of your own (dnsmasq), the clock
     (timedatectl), and IPv6 further. Ethical hacking Level 5 uses the same TLS: openssl s_client and nginx's ssl_protocols. ── */

  /* ── nginx, read as blocks: servers, their ports and names, locations, proxy_pass and return, and TLS ── */
  var NGINX_PROTOCOLS = ['SSLv2', 'SSLv3', 'TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'];
  function nginxShape(sim, files) {                      // -> { servers, fancy, err }. fancy: anything beyond Level 4's one plain server, so older lessons are served as before
    var servers = [], err = null, fancy = files.length > 1;
    files.forEach(function (file) {
      var toks = [], stack = [], cur = null, loc = null, i, t, words, name, m;
      if (err) return;
      lines(file.data).forEach(function (raw, n) { (raw.replace(/#.*$/, '').match(/"[^"]*"|'[^']*'|[{};]|[^\s{};]+/g) || []).forEach(function (w) { toks.push({ w: w.replace(/^["']|["']$/g, ''), n: n + 1, q: /^["']/.test(w) }); }); });
      words = [];
      for (i = 0; i < toks.length && !err; i++) {
        t = toks[i];
        if (t.w === '{' && !t.q) { name = words[0] ? words[0].w : ''; stack.push(name); if (name === 'server') { cur = { listen: [], names: [], locs: [], ssl: {}, line: words[0].n, path: file.path }; servers.push(cur); } else if (name === 'location' && cur) { loc = { exact: words[1] && words[1].w === '=', path: words[words.length - 1].w, line: words[0].n }; cur.locs.push(loc); } words = []; continue; }
        if (t.w === '}' && !t.q) { name = stack.pop(); if (name === 'server') cur = null; else if (name === 'location') loc = null; words = []; continue; }
        if (t.w !== ';' || t.q) { words.push(t); continue; }
        if (!words.length) continue;
        name = words[0].w; var a = words.slice(1).map(function (x) { return x.w; }), at = file.path + ':' + words[0].n, inside = stack[stack.length - 1];
        words = [];
        if ((name === 'proxy_pass' || name === 'proxy_set_header') && inside !== 'location' && !(name === 'proxy_set_header' && inside === 'server')) { err = 'nginx: [emerg] "' + name + '" directive is not allowed here in ' + at; break; }
        if (/^ssl_/.test(name) && inside === 'location') { err = 'nginx: [emerg] "' + name + '" directive is not allowed here in ' + at; break; }
        if (!cur) continue;
        if (name === 'listen') { m = /^(?:\[::\]:|\*:|0\.0\.0\.0:|127\.0\.0\.1:)?(\d+)$/.exec(a[0] || ''); cur.listen.push({ port: m ? +m[1] : 80, ssl: a.indexOf('ssl') >= 0, six: /^\[/.test(a[0] || ''), dflt: a.indexOf('default_server') >= 0, line: at }); if (a.indexOf('ssl') >= 0 || (m && +m[1] !== 80)) fancy = true; }
        else if (name === 'server_name') cur.names = cur.names.concat(a);
        else if (name === 'proxy_pass') { if (!/^https?:\/\//.test(a[0] || '')) { err = 'nginx: [emerg] invalid URL prefix in ' + at; break; } loc.proxy = a[0]; fancy = true; }
        else if (name === 'proxy_set_header') { (loc || cur).set = (loc || cur).set || {}; (loc || cur).set[String(a[0]).toLowerCase()] = a.slice(1).join(' '); }
        else if (name === 'return') { (loc || cur).ret = { code: +a[0], to: a[1] || '' }; fancy = true; }
        else if (name === 'ssl_certificate') cur.ssl.cert = a[0];
        else if (name === 'ssl_certificate_key') cur.ssl.key = a[0];
        else if (name === 'ssl_protocols') { for (m = 0; m < a.length; m++) if (NGINX_PROTOCOLS.indexOf(a[m]) < 0) { err = 'nginx: [emerg] invalid value "' + a[m] + '" in ' + at; break; } cur.ssl.protocols = a; }
        else if (name === 'ssl_ciphers') cur.ssl.ciphers = a[0];
        else if (name === 'ssl_prefer_server_ciphers') cur.ssl.prefer = a[0];
        else if (name === 'root') (loc || cur).root = a[0];
        else if (name === 'add_header') { (loc || cur).add = ((loc || cur).add || []).concat([{ name: a[0], value: a[1], always: a[2] === 'always' }]); }
      }
    });
    servers.forEach(function (sv) {                       // TLS: a port with ssl needs a certificate, and the files have to be there
      if (err) return;
      var tls = sv.listen.filter(function (l) { return l.ssl; })[0], f;
      if (!tls) return;
      if (!sv.ssl.cert) { err = 'nginx: [emerg] no "ssl_certificate" is defined for the "listen ... ssl" directive in ' + tls.line; return; }
      [sv.ssl.cert, sv.ssl.key].forEach(function (p) {
        if (err || !p) return;
        f = sim.node(p);
        if (!f || f.t !== 'f') err = 'nginx: [emerg] cannot load certificate' + (p === sv.ssl.key ? ' key' : '') + ' "' + p + '": BIO_new_file() failed (SSL: error:80000002:system library::No such file or directory:calling fopen(' + p + ', r) error:10000080:BIO routines::no such file)';
      });
    });
    return { servers: servers, fancy: fancy, err: err };
  }
  P.nginxPorts = function () {                           // the ports nginx listens on, once its settings ask for more than port 80
    var c = this.svc.nginx && this.svc.nginx.active && this.svc.nginx.cfg, out = [];
    if (!c || !c.servers) return out;
    c.servers.forEach(function (sv) { (sv.listen.length ? sv.listen : [{ port: 80 }]).forEach(function (l) { if (out.indexOf(l.port) < 0) out.push(l.port); }); });
    return out;
  };
  var REASON = { 200: 'OK', 201: 'Created', 301: 'Moved Permanently', 302: 'Found', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Time-out' };
  var nginxPage = function (code, server) { var t = code + ' ' + (REASON[code] || ''); return '<html>\n<head><title>' + t + '</title></head>\n<body>\n<center><h1>' + t + '</h1></center>\n<hr><center>' + server + '</center>\n</body>\n</html>\n'; };
  /* A request to this machine's nginx: which server (by port, then by name), which location (the longest prefix), then a redirect,
     a request passed on to an app, or a file from the root. -> { code, page, server, type, extra, location } */
  P.nginxReq = function (q) {
    var self = this, c = this.svc.nginx.cfg, tokens = c.tokens ? 'nginx/1.24.0 (Ubuntu)' : 'nginx', path = (q.path || '/').split('?')[0], sv, cands, loc = null, out, up, m, l, heads, sent, upath, ap;
    cands = c.servers.filter(function (s) { return (s.listen.length ? s.listen : [{ port: 80 }]).some(function (x) { return x.port === q.port && !!x.ssl === !!q.ssl; }); });
    if (!cands.length) return null;
    sv = cands.filter(function (s) { return s.names.indexOf(q.host) >= 0; })[0] || cands.filter(function (s) { return s.listen.some(function (x) { return x.dflt; }); })[0] || cands[0];
    sv.locs.forEach(function (x) { if (x.exact ? path === x.path : path.indexOf(x.path) === 0) { if (!loc || x.exact || (!loc.exact && x.path.length > loc.path.length)) loc = x; } });
    var adds = function (code) { return (loc && loc.add ? loc.add : sv.add || []).filter(function (h) { return h.always || [200, 201, 204, 206, 301, 302, 303, 304, 307, 308].indexOf(code) >= 0; }).map(function (h) { return h.name + ': ' + h.value; }); };      // each server's own headers, or a location's in place of them, as nginx inherits them
    var ret = (loc && loc.ret) || sv.ret;
    if (ret) {
      var to = ret.to.replace(/\$host/g, q.host).replace(/\$request_uri/g, q.path || '/').replace(/\$scheme/g, q.ssl ? 'https' : 'http'), page = nginxPage(ret.code, tokens);
      return { code: ret.code, page: page, server: tokens, type: 'text/html', extra: (ret.code >= 300 && ret.code < 400 ? ['Location: ' + to] : []).concat(adds(ret.code)) };
    }
    if (loc && loc.proxy) {
      m = /^https?:\/\/([^\/:]+)(?::(\d+))?(\/.*)?$/.exec(loc.proxy); up = { host: m[1], port: m[2] ? +m[2] : 80, uri: m[3] };
      upath = up.uri !== undefined ? up.uri + path.slice(loc.path.length) : path;          // with a path after the address, the location's part is swapped for it
      l = this.listening().filter(function (x) { return x.port === up.port && (up.host === 'localhost' || up.host === '127.0.0.1' || x.bind !== '127.0.0.1'); })[0];
      ap = l && this.svc[l.name] && this.svc[l.name].app;
      if (!ap) {
        this.nginxLog('connect() failed (111: Connection refused) while connecting to upstream, client: ' + q.client + ', server: ' + (sv.names[0] || '') + ', request: "' + (q.method || 'GET') + ' ' + (q.path || '/') + ' HTTP/1.1", upstream: "' + loc.proxy.replace(/\/$/, '').replace(/^(https?:\/\/[^\/]+).*$/, '$1') + upath + '", host: "' + q.host + '"');
        return { code: 502, page: nginxPage(502, tokens), server: tokens, type: 'text/html', extra: adds(502) };
      }
      heads = { host: up.host + (m[2] ? ':' + up.port : '') };
      var set = Object.assign({}, sv.set || {}, loc.set || {});
      keys(set).forEach(function (k) { heads[k] = set[k].replace(/\$proxy_add_x_forwarded_for/g, q.forwarded ? q.forwarded + ', ' + q.client : q.client).replace(/\$remote_addr/g, q.client).replace(/\$host/g, q.host).replace(/\$scheme/g, q.ssl ? 'https' : 'http'); });
      sent = this.appServe(l.name, upath, heads);
      return { code: sent.code, page: sent.page, server: tokens, type: sent.type, extra: adds(sent.code) };
    }
    out = this.nginxServe(path);
    out.server = tokens; out.extra = adds(out.code);      // headers marked always go on error pages too
    if (out.code === 404) out.page = nginxPage(404, tokens);
    return out;
  };
  P.nginxLog = function (msg) {                          // nginx's own error log
    var d = this.node('/var/log/nginx');
    if (!d) { this.node('/var/log').kids.nginx = D({}, 493, 'root', 'adm'); d = this.node('/var/log/nginx'); }
    if (!d.kids['error.log']) d.kids['error.log'] = F('', oct('640'), 'www-data', 'adm');
    d.kids['error.log'].data += '2026/12/06 10:30:00 [error] 2412#2412: *1 ' + msg + '\n';
  };
  /* An app of the household's own, listening on this machine only. It answers every path, and says what it was sent. */
  P.appServe = function (name, path, heads) {
    var a = this.svc[name].app, body = a.title + '\npath: ' + path + '\nhost: ' + (heads.host || '') + '\n';
    ['x-real-ip', 'x-forwarded-for', 'x-forwarded-proto'].forEach(function (k) { if (heads[k]) body += k + ': ' + heads[k] + '\n'; });
    return { code: 200, page: body, type: 'text/plain; charset=utf-8', server: 'Werkzeug/3.0.1 Python/3.12.3' };
  };

  /* ── certificates: a file of them, as a PEM block of letters; inside, who it's for, who signed it, and when it runs out ── */
  var DN_R11 = "C = US, O = Let's Encrypt, CN = R11", DN_ROOT = 'C = US, O = Internet Security Research Group, CN = ISRG Root X1', DN_HOME = 'C = GB, O = Home, CN = Home CA';
  var CERT_R11 = { s: DN_R11, i: DN_ROOT, nb: 'Mar 13 00:00:00 2024 GMT', na: 'Mar 12 23:59:59 2027 GMT', key: 'rsaEncryption, 2048 (bit)', sig: 'RSA-SHA256' };
  var pem = function (c) { var b = b64enc(JSON.stringify(c)), rows = []; while (b.length) { rows.push(b.slice(0, 64)); b = b.slice(64); } return '-----BEGIN CERTIFICATE-----\n' + rows.join('\n') + '\n-----END CERTIFICATE-----\n'; };
  var unpem = function (text) { var out = [], re = /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g, m; while ((m = re.exec(text || ''))) { try { out.push(JSON.parse(b64dec(m[1].replace(/\s+/g, '')))); } catch (e) { out.push(null); } } return out; };
  var MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var certMs = function (t) { var m = /^(\w{3})\s+(\d+) (\d\d):(\d\d):(\d\d) (\d{4})/.exec(t); return m ? Date.UTC(+m[6], MON[m[1]], +m[2], +m[3], +m[4], +m[5]) : 0; };
  P.clockMs = function () { return this.clockOff ? Date.UTC(2023, 0, 1, 0, 0, 0) : Date.UTC(2026, 11, 6, 10, 30, 0); };      // sim clock wrong: the machine thinks it's 1 January 2023
  /* What a site on the practice internet sends: its certificate and, unless the chain is broken, the one that signed it */
  P.siteChain = function (h, host) {
    var st = h.web.cert || 'ok', d = { ok: ['Oct 20 00:00:00 2026 GMT', 'Jan 18 23:59:59 2027 GMT'], soon: ['Sep 16 00:00:00 2026 GMT', 'Dec 15 23:59:59 2026 GMT'], expired: ['Sep  1 00:00:00 2026 GMT', 'Nov 30 23:59:59 2026 GMT'], selfsigned: ['Jan  1 00:00:00 2026 GMT', 'Dec 31 23:59:59 2035 GMT'], wrongname: ['Oct 20 00:00:00 2026 GMT', 'Jan 18 23:59:59 2027 GMT'] }[st];
    var name = (h.web.names || [])[0] || keys(this.net.hosts).filter(function (k) { return this.net.hosts[k].web === h.web; }, this)[0] || host;
    var leaf = { s: 'CN = ' + (st === 'selfsigned' ? 'localhost' : st === 'wrongname' ? 'parked.example' : name), i: st === 'selfsigned' ? 'CN = localhost' : DN_R11, nb: d[0], na: d[1], key: 'rsaEncryption, 2048 (bit)', sig: 'RSA-SHA256', san: st === 'selfsigned' ? ['localhost'] : st === 'wrongname' ? ['parked.example'] : (h.web.names || [name]) };
    return st === 'selfsigned' || h.web.chain === 'broken' ? [leaf] : [leaf, CERT_R11];
  };
  /* Checks a chain the way OpenSSL does: up through the certificates sent, to a root this machine trusts. -> { code, text, depth } */
  P.verifyChain = function (chain, extra) {
    var trusted = [DN_ROOT].concat(this.trustCA || [], extra || []), now = this.clockMs(), i, c, next, k;
    for (i = 0; i < chain.length; i++) { c = chain[i]; if (certMs(c.na) < now) return { code: 10, text: 'certificate has expired', depth: i }; if (certMs(c.nb) > now) return { code: 9, text: 'certificate is not yet valid', depth: i }; }
    for (i = 0, c = chain[0]; i < 6; i++) {
      if (trusted.indexOf(c.i) >= 0) return { code: 0, text: 'ok', depth: i + 1 };
      if (c.s === c.i) return i === 0 ? { code: 18, text: 'self-signed certificate', depth: 0 } : { code: 19, text: 'self-signed certificate in certificate chain', depth: i };
      next = null; for (k = 0; k < chain.length; k++) if (chain[k].s === c.i) next = chain[k];
      if (!next) return { code: 20, text: 'unable to get local issuer certificate', depth: i, first: i === 0 };
      c = next;
    }
    return { code: 20, text: 'unable to get local issuer certificate', depth: i };
  };
  var CURL60 = { 10: 'SSL certificate problem: certificate has expired', 9: 'SSL certificate problem: certificate is not yet valid', 18: 'SSL certificate problem: self-signed certificate', 19: 'SSL certificate problem: self-signed certificate in certificate chain', 20: 'SSL certificate problem: unable to get local issuer certificate' };
  /* A TLS connection to the local nginx: the certificate it would send, and the protocols it would accept */
  P.localTls = function (port, sni) {
    var c = this.svc.nginx && this.svc.nginx.active && this.svc.nginx.cfg, svs, sv, f;
    if (!c || !c.servers) return null;
    svs = c.servers.filter(function (s) { return s.listen.some(function (l) { return l.port === port && l.ssl; }); });
    if (!svs.length) return null;
    sv = svs.filter(function (s) { return s.names.indexOf(sni) >= 0; })[0] || svs.filter(function (s) { return s.listen.some(function (l) { return l.dflt; }); })[0] || svs[0];
    f = this.node(sv.ssl.cert);
    return { chain: unpem(f ? f.data : '').filter(Boolean), protocols: (sv.ssl.protocols || ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3']).filter(function (p) { return p === 'TLSv1.2' || p === 'TLSv1.3'; }), names: sv.names };      // Ubuntu's OpenSSL won't serve TLS 1.0 or 1.1, whatever nginx is told
  };

  /* ── openssl: s_client, to see what a server sends, and x509, to read a certificate ── */
  var TID = '40C7B9C2F07F0000';                          // the thread number OpenSSL puts in front of its errors
  var NOCERT = function (read, wrote, ver) { return ['CONNECTED(00000003)', '---', 'no peer certificate available', '---', 'No client certificate CA names sent', '---', 'SSL handshake has read ' + read + ' bytes and written ' + wrote + ' bytes', 'Verification: OK', '---', 'New, (NONE), Cipher is (NONE)', 'Secure Renegotiation IS NOT supported', 'Compression: NONE', 'Expansion: NONE', 'No ALPN negotiated'].concat(ver ? ['SSL-Session:', '    Protocol  : ' + ver, '    Cipher    : 0000', '    Session-ID: ', '    Session-ID-ctx: ', '    Master-Key: ', '    PSK identity: None', '    PSK identity hint: None', '    SRP username: None', '    Start Time: 1796553000', '    Timeout   : 7200 (sec)', '    Verify return code: 0 (ok)', '    Extended master secret: no', '---'] : ['Early data was not sent', 'Verify return code: 0 (ok)', '---']); };
  var CIPHER = { 'TLSv1.3': 'TLS_AES_256_GCM_SHA384', 'TLSv1.2': 'ECDHE-RSA-AES256-GCM-SHA384', 'TLSv1.1': 'ECDHE-RSA-AES256-SHA', 'TLSv1': 'ECDHE-RSA-AES256-SHA' };
  P.sClient = function (args, stdin, res) {
    var a = args.slice(), o = { brief: false, show: false, ca: null, sni: null, want: null, low: false, vhost: null }, x, target, m, host, port, r, h, tls, chain, offered, client, ver, v, out = [], err = [], k, depth, sni;
    while (a.length) {
      x = a.shift();
      if (x === '-connect') target = a.shift(); else if (x === '-servername') o.sni = a.shift(); else if (x === '-brief') o.brief = true; else if (x === '-showcerts') o.show = true;
      else if (x === '-CAfile') o.ca = a.shift(); else if (/^-tls1(_[123])?$/.test(x)) o.want = { '-tls1': 'TLSv1', '-tls1_1': 'TLSv1.1', '-tls1_2': 'TLSv1.2', '-tls1_3': 'TLSv1.3' }[x];
      else if (x === '-cipher') o.low = /@SECLEVEL=0/.test(a.shift() || ''); else if (x === '-verify_hostname') o.vhost = a.shift();
      else if (x === '-quiet' || x === '-no_ign_eof' || x === '-crlf') continue;
      else throw new Fail('s_client: Unknown option: ' + x + '\ns_client: Use -help for summary.', 1);
    }
    m = /^([^:]+)(?::(\d+))?$/.exec(target || 'localhost:4433'); host = m[1]; port = m[2] ? +m[2] : 4433;
    r = this.resolve(host);
    if (r.fail) throw new Fail(TID + ':error:10080002:BIO routines:BIO_lookup_ex:system lib:../crypto/bio/bio_addr.c:738:Name or service not known\nconnect:errno=0', 1);
    var refused = function () { return new Fail(TID + ':error:8000006F:system library:BIO_connect:Connection refused:../crypto/bio/bio_sock2.c:114:calling connect()\n' + TID + ':error:10000067:BIO routines:BIO_connect:connect error:../crypto/bio/bio_sock2.c:116:\nconnect:errno=111', 1); };
    sni = o.sni || (ipRe.test(host) ? null : host);
    if (r.ip === '127.0.0.1' || r.ip === '192.168.1.42') {
      tls = this.localTls(port, sni);
      if (!tls) throw refused();
      chain = tls.chain; offered = tls.protocols;
    } else {
      if (this.reach(r.ip) !== 'ok') throw new Fail(TID + ':error:8000006E:system library:BIO_connect:Connection timed out:../crypto/bio/bio_sock2.c:114:calling connect()\n' + TID + ':error:10000067:BIO routines:BIO_connect:connect error:../crypto/bio/bio_sock2.c:116:\nconnect:errno=110', 1);
      h = this.hostByIp(r.ip);
      if (!h || !h.web || !h.web.https || port !== 443) throw refused();
      chain = this.siteChain(h, host); offered = h.web.tls || ['TLSv1.2', 'TLSv1.3'];
    }
    if (!chain.length) throw new Fail(TID + ':error:0A000410:SSL routines:ssl3_read_bytes:sslv3 alert handshake failure:../ssl/record/rec_layer_s3.c:1599:SSL alert number 40', 1);
    client = o.want ? [o.want] : ['TLSv1.2', 'TLSv1.3'];
    if (o.want && (o.want === 'TLSv1' || o.want === 'TLSv1.1') && !o.low) { res.err.push(TID + ':error:0A0000BF:SSL routines:tls_setup_handshake:no protocols available:../ssl/statem/statem_lib.c:104:'); res.code = 1; return o.brief ? '' : unlines(NOCERT(0, 7)); }      // Ubuntu's own OpenSSL won't even try the old versions at its usual security level
    ver = client.filter(function (p) { return offered.indexOf(p) >= 0; }).pop();
    if (!ver) {
      var order = ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'];
      if (order.indexOf(offered[offered.length - 1]) < order.indexOf(client[0])) res.err.push(TID + ':error:0A000102:SSL routines:ssl_choose_client_version:unsupported protocol:../ssl/statem/statem_lib.c:1983:');
      else res.err.push(TID + ':error:0A00042E:SSL routines:ssl3_read_bytes:tlsv1 alert protocol version:../ssl/record/rec_layer_s3.c:1599:SSL alert number 70');
      res.code = 1;
      return o.brief ? '' : unlines(NOCERT(7, client[0] === 'TLSv1.3' ? 228 : 104, client.length === 1 ? client[0] : 'TLSv1.3'));
    }
    var cas = o.ca ? unpem(this.read(o.ca, 's_client')).filter(Boolean).map(function (c) { return c.s; }) : [];
    v = this.verifyChain(chain, cas);
    if (!v.code && o.vhost && (chain[0].san || []).indexOf(o.vhost) < 0) v = { code: 62, text: 'hostname mismatch', depth: 0 };
    var final = v.code === 20 && v.first ? { code: 21, text: 'unable to verify the first certificate' } : v;
    /* the checking, as OpenSSL reports it on the error stream, from the root down */
    var subj = function (d) { return d < chain.length ? chain[d].s : chain[chain.length - 1].i; };
    if (!v.code) { for (depth = v.depth; depth >= 0; depth--) if (!o.brief) err.push('depth=' + depth + ' ' + subj(depth), 'verify return:1'); }
    else if (v.code === 20 || v.code === 18 || v.code === 19 || v.code === 62) {
      err.push('depth=' + v.depth + ' ' + subj(v.depth), 'verify error:num=' + v.code + ':' + v.text); if (!o.brief) err.push('verify return:1');
      if (v.code === 20 && v.first) { err.push('depth=0 ' + subj(0), 'verify error:num=21:unable to verify the first certificate'); if (!o.brief) err.push('verify return:1'); }
      if (!o.brief) err.push('depth=0 ' + subj(0), 'verify return:1');
    } else {
      for (depth = chain.length; depth > v.depth; depth--) if (!o.brief) err.push('depth=' + depth + ' ' + subj(depth), 'verify return:1');
      err.push('depth=' + v.depth + ' ' + subj(v.depth), 'verify error:num=' + v.code + ':' + v.text, (v.code === 10 ? 'notAfter=' + chain[v.depth].na : 'notBefore=' + chain[v.depth].nb)); if (!o.brief) err.push('verify return:1', 'depth=0 ' + subj(0), (v.code === 10 ? 'notAfter=' + chain[0].na : 'notBefore=' + chain[0].nb), 'verify return:1');
    }
    var old = ver === 'TLSv1' || ver === 'TLSv1.1', digest = old ? 'MD5-SHA1' : 'SHA256', sigt = old ? 'RSA' : 'RSA-PSS';
    if (o.brief) {
      if (!sni) err.unshift("Can't use SSL_get_servername");
      err.push('CONNECTION ESTABLISHED', 'Protocol version: ' + ver, 'Ciphersuite: ' + CIPHER[ver], 'Peer certificate: ' + chain[0].s, 'Hash used: ' + digest, 'Signature type: ' + sigt, final.code ? 'Verification error: ' + final.text : 'Verification: OK');
      if (ver !== 'TLSv1.3') err.push('Supported Elliptic Curve Point Formats: uncompressed:ansiX962_compressed_prime:ansiX962_compressed_char2');
      err.push('Server Temp Key: X25519, 253 bits', 'DONE');
      res.err.push(err.join('\n')); res.info = true; return '';
    }
    out.push('CONNECTED(00000003)', '---', 'Certificate chain');
    chain.forEach(function (c, i) { out.push(' ' + i + ' s:' + c.s, '   i:' + c.i, '   a:PKEY: ' + c.key + '; sigalg: ' + c.sig, '   v:NotBefore: ' + c.nb + '; NotAfter: ' + c.na); if (o.show) out.push(pem(c).replace(/\n$/, '')); });
    out.push('---', 'Server certificate'); if (!o.show) out.push(pem(chain[0]).replace(/\n$/, ''));
    out.push('subject=' + chain[0].s, 'issuer=' + chain[0].i, '---', 'No client certificate CA names sent', 'Peer signing digest: ' + digest, 'Peer signature type: ' + sigt, 'Server Temp Key: X25519, 253 bits', '---');
    k = 1100 + chain.length * 1200 + chain[0].s.length * 3;
    out.push('SSL handshake has read ' + k + ' bytes and written ' + (ver === 'TLSv1.3' ? 392 : 300) + ' bytes', final.code ? 'Verification error: ' + final.text : 'Verification: OK', '---', 'New, ' + ver + ', Cipher is ' + CIPHER[ver], 'Server public key is 2048 bit', 'Secure Renegotiation IS' + (ver === 'TLSv1.3' ? ' NOT' : '') + ' supported', 'Compression: NONE', 'Expansion: NONE', 'No ALPN negotiated');
    var sid = sha256(host + ver).toUpperCase();
    if (ver === 'TLSv1.3') out.push('Early data was not sent', 'Verify return code: ' + final.code + ' (' + final.text + ')', '---');
    else out.push('SSL-Session:', '    Protocol  : ' + ver, '    Cipher    : ' + CIPHER[ver], '    Session-ID: ' + sid, '    Session-ID-ctx: ', '    Master-Key: ' + (sid + sid).slice(0, 96), '    PSK identity: None', '    PSK identity hint: None', '    SRP username: None', '    Start Time: 1796553000', '    Timeout   : 7200 (sec)', '    Verify return code: ' + final.code + ' (' + final.text + ')', '    Extended master secret: yes', '---');
    err.push('DONE');
    res.err.push(err.join('\n')); res.info = true;
    return unlines(out);
  };
  P.x509 = function (args, stdin, res) {
    var a = args.slice(), src = null, show = [], noout = false, x, c, text, out = [], n;
    while (a.length) {
      x = a.shift();
      if (x === '-in') src = a.shift(); else if (x === '-noout') noout = true; else if (x === '-checkend') show.push(['checkend', a.shift()]); else if (x === '-ext') show.push(['ext', a.shift()]);
      else if (/^-(subject|issuer|dates|startdate|enddate)$/.test(x)) show.push([x.slice(1)]);
      else throw new Fail('x509: Unknown option: ' + x + '\nx509: Use -help for summary.', 1);
    }
    if (src !== null) { if (!this.node(src)) throw new Fail('Could not open file or uri for loading certificate from ' + src + '\n' + TID + ':error:80000002:system library:file_open:No such file or directory:../providers/implementations/storemgmt/file_store.c:267:calling stat(' + src + ')\nUnable to load certificate', 1); text = this.read(src, 'x509'); }
    else text = stdin === null || stdin === undefined ? '' : stdin;
    c = unpem(text)[0];
    if (!c) throw new Fail('Could not read certificate from ' + (src || '<stdin>') + '\nUnable to load certificate', 1);
    show.forEach(function (s) {
      if (s[0] === 'subject') out.push('subject=' + c.s); else if (s[0] === 'issuer') out.push('issuer=' + c.i);
      else if (s[0] === 'dates') out.push('notBefore=' + c.nb, 'notAfter=' + c.na); else if (s[0] === 'startdate') out.push('notBefore=' + c.nb); else if (s[0] === 'enddate') out.push('notAfter=' + c.na);
      else if (s[0] === 'ext') { if (s[1] !== 'subjectAltName') throw new Fail('x509: on this practice machine, -ext shows subjectAltName', 1); if (c.san) out.push('X509v3 Subject Alternative Name: ', '    ' + c.san.map(function (d) { return 'DNS:' + d; }).join(', ')); }
      else if (s[0] === 'checkend') { n = parseInt(s[1], 10); if (certMs(c.na) <= Date.UTC(2026, 11, 6, 10, 30, 0) + n * 1000) { out.push('Certificate will expire'); res.code = 1; } else out.push('Certificate will not expire'); }
    });
    if (!noout) out.push(pem(c).replace(/\n$/, ''));
    return unlines(out);
  };
  Object.assign(CMDS, {
    openssl: function (args, stdin, res) {
      var sub = args[0];
      if (sub === 'version') return 'OpenSSL 3.0.13 30 Jan 2024 (Library: OpenSSL 3.0.13 30 Jan 2024)\n';
      if (sub === 's_client') return this.sClient(args.slice(1), stdin, res);
      if (sub === 'x509') return this.x509(args.slice(1), stdin, res);
      if (sub === undefined) throw new Fail('openssl: on this practice machine, openssl knows s_client, x509 and version', 1);
      throw new Fail('Invalid command \'' + sub + '\'; type "help" for a list.', 1);
    },
    'update-ca-certificates': function () {             // trust the certificates in /usr/local/share/ca-certificates, as this machine's own
      var self = this, d = this.node('/usr/local/share/ca-certificates'), add = 0;
      needRoot(this, 'Updating certificates in /etc/ssl/certs...\nE: /etc/ssl/certs is not writable: Permission denied');
      this.trustCA = this.trustCA || [];
      if (d && d.t === 'd') keys(d.kids).filter(function (k) { return /\.crt$/.test(k); }).forEach(function (k) { unpem(d.kids[k].data).forEach(function (c) { if (c && self.trustCA.indexOf(c.s) < 0) { self.trustCA.push(c.s); add++; } }); });
      return 'Updating certificates in /etc/ssl/certs...\nrehash: warning: skipping ca-certificates.crt,it does not contain exactly one certificate or CRL\n' + add + ' added, 0 removed; done.\nRunning hooks in /etc/ca-certificates/update.d...\ndone.\n';
    }
  });
  /* sim certs notes.home: a home certificate authority, and a certificate it signed for that name, ready for nginx */
  P.homeCerts = function (name) {
    var ca = { s: DN_HOME, i: DN_HOME, nb: 'Jan  4 00:00:00 2026 GMT', na: 'Jan  2 00:00:00 2036 GMT', key: 'rsaEncryption, 2048 (bit)', sig: 'RSA-SHA256' };
    var leaf = { s: 'CN = ' + name, i: DN_HOME, nb: 'Nov  2 00:00:00 2026 GMT', na: 'Nov  2 00:00:00 2027 GMT', key: 'rsaEncryption, 2048 (bit)', sig: 'RSA-SHA256', san: [name] };
    var etc = this.node('/etc'), ssl = etc.kids.ssl || (etc.kids.ssl = D({})), home = ssl.kids.home || (ssl.kids.home = D({}));
    home.kids[name + '.crt'] = F(pem(leaf)); home.kids[name + '.key'] = F('-----BEGIN PRIVATE KEY-----\n' + b64enc(sha256('key' + name)).slice(0, 64) + '\n(the rest of the private key)\n-----END PRIVATE KEY-----\n', oct('600'));
    home.kids['home-ca.crt'] = F(pem(ca));
  };

  /* ── packets too big for the path: ping -M do -s, and an interface's MTU ── */
  P.mtu = function () { return (this.net.mtu && this.net.mtu.wlan0) || 1500; };
  var oldPing = CMDS.ping, oldIp = CMDS.ip;
  var V6 = function (name, sim) { var h = sim.net.hosts[name]; return h && h.rec && h.rec.AAAA ? h.rec.AAAA[0] : /:/.test(name) ? name : null; };
  CMDS.ping = function (args, stdin, res, name) {
    var a = args.slice(), six = name === 'ping6' || a.indexOf('-6') >= 0, size = null, df = false, n = 4, x, rest = [], r, h, state, out = [], i, ms, pm, mtu, errs = 0, got = 0, t = [];
    if (!six && a.some(function (y) { return /^[0-9a-f]*:[0-9a-f:]*$/i.test(y); })) six = true;      // an IPv6 address on its own means IPv6
    if (!six && !a.some(function (y) { return y === '-s' || y === '-M' || /^-[sM]./.test(y); })) return oldPing.call(this, args, stdin, res);      // the usual ping, as before
    for (i = 0; i < a.length; i++) {
      x = a[i];
      if (x === '-6' || x === '-4' || x === '-q') continue;
      if (x === '-s') size = +a[++i]; else if (/^-s\d+$/.test(x)) size = +x.slice(2);
      else if (x === '-M') df = a[++i] === 'do'; else if (/^-M/.test(x)) df = x.slice(2) === 'do';
      else if (x === '-c') n = Math.max(1, Math.min(10, +a[++i] || 1)); else if (/^-c\d+$/.test(x)) n = +x.slice(2);
      else if (x === '-W' || x === '-i') i++;
      else if (x.charAt(0) === '-') throw new Fail("ping: invalid option -- '" + x.charAt(1) + "'", 2);
      else rest.push(x);
    }
    if (!rest[0]) throw new Fail('ping: usage error: Destination address required', 2);
    if (size !== null && (isNaN(size) || size > 65507)) throw new Fail('ping: invalid argument: \'' + size + '\': out of range: 0 <= value <= 65507', 1);
    if (six) {
      var addr = V6(rest[0], this);
      r = /:/.test(rest[0]) ? { ip: (keys(this.net.hosts).map(function (k) { return this.net.hosts[k]; }, this).filter(function (x) { return x.rec && x.rec.AAAA && x.rec.AAAA[0] === rest[0]; })[0] || { ip: '' }).ip } : this.resolve(rest[0]);
      if (r.fail) throw new Fail('ping: ' + rest[0] + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'), 2);
      if (!addr) throw new Fail('ping: ' + rest[0] + ': No address associated with hostname', 2);
      if (this.reach(r.ip) !== 'ok' || !this.net.wifi) throw new Fail('ping: connect: Network is unreachable', 2);
      h = this.hostByIp(r.ip); ms = h ? h.ms + 0.4 : 12.0;
      out.push('PING ' + rest[0] + ' (' + addr + ') ' + (size === null ? 56 : size) + ' data bytes');
      if (h && h.v6down) { res.code = 1; return unlines(out.concat(['', '--- ' + rest[0] + ' ping statistics ---', n + ' packets transmitted, 0 received, 100% packet loss'])); }      // an IPv6 address that nothing answers on
      for (i = 1; i <= n; i++) { t.push(ms + [0, 0.4, -0.2, 0.3, 0.1, -0.1, 0.2, 0, 0.5, -0.3][i - 1]); out.push(((size === null ? 56 : size) + 8) + ' bytes from ' + addr + ': icmp_seq=' + i + ' ttl=' + (h && h.lan ? 64 : 56) + ' time=' + t[i - 1].toFixed(1) + ' ms'); }
      out.push('', '--- ' + rest[0] + ' ping statistics ---', n + ' packets transmitted, ' + n + ' received, 0% packet loss', 'rtt min/avg/max = ' + Math.min.apply(null, t).toFixed(1) + '/' + (t.reduce(function (p, q) { return p + q; }, 0) / n).toFixed(1) + '/' + Math.max.apply(null, t).toFixed(1) + ' ms');
      return unlines(out);
    }
    if (size === null) size = 56;
    r = this.resolve(rest[0]);
    if (r.fail) throw new Fail('ping: ' + rest[0] + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'), 2);
    state = this.reach(r.ip);
    if (state === 'nonet') throw new Fail('ping: connect: Network is unreachable', 2);
    h = this.hostByIp(r.ip); ms = r.ip === '127.0.0.1' ? 0.04 : h ? h.ms : 12.0; mtu = r.ip === '127.0.0.1' ? 65535 : this.mtu(); pm = h && h.pmtu ? h.pmtu : null;
    out.push('PING ' + rest[0] + ' (' + r.ip + ') ' + size + '(' + (size + 28) + ') bytes of data.');
    for (i = 1; i <= n; i++) {
      if (df && size + 28 > mtu) { out.push('ping: local error: message too long, mtu=' + mtu); errs++; continue; }
      if (state !== 'ok') continue;
      if (df && pm && size + 28 > pm.mtu) {            // a router on the way has a smaller limit: it says so, unless something drops its message
        if (pm.silent) continue;
        if (i === 1) out.push('From ' + (h.hops || ['10.20.0.1'])[0] + ' icmp_seq=1 Frag needed and DF set (mtu = ' + pm.mtu + ')'); else out.push('ping: local error: message too long, mtu=' + pm.mtu);
        errs++; continue;
      }
      t.push(ms + [0, 0.4, -0.2, 0.3, 0.1, -0.1, 0.2, 0, 0.5, -0.3][i - 1] * (ms > 1 ? 1 : 0.02)); got++;
      out.push((size + 8) + ' bytes from ' + r.ip + ': icmp_seq=' + i + ' ttl=' + (h && h.lan ? 64 : 56) + ' time=' + t[t.length - 1].toFixed(ms < 1 ? 3 : 1) + ' ms');
    }
    out.push('', '--- ' + rest[0] + ' ping statistics ---', n + ' packets transmitted, ' + got + ' received, ' + (errs ? '+' + errs + ' errors, ' : '') + Math.round((n - got) / n * 100) + '% packet loss');
    if (got) out.push('rtt min/avg/max = ' + Math.min.apply(null, t).toFixed(1) + '/' + (t.reduce(function (p, q) { return p + q; }, 0) / t.length).toFixed(1) + '/' + Math.max.apply(null, t).toFixed(1) + ' ms'); else res.code = 1;
    return unlines(out);
  };
  CMDS.ping6 = CMDS.ping;
  CMDS.ip = function (args, stdin, res) {
    var a = args.slice(), out, m, six = a[0] === '-6';
    if (six) a.shift();
    if (/^l(ink)?$/.test(a[0] || '') && a[1] === 'set' && a.indexOf('mtu') > 0) {      // ip link set dev wlan0 mtu 1400
      m = a.slice(2).filter(function (x) { return x !== 'dev'; });
      if (m[0] !== 'wlan0') throw new Fail('Cannot find device "' + m[0] + '"', 1);
      needRoot(this, 'RTNETLINK answers: Operation not permitted');
      if (!/^\d+$/.test(m[m.indexOf('mtu') + 1] || '') || +m[m.indexOf('mtu') + 1] < 1280 && false) throw new Fail('Error: argument "' + (m[m.indexOf('mtu') + 1] || '') + '" is wrong: Invalid "mtu" value', 1);
      (this.net.mtu = this.net.mtu || {}).wlan0 = +m[m.indexOf('mtu') + 1]; return '';
    }
    if (six && /^r(oute)?$/.test(a[0] || '')) return this.net.wifi ? '::1 dev lo proto kernel metric 256 pref medium\n2001:db8:42::/64 dev wlan0 proto ra metric 600 pref medium\nfe80::/64 dev wlan0 proto kernel metric 1024 pref medium\ndefault via fe80::5aef:68ff:fe11:2201 dev wlan0 proto ra metric 600 pref medium\n' : '::1 dev lo proto kernel metric 256 pref medium\n';
    if (six && /^n(eigh(bour)?)?$/.test(a[0] || '')) return this.net.wifi && this.net.gw ? 'fe80::5aef:68ff:fe11:2201 dev wlan0 lladdr 58:ef:68:11:22:01 router REACHABLE\n' : '';
    out = oldIp.call(this, args, stdin, res);
    if (six && this.tempAddr && this.net.wifi) out = out.replace('    inet6 2001:db8:42:0:3e22', '    inet6 2001:db8:42:0:9c1e:4b2f:a07d:5e11/64 scope global temporary dynamic\n    inet6 2001:db8:42:0:3e22');      // privacy addresses: a random one, used for going out, beside the steady one
    if (this.mtu() !== 1500) out = out.replace(/(wlan0: <[^>]*> mtu )1500/, '$1' + this.mtu());
    return out;
  };
  CMDS.sysctl = function (args) {
    var self = this, a = args.filter(function (x) { return x !== '-w' && x !== '-q'; }), KEYS = { 'net.ipv6.conf.wlan0.use_tempaddr': function () { return self.tempAddr ? '2' : '0'; }, 'net.ipv6.conf.all.use_tempaddr': function () { return self.tempAddr ? '2' : '0'; }, 'net.ipv4.ip_forward': function () { return '0'; }, 'net.ipv6.conf.all.forwarding': function () { return '0'; } };
    if (!a.length) throw new Fail('sysctl: on this practice machine, ask for one setting by name: sysctl net.ipv6.conf.wlan0.use_tempaddr');
    return unlines(a.map(function (kv) {
      var p = kv.split('='), k = p[0].replace(/\//g, '.');
      if (!has(KEYS, k)) throw new Fail('sysctl: cannot stat /proc/sys/' + k.replace(/\./g, '/') + ': No such file or directory', 255);
      if (p.length > 1) { needRoot(self, 'sysctl: permission denied on key "' + k + '"'); if (/use_tempaddr$/.test(k)) self.tempAddr = +p[1] > 0; else if (p[1] !== '0') throw new Fail('sysctl: this practice machine keeps ' + k + ' at 0'); return k + ' = ' + p[1]; }
      return k + ' = ' + KEYS[k]();
    }));
  };

  /* ── the resolver's own cache: systemd-resolved, at 127.0.0.53, in front of the router ── */
  P.stubAsk = function (name) {                          // -> the same as resolve(), and whether the answer came from the cache
    var c = this.net.stub.cache, r;
    if (has(c, name)) return Object.assign({}, c[name], { server: '127.0.0.53', cached: true });
    this.net.stub.on = false;
    try { r = this.resolve(name, '192.168.1.1'); } finally { this.net.stub.on = true; }
    c[name] = { ip: r.ip, fail: r.fail };
    if (!r.ip) delete c[name].ip; if (!r.fail) delete c[name].fail;
    return Object.assign({}, c[name], { server: '127.0.0.53' });
  };
  CMDS.resolvectl = function (args) {
    var sub = args[0], name = args[1], r, pad60;
    if (!this.net.stub) throw new Fail('resolvectl: systemd-resolved isn’t answering on this practice machine. It looks names up through /etc/resolv.conf instead: cat /etc/resolv.conf', 1);
    if (sub === 'flush-caches') { needRoot(this, 'Failed to flush caches: Access denied'); this.net.stub.cache = {}; return ''; }
    if (sub === 'status' || sub === undefined) return 'Global\n         Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\n  resolv.conf mode: stub\n\nLink 2 (wlan0)\n    Current Scopes: DNS\n         Protocols: +DefaultRoute -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\nCurrent DNS Server: 192.168.1.1\n       DNS Servers: 192.168.1.1\n        DNS Domain: home\n';
    if (sub !== 'query' || !name) throw new Fail('resolvectl: on this practice machine, resolvectl knows query NAME, flush-caches and status', 1);
    if (!this.net.wifi) throw new Fail(name + ': resolve call failed: No appropriate name servers or networks for name found', 1);
    r = this.stubAsk(name);
    if (r.fail === 'nx') throw new Fail(name + ": '" + name + "' not found", 1);
    if (r.fail) throw new Fail(name + ': resolve call failed: All attempts to contact name servers or networks failed', 1);
    pad60 = name + ': ' + r.ip;
    return pad60 + new Array(Math.max(1, 61 - pad60.length)).join(' ') + '-- link: wlan0\n\n-- Information acquired via protocol DNS in ' + (r.cached ? '1.1ms' : '18.4ms') + '.\n-- Data is authenticated: no; Data was acquired via local or encrypted transport: no\n-- Data from: ' + (r.cached ? 'cache' : 'network') + '\n';
  };

  /* ── dnsmasq: names and addresses for the house, from settings files ── */
  P.dnsmasqRead = function (extraDir) {                  // -> { opts, err }: /etc/dnsmasq.conf, and the folder the service also reads
    var self = this, opts = { address: {}, hosts: [], range: null, dhcpHost: [], options: [], domain: null, expand: false, server: [] }, err = null, files = [];
    var add = function (p) { var n = self.node(p); if (n && n.t === 'f') files.push({ p: p, d: n.data }); };
    add('/etc/dnsmasq.conf');
    [extraDir].filter(Boolean).forEach(function (d) { var n = self.node(d); if (n && n.t === 'd') keys(n.kids).filter(function (k) { return /\.conf$/.test(k); }).forEach(function (k) { add(d.replace(/\/$/, '') + '/' + k); }); });
    var ipv4 = function (x) { return ipRe.test(x) && x.split('.').every(function (q) { return +q < 256; }); };
    files.forEach(function (f) {
      lines(f.d).forEach(function (raw, i) {
        var l = raw.replace(/#.*$/, '').trim(), m = /^([\w-]+)(?:=(.*))?$/.exec(l), k, v, p, at = ' at line ' + (i + 1) + ' of ' + f.p;
        if (err || !l) return;
        if (!m) { err = 'dnsmasq: bad option' + at; return; }
        k = m[1]; v = m[2] || ''; p = v.split(',');
        if (k === 'domain') opts.domain = v; else if (k === 'expand-hosts') opts.expand = true; else if (k === 'local' || k === 'interface' || k === 'listen-address' || k === 'bind-interfaces' || k === 'no-resolv' || k === 'dhcp-authoritative' || k === 'cache-size' || k === 'log-queries' || k === 'log-dhcp' || k === 'domain-needed' || k === 'bogus-priv' || k === 'conf-dir') return;
        else if (k === 'server') { if (!ipv4(v)) err = 'dnsmasq: bad address' + at; else opts.server.push(v); }
        else if (k === 'address') { m = /^\/([^\/]+)\/(.*)$/.exec(v); if (!m || !ipv4(m[2])) err = 'dnsmasq: Bad address in --address' + at; else opts.address[m[1]] = m[2]; }
        else if (k === 'host-record') { if (p.length < 2 || !ipv4(p[p.length - 1])) err = 'dnsmasq: Bad host-record' + at; else p.slice(0, -1).forEach(function (nm) { opts.address[nm] = p[p.length - 1]; }); }
        else if (k === 'dhcp-range') { if (p.length < 2 || !ipv4(p[0]) || !ipv4(p[1]) || (p[2] && !/^(\d+[smhd]?|infinite|255(\.\d+){3})$/.test(p[2]))) err = 'dnsmasq: bad dhcp-range' + at; else opts.range = { from: p[0], to: p[1], lease: p[p.length - 1] && /^\d+[smhd]?$/.test(p[p.length - 1]) ? p[p.length - 1] : '1h' }; }
        else if (k === 'dhcp-host') { var mac = p.filter(function (x) { return /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(x); })[0], ip = p.filter(ipv4)[0], nm = p.filter(function (x) { return x !== mac && x !== ip && !/^\d+[smhd]?$/.test(x) && x !== 'infinite'; }); if (!mac || nm.length > 1 || p.some(function (x) { return /^\d+\.\d+\.\d+\.\d+$/.test(x) && !ipv4(x); })) err = 'dnsmasq: ' + (nm.length > 1 ? 'DHCP host has multiple names' : 'bad dhcp-host') + at; else opts.dhcpHost.push({ mac: mac.toLowerCase(), ip: ip, name: nm[0] }); }
        else if (k === 'dhcp-option') opts.options.push(v);
        else err = 'dnsmasq: bad option' + at;
      });
    });
    return { opts: opts, err: err };
  };
  P.dnsmasqAnswer = function (name) {                    // what this machine's dnsmasq says about a name, or null to pass it on
    var o = this.svc.dnsmasq.cfg, short = name.replace(/\.$/, ''), d = o.domain, hosts = this.node('/etc/hosts'), found = null, base = d && short.slice(-d.length - 1) === '.' + d ? short.slice(0, -d.length - 1) : null;
    if (has(o.address, short)) return o.address[short];
    (this.dhcpLeases || []).forEach(function (l) { if (l.name && (l.name === short || l.name === base)) found = l.ip; });
    if (found) return found;
    if (hosts) lines(hosts.data).forEach(function (l) { var p = l.trim().split(/\s+/); if (p[0] && p[0].charAt(0) !== '#' && (p.slice(1).indexOf(short) >= 0 || (o.expand && base && p.slice(1).indexOf(base) >= 0))) found = p[0]; });
    return found;
  };
  P.dnsmasqLeases = function () {                       // the devices at home ask for addresses, as they do when they reconnect
    var self = this, o = this.svc.dnsmasq.cfg, out = [], used = {}, sec = { s: 1, m: 60, h: 3600, d: 86400 }, lt, n, next, txt = [];
    if (!o.range) return;
    lt = /^(\d+)([smhd]?)$/.exec(o.range.lease); lt = lt ? +lt[1] * sec[lt[2] || 's'] : 3600;
    o.dhcpHost.forEach(function (d) { if (d.ip) used[d.ip] = 1; });
    next = ipNum(o.range.from);
    keys(this.net.hosts).filter(function (k) { var h = self.net.hosts[k]; return h.lan && h.mac && k !== 'router.home'; }).sort(function (a, b) { return ipNum(self.net.hosts[a].ip) - ipNum(self.net.hosts[b].ip); }).forEach(function (k) {
      var h = self.net.hosts[k], res = o.dhcpHost.filter(function (d) { return d.mac === h.mac.toLowerCase(); })[0], ip;
      if (res && res.ip) ip = res.ip; else { while (used[[next >>> 24, (next >>> 16) & 255, (next >>> 8) & 255, next & 255].join('.')]) next++; ip = [next >>> 24, (next >>> 16) & 255, (next >>> 8) & 255, next & 255].join('.'); next++; }
      used[ip] = 1; h.ip = ip;
      out.push({ exp: 1796553000 + lt, mac: h.mac, ip: ip, name: (res && res.name) || k.replace(/\.home$/, '') });
    });
    out.sort(function (a, b) { return ipNum(a.ip) - ipNum(b.ip); });
    this.dhcpLeases = out;
    out.forEach(function (l) { txt.push(l.exp + ' ' + l.mac + ' ' + l.ip + ' ' + l.name + ' 01:' + l.mac); note(self, 'dnsmasq-dhcp[2470]: DHCPACK(wlan0) ' + l.ip + ' ' + l.mac + ' ' + l.name + '\u0003dnsmasq'); });
    n = this.node('/var/lib/misc'); if (n) n.kids['dnsmasq.leases'] = F(unlines(txt.reverse()));
  };
  CMDS.dnsmasq = function (args, stdin, res) {
    var dir = null, test = false, r;
    args.forEach(function (x) { if (x === '--test') test = true; else if (/^--conf-dir=/.test(x)) dir = x.slice(11).split(',')[0]; else throw new Fail('dnsmasq: it runs as a service. Check its settings with sudo dnsmasq --test --conf-dir=/etc/dnsmasq.d', 1); });
    if (!test) throw new Fail('dnsmasq: it runs as a service. Check its settings with sudo dnsmasq --test --conf-dir=/etc/dnsmasq.d', 1);
    r = this.dnsmasqRead(dir);
    if (r.err) throw new Fail('\n' + r.err, 1);
    res.err.push('dnsmasq: syntax check OK.'); res.info = true;      // said on the error stream, as dnsmasq reports everything
    return '';
  };
  P.dnsmasqStart = function () {                         // systemctl start or restart dnsmasq: reads every file, and fails on a bad one
    var r = this.dnsmasqRead('/etc/dnsmasq.d');
    if (r.err) { this.svc.dnsmasq.active = false; this.svc.dnsmasq.failed = true; note(this, 'dnsmasq[2470]: ' + r.err.replace(/^dnsmasq: /, '') + '\u0003dnsmasq'); note(this, 'dnsmasq[2470]: FAILED to start up\u0003dnsmasq'); throw new Fail('Job for dnsmasq.service failed because the control process exited with error code.\nSee "systemctl status dnsmasq.service" and "journalctl -xeu dnsmasq.service" for details.', 1); }
    this.svc.dnsmasq.cfg = r.opts;
    note(this, 'systemd[1]: Starting dnsmasq.service - dnsmasq - A lightweight DHCP and caching DNS server...'); note(this, 'dnsmasq[2470]: started, version 2.90 cachesize 150\u0003dnsmasq');
    if (r.opts.range) note(this, 'dnsmasq-dhcp[2470]: DHCP, IP range ' + r.opts.range.from + ' -- ' + r.opts.range.to + ', lease time ' + r.opts.range.lease + '\u0003dnsmasq');
    note(this, 'dnsmasq[2470]: using nameserver ' + (r.opts.server[0] || '192.168.1.1') + '#53\u0003dnsmasq'); note(this, 'systemd[1]: Started dnsmasq.service - dnsmasq - A lightweight DHCP and caching DNS server.');
    this.dnsmasqLeases();
  };

  /* ── the clock: timedatectl ── */
  CMDS.timedatectl = function (args) {
    var sub = args[0], off = this.clockOff, day = off ? 'Sun 2023-01-01 00:00:00' : 'Sun 2026-12-06 10:30:00';
    if (sub === undefined || sub === 'status') return '               Local time: ' + day + ' GMT\n           Universal time: ' + day + ' UTC\n                 RTC time: ' + day + '\n                Time zone: Europe/London (GMT, +0000)\nSystem clock synchronized: ' + (off ? 'no' : 'yes') + '\n              NTP service: ' + (off ? 'inactive' : 'active') + '\n          RTC in local TZ: no\n';
    if (sub === 'timesync-status') { if (off) throw new Fail('Failed to query server: The name org.freedesktop.timesync1 was not provided by any .service files', 1); return '       Server: 185.125.190.56 (ntp.ubuntu.com)\nPoll interval: 34min 8s (min: 32s; max 34min 8s)\n         Leap: normal\n      Version: 4\n      Stratum: 2\n    Reference: C944F9C\n    Precision: 1us (-25)\nRoot distance: 1.403ms (max: 5s)\n       Offset: -295us\n        Delay: 21.360ms\n       Jitter: 1.118ms\n Packet count: 23\n    Frequency: +7.432ppm\n'; }
    if (sub === 'set-ntp') { needRoot(this, 'Failed to set ntp: Access denied'); if (!/^(true|false|yes|no|on|off|1|0)$/.test(args[1] || '')) throw new Fail('Failed to parse argument: ' + (args[1] || ''), 1); this.clockOff = /^(false|no|off|0)$/.test(args[1]) ? this.clockOff : false; return ''; }
    if (sub === 'show-timesync' || sub === 'set-timezone' || sub === 'set-time' || sub === 'list-timezones') throw new Fail('timedatectl: on this practice machine, timedatectl knows status, timesync-status and set-ntp', 1);
    throw new Fail('Unknown command verb \'' + sub + '\'.', 1);
  };
  var oldDate = CMDS.date;
  CMDS.date = function (args, stdin, res) { if (!this.clockOff) return oldDate.call(this, args, stdin, res); if (args[0] === undefined) return 'Sun  1 Jan 00:00:00 GMT 2023\n'; return oldDate.call(this, args, stdin, res).replace(/2026-12-06/g, '2023-01-01').replace(/\b2026\b/g, '2023').replace(/\bDecember\b/g, 'January').replace(/\bDec\b/g, 'Jan'); };
  P.dnsmasqInstall = function () {
    var etc = this.node('/etc'), lib = this.node('/var/lib') || (this.node('/var').kids.lib = D({}));
    etc.kids['dnsmasq.conf'] = F('# Configuration file for dnsmasq.\n#\n# Format is one option per line, legal options are the same\n# as the long options legal on the command line. See\n# "/usr/sbin/dnsmasq --help" or "man 8 dnsmasq" for details.\n\n# Include all files in a directory which end in .conf\n#conf-dir=/etc/dnsmasq.d/,*.conf\n');
    etc.kids['dnsmasq.d'] = D({ README: F('# All files in this directory will be read by dnsmasq as\n# configuration files, except if their names end in\n# ".dpkg-dist",".dpkg-old" or ".dpkg-new"\n#\n# This can be changed by editing /etc/default/dnsmasq\n') });
    if (!lib.kids.misc) lib.kids.misc = D({});
    this.svc.dnsmasq = { active: true, enabled: true, port: 53, bind: '0.0.0.0', cfg: this.dnsmasqRead('/etc/dnsmasq.d').opts };
  };
  var oldSc5 = CMDS.systemctl;
  CMDS.systemctl = function (args, stdin, res) {          // dnsmasq reads its settings as it starts, and refuses to start on a bad one
    var w = args.filter(function (x) { return x.charAt(0) !== '-'; });
    if (w[1] && /^dnsmasq(\.service)?$/.test(w[1]) && this.svc.dnsmasq && (/^(start|restart|reload)$/.test(w[0]) || (w[0] === 'enable' && args.indexOf('--now') >= 0))) { needRoot(this, 'Failed to ' + w[0] + ' dnsmasq.service: Access denied'); this.dnsmasqStart(); }
    return oldSc5.call(this, args, stdin, res);
  };
