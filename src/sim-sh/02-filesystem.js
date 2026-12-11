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
        shadow: F('root:!:20000:0:99999:7:::\nsam:$y$j9T$(a long scrambled password hash):20063:0:99999:7:::\n', oct('640'), 'root', 'shadow'), group: F('root:x:0:\nadm:x:4:sam\nsudo:x:27:sam\nsam:x:1000:\n'), sudoers: F(SUDOERS, oct('440')), 'sudoers.d': D({ README: F(SUDOERS_README, oct('440')) }) }),
      'var': D({ log: D({ syslog: F(unlines(SYSLOG), oct('640'), 'root', 'adm'), 'auth.log': F(unlines(AUTHLOG), oct('640'), 'root', 'adm'), 'app.log': F(unlines(APPLOG)) }), www: D({}), spool: D({ cron: D({ crontabs: D({}, oct('1730'), 'root', 'crontab') }) }) }),
      tmp: D({}, oct('1777')), root: D({}, oct('700')), srv: D({}), opt: D({}), usr: D({ bin: D(bin), local: D({ bin: D({}), etc: D({}), games: D({}), include: D({}), lib: D({}), man: LN('share/man'), sbin: D({}), share: D({ man: D({}), 'ca-certificates': D({}) }), src: D({}) }) }), dev: D({ 'null': F('', oct('666')) })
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
  var CATALOGUE = { tree: '2.1.1', cowsay: '3.03', htop: '3.3.0', nginx: '1.24.0', 'net-tools': '2.10', dnsmasq: '2.90' };
  var OPTIONAL = { tree: 'tree', cowsay: 'cowsay', htop: 'htop', ifconfig: 'net-tools', netstat: 'net-tools', arp: 'net-tools' };

  function Sim(world) {
    this.world = world || 'sh'; this.root = tree(this.world); this.cwd = HOME; this.su = false; this.status = 0; this.err = null; this.depth = 0; this.setupMode = false;
    this.args = []; this.flow = null; this.loops = 0; this.steps = 0; this.inScript = false; this.inq = null; this.errSink = null; this.pend = [];
    this.funcs = {}; this.alias = {}; this.opts = {}; this.umask = 18; this.as = null; this.cond = 0; this.fdepth = 0; this.locals = null; this.jobs = []; this.journal = []; this.arrays = {}; this.traps = {}; this.optpos = 1; this.tmpn = 0;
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
    var b = what === 'r' ? 4 : what === 'w' ? 2 : 1, me = this.as ? this.as.u : USER, gs = this.as ? this.as.g : GROUPS, m, a = n.acl, k, hit = false, ok = false;
    if (a && a.m && n.own !== me) {                      // an access list: a named user first, then every group that matches, each held back by the mask
      if (has(a.users, me)) return !!(a.users[me] & (n.mode >> 3) & b);
      if (gs.indexOf(n.grp) >= 0) { hit = true; ok = !!(a.grp & (n.mode >> 3) & b); }
      for (k in a.groups) if (has(a.groups, k) && gs.indexOf(k) >= 0) { hit = true; if (a.groups[k] & (n.mode >> 3) & b) ok = true; }
      return hit ? ok : !!(n.mode & 7 & b);
    }
    m = n.own === me ? (n.mode >> 6) & 7 : gs.indexOf(n.grp) >= 0 ? (n.mode >> 3) & 7 : n.mode & 7;
    return !!(m & b);
  };
  P.me = function () { return this.su ? 'root' : this.as ? this.as.u : USER; };      // who new files belong to: root under sudo, another user under sudo -u
  /* A new file or folder in the folder d: its permissions come from the umask, or from the folder's default access list,
     and a folder with its set-group-ID bit passes its group on (and, to a new folder, the bit itself). */
  P.fresh = function (d, dir) {
    var own = this.me(), base = dir ? 511 : 438, x = { mode: base & ~this.umask, own: own, grp: own }, df = d && d.acl && d.acl.def, k;
    if (d && d.t === 'd' && (d.mode & 1024)) { x.grp = d.grp; if (dir) x.mode |= 1024; }
    if (df) {
      x.mode = (x.mode & 1024) | (base & (df.user << 6)) | (base & ((df.mask === undefined ? df.grp : df.mask) << 3)) | (base & df.other);
      x.acl = { users: {}, groups: {}, grp: df.grp, m: df.mask !== undefined };
      for (k in df.users) if (has(df.users, k)) x.acl.users[k] = df.users[k];
      for (k in df.groups) if (has(df.groups, k)) x.acl.groups[k] = df.groups[k];
      if (x.acl.m) x.mode = (x.mode & ~56) | (((x.mode >> 3) & 7) << 3);
      if (dir) x.acl.def = JSON.parse(JSON.stringify(df));
      if (!x.acl.m && !x.acl.def) delete x.acl;
    }
    return x;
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
    else { n = this.fresh(d, false); d.kids[at.name] = F(data, n.mode, n.own, n.grp); if (n.acl) d.kids[at.name].acl = n.acl; d.kids[at.name].mt = NOW; }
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
    // set -u: a name never set is an error, and so is an argument that wasn't given ($1 with nothing after the script's name); a script stops there
    if (this.opts.u && v !== '0') { var k = new Fail('bash: ' + (/^\d+$/.test(v) ? '$' : '') + v + ': unbound variable'); k.stop = true; throw k; }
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
    if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(inner))) { if (this.opts.u && !this.isSet(m[1])) { k = new Fail('bash: ' + m[1] + ': unbound variable'); k.stop = true; throw k; } return this.at(m[1], m[2]); }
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
    this.errSink = sink; this.pend = []; this.subs = (this.subs || 0) + 1;      // how deep in $( ) it is, which bash -x shows with one more + each
    try { out = this.exec(cmd); this.hist.pop(); } finally { this.depth--; this.subs--; this.errSink = was; this.pend = pendWas; }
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

