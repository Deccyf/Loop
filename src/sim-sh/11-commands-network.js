  /* ── commands: the network ── */
  /* ping as iputils prints it: a round trip with fewer decimals the longer it took, and a summary with the time taken, the loss as
     printf's %g writes it (37.5%), and mdev, how much the trips varied */
  var pingMs = function (t) { return t >= 99.95 ? String(Math.round(t)) : t >= 9.995 ? t.toFixed(1) : t >= 1 ? t.toFixed(2) : t.toFixed(3); };
  var pingSum = function (n, got, errs, t) {
    var lines = [n + ' packets transmitted, ' + got + ' received, ' + (errs ? '+' + errs + ' errors, ' : '') + Number(((n - got) * 100 / n).toPrecision(6)) + '% packet loss, time ' + (n > 1 ? (n - 1) * 1002 - 1 : 0) + 'ms'], avg, dev;
    if (got && t.length) {
      avg = t.reduce(function (a, b) { return a + b; }, 0) / t.length;
      dev = Math.sqrt(Math.max(0, t.reduce(function (a, b) { return a + b * b; }, 0) / t.length - avg * avg));
      lines.push('rtt min/avg/max/mdev = ' + [Math.min.apply(null, t), avg, Math.max.apply(null, t), dev].map(function (x) { return x.toFixed(3); }).join('/') + ' ms');
    }
    return lines;
  };
  Object.assign(CMDS, {
    ss: function (args) {
      var f = args.join(''), proc = /p/.test(f.replace(/[^a-z]/g, ''));
      if (args.length && !/^-/.test(args[0])) throw new Fail('ss: try ss -tln to list the ports this machine is listening on');
      if (/u/.test(f.replace(/[^a-z]/g, '')) && !/t/.test(f.replace(/[^a-z]/g, ''))) return 'State   Local Address:Port' + (proc ? '   Process' : '') + '\nUNCONN  0.0.0.0:68        ' + (proc ? '   dhclient' : '') + '\nUNCONN  0.0.0.0:5353      ' + (proc ? '   avahi-daemon' : '') + '\n';
      var prog = { ssh: 'sshd', cups: 'cupsd', mysql: 'mysqld' };      // the program behind a service, which is what ss names: the ssh service's program is sshd
      return 'State   Local Address:Port' + (proc ? '   Process' : '') + '\n' + unlines(this.listening().map(function (l) { return 'LISTEN  ' + padR(l.bind + ':' + l.port, 18) + (proc ? '   ' + (l.tunnel ? 'ssh' : prog[l.name] || l.name) : ''); }));
    },
    ufw: function (args) {
      var self = this, sub = args[0], what, port, at = null, rule, same, rules = this.fw.rules, on = this.fw.on;
      needRoot(this, 'ERROR: You need to be root to run this script');
      var named = { ssh: 22, http: 80, https: 443, ftp: 21 };
      if (sub === 'status') return this.fw.on ? 'Status: active\n' + (this.fw.rules.length ? '\nTo            Action      From\n--            ------      ----\n' + unlines(this.fw.rules.map(function (r) { return padR(r.port + (r.proto ? '/' + r.proto : ''), 14) + padR(r.act, 12) + (r.from || 'Anywhere'); })) : '') : 'Status: inactive\n';
      if (sub === 'enable') { this.fw.on = true; return 'Firewall is active and enabled on system startup\n'; }
      if (sub === 'disable') { this.fw.on = false; return 'Firewall stopped and disabled on system startup\n'; }
      if (sub === 'default') return 'Default ' + (args[2] || 'incoming') + ' policy changed to \'' + args[1] + '\'\n';
      if (sub === 'delete' && args[2] === 'from') { port = args[6] === 'port' ? parseInt(args[7], 10) : 'Anywhere'; this.fw.rules = this.fw.rules.filter(function (r) { return !(r.from === args[3] && r.port === port); }); return 'Rule deleted\n'; }
      if (sub === 'delete') { what = args[2]; port = has(named, what) ? named[what] : parseInt(what, 10); this.fw.rules = this.fw.rules.filter(function (r) { return r.port !== port || r.from; }); return 'Rule deleted\n'; }
      if (sub === 'insert') {                              // ufw insert 1 deny from 203.0.113.50: the rule goes in at that place, as rules are read from the top
        at = parseInt(args[1], 10);
        if (!/^\d+$/.test(args[1] || '') || at < 1 || at > rules.length) throw new Fail('ERROR: Invalid position \'' + (args[1] || '') + '\'');
        args = args.slice(2); sub = args[0];
        if (sub !== 'allow' && sub !== 'deny') throw new Fail('ERROR: Invalid syntax\nTry: ufw insert 1 deny from 203.0.113.50');
      }
      what = args[1];
      if ((sub === 'allow' || sub === 'deny') && what === 'from') {            // a rule about who is calling: from one address or a whole network, to every port or to one
        if (!/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(args[2] || '')) throw new Fail('ERROR: Bad source address');
        port = 'Anywhere';
        if (args[3] !== undefined) {
          if (args[3] !== 'to' || args[4] !== 'any' || args[5] !== 'port' || isNaN(parseInt(args[6], 10))) throw new Fail('ERROR: Invalid syntax\nTry: ufw allow from 192.168.1.0/24 to any port 8080');
          port = parseInt(args[6], 10);
        }
        rule = { port: port, act: sub === 'allow' ? 'ALLOW' : 'DENY', from: args[2] };
      } else if (sub === 'allow' || sub === 'deny') {
        port = has(named, what) ? named[what] : parseInt(what, 10);
        if (isNaN(port) || (/\//.test(what) && !/^\d+\/(tcp|udp)$/.test(what))) throw new Fail('ERROR: Bad port');
        rule = { port: port, act: sub === 'allow' ? 'ALLOW' : 'DENY', proto: (/\/(tcp|udp)$/.exec(what) || [])[1] };
      } else throw new Fail('ERROR: Invalid syntax\nTry: ufw status, ufw enable, ufw allow 22 or ufw deny 21');
      // as ufw does it: a new rule goes on the end, the same rule again is skipped, and the same rule with the other action replaces it where it is
      same = rules.filter(function (r) { return r.port === rule.port && r.proto === rule.proto && r.from === rule.from; })[0];
      if (at !== null) {
        if (same) return 'Skipping inserting existing rule\n';
        rules.splice(at - 1, 0, rule); return (on ? 'Rule inserted' : 'Rules updated') + '\n';
      }
      if (same && same.act === rule.act) return 'Skipping adding existing rule\n';
      if (same) { rules[rules.indexOf(same)] = rule; return (on ? 'Rule updated' : 'Rules updated') + '\n'; }
      rules.push(rule); return (on ? 'Rule added' : 'Rules updated') + '\n';
    },

    ip: function (args) {
      var six = args[0] === '-6', sub, up = this.net.wifi, rt;
      if (six || args[0] === '-4') args = args.slice(1);
      sub = args[0] || '';
      if (six && /^a(ddr(ess)?)?$/.test(sub)) return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet6 ::1/128 scope host\n' + (up ? '2: wlan0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    inet6 2001:db8:42:0:3e22:fbff:fe9a:1042/64 scope global dynamic\n    inet6 fe80::3e22:fbff:fe9a:1042/64 scope link\n' : '');
      if (/^a(ddr(ess)?)?$/.test(sub)) return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: wlan0: <BROADCAST,MULTICAST' + (up ? ',UP,LOWER_UP' : '') + '> mtu 1500 state ' + (up ? 'UP' : 'DOWN') + '\n    link/ether 3c:22:fb:9a:10:42\n' + (up ? '    inet 192.168.1.42/24 brd 192.168.1.255 scope global dynamic wlan0\n' : '');
      if (/^r(oute)?$/.test(sub) && args[1] === 'get') {
        if (!ipRe.test(args[2] || '')) throw new Fail('Error: any valid address is expected rather than "' + (args[2] || '') + '".');
        rt = this.routeFor(args[2]);
        if (!rt) throw new Fail('RTNETLINK answers: Network is unreachable', 2);
        return rt.local ? 'local 127.0.0.1 dev lo src 127.0.0.1\n' : args[2] + (rt.link ? '' : ' via ' + rt.via) + ' dev wlan0 src 192.168.1.42\n';
      }
      if (/^r(oute)?$/.test(sub) && (args[1] === 'add' || args[1] === 'del' || args[1] === 'delete')) {
        needRoot(this, 'RTNETLINK answers: Operation not permitted');
        if (!/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(args[2] || '')) throw new Fail('Error: a network is written as an address and a prefix length, such as 10.8.0.0/24.');
        if (args[1] !== 'add') { rt = this.net.routes.length; this.net.routes = this.net.routes.filter(function (r) { return r.dst !== args[2]; }); if (this.net.routes.length === rt) throw new Fail('RTNETLINK answers: No such process', 2); return ''; }
        if (args[3] !== 'via' || !ipRe.test(args[4] || '')) throw new Fail('Error: say which router to send it through, like this: ip route add 10.8.0.0/24 via 192.168.1.30');
        if (!/^192\.168\.1\./.test(args[4])) throw new Fail('Error: Nexthop has invalid gateway.', 2);       // the next router has to be on a network this machine is already joined to
        if (this.net.routes.some(function (r) { return r.dst === args[2]; })) throw new Fail('RTNETLINK answers: File exists', 2);
        this.net.routes.push({ dst: args[2], via: args[4] });
        return '';
      }
      if (/^r(oute)?$/.test(sub)) return up ? 'default via 192.168.1.1 dev wlan0 proto dhcp metric 600\n' + this.net.routes.map(function (r) { return r.dst + ' via ' + r.via + ' dev wlan0\n'; }).join('') + '192.168.1.0/24 dev wlan0 proto kernel scope link src 192.168.1.42\n' : '';
      if (/^n(eigh(bour)?)?$/.test(sub)) { var h = this.net.hosts; return up ? unlines(keys(h).filter(function (k) { return h[k].lan && h[k].up && (k !== 'router.home' || this.net.gw); }, this).sort(function (a, b) { return +h[a].ip.split('.')[3] - +h[b].ip.split('.')[3]; }).map(function (k) { return h[k].ip + ' dev wlan0 lladdr ' + h[k].mac + ' REACHABLE'; })) : ''; }
      if (/^l(ink)?$/.test(sub)) {
        if (args[1] === 'set') { if (args[2] !== 'wlan0' || (args[3] !== 'up' && args[3] !== 'down')) throw new Fail('ip: try ip link set wlan0 up'); needRoot(this, 'RTNETLINK answers: Operation not permitted'); this.net.wifi = args[3] === 'up'; return ''; }
        return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n2: wlan0: <BROADCAST,MULTICAST' + (up ? ',UP,LOWER_UP' : '') + '> mtu 1500 state ' + (up ? 'UP' : 'DOWN') + '\n';
      }
      throw new Fail('Usage: ip addr | ip route | ip neigh | ip link\n       ip route get ADDRESS | ip route add NETWORK via ROUTER | ip route del NETWORK');
    },
    ifconfig: function () { return CMDS.ip.call(this, ['addr']); },
    netstat: function () { return CMDS.ss.call(this, ['-tln']); },
    arp: function () { return CMDS.ip.call(this, ['neigh']); },
    ping: function (args, stdin, res) {
      var o = parse(args, 'ping', '4q', 'ciW'), target = o.rest[0], n = o.f.c === undefined ? 4 : Math.max(1, Math.min(10, parseInt(o.f.c, 10) || 1)), r, state, h, out = [], i, ms, t = [], gone = 0;
      if (!target) throw new Fail('ping: usage error: Destination address required', 2);
      r = this.resolve(target);
      if (r.fail) throw new Fail('ping: ' + target + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'), 2);
      state = this.reach(r.ip);
      if (state === 'nonet') throw new Fail('ping: connect: Network is unreachable', 2);
      h = this.hostByIp(r.ip); ms = r.ip === '127.0.0.1' || r.ip === '192.168.1.42' ? 0.04 : h ? h.ms : 12.0;
      out.push('PING ' + target + ' (' + r.ip + ') 56(84) bytes of data.');
      for (i = 1; i <= n; i++) {
        if (state === 'ok' && h && h.lost && h.lost.indexOf(i) >= 0) { gone++; continue; }
        if (state === 'ok') { t.push(ms + (h && h.wobble ? h.wobble[i - 1] : [0, 0.4, -0.2, 0.3, 0.1, -0.1, 0.2, 0, 0.5, -0.3][i - 1] * (ms > 1 ? 1 : 0.02))); out.push('64 bytes from ' + r.ip + ': icmp_seq=' + i + ' ttl=' + (h && h.lan ? 64 : 56) + ' time=' + pingMs(t[t.length - 1]) + ' ms'); }
        else if (state === 'down' || state === 'nogw') out.push('From 192.168.1.42 icmp_seq=' + i + ' Destination Host Unreachable');
      }
      if (o.f.c === undefined) out.push('^C');
      out.push(''); out.push('--- ' + target + ' ping statistics ---');
      out = out.concat(pingSum(n, state === 'ok' ? n - gone : 0, state === 'down' || state === 'nogw' ? n : 0, state === 'ok' ? t : []));
      if (!(state === 'ok' && t.length)) res.code = 1;
      return unlines(out);
    },
    nslookup: function (args, stdin, res) {
      var type = 'A', name, server, s, r, h, vals, label = { MX: 'mail exchanger', TXT: 'text', NS: 'nameserver', CNAME: 'canonical name', AAAA: 'has AAAA address' };
      args = args.filter(function (a) { var m = /^-(?:type|q|query)=(\w+)$/i.exec(a); if (m) type = m[1].toUpperCase(); return !m; });
      name = args[0]; server = args[1]; s = server || this.dnsServers()[0] || '';
      if (!name) throw new Fail('nslookup: give it a name to look up');
      r = this.resolve(name, server || undefined, true);
      if (r.local) return 'Name:    ' + name + '\nAddress: ' + r.ip + '\n(answered from the hosts file on this machine)\n';
      if (r.fail === 'servers') throw new Fail(';; communications error to ' + s + '#53: timed out\n;; no servers could be reached');
      s = r.server || s;
      if (r.fail === 'nx') throw new Fail('Server:   ' + s + '\nAddress:  ' + s + '#53\n\n** server can\'t find ' + name + ': NXDOMAIN');
      if (type !== 'A') { h = has(this.net.hosts, name) ? this.net.hosts[name] : null; vals = h && h.rec && h.rec[type] ? h.rec[type] : []; return 'Server:   ' + s + '\nAddress:  ' + s + '#53\n\n' + (vals.length ? 'Non-authoritative answer:\n' + unlines(vals.map(function (v) { return name + '\t' + (label[type] || type) + ' = ' + v; })) : '*** Can\'t find ' + name + ': No answer\n'); }
      return 'Server:   ' + s + '\nAddress:  ' + s + '#53\n\nNon-authoritative answer:\nName:    ' + name + '\nAddress: ' + r.ip + '\n';
    },
    dig: function (args) {
      var short = args.indexOf('+short') >= 0, server = (args.filter(function (a) { return a.charAt(0) === '@'; })[0] || '').slice(1), words = args.filter(function (a) { return a.charAt(0) !== '+' && a.charAt(0) !== '@' && a !== '-t'; }), TYPES = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME'], type = 'A', name, s = server || this.dnsServers()[0] || '', r, h, vals, lines2;
      words = words.filter(function (w) { if (TYPES.indexOf(w.toUpperCase()) >= 0 && words.length > 1) { type = w.toUpperCase(); return false; } return true; });
      name = words[0];
      if (!name) throw new Fail('dig: give it a name to look up');
      if (server && !ipRe.test(server)) {                // dig @ns1.dnshost.example: the server's own name is looked up first
        var at = this.resolve(server);
        if (at.fail) throw new Fail('dig: couldn\'t get address for \'' + server + '\': not found', 10);
        server = s = at.ip;
      }
      r = this.resolve(name, server || undefined, true);
      if (r.fail === 'servers') throw new Fail(';; communications error to ' + s + '#53: timed out\n;; no servers could be reached', 9);
      s = r.server || s;
      var only = args.indexOf('+noall') >= 0 && args.indexOf('+answer') >= 0, flags = ';; flags: qr ' + (r.aa ? 'aa rd' : 'rd ra');
      if (r.fail === 'refused') return short || only ? '' : ';; ->>HEADER<<- status: REFUSED\n;; flags: qr rd\n(this server only answers for the names it looks after)\n;; SERVER: ' + s + '#53\n';
      if (r.fail === 'nx') return short || only ? '' : ';; ->>HEADER<<- status: NXDOMAIN\n' + flags + '\n;; SERVER: ' + s + '#53\n';
      h = has(this.net.hosts, name) ? this.net.hosts[name] : null;
      var ttl = h && h.ttl ? h.ttl : 300; if (!r.aa) ttl = Math.max(1, Math.floor(ttl * 0.62));       // a resolver's copy is part-way through its time to live
      lines2 = [];
      if (type === 'A') { if (h && h.rec && h.rec.CNAME) lines2.push(['CNAME', h.rec.CNAME[0]]); if (!(h && h.noA)) lines2.push(['A', r.ip]); }
      else { vals = h && h.rec && h.rec[type] ? h.rec[type] : []; vals.forEach(function (v) { lines2.push([type, v]); }); }
      if (short) return unlines(lines2.map(function (l) { return l[1]; }));
      var ans = lines2.map(function (l, k) { return (k && lines2[0][0] === 'CNAME' ? lines2[0][1] : name + '.') + '   ' + ttl + '   IN   ' + l[0] + '   ' + l[1]; });
      if (only) return ans.length ? unlines(ans) : '';
      return ';; ->>HEADER<<- status: NOERROR\n' + flags + '\n\n' + (lines2.length ? ';; ANSWER SECTION:\n' + unlines(ans) : ';; ANSWER: 0 (the name exists, but has no ' + type + ' record)\n') + '\n;; SERVER: ' + s + '#53\n';
    },
    host: function (args) {
      var name = args[0], r;
      if (!name) throw new Fail('Usage: host name');
      r = this.resolve(name, undefined, true);
      if (r.fail === 'servers') throw new Fail(';; communications error to ' + r.server + '#53: timed out\n;; no servers could be reached');
      if (r.fail === 'nx') throw new Fail('Host ' + name + ' not found: 3(NXDOMAIN)');
      return name + ' has address ' + r.ip + '\n';
    },
    traceroute: function (args, stdin, res, cmd) {
      var target = args.filter(function (a) { return a.charAt(0) !== '-'; })[0], r, h, hops, out, state, i, ms;
      if (!target) throw new Fail('Usage: ' + cmd + ' host');
      r = this.resolve(target);
      if (r.fail) throw new Fail(target + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution') + '\nCannot handle "host" cmdline arg `' + target + '\'', 2);
      state = this.reach(r.ip);
      if (state === 'nonet') throw new Fail(cmd + ': connect: Network is unreachable');
      h = this.hostByIp(r.ip); out = ['traceroute to ' + target + ' (' + r.ip + '), 30 hops max'];
      if (h && h.lan || r.ip === '192.168.1.1') { out.push(' 1  ' + (state === 'ok' ? r.ip + '  ' + (h ? h.ms : 1.9).toFixed(1) + ' ms' : '* * *')); return unlines(out); }
      hops = ['192.168.1.1'].concat(h && h.hops ? h.hops : ['10.20.0.1']).concat([r.ip]); ms = h && h.ms ? h.ms : 22;
      for (i = 0; i < hops.length; i++) {
        var ok = i === 0 ? this.net.gw : this.net.gw && this.net.internet && (i < hops.length - 1 || state === 'ok');
        out.push(pad(i + 1, 2) + '  ' + (ok ? hops[i] + '  ' + (i === 0 ? 1.9 : ms * (0.45 + 0.55 * i / (hops.length - 1))).toFixed(1) + ' ms' : '* * *'));
        if (!ok && i < hops.length - 1) { out.push(pad(i + 2, 2) + '  * * *'); out.push(pad(i + 3, 2) + '  * * *'); break; }
      }
      if (state !== 'ok') res.code = 1;
      return unlines(out);
    },
    tracepath: function (args, stdin, res) { return CMDS.traceroute.call(this, args, stdin, res, 'tracepath'); },
    curl: function (args, stdin, res) {
      var CERTS = {
        ok: { from: 'Oct 20 00:00:00 2026 GMT', to: 'Jan 18 23:59:59 2027 GMT', by: "C=US; O=Let's Encrypt; CN=R11" },
        soon: { from: 'Sep 16 00:00:00 2026 GMT', to: 'Dec 15 23:59:59 2026 GMT', by: "C=US; O=Let's Encrypt; CN=R11" },
        expired: { from: 'Sep  1 00:00:00 2026 GMT', to: 'Nov 30 23:59:59 2026 GMT', by: "C=US; O=Let's Encrypt; CN=R11", fault: 'SSL certificate problem: certificate has expired', why: 'certificate has expired (10)' },
        selfsigned: { from: 'Jan  1 00:00:00 2026 GMT', to: 'Dec 31 23:59:59 2035 GMT', by: 'CN=localhost', fault: 'SSL certificate problem: self-signed certificate', why: 'self-signed certificate (18)' },
        wrongname: { from: 'Oct 20 00:00:00 2026 GMT', to: 'Jan 18 23:59:59 2027 GMT', by: "C=US; O=Let's Encrypt; CN=R11", fault: 'SSL: no alternative certificate subject name matches target host name', why: 'the name does not match' }
      };
      var x = { method: null, heads: [], data: null, json: false, resolve: [], out: undefined, w: undefined }, rest = [], i, a, self = this;
      var need = function (k) { if (args[i + 1] === undefined) throw new Fail('curl: option ' + k + ': requires parameter\ncurl: try \'curl --help\' or \'man curl\' for more information', 2); return args[++i]; };
      for (i = 0; i < args.length; i++) {                // the options that take a value, and may come more than once, are read here
        a = args[i];
        if (a === '-X' || a === '--request') x.method = need(a);
        else if (/^-X\w/.test(a)) x.method = a.slice(2);
        else if (a === '-H' || a === '--header') x.heads.push(need(a));
        else if (a === '-d' || a === '--data' || a === '--data-raw' || a === '--data-binary') x.data = (x.data === null ? '' : x.data + '&') + need(a);
        else if (a === '--json') { x.data = need(a); x.json = true; }
        else if (a === '--resolve') x.resolve.push(need(a));
        else if (a === '--output') x.out = need(a);
        else if (a === '--write-out') x.w = need(a);
        else if (a === '--cacert') x.ca = need(a);
        else if (a === '-6' || a === '--ipv6') x.six = true;
        else if (a === '-4' || a === '--ipv4') continue;
        else rest.push(a);
      }
      var o = parse(rest, 'curl', 'IsLvkSfi', 'ow', { '--head': 'I', '--silent': 's', '--location': 'L', '--include': 'i', '--fail': 'f', '--insecure': 'k', '--verbose': 'v', '--show-error': 'S' }), url = o.rest[0], m, host, https, port, r, h, state, body, head, status, shown, code, method, heads, api, fwd;
      if (x.out !== undefined) o.f.o = x.out; if (x.w !== undefined) o.f.w = x.w;
      var secs = function () { return (((h && h.ms) || 1) * 4 / 1000).toFixed(3); };
      var wfmt = function (c, t) { return o.f.w === undefined ? '' : o.f.w.replace(/%\{http_code\}/g, c).replace(/%\{response_code\}/g, c).replace(/%\{time_total\}/g, t).replace(/\\n/g, '\n'); };
      var dead = function (msg, c) { if (o.f.w !== undefined) res.out = wfmt('000', '0.000'); return new Fail(o.f.s && !o.f.S ? '' : msg, c); };
      if (!url) throw new Fail("curl: try 'curl --help' or 'man curl' for more information", 2);
      if (x.data !== null && x.data.charAt(0) === '@') x.data = this.read(x.data.slice(1), 'curl').replace(/[\r\n]+/g, '');      // -d @order.json: the body comes from a file
      heads = x.heads.map(function (t) { var c = t.indexOf(':'); return c < 1 ? null : { name: t.slice(0, c).trim().toLowerCase(), value: t.slice(c + 1).trim() }; }).filter(Boolean);
      if (x.json) { if (!heads.some(function (t) { return t.name === 'content-type'; })) heads.push({ name: 'content-type', value: 'application/json' }); if (!heads.some(function (t) { return t.name === 'accept'; })) heads.push({ name: 'accept', value: 'application/json' }); }
      else if (x.data !== null && !heads.some(function (t) { return t.name === 'content-type'; })) heads.push({ name: 'content-type', value: 'application/x-www-form-urlencoded' });
      method = (x.method || (x.data !== null ? 'POST' : o.f.I ? 'HEAD' : 'GET')).toUpperCase();
      m = /^(?:(https?):\/\/)?([^\/:]+)(?::(\d+))?(\/.*)?$/.exec(url); if (!m) throw new Fail('curl: (3) URL rejected: Malformed input', 3);
      https = m[1] === 'https'; host = m[2]; port = m[3] ? +m[3] : https ? 443 : 80;
      x.resolve.forEach(function (t) { var q = /^([^:]+):(\d+):([\d.]+)$/.exec(t); if (!q) throw new Fail('curl: (49) Couldn\'t parse CURLOPT_RESOLVE entry \'' + t + '\'', 49); if (q[1] === host && +q[2] === port) fwd = q[3]; });
      r = fwd ? { ip: fwd } : this.resolve(host);
      if (r.fail || (x.six && !V6(host, this))) throw dead('curl: (6) Could not resolve host: ' + host, 6);      // -6: an IPv6 address only, so a name with no AAAA record can't be found
      if (x.six && this.hostByIp(r.ip) && this.hostByIp(r.ip).v6down) throw dead('curl: (28) Failed to connect to ' + host + ' port ' + (m[3] || (https ? 443 : 80)) + ' after 5000 ms: Timeout was reached', 28);
      state = this.reach(r.ip);
      if (r.ip === '127.0.0.1' || r.ip === '192.168.1.42') {
        var l = this.listening().filter(function (z) { return z.port === port && (r.ip === '127.0.0.1' || z.bind !== '127.0.0.1'); })[0], tl = https && l && l.name === 'nginx' ? this.localTls(port, host) : null, ck;
        if (!l || (https && !tl)) throw dead('curl: (7) Failed to connect to ' + host + ' port ' + port + ' after 0 ms: Couldn\'t connect to server', 7);
        if (tl) {                                        // this machine's own nginx, over TLS: the certificate is checked first, as for any site
          ck = this.verifyChain(tl.chain, x.ca ? unpem(this.read(x.ca, 'curl')).filter(Boolean).map(function (c) { return c.s; }) : []);
          if (!o.f.k && ck.code) throw dead('curl: (60) ' + CURL60[ck.code], 60);
          if (!o.f.k && (tl.chain[0].san || []).indexOf(host) < 0) throw dead("curl: (60) SSL: no alternative certificate subject name matches target host name '" + host + "'", 60);
          h = { web: { served: this.nginxReq({ port: port, ssl: true, host: host, path: m[4] || '/', client: '127.0.0.1', method: method }) } };
        } else
        if (l.tunnel) {                                  // a tunnel made with ssh -L: the request comes out on the far machine
          var far = l.tunnel.h.local && l.tunnel.h.local[l.tunnel.rport];
          if (!far || l.tunnel.rhost !== 'localhost' && l.tunnel.rhost !== '127.0.0.1') throw dead('curl: (52) Empty reply from server', 52);
          h = { web: far };
        } else if (l.name === 'nginx' && this.node('/etc/nginx')) {
          h = { web: { served: this.svc.nginx.cfg && this.svc.nginx.cfg.servers ? this.nginxReq({ port: port, ssl: false, host: host, path: m[4] || '/', client: '127.0.0.1', method: method }) : this.nginxServe(m[4] || '/') } };
          if (!h.web.served) throw dead('curl: (7) Failed to connect to ' + host + ' port ' + port + ' after 0 ms: Couldn\'t connect to server', 7);
        } else if (this.svc[l.name] && this.svc[l.name].app) {      // an app of the household's own, asked directly
          var hh = {}; heads.forEach(function (t) { hh[t.name] = t.value; }); hh.host = host + (m[3] ? ':' + port : '');
          h = { web: { served: this.appServe(l.name, m[4] || '/', hh) } };
        } else {
          h = { web: { server: l.name, title: l.name === 'nginx' ? 'Welcome to nginx!' : l.name } };
          if (this.svc[l.name] && this.svc[l.name].root) { h.web.server = 'SimpleHTTP/0.6 Python/3.12.3'; h.web.page = this.node(this.svc[l.name].root + '/index.html'); h.web.page = h.web.page && h.web.page.t === 'f' ? h.web.page.data : '<!doctype html>\n<title>Directory listing for /</title>\n<h1>Directory listing for /</h1>\n'; }
        }
      } else {
        if (state !== 'ok') throw dead(state === 'nonet' ? 'curl: (7) Failed to connect to ' + host + ' port ' + port + ' after 0 ms: Couldn\'t connect to server' : 'curl: (28) Failed to connect to ' + host + ' port ' + port + ' after 5000 ms: Timeout was reached', state === 'nonet' ? 7 : 28);
        h = this.hostByIp(r.ip);
        if (!h || !h.web || (https && !h.web.https)) throw dead('curl: (7) Failed to connect to ' + host + ' port ' + port + ' after 0 ms: Couldn\'t connect to server', 7);
        if (https) {                                       // the certificate is checked before a single byte of the page is asked for
          var cert = CERTS[h.web.cert || 'ok'], named = (has(this.net.hosts, host) && this.net.hosts[host].web === h.web) || (h.web.names || []).indexOf(host) >= 0;
          if (!o.f.k && cert.fault) throw dead('curl: (60) ' + cert.fault, 60);
          if (!o.f.k && !named) throw dead("curl: (60) SSL: no alternative certificate subject name matches target host name '" + host + "'", 60);
          if (!o.f.k && (h.web.chain === 'broken' || this.clockOff)) throw dead('curl: (60) SSL certificate problem: ' + (this.clockOff ? 'certificate is not yet valid' : 'unable to get local issuer certificate'), 60);      // a chain with a link missing, or a clock that's wrong
          if (o.f.v) ['* Connected to ' + host + ' (' + r.ip + ') port 443', '* Server certificate:', '*  subject: CN=' + (h.web.cert === 'wrongname' ? 'parked.example' : host), '*  start date: ' + cert.from, '*  expire date: ' + cert.to, '*  issuer: ' + cert.by, o.f.k && cert.fault ? '*  SSL certificate verify result: ' + cert.why + ', continuing anyway.' : '*  SSL certificate verify ok.'].forEach(function (t) { res.err.push(t); });
        }
      }
      if (o.f.v) { res.err.push('> ' + method + ' ' + (m[4] || '/') + ' HTTP/' + (https ? '2' : '1.1'), '> Host: ' + host); heads.forEach(function (t) { res.err.push('> ' + t.name.replace(/(^|-)([a-z])/g, function (z, q, c) { return q + c.toUpperCase(); }) + ': ' + t.value); }); }
      if (h.web.api && !https && !o.f.L) { head = ['HTTP/1.1 301 Moved Permanently', 'location: https://' + host + (m[4] || '/'), 'content-length: 0']; body = ''; }
      else if (h.web.api) {                              // a JSON API answers every path itself
        api = this.api(method, m[4] || '/', heads, x.data);
        body = method === 'HEAD' || api.code === 204 ? '' : api.body + '\n';
        head = ['HTTP/2 ' + api.code, 'server: ' + h.web.server, 'content-type: application/json'].concat(api.extra, ['content-length: ' + api.body.length]);
      }
      else if (h.web.served) {                            // this machine's nginx: a file from its root, with the headers its settings add; its own error pages end each line with CR LF, which the length counts
        body = h.web.served.page;
        head = ['HTTP/1.1 ' + h.web.served.code + ' ' + (h.web.served.code === 200 ? 'OK' : h.web.served.code === 404 ? 'Not Found' : REASON[h.web.served.code] || ''), 'Server: ' + h.web.served.server, 'Content-Type: ' + h.web.served.type, 'Content-Length: ' + (body.length + (/^<html>\n<head><title>\d{3} /.test(body) ? body.split('\n').length - 1 : 0))].concat(h.web.served.extra);      // nginx over HTTP/1.1 gives its names capitals
      }
      else if (h.web.redirect && !https && !o.f.L) { status = 'HTTP/1.1 301 Moved Permanently'; head = [status, 'location: https://' + host + (m[4] || '/'), 'content-length: 0']; body = ''; }
      else if (h.web.files && has(h.web.files, (m[4] || '/').split('?')[0])) {      // a file the site really has, such as /.well-known/security.txt
        body = h.web.files[(m[4] || '/').split('?')[0]];
        head = [(https ? 'HTTP/2 200' : 'HTTP/1.1 200 OK'), 'server: ' + h.web.server, 'content-type: ' + (/\.txt$/.test(m[4]) ? 'text/plain' : 'text/html; charset=utf-8'), 'content-length: ' + body.length].concat(h.web.headers || []);
      }
      else if (m[4] && m[4] !== '/' && !h.web.myip && !/^\/(index\.html)?([?#].*)?$/.test(m[4])) {      // only the front page exists on these pretend sites
        body = '<!doctype html>\n<title>Not found</title>\n<h1>404: there’s no page here</h1>\n';
        head = [(https ? 'HTTP/2 404' : 'HTTP/1.1 404 Not Found'), 'server: ' + h.web.server, 'content-type: text/html; charset=utf-8', 'content-length: ' + body.length];
      }
      else {
        body = h.web.myip ? this.net.pub + '\n' : h.web.page !== undefined ? h.web.page : '<!doctype html>\n<title>' + h.web.title + '</title>\n<h1>' + h.web.title + '</h1>\n';
        head = [(https || (h.web.redirect && o.f.L) ? 'HTTP/2' : 'HTTP/1.1') + ' 200' + (https || (h.web.redirect && o.f.L) ? '' : ' OK'), 'server: ' + h.web.server, 'content-type: ' + (h.web.myip ? 'text/plain' : 'text/html; charset=utf-8'), 'content-length: ' + body.length].concat(https && h.web.headers ? h.web.headers : []);
      }
      code = (/\b(\d{3})\b/.exec(head[0]) || [0, '000'])[1];
      if (o.f.f && +code >= 400) { res.out = wfmt(code, secs()); throw new Fail(o.f.s && !o.f.S ? '' : 'curl: (22) The requested URL returned error: ' + code, 22); }
      if (method === 'HEAD') body = '';
      shown = o.f.I ? unlines(head) : o.f.i ? unlines(head) + '\n' + body : body;
      if (o.f.o !== undefined) { this.write(o.f.o, shown, false, 'curl'); shown = ''; }
      return shown + wfmt(code, secs());
    },
    wget: function () { throw new Fail('wget: this practice machine doesn’t have it. Use curl, which does the same job.'); },
  });

  /* ── commands: looking at the traffic itself, and at the Wi-Fi around you ── */
  var PCAP = '# packet capture';                         // first line of a saved capture on this machine, where captures are kept as text
  /* One line of a capture, taken apart: what kind of packet it is, and who is sending to whom. */
  var packet = function (line) {
    var m = /^\S+ IP6? (\S+) > (\S+?): (.*)$/.exec(line), a, b, split = function (x) { var p = x.split('.'); return p.length > 4 ? { ip: p.slice(0, 4).join('.'), port: +p[4] } : { ip: x, port: null }; };
    if (/^\S+ ARP,/.test(line)) return { proto: 'arp', src: {}, dst: {} };
    if (!m) return null;
    a = split(m[1]); b = split(m[2]);
    return { proto: /^ICMP/.test(m[3]) ? 'icmp' : /^Flags \[/.test(m[3]) ? 'tcp' : 'udp', src: a, dst: b };
  };
  /* tcpdump's filter words: host, src, dst, port, tcp, udp, icmp, arp, joined with and, or, not. */
  var pfilter = function (words) {
    var i = 0, or, and, unary, bad = function () { return new Fail("tcpdump: can't parse filter expression: this practice machine knows host, src, dst, port, tcp, udp, icmp and arp, joined with and, or and not", 1); };
    unary = function () {
      var w = words[i++], side = null, v;
      if (w === undefined) throw bad();
      if (w === 'not' || w === '!') { v = unary(); return function (p) { return !v(p); }; }
      if (w === 'tcp' || w === 'udp' || w === 'icmp' || w === 'arp') return function (p) { return p.proto === w; };
      if (w === 'src' || w === 'dst') { side = w; w = words[i++]; if (w !== 'host' && w !== 'port') { i--; w = 'host'; } }
      v = words[i++];
      if (v === undefined) throw bad();
      if (w === 'host') return function (p) { return (side !== 'dst' && p.src.ip === v) || (side !== 'src' && p.dst.ip === v); };
      if (w === 'port') { v = +v; return function (p) { return (side !== 'dst' && p.src.port === v) || (side !== 'src' && p.dst.port === v); }; }
      throw bad();
    };
    and = function () { var a = unary(), b; while (i < words.length && words[i] !== 'or') { if (words[i] === 'and') i++; b = unary(); a = (function (x, y) { return function (p) { return x(p) && y(p); }; })(a, b); } return a; };
    or = function () { var a = and(), b; while (words[i] === 'or') { i++; b = and(); a = (function (x, y) { return function (p) { return x(p) || y(p); }; })(a, b); } return a; };
    return words.length ? or() : function () { return true; };
  };
  var WIFI = [
    { ssid: 'HomeNet', chan: 6, signal: 72, sec: 'WPA2', used: true, bssid: '58:EF:68:11:22:02', rate: '130 Mbit/s' },
    { ssid: 'HomeNet-5G', chan: 36, signal: 64, sec: 'WPA2 WPA3', bssid: '58:EF:68:11:22:03', rate: '540 Mbit/s' },
    { ssid: 'Skyline-4821', chan: 6, signal: 61, sec: 'WPA2', bssid: '9C:53:22:4A:10:07', rate: '130 Mbit/s' },
    { ssid: 'Flat7', chan: 1, signal: 44, sec: 'WPA2', bssid: 'C0:25:E9:31:77:0A', rate: '130 Mbit/s' },
    { ssid: 'CoffeeCorner', chan: 6, signal: 38, sec: '--', bssid: '74:DA:88:02:5C:11', rate: '54 Mbit/s' },
    { ssid: 'Orchard5', chan: 44, signal: 35, sec: 'WPA2 WPA3', bssid: 'B0:95:75:6D:0F:21', rate: '540 Mbit/s' },
    { ssid: 'PrintDirect-9F', chan: 6, signal: 30, sec: 'WPA2', bssid: '00:1B:A9:4C:10:21', rate: '54 Mbit/s' },
    { ssid: 'Maple-Guest', chan: 11, signal: 25, sec: 'WPA2', bssid: 'E4:8D:8C:19:A3:5E', rate: '130 Mbit/s' }
  ];
  Object.assign(CMDS, {
    tcpdump: function (args) {
      var file = null, limit = Infinity, rest = [], i, all, test, out;
      for (i = 0; i < args.length; i++) {
        if (args[i] === '-r') file = args[++i];
        else if (args[i] === '-c') limit = parseInt(args[++i], 10);
        else if (args[i] === '-i' || args[i] === '-w') throw new Fail('tcpdump: this practice machine can replay a saved capture but can’t record one. On a real machine, sudo tcpdump -i wlan0 -w today.pcap records, and tcpdump -r today.pcap replays it.');
        else if (/^-[nqtv]+$/.test(args[i])) continue;
        else if (args[i].charAt(0) === '-') throw new Fail("tcpdump: this practice machine knows -r FILE, -n and -c COUNT");
        else rest = rest.concat(args[i].split(/\s+/).filter(Boolean));        // a filter may arrive in quotes, as one argument
      }
      if (!file) throw new Fail('tcpdump: give it a saved capture to replay: tcpdump -n -r web.pcap');
      all = lines(this.read(file, 'tcpdump'));
      if (all[0] !== PCAP) throw new Fail('tcpdump: ' + file + ': unknown file format', 1);
      test = pfilter(rest);
      out = all.slice(1).filter(function (l) { var p = packet(l); return p && test(p); });
      return unlines(isNaN(limit) ? out : out.slice(0, limit));
    },
    nmcli: function (args) {
      var terse = false, fields = null, a = [], i, rows, head, w;
      for (i = 0; i < args.length; i++) {
        if (args[i] === '-t' || args[i] === '--terse') terse = true;
        else if (args[i] === '-f' || args[i] === '--fields') fields = String(args[++i] || '').toUpperCase().split(',');
        else a.push(args[i]);
      }
      if (!/^d(ev(ice)?)?$/.test(a[0] || '') || a[1] !== 'wifi') throw new Fail('nmcli: on this practice machine, nmcli lists the Wi-Fi networks in range: nmcli dev wifi list');
      if (!this.net.wifi) return '';
      head = fields || ['IN-USE', 'BSSID', 'SSID', 'CHAN', 'RATE', 'SIGNAL', 'SECURITY'];
      rows = WIFI.map(function (n) {
        return head.map(function (f) {
          if (f === 'IN-USE') return n.used ? '*' : '';
          if (f === 'SSID') return n.ssid; if (f === 'CHAN') return String(n.chan); if (f === 'SIGNAL') return String(n.signal); if (f === 'SECURITY') return n.sec; if (f === 'BSSID') return n.bssid; if (f === 'RATE') return n.rate;
          if (f === 'FREQ') return (n.chan > 14 ? 5000 + n.chan * 5 : 2407 + n.chan * 5) + ' MHz';
          throw new Fail("nmcli: invalid field '" + f + "'; allowed fields: IN-USE,BSSID,SSID,CHAN,FREQ,RATE,SIGNAL,SECURITY", 2);
        });
      });
      if (terse) return unlines(rows.map(function (r) { return r.join(':'); }));
      w = head.map(function (h, k) { return Math.max(h.length, Math.max.apply(null, rows.map(function (r) { return r[k].length; }))); });
      return unlines([head].concat(rows).map(function (r) { return r.map(function (c, k) { return k === r.length - 1 ? c : padR(c, w[k] + 2); }).join('').replace(/\s+$/, ''); }));
    }
  });
