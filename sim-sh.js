/* A practice Linux machine for the Linux, Networking and Ethical hacking courses: a shell, a filesystem,
   users and permissions, processes, packages, services, and a small pretend network.
   Nothing here touches the real device, and none of it reaches the real internet.
   Kept as parts in src/sim-sh, which join.js puts together, in name order, as sim-sh.js. Make changes in the parts.
   LOOP_SH.run(code, { world, setup }) -> { screen, err, sim, runs }      LOOP_SH.check(step, code, world) -> { ok } or { ok: false, kind, msg } */
var LOOP_SH = (function () {
  'use strict';
  var HOME = '/home/sam', USER = 'sam', HOST = 'loop', GROUPS = ['sam', 'adm', 'sudo'];
  var OLD = 'Nov 28 09:15', NOW = 'Dec  6 10:30';
  function Fail(msg, code) { this.msg = msg; this.code = code === undefined ? 1 : code; }
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var keys = function (o) { return Object.keys(o).sort(); };
  var lines = function (t) { if (t === '' || t === null || t === undefined) return []; var a = String(t).split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
  var unlines = function (a) { return a.length ? a.join('\n') + '\n' : ''; };
  var pad = function (s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; };
  var padR = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var norm = function (t) { return String(t === null || t === undefined ? '' : t).split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').trim(); };
  var rx = function (s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); };
  var utf8 = function (s) { var out = [], i, c; s = unescape(encodeURIComponent(s)); for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); out.push(c); } return out; };
  var fromUtf8 = function (bytes) { var s = bytes.map(function (b) { return String.fromCharCode(b); }).join(''); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } };

  /* ── hashing and encoding ── */
  function sha256(str) {
    var K = [], H = [], i, j, w = [], h, t1, t2, s0, s1, ch, mj, b = utf8(str), l = b.length * 8;
    var prime = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    var frac = function (x) { return ((x - Math.floor(x)) * 4294967296) | 0; };
    var r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (i = 2, j = 0; j < 64; i++) if (prime(i)) { if (j < 8) H[j] = frac(Math.pow(i, 1 / 2)); K[j++] = frac(Math.pow(i, 1 / 3)); }
    b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    for (i = 0; i < b.length; i += 64) {
      for (j = 0; j < 16; j++) w[j] = (b[i + j * 4] << 24) | (b[i + j * 4 + 1] << 16) | (b[i + j * 4 + 2] << 8) | b[i + j * 4 + 3];
      for (j = 16; j < 64; j++) { s0 = r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3); s1 = r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
      h = H.slice();
      for (j = 0; j < 64; j++) {
        s1 = r(h[4], 6) ^ r(h[4], 11) ^ r(h[4], 25); ch = (h[4] & h[5]) ^ (~h[4] & h[6]); t1 = (h[7] + s1 + ch + K[j] + w[j]) | 0;
        s0 = r(h[0], 2) ^ r(h[0], 13) ^ r(h[0], 22); mj = (h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]); t2 = (s0 + mj) | 0;
        h = [(t1 + t2) | 0, h[0], h[1], h[2], (h[3] + t1) | 0, h[4], h[5], h[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + h[j]) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64enc(str) {
    var b = utf8(str), out = '', i, n;
    for (i = 0; i < b.length; i += 3) {
      n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      out += B64.charAt(n >> 18) + B64.charAt((n >> 12) & 63) + (i + 1 < b.length ? B64.charAt((n >> 6) & 63) : '=') + (i + 2 < b.length ? B64.charAt(n & 63) : '=');
    }
    return out;
  }
  function b64dec(str) {
    var s = str.replace(/\s+/g, ''), out = [], i, n, a, b, c, d;
    if (!/^[A-Za-z0-9+\/]*={0,2}$/.test(s) || s.length % 4) throw new Fail('base64: invalid input');
    for (i = 0; i < s.length; i += 4) {
      a = B64.indexOf(s.charAt(i)); b = B64.indexOf(s.charAt(i + 1)); c = B64.indexOf(s.charAt(i + 2)); d = B64.indexOf(s.charAt(i + 3));
      n = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
      out.push((n >> 16) & 255); if (c >= 0) out.push((n >> 8) & 255); if (d >= 0) out.push(n & 255);
    }
    return fromUtf8(out);
  }

  /* ── the filesystem ── */
  function D(kids, mode, own, grp) { return { t: 'd', kids: kids || {}, mode: mode === undefined ? 493 : mode, own: own || 'root', grp: grp || own || 'root', mt: OLD }; }      // 493 = 755
  function F(data, mode, own, grp) { return { t: 'f', data: data || '', mode: mode === undefined ? 420 : mode, own: own || 'root', grp: grp || own || 'root', mt: OLD }; }      // 420 = 644
  /* A symbolic link: a small file that holds a path. `to` is the path exactly as it was given to ln -s. */
  function LN(to, own) { return { t: 'l', to: to, data: '', mode: 511, own: own || 'root', grp: own || 'root', mt: NOW }; }
  var sd = function (kids, mode) { return D(kids, mode, USER, USER); }, sf = function (data, mode) { return F(data, mode, USER, USER); };
  var oct = function (s) { return parseInt(s, 8); };
  var rwx = function (m) { var s = '', i, b, sp; for (i = 2; i >= 0; i--) { b = (m >> (i * 3)) & 7; sp = (m >> 9) & (1 << i); s += (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (sp ? (i ? (b & 1 ? 's' : 'S') : (b & 1 ? 't' : 'T')) : (b & 1 ? 'x' : '-')); } return s; };      // s: set-user-ID or set-group-ID; t: the sticky bit, as on /tmp
  var tilde = function (p) { return p === HOME ? '~' : p.indexOf(HOME + '/') === 0 ? '~' + p.slice(HOME.length) : p; };

  var SYSLOG = ['Dec  6 09:58:01 loop CRON[2101]: (root) CMD (run-parts /etc/cron.hourly)', 'Dec  6 10:02:17 loop systemd[1]: Started Daily apt download activities.', 'Dec  6 10:05:40 loop kernel: wlan0: associated', 'Dec  6 10:05:41 loop NetworkManager[511]: <info> device (wlan0): state change: connected', 'Dec  6 10:11:09 loop systemd[1]: Starting Cleanup of Temporary Directories...', 'Dec  6 10:11:09 loop systemd[1]: Finished Cleanup of Temporary Directories.'];
  var AUTHLOG = ['Dec  6 08:14:02 loop sshd[1840]: Accepted password for sam from 192.168.1.51 port 50122 ssh2', 'Dec  6 08:14:02 loop sshd[1840]: pam_unix(sshd:session): session opened for user sam', 'Dec  6 09:02:44 loop sudo:      sam : TTY=pts/0 ; PWD=/home/sam ; USER=root ; COMMAND=/usr/bin/apt update', 'Dec  6 09:40:13 loop sshd[1840]: pam_unix(sshd:session): session closed for user sam'];
  var APPLOG = ['2026-12-06 09:00:01 INFO  service started', '2026-12-06 09:00:04 INFO  loaded 42 records', '2026-12-06 09:12:30 WARN  disk space at 81%', '2026-12-06 09:15:02 ERROR could not reach database', '2026-12-06 09:15:07 INFO  retrying', '2026-12-06 09:15:09 INFO  database reached', '2026-12-06 09:48:51 ERROR timeout reading report.csv', '2026-12-06 10:01:12 WARN  disk space at 84%', '2026-12-06 10:20:45 INFO  nightly job queued'];
  function tree(world) {
    var home = sd({
      'notes.txt': sf('Buy milk\nCall Jo about Saturday\nFix the bike\n'),
      'todo.txt': sf('water the plants\nbook the dentist\nrenew passport\n'),
      '.bashrc': sf('# settings that load each time a terminal opens\nalias ll="ls -l"\n'),
      'documents': sd({ 'report.txt': sf('Quarterly report\nSales were up in the north.\nSales were flat in the south.\nNext review: March.\n'), 'budget.csv': sf('item,cost\nrent,750\nfood,220\nbus,64\nphone,18\n'), 'letter.txt': sf('Dear Jo,\nThanks for the lift on Friday.\nSam\n') }),
      'pictures': sd({ 'beach.jpg': sf('(a photo of a beach)\n'), 'cat.png': sf('(a photo of a cat)\n') }),
      'music': sd({}),
      'projects': sd({ 'hello.sh': sf('#!/bin/bash\necho "Hello from a script"\n'), 'site': sd({ 'index.html': sf('<h1>My site</h1>\n<p>Under construction.</p>\n'), 'style.css': sf('h1 { color: teal; }\n') }) })
    });
    var own = { '.': 1, source: 1, local: 1, 'return': 1, shift: 1, set: 1, alias: 1, unalias: 1, type: 1, jobs: 1, wait: 1, fg: 1, bg: 1, command: 1 };      // words the shell understands by itself, with no program behind them
    var bin = {}; keys(CMDS).concat(['bash', 'sh', 'sudo']).forEach(function (c) { if (c !== 'sim' && c !== '[[' && !OPTIONAL[c] && !has(own, c)) bin[c] = F('', 493); });
    ['sudo', 'passwd', 'su'].forEach(function (c) { if (bin[c]) bin[c].mode = oct('4755'); });      // these run as root whoever starts them: set-user-ID, as on a real system
    var root = D({
      home: D({ sam: home }),
      etc: D({ hostname: F(HOST + '\n'), 'os-release': F('PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\n'), hosts: F('127.0.0.1 localhost\n127.0.1.1 ' + HOST + '\n'), 'resolv.conf': F('nameserver 192.168.1.1\n'), systemd: D({ system: D({}) }), ssh: D({ sshd_config: F(SSHD), 'sshd_config.d': D({}) }),
        passwd: F('root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nsshd:x:106:65534::/run/sshd:/usr/sbin/nologin\nsam:x:1000:1000:Sam:/home/sam:/bin/bash\n'),
        shadow: F('root:!:20000:0:99999:7:::\nsam:$y$j9T$(a long scrambled password hash):20063:0:99999:7:::\n', oct('640'), 'root', 'shadow'), group: F('root:x:0:\nadm:x:4:sam\nsudo:x:27:sam\nsam:x:1000:\n') }),
      'var': D({ log: D({ syslog: F(unlines(SYSLOG), oct('640'), 'root', 'adm'), 'auth.log': F(unlines(AUTHLOG), oct('640'), 'root', 'adm'), 'app.log': F(unlines(APPLOG)) }), www: D({}), spool: D({ cron: D({ crontabs: D({}, oct('1730'), 'root', 'crontab') }) }) }),
      tmp: D({}, oct('1777')), root: D({}, oct('700')), usr: D({ bin: D(bin) }), dev: D({ 'null': F('', oct('666')) })
    });
    if (world === 'sec') home.kids.lab = sd({ 'readme.txt': sf('Welcome to the lab.\nEverything in this folder is yours to test.\n') });
    return root;
  }
  var TAR = '\u0001LOOPTAR';
  var HOSTS = function () {
    return {
      'router.home': { ip: '192.168.1.1', lan: true, up: true, ms: 1.9, ports: [53], mac: '58:ef:68:11:22:01', web: { server: 'router', title: 'Router settings' } },
      'printer.home': { ip: '192.168.1.20', lan: true, up: true, ms: 3.4, ports: [631, 9100], mac: '00:1b:a9:4c:10:20', web: { server: 'printer', title: 'Printer status' } },
      'nas.home': { ip: '192.168.1.30', lan: true, up: true, ms: 0.8, mac: '00:11:32:aa:07:30', ssh: true, ports: [445], local: { 5000: { server: 'nas-admin', title: 'NAS admin' } }, keys: {}, files: { 'readme.txt': 'This NAS keeps the household backups.\n', 'backups/photos-2026-11.tar.gz': TAR + 'z' + b64enc(JSON.stringify([{ p: 'photos', t: 'd', m: 493 }, { p: 'photos/beach.jpg', t: 'f', m: 420, d: '(a photo of a beach)\n' }])) + '\n' } },
      'phone.home': { ip: '192.168.1.51', lan: true, up: true, ms: 24.6, mac: 'a4:83:e7:5d:91:51' },
      'tv.home': { ip: '192.168.1.60', lan: true, up: true, ms: 5.2, mac: '7c:64:56:0e:33:60' },
      'loop.example': { ip: '203.0.113.10', up: true, ms: 14.2, hops: ['10.20.0.1', '172.16.5.9'], web: { server: 'nginx', title: 'Loop', https: true, headers: ['strict-transport-security: max-age=31536000; includeSubDomains', "content-security-policy: default-src 'self'", 'x-content-type-options: nosniff', 'x-frame-options: DENY', 'referrer-policy: strict-origin-when-cross-origin', 'set-cookie: session=7c1e9a2f; Path=/; Secure; HttpOnly; SameSite=Lax'], files: { '/.well-known/security.txt': 'Contact: mailto:security@loop.example\nExpires: 2027-06-30T23:00:00.000Z\nPreferred-Languages: en\nPolicy: https://loop.example/security-policy\n', '/download': '<!doctype html>\n<title>Download Loop</title>\n<h1>Download Loop 2.4.1</h1>\n<p>Release signing key fingerprint:\n6F1A 2C3B 4D5E 6F70 8192  A3B4 C5D6 E7F8 0912 3456\n</p>\n' } }, rec: { AAAA: ['2001:db8:10::10'], MX: ['10 mail.loop.example.'], TXT: ['"v=spf1 mx -all"'], NS: ['ns1.loop.example.', 'ns2.loop.example.'] } },
      'shop.example': { ip: '198.51.100.7', up: true, ms: 21.5, ttl: 3600, hops: ['10.20.0.1', '172.16.5.9', '198.51.100.1'], web: { server: 'cloudfront', title: 'The Tea Shop', https: true, redirect: true, names: ['shop.example', 'www.shop.example'], headers: ['strict-transport-security: max-age=63072000', 'x-content-type-options: nosniff'], files: { '/.well-known/security.txt': 'Contact: mailto:security@shop.example\nExpires: 2026-11-30T23:00:00.000Z\nPolicy: https://shop.example/disclosure\n' } }, rec: { MX: ['10 mx1.mailhost.example.', '20 mx2.mailhost.example.'], TXT: ['"v=spf1 include:mailhost.example -all"'], NS: ['ns1.dnshost.example.', 'ns2.dnshost.example.'] } },
      'www.shop.example': { ip: '198.51.100.7', up: true, ms: 21.5, alias: true, hops: ['10.20.0.1', '172.16.5.9', '198.51.100.1'], web: { server: 'cloudfront', title: 'The Tea Shop', https: true, redirect: true }, rec: { CNAME: ['shop.example.'] } },
      'api.shop.example': { ip: '198.51.100.8', up: true, ms: 22.0, hops: ['10.20.0.1', '172.16.5.9', '198.51.100.1'], web: { server: 'nginx', https: true, api: true } },
      'new.shop.example': { ip: '203.0.113.50', up: true, ms: 9.6, hops: ['10.20.0.1', '172.16.5.9'], web: { server: 'nginx', title: 'The Tea Shop', https: true, names: ['shop.example', 'www.shop.example'] } },
      'ns1.dnshost.example': { ip: '192.0.2.53', up: true, ms: 16.0, hops: ['10.20.0.1', '172.16.5.9'], ns: ['shop.example'] },
      '_dmarc.shop.example': { ip: null, up: true, ms: 0, noA: true, rec: { TXT: ['"v=DMARC1; p=quarantine; rua=mailto:dmarc@shop.example"'] } },
      'flaky.example': { ip: '192.0.2.45', up: true, ms: 48.0, lost: [3, 6, 7], wobble: [0, 34, 0, -9, 61, 0, 0, 12, -5, 80], hops: ['10.20.0.1', '172.16.5.9', '172.16.90.2'], web: { server: 'nginx', title: 'A site on a poor line', https: true } },
      'news.example': { ip: '198.51.100.25', up: true, ms: 18.3, hops: ['10.20.0.1', '172.16.5.9', '198.51.100.1'], web: { server: 'apache', title: 'Daily News', https: true, headers: ['x-frame-options: SAMEORIGIN', 'set-cookie: visitor=5b2d0f61; Path=/'] } },
      'slow.example': { ip: '192.0.2.80', up: true, ms: 380.4, hops: ['10.20.0.1', '172.16.5.9', '172.16.90.2', '192.0.2.1'], web: { server: 'nginx', title: 'A slow site', https: true } },
      'down.example': { ip: '192.0.2.99', up: false, ms: 0, hops: ['10.20.0.1', '172.16.5.9', '192.0.2.1'], web: { server: 'nginx', title: 'Down', https: true } },
      'ifconfig.me': { ip: '198.51.100.99', up: true, ms: 30.1, hops: ['10.20.0.1', '172.16.5.9'], web: { server: 'nginx', myip: true, https: true } },
      'one.one.one.one': { ip: '1.1.1.1', up: true, ms: 11.0, hops: ['10.20.0.1'] },
      'dns.google': { ip: '8.8.8.8', up: true, ms: 12.6, hops: ['10.20.0.1', '172.16.5.9'] }
    };
  };
  var CATALOGUE = { tree: '2.1.1', cowsay: '3.03', htop: '3.3.0', nginx: '1.24.0', 'net-tools': '2.10' };
  var OPTIONAL = { tree: 'tree', cowsay: 'cowsay', htop: 'htop', ifconfig: 'net-tools', netstat: 'net-tools', arp: 'net-tools' };

  function Sim(world) {
    this.world = world || 'sh'; this.root = tree(this.world); this.cwd = HOME; this.su = false; this.status = 0; this.err = null; this.depth = 0; this.setupMode = false;
    this.args = []; this.flow = null; this.loops = 0; this.steps = 0; this.inScript = false; this.inq = null; this.errSink = null; this.pend = [];
    this.funcs = {}; this.alias = {}; this.opts = {}; this.cond = 0; this.fdepth = 0; this.locals = null; this.jobs = []; this.journal = []; this.arrays = {}; this.traps = {}; this.optpos = 1; this.tmpn = 0;
    this.env = { HOME: HOME, USER: USER, SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'en_GB.UTF-8', PWD: HOME, OPTIND: '1' };
    this.exported = { HOME: 1, USER: 1, SHELL: 1, PATH: 1, LANG: 1, PWD: 1 }; this.hist = []; this.cleared = false;
    this.procs = [{ pid: 1, user: 'root', cpu: 0.0, mem: 0.3, cmd: '/sbin/init' }, { pid: 412, user: 'root', cpu: 0.0, mem: 0.2, cmd: '/usr/sbin/sshd' }, { pid: 733, user: 'root', cpu: 0.0, mem: 0.1, cmd: '/usr/sbin/cron' }, { pid: 1201, user: USER, cpu: 0.1, mem: 0.4, cmd: 'bash' }];
    this.pkgs = { bash: '5.2.21', coreutils: '9.4', curl: '8.5.0', grep: '3.11', 'openssh-server': '9.6', python3: '3.12.3', sudo: '1.9.15' };
    this.upgradable = ['curl', 'openssl', 'sudo'];
    this.svc = { ssh: { active: true, enabled: true, port: 22, bind: '0.0.0.0' }, cron: { active: true, enabled: true }, cups: { active: true, enabled: true, port: 631, bind: '127.0.0.1' } };
    this.fw = { on: false, rules: [] };
    this.net = { routes: [], far: [], wifi: true, gw: true, internet: true, dns: { '192.168.1.1': true, '1.1.1.1': true, '8.8.8.8': true, '9.9.9.9': true }, hosts: HOSTS(), pub: '203.0.113.77' };
  }
  var P = Sim.prototype;
  P.abs = function (p) {
    if (p === '~' || p.slice(0, 2) === '~/') p = HOME + p.slice(1);
    if (p.charAt(0) !== '/') p = this.cwd + '/' + p;
    var out = []; p.split('/').forEach(function (s) { if (!s || s === '.') return; if (s === '..') out.pop(); else out.push(s); });
    return '/' + out.join('/');
  };
  P.can = function (n, what) {
    if (this.su) return true;
    var b = what === 'r' ? 4 : what === 'w' ? 2 : 1, m = n.own === USER ? (n.mode >> 6) & 7 : GROUPS.indexOf(n.grp) >= 0 ? (n.mode >> 3) & 7 : n.mode & 7;
    return !!(m & b);
  };
  /* The path with every symbolic link on the way swapped for what it points at. keepLast leaves a link in the final place alone,
     which is what rm, mv and ls -l need: they act on the link itself. Gives null when links lead round in a circle. */
  P.follow = function (p, keepLast) {
    var tidy = function (list) { var out = []; list.forEach(function (s) { if (!s || s === '.') return; if (s === '..') out.pop(); else out.push(s); }); return out; };
    var parts = this.abs(p).split('/').filter(Boolean), n = this.root, done = [], hops = 0, i = 0, c;
    while (i < parts.length) {
      c = n && n.t === 'd' && has(n.kids, parts[i]) ? n.kids[parts[i]] : null;
      if (!c) return '/' + done.concat(parts.slice(i)).join('/');          // nothing there from here on: whoever asked reports it
      if (c.t === 'l' && !(keepLast && i === parts.length - 1)) {
        if (++hops > 10) return null;
        parts = tidy((c.to.charAt(0) === '/' ? c.to : '/' + done.join('/') + '/' + c.to).split('/').concat(parts.slice(i + 1)));
        n = this.root; done = []; i = 0; continue;
      }
      n = c; done.push(parts[i]); i++;
    }
    return '/' + done.join('/');
  };
  P.node = function (p, keepLast) { var a = this.follow(p, keepLast), n = this.root, parts, i; if (a === null) return null; parts = a.split('/').filter(Boolean); for (i = 0; i < parts.length; i++) { if (!n || n.t !== 'd') return null; n = has(n.kids, parts[i]) ? n.kids[parts[i]] : null; } return n; };
  /* Finds a file or folder the way a command would, with the errors a real one gives. */
  P.get = function (p, cmd, shown, keepLast) {
    var n = this.root, real = this.follow(p, keepLast), parts, i, label = shown === undefined ? p : shown;
    if (real === null) throw new Fail(cmd + ': ' + label + ': Too many levels of symbolic links');
    parts = real.split('/').filter(Boolean);
    for (i = 0; i < parts.length; i++) {
      if (n.t !== 'd') throw new Fail(cmd + ': ' + label + ': Not a directory');
      if (!this.can(n, 'x')) throw new Fail(cmd + ': ' + label + ': Permission denied');
      if (!has(n.kids, parts[i])) throw new Fail(cmd + ': ' + label + ': No such file or directory');
      n = n.kids[parts[i]];
    }
    return n;
  };
  P.parent = function (p) { var a = this.abs(p), i = a.lastIndexOf('/'); return { dir: a.slice(0, i) || '/', name: a.slice(i + 1) }; };
  P.read = function (p, cmd) {
    var n = this.get(p, cmd);
    if (n.t === 'd') throw new Fail(cmd + ': ' + p + ': Is a directory');
    if (!this.can(n, 'r')) throw new Fail(cmd + ': ' + p + ': Permission denied');
    return n.data;
  };
  P.writable = function (p, who) {                       // would a write to this path be allowed? `who` is the name errors are reported under
    var a = this.follow(p) || this.abs(p), at = this.parent(a), d, n;     // writing to a link writes to what it points at
    if (a === '/dev/null') return true;
    d = this.node(at.dir);
    if (!d || d.t !== 'd') throw new Fail(who + ': ' + p + ': No such file or directory');
    n = d.kids[at.name];
    if (n && n.t === 'd') throw new Fail(who + ': ' + p + ': Is a directory');
    if (n ? !this.can(n, 'w') : !this.can(d, 'w')) throw new Fail(who + ': ' + p + ': Permission denied');
    return true;
  };
  P.write = function (p, data, append, who) {
    var a = this.follow(p) || this.abs(p), at = this.parent(a), d, n;
    this.writable(p, who || 'bash');
    if (a === '/dev/null') return;
    d = this.node(at.dir); n = d.kids[at.name];
    if (n) { n.data = append ? n.data + data : data; n.mt = NOW; delete n.age; delete n.size; }
    else { d.kids[at.name] = F(data, 420, this.su ? 'root' : USER); d.kids[at.name].mt = NOW; }
  };
  var SPLIT = '', DOLLAR = '';
  var closer = function (s, i) {                         // where the bracket opened at i is closed, stepping over quotes
    var d = 0, c, q = null;
    for (; i < s.length; i++) {
      c = s.charAt(i);
      if (q) { if (c === q) q = null; continue; }
      if (c === "'" || c === '"') q = c;
      else if (c === '(') d++;
      else if (c === ')' && --d === 0) return i;
    }
    return -1;
  };
  P.vars = function (s, bare) {                          // bare: outside quotes, where spaces inside a value split it into separate words
    var out = '', i = 0, j, m, v, c, inner;
    var val = function (x) { return bare ? x.replace(/\s+/g, SPLIT) : x; };
    if (s.indexOf('`') >= 0) throw new Fail('bash: backticks aren’t available on this practice machine. To run a command inside another, write $(command)');
    while (i < s.length) {
      c = s.charAt(i);
      if (c === '$' && s.charAt(i + 1) === '(') {
        j = closer(s, i + 1);
        if (j < 0) throw new Fail('bash: a $( is opened and never closed', 2);
        inner = s.slice(i + 2, j);
        if (inner.charAt(0) === '(' && closer(inner, 0) === inner.length - 1) out += String(this.arith(inner.slice(1, -1)));
        else out += val(this.capture(inner));
        i = j + 1; continue;
      }
      if (c === '$' && s.charAt(i + 1) === '{') {
        j = s.indexOf('}', i);
        if (j < 0) throw new Fail('bash: a ${ is opened and never closed', 2);
        out += val(this.brace(s.slice(i + 2, j), bare));
        i = j + 1; continue;
      }
      if (c === '$' && (m = /^\$(\w+|[?#@*])/.exec(s.slice(i)))) {
        out += val(this.value(m[1]));
        i += m[0].length; continue;
      }
      out += c; i++;
    }
    return out;
  };
  P.isSet = function (v) { return v === '?' || v === '#' || v === '@' || v === '*' || has(this.env, v) || has(this.arrays, v); };
  /* Arrays: kept apart from plain variables. An array's name on its own, as in $files, stands for its first item, as in bash. */
  P.items = function (name) { return has(this.arrays, name) ? this.arrays[name].filter(function (x) { return x !== undefined; }) : has(this.env, name) ? [this.env[name]] : []; };
  P.at = function (name, idx) {
    var a = has(this.arrays, name) ? this.arrays[name] : has(this.env, name) ? [this.env[name]] : [], k = this.arith(idx);
    if (k < 0) k += a.length;
    return k >= 0 && a[k] !== undefined ? a[k] : '';
  };
  P.value = function (v) {                               // what a name stands for: a variable, an argument, or one of the shell's own
    if (v === '?') return String(this.status);
    if (v === '#') return String(this.args.length);
    if (v === '@' || v === '*') return this.args.join(' ');
    if (has(this.env, v)) return this.env[v];
    if (has(this.arrays, v)) return this.at(v, '0');
    if (this.opts.u && !/^\d+$/.test(v)) throw new Fail('bash: ' + v + ': unbound variable');
    return '';
  };
  /* ${ } with something after the name: a fallback value, a length, or a piece trimmed off either end. */
  P.brace = function (inner) {
    var self = this, m, name, val, pat, k, re;
    var globTo = function (p) { return p.split('').map(function (c) { return c === '*' ? '[\\s\\S]*' : c === '?' ? '[\\s\\S]' : rx(c); }).join(''); };
    if ((m = /^#([A-Za-z_]\w*)\[[@*]\]$/.exec(inner))) return String(this.items(m[1]).length);
    if ((m = /^#([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(inner))) return String(this.at(m[1], m[2]).length);
    if ((m = /^!([A-Za-z_]\w*)\[[@*]\]$/.exec(inner))) { val = has(this.arrays, m[1]) ? this.arrays[m[1]] : this.items(m[1]); return val.map(function (x, k) { return x === undefined ? null : String(k); }).filter(function (x) { return x !== null; }).join(' '); }
    if ((m = /^([A-Za-z_]\w*)\[[@*]\](?::([^:]+)(?::(.+))?)?$/.exec(inner))) return this.slice(m[1], m[2], m[3]).join(' ');
    if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(inner))) { if (this.opts.u && !this.isSet(m[1])) throw new Fail('bash: ' + m[1] + ': unbound variable'); return this.at(m[1], m[2]); }
    if ((m = /^#(\w+|[@*])$/.exec(inner))) return String(m[1] === '@' || m[1] === '*' ? this.args.length : this.value(m[1]).length);
    if (!(m = /^(\w+|[?#@*])([\s\S]*)$/.exec(inner))) throw new Fail('bash: ${' + inner + '}: bad substitution');
    name = m[1]; pat = m[2];
    if (pat === '') return this.value(name);
    val = this.isSet(name) ? this.value(name) : '';
    if ((m = /^:?([-=?+])([\s\S]*)$/.exec(pat))) {
      k = pat.charAt(0) === ':' ? val !== '' : this.isSet(name);                 // with the colon, an empty value counts as missing too
      if (m[1] === '-') return k ? val : this.vars(m[2]);
      if (m[1] === '+') return k ? this.vars(m[2]) : '';
      if (m[1] === '=') { if (!k) { if (!/^[A-Za-z_]\w*$/.test(name)) throw new Fail('bash: $' + name + ': cannot assign in this way'); this.env[name] = this.vars(m[2]); return this.env[name]; } return val; }
      if (k) return val;
      k = new Fail('bash: ' + name + ': ' + (this.vars(m[2]) || 'parameter null or not set')); k.stop = true; throw k;
    }
    if ((m = /^(%%?|##?)([\s\S]*)$/.exec(pat))) {
      re = new RegExp('^' + globTo(this.vars(m[2])) + '$');
      if (m[1] === '%') { for (k = val.length; k >= 0; k--) if (re.test(val.slice(k))) return val.slice(0, k); return val; }
      if (m[1] === '%%') { for (k = 0; k <= val.length; k++) if (re.test(val.slice(k))) return val.slice(0, k); return val; }
      if (m[1] === '#') { for (k = 0; k <= val.length; k++) if (re.test(val.slice(0, k))) return val.slice(k); return val; }
      for (k = val.length; k >= 0; k--) if (re.test(val.slice(0, k))) return val.slice(k);
      return val;
    }
    if ((m = /^(\/\/?)([^\/]*)\/?([\s\S]*)$/.exec(pat))) { if (m[2] === '') return val; re = new RegExp(globTo(this.vars(m[2])), m[1] === '//' ? 'g' : ''); k = this.vars(m[3]); return val.replace(re, function () { return k; }); }
    if (pat === '^^') return val.toUpperCase();
    if (pat === ',,') return val.toLowerCase();
    throw new Fail('bash: ${' + inner + '}: this practice machine knows ${name:-fallback}, ${#name}, ${name%end}, ${name#start} and ${name/old/new}');
  };
  P.slice = function (name, from, n) {                   // ${list[@]:from:n}: some of the items, from one place on
    var a = this.items(name), f = from === undefined ? 0 : this.arith(from), k = n === undefined ? a.length : this.arith(n);
    if (f < 0) f = Math.max(0, a.length + f);
    return a.slice(f, f + k);
  };
  P.capture = function (cmd) {                           // $( ): run a command, and hand back what it printed
    var sink = [], was = this.errSink, pendWas = this.pend, flowWas = this.flow, out;
    if (++this.depth > 6) { this.depth--; throw new Fail('bash: commands are nested too deeply'); }
    this.errSink = sink; this.pend = [];
    try { out = this.exec(cmd); this.hist.pop(); } finally { this.depth--; this.errSink = was; this.pend = pendWas; }
    // $( ) runs in a shell of its own: an exit, or set -e stopping, ends only that. Its exit code is kept for an assignment such as x=$(cmd)
    if (this.flow !== flowWas) { if (this.flow && this.flow.code !== undefined && this.flow.t === 'exit') this.status = this.flow.code; this.flow = flowWas; }
    this.subCode = this.status;
    if (sink.length) this.pend = this.pend.concat(sink);
    return out.replace(/\n+$/, '');
  };
  P.arith = function (src) {                             // $(( )): sums with whole numbers
    var self = this, text = this.vars(src, false), t = text.match(/\d+|[A-Za-z_]\w*|\*\*|[<>=!]=|&&|\|\||[-+*\/%()<>!]/g) || [], i = 0, out;
    var bad = function () { return new Fail('bash: ' + src.trim() + ': this practice machine does whole-number sums in $(( )), such as $((count + 1))'); };
    var atom, mul, add, cmp, and, or;
    if (text.replace(/\s+/g, '') !== t.join('')) throw bad();
    atom = function () { var x = t[i++], v; if (x === undefined) throw bad(); if (x === '(') { v = or(); if (t[i++] !== ')') throw bad(); return v; } if (x === '-') return -atom(); if (x === '+') return atom(); if (x === '!') return atom() ? 0 : 1; if (/^\d+$/.test(x)) return parseInt(x, 10); if (/^[A-Za-z_]/.test(x)) { v = parseInt(self.env[x], 10); return isNaN(v) ? 0 : v; } throw bad(); };
    mul = function () { var v = atom(), op, r; while (t[i] === '*' || t[i] === '/' || t[i] === '%') { op = t[i++]; r = atom(); if (op !== '*' && r === 0) throw new Fail('bash: division by 0'); v = op === '*' ? v * r : op === '/' ? (v / r) | 0 : v % r; } return v; };
    add = function () { var v = mul(), op, r; while (t[i] === '+' || t[i] === '-') { op = t[i++]; r = mul(); v = op === '+' ? v + r : v - r; } return v; };
    cmp = function () { var v = add(), op, r; while (/^([<>]=?|[=!]=)$/.test(t[i] || '')) { op = t[i++]; r = add(); v = (op === '<' ? v < r : op === '>' ? v > r : op === '<=' ? v <= r : op === '>=' ? v >= r : op === '==' ? v === r : v !== r) ? 1 : 0; } return v; };
    and = function () { var v = cmp(), r; while (t[i] === '&&') { i++; r = cmp(); v = v && r ? 1 : 0; } return v; };
    or = function () { var v = and(), r; while (t[i] === '||') { i++; r = and(); v = v || r ? 1 : 0; } return v; };
    out = or();
    if (i < t.length) throw bad();
    return out;
  };
  var STAR = '\uE001', QM = '\uE002';
  var globRe = function (seg) { return new RegExp('^' + seg.split('').map(function (c) { return c === '*' ? '[^/]*' : c === '?' ? '[^/]' : c === STAR ? '\\*' : c === QM ? '\\?' : rx(c); }).join('') + '$'); };
  P.glob = function (pat) {
    var self = this, absolute = pat.charAt(0) === '/', segs = pat.split('/').filter(function (s, i) { return s !== '' || i > 0; }).filter(Boolean), found = [];
    (function walk(dirPath, shown, i) {
      var seg = segs[i], d, re;
      if (i === segs.length) { found.push(shown); return; }
      if (!/[*?]/.test(seg)) { var lit = seg.replace(new RegExp(STAR, 'g'), '*').replace(new RegExp(QM, 'g'), '?'); if (self.node(dirPath + '/' + lit)) walk(dirPath + '/' + lit, shown === null ? lit : shown + '/' + lit, i + 1); return; }
      d = self.node(dirPath); if (!d || d.t !== 'd') return;
      re = globRe(seg);
      keys(d.kids).forEach(function (k) { if (k.charAt(0) === '.' && seg.charAt(0) !== '.') return; if (re.test(k)) walk(dirPath + '/' + k, shown === null ? k : shown + '/' + k, i + 1); });
    })(absolute ? '' : this.cwd, absolute ? '' : null, 0);
    return found.map(function (f) { return f === '' ? '/' : f; });
  };
  P.word = function (tok) {                              // one word of a command, after ~, $variables and * are worked out
    var self = this, text = '', pat = '', glob = false;
    if (tok.w.length === 1 && tok.w[0].q === 1 && tok.w[0].s === '$@') return this.args.slice();       // "$@": each argument stays one word
    var am = tok.w.length === 1 && tok.w[0].q === 1 && /^\$\{([A-Za-z_]\w*)\[@\](?::([^:}]+)(?::([^}]+))?)?\}$/.exec(tok.w[0].s);
    if (am) return this.slice(am[1], am[2], am[3]);                                                      // "${list[@]}": each item stays one word
    tok.w.forEach(function (p, k) {
      var s = p.s;
      if (p.q === 0 && k === 0 && (s === '~' || s.slice(0, 2) === '~/')) s = HOME + s.slice(1);
      if (p.q !== 2) s = self.vars(s, p.q === 0 && !tok.whole);
      text += s;
      pat += p.q === 0 ? s : s.replace(/\*/g, STAR).replace(/\?/g, QM);
      if (p.q === 0 && /[*?]/.test(s)) glob = true;
    });
    if (text.indexOf(SPLIT) >= 0) {                      // an unquoted variable with spaces in it becomes several words, as in a real shell
      return text.split(SPLIT).filter(function (x) { return x !== ''; }).reduce(function (all, w) { var m = /[*?]/.test(w) ? self.glob(w) : []; return all.concat(m.length ? m : [w]); }, []);
    }
    if (!glob) return [text];
    var m = this.glob(pat);
    return m.length ? m : [text];
  };

  /* ── reading a line: words, quotes and the joining symbols ── */
  var OPS = ['2>&1', '1>&2', '>&2', '2>>', '&&', '||', '>>', '<<', '2>', '&>', ';;', '|', ';', '>', '<', '&'];
  function lex(line) {
    var out = [], i = 0, n = line.length, c, cur = null, q, k, op, text;
    var push = function () { if (cur) { out.push(cur); cur = null; } };
    var add = function (s, quoted) { if (!cur) cur = { w: [] }; var last = cur.w[cur.w.length - 1]; if (last && last.q === quoted) last.s += s; else cur.w.push({ s: s, q: quoted }); };
    while (i < n) {
      c = line.charAt(i);
      if (c === ' ' || c === '\t') { push(); i++; continue; }
      if (c === '#' && !cur) break;
      if (c === "'") { q = line.indexOf("'", i + 1); if (q < 0) throw new Fail('bash: a single quote is opened and never closed', 2); add(line.slice(i + 1, q), 2); i = q + 1; continue; }
      if (c === '"') {
        text = ''; i++;
        while (i < n && line.charAt(i) !== '"') {
          if (line.charAt(i) === '\\' && /["\\$`]/.test(line.charAt(i + 1))) { add(text, 1); text = ''; add(line.charAt(i + 1), 2); i += 2; }
          else if (line.charAt(i) === '$' && line.charAt(i + 1) === '(') { k = closer(line, i + 1); if (k < 0) throw new Fail('bash: a $( is opened and never closed', 2); text += line.slice(i, k + 1); i = k + 1; }
          else text += line.charAt(i++);
        }
        if (i >= n) throw new Fail('bash: a double quote is opened and never closed', 2);
        add(text, 1); i++; continue;
      }
      if (c === '\\') { add(line.charAt(i + 1), 2); i += 2; continue; }
      if (c === '$' && line.charAt(i + 1) === '(') { k = closer(line, i + 1); if (k < 0) throw new Fail('bash: a $( is opened and never closed', 2); add(line.slice(i, k + 1), 0); i = k + 1; continue; }
      if (c === '$' && line.charAt(i + 1) === '{') { k = line.indexOf('}', i); if (k < 0) throw new Fail('bash: a ${ is opened and never closed', 2); add(line.slice(i, k + 1), 0); i = k + 1; continue; }      // ${ } is one piece, spaces and all
      op = null;
      for (k = 0; k < OPS.length; k++) if (line.substr(i, OPS[k].length) === OPS[k] && ((OPS[k].charAt(0) !== '2' && OPS[k].charAt(0) !== '1') || !cur)) { op = OPS[k]; break; }
      if (op) { push(); out.push({ op: op }); i += op.length; continue; }
      add(c, 0); i++;
    }
    push();
    return out;
  }
  /* ── whole commands: a loop or an if runs to its done or fi, and a here-document to its end word ── */
  function lexLines(all, i) {                            // one line into tokens; a here-document takes the lines after it
    var toks = lex(all[i]), j = i + 1, k, t, word, doc;
    for (k = 0; k < toks.length; k++) if (toks[k].op === '<<') {
      t = toks[k + 1];
      if (!t || t.op) throw new Fail('bash: syntax error near unexpected token `newline\'', 2);
      word = t.w.map(function (p) { return p.s; }).join(''); doc = [];
      while (j < all.length && all[j].trim() !== word) doc.push(all[j++]);
      if (j >= all.length) { t = new Fail('bash: the here-document is never closed: a line saying just ' + word + ' is missing', 2); t.eof = true; throw t; }
      j++;
      toks[k].doc = unlines(doc); toks[k].raw = t.w.some(function (p) { return p.q !== 0; });
    }
    return { toks: toks, next: j };
  }
  var KEY = { 'if': 1, then: 1, 'else': 1, elif: 1, fi: 1, 'for': 1, 'while': 1, until: 1, 'do': 1, done: 1, 'case': 1, esac: 1, 'function': 1, '{': 1, '}': 1 };
  var plain = function (t) { return t && !t.op && t.w.length === 1 && t.w[0].q === 0 ? t.w[0].s : null; };       // an unquoted word, as typed
  var FNHEAD = /^[A-Za-z_][\w-]*\(\)$/;
  var kw = function (t) { return t && !t.op && t.w.length === 1 && t.w[0].q === 0 && has(KEY, t.w[0].s) ? t.w[0].s : null; };
  var joins = function (t) { return !!t && (t.op === ';' || t.op === ';;' || t.op === '&&' || t.op === '||' || t.op === '|'); };
  function nest(toks) {                                  // how many loops and ifs a line opens, less how many it closes
    var d = 0, cmd = true, head = false, k, i, w;
    for (i = 0; i < toks.length; i++) {
      if (toks[i].op) { if (joins(toks[i])) cmd = true; else if (toks[i].op !== '2>&1' && toks[i].op !== '&') i++; continue; }
      w = plain(toks[i]);
      if (w === '{' && (cmd || head)) { d++; cmd = true; head = false; continue; }      // the body of a function, or a group
      if (w === '()' && !cmd) { head = true; continue; }                                   // name () {
      if (cmd && w && (FNHEAD.test(w))) { head = true; cmd = false; continue; }            // name() {
      head = false;
      k = cmd ? kw(toks[i]) : null;
      if (k === 'if' || k === 'while' || k === 'until') d++;
      else if (k === 'for' || k === 'case') { d++; cmd = false; }
      else if (k === 'function') { i++; head = true; cmd = false; }
      else if (k === 'fi' || k === 'done' || k === 'esac' || k === '}') { d--; cmd = false; }
      else if (cmd && w && /\)$/.test(w) && w.indexOf('(') < 0) cmd = true;               // a case label, such as start) : a command follows it
      else if (!k) cmd = false;
    }
    return d;
  }
  function chunks(all) {                                 // the lines of a script, grouped into whole commands
    var out = [], i = 0, start, depth, r;
    while (i < all.length) {
      if (!all[i].trim() || all[i].trim().charAt(0) === '#') { i++; continue; }
      start = i; depth = 0;
      do {
        try { r = lexLines(all, i); } catch (e) { if (!(e instanceof Fail)) throw e; i = e.eof ? all.length : i + 1; break; }
        depth += nest(r.toks); i = r.next;
      } while (depth > 0 && i < all.length);
      out.push(all.slice(start, i));
    }
    return out;
  }
  function parseAll(toks) {                              // tokens into a tree: lists of pipelines, with if, for and while inside
    var i = 0, list, pipe, command;
    var text = function (t) { return t.op || t.w.map(function (p) { return p.s; }).join(''); };
    var unexpected = function (t) { return new Fail('bash: syntax error near unexpected token `' + (t ? text(t) : 'newline') + '\'', 2); };
    var want = function (word) { if (kw(toks[i]) === word) { i++; return; } if (i >= toks.length) throw new Fail('bash: syntax error: unexpected end of file, with no `' + word + '\'', 2); throw unexpected(toks[i]); };
    var redirs = function () {
      var r = [];
      while (toks[i] && toks[i].op && !joins(toks[i])) {
        if (toks[i].op === '2>&1' || toks[i].op === '&' || toks[i].op === '>&2' || toks[i].op === '1>&2') { i++; continue; }
        if (!toks[i + 1] || toks[i + 1].op) throw unexpected(toks[i + 1]);
        r.push({ op: toks[i].op, to: toks[i + 1], doc: toks[i].doc, raw: toks[i].raw }); i += 2;
      }
      return r;
    };
    list = function (stop) {
      var items = [], chain, op;
      for (;;) {
        while (toks[i] && toks[i].op === ';') i++;
        if (i >= toks.length || toks[i].op === ';;' || (stop && has(stop, kw(toks[i]) || ' '))) break;
        chain = [{ op: ';', pipe: pipe() }];
        while (toks[i] && (toks[i].op === '&&' || toks[i].op === '||')) { op = toks[i++].op; chain.push({ op: op, pipe: pipe() }); }
        items.push(chain);
        if (toks[i] && !toks[i].op && !(stop && has(stop, kw(toks[i]) || ' '))) throw unexpected(toks[i]);
      }
      return items;
    };
    pipe = function () { var neg = false, stages; if (toks[i] && !toks[i].op && text(toks[i]) === '!' && toks[i].w[0].q === 0) { neg = true; i++; } stages = [command()]; while (toks[i] && toks[i].op === '|') { i++; stages.push(command()); } stages.neg = neg; return stages; };
    var label = function () {                            // one choice in a case: its patterns, then commands up to ;;
      var pats = [], t, last, cut;
      if (plain(toks[i]) === '(') i++;
      for (;;) {
        t = toks[i];
        if (!t || t.op) throw unexpected(t);
        last = t.w[t.w.length - 1];
        if (last.q === 0 && /\)$/.test(last.s)) {
          cut = { w: t.w.slice(0, -1).concat(last.s.length > 1 ? [{ s: last.s.slice(0, -1), q: 0 }] : []) };
          if (cut.w.length) pats.push(cut);
          i++; break;
        }
        pats.push(t); i++;
        if (toks[i] && toks[i].op === '|') { i++; continue; }
        if (plain(toks[i]) === ')') { i++; break; }
        throw new Fail('bash: each choice in a case ends its pattern with a bracket, like this: start) echo "Starting" ;;', 2);
      }
      if (!pats.length) throw unexpected(toks[i]);
      t = { pats: pats, body: list({ esac: 1 }) };
      if (toks[i] && toks[i].op === ';;') i++;
      return t;
    };
    var body = function (name) {                         // name() { commands; }
      var b;
      while (toks[i] && toks[i].op === ';') i++;
      if (kw(toks[i]) !== '{') throw new Fail('bash: a function’s commands go between curly brackets, like this: ' + name + '() { echo hello; }', 2);
      i++; b = list({ '}': 1 });
      if (kw(toks[i]) !== '}') throw new Fail('bash: the function ' + name + ' is never closed. It needs a } on a line of its own, or after a ; on the same line', 2);
      i++;
      return { k: 'fndef', name: name, body: b, redirs: [] };
    };
    command = function () {
      var k = kw(toks[i]), node, start, arm = function () { var c = list({ then: 1 }), b; if (!c.length) throw unexpected(toks[i]); want('then'); b = list({ elif: 1, 'else': 1, fi: 1 }); return { cond: c, body: b }; };
      if (k === 'if') {
        i++; node = { k: 'if', arms: [arm()], els: null };
        while (kw(toks[i]) === 'elif') { i++; node.arms.push(arm()); }
        if (kw(toks[i]) === 'else') { i++; node.els = list({ fi: 1 }); }
        want('fi'); node.redirs = redirs(); return node;
      }
      if (k === 'for') {
        i++; node = { k: 'for', words: [] };
        if (!toks[i] || toks[i].op || kw(toks[i])) throw unexpected(toks[i]);
        node.name = text(toks[i++]);
        if (!/^[A-Za-z_]\w*$/.test(node.name)) throw new Fail("bash: `" + node.name + "': not a valid identifier");
        if (!toks[i] || toks[i].op || text(toks[i]) !== 'in') throw new Fail('bash: a for loop needs its list, like this: for name in one two three', 2);
        i++; while (toks[i] && !toks[i].op) node.words.push(toks[i++]);
        if (toks[i] && toks[i].op !== ';') throw unexpected(toks[i]);
        while (toks[i] && toks[i].op === ';') i++;
        want('do'); node.body = list({ done: 1 }); want('done'); node.redirs = redirs(); return node;
      }
      if (k === 'while' || k === 'until') {
        i++; node = { k: k, cond: list({ 'do': 1 }) };
        if (!node.cond.length) throw unexpected(toks[i]);
        want('do'); node.body = list({ done: 1 }); want('done'); node.redirs = redirs(); return node;
      }
      if (k === 'case') {
        i++; node = { k: 'case', arms: [] };
        if (!toks[i] || toks[i].op) throw unexpected(toks[i]);
        node.word = toks[i++];
        if (plain(toks[i]) !== 'in') throw new Fail('bash: a case needs the word in after the value, like this: case "$1" in', 2);
        i++;
        for (;;) {
          while (toks[i] && toks[i].op === ';') i++;
          if (i >= toks.length) throw new Fail('bash: syntax error: unexpected end of file, with no `esac\'', 2);
          if (kw(toks[i]) === 'esac') break;
          node.arms.push(label());
        }
        want('esac'); node.redirs = redirs(); return node;
      }
      if (k === '{') { i++; node = { k: 'group', body: list({ '}': 1 }) }; want('}'); node.redirs = redirs(); return node; }
      if (k === 'function') { i++; if (!toks[i] || toks[i].op) throw unexpected(toks[i]); start = text(toks[i++]).replace(/\(\)$/, ''); if (plain(toks[i]) === '()') i++; return body(start); }
      if (FNHEAD.test(plain(toks[i]) || '')) { start = plain(toks[i++]).slice(0, -2); return body(start); }
      if (/^[A-Za-z_][\w-]*$/.test(plain(toks[i]) || '') && plain(toks[i + 1]) === '()') { start = plain(toks[i]); i += 2; return body(start); }
      if (k) throw unexpected(toks[i]);
      start = i;
      while (toks[i] && !joins(toks[i])) i++;
      return { k: 'simple', toks: toks.slice(start, i) };
    };
    var all = list(null);
    if (i < toks.length) throw unexpected(toks[i]);
    return all;
  }
  P.exec = function (text) {
    var all = String(text).split('\n'), toks = [], i = 0, r, tree, out;
    this.hist.push(all[0]);
    if (this.depth === 0) this.flow = null;
    try {
      while (i < all.length) { r = lexLines(all, i); if (toks.length && r.toks.length) toks.push({ op: ';' }); toks = toks.concat(r.toks); i = r.next; }
      tree = parseAll(toks);
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
      this.status = e.code; this.err = e.msg;
      if (this.errSink) { this.errSink.push(e.msg); return ''; }
      return e.msg;
    }
    out = this.evalList(tree);
    if (this.depth === 0) this.flow = null;
    return out;
  };
  P.evalList = function (items) {
    var shown = [], x, y, link, out;
    for (x = 0; x < items.length; x++) for (y = 0; y < items[x].length; y++) {
      if (this.flow) return shown.join('\n');
      link = items[x][y];
      if (link.pipe.length === 1 && link.pipe[0].k === 'simple' && !link.pipe[0].toks.length) continue;
      if (link.op === '&&' && this.status !== 0) continue;
      if (link.op === '||' && this.status === 0) continue;
      out = this.evalPipe(link.pipe);
      if (link.pipe.neg) this.status = this.status === 0 ? 1 : 0;      // ! in front turns success into failure, and back
      if (out !== '') shown.push(out);
      if (this.traps.ERR !== undefined && this.status !== 0 && !this.cond && !this.inTrap && !link.pipe.neg && y === items[x].length - 1) {     // trap '…' ERR
        var st = this.status; this.inTrap = true;
        try { out = this.exec(this.traps.ERR); this.hist.pop(); } finally { this.inTrap = false; }
        if (out !== '') shown.push(out);
        this.status = st;
      }
      // set -e: a command that fails ends the script, unless something is already looking at whether it worked
      if (this.opts.e && this.status !== 0 && !this.cond && !this.flow && !link.pipe.neg && y === items[x].length - 1) this.flow = { t: 'exit', code: this.status };
    }
    return shown.join('\n');
  };
  P.evalPipe = function (stages) {
    var stdin = null, screen = [], i, st, r, last = stages.length - 1;
    if (stages.every(function (s) { return s.k === 'simple'; })) return this.pipeline(stages.map(function (s) { return s.toks; }));
    for (i = 0; i <= last; i++) {                        // a loop or an if somewhere in the pipe
      st = stages[i];
      if (st.k === 'simple') {
        if (!st.toks.length) { this.status = 2; this.err = 'bash: syntax error near unexpected token `|\''; return this.err; }
        r = this.simple(st.toks, stdin, i < last);
        if (this.pend.length) { (this.errSink || screen).push(this.pend.join('\n')); this.pend = []; }
        if (r.err) (this.errSink || screen).push(r.err);
        stdin = r.out; this.status = r.code;
      } else {
        try { stdin = this.compound(st, stdin); if (stdin && i < last) stdin += '\n'; }
        catch (e) {
          if (!(e instanceof Fail)) throw e;
          if (e.msg) { (this.errSink || screen).push(e.msg); this.err = e.msg; }
          this.status = e.code; stdin = '';
          if (e.stop) this.flow = { t: 'stop', code: 1 };
        }
      }
    }
    if (stdin) screen.push(stdin.replace(/\n$/, ''));
    return screen.join('\n');
  };
  P.compound = function (node, stdin) {                  // an if, a loop, a case, a group or a function being defined: runs it, and hands back what it printed
    var self = this, out = [], inWas = this.inq, to = null, n = 0, i, words, hit, loop = node.k === 'for' || node.k === 'while' || node.k === 'until', text;
    if (node.k === 'fndef') { this.funcs[node.name] = node.body; this.status = 0; return ''; }
    var keep = function (o) { if (o !== '') out.push(o); };
    var runaway = function () { var f = new Fail('bash: that loop went round too many times and was stopped'); f.stop = true; return f; };
    var jumped = function () { var t = self.flow && self.flow.t; if (t === 'break' || t === 'continue') { self.flow = null; return t; } return ''; };
    node.redirs.forEach(function (r) {
      var target = r.op === '<<' ? '' : self.word(r.to)[0];
      if (r.op === '<') stdin = self.read(target, 'bash');
      else if (r.op === '<<') stdin = r.raw ? r.doc : self.vars(r.doc);
      else if (r.op === '>' || r.op === '>>') { self.writable(target, 'bash'); to = { path: target, add: r.op === '>>' }; }
      else throw new Fail('bash: only <, > and >> can follow done or fi on this practice machine');
    });
    if (stdin !== null && stdin !== undefined) this.inq = lines(stdin);
    if (loop) this.loops++;
    try {
      if (node.k === 'if') {
        for (i = 0, hit = false; i < node.arms.length && !hit && !this.flow; i++) {
          this.cond++; try { keep(this.evalList(node.arms[i].cond)); } finally { this.cond--; }
          if (this.status === 0 && !this.flow) { hit = true; keep(this.evalList(node.arms[i].body)); }
        }
        if (!hit && !this.flow) { if (node.els) keep(this.evalList(node.els)); else this.status = 0; }
      } else if (node.k === 'group') {
        keep(this.evalList(node.body));
      } else if (node.k === 'case') {
        text = this.word(node.word).join(' '); this.status = 0;
        for (i = 0; i < node.arms.length; i++) if (node.arms[i].pats.some(function (p) { return self.caseRe(p).test(text); })) { keep(this.evalList(node.arms[i].body)); break; }
      } else if (node.k === 'for') {
        words = []; node.words.forEach(function (w) { words = words.concat(self.word(w)); });
        this.status = 0;
        for (i = 0; i < words.length && !this.flow; i++) {
          if (++this.steps > 5000) throw runaway();
          this.env[node.name] = words[i];
          keep(this.evalList(node.body));
          if (jumped() === 'break') break;
        }
      } else {
        for (;;) {
          this.cond++; try { keep(this.evalList(node.cond)); } finally { this.cond--; }
          if (this.flow) break;
          if ((this.status === 0) === (node.k === 'until')) { this.status = 0; break; }
          if (++n > 1000 || ++this.steps > 5000) throw runaway();
          keep(this.evalList(node.body));
          if (jumped() === 'break') break;
          if (this.flow) break;
        }
      }
    } finally { this.inq = inWas; if (loop) this.loops--; }
    text = out.join('\n');
    if (to) { this.write(to.path, text ? text + '\n' : '', to.add, 'bash'); return ''; }
    return text;
  };
  /* A pattern in a case: * and ? are wildcards, [abc] is any one of those letters, and anything in quotes is taken as it stands. */
  P.caseRe = function (tok) {
    var self = this, src = '';
    tok.w.forEach(function (p) {
      var s = p.q === 2 ? p.s : self.vars(p.s, false);
      if (p.q !== 0) { src += rx(s); return; }
      src += s.replace(/\[!?[^\]]*\]|[\s\S]/g, function (c) { return c === '*' ? '[\\s\\S]*' : c === '?' ? '[\\s\\S]' : c.length > 1 ? '[' + (c.charAt(1) === '!' ? '^' : '') + c.slice(c.charAt(1) === '!' ? 2 : 1, -1).replace(/[\\\]^]/g, '\\$&') + ']' : rx(c); });
    });
    return new RegExp('^' + src + '$');
  };
  /* Calling a function: its arguments become $1, $2 and so on while it runs, and what it changes in the shell stays changed. */
  P.callFn = function (name, args, stdin, res) {
    var self = this, was = { args: this.args, pos: {}, locals: this.locals, inq: this.inq, loops: this.loops }, out;
    if (++this.fdepth > 40) { this.fdepth--; throw new Fail('bash: ' + name + ': the function keeps calling itself and was stopped'); }
    keys(this.env).forEach(function (k) { if (/^[1-9]\d*$/.test(k)) { was.pos[k] = self.env[k]; delete self.env[k]; } });
    args.forEach(function (a, k) { self.env[k + 1] = a; });
    this.args = args; this.locals = {}; this.loops = 0;
    if (stdin !== null && stdin !== undefined) this.inq = lines(stdin);
    try {
      out = this.evalList(this.funcs[name]);
      if (this.flow && this.flow.t === 'return') { this.status = this.flow.code; this.flow = null; }
    } finally {
      this.fdepth--;
      keys(this.locals).forEach(function (k) { if (self.locals[k] === undefined) delete self.env[k]; else self.env[k] = self.locals[k]; });   // a local name gets its old value back
      keys(this.env).forEach(function (k) { if (/^[1-9]\d*$/.test(k)) delete self.env[k]; });
      keys(was.pos).forEach(function (k) { self.env[k] = was.pos[k]; });
      this.args = was.args; this.locals = was.locals; this.inq = was.inq; this.loops = was.loops;
    }
    res.code = this.status;
    return out ? out + '\n' : '';
  };
  P.pipeline = function (cmds) {
    var stdin = null, screen = [], i, r = { code: 0 }, bad = 0;
    for (i = 0; i < cmds.length; i++) {
      if (!cmds[i].length) { this.status = 2; this.err = 'bash: syntax error near unexpected token `|\''; return this.err; }
      r = this.simple(cmds[i], stdin, i < cmds.length - 1);
      if (this.pend.length) { (this.errSink || screen).push(this.pend.join('\n')); this.pend = []; }
      if (r.err) (this.errSink || screen).push(r.err);
      if (r.code !== 0 && !bad) bad = r.code;
      stdin = r.out;
    }
    if (stdin) screen.push(stdin.replace(/\n$/, ''));
    this.status = this.opts.pipefail && bad ? bad : r.code;                // set -o pipefail: a failure anywhere along the pipe counts
    return screen.join('\n');
  };
  P.simple = function (tokens, stdin, piped) {
    var self = this, words = [], redirs = [], i, t, argv = [], res = { out: '', err: [], code: 0, piped: piped }, m, errText, ran = false, blocked = false, doc = null, bg = false, set = [];
    this.subCode = null;
    try {
      for (i = 0; i < tokens.length; i++) {
        t = tokens[i];
        if (!t.op) { words.push(t); continue; }
        if (t.op === '2>&1') { redirs.push({ op: t.op }); continue; }
        if (t.op === '>&2' || t.op === '1>&2') { redirs.push({ op: '>&2' }); continue; }      // what it prints goes to the error stream, as a script's warnings should
        if (t.op === '&') { if (i !== tokens.length - 1) throw new Fail('bash: on this practice machine an & goes at the very end of the line'); bg = true; continue; }
        if (t.op === '<<') { doc = t; i++; continue; }
        if (!tokens[i + 1] || tokens[i + 1].op) throw new Fail('bash: syntax error near unexpected token `newline\'', 2);
        redirs.push({ op: t.op, to: this.word(tokens[++i])[0] });
      }
      while (words.length && this.arrayAssign(words)) { }                                   // name=(a b c), name+=(d), name[2]=e
      if (!words.length) { m = this.subCode !== null ? this.subCode : 0; this.status = m; return { out: '', err: '', code: m }; }
      words.forEach(function (w) { if (w.w[0].q === 0 && /^[A-Za-z_]\w*=/.test(w.w[0].s)) w.whole = true; argv = argv.concat(self.word(w)); });   // a value being stored is never split
      while (argv.length && words[0].w[0].q === 0 && (m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(argv[0]))) { this.env[m[1]] = m[2]; set.push(argv[0]); argv.shift(); words.shift(); if (!words.length) break; }
      if (argv.length && words.length && plain(words[0]) !== null && has(this.alias, argv[0])) {      // an alias stands for the start of a command
        t = lex(this.alias[argv[0]]);
        if (t.some(function (x) { return x.op; })) throw new Fail('bash: on this practice machine an alias stands for one command and its options, with no pipes or redirects');
        m = []; t.forEach(function (x) { m = m.concat(self.word(x)); }); argv = m.concat(argv.slice(1));
      }
      if (this.opts.x) this.pend.push('+ ' + (argv.length ? argv : set).join(' '));
      if (bg && argv.length) { this.pend.push(this.background(argv)); argv = []; }      // the job's number and process ID go to the screen, never down a pipe
      redirs.forEach(function (r) { if (r.op === '<') stdin = self.read(r.to, 'bash'); else if (r.op === '>&2') res.piped = true; else if (r.op !== '2>&1') { self.writable(r.to, 'bash'); if (r.op !== '2>' && r.op !== '2>>') res.piped = true; if (r.op !== '>' && r.op !== '>>') res.errTo = true; } });
      if (doc) stdin = doc.raw ? (doc.doc || '') : self.vars((doc.doc || '').replace(/\\\$/g, DOLLAR)).split(DOLLAR).join('$');
      ran = true;
      if (argv.length) res.out = this.run(argv, stdin, res) || '';
      else if (this.subCode !== null) res.code = this.subCode;                 // x=$(cmd): the assignment fails if the command did
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
      if (e.msg) res.err.push(e.msg);
      res.code = e.code; res.out = res.out || ''; blocked = !ran;
      if (e.stop && this.inScript) this.flow = { t: 'stop', code: 1 };      // ${name:?message}: a script goes no further without it
    }
    errText = res.err.join('\n');
    if (!blocked && redirs.some(function (r) { return r.op === '>&2'; })) { m = res.out.replace(/\n$/, ''); if (m !== '') errText = (errText ? errText + '\n' : '') + m; res.out = ''; }
    // a redirect is done by your own shell, which is why sudo in front of the command doesn't help it
    if (!blocked && redirs.some(function (r) { return r.op === '2>&1'; })) { res.out = (errText ? errText + '\n' : '') + res.out; errText = ''; }
    if (!blocked) redirs.forEach(function (r) {
      try {
        if (r.op === '2>&1' || r.op === '>&2') return;
        else if (r.op === '>' || r.op === '>>') { self.write(r.to, res.out, r.op === '>>', 'bash'); res.out = ''; }
        else if (r.op === '2>' || r.op === '2>>') { self.write(r.to, errText ? errText + '\n' : '', r.op === '2>>', 'bash'); errText = ''; }
        else if (r.op === '&>') { self.write(r.to, (errText ? errText + '\n' : '') + res.out, false, 'bash'); res.out = ''; errText = ''; }
      } catch (e) { if (!(e instanceof Fail)) throw e; errText = (errText ? errText + '\n' : '') + e.msg; }
    });
    if (errText && !(res.info && !res.code)) this.err = errText;     // a tool that reports its progress on stderr (gpg) hasn't failed
    return { out: res.out, err: errText, code: res.code };
  };
  /* Storing into an array, at the start of a command. Takes the words it uses off the front, and says whether it found one. */
  P.arrayAssign = function (words) {
    var self = this, p0 = words[0].w[0], m, end = -1, k, last, toks, elems = [], a, idx, tok;
    if (!p0 || p0.q !== 0) return false;
    if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]=/.exec(p0.s))) {                                // name[i]=value
      idx = this.arith(m[2]);
      tok = { w: words[0].w.map(function (p, j) { return { s: j === 0 ? p.s.slice(m[0].length) : p.s, q: p.q }; }) }; tok.whole = true;
      a = has(this.arrays, m[1]) ? this.arrays[m[1]] : has(this.env, m[1]) ? [this.env[m[1]]] : [];
      if (idx < 0) idx += a.length;
      if (idx < 0) throw new Fail('bash: ' + m[1] + '[' + m[2] + ']: bad array subscript');
      a[idx] = this.word(tok).join(' '); this.arrays[m[1]] = a; delete this.env[m[1]];
      words.shift(); return true;
    }
    if (!(m = /^([A-Za-z_]\w*)(\+?)=\(/.exec(p0.s))) return false;
    for (k = 0; k < words.length; k++) { last = words[k].w[words[k].w.length - 1]; if (last.q === 0 && /\)$/.test(last.s) && !(k === 0 && words[0].w.length === 1 && last.s === m[0])) { end = k; break; } }
    if (end < 0) throw new Fail('bash: the list for ' + m[1] + ' is opened with ( and never closed with ). On this practice machine, keep it on one line', 2);
    toks = words.slice(0, end + 1).map(function (w) { return { w: w.w.map(function (p) { return { s: p.s, q: p.q }; }) }; });
    toks[0].w[0].s = toks[0].w[0].s.slice(m[0].length);
    last = toks[end].w[toks[end].w.length - 1]; last.s = last.s.slice(0, -1);
    toks.forEach(function (t) { t.w = t.w.filter(function (p) { return p.s !== '' || p.q !== 0; }); if (t.w.length) elems = elems.concat(self.word(t)); });
    a = m[2] ? this.items(m[1]) : [];
    this.arrays[m[1]] = a.concat(elems); delete this.env[m[1]];
    words.splice(0, end + 1);
    return true;
  };
  P.run = function (argv, stdin, res) {
    var name = argv[0], args = argv.slice(1), was = this.su, fn;
    if (name === 'sudo') {
      if (!args.length) throw new Fail('usage: sudo command');
      this.su = true;
      try { return this.run(args, stdin, res); } finally { this.su = was; }
    }
    if (name.indexOf('/') >= 0) { if (this.abs(name).indexOf('/usr/bin/') !== 0) return this.script(name, args, true, res); name = this.abs(name).slice(9); }
    if (name === 'bash' || name === 'sh') {
      fn = {}; while (args.length && /^-[xeu]+$/.test(args[0])) { args[0].slice(1).split('').forEach(function (c) { fn[c] = true; }); args = args.slice(1); }
      if (!args.length) throw new Fail(name + ': give it the name of a script to run');
      return this.script(args[0], args.slice(1), false, res, fn);
    }
    if (name === 'sim' && !this.setupMode) throw new Fail('sim: command not found', 127);
    if (has(this.funcs, name)) return this.callFn(name, args, stdin, res);
    fn = CMDS[name];
    if (!fn && (was = this.onPath(name))) return this.script(was, args, true, res);
    if (OPTIONAL[name] && !this.pkgs[OPTIONAL[name]]) throw new Fail("Command '" + name + "' not found, but can be installed with:\nsudo apt install " + OPTIONAL[name], 127);
    if (!fn) throw new Fail(name + ': command not found', 127);
    if (args[0] === '--help' && MAN[name]) return MAN[name] + '\n';
    return fn.call(this, args, stdin, res, name);
  };
  P.onPath = function (name) {                           // a script of your own, found by looking through the folders in PATH
    var dirs = String(this.env.PATH || '').split(':'), i, p, n;
    for (i = 0; i < dirs.length; i++) {
      if (!dirs[i] || dirs[i] === '/usr/bin' || dirs[i] === '/bin') continue;
      p = dirs[i].replace(/\/$/, '') + '/' + name; n = this.node(p);
      if (n && n.t === 'f' && (n.mode & 73)) return p;
    }
    return null;
  };
  P.background = function (argv) {                       // command & : it's set going, and the prompt comes straight back
    var id = this.jobs.length ? this.jobs[this.jobs.length - 1].id + 1 : 1, pid = 2294 + id * 7, hup = argv[0] !== 'nohup', cmd = (hup ? argv : argv.slice(1)).join(' ');     // the same job gets the same process ID whatever else has gone on
    if (!cmd) throw new Fail('nohup: missing operand');
    while (this.procs.some(function (p) { return p.pid === pid; })) pid++;
    this.jobs.push({ id: id, pid: pid, cmd: cmd, hup: hup });
    this.procs.push({ pid: pid, user: this.su ? 'root' : USER, cpu: 0.0, mem: 0.1, cmd: cmd, job: id });
    if (!hup) { this.write('nohup.out', '', true, 'nohup'); return '[' + id + '] ' + pid + "\nnohup: ignoring input and appending output to 'nohup.out'"; }
    return '[' + id + '] ' + pid;
  };
  P.script = function (path, args, direct, res, flags) {      // a script runs in a shell of its own: it sees exported variables, and what it changes stays behind
    var self = this, n = this.get(path, 'bash'), out = [], was, code = null, errs = [];
    if (n.t === 'd') throw new Fail('bash: ' + path + ': Is a directory', 126);
    if (direct && !(n.mode & 73)) throw new Fail('bash: ' + path + ': Permission denied', 126);
    if (!this.can(n, 'r')) throw new Fail('bash: ' + path + ': Permission denied', 126);
    if (++this.depth > 6) { this.depth--; throw new Fail('bash: scripts are calling each other too deeply'); }
    was = { env: this.env, exported: this.exported, cwd: this.cwd, args: this.args, inScript: this.inScript, loops: this.loops, inq: this.inq, funcs: this.funcs, alias: this.alias, opts: this.opts, cond: this.cond, locals: this.locals, arrays: this.arrays, traps: this.traps, optpos: this.optpos };
    this.env = {}; this.exported = {}; this.funcs = {}; this.alias = {}; this.opts = flags || {}; this.cond = 0; this.locals = null; this.arrays = {}; this.traps = {}; this.optpos = 1;
    keys(was.exported).forEach(function (k) { self.exported[k] = 1; if (has(was.env, k)) self.env[k] = was.env[k]; });
    this.env[0] = path; this.env.OPTIND = '1'; args.forEach(function (a, k) { self.env[k + 1] = a; });
    this.args = args; this.inScript = true; this.loops = 0; this.inq = null;
    was.sink = this.errSink; if (res && (res.piped || res.errTo)) this.errSink = errs;      // sent somewhere else: its errors are kept apart from what it prints
    try {
      chunks(lines(n.data)).some(function (c) {
        var o = self.exec(c.join('\n')); self.hist.pop(); if (o !== '') out.push(o);
        if (self.flow) { code = self.flow.code === undefined ? self.status : self.flow.code; self.flow = null; return true; }
        return false;
      });
      if (code === null) code = this.status;
      if (this.traps.EXIT !== undefined) {               // trap '…' EXIT: runs as the script finishes, however it finishes
        var last = this.traps.EXIT, o2; delete this.traps.EXIT;
        this.status = code; o2 = this.exec(last); this.hist.pop(); if (o2 !== '') out.push(o2);
        if (this.flow && this.flow.t === 'exit') code = this.flow.code;
        this.flow = null;
      }
    } finally {
      this.errSink = was.sink; this.depth--; this.env = was.env; this.exported = was.exported; this.cwd = was.cwd; this.args = was.args; this.inScript = was.inScript; this.loops = was.loops; this.inq = was.inq; this.funcs = was.funcs; this.alias = was.alias; this.opts = was.opts; this.cond = was.cond; this.locals = was.locals; this.arrays = was.arrays; this.traps = was.traps; this.optpos = was.optpos; }
    if (res) { res.code = code; if (errs.length) res.err = res.err.concat(errs); }
    return out.length ? out.join('\n') + '\n' : '';
  };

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
  /* Would the firewall let a caller at this address reach this port? Rules that name the caller are looked at before those that don't. */
  P.letsIn = function (port, from) {
    var rules = this.fw.rules, i, r, hit = null;
    if (!this.fw.on) return true;
    for (i = 0; i < rules.length && !hit; i++) { r = rules[i]; if (r.from && inNet(from, r.from) && (r.port === 'Anywhere' || r.port === port)) hit = r; }
    for (i = 0; i < rules.length && !hit; i++) { r = rules[i]; if (!r.from && r.port === port) hit = r; }
    return hit ? hit.act === 'ALLOW' : false;             // nothing said about it: incoming is refused, which is ufw's default
  };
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
    return out.sort(function (a, b) { return a.port - b.port; });
  };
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
  /* ── accounts, and the other machine that ssh reaches ── */
  var nextId = function (a) { var top = 1000; keys(a.u).forEach(function (k) { if (a.u[k].uid >= 1000 && a.u[k].uid < 60000) top = Math.max(top, a.u[k].uid); }); keys(a.g).forEach(function (k) { if (a.g[k].gid >= 1000 && a.g[k].gid < 60000) top = Math.max(top, a.g[k].gid); }); return top + 1; };
  P.acct = function () {                                 // the accounts and groups listed in /etc
    var u = {}, g = {}, pw = this.node('/etc/passwd'), gr = this.node('/etc/group');
    lines(pw ? pw.data : '').forEach(function (l) { var p = l.split(':'); if (p.length >= 7) u[p[0]] = { uid: +p[2], gid: +p[3], home: p[5], shell: p[6] }; });
    lines(gr ? gr.data : '').forEach(function (l) { var p = l.split(':'); if (p.length >= 4) g[p[0]] = { gid: +p[2], who: p[3] ? p[3].split(',') : [] }; });
    return { u: u, g: g };
  };
  P.member = function (group, user, add) {
    var n = this.node('/etc/group');
    n.data = unlines(lines(n.data).map(function (l) { var p = l.split(':'), who; if (p[0] !== group || p.length < 4) return l; who = (p[3] ? p[3].split(',') : []).filter(function (w) { return w !== user; }); if (add) who.push(user); p[3] = who.join(','); return p.join(':'); }));
  };
  P.remote = function (target, cmd, first) {             // the machine an ssh command is aimed at, once it can be reached and lets you in
    var at, user, host, r, h, state, dir = this.node('~/.ssh'), bad = null;
    if (!target) throw new Fail('usage: ' + cmd + ' user@host');
    at = target.indexOf('@'); user = at < 0 ? USER : target.slice(0, at); host = at < 0 ? target : target.slice(at + 1);
    var cfg = this.sshConfig(host), idf = null;            // a name from ~/.ssh/config stands for its HostName, User and key
    if (cfg) { if (cfg.hostname) host = cfg.hostname; if (at < 0 && cfg.user) user = cfg.user; if (cfg.identityfile) idf = cfg.identityfile; }
    r = this.resolve(host);
    if (r.fail) throw new Fail('ssh: Could not resolve hostname ' + host + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'), 255);
    state = this.reach(r.ip);
    if (state === 'nonet') throw new Fail('ssh: connect to host ' + host + ' port 22: Network is unreachable', 255);
    if (state !== 'ok') throw new Fail('ssh: connect to host ' + host + ' port 22: Connection timed out', 255);
    h = this.hostByIp(r.ip);
    if (!h || !h.ssh) throw new Fail('ssh: connect to host ' + host + ' port 22: Connection refused', 255);
    if (first) return { h: h, user: user, host: host, cfg: cfg };
    if (idf && !this.node(idf)) throw new Fail('no such identity: ' + this.abs(idf) + ': No such file or directory\n' + user + '@' + host + ': Permission denied (publickey).', 255);
    if (dir) keys(dir.kids).forEach(function (k) { if (!bad && /^id_/.test(k) && !/\.pub$/.test(k) && (dir.kids[k].mode & 63)) bad = k; });
    if (bad) throw new Fail("WARNING: UNPROTECTED PRIVATE KEY FILE!\nPermissions 0" + (dir.kids[bad].mode & 511).toString(8) + " for '" + HOME + '/.ssh/' + bad + "' are too open.\nThis private key will be ignored.\n" + user + '@' + host + ': Permission denied (publickey).', 255);
    if (!(h.keys && h.keys[user]) || !dir || !keys(dir.kids).some(function (k) { return /^id_/.test(k) && !/\.pub$/.test(k); })) throw new Fail(user + '@' + host + ': Permission denied (publickey).', 255);
    return { h: h, user: user, host: host, cfg: cfg };
  };
  var needRoot = function (sim, msg) { if (!sim.su) throw new Fail(msg); };

  /* ── the commands ── */
  /* Each group of commands is added to this table by its own file. A command is handed its arguments, what was piped in, and a place to leave an exit code. */
  var CMDS = {};
  /* ── commands: files and folders ── */
  Object.assign(CMDS, {
    pwd: function () { return this.cwd + '\n'; },
    cd: function (args) {
      var to = args[0] === undefined ? HOME : args[0] === '-' ? (this.env.OLDPWD || this.cwd) : args[0], n = this.get(to, 'bash: cd');
      if (n.t !== 'd') throw new Fail('bash: cd: ' + to + ': Not a directory');
      if (!this.can(n, 'x')) throw new Fail('bash: cd: ' + to + ': Permission denied');
      this.env.OLDPWD = this.cwd; this.cwd = this.abs(to); this.env.PWD = this.cwd; return '';
    },
    ls: function (args, stdin, res) {
      var self = this, o = parse(args, 'ls', 'laARh1drSFtp', '', { '--all': 'a', '--recursive': 'R', '--human-readable': 'h', '--reverse': 'r' }), f = o.f, targets = o.rest.length ? o.rest : ['.'], out = [], files = [], dirs = [];
      var mark = function (name, n) { return !res.piped && !f['1'] && !f.l && n.t === 'd' ? name + '/' : name; };
      // columns are as wide as their widest entry, as on a real machine
      var longAll = function (pairs) {
        var size = function (n) { return String(f.h ? human(sizeOf(n)) : sizeOf(n)); }, w = [0, 0, 0], kind = function (n) { return n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-'; };
        pairs.forEach(function (x) { w[0] = Math.max(w[0], x[1].own.length); w[1] = Math.max(w[1], x[1].grp.length); w[2] = Math.max(w[2], size(x[1]).length); });
        return pairs.map(function (x) { var n = x[1]; return kind(n) + rwx(n.mode) + ' ' + (n.t === 'd' ? 2 : 1) + ' ' + padR(n.own, w[0]) + ' ' + padR(n.grp, w[1]) + ' ' + pad(size(n), w[2]) + ' ' + when(n) + ' ' + x[0] + (n.t === 'l' ? ' -> ' + n.to : ''); });
      };
      var order = function (names, kids) { names = names.slice().sort(function (a, b) { var x = a.replace(/^\./, '').toLowerCase(), y = b.replace(/^\./, '').toLowerCase(); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; }); if (f.S) names.sort(function (a, b) { return sizeOf(kids[b]) - sizeOf(kids[a]); }); if (f.t) names.sort(function (a, b) { return ageOf(kids[a]) - ageOf(kids[b]); }); if (f.r) names.reverse(); return names; };
      var list = function (d, path) {
        var names = order(keys(d.kids).filter(function (k) { return f.a || f.A || k.charAt(0) !== '.'; }), d.kids), rows;
        if (!self.can(d, 'r')) throw new Fail("ls: cannot open directory '" + path + "': Permission denied");
        if (f.l) return ['total ' + names.length * 4].concat(longAll((f.a ? [['.', d], ['..', d]] : []).concat(names.map(function (k) { return [k, d.kids[k]]; }))));
        rows = (f.a ? ['.', '..'] : []).concat(names.map(function (k) { return mark(k, d.kids[k]); }));
        return res.piped || f['1'] ? rows : cols(rows);
      };
      // ls -l on a link shows the link itself, not what it points at
      targets.forEach(function (t) { try { var n = self.get(t, 'ls', "cannot access '" + t + "'", (f.l || f.d) && !/\/$/.test(t)); (n.t === 'd' && !f.d ? dirs : files).push([t, n]); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; } });
      if (files.length) out = out.concat(f.l ? longAll(files) : res.piped || f['1'] ? files.map(function (x) { return x[0]; }) : cols(files.map(function (x) { return mark(x[0], x[1]); })));
      dirs.forEach(function (x, i) {
        var walk = function (path, d, first) {
          if (!first || files.length || dirs.length > 1 || f.R) { if (out.length) out.push(''); out.push(path + ':'); }
          out = out.concat(list(d, path));
          if (f.R) order(keys(d.kids).filter(function (k) { return d.kids[k].t === 'd' && (f.a || k.charAt(0) !== '.'); }), d.kids).forEach(function (k) { walk(path.replace(/\/$/, '') + '/' + k, d.kids[k], false); });
        };
        try { walk(x[0], x[1], i === 0 && !files.length); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; }
      });
      return unlines(out);
    },
    ll: function (args, stdin, res) { return CMDS.ls.call(this, ['-l'].concat(args), stdin, res); },
    cat: function (args, stdin, res) {
      var self = this, o = parse(args, 'cat', 'n'), text = '';
      if (!o.rest.length) text = this.input([], stdin, 'cat');
      o.rest.forEach(function (p) { try { text += self.read(p, 'cat'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; } });
      return o.f.n ? unlines(lines(text).map(function (l, i) { return pad(i + 1, 6) + '  ' + l; })) : text;
    },
    less: function (args, stdin, res) { return CMDS.cat.call(this, args.filter(function (a) { return a.charAt(0) !== '-'; }), stdin, res); },
    more: function (args, stdin, res) { return CMDS.cat.call(this, args, stdin, res); },
    echo: function (args) {
      var n = false, e = false, text;
      while (args.length && /^-[neE]+$/.test(args[0])) { if (args[0].indexOf('n') > 0) n = true; if (args[0].indexOf('e') > 0) e = true; args = args.slice(1); }
      text = args.join(' ');
      if (e) text = text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
      return text + (n ? '' : '\n');
    },
    printf: function (args) {
      if (!args.length) throw new Fail('printf: usage: printf format [arguments]');
      var fmt = args[0].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\'), rest = args.slice(1), out = '', used;
      do { used = false; out += fmt.replace(/%[sd]/g, function () { used = true; return rest.length ? rest.shift() : ''; }).replace(/%%/g, '%'); } while (rest.length && used);
      return out;
    },
    mkdir: function (args, stdin, res) {
      var self = this, o = parse(args, 'mkdir', 'pv', '', { '--parents': 'p' });
      if (!o.rest.length) throw new Fail('mkdir: missing operand');
      o.rest.forEach(function (p) {
        try {
          var parts = self.abs(p).split('/').filter(Boolean), n = self.root, i, made;
          for (i = 0; i < parts.length; i++) {
            if (n.t !== 'd') throw new Fail("mkdir: cannot create directory '" + p + "': Not a directory");
            if (has(n.kids, parts[i])) { if (i === parts.length - 1 && !o.f.p) throw new Fail("mkdir: cannot create directory '" + p + "': File exists"); n = n.kids[parts[i]]; continue; }
            if (i < parts.length - 1 && !o.f.p) throw new Fail("mkdir: cannot create directory '" + p + "': No such file or directory");
            if (!self.can(n, 'w')) throw new Fail("mkdir: cannot create directory '" + p + "': Permission denied");
            made = D({}, 493, self.su ? 'root' : USER); made.mt = NOW; n.kids[parts[i]] = made; n = made;
          }
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    touch: function (args, stdin, res) {
      var self = this;
      if (!args.length) throw new Fail('touch: missing file operand');
      args.forEach(function (p) { try { var n = self.node(p); if (n) { n.mt = NOW; delete n.age; } else self.write(p, '', false, 'touch: cannot touch'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg.replace(/^touch: cannot touch: (.*?): /, "touch: cannot touch '$1': ")); res.code = 1; } });
      return '';
    },
    rmdir: function (args) {
      var self = this;
      if (!args.length) throw new Fail('rmdir: missing operand');
      args.forEach(function (p) {
        var n = self.get(p, 'rmdir', "failed to remove '" + p + "'"), at = self.parent(p), d = self.node(at.dir);
        if (n.t !== 'd') throw new Fail("rmdir: failed to remove '" + p + "': Not a directory");
        if (keys(n.kids).length) throw new Fail("rmdir: failed to remove '" + p + "': Directory not empty");
        if (!self.can(d, 'w')) throw new Fail("rmdir: failed to remove '" + p + "': Permission denied");
        delete d.kids[at.name];
      });
      return '';
    },
    rm: function (args, stdin, res) {
      var self = this, o = parse(args, 'rm', 'rRfiv', '', { '--recursive': 'r', '--force': 'f' }), rec = o.f.r || o.f.R;
      if (!o.rest.length) { if (o.f.f) return ''; throw new Fail('rm: missing operand'); }
      o.rest.forEach(function (p) {
        try {
          var a = self.abs(p), n = self.node(p, true), at = self.parent(p), d = self.node(at.dir);   // on a link, rm removes the link and leaves what it points at
          if (a === '/' || a === '/home' || a === '/etc' || a === '/usr' || a === '/var' || a === HOME) throw new Fail("rm: this practice machine won’t delete '" + p + "'. On a real one, that command could destroy everything, with no way back.");
          if (!n) { if (o.f.f) return; throw new Fail("rm: cannot remove '" + p + "': No such file or directory"); }
          if (n.t === 'd' && !rec) throw new Fail("rm: cannot remove '" + p + "': Is a directory");
          if (!self.can(d, 'w')) throw new Fail("rm: cannot remove '" + p + "': Permission denied");
          delete d.kids[at.name];
          if (self.cwd === a || self.cwd.indexOf(a + '/') === 0) { self.cwd = at.dir; self.env.PWD = self.cwd; }
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    cp: function (args, stdin, res, name) {
      var self = this, move = name === 'mv', o = parse(args, name, move ? 'fiv' : 'rRfivap', '', { '--recursive': 'r', '--preserve': 'p' }), rec = o.f.r || o.f.R || o.f.a || move, dst, dn, srcs;
      if (o.rest.length < 2) throw new Fail(name + ': missing ' + (o.rest.length ? "destination file operand after '" + o.rest[0] + "'" : 'file operand'));
      dst = o.rest[o.rest.length - 1]; srcs = o.rest.slice(0, -1); dn = this.node(dst);
      if (srcs.length > 1 && (!dn || dn.t !== 'd')) throw new Fail(name + ": target '" + dst + "' is not a directory");
      // -p and -a keep each file's time, and its owner too when root copies it
      var clone = function (n) { var c = n.t === 'd' ? D({}, n.mode, self.su ? 'root' : USER) : n.t === 'l' ? LN(n.to, self.su ? 'root' : USER) : F(n.data, n.mode, self.su ? 'root' : USER); c.mt = NOW; if (o.f.p || o.f.a) { c.mt = n.mt; if (n.age !== undefined) c.age = n.age; if (self.su) c.own = n.own; } if (n.size !== undefined) c.size = n.size; if (n.t === 'd') keys(n.kids).forEach(function (k) { c.kids[k] = clone(n.kids[k]); }); return c; };
      srcs.forEach(function (src) {
        try {
          var verb = move ? 'cannot move' : 'cannot stat', n = self.get(src, name, verb + " '" + src + "'", move), sat = self.parent(src), sdir = self.node(sat.dir), to, tat, tdir;
          if (n.t === 'd' && !rec) { res.err.push("cp: -r not specified; omitting directory '" + src + "'"); res.code = 1; return; }
          if (n.t === 'f' && !move && !self.can(n, 'r')) throw new Fail("cp: cannot open '" + src + "' for reading: Permission denied");
          to = dn && dn.t === 'd' ? self.abs(dst) + '/' + sat.name : self.abs(dst); tat = self.parent(to); tdir = self.node(tat.dir);
          if (!tdir || tdir.t !== 'd') throw new Fail(name + ": cannot " + (move ? 'move' : 'create regular file') + " '" + dst + "': No such file or directory");
          if (to === self.abs(src)) throw new Fail(name + ": '" + src + "' and '" + dst + "' are the same file");
          if (n.t === 'd' && (to + '/').indexOf(self.abs(src) + '/') === 0) throw new Fail(name + ": cannot " + (move ? 'move' : 'copy') + " a directory, '" + src + "', into itself, '" + dst + "'");
          if (!self.can(tdir, 'w') || (move && !self.can(sdir, 'w'))) throw new Fail(name + ": cannot " + (move ? "move '" + src + "' to '" + dst + "'" : "create regular file '" + dst + "'") + ': Permission denied');
          if (move) { tdir.kids[tat.name] = n; delete sdir.kids[sat.name]; }
          else tdir.kids[tat.name] = clone(n);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
  });

  /* ── commands: reading and reshaping text ── */
  Object.assign(CMDS, {
    head: function (args, stdin, res, name) {
      var n = 10, files = [], i, a, tail = name === 'tail', all, from = false, but = false;
      for (i = 0; i < args.length; i++) {
        a = args[i];
        if (/^-\d+$/.test(a)) n = +a.slice(1);
        // tail -n +3 starts at line 3; head -n -3 stops 3 lines short of the end
        else if (a === '-n') { a = String(args[++i]); n = parseInt(a, 10); if (isNaN(n)) throw new Fail(name + ': -n needs a number after it'); from = tail && a.charAt(0) === '+'; but = !tail && a.charAt(0) === '-'; n = Math.abs(n); }
        else if (tail && /^\+\d+$/.test(a)) { n = +a.slice(1); from = true; }
        else if (/^-n\d+$/.test(a)) n = +a.slice(2);
        else if (a === '-f') throw new Fail('tail: following a file with -f isn’t available on this practice machine');
        else if (a.charAt(0) === '-' && a.length > 1) throw new Fail(name + ": invalid option -- '" + a.charAt(1) + "'", 2);
        else files.push(a);
      }
      all = lines(this.input(files, stdin, name));
      return unlines(from ? all.slice(Math.max(0, n - 1)) : but ? all.slice(0, Math.max(0, all.length - n)) : tail ? all.slice(Math.max(0, all.length - n)) : all.slice(0, n));
    },
    wc: function (args, stdin) {
      var self = this, o = parse(args, 'wc', 'lwcm'), f = o.f, any = f.l || f.w || f.c || f.m, rows = [], tot = [0, 0, 0];
      var count = function (text, label) { var c = [lines(text).length, text.split(/\s+/).filter(Boolean).length, utf8(text).length], show = []; tot = tot.map(function (t, i) { return t + c[i]; }); return c; };
      var fmt = function (c, label) { var show = []; if (!any || f.l) show.push(c[0]); if (!any || f.w) show.push(c[1]); if (!any || f.c || f.m) show.push(c[2]); return (show.length > 1 ? show.map(function (x) { return pad(x, 3); }).join(' ') : String(show[0])) + (label ? ' ' + label : ''); };
      if (!o.rest.length) return fmt(count(this.input([], stdin, 'wc'), '')) + '\n';
      o.rest.forEach(function (p) { rows.push(fmt(count(self.read(p, 'wc')), p)); });
      if (o.rest.length > 1) rows.push(fmt(tot, 'total'));
      return unlines(rows);
    },
    grep: function (args, stdin, res) {
      var self = this, o = parse(args, 'grep', 'ivcnrRlEowqFxh', 'ef', { '--ignore-case': 'i', '--invert-match': 'v', '--count': 'c', '--line-number': 'n', '--recursive': 'r' }), f = o.f, pat = f.f !== undefined ? null : f.e !== undefined ? f.e : o.rest.shift(), files = o.rest, re, out = [], hit = false, targets = [], rec = f.r || f.R;
      if (pat === undefined) throw new Fail('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
      var es = []; args.forEach(function (x, q) { if (x === '-e' && q + 1 < args.length) es.push(args[q + 1]); });
      if (es.length > 1 && pat !== null) { pat = es.map(function (l) { return f.F ? rx(l) : basic(l, f.E); }).join('|'); f.E = true; f.F = false; }      // -e more than once: a line matches if any of them does
      if (pat === null) { pat = lines(this.read(f.f, 'grep')).filter(function (l) { return l !== ''; }).map(function (l) { return f.F ? rx(l) : basic(l, f.E); }).join('|') || '$^'; f.E = true; f.F = false; }      // -f: one pattern on each line of a file
      try { re = new RegExp(f.x ? '^(?:' + (f.F ? rx(pat) : basic(pat, f.E)) + ')$' : f.F ? rx(pat) : f.w ? '\\b(?:' + basic(pat, f.E) + ')\\b' : basic(pat, f.E), f.i ? 'i' : ''); } catch (e) { throw new Fail('grep: that pattern isn’t valid: ' + pat, 2); }
      var each = function (text, label) {
        var n = 0, m;
        lines(text).forEach(function (l, i) {
          var ok = re.test(l) !== !!f.v; if (!ok) return; n++; hit = true;
          if (f.c || f.l || f.q) return;
          if (f.o && !f.v) { m = l.match(new RegExp(re.source, 'g' + (f.i ? 'i' : ''))) || []; m.forEach(function (x) { out.push((label ? label + ':' : '') + (f.n ? (i + 1) + ':' : '') + x); }); return; }
          out.push((label ? label + ':' : '') + (f.n ? (i + 1) + ':' : '') + l);
        });
        if (f.c) out.push((label ? label + ':' : '') + n); else if (f.l && n) out.push(label || '(standard input)');
      };
      if (rec) {
        (files.length ? files : [null]).forEach(function (start) {
          (function walk(path, shown) { var n = self.get(path, 'grep', shown || path); if (n.t === 'd') keys(n.kids).forEach(function (k) { walk(path.replace(/\/$/, '') + '/' + k, shown === null ? k : shown.replace(/\/$/, '') + '/' + k); }); else if (self.can(n, 'r')) targets.push([path, shown]); })(start === null ? '.' : start, start);
        });
        targets.forEach(function (t) { each(self.node(t[0]).data, t[1]); });
      } else if (!files.length) each(this.input([], stdin, 'grep'), '');
      else files.forEach(function (p) { try { var n = self.get(p, 'grep'); if (n.t === 'd') throw new Fail('grep: ' + p + ': Is a directory'); each(self.read(p, 'grep'), (files.length > 1 && !f.h) || f.l ? p : ''); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; } });
      if (!hit && !res.err.length) res.code = 1;
      return unlines(out);
    },
    sort: function (args, stdin) {
      var o = parse(args, 'sort', 'rnufh', 'kt', { '--reverse': 'r', '--numeric-sort': 'n', '--unique': 'u', '--human-numeric-sort': 'h' }), f = o.f, all = lines(this.input(o.rest, stdin, 'sort')), k = f.k ? parseInt(f.k, 10) - 1 : -1, sep = f.t;
      var size = function (x) { var m = /^\s*(-?[\d.]+)([kKMGT]?)/.exec(x); return m ? parseFloat(m[1]) * Math.pow(1024, ' KMGT'.indexOf((m[2] || ' ').toUpperCase())) : 0; };      // -h: 4.0K before 1.2M
      var key = function (l) { if (k < 0) return l; var p = sep ? l.split(sep) : l.trim().split(/\s+/); return p[k] === undefined ? '' : p[k]; };
      all = all.map(function (l, i) { return [l, i]; }).sort(function (a, b) {
        var x = key(a[0]), y = key(b[0]), d;
        if (f.h) { d = size(x) - size(y); if (d) return d; }
        else if (f.n) { d = (parseFloat(x) || 0) - (parseFloat(y) || 0); if (d) return d; }
        else { if (f.f) { x = x.toLowerCase(); y = y.toLowerCase(); } if (x < y) return -1; if (x > y) return 1; }
        return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1];
      }).map(function (p) { return p[0]; });
      if (f.r) all.reverse();
      if (f.u) all = all.filter(function (l, i) { return i === 0 || (k < 0 ? l !== all[i - 1] : key(l) !== key(all[i - 1])); });
      return unlines(all);
    },
    uniq: function (args, stdin) {
      var o = parse(args, 'uniq', 'cdui', '', { '--count': 'c' }), f = o.f, all = lines(this.input(o.rest, stdin, 'uniq')), groups = [], same = function (a, b) { return f.i ? a.toLowerCase() === b.toLowerCase() : a === b; };
      all.forEach(function (l) { var g = groups[groups.length - 1]; if (g && same(g[0], l)) g[1]++; else groups.push([l, 1]); });
      if (f.d) groups = groups.filter(function (g) { return g[1] > 1; });
      if (f.u) groups = groups.filter(function (g) { return g[1] === 1; });
      return unlines(groups.map(function (g) { return f.c ? pad(g[1], 7) + ' ' + g[0] : g[0]; }));
    },
    cut: function (args, stdin) {
      var o = parse(args, 'cut', 's', 'dfc'), f = o.f, list = f.f || f.c, sep = f.d === undefined ? '\t' : f.d, want = [];
      if (!list) throw new Fail('cut: you must specify a list of fields with -f, or characters with -c');
      list.split(',').forEach(function (r) { var m = /^(\d*)(-?)(\d*)$/.exec(r); if (!m || (!m[1] && !m[3])) throw new Fail("cut: invalid field value '" + r + "'"); want.push([m[1] ? +m[1] : 1, m[2] ? (m[3] ? +m[3] : 9999) : +m[1]]); });
      var pick = function (parts) { return parts.filter(function (x, i) { return want.some(function (w) { return i + 1 >= w[0] && i + 1 <= w[1]; }); }); };
      return unlines(lines(this.input(o.rest, stdin, 'cut')).map(function (l) { return f.c ? pick(l.split('')).join('') : l.indexOf(sep) < 0 ? l : pick(l.split(sep)).join(sep); }));
    },
    tr: function (args, stdin) {
      var o = parse(args, 'tr', 'ds'), a = o.rest[0], b = o.rest[1], text = this.input([], stdin, 'tr'), from, to, out = '', i, c, k, last = '';
      if (a === undefined) throw new Fail('tr: missing operand');
      from = trSet(a);
      if (o.f.d) { for (i = 0; i < text.length; i++) if (from.indexOf(text.charAt(i)) < 0) out += text.charAt(i); return out; }
      if (o.f.s && b === undefined) { for (i = 0; i < text.length; i++) { c = text.charAt(i); if (c === last && from.indexOf(c) >= 0) continue; out += c; last = c; } return out; }
      if (b === undefined) throw new Fail("tr: missing operand after '" + a + "'\nTwo sets are needed: what to change, and what to change it into.");
      to = trSet(b); while (to.length < from.length) to += to.charAt(to.length - 1);
      for (i = 0; i < text.length; i++) { c = text.charAt(i); k = from.lastIndexOf(c); c = k < 0 ? c : to.charAt(k); if (o.f.s && c === last && to.indexOf(c) >= 0) continue; out += c; last = c; }
      return out;
    },
    sed: function (args, stdin) {
      var bak = null; args = args.map(function (x) { var m = /^-i(\.\w+)$/.exec(x); if (m) { bak = m[1]; return '-i'; } return x; });       // sed -i.bak keeps the old file as name.bak
      var self = this, o = parse(args, 'sed', 'Eni', 'e'), prog = o.f.e !== undefined ? o.f.e : o.rest.shift(), m, d, parts, re, rep, flags, kind, s1, s2, endNum = null, a;
      var only = 'sed: this practice machine knows five sed commands: s/old/new/ to swap text, d to delete lines, p to print them, and a or i to add a line after or before them', addText = '';
      var sel = function (x) {
        var r;
        if (x === undefined) return null;
        if (x === '$') return function (n, l, last) { return last; };
        if (/^\d+$/.test(x)) return function (n) { return n === +x; };
        try { r = new RegExp(basic(x.slice(1, -1), o.f.E)); } catch (e) { throw new Fail('sed: that pattern isn’t valid: ' + x); }
        return function (n, l) { return r.test(l); };
      };
      if (prog === undefined) throw new Fail('sed: give it a command, such as s/old/new/');
      a = /^(\d+|\$|\/(?:[^\/\\]|\\.)*\/)?(?:,(\d+|\$|\/(?:[^\/\\]|\\.)*\/))?\s*([\s\S]*)$/.exec(prog.trim());
      s1 = sel(a[1]); s2 = sel(a[2]); if (a[2] !== undefined && /^\d+$/.test(a[2])) endNum = +a[2];
      kind = a[3].charAt(0);
      if (kind === 's') {
        d = a[3].charAt(1); parts = ['s'];
        (function () { var cur = '', i, ch; for (i = 2; i < a[3].length; i++) { ch = a[3].charAt(i); if (ch === '\\' && i + 1 < a[3].length) { cur += a[3].charAt(i + 1) === d ? d : ch + a[3].charAt(i + 1); i++; continue; } if (ch === d) { parts.push(cur); cur = ''; continue; } cur += ch; } parts.push(cur); })();      // a divider with a backslash before it is part of the text
        if (parts.length < 3) throw new Fail('sed: the substitute command has three dividers: s/old/new/');
        flags = parts[3] || '';
        try { re = new RegExp(basic(parts[1], o.f.E), (flags.indexOf('g') >= 0 ? 'g' : '') + (/[iI]/.test(flags) ? 'i' : '')); } catch (e) { throw new Fail('sed: that pattern isn’t valid: ' + parts[1]); }
        rep = parts[2].replace(/\$/g, '$$$$').replace(/&/g, '$$&').replace(/\\(\d)/g, '$$$1').replace(/\\n/g, '\n').replace(/\\t/g, '\t');      // GNU sed: \n in the new text is a new line
      } else if (kind === 'a' || kind === 'i') {          // a: add a line after each match; i: before it. GNU sed takes the text after a space, or after a\
        addText = /^\\/.test(a[3].slice(1)) ? a[3].slice(2).replace(/^\n/, '') : a[3].slice(1).replace(/^\s+/, '');      // a\  keeps the spaces after it; a with a space drops them
        if (!addText) throw new Fail('sed: expected \\ after `a\', `c\' or `i\'');
      } else if ((kind !== 'd' && kind !== 'p') || a[3].trim().length !== 1) throw new Fail(a[3] === '' ? 'sed: give it a command, such as s/old/new/' : only);
      if (o.f.i && !o.rest.length) throw new Fail('sed: -i changes a file where it is, so it needs a file name');
      var run1 = function (text) {
        var ls = lines(text), out = [], inr = false;
        ls.forEach(function (l, k) {
          var n = k + 1, last = k === ls.length - 1, hit, r, found;
          if (!s1) hit = true;
          else if (!s2) hit = s1(n, l, last);
          else if (inr) { hit = true; if (endNum !== null ? n >= endNum : s2(n, l, last)) inr = false; }
          else if (s1(n, l, last)) { hit = true; inr = !(endNum !== null && endNum <= n); }
          else hit = false;
          if (!hit) { if (!o.f.n) out.push(l); return; }
          if (kind === 'd') return;
          if (kind === 'p') { out.push(l); if (!o.f.n) out.push(l); return; }
          if (kind === 'a' || kind === 'i') { if (kind === 'i') out.push(addText); if (!o.f.n) out.push(l); if (kind === 'a') out.push(addText); return; }
          re.lastIndex = 0; found = re.test(l); re.lastIndex = 0; r = l.replace(re, rep);
          if (!o.f.n) out.push(r);
          if (found && flags.indexOf('p') >= 0) out.push(r);
        });
        return unlines(out);
      };
      if (o.f.i) { o.rest.forEach(function (p) { var t = self.read(p, 'sed'); if (bak) self.write(p + bak, t, false, 'sed'); self.write(p, run1(t), false, 'sed'); }); return ''; }
      return run1(this.input(o.rest, stdin, 'sed'));
    },
    awk: function (args, stdin) {
      var self = this, o = parse(args, 'awk', '', 'Fv'), prog = o.rest.shift(), pre = {}, m;
      if (prog === undefined) throw new Fail('awk: give it a program, such as \'{print $1}\'');
      if (o.f.v !== undefined) { m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(o.f.v); if (!m) throw new Fail('awk: -v needs name=value'); pre[m[1]] = m[2]; }
      return awk(prog, function () { return self.input(o.rest, stdin, 'awk'); }, o.f.F === undefined ? undefined : o.f.F.replace(/\\t/g, '\t'), pre);
    },
    tee: function (args, stdin) {
      var self = this, o = parse(args, 'tee', 'a'), text = this.input([], stdin, 'tee');
      o.rest.forEach(function (p) { self.write(p, text, !!o.f.a, 'tee'); });
      return text;
    },
    find: function (args, stdin, res) {
      var self = this, starts = [], i = 0, tests = [], out = [], a, v, not = false, maxd = Infinity, mind = 0, del = false, exec = null, print = false, hits = [], j;
      var add = function (t) { tests.push(not ? function (n, name, d) { return !t(n, name, d); } : t); not = false; };
      var num = function (flag, s) { var m = /^([+-]?)(\d+)([ckMG]?)$/.exec(s || ''); if (!m) throw new Fail('find: ' + flag + ' needs a number, such as ' + flag + (flag === '-size' ? ' +100k' : ' +7')); return { cmp: m[1], n: +m[2], unit: m[3] }; };
      var than = function (c, x) { return c.cmp === '+' ? x > c.n : c.cmp === '-' ? x < c.n : x === c.n; };
      while (i < args.length && args[i].charAt(0) !== '-') starts.push(args[i++]);
      if (!starts.length) starts = ['.'];
      for (; i < args.length; i++) {
        a = args[i]; v = args[i + 1];
        if (a === '-name' || a === '-iname') { if (v === undefined) throw new Fail("find: missing argument to `" + a + "'"); add((function (re) { return function (n, name) { return re.test(name); }; })(new RegExp(globRe(v).source, a === '-iname' ? 'i' : ''))); i++; }
        else if (a === '-type') { if (v !== 'f' && v !== 'd' && v !== 'l') throw new Fail('find: -type needs f for files, d for folders or l for links'); add((function (t) { return function (n) { return n.t === t; }; })(v)); i++; }
        else if (a === '-user') { add((function (u) { return function (n) { return n.own === u; }; })(v)); i++; }
        else if (a === '-not' || a === '!') not = !not;
        else if (a === '-size') { add((function (c) { var unit = c.unit === 'c' ? 1 : c.unit === 'M' ? 1048576 : c.unit === 'G' ? 1073741824 : c.unit === 'k' ? 1024 : 512; return function (n) { return than(c, Math.ceil(sizeOf(n) / unit)); }; })(num(a, v))); i++; }
        else if (a === '-mtime') { add((function (c) { return function (n) { return than(c, ageOf(n)); }; })(num(a, v))); i++; }       // whole days since it was last changed
        else if (a === '-newer') { add((function (ref) { return function (n) { return ageOf(n) < ageOf(ref); }; })(this.get(v || '', 'find'))); i++; }
        else if (a === '-empty') add(function (n) { return n.t === 'd' ? !keys(n.kids).length : sizeOf(n) === 0; });
        else if (a === '-maxdepth' || a === '-mindepth') { if (!/^\d+$/.test(v || '')) throw new Fail('find: ' + a + ' needs a number, such as ' + a + ' 1'); if (a === '-maxdepth') maxd = +v; else mind = +v; i++; }
        else if (a === '-delete') del = true;
        else if (a === '-print') print = true;
        else if (a === '-exec') {
          for (j = i + 1; j < args.length && args[j] !== ';' && args[j] !== '+'; j++);
          if (j >= args.length) throw new Fail("find: missing argument to `-exec'. The command ends with \\; (or + to hand over every name at once), like this: -exec rm {} \\;");
          if (j === i + 1) throw new Fail("find: -exec needs a command, such as -exec rm {} \\;");
          exec = { argv: args.slice(i + 1, j), all: args[j] === '+' }; i = j;
        }
        else if (a === '-perm') {
          if (v === undefined) throw new Fail("find: missing argument to `-perm'");
          tests.push((function (spec) {
            var all = spec.charAt(0) === '-', any = spec.charAt(0) === '/', body = all || any ? spec.slice(1) : spec, bits, m;
            if (/^[0-7]{3,4}$/.test(body)) bits = oct(body);
            else if ((m = /^([ugoa]+)[+=]([rwxst]+)$/.exec(body))) { bits = 0; m[1].split('').forEach(function (w) { m[2].split('').forEach(function (b) { if (b === 's' || b === 't') { if (b === 't') bits |= oct('1000'); else if (w === 'u' || w === 'a') bits |= oct('4000'); if (b === 's' && (w === 'g' || w === 'a')) bits |= oct('2000'); return; } var base = b === 'r' ? 4 : b === 'w' ? 2 : 1; if (w === 'u' || w === 'a') bits |= base << 6; if (w === 'g' || w === 'a') bits |= base << 3; if (w === 'o' || w === 'a') bits |= base; }); }); all = all || !any; }
            else throw new Fail("find: invalid mode '" + spec + "'");
            return function (n) { var mode = n.mode & 4095; return all ? (mode & bits) === bits : any ? !!(mode & bits) : mode === bits; };      // 4000 is set-user-ID, 2000 set-group-ID
          })(v)); i++;
        }
        else if (a === '-ls') { /* the default */ }
        else if (a === '-o' || a === '-or') throw new Fail('find: this practice machine joins its tests with “and” only. Run find twice for an “or”');
        else throw new Fail("find: unknown predicate `" + a + "'");
      }
      starts.forEach(function (s) {
        try {
          (function walk(path, shown, n, depth) {
            var name = shown === '.' || shown === '/' ? shown : shown.slice(shown.lastIndexOf('/') + 1);
            if (depth >= mind && tests.every(function (t) { return t(n, name, depth); })) { out.push(shown); hits.push({ path: path, shown: shown, n: n }); }
            if (n.t === 'd' && depth < maxd) { if (!self.can(n, 'r') || !self.can(n, 'x')) { res.err.push("find: '" + shown + "': Permission denied"); res.code = 1; return; } keys(n.kids).forEach(function (k) { walk(path + '/' + k, shown.replace(/\/$/, '') + '/' + k, n.kids[k], depth + 1); }); }
          })(self.abs(s), s, self.get(s, 'find', "'" + s + "'"), 0);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      if (exec) {                                         // -exec: run a command on what was found, with {} standing for each name
        var shownOut = '', go = function (names) {
          var r = { out: '', err: [], code: 0, piped: true }, argv = [];
          exec.argv.forEach(function (x) { if (x === '{}' && exec.all) argv = argv.concat(names); else argv.push(x.split('{}').join(names[0])); });
          try { shownOut += self.run(argv, null, r) || ''; } catch (e) { if (!(e instanceof Fail)) throw e; if (e.msg) res.err.push(e.msg); res.code = 1; }
          res.err = res.err.concat(r.err); if (r.code) res.code = 1;
        };
        if (exec.all) { if (print) shownOut = unlines(out); if (out.length) go(out); } else out.forEach(function (name) { if (print) shownOut += name + '\n'; go([name]); });
        return shownOut;
      }
      if (del) {                                          // -delete: deepest first, so that a folder is empty by the time its turn comes
        hits.reverse().forEach(function (h) {
          var at = self.parent(h.path), d = self.node(at.dir);
          if (h.shown === '.' || h.path === HOME || h.path === '/') return;
          if (h.n.t === 'd' && keys(h.n.kids).length) { res.err.push("find: cannot delete '" + h.shown + "': Directory not empty"); res.code = 1; return; }
          if (!d || !self.can(d, 'w')) { res.err.push("find: cannot delete '" + h.shown + "': Permission denied"); res.code = 1; return; }
          delete d.kids[at.name];
        });
        return print ? unlines(out) : '';
      }
      return unlines(out);
    },
  });

  /* ── commands: permissions, who you are, and odds and ends ── */
  Object.assign(CMDS, {
    chmod: function (args, stdin, res) {
      var self = this, o = parse(args.filter(function (a) { return !/^-[rwxugoa=+,-]*[rwxXst]/.test(a) || a === '-R'; }), 'chmod', 'Rv'), all = args.filter(function (a) { return a !== '-R' && a !== '-v'; }), spec = all[0], files = all.slice(1);
      if (spec === undefined) throw new Fail('chmod: missing operand');
      if (!files.length) throw new Fail("chmod: missing operand after '" + spec + "'");
      var apply = function (mode) {
        if (/^[0-7]{3,4}$/.test(spec)) return oct(spec);
        spec.split(',').forEach(function (part) {
          var m = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(part), who, bits = 0, sp = 0;
          if (!m) throw new Fail("chmod: invalid mode: '" + spec + "'");
          who = m[1] || 'a';
          m[3].split('').forEach(function (b) {          // s: set-user-ID (u) or set-group-ID (g); t: the sticky bit
            if (b === 's') { if (/[ua]/.test(who)) sp |= 2048; if (/[ga]/.test(who)) sp |= 1024; return; }
            if (b === 't') { sp |= 512; return; }
            bits |= b === 'r' ? 4 : b === 'w' ? 2 : 1;
          });
          if (m[2] === '+') mode |= sp; else if (m[2] === '-') mode &= ~sp;
          [['u', 6], ['g', 3], ['o', 0]].forEach(function (w) { if (who.indexOf(w[0]) < 0 && who.indexOf('a') < 0) return; if (m[2] === '+') mode |= bits << w[1]; else if (m[2] === '-') mode &= ~(bits << w[1]); else mode = (mode & ~(7 << w[1])) | (bits << w[1]); });
        });
        return mode;
      };
      files.forEach(function (p) {
        try {
          var n = self.get(p, 'chmod', "cannot access '" + p + "'");
          (function walk(x) { if (!self.su && x.own !== USER) throw new Fail("chmod: changing permissions of '" + p + "': Operation not permitted"); x.mode = apply(x.mode); if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    chown: function (args) {
      var self = this, o = parse(args, 'chown', 'R'), spec = o.rest[0], files = o.rest.slice(1), who, a;
      if (!spec || !files.length) throw new Fail('chown: missing operand');
      who = spec.split(':'); a = this.acct();
      if (who[0] && !has(a.u, who[0])) throw new Fail("chown: invalid user: '" + spec + "'");
      if (who[1] && !has(a.g, who[1])) throw new Fail("chown: invalid group: '" + spec + "'");
      files.forEach(function (p) {
        var n = self.get(p, 'chown', "cannot access '" + p + "'");
        if (!self.su) throw new Fail("chown: changing ownership of '" + p + "': Operation not permitted");
        (function walk(x) { if (who[0]) x.own = who[0]; if (who[1]) x.grp = who[1]; if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
      });
      return '';
    },
    whoami: function () { return (this.su ? 'root' : USER) + '\n'; },
    id: function (args) {
      var a, name = args[0], u, gs, gname = function (gid) { return keys(a.g).filter(function (x) { return a.g[x].gid === gid; })[0] || String(gid); };
      if (name === undefined) return this.su ? 'uid=0(root) gid=0(root) groups=0(root)\n' : 'uid=1000(sam) gid=1000(sam) groups=1000(sam),4(adm),27(sudo)\n';
      a = this.acct(); u = a.u[name];
      if (!u) throw new Fail('id: ‘' + name + '’: no such user');
      gs = [u.gid].concat(keys(a.g).filter(function (k) { return a.g[k].who.indexOf(name) >= 0 && a.g[k].gid !== u.gid; }).map(function (k) { return a.g[k].gid; }).sort(function (x, y) { return x - y; }));
      return 'uid=' + u.uid + '(' + name + ') gid=' + u.gid + '(' + gname(u.gid) + ') groups=' + gs.map(function (g) { return g + '(' + gname(g) + ')'; }).join(',') + '\n';
    },
    groups: function (args) {
      var a, name = args[0], u, gid2name;
      if (name === undefined) return (this.su ? 'root' : GROUPS.join(' ')) + '\n';
      a = this.acct(); u = a.u[name];
      if (!u) throw new Fail('groups: ‘' + name + '’: no such user');
      gid2name = keys(a.g).filter(function (k) { return a.g[k].gid === u.gid; })[0] || String(u.gid);
      return name + ' : ' + [gid2name].concat(keys(a.g).filter(function (k) { return a.g[k].who.indexOf(name) >= 0 && a.g[k].gid !== u.gid; }).sort(function (x, y) { return a.g[x].gid - a.g[y].gid; })).join(' ') + '\n';
    },
    hostname: function (args) { return (args[0] === '-I' ? '192.168.1.42' : HOST) + '\n'; },
    date: function (args) {
      var f = args[0], map = { Y: '2026', m: '12', d: '06', H: '10', M: '30', S: '00', F: '2026-12-06', T: '10:30:00', R: '10:30', A: 'Sunday', a: 'Sun', B: 'December', b: 'Dec', j: '340', s: '1796553000', u: '7', y: '26', e: ' 6', Z: 'GMT' };
      if (f === undefined) return 'Sun  6 Dec 10:30:00 GMT 2026\n';
      if (f.charAt(0) !== '+') throw new Fail("date: invalid date ‘" + f + "’\nTo choose the layout, start with a plus sign: date +%F");
      return f.slice(1).replace(/%(.)/g, function (all, c) { return has(map, c) ? map[c] : all; }) + '\n';
    },
    uptime: function () { return ' 10:30:00 up 3 days,  2:14,  1 user,  load average: 0.08, 0.05, 0.01\n'; },
    uname: function (args) { return (args[0] === '-a' ? 'Linux loop 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux' : args[0] === '-r' ? '6.8.0-45-generic' : 'Linux') + '\n'; },
    lsb_release: function () { return 'Distributor ID: Ubuntu\nDescription:    Ubuntu 24.04 LTS\nRelease:        24.04\nCodename:       noble\n'; },
    df: function (args) {                                  // the main disk's use is 45% unless a lesson has set it, with sim disk 92
      var pct = this.disk || 45, used = this.disk ? Math.round(98 * pct / 100) : 41, rest = args.filter(function (a) { return a.charAt(0) !== '-'; });
      var rows = [['/dev/sda1', '98G', used + 'G', (this.disk ? 98 - used : 52) + 'G', pct + '%', '/'], ['tmpfs', '3.9G', '0', '3.9G', '0%', '/tmp']];
      if (rest.length) rows = rows.filter(function (r) { return rest.some(function (p) { return p === r[5] || p === r[0] || (r[5] === '/' && p.charAt(0) === '/' && p.indexOf('/tmp') !== 0) || (r[5] === '/' && p.charAt(0) !== '/'); }); });
      return 'Filesystem      Size  Used Avail Use% Mounted on\n' + unlines(rows.map(function (r) { return padR(r[0], 16) + pad(r[1], 4) + pad(r[2], 6) + pad(r[3], 6) + pad(r[4], 5) + ' ' + r[5]; }));
    },
    free: function () { return '               total        used        free\nMem:           7.7Gi       2.1Gi       4.9Gi\nSwap:          2.0Gi          0B       2.0Gi\n'; },
    du: function (args) {
      var self = this, o = parse(args, 'du', 'shac'), t = o.rest.length ? o.rest : ['.'];
      var total = function (n) { return n.t === 'd' ? 4096 + keys(n.kids).reduce(function (s, k) { return s + total(n.kids[k]); }, 0) : sizeOf(n); };
      return unlines(t.map(function (p) { var n = self.get(p, 'du', "cannot access '" + p + "'"); return (o.f.h ? human(total(n)) : Math.ceil(total(n) / 1024)) + '\t' + p; }));
    },
    file: function (args) {
      var self = this;
      if (!args.length) throw new Fail('Usage: file FILE...');
      return unlines(args.map(function (p) { var n = self.get(p, 'file', p), kind = n.t === 'd' ? 'directory' : !n.data ? 'empty' : n.data.indexOf(TAR) === 0 ? (n.data.charAt(TAR.length) === 'z' ? 'gzip compressed data, from Unix' : 'POSIX tar archive (GNU)') : /^#!/.test(n.data) ? 'Bourne-Again shell script, ASCII text executable' : /\.(jpg|jpeg)$/i.test(p) ? 'JPEG image data' : /\.png$/i.test(p) ? 'PNG image data' : /\.html?$/i.test(p) ? 'HTML document, ASCII text' : /\.csv$/i.test(p) ? 'CSV text' : 'ASCII text'; return p + ': ' + kind; }));
    },
    which: function (args) { var self = this, out = []; args.forEach(function (a) { var p; if (CMDS[a] && a !== 'sim' && a !== 'cd' && !(OPTIONAL[a] && !self.pkgs[OPTIONAL[a]])) out.push('/usr/bin/' + a); else if ((p = self.onPath(a))) out.push(p); }); if (!out.length) throw new Fail('', 1); return unlines(out); },
    history: function () { return unlines(this.hist.map(function (h, i) { return pad(i + 1, 5) + '  ' + h; })); },
    clear: function () { this.cleared = true; return ''; },
    exit: function (args) { var c; if (!this.inScript) throw new Fail('exit: this practice terminal stays open'); c = args[0] === undefined ? this.status : parseInt(args[0], 10) || 0; this.flow = { t: 'exit', code: c }; if (c) throw new Fail('', c); return ''; },
    'true': function () { return ''; },
    'false': function () { throw new Fail('', 1); },
    sleep: function () { return ''; },
    seq: function (args) { var a = args.map(Number), from = a.length > 1 ? a[0] : 1, to = a.length > 1 ? a[a.length - 1] : a[0], out = [], i; if (!args.length || a.some(isNaN)) throw new Fail('seq: give it one or two numbers'); for (i = from; i <= to && out.length < 500; i++) out.push(i); return unlines(out); },
    env: function () { var self = this; return unlines(keys(this.exported).map(function (k) { return k + '=' + self.env[k]; })); },
    printenv: function (args) { var self = this; if (!args.length) return CMDS.env.call(this); return unlines(args.filter(function (k) { return has(self.exported, k); }).map(function (k) { return self.env[k]; })); },
    'export': function (args) { var self = this; args.forEach(function (a) { var m = /^([A-Za-z_]\w*)(?:=(.*))?$/.exec(a); if (!m) throw new Fail("bash: export: `" + a + "': not a valid identifier"); if (m[2] !== undefined) self.env[m[1]] = m[2]; if (!has(self.env, m[1])) self.env[m[1]] = ''; self.exported[m[1]] = 1; }); return ''; },
    unset: function (args) {
      var self = this;
      args.forEach(function (a) { var m = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(a); if (m) { if (has(self.arrays, m[1])) delete self.arrays[m[1]][self.arith(m[2])]; return; } delete self.env[a]; delete self.exported[a]; delete self.arrays[a]; });
      return '';
    },
    man: function (args) { if (!args.length) throw new Fail('What manual page do you want?\nFor example, try \'man ls\'.'); if (!MAN[args[0]]) throw new Fail('No manual entry for ' + args[0]); return MAN[args[0]] + '\n'; },
    help: function () { return 'This is a practice Linux machine. Some commands to try:\n' + cols(keys(MAN)).join('\n') + '\nType man and a command’s name to see what it does.\n'; },
    base64: function (args, stdin) { var o = parse(args, 'base64', 'd', '', { '--decode': 'd' }), text = this.input(o.rest, stdin, 'base64'); return o.f.d ? b64dec(text) : b64enc(text) + '\n'; },
    sha256sum: function (args, stdin, res) {
      var self = this, bad = 0, out = [];
      var quiet = args.filter(function (x) { return x === '--quiet' || x === '--status'; }), status = args.indexOf('--status') >= 0;
      args = args.filter(function (x) { return quiet.indexOf(x) < 0; });
      if (args[0] === '-c' || args[0] === '--check') {     // check files against a list of checksums made earlier
        if (!args[1]) throw new Fail('sha256sum: -c needs the file of checksums to check against');
        lines(this.read(args[1], 'sha256sum')).forEach(function (l) {
          var m = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(l), n;
          if (!m) return;
          n = self.node(m[2]);
          if (!n || n.t !== 'f') { res.err.push('sha256sum: ' + m[2] + ': No such file or directory'); out.push(m[2] + ': FAILED open or read'); bad++; return; }
          if (sha256(n.data) === m[1]) out.push(m[2] + ': OK'); else { out.push(m[2] + ': FAILED'); bad++; }
        });
        if (quiet.length) out = out.filter(function (l) { return !/: OK$/.test(l); });      // --quiet: only the failures; --status: nothing at all, just the exit code
        if (status) { if (bad) res.code = 1; res.err = []; return ''; }
        if (bad) { res.code = 1; bad = 'sha256sum: WARNING: ' + bad + ' computed checksum' + (bad === 1 ? '' : 's') + ' did NOT match'; if (res.piped) res.err.push(bad); else out.push(bad); }      // the warning is a message, so it stays out of a pipe; on the screen it comes last, as on a real machine
        return unlines(out);
      }
      if (!args.length) return sha256(this.input([], stdin, 'sha256sum')) + '  -\n';
      return unlines(args.map(function (p) { return sha256(self.read(p, 'sha256sum')) + '  ' + p; }));
    },
    md5sum: function () { throw new Fail('md5sum: this practice machine doesn’t have it. MD5 is broken for security work anyway: use sha256sum.'); },
    nano: function (args, stdin, res, name) { throw new Fail(name + ': there’s no text editor on this practice machine. Write a file with echo and >, like this: echo "some text" > file.txt'); },
    ssh: function () { throw new Fail('ssh: this practice machine can’t open a session on another computer'); },
    shutdown: function (args, stdin, res, name) { throw new Fail(name + ': this practice machine stays on'); },
    passwd: function (args, stdin, res, name) { throw new Fail(name + ': changing accounts isn’t available on this practice machine'); },
    tree: function (args) {
      var self = this, start = args.filter(function (a) { return a.charAt(0) !== '-'; })[0] || '.', n = this.get(start, 'tree', start), out = [start], nd = 0, nf = 0;
      (function walk(d, prefix) { var ks = keys(d.kids).filter(function (k) { return k.charAt(0) !== '.'; }); ks.forEach(function (k, i) { var last = i === ks.length - 1, c = d.kids[k]; out.push(prefix + (last ? '└── ' : '├── ') + k); if (c.t === 'd') { nd++; walk(c, prefix + (last ? '    ' : '│   ')); } else nf++; }); })(n, '');
      out.push(''); out.push(nd + (nd === 1 ? ' directory, ' : ' directories, ') + nf + (nf === 1 ? ' file' : ' files'));
      return unlines(out);
    },
    cowsay: function (args, stdin) { var t = args.length ? args.join(' ') : norm(this.input([], stdin, 'cowsay')), bar = new Array(t.length + 3).join('-'); return ' ' + bar.replace(/-/g, '_') + '\n< ' + t + ' >\n ' + bar + '\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n'; },
  });

  /* ── commands: processes, packages and services ── */
  /* A service of your own is a small file in /etc/systemd/system that says what to run. systemd reads those files only when told to: daemon-reload. */
  var UNITDIR = '/etc/systemd/system';
  var note = function (sim, text) { sim.journal.push('Dec  6 10:30:00 loop ' + text); };      // kept apart from the log files, so that the route taken to an answer doesn't change what the answer is judged on
  var unitPid = function (name, again) { var h = 0, i; for (i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 400; return 3100 + h * 2 + (again || 0); };
  function loadUnits(sim) {
    var d = sim.node(UNITDIR), seen = {};
    if (d && d.t === 'd') keys(d.kids).forEach(function (k) {
      var m = /^([\w@.-]+)\.service$/.exec(k), f = d.kids[k], u = { desc: '', exec: '', user: 'root', dir: '', restart: 'no', wanted: false }, part = '';
      if (!m || f.t !== 'f') return;
      lines(f.data).forEach(function (l) {
        var kv = /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(l), sec = /^\s*\[(\w+)\]\s*$/.exec(l);
        if (sec) { part = sec[1]; return; }
        if (!kv) return;
        if (kv[1] === 'Description') u.desc = kv[2]; else if (kv[1] === 'ExecStart' && part === 'Service') u.exec = kv[2]; else if (kv[1] === 'User') u.user = kv[2];
        else if (kv[1] === 'WorkingDirectory') u.dir = kv[2]; else if (kv[1] === 'Restart') u.restart = kv[2]; else if (kv[1] === 'WantedBy' && part === 'Install') u.wanted = true;
      });
      seen[m[1]] = 1;
      if (sim.svc[m[1]]) { if (sim.svc[m[1]].unit) sim.svc[m[1]].unit = u; } else sim.svc[m[1]] = { active: false, enabled: false, unit: u };
    });
    keys(sim.svc).forEach(function (k) { if (sim.svc[k].unit && !seen[k]) { sim.procs = sim.procs.filter(function (p) { return p.unit !== k; }); delete sim.svc[k]; } });
  }
  function unitFault(sim, u) {                           // why a service of your own can't start, in systemd's words; null if it can
    var prog = u.exec.split(/\s+/)[0], n;
    if (!u.exec) return 'Service has no ExecStart= setting, which is the one line a service must have. Refusing.';
    if (prog.charAt(0) !== '/') return 'Executable path is not absolute: ' + prog + '. ExecStart needs the full path, such as /usr/bin/' + prog;
    if (u.dir && !(sim.node(u.dir) && sim.node(u.dir).t === 'd')) return 'Changing to the requested working directory failed: ' + u.dir + ': No such file or directory';
    if (prog.indexOf('/usr/bin/') === 0 || prog.indexOf('/bin/') === 0) return CMDS[prog.replace(/^.*\//, '')] || /^\/usr\/bin\/(python3|node)$/.test(prog) ? null : 'Failed to locate executable ' + prog + ': No such file or directory';
    n = sim.node(prog);
    if (!n || n.t !== 'f') return 'Failed to locate executable ' + prog + ': No such file or directory';
    if (!(n.mode & 73)) return 'Failed to execute ' + prog + ': Permission denied';
    return null;
  }
  function startUnit(sim, name, s, again) {
    var u = s.unit, port = /\bhttp\.server\s+(\d+)/.exec(u.exec);
    s.active = true; s.failed = false; s.again = again || 0;
    if (port) { s.port = +port[1]; s.bind = (/--bind[ =](\S+)/.exec(u.exec) || [0, '0.0.0.0'])[1]; s.root = u.dir || '/'; } else { delete s.port; delete s.root; }
    sim.procs.push({ pid: unitPid(name, s.again), user: u.user || 'root', cpu: 0.0, mem: 0.5, cmd: u.exec, unit: name });
    note(sim, 'systemd[1]: Started ' + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '.');
  }
  Object.assign(CMDS, {
    ps: function (args) {
      var all = /[aexA]/.test(args.join('')), list = this.procs.filter(function (p) { return all || p.user === USER; });
      if (all) return 'USER         PID %CPU %MEM COMMAND\n' + unlines(list.map(function (p) { return padR(p.user, 8) + pad(p.pid, 8) + pad(p.cpu.toFixed(1), 5) + pad(p.mem.toFixed(1), 5) + ' ' + p.cmd; }));
      return '    PID TTY          TIME CMD\n' + unlines(list.map(function (p) { return pad(p.pid, 7) + ' pts/0    ' + (p.cpu > 50 ? '00:12:41' : '00:00:00') + ' ' + p.cmd.replace(/^.*\//, ''); }));
    },
    top: function () {
      var list = this.procs.slice().sort(function (a, b) { return b.cpu - a.cpu; });
      return 'top - 10:30:00 up 3 days,  1 user\nTasks: ' + list.length + ' total\n\n    PID USER      %CPU  %MEM COMMAND\n' + unlines(list.map(function (p) { return pad(p.pid, 7) + ' ' + padR(p.user, 8) + pad(p.cpu.toFixed(1), 6) + pad(p.mem.toFixed(1), 6) + ' ' + p.cmd.replace(/^.*\//, ''); })) + '(A real top keeps updating until you press q.)\n';
    },
    htop: function (args, stdin, res) { return CMDS.top.call(this, args, stdin, res); },
    kill: function (args, stdin, res) {
      var self = this, pids, sig = 15;
      if (args[0] === '-l') return ' 1) SIGHUP\t 2) SIGINT\t 9) SIGKILL\t15) SIGTERM\t18) SIGCONT\t19) SIGSTOP\n';
      if (args[0] === '-s') { args = ['-' + args[1]].concat(args.slice(2)); }
      if (args.length && /^-/.test(args[0])) {
        sig = /^-\d+$/.test(args[0]) ? parseInt(args[0].slice(1), 10) : SIGNALS[args[0].slice(1).replace(/^SIG/, '')];
        if (!sig) throw new Fail('bash: kill: ' + args[0].slice(1) + ': invalid signal specification');
        args = args.slice(1);
      }
      pids = args;
      if (!pids.length) throw new Fail('kill: usage: kill [-9] pid');
      pids.forEach(function (a) {
        var job = /^%(\d+)$/.exec(a), pid, i = -1, j;
        if (job) { j = self.jobs.filter(function (x) { return x.id === +job[1]; })[0]; if (!j) { res.err.push('bash: kill: ' + a + ': no such job'); res.code = 1; return; } a = String(j.pid); }
        pid = parseInt(a, 10);
        self.procs.forEach(function (p, k) { if (p.pid === pid) i = k; });
        if (isNaN(pid)) { res.err.push('bash: kill: ' + a + ': arguments must be process IDs'); res.code = 1; }
        else if (i < 0) { res.err.push('bash: kill: (' + pid + ') - No such process'); res.code = 1; }
        else if (!self.su && self.procs[i].user !== USER) { res.err.push('bash: kill: (' + pid + ') - Operation not permitted'); res.code = 1; }
        else if (pid === 1 || self.procs[i].cmd === 'bash') { res.err.push('bash: kill: (' + pid + ') - this practice machine needs that one to keep running'); res.code = 1; }
        else {
          j = self.procs[i].job;
          if (self.procs[i].unit && self.svc[self.procs[i].unit]) {      // systemd notices when a service's program dies, and Restart= says what it does next
            var un = self.procs[i].unit, sv = self.svc[un];
            self.procs.splice(i, 1); sv.active = false;
            note(self, 'systemd[1]: ' + un + '.service: Main process exited, code=killed, status=' + sig + '/' + (sig === 9 ? 'KILL' : 'TERM'));
            if (/^(always|on-failure|on-abnormal)$/.test(sv.unit.restart)) { note(self, 'systemd[1]: ' + un + '.service: Scheduled restart job, restart counter is at ' + ((sv.again || 0) + 1) + '.'); startUnit(self, un, sv, (sv.again || 0) + 1); }
            return;
          }
          if (j) { self.jobs = self.jobs.filter(function (x) { if (x.id !== j) return true; self.pend.push(jobLine(x, sig === 9 ? 'Killed' : 'Terminated', true)); return false; }); }
          self.procs.splice(i, 1);
        }
      });
      return '';
    },
    pkill: function (args, stdin, res, name) {
      var self = this, pat = args.filter(function (a) { return a.charAt(0) !== '-'; })[0], hit = 0;
      if (!pat) throw new Fail(name + ': no process name given');
      var full = args.indexOf('-f') >= 0; this.procs = this.procs.filter(function (p) { var base = p.cmd.replace(/^.*\//, '').split(' ')[0], match = name === 'killall' ? base === pat : full ? p.cmd.indexOf(pat) >= 0 : base.indexOf(pat) >= 0; if (!match || p.pid === 1 || p.cmd === 'bash') return true; if (!self.su && p.user !== USER) { res.err.push(name + ': ' + base + '(' + p.pid + '): Operation not permitted'); res.code = 1; return true; } hit++; return false; });
      if (!hit && !res.err.length) { if (name === 'killall') throw new Fail(pat + ': no process found'); res.code = 1; }
      return '';
    },
    apt: function (args, stdin, res, name) {
      var self = this, sub = args[0], pk = args.slice(1).filter(function (a) { return a.charAt(0) !== '-'; }), out = [];
      var lock = function () { if (!self.su) throw new Fail('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', 100); };
      if (sub === 'list') {
        if (args.indexOf('--upgradable') >= 0) return 'Listing... Done\n' + unlines(this.upgradable.map(function (p) { return p + '/noble-updates [upgradable]'; }));
        return 'Listing... Done\n' + unlines(keys(this.pkgs).map(function (p) { return p + '/noble,now ' + self.pkgs[p] + ' amd64 [installed]'; }));
      }
      if (sub === 'update') { lock(); return 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\n' + (this.upgradable.length ? this.upgradable.length + ' packages can be upgraded. Run \'apt list --upgradable\' to see them.' : 'All packages are up to date.') + '\n'; }
      if (sub === 'upgrade' || sub === 'full-upgrade') { lock(); if (!this.upgradable.length) return 'Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove.\n'; out = ['Reading package lists... Done', 'The following packages will be upgraded:', '  ' + this.upgradable.join(' ')].concat(this.upgradable.map(function (p) { return 'Setting up ' + p + ' ...'; })); out.push(this.upgradable.length + ' upgraded, 0 newly installed, 0 to remove.'); this.upgradable = []; return unlines(out); }
      if (sub === 'install' && args.indexOf('--only-upgrade') >= 0) {      // one waiting update, and nothing else
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to upgrade');
        pk.forEach(function (p) { if (self.upgradable.indexOf(p) < 0 && !has(self.pkgs, p)) throw new Fail('E: Unable to locate package ' + p, 100); });
        out.push('Reading package lists... Done');
        var up = pk.filter(function (p) { return self.upgradable.indexOf(p) >= 0; });
        pk.filter(function (p) { return up.indexOf(p) < 0; }).forEach(function (p) { out.push(p + ' is already the newest version (' + self.pkgs[p] + ').'); });
        if (up.length) { out.push('The following packages will be upgraded:', '  ' + up.join(' ')); up.forEach(function (p) { out.push('Setting up ' + p + ' ...'); }); self.upgradable = self.upgradable.filter(function (p) { return up.indexOf(p) < 0; }); }
        out.push(up.length + ' upgraded, 0 newly installed, 0 to remove.');
        return unlines(out);
      }
      if (sub === 'install') {
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to install');
        pk.forEach(function (p) { if (!has(CATALOGUE, p) && !has(self.pkgs, p) && self.upgradable.indexOf(p) < 0) throw new Fail('E: Unable to locate package ' + p, 100); });
        out.push('Reading package lists... Done');
        pk.forEach(function (p) {
          if (self.upgradable.indexOf(p) >= 0) { out.push('The following packages will be upgraded:', '  ' + p, 'Setting up ' + p + ' ...'); self.upgradable = self.upgradable.filter(function (x) { return x !== p; }); return; }      // installing what's there already takes its waiting update
          if (has(self.pkgs, p)) { out.push(p + ' is already the newest version (' + self.pkgs[p] + ').'); return; }
          self.pkgs[p] = CATALOGUE[p]; out.push('The following NEW packages will be installed:'); out.push('  ' + p); out.push('Setting up ' + p + ' (' + CATALOGUE[p] + ') ...');
          if (p === 'nginx') self.nginxInstall();
          if (p === 'wireguard-tools' && !self.node('/etc/wireguard')) { self.node('/etc').kids.wireguard = D({}, oct('700')); self.node('/etc/wireguard').own = 'root'; }
        });
        return unlines(out);
      }
      if (sub === 'remove' || sub === 'purge') {
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to remove');
        pk.forEach(function (p) { if (!has(self.pkgs, p)) throw new Fail("E: Package '" + p + "' is not installed, so not removed", 100); if (/^(bash|coreutils|sudo)$/.test(p)) throw new Fail('E: this practice machine needs ' + p + ' to keep working', 100); delete self.pkgs[p]; if (p === 'nginx') delete self.svc.nginx; out.push('Removing ' + p + ' ...'); });
        return 'Reading package lists... Done\n' + unlines(out);
      }
      if (sub === 'search' || sub === 'show') return unlines(keys(CATALOGUE).filter(function (p) { return !pk[0] || p.indexOf(pk[0]) >= 0; }).map(function (p) { return p + '/noble ' + CATALOGUE[p] + ' amd64'; }));
      throw new Fail('E: Invalid operation ' + (sub || '') + '\nTry: apt update, apt install, apt remove, apt upgrade or apt list', 100);
    },
    systemctl: function (args, stdin, res) {
      var now = args.indexOf('--now') >= 0, quiet = args.indexOf('--quiet') >= 0 || args.indexOf('-q') >= 0, sub, name, s, self = this, u, fault, pid;
      var failedOnly = args.indexOf('--failed') >= 0 || args.indexOf('--state=failed') >= 0;
      args = args.filter(function (a) { return !/^--/.test(a) && a !== '-q'; }); sub = args[0]; name = (args[1] || '').replace(/\.service$/, ''); s = this.svc[name];
      if (failedOnly && (sub === undefined || sub === 'list-units')) {      // systemctl --failed: only the services that stopped with an error
        u = keys(this.svc).filter(function (k) { return self.svc[k].failed && !self.svc[k].active; });
        return (u.length ? 'UNIT            ACTIVE\n' + unlines(u.map(function (k) { return padR(k + '.service', 16) + 'failed'; })) + '\n' : '') + u.length + ' loaded units listed.\n';
      }
      if (sub === 'daemon-reload') { needRoot(this, 'Failed to reload daemon: Access denied'); loadUnits(this); return ''; }
      if (sub === 'list-units' || sub === undefined) return 'UNIT            ACTIVE\n' + unlines(keys(this.svc).map(function (k) { return padR(k + '.service', 16) + (self.svc[k].active ? 'active' : self.svc[k].failed ? 'failed' : 'inactive'); }));
      if (!name) throw new Fail('systemctl: give the name of a service');
      if (!s && sub === 'is-active') { res.code = 3; return quiet ? '' : 'inactive\n'; }      // a unit nobody knows is simply not running
      if (!s) throw new Fail('Unit ' + name + '.service could not be found.' + (this.node(UNITDIR + '/' + name + '.service') ? '\nThere’s a file for it, but systemd hasn’t read it yet: sudo systemctl daemon-reload' : ''), 4);
      u = s.unit;
      if (u && sub === 'status') {
        pid = this.procs.filter(function (p) { return p.unit === name; })[0];
        return (s.active ? '● ' : s.failed ? '× ' : '○ ') + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '\n     Loaded: loaded (' + UNITDIR + '/' + name + '.service; ' + (s.enabled ? 'enabled' : 'disabled') + ')\n     Active: ' + (s.active ? 'active (running)' : s.failed ? 'failed (Result: exit-code)' : 'inactive (dead)') + '\n' + (pid ? '   Main PID: ' + pid.pid + ' (' + pid.cmd.split(' ')[0].replace(/^.*\//, '') + ')\n' : '');
      }
      if (sub === 'status') return (s.active ? '● ' : s.failed ? '× ' : '○ ') + name + '.service\n     Loaded: loaded (' + (s.enabled ? 'enabled' : 'disabled') + ')\n     Active: ' + (s.active ? 'active (running)' : s.failed ? 'failed (Result: exit-code)' : 'inactive (dead)') + '\n';
      // the answer is printed like any other output, and the exit code says the same thing, so both work after if
      if (sub === 'is-active') { if (!s.active) res.code = 3; return quiet ? '' : (s.active ? 'active' : s.failed ? 'failed' : 'inactive') + '\n'; }
      if (sub === 'is-enabled') { if (!s.enabled) res.code = 1; return quiet ? '' : (s.enabled ? 'enabled' : 'disabled') + '\n'; }
      if (['start', 'stop', 'restart', 'enable', 'disable', 'reload'].indexOf(sub) < 0) throw new Fail('Unknown command verb ' + sub + '.');
      needRoot(this, 'Failed to ' + sub + ' ' + name + '.service: Access denied');
      if (name === 'nginx' && this.node('/etc/nginx') && (sub === 'reload' || sub === 'restart' || sub === 'start')) {      // nginx tests its settings first (once it has some), and keeps the old ones if they're broken
        var ng = this.nginxRead();
        if (ng.err) throw new Fail('Job for nginx.service failed because the control process exited with error code.\nSee "systemctl status nginx.service" and "journalctl -xeu nginx.service" for details.', 1);
        s.cfg = ng.cfg;
      }
      if (name === 'ssh' && (sub === 'reload' || sub === 'restart')) {      // the SSH server checks its settings first, and keeps the old ones if they're broken
        if (this.sshdRead().bad.length) throw new Fail('Job for ssh.service failed because the control process exited with error code.\nSee "systemctl status ssh.service" and "journalctl -xeu ssh.service" for details.', 1);
        s.loaded = sshdText(this);
      }
      if (u) {                                             // a service of your own, described by a file in /etc/systemd/system
        if (sub === 'enable' && !u.wanted) throw new Fail('The unit files have no installation config (WantedBy=, RequiredBy=, Also=).\nAdd an [Install] section with WantedBy=multi-user.target, then reload.');
        if (sub === 'stop' || sub === 'restart' || (sub === 'disable' && now)) { if (s.active) note(this, 'systemd[1]: Stopped ' + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '.'); this.procs = this.procs.filter(function (p) { return p.unit !== name; }); s.active = false; }
        if (sub === 'start' || sub === 'restart' || (sub === 'enable' && now)) {
          fault = unitFault(this, u);
          if (fault) {
            s.active = false; s.failed = true;
            note(this, 'systemd[1]: ' + name + '.service: ' + fault); note(this, "systemd[1]: " + name + ".service: Failed with result 'exit-code'.");
            throw new Fail('Job for ' + name + '.service failed because the control process exited with error code.\nSee "systemctl status ' + name + '.service" and "journalctl -u ' + name + '" for details.');
          }
          if (!s.active) startUnit(this, name, s);
        }
        if (sub === 'enable') s.enabled = true; else if (sub === 'disable') s.enabled = false;
        return '';
      }
      if (sub === 'start' || sub === 'restart') s.active = true; else if (sub === 'stop') s.active = false; else if (sub === 'enable') { s.enabled = true; if (now) s.active = true; } else if (sub === 'disable') { s.enabled = false; if (now) s.active = false; }
      return '';
    },
  });

  /* ── commands: the network ── */
  Object.assign(CMDS, {
    ss: function (args) {
      var f = args.join(''), proc = /p/.test(f.replace(/[^a-z]/g, ''));
      if (args.length && !/^-/.test(args[0])) throw new Fail('ss: try ss -tln to list the ports this machine is listening on');
      if (/u/.test(f.replace(/[^a-z]/g, '')) && !/t/.test(f.replace(/[^a-z]/g, ''))) return 'State   Local Address:Port' + (proc ? '   Process' : '') + '\nUNCONN  0.0.0.0:68        ' + (proc ? '   dhclient' : '') + '\nUNCONN  0.0.0.0:5353      ' + (proc ? '   avahi-daemon' : '') + '\n';
      return 'State   Local Address:Port' + (proc ? '   Process' : '') + '\n' + unlines(this.listening().map(function (l) { return 'LISTEN  ' + padR(l.bind + ':' + l.port, 18) + (proc ? '   ' + l.name : ''); }));
    },
    ufw: function (args) {
      var self = this, sub = args[0], what = args[1], port;
      needRoot(this, 'ERROR: You need to be root to run this script');
      var named = { ssh: 22, http: 80, https: 443, ftp: 21 };
      if (sub === 'status') return this.fw.on ? 'Status: active\n' + (this.fw.rules.length ? '\nTo            Action      From\n--            ------      ----\n' + unlines(this.fw.rules.map(function (r) { return padR(r.port + (r.proto ? '/' + r.proto : ''), 14) + padR(r.act, 12) + (r.from || 'Anywhere'); })) : '') : 'Status: inactive\n';
      if (sub === 'enable') { this.fw.on = true; return 'Firewall is active and enabled on system startup\n'; }
      if (sub === 'disable') { this.fw.on = false; return 'Firewall stopped and disabled on system startup\n'; }
      if (sub === 'default') return 'Default ' + (args[2] || 'incoming') + ' policy changed to \'' + what + '\'\n';
      if (sub === 'delete' && args[2] === 'from') { port = args[6] === 'port' ? parseInt(args[7], 10) : 'Anywhere'; this.fw.rules = this.fw.rules.filter(function (r) { return !(r.from === args[3] && r.port === port); }); return 'Rule deleted\n'; }
      if (sub === 'delete') { what = args[2]; port = has(named, what) ? named[what] : parseInt(what, 10); this.fw.rules = this.fw.rules.filter(function (r) { return r.port !== port || r.from; }); return 'Rule deleted\n'; }
      if ((sub === 'allow' || sub === 'deny') && what === 'from') {            // a rule about who is calling: from one address or a whole network, to every port or to one
        if (!/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(args[2] || '')) throw new Fail('ERROR: Bad source address');
        port = 'Anywhere';
        if (args[3] !== undefined) {
          if (args[3] !== 'to' || args[4] !== 'any' || args[5] !== 'port' || isNaN(parseInt(args[6], 10))) throw new Fail('ERROR: Invalid syntax\nTry: ufw allow from 192.168.1.0/24 to any port 8080');
          port = parseInt(args[6], 10);
        }
        this.fw.rules = this.fw.rules.filter(function (r) { return !(r.from === args[2] && r.port === port); }); this.fw.rules.push({ port: port, act: sub === 'allow' ? 'ALLOW' : 'DENY', from: args[2] });
        return (this.fw.on ? 'Rule added' : 'Rules updated') + '\n';
      }
      if (sub === 'allow' || sub === 'deny') {
        port = has(named, what) ? named[what] : parseInt(what, 10);
        if (isNaN(port) || (/\//.test(what) && !/^\d+\/(tcp|udp)$/.test(what))) throw new Fail('ERROR: Bad port');
        this.fw.rules = this.fw.rules.filter(function (r) { return r.port !== port || r.from; }); this.fw.rules.push({ port: port, act: sub === 'allow' ? 'ALLOW' : 'DENY', proto: (/\/(tcp|udp)$/.exec(what) || [])[1] }); this.fw.rules.sort(function (a, b) { return (a.from ? 1e6 : a.port) - (b.from ? 1e6 : b.port); });
        return (this.fw.on ? 'Rule added' : 'Rules updated') + '\n';
      }
      throw new Fail('ERROR: Invalid syntax\nTry: ufw status, ufw enable, ufw allow 22 or ufw deny 21');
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
        if (state === 'ok') { t.push(ms + (h && h.wobble ? h.wobble[i - 1] : [0, 0.4, -0.2, 0.3, 0.1, -0.1, 0.2, 0, 0.5, -0.3][i - 1] * (ms > 1 ? 1 : 0.02))); out.push('64 bytes from ' + r.ip + ': icmp_seq=' + i + ' ttl=' + (h && h.lan ? 64 : 56) + ' time=' + t[t.length - 1].toFixed(ms < 1 ? 3 : 1) + ' ms'); }
        else if (state === 'down' || state === 'nogw') out.push('From 192.168.1.42 icmp_seq=' + i + ' Destination Host Unreachable');
      }
      if (o.f.c === undefined) out.push('^C');
      out.push(''); out.push('--- ' + target + ' ping statistics ---');
      out.push(n + ' packets transmitted, ' + (state === 'ok' ? n - gone : 0) + ' received, ' + (state === 'down' || state === 'nogw' ? '+' + n + ' errors, ' : '') + (state === 'ok' ? Math.round(gone / n * 100) : '100') + '% packet loss');
      if (state === 'ok' && t.length) out.push('rtt min/avg/max = ' + Math.min.apply(null, t).toFixed(1) + '/' + (t.reduce(function (a, b) { return a + b; }, 0) / t.length).toFixed(1) + '/' + Math.max.apply(null, t).toFixed(1) + ' ms');
      else res.code = 1;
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
      if (r.fail) throw dead('curl: (6) Could not resolve host: ' + host, 6);
      state = this.reach(r.ip);
      if (r.ip === '127.0.0.1' || r.ip === '192.168.1.42') {
        var l = this.listening().filter(function (z) { return z.port === port && (r.ip === '127.0.0.1' || z.bind !== '127.0.0.1'); })[0];
        if (!l || https) throw dead('curl: (7) Failed to connect to ' + host + ' port ' + port + ': Connection refused', 7);
        if (l.tunnel) {                                  // a tunnel made with ssh -L: the request comes out on the far machine
          var far = l.tunnel.h.local && l.tunnel.h.local[l.tunnel.rport];
          if (!far || l.tunnel.rhost !== 'localhost' && l.tunnel.rhost !== '127.0.0.1') throw dead('curl: (52) Empty reply from server', 52);
          h = { web: far };
        } else if (l.name === 'nginx' && this.node('/etc/nginx')) {
          h = { web: { served: this.nginxServe(m[4] || '/') } };
        } else {
          h = { web: { server: l.name, title: l.name === 'nginx' ? 'Welcome to nginx!' : l.name } };
          if (this.svc[l.name] && this.svc[l.name].root) { h.web.server = 'SimpleHTTP/0.6 Python/3.12.3'; h.web.page = this.node(this.svc[l.name].root + '/index.html'); h.web.page = h.web.page && h.web.page.t === 'f' ? h.web.page.data : '<!doctype html>\n<title>Directory listing for /</title>\n<h1>Directory listing for /</h1>\n'; }
        }
      } else {
        if (state !== 'ok') throw dead(state === 'nonet' ? 'curl: (7) Failed to connect to ' + host + ' port ' + port + ': Network is unreachable' : 'curl: (28) Failed to connect to ' + host + ' port ' + port + ' after 5000 ms: Timeout was reached', state === 'nonet' ? 7 : 28);
        h = this.hostByIp(r.ip);
        if (!h || !h.web || (https && !h.web.https)) throw dead('curl: (7) Failed to connect to ' + host + ' port ' + port + ': Connection refused', 7);
        if (https) {                                       // the certificate is checked before a single byte of the page is asked for
          var cert = CERTS[h.web.cert || 'ok'], named = (has(this.net.hosts, host) && this.net.hosts[host].web === h.web) || (h.web.names || []).indexOf(host) >= 0;
          if (!o.f.k && cert.fault) throw dead('curl: (60) ' + cert.fault, 60);
          if (!o.f.k && !named) throw dead("curl: (60) SSL: no alternative certificate subject name matches target host name '" + host + "'", 60);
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
      else if (h.web.served) {                            // this machine's nginx: a file from its root, with the headers its settings add
        body = h.web.served.page;
        head = ['HTTP/1.1 ' + h.web.served.code + (h.web.served.code === 200 ? ' OK' : ' Not Found'), 'Server: ' + h.web.served.server, 'Content-Type: ' + h.web.served.type, 'Content-Length: ' + body.length].concat(h.web.served.extra);      // nginx over HTTP/1.1 gives its names capitals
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
  var NGINX_KNOWN = ['server', 'listen', 'root', 'index', 'server_name', 'location', 'try_files', 'add_header', 'server_tokens', 'return', 'error_page', 'include', 'ssl_certificate', 'ssl_certificate_key', 'rewrite', 'proxy_pass', 'expires', 'autoindex', 'gzip', 'charset', 'client_max_body_size', 'access_log', 'error_log', 'deny', 'allow'];
  P.nginxInstall = function () {
    var etc = this.node('/etc'), www = this.node('/var/www');
    etc.kids.nginx = D({ 'nginx.conf': F('user www-data;\nworker_processes auto;\n\nhttp {\n    include /etc/nginx/mime.types;\n    include /etc/nginx/sites-enabled/*;\n}\n'), 'sites-available': D({ 'default': F(NGINX_SITE) }), 'sites-enabled': D({}) });
    etc.kids.nginx.kids['sites-enabled'].kids['default'] = { t: 'l', to: '/etc/nginx/sites-available/default', mode: 511, own: 'root', grp: 'root', mt: NOW };
    if (www && !www.kids.html) www.kids.html = D({ 'index.nginx-debian.html': F('<!DOCTYPE html>\n<title>Welcome to nginx!</title>\n<h1>Welcome to nginx!</h1>\n') });
    this.svc.nginx = { active: true, enabled: true, port: 80, bind: '0.0.0.0' };
    this.svc.nginx.cfg = this.nginxRead().cfg;
  };
  P.nginxRead = function () {                         // -> { cfg: { headers, tokens, root, index }, err: '…' }
    var f = this.node('/etc/nginx/sites-available/default'), path = '/etc/nginx/sites-enabled/default', cfg = { headers: [], tokens: true, root: '/var/www/html', index: ['index.html'] }, depth = 0, err = null, pending = null;
    if (!f || f.t !== 'f') return { cfg: cfg, err: 'nginx: [emerg] open() "' + path + '" failed (2: No such file or directory)' };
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
      var self = this, ring = this.gpgRing || (this.gpgRing = {}), cmd = null, rest = [], i, a, out = [], k, sig, data, key, made = function () { if (!self.node('~/.gnupg')) { self.node(HOME).kids['.gnupg'] = sd({}, oct('700')); out.push("gpg: directory '" + HOME + "/.gnupg' created", "gpg: keybox '" + HOME + "/.gnupg/pubring.kbx' created"); } };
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
        k = keys(ring).filter(function (f) { return !rest.length || ring[f].uid.toLowerCase().indexOf(rest[0].toLowerCase()) >= 0 || f.indexOf(rest[0].replace(/\s+/g, '').toUpperCase()) >= 0; });
        return k.length ? (cmd === '--list-keys' ? HOME + '/.gnupg/pubring.kbx\n' + '-'.repeat(HOME.length + 19) + '\n' : '') + k.map(function (f) { return 'pub   ed25519 ' + ring[f].made + ' [SC]\n      ' + (cmd === '--fingerprint' ? spaced(f) : f) + '\nuid           [ unknown] ' + ring[f].uid + '\n'; }).join('\n') : '';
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
  /* ── commands: tests inside scripts, archives, timed jobs and logs ── */
  Object.assign(CMDS, {
    '[': function (args, stdin, res, name) {
      var self = this, a = args.slice(), end = name === '[[' ? ']]' : ']', not = false, r, n;
      var num = function (x) { if (!/^\s*-?\d+\s*$/.test(x)) throw new Fail('bash: ' + name + ': ' + x + ': integer expression expected', 2); return parseInt(x, 10); };
      if (name !== 'test') { if (a[a.length - 1] !== end) throw new Fail('bash: ' + name + ': missing `' + end + '\'', 2); a.pop(); }
      while (a[0] === '!') { not = !not; a.shift(); }
      if (a.length === 0) r = false;
      else if (a.length === 1) r = a[0] !== '';
      else if (a.length === 2) {
        n = /^-[edfrwxs]$/.test(a[0]) ? this.node(a[1]) : null;
        if (a[0] === '-z') r = a[1] === '';
        else if (a[0] === '-n') r = a[1] !== '';
        else if (a[0] === '-e') r = !!n;
        else if (a[0] === '-f') r = !!n && n.t === 'f';
        else if (a[0] === '-d') r = !!n && n.t === 'd';
        else if (a[0] === '-s') r = !!n && n.t === 'f' && n.data !== '';
        else if (a[0] === '-r') r = !!n && self.can(n, 'r');
        else if (a[0] === '-w') r = !!n && self.can(n, 'w');
        else if (a[0] === '-x') r = !!n && self.can(n, 'x');
        else throw new Fail('bash: ' + name + ': ' + a[0] + ': unary operator expected', 2);
      } else if (a.length === 3) {
        if (a[1] === '=' || a[1] === '==') r = a[0] === a[2];
        else if (a[1] === '!=') r = a[0] !== a[2];
        else if (a[1] === '-eq') r = num(a[0]) === num(a[2]);
        else if (a[1] === '-ne') r = num(a[0]) !== num(a[2]);
        else if (a[1] === '-lt') r = num(a[0]) < num(a[2]);
        else if (a[1] === '-le') r = num(a[0]) <= num(a[2]);
        else if (a[1] === '-gt') r = num(a[0]) > num(a[2]);
        else if (a[1] === '-ge') r = num(a[0]) >= num(a[2]);
        else throw new Fail('bash: ' + name + ': ' + a[1] + ': binary operator expected', 2);
      } else throw new Fail('bash: ' + name + ': too many arguments', 2);
      if (r === not) throw new Fail('', 1);
      return '';
    },
    read: function (args, stdin) {
      var self = this, names = args.filter(function (a) { return a !== '-r'; }), line, parts, sep = has(this.env, 'IFS') && this.env.IFS !== '' ? new RegExp('[' + rx(this.env.IFS) + ']') : /\s+/;
      if (stdin !== null && stdin !== undefined) line = lines(stdin)[0];
      else if (this.inq) line = this.inq.shift();
      else throw new Fail('bash: read: nobody is there to type on this practice machine. Feed it a file instead: while read line; do echo "$line"; done < notes.txt');
      if (!names.length) names = ['REPLY'];
      if (line === undefined) { names.forEach(function (n) { self.env[n] = ''; }); throw new Fail('', 1); }
      if (names.length === 1) { this.env[names[0]] = line.trim(); return ''; }
      parts = line.trim().split(sep);
      names.forEach(function (n, k) { self.env[n] = k < names.length - 1 ? (parts[k] || '') : parts.slice(k).join(has(self.env, 'IFS') && self.env.IFS ? self.env.IFS.charAt(0) : ' '); });
      return '';
    },
    'break': function (args, stdin, res, name) { if (!this.loops) throw new Fail('bash: ' + name + ': only meaningful in a `for\', `while\', or `until\' loop', 0); this.flow = { t: name }; return ''; },
    basename: function (args) { if (!args.length) throw new Fail('basename: missing operand'); var b = args[0].replace(/\/+$/, '').split('/').pop(); if (args[1] && b !== args[1] && b.slice(-args[1].length) === args[1]) b = b.slice(0, -args[1].length); return b + '\n'; },
    dirname: function (args) { if (!args.length) throw new Fail('dirname: missing operand'); var p = args[0].replace(/\/+$/, ''), i = p.lastIndexOf('/'); return (i < 0 ? '.' : i === 0 ? '/' : p.slice(0, i)) + '\n'; },
    tar: function (args, stdin, res) {
      var self = this, a = args.slice(), f = {}, file, dir = null, rest = [], first = true, x, entries = [], n, out = [], base, at, d;
      if (!a.length) throw new Fail('tar: say what to do: -c to create, -t to list or -x to extract\nTry \'man tar\' for more information.', 2);
      while (a.length) {
        x = a.shift();
        if (first || (x.charAt(0) === '-' && x.length > 1)) x.replace(/^-/, '').split('').forEach(function (c) { if (c === 'f') file = a.shift(); else if (c === 'C') dir = a.shift(); else if ('cxtzv'.indexOf(c) >= 0) f[c] = 1; else throw new Fail("tar: invalid option -- '" + c + "'\nTry 'man tar' for more information.", 2); });
        else rest.push(x);
        first = false;
      }
      if (!f.c && !f.x && !f.t) throw new Fail('tar: say what to do: -c to create, -t to list or -x to extract', 2);
      if (file === undefined) throw new Fail('tar: give the archive’s name after -f, as in: tar -czf backup.tar.gz documents', 2);
      if (f.c) {
        if (!rest.length) throw new Fail('tar: Cowardly refusing to create an empty archive', 2);
        this.writable(file, 'tar');
        rest.forEach(function (p) {
          var shown = p.replace(/\/+$/, '');
          if (shown.charAt(0) === '/') { res.err.push("tar: Removing leading `/' from member names"); shown = shown.replace(/^\/+/, ''); }
          (function walk(node, path, real) {
            if (real === self.abs(file)) return;                                        // an archive never swallows itself
            if (node.t === 'f' && !self.can(node, 'r')) { res.err.push('tar: ' + path + ': Cannot open: Permission denied'); res.code = 2; return; }
            entries.push(node.t === 'd' ? { p: path, t: 'd', m: node.mode } : { p: path, t: 'f', m: node.mode, d: node.data });
            if (node.t === 'd') keys(node.kids).forEach(function (k) { walk(node.kids[k], path + '/' + k, real + '/' + k); });
          })(self.get(p, 'tar', p + ': Cannot stat'), shown, self.abs(p));
        });
        this.write(file, TAR + (f.z ? 'z' : '-') + b64enc(JSON.stringify(entries)) + '\n', false, 'tar');
        return f.v ? unlines(entries.map(function (e) { return e.p + (e.t === 'd' ? '/' : ''); })) : '';
      }
      n = this.get(file, 'tar', file + ': Cannot open');
      if (n.t !== 'f' || n.data.indexOf(TAR) !== 0) throw new Fail('tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors', 2);
      try { entries = JSON.parse(b64dec(n.data.slice(TAR.length + 1).trim())); } catch (e) { throw new Fail('tar: Unexpected EOF in archive', 2); }
      if (rest.length) entries = entries.filter(function (e) { return rest.some(function (r) { r = r.replace(/\/+$/, ''); return e.p === r || e.p.indexOf(r + '/') === 0; }); });
      if (f.t) return unlines(entries.map(function (e) { return e.p + (e.t === 'd' ? '/' : ''); }));
      base = dir === null ? this.cwd : this.abs(dir);
      d = this.get(base, 'tar', (dir === null ? '.' : dir) + ': Cannot open');
      if (d.t !== 'd') throw new Fail('tar: ' + dir + ': Cannot open: Not a directory', 2);
      entries.forEach(function (e) {
        var to = base + '/' + e.p, parts = e.p.split('/'), k, p = base, node;
        for (k = 0; k < parts.length - (e.t === 'd' ? 0 : 1); k++) {                    // make the folders on the way
          p += '/' + parts[k]; node = self.node(p);
          if (node) continue;
          at = self.parent(p); node = self.node(at.dir);
          if (!self.can(node, 'w')) throw new Fail('tar: ' + e.p + ': Cannot mkdir: Permission denied', 2);
          node.kids[at.name] = D({}, e.t === 'd' && k === parts.length - 1 ? e.m : 493, self.su ? 'root' : USER); node.kids[at.name].mt = NOW;
        }
        if (e.t === 'f') { self.write(to, e.d, false, 'tar'); self.node(to).mode = e.m; }
        if (f.v) out.push(e.p + (e.t === 'd' ? '/' : ''));
      });
      return unlines(out);
    },
    crontab: function (args, stdin) {
      var self = this, user = this.su ? 'root' : USER, dir = this.node('/var/spool/cron/crontabs'), o = parse(args, 'crontab', 'lre', 'u'), text, bad = null, src;
      var limits = [[0, 59, 'minute'], [0, 23, 'hour'], [1, 31, 'day-of-month'], [1, 12, 'month'], [0, 7, 'day-of-week']];
      var okField = function (f, lo, hi, names) { return f.split(',').every(function (part) { var m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part); if (!m) return names && /^[A-Za-z]{3}$/.test(part); if (m[2] !== undefined && (+m[2] < lo || +m[2] > hi)) return false; if (m[3] !== undefined && (+m[3] < lo || +m[3] > hi || +m[3] < +m[2])) return false; return m[4] === undefined || +m[4] >= 1; }); };
      if (!dir) throw new Fail('crontab: the cron folder is missing from this machine');
      if (o.f.u) { if (!this.su && o.f.u !== USER) throw new Fail('must be privileged to use -u'); user = o.f.u; }
      if (o.f.e) throw new Fail('crontab: there’s no text editor on this practice machine. Put the jobs in a file, and load it: crontab jobs.txt');
      if (o.f.l) { if (!dir.kids[user]) throw new Fail('no crontab for ' + user); return dir.kids[user].data; }
      if (o.f.r) { if (!dir.kids[user]) throw new Fail('no crontab for ' + user); delete dir.kids[user]; return ''; }
      if (!o.rest.length) throw new Fail('crontab: usage: crontab file, crontab -l to list, crontab -r to remove');
      src = o.rest[0];
      text = src === '-' ? this.input([], stdin, 'crontab') : this.read(src, 'crontab');
      lines(text).forEach(function (l, k) {
        var p = l.trim().split(/\s+/), j;
        if (bad || !l.trim() || l.trim().charAt(0) === '#' || /^[A-Za-z_]\w*\s*=/.test(l.trim())) return;
        if (/^@(reboot|hourly|daily|midnight|weekly|monthly|yearly|annually)$/.test(p[0])) { if (p.length < 2) bad = [k + 1, 'command']; return; }
        for (j = 0; j < 5; j++) if (p[j] === undefined || !okField(p[j], limits[j][0], limits[j][1], j > 2)) { bad = [k + 1, limits[j][2]]; return; }
        if (p.length < 6) bad = [k + 1, 'command'];
      });
      if (bad) throw new Fail('"' + src + '":' + bad[0] + ': bad ' + bad[1] + '\nerrors in crontab file, can\'t install.');
      dir.kids[user] = F(text.replace(/\n*$/, '\n'), oct('600'), user, 'crontab'); dir.kids[user].mt = NOW;
      return '';
    },
    journalctl: function (args) {
      var o = parse(args, 'journalctl', 'rfxe', 'un', { '--no-pager': 'x' }), unit = (o.f.u || '').replace(/\.service$/, ''), tag = unit === 'ssh' ? 'sshd' : unit, n, ls = [], self = this;
      if (o.f.f) throw new Fail('journalctl: following a log as it grows isn’t available on this practice machine');
      ['/var/log/syslog', '/var/log/auth.log'].forEach(function (p) { var node = self.node(p); if (node && self.can(node, 'r')) ls = ls.concat(lines(node.data)); });
      ls.sort(function (a, b) { return a.slice(0, 15) < b.slice(0, 15) ? -1 : a.slice(0, 15) > b.slice(0, 15) ? 1 : 0; });
      ls = ls.concat(this.journal);
      if (unit) ls = ls.filter(function (l) { return new RegExp(' ' + rx(tag) + '(\\[\\d+\\])?:').test(l) || (l.indexOf(' systemd[1]: ') > 0 && l.indexOf(' ' + unit + '.service') > 0); });
      if (o.f.n !== undefined) { n = parseInt(o.f.n, 10); if (isNaN(n)) throw new Fail('journalctl: -n needs a number of lines'); ls = n > 0 ? ls.slice(-n) : []; }
      if (o.f.r) ls.reverse();
      return ls.length ? unlines(ls) : '-- No entries --\n';
    },
  });

  /* ── commands: accounts, keys and reaching other machines ── */
  Object.assign(CMDS, {
    useradd: function (args) {
      var o = parse(args, 'useradd', 'mM', 'sGdc'), name = o.rest[0], a = this.acct(), id, self = this, home;
      if (!name) throw new Fail('Usage: useradd [options] LOGIN\n  -m   make a home folder as well');
      needRoot(this, 'useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.');
      if (!/^[a-z_][a-z0-9_-]*$/.test(name)) throw new Fail("useradd: invalid user name '" + name + "': use only lower case letters, digits, - and _", 3);
      if (has(a.u, name)) throw new Fail("useradd: user '" + name + "' already exists", 9);
      (o.f.G ? o.f.G.split(',') : []).forEach(function (g) { if (!has(a.g, g)) throw new Fail("useradd: group '" + g + "' does not exist", 6); });
      id = nextId(a); home = o.f.d || '/home/' + name;
      this.node('/etc/passwd').data += name + ':x:' + id + ':' + id + ':' + (o.f.c || '') + ':' + home + ':' + (o.f.s || '/bin/sh') + '\n';
      if (!has(a.g, name)) this.node('/etc/group').data += name + ':x:' + id + ':\n';
      if (this.node('/etc/shadow')) this.node('/etc/shadow').data += name + ':!:20063:0:99999:7:::\n';
      (o.f.G ? o.f.G.split(',') : []).forEach(function (g) { self.member(g, name, true); });
      if (o.f.m && !this.node(home)) { var at = this.parent(home), d = this.node(at.dir); if (d && d.t === 'd') { d.kids[at.name] = D({}, oct('750'), name, name); d.kids[at.name].mt = NOW; } }
      return '';
    },
    groupadd: function (args) {
      var name = args.filter(function (x) { return x.charAt(0) !== '-'; })[0], a = this.acct();
      if (!name) throw new Fail('Usage: groupadd [options] GROUP');
      needRoot(this, 'groupadd: Permission denied.\ngroupadd: cannot lock /etc/group; try again later.');
      if (has(a.g, name)) throw new Fail("groupadd: group '" + name + "' already exists", 9);
      this.node('/etc/group').data += name + ':x:' + nextId(a) + ':\n';
      return '';
    },
    usermod: function (args) {
      var o = parse(args, 'usermod', 'a', 'Gs'), name = o.rest[0], a = this.acct(), self = this, want;
      if (!name || o.f.G === undefined) throw new Fail('Usage: usermod -aG GROUP LOGIN\n  -aG   add the user to a group, keeping the groups they have');
      needRoot(this, 'usermod: Permission denied.\nusermod: cannot lock /etc/passwd; try again later.');
      if (!has(a.u, name)) throw new Fail("usermod: user '" + name + "' does not exist", 6);
      want = o.f.G.split(',').filter(Boolean);
      want.forEach(function (g) { if (!has(a.g, g)) throw new Fail("usermod: group '" + g + "' does not exist", 6); });
      if (!o.f.a) keys(a.g).forEach(function (g) { if (want.indexOf(g) < 0) self.member(g, name, false); });      // without -a, -G replaces the list: a well-known trap
      want.forEach(function (g) { self.member(g, name, true); });
      return '';
    },
    userdel: function (args) {
      var o = parse(args, 'userdel', 'rf', '', { '--force': 'f', '--remove': 'r' }), name = o.rest[0], a = this.acct(), self = this, drop = function (p, test) { var n = self.node(p); if (n) n.data = unlines(lines(n.data).filter(function (l) { return !test(l); })); };
      if (!name) throw new Fail('Usage: userdel [options] LOGIN\n  -r   remove the home folder as well');
      needRoot(this, 'userdel: Permission denied.\nuserdel: cannot lock /etc/passwd; try again later.');
      if (!has(a.u, name)) throw new Fail("userdel: user '" + name + "' does not exist", 6);
      if (name === USER || name === 'root') throw new Fail('userdel: user ' + name + ' is currently used by process 1201', 8);
      if (a.u[name].uid === 0 && !o.f.f) throw new Fail('userdel: user ' + name + ' is currently used by process 1', 8);      // root's own user ID: everything root runs counts as this account's, so only -f will do it
      keys(a.g).forEach(function (g) { self.member(g, name, false); });
      drop('/etc/passwd', function (l) { return l.split(':')[0] === name; });
      drop('/etc/shadow', function (l) { return l.split(':')[0] === name; });
      drop('/etc/group', function (l) { var p = l.split(':'); return p[0] === name && !p[3]; });
      if (o.f.r) { var at = this.parent(a.u[name].home), d = this.node(at.dir); if (d && d.kids[at.name]) delete d.kids[at.name]; }
      return '';
    },
    adduser: function () { throw new Fail('adduser: this one asks questions as it goes, which this practice machine can’t answer. Use: sudo useradd -m name'); },
    chgrp: function (args) {
      var self = this, o = parse(args, 'chgrp', 'R'), g = o.rest[0], files = o.rest.slice(1), a = this.acct();
      if (!g || !files.length) throw new Fail('chgrp: missing operand');
      if (!has(a.g, g)) throw new Fail("chgrp: invalid group: '" + g + "'");
      files.forEach(function (p) {
        var n = self.get(p, 'chgrp', "cannot access '" + p + "'");
        if (!self.su && !(n.own === USER && GROUPS.indexOf(g) >= 0)) throw new Fail("chgrp: changing group of '" + p + "': Operation not permitted");
        (function walk(x) { x.grp = g; if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
      });
      return '';
    },
    'ssh-keygen': function (args) {
      var o = parse(args, 'ssh-keygen', 'q', 'tfNCb'), type = o.f.t || 'ed25519', file = o.f.f || '~/.ssh/id_' + type, dir = this.node('~/.ssh'), home = this.node(HOME), full = this.abs(file);
      if (['ed25519', 'rsa', 'ecdsa'].indexOf(type) < 0) throw new Fail('unknown key type ' + type);
      if (this.node(file)) throw new Fail(full + ' already exists.\nOverwrite (y/n)? Nobody can answer on this practice machine, so the key was left as it is.');
      if (!dir && full.indexOf(HOME + '/.ssh/') === 0) { home.kids['.ssh'] = sd({}, oct('700')); home.kids['.ssh'].mt = NOW; }
      this.write(file, '-----BEGIN OPENSSH PRIVATE KEY-----\n(the private half of the key: it never leaves this machine)\n-----END OPENSSH PRIVATE KEY-----\n', false, 'ssh-keygen'); this.node(file).mode = oct('600');
      this.write(file + '.pub', 'ssh-' + type + ' AAAAC3NzaC1lZDI1NTE5AAAAIL' + sha256(full + type).slice(0, 38) + ' ' + (o.f.C || USER + '@' + HOST) + '\n', false, 'ssh-keygen');
      return o.f.q ? '' : 'Generating public/private ' + type + ' key pair.\nYour identification has been saved in ' + full + '\nYour public key has been saved in ' + full + '.pub\nThe key fingerprint is:\nSHA256:' + b64enc(sha256(full)).slice(0, 43) + ' ' + (o.f.C || USER + '@' + HOST) + '\n';
    },
    'ssh-copy-id': function (args) {
      var o = parse(args, 'ssh-copy-id', '', 'ip'), r = this.remote(o.rest[0], 'ssh-copy-id', true), pubs = keys((this.node('~/.ssh') || { kids: {} }).kids).filter(function (k) { return /\.pub$/.test(k); });
      if (o.f.i && !this.node(o.f.i)) throw new Fail('/usr/bin/ssh-copy-id: ERROR: failed to open ID file \'' + o.f.i + '\': No such file');
      if (!o.f.i && !pubs.length) throw new Fail('/usr/bin/ssh-copy-id: ERROR: No identities found');
      r.h.keys = r.h.keys || {}; r.h.keys[r.user] = true;
      return '\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh \'' + r.user + '@' + r.host + '\'"\nand check to make sure that only the key(s) you wanted were added.\n';
    },
    ssh: function (args) {
      var cut = 0, o, r, cmd, f, dir, list;
      while (cut < args.length && args[cut].charAt(0) === '-') cut += /^-[ipoL]$/.test(args[cut]) ? 2 : 1;      // ssh's own options stop at the machine's name: what follows is the command to run there
      o = parse(args.slice(0, cut + 1), 'ssh', 'vqTNf', 'ipoL'); o.rest = o.rest.concat(args.slice(cut + 1));
      r = this.remote(o.rest[0], 'ssh'); cmd = o.rest.slice(1).join(' ').trim().split(/\s+/); f = r.h.files;
      var fwd = o.f.L || (r.cfg && r.cfg.localforward ? r.cfg.localforward.replace(/\s+/, ':') : null), t, self = this;
      if (fwd && !o.rest[1]) {                           // ssh -f -N -L 8080:localhost:5000 nas: a tunnel, left open in the background
        t = /^(?:(?:localhost|127\.0\.0\.1):)?(\d+):([\w.-]+):(\d+)$/.exec(fwd);
        if (!t) throw new Fail('Bad local forwarding specification \'' + fwd + '\'', 255);
        if (!o.f.f || !o.f.N) throw new Fail('ssh: this practice machine can’t hold a session open. To leave the tunnel open in the background, add -f -N: ssh -f -N -L ' + fwd + ' ' + o.rest[0], 255);
        if (this.listening().some(function (l) { return l.port === +t[1]; })) throw new Fail('bind [127.0.0.1]:' + t[1] + ': Address already in use\nchannel_setup_fwd_listener_tcpip: cannot listen to port: ' + t[1] + '\nCould not request local forwarding.', 255);
        this.lastPid = (this.lastPid || 2400) + 1;
        this.procs.push({ pid: this.lastPid, user: USER, cpu: 0.0, mem: 0.1, cmd: 'ssh ' + args.join(' '), tunnel: { lport: +t[1], rhost: t[2], rport: +t[3], h: r.h } });
        return '';
      }
      if (!o.rest[1]) throw new Fail('ssh: this practice machine can’t hold a session open on another computer. Give it one command to run there: ssh ' + (r.cfg ? o.rest[0] : r.user + '@' + r.host) + ' hostname');
      if (cmd[0] === 'hostname') return r.host.split('.')[0] + '\n';
      if (cmd[0] === 'whoami') return r.user + '\n';
      if (cmd[0] === 'uptime') return ' 10:30:02 up 41 days,  6:02,  0 users,  load average: 0.00, 0.01, 0.00\n';
      if (cmd[0] === 'uname') return 'Linux\n';
      if (cmd[0] === 'pwd') return '/home/' + r.user + '\n';
      if (cmd[0] === 'df') return 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/md0        3.6T  1.2T  2.4T  34% /\n';
      if (cmd[0] === 'ls') {
        dir = (cmd.filter(function (c, k) { return k > 0 && c.charAt(0) !== '-'; })[0] || '').replace(/^~\/?/, '').replace(/\/+$/, '');
        list = {}; keys(f).forEach(function (p) { if (dir && p === dir) list[p.split('/').pop()] = 1; else if (!dir || p.indexOf(dir + '/') === 0) list[p.slice(dir ? dir.length + 1 : 0).split('/')[0]] = 1; });
        if (!keys(list).length && dir) throw new Fail("ls: cannot access '" + dir + "': No such file or directory", 2);
        return unlines(keys(list));
      }
      if (cmd[0] === 'curl' || cmd[0] === 'nc') {         // from over there, knock on a port of this machine
        var url = cmd.filter(function (c, k) { return k > 0 && c.charAt(0) !== '-' && !/^\d+$/.test(c); })[0] || '', m = /^(?:http:\/\/)?([^\/:]+)(?::(\d+))?/.exec(url), port, found, page, quiet = cmd.indexOf('-s') >= 0;
        port = cmd[0] === 'nc' ? +cmd[cmd.length - 1] : m && m[2] ? +m[2] : 80;
        if (!m || ['192.168.1.42', 'loop', 'loop.home'].indexOf(m[1]) < 0 || !port) throw new Fail(cmd[0] + ': from the other machine, this practice can only reach back to this one: ' + (cmd[0] === 'nc' ? 'nc -zv 192.168.1.42 8080' : 'curl -s http://192.168.1.42:8080'), 2);
        found = this.knock(port, r.h.ip);
        if (cmd[0] === 'nc') {
          if (found === 'open') return 'Connection to 192.168.1.42 ' + port + ' port [tcp/*] succeeded!\n';
          throw new Fail('nc: connect to 192.168.1.42 port ' + port + ' (tcp) ' + (found === 'silent' ? 'timed out: Operation now in progress' : 'failed: Connection refused'));
        }
        if (found === 'silent') throw new Fail(quiet ? '' : 'curl: (28) Failed to connect to 192.168.1.42 port ' + port + ' after 5000 ms: Timeout was reached', 28);
        if (found === 'refused') throw new Fail(quiet ? '' : 'curl: (7) Failed to connect to 192.168.1.42 port ' + port + ': Connection refused', 7);
        found = this.listening().filter(function (x) { return x.port === port; })[0]; page = this.svc[found.name] && this.svc[found.name].root ? this.node(this.svc[found.name].root + '/index.html') : null;
        return page && page.t === 'f' ? page.data : '<!doctype html>\n<title>' + found.name + '</title>\n<h1>' + found.name + '</h1>\n';
      }
      if (cmd[0] === 'cat') { dir = (cmd[1] || '').replace(/^~\//, ''); if (!has(f, dir)) throw new Fail('cat: ' + (cmd[1] || '') + ': No such file or directory'); return f[dir].indexOf(TAR) === 0 ? '(compressed data)\n' : f[dir]; }
      throw new Fail('bash: ' + cmd[0] + ': the other machine in this practice only knows a few commands: hostname, whoami, uptime, df, ls, cat, and curl or nc aimed back at this one', 127);
    },
    scp: function (args) {
      var self = this, o = parse(args, 'scp', 'rqpC', 'iP'), srcs = o.rest.slice(0, -1), dst = o.rest[o.rest.length - 1], far = function (x) { return /^[^\/:]+:/.test(x || ''); }, r, path, isDir;
      if (o.rest.length < 2) throw new Fail('usage: scp file user@host:folder/');
      if (far(dst) === srcs.some(far)) throw new Fail('scp: one side has to be on another machine, written user@host:path');
      if (far(dst)) {
        r = this.remote(dst.slice(0, dst.indexOf(':')), 'scp'); path = dst.slice(dst.indexOf(':') + 1).replace(/^~\/?/, '');
        isDir = path === '' || /\/$/.test(path) || keys(r.h.files).some(function (p) { return p.indexOf(path.replace(/\/+$/, '') + '/') === 0; }) || srcs.length > 1;
        srcs.forEach(function (s) {
          var n = self.get(s, 'scp', s);
          if (n.t === 'd') throw new Fail('scp: ' + s + ': not a regular file\nTo send a folder, pack it into one file with tar first.');
          r.h.files[isDir ? (path.replace(/\/+$/, '') ? path.replace(/\/+$/, '') + '/' : '') + self.parent(s).name : path] = self.read(s, 'scp');
        });
        return '';
      }
      srcs.forEach(function (s) {
        var name, dn = self.node(dst);
        r = self.remote(s.slice(0, s.indexOf(':')), 'scp'); path = s.slice(s.indexOf(':') + 1).replace(/^~\/?/, '');
        if (!has(r.h.files, path)) throw new Fail('scp: ' + path + ': No such file or directory');
        name = path.split('/').pop();
        self.write(dn && dn.t === 'd' ? dst.replace(/\/+$/, '') + '/' + name : dst, r.h.files[path], false, 'scp');
      });
      return '';
    },
    ipcalc: function (args) {
      var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(args[0] || ''), bits, ip, mask, net, bc, dot = function (n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); };
      if (!m || [m[1], m[2], m[3], m[4]].some(function (x) { return +x > 255; }) || (m[5] !== undefined && +m[5] > 32)) throw new Fail('ipcalc: give it an address and a prefix, such as 192.168.1.130/26');
      bits = m[5] === undefined ? 24 : +m[5]; ip = ((+m[1] << 24) | (+m[2] << 16) | (+m[3] << 8) | +m[4]) >>> 0;
      mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0; net = (ip & mask) >>> 0; bc = (net | (~mask >>> 0)) >>> 0;
      return 'Address:   ' + dot(ip) + '\nNetmask:   ' + dot(mask) + ' = ' + bits + '\nNetwork:   ' + dot(net) + '/' + bits + '\n' + (bits >= 31 ? '' : 'HostMin:   ' + dot(net + 1) + '\nHostMax:   ' + dot(bc - 1) + '\nBroadcast: ' + dot(bc) + '\n') + 'Hosts/Net: ' + (bits >= 31 ? (bits === 31 ? 2 : 1) : bc - net - 1) + '\n';
    },
    nc: function (args, stdin, res) {
      var o = parse(args, 'nc', 'zvu', 'w'), host = o.rest[0], port = +o.rest[1], r, state, h, open, names = { 22: 'ssh', 53: 'domain', 80: 'http', 443: 'https', 445: 'microsoft-ds', 631: 'ipp', 9100: 'jetdirect' }, self = this;
      if (!o.f.z) throw new Fail('nc: on this practice machine nc only tests whether a port is open: nc -zv host port');
      if (!host || !port) throw new Fail('usage: nc -zv host port');
      r = this.resolve(host);
      if (r.fail) throw new Fail('nc: getaddrinfo for host "' + host + '" port ' + port + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'));
      state = this.reach(r.ip);
      if (r.ip === '127.0.0.1' || r.ip === '192.168.1.42') open = this.listening().map(function (l) { return l.port; });
      else {
        if (state !== 'ok') throw new Fail('nc: connect to ' + host + ' (' + r.ip + ') port ' + port + ' (tcp) ' + (state === 'nonet' ? 'failed: Network is unreachable' : 'timed out: Operation now in progress'));
        h = this.hostByIp(r.ip); open = !h ? (has(self.net.dns, r.ip) ? [53] : []) : (h.ports || []).concat(h.web ? [80] : [], h.web && h.web.https ? [443] : [], h.ssh ? [22] : []);
      }
      if (open.indexOf(port) < 0) throw new Fail('nc: connect to ' + host + ' (' + r.ip + ') port ' + port + ' (tcp) failed: Connection refused');
      return 'Connection to ' + host + ' (' + r.ip + ') ' + port + ' port [tcp/' + (names[port] || '*') + '] succeeded!\n';
    },
  });

  /* ── commands: the shell’s own words for scripts, links, comparing files, and jobs in the background ── */
  var runLines = function (sim, text) {                  // run a file's lines in this very shell, as source does
    var out = [];
    if (++sim.depth > 6) { sim.depth--; throw new Fail('bash: files are sourcing each other too deeply'); }
    try { chunks(lines(text)).some(function (c) { var o = sim.exec(c.join('\n')); sim.hist.pop(); if (o !== '') out.push(o); return !!sim.flow; }); } finally { sim.depth--; }
    return out.length ? out.join('\n') + '\n' : '';
  };
  /* The lines two files share, in order: the longest run of them. Everything else is what diff reports. */
  var common = function (a, b) {
    var n = a.length, m = b.length, t = [], i, j, pairs = [];
    for (i = 0; i <= n; i++) { t.push([]); for (j = 0; j <= m; j++) t[i].push(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    i = 0; j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return pairs;
  };
  var SIGNALS = { HUP: 1, INT: 2, KILL: 9, TERM: 15, STOP: 19, CONT: 18 };
  var jobLine = function (j, state, last) { return '[' + j.id + ']' + (last ? '+' : '-') + '  ' + padR(state, 24) + j.cmd + (state === 'Running' ? ' &' : ''); };
  Object.assign(CMDS, {
    local: function (args) {
      var self = this;
      if (!this.locals) throw new Fail('bash: local: can only be used in a function');
      args.forEach(function (a) {
        var m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a);
        if (!m) throw new Fail("bash: local: `" + a + "': not a valid identifier");
        if (!has(self.locals, m[1])) self.locals[m[1]] = has(self.env, m[1]) ? self.env[m[1]] : undefined;
        self.env[m[1]] = m[2] === undefined ? '' : m[2];
      });
      return '';
    },
    'return': function (args) {
      var c = args[0] === undefined ? this.status : parseInt(args[0], 10);
      if (!this.locals) throw new Fail('bash: return: can only `return\' from a function');
      if (isNaN(c)) throw new Fail('bash: return: ' + args[0] + ': numeric argument required', 2);
      this.flow = { t: 'return', code: c & 255 };
      return '';
    },
    /* getopts: one option at a time from the script's arguments, for a while loop with a case inside. OPTIND says which argument is next. */
    getopts: function (args, stdin, res) {
      var self = this, spec, name, list, silent, ind, arg, c, k, who = this.inScript ? (this.env[0] || 'bash') : 'bash';
      if (args.length < 2) throw new Fail('getopts: usage: getopts optstring name [arg ...]', 2);
      spec = args[0]; name = args[1]; list = args.length > 2 ? args.slice(2) : this.args; silent = spec.charAt(0) === ':'; if (silent) spec = spec.slice(1);
      if (!/^[A-Za-z_]\w*$/.test(name)) throw new Fail("bash: getopts: `" + name + "': not a valid identifier");
      ind = parseInt(this.env.OPTIND || '1', 10) || 1; delete this.env.OPTARG;
      var stop = function () { self.env[name] = '?'; self.optpos = 1; res.code = 1; return ''; };
      var step = function () { if (self.optpos >= arg.length - 1) { self.optpos = 1; ind++; } else self.optpos++; };
      if (ind > list.length) return stop();
      arg = list[ind - 1];
      if (this.optpos === 1 || this.optpos >= arg.length) {
        this.optpos = 1;
        if (arg === '--') { this.env.OPTIND = String(ind + 1); return stop(); }
        if (arg.charAt(0) !== '-' || arg === '-') return stop();
      }
      c = arg.charAt(this.optpos); k = c === ':' ? -1 : spec.indexOf(c);
      if (k < 0) {
        step(); this.env.OPTIND = String(ind); this.env[name] = '?';
        if (silent) this.env.OPTARG = c; else res.err.push(who + ': illegal option -- ' + c);
        return '';
      }
      if (spec.charAt(k + 1) === ':') {                    // this option takes a value: the rest of this word, or the next word
        if (this.optpos < arg.length - 1) { this.env.OPTARG = arg.slice(this.optpos + 1); this.optpos = 1; ind++; }
        else {
          this.optpos = 1; ind++;
          if (ind > list.length) {
            this.env.OPTIND = String(ind);
            if (silent) { this.env[name] = ':'; this.env.OPTARG = c; } else { this.env[name] = '?'; res.err.push(who + ': option requires an argument -- ' + c); }
            return '';
          }
          this.env.OPTARG = list[ind - 1]; ind++;
        }
        this.env.OPTIND = String(ind); this.env[name] = c; return '';
      }
      step(); this.env.OPTIND = String(ind); this.env[name] = c; return '';
    },
    /* trap 'commands' EXIT: commands to run as the script ends, however it ends. ERR runs them after any command that fails. */
    trap: function (args) {
      var self = this, cmd, out = [];
      if (!args.length || args[0] === '-p') return unlines(keys(this.traps).map(function (k) { return "trap -- '" + self.traps[k] + "' " + k; }));
      if (args.length < 2) throw new Fail('trap: usage: trap [-p] [command signal_spec ...]', 2);
      cmd = args[0];
      args.slice(1).forEach(function (sig) {
        var s = sig.toUpperCase().replace(/^SIG/, '');
        if (s === '0') s = 'EXIT';
        if (!/^(EXIT|ERR|INT|TERM|HUP)$/.test(s)) throw new Fail('bash: trap: ' + sig + ': invalid signal specification');
        if (cmd === '-') delete self.traps[s]; else self.traps[s] = cmd;
      });
      return unlines(out);
    },
    /* mktemp: a new, empty file (or with -d a folder) under a name nobody else is using, and prints that name. */
    mktemp: function (args, stdin, res) {
      var dir = args.indexOf('-d') >= 0, rest = args.filter(function (a) { return a !== '-d'; }), tpl = rest[0] || '/tmp/tmp.XXXXXXXXXX', n = ++this.tmpn, path, x;
      var ABC = 'k3TfQ9pLx2Wm7Bt4Rc8Yn6Hv1Ds5Jg0';
      if (/^-/.test(tpl)) throw new Fail('mktemp: this practice machine knows mktemp, mktemp -d, and a name ending in X’s, such as mktemp /tmp/report.XXXXXX');
      if (!/XXX$/.test(tpl)) throw new Fail("mktemp: too few X's in template ‘" + tpl + "’");
      path = tpl.replace(/X+$/, function (m) { var s = ''; for (x = 0; x < m.length; x++) s += ABC.charAt((n * 11 + x * 7 + x * x * 3) % ABC.length); return s; });
      if (dir) CMDS.mkdir.call(this, [path], null, res); else this.write(path, '', false, 'mktemp');
      return path + '\n';
    },
    shift: function (args) {
      var self = this, n = args[0] === undefined ? 1 : parseInt(args[0], 10), old = this.args.length, i;
      if (isNaN(n) || n < 0) throw new Fail('bash: shift: ' + args[0] + ': numeric argument required');
      if (n > old) throw new Fail('', 1);
      this.args = this.args.slice(n);
      for (i = 1; i <= old; i++) delete this.env[i];
      this.args.forEach(function (a, k) { self.env[k + 1] = a; });
      return '';
    },
    set: function (args) {
      var self = this, i, a, on;
      for (i = 0; i < args.length; i++) {
        a = args[i]; on = a.charAt(0) === '-';
        if (!/^[-+][euxo]+$/.test(a)) throw new Fail('bash: set: this practice machine knows set -e, set -u, set -x and set -o pipefail (and + in place of - to switch one off)');
        a.slice(1).split('').forEach(function (c) {
          if (c !== 'o') { self.opts[c] = on; return; }
          if (args[i + 1] !== 'pipefail') throw new Fail('bash: set: -o is followed by pipefail on this practice machine');
          self.opts.pipefail = on; i++;
        });
      }
      return '';
    },
    source: function (args, stdin, res, name) {
      if (!args.length) throw new Fail('bash: ' + name + ': filename argument required', 2);
      return runLines(this, this.read(args[0], 'bash'));
    },
    alias: function (args) {
      var self = this, out = [];
      if (!args.length) return unlines(keys(this.alias).map(function (k) { return 'alias ' + k + "='" + self.alias[k] + "'"; }));
      args.forEach(function (a) {
        var m = /^([^=\s]+)=([\s\S]*)$/.exec(a);
        if (m) { self.alias[m[1]] = m[2]; return; }
        if (!has(self.alias, a)) throw new Fail('bash: alias: ' + a + ': not found');
        out.push('alias ' + a + "='" + self.alias[a] + "'");
      });
      return unlines(out);
    },
    unalias: function (args) {
      var self = this;
      args.forEach(function (a) { if (!has(self.alias, a)) throw new Fail('bash: unalias: ' + a + ': not found'); delete self.alias[a]; });
      return '';
    },
    type: function (args, stdin, res) {
      var self = this, out = [];
      args.forEach(function (a) {
        var p;
        if (has(self.alias, a)) out.push(a + " is aliased to `" + self.alias[a] + "'");
        else if (has(self.funcs, a)) out.push(a + ' is a function');
        else if (/^(cd|echo|export|unset|read|local|return|shift|set|source|alias|unalias|type|exit|break|continue|jobs|wait|true|false)$/.test(a)) out.push(a + ' is a shell builtin');
        else if (CMDS[a] && a !== 'sim' && !(OPTIONAL[a] && !self.pkgs[OPTIONAL[a]])) out.push(a + ' is /usr/bin/' + a);
        else if ((p = self.onPath(a))) out.push(a + ' is ' + p);
        else { res.err.push('bash: type: ' + a + ': not found'); res.code = 1; }
      });
      return unlines(out);
    },
    xargs: function (args, stdin, res) {
      var self = this, n = 0, slot = null, words, out = '', i, batch;
      while (args.length && args[0].charAt(0) === '-') {
        if (args[0] === '-n') { n = parseInt(args[1], 10); if (!(n > 0)) throw new Fail('xargs: -n needs a number, such as -n 1'); args = args.slice(2); }
        else if (/^-n\d+$/.test(args[0])) { n = parseInt(args[0].slice(2), 10); args = args.slice(1); }
        else if (args[0] === '-I') { slot = args[1]; if (!slot) throw new Fail('xargs: -I needs a placeholder, such as -I {}'); args = args.slice(2); }
        else if (args[0] === '-r' || args[0] === '-0' || args[0] === '-t') args = args.slice(1);
        else throw new Fail("xargs: this practice machine knows -n and -I");
      }
      if (!args.length) args = ['echo'];
      // with -I each line is one item; without it, every word is
      words = slot ? lines(stdin || '').filter(function (l) { return l.trim() !== ''; }) : String(stdin || '').split(/\s+/).filter(Boolean);
      if (!words.length) return '';
      var go = function (argv) {
        var r = { out: '', err: [], code: 0, piped: true };
        try { out += self.run(argv, null, r) || ''; } catch (e) { if (!(e instanceof Fail)) throw e; if (e.msg) res.err.push(e.msg); r.code = e.code || 1; }
        res.err = res.err.concat(r.err); if (r.code) res.code = 123;
      };
      if (slot) words.forEach(function (w) { go(args.map(function (a) { return a.split(slot).join(w); })); });
      else for (i = 0; i < words.length; i += (n || words.length)) { batch = words.slice(i, i + (n || words.length)); go(args.concat(batch)); }
      return out;
    },
    ln: function (args) {
      var self = this, o = parse(args, 'ln', 'sfvn'), target, name, at, d, old, n;
      if (o.rest.length < 1) throw new Fail('ln: missing file operand');
      if (o.rest.length < 2) throw new Fail("ln: say what to call the link, after what it points at: ln -s target name");
      target = o.rest[0]; name = o.rest[1];
      n = this.node(name, !!o.f.n);                       // -n: if the name is already a link to a folder, replace the link instead of going inside
      if (n && n.t === 'd') name = name.replace(/\/$/, '') + '/' + target.replace(/\/$/, '').split('/').pop();     // into a folder: the link takes the target's own name
      at = this.parent(name); d = this.node(at.dir);
      if (!d || d.t !== 'd') throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': No such file or directory");
      if (!this.can(d, 'w')) throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': Permission denied");
      old = has(d.kids, at.name) ? d.kids[at.name] : null;
      if (old && !o.f.f) throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': File exists");
      if (old && old.t === 'd') throw new Fail("ln: '" + name + "': cannot overwrite directory");
      if (o.f.s) { d.kids[at.name] = LN(target, self.su ? 'root' : USER); return ''; }
      n = this.get(target, 'ln', "failed to access '" + target + "'");
      if (n.t === 'd') throw new Fail("ln: " + target + ": hard link not allowed for directory");
      d.kids[at.name] = n;                                // a hard link: a second name for the very same file
      return '';
    },
    readlink: function (args, stdin, res) {
      var self = this, out = [];
      if (!args.length) throw new Fail('readlink: missing operand');
      args.filter(function (a) { return a.charAt(0) !== '-'; }).forEach(function (p) { var n = self.node(p, true); if (n && n.t === 'l') out.push(args.indexOf('-f') >= 0 ? self.follow(p) : n.to); else res.code = 1; });
      return unlines(out);
    },
    diff: function (args, stdin, res) {
      var o = parse(args, 'diff', 'uq'), a, b, pairs, out = [], i = 0, j = 0, k, x, y, na, nb, range, shown;
      if (o.rest.length !== 2) throw new Fail('diff: give it two files to compare', 2);
      try { a = lines(this.read(o.rest[0], 'diff')); b = lines(this.read(o.rest[1], 'diff')); } catch (e) { if (e instanceof Fail) e.code = 2; throw e; }
      if (a.join('\n') === b.join('\n')) return '';
      res.code = 1;                                       // 1 means the files differ, which isn't an error
      if (o.f.q) return 'Files ' + o.rest[0] + ' and ' + o.rest[1] + ' differ\n';
      pairs = common(a, b).concat([[a.length, b.length]]);
      if (o.f.u) {                                        // one block, the whole of both files, as git shows changes
        out.push('--- ' + o.rest[0], '+++ ' + o.rest[1], '@@ -' + (a.length ? 1 : 0) + ',' + a.length + ' +' + (b.length ? 1 : 0) + ',' + b.length + ' @@');
        pairs.forEach(function (p) { while (i < p[0]) out.push('-' + a[i++]); while (j < p[1]) out.push('+' + b[j++]); if (i < a.length) { out.push(' ' + a[i]); i++; j++; } });
        return unlines(out);
      }
      range = function (from, n) { return n === 0 ? String(from) : n === 1 ? String(from + 1) : (from + 1) + ',' + (from + n); };
      for (k = 0; k < pairs.length; k++) {
        x = pairs[k][0]; y = pairs[k][1]; na = x - i; nb = y - j;
        if (na || nb) {
          shown = range(i, na) + (na && nb ? 'c' : na ? 'd' : 'a') + range(j, nb);
          out.push(shown);
          a.slice(i, x).forEach(function (l) { out.push('< ' + l); });
          if (na && nb) out.push('---');
          b.slice(j, y).forEach(function (l) { out.push('> ' + l); });
        }
        i = x + 1; j = y + 1;
      }
      return unlines(out);
    },
    jobs: function () {
      var self = this;
      return unlines(this.jobs.map(function (j, k) { return jobLine(j, 'Running', k === self.jobs.length - 1); }));
    },
    wait: function () {
      var self = this, out = this.jobs.map(function (j, k) { return jobLine(j, 'Done', k === self.jobs.length - 1); });
      this.procs = this.procs.filter(function (p) { return !p.job; }); this.jobs = [];
      return unlines(out);
    },
    fg: function () {
      if (!this.jobs.length) throw new Fail('bash: fg: current: no such job');
      throw new Fail('bash: fg: this practice terminal can’t hand the screen over to a job. On a real one, fg brings it back to the front, and Ctrl+C then stops it. Here, stop it with kill %' + this.jobs[this.jobs.length - 1].id);
    },
    bg: function () { if (!this.jobs.length) throw new Fail('bash: bg: current: no such job'); return ''; },
    nohup: function (args, stdin, res) {
      if (!args.length) throw new Fail('nohup: missing operand');
      this.pend.push("nohup: ignoring input and appending output to 'nohup.out'");
      this.write('nohup.out', this.run(args, stdin, res) || '', true, 'nohup');
      return '';
    },
    command: function (args, stdin, res) {
      if (args[0] === '-v') { var p = args[1] && (has(this.funcs, args[1]) || has(this.alias, args[1]) ? args[1] : CMDS[args[1]] && args[1] !== 'sim' ? '/usr/bin/' + args[1] : this.onPath(args[1])); if (!p) throw new Fail('', 1); return p + '\n'; }
      if (!args.length) return '';
      return this.run(args, stdin, res);
    }
  });
  CMDS['.'] = CMDS.source;

  /* ── commands: setting the scene for a lesson: only usable in a lesson’s set-up ── */
  Object.assign(CMDS, {
    sim: function (args) {
      var a = args, h, self = this;
      if (a[0] === 'wifi') this.net.wifi = a[1] === 'on';
      else if (a[0] === 'gateway') this.net.gw = a[1] === 'up';
      else if (a[0] === 'internet') this.net.internet = a[1] === 'up';
      else if (a[0] === 'dns') this.net.dns[a[1]] = a[2] === 'up';
      else if (a[0] === 'host') { h = this.net.hosts[a[1]]; if (h) h.up = a[2] === 'up'; }
      else if (a[0] === 'proc') this.procs.push({ pid: +a[1], user: a[2], cpu: +a[3], mem: 1.2, cmd: a.slice(4).join(' ') });
      else if (a[0] === 'service') this.svc[a[1]] = { active: a[3] !== 'off', enabled: a[3] !== 'off', port: +a[2] || 0, bind: '0.0.0.0' };
      else if (a[0] === 'firewall') this.fw.on = a[1] === 'on';
      else if (a[0] === 'disk') this.disk = Math.max(1, Math.min(100, +a[1] || 45));                         // sim disk 92: the main disk is 92% full
      else if (a[0] === 'failed') { h = this.svc[a[1]] || (this.svc[a[1]] = { active: false, enabled: true, port: 0, bind: '0.0.0.0' }); h.active = false; h.failed = true; h = /^\d\d:\d\d:\d\d$/.test(a[2] || '') ? a[2] : '06:00:03'; this.journal.push('Dec  6 ' + h + ' loop systemd[1]: ' + a[1] + '.service: Main process exited, code=exited, status=1/FAILURE'); this.journal.push('Dec  6 ' + h + ' loop systemd[1]: ' + a[1] + ".service: Failed with result 'exit-code'."); }      // sim failed mailer 06:15:10: it stopped at that time
      else if (a[0] === 'upgrades') this.upgradable = a.slice(1);
      else if (a[0] === 'own') { h = this.node(a[2]); if (h) { h.own = a[1]; h.grp = a[1]; h.keep = true; } }
      else if (a[0] === 'net') this.net.far.push({ dst: a[1], via: a[3] });                                // sim net 10.8.0.0/24 via 192.168.1.30: a network that lies beyond another router at home
      else if (a[0] === 'addhost') this.net.hosts[a[1]] = { ip: a[2], up: a[3] !== 'down', ms: 2.6, hops: [], ports: a.slice(3).map(Number).filter(Boolean) };
      else if (a[0] === 'header') { h = this.net.hosts[a[1]]; if (h && h.web) { h.web.headers = (h.web.headers || []).filter(function (x) { return x.split(':')[0] !== a[2]; }); if (a[3]) h.web.headers.push(a[2] + ': ' + a.slice(3).join(' ')); } }      // sim header news.example referrer-policy no-referrer (nothing after the name takes it away)
      else if (a[0] === 'webfile') { h = this.net.hosts[a[1]]; if (h && h.web) { h.web.files = h.web.files || {}; h.web.files[a[2]] = a.slice(3).join(' ').replace(/\\n/g, '\n') + '\n'; } }   // sim webfile loop.example /path "line one\nline two"
      else if (a[0] === 'login') {                                      // sim login root 203.0.113.66 03:12 03:40: a login today, from that address, in `last`
        var mins = function (t) { var q = t.split(':'); return +q[0] * 60 + +q[1]; }, d = mins(a[4]) - mins(a[3]);
        (this.logins = this.logins || LOGINS()).push({ u: a[1], tty: 'pts/1', from: a[2], day: 'Sun Dec  6', at: a[3], end: '- ' + a[4] + '  (' + (d < 600 ? '0' : '') + Math.floor(d / 60) + ':' + (d % 60 < 10 ? '0' : '') + d % 60 + ')', k: 20000 + +a[3].replace(':', '') });
      }
      else if (a[0] === 'release') {                                    // sim release [tampered | swapped | fakekey]: a download, its checksums, their signature and the signing key
        var tar = 'LOOP 2.4.1, as released\n', bad = 'LOOP 2.4.1, with something added\n', mode = a[1] || 'genuine', sums = function (t) { return sha256(t) + '  loop-2.4.1.tar.gz\n'; };
        this.write('~/loop-2.4.1.tar.gz', mode === 'genuine' ? tar : bad, false, 'sim');
        this.write('~/SHA256SUMS', sums(mode === 'genuine' || mode === 'swapped' ? tar : bad), false, 'sim');
        this.write('~/SHA256SUMS.sig', mode === 'fakekey' ? this.gpgSign(FAKE_KEY, sums(bad)) : this.gpgSign(REAL_KEY, sums(tar)), false, 'sim');
        this.write('~/release-key.asc', armour('PUBLIC KEY BLOCK', mode === 'fakekey' ? FAKE_KEY : REAL_KEY), false, 'sim');
      }
      else if (a[0] === 'phone') {                                      // sim phone: the phone's public key, and the settings its WireGuard app shows, waiting for this machine's key
        this.write('~/phone.pub', WG_PHONE + '\n', false, 'sim');
        this.write('~/phone.conf', '[Interface]\nPrivateKey = (kept on the phone)\nAddress = 10.8.0.2/32\nDNS = 192.168.1.1\n\n[Peer]\nPublicKey = SERVER_PUBLIC_KEY\nEndpoint = 203.0.113.77:51820\nAllowedIPs = 192.168.1.0/24, 10.8.0.0/24\n', false, 'sim');
      }
      else if (a[0] === 'stock') { this.api('GET', '/', [], null); this.apiState.stock[+a[1]] = +a[2]; }      // sim stock 2 7: the API now has 7 of product 2
      else if (a[0] === 'order') { this.api('GET', '/', [], null); this.apiState.orders.forEach(function (o) { if (o.id === a[1]) o.status = a[2]; }); }      // sim order A-1002 sent
      else if (a[0] === 'price') { this.api('GET', '/', [], null); (this.apiState.price = this.apiState.price || {})[+a[1]] = +a[2]; }          // sim price 2 4.1
      else if (a[0] === 'txt') { h = this.net.hosts[a[1]]; if (h) { h.rec = h.rec || {}; h.rec.TXT = ['"' + a.slice(2).join(' ') + '"']; } }   // sim txt _dmarc.shop.example v=DMARC1; p=reject
      else if (a[0] === 'server') { h = this.net.hosts[a[1]]; if (h && h.web) h.web.server = a[2]; }                                            // sim server new.shop.example caddy
      else if (a[0] === 'api') { this.api('GET', '/', [], null); this.apiState.down = +a[1]; }               // sim api 503: every request to the API gets that answer
      else if (a[0] === 'ttl') { h = this.net.hosts[a[1]]; if (h) h.ttl = +a[2]; }                     // sim ttl shop.example 300: the record's time to live, as set at the DNS host
      else if (a[0] === 'move' || a[0] === 'expire') {                    // sim move shop.example 203.0.113.50: the DNS host has the new address; sim expire shop.example: caches have caught up
        keys(this.net.hosts).forEach(function (k) { var x = self.net.hosts[k]; if (k === a[1] || (x.rec && x.rec.CNAME && x.rec.CNAME[0] === a[1] + '.')) { if (a[0] === 'move') x.auth = a[2]; else if (x.auth) { var to = self.hostByIp(x.auth); x.ip = x.auth; if (to && to !== x) { x.web = to.web; x.ms = to.ms; x.hops = to.hops; } } } });
      }
      else if (a[0] === 'cert') { h = this.net.hosts[a[1]]; if (h && h.web) h.web.cert = a[2]; }           // sim cert shop.example expired | soon | selfsigned | wrongname
      else if (a[0] === 'age') a.slice(2).forEach(function (p) { var n = self.node(p, true); if (n) n.age = +a[1]; });            // sim age 30 old.log: last changed 30 days ago
      else if (a[0] === 'size') a.slice(2).forEach(function (p) { var n = self.node(p); if (n && n.t === 'f') n.size = /M$/.test(a[1]) ? parseFloat(a[1]) * 1048576 : /k$/i.test(a[1]) ? parseFloat(a[1]) * 1024 : +a[1]; });
      return '';
    }
  });
  CMDS.mv = CMDS.cp; CMDS.tail = CMDS.head; CMDS.killall = CMDS.pkill; CMDS['apt-get'] = CMDS.apt; CMDS.vim = CMDS.vi = CMDS.nano; CMDS.reboot = CMDS.shutdown; CMDS.su = CMDS.passwd; CMDS['[['] = CMDS.test = CMDS['[']; CMDS['continue'] = CMDS['break'];

  var MAN = {
    ls: 'ls: list what’s in a folder\n  ls -l   one per line, with permissions, owner, size and date\n  ls -a   include hidden files, whose names start with a dot\n  ls -R   include what’s inside each folder too',
    cd: 'cd: change folder\n  cd documents   go into documents\n  cd ..          go up one level\n  cd             go home',
    pwd: 'pwd: print the folder you’re in',
    cat: 'cat: print a file\n  cat -n   number the lines',
    echo: 'echo: print some text\n  echo "hi" > file    put the text in a file\n  echo "hi" >> file   add it to the end of a file',
    mkdir: 'mkdir: make a folder\n  mkdir -p a/b/c   make every folder along the way',
    touch: 'touch: make an empty file, or update a file’s date',
    cp: 'cp: copy\n  cp a.txt b.txt    copy a file\n  cp -r docs backup   copy a folder and everything in it',
    mv: 'mv: move or rename\n  mv old.txt new.txt   rename\n  mv a.txt docs/       move into a folder',
    rm: 'rm: remove, with no recycle bin\n  rm file.txt   remove a file\n  rm -r folder  remove a folder and everything in it',
    rmdir: 'rmdir: remove an empty folder',
    head: 'head: the first lines of a file\n  head -n 3 file   the first 3',
    tail: 'tail: the last lines of a file\n  tail -n 3 file   the last 3',
    wc: 'wc: count\n  wc -l   lines\n  wc -w   words\n  wc -c   bytes',
    grep: 'grep: show the lines that contain a pattern\n  grep -i   ignore capitals\n  grep -v   lines that do NOT match\n  grep -c   count the matching lines\n  grep -n   show line numbers\n  grep -r   search every file in a folder\n  grep -h   leave the file names off, when there are several files\n  grep -E   a pattern: . any character, [0-9] a digit, + one or more, ? maybe, | or, ^ start, $ end\n  grep -o   show only the part that matched',
    sort: 'sort: put lines in order\n  sort -n   by number\n  sort -h   by size, as du -h writes it: 512 before 4.0K before 1.2M\n  sort -r   reversed\n  sort -u   drop duplicates',
    uniq: 'uniq: collapse repeated lines that sit next to each other\n  uniq -c   count how many times each appeared',
    cut: 'cut: take columns out of each line\n  cut -d, -f2   the 2nd field, split on commas',
    tr: 'tr: swap or delete characters\n  tr a-z A-Z   lower case to upper\n  tr -d ,      delete commas',
    find: 'find: look for files\n  find . -name "*.txt"   by name\n  find . -type d         folders only\n  find . -mtime +7       changed more than 7 days ago\n  find . -size +1M       bigger than a megabyte\n  find . -maxdepth 1     this folder only\n  find . -name "*.tmp" -exec rm {} \\;   run a command on each\n  find . -name "*.tmp" -delete          delete what was found\n  find / -perm -4000 -type f 2>/dev/null   set-user-ID files, which run as their owner',
    xargs: 'xargs: turn the lines coming down a pipe into arguments\n  find . -name "*.log" | xargs wc -l\n  ls | xargs -n 1 echo       one at a time\n  ls | xargs -I {} cp {} {}.bak   {} stands for each name',
    ln: 'ln: make a link\n  ln -s target name     a symbolic link called name, pointing at target\n  ln -sfn target name   replace a link that is already there',
    readlink: 'readlink: show where a symbolic link points',
    diff: 'diff: show the lines that differ between two files\n  diff old new      < is from the first file, > from the second\n  diff -u old new   the unified format, as Git shows changes\n  diff -q old new   only say whether they differ',
    alias: 'alias: a short name for a longer command\n  alias ll=\'ls -l\'\n  alias             list the ones you have',
    source: 'source: read a file of commands into this shell\n  source ~/.bashrc',
    getopts: 'getopts: read a script\u2019s options one at a time, in a while loop\n  while getopts "vo:" opt; do\n    case $opt in\n      v) verbose=yes ;;\n      o) out=$OPTARG ;;\n    esac\n  done\n  shift $((OPTIND - 1))   what is left are the other arguments\n  a letter followed by : takes a value, which arrives in $OPTARG',
    trap: 'trap: run commands when a script ends, or when something goes wrong\n  trap \'rm -f "$tmp"\' EXIT   tidy up however the script ends\n  trap \'echo "failed"\' ERR   after any command that fails\n  trap - EXIT               forget it again',
    mktemp: 'mktemp: make a new, empty file with a name nobody else is using, and print the name\n  tmp=$(mktemp)                  in /tmp\n  dir=$(mktemp -d)               a folder\n  mktemp /tmp/report.XXXXXX      the X\u2019s are filled in',
    type: 'type: say what a name is: an alias, a function, or a program and where it lives',
    jobs: 'jobs: list what this terminal has running in the background\n  sleep 300 &   start something in the background\n  kill %1       stop job number 1',
    nohup: 'nohup: keep a command running after the terminal closes\n  nohup ./long-job.sh &',
    set: 'set: change how the shell behaves, most often at the top of a script\n  set -e            stop at the first command that fails\n  set -u            treat a variable that was never set as an error\n  set -o pipefail   a pipe fails if any part of it fails\n  set -x            show each command before it runs',
    chmod: 'chmod: change permissions\n  chmod +x script.sh   let it be run\n  chmod 644 file       owner reads and writes, everyone else reads\n  chmod 4755 file      the same as 755, and set-user-ID (an s in ls -l)',
    sudo: 'sudo: run one command as the administrator, root',
    ps: 'ps: list running programs\n  ps aux   every program, from every user',
    kill: 'kill: stop a program by its process ID\n  kill 1234\n  kill -9 1234   stop it by force',
    apt: 'apt: install and update software\n  sudo apt update          refresh the list of what’s available\n  sudo apt install tree    install a package\n  sudo apt upgrade         install every update\n  apt list --upgradable    the updates waiting\n  sudo apt install --only-upgrade openssl   one update, and nothing else',
    man: 'man: the manual. man ls shows the manual page for ls.',
    ping: 'ping: check whether a machine answers\n  ping -c 4 host   send 4 and stop',
    ip: 'ip: this machine’s network settings\n  ip addr    its addresses\n  ip route   where traffic is sent',
    nslookup: 'nslookup: ask DNS for the address behind a name\n  nslookup name 1.1.1.1   ask a particular DNS server',
    dig: 'dig: ask DNS, in more detail\n  dig +short name              just the address\n  dig +noall +answer name      just the answer, with its TTL in seconds\n  dig TXT name                 another kind of record: A, AAAA, MX, TXT, NS, CNAME\n  dig @ns1.example.net name    ask one server, such as the domain’s own name server',
    traceroute: 'traceroute: list each router on the way to a machine',
    tcpdump: 'tcpdump: show packets, one to a line\n  tcpdump -n -r web.pcap            replay a saved capture\n  tcpdump -n -r web.pcap port 53    only packets to or from port 53\n  tcpdump -n -r web.pcap host 192.168.1.51 and tcp',
    nmcli: 'nmcli: talk to NetworkManager\n  nmcli dev wifi list                       the Wi-Fi networks in range\n  nmcli -f SSID,CHAN,SIGNAL dev wifi list   only those columns\n  nmcli -t -f SSID,CHAN dev wifi list       bare, with colons between, for scripts',
    host: 'host: look a name up\n  host loop.example',
    curl: 'curl: fetch a web address, or talk to an API\n  curl -I url                 just the headers\n  curl -i url                 the headers, then the body\n  curl -s url                 no progress or error messages\n  curl -f url                 fail, with exit code 22, on a 4xx or 5xx answer\n  curl -X DELETE url          another method: GET, POST, PUT, DELETE\n  curl -H "Name: value" url   send a header; give -H again for more\n  curl -d \'{"a":1}\' url       send a body (and use POST)\n  curl --json \'{"a":1}\' url   send JSON, with the headers that say so\n  curl -o file url            save to a file\n  curl -w "%{http_code}" url  print the status code at the end\n  curl --resolve name:443:ip url   reach a name at an address of your choosing',
    ss: 'ss: sockets\n  ss -tln   the ports this machine is listening on',
    systemctl: 'systemctl: manage background services\n  systemctl status ssh\n  systemctl --failed     the services that stopped with an error\n  sudo systemctl stop ssh\n  sudo systemctl disable ssh\n  sudo systemctl disable --now ssh   stop it, and stop it starting at boot\n  sudo systemctl reload nginx        read its settings again, without stopping',
    sed: 'sed: change text as it flows past\n  sed \'s/old/new/\' file      the first old on each line\n  sed \'s/old/new/g\' file     every one\n  sed -E \'s/([0-9]+)/[\\1]/\'  -E for + ? | and groups; \\1 is what the first group matched\n  sed -n \'/ERROR/p\' file     print only matching lines\n  sed -i \'s/a/b/\' file       change the file itself (-i.bak keeps a copy)\n  sed \'/pattern/d\' file      delete the lines that match\n  sed \'/pattern/a\\  new line\' file   add a line after each match (i adds it before)',
    awk: 'awk: work with the columns of each line\n  awk \'{print $2}\' file             the 2nd column\n  awk \'$3 > 100\' file               lines whose 3rd column is over 100\n  awk \'$4 ~ /^\\/shop/\' file         4th column matches a pattern\n  awk \'{s += $2} END {print s}\' f   a total\n  awk -F, \'{print $1}\' file         split on commas\n  awk \'/^#/{next} {print}\' file     next: skip to the next line',
    du: 'du: how much space files and folders take\n  du -sh *              each item here, in sizes people can read\n  du -sh * | sort -h    smallest first',
    ufw: 'ufw: a simple firewall\n  sudo ufw status\n  sudo ufw allow 22\n  sudo ufw allow 51820/udp   one protocol only\n  sudo ufw enable',
    base64: 'base64: encode data as plain letters\n  base64 -d   decode it again',
    sha256sum: 'sha256sum: the SHA-256 fingerprint of a file',
    tar: 'tar: pack files into one archive, and unpack them\n  tar -czf backup.tar.gz folder   create, compressed\n  tar -tzf backup.tar.gz          list what’s inside\n  tar -xzf backup.tar.gz          unpack here\n  tar -xzf backup.tar.gz -C dir   unpack into a folder',
    crontab: 'crontab: jobs that run on a schedule\n  crontab -l      list your jobs\n  crontab file    load jobs from a file\n  crontab -r      remove them all\nA job line: minute hour day month weekday command',
    useradd: 'useradd: make a user account\n  sudo useradd -m kim   with a home folder', usermod: 'usermod: change an account\n  sudo usermod -aG group user   add the user to a group', groupadd: 'groupadd: make a group\n  sudo groupadd developers', userdel: 'userdel: remove an account\n  sudo userdel -r kim   and its home folder',
    journalctl: 'journalctl: the system’s log\n  journalctl -u ssh        one service\n  journalctl -u ssh -n 5   its last five lines',
    ssh: 'ssh: run a command on another machine\n  ssh sam@nas.home hostname\n  ssh nas hostname                     a name from ~/.ssh/config\n  ssh -f -N -L 8080:localhost:5000 nas   a tunnel: port 8080 here leads to port 5000 there, in the background', sshd: 'sshd: the SSH server, run as a service\n  sudo sshd -t    check /etc/ssh/sshd_config for mistakes (silent when it’s fine)\n  sudo sshd -T    list every setting in force',
    last: 'last: who logged in, when, and from where, newest first\n  last          everyone\n  last root     one user',
    who: 'who: who is logged in now',
    nginx: 'nginx: a web server, run as a service\n  sudo nginx -t    check its settings for mistakes\n  sudo nginx -T    check them, and show them all\n  Its settings: /etc/nginx/sites-available/default\n  Its files: /var/www/html\n  In a server block: add_header Name "value" always;   server_tokens off;',
    gpg: 'gpg: keys and signatures\n  gpg --import key.asc                  add a public key to your keyring\n  gpg --list-keys                       the keys you have\n  gpg --fingerprint                     the same, with each fingerprint in groups of four\n  gpg --verify file.sig file            check a signature: Good or BAD\n  gpg --delete-keys FINGERPRINT         remove a key',
    jq: 'jq: pick things out of JSON\n  jq . file.json            the whole thing, laid out\n  jq \'.name\'                one field\n  jq \'.items[0]\'            the first item of a list\n  jq \'.items[] | .name\'     a field from every item\n  jq \'.items | length\'      how many\n  jq \'.items[] | select(.stock > 0)\'   only the ones that pass a test\n  jq -r                     text without its quotes\n  jq -r \'"\\(.id) \\(.name)"\'  fields inside a line of text',
    wg: 'wg: WireGuard keys and status\n  wg genkey                     a new private key\n  wg pubkey < private.key       the public key that goes with it\n  sudo wg show                  interfaces, peers and their latest handshakes',
    'wg-quick': 'wg-quick: bring a WireGuard interface up or down\n  sudo wg-quick up wg0     reads /etc/wireguard/wg0.conf\n  sudo wg-quick down wg0', scp: 'scp: copy a file to or from another machine\n  scp file sam@nas.home:backups/\n  scp sam@nas.home:readme.txt .', 'ssh-keygen': 'ssh-keygen: make a key pair for ssh\n  ssh-keygen -t ed25519', 'ssh-copy-id': 'ssh-copy-id: install your public key on another machine\n  ssh-copy-id sam@nas.home',
    test: 'test, or [ ]: check something, for an if\n  [ -f file ]     the file exists\n  [ -d folder ]   the folder exists\n  [ -z "$x" ]     the text is empty\n  [ "$a" = "$b" ] the texts match\n  [ "$n" -gt 5 ]  a number is greater (-lt less, -eq equal)',
    read: 'read: take one line of input into a variable\n  while read line; do echo "$line"; done < file', basename: 'basename: a path’s last part\n  basename /var/log/app.log   gives app.log', dirname: 'dirname: a path without its last part',
    ipcalc: 'ipcalc: work out a network from an address and a prefix\n  ipcalc 192.168.1.130/26', nc: 'nc: test whether a port is open\n  nc -zv loop.example 443',
    history: 'history: the commands typed so far', whoami: 'whoami: the user you’re logged in as', date: 'date: the date and time', tee: 'tee: write what it’s given to a file, and pass it on as well', df: 'df: disk space\n  df -h     in sizes people can read\n  df -h /   just the disk that holds /', free: 'free: memory in use\n  free -h   in sizes people can read', which: 'which: where a command lives'
  };

  /* ── running a script of commands, the way the app shows it ── */
  function prepare(sim, setup) {
    sim.setupMode = true; sim.su = true;
    chunks(lines(setup || '')).forEach(function (c) { var l = c.join('\n'); sim.exec(l); if (sim.err) throw new Error('lesson set-up failed: ' + l + ' -> ' + sim.err); });
    // files made while setting the scene inside the home folder belong to the learner
    (function own(n, p) { keys(n.kids).forEach(function (k) { var c = n.kids[k], q = p + '/' + k; if ((q + '/').indexOf(HOME + '/') === 0 && c.mt === NOW && c.own === 'root' && !c.keep) { c.own = USER; c.grp = USER; } if (c.t === 'd') own(c, q); }); })(sim.root, '');
    (function old(n) { keys(n.kids).forEach(function (k) { var c = n.kids[k]; c.mt = OLD; if (c.t === 'd') old(c); }); })(sim.root);
    sim.setupMode = false; sim.su = false; sim.err = null; sim.status = 0; sim.hist = []; sim.cwd = sim.node(sim.cwd) ? sim.cwd : HOME; sim.env.PWD = sim.cwd; delete sim.env.OLDPWD;
  }
  function run(code, opts) {
    var sim = new Sim(opts && opts.world), screen = [], runs = [], all = String(code || '').split('\n').slice(0, 200).map(function (l) { return l.replace(/^\s*\$\s+/, ''); });
    prepare(sim, opts && opts.setup);
    chunks(all).forEach(function (c) {                    // a loop or an if is shown the way a terminal shows it, with > on its later lines
      var text = c.join('\n'), shown = c.map(function (l, k) { return k ? '> ' + l : l.trim(); }).join('\n'), prompt = tilde(sim.cwd) + '$ ', out;
      sim.flow = null;
      out = sim.exec(text);
      if (sim.cleared) { screen = []; sim.cleared = false; return; }
      screen.push(prompt + shown + (out ? '\n' + out : '')); runs.push({ cmd: text, out: out });
    });
    return { screen: screen.join('\n'), err: sim.err, sim: sim, runs: runs };
  }

  /* ── judging an answer: where things end up, or what was shown ── */
  var LINK = '\u0002link:';
  function shape(sim) {
    var s = { files: {}, dirs: {}, procs: {}, pkgs: keys(sim.pkgs).join(' '), svc: {}, fw: (sim.fw.on ? 'on ' : 'off ') + sim.fw.rules.map(function (r) { return r.port + (r.proto ? '/' + r.proto : '') + r.act + (r.from || ''); }).join(','), wifi: sim.net.wifi, routes: sim.net.routes.map(function (r) { return r.dst + ' via ' + r.via; }).sort().join(', '), env: {}, up: sim.upgradable.join(' '), cwd: sim.cwd, remote: '' };
    // every file and folder, except the system's own programs (/usr/local is where people put programs of their own)
    (function walk(n, p) { keys(n.kids).forEach(function (k) { var c = n.kids[k], q = p + '/' + k; if ((p === '/usr' && k !== 'local') || q === '/dev' || q === HOME + '/.gnupg') return; if (c.t === 'd') { s.dirs[q] = c.mode; walk(c, q); } else s.files[q] = [c.t === 'l' ? LINK + c.to : c.data.replace(/\s+$/, ''), c.mode, c.own]; }); })(sim.root, '');
    sim.procs.forEach(function (p) { s.procs[p.pid] = p.cmd; });
    s.gpg = keys(sim.gpgRing || {}).sort().join(' ');                    // the keys in gpg's keyring
    s.wg = keys(sim.wg || {}).sort().map(function (n) { return n + ':' + sim.wg[n].peers.map(function (p) { return sim.wgPeer(n, p) ? 'on' : 'off'; }).join(','); }).join(' ');
    s.nginx = sim.svc.nginx && sim.svc.nginx.cfg && sim.node('/etc/nginx') && !sim.nginxRead().err && JSON.stringify(sim.svc.nginx.cfg) !== JSON.stringify(sim.nginxRead().cfg) ? 'stale' : 'current';
    s.sshd = sim.svc.ssh && (sim.svc.ssh.loaded === undefined ? SSHD : sim.svc.ssh.loaded) !== sshdText(sim) ? 'stale' : 'current';
    s.remote = keys(sim.net.hosts).filter(function (k) { return sim.net.hosts[k].ssh; }).map(function (k) { var h = sim.net.hosts[k]; return k + ' keys:' + keys(h.keys || {}).join(',') + ' ' + keys(h.files).map(function (p) { return p + '=' + h.files[p]; }).join('|'); }).join(';');
    keys(sim.svc).forEach(function (k) { s.svc[k] = (sim.svc[k].active ? 'running' : 'stopped') + ' ' + (sim.svc[k].enabled ? 'enabled' : 'disabled'); });
    keys(sim.exported).forEach(function (k) { if (k !== 'PWD' && k !== 'OLDPWD') s.env[k] = sim.env[k]; });
    return s;
  }
  var brief = function (t) { var l = t.split('\n'), s = l.slice(0, 3).join(' / '); return (s.length > 90 ? s.slice(0, 90) + '…' : s) + (l.length > 3 ? ' …' : ''); };
  function differ(got, want, where) {                    // the first way an answer falls short, in plain words
    var k, g, w;
    if (got.gpg !== want.gpg) return want.gpg.length > got.gpg.length ? 'The key isn’t in your keyring yet. Add it with `gpg --import`.' : 'There’s a key in your keyring that shouldn’t be there. List them with `gpg --list-keys`.';
    for (k in want.dirs) if (!has(got.dirs, k)) return has(got.files, k) ? '`' + tilde(k) + '` should be a folder, and it’s a file.' : 'The folder `' + tilde(k) + '` is missing.';
    for (k in want.files) {
      if (!has(got.files, k)) return has(got.dirs, k) ? '`' + tilde(k) + '` should be a file, and it’s a folder.' : 'The file `' + tilde(k) + '` is missing.';
      g = got.files[k]; w = want.files[k];
      if (w[0].indexOf(LINK) === 0 && g[0] !== w[0]) return g[0].indexOf(LINK) === 0 ? 'The link `' + tilde(k) + '` should point at `' + w[0].slice(LINK.length) + '`, and it points at `' + g[0].slice(LINK.length) + '`.' : '`' + tilde(k) + '` should be a symbolic link to `' + w[0].slice(LINK.length) + '`, made with `ln -s`.';
      if (g[0].indexOf(LINK) === 0 && g[0] !== w[0]) return '`' + tilde(k) + '` should be an ordinary file, and it’s a link.';
      if (g[0] !== w[0] && w[0].indexOf(TAR) === 0) return 'The archive `' + tilde(k) + '` doesn’t hold the right files, or isn’t compressed. List what’s in it with `tar -tzf`.';
      if (g[0] !== w[0]) return w[0] === '' ? 'The file `' + tilde(k) + '` should be empty.' : 'The file `' + tilde(k) + '` doesn’t have the right contents. It should say: ' + brief(w[0]);
    }
    for (k in got.dirs) if (!has(want.dirs, k)) return 'There’s a folder called `' + tilde(k) + '` that shouldn’t be there at the end.';
    for (k in got.files) if (!has(want.files, k)) return 'There’s a file called `' + tilde(k) + '` that shouldn’t be there at the end.';
    for (k in want.files) if (got.files[k][1] !== want.files[k][1]) return 'The permissions on `' + tilde(k) + '` should be `' + rwx(want.files[k][1]) + '`, and they’re `' + rwx(got.files[k][1]) + '`.';
    for (k in want.dirs) if (got.dirs[k] !== want.dirs[k]) return 'The permissions on the folder `' + tilde(k) + '` should be `' + rwx(want.dirs[k]) + '`, and they’re `' + rwx(got.dirs[k]) + '`.';
    for (k in want.files) if (got.files[k][2] !== want.files[k][2]) return 'The file `' + tilde(k) + '` should belong to ' + want.files[k][2] + ', and it belongs to ' + got.files[k][2] + '.';
    for (k in got.procs) if (!has(want.procs, k)) return 'The process ' + k + ' (`' + got.procs[k] + '`) should have been stopped.';
    for (k in want.procs) if (!has(got.procs, k)) return 'The process ' + k + ' (`' + want.procs[k] + '`) should still be running.';
    for (k in want.procs) if (got.procs[k] !== want.procs[k]) return 'The command running in the background should be `' + want.procs[k] + '`, and it’s `' + got.procs[k] + '`.';
    if (got.pkgs !== want.pkgs) { w = want.pkgs.split(' '); g = got.pkgs.split(' '); for (k = 0; k < w.length; k++) if (g.indexOf(w[k]) < 0) return 'The package `' + w[k] + '` should be installed.'; for (k = 0; k < g.length; k++) if (w.indexOf(g[k]) < 0) return 'The package `' + g[k] + '` shouldn’t be installed at the end.'; }
    for (k in want.svc) if (got.svc[k] !== want.svc[k]) { g = (got.svc[k] || '').split(' '); w = want.svc[k].split(' '); return g[0] !== w[0] ? 'The service `' + k + '` should be ' + w[0] + ', and it’s ' + (g[0] || 'missing') + '.' : 'The service `' + k + '` should be ' + w[1] + ', so that it ' + (w[1] === 'enabled' ? 'starts' : 'doesn’t start') + ' when the machine boots.'; }
    if (got.up !== want.up) { g = got.up.split(' ').filter(Boolean); w = want.up.split(' ').filter(Boolean); k = g.filter(function (x) { return w.indexOf(x) < 0; }); return k.length ? 'There are still updates waiting to be installed: ' + k.join(', ') + '.' : 'Some updates were installed that shouldn’t have been: ' + w.filter(function (x) { return g.indexOf(x) < 0; }).join(', ') + '.'; }
    if (got.fw !== want.fw) return 'The firewall isn’t set up as asked. Check it with `sudo ufw status`.';
    if (got.wg !== want.wg) { g = got.wg.split(' ').map(function (x) { return x.split(':')[0]; }); w = want.wg.split(' ').filter(Boolean); for (k = 0; k < w.length; k++) if (g.indexOf(w[k].split(':')[0]) < 0) return 'The WireGuard interface `' + w[k].split(':')[0] + '` should be up. Bring it up with `sudo wg-quick up ' + w[k].split(':')[0] + '`.'; return want.wg.indexOf(':on') >= 0 ? 'The phone hasn’t connected. Check both keys, the port in its endpoint, and the firewall, then look with `sudo wg show`.' : 'A WireGuard interface is up that shouldn’t be. Look with `sudo wg show`.'; }
    if (got.nginx !== want.nginx) return want.nginx === 'current' ? 'nginx is still running with its old settings. Test them with `sudo nginx -t`, then reload it with `sudo systemctl reload nginx`.' : 'nginx has been reloaded, and it shouldn’t have been yet.';
    if (got.sshd !== want.sshd) return want.sshd === 'current' ? 'The SSH server is still running with its old settings. Check the file with `sudo sshd -t`, then reload it with `sudo systemctl reload ssh`.' : 'The SSH server has been reloaded, and it shouldn’t have been yet.';
    if (got.routes !== want.routes) return want.routes ? 'The routing table isn’t as asked. `ip route` should show: ' + want.routes + '.' : 'There’s a route in the table that shouldn’t be there at the end. Look with `ip route`.';
    if (got.wifi !== want.wifi) return want.wifi ? 'The network interface `wlan0` should be up.' : 'The network interface `wlan0` should be down.';
    if (got.remote !== want.remote) return 'The other machine doesn’t have the right keys or files yet. Look at what it holds with `ssh sam@nas.home ls backups`.';
    for (k in want.env) if (got.env[k] !== want.env[k]) return 'The variable `' + k + '` should be exported with the value ' + want.env[k] + '.';
    if (where && got.cwd !== want.cwd) return 'You should finish in the folder `' + tilde(want.cwd) + '`, and you’re in `' + tilde(got.cwd) + '`.';
    return '';
  }
  var lastOut = function (r) { var i; for (i = r.runs.length - 1; i >= 0; i--) if (norm(r.runs[i].out) !== '') return norm(r.runs[i].out); return ''; };
  function judge(s, src, world, setup, second) {
    var o = { world: world, setup: setup }, base = JSON.stringify(shape(run('', o).sim)), want = run(s.sol, o), mine = run(src, o), ws = shape(want.sim), msg, wantOut, gotOut, v;
    if (s.verify) {
      wantOut = norm(want.sim.exec(s.verify)); gotOut = norm(mine.sim.exec(s.verify));
      return wantOut === gotOut ? null : { ok: false, kind: 'out', want: wantOut, got: gotOut, res: mine };
    }
    if (JSON.stringify(ws) !== base || s.where) {
      msg = differ(shape(mine.sim), ws, s.where);
      if (msg) return { ok: false, kind: 'dom', msg: msg + (second ? ' That’s on a second set of files, which the same commands should cope with.' : '') };
      if (!s.show) return null;
    }
    wantOut = lastOut(want); gotOut = lastOut(mine);
    if (mine.runs.some(function (r) { return norm(r.out) === wantOut; })) return null;
    if (second) return { ok: false, kind: 'dom', msg: 'That shows the right thing for these files, but not when the files are different. Let the command work the answer out.' };
    return { ok: false, kind: gotOut === '' ? 'empty' : 'out', want: wantOut, got: gotOut, res: mine };
  }
  function check(s, code, world) {
    var src = String(code || ''), i, r;
    if (!src.split('\n').some(function (l) { l = l.trim(); return l && l.charAt(0) !== '#'; })) return { ok: false, kind: 'dom', msg: 'Type a command first.' };
    r = judge(s, src, world, s.setup || '', false); if (r) return r;
    if (s.alt) { r = judge(s, src, world, (s.setup ? s.setup + '\n' : '') + s.alt, true); if (r) return r; }
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'must', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: s.mustNot[i][1] };
    return { ok: true };
  }
  /* What a task should show, for tasks judged on what's printed. Empty for tasks judged on where things end up. */
  function goal(s, world) {
    if (!s.sol) return '';
    var o = { world: world, setup: s.setup || '' }, want = run(s.sol, o);
    var keep = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); }, i;
    if (s.verify) return keep(want.sim.exec(s.verify));
    if (JSON.stringify(shape(want.sim)) !== JSON.stringify(shape(run('', o).sim)) && !s.show) return '';
    for (i = want.runs.length - 1; i >= 0; i--) if (norm(want.runs[i].out) !== '') return keep(want.runs[i].out);
    return '';
  }

  var TIPS = [
    [/won’t delete/, 'That command would have wiped the machine. Take great care with `rm -r`: there’s no recycle bin, and no undo.'],
    [/unexpected end of file|here-document/, 'Something was opened and never closed. An `if` needs `then` and ends with `fi`. A `for` or a `while` needs `do` and ends with `done`.'],
    [/unexpected token `(then|do|done|fi|else|elif)'/, 'That word turned up where the shell didn’t expect it. The order is `if … ; then … ; fi` and `for … ; do … ; done`, with a `;` or a new line before `then` and `do`.'],
    [/missing `\]'|\[\S+: command not found/, 'A test in square brackets needs a space after `[`, before `]` and around everything between them: `[ -f notes.txt ]`.'],
    [/unary operator expected|too many arguments|binary operator expected/, 'A variable in that test was empty, or held several words. Put double quotes around it: `[ "$name" = "sam" ]`.'],
    [/integer expression expected/, '`-eq`, `-lt` and `-gt` compare whole numbers. To compare text, use `=`.'],
    [/went round too many times/, 'A `while` loop stops when its condition fails. Make sure something inside the loop changes what the condition tests.'],
    [/UNPROTECTED PRIVATE KEY/, 'A private key that other users could read is refused. Make it yours alone with `chmod 600`.'],
    [/Permission denied \(publickey\)/, 'That machine only lets in keys it knows. Make a key with `ssh-keygen`, then install it there with `ssh-copy-id`.'],
    [/errors in crontab file/, 'A cron line is five time fields and then the command: minute, hour, day of the month, month, day of the week.'],
    [/no crontab for/, 'This user has no scheduled jobs yet. Load some from a file with `crontab` and the file’s name.'],
    [/does not look like a tar archive/, 'That file isn’t an archive. Check the name with `ls`.'],
    [/Cowardly refusing/, 'An archive needs something to put in it. Name the files or folders after the archive’s name.'],
    [/already exists/, 'Something with that name is already there. Check with `id` and the name, or with `ls`.'],
    [/does not exist|no such user|invalid user|invalid group/, 'There’s no user or group with that name. Check the spelling, or look in `/etc/passwd` and `/etc/group`.'],
    [/^awk: /, 'awk programs go in single quotes. A pattern goes outside the curly brackets and an action inside them: `awk \'$3 > 100 {print $1}\' file`.'],
    [/isn’t available on this practice machine|aren’t available on this practice machine|this practice machine/, null],
    [/waiting for input/, 'That command reads from a file or from a pipe, and it was given neither. Add a file name after it.'],
    [/not found, but can be installed/, 'That program isn’t installed yet. The message shows the command that installs it.'],
    [/command not found/, 'The shell doesn’t know that command. Check the spelling. Commands are lower case, and there’s a space before each option.'],
    [/quote is opened and never closed/, 'A quote mark is missing its partner. Quotes come in pairs.'],
    [/syntax error near/, 'Something is missing next to a `|` or `>`. A pipe needs a command on both sides, and `>` needs a file name after it.'],
    [/cannot remove .*Is a directory/, '`rm` on its own only removes files. Add `-r` to remove a folder and everything inside it.'],
    [/-r not specified/, '`cp` on its own only copies files. Add `-r` to copy a folder and everything inside it.'],
    [/Directory not empty/, '`rmdir` only removes empty folders. To remove a folder and its contents, use `rm -r`.'],
    [/Not a directory/, 'That’s a file, not a folder. Check the name with `ls`.'],
    [/Is a directory/, 'That’s a folder, not a file. `ls` lists a folder, and `cat` reads a file.'],
    [/No such file or directory/, 'There’s nothing with that name here. Check where you are with `pwd`, and what’s here with `ls`. Names are case-sensitive.'],
    [/Could not open lock file|are you root|need to be root|Access denied/, 'Changing the system needs the administrator. Put `sudo` in front of the command.'],
    [/Operation not permitted/, 'Your user isn’t allowed to do that. If it’s something the system owns, put `sudo` in front.'],
    [/Permission denied/, 'Your user isn’t allowed to do that. Check the permissions with `ls -l`. For a system file, the command needs `sudo` in front. To run a script, it needs `chmod +x` first.'],
    [/missing (file |destination file )?operand/, 'The command needs to be told what to work on. Add a file or folder name after it.'],
    [/File exists/, 'Something with that name is already there.'],
    [/invalid option|unrecognized option|unknown predicate/, 'That command doesn’t have that option. Try `man` and the command’s name to see the options it has.'],
    [/Unable to locate package/, 'There’s no package with that name. Check the spelling.'],
    [/No such process|no process found/, 'No running program has that ID or name. List them with `ps aux`.'],
    [/Name or service not known|NXDOMAIN|Could not resolve host/, 'That name couldn’t be turned into an address. Check the spelling. If every name fails, the problem is DNS.'],
    [/Temporary failure in name resolution|no servers could be reached/, 'The DNS server didn’t answer, so no name can be looked up. Try an IP address, such as `ping -c 2 1.1.1.1`, to see whether the connection itself works.'],
    [/Network is unreachable/, 'This machine isn’t connected to any network. Check the interface with `ip addr`.'],
    [/Connection refused/, 'The machine answered, but nothing is listening on that port.'],
    [/timed out: Operation now in progress/, 'Nothing answered at all. The machine may be off, or a firewall on the way is dropping the traffic.'],
    [/Timeout was reached/, 'Nothing answered. The machine may be off, or something on the way is blocking it.'],
    [/could not be found/, 'There’s no service with that name. Check the spelling.'],
    [/invalid mode/, 'That isn’t a permission `chmod` understands. Use three digits such as `644`, or letters such as `u+x`.'],
    [/invalid input/, 'That text isn’t valid base64, so it can’t be decoded.']
  ];
  function friendly(err) {
    var m = String(err), i, all = m.split('\n').filter(function (l) { return l.trim(); }), d = /^Server:/.test(all[0] || '') ? all[all.length - 1] : (all[0] || '');
    for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'The shell says', line: null, detail: d, tip: TIPS[i][1] || 'This practice machine does less than a real one. Try it another way.' };
    return { name: 'The shell says', line: null, detail: d, tip: 'Read the message above: the part before the colon is the command that complained.' };
  }
  return { run: run, check: check, goal: goal, friendly: friendly, shape: shape, man: function (c) { return MAN[c] || ''; }, sha256: sha256, commands: function () { return keys(CMDS).filter(function (c) { return c !== 'sim'; }); } };
})();
