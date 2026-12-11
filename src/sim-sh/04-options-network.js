  /* ── options ── */
  function parse(args, name, bool, withVal, long) {
    var f = {}, rest = [], i, a, j, c;
    for (i = 0; i < args.length; i++) {
      a = args[i];
      if (a === '--') { rest = rest.concat(args.slice(i + 1)); break; }
      if (a.slice(0, 2) === '--' && a.length > 2) {
        if (long && has(long, a)) { f[long[a]] = true; continue; }
        throw new Fail(name + ": unrecognized option '" + a + "'\nTry 'man " + name + "' for more information.", 2);
      }
      if (a.length > 1 && a.charAt(0) === '-') {
        for (j = 1; j < a.length; j++) {
          c = a.charAt(j);
          if (withVal && withVal.indexOf(c) >= 0) { f[c] = a.slice(j + 1) || args[++i]; if (f[c] === undefined) throw new Fail(name + ": option requires an argument -- '" + c + "'", 2); break; }
          if (bool.indexOf(c) < 0) throw new Fail(name + ": invalid option -- '" + c + "'\nTry 'man " + name + "' for more information.", 2);
          f[c] = true;
        }
      } else rest.push(a);
    }
    return { f: f, rest: rest };
  }
  P.input = function (files, stdin, name) {               // what a filter works on: the named files, or whatever was piped in
    var self = this;
    if (files.length) return files.map(function (f) { return self.read(f, name); }).join('');
    if (stdin === null || stdin === undefined) throw new Fail(name + ': waiting for input that never comes. Give it a file name, or pipe something into it.');
    return stdin;
  };
  var human = function (n) {                            // as GNU tools write sizes: rounded up, with one decimal below 10 (4.2K, 902M, 3.7G)
    var u = 'KMGT', i = -1, v = n;
    if (n < 1024) return String(n);
    do { v /= 1024; i++; } while (v >= 1024 && i < 3);
    if (v < 10) { v = Math.ceil(v * 10 - 1e-9) / 10; return v >= 10 ? '10' + u.charAt(i) : v.toFixed(1) + u.charAt(i); }
    v = Math.ceil(v - 1e-9);
    return v >= 1024 && i < 3 ? '1.0' + u.charAt(i + 1) : v + u.charAt(i);
  };
  var sizeOf = function (n) { return n.t === 'd' ? 4096 : n.t === 'l' ? n.to.length : n.size !== undefined ? n.size : utf8(n.data).length; };
  /* What a file takes up on the disk, in bytes, as du and the total of ls -l count it: whole blocks of 4 KiB, as on ext4. An empty file takes none,
     a folder takes one, and a short symbolic link is kept inside its own entry and takes none. */
  var blocksOf = function (n) { var z; if (n.t === 'd') return 4096; if (n.t === 'l') return 0; z = sizeOf(n); return Math.ceil(z / 4096) * 4096; };
  /* The time diff -u shows beside a file's name, as 2026-11-28 09:15:00.000000000 +0000 (this machine keeps GMT). */
  var stampOf = function (n) {
    var d, m;
    if (n.age !== undefined) { d = new Date(Date.UTC(2026, 11, 6 - n.age)); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2) + ' 09:15:00.000000000 +0000'; }
    m = /^(\w{3}) +(\d+) (\d\d):(\d\d)$/.exec(n.mt || NOW) || [0, 'Dec', '6', '10', '30'];
    return '2026-' + ('0' + (MONTHS.indexOf(m[1]) + 1)).slice(-2) + '-' + ('0' + m[2]).slice(-2) + ' ' + m[3] + ':' + m[4] + ':00.000000000 +0000';
  };
  /* How many days ago something was last changed. A lesson can set this; otherwise what came with the machine is 8 days old, and anything made since is new. */
  var ageOf = function (n) { return n.age !== undefined ? n.age : n.mt === NOW ? 0 : 8; };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var when = function (n) {                              // the date ls -l shows: today is 6 December 2026 on this machine
    var d;
    if (n.age === undefined) return n.mt;
    d = new Date(Date.UTC(2026, 11, 6 - n.age));
    return MONTHS[d.getUTCMonth()] + ' ' + pad(d.getUTCDate(), 2) + (n.age > 180 ? '  ' + d.getUTCFullYear() : ' 09:15');
  };
  var cols = function (names) { var out = [], line = ''; names.forEach(function (x) { if (line && (line + '  ' + x).length > 38) { out.push(line); line = x; } else line = line ? line + '  ' + x : x; }); if (line) out.push(line); return out; };
  var basic = function (pat, ext) { return ext ? pat : pat.replace(/\\([+?|(){}])|([+?|(){}])/g, function (m, esc, lit) { return esc ? esc : '\\' + lit; }); };
  var trSet = function (s) {
    var out = '', i, a, b, c;
    s = s.replace(/\[:upper:\]/g, 'A-Z').replace(/\[:lower:\]/g, 'a-z').replace(/\[:digit:\]/g, '0-9').replace(/\[:alpha:\]/g, 'A-Za-z').replace(/\[:space:\]/g, ' \t\n').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    for (i = 0; i < s.length; i++) {
      if (s.charAt(i + 1) === '-' && i + 2 < s.length) { a = s.charCodeAt(i); b = s.charCodeAt(i + 2); for (c = a; c <= b; c++) out += String.fromCharCode(c); i += 2; }
      else out += s.charAt(i);
    }
    return out;
  };
  var ipRe = /^\d{1,3}(\.\d{1,3}){3}$/;

  /* ── the network ── */
  P.dnsServers = function () { var n = this.node('/etc/resolv.conf'); return n ? lines(n.data).map(function (l) { var m = /^\s*nameserver\s+(\S+)/.exec(l); return m ? m[1] : null; }).filter(Boolean) : []; };
  P.hostByIp = function (ip) { var h = this.net.hosts, k; for (k in h) if (h[k].ip === ip && !h[k].alias) return h[k]; return null; };
  var ipNum = function (ip) { var p = ip.split('.'); return ((+p[0] * 256 + +p[1]) * 256 + +p[2]) * 256 + +p[3]; };
  var inNet = function (ip, cidr) { var m = /^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(cidr), bits, size; if (!m || !ipRe.test(ip)) return false; bits = m[2] === undefined ? 32 : +m[2]; size = Math.pow(2, 32 - bits); return Math.floor(ipNum(ip) / size) === Math.floor(ipNum(m[1]) / size); };
  P.farNet = function (ip) { var i; for (i = 0; i < this.net.far.length; i++) if (inNet(ip, this.net.far[i].dst)) return this.net.far[i]; return null; };
  /* Which line of the routing table a packet for this address would follow: the most exact match wins. */
  P.routeFor = function (ip) {
    var best = null, bits = -1;
    if (ip === '127.0.0.1') return { local: true };
    if (!this.net.wifi) return null;
    this.net.routes.forEach(function (r) { var b = +r.dst.split('/')[1]; if (inNet(ip, r.dst) && b > bits) { best = r; bits = b; } });
    if (inNet(ip, '192.168.1.0/24') && 24 > bits) return { link: true };
    return best || { via: '192.168.1.1', dflt: true };
  };
  /* Would the firewall let a caller at this address reach this TCP port? As in ufw, the rules are read from the top and the first that
     matches decides, so a deny for one address placed after an allow for its port lets that address in: `ufw insert 1` puts it first. */
  P.fwVerdict = function (port, from) {
    var rules = this.fw.rules, i, r;
    for (i = 0; i < rules.length; i++) { r = rules[i]; if (r.proto !== 'udp' && (r.port === 'Anywhere' || r.port === port) && (!r.from || inNet(from, r.from))) return r.act === 'ALLOW'; }
    return false;                                         // nothing said about it: incoming is refused, which is ufw's default
  };
  P.letsIn = function (port, from) { return !this.fw.on || this.fwVerdict(port, from); };
  /* What a caller elsewhere on the home network finds when it tries a port on this machine: 'open', 'refused' (nothing is listening there) or 'silent' (the firewall dropped it). */
  P.knock = function (port, from) {
    var l = this.listening().filter(function (x) { return x.port === port; })[0];
    if (!this.letsIn(port, from)) return 'silent';
    return l && l.bind !== '127.0.0.1' ? 'open' : 'refused';
  };
  P.reach = function (ip) {                               // 'ok', 'nonet', 'nogw' (no way out), 'lost' (silence), 'down' (a device on this network that isn't answering)
    var h, far;
    if (ip === '127.0.0.1' || ip === '192.168.1.42') return 'ok';
    if (!this.net.wifi) return 'nonet';
    h = this.hostByIp(ip);
    if (/^192\.168\.1\./.test(ip)) return ip === '192.168.1.1' ? (this.net.gw ? 'ok' : 'down') : h && h.up ? 'ok' : 'down';
    far = this.farNet(ip);
    if (far) {                                            // a network behind another router at home: reachable only once this machine has been told the way
      if (!this.net.routes.some(function (r) { return r.dst === far.dst && r.via === far.via; })) return 'lost';
      if (this.reach(far.via) !== 'ok') return 'lost';
      return h && h.up ? 'ok' : 'lost';
    }
    if (!this.net.gw) return 'nogw';
    if (!this.net.internet) return 'lost';
    if (has(this.net.dns, ip)) return 'ok';
    return h && h.up ? 'ok' : 'lost';
  };
  P.resolve = function (name, server, dnsOnly) {          // -> { ip } or { fail: 'servers' | 'nx' }. dnsOnly: skip /etc/hosts, as dig, nslookup and host do
    var hosts = this.node('/etc/hosts'), found = null, servers, s, i, h;
    if (ipRe.test(name)) return { ip: name };
    if (name === 'localhost') return { ip: '127.0.0.1' };
    if (!server && !dnsOnly && hosts) lines(hosts.data).forEach(function (l) { var p = l.trim().split(/\s+/); if (p[0] && p[0].charAt(0) !== '#' && p.slice(1).indexOf(name) >= 0) found = p[0]; });
    if (found) return { ip: found, local: true };
    servers = server ? [server] : this.dnsServers();
    if (server && (h = this.hostByIp(server)) && h.ns) {      // a domain's own name server: it answers only for its own names, with the newest records
      if (this.reach(server) !== 'ok') return { fail: 'servers', server: server };
      if (!h.ns.some(function (z) { return name === z || name.slice(-z.length - 1) === '.' + z; })) return { fail: 'refused', server: server };
      return has(this.net.hosts, name) ? { ip: this.net.hosts[name].auth || this.net.hosts[name].ip, server: server, aa: true } : { fail: 'nx', server: server, aa: true };
    }
    // each server listed is tried in turn, as a real machine does when the first one stays silent
    for (i = 0; i < servers.length; i++) {
      s = servers[i];
      if (s === '127.0.0.53' && this.net.stub && this.net.stub.on) return this.stubAsk(name);      // systemd-resolved: its cache first, then the router
      if ((s === '127.0.0.1' || s === '192.168.1.42') && this.svc.dnsmasq && this.svc.dnsmasq.active && this.svc.dnsmasq.cfg) {      // this machine's own dnsmasq: names it knows, and the rest passed on
        h = this.dnsmasqAnswer(name);
        if (h) return { ip: h, server: s, aa: true };
        h = this.resolve(name, this.svc.dnsmasq.cfg.server[0] || '192.168.1.1', true); h.server = s; return h;
      }
      if (this.reach(s) !== 'ok' || this.net.dns[s] === false || !has(this.net.dns, s)) continue;
      if (s === '192.168.1.1' && !this.net.internet && !(has(this.net.hosts, name) && this.net.hosts[name].lan)) continue;   // the router can't ask anyone else
      if (has(this.net.hosts, name) && (s === '192.168.1.1' || !this.net.hosts[name].lan)) return { ip: this.net.hosts[name].ip, server: s };   // only the router knows the names of things at home
      return { fail: 'nx', server: s };
    }
    return { fail: 'servers', server: servers[0] || '' };
  };
  P.listening = function () {
    var self = this, out = [];
    keys(this.svc).forEach(function (k) { var s = self.svc[k]; if (s.active && s.port) out.push({ port: s.port, bind: s.bind || '0.0.0.0', name: k }); });
    this.procs.forEach(function (p) { if (p.tunnel) out.push({ port: p.tunnel.lport, bind: '127.0.0.1', name: 'ssh', tunnel: p.tunnel }); });      // ssh -L listens here, for the far end
    var np = this.nginxPorts();                          // nginx listens wherever its settings say, once they say more than port 80
    if (np.length) { out = out.filter(function (x) { return x.name !== 'nginx'; }); np.forEach(function (pt) { out.push({ port: pt, bind: '0.0.0.0', name: 'nginx' }); }); }
    return out.sort(function (a, b) { return a.port - b.port; });
  };
