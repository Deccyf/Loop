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
   From Level 2 (PowerShell, in the part headed "PowerShell" below):
     @ps                         the window is Windows PowerShell, not Command Prompt (PS C:\Users\Sam>)
     @nic off                    the network adapter has been disabled
     @map X \\server\share       a mapped network drive, as `net use` leaves one
     @policy NAME                the execution policy for the current user (RemoteSigned, say)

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

  /* The file server's shared folders (Level 2). Sam can open Shared and Scans; Accounts is for the accounts team only. */
  function shares() {
    return { shared: D('Shared', [D('Forms', [F('Expenses form.docx', 31744, { t: '12/10/2026  14:02' }), F('Holiday request.docx', 27648, { t: '12/10/2026  14:05' })], { t: '12/10/2026  14:05' }),
      F('Holiday rota.xlsx', 21504, { t: '04/12/2026  11:37' }), F('Price list.xlsx', 15872, { t: '30/11/2026  16:20' }),
      T('Read me.txt', 'Shared files for the whole office.\nKeep your own files on your own PC.\n', '02/09/2026  09:30')], { t: '04/12/2026  11:37' }),
      scans: D('Scans', [F('scan-0412.pdf', 482304, { t: '08/12/2026  15:12' })], { t: '08/12/2026  15:12' }),
      accounts: (function () { var d = D('Accounts', [], { t: '01/12/2026  09:00' }); d.no = true; return d; })() };
  }
  var SHARE_VOL = { total: 2000397795328, free: 1127661457408, label: 'Data', serial: '3C7E-A015' };

  /* ── the network ── */
  var LAN = '192.168.1.', SUFFIX = 'office.example';
  var MACHINES = {
    '127.0.0.1': { ttl: 128, ms: [0, 0, 0, 0] },
    '192.168.1.1': { ttl: 64, ms: [0, 0, 0, 0], ports: [53, 80, 443] }, '192.168.1.10': { ttl: 128, ms: [0, 0, 0, 0], ports: [135, 139, 445] }, '192.168.1.50': { ttl: 64, ms: [2, 1, 1, 1], ports: [80, 443, 631, 9100] },
    '1.1.1.1': { ttl: 57, ms: [9, 8, 9, 10], name: 'one.one.one.one', ports: [53, 443] }, '8.8.8.8': { ttl: 117, ms: [11, 10, 11, 12], name: 'dns.google', ports: [53, 443] },
    '203.0.113.80': { ttl: 54, ms: [14, 13, 14, 15], ports: [80, 443] }, '13.107.4.52': { ttl: 117, ms: [12, 11, 12, 12], ports: [80, 443] }
  };
  /* ports: the TCP ports that answer (Level 2's Test-NetConnection -Port): DNS and the router's web page, the file server's SMB, the printer's IPP and raw printing */
  var NAMES = { 'files.office.example': '192.168.1.10', 'printer.office.example': '192.168.1.50', 'www.loop.example': '203.0.113.80', 'loop.example': '203.0.113.80', 'one.one.one.one': '1.1.1.1', 'dns.google': '8.8.8.8', 'internetbeacon.msedge.net': '13.107.4.52' };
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
    ['Dhcp', 'DHCP Client', '', '30  WIN32  ', 'fixed'], ['Audiosrv', 'Windows Audio', '', '10  WIN32_OWN_PROCESS  '], ['WSearch', 'Windows Search', '', '10  WIN32_OWN_PROCESS  '], ['WinDefend', 'Microsoft Defender Antivirus Service', 'MsMpEng.exe', '10  WIN32_OWN_PROCESS  ', 'guarded'],
    // services that are stopped until something asks for them (PowerShell's Get-Service lists them; Command Prompt's lists show running ones)
    ['BITS', 'Background Intelligent Transfer Service', '', '30  WIN32  ', 'off'], ['Fax', 'Fax', '', '10  WIN32_OWN_PROCESS  ', 'off'], ['RemoteRegistry', 'Remote Registry', '', '30  WIN32  ', 'off'],
    ['TermService', 'Remote Desktop Services', '', '30  WIN32  ', 'off'], ['W32Time', 'Windows Time', '', '30  WIN32  ', 'off'], ['WinRM', 'Windows Remote Management (WS-Management)', '', '30  WIN32  ', 'off']];
  /* What PowerShell shows of a service: its kind, how it starts, and the services it needs and that need it. */
  var SVCX = { spooler: ['Win32OwnProcess, InteractiveProcess', 'Automatic', ['RPCSS', 'http'], ['Fax']], wuauserv: ['Win32OwnProcess, Win32ShareProcess', 'Manual', ['rpcss'], []], dnscache: ['Win32OwnProcess, Win32ShareProcess', 'Automatic', ['nsi', 'Tdx'], []],
    dhcp: ['Win32OwnProcess, Win32ShareProcess', 'Automatic', ['Afd', 'Tdx', 'NSI'], []], audiosrv: ['Win32OwnProcess', 'Automatic', ['AudioEndpointBuilder', 'RpcSs'], []], wsearch: ['Win32OwnProcess', 'Automatic', ['RPCSS'], []],
    windefend: ['Win32OwnProcess', 'Automatic', ['RpcSs'], []], bits: ['Win32OwnProcess, Win32ShareProcess', 'Manual', ['RpcSs'], []], fax: ['Win32OwnProcess', 'Manual', ['Spooler', 'RpcSs'], []],
    remoteregistry: ['Win32OwnProcess, Win32ShareProcess', 'Disabled', ['RPCSS'], []], termservice: ['Win32OwnProcess, Win32ShareProcess', 'Manual', ['RPCSS'], []], w32time: ['Win32OwnProcess, Win32ShareProcess', 'Manual', [], []], winrm: ['Win32OwnProcess, Win32ShareProcess', 'Manual', ['RPCSS', 'HTTP'], []] };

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
    this.svc = {}; var s = this; SERVICES.forEach(function (a) { s.svc[low(a[0])] = { key: a[0], disp: a[1], proc: a[2], type: a[3], fixed: a[4] === 'fixed', guarded: a[4] === 'guarded', off: a[4] === 'off', on: a[4] !== 'off' }; });
    this.stuck = false; this.sys = { corrupt: 0, store: true, dirty: false, chk: false, boots: 0, offs: 0, boot: TODAY + ', 08:57:30', pend: false };
    this.free = 48213512192; this.used0 = null; this.err = null; this.pending = null; this.keys = []; this.notes = []; this.closed = false; this.setupErr = null; this.nextPid = 9480;
    /* Level 2: the shells open in this window (Command Prompt, or PowerShell, one inside another), the execution policy, mapped
       drives (letter -> share, made by `net use` or New-PSDrive -Persist), PowerShell's own drives, and whether the adapter is on. */
    this.shells = [{ sh: 'cmd' }]; this.policy = { CurrentUser: 'Undefined', LocalMachine: 'Undefined' }; this.maps = {}; this.nic = true; this.shares = shares();
  }
  PC.prototype.key = function (k) { if (this.keys.indexOf(k) < 0) this.keys.push(k); };
  PC.prototype.fail = function (msg) { if (!this.err) this.err = this.prompt() + this.line + '\n' + msg; return msg; };
  PC.prototype.who = function () { return this.admin ? 'ITAdmin' : 'Sam'; };
  PC.prototype.home = function () { return this.admin ? ['C:', 'WINDOWS', 'system32'] : ['C:', 'Users', 'Sam']; };
  PC.prototype.prompt = function () { return this.ps() ? 'PS ' + (/^\\\\/.test(this.cwd[0]) ? 'Microsoft.PowerShell.Core\\FileSystem::' + this.here(this.cwd).replace(/\\$/, '') : this.here(this.cwd)) + '> ' : this.here(this.cwd) + '>'; };
  PC.prototype.ps = function () { return this.shells[this.shells.length - 1].sh === 'ps'; };
  PC.prototype.here = function (parts) { return parts.length === 1 ? parts[0] + '\\' : parts.join('\\'); };

  /* the disk: finding things */
  PC.prototype.node = function (parts) { var n = this.root(parts), i; if (!n) return null; for (i = 1; i < parts.length; i++) { if (!n.d) return null; n = n.k[low(parts[i])]; if (!n) return null; } return n; };
  /* The top of a path: drive C, a mapped drive's share, or a share named by its UNC path (\\files\Shared). */
  PC.prototype.root = function (parts) {
    var r = parts && parts[0]; if (r === 'C:') return this.c;
    if (/^[A-Z]:$/.test(r)) return this.maps[r.charAt(0)] ? this.share(this.maps[r.charAt(0)].root) : null;
    return /^\\\\/.test(r || '') ? this.share(r) : null;
  };
  /* A typed path as parts (with the case typed, as Command Prompt keeps it), from the current folder. */
  PC.prototype.parts = function (p) {
    var out, bits;
    p = String(p).replace(/\//g, '\\');
    var unc = /^\\\\([^\\]+)\\([^\\]+)\\?/.exec(p), L = p.charAt(0).toUpperCase();
    if (/^[A-Za-z]:/.test(p)) { if (L !== 'C' && !this.maps[L]) return null; out = [L + ':']; p = p.slice(2); if (p.charAt(0) !== '\\') out = L === this.cwd[0].charAt(0) ? this.cwd.slice() : out; }
    else if (unc) { out = ['\\\\' + unc[1] + '\\' + unc[2]]; p = p.slice(unc[0].length); }
    else if (p.charAt(0) === '\\') out = [this.cwd[0]];
    else out = this.cwd.slice();
    bits = p.split('\\');
    bits.forEach(function (b) { if (!b || b === '.') return; if (b === '..') { if (out.length > 1) out.pop(); return; } out.push(b.replace(/[ .]+$/, '') || b); });
    return out;
  };
  /* A share by its UNC path, \\\\server\\share: only the file server has shares, and only while the PC can reach it. */
  PC.prototype.share = function (unc) {
    var m = /^\\\\([^\\]+)\\([^\\]+)/.exec(unc || ''); if (!m) return null;
    var host = low(m[1]), ip = isIp(host) ? host : NAMES[fqdn(host)];
    if (ip !== '192.168.1.10' || this.reach(ip) !== 'ok' || this.net.down[ip]) return null;
    return this.shares[low(m[2])] || null;
  };
  PC.prototype.canon = function (parts) { var n = this.root(parts), out = [parts[0]], i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; out.push(n ? n.n : parts[i]); } return out; };
  PC.prototype.full = function (parts) { return this.here(parts); };
  PC.prototype.locked = function (parts) {           // folders a standard user can't open
    var n = this.root(parts), i; if (n && n.no) return true;
    if (this.admin) return false;
    for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.a) return true; } return false;
  };
  PC.prototype.guarded = function (parts) {          // places only an administrator can change
    if (this.admin) return false;
    var n = this.root(parts), i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.s) return true; } return false;
  };
  var wild = function (pat) { return new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); };
  var hasWild = function (s) { return /[*?]/.test(s); };
  var sortNames = function (a, b) { var x = a.n.toUpperCase(), y = b.n.toUpperCase(); return x < y ? -1 : x > y ? 1 : 0; };
  PC.prototype.list = function (dir, pat, all) {
    var re = pat ? wild(pat === '*.*' ? '*' : pat) : null;
    return keys(dir.k).map(function (k) { return dir.k[k]; }).filter(function (f) { return (all || !f.h) && (!re || re.test(f.n)); }).sort(sortNames);
  };
  PC.prototype.used = function () { var sum = 0; (function walk(n) { if (!n.d) { sum += Math.ceil(n.size / 4096) * 4096; return; } keys(n.k).forEach(function (k) { walk(n.k[k]); }); })(this.c); return sum; };
  PC.prototype.freeBytes = function (parts) { return parts && parts[0] !== 'C:' ? SHARE_VOL.free : Math.max(0, this.free - (this.used() - this.used0)); };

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
    if (this.ps()) return this.psLine(line);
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
    if (/^[A-Za-z]:$/.test(first) && w.length === 1) { var L = first.charAt(0).toUpperCase(); if (L !== 'C' && !this.maps[L]) return this.fail('The system cannot find the drive specified.'); if (L !== this.cwd[0].charAt(0)) this.cwd = [L + ':']; return ''; }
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
      case 'exit': if (this.shells.length > 1) { this.psExit(); return ''; } this.closed = true; return '(The window closes. Open Command Prompt again to carry on.)';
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
      case 'powershell': case 'powershell.exe': this.key('powershell'); this.psStart(); return PSBANNER;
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
    if (parts && /^\\\\/.test(parts[0])) return this.fail('CMD does not support UNC paths as current directories.');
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
        else blocks.push(' Directory of ' + me.here(deep ? me.canonParts(pp) : pp) + '\n\n' + me.dirLines(node, pp, listed).join('\n') + '\n' + lpad(f.length, 16) + ' File(s) ' + lpad(comma(sz), 14) + ' bytes' + (deep ? '' : '\n' + lpad(dd, 16) + ' Dir(s) ' + lpad(comma(me.freeBytes(pp)), 15) + ' bytes free'));
      }
      if (deep) me.list(node, null, all).filter(function (e) { return e.d; }).forEach(function (e) { if (!me.admin && e.a) return; one(e, pp.concat([e.n])); });
    };
    one(n, parts);
    if (!found && !blocks.length) return bare ? this.fail('File Not Found') : this.head(parts) + '\n' + this.fail('File Not Found');
    if (bare) return blocks.filter(Boolean).join('\n') || this.fail('File Not Found');
    var out = this.head(null, parts) + '\n' + blocks.join('\n\n');
    if (deep) out += '\n\n     Total Files Listed:\n' + lpad(files, 16) + ' File(s) ' + lpad(comma(size), 14) + ' bytes\n' + lpad(dirs, 16) + ' Dir(s) ' + lpad(comma(this.freeBytes(parts)), 15) + ' bytes free';
    return out;
  };
  PC.prototype.canonParts = function (p) { return this.canon(p); };
  PC.prototype.head = function (parts, at) {
    var r = (parts || at || this.cwd)[0], vol = r === 'C:' ? ' Volume in drive C has no label.\n Volume Serial Number is 6E2A-91C4\n' : ' Volume in drive ' + r.replace(/:$/, '') + ' is ' + SHARE_VOL.label + '\n Volume Serial Number is ' + SHARE_VOL.serial + '\n';
    return vol + (parts ? '\n Directory of ' + this.here(parts) + '\n' : '');
  };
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
  PC.prototype.myIp = function () { var n = this.net; return !this.nic || !n.cable || n.mode === 'released' ? '' : n.mode === 'apipa' ? '169.254.38.112' : n.ip; };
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
    if (!this.nic) return head.replace(/\n+$/, '');      // a disabled adapter isn't listed at all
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
    if (p.n === 'powershell.exe' && p.term) { if (this.shells.length === 1) this.closed = true; else { var at = this.shells.length - 1; while (at > 0 && this.shells[at].sh !== 'ps') at--; if (at > 0) { var back = this.shells[at].cwd; this.shells.length = at; if (back) this.cwd = back; } } }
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
    if (sub === 'use') return this.netUse(rest);
    if (/^(use|share|view|session|statistics|time|config|computer|file|group|pause|continue|help)$/.test(sub)) return MISSING;
    return this.fail('The syntax of this command is:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]');
  };
  /* net use (Level 2): map a drive letter to a shared folder, list the mapped drives, or remove one. */
  PC.prototype.netUse = function (rest) {
    this.key('net use');
    var me = this, sw = rest.filter(function (x) { return /^\//.test(x); }).map(low), args = rest.filter(function (x) { return !/^\//.test(x); });
    var ERR = { 53: 'The network path was not found.', 67: 'The network name cannot be found.', 5: 'Access is denied.', 85: 'The local device name is already in use.' };
    if (!args.length) {
      var ls = keys(this.maps).sort();
      if (!ls.length) return 'New connections will be remembered.\n\nThere are no entries in the list.';
      return 'New connections will be remembered.\n\n\nStatus       Local     Remote                    Network\n\n' + new Array(80).join('-') + '\n' + ls.map(function (L) { return pad('OK', 13) + pad(L + ':', 10) + pad(me.maps[L].root, 26) + 'Microsoft Windows Network'; }).join('\n') + '\nThe command completed successfully.';
    }
    var dev = /^([A-Za-z]:|\*)$/.test(args[0]) ? args[0] : null, root = dev ? args[1] : args[0];
    if (sw.indexOf('/delete') >= 0 || sw.indexOf('/d') >= 0) {
      var D = (dev || '').charAt(0).toUpperCase();
      if (!dev || !this.maps[D]) return this.fail('The network connection could not be found.\n\nMore help is available by typing NET HELPMSG 2250.');
      delete this.maps[D]; return D + ': was deleted successfully.';
    }
    if (!root) return this.fail('The syntax of this command is:\n\nNET USE\n[devicename | *] [\\\\computername\\sharename[\\volume] [password | *]]');
    root = root.replace(/\\$/, '');
    var L = dev === '*' ? 'ZYXWVUTSRQPONMLKJIHGFED'.split('').filter(function (x) { return !me.maps[x]; })[0] : dev ? dev.charAt(0).toUpperCase() : null;
    var why = this.canMap(L, root);
    if (why) return this.fail('System error ' + why + ' has occurred.\n\n' + ERR[why]);
    if (!L) return 'The command completed successfully.';
    this.maps[L] = { root: root, how: 'net' };
    return (dev === '*' ? 'Drive ' + L + ': is now connected to ' + root + '.\n\n' : '') + 'The command completed successfully.';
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
    keys(this.svc).forEach(function (k) { s.svc[k].on = !s.svc[k].off; }); if (!this.procs.some(function (p) { return p.n === 'spoolsv.exe'; })) this.procs.push(proc(PROCS[14]));
    this.procs.sort(function (a, b) { return a.pid - b.pid; });
    this.cache = {}; if (this.net.cable && this.net.dhcp && !this.net.down['192.168.1.1']) { this.net.mode = 'dhcp'; this.net.leased = '09 December 2026 09:16:02'; } else if (this.net.cable) this.net.mode = 'apipa';
    if (checked) { this.sys.dirty = false; this.sys.chk = false; }
    this.sys.boots++; this.sys.boot = TODAY + ', 09:16:02'; this.sys.pend = false; this.cwd = this.home();
    var ps = this.reopen();
    return '(The PC restarts' + (checked ? ', and checks the disk as it starts' : '') + '. Once it’s back, ' + (ps ? 'PowerShell' : 'Command Prompt') + ' is opened again.)';
  };
  /* Shut down, with Fast Startup on as Windows sets it: the programs close, but Windows itself is only paused, not started afresh. */
  PC.prototype.switchOff = function () {
    this.procs = this.procs.filter(function (p) { return p.s === 'Services' || (p.boot && !p.hung && !p.user); }).concat(PROCS.map(proc).filter(function (p) { return p.term; }));
    this.procs.sort(function (a, b) { return a.pid - b.pid; });
    this.sys.offs++; this.sys.pend = false; this.cwd = this.home();
    var ps = this.reopen();
    return '(The PC shuts down. When it’s switched on again, ' + (ps ? 'PowerShell' : 'Command Prompt') + ' is opened again.)';
  };
  /* After a restart the window is opened again as it first was: Command Prompt, or PowerShell (Level 2), with nothing inside it. */
  PC.prototype.reopen = function () {
    var ps = this.shells[0].sh === 'ps';
    this.shells = [ps ? { sh: 'ps', scope: new Scope() } : { sh: 'cmd' }];
    if (ps) this.procs = this.procs.filter(function (p) { return !(p.n === 'cmd.exe' && p.term) && p.n !== 'powershell.exe'; }).concat([{ n: 'powershell.exe', pid: 9132, s: 'Console', mem: 81236, win: false, hung: false, user: false, term: true, boot: false }]).sort(function (a, b) { return a.pid - b.pid; });
    else this.procs = this.procs.filter(function (p) { return p.n !== 'powershell.exe'; });
    return ps;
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

  /* ════════════ PowerShell (Level 2) ════════════
     Windows PowerShell 5.1, the one built into Windows 11, in the same window: `powershell` starts it from Command Prompt and `exit`
     goes back (`cmd` the other way round), and a step's `@ps` opens the window as PowerShell. The prompt is `PS C:\Users\Sam> `, and a
     command that isn't finished (an open brace, a quote, a here-string, a pipe at the end) carries on at `>> `.
     A line is parsed into statements (pipelines, `$x = ...`, `foreach`, `if`), and cmdlets hand objects down the pipeline: services,
     processes, adapters, volumes, drives, printers and print jobs, with the properties PowerShell gives them. What reaches the end is
     laid out as Out-Default does: a type's own table or list (Get-Service's three columns, Get-Process's eight), and anything else as a
     table sized to fit when it has four properties or fewer, or as a list. Errors are shown in 5.1's form: the message, `At line:1
     char:N`, the line with ~~~ under the command, then CategoryInfo and FullyQualifiedErrorId, wrapped at 119 columns as a 120-column
     window wraps them. Other programs (ipconfig, ping, net and the rest) run as they do in Command Prompt, and their lines become text. */
  var PSBANNER = 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nInstall the latest PowerShell for new features and improvements! https://aka.ms/PSWindows\n';
  var CMDBANNER = 'Microsoft Windows [Version ' + VER + ']\n(c) Microsoft Corporation. All rights reserved.';
  function PsErr(text) { this.text = text; }             // a terminating error: stops the statement, already laid out
  function PsSyntax(msg, at, id) { this.msg = msg; this.at = at; this.id = id || 'UnexpectedToken'; }
  var WRAP = 119;
  var wrapText = function (t, w) {
    return String(t).split('\n').map(function (line) {
      if (line.length <= w) return line;
      var out = [], cur = '';
      line.split(' ').forEach(function (x) { if (cur && (cur + ' ' + x).length > w) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; });
      out.push(cur); return out.join('\n');
    }).join('\n');
  };

  /* Is a command still open (so the console asks for more at >>)? Open brackets, quotes, a here-string, a pipe or backtick at the end. */
  function psOpen(t) {
    var depth = 0, i = 0, c, q = null, here = null, n = t.length;
    while (i < n) {
      c = t.charAt(i);
      if (here) { var j = t.indexOf('\n' + here + '@', i - 1); if (j < 0) return true; i = j + 3; here = null; continue; }
      if (q) { if (c === q) { if (t.charAt(i + 1) === q) { i += 2; continue; } q = null; } else if (c === '`' && q === '"') i++; i++; continue; }
      if (c === '#') { while (i < n && t.charAt(i) !== '\n') i++; continue; }
      if (c === '@' && (t.charAt(i + 1) === '\'' || t.charAt(i + 1) === '"') && /^[ \t]*(\n|$)/.test(t.slice(i + 2))) { here = t.charAt(i + 1); var nl = t.indexOf('\n', i); if (nl < 0) return true; i = nl + 1; continue; }
      if (c === '\'' || c === '"') { q = c; i++; continue; }
      if (c === '`') { if (i === n - 1) return true; i += 2; continue; }
      if ('({['.indexOf(c) >= 0) depth++; else if (')}]'.indexOf(c) >= 0) depth--;
      i++;
    }
    return !!(q || here || depth > 0 || /\|\s*$/.test(t));
  }

  /* ── parsing ── */
  var CMPOPS = /^-(c|i)?(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin)(?![\w-])/i;
  function psParse(src) {
    var i = 0, n = src.length, nest = 0, noComma = 0;
    var peek = function (k) { return src.charAt(i + (k || 0)); };
    var rest = function () { return src.slice(i); };
    var ws = function (nl) {
      for (;;) {
        var c = src.charAt(i);
        if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
        if (c === '`' && src.charAt(i + 1) === '\n') { i += 2; continue; }
        if ((nl || nest > 0) && c === '\n') { i++; continue; }
        if (c === '#') { while (i < n && src.charAt(i) !== '\n') i++; continue; }
        return;
      }
    };
    var tokAt = function () { var m = /^(\S+?)(?=[\s|;)}]|$)/.exec(rest()); return m ? m[1] : peek(); };
    function statements(close) {
      var list = [];
      for (;;) {
        ws(true); while (peek() === ';') { i++; ws(true); }
        if (i >= n) { if (close) throw new PsSyntax(close === '}' ? 'Missing closing \'}\' in statement block or type definition.' : 'Missing closing \')\' in expression.', n, close === '}' ? 'MissingEndCurlyBrace' : 'MissingEndParenthesisInExpression'); return list; }
        if (close && peek() === close) { i++; return list; }
        if (')}'.indexOf(peek()) >= 0) throw new PsSyntax('Unexpected token \'' + peek() + '\' in expression or statement.', i);
        list.push(statement());
        ws(false); var c = peek();
        if (c === ';' || c === '\n') { i++; continue; }
        if ((close && c === close) || i >= n) continue;
        throw new PsSyntax('Unexpected token \'' + tokAt() + '\' in expression or statement.', i);
      }
    }
    function block(what) {
      ws(true);
      if (peek() !== '{') throw new PsSyntax('Missing statement block after ' + what + '.', i, 'MissingStatementBlock');
      i++; var save = nest; nest = 0; var b = statements('}'); nest = save; return b;
    }
    function statement() {
      var at = i, m;
      if (/^foreach\s*\(/i.test(rest())) {
        i += 7; ws(false); i++; nest++; ws(true);
        m = /^\$([A-Za-z_]\w*)/.exec(rest()); if (!m) throw new PsSyntax('Missing variable name after foreach.', i, 'MissingVariableNameAfterForeach');
        i += m[0].length; ws(true);
        if (!/^in\b/i.test(rest())) throw new PsSyntax('Missing \'in\' after variable in foreach loop.', i, 'MissingInInForeach');
        i += 2; ws(true); var coll = pipeline(); ws(true);
        if (peek() !== ')') throw new PsSyntax('Missing closing \')\' after expression in \'foreach\' statement.', i, 'MissingEndParenthesisAfterForeach');
        i++; nest--;
        return { k: 'foreach', v: m[1], coll: coll, body: block('foreach (...)'), at: at };
      }
      if (/^if\s*\(/i.test(rest())) {
        var arms = [], els = null;
        i += 2;
        for (;;) {
          ws(false); i++; nest++; ws(true); var cond = pipeline(); ws(true);
          if (peek() !== ')') throw new PsSyntax('Missing closing \')\' after expression in \'if\' statement.', i, 'MissingEndParenthesisAfterStatement');
          i++; nest--;
          arms.push({ cond: cond, body: block('if ( condition )') });
          var save = i; ws(true);
          if (/^elseif\s*\(/i.test(rest())) { i += 6; continue; }
          if (/^else\b/i.test(rest())) { i += 4; els = block('else'); break; }
          i = save; break;
        }
        return { k: 'if', arms: arms, els: els, at: at };
      }
      if ((m = /^\$([A-Za-z_]\w*(?::[A-Za-z_]\w*)?)\s*(=)(?!=)/.exec(rest()))) {
        i += m[0].length; ws(false);
        return { k: 'set', v: m[1], val: pipeline(), at: at };
      }
      return { k: 'pipe', els: pipeline(), at: at };
    }
    function pipeline() {
      var els = [], first = true, m;
      for (;;) {
        ws(false);
        els.push(element(first)); first = false;
        ws(false);
        if (peek() === '|') { i++; ws(true); if (i >= n || /[|;)}]/.test(peek())) throw new PsSyntax('An empty pipe element is not allowed.', i, 'EmptyPipeElement'); continue; }
        if ((m = /^(>>?)[ \t]*/.exec(rest()))) {         // > and >> send what would be shown into a file, as Out-File does
          i += m[0].length; var to = argValue(); els.redirect = { to: to, add: m[1] === '>>' }; ws(false);
        }
        return els;
      }
    }
    var exprStart = function () { var c = peek(); return /[$'"(@[0-9!]/.test(c) || (c === '-' && /[0-9.]/.test(peek(1))) || /^-not\b/i.test(rest()); };
    function element(first) {
      var at = i;
      if (exprStart()) {
        if (!first) throw new PsSyntax('Expressions are only allowed as the first element of a pipeline.', i, 'ExpressionsMustBeFirstInPipeline');
        return { k: 'expr', e: expr(), at: at, end: i };
      }
      return command();
    }
    function bare() { var m = /^[^\s|;(){},>]+/.exec(rest()); if (!m) return ''; i += m[0].length; return m[0]; }
    function command() {
      var at = i, name = bare(), args = [];
      if (!name) throw new PsSyntax('Unexpected token \'' + tokAt() + '\' in expression or statement.', i);
      for (;;) {
        ws(false); var c = peek();
        if (i >= n || c === '|' || c === ';' || c === '\n' || c === ')' || c === '}' || c === '>') break;
        var m = /^-([A-Za-z_?][\w-]*)(:?)/.exec(rest());
        if (m && !/^-\d/.test(rest())) {
          i += m[0].length;
          if (m[2]) { args.push({ p: m[1], v: argValue(), colon: true }); continue; }
          args.push({ p: m[1] }); continue;
        }
        var v = argValue(); ws(false);
        if (peek() === ',') { var items = [v]; while (peek() === ',') { i++; ws(true); items.push(argValue()); ws(false); } v = { k: 'arr', items: items }; }
        args.push({ v: v });
      }
      return { k: 'cmd', name: name, args: args, at: at, end: i };
    }
    function argValue() {
      var c = peek();
      if (c === '{') return sblock();
      if (/[$'"(@]/.test(c)) return postfix(primary());
      var at = i, w = bare(); if (!w) throw new PsSyntax('Missing expression after \',\'.', i, 'MissingExpressionAfterToken');
      var num = /^(\d+(?:\.\d+)?)(kb|mb|gb|tb)?$/i.exec(w);
      return num ? { k: 'num', v: +num[1] * MULT[low(num[2] || '')] } : { k: 'str', v: w, bare: true, at: at };
    }
    function sblock() { var at = i; i++; var save = nest; nest = 0; var body = statements('}'); nest = save; return { k: 'sb', body: body, src: src.slice(at + 1, i - 1) }; }
    /* expressions, loosest first: -and/-or, comparisons, + and -, * / %, unary, the comma, then member access on a primary */
    function expr() { return logic(); }
    function logic() {
      var l = cmp(), m;
      for (;;) { ws(false); if ((m = /^-(and|or|xor)(?![\w-])/i.exec(rest()))) { i += m[0].length; ws(true); l = { k: 'bin', op: low(m[1]), l: l, r: cmp() }; } else return l; }
    }
    function cmp() {
      var l = add(), m;
      for (;;) { ws(false); if ((m = CMPOPS.exec(rest()))) { i += m[0].length; ws(true); l = { k: 'cmp', op: low(m[2]), cs: low(m[1] || '') === 'c', l: l, r: add() }; } else return l; }
    }
    function add() {
      var l = mul();
      for (;;) { ws(false); var c = peek(); if ((c === '+' || c === '-') && !/^-[A-Za-z]/.test(rest())) { i++; ws(true); l = { k: 'bin', op: c, l: l, r: mul() }; } else return l; }
    }
    function mul() {
      var l = unary();
      for (;;) { ws(false); var c = peek(); if (c === '*' || c === '/' || c === '%') { i++; ws(true); l = { k: 'bin', op: c, l: l, r: unary() }; } else return l; }
    }
    function unary() {
      ws(false);
      if (/^-not(?![\w-])/i.test(rest())) { i += 4; ws(false); return { k: 'not', e: unary() }; }
      if (peek() === '!') { i++; return { k: 'not', e: unary() }; }
      if (peek() === '-' && !/^-[A-Za-z]/.test(rest())) { i++; return { k: 'neg', e: unary() }; }
      return comma();
    }
    function comma() {
      var first = postfix(primary()); ws(false);
      if (peek() !== ',' || noComma) return first;
      var items = [first]; while (peek() === ',') { i++; ws(true); items.push(postfix(primary())); ws(false); }
      return { k: 'arr', items: items };
    }
    function postfix(e) {
      for (;;) {
        var m;
        if (peek() === '.' && /[A-Za-z_]/.test(peek(1))) {
          i++; m = /^[A-Za-z_]\w*/.exec(rest()); i += m[0].length;
          if (peek() === '(') { i++; nest++; var a = callArgs(); nest--; e = { k: 'call', o: e, name: m[0], args: a }; }
          else e = { k: 'mem', o: e, name: m[0] };
          continue;
        }
        if (peek() === '[') { i++; nest++; ws(true); var ix = expr(); ws(true); if (peek() !== ']') throw new PsSyntax('Array index expression is missing or not valid.', i, 'MissingArrayIndexExpression'); i++; nest--; e = { k: 'idx', o: e, i: ix }; continue; }
        return e;
      }
    }
    function callArgs() { var a = []; ws(true); if (peek() === ')') { i++; return a; } for (;;) { ws(true); a.push(logicNoComma()); ws(true); if (peek() === ',') { i++; continue; } if (peek() === ')') { i++; return a; } throw new PsSyntax('Missing \')\' in method call.', i, 'MissingEndParenthesisInMethodCall'); } }
    function logicNoComma() { noComma++; try { return logic(); } finally { noComma--; } }
    function primary() {
      ws(false);
      var c = peek(), m, at = i;
      if ((m = /^(\d+(?:\.\d+)?)(kb|mb|gb|tb)?(?![\w.])/i.exec(rest()))) { i += m[0].length; return { k: 'num', v: +m[1] * MULT[low(m[2] || '')] }; }
      if (c === '\'') return { k: 'str', v: squote() };
      if (c === '"') return dquote();
      if (c === '@' && (peek(1) === '\'' || peek(1) === '"')) return here();
      if (c === '@' && peek(1) === '(') { i += 2; nest++; var b = statements(')'); nest--; return { k: 'asub', body: b }; }
      if (c === '@' && peek(1) === '{') return hash();
      if (c === '$' && peek(1) === '(') { i += 2; nest++; var s = statements(')'); nest--; return { k: 'sub', body: s }; }
      if (c === '$') {
        m = /^\$(env:[A-Za-z_]\w*|[A-Za-z_]\w*|_|\{[^}]+\})/i.exec(rest());
        if (!m) throw new PsSyntax('Variable reference is not valid. \'$\' was not followed by a valid variable name character. Consider using ${} to delimit the name.', i + 1, 'InvalidVariableReference');
        i += m[0].length; return { k: 'var', v: m[1].replace(/^\{|\}$/g, ''), at: at };
      }
      if (c === '(') { i++; nest++; ws(true); var p = pipeline(); ws(true); if (peek() !== ')') throw new PsSyntax('Missing closing \')\' in expression.', i, 'MissingEndParenthesisInExpression'); i++; nest--; return { k: 'paren', p: p }; }
      if (c === '[') {
        m = /^\[([A-Za-z_][\w.]*)\]/.exec(rest()); if (!m) throw new PsSyntax('Missing type name after \'[\'.', i + 1, 'MissingTypename');
        i += m[0].length;
        if (src.substr(i, 2) === '::') { i += 2; var nm = /^[A-Za-z_]\w*/.exec(rest()); i += nm[0].length; var args = []; if (peek() === '(') { i++; nest++; args = callArgs(); nest--; } return { k: 'static', t: low(m[1]), name: nm[0], args: args }; }
        return { k: 'cast', t: low(m[1]), e: unary() };
      }
      if (c === '{') return sblock();
      throw new PsSyntax(i >= n ? 'You must provide a value expression following the \'' + src.slice(0, i).trim().slice(-1) + '\' operator.' : 'Unexpected token \'' + tokAt() + '\' in expression or statement.', i, i >= n ? 'ExpectedValueExpression' : 'UnexpectedToken');
    }
    function squote() {
      var out = ''; i++;
      for (;;) { if (i >= n) throw new PsSyntax('The string is missing the terminator: \'.', i, 'TerminatorExpectedAtEndOfString'); var c = peek(); if (c === '\'') { if (peek(1) === '\'') { out += '\''; i += 2; continue; } i++; return out; } out += c; i++; }
    }
    function dquote() {
      var parts = [], lit = ''; i++;
      var flush = function () { if (lit) parts.push(lit); lit = ''; };
      for (;;) {
        if (i >= n) throw new PsSyntax('The string is missing the terminator: ".', i, 'TerminatorExpectedAtEndOfString');
        var c = peek(), m;
        if (c === '"') { if (peek(1) === '"') { lit += '"'; i += 2; continue; } i++; flush(); return { k: 'xstr', parts: parts }; }
        if (c === '`') { var e = peek(1); lit += { n: '\n', t: '\t', '0': '\0' }[e] || e; i += 2; continue; }
        if (c === '$' && peek(1) === '(') { flush(); i += 2; nest++; parts.push({ k: 'sub', body: statements(')') }); nest--; continue; }
        if (c === '$' && (m = /^\$(env:[A-Za-z_]\w*|[A-Za-z_]\w*|_)/i.exec(rest()))) { flush(); i += m[0].length; parts.push({ k: 'var', v: m[1] }); continue; }
        lit += c; i++;
      }
    }
    function here() {
      var q = peek(1), nl = src.indexOf('\n', i), end = src.indexOf('\n' + q + '@', nl);
      if (nl < 0 || end < 0) throw new PsSyntax('The string is missing the terminator: ' + q + '@.', n, 'TerminatorExpectedAtEndOfString');
      var body = src.slice(nl + 1, end); i = end + 3;
      if (q === '\'') return { k: 'str', v: body };
      var save = [src, i, n]; src = '"' + body.replace(/"/g, '""') + '"'; i = 0; n = src.length;
      var x = dquote(); src = save[0]; i = save[1]; n = save[2]; return x;
    }
    function hash() {
      i += 2; nest++; var pairs = [];
      for (;;) {
        ws(true); while (peek() === ';') { i++; ws(true); }
        if (peek() === '}') { i++; nest--; return { k: 'hash', pairs: pairs }; }
        var m = /^([A-Za-z_]\w*)|^'([^']*)'/.exec(rest()); if (!m) throw new PsSyntax('Missing \'=\' operator after key in hash literal.', i, 'MissingEqualsInHashLiteral');
        i += m[0].length; ws(true); if (peek() !== '=') throw new PsSyntax('Missing \'=\' operator after key in hash literal.', i, 'MissingEqualsInHashLiteral');
        i++; ws(true); var v = peek() === '{' ? sblock() : logicNoComma(); pairs.push([m[1] || m[2], v]);
      }
    }
    return statements(null);
  }
  var MULT = { '': 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 };
  /* ── values ──
     An object is { _t: type name, p: { Property: value, ... } } (properties in the order Format-List * shows them); an enum value is
     { _e: 'Running', n: 4 }; a date is { _d: 'dd/mm/yyyy hh:mm:ss' }, as en-GB shows one; a script block is { k: 'sb' }. */
  var obj = function (t, p) { return { _t: t, p: p }; };
  var en = function (name, n) { return { _e: name, n: n }; };
  var dt = function (s) { return { _d: s }; };
  var isObj = function (v) { return !!v && typeof v === 'object' && !!v._t; };
  var dkey = function (d) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)/.exec(d._d) || []; return m.slice(3, 4).concat(m.slice(2, 3), m.slice(1, 2), m.slice(4)).join(''); };
  var LONGMONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var longDate = function (d) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (.*)$/.exec(d._d); return m[1] + ' ' + LONGMONTH[+m[2] - 1] + ' ' + m[3] + ' ' + m[4]; };
  function prop(o, name) {
    if (o === null || o === undefined) return undefined;
    var k = low(name), keys_ = isObj(o) ? keys(o.p) : [], j;
    if (isObj(o)) { for (j = 0; j < keys_.length; j++) if (low(keys_[j]) === k) return o.p[keys_[j]]; return undefined; }
    if (typeof o === 'string' && k === 'length') return o.length;
    if (Array.isArray(o)) { if (k === 'count' || k === 'length') return o.length; return o.map(function (x) { return prop(x, name); }).filter(function (x) { return x !== undefined; }); }
    if (k === 'count' || k === 'length') return 1;
    if (o && o._e !== undefined && k === 'value__') return o.n;
    return undefined;
  }
  var propName = function (o, name) { if (!isObj(o)) return name; var k = low(name); return keys(o.p).filter(function (x) { return low(x) === k; })[0] || name; };
  var fmtNum = function (v) { if (Number.isInteger(v)) return String(v); var s = v.toPrecision(15); if (/e/.test(s)) return String(v); return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); };
  /* A value as one line of text, as a table cell or a list's value shows it. */
  function cell(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number') return fmtNum(v);
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return '{' + v.slice(0, 4).map(cell).join(', ') + (v.length > 4 ? '...' : '') + '}';
    if (v._e !== undefined) return v._e;
    if (v._d !== undefined) return v._d;
    if (v.k === 'sb') return v.src;
    if (isObj(v)) return v.str || v._t;
    return String(v);
  }
  var str = function (v) { return Array.isArray(v) ? v.map(str).join(' ') : cell(v); };       // a value in a string ("$x")
  function truthy(v) {
    if (v === null || v === undefined) return false;
    if (Array.isArray(v)) return v.length > 1 || (v.length === 1 && truthy(v[0]));
    if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (typeof v === 'string') return v !== '';
    if (v._e !== undefined) return v.n !== 0;
    return true;
  }
  var num = function (v) { if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v && v._e !== undefined) return v.n; if (v === null || v === undefined) return 0; var s = String(cell(v)).trim(), m = /^(-?\d+(?:\.\d+)?)(kb|mb|gb|tb)?$/i.exec(s); return m ? +m[1] * MULT[low(m[2] || '')] : NaN; };
  var wildRe = function (p) { return new RegExp('^' + String(p).replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); };
  /* -eq and the rest, as PowerShell compares: the right side is turned into the left's kind, and text ignores case. */
  function compare(op, a, b, cs) {
    var one = function (x) {
      if (op === 'like' || op === 'notlike') { var hit = new RegExp(wildRe(b).source, cs ? '' : 'i').test(cell(x)); return op === 'like' ? hit : !hit; }
      if (op === 'match' || op === 'notmatch') { var h = new RegExp(cell(b), cs ? '' : 'i').test(cell(x)); return op === 'match' ? h : !h; }
      var c = order(x, b, cs);
      return { eq: c === 0, ne: c !== 0, gt: c > 0, ge: c >= 0, lt: c < 0, le: c <= 0 }[op];
    };
    if (op === 'contains' || op === 'notcontains') { var has = [].concat(a).some(function (x) { return order(x, b, cs) === 0; }); return op === 'contains' ? has : !has; }
    if (op === 'in' || op === 'notin') { var inn = [].concat(b).some(function (x) { return order(a, x, cs) === 0; }); return op === 'in' ? inn : !inn; }
    if (Array.isArray(a)) return a.filter(one);
    return one(a);
  }
  function order(a, b, cs) {
    if (a === null || a === undefined) return b === null || b === undefined ? 0 : -1;
    if (b === null || b === undefined) return 1;
    if (typeof a === 'number') { var nb = num(b); if (isNaN(nb)) return order(String(a), cell(b), cs); return a < nb ? -1 : a > nb ? 1 : 0; }
    if (typeof a === 'boolean') { var bb = truthy(b); return a === bb ? 0 : a ? 1 : -1; }
    if (a._e !== undefined) { if (typeof b === 'number') return a.n - b; if (b && b._e !== undefined) return a.n - b.n; return low(a._e) === low(cell(b)) ? 0 : low(a._e) < low(cell(b)) ? -1 : 1; }
    if (a._d !== undefined) { var ka = dkey(a), kb = b._d !== undefined ? dkey(b) : cell(b); return ka < kb ? -1 : ka > kb ? 1 : 0; }
    var x = cell(a), y = cell(b); if (!cs) { x = low(x); y = low(y); }
    return x < y ? -1 : x > y ? 1 : 0;
  }
  /* Sort-Object's order for two values of a property: numbers as numbers, text ignoring case, enums by their number. */
  var sortKey = function (a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (a && b && a._e !== undefined && b._e !== undefined) return a.n - b.n;
    return order(a, b, false);
  };
  var flat = function (v) { return v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]; };
  var one = function (list) { return list.length === 0 ? null : list.length === 1 ? list[0] : list; };

  /* ── laying out what reaches the end of the pipeline (Out-Default) ── */
  var isRight = function (v) { return typeof v === 'number' || typeof v === 'boolean' || (!!v && v._e !== undefined); };
  /* A table. cols: [{ label, get(o) -> value, width (fixed, or null to fit), right }]. Values that don't fit are cut, ending in "..." */
  function table(rows, cols, fit) {
    var cells = rows.map(function (o) { return cols.map(function (c) { return c.text ? c.text(o) : cell(c.get(o)); }); });
    cols.forEach(function (c, j) {
      if (c.right === undefined) { var v = rows.length ? c.get(rows[0]) : null; c.right = isRight(v); }
      if (fit || !c.width) c.w = Math.max(c.label.length, cells.reduce(function (m, r) { return Math.max(m, r[j].length); }, 0)); else c.w = c.width;
    });
    var line = function (vals) {
      return vals.map(function (v, j) { var c = cols[j], last = j === cols.length - 1; if (v.length > c.w) v = c.w > 3 ? v.slice(0, c.w - 3) + '...' : v.slice(0, c.w); return c.right ? lpad(v, c.w) : last ? v : pad(v, c.w); }).join(' ').replace(/\s+$/, '');
    };
    return [line(cols.map(function (c) { return c.label; })), line(cols.map(function (c) { return new Array(c.label.length + 1).join('-'); }))].concat(cells.map(line)).join('\n');
  }
  /* A list: one property to a line, the names padded to the longest, and a value of several lines carried on under itself. */
  function list(o, names) {
    var w = names.reduce(function (m, x) { return Math.max(m, x[0].length); }, 0);
    return names.map(function (x) { var v = typeof x[1] === 'function' ? x[1](o) : cell(prop(o, x[1])); return (pad(x[0], w) + ' : ' + String(v).split('\n').join('\n' + pad('', w + 3))).replace(/\s+$/, ''); }).join('\n');
  }
  var colsOf = function (names, rows) { return names.map(function (nm) { return typeof nm === 'object' ? nm : { label: propName(rows[0], nm), get: function (o) { return prop(o, nm); } }; }); };
  /* A type's own table, as its format file defines it: [label, width or null, 'R' to right-align, property or function giving text] */
  var viewCols = function (v) { return v.map(function (c) { return { label: c[0], width: c[1], right: c[2] === 'R', get: typeof c[3] === 'function' ? c[3] : function (o) { return prop(o, c[3]); }, text: typeof c[3] === 'function' ? c[3] : null }; }); };
  var shownProps = function (o) { var t = TYPES[o._t]; return t && t.props ? t.props : keys(o.p); };
  /* The text for a run of objects of one type: what Out-Default chooses (the type's own view, or a table of four properties or fewer,
     or a list), or what Format-Table and Format-List were asked for (h: table or list, props, all, fit). Returns { table } { list } or { text }. */
  function layout(objs, h) {
    h = h || {};
    var o = objs[0], t = TYPES[o._t] || {};
    var asList = function (names) { return { list: objs.map(function (x) { return list(x, names); }).join('\n\n') }; };
    var named = function (ps) { return ps.map(function (p) { return typeof p === 'object' ? [p.label, function (x) { return cell(p.get(x)); }] : [propName(o, p), p]; }); };
    if (h.list) return asList(h.props ? named(h.props) : (h.all || !t.list ? keys(o.p) : t.list).map(function (p) { return Array.isArray(p) ? p : [p, p]; }));
    if (h.table) return { table: h.props ? table(objs, colsOf(h.props, objs), true) : t.table ? table(objs, viewCols(t.table), h.fit) : table(objs, colsOf(shownProps(o), objs), true) };
    if (t.custom) return { text: t.custom(objs) };
    if (t.table) return { table: table(objs, viewCols(t.table), false) };
    if (t.list) return asList(t.list.map(function (p) { return Array.isArray(p) ? p : [p, p]; }));
    var ps = shownProps(o);
    return ps.length > 4 ? asList(named(ps)) : { table: table(objs, colsOf(ps, objs), true) };
  }
  var block = function (b) { return b.table !== undefined ? '\n' + b.table + '\n\n' : b.list !== undefined ? '\n\n' + b.list + '\n\n' : b.text; };
  /* What a whole statement printed: text as it came, objects laid out a run at a time, and errors first, as the console shows them. */
  function outDefault(items) {
    var blocks = [], run = [], k;
    var flush = function () {
      if (!run.length) return;
      blocks.push(block(layout(run))); run = [];
    };
    for (k = 0; k < items.length; k++) {
      var it = items[k];
      if (it && it._fmt !== undefined) { flush(); blocks.push(it._fmt); continue; }
      if (isObj(it)) { if (run.length && (run[0]._t !== it._t)) flush(); run.push(it); continue; }
      flush();
      if (it && it._host !== undefined) { blocks.push(it._host); continue; }
      if (it && it._d !== undefined) { blocks.push('\n' + longDate(it) + '\n\n'); continue; }
      blocks.push(cell(it));
    }
    flush();
    return blocks.join('\n');
  }
  /* ── running what was typed ── */
  function Scope(parent) { this.vars = {}; this.parent = parent || null; }
  Scope.prototype.get = function (n) { var k = low(n), s = this; while (s) { if (Object.prototype.hasOwnProperty.call(s.vars, k)) return s.vars[k]; s = s.parent; } return undefined; };
  Scope.prototype.set = function (n, v) { this.vars[low(n)] = v; };
  /* An error as Windows PowerShell 5.1 shows one. at and end mark the command in the text typed (or in the script). */
  function psErrText(ctx, at, end, who, msg, cat, fq) {
    var src = ctx.src, before = src.slice(0, at), ln = before.split('\n').length, ls = before.lastIndexOf('\n') + 1, le = src.indexOf('\n', at);
    if (le < 0) le = src.length;
    var col = at - ls + 1, w = Math.max(1, src.slice(at, Math.min(end, le)).replace(/\s+$/, '').length);
    return wrapText((who ? who + ' : ' : '') + msg, WRAP) + '\n' + (ctx.file ? 'At ' + ctx.file + ':' + ln + ' char:' + col : 'At line:' + ln + ' char:' + col) +
      '\n+ ' + src.slice(ls, le) + '\n+ ' + pad('', col - 1) + new Array(w + 1).join('~') + '\n    + CategoryInfo          : ' + cat + '\n    + FullyQualifiedErrorId : ' + fq;
  }
  var CLASS = function (name) { return 'Microsoft.PowerShell.Commands.' + name.replace(/-/g, '') + 'Command'; };
  /* ctx: the PC, the scope, the text being run (src) and the script's path (file), what has been output so far (items) and the errors. */
  function Ctx(pc, scope, src, file) { this.pc = pc; this.scope = scope; this.src = src; this.file = file || null; this.items = []; this.errs = []; this.cur = undefined; }
  Ctx.prototype.child = function (src, file) { var c = new Ctx(this.pc, new Scope(this.scope), src, file); return c; };
  /* A non-terminating error: shown, and the command carries on. */
  Ctx.prototype.error = function (el, msg, cat, fq) { var t = psErrText(this, el.at, el.end, el.who, msg, cat, fq); this.errs.push(t); this.pc.err = t; };
  Ctx.prototype.stop = function (el, msg, cat, fq) { throw new PsErr(psErrText(this, el.at, el.end, el.who, msg, cat, fq)); };

  function ev(e, ctx) {
    var v, a, b;
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'xstr': return e.parts.map(function (p) { return typeof p === 'string' ? p : str(p.k === 'var' ? ev(p, ctx) : one(runStmts(p.body, ctx))); }).join('');
      case 'var': return varGet(e.v, ctx);
      case 'arr': return e.items.map(function (x) { return ev(x, ctx); });
      case 'paren': return one(runPipe(e.p, ctx));
      case 'sub': return one(runStmts(e.body, ctx));
      case 'asub': return runStmts(e.body, ctx);
      case 'sb': return e;
      case 'hash': var h = { _hash: true }; e.pairs.forEach(function (p) { h[low(p[0])] = p[1].k === 'sb' ? p[1] : ev(p[1], ctx); }); return h;
      case 'mem': v = ev(e.o, ctx); a = prop(v, e.name); return a === undefined ? null : a;
      case 'idx': v = ev(e.o, ctx); a = num(ev(e.i, ctx)); if (Array.isArray(v)) { b = v[a < 0 ? v.length + a : a]; return b === undefined ? null : b; } if (typeof v === 'string') return v.charAt(a) || null; return a === 0 ? v : null;
      case 'call': return method(ev(e.o, ctx), e.name, e.args.map(function (x) { return ev(x, ctx); }), e, ctx);
      case 'static': return staticCall(e, ctx);
      case 'cast': v = ev(e.e, ctx); if (e.t === 'int') return Math.round(num(v)); if (e.t === 'double' || e.t === 'decimal' || e.t === 'long') return num(v); if (e.t === 'string') return str(v); if (e.t === 'bool') return truthy(v); return v;
      case 'not': return !truthy(ev(e.e, ctx));
      case 'neg': return -num(ev(e.e, ctx));
      case 'cmp': return compare(e.op, ev(e.l, ctx), ev(e.r, ctx), e.cs);
      case 'bin':
        if (e.op === 'and') return truthy(ev(e.l, ctx)) && truthy(ev(e.r, ctx));
        if (e.op === 'or') return truthy(ev(e.l, ctx)) || truthy(ev(e.r, ctx));
        if (e.op === 'xor') return truthy(ev(e.l, ctx)) !== truthy(ev(e.r, ctx));
        a = ev(e.l, ctx); b = ev(e.r, ctx);
        if (e.op === '+') { if (Array.isArray(a)) return a.concat(b); if (typeof a === 'string') return a + str(b); if (a === null) return b; return num(a) + num(b); }
        if (e.op === '*' && typeof a === 'string') return new Array(Math.max(0, num(b)) + 1).join(a);
        a = num(a); b = num(b);
        if (e.op === '/' && b === 0) throw new PsErr('Attempted to divide by zero.\nAt line:1 char:1\n+ ' + ctx.src.split('\n')[0] + '\n+ ~~~~~~~~~~~~\n    + CategoryInfo          : NotSpecified: (:) [], RuntimeException\n    + FullyQualifiedErrorId : RuntimeException');
        return e.op === '-' ? a - b : e.op === '*' ? a * b : e.op === '/' ? a / b : a % b;
    }
    throw new Error('ps: cannot evaluate ' + e.k);
  }
  function varGet(name, ctx) {
    var k = low(name), pc = ctx.pc, v;
    if (k === 'true') return true; if (k === 'false') return false; if (k === 'null') return null;
    if (k === '_' || k === 'psitem') return ctx.cur === undefined ? null : ctx.cur;
    if (/^env:/.test(k)) { var ev_ = { computername: HOST, username: pc.who(), userprofile: 'C:\\Users\\' + pc.who(), windir: 'C:\\WINDOWS', systemroot: 'C:\\WINDOWS', os: 'Windows_NT', userdomain: HOST, homedrive: 'C:', homepath: '\\Users\\' + pc.who(), temp: 'C:\\Users\\' + pc.who() + '\\AppData\\Local\\Temp' }[k.slice(4)]; return ev_ === undefined ? null : ev_; }
    v = ctx.scope.get(k); if (v !== undefined) return v;
    if (k === 'home') return 'C:\\Users\\' + pc.who();
    if (k === 'pid') return pc.psPid();
    if (k === 'pwd') return pc.here(pc.cwd);
    return null;
  }
  function method(v, name, args, e, ctx) {
    var m = low(name);
    if (typeof v === 'string') {
      if (m === 'toupper') return v.toUpperCase(); if (m === 'tolower') return v.toLowerCase(); if (m === 'trim') return v.trim();
      if (m === 'contains') return v.indexOf(str(args[0])) >= 0; if (m === 'startswith') return v.indexOf(str(args[0])) === 0; if (m === 'endswith') return v.slice(-str(args[0]).length) === str(args[0]);
      if (m === 'replace') return v.split(str(args[0])).join(str(args[1])); if (m === 'split') return v.split(str(args[0]));
    }
    if (m === 'tostring') { if (typeof v === 'number' && args.length && /^n(\d)$/i.test(str(args[0]))) return v.toFixed(+str(args[0]).slice(1)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); return cell(v); }
    throw new PsErr('Method invocation failed because [' + typeName(v) + '] does not contain a method named \'' + name + '\'.\nAt line:1 char:1\n+ ' + ctx.src.split('\n')[0] + '\n+ ~\n    + CategoryInfo          : InvalidOperation: (:) [], RuntimeException\n    + FullyQualifiedErrorId : MethodNotFound');
  }
  var typeName = function (v) { return typeof v === 'string' ? 'System.String' : typeof v === 'number' ? (Number.isInteger(v) ? 'System.Int32' : 'System.Double') : typeof v === 'boolean' ? 'System.Boolean' : Array.isArray(v) ? 'System.Object[]' : isObj(v) ? v._t : 'System.Object'; };
  function staticCall(e, ctx) {
    var args = e.args.map(function (x) { return num(ev(x, ctx)); }), n = low(e.name);
    if (e.t === 'math') {
      if (n === 'round') { var d = args[1] || 0, f = Math.pow(10, d), x = args[0] * f, r = Math.round(x); if (Math.abs(x % 1) === 0.5) r = 2 * Math.round(x / 2); return +(r / f).toFixed(d); }   // .NET rounds a half to the even number
      if (n === 'floor') return Math.floor(args[0]); if (n === 'ceiling') return Math.ceil(args[0]); if (n === 'abs') return Math.abs(args[0]); if (n === 'max') return Math.max(args[0], args[1]); if (n === 'min') return Math.min(args[0], args[1]);
    }
    return MISSING;
  }

  /* Statements: what each outputs goes to ctx.items. Errors that stop a statement are shown, and the next statement still runs. */
  function runStmts(stmts, ctx) {
    var saved = ctx.items, out = []; ctx.items = out;
    try { stmts.forEach(function (s) { runStmt(s, ctx); }); } finally { ctx.items = saved; }
    return out;
  }
  function runStmt(s, ctx) {
    if (s.k === 'set') { var v = one(runPipe(s.val, ctx)); if (/^env:/i.test(s.v)) return; ctx.scope.set(s.v, v); return; }
    if (s.k === 'foreach') { var list = flat(one(runPipe(s.coll, ctx))); list.forEach(function (x) { ctx.scope.set(s.v, x); s.body.forEach(function (b) { runStmt(b, ctx); }); }); return; }
    if (s.k === 'if') {
      for (var j = 0; j < s.arms.length; j++) if (truthy(one(runPipe(s.arms[j].cond, ctx)))) { s.arms[j].body.forEach(function (b) { runStmt(b, ctx); }); return; }
      if (s.els) s.els.forEach(function (b) { runStmt(b, ctx); });
      return;
    }
    var got = runPipe(s.els, ctx);
    if (s.els.redirect) { ctx.pc.psWrite(ctx, s.els, str(ev(s.els.redirect.to, ctx)), got, s.els.redirect.add); return; }
    got.forEach(function (x) { ctx.items.push(x); });
  }
  /* What would have been shown, written to a file instead (> >> and Out-File): the same text, blank lines and all. */
  PC.prototype.psWrite = function (ctx, el, path, items, add) {
    var parts = this.psParts(path), dir = parts && this.node(parts.slice(0, -1)), where = parts ? this.here(parts) : path;
    if (!parts || !dir || !dir.d) { var e = { at: el.at || 0, end: el.end || ctx.src.length, who: 'out-file' }; ctx.error(e, 'Could not find a part of the path \'' + where + '\'.', 'OpenError: (:) [Out-File], DirectoryNotFoundException', 'FileOpenFailure,Microsoft.PowerShell.Commands.OutFileCommand'); return; }
    if (this.guarded(parts) || this.locked(parts)) { var e2 = { at: el.at || 0, end: el.end || ctx.src.length, who: 'out-file' }; ctx.error(e2, 'Access to the path \'' + where + '\' is denied.', 'OpenError: (:) [Out-File], UnauthorizedAccessException', 'FileOpenFailure,Microsoft.PowerShell.Commands.OutFileCommand'); return; }
    var text = outDefault(items.filter(function (x) { return !(x && x._host !== undefined); }));
    this.writeFile(where, text === '' ? '' : text + '\n', add);
  };
  function runPipe(els, ctx) {
    var data = null, k;
    for (k = 0; k < els.length; k++) {
      var el = els[k];
      if (el.k === 'expr') { var v = ev(el.e, ctx); data = v && v.k === 'sb' ? [v] : flat(v); continue; }
      data = runCmd(el, ctx, k === 0 ? null : data, k < els.length - 1);
    }
    return data || [];
  }
  /* A script block run for each object, as Where-Object and ForEach-Object do, with $_ set to it. */
  function each(sb, ctx, x) { var keep = ctx.cur; ctx.cur = x; try { return runStmts(sb.body, ctx); } finally { ctx.cur = keep; } }

  /* ── commands ── */
  var ALIAS = { dir: 'Get-ChildItem', ls: 'Get-ChildItem', gci: 'Get-ChildItem', cd: 'Set-Location', chdir: 'Set-Location', sl: 'Set-Location', pwd: 'Get-Location', gl: 'Get-Location',
    type: 'Get-Content', cat: 'Get-Content', gc: 'Get-Content', echo: 'Write-Output', write: 'Write-Output', cls: 'Clear-Host', clear: 'Clear-Host', gsv: 'Get-Service', sasv: 'Start-Service', spsv: 'Stop-Service',
    gps: 'Get-Process', ps: 'Get-Process', kill: 'Stop-Process', spps: 'Stop-Process', select: 'Select-Object', where: 'Where-Object', '?': 'Where-Object', sort: 'Sort-Object', ft: 'Format-Table', fl: 'Format-List',
    '%': 'ForEach-Object', foreach: 'ForEach-Object', measure: 'Measure-Object', gcm: 'Get-Command', man: 'help', gcim: 'Get-CimInstance', sc: 'Set-Content', ac: 'Add-Content', ndr: 'New-PSDrive', gdr: 'Get-PSDrive', rdr: 'Remove-PSDrive',
    copy: 'Copy-Item', cp: 'Copy-Item', cpi: 'Copy-Item', move: 'Move-Item', mv: 'Move-Item', mi: 'Move-Item', del: 'Remove-Item', erase: 'Remove-Item', rm: 'Remove-Item', rd: 'Remove-Item', rmdir: 'Remove-Item', ri: 'Remove-Item',
    ren: 'Rename-Item', rni: 'Rename-Item', md: 'mkdir', gip: 'Get-NetIPConfiguration', tnc: 'Test-NetConnection', h: 'Get-History', history: 'Get-History' };
  var NATIVE = /^(ipconfig|ping|tracert|nslookup|hostname|whoami|systeminfo|tasklist|taskkill|net|net1|sfc|dism|chkdsk|shutdown|findstr|find|sc\.exe|where\.exe|notepad|taskmgr|control|explorer|eventvwr|msinfo32|mstsc|winver|cleanmgr|ncpa\.cpl|services\.msc|devmgmt\.msc|compmgmt\.msc|lusrmgr\.msc|eventvwr\.msc|getmac|arp|netstat|route|netsh|pathping|robocopy|xcopy|attrib|icacls|gpupdate|gpresult|diskpart|bcdedit|reg|winget|curl|tar|ssh|wsl|certutil|klist|w32tm|quser|fsutil|powercfg)(\.exe)?$/i;
  /* Where each command comes from, for Get-Command: [type, module, version]. */
  var MODS = { m: ['Cmdlet', 'Microsoft.PowerShell.Management', '3.1.0.0'], u: ['Cmdlet', 'Microsoft.PowerShell.Utility', '3.1.0.0'], c: ['Cmdlet', 'Microsoft.PowerShell.Core', '3.0.0.0'], s: ['Cmdlet', 'Microsoft.PowerShell.Security', '3.0.0.0'],
    cim: ['Cmdlet', 'CimCmdlets', '1.0.0.0'], tcp: ['Function', 'NetTCPIP', '1.0.0.0'], ad: ['Function', 'NetAdapter', '2.0.0.0'], dns: ['Cmdlet', 'DnsClient', '1.0.0.0'], dnsf: ['Function', 'DnsClient', '1.0.0.0'], st: ['Function', 'Storage', '2.0.0.0'],
    smb: ['Function', 'SmbShare', '2.0.0.0'], pr: ['Function', 'PrintManagement', '1.1'] };
  var SYN = {
    'Get-Service': 'Gets the services on a local or remote computer.', 'Start-Service': 'Starts one or more stopped services.', 'Stop-Service': 'Stops one or more running services.', 'Restart-Service': 'Stops and then starts one or more services.',
    'Get-Process': 'Gets the processes that are running on the local computer or a remote computer.', 'Stop-Process': 'Stops one or more running processes.', 'Select-Object': 'Selects objects or object properties.',
    'Where-Object': 'Selects objects from a collection based on their property values.', 'Sort-Object': 'Sorts objects by property values.', 'Format-Table': 'Formats the output as a table.',
    'Format-List': 'Formats the output as a list of properties in which each property appears on a new line.', 'Get-Command': 'Gets all commands.', 'Get-Help': 'Displays information about PowerShell commands and concepts.',
    'Test-Connection': 'Sends ICMP echo request packets, or pings, to one or more computers.', 'Get-ComputerInfo': 'Gets a consolidated object of system and operating system properties.',
    'Get-CimInstance': 'Gets the CIM instances of a class from a CIM server.', 'New-PSDrive': 'Creates temporary and persistent drives that are associated with a location in an item data store.',
    'Get-PSDrive': 'Gets drives in the current session.', 'Remove-PSDrive': 'Deletes temporary PowerShell drives and disconnects mapped network drives.', 'Set-ExecutionPolicy': 'Sets the PowerShell execution policies for Windows computers.',
    'Get-ExecutionPolicy': 'Gets the execution policies for the current session.', 'ForEach-Object': 'Performs an operation against each item in a collection of input objects.', 'Measure-Object': 'Calculates the numeric properties of objects, and the characters, words, and lines in string objects, such as files of text.',
    'Write-Host': 'Writes customized output to a host.', 'Write-Output': 'Writes the specified objects to the pipeline.', 'Get-Content': 'Gets the content of the item at the specified location.', 'Set-Content': 'Writes new content or replaces existing content in a file.',
    'Add-Content': 'Adds content to the specified items, such as adding words to a file.'
  };
  /* Parameters as the cmdlet takes them. spec: pos (names, in position order), named (names taking a value), sw (switches), type
     (the .NET type an error names for a parameter). A name may be shortened to any unique beginning, as in PowerShell. */
  function bind(el, spec, ctx) {
    var named = (spec.pos || []).concat(spec.named || []), sws = (spec.sw || []).concat(['Verbose', 'Debug', 'WhatIf']), all = named.concat(sws).concat(['ErrorAction', 'Confirm']), b = { _pos: [] }, k, posAt = 0;
    var find = function (p) { var l = low(p), hit = all.filter(function (x) { return low(x) === l; }); if (!hit.length) hit = all.filter(function (x) { return low(x).indexOf(l) === 0; }); return hit.length === 1 ? hit[0] : hit.length > 1 ? hit : null; };
    for (k = 0; k < el.args.length; k++) {
      var a = el.args[k];
      if (a.p !== undefined) {
        var name = find(a.p);
        if (Array.isArray(name)) ctx.stop(el, 'Parameter cannot be processed because the parameter name \'' + a.p + '\' is ambiguous. Possible matches include: ' + name.map(function (x) { return '-' + x; }).join(' ') + '.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'AmbiguousParameter,' + CLASS(el.who));
        if (!name) ctx.stop(el, 'A parameter cannot be found that matches parameter name \'' + a.p + '\'.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'NamedParameterNotFound,' + CLASS(el.who));
        if (sws.indexOf(name) >= 0 || name === 'Confirm') { b[name] = a.colon ? truthy(ev(a.v, ctx)) : true; continue; }
        if (a.colon) { b[name] = ev(a.v, ctx); continue; }
        var nx = el.args[k + 1];
        if (!nx || nx.p !== undefined) ctx.stop(el, 'Missing an argument for parameter \'' + name + '\'. Specify a parameter of type \'' + ((spec.type || {})[name] || 'System.String') + '\' and try again.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'MissingArgument,' + CLASS(el.who));
        b[name] = ev(nx.v, ctx); k++; continue;
      }
      var val = ev(a.v, ctx);
      while (posAt < (spec.pos || []).length && b[spec.pos[posAt]] !== undefined) posAt++;
      if (posAt < (spec.pos || []).length) { b[spec.pos[posAt++]] = val; continue; }
      if (spec.rest) { b._pos.push(val); continue; }
      ctx.stop(el, 'A positional parameter cannot be found that accepts argument \'' + cell(val) + '\'.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'PositionalParameterNotFound,' + CLASS(el.who));
    }
    return b;
  }
  var names = function (v) { return flat(v).map(function (x) { return cell(x); }); };

  /* One command of a pipeline: a cmdlet, an alias, a script (.\name.ps1), or a program such as ipconfig. */
  function runCmd(el, ctx, input, piped) {
    var pc = ctx.pc, raw = el.name, l = low(raw), name = ALIAS[l] || raw, c = CMDLETS[low(name)];
    el.who = c ? c.name : raw;
    if (/\.ps1$/i.test(raw)) return pc.script(el, ctx, raw);
    if (c) { pc.key(c.name); if (c.run === 'missing') return [MISSING]; return c.run(el, ctx, input || [], piped) || []; }
    if (l === 'cmd' || l === 'cmd.exe') { pc.key('cmd'); pc.shells.push({ sh: 'cmd', cwd: pc.cwd.slice() }); return CMDBANNER.split('\n'); }
    if (l === 'powershell' || l === 'powershell.exe') { pc.key('powershell'); pc.psStart(); return PSBANNER.replace(/\n$/, '').split('\n').concat(['']); }
    if (l === 'exit') { pc.psExit(); return []; }
    if (NATIVE.test(raw)) return native(el, ctx, input);
    if (/^\.?\\|^\.\//.test(raw) || /^[A-Za-z]:\\/.test(raw)) {
      var f = pc.node(pc.parts(raw.replace(/^\.\//, '.\\')) || []);
      if (f && !f.d && /\.(bat|cmd)$/i.test(raw)) return [MISSING];
    }
    var there = !/[\\\/]/.test(raw) && pc.node(pc.cwd.concat([raw.replace(/\.ps1$/i, '') + '.ps1']));
    throw new PsErr(psErrText(ctx, el.at, el.at + raw.length, raw, 'The term \'' + raw + '\' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', 'ObjectNotFound: (' + raw + ':String) [], CommandNotFoundException', 'CommandNotFoundException'));
  }
  /* A program run from PowerShell: it gets its words as typed (variables filled in), and what it prints comes back as lines of text. */
  function native(el, ctx, input) {
    var pc = ctx.pc, words = [el.name.replace(/\.exe$/i, '')];
    el.args.forEach(function (a) { if (a.p !== undefined) { words.push('-' + a.p + (a.colon ? ':' + str(ev(a.v, ctx)) : '')); return; } flat(ev(a.v, ctx)).forEach(function (v) { var s = cell(v); words.push(/\s/.test(s) || s === '' ? '"' + s + '"' : s); }); });
    var line = words.join(' '), out;
    if (input && input.length && /^(find|findstr)$/i.test(words[0])) out = pc.filter(line, input.map(function (x) { return typeof x === 'string' ? x : cell(x); }).join('\n'));
    else out = pc.cmd(line);
    if (pc.pending) { ctx.ask = true; return [out]; }
    if (out === '' || out === undefined) return [];
    return String(out).split('\n');
  }

  /* ── what the objects look like ──
     TYPES[type]: table (the type's own columns), list (its own list), props (what Out-Default shows when it has no view), custom (its own layout). */
  var N2 = function (v) { return v === null || v === undefined ? '' : v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var K = function (v) { return Math.round(v / 1024); };
  var bytesText = function (b) { var u = ['B', 'KB', 'MB', 'GB', 'TB'], k = 0; while (b >= 1024 && k < u.length - 1) { b /= 1024; k++; } return (Math.round(b * 100) / 100) + ' ' + u[k]; };
  var TYPES = {
    'System.ServiceProcess.ServiceController': { table: [['Status', 8, '', 'Status'], ['Name', 18, '', 'Name'], ['DisplayName', 38, '', 'DisplayName']],
      list: ['Name', 'DisplayName', 'Status', 'DependentServices', 'ServicesDependedOn', 'CanPauseAndContinue', 'CanShutdown', 'CanStop', 'ServiceType'] },
    'System.Diagnostics.Process': { table: [['Handles', 7, 'R', 'Handles'], ['NPM(K)', 7, 'R', function (o) { return String(K(o.p.NPM)); }], ['PM(K)', 8, 'R', function (o) { return String(K(o.p.PM)); }],
      ['WS(K)', 10, 'R', function (o) { return String(K(o.p.WS)); }], ['CPU(s)', 10, 'R', function (o) { return N2(o.p.CPU); }], ['Id', 6, 'R', 'Id'], ['SI', 3, 'R', 'SI'], ['ProcessName', null, '', 'ProcessName']],
      list: ['Id', 'Handles', 'CPU', 'SI', 'Name'] },
    'System.Management.Automation.CmdletInfo': { table: [['CommandType', 15, '', 'CommandType'], ['Name', 50, '', function (o) { return o.p.Shown || o.p.Name; }], ['Version', 10, '', 'Version'], ['Source', null, '', 'Source']] },
    'System.Management.Automation.PSDriveInfo': { table: [['Name', 14, '', 'Name'], ['Used (GB)', 9, 'R', function (o) { return o.p.Used === null ? '' : (o.p.Used / 1073741824).toFixed(2); }],
      ['Free (GB)', 13, 'R', function (o) { return o.p.Free === null ? '' : (o.p.Free / 1073741824).toFixed(2); }], ['Provider', 13, '', 'Provider'], ['Root', null, '', 'Root']] },
    'System.Management.Automation.PathInfo': { table: [['Path', null, '', 'Path']] },
    'Microsoft.PowerShell.Commands.GenericMeasureInfo': { list: ['Count', 'Average', 'Sum', 'Maximum', 'Minimum', 'Property'] },
    'System.Management.ManagementObject#root\\cimv2\\Win32_PingStatus': { table: [['Source', 13, '', 'PSComputerName'], ['Destination', 15, '', 'Address'], ['IPV4Address', 16, '', 'IPV4Address'], ['IPV6Address', 40, '', 'IPV6Address'], ['Bytes', 8, '', 'ReplySize'], ['Time(ms)', 9, '', 'ResponseTime']] },
    'Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_NetAdapter': { table: [['Name', 25, '', 'Name'], ['InterfaceDescription', 39, '', 'InterfaceDescription'], ['ifIndex', 7, 'R', 'ifIndex'], ['Status', 12, '', 'Status'], ['MacAddress', 22, '', 'MacAddress'], ['LinkSpeed', 12, 'R', 'LinkSpeed']] },
    'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Storage/MSFT_Volume': { table: [['DriveLetter', 11, '', 'DriveLetter'], ['FriendlyName', 12, '', 'FileSystemLabel'], ['FileSystemType', 14, '', 'FileSystemType'], ['DriveType', 9, '', 'DriveType'],
      ['HealthStatus', 12, '', 'HealthStatus'], ['OperationalStatus', 17, '', 'OperationalStatus'], ['SizeRemaining', 13, 'R', function (o) { return bytesText(o.p.SizeRemaining); }], ['Size', 9, 'R', function (o) { return bytesText(o.p.Size); }]] },
    'Microsoft.DnsClient.Commands.DnsRecord_A': { table: [['Name', 46, '', 'Name'], ['Type', 6, '', 'Type'], ['TTL', 5, '', 'TTL'], ['Section', 10, '', 'Section'], ['IPAddress', null, '', 'IPAddress']] },
    'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/SMB/MSFT_SmbMapping': { table: [['Status', 6, '', 'Status'], ['Local Path', 10, '', 'LocalPath'], ['Remote Path', null, '', 'RemotePath']] },
    'Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_Printer': { table: [['Name', 30, '', 'Name'], ['ComputerName', 15, '', 'ComputerName'], ['Type', 12, '', 'Type'], ['DriverName', 25, '', 'DriverName'], ['PortName', 15, '', 'PortName'], ['Shared', 8, '', 'Shared'], ['Published', 10, '', 'Published'], ['DeviceType', null, '', 'DeviceType']] },
    'Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_PrintJob': { table: [['Id', 5, '', 'Id'], ['ComputerName', 15, '', 'ComputerName'], ['PrinterName', 15, '', 'PrinterName'], ['DocumentName', 20, '', 'DocumentName'], ['SubmittedTime', 20, '', 'SubmittedTime'], ['JobStatus', null, '', 'JobStatus']] },
    'NetIPConfiguration': { custom: function (objs) { return '\n' + objs.map(function (o) { return list(o, o.p.lines); }).join('\n\n') + '\n\n'; } },
    'TestNetConnectionResult': { custom: function (objs) { return '\n' + objs.map(function (o) { return list(o, o.p.lines); }).join('\n\n') + '\n\n'; } },
    'Microsoft.PowerShell.ExecutionPolicy': {},
    'System.IO.FileSystemInfo': { custom: function (objs) {
      var groups = [], at = {}; objs.forEach(function (o) { var d = o.p.PSParentPath; if (!at[d]) { at[d] = []; groups.push(d); } at[d].push(o); });
      return groups.map(function (d) { return '\n    Directory: ' + d + '\n\n\n' + table(at[d], viewCols([['Mode', 12, '', 'Mode'], ['LastWriteTime', 20, 'R', function (o) { var m = /^(\S+)\s+(\S+)$/.exec(o.p.Stamp); return lpad(m[1], 10) + '  ' + lpad(m[2], 8); }], ['Length', 14, 'R', function (o) { return o.p.Length === null ? '' : String(o.p.Length); }], ['Name', null, '', 'Name']]), false) + '\n\n'; }).join('');
    } }
  };
  TYPES['Selected.System.ServiceProcess.ServiceController'] = {};
  /* ── the PC's things, as PowerShell's objects ── */
  var SVC_T = 'System.ServiceProcess.ServiceController', PROC_T = 'System.Diagnostics.Process';
  PC.prototype.svcObj = function (v) {
    var x = SVCX[low(v.key)] || ['Win32OwnProcess', 'Manual', [], []], can = v.on && !v.fixed && !v.guarded;
    return obj(SVC_T, { Name: v.key, RequiredServices: x[2], CanPauseAndContinue: false, CanShutdown: can, CanStop: can, DisplayName: v.disp, DependentServices: x[3], MachineName: '.', ServiceName: v.key,
      ServicesDependedOn: x[2], ServiceHandle: null, Status: v.on ? en('Running', 4) : en('Stopped', 1), ServiceType: x[0], StartType: en(x[1], { Automatic: 2, Manual: 3, Disabled: 4 }[x[1]]), Site: null, Container: null });
  };
  PC.prototype.procObj = function (p) {
    var pn = p.n === 'System Idle Process' ? 'Idle' : p.n.replace(/\.exe$/i, ''), seed = p.pid || 1, hidden = p.prot && !this.admin;
    var o = obj(PROC_T, { Handles: p.pid === 0 ? 0 : 140 + (seed * 37) % 1380, Name: pn, NPM: p.pid === 0 ? 0 : (6 + (seed * 13) % 58) * 1024, PM: Math.round(p.mem * (p.pid === 0 ? 7.5 : 0.74)) * 1024, WS: p.mem * 1024,
      CPU: hidden ? null : p.hung ? 412.53 : p.pid === 10412 ? 0.05 : ((seed * 7919) % 90000) / 100 + (p.pid === 0 ? 182000 : 0), Id: p.pid, SI: p.s === 'Services' ? 0 : 1, SessionId: p.s === 'Services' ? 0 : 1, ProcessName: pn,
      Responding: !p.hung, MainWindowTitle: p.win ? ({ 'EXCEL.EXE': 'Budget.xlsx - Excel', 'OUTLOOK.EXE': 'Inbox - sam@office.example - Outlook', 'msedge.exe': 'New tab - Microsoft Edge', 'notepad.exe': 'Untitled - Notepad' }[p.n] || pn) : '' });
    o.str = 'System.Diagnostics.Process (' + pn + ')'; o.pr = p; return o;
  };
  PC.prototype.psPid = function () { var p = this.procs.filter(function (x) { return x.n === 'powershell.exe'; }).pop(); return p ? p.pid : 0; };
  PC.prototype.psStart = function () {
    this.shells.push({ sh: 'ps', cwd: this.cwd.slice(), scope: new Scope() });
    this.procs.push({ n: 'powershell.exe', pid: 9132 + 24 * (this.shells.length - 1), s: 'Console', mem: 81236, win: false, hung: false, user: false, term: true, boot: false, mine: true });
  };
  PC.prototype.psExit = function () {
    var top = this.shells[this.shells.length - 1];
    if (this.shells.length === 1) { this.closed = true; return; }
    this.shells.pop(); if (top.cwd) this.cwd = top.cwd;
    if (top.sh === 'ps') { var pid = 9132 + 24 * this.shells.length; this.procs = this.procs.filter(function (p) { return !(p.n === 'powershell.exe' && p.pid === pid); }); }
  };
  var IFIDX = 12, NICNAME = 'Ethernet';
  PC.prototype.ipCfg = function () {
    var n = this.net, me = this.myIp(), L = [['InterfaceAlias', 'InterfaceAlias'], ['InterfaceIndex', 'InterfaceIndex'], ['InterfaceDescription', 'InterfaceDescription']], p = { InterfaceAlias: NICNAME, InterfaceIndex: IFIDX, InterfaceDescription: NIC };
    if (!n.cable) { L.push(['NetAdapter.Status', 'Status']); p.Status = 'Disconnected'; }
    else {
      var dhcp = n.mode === 'dhcp';
      p.Profile = dhcp ? SUFFIX : 'Unidentified network'; p.IPv4Address = me || ''; p.IPv6DefaultGateway = ''; p.IPv4DefaultGateway = dhcp ? '192.168.1.1' : ''; p.DNSServer = dhcp ? '192.168.1.1' : 'fec0:0:0:ffff::1\nfec0:0:0:ffff::2\nfec0:0:0:ffff::3';
      L.push(['NetProfile.Name', 'Profile'], ['IPv4Address', 'IPv4Address'], ['IPv6DefaultGateway', 'IPv6DefaultGateway'], ['IPv4DefaultGateway', 'IPv4DefaultGateway'], ['DNSServer', 'DNSServer']);
    }
    p.lines = L; var o = obj('NetIPConfiguration', p); o.str = 'NetIPConfiguration'; return o;
  };
  PC.prototype.adapterObj = function () {
    var st = !this.nic ? 'Disabled' : !this.net.cable ? 'Disconnected' : 'Up';
    return obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_NetAdapter', { Name: NICNAME, InterfaceDescription: NIC, ifIndex: IFIDX, Status: st, MacAddress: MAC, LinkSpeed: st === 'Up' ? '1 Gbps' : '0 bps', MediaConnectionState: st === 'Up' ? 'Connected' : 'Disconnected', AdminStatus: this.nic ? 'Up' : 'Down' });
  };
  var JOBS = { '2': ['Quarterly report.pdf', 'Error, Printing', '09/12/2026 08:41:12', 12], '3': ['Team rota.xlsx', 'Normal', '09/12/2026 08:44:03', 2] };
  PC.prototype.jobs = function () {
    var q = this.node(['C:', 'Windows', 'System32', 'spool', 'PRINTERS']), out = [];
    keys(q ? q.k : {}).forEach(function (k) { var m = /^0*(\d+)\.spl$/.exec(k); if (m) out.push(m[1]); });
    return out.sort(function (a, b) { return a - b; }).map(function (id) { var j = JOBS[id] || ['Document', 'Normal', TODAY + ' 08:50:00', 1];
      return obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_PrintJob', { Id: +id, ComputerName: '', PrinterName: 'Office printer', DocumentName: j[0], SubmittedTime: dt(j[2]), JobStatus: j[1], UserName: 'Sam', TotalPages: j[3] }); });
  };
  PC.prototype.printers = function () {
    var n = this.jobs().length, T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_Printer';
    return [obj(T, { Name: 'Office printer', ComputerName: '', Type: 'Local', DriverName: 'Microsoft IPP Class Driver', PortName: '192.168.1.50', Shared: false, Published: false, DeviceType: 'Print', PrinterStatus: this.stuck && n ? 'Error' : 'Normal', JobCount: n }),
      obj(T, { Name: 'Microsoft Print to PDF', ComputerName: '', Type: 'Local', DriverName: 'Microsoft Print To PDF', PortName: 'PORTPROMPT:', Shared: false, Published: false, DeviceType: 'Print', PrinterStatus: 'Normal', JobCount: 0 })];
  };
  PC.prototype.policyNow = function () { return this.policy.CurrentUser !== 'Undefined' ? this.policy.CurrentUser : this.policy.LocalMachine !== 'Undefined' ? this.policy.LocalMachine : 'Restricted'; };
  PC.prototype.driveObj = function (name, root, prov) {
    var c = name === 'C', share = !c && /^\\\\/.test(root || '');
    var o = obj('System.Management.Automation.PSDriveInfo', { Name: name, Used: c ? TOTAL - this.freeBytes() : share ? SHARE_VOL.total - SHARE_VOL.free : null, Free: c ? this.freeBytes() : share ? SHARE_VOL.free : null, Provider: prov || 'FileSystem', Root: root });
    o.str = name; return o;
  };
  /* A file or folder as Get-ChildItem shows it. */
  PC.prototype.itemObj = function (f, dirParts) {
    var ro = f.d && dirParts.length === 3 && low(dirParts[1]) === 'users' && /^(desktop|documents|downloads|music|pictures|videos)$/i.test(f.n);
    var mode = (f.d ? 'd' : '-') + (f.d ? '-' : 'a') + (ro ? 'r' : '-') + (f.h ? 'h' : '-') + (f.s ? 's' : '-') + '-';
    var o = obj('System.IO.FileSystemInfo', { Mode: mode, Stamp: f.t.replace(/\s+/, ' '), LastWriteTime: dt(f.t.replace(/\s+/, ' ') + ':00'), Length: f.d ? null : f.size, Name: f.n, PSParentPath: this.here(dirParts).replace(/^(\\\\[^\\]+\\[^\\]+)\\$/, '$1'), FullName: this.here(dirParts.concat([f.n])) });
    o.str = f.n; return o;
  };
  /* A question with choices, as PowerShell asks before a change: the next line is the answer, Enter alone takes the default, and an
     answer that isn't one of the choices gets the choices again. yes() makes the change, and returns anything it has to say. */
  var CHOICES = '[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "';
  var choose = function (pc, dflt, yes) {
    var again = function (ans) {
      var a = low(ans.trim()) || dflt;
      if (/^(y|yes|a|yes to all)$/.test(a)) return yes() || '';
      if (/^(n|no|l|no to all|s|suspend)$/.test(a)) return '';
      pc.pending = again; return CHOICES + dflt.toUpperCase() + '"): ';
    };
    again.blank = true; pc.pending = again;
    return CHOICES + dflt.toUpperCase() + '"): ';
  };
  /* ── the cmdlets ── */
  var CMDLETS = {};
  var def = function (name, mod, spec, run) { CMDLETS[low(name)] = { name: name, mod: mod, spec: spec, run: run }; };
  var ok = function (el) { return el; };
  var svcErr = function (ctx, el, v, verb) {
    var word = verb === 'start' ? 'started' : 'stopped';
    ctx.error(el, 'Service \'' + v.disp + ' (' + v.key + ')\' cannot be ' + word + ' due to the following error: Cannot open ' + v.key + ' service on computer \'.\'.', (verb === 'start' ? 'OpenError' : 'CloseError') + ': (System.ServiceProcess.ServiceController:ServiceController) [' + el.who + '], ServiceCommandException', 'CouldNot' + (verb === 'start' ? 'Start' : 'Stop') + 'Service,' + CLASS(el.who));
  };
  /* Services named in the command, or handed down the pipe. */
  var svcTargets = function (el, ctx, b, input) {
    var pc = ctx.pc, out = [];
    input.forEach(function (x) { var v = isObj(x) && x._t === SVC_T ? pc.svc[low(x.p.Name)] : typeof x === 'string' ? pc.findSvc(x) : null; if (v) out.push(v); });
    names(b.Name).concat(names(b.DisplayName)).forEach(function (n) {
      var hits = keys(pc.svc).map(function (k) { return pc.svc[k]; }).filter(function (v) { return wildRe(n).test(v.key) || wildRe(n).test(v.disp); });
      if (!hits.length && !/[*?]/.test(n)) ctx.error(el, 'Cannot find any service with service name \'' + n + '\'.', 'ObjectNotFound: (' + n + ':String) [' + el.who + '], ServiceCommandException', 'NoServiceFoundForGivenName,' + CLASS(el.who));
      out = out.concat(hits);
    });
    return out;
  };
  var sortSvcs = function (list) { return list.slice().sort(function (a, b) { return low(a.key) < low(b.key) ? -1 : low(a.key) > low(b.key) ? 1 : 0; }); };
  def('Get-Service', 'm', { pos: ['Name'], named: ['DisplayName', 'ComputerName', 'Include', 'Exclude', 'InputObject'], sw: ['DependentServices', 'RequiredServices'], type: { Name: 'System.String[]' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, list;
    if (b.Name === undefined && b.DisplayName === undefined) list = sortSvcs(keys(pc.svc).map(function (k) { return pc.svc[k]; }));
    else { var seen = []; list = svcTargets(el, ctx, b, []).filter(function (v) { if (seen.indexOf(v) >= 0) return false; seen.push(v); return true; }); if (names(b.Name).some(function (n) { return /[*?]/.test(n); })) list = sortSvcs(list); }
    return list.map(function (v) { return pc.svcObj(v); });
  });
  var svcChange = function (verb) {
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
      svcTargets(el, ctx, b, input).forEach(function (v) {
        if (verb !== 'start' && !v.on && verb === 'stop') { if (b.PassThru) out.push(pc.svcObj(v)); return; }
        if (!pc.admin) return svcErr(ctx, el, v, verb === 'start' ? 'start' : 'stop');
        if (verb !== 'start' && v.on && (v.fixed || v.guarded)) return ctx.error(el, 'Service \'' + v.disp + ' (' + v.key + ')\' cannot be stopped due to the following error: Cannot ' + (v.guarded ? 'open' : 'stop') + ' ' + v.key + ' service on computer \'.\'.', 'CloseError: (System.ServiceProcess.ServiceController:ServiceController) [' + el.who + '], ServiceCommandException', 'CouldNotStopService,' + CLASS(el.who));
        if (verb !== 'start' && v.on) pc.svcStop(v);
        if (verb !== 'stop' && !v.on) pc.svcStart(v);
        if (b.PassThru) out.push(pc.svcObj(v));
      });
      return out;
    };
  };
  var SVCSPEC = { pos: ['Name'], named: ['DisplayName', 'Include', 'Exclude', 'InputObject'], sw: ['Force', 'PassThru', 'NoWait'], type: { Name: 'System.String[]' } };
  def('Start-Service', 'm', SVCSPEC, svcChange('start'));
  def('Stop-Service', 'm', SVCSPEC, svcChange('stop'));
  def('Restart-Service', 'm', SVCSPEC, svcChange('restart'));
  ['New-Service', 'Resume-Service', 'Set-Service', 'Suspend-Service', 'Debug-Process', 'Start-Process', 'Wait-Process'].forEach(function (n) { def(n, 'm', {}, 'missing'); });
  /* A service started or stopped from PowerShell: the same as net start and net stop, with the program that runs it started or ended. */
  PC.prototype.svcStart = function (v) {
    v.on = true;
    if (v.proc && !this.procs.some(function (p) { return p.n === v.proc; })) { this.procs.push(proc([v.proc, 10412, 'S', 15872, 'bg'])); this.procs.sort(function (a, b) { return a.pid - b.pid; }); }
    if (v.key === 'Spooler') this.stuck = this.queue() > 0 && this.stuck;
  };
  PC.prototype.svcStop = function (v) { v.on = false; if (v.proc) this.procs = this.procs.filter(function (p) { return p.n !== v.proc; }); };
  def('Restart-Computer', 'm', { pos: ['ComputerName'], named: ['Delay', 'For', 'Timeout'], sw: ['Force', 'Wait'] }, function (el, ctx) { bind(el, this.spec, ctx); return [ctx.pc.restart()]; });
  def('Stop-Computer', 'm', { pos: ['ComputerName'], named: [], sw: ['Force'] }, function (el, ctx) { bind(el, this.spec, ctx); return [ctx.pc.switchOff()]; });
  var procSort = function (a, b) { return low(a.p.ProcessName) < low(b.p.ProcessName) ? -1 : low(a.p.ProcessName) > low(b.p.ProcessName) ? 1 : a.p.Id - b.p.Id; };
  def('Get-Process', 'm', { pos: ['Name'], named: ['Id', 'ComputerName', 'InputObject'], sw: ['Module', 'FileVersionInfo', 'IncludeUserName'], type: { Name: 'System.String[]', Id: 'System.Int32[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, all = pc.procs.map(function (p) { return pc.procObj(p); }).sort(procSort), out = [];
    if (b.Id !== undefined) { flat(b.Id).forEach(function (id) { var h = all.filter(function (o) { return o.p.Id === num(id); }); if (!h.length) ctx.error(el, 'Cannot find a process with the process identifier ' + cell(id) + '.', 'ObjectNotFound: (' + cell(id) + ':Int32) [Get-Process], ProcessCommandException', 'NoProcessFoundForGivenId,' + CLASS('Get-Process')); out = out.concat(h); }); return out; }
    if (b.Name === undefined) return all;
    names(b.Name).forEach(function (n) { var h = all.filter(function (o) { return wildRe(n).test(o.p.ProcessName); }); if (!h.length && !/[*?]/.test(n)) ctx.error(el, 'Cannot find a process with the name "' + n + '". Verify the process name and call the cmdlet again.', 'ObjectNotFound: (' + n + ':String) [Get-Process], ProcessCommandException', 'NoProcessFoundForGivenName,' + CLASS('Get-Process')); out = out.concat(h); });
    return out;
  });
  def('Stop-Process', 'm', { pos: ['Id'], named: ['Name', 'InputObject'], sw: ['Force', 'PassThru'], type: { Id: 'System.Int32[]', Name: 'System.String[]' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, targets = [], out = [];
    if (b.Id !== undefined && flat(b.Id).some(function (x) { return isNaN(num(x)); })) { var bad = flat(b.Id).filter(function (x) { return isNaN(num(x)); })[0]; ctx.stop(el, 'Cannot bind parameter \'Id\'. Cannot convert value "' + cell(bad) + '" to type "System.Int32". Error: "Input string was not in a correct format."', 'InvalidArgument: (:) [Stop-Process], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Stop-Process')); }
    input.forEach(function (x) { if (isObj(x) && x.pr) targets.push(x.pr); });
    flat(b.Id).forEach(function (id) { var p = pc.procs.filter(function (x) { return x.pid === num(id); })[0]; if (!p) ctx.error(el, 'Cannot find a process with the process identifier ' + cell(id) + '.', 'ObjectNotFound: (' + cell(id) + ':Int32) [Stop-Process], ProcessCommandException', 'NoProcessFoundForGivenId,' + CLASS('Stop-Process')); else targets.push(p); });
    names(b.Name).forEach(function (n) { var h = pc.procs.filter(function (x) { return wildRe(n).test(pc.procObj(x).p.ProcessName); }); if (!h.length && !/[*?]/.test(n)) ctx.error(el, 'Cannot find a process with the name "' + n + '". Verify the process name and call the cmdlet again.', 'ObjectNotFound: (' + n + ':String) [Stop-Process], ProcessCommandException', 'NoProcessFoundForGivenName,' + CLASS('Stop-Process')); targets = targets.concat(h); });
    var ask = [];
    targets.forEach(function (p) {
      var o = pc.procObj(p);
      if (p.prot || (p.s === 'Services' && !pc.admin)) return ctx.error(el, 'Cannot stop process "' + o.p.ProcessName + ' (' + p.pid + ')" because of the following error: Access is denied', 'CloseError: (System.Diagnostics.Process (' + o.p.ProcessName + '):Process) [Stop-Process], ProcessCommandException', 'CouldNotStopProcess,' + CLASS('Stop-Process'));
      if (p.s === 'Services' && !b.Force) { ask.push(p); return; }
      pc.kill(p); if (b.PassThru) out.push(o);
    });
    if (ask.length) {
      var p0 = ask[0], o0 = pc.procObj(p0);
      ctx.ask = true;
      out.push('\nConfirm\nAre you sure you want to perform this action?\nPerforming the operation "Stop-Process" on target "' + o0.p.ProcessName + ' (' + p0.pid + ')".\n' + choose(pc, 'y', function () { ask.forEach(function (p) { pc.kill(p); }); }));
    }
    return out;
  });
  /* Select-Object, Where-Object, Sort-Object, ForEach-Object, Measure-Object */
  var calc = function (h) { var label = h.name || h.n || h.label || h.l, e = h.expression || h.e; return { label: cell(label), get: function (o, ctx) { return e && e.k === 'sb' ? one(each(e, ctx, o)) : prop(o, cell(e)); } }; };
  var propList = function (v, ctx, sample) {
    var out = [];
    flat(v).forEach(function (x) {
      if (x && x._hash) { var c = calc(x); out.push({ label: c.label, get: function (o) { return c.get(o, ctx); } }); return; }
      if (x && x.k === 'sb') { out.push({ label: x.src.trim(), get: function (o) { return one(each(x, ctx, o)); } }); return; }
      var n = cell(x);
      if (/[*?]/.test(n) && sample && isObj(sample)) { keys(sample.p).filter(function (k) { return wildRe(n).test(k); }).forEach(function (k) { out.push(k); }); return; }
      out.push(n);
    });
    return out;
  };
  def('Select-Object', 'u', { pos: ['Property'], named: ['First', 'Last', 'Skip', 'ExpandProperty', 'ExcludeProperty', 'InputObject', 'Index'], sw: ['Unique'], type: { First: 'System.Int32', Last: 'System.Int32' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), list = input.slice();
    if (b.Skip !== undefined) list = list.slice(num(b.Skip));
    if (b.First !== undefined) list = list.slice(0, num(b.First));
    if (b.Last !== undefined) list = list.slice(Math.max(0, list.length - num(b.Last)));
    if (b.Unique) { var seen = []; list = list.filter(function (x) { var k = isObj(x) ? JSON.stringify(x.p) : cell(x); if (seen.indexOf(k) >= 0) return false; seen.push(k); return true; }); }
    if (b.ExpandProperty !== undefined) { var en_ = cell(b.ExpandProperty), out = []; list.forEach(function (o) { var v = prop(o, en_); if (v === undefined) ctx.error(el, 'Property "' + en_ + '" cannot be found.', 'InvalidArgument: (' + cell(o) + ':PSObject) [Select-Object], PSArgumentException', 'ExpandPropertyNotFound,' + CLASS('Select-Object')); else out = out.concat(flat(v)); }); return out; }
    if (b.Property === undefined) return list;
    var props = propList(b.Property, ctx, list[0]);
    return list.map(function (o) {
      var p = {}; props.forEach(function (x) { if (typeof x === 'object') p[x.label] = x.get(o); else { var v = prop(o, x); p[propName(o, x)] = v === undefined ? null : v; } });
      var r = obj(isObj(o) ? 'Selected.' + o._t : 'Selected.System.Object', p); r.pr = o.pr; return r;
    });
  });
  def('Where-Object', 'c', { pos: ['Property', 'Value'], named: ['FilterScript', 'InputObject'], sw: [], rest: true }, function (el, ctx, input) {
    var a0 = el.args[0];
    if (a0 && a0.v && a0.v.k === 'sb' && el.args.length === 1) return input.filter(function (x) { return truthy(one(each(a0.v, ctx, x))); });
    var opArg = el.args.filter(function (a) { return a.p !== undefined && /^(c|i)?(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin)$/i.test(a.p); })[0];
    var pArg = el.args.filter(function (a) { return a.p !== undefined && /^prop/i.test(a.p); })[0], pi = pArg ? el.args.indexOf(pArg) + 1 : -1;
    var vals = el.args.filter(function (a, j) { return a.p === undefined && j !== pi; }), propArg = pArg ? (pArg.colon ? pArg : el.args[pi]) : vals[0];
    if (!propArg) ctx.stop(el, 'The specified operator requires both the -Property and -Value parameters. Supply both parameters and retry.', 'InvalidArgument: (:) [Where-Object], PSArgumentException', 'ValueNotSpecifiedForWhereObject,' + CLASS('Where-Object'));
    var pn = cell(ev(propArg.v, ctx)), value;
    if (opArg) { var vi = el.args.indexOf(opArg) + 1, va = opArg.colon ? opArg.v : el.args[vi] && el.args[vi].p === undefined ? el.args[vi].v : vals[1] && vals[1].v; value = va ? ev(va, ctx) : true; }
    var op = opArg ? low(opArg.p).replace(/^[ci](?=eq|ne|gt|ge|lt|le|like|notlike|match|notmatch)/, '') : null;
    return input.filter(function (x) { var v = prop(x, pn); if (v === undefined) v = null; return op ? truthy(compare(op, v, value, /^c/i.test(opArg.p))) : truthy(v); });
  });
  def('Sort-Object', 'u', { pos: ['Property'], named: ['InputObject'], sw: ['Descending', 'Unique', 'CaseSensitive'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), props = b.Property === undefined ? [null] : propList(b.Property, ctx, input[0]);
    var keyOf = function (o, p) { return p === null ? o : typeof p === 'object' ? p.get(o) : prop(o, p); };
    var list = input.map(function (o, i) { return { o: o, i: i }; });
    list.sort(function (x, y) { for (var j = 0; j < props.length; j++) { var c = sortKey(keyOf(x.o, props[j]), keyOf(y.o, props[j])); if (c) return b.Descending ? -c : c; } return x.i - y.i; });
    return list.map(function (x) { return x.o; });
  });
  def('ForEach-Object', 'c', { pos: ['Process'], named: ['MemberName', 'Begin', 'End', 'InputObject'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), out = [];
    if (b.Process && b.Process.k === 'sb') { input.forEach(function (x) { out = out.concat(each(b.Process, ctx, x)); }); return out; }
    var m = cell(b.Process === undefined ? b.MemberName : b.Process); input.forEach(function (x) { var v = prop(x, m); if (v !== undefined) out = out.concat(flat(v)); }); return out;
  });
  def('Measure-Object', 'u', { pos: ['Property'], named: ['InputObject'], sw: ['Sum', 'Average', 'Maximum', 'Minimum', 'Line', 'Word', 'Character'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pn = b.Property === undefined ? null : cell(b.Property), vals = input.map(function (o) { return pn ? prop(o, pn) : o; }).filter(function (v) { return v !== undefined && v !== null; });
    var nums = vals.map(num), sum = nums.reduce(function (a, x) { return a + x; }, 0);
    var o = obj('Microsoft.PowerShell.Commands.GenericMeasureInfo', { Count: vals.length, Average: b.Average ? (vals.length ? sum / vals.length : null) : null, Sum: b.Sum ? sum : null, Maximum: b.Maximum ? Math.max.apply(null, nums) : null, Minimum: b.Minimum ? Math.min.apply(null, nums) : null, Property: pn || null });
    o.str = 'Microsoft.PowerShell.Commands.GenericMeasureInfo'; return [o];
  });
  /* Format-Table and Format-List lay the objects out there and then: what comes out is text to show, and nothing can be sorted or chosen after it. */
  var formatCmd = function (kind) {
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), blocks = [], run = [], out = [];
      var props = b.Property === undefined ? null : propList(b.Property, ctx, input.filter(isObj)[0]);
      var all = props && props.length === 1 && props[0] === '*';
      if (all) props = null;
      var cols = props && props.map(function (p) { return typeof p === 'object' ? p : p; });
      var flush = function () { if (!run.length) return; blocks.push(block(layout(run, { table: kind === 'table', list: kind === 'list', props: cols, all: all, fit: !!b.AutoSize }))); run = []; };
      input.forEach(function (x) { if (isObj(x)) { if (run.length && run[0]._t !== x._t) flush(); run.push(x); } else { flush(); blocks.push(cell(x)); } });
      flush();
      if (blocks.length) out.push({ _fmt: blocks.join('\n') });
      return out;
    };
  };
  def('Format-Table', 'u', { pos: ['Property'], named: ['GroupBy', 'View', 'InputObject'], sw: ['AutoSize', 'Wrap', 'HideTableHeaders'] }, formatCmd('table'));
  def('Format-List', 'u', { pos: ['Property'], named: ['GroupBy', 'View', 'InputObject'], sw: [] }, formatCmd('list'));
  def('Write-Host', 'u', { pos: [], named: ['ForegroundColor', 'BackgroundColor', 'Separator', 'Object'], sw: ['NoNewline'], rest: true }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), parts = b._pos.concat(b.Object === undefined ? [] : [b.Object]);
    return [{ _host: parts.map(function (v) { return Array.isArray(v) ? v.map(cell).join(' ') : cell(v); }).join(' ') }];
  });
  def('Write-Output', 'u', { pos: [], named: ['InputObject'], sw: ['NoEnumerate'], rest: true }, function (el, ctx) { var b = bind(el, this.spec, ctx), out = []; b._pos.concat(b.InputObject === undefined ? [] : [b.InputObject]).forEach(function (v) { out = out.concat(flat(v)); }); return out; });
  def('Clear-Host', 'c', {}, function (el, ctx) { ctx.pc.cleared = true; return []; });
  def('Get-History', 'u', {}, 'missing'); def('Get-Member', 'u', {}, 'missing'); def('Get-Date', 'u', {}, 'missing'); def('Export-Csv', 'u', {}, 'missing'); def('Group-Object', 'u', {}, 'missing');
  def('Out-File', 'u', { pos: ['FilePath'], named: ['Encoding', 'Width', 'InputObject'], sw: ['Append', 'NoClobber', 'Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx); if (b.FilePath === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: FilePath.', 'InvalidArgument: (:) [Out-File], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Out-File'));
    ctx.pc.psWrite(ctx, el, cell(b.FilePath), input, !!b.Append); return [];
  });
  /* Get-Command and Get-Help */
  def('Get-Command', 'c', { pos: ['Name'], named: ['Verb', 'Noun', 'Module', 'CommandType'], sw: ['All'], type: { Name: 'System.String[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), T = 'System.Management.Automation.CmdletInfo', out = [];
    var info = function (c) { var m = MODS[c.mod]; return obj(T, { CommandType: m[0], Name: c.name, Version: m[2], Source: m[1] }); };
    var list = keys(CMDLETS).map(function (k) { return CMDLETS[k]; }).filter(function (c) { return c.mod && c.name.indexOf('-') > 0; });
    if (b.Verb !== undefined) list = list.filter(function (c) { return names(b.Verb).some(function (v) { return wildRe(v).test(c.name.split('-')[0]); }); });
    if (b.Noun !== undefined) list = list.filter(function (c) { return names(b.Noun).some(function (v) { return wildRe(v).test(c.name.split('-').slice(1).join('-')); }); });
    if (b.Name !== undefined) {
      names(b.Name).forEach(function (n) {
        var l = low(n);
        if (ALIAS[l] && !/[*?]/.test(n)) { var t = CMDLETS[low(ALIAS[l])]; out.push(obj(T, { CommandType: 'Alias', Name: n, Shown: l + ' -> ' + (t ? t.name : ALIAS[l]), Version: t ? MODS[t.mod][2] : '', Source: t ? MODS[t.mod][1] : '' })); return; }
        var h = list.filter(function (c) { return wildRe(n).test(c.name); });
        if (!h.length && NATIVE.test(n)) { var exe = l.replace(/\.exe$/, '') + '.exe'; out.push(obj(T, { CommandType: 'Application', Name: exe, Version: '10.0.26100.1', Source: 'C:\\WINDOWS\\system32\\' + exe })); return; }
        if (!h.length && !/[*?]/.test(n)) ctx.error(el, 'The term \'' + n + '\' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', 'ObjectNotFound: (' + n + ':String) [Get-Command], CommandNotFoundException', 'CommandNotFoundException,Microsoft.PowerShell.Commands.GetCommandCommand');
        out = out.concat(h.sort(function (x, y) { return x.name < y.name ? -1 : 1; }).map(info));
      });
      return out;
    }
    out = list.sort(function (x, y) { var a = MODS[x.mod][0], c = MODS[y.mod][0]; return a !== c ? (a < c ? -1 : 1) : x.name < y.name ? -1 : 1; }).map(info);
    if (b.Verb === undefined && b.Noun === undefined) out.push('(The practice PC lists the commands it knows. A real PC lists well over a thousand.)');
    return out;
  });
  var helpRun = function (el, ctx) {
    var b = bind(el, { pos: ['Name'], named: ['Parameter', 'Category'], sw: ['Examples', 'Full', 'Detailed', 'Online', 'ShowWindow'] }, ctx), n = b.Name === undefined ? '' : cell(b.Name), c = CMDLETS[low(ALIAS[low(n)] || n)];
    if (!n) return ['', 'TOPIC', '    Windows PowerShell Help System', '', '(The practice PC shows the start of the help. `Get-Help` and a command’s name show its help, such as `Get-Help Get-Service`.)'];
    if (!c || !SYN[c.name]) return ['(The practice PC doesn’t have the help for ' + n + '. On a real PC, `Get-Help ' + n + '` shows it, once Update-Help has downloaded it.)'];
    if (b.Examples || b.Full || b.Detailed || b.Online) return ['(The practice PC shows the start of the help only. On a real PC, after Update-Help, `Get-Help ' + c.name + ' -Examples` shows worked examples.)'];
    return ['', 'NAME', '    ' + c.name, '', 'SYNOPSIS', '    ' + SYN[c.name], '', '(The practice PC shows the start of the help. On a new PC, Get-Help shows only how a cmdlet is typed, until Update-Help, run as an administrator, has downloaded the rest.)', ''];
  };
  def('Get-Help', 'c', {}, helpRun);
  CMDLETS.help = { name: 'help', mod: null, run: helpRun }; CMDLETS.mkdir = { name: 'mkdir', mod: null, run: null };
  /* files and folders */
  PC.prototype.psParts = function (p) {
    var frame = this.shells[this.shells.length - 1], m = /^([A-Za-z]\w+):(.*)$/.exec(String(p));
    if (m && frame.drives && frame.drives[low(m[1])]) return this.parts(frame.drives[low(m[1])] + (m[2] ? '\\' + m[2].replace(/^[\\\/]/, '') : ''));
    return this.parts(String(p).replace(/^~/, 'C:\\Users\\' + this.who()));
  };
  var pathErr = function (ctx, el, path, verb) { ctx.error(el, 'Cannot find path \'' + path + '\' because it does not exist.', 'ObjectNotFound: (' + path + ':String) [' + el.who + '], ItemNotFoundException', 'PathNotFound,' + CLASS(el.who)); };
  var fullOf = function (pc, parts) { return parts ? pc.here(parts) : ''; };
  def('Get-ChildItem', 'm', { pos: ['Path', 'Filter'], named: ['Include', 'Exclude', 'Depth'], sw: ['Force', 'Name', 'Recurse', 'File', 'Directory'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, path = b.Path === undefined ? '.' : cell(b.Path), parts = pc.psParts(path), n = parts && pc.node(parts), pat = null;
    if ((!n || !n.d) && parts && /[*?]/.test(parts[parts.length - 1])) { pat = parts[parts.length - 1]; parts = parts.slice(0, -1); n = pc.node(parts); }
    if (!n) { pathErr(ctx, el, fullOf(pc, parts) || path); return []; }
    parts = pc.canon(parts);
    if (pc.locked(parts)) { ctx.error(el, 'Access to the path \'' + pc.here(parts) + '\' is denied.', 'PermissionDenied: (' + pc.here(parts) + ':String) [Get-ChildItem], UnauthorizedAccessException', 'DirUnauthorizedAccessError,' + CLASS('Get-ChildItem')); return []; }
    if (!n.d) return [pc.itemObj(n, parts.slice(0, -1))];
    var kids = pc.list(n, pat, !!b.Force).filter(function (f) { return (!b.File || !f.d) && (!b.Directory || f.d); }), items = kids.filter(function (f) { return f.d; }).concat(kids.filter(function (f) { return !f.d; }));
    if (b.Filter !== undefined) items = items.filter(function (f) { return wildRe(cell(b.Filter)).test(f.n); });
    return b.Name ? items.map(function (f) { return f.n; }) : items.map(function (f) { return pc.itemObj(f, parts); });
  });
  def('Set-Location', 'm', { pos: ['Path'], named: ['LiteralPath'], sw: ['PassThru'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; if (b.Path === undefined) return [];
    var path = cell(b.Path), parts = pc.psParts(path), n = parts && pc.node(parts);
    if (!n || !n.d) { ctx.error(el, 'Cannot find path \'' + (parts ? pc.here(parts) : path) + '\' because it does not exist.', 'ObjectNotFound: (' + (parts ? pc.here(parts) : path) + ':String) [Set-Location], ItemNotFoundException', 'PathNotFound,' + CLASS('Set-Location')); return []; }
    if (pc.locked(parts)) { ctx.error(el, 'Access to the path \'' + pc.here(pc.canon(parts)) + '\' is denied.', 'PermissionDenied: (' + pc.here(pc.canon(parts)) + ':String) [Set-Location], UnauthorizedAccessException', 'UnauthorizedAccessException,' + CLASS('Set-Location')); return []; }
    pc.cwd = pc.canon(parts); return [];
  });
  def('Get-Location', 'm', {}, function (el, ctx) { var o = obj('System.Management.Automation.PathInfo', { Path: ctx.pc.here(ctx.pc.cwd) }); o.str = o.p.Path; return [o]; });
  def('Get-Content', 'm', { pos: ['Path'], named: ['TotalCount', 'Tail', 'Head', 'First', 'Last', 'Encoding'], sw: ['Raw'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    names(b.Path).forEach(function (path) {
      var parts = pc.psParts(path), n = parts && pc.node(parts);
      if (!n || n.d) { pathErr(ctx, el, parts ? pc.here(parts) : path); return; }
      if (pc.locked(parts)) { ctx.error(el, 'Access to the path \'' + pc.here(pc.canon(parts)) + '\' is denied.', 'PermissionDenied: (' + pc.here(pc.canon(parts)) + ':String) [Get-Content], UnauthorizedAccessException', 'GetContentReaderUnauthorizedAccessError,' + CLASS('Get-Content')); return; }
      if (n.text === null) { out.push('(' + n.n + ' isn’t a text file, so Get-Content would fill the window with symbols. Open it in the program that made it.)'); return; }
      var ls = n.text.replace(/\n$/, '').split('\n'); if (b.Raw) ls = [n.text];
      var first = b.TotalCount !== undefined ? b.TotalCount : b.Head !== undefined ? b.Head : b.First; if (first !== undefined) ls = ls.slice(0, num(first));
      var last = b.Tail !== undefined ? b.Tail : b.Last; if (last !== undefined) ls = ls.slice(Math.max(0, ls.length - num(last)));
      out = out.concat(ls);
    });
    return out;
  });
  var setContent = function (add) {
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, val = b.Value !== undefined ? flat(b.Value) : input;
      if (b.Path === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Path.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS(el.who));
      var path = cell(b.Path), parts = pc.psParts(path), dir = parts && pc.node(parts.slice(0, -1));
      if (!parts || !dir || !dir.d) { ctx.error(el, 'Could not find a part of the path \'' + (parts ? pc.here(parts) : path) + '\'.', 'ObjectNotFound: (' + (parts ? pc.here(parts) : path) + ':String) [' + el.who + '], DirectoryNotFoundException', 'GetContentWriterDirectoryNotFoundError,' + CLASS(el.who)); return []; }
      if (pc.guarded(parts) || pc.locked(parts)) { ctx.error(el, 'Access to the path \'' + pc.here(pc.canon(parts)) + '\' is denied.', 'PermissionDenied: (' + pc.here(pc.canon(parts)) + ':String) [' + el.who + '], UnauthorizedAccessException', 'GetContentWriterUnauthorizedAccessError,' + CLASS(el.who)); return []; }
      var text = val.map(function (v) { return cell(v); }).join('\n') + '\n', f = dir.k[low(parts[parts.length - 1])];
      if (f && add && f.text !== null && f.text !== '' && !/\n$/.test(f.text)) f.text += '\n';
      pc.writeFile(pc.here(parts), text, add);
      return [];
    };
  };
  def('Set-Content', 'm', { pos: ['Path', 'Value'], named: ['Encoding'], sw: ['Force', 'NoNewline', 'PassThru'] }, setContent(false));
  def('Add-Content', 'm', { pos: ['Path', 'Value'], named: ['Encoding'], sw: ['Force', 'NoNewline', 'PassThru'] }, setContent(true));
  def('Test-Path', 'm', { pos: ['Path'], named: ['PathType'], sw: ['IsValid'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; return names(b.Path).map(function (p) { var parts = pc.psParts(p), n = parts && pc.node(parts); if (n && b.PathType !== undefined) return low(cell(b.PathType)) === 'container' ? !!n.d : !n.d; return !!n && !pc.locked(parts); }); });
  var newDir = function (el, ctx, path) {
    var pc = ctx.pc, parts = pc.psParts(path);
    if (!parts || !pc.node(parts.slice(0, -1))) { pathErr(ctx, el, parts ? pc.here(parts.slice(0, -1)) : path); return []; }
    if (pc.node(parts)) { ctx.error(el, 'An item with the specified name ' + pc.here(parts) + ' already exists.', 'ResourceExists: (' + pc.here(parts) + ':String) [New-Item], IOException', 'DirectoryExist,Microsoft.PowerShell.Commands.NewItemCommand'); return []; }
    var e = pc.mkdir([pc.here(parts)]); if (e) return [];
    return [pc.itemObj(pc.node(parts), parts.slice(0, -1))];
  };
  CMDLETS.mkdir = { name: 'mkdir', mod: null, spec: { pos: ['Path'], named: ['ItemType', 'Name'], sw: ['Force'] }, run: function (el, ctx) { var b = bind(el, this.spec, ctx); return newDir(el, ctx, cell(b.Path)); } };
  def('New-Item', 'm', { pos: ['Path'], named: ['ItemType', 'Name', 'Value'], sw: ['Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, path = cell(b.Path === undefined ? '.' : b.Path) + (b.Name !== undefined ? '\\' + cell(b.Name) : '');
    if (/^dir/i.test(cell(b.ItemType || ''))) return newDir(el, ctx, path);
    var parts = pc.psParts(path); setContent(false).call({ spec: { pos: ['Path', 'Value'] } }, { args: [{ v: { k: 'str', v: path } }, { v: { k: 'str', v: cell(b.Value || '') } }], at: el.at, end: el.end, who: el.who }, ctx, []);
    var f = parts && pc.node(parts); if (f && b.Value === undefined) { f.text = ''; f.size = 0; }
    return f ? [pc.itemObj(f, parts.slice(0, -1))] : [];
  });
  def('Remove-Item', 'm', { pos: ['Path'], named: ['Include', 'Exclude'], sw: ['Recurse', 'Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    names(b.Path).forEach(function (p) {
      var parts = pc.psParts(p), n = parts && pc.node(parts);
      if (!n && !(parts && /[*?]/.test(parts[parts.length - 1]))) return pathErr(ctx, el, parts ? pc.here(parts) : p);
      if (n && n.d && keys(n.k).length && !b.Recurse) { ctx.errs.push('(The practice PC removes a folder with things in it only with -Recurse. A real PC asks first.)'); return; }
      if (n && n.d) { pc.rd([pc.here(parts)], ['/s', '/q']); return; }
      pc.del([pc.here(parts)], ['/q']);
    });
    return [];
  });
  def('Copy-Item', 'm', { pos: ['Path', 'Destination'], named: [], sw: ['Recurse', 'Force', 'PassThru'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; pc.copy([pc.here(pc.psParts(cell(b.Path))), pc.here(pc.psParts(cell(b.Destination === undefined ? '.' : b.Destination)))], ['/y'], false); return []; });
  def('Move-Item', 'm', { pos: ['Path', 'Destination'], named: [], sw: ['Force', 'PassThru'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; pc.copy([pc.here(pc.psParts(cell(b.Path))), pc.here(pc.psParts(cell(b.Destination === undefined ? '.' : b.Destination)))], ['/y'], true); return []; });
  def('Rename-Item', 'm', { pos: ['Path', 'NewName'], named: [], sw: ['Force', 'PassThru'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; pc.ren([pc.here(pc.psParts(cell(b.Path))), cell(b.NewName)]); return []; });

  /* the PC */
  var CI_T = 'Microsoft.PowerShell.Commands.ComputerInfo';
  PC.prototype.boot = function () { return dt(this.sys.boot.replace(',', '')); };
  def('Get-ComputerInfo', 'm', { pos: ['Property'], named: [], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, f = pc.memFree();
    var all = { WindowsCurrentVersion: '6.3', WindowsEditionId: 'Professional', WindowsInstallationType: 'Client', WindowsRegisteredOrganization: '', WindowsRegisteredOwner: 'Sam', WindowsSystemRoot: 'C:\\WINDOWS', WindowsVersion: '2009',
      BiosManufacturer: 'Dell Inc.', BiosSMBIOSBIOSVersion: '1.14.0', CsDNSHostName: HOST, CsDomain: 'WORKGROUP', CsManufacturer: 'Dell Inc.', CsModel: 'OptiPlex 7010', CsName: HOST, CsTotalPhysicalMemory: 16865296384,
      OsName: 'Microsoft Windows 11 Pro', OsType: 'WINNT', OsVersion: '10.0.26200', OsBuildNumber: '26200', OsInstallDate: dt('14/03/2025 10:22:41'), OsLastBootUpTime: pc.boot(), OsLocale: 'en-GB', OsFreePhysicalMemory: f * 1024, OsArchitecture: '64-bit', OsRegisteredUser: 'Sam',
      TimeZone: '(UTC+00:00) Dublin, Edinburgh, Lisbon, London', LogonServer: '\\\\' + HOST };
    if (b.Property === undefined) { var o = obj(CI_T, all); o.str = CI_T; return [o, '(The practice PC lists some of them. A real PC lists far more, from the BIOS to the time zone.)']; }
    var p = {}; names(b.Property).forEach(function (n) { keys(all).forEach(function (k) { if (wildRe(n).test(k) && !(k in p)) p[k] = all[k]; }); });
    var r = obj('System.Management.Automation.PSCustomObject', p); r.str = ''; return [r];
  });
  var CIM = 'Microsoft.Management.Infrastructure.CimInstance#root/cimv2/';
  TYPES[CIM + 'Win32_OperatingSystem'] = { table: [['SystemDirectory', null, '', 'SystemDirectory'], ['Organization', null, '', 'Organization'], ['BuildNumber', null, '', 'BuildNumber'], ['RegisteredUser', null, '', 'RegisteredUser'], ['SerialNumber', null, '', 'SerialNumber'], ['Version', null, '', 'Version']] };
  TYPES[CIM + 'Win32_ComputerSystem'] = { table: [['Name', null, '', 'Name'], ['PrimaryOwnerName', null, '', 'PrimaryOwnerName'], ['Domain', null, '', 'Domain'], ['TotalPhysicalMemory', null, 'R', 'TotalPhysicalMemory'], ['Model', null, '', 'Model'], ['Manufacturer', null, '', 'Manufacturer']] };
  TYPES[CIM + 'Win32_LogicalDisk'] = { table: [['DeviceID', null, '', 'DeviceID'], ['DriveType', null, 'R', 'DriveType'], ['ProviderName', null, '', 'ProviderName'], ['VolumeName', null, '', 'VolumeName'], ['Size', null, 'R', 'Size'], ['FreeSpace', null, 'R', 'FreeSpace']] };
  def('Get-CimInstance', 'cim', { pos: ['ClassName'], named: ['Class', 'Filter', 'Query', 'Namespace', 'ComputerName', 'Property'], sw: [], type: { ClassName: 'System.String' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, c = low(cell(b.ClassName !== undefined ? b.ClassName : b.Class || ''));
    if (c === 'win32_operatingsystem') return [obj(CIM + 'Win32_OperatingSystem', { SystemDirectory: 'C:\\WINDOWS\\system32', Organization: '', BuildNumber: '26200', RegisteredUser: 'Sam', SerialNumber: '00330-80000-00000-AA412', Version: '10.0.26200',
      Caption: 'Microsoft Windows 11 Pro', CSName: HOST, InstallDate: dt('14/03/2025 10:22:41'), LastBootUpTime: pc.boot(), LocalDateTime: dt(TODAY + ' ' + NOW + ':00'), FreePhysicalMemory: pc.memFree() * 1024, TotalVisibleMemorySize: 16470016, OSArchitecture: '64-bit', WindowsDirectory: 'C:\\WINDOWS' })];
    if (c === 'win32_computersystem') return [obj(CIM + 'Win32_ComputerSystem', { Name: HOST, PrimaryOwnerName: 'Sam', Domain: 'WORKGROUP', TotalPhysicalMemory: 16865296384, Model: 'OptiPlex 7010', Manufacturer: 'Dell Inc.', UserName: HOST + '\\' + pc.who(), NumberOfProcessors: 1 })];
    if (c === 'win32_logicaldisk') return [obj(CIM + 'Win32_LogicalDisk', { DeviceID: 'C:', DriveType: 3, ProviderName: null, VolumeName: 'Windows', Size: TOTAL, FreeSpace: pc.freeBytes(), FileSystem: 'NTFS' })].concat(keys(pc.maps).sort().map(function (L) { return obj(CIM + 'Win32_LogicalDisk', { DeviceID: L + ':', DriveType: 4, ProviderName: pc.maps[L].root, VolumeName: SHARE_VOL.label, Size: SHARE_VOL.total, FreeSpace: SHARE_VOL.free, FileSystem: 'NTFS' }); }));
    var cn = cell(b.ClassName !== undefined ? b.ClassName : b.Class || '');
    ctx.error(el, 'Invalid class ', 'MetadataError: (root\\cimv2:' + cn + ':String) [Get-CimInstance], CimException', 'HRESULT 0x80041010,Microsoft.Management.Infrastructure.CimCmdlets.GetCimInstanceCommand'); return [];
  });
  var VOL_T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Storage/MSFT_Volume';
  def('Get-Volume', 'st', { pos: ['DriveLetter'], named: ['FileSystemLabel', 'Path'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, v = obj(VOL_T, { DriveLetter: 'C', FileSystemLabel: 'Windows', FileSystemType: 'NTFS', DriveType: 'Fixed', HealthStatus: 'Healthy', OperationalStatus: 'OK', SizeRemaining: pc.freeBytes(), Size: TOTAL, FileSystem: 'NTFS' }), out = [];
    v.str = 'MSFT_Volume (ObjectId = "{1}\\\\OFFICE-PC14\\root/Microsoft/Windows/Storage/Providers_v2\\WSP_Volume.ObjectId=\\"{6e2a91c4-0000-0000-0000-100000000000}:VO:\\\\?\\Volume{6e2a91c4-0000-0000-0000-100000000000}\\\\\\"")';
    if (b.DriveLetter === undefined) return [v];
    names(b.DriveLetter).forEach(function (d) { d = d.replace(/:$/, '').toUpperCase(); if (d === 'C') out.push(v); else ctx.error(el, 'No MSFT_Volume objects found with property \'DriveLetter\' equal to \'' + d + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + d + ':Char) [Get-Volume], CimJobException', 'CmdletizationQuery_NotFound_DriveLetter,Get-Volume'); });
    return out;
  });
  /* the network */
  def('Get-NetIPConfiguration', 'tcp', { pos: ['InterfaceAlias'], named: ['InterfaceIndex'], sw: ['All', 'Detailed'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    if (!pc.nic && !b.All) return [];
    if (b.InterfaceAlias !== undefined && low(cell(b.InterfaceAlias)) !== 'ethernet') { ctx.error(el, 'No matching MSFT_NetIPInterface objects found by CIM query for instances of the ROOT/StandardCimv2/MSFT_NetIPInterface class on the  CIM server: SELECT * FROM MSFT_NetIPInterface  WHERE ((InterfaceAlias LIKE \'' + cell(b.InterfaceAlias) + '\')). Verify query parameters and retry.', 'ObjectNotFound: (MSFT_NetIPInterface:String) [Get-NetIPInterface], CimJobException', 'CmdletizationQuery_NotFound,Get-NetIPInterface'); return []; }
    return [pc.ipCfg()];
  });
  def('Get-NetAdapter', 'ad', { pos: ['Name'], named: ['InterfaceDescription', 'InterfaceIndex'], sw: ['Physical', 'IncludeHidden'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    if (b.Name !== undefined && !names(b.Name).some(function (n) { return wildRe(n).test(NICNAME); })) { ctx.error(el, 'No MSFT_NetAdapter objects found with property \'Name\' equal to \'' + names(b.Name)[0] + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + names(b.Name)[0] + ':String) [Get-NetAdapter], CimJobException', 'CmdletizationQuery_NotFound_Name,Get-NetAdapter'); return []; }
    return [pc.adapterObj()];
  });
  var adapterSet = function (on) {
    return function (el, ctx) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, n = b.Name === undefined ? NICNAME : names(b.Name)[0];
      if (!wildRe(n).test(NICNAME)) { ctx.error(el, 'No MSFT_NetAdapter objects found with property \'Name\' equal to \'' + n + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + n + ':String) [' + el.who + '], CimJobException', 'CmdletizationQuery_NotFound_Name,' + el.who); return []; }
      if (!pc.admin) { ctx.error(el, 'Access denied ', 'PermissionDenied: (MSFT_NetAdapter (Creat...ystemName = ""):ROOT/StandardCimv2/MSFT_NetAdapter) [' + el.who + '], CimException', 'Windows System Error 5,' + el.who); return []; }
      var go = function () { pc.nic = on; if (!on) { pc.cache = {}; } else if (pc.net.cable && pc.net.dhcp && !pc.net.down['192.168.1.1']) { pc.net.mode = 'dhcp'; pc.net.leased = '09 December 2026 ' + NOW + ':20'; } return ''; };
      if (on || b.Confirm === false) { go(); return []; }
      ctx.ask = true;
      return ['\nConfirm\nAre you sure you want to perform this action?\nDisable-NetAdapter \'' + NICNAME + '\'\n' + choose(pc, 'y', function () { go(); })];
    };
  };
  def('Enable-NetAdapter', 'ad', { pos: ['Name'], named: ['InterfaceDescription'], sw: ['PassThru'] }, adapterSet(true));
  def('Disable-NetAdapter', 'ad', { pos: ['Name'], named: ['InterfaceDescription'], sw: ['PassThru'] }, adapterSet(false));
  var PING_T = 'System.Management.ManagementObject#root\\cimv2\\Win32_PingStatus';
  def('Test-Connection', 'm', { pos: ['ComputerName', 'Source'], named: ['Count', 'BufferSize', 'Delay', 'TimeToLive', 'ThrottleLimit', 'TargetName'], sw: ['Quiet', 'AsJob'], type: { Count: 'System.Int32', ComputerName: 'System.String[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, count = b.Count === undefined ? 4 : Math.max(1, num(b.Count)), size = b.BufferSize === undefined ? 32 : num(b.BufferSize), out = [];
    if (b.ComputerName === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ComputerName.', 'InvalidArgument: (:) [Test-Connection], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Test-Connection'));
    pc.key('Test-Connection');
    names(b.ComputerName).forEach(function (t) {
      var look = pc.lookup(t), res = look.none ? 'none' : pc.reach(look.ip), m = !look.none && (MACHINES[look.ip] || MACHINES['127.0.0.1']), me = pc.myIp(), j;
      if (b.Quiet) { out.push(res === 'ok'); return; }
      if (res !== 'ok') { ctx.error(el, 'Testing connection to computer \'' + t + '\' failed: ' + (res === 'none' ? 'No such host is known' : 'Error due to lack of resources'), 'ResourceUnavailable: (' + t + ':String) [Test-Connection], PingException', 'TestConnectionException,' + CLASS('Test-Connection')); return; }
      for (j = 0; j < count; j++) out.push(obj(PING_T, { PSComputerName: HOST, Address: t, IPV4Address: look.ip, IPV6Address: '', ReplySize: size, ResponseTime: look.ip === me || /^127\./.test(look.ip) ? 0 : m.ms[j % 4], StatusCode: 0 }));
    });
    return out;
  });
  var TNC_T = 'TestNetConnectionResult', PORTS = { 'http': 80, 'rdp': 3389, 'smb': 445, 'winrm': 5985 };
  def('Test-NetConnection', 'tcp', { pos: ['ComputerName'], named: ['Port', 'CommonTCPPort', 'InformationLevel'], sw: ['TraceRoute', 'DiagnoseRouting'], type: { Port: 'System.Int32' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, t = b.ComputerName === undefined ? 'internetbeacon.msedge.net' : cell(b.ComputerName), port = b.Port !== undefined ? num(b.Port) : b.CommonTCPPort !== undefined ? PORTS[low(cell(b.CommonTCPPort))] : null;
    var look = pc.lookup(t), ip = look.none ? '' : look.ip, res = look.none ? 'none' : pc.reach(ip), m = MACHINES[ip], me = pc.myIp(), warn = [];
    var pingOk = res === 'ok', rtt = pingOk ? (ip === me || /^127\./.test(ip) ? 0 : m.ms[0]) : 0, tcp = pingOk && !!m && (m.ports || []).indexOf(port) >= 0;
    if (look.none) warn.push('WARNING: Name resolution of ' + t + ' failed');
    if (port !== null && !tcp && !look.none) warn.push('WARNING: TCP connect to (' + ip + ' : ' + port + ') failed');
    if (!pingOk && !look.none && (port === null || !tcp)) warn.push('WARNING: Ping to ' + ip + ' failed with status: ' + (res === 'unreach' ? 'DestinationHostUnreachable' : 'TimedOut'));
    if (b.InformationLevel !== undefined && /^quiet$/i.test(cell(b.InformationLevel))) return warn.map(function (w) { return { _host: w }; }).concat([port !== null ? tcp : pingOk]);
    var L = [['ComputerName', 'ComputerName'], ['RemoteAddress', 'RemoteAddress']], p = { ComputerName: t, RemoteAddress: ip, RemotePort: port, InterfaceAlias: look.none ? '' : NICNAME, SourceAddress: look.none ? '' : me, PingSucceeded: pingOk, Rtt: rtt + ' ms', TcpTestSucceeded: tcp };
    if (port !== null) L.push(['RemotePort', 'RemotePort']);
    L.push(['InterfaceAlias', 'InterfaceAlias'], ['SourceAddress', 'SourceAddress']);
    if (port === null || !tcp) { L.push(['PingSucceeded', 'PingSucceeded']); if (!look.none) L.push(['PingReplyDetails (RTT)', 'Rtt']); }
    if (port !== null) L.push(['TcpTestSucceeded', 'TcpTestSucceeded']);
    p.lines = L; var o = obj(TNC_T, p); o.str = 'TestNetConnectionResult';
    return warn.map(function (w) { return { _host: w }; }).concat([o]);
  });
  var DNS_T = 'Microsoft.DnsClient.Commands.DnsRecord_A';
  def('Resolve-DnsName', 'dns', { pos: ['Name', 'Type'], named: ['Server'], sw: ['DnsOnly', 'NoHostsFile', 'CacheOnly'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, name = cell(b.Name), full = fqdn(name), server = b.Server === undefined ? null : cell(b.Server), r, ttl;
    if (b.Name === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Name.', 'InvalidArgument: (:) [Resolve-DnsName], ParameterBindingException', 'MissingMandatoryParameter,Microsoft.DnsClient.Commands.ResolveDnsName');
    pc.key('Resolve-DnsName');
    var hit = !server && !b.DnsOnly && pc.cache[full];
    if (hit) { r = { ip: hit.ip }; ttl = hit.ttl; }
    else {
      if (server && !isIp(server)) { var sl = pc.lookup(server); server = sl.none ? server : sl.ip; }
      r = pc.ask(full, server || pc.dnsServer()); ttl = r.local ? 600 : 300;
      if (r.ip && !server) pc.cache[full] = { ip: r.ip, ttl: ttl };
    }
    var bad = function (msg, cat, fq) { ctx.error(el, full + ' : ' + msg, cat + ': (' + full + ':String) [Resolve-DnsName], Win32Exception', fq + ',Microsoft.DnsClient.Commands.ResolveDnsName'); return []; };
    if (r.timeout) return bad('This operation returned because the timeout period expired', 'OperationTimeout', 'ERROR_TIMEOUT');
    if (r.fail) return bad('DNS server failure', 'ResourceUnavailable', 'DNS_ERROR_RCODE_SERVER_FAILURE');
    if (r.nx || !r.ip) return bad('DNS name does not exist', 'ResourceUnavailable', 'DNS_ERROR_RCODE_NAME_ERROR');
    if (b.Type !== undefined && !/^a$/i.test(cell(b.Type))) return [];
    return [obj(DNS_T, { Name: full, Type: 'A', TTL: ttl, Section: 'Answer', IPAddress: r.ip, DataLength: 4 })];
  });
  def('Clear-DnsClientCache', 'dnsf', {}, function (el, ctx) { ctx.pc.cache = {}; ctx.pc.key('Clear-DnsClientCache'); return []; });

  /* shared folders, mapped drives and printers */
  var SMB_T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/SMB/MSFT_SmbMapping';
  /* Can this PC map that share? '' if so, or the reason: unreachable (53), no such share (67), denied (5), letter taken (85). */
  PC.prototype.canMap = function (L, root) {
    var m = /^\\\\([^\\]+)\\([^\\]+)\\?$/.exec(root || ''); if (!m) return 67;
    var host = low(m[1]), ip = isIp(host) ? host : NAMES[fqdn(host)] || (this.lookup(host).ip);
    if (!ip || this.reach(ip) !== 'ok') return 53;
    if (ip !== '192.168.1.10') return 67;
    var s = this.shares[low(m[2])]; if (!s) return 67; if (s.no) return 5;
    if (L && (L === 'C' || this.maps[L])) return 85;
    return 0;
  };
  PC.prototype.smbObj = function (L) { var o = obj(SMB_T, { Status: 'OK', LocalPath: L + ':', RemotePath: this.maps[L].root }); o.str = 'MSFT_SmbMapping (LocalPath = "' + L + ':", RemotePath = "' + this.maps[L].root + '")'; return o; };
  def('Get-SmbMapping', 'smb', { pos: ['LocalPath', 'RemotePath'], named: [], sw: [] }, function (el, ctx) { var pc = ctx.pc; bind(el, this.spec, ctx); pc.key('Get-SmbMapping'); return keys(pc.maps).sort().map(function (L) { return pc.smbObj(L); }); });
  def('New-SmbMapping', 'smb', { pos: ['LocalPath', 'RemotePath'], named: ['UserName', 'Password'], sw: ['Persistent'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, L = cell(b.LocalPath || '').charAt(0).toUpperCase(), root = cell(b.RemotePath || ''), why = pc.canMap(L, root);
    var MSG = { 53: 'The network path was not found.', 67: 'The network name cannot be found.', 5: 'Access is denied.', 85: 'The local device name is already in use.' };
    if (why) { ctx.error(el, MSG[why] + ' ', 'NotSpecified: (MSFT_SmbMapping:ROOT/Microsoft/...MSFT_SmbMapping) [New-SmbMapping], CimException', 'Windows System Error ' + why + ',New-SmbMapping'); return []; }
    pc.maps[L] = { root: root.replace(/\\$/, ''), how: 'smb' }; return [pc.smbObj(L)];
  });
  def('Get-PSDrive', 'm', { pos: ['Name'], named: ['PSProvider', 'Scope'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, frame = pc.shells[pc.shells.length - 1], list = [['Alias', null, 'Alias'], ['C', 'C:\\', 'FileSystem'], ['Cert', '\\', 'Certificate'], ['Env', null, 'Environment'], ['Function', null, 'Function'], ['HKCU', 'HKEY_CURRENT_USER', 'Registry'], ['HKLM', 'HKEY_LOCAL_MACHINE', 'Registry'], ['Variable', null, 'Variable']];
    keys(pc.maps).forEach(function (L) { list.push([L, pc.maps[L].root, 'FileSystem']); });
    keys(frame.drives || {}).forEach(function (k) { list.push([frame.dname[k], frame.drives[k], 'FileSystem']); });
    list.sort(function (x, y) { return low(x[0]) < low(y[0]) ? -1 : 1; });
    if (b.PSProvider !== undefined) list = list.filter(function (x) { return low(x[2]) === low(cell(b.PSProvider)); });
    if (b.Name !== undefined) { var want = names(b.Name); list = list.filter(function (x) { return want.some(function (n) { return wildRe(n).test(x[0]); }); }); if (!list.length) ctx.error(el, 'Cannot find drive. A drive with the name \'' + want[0] + '\' does not exist.', 'ObjectNotFound: (' + want[0] + ':String) [Get-PSDrive], DriveNotFoundException', 'GetLocationNoMatchingDrive,' + CLASS('Get-PSDrive')); }
    return list.map(function (x) { return pc.driveObj(x[0], x[1], x[2]); });
  });
  def('New-PSDrive', 'm', { pos: ['Name', 'PSProvider', 'Root'], named: ['Description', 'Scope', 'Credential'], sw: ['Persist'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, frame = pc.shells[pc.shells.length - 1], name = cell(b.Name), root = cell(b.Root || '').replace(/\\$/, ''), L = name.toUpperCase();
    if (b.Name === undefined || b.Root === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ' + (b.Name === undefined ? 'Name' : 'Root') + '.', 'InvalidArgument: (:) [New-PSDrive], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('New-PSDrive'));
    if ((L.length === 1 && (L === 'C' || pc.maps[L])) || (frame.drives && frame.drives[low(name)]) || /^(alias|cert|env|function|hkcu|hklm|variable)$/i.test(name)) { ctx.error(el, 'A drive with the name \'' + name + '\' already exists.', 'ResourceExists: (' + name + ':String) [New-PSDrive], SessionStateException', 'DriveAlreadyExists,' + CLASS('New-PSDrive')); return []; }
    if (/^\\\\/.test(root)) { var why = pc.canMap(null, root), MSG = { 53: 'The network path was not found', 67: 'The network name cannot be found', 5: 'Access is denied' }; if (why) { ctx.error(el, MSG[why], 'InvalidOperation: (' + name + ':PSDriveInfo) [New-PSDrive], Win32Exception', 'CouldNotMapNetworkDrive,' + CLASS('New-PSDrive')); return []; } }
    else if (!pc.node(pc.parts(root) || [])) { ctx.error(el, 'Cannot find path \'' + root + '\' because it does not exist.', 'ObjectNotFound: (' + root + ':String) [New-PSDrive], DriveNotFoundException', 'DriveRootNotNetworkPath,' + CLASS('New-PSDrive')); return []; }
    if (b.Persist) { pc.maps[L] = { root: root, how: 'psdrive' }; return [pc.driveObj(L, root, 'FileSystem')]; }
    frame.drives = frame.drives || {}; frame.dname = frame.dname || {}; frame.drives[low(name)] = root; frame.dname[low(name)] = name;
    return [pc.driveObj(name, root, 'FileSystem')];
  });
  def('Remove-PSDrive', 'm', { pos: ['Name'], named: ['PSProvider', 'Scope'], sw: ['Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, frame = pc.shells[pc.shells.length - 1];
    names(b.Name).forEach(function (n) { var L = n.replace(/:$/, '').toUpperCase(); if (pc.maps[L]) delete pc.maps[L]; else if (frame.drives && frame.drives[low(n)]) delete frame.drives[low(n)]; else ctx.error(el, 'Cannot find drive. A drive with the name \'' + n + '\' does not exist.', 'ObjectNotFound: (' + n + ':String) [Remove-PSDrive], DriveNotFoundException', 'DriveNotFound,' + CLASS('Remove-PSDrive')); });
    return [];
  });
  var spoolDown = function (ctx, el) { if (ctx.pc.svc.spooler.on) return false; ctx.error(el, 'The spooler service is not reachable.  Ensure the spooler service is running.', 'NotSpecified: (MSFT_PrintJob:ROOT/StandardCimv2/MSFT_PrintJob) [' + el.who + '], CimException', 'HRESULT 0x800706ba,' + el.who); return true; };
  def('Get-Printer', 'pr', { pos: ['Name'], named: ['ComputerName'], sw: ['Full'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, list = pc.printers();
    if (!pc.svc.spooler.on) { ctx.error(el, 'The spooler service is not reachable.  Ensure the spooler service is running.', 'NotSpecified: (MSFT_Printer:ROOT/StandardCimv2/MSFT_Printer) [Get-Printer], CimException', 'HRESULT 0x800706ba,Get-Printer'); return []; }
    if (b.Name !== undefined) list = list.filter(function (p) { return names(b.Name).some(function (n) { return wildRe(n).test(p.p.Name); }); });
    return list;
  });
  var printerName = function (ctx, el, b) {
    var n = b.PrinterName === undefined ? null : cell(b.PrinterName);
    if (n === null) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: PrinterName.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'MissingMandatoryParameter,' + el.who);
    if (!ctx.pc.printers().some(function (p) { return low(p.p.Name) === low(n); })) { ctx.error(el, 'The specified printer was not found.', 'NotSpecified: (MSFT_PrintJob:ROOT/StandardCimv2/MSFT_PrintJob) [' + el.who + '], CimException', 'HRESULT 0x80070709,' + el.who); return null; }
    return n;
  };
  def('Get-PrintJob', 'pr', { pos: ['PrinterName'], named: ['ID', 'ComputerName', 'PrinterObject'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; if (spoolDown(ctx, el)) return [];
    var n = printerName(ctx, el, b); if (n === null) return [];
    var list = /^office printer$/i.test(n) ? pc.jobs() : [];
    if (b.ID !== undefined) { list = list.filter(function (j) { return j.p.Id === num(b.ID); }); if (!list.length) ctx.error(el, 'The specified print job was not found.', 'NotSpecified: (MSFT_PrintJob:ROOT/StandardCimv2/MSFT_PrintJob) [Get-PrintJob], CimException', 'HRESULT 0x80070057,Get-PrintJob'); }
    return list;
  });
  def('Remove-PrintJob', 'pr', { pos: ['PrinterName', 'ID'], named: ['ComputerName', 'InputObject', 'PrinterObject'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, ids = [];
    if (spoolDown(ctx, el)) return [];
    input.forEach(function (j) { if (isObj(j) && j.p.Id !== undefined && j.p.DocumentName !== undefined) ids.push(j.p.Id); });
    if (!input.length) { var n = printerName(ctx, el, b); if (n === null) return []; if (b.ID === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ID.', 'InvalidArgument: (:) [Remove-PrintJob], ParameterBindingException', 'MissingMandatoryParameter,Remove-PrintJob'); ids.push(num(b.ID)); }
    var q = pc.node(['C:', 'Windows', 'System32', 'spool', 'PRINTERS']);
    ids.forEach(function (id) {
      var k = ('0000' + id).slice(-5);
      if (!q.k[k + '.spl']) { ctx.error(el, 'The specified print job was not found.', 'NotSpecified: (MSFT_PrintJob:ROOT/StandardCimv2/MSFT_PrintJob) [Remove-PrintJob], CimException', 'HRESULT 0x80070057,Remove-PrintJob'); return; }
      delete q.k[k + '.spl']; delete q.k[k + '.shd'];
      if (id === 2) pc.stuck = false;        // the job with the error was what held the rest up
    });
    if (!pc.queue()) pc.stuck = false;
    return [];
  });

  /* scripts and the execution policy */
  var POLICIES = ['Unrestricted', 'RemoteSigned', 'AllSigned', 'Restricted', 'Default', 'Bypass', 'Undefined'];
  def('Get-ExecutionPolicy', 's', { pos: ['Scope'], named: [], sw: ['List'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, P = function (v) { return en(v, POLICIES.indexOf(v)); };
    pc.key('Get-ExecutionPolicy');
    if (b.List) return ['MachinePolicy', 'UserPolicy', 'Process', 'CurrentUser', 'LocalMachine'].map(function (s, j) { return obj('Microsoft.PowerShell.ExecutionPolicy', { Scope: en(s, j), ExecutionPolicy: P(pc.policy[s] || 'Undefined') }); });
    if (b.Scope !== undefined) { var s = POLICIES.length && cell(b.Scope); return [P(pc.policy[s.charAt(0).toUpperCase() + s.slice(1)] || 'Undefined')]; }
    return [P(pc.policyNow())];
  });
  def('Set-ExecutionPolicy', 's', { pos: ['ExecutionPolicy', 'Scope'], named: [], sw: ['Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, want = cell(b.ExecutionPolicy || ''), pol = POLICIES.filter(function (x) { return low(x) === low(want); })[0], sc = cell(b.Scope || 'LocalMachine'), scope = ['CurrentUser', 'LocalMachine', 'Process'].filter(function (x) { return low(x) === low(sc); })[0];
    if (b.ExecutionPolicy === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ExecutionPolicy.', 'InvalidArgument: (:) [Set-ExecutionPolicy], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Set-ExecutionPolicy'));
    if (!pol) ctx.stop(el, 'Cannot bind parameter \'ExecutionPolicy\'. Cannot convert value "' + want + '" to type "Microsoft.PowerShell.ExecutionPolicy". Error: "Unable to match the identifier name ' + want + ' to a valid enumerator name. Specify one of the following enumerator names and try again:\n' + POLICIES.join(', ') + '"', 'InvalidArgument: (:) [Set-ExecutionPolicy], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Set-ExecutionPolicy'));
    if (!scope) ctx.stop(el, 'Cannot bind parameter \'Scope\'. Cannot convert value "' + sc + '" to type "Microsoft.PowerShell.ExecutionPolicyScope". Error: "Unable to match the identifier name ' + sc + ' to a valid enumerator name. Specify one of the following enumerator names and try again:\nProcess, CurrentUser, LocalMachine, UserPolicy, MachinePolicy"', 'InvalidArgument: (:) [Set-ExecutionPolicy], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Set-ExecutionPolicy'));
    var go = function () {
      if (scope === 'LocalMachine' && !pc.admin) { var t = psErrText(ctx, el.at, el.end, 'Set-ExecutionPolicy', 'Access to the registry key \'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell\' is denied. To change the execution policy for the default (LocalMachine) scope, start Windows PowerShell with the "Run as administrator" option. To change the execution policy for the current user, run "Set-ExecutionPolicy -Scope CurrentUser".', 'PermissionDenied: (:) [Set-ExecutionPolicy], UnauthorizedAccessException', 'System.UnauthorizedAccessException,' + CLASS('Set-ExecutionPolicy')); pc.err = t; return t + '\n'; }
      if (scope !== 'Process') pc.policy[scope] = pol === 'Default' ? 'Undefined' : pol;
      return '';
    };
    pc.key('Set-ExecutionPolicy');
    if (b.Force) { var r = go(); return r ? [{ _host: r.replace(/\n$/, '') }] : []; }
    ctx.ask = true;
    return ['\nExecution Policy Change\n' + wrapText('The execution policy helps protect you from scripts that you do not trust. Changing the execution policy might expose you to the security risks described in the about_Execution_Policies help topic at https:/go.microsoft.com/fwlink/?LinkID=135170. Do you want to change the execution policy?', WRAP) + '\n' + choose(pc, 'n', go)];
  });
  /* .\name.ps1: a script, if the execution policy lets scripts run. It runs in a scope of its own, and its output is one stream. */
  PC.prototype.script = function (el, ctx, raw) {
    var pc = this, rel = /^\.?[\\\/]|^[A-Za-z]:\\/.test(raw), parts = pc.psParts(raw.replace(/^\.\//, '.\\')), f = rel && parts && pc.node(parts);
    if (!f || f.d) {
      var there = !rel && pc.node(pc.cwd.concat([raw])), t = psErrText(ctx, el.at, el.at + raw.length, raw, 'The term \'' + raw + '\' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', 'ObjectNotFound: (' + raw + ':String) [], CommandNotFoundException', 'CommandNotFoundException');
      if (there) t += '\n\n\nSuggestion [3,General]: The command ' + raw + ' was not found, but does exist in the current location. Windows PowerShell does not load commands from the current location by default. If you trust this command, instead type: ".\\' + raw + '". See "get-help about_Command_Precedence" for more details.';
      throw new PsErr(t);
    }
    var full = pc.here(pc.canon(parts)), pol = pc.policyNow();
    pc.key('script');
    if (pol === 'Restricted') throw new PsErr(psErrText(ctx, el.at, el.end, raw, 'File ' + full + ' cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.', 'SecurityError: (:) [], PSSecurityException', 'UnauthorizedAccess'));
    if (pol === 'AllSigned') throw new PsErr(psErrText(ctx, el.at, el.end, raw, 'File ' + full + ' cannot be loaded. The file ' + full + ' is not digitally signed. You cannot run this script on the current system. For more information about running scripts and setting execution policy, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.', 'SecurityError: (:) [], PSSecurityException', 'UnauthorizedAccess'));
    if (f.text === null) return [];
    var sub = ctx.child(f.text, full), stmts;
    try { stmts = psParse(f.text); } catch (e) { if (e instanceof PsSyntax) throw new PsErr(parseErrText(sub, e)); throw e; }
    var out = [];
    stmts.forEach(function (s) {
      var saved = sub.items; sub.items = out;
      try { runStmt(s, sub); } catch (e) { if (e instanceof PsErr) { sub.errs.push(e.text); pc.err = e.text; } else throw e; } finally { sub.items = saved; }
    });
    sub.errs.forEach(function (e) { ctx.errs.push(e); });
    return out;
  };
  function parseErrText(ctx, e) {
    var src = ctx.src, at = Math.min(e.at, src.length), before = src.slice(0, at), ln = before.split('\n').length, ls = before.lastIndexOf('\n') + 1, le = src.indexOf('\n', at); if (le < 0) le = src.length;
    return (ctx.file ? 'At ' + ctx.file + ':' + ln + ' char:' + (at - ls + 1) : 'At line:' + ln + ' char:' + (at - ls + 1)) + '\n+ ' + src.slice(ls, le) + '\n+ ' + pad('', at - ls) + '~\n' + wrapText(e.msg, WRAP) +
      '\n    + CategoryInfo          : ParserError: (:) [], ParentContainsErrorRecordException\n    + FullyQualifiedErrorId : ' + e.id;
  }
  /* A whole command typed at PS C:\...> (once it is complete): parsed, run a statement at a time, and laid out. */
  PC.prototype.psLine = function (text) {
    var frame = this.shells[this.shells.length - 1], ctx = new Ctx(this, frame.scope, text, null), stmts, blocks = [], k;
    this.line = text;
    try { stmts = psParse(text); } catch (e) { if (e instanceof PsSyntax) { var t = parseErrText(ctx, e); this.err = t; return t + '\n'; } throw e; }
    for (k = 0; k < stmts.length; k++) {
      var out = []; ctx.errs = []; ctx.items = out;
      try { runStmt(stmts[k], ctx); } catch (e) { if (e instanceof PsErr) { ctx.errs.push(e.text); this.err = e.text; } else throw e; }
      if (ctx.errs.length) blocks.push(ctx.errs.join('\n\n') + '\n');
      if (out.length) blocks.push(outDefault(out));
      if (ctx.ask || this.closed || this.shells[this.shells.length - 1] !== frame) break;
    }
    return blocks.join('\n');
  };
  /* What each PowerShell command does, for the help sheet. */
  var PSMAN = {
    'powershell': 'powershell: start Windows PowerShell in this window. `exit` comes back to Command Prompt', 'cmd': 'cmd: start Command Prompt inside PowerShell. `exit` comes back',
    'Get-Command': 'Get-Command: find commands\nGet-Command -Noun Service  every command for services', 'Get-Help': 'Get-Help: what a command is for\nGet-Help Get-Service',
    'Get-Service': 'Get-Service: the services, and whether each is running\nGet-Service Spooler  one service', 'Start-Service': 'Start-Service: start a service. Needs an administrator',
    'Stop-Service': 'Stop-Service: stop a service. Needs an administrator', 'Restart-Service': 'Restart-Service Spooler: stop a service and start it again. Needs an administrator',
    'Get-Process': 'Get-Process: the programs running\nGet-Process -Name EXCEL  one program, by its name without .exe', 'Stop-Process': 'Stop-Process -Name EXCEL: end a program, at once\nStop-Process -Id 8840  by its number',
    'Select-Object': 'Select-Object: keep some properties, or some objects\nSelect-Object Name, Status\nSelect-Object -First 5', 'Where-Object': 'Where-Object: keep the objects that pass a test\nWhere-Object Status -eq Stopped',
    'Sort-Object': 'Sort-Object: put the objects in order\nSort-Object WS -Descending  biggest first', 'Format-Table': 'Format-Table: lay it out as a table, with the columns you name\nFormat-Table Name, Status -AutoSize',
    'Format-List': 'Format-List: one property to a line\nFormat-List *  every property', 'Measure-Object': 'Measure-Object: count them', 'ForEach-Object': 'ForEach-Object: run a block for each object, with $_ standing for it',
    'Get-ComputerInfo': 'Get-ComputerInfo -Property OsName, CsModel: facts about the PC', 'Get-CimInstance': 'Get-CimInstance Win32_OperatingSystem: Windows’ own record of itself, such as LastBootUpTime',
    'Get-Volume': 'Get-Volume -DriveLetter C: the drive, its size and the space left', 'Get-NetIPConfiguration': 'Get-NetIPConfiguration: the address, gateway and DNS server, like ipconfig',
    'Get-NetAdapter': 'Get-NetAdapter: the network adapter, and whether it’s Up, Disconnected or Disabled', 'Enable-NetAdapter': 'Enable-NetAdapter -Name Ethernet: switch a disabled adapter back on. Needs an administrator',
    'Test-Connection': 'Test-Connection: ping, the PowerShell way\nTest-Connection 192.168.1.1 -Count 2\n-Quiet  just True or False', 'Test-NetConnection': 'Test-NetConnection files -Port 445: whether a service answers on its port',
    'Resolve-DnsName': 'Resolve-DnsName: ask DNS for a name’s address\n-Server 1.1.1.1  ask a different server', 'Clear-DnsClientCache': 'Clear-DnsClientCache: forget the names the PC remembers, like ipconfig /flushdns',
    'net use': 'net use S: \\\\files\\Shared: map a drive letter to a shared folder\nnet use  list them\nnet use S: /delete  remove one', 'New-PSDrive': 'New-PSDrive -Name S -PSProvider FileSystem -Root \\\\files\\Shared -Persist: map a drive',
    'Get-SmbMapping': 'Get-SmbMapping: the mapped drives', 'Get-PSDrive': 'Get-PSDrive: every drive PowerShell knows', 'Get-Printer': 'Get-Printer: the printers', 'Get-PrintJob': 'Get-PrintJob -PrinterName "Office printer": what’s waiting to print',
    'Remove-PrintJob': 'Remove-PrintJob -PrinterName "Office printer" -ID 2: take a job out of the queue', 'Get-ExecutionPolicy': 'Get-ExecutionPolicy: whether scripts may run\n-List  for every scope',
    'Set-ExecutionPolicy': 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser: let your own scripts run', 'script': '.\\name.ps1: run a script in this folder. The .\\ is needed',
    'Set-Content': 'Set-Content: write a file\nSet-Content notes.txt "a line"', 'Add-Content': 'Add-Content: add lines to the end of a file', 'Get-Content': 'Get-Content: show what’s in a file', 'Write-Host': 'Write-Host: print a message',
    'Get-ChildItem': 'Get-ChildItem (dir): the files and folders here', 'Out-File': 'Out-File report.txt: save what would be shown in a file\n-Append  add to the end instead', 'Set-Location': 'Set-Location (cd): move to another folder', 'Test-Path': 'Test-Path: True if that file, folder or drive is there'
  };

  /* ── setting up a step's PC ── */
  PC.prototype.prepare = function (setup) {
    var s = this, lines = String(setup || '').split('\n'), i, line, m, admin = false, cd = null, ps = false;
    this.admin = true;
    for (i = 0; i < lines.length; i++) {
      line = lines[i].trim(); if (!line || /^rem\b|^::/i.test(line)) continue;
      if (line === '@admin') { admin = true; continue; }
      if ((m = /^@cd\s+(.+)$/.exec(line))) { cd = m[1]; continue; }
      if (line === '@unplug') { this.net.cable = false; continue; }
      if (line === '@ps') { ps = true; continue; }
      if (line === '@nic off') { this.nic = false; continue; }
      if ((m = /^@map\s+([A-Za-z]):?\s+(\\\\\S+)$/.exec(line))) { this.maps[m[1].toUpperCase()] = { root: m[2].replace(/\\$/, ''), how: 'net' }; continue; }
      if ((m = /^@policy\s+(\w+)$/.exec(line))) { this.policy.CurrentUser = m[1]; continue; }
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
    if (ps) {      // the window is PowerShell: powershell.exe in place of cmd.exe
      this.shells = [{ sh: 'ps', scope: new Scope() }];
      this.procs = this.procs.filter(function (p) { return !(p.n === 'cmd.exe' && p.term); }).concat([{ n: 'powershell.exe', pid: 9132, s: 'Console', mem: 81236, win: false, hung: false, user: false, term: true, boot: false }]);
    }
    this.used0 = this.used(); this.err = null; this.keys = []; this.pending = null; this.start = shape(this);
  };

  /* Runs the learner's lines. An answer to a question (Y or N, a password) goes on the question's line; a password isn't shown.
     opts.live: the lines are a Command Prompt session so far, not a finished script (the app's terminal runs the whole session again at
     each Enter). Then the screen always ends with what the next line will be typed after: the prompt, or the question a command is
     waiting on (`ask`; `hide` if the answer is a password). A restart or shutdown that is counting down stays waiting (`pend`: r or s),
     where a script's end plays it; and `err` is the last line's alone. */
  function run(code, opts) {
    var sim = new PC(), screen = [], outs = [], said = [], lines = String(code || '').split('\n'), i, line, out, hidden, end, live = !!(opts && opts.live), buf = null;
    /* Command Prompt leaves a blank line before its prompt, and PowerShell doesn't: each entry on the screen keeps what goes before it. */
    var sepNow = function () { return sim.ps() ? '\n' : '\n\n'; };
    var enter = function (prompt, sep, shown, text) {
      var ps = sim.ps();
      sim.cleared = false;
      out = sim.exec(text);
      if (sim.cleared) { screen = []; return; }
      outs.push(out || ''); said.push(ps ? /^\s*(echo|write|write-output|write-host)\b|^\s*["'@]/i.test(text) : /^\s*echo\b/i.test(text));
      screen.push({ t: prompt + shown + (out ? '\n' + out : ''), sep: sep });
    };
    sim.prepare(opts && opts.setup);
    for (i = 0; i < lines.length; i++) {
      line = lines[i].replace(/^\s+|\s+$/g, '');
      if (sim.closed) break;
      if (buf) {        // a PowerShell command carried on at >>: every line is part of it, an empty one too
        buf.lines.push(lines[i].replace(/\s+$/, ''));
        if (psOpen(buf.lines.join('\n'))) continue;
        if (live) sim.err = null;
        enter(buf.prompt, buf.sep, buf.lines.join('\n>> '), buf.lines.join('\n')); buf = null; continue;
      }
      if (live && line) sim.err = null;
      if (sim.pending && screen.length) {
        if (!line && !sim.pending.blank) continue;
        hidden = !!sim.pending.hide;
        out = sim.exec(line);
        screen[screen.length - 1].t += (hidden ? '' : line) + (out ? (/^\n/.test(out) || hidden ? '' : '\n') + out : '');
        outs.push(out || ''); said.push(true); continue;
      }
      if (!line) continue;
      var prompt = sim.prompt(), sep = sepNow();
      if (sim.ps() && psOpen(line)) { buf = { lines: [line], prompt: prompt, sep: sep }; continue; }
      enter(prompt, sep, line, line);
    }
    if (buf) screen.push({ t: buf.prompt + buf.lines.join('\n>> '), sep: buf.sep });
    if (sim.sys.pend && !sim.closed && !live && !buf) { end = sim.sys.pend === 'r' ? sim.restart() : sim.switchOff(); screen.push({ t: end.replace('restarts', 'restarts when the time is up').replace('shuts down', 'shuts down when the time is up'), sep: '\n\n' }); }
    var text = screen.map(function (e, k) { return (k ? e.sep : '') + e.t; }).join('');
    if (buf) text += '\n>> ';
    else if ((screen.length || live) && !sim.closed && !sim.pending) text += (screen.length ? sepNow() : '') + sim.prompt();
    return { screen: text, err: buf ? null : sim.err, sim: sim, outs: outs, said: said, ask: live && !!sim.pending && !buf, hide: live && !!(sim.pending && sim.pending.hide), blank: live && !!(sim.pending && sim.pending.blank), closed: sim.closed, pend: live && !sim.closed && sim.sys.pend ? sim.sys.pend : '', more: buf ? buf.lines.length : 0 };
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
      cwd: low(sim.here(sim.canon(sim.cwd))), admin: sim.admin, closed: sim.closed,
      shell: sim.shells[sim.shells.length - 1].sh, nic: sim.nic, policy: sim.policy.CurrentUser + ' ' + sim.policy.LocalMachine, maps: (function () { var o = {}; keys(sim.maps).sort().forEach(function (L) { o[L] = low(sim.maps[L].root); }); return o; })() };
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var pidKey = function (p) { return p.n + '#' + p.pid; };
  function differ(got, want, start, where) {
    var k, i;
    if (got.closed && !want.closed) return got.shell === 'ps' || want.shell === 'ps' ? 'The window was closed before the end, so the rest didn’t run. `exit` in the window’s own shell closes it.' : 'Command Prompt was closed before the end, so the rest didn’t run. `exit`, or ending `cmd.exe`, closes the window.';
    if (got.shell !== want.shell && !got.closed) return want.shell === 'ps' ? 'You’re in Command Prompt at the end, and this is a job for PowerShell: `powershell` starts it.' : 'You’re still in PowerShell at the end. `exit` goes back to Command Prompt.';
    if (want.sys.boots > start.sys.boots && got.sys.boots < want.sys.boots) return got.sys.offs > start.sys.offs ? 'That shut the PC down rather than restarting it. With Fast Startup, which Windows turns on, a shut down doesn’t give Windows a fresh start: use `shutdown /r /t 0`.' : 'The PC hasn’t been restarted yet. `shutdown /r /t 0` restarts it straight away.';
    if (want.sys.boots === start.sys.boots && got.sys.boots > want.sys.boots) return 'Restarting the PC closed everything that was open, and this can be fixed without a restart.';
    if (want.sys.offs === start.sys.offs && got.sys.offs > want.sys.offs) return 'Shutting the PC down closed everything that was open, and this can be fixed without it.';
    /* programs */
    var gp = {}, wp = {}; got.procs.forEach(function (p) { gp[pidKey(p)] = p; }); want.procs.forEach(function (p) { wp[pidKey(p)] = p; });
    var ps = want.shell === 'ps';      // a PowerShell task (Level 2) names PowerShell's cmdlets
    for (k in gp) if (!wp[k] && !/^(notepad\.exe)#/.test(k)) { var p = gp[k]; return p.hung ? p.n + ' (PID ' + p.pid + ') is still there, and still not responding. ' + (ps ? '`Stop-Process -Name ' + p.n.replace(/\.exe$/i, '') + '` ends it at once.' : 'A stuck program can’t act on a polite request to close: add `/f` to end it by force.') : p.n + ' (PID ' + p.pid + ') is still running. End it with `' + (ps ? 'Stop-Process' : 'taskkill') + '`.'; }
    for (k in wp) if (!gp[k]) { var q = wp[k]; return /^(spoolsv\.exe)$/.test(q.n) ? 'The Print Spooler service isn’t running. `' + (ps ? 'Start-Service Spooler' : 'net start spooler') + '` starts it.' : q.n + ' (PID ' + q.pid + ') has been ended, and it wasn’t the problem. End only what’s asked for.'; }
    /* services and printing */
    for (k in want.svc) if (want.svc[k] !== got.svc[k]) return want.svc[k] ? 'A service that should be running is stopped: start it again with `' + (ps ? 'Start-Service ' : 'net start ') + k + '`.' : 'The ' + k + ' service should be stopped, with `' + (ps ? 'Stop-Service ' : 'net stop ') + k + '`.';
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
    if (got.nic !== want.nic) return want.nic ? 'The network adapter is still disabled. `Enable-NetAdapter -Name Ethernet`, as an administrator, switches it back on.' : 'The network adapter has been disabled, and it should be on.';
    for (k in want.maps) if (got.maps[k] !== want.maps[k]) return got.maps[k] ? k + ': is mapped to ' + got.maps[k] + ', and should be ' + want.maps[k] + '.' : 'There should be a drive ' + k + ': mapped to ' + want.maps[k] + '. `net use ' + k + ': ' + want.maps[k] + '` maps it.';
    for (k in got.maps) if (!want.maps[k]) return 'Drive ' + k + ': is mapped, and it shouldn’t be. `net use ' + k + ': /delete` removes it.';
    if (got.policy !== want.policy) { var wp = want.policy.split(' '), gp = got.policy.split(' '); return wp[0] !== gp[0] ? (wp[0] === 'Undefined' ? 'The execution policy was changed, and it should have been left alone.' : 'Your own execution policy should be ' + wp[0] + ': `Set-ExecutionPolicy ' + wp[0] + ' -Scope CurrentUser`, then answer `Y`.') : 'The policy for the whole PC was changed. Change the one for you alone, with `-Scope CurrentUser`.'; }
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
  var strip = function (code) { return String(code || '').split('\n').filter(function (l) { return !/^\s*(rem(\s|$)|::|#)/i.test(l); }).join('\n'); };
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
  /* PowerShell's errors (Level 2): the first line says what went wrong, and these say what to do. */
  var PSTIPS = [
    [/Suggestion \[3,General\]/, 'The script is in this folder, and PowerShell runs one from here only with `.\\` in front of its name.'],
    [/is not recognized as the name of a cmdlet/, 'PowerShell doesn’t know that command. Check the spelling: a cmdlet is a verb, a dash and a noun, such as `Get-Service`, and `Get-Command` finds them. Command Prompt’s own commands, such as `ver`, don’t work here.'],
    [/running scripts is disabled/, 'Scripts can’t run until the execution policy lets them. `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` lets your own scripts run.'],
    [/Cannot find any service/, 'No service has that name. `Get-Service` lists them all, by their short names, such as `Spooler`.'],
    [/Cannot find a process with the name/, 'Nothing running has that name. `Get-Process` lists what is, by name without `.exe`.'],
    [/Cannot bind parameter 'Id'/, 'A word on its own after `Stop-Process` is taken as an Id number. Put `-Name` before a name: `Stop-Process -Name EXCEL`.'],
    [/Cannot open .* service|Access denied|Access is denied|registry key|Run as administrator/, 'This needs PowerShell opened with Run as administrator, which asks for an administrator’s password first.'],
    [/lack of resources/, 'No reply came back in time. Windows PowerShell 5.1 words it oddly: it means the same as `Request timed out.`'],
    [/No such host is known|DNS name does not exist/, 'That name couldn’t be turned into an address. Check the spelling, then whether DNS is working.'],
    [/timeout period expired/, 'The DNS server didn’t answer. `Resolve-DnsName` with `-Server 1.1.1.1` asks another one.'],
    [/spooler service is not reachable/, 'The Print Spooler is stopped. `Start-Service Spooler`, as an administrator, starts it.'],
    [/A parameter cannot be found|is ambiguous/, 'That command has no option by that name. `Get-Help` and the command’s name says what it’s for.'],
    [/positional parameter cannot be found/, 'There’s a word too many. Text with a space in it needs quotes round it.'],
    [/Missing an argument for parameter|missing mandatory parameters/, 'An option needs a value after it.'],
    [/Cannot find path|Could not find a part of the path/, 'Nothing is there by that name. `Get-ChildItem` lists what’s in the folder.'],
    [/ParserError/, 'PowerShell couldn’t read the line. Check that brackets and quotes come in pairs.'],
    [/already exists/, 'There’s one already, by that name.']
  ];
  function friendly(err) {
    var m = String(err), i, lines = m.split('\n').filter(function (l) { return l.trim(); }), detail = lines[lines.length - 1] || m;
    if (/\+ FullyQualifiedErrorId|Suggestion \[3,General\]/.test(m)) {
      var first = /^At (line:|\S+:)\d+ char/.test(lines[0]) ? lines.filter(function (l) { return !/^(At |\+ )/.test(l) && !/^ {4}\+/.test(l); })[0] : lines[0];
      for (i = 0; i < PSTIPS.length; i++) if (PSTIPS[i][0].test(m)) return { name: 'Windows said no', line: null, detail: (first || detail).trim(), tip: PSTIPS[i][1] };
      return { name: 'Windows said no', line: null, detail: (first || detail).trim(), tip: 'Read the first line of what PowerShell printed. It says what went wrong.' };
    }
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
  keys(PSMAN).forEach(function (k) { MAN[k] = PSMAN[k]; });
  function help(sol, setup) { var r = run(sol, { setup: setup }), out = []; r.sim.keys.forEach(function (k) { if (MAN[k]) out.push(MAN[k]); }); return out; }
  function words_() { return ['dir', 'cd ', 'cd ..', 'type ', 'copy ', 'move ', 'del ', 'mkdir ', 'ipconfig', 'ipconfig /all', 'ping ', 'nslookup ', 'tasklist', 'taskkill /im ', 'net user', 'sfc /scannow', 'chkdsk', 'shutdown /r /t 0']; }
  return { run: run, check: check, goal: goal, friendly: friendly, help: help, words: words_, shape: shape, differ: differ, PC: PC };
})();
if (typeof module !== 'undefined') module.exports = LOOP_WIN;
