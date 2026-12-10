/* The practice Windows PC for the IT support course (lang 'win'): OFFICE-PC14, a Windows 11 Pro desktop in a small office, with a
   Command Prompt. The learner types commands, one per line, and sees what Windows prints: the C:\Users\Sam> prompt, dir's columns,
   ipconfig's dotted labels, ping's replies and statistics, tasklist's table, net user's report, and the real error messages.
   Small on purpose: fewer folders, programs, services and accounts than a real PC, `help` and `/?` cut short, and a restart that
   takes no time. The course says so where it matters.

   A step's `setup` shapes the PC before the learner starts. Lines starting with @ are directions; any other line is a command,
   run quietly as an administrator (to make files, for example).
     @admin                      the learner's Command Prompt was opened with Run as administrator (it starts in C:\WINDOWS\system32)
     @cd PATH                    the folder the prompt starts in
     @unplug                     the network cable is out
     @apipa                      the PC gave itself a 169.254 address while the router was restarting; DHCP answers again now
     @dhcp down                  nothing answers DHCP
     @dns down                   the router's DNS doesn't answer
     @internet down              the router can't reach the internet
     @host NAME|ADDRESS down     that machine is switched off
     @stale NAME ADDRESS         the DNS cache holds an old address for NAME
     @proc NAME PID KB [hung] [bg] [boot]   a running program: not responding, without a window, started again at every boot
     @print stuck                two print jobs are stuck in the queue
     @corrupt [deep]             Windows' own files are damaged (deep: System File Checker needs DISM's help first)
     @dirty                      the disk's file system has errors
     @free BYTES                 the space left on the disk
     @file PATH BYTES            a file of that size
     @boot dd/mm/yyyy hh:mm:ss   when the PC last started
     @user NAME [admin] [locked] [disabled]   an account (made if it doesn't exist)

   LOOP_WIN.run(code, { setup }) -> { screen, err, sim, outs }     LOOP_WIN.check(step, code) -> { ok } or { ok: false, kind, msg }
   LOOP_WIN.goal(step) -> what a `show` task should show          LOOP_WIN.help(sol, setup) -> what each command in an answer does
   Judging compares where the PC ends up (files, programs, services, accounts, network, repairs, restarts) with the model answer's
   PC; `show: true` also wants the model answer's last output shown, `show: 'all'` every output it showed, and `where: true` the folder. */
var LOOP_WIN = (function () {
  'use strict';
  var keys = Object.keys;
  var copy = function (o) { return o === null || o === undefined ? o : JSON.parse(JSON.stringify(o)); };
  var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var lpad = function (s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; };
  var comma = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var low = function (s) { return String(s).toLowerCase(); };
  var HOST = 'OFFICE-PC14', VER = '10.0.26200.7623', TODAY = '09/12/2026', NOW = '09:14', TOTAL = 511101005824;
  var NOTRECOG = function (w) { return '\'' + w + '\' is not recognized as an internal or external command,\noperable program or batch file.'; };
  var MISSING = '(Loop’s practice PC doesn’t have that command. The lessons only need the ones they teach.)';
  var DENIED = 'Access is denied.', SYS5 = 'System error 5 has occurred.\n\nAccess is denied.';

  /* ── the disk ── */
  function D(name, kids, o) { var d = { n: name, d: true, k: {}, t: (o && o.t) || '14/03/2025  10:25', h: !!(o && o.h), s: !!(o && o.s), a: !!(o && o.a) }; (kids || []).forEach(function (c) { d.k[low(c.n)] = c; }); return d; }
  var bytes = function (text) { return String(text).replace(/\r?\n/g, '\r\n').length; };
  function F(name, size, o) { var f = { n: name, d: false, size: size, text: null, t: (o && o.t) || '14/03/2025  10:25', h: !!(o && o.h), s: !!(o && o.s) }; if (o && o.text !== undefined) { f.text = o.text; f.size = bytes(o.text); } return f; }
  function T(name, text, t) { return F(name, 0, { text: text, t: t }); }
  function disk() {
    var tmp = D('Temp', [F('~DF4A1B.tmp', 16384, { t: '02/12/2026  16:40' }), F('chrome_installer.log', 21504, { t: '28/11/2026  11:02' }), F('msedge_update.log', 8192, { t: '08/12/2026  17:31' })], { t: '09/12/2026  08:58' });
    var profile = function (who, docs, t) {
      return D(who, [D('AppData', [D('Local', [tmp && who === 'Sam' ? tmp : D('Temp', [], { t: t })], { t: t }), D('Roaming', [], { t: t })], { h: true, t: t }),
        F('NTUSER.DAT', 3407872, { h: true, s: true, t: TODAY + '  08:58' }),
        D('Desktop', docs.desk || [], { t: t }), D('Documents', docs.docs || [], { t: t }), D('Downloads', docs.down || [], { t: t }),
        D('Music', [], { t: t }), D('Pictures', docs.pics || [], { t: t }), D('Videos', [], { t: t })], { t: t, a: who !== 'Sam' });
    };
    var sam = profile('Sam', {
      desk: [F('Team rota.xlsx', 18944, { t: '04/12/2026  15:12' })],
      docs: [T('notes.txt', 'Printer: printer.office.example\nShared files: files.office.example\nIT help: extension 2041\n', '03/12/2026  10:41'),
        F('report.docx', 24576, { t: '07/12/2026  16:05' }), F('budget.xlsx', 11203, { t: '01/12/2026  09:30' }),
        D('Invoices', [F('invoice-1041.pdf', 88412, { t: '25/11/2026  14:20' }), F('invoice-1042.pdf', 91230, { t: '02/12/2026  11:48' })], { t: '02/12/2026  11:48' })],
      down: [F('PrinterDriver.exe', 48123904, { t: '20/11/2026  13:05' })],
      pics: [F('team-photo.jpg', 3145728, { t: '15/10/2026  12:31' })]
    }, '02/09/2026  10:14');
    var spool = D('spool', [D('PRINTERS', [], { s: true, a: true, t: TODAY + '  08:58' })], { s: true });
    var etc = D('etc', [T('hosts', '# Copyright (c) 1993-2009 Microsoft Corp.\n#\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\n#\n# localhost name resolution is handled within DNS itself.\n#\t127.0.0.1       localhost\n#\t::1             localhost\n', '07/05/2022  06:22')], { s: true });
    etc.k.hosts.s = true;
    var win = D('Windows', [D('System32', [D('drivers', [etc], { s: true }), spool], { s: true, t: '02/12/2026  03:10' }), D('Temp', [], { s: true, a: true }),
      D('Logs', [D('CBS', [F('CBS.log', 9437184, { s: true, t: TODAY + '  08:59' })], { s: true })], { s: true })], { s: true, t: '02/12/2026  03:10' });
    return D('C:', [D('PerfLogs', [], { t: '01/04/2024  08:20', s: true }),
      D('Program Files', [D('Microsoft Office', [], { s: true }), D('Windows Defender', [], { s: true })], { s: true, t: '14/03/2025  10:31' }),
      D('Program Files (x86)', [], { s: true, t: '14/03/2025  10:31' }),
      D('Users', [profile('ITAdmin', {}, '14/03/2025  10:40'), profile('Jo', {}, '02/09/2026  10:20'), D('Public', [D('Desktop', [], { t: '14/03/2025  10:25' }), D('Documents', [], { t: '14/03/2025  10:25' })], { t: '14/03/2025  10:25' }), sam], { t: '02/09/2026  10:20' }),
      win]);
  }

  /* ── the network ── */
  var LAN = '192.168.1.', SUFFIX = 'office.example';
  var MACHINES = {
    '127.0.0.1': { ttl: 128, ms: [0, 0, 0, 0] },
    '192.168.1.1': { ttl: 64, ms: [0, 0, 0, 0] }, '192.168.1.10': { ttl: 128, ms: [0, 0, 0, 0] }, '192.168.1.50': { ttl: 64, ms: [2, 1, 1, 1] },
    '1.1.1.1': { ttl: 57, ms: [9, 8, 9, 10], name: 'one.one.one.one' }, '8.8.8.8': { ttl: 117, ms: [11, 10, 11, 12], name: 'dns.google' },
    '203.0.113.80': { ttl: 54, ms: [14, 13, 14, 15] }
  };
  var NAMES = { 'files.office.example': '192.168.1.10', 'printer.office.example': '192.168.1.50', 'www.loop.example': '203.0.113.80', 'loop.example': '203.0.113.80', 'one.one.one.one': '1.1.1.1', 'dns.google': '8.8.8.8' };
  var ROUTE = ['192.168.1.1', '100.64.0.1', '198.51.100.9', '198.51.100.26'], HOPMS = [[0, 0, 0], [6, 5, 6], [9, 8, 9], [12, 13, 12]];
  var isIp = function (s) { var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s); return !!m && m.slice(1).every(function (x) { return +x < 256; }); };
  var isLocalName = function (n) { return /\.office\.example$/.test(n); };

  /* ── programs ── */
  var PROCS = [['System Idle Process', 0, 'S', 8, 'prot'], ['System', 4, 'S', 2140, 'prot'], ['Registry', 120, 'S', 54280, 'prot'], ['smss.exe', 456, 'S', 1284, 'prot'],
    ['csrss.exe', 628, 'S', 5940, 'prot'], ['wininit.exe', 712, 'S', 7112, 'prot'], ['csrss.exe', 724, 'C', 6388, 'prot'], ['services.exe', 788, 'S', 11904, 'prot'],
    ['lsass.exe', 808, 'S', 25316, 'prot'], ['winlogon.exe', 872, 'C', 12048, 'prot'], ['svchost.exe', 964, 'S', 33520, 'bg'], ['svchost.exe', 1040, 'S', 18760, 'bg'],
    ['dwm.exe', 1188, 'C', 96412, 'prot'], ['svchost.exe', 1436, 'S', 14228, 'bg'], ['spoolsv.exe', 2944, 'S', 15872, 'bg'], ['MsMpEng.exe', 3276, 'S', 212404, 'prot'],
    ['explorer.exe', 5132, 'C', 168736, 'bg'], ['SearchHost.exe', 6020, 'C', 182604, 'bg'], ['StartMenuExperienceHost.exe', 6248, 'C', 78116, 'bg'], ['RuntimeBroker.exe', 6512, 'C', 24980, 'bg'],
    ['OneDrive.exe', 7104, 'C', 96228, 'win'], ['msedge.exe', 7388, 'C', 214512, 'win user'], ['msedge.exe', 7420, 'C', 38904, 'bg user'], ['OUTLOOK.EXE', 8216, 'C', 286340, 'win user'],
    ['WindowsTerminal.exe', 8904, 'C', 92616, 'win term'], ['OpenConsole.exe', 8932, 'C', 7480, 'bg term'], ['cmd.exe', 9012, 'C', 5124, 'bg term']];
  function proc(a) { var f = a[4] || ''; return { n: a[0], pid: a[1], s: a[2] === 'S' ? 'Services' : 'Console', mem: a[3], prot: /prot/.test(f), win: /win/.test(f), hung: /hung/.test(f), user: /user/.test(f), term: /term/.test(f), boot: !/user|term/.test(f) || /boot/.test(f) }; }

  /* ── services ── */
  var SERVICES = [['Spooler', 'Print Spooler', 'spoolsv.exe', '110  WIN32_OWN_PROCESS  (interactive)'], ['wuauserv', 'Windows Update', '', '30  WIN32  '], ['Dnscache', 'DNS Client', '', '30  WIN32  ', 'fixed'],
    ['Dhcp', 'DHCP Client', '', '30  WIN32  ', 'fixed'], ['Audiosrv', 'Windows Audio', '', '10  WIN32_OWN_PROCESS  '], ['WSearch', 'Windows Search', '', '10  WIN32_OWN_PROCESS  '], ['WinDefend', 'Microsoft Defender Antivirus Service', 'MsMpEng.exe', '10  WIN32_OWN_PROCESS  ', 'guarded']];

  /* ── accounts ── */
  function account(name, full, groups, active, o) { return { n: name, full: full || '', groups: groups, active: active, locked: false, pw: (o && o.pw) || '', must: false, set: (o && o.set) || '02/09/2026 10:14:22', expires: (o && o.expires) || 'Never', last: (o && o.last) || 'Never', comment: (o && o.comment) || '', builtin: !!(o && o.builtin) }; }
  function accounts() {
    var u = {};
    [account('Administrator', '', ['Administrators'], false, { comment: 'Built-in account for administering the computer/domain', builtin: true, set: '14/03/2025 10:24:03' }),
      account('DefaultAccount', '', ['System Managed Accounts Group'], false, { comment: 'A user account managed by the system.', builtin: true, set: 'Never' }),
      account('Guest', '', ['Guests'], false, { comment: 'Built-in account for guest access to the computer/domain', builtin: true, set: 'Never' }),
      account('ITAdmin', 'IT support', ['Administrators', 'Users'], true, { pw: 'Sp4rrow!Tide', set: '14/03/2025 10:40:12', last: TODAY + ' 09:12:44' }),
      account('Jo', 'Jo Patel', ['Users'], true, { pw: 'Plum8Harbour', set: '02/09/2026 10:20:51', last: '05/12/2026 17:02:19' }),
      account('Sam', 'Sam Taylor', ['Users'], true, { pw: 'Fern3Lantern', set: '02/09/2026 10:14:22', last: TODAY + ' 08:58:03' }),
      account('WDAGUtilityAccount', '', [], false, { comment: 'A user account managed and used by the system for Windows Defender Application Guard scenarios.', builtin: true, set: '14/03/2025 10:24:03', expires: 'Never' })].forEach(function (a) { u[low(a.n)] = a; });
    return u;
  }

  /* ════════════ the PC ════════════ */
  function PC() {
    this.c = disk(); this.admin = false; this.cwd = ['C:', 'Users', 'Sam']; this.start = null;
    this.net = { cable: true, dhcp: true, mode: 'dhcp', ip: '192.168.1.23', dnsUp: true, inet: true, down: {}, leased: TODAY.replace(/(\d\d)\/12\/(\d+)/, '$1 December $2') + ' 08:57:41' };
    this.cache = {}; this.procs = PROCS.map(proc); this.users = accounts();
    this.svc = {}; var s = this; SERVICES.forEach(function (a) { s.svc[low(a[0])] = { key: a[0], disp: a[1], proc: a[2], type: a[3], fixed: a[4] === 'fixed', guarded: a[4] === 'guarded', on: true }; });
    this.stuck = false; this.sys = { corrupt: 0, store: true, dirty: false, chk: false, boots: 0, offs: 0, boot: TODAY + ', 08:57:30', pend: false };
    this.free = 48213512192; this.used0 = null; this.err = null; this.pending = null; this.keys = []; this.notes = []; this.closed = false; this.setupErr = null; this.nextPid = 9480;
  }
  PC.prototype.key = function (k) { if (this.keys.indexOf(k) < 0) this.keys.push(k); };
  PC.prototype.fail = function (msg) { if (!this.err) this.err = this.prompt() + this.line + '\n' + msg; return msg; };
  PC.prototype.who = function () { return this.admin ? 'ITAdmin' : 'Sam'; };
  PC.prototype.home = function () { return this.admin ? ['C:', 'WINDOWS', 'system32'] : ['C:', 'Users', 'Sam']; };
  PC.prototype.prompt = function () { return this.here(this.cwd) + '>'; };
  PC.prototype.here = function (parts) { return parts.length === 1 ? parts[0] + '\\' : parts.join('\\'); };

  /* the disk: finding things */
  PC.prototype.node = function (parts) { var n = this.c, i; for (i = 1; i < parts.length; i++) { if (!n.d) return null; n = n.k[low(parts[i])]; if (!n) return null; } return n; };
  /* A typed path as parts (with the case typed, as Command Prompt keeps it), from the current folder. */
  PC.prototype.parts = function (p) {
    var out, bits;
    p = String(p).replace(/\//g, '\\');
    if (/^[A-Za-z]:/.test(p)) { if (low(p.charAt(0)) !== 'c') return null; out = ['C:']; p = p.slice(2); if (p.charAt(0) !== '\\') out = this.cwd.slice(); }
    else if (p.charAt(0) === '\\') out = ['C:'];
    else out = this.cwd.slice();
    bits = p.split('\\');
    bits.forEach(function (b) { if (!b || b === '.') return; if (b === '..') { if (out.length > 1) out.pop(); return; } out.push(b.replace(/[ .]+$/, '') || b); });
    return out;
  };
  PC.prototype.canon = function (parts) { var n = this.c, out = ['C:'], i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; out.push(n ? n.n : parts[i]); } return out; };
  PC.prototype.full = function (parts) { return this.here(parts); };
  PC.prototype.locked = function (parts) {           // folders a standard user can't open
    if (this.admin) return false;
    var n = this.c, i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.a) return true; } return false;
  };
  PC.prototype.guarded = function (parts) {          // places only an administrator can change
    if (this.admin) return false;
    var n = this.c, i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.s) return true; } return false;
  };
  var wild = function (pat) { return new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); };
  var hasWild = function (s) { return /[*?]/.test(s); };
  var sortNames = function (a, b) { var x = a.n.toUpperCase(), y = b.n.toUpperCase(); return x < y ? -1 : x > y ? 1 : 0; };
  PC.prototype.list = function (dir, pat, all) {
    var re = pat ? wild(pat === '*.*' ? '*' : pat) : null;
    return keys(dir.k).map(function (k) { return dir.k[k]; }).filter(function (f) { return (all || !f.h) && (!re || re.test(f.n)); }).sort(sortNames);
  };
  PC.prototype.used = function () { var sum = 0; (function walk(n) { if (!n.d) { sum += Math.ceil(n.size / 4096) * 4096; return; } keys(n.k).forEach(function (k) { walk(n.k[k]); }); })(this.c); return sum; };
  PC.prototype.freeBytes = function () { return Math.max(0, this.free - (this.used() - this.used0)); };

  /* ── reading a line ── */
  function words(s) {
    var out = [], cur = '', q = false, any = false, i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s.charAt(i);
      if (ch === '"') { q = !q; any = true; continue; }
      if (!q && /\s/.test(ch)) { if (any || cur) out.push(cur); cur = ''; any = false; continue; }
      cur += ch;
    }
    if (any || cur) out.push(cur);
    return out;
  }
  /* Splits at | and finds > or >> (outside quotes). */
  function pieces(line) {
    var segs = [], cur = '', q = false, i, ch, out = null;
    for (i = 0; i < line.length; i++) {
      ch = line.charAt(i);
      if (ch === '"') q = !q;
      if (!q && ch === '|') { segs.push(cur); cur = ''; continue; }
      if (!q && ch === '>') {
        var app = line.charAt(i + 1) === '>', rest = line.slice(i + (app ? 2 : 1)).trim(), m = /^("[^"]*"|\S+)\s*(.*)$/.exec(rest), err = /\s2$/.test(cur);
        if (/\s[12]$/.test(cur)) cur = cur.slice(0, -1);
        if (!err && out === null) out = { to: m ? m[1].replace(/"/g, '') : '', add: app };
        line = line.slice(0, i) + (m && m[2] ? ' ' + m[2] : ''); i--;
        continue;
      }
      cur += ch;
    }
    segs.push(cur);
    return { segs: segs.map(function (x) { return x.trim(); }), out: out };
  }
  PC.prototype.expand = function (s) {
    var me = this, v = { userprofile: 'C:\\Users\\' + this.who(), username: this.who(), computername: HOST, temp: 'C:\\Users\\' + this.who() + '\\AppData\\Local\\Temp', tmp: 'C:\\Users\\' + this.who() + '\\AppData\\Local\\Temp',
      systemroot: 'C:\\WINDOWS', windir: 'C:\\WINDOWS', homedrive: 'C:', homepath: '\\Users\\' + this.who(), systemdrive: 'C:', date: TODAY, appdata: 'C:\\Users\\' + this.who() + '\\AppData\\Roaming', localappdata: 'C:\\Users\\' + this.who() + '\\AppData\\Local' };
    return s.replace(/%([A-Za-z_]+)%/g, function (m, k) { return k.toLowerCase() === 'cd' ? me.here(me.cwd) : v[k.toLowerCase()] !== undefined ? v[k.toLowerCase()] : m; });
  };

  /* Runs one line typed at the prompt; returns what it prints. */
  PC.prototype.exec = function (line) {
    if (this.pending) { var p = this.pending; this.pending = null; return p.call(this, line); }
    this.line = line;
    var raw = this.expand(line.trim()), pc = pieces(raw), out = this.cmd(pc.segs[0]), i;
    for (i = 1; i < pc.segs.length; i++) out = this.filter(pc.segs[i], out);
    if (pc.out) {
      if (this.pending) return out;
      var t = pc.out.to;
      if (/^nul$/i.test(t)) return '';
      var w = this.writeFile(t, out === '' ? '' : String(out) + '\n', pc.out.add);
      return w || '';
    }
    return out;
  };
  PC.prototype.filter = function (seg, text) {
    var w = words(seg), cmd = low(w[0] || ''), opts = w.slice(1).filter(function (x) { return /^\//.test(x); }).map(low), args = w.slice(1).filter(function (x) { return !/^\//.test(x); });
    var ls = String(text || '').replace(/^\n/, '').split('\n'), ci = opts.indexOf('/i') >= 0;
    if (cmd === 'find') {
      this.key('find'); if (!args.length) return this.fail('FIND: Parameter format not correct');
      var needle = args[0], nv = opts.indexOf('/v') >= 0;
      return ls.filter(function (l) { var hit = ci ? low(l).indexOf(low(needle)) >= 0 : l.indexOf(needle) >= 0; return nv ? !hit : hit; }).join('\n');
    }
    if (cmd === 'findstr') {
      this.key('find');
      var lit = opts.filter(function (o) { return /^\/c:/.test(o); }), terms = lit.length ? w.slice(1).filter(function (x) { return /^\/c:/i.test(x); }).map(function (x) { return x.slice(3); }) : args.join(' ').split(/\s+/).filter(Boolean), begin = opts.indexOf('/b') >= 0;
      return ls.filter(function (l) { var L = ci ? low(l) : l; return terms.some(function (t) { t = ci ? low(t) : t; return begin ? L.indexOf(t) === 0 : L.indexOf(t) >= 0; }); }).join('\n');
    }
    if (cmd === 'more') return text;
    if (cmd === 'sort') return ls.filter(function (l) { return l !== ''; }).sort(function (a, b) { return low(a) < low(b) ? -1 : low(a) > low(b) ? 1 : 0; }).join('\n');
    if (!cmd) return this.fail('The syntax of the command is incorrect.');
    return this.fail(NOTRECOG(w[0]));
  };
  PC.prototype.writeFile = function (to, text, add) {
    var parts = this.parts(to), dir = parts && this.node(parts.slice(0, -1));
    if (!parts || !dir || !dir.d) return this.fail('The system cannot find the path specified.');
    if (this.guarded(parts) || this.locked(parts)) return this.fail(DENIED);
    var name = parts[parts.length - 1], f = dir.k[low(name)];
    if (f && f.d) return this.fail(DENIED);
    if (!f) { f = dir.k[low(name)] = F(name, 0, { text: '', t: TODAY + '  ' + NOW }); }
    f.text = (add && f.text !== null ? f.text : '') + text; f.size = bytes(f.text); f.t = TODAY + '  ' + NOW;
    return '';
  };

  var GUI = { notepad: 'notepad.exe', 'notepad.exe': 'notepad.exe', taskmgr: 'Task Manager', 'taskmgr.exe': 'Task Manager', control: 'Control Panel', explorer: 'File Explorer', 'services.msc': 'Services', 'devmgmt.msc': 'Device Manager', 'eventvwr': 'Event Viewer', 'eventvwr.msc': 'Event Viewer', 'ncpa.cpl': 'Network Connections', cleanmgr: 'Disk Cleanup', msinfo32: 'System Information', mstsc: 'Remote Desktop Connection', winver: 'About Windows', 'compmgmt.msc': 'Computer Management', 'lusrmgr.msc': 'Local Users and Groups' };
  var REAL = /^(arp|netstat|getmac|route|netsh|pathping|wmic|robocopy|xcopy|attrib|icacls|gpupdate|gpresult|diskpart|bcdedit|reg|where|set|path|tree|fc|compact|cipher|format|label|vol|driverquery|schtasks|start|runas|pushd|popd|title|color|prompt|doskey|chcp|assoc|ftype|mklink|subst|replace|time|date|pause|call|for|if|goto|shift|setlocal|endlocal|verify|openfiles|recover|print|comp|more|sort|find|findstr|msiexec|winget|curl|tar|ssh|wsl|bitsadmin|certutil|cscript|wscript|klist|w32tm|qwinsta|quser|logoff|mountvol|fsutil|defrag|cleanmgr|sigverif|systemreset|powercfg)$/i;

  PC.prototype.cmd = function (seg) {
    var em = /^\s*echo(?:([\s.:\/])(.*))?$/i.exec(seg);
    if (em) { this.key('echo'); return !em[1] || (/\s/.test(em[1]) && !em[2].trim()) ? 'ECHO is on.' : em[1] === '/' && em[2] === '?' ? 'Displays messages, or turns command-echoing on or off.\n\n  ECHO [ON | OFF]\n  ECHO [message]' : em[2]; }
    var w = words(seg), first = w[0] || '', m;
    if (!first) return '';
    if ((m = /^(cd|chdir|dir|md|mkdir|del|erase|type|copy|move|rd|rmdir|ver|cls)([\\\/.].*)$/i.exec(first))) { w.splice(0, 1, m[1], m[2]); first = m[1]; }
    var c = low(first), args = w.slice(1), sw = args.filter(function (x) { return /^\/./.test(x); }).map(low), rest = args.filter(function (x) { return !/^\/./.test(x); });
    if (sw.indexOf('/?') >= 0 && c !== 'echo') return this.usage(c, first);
    switch (c) {
      case 'cd': case 'chdir': this.key('cd'); return this.cd(seg.replace(/^\s*\S+?(?=[\s\\\/.]|$)/, '').trim());
      case 'dir': this.key('dir'); return this.dir(rest, sw);
      case 'type': this.key('type'); return this.type(rest);
      case 'copy': this.key('copy'); return this.copy(rest, sw, false);
      case 'move': this.key('move'); return this.copy(rest, sw, true);
      case 'del': case 'erase': this.key('del'); return this.del(rest, sw);
      case 'md': case 'mkdir': this.key('mkdir'); return this.mkdir(rest);
      case 'rd': case 'rmdir': this.key('rd'); return this.rd(rest, sw);
      case 'ren': case 'rename': this.key('ren'); return this.ren(rest);
      case 'cls': this.key('cls'); this.cleared = true; return '';
      case 'ver': this.key('ver'); return '\nMicrosoft Windows [Version ' + VER + ']';
      case 'hostname': this.key('hostname'); return HOST;
      case 'whoami': this.key('whoami'); return low(HOST) + '\\' + low(this.who());
      case 'help': this.key('help'); return !rest.length ? this.helpList() : USAGE[low(rest[0])] || KNOWN.test(rest[0]) ? this.usage(low(rest[0]), rest[0]) : 'This command is not supported by the help utility.  Try "' + rest[0] + ' /?".';
      case 'exit': this.closed = true; return '(The window closes. Open Command Prompt again to carry on.)';
      case 'rem': return '';
      case 'ipconfig': return this.ipconfig(sw, args);
      case 'ping': return this.ping(args);
      case 'tracert': return this.tracert(args);
      case 'nslookup': return this.nslookup(args);
      case 'systeminfo': this.key('systeminfo'); return this.systeminfo();
      case 'tasklist': return this.tasklist(args);
      case 'taskkill': return this.taskkill(args);
      case 'sc': return this.sc(args);
      case 'net': return this.netCmd(args);
      case 'sfc': return this.sfc(sw);
      case 'dism': return this.dism(sw);
      case 'chkdsk': return this.chkdsk(rest, sw);
      case 'shutdown': return this.shutdown(args);
      case 'powershell': case 'pwsh': return '(PowerShell starts here on a real PC. It comes in Level 2: Loop’s practice PC only has Command Prompt for now.)';
    }
    if (GUI[c] || GUI[c + '.exe']) {
      var what = GUI[c] || GUI[c + '.exe'];
      if (what === 'notepad.exe') { this.procs.push({ n: 'notepad.exe', pid: this.nextPid += 36, s: 'Console', mem: 18240, win: true, hung: false, user: true, boot: false }); return '(Notepad opens in a window of its own.)'; }
      return '(' + what + ' opens in a window of its own. The practice PC can’t show windows, only Command Prompt.)';
    }
    if (REAL.test(c) || /\.(exe|msc|cpl)$/i.test(c)) return MISSING;
    return this.fail(NOTRECOG(first));
  };

  /* ── folders and files ── */
  PC.prototype.cd = function (arg) {
    var a = arg.replace(/^\/d\s*/i, '').replace(/"/g, '').trim();
    if (!a) return this.here(this.cwd);
    var parts = this.parts(a), n = parts && this.node(parts);
    if (!n) return this.fail('The system cannot find the path specified.');
    if (!n.d) return this.fail('The directory name is invalid.');
    if (this.locked(parts)) return this.fail(DENIED);
    this.cwd = parts; return '';
  };
  var stamp = function (f) { return f.t; };
  PC.prototype.dirLines = function (dir, parts, entries, bare, full) {
    var me = this;
    return entries.map(function (f) {
      if (bare) return full ? me.here(parts.concat([f.n])) : f.n;
      return stamp(f) + (f.d ? '    <DIR>          ' : lpad(comma(f.size), 18) + ' ') + f.n;
    });
  };
  PC.prototype.dir = function (rest, sw) {
    var me = this, all = sw.some(function (s) { return /^\/a/.test(s); }), bare = sw.indexOf('/b') >= 0, deep = sw.indexOf('/s') >= 0, ord = sw.filter(function (s) { return /^\/o/.test(s); })[0];
    var target = rest.length ? rest.join(' ') : '', parts = target ? this.parts(target) : this.cwd.slice(), pat = null;
    if (!parts) return this.fail('The system cannot find the path specified.');
    var n = this.node(parts);
    if (!n || !n.d) {
      var dirParts = parts.slice(0, -1), dn = this.node(dirParts), last = parts[parts.length - 1];
      if (dn && dn.d && (hasWild(last) || !n)) { pat = last; parts = dirParts; n = dn; }
      else if (n && !n.d) { pat = n.n; parts = dirParts; n = dn; }
      else { return bare ? this.fail('File Not Found') : this.head(this.canonParts(parts.slice(0, -1))) + '\n' + this.fail('File Not Found'); }
    }
    if (this.locked(parts)) return this.fail(DENIED);
    var sorter = function (list) {
      if (!ord) return list;
      var desc = /-/.test(ord), by = ord.replace(/^\/o:?-?/, '') || 'n', s = list.slice();
      s.sort(function (a, b) { var r = by === 's' ? (a.d === b.d ? (a.size || 0) - (b.size || 0) : a.d ? -1 : 1) : by === 'd' ? 0 : (a.d !== b.d && !by ? 0 : sortNames(a, b)); if (by === 'n' && a.d !== b.d) r = a.d ? -1 : 1; return desc ? -r : r; });
      return s;
    };
    var blocks = [], files = 0, dirs = 0, size = 0, found = false;
    var one = function (node, pp) {
      var entries = sorter(me.list(node, pat, all)), shown = pp.length > 1 && !pat && !bare ? [{ n: '.', d: true, t: node.t }, { n: '..', d: true, t: node.t }] : [];
      var listed = shown.concat(entries);
      if (entries.length || (!pat && !deep)) {
        found = found || entries.length > 0 || !pat;
        var f = entries.filter(function (e) { return !e.d; }), sz = f.reduce(function (a, e) { return a + e.size; }, 0), dd = listed.filter(function (e) { return e.d; }).length;
        files += f.length; dirs += dd; size += sz;
        if (bare) blocks.push(me.dirLines(node, me.canonParts(pp), entries, true, deep).join('\n'));
        else blocks.push(' Directory of ' + me.here(deep ? me.canonParts(pp) : pp) + '\n\n' + me.dirLines(node, pp, listed).join('\n') + '\n' + lpad(f.length, 16) + ' File(s) ' + lpad(comma(sz), 14) + ' bytes' + (deep ? '' : '\n' + lpad(dd, 16) + ' Dir(s) ' + lpad(comma(me.freeBytes()), 15) + ' bytes free'));
      }
      if (deep) me.list(node, null, all).filter(function (e) { return e.d; }).forEach(function (e) { if (!me.admin && e.a) return; one(e, pp.concat([e.n])); });
    };
    one(n, parts);
    if (!found && !blocks.length) return bare ? this.fail('File Not Found') : this.head(parts) + '\n' + this.fail('File Not Found');
    if (bare) return blocks.filter(Boolean).join('\n') || this.fail('File Not Found');
    var out = this.head() + '\n' + blocks.join('\n\n');
    if (deep) out += '\n\n     Total Files Listed:\n' + lpad(files, 16) + ' File(s) ' + lpad(comma(size), 14) + ' bytes\n' + lpad(dirs, 16) + ' Dir(s) ' + lpad(comma(this.freeBytes()), 15) + ' bytes free';
    return out;
  };
  PC.prototype.canonParts = function (p) { return this.canon(p); };
  PC.prototype.head = function (parts) { return ' Volume in drive C has no label.\n Volume Serial Number is 6E2A-91C4\n' + (parts ? '\n Directory of ' + this.here(parts) + '\n' : ''); };
  PC.prototype.type = function (rest) {
    if (!rest.length) return this.fail('The syntax of the command is incorrect.');
    var parts = this.parts(rest[0]), n = parts && this.node(parts);
    if (!n) return this.fail('The system cannot find the file specified.');
    if (n.d || this.locked(parts)) return this.fail(DENIED);
    if (n.text === null) return '(' + n.n + ' isn’t a text file, so `type` would fill the window with symbols. Open it in the program that made it.)';
    return n.text.replace(/\n$/, '');
  };
  /* copy and move: one file, several (with * or ?), or a folder's files. A name that's already there means a question. */
  PC.prototype.copy = function (rest, sw, move) {
    var me = this, yes = sw.indexOf('/y') >= 0, word = move ? 'moved' : 'copied';
    if (!rest.length) return this.fail('The syntax of the command is incorrect.');
    var src = this.parts(rest[0]), dstArg = rest[1] || '.', dst = this.parts(dstArg);
    if (!src || !dst) return this.fail('The system cannot find the path specified.');
    var sn = this.node(src), sdir = this.node(src.slice(0, -1)), many = false, list = [];
    if (sn && sn.d && !move) { list = this.list(sn, null, false).filter(function (e) { return !e.d; }).map(function (e) { return { f: e, dir: sn, from: src.concat([e.n]) }; }); many = true; }
    else if (sn) list = [{ f: sn, dir: sdir, from: src }];
    else if (sdir && sdir.d && hasWild(src[src.length - 1])) { list = this.list(sdir, src[src.length - 1], false).filter(function (e) { return !e.d; }).map(function (e) { return { f: e, dir: sdir, from: src.slice(0, -1).concat([e.n]) }; }); many = true; }
    if (!list.length) return this.fail('The system cannot find the file specified.' + (move ? '' : '\n        0 file(s) copied.'));
    if (this.locked(src) || this.guarded(dst) || this.locked(dst) || (move && this.guarded(src))) return this.fail(DENIED + (move ? '' : '\n        0 file(s) copied.'));
    var dn = this.node(dst), into = dn && dn.d, ddir = into ? dn : this.node(dst.slice(0, -1));
    if (!ddir || !ddir.d) return this.fail('The system cannot find the path specified.' + (move ? '' : '\n        0 file(s) copied.'));
    if (list.length > 1 && !into) { if (move) return this.fail('Cannot move multiple files to a single file.'); }
    var lines = [], done = 0, dirs = 0, all = yes, i = 0;
    var step = function () {
      for (; i < list.length; i++) {
        var it = list[i], name = into ? it.f.n : dst[dst.length - 1], there = ddir.k[low(name)], to = me.canon(into ? dst.concat([name]) : dst);
        if (there === it.f) { if (!move) return finish(me.fail('The file cannot be copied onto itself.')); done++; continue; }
        if (many) lines.push(move ? me.here(me.canon(it.from)) : it.f.n);
        if (there && !all) {
          var wait = function (ans) {
            var a = low(ans.trim()).charAt(0);
            if (a === 'a') all = true;
            if (a === 'y' || a === 'a') put(it, name); else if (a !== 'n') { me.pending = wait; return 'Overwrite ' + me.here(to) + '? (Yes/No/All): '; }
            i++; return step();
          };
          me.pending = wait;
          var ask = (lines.length ? lines.join('\n') + '\n' : '') + 'Overwrite ' + me.here(to) + '? (Yes/No/All): '; lines = []; return ask;
        }
        put(it, name);
      }
      return finish();
    };
    var put = function (it, name) {
      var f = it.f;
      if (f.d) { dirs++; } else done++;
      if (move) { delete it.dir.k[low(f.n)]; f.n = name; ddir.k[low(name)] = f; }
      else { var c = copy(f); c.n = name; ddir.k[low(name)] = c; }
    };
    var finish = function (errText) {
      var out = lines.concat([errText || (dirs ? '        ' + dirs + ' dir(s) moved.' : '        ' + done + ' file(s) ' + word + '.')]);
      lines = []; return out.join('\n');
    };
    return step();
  };
  PC.prototype.del = function (rest, sw) {
    var me = this, quiet = sw.indexOf('/q') >= 0, deep = sw.indexOf('/s') >= 0;
    if (!rest.length) return this.fail('The syntax of the command is incorrect.');
    var outs = [];
    var one = function (arg, then) {
      var parts = me.parts(arg); if (!parts) return then(me.fail('The filename, directory name, or volume label syntax is incorrect.'));
      var n = me.node(parts), dir = me.node(parts.slice(0, -1)), last = parts[parts.length - 1], pat = null;
      if (me.locked(parts)) return then(me.fail(DENIED));
      if (n && n.d) { dir = n; pat = '*'; parts = parts.concat(['*']); }
      else if (!n && dir && dir.d && hasWild(last)) pat = last;
      else if (!n) return then(me.fail('Could Not Find ' + me.here(parts)));
      var go = function () {
        var hit = [], walk = function (d, pp) {
          me.list(d, pat || n.n, true).forEach(function (f) { if (!f.d && !f.s) hit.push({ d: d, f: f, p: pp.concat([f.n]) }); else if (!f.d && f.s && !me.admin) hit.push({ d: d, f: f, p: pp.concat([f.n]), no: true }); });
          if (deep) me.list(d, null, true).forEach(function (e) { if (e.d) walk(e, pp.concat([e.n])); });
        };
        walk(dir, parts.slice(0, -1));
        if (!hit.length) return then(me.fail('Could Not Find ' + me.here(parts)));
        var out = [];
        hit.forEach(function (h) {
          var full = me.here(me.canon(h.p));
          if (h.no || me.guarded(h.p)) { out.push(full); out.push(me.fail(DENIED)); return; }
          if (me.inUse(h.p)) { out.push(full); out.push(me.fail('The process cannot access the file because it is being used by another process.')); return; }
          delete h.d.k[low(h.f.n)];
          if (deep) out.push('Deleted file - ' + full);
        });
        return then(out.join('\n'));
      };
      if (pat === '*' && !quiet) {
        var q = me.here(me.canon(parts.slice(0, -1)).concat(['*'])) + ', Are you sure (Y/N)? ';
        var wait = function (ans) { var a = low(ans.trim()); if (a === 'y' || a === 'yes') return go(); if (a === 'n' || a === 'no') return then(''); me.pending = wait; return q; };
        me.pending = wait; return q;
      }
      return go();
    };
    var k = -1, next = function (prev) {
      if (prev) outs.push(prev);
      k++;
      if (k >= rest.length) { var done = outs.join('\n'); outs = []; return done; }
      var r = one(rest[k], next);
      if (me.pending) { var before = outs.join('\n'); outs = []; return (before ? before + '\n' : '') + r; }
      return r;
    };
    return next('');
  };
  PC.prototype.inUse = function (parts) { return /\\spool\\printers\\/i.test(this.here(parts)) && this.svc.spooler.on; };
  PC.prototype.mkdir = function (rest) {
    var me = this, out = [];
    if (!rest.length) return this.fail('The syntax of the command is incorrect.');
    rest.forEach(function (a) {
      var parts = me.parts(a); if (!parts || /[<>:|?*]/.test(parts.slice(1).join(''))) { out.push(me.fail('The filename, directory name, or volume label syntax is incorrect.')); return; }
      if (me.node(parts)) { out.push(me.fail('A subdirectory or file ' + a + ' already exists.')); return; }
      if (me.guarded(parts) || me.locked(parts)) { out.push(me.fail(DENIED)); return; }
      var n = me.c, i; for (i = 1; i < parts.length; i++) { var k = low(parts[i]); if (!n.k[k]) n.k[k] = D(parts[i], [], { t: TODAY + '  ' + NOW }); n = n.k[k]; if (!n.d) { out.push(me.fail('The system cannot find the path specified.')); return; } }
    });
    return out.join('\n');
  };
  PC.prototype.rd = function (rest, sw) {
    var me = this, deep = sw.indexOf('/s') >= 0, quiet = sw.indexOf('/q') >= 0;
    if (!rest.length) return this.fail('The syntax of the command is incorrect.');
    var parts = this.parts(rest[0]), n = parts && this.node(parts), dir = parts && this.node(parts.slice(0, -1));
    if (!n) return this.fail('The system cannot find the file specified.');
    if (!n.d) return this.fail('The directory name is invalid.');
    if (this.guarded(parts) || this.locked(parts)) return this.fail(DENIED);
    if (low(this.here(this.cwd)).indexOf(low(this.here(this.canon(parts)))) === 0) return this.fail('The process cannot access the file because it is being used by another process.');
    if (keys(n.k).length && !deep) return this.fail('The directory is not empty.');
    var go = function () { delete dir.k[low(n.n)]; return ''; };
    if (deep && !quiet) { this.pending = function (ans) { var a = low(ans.trim()); return a === 'y' || a === 'yes' ? go() : ''; }; return rest[0] + ', Are you sure (Y/N)? '; }
    return go();
  };
  PC.prototype.ren = function (rest) {
    if (rest.length < 2) return this.fail('The syntax of the command is incorrect.');
    var parts = this.parts(rest[0]), n = parts && this.node(parts), dir = parts && this.node(parts.slice(0, -1));
    if (/[\\\/]/.test(rest[1])) return this.fail('The syntax of the command is incorrect.');
    if (!n || dir.k[low(rest[1])] && dir.k[low(rest[1])] !== n) return this.fail('A duplicate file name exists, or the file\ncannot be found.');
    if (this.guarded(parts)) return this.fail(DENIED);
    delete dir.k[low(n.n)]; n.n = rest[1]; dir.k[low(rest[1])] = n; return '';
  };

  /* ── the network ── */
  PC.prototype.myIp = function () { var n = this.net; return !n.cable || n.mode === 'released' ? '' : n.mode === 'apipa' ? '169.254.38.112' : n.ip; };
  /* Whether a packet to `ip` comes back: ok, timeout, unreach (no answer on the local network), fail (nowhere to send it) */
  PC.prototype.reach = function (ip) {
    var n = this.net, me = this.myIp();
    if (/^127\./.test(ip)) return 'ok';
    if (!me) return 'fail';
    if (ip === me) return 'ok';
    if (n.mode === 'apipa') return /^169\.254\./.test(ip) ? 'unreach' : 'fail';
    if (ip.indexOf(LAN) === 0) return MACHINES[ip] && !n.down[ip] ? 'ok' : 'unreach';
    if (n.down['192.168.1.1']) return 'unreach';
    if (!n.inet || !MACHINES[ip] || n.down[ip]) return 'timeout';
    return 'ok';
  };
  PC.prototype.dnsServer = function () { return '192.168.1.1'; };
  /* Asks a DNS server: { ip } or { nx } or { timeout } or { fail } */
  PC.prototype.ask = function (name, server) {
    var n = this.net;
    if (this.reach(server) !== 'ok') return { timeout: true };
    if (server === '192.168.1.1') {
      if (!n.dnsUp) return { timeout: true };
      if (NAMES[name] && !isLocalName(name) && !n.inet) return { fail: true };
      return NAMES[name] ? { ip: NAMES[name], local: isLocalName(name) } : isLocalName(name) || !n.inet ? (isLocalName(name) ? { nx: true } : { fail: true }) : { nx: true };
    }
    if (MACHINES[server] && MACHINES[server].name) return NAMES[name] && !isLocalName(name) ? { ip: NAMES[name] } : { nx: true };
    return { timeout: true };
  };
  var fqdn = function (name) { name = low(name).replace(/\.$/, ''); return name.indexOf('.') < 0 ? name + '.' + SUFFIX : name; };
  /* What a program gets when it looks a name up: the DNS cache first, then the server. */
  PC.prototype.lookup = function (name) {
    if (isIp(name)) return { ip: name };
    var full = fqdn(name), hit = this.cache[full];
    if (hit) return { ip: hit.ip, name: full };
    var r = this.ask(full, this.dnsServer());
    if (r.ip) { this.cache[full] = { ip: r.ip, ttl: r.local ? 600 : 300 }; return { ip: r.ip, name: full }; }
    return { none: true };
  };
  var dotted = function (label, value) {
    var s = '   ' + label, SPECIAL = { 'Connection-specific DNS Suffix': '  . ', 'Primary Dns Suffix': '  . . . . . . . ' };
    if (SPECIAL[label]) s += SPECIAL[label]; else while (s.length < 36) s += s.length % 2 ? '.' : ' ';
    return s + (SPECIAL[label] ? ': ' : ' : ') + (value === undefined ? '' : value);
  };
  var LINKLOCAL = 'fe80::8d4c:2f1a:61b3:9e07%12', NIC = 'Intel(R) Ethernet Connection (17) I219-LM', MAC = 'B0-4F-13-6A-2C-81';
  PC.prototype.adapter = function (all) {
    var n = this.net, me = this.myIp(), L = [];
    L.push('Ethernet adapter Ethernet:', '');
    if (!n.cable) {
      L.push(dotted('Media State', 'Media disconnected'), dotted('Connection-specific DNS Suffix'));
      if (all) L.push(dotted('Description', NIC), dotted('Physical Address', MAC), dotted('DHCP Enabled', 'Yes'), dotted('Autoconfiguration Enabled', 'Yes'));
      return L.join('\n');
    }
    var dhcp = n.mode === 'dhcp';
    L.push(dotted('Connection-specific DNS Suffix', dhcp ? SUFFIX : ''));
    if (all) L.push(dotted('Description', NIC), dotted('Physical Address', MAC), dotted('DHCP Enabled', 'Yes'), dotted('Autoconfiguration Enabled', 'Yes'));
    L.push(dotted('Link-local IPv6 Address', LINKLOCAL + (all ? '(Preferred) ' : '')).replace(/ $/, ''));
    if (dhcp) L.push(dotted('IPv4 Address', me + (all ? '(Preferred) ' : '')).replace(/ $/, ''), dotted('Subnet Mask', '255.255.255.0'));
    else if (n.mode === 'apipa') L.push(dotted('Autoconfiguration IPv4 Address', me + (all ? '(Preferred) ' : '')).replace(/ $/, ''), dotted('Subnet Mask', '255.255.0.0'));
    if (all && dhcp) L.push(dotted('Lease Obtained', n.leased), dotted('Lease Expires', n.leased.replace(/^(\d\d)/, function (d) { return ('0' + (+d + 1)).slice(-2); })));
    L.push(dotted('Default Gateway', dhcp ? '192.168.1.1' : ''));
    if (all) {
      if (dhcp) L.push(dotted('DHCP Server', '192.168.1.1'));
      L.push(dotted('DHCPv6 IAID', '112217875'), dotted('DHCPv6 Client DUID', '00-01-00-01-2E-91-4C-17-' + MAC));
      L.push(dhcp ? dotted('DNS Servers', '192.168.1.1') : dotted('DNS Servers', 'fec0:0:0:ffff::1%1') + '\n' + pad('', 39) + 'fec0:0:0:ffff::2%1\n' + pad('', 39) + 'fec0:0:0:ffff::3%1');
      L.push(dotted('NetBIOS over Tcpip', 'Enabled'));
    }
    return L.join('\n');
  };
  PC.prototype.ipShow = function (all) {
    var head = '\nWindows IP Configuration\n\n';
    if (all) head += [dotted('Host Name', HOST), dotted('Primary Dns Suffix'), dotted('Node Type', 'Hybrid'), dotted('IP Routing Enabled', 'No'), dotted('WINS Proxy Enabled', 'No'), dotted('DNS Suffix Search List', this.net.mode === 'dhcp' && this.net.cable ? SUFFIX : '')].join('\n') + '\n\n';
    else head += '\n';
    return head + this.adapter(all);
  };
  PC.prototype.ipconfig = function (sw, args) {
    var n = this.net, o = sw[0] || '';
    if (!o) { this.key('ipconfig'); return this.ipShow(false); }
    if (o === '/all') { this.key('ipconfig /all'); return this.ipShow(true); }
    if (o === '/flushdns') { this.key('ipconfig /flushdns'); this.cache = {}; return '\nWindows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.'; }
    if (o === '/displaydns') {
      this.key('ipconfig /displaydns'); var c = this.cache;
      return '\nWindows IP Configuration\n\n' + keys(c).map(function (k) { return '    ' + k + '\n    ----------------------------------------\n    Record Name . . . . . : ' + k + '\n    Record Type . . . . . : 1\n    Time To Live  . . . . : ' + c[k].ttl + '\n    Data Length . . . . . : 4\n    Section . . . . . . . : Answer\n    A (Host) Record . . . : ' + c[k].ip + '\n\n'; }).join('');
    }
    if (o === '/release' || o === '/renew') {
      this.key('ipconfig ' + o);
      if (!n.cable) return '\nWindows IP Configuration\n\nNo operation can be performed on Ethernet while it has its media disconnected.';
      if (o === '/release') { n.mode = 'released'; return '\nWindows IP Configuration\n\n\nEthernet adapter Ethernet:\n\n' + dotted('Connection-specific DNS Suffix') + '\n' + dotted('Link-local IPv6 Address', LINKLOCAL) + '\n' + dotted('Default Gateway'); }
      if (!n.dhcp || n.down['192.168.1.1']) { n.mode = 'apipa'; return '\nWindows IP Configuration\n\nAn error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.'; }
      n.mode = 'dhcp'; n.leased = '09 December 2026 ' + NOW + ':20';
      return this.ipShow(false);
    }
    if (o === '/registerdns' && !this.admin) return this.fail('\nWindows IP Configuration\n\nThe requested operation requires elevation.');
    if (/^\/(registerdns|release6|renew6|showclassid|setclassid|allcompartments)/.test(o)) return MISSING;
    return this.fail('\nError: unrecognized or incomplete command line.\n\n' + this.usage('ipconfig', 'ipconfig').replace(/^\n/, ''));
  };
  PC.prototype.ping = function (args) {
    var count = 4, size = 32, target = null, forever = false, i, a;
    this.key('ping');
    for (i = 0; i < args.length; i++) {
      a = args[i];
      if (/^[-\/]n$/i.test(a)) { count = Math.max(1, Math.min(20, +args[++i] || 4)); continue; }
      if (/^[-\/]l$/i.test(a)) { size = +args[++i] || 32; continue; }
      if (/^[-\/]w$/i.test(a)) { i++; continue; }
      if (/^[-\/]t$/i.test(a)) { forever = true; continue; }
      if (/^[-\/][46a]$/i.test(a)) continue;
      if (/^[-\/]/.test(a)) return this.fail('Bad option ' + a + '.\n' + this.usage('ping', 'ping').replace(/^\n/, ''));
      target = a;
    }
    if (!target) return this.fail(this.usage('ping', 'ping').replace(/^\n/, ''));
    var look = this.lookup(target);
    if (look.none) return 'Ping request could not find host ' + target + '. Please check the name and try again.';
    var ip = look.ip, res = this.reach(ip), m = MACHINES[ip] || MACHINES['127.0.0.1'], me = this.myIp(), out = ['', 'Pinging ' + (look.name ? look.name + ' [' + ip + ']' : ip) + ' with ' + size + ' bytes of data:'], got = 0, times = [];
    if (forever) count = 4;
    for (i = 0; i < count; i++) {
      if (res === 'ok') { var t = (ip === me || /^127\./.test(ip)) ? 0 : m.ms[i % 4]; times.push(t); got++; out.push('Reply from ' + ip + ': bytes=' + size + ' time' + (t ? '=' + t : '<1') + 'ms TTL=' + (ip === me || /^127\./.test(ip) ? 128 : m.ttl)); }
      else if (res === 'unreach') { got++; out.push('Reply from ' + me + ': Destination host unreachable.'); }
      else if (res === 'fail') out.push('PING: transmit failed. General failure. ');
      else out.push('Request timed out.');
    }
    out.push('', 'Ping statistics for ' + ip + ':', '    Packets: Sent = ' + count + ', Received = ' + got + ', Lost = ' + (count - got) + ' (' + Math.round((count - got) * 100 / count) + '% loss),');
    if (times.length) {
      var mn = Math.min.apply(null, times), mx = Math.max.apply(null, times), av = Math.floor(times.reduce(function (x, y) { return x + y; }, 0) / times.length);
      out.push('Approximate round trip times in milli-seconds:', '    Minimum = ' + mn + 'ms, Maximum = ' + mx + 'ms, Average = ' + av + 'ms');
    }
    if (forever) out.push('Control-C', '^C');
    return out.join('\n').replace(/ +$/gm, function (s) { return s; });
  };
  PC.prototype.tracert = function (args) {
    this.key('tracert');
    var target = args.filter(function (a) { return !/^[-\/]/.test(a); }).pop();
    if (!target) return this.fail(this.usage('tracert', 'tracert').replace(/^\n/, ''));
    var look = this.lookup(target);
    if (look.none) return 'Unable to resolve target system name ' + target + '.';
    var ip = look.ip, m = MACHINES[ip], name = look.name || (m && m.name && this.net.dnsUp && this.net.inet && this.reach(this.dnsServer()) === 'ok' ? m.name : null), res = this.reach(ip), me = this.myIp();
    var hd = name ? '\nTracing route to ' + name + ' [' + ip + ']\nover a maximum of 30 hops:\n' : '\nTracing route to ' + ip + ' over a maximum of 30 hops\n';
    var row = function (h, ms, who) { return lpad(h, 3) + ms.map(function (t) { return lpad(t ? t : '<1', 6) + ' ms'; }).join('') + '  ' + who; };
    var star = function (h) { return lpad(h, 3) + '     *        *        *     Request timed out.'; };
    var L = [];
    if (res === 'fail') return hd + '\nTransmit error: code 1231.\n\nTrace complete.';
    if (/^127\./.test(ip) || ip === me) L.push(row(1, [0, 0, 0], ip));
    else if (ip.indexOf(LAN) === 0) L.push(res === 'ok' ? row(1, [0, 0, 0], ip) : '  1  ' + HOST + ' [' + me + ']  reports: Destination host unreachable.');
    else {
      var h, last = this.net.inet && !this.net.down['192.168.1.1'] ? ROUTE.length : this.net.down['192.168.1.1'] ? 0 : 1;
      for (h = 0; h < last; h++) L.push(row(h + 1, HOPMS[h], ROUTE[h]));
      if (res === 'ok') L.push(row(last + 1, (m.ms.slice(0, 3)), ip));
      else for (h = last; h < 30; h++) L.push(star(h + 1));
    }
    return hd + '\n' + L.join('\n') + '\n\nTrace complete.';
  };
  PC.prototype.nslookup = function (args) {
    this.key('nslookup');
    var a = args.filter(function (x) { return !/^-/.test(x); });
    if (!a.length) return '(The practice PC doesn’t do nslookup’s question-and-answer mode. Put a name after it: `nslookup www.loop.example`.)';
    var name = a[0], server = a[1] || this.dnsServer();
    if (a[1] && !isIp(a[1])) { var sl = this.lookup(a[1]); if (sl.none) return this.fail('*** Can\'t find address for server ' + a[1] + ': Non-existent domain'); server = sl.ip; }
    var sname = MACHINES[server] && MACHINES[server].name || 'UnKnown', full = isIp(name) ? name : fqdn(name);
    var head = 'Server:  ' + sname + '\nAddress:  ' + server + '\n';
    var r = isIp(name) ? (MACHINES[name] && MACHINES[name].name ? { ptr: MACHINES[name].name } : { nx: true }) : this.ask(full, server);
    if (r.timeout) return 'DNS request timed out.\n    timeout was 2 seconds.\nServer:  UnKnown\nAddress:  ' + server + '\n\nDNS request timed out.\n    timeout was 2 seconds.\nDNS request timed out.\n    timeout was 2 seconds.\n*** Request to UnKnown timed-out';
    if (r.nx) return head + '\n*** ' + sname + ' can\'t find ' + (isIp(name) ? name : full) + ': Non-existent domain';
    if (r.fail) return head + '\n*** ' + sname + ' can\'t find ' + full + ': Server failed';
    if (r.ptr) return head + '\nName:    ' + r.ptr + '\nAddress:  ' + name + '\n';
    return head + '\n' + (r.local ? '' : 'Non-authoritative answer:\n') + 'Name:    ' + full + '\nAddress:  ' + r.ip + '\n';
  };

  /* ── the PC itself ── */
  PC.prototype.memFree = function () { var kb = this.procs.reduce(function (a, p) { return a + p.mem; }, 0); return Math.max(312, 16084 - 2650 - Math.round(kb / 1024)); };
  PC.prototype.systeminfo = function () {
    var f = this.memFree(), row = function (k, v) { return pad(k, 27) + v; };
    return ['', row('Host Name:', HOST), row('OS Name:', 'Microsoft Windows 11 Pro'), row('OS Version:', '10.0.26200 N/A Build 26200'), row('OS Manufacturer:', 'Microsoft Corporation'),
      row('OS Configuration:', 'Standalone Workstation'), row('OS Build Type:', 'Multiprocessor Free'), row('Registered Owner:', 'Sam'), row('Registered Organization:', 'N/A'),
      row('Product ID:', '00330-80000-00000-AA412'), row('Original Install Date:', '14/03/2025, 10:22:41'), row('System Boot Time:', this.sys.boot), row('System Manufacturer:', 'Dell Inc.'),
      row('System Model:', 'OptiPlex 7010'), row('System Type:', 'x64-based PC'), row('Processor(s):', '1 Processor(s) Installed.'), pad('', 27) + '[01]: Intel64 Family 6 Model 183 Stepping 1 GenuineIntel ~2100 Mhz',
      row('BIOS Version:', 'Dell Inc. 1.14.0, 12/06/2025'), row('Windows Directory:', 'C:\\WINDOWS'), row('System Directory:', 'C:\\WINDOWS\\system32'), row('Boot Device:', '\\Device\\HarddiskVolume1'),
      row('System Locale:', 'en-gb;English (United Kingdom)'), row('Input Locale:', 'en-gb;English (United Kingdom)'), row('Time Zone:', '(UTC+00:00) Dublin, Edinburgh, Lisbon, London'),
      row('Total Physical Memory:', '16,084 MB'), row('Available Physical Memory:', comma(f) + ' MB'), row('Virtual Memory: Max Size:', '18,516 MB'), row('Virtual Memory: Available:', comma(f + 692) + ' MB'),
      row('Virtual Memory: In Use:', comma(18516 - f - 692) + ' MB'), row('Page File Location(s):', 'C:\\pagefile.sys'), row('Domain:', 'WORKGROUP'), row('Logon Server:', '\\\\' + HOST),
      '(The practice PC stops here. A real PC goes on to list its updates, network cards and more.)'].join('\n');
  };
  var trunc = function (n) { return n.length > 25 ? n.slice(0, 25) : n; };
  PC.prototype.taskRow = function (p) { return pad(trunc(p.n), 25) + ' ' + lpad(p.pid, 8) + ' ' + pad(p.s, 16) + ' ' + lpad(p.s === 'Services' ? 0 : 1, 11) + ' ' + lpad(comma(p.mem) + ' K', 12); };
  PC.prototype.tasklist = function (args) {
    var me = this, fi = [], i, a, extra = { n: 'tasklist.exe', pid: 10236, s: 'Console', mem: 9876 };
    this.key('tasklist');
    for (i = 0; i < args.length; i++) {
      a = args[i];
      if (/^\/fi$/i.test(a)) {
        var f = args[++i] || '', m = /^\s*(imagename|pid|status|memusage|sessionname)\s+(eq|ne|gt|lt|ge|le)\s+(.+?)\s*$/i.exec(f);
        if (!m) return this.fail('ERROR: The search filter cannot be recognized.');
        fi.push({ k: low(m[1]), op: low(m[2]), v: m[3] }); this.key('tasklist /fi'); continue;
      }
      if (/^\/(v|svc|m)$/i.test(a)) return MISSING;
      return this.fail('ERROR: Invalid argument/option - \'' + a + '\'.\nType "TASKLIST /?" for usage.');
    }
    var test = function (p) {
      return fi.every(function (f) {
        var v, w = f.v, cmp;
        if (f.k === 'imagename') { var hit = wild(w).test(p.n); return f.op === 'ne' ? !hit : hit; }
        if (f.k === 'status') { var st = p.hung ? 'not responding' : 'running'; return (f.op === 'ne') !== (st === low(w)); }
        if (f.k === 'sessionname') { return (f.op === 'ne') !== (low(p.s) === low(w)); }
        v = f.k === 'pid' ? p.pid : p.mem; w = +w;
        cmp = { eq: v === w, ne: v !== w, gt: v > w, lt: v < w, ge: v >= w, le: v <= w }[f.op];
        return cmp;
      });
    };
    var rows = this.procs.concat([extra]).filter(test);
    if (!rows.length) return 'INFO: No tasks are running which match the specified criteria.';
    return '\nImage Name                     PID Session Name        Session#    Mem Usage\n========================= ======== ================ =========== ============\n' + rows.map(function (p) { return me.taskRow(p); }).join('\n');
  };
  PC.prototype.taskkill = function (args) {
    var me = this, force = false, tree = false, ims = [], pids = [], i, a, out = [];
    this.key('taskkill');
    for (i = 0; i < args.length; i++) {
      a = low(args[i]);
      if (a === '/f') { force = true; this.key('taskkill /f'); }
      else if (a === '/t') tree = true;
      else if (a === '/im') ims.push(args[++i] || '');
      else if (a === '/pid') pids.push(args[++i] || '');
      else if (a === '/fi') return MISSING;
      else return this.fail('ERROR: Invalid argument/option - \'' + args[i] + '\'.\nType "TASKKILL /?" for usage.');
    }
    if (!ims.length && !pids.length) return this.fail('ERROR: Invalid syntax. Neither /FI nor /PID nor /IM were specified.\nType "TASKKILL /?" for usage.');
    var end = function (p, byPid) {
      var who = byPid ? 'the process with PID ' + p.pid : 'the process "' + p.n + '" with PID ' + p.pid, Who = who.charAt(0).toUpperCase() + who.slice(1);
      var no = function (why) { out.push(me.fail('ERROR: The process ' + (byPid ? 'with PID ' + p.pid : '"' + p.n + '" with PID ' + p.pid) + ' could not be terminated.\nReason: ' + why)); };
      if (p.prot || (p.s === 'Services' && !me.admin)) return no('Access is denied.');
      if (!force && !p.win) return no('This process can only be terminated forcefully (with /F option).');
      if (!force) { out.push('SUCCESS: Sent termination signal to ' + who + '.'); if (!p.hung) me.kill(p); return; }
      out.push('SUCCESS: ' + Who.replace(/^The process/, 'The process') + ' has been terminated.'); me.kill(p);
    };
    ims.forEach(function (n) { var hits = me.procs.filter(function (p) { return wild(n).test(p.n); }); if (!hits.length) out.push(me.fail('ERROR: The process "' + n + '" not found.')); hits.forEach(function (p) { end(p, false); }); });
    pids.forEach(function (n) { var p = me.procs.filter(function (x) { return String(x.pid) === String(n); })[0]; if (!p) out.push(me.fail('ERROR: The process "' + n + '" not found.')); else end(p, true); });
    if (this.closed) out.push('(That was Command Prompt itself, so its window closes.)');   // /t has nothing more to end: no program here starts another
    return out.join('\n');
  };
  PC.prototype.kill = function (p) {
    this.procs = this.procs.filter(function (x) { return x !== p; });
    var s = this; keys(this.svc).forEach(function (k) { if (s.svc[k].proc === p.n) s.svc[k].on = false; });
    if (p.n === 'cmd.exe' && p.term) this.closed = true;
  };

  /* ── services ── */
  PC.prototype.findSvc = function (name) { var s = this.svc, k = low(name); if (s[k]) return s[k]; return keys(s).map(function (x) { return s[x]; }).filter(function (v) { return low(v.disp) === k; })[0] || null; };
  PC.prototype.sc = function (args) {
    var sub = low(args[0] || '');
    if (sub !== 'query') return sub ? MISSING : this.fail('DESCRIPTION:\n        SC is a command line program used for communicating with the\n        Service Control Manager and services.');
    this.key('sc query');
    var me = this, list = args[1] ? [this.svc[low(args[1])]] : keys(this.svc).map(function (k) { return me.svc[k]; }).filter(function (v) { return v.on; });
    if (!list[0]) return this.fail('[SC] EnumQueryServicesStatus:OpenService FAILED 1060:\n\nThe specified service does not exist as an installed service.\n');
    return list.map(function (v) {
      return '\nSERVICE_NAME: ' + (args[1] ? low(args[1]) === low(v.key) ? args[1] : v.key : v.key) + (args[1] ? '' : '\nDISPLAY_NAME: ' + v.disp) + '\n        TYPE               : ' + v.type + '\n        STATE              : ' + (v.on ? '4  RUNNING \n                                (' + (v.fixed || v.guarded ? 'NOT_STOPPABLE, NOT_PAUSABLE, IGNORES_SHUTDOWN' : 'STOPPABLE, NOT_PAUSABLE, ACCEPTS_SHUTDOWN') + ')' : '1  STOPPED ') +
        '\n        WIN32_EXIT_CODE    : 0  (0x0)\n        SERVICE_EXIT_CODE  : 0  (0x0)\n        CHECKPOINT         : 0x0\n        WAIT_HINT          : 0x0';
    }).join('\n');
  };
  PC.prototype.netCmd = function (args) {
    var sub = low(args[0] || ''), rest = args.slice(1);
    if (!sub) return 'The syntax of this command is:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]';
    if (sub === 'start' || sub === 'stop') return this.netSvc(sub, rest.join(' ').replace(/"/g, ''));
    if (sub === 'user' || sub === 'users') return this.netUser(rest);
    if (sub === 'localgroup') return this.netGroup(rest);
    if (sub === 'accounts') { this.key('net accounts'); var r = function (k, v) { return pad(k, 54) + v; };
      return [r('Force user logoff how long after time expires?:', 'Never'), r('Minimum password age (days):', '0'), r('Maximum password age (days):', '42'), r('Minimum password length:', '0'), r('Length of password history maintained:', 'None'), r('Lockout threshold:', '10'), r('Lockout duration (minutes):', '10'), r('Lockout observation window (minutes):', '10'), r('Computer role:', 'WORKSTATION'), 'The command completed successfully.'].join('\n'); }
    if (sub === 'helpmsg') return MISSING;
    if (/^(use|share|view|session|statistics|time|config|computer|file|group|pause|continue|help)$/.test(sub)) return MISSING;
    return this.fail('The syntax of this command is:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]');
  };
  PC.prototype.netSvc = function (how, name) {
    var me = this;
    if (!name) {
      if (how === 'stop') return this.fail('The syntax of this command is:\n\nNET STOP\nservice');
      this.key('net start');
      return 'These Windows services are started:\n\n' + keys(this.svc).map(function (k) { return me.svc[k]; }).filter(function (v) { return v.on; }).map(function (v) { return '   ' + v.disp; }).sort().join('\n') + '\n\nThe command completed successfully.';
    }
    this.key('net ' + how);
    var v = this.findSvc(name);
    if (!v) return this.fail('The service name is invalid.\n\nMore help is available by typing NET HELPMSG 2185.');
    if (!this.admin) return this.fail(SYS5);
    if (how === 'start') {
      if (v.on) return this.fail('The requested service has already been started.\n\nMore help is available by typing NET HELPMSG 2182.');
      v.on = true; if (v.proc && !this.procs.some(function (p) { return p.n === v.proc; })) { this.procs.push(proc([v.proc, 10412, 'S', 15872, 'bg'])); this.procs.sort(function (a, b) { return a.pid - b.pid; }); }
      if (v.key === 'Spooler') this.stuck = this.queue() > 0 && this.stuck;
      return 'The ' + v.disp + ' service is starting.\nThe ' + v.disp + ' service was started successfully.';
    }
    if (!v.on) return this.fail('The ' + v.disp + ' service is not started.\n\nMore help is available by typing NET HELPMSG 3521.');
    if (v.fixed) return this.fail('The requested pause, continue, or stop is not valid for this service.\n\nMore help is available by typing NET HELPMSG 2191.');
    if (v.guarded) return this.fail(SYS5);
    v.on = false; if (v.proc) this.procs = this.procs.filter(function (p) { return p.n !== v.proc; });
    return 'The ' + v.disp + ' service is stopping.\nThe ' + v.disp + ' service was stopped successfully.';
  };
  PC.prototype.queue = function () { var q = this.node(['C:', 'Windows', 'System32', 'spool', 'PRINTERS']); return q ? keys(q.k).length : 0; };

  /* ── accounts ── */
  var DONE = 'The command completed successfully.';
  PC.prototype.netUser = function (a) {
    var me = this, sw = a.filter(function (x) { return /^\//.test(x); }), rest = a.filter(function (x) { return !/^\//.test(x); }), u = this.users;
    if (!a.length) {
      this.key('net user');
      var names = keys(u).map(function (k) { return u[k].n; }).sort(function (x, y) { return low(x) < low(y) ? -1 : 1; }), rows = [], i;
      for (i = 0; i < names.length; i += 3) rows.push(names.slice(i, i + 3).map(function (n, j) { return j < 2 && i + j < names.length - 1 ? pad(n, 25) : n; }).join('').replace(/\s+$/, ''));
      return '\nUser accounts for \\\\' + HOST + '\n\n' + new Array(80).join('-') + '\n' + rows.join('\n') + '\n' + DONE;
    }
    var name = rest[0], acc = u[low(name)], pw = rest[1], sws = sw.map(low);
    var add = sws.indexOf('/add') >= 0, del = sws.indexOf('/delete') >= 0, opt = function (k) { var s = sw.filter(function (x) { return low(x).indexOf(k + ':') === 0; })[0]; return s ? low(s.slice(k.length + 1)) : null; };
    var active = opt('/active'), chg = opt('/logonpasswordchg'), full = sw.filter(function (x) { return /^\/fullname:/i.test(x); })[0];
    if (!add && !acc) return this.fail('The user name could not be found.\n\nMore help is available by typing NET HELPMSG 2221.');
    if (!add && !del && !pw && active === null && chg === null && !full) { this.key('net user NAME'); return this.userReport(acc); }
    if (!this.admin) return this.fail(SYS5);
    if (add) {
      this.key('net user /add');
      if (acc) return this.fail('The account already exists.\n\nMore help is available by typing NET HELPMSG 2224.');
      acc = account(name, full ? full.slice(10) : '', ['Users'], true, { set: TODAY + ' ' + NOW + ':31', expires: '20/01/2027 ' + NOW + ':31' });
      var made = function (p) { acc.pw = p; acc.must = chg === 'yes'; if (active === 'no') acc.active = false; u[low(name)] = acc; return DONE; };
      if (pw === '*') return this.askPassword(made);
      return made(pw || '');
    }
    if (del) { this.key('net user /delete'); if (acc.builtin || /^(itadmin)$/i.test(acc.n) && !this.admin) return this.fail(SYS5); delete u[low(acc.n)]; return DONE; }
    if (active !== null) { this.key('net user /active'); if (active === 'yes') { acc.active = true; acc.locked = false; } else if (active === 'no') acc.active = false; else return this.fail('The syntax of this command is:\n\nNET USER\n[username [password | *] [options]] [/DOMAIN]'); }
    if (chg !== null) { this.key('net user /logonpasswordchg'); acc.must = chg === 'yes'; }
    if (full) acc.full = full.slice(10);
    if (pw) {
      this.key('net user password');
      var set = function (p) { acc.pw = p; acc.set = TODAY + ' ' + NOW + ':31'; return DONE; };
      if (pw === '*') return this.askPassword(set);
      return set(pw);
    }
    return DONE;
  };
  PC.prototype.askPassword = function (then) {
    var first = null;
    var again = function (p2) { if (p2 !== first) return '\n' + this.fail('The passwords do not match.\n\nThe command completed with one or more errors.'); return '\n' + then(p2); };
    again.hide = true;
    this.pending = function (p) { first = p; this.pending = again; return '\nRetype the password to confirm:'; };
    this.pending.hide = true;
    return 'Type a password for the user:';
  };
  PC.prototype.userReport = function (acc) {
    var r = function (k, v) { return (pad(k, 29) + (v === undefined ? '' : v)).replace(/\s+$/, ''); }, me = this;
    var groups = this.groupsOf(acc.n);
    return [r('User name', acc.n), r('Full Name', acc.full), r('Comment', acc.comment), r('User\'s comment'), r('Country/region code', '000 (System Default)'), r('Account active', acc.locked ? 'Locked' : acc.active ? 'Yes' : 'No'), r('Account expires', 'Never'), '',
      r('Password last set', acc.set), r('Password expires', acc.expires), r('Password changeable', acc.set), r('Password required', acc.builtin && acc.n !== 'Administrator' ? 'No' : 'Yes'), r('User may change password', 'Yes'), '',
      r('Workstations allowed', 'All'), r('Logon script'), r('User profile'), r('Home directory'), r('Last logon', acc.last), '', r('Logon hours allowed', 'All'), '',
      r('Local Group Memberships', groups.length ? groups.map(function (g) { return pad('*' + g, 22); }).join('').replace(/\s+$/, '') : ''), r('Global Group memberships', '*None'), DONE].join('\n');
  };
  PC.prototype.groupsOf = function (name) { var a = this.users[low(name)]; return a ? a.groups.slice().sort() : []; };
  var GROUPS = { administrators: ['Administrators', 'Administrators have complete and unrestricted access to the computer/domain'], users: ['Users', 'Users are prevented from making accidental or intentional system-wide changes and can run most applications'], guests: ['Guests', 'Guests have the same access as members of the Users group by default, except for the Guest account which is further restricted'], 'remote desktop users': ['Remote Desktop Users', 'Members in this group are granted the right to logon remotely'] };
  PC.prototype.netGroup = function (a) {
    var me = this, sw = a.filter(function (x) { return /^\//.test(x); }).map(low), rest = a.filter(function (x) { return !/^\//.test(x); });
    if (!rest.length) { this.key('net localgroup'); return '\nAliases for \\\\' + HOST + '\n\n' + new Array(80).join('-') + '\n' + keys(GROUPS).map(function (k) { return '*' + GROUPS[k][0]; }).sort().join('\n') + '\n' + DONE; }
    var g = GROUPS[low(rest[0])];
    if (!g) return this.fail('The specified local group does not exist.\n\nMore help is available by typing NET HELPMSG 3780.');
    if (rest.length === 1) {
      this.key('net localgroup');
      var members = keys(this.users).map(function (k) { return me.users[k]; }).filter(function (u) { return u.groups.indexOf(g[0]) >= 0; }).map(function (u) { return u.n; }).sort();
      if (g[0] === 'Users') members = ['NT AUTHORITY\\Authenticated Users', 'NT AUTHORITY\\INTERACTIVE'].concat(members);
      return pad('Alias name', 15) + g[0] + '\n' + pad('Comment', 15) + g[1] + '\n\nMembers\n\n' + new Array(80).join('-') + '\n' + members.join('\n') + (members.length ? '\n' : '') + DONE;
    }
    this.key('net localgroup /add');
    if (!this.admin) return this.fail(SYS5);
    var u = this.users[low(rest[1])];
    if (!u) return this.fail('There is no such global user or group: ' + rest[1] + '.\n\nMore help is available by typing NET HELPMSG 3783.');
    if (sw.indexOf('/add') >= 0) { if (u.groups.indexOf(g[0]) >= 0) return this.fail('System error 1378 has occurred.\n\nThe specified account name is already a member of the group.'); u.groups.push(g[0]); return DONE; }
    if (sw.indexOf('/delete') >= 0) { if (u.groups.indexOf(g[0]) < 0) return this.fail('System error 1377 has occurred.\n\nThe specified account name is not a member of the group.'); u.groups = u.groups.filter(function (x) { return x !== g[0]; }); return DONE; }
    return this.fail('The syntax of this command is:\n\nNET LOCALGROUP\n[groupname [/COMMENT:"text"]] [/DOMAIN]');
  };

  /* ── repairs ── */
  PC.prototype.sfc = function (sw) {
    this.key('sfc');
    if (sw.indexOf('/scannow') < 0) return sw.indexOf('/verifyonly') >= 0 ? MISSING : this.fail('\nMicrosoft (R) Windows (R) Resource Checker Version 6.0\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nScans the integrity of all protected system files and replaces incorrect versions with\ncorrect Microsoft versions.\n\nSFC [/SCANNOW] [/VERIFYONLY] [/SCANFILE=<file>] [/VERIFYFILE=<file>]\n    [/OFFWINDIR=<offline windows directory> /OFFBOOTDIR=<offline boot directory> [/OFFLOGFILE=<log file path>]]');
    if (!this.admin) return this.fail('You must be an administrator running a console session in order to\nuse the SFC utility.');
    var head = '\nBeginning system scan.  This process will take some time.\n\nBeginning verification phase of system scan.\nVerification 100% complete.\n\n', log = 'For online repairs, details are included in the CBS log file located at\nwindir\\Logs\\CBS\\CBS.log. For example C:\\Windows\\Logs\\CBS\\CBS.log. For offline\nrepairs, details are included in the log file provided by the /OFFLOGFILE flag.';
    if (!this.sys.corrupt) return head + 'Windows Resource Protection did not find any integrity violations.';
    if (this.sys.corrupt === 2 && !this.sys.store) return head + 'Windows Resource Protection found corrupt files but was unable to fix some\nof them. ' + log;
    this.sys.corrupt = 0; return head + 'Windows Resource Protection found corrupt files and successfully repaired them.\n' + log;
  };
  PC.prototype.dism = function (sw) {
    this.key('dism');
    var head = '\nDeployment Image Servicing and Management tool\nVersion: 10.0.26100.5074\n';
    if (sw.indexOf('/online') < 0 || sw.indexOf('/cleanup-image') < 0) return MISSING;
    if (!this.admin) return this.fail(head + '\n\nError: 740\n\nElevated permissions are required to run DISM.\nUse an elevated command prompt to complete these tasks.');
    head += '\nImage Version: ' + VER + '\n\n';
    if (sw.indexOf('/checkhealth') >= 0) return head + (this.sys.store ? 'No component store corruption detected.' : 'The component store is repairable.') + '\nThe operation completed successfully.';
    if (sw.indexOf('/scanhealth') >= 0) return head + '[==========================100.0%==========================] ' + (this.sys.store ? 'No component store corruption detected.' : 'The component store is repairable.') + '\nThe operation completed successfully.';
    if (sw.indexOf('/restorehealth') >= 0) {
      if (!this.net.cable || this.myIp() === '' || this.net.mode !== 'dhcp' || !this.net.inet) return this.fail(head + '[==========================100.0%==========================]\n\nError: 0x800f081f\n\nThe source files could not be found.\nUse the "Source" option to specify the location of the files that are required to restore the feature. For more information on specifying a source location, see https://go.microsoft.com/fwlink/?LinkId=243077.\n\nThe DISM log file can be found at C:\\WINDOWS\\Logs\\DISM\\dism.log');
      this.sys.store = true; return head + '[==========================100.0%==========================] The restore operation completed successfully.\nThe operation completed successfully.';
    }
    return MISSING;
  };
  PC.prototype.chkdsk = function (rest, sw) {
    this.key('chkdsk');
    var me = this, fix = sw.indexOf('/f') >= 0 || sw.indexOf('/r') >= 0;
    if (rest.length && !/^c:$/i.test(rest[0])) return this.fail('The type of the file system is NTFS.\nCannot open volume for direct access.');
    if (!this.admin) return this.fail('Access Denied as you do not have sufficient privileges or\nthe disk may be locked by another process.\nYou have to invoke this utility running in elevated mode\nand make sure the disk is unlocked.');
    if (fix) {
      this.key('chkdsk /f');
      var wait = function (ans) { var a = low(ans.trim()); if (a === 'y' || a === 'yes') { me.sys.chk = true; return '\nThis volume will be checked the next time the system restarts.'; } if (a === 'n' || a === 'no') return ''; me.pending = wait; return '\nWould you like to schedule this volume to be checked the next time the system restarts? (Y/N) '; };
      this.pending = wait;
      return 'The type of the file system is NTFS.\nCannot lock current drive.\n\nChkdsk cannot run because the volume is in use by another\nprocess.  Would you like to schedule this volume to be\nchecked the next time the system restarts? (Y/N) ';
    }
    var kb = Math.round(TOTAL / 1024), free = Math.round(this.freeBytes() / 1024), files = 345012;
    var s1 = 'The type of the file system is NTFS.\nVolume label is Windows.\n\nWARNING!  /F parameter not specified.\nRunning CHKDSK in read-only mode.\n\nStage 1: Examining basic file system structure ...\n  512256 file records processed.\nFile verification completed.\n Phase duration (File record verification): 4.12 seconds.\n  6512 large file records processed.\n Phase duration (Orphan file record recovery): 0.00 milliseconds.\n  0 bad file records processed.\n Phase duration (Bad file record checking): 0.30 milliseconds.\n';
    if (this.sys.dirty) return (s1 + '\nStage 2: Examining file name linkage ...\n  1084 reparse records processed.\nDeleted index entry ~DF4A1B.tmp in index $I30 of file 30412.\n  690112 index entries processed.\nIndex verification completed.\n Phase duration (Index verification): 9.86 seconds.\n\nErrors found.  CHKDSK cannot continue in read-only mode.');
    return s1 + '\nStage 2: Examining file name linkage ...\n  1084 reparse records processed.\n  690112 index entries processed.\nIndex verification completed.\n Phase duration (Index verification): 9.86 seconds.\n  0 unindexed files scanned.\n Phase duration (Orphan reconnection): 512.05 milliseconds.\n  0 unindexed files recovered to lost and found.\n Phase duration (Orphan recovery to lost and found): 0.75 milliseconds.\n  1084 reparse records processed.\n Phase duration (Reparse point and Object ID verification): 2.10 milliseconds.\n\nStage 3: Examining security descriptors ...\nSecurity descriptor verification completed.\n Phase duration (Security descriptor verification): 50.27 milliseconds.\n  89056 data files processed.\n Phase duration (Data attribute verification): 0.29 milliseconds.\nCHKDSK is verifying Usn Journal...\n  36513856 USN bytes processed.\nUsn Journal verification completed.\n Phase duration (USN journal verification): 120.40 milliseconds.\n\nWindows has scanned the file system and found no problems.\nNo further action is required.\n\n' +
      lpad(kb, 10) + ' KB total disk space.\n' + lpad(kb - free - 1072200, 10) + ' KB in ' + files + ' files.\n' + lpad(237200, 10) + ' KB in 89057 indexes.\n' + lpad(0, 10) + ' KB in bad sectors.\n' + lpad(769464, 10) + ' KB in use by the system.\n' + lpad(65536, 10) + ' KB occupied by the log file.\n' + lpad(free, 10) + ' KB available on disk.\n\n' +
      lpad(4096, 10) + ' bytes in each allocation unit.\n' + lpad(Math.floor(kb / 4), 10) + ' total allocation units on disk.\n' + lpad(Math.floor(free / 4), 10) + ' allocation units available on disk.\nTotal duration: 15.10 seconds (15105 ms).';
  };
  PC.prototype.shutdown = function (args) {
    var a = args.map(low), t = 30, i = a.indexOf('/t');
    if (i >= 0) t = +a[i + 1];
    if (a.indexOf('/a') >= 0) { this.key('shutdown /a'); if (!this.sys.pend) return this.fail('Unable to abort the system shutdown because no shutdown was in progress.(1116)'); this.sys.pend = false; return ''; }
    if (a.indexOf('/r') >= 0) { this.key('shutdown /r'); if (i >= 0 && !(t >= 0)) return this.fail('The syntax of the command is incorrect.'); if (t > 0) { this.sys.pend = 'r'; return ''; } return this.restart(); }
    if (a.indexOf('/s') >= 0) { this.key('shutdown /s'); if (t > 0) { this.sys.pend = 's'; return ''; } return this.switchOff(); }
    if (a.indexOf('/l') >= 0) return '(Sam is signed out. You sign in again and open Command Prompt.)';
    return 'Usage: shutdown [/i | /l | /s | /sg | /r | /g | /a | /p | /h | /e | /o] [/hybrid] [/soft] [/fw] [/f]\n    [/m \\\\computer][/t xxx][/d [p|u:]xx:yy [/c "comment"]]\n\n(The practice PC shows the first lines only.)';
  };
  /* A restart: everything starts afresh. */
  PC.prototype.restart = function (later) {
    var s = this, checked = this.sys.chk;
    this.procs = this.procs.filter(function (p) { return p.boot && !p.hung; }).concat(PROCS.map(proc).filter(function (p) { return p.term; }));
    keys(this.svc).forEach(function (k) { s.svc[k].on = true; }); if (!this.procs.some(function (p) { return p.n === 'spoolsv.exe'; })) this.procs.push(proc(PROCS[14]));
    this.procs.sort(function (a, b) { return a.pid - b.pid; });
    this.cache = {}; if (this.net.cable && this.net.dhcp && !this.net.down['192.168.1.1']) { this.net.mode = 'dhcp'; this.net.leased = '09 December 2026 09:16:02'; } else if (this.net.cable) this.net.mode = 'apipa';
    if (checked) { this.sys.dirty = false; this.sys.chk = false; }
    this.sys.boots++; this.sys.boot = TODAY + ', 09:16:02'; this.sys.pend = false; this.cwd = this.home();
    return '(The PC restarts' + (checked ? ', and checks the disk as it starts' : '') + '. Once it’s back, Command Prompt is opened again.)';
  };
  /* Shut down, with Fast Startup on as Windows sets it: the programs close, but Windows itself is only paused, not started afresh. */
  PC.prototype.switchOff = function () {
    this.procs = this.procs.filter(function (p) { return p.s === 'Services' || (p.boot && !p.hung && !p.user); }).concat(PROCS.map(proc).filter(function (p) { return p.term; }));
    this.procs.sort(function (a, b) { return a.pid - b.pid; });
    this.sys.offs++; this.sys.pend = false; this.cwd = this.home();
    return '(The PC shuts down. When it’s switched on again, Command Prompt is opened again.)';
  };

  /* ── help ── */
  var HELP = [['CD', 'Displays the name of or changes the current directory.'], ['CHDIR', 'Displays the name of or changes the current directory.'], ['CHKDSK', 'Checks a disk and displays a status report.'], ['CLS', 'Clears the screen.'],
    ['COPY', 'Copies one or more files to another location.'], ['DEL', 'Deletes one or more files.'], ['DIR', 'Displays a list of files and subdirectories in a directory.'], ['ECHO', 'Displays messages, or turns command echoing on or off.'],
    ['ERASE', 'Deletes one or more files.'], ['EXIT', 'Quits the CMD.EXE program (command interpreter).'], ['FIND', 'Searches for a text string in a file or files.'], ['FINDSTR', 'Searches for strings in files.'],
    ['HELP', 'Provides Help information for Windows commands.'], ['MD', 'Creates a directory.'], ['MKDIR', 'Creates a directory.'], ['MOVE', 'Moves one or more files from one directory to another directory.'],
    ['RD', 'Removes a directory.'], ['REN', 'Renames a file or files.'], ['RENAME', 'Renames a file or files.'], ['RMDIR', 'Removes a directory.'], ['SC', 'Displays or configures services (background processes).'],
    ['SHUTDOWN', 'Allows proper local or remote shutdown of machine.'], ['SORT', 'Sorts input.'], ['SYSTEMINFO', 'Displays machine specific properties and configuration.'], ['TASKLIST', 'Displays all currently running tasks including services.'],
    ['TASKKILL', 'Kill or stop a running process or application.'], ['TYPE', 'Displays the contents of a text file.'], ['VER', 'Displays the Windows version.']];
  PC.prototype.helpList = function () {
    return 'For more information on a specific command, type HELP command-name\n' + HELP.map(function (h) { return pad(h[0], 15) + h[1]; }).join('\n') + '\n\nFor more information on tools see the command-line reference in the online help.\n(The practice PC lists only the commands it knows. A real PC lists about 80.)';
  };
  var USAGE = {
    cd: 'Displays the name of or changes the current directory.\n\nCHDIR [/D] [drive:][path]\nCHDIR [..]\nCD [/D] [drive:][path]\nCD [..]\n\n  ..   Specifies that you want to change to the parent directory.',
    dir: 'Displays a list of files and subdirectories in a directory.\n\nDIR [drive:][path][filename] [/A[[:]attributes]] [/B] [/C] [/D] [/L] [/N]\n  [/O[[:]sortorder]] [/P] [/Q] [/R] [/S] [/T[[:]timefield]] [/W] [/X] [/4]\n\n  /A          Displays files with specified attributes.\n  /B          Uses bare format (no heading information or summary).\n  /O          List by files in sorted order.\n  /S          Displays files in specified directory and all subdirectories.',
    type: 'Displays the contents of a text file or files.\n\nTYPE [drive:][path]filename',
    copy: 'Copies one or more files to another location.\n\nCOPY [/D] [/V] [/N] [/Y | /-Y] [/Z] [/L] [/A | /B ] source [/A | /B]\n     [+ source [/A | /B] [+ ...]] [destination [/A | /B]]\n\n  /Y           Suppresses prompting to confirm you want to overwrite an\n               existing destination file.',
    move: 'Moves files and renames files and directories.\n\nTo move one or more files:\nMOVE [/Y | /-Y] [drive:][path]filename1[,...] destination\n\nTo rename a directory:\nMOVE [/Y | /-Y] [drive:][path]dirname1 dirname2',
    del: 'Deletes one or more files.\n\nDEL [/P] [/F] [/S] [/Q] [/A[[:]attributes]] names\nERASE [/P] [/F] [/S] [/Q] [/A[[:]attributes]] names\n\n  /S            Delete specified files from all subdirectories.\n  /Q            Quiet mode, do not ask if ok to delete on global wildcard',
    mkdir: 'Creates a directory.\n\nMKDIR [drive:]path\nMD [drive:]path',
    ipconfig: '\nUSAGE:\n    ipconfig [/allcompartments] [/? | /all |\n                                 /renew [adapter] | /release [adapter] |\n                                 /renew6 [adapter] | /release6 [adapter] |\n                                 /flushdns | /displaydns | /registerdns |\n                                 /showclassid adapter |\n                                 /setclassid adapter [classid] |\n                                 /showclassid6 adapter |\n                                 /setclassid6 adapter [classid] ]\n\nwhere\n    adapter             Connection name\n                       (wildcard characters * and ? allowed, see examples)\n\n    Options:\n       /?               Display this help message\n       /all             Display full configuration information.\n       /release         Release the IPv4 address for the specified adapter.\n       /release6        Release the IPv6 address for the specified adapter.\n       /renew           Renew the IPv4 address for the specified adapter.\n       /renew6          Renew the IPv6 address for the specified adapter.\n       /flushdns        Purges the DNS Resolver cache.\n       /registerdns     Refreshes all DHCP leases and re-registers DNS names\n       /displaydns      Display the contents of the DNS Resolver Cache.',
    ping: '\nUsage: ping [-t] [-a] [-n count] [-l size] [-f] [-i TTL] [-v TOS]\n            [-r count] [-s count] [[-j host-list] | [-k host-list]]\n            [-w timeout] [-R] [-S srcaddr] [-c compartment] [-p]\n            [-4] [-6] target_name\n\nOptions:\n    -t             Ping the specified host until stopped.\n                   To see statistics and continue - type Control-Break;\n                   To stop - type Control-C.\n    -n count       Number of echo requests to send.\n    -l size        Send buffer size.',
    tracert: '\nUsage: tracert [-d] [-h maximum_hops] [-j host-list] [-w timeout]\n               [-R] [-S srcaddr] [-4] [-6] target_name\n\nOptions:\n    -d                 Do not resolve addresses to hostnames.\n    -h maximum_hops    Maximum number of hops to search for target.',
    tasklist: '\nTASKLIST [/S system [/U username [/P [password]]]]\n         [/M [module] | /SVC | /V] [/FI filter] [/FO format] [/NH]\n\nDescription:\n    This tool displays a list of currently running processes on\n    either a local or remote machine.',
    taskkill: '\nTASKKILL [/S system [/U username [/P [password]]]]\n         { [/FI filter] [/PID processid | /IM imagename] } [/T] [/F]\n\nDescription:\n    This tool is used to terminate tasks by process id (PID) or image name.',
    shutdown: 'Usage: shutdown [/i | /l | /s | /sg | /r | /g | /a | /p | /h | /e | /o] [/hybrid] [/soft] [/fw] [/f]\n    [/m \\\\computer][/t xxx][/d [p|u:]xx:yy [/c "comment"]]\n\n    /s         Shutdown the computer.\n    /r         Full shutdown and restart the computer.\n    /a         Abort a system shutdown.\n    /t xxx     Set the time-out period before shutdown to xxx seconds.',
    net: 'The syntax of this command is:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]'
  };
  var KNOWN = /^(ipconfig|ping|tracert|nslookup|hostname|whoami|systeminfo|tasklist|taskkill|net|sfc|dism|chkdsk|sc|ren|rename|rd|rmdir|echo|cls|ver|exit|help|find|findstr|shutdown)$/i;
  USAGE.chdir = USAGE.cd; USAGE.md = USAGE.mkdir; USAGE.erase = USAGE.del;
  PC.prototype.usage = function (c, typed) {
    this.key('help');
    if (USAGE[c]) return USAGE[c] + '\n\n(The practice PC shows the start of the help. A real PC shows every option.)';
    if (KNOWN.test(c)) return '(The practice PC doesn’t have the help for ' + typed + '. On a real PC, `' + typed + ' /?` shows every option.)';
    return this.cmd(typed);
  };

  /* ── setting up a step's PC ── */
  PC.prototype.prepare = function (setup) {
    var s = this, lines = String(setup || '').split('\n'), i, line, m, admin = false, cd = null;
    this.admin = true;
    for (i = 0; i < lines.length; i++) {
      line = lines[i].trim(); if (!line || /^rem\b|^::/i.test(line)) continue;
      if (line === '@admin') { admin = true; continue; }
      if ((m = /^@cd\s+(.+)$/.exec(line))) { cd = m[1]; continue; }
      if (line === '@unplug') { this.net.cable = false; continue; }
      if (line === '@apipa') { this.net.mode = 'apipa'; continue; }
      if (line === '@dhcp down') { this.net.dhcp = false; continue; }
      if (line === '@dns down') { this.net.dnsUp = false; continue; }
      if (line === '@internet down') { this.net.inet = false; continue; }
      if ((m = /^@host\s+(\S+)\s+down$/.exec(line))) { this.net.down[isIp(m[1]) ? m[1] : NAMES[fqdn(m[1])]] = true; continue; }
      if ((m = /^@stale\s+(\S+)\s+(\S+)$/.exec(line))) { this.cache[fqdn(m[1])] = { ip: m[2], ttl: 41 }; continue; }
      if ((m = /^@proc\s+(\S+)\s+(\d+)\s+(\d+)(.*)$/.exec(line))) { var f = m[4], p = proc([m[1], +m[2], 'C', +m[3], (/bg/.test(f) ? 'bg' : 'win') + ' user' + (/hung/.test(f) ? ' hung' : '') + (/boot/.test(f) ? ' boot' : '')]); this.procs.push(p); this.procs.sort(function (a, b) { return a.pid - b.pid; }); continue; }
      if (line === '@print stuck') { var q = this.node(['C:', 'Windows', 'System32', 'spool', 'PRINTERS']); ['00002.SHD', '00002.SPL', '00003.SHD', '00003.SPL'].forEach(function (n) { q.k[low(n)] = F(n, /SPL$/.test(n) ? 1843200 : 3072, { t: TODAY + '  08:41', s: false }); }); this.stuck = true; continue; }
      if ((m = /^@corrupt(\s+deep)?$/.exec(line))) { this.sys.corrupt = m[1] ? 2 : 1; if (m[1]) this.sys.store = false; continue; }
      if (line === '@dirty') { this.sys.dirty = true; continue; }
      if ((m = /^@free\s+(\d+)$/.exec(line))) { this.free = +m[1]; continue; }
      if ((m = /^@file\s+(.+?)\s+(\d+)$/.exec(line))) { var pp = this.parts(m[1]), dir = this.node(pp.slice(0, -1)); if (!dir) throw new Error('setup: no folder for ' + m[1]); dir.k[low(pp[pp.length - 1])] = F(pp[pp.length - 1], +m[2], { t: '27/11/2026  12:10' }); continue; }
      if ((m = /^@boot\s+(\S+)\s+(\S+)$/.exec(line))) { this.sys.boot = m[1] + ', ' + m[2]; continue; }
      if ((m = /^@user\s+(\S+)(.*)$/.exec(line))) { var u = this.users[low(m[1])] || (this.users[low(m[1])] = account(m[1], '', ['Users'], true, { set: '02/09/2026 10:31:07' })); if (/admin/.test(m[2]) && u.groups.indexOf('Administrators') < 0) u.groups.unshift('Administrators'); if (/locked/.test(m[2])) u.locked = true; if (/disabled/.test(m[2])) u.active = false; continue; }
      if (line.charAt(0) === '@') throw new Error('setup: unknown direction ' + line);
      this.err = null; this.exec(line); this.pending = null;
      if (this.err && !this.setupErr) this.setupErr = this.err + ' (setup line: ' + line + ')';
    }
    this.admin = admin; this.cwd = this.home(); if (cd) this.cwd = this.parts(cd);
    this.used0 = this.used(); this.err = null; this.keys = []; this.pending = null; this.start = shape(this);
  };

  /* Runs the learner's lines. An answer to a question (Y or N, a password) goes on the question's line; a password isn't shown.
     opts.live: the lines are a Command Prompt session so far, not a finished script (the app's terminal runs the whole session again at
     each Enter). Then the screen always ends with what the next line will be typed after: the prompt, or the question a command is
     waiting on (`ask`; `hide` if the answer is a password). A restart or shutdown that is counting down stays waiting (`pend`: r or s),
     where a script's end plays it; and `err` is the last line's alone. */
  function run(code, opts) {
    var sim = new PC(), screen = [], outs = [], said = [], lines = String(code || '').split('\n'), i, line, out, hidden, end, live = !!(opts && opts.live);
    sim.prepare(opts && opts.setup);
    for (i = 0; i < lines.length; i++) {
      line = lines[i].replace(/^\s+|\s+$/g, '');
      if (sim.closed) break;
      if (live && line) sim.err = null;
      if (sim.pending && screen.length) {
        if (!line) continue;
        hidden = !!sim.pending.hide;
        out = sim.exec(line);
        screen[screen.length - 1] += (hidden ? '' : line) + (out ? (/^\n/.test(out) || hidden ? '' : '\n') + out : '');
        outs.push(out || ''); said.push(true); continue;
      }
      if (!line) continue;
      var prompt = sim.prompt();
      sim.cleared = false;
      out = sim.exec(line);
      if (sim.cleared) { screen = []; continue; }
      outs.push(out || ''); said.push(/^\s*echo\b/i.test(line));
      screen.push(prompt + line + (out ? '\n' + out : ''));
    }
    if (sim.sys.pend && !sim.closed && !live) { end = sim.sys.pend === 'r' ? sim.restart() : sim.switchOff(); screen.push(end.replace('restarts', 'restarts when the time is up').replace('shuts down', 'shuts down when the time is up')); }
    var text = screen.join('\n\n');
    if ((screen.length || live) && !sim.closed && !sim.pending) text += (screen.length ? '\n\n' : '') + sim.prompt();
    return { screen: text, err: sim.err, sim: sim, outs: outs, said: said, ask: live && !!sim.pending, hide: live && !!(sim.pending && sim.pending.hide), closed: sim.closed, pend: live && !sim.closed && sim.sys.pend ? sim.sys.pend : '' };
  }

  /* ── judging an answer: where the PC has ended up ── */
  function shape(sim) {
    var files = {}, spool = /^c:\\windows\\system32\\spool\\printers\\/;
    (function walk(n, path) { keys(n.k).forEach(function (k) { var f = n.k[k], p = path + '\\' + k; if (f.d) { files[p + '\\'] = { d: true, n: f.n }; walk(f, p); } else if (!spool.test(p)) files[p] = { n: f.n, size: f.size, text: f.text }; }); })(sim.c, 'c:');
    var users = {}; keys(sim.users).forEach(function (k) { var u = sim.users[k]; users[k] = { n: u.n, active: u.active, locked: u.locked, groups: u.groups.slice().sort(), pw: u.pw, must: u.must }; });
    var svc = {}; keys(sim.svc).forEach(function (k) { svc[k] = sim.svc[k].on; });
    var stale = keys(sim.cache).filter(function (k) { return NAMES[k] !== sim.cache[k].ip; }).sort();
    return { files: files, procs: sim.procs.map(function (p) { return { n: p.n, pid: p.pid, hung: p.hung }; }), svc: svc, queue: sim.queue(), stuck: sim.stuck && sim.queue() > 0, users: users,
      net: { mode: sim.net.cable ? sim.net.mode : 'unplugged' }, stale: stale, sys: { corrupt: sim.sys.corrupt, store: sim.sys.store, dirty: sim.sys.dirty, chk: sim.sys.chk, boots: sim.sys.boots, offs: sim.sys.offs },
      cwd: low(sim.here(sim.canon(sim.cwd))), admin: sim.admin, closed: sim.closed };
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var pidKey = function (p) { return p.n + '#' + p.pid; };
  function differ(got, want, start, where) {
    var k, i;
    if (got.closed && !want.closed) return 'Command Prompt was closed before the end, so the rest didn’t run. `exit`, or ending `cmd.exe`, closes the window.';
    if (want.sys.boots > start.sys.boots && got.sys.boots < want.sys.boots) return got.sys.offs > start.sys.offs ? 'That shut the PC down rather than restarting it. With Fast Startup, which Windows turns on, a shut down doesn’t give Windows a fresh start: use `shutdown /r /t 0`.' : 'The PC hasn’t been restarted yet. `shutdown /r /t 0` restarts it straight away.';
    if (want.sys.boots === start.sys.boots && got.sys.boots > want.sys.boots) return 'Restarting the PC closed everything that was open, and this can be fixed without a restart.';
    if (want.sys.offs === start.sys.offs && got.sys.offs > want.sys.offs) return 'Shutting the PC down closed everything that was open, and this can be fixed without it.';
    /* programs */
    var gp = {}, wp = {}; got.procs.forEach(function (p) { gp[pidKey(p)] = p; }); want.procs.forEach(function (p) { wp[pidKey(p)] = p; });
    for (k in gp) if (!wp[k] && !/^(notepad\.exe)#/.test(k)) { var p = gp[k]; return p.hung ? p.n + ' (PID ' + p.pid + ') is still there, and still not responding. A stuck program can’t act on a polite request to close: add `/f` to end it by force.' : p.n + ' (PID ' + p.pid + ') is still running. End it with `taskkill`.'; }
    for (k in wp) if (!gp[k]) { var q = wp[k]; return /^(spoolsv\.exe)$/.test(q.n) ? 'The Print Spooler service isn’t running. `net start spooler` starts it.' : q.n + ' (PID ' + q.pid + ') has been ended, and it wasn’t the problem. End only what’s asked for.'; }
    /* services and printing */
    for (k in want.svc) if (want.svc[k] !== got.svc[k]) return want.svc[k] ? 'A service that should be running is stopped: start it again with `net start ' + k + '`.' : 'The ' + k + ' service should be stopped, with `net stop ' + k + '`.';
    if (got.stuck && !want.stuck) return 'The stuck print jobs are still in the queue. Stop the spooler, delete the files in `C:\\Windows\\System32\\spool\\PRINTERS`, then start it again.';
    if (got.queue !== want.queue) return got.queue > want.queue ? 'There are still files in the print queue, `C:\\Windows\\System32\\spool\\PRINTERS`.' : 'Print jobs have gone from the queue that should still be there.';
    /* accounts */
    for (k in want.users) {
      var w = want.users[k], g = got.users[k];
      if (!g) return start.users[k] ? 'The account ' + w.n + ' has been deleted, and it should still be there.' : 'There should be an account called ' + w.n + '. Add it with `net user ' + w.n + ' ... /add`.';
      if (g.locked && !w.locked) return w.n + '’s account is still locked out. `net user ' + w.n + ' /active:yes` unlocks it.';
      if (g.active !== w.active) return w.active ? w.n + '’s account is switched off. `/active:yes` switches it back on.' : w.n + '’s account should be switched off, with `net user ' + w.n + ' /active:no`, so nobody can sign in with it.';
      if (!same(g.groups, w.groups)) return w.groups.indexOf('Administrators') >= 0 && g.groups.indexOf('Administrators') < 0 ? w.n + ' should be in the Administrators group.' : g.groups.indexOf('Administrators') >= 0 && w.groups.indexOf('Administrators') < 0 ? w.n + ' shouldn’t be an administrator. An everyday account belongs in Users only.' : w.n + '’s groups aren’t the ones asked for.';
      if (g.pw !== w.pw) return w.n + '’s password isn’t the one asked for.';
      if (g.must !== w.must) return w.must ? w.n + ' should have to choose a new password at the next sign-in: add `/logonpasswordchg:yes`.' : w.n + ' shouldn’t be made to change their password.';
    }
    for (k in got.users) if (!want.users[k]) return 'There’s an account called ' + got.users[k].n + ' that shouldn’t be there.';
    /* the network */
    if (got.net.mode !== want.net.mode) return want.net.mode === 'apipa' && got.net.mode === 'dhcp' ? 'The PC already has a new address, and this stage is only for looking: change nothing yet.' : got.net.mode === 'apipa' ? 'The PC still has a 169.254 address, so it hasn’t got one from the router yet. `ipconfig /renew` asks again.' : got.net.mode === 'released' ? 'The PC has no IPv4 address now: `/release` gave it back. `ipconfig /renew` asks for a new one.' : 'The PC’s network address isn’t where it should be.';
    for (i = 0; i < got.stale.length; i++) if (want.stale.indexOf(got.stale[i]) < 0) return 'The DNS cache still holds an old address for ' + got.stale[i] + '. Clear it with `ipconfig /flushdns`.';
    /* repairs */
    if (got.sys.store !== want.sys.store) return 'Windows’ store of spare copies is still damaged. `DISM /Online /Cleanup-Image /RestoreHealth` repairs it.';
    if (got.sys.corrupt !== want.sys.corrupt) return got.sys.corrupt ? 'Windows’ own files haven’t been repaired yet. `sfc /scannow` finds and repairs them.' : 'Something was repaired that wasn’t asked for.';
    if (got.sys.chk !== want.sys.chk) return want.sys.chk ? 'The disk check isn’t booked yet: `chkdsk C: /f`, then answer `Y`.' : 'A disk check was booked that wasn’t asked for.';
    if (got.sys.dirty !== want.sys.dirty) return got.sys.dirty ? 'The disk still has errors. Book a check with `chkdsk C: /f`, and restart.' : 'The disk was checked when it shouldn’t have been.';
    /* files */
    var touched = !same(want.files, start.files), name = function (p, f) { return p.replace(/\\$/, '').split('\\').slice(0, -1).join('\\') + '\\' + f.n; }, show = function (p) { return 'C:' + p.slice(2).replace(/\\$/, ''); };
    var proper = function (p, set) { var bits = p.replace(/\\$/, '').split('\\'), out = ['C:'], acc = 'c:', j; for (j = 1; j < bits.length; j++) { acc += '\\' + bits[j]; var f = set[acc] || set[acc + '\\']; out.push(f ? f.n : bits[j]); } return out.join('\\'); };
    for (k in start.files) if (!got.files[k] && want.files[k]) return proper(k, start.files) + ' has gone, and it should still be there.';
    for (k in want.files) {
      if (!got.files[k]) return 'There should be ' + (want.files[k].d ? 'a folder ' : 'a file ') + proper(k, want.files) + '.';
      if (!want.files[k].d && (got.files[k].text !== want.files[k].text || got.files[k].size !== want.files[k].size)) return proper(k, want.files) + ' doesn’t have in it what it should.';
    }
    for (k in got.files) if (!want.files[k]) { if (!touched && !start.files[k]) continue; return start.files[k] ? proper(k, got.files) + ' should have been deleted, or moved.' : proper(k, got.files) + ' shouldn’t be there.'; }
    if (where && got.cwd !== want.cwd) return 'Everything’s in place, but you should finish in ' + proper(want.cwd, want.files) + ', and the prompt shows you’re in ' + proper(got.cwd, got.files) + '.';
    return '';
  }
  var tidyOut = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); };
  var strip = function (code) { return String(code || '').split('\n').filter(function (l) { return !/^\s*(rem(\s|$)|::)/i.test(l); }).join('\n'); };
  function check(s, code) {
    var i, src = strip(code);
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    var want = run(s.sol, { setup: s.setup }), mine = run(code, { setup: s.setup });
    var msg = differ(shape(mine.sim), shape(want.sim), want.sim.start, s.where);
    if (msg) return { ok: false, kind: 'dom', msg: msg };
    var cmp = function (t) { return tidyOut(t).toLowerCase(); }, mineOut = mine.outs.map(function (o, j) { return mine.said[j] ? '\u0000' : cmp(o); });
    var shows = function (w) { return mineOut.some(function (o) { return o === w || ('\n' + o + '\n').indexOf('\n' + w + '\n') >= 0; }); };   // a longer answer that includes it counts
    if (s.show === 'all') {
      var need = want.outs.map(cmp).filter(Boolean);
      for (i = 0; i < need.length; i++) { if (!shows(need[i])) return { ok: false, kind: 'dom', msg: s.showMsg || 'Your commands ran, but they didn’t show everything asked for. Compare yours with what it should show.' }; }
    } else if (s.show) {
      var last = cmp(want.outs[want.outs.length - 1]);
      if (!shows(last)) return { ok: false, kind: 'dom', msg: s.showMsg || 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
    }
    if (s.verify) {
      var a = tidyOut(want.sim.probe(s.verify)), b = tidyOut(mine.sim.probe(s.verify));
      if (a !== b) return { ok: false, kind: 'dom', msg: s.verifyMsg || 'It isn’t fixed yet. `' + s.verify + '` should show what’s in the box, and it doesn’t.' };
    }
    return { ok: true };
  }
  function goal(s) {
    if (!s.sol) return '';
    var w = run(s.sol, { setup: s.setup });
    if (s.verify) return tidyOut(w.sim.probe(s.verify));
    if (s.show === 'all') return w.outs.map(tidyOut).filter(Boolean).join('\n\n');
    if (!s.show) return '';
    return tidyOut(w.outs[w.outs.length - 1]);
  }
  /* A command run in an administrator's prompt (for open projects' checks and `verify`), leaving the console as it was. */
  PC.prototype.probe = function (line) {
    var keep = [this.admin, this.cwd, this.pending, this.err, this.line, this.keys.slice()], out;
    this.admin = true; this.pending = null;
    out = this.exec(line);
    this.admin = keep[0]; this.cwd = keep[1]; this.pending = keep[2]; this.err = keep[3]; this.line = keep[4]; this.keys = keep[5];
    return out;
  };

  var TIPS = [
    [/is not recognized as an internal or external command/, 'Command Prompt doesn’t know that word. Check the spelling. Linux commands such as `ls`, and PowerShell ones such as `Get-Process`, don’t work here: `dir` and `tasklist` are Command Prompt’s own.'],
    [/cannot find the path specified|directory name is invalid/, 'There’s no folder by that name there. `dir` lists what’s in the folder you’re in, and the prompt shows which folder that is.'],
    [/cannot find the file specified|Could Not Find|File Not Found|duplicate file name/, 'No file has that name there. `dir` lists the files. A name with a space in it needs quotes round it.'],
    [/You must be an administrator|Elevated permissions|requires elevation|Access Denied as you do not have|System error 5|Access is denied/, 'This needs an administrator’s Command Prompt: one opened with Run as administrator, which asks for an administrator’s password first.'],
    [/syntax of (the|this) command is incorrect|syntax of this command is/, 'Something is missing, or in the wrong place. `/?` after a command shows how it’s used.'],
    [/could not find host|Unable to resolve target/, 'The name couldn’t be turned into an address. Ping an address that doesn’t need a name, such as 1.1.1.1. If that works, the problem is DNS.'],
    [/DNS request timed out/, 'The DNS server didn’t answer at all. Ask a different one, such as `nslookup www.loop.example 1.1.1.1`, to see whether the problem is the server or the connection.'],
    [/Non-existent domain/, 'The DNS server answered, and that name doesn’t exist. Check the spelling.'],
    [/user name could not be found/, 'There’s no account by that name. `net user` lists them all.'],
    [/account already exists/, 'An account with that name is already there. `net user` and the name shows its details.'],
    [/terminated forcefully/, 'Add `/f` to end it by force.'],
    [/could not be terminated[\s\S]*Access is denied/, 'That process belongs to Windows itself, or to another user. Leave it alone: ending it could stop the PC.'],
    [/ERROR: The process .* not found/, 'Nothing running has that name or number. `tasklist` lists what is.'],
    [/Invalid argument\/option|Invalid syntax|search filter/, 'One of the options isn’t right. `/?` after the command shows the ones it takes.'],
    [/already exists/, 'There’s already something with that name there.'],
    [/directory is not empty/, 'The folder still has things in it. `rd /s` removes a folder and everything in it, so look inside first.'],
    [/being used by another process/, 'A program or service has the file open. Stop it first, then try again.'],
    [/media disconnected/, 'The network cable isn’t plugged in, at the PC or at the wall. Nothing on the network will work until it is.'],
    [/unable to contact your DHCP server/, 'Nothing on the network handed out an address. Check the cable, then whether the router is working.'],
    [/service name is invalid/, 'There’s no service by that name. `sc query` lists the ones that are running.'],
    [/already been started|is not started/, 'The service was already in that state, so there was nothing to do.'],
    [/no shutdown was in progress/, 'There was no restart waiting to be cancelled.'],
    [/Errors found/, 'The disk has errors that a read-only check can’t fix. Book a full check with `chkdsk C: /f`, then restart.'],
    [/source files could not be found/, 'DISM fetches its repairs from Windows Update, so it needs a working internet connection.'],
    [/passwords do not match/, 'The two passwords typed weren’t the same. Type the command again.']
  ];
  function friendly(err) {
    var m = String(err), i, lines = m.split('\n').filter(function (l) { return l.trim(); }), detail = lines[lines.length - 1] || m;
    for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'Windows said no', line: null, detail: detail.trim(), tip: TIPS[i][1] };
    return { name: 'Windows said no', line: null, detail: detail.trim(), tip: 'Read the last line Windows printed. It usually says what went wrong.' };
  }

  /* What each command does, for the help sheet. */
  var MAN = {
    dir: 'dir: list the files and folders where you are\ndir /b  just the names\ndir /o-s  biggest first\ndir /s  this folder and every folder inside it',
    cd: 'cd: move to another folder\ncd Documents  into a folder here\ncd ..  up one level\ncd \\  to the top of the drive',
    type: 'type: show what’s in a text file', copy: 'copy: copy files\ncopy notes.txt Desktop  a copy into another folder', move: 'move: move a file, or rename it\nmove report.docx Documents  into a folder',
    del: 'del: delete files, for good: they don’t go to the Recycle Bin\ndel /q  without asking first', mkdir: 'mkdir: make a folder\nmkdir Tickets  a new folder here', rd: 'rd: remove a folder\nrd /s  with everything in it', ren: 'ren: rename a file\nren old.txt new.txt',
    echo: 'echo: print some words\necho text >> file.txt  adds a line to a file', cls: 'cls: clear the screen', ver: 'ver: the version of Windows',
    help: 'help: list Command Prompt’s commands\nipconfig /?  any command’s own help', hostname: 'hostname: this PC’s name', whoami: 'whoami: who you’re signed in as',
    find: 'find: keep only the lines that contain some text\nsysteminfo | find "Boot Time"  one line of a long answer',
    ipconfig: 'ipconfig: this PC’s address, mask and gateway', 'ipconfig /all': 'ipconfig /all: everything, including the DNS servers and the network card’s MAC address',
    'ipconfig /release': 'ipconfig /release: give the address back to the router', 'ipconfig /renew': 'ipconfig /renew: ask the router for an address',
    'ipconfig /flushdns': 'ipconfig /flushdns: empty the PC’s memory of names and their addresses', 'ipconfig /displaydns': 'ipconfig /displaydns: list the names the PC remembers, and their addresses',
    ping: 'ping: send four test packets, and count the replies\nping 192.168.1.1  the router\nping 1.1.1.1  the internet, by number\nping www.loop.example  a name, so DNS too',
    tracert: 'tracert: list every router on the way to a machine', nslookup: 'nslookup: ask a DNS server for a name’s address\nnslookup www.loop.example 1.1.1.1  ask a different server',
    systeminfo: 'systeminfo: the PC’s make, Windows version, memory, and when it last started', tasklist: 'tasklist: every program running, with its PID and memory',
    'tasklist /fi': 'tasklist /fi: only the programs that match\ntasklist /fi "status eq not responding"  the stuck ones\ntasklist /fi "memusage gt 1000000"  over a gigabyte',
    taskkill: 'taskkill: end a program\ntaskkill /im notepad.exe  by name\ntaskkill /pid 4321  by its number', 'taskkill /f': 'taskkill /f: end it by force, for a program that’s stuck',
    'sc query': 'sc query: whether a service is running\nsc query spooler  the Print Spooler', 'net start': 'net start: start a service\nnet start spooler  the Print Spooler', 'net stop': 'net stop: stop a service',
    sfc: 'sfc /scannow: check Windows’ own files, and repair any that are damaged. Needs an administrator', dism: 'DISM /Online /Cleanup-Image /RestoreHealth: repair the spare copies that sfc repairs from',
    chkdsk: 'chkdsk: check the disk for file system errors, changing nothing. Needs an administrator', 'chkdsk /f': 'chkdsk C: /f: fix errors, at the next restart for the drive Windows is on',
    'shutdown /r': 'shutdown /r /t 0: restart now. Better than shutting down, which with Fast Startup doesn’t give Windows a fresh start', 'shutdown /a': 'shutdown /a: cancel a restart that’s waiting', 'shutdown /s': 'shutdown /s /t 0: shut down',
    'net user': 'net user: list the accounts on this PC', 'net user NAME': 'net user Jo: everything about one account, including whether it’s locked',
    'net user /add': 'net user Alex * /add: add an account, and ask for its password without showing it', 'net user /active': 'net user Jo /active:yes: unlock an account, or switch it on\n/active:no  switch it off',
    'net user /logonpasswordchg': 'net user Jo /logonpasswordchg:yes: make them choose a new password when they sign in', 'net user password': 'net user Jo *: set a new password, typed without showing',
    'net user /delete': 'net user Alex /delete: remove an account', 'net localgroup': 'net localgroup Administrators: who’s in a group', 'net localgroup /add': 'net localgroup Administrators Alex /add: add someone to a group',
    'net accounts': 'net accounts: the password and lock-out rules'
  };
  function help(sol, setup) { var r = run(sol, { setup: setup }), out = []; r.sim.keys.forEach(function (k) { if (MAN[k]) out.push(MAN[k]); }); return out; }
  function words_() { return ['dir', 'cd ', 'cd ..', 'type ', 'copy ', 'move ', 'del ', 'mkdir ', 'ipconfig', 'ipconfig /all', 'ping ', 'nslookup ', 'tasklist', 'taskkill /im ', 'net user', 'sfc /scannow', 'chkdsk', 'shutdown /r /t 0']; }
  return { run: run, check: check, goal: goal, friendly: friendly, help: help, words: words_, shape: shape, differ: differ, PC: PC };
})();
if (typeof module !== 'undefined') module.exports = LOOP_WIN;
