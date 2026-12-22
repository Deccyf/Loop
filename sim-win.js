/* The practice Windows PC for the IT support course (lang 'win') and the PowerShell course (lang 'ps'): OFFICE-PC14, a Windows 11 Pro desktop in a small office, with a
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
   For the PowerShell course (LOOP_WIN.ps is this same PC, opened in PowerShell with the course's own help):
     @lang                       that help: Get-Help with examples, and the language itself in "Help with the commands"
     @files                      eleven files of several kinds and sizes in Downloads
     @text PATH | [dd/mm/yyyy hh:mm |] TEXT\nMORE   a text file, with a date if one is given (\\n is a backslash and an n)
     @script NAME.ps1 [ARGS]     the learner's code is that script: saved in the folder they are in, and run from there
     @script NAME.ps1 > COMMAND  the same, but once it's saved that command is run, not the script (Invoke-Pester, say)
     @bikes                      bikes.csv and trips.csv, the town's bike hire, in the user's folder
     @pester, @analyzer          Pester, or PSScriptAnalyzer, already installed for the user
     @shelf [office]             a folder for modules on the file server, and registered here as the repository Office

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
  function F(name, size, o) { var f = { n: name, d: false, size: size, text: null, t: (o && o.t) || '14/03/2025  10:25', h: !!(o && o.h), s: !!(o && o.s) }; if (o && o.text !== undefined) { f.text = o.text; f.size = bytes(o.text); } else f.hid = name + ':' + size; return f; }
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
    this.l3();          // Level 3: permissions, groups, shares, the registry, tasks, event logs, updates, restore points, backups
    this.l4();          // Level 4: Defender, System Restore, the firewall, BitLocker, a domain, Remote Desktop's rules, Wi-Fi
    this.l5();          // Level 5: its name, the programs winget keeps, the office's other PCs, crashes, the disk's health
  }
  PC.prototype.work9 = 0;      // seconds of work done so far, for Measure-Command
  PC.prototype.key = function (k) { if (this.keys.indexOf(k) < 0) this.keys.push(k); };
  PC.prototype.fail = function (msg) { if (!this.err) this.err = this.prompt() + this.line + '\n' + msg; return msg; };
  PC.prototype.who = function () { return this.admin ? 'ITAdmin' : 'Sam'; };
  PC.prototype.home = function () { return this.admin ? ['C:', 'WINDOWS', 'system32'] : ['C:', 'Users', 'Sam']; };
  PC.prototype.prompt = function () { if (this.shells[this.shells.length - 1].remote) return this.rprompt(); return this.ps() ? 'PS ' + (/^\\\\/.test(this.cwd[0]) ? 'Microsoft.PowerShell.Core\\FileSystem::' + this.here(this.cwd).replace(/\\$/, '') : this.here(this.cwd)) + '> ' : this.here(this.cwd) + '>'; };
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
    for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.a) return true; }
    return parts.length > 1 && this.customAcl(parts) ? !this.rights(parts).r : false;
  };
  PC.prototype.guarded = function (parts) {          // places only an administrator can change
    if (this.admin) return false;
    var n = this.root(parts), i; for (i = 1; i < parts.length; i++) { n = n && n.d ? n.k[low(parts[i])] : null; if (n && n.s) return true; }
    return parts.length > 1 && this.customAcl(parts) ? !this.rights(parts).w : false;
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
    var me = this, v = { userprofile: 'C:\\Users\\' + this.who(), username: this.who(), computername: HOST, logonserver: '\\\\' + (this.dom ? 'DC01' : HOST), userdomain: this.dom ? NETBIOS : HOST, temp: 'C:\\Users\\' + this.who() + '\\AppData\\Local\\Temp', tmp: 'C:\\Users\\' + this.who() + '\\AppData\\Local\\Temp',
      systemroot: 'C:\\WINDOWS', windir: 'C:\\WINDOWS', homedrive: 'C:', homepath: '\\Users\\' + this.who(), systemdrive: 'C:', date: TODAY, appdata: 'C:\\Users\\' + this.who() + '\\AppData\\Roaming', localappdata: 'C:\\Users\\' + this.who() + '\\AppData\\Local' };
    return s.replace(/%([A-Za-z_]+)%/g, function (m, k) { return k.toLowerCase() === 'cd' ? me.here(me.cwd) : v[k.toLowerCase()] !== undefined ? v[k.toLowerCase()] : m; });
  };

  /* Runs one line typed at the prompt; returns what it prints. */
  PC.prototype.exec = function (line) {
    HOST = this.name;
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

  var GUI = { notepad: 'notepad.exe', 'notepad.exe': 'notepad.exe', taskmgr: 'Task Manager', 'taskmgr.exe': 'Task Manager', control: 'Control Panel', explorer: 'File Explorer', 'services.msc': 'Services', 'devmgmt.msc': 'Device Manager', 'eventvwr': 'Event Viewer', 'eventvwr.msc': 'Event Viewer', 'ncpa.cpl': 'Network Connections', cleanmgr: 'Disk Cleanup', msinfo32: 'System Information', mstsc: 'Remote Desktop Connection', winver: 'About Windows', 'compmgmt.msc': 'Computer Management', 'lusrmgr.msc': 'Local Users and Groups',
    rstrui: 'System Restore', regedit: 'Registry Editor', 'gpedit.msc': 'Local Group Policy Editor', 'taskschd.msc': 'Task Scheduler', 'sysdm.cpl': 'System Properties', 'fsmgmt.msc': 'Shared Folders' };
  var REAL = /^(arp|netstat|getmac|route|netsh|pathping|wmic|robocopy|xcopy|attrib|icacls|gpupdate|gpresult|diskpart|bcdedit|reg|where|set|path|tree|fc|compact|cipher|format|label|vol|driverquery|schtasks|start|runas|pushd|popd|title|color|prompt|doskey|chcp|assoc|ftype|mklink|subst|replace|time|date|pause|call|for|if|goto|shift|setlocal|endlocal|verify|openfiles|recover|print|comp|more|sort|find|findstr|msiexec|winget|curl|tar|ssh|wsl|bitsadmin|certutil|cscript|wscript|klist|w32tm|qwinsta|quser|logoff|mountvol|fsutil|defrag|cleanmgr|sigverif|systemreset|powercfg)$/i;

  PC.prototype.cmd = function (seg) {
    var em = /^\s*echo(?:([\s.:\/])(.*))?$/i.exec(seg);
    if (em) { this.key('echo'); return !em[1] || (/\s/.test(em[1]) && !em[2].trim()) ? 'ECHO is on.' : em[1] === '/' && em[2] === '?' ? 'Displays messages, or turns command-echoing on or off.\n\n  ECHO [ON | OFF]\n  ECHO [message]' : em[2]; }
    var w = words(seg), first = w[0] || '', m;
    if (!first) return '';
    if (/^[A-Za-z]:$/.test(first) && w.length === 1) { var L = first.charAt(0).toUpperCase(); if (L !== 'C' && !this.maps[L]) return this.fail('The system cannot find the drive specified.'); if (L !== this.cwd[0].charAt(0)) this.cwd = [L + ':']; return ''; }
    if ((m = /^(cd|chdir|dir|md|mkdir|del|erase|type|copy|move|rd|rmdir|ver|cls)([\\\/.].*)$/i.exec(first))) { w.splice(0, 1, m[1], m[2]); first = m[1]; }
    var c = low(first), args = w.slice(1), sw = args.filter(function (x) { return /^\/./.test(x); }).map(low), rest = args.filter(function (x) { return !/^\/./.test(x); });
    if (sw.indexOf('/?') >= 0 && c !== 'echo' && !/^(icacls|reg|gpresult|gpupdate|schtasks|robocopy|manage-bde|dsregcmd|netsh)$/.test(c)) return this.usage(c, first);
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
      case 'whoami': this.key('whoami'); return this.whoAmI();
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
      case 'icacls': return this.icacls(args);
      case 'reg': return this.regCmd(args);
      case 'gpresult': return this.gpresult(args);
      case 'gpupdate': return this.gpupdate(args);
      case 'schtasks': return this.schtasks(args);
      case 'robocopy': return this.robocopy(args);
    }
    var l4 = l4cmd(c); if (l4) return this[l4](args);       // Level 4: manage-bde, dsregcmd, netsh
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
    var r = (parts || at || this.cwd)[0], vol = r === 'C:' ? ' Volume in drive C is Windows\n Volume Serial Number is 6E2A-91C4\n' : ' Volume in drive ' + r.replace(/:$/, '') + ' is ' + SHARE_VOL.label + '\n Volume Serial Number is ' + SHARE_VOL.serial + '\n';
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
      else { var c = copy(f); c.n = name; delete c.acl; delete c.prot; delete c.custom; ddir.k[low(name)] = c; }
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
      var n = me.c, i; for (i = 1; i < parts.length; i++) { var k = low(parts[i]); if (!n.k[k]) { n.k[k] = D(parts[i], [], { t: TODAY + '  ' + NOW }); n.k[k].owner = me.admin ? ADMN : HOST + '\\' + me.who(); } n = n.k[k]; if (!n.d) { out.push(me.fail('The system cannot find the path specified.')); return; } }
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
    if (ip.indexOf(LAN) === 0) return this.mach(ip) && !n.down[ip] ? 'ok' : 'unreach';
    if (n.down['192.168.1.1']) return 'unreach';
    if (!n.inet || !MACHINES[ip] || n.down[ip]) return 'timeout';
    return 'ok';
  };
  PC.prototype.dnsServer = function () { return this.dom ? DCIP : '192.168.1.1'; };
  /* Asks a DNS server: { ip } or { nx } or { timeout } or { fail } */
  PC.prototype.ask = function (name, server) {
    var n = this.net;
    if (this.reach(server) !== 'ok') return { timeout: true };
    if (this.dom && server === DCIP && DOMNAMES[name]) return { ip: DOMNAMES[name], local: true };     // Level 4: the domain's own names
    if (server === '192.168.1.1' || (this.dom && server === DCIP)) {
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
      L.push(dhcp ? dotted('DNS Servers', this.dnsServer()) : dotted('DNS Servers', 'fec0:0:0:ffff::1%1') + '\n' + pad('', 39) + 'fec0:0:0:ffff::2%1\n' + pad('', 39) + 'fec0:0:0:ffff::3%1');
      L.push(dotted('NetBIOS over Tcpip', 'Enabled'));
    }
    return L.join('\n');
  };
  PC.prototype.ipShow = function (all) {
    var head = '\nWindows IP Configuration\n\n';
    if (all) head += [dotted('Host Name', HOST), dotted('Primary Dns Suffix'), dotted('Node Type', 'Hybrid'), dotted('IP Routing Enabled', 'No'), dotted('WINS Proxy Enabled', 'No'), dotted('DNS Suffix Search List', this.net.mode === 'dhcp' && this.net.cable ? SUFFIX : '')].join('\n') + '\n\n';
    else head += '\n';
    if (!this.nic) return head.replace(/\n+$/, '');      // a disabled adapter isn't listed at all
    return head + this.adapter(all) + this.wifiBlock(all);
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
    var ip = look.ip, res = this.reach(ip), m = this.mach(ip) || MACHINES['127.0.0.1'], me = this.myIp(), out = ['', 'Pinging ' + (look.name ? look.name + ' [' + ip + ']' : ip) + ' with ' + size + ' bytes of data:'], got = 0, times = [];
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
      row('OS Configuration:', this.dom ? 'Member Workstation' : 'Standalone Workstation'), row('OS Build Type:', 'Multiprocessor Free'), row('Registered Owner:', 'Sam'), row('Registered Organization:', 'N/A'),
      row('Product ID:', '00330-80000-00000-AA412'), row('Original Install Date:', '14/03/2025, 10:22:41'), row('System Boot Time:', this.sys.boot), row('System Manufacturer:', 'Dell Inc.'),
      row('System Model:', 'OptiPlex 7010'), row('System Type:', 'x64-based PC'), row('Processor(s):', '1 Processor(s) Installed.'), pad('', 27) + '[01]: Intel64 Family 6 Model 183 Stepping 1 GenuineIntel ~2100 Mhz',
      row('BIOS Version:', 'Dell Inc. 1.14.0, 12/06/2025'), row('Windows Directory:', 'C:\\WINDOWS'), row('System Directory:', 'C:\\WINDOWS\\system32'), row('Boot Device:', '\\Device\\HarddiskVolume1'),
      row('System Locale:', 'en-gb;English (United Kingdom)'), row('Input Locale:', 'en-gb;English (United Kingdom)'), row('Time Zone:', '(UTC+00:00) Dublin, Edinburgh, Lisbon, London'),
      row('Total Physical Memory:', '16,084 MB'), row('Available Physical Memory:', comma(f) + ' MB'), row('Virtual Memory: Max Size:', '18,516 MB'), row('Virtual Memory: Available:', comma(f + 692) + ' MB'),
      row('Virtual Memory: In Use:', comma(18516 - f - 692) + ' MB'), row('Page File Location(s):', 'C:\\pagefile.sys'), row('Domain:', this.dom ? DOMAIN : 'WORKGROUP'), row('Logon Server:', '\\\\' + (this.dom ? 'DC01' : HOST)),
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
    if ((sub === 'user' || sub === 'users') && rest.some(function (x) { return /^\/domain$/i.test(x); })) return this.netUserDom(rest);     // Level 4
    if (sub === 'user' || sub === 'users') return this.netUser(rest);
    if (sub === 'localgroup') return this.netGroup(rest);
    if (sub === 'accounts') { this.key('net accounts'); var r = function (k, v) { return pad(k, 54) + v; };
      return [r('Force user logoff how long after time expires?:', 'Never'), r('Minimum password age (days):', '0'), r('Maximum password age (days):', '42'), r('Minimum password length:', '0'), r('Length of password history maintained:', 'None'), r('Lockout threshold:', '10'), r('Lockout duration (minutes):', '10'), r('Lockout observation window (minutes):', '10'), r('Computer role:', 'WORKSTATION'), 'The command completed successfully.'].join('\n'); }
    if (sub === 'helpmsg') return MISSING;
    if (sub === 'use') return this.netUse(rest);
    if (sub === 'share') return this.netShare(rest);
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
    if (!rest.length) { this.key('net localgroup'); return '\nAliases for \\\\' + HOST + '\n\n' + new Array(80).join('-') + '\n' + keys(GROUPS).map(function (k) { return '*' + GROUPS[k][0]; }).concat(keys(this.lgroups).map(function (k) { return '*' + me.lgroups[k].n; })).sort().join('\n') + '\n' + DONE; }
    if (!GROUPS[low(rest[0])]) { var own = this.ownGroup(rest, sw); if (own !== null) return own; }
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
    this.sys.boots++; this.sys.boot = TODAY + ', 09:16:02'; this.sys.pend = false; this.cwd = this.home(); this.l4boot();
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

  /* Is a command still open (so the console asks for more at >>)? It is when what's missing would come after the end: an open bracket or
     quote, a pipe, an operator with nothing after it, a try with no catch. A mistake that more typing can't mend is an error at once. */
  function psOpen(t) {
    if (/(^|[^`])(``)*`$/.test(t)) return true;
    try { psParse(t); } catch (e) { if (!(e instanceof PsSyntax)) throw e; return !!e.more; }
    return false;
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
        if (c === '<' && src.charAt(i + 1) === '#') { var ce = src.indexOf('#>', i + 2), cs = i; i = ce < 0 ? n : ce + 2; if (ce < 0) bad('The terminator \'#>\' is missing from the multiline comment.', 'MissingTerminatorMultiLineComment', cs, n - cs); continue; }
        if (c === '#') { while (i < n && src.charAt(i) !== '\n') i++; continue; }
        return;
      }
    };
    var tokAt = function () { var m = /^(?:&&|\|\||"(?:[^"`]|`[\s\S]|"")*"?|'(?:[^']|'')*'?|\$[\w:]+|\$\{[^}]*\}|[(){}\[\];,|&]|[^\s|;(){},\[\]&]+)/.exec(rest()); return m ? m[0] : peek(); };
    /* Something's missing: PowerShell points just after the last thing that was there. Something's in the way: it points at that. */
    var aft = function () { var j = i; while (j > 0 && /\s/.test(src.charAt(j - 1))) j--; return j; };
    var bad = function (msg, id, at, len) { var e = new PsSyntax(msg, at === undefined ? aft() : at, id); if (id === 'WaitForParam') e.id = 'UnexpectedAttribute'; e.len = len || 1; e.more = Math.max(i, at || 0) >= n && (!NEVER.test(id) || msg.indexOf('\',\'') > 0) || id === 'WhitespaceBeforeHereStringFooter'; throw e; };
    var NEVER = /^(UnexpectedToken|UnexpectedAttribute|ExpressionsMustBeFirstInPipeline|EndSquareBracketExpectedAtEndOfAttribute|MissingExpression|MissingFileSpecification|ParameterRequiresArgument)$/;      // no more typing after these: they are mistakes already
    var odd = function () {
      amp(); var q = /^[^\s|;(){},\[\]&'"$]+(?=['"])/.exec(rest()), t = i; if (q) { i += q[0].length; if (peek() === '"') dquote(); else squote(); i = t; }      // 'it's': the quote after the s opens another string
      t = tokAt(); bad('Unexpected token \'' + t + '\' in expression or statement.', 'UnexpectedToken', i, t.length);
    };
    var amp = function () {      // PowerShell 7 has && and ||; Windows PowerShell keeps them for later
      if (/^(&&|\|\|)/.test(rest())) bad('The token \'' + src.substr(i, 2) + '\' is not a valid statement separator in this version.', 'InvalidEndOfLine', i, 2);
      if (peek() === '&') bad('The ampersand (&) character is not allowed. The & operator is reserved for future use; wrap an ampersand in double quotation marks ("&") to pass it as part of a string.', 'AmpersandNotAllowed', i);
      if (peek() === '<' && peek(1) !== '#') bad('The \'<\' operator is reserved for future use.', 'RedirectionNotSupported', i);
    };
    var shut = function (msg, id) { if (peek() === ')') { i++; return; } if (i < n && !/[;}|\n]/.test(peek())) odd(); bad(msg, id); };
    var STARTS = /^(?:[$'"(\[{!,]|@[('"{]|\.?\d|\+|-(?![A-Za-z])|-(?:not|join|[ic]?split)(?![\w-]))/i;
    var need = function (op, f) { ws(true); if (!STARTS.test(rest())) bad('You must provide a value expression following the \'' + op + '\' operator.', 'ExpectedValueExpression'); return f(); };
    var alone = function (op, f) { if (!STARTS.test(rest())) bad('Missing expression after unary operator \'' + op + '\'.', 'MissingExpressionAfterOperator'); return f(); };
    var comma9 = function (what) { ws(true); if (!STARTS.test(rest())) bad('Missing expression after \'' + (what || ',') + '\'.', 'MissingExpressionAfterToken'); };
    var FORM = '\nThe correct form is: foreach ($a in $b) {...}', CURLY = 'Missing closing \'}\' in statement block or type definition.', LEFT = 'The assignment expression is not valid. The input to an assignment operator must be an object that is able to accept assignments, such as a variable or a property.';
    function statements(close) {
      var open = Math.max(0, src.lastIndexOf('{', i - 1)), list = [];
      for (;;) {
        ws(true); while (peek() === ';') { i++; ws(true); }
        if (i >= n || close && peek() !== close && ')}'.indexOf(peek()) >= 0) { if (close === '}') bad(CURLY, 'MissingEndCurlyBrace', open); if (close) bad('Missing closing \')\' in subexpression.', 'MissingEndParenthesisInSubexpression'); return list; }
        if (close && peek() === close) { i++; return list; }
        if (')}'.indexOf(peek()) >= 0) odd();
        list.push(statement()); if (/^(class|enum)$/.test(list[list.length - 1].k)) list.types9 = true;
        ws(false); var c = peek();
        if (c === ';' || c === '\n') { i++; continue; }
        if ((close && ')}'.indexOf(c) >= 0) || i >= n || /^(param|function|if|foreach|try|while|for|do|switch|part6|class|enum|using)$/.test(list[list.length - 1].k)) continue;      // a block ends itself
        odd();
      }
    }
    var BODY = { try: ['The Try statement is missing its statement block.', 'MissingTryStatementBlock'], catch: ['The Catch block is missing its statement block.', 'MissingCatchHandlerBlock'], finally: ['The Finally block is missing its statement block.', 'MissingFinallyStatementBlock'],
      else: ['Missing statement block after \'else\' keyword.', 'MissingStatementBlockAfterElse'], switch: ['Missing statement block in switch statement clause.', 'MissingSwitchStatementClause'], foreach: ['Missing statement body in foreach loop.' + FORM, 'MissingForeachStatement'] };
    function block(what) {
      ws(true);
      if (peek() !== '{') { if (typeof what === 'function') what(); bad(BODY[what] ? BODY[what][0] : 'Missing statement body in ' + what + ' loop.', BODY[what] ? BODY[what][1] : 'MissingLoopStatement'); }
      i++; var save = nest; nest = 0; var b = statements('}'); nest = save; return b;
    }
    function statement() {
      var at = i, m;
      if (/^foreach(?![\w-])/i.test(rest())) {
        i += 7; ws(false); if (peek() !== '(') bad('Missing opening \'(\' after keyword \'foreach\'.', 'MissingOpenParenthesisAfterKeyword'); i++; nest++; ws(true);
        m = /^\$([A-Za-z_]\w*)/.exec(rest()); if (!m) bad('Missing variable name after foreach.' + FORM, 'MissingVariableNameAfterForeach');
        i += m[0].length; ws(true);
        if (!/^in\b/i.test(rest())) bad('Missing \'in\' after variable in foreach loop.' + FORM, 'MissingInInForeach');
        i += 2; ws(true); if (i >= n || peek() === ')') bad('Missing expression in foreach loop.' + FORM, 'MissingForeachExpression'); var coll = pipeline(); ws(true);
        shut('Missing closing \')\' after expression part of foreach loop.' + FORM, 'MissingEndParenthesisAfterForeach'); nest--;
        return { k: 'foreach', v: m[1], coll: coll, body: block('foreach'), at: at };
      }
      if (/^if(?![\w-])/i.test(rest())) {
        var arms = [], els = null, kw9 = 'if';
        i += 2;
        for (;;) {
          var cond = cond5(kw9), end9 = i - 1;
          arms.push({ cond: cond, body: block(function () { bad('Missing statement block after ' + kw9 + ' ( condition ).', 'MissingStatementBlock', end9); }) });
          var save = i; ws(true);
          if (/^elseif(?![\w-])/i.test(rest())) { i += 6; kw9 = 'elseif'; continue; }
          if (/^else(?![\w:-])/i.test(rest())) { i += 4; els = block('else'); break; }
          i = save; break;
        }
        return { k: 'if', arms: arms, els: els, at: at };
      }
      var s5 = statement5(at); if (s5) return s5;
      return { k: 'pipe', els: pipeline(), at: at };
    }
    /* What Level 5's scripts are made of: functions with parameters, try and catch, the other loops, and every kind of assignment. */
    var end5 = function () { ws(false); var c = peek(); return i >= n || c === ';' || c === '\n' || c === '}' || c === ')'; };
    var SWITCH9 = function () { bad('A switch statement must have one of the following:  \'-file file_name\' or \'( expression )\'.', 'PipelineValueRequired'); };
    var cond5 = function (what) {
      var isIf = /^(else)?if$/.test(what), none = function () { if (isIf) bad('Missing condition in if statement after \'' + what + ' (\'.', 'IfStatementMissingCondition'); if (what === 'switch') SWITCH9(); bad('Missing expression after \'' + what + '\' in loop.', 'MissingExpressionAfterKeyword'); };
      ws(false); if (peek() !== '(') { if (isIf) bad('Missing \'(\' after \'' + what + '\' in if statement.', 'MissingOpenParenthesisInIfStatement'); if (what === 'switch') SWITCH9(); bad('Missing opening \'(\' after keyword \'' + what + '\'.', 'MissingOpenParenthesisAfterKeyword'); }
      i++; nest++; ws(true); if (i >= n || peek() === ')') none(); var c = inner6(); ws(true);
      shut('Missing closing \')\' after expression in \'' + what + '\' statement.', 'MissingEndParenthesisAfterStatement'); nest--; return c;
    };
    /* What an attribute in front of a parameter says about it: where it may come from, and the rules for its value (the PowerShell course's Level 3). */
    function attr6(prm, what, text) {
      var list = function () { return (text.match(/"[^"]*"|'[^']*'|[^,\s]+/g) || []).map(function (x) { return x.replace(/^(['"])(.*)\1$/, '$2'); }); };
      if (what === 'parameter') { if (/valuefrompipeline(?!bypropertyname)(?!\s*=\s*\$false)/i.test(text)) prm.pipe = true; if (/valuefrompipelinebypropertyname(?!\s*=\s*\$false)/i.test(text)) prm.byProp = true; }
      else if (what === 'alias') prm.alias = list();
      else if (what === 'validaterange') prm.range = text.replace(/\[double\]/gi, '').split(',').map(Number);
      else if (what === 'validatepattern') prm.pat = list()[0];
      else if (what === 'validatenotnullorempty') prm.full = true;
      else if (what === 'validatecount') prm.count = text.split(',').map(Number);
    }
    function params5() {      // after the opening bracket
      var list = [], m; nest++;
      for (;;) {
        ws(true); if (peek() === ')') { i++; nest--; return list; }
        var prm = { t: null, must: false, adv: false, set: null, from: i };
        while (peek() === '[') { m = square9(prm); if (m === true) continue; i += m; ws(true); }
        m = /^\$([A-Za-z_]\w*)/.exec(rest()); if (!m) bad('Missing \')\' in function parameter list.', 'MissingEndParenthesisInFunctionParameterList');
        prm.v = m[1]; prm.at = i; i += m[0].length; ws(true);
        if (peek() === '=') { i++; comma9('='); var da = i; prm.def = logicNoComma(); prm.dt = src.slice(da, i).trim(); ws(true); }
        list.push(prm);
        if (peek() === ',') { i++; ws(true); if (i >= n || peek() === ')') comma9(); continue; }
        if (peek() !== ')') bad('Missing \')\' in function parameter list.', 'MissingEndParenthesisInFunctionParameterList');
      }
    }
    /* One pair of square brackets in front of a parameter, or of a class's property: its type, or a rule for it. Gives back how long it was. */
    function square9(prm) {
      var m;
          if ((m = /^\[([A-Za-z_][\w.]*)(?:\[([A-Za-z_][\w.]*)\])?(\[\])?\]/.exec(rest()))) { prm.t = low(m[1]); prm.gen = m[2] ? low(m[2]) : null; prm.many = !!m[3]; }
          else if (/^\[ValidateScript\(\s*\{/i.test(rest())) { i += /^\[ValidateScript\(\s*/i.exec(rest())[0].length; prm.adv = true; prm.test = sblock(); ws(true); if (!/^\)\]/.test(rest())) odd(); i += 2; ws(true); return true; }
          else if ((m = /^\[([A-Za-z]\w*)\(((?:"[^"]*"|'[^']*'|\[double\]|[^\]"'])*)\)\]/i.exec(rest()))) { attr6(prm, low(m[1]), m[2]); prm.adv = true; if (/^parameter$/i.test(m[1]) && /mandatory(?!\s*=\s*\$false)/i.test(m[2])) prm.must = true; if (/^validateset$/i.test(m[1])) prm.set = (m[2].match(/"[^"]*"|'[^']*'|[^,\s]+/g) || []).map(function (x) { return x.replace(/^['"]|['"]$/g, ''); }); }
          else type9();
      return m[0].length;
    }
    /* A square bracket that isn't a type, nor an attribute: say which part of it is missing. */
    function type9() {
      var m = /^\[[A-Za-z_][\w.]*(?:\[\]|\[[\w.,\s]*\])?/.exec(rest()), a = /^\[[A-Za-z_][\w.]*\s*\((?:"[^"]*"|'[^']*'|[^)\]"'])*/.exec(rest());
      if (!m) bad('Missing type name after \'[\'.', 'MissingTypename', i + 1);
      var o = i + rest().indexOf('(') + 1; i += (a || m)[0].length; if (a && peek() !== ')') bad('Missing closing \')\' in expression.', 'MissingEndParenthesisInExpression', o); if (a) i++;
      bad('Missing ] at end of attribute or type literal.', 'EndSquareBracketExpectedAtEndOfAttribute');
    }
    /* class Name { ... }: its properties, the functions that belong to it, and how a new one is made (the PowerShell course's Level 5). */
    function class9(name, base, at) {
      var c = { k: 'class', name: name, base: base || null, props: [], ctors: [], methods: [], at: at, whole: src }, save = nest, m, prm, me, mat, nat; nest = 0;
      var open = i - 1;
      for (;;) {
        ws(true); while (peek() === ';') { i++; ws(true); }
        if (i >= n) bad(CURLY, 'MissingEndCurlyBrace', open + 1);
        if (peek() === '}') { i++; nest = save; c.ctors.concat(c.methods).sort(function (a, b) { return a.at - b.at; }).forEach(function (x) { method9(x, c); }); return c; }
        prm = { t: null, must: false, adv: false, set: null }; mat = i;
        for (;;) {
          if ((m = /^(hidden|static)(?=[\s\[$])/i.exec(rest()))) { prm[low(m[1])] = true; i += m[0].length; ws(true); continue; }
          if (peek() !== '[') break; m = square9(prm); if (m === true) continue; i += m; ws(true);
        }
        if ((m = /^\$([A-Za-z_]\w*)/.exec(rest()))) {
          i += m[0].length; prm.v = m[1]; ws(false); if (c.props.some(function (p) { return low(p.v) === low(prm.v); })) { me = new PsSyntax('The member \'' + prm.v + '\' is already defined.', mat, 'MemberAlreadyDefined'); me.len = i - mat; throw me; }
          if (peek() === '=') { i++; ws(true); if (end5()) bad('You must provide a value expression following the \'=\' operator.', 'ExpectedValueExpression'); prm.def = { k: 'pipe9', p: pipeline() }; } c.props.push(prm); ws(false); if (!/[;}\n]/.test(peek())) bad('Missing \';\' or end-of-line in property definition.', 'MissingPropertyTerminator'); continue;
        }
        if (!(m = /^[A-Za-z_]\w*/.exec(rest()))) { if (prm.t) bad('Missing a property name or method definition.', 'IncompleteMemberDefinition'); odd(); }
        nat = i; i += m[0].length; ws(false); me = { v: m[0], t: prm.t, gen: prm.gen, many: prm.many, stat: !!prm.static, hid: !!prm.hidden, at: nat, whole: src };
        if (peek() !== '(') bad('Missing \'(\' in class method parameter list.', 'MissingMethodParameterList');
        i++; me.params = params5(); ws(true); me.ctor = low(me.v) === low(name) && !prm.t;
        if (me.ctor && (m = /^:\s*base\s*\(/i.exec(rest()))) { i += m[0].length; nest++; me.up = callArgs(); nest--; ws(true); }
        if (peek() !== '{') bad('Missing function body in function declaration.', 'MissingFunctionBody');
        me.sb = sblock(); (me.ctor ? c.ctors : c.methods).push(me);
      }
    }
    /* What PowerShell checks about a class's functions before any of it runs: variables of its own only, and an answer on every way out. */
    function method9(me, c) {
      var own = {}, prop = function (v) { return c.props.filter(function (p) { return low(p.v) === low(v); })[0]; }, bad = function (msg, at, id, len) { var e = new PsSyntax(msg, at, id); e.len = len; throw e; }, gives = !me.ctor && me.t && me.t !== 'void';
      'this _ psitem true false null args input matches error home pshome psscriptroot pscommandpath psversiontable pwd pid lastexitcode host executioncontext myinvocation profile ? erroractionpreference warningpreference verbosepreference foreach switch'.split(' ').forEach(function (v) { own[v] = true; });
      me.params.forEach(function (p) { own[low(p.v)] = true; });
      (function walk(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(walk); if (x.k === 'sb') return; if ((x.k === 'set' || x.k === 'foreach') && typeof x.v === 'string') own[low(x.v)] = true; keys(x).forEach(function (k) { walk(x[k]); }); })(me.sb.body);
      (function walk(x) {
        if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(walk); if (x.k === 'sb') return;
        if (x.k === 'set' && typeof x.v === 'string' && x.at !== undefined && prop(x.v)) bad('Cannot assign property, use \'' + (prop(x.v).static ? '[' + c.name + ']::' : '$this.') + prop(x.v).v + '\'.', x.at + src.slice(x.at).indexOf('$'), prop(x.v).static ? 'MissingTypeInStaticPropertyAssignment' : 'MissingThis', x.v.length + 1);
        if (x.k === 'var' && x.at !== undefined && !/:/.test(x.v) && !own[low(x.v)]) bad('Variable is not assigned in the method.', x.at, 'VariableNotLocal', x.v.length + 1);
        if (x.k === 'return' && !gives && x.val) bad('Invalid return statement within void method.', x.at, 'VoidMethodHasReturn', Math.max(1, src.slice(x.at, x.end).replace(/\s*(\n[\s\S]*)?$/, '').length));
        if (x.k === 'return' && gives && !x.val) bad('Invalid return statement within non-void method.', x.at, 'NonVoidMethodMissingReturnValue', 6);
        keys(x).forEach(function (k) { walk(x[k]); });
      })(me.sb.body);
      var ends = function (l) { return l.some(function (s) {
        if (s.k === 'return' || s.k === 'throw') return true;
        if (s.k === 'if') return !!s.els && ends(s.els) && s.arms.every(function (a) { return ends(a.body); });
        if (s.k === 'try') return !!s.fin && ends(s.fin) || ends(s.body) && s.catches.every(ends);
        if (s.k === 'switch') return !!s.els && ends(s.els) && s.arms.every(function (a) { return ends(a.body); }); return false;
      }); };
      if (gives && !ends(me.sb.body)) bad('Not all code path returns value within method.', me.at, 'MethodHasCodePathNotReturn', me.v.length);
    }
    function statement5(at) {
      var e9, m, r = rest(), kw = /^(function|param|try|throw|return|break|continue|while|for|switch|do)(?![\w-])/i.exec(r), out;
      if ((m = /^\[OutputType\(((?:[^()"']|"[^"\n]*"|'[^'\n]*')*)\)\]/i.exec(r))) { i += m[0].length; ws(true); if (i >= n) bad('Unexpected attribute \'OutputType\'.', 'WaitForParam', at, m[0].length); out = statement(); if (out.k === 'param') out.gives = (out.gives || []).concat((m[1].match(/[A-Za-z_][\w.]*(?:\[\])?/g) || []).map(low)); return out; }
      if ((m = /^\[(?:System\.)?Diagnostics\.CodeAnalysis\.SuppressMessage(?:Attribute)?\s*\(/i.exec(r))) {      // a rule of PSScriptAnalyzer's, turned off for what follows (Level 5)
        var qa = i, qt = r.slice(1, m[0].length).replace(/\s*\($/, ''), q; i += m[0].length; nest++; q = [];
        for (;;) { ws(true); if (i >= n) bad('Missing closing \')\' in expression.', 'MissingEndParenthesisInExpression'); if (peek() === ')') { i++; break; } if ((m = /^([A-Za-z]\w*)\s*=\s*/.exec(rest()))) i += m[0].length; ws(true); q.push([m ? low(m[1]) : '', peek() === '\'' ? squote() : peek() === '"' ? dquote().parts.join('') : (function () { var w = /^\$null/i.exec(rest()); if (!w) throw new PsSyntax('Attribute argument must be a constant or a script block.', i, 'ParameterAttributeArgumentNeedsToBeConstantOrScriptBlock'); i += w[0].length; return ''; })()]); ws(true); if (peek() === ',') i++; else if (peek() !== ')') throw new PsSyntax('Missing \')\' in expression.', i, 'MissingEndParenthesisInExpression'); }
        nest--; ws(true); if (peek() !== ']') bad('Missing ] at end of attribute or type literal.', 'EndSquareBracketExpectedAtEndOfAttribute'); i++; ws(true); if (i >= n) bad('Unexpected attribute \'' + qt + '\'.', 'WaitForParam', qa, qt.length + 2); out = peek() !== '}' ? statement() : null;
        if (!out || out.k !== 'param') { q = new PsSyntax('Unexpected attribute \'' + qt + '\'.', qa, 'UnexpectedAttribute'); q.len = qt.length + 2; throw q; }
        var plain9 = q.filter(function (x) { return !x[0]; }).map(function (x) { return x[1]; }), name9 = function (k) { return (q.filter(function (x) { return x[0] === k; })[0] || [])[1] || ''; }; (out.quiet = out.quiet || []).push({ rule: plain9[0] || '', id: plain9[1] || '', why: name9('justification') }); return out;
      }
      if ((m = /^\[CmdletBinding\(([^)]*)\)\]/i.exec(r))) { i += m[0].length; ws(true); if (i >= n) bad('Unexpected attribute \'CmdletBinding\'.', 'WaitForParam', at, m[0].length); out = peek() !== '}' ? statement() : { k: '' }; if (out.k !== 'param') bad('Unexpected attribute \'CmdletBinding\'.', 'UnexpectedAttribute', at, m[0].length); out.adv = true; out.bind = m[1]; return out; }
      if ((m = /^(begin|process|end)(?=\s*\{)/i.exec(r))) { i += m[0].length; return { k: 'part6', name: low(m[0]), body: block(low(m[0])), at: at }; }
      if ((m = /^class\s+([A-Za-z_]\w*)\s*(?::\s*([A-Za-z_][\w.]*)[^{\n]*)?\s*\{/i.exec(r))) { i += m[0].length; return class9(m[1], m[2], at); }
      if ((m = /^enum\s+([A-Za-z_]\w*)\s*\{/i.exec(r))) {
        i += m[0].length; out = { k: 'enum', name: m[1], vals: [], at: at }; var next9 = 0;
        for (;;) {
          ws(true); while (peek() === ';') { i++; ws(true); } if (peek() === '}') { i++; return out; }
          m = /^([A-Za-z_]\w*)(?:[ \t]*=[ \t]*(-?\d+))?/.exec(rest()); if (!m) bad(CURLY, 'MissingEndCurlyBrace', src.indexOf('{', at) + 1);
          if (m[2] !== undefined) next9 = +m[2]; out.vals.push([m[1], next9++]); i += m[0].length; ws(false);
          if (peek() === '=') { i++; need('=', odd); } if (i < n && !/[;}\n]/.test(peek())) bad('Missing \';\' or end-of-line in property definition.', 'MissingPropertyTerminator');
        }
      }
      if ((m = /^(class|enum)(?![\w-])/i.exec(r))) {
        kw = low(m[1]); i += kw.length; ws(false); m = /^[A-Za-z_]\w*/.exec(rest()); if (!m) bad('Missing name after ' + kw + ' keyword.', 'MissingNameAfterKeyword'); i += m[0].length; ws(true);
        if (peek() === ':') { i++; ws(true); m = /^[A-Za-z_][\w.]*/.exec(rest()); if (!m) bad('Type name expected.', 'TypeNameExpected'); i += m[0].length; ws(true); } bad('Missing \'' + kw + '\' body in \'' + kw + '\' declaration.', 'MissingTypeBody');
      }
      if ((m = /^using\s+(namespace|module)\s+([^\s;]+)/i.exec(r))) { i += m[0].length; return { k: 'using', what: low(m[1]), name: m[2], at: at }; }
      if ((m = /^\[([A-Za-z_][\w.]*)\]::([A-Za-z_]\w*)\s*(\+\+|--|[-+*\/]?=(?!=))/.exec(r))) {
        i += m[0].length; ws(false); out = { k: 'stat9', t: low(m[1]), name: m[2], op: m[3].charAt(0).replace('=', ''), at: at };
        out.val = /^(\+\+|--)$/.test(m[3]) ? [{ k: 'expr', e: { k: 'num', v: 1 } }] : pipeline(); return out;
      }
      if (kw && typeof kw === 'object') {
        var w = low(kw[1]); i += kw[0].length;
        if (w === 'function') {
          ws(false); m = /^[A-Za-z_\d][\w.:-]*/.exec(rest()); if (!m) bad('Missing name after function keyword.', 'MissingNameAfterKeyword');
          out = { k: 'function', name: m[0], params: null, at: at, whole: src, nat: i }; i += m[0].length; ws(true);
          if (peek() === '(') { i++; out.params = params5(); ws(true); }
          if (peek() !== '{') bad('Missing function body in function declaration.', 'MissingFunctionBody');
          out.sb = sblock(); out.end = i; return out;
        }
        if (w === 'param') { ws(true); if (peek() !== '(') { i = at; return null; } i++; return { k: 'param', params: params5(), at: at }; }
        if (w === 'try') {
          out = { k: 'try', body: block('try'), catches: [], fin: null, at: at };
          for (;;) {
            var back = i; ws(true);
            if (/^catch(?![\w-])/i.test(rest())) { i += 5; ws(true); while (peek() === '[') { m = /^\[[\w.]+\]\s*(,?)\s*/.exec(rest()); if (!m) type9(); i += m[0].length; if (m[1] && peek() !== '[') bad('Missing type literal.', 'MissingTypeLiteralToken'); } var cb9 = block('catch'); cb9.at = back + src.slice(back).search(/catch/i); cb9.end = i; out.catches.push(cb9); continue; }
            if (/^finally(?![\w-])/i.test(rest())) { i += 7; out.fin = block('finally'); break; }
            i = back; break;
          }
          if (!out.catches.length && !out.fin) { m = i; ws(true); e9 = i >= n; i = m; try { bad('The Try statement is missing its Catch or Finally block.', 'MissingCatchOrFinally'); } catch (z) { z.more = e9; throw z; } }
          return out;
        }
        if (w === 'throw' || w === 'return') return { k: w, val: end5() ? null : pipeline(), at: at, end: i };
        if (w === 'break' || w === 'continue') return { k: w, at: at };
        if (w === 'while') return { k: 'while', cond: cond5('while'), body: block('while'), at: at };
        if (w === 'do') { out = { k: 'do', body: block('do'), at: at }; ws(true); m = /^(while|until)(?![\w-])/i.exec(rest()); if (!m) bad('Missing while or until keyword in do loop.', 'MissingWhileOrUntilInDoWhile'); i += m[0].length; out.until = low(m[1]) === 'until'; out.cond = cond5(low(m[1])); return out; }
        if (w === 'for') {
          ws(false); if (peek() !== '(') bad('Missing opening \'(\' after keyword \'for\'.', 'MissingOpenParenthesisAfterKeyword'); i++; nest++; out = { k: 'for', at: at };
          ws(true); out.init = i >= n || /[;)]/.test(peek()) ? null : statement(); ws(true); if (peek() === ';') i++; ws(true); out.cond = i >= n || /[;)]/.test(peek()) ? null : inner6(); ws(true); if (peek() === ';') i++; ws(true); out.iter = i >= n || peek() === ')' ? null : statement(); ws(true);
          shut('Missing closing \')\' after expression in \'for\' statement.', 'MissingEndParenthesisAfterStatement'); nest--; out.body = block('for'); return out;
        }
        if (w === 'switch') {
          out = { k: 'switch', val: null, arms: [], els: null, at: at, how: 'exact', cs: false }; ws(false);
          while ((m = /^-([A-Za-z]\w*)/.exec(rest()))) {      // -Wildcard, -Regex, -Exact and -CaseSensitive; -File, which reads a file's lines. The last one said counts
            var o5 = ['regex', 'wildcard', 'exact', 'casesensitive', 'file'].filter(function (x) { return x.indexOf(low(m[1])) === 0; })[0]; if (!o5) bad('The parameter ' + m[1] + ' is not valid for the switch statement.', 'InvalidSwitchFlag', i, m[0].length);
            i += m[0].length; if (o5 === 'casesensitive') out.cs = true; else if (o5 === 'file') { if (end5()) bad('Cannot process the \'switch\' statement because of a missing file name argument to the -file option.', 'MissingFilenameOption'); ws(false); if (peek() === '{') odd(); out.file = argValue(); } else out.how = o5; ws(false);
          }
          if (!out.file) out.val = cond5('switch'); ws(true);
          if (peek() !== '{') bad('Missing \'{\' in switch statement.', 'MissingCurlyBraceInSwitchStatement'); var o9 = i; i++; var sv = nest; nest = 0;
          for (;;) { ws(true); while (peek() === ';') { i++; ws(true); } if ((i >= n || peek() === '}') && !out.arms.length && !out.els || peek() === ',') bad('Missing condition in switch statement clause.', 'MissingSwitchConditionExpression'); if (i >= n) bad(CURLY, 'MissingEndCurlyBrace', o9); if (peek() === '}') { i++; nest = sv; return out; } if (/^default(?![\w-])/i.test(rest())) { i += 7; out.els = block('switch'); continue; } var c5 = argValue(); out.arms.push({ cond: c5, body: block('switch') }); }
        }
      }
      var NAME = '\\$((?:(?:env|script|global|local):)?[A-Za-z_]\\w*)';
      var VALUE = function (op) { if (end5()) bad('You must provide a value expression following the \'' + op + '\' operator.', 'ExpectedValueExpression'); };
      /* $a, $b = 1, 2: one value each, and whatever is left over goes to the last */
      var ONE = '(?:\\[[\\w.]+(?:\\[\\])?\\]\\s*)?\\$(?:\\w+:)?\\w+(?:\\.[A-Za-z_]\\w*|\\[[^\\]\\n]+\\])*';
      if ((m = new RegExp('^' + ONE + '(?:\\s*,\\s*' + ONE + ')+\\s*=').exec(r))) {
        out = { k: 'many9', to: [], at: at };
        for (;;) { ws(true); m = /^\[([\w.]+)(\[\])?\]\s*/.exec(rest()); if (m) i += m[0].length; out.to.push({ t: m ? low(m[1]) : null, e: postfix(primary()) }); ws(true); if (peek() !== ',') break; i++; }
        i++; ws(true); VALUE('='); out.val = pipeline(); out.end = i; return out;
      }
      if ((m = new RegExp('^(?:\\[([\\w.]+)(?:\\[([A-Za-z_][\\w.]*)\\])?(\\[\\])?\\]\\s*)?' + NAME + '\\s*([-+*/%]?=)').exec(r))) {
        i += m[0].length; ws(true); VALUE(m[5]);
        out = { k: 'set', v: m[4].replace(/^(script|global|local):/i, ''), op: m[5].slice(0, -1), t: m[1] ? low(m[1]) : null, gen: m[2] ? low(m[2]) : null, at: at, far: /^(script|global):/i.exec(m[4]) };
        if (/^(foreach\s*\(|if\s*\(|(switch|try|while|for|do)(?![\w-]))/i.test(rest())) out.st = statement(); else out.val = pipeline();
        return out;
      }
      if ((m = new RegExp('^(\\+\\+|--)[ \\t]*' + NAME).exec(r))) { i += m[0].length; return { k: 'set', v: m[2], op: m[1].charAt(0), step: true, val: [{ k: 'expr', e: { k: 'num', v: 1 } }], at: at }; }
      if ((m = /^(\+\+|--)(?=\s|$)/.exec(r))) { i += 2; bad('Missing expression after unary operator \'' + m[1] + '\'.', 'MissingExpressionAfterOperator'); }
      if ((m = new RegExp('^' + NAME + '[ \\t]*(\\+\\+|--)').exec(r))) { i += m[0].length; return { k: 'set', v: m[1], op: m[2].charAt(0), step: true, val: [{ k: 'expr', e: { k: 'num', v: 1 } }], at: at }; }
      if (/^\$[A-Za-z_]\w*(?:\.(?:[A-Za-z_]\w*|"[^"\n]*"|'[^'\n]*'|\$[A-Za-z_]\w*)|\[[^\]\n]+\])+\s*[-+*/%]?=/.test(r)) {
        var to = postfix(primary()); ws(false); m = /^([-+*/%]?)=/.exec(rest()); i += m[0].length; ws(true); VALUE(m[0]);
        return { k: 'put', to: to, op: m[1], val: pipeline(), at: at, end: i };
      }
      if ((m = /^\$[A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\[[^\]\n]+\])+(?=\+\+|--)/.exec(r))) { var up9 = postfix(primary()), sign9 = peek(); i += 2; return { k: 'put', to: up9, op: sign9, val: [{ k: 'expr', e: { k: 'num', v: 1 } }], at: at, end: i }; }
      return null;
    }
    /* What's inside brackets: a pipeline, or a value being put in a variable, `if ($n = 0)`, which is also the answer (a slip everyone makes) */
    function inner6() {
      var at = i, s; if (!/^\$[A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\[[^\]\n]+\])*\s*[-+*\/%]?=/.test(rest())) return pipeline();
      s = statement5(at); return [{ k: 'expr', e: { k: 'let', s: s }, at: at, end: i }];
    }
    function pipeline() {
      var els = [], first = true, m;
      for (;;) {
        ws(false);
        els.push(element(first)); first = false;
        ws(false); away6(els[els.length - 1]); amp();
        if (els.length === 1 && els[0].k === 'expr' && /^[-+*\/%]?=/.test(rest())) bad(LEFT, 'InvalidLeftHandSide', els[0].at, aft() - els[0].at);
        if (peek() === '|') { i++; ws(true); if (i >= n || /[|;)}]/.test(peek())) bad('An empty pipe element is not allowed.', 'EmptyPipeElement'); continue; }
        if ((m = /^(>>?)[ \t]*/.exec(rest()))) {         // > and >> send what would be shown into a file, as Out-File does
          var aft9 = i; i += m[0].length; if (end5()) bad('Missing file specification after redirection operator.', 'MissingFileSpecification'); var to = argValue(); els.redirect = { to: to, add: m[1] === '>>', at: aft9 }; ws(false);
        }
        return els;
      }
    }
    var NUM = /^(-?)(?:0x([\da-f]+)|(\d+(?:\.\d*)?(?:e[-+]?\d+)?|\.\d+(?:e[-+]?\d+)?))[ld]?(kb|mb|gb|tb|pb)?(?!\w|\.(?!\.))/i;
    var exprStart = function () { var c = peek(); return c === '$' && /[\w{(?]/.test(peek(1)) || /['"(@[!,]/.test(c) || NUM.test(rest()) || /^[-+](?:[ \t]*[$'"(@\[0-9.]|\s|$)/.test(rest()) || /^-(not|join|[ic]?split)(?![\w-])/i.test(rest()); };
    function element(first) {
      var at = i;
      if (exprStart() || peek() === '{') {
        var x9 = expr(); if (!first) bad('Expressions are only allowed as the first element of a pipeline.', 'ExpressionsMustBeFirstInPipeline', at, aft() - at);
        return { k: 'expr', e: x9, at: at, end: i };
      }
      return command();
    }
    /* 2>$null and *>$null: one kind of message, or all of them, sent away from the screen (or into a file). */
    function away6(el) {
      var m; while ((m = /^([2-6*])>(&1|>?[ \t]*)/.exec(rest()))) { i += m[0].length; if (m[2] !== '&1' && end5()) bad('Missing file specification after redirection operator.', 'MissingFileSpecification'); (el.away = el.away || []).push({ n: m[1], to: m[2] === '&1' ? null : argValue(), add: />/.test(m[2]) }); el.end = i; ws(false); }
      return el.away;
    }
    function bare() { var m = /^[^\s|;(){},><&]+/.exec(rest()); if (!m) return ''; i += m[0].length; return m[0]; }
    function command() {
      var at = i, op = /^([.&])[ \t]*(?=[$'"({A-Za-z.\\])/.exec(rest()), args = [], name, ne = null, off = {}, m9;
      if (op && (op[1] === '&' || /[ \t]/.test(op[0]))) { i += op[0].length; if (/[$'"({]/.test(peek())) { ne = peek() === '{' ? sblock() : joined6() ? word6() : postfix(primary()); name = 'x'; } else name = bare(); op = op[1]; } else { op = null; name = bare(); }
      if ((m9 = /^([.&])\s*(?=$|[|;)}\n])/.exec(src.slice(at))) && (!name || name === '.')) bad('Missing expression after \'' + m9[1] + '\' in pipeline element.', 'MissingExpression', at);
      if (!name && /[<>]/.test(peek()) && /=\s*$/.test(src.slice(0, i))) name = src.charAt(i++);      // $n => 3 puts whatever the command > gives into $n, and there's no such command
      if (!name) { if (peek() === '|' && peek(1) !== '|') bad('An empty pipe element is not allowed.', 'EmptyPipeElement', i); odd(); }
      for (;;) {
        ws(false); var c = peek(); amp();
        if (i >= n || c === '|' || c === ';' || c === '\n' || c === ')' || c === '}' || c === '>') break;
        if (/^[2-6*]>/.test(rest())) { away6(off); continue; }
        var m = /^@([A-Za-z_]\w*)(?=[\s|;)}]|$)/.exec(rest());
        if (m) { i += m[0].length; args.push({ splat: m[1] }); continue; }
        m = /^-([A-Za-z_?][\w-]*)(:?)/.exec(rest());
        if (m && !/^-\d/.test(rest())) {
          i += m[0].length;
          if (m[2]) { ws(false); if (end5() || peek() === '|') bad('Parameter ' + m[0] + ' requires an argument.', 'ParameterRequiresArgument', undefined); args.push({ p: m[1], v: argValue(), colon: true }); continue; }
          args.push({ p: m[1] }); continue;
        }
        var v0 = i, v = argValue(), v1 = i; ws(false);
        if (peek() === ',') { var items = [v]; while (peek() === ',') { i++; ws(true); if (i >= n || /[|;)}]/.test(peek())) bad('Missing expression after \',\' in pipeline element.', 'MissingExpression'); items.push(argValue()); v1 = i; ws(false); } v = { k: 'arr', items: items }; }
        args.push({ v: v, a0: v0, a1: v1 });
      }
      return { k: 'cmd', name: name, args: args, at: at, end: i, op: op, ne: ne, away: off.away };
    }
    function argValue() {
      var c = peek();
      if (c === '{') return sblock();
      if (joined6()) return word6();
      if (/[$'"(@]/.test(c)) return postfix(primary(), true);
      if (/^[^\s|;(){},><&$'"`]*[$'"`]/.test(rest())) return word6();
      var at = i, w = bare(); if (!w) { amp(); bad('Missing expression after \',\'.', 'MissingExpressionAfterToken'); }
      var num = /^(\d+(?:\.\d+)?)(kb|mb|gb|tb)?$/i.exec(w);
      return num ? { k: 'num', v: +num[1] * MULT[low(num[2] || '')] } : { k: 'str', v: w, bare: true, at: at };
    }
    /* A path with a variable in it needs no quotes: Downloads\$name and $folder\notes.txt are each one word, filled in as double quotes would.
       (A dot or a [ straight after a variable still asks for one of its properties.) */
    function joined6() { return /^\$(\{[^}]+\}|(env|using|script|global|local):[A-Za-z_]\w*|\w+)(?![\w:])[^\s|;(){},><&.\[\]=]/i.test(rest()); }
    function word6() {
      var parts = [], lit = '', m, at = i, flush = function () { if (lit) parts.push(lit); lit = ''; };
      while (i < n && !/[\s|;(){},><&]/.test(peek())) {
        var c = peek();
        if (c === '`' && i + 1 < n) { lit += peek(1); i += 2; continue; }
        if (c === '\'') { lit += squote(); continue; }
        if (c === '"') { flush(); parts = parts.concat(dquote().parts); continue; }
        if (c === '$' && peek(1) === '(') { flush(); i += 2; nest++; parts.push({ k: 'sub', body: statements(')') }); nest--; continue; }
        if (c === '$' && (m = /^\$(\{[^}]+\}|(?:env|using|script|global|local):[A-Za-z_]\w*|\w+)/i.exec(rest()))) { flush(); i += m[0].length; parts.push({ k: 'var', v: m[1].replace(/^\{|\}$/g, '') }); continue; }
        lit += c; i++;
      }
      flush(); return { k: 'xstr', parts: parts, at: at };
    }
    function sblock() { var at = i; i++; var save = nest; nest = 0; var body = statements('}'); nest = save; return { k: 'sb', body: body, src: src.slice(at + 1, i - 1), full: src }; }
    /* expressions, loosest first: -and/-or, comparisons, + and -, * / %, unary, the comma, then member access on a primary */
    function expr() { return logic(); }
    function logic() {
      var l = cmp(), m;
      for (;;) { ws(false); if ((m = /^-(and|or|xor)(?![\w-])/i.exec(rest()))) { i += m[0].length; l = { k: 'bin', op: low(m[1]), l: l, r: need(m[0], cmp) }; } else return l; }
    }
    function cmp() {
      ws(false); var c9 = i, l = add(), m;
      for (;;) { ws(false); if ((m = CMPOPS.exec(rest()))) { i += m[0].length; l = { k: 'cmp', op: low(m[2]), cs: low(m[1] || '') === 'c', l: l, r: need(m[0], add) }; l.at = c9; l.end = i; } else if ((m = /^-(is|isnot|as)\s*\[([A-Za-z_][\w.]*)(\[\])?\]/i.exec(rest()))) { i += m[0].length; l = { k: 'is', op: low(m[1]), t: low(m[2]), many: !!m[3], l: l }; } else if ((m = /^-(is|isnot|as)(?![\w-])/i.exec(rest()))) { i += m[0].length; need(m[0], function () { var q = /^(["'])([\w.]+)\1/.exec(rest()); if (!q) odd(); i += q[0].length; l = { k: 'is', op: low(m[1]), t: low(q[2]), l: l }; }); } else if ((m = /^-(join|[ic]?split|i?replace)(?![\w-])/i.exec(rest()))) { i += m[0].length; l = { k: 'txt', op: low(m[1]).replace(/^i/, '').replace('csplit', 'split'), l: l, r: need(m[0], add) }; } else return l; }
    }
    function add() {
      var l = mul();
      for (;;) { ws(false); var c = peek(); if ((c === '+' || c === '-') && !/^-[A-Za-z]/.test(rest())) { i++; l = { k: 'bin', op: c, l: l, r: need(c, mul) }; } else return l; }
    }
    function mul() {
      var l = fmt5();
      for (;;) { ws(false); var c = peek(); if (c === '*' || c === '/' || c === '%') { i++; l = { k: 'bin', op: c, l: l, r: need(c, fmt5) }; } else return l; }
    }
    function fmt5() { var l = range5(); for (;;) { ws(false); if (/^-f(?![\w-])/i.test(rest())) { i += 2; l = { k: 'txt', op: 'f', l: l, r: need('-f', range5) }; } else return l; } }
    function range5() { var l = unary(); ws(false); if (src.substr(i, 2) === '..') { i += 2; return { k: 'range', l: l, r: need('..', unary) }; } return l; }
    /* A list is made of these, so -not $a, $b is two things: the comma comes last. */
    function unary() {
      var first = unary1(); ws(false); if (peek() !== ',' || noComma) return first;
      var items = [first]; while (peek() === ',') { i++; comma9(); items.push(unary1()); ws(false); }
      return { k: 'arr', items: items };
    }
    function unary1() {
      ws(false); var m, c = peek();
      if (/^-not(?![\w-])/i.test(rest())) { m = src.substr(i, 4); i += 4; ws(true); return { k: 'not', e: alone(m, unary1) }; }
      if ((m = /^-(join|[ic]?split)(?![\w-])/i.exec(rest()))) { i += m[0].length; ws(true); return { k: 'txt', op: low(m[1]).replace(/^[ic]/, ''), one9: true, l: alone(m[0], unary1), r: { k: 'str', v: '' } }; }      // on its own: -join sticks a list together, -split cuts at the spaces
      if (c === '!') { i++; ws(true); return { k: 'not', e: alone('!', unary1) }; }
      if (c === ',') { i++; ws(true); return { k: 'arr', items: [alone(',', unary1)] }; }
      if (c === '-' && !/^-(?:[A-Za-z]|\.?\d)/.test(rest())) { i++; ws(true); return { k: 'neg', e: alone('-', unary1) }; }      // -5 is a number, so it can be one of a list
      if (c === '+') { i++; ws(true); return { k: 'bin', op: '+', l: { k: 'num', v: 0 }, r: alone('+', unary1) }; }
      return postfix(primary());
    }
    function postfix(e, arg) {
      for (;;) {
        var m;
        if (peek() === '.' && /[A-Za-z_]/.test(peek(1))) {
          i++; m = /^[A-Za-z_]\w*/.exec(rest()); i += m[0].length;
          if (peek() === '(') { i++; nest++; var a = callArgs(); nest--; e = { k: 'call', o: e, name: m[0], args: a }; }
          else e = { k: 'mem', o: e, name: m[0] };
          continue;
        }
        if ((m = /^\.(?=["'$(]|\s*$|[\s.;)}|](?!\.))/.exec(rest())) && !/^\.\./.test(rest())) {      // $x."Two words", $x.$name; or nothing at all
          if (arg && /^\.(\s|$)/.test(rest())) return e;      // among a command's words, a full stop after a variable is a word of its own
          i++; if (!/["'$(]/.test(peek())) bad('Missing property name after reference operator.', 'MissingPropertyName'); e = { k: 'mem', o: e, name: null, nx: primary() }; continue;
        }
        if (peek() === '[') { i++; nest++; ws(true); if (i >= n || peek() === ']') bad('Array index expression is missing or not valid.', 'MissingArrayIndexExpression'); var ix = expr(); ws(true); if (peek() !== ']') bad('Missing \']\' after array index expression.', 'MissingEndSquareBracket'); i++; nest--; e = { k: 'idx', o: e, i: ix }; continue; }
        return e;
      }
    }
    function callArgs() { var a = []; ws(true); if (peek() === ')') { i++; return a; } for (;;) { ws(true); if (i >= n) bad('Missing \')\' in method call.', 'MissingEndParenthesisInMethodCall'); a.push(logicNoComma()); ws(true); if (peek() === ',') { i++; comma9(); continue; } if (peek() === ')') { i++; return a; } bad('Missing \')\' in method call.', 'MissingEndParenthesisInMethodCall'); } }
    function logicNoComma() { noComma++; try { return logic(); } finally { noComma--; } }
    function primary() {
      ws(false);
      var c = peek(), m, at = i;
      if (/^\d+\.\./.test(rest())) { m = /^\d+/.exec(rest()); i += m[0].length; return { k: 'num', v: +m[0] }; }
      if ((m = NUM.exec(rest()))) { i += m[0].length; return { k: 'num', v: (m[1] ? -1 : 1) * (m[2] ? parseInt(m[2], 16) : +m[3]) * MULT[low(m[4] || '')] }; }
      if (c === '\'') return { k: 'str', v: squote() };
      if (c === '"') return dquote();
      if (c === '@' && (peek(1) === '\'' || peek(1) === '"')) return here();
      if (c === '@' && peek(1) === '(') { i += 2; var nc = noComma, nw = nest; noComma = 0; nest = 0; var b = statements(')'); noComma = nc; nest = nw; return { k: 'asub', body: b }; }      // a new line starts a new item, as a new statement does
      if (c === '@' && peek(1) === '{') return hash();
      if (c === '$' && peek(1) === '(') { i += 2; var nt = nest; nest = 0; var s = statements(')'); nest = nt; return { k: 'sub', body: s }; }
      if (c === '$') {
        m = /^\$((?:env|using|script|global|local):[A-Za-z_]\w*|\w+|\?|\{[^}]+\})/i.exec(rest());
        if (!m && /^\$\{\}/.test(rest())) bad('An empty ${} variable reference was found. A name is required inside the braces.', 'EmptyVariableReference', i + 2);
        if (!m && peek(1) === '{') { m = i + 1; i = n; bad('${{variable}} reference starting is missing the closing \'}}\'.', 'IncompleteDollarVariableReference', m); }
        if (!m) odd(); if (/^\$\w+$/.test(m[0]) && /^:(?![:\w])/.test(src.slice(i + m[0].length))) bad(DRIVE9, 'InvalidVariableReferenceWithDrive', i, m[0].length + 1);
        i += m[0].length; return { k: 'var', v: m[1].replace(/^\{|\}$/g, ''), at: at };
      }
      if (c === '(') { i++; nest++; ws(true); if (i >= n || peek() === ')') bad('An expression was expected after \'(\'.', 'ExpectedExpression'); var nc2 = noComma; noComma = 0; var p = inner6(); noComma = nc2; ws(true); shut('Missing closing \')\' in expression.', 'MissingEndParenthesisInExpression'); nest--; return { k: 'paren', p: p }; }
      if (c === '[') {
        m = /^\[([A-Za-z_][\w.]*)(?:\[([A-Za-z_][\w.]*(?:\s*,\s*[A-Za-z_][\w.]*)*)\])?(\[\])?\]/.exec(rest()); if (!m) type9();
        i += m[0].length;
        if (src.substr(i, 2) === '::') { i += 2; var nm = /^[A-Za-z_]\w*/.exec(rest()); if (!nm) bad('Missing property name after reference operator.', 'MissingPropertyName'); i += nm[0].length; var args = [], called = peek() === '('; if (called) { i++; nest++; args = callArgs(); nest--; } return { k: 'static', t: low(m[1]), gen: m[2] ? low(m[2]) : null, name: nm[0], args: args, called: called, at: at, to: at + m[0].length }; }
        if (/^[ \t]*([.),;|}\n]|$)/.test(rest())) return { k: 'type', t: low(m[1]), many: !!m[3], at: at, to: i };      // the type itself, as a value
        if (/^[ \t]*=/.test(rest())) bad(LEFT, 'InvalidLeftHandSide', at, m[0].length);
        return { k: 'cast', t: low(m[1]), gen: m[2] ? low(m[2]) : null, many: !!m[3], at: at, to: at + m[0].length, e: one9() };
      }
      if (c === '{') return sblock();
      odd();
    }
    function one9() { ws(false); if (peek() === '-' && !/^-[A-Za-z]/.test(rest())) { i++; return { k: 'neg', e: one9() }; } return postfix(primary()); }
    function squote() {
      var out = '', at = i; i++;
      for (;;) { if (i >= n) bad('The string is missing the terminator: \'.', 'TerminatorExpectedAtEndOfString', at, n - at); var c = peek(); if (c === '\'') { if (peek(1) === '\'') { out += '\''; i += 2; continue; } i++; return out; } out += c; i++; }
    }
    var DRIVE9 = 'Variable reference is not valid. \':\' was not followed by a valid variable name character. Consider using ${} to delimit the name.';
    /* Text in double quotes. In a here-string (raw) a quote is only a quote, and the text goes on to the end. */
    function dquote(raw) {
      var parts = [], lit = '', from = i, up; if (!raw) i++;
      var flush = function () { if (lit) parts.push(lit); lit = ''; };
      for (;;) {
        if (i >= n) { if (raw) { flush(); return { k: 'xstr', parts: parts }; } bad('The string is missing the terminator: ".', 'TerminatorExpectedAtEndOfString', from, n - from); }
        var c = peek(), m;
        if (c === '"' && !raw) { if (peek(1) === '"') { lit += '"'; i += 2; continue; } i++; flush(); return { k: 'xstr', parts: parts }; }
        if (c === '`') { var e = peek(1); lit += { n: '\n', t: '\t', '0': '\0' }[e] || e; i += 2; continue; }
        if (c === '$' && peek(1) === '(') { flush(); if (!closes(i + 2)) { up = i; i = n; bad('$(subexpression) is missing the closing \')\'.', 'IncompleteDollarSubexpressionReference', up, n - up); } i += 2; nest++; parts.push({ k: 'sub', body: statements(')') }); nest--; continue; }
        if (c === '$' && (m = /^\$\{([^}]+)\}/.exec(rest()))) { flush(); parts.push({ k: 'var', v: m[1], at: raw ? undefined : i }); i += m[0].length; continue; }
        if (c === '$' && peek(1) === '{') { up = i + 1; i = n; bad('${{variable}} reference starting is missing the closing \'}}\'.', 'IncompleteDollarVariableReference', up); }
        if (c === '$' && (m = /^\$((?:env|using|script|global|local):[A-Za-z_]\w*|\w+)/i.exec(rest()))) {
          if (src.charAt(i + m[0].length) === ':' && !/^:/.test(src.slice(i + m[0].length + 1)) && !/^[A-Za-z_]/.test(src.slice(i + m[0].length + 1))) bad(DRIVE9, 'InvalidVariableReferenceWithDrive', i, m[0].length + 1); flush(); parts.push({ k: 'var', v: m[1], at: raw ? undefined : i }); i += m[0].length; continue; }
        lit += c; i++;
      }
    }
    /* Does the bracket that opens before j ever close? Quoted text in between can hold brackets of its own. */
    function closes(j) {
      var deep = 1, c, q;
      while (j < n) {
        c = src.charAt(j); if (c === '`') { j += 2; continue; } if (c === '(') deep++; if (c === ')' && !--deep) return true;
        if (c === '"' || c === '\'') { q = c; j++; while (j < n && src.charAt(j) !== q) j += src.charAt(j) === '`' && q === '"' ? 2 : 1; if (j >= n) return false; } j++;
      }
      return false;
    }
    function here() {
      var q = peek(1), nl = src.indexOf('\n', i), end = src.indexOf('\n' + q + '@', nl), m = /^@["'][ \t\r]*([^\s])/.exec(nl < 0 ? rest() : src.slice(i, nl)), from = i;
      if (m) bad('No characters are allowed after a here-string header but before the end of the line.', 'UnexpectedCharactersAfterHereStringHeader', i + m[0].length - 1);
      if ((m = nl >= 0 && end < 0 && new RegExp('\\n[ \\t]+' + q + '@').exec(src.slice(nl)))) bad('White space is not allowed before the string terminator.', 'WhitespaceBeforeHereStringFooter', nl + m.index + m[0].length - 2);
      if (nl < 0 || end < 0) { i = n; bad('The string is missing the terminator: ' + q + '@.', 'TerminatorExpectedAtEndOfString', from, n - from); }
      var body = src.slice(nl + 1, end); i = end + 3;
      if (q === '\'') return { k: 'str', v: body };
      var save = [src, i, n]; src = body; i = 0; n = src.length;
      var x; try { x = dquote(true); } catch (z) { if (z instanceof PsSyntax) z.at += nl + 1; throw z; } src = save[0]; i = save[1]; n = save[2]; return x;
    }
    function hash() {
      var open = i; i += 2; nest++; var pairs = [], sep = true, m, key;
      for (;;) {
        ws(true); sep = sep || src.slice(aft(), i).indexOf('\n') >= 0; while (peek() === ';') { i++; ws(true); sep = true; }
        if (peek() === '}') { i++; nest--; return { k: 'hash', pairs: pairs }; }
        if (i < n && !sep) odd();
        m = /^([A-Za-z_]\w*|\d+)|^'([^']*)'|^"([^"$`]*)"/.exec(rest()); key = null;
        if (!m && /[$"(]/.test(peek())) key = postfix(primary()); else if (!m) bad('The hash literal was incomplete.', 'IncompleteHashLiteral', open + 2);      // (PowerShell 7 words this one differently)
        else i += m[0].length;
        ws(true); if (peek() !== '=') bad('Missing \'=\' operator after key in hash literal.', 'MissingEqualsInHashLiteral');
        i++; ws(true); if (i >= n || /[;}]/.test(peek())) bad('Missing statement after \'=\' in hash literal.', 'MissingStatementInHashLiteral'); var v = peek() === '{' ? sblock() : /^(if|switch|foreach|for|while|do|try)(?![\w-])/i.test(rest()) ? { k: 'sub', body: [statement()] } : hval(); pairs.push([m ? m[1] || m[2] || m[3] || '' : '', v, key]); sep = false;
      }
    }
    /* A hash's value: an expression, or a list of them with commas between. */
    function hval() { if (/^[A-Za-z][\w-]*(?![\w(]|::)/.test(rest())) { var sv = nest, p; nest = 0; p = pipeline(); nest = sv; return { k: 'paren', p: p }; } var from = i, v = logicNoComma(), l, at; for (;;) { at = i; ws(); if (peek() === '|' && src.charAt(i + 1) !== '|') { i = from; var sv2 = nest, p2; nest = 0; p2 = pipeline(); nest = sv2; return { k: 'paren', p: p2 }; } i = at; ws(true); if (peek() !== ',') { i = at; break; } i++; comma9(); l = l || [v]; l.push(logicNoComma()); } return l ? { k: 'arr', items: l } : v; }
    return statements(null);
  }
  var MULT = { '': 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776, pb: 1125899906842624 };
  /* ── values ──
     An object is { _t: type name, p: { Property: value, ... } } (properties in the order Format-List * shows them); an enum value is
     { _e: 'Running', n: 4 }; a date is { _d: 'dd/mm/yyyy hh:mm:ss' }, as en-GB shows one; a script block is { k: 'sb' }. */
  var obj = function (t, p) { return { _t: t, p: p }; };
  var en = function (name, n) { return { _e: name, n: n }; };
  var dt = function (s) { return { _d: s }; };
  /* A version number: 1.10 is after 1.9, which as text it wouldn't be. */
  function ver9(t) { var n = /^\s*\d+(\.\d+){1,3}\s*$/.test(t) ? t.trim().split('.').map(Number) : null, o; if (!n) return null; o = obj('System.Version', { Major: n[0], Minor: n[1], Build: n.length > 2 ? n[2] : -1, Revision: n.length > 3 ? n[3] : -1 }); o.str = n.join('.'); return o; }
  var isObj = function (v) { return !!v && typeof v === 'object' && !!v._t; };
  var dkey = function (d) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)/.exec(d._d) || []; return m.slice(3, 4).concat(m.slice(2, 3), m.slice(1, 2), m.slice(4)).join(''); };
  var LONGMONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var longDate = function (d) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (.*)$/.exec(d._d); return m[1] + ' ' + LONGMONTH[+m[2] - 1] + ' ' + m[3] + ' ' + m[4]; };
  var PSCO = 'System.Management.Automation.PSCustomObject';
  function prop(o, name) {
    if (o === null || o === undefined) return /^(count|length)$/i.test(name) ? 0 : undefined;      // nothing at all counts as 0
    if (o._hash) { if (Object.prototype.hasOwnProperty.call(o, low(name)) && low(name) !== '_hash') return o[low(name)]; if (low(name) === 'count') return keys(o).length - 1; if (low(name) === 'keys') return hashKeys(o); if (low(name) === 'values') return hashKeys(o).map(function (x) { return o[low(x)]; }); return undefined; }
    if (o._d !== undefined) return dateProp5(o, low(name));
    var k = low(name), keys_ = isObj(o) ? keys(o.p) : [], j;
    if (isObj(o)) { for (j = 0; j < keys_.length; j++) if (low(keys_[j]) === k) return o.p[keys_[j]]; if (o.x) for (j in o.x) if (low(j) === k) return o.x[j]; return k === 'count' && o._t !== PSCO ? 1 : undefined; }
    if (typeof o === 'string' && k === 'length') return o.length;
    if (Array.isArray(o)) { if (k === 'count' || k === 'length') return o.length; return o.map(function (x) { return prop(x, name); }).filter(function (x) { return x !== undefined; }); }
    if (k === 'count' || k === 'length') return 1;
    if (o && o._e !== undefined && k === 'value__') return o.n;
    return undefined;
  }
  var hashKeys = function (h) { return keys(h).filter(function (k) { return k !== '_hash'; }).map(function (k) { return h._names ? h._names[k] || k : k; }); };
  var allProps = function (o) { return keys(o.p).concat(keys(o.x || {})); };
  var propName = function (o, name) { if (!isObj(o)) return name; var k = low(name); return allProps(o).filter(function (x) { return low(x) === k; })[0] || name; };
  var fmtNum = function (v) { if (!isFinite(v)) return String(v); if (Number.isInteger(v) && Math.abs(v) <= 9007199254740991) return String(v); if (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e15) { var sci = v.toExponential(14).split('e'); return sci[0].replace(/0+$/, '').replace(/\.$/, '') + 'E' + sci[1].replace(/^([+-])(\d)$/, '$10$2'); } var s = v.toPrecision(15); return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); };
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
    if (v.cls9 && v.cls9.says) return says9(v); if (v._t === 'Overload9') return prop(v, 'OverloadDefinitions');
    if (isObj(v)) return v.str || (v._t === PSCO ? '@{' + keys(v.p).map(function (k) { return k + '=' + cell(v.p[k]); }).join('; ') + '}' : v._t);
    if (v._hash) return 'System.Collections.Hashtable';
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
  var num = function (v) { if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v && v._e !== undefined) return v.n; if (v === null || v === undefined) return 0; var s = String(cell(v)).trim(), m = /^([-+]?\d+(?:\.\d+)?|[-+]?\.\d+)(kb|mb|gb|tb)?$/i.exec(s); if (s === '') return 0; return m ? +m[1] * MULT[low(m[2] || '')] : NaN; };
  var wildRe = function (p) { return new RegExp('^' + String(p).replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); };
  /* -eq and the rest, as PowerShell compares: the right side is turned into the left's kind, and text ignores case. */
  function compare(op, a, b, cs) {
    var one = function (x) {
      if (op === 'like' || op === 'notlike') { var hit = new RegExp(wildRe(b).source, cs ? '' : 'i').test(cell(x)); return op === 'like' ? hit : !hit; }
      if (op === 'match' || op === 'notmatch') { var h = re6(cell(b), cs ? '' : 'i').test(cell(x)); return op === 'match' ? h : !h; }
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
    if (a._t === 'System.Version') { var va = a.p, vb = b._t === 'System.Version' ? b.p : (ver9(cell(b)) || { p: null }).p; if (vb) return va.Major - vb.Major || va.Minor - vb.Minor || va.Build - vb.Build || va.Revision - vb.Revision; }
    if (a._d !== undefined) { var ka = dkey(a), kb = b._d !== undefined ? dkey(b) : cell(b); return ka < kb ? -1 : ka > kb ? 1 : 0; }
    if (a.cls9 || b.cls9) return a === b ? 0 : 1;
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
  /* A long value in a list, folded at the window's edge between words, as 5.1 does in English (Level 3's event messages). */
  var wordWrap = function (t, width) {
    return t.split('\n').map(function (line) {
      if (line.length <= width) return line;
      var out = [], cur = '', left = width;
      (line.match(/[^ ]+ *| +/g) || []).forEach(function (wd) { if (wd.length > left && cur) { out.push(cur.replace(/\s+$/, '')); cur = ''; left = width; } while (wd.length > width) { out.push(wd.slice(0, width)); wd = wd.slice(width); } cur += wd; left -= wd.length; });
      if (cur) out.push(cur.replace(/\s+$/, ''));
      return out.join('\n');
    }).join('\n');
  };
  /* A list: one property to a line, the names padded to the longest, and a value of several lines carried on under itself. */
  function list(o, names) {
    var w = names.reduce(function (m, x) { return Math.max(m, x[0].length); }, 0);
    return names.map(function (x) { var v = typeof x[1] === 'function' ? x[1](o) : cell(prop(o, x[1])); if (o && o.wrap) v = wordWrap(String(v), WRAP - w - 3); return (pad(x[0], w) + ' : ' + String(v).split('\n').join('\n' + pad('', w + 3))).replace(/\s+$/, ''); }).join('\n');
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
    if (h.list) return asList(h.props ? named(h.props) : (h.all || !t.list ? allProps(o) : t.list).map(function (p) { return Array.isArray(p) ? p : [p, p]; }));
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
    items = items.filter(function (x) { return x !== null && x !== undefined; });
    if (items.some(Array.isArray)) items = items.reduce(function (o, x) { return o.concat(x); }, []);
    var blocks = [], run = [], k;
    var flush = function () {
      if (!run.length) return;
      blocks.push(block(layout(run))); run = [];
    };
    for (k = 0; k < items.length; k++) {
      var it = items[k];
      if (it && it._fmt !== undefined) { flush(); blocks.push(it._fmt); continue; }
      if (it && it._hash) { flush(); keys(it).forEach(function (h) { if (h !== '_hash') run.push(obj('System.Collections.DictionaryEntry', { Name: it._names ? it._names[h] || h : h, Value: it[h] })); }); flush(); continue; }
      if (isObj(it) && it.secret !== undefined) { flush(); blocks.push(it.str); continue; }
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
  function Scope(parent) { this.vars = {}; this.none = {}; this.parent = parent || null; }      // none: the variables given what a command said when it said nothing, which isn't quite $null
  Scope.prototype.get = function (n) { var k = low(n), s = this; while (s) { if (Object.prototype.hasOwnProperty.call(s.vars, k)) return s.vars[k]; s = s.parent; } return undefined; };
  Scope.prototype.set = function (n, v, none) { var k = low(n); this.vars[k] = v; if (none) this.none[k] = true; else delete this.none[k]; };
  Scope.prototype.isNone = function (n) { var k = low(n).replace(/^(script|global|local):/, ''), s = this; while (s) { if (Object.prototype.hasOwnProperty.call(s.vars, k)) return !!s.none[k]; s = s.parent; } return k === 'input' || k === 'args'; };
  /* $null goes down a pipe, once. What a command says when it says nothing doesn't: nothing goes down at all. e is the value's place in the text, and says which this is. */
  function nil9(e, ctx) { return e.k === 'var' ? !ctx.scope.isNone(e.v) : e.k === 'paren' || e.k === 'sub' ? !ctx.empty9 : e.k === 'mem' || e.k === 'idx'; }
  var TAKESNIL = { 'foreach-object': 1, 'where-object': 1, 'write-output': 1 };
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
  function Ctx(pc, scope, src, file) { this.pc = pc; this.scope = scope; this.src = src; this.file = file || null; this.items = []; this.errs = []; this.cur = undefined; this.tries = 0; this.using = null; }
  Ctx.prototype.child = function (src, file) { var c = new Ctx(this.pc, new Scope(this.scope), src, file); c.tries = this.tries; c.using = this.using; c.cur = this.cur; c.in6 = this.in6; return c; };
  /* A non-terminating error: shown, and the command carries on. */
  Ctx.prototype.error = function (el, msg, cat, fq) {
    var t = psErrText(this, el.at, el.end, el.who, msg, cat, fq), ea = el.ea || low(cell(this.scope.get('erroractionpreference')) || '');      // Level 5: -ErrorAction Stop makes it one that try can catch
    if (ea === 'stop') { var es = new PsErr(t); es.thrown = !!this.pc.lang6; throw es; } if (/^(silentlycontinue|ignore)$/.test(ea)) return;
    this.errs.push(t); this.pc.err = t; shown6(this, t);
  };
  /* In the PowerShell course an error takes its place among what a script shows, and $Error remembers it. */
  function shown6(ctx, t) { if (ctx.pc.lang6) ctx.items.push({ _host: t + '\n', err6: true }); keep6(ctx.pc, t); }
  function keep6(pc, t) { (pc.errs6 = pc.errs6 || []).unshift(errRec({ text: t })); }
  Ctx.prototype.stop = function (el, msg, cat, fq) { throw new PsErr(psErrText(this, el.at, el.end, el.who, msg, cat, fq)); };

  function ev(e, ctx) {
    var v, a, b;
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'xstr': return e.parts.map(function (p) { return typeof p === 'string' ? p : str(p.k === 'var' ? ev(p, ctx) : one(runStmts(p.body, ctx))); }).join('');
      case 'var': return varGet(e.v, ctx);
      case 'arr': return e.items.map(function (x) { return ev(x, ctx); });
      case 'let': runStmt(e.s, ctx); return e.s.k === 'put' ? ev(e.s.to, ctx) : varGet(e.s.v, ctx);
      case 'paren': return value9(e.p, ctx);
      case 'sub': v = hold(ctx, function () { return runStmts(e.body, ctx); }); ctx.empty9 = !v.length; return one(v);
      case 'asub': return runStmts(e.body, ctx);
      case 'sb': return e;
      case 'hash': var h = { _hash: true }; Object.defineProperty(h, '_names', { value: {}, enumerable: false }); e.pairs.forEach(function (p) { var kn = p[2] ? cell(ev(p[2], ctx)) : p[0]; h[low(kn)] = p[1].k === 'sb' ? p[1] : ev(p[1], ctx); h._names[low(kn)] = kn; }); return h;
      case 'val': return e.v;
      case 'range': a = num(ev(e.l, ctx)); b = num(ev(e.r, ctx)); v = []; if (Math.abs(b - a) > 20000) return v; for (; a !== b; a += a < b ? 1 : -1) v.push(a); v.push(b); return v;
      case 'txt': if (e.one9 && e.op === 'split') return [].concat.apply([], flat(ev(e.l, ctx)).map(function (x) { return cell(x).trim().split(/\s+/); })); return text5(e.op, ev(e.l, ctx), ev(e.r, ctx));
      case 'mem': v = ev(e.o, ctx); var nm9 = e.nx ? cell(ev(e.nx, ctx)) : e.name; a = prop(v, nm9); return a === undefined ? bare9(v, nm9, ctx) : a;
      case 'idx': return index6(ev(e.o, ctx), ev(e.i, ctx), ctx);
      case 'call': return method(ev(e.o, ctx), e.name, e.args.map(function (x) { return ev(x, ctx); }), e, ctx);
      case 'static': return staticCall(e, ctx);
      case 'cast': if (ctx.pc.lang6) known9(e, ctx); return e.gen ? list9(e.t, e.gen, flat(ev(e.e, ctx)), ctx) : cast6(ev(e.e, ctx), e.t, ctx, e.many);
      case 'type': return typeFor9(e, ctx);
      case 'pipe9': return value9(e.p, ctx);
      case 'is': return is6(ev(e.l, ctx), e, ctx);
      case 'not': return !truthy(ev(e.e, ctx));
      case 'neg': return -num(ev(e.e, ctx));
      case 'cmp': a = ev(e.l, ctx); b = ev(e.r, ctx); v = compare(e.op, a, b, e.cs); if (v === true && e.op === 'match' && !Array.isArray(a)) matches6(cell(a), cell(b), e.cs, ctx); return v;
      case 'bin':
        if (e.op === 'and') return truthy(ev(e.l, ctx)) && truthy(ev(e.r, ctx));
        if (e.op === 'or') return truthy(ev(e.l, ctx)) || truthy(ev(e.r, ctx));
        if (e.op === 'xor') return truthy(ev(e.l, ctx)) !== truthy(ev(e.r, ctx));
        a = ev(e.l, ctx); b = ev(e.r, ctx);
        return sum6(e.op, a, b, ctx);
    }
    throw new Error('ps: cannot evaluate ' + e.k);
  }
  function varGet(name, ctx) {
    var k = low(name), pc = ctx.pc, v;
    if (k === 'true') return true; if (k === 'false') return false; if (k === 'null') return null;
    if (k === '_' || k === 'psitem') return ctx.cur === undefined ? null : ctx.cur;
    if (/^using:/.test(k)) { if (!ctx.using) throw new PsErr('A Using variable cannot be retrieved. A Using variable can be used only with Invoke-Command, Start-Job, or InlineScript in the script workflow. When it is used with Invoke-Command, the Using variable is valid only if the script block is invoked on a remote computer.\nAt line:1 char:1\n+ ' + ctx.src.split('\n')[0] + '\n+ ~\n    + CategoryInfo          : InvalidOperation: (:) [], RuntimeException\n    + FullyQualifiedErrorId : UsingWithoutInvokeCommand'); v = ctx.using.get(k.slice(6)); return v === undefined ? null : v; }
    k = k.replace(/^(script|global|local):/, '');
    if (/^env:/.test(k)) { var ev_ = { computername: HOST, username: pc.who(), userprofile: 'C:\\Users\\' + pc.who(), windir: 'C:\\WINDOWS', systemroot: 'C:\\WINDOWS', os: 'Windows_NT', userdomain: pc.dom ? NETBIOS : HOST, logonserver: '\\\\' + (pc.dom ? 'DC01' : HOST), homedrive: 'C:', homepath: '\\Users\\' + pc.who(), temp: 'C:\\Users\\' + pc.who() + '\\AppData\\Local\\Temp', programfiles: 'C:\\Program Files', psmodulepath: pc.lang6 ? modPaths6(pc).join(';') : undefined }[k.slice(4)]; return ev_ === undefined ? null : ev_; }
    v = ctx.scope.get(k); if (v !== undefined) return v;
    if (k === 'home') return 'C:\\Users\\' + pc.who();
    if (k === 'psversiontable') return psVersion6();
    if (k === '?') return pc.ok6 !== false;
    if (k === 'error') return pc.errs6 || [];
    if (k === 'pshome') return 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0';
    if (k === 'profile') return 'C:\\Users\\' + pc.who() + '\\Documents\\WindowsPowerShell\\Microsoft.PowerShell_profile.ps1';
    if (k === 'erroractionpreference') return 'Continue';
    if (k === 'psscriptroot') return ctx.file ? ctx.file.split('\\').slice(0, -1).join('\\') : '';
    if (k === 'pscommandpath') return ctx.file || '';
    if (k === 'verbosepreference') return 'SilentlyContinue'; if (k === 'whatifpreference') return false; if (k === 'confirmpreference') return 'High';
    if (k === 'lastexitcode') return pc.exit6 === undefined ? null : pc.exit6;
    if (k === 'pid') return pc.psPid();
    if (k === 'pwd') return pc.here(pc.cwd);
    return null;
  }
  /* Statements: what each outputs goes to ctx.items. Errors that stop a statement are shown, and the next statement still runs. */
  function runStmts(stmts, ctx) {
    var saved = ctx.items, out = []; ctx.items = out;
    try { runBody(stmts, ctx); } catch (e) { if (unwinds6(e)) e.out = out.concat(e.out); if (!(e instanceof Ret)) throw e; } finally { ctx.items = saved; }
    return out;
  }
  /* The statements of a block, one after another. An error that stops one is shown, and the next still runs, unless a `try` is waiting for it or it was thrown. */
  function Ret() {} function Brk() {} function Cnt() {}
  function runBody(stmts, ctx) {
    if (stmts.types9) stmts.forEach(function (t) { if (t.k === 'class' || t.k === 'enum') define9(t, ctx); });
    var was = ctx.st; for (var j = 0; j < stmts.length; j++) try { ctx.st = stmts[j]; runStmt(stmts[j], ctx); ctx.st = was; } catch (e) { ctx.st = was; if (!(e instanceof PsErr) || e.thrown || ctx.tries) throw e; (e.out || []).forEach(function (x) { ctx.items.push(x); }); ctx.errs.push(e.text); ctx.pc.err = e.text; shown6(ctx, e.text); }
  }
  /* One time round a loop: false when `break` ended it. */
  function round5(body, ctx) { try { runBody(body, ctx); } catch (e) { if (e instanceof Brk) return false; if (!(e instanceof Cnt)) throw e; } return true; }
  var CTX6 = null;      // whose statement is running: for errors in places that have no ctx of their own (a pattern that can't be read)
  function runStmt(s, ctx) {
    CTX6 = ctx; ctx.pc.work9 += 1.5e-6;
    if (s.k === 'set') { var v; if (s.st) { v = hold(ctx, function () { return runStmts([s.st], ctx); }); ctx.empty9 = !v.length; v = one(v); } else v = value9(s.val, ctx); var none9 = ctx.empty9 && v === null && !s.op && !s.t; if (/^env:/i.test(s.v)) return; if (s.op) v = sum5(s.op, ctx.scope.get(s.v), v, ctx); if (s.t) v = ev({ k: 'cast', t: s.t, gen: s.gen, e: { k: 'val', v: v } }, ctx); ctx.scope.set(s.v, v, none9); return; }
    if (s.k === 'foreach') { var list = flat(one(aside6(runPipe(s.coll, ctx), ctx))); for (var q = 0; q < list.length; q++) { ctx.scope.set(s.v, list[q]); if (!round5(s.body, ctx)) break; } return; }
    if (s.k === 'if') {
      for (var j = 0; j < s.arms.length; j++) if (truthy(one(aside6(runPipe(s.arms[j].cond, ctx), ctx)))) { runBody(s.arms[j].body, ctx); return; }
      if (s.els) runBody(s.els, ctx);
      return;
    }
    if (s.k !== 'pipe') return runStmt5(s, ctx);
    var got;
    try { got = runPipe(s.els, ctx); } catch (e) { if (e instanceof PsErr && e.out) { e.out.forEach(function (x) { ctx.items.push(x); }); e.out = null; } throw e; }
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
  /* Runs something whose output goes into a variable or an expression, not to the screen: the practice PC's own notes stay out of it. */
  function hold(ctx, fn) { var pc = ctx.pc, got; pc.held = (pc.held || 0) + 1; try { got = fn(); } catch (e) { if (unwinds6(e)) e.out = e.out.filter(function (x) { return x && x._host !== undefined; }); throw e; } finally { pc.held--; } return aside6(got, ctx); }
  /* Write-Host's lines, warnings and (in the PowerShell course) errors go straight to the screen: they are never part of a value, or of what goes down a pipe. */
  function aside6(list, ctx) {
    if (!Array.isArray(list) || !list.some(function (x) { return x && x._host !== undefined; })) return list;
    return list.filter(function (x) { if (x && x._host !== undefined) { ctx.items.push(x); return false; } return true; });
  }
  /* What `2>$null` and the others do: the lines of that kind are taken out before anybody sees them. An error that stops the command isn't one of them. */
  var KIND6 = function (h) { return h.err6 ? '2' : /^WARNING: /.test(h._host) ? '3' : /^VERBOSE: /.test(h._host) ? '4' : '6'; };
  function sent6(el, ctx, fn) {
    var was = ctx.items, mine = ctx.items = [], got, gone = el.away.map(function () { return []; }), sift = function (list) {
      return list.filter(function (x) { if (!x || x._host === undefined || x._host === MISSING) return true; var k = KIND6(x); return !el.away.some(function (a, j) { if (!a.to || a.n !== '*' && a.n !== k) return false; gone[j].push(x._host); return true; }); });
    };
    try { got = fn(); } finally { ctx.items = was; sift(mine).forEach(function (x) { was.push(x); }); }
    got = sift(got || []);
    el.away.forEach(function (a, j) { var to = a.to && ev(a.to, ctx); if (a.n === '*' && a.to) { gone[j] = gone[j].concat(got.length ? [outDefault(got)] : []); got = []; } if (to !== null && to !== undefined) ctx.pc.writeFile(ctx.pc.here(ctx.pc.psParts(cell(to))), gone[j].length ? gone[j].join('\n') + '\n' : '', a.add); });
    return got;
  }
  function runPipe(els, ctx) {
    var data = null, k;
    for (k = 0; k < els.length; k++) {
      var el = els[k];
      if (el.k === 'expr') { ctx.empty9 = false; var v = ev(el.e, ctx); data = v && v.k === 'sb' || v === null && nil9(el.e, ctx) ? [v] : flat(v); continue; }
      if (data && data.indexOf(null) >= 0 && !TAKESNIL[low(ALIAS[low(el.name)] || el.name)]) data = data.filter(function (x) { return x !== null; });
      data = el.away ? sent6(el, ctx, function () { return runCmd(el, ctx, k === 0 ? null : data, k < els.length - 1 || ctx.pc.held > 0); }) : runCmd(el, ctx, k === 0 ? null : data, k < els.length - 1 || ctx.pc.held > 0);
      if (k < els.length - 1) data = aside6(data, ctx);
    }
    if (els.redirect) { ctx.pc.psWrite(ctx, els, str(ev(els.redirect.to, ctx)), aside6(data || [], ctx), els.redirect.add); return []; }      // so if ($n > 3) makes a file called 3, and is never true
    return data || [];
  }
  /* A script block run for each object, as Where-Object and ForEach-Object do, with $_ set to it. */
  function each(sb, ctx, x) { var keep = ctx.cur; ctx.pc.work9 += 6e-6; ctx.cur = x; try { return runStmts(sb.body, ctx); } finally { ctx.cur = keep; } }

  /* ── commands ── */
  var ALIAS = { dir: 'Get-ChildItem', ls: 'Get-ChildItem', gci: 'Get-ChildItem', cd: 'Set-Location', chdir: 'Set-Location', sl: 'Set-Location', pwd: 'Get-Location', gl: 'Get-Location',
    type: 'Get-Content', cat: 'Get-Content', gc: 'Get-Content', echo: 'Write-Output', write: 'Write-Output', cls: 'Clear-Host', clear: 'Clear-Host', gsv: 'Get-Service', sasv: 'Start-Service', spsv: 'Stop-Service',
    gps: 'Get-Process', ps: 'Get-Process', kill: 'Stop-Process', spps: 'Stop-Process', select: 'Select-Object', where: 'Where-Object', '?': 'Where-Object', sort: 'Sort-Object', ft: 'Format-Table', fl: 'Format-List',
    '%': 'ForEach-Object', foreach: 'ForEach-Object', measure: 'Measure-Object', gcm: 'Get-Command', man: 'help', gcim: 'Get-CimInstance', sc: 'Set-Content', ac: 'Add-Content', ndr: 'New-PSDrive', gdr: 'Get-PSDrive', rdr: 'Remove-PSDrive',
    copy: 'Copy-Item', cp: 'Copy-Item', cpi: 'Copy-Item', move: 'Move-Item', mv: 'Move-Item', mi: 'Move-Item', del: 'Remove-Item', erase: 'Remove-Item', rm: 'Remove-Item', rd: 'Remove-Item', rmdir: 'Remove-Item', ri: 'Remove-Item',
    ren: 'Rename-Item', rni: 'Rename-Item', md: 'mkdir', gip: 'Get-NetIPConfiguration', tnc: 'Test-NetConnection', h: 'Get-History', history: 'Get-History' };
  var NATIVE = /^(ipconfig|ping|tracert|nslookup|hostname|whoami|systeminfo|tasklist|taskkill|net|net1|sfc|dism|chkdsk|shutdown|findstr|find|sc\.exe|where\.exe|notepad|taskmgr|control|explorer|eventvwr|msinfo32|mstsc|winver|cleanmgr|ncpa\.cpl|services\.msc|devmgmt\.msc|compmgmt\.msc|lusrmgr\.msc|eventvwr\.msc|getmac|arp|netstat|route|netsh|pathping|robocopy|xcopy|attrib|icacls|gpupdate|gpresult|diskpart|bcdedit|reg|winget|curl|tar|ssh|wsl|certutil|klist|w32tm|quser|fsutil|powercfg|schtasks|rstrui|regedit|gpedit\.msc|taskschd\.msc|sysdm\.cpl|fsmgmt\.msc)(\.exe)?$/i;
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
    var find = function (p) { var l = low(p) === 'ea' ? 'erroraction' : low(p), hit = all.filter(function (x) { return low(x) === l; }); if (!hit.length) hit = all.filter(function (x) { return low(x).indexOf(l) === 0; }); return hit.length === 1 ? hit[0] : hit.length > 1 ? hit : null; };
    var taken = {}; el.args.forEach(function (a) { var h = a.p !== undefined && find(a.p); if (typeof h === 'string') taken[h] = true; });      // what's given by name anywhere on the line leaves the order to the rest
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
      while (posAt < (spec.pos || []).length && (b[spec.pos[posAt]] !== undefined || taken[spec.pos[posAt]])) posAt++;
      if (posAt < (spec.pos || []).length) { b[spec.pos[posAt++]] = val; continue; }
      if (spec.rest) { b._pos.push(val); continue; }
      ctx.stop(el, 'A positional parameter cannot be found that accepts argument \'' + cell(val) + '\'.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'PositionalParameterNotFound,' + CLASS(el.who));
    }
    if (ctx.pc.lang6) {      // what a function was run with, it passes on to the cmdlets it calls
      var pref = function (n) { return low(cell(ctx.scope.get(n) || '')); };
      if (b.WhatIf === undefined && truthy(ctx.scope.get('whatifpreference'))) b.WhatIf = true;
      if (b.Verbose === undefined && pref('verbosepreference') === 'continue') b.Verbose = true;
      if (b.Confirm === undefined && pref('confirmpreference') === 'low') b.Confirm = true;
    }
    return b;
  }
  var names = function (v) { return flat(v).map(function (x) { return cell(x); }); };

  /* One command of a pipeline: a cmdlet, an alias, a script (.\name.ps1), or a program such as ipconfig. */
  function runCmd(el, ctx, input, piped) {
    el = ready5(el, ctx); if (el.ran) return el.ran;
    if (/^(silentlycontinue|ignore)$/.test(el.ea || '') && !el.quiet) { el.quiet = true; try { return runCmd(el, ctx, input, piped); } catch (e) { if (e instanceof PsErr) return []; throw e; } finally { el.quiet = false; } }
    var pc = ctx.pc, raw = el.name, l = low(raw), name = ALIAS[l] || raw, c = CMDLETS[low(name)], fn = ctx.scope.get('function:' + low(name)), stand;
    if (pc.pest9 && (stand = mock9(low(name), el, ctx, input))) return stand;
    if (!c && (stand = pest9(low(name), ctx, fn))) { el.who = stand.name; pc.key(stand.name); return stand.run === 'missing' ? [{ _host: MISSING }] : stand.run(el, ctx, input || [], piped) || []; }
    if (!fn && !c && pc.lang6) fn = auto6(low(name), ctx, el);
    if (fn) return callFn(fn, el, ctx, input);
    if (pc.remoteNow()) { var rr = remoteCmd(el, ctx, input, piped); if (rr) return rr; }     // Level 4: a session on DC01
    el.who = c ? c.name : raw;
    if (/\.ps1$/i.test(raw)) return pc.script(el, ctx, raw);
    if (c) { pc.key(c.name); pc.work9 += 3e-5 + 5e-6 * (input ? input.length : 0); if (c.run === 'missing' || c.only6 && !pc.lang6) return [{ _host: MISSING }]; return c.run(el, ctx, input || [], piped) || []; }
    if (l === 'cmd' || l === 'cmd.exe') { pc.key('cmd'); pc.shells.push({ sh: 'cmd', cwd: pc.cwd.slice() }); return CMDBANNER.split('\n'); }
    if (pc.lang6 && el.args.length && (l === 'powershell' || l === 'powershell.exe')) { pc.key('powershell -File'); var kid = [], run6; el.args.forEach(function (a) { if (a.p !== undefined) { kid.push('-' + a.p); if (a.colon) kid.push(str(ev(a.v, ctx))); } else flat(ev(a.v, ctx)).forEach(function (v) { kid.push(cell(v)); }); }); run6 = pc.child6(kid, pc.cwd); pc.exit6 = run6.code > 2147483647 ? run6.code - 4294967296 : run6.code; return run6.out; }
    if (l === 'powershell' || l === 'powershell.exe') { pc.key('powershell'); pc.psStart(); return PSBANNER.replace(/\n$/, '').split('\n').concat(['']); }
    if (l === 'exit') { if (pc.lang6 && ctx.in6) throw new Exit6(el.args.length && el.args[0].v ? num(ev(el.args[0].v, ctx)) : 0); pc.psExit(); return []; }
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
      var groups = [], at = {}; objs.forEach(function (o) { var d = o.dir; if (!at[d]) { at[d] = []; groups.push(d); } at[d].push(o); });
      return groups.map(function (d) { return '\n    Directory: ' + d + '\n\n\n' + table(at[d], viewCols([['Mode', 12, '', 'Mode'], ['LastWriteTime', 20, 'R', function (o) { var m = /^(\S+)\s+(\S+)$/.exec(o.stamp); return lpad(m[1], 10) + '  ' + lpad(m[2], 8); }], ['Length', 14, 'R', function (o) { return o.p.Length === null ? '' : String(o.p.Length); }], ['Name', null, '', 'Name']]), false) + '\n\n'; }).join('');
    } }
  };
  TYPES['System.IO.FileSystemInfo'].list = ['Name', 'Length', 'CreationTime', 'LastWriteTime', 'LastAccessTime', 'Mode'];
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
      p.Profile = dhcp ? SUFFIX : 'Unidentified network'; p.IPv4Address = me || ''; p.IPv6DefaultGateway = ''; p.IPv4DefaultGateway = dhcp ? '192.168.1.1' : ''; p.DNSServer = dhcp ? this.dnsServer() : 'fec0:0:0:ffff::1\nfec0:0:0:ffff::2\nfec0:0:0:ffff::3';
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
  PC.prototype.policyNow = function () { return this.policy.MachinePolicy && this.policy.MachinePolicy !== 'Undefined' ? this.policy.MachinePolicy : this.policy.Process && this.policy.Process !== 'Undefined' && (!this.polIn || this.shells.indexOf(this.polIn) >= 0) ? this.policy.Process : this.policy.CurrentUser !== 'Undefined' ? this.policy.CurrentUser : this.policy.LocalMachine !== 'Undefined' ? this.policy.LocalMachine : 'Restricted'; };
  PC.prototype.driveObj = function (name, root, prov) {
    var c = name === 'C', share = !c && /^\\\\/.test(root || '');
    var o = obj('System.Management.Automation.PSDriveInfo', { Name: name, Used: c ? TOTAL - this.freeBytes() : share ? SHARE_VOL.total - SHARE_VOL.free : null, Free: c ? this.freeBytes() : share ? SHARE_VOL.free : null, Provider: prov || 'FileSystem', Root: root });
    o.str = name; return o;
  };
  /* A file or folder as Get-ChildItem shows it. */
  PC.prototype.itemObj = function (f, dirParts) {
    var ro = f.d && dirParts.length === 3 && low(dirParts[1]) === 'users' && /^(desktop|documents|downloads|music|pictures|videos)$/i.test(f.n);
    var mode = (f.d ? 'd' : '-') + (f.d ? '-' : 'a') + (ro ? 'r' : '-') + (f.h ? 'h' : '-') + (f.s ? 's' : '-') + '-';
    var stamp = f.t.replace(/\s+/, ' '), when = dt(stamp + ':00'), o = obj('System.IO.FileSystemInfo', { Mode: mode, LastWriteTime: when, Length: f.d ? null : f.size, Name: f.n, FullName: this.here(dirParts.concat([f.n])) }), dot = f.d ? -1 : f.n.lastIndexOf('.');
    o.dir = this.here(dirParts).replace(/^(\\\\[^\\]+\\[^\\]+)\\$/, '$1'); o.stamp = stamp; o.x = { BaseName: dot < 0 ? f.n : f.n.slice(0, dot), Extension: dot < 0 ? '' : f.n.slice(dot), CreationTime: when, LastAccessTime: when, Exists: true, PSIsContainer: !!f.d };
    if (!f.d) { o.x.DirectoryName = o.dir; o.x.IsReadOnly = false; }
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
      if (/[*?]/.test(n) && sample && isObj(sample)) { allProps(sample).filter(function (k) { return wildRe(n).test(k); }).forEach(function (k) { out.push(k); }); return; }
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
    if (b.ExpandProperty !== undefined) { var en_ = cell(b.ExpandProperty), out = []; list.forEach(function (o) { var v = Array.isArray(o) ? undefined : prop(o, en_); if (v === undefined) ctx.error(el, 'Property "' + en_ + '" cannot be found.', 'InvalidArgument: (' + cell(o) + ':PSObject) [Select-Object], PSArgumentException', 'ExpandPropertyNotFound,' + CLASS('Select-Object')); else out = out.concat(flat(v)); }); return out; }
    if (b.Property === undefined) return list;
    var props = propList(b.Property, ctx, list[0]);
    return list.map(function (o) {
      var p = {}; props.forEach(function (x) { if (typeof x === 'object') p[x.label] = x.get(o); else { var v = Array.isArray(o) ? (/^(length|count)$/i.test(x) ? o.length : undefined) : prop(o, x); p[propName(o, x)] = v === undefined ? null : v; } });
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
    return input.filter(function (x) { var v = Array.isArray(x) ? (/^(length|count)$/i.test(pn) ? x.length : null) : prop(x, pn); if (v === undefined) v = null; return op ? truthy(compare(op, v, value, /^c/i.test(opArg.p))) : truthy(v); });
  });
  def('Sort-Object', 'u', { pos: ['Property'], named: ['InputObject'], sw: ['Descending', 'Unique', 'CaseSensitive'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), props = b.Property === undefined ? [null] : propList(b.Property, ctx, input[0]);
    var keyOf = function (o, p) { return p === null ? o : typeof p === 'object' ? p.get(o) : prop(o, p); };
    var list = input.map(function (o, i) { return { o: o, i: i }; });
    list.sort(function (x, y) { for (var j = 0; j < props.length; j++) { var c = sortKey(keyOf(x.o, props[j]), keyOf(y.o, props[j])); if (c) return b.Descending ? -c : c; } return x.i - y.i; });
    if (b.Unique) list = list.filter(function (x, j) { return !j || props.some(function (p) { return sortKey(keyOf(x.o, p), keyOf(list[j - 1].o, p)) !== 0; }); });
    return list.map(function (x) { return x.o; });
  });
  def('ForEach-Object', 'c', { pos: ['Process'], named: ['MemberName', 'Begin', 'End', 'InputObject'], sw: [] }, function (el, ctx, input) {
    var bl = el.args.filter(function (a, j) { return a.p === undefined && a.v && a.v.k === 'sb' && !(j && el.args[j - 1].p !== undefined); });
    if (bl.length > 1 && bl.length < 4) el = { k: el.k, name: el.name, who: el.who, at: el.at, end: el.end, ea: el.ea, args: [{ p: 'Begin' }, bl[0], { p: 'Process' }, bl[1]].concat(bl[2] ? [{ p: 'End' }, bl[2]] : []) };
    var b = bind(el, this.spec, ctx), out = [], ends = function (sb) { if (sb && sb.k === 'sb') out = out.concat(runStmts(sb.body, ctx)); };
    if (b.Process && b.Process.k === 'sb' || b.Begin || b.End) { ends(b.Begin); if (b.Process) input.forEach(function (x) { each(b.Process, ctx, x).forEach(function (y) { out.push(y); }); }); ends(b.End); return out; }
    var m = cell(b.Process === undefined ? b.MemberName : b.Process); input.forEach(function (x) { var v = prop(x, m); if (v !== undefined) out = out.concat(flat(v)); }); return out;
  });
  def('Measure-Object', 'u', { pos: ['Property'], named: ['InputObject'], sw: ['Sum', 'Average', 'Maximum', 'Minimum', 'Line', 'Word', 'Character'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pn = b.Property === undefined ? null : cell(b.Property), vals = input.map(function (o) { return pn ? prop(o, pn) : o; }).filter(function (v) { return v !== undefined && v !== null; });
    if (b.Line || b.Word || b.Character) return [textMeasure6(vals, b)];
    var top6 = function (d) { return vals.reduce(function (m, x) { return m === null || sortKey(x, m) * d > 0 ? x : m; }, null); };
    var sums = b.Sum || b.Average, bad = sums ? vals.filter(function (x) { return isNaN(num(x)); }) : [];
    bad.forEach(function (x) { ctx.error(el, 'Input object "' + cell(x) + '" is not numeric.', 'InvalidType: (' + cell(x) + ':' + typeName(x).split('.').pop() + ') [Measure-Object], PSInvalidCastException', 'NonNumericInputObject,' + CLASS('Measure-Object')); });
    var sum = sums ? vals.filter(function (x) { return bad.indexOf(x) < 0; }).reduce(function (a, x) { return a + num(x); }, 0) : 0;
    var o = obj('Microsoft.PowerShell.Commands.GenericMeasureInfo', { Count: vals.length, Average: b.Average ? (vals.length ? sum / vals.length : null) : null, Sum: b.Sum ? sum : null, Maximum: b.Maximum ? top6(1) : null, Minimum: b.Minimum ? top6(-1) : null, Property: pn || null });
    o.str = 'Microsoft.PowerShell.Commands.GenericMeasureInfo'; return [o];
  });
  /* Format-Table and Format-List lay the objects out there and then: what comes out is text to show, and nothing can be sorted or chosen after it. */
  var formatCmd = function (kind) {
    return function (el, ctx, input) {
      if (input.some(Array.isArray)) input = [].concat.apply([], input);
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
  def('Write-Output', 'u', { pos: [], named: ['InputObject'], sw: ['NoEnumerate'], rest: true }, function (el, ctx) { var b = bind(el, this.spec, ctx), out = []; b._pos.concat(b.InputObject === undefined ? [] : [b.InputObject]).forEach(function (v) { out = out.concat(v === null ? [v] : flat(v)); }); return out; });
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
        if (!h.length && !/[*?]/.test(n) && !ctx.scope.get('function:' + low(n))) ctx.error(el, 'The term \'' + n + '\' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', 'ObjectNotFound: (' + n + ':String) [Get-Command], CommandNotFoundException', 'CommandNotFoundException,Microsoft.PowerShell.Commands.GetCommandCommand');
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
    if (!c || !SYN[c.name]) return ['(The practice PC doesn’t have the help for ' + n + '. On a real PC, Get-Help ' + n + ' shows it, once Update-Help has downloaded it.)'];
    if (b.Examples || b.Full || b.Detailed || b.Online) return ['(The practice PC shows the start of the help only. On a real PC, after Update-Help, Get-Help ' + c.name + ' -Examples shows worked examples.)'];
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
  def('Get-Content', 'm', { pos: ['Path'], named: ['TotalCount', 'Tail', 'Head', 'First', 'Last', 'Encoding', 'LiteralPath'], sw: ['Raw'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    (b.Path === undefined ? paths6(input) : /[*?]/.test(cell(b.Path)) ? globs6(pc, cell(b.Path)).map(function (x) { return pc.here(x.parts); }) : names(b.Path)).forEach(function (path) {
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
      var said = []; if (!may6(ctx, b, (add ? 'Add' : 'Set') + ' Content', 'Path: ' + pc.here(parts), said)) return said;
      var text = val.map(function (v) { return cell(v); }).join('\n') + '\n', f = dir.k[low(parts[parts.length - 1])];
      if (f && add && f.text !== null && f.text !== '' && !/\n$/.test(f.text)) f.text += '\n';
      pc.writeFile(pc.here(parts), text, add);
      return said;
    };
  };
  def('Set-Content', 'm', { pos: ['Path', 'Value'], named: ['Encoding'], sw: ['Force', 'NoNewline', 'PassThru'] }, setContent(false));
  def('Add-Content', 'm', { pos: ['Path', 'Value'], named: ['Encoding'], sw: ['Force', 'NoNewline', 'PassThru'] }, setContent(true));
  def('Test-Path', 'm', { pos: ['Path'], named: ['PathType'], sw: ['IsValid'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; return names(b.Path).map(function (p) { if (/[*?]/.test(p)) return globs6(pc, p, true).length > 0; var parts = pc.psParts(p), n = parts && pc.node(parts); if (n && b.PathType !== undefined) return low(cell(b.PathType)) === 'container' ? !!n.d : !n.d; return !!n && !pc.locked(parts); }); });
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
      BiosManufacturer: 'Dell Inc.', BiosSMBIOSBIOSVersion: '1.14.0', CsDNSHostName: HOST, CsDomain: pc.dom ? DOMAIN : 'WORKGROUP', CsManufacturer: 'Dell Inc.', CsModel: 'OptiPlex 7010', CsName: HOST, CsTotalPhysicalMemory: 16865296384,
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
    if (c === 'win32_computersystem') return [obj(CIM + 'Win32_ComputerSystem', { Name: HOST, PrimaryOwnerName: 'Sam', Domain: pc.dom ? DOMAIN : 'WORKGROUP', TotalPhysicalMemory: 16865296384, Model: 'OptiPlex 7010', Manufacturer: 'Dell Inc.', UserName: HOST + '\\' + pc.who(), NumberOfProcessors: 1 })];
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
    return [pc.ipCfg()].concat(pc.wifiCfg());
  });
  def('Get-NetAdapter', 'ad', { pos: ['Name'], named: ['InterfaceDescription', 'InterfaceIndex'], sw: ['Physical', 'IncludeHidden'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    if (b.Name !== undefined && !names(b.Name).some(function (n) { return wildRe(n).test(NICNAME); })) { ctx.error(el, 'No MSFT_NetAdapter objects found with property \'Name\' equal to \'' + names(b.Name)[0] + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + names(b.Name)[0] + ':String) [Get-NetAdapter], CimJobException', 'CmdletizationQuery_NotFound_Name,Get-NetAdapter'); return []; }
    return [pc.adapterObj()].concat(b.Name === undefined ? pc.wifiNic() : []);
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
    var look = pc.lookup(t), ip = look.none ? '' : look.ip, res = look.none ? 'none' : pc.reach(ip), m = pc.mach(ip), me = pc.myIp(), warn = [];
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
      pc.policy[scope] = pol === 'Default' ? 'Undefined' : pol; if (scope === 'Process') pc.polIn = pc.shells[pc.shells.length - 1];      // for this window only: it goes when the window does
      if (pc.policy.MachinePolicy && pc.policy.MachinePolicy !== 'Undefined') { var t2 = psErrText(ctx, el.at, el.end, 'Set-ExecutionPolicy', 'Windows PowerShell updated your execution policy successfully, but the setting is overridden by a policy defined at a more specific scope.  Due to the override, your shell will retain its current effective execution policy of ' + pc.policy.MachinePolicy + '. Type "Get-ExecutionPolicy -List" to view your execution policy settings. For more information please see "Get-Help Set-ExecutionPolicy".', 'PermissionDenied: (:) [Set-ExecutionPolicy], SecurityException', 'ExecutionPolicyOverride,' + CLASS('Set-ExecutionPolicy')); pc.err = t2; return t2 + '\n'; }
      return '';
    };
    pc.key('Set-ExecutionPolicy');
    if (b.Force) { var r = go(); return r ? [{ _host: r.replace(/\n$/, '') }] : []; }
    ctx.ask = true;
    return ['\nExecution Policy Change\n' + wrapText('The execution policy helps protect you from scripts that you do not trust. Changing the execution policy might expose you to the security risks described in the about_Execution_Policies help topic at https:/go.microsoft.com/fwlink/?LinkID=135170. Do you want to change the execution policy?', WRAP) + '\n' + choose(pc, 'n', go)];
  });
  /* .\name.ps1: a script, if the execution policy lets scripts run. It runs in a scope of its own, and its output is one stream. */
  PC.prototype.script = function (el, ctx, raw) {
    var pc = this, rel = /[\\\/]/.test(raw), parts = pc.psParts(raw.replace(/^\.\//, '.\\')), f = rel && parts && pc.node(parts);
    if (!f || f.d) {
      var there = !rel && pc.node(pc.cwd.concat([raw])), t = psErrText(ctx, el.at, el.at + raw.length, raw, 'The term \'' + raw + '\' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', 'ObjectNotFound: (' + raw + ':String) [], CommandNotFoundException', 'CommandNotFoundException');
      if (there) t += '\n\n\nSuggestion [3,General]: The command ' + raw + ' was not found, but does exist in the current location. Windows PowerShell does not load commands from the current location by default. If you trust this command, instead type: ".\\' + raw + '". See "get-help about_Command_Precedence" for more details.';
      throw new PsErr(t);
    }
    var full = pc.here(pc.canon(parts)), pol = pc.policyNow();
    pc.key('script');
    if (pol === 'Restricted') throw new PsErr(psErrText(ctx, el.at, el.end, raw, 'File ' + full + ' cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.', 'SecurityError: (:) [], PSSecurityException', 'UnauthorizedAccess'));
    if (pol === 'AllSigned' && unsigned9(pc, f, full)) throw new PsErr(psErrText(ctx, el.at, el.end, raw, unsigned9(pc, f, full), 'SecurityError: (:) [], PSSecurityException', 'UnauthorizedAccess'));
    if (f.text === null) return [];
    var sub = ctx.child(f.text, full), stmts;
    try { stmts = psParse(f.text); } catch (e) { if (e instanceof PsSyntax) throw new PsErr(parseErrText(sub, e)); throw e; }
    sub.in6 = true;
    if (el.op === '.') sub.scope = ctx.scope;       // Level 5: `. .\\tools.ps1` keeps the script's functions and variables
    try { return call5(el, ctx, sub, stmts, stmts[0] && stmts[0].k === 'param' ? stmts[0].params : null, raw); } catch (e) { if (!(e instanceof Exit6)) throw e; pc.exit6 = e.code; return e.out; }
  };
  function parseErrText(ctx, e) {
    var src = ctx.src, at = Math.min(e.at, src.length), before = src.slice(0, at), ln = before.split('\n').length, ls = before.lastIndexOf('\n') + 1, le = src.indexOf('\n', at); if (le < 0) le = src.length;
    return (ctx.file ? 'At ' + ctx.file + ':' + ln + ' char:' + (at - ls + 1) : 'At line:' + ln + ' char:' + (at - ls + 1)) + '\n+ ' + src.slice(ls, le) + '\n+ ' + pad('', at - ls) + new Array(Math.max(1, Math.min(e.len || 1, le - at)) + 1).join('~') + '\n' + wrapText(e.msg, WRAP) +
      '\n    + CategoryInfo          : ParserError: (:) [], ' + (ctx.file ? 'ParseException' : 'ParentContainsErrorRecordException') + '\n    + FullyQualifiedErrorId : ' + e.id;
  }
  /* A whole command typed at PS C:\...> (once it is complete): parsed, run a statement at a time, and laid out. */
  PC.prototype.psLine = function (text) {
    var frame = this.shells[this.shells.length - 1], ctx = new Ctx(this, frame.scope, text, null), stmts, blocks = [], k;
    this.line = text;
    try { stmts = psParse(text); } catch (e) { if (e instanceof PsSyntax) { var t = parseErrText(ctx, e); this.err = t; return t + '\n'; } throw e; }
    for (k = 0; k < stmts.length; k++) {
      var out = []; ctx.errs = []; ctx.items = out;
      try { ctx.st = stmts[k]; runStmt(stmts[k], ctx); } catch (e) { if (e instanceof Wait6) { e.out.forEach(function (x) { out.push(x); }); out.push({ _host: e.q }); ctx.ask = true; this.pending = function () { return ''; }; this.pending.blank = true; this.pending.hide = this.pending.stars = !!e.hide; } else if (e instanceof PsErr) { (e.out || []).forEach(function (x) { out.push(x); }); ctx.errs.push(e.text); this.err = e.text; shown6(ctx, e.text); } else if (!(e instanceof Ret || e instanceof Brk || e instanceof Cnt)) throw e; }
      this.ok6 = !ctx.errs.length;
      if (ctx.errs.length && !this.lang6) blocks.push(ctx.errs.join('\n\n') + '\n');
      if (out.some(function (x) { return x !== null && x !== undefined; })) blocks.push(outDefault(out));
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


  /* ════════════ Looking after Windows (Level 3) ════════════
     Permissions on folders (icacls), local groups and shares (net localgroup, net share), the registry (reg), Group Policy (gpresult,
     gpupdate), scheduled tasks (schtasks and the ScheduledTasks cmdlets), the event logs (Get-WinEvent), updates and restore points
     (Get-HotFix, Get-ComputerRestorePoint, Checkpoint-Computer), and backups (robocopy to the file server's Backups share, Get-FileHash).
     Everything here starts as the PC is, so Levels 1 and 2 see nothing new unless they use these commands. */
  var SYSN = 'NT AUTHORITY\\SYSTEM', ADMN = 'BUILTIN\\Administrators', USRN = 'BUILTIN\\Users', AUN = 'NT AUTHORITY\\Authenticated Users', EVN = 'Everyone';
  var ace = function (who, perm, f, more) { return { who: who, perm: perm, f: f || '', split: !!(more && more.split), label: !!(more && more.label) }; };
  PC.prototype.l3 = function () {
    var c = this.c, me = this;
    c.acl = [ace(ADMN, 'F', '(OI)(CI)'), ace(SYSN, 'F', '(OI)(CI)'), ace(USRN, 'RX', '(OI)(CI)'), ace(AUN, 'M', '(OI)(CI)(IO)', { split: true }), ace(AUN, 'AD', ''), ace('Mandatory Label\\High Mandatory Level', 'NW', '(OI)(NP)(IO)', { label: true })]; c.prot = true;
    var users = c.k.users;
    users.acl = [ace(SYSN, 'F', '(OI)(CI)'), ace(ADMN, 'F', '(OI)(CI)'), ace(USRN, 'RX', ''), ace(USRN, 'GR,GE', '(OI)(CI)(IO)'), ace(EVN, 'RX', ''), ace(EVN, 'GR,GE', '(OI)(CI)(IO)')]; users.prot = true;
    ['sam', 'jo', 'itadmin'].forEach(function (k) { var p = users.k[k]; p.acl = [ace(SYSN, 'F', '(OI)(CI)'), ace(ADMN, 'F', '(OI)(CI)'), ace(HOST + '\\' + p.n, 'F', '(OI)(CI)')]; p.prot = true; p.owner = HOST + '\\' + p.n; });
    ['windows', 'program files', 'program files (x86)', 'perflogs'].forEach(function (k) { c.k[k].sysacl = true; }); users.k.public.sysacl = true;
    this.shares.backups = D('Backups', [D('RECEPTION-PC', [D('Documents', [F('rota-2026.xlsx', 20480, { t: '01/12/2026  17:30' })], { t: '01/12/2026  17:30' })], { t: '01/12/2026  17:30' })], { t: '01/12/2026  17:30' });
    this.lgroups = {}; this.netShares = []; this.gpo = null; this.reg = regTree(); this.tasks = taskList(); this.logs = eventLogs(); this.rps = restorePoints(); this.hotfixes = HOTFIXES;
  };

  /* ── permissions ── */
  /* A folder's or file's permissions as icacls lists them: its own entries, then those it takes from the folder above, (I). */
  PC.prototype.chain = function (parts) { var n = this.root(parts), out = n ? [n] : [], i; for (i = 1; i < parts.length && n; i++) { n = n.d ? n.k[low(parts[i])] : null; if (n) out.push(n); } return out; };
  var inherit = function (list, dir) {
    var out = [];
    list.forEach(function (e) {
      var a = e.a, f = a.f, oi = /\(OI\)/.test(f), ci = /\(CI\)/.test(f), np = /\(NP\)/.test(f);
      if (a.label || !/\(OI\)|\(CI\)/.test(f)) return;
      if (!dir) { if (oi) out.push({ a: ace(a.who, a.perm, ''), i: true }); return; }
      if (ci) {
        var keep = np ? '' : f.replace('(IO)', '').replace('(NP)', '');
        if (a.split) { out.push({ a: ace(a.who, a.perm, ''), i: true }); out.push({ a: ace(a.who, a.perm, '(OI)(CI)(IO)', { split: true }), i: true }); }
        else out.push({ a: ace(a.who, a.perm, keep), i: true });
      } else if (oi && !np) out.push({ a: ace(a.who, a.perm, '(OI)(IO)'), i: true });
    });
    return out;
  };
  PC.prototype.aclOf = function (parts) {
    var nodes = this.chain(parts), eff = [];
    nodes.forEach(function (n, j) {
      var mine = (n.acl || []).map(function (a) { return { a: a, i: false }; });
      eff = mine.concat(j > 0 && !n.prot ? inherit(eff, n.d) : []);
    });
    return eff;
  };
  var aceText = function (e) { return e.a.who + ':' + (e.i ? '(I)' : '') + e.a.f + '(' + e.a.perm + ')'; };
  PC.prototype.sysAcl = function (parts) { return this.chain(parts).some(function (n) { return n && n.sysacl; }); };
  PC.prototype.customAcl = function (parts) { return this.chain(parts).some(function (n) { return n && n.custom; }); };
  /* What the signed-in person's own account and groups may do there: r (read) and w (change). */
  PC.prototype.rights = function (parts) {
    var me = HOST + '\\' + this.who(), mine = [me, USRN, EVN, AUN, 'NT AUTHORITY\\INTERACTIVE'].concat(this.groupsOf(this.who()).map(function (g) { return GROUPS[low(g)] ? 'BUILTIN\\' + g : HOST + '\\' + g; }));
    var r = false, w = false;
    this.aclOf(parts).forEach(function (e) { if (/\(IO\)/.test(e.a.f) || mine.indexOf(e.a.who) < 0) return; if (/^(F|M|RX|R)$|GR/.test(e.a.perm)) r = true; if (/^(F|M|W)$/.test(e.a.perm)) w = true; });
    return { r: r, w: w };
  };
  var PERMS = /^(F|M|RX|R|W|D|N)$/i;
  /* A name as Windows finds it: BUILTIN\Users, NT AUTHORITY\Authenticated Users, OFFICE-PC14\Jo, or null if there's nobody by that name. */
  PC.prototype.sid = function (name) {
    var n = String(name).replace(/^\*/, ''), k = low(n).replace(/^(builtin|nt authority|office-pc14|\.)\\/, ''), WELL = { users: USRN, administrators: ADMN, guests: 'BUILTIN\\Guests', 'remote desktop users': 'BUILTIN\\Remote Desktop Users', 'authenticated users': AUN, system: SYSN, everyone: EVN, interactive: 'NT AUTHORITY\\INTERACTIVE', 'creator owner': 'CREATOR OWNER' };
    if (WELL[k]) return WELL[k];
    if (this.users[k]) return HOST + '\\' + this.users[k].n;
    if (this.lgroups[k]) return HOST + '\\' + this.lgroups[k].n;
    return null;
  };
  /* Who may change a folder's permissions: an administrator anywhere but Windows' own folders, or its owner (a person's own profile). */
  PC.prototype.canChange = function (parts) {
    if (this.sysAcl(parts)) return false;
    if (this.admin) return true;
    if (parts.length >= 3 && low(parts[1]) === 'users' && low(parts[2]) === low(this.who())) return true;
    return this.chain(parts).some(function (n) { return n && n.owner === HOST + '\\Sam'; });
  };
  var ICACLS_USE = 'ICACLS name /save aclfile [/T] [/C] [/L] [/Q]\n    stores the DACLs for the files and folders that match the name\n    into aclfile for later use with /restore. Note that SACLs,\n    owner, or integrity labels are not saved.\n\nICACLS directory [/substitute SidOld SidNew [...]] /restore aclfile\n                 [/C] [/L] [/Q]\n    applies the stored DACLs to files in directory.\n\nICACLS name /setowner user [/T] [/C] [/L] [/Q]\n    changes the owner of all matching names. This option does not\n    force a change of ownership; use the takeown.exe utility for\n    that purpose.\n\n(The practice PC shows the start of the help. A real PC goes on to list every option, and the letters for each permission.)';
  PC.prototype.icacls = function (args) {
    var me = this, done = [], ok = 0, bad = 0, out = [], i;
    this.key('icacls');
    if (!args.length || args[0] === '/?') return ICACLS_USE;
    var name = args[0], ops = args.slice(1), parts = this.parts(name), n = parts && this.node(parts);
    var tally = function () { return 'Successfully processed ' + ok + ' files; Failed processing ' + bad + ' files'; };
    var no = function (msg) { bad++; out.push(me.fail(name + ': ' + msg)); return out.concat([tally()]).join('\n'); };
    var noWho = function (who) { bad++; out.push(me.fail(who + ': No mapping between account names and security IDs was done.')); return out.concat([tally()]).join('\n'); };
    if (parts && /^\\\\/.test(parts[0]) && n) return '(The practice PC can’t read the permissions of the file server’s folders. On a real PC, icacls lists them, by the server’s own names for its groups, if you’re allowed to read them.)';
    if (!n) return no('The system cannot find the file specified.');
    if (!ops.length) {
      if (this.sysAcl(parts)) return '(The practice PC doesn’t keep the permissions of Windows’ own folders. On a real PC, icacls lists a long set here, led by NT SERVICE\\TrustedInstaller.)';
      if (this.locked(parts)) return no('Access is denied.');
      var lines = this.aclOf(parts).map(aceText);
      ok = 1;
      return name + ' ' + lines.map(function (l, j) { return j ? pad('', name.length + 1) + l : l; }).join('\n') + '\n\n' + tally();
    }
    var todo = [];
    for (i = 0; i < ops.length; i++) {
      var o = low(ops[i]), m;
      if (/^\/(t|c|q|l)$/.test(o)) continue;
      if ((m = /^\/grant(:r)?$/.exec(o))) { var g = [], r = !!m[1]; while (i + 1 < ops.length && !/^\//.test(ops[i + 1])) g.push(ops[++i]); if (!g.length) return this.fail('Invalid parameter "' + ops[i] + '"'); todo.push({ k: 'grant', r: r, list: g }); continue; }
      if ((m = /^\/remove(:g|:d)?$/.exec(o))) { var rm = []; while (i + 1 < ops.length && !/^\//.test(ops[i + 1])) rm.push(ops[++i]); if (!rm.length) return this.fail('Invalid parameter "' + ops[i] + '"'); todo.push({ k: 'remove', list: rm }); continue; }
      if ((m = /^\/inheritance:(e|d|r)$/.exec(o))) { todo.push({ k: 'inh', how: m[1] }); continue; }
      if (o === '/reset') { todo.push({ k: 'reset' }); continue; }
      if (/^\/(deny|save|restore|setowner|findsid|verify|substitute|setintegritylevel)/.test(o)) return MISSING;
      return this.fail('Invalid parameter "' + ops[i] + '"');
    }
    /* each name and permission is checked before anything changes */
    for (i = 0; i < todo.length; i++) {
      var t = todo[i];
      if (t.k === 'grant') {
        t.aces = [];
        for (var j = 0; j < t.list.length; j++) {
          var gm = /^(.+?):((?:\((?:OI|CI|IO|NP)\))*)\(?([A-Za-z]+)\)?$/i.exec(t.list[j]);
          if (!gm || !PERMS.test(gm[3])) return this.fail('Invalid parameter "' + t.list[j] + '"');
          var who = this.sid(gm[1]); if (!who) return noWho(gm[1]);
          var fl = gm[2].toUpperCase(), order = ['(OI)', '(CI)', '(IO)', '(NP)'].filter(function (x) { return fl.indexOf(x) >= 0; }).join('');
          t.aces.push(ace(who, gm[3].toUpperCase(), order));
        }
      }
      if (t.k === 'remove') { t.sids = []; for (var k2 = 0; k2 < t.list.length; k2++) { var s = this.sid(t.list[k2]); if (!s) return noWho(t.list[k2]); t.sids.push(s); } }
    }
    if (!this.canChange(parts) || this.locked(parts)) return no('Access is denied.');
    var RANK = ['R', 'RX', 'M', 'F'];
    todo.forEach(function (t) {
      var own = n.acl || [];
      if (t.k === 'grant') t.aces.forEach(function (a) {
        if (t.r) own = own.filter(function (x) { return x.who !== a.who; });
        var same = own.filter(function (x) { return x.who === a.who && x.f === a.f; })[0];
        if (same) { if (RANK.indexOf(a.perm) > RANK.indexOf(same.perm)) same.perm = a.perm; }
        else own = [a].concat(own);
      });
      if (t.k === 'remove') own = own.filter(function (x) { return t.sids.indexOf(x.who) < 0; });
      if (t.k === 'inh') {
        if (t.how === 'e') n.prot = false;
        else { if (t.how === 'd' && !n.prot) { var p = parts.slice(0, -1), up = p.length ? me.aclOf(p) : []; own = own.concat(inherit(up, n.d).map(function (e) { return e.a; })); } n.prot = true; }
      }
      if (t.k === 'reset') { own = []; n.prot = false; }
      n.acl = own; n.custom = true;
    });
    ok = 1;
    return 'processed file: ' + name + '\n' + tally();
  };
  /* net localgroup, for groups of your own (Level 3): made, filled and removed. Windows' own groups work as before. */
  PC.prototype.ownGroup = function (rest, sw) {
    var me = this, k = low(rest[0]), g = this.lgroups[k], add = sw.indexOf('/add') >= 0, del = sw.indexOf('/delete') >= 0 || sw.indexOf('/del') >= 0;
    if (!g && !(add && rest.length === 1)) return null;
    this.key(rest.length === 1 && (add || del) ? 'net localgroup /group' : rest.length > 1 ? 'net localgroup /add' : 'net localgroup');
    if (rest.length === 1 && (add || del)) {
      if (!this.admin) return this.fail(SYS5);
      if (add) { if (this.users[k]) return this.fail('System error 1379 has occurred.\n\nThe specified local group already exists.'); this.lgroups[k] = { n: rest[0], c: '' }; return DONE; }
      delete this.lgroups[k]; keys(this.users).forEach(function (u) { me.users[u].groups = me.users[u].groups.filter(function (x) { return low(x) !== k; }); }); return DONE;
    }
    if (rest.length === 1) {
      var members = keys(this.users).map(function (u) { return me.users[u]; }).filter(function (u) { return u.groups.some(function (x) { return low(x) === k; }); }).map(function (u) { return u.n; }).sort();
      return pad('Alias name', 15) + g.n + '\n' + pad('Comment', 15) + g.c + '\n\nMembers\n\n' + new Array(80).join('-') + '\n' + members.join('\n') + (members.length ? '\n' : '') + DONE;
    }
    if (!this.admin) return this.fail(SYS5);
    var errs = [];
    rest.slice(1).forEach(function (name) {
      var u = me.users[low(name)];
      if (!u) { errs.push('There is no such global user or group: ' + name + '.\n\nMore help is available by typing NET HELPMSG 3783.'); return; }
      var has = u.groups.some(function (x) { return low(x) === k; });
      if (add) { if (has) errs.push('System error 1378 has occurred.\n\nThe specified account name is already a member of the group.'); else u.groups.push(g.n); }
      else if (del) { if (!has) errs.push('System error 1377 has occurred.\n\nThe specified account name is not a member of the group.'); else u.groups = u.groups.filter(function (x) { return low(x) !== k; }); }
    });
    if (!add && !del) return this.fail('The syntax of this command is:\n\nNET LOCALGROUP\n[groupname [/COMMENT:"text"]] [/DOMAIN]');
    return errs.length ? this.fail(errs[0]) : DONE;
  };
  /* net share: the PC's own shared folders. C$, IPC$ and ADMIN$ are Windows' own. */
  var SHARE_PERM = { read: 'READ', change: 'CHANGE', full: 'FULL' };
  PC.prototype.netShare = function (rest) {
    var me = this, sw = rest.filter(function (x) { return /^\//.test(x); }), args = rest.filter(function (x) { return !/^\//.test(x); });
    this.key('net share');
    var row = function (a, b, c) { return (pad(a, 13) + pad(b, 32) + (c || '')).replace(/\s+$/, ''); };
    if (!args.length) {
      var all = [['C$', 'C:\\', 'Default share'], ['IPC$', '', 'Remote IPC'], ['ADMIN$', 'C:\\WINDOWS', 'Remote Admin']].concat(this.netShares.map(function (s) { return [s.n, s.path, s.remark]; }));
      all.sort(function (x, y) { return low(x[0]) < low(y[0]) ? -1 : low(x[0]) > low(y[0]) ? 1 : 0; });      // in order of name, as the docs' own example shows
      return 'Share name   Resource                        Remark\n\n' + new Array(80).join('-') + '\n' + all.map(function (r) { return row(r[0], r[1], r[2]); }).join('\n') + '\n' + DONE;
    }
    var eq = /^([^=]+)=(.+)$/.exec(args[0]), nm = eq ? eq[1] : args[0], s = this.netShares.filter(function (x) { return low(x.n) === low(nm); })[0];
    if (sw.some(function (x) { return /^\/del(ete)?$/i.test(x); })) {
      if (!s) return this.fail('This shared resource does not exist.\n\nMore help is available by typing NET HELPMSG 2310.');
      if (!this.admin) return this.fail(SYS5);
      this.netShares = this.netShares.filter(function (x) { return x !== s; }); return s.n + ' was deleted successfully.';
    }
    if (!eq) {
      if (/^(c\$|ipc\$|admin\$)$/i.test(nm)) { var d = { 'c$': ['C$', 'C:\\', 'Default share'], 'ipc$': ['IPC$', '', 'Remote IPC'], 'admin$': ['ADMIN$', 'C:\\WINDOWS', 'Remote Admin'] }[low(nm)]; s = { n: d[0], path: d[1], remark: d[2], perms: [] }; }
      if (!s) return this.fail('This shared resource does not exist.\n\nMore help is available by typing NET HELPMSG 2310.');
      var r = function (k, v) { return (pad(k, 18) + (v || '')).replace(/\s+$/, ''); };
      return [r('Share name', s.n), r('Path', s.path), r('Remark', s.remark), r('Maximum users', 'No limit'), r('Users'), r('Caching', 'Manual caching of documents'), r('Permission', s.perms.length ? s.perms[0].join(', ') : '')].concat(s.perms.slice(1).map(function (p) { return pad('', 18) + p.join(', '); })).join('\n') + '\n\n' + DONE;
    }
    if (!this.admin) return this.fail(SYS5);
    var parts = this.parts(eq[2]), n = parts && this.node(parts);
    if (!n || !n.d) return this.fail('The system cannot find the file specified.');
    if (s) return this.fail('System error 2118 has occurred.\n\nThe share name entered is already in use on this server.');
    var perms = [], bad = null, remark = '';
    sw.forEach(function (x) {
      var g = /^\/grant:(.+),(read|change|full)$/i.exec(x), rm = /^\/remark:(.*)$/i.exec(x);
      if (g) { var who = me.sid(g[1]); if (!who) bad = bad || 'The user name could not be found.\n\nMore help is available by typing NET HELPMSG 2221.'; else perms.push([who, SHARE_PERM[low(g[2])]]); }
      else if (rm) remark = rm[1];
      else if (!/^\/(users|unlimited|cache)/i.test(x)) bad = bad || 'The syntax of this command is:\n\nNET SHARE\nsharename\n          sharename=drive:path [/GRANT:user,[READ | CHANGE | FULL]]\n                               [/USERS:number | /UNLIMITED]\n                               [/REMARK:"text"]\n                               [/CACHE:Manual | Documents| Programs | BranchCache | None]\n          sharename [/USERS:number | /UNLIMITED]\n                    [/REMARK:"text"]\n                    [/CACHE:Manual | Documents | Programs | BranchCache | None]\n          {sharename | devicename | drive:path} /DELETE\n          sharename \\\\computername /DELETE';
    });
    if (bad) return this.fail(bad);
    this.netShares.push({ n: nm, path: this.here(this.canon(parts)), remark: remark, perms: perms.length ? perms : [[EVN, 'READ']] });
    return nm + ' was shared successfully.';
  };

  /* ── the registry ──
     A few keys, as Windows 11 25H2 has them. HKEY_CURRENT_USER is the signed-in account's own: Sam's in Sam's Command Prompt, and
     ITAdmin's in an administrator's, because Run as administrator signs in as ITAdmin. */
  var HIVES = { hklm: 'HKEY_LOCAL_MACHINE', hkey_local_machine: 'HKEY_LOCAL_MACHINE', hkcu: 'HKEY_CURRENT_USER', hkey_current_user: 'HKEY_CURRENT_USER', hkcr: 'HKEY_CLASSES_ROOT', hkey_classes_root: 'HKEY_CLASSES_ROOT', hku: 'HKEY_USERS', hkey_users: 'HKEY_USERS', hkcc: 'HKEY_CURRENT_CONFIG', hkey_current_config: 'HKEY_CURRENT_CONFIG' };
  var RUNKEY = 'Software\\Microsoft\\Windows\\CurrentVersion\\Run', POLKEY = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows\\PowerShell';
  function regTree() {
    var R = {}, put = function (store, path, vals) { R[store + '|' + low(path)] = { n: path, v: vals.map(function (x) { return { n: x[0], t: x[1], d: x[2] }; }) }; };
    put('m', 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', [['SystemRoot', 'REG_SZ', 'C:\\WINDOWS'], ['BuildBranch', 'REG_SZ', 'ge_release'], ['CurrentBuild', 'REG_SZ', '26200'], ['CurrentBuildNumber', 'REG_SZ', '26200'],
      ['CurrentMajorVersionNumber', 'REG_DWORD', 10], ['CurrentMinorVersionNumber', 'REG_DWORD', 0], ['CurrentType', 'REG_SZ', 'Multiprocessor Free'], ['CurrentVersion', 'REG_SZ', '6.3'], ['DisplayVersion', 'REG_SZ', '25H2'], ['EditionID', 'REG_SZ', 'Professional'],
      ['InstallationType', 'REG_SZ', 'Client'], ['ProductName', 'REG_SZ', 'Windows 10 Pro'], ['RegisteredOrganization', 'REG_SZ', ''], ['RegisteredOwner', 'REG_SZ', 'Sam'], ['ReleaseId', 'REG_SZ', '2009'], ['UBR', 'REG_DWORD', 7623]]);
    put('m', 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', [['SecurityHealth', 'REG_EXPAND_SZ', '%windir%\\system32\\SecurityHealthSystray.exe']]);
    put('Sam', 'HKEY_CURRENT_USER\\' + RUNKEY, [['OneDrive', 'REG_SZ', '"C:\\Users\\Sam\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background'], ['PhotoSync', 'REG_SZ', '"C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSync.exe" --tray']]);
    put('ITAdmin', 'HKEY_CURRENT_USER\\' + RUNKEY, [['OneDrive', 'REG_SZ', '"C:\\Users\\ITAdmin\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background']]);
    return R;
  }
  /* A typed key name as { store, n (the name as reg prints it) }, or null if its hive isn't one reg knows. */
  PC.prototype.regKey = function (typed) {
    var t = String(typed).replace(/^\\\\\.\\/, '').replace(/\\+$/, ''), m = /^([^\\:]+):?(\\.*)?$/.exec(t);
    if (!m || !HIVES[low(m[1])]) return null;
    var hive = HIVES[low(m[1])], rest = (m[2] || '');
    return { store: hive === 'HKEY_CURRENT_USER' ? this.who() : 'm', n: hive + rest, hive: hive };
  };
  /* A key as it stands: its values, and the keys just below it (made up from the deeper keys the practice PC holds). */
  PC.prototype.regGet = function (k) {
    var R = this.reg, at = k.store + '|' + low(k.n), mine = R[at], subs = {}, pre = at + '\\';
    keys(R).forEach(function (x) { if (x.indexOf(pre) === 0) { var nm = R[x].n.slice(k.n.length + 1).split('\\')[0]; subs[low(nm)] = k.n + '\\' + nm; } });
    if (!mine && !keys(subs).length) return null;
    return { n: mine ? mine.n : k.n, v: mine ? mine.v : [], subs: keys(subs).sort().map(function (x) { return subs[x]; }), at: at };
  };
  var regData = function (v) { return v.t === 'REG_DWORD' ? '0x' + Number(v.d).toString(16) : v.t === 'REG_MULTI_SZ' ? [].concat(v.d).join('\\0') : String(v.d); };
  var REG_NONE = 'ERROR: The system was unable to find the specified registry key or value.', REG_NOTE = '(The practice PC’s registry holds only the keys the lessons use. A real one has hundreds of thousands, and far more here.)';
  var REG_USE = '\nREG Operation [Parameter List]\n\n  Operation  [ QUERY   | ADD    | DELETE  | COPY    |\n               SAVE    | LOAD   | UNLOAD  | RESTORE |\n               COMPARE | EXPORT | IMPORT  | FLAGS ]\n\nReturn Code: (Except for REG COMPARE)\n\n  0 - Successful\n  1 - Failed\n\nFor help on a specific operation type:\n\n  REG Operation /?\n\n(The practice PC shows the start of the help.)';
  PC.prototype.regCmd = function (args) {
    var me = this, op = low(args[0] || ''), rest = args.slice(1), sw = rest.filter(function (x) { return /^\//.test(x); }).map(low), plain = rest.filter(function (x) { return !/^\//.test(x); });
    var opt = function (name) { var i = rest.map(low).indexOf(name); return i >= 0 && rest[i + 1] !== undefined ? rest[i + 1] : null; };
    this.key('reg');
    if (!op) return this.fail('ERROR: Invalid syntax.\nType "REG /?" for usage.');
    if (op === '/?') return REG_USE;
    var usage = function (o) { return me.fail('ERROR: Invalid syntax.\nType "REG ' + o.toUpperCase() + ' /?" for usage.'); };
    if (op === 'query') {
      this.key('reg query');
      if (!plain.length) return usage(op);
      var k = this.regKey(plain[0]); if (!k) return this.fail('ERROR: Invalid key name.\nType "REG QUERY /?" for usage.');
      var g = this.regGet(k); if (!g) return this.fail(REG_NONE);
      var vn = opt('/v'), line = function (v) { return '    ' + v.n + '    ' + v.t + '    ' + regData(v); };
      if (vn !== null) { var v = g.v.filter(function (x) { return low(x.n) === low(vn); })[0]; if (!v) return this.fail(REG_NONE); return '\n' + g.n + '\n' + line(v) + '\n'; }
      var out = g.v.length ? '\n' + g.n + '\n' + g.v.map(line).join('\n') + '\n' : '';
      if (g.subs.length) out += '\n' + g.subs.join('\n') + '\n';
      if (g.subs.length || /CurrentVersion$/i.test(g.n) && /Windows NT/i.test(g.n)) out += '\n' + REG_NOTE;
      return out;
    }
    if (op === 'export') {
      this.key('reg export');
      if (plain.length < 2) return usage(op);
      var ek = this.regKey(plain[0]), eg = ek && this.regGet(ek); if (!ek) return this.fail('ERROR: Invalid key name.\nType "REG EXPORT /?" for usage.');
      if (!eg) return this.fail(REG_NONE);
      var text = this.regFile(ek), file = plain[1], fp = this.parts(file), there = fp && this.node(fp);
      var write = function () { var r = me.writeFile(file, text, false); if (r) return r; var f = me.node(fp); f.size = 2 + 2 * bytes(text); return 'The operation completed successfully.'; };
      if (there && sw.indexOf('/y') < 0) { var ask = 'File ' + file + ' already exists. Overwrite (Yes/No)?'; var wait = function (a) { a = low(a.trim()); if (a === 'y' || a === 'yes') return write(); if (a === 'n' || a === 'no') return 'The operation completed successfully.'; me.pending = wait; return ask; }; this.pending = wait; return ask; }
      return write();
    }
    if (op === 'import') {
      this.key('reg import');
      if (!plain.length) return usage(op);
      var ip = this.parts(plain[0]), f2 = ip && this.node(ip);
      if (!f2 || f2.d || f2.text === null) return this.fail('ERROR: Error opening the file. There may be a disk or file system error.');
      var keysIn = this.regParse(f2.text);
      if (!keysIn) return this.fail('ERROR: The specified file is not a registry script.\n\nYou can only import binary registry files from within the registry editor.');
      if (keysIn.some(function (x) { return x.k.store === 'm'; }) && !this.admin) return this.fail('ERROR: Error accessing the registry.');
      keysIn.forEach(function (x) { var at = x.k.store + '|' + low(x.k.n), cur = me.reg[at] || (me.reg[at] = { n: x.k.n, v: [] }); x.v.forEach(function (v) { var o = cur.v.filter(function (y) { return low(y.n) === low(v.n); })[0]; if (o) { o.t = v.t; o.d = v.d; } else cur.v.push(v); }); });
      this.syncPolicy(); return 'The operation completed successfully.';
    }
    if (op === 'delete' || op === 'add') {
      if (!plain.length) return usage(op);
      var dk = this.regKey(plain[0]); if (!dk) return this.fail('ERROR: Invalid key name.\nType "REG ' + op.toUpperCase() + ' /?" for usage.');
      if (dk.store === 'm' && !this.admin) return this.fail('ERROR: Access is denied.');
      var force = sw.indexOf('/f') >= 0, dname = opt('/v');
      var ask2 = function (q, then) { if (force) return then(); var w = function (a) { a = low(a.trim()); if (a === 'y' || a === 'yes') return then(); if (a === 'n' || a === 'no') return ''; me.pending = w; return q; }; me.pending = w; return q; };
      if (op === 'add') {
        this.key('reg add');
        var at2 = dk.store + '|' + low(dk.n), cur2 = this.reg[at2], t = (opt('/t') || 'REG_SZ').toUpperCase(), d = opt('/d') || '';
        if (dname === null) { if (!cur2) this.reg[at2] = { n: dk.n, v: [] }; return 'The operation completed successfully.'; }
        var add = function () { var c = me.reg[at2] || (me.reg[at2] = { n: dk.n, v: [] }), o = c.v.filter(function (y) { return low(y.n) === low(dname); })[0], val = t === 'REG_DWORD' ? (/^0x/i.test(d) ? parseInt(d, 16) : +d || 0) : d; if (o) { o.t = t; o.d = val; } else c.v.push({ n: dname, t: t, d: val }); me.syncPolicy(); return 'The operation completed successfully.'; };
        if (cur2 && cur2.v.some(function (y) { return low(y.n) === low(dname); })) return ask2('Value ' + dname + ' exists, overwrite(Yes/No)?', add);
        return add();
      }
      this.key('reg delete');
      var dg = this.regGet(dk); if (!dg) return this.fail(REG_NONE);
      if (dname !== null) {
        var cur3 = this.reg[dg.at], hit = cur3 && cur3.v.filter(function (y) { return low(y.n) === low(dname); })[0];
        if (!hit) return this.fail(REG_NONE);
        return ask2('Delete the registry value ' + hit.n + ' (Yes/No)?', function () { cur3.v = cur3.v.filter(function (y) { return y !== hit; }); me.syncPolicy(); return 'The operation completed successfully.'; });
      }
      return ask2('Permanently delete the registry key ' + dg.n + ' (Yes/No)?', function () { keys(me.reg).forEach(function (x) { if (x === dg.at || x.indexOf(dg.at + '\\') === 0) delete me.reg[x]; }); me.syncPolicy(); return 'The operation completed successfully.'; });
    }
    if (/^(copy|save|load|unload|restore|compare|flags)$/.test(op)) return MISSING;
    return this.fail('ERROR: Invalid syntax.\nType "REG /?" for usage.');
  };
  /* What reg export writes: a .reg file that regedit and reg import can read back. */
  var esc = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); };
  var hex2 = function (s) { var b = []; String(s).split('').forEach(function (ch) { var c = ch.charCodeAt(0); b.push(('0' + (c & 255).toString(16)).slice(-2), ('0' + (c >> 8).toString(16)).slice(-2)); }); return b.concat(['00', '00']).join(','); };
  PC.prototype.regFile = function (k) {
    var me = this, pre = k.store + '|' + low(k.n), out = ['Windows Registry Editor Version 5.00', ''];
    keys(this.reg).filter(function (x) { return x === pre || x.indexOf(pre + '\\') === 0; }).sort().forEach(function (x) {
      var r = me.reg[x]; out.push('[' + r.n + ']');
      r.v.forEach(function (v) { out.push('"' + esc(v.n) + '"=' + (v.t === 'REG_DWORD' ? 'dword:' + ('0000000' + Number(v.d).toString(16)).slice(-8) : v.t === 'REG_EXPAND_SZ' ? 'hex(2):' + hex2(v.d) : '"' + esc(v.d) + '"')); });
      out.push('');
    });
    return out.join('\n') + '\n';
  };
  PC.prototype.regParse = function (text) {
    var me = this, lines = String(text).split('\n'), out = [], cur = null;
    if (!/^Windows Registry Editor Version 5\.00/.test(lines[0] || '')) return null;
    lines.slice(1).forEach(function (l) {
      var m;
      if ((m = /^\[(.+)\]$/.exec(l))) { var k = me.regKey(m[1]); cur = k ? { k: k, v: [] } : null; if (cur) out.push(cur); return; }
      if (cur && (m = /^"((?:[^"\\]|\\.)*)"=(.*)$/.exec(l))) {
        var nm = m[1].replace(/\\(.)/g, '$1'), d = m[2], dv;
        if ((dv = /^"(.*)"$/.exec(d))) cur.v.push({ n: nm, t: 'REG_SZ', d: dv[1].replace(/\\(.)/g, '$1') });
        else if ((dv = /^dword:([0-9a-f]{8})$/i.exec(d))) cur.v.push({ n: nm, t: 'REG_DWORD', d: parseInt(dv[1], 16) });
        else if ((dv = /^hex\(2\):(.*)$/i.exec(d))) { var bs = dv[1].split(','), s = ''; for (var i = 0; i + 1 < bs.length; i += 2) { var c = parseInt(bs[i], 16) + 256 * parseInt(bs[i + 1], 16); if (c) s += String.fromCharCode(c); } cur.v.push({ n: nm, t: 'REG_EXPAND_SZ', d: s }); }
      }
    });
    return out;
  };

  /* ── Group Policy ──
     OFFICE-PC14 isn't joined to a domain, so its policy is Local Group Policy (gpedit.msc). A step's `@gpo AllSigned` is a policy that
     sets the execution policy: it lives in HKLM\SOFTWARE\Policies, shows as MachinePolicy, and gpupdate puts it back if it's removed. */
  PC.prototype.setGpo = function (pol) {
    this.gpo = { ExecutionPolicy: pol };
    this.reg['m|' + low(POLKEY)] = { n: POLKEY, v: [{ n: 'EnableScripts', t: 'REG_DWORD', d: 1 }, { n: 'ExecutionPolicy', t: 'REG_SZ', d: pol }] };
    this.syncPolicy();
  };
  PC.prototype.syncPolicy = function () {
    var k = this.reg && this.reg['m|' + low(POLKEY)], on = k && k.v.filter(function (v) { return v.n === 'EnableScripts'; })[0], p = k && k.v.filter(function (v) { return v.n === 'ExecutionPolicy'; })[0];
    this.policy.MachinePolicy = on && on.d === 1 && p ? String(p.d) : 'Undefined';
  };
  PC.prototype.gpresult = function (args) {
    var a = args.map(low), sc = a.indexOf('/scope') >= 0 ? a[a.indexOf('/scope') + 1] : null, me = this, who = this.who();
    this.key('gpresult');
    if (!a.length || a.indexOf('/?') >= 0) return 'GPRESULT [/S system [/U username [/P [password]]]] [/SCOPE scope]\n           [/USER targetusername] [/R | /V | /Z] [(/X | /H) <filename> [/F]]\n\nDescription:\n    This command line tool displays the Resultant Set of Policy (RSoP)\n    information for a target user and computer.\n\n(The practice PC shows the start of the help.)';
    if (a.indexOf('/r') < 0) return MISSING;
    if (this.dom) return this.gpresult4(a);       // Level 4: the domain's policies
    var t = this.gpTime || '09/12/2026 at 08:58:10';
    var part = function (title, gpo) {
      return '\n\n\n' + title + '\n' + new Array(title.length + 2).join('-') + '\n\n    Last time Group Policy was applied: ' + t + '\n    Group Policy was applied from:      N/A\n    Group Policy slow link threshold:   500 kbps\n    Domain Name:                        ' + HOST + '\n    Domain Type:                        <Local Computer>\n\n    Applied Group Policy Objects\n    -----------------------------\n        ' + (gpo ? 'Local Group Policy' : 'N/A') +
        (gpo ? '' : '\n\n    The following GPOs were not applied because they were filtered out\n    -------------------------------------------------------------------\n        Local Group Policy\n            Filtering:  Not Applied (Empty)');
    };
    var head = '\nMicrosoft (R) Windows (R) Operating System Group Policy Result tool v2.0\n© Microsoft Corporation. All rights reserved.\n\nCreated on ' + TODAY + ' at ' + NOW + ':22\n\n\n' + 'RSOP data for ' + HOST + '\\' + who + ' on ' + HOST + ' : Logging Mode\n' + new Array(('RSOP data for ' + HOST + '\\' + who + ' on ' + HOST + ' : Logging Mode').length + 1).join('-') +
      '\n\nOS Configuration:            Standalone Workstation\nOS Version:                  10.0.26200\nSite Name:                   N/A\nRoaming Profile:             N/A\nLocal Profile:               C:\\Users\\' + who + '\nConnected over a slow link?: No';
    var out = head;
    if (sc !== 'user') { if (!this.admin) { if (sc === 'computer') return this.fail('ERROR: Access denied'); } else out += part('COMPUTER SETTINGS', !!this.gpo); }
    if (sc !== 'computer') out += part('USER SETTINGS', false);
    return out + '\n\n(The practice PC leaves out the list of security groups that each part ends with.' + (this.admin || sc === 'user' ? ')' : ' The computer’s part needs an administrator’s Command Prompt.)');
  };
  PC.prototype.gpupdate = function (args) {
    this.key('gpupdate');
    if (args.indexOf('/?') >= 0) return 'Syntax: GpUpdate [/Target:{Computer | User}] [/Force] [/Wait:<value>]\n                [/Logoff] [/Boot] [/Sync]\n\n(The practice PC shows the start of the help.)';
    if (this.gpo) this.setGpo(this.gpo.ExecutionPolicy);
    this.gpTime = TODAY + ' at ' + NOW + ':40';
    return 'Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.\n';
  };

  /* ── scheduled tasks ── */
  function taskList() {
    var T = function (path, name, o) { return { path: path, name: name, state: o.state || 'Ready', next: o.next || 'N/A', last: o.last, result: o.result || 0, author: o.author || 'Microsoft Corporation', exe: o.exe, args: o.args || '', user: o.user || 'SYSTEM', type: o.type, start: o.start || 'N/A', sdate: o.sdate || 'N/A', days: o.days || 'N/A', mode: o.mode || 'Background only', own: o.own || null, desc: o.desc || '' }; };
    return [T('\\', 'PhotoSync Updater', { next: '10/12/2026 03:00:00', last: '09/12/2026 03:00:01', author: HOST + '\\Sam', exe: 'C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSyncUpdate.exe', args: '/silent /restart', user: 'Sam', type: 'Daily ', start: '03:00:00', sdate: '01/12/2026', days: 'Every 1 day(s)', mode: 'Interactive only', own: 'Sam', desc: 'Keeps PhotoSync up to date.' }),
      T('\\Microsoft\\Windows\\Defrag\\', 'ScheduledDefrag', { last: '04/12/2026 10:12:40', exe: '%windir%\\system32\\defrag.exe', args: '-c -h -o -$', type: 'At idle time, Weekly', desc: 'This task optimizes local storage drives.' }),
      T('\\Microsoft\\Windows\\SystemRestore\\', 'SR', { last: '07/12/2026 16:04:58', exe: '%windir%\\system32\\rundll32.exe', args: '/d srrstr.dll,ExecuteScheduledSPPCreation', type: 'Daily ', start: '00:00:00', sdate: '01/01/1999', days: 'Every 1 day(s)', desc: 'This task creates regular system protection points.' }),
      T('\\Microsoft\\Windows\\WindowsUpdate\\', 'Scheduled Start', { last: '09/12/2026 08:59:40', exe: 'C:\\WINDOWS\\system32\\sc.exe', args: 'start wuauserv', type: 'On an event' , desc: 'This task is used to start the Windows Update service when needed to perform scheduled operations such as scans.' })];
  }
  var TASKNOTE = '(The practice PC lists a few tasks. A real PC has well over a hundred, most of them Windows’ own, in many more folders.)';
  PC.prototype.findTask = function (name, path) {
    var n = String(name || '').replace(/^\\+/, ''), bits = n.split('\\'), leaf = low(bits.pop()), dir = bits.length ? '\\' + bits.join('\\') + '\\' : null;
    return this.tasks.filter(function (t) { return low(t.name) === leaf && (dir === null ? (path === undefined || path === null || low(t.path) === low(path)) : low(t.path) === low(dir)); })[0] || null;
  };
  PC.prototype.mayRunTasks = function (t) { return this.admin || t.own === this.who(); };
  PC.prototype.schtasks = function (args) {
    var me = this, a = args.map(low), op = a[0] || '/query', get = function (o) { var i = a.indexOf(o); return i >= 0 && args[i + 1] !== undefined && !/^\//.test(args[i + 1]) ? args[i + 1] : null; };
    this.key('schtasks');
    if (!/^\//.test(op)) return this.fail('ERROR: Invalid argument/option - \'' + args[0] + '\'.\nType "SCHTASKS /?" for usage.');
    if (op === '/?') return '\nSCHTASKS /parameter [arguments]\n\nDescription:\n    Enables an administrator to create, delete, query, change, run and\n    end scheduled tasks on a local or remote system.\n\nParameter List:\n    /Create         Creates a new scheduled task.\n\n    /Delete         Deletes the scheduled task(s).\n\n    /Query          Displays all scheduled tasks.\n\n    /Change         Changes the properties of scheduled task.\n\n    /Run            Runs the scheduled task on demand.\n\n    /End            Stops the currently running scheduled task.\n\n(The practice PC shows the start of the help.)';
    var tn = get('/tn'), list = a.indexOf('/fo') >= 0 && low(get('/fo') || '') === 'list', verbose = a.indexOf('/v') >= 0;
    var NOTASK = 'ERROR: The system cannot find the file specified.';
    if (op === '/query') {
      this.key('schtasks /query');
      var ts = this.tasks;
      if (tn !== null) { var one = this.findTask(tn); if (!one) return this.fail(NOTASK); ts = [one]; }
      if (verbose && !list) return '(The practice PC shows /v only as a list: add /fo list.)';
      var folders = [];
      ts.forEach(function (t) { var f = folders.filter(function (x) { return x.p === t.path; })[0]; if (!f) folders.push(f = { p: t.path, ts: [] }); f.ts.push(t); });
      var shown = folders.map(function (f) {
        var fname = f.p === '\\' ? '\\' : f.p.replace(/\\$/, '');
        if (!list) return '\nFolder: ' + fname + '\nTaskName                                 Next Run Time          Status\n======================================== ====================== ===============\n' + f.ts.map(function (t) { return (pad(t.name.length > 40 ? t.name.slice(0, 40) : t.name, 41) + pad(t.state === 'Disabled' ? 'N/A' : t.next, 23) + t.state).replace(/\s+$/, ''); }).join('\n');
        return '\nFolder: ' + fname + '\n' + f.ts.map(function (t) { return me.taskLines(t, verbose); }).join('\n\n');
      }).join('\n');
      return shown + (tn === null ? '\n\n' + TASKNOTE : '');
    }
    if (op === '/create') {
      this.key('schtasks /create');
      var sc = get('/sc'), tr = get('/tr'), st = get('/st') || NOW, ru = get('/ru'), force = a.indexOf('/f') >= 0;
      if (tn === null) return this.fail('ERROR: Invalid syntax. Mandatory option \'tn\' is missing.\nType "SCHTASKS /CREATE /?" for usage.');
      if (sc === null) return this.fail('ERROR: Invalid syntax. Mandatory option \'sc\' is missing.\nType "SCHTASKS /CREATE /?" for usage.');
      if (tr === null) return this.fail('ERROR: Invalid syntax. Mandatory option \'tr\' is missing.\nType "SCHTASKS /CREATE /?" for usage.');
      var SC = { minute: 'One Time Only, Minute ', hourly: 'Hourly ', daily: 'Daily ', weekly: 'Weekly', monthly: 'Monthly', once: 'One Time Only', onstart: 'At system start up', onlogon: 'At logon time', onidle: 'At idle time' };
      if (!SC[low(sc)]) return this.fail('ERROR: Invalid Schedule Type specified.\nType "SCHTASKS /CREATE /?" for usage.');
      if (!/^\d\d:\d\d$/.test(st)) return this.fail('ERROR: Invalid Start Time.');
      var sys = ru !== null && /^(system|nt authority\\system|)$/i.test(ru);
      if (sys && !this.admin) return this.fail('ERROR: Access is denied.');
      var name = tn.replace(/^\\+/, ''), bits = name.split('\\'), leaf = bits.pop(), path = bits.length ? '\\' + bits.join('\\') + '\\' : '\\';
      var timed = /^(minute|hourly|daily|weekly|monthly|once)$/i.test(sc), next = timed ? (st > NOW ? TODAY : '10/12/2026') + ' ' + st + ':00' : 'N/A';
      var make = function () {
        me.tasks = me.tasks.filter(function (t) { return !(low(t.name) === low(leaf) && low(t.path) === low(path)); });
        var trm = /^"([^"]+)"\s*(.*)$/.exec(tr) || /^(\S+)\s*(.*)$/.exec(tr);
        me.tasks.push({ path: path, name: leaf, state: 'Ready', next: next, last: null, result: 267011, author: HOST + '\\' + me.who(), exe: trm[1], args: trm[2], user: sys ? 'SYSTEM' : me.who(), type: SC[low(sc)], start: timed ? st + ':00' : 'N/A', sdate: timed ? TODAY : 'N/A', days: /daily/i.test(sc) ? 'Every 1 day(s)' : 'N/A', mode: sys ? 'Background only' : 'Interactive only', own: sys ? null : me.who(), desc: '' });
        me.tasks.sort(function (x, y) { return x.path === y.path ? (low(x.name) < low(y.name) ? -1 : 1) : x.path === '\\' ? -1 : y.path === '\\' ? 1 : low(x.path) < low(y.path) ? -1 : 1; });
        return (sys ? 'INFO: The task will be created under user name ("NT AUTHORITY\\SYSTEM").\n' : '') + 'SUCCESS: The scheduled task "' + leaf + '" has successfully been created.';
      };
      if (this.findTask(tn) && !force) { var q = 'WARNING: The task name "' + leaf + '" already exists. Do you want to replace it (Y/N)? '; var w = function (x) { x = low(x.trim()); if (x === 'y' || x === 'yes') return make(); if (x === 'n' || x === 'no') return 'SUCCESS: The scheduled task "' + leaf + '" was not created.'; me.pending = w; return q; }; this.pending = w; return q; }
      return make();
    }
    if (op === '/change' || op === '/run' || op === '/delete' || op === '/end') {
      if (op === '/end') return MISSING;
      this.key('schtasks ' + op);
      if (tn === null) return this.fail('ERROR: Invalid syntax. Mandatory option \'tn\' is missing.\nType "SCHTASKS ' + op.toUpperCase() + ' /?" for usage.');
      var t = this.findTask(tn); if (!t) return this.fail(NOTASK);
      if (!this.mayRunTasks(t)) return this.fail('ERROR: Access is denied.');
      if (op === '/change') {
        var en = a.indexOf('/enable') >= 0, dis = a.indexOf('/disable') >= 0;
        if (en === dis && get('/tr') === null && get('/st') === null) return this.fail('ERROR: Invalid syntax.\nType "SCHTASKS /CHANGE /?" for usage.');
        if (dis) t.state = 'Disabled'; if (en) t.state = 'Ready';
        if (get('/st') !== null) { t.start = get('/st') + ':00'; t.next = (get('/st') > NOW ? TODAY : '10/12/2026') + ' ' + get('/st') + ':00'; }
        if (get('/tr') !== null) { var m2 = /^"([^"]+)"\s*(.*)$/.exec(get('/tr')) || /^(\S+)\s*(.*)$/.exec(get('/tr')); t.exe = m2[1]; t.args = m2[2]; }
        return 'SUCCESS: The parameters of scheduled task "' + t.name + '" have been changed.';
      }
      if (op === '/run') return this.runTask(t, 'SUCCESS: Attempted to run the scheduled task "' + t.name + '".');
      var del = function () { me.tasks = me.tasks.filter(function (x) { return x !== t; }); return 'SUCCESS: The scheduled task "' + t.name + '" was successfully deleted.'; };
      if (a.indexOf('/f') >= 0) return del();
      var q2 = 'WARNING: Are you sure you want to remove the task "' + t.name + '" (Y/N)? ', w2 = function (x) { x = low(x.trim()); if (x === 'y' || x === 'yes') return del(); if (x === 'n' || x === 'no') return 'INFO: The scheduled task "' + t.name + '" was not deleted.'; me.pending = w2; return q2; };
      this.pending = w2; return q2;
    }
    return this.fail('ERROR: Invalid argument/option - \'' + args[0] + '\'.\nType "SCHTASKS /?" for usage.');
  };
  /* A task run now: PhotoSync's updater restarts the PC, as it does at three every morning. */
  PC.prototype.runTask = function (t, said) {
    t.last = TODAY + ' ' + NOW + ':05'; t.result = 0;
    if (/\/restart/.test(t.args) && t.state !== 'Disabled') return said + '\n' + this.restart();
    return said;
  };
  PC.prototype.taskLines = function (t, verbose) {
    var r = function (k, v) { return (pad(k + ':', verbose ? 38 : 15) + v).replace(/\s+$/, ''); };
    var base = [r('HostName', HOST), r('TaskName', t.path + t.name), r('Next Run Time', t.state === 'Disabled' ? 'N/A' : t.next), r('Status', t.state), r('Logon Mode', t.mode)];
    if (!verbose) return base.join('\n');
    return base.concat([r('Last Run Time', t.last || 'N/A'), r('Last Result', String(t.result)), r('Author', t.author), r('Task To Run', (/\s/.test(t.exe) ? '"' + t.exe + '"' : t.exe) + (t.args ? ' ' + t.args : '')), r('Start In', 'N/A'), r('Comment', t.desc || 'N/A'),
      r('Scheduled Task State', t.state === 'Disabled' ? 'Disabled' : 'Enabled'), r('Idle Time', 'Disabled'), r('Power Management', 'Stop On Battery Mode, No Start On Batteries'), r('Run As User', t.user), r('Delete Task If Not Rescheduled', 'Disabled'), r('Stop Task If Runs X Hours and X Mins', '72:00:00'),
      r('Schedule', 'Scheduling data is not available in this format.'), r('Schedule Type', t.type), r('Start Time', t.start), r('Start Date', t.sdate), r('End Date', 'N/A'), r('Days', t.days), r('Months', 'N/A'), r('Repeat: Every', 'Disabled'), r('Repeat: Until: Time', 'Disabled'), r('Repeat: Until: Duration', 'Disabled'), r('Repeat: Stop If Still Running', 'Disabled')]).join('\n');
  };

  /* ── event logs ── [when, Id, level (1 Critical, 2 Error, 3 Warning, 4 Information, 0 the Security log's), provider, message] newest first */
  var LEVELS = { 0: 'Information', 1: 'Critical', 2: 'Error', 3: 'Warning', 4: 'Information', 5: 'Verbose' };
  var FAIL4625 = function (t) { return [t, 4625, 0, 'Microsoft-Windows-Security-Auditing', 'An account failed to log on.\n\nSubject:\n\tSecurity ID:\t\tS-1-5-18\n\tAccount Name:\t\tOFFICE-PC14$\n\tAccount Domain:\t\tWORKGROUP\n\tLogon ID:\t\t0x3E7\n\nLogon Type:\t\t\t2\n\nAccount For Which Logon Failed:\n\tSecurity ID:\t\tS-1-0-0\n\tAccount Name:\t\tJo\n\tAccount Domain:\t\tOFFICE-PC14\n\nFailure Information:\n\tFailure Reason:\t\tUnknown user name or bad password.\n\tStatus:\t\t\t0xC000006D\n\tSub Status:\t\t0xC000006A']; };
  function eventLogs() {
    var sec = [['08/12/2026 09:02:14', 4740, 0, 'Microsoft-Windows-Security-Auditing', 'A user account was locked out.\n\nSubject:\n\tSecurity ID:\t\tS-1-5-18\n\tAccount Name:\t\tOFFICE-PC14$\n\tAccount Domain:\t\tWORKGROUP\n\tLogon ID:\t\t0x3E7\n\nAccount That Was Locked Out:\n\tSecurity ID:\t\tS-1-5-21-3518846052-1873923170-2648521037-1002\n\tAccount Name:\t\tJo\n\nAdditional Information:\n\tCaller Computer Name:\tOFFICE-PC14']];
    ['09:02:13', '09:02:09', '09:02:05', '09:02:01', '09:01:57', '09:01:53', '09:01:49', '09:01:45', '09:01:41', '09:01:37'].forEach(function (t) { sec.push(FAIL4625('08/12/2026 ' + t)); });
    sec.push(['08/12/2026 08:57:02', 4624, 0, 'Microsoft-Windows-Security-Auditing', 'An account was successfully logged on.\n\nSubject:\n\tSecurity ID:\t\tS-1-5-18\n\tAccount Name:\t\tOFFICE-PC14$\n\tAccount Domain:\t\tWORKGROUP\n\tLogon ID:\t\t0x3E7\n\nLogon Information:\n\tLogon Type:\t\t2\n\nNew Logon:\n\tAccount Name:\t\tSam\n\tAccount Domain:\t\tOFFICE-PC14']);
    return {
      System: [['09/12/2026 08:59:41', 7036, 4, 'Service Control Manager', 'The Windows Update service entered the running state.'],
        ['08/12/2026 14:22:07', 19, 4, 'Microsoft-Windows-WindowsUpdateClient', 'Installation Successful: Windows successfully installed the following update: Security Intelligence Update for Microsoft Defender Antivirus - KB2267602 (Version 1.441.212.0) - Current Channel (Broad)'],
        ['05/12/2026 10:31:44', 1014, 3, 'Microsoft-Windows-DNS-Client', 'Name resolution for the name wpad timed out after none of the configured DNS servers responded.'],
        ['02/12/2026 11:52:41', 6008, 2, 'EventLog', 'The previous system shutdown at 11:47:03 on 02/12/2026 was unexpected.'],
        ['02/12/2026 11:52:30', 41, 1, 'Microsoft-Windows-Kernel-Power', 'The system has rebooted without cleanly shutting down first. This error could be caused if the system stopped responding, crashed, or lost power unexpectedly.']],
      Application: [['09/12/2026 08:58:31', 16384, 4, 'Microsoft-Windows-Security-SPP', 'Successfully scheduled Software Protection service for re-start at 2026-12-10T08:58:31Z. Reason: RulesEngine.'],
        ['07/12/2026 16:05:55', 11707, 4, 'MsiInstaller', 'Product: PhotoSync -- Installation completed successfully.'],
        ['04/12/2026 15:40:12', 1002, 2, 'Application Hang', 'The program EXCEL.EXE version 16.0.19328.20190 stopped interacting with Windows and was closed. To see if more information about the problem is available, check the problem history in the Security and Maintenance control panel.\nProcess ID: 2a14\nStart Time: 01db2e5c8f6a1b20\nTermination Time: 4294967295\nApplication Path: C:\\Program Files\\Microsoft Office\\root\\Office16\\EXCEL.EXE']],
      Security: sec,
      Setup: [['08/12/2026 14:21:50', 2, 4, 'Microsoft-Windows-Servicing', 'Package KB5072033 was successfully changed to the Installed state.']]
    };
  }
  /* @overnight: PhotoSync's updater restarted the PC at three in the morning, as its task says. */
  PC.prototype.overnight = function () {
    this.logs.System = [['09/12/2026 03:01:12', 6005, 4, 'EventLog', 'The Event log service was started.'], ['09/12/2026 03:00:09', 6006, 4, 'EventLog', 'The Event log service was stopped.'],
      ['09/12/2026 03:00:04', 1074, 4, 'User32', 'The process C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSyncUpdate.exe (OFFICE-PC14) has initiated the restart of computer OFFICE-PC14 on behalf of user OFFICE-PC14\\Sam for the following reason: Other (Unplanned)\n Reason Code: 0x0\n Shutdown Type: restart\n Comment: ']].concat(this.logs.System.slice(1));
    this.logs.System.unshift(['09/12/2026 08:59:41', 7036, 4, 'Service Control Manager', 'The Windows Update service entered the running state.']);
    this.sys.boot = '09/12/2026, 03:01:02';
  };
  var EV_T = 'System.Diagnostics.Eventing.Reader.EventLogRecord', MSGW = 119 - 26 - 1 - 8 - 1 - 16 - 1;
  PC.prototype.evObj = function (e, log) {
    var o = obj(EV_T, { Message: e[4], Id: e[1], Version: 0, Qualifiers: null, Level: e[2], Task: 0, Opcode: 0, Keywords: null, RecordId: 1000 + e[1], ProviderName: e[3], LogName: log, ProcessId: 4, ThreadId: 96, MachineName: HOST, UserId: null, TimeCreated: dt(e[0]), LevelDisplayName: LEVELS[e[2]], OpcodeDisplayName: 'Info', TaskDisplayName: null, KeywordsDisplayNames: log === 'Security' ? [/^46|^47/.test(String(e[1])) && e[1] !== 4624 ? 'Audit Failure' : 'Audit Success'] : [] });
    o.str = EV_T; o.wrap = true; return o;
  };
  var msgCell = function (o) { var m = String(o.p.Message || ''), nl = m.indexOf('\n'); if (nl >= 0) m = m.slice(0, nl) + '...'; return m.length > MSGW ? m.slice(0, MSGW - 3) + '...' : m; };
  var EVCOLS = [['TimeCreated', 26, '', 'TimeCreated'], ['Id', 8, 'R', 'Id'], ['LevelDisplayName', 16, '', 'LevelDisplayName'], ['Message', null, '', msgCell]];

  /* ── updates and restore points ── */
  var HOTFIXES = [['Update', 'KB5054979', '14/03/2025'], ['Update', 'KB5066131', '14/10/2026'], ['Security Update', 'KB5068861', '11/11/2026'], ['Security Update', 'KB5072033', '08/12/2026']];
  var HF_T = 'System.Management.ManagementObject#root\\cimv2\\Win32_QuickFixEngineering', RP_T = 'System.Management.ManagementObject#root\\default\\SystemRestore', FH_T = 'Microsoft.Powershell.Utility.FileHash';
  function restorePoints() { return [['18/11/2026 03:12:41', 'Windows Update', 11, 17], ['07/12/2026 16:04:58', 'Installed PhotoSync', 12, 0]]; }
  var RPTYPE = { 0: 'APPLICATION_INSTALL', 1: 'APPLICATION_UNINSTALL', 10: 'DEVICE_DRIVER_INSTALL', 12: 'MODIFY_SETTINGS', 13: 'CANCELLED_OPERATION' };
  var wmiTime = function (s) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)$/.exec(s); return m[3] + m[2] + m[1] + m[4] + m[5] + m[6] + '.000000-000'; };

  /* ── backups: robocopy, and hashes to prove a copy ── */
  var rcSize = function (b) { return b < 1024 ? String(b) : b < 1048576 ? (b / 1024).toFixed(1) + ' k' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' m' : (b / 1073741824).toFixed(3) + ' g'; };
  var tkey = function (t) { var m = /^(\d\d)\/(\d\d)\/(\d{4})\s+(\d\d):(\d\d)/.exec(t || '') || []; return m.slice(3, 4).concat(m.slice(2, 3), m.slice(1, 2), m.slice(4)).join(''); };
  var LONGNOW = '09 December 2026 ' + NOW + ':22';
  PC.prototype.ensureDir = function (parts) {
    var n = this.root(parts), i, made = false;
    for (i = 1; i < parts.length && n; i++) { var k = low(parts[i]); if (!n.k[k]) { n.k[k] = D(parts[i], [], { t: TODAY + '  ' + NOW }); made = true; } n = n.k[k]; if (!n.d) return null; }
    return n ? { n: n, made: made } : null;
  };
  PC.prototype.robocopy = function (args) {
    var me = this, sw = args.filter(function (x) { return /^\//.test(x); }).map(low), plain = args.filter(function (x) { return !/^\//.test(x); });
    this.key('robocopy');
    var D79 = new Array(80).join('-'), D78 = new Array(79).join('-');
    var banner = '\n' + D79 + '\n   ROBOCOPY     ::     Robust File Copy for Windows                              \n' + D79 + '\n';
    if (!plain.length || sw.indexOf('/?') >= 0) return banner + '\n  Started : ' + LONGNOW + '\n              Usage :: ROBOCOPY source destination [file [file]...] [options]\n\n             source :: Source Directory (drive:\\path or \\\\server\\share\\path).\n        destination :: Destination Dir  (drive:\\path or \\\\server\\share\\path).\n               file :: File(s) to copy  (names/wildcards: default is "*.*").\n\n(The practice PC shows the start of the help. A real PC goes on to list about 80 options.)';
    var bad = sw.filter(function (x) { return !/^\/(e|s|mir|purge|l|np|nfl|ndl|njh|njs|z|r:\d+|w:\d+|mt(:\d+)?|copy:\w+|dcopy:\w+|xo|v|tee|log\+?:.+)$/.test(x); })[0];
    if (bad) return this.fail(banner + '\n  Started : ' + LONGNOW + '\n   Source - ' + (plain[0] || '') + '\n     Dest - ' + (plain[1] || '') + '\n\n    Files :\n  Options : *.* /DCOPY:DA /COPY:DAT /R:1000000 /W:30\n\n' + 'ERROR : Invalid Parameter #' + (args.map(low).indexOf(bad) + 1) + ' : "' + args[args.map(low).indexOf(bad)] + '"\n\n       Simple Usage :: ROBOCOPY source destination /MIR');
    if (sw.some(function (x) { return /^\/(log|tee|mt|z|xo|v)/.test(x); })) return MISSING;
    var sp = this.parts(plain[0]), sn = sp && this.node(sp), dp = this.parts(plain[1] || '.'), pats = plain.slice(2);
    var mir = sw.indexOf('/mir') >= 0, deep = mir || sw.indexOf('/e') >= 0 || sw.indexOf('/s') >= 0, purge = mir || sw.indexOf('/purge') >= 0, listOnly = sw.indexOf('/l') >= 0, np = sw.indexOf('/np') >= 0;
    var srcText = sp ? this.here(sp.length > 1 ? this.canon(sp) : sp) + (sp.length > 1 ? '\\' : '') : plain[0], dstText = dp ? this.here(dp) + (dp.length > 1 ? '\\' : '') : plain[1];
    var opts = '*.* ' + (listOnly ? '/L ' : '') + (deep ? '/S /E ' : '') + '/DCOPY:DA /COPY:DAT ' + (purge ? '/PURGE ' : '') + (mir ? '/MIR ' : '') + (np ? '/NP ' : '') + '/R:1000000 /W:30 ';
    var head = banner + '\n  Started : ' + LONGNOW + '\n   Source : ' + srcText + '\n     Dest : ' + dstText + '\n\n    Files : ' + (pats.length ? pats.join(' \n\t    ') : '*.*') + '\n\t    \n  Options : ' + opts + '\n\n' + D78 + '\n';
    if (!sn || !sn.d) return this.fail(head + '\n' + TODAY.split('/').reverse().join('/') + ' ' + NOW + ':22 ERROR 2 (0x00000002) Accessing Source Directory ' + srcText + '\nThe system cannot find the file specified.\n');
    if (this.locked(sp)) return this.fail(head + '\n' + TODAY.split('/').reverse().join('/') + ' ' + NOW + ':22 ERROR 5 (0x00000005) Accessing Source Directory ' + srcText + '\nAccess is denied.\n');
    if (!dp || !this.root(dp) || this.guarded(dp) || this.locked(dp)) return this.fail(head + '\n' + TODAY.split('/').reverse().join('/') + ' ' + NOW + ':22 ERROR ' + (dp && this.root(dp) ? '5 (0x00000005) Accessing Destination Directory ' + dstText + '\nAccess is denied.' : '53 (0x00000035) Accessing Destination Directory ' + dstText + '\nThe network path was not found.') + '\n');
    var st = { dirs: [0, 0, 0, 0], files: [0, 0, 0, 0], bytes: [0, 0, 0, 0] }, lines = [];
    var match = function (f) { return !pats.length || pats.some(function (p) { return wild(p).test(f.n); }); };
    var walk = function (src, dParts, srcParts) {
      var dn = me.node(dParts), exists = !!(dn && dn.d), files = keys(src.k).map(function (k) { return src.k[k]; }).filter(function (f) { return !f.d && !f.h && match(f); }).sort(sortNames);
      st.dirs[0]++; if (exists) st.dirs[2]++; else st.dirs[1]++;
      lines.push('\t' + (exists ? lpad(files.length, 20) : '  New Dir  ' + lpad(files.length, 9)) + '\t' + me.here(me.canon(srcParts)) + '\\');
      if (!exists && !listOnly) dn = me.ensureDir(dParts).n;
      files.forEach(function (f) {
        var there = exists && dn.k[low(f.n)], same = there && !there.d && there.size === f.size && there.t === f.t && there.text === f.text;
        st.files[0]++; st.bytes[0] += f.size;
        if (same) { st.files[2]++; st.bytes[2] += f.size; return; }
        lines.push('\t    ' + (there ? (tkey(there.t) < tkey(f.t) ? 'Newer     ' : tkey(there.t) > tkey(f.t) ? 'Older     ' : 'Changed   ') : 'New File  ') + '\t\t' + lpad(rcSize(f.size), 8) + '\t' + f.n + (np || listOnly ? '' : '\n100%'));
        st.files[1]++; st.bytes[1] += f.size;
        if (!listOnly) { var c = copy(f); delete c.acl; delete c.prot; delete c.custom; dn.k[low(f.n)] = c; }
      });
      if (exists && purge) keys(dn.k).map(function (k) { return dn.k[k]; }).filter(function (f) { return !src.k[low(f.n)] && (f.d ? deep : match(f)); }).sort(sortNames).forEach(function (f) {
        lines.push(f.d ? '\t  *EXTRA Dir  ' + lpad(-1, 8) + '\t' + me.here(dParts.concat([f.n])) + '\\' : '\t    *EXTRA File \t\t' + lpad(rcSize(f.size), 8) + '\t' + f.n);
        if (f.d) st.dirs[3]++; else { st.files[3]++; st.bytes[3] += f.size; }
        if (!listOnly) delete dn.k[low(f.n)];
      });
      else if (exists) keys(dn.k).map(function (k) { return dn.k[k]; }).filter(function (f) { return !src.k[low(f.n)] && !f.d && match(f); }).forEach(function (f) { st.files[3]++; st.bytes[3] += f.size; });
      if (deep) keys(src.k).map(function (k) { return src.k[k]; }).filter(function (f) { return f.d && !f.h && !(f.a && !me.admin); }).sort(sortNames).forEach(function (d) { walk(d, dParts.concat([d.n]), srcParts.concat([d.n])); });
    };
    walk(sn, dp, sp);
    var col = function (v) { return v.map(function (x) { return lpad(x, 10); }).join(''); };
    var row = function (label, v) { return lpad(label, 8) + ' :' + col([v[0], v[1], v[2], 0, 0, v[3]]); };
    var copied = st.bytes[1], speed = copied ? '\n   Speed :' + lpad(comma(copied * 37), 21) + ' Bytes/sec.\n   Speed :' + lpad((copied * 37 * 60 / 1048576).toFixed(3), 21) + ' MegaBytes/min.' : '';
    return head + '\n' + lines.join('\n') + '\n\n' + D78 + '\n\n               Total    Copied   Skipped  Mismatch    FAILED    Extras\n' + row('Dirs', st.dirs) + '\n' + row('Files', st.files) + '\n' + row('Bytes', st.bytes.map(rcSize)) + '\n   Times :   0:00:00   0:00:00                       0:00:00   0:00:00\n' + (speed ? '\n' + speed + '\n' : '\n') + '   Ended : ' + LONGNOW + '\n';
  };
  /* SHA-256, for Get-FileHash: the real hash of a text file's bytes (lines ending CR LF, as on a Windows disk); a file the practice PC
     only knows by name and size gets the hash of those, so a true copy, kept with its content, always has the same hash. */
  var sha256 = function (str) {
    var utf = unescape(encodeURIComponent(str)), bytes_ = [], i; for (i = 0; i < utf.length; i++) bytes_.push(utf.charCodeAt(i));
    var K = [], H = [], p = 2, n = 0, isP = function (x) { for (var d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; }, fr = function (x) { return ((x - Math.floor(x)) * 4294967296) | 0; };
    while (n < 64) { if (isP(p)) { if (n < 8) H[n] = fr(Math.pow(p, 1 / 2)); K[n] = fr(Math.pow(p, 1 / 3)); n++; } p++; }
    var l = bytes_.length * 8; bytes_.push(128); while (bytes_.length % 64 !== 56) bytes_.push(0);
    for (i = 7; i >= 0; i--) bytes_.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    var rot = function (x, r) { return (x >>> r) | (x << (32 - r)); };
    for (var o = 0; o < bytes_.length; o += 64) {
      var w = [], a = H.slice(), j;
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = (bytes_[o + j * 4] << 24) | (bytes_[o + j * 4 + 1] << 16) | (bytes_[o + j * 4 + 2] << 8) | bytes_[o + j * 4 + 3];
        else { var s0 = rot(w[j - 15], 7) ^ rot(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = rot(w[j - 2], 17) ^ rot(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
        var S1 = rot(a[4], 6) ^ rot(a[4], 11) ^ rot(a[4], 25), ch = (a[4] & a[5]) ^ (~a[4] & a[6]), t1 = (a[7] + S1 + ch + K[j] + w[j]) | 0, S0 = rot(a[0], 2) ^ rot(a[0], 13) ^ rot(a[0], 22), mj = (a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]), t2 = (S0 + mj) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('').toUpperCase();
  };
  var fileHash = function (f) { return sha256(f.text !== null ? f.text.replace(/\r?\n/g, '\r\n') : 'loop:' + (f.hid || f.n + ':' + f.size)); };

  /* ── Level 3's cmdlets ── */
  var ST_T = 'Microsoft.Management.Infrastructure.CimInstance#Root/Microsoft/Windows/TaskScheduler/MSFT_ScheduledTask', STI_T = 'Microsoft.Management.Infrastructure.CimInstance#Root/Microsoft/Windows/TaskScheduler/MSFT_TaskDynamicInfo';
  var ACT_T = 'Microsoft.Management.Infrastructure.CimInstance#Root/Microsoft/Windows/TaskScheduler/MSFT_TaskExecAction';
  TYPES[ST_T] = { table: [['TaskPath', 46, '', 'TaskPath'], ['TaskName', 33, '', 'TaskName'], ['State', null, '', 'State']] };
  TYPES[EV_T] = { custom: function (objs) {
    var groups = []; objs.forEach(function (o) { var g = groups[groups.length - 1]; if (!g || g.p !== o.p.ProviderName) groups.push(g = { p: o.p.ProviderName, rows: [] }); g.rows.push(o); });
    return groups.map(function (g) { return '\n   ProviderName: ' + g.p + '\n\n' + table(g.rows, viewCols(EVCOLS), false); }).join('\n') + '\n\n';
  }, table: EVCOLS, list: ['TimeCreated', 'ProviderName', 'Id', 'Message'] };
  TYPES[HF_T] = { table: [['Source', 13, '', 'Source'], ['Description', 16, '', 'Description'], ['HotFixID', 13, '', 'HotFixID'], ['InstalledBy', 20, '', 'InstalledBy'], ['InstalledOn', 26, '', 'InstalledOn']] };
  TYPES[RP_T] = { table: [['CreationTime', 22, '', function (o) { var m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)/.exec(o.p.CreationTime); return m[3] + '/' + m[2] + '/' + m[1] + ' ' + m[4] + ':' + m[5] + ':' + m[6]; }], ['Description', 30, '', 'Description'], ['SequenceNumber', 17, '', function (o) { return String(o.p.SequenceNumber); }],
    ['EventType', 17, '', function (o) { return o.p.EventType === 100 ? 'BEGIN_SYSTEM_CHANGE' : String(o.p.EventType); }], ['RestorePointType', null, '', function (o) { return RPTYPE[o.p.RestorePointType] || String(o.p.RestorePointType); }]] };
  TYPES[FH_T] = { table: [['Algorithm', 15, '', 'Algorithm'], ['Hash', 70, '', 'Hash'], ['Path', null, '', 'Path']] };
  var STATE = { Disabled: 1, Queued: 2, Ready: 3, Running: 4 };
  PC.prototype.taskObj = function (t) {
    var act = obj(ACT_T, { Id: null, Arguments: t.args || null, Execute: t.exe, WorkingDirectory: null, PSComputerName: '' }); act.str = 'MSFT_TaskExecAction';
    var o = obj(ST_T, { Actions: [act], Author: t.author, Date: null, Description: t.desc || null, Documentation: null, Principal: 'MSFT_TaskPrincipal2', SecurityDescriptor: null, Settings: 'MSFT_TaskSettings3', Source: null, State: en(t.state, STATE[t.state]), TaskName: t.name, TaskPath: t.path, Triggers: [], URI: t.path + t.name, Version: null, PSComputerName: '' });
    o.str = 'MSFT_ScheduledTask (TaskName = "' + t.name + '", TaskPath = "' + t.path + '")'; o.task = t; return o;
  };
  var taskErr = function (ctx, el, name) { ctx.error(el, 'No MSFT_ScheduledTask objects found with property \'TaskName\' equal to \'' + name + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + name + ':String) [' + el.who + '], CimJobException', 'CmdletizationQuery_NotFound_TaskName,' + el.who); };
  /* The tasks named, or handed down the pipeline. */
  var taskTargets = function (el, ctx, b, input) {
    var pc = ctx.pc, out = [];
    input.forEach(function (x) { if (x && x.task) out.push(x.task); });
    if (b.TaskName !== undefined) names(b.TaskName).forEach(function (n) {
      var hits = pc.tasks.filter(function (t) { return wildRe(n).test(t.name) && (b.TaskPath === undefined || wildRe(cell(b.TaskPath)).test(t.path)); });
      if (!hits.length) taskErr(ctx, el, n); out = out.concat(hits);
    });
    return out;
  };
  def('Get-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['CimSession'], sw: [], type: { TaskName: 'System.String[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    pc.key('Get-ScheduledTask');
    if (b.TaskName === undefined) { var list = pc.tasks.filter(function (t) { return b.TaskPath === undefined || wildRe(cell(b.TaskPath)).test(t.path); }); if (!list.length) taskErr(ctx, el, '*'); return list.map(function (t) { return pc.taskObj(t); }).concat(b.TaskPath === undefined ? [TASKNOTE] : []); }
    return taskTargets(el, ctx, b, []).map(function (t) { return pc.taskObj(t); });
  });
  def('Get-ScheduledTaskInfo', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['InputObject', 'CimSession'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    pc.key('Get-ScheduledTaskInfo');
    if (b.TaskName === undefined && !input.length) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: TaskName.', 'InvalidArgument: (:) [Get-ScheduledTaskInfo], ParameterBindingException', 'MissingMandatoryParameter,Get-ScheduledTaskInfo');
    return taskTargets(el, ctx, b, input).map(function (t) {
      var o = obj(STI_T, { LastRunTime: dt(t.last || '30/11/1999 00:00:00'), LastTaskResult: t.result, NextRunTime: t.state === 'Disabled' || t.next === 'N/A' ? null : dt(t.next), NumberOfMissedRuns: 0, TaskName: t.name, TaskPath: t.path, PSComputerName: '' });
      o.str = 'MSFT_TaskDynamicInfo'; return o;
    });
  });
  var taskSet = function (state) {
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
      taskTargets(el, ctx, b, input).forEach(function (t) {
        if (!pc.mayRunTasks(t)) return ctx.error(el, 'Access is denied.', 'PermissionDenied: (MSFT_ScheduledTask:Root/Microsoft/...T_ScheduledTask) [' + el.who + '], CimException', 'HRESULT 0x80070005,' + el.who);
        if (state === 'run') { var said = pc.runTask(t, ''); if (said) out.push({ _host: said.replace(/^\n/, '') }); return; }
        t.state = state; out.push(pc.taskObj(t));
      });
      return out;
    };
  };
  def('Disable-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['InputObject', 'CimSession'], sw: [] }, taskSet('Disabled'));
  def('Enable-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['InputObject', 'CimSession'], sw: [] }, taskSet('Ready'));
  def('Start-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['InputObject', 'CimSession'], sw: [] }, taskSet('run'));
  ['Register-ScheduledTask', 'Unregister-ScheduledTask', 'New-ScheduledTaskAction', 'New-ScheduledTaskTrigger', 'Set-ScheduledTask'].forEach(function (n) { def(n, 'sched', {}, 'missing'); });

  /* Get-WinEvent: a log, newest first, or a filter of LogName, Id, Level and ProviderName. */
  var LOGS = ['Application', 'Security', 'Setup', 'System'];
  def('Get-WinEvent', 'diag', { pos: ['LogName'], named: ['MaxEvents', 'FilterHashtable', 'ListLog', 'ProviderName', 'ComputerName', 'FilterXPath', 'Path'], sw: ['Oldest', 'Force'], type: { LogName: 'System.String[]', MaxEvents: 'System.Int64' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, h = b.FilterHashtable, out = [], logs, ids = null, lv = null, prov = null, since = null;
    pc.key('Get-WinEvent');
    if (b.FilterXPath !== undefined || b.Path !== undefined) return [MISSING];
    if (b.ListLog !== undefined) {
      var LT = 'System.Diagnostics.Eventing.Reader.EventLogConfiguration';
      if (!TYPES[LT]) TYPES[LT] = { table: [['LogMode', 9, '', 'LogMode'], ['MaximumSizeInBytes', 18, 'R', 'MaximumSizeInBytes'], ['RecordCount', 11, 'R', 'RecordCount'], ['LogName', null, '', 'LogName']] };
      return LOGS.filter(function (n) { return names(b.ListLog).some(function (w) { return wildRe(w).test(n); }); }).map(function (n) { return obj(LT, { LogMode: 'Circular', MaximumSizeInBytes: n === 'Setup' ? 1052672 : 20971520, RecordCount: n === 'Security' && !pc.admin ? null : pc.logs[n].length, LogName: n }); });
    }
    if (h !== undefined) {
      if (!h || !h._hash) ctx.stop(el, 'Cannot bind parameter \'FilterHashtable\'. Cannot convert the "' + cell(h) + '" value of type "' + typeName(h) + '" to type "System.Collections.Hashtable".', 'InvalidArgument: (:) [Get-WinEvent], ParameterBindingException', 'CannotConvertArgumentNoMessage,Microsoft.PowerShell.Commands.GetWinEventCommand');
      logs = h.logname === undefined ? null : names(h.logname); ids = h.id === undefined ? null : flat(h.id).map(num); lv = h.level === undefined ? null : flat(h.level).map(num); prov = h.providername === undefined ? null : names(h.providername); since = h.starttime === undefined ? null : date5(h.starttime);
      if (!logs && !prov) ctx.stop(el, 'No events were found that match the specified selection criteria.', 'ObjectNotFound: (:) [Get-WinEvent], Exception', 'NoMatchingEventsFound,Microsoft.PowerShell.Commands.GetWinEventCommand');
      if (!logs) logs = LOGS;
    } else {
      if (b.LogName === undefined && b.ProviderName === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: LogName.', 'InvalidArgument: (:) [Get-WinEvent], ParameterBindingException', 'MissingMandatoryParameter,Microsoft.PowerShell.Commands.GetWinEventCommand');
      logs = b.LogName === undefined ? LOGS : names(b.LogName); prov = b.ProviderName === undefined ? null : names(b.ProviderName);
    }
    var known = [];
    logs.forEach(function (n) {
      var real = LOGS.filter(function (x) { return wildRe(n).test(x); });
      if (!real.length) ctx.stop(el, 'There is not an event log on the localhost computer that matches "' + n + '".', 'ObjectNotFound: (' + n + ':String) [Get-WinEvent], Exception', 'NoMatchingLogsFound,Microsoft.PowerShell.Commands.GetWinEventCommand');
      real.forEach(function (r) { if (known.indexOf(r) < 0) known.push(r); });
    });
    if (known.indexOf('Security') >= 0 && !pc.admin) ctx.stop(el, 'Attempted to perform an unauthorized operation.', 'NotSpecified: (:) [Get-WinEvent], UnauthorizedAccessException', 'System.UnauthorizedAccessException,Microsoft.PowerShell.Commands.GetWinEventCommand');
    known.forEach(function (log) { pc.logs[log].forEach(function (e) { if ((!ids || ids.indexOf(e[1]) >= 0) && (!lv || lv.indexOf(e[2]) >= 0) && (!since || dkey(dt(e[0])) >= dkey(since)) && (!prov || prov.some(function (p) { return wildRe(p).test(e[3]); }))) out.push(pc.evObj(e, log)); }); });
    out.sort(function (x, y) { var a = dkey(x.p.TimeCreated), c = dkey(y.p.TimeCreated); return a < c ? 1 : a > c ? -1 : 0; });
    if (b.Oldest) out.reverse();
    if (b.MaxEvents !== undefined) out = out.slice(0, num(b.MaxEvents));
    if (!out.length) ctx.stop(el, 'No events were found that match the specified selection criteria.', 'ObjectNotFound: (:) [Get-WinEvent], Exception', 'NoMatchingEventsFound,Microsoft.PowerShell.Commands.GetWinEventCommand');
    if (b.MaxEvents === undefined && h === undefined && out.length > 3) out.push('(The practice PC keeps only a few events in each log. A real PC keeps thousands, so -MaxEvents or a filter is the usual way in.)');
    return out;
  });
  ['Get-EventLog', 'Clear-EventLog', 'Write-EventLog', 'New-EventLog', 'Show-EventLog'].forEach(function (n) { def(n, 'm', {}, 'missing'); });

  /* Get-HotFix, and restore points */
  def('Get-HotFix', 'm', { pos: ['Id'], named: ['Description', 'ComputerName', 'Credential'], sw: [], type: { Id: 'System.String[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, list = pc.hotfixes;
    pc.key('Get-HotFix');
    if (b.Description !== undefined) list = list.filter(function (h) { return names(b.Description).some(function (d) { return wildRe(d).test(h[0]); }); });
    if (b.Id !== undefined) { list = list.filter(function (h) { return names(b.Id).some(function (d) { return low(d) === low(h[1]); }); }); if (!list.length) { ctx.error(el, 'Cannot find the requested hotfix on the \'localhost\' computer. Verify the input and run the command again.', 'ObjectNotFound: (:) [Get-HotFix], ArgumentException', 'GetHotFixNoEntriesFound,Microsoft.PowerShell.Commands.GetHotFixCommand'); return []; } }
    return list.map(function (h) { var o = obj(HF_T, { Source: HOST, Description: h[0], HotFixID: h[1], InstalledBy: 'NT AUTHORITY\\SYSTEM', InstalledOn: dt(h[2] + ' 00:00:00'), Caption: 'https://support.microsoft.com/help/' + h[1].slice(2), CSName: HOST }); o.str = '\\\\' + HOST + '\\root\\cimv2:Win32_QuickFixEngineering.HotFixID="' + h[1] + '",ServicePackInEffect=""'; return o; });
  });
  var adminOnly = function (ctx, el) { if (ctx.pc.admin) return false; ctx.error(el, 'Access denied ', 'PermissionDenied: (:) [' + el.who + '], ManagementException', 'GetWMIManagementException,' + CLASS(el.who)); return true; };
  def('Get-ComputerRestorePoint', 'm', { pos: ['RestorePoint'], named: [], sw: ['LastStatus'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    pc.key('Get-ComputerRestorePoint');
    if (b.LastStatus) return [MISSING];
    if (adminOnly(ctx, el)) return [];
    var want = b.RestorePoint === undefined ? null : flat(b.RestorePoint).map(num);
    return pc.rps.filter(function (r) { return !want || want.indexOf(r[2]) >= 0; }).map(function (r) { var o = obj(RP_T, { CreationTime: wmiTime(r[0]), Description: r[1], EventType: 100, RestorePointType: r[3], SequenceNumber: r[2] }); o.str = 'SystemRestore'; return o; });
  });
  def('Checkpoint-Computer', 'm', { pos: ['Description', 'RestorePointType'], named: [], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, T = { application_install: 0, application_uninstall: 1, device_driver_install: 10, modify_settings: 12, cancelled_operation: 13 };
    pc.key('Checkpoint-Computer');
    if (b.Description === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Description.', 'InvalidArgument: (:) [Checkpoint-Computer], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Checkpoint-Computer'));
    var type = b.RestorePointType === undefined ? 0 : T[low(cell(b.RestorePointType))];
    if (type === undefined) ctx.stop(el, 'Cannot validate argument on parameter \'RestorePointType\'. The argument "' + cell(b.RestorePointType) + '" does not belong to the set "APPLICATION_INSTALL,APPLICATION_UNINSTALL,DEVICE_DRIVER_INSTALL,MODIFY_SETTINGS,CANCELLED_OPERATION" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [Checkpoint-Computer], ParameterBindingValidationException', 'ParameterArgumentValidationError,' + CLASS('Checkpoint-Computer'));
    if (adminOnly(ctx, el)) return [];
    var last = pc.rps[pc.rps.length - 1], hrs = function (s) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)/.exec(s); return Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]) / 3600000; };
    if (last && hrs(TODAY + ' ' + NOW) - hrs(last[0]) < 24) return [{ _host: 'WARNING: A new system restore point cannot be created because one has already been created within the past 24 hours. Please try again later.' }];
    pc.rps.push([TODAY + ' ' + NOW + ':31', cell(b.Description), last ? last[2] + 1 : 1, type]);
    return [];
  });
  def('Restore-Computer', 'm', {}, function () { return ['(The practice PC can’t go back to a restore point. On a real PC, `rstrui` opens System Restore, which lists them and says what each would undo.)']; });
  def('Enable-ComputerRestore', 'm', {}, 'missing'); def('Disable-ComputerRestore', 'm', {}, 'missing');
  def('Get-FileHash', 'u', { pos: ['Path'], named: ['Algorithm', 'LiteralPath', 'InputStream'], sw: [], type: { Path: 'System.String[]' } }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [], alg = b.Algorithm === undefined ? 'SHA256' : cell(b.Algorithm).toUpperCase();
    pc.key('Get-FileHash');
    if (alg !== 'SHA256') return [MISSING];
    if (b.Path === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Path.', 'InvalidArgument: (:) [Get-FileHash], ParameterBindingException', 'MissingMandatoryParameter,Get-FileHash');
    names(b.Path).forEach(function (p) {
      var parts = pc.psParts(p), n = parts && pc.node(parts);
      if (!n) return pathErr(ctx, el, parts ? pc.here(parts) : p);
      if (n.d || pc.locked(parts)) return;
      var o = obj(FH_T, { Algorithm: 'SHA256', Hash: fileHash(n), Path: pc.here(pc.canon(parts)) }); o.str = '@{Algorithm=SHA256; Hash=' + o.p.Hash + '; Path=' + o.p.Path + '}'; out.push(o);
    });
    return out;
  });
  /* The registry from PowerShell: HKCU: and HKLM: are drives, and a key's values are its item's properties. */
  PC.prototype.psReg = function (p) { var m = /^(HKCU|HKLM):\\?(.*)$/i.exec(String(p)) || /^(?:Microsoft\.PowerShell\.Core\\)?Registry::(HKEY_[A-Z_]+)\\?(.*)$/i.exec(String(p)); return m ? this.regKey(m[1] + (m[2] ? '\\' + m[2].replace(/\\+$/, '') : '')) : null; };
  def('Get-ItemProperty', 'm', { pos: ['Path', 'Name'], named: ['LiteralPath'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    pc.key('Get-ItemProperty');
    names(b.Path).forEach(function (path) {
      var k = pc.psReg(path), g = k && pc.regGet(k);
      if (!k) { var parts = pc.psParts(path), n = parts && pc.node(parts); if (!n) return pathErr(ctx, el, parts ? pc.here(parts) : path); out.push(pc.itemObj(n, parts.slice(0, -1))); return; }
      if (!g) return pathErr(ctx, el, path.replace(/^HKCU:/i, 'HKEY_CURRENT_USER').replace(/^HKLM:/i, 'HKEY_LOCAL_MACHINE'));
      var want = b.Name === undefined ? null : names(b.Name), p = {}, any = false;
      g.v.forEach(function (v) { if (!want || want.some(function (w) { return wildRe(w).test(v.n); })) { p[v.n] = v.t === 'REG_DWORD' ? Number(v.d) : v.d; any = true; } });
      if (want && !any) { want.forEach(function (w) { ctx.error(el, 'Property ' + w + ' does not exist at path ' + g.n + '.', 'InvalidArgument: (' + w + ':String) [Get-ItemProperty], PSArgumentException', 'System.Management.Automation.PSArgumentException,Microsoft.PowerShell.Commands.GetItemPropertyCommand'); }); return; }
      var leaf = g.n.split('\\').pop(), parent = g.n.split('\\').slice(0, -1).join('\\');
      p.PSPath = 'Microsoft.PowerShell.Core\\Registry::' + g.n; p.PSParentPath = 'Microsoft.PowerShell.Core\\Registry::' + parent; p.PSChildName = leaf; p.PSDrive = k.hive === 'HKEY_CURRENT_USER' ? 'HKCU' : 'HKLM'; p.PSProvider = 'Microsoft.PowerShell.Core\\Registry';
      var o = obj('System.Management.Automation.PSCustomObject', p); o.str = '@{...}'; out.push(o);
    });
    return out;
  });
  def('Remove-ItemProperty', 'm', { pos: ['Path', 'Name'], named: ['LiteralPath'], sw: ['Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, k = pc.psReg(cell(b.Path)), g = k && pc.regGet(k);
    pc.key('Remove-ItemProperty');
    if (!g) return pathErr(ctx, el, cell(b.Path)), [];
    if (k.store === 'm' && !pc.admin) { ctx.error(el, 'Requested registry access is not allowed.', 'PermissionDenied: (' + g.n + ':String) [Remove-ItemProperty], SecurityException', 'System.Security.SecurityException,Microsoft.PowerShell.Commands.RemoveItemPropertyCommand'); return []; }
    var cur = pc.reg[g.at];
    names(b.Name).forEach(function (w) { var hit = cur && cur.v.filter(function (v) { return low(v.n) === low(w); })[0]; if (!hit) return ctx.error(el, 'Property ' + w + ' does not exist at path ' + g.n + '.', 'InvalidArgument: (' + w + ':String) [Remove-ItemProperty], PSArgumentException', 'System.Management.Automation.PSArgumentException,Microsoft.PowerShell.Commands.RemoveItemPropertyCommand'); cur.v = cur.v.filter(function (v) { return v !== hit; }); });
    pc.syncPolicy(); return [];
  });
  def('Format-Custom', 'u', {}, 'missing'); ALIAS.fc = 'Format-Custom';
  MODS.sched = ['Function', 'ScheduledTasks', '1.0.0.0']; MODS.diag = ['Cmdlet', 'Microsoft.PowerShell.Diagnostics', '3.0.0.0'];
  SYN['Get-ScheduledTask'] = 'Gets the task definition object of a scheduled task that is registered on the local computer.'; SYN['Get-ScheduledTaskInfo'] = 'Gets run-time information for a scheduled task.';
  SYN['Disable-ScheduledTask'] = 'Disables a scheduled task.'; SYN['Enable-ScheduledTask'] = 'Enables a scheduled task.'; SYN['Start-ScheduledTask'] = 'Starts one or more instances of a scheduled task.';
  SYN['Get-WinEvent'] = 'Gets events from event logs and event tracing log files on local and remote computers.'; SYN['Get-HotFix'] = 'Gets the hotfixes that are installed on local or remote computers.';
  SYN['Get-ComputerRestorePoint'] = 'Gets the restore points on the local computer.'; SYN['Checkpoint-Computer'] = 'Creates a system restore point on the local computer.'; SYN['Get-FileHash'] = 'Computes the hash value for a file by using a specified hash algorithm.';
  SYN['Get-ItemProperty'] = 'Gets the properties of a specified item.'; SYN['Remove-ItemProperty'] = 'Deletes the property and its value from an item.';
  var PSMAN3 = {
    'Get-ScheduledTask': 'Get-ScheduledTask: the scheduled tasks, and whether each is Ready or Disabled\n-TaskName "PhotoSync Updater"  one task', 'Get-ScheduledTaskInfo': 'Get-ScheduledTaskInfo -TaskName "PhotoSync Updater": when it last ran, how that went, and when it runs next',
    'Disable-ScheduledTask': 'Disable-ScheduledTask -TaskName "PhotoSync Updater": stop a task running, keeping it', 'Enable-ScheduledTask': 'Enable-ScheduledTask: let a disabled task run again', 'Start-ScheduledTask': 'Start-ScheduledTask: run a task now',
    'Get-WinEvent': 'Get-WinEvent -LogName System -MaxEvents 5: the newest events in a log\n-FilterHashtable @{LogName="System"; Level=2}  only the errors', 'Get-HotFix': 'Get-HotFix: the updates installed, and when',
    'Get-ComputerRestorePoint': 'Get-ComputerRestorePoint: the restore points. Needs an administrator', 'Checkpoint-Computer': 'Checkpoint-Computer -Description "Before the driver": make a restore point. Needs an administrator',
    'Get-FileHash': 'Get-FileHash: a file’s fingerprint. Two files with the same hash hold the same bytes', 'Get-ItemProperty': 'Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run: a registry key’s values', 'Remove-ItemProperty': 'Remove-ItemProperty: delete a registry value',
    icacls: 'icacls C:\\Finance: who may do what in a folder\n/grant Accounts:(OI)(CI)M  give a group Modify, passed down\n/remove Users  take away entries set on the folder itself\n/inheritance:d  stop taking permissions from the folder above, keeping a copy',
    'net share': 'net share: the folders this PC shares\nnet share Finance=C:\\Finance /grant:Accounts,CHANGE  share one\nnet share Finance  its details', 'net localgroup /group': 'net localgroup Accounts /add: make a local group\nnet localgroup Accounts Jo /add  put someone in it',
    reg: 'reg: read the registry', 'reg query': 'reg query KEY: a registry key’s values\n/v NAME  just one value', 'reg export': 'reg export KEY file.reg: a backup of a key, to put back with reg import', 'reg import': 'reg import file.reg: put back a key saved with reg export',
    'reg delete': 'reg delete KEY /v NAME: delete a value, after asking', 'reg add': 'reg add KEY /v NAME /d DATA: add a value', gpresult: 'gpresult /r: which Group Policy applies to this PC and this person. The computer’s part needs an administrator',
    gpupdate: 'gpupdate /force: fetch and apply Group Policy again now', schtasks: 'schtasks: the scheduled tasks\nschtasks /query /tn NAME /v /fo list  everything about one', 'schtasks /query': 'schtasks /query: every task, its next run and its status',
    'schtasks /create': 'schtasks /create /tn NAME /tr PROGRAM /sc daily /st 18:30: run a program every day', 'schtasks /change': 'schtasks /change /tn NAME /disable: stop a task running, keeping it\n/enable  let it run again',
    'schtasks /run': 'schtasks /run /tn NAME: run a task now', 'schtasks /delete': 'schtasks /delete /tn NAME: remove a task, after asking', robocopy: 'robocopy SOURCE DEST /e: copy a folder and everything in it, only what has changed\n/l  list what it would do, changing nothing\n/mir  make DEST the same, deleting what SOURCE no longer has'
  };
  keys(PSMAN3).forEach(function (k) { PSMAN[k] = PSMAN3[k]; });

  /* What Level 3 adds to where the PC ends up: local groups, permissions changed with icacls (and those of folders made since), shares,
     the registry, scheduled tasks, restore points and the backups on the file server. Levels 1 and 2 never change these. */
  var shape3 = function (sim) {
    var acls = {}, back = {};
    (function walk(n, path, shown) { keys(n.k).forEach(function (k) { var f = n.k[k], p = path.concat([f.n]); if (f.custom || f.owner && !/^C:\\Users\\[^\\]+$/i.test(sim.here(p))) acls[low(sim.here(p))] = { p: sim.here(p), t: sim.aclOf(p).map(aceText), prot: !!f.prot, c: !!f.custom }; if (f.d) walk(f, p); }); })(sim.c, ['C:']);
    (function walk(n, path) { keys(n.k).forEach(function (k) { var f = n.k[k], p = path + '\\' + f.n; if (f.d) walk(f, p); else back[low(p)] = { p: p, size: f.size, text: f.text, hid: f.hid || null }; }); })(sim.shares.backups, '\\\\files\\Backups');
    var reg = {}; keys(sim.reg).forEach(function (k) { reg[k] = { n: sim.reg[k].n, v: sim.reg[k].v.map(function (v) { return v.n + '=' + v.t + ':' + v.d; }) }; });
    return { lgroups: keys(sim.lgroups).sort().map(function (k) { return sim.lgroups[k].n; }), acls: acls, shares: sim.netShares.map(function (s) { return { n: s.n, path: s.path, perms: s.perms.map(function (x) { return x.join(', '); }).join('; ') }; }),
      reg: reg, tasks: sim.tasks.map(function (t) { return { k: low(t.path + t.name), n: t.name, state: t.state, run: t.exe + ' ' + t.args, start: t.start }; }), rps: sim.rps.map(function (r) { return r[1]; }), back: back };
  };
  var differGroups = function (got, want) {
    var i, gl = got.lgroups.map(low), wl = want.lgroups.map(low);
    for (i = 0; i < want.lgroups.length; i++) if (gl.indexOf(wl[i]) < 0) return 'There should be a local group called ' + want.lgroups[i] + ': `net localgroup ' + want.lgroups[i] + ' /add` makes it.';
    for (i = 0; i < got.lgroups.length; i++) if (wl.indexOf(gl[i]) < 0) return 'There’s a local group called ' + got.lgroups[i] + ' that shouldn’t be there.';
    return '';
  };
  var differ3 = function (got, want, start, ps) {
    var k, i, w, g, low_ = low;
    /* permissions */
    var short = function (who) { var s = who.split('\\').pop(); return /\s/.test(s) ? '"' + s + '"' : s; }, parse = function (l) { var m = /^(.*):((?:\((?:I|OI|CI|IO|NP)\))*)\(([^)]*)\)$/.exec(l); return m ? { who: m[1], f: m[2].replace('(I)', ''), perm: m[3] } : { who: l, f: '', perm: '' }; };
    for (k in want.acls) {
      w = want.acls[k]; g = got.acls[k];
      if (!g || !(w.c || g.c) || same(w.t, g.t) && w.prot === g.prot) continue;
      if (w.prot && !g.prot) return w.p + ' still takes its permissions from the folder above. `icacls ' + w.p + ' /inheritance:d` stops that, and keeps a copy of them to change.';
      var gw = g.t.map(parse), ww = w.t.map(parse);
      var lack = ww.filter(function (x) { return !gw.some(function (y) { return y.who === x.who; }); })[0];
      if (lack) return lack.who + ' should have ' + lack.f + '(' + lack.perm + ') on ' + w.p + ': `icacls ' + w.p + ' /grant ' + short(lack.who) + ':' + lack.f + lack.perm + '`.';
      var extra = gw.filter(function (x) { return !ww.some(function (y) { return y.who === x.who; }); })[0];
      if (extra) return extra.who + ' still has access to ' + w.p + '. `icacls ' + w.p + ' /remove ' + short(extra.who) + '` takes it away.';
      var diff = ww.filter(function (x) { return !gw.some(function (y) { return y.who === x.who && y.f === x.f && y.perm === x.perm; }); })[0];
      if (diff) { var had = gw.filter(function (y) { return y.who === diff.who; })[0]; return diff.who + ' has ' + had.f + '(' + had.perm + ') on ' + w.p + ', and should have ' + diff.f + '(' + diff.perm + ')' + (had.perm === 'F' && diff.perm === 'M' ? ': Modify, and no more.' : '.'); }
      if (!w.prot && g.prot) return w.p + ' should still take its permissions from the folder above.';
    }
    /* shares */
    for (i = 0; i < want.shares.length; i++) {
      w = want.shares[i]; g = got.shares.filter(function (x) { return low(x.n) === low(w.n); })[0];
      if (!g) return 'There should be a share called ' + w.n + ', of ' + w.path + '. `net share ' + w.n + '=' + w.path + '` makes it.';
      if (low(g.path) !== low(w.path)) return 'The share ' + w.n + ' is of ' + g.path + ', and should be of ' + w.path + '.';
      if (g.perms !== w.perms) return 'The share ' + w.n + ' gives ' + g.perms + ', and it should give ' + w.perms + '. `/grant:` sets who may use it, and how.';
    }
    for (i = 0; i < got.shares.length; i++) if (!want.shares.some(function (x) { return low(x.n) === low(got.shares[i].n); })) return 'There’s a share called ' + got.shares[i].n + ' that shouldn’t be there. `net share ' + got.shares[i].n + ' /delete` removes it.';
    /* the registry */
    var vname = function (s) { return s.split('=')[0]; };
    for (k in want.reg) {
      w = want.reg[k]; g = got.reg[k] || { n: w.n, v: [] };
      var gone = w.v.filter(function (x) { return !g.v.some(function (y) { return vname(y) === vname(x); }); })[0];
      if (gone) return vname(gone) + ' has gone from ' + w.n + ', and it should still be there. `reg import` puts back a key saved with `reg export`.';
      var still = g.v.filter(function (x) { return !w.v.some(function (y) { return vname(y) === vname(x); }); })[0];
      if (still) return /\\Run$/i.test(w.n) ? vname(still) + ' is still in the Run key, so it still starts at sign-in. `reg delete` with `/v ' + vname(still) + '` removes it.' : 'There’s a value called ' + vname(still) + ' in ' + w.n + ', and there shouldn’t be.';
      var changed = w.v.filter(function (x) { return g.v.indexOf(x) < 0; })[0];
      if (changed) return 'The value ' + vname(changed) + ' in ' + w.n + ' isn’t what it should be.';
    }
    for (k in got.reg) if (!want.reg[k] && got.reg[k].v.length) return 'There’s a key ' + got.reg[k].n + ' that shouldn’t be there.';
    /* scheduled tasks */
    for (i = 0; i < want.tasks.length; i++) {
      w = want.tasks[i]; g = got.tasks.filter(function (x) { return x.k === w.k; })[0];
      if (!g) return start.tasks.some(function (x) { return x.k === w.k; }) ? 'The task "' + w.n + '" has been deleted. Disabling it would have kept it, in case it’s needed again.' : 'There should be a scheduled task called "' + w.n + '".';
      if (g.state !== w.state) return w.state === 'Disabled' ? 'The task "' + w.n + '" is still ' + g.state + ', so it will run again. ' + (ps ? '`Disable-ScheduledTask -TaskName "' + w.n + '"`' : '`schtasks /change /tn "' + w.n + '" /disable`') + ' stops it, and keeps it.' : 'The task "' + w.n + '" is ' + g.state + ', and it should be ' + w.state + '.';
      if (g.run !== w.run) return 'The task "' + w.n + '" runs ' + g.run.trim() + ', and should run ' + w.run.trim() + '.';
      if (g.start !== w.start) return 'The task "' + w.n + '" starts at ' + g.start + ', and should start at ' + w.start + '.';
    }
    for (i = 0; i < got.tasks.length; i++) if (!want.tasks.some(function (x) { return x.k === got.tasks[i].k; })) return 'There’s a scheduled task called "' + got.tasks[i].n + '" that shouldn’t be there.';
    /* restore points */
    if (got.rps.length < want.rps.length) return 'There’s no new restore point yet. `Checkpoint-Computer -Description "' + want.rps[want.rps.length - 1] + '"`, from an administrator’s PowerShell, makes one.';
    if (got.rps.length > want.rps.length) return 'A restore point was made that wasn’t asked for.';
    for (i = 0; i < want.rps.length; i++) if (got.rps[i] !== want.rps[i]) return 'The restore point should be called ' + want.rps[i] + ', so that System Restore’s list says what it was for.';
    /* the backups on the file server */
    for (k in want.back) {
      w = want.back[k]; g = got.back[k];
      if (!g) return 'The backup has no copy of ' + w.p.split('\\').pop() + ' in ' + w.p.split('\\').slice(0, -1).join('\\') + ' yet.';
      if (g.size !== w.size || g.text !== w.text || g.hid !== w.hid) return 'The copy of ' + w.p.split('\\').pop() + ' in the backup isn’t the same as the original.';
    }
    for (k in got.back) if (!want.back[k]) return start.back[k] ? 'The backup’s copy of ' + got.back[k].p.split('\\').pop() + ' should have gone.' : 'The backup has ' + got.back[k].p + ', which shouldn’t be there.';
    return '';
  };

  /* ════════════ Security, sign-in and support at a distance (Level 4) ════════════
     Microsoft Defender (Get-MpComputerStatus, Update-MpSignature, Start-MpScan, Get-MpThreatDetection, Get-MpThreat, Remove-MpThreat)
     with its own event log, and System Restore switched off and on (Disable- and Enable-ComputerRestore); the firewall's profiles and
     rules and the network's category (Get-NetFirewallProfile, Get-NetConnectionProfile, Get-NetFirewallRule, and their Set-, Enable- and
     Disable-); BitLocker (manage-bde -status and -protectors -get, Get-BitLockerVolume, Suspend- and Resume-BitLocker); a domain
     (office.example, with DC01 at 192.168.1.5): dsregcmd /status, net user /domain, gpresult /r, and a PowerShell session on DC01
     (Enter-PSSession) where the Active Directory cmdlets run; Remote Desktop's firewall rules; and Wi-Fi profiles (netsh wlan).
     Everything starts as the PC already was, so Levels 1 to 3 see nothing new unless they use these commands. */
  var MPLOG = 'Microsoft-Windows-Windows Defender/Operational', MPPROV = 'Microsoft-Windows-Windows Defender';
  var DCIP = '192.168.1.5', DOMAIN = 'office.example', NETBIOS = 'OFFICE', DCMACH = { ttl: 128, ms: [0, 0, 0, 0], ports: [53, 88, 135, 389, 445, 3389, 5985] };
  var DOMNAMES = { 'dc01.office.example': DCIP, 'office.example': DCIP };
  var THREAT = { id: 2147812345, name: 'Trojan:Win32/Invoicer.A', exe: 'Invoice-0412.pdf.exe', path: 'C:\\Users\\Sam\\Downloads\\Invoice-0412.pdf.exe', pid: 7720 };
  var MPVER = '4.18.26110.3', MPENG = '1.1.26110.2', SIG0 = '1.441.212.0', SIG1 = '1.441.236.0';
  LOGS.push(MPLOG);
  var day = function (s) { var m = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(s); return Date.UTC(+m[3], +m[2] - 1, +m[1]) / 86400000; };
  var daysAgo = function (s) { return day(TODAY) - day(s); };
  PC.prototype.l4 = function () {
    this.mp = { sig: SIG0, sigAt: '08/12/2026 14:22:07', quick: ['09/12/2026 03:10:12', '09/12/2026 03:12:41'], qsrc: 2, full: null, ups: 0, qn: 0, fn: 0, threats: [] };
    this.logs[MPLOG] = [['08/12/2026 14:22:09', 2000, 4, MPPROV, 'Antivirus signature version was updated.\n\tCurrent Signature Version: ' + SIG0 + '\n\tPrevious Signature Version: 1.441.188.0']];
    this.rp = true; this.fw = { Domain: true, Private: true, Public: true }; this.cat = 'Private'; this.rdp = { rules: [false, false, false], on: false };
    this.bl = null; this.dom = null; this.entra = false; this.wifi = null;
  };
  /* The set-up directions Level 4 adds. */
  PC.prototype.dir4 = function (line) {
    var m;
    if (line === '@malware') {
      var dl = this.node(['C:', 'Users', 'Sam', 'Downloads']); dl.k[low(THREAT.exe)] = F(THREAT.exe, 1183744, { t: '09/12/2026  08:46' });
      this.procs.push({ n: THREAT.exe, pid: THREAT.pid, s: 'Console', mem: 48220, win: false, hung: false, user: true, boot: false }); this.procs.sort(function (a, b) { return a.pid - b.pid; });
      this.mp.threats.push({ id: THREAT.id, name: THREAT.name, path: THREAT.path, active: true, ok: false, at: '09/12/2026 08:47:12', changed: '09/12/2026 08:47:13' });
      var f = function (t, id, lv, text) { return [t, id, lv, MPPROV, text]; }, d = mpDetail('Real-time');
      this.logs[MPLOG].push(f('09/12/2026 08:47:12', 1116, 3, 'Microsoft Defender Antivirus detected malware or other potentially unwanted software. For more information, see the following details:' + d),
        f('09/12/2026 08:47:13', 1118, 3, 'Microsoft Defender Antivirus encountered a noncritical error when taking action on malware or other potentially unwanted software. For more information, see the following details:' + d + '\n\tAction: Quarantine\n\tError Code: 0x80070020\n\tError description: The process cannot access the file because it is being used by another process.'));
      return true;
    }
    if ((m = /^@fw\s+off\s+(Domain|Private|Public)$/.exec(line))) { this.fw[m[1]] = false; return true; }
    if (line === '@public') { this.cat = 'Public'; return true; }
    if (line === '@bitlocker') { this.bl = { susp: 0 }; return true; }
    if ((m = /^@domain(\s+(\S+)\s+locked)?$/.exec(line))) { this.dom = { users: adUsers(), logs: dcLogs() }; if (m[2]) this.dom.users[low(m[2])].locked = true; this.cat = 'DomainAuthenticated'; return true; }
    if (line === '@entra') { this.entra = true; return true; }
    if ((m = /^@rdp(\s+rules\s+off)?$/.exec(line))) { this.rdp = { rules: [!m[1], !m[1], !m[1]], on: true }; this.svc.termservice.on = true; return true; }
    if (line === '@wifi') { this.wifi = { on: 'Office-Staff', profiles: ['Office-Guest', 'Office-Staff'] }; return true; }
    return false;
  };
  /* After a restart: BitLocker counts down a suspension, and Remote Desktop's service starts again if Remote Desktop is on. */
  PC.prototype.l4boot = function () { if (this.bl && this.bl.susp > 0) this.bl.susp--; if (this.rdp.on) this.svc.termservice.on = true; };
  PC.prototype.mach = function (ip) { return MACHINES[ip] || (this.dom && ip === DCIP ? DCMACH : undefined); };
  PC.prototype.whoAmI = function () { return (this.dom ? low(NETBIOS) : low(HOST)) + '\\' + low(this.who()); };

  /* ── Microsoft Defender ── */
  var mpDetail = function (src) { return '\n\tName: ' + THREAT.name + '\n\tID: ' + THREAT.id + '\n\tSeverity: Severe\n\tCategory: Trojan\n\tPath: file:_' + THREAT.path + '\n\tDetection Origin: Local computer\n\tDetection Type: Concrete\n\tDetection Source: ' + src + '\n\tUser: OFFICE-PC14\\Sam\n\tProcess Name: C:\\Windows\\explorer.exe\n\tSignature Version: ' + SIG0 + '\n\tEngine Version: ' + MPENG; };
  var MP_NS = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Defender/';
  PC.prototype.mpStatus = function () {
    var m = this.mp, age = function (s) { return s ? daysAgo(s) : 4294967295; }, sig = dt(m.sigAt);
    var o = obj(MP_NS + 'MSFT_MpComputerStatus', { AMEngineVersion: MPENG, AMProductVersion: MPVER, AMRunningMode: 'Normal', AMServiceEnabled: true, AMServiceVersion: MPVER, AntispywareEnabled: true, AntispywareSignatureAge: age(m.sigAt),
      AntispywareSignatureLastUpdated: sig, AntispywareSignatureVersion: m.sig, AntivirusEnabled: true, AntivirusSignatureAge: age(m.sigAt), AntivirusSignatureLastUpdated: sig, AntivirusSignatureVersion: m.sig, BehaviorMonitorEnabled: true,
      ComputerID: '4C3F8B21-9D6E-4A57-B0C2-7E15A9D3F604', ComputerState: 0, FullScanAge: m.full ? age(m.full[1]) : 4294967295, FullScanEndTime: m.full ? dt(m.full[1]) : null, FullScanStartTime: m.full ? dt(m.full[0]) : null,
      IoavProtectionEnabled: true, LastFullScanSource: m.full ? 1 : 0, LastQuickScanSource: m.qsrc, NISEnabled: true, NISEngineVersion: MPENG, NISSignatureAge: age(m.sigAt), NISSignatureLastUpdated: sig, NISSignatureVersion: m.sig,
      OnAccessProtectionEnabled: true, QuickScanAge: age(m.quick[1]), QuickScanEndTime: dt(m.quick[1]), QuickScanStartTime: dt(m.quick[0]), RealTimeProtectionEnabled: true, RealTimeScanDirection: 0 });
    o.str = 'MSFT_MpComputerStatus'; return o;
  };
  PC.prototype.mpDetect = function (t) {
    var o = obj(MP_NS + 'MSFT_MpThreatDetection', { ActionSuccess: t.ok, AdditionalActionsBitMask: t.ok ? 0 : 4, AMProductVersion: MPVER, CleaningActionID: 2, CurrentThreatExecutionStatusID: t.active ? 3 : 4, DetectionID: '{9F2C4E71-3A8B-4D06-B5E2-1C7D8A40F963}',
      DetectionSourceTypeID: 3, DomainUser: 'OFFICE-PC14\\Sam', InitialDetectionTime: dt(t.at), LastThreatStatusChangeTime: dt(t.changed), ProcessName: 'C:\\Windows\\explorer.exe', RemediationTime: dt(t.changed), Resources: ['file:_' + t.path],
      ThreatID: t.id, ThreatStatusErrorCode: t.ok ? 0 : -2147024864, ThreatStatusID: t.ok ? 3 : 102, PSComputerName: '' });
    o.str = 'MSFT_MpThreatDetection (DetectionID = "{9F2C4E71-3A8B-4D06-B5E2-1C7D8A40F963}", ThreatID = ' + t.id + ')'; return o;
  };
  PC.prototype.mpThreat = function (t) {
    var o = obj(MP_NS + 'MSFT_MpThreat', { CategoryID: 8, DidThreatExecute: true, IsActive: t.active, Resources: ['file:_' + t.path], RollupStatus: 1, SchemaVersion: '1.0.0.0', SeverityID: 4, ThreatID: t.id, ThreatName: t.name, TypeID: 0, PSComputerName: '' });
    o.str = 'MSFT_MpThreat (ThreatID = ' + t.id + ')'; return o;
  };
  /* Defender's remedy for a threat it couldn't deal with at first: the program ended, the file taken away into quarantine. */
  PC.prototype.mpClean = function (src) {
    var me = this, n = 0;
    this.mp.threats.forEach(function (t) {
      if (!t.active) return;
      t.active = false; t.ok = true; t.changed = TODAY + ' ' + NOW + ':48'; n++;
      me.procs.filter(function (p) { return low(p.n) === low(THREAT.exe); }).forEach(function (p) { me.kill(p); });
      var dl = me.node(['C:', 'Users', 'Sam', 'Downloads']); if (dl) delete dl.k[low(THREAT.exe)];
      me.logs[MPLOG].push([t.changed, 1117, 4, MPPROV, 'Microsoft Defender Antivirus took action to protect this machine from malware or other potentially unwanted software. For more information, see the following details:' + mpDetail(src) + '\n\tAction: Quarantine']);
    });
    return n;
  };
  var online = function (pc) { return pc.reach('1.1.1.1') === 'ok'; };
  var MPNOTE = '(The practice PC lists the properties in Microsoft’s own example of this command. A real PC lists more.)';
  def('Get-MpComputerStatus', 'mp', { named: ['CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx, input, piped) { bind(el, this.spec, ctx); return [ctx.pc.mpStatus()].concat(piped ? [] : [MPNOTE]); });
  def('Update-MpSignature', 'mp', { named: ['UpdateSource', 'CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, m = pc.mp;
    if (!online(pc)) return ['(The PC can’t reach the internet just now, so Defender can’t fetch its updates, and its signatures stay as they were. On a quarantined PC the update has to come another way.)'];
    if (m.sig !== SIG1) pc.logs[MPLOG].push([TODAY + ' ' + NOW + ':07', 2000, 4, MPPROV, 'Antivirus signature version was updated.\n\tCurrent Signature Version: ' + SIG1 + '\n\tPrevious Signature Version: ' + m.sig]);
    m.sig = SIG1; m.sigAt = TODAY + ' ' + NOW + ':07'; m.ups++; return [];
  });
  def('Start-MpScan', 'mp', { pos: ['ScanPath'], named: ['ScanType', 'CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, m = pc.mp, type = b.ScanType === undefined ? 'QuickScan' : cell(b.ScanType), T = ['QuickScan', 'FullScan', 'CustomScan'].filter(function (x) { return low(x) === low(type); })[0];
    if (!T) ctx.stop(el, 'Cannot validate argument on parameter \'ScanType\'. The argument "' + type + '" does not belong to the set "QuickScan,FullScan,CustomScan" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [Start-MpScan], ParameterBindingValidationException', 'ParameterArgumentValidationError,Start-MpScan');
    var at = [TODAY + ' ' + NOW + ':10', TODAY + ' ' + NOW + ':45'];
    if (T === 'FullScan') { m.full = at; m.fn++; pc.mpClean('User'); }
    else if (T === 'QuickScan') { m.quick = at; m.qsrc = 1; m.qn++; }
    else { m.qn++; if (b.ScanPath !== undefined && /^c:\\(users(\\sam(\\downloads)?)?)?\\?$/i.test(cell(b.ScanPath))) pc.mpClean('User'); }
    return [];
  });
  var threatsOf = function (pc, b) { return pc.mp.threats.filter(function (t) { return b.ThreatID === undefined || flat(b.ThreatID).map(num).indexOf(t.id) >= 0; }); };
  def('Get-MpThreatDetection', 'mp', { named: ['ThreatID', 'CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return threatsOf(ctx.pc, b).map(function (t) { return ctx.pc.mpDetect(t); }); });
  def('Get-MpThreat', 'mp', { named: ['ThreatID', 'CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return threatsOf(ctx.pc, b).map(function (t) { return ctx.pc.mpThreat(t); }); });
  def('Remove-MpThreat', 'mp', { named: ['CimSession', 'ThrottleLimit'], sw: ['AsJob'] }, function (el, ctx) { bind(el, this.spec, ctx); ctx.pc.mpClean('User'); return []; });
  def('Start-MpWDOScan', 'mp', {}, function () { return ['(Microsoft Defender Offline restarts the PC and scans it before Windows starts, for malware that hides from a scan inside Windows. The practice PC can’t restart into it.)']; });
  ['Get-MpPreference', 'Set-MpPreference', 'Add-MpPreference', 'Remove-MpPreference'].forEach(function (n) { def(n, 'mp', {}, 'missing'); });
  /* System Restore switched off (which deletes the drive's restore points) and on again; no restore point is made while it's off. */
  var driveSpec = { pos: ['Drive'], named: [], sw: [] };
  def('Disable-ComputerRestore', 'm', driveSpec, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; if (b.Drive === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Drive.', 'InvalidArgument: (:) [Disable-ComputerRestore], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Disable-ComputerRestore')); if (adminOnly(ctx, el)) return []; if (pc.rps.length) pc.rpSeq = pc.rps[pc.rps.length - 1][2]; pc.rp = false; pc.rps = []; return []; });
  def('Enable-ComputerRestore', 'm', driveSpec, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; if (b.Drive === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Drive.', 'InvalidArgument: (:) [Enable-ComputerRestore], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Enable-ComputerRestore')); if (adminOnly(ctx, el)) return []; pc.rp = true; return []; });
  var cp0 = CMDLETS['checkpoint-computer'];
  def('Checkpoint-Computer', 'm', cp0.spec, function (el, ctx, input) { if (!ctx.pc.rp && ctx.pc.admin) { bind(el, this.spec, ctx); return ['(System Protection is off for drive C, so Windows makes no restore point. `Enable-ComputerRestore -Drive "C:\\"` turns it back on.)']; } var out = cp0.run.call(this, el, ctx, input), r = ctx.pc.rps; if (ctx.pc.rpSeq && r.length === 1 && r[0][2] === 1) r[0][2] = ctx.pc.rpSeq + 1; return out; });

  /* ── the firewall, and the network's category ── */
  var FWP_T = 'Microsoft.Management.Infrastructure.CimInstance#root/standardcimv2/MSFT_NetFirewallProfile', FWR_T = 'Microsoft.Management.Infrastructure.CimInstance#root/standardcimv2/MSFT_NetFirewallRule', NCP_T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_NetConnectionProfile';
  var PROFILES = ['Domain', 'Private', 'Public'], CATS = { Public: 0, Private: 1, DomainAuthenticated: 2 };
  var gpb = function (v) { return en(v ? 'True' : 'False', v ? 1 : 0); };
  PC.prototype.fwObj = function (name) {
    var NC = 'NotConfigured', o = obj(FWP_T, { Name: name, Enabled: gpb(this.fw[name]), DefaultInboundAction: NC, DefaultOutboundAction: NC, AllowInboundRules: NC, AllowLocalFirewallRules: NC, AllowLocalIPsecRules: NC, AllowUserApps: NC, AllowUserPorts: NC,
      AllowUnicastResponseToMulticast: NC, NotifyOnListen: gpb(true), EnableStealthModeForIPsec: NC, LogFileName: '%systemroot%\\system32\\LogFiles\\Firewall\\pfirewall.log', LogMaxSizeKilobytes: 4096, LogAllowed: gpb(false), LogBlocked: gpb(false), LogIgnored: NC, DisabledInterfaceAliases: [NC] });
    o.str = 'MSFT_NetFirewallProfile (Name = "' + name + '")'; return o;
  };
  var fwNames = function (el, ctx, b) {
    var want = b.Name !== undefined ? names(b.Name) : b.Profile !== undefined ? names(b.Profile).join(',').split(/\s*,\s*/) : PROFILES, out = [];
    want.forEach(function (n) { var h = PROFILES.filter(function (p) { return wildRe(n).test(p); }); if (!h.length && !/[*?]/.test(n)) ctx.error(el, 'No MSFT_NetFirewallProfile objects found with property \'Name\' equal to \'' + n + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + n + ':String) [' + el.who + '], CimJobException', 'CmdletizationQuery_NotFound_Name,' + el.who); h.forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); }); });
    return PROFILES.filter(function (p) { return out.indexOf(p) >= 0; });
  };
  var cimDenied = function (ctx, el, cls) { if (ctx.pc.admin) return false; ctx.error(el, 'Access denied ', 'PermissionDenied: (' + cls + ':root/standardcimv2/' + cls + ') [' + el.who + '], CimException', 'Windows System Error 5,' + el.who); return true; };
  def('Get-NetFirewallProfile', 'fw', { pos: ['Name'], named: ['Profile', 'PolicyStore', 'All'], sw: [] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return fwNames(el, ctx, b).map(function (p) { return ctx.pc.fwObj(p); }); });
  def('Set-NetFirewallProfile', 'fw', { pos: ['Name'], named: ['Profile', 'Enabled', 'DefaultInboundAction', 'DefaultOutboundAction', 'PolicyStore'], sw: ['PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, list = input.filter(function (x) { return isObj(x) && x._t === FWP_T; }).map(function (x) { return x.p.Name; });
    if (!list.length) list = fwNames(el, ctx, b);
    if (b.Enabled === undefined) return [];
    var v = low(cell(b.Enabled)); if (!/^(true|false|notconfigured)$/.test(v)) ctx.stop(el, 'Cannot bind parameter \'Enabled\'. Cannot convert value "' + cell(b.Enabled) + '" to type "Microsoft.PowerShell.Cmdletization.GeneratedTypes.NetSecurity.GpoBoolean". Error: "Unable to match the identifier name ' + cell(b.Enabled) + ' to a valid enumerator name. Specify one of the following enumerator names and try again:\nFalse, True, NotConfigured"', 'InvalidArgument: (:) [Set-NetFirewallProfile], ParameterBindingException', 'CannotConvertArgumentNoMessage,Set-NetFirewallProfile');
    if (cimDenied(ctx, el, 'MSFT_NetFirewallProfile')) return [];
    list.forEach(function (p) { pc.fw[p] = v !== 'false'; });
    return b.PassThru ? list.map(function (p) { return pc.fwObj(p); }) : [];
  });
  PC.prototype.connProfiles = function () {
    var out = [], up = this.nic && this.net.cable && this.myIp(), dhcp = this.net.mode === 'dhcp', four = online(this) ? 'Internet' : 'LocalNetwork', cat = dhcp ? (this.dom ? 'DomainAuthenticated' : this.cat) : 'Public';
    var mk = function (name, alias, idx, c) { var o = obj(NCP_T, { Name: name, InterfaceAlias: alias, InterfaceIndex: idx, NetworkCategory: en(c, CATS[c]), IPv4Connectivity: en(four, four === 'Internet' ? 4 : 3), IPv6Connectivity: en('NoTraffic', 1) }); o.str = 'MSFT_NetConnectionProfile (InstanceID = "{' + idx + '}")'; return o; };
    if (up) out.push(mk(dhcp ? DOMAIN : 'Unidentified network', NICNAME, IFIDX, cat));
    if (this.wifi && this.wifi.on) out.push(mk(this.wifi.on, 'Wi-Fi', 15, 'Private'));
    return out;
  };
  def('Get-NetConnectionProfile', 'nc', { pos: ['Name'], named: ['InterfaceAlias', 'InterfaceIndex', 'NetworkCategory'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), list = ctx.pc.connProfiles();
    if (b.InterfaceAlias !== undefined) list = list.filter(function (o) { return names(b.InterfaceAlias).some(function (n) { return wildRe(n).test(o.p.InterfaceAlias); }); });
    if (b.NetworkCategory !== undefined) list = list.filter(function (o) { return low(o.p.NetworkCategory._e) === low(cell(b.NetworkCategory)); });
    if (!list.length && (b.InterfaceAlias !== undefined || b.Name !== undefined)) ctx.error(el, 'No MSFT_NetConnectionProfile objects found with property \'InterfaceAlias\' equal to \'' + cell(b.InterfaceAlias === undefined ? b.Name : b.InterfaceAlias) + '\'.  Verify the value of the property and retry.', 'ObjectNotFound: (' + cell(b.InterfaceAlias === undefined ? b.Name : b.InterfaceAlias) + ':String) [Get-NetConnectionProfile], CimJobException', 'CmdletizationQuery_NotFound_InterfaceAlias,Get-NetConnectionProfile');
    return list;
  });
  def('Set-NetConnectionProfile', 'nc', { pos: ['Name'], named: ['InterfaceAlias', 'InterfaceIndex', 'NetworkCategory', 'InputObject'], sw: ['PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, alias = input.length && isObj(input[0]) && input[0].p.InterfaceAlias ? input[0].p.InterfaceAlias : b.InterfaceAlias === undefined ? NICNAME : cell(b.InterfaceAlias);
    if (b.NetworkCategory === undefined) return [];
    var c = ['Public', 'Private', 'DomainAuthenticated'].filter(function (x) { return low(x) === low(cell(b.NetworkCategory)); })[0];
    if (!c) ctx.stop(el, 'Cannot bind parameter \'NetworkCategory\'. Cannot convert value "' + cell(b.NetworkCategory) + '" to type "Microsoft.PowerShell.Cmdletization.GeneratedTypes.NetConnectionProfile.NetworkCategory". Error: "Unable to match the identifier name ' + cell(b.NetworkCategory) + ' to a valid enumerator name. Specify one of the following enumerator names and try again:\nPublic, Private, DomainAuthenticated"', 'InvalidArgument: (:) [Set-NetConnectionProfile], ParameterBindingException', 'CannotConvertArgumentNoMessage,Set-NetConnectionProfile');
    if (c === 'DomainAuthenticated' || pc.dom && !/^wi-fi$/i.test(alias)) return ['(Windows sets a domain network’s category itself, once the PC has found its domain controller. The practice PC leaves it alone.)'];
    if (cimDenied(ctx, el, 'MSFT_NetConnectionProfile')) return [];
    if (low(alias) === low(NICNAME)) pc.cat = c;
    return [];
  });
  var RDGROUP = 'Remote Desktop', RDRULES = [['RemoteDesktop-UserMode-In-TCP', 'Remote Desktop - User Mode (TCP-In)', 'Inbound rule for the Remote Desktop service to allow RDP traffic. [TCP 3389]'],
    ['RemoteDesktop-UserMode-In-UDP', 'Remote Desktop - User Mode (UDP-In)', 'Inbound rule for the Remote Desktop service to allow RDP traffic. [UDP 3389]'], ['RemoteDesktop-Shadow-In-TCP', 'Remote Desktop - Shadow (TCP-In)', 'Inbound rule for the Remote Desktop service to allow shadowing of an existing Remote Desktop session. (TCP-In)']];
  PC.prototype.ruleObj = function (r) {
    var o = obj(FWR_T, { Name: r[0], DisplayName: r[1], Description: r[2], DisplayGroup: RDGROUP, Group: '@FirewallAPI.dll,-28752', Enabled: gpb(this.rdp.rules[RDRULES.indexOf(r)]), Profile: en('Any', 0), Platform: [], Direction: en('Inbound', 1), Action: en('Allow', 2), EdgeTraversalPolicy: en('Block', 0),
      LooseSourceMapping: false, LocalOnlyMapping: false, Owner: '', PrimaryStatus: en('OK', 1), Status: 'The rule was parsed successfully from the store. (65536)', EnforcementStatus: en('NotApplicable', 1), PolicyStoreSource: 'PersistentStore', PolicyStoreSourceType: en('Local', 1) });
    o.str = 'MSFT_NetFirewallRule (InstanceID = "' + r[0] + '")'; o.rule = r; return o;
  };
  var FWNOTE = '(The practice PC keeps only the Remote Desktop rules. A real PC has hundreds, in groups such as File and Printer Sharing.)';
  var ruleTargets = function (el, ctx, b, input) {
    var hits = input.filter(function (x) { return isObj(x) && x.rule; }).map(function (x) { return x.rule; }), asked = false, miss = null;
    [['DisplayGroup', function (r) { return RDGROUP; }], ['DisplayName', function (r) { return r[1]; }], ['Name', function (r) { return r[0]; }]].forEach(function (k) {
      if (b[k[0]] === undefined) return; asked = true;
      names(b[k[0]]).forEach(function (n) { var h = RDRULES.filter(function (r) { return wildRe(n).test(k[1](r)); }); if (!h.length) miss = miss || [k[0], n]; h.forEach(function (r) { if (hits.indexOf(r) < 0) hits.push(r); }); });
    });
    return { hits: asked || hits.length ? hits : RDRULES.slice(), miss: miss, all: !asked && !input.length };
  };
  def('Get-NetFirewallRule', 'fw', { pos: ['Name'], named: ['DisplayName', 'DisplayGroup', 'Enabled', 'Direction', 'PolicyStore'], sw: ['All'] }, function (el, ctx, input, piped) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, t = ruleTargets(el, ctx, b, []);
    if (t.miss && !t.hits.length) return [FWNOTE];
    var out = t.hits.map(function (r) { return pc.ruleObj(r); });
    if (b.Enabled !== undefined) out = out.filter(function (o) { return low(o.p.Enabled._e) === low(cell(b.Enabled)); });
    return out.concat(t.all && !piped ? [FWNOTE] : []);
  });
  var ruleSet = function (on) {
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, t = ruleTargets(el, ctx, b, input);
      if (t.miss && !t.hits.length) return [FWNOTE];
      if (t.all) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Name.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'MissingMandatoryParameter,' + el.who);
      if (cimDenied(ctx, el, 'MSFT_NetFirewallRule')) return [];
      t.hits.forEach(function (r) { pc.rdp.rules[RDRULES.indexOf(r)] = on; }); return b.PassThru ? t.hits.map(function (r) { return pc.ruleObj(r); }) : [];
    };
  };
  def('Enable-NetFirewallRule', 'fw', { pos: ['Name'], named: ['DisplayName', 'DisplayGroup', 'InputObject', 'PolicyStore'], sw: ['PassThru'] }, ruleSet(true));
  def('Disable-NetFirewallRule', 'fw', { pos: ['Name'], named: ['DisplayName', 'DisplayGroup', 'InputObject', 'PolicyStore'], sw: ['PassThru'] }, ruleSet(false));
  ['New-NetFirewallRule', 'Set-NetFirewallRule', 'Remove-NetFirewallRule'].forEach(function (n) { def(n, 'fw', {}, 'missing'); });

  /* ── BitLocker ── */
  var BLPW = '412357-090035-318769-664422-105633-562463-031020-701580', BLPWID = '{6E3C9A12-7B4D-4E8F-A2C1-0D9B8E7F6A54}', BLTPMID = '{8D1F2A6B-4C3E-4F7A-9B21-5E6D7C8A9B0F}';
  var BLV_T = 'Microsoft.BitLocker.Structures.BitLockerVolume', BDEHEAD = 'BitLocker Drive Encryption: Configuration Tool version 10.0.26100\nCopyright (C) 2013 Microsoft Corporation. All rights reserved.\n';
  var BLADMIN = '(BitLocker’s tools need an administrator’s Command Prompt or PowerShell, opened with Run as administrator. Without one, Windows refuses.)';
  PC.prototype.blObj = function () {
    var b = this.bl, on = !!b, o = obj(BLV_T, { ComputerName: HOST, MountPoint: 'C:', EncryptionMethod: on ? 'XtsAes128' : 'None', AutoUnlockEnabled: null, AutoUnlockKeyStored: false, MetadataVersion: on ? 2 : 0, VolumeStatus: on ? 'FullyEncrypted' : 'FullyDecrypted',
      ProtectionStatus: on && b.susp === 0 ? 'On' : 'Off', LockStatus: 'Unlocked', EncryptionPercentage: on ? 100 : 0, WipePercentage: 0, VolumeType: 'OperatingSystem', CapacityGB: 475.9999, KeyProtector: on ? ['Tpm', 'RecoveryPassword'] : [] });
    o.str = 'C:'; return o;
  };
  /* Get-BitLockerVolume's own table, two lines of headings and all, as Microsoft's example shows it. */
  TYPES[BLV_T] = { custom: function (objs) {
    var W = [15, 5, 10, 22, 10, 25, 10], row = function (v) { return v.map(function (x, j) { return j === 2 ? lpad(x, W[j]) : j < W.length ? pad(x, W[j]) : x; }).join(' ').replace(/\s+$/, ''); };
    return '\n' + [row(['VolumeType', 'Mount', 'CapacityGB', 'VolumeStatus', 'Encryption', 'KeyProtector', 'AutoUnlock', 'Protection']), row(['', 'Point', '', '', 'Percentage', '', 'Enabled', 'Status']),
      row(['----------', '-----', '----------', '------------', '----------', '------------', '----------', '----------'])].concat(objs.map(function (o) {
      var kp = cell(o.p.KeyProtector); if (kp.length > 25) kp = kp.slice(0, 22) + '...';
      return row([o.p.VolumeType, o.p.MountPoint, o.p.CapacityGB.toFixed(2), o.p.VolumeStatus, String(o.p.EncryptionPercentage), kp, cell(o.p.AutoUnlockEnabled), o.p.ProtectionStatus]);
    })).join('\n') + '\n\n';
  }, list: ['ComputerName', 'MountPoint', 'EncryptionMethod', 'AutoUnlockEnabled', 'AutoUnlockKeyStored', 'MetadataVersion', 'VolumeStatus', 'ProtectionStatus', 'LockStatus', 'EncryptionPercentage', 'WipePercentage', 'VolumeType', 'CapacityGB', 'KeyProtector'] };
  var mountOk = function (ctx, el, b) {
    var mp = b.MountPoint === undefined ? 'C:' : names(b.MountPoint)[0];
    if (/^c:?\\?$/i.test(mp)) return true;
    ctx.error(el, 'BitLocker volume ' + mp + ' was not found.', 'ObjectNotFound: (' + mp + ':String) [' + el.who + '], CimJobException', 'VolumeNotFound,' + el.who); return false;
  };
  var blSpec = { pos: ['MountPoint'], named: ['RebootCount'], sw: [] };
  def('Get-BitLockerVolume', 'bl', blSpec, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; if (!pc.admin) return [BLADMIN]; return mountOk(ctx, el, b) ? [pc.blObj()] : []; });
  def('Suspend-BitLocker', 'bl', blSpec, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; if (!pc.admin) return [BLADMIN]; if (!mountOk(ctx, el, b)) return [];
    if (!pc.bl) return ['(BitLocker is off on drive C, so there is nothing to suspend.)'];
    var n = b.RebootCount === undefined ? 1 : num(b.RebootCount); pc.bl.susp = n === 0 ? -1 : n; return [pc.blObj()];
  });
  def('Resume-BitLocker', 'bl', blSpec, function (el, ctx) { var b = bind(el, this.spec, ctx), pc = ctx.pc; if (!pc.admin) return [BLADMIN]; if (!mountOk(ctx, el, b)) return []; if (pc.bl) pc.bl.susp = 0; return [pc.blObj()]; });
  ['Enable-BitLocker', 'Disable-BitLocker', 'Add-BitLockerKeyProtector', 'Remove-BitLockerKeyProtector', 'Backup-BitLockerKeyProtector', 'BackupToAAD-BitLockerKeyProtector', 'Unlock-BitLocker', 'Lock-BitLocker'].forEach(function (n) { def(n, 'bl', {}, 'missing'); });
  /* manage-bde: -status, and -protectors -get. */
  PC.prototype.bdeStatus = function () {
    var on = !!this.bl, r = function (k, v) { return '    ' + pad(k + ':', 22) + v; };
    return BDEHEAD + '\nDisk volumes that can be protected with\nBitLocker Drive Encryption:\nVolume C: [Windows]\n[OS Volume]\n\n' + [r('Size', '476.00 GB'), r('BitLocker Version', on ? '2.0' : 'None'), r('Conversion Status', on ? 'Used Space Only Encrypted' : 'Fully Decrypted'),
      r('Percentage Encrypted', on ? '100.0%' : '0.0%'), r('Encryption Method', on ? 'XTS-AES 128' : 'None'), r('Protection Status', on && this.bl.susp === 0 ? 'Protection On' : 'Protection Off'), r('Lock Status', 'Unlocked'), r('Identification Field', on ? 'Unknown' : 'None'),
      on ? r('Key Protectors', '').replace(/\s+$/, '') + '\n        TPM\n        Numerical Password' : r('Key Protectors', 'None Found')].join('\n') + '\n';
  };
  PC.prototype.manageBde = function (args) {
    var a = args.map(function (x) { return low(x).replace(/^\//, '-'); }), op = a[0] || '';
    this.key('manage-bde');
    if (!op || op === '-?' || op === '-h' || op === '-help') return BDEHEAD + '\nmanage-bde[.exe] -parameter [arguments]\n\nDescription:\n    Configures BitLocker Drive Encryption on disk volumes.\n\n(The practice PC knows -status and -protectors -get. On a real PC, `manage-bde -?` lists every parameter.)';
    if (!this.admin) return BLADMIN;
    var drive = a.filter(function (x) { return /^[a-z]:$/.test(x); })[0];
    if (drive && drive !== 'c:') return this.fail(BDEHEAD + '\nERROR: An error occurred (code 0x80070057):\nThe parameter is incorrect.');
    if (op === '-status') return this.bdeStatus();
    if (op === '-protectors' && a[1] === '-get') {
      this.key('manage-bde -protectors');
      if (!this.bl) return '(BitLocker is off on drive C, so it has no key protectors to list.)';
      return BDEHEAD + '\nVolume C: [Windows]\nAll Key Protectors\n\n    TPM:\n      ID: ' + BLTPMID + '\n      PCR Validation Profile:\n        7, 11\n        (Uses Secure Boot for integrity validation)\n\n    Numerical Password:\n      ID: ' + BLPWID + '\n      Password:\n        ' + BLPW + '\n';
    }
    if (op === '-protectors' && (a[1] === '-disable' || a[1] === '-enable')) return '(The practice PC suspends and resumes BitLocker with PowerShell’s `Suspend-BitLocker` and `Resume-BitLocker`. On a real PC, `manage-bde -protectors ' + a[1] + ' C:` does the same.)';
    return '(The practice PC’s manage-bde knows -status and -protectors -get. On a real PC, `-on` turns BitLocker on, after asking where the recovery key should go.)';
  };

  /* ── a domain: office.example, run by DC01 ── */
  var DOMSID = 'S-1-5-21-2384710423-3906155823-1652339017', DOMDN = 'DC=office,DC=example';
  function adUsers() {
    var U = {}, mk = function (sam, name, given, sur, ou, rid, o) { U[low(sam)] = { sam: sam, name: name, given: given, sur: sur, dn: 'CN=' + name + ',' + ou + ',' + DOMDN, rid: rid, enabled: !(o && o.off), upn: given ? low(sam) + '@' + DOMAIN : null,
      guid: ['3f6a1c2e-8b4d-4e71-9a05-c2d81e6b7f34', 'b17e9d40-2c6a-4f83-8e1b-5a9d3c70e216', '6d2c8a19-f40e-4b5d-a7c3-918e2b6f0d45', 'e48b2f71-6a3d-4c09-b5e8-0f7a1d93c62b', '0a9f3e6c-1d27-48b4-9c6e-7b25f8d1a3e0', '9c51d7a8-3e0f-4a62-b8d4-e16c2a7f5b93'][rid % 6],
      locked: false, pw: o && o.pw || '', must: false, last: o && o.last ? dt(o.last) : null }; };
    mk('Administrator', 'Administrator', null, null, 'CN=Users', 500); mk('Guest', 'Guest', null, null, 'CN=Users', 501, { off: true }); mk('krbtgt', 'krbtgt', null, null, 'CN=Users', 502, { off: true });
    mk('itadmin', 'IT Admin', 'IT', 'Admin', 'OU=IT', 1103, { pw: 'Sp4rrow!Tide', last: TODAY + ' 09:12:44' }); mk('sam', 'Sam Taylor', 'Sam', 'Taylor', 'OU=Staff', 1104, { pw: 'Fern3Lantern', last: TODAY + ' 08:58:03' });
    mk('jo', 'Jo Patel', 'Jo', 'Patel', 'OU=Staff', 1105, { pw: 'Plum8Harbour', last: '05/12/2026 17:02:19' });
    return U;
  }
  var lock4740 = function (t) { return [t, 4740, 0, 'Microsoft-Windows-Security-Auditing', 'A user account was locked out.\n\nSubject:\n\tSecurity ID:\t\tS-1-5-18\n\tAccount Name:\t\tDC01$\n\tAccount Domain:\t\tOFFICE\n\tLogon ID:\t\t0x3E7\n\nAccount That Was Locked Out:\n\tSecurity ID:\t\t' + DOMSID + '-1105\n\tAccount Name:\t\tjo\n\nAdditional Information:\n\tCaller Computer Name:\tRECEPTION-PC']; };
  function dcLogs() { var L = {}; LOGS.forEach(function (n) { L[n] = []; }); L.Security = [lock4740(TODAY + ' 08:58:12'), lock4740('08/12/2026 08:57:40')]; return L; }
  var DOMWHERE = 'The request will be processed at a domain controller for domain ' + DOMAIN + '.\n\n';
  PC.prototype.netUserDom = function (rest) {
    var me = this, args = rest.filter(function (x) { return !/^\//.test(x); }), sw = rest.filter(function (x) { return /^\//.test(x) && !/^\/domain$/i.test(x); });
    this.key('net user /domain');
    if (!this.dom) return this.fail('The request will be processed at a domain controller for domain WORKGROUP.\n\nSystem error 1355 has occurred.\n\nThe specified domain either does not exist or could not be contacted.');
    var U = this.dom.users;
    if (!args.length) { var ns = keys(U).map(function (k) { return U[k].sam; }).sort(function (x, y) { return low(x) < low(y) ? -1 : 1; }), rows = [], i; for (i = 0; i < ns.length; i += 3) rows.push(ns.slice(i, i + 3).map(function (n, j) { return j < 2 && i + j < ns.length - 1 ? pad(n, 25) : n; }).join('').replace(/\s+$/, ''));
      return DOMWHERE + '\nUser accounts for \\\\DC01.' + DOMAIN + '\n\n' + new Array(80).join('-') + '\n' + rows.join('\n') + '\n' + DONE; }
    var u = U[low(args[0])];
    if (!u) return this.fail(DOMWHERE + 'The user name could not be found.\n\nMore help is available by typing NET HELPMSG 2221.');
    if (sw.length || args.length > 1) return '(The practice PC changes domain accounts with Active Directory’s own tools, on DC01. On a real network, `net user /domain` can change some things too, for someone allowed to.)';
    var r = function (k, v) { return (pad(k, 29) + (v === undefined || v === null ? '' : v)).replace(/\s+$/, ''); };
    return DOMWHERE + [r('User name', u.sam), r('Full Name', u.name), r('Comment'), r('User\'s comment'), r('Country/region code', '000 (System Default)'), r('Account active', u.locked ? 'Locked' : u.enabled ? 'Yes' : 'No'), r('Account expires', 'Never'), '',
      r('Password last set', '23/11/2026 09:02:37'), r('Password expires', '04/01/2027 09:02:37'), r('Password changeable', '24/11/2026 09:02:37'), r('Password required', 'Yes'), r('User may change password', 'Yes'), '',
      r('Workstations allowed', 'All'), r('Logon script'), r('User profile'), r('Home directory'), r('Last logon', u.last ? u.last._d : 'Never'), '', r('Logon hours allowed', 'All'), '', r('Local Group Memberships'), r('Global Group memberships', '*Domain Users'), DONE].join('\n');
  };
  /* dsregcmd /status: how the PC is joined, as Microsoft's own samples lay it out. */
  PC.prototype.dsregcmd = function (args) {
    var a = args.map(low), me = this, bar = '+' + new Array(71).join('-') + '+', head = function (t) { return bar + '\n| ' + pad(t, 69) + '|\n' + bar; }, r = function (k, v) { return lpad(k, 26) + ' : ' + v; };
    this.key('dsregcmd');
    if (a.indexOf('/status') < 0) return '(The practice PC knows `dsregcmd /status`, which shows how the PC is joined. A real PC’s `dsregcmd /?` lists the rest.)';
    var aad = this.entra, out = [head('Device State'), r('AzureAdJoined', aad ? 'YES' : 'NO'), r('EnterpriseJoined', 'NO'), r('DomainJoined', this.dom ? 'YES' : 'NO')];
    if (this.dom) out.push(r('DomainName', NETBIOS));
    out.push(bar);
    if (aad) out.push('', head('Device Details'), '', r('DeviceId', '7c2e9b14-5a3f-4d8e-b061-2f9d4c8a1e57'), r('TpmProtected', 'YES'), r('DeviceAuthStatus', 'SUCCESS'), bar, '', head('Tenant Details'), '', r('TenantName', 'Office Example Ltd'), r('TenantId', 'a4d1c6e2-3b8f-4f70-9e25-6c0b7d1f3a98'),
      r('MdmUrl', 'https://enrollment.manage.microsoft.com/enrollmentserver/discovery.svc'), bar);
    out.push('', head('User State'), '', r('NgcSet', 'NO'), r('WorkplaceJoined', 'NO'), r('WamDefaultSet', aad ? 'YES' : 'NO'), '', bar, '', head('SSO State'), '', r('AzureAdPrt', aad ? 'YES' : 'NO'), '', bar, '', '(The practice PC leaves out the diagnostic sections that come after these.)');
    return '\n' + out.join('\n');
  };
  /* gpresult /r in the domain: the policies come from DC01. */
  PC.prototype.gpresult4 = function (a) {
    var sc = a.indexOf('/scope') >= 0 ? a[a.indexOf('/scope') + 1] : null, who = low(this.who()), u = this.dom.users[who] || this.dom.users.sam, t = this.gpTime || '09/12/2026 at 08:58:10';
    var part = function (title, dn, applied, skipped) {
      return '\n\n\n' + title + '\n' + new Array(title.length + 2).join('-') + '\n    ' + dn + '\n    Last time Group Policy was applied: ' + t + '\n    Group Policy was applied from:      DC01.' + DOMAIN + '\n    Group Policy slow link threshold:   500 kbps\n    Domain Name:                        ' + NETBIOS + '\n    Domain Type:                        Windows 2008 or later\n\n    Applied Group Policy Objects\n    -----------------------------\n' + applied.map(function (g) { return '        ' + g; }).join('\n') +
        '\n\n    The following GPOs were not applied because they were filtered out\n    -------------------------------------------------------------------\n' + skipped.map(function (g) { return '        ' + g + '\n            Filtering:  Not Applied (Empty)'; }).join('\n\n');
    };
    var line = 'RSOP data for ' + NETBIOS + '\\' + who + ' on ' + HOST + ' : Logging Mode', out = '\nMicrosoft (R) Windows (R) Operating System Group Policy Result tool v2.0\n© Microsoft Corporation. All rights reserved.\n\nCreated on ' + TODAY + ' at ' + NOW + ':22\n\n\n' + line + '\n' + new Array(line.length + 1).join('-') +
      '\n\nOS Configuration:            Member Workstation\nOS Version:                  10.0.26200\nSite Name:                   Default-First-Site-Name\nRoaming Profile:             N/A\nLocal Profile:               C:\\Users\\' + this.who() + '\nConnected over a slow link?: No';
    if (sc !== 'user') { if (!this.admin) { if (sc === 'computer') return this.fail('ERROR: Access denied'); } else out += part('COMPUTER SETTINGS', 'CN=' + HOST + ',OU=PCs,' + DOMDN, ['Office PCs', 'Default Domain Policy'], ['Local Group Policy']); }
    if (sc !== 'computer') out += part('USER SETTINGS', u.dn, ['Office staff'], ['Default Domain Policy', 'Local Group Policy']);
    return out + '\n\n(The practice PC leaves out the list of security groups that each part ends with.' + (this.admin || sc === 'user' ? ')' : ' The computer’s part needs an administrator’s Command Prompt.)');
  };

  /* ── a PowerShell session on DC01: Enter-PSSession, the Active Directory cmdlets there, and exit ── */
  var RPROMPT = 'C:\\Users\\ITAdmin\\Documents';
  PC.prototype.remoteNow = function () { return this.shells[this.shells.length - 1].remote || ''; };
  PC.prototype.rprompt = function () { return '[' + this.remoteNow() + ']: PS ' + RPROMPT + '> '; };
  var RNOTE = '(The practice PC’s session on DC01 runs the Active Directory cmdlets, Get-WinEvent, hostname and whoami. In a real session, any command runs on the server.)';
  def('Enter-PSSession', 'c', { pos: ['ComputerName'], named: ['Credential', 'Port', 'Authentication', 'Session', 'Name', 'Id'], sw: ['UseSSL'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, n = b.ComputerName === undefined ? '' : cell(b.ComputerName);
    if (pc.remoteNow()) return ['(You’re already in a session on ' + pc.remoteNow() + '. `exit` comes back first.)'];
    if (!/^(dc01|dc01\.office\.example|192\.168\.1\.5)$/i.test(n) || !pc.dom) return ['(The practice PC can open a session only to DC01, the domain controller, in the lessons where the office has a domain.)'];
    if (!pc.admin) ctx.stop(el, 'Connecting to remote server ' + n + ' failed with the following error message : Access is denied. For more information, see the about_Remote_Troubleshooting Help topic.', 'InvalidArgument: (' + n + ':String) [Enter-PSSession], PSRemotingTransportException', 'CreateRemoteRunspaceFailed');
    pc.key('Enter-PSSession'); pc.shells.push({ sh: 'ps', remote: 'DC01', cwd: pc.cwd.slice(), scope: new Scope() }); return [];
  });
  def('Exit-PSSession', 'c', {}, function (el, ctx) { if (ctx.pc.remoteNow()) ctx.pc.psExit(); return []; });
  var ADU_T = 'Microsoft.ActiveDirectory.Management.ADUser', ADA_T = 'Microsoft.ActiveDirectory.Management.ADAccount', ADPROPS = ['LockedOut', 'LastLogonDate', 'PasswordLastSet', 'BadLogonCount'];
  var sorted = function (p) { var o = {}; keys(p).sort(function (x, y) { return low(x) < low(y) ? -1 : low(x) > low(y) ? 1 : 0; }).forEach(function (k) { o[k] = p[k]; }); return o; };
  var adExtra = function (u, k) { return { lockedout: u.locked, lastlogondate: u.last, passwordlastset: dt('23/11/2026 09:02:37'), badlogoncount: u.locked ? 10 : 0 }[low(k)]; };
  var adUserObj = function (u, props) {
    var p = { DistinguishedName: u.dn, Enabled: u.enabled, GivenName: u.given, Name: u.name, ObjectClass: 'user', ObjectGUID: u.guid, SamAccountName: u.sam, SID: DOMSID + '-' + u.rid, Surname: u.sur, UserPrincipalName: u.upn };
    (props || []).forEach(function (k) { var nm = ADPROPS.filter(function (x) { return low(x) === low(k); })[0]; if (nm) p[nm] = adExtra(u, nm); });
    var o = obj(ADU_T, sorted(p)); o.str = u.dn; o.ad = u; return o;
  };
  var adAcctObj = function (u) { var o = obj(ADA_T, sorted({ AccountExpirationDate: null, DistinguishedName: u.dn, Enabled: u.enabled, LastLogonDate: u.last, LockedOut: u.locked, Name: u.name, ObjectClass: 'user', ObjectGUID: u.guid, PasswordExpired: false, PasswordNeverExpires: false, SamAccountName: u.sam, SID: DOMSID + '-' + u.rid, UserPrincipalName: u.upn })); o.str = u.dn; o.ad = u; return o; };
  /* The account an -Identity names (SamAccountName or distinguished name), or the ones handed down the pipeline. */
  var adWho = function (el, ctx, b, input) {
    var U = ctx.pc.dom.users, out = input.filter(function (x) { return isObj(x) && x.ad; }).map(function (x) { return x.ad; });
    if (b.Identity !== undefined) flat(b.Identity).forEach(function (v) {
      if (isObj(v) && v.ad) { out.push(v.ad); return; }
      var n = cell(v), u = U[low(n)] || keys(U).map(function (k) { return U[k]; }).filter(function (x) { return low(x.dn) === low(n); })[0];
      if (!u) ctx.stop(el, 'Cannot find an object with identity: \'' + n + '\' under: \'' + DOMDN + '\'.', 'ObjectNotFound: (' + n + ':ADUser) [' + el.who + '], ADIdentityNotFoundException', 'ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException,Microsoft.ActiveDirectory.Management.Commands.' + el.who.replace(/-/g, ''));
      out.push(u);
    });
    return out;
  };
  var RCMD = {}, rdef = function (name, spec, run) { RCMD[low(name)] = { name: name, spec: spec, run: run }; };
  rdef('Get-ADUser', { pos: ['Identity'], named: ['Filter', 'Properties', 'SearchBase', 'Server', 'LDAPFilter'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), U = ctx.pc.dom.users, props = b.Properties === undefined ? [] : names(b.Properties), star = props.indexOf('*') >= 0, list;
    if (star) props = ADPROPS;
    if (b.Identity !== undefined || input.length) list = adWho(el, ctx, b, input);
    else if (b.Filter !== undefined && cell(b.Filter).trim() === '*') list = keys(U).map(function (k) { return U[k]; });
    else return ['(The practice PC’s Get-ADUser takes an account’s name, such as `Get-ADUser Jo`, or `-Filter *` for every account.)'];
    return list.map(function (u) { return adUserObj(u, props); }).concat(star ? ['(A real `-Properties *` lists well over a hundred properties. The practice PC adds a few.)'] : []);
  });
  rdef('Search-ADAccount', { named: ['SearchBase', 'Server'], sw: ['LockedOut', 'AccountDisabled', 'UsersOnly', 'PasswordExpired', 'AccountExpired', 'AccountInactive', 'ComputersOnly'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), U = ctx.pc.dom.users, list = keys(U).map(function (k) { return U[k]; });
    if (b.LockedOut) return list.filter(function (u) { return u.locked; }).map(adAcctObj);
    if (b.AccountDisabled) return list.filter(function (u) { return !u.enabled; }).map(adAcctObj);
    if (b.PasswordExpired || b.AccountExpired || b.AccountInactive) return [];
    return ['(The practice PC’s Search-ADAccount takes -LockedOut or -AccountDisabled.)'];
  });
  rdef('Unlock-ADAccount', { pos: ['Identity'], named: ['Server'], sw: ['PassThru'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx); adWho(el, ctx, b, input).forEach(function (u) { u.locked = false; }); return []; });
  rdef('Set-ADUser', { pos: ['Identity'], named: ['ChangePasswordAtLogon', 'Description', 'Server'], sw: ['PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), who = adWho(el, ctx, b, input);
    if (b.ChangePasswordAtLogon === undefined) return ['(The practice PC’s Set-ADUser changes only -ChangePasswordAtLogon.)'];
    who.forEach(function (u) { u.must = truthy(b.ChangePasswordAtLogon); }); return [];
  });
  rdef('ConvertTo-SecureString', { pos: ['String'], named: ['Key'], sw: ['AsPlainText', 'Force'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), o = obj('System.Security.SecureString', { Length: cell(b.String).length }); o.str = 'System.Security.SecureString'; o.secret = cell(b.String); return [o]; });
  /* Set-ADAccountPassword asks for the password twice, and shows a star for each letter typed. Without -Reset it asks for the old one first. */
  rdef('Set-ADAccountPassword', { pos: ['Identity'], named: ['NewPassword', 'OldPassword', 'Server'], sw: ['Reset', 'PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, who = adWho(el, ctx, b, input)[0];
    if (!who) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Identity.', 'InvalidArgument: (:) [Set-ADAccountPassword], ParameterBindingException', 'MissingMandatoryParameter,Microsoft.ActiveDirectory.Management.Commands.SetADAccountPassword');
    if (b.NewPassword !== undefined) { if (!isObj(b.NewPassword) || b.NewPassword.secret === undefined) ctx.stop(el, 'Cannot bind parameter \'NewPassword\'. Cannot convert the "' + cell(b.NewPassword) + '" value of type "' + typeName(b.NewPassword) + '" to type "System.Security.SecureString".', 'InvalidArgument: (:) [Set-ADAccountPassword], ParameterBindingException', 'CannotConvertArgumentNoMessage,Microsoft.ActiveDirectory.Management.Commands.SetADAccountPassword'); who.pw = b.NewPassword.secret; return []; }
    var old = null, first = null, at = el.at, end = el.end;
    var fail = function (msg) { var t = psErrText(ctx, at, end, 'Set-ADAccountPassword', msg, 'NotSpecified: (' + who.sam + ':ADAccount) [Set-ADAccountPassword], ADPasswordException', 'ActiveDirectoryServer:86,Microsoft.ActiveDirectory.Management.Commands.SetADAccountPassword'); pc.err = t; return '\n' + t; };
    var hidden = function (f) { f.hide = true; f.stars = true; return f; };
    var ask = function () { pc.pending = hidden(function (p) { first = p; pc.pending = hidden(function (p2) { if (p2 !== first) return '\n' + ask(); if (old !== null && old !== who.pw) return fail('The specified network password is not correct.'); who.pw = p2; return ''; }); return '\nRepeat Password:'; }); return 'Please enter the desired password for \'' + who.dn + '\'\nPassword:'; };
    ctx.ask = true;
    if (b.Reset) return [ask()];
    pc.pending = hidden(function (p) { old = p; return '\n' + ask(); });
    return ['Please enter the current password for \'' + who.dn + '\'\nPassword:'];
  });
  /* A command typed in the session on DC01: its own cmdlets, the ones that only shape what comes back, Get-WinEvent (DC01's logs), hostname and whoami. */
  function remoteCmd(el, ctx, input, piped) {
    var pc = ctx.pc, raw = el.name, l = low(raw), name = low(ALIAS[l] || raw), r = RCMD[name]; input = input || [];
    if (r) { el.who = r.name; pc.key(r.name); return r.run(el, ctx, input, piped) || []; }
    if (name === 'get-winevent') { var c = CMDLETS[name], keep = pc.logs; el.who = c.name; pc.key(c.name); pc.logs = pc.dom.logs; try { return c.run(el, ctx, input, piped) || []; } finally { pc.logs = keep; } }
    if (l === 'exit' || /^(select-object|where-object|sort-object|format-table|format-list|foreach-object|measure-object|write-host|write-output|exit-pssession|clear-host|get-help|enter-pssession)$/.test(name)) return null;
    if (/^hostname(\.exe)?$/.test(l)) return ['DC01'];
    if (/^whoami(\.exe)?$/.test(l)) return [low(NETBIOS) + '\\itadmin'];
    return [RNOTE];
  }

  /* ── Wi-Fi: a second adapter, and its saved profiles (netsh wlan) ── */
  var WIFIDESC = 'Intel(R) Wi-Fi 6E AX211 160MHz', WIFIMAC = '8C-17-59-3D-A2-6E', WIFIIP = '192.168.1.37';
  PC.prototype.wifiBlock = function (all) {
    var w = this.wifi; if (!w) return '';
    var L = ['', '', 'Wireless LAN adapter Wi-Fi:', ''];
    if (!w.on) { L.push(dotted('Media State', 'Media disconnected'), dotted('Connection-specific DNS Suffix')); if (all) L.push(dotted('Description', WIFIDESC), dotted('Physical Address', WIFIMAC), dotted('DHCP Enabled', 'Yes'), dotted('Autoconfiguration Enabled', 'Yes')); return L.join('\n'); }
    L.push(dotted('Connection-specific DNS Suffix', SUFFIX));
    if (all) L.push(dotted('Description', WIFIDESC), dotted('Physical Address', WIFIMAC), dotted('DHCP Enabled', 'Yes'), dotted('Autoconfiguration Enabled', 'Yes'));
    L.push(dotted('Link-local IPv6 Address', 'fe80::3c2a:91d4:7b0e:5f12%15' + (all ? '(Preferred) ' : '')).replace(/ $/, ''), dotted('IPv4 Address', WIFIIP + (all ? '(Preferred) ' : '')).replace(/ $/, ''), dotted('Subnet Mask', '255.255.255.0'));
    if (all) L.push(dotted('Lease Obtained', this.net.leased), dotted('Lease Expires', this.net.leased.replace(/^(\d\d)/, function (d) { return ('0' + (+d + 1)).slice(-2); })));
    L.push(dotted('Default Gateway', '192.168.1.1'));
    if (all) L.push(dotted('DHCP Server', '192.168.1.1'), dotted('DNS Servers', this.dnsServer()), dotted('NetBIOS over Tcpip', 'Enabled'));
    return L.join('\n');
  };
  PC.prototype.wifiNic = function () {
    if (!this.wifi) return [];
    return [obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_NetAdapter', { Name: 'Wi-Fi', InterfaceDescription: WIFIDESC, ifIndex: 15, Status: this.wifi.on ? 'Up' : 'Disconnected', MacAddress: WIFIMAC, LinkSpeed: this.wifi.on ? '1.2 Gbps' : '0 bps', MediaConnectionState: this.wifi.on ? 'Connected' : 'Disconnected', AdminStatus: 'Up' })];
  };
  PC.prototype.wifiCfg = function () {
    if (!this.wifi || !this.wifi.on) return [];
    var p = { InterfaceAlias: 'Wi-Fi', InterfaceIndex: 15, InterfaceDescription: WIFIDESC, Profile: this.wifi.on, IPv4Address: WIFIIP, IPv6DefaultGateway: '', IPv4DefaultGateway: '192.168.1.1', DNSServer: this.dnsServer() };
    p.lines = [['InterfaceAlias', 'InterfaceAlias'], ['InterfaceIndex', 'InterfaceIndex'], ['InterfaceDescription', 'InterfaceDescription'], ['NetProfile.Name', 'Profile'], ['IPv4Address', 'IPv4Address'], ['IPv6DefaultGateway', 'IPv6DefaultGateway'], ['IPv4DefaultGateway', 'IPv4DefaultGateway'], ['DNSServer', 'DNSServer']];
    var o = obj('NetIPConfiguration', p); o.str = 'NetIPConfiguration'; return [o];
  };
  PC.prototype.netsh = function (args) {
    var a = args.map(low), kv = {}, plain = [];
    args.forEach(function (x) { var m = /^([a-z]+)=(.*)$/i.exec(x); if (m) kv[low(m[1])] = m[2]; else plain.push(low(x)); });
    if (a[0] !== 'wlan') return MISSING;
    this.key('netsh wlan');
    var w = this.wifi, NONE = 'There is no wireless interface on the system.';
    var name = kv.name !== undefined ? kv.name : args.filter(function (x) { return !/=/.test(x); })[3];
    if (plain[1] === 'show' && /^interfaces?$/.test(plain[2] || '')) {
      if (!w) return NONE;
      var r = function (k, v) { return '    ' + pad(k, 23) + ': ' + v; };
      var L = [r('Name', 'Wi-Fi'), r('Description', WIFIDESC), r('GUID', '5b3e8f2a-9c41-4d7e-a610-2f8c0e7d4b19'), r('Physical address', low(WIFIMAC).replace(/-/g, ':')), r('State', w.on ? 'connected' : 'disconnected')];
      if (w.on) L.push(r('SSID', w.on), r('Band', '5 GHz'), r('Channel', '36'), r('Network type', 'Infrastructure'), r('Radio type', '802.11ax'), r('Authentication', 'WPA2-Personal'), r('Cipher', 'CCMP'), r('Connection mode', 'Auto Connect'), r('Receive rate (Mbps)', '1201'), r('Transmit rate (Mbps)', '1201'), r('Signal', '88%'), r('Profile', w.on));
      return '\nThere is 1 interface on the system:\n\n' + L.join('\n') + '\n\n' + r('Hosted network status', 'Not available') + '\n\n(The practice PC leaves out a few lines that a real PC shows, such as the access point’s BSSID.)';
    }
    if (plain[1] === 'show' && plain[2] === 'profiles' && !name) {
      if (!w) return NONE;
      return '\nProfiles on interface Wi-Fi:\n\nGroup policy profiles (read only)\n---------------------------------\n    <None>\n\nUser profiles\n-------------\n' + w.profiles.map(function (p) { return '    All User Profile     : ' + p; }).join('\n') + '\n';
    }
    if (plain[1] === 'show' && /^profiles?$/.test(plain[2] || '')) { if (!w) return NONE; if (w.profiles.map(low).indexOf(low(name)) < 0) return this.fail('Profile "' + name + '" is not found on the system.'); return '(The practice PC doesn’t show a profile’s settings. On a real PC this lists them: the network’s name, how it connects, and its security.)'; }
    if (plain[1] === 'delete' && plain[2] === 'profile') {
      if (!w) return NONE;
      if (!name) return this.fail('One or more parameters for the command are not correct or missing.');
      var hit = w.profiles.filter(function (p) { return low(p) === low(name); })[0];
      if (!hit) return this.fail('Profile "' + name + '" is not found on any interface.');
      w.profiles = w.profiles.filter(function (p) { return p !== hit; }); if (w.on === hit) w.on = null;
      return 'Profile "' + hit + '" is deleted from interface "Wi-Fi".';
    }
    if (plain[1] === 'connect') {
      if (!w) return NONE;
      var c = w.profiles.filter(function (p) { return low(p) === low(name || ''); })[0];
      if (!c) return this.fail('There is no profile "' + (name || '') + '" assigned to the specified interface.');
      w.on = c; return 'Connection request was completed successfully.';
    }
    return '(The practice PC’s netsh wlan knows show interfaces, show profiles, connect and delete profile. A real PC’s `netsh wlan ?` lists the rest.)';
  };

  /* Command Prompt's Level 4 programs. */
  var L4CMD = { 'manage-bde': 'manageBde', dsregcmd: 'dsregcmd', netsh: 'netsh' }, l4cmd = function (c) { c = c.replace(/\.exe$/, ''); return Object.prototype.hasOwnProperty.call(L4CMD, c) ? L4CMD[c] : null; };
  GUI.quickassist = 'Quick Assist'; GUI['wf.msc'] = 'Windows Defender Firewall with Advanced Security'; GUI['firewall.cpl'] = 'Windows Defender Firewall'; GUI['windowsdefender:'] = 'Windows Security';
  NATIVE = new RegExp(NATIVE.source.replace('|fsmgmt\\.msc)', '|fsmgmt\\.msc|manage-bde|dsregcmd|quickassist|wf\\.msc|firewall\\.cpl)'), 'i');
  MODS.mp = ['Function', 'Defender', '1.0']; MODS.fw = ['Function', 'NetSecurity', '2.0.0.0']; MODS.nc = ['Function', 'NetConnection', '1.0.0.0']; MODS.bl = ['Function', 'BitLocker', '1.0.0.0'];
  SYN['Get-MpComputerStatus'] = 'Gets the status of antimalware software on the computer.'; SYN['Update-MpSignature'] = 'Updates the antimalware definitions on a computer.'; SYN['Start-MpScan'] = 'Starts a scan on a computer.';
  SYN['Get-MpThreatDetection'] = 'Gets active and past malware threats that Windows Defender detected.'; SYN['Get-MpThreat'] = 'Gets the history of threats detected on the computer.'; SYN['Remove-MpThreat'] = 'Removes active threats from a computer.';
  SYN['Get-NetFirewallProfile'] = 'Displays settings that apply to the per-profile configurations of the Windows Firewall with Advanced Security.'; SYN['Get-BitLockerVolume'] = 'Gets information about volumes that BitLocker can protect.';
  SYN['Suspend-BitLocker'] = 'Suspends Bitlocker encryption for the specified volume.'; SYN['Resume-BitLocker'] = 'Restores encryption on a volume.'; SYN['Enter-PSSession'] = 'Starts an interactive session with a remote computer.';
  var PSMAN4 = {
    'Get-MpComputerStatus': 'Get-MpComputerStatus: Microsoft Defender’s state: whether it’s on, and how old its signatures are', 'Update-MpSignature': 'Update-MpSignature: fetch Defender’s latest signatures',
    'Start-MpScan': 'Start-MpScan -ScanType QuickScan: a scan of the places malware usually hides\n-ScanType FullScan  every file on the PC', 'Get-MpThreatDetection': 'Get-MpThreatDetection: what Defender has found, and whether it dealt with it',
    'Get-MpThreat': 'Get-MpThreat: each threat Defender knows of, its name, and whether it’s still active', 'Remove-MpThreat': 'Remove-MpThreat: deal with the active threats now',
    'Disable-ComputerRestore': 'Disable-ComputerRestore -Drive "C:\\": switch System Restore off, deleting the restore points. Needs an administrator', 'Enable-ComputerRestore': 'Enable-ComputerRestore -Drive "C:\\": switch System Restore back on. Needs an administrator',
    'Disable-NetAdapter': 'Disable-NetAdapter -Name Ethernet: take the PC off the network. Needs an administrator', 'Get-NetFirewallProfile': 'Get-NetFirewallProfile: the firewall’s three profiles, Domain, Private and Public\n| Format-Table Name, Enabled  whether each is on',
    'Set-NetFirewallProfile': 'Set-NetFirewallProfile -Profile Private -Enabled True: turn the firewall on for a profile. Needs an administrator', 'Get-NetConnectionProfile': 'Get-NetConnectionProfile: each network, and whether Windows treats it as Public, Private or a domain’s',
    'Set-NetConnectionProfile': 'Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private: change a network’s category. Needs an administrator', 'Get-NetFirewallRule': 'Get-NetFirewallRule -DisplayGroup "Remote Desktop": the firewall’s rules in a group',
    'Enable-NetFirewallRule': 'Enable-NetFirewallRule -DisplayGroup "Remote Desktop": switch a group of rules on. Needs an administrator', 'Disable-NetFirewallRule': 'Disable-NetFirewallRule: switch rules off',
    'Get-BitLockerVolume': 'Get-BitLockerVolume: whether BitLocker protects each drive. Needs an administrator', 'Suspend-BitLocker': 'Suspend-BitLocker -MountPoint "C:" -RebootCount 1: pause BitLocker until the next restart, for a firmware update',
    'Resume-BitLocker': 'Resume-BitLocker -MountPoint "C:": turn BitLocker’s protection back on', 'manage-bde': 'manage-bde -status C:: BitLocker’s state for drive C. Needs an administrator', 'manage-bde -protectors': 'manage-bde -protectors -get C:: the key protectors, with the recovery key’s ID and password',
    dsregcmd: 'dsregcmd /status: whether the PC is joined to a domain or to Microsoft Entra ID', 'net user /domain': 'net user Jo /domain: a domain account, as the domain controller sees it',
    'Enter-PSSession': 'Enter-PSSession DC01: run commands on another PC, here the domain controller. `exit` comes back', 'Get-ADUser': 'Get-ADUser Jo -Properties LockedOut: a domain account, and whether it’s locked out',
    'Search-ADAccount': 'Search-ADAccount -LockedOut: every account that’s locked out', 'Unlock-ADAccount': 'Unlock-ADAccount -Identity Jo: unlock a domain account', 'Set-ADAccountPassword': 'Set-ADAccountPassword -Identity Jo -Reset: set a new password, typed twice',
    'Set-ADUser': 'Set-ADUser -Identity Jo -ChangePasswordAtLogon $true: make them choose a new password when they sign in', 'netsh wlan': 'netsh wlan show profiles: the Wi-Fi networks this PC remembers\nnetsh wlan show interfaces  the Wi-Fi adapter, and what it’s joined\nnetsh wlan delete profile name="X"  forget one'
  };
  keys(PSMAN4).forEach(function (k) { PSMAN[k] = PSMAN4[k]; });
  /* What Level 4 adds to where the PC ends up, and what's said when it isn't where it should be. */
  var shape4 = function (sim) {
    var m = sim.mp, ad = null;
    if (sim.dom) { ad = {}; keys(sim.dom.users).forEach(function (k) { var u = sim.dom.users[k]; ad[k] = { n: u.given || u.sam, locked: u.locked, pw: u.pw, must: u.must }; }); }
    return { mp: { ups: m.ups, qn: m.qn, fn: m.fn, act: m.threats.filter(function (t) { return t.active; }).map(function (t) { return t.name; }) }, rp: sim.rp, fw: { Domain: sim.fw.Domain, Private: sim.fw.Private, Public: sim.fw.Public }, cat: sim.cat,
      procs: sim.procs.filter(function (p) { return p.n !== THREAT.exe; }).map(function (p) { return { n: p.n, pid: p.pid, hung: p.hung }; }),     // the trojan's program is judged as Defender's threat, below
      rdp: sim.rdp.rules.slice(), bl: sim.bl ? sim.bl.susp : null, ad: ad, wifi: sim.wifi ? sim.wifi.profiles.slice() : null, remote: sim.remoteNow() };
  };
  var differ4 = function (got, want, start) {
    var k, i;
    /* Defender */
    var gone = function (x, y) { return x.filter(function (t) { return y.indexOf(t) < 0; }); };
    if (gone(got.mp.act, want.mp.act).length) return 'Defender’s threat ' + gone(got.mp.act, want.mp.act)[0] + ' is still active. A full scan, `Start-MpScan -ScanType FullScan`, deals with it.';
    if (gone(want.mp.act, got.mp.act).length) return 'Defender has already dealt with the threat, and this stage is only for finding out: what it is, where it is, and whether it ran.';
    if (want.rp !== got.rp) return want.rp ? 'System Restore is still off. `Enable-ComputerRestore -Drive "C:\\"` turns it back on, so that the next restore point is a clean one.' : 'System Restore is still on for drive C. `Disable-ComputerRestore -Drive "C:\\"` turns it off, and deletes the restore points the malware could be hiding in.';
    if (want.mp.ups > start.mp.ups && got.mp.ups <= start.mp.ups) return 'Defender’s signatures haven’t been updated. `Update-MpSignature` fetches the latest' + (got.nic === false ? ', once the PC is back on the network.' : '.');
    if (want.mp.qn > start.mp.qn && got.mp.qn <= start.mp.qn && got.mp.fn <= start.mp.fn) return 'Defender hasn’t scanned yet. `Start-MpScan -ScanType QuickScan` runs a quick scan.';
    if (want.mp.fn > start.mp.fn && got.mp.fn <= start.mp.fn) return 'There’s been no full scan yet. `Start-MpScan -ScanType FullScan` checks every file.';
    /* the firewall, the network's category and Remote Desktop's rules */
    for (i = 0; i < PROFILES.length; i++) { k = PROFILES[i]; if (got.fw[k] !== want.fw[k]) return want.fw[k] ? 'The firewall is still off for the ' + k + ' profile. `Set-NetFirewallProfile -Profile ' + k + ' -Enabled True` turns it back on.' : 'The firewall was turned off for the ' + k + ' profile, and it should stay on.'; }
    if (got.cat !== want.cat) return want.cat === 'Private' ? 'Windows still treats the office network as ' + got.cat + '. `Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private` makes it Private.' : 'The office network’s category should be ' + want.cat + ', and it’s ' + got.cat + '.';
    for (i = 0; i < RDRULES.length; i++) if (got.rdp[i] !== want.rdp[i]) return want.rdp[i] ? 'The firewall rule ' + RDRULES[i][1] + ' is still off. `Enable-NetFirewallRule -DisplayGroup "Remote Desktop"` switches the whole group on.' : 'The firewall rule ' + RDRULES[i][1] + ' was switched on, and this step didn’t ask for that.';
    /* BitLocker */
    if (got.bl !== want.bl) return want.bl > 0 && got.bl === 0 ? 'BitLocker isn’t suspended, so a firmware update would bring up the recovery screen. `Suspend-BitLocker -MountPoint "C:" -RebootCount 1` suspends it until the next restart.' : want.bl > 0 && got.bl === -1 ? 'BitLocker is suspended until someone resumes it. `-RebootCount 1` lets it resume by itself after one restart.' : want.bl === 0 && got.bl !== 0 ? 'BitLocker is still suspended, so drive C isn’t protected. `Resume-BitLocker -MountPoint "C:"` turns protection back on.' : 'BitLocker isn’t in the state asked for.';
    /* the domain's accounts */
    if (want.ad && got.ad) for (k in want.ad) {
      var w = want.ad[k], g = got.ad[k], s = start.ad && start.ad[k] || { pw: '', must: false };
      if (g.locked && !w.locked) return w.n + '’s domain account is still locked out. On DC01, `Unlock-ADAccount -Identity ' + w.n + '` unlocks it.';
      if (g.pw !== w.pw) return w.pw !== s.pw && g.pw === s.pw ? w.n + '’s password hasn’t been reset yet. On DC01, `Set-ADAccountPassword -Identity ' + w.n + ' -Reset` asks for the new one.' : w.pw === s.pw ? w.n + '’s password was reset, and ' + w.n + ' still knows the old one: unlocking was all that was needed.' : w.n + '’s new password isn’t the one asked for.';
      if (g.must !== w.must) return w.must ? w.n + ' should have to choose a new password at the next sign-in: `Set-ADUser -Identity ' + w.n + ' -ChangePasswordAtLogon $true`.' : w.n + ' shouldn’t be made to change their password.';
    }
    /* Wi-Fi profiles */
    if (want.wifi && got.wifi) {
      for (i = 0; i < got.wifi.length; i++) if (want.wifi.indexOf(got.wifi[i]) < 0) return 'The PC still remembers the Wi-Fi network ' + got.wifi[i] + '. `netsh wlan delete profile name="' + got.wifi[i] + '"` makes it forget.';
      for (i = 0; i < want.wifi.length; i++) if (got.wifi.indexOf(want.wifi[i]) < 0) return 'The profile for ' + want.wifi[i] + ' has been deleted, and the PC should still remember it.';
    }
    /* where the window ends: on OFFICE-PC14, or in the session on DC01 */
    if (got.remote !== want.remote) return got.remote ? 'You’re still in the session on DC01 at the end. `exit` comes back to OFFICE-PC14.' : 'The rest is done on DC01: `Enter-PSSession DC01` opens a session there.';
    return '';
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
      if ((m = /^@gpo\s+(\w+)$/.exec(line))) { this.setGpo(m[1]); continue; }
      if (line === '@overnight') { this.overnight(); continue; }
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
      if (line.charAt(0) === '@' && this.dir4(line)) continue;
      if (line.charAt(0) === '@') throw new Error('setup: unknown direction ' + line);
      this.err = null; if (this.lang6) { this.shells = [{ sh: 'ps', scope: new Scope() }]; this.admin = false; } this.exec(line); this.pending = null; this.admin = true;      // the PowerShell course's set-ups are in PowerShell, and Sam's own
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
    HOST = 'OFFICE-PC14';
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
    if (sim.script6) return sim.runScript6(String(code || ''));
    sim.more6 = function () { return i + 1 < lines.length ? lines[++i] : null; };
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
        hidden = !!sim.pending.hide; var stars = !!sim.pending.stars;      // stars: a password shown as * (Level 4's Set-ADAccountPassword)
        out = sim.exec(line);
        screen[screen.length - 1].t += (hidden ? (stars ? new Array(line.length + 1).join('*') : '') : line) + (out ? (/^\n/.test(out) || hidden ? '' : '\n') + out : '');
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

  /* ════════════ Many PCs, and the desk itself (Level 5) ════════════
     PowerShell grown into a language for real jobs: functions with parameters, `try` and `catch`, objects of your own, CSV files in and out,
     splatting, and Invoke-Command on the office's other PCs (@fleet: RECEPTION-PC, OFFICE-PC15, and OFFICE-PC16, which is switched off),
     each a practice PC of its own. winget, with a catalogue of a few programs whose versions stand still. Crashes: stop-code events,
     Win32_ReliabilityRecords, the disk's own health, and the memory test, booked with bcdedit. New accounts and groups on DC01.
     A new PC straight from the box (@newpc), renamed and joined to the domain. Everything starts as it already was, so Levels 1 to 4
     see nothing new. */

  /* ── the language ── */
  /* An error as `catch` sees it in $_: its message is what was shown, without the command's name or the lines that say where. */
  var ERR_T = 'System.Management.Automation.ErrorRecord', errRec = function (e) {
    var head = String(e.text).split(/\n(?:At (?:line:|[A-Za-z]:\\)|    \+ )/)[0].replace(/\n/g, ' '), msg = e.msg !== undefined ? e.msg : head.replace(/^(?:[A-Za-z]:)?[\w.\\-]+ : /, ''), o;
    o = obj(ERR_T, { Exception: obj('System.Exception', { Message: msg }), FullyQualifiedErrorId: ((/FullyQualifiedErrorId : (.*)/.exec(e.text) || [])[1] || '').trim() });
    var at = /^At (?:line|(.+)):(\d+) char:(\d+)\n\+ (.*)/m.exec(e.text), pos = /^At [^\n]*\n\+[^\n]*\n\+ *~+/m.exec(e.text);
    if (at) o.p.InvocationInfo = obj('System.Management.Automation.InvocationInfo', { ScriptLineNumber: +at[2], OffsetInLine: +at[3], ScriptName: at[1] || '', Line: at[4], PositionMessage: pos ? pos[0] : '' });
    o.str = msg; o.err = e.text; return o;
  };
  TYPES[ERR_T] = { custom: function (list) { return list.map(function (o) { return o.err + '\n'; }).join('\n'); } };
  function runStmt5(s, ctx) {
    var pc = ctx.pc, v, j, keep, list;
    if (s.k === 'param') return;
    if (s.k === 'function') { ctx.scope.set('function:' + low(s.name), { k: 'sb', body: s.sb.body, src: s.sb.src, full: s.sb.full, name: s.name, params: s.params, file: ctx.file, above: s.whole.slice(0, s.at) }); return; }
    if (s.k === 'part6') return runBody(s.body, ctx);
    if (s.k === 'class' || s.k === 'enum') return define9(s, ctx);
    if (s.k === 'using') return using9(s, ctx); if (s.k === 'grab9') { s.got = ctx.scope.vars; return; }
    if (s.k === 'stat9') return static9(s, ctx);
    if (s.k === 'return' && ctx.method9) { ctx.ret9 = s.val ? value9(s.val, ctx) : null; throw new Ret(); }
    if (s.k === 'return') { if (s.val) runPipe(s.val, ctx).forEach(function (x) { ctx.items.push(x); }); throw new Ret(); }
    if (s.k === 'break') throw new Brk();
    if (s.k === 'continue') throw new Cnt();
    if (s.k === 'throw') {
      if (!s.val && ctx.caught) { ctx.caught.thrown = true; throw ctx.caught; }
      v = s.val ? str(one(runPipe(s.val, ctx))) : 'ScriptHalted';
      var e5 = new PsErr(psErrText(ctx, s.at, s.end, '', v, 'OperationStopped: (' + v + ':String) [], RuntimeException', v)); e5.thrown = true; e5.msg = v; throw e5;
    }
    if (s.k === 'try') {
      keep = [ctx.cur, ctx.caught]; ctx.tries++;
      try {
        try { runBody(s.body, ctx); ctx.tries--; } catch (e) {
          ctx.tries--;
          if (!(e instanceof PsErr) || !s.catches.length) throw e;
          (e.out || []).forEach(function (x) { ctx.items.push(x); });
          ctx.cur = errRec(e); keep6(pc, e.text); ctx.caught = e; e.out = null; runBody(s.catches[0], ctx);
        }
      } finally { ctx.cur = keep[0]; ctx.caught = keep[1]; if (s.fin) runBody(s.fin, ctx); }
      return;
    }
    if (s.k === 'while' || s.k === 'do' || s.k === 'for') {
      if (s.init) runStmt(s.init, ctx);
      for (j = 0; ; j++) {
        if (j > 5000) throw new PsErr('(This loop has gone round 5,000 times, so the practice PC stopped it. On a real PC, Ctrl+C stops a loop that never ends.)');
        if (s.k !== 'do' && s.cond && !truthy(one(runPipe(s.cond, ctx)))) return;
        if (!round5(s.body, ctx)) return;
        if (s.iter) runStmt(s.iter, ctx);
        if (s.k === 'do' && truthy(one(runPipe(s.cond, ctx))) === s.until) return;
      }
    }
    if (s.k === 'switch') {
      keep = ctx.cur; ctx.empty9 = false;
      if (s.file) list = runCmd({ k: 'cmd', name: 'Get-Content', at: s.at, end: s.at + 6, args: [{ v: s.file }] }, ctx, [], true) || []; else { v = value9(s.val, ctx); list = v === null && !ctx.empty9 ? [null] : flat(v); }
      try {
        list.forEach(function (x) {
          var hit = false; ctx.cur = x;
          try {
            s.arms.forEach(function (a) {
              var ok5, c5; if (a.cond.k === 'sb') ok5 = truthy(one(each(a.cond, ctx, x))); else { c5 = ev(a.cond, ctx); ok5 = s.how === 'exact' ? c5 === null || x === null ? c5 === x : order(x, c5, s.cs) === 0 : compare(s.how === 'regex' ? 'match' : 'like', x, c5, s.cs); if (ok5 && s.how === 'regex') matches6(cell(x), cell(c5), s.cs, ctx); }
              if (ok5) { hit = true; runBody(a.body, ctx); }
            });
            if (!hit && s.els) runBody(s.els, ctx);
          } catch (e) { if (!(e instanceof Cnt)) throw e; }      // `continue` goes on to the next value, not the next time round a loop outside
        });
      } catch (e) { if (!(e instanceof Brk)) throw e; } finally { ctx.cur = keep; }
      return;
    }
    if (s.k === 'many9') {
      var all9 = value9(s.val, ctx), last9 = s.to.length - 1; all9 = Array.isArray(all9) ? all9 : [all9];
      s.to.forEach(function (t, j) {
        var x = j < last9 ? all9[j] : all9.length > last9 + 1 ? all9.slice(last9) : all9[j], val = [{ k: 'expr', e: { k: 'val', v: x === undefined ? null : x } }];
        runStmt(t.e.k === 'var' ? { k: 'set', v: t.e.v.replace(/^(script|global|local):/i, ''), op: '', t: t.t, val: val, at: s.at, far: /^(script|global):/i.exec(t.e.v) } : { k: 'put', to: t.e, op: '', val: val, at: s.at, end: s.end }, ctx);
      }); return;
    }
    if (s.k === 'put') {
      v = s.val.length === 1 && s.val[0].k === 'expr' && !s.val.redirect ? ev(s.val[0].e, ctx) : one(hold(ctx, function () { return runPipe(s.val, ctx); }));
      var o = ev(s.to.o, ctx), nm = s.to.k === 'mem' ? s.to.nx ? cell(ev(s.to.nx, ctx)) : s.to.name : null, ix = s.to.k === 'idx' ? ev(s.to.i, ctx) : null;
      if (s.op) v = sum5(s.op, ev(s.to, ctx), v, ctx);
      if (o && o._hash) { nm = nm || cell(ix); o[low(nm)] = v; if (o._names) o._names[low(nm)] = nm; return; }
      if (Array.isArray(o) && ix !== null) { var at6 = num(ix) < 0 ? o.length + num(ix) : num(ix); if (!(at6 in o)) throw exprErr(ctx, 'Index was outside the bounds of the array.', 'OperationStopped: (:) [], IndexOutOfRangeException', 'System.IndexOutOfRangeException'); o[at6] = v; return; }
      if (o && o.cls9 && nm && find9(o.cls9, nm)) return set9(o, find9(o.cls9, nm), v, ctx);
      if (isObj(o) && nm && prop(o, nm) !== undefined) { o.p[propName(o, nm)] = v; return; }
      throw new PsErr(psErrText(ctx, s.at, s.end, '', 'The property \'' + (nm || cell(ix)) + '\' cannot be found on this object. Verify that the property exists and can be set.', 'InvalidOperation: (:) [], RuntimeException', 'PropertyAssignmentException'));
    }
    throw new Error('ps: cannot run ' + s.k);
  }
  /* += and the rest: a list grows, text is joined, numbers add up, and nothing plus something is the something. */
  function sum5(op, a, b, ctx) {
    if (op === '+') { if (Array.isArray(a)) ctx.pc.work9 += 2e-6 + 3.2e-8 * a.length; if (Array.isArray(a)) return a.concat(b === null || b === undefined ? [] : b); if (a === null || a === undefined) return b; if (isObj(a)) throw new PsErr('Method invocation failed because [' + a._t + '] does not contain a method named \'op_Addition\'.\nAt line:1 char:1\n+ ' + ctx.src.split('\n')[0] + '\n+ ~\n    + CategoryInfo          : InvalidOperation: (op_Addition:String) [], RuntimeException\n    + FullyQualifiedErrorId : MethodNotFound'); }
    return ev({ k: 'bin', op: op, l: { k: 'val', v: a === undefined ? null : a }, r: { k: 'val', v: b } }, ctx);
  }
  var commas = function (x, d) { return x.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, function (m, g, at, all) { return all.indexOf('.') >= 0 && at > all.indexOf('.') ? '' : ','; }); };
  function text5(op, a, b) {
    if (op === 'join') return flat(a).map(cell).join(str(b));
    if (op === 'split') return split6(a, flat(b));
    if (op === 'replace') { var r = flat(b), f = function (x) { return cell(x).replace(re6(cell(r[0]), 'gi', 'replace'), r.length > 1 ? into6(cell(r[1])) : ''); }; return Array.isArray(a) ? a.map(f) : f(a); }
    var vals = flat(b);
    return cell(a).replace(/\{(\d+)(?:,(-?\d+))?(?::([^}]*))?\}/g, function (m, i, w, f) {
      var v = vals[+i], t = cell(v), d;
      if (f && v && v._d !== undefined) t = dateText(v, f);
      else if (f && typeof v === 'number' && (d = /^([ndxpc])(\d*)$/i.exec(f))) { var c = low(d[1]), k = d[2] === '' ? null : +d[2]; t = c === 'n' ? commas(v, k === null ? 2 : k) : c === 'p' ? commas(v * 100, k === null ? 2 : k) + '%' : c === 'c' ? '£' + commas(v, k === null ? 2 : k) : c === 'd' ? String(Math.round(v)) : Math.round(v).toString(16); if (c === 'x' && d[1] === 'X') t = t.toUpperCase(); if ((c === 'x' || c === 'd') && k) while (t.length < k) t = '0' + t; }
      else if (f && typeof v === 'number' && /[0#]/.test(f)) t = shape6(v, f);
      if (w) t = +w < 0 ? pad(t, -w) : lpad(t, +w);
      return t;
    });
  }
  TYPES['System.Collections.DictionaryEntry'] = { table: [['Name', 30, '', 'Name'], ['Value', null, '', function (o) { return cell(o.p.Value); }]] };
  /* [PSCustomObject]@{ ... }: an object with the properties in the order they were written. */
  function custom5(v) { if (!v || !v._hash) return v; var p = {}; keys(v).forEach(function (k) { if (k !== '_hash') p[v._names ? v._names[k] || k : k] = v[k]; }); return obj(PSCO, p); }

  /* ── dates ── */
  var DAYS5 = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], two = function (n) { return (n < 10 ? '0' : '') + n; };
  var js5 = function (d) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)/.exec(d._d), r = new Date(Date.UTC(2000, +m[2] - 1, +m[1], +m[4], +m[5], +m[6])); r.setUTCFullYear(+m[3], +m[2] - 1, +m[1]); return r; };      // the year goes in by itself: Date.UTC takes 1 to mean 1901
  var of5 = function (j) { return dt(two(j.getUTCDate()) + '/' + two(j.getUTCMonth() + 1) + '/' + j.getUTCFullYear() + ' ' + two(j.getUTCHours()) + ':' + two(j.getUTCMinutes()) + ':' + two(j.getUTCSeconds())); };
  function dateText(d, f) {
    var j = js5(d), M = j.getUTCMonth(), H = j.getUTCHours();
    if (f.length === 1) f = { d: 'dd/MM/yyyy', D: 'dd MMMM yyyy', t: 'HH:mm', T: 'HH:mm:ss', s: 'yyyy-MM-ddTHH:mm:ss', g: 'dd/MM/yyyy HH:mm', G: 'dd/MM/yyyy HH:mm:ss' }[f] || f;
    return f.replace(/yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|tt/g, function (t) {
      return { yyyy: j.getUTCFullYear(), yy: two(j.getUTCFullYear() % 100), MMMM: LONGMONTH[M], MMM: LONGMONTH[M].slice(0, 3), MM: two(M + 1), M: M + 1, dddd: DAYS5[j.getUTCDay()], ddd: DAYS5[j.getUTCDay()].slice(0, 3), dd: two(j.getUTCDate()), d: j.getUTCDate(), HH: two(H), H: H, hh: two(H % 12 || 12), h: H % 12 || 12, mm: two(j.getUTCMinutes()), m: j.getUTCMinutes(), ss: two(j.getUTCSeconds()), s: j.getUTCSeconds(), tt: H < 12 ? 'AM' : 'PM' }[t];
    });
  }
  function dateMethod5(v, m, args) {
    var s = { adddays: 86400, addhours: 3600, addminutes: 60 }[m]; if (s) return of5(new Date(js5(v).getTime() + num(args[0]) * s * 1000));
    if (m === 'addmonths') { var j = js5(v); j.setUTCMonth(j.getUTCMonth() + num(args[0])); return of5(j); }
    if (m === 'tostring') return args.length ? dateText(v, cell(args[0])) : v._d;
    if (m === 'toshortdatestring') return dateText(v, 'd');
    return undefined;
  }
  function dateProp5(d, k) { var j = js5(d); return { year: j.getUTCFullYear(), month: j.getUTCMonth() + 1, day: j.getUTCDate(), hour: j.getUTCHours(), minute: j.getUTCMinutes(), second: j.getUTCSeconds(), millisecond: 0, dayofyear: Math.round((Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate()) - Date.UTC(j.getUTCFullYear(), 0, 1)) / 864e5) + 1, dayofweek: en(DAYS5[j.getUTCDay()], j.getUTCDay()), date: dt(d._d.slice(0, 10) + ' 00:00:00') }[k]; }
  /* Text as a date: 2026-12-25, 25 December 2026, or numbers with slashes. A cast reads those the American way round, month first,
     whatever the PC's settings; a cmdlet's own -Date or -Start (home) reads them as the PC does, day first. */
  var MON5 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function date5(v, home) {
    if (v && v._d !== undefined) return v;
    var t = cell(v).trim(), m, d, mo, y, T = '(?:[T ]+(\\d{1,2}):(\\d\\d)(?::(\\d\\d))?)?$', p2 = function (n) { return ('0' + +n).slice(-2); };
    if ((m = new RegExp('^(\\d{4})-(\\d{1,2})-(\\d{1,2})' + T).exec(t))) { y = m[1]; mo = m[2]; d = m[3]; }
    else if ((m = new RegExp('^(\\d{1,2})/(\\d{1,2})/(\\d{4})' + T).exec(t))) { d = home ? m[1] : m[2]; mo = home ? m[2] : m[1]; y = m[3]; }
    else if ((m = new RegExp('^(\\d{1,2})[ -]([A-Za-z]{3,9})[ -](\\d{4})' + T).exec(t)) || (m = new RegExp('^([A-Za-z]{3,9}) (\\d{1,2}),? (\\d{4})' + T).exec(t))) { d = /^\d/.test(m[1]) ? m[1] : m[2]; mo = MON5.indexOf((/^\d/.test(m[1]) ? m[2] : m[1]).slice(0, 3).toLowerCase()) + 1; y = m[3]; }
    if (!m || !(+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= new Date(Date.UTC(+y, +mo, 0)).getUTCDate())) return null;
    return dt(p2(d) + '/' + p2(mo) + '/' + y + ' ' + p2(m[4] || 0) + ':' + (m[5] || '00') + ':' + (m[6] || '00'));
  }
  def('Get-Date', 'u', { pos: ['Date'], named: ['Format', 'UFormat', 'Year', 'Month', 'Day'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), d = b.Date !== undefined ? date5(b.Date, true) : dt(TODAY + ' ' + NOW + ':22');
    if (!d) ctx.stop(el, 'Cannot bind parameter \'Date\'. Cannot convert value "' + cell(b.Date) + '" to type "System.DateTime". Error: "String was not recognized as a valid DateTime."', 'InvalidArgument: (:) [Get-Date], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Get-Date'));
    if (b.UFormat !== undefined) return ['(The practice PC’s Get-Date takes -Format, such as `Get-Date -Format yyyy-MM-dd`.)'];
    return [b.Format !== undefined ? dateText(d, cell(b.Format)) : d];
  });

  /* ── commands: what's settled before one runs, functions, and scripts with parameters ── */
  /* Fills in @splatting, a name held in a variable (& $name), and -ErrorAction. */
  function ready5(el, ctx) {
    var a = el.args, sp = false, out = [], j, v;
    if (el.ne) {
      v = ev(el.ne, ctx);
      if (v && v.k === 'sb') { var fake = { k: 'cmd', name: v.name || 'x', args: el.args, at: el.at, end: el.end }; fake.ran = callFn(v, fake, ctx, null); return fake; }
      el = { k: 'cmd', name: v && /(Cmdlet|Function|Alias|Application|ExternalScript)Info$/.test(v._t || '') ? cell(prop(v, 'Name')) : cell(v), args: a, at: el.at, end: el.end, op: el.op };
    }
    for (j = 0; j < a.length; j++) {
      if (a[j].splat === undefined) { v = a[j].v && a[j].v.k === 'var' ? ctx.scope.get(a[j].v.v) : null; if (v && v.k === 'sb') { sp = true; out.push({ p: a[j].p, v: v, colon: a[j].colon }); } else out.push(a[j]); continue; }
      sp = true; v = ctx.scope.get(a[j].splat);
      if (v && v._hash) keys(v).forEach(function (k) { if (k !== '_hash') out.push({ p: v._names ? v._names[k] || k : k, v: { k: 'val', v: v[k] }, colon: true }); });
      else flat(v).forEach(function (x) { out.push({ v: { k: 'val', v: x } }); });
    }
    if (sp) el = { k: 'cmd', name: el.name, args: out, at: el.at, end: el.end, op: el.op };
    for (j = 0, el.ea = ''; j < el.args.length; j++) if (el.args[j].p !== undefined && /^(ea|erroract\w*)$/i.test(el.args[j].p)) { v = el.args[j].colon ? el.args[j].v : el.args[j + 1] && el.args[j + 1].v; if (v) el.ea = low(cell(ev(v, ctx))); }
    return el;
  }
  /* A function's or script's parameters, filled from what was typed: by name, then in order, then from its defaults. */
  function fill5(el, ctx, c, params, name, strict, piped) {
    var l6 = ctx.pc.lang6, given = {}, got = {}, extra = [], loose = [], j, order_ = params.filter(function (p) { return p.t !== 'switch'; }), at = 0, k;
    var bad = function (msg, cat, fq, a) { var e = new PsErr(psErrText(ctx, a && a.a0 !== undefined ? a.a0 : el.at, a && a.a0 !== undefined ? a.a1 : el.end, name, msg, cat, fq + ',' + name)); throw e; };
    var fit = function (p, v, a) {
      if (p.many && !l6) return flat(v);
      if (p.many) return flat(v).map(function (x) { return fit(one6(p), x, a); });
      if (/^(int|int32|long|double|decimal)$/.test(p.t || '')) { var n = num(v); if (isNaN(n)) bad('Cannot process argument transformation on parameter \'' + p.v + '\'. Cannot convert value "' + cell(v) + '" to type "System.' + (p.t === 'double' ? 'Double' : 'Int32') + '". Error: "Input string was not in a correct format."', 'InvalidData: (:) [' + name + '], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError', a); v = /^int/.test(p.t) ? Math.round(n) : n; if (!l6) return v; }
      if (p.t === 'string') v = str(v); if (p.t === 'bool') v = truthy(v); if (p.t === 'datetime') v = date5(v);
      if (l6 && p.t && cls9(p.t, ctx)) try { v = cast6(v, p.t, ctx); } catch (e9) { if (!e9.raw9) throw e9; bad('Cannot process argument transformation on parameter \'' + p.v + '\'. ' + e9.raw9, 'InvalidData: (:) [' + name + '], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError', a); }
      if (p.set && !p.set.some(function (x) { return low(x) === low(cell(v)); })) bad('Cannot validate argument on parameter \'' + p.v + '\'. The argument "' + cell(v) + '" does not belong to the set "' + p.set.join(',') + '" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [' + name + '], ParameterBindingValidationException', 'ParameterArgumentValidationError', l6 ? a : null);
      if (l6) rules6(p, v, c, function (why, empty) { bad(why, 'InvalidData: (:) [' + name + '], ParameterBindingValidationException', empty ? 'ParameterArgumentValidationErrorEmptyStringNotAllowed' : 'ParameterArgumentValidationError', a); });
      return v;
    };
    for (j = 0; j < el.args.length; j++) {
      var a = el.args[j];
      if (a.p === undefined) { extra.push({ x: ev(a.v, ctx), a: a }); continue; }
      var hit = params.filter(function (p) { return low(p.v) === low(a.p) || p.alias && p.alias.some(function (n) { return low(n) === low(a.p); }); }); if (!hit.length) hit = params.filter(function (p) { return low(p.v).indexOf(low(a.p)) === 0; });
      if (l6 && strict && !hit.length && common6(a, el.args[j + 1], c, ctx)) { if (!a.colon && !/^(vb|verb\w*|db|debug|wi|wh\w*|cf|conf\w*)$/i.test(a.p)) j++; continue; }
      if (/^(ea|erroract\w*|verbose)$/i.test(a.p) && !hit.length && !(l6 && /^verb/i.test(a.p))) { if (!a.colon && !/^verb/i.test(a.p)) j++; continue; }
      if (!hit.length) { if (strict) bad('A parameter cannot be found that matches parameter name \'' + a.p + '\'.', 'InvalidArgument: (:) [' + name + '], ParameterBindingException', 'NamedParameterNotFound'); loose.push('-' + a.p); continue; }      // a plain function lets it by, into $args
      if (hit[0].t === 'switch') { got[low(hit[0].v)] = a.colon ? truthy(ev(a.v, ctx)) : true; continue; }
      if (a.colon) { got[low(hit[0].v)] = fit(hit[0], ev(a.v, ctx)); continue; }
      var nx = el.args[j + 1]; if (!nx || nx.p !== undefined) bad('Missing an argument for parameter \'' + hit[0].v + '\'. Specify a parameter of type \'System.' + (/^int/.test(hit[0].t || '') ? 'Int32' : hit[0].t === 'string' ? 'String' : 'Object') + '\' and try again.', 'InvalidArgument: (:) [' + name + '], ParameterBindingException', 'MissingArgument');
      got[low(hit[0].v)] = fit(hit[0], ev(nx.v, ctx), nx); j++;
    }
    if (l6) order_ = order_.filter(function (p) { return !piped || !p.pipe || extra.length >= order_.length; });      // what comes down the pipe leaves the order to the rest
    while (extra.length) { while (at < order_.length && got[low(order_[at].v)] !== undefined) at++; if (at >= order_.length) break; var e0 = extra.shift(); got[low(order_[at].v)] = fit(order_[at], e0.x, e0.a); }
    if (extra.length && strict) bad('A positional parameter cannot be found that accepts argument \'' + cell(extra[0].x) + '\'.', 'InvalidArgument: (:) [' + name + '], ParameterBindingException', 'PositionalParameterNotFound');
    c.scope.set('args', loose.concat(extra.map(function (x) { return x.x; })));
    keys(got).forEach(function (x) { given[x] = got[x]; });
    if (l6) { var bp = hashOf(); params.forEach(function (p) { if (given[low(p.v)] !== undefined) setKey6(bp, p.v, given[low(p.v)]); }); c.scope.set('psboundparameters', bp); }
    var asks = l6 ? params.filter(function (p) { return p.must && got[low(p.v)] === undefined && !(piped && (p.pipe || p.byProp)); }) : [];
    if (asks.length) asks6(ctx, name, asks, function (p, v) { got[low(p.v)] = given[low(p.v)] = fit(p, v); });
    params.forEach(function (p) {
      k = low(p.v);
      if (got[k] === undefined) {
        if (p.must && !(l6 && piped && (p.pipe || p.byProp))) throw new PsErr('(PowerShell would ask for ' + p.v + ' here, because ' + name + ' marks it as Mandatory. On the practice PC, give it on the line: `' + name + ' -' + p.v + ' ...`.)');
        got[k] = p.def ? fit(l6 ? { v: p.v, t: p.t, many: p.many } : p, ev(p.def, c)) : p.t === 'switch' || p.t === 'bool' ? false : /^(int|int32|long|double|decimal)$/.test(p.t || '') ? 0 : p.t === 'string' ? '' : p.many ? [] : null;
      }
      c.scope.set(p.v, got[k]);
    });
    return { given: given, fit: fit };
  }
  /* Runs a function's or script's body in its own context, and hands back what it output. */
  function call5(el, ctx, c, body, params, name, input) {      // something that goes on calling itself is stopped, as PowerShell stops it: after 150, or sooner where the browser has less room
    var pc = ctx.pc; pc.deep5 = (pc.deep5 || 0) + 1;
    try { if (pc.deep5 > 150) throw tooDeep(ctx); return inside5(el, ctx, c, body, params, name, input); } catch (e) { throw !(e instanceof PsErr) && /call stack|too much recursion/i.test(e && e.message) ? tooDeep(ctx) : e; } finally { pc.deep5--; }
  }
  function tooDeep(ctx) { var e = exprErr(ctx, 'The script failed due to call depth overflow.', 'InvalidOperation: (0:Int32) [], ParentContainsErrorRecordException', 'CallDepthOverflow'); e.thrown = true; return e; }
  function inside5(el, ctx, c, body, params, name, input) {
    if (ctx.pc.lang6) return call6(el, ctx, c, body, params, name, input);
    var out = []; c.items = out;
    if (params) fill5(el, ctx, c, params, name, params.some(function (p) { return p.adv; }) || (body[0] && body[0].adv)); else if (el.args) { c.scope.set('args', el.args.map(function (a) { return a.p !== undefined ? '-' + a.p : ev(a.v, ctx); })); }
    try { hold(c, function () { runBody(body, c); }); } catch (e) { if (!(e instanceof Ret)) { if (e instanceof PsErr) { e.out = out.concat(e.out || []); c.errs.forEach(function (x) { ctx.errs.push(x); }); } throw e; } }
    c.errs.forEach(function (x) { ctx.errs.push(x); }); if (c.ask) ctx.ask = true;
    return out;
  }
  function callFn(fn, el, ctx, input) {
    ctx.pc.work9 += 2e-5; var c = new Ctx(ctx.pc, new Scope(fn.mod6 ? fn.mod6.scope : ctx.scope), fn.full || ctx.src, fn.file || null), first = fn.body[0]; c.tries = ctx.tries; c.using = ctx.using; c.cur = ctx.cur; c.in6 = ctx.in6;
    if (input) c.scope.set('input', input);
    return call5(el, ctx, c, fn.body, fn.params || (first && first.k === 'param' ? first.params : null), fn.name || 'x', input);
  }

  /* ── CSV files ── Export-Csv puts quotes round every value, and Windows PowerShell 5.1 adds a #TYPE line unless -NoTypeInformation is given. */
  var csvLine = function (o, ks, d) { return ks.map(function (k) { var v = o.p[k]; return v === null || v === undefined ? '' : '"' + (Array.isArray(v) ? 'System.Object[]' : cell(v)).replace(/"/g, '""') + '"'; }).join(d); };
  var csvText = function (list, d, bare) { var o = list[0], ks = keys(o.p); return (bare ? '' : '#TYPE ' + o._t + '\n') + ks.map(function (k) { return '"' + k + '"'; }).join(d) + '\n' + list.map(function (x) { return csvLine(x, ks, d); }).join('\n') + '\n'; };
  var csvRead = function (text, d) {
    var rows = [], row = [], cur = '', q = false, i, c, any = false;
    var end = function () { row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '' || any) rows.push(row); row = []; any = false; };
    text = text.replace(/\r/g, '').replace(/^#TYPE.*\n/, '');
    for (i = 0; i < text.length; i++) { c = text.charAt(i); if (q) { if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') { q = true; any = true; } else if (c === d) { row.push(cur); cur = ''; } else if (c === '\n') end(); else cur += c; }
    if (cur !== '' || row.length) end();
    if (!rows.length) return [];
    return rows.slice(1).map(function (r) { var p = {}; rows[0].forEach(function (h, j) { p[h.trim()] = r[j] === undefined ? null : r[j]; }); return obj(PSCO, p); });
  };
  var isRows = function (list) { return list.filter(isObj); };
  def('Import-Csv', 'u', { pos: ['Path', 'Delimiter'], named: ['LiteralPath', 'Header', 'Encoding'], sw: ['UseCulture'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, path = cell(b.Path !== undefined ? b.Path : b.LiteralPath !== undefined ? b.LiteralPath : input[0] || ''), parts = pc.psParts(path), f = parts && pc.node(parts);
    if (!f || f.d) ctx.stop(el, 'Could not find file \'' + (parts ? pc.here(parts) : path) + '\'.', 'OpenError: (:) [Import-Csv], FileNotFoundException', 'FileOpenFailure,Microsoft.PowerShell.Commands.ImportCsvCommand');
    if (b.Header !== undefined) return ['(The practice PC’s Import-Csv reads the names from the file’s first line.)'];
    return f.text === null ? [] : csvRead(f.text, b.Delimiter === undefined ? ',' : cell(b.Delimiter).charAt(0));
  });
  def('Export-Csv', 'u', { pos: ['Path', 'Delimiter'], named: ['LiteralPath', 'Encoding', 'InputObject'], sw: ['NoTypeInformation', 'Append', 'Force', 'NoClobber', 'UseCulture'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, path = b.Path !== undefined ? cell(b.Path) : b.LiteralPath !== undefined ? cell(b.LiteralPath) : null, rows = isRows(input);
    if (path === null) ctx.stop(el, 'You must specify either the -Path or -LiteralPath parameters, but not both.', 'InvalidData: (:) [Export-Csv], ParameterBindingValidationException', 'CannotSpecifyPathAndLiteralPath,Microsoft.PowerShell.Commands.ExportCsvCommand');
    if (!rows.length) { if (!input.length) return []; rows = input.map(function (x) { return obj('System.String', { Length: cell(x).length }); }); }      // text has only one property, its Length
    var parts = pc.psParts(path), dir = parts && pc.node(parts.slice(0, -1)), old = parts && pc.node(parts), d = b.Delimiter === undefined ? ',' : cell(b.Delimiter).charAt(0), where = parts ? pc.here(parts) : path;
    if (!parts || !dir || !dir.d) ctx.stop(el, 'Could not find a part of the path \'' + where + '\'.', 'OpenError: (:) [Export-Csv], DirectoryNotFoundException', 'FileOpenFailure,Microsoft.PowerShell.Commands.ExportCsvCommand');
    if (pc.guarded(parts) || pc.locked(parts)) ctx.stop(el, 'Access to the path \'' + where + '\' is denied.', 'OpenError: (:) [Export-Csv], UnauthorizedAccessException', 'FileOpenFailure,Microsoft.PowerShell.Commands.ExportCsvCommand');
    if (b.Append && old && old.text) { var ks = keys((csvRead(old.text, d)[0] || rows[0]).p); pc.writeFile(where, rows.map(function (x) { var y = obj(x._t, {}); ks.forEach(function (k) { y.p[k] = prop(x, k); }); return csvLine(y, ks, d); }).join('\n') + '\n', true); return []; }
    pc.writeFile(where, csvText(rows, d, b.NoTypeInformation), false); return [];
  });
  def('ConvertTo-Csv', 'u', { pos: ['InputObject', 'Delimiter'], named: [], sw: ['NoTypeInformation', 'UseCulture'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), rows = isRows(input.concat(b.InputObject === undefined ? [] : flat(b.InputObject))); return rows.length ? csvText(rows, b.Delimiter === undefined ? ',' : cell(b.Delimiter), b.NoTypeInformation).replace(/\n$/, '').split('\n') : []; });
  def('Out-Null', 'c', { named: ['InputObject'] }, function () { return []; });
  def('Write-Warning', 'u', { pos: ['Message'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return [{ _host: 'WARNING: ' + str(b.Message) }]; });

  /* ── Group-Object ── */
  var GRP_T = 'Microsoft.PowerShell.Commands.GroupInfo', GRPN_T = 'Microsoft.PowerShell.Commands.GroupInfoNoElement';
  TYPES[GRP_T] = { table: [['Count', 5, 'R', 'Count'], ['Name', 25, '', 'Name'], ['Group', 50, '', function (o) { return cell(o.p.Group); }]], list: ['Name', 'Count', 'Group', 'Values'] };
  TYPES[GRPN_T] = { table: [['Count', 5, 'R', 'Count'], ['Name', 25, '', 'Name']], list: ['Name', 'Count', 'Values'] };
  def('Group-Object', 'u', { pos: ['Property'], named: ['InputObject'], sw: ['NoElement', 'AsHashTable', 'AsString', 'CaseSensitive'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), props = b.Property === undefined ? [null] : propList(b.Property, ctx, input[0]), seen = {}, out = [];
    input.forEach(function (o) {
      var vals = props.map(function (p) { return p === null ? o : typeof p === 'object' ? p.get(o) : prop(o, p); }).map(function (v) { return v === undefined ? null : v; }), k = vals.map(function (v) { return low(cell(v)); }).join('\u0001');
      if (!Object.prototype.hasOwnProperty.call(seen, k)) { seen[k] = { vals: vals, list: [] }; out.push(seen[k]); }
      seen[k].list.push(o);
    });
    return out.map(function (g) { var nm = g.vals.map(cell).join(', '), p = b.NoElement ? { Values: g.vals, Count: g.list.length, Name: nm } : { Values: g.vals, Count: g.list.length, Group: g.list, Name: nm }; return obj(b.NoElement ? GRPN_T : GRP_T, p); });
  });

  /* ── the office's other PCs ── each is a practice PC of its own, in the same domain. WinRM is on: the office's Group Policy sees to it. */
  var FLEET = [['RECEPTION-PC', '192.168.1.31'], ['OFFICE-PC15', '192.168.1.15'], ['OFFICE-PC16', '192.168.1.16']], FLEETMACH = { ttl: 128, ms: [0, 0, 1, 0], ports: [135, 445, 5985] };
  PC.prototype.l5 = function () {
    this.name = HOST; this.fleet = null; this.newName = null; this.joining = null; this.bootseq = false; this.disk = 'ok'; this.memBad = false; this.memRuns = 0; this.crashed = false;
    this.apps = { '7zip.7zip': '24.09', 'VideoLAN.VLC': '3.0.20' }; this.fresh = false;
  };
  PC.prototype.mkFleet = function () {
    var me = this, keep = HOST; if (!this.dom) this.dir4('@domain');
    this.fleet = {};
    FLEET.forEach(function (f) {
      HOST = f[0]; var p = new PC(); HOST = keep;
      p.name = f[0]; p.ip5 = f[1]; p.admin = true; p.dom = me.dom; p.cat = 'DomainAuthenticated'; p.shells = [{ sh: 'ps', scope: new Scope() }]; p.cwd = ['C:', 'Users']; p.net.ip = f[1]; me.fleet[f[0]] = p;
    });
    var r = this.fleet['RECEPTION-PC'], f15 = this.fleet['OFFICE-PC15'], f16 = this.fleet['OFFICE-PC16'];
    r.mp.sigAt = '30/11/2026 09:41:16'; r.mp.sig = '1.439.310.0'; r.free = 19327352832; f15.fw.Domain = false; f15.free = 288106151936; f16.asleep = true; this.net.down[f16.ip5] = true;
  };
  var fleetName = function (n) { n = low(n).replace(/\.office\.example$/, ''); return FLEET.filter(function (f) { return low(f[0]) === n || f[1] === n; })[0]; };
  var ask4 = PC.prototype.ask, mach4 = PC.prototype.mach;
  PC.prototype.ask = function (name, server) { var f = this.fleet && fleetName(name); return f && server === this.dnsServer() && this.reach(server) === 'ok' ? { ip: f[1], local: true } : ask4.call(this, name, server); };
  PC.prototype.mach = function (ip) { return mach4.call(this, ip) || (this.fleet && FLEET.some(function (f) { return f[1] === ip; }) ? FLEETMACH : undefined); };
  var remErr = function (n, msg, cat, fq) { var e = new PsErr(wrapText('[' + n + '] ' + msg, WRAP) + '\n    + CategoryInfo          : ' + cat + '\n    + FullyQualifiedErrorId : ' + fq); e.msg = '[' + n + '] ' + msg; return e; };
  var NOCONN = function (n) { return 'Connecting to remote server ' + n + ' failed with the following error message : '; };
  /* What came back from another PC: the object's properties, and which PC it came from. */
  var from5 = function (o, n) {
    if (!isObj(o)) return o;
    var p = {}; keys(o.p).forEach(function (k) { p[k] = o.p[k]; }); p.PSComputerName = n; p.RunspaceId = { 'RECEPTION-PC': '2f1c6b0e-7a54-4d39-9e18-5b7d03c4a621', 'OFFICE-PC15': '8d0a35f7-16c2-4b8e-a94d-e3170f5b62c9', DC01: 'c47e90d2-3b1f-46a8-8f05-a1d96b2e7c30' }[n] || null;
    var r = obj(o._t, p); r.str = o.str; r.pcn = n; r.wrap = o.wrap; return r;
  };
  /* An error on another PC comes back without the line it happened on, and with that PC's name. */
  var remText = function (t, n) { return String(t).split('\n').filter(function (l) { return !/^(At line:|At [A-Za-z]:\\|\+ )/.test(l); }).join('\n').replace(/^[\w-]+ : /, '') + '\n    + PSComputerName        : ' + n; };
  /* Runs a script block on another PC (or this one, for DC01's session), as an administrator there. */
  PC.prototype.on5 = function (n, sb, ctx, args, stop, scope) {
    var me = this, dc = n === 'DC01', p = dc ? this : this.fleet[n], keep = HOST, cwd = this.cwd.slice(), c = new Ctx(p, scope || new Scope(), sb.full || ctx.src, null), out, first = sb.body[0]; c.using = ctx.scope;
    if (dc) this.shells.push({ sh: 'ps', remote: 'DC01', cwd: this.cwd.slice(), scope: c.scope }); else HOST = n;
    var done = function () { if (dc) { me.shells.pop(); me.cwd = cwd; } HOST = keep; };
    try { out = call5({ args: args, at: 0, end: 1 }, ctx, c, sb.body, sb.params || (first && first.k === 'param' ? first.params : null), sb.name || 'x'); }
    catch (e) { done(); if (e instanceof PsErr) { e.out = (e.out || []).map(function (o) { return from5(o, n); }); e.text = /^\(/.test(e.text) ? e.text : remText(e.text, n); } throw e; }
    done();
    if (c.errs.length && stop) { ctx.errs = ctx.errs.filter(function (x) { return c.errs.indexOf(x) < 0; }); throw new PsErr(remText(c.errs[0], n)); }
    if (c.errs.length) { ctx.errs = ctx.errs.filter(function (x) { return c.errs.indexOf(x) < 0; }).concat(c.errs.map(function (x) { return remText(x, n); })); me.err = ctx.errs[ctx.errs.length - 1]; }
    return out.map(function (o) { return from5(o, n); });
  };
  def('Invoke-Command', 'c', { pos: ['ComputerName', 'ScriptBlock'], named: ['ArgumentList', 'Credential', 'Session', 'ThrottleLimit', 'FilePath', 'JobName', 'Port', 'Authentication'], sw: ['HideComputerName', 'AsJob', 'NoNewScope'] }, function (el, ctx, input) {
    var pc = ctx.pc, a0 = el.args[0], b, sb, out = [];
    if (a0 && a0.v && a0.v.k === 'sb') el = { k: 'cmd', name: el.name, who: el.who, at: el.at, end: el.end, ea: el.ea, args: [{ p: 'ScriptBlock' }].concat(el.args) };
    b = bind(el, this.spec, ctx); sb = b.ScriptBlock;
    if (b.Session !== undefined || b.FilePath !== undefined || b.AsJob) return ['(The practice PC’s Invoke-Command takes -ComputerName, -ScriptBlock and -ArgumentList.)'];
    if (!sb || sb.k !== 'sb') { if (sb === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ScriptBlock.', 'InvalidArgument: (:) [Invoke-Command], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Invoke-Command')); ctx.stop(el, 'Cannot bind parameter \'ScriptBlock\'. Cannot convert the "' + cell(sb) + '" value of type "' + typeName(sb) + '" to type "System.Management.Automation.ScriptBlock".', 'InvalidArgument: (:) [Invoke-Command], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Invoke-Command')); }
    var args = flat(b.ArgumentList).map(function (v) { return { v: { k: 'val', v: v } }; });
    if (b.ComputerName === undefined) return callFn(sb, { args: args, at: el.at, end: el.end }, ctx, null);
    names(b.ComputerName).forEach(function (n) {
      var f = pc.fleet && fleetName(n), dc = pc.dom && /^(dc01|dc01\.office\.example|192\.168\.1\.5)$/i.test(n), real = dc ? 'DC01' : f ? f[0] : low(n) === low(HOST) ? HOST : null, e = null;
      if (!real) e = remErr(n, NOCONN(n) + 'The WinRM client cannot process the request because the server name cannot be resolved. For more information, see the about_Remote_Troubleshooting Help topic.', 'OpenError: (' + n + ':String) [], PSRemotingTransportException', 'ComputerNotFound,PSSessionStateBroken');
      else if (!pc.admin) e = remErr(n, NOCONN(n) + (pc.bad7 ? 'The user name or password is incorrect.' : 'Access is denied.') + ' For more information, see the about_Remote_Troubleshooting Help topic.', 'OpenError: (' + n + ':String) [], PSRemotingTransportException', (pc.bad7 ? 'LogonFailure' : 'AccessDenied') + ',PSSessionStateBroken');
      else if (f && (pc.fleet[f[0]].asleep || pc.reach(f[1]) !== 'ok')) e = remErr(n, NOCONN(n) + 'WinRM cannot complete the operation. Verify that the specified computer name is valid, that the computer is accessible over the network, and that a firewall exception for the WinRM service is enabled and allows access from this computer. By default, the WinRM firewall exception for public profiles limits access to remote computers within the same local subnet. For more information, see the about_Remote_Troubleshooting Help topic.', 'OpenError: (' + n + ':String) [], PSRemotingTransportException', 'WinRMOperationTimeout,PSSessionStateBroken');
      if (e) { if (el.ea === 'stop') throw e; if (!/^(silentlycontinue|ignore)$/.test(el.ea || '')) { ctx.errs.push(e.text); pc.err = e.text; } return; }
      if (real === HOST) { out = out.concat(callFn(sb, { args: args, at: el.at, end: el.end }, ctx, null).map(function (o) { return from5(o, real); })); return; }
      if (pc.remoteNow()) { out.push('(You’re in a session on ' + pc.remoteNow() + '. `exit` first: the practice PC reaches the others from OFFICE-PC14.)'); return; }
      try { out = out.concat(pc.on5(real, sb, ctx, args, el.ea === 'stop')); } catch (e2) { if (e2 instanceof PsErr && el.ea !== 'stop') { out = out.concat(e2.out || []); ctx.errs.push(e2.text); pc.err = e2.text; } else throw e2; }
    });
    return out;
  });

  /* ── winget ── a catalogue of a few programs, [name, id, version, moniker, tags, installed as, download]. Their versions stand still here. */
  var CAT = [['7-Zip', '7zip.7zip', '25.01', '7zip', ['archive', 'zip'], '7-Zip VER (x64)', 'https://www.7-zip.org/a/7z2501-x64.exe', '1.56 MB'],
    ['NanaZip', 'M2Team.NanaZip', '5.0.1252.0', 'nanazip', ['7zip', 'zip'], 'NanaZip', 'https://github.com/M2Team/NanaZip/releases/download/5.0.1252.0/NanaZip.msixbundle', '10.4 MB'],
    ['Notepad++', 'Notepad++.Notepad++', '8.8.5', 'notepad++', ['editor', 'text'], 'Notepad++ (64-bit x64)', 'https://github.com/notepad-plus-plus/notepad-plus-plus/releases/download/v8.8.5/npp.8.8.5.Installer.x64.exe', '6.65 MB'],
    ['PeaZip', 'Giorgiotani.Peazip', '10.6.1', 'peazip', ['7zip', 'archive', 'zip'], 'PeaZip VER (WIN64)', 'https://github.com/peazip/PeaZip/releases/download/10.6.1/peazip-10.6.1.WIN64.exe', '10.2 MB'],
    ['Greenshot', 'Greenshot.Greenshot', '1.3.301', 'greenshot', ['screenshot'], 'Greenshot VER', 'https://github.com/greenshot/greenshot/releases/download/v1.3.301/Greenshot-INSTALLER-1.3.301-RELEASE.exe', '3.42 MB'],
    ['Steam', 'Valve.Steam', '2.10.91.91', 'steam', ['games'], 'Steam', 'https://cdn.cloudflare.steamstatic.com/client/installer/SteamSetup.exe', '2.25 MB'],
    ['VLC media player', 'VideoLAN.VLC', '3.0.21', 'vlc', ['media', 'video'], 'VLC media player', 'https://get.videolan.org/vlc/3.0.21/win64/vlc-3.0.21-win64.exe', '42.7 MB']];
  /* Programs winget lists because Windows does, though no source has them: Microsoft 365, and the office's own. */
  var ARP5 = [['Microsoft 365 Apps for business - en-gb', 'ARP\\Machine\\X64\\O365BusinessRetail - en-gb', '16.0.19328.20244'], ['Rota Planner', 'ARP\\Machine\\X64\\RotaPlanner', '2.4']];
  var catOf = function (id) { return CAT.filter(function (c) { return c[1] === id; })[0]; }, asInst = function (c, v) { return c[5].replace('VER', v); };
  var wtab = function (heads, rows) { var w = heads.map(function (h, j) { return Math.max(h.length, rows.reduce(function (m, r) { return Math.max(m, r[j].length); }, 0)); }), keep = heads.map(function (h, j) { return j === 0 || rows.some(function (r) { return r[j]; }); }), ln = function (r) { return r.map(function (v, j) { return keep[j] ? pad(v, w[j]) : null; }).filter(function (v) { return v !== null; }).join(' ').replace(/\s+$/, ''); }; return [ln(heads), new Array(w.reduce(function (t, x, j) { return t + (keep[j] ? x + 1 : 0); }, 0)).join('-')].concat(rows.map(ln)).join('\n'); };
  PC.prototype.winget = function (args) {
    var me = this, cmd = low(args[0] || ''), o = {}, q = null, j, a, VAL = { id: 1, name: 1, moniker: 1, query: 1, source: 1, version: 1, output: 1, 'import-file': 1, scope: 1, tag: 1, count: 1, location: 1, architecture: 1, locale: 1, override: 1, custom: 1 }, SHORT = { q: 'query', s: 'source', v: 'version', o: 'output', i: 'import-file', e: 'exact', h: 'silent', r: 'all', u: 'include-unknown', n: 'count', l: 'location', a: 'architecture' };
    cmd = { find: 'search', add: 'install', update: 'upgrade', remove: 'uninstall', rm: 'uninstall', ls: 'list' }[cmd] || cmd;
    this.key('winget ' + cmd);
    if (!cmd || cmd === '--help' || cmd === '-?') return '(winget on its own lists its commands. The practice PC knows search, list, install, upgrade, uninstall, export and import.)';
    for (j = 1; j < args.length; j++) {
      a = args[j]; var n = /^--(.+)$/.exec(a) ? a.slice(2) : /^-(\w)$/.test(a) ? SHORT[a.charAt(1)] || a.slice(1) : null;
      if (n === null) { q = q === null ? a : q + ' ' + a; continue; }
      if (cmd === 'install' && a === '-i') { o.interactive = true; continue; }
      if (/^(silent|exact|all|recurse|accept-package-agreements|accept-source-agreements|include-unknown|unknown|include-versions|ignore-versions|no-upgrade|ignore-unavailable|disable-interactivity|force|interactive|upgrade-available|verbose|verbose-logs|include-pinned|purge|nowarn|allow-reboot)$/.test(n)) { o[n] = true; continue; }
      if (VAL[n]) { if (args[j + 1] === undefined) return this.fail('Argument value required, but none was provided: \'' + a.replace(/^-+/, '') + '\''); o[n] = args[++j]; continue; }
      return this.fail('Argument name was not recognized for the current command: \'' + a + '\'');
    }
    if (o.query !== undefined) q = o.query; if (o.recurse) o.all = true; if (o.unknown) o['include-unknown'] = true;
    var eq = function (x, y) { return o.exact ? x === y : low(x).indexOf(low(y)) >= 0; };
    var hit = function (c, deep) {
      if (o.id !== undefined && !eq(c[1], o.id)) return null; if (o.name !== undefined && !eq(c[0], o.name)) return null; if (o.moniker !== undefined && !eq(c[3], o.moniker)) return null;
      if (q === null) return ''; if (eq(c[0], q) || eq(c[1], q)) return ''; if (eq(c[3], q)) return 'Moniker: ' + c[3];
      var t = deep && c[4].filter(function (x) { return eq(x, q); })[0]; return t ? 'Tag: ' + t : null;
    };
    var any = q !== null || o.id !== undefined || o.name !== undefined || o.moniker !== undefined, up = this.reach('1.1.1.1') === 'ok', NOPE = 'No package found matching input criteria.', NOINST = 'No installed package found matching input criteria.';
    var OFFLINE = 'Failed when searching source; results will not be included: winget';
    /* What's installed: [name, id, version, newer version or '', source] */
    var inst = function () { return keys(me.apps).map(function (id) { var c = catOf(id), v = me.apps[id]; return [asInst(c, v), id, v, up && c[2] !== v ? c[2] : '', 'winget', c[3]]; }).concat(ARP5.map(function (x) { return [x[0], x[1], x[2], '', '', '']; })).filter(function (x) { return !me.fresh || x[0] !== 'Rota Planner'; }).sort(function (x, y) { return low(x[0]) < low(y[0]) ? -1 : 1; }); };
    var mine = function () { return inst().filter(function (x) { return (o.id === undefined || eq(x[1], o.id)) && (o.name === undefined || eq(x[0], o.name)) && (q === null || eq(x[0], q) || eq(x[1], q) || (x[5] && eq(x[5], q))); }); };
    /* Fetch, check and run one installer, as winget reports it. */
    var get = function (c, lead) {
      me.apps[c[1]] = c[2];
      return (lead || '') + 'Found ' + c[0] + ' [' + c[1] + '] Version ' + c[2] + '\nThis application is licensed to you by its owner.\nMicrosoft is not responsible for, nor does it grant any licenses to, third-party packages.\nDownloading ' + c[6] + '\n  ' + new Array(31).join('█') + '  ' + c[7] + ' / ' + c[7] + '\nSuccessfully verified installer hash\nStarting package install...\nSuccessfully installed';
    };
    var CURRENT = 'No available upgrade found.\nNo newer package versions are available from the configured sources.';
    if (cmd === 'search') {
      if (!any && o.tag === undefined) return this.fail('Required argument not provided: \'query\'');
      if (!up) return this.fail(OFFLINE + '\n' + NOPE);
      var fs = CAT.map(function (c) { return [c, hit(c, true)]; }).filter(function (x) { return x[1] !== null; });
      return fs.length ? wtab(['Name', 'Id', 'Version', 'Match', 'Source'], fs.map(function (x) { return [x[0][0], x[0][1], x[0][2], x[1], 'winget']; })) : this.fail(NOPE);
    }
    if (cmd === 'list') {
      var ls = mine(); if (o['upgrade-available']) ls = ls.filter(function (x) { return x[3]; });
      return ls.length ? wtab(['Name', 'Id', 'Version', 'Available', 'Source'], ls.map(function (x) { return x.slice(0, 5); })) : this.fail(NOINST);
    }
    if (cmd === 'install') {
      if (!any) return this.fail('Required argument not provided: \'query\'');
      if (!up) return this.fail(OFFLINE + '\n' + NOPE);
      var cs = CAT.filter(function (c) { return hit(c, false) !== null; });
      if (!cs.length) return this.fail(NOPE);
      if (cs.length > 1) return this.fail('Multiple packages found matching input criteria. Please refine the input.\n' + wtab(['Name', 'Id', 'Source'], cs.map(function (c) { return [c[0], c[1], 'winget']; })));
      if (o.version !== undefined && o.version !== cs[0][2]) return this.fail('No version found matching: ' + o.version);
      if (this.apps[cs[0][1]]) return 'Found an existing package already installed. Trying to upgrade the installed package...\n' + (this.apps[cs[0][1]] === cs[0][2] ? CURRENT : get(cs[0]));
      return get(cs[0]);
    }
    if (cmd === 'upgrade') {
      var us = inst().filter(function (x) { return x[3]; });
      if (!any && !o.all) return us.length ? wtab(['Name', 'Id', 'Version', 'Available', 'Source'], us.map(function (x) { return x.slice(0, 5); })) + '\n' + us.length + ' upgrade' + (us.length === 1 ? '' : 's') + ' available.' : NOINST;
      if (o.all) return us.length ? wtab(['Name', 'Id', 'Version', 'Available', 'Source'], us.map(function (x) { return x.slice(0, 5); })) + '\n' + us.length + ' upgrade' + (us.length === 1 ? '' : 's') + ' available.\n\n' + us.map(function (x, k) { return get(catOf(x[1]), '(' + (k + 1) + '/' + us.length + ') '); }).join('\n\n') : NOINST;
      var ms = mine(); if (!ms.length) return this.fail(NOINST);
      if (ms.length > 1) return this.fail('Multiple installed packages found matching input criteria. Please refine the input.\n' + wtab(['Name', 'Id', 'Source'], ms.map(function (x) { return [x[0], x[1], x[4]]; })));
      return ms[0][3] ? get(catOf(ms[0][1])) : CURRENT;
    }
    if (cmd === 'uninstall') {
      if (!any) return this.fail('Required argument not provided: \'query\'');
      var rs = mine(); if (!rs.length) return this.fail(NOINST);
      if (rs.length > 1) return this.fail('Multiple installed packages found matching input criteria. Please refine the input.\n' + wtab(['Name', 'Id', 'Source'], rs.map(function (x) { return [x[0], x[1], x[4]]; })));
      if (!rs[0][4]) return '(Leave that one alone: the office needs ' + rs[0][0] + '.)';
      delete this.apps[rs[0][1]]; return 'Found ' + rs[0][0] + ' [' + rs[0][1] + ']\nStarting package uninstall...\nSuccessfully uninstalled';
    }
    if (cmd === 'export') {
      var to = o.output !== undefined ? o.output : q; if (to === null) return this.fail('Required argument not provided: \'output\'');
      var ids = inst().filter(function (x) { return x[4]; }), w = this.writeFile(to, appJson(ids.map(function (x) { return [x[1], o['include-versions'] ? x[2] : null]; }))); if (w) return w;
      return inst().filter(function (x) { return !x[4]; }).map(function (x) { return 'Installed package is not available from any source: ' + x[0]; }).join('\n');
    }
    if (cmd === 'import') {
      var fr = o['import-file'] !== undefined ? o['import-file'] : q; if (fr === null) return this.fail('Required argument not provided: \'import-file\'');
      var fp = this.parts(fr), f = fp && this.node(fp), list = [], re = /"PackageIdentifier"\s*:\s*"([^"]+)"/g, m2; if (!f || f.d) return this.fail('File does not exist: ' + fr);
      if (!up) return this.fail(OFFLINE);
      while ((m2 = re.exec(f.text || ''))) list.push(m2[1]);
      if (!list.length) return this.fail('JSON file is not valid.');
      return list.map(function (id, k) {
        var c = catOf(id), lead = '(' + (k + 1) + '/' + list.length + ') ';
        if (!c) return me.fail('Package not found: ' + id);
        if (me.apps[id] === c[2] || (me.apps[id] && o['no-upgrade'])) return 'Package is already installed: ' + id;
        return get(c, lead);
      }).join('\n\n');
    }
    return cmd === '--version' || cmd === '-v' ? '(On a real PC this shows winget’s own version. It updates itself through the Microsoft Store.)' : this.fail('Unrecognized command: \'' + args[0] + '\'');
  };
  var appJson = function (ids) {
    return '{\n  "$schema" : "https://aka.ms/winget-packages.schema.2.0.json",\n  "CreationDate" : "2026-12-09T09:14:22.000-00:00",\n  "Sources" : \n  [\n    {\n      "Packages" : \n      [\n' + ids.map(function (x) { return '        {\n          "PackageIdentifier" : "' + x[0] + '"' + (x[1] ? ',\n          "Version" : "' + x[1] + '"' : '') + '\n        }'; }).join(',\n') + '\n      ],\n      "SourceDetails" : \n      {\n        "Argument" : "https://cdn.winget.microsoft.com/cache",\n        "Identifier" : "Microsoft.Winget.Source_8wekyb3d8bbwe",\n        "Name" : "winget",\n        "Type" : "Microsoft.PreIndexed.Package"\n      }\n    }\n  ]\n}\n';
  };

  /* ── crashes ── three stop errors in a week, each with a different code, which points at the memory (@crash) */
  var WERP = 'Microsoft-Windows-WER-SystemErrorReporting', KPP = 'Microsoft-Windows-Kernel-Power', MDP = 'Microsoft-Windows-MemoryDiagnostics-Results';
  var STOPS = [['04/12/2026 14:22:51', '04/12/2026 14:21:07', '0x0000001a (0x0000000000041792, 0xffffc1012f2a5b30, 0x0000040000000000, 0x0000000000000000)', '120426-9093-01', '6b1d0c52-8e3f-4a77-b9c4-52f1a0d7e386'],
    ['07/12/2026 10:06:33', '07/12/2026 10:04:49', '0x00000050 (0xffffd58a41c7e010, 0x0000000000000000, 0xfffff80352a8c1b7, 0x0000000000000002)', '120726-8812-01', 'e90a47b3-15dc-4f28-8a6b-0d3c7e95f214'],
    ['09/12/2026 08:57:52', '09/12/2026 08:55:09', '0x0000003b (0x00000000c0000005, 0xfffff80314e6b2f4, 0xffffa58d7f3dda10, 0x0000000000000000)', '120926-8703-01', '27c5f8e1-94ab-4e60-9d13-b84f6a2c0e75']];
  var LRM = '\u200e';      // Windows puts a left-to-right mark in the 6008 message's date
  PC.prototype.crash = function () {
    var S = this.logs.System, me = this, md = D('Minidump', [], { t: '09/12/2026  08:57' }), win = this.node(['C:', 'Windows']);
    this.crashed = true;
    STOPS.forEach(function (x) {
      S.push([x[0], 1001, 2, WERP, 'The computer has rebooted from a bugcheck.  The bugcheck was: ' + x[2] + '. A dump was saved in: C:\\Windows\\Minidump\\' + x[3] + '.dmp. Report Id: ' + x[4] + '.'],
        [x[0].slice(0, 17) + '38', 41, 1, KPP, 'The system has rebooted without cleanly shutting down first. This error could be caused if the system stopped responding, crashed, or lost power unexpectedly.'],
        [x[0].slice(0, 17) + '41', 6008, 2, 'EventLog', 'The previous system shutdown at ' + x[1].slice(11) + ' on ' + x[1].slice(0, 10) + ' was unexpected.']);
      md.k[low(x[3] + '.dmp')] = F(x[3] + '.dmp', 2097152 + 1024 * x[3].length, { t: x[0].slice(0, 10) + '  ' + x[0].slice(11, 16) });
    });
    if (win) win.k.minidump = md;
    S.sort(function (a, b) { var x = dkey(dt(a[0])), y = dkey(dt(b[0])); return x < y ? 1 : x > y ? -1 : 0; });
  };
  var REL_T = CIM + 'Win32_ReliabilityRecords';
  PC.prototype.relRecs = function () {
    var recs = [['08/12/2026 03:12:09', 19, 'Microsoft-Windows-WindowsUpdateClient', 'Security Intelligence Update for Microsoft Defender Antivirus', 'System', 'Installation Successful: Windows successfully installed the following update: Security Intelligence Update for Microsoft Defender Antivirus - KB2267602'],
      ['04/12/2026 14:20:44', 1000, 'Application Error', 'OUTLOOK.EXE', 'Application', 'Faulting application name: OUTLOOK.EXE, faulting module name: ntdll.dll, exception code: 0xc0000005'], ['02/12/2026 11:31:20', 1002, 'Application Hang', 'EXCEL.EXE', 'Application', 'The program EXCEL.EXE stopped interacting with Windows and was closed.']];
    if (!this.crashed) recs = recs.slice(0, 1).concat(recs.slice(2));
    if (this.crashed) this.logs.System.filter(function (e) { return e[3] === WERP; }).forEach(function (e) { recs.push([e[0], 1001, WERP, 'Windows', 'System', e[4]]); });
    recs.sort(function (a, b) { var x = dkey(dt(a[0])), y = dkey(dt(b[0])); return x < y ? 1 : x > y ? -1 : 0; });
    return recs.map(function (r, k) { return obj(REL_T, { ComputerName: HOST, EventIdentifier: r[1], InsertionStrings: null, Logfile: r[4], Message: r[5], ProductName: r[3], RecordNumber: 9120 - 7 * k, SourceName: r[2], TimeGenerated: dt(r[0]), User: null }); });
  };
  var gcim4 = CMDLETS['get-ciminstance'].run;
  CMDLETS['get-ciminstance'].run = function (el, ctx, input, piped) {
    var b = bind(el, this.spec, ctx), c = low(cell(b.ClassName !== undefined ? b.ClassName : b.Class || ''));
    if (c === 'win32_reliabilityrecords') return ctx.pc.relRecs();
    if (c === 'win32_bios') return [obj(CIM + 'Win32_BIOS', { SMBIOSBIOSVersion: '1.14.0', Manufacturer: 'Dell Inc.', Name: '1.14.0', SerialNumber: { 'RECEPTION-PC': '7QX4M93', 'OFFICE-PC15': 'B2LK8T3', 'OFFICE-PC14': 'H9WRC63' }[HOST] || 'J5NTV84', Version: 'DELL   - 1072009' })];
    if (c === 'win32_physicalmemory') return [['DIMM1', 'A3C41F07'], ['DIMM2', 'A3C41F19']].map(function (m) { return obj(CIM + 'Win32_PhysicalMemory', { Manufacturer: 'SK Hynix', PartNumber: 'HMCG78AGBUA081N', SerialNumber: m[1], DeviceLocator: m[0], Capacity: 8589934592, Speed: 4800 }); });
    return gcim4.call(this, el, ctx, input, piped);
  };
  /* The drive's own health. Storage's table is wide, so the lessons pick columns. */
  var PD_T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Storage/MSFT_PhysicalDisk', RC_T = 'Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Storage/MSFT_StorageReliabilityCounter';
  TYPES[PD_T] = { table: [['Number', null, '', 'DeviceId'], ['FriendlyName', null, '', 'FriendlyName'], ['SerialNumber', null, '', 'SerialNumber'], ['MediaType', null, '', 'MediaType'], ['CanPool', null, '', function (o) { return cell(o.p.CanPool); }], ['OperationalStatus', null, '', 'OperationalStatus'], ['HealthStatus', null, '', 'HealthStatus'], ['Usage', null, '', 'Usage'], ['Size', null, 'R', function (o) { return bytesText(o.p.Size); }]] };
  TYPES[RC_T] = { table: [['DeviceId', null, '', 'DeviceId'], ['Temperature', null, '', function (o) { return cell(o.p.Temperature); }], ['ReadErrorsUncorrected', null, '', function (o) { return cell(o.p.ReadErrorsUncorrected); }], ['Wear', null, '', function (o) { return cell(o.p.Wear); }], ['PowerOnHours', null, '', function (o) { return cell(o.p.PowerOnHours); }]] };
  MODS.sto = ['Function', 'Storage', '2.0.0.0'];
  def('Get-PhysicalDisk', 'sto', { pos: ['UniqueId'], named: ['FriendlyName', 'DeviceNumber', 'HealthStatus', 'MediaType', 'SerialNumber'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), bad = ctx.pc.disk !== 'ok', o = obj(PD_T, { ObjectId: '{1}', UniqueId: 'eui.8CE38E0400F1A27B', DeviceId: '0', FriendlyName: 'KBG50ZNS512G NVMe KIOXIA 512GB', SerialNumber: '8CE3_8E04_00F1_A27B.', MediaType: 'SSD', BusType: 'NVMe', CanPool: false, OperationalStatus: bad ? 'Predictive Failure' : 'OK', HealthStatus: bad ? 'Warning' : 'Healthy', Usage: 'Auto-Select', Size: 512110190592 });
    o.pd = true; return b.HealthStatus !== undefined && low(cell(b.HealthStatus)) !== low(o.p.HealthStatus) ? [] : [o];
  });
  def('Get-StorageReliabilityCounter', 'sto', { named: ['PhysicalDisk', 'Disk', 'InputObject'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), bad = ctx.pc.disk !== 'ok', n = input.concat(b.PhysicalDisk === undefined ? [] : flat(b.PhysicalDisk)).filter(function (x) { return isObj(x) && x.pd; });
    if (!n.length) return ['(Hand it a drive: `Get-PhysicalDisk | Get-StorageReliabilityCounter`.)'];
    if (!ctx.pc.admin) ctx.stop(el, 'Access denied', 'PermissionDenied: (StorageWMI:ROOT/Microsoft/Windows/Storage/MSFT_PhysicalDisk) [Get-StorageReliabilityCounter], CimException', 'StorageWMI 40001,Get-StorageReliabilityCounter');
    return [obj(RC_T, { DeviceId: '0', PowerOnHours: bad ? 21874 : 4312, ReadErrorsCorrected: null, ReadErrorsTotal: bad ? 231 : 0, ReadErrorsUncorrected: bad ? 231 : 0, StartStopCycleCount: null, Temperature: bad ? 54 : 38, TemperatureMax: 84, Wear: bad ? 96 : 4, WriteErrorsTotal: null, WriteErrorsUncorrected: null })];
  });
  /* The memory test: booked with bcdedit, run at the next restart, and its result put in the System log. */
  PC.prototype.bcdedit = function (args) {
    this.key('bcdedit');
    if (!this.admin) return this.fail('The boot configuration data store could not be opened.\nAccess is denied.');
    if (low(args[0] || '') !== '/bootsequence') return '(The practice PC knows `bcdedit /bootsequence`, which chooses what starts at the next restart only. Changing anything else with bcdedit can stop a PC from starting.)';
    if (low(args[1] || '') === 'memdiag') return this.fail('(In PowerShell, braces make a script block, so the name needs quotes: `bcdedit /bootsequence \'{memdiag}\'`.)');
    if (low(args[1] || '') !== '{memdiag}') return this.fail('(The practice PC’s boot entry for this is the memory test, `{memdiag}`.)');
    if (args.some(function (x) { return low(x) === '/remove'; })) { this.bootseq = false; return 'The operation completed successfully.'; }
    this.bootseq = true; return 'The operation completed successfully.';
  };
  GUI.mdsched = 'Windows Memory Diagnostic'; GUI['mdsched.exe'] = 'Windows Memory Diagnostic'; GUI.perfmon = 'Performance Monitor'; GUI['perfmon.exe'] = 'Performance Monitor';

  /* ── new accounts and groups on DC01 ── */
  var ADG_T = 'Microsoft.ActiveDirectory.Management.ADGroup', ADP_T = 'Microsoft.ActiveDirectory.Management.ADPrincipal';
  var GROUPS5 = [['Domain Users', 513, 'CN=Users'], ['Domain Admins', 512, 'CN=Users'], ['Accounts Team', 1110, 'OU=Groups'], ['Front Desk', 1111, 'OU=Groups'], ['Help Desk', 1112, 'OU=Groups']];
  var groupsOf5 = function (u) { if (!u.gr) u.gr = ['Domain Users'].concat({ administrator: ['Domain Admins'], itadmin: ['Domain Admins', 'Help Desk'], sam: ['Accounts Team'], jo: ['Front Desk'], alex: ['Accounts Team', 'Front Desk'] }[low(u.sam)] || []); return u.gr; };
  var guid5 = function (n) { var h = 'a7d3' + (4096 + n * 7).toString(16); return h.slice(0, 8) + '-5b2e-4c19-8f6a-3d' + (100000000000 + n * 104729).toString(16).slice(0, 10); };
  var adGroup = function (g) { var o = obj(ADG_T, { DistinguishedName: 'CN=' + g[0] + ',' + g[2] + ',' + DOMDN, GroupCategory: 'Security', GroupScope: 'Global', Name: g[0], ObjectClass: 'group', ObjectGUID: guid5(g[1]), SamAccountName: g[0], SID: DOMSID + '-' + g[1] }); o.str = o.p.DistinguishedName; o.grp = g; return o; };
  var findGroup = function (el, ctx, v) { var n = isObj(v) && v.grp ? v.grp[0] : cell(v), g = GROUPS5.filter(function (x) { return low(x[0]) === low(n) || low('CN=' + x[0] + ',' + x[2] + ',' + DOMDN) === low(n); })[0]; if (!g) ctx.stop(el, 'Cannot find an object with identity: \'' + n + '\' under: \'' + DOMDN + '\'.', 'ObjectNotFound: (' + n + ':ADGroup) [' + el.who + '], ADIdentityNotFoundException', 'ActiveDirectoryCmdlet:Microsoft.ActiveDirectory.Management.ADIdentityNotFoundException,Microsoft.ActiveDirectory.Management.Commands.' + el.who.replace(/-/g, '')); return g; };
  var WEAKPW = 'The password does not meet the length, complexity, or history requirement of the domain.', ADCMD = function (n) { return 'Microsoft.ActiveDirectory.Management.Commands.' + n.replace(/-/g, ''); };
  rdef('New-ADUser', { pos: ['Name'], named: ['SamAccountName', 'GivenName', 'Surname', 'DisplayName', 'UserPrincipalName', 'Path', 'AccountPassword', 'Enabled', 'ChangePasswordAtLogon', 'Department', 'Title', 'EmailAddress', 'Description', 'Office', 'Server'], sw: ['PassThru'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), U = ctx.pc.dom.users, t = function (k) { return b[k] === undefined || b[k] === null ? null : cell(b[k]); };
    if (b.Name === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Name.', 'InvalidArgument: (:) [New-ADUser], ParameterBindingException', 'MissingMandatoryParameter,' + ADCMD('New-ADUser'));
    var name = t('Name'), sam = t('SamAccountName') || name, path = t('Path'), ou = path === null ? 'CN=Users' : path.replace(new RegExp(',' + DOMDN + '$', 'i'), ''), dn = 'CN=' + name + ',' + ou + ',' + DOMDN;
    if (path !== null && (!/^(OU=(Staff|IT)|CN=Users)$/i.test(ou) || low(path) === low(ou))) ctx.stop(el, 'Directory object not found', 'ObjectNotFound: (' + 'CN=' + name + ',' + path + ':String) [New-ADUser], ADIdentityNotFoundException', 'ActiveDirectoryServer:8329,' + ADCMD('New-ADUser'));
    if (U[low(sam)] || keys(U).some(function (k) { return low(U[k].dn) === low(dn); })) ctx.stop(el, 'The specified account already exists', 'ResourceExists: (' + dn + ':String) [New-ADUser], ADIdentityAlreadyExistsException', 'ActiveDirectoryServer:1316,' + ADCMD('New-ADUser'));
    if (b.AccountPassword !== undefined && (!isObj(b.AccountPassword) || b.AccountPassword.secret === undefined)) ctx.stop(el, 'Cannot bind parameter \'AccountPassword\'. Cannot convert the "' + cell(b.AccountPassword) + '" value of type "' + typeName(b.AccountPassword) + '" to type "System.Security.SecureString".', 'InvalidArgument: (:) [New-ADUser], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + ADCMD('New-ADUser'));
    var rid = 1120 + keys(U).length, u = U[low(sam)] = { sam: sam, name: name, given: t('GivenName'), sur: t('Surname'), dn: dn.replace(/OU=staff/i, 'OU=Staff').replace(/OU=it,/i, 'OU=IT,'), rid: rid, enabled: false, upn: t('UserPrincipalName'), guid: guid5(rid), locked: false, pw: b.AccountPassword ? b.AccountPassword.secret : '', must: truthy(b.ChangePasswordAtLogon), last: null, gr: ['Domain Users'], made: true };
    if (truthy(b.Enabled)) { if (!u.pw) ctx.stop(el, WEAKPW, 'InvalidData: (' + u.dn + ':String) [New-ADUser], ADPasswordComplexityException', 'ActiveDirectoryServer:1325,' + ADCMD('New-ADUser')); u.enabled = true; }
    return b.PassThru ? [adUserObj(u)] : [];
  });
  var setOn = function (on) { return function (el, ctx, input) { var b = bind(el, this.spec, ctx); adWho(el, ctx, b, input).forEach(function (u) { if (on && !u.pw && u.made) ctx.stop(el, WEAKPW, 'InvalidData: (' + u.sam + ':ADAccount) [Enable-ADAccount], ADPasswordComplexityException', 'ActiveDirectoryServer:1325,' + ADCMD('Enable-ADAccount')); u.enabled = on; }); return []; }; };
  rdef('Enable-ADAccount', { pos: ['Identity'], named: ['Server'], sw: ['PassThru'] }, setOn(true)); rdef('Disable-ADAccount', { pos: ['Identity'], named: ['Server'], sw: ['PassThru'] }, setOn(false));
  rdef('Get-ADGroup', { pos: ['Identity'], named: ['Filter', 'Properties', 'Server'], sw: [] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return b.Identity !== undefined ? [adGroup(findGroup(el, ctx, b.Identity))] : b.Filter !== undefined && cell(b.Filter).trim() === '*' ? GROUPS5.map(adGroup) : ['(The practice PC’s Get-ADGroup takes a group’s name, or `-Filter *` for every group.)']; });
  rdef('Get-ADGroupMember', { pos: ['Identity'], named: ['Server'], sw: ['Recursive'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), g = findGroup(el, ctx, b.Identity !== undefined ? b.Identity : input[0]), U = ctx.pc.dom.users;
    return keys(U).filter(function (k) { return groupsOf5(U[k]).indexOf(g[0]) >= 0; }).map(function (k) { var u = U[k], o = obj(ADP_T, { distinguishedName: u.dn, name: u.name, objectClass: 'user', objectGUID: u.guid, SamAccountName: u.sam, SID: DOMSID + '-' + u.rid }); o.str = u.dn; o.ad = u; return o; });
  });
  rdef('Get-ADPrincipalGroupMembership', { pos: ['Identity'], named: ['Server'], sw: [] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), u = adWho(el, ctx, b, input)[0]; return u ? groupsOf5(u).map(function (n) { var o = adGroup(GROUPS5.filter(function (g) { return g[0] === n; })[0]), p = {}; [['distinguishedName', 'DistinguishedName'], ['GroupCategory', 'GroupCategory'], ['GroupScope', 'GroupScope'], ['name', 'Name'], ['objectClass', 'ObjectClass'], ['objectGUID', 'ObjectGUID'], ['SamAccountName', 'SamAccountName'], ['SID', 'SID']].forEach(function (x) { p[x[0]] = o.p[x[1]]; }); o.p = p; return o; }) : []; });
  rdef('Add-ADGroupMember', { pos: ['Identity', 'Members'], named: ['Server'], sw: ['PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), g = findGroup(el, ctx, b.Identity); adWho(el, ctx, { Identity: b.Members }, input).forEach(function (u) { var l = groupsOf5(u); if (l.indexOf(g[0]) >= 0) ctx.stop(el, 'The specified account name is already a member of the group', 'ResourceExists: (' + g[0] + ':ADGroup) [Add-ADGroupMember], ADException', 'ActiveDirectoryServer:1378,' + ADCMD('Add-ADGroupMember')); l.push(g[0]); }); return [];
  });
  rdef('Remove-ADGroupMember', { pos: ['Identity', 'Members'], named: ['Server'], sw: ['PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), g = findGroup(el, ctx, b.Identity), who = adWho(el, ctx, { Identity: b.Members }, input), go = function () { who.forEach(function (u) { u.gr = groupsOf5(u).filter(function (x) { return x !== g[0]; }); }); return ''; };
    if (b.Confirm === false) { go(); return []; }
    ctx.ask = true; ctx.pc.pending = function (p) { return /^(y|yes|a|)$/i.test(p) ? go() : ''; }; ctx.pc.pending.blank = true;
    return ['\nConfirm\nAre you sure you want to perform this action?\nPerforming the operation "Set" on target "CN=' + g[0] + ',' + g[2] + ',' + DOMDN + '".\n[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): '];
  });
  RNOTE = '(The practice PC’s session on DC01 runs the Active Directory cmdlets, Get-WinEvent, hostname and whoami. In a real session, any command runs on the server.)';

  /* ── a new PC, from its box to the domain ── */
  var NEWPC = 'DESKTOP-4K7QJ2M', LATER = function () { return { _host: 'WARNING: The changes will take effect after you restart the computer ' + HOST + '.' }; };
  /* Windows' own names for a PC's accounts follow its name, so what they own is renamed with it. */
  PC.prototype.rehost = function (to) {
    var old = this.name + '\\', nw = to + '\\', fix = function (t) { return typeof t === 'string' && low(t.slice(0, old.length)) === low(old) ? nw + t.slice(old.length) : t; }, walk = function (n) { if (n.owner) n.owner = fix(n.owner); (n.acl || []).forEach(function (a) { a.who = fix(a.who); }); keys(n.k || {}).forEach(function (k) { walk(n.k[k]); }); };
    walk(this.c); (this.tasks || []).forEach(function (t) { t.author = fix(t.author); }); this.name = to; HOST = to;
  };
  var needAdmin5 = function (el, ctx, what) { if (!ctx.pc.admin) ctx.stop(el, what, 'OperationStopped: (' + HOST + ':String) [' + el.who + '], InvalidOperationException', (el.who === 'Rename-Computer' ? 'FailToRenameComputer' : 'FailToJoinDomainFromWorkgroup') + ',' + CLASS(el.who)); };
  def('Rename-Computer', 'm', { pos: ['NewName'], named: ['ComputerName', 'DomainCredential', 'LocalCredential', 'Protocol'], sw: ['Force', 'PassThru', 'Restart'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, n = b.NewName === undefined ? '' : cell(b.NewName);
    if (!n) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: NewName.', 'InvalidArgument: (:) [Rename-Computer], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Rename-Computer'));
    needAdmin5(el, ctx, 'Fail to rename computer \'' + HOST + '\' to \'' + n + '\' due to the following exception: Access is denied.');
    if (!/^[A-Za-z0-9-]{1,63}$/.test(n) || /^\d+$/.test(n)) ctx.stop(el, 'Skip computer \'' + HOST + '\' with new name \'' + n + '\' because the new name is not valid. The new computer name entered is not properly formatted. Standard names may contain letters (a-z, A-Z), numbers (0-9), and hyphens (-), but no spaces or periods (.). The name may not consist entirely of digits, and may not be longer than 63 characters.', 'InvalidArgument: (' + HOST + ':String) [Rename-Computer], InvalidOperationException', 'InvalidNewName,' + CLASS('Rename-Computer'));
    if (low(n) === low(HOST)) ctx.stop(el, 'Skip computer \'' + HOST + '\' with new name \'' + n + '\' because the new name is the same as the current name.', 'InvalidOperation: (' + HOST + ':String) [Rename-Computer], InvalidOperationException', 'NewNameIsOldName,' + CLASS('Rename-Computer'));
    pc.newName = n.toUpperCase(); return b.Restart ? [pc.restart()] : [LATER()];
  });
  def('Add-Computer', 'm', { pos: ['DomainName'], named: ['Credential', 'NewName', 'OUPath', 'WorkgroupName', 'ComputerName', 'LocalCredential', 'Server', 'Options'], sw: ['Restart', 'Force', 'PassThru'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, d = b.DomainName === undefined ? null : cell(b.DomainName), bad = function (m) { ctx.stop(el, 'Computer \'' + HOST + '\' failed to join domain \'' + d + '\' from its current workgroup \'WORKGROUP\' with following error message: ' + m, 'OperationStopped: (' + HOST + ':String) [Add-Computer], InvalidOperationException', 'FailToJoinDomainFromWorkgroup,' + CLASS('Add-Computer')); };
    if (d === null) return ['(The practice PC’s Add-Computer joins a domain: `Add-Computer -DomainName office.example`.)'];
    needAdmin5(el, ctx, 'Computer \'' + HOST + '\' failed to join domain \'' + d + '\' from its current workgroup \'WORKGROUP\' with following error message: Access is denied.');
    if (pc.dom) ctx.stop(el, 'Cannot add computer \'' + HOST + '\' to domain \'' + d + '\' because it is already in that domain.', 'InvalidOperation: (' + HOST + ':String) [Add-Computer], InvalidOperationException', 'AddComputerToSameDomain,' + CLASS('Add-Computer'));
    if (!/^(office\.example|office)$/i.test(d) || pc.reach(DCIP) === 'fail' || !pc.net.cable) bad('The specified domain either does not exist or could not be contacted.');
    if (b.OUPath !== undefined && !/^OU=PCs,DC=office,DC=example$/i.test(cell(b.OUPath))) bad('The system cannot find the file specified.');
    pc.joining = true; if (b.NewName !== undefined) pc.newName = cell(b.NewName).toUpperCase();
    var note = '(A window asks who may do this. The practice PC fills in the domain administrator, OFFICE\\ITAdmin.)';
    return b.Restart ? [note, pc.restart()] : [note, LATER()];
  });
  var restart4 = PC.prototype.restart;
  PC.prototype.restart = function (later) {
    var out = restart4.call(this, later), more = [];
    if (this.newName) { this.rehost(this.newName); more.push('Its name is now ' + this.newName + '.'); this.newName = null; }
    if (this.joining) { this.joining = null; this.dom = { users: adUsers(), logs: dcLogs() }; this.cat = 'DomainAuthenticated'; more.push('It’s in the domain, and you sign in as OFFICE\\ITAdmin.'); }
    if (this.bootseq) {
      this.bootseq = false; this.memRuns++; more.unshift('Before Windows starts, Windows Memory Diagnostic tests the memory. On a real PC that can take a quarter of an hour or more.');
      var t = TODAY + ' 09:42:18', bad = this.memBad, msg = 'The Windows Memory Diagnostic tested the computer\'s memory and detected ' + (bad ? 'hardware errors. To identify and repair the hardware faults, contact the computer manufacturer' : 'no errors');
      this.logs.System.unshift([t, bad ? 1202 : 1201, bad ? 2 : 4, MDP, msg], [t, bad ? 1102 : 1101, bad ? 2 : 4, MDP, msg]);
    }
    return more.length ? out.replace(/\)$/, ' ' + more.join(' ') + ')') : out;
  };

  /* ── the office's own files, and the set-up directions Level 5 adds ── */
  var TICKETS5 = 'Number,From,Subject,Impact,Urgency,Priority,Status,Hours\n1184,Jo,Till printer prints blank,High,High,1,Open,3\n1185,Sam,Second monitor flickers,Low,Medium,4,Open,26\n1186,Priya,New starter: laptop and account,Medium,Medium,3,Open,20\n1187,Sam,PC restarts by itself,Medium,High,2,Open,9\n1188,Jo,Forgotten password,Low,High,3,Closed,1\n1189,Alex,Cannot open the rota,Medium,High,2,Closed,2\n1190,Jo,Card machine offline,High,High,1,Closed,1\n1191,Sam,Asks for a larger mouse,Low,Low,4,Open,51\n';
  var STARTERS5 = 'First,Last,Team,PC\nPriya,Shah,Accounts Team,OFFICE-PC17\nLeon,Marsh,Front Desk,OFFICE-PC18\nWen,Li,Accounts Team,OFFICE-PC19\n';
  var PCS5 = 'PC,User,Serial,Warranty\nOFFICE-PC14,Sam,H9WRC63,2028-03-14\nOFFICE-PC15,Alex,B2LK8T3,2026-09-30\nOFFICE-PC16,Wen,D4FHN72,2027-06-02\nRECEPTION-PC,Jo,7QX4M93,2025-11-21\n';
  PC.prototype.dir5 = function (line) {
    var m, me = this;
    if (line === '@it') { var t = '08/12/2026  16:40'; this.c.k.it = D('IT', [T('tickets.csv', TICKETS5, t), T('starters.csv', STARTERS5, t), T('pcs.csv', PCS5, t), T('office-apps.json', appJson([['7zip.7zip'], ['VideoLAN.VLC'], ['Notepad++.Notepad++'], ['Greenshot.Greenshot']]), t)], { t: t }); return true; }
    if (line === '@fleet') { this.mkFleet(); return true; }
    if (line === '@crash') { this.crash(); this.memBad = true; return true; }
    if (line === '@disk failing') { this.disk = 'bad'; this.logs.System.unshift(['09/12/2026 09:02:44', 7, 2, 'disk', 'The device, \\Device\\Harddisk0\\DR0, has a bad block.'], ['09/12/2026 09:02:41', 7, 2, 'disk', 'The device, \\Device\\Harddisk0\\DR0, has a bad block.']); return true; }
    if ((m = /^@app\s+(\S+)(?:\s+(\S+))?$/.exec(line))) { this.apps[m[1]] = m[2] || catOf(m[1])[2]; return true; }
    if (line === '@leaver') { this.dom.users.alex = { sam: 'Alex', name: 'Alex Reid', given: 'Alex', sur: 'Reid', dn: 'CN=Alex Reid,OU=Staff,' + DOMDN, rid: 1106, enabled: true, upn: 'alex@' + DOMAIN, guid: '5e2b7c90-4d16-4f3a-a8e7-6c1f0b9d2e48', locked: false, pw: 'Moss5Kettle', must: false, last: dt('08/12/2026 17:01:55') }; return true; }
    if (line === '@newpc') { this.rehost(NEWPC); this.fresh = true; this.apps = {}; return true; }
    return false;
  };
  var dir4_ = PC.prototype.dir4;
  PC.prototype.dir4 = function (line) { return dir4_.call(this, line) || this.dir5(line); };

  /* The programs Level 5 adds to Command Prompt and PowerShell. */
  ALIAS.group = 'Group-Object'; ALIAS.ipcsv = 'Import-Csv'; ALIAS.epcsv = 'Export-Csv'; ALIAS.icm = 'Invoke-Command';
  L4CMD.winget = 'winget'; L4CMD.bcdedit = 'bcdedit';
  NATIVE = new RegExp(NATIVE.source.replace('|firewall\\.cpl)', '|firewall\\.cpl|mdsched|perfmon)'), 'i');
  SYN['Import-Csv'] = 'Creates table-like custom objects from the items in a character-separated value (CSV) file.'; SYN['Export-Csv'] = 'Converts objects into a series of character-separated value (CSV) strings and saves the strings to a file.';
  SYN['Group-Object'] = 'Groups objects that contain the same value for specified properties.'; SYN['Get-Date'] = 'Gets the current date and time.'; SYN['Invoke-Command'] = 'Runs commands on local and remote computers.';
  SYN['Rename-Computer'] = 'Renames a computer.'; SYN['Add-Computer'] = 'Add the local computer to a domain or workgroup.'; SYN['Get-PhysicalDisk'] = 'Gets a list of all PhysicalDisk objects visible across any available Storage Management Providers, or optionally a filtered list.';
  var PSMAN5 = {
    'winget search': 'winget search zip: find programs winget can install, with their IDs', 'winget list': 'winget list: what’s installed on this PC, and any newer versions', 'winget install': 'winget install --id VideoLAN.VLC -e: install a program by its exact ID',
    'winget upgrade': 'winget upgrade: which programs have newer versions\nwinget upgrade --all  install them all', 'winget uninstall': 'winget uninstall --id Valve.Steam -e: remove a program', 'winget export': 'winget export -o apps.json: save the list of programs to a file', 'winget import': 'winget import -i apps.json: install every program in a list',
    'Import-Csv': 'Import-Csv starters.csv: read a CSV file, one object for each row', 'Export-Csv': 'Export-Csv report.csv -NoTypeInformation: save objects as a CSV file, which Excel opens', 'Group-Object': 'Group-Object Priority: count the objects that share a value\n-NoElement  only the counts',
    'Get-Date': 'Get-Date: the date and time\nGet-Date -Format yyyy-MM-dd  laid out your way\n(Get-Date).AddDays(-7)  a week ago', 'Invoke-Command': 'Invoke-Command -ComputerName RECEPTION-PC -ScriptBlock { ... }: run commands on other PCs\n$using:name  carries one of your variables there',
    'Get-PhysicalDisk': 'Get-PhysicalDisk: each drive, and whether it says it’s healthy', 'Get-StorageReliabilityCounter': 'Get-PhysicalDisk | Get-StorageReliabilityCounter: the drive’s wear, temperature and read errors. Needs an administrator', bcdedit: 'bcdedit /bootsequence \'{memdiag}\': test the memory at the next restart. Needs an administrator',
    'Rename-Computer': 'Rename-Computer -NewName OFFICE-PC17: a new name, from the next restart. Needs an administrator', 'Add-Computer': 'Add-Computer -DomainName office.example -NewName OFFICE-PC17: join the domain, with a new name, from the next restart',
    'New-ADUser': 'New-ADUser @new: make a domain account. It’s disabled until it has a password and Enable-ADAccount switches it on', 'Enable-ADAccount': 'Enable-ADAccount -Identity Priya: switch a domain account on', 'Disable-ADAccount': 'Disable-ADAccount -Identity Alex: switch a domain account off, keeping everything in it',
    'Add-ADGroupMember': 'Add-ADGroupMember -Identity "Front Desk" -Members Leon: put someone in a group', 'Get-ADGroupMember': 'Get-ADGroupMember "Front Desk": who’s in a group', 'Get-ADPrincipalGroupMembership': 'Get-ADPrincipalGroupMembership Alex: every group someone is in', 'Remove-ADGroupMember': 'Remove-ADGroupMember -Identity "Front Desk" -Members Alex: take someone out of a group'
  };
  keys(PSMAN5).forEach(function (k) { PSMAN[k] = PSMAN5[k]; });

  /* What Level 5 adds to where the PC ends up, and what's said when it isn't where it should be. */
  var shape5 = function (sim) {
    var ad = null, fl = null;
    if (sim.dom) { ad = {}; keys(sim.dom.users).forEach(function (k) { var u = sim.dom.users[k]; ad[k] = { n: u.given || u.sam, sam: u.sam, on: u.enabled, name: u.name, upn: u.upn, dn: u.dn, gr: groupsOf5(u).slice().sort() }; }); }
    if (sim.fleet) { fl = {}; keys(sim.fleet).forEach(function (n) { var p = sim.fleet[n]; fl[n] = { fw: { Domain: p.fw.Domain, Private: p.fw.Private, Public: p.fw.Public }, ups: p.mp.ups, svc: keys(p.svc).filter(function (k) { return p.svc[k].on; }).join(' '), boots: p.sys.boots }; }); }
    return { ad5: ad, fleet: fl, apps: JSON.parse(JSON.stringify(sim.apps)), pcname: sim.name, newName: sim.newName, joining: !!sim.joining, bootseq: sim.bootseq, memRuns: sim.memRuns };
  };
  var differ5 = function (got, want, start) {
    var k, g, w, i;
    if (!!got.ad5 !== !!want.ad5) return want.ad5 ? got.joining ? 'The PC joins the domain at its next restart: `Restart-Computer`.' : 'The PC isn’t in the domain yet. `Add-Computer -DomainName office.example` joins it, and a restart finishes the job.' : 'The PC joined the domain, and that wasn’t asked for yet.';
    if (got.pcname !== want.pcname) return got.newName === want.pcname ? 'The new name takes effect at the next restart: `Restart-Computer`.' : 'The PC should be called ' + want.pcname + ', and it’s called ' + (got.newName || got.pcname) + '. `Rename-Computer -NewName ' + want.pcname + '` changes it, or `Add-Computer` with `-NewName`.';
    if (got.newName !== want.newName || got.joining !== want.joining) return 'Something is waiting for a restart that this step didn’t ask for, or something asked for isn’t waiting. Read the question again: what should change at the next restart?';
    if (got.memRuns !== want.memRuns) return got.bootseq ? 'The memory test is booked, and it runs at the next restart: `Restart-Computer`.' : want.memRuns > got.memRuns ? 'The memory hasn’t been tested yet. `bcdedit /bootsequence \'{memdiag}\'` books the test for the next restart.' : 'The memory was tested, and this step didn’t ask for that.';
    if (got.bootseq !== want.bootseq) return want.bootseq ? 'The memory test isn’t booked yet: `bcdedit /bootsequence \'{memdiag}\'`.' : 'A memory test is still booked for the next restart, and this step didn’t ask for one.';
    if (want.ad5) {
      for (k in want.ad5) { w = want.ad5[k]; if (!got.ad5[k]) return start.ad5 && start.ad5[k] ? w.n + '’s domain account has gone, and it should still be there.' : 'There’s no account called ' + w.sam + ' in the domain yet. On DC01, `New-ADUser` makes one.'; }
      for (k in got.ad5) if (!want.ad5[k]) return 'There’s an account called ' + got.ad5[k].sam + ' in the domain that wasn’t asked for.';
      for (k in want.ad5) {
        w = want.ad5[k]; g = got.ad5[k];
        if (g.name !== w.name) return w.sam + '’s Name should be ' + w.name + ', and it’s ' + g.name + '.';
        if (low(g.dn) !== low(w.dn)) return w.sam + '’s account is in the wrong place. Its -Path should be ' + w.dn.replace(/^CN=[^,]+,/, '') + '.';
        if (low(g.upn || '') !== low(w.upn || '')) return w.sam + '’s UserPrincipalName should be ' + w.upn + '.';
        for (i = 0; i < w.gr.length; i++) if (g.gr.indexOf(w.gr[i]) < 0) return w.n + ' should be in the domain group ' + w.gr[i] + ': `Add-ADGroupMember -Identity "' + w.gr[i] + '" -Members ' + w.sam + '`.';
        for (i = 0; i < g.gr.length; i++) if (w.gr.indexOf(g.gr[i]) < 0) return w.n + ' shouldn’t be in the domain group ' + g.gr[i] + '.';
      }
    }
    if (want.fleet && got.fleet) for (k in want.fleet) {
      w = want.fleet[k]; g = got.fleet[k];
      for (i = 0; i < PROFILES.length; i++) if (g.fw[PROFILES[i]] !== w.fw[PROFILES[i]]) return w.fw[PROFILES[i]] ? k + '’s firewall is still off for the ' + PROFILES[i] + ' profile.' : k + '’s firewall was turned off for the ' + PROFILES[i] + ' profile, which leaves it open.';
      if ((g.ups > 0) !== (w.ups > 0)) return w.ups ? k + '’s Defender signatures haven’t been updated.' : k + '’s Defender signatures were updated, and this step only looks.';
      if (g.svc !== w.svc) return 'The services running on ' + k + ' aren’t the ones that should be.';
      if (g.boots !== w.boots) return k + (w.boots > g.boots ? ' hasn’t been restarted yet.' : ' was restarted, and somebody may be working on it.');
    }
    for (k in want.apps) if (got.apps[k] !== want.apps[k]) return !got.apps[k] ? catOf(k)[0] + ' isn’t installed. `winget install --id ' + k + ' -e` installs it.' : got.apps[k] === catOf(k)[2] ? catOf(k)[0] + ' was upgraded, and this step didn’t ask for that.' : catOf(k)[0] + ' is still version ' + got.apps[k] + '. `winget upgrade --id ' + k + ' -e` brings it up to date.';
    for (k in got.apps) if (!want.apps[k]) return catOf(k)[0] + (start.apps[k] ? ' is still installed. `winget uninstall --id ' + k + ' -e` removes it.' : ' was installed, and it wasn’t asked for.');
    return '';
  };
  var differ5b = function (got, want) {      // once Level 4 has had its say about passwords: the account switched on or off comes last
    var k; if (want.ad5 && got.ad5) for (k in want.ad5) if (got.ad5[k] && got.ad5[k].on !== want.ad5[k].on) return want.ad5[k].on ? want.ad5[k].n + '’s account is still disabled. Once it has a password, `Enable-ADAccount -Identity ' + want.ad5[k].sam + '` switches it on.' : want.ad5[k].n + '’s account should be switched off: `Disable-ADAccount -Identity ' + want.ad5[k].sam + '`.';
    return '';
  };

  /* ════════════ PowerShell as a language (the PowerShell course) ════════════
     What a course in the language itself needs on top of IT support's: text and its methods, slices, types, `Get-Member`, `$Matches`,
     time spans, the file cmdlets with wildcards, pipeline input, -Recurse and -WhatIf, aliases, and help pages with examples. It is
     Windows PowerShell 5.1 throughout, the one that comes with Windows. Set-ups: @files (a full Downloads folder), @text (a file with
     words in it), and @script name.ps1 (the learner's code is that script, and Run runs it). */

  /* ── errors in an expression ── shown against the statement, or the part of it after the = */
  function exprErr(ctx, msg, cat, fq) {
    var s = ctx.st || {}, v = s.val && s.val[0] && s.val[0].at !== undefined ? s.val : s.els && !s.els.length ? null : s.k === 'pipe' ? s.els : null, at = v ? v[0].at : s.at || 0, last = v && v[v.length - 1], end = last && last.end ? last.end : ctx.src.length;
    var e9 = new PsErr(psErrText(ctx, Math.min(at, ctx.src.length), end, '', msg, cat, fq)); e9.raw9 = msg; return e9;
  }
  var INV = 'InvalidOperation: (:) [], RuntimeException', INVARG = 'InvalidArgument: (:) [], RuntimeException';

  /* ── types ── */
  function typeName(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') return 'System.String';
    if (typeof v === 'number') return Number.isInteger(v) ? (Math.abs(v) > 2147483647 ? 'System.Int64' : 'System.Int32') : 'System.Double';
    if (typeof v === 'boolean') return 'System.Boolean';
    if (Array.isArray(v)) return 'System.Object[]';
    if (v._hash) return v._ordered ? 'System.Collections.Specialized.OrderedDictionary' : 'System.Collections.Hashtable';
    if (v._d !== undefined) return 'System.DateTime';
    if (v._e !== undefined) return 'System.Enum';
    if (v.k === 'sb') return 'System.Management.Automation.ScriptBlock';
    if (v._t === 'System.IO.FileSystemInfo') return v.x.PSIsContainer ? 'System.IO.DirectoryInfo' : 'System.IO.FileInfo';
    return isObj(v) ? v._t : 'System.Object';
  }
  var BASE6 = { 'System.String': 'System.Object', 'System.Object[]': 'System.Array', 'System.IO.FileInfo': 'System.IO.FileSystemInfo', 'System.IO.DirectoryInfo': 'System.IO.FileSystemInfo', 'System.Diagnostics.Process': 'System.ComponentModel.Component', 'System.ServiceProcess.ServiceController': 'System.ComponentModel.Component' };
  ['Int32', 'Int64', 'Double', 'Boolean', 'DateTime', 'TimeSpan', 'Enum'].forEach(function (n) { BASE6['System.' + n] = 'System.ValueType'; });
  TYPES['System.Version'] = { table: [['Major', 5, 'L', 'Major'], ['Minor', 5, 'L', 'Minor'], ['Build', 5, 'L', 'Build'], ['Revision', 8, 'L', 'Revision']] };
  TYPES['System.RuntimeType'] = { table: [['IsPublic', 8, '', 'IsPublic'], ['IsSerial', 8, '', 'IsSerial'], ['Name', 40, '', 'Name'], ['BaseType', null, '', 'BaseType']] };
  var typeObj = function (v) { var f = typeName(v), o = obj('System.RuntimeType', { IsPublic: true, IsSerial: !/Process$|Controller$/.test(f), Name: f.split('.').pop(), BaseType: BASE6[f] || 'System.Object', FullName: f, Namespace: f.split('.').slice(0, -1).join('.') }); o.str = f; return o; };
  var SHORT6 = { int: 'System.Int32', int32: 'System.Int32', long: 'System.Int64', int64: 'System.Int64', double: 'System.Double', string: 'System.String', bool: 'System.Boolean', boolean: 'System.Boolean', datetime: 'System.DateTime', timespan: 'System.TimeSpan', hashtable: 'System.Collections.Hashtable', array: 'System.Object[]', object: 'System.Object', pscustomobject: PSCO, 'io.fileinfo': 'System.IO.FileInfo', 'io.directoryinfo': 'System.IO.DirectoryInfo' };
  function is6(v, e, ctx) {
    var want = SHORT6[e.t] || (/^system\./.test(e.t) ? e.t : 'system.' + e.t);
    if (e.op === 'as') { try { return cast6(v, e.t, ctx, e.many); } catch (x) { if (x instanceof PsErr) return null; throw x; } }
    var yes = v !== null && v !== undefined && (want === 'System.Object' || low(e.many ? 'System.Object[]' : want) === low(typeName(v)));
    return e.op === 'is' ? yes : !yes;
  }
  /* A number from anything, or PowerShell's error if it can't be one. */
  function num6(v, ctx, t) {
    if (v && v._d !== undefined) return js5(v).getTime();
    var n = num(v); if (!isNaN(n)) return n;
    throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "System.' + (t || 'Int32') + '". Error: "Input string was not in a correct format."', INVARG, 'InvalidCastFromStringTo' + (t === 'Double' ? 'DoubleOrSingle' : 'Integer'));
  }
  var even6 = function (x) { var r = Math.round(x); return Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : r; };      // a half goes to the even number, as .NET rounds
  function cast6(v, t, ctx, many) {
    if (many) return flat(v).map(function (x) { return cast6(x, t, ctx); });
    if (t === 'pscustomobject') return custom5(v);
    if (t === 'ordered') { if (v && v._hash) Object.defineProperty(v, '_ordered', { value: true, enumerable: false }); return v; }
    if (t === 'datetime') { var d = date5(v); if (!d && cell(v) !== '' && !/^\s*[a-z]/i.test(cell(v))) throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "System.DateTime". Error: "String was not recognized as a valid DateTime."', INVARG, 'InvalidCastParseTargetInvocation'); if (!d) throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "System.DateTime". Error: "The string was not recognized as a valid DateTime. There is an unknown word starting at index 0."', INVARG, 'InvalidCastParseTargetInvocation'); return d; }
    if (/^(int|int32|int64|long)$/.test(t)) return even6(num6(v, ctx, /64|long/.test(t) ? 'Int64' : 'Int32'));
    if (/^(double|decimal|single|float)$/.test(t)) return num6(v, ctx, 'Double');
    if (t === 'string') return str(v);
    if (t === 'version' || t === 'system.version') { if (v === null || v === undefined || v && v._t === 'System.Version') return v; var vn = ver9(cell(v)); if (!vn) throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "System.Version". Error: "' + (/^[\d]*$/.test(cell(v)) || cell(v).split('.').length > 4 || cell(v).indexOf('.') < 0 ? 'Version string portion was too short or too long.' : 'Input string was not in a correct format.') + '"', INVARG, 'InvalidCastParseTargetInvocation'); return vn; }
    if (t === 'bool' || t === 'boolean') return truthy(v);
    if (t === 'array') return flat(v);
    if (t === 'char') return typeof v === 'number' ? String.fromCharCode(v) : str(v).charAt(0);
    return v;
  }

  /* ── + - * / % ── text joins and repeats, lists grow, dates have days added, and the left side decides which */
  var OPN = { '+': 'op_Addition', '-': 'op_Subtraction', '*': 'op_Multiply', '/': 'op_Division', '%': 'op_Modulus' };
  function sum6(op, a, b, ctx) {
    if (a && a._d !== undefined && (op === '-' || op === '+')) {
      if (op === '-' && b && b._d !== undefined) return span6((js5(a) - js5(b)) / 1000);
      if (b && b._t === 'System.TimeSpan') return of5(new Date(js5(a).getTime() + (op === '-' ? -1 : 1) * b.p.TotalSeconds * 1000));
    }
    if (op === '+') {
      if (Array.isArray(a)) return a.concat(b === null || b === undefined ? [null] : b);
      if (typeof a === 'string') { ctx.pc.work9 += 1e-9 * a.length; return a + str(b); }
      if (a === null || a === undefined) return b;
      if (a._hash && b && b._hash) { var h = hashOf(a); hashKeys(b).forEach(function (k) { setKey6(h, k, b[low(k)]); }); return h; }
    }
    if (op === '*' && typeof a === 'string') return new Array(Math.max(0, num6(b, ctx)) + 1).join(a);
    if (op === '*' && Array.isArray(a)) { var out = [], k = num6(b, ctx); while (k-- > 0) out = out.concat(a); return out; }
    if (Array.isArray(a) || (a && typeof a === 'object' && a._e === undefined && !(a._t === undefined && !a._hash))) throw exprErr(ctx, 'Method invocation failed because [' + typeName(a) + '] does not contain a method named \'' + OPN[op] + '\'.', 'InvalidOperation: (' + OPN[op] + ':String) [], RuntimeException', 'MethodNotFound');
    a = num6(a, ctx); b = num6(b, ctx);
    if ((op === '/' || op === '%') && b === 0) throw exprErr(ctx, 'Attempted to divide by zero.', 'NotSpecified: (:) [], RuntimeException', 'RuntimeException');
    return op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? a / b : a % b;
  }
  function span6(sec) {
    var s = Math.abs(sec), g = sec < 0 ? -1 : 1, d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), q = Math.round(s % 60);
    var o = obj('System.TimeSpan', { Days: g * d, Hours: g * h, Minutes: g * m, Seconds: g * q, Milliseconds: 0, Ticks: sec * 1e7, TotalDays: sec / 86400, TotalHours: sec / 3600, TotalMinutes: sec / 60, TotalSeconds: sec, TotalMilliseconds: sec * 1000 });
    o.str = (sec < 0 ? '-' : '') + (d ? d + '.' : '') + two(h) + ':' + two(m) + ':' + two(q); return o;
  }

  /* ── hash tables ── */
  function setKey6(h, k, v) { h[low(cell(k))] = v; if (h._names && !h._names[low(cell(k))]) h._names[low(cell(k))] = cell(k); }
  function hashOf(from) { var h = { _hash: true }; Object.defineProperty(h, '_names', { value: {}, enumerable: false }); if (from) hashKeys(from).forEach(function (k) { setKey6(h, k, from[low(k)]); }); return h; }
  /* $Matches: 0 for all of it, then each pair of brackets. A named group goes by its name, and the numbers count only the rest. */
  function matches6(text, re, cs, ctx) {
    var m = re6(re, cs ? '' : 'i').exec(text), h = hashOf(), groups = [], next = 1; if (!m) return;
    re.replace(/\\.|\[(?:\\.|[^\]])*\]|\(\?<(\w+)>|\((?!\?)/g, function (g, name) { if (name) groups.push(name); else if (g === '(') groups.push(String(next++)); return g; });
    m.forEach(function (x, j) { if (x !== undefined) setKey6(h, j ? groups[j - 1] || String(j) : '0', x); }); ctx.scope.set('matches', h);
  }
  function psVersion6() { var h = hashOf(), v = '5.1.26100.' + VER.split('.')[3], n = v.split('.').map(Number), o = obj('System.Version', { Major: n[0], Minor: n[1], Build: n[2], Revision: n[3] }); o.str = v; [['PSVersion', o], ['PSEdition', 'Desktop'], ['PSCompatibleVersions', ['1.0', '2.0', '3.0', '4.0', '5.0', v]], ['BuildVersion', '10.0.26100.' + VER.split('.')[3]], ['CLRVersion', '4.0.30319.42000'], ['WSManStackVersion', '3.0'], ['PSRemotingProtocolVersion', '2.3'], ['SerializationVersion', '1.1.0.1']].forEach(function (x) { setKey6(h, x[0], x[1]); }); return h; }

  /* ── $x[...] ── one item, several, or a run of them; a negative number counts back from the end */
  function index6(v, ix, ctx) {
    if (v === null || v === undefined) throw exprErr(ctx, 'Cannot index into a null array.', INV, 'NullArray');
    if (v._hash) { var one_ = function (k) { var x = v[low(cell(k))]; return x === undefined ? null : x; }; return Array.isArray(ix) ? ix.map(one_) : one_(ix); }
    var list = Array.isArray(v) ? v : typeof v === 'string' ? v.split('') : [v];
    var get = function (k) { var n = num6(k, ctx); return list[n < 0 ? list.length + n : n]; };
    if (Array.isArray(ix)) return ix.map(get).filter(function (x) { return x !== undefined; });
    var got = get(ix); return got === undefined ? null : got;
  }

  /* ── .Method() ── */
  var chars6 = function (args) { return args.length ? args.map(str).join('') : ' \t\r\n'; };
  var trim6 = function (v, set, left, right) { var a = 0, b = v.length; if (left) while (a < b && set.indexOf(v.charAt(a)) >= 0) a++; if (right) while (b > a && set.indexOf(v.charAt(b - 1)) >= 0) b--; return v.slice(a, b); };
  var STR6 = {
    toupper: function (v) { return v.toUpperCase(); }, tolower: function (v) { return v.toLowerCase(); },
    trim: function (v, a) { return trim6(v, chars6(a), 1, 1); }, trimstart: function (v, a) { return trim6(v, chars6(a), 1, 0); }, trimend: function (v, a) { return trim6(v, chars6(a), 0, 1); },
    contains: function (v, a) { return v.indexOf(str(a[0])) >= 0; }, startswith: function (v, a) { return v.indexOf(str(a[0])) === 0; }, endswith: function (v, a) { var t = str(a[0]); return t === '' || v.slice(-t.length) === t; },
    indexof: function (v, a) { return v.indexOf(str(a[0]), a.length > 1 ? num(a[1]) : 0); }, lastindexof: function (v, a) { return v.lastIndexOf(str(a[0])); },
    replace: function (v, a) { return v.split(str(a[0])).join(str(a[1])); },
    split: function (v, a) { var set = a.length ? str(a[0]) : ' \t\r\n', out = [], cur = '', j; for (j = 0; j < v.length; j++) if (set.indexOf(v.charAt(j)) >= 0) { out.push(cur); cur = ''; } else cur += v.charAt(j); out.push(cur); return out; },      // 5.1 splits at any one of the characters given
    padleft: function (v, a) { var c = a.length > 1 ? str(a[1]) : ' ', n = num(a[0]); while (v.length < n) v = c + v; return v; }, padright: function (v, a) { var c = a.length > 1 ? str(a[1]) : ' ', n = num(a[0]); while (v.length < n) v += c; return v; },
    tochararray: function (v) { return v.split(''); }, equals: function (v, a) { return v === a[0]; }, compareto: function (v, a) { var c = order(v, str(a[0]), false); return c; }, clone: function (v) { return v; },
    substring: function (v, a, bad) { var f = num(a[0]), n = a.length > 1 ? num(a[1]) : v.length - f; if (f > v.length || f < 0) throw bad('startIndex cannot be larger than length of string.\nParameter name: startIndex'); if (f + n > v.length) throw bad('Index and length must refer to a location within the string.\nParameter name: length'); return v.substr(f, n); },
    insert: function (v, a) { return v.slice(0, num(a[0])) + str(a[1]) + v.slice(num(a[0])); }, remove: function (v, a) { return v.slice(0, num(a[0])) + (a.length > 1 ? v.slice(num(a[0]) + num(a[1])) : ''); }
  };
  var ACTS6 = /^(delete|copyto|moveto|kill|start|stop|restart|refresh|close|waitforexit|open|opentext|encrypt|decrypt|create|getfiles|getdirectories)$/;
  function method(v, name, args, e, ctx) {
    var m = low(name), d, call = function (w) { return function (msg) { var x = exprErr(ctx, 'Exception calling "' + name + '" with "' + args.length + '" argument(s): "' + msg + '"', 'NotSpecified: (:) [], MethodInvocationException', w); x.msg = 'Exception calling "' + name + '" with "' + args.length + '" argument(s): "' + msg + '"'; return x; }; };
    if (v === null || v === undefined) throw exprErr(ctx, 'You cannot call a method on a null-valued expression.', INV, 'InvokeMethodOnNull');
    if (m === 'gettype') return typeObj(v);
    if (v._d !== undefined && (d = dateMethod5(v, m, args)) !== undefined) return d;
    if (typeof v === 'string' && STR6[m]) return STR6[m](v, args, call('ArgumentOutOfRangeException'));
    if (v._hash) {
      if (m === 'containskey' || m === 'contains') return v[low(cell(args[0]))] !== undefined && low(cell(args[0])) !== '_hash';
      if (m === 'containsvalue') return hashKeys(v).some(function (k) { return order(v[low(k)], args[0], false) === 0; });
      if (m === 'add') { if (v[low(cell(args[0]))] !== undefined) throw call('ArgumentException')('Item has already been added. Key in dictionary: \'' + (v._names[low(cell(args[0]))] || cell(args[0])) + '\'  Key being added: \'' + cell(args[0]) + '\''); setKey6(v, args[0], args[1]); return []; }
      if (m === 'remove') { delete v[low(cell(args[0]))]; return []; }
      if (m === 'clear') { hashKeys(v).forEach(function (k) { delete v[low(k)]; }); return []; }
      if (m === 'getenumerator') return hashKeys(v).map(function (k) { var o = obj('System.Collections.DictionaryEntry', { Name: k, Value: v[low(k)] }); o.x = { Key: k }; return o; });
    }
    if (Array.isArray(v)) {
      if (m === 'contains') return v.some(function (x) { return order(x, args[0], true) === 0 && typeof x === typeof args[0]; });
      if (m === 'indexof') return v.indexOf(args[0]);
      if ((m === 'foreach' || m === 'where') && args[0] && args[0].k === 'sb') return m === 'where' ? v.filter(function (x) { return truthy(one(each(args[0], ctx, x))); }) : v.reduce(function (out, x) { return out.concat(each(args[0], ctx, x)); }, []);
      if (m === 'add') throw call('NotSupportedException')('Collection was of a fixed size.');
      if (v.length && m !== 'tostring') return v.map(function (x) { return method(x, name, args, e, ctx); });      // each item's own method
    }
    if (m === 'tostring') { if (typeof v === 'number' && args.length) return text5('f', '{0:' + str(args[0]) + '}', [v]); return isObj(v) ? str(v) : cell(v); }
    if (typeof v === 'number' && m === 'equals') return v === args[0];
    if (isObj(v) && ACTS6.test(m)) return MISSING;
    throw exprErr(ctx, 'Method invocation failed because [' + typeName(v) + '] does not contain a method named \'' + name + '\'.', 'InvalidOperation: (' + name + ':String) [], RuntimeException', 'MethodNotFound');
  }
  /* [math]::Round(...) and the like */
  function staticCall(e, ctx) {
    var raw = e.args.map(function (x) { return ev(x, ctx); }), n = low(e.name), t = e.t.replace(/^system\./, '');
    if (t === 'math') {
      if (n === 'pi') return Math.PI;
      var args = raw.map(function (x) { return num6(x, ctx, 'Double'); });
      if (n === 'round') { var d = args[1] || 0, f = Math.pow(10, d), x = +(args[0] * f).toPrecision(15); return +(even6(x) / f).toFixed(d); }
      var one_ = { floor: Math.floor, ceiling: Math.ceil, abs: Math.abs, max: Math.max, min: Math.min, sqrt: Math.sqrt, pow: Math.pow, truncate: Math.trunc }[n]; if (one_) return one_.apply(null, args);
    }
    if (t === 'string') {
      if (n === 'join') return flat(raw.length > 2 ? raw.slice(1) : raw[1]).map(str).join(str(raw[0]));
      if (n === 'isnullorempty') return raw[0] === null || str(raw[0]) === ''; if (n === 'isnullorwhitespace') return raw[0] === null || str(raw[0]).trim() === '';
      if (n === 'format') return text5('f', str(raw[0]), raw.slice(1)); if (n === 'empty') return '';
    }
    if (t === 'timespan' && /^from(days|hours|minutes|seconds)$/.test(n)) return span6(num(raw[0]) * { d: 86400, h: 3600, m: 60, s: 1 }[n.charAt(4)]);
    if (t === 'datetime') { if (n === 'now') return dt(TODAY + ' ' + NOW + ':22'); if (n === 'today') return dt(TODAY + ' 00:00:00'); if (n === 'minvalue') return dt('01/01/0001 00:00:00'); if (n === 'maxvalue') return dt('31/12/9999 23:59:59'); if (n === 'daysinmonth') return new Date(Date.UTC(num(raw[0]), num(raw[1]), 0)).getUTCDate(); }
    if (/^int(32)?$/.test(t)) { if (n === 'maxvalue') return 2147483647; if (n === 'minvalue') return -2147483648; if (n === 'parse') return num6(raw[0], ctx); }
    return MISSING;
  }

  /* ── Get-Member ── */
  var MEM_T = 'Microsoft.PowerShell.Commands.MemberDefinition';
  var S6 = function (list) { return list.trim().split('\n').map(function (l) { return l.trim().split(' | '); }); };
  var STRMEM = S6('CompareTo | Method | int CompareTo(System.Object value), int CompareTo(string strB), int IComparable.CompareTo(System.Object obj), ...\nContains | Method | bool Contains(string value)\nEndsWith | Method | bool EndsWith(string value), bool EndsWith(string value, System.StringComparison comparisonType), ...\nGetType | Method | type GetType()\n' +
    'IndexOf | Method | int IndexOf(char value), int IndexOf(char value, int startIndex), int IndexOf(string value), ...\nInsert | Method | string Insert(int startIndex, string value)\nPadLeft | Method | string PadLeft(int totalWidth), string PadLeft(int totalWidth, char paddingChar)\nPadRight | Method | string PadRight(int totalWidth), string PadRight(int totalWidth, char paddingChar)\n' +
    'Remove | Method | string Remove(int startIndex, int count), string Remove(int startIndex)\nReplace | Method | string Replace(char oldChar, char newChar), string Replace(string oldValue, string newValue)\nSplit | Method | string[] Split(Params char[] separator), string[] Split(char[] separator, int count), ...\nStartsWith | Method | bool StartsWith(string value), bool StartsWith(string value, System.StringComparison comparisonType), ...\n' +
    'Substring | Method | string Substring(int startIndex), string Substring(int startIndex, int length)\nToLower | Method | string ToLower(), string ToLower(cultureinfo culture)\nToString | Method | string ToString(), string ToString(System.IFormatProvider provider)\nToUpper | Method | string ToUpper(), string ToUpper(cultureinfo culture)\nTrim | Method | string Trim(Params char[] trimChars), string Trim()\n' +
    'TrimEnd | Method | string TrimEnd(Params char[] trimChars)\nTrimStart | Method | string TrimStart(Params char[] trimChars)\nChars | ParameterizedProperty | char Chars(int index) {get;}\nLength | Property | int Length {get;}');
  var FILEMEM = S6('CopyTo | Method | System.IO.FileInfo CopyTo(string destFileName), System.IO.FileInfo CopyTo(string destFileName, bool overwrite)\nDelete | Method | void Delete()\nGetType | Method | type GetType()\nMoveTo | Method | void MoveTo(string destFileName)\nToString | Method | string ToString()\nPSIsContainer | NoteProperty | bool PSIsContainer=False\nCreationTime | Property | datetime CreationTime {get;set;}\n' +
    'DirectoryName | Property | string DirectoryName {get;}\nExists | Property | bool Exists {get;}\nExtension | Property | string Extension {get;}\nFullName | Property | string FullName {get;}\nIsReadOnly | Property | bool IsReadOnly {get;set;}\nLastAccessTime | Property | datetime LastAccessTime {get;set;}\nLastWriteTime | Property | datetime LastWriteTime {get;set;}\nLength | Property | long Length {get;}\nName | Property | string Name {get;}\n' +
    'Mode | CodeProperty | System.String Mode{get=Mode;}\nBaseName | ScriptProperty | System.Object BaseName {get=if ($this.Extension.Length -gt 0){$this.Name.Remove($this.Name.Length - $this.Extension.Length)}else{$this.Name};}');
  var DIRMEM = S6('Create | Method | void Create(), void Create(System.Security.AccessControl.DirectorySecurity directorySecurity)\nDelete | Method | void Delete(), void Delete(bool recursive)\nGetFiles | Method | System.IO.FileInfo[] GetFiles(string searchPattern), System.IO.FileInfo[] GetFiles(), ...\nGetType | Method | type GetType()\nToString | Method | string ToString()\nPSIsContainer | NoteProperty | bool PSIsContainer=True\n' +
    'CreationTime | Property | datetime CreationTime {get;set;}\nExists | Property | bool Exists {get;}\nExtension | Property | string Extension {get;}\nFullName | Property | string FullName {get;}\nLastAccessTime | Property | datetime LastAccessTime {get;set;}\nLastWriteTime | Property | datetime LastWriteTime {get;set;}\nName | Property | string Name {get;}\nMode | CodeProperty | System.String Mode{get=Mode;}\nBaseName | ScriptProperty | System.Object BaseName {get=$this.Name;}');
  var DATEMEM = S6('AddDays | Method | datetime AddDays(double value)\nAddHours | Method | datetime AddHours(double value)\nAddMinutes | Method | datetime AddMinutes(double value)\nAddMonths | Method | datetime AddMonths(int months)\nGetType | Method | type GetType()\nToShortDateString | Method | string ToShortDateString()\nToString | Method | string ToString(), string ToString(string format), ...\n' +
    'Date | Property | datetime Date {get;}\nDay | Property | int Day {get;}\nDayOfWeek | Property | System.DayOfWeek DayOfWeek {get;}\nHour | Property | int Hour {get;}\nMinute | Property | int Minute {get;}\nMonth | Property | int Month {get;}\nYear | Property | int Year {get;}');
  var NUMMEM = function (t) { return S6('CompareTo | Method | int CompareTo(System.Object value), int CompareTo(' + t + ' value), ...\nEquals | Method | bool Equals(System.Object obj), bool Equals(' + t + ' obj), ...\nGetType | Method | type GetType()\nToString | Method | string ToString(), string ToString(string format), ...'); };
  function members6(v) {
    var t = typeName(v), m = { 'System.String': STRMEM, 'System.IO.FileInfo': FILEMEM, 'System.IO.DirectoryInfo': DIRMEM, 'System.DateTime': DATEMEM, 'System.Int32': NUMMEM('int'), 'System.Int64': NUMMEM('long'), 'System.Double': NUMMEM('double'), 'System.Boolean': NUMMEM('bool') }[t];
    if (m) return m;
    if (!isObj(v)) return S6('GetType | Method | type GetType()\nToString | Method | string ToString()');
    var note = v._t === PSCO || /^Selected\./.test(v._t), kind = function (x) { return x === null || x === undefined ? 'object' : typeof x === 'string' ? 'string' : typeof x === 'boolean' ? 'bool' : typeof x === 'number' ? (Number.isInteger(x) ? 'int' : 'double') : x._d !== undefined ? 'datetime' : x._e !== undefined ? 'System.Enum' : Array.isArray(x) ? 'System.Object[]' : 'System.Object'; };
    var acts = { 'System.Diagnostics.Process': ['Kill | Method | void Kill()', 'Refresh | Method | void Refresh()', 'Start | Method | bool Start()', 'WaitForExit | Method | bool WaitForExit(int milliseconds), void WaitForExit()'], 'System.ServiceProcess.ServiceController': ['Refresh | Method | void Refresh()', 'Start | Method | void Start(), void Start(string[] args)', 'Stop | Method | void Stop()'] }[v._t] || [];
    return S6(['GetType | Method | type GetType()', 'ToString | Method | string ToString()'].concat(acts).join('\n')).concat(keys(v.p).map(function (k) { return note ? [k, 'NoteProperty', kind(v.p[k]) + ' ' + k + '=' + (v.p[k] === null ? 'null' : cell(v.p[k]))] : [k, 'Property', kind(v.p[k]) + ' ' + k + ' {get;}']; }));
  }
  TYPES[MEM_T] = { custom: function (objs) {
    var runs = []; objs.forEach(function (o) { var r = runs[runs.length - 1]; if (!r || r[0].p.TypeName !== o.p.TypeName) runs.push(r = []); r.push(o); });
    return runs.map(function (r) {
      var w = ['Name', 'MemberType'].map(function (k) { return r.reduce(function (m, o) { return Math.max(m, o.p[k].length); }, k.length); }), room = WRAP - w[0] - w[1] - 2;
      return '\n\n   TypeName: ' + r[0].p.TypeName + '\n\n' + table(r, [{ label: 'Name', get: function (o) { return o.p.Name; } }, { label: 'MemberType', get: function (o) { return o.p.MemberType; }, right: false }, { label: 'Definition', get: function (o) { var d = o.p.Definition; return d.length > room ? d.slice(0, room - 3) + '...' : d; } }], true) + '\n\n';
    }).join('');
  } };
  def('Get-Member', 'u', { pos: ['Name'], named: ['InputObject', 'MemberType', 'View'], sw: ['Static', 'Force'] }, function (el, ctx, input, piped) {
    var b = bind(el, this.spec, ctx), list = b.InputObject !== undefined ? [b.InputObject] : input, seen = [], out = [];
    if (!list.length) { ctx.error(el, 'You must specify an object for the Get-Member cmdlet.', 'CloseError: (:) [Get-Member], InvalidOperationException', 'NoObjectInGetMember,' + CLASS('Get-Member')); return []; }
    if (b.Static) return ['(The practice PC’s Get-Member lists what an object has, and not its type’s static members.)'];
    var kinds = b.MemberType === undefined ? null : names(b.MemberType).map(low), hit = function (k) { k = low(k); return !kinds || kinds.some(function (x) { return x === k || x === 'all' || (x === 'properties' && /property$/.test(k)) || (x === 'methods' && /method$/.test(k)); }); };
    list.forEach(function (v) {
      var t = typeName(v); if (v === null || seen.indexOf(t) >= 0) return; seen.push(t);
      members6(v).filter(function (m) { return !(dead7(v) && m[1] === 'Method' && !/^(GetType|ToString)$/.test(m[0])) && hit(m[1]) && (b.Name === undefined || names(b.Name).some(function (n) { return wildRe(n).test(m[0]); })); })
        .sort(function (x, y) { return x[1] !== y[1] ? (x[1] < y[1] ? -1 : 1) : low(x[0]) < low(y[0]) ? -1 : 1; })
        .forEach(function (m) { var o = obj(MEM_T, { TypeName: t, Name: m[0], MemberType: m[1], Definition: m.slice(2).join(' | ') }); o.str = o.p.Definition; out.push(o); });
    });
    return piped ? out : out.concat(out.length ? ['(The practice PC lists the members you’re likely to use. A real PC lists more.)'] : []);
  });
  ALIAS.gm = 'Get-Member';

  /* ── aliases ── */
  var ALI_T = 'System.Management.Automation.AliasInfo';
  TYPES[ALI_T] = { table: TYPES['System.Management.Automation.CmdletInfo'].table };
  def('Get-Alias', 'u', { pos: ['Name'], named: ['Definition', 'Exclude', 'Scope'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), all = keys(ALIAS).sort(), out = [], full = function (k) { return (CMDLETS[low(ALIAS[k])] || { name: ALIAS[k] }).name; };
    var info = function (k) { return obj(ALI_T, { CommandType: 'Alias', Name: k, Shown: k + ' -> ' + full(k), Definition: full(k), Version: '', Source: '' }); };
    var ask = b.Definition !== undefined ? names(b.Definition) : names(b.Name === undefined ? '*' : b.Name), by = b.Definition !== undefined ? 'definition' : 'name';
    ask.forEach(function (n) {
      var hit = all.filter(function (k) { return wildRe(n).test(by === 'name' ? k : full(k)); });
      if (!hit.length && !/[*?]/.test(n)) ctx.error(el, 'This command cannot find a matching alias because an alias with the ' + by + ' \'' + n + '\' does not exist.', 'ObjectNotFound: (' + n + ':String) [Get-Alias], ItemNotFoundException', 'ItemNotFoundException,' + CLASS('Get-Alias'));
      out = out.concat(hit.map(info));
    });
    return out;
  });
  ALIAS.gal = 'Get-Alias'; ALIAS.gi = 'Get-Item'; ALIAS.ni = 'New-Item'; ALIAS.sleep = 'Start-Sleep'; ALIAS.sls = 'Select-String'; ALIAS.clc = 'Clear-Content'; ALIAS.gv = 'Get-Variable'; ALIAS.saps = 'Start-Process'; ALIAS.start = 'Start-Process'; ALIAS.compare = 'Compare-Object'; ALIAS.diff = 'Compare-Object'; ALIAS.tee = 'Tee-Object'; ALIAS.iwr = 'Invoke-WebRequest'; ALIAS.curl = 'Invoke-WebRequest'; ALIAS.wget = 'Invoke-WebRequest';

  /* ── files and folders ── */
  /* The things a path names, with * and ? worked out: [{ n: the item, parts: where it is }]. */
  function globs6(pc, path, all) {
    var parts = pc.psParts(path), out, k; if (!parts) return [];
    if (!/[*?]/.test(parts.slice(1).join('\\'))) { var n = pc.node(parts); return n ? [{ n: n, parts: pc.canon(parts) }] : []; }
    out = [{ n: pc.root(parts), parts: [parts[0]] }];
    for (k = 1; k < parts.length; k++) {
      var next = [];
      out.forEach(function (x) {
        if (!x.n || !x.n.d || pc.locked(x.parts)) return;
        if (/[*?]/.test(parts[k])) kids6(pc, x.n, all).filter(function (f) { return wildRe(parts[k]).test(f.n); }).forEach(function (f) { next.push({ n: f, parts: x.parts.concat([f.n]) }); });
        else { var f = x.n.k[low(parts[k])]; if (f) next.push({ n: f, parts: x.parts.concat([f.n]) }); }
      });
      out = next;
    }
    return out;
  }
  function kids6(pc, dir, all) { var l = pc.list(dir, null, all); return l.filter(function (f) { return f.d; }).concat(l.filter(function (f) { return !f.d; })); }      // folders first, then files
  function paths6(input) { return input.map(function (x) { return isObj(x) && x.p.FullName !== undefined ? x.p.FullName : isObj(x) && x.p.Path !== undefined ? cell(x.p.Path) : cell(x); }); }
  /* What a file cmdlet was pointed at: by name, or by what came down the pipe. */
  function aims6(el, ctx, b, input, all) {
    var given = b.LiteralPath !== undefined ? names(b.LiteralPath) : b.Path !== undefined ? names(b.Path) : null, pc = ctx.pc, out = [];
    if (!given) { if (!input.length) { if (el.piped6) return []; throw new PsErr('(PowerShell would ask for the Path here. On the practice PC, give it on the line, such as `' + el.who + ' notes.txt`.)'); } given = paths6(input); }
    given.forEach(function (p) { var hit = globs6(pc, p, all); if (!hit.length && !/[*?]/.test(p)) { var q = pc.psParts(p); pathErr(ctx, el, q ? pc.here(q) : p); } else out = out.concat(hit); });
    return out;
  }
  var item6 = function (pc, x) { var o = pc.itemObj(x.n, x.parts.slice(0, -1)); o.str = o.p.FullName; return o; };
  var stamp6 = function (d) { d.t = TODAY + '  ' + NOW; };
  var fileErr6 = function (ctx, el, msg, cat, what, kind, fq) { ctx.error(el, msg, cat + ': (' + what + ') [' + el.who + '], ' + kind, fq + ',' + CLASS(el.who)); };
  var kindOf6 = function (pc, x) { return pc.here(x.parts) + ':' + (x.n.d ? 'DirectoryInfo' : 'FileInfo'); };
  def('Get-ChildItem', 'm', { pos: ['Path', 'Filter'], named: ['Include', 'Exclude', 'Depth', 'LiteralPath'], sw: ['Force', 'Name', 'Recurse', 'File', 'Directory', 'Hidden'], type: { Path: 'System.String[]', Depth: 'System.UInt32' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, all = !!b.Force || !!b.Hidden, deep = !!b.Recurse || b.Depth !== undefined, most = b.Depth === undefined ? 99 : num(b.Depth), out = [], given = b.LiteralPath !== undefined ? names(b.LiteralPath) : b.Path !== undefined ? names(b.Path) : input.length ? paths6(input) : ['.'];
    var inc = b.Include === undefined ? null : names(b.Include), exc = b.Exclude === undefined ? [] : names(b.Exclude), any = function (l, n) { return l.some(function (w) { return wildRe(w).test(n); }); };
    var keep = function (f, extra) { return (!b.File || !f.d) && (!b.Directory || f.d) && (!b.Hidden || f.h) && (b.Filter === undefined || wildRe(cell(b.Filter) === '*.*' ? '*' : cell(b.Filter)).test(f.n)) && (!extra || wildRe(extra).test(f.n)) && (!inc || any(inc, f.n)) && !any(exc, f.n); };
    var walk = function (dir, parts, depth, base, extra) {
      if (pc.locked(parts)) { fileErr6(ctx, el, 'Access to the path \'' + pc.here(parts) + '\' is denied.', 'PermissionDenied', pc.here(parts) + ':String', 'UnauthorizedAccessException', 'DirUnauthorizedAccessError'); return; }
      var ks = kids6(pc, dir, all); ks.filter(function (f) { return keep(f, extra); }).forEach(function (f) { var o = pc.itemObj(f, parts); if (extra || inc) o.str = o.p.FullName; out.push(b.Name ? base + f.n : o); });
      if (deep && depth < most) ks.filter(function (f) { return f.d; }).forEach(function (f) { walk(f, parts.concat([f.n]), depth + 1, base + f.n + '\\', extra); });
    };
    given.forEach(function (p) {
      var parts = pc.psParts(p), leaf = parts && parts[parts.length - 1], hit;
      if (parts && parts.length > 1 && /[*?]/.test(leaf)) {      // *.txt: what matches here, and with -Recurse in every folder below too
        globs6(pc, pc.here(parts.slice(0, -1)), all).forEach(function (x) { if (!x.n.d) return; if (inc && leaf === '*') walk(x.n, x.parts, 0, '', null); else walk(x.n, x.parts, 0, '', leaf); });
        return;
      }
      hit = globs6(pc, p, all);
      if (!hit.length) { if (!/[*?]/.test(p)) pathErr(ctx, el, parts ? pc.here(parts) : p); return; }
      hit.forEach(function (x) { if (!x.n.d) { if (keep(x.n)) out.push(b.Name ? x.n.n : item6(pc, x)); return; } if (inc && !deep) return; walk(x.n, x.parts, 0, '', null); });      // -Include alone, with no * in the path, finds nothing: 5.1's own surprise
    });
    return out;
  });
  def('Get-Item', 'm', { pos: ['Path'], named: ['LiteralPath', 'Filter', 'Include', 'Exclude'], sw: ['Force'], type: { Path: 'System.String[]' } }, function (el, ctx, input) { var b = bind(el, this.spec, ctx); return aims6(el, ctx, b, input, !!b.Force).map(function (x) { return item6(ctx.pc, x); }); });
  /* The folder a new thing would go in, or an error if there isn't one, or it's out of bounds. */
  function room6(el, ctx, parts, from, fq) {
    var pc = ctx.pc, dir = parts && pc.node(parts.slice(0, -1)), who = from ? kindOf6(pc, from) : parts ? pc.here(parts) + ':String' : ':String';
    if (!dir || !dir.d) { fileErr6(ctx, el, 'Could not find a part of the path' + (from && /^Move/.test(el.who) ? '.' : ' \'' + (parts ? pc.here(parts) : '') + '\'.'), 'WriteError', who, 'DirectoryNotFoundException', from ? (/^Move/.test(el.who) ? 'MoveFileInfoItemIOError' : 'CopyFileInfoItemIOError') : 'NewItemIOError'); return null; }
    if (pc.guarded(parts) || pc.locked(parts)) { fileErr6(ctx, el, 'Access to the path \'' + pc.here(parts) + '\' is denied.', 'PermissionDenied', who, 'UnauthorizedAccessException', fq); return null; }
    return dir;
  }
  var newItem6 = function (el, ctx, path, b) {
    var pc = ctx.pc, parts = pc.psParts(path), was = parts && pc.node(parts), isDir = /^(d|container)/i.test(cell(b.ItemType || '')), where = parts ? pc.here(parts) : path, k, dir;
    if (/^(symb|junc|hard)/i.test(cell(b.ItemType || ''))) return [MISSING];
    if (was && !(b.Force && !(was.d && !isDir))) { if (was.d && isDir) fileErr6(ctx, el, 'An item with the specified name ' + where + ' already exists.', 'ResourceExists', where + ':String', 'IOException', 'DirectoryExist'); else if (was.d) fileErr6(ctx, el, 'Access to the path \'' + where + '\' is denied.', 'PermissionDenied', where + ':String', 'UnauthorizedAccessException', 'NewItemUnauthorizedAccessError'); else fileErr6(ctx, el, 'The file \'' + where + '\' already exists.', 'WriteError', where + ':String', 'IOException', 'NewItemIOError'); return []; }
    var said = []; if (!may6(ctx, b, isDir ? 'Create Directory' : 'Create File', 'Destination: ' + where, said)) return said;
    if (isDir) {
      if (was) return said.concat([item6(pc, { n: was, parts: pc.canon(parts) })]);
      for (k = 2; k <= parts.length; k++) if (!pc.node(parts.slice(0, k))) { dir = room6(el, ctx, parts.slice(0, k), null, 'NewItemUnauthorizedAccessError'); if (!dir) return []; dir.k[low(parts[k - 1])] = D(parts[k - 1], [], { t: TODAY + '  ' + NOW }); stamp6(dir); }      // and any folder above it that's missing
      return said.concat([item6(pc, { n: pc.node(parts), parts: pc.canon(parts) })]);
    }
    dir = room6(el, ctx, parts, null, 'NewItemUnauthorizedAccessError'); if (!dir) return [];
    pc.writeFile(where, b.Value === undefined ? '' : str(b.Value), false); stamp6(dir);
    return said.concat([item6(pc, { n: pc.node(parts), parts: pc.canon(parts) })]);
  };
  def('New-Item', 'm', { pos: ['Path'], named: ['ItemType', 'Name', 'Value'], sw: ['Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), list = b.Path === undefined ? (b.Name !== undefined ? ['.'] : input.length ? paths6(input) : null) : names(b.Path), out = [];
    if (!list) throw new PsErr('(PowerShell would ask for the Path here. On the practice PC, give it on the line, such as `New-Item notes.txt`.)');
    list.forEach(function (p) { out = out.concat(newItem6(el, ctx, b.Name !== undefined ? p.replace(/\\$/, '') + '\\' + cell(b.Name) : p, b)); });
    return out;
  });
  CMDLETS.mkdir = { name: 'mkdir', mod: null, spec: { pos: ['Path'], named: ['ItemType', 'Name'], sw: ['Force'] }, run: function (el, ctx) { var b = bind(el, this.spec, ctx), out = [], e = { at: el.at, end: el.end, who: 'New-Item' }; if (b.Path === undefined && b.Name === undefined) return []; b.ItemType = 'Directory'; names(b.Path === undefined ? b.Name : b.Path).forEach(function (p) { out = out.concat(newItem6(e, ctx, p, b)); }); return out; } };
  def('Remove-Item', 'm', { pos: ['Path'], named: ['Include', 'Exclude', 'Filter', 'LiteralPath'], sw: ['Recurse', 'Force'], type: { Path: 'System.String[]' } }, function (el, ctx, input, piped) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, ask = [], out = [], any = function (l, n) { return names(l).some(function (w) { return wildRe(w).test(n); }); };
    var gone = function (x) { var up = pc.node(x.parts.slice(0, -1)); if (up && up.k[low(x.n.n)] === x.n) { delete up.k[low(x.n.n)]; stamp6(up); } };
    aims6(el, ctx, b, input, !!b.Force).forEach(function (x) {
      var where = pc.here(x.parts), at = low(pc.here(pc.cwd));
      if ((b.Include !== undefined && !any(b.Include, x.n.n)) || (b.Exclude !== undefined && any(b.Exclude, x.n.n))) return;
      if (!may6(ctx, b, x.n.d ? 'Remove Directory' : 'Remove File', where, out)) return;
      if (x.parts.length < 2 || (x.n.d && (at + '\\').indexOf(low(where) + '\\') === 0)) return fileErr6(ctx, el, 'Cannot remove the item at \'' + where + '\' because it is in use.', 'InvalidOperation', '', 'PSInvalidOperationException', 'InvalidOperation');
      if (pc.guarded(x.parts) || pc.locked(x.parts)) return fileErr6(ctx, el, 'Cannot remove item ' + where + ': Access to the path \'' + x.n.n + '\' is denied.', 'PermissionDenied', kindOf6(pc, x), 'UnauthorizedAccessException', 'RemoveFileSystemItemUnAuthorizedAccess');
      if (x.n.d && keys(x.n.k).length && !b.Recurse) { ask.push(x); return; }
      gone(x);
    });
    if (ask.length) { ctx.ask = true; out.push('\nConfirm\n' + wrapText('The item at ' + pc.here(ask[0].parts) + ' has children and the Recurse parameter was not specified. If you continue, all children will be removed with the item. Are you sure you want to continue?', WRAP) + '\n' + choose(pc, 'y', function () { ask.forEach(gone); })); }
    return out;
  });
  /* Copy-Item and Move-Item: into a folder that's there, or to a new name. A script block after -Destination is worked out for each item. */
  var carry6 = function (move) {
    var verb = move ? 'Move' : 'Copy';
    return function (el, ctx, input) {
      var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [], byItem = b.Destination && b.Destination.k === 'sb';
      var from = b.Path === undefined && b.LiteralPath === undefined && byItem ? input.map(function (o) { return { x: globs6(pc, paths6([o])[0], true)[0], o: o }; }).filter(function (p) { return p.x; }) : aims6(el, ctx, b, input, !!b.Force).map(function (x) { return { x: x, o: item6(pc, x) }; });
      from.forEach(function (pair) {
        var x = pair.x, src = pc.here(x.parts), to = pc.psParts(byItem ? str(one(each(b.Destination, ctx, pair.o))) : cell(b.Destination === undefined ? '.' : b.Destination)), there = to && pc.node(to), into = there && there.d, dst = into ? pc.canon(to).concat([x.n.n]) : to, old, dir, copy;
        if (into && x.n.d && (low(pc.here(dst)) + '\\').indexOf(low(src) + '\\') === 0 && low(pc.here(dst)) !== low(src)) return fileErr6(ctx, el, 'The process cannot access the file because it is being used by another process.', 'WriteError', kindOf6(pc, x), 'IOException', verb + 'DirectoryInfoItemIOError');
        old = dst && pc.node(dst);
        if (!may6(ctx, b, verb + (x.n.d ? ' Directory' : ' File'), 'Item: ' + src + ' Destination: ' + (dst ? pc.here(dst) : ''), out)) return;
        dir = room6(el, ctx, dst, x, verb + (x.n.d ? 'DirectoryInfo' : 'FileInfo') + 'ItemUnauthorizedAccessError'); if (!dir) return;
        if (move && pc.guarded(x.parts)) return fileErr6(ctx, el, 'Access to the path \'' + src + '\' is denied.', 'PermissionDenied', kindOf6(pc, x), 'UnauthorizedAccessException', 'MoveFileInfoItemUnauthorizedAccessError');
        if (old === x.n) { if (!move) fileErr6(ctx, el, 'Cannot overwrite the item ' + src + ' with itself.', 'WriteError', src + ':String', 'IOException', 'CopyError'); else if (x.n.d) fileErr6(ctx, el, 'Source and destination path must be different.', 'WriteError', kindOf6(pc, x), 'IOException', 'MoveDirectoryItemIOError'); return; }
        if (move && old && !(b.Force && !old.d)) return fileErr6(ctx, el, 'Cannot create a file when that file already exists.', move && x.n.d ? 'ResourceExists' : 'WriteError', kindOf6(pc, x), 'IOException', 'Move' + (x.n.d ? 'DirectoryItem' : 'FileInfoItem') + 'IOError');
        if (old && old.d && !x.n.d) return fileErr6(ctx, el, 'The target file "' + pc.here(dst) + '" is a directory, not a file.', 'WriteError', kindOf6(pc, x), 'IOException', 'CopyFileInfoItemIOError');
        copy = move ? x.n : JSON.parse(JSON.stringify(x.n)); if (!move && x.n.d) { if (!b.Recurse) copy.k = {}; stamp6(copy); }
        if (!move && old && old.d && x.n.d) { keys(copy.k).forEach(function (k) { old.k[k] = copy.k[k]; }); return; }
        if (move) { var up = pc.node(x.parts.slice(0, -1)); delete up.k[low(x.n.n)]; stamp6(up); }
        copy.n = dst[dst.length - 1]; dir.k[low(copy.n)] = copy; stamp6(dir);
        if (b.PassThru) out.push(pc.itemObj(copy, dst.slice(0, -1)));
      });
      return out;
    };
  };
  def('Copy-Item', 'm', { pos: ['Path', 'Destination'], named: ['LiteralPath', 'Filter', 'Include', 'Exclude'], sw: ['Recurse', 'Force', 'PassThru', 'Container'], type: { Path: 'System.String[]' } }, carry6(false));
  def('Move-Item', 'm', { pos: ['Path', 'Destination'], named: ['LiteralPath', 'Filter', 'Include', 'Exclude'], sw: ['Force', 'PassThru'], type: { Path: 'System.String[]' } }, carry6(true));
  def('Rename-Item', 'm', { pos: ['Path', 'NewName'], named: ['LiteralPath'], sw: ['Force', 'PassThru'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    if (b.NewName === undefined) throw new PsErr('(PowerShell would ask for the NewName here. On the practice PC, give it on the line, such as `Rename-Item notes.txt -NewName jobs.txt`.)');
    var gone6 = b.LiteralPath !== undefined ? cell(b.LiteralPath) : b.Path !== undefined ? cell(b.Path) : null;
    if (gone6 !== null && !globs6(pc, gone6, true).length) { ctx.error(el, 'Cannot rename because item at \'' + gone6 + '\' does not exist.', 'InvalidOperation: (:) [Rename-Item], PSInvalidOperationException', 'InvalidOperation,' + CLASS('Rename-Item')); return []; }
    aims6(el, ctx, b, input, true).forEach(function (x) {
      var o = item6(pc, x), to = b.NewName.k === 'sb' ? str(one(each(b.NewName, ctx, o))) : cell(b.NewName), up = pc.node(x.parts.slice(0, -1)), dst = x.parts.slice(0, -1).concat([to]);
      if (/[\\\/:]/.test(to.replace(/^\.\\/, ''))) return fileErr6(ctx, el, 'Cannot rename the specified target, because it represents a path or device name.', 'InvalidArgument', '', 'PSArgumentException', 'Argument');
      dst[dst.length - 1] = to = to.replace(/^\.\\/, '');
      if (!may6(ctx, b, 'Rename ' + (x.n.d ? 'Directory' : 'File'), 'Item: ' + pc.here(x.parts) + ' Destination: ' + pc.here(dst), out)) return;
      if (to === x.n.n) return fileErr6(ctx, el, 'Source and destination path must be different.', 'WriteError', pc.here(x.parts) + ':String', 'IOException', 'RenameItemIOError');
      if (pc.guarded(x.parts)) return fileErr6(ctx, el, 'Access to the path \'' + pc.here(x.parts) + '\' is denied.', 'PermissionDenied', pc.here(x.parts) + ':String', 'UnauthorizedAccessException', 'RenameItemUnauthorizedAccessError');
      if (up.k[low(to)] && up.k[low(to)] !== x.n) return fileErr6(ctx, el, 'Cannot create a file when that file already exists.', 'WriteError', pc.here(x.parts) + ':String', 'IOException', 'RenameItemIOError');
      delete up.k[low(x.n.n)]; x.n.n = to; up.k[low(to)] = x.n; stamp6(up); if (b.PassThru) out.push(pc.itemObj(x.n, x.parts.slice(0, -1)));
    });
    return out;
  });
  def('Clear-Content', 'm', { pos: ['Path'], named: ['LiteralPath'], sw: ['Force'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), pc = ctx.pc, said = []; aims6(el, ctx, b, input).forEach(function (x) { if (!x.n.d && may6(ctx, b, 'Clear Content', 'Path: ' + pc.here(x.parts), said)) pc.writeFile(pc.here(x.parts), '', false); }); return said; });
  def('Join-Path', 'm', { pos: ['Path', 'ChildPath'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return names(b.Path).map(function (p) { return p.replace(/\\$/, '') + '\\' + cell(b.ChildPath).replace(/^\\/, ''); }); });
  def('Split-Path', 'm', { pos: ['Path'], named: ['LiteralPath'], sw: ['Parent', 'Leaf', 'Qualifier', 'NoQualifier'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx); return (b.Path === undefined ? paths6(input) : names(b.Path)).map(function (p) { p = p.replace(/\\$/, ''); return b.Leaf ? p.split('\\').pop() : b.Qualifier ? p.slice(0, 2) : b.NoQualifier ? p.slice(2) : p.split('\\').slice(0, -1).join('\\').replace(/^([A-Za-z]:)$/, '$1\\'); }); });

  /* ── the rest of what the first lessons use ── */
  function textMeasure6(vals, b) { var t = vals.map(cell); return obj('Microsoft.PowerShell.Commands.TextMeasureInfo', { Lines: b.Line ? t.length : null, Words: b.Word ? t.reduce(function (n, x) { return n + (x.trim() ? x.trim().split(/\s+/).length : 0); }, 0) : null, Characters: b.Character ? t.reduce(function (n, x) { return n + x.length; }, 0) : null, Property: null }); }
  TYPES['Microsoft.PowerShell.Commands.TextMeasureInfo'] = { table: [['Lines', 5, 'R', 'Lines'], ['Words', 5, 'R', 'Words'], ['Characters', 10, 'R', 'Characters'], ['Property', null, '', 'Property']] };
  def('Start-Sleep', 'u', { pos: ['Seconds'], named: ['Milliseconds'] }, function (el, ctx) { bind(el, this.spec, ctx); return []; });
  /* Get-Random: a PC of its own gives other numbers each time. This one gives the same run of them, so a lesson's answer stays put. */
  PC.prototype.rand6 = function () { this.seed6 = ((this.seed6 || 20261209) * 1103515245 + 12345) % 2147483648; return this.seed6 / 2147483648; };
  def('Get-Random', 'u', { pos: ['Maximum'], named: ['Minimum', 'InputObject', 'Count', 'SetSeed'], type: { Maximum: 'System.Object', Count: 'System.Int32' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, pool = b.InputObject !== undefined ? flat(b.InputObject) : Array.isArray(b.Maximum) ? b.Maximum : input, n = b.Count === undefined ? 1 : num(b.Count), out = [];
    if (pool.length) { pool = pool.slice(); while (n-- > 0 && pool.length) out.push(pool.splice(Math.floor(pc.rand6() * pool.length), 1)[0]); return out; }
    var lo = b.Minimum === undefined ? 0 : num6(b.Minimum, ctx), hi = b.Maximum === undefined ? 2147483647 : num6(b.Maximum, ctx);
    if (lo >= hi) ctx.stop(el, 'The Minimum value (' + lo + ') cannot be greater than or equal to the Maximum value (' + hi + ').', 'InvalidArgument: (:) [Get-Random], ArgumentException', 'MinGreaterThanOrEqualMax,' + CLASS('Get-Random'));
    return [lo + Math.floor(pc.rand6() * (hi - lo))];
  });
  /* Real cmdlets this PC hasn't got: it says so, where saying the name isn't recognised would be untrue. */
  ('Select-String ConvertTo-Json ConvertFrom-Json ConvertTo-Html ConvertFrom-Csv ConvertTo-Xml Compare-Object Tee-Object Invoke-History Clear-History Get-Variable Set-Variable New-Variable Remove-Variable Clear-Variable Read-Host Start-Process Wait-Process Get-Job Start-Job Receive-Job Wait-Job Stop-Job Remove-Job ' +
    'Get-Module Import-Module Remove-Module New-Module Find-Module Install-Module Update-Module Invoke-WebRequest Invoke-RestMethod Invoke-Expression Start-Transcript Stop-Transcript Get-Culture Get-UICulture Get-Host Out-GridView Out-String Out-Printer Out-Host New-Object Add-Member Add-Type New-TimeSpan Set-Alias New-Alias ' +
    'Export-Alias Import-Alias Export-Clixml Import-Clixml Get-Clipboard Set-Clipboard Get-Acl Set-Acl Get-Credential ConvertTo-SecureString ConvertFrom-SecureString Write-Error Write-Verbose Write-Debug Write-Progress Write-Information Update-Help Save-Help Get-ItemPropertyValue Set-Item Clear-Item Invoke-Item Push-Location ' +
    'Pop-Location Resolve-Path Convert-Path Get-PSProvider Get-Unique Get-Verb Get-Error Measure-Command Format-Wide Get-TimeZone Set-Date Compress-Archive Expand-Archive Get-EventLog Get-PSSession New-PSSession Remove-PSSession Register-ScheduledTask New-ScheduledTaskAction New-ScheduledTaskTrigger Unregister-ScheduledTask New-Service Set-Service Get-WmiObject')
    .split(' ').forEach(function (n) { if (!CMDLETS[low(n)]) CMDLETS[low(n)] = { name: n, mod: null, run: 'missing' }; });

  /* ════════════ Level 2 of the PowerShell course ════════════
     Patterns that .NET and JavaScript read alike, with .NET's complaints; Select-String; JSON as Windows PowerShell 5.1 writes it. */
  function why6(e) { var m = String(e && e.message); return /[Nn]othing to repeat/.test(m) ? 'Quantifier {x,y} following nothing.' : /Unterminated group/.test(m) ? 'Not enough )\'s.' : /Unmatched '\)'/.test(m) ? 'Too many )\'s.' : /character class/.test(m) && !/range/i.test(m) ? 'Unterminated [] set.' : /range/i.test(m) ? '[x-y] range in reverse order.' : /\\ at end/.test(m) ? 'Illegal \\ at end of pattern.' : 'Unrecognized grouping construct.'; }
  function re6(pat, flags, how) {
    try { return new RegExp(pat.replace(/\(\?i\)/g, '').replace(/\\A/g, '^').replace(/\\[zZ]/g, '$'), flags); } catch (e) {
      var msg = 'parsing "' + pat + '" - ' + why6(e); if (how === 'raw') throw msg;
      var c = CTX6, text = how === 'replace' ? 'The regular expression pattern ' + pat + ' is not valid.' : msg;
      throw exprErr(c, text, how === 'replace' ? 'InvalidOperation: (' + pat + ':String) [], RuntimeException' : 'OperationStopped: (:) [], ArgumentException', how === 'replace' ? 'InvalidRegularExpression' : 'System.ArgumentException');
    }
  }
  /* What -replace puts in: $1 and ${name} are the groups, $0 all of it. */
  function into6(t) { return t.replace(/\$\{(\w+)\}/g, function (m, n) { return /^\d+$/.test(n) ? '$' + (n === '0' ? '&' : n) : '$<' + n + '>'; }).replace(/\$0/g, '$$&'); }
  function split6(a, b) {
    var re = re6(cell(b[0]), 'i'), max = b[1] === undefined ? 0 : num(b[1]), one_ = function (x) {
      x = cell(x); if (!(max > 0)) return x.split(re);
      var out = [], g = new RegExp(re.source, 'gi'), at = 0, m; while (out.length < max - 1 && (m = g.exec(x))) { if (!m[0].length) { g.lastIndex++; continue; } out.push(x.slice(at, m.index)); at = m.index + m[0].length; } out.push(x.slice(at)); return out;
    };
    return Array.isArray(a) ? a.reduce(function (o, x) { return o.concat(one_(x)); }, []) : one_(a);
  }
  /* A number to a pattern of your own: 0.00, 000, #,##0.0 */
  function shape6(v, f) {
    var m = /^([^0#]*)([0#,]*)(?:\.([0#]+))?(%?)(.*)$/.exec(f), dec = m[3] || '', least = (m[2].match(/0/g) || []).length, x = Math.abs(m[4] ? v * 100 : v), t = x.toFixed(dec.length), bits = t.split('.'), d = bits[1] || '', keep = (dec.match(/^.*0/) || [''])[0].length;
    while (d.length > keep && d.charAt(d.length - 1) === '0') d = d.slice(0, -1);
    var w = bits[0]; while (w.length < least) w = '0' + w; if (!least && w === '0') w = ''; if (m[2].indexOf(',') >= 0) w = w.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 && +t ? '-' : '') + m[1] + w + (d ? '.' + d : '') + m[4] + m[5];
  }

  /* ── Select-String ── */
  var MI_T = 'Microsoft.PowerShell.Commands.MatchInfo', RX_T = 'System.Text.RegularExpressions.Match', GR_T = 'System.Text.RegularExpressions.Group';
  TYPES[MI_T] = { custom: function (list) { return '\n' + list.map(function (o) { return o.str; }).join('\n') + '\n\n'; } };
  TYPES[RX_T] = { list: ['Groups', 'Success', 'Captures', 'Index', 'Length', 'Value'] }; TYPES[GR_T] = { list: ['Success', 'Captures', 'Index', 'Length', 'Value'] };
  delete CMDLETS['select-string'];
  def('Select-String', 'u', { pos: ['Pattern', 'Path'], named: ['Encoding', 'Include', 'Exclude', 'InputObject', 'LiteralPath', 'Context'], sw: ['SimpleMatch', 'CaseSensitive', 'Quiet', 'List', 'NotMatch', 'AllMatches'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [], hit = false, res;
    if (b.Pattern === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Pattern.', 'InvalidArgument: (:) [Select-String], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Select-String'));
    if (b.Context !== undefined) return [{ _host: '(The practice PC’s Select-String shows the matching lines only, without -Context.)' }];
    res = flat(b.Pattern).map(function (p) { p = cell(p); if (b.SimpleMatch) return new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), b.CaseSensitive ? 'g' : 'gi'); try { return re6(p, b.CaseSensitive ? 'g' : 'gi', 'raw'); } catch (e) { if (typeof e !== 'string') throw e; ctx.stop(el, 'The string ' + p + ' is not a valid regular expression: ' + e, 'InvalidArgument: (:) [Select-String], ArgumentException', 'InvalidRegex,' + CLASS('Select-String')); } });
    var line = function (t, n, where, full) {
      var k, m, all = [], used = null;
      for (k = 0; k < res.length && !used; k++) { res[k].lastIndex = 0; while ((m = res[k].exec(t))) { all.push(m); used = flat(b.Pattern)[k]; if (!b.AllMatches || !m[0].length) break; } }
      if (b.NotMatch ? all.length : !all.length) return false;
      hit = true;
      var o = obj(MI_T, { IgnoreCase: !b.CaseSensitive, LineNumber: n, Line: t, Filename: full ? full.split('\\').pop() : 'InputStream', Path: full || 'InputStream', Pattern: cell(used || flat(b.Pattern)[0]), Context: null, Matches: all.map(function (x) {
        var g = Array.prototype.map.call(x, function (y, j) { var r = obj(GR_T, { Success: y !== undefined, Captures: null, Index: j ? 0 : x.index, Length: (y || '').length, Value: y || '' }); r.str = y || ''; return r; }), r = obj(RX_T, { Groups: g, Success: true, Captures: null, Index: x.index, Length: x[0].length, Value: x[0] }); r.str = x[0]; return r; }) });
      o.str = full ? where + ':' + n + ':' + t : t; o.x = null; out.push(o); return true;
    };
    var files = b.Path !== undefined || b.LiteralPath !== undefined ? flat(b.Path !== undefined ? b.Path : b.LiteralPath).map(cell) : null;
    if (!files && input.length && input.every(function (x) { return isObj(x) && x.p.FullName !== undefined; })) files = paths6(input);
    if (files) files.forEach(function (path) {
      var found = globs6(pc, path);
      if (!found.length) { if (!/[*?]/.test(path)) ctx.error(el, 'Cannot find path \'' + pc.here(pc.psParts(path) || []) + '\' because it does not exist.', 'ObjectNotFound: (' + path + ':String) [Select-String], ItemNotFoundException', 'PathNotFound,' + CLASS('Select-String')); return; }
      found.forEach(function (x) {
        var full = pc.here(x.parts), cwd = pc.here(pc.cwd) + '\\', short = low(full).indexOf(low(cwd)) === 0 ? full.slice(cwd.length) : full;
        if (x.n.d) { ctx.error(el, 'The file ' + full + ' cannot be read: Access to the path \'' + full + '\' is denied.', 'InvalidArgument: (:) [Select-String], ArgumentException', 'ProcessingFile,' + CLASS('Select-String')); return; }
        var ls = String(x.n.text || '').replace(/\n$/, '').split('\n'), j; for (j = 0; j < ls.length; j++) if (line(ls[j], j + 1, short, full) && b.List) break;
      });
    });
    else (b.InputObject !== undefined ? flat(b.InputObject) : input).forEach(function (x, j) { cell(x).split('\n').forEach(function (t) { line(t, j + 1); }); });
    return b.Quiet ? (hit ? [true] : []) : out;
  });

  /* ── JSON ── as 5.1 lays it out: two spaces after a colon, and what's inside a list or an object set in under its own bracket */
  function jsonText6(t) { return JSON.stringify(t).replace(/[<>&'\u0085\u2028\u2029]/g, function (c) { return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function json6(v, depth, max, tight, at) {
    var sp = function (n) { return new Array(n + 1).join(' '); }, wrap = function (a, z, list) { return tight ? a + list.join(',') + z : a + '\n' + (list.length ? list.map(function (x) { return sp(at + 4) + x; }).join(',\n') : '') + '\n' + sp(at) + z; };
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'string') return jsonText6(v);
    if (v._e !== undefined && v.n !== undefined) return String(v.n);
    if (v._d !== undefined) return '"\\/Date(' + js5(v).getTime() + ')\\/"';
    if (v.str !== undefined && v._t && !v._hash && v._t !== PSCO && !keys(v.p || {}).length) return jsonText6(v.str);
    if (depth > max) return jsonText6(v._hash ? 'System.Collections.Hashtable' : Array.isArray(v) ? v.map(str).join(' ') : str(v));
    if (Array.isArray(v)) return wrap('[', ']', v.map(function (x) { return json6(x, depth + 1, max, tight, at + 4); }));
    var ks = v._hash ? hashKeys(v) : keys(v.p);
    return wrap('{', '}', ks.map(function (k) { var x = v._hash ? v[low(k)] : v.p[k], head = jsonText6(k) + (tight ? ':' : ':  '); return head + json6(x, depth + 1, max, tight, at + 4 + head.length); }));
  }
  delete CMDLETS['convertto-json']; delete CMDLETS['convertfrom-json'];
  def('ConvertTo-Json', 'u', { pos: ['InputObject'], named: ['Depth'], sw: ['Compress'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), v = b.InputObject !== undefined ? b.InputObject : input.length === 1 ? input[0] : input;
    if (b.InputObject === undefined && !input.length) return [];
    return [json6(v, 0, b.Depth === undefined ? 2 : num(b.Depth), !!b.Compress, 0)];
  });
  function unjson6(v) { if (Array.isArray(v)) return v.map(unjson6); if (v && typeof v === 'object') { var p = {}; keys(v).forEach(function (k) { p[k] = unjson6(v[k]); }); return obj(PSCO, p); } return v; }
  def('ConvertFrom-Json', 'u', { pos: ['InputObject'], named: [], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), t = (b.InputObject !== undefined ? flat(b.InputObject) : input).map(cell).join('\n'), v, m;
    if (!t.trim()) return [];
    try { v = JSON.parse(t); } catch (e) {
      m = /^\s*([^\s{}\[\],:"]+)/.exec(t);
      ctx.stop(el, m ? 'Invalid JSON primitive: ' + m[1] + '.' : 'Invalid object passed in, \':\' or \'}\' expected. (' + Math.max(1, +(/position (\d+)/.exec(String(e.message)) || [0, t.length])[1]) + '): ' + t, 'NotSpecified: (:) [ConvertFrom-Json], ArgumentException', 'System.ArgumentException,' + CLASS('ConvertFrom-Json'));
    }
    return [unjson6(v)];      // a list comes out in one piece, as it does in 5.1: put it in a variable, and it is a list like any other
  });

  /* ── help pages ── in Loop's own words where they go beyond Microsoft's one-line synopsis: [how it's typed, [title, code, what it does] ...] */
  SYN['Get-ChildItem'] = 'Gets the items and child items in one or more specified locations.'; SYN['Get-Item'] = 'Gets the item at the specified location.'; SYN['Get-Member'] = 'Gets the properties and methods of objects.'; SYN['Get-Alias'] = 'Gets the aliases for the current session.';
  SYN['Get-Date'] = 'Gets the current date and time.'; SYN['Get-Location'] = 'Gets information about the current working location or a location stack.'; SYN['Set-Location'] = 'Sets the current working location to a specified location.'; SYN['New-Item'] = 'Creates a new item.'; SYN['Copy-Item'] = 'Copies an item from one location to another.';
  SYN['Move-Item'] = 'Moves an item from one location to another.'; SYN['Remove-Item'] = 'Deletes the specified items.'; SYN['Rename-Item'] = 'Renames an item in a PowerShell provider namespace.'; SYN['Test-Path'] = 'Determines whether all elements of a path exist.'; SYN['Get-Random'] = 'Gets a random number, or selects objects randomly from a collection.';
  SYN['Out-File'] = 'Sends output to a file.'; SYN['Group-Object'] = 'Groups objects that contain the same value for specified properties.';
  var HELP6 = {
    'Get-ChildItem': ['[[-Path] <String[]>] [[-Filter] <String>] [-Recurse] [-File] [-Directory] [-Force]', ['List a folder', 'Get-ChildItem C:\\Users', 'Lists what’s in C:\\Users. With no path, it lists the folder you’re in.'], ['Every text file, in every folder below', 'Get-ChildItem -Filter *.txt -Recurse', '-Recurse looks in the folders inside too.'], ['Only the folders', 'Get-ChildItem -Directory', '-File does the opposite.']],
    'Get-Item': ['[-Path] <String[]>', ['One file, as an object', 'Get-Item notes.txt', 'Gets the file itself. Get-ChildItem gets what’s inside a folder.']],
    'Get-Member': ['[[-Name] <String[]>] [-MemberType <PSMemberTypes>]', ['What does a file have?', 'Get-ChildItem -File | Get-Member', 'Lists the properties and methods of each kind of object that arrives.'], ['Only the properties', 'Get-Date | Get-Member -MemberType Property', '']],
    'Get-Alias': ['[[-Name] <String[]>] [-Definition <String[]>]', ['What does ls stand for?', 'Get-Alias ls', ''], ['Every alias for one cmdlet', 'Get-Alias -Definition Get-ChildItem', '']],
    'Get-Date': ['[[-Date] <DateTime>] [-Format <String>]', ['Today, as year, month and day', 'Get-Date -Format yyyy-MM-dd', 'yyyy is the year, MM the month and dd the day. Capitals matter here: mm is minutes.'], ['The day of the week', '(Get-Date).DayOfWeek', '']],
    'Get-Location': ['', ['Where am I?', 'Get-Location', '']], 'Set-Location': ['[[-Path] <String>]', ['Go into a folder', 'Set-Location Documents', ''], ['Go up one', 'Set-Location ..', '']],
    'New-Item': ['[-Path] <String[]> [-ItemType <String>] [-Value <Object>] [-Force]', ['A new folder', 'New-Item -ItemType Directory Reports', ''], ['A new file with a line in it', 'New-Item -ItemType File notes.txt -Value "Ring Jo"', '']],
    'Copy-Item': ['[-Path] <String[]> [[-Destination] <String>] [-Recurse] [-Force]', ['Copy a file into a folder', 'Copy-Item notes.txt Documents', ''], ['Copy a folder and all that’s in it', 'Copy-Item Reports Backup -Recurse', 'Without -Recurse, the folder is copied empty.']],
    'Move-Item': ['[-Path] <String[]> [[-Destination] <String>] [-Force]', ['Move a file into a folder', 'Move-Item notes.txt Documents', ''], ['Say what would happen, and do nothing', 'Move-Item *.txt Documents -WhatIf', '']],
    'Remove-Item': ['[-Path] <String[]> [-Recurse] [-Force]', ['See first what would go', 'Remove-Item *.tmp -WhatIf', 'Nothing is deleted. Take -WhatIf away to do it. There’s no Recycle Bin: what goes is gone.']],
    'Rename-Item': ['[-Path] <String> [-NewName] <String>', ['Rename a file', 'Rename-Item notes.txt -NewName jobs.txt', '']], 'Test-Path': ['[-Path] <String[]>', ['Is it there?', 'Test-Path notes.txt', 'Gives True or False.']],
    'Sort-Object': ['[[-Property] <Object[]>] [-Descending] [-Unique]', ['Biggest first', 'Get-ChildItem -File | Sort-Object Length -Descending', '']], 'Select-Object': ['[[-Property] <Object[]>] [-First <Int32>] [-Last <Int32>] [-ExpandProperty <String>]', ['Two properties of the first three', 'Get-ChildItem -File | Select-Object Name, Length -First 3', '']],
    'Where-Object': ['[-FilterScript] <ScriptBlock>', ['Files over a megabyte', 'Get-ChildItem -File | Where-Object { $_.Length -gt 1MB }', '$_ is the object being looked at.']], 'Measure-Object': ['[[-Property] <String[]>] [-Sum] [-Average] [-Maximum] [-Minimum]', ['How many, and how big in all', 'Get-ChildItem -File | Measure-Object Length -Sum', '']],
    'ForEach-Object': ['[-Process] <ScriptBlock[]>', ['Do something with each', '1..3 | ForEach-Object { $_ * 2 }', '']], 'Get-Random': ['[[-Maximum] <Object>] [-Minimum <Object>]', ['Throw a dice', 'Get-Random -Minimum 1 -Maximum 7', 'The maximum is never given, so this is 1 to 6.']],
    'Set-Content': ['[-Path] <String[]> [-Value] <Object[]>', ['Write a file', 'Set-Content notes.txt "Ring Jo"', 'What was in the file is replaced.']], 'Add-Content': ['[-Path] <String[]> [-Value] <Object[]>', ['Add a line', 'Add-Content notes.txt "Buy milk"', '']], 'Get-Content': ['[-Path] <String[]> [-TotalCount <Int64>] [-Tail <Int32>]', ['The first two lines', 'Get-Content notes.txt -TotalCount 2', '']]
  };
  HELP6['Import-Csv'] = ['[-Path] <String[]> [[-Delimiter] <Char>] [-Header <String[]>]', ['Every row, as an object', 'Import-Csv spending.csv', 'The first line gives the properties their names. Every value is text.']];
  HELP6['Export-Csv'] = ['[-Path] <String> [[-Delimiter] <Char>] [-NoTypeInformation] [-Append]', ['Save a table', 'Get-ChildItem | Select-Object Name, Length | Export-Csv files.csv -NoTypeInformation', 'Without -NoTypeInformation, Windows PowerShell puts a line starting #TYPE at the top.']];
  HELP6['Group-Object'] = ['[[-Property] <Object[]>] [-NoElement] [-AsHashTable]', ['How many of each kind?', 'Get-ChildItem -File | Group-Object Extension', 'Each group has a Name, a Count, and the objects themselves in Group.']];
  HELP6['Select-String'] = ['[-Pattern] <String[]> [-Path] <String[]> [-SimpleMatch] [-CaseSensitive] [-NotMatch] [-Quiet]', ['Find lines in a file', 'Select-String -Path log.txt -Pattern "ERROR"', 'Shows the file, the line’s number and the line.'], ['Is it there at all?', 'Select-String -Path log.txt -Pattern "ERROR" -Quiet', '']];
  HELP6['ConvertTo-Json'] = ['[-InputObject] <Object> [-Depth <Int32>] [-Compress]', ['An object, as JSON', '[PSCustomObject]@{ Name = "Sam" } | ConvertTo-Json', '-Depth says how many levels to go down. It’s 2 unless you ask for more.']];
  HELP6['ConvertFrom-Json'] = ['[-InputObject] <String>', ['Read a JSON file', 'Get-Content settings.json -Raw | ConvertFrom-Json', '-Raw gives the file as one piece of text.']];
  HELP6['Write-Warning'] = ['[-Message] <String>', ['Say that something needs a look', 'Write-Warning "No photos found"', '']]; HELP6['Write-Host'] = ['[[-Object] <Object>] [-ForegroundColor <ConsoleColor>]', ['A message on the screen', 'Write-Host "Copying"', 'It goes to the screen only: it’s never part of what a function hands back.']];
  SYN['Select-String'] = 'Finds text in strings and files.'; SYN['ConvertTo-Json'] = 'Converts an object to a JSON-formatted string.'; SYN['ConvertFrom-Json'] = 'Converts a JSON-formatted string to a custom object.';
  if (!SYN['Write-Warning']) SYN['Write-Warning'] = 'Writes a warning message.'; if (!SYN['Write-Host']) SYN['Write-Host'] = 'Writes customized output to a host.';
  var helpWas6 = CMDLETS['get-help'].run, NOTE6 = '(Shortened. The practice PC has its help already. A new PC shows only how a cmdlet is typed, until Update-Help, run as an administrator, downloads the rest.)';
  CMDLETS['get-help'].run = CMDLETS.help.run = function (el, ctx) {
    var b = bind(el, { pos: ['Name'], named: ['Parameter', 'Category'], sw: ['Examples', 'Full', 'Detailed', 'Online', 'ShowWindow'] }, ctx), n = b.Name === undefined ? '' : cell(b.Name), c = CMDLETS[low(ALIAS[low(n)] || n)] || ctx.pc.lang6 && PEST9[low(n)] && pest9(low(n), ctx), h = c && HELP6[c.name], out;
    if (!h || !ctx.pc.lang6) return helpWas6(el, ctx);
    if (b.Online || b.ShowWindow || b.Parameter !== undefined) return ['(The practice PC can’t open windows. `Get-Help ' + c.name + ' -Examples` shows examples here.)'];
    ctx.pc.key('Get-Help'); out = ['', 'NAME', '    ' + c.name, '', 'SYNOPSIS', '    ' + SYN[c.name], ''];
    if (!b.Examples) out = out.concat(['', 'SYNTAX', '    ' + wrapText(c.name + ' ' + h[0], WRAP - 4).split('\n').join('\n    ').replace(/\s+$/, ''), '']);
    if (b.Examples || b.Full || b.Detailed) h.slice(1).forEach(function (x, j) { out = out.concat(['', '    ------- Example ' + (j + 1) + ': ' + x[0] + ' -------', '', '    PS C:\\>' + x[1], '']); if (x[2]) out.push('    ' + wrapText(x[2], WRAP - 4).split('\n').join('\n    '), ''); });
    if (!b.Examples) out = out.concat(['', 'REMARKS', '    To see the examples, type: "get-help ' + c.name + ' -examples".', '']);
    return out.concat([NOTE6, '']);
  };

  /* ════════════ Tools of your own (the PowerShell course's Level 3) ════════════
     Functions that take their settings as cmdlets do: rules for what they're given, -Verbose, -WhatIf and -Confirm, objects down the
     pipe one at a time, and help from the comment at the top. Questions in the middle of a line (a missing mandatory setting, a change
     to confirm) take the next line typed as their answer. Then time spans, tasks made in PowerShell that really run their script, and
     modules: files of functions that load by themselves from the right folder. */

  /* What ends a line early: a question nobody has answered yet, or `exit` in a script. What had been shown by then goes with it. */
  function Wait6(q) { this.q = q; this.out = []; }
  function Exit6(code) { this.code = code; this.out = []; }
  function unwinds6(e) { return e instanceof Wait6 || e instanceof Exit6; }
  /* The next line typed is the answer. If there isn't one yet, the question is left showing, and the line waits there. */
  function answer6(ctx, q) { var a = ctx.pc.more6 ? ctx.pc.more6() : null; if (a === null) throw new Wait6(q); ctx.pc.asked6 = true; return a.replace(/\r$/, ''); }
  function asks6(ctx, name, ps, take) {
    ctx.items.push({ _host: '\ncmdlet ' + name + ' at command pipeline position 1\nSupply values for the following parameters:' });
    var one = function (q) { var a = answer6(ctx, q); ctx.items.push({ _host: q + a }); return a; };
    ps.forEach(function (p) { var l, a; if (!p.many) return take(p, one(p.v + ': ')); for (l = []; (a = one(p.v + '[' + l.length + ']: ')) !== '';) l.push(a); take(p, l); });
  }
  /* Whether a change may be made. -WhatIf says what it would be and stops there, -Confirm asks first, and -Verbose says so as it's made. */
  var SURE6 = '[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): ', SUREHELP6 = 'Y - Continue with only the next step of the operation.\nA - Continue with all the steps of the operation.\nN - Skip this operation and proceed with the next operation.\nL - Skip this operation and all subsequent operations.\nS - Pause the current pipeline and return to the command prompt. Type "exit" to resume the pipeline.';
  function sure6(ctx, b, text, out) {
    if (b._no6) return false; if (b._all6) return true;
    out.push({ _host: '\nConfirm\nAre you sure you want to perform this action?\n' + wrapText(text, WRAP) });
    for (;;) {
      var a; try { a = answer6(ctx, SURE6); } catch (e) { if (e instanceof Wait6 && out !== ctx.items) e.out = out.slice(); throw e; }
      out.push({ _host: SURE6 + a }); a = low(a.trim());
      if (/^(|y|yes)$/.test(a)) return true; if (/^(a|yes to all)$/.test(a)) return (b._all6 = true); if (/^(n|no|s|suspend)$/.test(a)) return false; if (/^(l|no to all)$/.test(a)) { b._no6 = true; return false; }
      if (a === '?') out.push({ _host: SUREHELP6 });
    }
  }
  function may6(ctx, b, what, on, out) {
    var text = 'Performing the operation "' + what + '" on target "' + on + '".';
    if (b.WhatIf) { out.push({ _host: 'What if: ' + text }); return false; }
    if (!ctx.pc.lang6) return true;
    if (b.Confirm && !sure6(ctx, b, text, out)) return false;
    if (b.Verbose) out.push({ _host: wrapText('VERBOSE: ' + text, WRAP) });
    return true;
  }
  /* The settings every function with [CmdletBinding()] has as well as its own. */
  function common6(a, next, c, ctx) {
    var p = low(a.p), is = function (full, least, short) { return p === short || p.length >= least && full.indexOf(p) === 0; }, on = a.colon ? truthy(ev(a.v, ctx)) : true, val = function () { return a.colon ? ev(a.v, ctx) : next && next.p === undefined ? ev(next.v, ctx) : null; };
    if (is('verbose', 1, 'vb')) { c.scope.set('verbosepreference', on ? 'Continue' : 'SilentlyContinue'); return true; }
    if (is('debug', 1, 'db')) return true;
    if (is('erroraction', 6, 'ea')) { c.scope.set('erroractionpreference', cell(val())); return true; }
    if (is('warningaction', 8, 'wa')) { c.scope.set('warningpreference', cell(val())); return true; }
    if (is('errorvariable', 6, 'ev') || is('warningvariable', 8, 'wv') || is('informationaction', 12, 'infa') || is('informationvariable', 12, 'iv') || is('outvariable', 4, 'ov') || is('outbuffer', 4, 'ob')) return true;
    if (!c.should6) return false;
    if (is('whatif', 1, 'wi')) { c.b6.WhatIf = on; c.scope.set('whatifpreference', on); return true; }
    if (is('confirm', 2, 'cf')) { c.b6.Confirm = on; c.scope.set('confirmpreference', on ? 'Low' : 'None'); return true; }
    return false;
  }
  /* The rules for a parameter's value, in Windows PowerShell 5.1's words when one is broken. */
  function one6(p) { var o = {}; keys(p).forEach(function (k) { o[k] = p[k]; }); o.many = false; return o; }
  function rules6(p, v, c, bad) {
    var no = function (why) { bad('Cannot validate argument on parameter \'' + p.v + '\'. ' + why); }, n = num(v);
    if (p.must && typeof v === 'string' && v === '') bad('Cannot bind argument to parameter \'' + p.v + '\' because it is an empty string.', true);
    if (p.full && (v === null || v === '' || Array.isArray(v) && !v.length)) no('The argument is null or empty. Provide an argument that is not null or empty, and then try the command again.');
    if (p.range && n > p.range[1]) no('The ' + cell(v) + ' argument is greater than the maximum allowed range of ' + p.range[1] + '. Supply an argument that is less than or equal to ' + p.range[1] + ' and then try the command again.');
    if (p.range && n < p.range[0]) no('The ' + cell(v) + ' argument is less than the minimum allowed range of ' + p.range[0] + '. Supply an argument that is greater than or equal to ' + p.range[0] + ' and then try the command again.');
    if (p.pat && !re6(p.pat, 'i').test(cell(v))) no('The argument "' + cell(v) + '" does not match the "' + p.pat + '" pattern. Supply an argument that matches "' + p.pat + '" and try the command again.');
    if (p.test && !truthy(one(each(p.test, c, v)))) no('The "' + p.test.src + '" validation script for the argument with value "' + cell(v) + '" did not return a result of True. Determine why the validation script failed, and then try the command again.');
  }
  var TYPE6 = { string: 'String', int: 'Int32', int32: 'Int32', long: 'Int64', int64: 'Int64', double: 'Double', decimal: 'Decimal', bool: 'Boolean', boolean: 'Boolean', datetime: 'DateTime', hashtable: 'Hashtable', pscustomobject: 'Object', timespan: 'TimeSpan' };
  function fits6(p, x) { return !p.t || p.t === 'object' || (p.t === 'string' ? typeof x === 'string' : /^(int|int32|long|double|decimal)$/.test(p.t) ? typeof x === 'number' : p.t === 'datetime' ? !!(x && x._d !== undefined) : p.t === 'pscustomobject' ? isObj(x) : isObj(x) && low(typeName(x)).replace(/^system\./, '') === p.t.replace(/^system\./, '')); }
  /* A function or script, run: its settings filled in, then its begin, process and end blocks. process runs for each object that comes
     down the pipe; a body with none of the three is all end, so it runs once, and sees only the last. */
  function call6(el, ctx, c, body, params, name, input) {
    var head = body[0] && body[0].k === 'param' ? body[0] : null, adv = !!(head && head.adv) || !!(params && params.some(function (p) { return p.adv; })), out = [], parts = {}, piped = input !== null && input !== undefined, bound = null, base = {}, pc = ctx.pc, off;
    c.items = out; c.name6 = name; c.from6 = { el: el, ctx: ctx }; c.in6 = c.in6 || ctx.in6; c.b6 = {}; c.should6 = /SupportsShouldProcess(?!\s*=\s*\$false)/i.test(head && head.bind || '');
    if (/ConfirmImpact\s*=\s*['"]?High/i.test(head && head.bind || '')) c.b6.Confirm = true;
    var my = obj('System.Management.Automation.InvocationInfo', { MyCommand: obj('System.Management.Automation.FunctionInfo', { Name: name.replace(/^.*[\\\/]/, '') }), Line: ctx.src.split('\n')[0] }); my.p.MyCommand.str = my.p.MyCommand.p.Name; c.scope.set('myinvocation', my);
    if (adv) { var me = obj('System.Management.Automation.PSScriptCmdlet', { ParameterSetName: '__AllParameterSets', MyInvocation: my }); me.c6 = c; c.scope.set('pscmdlet', me); }
    try {
      if (params) bound = fill5(el, ctx, c, params, name, adv, piped); else if (el.args) c.scope.set('args', el.args.map(function (a) { return a.p !== undefined ? '-' + a.p : ev(a.v, ctx); }));
      var takers = (params || []).filter(function (p) { return p.pipe || p.byProp; });
      takers.forEach(function (p) { base[p.v] = c.scope.get(p.v); });
      body.forEach(function (s) { if (s.k === 'part6') parts[s.name] = s.body; });
      off = function (e) { if (!(e instanceof PsErr)) throw e; c.errs.push(e.text); pc.err = e.text; shown6(c, e.text); return false; };
      var take = function (x) {      // one object from the pipe, to the parameters that can take it: as it is, then by a property's name, then turned into the right type
        var hit = false;
        takers.forEach(function (p) {
          var k, pv, names_ = [p.v].concat(p.alias || []); if (bound.given[low(p.v)] !== undefined) return;
          if (p.byProp && (isObj(x) || x && x._hash)) for (k = 0; k < names_.length && (pv === undefined || pv === null); k++) pv = x._hash ? x[low(names_[k])] : prop(x, names_[k]);
          var v = p.pipe && fits6(p, x) ? x : pv !== undefined && pv !== null ? pv : p.pipe ? x : undefined;
          if (v === undefined) { c.scope.set(p.v, base[p.v]); return; }
          hit = true; c.scope.set(p.v, bound.fit(p, v));
        });
        if (hit) return true;
        throw new PsErr(psErrText(ctx, el.at, el.end, name, 'The input object cannot be bound to any parameters for the command either because the command does not take pipeline input or the input and its properties do not match any of the parameters that take pipeline input.', 'InvalidArgument: (' + str(x) + ':' + (isObj(x) || x && x._d !== undefined ? 'PSObject' : typeName(x).replace(/^.*\./, '')) + ') [' + name + '], ParameterBindingException', 'InputObjectNotBound,' + name));
      };
      var go = function (b) { pc.held = (pc.held || 0) + 1; try { runBody(b, c); } catch (e) { if (!(e instanceof Ret)) throw e; } finally { pc.held--; } }, able = function (x) { if (!takers.length && !adv) return true; try { return take(x); } catch (e) { return off(e); } };
      if (parts.begin || parts.process || parts.end) {
        if (parts.begin) go(parts.begin);
        if (parts.process) { if (piped) input.forEach(function (x) { if (!able(x)) return; var was = c.cur; c.cur = x; try { go(parts.process); } finally { c.cur = was; } }); else go(parts.process); }
        if (parts.end) go(parts.end);
      } else { if (piped && (takers.length || adv)) input.forEach(able); go(body); }
    } catch (e) {
      if (unwinds6(e)) e.out = out.concat(e.out); else if (e instanceof PsErr) { e.out = out.concat(e.out || []); c.errs.forEach(function (x) { ctx.errs.push(x); }); }
      throw e;
    }
    c.errs.forEach(function (x) { ctx.errs.push(x); }); if (c.ask) ctx.ask = true;
    return out;
  }
  /* $PSCmdlet.ShouldProcess(target), or (target, operation): asked just before a change, for each thing changed. */
  function cmdlet6(v, m, args, e, ctx) {
    var c = v.c6, b = c.b6;
    if (m !== 'shouldprocess') return m === 'shouldcontinue' || m === 'writeerror' || m === 'throwterminatingerror' || m === 'writeverbose' ? MISSING : undefined;
    if (!args.length) throw exprErr(ctx, 'Cannot find an overload for "ShouldProcess" and the argument count: "0".', 'NotSpecified: (:) [], MethodException', 'MethodCountCouldNotFindBest');
    if (b.WhatIf === undefined && truthy(c.scope.get('whatifpreference'))) b.WhatIf = true;
    b.Verbose = low(cell(ctx.scope.get('verbosepreference') || '')) === 'continue';
    return args.length > 2 && !b.WhatIf ? true : may6(ctx, b, args.length > 2 ? str(args[2]) : args.length > 1 ? str(args[1]) : c.name6, args.length > 2 ? str(args[1]) : str(args[0]), ctx.items);
  }
  var methodWas6 = method; method = function (v, name, args, e, ctx) {
    var r; if (v && v.c6 && (r = cmdlet6(v, low(name), args, e, ctx)) !== undefined) return r;
    if (v && v._d !== undefined) {
      var m = low(name), j = js5(v);
      if (m === 'addyears') { j.setUTCFullYear(j.getUTCFullYear() + num(args[0])); return of5(j); } if (m === 'addseconds') return of5(new Date(j.getTime() + num(args[0]) * 1000));
      if (m === 'toshorttimestring') return dateText(v, 'HH:mm'); if (m === 'tolongdatestring') return dateText(v, 'dd MMMM yyyy'); if (m === 'subtract') return sum6('-', v, args[0], ctx); if (m === 'add') return sum6('+', v, args[0], ctx);
    }
    return methodWas6(v, name, args, e, ctx);
  };

  /* ── saying what a tool is doing, and what went wrong ── */
  def('Write-Verbose', 'u', { pos: ['Message'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return b.Verbose ? [{ _host: wrapText('VERBOSE: ' + str(b.Message), WRAP) }] : []; });
  def('Write-Error', 'u', { pos: ['Message'], named: ['Category', 'ErrorId', 'Exception', 'RecommendedAction', 'TargetObject'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), m = str(b.Message), f = ctx.from6, cat = (b.Category === undefined ? 'NotSpecified' : cell(b.Category)) + ': (:) [Write-Error], WriteErrorException', fq = (b.ErrorId === undefined ? 'Microsoft.PowerShell.Commands.WriteErrorException' : cell(b.ErrorId)), t, e, ea = el.ea || low(cell(ctx.scope.get('erroractionpreference') || ''));
    if (f) t = psErrText(f.ctx, f.el.at, f.el.end, /\.ps1$/i.test(ctx.name6) && ctx.file ? ctx.file : ctx.name6, m, cat, fq + ',' + ctx.name6.replace(/^.*[\\\/]/, ''));
    else t = wrapText(ctx.src.slice(el.at, el.end).trim() + ' : ' + m, WRAP) + '\n    + CategoryInfo          : ' + cat + '\n    + FullyQualifiedErrorId : ' + fq;
    if (ea === 'stop') { e = new PsErr(t); e.thrown = true; e.msg = m; throw e; } if (/^(silentlycontinue|ignore)$/.test(ea)) return [];
    ctx.errs.push(t); ctx.pc.err = t; shown6(ctx, t); return [];
  });
  var VERBS6 = { Common: 'Add Clear Close Copy Enter Exit Find Format Get Hide Join Lock Move New Open Optimize Pop Push Redo Remove Rename Reset Resize Search Select Set Show Skip Split Step Switch Undo Unlock Watch', Data: 'Backup Checkpoint Compare Compress Convert ConvertFrom ConvertTo Dismount Edit Expand Export Group Import Initialize Limit Merge Mount Out Publish Restore Save Sync Unpublish Update',
    Lifecycle: 'Approve Assert Complete Confirm Deny Disable Enable Install Invoke Register Request Restart Resume Start Stop Submit Suspend Uninstall Unregister Wait', Diagnostic: 'Debug Measure Ping Repair Resolve Test Trace', Communications: 'Connect Disconnect Read Receive Send Write', Security: 'Block Grant Protect Revoke Unblock Unprotect', Other: 'Use' };
  var VERB_T = 'Selected.Microsoft.PowerShell.Commands.MemberDefinition', verbs6 = keys(VERBS6).reduce(function (l, g) { return l.concat(VERBS6[g].split(' ').map(function (v) { return [v, g]; })); }, []);
  TYPES[VERB_T] = { table: [['Verb', 11, '', 'Verb'], ['Group', null, '', 'Group']] };
  def('Out-String', 'u', { named: ['InputObject', 'Width'], sw: ['Stream'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), t = outDefault((b.InputObject !== undefined ? flat(b.InputObject) : input).filter(function (x) { return !(x && x._host !== undefined); }));
    return b.Stream ? t.split('\n') : [t === '' ? '' : t + '\n'];
  });
  def('Get-Verb', 'u', { pos: ['Verb'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), want = b.Verb !== undefined ? names(b.Verb) : input.length ? input.map(cell) : ['*']; return verbs6.filter(function (v) { return want.some(function (w) { return wildRe(w).test(v[0]); }); }).map(function (v) { return obj(VERB_T, { Verb: v[0], Group: v[1] }); }); });
  MODS.none = ['Function', '', ''];

  /* ── help from the comment that goes with a function ── */
  function told6(fn) {
    var pick = function (t, from) { var a = from === 'top' ? /^\s*<#/.test(t) ? t.indexOf('<#') : -1 : t.lastIndexOf('<#'), z = a < 0 ? -1 : t.indexOf('#>', a); return a < 0 || z < 0 ? null : [t.slice(a + 2, z), t.slice(z + 2)]; };
    var hashes = function (t, from) {      // the same, written as lines that each start with #
      var ls = t.split('\n'), out = [], k, is = function (l) { return /^\s*#(?!>)/.test(l); }; if (from === 'end') ls.reverse(); for (k = 0; k < ls.length && !ls[k].trim() && k < 2; k++); for (; k < ls.length && is(ls[k]); k++) out.push(ls[k].replace(/^\s*#[ \t]?/, '')); if (from === 'end') out.reverse();
      return out.some(function (l) { return /^\s*\.[a-z]+/i.test(l); }) ? [out.slice(out.map(function (l) { return /^\s*\.[a-z]+/i.test(l); }).indexOf(true)).join('\n'), ''] : null;
    };
    var top = pick(fn.src || '', 'top') || hashes(fn.src || '', 'top'), end = pick(fn.src || '', 'end'), up = pick(fn.above || '', 'end'), t = null, h = { param: {}, example: [] }, into = null, bad = false;
    if (!up || !/^[ \t]*\n?(?:[ \t]*\n)?[ \t]*$/.test(up[1])) up = hashes(fn.above || '', 'end');
    t = top ? top[0] : end && !end[1].trim() ? end[0] : up ? up[0] : null; if (t === null) return null;
    t.split('\n').forEach(function (l) {
      var m = /^\s*\.([A-Za-z]+)(?:[ \t]+(\S+))?\s*$/.exec(l), k = m && low(m[1]);
      if (!m) { if (into) into.push(l); return; }
      if (!/^(synopsis|description|parameter|example|inputs|outputs|notes|link|component|role|functionality)$/.test(k)) { bad = true; return; }
      into = []; if (k === 'parameter') h.param[low(m[2] || '')] = into; else if (k === 'example') h.example.push(into); else h[k] = into;
    });
    return bad || !into ? null : h;      // a keyword PowerShell doesn't know spoils the whole comment
  }
  var bare6 = function (ls) { ls = (ls || []).slice(); while (ls.length && !ls[0].trim()) ls.shift(); while (ls.length && !ls[ls.length - 1].trim()) ls.pop(); return ls; };
  var prose6 = function (ls) { return bare6(ls).map(function (l) { return l.trim(); }).join('\n').split(/\n\s*\n/).map(function (p) { return wrapText(p.replace(/\n/g, ' '), WRAP - 4).split('\n').map(function (l) { return '    ' + l; }).join('\n'); }).join('\n    \n'); };
  function sets6(fn) { var h = fn.body && fn.body[0]; return { ps: fn.params || (h && h.k === 'param' ? h.params : []), adv: !!(h && h.adv) || (fn.params || h && h.params || []).some(function (p) { return p.adv; }), should: /SupportsShouldProcess/i.test(h && h.bind || '') }; }
  function typed6(fn, name, plain) {
    var s = sets6(fn), T = function (p) { var t = TYPE6[p.t] || 'Object'; if (plain && p.set) return '{' + p.set.join(' | ') + '}'; if (plain) t = { String: 'string', Int32: 'int', Int64: 'long', Double: 'double', Boolean: 'bool', DateTime: 'datetime', Hashtable: 'hashtable' }[t] || t; return '<' + t + (p.many ? '[]' : '') + '>'; };
    return name + s.ps.map(function (p) { return p.t === 'switch' ? ' [-' + p.v + ']' : p.must ? ' [-' + p.v + '] ' + T(p) : ' [[-' + p.v + '] ' + T(p) + ']'; }).join('') + (s.should ? ' [-WhatIf] [-Confirm]' : '') + (s.adv ? ' [<CommonParameters>]' : '');
  }
  function helpOwn6(ctx, fn, name, b) {
    var h = told6(fn), s = sets6(fn), out = ['', 'NAME', '    ' + name], n = 0, i4 = function (t) { return wrapText(t, WRAP - 4).split('\n').map(function (l) { return '    ' + l; }).join('\n'); }, about = function (p, long) {
      if (p.t !== 'switch') n++;
      var src = p.pipe && p.byProp ? 'true (ByValue, ByPropertyName)' : p.pipe ? 'true (ByValue)' : p.byProp ? 'true (ByPropertyName)' : 'false', ls = ['    -' + p.v + (p.t === 'switch' ? ' [<SwitchParameter>]' : ' <' + (TYPE6[p.t] || 'Object') + (p.many ? '[]' : '') + '>')];
      if (h && h.param[low(p.v)]) ls.push(prose6(h.param[low(p.v)]).split('\n').map(function (l) { return '    ' + l; }).join('\n'));
      ls.push('        ');
      if (long) ls = ls.concat(['        Required?                    ' + !!p.must, '        Position?                    ' + (p.t === 'switch' ? 'named' : n), '        Default value                ' + (p.t === 'switch' ? 'False' : p.dt ? p.dt.replace(/^(['"])(.*)\1$/, '$2') : ''), '        Accept pipeline input?       ' + src, '        Accept wildcard characters?  false', '        ']);
      return ls;
    };
    if (b.Parameter !== undefined) { out = ['']; s.ps.forEach(function (p) { var l = about(p, true); if (names(b.Parameter).some(function (w) { return wildRe(w).test(p.v); })) out = out.concat(l.map(function (x) { return x.replace(/^ {4}/, ''); })); }); return out.length > 1 ? out : ['']; }
    if (!h) return out.concat(['    ', 'SYNTAX', i4(typed6(fn, name, true)), '    ', '', 'ALIASES', '    None', '    ', '', 'REMARKS', '    None', '']);
    out = out.concat(['    ', 'SYNOPSIS', prose6(h.synopsis) || '    ', '    ', '    ']);
    var some = b.Examples, all = b.Full || b.Detailed;
    if (!some) { out = out.concat(['SYNTAX', i4(typed6(fn, name, false)), '    ', '    ']); if (bare6(h.description).length) out = out.concat(['DESCRIPTION', prose6(h.description), '    ', '']); }
    if (all && (s.ps.length || s.adv)) { out.push('PARAMETERS'); s.ps.forEach(function (p) { out = out.concat(about(p, !!b.Full)); }); if (s.adv) out = out.concat(['    <CommonParameters>', '        This cmdlet supports the common parameters: Verbose, Debug,', '        ErrorAction, ErrorVariable, WarningAction, WarningVariable,', '        OutBuffer, PipelineVariable, and OutVariable. For more information, see', '        about_CommonParameters (https:/go.microsoft.com/fwlink/?LinkID=113216). ', '    ']); }
    if (some || all) h.example.forEach(function (x, j) { var t = bare6(x), code = (t.shift() || '').trim().replace(/^PS [^>]*>\s*/, ''); out = out.concat(['    -------------------------- EXAMPLE ' + (j + 1) + ' --------------------------', '    ', '    PS C:\\>' + code, '    ']); if (bare6(t).length) out = out.concat([prose6(t), '    ']); out.push('    '); });
    if (!some) { out = out.concat(['', 'RELATED LINKS']); if (h.link) out.push(prose6(h.link)); out.push(''); }
    if (!some && !all) out = out.concat(['REMARKS'], h.example.length ? ['    To see the examples, type: "get-help ' + name + ' -examples".'] : [], ['    For more information, type: "get-help ' + name + ' -detailed".', '    For technical information, type: "get-help ' + name + ' -full".', '']);
    return out;
  }
  var helpWas7 = CMDLETS['get-help'].run, psName9 = function (el, ctx) { var b = bind(el, { pos: ['Name'], named: ['Parameter', 'Category'], sw: ['Examples', 'Full', 'Detailed', 'Online', 'ShowWindow'] }, ctx); return b.Name === undefined ? '' : cell(b.Name); };
  CMDLETS['get-help'].run = CMDLETS.help.run = function (el, ctx) {
    if (!ctx.pc.lang6 || ctx.pc.lang6 && PEST9[low(psName9(el, ctx))] && HELP6[PEST9[low(psName9(el, ctx))].name] && pest9(low(psName9(el, ctx)), ctx)) return helpWas7(el, ctx);
    var b = bind(el, { pos: ['Name'], named: ['Parameter', 'Category'], sw: ['Examples', 'Full', 'Detailed', 'Online', 'ShowWindow'] }, ctx), n = b.Name === undefined ? '' : cell(b.Name), fn = n && (ctx.scope.get('function:' + low(n)) || !CMDLETS[low(ALIAS[low(n)] || n)] && auto6(low(n), ctx, el)), parts, f;
    if (!fn && /\.ps1$/i.test(n) && (parts = ctx.pc.psParts(n)) && (f = ctx.pc.node(parts)) && f.text) try { fn = { src: f.text, body: psParse(f.text), name: ctx.pc.here(ctx.pc.canon(parts)) }; } catch (e) { fn = null; }
    if (!fn) return helpWas7(el, ctx);
    ctx.pc.key('Get-Help'); var h6 = helpOwn6(ctx, fn, fn.name || n, b), t6 = told6(fn), o6 = obj(HELPOBJ6, { Name: fn.name || n, Synopsis: t6 ? bare6(t6.synopsis).join('\n').trim() : '\n' + typed6(fn, fn.name || n, true) + '\n' }); o6.text6 = h6.join('\n'); return [o6];
  };

  /* ── Get-Command, with your own functions among the rest ── */
  var CMD_T = 'System.Management.Automation.CmdletInfo';
  function mine6(ctx) { var s = ctx.scope, seen = {}, out = []; for (; s; s = s.parent) keys(s.vars).forEach(function (k) { var f = s.vars[k]; if (/^function:/.test(k) && !seen[k] && f && f.k === 'sb') { seen[k] = true; out.push(f); } }); return out; }
  var fnInfo6 = function (f) { return obj(CMD_T, { CommandType: 'Function', Name: f.name, Version: f.mod6 ? f.mod6.version : '', Source: f.mod6 ? f.mod6.name : '' }); }, byName6 = function (x, y) { return low(x.p.Name) < low(y.p.Name) ? -1 : 1; };
  var commandWas6 = CMDLETS['get-command'].run;
  CMDLETS['get-command'].run = function (el, ctx) {
    if (!ctx.pc.lang6) return commandWas6.call(this, el, ctx);
    var spec = { pos: this.spec.pos, named: this.spec.named, sw: this.spec.sw.concat(['Syntax']), type: this.spec.type }, b = bind(el, spec, ctx), out, own, some = function (v, t) { return names(v).some(function (w) { return wildRe(w).test(t); }); };
    if (b.Name !== undefined) names(b.Name).forEach(function (n) { if (!/[*?]/.test(n) && !ctx.scope.get('function:' + low(n)) && !CMDLETS[low(ALIAS[low(n)] || n)]) auto6(low(n), ctx, el); });
    if (b.Module !== undefined) names(b.Module).forEach(function (n) { if (!/[*?]/.test(n) && !mods6(ctx.pc)[low(n)]) { var at = findMod6(ctx.pc, n); if (at) loadMod6(ctx, el, at, {}); } });
    own = mine6(ctx).filter(function (f) { var bits = f.name.split('-'); return (b.Name === undefined || some(b.Name, f.name)) && (b.Module === undefined || f.mod6 && some(b.Module, f.mod6.name)) && (b.Verb === undefined || some(b.Verb, bits[0])) && (b.Noun === undefined || some(b.Noun, bits.slice(1).join('-'))) && (b.CommandType === undefined || /^function$/i.test(cell(b.CommandType))); });
    if (b.Syntax) { if (own.length) return own.map(function (f) { return '\n' + typed6(f, f.name, true) + '\n'; }); return ['(The practice PC’s Get-Command shows -Syntax for your own functions. `Get-Help` shows it for the rest.)']; }
    if (own.length && b.Name !== undefined && !names(b.Name).some(function (n) { return /[*?]/.test(n); }) && names(b.Name).length === own.length) return own.map(fnInfo6);
    if (b.Module !== undefined) {
      out = keys(CMDLETS).map(function (k) { return CMDLETS[k]; }).filter(function (c) { return c.mod && MODS[c.mod] && some(b.Module, MODS[c.mod][1]) && (b.Verb === undefined || some(b.Verb, c.name.split('-')[0])) && (b.Name === undefined || some(b.Name, c.name)); }).map(function (c) { var m = MODS[c.mod]; return obj(CMD_T, { CommandType: m[0], Name: c.name, Version: m[2], Source: m[1] }); });
      return out.concat(own.map(fnInfo6)).sort(byName6);
    }
    if (b.CommandType !== undefined && /^function$/i.test(cell(b.CommandType))) return own.map(fnInfo6).sort(byName6);
    out = commandWas6.call(this, el, ctx); if (!own.length) return out;
    var tail = out.filter(function (x) { return !isObj(x); }); return out.filter(isObj).concat(own.map(fnInfo6)).sort(byName6).concat(tail);
  };

  /* ── lengths of time ── */
  def('New-TimeSpan', 'u', { pos: ['Start', 'End'], named: ['LastWriteTime', 'Days', 'Hours', 'Minutes', 'Seconds'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), now = dt(TODAY + ' ' + NOW + ':22'), when = function (v) { var d = date5(v, true); if (!d) ctx.stop(el, 'Cannot bind parameter \'Start\'. Cannot convert value "' + cell(v) + '" to type "System.DateTime". Error: "String was not recognized as a valid DateTime."', 'InvalidArgument: (:) [New-TimeSpan], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('New-TimeSpan')); return d; };
    if (['Days', 'Hours', 'Minutes', 'Seconds'].some(function (k) { return b[k] !== undefined; })) return [span6(num6(b.Days || 0, ctx) * 86400 + num6(b.Hours || 0, ctx) * 3600 + num6(b.Minutes || 0, ctx) * 60 + num6(b.Seconds || 0, ctx))];
    var from = b.Start !== undefined ? [b.Start] : b.LastWriteTime !== undefined ? [b.LastWriteTime] : input.length ? input.map(function (x) { return isObj(x) ? prop(x, 'LastWriteTime') : x; }) : [b.End === undefined ? null : now];
    return from.map(function (s) { return s === null ? span6(0) : span6((js5(b.End === undefined ? now : when(b.End)) - js5(when(s))) / 1000); });
  });

  /* ── tasks made in PowerShell ── what to run, when, and how it behaves are three objects, and registering puts them together */
  var TS_ = 'Microsoft.Management.Infrastructure.CimInstance#Root/Microsoft/Windows/TaskScheduler/MSFT_', DAY6 = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var act6 = function (t) { var o = obj(ACT_T, { Id: null, Arguments: t.args || null, Execute: t.exe, WorkingDirectory: t.dir || null, PSComputerName: '' }); o.str = 'MSFT_TaskExecAction'; o.act6 = { exe: t.exe, args: t.args || '', dir: t.dir || '' }; return o; };
  def('New-ScheduledTaskAction', 'sched', { pos: ['Execute', 'Argument', 'WorkingDirectory'], named: ['Id', 'CimSession'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx); if (b.Execute === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Execute.', 'InvalidArgument: (:) [New-ScheduledTaskAction], ParameterBindingException', 'MissingMandatoryParameter,New-ScheduledTaskAction');
    return [act6({ exe: cell(b.Execute), args: b.Argument === undefined ? '' : cell(b.Argument), dir: b.WorkingDirectory === undefined ? '' : cell(b.WorkingDirectory) })];
  });
  /* The time after -At: 17:30, 5:30pm, 3am, or a date and time. */
  function at6(v) {
    var m; if (v && v._d !== undefined) return v; v = cell(v).trim();
    if ((m = /^(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?$/i.exec(v)) && (m[2] || m[3])) { var h = +m[1]; if (m[3]) { if (h < 1 || h > 12) return null; h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0); } return h > 23 || +(m[2] || 0) > 59 ? null : dt(TODAY + ' ' + two(h) + ':' + (m[2] || '00') + ':00'); }
    return date5(v, true);
  }
  def('New-ScheduledTaskTrigger', 'sched', { pos: [], named: ['At', 'DaysOfWeek', 'DaysInterval', 'WeeksInterval', 'User', 'RandomDelay', 'RepetitionInterval', 'RepetitionDuration', 'CimSession'], sw: ['Once', 'Daily', 'Weekly', 'AtLogOn', 'AtStartup'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), kind = b.Once ? 'Once' : b.Weekly ? 'Weekly' : b.Daily ? 'Daily' : b.AtLogOn ? 'AtLogOn' : b.AtStartup ? 'AtStartup' : null, timed = /^(Once|Daily|Weekly)$/.test(kind || ''), when, days, bits;
    if (!kind) ctx.stop(el, 'Parameter set cannot be resolved using the specified named parameters.', 'InvalidArgument: (:) [New-ScheduledTaskTrigger], ParameterBindingException', 'AmbiguousParameterSet,New-ScheduledTaskTrigger');
    if (timed && b.At === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: At' + (kind === 'Weekly' && b.DaysOfWeek === undefined ? ' DaysOfWeek' : '') + '.', 'InvalidArgument: (:) [New-ScheduledTaskTrigger], ParameterBindingException', 'MissingMandatoryParameter,New-ScheduledTaskTrigger');
    when = timed ? at6(b.At) : null;
    if (timed && !when) ctx.stop(el, 'Cannot process argument transformation on parameter \'At\'. Cannot convert value "' + cell(b.At) + '" to type "System.DateTime". Error: "String was not recognized as a valid DateTime."', 'InvalidData: (:) [New-ScheduledTaskTrigger], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError,New-ScheduledTaskTrigger');
    days = b.DaysOfWeek === undefined ? [] : names(b.DaysOfWeek).map(function (d) { var i = DAY6.map(low).indexOf(low(d)); if (i < 0) ctx.stop(el, 'Cannot process argument transformation on parameter \'DaysOfWeek\'. Cannot convert value "' + d + '" to type "System.DayOfWeek".', 'InvalidData: (:) [New-ScheduledTaskTrigger], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError,New-ScheduledTaskTrigger'); return i; }).sort();
    if (kind === 'Weekly' && !days.length) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: DaysOfWeek.', 'InvalidArgument: (:) [New-ScheduledTaskTrigger], ParameterBindingException', 'MissingMandatoryParameter,New-ScheduledTaskTrigger');
    bits = when ? dateText(when, 'yyyy-MM-ddTHH:mm:ss') : null;
    var p = { Enabled: true, EndBoundary: null, ExecutionTimeLimit: null, Id: null, Repetition: 'MSFT_TaskRepetitionPattern', StartBoundary: bits };
    if (kind === 'Daily') p.DaysInterval = b.DaysInterval === undefined ? 1 : num(b.DaysInterval); if (kind === 'Weekly') { p.DaysOfWeek = days.reduce(function (n, d) { return n + Math.pow(2, d); }, 0); p.WeeksInterval = 1; } if (timed) p.RandomDelay = null; if (kind === 'AtLogOn') { p.Delay = null; p.UserId = b.User === undefined ? null : cell(b.User); } p.PSComputerName = '';
    var o = obj(TS_ + { Once: 'TaskTimeTrigger', Daily: 'TaskDailyTrigger', Weekly: 'TaskWeeklyTrigger', AtLogOn: 'TaskLogonTrigger', AtStartup: 'TaskBootTrigger' }[kind], p); o.str = o._t.replace(/^.*\//, ''); o.trg6 = { kind: kind, when: when, days: days, every: p.DaysInterval || 1, user: b.User === undefined ? null : cell(b.User) }; return [o];
  });
  /* A task's settings, as they are unless something else is asked for: not started late, and not on battery. */
  var SET6 = { late: false, battery: false, wake: false, limit: '' };
  var setObj6 = function (s) { var o = obj(TS_ + 'TaskSettings3', { AllowDemandStart: true, AllowHardTerminate: true, Compatibility: en('Vista', 2), DeleteExpiredTaskAfter: null, DisallowStartIfOnBatteries: !s.battery, Enabled: true, ExecutionTimeLimit: s.limit || 'PT72H', Hidden: false, IdleSettings: 'MSFT_TaskIdleSettings', MultipleInstances: en('IgnoreNew', 2), NetworkSettings: 'MSFT_TaskNetworkSettings', Priority: 7, RestartCount: 0, RestartInterval: null, RunOnlyIfIdle: false, RunOnlyIfNetworkAvailable: false, StartWhenAvailable: s.late, StopIfGoingOnBatteries: !s.keep, WakeToRun: s.wake }); o.str = 'MSFT_TaskSettings3'; o.set6 = s; return o; };
  def('New-ScheduledTaskSettingsSet', 'sched', { pos: [], named: ['ExecutionTimeLimit', 'RestartCount', 'RestartInterval', 'MultipleInstances', 'Priority', 'Compatibility', 'IdleDuration', 'CimSession'], sw: ['StartWhenAvailable', 'AllowStartIfOnBatteries', 'DontStopIfGoingOnBatteries', 'WakeToRun', 'Hidden', 'RunOnlyIfNetworkAvailable', 'RunOnlyIfIdle', 'Disable'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), lim = b.ExecutionTimeLimit; return [setObj6({ late: !!b.StartWhenAvailable, battery: !!b.AllowStartIfOnBatteries, keep: !!b.DontStopIfGoingOnBatteries, wake: !!b.WakeToRun, limit: lim && lim.p ? 'PT' + (lim.p.TotalHours % 1 ? lim.p.TotalMinutes + 'M' : lim.p.TotalHours + 'H') : '' })];
  });
  def('New-ScheduledTaskPrincipal', 'sched', {}, 'missing');
  /* When a trigger next goes off, from now. */
  function next6(g) {
    if (!g.when) return 'N/A';
    var hm = g.when._d.slice(11), now = TODAY + ' ' + NOW + ':22', d = dt(TODAY + ' ' + hm), k; if (g.kind === 'Once') return g.when._d;
    for (k = 0; k < 15; k++, d = dateMethod5(d, 'adddays', [1])) if (js5(d) > js5(dt(now)) && (g.kind !== 'Weekly' || g.days.indexOf(js5(d).getUTCDay()) >= 0)) return d._d;
    return 'N/A';
  }
  var regErr6 = function (ctx, el, msg, cat, code) { ctx.error(el, msg, cat + ': (PS_ScheduledTask:Root/Microsoft/...S_ScheduledTask) [' + el.who + '], CimException', 'HRESULT ' + code + ',' + el.who); };
  function taskUp6(t, act, trg, set) {
    if (act) { t.exe = act.exe; t.args = act.args; t.dir = act.dir; }
    if (trg) { t.type = { Once: 'One Time Only', Daily: 'Daily ', Weekly: 'Weekly', AtLogOn: 'At logon time', AtStartup: 'At system start up' }[trg.kind]; t.next = next6(trg); t.start = trg.when ? trg.when._d.slice(11) : 'N/A'; t.sdate = trg.when ? trg.when._d.slice(0, 10) : 'N/A'; t.days = trg.kind === 'Daily' ? 'Every ' + trg.every + ' day(s)' : trg.kind === 'Weekly' ? trg.days.map(function (d) { return DAY6[d].slice(0, 3).toUpperCase(); }).join(', ') : 'N/A'; }
    if (set) t.set6 = set; if (!t.set6) t.set6 = SET6; return t;
  }
  var first6 = function (v, k) { return flat(v === undefined ? [] : v).filter(function (x) { return x && x[k]; })[0]; };
  def('Register-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath', 'Action', 'Trigger', 'Settings', 'User', 'Password', 'RunLevel', 'Description'], named: ['Principal', 'InputObject', 'Xml', 'CimSession'], sw: ['Force'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, a = first6(b.Action, 'act6'), g = first6(b.Trigger, 'trg6'), s = first6(b.Settings, 'set6'), need = b.TaskName === undefined ? 'TaskName' : b.Action === undefined ? 'Action' : null, path = b.TaskPath === undefined ? '\\' : ('\\' + cell(b.TaskPath).replace(/^\\|\\$/g, '') + '\\').replace(/^\\\\$/, '\\'), name, sys, old, t;
    if (need) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ' + need + '.', 'InvalidArgument: (:) [Register-ScheduledTask], ParameterBindingException', 'MissingMandatoryParameter,Register-ScheduledTask');
    if (!a) ctx.stop(el, 'Cannot process argument transformation on parameter \'Action\'. Cannot convert the "' + cell(b.Action) + '" value of type "' + typeName(flat(b.Action)[0]) + '" to type "Microsoft.Management.Infrastructure.CimInstance".', 'InvalidData: (:) [Register-ScheduledTask], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError,Register-ScheduledTask');
    if (b.Trigger !== undefined && !g) ctx.stop(el, 'Cannot process argument transformation on parameter \'Trigger\'. Cannot convert the "' + cell(b.Trigger) + '" value of type "' + typeName(flat(b.Trigger)[0]) + '" to type "Microsoft.Management.Infrastructure.CimInstance".', 'InvalidData: (:) [Register-ScheduledTask], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError,Register-ScheduledTask');
    name = cell(b.TaskName).replace(/^\\/, ''); if (/\\/.test(name)) { path = '\\' + name.split('\\').slice(0, -1).join('\\') + '\\'; name = name.split('\\').pop(); }
    sys = b.User !== undefined && /^(nt authority\\)?system$/i.test(cell(b.User));
    if (!pc.admin && (sys || /^highest$/i.test(cell(b.RunLevel || '')) || b.User !== undefined && low(cell(b.User)).split('\\').pop() !== low(pc.who()) || g && (g.kind === 'AtStartup' || g.kind === 'AtLogOn' && g.user === null))) { regErr6(ctx, el, 'Access is denied.', 'PermissionDenied', '0x80070005'); return []; }
    old = pc.findTask(name, path);
    if (old && !b.Force) { regErr6(ctx, el, 'Cannot create a file when that file already exists.', 'ResourceExists', '0x800700b7'); return []; }
    if (old) pc.tasks = pc.tasks.filter(function (x) { return x !== old; });
    t = taskUp6({ path: path, name: name, state: 'Ready', next: 'N/A', last: null, result: 267011, author: HOST + '\\' + pc.who(), user: sys ? 'SYSTEM' : pc.who(), type: 'On demand only', start: 'N/A', sdate: 'N/A', days: 'N/A', mode: sys ? 'Background only' : 'Interactive only', own: sys ? null : pc.who(), desc: b.Description === undefined ? '' : cell(b.Description), trg6: g ? g.trg6 : null }, a.act6, g && g.trg6, s && s.set6);
    pc.tasks.push(t); pc.tasks.sort(function (x, y) { return x.path === y.path ? (low(x.name) < low(y.name) ? -1 : 1) : x.path === '\\' ? -1 : y.path === '\\' ? 1 : low(x.path) < low(y.path) ? -1 : 1; });
    return [pc.taskObj(t)];
  });
  def('Set-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['Action', 'Trigger', 'Settings', 'User', 'InputObject', 'CimSession'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, a = first6(b.Action, 'act6'), g = first6(b.Trigger, 'trg6'), s = first6(b.Settings, 'set6'), out = [];
    taskTargets(el, ctx, b, input).forEach(function (t) { if (!pc.mayRunTasks(t)) return ctx.error(el, 'Access is denied.', 'PermissionDenied: (PS_ScheduledTask:Root/Microsoft/...S_ScheduledTask) [Set-ScheduledTask], CimException', 'HRESULT 0x80070005,Set-ScheduledTask'); taskUp6(t, a && a.act6, g && g.trg6, s && s.set6); if (g) t.trg6 = g.trg6; out.push(pc.taskObj(t)); });
    return out;
  });
  def('Unregister-ScheduledTask', 'sched', { pos: ['TaskName', 'TaskPath'], named: ['InputObject', 'CimSession'], sw: [] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [], ask = b.Confirm === false ? {} : { Confirm: true };
    taskTargets(el, ctx, b, input).forEach(function (t) {
      var text = 'Performing operation \'Delete\' on Target \'' + t.path + t.name + '\'.';
      if (b.WhatIf) { out.push({ _host: 'What if: ' + text }); return; }
      if (ask.Confirm && !sure6(ctx, ask, text, out)) return;
      if (!pc.mayRunTasks(t)) return ctx.error(el, 'Access is denied.', 'PermissionDenied: (PS_ScheduledTask:Root/Microsoft/...S_ScheduledTask) [Unregister-ScheduledTask], CimException', 'HRESULT 0x80070005,Unregister-ScheduledTask');
      pc.tasks = pc.tasks.filter(function (x) { return x !== t; });
    });
    return out;
  });
  var taskObjWas6 = PC.prototype.taskObj;
  PC.prototype.taskObj = function (t) {
    var o = taskObjWas6.call(this, t); if (!this.lang6) return o;
    o.p.Actions = [act6(t)]; o.p.Settings = setObj6(t.set6 || SET6);
    return o;
  };
  /* powershell.exe with something to do: -File and a script, or -Command and a line. It opens a PowerShell of its own, does that, and
     closes. words: what came after its name. Gives back what it showed and its exit code: 0, 1 if an error stopped it, or the script's own. */
  PC.prototype.child6 = function (words, cwd) {
    var pc = this, k = 0, w, pol = null, what = null, rest = [], q = function (s) { return /^[-\w.:\\\/$]+$/.test(s) ? s : '\'' + s.replace(/'/g, '\'\'') + '\''; };
    for (; k < words.length; k++) {
      w = low(words[k]); if (!/^[-\/]/.test(w)) { what = 'c'; rest = words.slice(k); break; } w = w.slice(1);
      if (/^(noprofile|nop|noninteractive|noni|nologo|nol|noexit|noe|sta|mta)$/.test(w)) continue;
      if (/^(ex|ep|exec|executionpolicy)$/.test(w)) { pol = words[++k]; continue; } if (/^(w|win|windowstyle|version|v|inputformat|outputformat|configurationname)$/.test(w)) { k++; continue; }
      if (/^(f|file)$/.test(w)) { what = 'f'; rest = words.slice(k + 1); break; } if (/^(c|command)$/.test(w)) { what = 'c'; rest = words.slice(k + 1); break; }
      return { code: 4294770688, out: [words[k] + ' : The term \'' + words[k] + '\' isn’t one of the settings this practice PC’s powershell.exe knows: -NoProfile, -ExecutionPolicy, -File and -Command.'] };
    }
    var keep = [pc.cwd, pc.more6, pc.policy.Process, pc.held, pc.err, pc.line, pc.exit6, CTX6], full, f, parts, code, out = [], ctx, bad = 0;
    pc.cwd = cwd; pc.shells.push({ sh: 'ps', cwd: cwd, scope: new Scope() }); pc.more6 = null; pc.held = 1; pc.exit6 = undefined; if (pol) pc.policy.Process = { bypass: 'Bypass', unrestricted: 'Unrestricted', remotesigned: 'RemoteSigned', restricted: 'Restricted', allsigned: 'AllSigned' }[low(pol)] || pol;
    try {
      if (what === 'f') {
        parts = rest.length && pc.psParts(rest[0]); f = parts && pc.node(parts);
        if (!f || f.d || !/\.ps1$/i.test(rest[0])) return { code: 4294770688, out: ['The argument \'' + (rest[0] || '') + '\' to the -File parameter does not exist. Provide the path to an existing \'.ps1\' file as an argument to the -File parameter.'] };
        full = pc.here(pc.canon(parts)); code = '& \'' + full.replace(/'/g, '\'\'') + '\'' + rest.slice(1).map(function (a) { return ' ' + (/^-[A-Za-z]/.test(a) ? a : q(a)); }).join('');
      } else code = rest.join(' ');
      ctx = new Ctx(pc, pc.shells[pc.shells.length - 1].scope, code, null); ctx.in6 = true; ctx.items = out;
      try { psParse(code).forEach(function (s) { runStmt(s, ctx); }); } catch (e) { if (e instanceof Exit6) { pc.exit6 = e.code; out = out.concat(e.out); } else if (e instanceof Wait6) return { wait: true, code: 267009, out: out.concat(e.out) }; else if (e instanceof PsSyntax) { out.push({ _host: parseErrText(ctx, e) }); bad = 1; } else if (e instanceof PsErr) { out = out.concat(e.out || []); shown6({ pc: pc, items: out }, e.text); bad = 1; } else throw e; }
      return { code: bad || pc.exit6 || 0, out: out };
    } finally { pc.shells.pop(); pc.cwd = keep[0]; pc.more6 = keep[1]; if (keep[2] === undefined) delete pc.policy.Process; else pc.policy.Process = keep[2]; pc.held = keep[3]; pc.err = keep[4]; pc.line = keep[5]; pc.exit6 = keep[6]; CTX6 = keep[7]; }
  };
  /* A command line in pieces, as Windows gives it to a program: quotes keep words together. */
  function words6(t) { return (String(t || '').match(/(?:"[^"]*"|[^\s"])+/g) || []).map(function (w) { return w.replace(/"/g, ''); }); }
  /* A task that starts PowerShell really runs its script, in C:\Windows\System32 unless it was told where, and with nobody to see or answer. */
  var runTaskWas6 = PC.prototype.runTask;
  PC.prototype.runTask = function (t, said) {
    if (!this.lang6 || !/(^|\\)powershell(\.exe)?$/i.test(t.exe)) return runTaskWas6.call(this, t, said);
    var at = t.dir && this.parts(t.dir), r; t.last = TODAY + ' ' + NOW + ':22';
    if (t.dir && !(at && this.node(at) && this.node(at).d)) { t.result = 2147942667; return said; }
    r = this.child6(words6(t.args), at ? this.canon(at) : ['C:', 'Windows', 'System32']); t.result = r.code; if (r.wait) t.state = 'Running'; this.lastOut6 = r.out; return said;
  };

  /* ── modules ── a folder of your own among $env:PSModulePath's, with a .psm1 of the same name in it, and a manifest (.psd1) for its facts */
  var MOD_T = 'System.Management.Automation.PSModuleInfo', MODCOLS = [['ModuleType', 10, '', 'ModuleType'], ['Version', 10, '', 'Version'], ['Name', 35, '', 'Name'], ['ExportedCommands', null, '', function (o) { var t = '{' + o.fns6.join(', ') + '}'; return t.length > 60 ? t.slice(0, 57) + '...' : t; }]];
  TYPES[MOD_T] = { custom: function (list) {
    var gs = []; list.forEach(function (o) { var g = gs[gs.length - 1]; if (!g || g.d !== o.dir6) gs.push(g = { d: o.dir6, rows: [] }); g.rows.push(o); });
    return gs.map(function (g) { return (g.d ? '\n\n    Directory: ' + g.d + '\n\n' : '') + '\n' + table(g.rows, viewCols(MODCOLS), false) + '\n'; }).join('');
  }, table: MODCOLS, list: ['Name', 'Path', 'Description', 'ModuleType', 'Version', 'ExportedCommands'] };
  function modPaths6(pc) { return ['C:\\Users\\' + pc.who() + '\\Documents\\WindowsPowerShell\\Modules', 'C:\\Program Files\\WindowsPowerShell\\Modules', 'C:\\WINDOWS\\system32\\WindowsPowerShell\\v1.0\\Modules']; }
  function mods6(pc) { var f = pc.shells[pc.shells.length - 1]; return f.mods6 || (f.mods6 = {}); }
  /* A folder's module: Name.psd1 or Name.psm1 in it, or in a folder for its newest version. */
  function inFolder6(pc, parts, name) {
    var d = pc.node(parts), f, v; if (!d || !d.d) return null;
    if ((f = d.k[low(name) + '.psd1'] || d.k[low(name) + '.psm1'])) return { name: f.n.replace(/\.ps[dm]1$/i, ''), dir: d, at: pc.canon(parts), f: f };
    v = keys(d.k).filter(function (k) { return d.k[k].d && /^\d+(\.\d+)+$/.test(k); }).sort(function (x, y) { var a = x.split('.').map(Number), b = y.split('.').map(Number), j; for (j = 0; j < 4; j++) if ((a[j] || 0) !== (b[j] || 0)) return (b[j] || 0) - (a[j] || 0); return 0; })[0];
    return v ? inFolder6(pc, parts.concat([v]), name) : null;
  }
  function findMod6(pc, name) { var l = modPaths6(pc), k, hit; for (k = 0; k < l.length; k++) if ((hit = inFolder6(pc, pc.parts(l[k] + '\\' + name) || [], name))) { hit.root = l[k]; return hit; } return null; }
  /* A manifest's settings, by name. */
  function facts6(pc, f) { try { var s = psParse(f.text || ''), e = s[0] && s[0].els && s[0].els[0]; return e && e.e && e.e.k === 'hash' ? ev(e.e, new Ctx(pc, new Scope(), f.text, null)) : null; } catch (x) { if (x instanceof PsErr || x instanceof PsSyntax) return null; throw x; } }
  function text6(pc, at) {      // what a module has, before it's loaded: its version, its .psm1, and the functions it would hand over
    var man = /\.psd1$/i.test(at.f.n) ? facts6(pc, at.f) : null, root = man ? cell(man.rootmodule || man.moduletoprocess || '') : at.f.n, psm = root ? at.dir.k[low(root)] || at.dir.k[low(root) + '.psm1'] : null, all = [], keep;
    if (psm && psm.text) psm.text.replace(/<#[\s\S]*?#>/g, '').replace(/^[ \t]*function\s+([A-Za-z_][\w-]*)/gim, function (m, n) { all.push(n); return m; });
    keep = psm && /^\s*Export-ModuleMember\b/im.test(psm.text || '') ? (/^\s*Export-ModuleMember\s+(?:-Function\s+)?(?:@\()?([^\n)]*)/im.exec(psm.text)[1].split(',').map(function (x) { return x.trim().replace(/^['"]|['"]$/g, ''); })) : ['*'];
    var out = function (want) { all = all.filter(function (n) { return want.some(function (w) { return wildRe(w).test(n); }); }); }; out(keep); if (man && man.functionstoexport !== undefined) out(flat(man.functionstoexport).map(cell));
    return { man: man, psm: psm, version: man ? cell(man.moduleversion || '0.0') : '0.0', type: psm ? 'Script' : man ? 'Manifest' : 'Script', fns: all.sort(function (a, b) { return low(a) < low(b) ? -1 : 1; }) };
  }
  function modObj6(m) { var o = obj(MOD_T, { ModuleType: m.type, Version: ver9(m.version) || m.version, Name: m.name, Path: m.path, ModuleBase: m.base, Description: m.desc || '', Author: m.author || '', ExportedFunctions: m.fns, ExportedCommands: m.fns }); o.fns6 = m.fns; o.str = m.name; o.mod6 = m; return o; }
  function loadMod6(ctx, el, at, b) {
    var pc = ctx.pc, t = text6(pc, at), path = pc.here(at.at.concat([at.f.n])), g = ctx.scope, m, c, stmts, fail = function (msg, cat, fq) { throw new PsErr(psErrText(ctx, el.at, el.end, 'Import-Module', msg, cat, fq + ',Microsoft.PowerShell.Commands.ImportModuleCommand')); };
    while (g.parent) g = g.parent;
    if (/\.psd1$/i.test(at.f.n) && !t.man) fail('The module manifest \'' + path + '\' could not be processed because it is not a valid Windows PowerShell module manifest file.', 'InvalidData: (:) [Import-Module], ParseException', 'Modules_InvalidManifest');
    m = { name: at.name, version: t.version, type: t.type, base: pc.here(at.at), path: t.psm ? pc.here(at.at.concat([t.psm.n])) : path, scope: new Scope(g), fns: [], only: null, desc: t.man ? cell(t.man.description || '') : '', author: t.man ? cell(t.man.author || '') : '' };
    if (t.man && !t.psm && (t.man.rootmodule || t.man.moduletoprocess)) fail('The module to process \'' + cell(t.man.rootmodule || t.man.moduletoprocess) + '\', listed in field \'ModuleToProcess/RootModule\' of module manifest \'' + path + '\' was not processed because no valid module was found in any module directory.', 'ResourceUnavailable: (' + at.name + ':String) [Import-Module], PSInvalidOperationException', 'Modules_ModuleFileNotFound');
    if (t.psm) {
      if (pc.policyNow() === 'Restricted') fail('File ' + m.path + ' cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.', 'SecurityError: (:) [Import-Module], PSSecurityException', 'UnauthorizedAccess');
      [at.f, t.psm].forEach(function (f) { var w = unsigned9(pc, f, pc.here(at.at.concat([f.n]))); if (w) fail(w, 'SecurityError: (:) [Import-Module], PSSecurityException', 'UnauthorizedAccess'); });
      if (b.Verbose) ctx.items.push({ _host: 'VERBOSE: Loading module from path \'' + m.path + '\'.' });
      c = new Ctx(pc, m.scope, t.psm.text || '', m.path); c.mod6 = m; c.items = [];
      try { stmts = psParse(t.psm.text || ''); } catch (e) { if (e instanceof PsSyntax) throw new PsErr(parseErrText(c, e)); throw e; }
      try { runBody(stmts, c); } finally { c.items.forEach(function (x) { ctx.items.push(x); }); }
      keys(m.scope.vars).filter(function (k) { return /^function:/.test(k); }).forEach(function (k) { var f = m.scope.vars[k]; f.mod6 = m; if ((!m.only || m.only.some(function (w) { return wildRe(w).test(f.name); })) && (!t.man || t.man.functionstoexport === undefined || flat(t.man.functionstoexport).some(function (w) { return wildRe(cell(w)).test(f.name); }))) m.fns.push(f.name); });
      m.fns.sort(function (x, y) { return low(x) < low(y) ? -1 : 1; });
      m.fns.forEach(function (n) { if (b.Verbose) ctx.items.push({ _host: 'VERBOSE: Importing function \'' + n + '\'.' }); g.set('function:' + n, m.scope.get('function:' + low(n))); });
    }
    mods6(pc)[low(m.name)] = m;
    if (!b.DisableNameChecking && !b.quiet && m.fns.some(function (n) { return /-/.test(n) && !verbs6.some(function (v) { return low(v[0]) === low(n.split('-')[0]); }); })) ctx.items.push({ _host: wrapText('WARNING: The names of some imported commands from the module \'' + m.name + '\' include unapproved verbs that might make them less discoverable. To find the commands with unapproved verbs, run the Import-Module command again with the Verbose parameter. For a list of approved verbs, type Get-Verb.', WRAP) });
    return m;
  }
  function dropMod6(pc, m, g) { while (g.parent) g = g.parent; m.fns.forEach(function (n) { var k = 'function:' + low(n); if (g.vars[k] && g.vars[k].mod6 === m) delete g.vars[k]; }); delete mods6(pc)[low(m.name)]; }
  /* A name nothing here answers to: if a module in one of the usual folders has it, PowerShell loads the module there and then. */
  function auto6(name, ctx, el) {
    var pc = ctx.pc, l = modPaths6(pc), k, hit = null; if (!/^[a-z_][\w-]*$/.test(name)) return undefined;
    for (k = 0; k < l.length && !hit; k++) { var d = pc.node(pc.parts(l[k]) || []); if (d && d.d) keys(d.k).forEach(function (n) { if (hit || !d.k[n].d || mods6(pc)[n]) return; var at = findMod6(pc, n); if (at && text6(pc, at).fns.some(function (f) { return low(f) === name; })) hit = at; }); }
    if (!hit) return undefined;
    try { loadMod6(ctx, el, hit, { quiet: true }); } catch (e) {
      if (!(e instanceof PsErr)) throw e;
      throw new PsErr(psErrText(ctx, el.at, el.at + el.name.length, el.name, 'The \'' + el.name + '\' command was found in the module \'' + hit.name + '\', but the module could not be loaded. For more information, run \'Import-Module ' + hit.name + '\'.', 'ObjectNotFound: (' + el.name + ':String) [], CommandNotFoundException', 'CouldNotAutoloadMatchingModule'));
    }
    return ctx.scope.get('function:' + name);
  }
  def('Import-Module', 'c', { pos: ['Name'], named: ['Function', 'RequiredVersion', 'MinimumVersion', 'Prefix', 'Scope', 'ErrorVariable'], sw: ['Force', 'PassThru', 'Global', 'DisableNameChecking', 'NoClobber'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    (b.Name === undefined ? input : flat(b.Name)).forEach(function (x) {
      var n = cell(isObj(x) ? x.str : x), at = null, parts, d, was, base, m;
      if (/[\\\/]/.test(n)) { parts = pc.psParts(n); d = parts && pc.node(parts); if (d && d.d) at = inFolder6(pc, parts, d.n || parts[parts.length - 1]); else if (d && /\.ps[dm1]1?$/i.test(d.n)) at = { name: d.n.replace(/\.\w+$/, ''), dir: pc.node(parts.slice(0, -1)), at: pc.canon(parts.slice(0, -1)), f: d }; }
      else at = findMod6(pc, n);
      if (!at && MODS6.some(function (z) { return low(z[1]) === low(n); })) return;
      if (!at) return ctx.error(el, 'The specified module \'' + n + '\' was not loaded because no valid module file was found in any module directory.', 'ResourceUnavailable: (' + n + ':String) [Import-Module], FileNotFoundException', 'Modules_ModuleNotFound,Microsoft.PowerShell.Commands.ImportModuleCommand');
      was = mods6(pc)[low(at.name)]; if (was && !b.Force) { if (b.PassThru) out.push(modObj6(was)); return; }
      if (was) dropMod6(pc, was, ctx.scope); m = loadMod6(ctx, el, at, b); if (b.PassThru) out.push(modObj6(m));
    });
    return out;
  });
  var MODS6 = [['Manifest', 'Microsoft.PowerShell.Management', '3.1.0.0', ['Add-Computer', 'Add-Content', 'Checkpoint-Computer', 'Clear-Content', 'Clear-EventLog']], ['Manifest', 'Microsoft.PowerShell.Utility', '3.1.0.0', ['Add-Member', 'Add-Type', 'Clear-Variable', 'Compare-Object', 'ConvertFrom-Csv']], ['Script', 'PSReadline', '2.0.0', ['Get-PSReadLineKeyHandler', 'Get-PSReadLineOption', 'Remove-PSReadLineKeyHandler']]];
  def('Get-Module', 'c', { pos: ['Name'], named: ['FullyQualifiedName', 'PSSession'], sw: ['ListAvailable', 'All', 'Refresh'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, some = function (n) { return b.Name === undefined || names(b.Name).some(function (w) { return wildRe(w).test(n); }); }, out = [];
    if (b.ListAvailable) {
      modPaths6(pc).forEach(function (p) { var d = pc.node(pc.parts(p) || []); if (d && d.d) keys(d.k).sort().forEach(function (k) { var at = d.k[k].d && findMod6(pc, k), t, o; if (!at || !some(at.name)) return; t = text6(pc, at); o = modObj6({ name: at.name, version: t.version, type: t.type, base: pc.here(at.at), path: pc.here(at.at.concat([at.f.n])), fns: t.fns, desc: t.man ? cell(t.man.description || '') : '', author: t.man ? cell(t.man.author || '') : '' }); o.dir6 = p; out.push(o); }); });
      return b.Name === undefined ? out.concat(['(The practice PC lists the modules you’ve added. A real PC lists Windows’ own as well, and there are dozens.)']) : out;
    }
    out = MODS6.map(function (m) { return modObj6({ type: m[0], name: m[1], version: m[2], fns: m[3], path: 'C:\\WINDOWS\\system32\\WindowsPowerShell\\v1.0\\Modules\\' + m[1] + '\\' + m[1] + '.psd1', base: 'C:\\WINDOWS\\system32\\WindowsPowerShell\\v1.0\\Modules\\' + m[1] }); }).concat(keys(mods6(pc)).map(function (k) { return modObj6(mods6(pc)[k]); }));
    return out.filter(function (o) { return some(o.p.Name); }).sort(byName6);
  });
  def('Remove-Module', 'c', { pos: ['Name'], named: ['ModuleInfo', 'FullyQualifiedName'], sw: ['Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc;
    (b.Name === undefined ? input.map(function (x) { return x && x.str || cell(x); }) : names(b.Name)).forEach(function (n) {
      var hit = keys(mods6(pc)).filter(function (k) { return wildRe(n).test(mods6(pc)[k].name); }); hit.forEach(function (k) { dropMod6(pc, mods6(pc)[k], ctx.scope); });
      if (!hit.length && !/[*?]/.test(n)) ctx.error(el, 'No modules were removed. Verify that the specification of modules to remove is correct and those modules exist in the runspace.', 'ResourceUnavailable: (:) [Remove-Module], InvalidOperationException', 'Modules_NoModulesRemoved,Microsoft.PowerShell.Commands.RemoveModuleCommand');
    });
    return [];
  });
  def('Export-ModuleMember', 'c', { pos: ['Function'], named: ['Variable', 'Alias', 'Cmdlet'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx); if (!ctx.mod6) ctx.stop(el, 'The Export-ModuleMember cmdlet can only be called from inside a module.', 'PermissionDenied: (:) [Export-ModuleMember], InvalidOperationException', 'Modules_CanOnlyExecuteExportModuleMemberInsideAModule,Microsoft.PowerShell.Commands.ExportModuleMemberCommand');
    ctx.mod6.only = (ctx.mod6.only || []).concat(b.Function === undefined ? [] : names(b.Function)); return [];
  });
  var guid6 = function (t) { var h = sha256('loop module ' + t).toLowerCase(); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); };
  /* A manifest's lines, each setting with a comment that says what it's for. */
  function manifest9(name, who, b) {
    var q = function (v) { return '\'' + cell(v).replace(/'/g, '\'\'') + '\''; }, list = function (v) { var l = flat(v); return l.length ? l.map(q).join(', ') : '@()'; };
    var line = function (say, k, v, given) { return ['# ' + say, given === false ? '# ' + k + ' = \'\'' : k + ' = ' + v, '']; };
    return ['#', '# Module manifest for module \'' + name + '\'', '#', '# Generated by: ' + who, '#', '# Generated on: ' + TODAY, '#', '', '@{', ''].concat(line('Script module or binary module file associated with this manifest.', 'RootModule', q(b.RootModule || ''), b.RootModule !== undefined), line('Version number of this module.', 'ModuleVersion', q(b.ModuleVersion === undefined ? '1.0' : b.ModuleVersion)), line('ID used to uniquely identify this module', 'GUID', q(b.Guid === undefined ? guid6(name) : b.Guid)), line('Author of this module', 'Author', q(who)),
      line('Company or vendor of this module', 'CompanyName', q(b.CompanyName === undefined ? 'Unknown' : b.CompanyName)), line('Copyright statement for this module', 'Copyright', q(b.Copyright === undefined ? '(c) ' + TODAY.slice(6) + ' ' + who + '. All rights reserved.' : b.Copyright)), line('Description of the functionality provided by this module', 'Description', q(b.Description || ''), b.Description !== undefined), line('Minimum version of the Windows PowerShell engine required by this module', 'PowerShellVersion', q(b.PowerShellVersion || ''), b.PowerShellVersion !== undefined),
      line('Functions to export from this module', 'FunctionsToExport', list(b.FunctionsToExport === undefined ? '*' : b.FunctionsToExport)), line('Cmdlets to export from this module', 'CmdletsToExport', list(b.CmdletsToExport === undefined ? '*' : b.CmdletsToExport)), line('Variables to export from this module', 'VariablesToExport', list(b.VariablesToExport === undefined ? '*' : b.VariablesToExport)), line('Aliases to export from this module', 'AliasesToExport', list(b.AliasesToExport === undefined ? '*' : b.AliasesToExport)), ['}']);
  }
  def('New-ModuleManifest', 'c', { pos: ['Path'], named: ['RootModule', 'ModuleVersion', 'Author', 'CompanyName', 'Copyright', 'Description', 'FunctionsToExport', 'CmdletsToExport', 'VariablesToExport', 'AliasesToExport', 'PowerShellVersion', 'Guid', 'Tags', 'ProjectUri', 'LicenseUri', 'RequiredModules'], sw: ['PassThru'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; if (b.Path === undefined) asks6(ctx, 'New-ModuleManifest', [{ v: 'Path' }], function (p, v) { b.Path = v; });
    var path = cell(b.Path), parts = pc.psParts(path), q = function (v) { return '\'' + cell(v).replace(/'/g, '\'\'') + '\''; }, t, who = b.Author === undefined ? pc.who() : cell(b.Author), name = parts ? parts[parts.length - 1].replace(/\.psd1$/i, '') : path;
    if (!/\.psd1$/i.test(path)) ctx.stop(el, 'Cannot process argument \'Path\' because the value of argument \'' + path + '\' is not valid. The value must have a .psd1 file name extension. Change the value of argument \'Path\' and run the operation again.', 'InvalidArgument: (:) [New-ModuleManifest], PSArgumentException', 'InvalidArgument,Microsoft.PowerShell.Commands.NewModuleManifestCommand');
    if (!room6(el, ctx, parts, null, 'NewItemUnauthorizedAccessError')) return [];
    t = manifest9(name, who, b);
    if (b.WhatIf) return [{ _host: 'What if: Performing the operation "Creating the ' + q(pc.here(parts)) + ' module manifest file." on target "' + pc.here(parts) + '".' }];
    pc.writeFile(pc.here(parts), t.join('\n') + '\n', false); return [];
  });
  def('Test-ModuleManifest', 'c', { pos: ['Path'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    (b.Path === undefined ? paths6(input) : names(b.Path)).forEach(function (p) {
      var parts = pc.psParts(p), f = parts && pc.node(parts), t, at; if (!f || f.d) return pathErr(ctx, el, parts ? pc.here(parts) : p);
      at = { name: f.n.replace(/\.psd1$/i, ''), dir: pc.node(parts.slice(0, -1)), at: pc.canon(parts.slice(0, -1)), f: f }; t = text6(pc, at);
      if (!t.man) ctx.stop(el, 'The module manifest \'' + pc.here(parts) + '\' could not be processed because it is not a valid Windows PowerShell module manifest file.', 'InvalidData: (:) [Test-ModuleManifest], ParseException', 'Modules_InvalidManifest,Microsoft.PowerShell.Commands.TestModuleManifestCommand');
      if (t.man.rootmodule && !t.psm) ctx.error(el, 'The specified RootModule entry \'' + cell(t.man.rootmodule) + '\' in the module manifest \'' + pc.here(parts) + '\' is invalid. Try again after updating this entry with valid values.', 'ObjectNotFound: (:) [Test-ModuleManifest], PSInvalidOperationException', 'Modules_InvalidRootModuleInModuleManifest,Microsoft.PowerShell.Commands.TestModuleManifestCommand');
      out.push(modObj6({ name: at.name, version: t.version, type: t.type, base: pc.here(at.at), path: pc.here(parts), fns: t.fns, desc: cell(t.man.description || ''), author: cell(t.man.author || '') }));
    });
    return out;
  });

  /* ── the PowerShell Gallery ── three real modules, at a version that stands still. Their insides aren't here. */
  var GALLERY6 = [['ImportExcel', '7.8.10', 'PowerShell module to import/export Excel spreadsheets, without Excel', ['Export-Excel', 'Import-Excel']], ['Pester', '6.2.0', 'Pester provides a framework for running BDD style Tests to execute and validate PowerShell commands', 'AfterAll AfterEach BeforeAll BeforeDiscovery BeforeEach Context Describe InModuleScope Invoke-Pester It Mock New-PesterConfiguration Should'.split(' ')], ['PSScriptAnalyzer', '1.25.0', 'PSScriptAnalyzer provides script analysis and checks for potential code defects in the scripts', ['Get-ScriptAnalyzerRule', 'Invoke-Formatter', 'Invoke-ScriptAnalyzer']]];
  var GAL_T = 'Microsoft.PowerShell.Commands.PSRepositoryItemInfo', GALNOTE6 = '(The practice PC’s Gallery has three modules. The real one has many thousands.)';
  TYPES[GAL_T] = { table: [['Version', 10, '', 'Version'], ['Name', 20, '', 'Name'], ['Repository', 12, '', 'Repository'], ['Description', null, '', function (o) { var t = o.p.Description; return t.length > 70 ? t.slice(0, 67) + '...' : t; }]], list: ['Name', 'Version', 'Type', 'Description', 'Repository'] };
  var galObj6 = function (g) { var o = obj(GAL_T, { Name: g[0], Version: ver9(g[1]) || g[1], Type: 'Module', Description: g[2], Repository: g[4] || 'PSGallery' }); o.str = g[0]; return o; };
  /* The places modules come from: the Gallery, and any folder registered as one (Level 5). A folder's packages are the .nupkg files in it. */
  function repos9(pc) { return pc.repos9 || (pc.repos9 = [{ name: 'PSGallery', src: 'https://www.powershellgallery.com/api/v2', policy: 'Untrusted' }]); }
  function packs9(pc, r) {
    if (r.name === 'PSGallery') return GALLERY6; var d = pc.node(pc.parts(r.src) || []); if (!d || !d.d) return [];
    return keys(d.k).map(function (k) { return d.k[k].pkg9; }).filter(Boolean).sort(function (x, y) { return order(ver9(y[1]), ver9(x[1])); });
  }
  /* What Find-Module finds: [name, version, description, functions, repository, files], the newest of each unless a version or all of them were asked for. */
  var galFind6 = function (el, ctx, list, b) {
    var pc = ctx.pc, rs = repos9(pc), out = [], bad; b = b || {};
    if (b.Repository !== undefined) { bad = names(b.Repository).filter(function (n) { return !rs.some(function (r) { return wildRe(n).test(r.name); }); })[0]; if (bad !== undefined) throw new PsErr(wrapText('PackageManagement\\Find-Package : Unable to find repository \'' + bad + '\'. Use Get-PSRepository to see all available repositories.', WRAP) + '\n    + CategoryInfo          : ObjectNotFound: (Microsoft.Power...ets.FindPackage:FindPackage) [Find-Package], Exception\n    + FullyQualifiedErrorId : SourceNotFound,Microsoft.PowerShell.PackageManagement.Cmdlets.FindPackage'); rs = rs.filter(function (r) { return names(b.Repository).some(function (n) { return wildRe(n).test(r.name); }); }); }
    list.forEach(function (n) {
      var h = []; rs.forEach(function (r) { var seen = {}; packs9(pc, r).forEach(function (g) { var k = low(g[0]); if (!wildRe(n).test(g[0])) return; if (b.RequiredVersion !== undefined ? order(ver9(g[1]), ver9(cell(b.RequiredVersion)) || cell(b.RequiredVersion)) !== 0 : !b.AllVersions && seen[k]) return; seen[k] = true; h.push([g[0], g[1], g[2], g[3], r.name, g[5]]); }); });
      if (!h.length && !/[*?]/.test(n)) throw new PsErr(wrapText('PackageManagement\\Find-Package : No match was found for the specified search criteria and module name \'' + n + '\'. Try Get-PSRepository to see all available registered module repositories.', WRAP) + '\n    + CategoryInfo          : ObjectNotFound: (Microsoft.Power...ets.FindPackage:FindPackage) [Find-Package], Exception\n    + FullyQualifiedErrorId : NoMatchFoundForCriteria,Microsoft.PowerShell.PackageManagement.Cmdlets.FindPackage'); out = out.concat(h);
    }); return out;
  };
  MODS.get = ['Function', 'PowerShellGet', '1.0.0.1'];
  def('Find-Module', 'get', { pos: ['Name'], named: ['Repository', 'Tag', 'Filter', 'Command', 'RequiredVersion', 'MinimumVersion'], sw: ['AllVersions', 'IncludeDependencies'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx); if (!ctx.pc.net.cable && b.Repository === undefined) ctx.stop(el, 'Unable to resolve package source \'https://www.powershellgallery.com/api/v2\'.', 'ResourceUnavailable: (:) [Find-Module], WebException', 'SourceNotFound,Find-Module');
    var l = b.Name === undefined ? ['*'] : names(b.Name), got = galFind6(el, ctx, l, b); return got.map(galObj6).concat(l.some(function (n) { return /[*?]/.test(n); }) && got.some(function (g) { return g[4] === 'PSGallery'; }) ? [GALNOTE6] : []);
  });
  function putMod9(pc, root, g) {
    var p = pc.parts(root + '\\' + g[0] + '\\' + g[1]), k; (pc.got9 = (pc.got9 || []).filter(function (x) { return low(x[0]) !== low(g[0]) || x[1] !== g[1]; })).push(g); for (k = 2; k <= p.length; k++) if (!pc.node(p.slice(0, k))) pc.node(p.slice(0, k - 1)).k[low(p[k - 1])] = D(p[k - 1], [], { t: TODAY + '  ' + NOW });
    if (g[5]) { g[5].forEach(function (f) { pc.writeFile(root + '\\' + g[0] + '\\' + g[1] + '\\' + f[0], f[1], false); }); return; }
    pc.writeFile(root + '\\' + g[0] + '\\' + g[1] + '\\' + g[0] + '.psd1', '@{\nRootModule = \'' + g[0] + '.psm1\'\nModuleVersion = \'' + g[1] + '\'\nDescription = \'' + g[2] + '\'\nFunctionsToExport = ' + g[3].map(function (f) { return '\'' + f + '\''; }).join(', ') + '\n}\n', false);
    pc.writeFile(root + '\\' + g[0] + '\\' + g[1] + '\\' + g[0] + '.psm1', g[3].map(function (f) { return 'function ' + f + ' {\n    \'(The practice PC has this module’s name and version, but not its insides. On a real PC, this command works.)\'\n}'; }).join('\n') + '\n', false);
  }
  def('Install-Module', 'get', { pos: ['Name'], named: ['Scope', 'Repository', 'RequiredVersion', 'MinimumVersion'], sw: ['Force', 'AllowClobber', 'SkipPublisherCheck', 'AcceptLicense'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, mine = b.Scope !== undefined && /^currentuser$/i.test(cell(b.Scope)), root = modPaths6(pc)[mine ? 0 : 1], out = [];
    if (b.Scope !== undefined && !/^(currentuser|allusers)$/i.test(cell(b.Scope))) ctx.stop(el, 'Cannot validate argument on parameter \'Scope\'. The argument "' + cell(b.Scope) + '" does not belong to the set "CurrentUser,AllUsers" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [Install-Module], ParameterBindingValidationException', 'ParameterArgumentValidationError,Install-Module');
    if (!mine && !pc.admin) ctx.stop(el, 'Administrator rights are required to install modules in \'' + modPaths6(pc)[1] + '\'. Log on to the computer with an account that has Administrator rights, and then try again, or install \'' + modPaths6(pc)[0] + '\' by adding "-Scope CurrentUser" to your command. You can also try running the Windows PowerShell session with elevated rights (Run as Administrator).', 'InvalidArgument: (:) [Install-Module], ArgumentException', 'InstallModuleNeedsCurrentUserScopeParameterForNonAdminUser,Install-Module');
    galFind6(el, ctx, b.Name === undefined ? input.map(function (x) { return x && x.str || cell(x); }) : names(b.Name), b).forEach(function (g) {
      if (inFolder6(pc, pc.parts(root + '\\' + g[0]) || [], g[0]) && !b.Force) return;
      if (b.WhatIf) { out.push({ _host: 'What if: Performing the operation "Install-Module" on target "Version \'' + g[1] + '\' of module \'' + g[0] + '\'".' }); return; }
      if (g[0] === 'Pester' && !b.SkipPublisherCheck) throw new PsErr(wrapText('PackageManagement\\Install-Package : The version \'' + g[1] + '\' of the module \'Pester\' being installed is not catalog signed. Ensure that the version \'' + g[1] + '\' of the module \'Pester\' has the catalog file \'Pester.cat\' and signed with the same publisher \'CN=Microsoft Root Certificate Authority 2010, O=Microsoft Corporation, L=Redmond, S=Washington, C=US\' as the previously-installed module \'Pester\' with version \'3.4.0\' under the directory \'C:\\Program Files\\WindowsPowerShell\\Modules\\Pester\\3.4.0\'. If you still want to install or update, use -SkipPublisherCheck parameter.', WRAP) + '\n    + CategoryInfo          : InvalidOperation: (Microsoft.Power....InstallPackage:InstallPackage) [Install-Package], Exception\n    + FullyQualifiedErrorId : ModuleIsNotCatalogSigned,Validate-ModuleAuthenticodeSignature,Microsoft.PowerShell.PackageManagement.Cmdlets.InstallPackage');
      if (!b.Force && repos9(pc).filter(function (r) { return r.name === g[4]; })[0].policy !== 'Trusted') {
        out.push({ _host: '\nUntrusted repository\n' + wrapText('You are installing the modules from an untrusted repository. If you trust this repository, change its InstallationPolicy value by running the Set-PSRepository cmdlet. Are you sure you want to install the modules from \'' + g[4] + '\'?', WRAP) });
        var ask = CHOICES + 'N"): ', a; try { a = answer6(ctx, ask); } catch (e) { if (e instanceof Wait6) e.out = out.slice(); throw e; } out.push({ _host: ask + a }); if (!/^(y|yes|a|yes to all)$/.test(low(a.trim()))) return;
      }
      putMod9(pc, root, g);
    });
    return out;
  });
  def('Get-InstalledModule', 'get', { pos: ['Name'], named: ['RequiredVersion'], sw: ['AllVersions'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, seen = {}, has = (pc.got9 || []).filter(function (g) { var l = findMod6(pc, g[0]); return !!l; }).sort(function (x, y) { return low(x[0]) < low(y[0]) ? -1 : low(x[0]) > low(y[0]) ? 1 : order(ver9(y[1]), ver9(x[1])); }).filter(function (g) { var k = low(g[0]); if (seen[k] && !b.AllVersions) return false; seen[k] = true; return true; });
    return (b.Name === undefined ? has : has.filter(function (g) { return names(b.Name).some(function (w) { return wildRe(w).test(g[0]); }); })).map(galObj6);
  });

  /* What Level 3 adds to where the PC ends up: how a task starts, not just what it runs. */
  var how6 = function (t) { var s = t.set6 || SET6; return { days: t.type.trim() + ', ' + t.days, dir: low(t.dir || ''), late: !!s.late, battery: !!s.battery, keep: !!s.keep, wake: !!s.wake }; };
  var shapeWas6 = shape; shape = function (sim) { var o = shapeWas6(sim); if (sim.lang6) { keys(o.files).forEach(function (p) { if (/\.psd1$/.test(p) && o.files[p].text) { var n = sim.node(sim.parts(p) || []), h = n && facts6(sim, n); if (h) o.files[p] = { n: n.n, size: 0, text: 'RootModule ' + cell(h.rootmodule || '') + '\nModuleVersion ' + cell(h.moduleversion || '') + '\nFunctionsToExport ' + flat(h.functionstoexport === undefined ? [] : h.functionstoexport).map(cell).sort().join(', ') + '\n' }; } });
      o.how6 = {}; sim.tasks.forEach(function (t) { o.how6[low(t.path + t.name)] = { n: t.name, h: how6(t), r: t.result }; }); } return o; };
  var differWas6 = differ; differ = function (got, want, start, where) {
    var m = differWas6(got, want, start, where), k, g, w; if (m || !want.how6 || !got.how6) return m;
    for (k in want.how6) {
      g = got.how6[k]; w = want.how6[k]; if (!g || same(g, w)) continue; g = g.h; w = w.h;
      if (g.days !== w.days) return 'The task "' + got.how6[k].n + '" doesn’t start on the right days. Its trigger should be ' + w.days.replace(/, N\/A$/, '').replace(/^Daily, Every 1 day\(s\)$/, 'every day').toLowerCase() + '.';
      if (g.dir !== w.dir) return w.dir ? 'The task "' + got.how6[k].n + '" should run in ' + w.dir + ': `-WorkingDirectory` on its action.' : 'The task "' + got.how6[k].n + '" was given a folder to run in, and that wasn’t asked for.';
      if (g.late !== w.late) return w.late ? 'If the PC is off at the time, the task "' + got.how6[k].n + '" is missed. `-StartWhenAvailable` in its settings starts it as soon as it can.' : 'The task "' + got.how6[k].n + '" has `-StartWhenAvailable`, and that wasn’t asked for.';
      if (g.battery !== w.battery) return w.battery ? 'The task "' + got.how6[k].n + '" won’t start on battery yet: `-AllowStartIfOnBatteries` in its settings.' : 'The task "' + got.how6[k].n + '" has `-AllowStartIfOnBatteries`, and that wasn’t asked for.';
      if (!same(g, w)) return 'The task "' + got.how6[k].n + '" has settings that weren’t asked for, or is missing one that was.';
      if (got.how6[k].r !== want.how6[k].r) return want.how6[k].r === 0 ? 'The task "' + got.how6[k].n + '" hasn’t run and finished well yet: its last result is ' + got.how6[k].r + ', and should be 0.' : got.how6[k].r === 267011 ? 'The task "' + got.how6[k].n + '" hasn’t been run yet. `Start-ScheduledTask` runs it now.' : 'The task "' + got.how6[k].n + '" was run, and that wasn’t asked for yet.';
    }
    return '';
  };

  /* What Level 3's cmdlets are for, and how they're typed. */
  var SYN3 = { 'New-TimeSpan': 'Creates a TimeSpan object.', 'Write-Verbose': 'Writes text to the verbose message stream.', 'Write-Error': 'Writes an object to the error stream.', 'Get-Verb': 'Gets approved PowerShell verbs.', 'Import-Module': 'Adds modules to the current session.', 'Get-Module': 'List the modules imported in the current session or that can be imported from the PSModulePath.', 'Remove-Module': 'Removes modules from the current session.',
    'Export-ModuleMember': 'Specifies the module members that are exported.', 'New-ModuleManifest': 'Creates a new module manifest.', 'Test-ModuleManifest': 'Verifies that a module manifest file accurately describes the contents of a module.', 'Find-Module': 'Finds modules in a repository that match specified criteria.', 'Install-Module': 'Downloads one or more modules from a repository, and installs them on the local computer.', 'Get-InstalledModule': 'Gets a list of modules on the computer that were installed by PowerShellGet.',
    'Out-String': 'Sends objects to the host as a series of strings.', 'New-ScheduledTaskAction': 'Creates a scheduled task action.', 'New-ScheduledTaskTrigger': 'Creates a scheduled task trigger object.', 'New-ScheduledTaskSettingsSet': 'Creates a new scheduled task settings object.', 'Register-ScheduledTask': 'Registers a scheduled task definition on a local computer.', 'Unregister-ScheduledTask': 'Unregisters a scheduled task.', 'Set-ScheduledTask': 'Modifies a scheduled task.' };
  keys(SYN3).forEach(function (k) { SYN[k] = SYN3[k]; CMDLETS[low(k)].only6 = true; });      // the IT support course's PC goes on without them
  HELP6['New-TimeSpan'] = ['[[-Start] <DateTime>] [[-End] <DateTime>] | [-Days <Int32>] [-Hours <Int32>] [-Minutes <Int32>] [-Seconds <Int32>]', ['From one day to another', '(New-TimeSpan -Start 2026-12-01 -End 2026-12-25).Days', 'With no -End, it counts to now.'], ['A length of time', 'New-TimeSpan -Hours 2', '']];
  HELP6['Write-Verbose'] = ['[-Message] <String>', ['A message for whoever asks', 'Write-Verbose "Looking in Downloads"', 'Shows nothing, unless the function it’s in was run with -Verbose.']];
  HELP6['Write-Error'] = ['[-Message] <String> [-Category <ErrorCategory>] [-ErrorId <String>] [-TargetObject <Object>]', ['An error that doesn’t stop the rest', 'Write-Error "There’s no list.txt here"', 'Use throw for one that does.']];
  HELP6['Get-Verb'] = ['[[-Verb] <String[]>]', ['Is there an approved verb like this?', 'Get-Verb re*', '']];
  HELP6['Import-Module'] = ['[-Name] <String[]> [-Force] [-PassThru] [-Prefix <String>]', ['A module in this folder', 'Import-Module .\\SamTools.psm1', 'By name alone, it looks in the folders in $env:PSModulePath.'], ['You’ve changed the file', 'Import-Module .\\SamTools.psm1 -Force', 'Without -Force, a module that’s already loaded isn’t read again.']];
  HELP6['Get-Module'] = ['[[-Name] <String[]>] [-ListAvailable]', ['What’s loaded in this window?', 'Get-Module', ''], ['What could be?', 'Get-Module -ListAvailable', 'Looks in the folders in $env:PSModulePath.']];
  HELP6['Remove-Module'] = ['[-Name] <String[]> [-Force]', ['Unload a module', 'Remove-Module SamTools', 'The files stay where they are.']];
  HELP6['Export-ModuleMember'] = ['[[-Function] <String[]>] [-Variable <String[]>] [-Alias <String[]>]', ['Only these two', 'Export-ModuleMember -Function Get-Size, Measure-Folder', 'Goes at the bottom of a .psm1 file. Every other function in it stays private.']];
  HELP6['New-ModuleManifest'] = ['[-Path] <String> [-RootModule <String>] [-ModuleVersion <Version>] [-Author <String>] [-Description <String>] [-FunctionsToExport <String[]>]', ['A module’s facts, in a file', 'New-ModuleManifest SamTools.psd1 -RootModule SamTools.psm1 -ModuleVersion 1.0.0', '']];
  HELP6['Test-ModuleManifest'] = ['[-Path] <String>', ['Is it right?', 'Test-ModuleManifest SamTools.psd1', 'Says so if a file it names isn’t there.']];
  HELP6['Find-Module'] = ['[[-Name] <String[]>] [-Repository <String[]>] [-Tag <String[]>]', ['Look one up', 'Find-Module ImportExcel', 'Finding a module doesn’t install it.']];
  HELP6['Install-Module'] = ['[-Name] <String[]> [-Scope <String>] [-RequiredVersion <String>] [-Force]', ['Just for you', 'Install-Module ImportExcel -Scope CurrentUser', 'Without -Scope CurrentUser, it needs an administrator.']];
  HELP6['Get-InstalledModule'] = ['[[-Name] <String[]>]', ['What came from the Gallery?', 'Get-InstalledModule', '']];
  HELP6['New-ScheduledTaskAction'] = ['[-Execute] <String> [[-Argument] <String>] [[-WorkingDirectory] <String>]', ['Run a script', 'New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File C:\\Tools\\tidy.ps1"', '-Execute is the program, and -Argument is what comes after its name.']];
  HELP6['New-ScheduledTaskTrigger'] = ['-At <DateTime> -Daily | -Weekly -DaysOfWeek <DayOfWeek[]> | -Once | -AtLogOn | -AtStartup', ['Every evening', 'New-ScheduledTaskTrigger -Daily -At 6pm', ''], ['On Fridays', 'New-ScheduledTaskTrigger -Weekly -DaysOfWeek Friday -At 16:30', '']];
  HELP6['New-ScheduledTaskSettingsSet'] = ['[-StartWhenAvailable] [-AllowStartIfOnBatteries] [-DontStopIfGoingOnBatteries] [-WakeToRun] [-ExecutionTimeLimit <TimeSpan>]', ['Catch up if the PC was off', 'New-ScheduledTaskSettingsSet -StartWhenAvailable', '']];
  HELP6['Register-ScheduledTask'] = ['[-TaskName] <String> [-Action] <CimInstance[]> [[-Trigger] <CimInstance[]>] [[-Settings] <CimInstance>] [-Description <String>] [-Force]', ['Put it on the schedule', 'Register-ScheduledTask Tidy -Action $do -Trigger $when', 'Make $do and $when first. -Force replaces a task of the same name.']];
  HELP6['Out-String'] = ['[-InputObject <Object>] [-Stream]', ['What would be shown, as text', '$text = Get-ChildItem | Out-String', 'One string, with the lines in it. -Stream gives a string for each line.']];
  HELP6['Unregister-ScheduledTask'] = ['[-TaskName] <String[]> [-Confirm]', ['Take it off the schedule', 'Unregister-ScheduledTask Tidy', 'Asks first. -Confirm:$false doesn’t.']];
  var HELPOBJ6 = 'HelpInfoShort'; TYPES[HELPOBJ6] = { custom: function (list) { return list.map(function (o) { return o.text6; }).join('\n'); }, table: [['Name', null, '', 'Name'], ['Synopsis', null, '', 'Synopsis']], list: ['Name', 'Synopsis'] };

  /* ── set-ups ── */
  var DL6 = [['Windows11.iso', 6291456000, '14/03/2026  19:40'], ['team-video.mp4', 1468006400, '27/11/2026  12:10'], ['old-setup.exe', 92274688, '03/02/2026  08:55'], ['beach-01.jpg', 4404019, '18/08/2026  15:02'], ['beach-02.jpg', 3984588, '18/08/2026  15:04'], ['beach-03.jpg', 5138022, '19/08/2026  11:31'],
    ['invoice-1043.pdf', 90112, '04/12/2026  09:12'], ['invoice-1044.pdf', 87040, '07/12/2026  16:20'], ['boarding-pass.pdf', 214016, '12/08/2026  21:07'], ['team-list.csv', 0, '08/12/2026  10:05', 'Name,Team,Extension\nJo Patel,Front Desk,2015\nAlex Reid,Accounts,2032\nSam Hill,Front Desk,2041\nPriya Shah,Accounts,2033\n'], ['jingle.mp3', 5452595, '30/11/2026  17:45']];
  PC.prototype.dir6 = function (line) {
    var m, d;
    if (line === '@files') { d = this.node(['C:', 'Users', 'Sam', 'Downloads']); d.k = {}; DL6.forEach(function (f) { d.k[low(f[0])] = F(f[0], f[1], f[3] ? { t: f[2], text: f[3] } : { t: f[2] }); }); return true; }
    if ((m = /^@text\s+([^|]+?)\s*\|(?:\s*(\d\d\/\d\d\/\d{4}) +(\d\d:\d\d)\s*\|)?\s?(.*)$/.exec(line))) { var p = this.parts(m[1]), up = this.node(p.slice(0, -1)); if (!up) throw new Error('setup: no folder for ' + m[1]); up.k[low(p[p.length - 1])] = F(p[p.length - 1], 0, { t: m[2] ? m[2] + '  ' + m[3] : '07/12/2026  14:30', text: m[4].replace(/(\\?)\\n/g, function (all, two) { return two ? '\\n' : '\n'; }) + '\n' }); return true; }
    if ((m = /^@script\s+(\S+\.psm?1)(.*)$/.exec(line))) { this.script6 = { name: m[1], args: m[2].trim() }; return true; }
    if (line === '@lang') { this.lang6 = true; return true; }
    if (line === '@bikes') { d = this.node(['C:', 'Users', 'Sam']); [['bikes.csv', bikes9().bikes], ['trips.csv', bikes9().trips]].forEach(function (x) { d.k[x[0]] = F(x[0], 0, { t: '08/12/2026  23:55', text: csv9(x[1]) }); d.k[x[0]].size = bytes(d.k[x[0]].text); }); return true; }      // Level 5
    if (line === '@shelf' || line === '@shelf office') { this.shares.shared.k.modules = D('Modules', [], { t: '02/11/2026  10:15' }); if (/office/.test(line)) repos9(this).push({ name: 'Office', src: '\\\\files\\Shared\\Modules', policy: 'Trusted' }); return true; }      // Level 5
    if (line === '@pester' || line === '@analyzer') { d = this; this.policy.CurrentUser = 'RemoteSigned'; GALLERY6.forEach(function (g) { if (low(g[0]) === { '@pester': 'pester', '@analyzer': 'psscriptanalyzer' }[line]) putMod9(d, 'C:\\Users\\Sam\\Documents\\WindowsPowerShell\\Modules', g); }); return true; }      // Level 5
    return false;
  };
  var dir4_6 = PC.prototype.dir4; PC.prototype.dir4 = function (line) { return dir4_6.call(this, line) || this.dir6(line); };
  /* The learner's code is a script: it is saved in the folder they're in, and run from there. */
  PC.prototype.runScript6 = function (code) {
    var s = this.script6, at = this.cwd, dir = this.node(at), line = /^>/.test(s.args) ? s.args.replace(/^>\s*/, '') : '.\\' + s.name + (s.args ? ' ' + s.args : ''), prompt = this.prompt(), out, f = F(s.name, 0, { t: TODAY + '  ' + NOW, text: code.replace(/\s+$/, '') + '\n' });
    f.mine = true; dir.k[low(s.name)] = f; if (this.policyNow() === 'Restricted') this.policy.CurrentUser = this.start.policyWas6 = 'RemoteSigned';
    if (/\.psm1$/i.test(s.name)) {      // a module: it's saved and imported, then the command after its name is run
      var ls = ['Import-Module .\\' + s.name + ' -Force'].concat(s.args || []), scr = '', os = [], k; for (k = 0; k < ls.length; k++) { scr += prompt + ls[k] + '\n'; out = this.exec(ls[k]); this.start = this.start || shape(this); if (out) scr += out + '\n'; os.push(out || ''); if (this.err && !k) break; }
      return { screen: scr + this.prompt(), err: this.err, sim: this, outs: os, said: os.map(function () { return false; }), ask: false, hide: false, blank: false, closed: this.closed, pend: null };
    }
    out = this.exec(line); this.start = this.start || shape(this);
    if (this.pending && this.lang6) { this.pending = null; out += '\n\n(PowerShell is waiting here for an answer, and a script in the editor can’t be given one. Give the setting on the line instead.)'; }
    return { screen: prompt + line + (out ? '\n' + out : '') + '\n' + this.prompt(), err: this.err, sim: this, outs: [out || ''], said: [false], ask: false, hide: false, blank: false, closed: this.closed, pend: null };
  };

  /* ── judging an answer: where the PC has ended up ── */
  function shape(sim) {
    var files = {}, spool = /^c:\\windows\\system32\\spool\\printers\\/;
    (function walk(n, path) { keys(n.k).forEach(function (k) { var f = n.k[k], p = path + '\\' + k; if (f.d) { files[p + '\\'] = { d: true, n: f.n }; walk(f, p); } else if (!spool.test(p) && !f.mine) files[p] = { n: f.n, size: f.size, text: f.text }; }); })(sim.c, 'c:');
    var users = {}; keys(sim.users).forEach(function (k) { var u = sim.users[k]; users[k] = { n: u.n, active: u.active, locked: u.locked, groups: u.groups.map(function (x) { return sim.lgroups[low(x)] ? low(x) : x; }).sort(), pw: u.pw, must: u.must }; });
    var svc = {}; keys(sim.svc).forEach(function (k) { svc[k] = sim.svc[k].on; });
    var stale = keys(sim.cache).filter(function (k) { return NAMES[k] !== sim.cache[k].ip; }).sort();
    var out = { files: files, procs: sim.procs.map(function (p) { return { n: p.n, pid: p.pid, hung: p.hung }; }), svc: svc, queue: sim.queue(), stuck: sim.stuck && sim.queue() > 0, users: users,
      net: { mode: sim.net.cable ? sim.net.mode : 'unplugged' }, stale: stale, sys: { corrupt: sim.sys.corrupt, store: sim.sys.store, dirty: sim.sys.dirty, chk: sim.sys.chk, boots: sim.sys.boots, offs: sim.sys.offs },
      cwd: low(sim.here(sim.canon(sim.cwd))), admin: sim.admin, closed: sim.closed,
      shell: sim.shells[sim.shells.length - 1].sh, nic: sim.nic, policy: sim.policy.CurrentUser + ' ' + sim.policy.LocalMachine, maps: (function () { var o = {}; keys(sim.maps).sort().forEach(function (L) { o[L] = low(sim.maps[L].root); }); return o; })() };
    var s3 = shape3(sim), s4 = shape4(sim), s5 = shape5(sim); keys(s3).forEach(function (x) { out[x] = s3[x]; }); keys(s4).forEach(function (x) { out[x] = s4[x]; }); keys(s5).forEach(function (x) { out[x] = s5[x]; }); return out;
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
    /* accounts (and Level 3's groups of your own first) */
    var mg = differGroups(got, want); if (mg) return mg;
    for (k in want.users) {
      var w = want.users[k], g = got.users[k];
      if (!g) return start.users[k] ? 'The account ' + w.n + ' has been deleted, and it should still be there.' : 'There should be an account called ' + w.n + '. Add it with `net user ' + w.n + ' ... /add`.';
      if (g.locked && !w.locked) return w.n + '’s account is still locked out. `net user ' + w.n + ' /active:yes` unlocks it.';
      if (g.active !== w.active) return w.active ? w.n + '’s account is switched off. `/active:yes` switches it back on.' : w.n + '’s account should be switched off, with `net user ' + w.n + ' /active:no`, so nobody can sign in with it.';
      if (!same(g.groups, w.groups)) return w.groups.indexOf('Administrators') >= 0 && g.groups.indexOf('Administrators') < 0 ? w.n + ' should be in the Administrators group.' : g.groups.indexOf('Administrators') >= 0 && w.groups.indexOf('Administrators') < 0 ? w.n + ' shouldn’t be an administrator. An everyday account belongs in Users only.' : (function () { var own = (want.lgroups || []).concat(got.lgroups || []).map(low).concat(['remote desktop users']), miss = w.groups.filter(function (x) { return g.groups.indexOf(x) < 0 && own.indexOf(low(x)) >= 0; })[0], more = g.groups.filter(function (x) { return w.groups.indexOf(x) < 0 && own.indexOf(low(x)) >= 0; })[0];
        miss = miss && ((want.lgroups || []).filter(function (x) { return low(x) === miss; })[0] || miss); more = more && ((got.lgroups || []).filter(function (x) { return low(x) === more; })[0] || more);
        return miss ? w.n + ' should be in the ' + miss + ' group: `net localgroup ' + (/\s/.test(miss) ? '"' + miss + '"' : miss) + ' ' + w.n + ' /add`.' : more ? w.n + ' shouldn’t be in the ' + more + ' group.' : w.n + '’s groups aren’t the ones asked for.'; })();
      if (g.pw !== w.pw) return w.n + '’s password isn’t the one asked for.';
      if (g.must !== w.must) return w.must ? w.n + ' should have to choose a new password at the next sign-in: add `/logonpasswordchg:yes`.' : w.n + ' shouldn’t be made to change their password.';
    }
    for (k in got.users) if (!want.users[k]) return 'There’s an account called ' + got.users[k].n + ' that shouldn’t be there.';
    /* the network */
    if (got.net.mode !== want.net.mode) return want.net.mode === 'apipa' && got.net.mode === 'dhcp' ? 'The PC already has a new address, and this stage is only for looking: change nothing yet.' : got.net.mode === 'apipa' ? 'The PC still has a 169.254 address, so it hasn’t got one from the router yet. `ipconfig /renew` asks again.' : got.net.mode === 'released' ? 'The PC has no IPv4 address now: `/release` gave it back. `ipconfig /renew` asks for a new one.' : 'The PC’s network address isn’t where it should be.';
    for (i = 0; i < got.stale.length; i++) if (want.stale.indexOf(got.stale[i]) < 0) return 'The DNS cache still holds an old address for ' + got.stale[i] + '. Clear it with `ipconfig /flushdns`.';
    if (got.nic !== want.nic) return want.nic ? 'The network adapter is still disabled. `Enable-NetAdapter -Name Ethernet`, as an administrator, switches it back on.' : start.nic ? 'The PC is still on the network. `Disable-NetAdapter -Name Ethernet`, as an administrator, takes it off, so that nothing can spread from it.' : 'The network adapter was switched back on, and this step leaves it off.';
    for (k in want.maps) if (got.maps[k] !== want.maps[k]) return got.maps[k] ? k + ': is mapped to ' + got.maps[k] + ', and should be ' + want.maps[k] + '.' : 'There should be a drive ' + k + ': mapped to ' + want.maps[k] + '. `net use ' + k + ': ' + want.maps[k] + '` maps it.';
    for (k in got.maps) if (!want.maps[k]) return 'Drive ' + k + ': is mapped, and it shouldn’t be. `net use ' + k + ': /delete` removes it.';
    if (got.policy !== want.policy) { var wp = want.policy.split(' '), gp = got.policy.split(' '); return wp[0] !== gp[0] ? (wp[0] === 'Undefined' ? 'The execution policy was changed, and it should have been left alone.' : 'Your own execution policy should be ' + wp[0] + ': `Set-ExecutionPolicy ' + wp[0] + ' -Scope CurrentUser`, then answer `Y`.') : 'The policy for the whole PC was changed. Change the one for you alone, with `-Scope CurrentUser`.'; }
    /* repairs */
    if (got.sys.store !== want.sys.store) return 'Windows’ store of spare copies is still damaged. `DISM /Online /Cleanup-Image /RestoreHealth` repairs it.';
    if (got.sys.corrupt !== want.sys.corrupt) return got.sys.corrupt ? 'Windows’ own files haven’t been repaired yet. `sfc /scannow` finds and repairs them.' : 'Something was repaired that wasn’t asked for.';
    if (got.sys.chk !== want.sys.chk) return want.sys.chk ? 'The disk check isn’t booked yet: `chkdsk C: /f`, then answer `Y`.' : 'A disk check was booked that wasn’t asked for.';
    if (got.sys.dirty !== want.sys.dirty) return got.sys.dirty ? 'The disk still has errors. Book a check with `chkdsk C: /f`, and restart.' : 'The disk was checked when it shouldn’t have been.';
    var m5 = differ5(got, want, start); if (m5) return m5;
    var m4 = differ4(got, want, start) || differ5b(got, want); if (m4) return m4;      // Level 4's first: what it checks never changes in Levels 1 to 3
    var m3 = differ3(got, want, start, ps); if (m3) return m3;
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
    var cmp = function (t) { return tidyOut(t).toLowerCase(); }, mineOut = mine.outs.map(function (o, j) { return mine.said[j] && !s.say ? '\u0000' : cmp(o); });
    var shows = function (w) { return mineOut.some(function (o) { return o === w || !s.only && ('\n' + o + '\n').indexOf('\n' + w + '\n') >= 0; }); };   // a longer answer that includes it counts, unless the step says `only`
    if (s.show === 'all') {
      var need = want.outs.map(cmp).filter(Boolean);
      for (i = 0; i < need.length; i++) { if (!shows(need[i])) return { ok: false, kind: 'dom', msg: s.showMsg || 'Your commands ran, but they didn’t show everything asked for. Compare yours with what it should show.' }; }
    } else if (s.show) {
      var last = cmp(want.outs[want.outs.length - 1]);
      if (!shows(last)) return { ok: false, kind: 'dom', msg: s.showMsg || 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
    }
    for (i = 0; i < (s.also || []).length; i++) {      // the same thing tried another way, out of sight: [a command, what to say if it doesn't give what the model answer's PC gives]
      if (cmp(want.sim.probe(s.also[i][0])) !== cmp(mine.sim.probe(s.also[i][0]))) return { ok: false, kind: 'dom', msg: s.also[i][1] };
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
    this.admin = this.lang6 ? keep[0] : true; this.pending = null;      // the PowerShell course looks as Sam does, whose folders these are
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
  TIPS.unshift([/^ERROR: The system cannot find the file specified\.$/m, 'No scheduled task has that name. `schtasks /query` lists them, and a name with a space in it needs quotes.'],
    [/No mapping between account names/, 'Windows knows nobody by that name. `net user` lists the accounts, and `net localgroup` the groups.'],
    [/unable to find the specified registry key or value/, 'No key or value has that name there. Check the spelling, and query the key above it to see what’s there.'],
    [/Invalid key name/, 'A key’s name starts with its hive: HKLM for the whole PC, or HKCU for whoever is signed in.'],
    [/^Invalid parameter "/m, 'icacls didn’t understand that part. A permission is a name, a colon, then letters, such as `Accounts:(OI)(CI)M`.'],
    [/share name entered is already in use|shared resource does not exist/, '`net share` on its own lists the shares there are.']);
  PSTIPS.unshift([/argument transformation on parameter/, 'The function asked for one kind of value and was given another. Check what each part of the line is for, in order.'],
    [/^parsing "|regular expression pattern|is not a valid regular expression/m, 'The pattern can’t be read. A bracket, a dot, a plus or a star has a meaning of its own: put `\\` in front of one to mean the character itself.'],
    [/Invalid JSON primitive|Invalid object passed in/, 'That isn’t JSON, or not all of it is. Check that the file is read in one piece with `-Raw`, and that quotes, commas and brackets are all there.'],
    [/Attempted to divide by zero/, 'Something was divided by nothing. Check the number underneath before dividing, with `if`.'],
    [/Cannot rename because item/, 'There’s no file by that name to rename. `Get-ChildItem` lists what’s in the folder.']);
  PSTIPS.unshift([/No events were found that match/, 'Nothing in that log matches. Check the log’s name, and the Id or Level asked for.'],
    [/unauthorized operation/, 'The Security log needs PowerShell opened with Run as administrator.'],
    [/There is not an event log/, 'No log has that name. The ones in Event Viewer’s Windows Logs are Application, Security, Setup and System.'],
    [/MSFT_ScheduledTask objects found/, 'No task has that name. `Get-ScheduledTask` lists them, and a name with a space in it needs quotes.'],
    [/overridden by a policy defined/, 'Group Policy sets this, and it wins. `Get-ExecutionPolicy -List` shows it as MachinePolicy: that’s for whoever looks after the policy to change.']);
  /* Level 4's errors */
  TIPS.unshift([/System error 1355/, 'This PC isn’t joined to a domain, so there’s no domain controller to ask. `dsregcmd /status` shows how it’s joined.'], [/There is no wireless interface/, 'This PC has no Wi-Fi adapter, so there are no Wi-Fi profiles to show.'],
    [/is not found on any interface|is not found on the system|There is no profile/, '`netsh wlan show profiles` lists the Wi-Fi networks this PC remembers, by name.']);
  PSTIPS.unshift([/Cannot find an object with identity/, 'No account in the domain has that name. `Get-ADUser -Filter *` lists them, by SamAccountName.'], [/Connecting to remote server .* Access is denied/, 'A session on the domain controller needs an administrator: PowerShell opened with Run as administrator, as ITAdmin.'],
    [/MSFT_NetFirewallProfile objects found/, 'The firewall’s profiles are called Domain, Private and Public.'], [/specified network password is not correct/, 'Without -Reset, Set-ADAccountPassword wants the old password first. An administrator resetting someone’s password adds -Reset.'],
    [/BitLocker volume .* was not found/, 'The practice PC has one drive, C:.']);

  /* The PowerShell course's errors */
  PSTIPS.unshift([/Input string was not in a correct format/, 'PowerShell tried to make a number of that text, and couldn’t. The left side decides: a number first means arithmetic, and text first means joining.'],
    [/does not contain a method named|null-valued expression/, 'That object has no such method. `Get-Member` lists what an object can do.'],
    [/must specify an object for the Get-Member/, 'Get-Member needs something sent to it: put an object and a `|` in front.'],
    [/when that file already exists/, 'Something in that place has the name already. `-Force` replaces a file.'], [/matching alias/, 'There’s no alias by that name. `Get-Alias` lists them all.'],
    [/divide by zero/, 'Nothing can be divided by 0. Check what’s in the variable first.'], [/null array/, 'There’s nothing in that variable to take an item from.'], [/InvalidVariableReferenceWithDrive/, 'A colon straight after a variable confuses PowerShell. Put the name in braces: `${name}:`.']);

  /* Mistakes in the writing of a script, each by the name PowerShell gives it. */
  PSTIPS.unshift([/call depth overflow/, 'Something goes on calling itself and never stops. A function that calls itself needs an `if` that says when it’s done.'],
    [/The term '=' is not recognized/, 'PowerShell has no `==`. A single `=` puts a value in a variable. To ask whether two things are the same, use `-eq`.'],
    [/The term '[<>]' is not recognized/, 'To compare two numbers, use `-gt`, `-lt`, `-ge` or `-le`. In PowerShell, `>` sends what’s shown into a file.'],
    [/: InvalidEndOfLine/, 'Windows PowerShell has no `&&` or `||`. Put each command on a line of its own, or a `;` between them.'],
    [/: AmpersandNotAllowed/, 'Text with an `&` in it needs quotes round it. In front of a command, `&` runs it.'],
    [/: Missing(OpenParenthesis(InIfStatement|AfterKeyword)|InInForeach|VariableNameAfterForeach|ForeachExpression)[\s\S]*/, 'After `if`, `while` and `foreach` come round brackets, then curly ones: `if ($n -gt 3) { … }`, or `foreach ($one in $many) { … }`.'],
    [/: Missing(StatementBlock(AfterElse)?|LoopStatement|ForeachStatement|FunctionBody|TryStatementBlock|CatchHandlerBlock|FinallyStatementBlock|SwitchStatementClause|CurlyBraceInSwitchStatement)$/m, 'What to do goes in curly brackets, `{` and `}`, and there aren’t any there.'],
    [/: MissingCatchOrFinally/, 'A `try { }` needs a `catch { }` after it, to say what to do when something goes wrong.'],
    [/: MissingEndCurlyBrace/, 'A `{` was opened and never closed. The message points at the one that’s still open.'],
    [/: MissingEndParenthesis/, 'A `(` was opened and never closed. Its `)` belongs where the message points, or a little before.'],
    [/: (TerminatorExpectedAtEndOfString|WhitespaceBeforeHereStringFooter)/, 'Some text was started and never finished. Look for a quote with no partner. For text over several lines, the closing `"@` has to be at the very start of its line.'],
    [/: (ExpectedValueExpression|MissingExpressionAfter(Operator|Token)|MissingExpression)$/m, 'Something has to come after that, and there’s nothing there.'],
    [/: InvalidLeftHandSide/, 'Only a variable or a property can be given a value with `=`. To ask whether two things are the same, use `-eq`.'],
    [/: InvalidVariableReferenceWithDrive/, 'A colon straight after a variable is read as part of its name. Curly brackets show where the name ends: `"${name}: "`.'],
    [/: EmptyPipeElement/, 'There’s nothing on one side of a `|`. A pipe goes between two commands.'], [/: ExpressionsMustBeFirstInPipeline/, 'After a `|` comes a command. A value, or a variable, can only go before the first one.'],
    [/: (IncompleteHashLiteral|Missing(EqualsInHashLiteral|StatementInHashLiteral))/, 'A hash table is written `@{ name = value; other = value }`, with a `;` or a new line between each pair.'],
    [/: UnexpectedToken/, 'PowerShell wasn’t expecting that there. The slip is often just before it: a missing quote, comma or bracket, or a dash with a space after it.']);
  function friendly(err) {
    var m = String(err), i, lines = m.split('\n').filter(function (l) { return l.trim(); }), detail = lines[lines.length - 1] || m;
    if (/\+ FullyQualifiedErrorId|Suggestion \[3,General\]/.test(m)) {
      /* the message, without the lines that say where, put back on one line and cut after its first sentence */
      var place = lines.map(function (l) { return /^(At (line:|[A-Za-z]:\\).* char:\d+$|\+ | {4}\+ )/.test(l); }), from = place.indexOf(false), to = place.indexOf(true, from), first = lines.slice(from, to < 0 ? lines.length : to).join(' ').replace(/([.!?])\s+[A-Z][\s\S]*$/, '$1');
      for (i = 0; i < PSTIPS.length; i++) if (PSTIPS[i][0].test(m)) return { name: 'Windows said no', line: null, detail: (first || detail).trim(), tip: PSTIPS[i][1] };
      return { name: 'Windows said no', line: null, detail: (first || detail).trim(), tip: 'Read the first line of what PowerShell printed. It says what went wrong.' };
    }
    for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'Windows said no', line: null, detail: detail.trim(), tip: TIPS[i][1] };
    return { name: 'Windows said no', line: null, detail: detail.trim(), tip: 'Read the last line Windows printed. It usually says what went wrong.' };
  }

  /* ════════════ Beyond this PC (the PowerShell course's Level 4) ════════════
     A made-up town's website and a team's message board that answer Invoke-RestMethod; the registry, written to as well as read; what
     Windows knows about itself, here and on the office's other PCs; sessions that stay open; background jobs, on a clock of the
     practice PC's own, so that nothing really waits; and what a script needs when nobody's watching: saved sign-ins, transcripts,
     #Requires and exit codes. None of it is on the IT support course's PC. */

  /* ── the clock ── seconds that waiting, web requests and other PCs have taken since the start */
  function secs7(pc) { return pc.clock7 || 0; }
  function wait7(pc, s) { pc.clock7 = secs7(pc) + s; }
  function now7(pc) { var d = dt(TODAY + ' ' + NOW + ':22'), s = Math.floor(secs7(pc)); return s ? of5(new Date(js5(d).getTime() + s * 1000)) : d; }
  function span7(sec) { var o = span6(Math.floor(sec)), ms = Math.floor((sec - Math.floor(sec)) * 1000); o.p.Milliseconds = ms; o.p.Ticks = Math.round(sec * 1e7); o.p.TotalDays = sec / 86400; o.p.TotalHours = sec / 3600; o.p.TotalMinutes = sec / 60; o.p.TotalSeconds = sec; o.p.TotalMilliseconds = sec * 1000; return o; }
  /* A cmdlet of Level 4's: the IT support course's PC goes on without it. */
  var NEW7 = [], def7 = function (name, mod, spec, run) { def(name, mod, spec, run); NEW7.push(name); };
  /* A cmdlet that was here already, and does more in this course: run is given what the old one would do. */
  var more7 = function (name, run) { var c = CMDLETS[low(name)], was = c.run; c.run = function (el, ctx, input, piped) { var me = this, old = function (e, inp) { return was.call(me, e || el, ctx, inp || input, piped); }; return ctx.pc.lang6 ? run.call(me, el, ctx, input, old, piped) : old(); }; };
  /* A command with its settings worked out once, so that looking at them first does nothing twice. */
  var once7 = function (el, ctx) { var e = {}; keys(el).forEach(function (k) { e[k] = el[k]; }); e.args = el.args.map(function (a) { if (!a.v || a.v.k === 'sb') return a; var o = {}; keys(a).forEach(function (k) { o[k] = a[k]; }); o.v = { k: 'val', v: ev(a.v, ctx) }; return o; }); return e; };
  def7('Start-Sleep', 'u', { pos: ['Seconds'], named: ['Milliseconds'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); wait7(ctx.pc, b.Milliseconds !== undefined ? num(b.Milliseconds) / 1000 : num(b.Seconds) || 0); return []; }); NEW7.pop();
  def7('Measure-Command', 'u', { pos: ['Expression'], named: ['InputObject'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), t = secs7(ctx.pc); if (!b.Expression || b.Expression.k !== 'sb') ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Expression.', 'InvalidArgument: (:) [Measure-Command], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Measure-Command'));
    hold(ctx, function () { return runStmts(b.Expression.body, ctx); }); return [span7(secs7(ctx.pc) - t + 0.0142)];
  });

  /* ── the web ──
     api.town.example is a small town's website for programs, and board.example is a team's message board, which wants a key. Each path
     gives back [status, what it says, seconds it takes]. */
  var WHY7 = { 400: ['Bad Request', 'BadRequest'], 401: ['Unauthorized', 'Unauthorized'], 403: ['Forbidden', 'Forbidden'], 404: ['Not Found', 'NotFound'], 405: ['Method Not Allowed', 'MethodNotAllowed'], 415: ['Unsupported Media Type', 'UnsupportedMediaType'], 429: ['Too Many Requests', '429'], 500: ['Internal Server Error', 'InternalServerError'], 503: ['Server Unavailable', 'ServiceUnavailable'] };
  function world7(pc) {
    return pc.web7 || (pc.web7 = {
      now: { place: 'Millbrook', now: 7, high: 9, rain: 80, wind: 24 },
      week: [['Wednesday', 9, 3, 80], ['Thursday', 8, 2, 65], ['Friday', 11, 5, 20], ['Saturday', 12, 6, 10], ['Sunday', 7, 1, 40]].map(function (d) { return { day: d[0], high: d[1], low: d[2], rain: d[3] }; }),
      buses: { 'mill lane': [['4', 'Station', 6], ['12', 'Hospital', 14], ['4', 'Station', 26]], station: [['12', 'Hospital', 9], ['7', 'University', 3], ['X1', 'Airport', 22], ['4', 'Mill Lane', 13]], 'high street': [['7', 'University', 11], ['12', 'Hospital', 17]] },
      bins: { 'mill lane': ['2026-12-10', 'green'], 'high street': ['2026-12-11', 'black'], 'station road': ['2026-12-16', 'green'] },
      roads: { north: ['North Road', 24], bridge: ['South Bridge', 17], east: ['East Street', 31] },
      reports: [], next: 5012, board: [{ id: 301, from: 'Priya', text: 'The lift is mended' }, { id: 302, from: 'Jo', text: 'Cake in the kitchen' }], posts: 0, key: 'harbour-7431', busy: 0, down: false, slow: 0, asked: 0
    });
  }
  var title7 = function (s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); };
  function town7(w, m, path, q, body, type) {
    var said = function (t) { return JSON.stringify({ error: t }); }, s, b;
    if (path === '/reports' && m === 'POST') {
      if (!/json/i.test(type)) return [415, said('Send the report as JSON'), 0.2]; try { b = JSON.parse(body); } catch (e) { return [400, said('That isn’t JSON'), 0.2]; } b = b || {};
      if (!b.place || !b.problem) return [400, said('A report needs a place and a problem'), 0.2];
      s = { id: w.next++, place: String(b.place), problem: String(b.problem), status: 'received' }; w.reports.push(s); return [201, s, 0.3];
    }
    if (m !== 'GET') return [405, null, 0.2];
    if (path === '/') return [200, '<!DOCTYPE html>\n<html><head><title>Millbrook for programs</title></head>\n<body><h1>Millbrook for programs</h1>\n<p>Try /weather, /weather/week, /buses, /bins, /bikes, /trips, /traffic or /reports.</p>\n</body></html>\n', 0.2, 'text/html'];
    if (path === '/weather') return [200, w.now, 0.2]; if (path === '/weather/week') return [200, w.week, 0.2];
    if (path === '/buses') { if (!q.stop) return [400, said('Which stop? Add stop'), 0.2]; s = w.buses[low(q.stop)]; return s ? [200, s.map(function (x) { return { route: x[0], to: x[1], minutes: x[2] }; }), 0.2] : [404, null, 0.2]; }
    if (path === '/bins') { if (!q.street) return [400, said('Which street? Add street'), 0.2]; s = w.bins[low(q.street)]; return s ? [200, { street: title7(low(q.street)), next: s[0], colour: s[1] }, 0.2] : [404, null, 0.2]; }
    if ((s = /^\/traffic\/(\w+)$/.exec(path)) && w.roads[low(s[1])]) { b = w.roads[low(s[1])]; return [200, { road: b[0], minutes: b[1] }, 4]; }
    if (path === '/reports') return [200, w.reports, 0.2]; if ((s = /^\/reports\/(\d+)$/.exec(path))) { b = w.reports.filter(function (r) { return r.id === +s[1]; })[0]; return b ? [200, b, 0.2] : [404, null, 0.2]; }
    if (path === '/bikes') return [200, bikes9().bikes, 0.3]; if ((s = /^\/bikes\/(\w+)$/.exec(path))) { b = bikes9().bikes.filter(function (x) { return low(x.id) === low(s[1]); })[0]; return b ? [200, b, 0.2] : [404, null, 0.2]; }      // Level 5
    if (path === '/trips') { b = bikes9().trips.filter(function (x) { return (!q.day || x.day === q.day) && (!q.bike || low(x.bike) === low(q.bike)); }); return [200, b, 0.2 + b.length * 0.002]; }
    if (path === '/map.pdf') return [200, null, 1.4, 'application/pdf', 428032];
    return [404, null, 0.2];
  }
  function board7(w, m, path, q, body, type, head) {
    var b, s, said = function (t) { return JSON.stringify({ error: t }); }; if (path !== '/api/messages') return [404, null, 0.2];
    if (String(head.authorization || '') !== 'Bearer ' + w.key) return [401, null, 0.2];
    if (m === 'GET') return [200, w.board, 0.2]; if (m !== 'POST') return [405, null, 0.2];
    if (!/json/i.test(type)) return [415, said('Send the message as JSON'), 0.2]; try { b = JSON.parse(body); } catch (e) { return [400, said('That isn’t JSON'), 0.2]; }
    if (!b || !b.text) return [400, said('A message needs some text'), 0.2];
    s = { id: 303 + w.posts++, from: 'Sam', text: String(b.text) }; w.board.push(s); return [201, s, 0.3];
  }
  var SITES7 = { 'api.town.example': town7, 'board.example': board7 };
  /* An error from the web: what's shown is what the site said about it, if it said anything, and `catch` can ask for its number. */
  function webErr7(el, ctx, msg, web, fq) {
    var cls = CLASS(el.who), kind = web.kind || 'WebException', e = new PsErr(psErrText(ctx, el.at, el.end, el.who, web.body || msg, web.kind ? 'InvalidOperation: (:) [' + el.who + '], ' + kind : 'InvalidOperation: (System.Net.HttpWebRequest:HttpWebRequest) [' + el.who + '], WebException', (fq || 'WebCmdletWebResponseException') + ',' + cls));
    e.msg = msg; e.web = web; return e;
  }
  function ask7(el, ctx, b) {
    var pc = ctx.pc, w = world7(pc), url = cell(b.Uri), m = (b.Method === undefined ? 'GET' : cell(b.Method)).toUpperCase(), type = b.ContentType === undefined ? (m === 'POST' ? 'application/x-www-form-urlencoded' : '') : cell(b.ContentType), body = b.Body, u, q = {}, head = {}, site, r, host, path, text;
    if (/^\/|^https?:\/\/(\/|$)/i.test(url) || !url) throw webErr7(el, ctx, 'Invalid URI: The hostname could not be parsed.', { code: 0, kind: 'UriFormatException' }, 'System.UriFormatException');
    u = /^(?:https?:\/\/)?([^\/?#]+)([^?#]*)(?:\?([^#]*))?/i.exec(url); host = low(u[1]); path = low(u[2]).replace(/(.)\/$/, '$1') || '/';
    var un = function (s) { s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch (e) { return s; } };
    (u[3] || '').split('&').filter(Boolean).forEach(function (p) { var i = p.indexOf('='); q[low(un(i < 0 ? p : p.slice(0, i)))] = i < 0 ? '' : un(p.slice(i + 1)); });
    if (b.Headers && b.Headers._hash) hashKeys(b.Headers).forEach(function (k) { head[low(k)] = cell(b.Headers[low(k)]); });
    if (body && body._hash && m === 'GET') { hashKeys(body).forEach(function (k) { q[low(k)] = cell(body[low(k)]); }); body = null; }      // a hash table on a GET goes in the address
    if (body !== undefined && body !== null && m === 'GET') throw webErr7(el, ctx, 'Cannot send a content-body with this verb-type.', { code: 0, kind: 'ProtocolViolationException' }, 'System.Net.ProtocolViolationException');
    text = body && body._hash ? hashKeys(body).map(function (k) { return k + '=' + encodeURIComponent(cell(body[low(k)])); }).join('&') : body === undefined || body === null ? '' : flat(body).map(cell).join('\n');
    w.asked++; site = SITES7[host] || (host === 'www.loop.example' ? function () { return [200, '<!DOCTYPE html>\n<html><head><title>Loop</title></head>\n<body><h1>Loop</h1></body></html>\n', 0.2, 'text/html']; } : null);
    if (!site || pc.reach('1.1.1.1') !== 'ok') throw webErr7(el, ctx, 'The remote name could not be resolved: \'' + host + '\'', { code: 0 });
    r = w.down ? [503, null, 0.2] : w.busy > 0 ? (w.busy--, [503, null, 0.2]) : site(w, m, path, q, text, type, head);
    if (w.slow) r = [r[0], r[1], w.slow, r[3], r[4]];
    if (b.TimeoutSec !== undefined && num(b.TimeoutSec) > 0 && r[2] > num(b.TimeoutSec)) { wait7(pc, num(b.TimeoutSec)); throw webErr7(el, ctx, 'The operation has timed out.', { code: 0 }); }
    wait7(pc, r[2]);
    if (r[0] >= 400) throw webErr7(el, ctx, 'The remote server returned an error: (' + r[0] + ') ' + WHY7[r[0]][0] + '.', { code: r[0], body: r[1], method: m, uri: url });
    return { code: r[0], value: r[1], type: r[3] || 'application/json', size: r[4] };
  }
  var WEB7 = { pos: ['Uri'], named: ['Method', 'Body', 'Headers', 'ContentType', 'OutFile', 'TimeoutSec', 'Credential', 'UserAgent', 'InFile', 'WebSession', 'SessionVariable', 'MaximumRedirection', 'Proxy'], sw: ['UseBasicParsing', 'UseDefaultCredentials', 'DisableKeepAlive', 'PassThru'], type: { Uri: 'System.Uri', Headers: 'System.Collections.IDictionary', Method: 'Microsoft.PowerShell.Commands.WebRequestMethod', TimeoutSec: 'System.Int32' } };
  var text7 = function (a) { return typeof a.value === 'string' ? a.value : a.value === null ? '' : JSON.stringify(a.value); };
  function save7(el, ctx, path, a) {
    var pc = ctx.pc, parts = pc.psParts(path), dir = parts && pc.node(parts.slice(0, -1)), where = parts ? pc.here(parts) : path;
    if (!dir || !dir.d) ctx.stop(el, 'Could not find a part of the path \'' + where + '\'.', 'NotSpecified: (:) [' + el.who + '], DirectoryNotFoundException', 'System.IO.DirectoryNotFoundException,' + CLASS(el.who));
    if (pc.guarded(parts) || pc.locked(parts)) ctx.stop(el, 'Access to the path \'' + where + '\' is denied.', 'NotSpecified: (:) [' + el.who + '], UnauthorizedAccessException', 'System.UnauthorizedAccessException,' + CLASS(el.who));
    if (a.size) dir.k[low(parts[parts.length - 1])] = F(parts[parts.length - 1], a.size, { t: TODAY + '  ' + NOW }); else pc.writeFile(where, text7(a), false);
  }
  var uri7 = function (el, ctx, b) { if (b.Uri === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Uri.', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS(el.who)); };
  def7('Invoke-RestMethod', 'u', WEB7, function (el, ctx) {
    var b = bind(el, this.spec, ctx), a; uri7(el, ctx, b); a = ask7(el, ctx, b);
    if (b.OutFile !== undefined) { save7(el, ctx, cell(b.OutFile), a); return []; }
    return a.value === null ? [] : [typeof a.value === 'string' ? a.value : unjson6(a.value)];      // a list comes out in one piece, as it does in 5.1
  });
  var BASIC7 = 'Microsoft.PowerShell.Commands.BasicHtmlWebResponseObject'; TYPES[BASIC7] = { list: ['StatusCode', 'StatusDescription', 'Content', 'Headers', 'RawContentLength'] };
  var ASK7 = '[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "N"): ';
  def7('Invoke-WebRequest', 'u', WEB7, function (el, ctx) {
    var b = bind(el, this.spec, ctx), a, t, o, yes; uri7(el, ctx, b);
    if (!b.UseBasicParsing) {      // since December 2025 it stops and asks, unless it's told not to read the page as a browser would
      ctx.items.push({ _host: '\nSecurity Warning: Script Execution Risk\nInvoke-WebRequest parses the content of the web page. Script code in the web page might be run when the page is parsed.\n      RECOMMENDED ACTION:\n      Use the -UseBasicParsing switch to avoid script code execution.\n\n      Do you want to continue?\n' });
      yes = low(answer6(ctx, ASK7).trim()); ctx.items.push({ _host: ASK7 + yes }); if (!/^(y|yes|a|yes to all)$/.test(yes)) return [];
    }
    a = ask7(el, ctx, b); if (b.OutFile !== undefined) { save7(el, ctx, cell(b.OutFile), a); if (!b.PassThru) return []; }
    t = text7(a); o = obj(BASIC7, { StatusCode: a.code, StatusDescription: a.code === 201 ? 'Created' : 'OK', Content: t, Headers: hashOf(), RawContentLength: a.size || t.length }); setKey6(o.p.Headers, 'Content-Type', a.type); return [o];
  });
  ALIAS.irm = 'Invoke-RestMethod'; ALIAS.iwr = 'Invoke-WebRequest'; ALIAS.wget = 'Invoke-WebRequest'; ALIAS.curl = 'Invoke-WebRequest';
  /* What `catch` is given for a web error: its number, and what the site said. */
  var errWas7 = errRec; errRec = function (e) {
    var o = errWas7(e), w = e.web, x; if (!w) return o; x = o.p.Exception; x._t = 'System.Net.WebException';
    x.p.Response = w.code ? obj('System.Net.HttpWebResponse', { StatusCode: en(WHY7[w.code][1], w.code), StatusDescription: WHY7[w.code][0], Method: w.method, ResponseUri: w.uri }) : null;
    if (w.body) { o.p.ErrorDetails = obj('System.Management.Automation.ErrorDetails', { Message: w.body }); o.p.ErrorDetails.str = w.body; o.str = w.body; } return o;
  };

  /* ── the registry, written to ── the same cmdlets as for files, given a path that starts HKCU: or HKLM: */
  var REG_T = 'Microsoft.Win32.RegistryKey', ISREG7 = /^(HK(CU|LM|CR|U|CC):|(Microsoft\.PowerShell\.Core\\)?Registry::)/i;
  var regLines7 = function (g) { var w = g.v.reduce(function (m, v) { return Math.max(m, v.n.length); }, 0); return g.v.slice().sort(function (a, b) { return low(a.n) < low(b.n) ? -1 : 1; }).map(function (v) { return pad(v.n, w) + ' : ' + (Array.isArray(v.d) ? '{' + v.d.join(', ') + '}' : v.d); }); };
  TYPES[REG_T] = { custom: function (list) {
    var ups = [], at = {}; list.forEach(function (o) { if (!at[o.up7]) { at[o.up7] = []; ups.push(o.up7); } at[o.up7].push(o); });
    return ups.map(function (u) { return '\n    Hive: ' + u + '\n\n\n' + pad('Name', 30) + ' Property\n' + pad('----', 30) + ' --------\n' + at[u].map(function (o) { var ls = regLines7(o.key7); return (pad(o.p.PSChildName, 30) + ' ' + (ls[0] || '')).replace(/\s+$/, '') + ls.slice(1).map(function (l) { return '\n' + pad('', 31) + l; }).join(''); }).join('\n') + '\n\n'; }).join('');
  } };
  function regObj7(k, g) { var bits = g.n.split('\\'), leaf = bits.pop(), up = bits.join('\\'), o = obj(REG_T, { SubKeyCount: g.subs.length, ValueCount: g.v.length, Name: g.n, Property: g.v.map(function (v) { return v.n; }), PSPath: 'Microsoft.PowerShell.Core\\Registry::' + g.n, PSParentPath: 'Microsoft.PowerShell.Core\\Registry::' + up, PSChildName: leaf, PSProvider: 'Microsoft.PowerShell.Core\\Registry' }); o.str = g.n; o.up7 = up; o.key7 = g; return o; }
  var KIND7 = { string: 'REG_SZ', expandstring: 'REG_EXPAND_SZ', binary: 'REG_BINARY', dword: 'REG_DWORD', multistring: 'REG_MULTI_SZ', qword: 'REG_QWORD' };
  function noReg7(ctx, el, path) { ctx.error(el, 'Cannot find path \'' + path + '\' because it does not exist.', 'ObjectNotFound: (' + path + ':String) [' + el.who + '], ItemNotFoundException', 'PathNotFound,' + CLASS(el.who)); }
  function shut7(ctx, el, k) { if (k.store !== 'm' || ctx.pc.admin) return false; ctx.error(el, 'Requested registry access is not allowed.', 'PermissionDenied: (' + k.n + ':String) [' + el.who + '], SecurityException', 'System.Security.SecurityException,' + CLASS(el.who)); return true; }
  /* Puts a value in a key. A number is a DWord and text is a String, unless it's told, or the value is there already and has a kind. */
  function put7(ctx, el, pc, k, name, v, kind) {
    var at = k.store + '|' + low(k.n), key = pc.reg[at] || (pc.reg[at] = { n: k.n, v: [] }), had = key.v.filter(function (x) { return low(x.n) === low(name); })[0], t = kind ? KIND7[low(kind)] : had ? had.t : Array.isArray(v) ? 'REG_MULTI_SZ' : typeof v === 'number' ? (Math.abs(v) > 2147483647 ? 'REG_QWORD' : 'REG_DWORD') : 'REG_SZ', d;
    if (!t) ctx.stop(el, 'Cannot bind parameter \'Type\'. Cannot convert value "' + kind + '" to type "Microsoft.Win32.RegistryValueKind" due to enumeration values that are not valid. Specify one of the following enumeration values and try again. The possible enumeration values are "String,ExpandString,Binary,DWord,MultiString,QWord,Unknown".', 'InvalidArgument: (:) [' + el.who + '], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS(el.who));
    if (/WORD$/.test(t)) { d = typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : /^\s*-?\d+\s*$/.test(cell(v)) ? Number(cell(v)) : null; if (d === null) ctx.stop(el, 'Cannot convert value "' + cell(v) + '" to type "System.Int32". Error: "Input string was not in a correct format."', 'InvalidArgument: (:) [' + el.who + '], PSInvalidCastException', 'InvalidCastFromStringToInteger,' + CLASS(el.who)); }
    else d = t === 'REG_MULTI_SZ' ? flat(v).map(cell) : cell(v);
    if (had) { had.d = d; had.t = t; } else key.v.push({ n: name, t: t, d: d });
    if (pc.syncPolicy) pc.syncPolicy();
  }
  /* Get-ChildItem and the rest: a registry path is dealt with here, and anything else goes to the cmdlet as it was. */
  var onReg7 = function (name, spec, run) {
    more7(name, function (el, ctx, input, old) {
      var e = once7(el, ctx), b, path; try { b = bind(e, spec, ctx); } catch (x) { if (x instanceof PsErr) return old(e); throw x; }
      path = b.Path !== undefined ? b.Path : b.LiteralPath !== undefined ? b.LiteralPath : input.length && input.every(function (x) { return isObj(x) ? x._t === REG_T : ISREG7.test(cell(x)); }) ? input.map(function (x) { return isObj(x) ? x.p.PSPath : x; }) : undefined;
      if (path !== undefined && isObj(path) && path._t === REG_T) path = path.p.PSPath;
      if (path === undefined || !names(path).some(function (p) { return ISREG7.test(p); })) return old(e);
      return names(path).reduce(function (out, p) { return out.concat(run(e, ctx, b, p, ctx.pc.psReg(p.replace(/:$/, ':\\')), ctx.pc) || []); }, []);
    });
  };
  onReg7('Get-ChildItem', CMDLETS['get-childitem'].spec, function (el, ctx, b, p, k, pc) { var g = k && pc.regGet(k), all = []; if (!g) return noReg7(ctx, el, p); (function down(x) { x.subs.forEach(function (n) { var kk = { store: k.store, n: n, hive: k.hive }, h = pc.regGet(kk); all.push(regObj7(kk, h)); if (b.Recurse) down(h); }); })(g); return all; });
  onReg7('Get-Item', CMDLETS['get-item'].spec, function (el, ctx, b, p, k, pc) { var g = k && pc.regGet(k); return g ? [regObj7(k, g)] : noReg7(ctx, el, p); });
  onReg7('Test-Path', CMDLETS['test-path'].spec, function (el, ctx, b, p, k, pc) { return [!!(k && pc.regGet(k))]; });
  onReg7('Set-Location', CMDLETS['set-location'].spec, function (el, ctx, b, p) { ctx.items.push({ _host: '(You can go into the registry on a real PC, as if it were a drive. The practice PC stays on drive C, so give a key’s whole path instead.)' }); return []; });
  onReg7('New-Item', CMDLETS['new-item'].spec, function (el, ctx, b, p, k, pc) {
    var up, out = []; if (b.Name !== undefined) { p = p.replace(/\\$/, '') + '\\' + cell(b.Name); k = pc.psReg(p); } if (!k) return noReg7(ctx, el, p);
    up = { store: k.store, n: k.n.split('\\').slice(0, -1).join('\\'), hive: k.hive };
    if (pc.regGet(k) && !b.Force) { ctx.error(el, 'A key in this path already exists.', 'ResourceExists: (Microsoft.PowerSh...RegistryWrapper:RegistryWrapper) [New-Item], IOException', 'System.IO.IOException,Microsoft.PowerShell.Commands.NewItemCommand'); return []; }
    if (!pc.regGet(up) && !b.Force) { ctx.error(el, 'The registry key at the specified path does not exist.', 'InvalidArgument: (' + up.n + ':String) [New-Item], ArgumentException', 'System.ArgumentException,Microsoft.PowerShell.Commands.NewItemCommand'); return []; }
    if (shut7(ctx, el, k) || !may6(ctx, b, 'New Item', 'Item: ' + k.n, out)) return out;
    pc.reg[k.store + '|' + low(k.n)] = { n: k.n, v: [] }; if (b.Value !== undefined) put7(ctx, el, pc, k, '(default)', b.Value);
    return out.concat([regObj7(k, pc.regGet(k))]);
  });
  onReg7('Remove-Item', CMDLETS['remove-item'].spec, function (el, ctx, b, p, k, pc) {
    var g = k && pc.regGet(k), out = []; if (!g) return noReg7(ctx, el, p); if (shut7(ctx, el, k)) return [];
    if (g.subs.length && !b.Recurse) throw new PsErr('(That key has others inside it, so PowerShell would ask first here. On the practice PC, add `-Recurse` if they should all go.)');
    if (!may6(ctx, b, 'Remove Key', 'Item: ' + k.n, out)) return out;
    keys(pc.reg).forEach(function (x) { if (x === g.at || x.indexOf(g.at + '\\') === 0) delete pc.reg[x]; }); return out;
  });
  var IP7 = { pos: ['Path', 'Name', 'Value'], named: ['LiteralPath', 'Type', 'PropertyType'], sw: ['Force', 'PassThru'] };
  /* A key's values as an object, as Get-ItemProperty gives them. */
  onReg7('Get-ItemProperty', CMDLETS['get-itemproperty'].spec, function (el, ctx, b, p, k, pc) {
    var g = k && pc.regGet(k), want = b.Name === undefined ? null : names(b.Name), o; if (!g) return noReg7(ctx, el, p);
    if (want && !g.v.some(function (v) { return want.some(function (w) { return wildRe(w).test(v.n); }); })) { want.forEach(function (w) { noProp7(ctx, el, w, g.n); }); return []; }
    o = regObj7(k, g); var q = {}; g.v.forEach(function (v) { if (!want || want.some(function (w) { return wildRe(w).test(v.n); })) q[v.n] = /WORD$/.test(v.t) ? Number(v.d) : v.d; });
    ['PSPath', 'PSParentPath', 'PSChildName'].forEach(function (n) { q[n] = o.p[n]; }); q.PSDrive = k.hive === 'HKEY_CURRENT_USER' ? 'HKCU' : 'HKLM'; q.PSProvider = o.p.PSProvider; o = obj(PSCO, q); o.str = '@{...}'; return [o];
  });
  function noProp7(ctx, el, w, n) { ctx.error(el, 'Property ' + w + ' does not exist at path ' + n + '.', 'InvalidArgument: (' + w + ':String) [' + el.who + '], PSArgumentException', 'System.Management.Automation.PSArgumentException,' + CLASS(el.who)); }
  def7('Get-ItemPropertyValue', 'm', { pos: ['Path', 'Name'], named: ['LiteralPath'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, p = cell(b.Path !== undefined ? b.Path : b.LiteralPath || '.'), k = ISREG7.test(p) ? pc.psReg(p) : null, g = k && pc.regGet(k), n;
    if (!ISREG7.test(p)) { n = pc.node(pc.psParts(p) || []); if (!n) { noReg7(ctx, el, p); return []; } n = pc.itemObj(n, pc.psParts(p).slice(0, -1)); return names(b.Name).map(function (w) { return prop(n, w); }).filter(function (v) { return v !== undefined; }); }
    if (!g) { noReg7(ctx, el, p); return []; }
    return names(b.Name).reduce(function (out, w) { var v = g.v.filter(function (x) { return low(x.n) === low(w); })[0]; if (!v) { noProp7(ctx, el, w, g.n); return out; } return out.concat([/WORD$/.test(v.t) ? Number(v.d) : v.d]); }, []);
  });
  def7('Set-ItemProperty', 'm', IP7, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, p = cell(b.Path !== undefined ? b.Path : b.LiteralPath || ''), k = ISREG7.test(p) ? pc.psReg(p) : null, out = [], n;
    if (!ISREG7.test(p)) { n = pc.node(pc.psParts(p) || []); if (!n) noReg7(ctx, el, p); else return [MISSING]; return []; }
    if (!k || !pc.regGet(k)) { noReg7(ctx, el, p); return []; } if (shut7(ctx, el, k)) return [];
    if (b.Name === undefined || b.Value === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: ' + (b.Name === undefined ? 'Name' : 'Value') + '.', 'InvalidArgument: (:) [Set-ItemProperty], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Set-ItemProperty'));
    if (!may6(ctx, b, 'Set Property', 'Item: ' + k.n + ' Property: ' + cell(b.Name), out)) return out;
    put7(ctx, el, pc, k, cell(b.Name), b.Value, b.Type === undefined ? null : cell(b.Type)); return out;
  });
  def7('New-ItemProperty', 'm', IP7, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, p = cell(b.Path !== undefined ? b.Path : b.LiteralPath || ''), k = ISREG7.test(p) ? pc.psReg(p) : null, g = k && pc.regGet(k), kind = b.PropertyType !== undefined ? b.PropertyType : b.Type, n = cell(b.Name), out = [];
    if (!g) { noReg7(ctx, el, p); return []; } if (shut7(ctx, el, k)) return [];
    if (!b.Force && g.v.some(function (v) { return low(v.n) === low(n); })) { ctx.error(el, 'The property already exists.', 'ResourceExists: (' + g.n + ':String) [New-ItemProperty], IOException', 'System.IO.IOException,Microsoft.PowerShell.Commands.NewItemPropertyCommand'); return []; }
    if (!may6(ctx, b, 'New Property', 'Item: ' + k.n + ' Property: ' + n, out)) return out;
    put7(ctx, el, pc, k, n, b.Value === undefined ? '' : b.Value, kind === undefined ? null : cell(kind));
    return out.concat(CMDLETS['get-itemproperty'].run({ k: 'cmd', name: 'Get-ItemProperty', who: 'Get-ItemProperty', at: el.at, end: el.end, args: [{ v: { k: 'val', v: p } }, { v: { k: 'val', v: n } }] }, ctx, [], false));
  });
  ALIAS.gp = 'Get-ItemProperty'; ALIAS.gpv = 'Get-ItemPropertyValue'; ALIAS.sp = 'Set-ItemProperty'; ALIAS.rp = 'Remove-ItemProperty';
  /* The keys the lessons look at, as Windows 11 has them for somebody who has changed nothing. */
  PC.prototype.keys7 = function () {
    var R = this.reg, put = function (path, vals) { var n = 'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\' + path; ['Sam', 'ITAdmin'].forEach(function (u) { R[u + '|' + low(n)] = { n: n, v: vals.map(function (v) { return { n: v[0], t: 'REG_DWORD', d: v[1] }; }) }; }); };
    put('Themes\\Personalize', [['AppsUseLightTheme', 1], ['EnableTransparency', 1], ['SystemUsesLightTheme', 1]]); put('Explorer\\Advanced', [['Hidden', 2], ['HideFileExt', 1], ['TaskbarAl', 1]]);
  };

  /* ── what Windows knows about itself ── a filter in WQL's words, and the same questions asked of the office's other PCs */
  var KIT7 = { 'OFFICE-PC14': ['OptiPlex 7010', '12th Gen Intel(R) Core(TM) i5-12500', 6, 12, 3000], 'RECEPTION-PC': ['OptiPlex 3080', 'Intel(R) Core(TM) i3-10100 CPU @ 3.60GHz', 4, 8, 3600], 'OFFICE-PC15': ['OptiPlex 7010', '12th Gen Intel(R) Core(TM) i5-12500', 6, 12, 3000], 'OFFICE-PC16': ['OptiPlex 3080', 'Intel(R) Core(TM) i3-10100 CPU @ 3.60GHz', 4, 8, 3600] };
  TYPES[CIM + 'Win32_Processor'] = { table: [['DeviceID', null, '', 'DeviceID'], ['Name', null, '', 'Name'], ['Caption', null, '', 'Caption'], ['MaxClockSpeed', null, 'R', 'MaxClockSpeed'], ['SocketDesignation', null, '', 'SocketDesignation'], ['Manufacturer', null, '', 'Manufacturer']] };
  /* DriveType = 3 AND FreeSpace < 100, as a test. null if it isn't WQL. */
  function wql7(t) {
    var parts = String(t).split(/\s+and\s+/i).map(function (c) { var m = /^\s*(\w+)\s*(=|<>|!=|<=|>=|<|>|\s+like\s+)\s*('([^']*)'|"([^"]*)"|-?\d+|true|false|null)\s*$/i.exec(c); if (!m) return null; return { p: m[1], op: low(m[2].trim()), v: m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : /^-?\d+$/.test(m[3]) ? Number(m[3]) : low(m[3]) === 'null' ? null : low(m[3]) === 'true' }; });
    if (parts.some(function (p) { return !p; })) return null;
    return function (o) { return parts.every(function (p) { var x = prop(o, p.p), v = p.v, a = typeof v === 'string' ? low(cell(x)) : x, b = typeof v === 'string' ? low(v) : v; return p.op === '=' ? a === b : p.op === '<>' || p.op === '!=' ? a !== b : p.op === 'like' ? new RegExp('^' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i').test(a) : p.op === '<' ? a < b : p.op === '>' ? a > b : p.op === '<=' ? a <= b : a >= b; }); };
  }
  more7('Get-CimInstance', function (el, ctx, input, old) {
    var e = once7(el, ctx), b = bind(e, this.spec, ctx), pc = ctx.pc, c = low(cell(b.ClassName !== undefined ? b.ClassName : b.Class || '')), kit = KIT7[HOST] || KIT7['OFFICE-PC14'], test, list, me = this, out = [], rest;
    if (b.ComputerName !== undefined) {
      rest = e.args.filter(function (a, i) { return !(a.p !== undefined && /^c(o|n)/i.test(a.p)) && !(i && e.args[i - 1].p !== undefined && /^c(o|n)/i.test(e.args[i - 1].p)); });
      return CMDLETS['invoke-command'].run({ k: 'cmd', name: el.name, who: 'Get-CimInstance', at: el.at, end: el.end, ea: el.ea, args: [{ p: 'ComputerName' }, { v: { k: 'val', v: b.ComputerName } }, { p: 'ScriptBlock' }, { v: { k: 'sb', body: [{ k: 'pipe', els: [{ k: 'cmd', name: 'Get-CimInstance', at: el.at, end: el.end, args: rest }] }] } }] }, ctx, [], false);
    }
    if (b.Filter !== undefined) { test = wql7(cell(b.Filter)); if (!test) { ctx.error(el, 'Invalid query ', 'InvalidArgument: (:) [Get-CimInstance], CimException', 'HRESULT 0x80041017,Microsoft.Management.Infrastructure.CimCmdlets.GetCimInstanceCommand'); return []; } }
    if (c === 'win32_processor') list = [obj(CIM + 'Win32_Processor', { DeviceID: 'CPU0', Name: kit[1], Caption: 'Intel64 Family 6', MaxClockSpeed: kit[4], SocketDesignation: 'CPU 1', Manufacturer: 'GenuineIntel', NumberOfCores: kit[2], NumberOfLogicalProcessors: kit[3] })];
    else list = me === this && old({ k: e.k, name: e.name, who: e.who, at: e.at, end: e.end, ea: e.ea, args: [{ v: { k: 'val', v: b.ClassName !== undefined ? b.ClassName : b.Class || '' } }] });
    if (c === 'win32_computersystem') list.forEach(function (o) { o.p.Model = kit[0]; });
    if (c === 'win32_logicaldisk' && pc.drives7) list = list.concat(pc.drives7.map(function (d) { return obj(CIM + 'Win32_LogicalDisk', { DeviceID: d[0], DriveType: d[1], ProviderName: null, VolumeName: d[2], Size: d[3], FreeSpace: d[4], FileSystem: d[1] === 5 ? null : d[1] === 2 ? 'FAT32' : 'NTFS' }); }));
    list.forEach(function (o) { if (isObj(o) && o.str === undefined) o.str = o._t.replace(/^.*\//, '') + (o.p.DeviceID ? ': ' + o.p.Name + ' (DeviceID = "' + o.p.DeviceID + '")' : ': ' + (o.p.Caption || o.p.Name)); });
    return test ? list.filter(function (o) { return !isObj(o) || test(o); }) : list;
  });
  var bootWas7 = PC.prototype.boot; PC.prototype.boot = function () { return this.up7 && !this.sys.boots ? dt(this.up7) : bootWas7.call(this); };

  /* ── other PCs ── what comes back is a copy: its properties are there, and what it could do isn't */
  function sess7(pc) { return pc.sess7 || (pc.sess7 = []); }
  var SESS_T = 'System.Management.Automation.Runspaces.PSSession'; TYPES[SESS_T] = { table: [['Id', 3, 'R', 'Id'], ['Name', 15, '', 'Name'], ['ComputerName', 15, '', 'ComputerName'], ['ComputerType', 15, '', 'ComputerType'], ['State', 13, '', 'State'], ['ConfigurationName', 20, '', 'ConfigurationName'], ['Availability', 13, 'R', 'Availability']] };
  /* One PC reached, or the error for why not: Invoke-Command's own check, with nothing to run. */
  var EMPTY7 = { k: 'sb', body: [], src: '' };
  def7('New-PSSession', 'c', { pos: ['ComputerName'], named: ['Credential', 'Name', 'Port', 'ThrottleLimit', 'Authentication', 'SessionOption', 'ConfigurationName'], sw: ['UseSSL', 'EnableNetworkAccess'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [];
    names(b.ComputerName === undefined ? HOST : b.ComputerName).forEach(function (n, i) {
      var was = ctx.errs.length, f = fleetName(n), real = f ? f[0] : n.toUpperCase(), all = sess7(pc), id = pc.sid7 = (pc.sid7 || 0) + 1, o;
      CMDLETS['invoke-command'].run({ k: 'cmd', name: 'New-PSSession', who: 'New-PSSession', at: el.at, end: el.end, ea: el.ea, args: [{ p: 'ComputerName' }, { v: { k: 'val', v: n } }, { p: 'ScriptBlock' }, { v: EMPTY7 }].concat(b.Credential === undefined ? [] : [{ p: 'Credential' }, { v: { k: 'val', v: b.Credential } }]) }, ctx, [], false);
      if (ctx.errs.length > was || pc.unmet7) { pc.unmet7 = false; pc.sid7--; return; }
      o = obj(SESS_T, { Id: id, Name: b.Name !== undefined ? names(b.Name)[i] || 'Session' + id : 'Session' + id, ComputerName: real, ComputerType: 'RemoteMachine', State: 'Opened', ConfigurationName: 'Microsoft.PowerShell', Availability: 'Available' }); o.scope7 = new Scope(); o.str = '[PSSession]' + o.p.Name; all.push(o); out.push(o);
    });
    return out;
  });
  def7('Get-PSSession', 'c', { pos: ['ComputerName'], named: ['Name', 'Id'] }, function (el, ctx) { var b = bind(el, this.spec, ctx), has = function (v, x) { return v === undefined || names(v).some(function (w) { return wildRe(w).test(String(x)); }); }; return sess7(ctx.pc).filter(function (s) { return has(b.ComputerName, s.p.ComputerName) && has(b.Name, s.p.Name) && has(b.Id, s.p.Id); }); });
  def7('Remove-PSSession', 'c', { pos: ['Session'], named: ['Id', 'Name', 'ComputerName'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), pc = ctx.pc, gone = b.Session !== undefined ? flat(b.Session) : input.length ? input : sess7(pc).filter(function (s) { return b.Id !== undefined && names(b.Id).indexOf(String(s.p.Id)) >= 0 || b.Name !== undefined && names(b.Name).map(low).indexOf(low(s.p.Name)) >= 0 || b.ComputerName !== undefined && names(b.ComputerName).map(low).indexOf(low(s.p.ComputerName)) >= 0; }); gone.forEach(function (s) { if (s && s.p) { s.p.State = 'Closed'; s.p.Availability = 'None'; } }); pc.sess7 = sess7(pc).filter(function (s) { return gone.indexOf(s) < 0; }); return []; });
  more7('Invoke-Command', function (el, ctx, input, old) {
    var pc = ctx.pc, a0 = el.args[0], e = el, b, out = [], got, was = ctx.errs.length, away = function (l) { l = l.filter(function (x) { return !(x && x.err6); }); ctx.errs.slice(was).forEach(function (t) { shown6(ctx, t); }); return l; }; wait7(pc, el.args.some(function (a) { return a.p !== undefined && /^(com|cn|ses)/i.test(a.p); }) || a0 && a0.v && a0.v.k !== 'sb' && a0.p === undefined ? 0.8 : 0);
    /* The first thing given can be a session, or several, in place of a name. */
    if (a0 && a0.p === undefined && a0.v && a0.v.k === 'var' && (got = flat(ctx.scope.get(a0.v.v))).length && got.every(function (s) { return s && s.scope7; })) e = el = { k: 'cmd', name: el.name, who: el.who, at: el.at, end: el.end, ea: el.ea, args: [{ p: 'Session' }].concat(el.args) };
    if (el.args.some(function (a) { return a.p !== undefined && /^ses/i.test(a.p); })) {
      if (a0 && a0.v && a0.v.k === 'sb') e = { k: 'cmd', name: el.name, who: el.who, at: el.at, end: el.end, ea: el.ea, args: [{ p: 'ScriptBlock' }].concat(el.args) };
      e = { k: 'cmd', name: e.name, who: e.who, at: e.at, end: e.end, ea: e.ea, args: e.args.map(function (a) { return a; }) }; b = bind(e, { pos: ['ScriptBlock'], named: this.spec.named.concat(['ComputerName']), sw: this.spec.sw }, ctx);
      if (b.Session === undefined || b.Session === null || !flat(b.Session).length) ctx.stop(el, 'Cannot validate argument on parameter \'Session\'. The argument is null or empty. Provide an argument that is not null or empty, and then try the command again.', 'InvalidData: (:) [Invoke-Command], ParameterBindingValidationException', 'ParameterArgumentValidationError,Microsoft.PowerShell.Commands.InvokeCommandCommand');
      flat(b.Session).forEach(function (s) {
        if (!s || !s.scope7 || s.p.State !== 'Opened') { ctx.error(el, 'Because the session state for session ' + (s && s.p ? s.p.Name : '') + ' is not equal to Open, you cannot run a command in the session.  The session state is ' + (s && s.p ? s.p.State : 'Broken') + '.', 'OpenError: (:) [Invoke-Command], PSInvalidOperationException', 'PSSessionStateBroken'); return; }
        got = pc.on5(s.p.ComputerName, b.ScriptBlock, ctx, flat(b.ArgumentList).map(function (v) { return { v: { k: 'val', v: v } }; }), el.ea === 'stop', s.scope7); out = out.concat(got);
      });
      return away(out);
    }
    if (pc.fleet) keys(pc.fleet).forEach(function (n) { pc.fleet[n].clock7 = secs7(pc); pc.fleet[n].web7 = world7(pc); });
    e = once7(e, ctx);      // what's typed is worked out as the person who typed it, before anyone else signs in
    got = as7(ctx, e, this.spec, function () { return old(e); }); if (pc.fleet) keys(pc.fleet).forEach(function (n) { pc.clock7 = Math.max(secs7(pc), secs7(pc.fleet[n])); }); return a0 && a0.v && a0.v.k === 'sb' && e.args.length === 1 ? got : away(got);
  });
  /* A method of something that came from another PC, or out of a job: the copy hasn't got it. */
  function dead7(v) { return isObj(v) && !!(v.pcn || v.job7) && !!(CTX6 && CTX6.pc.lang6); }
  var typeWas7 = typeName; typeName = function (v) { return dead7(v) ? 'Deserialized.' + typeWas7(v) : typeWas7(v); };
  var methodWas7 = method; method = function (v, name, args, e, ctx) {
    var r; if (v && v.cred7 && low(name) === 'getnetworkcredential') { var u = v.p.UserName.split('\\'); r = obj('System.Net.NetworkCredential', { UserName: u[u.length - 1], Password: v.p.Password.secret, SecurePassword: v.p.Password, Domain: u.length > 1 ? u[0] : '' }); r.str = r._t; return r; }
    if (dead7(v) && !/^(tostring|gettype|equals|gethashcode)$/i.test(name)) throw exprErr(ctx, 'Method invocation failed because [' + typeName(v) + '] does not contain a method named \'' + name + '\'.', 'InvalidOperation: (' + name + ':String) [], RuntimeException', 'MethodNotFound');
    return methodWas7(v, name, args, e, ctx);
  };

  /* ── jobs ── the block is run there and then, in a PowerShell of its own, and its answer is kept until the clock says it would be ready */
  var JOB_T = 'System.Management.Automation.PSRemotingJob';
  TYPES[JOB_T] = { table: [['Id', 6, 'L', 'Id'], ['Name', 15, '', 'Name'], ['PSJobTypeName', 15, '', 'PSJobTypeName'], ['State', 13, '', 'State'], ['HasMoreData', 15, '', 'HasMoreData'], ['Location', 20, '', 'Location'], ['Command', 25, '', 'Command']], list: ['Id', 'Name', 'PSJobTypeName', 'State', 'HasMoreData', 'Location', 'Command'] };
  function jobs7(pc) { return pc.jobs7 || (pc.jobs7 = []); }
  function copy7(o) { if (!isObj(o) || o._host !== undefined) return o; var p = {}, r; keys(o.p).forEach(function (k) { p[k] = o.p[k]; }); p.RunspaceId = o.p.RunspaceId || '9b1d6c3e-52a7-4f0b-8c6d-1e7f04a9d235'; r = obj(o._t, p); r.str = o.str; r.x = o.x; r.dir = o.dir; r.stamp = o.stamp; r.wrap = o.wrap; r.job7 = true; return r; }
  def7('Start-Job', 'c', { pos: ['ScriptBlock'], named: ['Name', 'ArgumentList', 'FilePath', 'InitializationScript', 'Credential', 'InputObject'], sw: ['RunAs32'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, sb = b.ScriptBlock, t0 = secs7(pc), id = pc.jid7 = (pc.jid7 === undefined ? 1 : pc.jid7 + 2), c, keep, first, out = [], o, bad = false;
    if (!sb || sb.k !== 'sb') { if (b.FilePath !== undefined) return [{ _host: '(The practice PC’s Start-Job takes a script block. `Start-Job { & \'C:\\full\\path.ps1\' }` runs a script.)' }]; ctx.stop(el, 'Cannot bind parameter \'ScriptBlock\'. Cannot convert the "' + cell(sb) + '" value of type "' + typeName(sb) + '" to type "System.Management.Automation.ScriptBlock".', 'InvalidArgument: (:) [Start-Job], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('Start-Job')); }
    keep = [pc.cwd, pc.more6, pc.err, pc.held]; first = sb.body[0]; c = new Ctx(pc, new Scope(), sb.full || ctx.src, null); c.using = ctx.scope; c.in6 = true;
    pc.cwd = ['C:', 'Users', pc.who(), 'Documents']; if (!pc.node(pc.cwd)) pc.cwd = keep[0]; pc.more6 = null; pc.held = 1; pc.shells.push({ sh: 'ps', cwd: pc.cwd.slice(), scope: c.scope });
    try { out = call5({ args: flat(b.ArgumentList).map(function (v) { return { v: { k: 'val', v: v } }; }), at: 0, end: 1 }, ctx, c, sb.body, first && first.k === 'param' ? first.params : null, 'job'); }
    catch (e) { if (e instanceof Exit6) out = e.out; else if (e instanceof Wait6) { out = e.out; bad = 'Blocked'; } else if (e instanceof PsErr) { out = (e.out || []).concat([{ _host: e.text + '\n', err6: true }]); keep6(pc, e.text); bad = 'Failed'; } else throw e; }
    finally { pc.shells.pop(); pc.cwd = keep[0]; pc.more6 = keep[1]; pc.err = keep[2]; pc.held = keep[3]; }
    if (c.errs.length) ctx.errs = ctx.errs.filter(function (x) { return c.errs.indexOf(x) < 0; });
    o = obj(JOB_T, {}); o.end7 = t0 + 1.1 + (secs7(pc) - t0); pc.clock7 = t0 + 0.3; o.out7 = out.map(function (x) { return x && x.err6 ? { _host: remText(x._host.replace(/\n$/, ''), 'localhost') + '\n', err6: true } : copy7(x); }); o.left7 = o.out7.length > 0;
    o.p.Id = id; o.p.Name = b.Name === undefined ? 'Job' + id : cell(b.Name); o.p.PSJobTypeName = 'BackgroundJob';
    Object.defineProperty(o.p, 'State', { enumerable: true, get: function () { return o.gone7 || (secs7(pc) < o.end7 ? 'Running' : bad || 'Completed'); } });
    Object.defineProperty(o.p, 'HasMoreData', { enumerable: true, get: function () { return o.left7 || secs7(pc) < o.end7; } });
    o.p.Location = 'localhost'; o.p.Command = String(sb.src || '').replace(/^\{|\}$/g, ''); o.str = JOB_T; jobs7(pc).push(o); return [o];
  });
  /* The jobs a command names: as objects, by number or by name, or down the pipe. */
  function which7(el, ctx, b, input, all) {
    var pc = ctx.pc, js = jobs7(pc), given = b.Job !== undefined ? flat(b.Job) : b.Id === undefined && b.Name === undefined ? input : null, bad = function (what, how, k) { ctx.error(el, 'The command cannot find the job because the job ' + how + ' ' + what + ' was not found. Verify the value of the ' + k + ' parameter, and then try the command again.', 'ObjectNotFound: (' + what + ':' + (k === 'Id' ? 'Int32' : 'String') + ') [' + el.who + '], PSArgumentException', 'JobWithSpecified' + k + 'NotFound,' + CLASS(el.who)); };
    if (given && given.length) return given.reduce(function (l, j) { if (isObj(j) && j._t === JOB_T) return l.concat([j]); var h = js.filter(function (x) { return String(x.p.Id) === cell(j); }); if (!h.length) bad(cell(j), 'identifier', 'Id'); return l.concat(h); }, []);
    if (b.Id !== undefined) return names(b.Id).reduce(function (l, n) { var h = js.filter(function (x) { return String(x.p.Id) === n; }); if (!h.length) bad(n, 'identifier', 'Id'); return l.concat(h); }, []);
    if (b.Name !== undefined) return names(b.Name).reduce(function (l, n) { var h = js.filter(function (x) { return wildRe(n).test(x.p.Name); }); if (!h.length && !/[*?]/.test(n)) bad(n, 'name', 'Name'); return l.concat(h); }, []);
    return all ? js.slice() : [];
  }
  def7('Get-Job', 'c', { pos: ['Id'], named: ['Name', 'State'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); return which7(el, ctx, b, [], true).filter(function (j) { return b.State === undefined || low(j.p.State) === low(cell(b.State)); }); });
  def7('Wait-Job', 'c', { pos: ['Job'], named: ['Id', 'Name', 'Timeout'], sw: ['Any', 'Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, js = which7(el, ctx, b, input), ends = js.filter(function (j) { return !j.gone7; }).map(function (j) { return j.end7; }), till; if (!js.length) return [];
    till = Math.max(secs7(pc), ends.length ? Math[b.Any ? 'min' : 'max'].apply(null, ends) : 0); if (b.Timeout !== undefined) till = Math.min(till, secs7(pc) + num(b.Timeout)); pc.clock7 = till;
    js = js.filter(function (j) { return j.gone7 || j.end7 <= till; }); return b.Any ? js.slice(0, 1) : js;
  });
  def7('Receive-Job', 'c', { pos: ['Job'], named: ['Id', 'Name', 'ComputerName', 'Location'], sw: ['Keep', 'Wait', 'AutoRemoveJob', 'NoRecurse', 'WriteEvents', 'WriteJobInResults'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, js = which7(el, ctx, b, input), out = []; if (b.Wait) js.forEach(function (j) { pc.clock7 = Math.max(secs7(pc), j.end7); });
    js.forEach(function (j) { if (secs7(pc) < j.end7 || !j.left7) return; out = out.concat(j.out7); j.out7.forEach(function (x) { if (x && x.err6) { ctx.errs.push(x._host); pc.err = x._host; } }); if (!b.Keep) j.left7 = false; if (b.AutoRemoveJob && b.Wait) pc.jobs7 = jobs7(pc).filter(function (x) { return x !== j; }); }); return out;
  });
  def7('Stop-Job', 'c', { pos: ['Job'], named: ['Id', 'Name'], sw: ['PassThru'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx); which7(el, ctx, b, input).forEach(function (j) { if (j.p.State === 'Running') { j.gone7 = 'Stopped'; j.left7 = false; j.end7 = secs7(ctx.pc); } }); return []; });
  def7('Remove-Job', 'c', { pos: ['Job'], named: ['Id', 'Name', 'State'], sw: ['Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; which7(el, ctx, b, input).forEach(function (j) {
      if (j.p.State === 'Running' && !b.Force) { ctx.error(el, 'The command cannot remove the job with the job ID ' + j.p.Id + ' because the job is not finished. To remove the job, first stop the job, or use the Force parameter.', 'InvalidOperation: (System.Managemen...n.PSRemotingJob:PSRemotingJob) [Remove-Job], ArgumentException', 'JobObjectNotFinishedCannotBeRemoved,Microsoft.PowerShell.Commands.RemoveJobCommand'); return; }
      pc.jobs7 = jobs7(pc).filter(function (x) { return x !== j; }); }); return [];
  });
  ALIAS.sajb = 'Start-Job'; ALIAS.gjb = 'Get-Job'; ALIAS.rcjb = 'Receive-Job'; ALIAS.wjb = 'Wait-Job'; ALIAS.rjb = 'Remove-Job'; ALIAS.spjb = 'Stop-Job'; ALIAS.nsn = 'New-PSSession'; ALIAS.gsn = 'Get-PSSession'; ALIAS.rsn = 'Remove-PSSession'; 

  /* ── sign-ins and secrets ── a password is kept as a SecureString, and saved so that only the same person on the same PC can read it */
  var CRED_T = 'System.Management.Automation.PSCredential', VAULT7 = {}; TYPES[CRED_T] = { table: [['UserName', null, '', 'UserName'], ['Password', null, 'R', 'Password']], list: ['UserName', 'Password'] };
  function secure7(t) { var o = obj('System.Security.SecureString', { Length: t.length }); o.str = 'System.Security.SecureString'; o.secret = t; return o; }
  function cred7(user, secret) { var o = obj(CRED_T, { UserName: user, Password: secret }); o.str = CRED_T; o.cred7 = true; return o; }
  /* What Windows makes of a secret for one person on one PC: a long number, the same each time here, so that answers can be compared. */
  function lock7(secret, who) { var h = 2166136261, out = '01000000d08c9ddf0115d1118c7a00c04fc297eb01000000', k, t = secret + '|' + who; for (k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619) >>> 0; for (k = 0; k < 24; k++) { h = Math.imul(h ^ (h >>> 13) ^ k, 1274126177) >>> 0; out += ('0000000' + h.toString(16)).slice(-8); } VAULT7[out] = { s: secret, w: who }; return out; }
  function unlock7(ctx, el, hex) {
    var v = VAULT7[low(String(hex).trim())]; if (!v) ctx.stop(el, 'Input string was not in a correct format.', 'InvalidArgument: (:) [' + el.who + '], FormatException', 'ImportSecureString_InvalidArgument,' + CLASS(el.who));
    if (v.w !== me7(ctx.pc)) ctx.stop(el, 'Key not valid for use in specified state.\n', el.who === 'Import-Clixml' ? 'NotSpecified: (:) [Import-Clixml], CryptographicException' : 'InvalidArgument: (:) [' + el.who + '], CryptographicException', el.who === 'Import-Clixml' ? 'System.Security.Cryptography.CryptographicException,Microsoft.PowerShell.Commands.ImportClixmlCommand' : 'ImportSecureString_InvalidArgument_CryptographicError,' + CLASS(el.who));
    return v.s;
  }
  function me7(pc) { return HOST + '\\' + pc.who(); }
  /* A question whose answer is shown as stars, or not at all. */
  function secret7(ctx, q) { var a; try { a = answer6(ctx, q); } catch (e) { if (e instanceof Wait6) e.hide = true; throw e; } ctx.items.push({ _host: q + a.replace(/./g, '*') }); return a; }
  def7('Read-Host', 'u', { pos: ['Prompt'], sw: ['AsSecureString'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), q = b.Prompt === undefined ? '' : flat(b.Prompt).map(cell).join(' ') + ': ', a; if (b.AsSecureString) return [secure7(secret7(ctx, q))];
    a = answer6(ctx, q); ctx.items.push({ _host: q + a }); return [a];
  });
  def7('Get-Credential', 's', { pos: ['Credential'], named: ['UserName', 'Message'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), u = b.Credential !== undefined ? b.Credential : b.UserName, q = 'User name: '; if (isObj(u) && u.cred7) return [u];
    ctx.items.push({ _host: '(On a real PC a box opens here, headed “Windows PowerShell credential request”.' + (b.Message === undefined ? '' : ' It says “' + cell(b.Message) + '”.') + (u === undefined ? '' : ' The user name, ' + cell(u) + ', is filled in.') + ')' });
    if (u === undefined) { u = answer6(ctx, q); ctx.items.push({ _host: q + u }); } return [cred7(cell(u), secure7(secret7(ctx, 'Password: ')))];
  });
  def7('ConvertTo-SecureString', 's', { pos: ['String'], named: ['Key'], sw: ['AsPlainText', 'Force'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), t = b.String !== undefined ? b.String : input[0]; if (!b.AsPlainText) return [secure7(unlock7(ctx, el, cell(t)))];
    if (!b.Force) ctx.stop(el, 'The system cannot protect plain text input. To suppress this warning and convert the plain text to a SecureString, reissue the command specifying the Force parameter. For more information ,type: get-help ConvertTo-SecureString.', 'InvalidArgument: (:) [ConvertTo-SecureString], ArgumentException', 'ImportSecureString_ForceRequired,' + CLASS('ConvertTo-SecureString'));
    return [secure7(cell(t))];
  });
  def7('ConvertFrom-SecureString', 's', { pos: ['SecureString'], named: ['Key'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), s = b.SecureString !== undefined ? b.SecureString : input[0]; if (!isObj(s) || s.secret === undefined) ctx.stop(el, 'Cannot bind parameter \'SecureString\'. Cannot convert the "' + cell(s) + '" value of type "' + typeName(s) + '" to type "System.Security.SecureString".', 'InvalidArgument: (:) [ConvertFrom-SecureString], ParameterBindingException', 'CannotConvertArgumentNoMessage,' + CLASS('ConvertFrom-SecureString')); return [lock7(s.secret, me7(ctx.pc))]; });
  var XML7 = '<Objs Version="1.1.0.1" xmlns="http://schemas.microsoft.com/powershell/2004/04">\n';
  function credXml7(user, hex) { return XML7 + '  <Obj RefId="0">\n    <TN RefId="0">\n      <T>System.Management.Automation.PSCredential</T>\n      <T>System.Object</T>\n    </TN>\n    <ToString>System.Management.Automation.PSCredential</ToString>\n    <Props>\n      <S N="UserName">' + user + '</S>\n      <SS N="Password">' + hex + '</SS>\n    </Props>\n  </Obj>\n</Objs>\n'; }
  def7('Export-Clixml', 'u', { pos: ['Path'], named: ['InputObject', 'LiteralPath', 'Depth', 'Encoding'], sw: ['Force', 'NoClobber'] }, function (el, ctx, input, piped) {
    var b = bind(el, this.spec, ctx), o = b.InputObject !== undefined ? b.InputObject : input[0], p = cell(b.Path !== undefined ? b.Path : b.LiteralPath), hex;
    if (b.Path === undefined && b.LiteralPath === undefined) ctx.stop(el, 'Cannot process command because of one or more missing mandatory parameters: Path.', 'InvalidArgument: (:) [Export-Clixml], ParameterBindingException', 'MissingMandatoryParameter,' + CLASS('Export-Clixml'));
    if (!isObj(o) || !o.cred7 && o.secret === undefined) return [{ _host: '(The practice PC’s Export-Clixml saves a sign-in from Get-Credential, or a SecureString. On a real PC it saves any object.)' }];
    hex = lock7(o.cred7 ? o.p.Password.secret : o.secret, me7(ctx.pc)); save7(el, ctx, p, { value: (o.cred7 ? credXml7(o.p.UserName, hex) : XML7 + '  <SS>' + hex + '</SS>\n</Objs>\n').replace(/\n$/, '') }); return [];
  });
  def7('Import-Clixml', 'u', { pos: ['Path'], named: ['LiteralPath'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; return names(b.Path !== undefined ? b.Path : b.LiteralPath).map(function (p) {
      var at = pc.psParts(p), f = at && pc.node(at), u, h; if (!f || f.d) ctx.stop(el, 'Could not find file \'' + (at ? pc.here(at) : p) + '\'.', 'OpenError: (:) [Import-Clixml], FileNotFoundException', 'FileOpenFailure,Microsoft.PowerShell.Commands.ImportClixmlCommand');
      h = /<SS(?: N="Password")?>([0-9a-f]+)<\/SS>/.exec(f.text || ''); u = /<S N="UserName">([^<]*)<\/S>/.exec(f.text || '');
      if (!h) ctx.stop(el, 'Data at the root level is invalid. Line 1, position 1.', 'NotSpecified: (:) [Import-Clixml], XmlException', 'System.Xml.XmlException,Microsoft.PowerShell.Commands.ImportClixmlCommand');
      return u ? cred7(u[1], secure7(unlock7(ctx, el, h[1]))) : secure7(unlock7(ctx, el, h[1]));
    });
  });
  /* A command run on other PCs as somebody else: `-Credential`, with a sign-in. The office's administrator is ITAdmin. */
  var ADMIN7 = 'Quiet-Harbour-27';
  function as7(ctx, el, spec, fn) {
    var pc = ctx.pc, a = null, was = pc.admin, k; el.args.forEach(function (x, i) { if (x.p !== undefined && /^cred/i.test(x.p)) a = x.colon ? x.v : el.args[i + 1] && el.args[i + 1].v; }); if (!a) return fn();
    a = ev(a, ctx); if (Array.isArray(a) && a.length === 1) a = a[0]; if (!isObj(a) || !a.cred7) return fn(); k = low(a.p.UserName).replace(/^(office|office\.example)\\/, '');
    pc.admin = k === 'itadmin' && a.p.Password.secret === ADMIN7; pc.bad7 = !pc.admin; try { return fn(); } finally { pc.admin = was; pc.bad7 = false; }
  }

  /* ── when nobody's watching ── what was shown, kept in a file; what a script insists on; and text run as if it had been typed */
  function stamp7(pc) { var d = now7(pc)._d; return d.slice(6, 10) + d.slice(3, 5) + d.slice(0, 2) + d.slice(11, 13) + d.slice(14, 16) + d.slice(17, 19); }
  var STARS7 = '**********************\n';
  function endTran7(pc, body) {
    var t = pc.tran7, v = '5.1.26100.' + VER.split('.')[3]; pc.tran7 = null;
    pc.writeFile(t.path, STARS7 + 'Windows PowerShell transcript start\nStart time: ' + t.from + '\nUsername: ' + t.who + '\nRunAs User: ' + t.who + '\nConfiguration Name: \nMachine: ' + HOST + ' (Microsoft Windows NT 10.0.26100.0)\nHost Application: C:\\WINDOWS\\System32\\WindowsPowerShell\\v1.0\\powershell.exe\nProcess ID: 6120\nPSVersion: ' + v + '\nPSEdition: Desktop\nPSCompatibleVersions: 1.0, 2.0, 3.0, 4.0, 5.0, ' + v + '\nBuildVersion: 10.0.26100.' + VER.split('.')[3] + '\nCLRVersion: 4.0.30319.42000\nWSManStackVersion: 3.0\nPSRemotingProtocolVersion: 2.3\nSerializationVersion: 1.1.0.1\n' +
      STARS7 + 'Transcript started, output file is ' + t.path + '\n' + t.buf.concat(body ? [body] : []).filter(function (x) { return x.trim(); }).map(function (x) { return x.replace(/\n+$/, '') + '\n'; }).join('') + STARS7 + 'Windows PowerShell transcript end\nEnd time: ' + stamp7(pc) + '\n' + STARS7, t.add);
  }
  function said7(items, at) { var l = items.slice(at); return l.length ? outDefault(l) : ''; }
  def7('Start-Transcript', 'h', { pos: ['Path'], named: ['LiteralPath', 'OutputDirectory'], sw: ['Append', 'Force', 'NoClobber', 'IncludeInvocationHeader'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, p = b.Path !== undefined ? b.Path : b.LiteralPath, st = stamp7(pc), parts, dir, full;
    if (p === undefined) p = (b.OutputDirectory !== undefined ? cell(b.OutputDirectory).replace(/\\$/, '') : 'C:\\Users\\' + pc.who() + '\\Documents') + '\\PowerShell_transcript.' + HOST + '.k3Vt8QpZ.' + st + '.txt';
    parts = pc.psParts(cell(p)); dir = parts && pc.node(parts.slice(0, -1)); full = parts ? pc.here(parts) : cell(p);
    if (!dir || !dir.d) ctx.stop(el, 'Transcription cannot be started due to the error: Could not find a part of the path \'' + full + '\'.', 'InvalidOperation: (:) [Start-Transcript], InvalidOperationException', 'CannotStartTranscription,Microsoft.PowerShell.Commands.StartTranscriptCommand');
    if (pc.guarded(parts) || pc.locked(parts)) ctx.stop(el, 'Transcription cannot be started due to the error: Access to the path \'' + full + '\' is denied.', 'InvalidOperation: (:) [Start-Transcript], InvalidOperationException', 'CannotStartTranscription,Microsoft.PowerShell.Commands.StartTranscriptCommand');
    if (pc.tran7) endTran7(pc, said7(pc.tran7.items, pc.tran7.at)); pc.tran7 = { path: full, add: !!b.Append, from: st, who: me7(pc), items: ctx.items, at: ctx.items.length + 1, buf: [] }; return ['Transcript started, output file is ' + full];
  });
  def7('Stop-Transcript', 'h', { pos: [] }, function (el, ctx) {
    var pc = ctx.pc, t = pc.tran7; if (!t) ctx.stop(el, 'An error occurred stopping transcription: The host is not currently transcribing.', 'InvalidOperation: (:) [Stop-Transcript], PSInvalidOperationException', 'InvalidOperation,Microsoft.PowerShell.Commands.StopTranscriptCommand');
    endTran7(pc, t.items === ctx.items ? said7(t.items, t.at) : ''); return ['Transcript stopped, output file is ' + t.path];
  });
  /* A transcript that runs from one line to the next, and one that's still going when PowerShell closes. */
  var lineWas7 = PC.prototype.psLine; PC.prototype.psLine = function (text) {
    var t = this.tran7, p = this.prompt(), out = lineWas7.call(this, text), n = this.tran7; if (!n) return out;
    if (n === t) n.buf.push(p + text + '\n' + (out || '')); else { n.buf.push(said7(n.items, n.at)); n.items = null; } return out;
  };
  var childWas7 = PC.prototype.child6; PC.prototype.child6 = function (words, cwd) {
    var t = this.tran7, r, at; this.tran7 = null; r = childWas7.call(this, words, cwd);
    if (this.tran7 && !r.wait) { at = -1; r.out.forEach(function (x, i) { if (typeof x === 'string' && /^Transcript started, output file is/.test(x)) at = i; }); endTran7(this, this.tran7.buf.length ? '' : at >= 0 ? said7(r.out, at + 1) : said7(this.tran7.items, this.tran7.at)); } this.tran7 = t; return r;
  };
  /* #Requires: what a script needs before any of it runs, wherever in the file it's written. */
  var scriptWas7 = PC.prototype.script; PC.prototype.script = function (el, ctx, raw) {
    var pc = this, parts = pc.lang6 && /[\\\/]/.test(raw) && pc.psParts(raw.replace(/^\.\//, '.\\')), f = parts && pc.node(parts), re = /^[ \t]*#requires[ \t]+(.*)$/gim, m, n, v, gone, no = function (msg, cat, fq) { throw new PsErr(psErrText(ctx, el.at, el.end, raw, 'The script \'' + f.n + '\' cannot be run because ' + msg, cat + ': (' + f.n + ':String) [], ScriptRequiresException', fq)); };
    while (f && f.text && (m = re.exec(f.text))) {
      if (/-runasadministrator\b/i.test(m[1]) && !pc.admin) no('it contains a "#requires" statement for running as Administrator. The current Windows PowerShell session is not running as Administrator. Start Windows PowerShell by  using the Run as Administrator option, and then try running the script again.', 'PermissionDenied', 'ScriptRequiresElevation');
      if ((n = /-version\s+(\d+)(?:\.(\d+))?/i.exec(m[1])) && (+n[1] > 5 || +n[1] === 5 && +(n[2] || 0) > 1)) { v = '5.1.26100.' + VER.split('.')[3]; no('it contained a "#requires" statement for Windows PowerShell ' + n[1] + '.' + (n[2] || 0) + '. The version of Windows PowerShell that is required by the script does not match the currently running version of Windows PowerShell ' + v + '.', 'ResourceUnavailable', 'ScriptRequiresUnmatchedPSVersion'); }
      if ((n = /-modules?\s+([\w.\-]+(?:\s*,\s*[\w.\-]+)*)/i.exec(m[1]))) { gone = n[1].split(/\s*,\s*/).filter(function (x) { return !findMod6(pc, x) && !keys(CMDLETS).some(function (c) { return CMDLETS[c].mod && low((MODS[CMDLETS[c].mod] || [])[1] || '') === low(x); }); }); if (gone.length) no('the following modules that are specified by the "#requires" statements of the script are missing: ' + gone.join(', ') + '.', 'ResourceUnavailable', 'ScriptRequiresMissingModules'); }
    }
    return scriptWas7.call(pc, el, ctx, raw);
  };
  def7('Invoke-Expression', 'u', { pos: ['Command'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), t = b.Command !== undefined ? cell(b.Command) : input.map(cell).join('\n'), c = new Ctx(ctx.pc, ctx.scope, t, ctx.cur), st; c.in6 = ctx.in6; c.items = []; c.errs = ctx.errs;
    try { st = psParse(t); } catch (e) { if (e instanceof PsSyntax) throw new PsErr(parseErrText(c, e)); throw e; } runStmtsInto7(st, c, ctx); return [];
  });
  function runStmtsInto7(st, c, ctx) { c.items = ctx.items; st.forEach(function (s) { runStmt(s, c); }); }
  ALIAS.iex = 'Invoke-Expression'; ALIAS.sajb = 'Start-Job';

  /* ── a web page ── a table of objects as HTML, a line at a time */
  function html7(t) { return cell(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  def7('ConvertTo-Html', 'u', { pos: ['Property', 'Head', 'Title', 'Body'], named: ['InputObject', 'As', 'CssUri', 'PostContent', 'PreContent'], sw: ['Fragment'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), l = b.InputObject !== undefined ? flat(b.InputObject) : input, ps = b.Property === undefined ? l[0] && isObj(l[0]) ? keys(l[0].p) : ['*'] : names(b.Property), more = function (v) { return v === undefined ? [] : flat(v).map(cell); }, out = [], val = function (o, p) { return p === '*' ? html7(o) : html7(prop(o, p)); };
    if (!b.Fragment) { out = ['<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN"  "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">', '<html xmlns="http://www.w3.org/1999/xhtml">', '<head>'].concat(b.Head !== undefined ? more(b.Head) : ['<title>' + (b.Title === undefined ? 'HTML TABLE' : html7(b.Title)) + '</title>'], b.CssUri !== undefined ? ['<link rel="stylesheet" type="text/css" href="' + cell(b.CssUri) + '" />'] : [], ['</head><body>'], more(b.Body)); }
    out = out.concat(more(b.PreContent)); ps = ps.map(function (p) { return l[0] ? propName(l[0], p) : p; });
    if (!l.length) out.push('<table>', '</table>');
    else if (/^list$/i.test(cell(b.As === undefined ? '' : b.As))) { out.push('<table>'); l.forEach(function (o, i) { if (i) out.push('<tr><td><hr></td></tr>'); ps.forEach(function (p) { out.push('<tr><td>' + p + ':</td><td>' + val(o, p) + '</td></tr>'); }); }); out.push('</table>'); }
    else { out.push('<table>', '<colgroup>' + ps.map(function () { return '<col/>'; }).join('') + '</colgroup>', '<tr>' + ps.map(function (p) { return '<th>' + p + '</th>'; }).join('') + '</tr>'); l.forEach(function (o) { out.push('<tr>' + ps.map(function (p) { return '<td>' + val(o, p) + '</td>'; }).join('') + '</tr>'); }); out.push('</table>'); }
    return out.concat(more(b.PostContent), b.Fragment ? [] : ['</body></html>']);
  });
  more7('Get-Date', function (el, ctx, input, old) {
    var pc = ctx.pc, e; if (secs7(pc) < 1 || input.length || el.args.some(function (a) { return a.p !== undefined && /^d/i.test(a.p); }) || el.args[0] && el.args[0].p === undefined) return old();
    e = { k: el.k, name: el.name, who: el.who, at: el.at, end: el.end, ea: el.ea, args: el.args.concat([{ p: 'Date' }, { v: { k: 'val', v: now7(pc) } }]) }; return old(e);
  });

  /* ── what a lesson can start from ──
     @var $name = value (ready in the window); @web busy 2 (the sites answer 503 twice), @web down, @web slow 30 (seconds); @cred FILE | user | password [| PC\person who saved it];
     @reg KEY | name | value; @disk E: | kind | name | size | free; @up dd/mm/yyyy hh:mm:ss (when Windows started) */
  var dir6Was7 = PC.prototype.dir6; PC.prototype.dir6 = function (line) {
    var m, p, k; if (dir6Was7.call(this, line)) { if (line === '@lang') this.keys7(); return true; }
    if ((m = /^@var\s+(\$.+)$/.exec(line))) { this.vars7.push(m[1]); return true; }
    if ((m = /^@web\s+(busy|down|slow)(?:\s+(\d+))?$/.exec(line))) { world7(this)[m[1]] = m[1] === 'down' ? true : +m[2]; return true; }
    if ((m = /^@cred\s+([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*(?:\|\s*(\S+)\s*)?$/.exec(line))) { p = this.parts(m[1]); this.node(p.slice(0, -1)).k[low(p[p.length - 1])] = F(p[p.length - 1], 0, { t: '07/12/2026  14:30', text: credXml7(m[2], lock7(m[3], m[4] || 'OFFICE-PC14\\Sam')) }); return true; }
    if ((m = /^@reg\s+([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*(.*?)\s*$/.exec(line))) { k = this.psReg(m[1]); p = this.reg; (k.store === 'm' ? ['m'] : ['Sam', 'ITAdmin']).forEach(function (u) { var at = u + '|' + low(k.n); p[at] = p[at] || { n: k.n, v: [] }; p[at].v = p[at].v.filter(function (v) { return low(v.n) !== low(m[2]); }).concat([{ n: m[2], t: /^\d+$/.test(m[3]) ? 'REG_DWORD' : 'REG_SZ', d: /^\d+$/.test(m[3]) ? +m[3] : m[3] }]); }); return true; }
    if ((m = /^@disk\s+(\w:)\s*\|\s*(\d)\s*\|\s*([^|]*?)\s*\|\s*(\d+)\s*\|\s*(\d+)$/.exec(line))) { (this.drives7 = this.drives7 || []).push([m[1], +m[2], m[3] || null, +m[4], +m[5]]); this.maps[m[1].charAt(0).toUpperCase()] = { root: m[1], how: 'stick' }; return true; }
    if ((m = /^@up\s+(\d\d\/\d\d\/\d{4} \d\d:\d\d:\d\d)$/.exec(line))) { this.up7 = m[1]; return true; } return false;
  };
  var fleetWas7 = PC.prototype.mkFleet; PC.prototype.mkFleet = function () { fleetWas7.call(this); if (!this.lang6) return; var f = this.fleet; keys(f).forEach(function (n) { f[n].lang6 = true; f[n].keys7(); }); f['OFFICE-PC15'].up7 = '28/10/2026 08:52:10'; f['RECEPTION-PC'].up7 = '07/12/2026 07:58:41'; };

  /* @var $name = value: a variable that's ready in the window when the learner starts. */
  var prepWas7 = PC.prototype.prepare; PC.prototype.prepare = function (setup) {
    this.vars7 = []; prepWas7.call(this, setup); if (!this.vars7.length) return; var t = this;
    this.vars7.forEach(function (l) { t.err = null; t.exec(l); if (t.err && !t.setupErr) t.setupErr = t.err + ' (setup line: @var ' + l + ')'; });
    this.err = null; this.keys = []; this.pending = null; this.start = shape(this);
  };
  /* A drive that isn't there: every command that takes a path says so first. A memory stick from @disk is a drive of its own. */
  var rootWas7 = PC.prototype.root; PC.prototype.root = function (parts) { var r = parts && parts[0], s; if (this.lang6 && this.drives7 && /^[A-Z]:$/.test(r)) { s = this.drives7.filter(function (d) { return d[0].toUpperCase() === r; })[0]; if (s) return (s.root7 = s.root7 || D(r)); } return rootWas7.call(this, parts); };
  var pathy7 = /^(path|literalpath|destination|filepath|outfile)$/i, lost7 = function (el, ctx, spec) {
    var out = null, at = 0, frame = ctx.pc.shells[ctx.pc.shells.length - 1], pos = spec.pos || [], sw = (spec.sw || []).map(low), see = function (v) { flat(v).forEach(function (x) { var m = typeof x === 'string' && /^([A-Za-z]):/.exec(x), L = m && m[1].toUpperCase(); if (m && !out && !ctx.pc.root([L + ':']) && !(frame.drives && frame.drives[low(L)])) out = m[1]; }); };
    el.args.forEach(function (a, i) {
      var before = el.args[i - 1], full;
      if (a.p !== undefined) { full = pos.concat(spec.named || []).filter(function (n) { return low(n).indexOf(low(a.p)) === 0; }); if (full.length && pathy7.test(full[0]) && (a.colon ? a.v : el.args[i + 1] && el.args[i + 1].p === undefined)) see(ev(a.colon ? a.v : el.args[i + 1].v, ctx)); return; }
      if (before && before.p !== undefined && !before.colon && !sw.some(function (n) { return n.indexOf(low(before.p)) === 0; })) return;      // that one's the value of a setting
      while (pos[at] && el.args.some(function (o) { return o.p !== undefined && low(pos[at]).indexOf(low(o.p)) === 0; })) at++;
      if (pathy7.test(pos[at] || '') && a.v && a.v.k !== 'sb') see(ev(a.v, ctx)); at++;
    });
    return out;
  };
  ['Get-Item', 'Get-ChildItem', 'Set-Location', 'Get-Content', 'Set-Content', 'Add-Content', 'Clear-Content', 'Copy-Item', 'Move-Item', 'Remove-Item', 'Rename-Item', 'New-Item', 'Invoke-Item', 'Out-File', 'Export-Csv', 'Import-Csv', 'Export-Clixml', 'Import-Clixml'].forEach(function (n) {
    if (!CMDLETS[low(n)]) return;
    more7(n, function (el, ctx, input, old) {
      var e = once7(el, ctx), d = lost7(e, ctx, this.spec); if (!d) return old(e);
      ctx.error(el, 'Cannot find drive. A drive with the name \'' + d + '\' does not exist.', 'ObjectNotFound: (' + d + ':String) [' + n + '], DriveNotFoundException', 'DriveNotFound,' + CLASS(n)); return [];
    });
  });
  /* A hidden check can change the conditions first: '@web down', a new line, then the command. */
  var twin9 = function (o) { var r; if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(twin9); r = Object.create(Object.getPrototypeOf(o)); keys(o).forEach(function (k) { r[k] = twin9(o[k]); }); return r; };
  var probeWas7 = PC.prototype.probe; PC.prototype.probe = function (cmd) {
    var ls = String(cmd).split('\n'), was, w, out; if (!this.lang6 || !/^@/.test(ls[0])) return probeWas7.call(this, cmd);
    was = [this.c, twin9(this.shares)]; this.c = twin9(this.c); w = this.web7 && [this.web7.down, this.web7.busy, this.web7.slow];      // and puts them back afterwards, so that each check starts from the learner's own PC
    while (/^@/.test(ls[0]) && this.dir6(ls[0])) ls.shift();
    out = probeWas7.call(this, ls.join('\n')); this.c = was[0]; this.shares = was[1];
    if (this.web7) { this.web7.down = w ? w[0] : false; this.web7.busy = w ? w[1] : 0; this.web7.slow = w ? w[2] : 0; }
    return out;
  };
  /* A web page is judged by its title and what's in its tables. */
  function page7(t) { var out = [], m, re = /<(title|t[hd])>([\s\S]*?)<\/\1>/gi; while ((m = re.exec(t))) out.push(low(m[1]) + ' ' + m[2]); return out.join('\n'); }
  /* ── where it's all ended up ── what the town and the board were sent, and what was left running */
  var shapeWas7 = shape; shape = function (sim) {
    var o = shapeWas7(sim), w = sim.web7; if (!sim.lang6) return o;
    o.web7 = { town: w ? w.reports.map(function (r) { return { place: r.place, problem: r.problem }; }) : [], board: w ? w.board.slice(2).map(function (m) { return m.text; }) : [] }; o.jobs7 = jobs7(sim).length; o.sess7 = sess7(sim).length; o.tran7 = !!sim.tran7;
    keys(o.files).forEach(function (p) {
      var t = o.files[p].text, m; if (!t) return; if (/\.html?$/i.test(p)) o.files[p] = { n: o.files[p].n, size: 0, text: page7(t) }; else if (t.indexOf(STARS7 + 'Windows PowerShell transcript start') === 0) o.files[p] = { n: o.files[p].n, size: 0, text: 'transcript x' + t.split('Windows PowerShell transcript start').length, tran7: true };
      else if ((m = /<S N="UserName">([^<]*)<\/S>\s*<SS N="Password">([0-9a-f]+)</.exec(t))) o.files[p] = { n: o.files[p].n, size: 0, text: 'sign-in ' + m[1] + ' ' + m[2], cred7: [m[1], m[2]] };
    }); return o;
  };
  var differWas7 = differ; differ = function (got, want, start, where) {
    var k, i, g, w, m, q = function (t) { return '“' + t + '”'; };
    if (want.web7 && got.web7) {
      g = got.web7.town; w = want.web7.town;
      for (i = 0; i < w.length; i++) { if (!g[i]) return 'No report has reached the town yet. It’s sent with `-Method Post`, as JSON, to `/reports`.'; if (g[i].place !== w[i].place) return 'The report’s place is ' + q(g[i].place) + ', and it should be ' + q(w[i].place) + '.'; if (g[i].problem !== w[i].problem) return 'The report’s problem is ' + q(g[i].problem) + ', and it should be ' + q(w[i].problem) + '.'; }
      if (g.length > w.length) return w.length ? 'The town was sent ' + g.length + ' reports, and it should have had ' + w.length + '.' : 'A report was sent to the town, and this step didn’t ask for one.';
      g = got.web7.board; w = want.web7.board;
      for (i = 0; i < w.length; i++) { if (g[i] === undefined) return 'The message hasn’t reached the board yet.'; if (g[i] !== w[i]) return 'The board was sent ' + q(g[i]) + ', and it should say ' + q(w[i]) + '.'; }
      if (g.length > w.length) return w.length ? 'The board was sent ' + g.length + ' messages, and it should have had ' + w.length + '.' : 'A message was sent to the board, and this step didn’t ask for one.';
    }
    for (k in want.files) { g = got.files[k]; w = want.files[k]; if (!g) continue;
      if (w.cred7 && g.cred7 && !same(g.cred7, w.cred7)) return g.cred7[0] !== w.cred7[0] ? g.n + ' has the user name ' + q(g.cred7[0]) + ', and it should be ' + q(w.cred7[0]) + '.' : 'The password in ' + g.n + ' isn’t the one asked for.';
      if (w.cred7 && !g.cred7) return g.n + ' should hold a sign-in: `Get-Credential`, down the pipe to `Export-Clixml`.'; if (w.tran7 && !g.tran7) return g.n + ' should be a transcript: `Start-Transcript` with its path, and `Stop-Transcript` at the end.';
    }
    m = differWas7(got, want, start, where); if (m || !want.web7 || !got.web7) return m;
    if (got.tran7 && !want.tran7) return 'The transcript’s still running. `Stop-Transcript` ends it, and it’s safest in `finally`.';
    if (got.jobs7 > want.jobs7) return 'There’s still a job here that’s been finished with. `Remove-Job` clears it away.'; if (got.jobs7 < want.jobs7) return 'There should be a job here at the end. `Start-Job` starts one, and `Remove-Job` wasn’t asked for.';
    if (got.sess7 > want.sess7) return 'There’s still a session open. `Remove-PSSession` closes it.'; if (got.sess7 < want.sess7) return 'There should be a session open at the end: `New-PSSession` opens one.';
    return '';
  };

  /* ════════════ Trust it (the PowerShell course's Level 5) ════════════
     Classes and enums of your own, and lists that grow; tests with Pester; how long things take, from the work a script does; and
     what a script needs before it's shared: PSScriptAnalyzer's advice, a signature, and a repository in a shared folder. What Pester
     shows is what Pester 6.2.0 shows, and the errors about classes are PowerShell's own. */

  var NONE9 = []; Object.freeze(NONE9);
  /* What's after an = : one value as it is (a list stays the same list), or everything a pipeline gives. */
  function value9(els, ctx) { var v, e; if (els.length === 1 && els[0].k === 'expr' && !els.redirect) { e = els[0].e; ctx.empty9 = false; v = ev(e, ctx); ctx.empty9 = v === NONE9 || v === null && !nil9(e, ctx); return v === NONE9 ? null : v; } v = hold(ctx, function () { return runPipe(els, ctx); }); ctx.empty9 = !v.length; return one(v); }
  /* ── classes ── { k: 'class' } from the parser, put in the scope as class:name. An object made from one is an ordinary object, with
     its class in .cls9; a hidden property goes with the extra ones, which are there to be asked for and never shown. */
  var cls9 = function (t, ctx) { return ctx.scope.get('class:' + low(t)); };
  function define9(s, ctx) {
    var c = { name: s.name, scope: ctx.scope, src: s.whole || ctx.src, file: ctx.file, pc: ctx.pc }, k; if (s.def9 && s.def9.scope === ctx.scope) return;
    if (s.k === 'enum') { c.vals = s.vals; } else {
      for (k in s) if (k !== 'at' && k !== 'k') c[k] = s[k]; c.stat = {};
      if (s.base) { c.up = cls9(s.base, ctx) || null; if (!c.up && !/^(system\.)?(object|exception)$|\./i.test(s.base)) throw exprErr(ctx, 'Unable to find type [' + s.base + '].', 'ParserError: (:) [], ParseException', 'TypeNotFound'); }
      c.says = has9(c, 'tostring', 0) || null;
      ctx.scope.set('class:' + low(s.name), c); c.props.forEach(function (p) { if (p.static) c.stat[low(p.v)] = p.def ? conv9(p, ev(p.def, ctx), ctx) : blank9(p, ctx); });
    }
    Object.defineProperty(s, 'def9', { value: c, enumerable: false, configurable: true }); ctx.scope.set('class:' + low(s.name), c);
  }
  function has9(c, m, n) { for (; c; c = c.up) { var hit = (c.methods || []).filter(function (x) { return low(x.v) === m && (n === undefined || x.params.length === n); })[0]; if (hit) return hit; } return null; }
  function find9(c, name) { for (; c; c = c.up) { var hit = (c.props || []).filter(function (p) { return !p.static && low(p.v) === low(name); })[0]; if (hit) return hit; } return null; }
  function chain9(c) { var out = []; for (; c; c = c.up) out.unshift(c); return out; }
  /* What a property holds before anything's been put in it. */
  function blank9(p, ctx) { var c = p.t && !p.many && !p.gen && cls9(p.t, ctx), z; if (p.many || p.gen || !p.t) return null; if (c && c.vals) { z = c.vals.filter(function (v) { return v[1] === 0; })[0]; return enum9(c, z ? z[0] : '0', 0); } return /^(int|int32|int64|long|double|decimal|single|float|byte)$/.test(p.t) ? 0 : /^(bool|boolean|switch)$/.test(p.t) ? false : p.t === 'datetime' ? dt('01/01/0001 00:00:00') : p.t === 'timespan' ? span6(0) : null; }
  function enum9(c, name, n) { var v = en(name, n); v._en = c.name; return v; }
  /* A value, turned into the type a property or a parameter says, and checked against its rules. */
  function conv9(p, v, ctx) {
    if (p.gen) v = v === null || v && v.list9 ? v : list9(p.t, p.gen, flat(v), ctx); else if (p.t && !(v === null && !/^(int|int32|int64|long|double|decimal|bool|boolean|string|datetime)$/.test(p.t))) v = cast6(v, p.t, ctx, p.many);
    var no = function (msg) { var e = new PsErr(msg); e.raw9 = msg.replace(/^Cannot validate argument on parameter '\w+'\. /, ''); throw e; };
    if (p.set && !p.set.some(function (x) { return low(x) === low(cell(v)); })) no('The argument "' + cell(v) + '" does not belong to the set "' + p.set.join(',') + '" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.');
    rules6(p, v, ctx, function (why) { no(why); }); return v;
  }
  /* An error about a whole statement, and not only what's after its = */
  function whole9(ctx, msg, cat, fq) { var s = ctx.st || {}, e = new PsErr(psErrText(ctx, s.at || 0, s.end || ctx.src.length, '', msg, cat, fq)); e.raw9 = msg; return e; }
  function set9(o, p, v, ctx) {
    try { v = conv9(p, v, ctx); } catch (e) { if (!(e instanceof PsErr) || !e.raw9) throw e; throw whole9(ctx, 'Exception setting "' + p.v + '": "' + e.raw9 + '"', 'NotSpecified: (:) [], SetValueInvocationException', 'ExceptionWhenSetting'); }
    if (p.hidden) o.x[p.v] = v; else o.p[p.v] = v;
  }
  var SHOWN9 = { int: 'int', int32: 'int', int64: 'long', long: 'long', string: 'string', bool: 'bool', boolean: 'bool', double: 'double', datetime: 'datetime', timespan: 'timespan', hashtable: 'hashtable', void: 'void', decimal: 'decimal' };
  function tname9(p, ctx) { var c = p.t && cls9(p.t, ctx); return !p.t ? (p.ctorless ? 'void' : 'System.Object') : p.gen ? 'System.Collections.Generic.List[' + (SHOWN9[p.gen] || p.gen) + ']' : (c ? c.name : SHOWN9[p.t] || p.t) + (p.many ? '[]' : ''); }
  var full9 = function (p, ctx) { var c = cls9(p.t, ctx); return c ? c.name : SHORT6[p.t] || p.t; };
  /* Arguments for one of a class's functions, each turned into its parameter's type. */
  function fit9(m, vals, ctx, name) {
    return m.params.map(function (p, i) {
      try { return conv9(p, vals[i] === undefined ? null : vals[i], ctx); } catch (e) { if (!(e instanceof PsErr) || !e.raw9) throw e; throw exprErr(ctx, 'Cannot convert argument "' + p.v + '", with value: "' + cell(vals[i]) + '", for "' + name + '" to type "' + full9(p, ctx) + '": "' + e.raw9 + '"', 'NotSpecified: (:) [], MethodException', 'MethodArgumentConversionInvalidCastArgument'); }
    });
  }
  function pick9(list, vals, ctx, name) {
    var hit = list.filter(function (m) { return m.params.length === vals.length; }), j, e0;
    if (!hit.length) throw exprErr(ctx, 'Cannot find an overload for "' + name + '" and the argument count: "' + vals.length + '".', 'NotSpecified: (:) [], MethodException', 'MethodCountCouldNotFindBest');
    hit = hit.filter(function (m) { return m.params.every(function (p, i) { return !p.t || fits6(p, vals[i]); }); }).concat(hit);      // the one that fits as it is comes first
    for (j = 0; j < hit.length; j++) try { return [hit[j], fit9(hit[j], vals, ctx, name)]; } catch (e) { if (!(e instanceof PsErr)) throw e; e0 = e0 || e; } throw e0;
  }
  /* Runs one: it sees $this, what it was given, and nothing of whoever called it. What it says without `return` goes nowhere. */
  function run9(c, m, self, vals, ctx) {
    var k = new Ctx(ctx.pc, new Scope(c.scope), c.src, c.file), pc = ctx.pc, v; k.tries = 1; k.method9 = true; k.in6 = true; k.using = ctx.using; pc.work9 += 2e-5; pc.deep9 = (pc.deep9 || 0) + 1; pc.held = (pc.held || 0) + 1;
    if (self) k.scope.set('this', self); m.params.forEach(function (p, i) { k.scope.set(p.v, vals[i]); });
    if (pc.deep9 > 60) { pc.deep9--; pc.held--; throw tooDeep(ctx); }
    try { runBody(m.sb.body, k); } catch (e) { if (!(e instanceof Ret)) { if (e.out) e.out = e.out.filter(function (x) { return x && x._host !== undefined; }); throw e; } } finally { pc.held--; pc.deep9--; k.items.forEach(function (x) { if (x && x._host !== undefined) ctx.items.push(x); }); k.errs.forEach(function (x) { ctx.errs.push(x); }); }
    if (m.ctor || !m.t || m.t === 'void') return NONE9; v = k.ret9 === undefined ? null : k.ret9; return m.gen ? list9(m.t, m.gen, flat(v), ctx) : v === null && !/^(int|bool|boolean|double|string)$/.test(m.t) ? null : cast6(v, m.t, ctx, m.many);
  }
  function new9(c, vals, ctx) {
    var o = obj(c.name, {}), got; Object.defineProperty(o, 'cls9', { value: c, enumerable: false }); o.x = {}; if (c.vals) throw exprErr(ctx, 'Method invocation failed because [' + c.name + '] does not contain a method named \'new\'.', 'InvalidOperation: (new:String) [], RuntimeException', 'MethodNotFound');
    if (c.ctors.length) got = pick9(c.ctors, vals, ctx, 'new'); else if (vals.length) pick9([], vals, ctx, 'new');
    chain9(c).reverse().forEach(function (k) { var at = new Ctx(ctx.pc, new Scope(k.scope), k.src, k.file); k.props.forEach(function (p) { if (p.static) return; var v = p.def ? conv9(p, ev(p.def, at), at) : blank9(p, at); if (p.hidden) o.x[p.v] = v; else o.p[p.v] = v; }); });
    chain9(c).forEach(function (k) {
      if (k === c) { if (got) run9(c, got[0], o, got[1], ctx); return; }
      var up = got && got[0].up && k === c.up ? pick9(k.ctors, up9(got, c, ctx), ctx, 'new') : k.ctors.filter(function (m) { return !m.params.length; }).map(function (m) { return [m, []]; })[0]; if (up) run9(k, up[0], o, up[1], ctx);
    });
    return o;
  }
  function up9(got, c, ctx) { var k = new Ctx(ctx.pc, new Scope(c.scope), c.src, c.file); got[0].params.forEach(function (p, i) { k.scope.set(p.v, got[1][i]); }); return got[0].up.map(function (x) { return ev(x, k); }); }
  function says9(o) { var c = o.cls9, m = c.says, k = new Ctx(c.pc, new Scope(c.scope), c.src, c.file); return str(run9(c, m, o, [], k)); }
  function isa9(o, c) { for (var k = o && o.cls9; k; k = k.up) if (k === c || low(k.name) === low(c.name)) return true; return false; }
  /* [Name]something: a hash table (or a row from a CSV file) fills in the properties by name, and one plain value goes to a constructor that takes one. */
  function cast9(v, c, ctx, many) {
    var o, bad, ks; if (many) return flat(v).map(function (x) { return cast9(x, c, ctx); });
    if (c.vals) {
      if (v && v._en === c.name) return v; var hit, n = typeof v === 'number' ? v : NaN;
      if (typeof v === 'number' || /^-?\d+$/.test(cell(v))) { n = num(v); hit = c.vals.filter(function (x) { return x[1] === n; })[0]; if (hit) return enum9(c, hit[0], hit[1]); }
      else { hit = c.vals.filter(function (x) { return low(x[0]) === low(cell(v).trim()); })[0]; if (hit) return enum9(c, hit[0], hit[1]); }
      if (v === null || v === undefined) throw exprErr(ctx, 'Cannot convert null to type "' + c.name + '" due to enumeration values that are not valid. Specify one of the following enumeration values and try again. The possible enumeration values are "' + c.vals.map(function (x) { return x[0]; }).join(',') + '".', INVARG, 'nullToEnumInvalidCast');
      if (!isNaN(n)) throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "' + c.name + '" due to enumeration values that are not valid. Specify one of the following enumeration values and try again. The possible enumeration values are "' + c.vals.map(function (x) { return x[0]; }).join(',') + '".', INVARG, 'enumInvalidCast');
      throw exprErr(ctx, 'Cannot convert value "' + cell(v) + '" to type "' + c.name + '". Error: "Unable to match the identifier name ' + cell(v) + ' to a valid enumerator name. Specify one of the following enumerator names and try again:\n' + c.vals.map(function (x) { return x[0]; }).join(', ') + '"', INVARG, 'SubstringDisambiguationEnumParseThrewAnException');
    }
    if (v === null || v === undefined) return null; if (isa9(v, c)) return v;
    if ((v._hash || v._t === PSCO || /^Selected\.|^CSV:/.test(v._t || '')) && (!c.ctors.length || c.ctors.some(function (m) { return !m.params.length; }))) {
      o = new9(c, [], ctx); ks = v._hash ? hashKeys(v) : keys(v.p);
      ks.forEach(function (k) {
        var p = find9(c, k), x = v._hash ? v[low(k)] : v.p[k];
        if (!p) throw exprErr(ctx, 'Cannot create object of type "' + c.name + '". The property \'' + k + '\' was not found for the \'' + c.name + '\' object. The settable properties are: ' + chain9(c).reduce(function (l, d) { return l.concat(d.props); }, []).filter(function (q) { return !q.static && !q.hidden; }).map(function (q) { return '[' + q.v + ' <' + (q.t ? full9(q, ctx) : 'System.Object') + (q.many ? '[]' : '') + '>]'; }).join(', ') + '.', 'InvalidArgument: (:) [], RuntimeException', 'ObjectCreationError');
        try { x = conv9(p, x, ctx); } catch (e) { if (!(e instanceof PsErr) || !e.raw9) throw e; throw exprErr(ctx, 'Cannot create object of type "' + c.name + '". ' + e.raw9, 'InvalidArgument: (:) [], RuntimeException', 'ObjectCreationError'); }
        if (p.hidden) o.x[p.v] = x; else o.p[p.v] = x;
      });
      return o;
    }
    bad = c.ctors.filter(function (m) { return m.params.length === 1 && (!m.params[0].t || !isObj(v) && !v._hash || fits6(m.params[0], v)); }); if (bad.length) return new9(c, [v], ctx);
    throw exprErr(ctx, 'Cannot convert the "' + str(v) + '" value of type "' + typeName(v) + '" to type "' + c.name + '".', INVARG, 'ConvertToFinalInvalidCastException');
  }
  /* Types that this PowerShell knows by name. Anything else in square brackets is a slip, or a class that hasn't been written yet. */
  var DAYS9 = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  var KNOWN9 = /^(dayofweek|char|decimal|single|float|byte|sbyte|short|ushort|uint|ulong|uint32|uint64|int16|bigint|guid|uri|xml|regex|version|semver|ordered|void|switch|psobject|securestring|pscredential|math|ref|ipaddress|mailaddress|scriptblock|type|environment|console|convert|enum|random|array|cultureinfo|validateset|cmdletbinding|parameter|wmi|wmiclass|cimsession|adsi|psmoduleinfo|powershell|runspacefactory|nullstring|text|alias|psvariable|psreference|psprimitivedictionary|psnoteproperty|bitconverter|threading|activator|appdomain|gc)$/;
  var lost9 = function (ctx, t, e) { var m = 'Unable to find type [' + t + '].', c = 'InvalidOperation: (' + t + ':TypeName) [], RuntimeException', x; if (!e || e.at === undefined) return exprErr(ctx, m, c, 'TypeNotFound'); x = new PsErr(psErrText(ctx, e.at, e.to, '', m, c, 'TypeNotFound')); x.raw9 = m; return x; };
  var castWas9 = cast6; cast6 = function (v, t, ctx, many) {
    var c = cls9(t, ctx); if (c) return cast9(v, c, ctx, many); if (t === 'void') return [];
    if (ctx.pc.lang6 && !SHORT6[t] && !KNOWN9.test(t) && t.indexOf('.') < 0) throw lost9(ctx, name9(ctx, t)); return castWas9(v, t, ctx, many);
  };
  function known9(e, ctx) { if (!e.gen && e.at !== undefined && !SHORT6[e.t] && !KNOWN9.test(e.t) && e.t.indexOf('.') < 0 && !cls9(e.t, ctx)) throw lost9(ctx, name9(ctx, e.t), e); }
  /* A type's name as it was typed, for an error about it. */
  function name9(ctx, t) { var m = new RegExp('\\[(' + t.replace(/\./g, '\\.') + ')\\b', 'i').exec(ctx.src); return m ? m[1] : t; }
  var isWas9 = is6; is6 = function (v, e, ctx) { var c = cls9(e.t, ctx), y; if (!c) return isWas9(v, e, ctx); if (e.op === 'as') { try { return cast9(v, c, ctx, e.many); } catch (x) { if (x instanceof PsErr) return null; throw x; } } y = c.vals ? !!v && v._en === c.name : isa9(v, c); return e.op === 'is' ? y : !y; };
  function typeFor9(e, ctx) {
    var c = cls9(e.t, ctx), f = c ? c.name : SHORT6[e.t] || (/^system\./.test(e.t) ? name9(ctx, e.t) : null), o; if (!f && !KNOWN9.test(e.t)) throw lost9(ctx, name9(ctx, e.t), e); f = f || name9(ctx, e.t);
    o = obj('System.RuntimeType', { IsPublic: true, IsSerial: !c || !!c.vals, Name: f.split('.').pop(), BaseType: c ? c.vals ? 'System.Enum' : c.up ? c.up.name : 'System.Object' : BASE6[f] || 'System.Object', FullName: f }); o.str = f; o.t9 = e.t; if (c) Object.defineProperty(o, 'c9', { value: c, enumerable: false }); return o;
  }
  var typeWas9 = typeName; typeName = function (v) { return v && v.list9 ? 'System.Collections.Generic.' + (v.set9 ? 'HashSet' : 'List') + '`1[' + (SHORT6[v.list9] || v.list9) + ']' : v && v._en ? v._en : typeWas9(v); };

  /* ── lists that grow ── [System.Collections.Generic.List[string]]: a list like any other here, which also knows how to Add */
  function list9(t, gen, from, ctx) {
    var c = cls9(gen, ctx), l, kind = (/^(?:system\.)?collections\.generic\.(\w+)$/.exec(t) || [])[1] || ctx.scope.get('using:system.collections.generic') && t;
    if (/^(dictionary|queue|stack|sortedset|sortedlist|sorteddictionary|linkedlist)$/.test(kind)) throw exprErr(ctx, '(Loop’s practice PC only has two of these: List and HashSet.)', 'NotImplemented: (:) [], RuntimeException', 'NotImplemented'); if (!/^(list|hashset)$/.test(kind)) throw lost9(ctx, name9(ctx, t) + '[' + gen + ']');
    l = from.map(function (x) { return /^(object|psobject|pscustomobject)$/.test(gen) ? x : cast6(x, gen, ctx); }); if (kind === 'hashset') { l = l.filter(function (x, i) { return l.indexOf(x) === i; }); Object.defineProperty(l, 'set9', { value: true, enumerable: false }); } Object.defineProperty(l, 'list9', { value: c ? c.name : gen, enumerable: false }); return l;
  }
  function using9(s, ctx) { if (s.what === 'namespace') { ctx.scope.set('using:' + low(s.name), true); return; } throw exprErr(ctx, '(The practice PC can’t do `using module`. Dot-source the file with the class in it instead.)', 'NotImplemented: (:) [], ParseException', 'UsingModule'); }
  function listDo9(v, m, args, e, ctx, name) {
    var put = function (x) { try { return /^(object|psobject|pscustomobject)$/.test(v.list9) ? x : cast6(x, low(v.list9), ctx); } catch (er) { if (!er.raw9) throw er; throw exprErr(ctx, 'Cannot convert argument "item", with value: "' + cell(x) + '", for "' + name + '" to type "' + (SHORT6[v.list9] || v.list9) + '": "' + er.raw9 + '"', 'NotSpecified: (:) [], MethodException', 'MethodArgumentConversionInvalidCastArgument'); } }, i;
    ctx.pc.work9 += 1e-5;
    if (v.set9) { if (m === 'add') { i = put(args[0]); if (v.indexOf(i) >= 0) return false; v.push(i); return true; } if (m === 'contains') return v.indexOf(put(args[0])) >= 0; if (/^(addrange|insert|reverse|sort|toarray|removeat)$/.test(m)) throw exprErr(ctx, 'Method invocation failed because [' + typeName(v) + '] does not contain a method named \'' + name + '\'.', 'InvalidOperation: (' + name + ':String) [], RuntimeException', 'MethodNotFound'); }
    if (m === 'add') { v.push(put(args[0])); return NONE9; } if (m === 'addrange') { flat(args[0]).forEach(function (x) { v.push(put(x)); }); return NONE9; } if (m === 'insert') { v.splice(num(args[0]), 0, put(args[1])); return NONE9; }
    if (m === 'clear') { v.length = 0; return NONE9; } if (m === 'reverse') { v.reverse(); return NONE9; } if (m === 'sort') { v.sort(sortKey); return NONE9; } if (m === 'toarray') return v.slice();
    if (m === 'remove') { for (i = 0; i < v.length; i++) if (v[i] === args[0] || order(v[i], args[0], true) === 0) { v.splice(i, 1); return true; } return false; }
    if (m === 'removeat') { i = num(args[0]); if (i < 0 || i >= v.length) { e = exprErr(ctx, 'Exception calling "RemoveAt" with "1" argument(s): "Index was out of range. Must be non-negative and less than the size of the collection.\nParameter name: index"', 'NotSpecified: (:) [], MethodInvocationException', 'ArgumentOutOfRangeException'); throw e; } v.splice(i, 1); return NONE9; }
    return undefined;
  }

  /* ── what they can do ── */
  var methodWas9 = method; method = function (v, name, args, e, ctx) {
    var m = low(name), c, r, l; ctx.pc.work9 += 2e-6;
    if (v && v.list9 && (r = listDo9(v, m, args, e, ctx, name)) !== undefined) return r;
    if (v && v.cls9 && m !== 'gettype') {
      l = []; for (c = v.cls9; c; c = c.up) c.methods.forEach(function (x) { if (!x.stat && low(x.v) === m && !l.some(function (y) { return y[1].params.length === x.params.length; })) l.push([c, x]); });
      if (l.length) { r = pick9(l.map(function (x) { return x[1]; }), args, ctx, l[0][1].v); return run9(l.filter(function (x) { return x[1] === r[0]; })[0][0], r[0], v, r[1], ctx); }
      if (m === 'tostring') return v.cls9.name; if (m === 'equals') return v === args[0]; if (m === 'gethashcode') return 46104728;
      throw exprErr(ctx, 'Method invocation failed because [' + v.cls9.name + '] does not contain a method named \'' + name + '\'.', 'InvalidOperation: (' + name + ':String) [], RuntimeException', 'MethodNotFound');
    }
    if (v && v.list9 && m === 'gettype') { r = obj('System.RuntimeType', { IsPublic: true, IsSerial: true, Name: v.set9 ? 'HashSet`1' : 'List`1', BaseType: 'System.Object', FullName: typeName(v) }); r.str = typeName(v); return r; }
    if (v && v._en && m === 'gettype') return typeFor9({ t: low(v._en) }, ctx); if (v && v.cls9 && m === 'gettype') { r = typeFor9({ t: low(v.cls9.name) }, { scope: v.cls9.scope, src: '' }); return r; }
    if (v && v.c9 && v.c9.vals && /^getenum(names|values)$/.test(m)) return v.c9.vals.map(function (x) { return m === 'getenumnames' ? x[0] : enum9(v.c9, x[0], x[1]); });
    return methodWas9(v, name, args, e, ctx);
  };
  var staticWas9 = staticCall; staticCall = function (e, ctx) {
    var c = !e.gen && cls9(e.t, ctx), n = low(e.name), vals, hit, k, l;
    if (e.gen) { l = list9(e.t, e.gen, [], ctx); if (n !== 'new') return MISSING; vals = e.args.map(function (x) { return ev(x, ctx); }); if (vals.length && typeof vals[0] !== 'number') l.push.apply(l, flat(vals[0])); ctx.pc.work9 += 1e-5; return l; }
    if (!c && /^(system\.)?dayofweek$/.test(e.t) && !e.called) { k = DAYS9.map(low).indexOf(n); return k < 0 ? null : en(DAYS9[k], k); }
    if (!c) {
      if (/^(system\.)?enum$/.test(e.t) && /^get(names|values)$/.test(n)) { k = e.args.length && ev(e.args[0], ctx); return k && k.c9 && k.c9.vals ? k.c9.vals.map(function (x) { return n === 'getnames' ? x[0] : enum9(k.c9, x[0], x[1]); }) : MISSING; }
      if (n === 'new' && /^(psobject|pscustomobject|object)$/.test(e.t)) return obj(PSCO, {}); if (e.t === 'hashtable' && n === 'new') return hashOf();
      if (ctx.pc.lang6 && !SHORT6[e.t] && !KNOWN9.test(e.t) && e.t.indexOf('.') < 0) throw lost9(ctx, name9(ctx, e.t), e); return staticWas9(e, ctx);
    }
    if (c.vals && !e.called) { hit = c.vals.filter(function (x) { return low(x[0]) === n; })[0]; return hit ? enum9(c, hit[0], hit[1]) : null; }
    if (n === 'new' && !e.called) return (c.ctors.length ? c.ctors : [{ params: [] }]).map(function (m) { var o = obj('Overload9', { OverloadDefinitions: c.name + ' new(' + m.params.map(function (p) { return tname9(p, ctx) + ' ' + p.v; }).join(', ') + ')' }); return o; });
    vals = e.args.map(function (x) { return ev(x, ctx); }); if (n === 'new') return new9(c, vals, ctx);
    if (!e.called) { for (k = c; k; k = k.up) if (k.stat && k.stat[n] !== undefined) return k.stat[n]; return null; }
    l = []; for (k = c; k; k = k.up) (k.methods || []).forEach(function (x) { if (x.stat && low(x.v) === n) l.push([k, x]); });
    if (!l.length) throw exprErr(ctx, 'Method invocation failed because [' + c.name + '] does not contain a method named \'' + e.name + '\'.', 'InvalidOperation: (' + e.name + ':String) [], RuntimeException', 'MethodNotFound');
    hit = pick9(l.map(function (x) { return x[1]; }), vals, ctx, l[0][1].v); return run9(l.filter(function (x) { return x[1] === hit[0]; })[0][0], hit[0], null, hit[1], ctx);
  };
  /* One of a class's own functions, without its brackets: what it could be given, which is all a real PC says too. */
  function bare9(v, name, ctx) {
    var c = v && v.cls9, l = [], o; if (!c || c.vals) return null; for (; c; c = c.up) (c.methods || []).forEach(function (m) { if (!m.stat && low(m.v) === low(name)) l.push((m.t ? tname9(m, ctx) : 'void') + ' ' + m.v + '(' + m.params.map(function (p) { return tname9(p, ctx) + ' ' + p.v; }).join(', ') + ')'); });
    if (!l.length) return null; o = l.map(function (x) { return obj('Overload9', { OverloadDefinitions: x }); }); return o.length === 1 ? o[0] : o;
  }
  TYPES.Overload9 = { table: [['OverloadDefinitions', null, '', 'OverloadDefinitions']] };
  /* [Name]::Count = 5, and ++ */
  function static9(s, ctx) {
    var c = cls9(s.t, ctx), n = low(s.name), v = value9(s.val, ctx), p; if (!c) throw lost9(ctx, name9(ctx, s.t));
    p = (c.props || []).filter(function (x) { return x.static && low(x.v) === n; })[0]; if (!p) throw exprErr(ctx, 'The property \'' + s.name + '\' cannot be found on this object. Verify that the property exists and can be set.', INV, 'PropertyAssignmentException');
    c.stat[n] = conv9(p, s.op ? sum5(s.op, c.stat[n], v, ctx) : v, ctx);
  }
  var membersWas9 = members6; members6 = function (v) {
    if (v && v._en) return S6('CompareTo | Method | int CompareTo(System.Object target), int IComparable.CompareTo(System.Object obj)\nEquals | Method | bool Equals(System.Object obj)\nGetHashCode | Method | int GetHashCode()\nGetType | Method | type GetType()\nHasFlag | Method | bool HasFlag(System.Enum flag)\nToString | Method | string ToString(), string ToString(string format), ...\nvalue__ | Property | int value__ {get;set;}');
    if (!v || !v.cls9) return membersWas9(v); var c = v.cls9, at = { scope: c.scope }, own = {}, out = [['Equals', 'Method', 'bool Equals(System.Object obj)'], ['GetHashCode', 'Method', 'int GetHashCode()'], ['GetType', 'Method', 'type GetType()'], ['ToString', 'Method', 'string ToString()']];
    chain9(c).forEach(function (k) { k.methods.forEach(function (m) { if (!m.stat && !m.hid && low(m.v) !== 'tostring') (own[m.v] = own[m.v] || []).push((m.t ? tname9(m, at) : 'void') + ' ' + m.v + '(' + m.params.map(function (p) { return tname9(p, at) + ' ' + p.v; }).join(', ') + ')'); }); });
    keys(own).forEach(function (n) { out.push([n, 'Method', own[n].join(', ')]); }); out.sort(function (a, b) { return low(a[0]) < low(b[0]) ? -1 : 1; });
    return out.concat(chain9(c).reduce(function (l, k) { return l.concat(k.props); }, []).filter(function (p) { return !p.static && !p.hidden; }).map(function (p) { return [p.v, 'Property', tname9(p, at) + ' ' + p.v + ' {get;set;}']; }).sort(function (a, b) { return low(a[0]) < low(b[0]) ? -1 : 1; }));
  };
  def7('New-Object', 'u', { pos: ['TypeName', 'ArgumentList'], named: ['Property', 'ComObject'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), t = b.TypeName === undefined ? '' : cell(b.TypeName), l = low(t).replace(/^system\.management\.automation\./, ''), c = cls9(l, ctx), args = b.ArgumentList === undefined ? [] : flat(b.ArgumentList), o, m;
    if (b.ComObject !== undefined) return [{ _host: MISSING }];
    if (c && !c.vals) { o = new9(c, args, ctx); if (b.Property && b.Property._hash) hashKeys(b.Property).forEach(function (k) { var p = find9(c, k); if (p) set9(o, p, b.Property[low(k)], ctx); }); return [o]; }
    if (/^(psobject|pscustomobject|object)$/.test(l)) return [custom5(b.Property || hashOf())]; if ((m = /^(system\.)?collections\.generic\.list\[([\w.]+)\]$/.exec(l))) return [list9('collections.generic.list', m[2], args, ctx)]; if (/^(system\.)?datetime$/.test(l) && args.length > 2) return [date5(args[0] + '-' + two(args[1]) + '-' + two(args[2]))];
    if (/^system\./.test(l)) return [{ _host: MISSING }];
    ctx.stop(el, 'Cannot find type [' + t + ']: verify that the assembly containing this type is loaded.', 'InvalidType: (:) [New-Object], PSArgumentException', 'TypeNotFound,Microsoft.PowerShell.Commands.NewObjectCommand');
  });

  /* ── how long it takes ── The practice PC doesn't time itself: each kind of work a script does adds to a count of seconds, from what
     Microsoft's page on performance measured and from trying the same things in PowerShell. So the figures come out the same for everybody,
     and they aren't your PC's. Under a hundredth of a second is lost in the time that measuring takes. */
  /* What two lists don't have in common: what only the second has first (=>), then what only the first has (<=). Objects need -Property, or all of them look alike. */
  def7('Compare-Object', 'u', { pos: ['ReferenceObject', 'DifferenceObject'], named: ['Property', 'SyncWindow'], sw: ['IncludeEqual', 'ExcludeDifferent', 'PassThru', 'CaseSensitive'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), must = function (n) { var v = n === 'DifferenceObject' && b[n] === undefined && input && input.length ? input : b[n]; if (v === undefined || v === null) ctx.stop(el, 'Cannot bind argument to parameter \'' + n + '\' because it is null.', 'InvalidData: (:) [Compare-Object], ParameterBindingValidationException', 'ParameterArgumentValidationErrorNullNotAllowed,' + CLASS('Compare-Object')); return flat(v); };
    var l = must('ReferenceObject'), r = must('DifferenceObject'), by = b.Property === undefined ? null : names(b.Property), out = [], left = [], right = [], j, hit;
    var alike = function (x, y) { if (!by) return isObj(x) && isObj(y) && x._t === PSCO ? true : isObj(x) || isObj(y) ? cell(x) === cell(y) : compare('eq', x, y, b.CaseSensitive) === true; return by.every(function (p) { var u = prop(x, p), v = prop(y, p); u = u === undefined ? null : u; v = v === undefined ? null : v; return compare('eq', u, v, b.CaseSensitive) === true; }); };
    var row = function (x, side) { var o = {}; if (b.PassThru && isObj(x)) { keys(x.p).forEach(function (k) { o[k] = x.p[k]; }); } else if (by) by.forEach(function (p) { var v = prop(x, p); o[p] = v === undefined ? null : v; }); else o.InputObject = x; o.SideIndicator = side; return obj(b.PassThru && isObj(x) ? x._t : PSCO, o); };
    var find = function (x, list) { for (var k = 0; k < list.length; k++) if (alike(x, list[k])) { list.splice(k, 1); return true; } return false; };
    ctx.pc.work9 += 2e-5 * (l.length + r.length);
    for (j = 0; j < Math.max(l.length, r.length); j++) {
      if (j < l.length && j < r.length && alike(l[j], r[j])) { if (b.IncludeEqual) out.push(row(l[j], '==')); continue; }
      if (j < l.length) { if (find(l[j], right)) { if (b.IncludeEqual) out.push(row(l[j], '==')); } else left.push(l[j]); } if (j < r.length) { hit = find(r[j], left); if (hit) { if (b.IncludeEqual) out.push(row(r[j], '==')); } else right.push(r[j]); }
    }
    return b.ExcludeDifferent ? out : out.concat(right.map(function (x) { return row(x, '=>'); }), left.map(function (x) { return row(x, '<='); }));
  });
  ALIAS.compare = ALIAS.diff = 'Compare-Object';
  /* To the screen, whatever else is going on: inside Measure-Command, say. */
  ['Out-Host', 'Out-Default'].forEach(function (name) {
    def7(name, 'c', { named: ['InputObject'], sw: ['Paging'] }, function (el, ctx, input) { var b = bind(el, this.spec, ctx), l = b.InputObject === undefined ? input || [] : flat(b.InputObject), t = outDefault(l.filter(function (x) { return !(x && x._host !== undefined); })); return l.filter(function (x) { return x && x._host !== undefined; }).concat(t ? [{ _host: t.replace(/\n$/, '') }] : []); });
  });
  more7('Measure-Command', function (el, ctx, input, old) {
    var pc = ctx.pc, was = pc.work9, got = old(), w = pc.work9 - was; return w < 0.01 || !isObj(got[0]) ? got : [span7(Math.round((got[0].p.TotalSeconds + w) * 1e4) / 1e4)];
  });
  var slow9 = function (n, fix, per) { more7(n, function (el, ctx, input, old) { var got = old(); ctx.pc.work9 += fix + per * Math.max(got.length, input.length); return got; }); };
  slow9('Import-Csv', 0.0012, 1.5e-5); slow9('Export-Csv', 0.0012, 1.5e-5); slow9('Get-Content', 0.0006, 6e-6); slow9('Sort-Object', 0, 1e-5); slow9('Group-Object', 0, 1e-5); slow9('Select-Object', 0, 1e-5); slow9('Set-Content', 0.0008, 3e-6); slow9('Get-ChildItem', 0.0004, 4e-5);

  /* The town's bike hire: 40 bikes and 2,000 trips, the same every time. Its site has them, and @bikes puts them in Sam's folder as CSV files. */
  var BIKES9 = null, bikes9 = function () {
    if (BIKES9) return BIKES9; var r = 20261209, next = function (n) { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 65536) % n; }, b = [], t = [], i, docks = ['Station', 'Market Square', 'Mill Lane', 'Park'];
    for (i = 1; i <= 40; i++) b.push({ id: 'B' + two(i), model: i % 8 === 0 ? 'Cargo' : i % 3 === 0 ? 'Electric' : 'City', dock: docks[next(4)] });
    for (i = 1; i <= 2000; i++) t.push({ trip: i, bike: b[next(40)].id, day: '2026-12-0' + (1 + [214, 445, 713, 1000, 1301, 1547, 1766].filter(function (x) { return i > x; }).length), minutes: 4 + next(28) + next(28) }); return (BIKES9 = { bikes: b, trips: t });
  };
  function csv9(l) { var ks = keys(l[0]); return ks.join(',') + '\n' + l.map(function (x) { return ks.map(function (k) { return x[k]; }).join(','); }).join('\n') + '\n'; }

  /* ── tests: Pester 6.2.0 ── Its commands are there once the module is in one of the usual folders. As in the real one, a test file is
     read twice: first to find the tests (what's straight inside a Describe runs then), and then to run them, each in a scope of its own
     inside its block's. Times come from the tests' names and from what they do, so they're the same for everybody. */
  var PEST9 = {}, PESTV9 = '6.2.0', TEST9 = /\.Tests\.ps1$/i;
  MODS.pester = ['Function', 'Pester', PESTV9];
  var pest9 = function (l, ctx, fn) {      // its command of that name, if it has one and the module is here
    var own = PEST9[l] && PEST9[l].from || 'Pester'; if (!ctx.pc.lang6 || !PEST9[l] && !/^should-/.test(l) || fn && !(fn.mod6 && fn.mod6.name === own) || !findMod6(ctx.pc, own)) return null;
    return PEST9[l] || { name: 'Should', mod: 'pester', run: 'missing' };
  };
  var pdef9 = function (name, spec, run) { PEST9[low(name)] = { name: name, mod: 'pester', spec: spec, run: run }; };
  var line9 = function (src, at) { return src.slice(0, at).split('\n').length; }, text9 = function (src, at) { var a = src.lastIndexOf('\n', at - 1) + 1, z = src.indexOf('\n', at); return src.slice(a, z < 0 ? src.length : z).trim(); };
  var last9 = function (l) { return l[l.length - 1]; }, spaces9 = function (n) { return new Array(n + 1).join(' '); };
  var psm9 = function (pc) { var m = findMod6(pc, 'Pester'); return pc.here(m.at) + '\\Pester.psm1'; };
  /* A value, as Pester writes it in a message. */
  function fmt9(v) {
    if (v === null || v === undefined) return '$null'; if (typeof v === 'string') return '\'' + v.replace(/\r/g, '\u240d').replace(/\n/g, '\u240a').replace(/\t/g, '\u2409') + '\''; if (typeof v === 'boolean') return v ? '$true' : '$false';
    if (Array.isArray(v)) return '@(' + v.map(fmt9).join(', ') + ')'; if (v._d !== undefined) return dateText(v, 'yyyy-MM-ddTHH:mm:ss') + '.0000000'; if (v.k === 'sb') return '{' + v.src + '}'; if (v.t9) return '[' + (SHOWN9[v.t9] || str(v)) + ']'; return str(v);
  }
  var because9 = function (b) { return b.Because === undefined ? '' : ' because ' + cell(b.Because).replace(/^\s*because\s+/i, '') + ','; };
  /* A test that says no. lines are what Pester shows; at the prompt it's an error like any other. */
  function no9(ctx, el, lines) {
    var e = new PsErr(lines.join('\n') + '\nAt ' + psm9(ctx.pc) + ':14309 char:13\n+             throw $errorRecord\n+             ~~~~~~~~~~~~~~~~~~\n    + CategoryInfo          : InvalidResult: (System.Collecti...bject]:Dictionary`2) [], Exception\n    + FullyQualifiedErrorId : PesterAssertionFailed');
    e.msg = lines.join('\n'); e.thrown = true; e.should9 = { lines: lines, at: 'at ' + text9(ctx.src, el.at) + (ctx.file ? ', ' + ctx.file + ':' + line9(ctx.src, el.at) : ''), file: ctx.file, line: line9(ctx.src, el.at) }; throw e;
  }
  var err9 = function (ctx, el, type, msg) { var e = new PsErr(psErrText(ctx, el.at, el.end, '', msg, 'OperationStopped: (:) [], ' + type, msg)); e.thrown = true; e.msg = msg; return e; };
  /* What's said about an error in a test: its kind, what it says, and the way there. */
  function reasons9(e, file) {
    if (e.should9) return e.should9.lines.concat([e.should9.at]);
    var cat = ((/CategoryInfo\s*: ([^\n]*)/.exec(e.text) || [])[1] || ''), type = (/,\s*([\w.]+)\s*$/.exec(cat) || [])[1] || 'RuntimeException', msg = errRec(e).str, inner = /^Cannot (?:convert value|process argument transformation)[\s\S]*?(Cannot convert value [\s\S]* Error: "([\s\S]*)")$/.exec('Cannot process argument transformation ' + msg), out = [], pl = /\nAt ([^\n]*?):(\d+) char:\d+/.exec('\n' + e.text), at, i;
    if (type === 'ParentContainsErrorRecordException') type = 'RuntimeException';
    if (inner) { out.push('FormatException: ' + inner[2], 'PSInvalidCastException: ' + inner[1]); if (type !== 'RuntimeException') out.push('ArgumentTransformationMetadataException: ' + inner[1]); } if (/divide by zero/.test(msg)) out.push('DivideByZeroException: ' + msg);
    out.push(type + ': ' + msg); out = out.join('\n').split('\n'); at = pl ? [pl[1] + ':' + pl[2]] : [file + ':1'];
    if (e.tr9) { for (i = 0; i < e.tr9.names.length; i++) out.push('at ' + e.tr9.names[i] + ', ' + e.tr9.places[i]); out.push('at <ScriptBlock>, ' + last9(e.tr9.places)); } else out.push('at <ScriptBlock>, ' + at[0]);
    return out;
  }
  var fnWas9 = callFn; callFn = function (fn, el, ctx, input) {      // which functions an error came up through
    var pc = ctx.pc; if (!pc.pest9) return fnWas9(fn, el, ctx, input);
    try { return fnWas9(fn, el, ctx, input); } catch (e) {
      if (e instanceof PsErr && !e.should9 && fn.name && ctx.file && !(!e.tr9 && new RegExp('\\[' + fn.name.replace(/[^\w-]/g, '.') + '\\], ParameterBinding').test(e.text))) { var p = /\nAt ([^\n]*?):(\d+) char:\d+/.exec('\n' + e.text); e.tr9 = e.tr9 || { names: [], places: [p ? p[1] + ':' + p[2] : ctx.file + ':' + line9(ctx.src, el.at)] }; e.tr9.names.push(fn.name); e.tr9.places.push(ctx.file + ':' + line9(ctx.src, el.at)); }
      throw e;
    }
  };

  /* ── finding the tests ── */
  function block9(kind) {
    pdef9(kind, { pos: ['Name', 'Fixture'], named: ['ForEach', 'Tag'], sw: ['Skip'] }, function (el, ctx) {
      var pc = ctx.pc, P = pc.pest9, b, data; if (!P) return alone9(el, ctx, kind); if (P.phase !== 'find') throw err9(ctx, el, 'RuntimeException', '(On the practice PC, a ' + kind + ' goes straight in the file or in another Describe or Context, not inside a test.)');
      b = bind(el, this.spec, ctx); if (!b.Fixture || b.Fixture.k !== 'sb') throw lost10(ctx, el, kind, 'No test fixture is provided. (Have you put the open curly brace on the next line?)', 16261);
      data = b.ForEach === undefined ? [undefined] : flat(b.ForEach);
      data.forEach(function (d) {
        var k = new Ctx(pc, new Scope(ctx.scope), ctx.src, ctx.file), B = { kind: kind, name: cell(b.Name), data: d, up: P.cur, kids: [], all: [], each: [], endEach: [], endAll: [], skip: !!b.Skip || P.cur.skip, tag: tags9(b).concat(P.cur.tag), src: ctx.src, file: ctx.file }; k.tries = 1; k.in6 = true;
        data9(k, d); P.cur.kids.push(B); P.cur = B; try { runBody(b.Fixture.body, k); } finally { P.cur = B.up; }
      }); return [];
    });
  }
  var tags9 = function (b) { return b.Tag === undefined ? [] : flat(b.Tag).map(cell); };
  var lost10 = function (ctx, el, who, msg, at) { var e = err9(ctx, el, 'RuntimeException', msg); e.found9 = ['at ' + who + ', ' + psm9(ctx.pc) + ': line ' + at, 'at <ScriptBlock>, ' + ctx.file + ': line ' + line9(ctx.src, el.at)]; return e; };
  function data9(k, d) { if (d === undefined) return; if (d && d._hash) hashKeys(d).forEach(function (n) { k.scope.set(n, d[low(n)]); }); k.cur = d; }
  block9('Describe'); block9('Context');
  pdef9('It', { pos: ['Name', 'Test'], named: ['ForEach', 'TestCases', 'Tag'], sw: ['Skip'] }, function (el, ctx) {
    var P = ctx.pc.pest9, b, data; if (!P) return alone9(el, ctx, 'It'); if (P.phase !== 'find') throw err9(ctx, el, 'RuntimeException', '(An It goes inside a Describe or a Context, not inside another test.)');
    b = bind(el, this.spec, ctx); if (!b.Test || b.Test.k !== 'sb') throw lost10(ctx, el, 'It', 'No test scriptblock is provided. Did you put the opening curly brace on the next line?', 17108); if (!P.cur.up) throw lost10(ctx, el, 'It', 'Test cannot be directly in the root.', 17126);
    data = b.ForEach !== undefined ? b.ForEach : b.TestCases; (data === undefined ? [undefined] : flat(data)).forEach(function (d) { P.cur.kids.push({ kind: 'It', name: cell(b.Name), sb: b.Test, data: d, up: P.cur, skip: !!b.Skip || P.cur.skip, tag: tags9(b).concat(P.cur.tag), src: ctx.src, file: ctx.file, line: line9(ctx.src, el.at) }); }); return [];
  });
  [['BeforeAll', 'all'], ['BeforeEach', 'each'], ['AfterEach', 'endEach'], ['AfterAll', 'endAll']].forEach(function (x) {
    pdef9(x[0], { pos: ['Scriptblock'] }, function (el, ctx) { var P = ctx.pc.pest9, b; if (!P) return alone9(el, ctx, x[0]); b = bind(el, this.spec, ctx); if (P.phase === 'find' && b.Scriptblock && b.Scriptblock.k === 'sb') P.cur[x[1]].push({ sb: b.Scriptblock, src: ctx.src, file: ctx.file }); return []; });
  });
  pdef9('BeforeDiscovery', { pos: ['Scriptblock'] }, function (el, ctx) { var b = bind(el, this.spec, ctx); if (ctx.pc.pest9 && b.Scriptblock) runBody(b.Scriptblock.body, ctx); return []; });
  ['InModuleScope', 'New-PesterConfiguration', 'Set-ItResult', 'Export-JUnitReport', 'Export-NUnitReport'].forEach(function (n) { PEST9[low(n)] = { name: n, mod: 'pester', run: 'missing' }; });
  /* A test file run by its own name: the first of these runs the whole file, and the rest then have nothing to do. */
  function alone9(el, ctx) { if (ctx.done9) return []; if (!ctx.file) return [{ _host: MISSING }]; ctx.done9 = true; return pester9(ctx, [ctx.file], { out: 'normal' }).out; }

  /* ── running them ── */
  function pester9(ctx, files, opt) {
    var pc = ctx.pc, out = [], say = function (t) { out.push({ _host: t }); }, full = opt.out === 'detailed', quiet = opt.out === 'none', P = { phase: 'find', cur: null, frames: [], calls: [], tests: [] }, was = pc.pest9, roots = [], temp = null, frame = last9(pc.shells), total = 0.04, R = { bad: [], blocks: [], boxes: [] }, errs = pc.err, made, ask = opt.name || opt.tag || opt.not, note = function (t) { if (!quiet) say(t); };
    if (full) { say('Pester v' + PESTV9); } note(''); note('Running tests from ' + files.length + ' files.'); pc.pest9 = P; made = temp9(pc); temp = made.at;
    try {
      files.forEach(function (f) {
        var n = pc.node(pc.parts(f)), src = n && n.text || '', k = new Ctx(pc, new Scope(ctx.scope), src, f), root = { kind: 'root', name: f, kids: [], all: [], each: [], endEach: [], endAll: [], up: null, tag: [], src: src, file: f, scope: k.scope }, ls; k.tries = 1; k.in6 = true; P.cur = root; P.phase = 'find'; roots.push(root);
        try { runBody(psParse(src), k); } catch (e) {
          if (e instanceof Ret || e instanceof Exit6) return; if (!(e instanceof PsErr) && !(e instanceof PsSyntax)) throw e; root.bad = e; R.boxes.push(root);
          note('[-] Discovery in ' + f + ' failed with:'); ls = e instanceof PsSyntax ? ['System.Management.Automation.ParseException: ' + parseErrText(k, e).replace(/\n    \+ Cat[\s\S]*$/, '')] : ['System.Management.Automation.RuntimeException: ' + errRec(e).str].concat(e.found9 || [reasons9(e, f).pop().replace(/:(\d+)$/, ': line $1')]); ls.forEach(note);
        } k.items.forEach(function (x) { if (!x || x._host === undefined || x.err6 || quiet) return; out.push(x); });
      });
      P.phase = 'run'; roots.forEach(function (r) { mark(r); });
      if (ask && full) { if (opt.name) note('Filter \'FullName\' set to (' + opt.name.map(function (x) { return '\'' + x + '\''; }).join(', ') + ').'); if (opt.tag) note('Filter \'Tag\' set to (' + opt.tag.map(function (x) { return '\'' + x + '\''; }).join(', ') + ').'); if (opt.not) note('Filter \'ExcludeTag\' set to (' + opt.not.map(function (x) { return '\'' + x + '\''; }).join(', ') + ').'); note('Filters selected ' + P.tests.filter(function (t) { return t.run; }).length + ' tests to run.'); }
      roots.forEach(function (r) {
        var s, mine, from = total, was9 = R.blocks.length; if (!r.run) return; total += 0.012; if (full) { say(''); say('Running tests from \'' + r.file + '\''); } first = true; s = new Scope(ctx.scope); s.set('TestDrive', temp); keys(r.scope.vars).forEach(function (n) { if (/^class:/.test(n)) s.vars[n] = r.scope.vars[n]; }); frame.drives = frame.drives || {}; mine = frame.drives.testdrive; frame.drives.testdrive = temp; P.frames.push({ of: r, mocks: [] });
        try { go(r.all, r, s); r.kids.forEach(function (x) { block(x, s, 1); }); go(r.endAll, r, s); } catch (e) { if (!(e instanceof PsErr)) throw e; r.bad = e; fail(r); R.boxes.push(r); note('[-] ' + r.file + ' failed with:'); reasons9(e, r.file).forEach(note); r.said = true; } finally { P.frames.pop(); if (mine === undefined) delete frame.drives.testdrive; else frame.drives.testdrive = mine; wipe9(pc, temp, {}); }
        if (r.bad && !(r.bad instanceof PsSyntax) && r.said !== true) { note('[-] ' + r.file + ' failed with:'); reasons9(r.bad, r.file).forEach(note); }
        var mine9 = P.tests.filter(function (t) { return t.src === r.src && t.file === r.file; }), did = took9(total - from - 0.004);      // a file with nothing wrong in it gets one line, unless every test has its own
        if (!full && !r.bad && R.blocks.length === was9 && !mine9.some(function (t) { return t.result === 'Failed'; })) { note('[+] ' + r.file + ' ' + did + ' (' + mine9.length + (mine9.length === 1 ? ' test)' : ' tests)')); if (!mine9.some(function (t) { return t.result === 'Passed'; })) note('[!] ' + r.file + ' ' + did); }
      });
    } finally { pc.pest9 = was; if (made.undo) made.undo(); pc.err = errs; }
    var first, num9 = function (w) { return P.tests.filter(function (t) { return t.result === w; }); }, by = { Passed: num9('Passed'), Failed: num9('Failed'), Skipped: num9('Skipped'), NotRun: P.tests.filter(function (t) { return !t.result; }) };
    note('Tests completed in ' + took9(total)); note('Tests Passed: ' + by.Passed.length + ', Failed: ' + by.Failed.length + ', Skipped: ' + by.Skipped.length + ', Inconclusive: 0, NotRun: ' + by.NotRun.length);
    if (R.blocks.length) { note('BeforeAll \\ AfterAll failed: ' + R.blocks.length); R.blocks.forEach(function (b) { note('  - ' + path9(b)); }); } if (R.boxes.length) { note('Container failed: ' + R.boxes.length); R.boxes.forEach(function (r) { note('  - ' + r.file); }); }
    pc.exit6 = by.Failed.length + R.blocks.length + R.boxes.length;
    return { out: out, res: res9(by, P.tests, R, roots, total) };

    function mark(b) { b.run = false; b.kids.forEach(function (x) { if (x.kind === 'It') { P.tests.push(x); x.run = (!opt.name || opt.name.some(function (w) { return wildRe(w).test(path9(x)); })) && (!opt.tag || x.tag.some(function (t) { return opt.tag.some(function (w) { return wildRe(w).test(t); }); })) && !(opt.not && x.tag.some(function (t) { return opt.not.some(function (w) { return wildRe(w).test(t); }); })); } else mark(x); if (x.run) b.run = true; }); }
    function fail(b) { b.kids.forEach(function (x) { if (x.kind === 'It') { if (x.run && !x.result) { x.result = 'Failed'; x.said = b.bad; } } else fail(x); }); }
    function go(list, b, s, cur) { list.forEach(function (x) { var k = new Ctx(pc, s, x.src, x.file); k.tries = 1; k.in6 = true; k.cur = cur; run(x.sb, k); }); }
    function run(sb, k) { pc.held = (pc.held || 0) + 1; try { runBody(sb.body, k); } catch (e) { if (!(e instanceof Ret)) throw e; } finally { pc.held--; k.items.forEach(function (x) { if (x && x._host !== undefined && !x.err6 && !quiet) out.push(x); }); } }
    function block(b, up, deep) {
      if (b.kind === 'It') return test(b, up, deep); if (!b.run) return; var s = new Scope(up), k = { scope: s, cur: undefined }, before = list9f(pc, temp), bad = null, head = function () { if (!full) return; if (deep === 1) { if (!first) say(''); say('Describing ' + b.shown); } else say(spaces9(deep - 1) + (b.kind === 'Context' ? 'Context ' : 'Describing ') + b.shown); first = false; }, no = function (e) { R.blocks.push(b); note('[-] ' + b.kind + ' ' + path9(b) + ' failed'); reasons9(e, b.file).forEach(function (l) { note(spaces9(full ? 2 : 1) + l); }); };
      data9(k, b.data); b.shown = name9b(b, s, k.cur); P.frames.push({ of: b, mocks: [] }); b.cur = k.cur;
      try {
        if (b.kids.some(function anyRun(x) { return x.kind === 'It' ? x.run && !x.skip : x.kids.some(anyRun); })) try { go(b.all, b, s, k.cur); } catch (e) { if (!(e instanceof PsErr)) throw e; bad = e; } head();
        if (bad) { b.bad = bad; fail(b); no(bad); return; } b.kids.forEach(function (x) { block(x, s, deep + 1); });
        try { go(b.endAll, b, s, k.cur); } catch (e2) { if (!(e2 instanceof PsErr)) throw e2; no(e2); }
      } finally { P.frames.pop(); wipe9(pc, temp, before); }
    }
    function test(t, up, deep) {
      if (!t.run) return; var s = new Scope(up), k = new Ctx(pc, s, t.src, t.file), bad = null, line = [], b, ups = [], clock = secs7(pc), work = pc.work9, ms, h = 7, i; k.tries = 1; k.in6 = true; for (b = t.up; b; b = b.up) ups.unshift(b); k.cur = undefined; for (b = t.up; b && k.cur === undefined; b = b.up) k.cur = b.cur;
      data9(k, t.data); t.shown = name9b(t, s, k.cur); for (i = 0; i < t.shown.length; i++) h = (h * 31 + t.shown.charCodeAt(i)) % 9973;
      if (t.skip) { t.result = 'Skipped'; if (full) say(spaces9(deep) + '[!] ' + t.shown + ' ' + (1 + h % 3) + 'ms'); return; }
      P.frames.push({ of: t, mocks: [], test: true });
      try { ups.forEach(function (u) { go(u.each, u, s, k.cur); }); run(t.sb, k); } catch (e) { if (!(e instanceof PsErr)) throw e; bad = e; }
      ups.reverse().forEach(function (u) { try { go(u.endEach, u, s, k.cur); } catch (e) { if (!(e instanceof PsErr)) throw e; bad = bad || e; } }); P.frames.pop();
      ms = 2 + h % 9 + (P.warm ? 0 : 20 + h % 17) + Math.round((secs7(pc) - clock + pc.work9 - work) * 1000); P.warm = true; t.ms = ms; total += ms / 1000 + 0.004; t.result = bad ? 'Failed' : 'Passed'; t.said = bad;
      if (full) line.push(spaces9(deep) + (bad ? '[-] ' : '[+] ') + t.shown + ' ' + took9(ms / 1000)); else if (bad) line.push('[-] ' + path9(t) + ' ' + took9(ms / 1000));
      if (bad) reasons9(bad, t.file).forEach(function (l) { line.push(spaces9(full ? deep + 1 : 1) + l); }); line.forEach(note);
    }
  }
  var took9 = function (s) { return s < 1 ? Math.round(s * 1000) + 'ms' : (Math.round(s * 100) / 100) + 's'; };
  var path9 = function (b) { var l = []; for (; b && b.up; b = b.up) l.unshift(b.shown || b.name); return l.join('.'); };
  /* <bill> in a test's name: the value it has this time. */
  function name9b(b, s, cur) {
    return b.name.replace(/`?<([^<>]+)>/g, function (m, x) {
      if (m.charAt(0) === '`') return m.slice(1); if (!/^[A-Za-z_][\w.\[\]]*$/.test(x)) return m;
      var k = new Ctx(b.pc || CTX6.pc, s, '$' + x, null), v; k.cur = cur; k.tries = 1; try { v = ev(psParse('$' + x)[0].els[0].e, k); } catch (e) { if (e instanceof PsErr || e instanceof PsSyntax) return m; throw e; }
      return v === null || v === undefined ? '$null' : v === '' ? '<empty>' : typeof v === 'string' ? v : fmt9(v);
    });
  }
  /* TestDrive: a folder in Temp for as long as the tests run. What a block's tests put there goes when the block ends. */
  function temp9(pc) {
    var at = 'C:\\Users\\' + pc.who() + '\\AppData\\Local\\Temp', ps = pc.parts(at + '\\Pester_4jyp'), k, up = null, name; for (k = 2; k <= ps.length; k++) if (!pc.node(ps.slice(0, k))) { if (!up) { up = pc.node(ps.slice(0, k - 1)); name = low(ps[k - 1]); } pc.node(ps.slice(0, k - 1)).k[low(ps[k - 1])] = D(ps[k - 1], [], { t: TODAY + '  ' + NOW }); }
    return { at: at + '\\Pester_4jyp', undo: up ? function () { delete up.k[name]; } : null };
  }
  function list9f(pc, at) { var o = {}; (function walk(n, p) { if (n && n.d) keys(n.k).forEach(function (k) { o[p + k] = true; walk(n.k[k], p + k + '\\'); }); })(pc.node(pc.parts(at)), ''); return o; }
  function wipe9(pc, at, keep) { (function walk(n, p) { if (n && n.d) keys(n.k).forEach(function (k) { if (!keep[p + k]) delete n.k[k]; else walk(n.k[k], p + k + '\\'); }); })(pc.node(pc.parts(at)), ''); }
  var RUN_T9 = 'Pester.Run', TEST_T9 = 'Pester.Test';
  function test9(t) { var o = obj(TEST_T9, { Name: t.name, ExpandedName: t.shown || t.name, ExpandedPath: path9(t), Result: t.result || 'NotRun', ErrorRecord: t.said ? [errRec(t.said)] : [], Duration: span7((t.ms || 0) / 1000), Passed: t.result === 'Passed', Skipped: t.result === 'Skipped', StartLine: t.line }); if (t.said && t.said.should9) o.p.ErrorRecord[0].str = o.p.ErrorRecord[0].p.Exception.p.Message = t.said.should9.lines.join('\n'); o.str = { Passed: '[+] ', Failed: '[-] ', Skipped: '[!] ' }[t.result] || '[?] '; o.str += o.p.ExpandedName; return o; }
  function res9(by, all, R, roots, total) {
    var bad = by.Failed.length + R.blocks.length + R.boxes.length, o = obj(RUN_T9, { Containers: roots.map(function (r) { return (r.kids.length && bad ? '[-] ' : '[+] ') + r.file; }), Result: bad ? 'Failed' : 'Passed', FailedCount: by.Failed.length, FailedBlocksCount: R.blocks.length, FailedContainersCount: R.boxes.length, PassedCount: by.Passed.length, SkippedCount: by.Skipped.length, InconclusiveCount: 0, NotRunCount: by.NotRun.length, TotalCount: all.length, Duration: span7(Math.round(total * 1e4) / 1e4), Version: PESTV9, Failed: by.Failed.map(test9), Passed: by.Passed.map(test9), Skipped: by.Skipped.map(test9), NotRun: by.NotRun.map(test9), Tests: all.map(test9) });
    o.str = bad ? '[-] Pester' : '[+] Pester'; return o;
  }
  pdef9('Invoke-Pester', { pos: ['Path'], named: ['ExcludePath', 'TagFilter', 'ExcludeTagFilter', 'FullNameFilter', 'Output', 'Configuration', 'Container'], sw: ['PassThru', 'CI'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, files = [], out = b.Output === undefined ? 'normal' : low(cell(b.Output)), r, list = function (v) { return v === undefined ? null : flat(v).map(cell); };
    if (b.Configuration || b.Container || b.CI || out === 'diagnostic') return [{ _host: MISSING }]; if (!/^(none|normal|detailed|minimal)$/.test(out)) ctx.stop(el, 'Cannot validate argument on parameter \'Output\'. The argument "' + cell(b.Output) + '" does not belong to the set "Diagnostic,Detailed,Normal,Minimal,None" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [Invoke-Pester], ParameterBindingValidationException', 'ParameterArgumentValidationError,Invoke-Pester');
    if (pc.pest9) return [{ _host: MISSING }];
    (b.Path === undefined ? ['.'] : flat(b.Path).map(function (x) { return cell(isObj(x) && prop(x, 'FullName') !== undefined ? prop(x, 'FullName') : x); })).forEach(function (p) {
      var wild = /[*?]/.test(p), ps = pc.psParts(wild ? p.replace(/[^\\\/]*$/, '') || '.' : p.replace(/^\.\//, '.\\')), n = ps && pc.node(ps), base; if (!n) return; if (!n.d) { files.push(pc.here(pc.canon(ps))); return; } base = ps;
      if (wild) return keys(n.k).sort().forEach(function (k) { if (!n.k[k].d && TEST9.test(k) && wildRe(p.replace(/^.*[\\\/]/, '')).test(k)) files.push(pc.here(pc.canon(base.concat([k])))); });
      (function walk(d, at) { keys(d.k).sort().forEach(function (k) { if (!d.k[k].d && TEST9.test(k)) files.push(pc.here(pc.canon(at.concat([k])))); }); keys(d.k).sort().forEach(function (k) { if (d.k[k].d) walk(d.k[k], at.concat([k])); }); })(n, base);
    });
    files = files.filter(function (f, j) { return files.indexOf(f) === j; });
    if (!files.length) throw none9(ctx, el);
    r = pester9(ctx, files, { out: out === 'minimal' ? 'normal' : out, name: list(b.FullNameFilter), tag: list(b.TagFilter), not: list(b.ExcludeTagFilter) }); return b.PassThru ? r.out.concat([r.res]) : r.out;
  });
  function none9(ctx, el) {
    var m = 'No test files were found and no scriptblocks were provided. Please ensure that you provided at least one path to a *.Tests.ps1 file, or a directory that contains such file. Or that you provided a ScriptBlock test container.', e = new PsErr(wrapText('System.Management.Automation.RuntimeException: ' + m, WRAP) + '\nat Invoke-Pester<End>, ' + psm9(ctx.pc) + ': line 5346\nat <ScriptBlock>, ' + (ctx.file || '<No file>') + ': line ' + line9(ctx.src, el.at)); e.msg = m; e.thrown = true; return e;
  }

  /* ── Should ── */
  var IS9 = { eq: 'Be', ceq: 'BeExactly', gt: 'BeGreaterThan', begt: 'BeGreaterThan', lt: 'BeLessThan', belt: 'BeLessThan', ge: 'BeGreaterOrEqual', bege: 'BeGreaterOrEqual', le: 'BeLessOrEqual', bele: 'BeLessOrEqual', haveprefix: '', haveoftype: 'BeOfType', havetype: 'BeOfType' };
  ['Be', 'BeExactly', 'BeTrue', 'BeFalse', 'BeNullOrEmpty', 'BeGreaterThan', 'BeLessThan', 'BeGreaterOrEqual', 'BeLessOrEqual', 'BeLike', 'BeLikeExactly', 'Match', 'MatchExactly', 'Contain', 'HaveCount', 'BeIn', 'BeOfType', 'Exist', 'FileContentMatch', 'Throw', 'Invoke'].forEach(function (n) { IS9[low(n)] = n; });
  var COMP9 = { BeGreaterThan: ['gt', 'greater than', 'less than or equal to'], BeLessThan: ['lt', 'less than', 'greater than or equal to'], BeGreaterOrEqual: ['ge', 'greater than or equal to', 'less than'], BeLessOrEqual: ['le', 'less than or equal to', 'greater than'] };
  pdef9('Should', { pos: ['Expected'], named: ['Because', 'ActualValue', 'ErrorId', 'ExceptionType', 'ExpectedMessage', 'Times', 'ParameterFilter', 'ExclusiveFilter', 'Scope', 'ModuleName', 'CommandName'], sw: ['Not', 'PassThru', 'Exactly'] }, function (el, ctx, input, piped) {
    var op = null, args = [], b, a, x, not, why, no = function () { no9(ctx, el, [].slice.call(arguments)); }, i, e2, ok, f, n, t, m;
    el.args.forEach(function (z) { var k = z.p !== undefined && IS9[low(z.p)]; if (k && !op) { op = k; if (z.colon) args.push({ v: z.v }); } else args.push(z); }); e2 = {}; for (i in el) e2[i] = el[i]; e2.args = args; e2.who = 'Should';
    if (!op) throw err9(ctx, el, 'ParameterBindingException', 'Parameter set cannot be resolved using the specified named parameters. One or more parameters issued cannot be used together or an insufficient number of parameters were provided.');
    if (ctx.pc.pest9 && ctx.pc.pest9.phase === 'find') throw err9(ctx, el, 'RuntimeException', '(On the practice PC, Should only works inside a test, or at the prompt.)');
    b = bind(e2, this.spec, ctx); not = !!b.Not; why = because9(b); x = b.Expected === undefined ? null : b.Expected; a = b.ActualValue !== undefined ? b.ActualValue : !input.length ? null : input.length === 1 ? input[0] : input;
    if (op === 'Invoke') return invoked9(el, ctx, b, not, x === null ? b.CommandName : x);
    if (op === 'Be' || op === 'BeExactly') { m = be9(a, x, op === 'BeExactly', why); if (not ? !m : m) no.apply(null, not ? ['Expected ' + fmt9(x) + ' to be different from the actual value,' + why + ' but got the same value.'] : m); return []; }
    if (op === 'BeTrue' || op === 'BeFalse') { ok = truthy(a) === (op === 'BeTrue'); if (ok === not) no('Expected ' + ((op === 'BeTrue') === not ? '$false' : '$true') + ',' + why + ' but got ' + fmt9(a) + '.'); return []; }
    if (op === 'BeNullOrEmpty') { ok = a === null || a === undefined || a === '' || Array.isArray(a) && !a.length || !!a._hash && !hashKeys(a).length; if (ok === not) no(not ? 'Expected a value,' + why + ' but got $null or empty.' : 'Expected $null or empty,' + why + ' but got ' + fmt9(a) + '.'); return []; }
    if (COMP9[op]) { ok = compare(COMP9[op][0], a, x); if (truthy(ok) === not) no('Expected the actual value to be ' + COMP9[op][not ? 2 : 1] + ' ' + fmt9(x) + ',' + why + ' but got ' + fmt9(a) + '.'); return []; }
    if (/^(BeLike|Match)/.test(op)) { n = /Exactly$/.test(op); ok = compare(/^BeLike/.test(op) ? 'like' : 'match', cell(a), x, n); if (ok === not) no('Expected ' + (/^BeLike/.test(op) ? 'like wildcard ' : 'regular expression ') + fmt9(x) + ' to ' + (not ? 'not ' : '') + (n ? 'case sensitively ' : '') + 'match ' + fmt9(a) + ',' + why + ' but it did ' + (not ? 'match.' : 'not match.')); return []; }
    if (op === 'Contain') { ok = input.some(function (z) { return order(z, x) === 0; }); if (ok === not) no('Expected ' + fmt9(x) + ' to ' + (not ? 'not ' : '') + 'be found in collection ' + fmt9(input) + ',' + why + ' but it was ' + (not ? 'found.' : 'not found.')); return []; }
    if (op === 'BeIn') { ok = flat(x).some(function (z) { return order(z, a) === 0; }); if (ok === not) no('Expected collection ' + fmt9(flat(x)) + ' to ' + (not ? 'not ' : '') + 'contain ' + fmt9(a) + ',' + why + ' but it was ' + (not ? 'found.' : 'not found.')); return []; }
    if (op === 'HaveCount') { n = num(x); ok = input.length === n; t = input.length === 1 ? str(input[0]) : fmt9(input); if (ok === not) { if (not) no(n ? 'Expected a collection with size different from ' + n + ',' + why + ' but got collection with that size ' + t + '.' : 'Expected a non-empty collection,' + why + ' but got an empty collection.'); no((n ? 'Expected a collection with size ' + n : 'Expected an empty collection') + ',' + why + ' but got ' + (input.length ? 'collection with size ' + input.length + ' ' + t + '.' : 'an empty collection.')); } return []; }
    if (op === 'BeOfType') { t = x && x.t9 ? x.t9 : low(cell(x)).replace(/^\[|\]$/g, ''); ok = is6(a, { op: 'is', t: t }, ctx); if (ok === not) no('Expected the value to ' + (not ? 'not ' : '') + 'have type [' + (SHOWN9[t] || cell(x).replace(/^\[|\]$/g, '')) + '] or any of its subtypes,' + why + ' but got ' + (a === null ? '$null with type $null' : fmt9(a) + ' with type [' + (SHOWN9[low(typeName(a)).replace(/^system\./, '')] || typeName(a)) + ']') + '.'); return []; }
    if (op === 'Exist') { f = ctx.pc.psParts(cell(a)); ok = !!(f && ctx.pc.node(f)); if (ok === not) no('Expected path ' + fmt9(a) + ' to ' + (not ? 'not ' : '') + 'exist,' + why + ' but it did ' + (not ? 'exist.' : 'not exist.')); return []; }
    if (op === 'FileContentMatch') { f = ctx.pc.psParts(cell(a)); f = f && ctx.pc.node(f); ok = !!f && String(f.text || '').split('\n').some(function (l) { return re6(cell(x), 'i').test(l); }); if (ok === not) no('Expected ' + fmt9(x) + ' to ' + (not ? 'not ' : '') + 'be found in file ' + fmt9(a) + ',' + why + ' but it was ' + (not ? 'found.' : 'not found.')); return []; }
    return throws9(el, ctx, a, b, not, x === null ? b.ExpectedMessage : x, why, no);
  });
  /* What's wrong when two values should be the same: the lines to show, or nothing. */
  function be9(a, x, cs, why) {
    var i, j, la = Array.isArray(a) ? a : [a], lx = Array.isArray(x) ? x : [x];
    if (Array.isArray(x)) {
      if (a === null || a === undefined) la = []; if (la.length !== lx.length) return ['Expected a collection ' + fmt9(x) + ' with length ' + lx.length + ',' + why + ' but got a collection ' + (la.length === 1 && !Array.isArray(a) ? fmt9(a) : fmt9(la)) + ' with length ' + la.length + '.'];
      for (i = 0; i < lx.length; i++) if (be9(la[i], lx[i], cs, '')) return ['Expected collections to be the same,' + why + ' but they were different.', 'Collection lengths are both ' + lx.length + '.', 'Collections differ at index ' + i + '.', 'Expected: ' + fmt9(x), 'But was:  ' + fmt9(la)]; return null;
    }
    if (Array.isArray(a)) return ['Expected ' + fmt9(x) + ',' + why + ' but got ' + fmt9(a) + '.'];
    if (typeof a === 'string' && typeof x === 'string') {
      var p = cs ? a : low(a), q = cs ? x : low(x); if (p === q) return null; for (j = 0; j < p.length && j < q.length && p.charAt(j) === q.charAt(j); j++);
      return ['Expected strings to be the same,' + why + ' but they were different.'].concat(a.length === x.length ? ['String lengths are both ' + a.length + '.'] : ['Expected length: ' + x.length, 'Actual length:   ' + a.length], ['Strings differ at index ' + j + '.', 'Expected: ' + fmt9(x), 'But was:  ' + fmt9(a), spaces9(11) + new Array(j + 1).join('-') + '^']);
    }
    return (a === null || a === undefined) !== (x === null || x === undefined) || order(a, x, cs) !== 0 ? ['Expected ' + fmt9(x) + ',' + why + ' but got ' + fmt9(a) + '.'] : null;
  }
  function throws9(el, ctx, sb, b, not, want, why, no) {
    if (!sb || sb.k !== 'sb') throw err9(ctx, el, 'ArgumentException', 'Input is missing or not a ScriptBlock. Input to \'-Throw\' and \'-Not -Throw\' must be enclosed in curly braces.');
    var e = null, k = new Ctx(ctx.pc, new Scope(ctx.scope), sb.full || ctx.src, ctx.file), msg, m, where = '', wild; k.tries = 1; k.in6 = true; k.cur = ctx.cur; ctx.pc.held = (ctx.pc.held || 0) + 1;
    try { runBody(sb.body, k); } catch (x) { if (!(x instanceof Ret)) { if (!(x instanceof PsErr)) throw x; e = x; } } finally { ctx.pc.held--; k.items.forEach(function (x) { if (x && x._host !== undefined && !x.err6) ctx.items.push(x); }); }
    if (e) { msg = errRec(e).str; m = /\n(At [^\n]*? char:\d+)\n(\+ [^\n]*)\n(\+ [^\n]*)/.exec('\n' + e.text); if (m) where = ' from ' + m[1].replace(/^At /, '') + '\n    ' + m[2] + '\n    ' + m[3]; }
    wild = want === undefined || want === null ? null : cell(want);
    if (not) { if (e) no.apply(null, ('Expected no exception to be thrown,' + why + ' but an exception "' + msg + '" was thrown' + where + '.').split('\n')); return []; }
    if (!e) no('Expected an exception ' + (wild === null ? '' : 'with message like \'' + wild + '\' ') + 'to be thrown,' + why + ' but no exception was thrown.');
    if (wild !== null && !wildRe(wild).test(msg)) no.apply(null, ('Expected an exception with message like \'' + wild + '\' to be thrown,' + why + ' but the message was \'' + msg + '\'.' + where).split('\n'));
    return [];
  }

  /* ── Mock ── a stand-in for a command, for as long as the test or the block it's in */
  pdef9('Mock', { pos: ['CommandName', 'MockWith'], named: ['ParameterFilter', 'ModuleName', 'RemoveParameterType', 'RemoveParameterValidation'], sw: ['Verifiable'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), P = ctx.pc.pest9, n = cell(b.CommandName), l = low(ALIAS[low(n)] || n), e; if (!P) return [{ _host: MISSING }]; if (P.phase !== 'run') throw err9(ctx, el, 'RuntimeException', '(On the practice PC, a Mock goes in a test or in BeforeAll or BeforeEach, not straight in a Describe.)'); if (b.ModuleName !== undefined) return [{ _host: MISSING }];
    if (!CMDLETS[l] && !ctx.scope.get('function:' + l) && !auto6(l, ctx, el) && !NATIVE.test(l)) { e = err9(ctx, el, 'CommandNotFoundException', 'Could not find Command ' + n); throw e; }
    last9(P.frames).mocks.push({ cmd: l, sb: b.MockWith && b.MockWith.k === 'sb' ? b.MockWith : null, only: b.ParameterFilter && b.ParameterFilter.k === 'sb' ? b.ParameterFilter : null, scope: ctx.scope, src: ctx.src, file: ctx.file, at: (ctx.file || '') + ':' + line9(ctx.src, el.at) }); return [];
  });
  function mocks9(P, l) { var out = [], i; for (i = P.frames.length - 1; i >= 0; i--) out = out.concat(P.frames[i].mocks.filter(function (m) { return m.cmd === l; }).reverse()); return out.filter(function (m) { return m.only; }).concat(out.filter(function (m) { return !m.only; })); }
  /* What a command was called with, by the names of its settings. */
  function given9(el, ctx, l, input) {
    var fn = ctx.scope.get('function:' + l), c = CMDLETS[l], b, o = {}, st; if (fn) { st = { k: 'grab9' }; fnWas9({ k: 'sb', body: [st], params: fn.params || (fn.body[0] && fn.body[0].k === 'param' ? fn.body[0].params : []), full: fn.full, file: fn.file, name: fn.name }, el, ctx, input); (fn.params || (fn.body[0] && fn.body[0].params) || []).forEach(function (p) { o[p.v] = st.got[low(p.v)]; }); o._given = el.args.filter(function (a) { return a.p !== undefined; }).length; return o; }
    el.who = c ? c.name : el.name; if (!c || !c.spec) return o; b = bind(el, c.spec, ctx); keys(b).forEach(function (k) { if (k !== '_pos' && b[k] !== undefined) o[k] = b[k]; }); return o;
  }
  function asks9(sb, m, vars, ctx) { var k = new Ctx(ctx.pc, new Scope(m.scope), m.src, m.file); k.tries = 1; k.in6 = true; keys(vars).forEach(function (n) { if (n !== '_given') k.scope.set(n, vars[n]); }); return truthy(one(runStmts(sb.body, k))); }
  function mock9(l, el, ctx, input) {
    var P = ctx.pc.pest9, ms, vars, hit, k, r; if (!P || P.phase !== 'run' || !P.frames.length) return null; ms = mocks9(P, l); if (!ms.length) return null; el = once7(el, ctx); vars = given9(el, ctx, l, input);
    hit = ms.filter(function (m) { return !m.only || asks9(m.only, m, vars, ctx); })[0]; if (!hit) return null;
    P.calls.push({ cmd: l, vars: vars, frames: P.frames.slice(), scope: hit.scope, src: hit.src, file: hit.file, at: hit.at }); if (!hit.sb) return [];
    if (hit.sb.body[0] && hit.sb.body[0].k === 'param') return fnWas9({ k: 'sb', body: hit.sb.body, params: hit.sb.body[0].params, full: hit.src, file: hit.file, name: el.name }, el, ctx, input);
    k = new Ctx(ctx.pc, new Scope(hit.scope), hit.src, hit.file); k.tries = 1; k.in6 = true; keys(vars).forEach(function (n) { if (n !== '_given') k.scope.set(n, vars[n]); }); if (input) k.scope.set('input', input);
    ctx.pc.held = (ctx.pc.held || 0) + 1; try { runBody(hit.sb.body, k); } catch (e) { if (!(e instanceof Ret)) throw e; } finally { ctx.pc.held--; } r = k.items; return r;
  }
  function invoked9(el, ctx, b, not, name) {
    var P = ctx.pc.pest9, n = cell(name), l = low(ALIAS[low(n)] || n), times = b.Times === undefined ? 1 : num(b.Times), exact = !!b.Exactly || times === 0 && b.Times !== undefined, fr, at, i, all, hits, ok, plural = function (k) { return k + (k === 1 ? ' time' : ' times'); }, show, lines, s = b.Scope === undefined ? null : low(cell(b.Scope)), c = CMDLETS[l] ? CMDLETS[l].name : n;
    if (!P || P.phase !== 'run') return [{ _host: MISSING }]; if (!mocks9(P, l).length) throw err9(ctx, el, 'RuntimeException', 'Should -Invoke: Could not find Mock for command ' + n + ' in script scope. Was the mock defined? Did you use the same -ModuleName as on the Mock? When using InModuleScope are InModuleScope, Mock and Should -Invoke using the same -ModuleName?');
    fr = P.frames; at = last9(fr); if (s && s !== 'it') for (i = fr.length - 1; i >= 0; i--) if (/^\d+$/.test(s) ? fr.length - 1 - i === +s : low(fr[i].of.kind) === s) { at = fr[i]; break; }
    all = P.calls.filter(function (x) { return x.cmd === l && x.frames.indexOf(at) >= 0; }); hits = all.filter(function (x) { return !b.ParameterFilter || asks9(b.ParameterFilter, { scope: ctx.scope, src: ctx.src, file: ctx.file }, x.vars, ctx); });
    ok = not ? b.Times === undefined ? !hits.length : exact ? hits.length !== times : hits.length < times : exact ? hits.length === times : hits.length >= times; if (ok) return [];
    show = function (x) { return '  ' + (hits.indexOf(x) >= 0 ? '[*] ' : '[ ] ') + c + keys(x.vars).filter(function (k) { return k !== '_given' && x.vars[k] !== null && x.vars[k] !== undefined && x.vars[k] !== false; }).sort().map(function (k) { var v = x.vars[k]; return ' -' + k + ' ' + (v && v._hash ? '@{' + hashKeys(v).map(function (h) { return h + '=' + fmt9(v[low(h)]); }).join('; ') + '}' : v && v.k === 'sb' ? '{' + v.src + '}' : fmt9(v)); }).join('') + ' from ' + x.at; };
    lines = [not ? 'Expected ' + c + ' not to be called' + (b.Times === undefined ? '' : exact ? ' exactly ' + plural(times) : ' ' + plural(times) + ' or more') + ',' + because9(b) + ' but it was called ' + plural(hits.length) : 'Expected ' + c + ' to be called ' + (exact ? plural(times) + ' exactly' : 'at least ' + plural(times)) + ',' + because9(b) + ' but was called ' + plural(hits.length), 'Performed invocations:'].concat(all.length ? all.map(show) : ['  <none>']); no9(ctx, el, lines);
  }

  /* ── advice: PSScriptAnalyzer 1.25.0 ── It reads a script and never runs it. Of its rules, the ones a script here is likeliest to meet,
     each a function that says what it found: find(at, length, message). */
  var PSSAV9 = '1.25.0', DIAG9 = 'Microsoft.Windows.PowerShell.ScriptAnalyzer.Generic.DiagnosticRecord';
  MODS.pssa = ['Cmdlet', 'PSScriptAnalyzer', PSSAV9];
  var foldTo9 = function (t, w) { var out = [], cur = ''; String(t).split(' ').forEach(function (x) { while (x.length > w) { if (cur) { out.push(cur); cur = ''; } out.push(x.slice(0, w)); x = x.slice(w); } if (cur && (cur + ' ' + x).length > w) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }); out.push(cur); return out; };
  TYPES[DIAG9] = { custom: function (list) {
    var cols = [['RuleName', 35], ['Severity', 12], ['ScriptName', 10], ['Line', 5], ['Message', WRAP - 66]], row = function (v) { var c = v.map(function (x, j) { return foldTo9(x, cols[j][1]); }), n = Math.max.apply(null, c.map(function (x) { return x.length; })), out = [], i; for (i = 0; i < n; i++) out.push(c.map(function (x, j) { return pad(x[i] || '', cols[j][1]); }).join(' ').replace(/\s+$/, '')); return out.join('\n'); };
    return '\n' + row(cols.map(function (c) { return c[0]; })) + '\n' + row(cols.map(function (c) { return new Array(c[0].length + 1).join('-'); })) + '\n' + list.map(function (o) { return row([o.p.RuleName, cell(o.p.Severity), o.p.ScriptName || '', String(o.p.Line), o.p.Message]); }).join('\n') + '\n\n';
  }, table: [['RuleName', 35, '', 'RuleName'], ['Severity', 12, '', 'Severity'], ['ScriptName', 10, '', 'ScriptName'], ['Line', 5, '', 'Line'], ['Message', null, '', 'Message']], list: ['RuleName', 'Severity', 'Line', 'Column', 'Message'] };
  /* Every part of a script, with what it's inside. */
  function walk9(x, fn, up) {
    if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(function (y) { walk9(y, fn, up); }); if (x.k) { fn(x, up); up = [x].concat(up); }
    keys(x).forEach(function (k) { if (k !== 'whole' && k !== 'full' && k !== 'src') walk9(x[k], fn, up); });
  }
  var words9 = function (t) { var o = {}; t.split(' ').forEach(function (v) { o[low(v)] = true; }); return o; };
  /* Variables PowerShell makes: the ones it doesn't mind a job using, the ones nothing can change, and the ones it's unwise to. */
  var AUTO9 = words9('this _ psitem true false null args input matches error host psscriptroot pscommandpath psversiontable pwd lastexitcode executioncontext myinvocation ? foreach switch pscmdlet psboundparameters ofs erroractionpreference warningpreference verbosepreference debugpreference progresspreference informationpreference confirmpreference whatifpreference psdefaultparametervalues psemailserver outputencoding nestedpromptlevel stacktrace errorview formatenumerationlimit maximumhistorycount maximumaliascount maximumdrivecount maximumerrorcount maximumfunctioncount maximumvariablecount logcommandhealthevent'),
    FIXED9 = words9('? true false host psculture error executioncontext home pid psedition pshome psuiculture psversiontable shellid'), CORE9 = words9('islinux ismacos iswindows iscoreclr'),
    UNWISE9 = words9('_ args event eventargs eventsubscriber foreach input matches myinvocation nestedpromptlevel profile psboundparameters pscmdlet pscommandpath psitem psscriptroot pssenderinfo pwd sender stacktrace this psdebugcontext consolefilename');
  /* Commands of PowerShell's own that the practice PC hasn't got: the analyzer won't have a function named after them either. */
  var OWN9 = words9('get-cimassociatedinstance get-cimclass get-cimsession invoke-cimmethod new-ciminstance new-cimsession new-cimsessionoption register-cimindicationevent remove-ciminstance remove-cimsession set-ciminstance new-winevent clear-itemproperty copy-itemproperty move-itemproperty remove-service rename-itemproperty set-timezone get-cmsmessage get-pfxcertificate new-filecatalog protect-cmsmessage test-filecatalog unprotect-cmsmessage convertfrom-sddlstring convertfrom-markdown convertfrom-stringdata debug-runspace disable-psbreakpoint disable-runspacedebug enable-psbreakpoint enable-runspacedebug export-formatdata export-pssession format-hex get-event get-eventsubscriber get-formatdata get-markdownoption get-psbreakpoint get-pscallstack get-runspace get-runspacedebug get-tracesource get-typedata get-uptime import-localizeddata import-powershelldatafile import-pssession new-event new-guid new-temporaryfile register-engineevent register-objectevent remove-alias remove-event remove-psbreakpoint remove-typedata select-xml send-mailmessage set-markdownoption set-psbreakpoint set-tracesource show-markdown test-json trace-command unblock-file unregister-event update-formatdata update-typedata wait-debugger wait-event connect-wsman disable-wsmancredssp disconnect-wsman enable-wsmancredssp get-wsmancredssp get-wsmaninstance invoke-wsmanaction new-wsmaninstance new-wsmansessionoption remove-wsmaninstance set-wsmaninstance set-wsmanquickconfig test-wsman find-package find-packageprovider get-package get-packageprovider get-packagesource import-packageprovider install-package install-packageprovider register-packagesource save-package set-packagesource uninstall-package unregister-packagesource find-command find-rolecapability find-script get-installedscript install-script new-scriptfileinfo publish-script save-module save-script test-scriptfileinfo uninstall-module uninstall-script update-script update-scriptfileinfo configuration get-dscresource new-dscchecksum node throwerror writefile write-log disable-pstrace enable-pstrace get-logproperties set-logproperties psconsolehostreadline get-psreadlinekeyhandler get-psreadlineoption remove-psreadlinekeyhandler set-psreadlinekeyhandler set-psreadlineoption add-history connect-pssession debug-job disable-psremoting disable-pssessionconfiguration disconnect-pssession enable-psremoting enable-pssessionconfiguration enter-pshostprocess exit-pshostprocess get-experimentalfeature get-pshostprocessinfo get-pssessioncapability get-pssessionconfiguration new-psrolecapabilityfile new-pssessionconfigurationfile new-pssessionoption new-pstransportoption receive-pssession register-argumentcompleter register-pssessionconfiguration set-psdebug set-pssessionconfiguration set-strictmode test-pssessionconfigurationfile unregister-pssessionconfiguration'), NOTOWN9 = words9('clear-host help mkdir get-volume get-netipconfiguration get-netadapter enable-netadapter disable-netadapter test-netconnection resolve-dnsname clear-dnsclientcache get-smbmapping new-smbmapping get-printer get-printjob remove-printjob get-scheduledtask get-scheduledtaskinfo disable-scheduledtask enable-scheduledtask start-scheduledtask register-scheduledtask unregister-scheduledtask new-scheduledtaskaction new-scheduledtasktrigger set-scheduledtask get-eventlog clear-eventlog write-eventlog new-eventlog show-eventlog get-hotfix get-computerrestorepoint checkpoint-computer restore-computer enable-computerrestore disable-computerrestore get-mpcomputerstatus update-mpsignature start-mpscan get-mpthreatdetection get-mpthreat remove-mpthreat start-mpwdoscan get-mppreference set-mppreference add-mppreference remove-mppreference get-netfirewallprofile set-netfirewallprofile get-netconnectionprofile set-netconnectionprofile get-netfirewallrule enable-netfirewallrule disable-netfirewallrule new-netfirewallrule set-netfirewallrule remove-netfirewallrule get-bitlockervolume suspend-bitlocker resume-bitlocker enable-bitlocker disable-bitlocker add-bitlockerkeyprotector remove-bitlockerkeyprotector backup-bitlockerkeyprotector backuptoaad-bitlockerkeyprotector unlock-bitlocker lock-bitlocker get-physicaldisk get-storagereliabilitycounter add-computer out-gridview out-printer get-clipboard set-clipboard get-error get-wmiobject new-scheduledtasksettingsset new-scheduledtaskprincipal new-selfsignedcertificate');
  var paramsOf9 = function (f) { var b = f.sb ? f.sb.body : f, p = b.filter(function (x) { return x.k === 'param'; })[0]; return { list: f.params || p && p.params || [], block: p || null }; };
  var ONE9 = words9('news series windows alias atlas gas yes bonus chaos cosmos plus census corpus focus nexus radius virus species pancreas christmas texas'), MANY9 = words9('people men women children mice feet teeth geese lice oxen indices cacti dice bacteria phenomena metadata criteria lens bias canvas menus gurus');
  var plural9 = function (n) { var w = (n.match(/[A-Z]?[a-z]+$/) || [n])[0], l = low(w); return !!MANY9[l] || /s$/.test(w) && !/(ss|us|is)$/.test(l) && !ONE9[l]; };
  /* The names used in part of a script: its variables, what's splatted, and one that's only added to. */
  var used9 = function (tree, only) {
    var u = {}, put = function (v) { u[low(v).replace(/^(script|local|global|using):/, '')] = true; };
    walk9(tree, function (x, up) {
      if (only && !only(up)) return;
      if (x.k === 'var') put(x.v); if (x.k === 'set' && (x.op || only)) put(x.v);
      if (x.k === 'cmd') { x.args.forEach(function (a) { if (a.splat) put(a.splat); }); if (!only && low(x.name) === 'get-variable') x.args.forEach(function (a) { if (a.v && a.v.k === 'str') put(a.v.v); }); }
    }, []); return u;
  };
  var within9 = function (x) { return x.up.filter(function (y) { return y.k === 'sb'; })[0] || null; };
  /* In a function's own code, or in a block that Where-Object or ForEach-Object runs for it: not in a job's, nor another function's. */
  var near9 = function (up) { return up.every(function (y, j) { return y.k !== 'sb' || up[j + 1] && up[j + 1].k === 'cmd' && /^(where|foreach)-object$/i.test(up[j + 1].name); }); };
  /* What type a value is, when that's plain from the script alone: null if it isn't. */
  var KINDS9 = { string: 'System.String', int: 'System.Int32', int32: 'System.Int32', long: 'System.Int64', int64: 'System.Int64', double: 'System.Double', decimal: 'System.Decimal', bool: 'System.Boolean', boolean: 'System.Boolean', switch: 'System.Management.Automation.SwitchParameter', datetime: 'System.DateTime', timespan: 'System.TimeSpan', version: 'System.Version', hashtable: 'System.Collections.Hashtable', array: 'System.Array', char: 'System.Char', byte: 'System.Byte', guid: 'System.Guid', xml: 'System.Xml.XmlDocument', regex: 'System.Text.RegularExpressions.Regex', object: 'System.Object', pscredential: 'System.Management.Automation.PSCredential', securestring: 'System.Security.SecureString', ordered: 'System.Collections.Specialized.OrderedDictionary', scriptblock: 'System.Management.Automation.ScriptBlock' },
    STATIC9 = { 'environment.username': 'string', 'environment.machinename': 'string', 'math.pi': 'double', 'int.maxvalue': 'int', 'int.minvalue': 'int', 'datetime.now': 'datetime', 'datetime.today': 'datetime', 'string.empty': 'string', 'guid.newguid': 'guid' };
  var kind9 = function (a, t, many) { t = low(t).replace(/^system\./, ''); var c = a.classes[t]; return c ? c + (many ? '[]' : '') : KINDS9[t] ? KINDS9[t] + (many ? '[]' : '') : null; };
  function type9(e, a, home, at) {
    var v, t, l, i, w, g; if (!e) return null;
    switch (e.k) {
      case 'str': case 'xstr': return KINDS9.string;
      case 'num': return Math.floor(e.v) !== e.v ? KINDS9.double : Math.abs(e.v) <= 2147483647 ? KINDS9.int : KINDS9.long;
      case 'not': return KINDS9.bool; case 'bin': return /^(and|or|xor)$/.test(e.op) ? KINDS9.bool : null; case 'hash': return KINDS9.hashtable; case 'arr': case 'asub': return KINDS9.array; case 'sb': return KINDS9.scriptblock;
      case 'cast': return kind9(a, e.t, e.many);
      case 'static': t = low(e.t).replace(/^system\./, ''); return low(e.name) === 'new' ? a.classes[t] ? null : kind9(a, e.t) : STATIC9[t + '.' + low(e.name)] ? KINDS9[STATIC9[t + '.' + low(e.name)]] : null;
      case 'paren': return e.p.length === 1 && e.p[0].k === 'expr' ? type9(e.p[0].e, a, home, at) : null;
      case 'sub': return e.body.length === 1 && e.body[0].k === 'pipe' && e.body[0].els.length === 1 && e.body[0].els[0].k === 'expr' ? type9(e.body[0].els[0].e, a, home, at) : null;
      case 'var': break; default: return null;
    }
    v = low(e.v); if (v === 'true' || v === 'false') return KINDS9.bool; if (v === 'null' || /:/.test(v)) return null;
    /* a variable: whatever was put in it last. Something put there only sometimes has to agree with what was there before. */
    l = a.puts.filter(function (x) { return x.name === v && x.home === home && x.at < at; }); t = undefined;
    for (i = l.length - 1; i >= 0; i--) { w = l[i].type; if (w === undefined) { l[i].type = null; w = l[i].type = l[i].e ? type9(l[i].e, a, home, l[i].at) : null; } if (l[i].t) w = l[i].t; if (l[i].step) w = i ? undefined : KINDS9.int; if (w === null) return null; if (w !== undefined) { if (t !== undefined && t !== w) return null; t = w; } if (l[i].sure && !l[i].step) return t; if ((g = l[i].grp) && (g.k === 'try' ? g.catches.length : g.els) && l.filter(function (z) { return z.grp === g; }).length > (g.arms || g.catches).length && l.slice(i).filter(function (z) { return z.grp === g; }).length > (g.arms || g.catches).length) return t; }
    return null;
  }
  var RULES9 = {
    PSAvoidUsingCmdletAliases: ['Warning', 'Avoid Using Cmdlet Aliases or omitting the \'Get-\' prefix.', function (a, find) { a.cmds.forEach(function (c) { var full = ALIAS[low(c.name)]; if (c.ne || !full || a.own[low(c.name)]) return; full = full === 'help' ? full : (CMDLETS[low(full)] || {}).name || full; find(c.nat, c.name.length, '\'' + c.name + '\' is an alias of \'' + full + '\'. Alias can introduce possible problems and make scripts hard to maintain. Please consider changing alias to its full content.', full); }); }],
    PSAvoidUsingWriteHost: ['Warning', 'Avoid Using Write-Host', function (a, find) { a.cmds.forEach(function (c) { if (a.full(c) !== 'write-host' || c.up.some(function (f) { return f.k === 'function' && /^show-/i.test(f.name); })) return; find(c.at, c.end - c.at, (a.file ? 'File \'' + a.file + '\'' : 'Script definition') + ' uses Write-Host. Avoid using Write-Host because it might not work in all hosts, does not work when there is no host, and (prior to PS 5.0) cannot be suppressed, captured, or redirected. Instead, use Write-Output, Write-Verbose, or Write-Information.'); }); }],
    PSAvoidUsingEmptyCatchBlock: ['Warning', 'Avoid Using Empty Catch Block', function (a, find) { a.all('try').forEach(function (t) { t.catches.forEach(function (c) { if (!c.length) find(c.at, c.end - c.at, 'Empty catch block is used. Please use Write-Error or throw statements in catch blocks.'); }); }); }],
    PSAvoidUsingInvokeExpression: ['Warning', 'Avoid Using Invoke-Expression', function (a, find) { a.cmds.forEach(function (c) { if (a.full(c) === 'invoke-expression') find(c.at, c.end - c.at, 'Invoke-Expression is used. Please remove Invoke-Expression from script and find other options instead.'); }); }],
    PSUseApprovedVerbs: ['Warning', 'Cmdlet Verbs', function (a, find) { a.fns.forEach(function (f) { var v = f.name.split('-'); if (v.length > 1 && !verbs6.some(function (x) { return low(x[0]) === low(v[0]); })) find(f.nat, f.name.length, 'The cmdlet \'' + f.name + '\' uses an unapproved verb.'); }); }],
    PSUseSingularNouns: ['Warning', 'Cmdlet Singular Noun', function (a, find) { a.fns.forEach(function (f) { var v = f.name.split('-'); if (v.length > 1 && plural9(v[1])) find(f.nat, f.name.length, 'The cmdlet \'' + f.name + '\' uses a plural noun. A singular noun should be used instead.'); }); }],
    PSUseDeclaredVarsMoreThanAssignments: ['Warning', 'Extra Variables', function (a, find) {      // each block of code on its own: what's put in a variable inside { } is only looked for inside it
      var done = []; a.all('set').forEach(function (x) { var b = within9(x), v = low(x.v), par = paramsOf9(b ? b.body : a.tree).list.concat(x.up.reduce(function (l, y) { return l.concat(y.k === 'function' && y.sb === b && y.params || []); }, [])); if (x.op || x.far || /:/.test(v) || AUTO9[v] || par.some(function (p) { return low(p.v) === v; }) || done.some(function (d) { return d[0] === b && d[1] === v; })) return; done.push([b, v]); if (!used9(b ? b.body : a.tree)[v]) find(x.at, x.vat - x.at + x.v.length + 1, 'The variable \'' + x.v + '\' is assigned but never used.'); });
    }],
    PSReviewUnusedParameter: ['Warning', 'ReviewUnusedParameter', function (a, find) {
      a.fns.concat([a.tree]).forEach(function (f) {
        var body = f.sb ? f.sb.body : f, u = used9(body, near9), pr = used9(body.filter(function (x) { return x.k === 'part6' && x.name === 'process'; })); if (u.psboundparameters) return;
        paramsOf9(f).list.forEach(function (x) { if (!u[low(x.v)] && !(x.pipe && (pr._ || pr.psitem))) find(x.at, x.v.length + 1, 'The parameter \'' + x.v + '\' has been declared but not used.'); });
      });
    }],
    PSPossibleIncorrectComparisonWithNull: ['Warning', 'Null Comparison', function (a, find) {      // it doesn't look inside a block given to a command, such as ForEach-Object's
      a.all('cmp').forEach(function (x) {
        if (!/^(eq|ne)$/.test(x.op) || x.r.k !== 'var' || low(x.r.v) !== 'null' || x.l.k === 'var' && low(x.l.v) === 'null' || x.up.some(function (y, j) { return y.k === 'sb' && !(x.up[j + 1] && /^(function|class)$/.test(x.up[j + 1].k)); })) return;
        var t = type9(x.l, a, within9(x), x.at); if (!t || /(\[\]|\.Array)$/.test(t)) find(x.at, x.end - x.at, '$null should be on the left side of equality comparisons.');
      });
    }],
    PSUseShouldProcessForStateChangingFunctions: ['Warning', 'Use ShouldProcess For State Changing Functions', function (a, find) { a.fns.forEach(function (f) { var p = paramsOf9(f).block; if (/^(new|set|remove|start|stop|restart|reset|update)-/i.test(f.name) && !(p && /SupportsShouldProcess(?!\s*=\s*\$false)/i.test(p.bind || ''))) find(f.nat, f.name.length, 'Function \'' + f.name + '\' has verb that could change system state. Therefore, the function has to support \'ShouldProcess\'.'); }); }],
    PSUseUsingScopeModifierInNewRunspaces: ['Warning', 'Use \'Using:\' scope modifier in RunSpace ScriptBlocks', function (a, find) {
      var kept = {};
      a.cmds.forEach(function (c) {
        var n = a.full(c), has = function (r) { for (var j = 0; j < c.args.length; j++) if (c.args[j].p && r.test(c.args[j].p)) return { v: c.args[j].colon ? c.args[j].v : (c.args[j + 1] || {}).v }; return null; }, par = n === 'foreach-object' && has(/^pa/i), ses = n === 'invoke-command' && has(/^se/i), own;
        if (!(/^start-(thread)?job$/.test(n) || par || ses || n === 'invoke-command' && has(/^(co|cn)/i))) return;
        own = ses && ses.v && ses.v.k === 'var' ? kept[low(ses.v.v)] = kept[low(ses.v.v)] || {} : {};
        c.args.forEach(function (g) {
          if (!g.v || g.v.k !== 'sb' || par && par.v !== g.v) return; var until = Infinity, seen = [];
          walk9(g.v.body, function (x) { if (x.k === 'set' && !x.step) { own[low(x.v)] = true; until = Math.min(until, x.at); } if (x.k === 'foreach') seen.push([x.at + a.src.slice(x.at).indexOf('$'), x.v]); if (x.k === 'param') x.params.forEach(function (p) { seen.push([p.at, p.v]); }); if (x.k === 'set' && x.step) seen.push([x.at + a.src.slice(x.at).indexOf('$'), x.v]); if (x.k === 'var' && x.at !== undefined) seen.push([x.at, x.v]); }, []);
          /* (the real one stops looking once something has been put in a variable) */
          seen.forEach(function (x) { if (x[0] < until && !/^using:/i.test(x[1]) && !own[low(x[1])] && !AUTO9[low(x[1])]) find(x[0], x[1].length + 1, 'The variable \'$' + x[1] + '\' is not declared within this ScriptBlock, and is missing the \'Using:\' scope modifier.'); });
        });
      });
    }],
    PSAvoidUsingPlainTextForPassword: ['Warning', 'Avoid Using Plain Text For Password Parameter', function (a, find) { a.fns.concat([a.tree]).forEach(function (f) { paramsOf9(f).list.forEach(function (x) { if (/password|passphrase|cred/i.test(x.v) && (!x.t || /^(system\.)?(string|object)$/.test(x.t))) find(x.from, x.at - x.from + x.v.length + 1, 'Parameter \'$' + x.v + '\' should not use String type but either SecureString or PSCredential, otherwise it increases the chance to expose this sensitive information.'); }); }); }],
    PSUsePSCredentialType: ['Warning', 'Use PSCredential type.', function (a, find) { a.fns.concat([a.tree]).forEach(function (f) { paramsOf9(f).list.forEach(function (x) { if (low(x.v) === 'credential' && !/pscredential$/.test(x.t || '')) find(x.from, x.at - x.from + x.v.length + 1, 'The Credential parameter ' + (f.sb ? 'in \'' + f.name + '\'' : 'found in the script block') + ' must be of type PSCredential. For PowerShell 4.0 and earlier' + (f.sb ? ',' : '') + ' please define a credential transformation attribute, e.g. [System.Management.Automation.Credential()], after the PSCredential type attribute.'); }); }); }],
    PSAvoidUsingUsernameAndPasswordParams: ['Error', 'Avoid Using Username and Password Parameters', function (a, find) {
      a.fns.forEach(function (f) {
        var l = paramsOf9(f).list, who = l.filter(function (x) { return /user/i.test(x.v); })[0], pw = l.filter(function (x) { return /password|passphrase/i.test(x.v) && (!x.t || /^(system\.)?(string|object)$/.test(x.t)); })[0], one, two; if (!who || !pw) return; one = who.at < pw.at ? who : pw; two = one === who ? pw : who;
        find(one.from, two.at + two.v.length + 1 - one.from, 'Function \'' + f.name + '\' has both Username and Password parameters. Either set the type of the Password parameter to SecureString or replace the Username and Password parameters with a Credential parameter of type PSCredential. If using a Credential parameter in PowerShell 4.0 or earlier, please define a credential transformation attribute after the PSCredential type attribute.');
      });
    }],
    PSUseProcessBlockForPipelineCommand: ['Warning', 'Use process block for command that accepts input from pipeline.', function (a, find) { a.fns.forEach(function (f) { if (f.sb.body.some(function (x) { return x.k === 'part6' && x.name === 'process'; })) return; paramsOf9(f).list.forEach(function (x) { if (x.pipe || x.byProp) find(x.at, x.v.length + 1, 'Command accepts pipeline input but has not defined a process block.'); }); }); }],
    PSAvoidDefaultValueSwitchParameter: ['Warning', 'Switch Parameters Should Not Default To True', function (a, find) { a.fns.concat([a.tree]).forEach(function (f) { paramsOf9(f).list.forEach(function (x) { if (x.t === 'switch' && x.def && x.def.k === 'var' && low(x.def.v) === 'true') find(x.from, x.at - x.from + x.v.length + 1, (a.file ? 'File \'' + a.file + '\'' : 'Script definition') + ' has a switch parameter default to true.'); }); }); }],
    PSAvoidDefaultValueForMandatoryParameter: ['Warning', 'Avoid Default Value For Mandatory Parameter', function (a, find) { a.fns.concat([a.tree]).forEach(function (f) { paramsOf9(f).list.forEach(function (x) { if (x.must && x.def) find(x.at, x.v.length + 1, 'Mandatory Parameter \'' + x.v + '\' is initialized in the Param block. To fix a violation of this rule, please leave it uninitialized.'); }); }); }],
    PSAvoidAssignmentToAutomaticVariable: ['Warning', 'Changing automatic variables might have undesired side effects', function (a, find) {
      var say = function (v, at) { var l = low(v), why = FIXED9[l] ? 'The Variable \'' + v + '\' cannot be assigned since it is a readonly automatic variable that is built into PowerShell, please use a different name.' : CORE9[l] ? 'Starting from PowerShell 6.0, the Variable \'' + v + '\' cannot be assigned any more since it is a readonly automatic variable that is built into PowerShell, please use a different name.' : UNWISE9[l] ? 'The Variable \'' + v + '\' is an automatic variable that is built into PowerShell, assigning to it might have undesired side effects. If assignment is not by design, please use a different name.' : ''; if (why) find(at, v.length + 1, why, undefined, UNWISE9[l] ? 'Warning' : 'Error'); };
      a.all('set').forEach(function (x) { if (!x.t && !x.far && !x.step) say(x.v, x.at); }); a.all('foreach').forEach(function (x) { say(x.v, x.at + a.src.slice(x.at).indexOf('$')); });
      a.fns.concat([a.tree]).forEach(function (f) { paramsOf9(f).list.forEach(function (x) { say(x.v, x.at); }); });
    }],
    PSPossibleIncorrectUsageOfAssignmentOperator: ['Information', '\'=\' is not an assignment operator. Did you mean the equality operator \'-eq\'?', function (a, find) {
      a.all('if').concat(a.all('while'), a.all('do')).forEach(function (x) {
        (x.arms ? x.arms.map(function (y) { return y.cond; }) : [x.cond]).forEach(function (c) {
          var hit = null, cmd = false, first; if (c.length === 1 && c[0].k === 'expr' && c[0].e.k === 'paren') return;      // a second pair of brackets says that it's meant
          walk9(c, function (y) { if (!hit && (y.k === 'set' || y.k === 'put') && !y.step) hit = y; }, []); if (!hit) return;
          walk9(hit.val, function (y) { if (y.k === 'cmd') { cmd = true; first = first || y; } }, []); var twice = first && first.name === '=', at = hit.at + a.src.slice(hit.at).search(/[-+*\/%]?=/);
          if (!cmd || twice) find(at, a.src.charAt(at) === '=' ? 1 : 2, 'Did you mean to use the assignment operator \'=\'? The equality operator in PowerShell is \'eq\'.', undefined, twice || low(hit.v || '') === 'null' ? 'Warning' : 'Information');
        });
      });
    }],
    PSPossibleIncorrectUsageOfRedirectionOperator: ['Warning', '\'>\' is not a comparison operator. Use  \'-gt\' (greater than) or \'-ge\' (greater or equal).', function (a, find) { a.all('if').forEach(function (x) { x.arms.forEach(function (y) { if (y.cond.redirect) find(y.cond.redirect.at, 1, 'Did you mean to use the redirection operator \'>\'? The comparison operators in PowerShell are \'-gt\' (greater than) or \'-ge\' (greater or equal).'); }); }); }],
    PSAvoidUsingWMICmdlet: ['Warning', 'Avoid Using Get-WMIObject, Remove-WMIObject, Invoke-WmiMethod, Register-WmiEvent, Set-WmiInstance', function (a, find) { a.cmds.forEach(function (c) { if (/^(get-wmiobject|remove-wmiobject|invoke-wmimethod|register-wmievent|set-wmiinstance)$/i.test(c.name)) find(c.at, c.end - c.at, (a.file ? 'File \'' + a.file + '\'' : 'Script definition') + ' uses WMI cmdlet. For PowerShell 3.0 and above, use CIM cmdlet which perform the same tasks as the WMI cmdlets. The CIM cmdlets comply with WS-Management (WSMan) standards and with the Common Information Model (CIM) standard, which enables the cmdlets to use the same techniques to manage Windows computers and those running other operating systems.'); }); }],
    PSAvoidOverwritingBuiltInCmdlets: ['Warning', 'Avoid overwriting built in cmdlets', function (a, find) { a.fns.forEach(function (f) { var n = low(f.name); if (OWN9[n] || CMDLETS[n] && !NOTOWN9[n]) find(f.at, f.end - f.at, '\'' + f.name + '\' is a cmdlet that is included with PowerShell (version core-6.1.0-windows) whose definition should not be overridden'); }); }],
    PSUseOutputTypeCorrectly: ['Information', 'Use OutputType Correctly', function (a, find) {
      a.fns.forEach(function (f) {
        var p = paramsOf9(f).block; if (!p || p.bind === undefined) return; var said = (p.gives || []).map(function (t) { return kind9(a, t.replace('[]', ''), /\[\]$/.test(t)) || t; });
        var look = function (els, at, from) { if (els && els.length === 1 && els[0].k === 'expr' && els[0].e.k === 'sub' && els[0].e.body.length === 1 && els[0].e.body[0].k === 'pipe') return look(els[0].e.body[0].els, at); if (!els || els.length !== 1 || els[0].k !== 'expr') return; var t = type9(els[0].e, a, f.sb, at); if (t && said.indexOf(t) < 0) find(from === undefined ? els[0].at : from, (els[0].end || els[0].at + 1) - (from === undefined ? els[0].at : from), 'The cmdlet \'' + f.name + '\' returns an object of type \'' + t + '\' but this type is not declared in the OutputType attribute.'); };
        (function each(list) { (list || []).forEach(function (x) { if (x.k === 'pipe') look(x.els, x.at); else if (x.k === 'return') look(x.val, x.at, x.at); else if (/^(part6|foreach|while|do|for|try)$/.test(x.k)) { each(x.body); (x.catches || []).forEach(function (c) { each(c.body || c); }); each(x.fin); } else if (/^(if|switch)$/.test(x.k)) { x.arms.forEach(function (y) { each(y.body); }); if (x.k === 'if') each(x.els); } }); })(f.sb.body);      // (the real one misses a switch's default too)
      });
    }],
    PSAvoidGlobalVars: ['Warning', 'No Global Variables', function (a, find) { a.all('var').concat(a.all('set')).forEach(function (x) { var g = x.k === 'set' ? x.far && /global/i.test(x.far[1]) : /^global:/i.test(x.v); if (g) find(x.k === 'set' ? x.vat : x.at, x.v.length + (x.k === 'set' ? 8 : 1), 'Found global variable \'global:' + x.v.replace(/^global:/i, '') + '\'.'); }); }],
    PSAvoidUsingComputerNameHardcoded: ['Error', 'Avoid Using ComputerName Hardcoded', function (a, find) { a.cmds.forEach(function (c) { c.args.forEach(function (g, j) { if (!g.p || !/^(cn|co\w*)$/i.test(g.p) || !/^(invoke-command|enter-pssession|new-pssession|get-ciminstance|test-connection|get-service|restart-computer|stop-computer)$/.test(a.full(c))) return; var v = g.colon ? g.v : (c.args[j + 1] || {}).v; if (v && v.k === 'str' && !/^(localhost|\.|127\.0\.0\.1|::1)$/i.test(v.v)) find(c.at, c.end - c.at, 'The ComputerName parameter of cmdlet \'' + c.name + '\' is hardcoded. This will expose sensitive information about the system if the script is shared.'); }); }); }],
    PSAvoidUsingConvertToSecureStringWithPlainText: ['Error', 'Avoid Using SecureString With Plain Text', function (a, find) { a.cmds.forEach(function (c) { if (a.full(c) === 'convertto-securestring' && c.args.some(function (g) { return g.p && /^asp/i.test(g.p); })) find(c.at, c.end - c.at, (a.file ? 'File \'' + a.file + '\'' : 'Script definition') + ' uses ConvertTo-SecureString with plaintext. This will expose secure information. Encrypted standard strings should be used instead.'); }); }],
    PSAvoidUsingPositionalParameters: ['Information', 'Avoid Using Positional Parameters', function (a, find) {
      a.cmds.forEach(function (c) { var n = a.full(c), d = CMDLETS[n], fn = a.own[n], sw = d ? ((d.spec || {}).sw || []).map(low).concat(['verbose', 'debug', 'whatif', 'confirm']) : fn ? paramsOf9(fn).list.filter(function (p) { return p.t === 'switch'; }).map(function (p) { return low(p.v); }) : null, count = 0, skip = false; if (!sw) return;
        c.args.forEach(function (g) { if (g.splat) return; if (g.p !== undefined) { skip = !g.colon && !sw.some(function (w) { return w.indexOf(low(g.p)) === 0; }); return; } if (skip) { skip = false; return; } count++; });
        if (count > 2 && n !== 'foreach-object') find(c.at, c.end - c.at, 'Cmdlet \'' + c.name + '\' has positional parameter. Please use named parameters instead of positional parameters when calling a command.'); });
    }],
    PSProvideCommentHelp: ['Information', 'Basic Comment Help', function (a, find) {
      var out = []; a.cmds.forEach(function (c) { if (a.full(c) === 'export-modulemember') walk9(c.args, function (x) { if (x.k === 'str') out.push(x.v); }, []); });
      a.fns.forEach(function (f) { if (out.some(function (w) { return low(w) === low(f.name); }) && !told6({ src: f.sb.src, above: f.whole.slice(0, f.at) })) find(f.nat, f.name.length, 'The cmdlet \'' + f.name + '\' does not have a help comment.'); });
    }],
    PSAvoidTrailingWhitespace: ['Information', 'Avoid trailing whitespace', function (a, find) { var at = 0; a.src.split('\n').forEach(function (l) { var m = /[ \t]+$/.exec(l); if (m) find(at + m.index, m[0].length, 'Line has trailing whitespace'); at += l.length + 1; }); }]
  };
  var RULEORDER9 = keys(RULES9).sort();
  var ABOUT9 = {      // each rule's description, in its own words
    PSAvoidAssignmentToAutomaticVariable: 'This automatic variable is built into PowerShell and readonly.',
    PSAvoidDefaultValueForMandatoryParameter: 'Mandatory parameter should not be initialized with a default value in the param block because this value will be ignored.. To fix a violation of this rule, please avoid initializing a value for the mandatory parameter in the param block.',
    PSAvoidDefaultValueSwitchParameter: 'Switch parameter should not default to true.',
    PSAvoidGlobalVars: 'Checks that global variables are not used. Global variables are strongly discouraged as they can cause errors across different systems.',
    PSAvoidOverwritingBuiltInCmdlets: 'Do not overwrite the definition of a cmdlet that is included with PowerShell',
    PSAvoidTrailingWhitespace: 'Each line should have no trailing whitespace.',
    PSAvoidUsingCmdletAliases: 'An alias is an alternate name or nickname for a cmdlet or for a command element, such as a function, script, file, or executable file. An implicit alias is also the omission of the \'Get-\' prefix for commands with this prefix. But when writing scripts that will potentially need to be maintained over time, either by the original author or another Windows PowerShell scripter, please consider using full cmdlet name instead of alias. Aliases can introduce these problems, readability, understandability and availability.',
    PSAvoidUsingComputerNameHardcoded: 'The ComputerName parameter of a cmdlet should not be hardcoded as this will expose sensitive information about the system.',
    PSAvoidUsingConvertToSecureStringWithPlainText: 'Using ConvertTo-SecureString with plain text will expose secure information.',
    PSAvoidUsingEmptyCatchBlock: 'Empty catch blocks are considered poor design decisions because if an error occurs in the try block, this error is simply swallowed and not acted upon. While this does not inherently cause problems, it can, so it should be avoided where possible. To fix a violation of this rule, use Write-Error or throw statements in catch blocks.',
    PSAvoidUsingInvokeExpression: 'The Invoke-Expression cmdlet evaluates or runs a specified string as a command and returns the results of the expression or command. It can be extraordinarily powerful so it is not that you want to never use it but you need to be very careful about using it.  In particular, you are probably on safe ground if the data only comes from the program itself.  If you include any data provided from the user - you need to protect yourself from Code Injection. To fix a violation of this rule, please remove Invoke-Expression from script and find other options instead.',
    PSAvoidUsingPlainTextForPassword: 'Password parameters that take in plaintext will expose passwords and compromise the security of your system.',
    PSAvoidUsingPositionalParameters: 'Readability and clarity should be the goal of any script we expect to maintain over time. When calling a command that takes parameters, where possible consider using named parameters as opposed to positional parameters. To fix a violation of this rule, please use named parameters instead of positional parameters when calling a command.',
    PSAvoidUsingUsernameAndPasswordParams: 'Functions should take in a Credential parameter of type PSCredential (with a Credential transformation attribute defined after it in PowerShell 4.0 or earlier) or set the Password parameter to type SecureString.',
    PSAvoidUsingWMICmdlet: 'Deprecated. Starting in Windows PowerShell 3.0, these cmdlets have been superseded by CIM cmdlets.',
    PSAvoidUsingWriteHost: 'Avoid using the Write-Host cmdlet. Instead, use Write-Output, Write-Verbose, or Write-Information. Because Write-Host is host-specific, its implementation might vary unpredictably. Also, prior to PowerShell 5.0, Write-Host did not write to a stream, so users cannot suppress it, capture its value, or redirect it.',
    PSPossibleIncorrectComparisonWithNull: 'Checks that $null is on the left side of any equality comparisons (eq, ne, ceq, cne, ieq, ine). When there is an array on the left side of a null equality comparison, PowerShell will check for a $null IN the array rather than if the array is null. If the two sides of the comparison are switched this is fixed. Therefore, $null should always be on the left side of equality comparisons just in case.',
    PSPossibleIncorrectUsageOfAssignmentOperator: '\'=\' or \'==\' are not comparison operators in the PowerShell language and rarely needed inside conditional statements.',
    PSPossibleIncorrectUsageOfRedirectionOperator: 'When switching between different languages it is easy to forget that \'>\' does not mean \'greater than\' in PowerShell.',
    PSProvideCommentHelp: 'Checks that all cmdlets have a help comment. This rule only checks existence. It does not check the content of the comment.',
    PSReviewUnusedParameter: 'Ensure all parameters are used within the same script, scriptblock, or function where they are declared.',
    PSUseApprovedVerbs: 'Checks that all defined cmdlets use approved verbs. This is in line with PowerShell\'s best practices.',
    PSUseDeclaredVarsMoreThanAssignments: 'Ensure declared variables are used elsewhere in the script and not just during assignment.',
    PSUseOutputTypeCorrectly: 'The return types of a cmdlet should be declared using the OutputType attribute.',
    PSUsePSCredentialType: 'For PowerShell 4.0 and earlier, a parameter named Credential with type PSCredential must have a credential transformation attribute defined after the PSCredential type attribute.',
    PSUseProcessBlockForPipelineCommand: 'If a command parameter takes its value from the pipeline, the command must use a process block to bind the input objects from the pipeline to that parameter.',
    PSUseShouldProcessForStateChangingFunctions: 'Functions that have verbs like New, Start, Stop, Set, Reset, Restart that change system state should support \'ShouldProcess\'.',
    PSUseSingularNouns: 'Cmdlet should use singular instead of plural nouns.',
    PSUseUsingScopeModifierInNewRunspaces: 'If a ScriptBlock is intended to be run as a new RunSpace, variables inside it should use \'Using:\' scope modifier, or be initialized within the ScriptBlock.'
  };
  /* What the rules say about one script: { list of findings }, with those its own attributes turn off kept apart. */
  function advice9(src, file, path) {
    var tree, a, all = [], quiet = [], sev = { Information: 0, Warning: 1, Error: 2, ParseError: 3 };
    var rec = function (rule, s, at, len, msg, fix) { var up = src.slice(0, at), ln = up.split('\n').length, col = at - up.lastIndexOf('\n'); return { at: at, len: len, fix: fix, o: obj(DIAG9, { Message: msg, RuleName: rule, Severity: en(s, sev[s]), ScriptName: file || '', ScriptPath: path || '', Line: ln, Column: col, Extent: src.slice(at, at + len), RuleSuppressionID: '' }) }; };
    try { tree = psParse(src); } catch (e) { if (!(e instanceof PsSyntax)) throw e; return { on: [rec(e.id, 'ParseError', Math.min(e.at, src.length), e.len || 1, e.msg)], off: [] }; }
    a = { src: src, tree: tree, file: file, cmds: [], fns: [], own: {}, kinds: {}, puts: [], classes: {}, all: function (k) { return a.kinds[k] || []; }, full: function (c) { return c.ne ? '' : low(ALIAS[low(c.name)] || c.name); } };
    walk9(tree, function (x, up) {
      var y = {}; keys(x).forEach(function (k) { y[k] = x[k]; }); y.up = up; if (x.k === 'set') y.vat = x.at + src.slice(x.at).indexOf('$'); if (x.k === 'cmd') { y.nat = x.at + src.slice(x.at).indexOf(x.name); a.cmds.push(y); } if (x.k === 'function') { a.fns.push(y); a.own[low(x.name)] = y; }
      (a.kinds[x.k] = a.kinds[x.k] || []).push(y); if (x.k === 'class') a.classes[low(x.name)] = x.name;
      /* what's put in each variable, where, and whether it always is or only sometimes */
      var here = up.filter(function (z) { return z.k === 'sb'; })[0] || null, sure = !up.slice(0, here ? up.indexOf(here) : up.length).some(function (z) { return /^(if|foreach|while|for|do|switch|try)$/.test(z.k); });
      if (x.k === 'set' && up[0] && up[0].k === 'for' && up[0].init === x) sure = true;
      if (x.k === 'set' && !x.far) a.puts.push({ name: low(x.v), home: here, at: x.at, e: x.val && x.val.length === 1 && x.val[0].k === 'expr' ? x.val[0].e : null, t: null, cast: x.t, many: x.many, step: x.step, sure: sure, grp: up.filter(function (z) { return z.k === 'if' || z.k === 'try'; })[0] });
      if (x.k === 'foreach') a.puts.push({ name: low(x.v), home: here, at: x.at, e: null, t: null, sure: true }); if (x.k === 'param') x.params.forEach(function (p) { a.puts.push({ name: low(p.v), home: here, at: p.from, e: null, cast: p.t, many: p.many, sure: true }); });
      if (x.k === 'param' && x.quiet) { var f = up.filter(function (z) { return z.k === 'function'; })[0]; x.quiet.forEach(function (q) { quiet.push({ rule: low(q.rule), id: q.id, why: q.why, from: f ? f.at : 0, to: f ? f.end : src.length + 1 }); }); }
    }, []);
    a.puts.forEach(function (x) { if (x.cast) x.t = kind9(a, x.cast, x.many); }); a.puts.sort(function (x, y) { return x.at - y.at; });
    RULEORDER9.forEach(function (r) { RULES9[r][2](a, function (at, len, msg, fix, how) { all.push(rec(r, how || RULES9[r][0], at, len, msg, fix)); }); });
    all.forEach(function (x) { x.o.wrap = true; }); all.sort(function (x, y) { return x.at - y.at || (x.o.p.RuleName < y.o.p.RuleName ? -1 : 1); });
    var off = all.filter(function (x) { return quiet.some(function (q) { return q.rule === low(x.o.p.RuleName) && x.at >= q.from && x.at < q.to && (!q.id || low(q.id) === low(x.o.p.Extent.replace(/^(\[[^\]]*(\[\])?\])*\$/, ''))); }); });
    return { on: all.filter(function (x) { return off.indexOf(x) < 0; }), off: off };
  }
  var pssa9 = function (name, spec, run) { PEST9[low(name)] = { name: name, mod: 'pssa', from: 'PSScriptAnalyzer', spec: spec, run: run }; };
  pssa9('Invoke-ScriptAnalyzer', { pos: ['Path', 'CustomRulePath'], named: ['ScriptDefinition', 'Severity', 'IncludeRule', 'ExcludeRule', 'Settings', 'LiteralPath'], sw: ['Recurse', 'Fix', 'SuppressedOnly', 'IncludeSuppressed', 'EnableExit', 'ReportSummary', 'IncludeDefaultRules'], type: { Severity: 'System.String[]' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, out = [], set = b.Settings, sev, only, less, files = [], bad;
    if (set !== undefined && set && set._hash) { sev = prop(set, 'Severity'); only = prop(set, 'IncludeRules'); less = prop(set, 'ExcludeRules'); }
    else if (set !== undefined) { var sp = pc.psParts(cell(set)), sf = sp && pc.node(sp), sh = sf && !sf.d && facts6(pc, sf); if (sh) { sev = sh.severity; only = sh.includerules; less = sh.excluderules; } else if (!/^(PSGallery|CodeFormatting|ScriptFunctions|ScriptSecurity|ScriptingStyle|CmdletDesign|DSC)$/i.test(cell(set))) ctx.stop(el, 'Cannot find path \'' + (sp ? pc.here(sp) : cell(set)) + '\' because it does not exist.', 'ObjectNotFound: (' + cell(set) + ':String) [Invoke-ScriptAnalyzer], ItemNotFoundException', 'PathNotFound,Microsoft.Windows.PowerShell.ScriptAnalyzer.Commands.InvokeScriptAnalyzerCommand'); }
    if (b.Severity !== undefined) sev = b.Severity; if (b.IncludeRule !== undefined) only = b.IncludeRule; if (b.ExcludeRule !== undefined) less = b.ExcludeRule;
    sev = sev === undefined || sev === null ? null : names(sev); bad = sev && sev.filter(function (x) { return !/^(information|warning|error|parseerror)$/i.test(x); })[0];
    if (bad !== undefined && bad !== null) ctx.stop(el, 'Cannot validate argument on parameter \'Severity\'. The argument "' + bad + '" does not belong to the set "Warning,Error,Information,ParseError" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [Invoke-ScriptAnalyzer], ParameterBindingValidationException', 'ParameterArgumentValidationError,Microsoft.Windows.PowerShell.ScriptAnalyzer.Commands.InvokeScriptAnalyzerCommand');
    var wants = function (o) { var n = o.p.RuleName, hit = function (l) { return names(l).some(function (w) { return wildRe(w).test(n); }); }; return (!sev || sev.some(function (x) { return low(x) === low(cell(o.p.Severity)); })) && (only === undefined || only === null || hit(only)) && !(less !== undefined && less !== null && hit(less)); };
    var take = function (r) { if (!b.SuppressedOnly) r.on.forEach(function (x) { if (wants(x.o)) out.push(x.o); }); if (b.SuppressedOnly || b.IncludeSuppressed) r.off.forEach(function (x) { if (wants(x.o)) out.push(x.o); }); };
    if (b.ScriptDefinition !== undefined) { take(advice9(str(b.ScriptDefinition), '', '')); pc.work9 = (pc.work9 || 0) + 0.4; return out; }
    if (b.LiteralPath !== undefined) b.Path = b.LiteralPath; if (b.Path === undefined && !input.length) asks6(ctx, 'Invoke-ScriptAnalyzer', [{ v: 'Path' }], function (p, v) { b.Path = v; });
    (b.Path !== undefined ? names(b.Path) : paths6(input)).forEach(function (p) {
      var hit = globs6(pc, p, false); if (!hit.length) { if (!/[*?]/.test(p)) pathErr(ctx, el, pc.psParts(p) ? pc.here(pc.psParts(p)) : p); return; }
      hit.forEach(function (x) { (function down(n, parts, top) { if (!n.d) { if (top ? true : /\.ps[md]?1$/i.test(n.n)) files.push([n, parts]); return; } if (!top && !b.Recurse) return; keys(n.k).sort().forEach(function (k) { down(n.k[k], parts.concat([n.k[k].n]), false); }); })(x.n, x.parts, true); });
    });
    files.forEach(function (f) {
      var src = bare9s(f[0].text || ''), r; if (!/\.ps[md]?1$/i.test(f[0].n)) return; r = advice9(src, f[0].n, pc.here(f[1]));
      if (b.Fix) { var fx = r.on.filter(function (x) { return x.fix && wants(x.o); }).sort(function (x, y) { return y.at - x.at; }); if (fx.length) { fx.forEach(function (x) { src = src.slice(0, x.at) + x.fix + src.slice(x.at + x.len); }); pc.writeFile(pc.here(f[1]), src, false); r = advice9(src, f[0].n, pc.here(f[1])); } }
      take(r);
    });
    pc.work9 = (pc.work9 || 0) + 0.6 + 0.2 * files.length;
    if (b.ReportSummary) { var c9 = function (s) { return out.filter(function (o) { return cell(o.p.Severity) === s; }).length; }; out.push({ _host: out.length ? out.length + ' rule violation' + (out.length === 1 ? '' : 's') + ' found.    Severity distribution:  Error = ' + (c9('Error') + c9('ParseError')) + ', Warning = ' + c9('Warning') + ', Information = ' + c9('Information') : '0 rule violations found.' }); }
    return out;
  });
  var RULE_T9 = 'Microsoft.Windows.PowerShell.ScriptAnalyzer.Generic.RuleInfo'; TYPES[RULE_T9] = { custom: function (list) {
    var cols = [['RuleName', 35], ['Severity', 15], ['Description', 60], ['SourceName', WRAP - 113]], cut = function (t, w) { return String(t).match(new RegExp('[\\s\\S]{1,' + w + '}', 'g')) || ['']; };
    var row = function (v) { var c = v.map(function (x, j) { return cut(x, cols[j][1]); }), n = Math.max.apply(null, c.map(function (x) { return x.length; })), out = [], i; for (i = 0; i < n; i++) out.push(c.map(function (x, j) { return pad(x[i] || '', cols[j][1]); }).join(' ').replace(/\s+$/, '')); return out.join('\n'); };
    return '\n' + row(cols.map(function (c) { return c[0]; })) + '\n' + row(cols.map(function (c) { return new Array(Math.min(c[0].length, c[1]) + 1).join('-'); })) + '\n' + list.map(function (o) { return row([o.p.RuleName, cell(o.p.Severity), o.p.Description, o.p.SourceName]); }).join('\n') + '\n\n';
  }, table: [['RuleName', 35, '', 'RuleName'], ['Severity', 15, '', 'Severity'], ['Description', null, '', 'Description'], ['SourceName', 10, '', 'SourceName']], list: ['RuleName', 'Severity', 'Description', 'SourceName'] };
  pssa9('Get-ScriptAnalyzerRule', { pos: ['Name', 'CustomRulePath'], named: ['Severity'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), sev = b.Severity === undefined ? null : names(b.Severity).map(low);
    return RULEORDER9.filter(function (r) { return (b.Name === undefined || names(b.Name).some(function (w) { return wildRe(w).test(r); })) && (!sev || sev.indexOf(low(RULES9[r][0])) >= 0); }).map(function (r) { return obj(RULE_T9, { RuleName: r, CommonName: RULES9[r][1], Description: ABOUT9[r], Severity: en(RULES9[r][0], { Information: 0, Warning: 1, Error: 2 }[RULES9[r][0]]), SourceName: 'PS' }); }).concat(b.Name === undefined && !sev ? [{ _host: '(The practice PC has ' + RULEORDER9.length + ' of the real one’s rules, the ones you’re likeliest to meet.)' }] : []);
  });

  /* ── signatures ── A signed script ends in a block of its own: who signed it, and the hash of everything above. Change a letter, and the
     two no longer match. The block here is a few lines; a real one is far longer. */
  var SIGMARK9 = '\n# SIG # Begin signature block\n', CERT_T9 = 'System.Security.Cryptography.X509Certificates.X509Certificate2', SIG_T9 = 'System.Management.Automation.Signature', STOREP9 = 'Microsoft.PowerShell.Security\\Certificate::';
  var bare9s = function (t) { var at = t.indexOf(SIGMARK9); return at < 0 ? t : t.slice(0, at); };
  var thumb9 = function (t) { return sha256('certificate ' + t).toUpperCase().slice(0, 40); };
  var OFFICE9 = { subject: 'CN=Sam Taylor, OU=Staff, DC=office, DC=example', issuer: 'CN=Office Issuing CA, DC=office, DC=example', from: '01/09/2026 09:00:00', to: '01/09/2028 09:00:00', code: true, trust: true, name: 'Scripts' }; OFFICE9.thumb = thumb9(OFFICE9.subject);
  var MSCERT9 = { subject: 'CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US', issuer: 'CN=Microsoft Windows Production PCA 2011, O=Microsoft Corporation, L=Redmond, S=Washington, C=US', from: '19/06/2026 18:22:10', to: '17/06/2027 18:22:10', code: true, trust: true, name: '' }; MSCERT9.thumb = thumb9(MSCERT9.subject);
  function certs9(pc) { return pc.certs9 || (pc.certs9 = [OFFICE9]); }
  TYPES[CERT_T9] = { custom: function (list) { return '\n\n   PSParentPath: ' + STOREP9 + 'CurrentUser\\My\n\n' + table(list, viewCols([['Thumbprint', 40, '', 'Thumbprint'], ['Subject', null, '', 'Subject']]), false) + '\n\n\n'; }, table: [['Thumbprint', 40, '', 'Thumbprint'], ['Subject', null, '', 'Subject']], list: ['Subject', 'Issuer', 'Thumbprint', 'FriendlyName', 'NotBefore', 'NotAfter'] };
  function certObj9(c) { var o = obj(CERT_T9, { PSPath: STOREP9 + 'CurrentUser\\My\\' + c.thumb, EnhancedKeyUsageList: c.code ? ['Code Signing (1.3.6.1.5.5.7.3.3)'] : [], FriendlyName: c.name, NotAfter: dt(c.to), NotBefore: dt(c.from), HasPrivateKey: c !== MSCERT9, Thumbprint: c.thumb, Issuer: c.issuer, Subject: c.subject }); o.cert9 = c; o.str = '[Subject]\n  ' + c.subject + '\n\n[Issuer]\n  ' + c.issuer + '\n\n[Thumbprint]\n  ' + c.thumb + '\n'; return o; }
  var B64_9 = function (t, n) { var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', out = '', h = '', k = 0; while (out.length < n) { if (h.length < 3) h += sha256(t + '#' + k++); out += A.charAt(parseInt(h.slice(0, 3), 16) % 64); h = h.slice(3); } return out; };
  var line64 = function (t) { return t.match(/.{1,64}/g).map(function (x) { return '# ' + x; }).join('\n'); };
  var sigBlock9 = function (c, body) { return SIGMARK9 + line64('MIIFfwYJKoZIhvcNAQcCoIIFcDCCBWwCAQExDzANBglg' + B64_9('who ' + c.thumb, 84) + B64_9('what ' + c.thumb + body, 254) + '==') + '\n# SIG # End signature block\n'; };
  /* A file's signature: { s: status, c: certificate, m: message }. */
  function sigOf9(pc, f, path) {
    var t = f.text || '', at = t.indexOf(SIGMARK9), body, c, none = { s: 'NotSigned', n: 2, c: null, m: 'The file ' + path + ' is not digitally signed. You cannot run this script on the current system. For more information about running scripts and setting execution policy, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170' };
    if (/\.(exe|dll|msi|sys)$/i.test(f.n)) return /^C:\\Windows\\/i.test(path) ? { s: 'Valid', n: 0, c: MSCERT9, m: 'Signature verified.' } : none;
    if (!/\.(ps1|psm1|psd1|ps1xml|cdxml|xaml|mof)$/i.test(f.n)) return { s: 'UnknownError', n: 1, c: null, m: 'The form specified for the subject is not one supported or known by the specified trust provider' };
    if (at < 0) return none; body = t.slice(0, at);
    c = certs9(pc).concat([OFFICE9]).concat(pc.oldcerts9 || []).filter(function (x) { return t.slice(at).indexOf(sigBlock9(x, '').split('\n')[2]) >= 0; })[0] || null;
    if (!c || t.slice(at) !== sigBlock9(c, body)) return { s: 'HashMismatch', n: 3, c: c, m: 'The contents of file ' + path + ' might have been changed by an unauthorized user or process, because the hash of the file does not match the hash stored in the digital signature. The script cannot run on the specified system. For more information, run Get-Help about_Signing.' };
    return c.trust ? { s: 'Valid', n: 0, c: c, m: 'Signature verified.' } : { s: 'UnknownError', n: 1, c: c, m: 'A certificate chain processed, but terminated in a root certificate which is not trusted by the trust provider' };
  }
  TYPES[SIG_T9] = { custom: function (list) {
    var gs = []; list.forEach(function (o) { var d = o.p.Path.replace(/\\[^\\]*$/, ''), g = gs[gs.length - 1]; if (!g || g.d !== d) gs.push(g = { d: d, rows: [] }); g.rows.push(o); });
    return gs.map(function (g) { return '\n\n    Directory: ' + g.d + '\n\n\n' + table(g.rows, viewCols([['SignerCertificate', 41, '', function (o) { return o.p.SignerCertificate ? o.p.SignerCertificate.p.Thumbprint : ''; }], ['Status', 37, '', 'Status'], ['Path', null, '', function (o) { return o.p.Path.split('\\').pop(); }]]), false) + '\n\n'; }).join('');
  }, table: [['SignerCertificate', 41, '', 'SignerCertificate'], ['Status', 37, '', 'Status'], ['Path', null, '', 'Path']], list: ['SignerCertificate', 'TimeStamperCertificate', 'Status', 'StatusMessage', 'Path'] };
  var sigObj9 = function (r, path, stamp) { var o = obj(SIG_T9, { SignerCertificate: r.c ? certObj9(r.c) : null, TimeStamperCertificate: stamp || null, Status: en(r.s, r.n), StatusMessage: r.m, Path: path, SignatureType: en(r.c ? 'Authenticode' : 'None', r.c ? 1 : 0), IsOSBinary: r.c === MSCERT9 }); o.wrap = true; return o; };
  MODS.sec9 = ['Cmdlet', 'Microsoft.PowerShell.Security', '3.0.0.0']; MODS.pki9 = ['Cmdlet', 'PKI', '1.0.0.0'];
  var sigFiles9 = function (el, ctx, b, input) {
    var pc = ctx.pc, out = [], given = b.LiteralPath !== undefined ? b.LiteralPath : b.FilePath; if (given === undefined && !input.length) asks6(ctx, el.who, [{ v: 'FilePath' }], function (p, v) { given = v; });
    (given !== undefined ? flat(given).map(function (x) { return isObj(x) && x.p.FullName !== undefined ? x.p.FullName : cell(x); }) : paths6(input)).forEach(function (p) {
      var hit = globs6(pc, p, false); if (!hit.length) { ctx.error(el, 'File ' + (pc.psParts(p) ? pc.here(pc.psParts(p)) : p) + ' was not found.', 'ObjectNotFound: (:) [' + el.who + '], FileNotFoundException', 'SignatureCommandsBaseFileNotFound,' + (el.who === 'Get-AuthenticodeSignature' ? 'Microsoft.PowerShell.Commands.GetAuthenticodeSignatureCommand' : 'Microsoft.PowerShell.Commands.SetAuthenticodeSignatureCommand')); return; }
      hit.forEach(function (x) { if (!x.n.d) out.push([x.n, pc.here(x.parts)]); });
    }); return out;
  };
  def7('Get-AuthenticodeSignature', 'sec9', { pos: ['FilePath'], named: ['LiteralPath', 'SourcePathOrExtension', 'Content'], type: { FilePath: 'System.String[]' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx); ctx.pc.key('Get-AuthenticodeSignature'); return sigFiles9(el, ctx, b, input).map(function (f) { return sigObj9(sigOf9(ctx.pc, f[0], f[1]), f[1]); });
  });
  def7('Set-AuthenticodeSignature', 'sec9', { pos: ['FilePath', 'Certificate'], named: ['LiteralPath', 'IncludeChain', 'TimestampServer', 'HashAlgorithm'], sw: ['Force'], type: { FilePath: 'System.String[]', Certificate: 'System.Security.Cryptography.X509Certificates.X509Certificate2' } }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, c = flat(b.Certificate)[0], cls = ',Microsoft.PowerShell.Commands.SetAuthenticodeSignatureCommand';
    if (b.Certificate === undefined) asks6(ctx, 'Set-AuthenticodeSignature', [{ v: 'Certificate' }], function (p, v) { c = v; });
    if (c === null || c === undefined) ctx.stop(el, 'Cannot bind argument to parameter \'Certificate\' because it is null.', 'InvalidData: (:) [Set-AuthenticodeSignature], ParameterBindingValidationException', 'ParameterArgumentValidationErrorNullNotAllowed' + cls);
    if (!isObj(c) || !c.cert9) ctx.stop(el, 'Cannot bind parameter \'Certificate\'. Cannot convert value "' + cell(c) + '" to type "System.Security.Cryptography.X509Certificates.X509Certificate2".', 'InvalidArgument: (:) [Set-AuthenticodeSignature], ParameterBindingException', 'CannotConvertArgumentNoMessage' + cls);
    if (!c.cert9.code) ctx.stop(el, 'Cannot sign code. The specified certificate is not suitable for code signing.', 'InvalidArgument: (:) [Set-AuthenticodeSignature], PSArgumentException', 'Argument' + cls);
    if (b.TimestampServer !== undefined && !/^https?:\/\/[^/]/i.test(cell(b.TimestampServer))) ctx.stop(el, 'Cannot sign code.  The TimeStamp server URL must be fully qualified in the form of http://<server url> or https://<server url>.', 'InvalidArgument: (:) [Set-AuthenticodeSignature], PSArgumentException', 'Argument' + cls);
    pc.key('Set-AuthenticodeSignature');
    return sigFiles9(el, ctx, b, input).map(function (f) {
      if (b.WhatIf) return { _host: 'What if: Performing the operation "Set-AuthenticodeSignature" on target "' + f[1] + '".' };
      if (/\.(ps1|psm1|psd1|ps1xml|cdxml|xaml|mof)$/i.test(f[0].n) && (f[0].text || '').length) { var body = bare9s(f[0].text); if (!/\n$/.test(body)) body += '\n'; pc.writeFile(f[1], body + sigBlock9(c.cert9, body), false); }
      return sigObj9(sigOf9(pc, pc.node(pc.parts(f[1])), f[1]), f[1]);
    });
  });
  /* The Cert: drive: this user's own certificates, and nothing anywhere else. */
  CMDLETS['get-childitem'].spec.sw.push('CodeSigningCert');
  var CERTP9 = /^cert:/i, certPath9 = function (p) { var m = /^cert:[\\\/]*(?:(currentuser|localmachine)(?:[\\\/]+([^\\\/]+)(?:[\\\/]+([^\\\/]+))?)?)?[\\\/]*$/i.exec(p); return m ? { who: low(m[1] || ''), store: low(m[2] || ''), one: m[3] || '' } : null; };
  ['Get-ChildItem', 'Get-Item', 'Remove-Item', 'Test-Path'].forEach(function (cmd) {
    more7(cmd, function (el, ctx, input, old) {
      var e = once7(el, ctx), code = false, b, ps, pc = ctx.pc, out = []; e.args.forEach(function (a) { if (a.p && /^codesigning/i.test(a.p)) code = true; }); if (!code && !e.args.some(function (a) { return a.v && a.v.k === 'val' && typeof a.v.v === 'string' && CERTP9.test(a.v.v); })) return old(e);
      b = bind(e, CMDLETS[low(cmd)].spec, ctx); ps = b.Path !== undefined ? names(b.Path) : b.LiteralPath !== undefined ? names(b.LiteralPath) : []; if (!ps.length || !CERTP9.test(ps[0])) { if (code) ctx.stop(el, 'A parameter cannot be found that matches parameter name \'CodeSigningCert\'.', 'InvalidArgument: (:) [Get-ChildItem], ParameterBindingException', 'NamedParameterNotFound,' + CLASS('Get-ChildItem')); return old(e); }
      ps.forEach(function (p) {
        var w = certPath9(p), hit = !w ? [] : w.who !== 'localmachine' && (w.store === 'my' || !w.store) ? certs9(pc).filter(function (c) { return !w.one || wildRe(w.one).test(c.thumb); }) : [], there = w && (w.one ? hit.length > 0 : !w.store || /^(my|root|ca|trustedpublisher|trustedpeople|trust|authroot|disallowed|addressbook|userds|smartcardroot|clientauthissuer)$/.test(w.store));
        if (cmd === 'Test-Path') { out.push(!!there); return; }
        if (!there) { ctx.error(el, 'Cannot find path \'' + p + '\' because it does not exist.', 'ObjectNotFound: (' + p + ':String) [' + cmd + '], ItemNotFoundException', 'PathNotFound,' + CLASS(cmd)); return; }
        if (cmd === 'Remove-Item') { pc.oldcerts9 = (pc.oldcerts9 || []).concat(hit); if (w.one) pc.certs9 = certs9(pc).filter(function (c) { return hit.indexOf(c) < 0; }); return; }
        if (!w.store && !b.Recurse) { out.push({ _host: '(The practice PC keeps your own certificates in Cert:\\CurrentUser\\My.)' }); return; }
        hit.forEach(function (c) { if (!code || c.code) out.push(certObj9(c)); });
      }); return out;
    });
  });
  def7('New-SelfSignedCertificate', 'pki9', { pos: [], named: ['Subject', 'Type', 'CertStoreLocation', 'HashAlgorithm', 'DnsName', 'FriendlyName', 'NotAfter', 'KeyUsage', 'KeyAlgorithm', 'KeyLength', 'KeyExportPolicy', 'TextExtension'], sw: [] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, sub = b.Subject !== undefined ? cell(b.Subject) : b.DnsName !== undefined ? 'CN=' + names(b.DnsName)[0] : 'CN=' + HOST, at = b.CertStoreLocation === undefined ? 'Cert:\\LocalMachine\\My' : cell(b.CertStoreLocation), c;
    if (/localmachine/i.test(at) && !pc.admin) ctx.stop(el, 'CertEnroll::CX509Enrollment::_CreateRequest: Access denied. 0x80090010 (-2146893808 NTE_PERM)', 'NotSpecified: (:) [New-SelfSignedCertificate], Exception', 'System.Exception,Microsoft.CertificateServices.Commands.NewSelfSignedCertificateCommand');
    if (!/^cn=/i.test(sub)) sub = 'CN=' + sub; c = { subject: sub, issuer: sub, from: TODAY + ' ' + NOW + ':22', to: TODAY.slice(0, 6) + (+TODAY.slice(6) + 1) + ' ' + NOW + ':22', code: b.Type !== undefined && /^codesigning/i.test(cell(b.Type)), trust: false, name: b.FriendlyName === undefined ? '' : cell(b.FriendlyName), thumb: thumb9(sub + certs9(pc).length) };
    pc.certs9 = certs9(pc).concat([c]); return [certObj9(c)];
  });
  /* Under AllSigned, a script or a module runs only with a signature that's right, from somebody this PC trusts. */
  function unsigned9(pc, f, path) { var r; if (pc.policyNow() !== 'AllSigned') return ''; r = sigOf9(pc, f, path); return r.s === 'Valid' ? '' : 'File ' + path + ' cannot be loaded. ' + r.m.replace(/(LinkID=135170|trust provider)$/, '$1.'); }


  /* ── a shelf of your own ── a shared folder can be a place modules come from: registered once on each PC, then published to and installed from. */
  var REPO_T9 = 'Microsoft.PowerShell.Commands.PSRepository'; TYPES[REPO_T9] = { table: [['Name', 25, '', 'Name'], ['InstallationPolicy', 20, '', 'InstallationPolicy'], ['SourceLocation', null, '', 'SourceLocation']], list: ['Name', 'SourceLocation', 'Trusted', 'Registered', 'InstallationPolicy', 'PackageManagementProvider', 'PublishLocation', 'ScriptSourceLocation', 'ScriptPublishLocation', 'ProviderOptions'] };
  var repoObj9 = function (r) { var g = r.name === 'PSGallery'; return obj(REPO_T9, { Name: r.name, SourceLocation: r.src, Trusted: r.policy === 'Trusted', Registered: true, InstallationPolicy: r.policy, PackageManagementProvider: 'NuGet', PublishLocation: g ? r.src + '/package/' : r.src, ScriptSourceLocation: g ? r.src + '/items/psscript' : r.src, ScriptPublishLocation: g ? r.src + '/package/' : r.src, ProviderOptions: [] }); };
  var policy9 = function (el, ctx, v) { var t = v === undefined ? 'Untrusted' : cell(v), hit = ['Trusted', 'Untrusted'].filter(function (x) { return low(x) === low(t); })[0]; if (!hit) ctx.stop(el, 'Cannot validate argument on parameter \'InstallationPolicy\'. The argument "' + t + '" does not belong to the set "Trusted,Untrusted" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'InvalidData: (:) [' + el.who + '], ParameterBindingValidationException', 'ParameterArgumentValidationError,' + el.who); return hit; };
  var norepo9 = function (el, ctx, n) { ctx.error(el, 'No repository with the name \'' + n + '\' was found.', 'ObjectNotFound: (' + n + ':String) [' + el.who + '], ArgumentException', 'SourceNotFound,' + el.who); return []; };
  def7('Get-PSRepository', 'get', { pos: ['Name'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), rs = repos9(ctx.pc); if (b.Name === undefined) return rs.map(repoObj9); return names(b.Name).reduce(function (out, n) { var h = rs.filter(function (r) { return wildRe(n).test(r.name); }); if (!h.length && !/[*?]/.test(n)) norepo9(el, ctx, n); return out.concat(h.map(repoObj9)); }, []);
  });
  def7('Register-PSRepository', 'get', { pos: ['Name', 'SourceLocation'], named: ['PublishLocation', 'ScriptSourceLocation', 'ScriptPublishLocation', 'InstallationPolicy', 'Credential', 'PackageManagementProvider'], sw: ['Default'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, rs = repos9(pc), n, src, d; if (b.Default) { if (!rs.some(function (r) { return r.name === 'PSGallery'; })) rs.push({ name: 'PSGallery', src: 'https://www.powershellgallery.com/api/v2', policy: policy9(el, ctx, b.InstallationPolicy) }); return []; }
    if (b.Name === undefined || b.SourceLocation === undefined) asks6(ctx, el.who, ['Name', 'SourceLocation'].filter(function (k) { return b[k] === undefined; }).map(function (k) { return { v: k }; }), function (p, v) { b[p.v] = v; });
    n = cell(b.Name); src = cell(b.SourceLocation).replace(/(.)\\+$/, '$1'); d = policy9(el, ctx, b.InstallationPolicy);
    if (rs.some(function (r) { return low(r.name) === low(n) || low(r.src) === low(src); })) { ctx.error(el, 'Module Repository \'' + n + '\' exists.', 'ResourceExists: (Microsoft.Power...erPackageSource:RegisterPackageSource) [Register-PackageSource], Exception', 'PackageSourceExists,Microsoft.PowerShell.PackageManagement.Cmdlets.RegisterPackageSource'); return []; }
    if (/^https?:/i.test(src) || !(pc.node(pc.parts(src) || []) || {}).d) ctx.stop(el, 'The specified Uri \'' + src + '\' for parameter \'SourceLocation\' is an invalid Web Uri. Please ensure that it meets the Web Uri requirements.', 'InvalidArgument: (' + src + ':String) [Register-PSRepository], ArgumentException', 'InvalidWebUri,Register-PSRepository');
    if (b.ScriptSourceLocation !== undefined && low(cell(b.ScriptSourceLocation).replace(/(.)\\+$/, '$1')) !== low(src)) ctx.stop(el, 'SourceLocation \'' + src + '\' and ScriptSourceLocation \'' + cell(b.ScriptSourceLocation) + '\' should be same for SMB Share or Local directory based repositories.', 'InvalidOperation: (' + n + ':String) [Register-PSRepository], ArgumentException', 'SourceLocationPathsForModulesAndScriptsShouldBeEqual,Register-PSRepository');
    if (!b.WhatIf) rs.push({ name: n, src: src, policy: d }); return [];
  });
  def7('Set-PSRepository', 'get', { pos: ['Name', 'SourceLocation'], named: ['InstallationPolicy', 'PublishLocation', 'ScriptSourceLocation'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), r = repos9(ctx.pc).filter(function (x) { return low(x.name) === low(cell(b.Name)); })[0]; if (!r) return norepo9(el, ctx, cell(b.Name)); if (b.InstallationPolicy !== undefined) r.policy = policy9(el, ctx, b.InstallationPolicy); if (b.SourceLocation !== undefined && r.name !== 'PSGallery') r.src = cell(b.SourceLocation); return [];
  });
  def7('Unregister-PSRepository', 'get', { pos: ['Name'] }, function (el, ctx, input) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc; (b.Name === undefined ? input.map(function (x) { return isObj(x) ? cell(x.p.Name) : cell(x); }) : names(b.Name)).forEach(function (n) { var had = repos9(pc).length; pc.repos9 = repos9(pc).filter(function (r) { return low(r.name) !== low(n); }); if (pc.repos9.length === had) ctx.error(el, 'The repository \'' + n + '\' was not removed because no repository was found with that name. Please run Get-PSRepository and ensure that a repository of that name is present.', 'InvalidOperation: (:) [Unregister-PSRepository], ArgumentException', 'RepositoryToBeUnregisteredNotFound,Unregister-PSRepository'); }); return [];
  });
  def7('Publish-Module', 'get', { pos: [], named: ['Name', 'Path', 'RequiredVersion', 'NuGetApiKey', 'Repository', 'Credential', 'FormatVersion', 'ReleaseNotes', 'Tags', 'LicenseUri', 'IconUri', 'ProjectUri', 'Exclude'], sw: ['Force', 'AllowPrerelease', 'SkipAutomaticTags'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, rn = b.Repository === undefined ? 'PSGallery' : cell(b.Repository), r = repos9(pc).filter(function (x) { return low(x.name) === low(rn); })[0], at, parts, n, f, t, shelf, v, old;
    var bad = function (msg, cat, type, id) { ctx.stop(el, msg, cat + ': (:) [Publish-Module], ' + type, id + ',Publish-Module'); };
    if (b.Name === undefined && b.Path === undefined) ctx.stop(el, 'Parameter set cannot be resolved using the specified named parameters.', 'InvalidArgument: (:) [Publish-Module], ParameterBindingException', 'AmbiguousParameterSet,Publish-Module');
    if (!r) return norepo9(el, ctx, rn);
    if (r.name === 'PSGallery') { if (b.NuGetApiKey === undefined) bad('NuGetApiKey is required for publishing a module or script file to the specified repository \'PSGallery\' whose publish location is \'https://www.powershellgallery.com/api/v2/package/\'. Try again after specifying a valid value for the NuGetApiKey parameter. To get your API key, view your profile page at https://www.powershellgallery.com.', 'InvalidArgument', 'ArgumentException', 'NuGetApiKeyIsRequiredForNuGetBasedGalleryService'); return [{ _host: '(The practice PC doesn’t send anything to the real Gallery. Publish to a folder of your own instead.)' }]; }
    if (b.Path !== undefined) { parts = pc.psParts(cell(b.Path)); n = parts && parts[parts.length - 1]; if (parts && pc.node(parts) && /^\d+(\.\d+)+$/.test(n)) n = parts[parts.length - 2]; f = parts && pc.node(parts); at = f && f.d ? inFolder6(pc, parts, f.d && n) : null; } else { at = findMod6(pc, cell(b.Name)); n = cell(b.Name); }
    if (!at) { if (b.Path === undefined) bad('The specified module \'' + n + '\' was not published because no module with that name was found in any module directory.', 'InvalidOperation', 'InvalidOperationException', 'ModuleNotAvailableLocallyToPublish'); ctx.stop(el, 'The specified module with path \'' + cell(b.Path) + '\' was not published because no valid module was found with that path.', 'InvalidArgument: (' + cell(b.Path) + ':String) [Publish-Module], ArgumentException', 'InvalidModulePathToPublish,Publish-Module'); }
    t = text6(pc, at); if (!t.man) bad('Module \'' + at.name + '\' cannot be published because it does not have a module manifest file. Run New-ModuleManifest -Path <PathName> to create a module manifest with metadata before publishing.', 'InvalidOperation', 'InvalidOperationException', 'InvalidModuleToPublish');
    if (!cell(t.man.author || '') || !cell(t.man.description || '')) bad('Module \'' + at.name + '\' cannot be published because it is missing required metadata. Verify that the module manifest specifies Description and Author.', 'InvalidOperation', 'InvalidOperationException', 'MissingRequiredModuleManifestKeys');
    if (t.man.rootmodule && !t.psm) bad('The specified RootModule entry \'' + cell(t.man.rootmodule) + '\' in the module manifest \'' + pc.here(at.at.concat([at.f.n])) + '\' is invalid. Try again after updating this entry with valid values.', 'ObjectNotFound', 'PSInvalidOperationException', 'Modules_InvalidRootModuleInModuleManifest');
    shelf = pc.node(pc.parts(r.src) || []); if (!shelf || !shelf.d) bad('Cannot find the path \'' + r.src + '\' because it does not exist.', 'InvalidArgument', 'ArgumentException', 'PathNotFound');
    v = (ver9(t.version) || { str: t.version }).str; if (v.split('.').length === 2) v += '.0'; old = packs9(pc, r).filter(function (g) { return low(g[0]) === low(at.name); })[0];
    if (old && order(ver9(old[1]), ver9(v)) === 0) bad('The module \'' + at.name + '\' with version \'' + v + '\' cannot be published as the current version \'' + old[1] + '\' is already available in the repository \'' + r.src + '\'.', 'InvalidOperation', 'InvalidOperationException', 'ModuleVersionIsAlreadyAvailableInTheGallery');
    if (old && order(ver9(old[1]), ver9(v)) > 0 && !b.Force) bad('Module \'' + at.name + '\' with version \'' + v + '\' cannot be published. The version must exceed the current version \'' + old[1] + '\' that exists in the repository \'' + r.src + '\', or you must specify -Force.', 'InvalidOperation', 'InvalidOperationException', 'ModuleVersionShouldBeGreaterThanGalleryVersion');
    if (b.WhatIf) return [{ _host: 'What if: Performing the operation "Publish-Module" on target "Version \'' + v + '\' of module \'' + at.name + '\'".' }];
    var files = []; (function all(d, pre) { keys(d.k).sort().forEach(function (k) { var x = d.k[k]; if (x.d) all(x, pre + x.n + '\\'); else files.push([pre + x.n, x.text || '']); }); })(at.dir, '');
    f = F(at.name + '.' + v + '.nupkg', 3000 + files.reduce(function (z, x) { return z + Math.round(bytes(x[1]) * 0.4); }, 0), { t: TODAY + '  ' + NOW }); f.pkg9 = [at.name, v, cell(t.man.description), t.fns, r.name, files]; shelf.k[low(f.n)] = f; pc.work9 = (pc.work9 || 0) + 3.2; return [];
  });
  def7('Update-Module', 'get', { pos: ['Name'], named: ['RequiredVersion', 'Scope'], sw: ['Force', 'AcceptLicense'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, got = pc.got9 || [], out = [], want = b.Name === undefined ? got.map(function (g) { return g[0]; }).filter(function (n, i, l) { return l.indexOf(n) === i; }) : names(b.Name);
    want.forEach(function (n) {
      var mine = got.filter(function (g) { return wildRe(n).test(g[0]); }), at = findMod6(pc, n), now, nw; if (!at && !/[*?]/.test(n)) { ctx.error(el, 'Module \'' + n + '\' was not updated because no valid module was found in the module directory. Verify that the module is located in the folder specified by $env:PSModulePath.', 'ObjectNotFound: (' + n + ':String) [Update-Module], ArgumentException', 'ModuleNotInstalledOnThisMachine,Update-Module'); return; }
      if (!mine.length) { if (at) ctx.error(el, 'Module \'' + n + '\' was not installed by using Install-Module, so it cannot be updated.', 'InvalidOperation: (' + n + ':String) [Update-Module], InvalidOperationException', 'ModuleNotInstalledUsingPowerShellGet,Update-Module'); return; }
      now = mine.sort(function (x, y) { return order(ver9(y[1]), ver9(x[1])); })[0]; nw = galFind6(el, ctx, [now[0]], { Repository: now[4] || 'PSGallery', RequiredVersion: b.RequiredVersion })[0]; if (!nw || order(ver9(nw[1]), ver9(now[1])) <= 0 && !b.Force) return;
      if (b.WhatIf) { out.push({ _host: 'What if: Performing the operation "Update-Module" on target "Version \'' + now[1] + '\' of module \'' + now[0] + '\', updating to version \'' + nw[1] + '\'".' }); return; } putMod9(pc, findMod6(pc, now[0]).root, nw);
    }); return out;
  });
  /* Update-ModuleManifest writes the whole file again, so comments of your own go, and so does a signature. */
  def7('Update-ModuleManifest', 'get', { pos: ['Path'], named: CMDLETS['new-modulemanifest'].spec.named.concat(['ReleaseNotes', 'PrivateData', 'NestedModules']), sw: ['PassThru'] }, function (el, ctx) {
    var b = bind(el, this.spec, ctx), pc = ctx.pc, parts, f, man;
    if (b.Path === undefined) asks6(ctx, el.who, [{ v: 'Path' }], function (p, v) { b.Path = v; }); parts = pc.psParts(cell(b.Path)); f = parts && pc.node(parts);
    if (!f || f.d || !/\.psd1$/i.test(f.n)) ctx.stop(el, 'The specified path \'' + (parts ? pc.here(parts) : cell(b.Path)) + '\' is not a valid path for a module manifest. Specify the path of a .psd1 file, and try again.', 'InvalidArgument: (' + cell(b.Path) + ':String) [Update-ModuleManifest], ArgumentException', 'UpdateModuleManifestPathNotFound,Update-ModuleManifest');
    man = facts6(pc, f); if (!man) ctx.stop(el, 'Cannot update the manifest file \'' + pc.here(parts) + '\' because the manifest is not valid. Verify that the manifest file is valid, and then try again.', 'InvalidArgument: (:) [Update-ModuleManifest], ArgumentException', 'InvalidModuleManifestFile,Update-ModuleManifest');
    if (b.ModuleVersion !== undefined && !(ver9(cell(b.ModuleVersion)))) ctx.stop(el, 'Cannot process argument transformation on parameter \'ModuleVersion\'. Cannot convert value "' + cell(b.ModuleVersion) + '" to type "System.Version". Error: "Version string portion was too short or too long."', 'InvalidData: (:) [Update-ModuleManifest], ParameterBindingArgumentTransformationException', 'ParameterArgumentTransformationError,Update-ModuleManifest');
    if (b.WhatIf) return [{ _host: 'What if: Performing the operation "Update manifest file with new content:" on target "' + pc.here(parts) + '".' }];
    ['RootModule', 'ModuleVersion', 'Guid', 'Author', 'CompanyName', 'Copyright', 'Description', 'PowerShellVersion', 'FunctionsToExport', 'CmdletsToExport', 'VariablesToExport', 'AliasesToExport'].forEach(function (k) { if (b[k] === undefined && man[low(k)] !== undefined && man[low(k)] !== null) b[k] = man[low(k)]; });
    pc.writeFile(pc.here(parts), manifest9(f.n.replace(/\.psd1$/i, ''), b.Author === undefined ? pc.who() : cell(b.Author), b).join('\n') + '\n', false); return [];
  });

  /* What signing and publishing add to where the PC ends up: who has signed what, what's on the shelf, and which places modules come from. */
  var shapeWas9s = shape; shape = function (sim) {
    var o = shapeWas9s(sim), sh; if (!sim.lang6) return o; o.sigs9 = {}; keys(o.files).forEach(function (p) { var f = o.files[p], st, n = /\.psd1$/.test(p) && sim.node(sim.parts(p) || []); if (n && typeof n.text === 'string' && n.text.indexOf(SIGMARK9) >= 0) o.sigs9[p] = { n: n.n, s: sigOf9(sim, n, p).s }; if (typeof f.text !== 'string' || f.text.indexOf(SIGMARK9) < 0) return; st = sigOf9(sim, { n: f.n, text: f.text }, p).s; o.files[p] = {}; keys(f).forEach(function (k) { o.files[p][k] = f[k]; }); o.files[p].text = bare9s(f.text); o.files[p].size = 0; o.sigs9[p] = { n: f.n, s: st }; });
    sh = sim.shares.shared.k.modules; o.shelf9 = sh ? keys(sh.k).map(function (k) { return sh.k[k].pkg9 ? sh.k[k].pkg9[0] + ' ' + sh.k[k].pkg9[1] : sh.k[k].n; }).sort() : []; o.repos9 = repos9(sim).map(function (r) { return r.name + ' (' + r.policy + '): ' + low(r.src); }); return o;
  };
  var differWas9s = differ; differ = function (got, want, start, where) {
    var k, g, w, m, i; if (want.sigs9 && got.sigs9) {
      for (k in want.sigs9) { g = got.sigs9[k]; w = want.sigs9[k]; if (g && got.files[k] && want.files[k] && got.files[k].text === want.files[k].text) got.files[k].size = want.files[k].size; if (w.s === 'Valid' && got.files[k] && (!g || g.s !== 'Valid')) return !g ? '"' + w.n + '" isn’t signed yet: `Set-AuthenticodeSignature`, with your certificate.' : g.s === 'HashMismatch' ? '"' + w.n + '" was changed after it was signed, so the signature no longer matches. Signing comes last.' : '"' + w.n + '" is signed, but with a certificate this PC doesn’t trust.'; }
      for (k in got.sigs9) if (!want.sigs9[k] && want.files[k]) return '"' + got.sigs9[k].n + '" was signed, and that wasn’t asked for.';
    }
    m = differWas9s(got, want, start, where); if (m || !want.shelf9 || !got.shelf9) return m;
    for (i = 0; i < want.repos9.length; i++) if (got.repos9.indexOf(want.repos9[i]) < 0) { w = want.repos9[i].split(' (')[0]; g = got.repos9.filter(function (r) { return low(r.split(' (')[0]) === low(w); })[0]; return !g ? 'There’s no repository called ' + w + ' yet: `Register-PSRepository`.' : g.replace(/ \(.*?\)/, '') === want.repos9[i].replace(/ \(.*?\)/, '') ? 'The repository ' + w + ' should be ' + /\((.*?)\)/.exec(want.repos9[i])[1] + ': `-InstallationPolicy`.' : 'The repository ' + w + ' is there, but not quite as asked: check its name and its `-SourceLocation`.'; }
    if (got.repos9.length > want.repos9.length) return 'There’s a repository registered that wasn’t asked for.';
    for (i = 0; i < want.shelf9.length; i++) if (got.shelf9.indexOf(want.shelf9[i]) < 0) return want.shelf9[i] + ' isn’t on the shelf yet: `Publish-Module` puts it there.';
    for (i = 0; i < got.shelf9.length; i++) if (want.shelf9.indexOf(got.shelf9[i]) < 0) return got.shelf9[i] + ' was put on the shelf, and that wasn’t asked for.';
    return '';
  };

  /* What Level 4's cmdlets are for, and how they're typed. */
  var SYN7 = { 'Invoke-RestMethod': 'Sends an HTTP or HTTPS request to a RESTful web service.', 'Invoke-WebRequest': 'Gets content from a web page on the Internet.', 'Measure-Command': 'Measures the time it takes to run script blocks and cmdlets.', 'Get-ItemPropertyValue': 'Gets the value for one or more properties of a specified item.', 'Set-ItemProperty': 'Creates or changes the value of a property of an item.',
    'New-ItemProperty': 'Creates a new property for an item and sets its value.', 'New-PSSession': 'Creates a persistent connection to a local or remote computer.', 'Get-PSSession': 'Gets the PowerShell sessions on local and remote computers.', 'Remove-PSSession': 'Closes one or more PowerShell sessions (PSSessions).', 'Start-Job': 'Starts a PowerShell background job.', 'Get-Job': 'Gets PowerShell background jobs that are running in the current session.',
    'Wait-Job': 'Waits until one or all of the PowerShell jobs running in the session are in a terminating state.', 'Receive-Job': 'Gets the results of the PowerShell background jobs in the current session.', 'Stop-Job': 'Stops a PowerShell background job.', 'Remove-Job': 'Deletes a PowerShell background job.', 'Read-Host': 'Reads a line of input from the console.', 'Get-Credential': 'Gets a credential object based on a user name and password.',
    'ConvertFrom-SecureString': 'Converts a secure string to an encrypted standard string.', 'Export-Clixml': 'Creates an XML-based representation of an object or objects and stores it in a file.', 'Import-Clixml': 'Imports a CLIXML file and creates corresponding objects in PowerShell.', 'Start-Transcript': 'Creates a record of all or part of a PowerShell session to a text file.', 'Stop-Transcript': 'Stops a transcript.',
    'Invoke-Expression': 'Runs commands or expressions on the local computer.', 'ConvertTo-Html': 'Converts .NET objects into HTML that can be displayed in a Web browser.' };
  /* Level 5 */
  SYN7['Compare-Object'] = 'Compares two sets of objects.'; SYN7['Out-Host'] = 'Sends output to the command line.'; SYN7['Out-Default'] = 'Sends the output to the default formatter and to the default output cmdlet.'; SYN7['New-Object'] = 'Creates an instance of a Microsoft .NET Framework or COM object.';
  HELP6['Compare-Object'] = ['[-ReferenceObject] <PSObject[]> [-DifferenceObject] <PSObject[]> [-Property <Object[]>] [-IncludeEqual] [-ExcludeDifferent] [-PassThru]', ['What’s changed?', 'Compare-Object $before $after -Property Name, Length', '=> is only in the second list, and <= only in the first. Nothing at all means that they’re the same.']];
  HELP6['Out-Host'] = ['[-InputObject <PSObject>] [-Paging]', ['Show it, and time it', 'Measure-Command { .\\report.ps1 | Out-Host }', '']]; HELP6['New-Object'] = ['[-TypeName] <String> [[-ArgumentList] <Object[]>] [-Property <IDictionary>]', ['One of your own', 'New-Object Laptop -ArgumentList "LAP-01"', 'The same as [Laptop]::new("LAP-01").']];
  /* … and Level 5's. A module's commands have their help with them, so theirs goes straight into SYN. */
  [['Set-AuthenticodeSignature', 'Adds an Authenticode signature to a PowerShell script or other file.', '[-FilePath] <String[]> [-Certificate] <X509Certificate2> [-TimestampServer <String>] [-IncludeChain <String>]', ['Sign a script', '$cert = Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert; Set-AuthenticodeSignature .\\sweep.ps1 -Certificate $cert', 'Sign it last. Any change afterwards means signing it again.']],
    ['Get-AuthenticodeSignature', 'Gets information about the Authenticode signature for a file.', '[-FilePath] <String[]>', ['Is it as its maker left it?', 'Get-AuthenticodeSignature .\\setup.exe | Format-List Status, StatusMessage', 'Valid, NotSigned and HashMismatch are the ones you’ll see most.']],
    ['New-SelfSignedCertificate', 'Creates a new self-signed certificate for testing purposes.', '[-Subject <String>] [-Type <CertificateType>] [-CertStoreLocation <String>] [-NotAfter <DateTime>]', ['A certificate to practise with', 'New-SelfSignedCertificate -Subject "CN=Sam" -Type CodeSigningCert -CertStoreLocation Cert:\\CurrentUser\\My', 'No other PC trusts it, because you vouched for yourself.']],
    ['Publish-Module', 'Publishes a specified module from the local computer to an online gallery.', '-Name <String> | -Path <String> [-Repository <String>] [-NuGetApiKey <String>] [-WhatIf]', ['Put it on the office’s shelf', 'Publish-Module -Path C:\\Tools\\SamTools -Repository Office', 'Each version can only be published once.']],
    ['Find-Module', 'Finds modules in a repository that match specified criteria.', '[[-Name] <String[]>] [-Repository <String[]>] [-AllVersions] [-RequiredVersion <String>]', ['What’s on the office’s shelf?', 'Find-Module -Repository Office', '']],
    ['Update-Module', 'Downloads and installs the newest version of specified modules from an online gallery to the local computer.', '[[-Name] <String[]>] [-RequiredVersion <String>] [-Force]', ['The newest one there is', 'Update-Module SamTools', 'It has to have been put on with Install-Module.']],
    ['Get-InstalledModule', 'Gets installed modules on a computer.', '[[-Name] <String[]>]', ['What came from a repository?', 'Get-InstalledModule', '']],
    ['Update-ModuleManifest', 'Updates a module manifest file.', '[-Path] <String> [-ModuleVersion <Version>] [-FunctionsToExport <String[]>] [-Description <String>]', ['A new version', 'Update-ModuleManifest .\\SamTools\\SamTools.psd1 -ModuleVersion 1.1.0', 'Do it before you sign the file: it writes the whole of it again.']],
    ['Register-PSRepository', 'Registers a PowerShell repository.', '[-Name] <String> [-SourceLocation] <Uri> [-InstallationPolicy <String>]', ['A shared folder as a shelf', 'Register-PSRepository Office -SourceLocation \\\\files\\Shared\\Modules -InstallationPolicy Trusted', '']],
    ['Get-PSRepository', 'Gets PowerShell repositories.', '[[-Name] <String[]>]', ['Where do modules come from?', 'Get-PSRepository', '']],
    ['Set-PSRepository', 'Sets values for a registered repository.', '[-Name] <String> [-SourceLocation <Uri>] [-InstallationPolicy <String>]', ['Stop asking every time', 'Set-PSRepository Office -InstallationPolicy Trusted', 'Only for a shelf that you’d trust with your eyes shut.']],
    ['Unregister-PSRepository', 'Unregisters a repository.', '[-Name] <String[]>', ['Forget one', 'Unregister-PSRepository Office', 'What’s in the folder stays there.']],
    ['Invoke-Pester', 'Runs Pester tests', '[[-Path] <String[]>] [-Output <String>] [-TagFilter <String[]>] [-ExcludeTagFilter <String[]>] [-PassThru]', ['Every test in this folder', 'Invoke-Pester', 'It looks for files that end .Tests.ps1.'], ['One line for each', 'Invoke-Pester .\\hire.Tests.ps1 -Output Detailed', '']],
    ['Describe', 'Creates a logical group of tests.', '[-Name] <String> [-Fixture] <ScriptBlock> [-ForEach <Object>] [-Tag <String[]>]', ['One command’s tests', 'Describe "Get-Cost" { It "is free for nothing" { Get-Cost 0 | Should -Be 0 } }', '']],
    ['Context', 'Provides logical grouping of It blocks within a single Describe block.', '[-Name] <String> [-Fixture] <ScriptBlock>', ['When things are different', 'Context "with no bikes" { }', '']],
    ['It', 'Validates the results of a test inside of a Describe block.', '[-Name] <String> [[-Test] <ScriptBlock>] [-ForEach <Object>] [-Skip]', ['One test', 'It "is free for nothing" { Get-Cost 0 | Should -Be 0 }', '']],
    ['Should', 'Should is a keyword that is used to define an assertion inside an It block.', '[-Be <Object>] [-BeExactly <Object>] [-BeTrue] [-BeNullOrEmpty] [-Match <String>] [-HaveCount <Int32>] [-Throw <String>] [-Not]', ['Exactly this', 'Get-Cost 0 | Should -Be 0', ''], ['An error, please', '{ Get-Cost -5 } | Should -Throw', 'The curly brackets matter: without them the error comes before Should does.']],
    ['Mock', 'Mocks the behavior of an existing command with an alternate implementation.', '[-CommandName] <String> [[-MockWith] <ScriptBlock>] [-ParameterFilter <ScriptBlock>]', ['Instead of a website', 'Mock Invoke-RestMethod { [PSCustomObject]@{ bikes = 3 } }', '']],
    ['Invoke-ScriptAnalyzer', 'Evaluates a script or module based on selected best practice rules', '[-Path] <String> [-Severity <String[]>] [-IncludeRule <String[]>] [-ExcludeRule <String[]>] [-Recurse] [-Fix]', ['Advice about a script', 'Invoke-ScriptAnalyzer .\\sweep.ps1', 'Nothing at all means it has no advice.'], ['Only what matters most', 'Invoke-ScriptAnalyzer .\\Scripts -Severity Error, Warning', '']],
    ['Get-ScriptAnalyzerRule', 'Gets the script analyzer rules on the local computer.', '[[-Name] <String[]>] [-Severity <String[]>]', ['Every rule about aliases', 'Get-ScriptAnalyzerRule *Alias*', '']]
  ].forEach(function (x) { SYN7[x[0]] = SYN[x[0]] = x[1]; HELP6[x[0]] = [x[2]].concat(x.slice(3)); });
  NEW7.forEach(function (n) { if (SYN7[n]) SYN[n] = SYN7[n]; CMDLETS[low(n)].only6 = true; });
  HELP6['Invoke-RestMethod'] = ['[-Uri] <Uri> [-Method <WebRequestMethod>] [-Body <Object>] [-Headers <IDictionary>] [-ContentType <String>] [-OutFile <String>] [-TimeoutSec <Int32>]', ['Ask a site for data', 'Invoke-RestMethod https://api.town.example/weather', 'JSON comes back as objects.'], ['Send some', 'Invoke-RestMethod $url -Method Post -Body $json -ContentType "application/json"', '']];
  HELP6['Invoke-WebRequest'] = ['[-Uri] <Uri> [-UseBasicParsing] [-Method <WebRequestMethod>] [-Body <Object>] [-Headers <IDictionary>] [-OutFile <String>] [-TimeoutSec <Int32>]', ['Download a file', 'Invoke-WebRequest https://api.town.example/map.pdf -OutFile map.pdf -UseBasicParsing', 'Without -UseBasicParsing, it stops and asks first.']];
  HELP6['Measure-Command'] = ['[-Expression] <ScriptBlock>', ['How long does it take?', '(Measure-Command { Get-ChildItem -Recurse }).TotalSeconds', 'What the block would have shown isn’t shown.']];
  HELP6['Get-ItemPropertyValue'] = ['[[-Path] <String[]>] [-Name] <String[]>', ['One value from the registry', 'Get-ItemPropertyValue HKCU:\\Environment -Name TEMP', '']];
  HELP6['Set-ItemProperty'] = ['[-Path] <String[]> [-Name] <String> [-Value] <Object> [-Type <RegistryValueKind>] [-WhatIf]', ['Change a value in the registry', 'Set-ItemProperty HKCU:\\Software\\Loop -Name Sound -Value 1', 'Makes the value if it isn’t there. The key has to be there already.']];
  HELP6['New-PSSession'] = ['[[-ComputerName] <String[]>] [-Credential <PSCredential>] [-Name <String[]>]', ['A connection that stays open', '$s = New-PSSession RECEPTION-PC', 'Use it with Invoke-Command -Session $s, and close it with Remove-PSSession $s.']];
  HELP6['Start-Job'] = ['[-ScriptBlock] <ScriptBlock> [-Name <String>] [-ArgumentList <Object[]>]', ['Something slow, in the background', '$job = Start-Job { Get-ChildItem C:\\ -Recurse }', 'It runs in a PowerShell of its own, so it can’t see your variables without $using:.']];
  HELP6['Wait-Job'] = ['[-Job] <Job[]> [-Timeout <Int32>] [-Any]', ['Wait for them all', '$jobs | Wait-Job', '']]; HELP6['Get-Job'] = ['[[-Id] <Int32[]>] [-Name <String[]>] [-State <JobState>]', ['What’s running?', 'Get-Job', '']];
  HELP6['Receive-Job'] = ['[-Job] <Job[]> [-Keep] [-Wait] [-AutoRemoveJob]', ['What did it find?', 'Receive-Job $job', 'Gives it once, unless there’s a -Keep.']]; HELP6['Remove-Job'] = ['[-Job] <Job[]> [-Force]', ['Clear it away', 'Remove-Job $job', '']];
  HELP6['Get-Credential'] = ['[[-Credential] <PSCredential>] [-Message <String>] [-UserName <String>]', ['Ask for a password', '$cred = Get-Credential board', 'A box asks for it, so that it’s never in your script.']];
  HELP6['Export-Clixml'] = ['[-Path] <String> [-InputObject <PSObject>] [-Force]', ['Save a sign-in', 'Get-Credential board | Export-Clixml board.xml', 'Only you, on this PC, can read the password back.']]; HELP6['Import-Clixml'] = ['[-Path] <String[]>', ['Read it back', '$cred = Import-Clixml board.xml', '']];
  HELP6['Read-Host'] = ['[[-Prompt] <Object>] [-AsSecureString]', ['Ask whoever’s there', '$name = Read-Host "Name"', '']];
  HELP6['Start-Transcript'] = ['[[-Path] <String>] [-Append] [-Force]', ['Keep what’s shown', 'Start-Transcript C:\\Tools\\log.txt -Append', 'Stop-Transcript ends it.']]; HELP6['Stop-Transcript'] = ['', ['Stop keeping it', 'Stop-Transcript', '']];
  HELP6['ConvertTo-Html'] = ['[[-Property] <Object[]>] [-Title <String>] [-PreContent <String[]>] [-Fragment]', ['A page of files', 'Get-ChildItem | ConvertTo-Html Name, Length | Set-Content files.html', ''], ['Just the table', 'Get-ChildItem | ConvertTo-Html Name, Length -Fragment', '']];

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
  /* The PowerShell course's help sheet: its own wording for the cmdlets it teaches, then the parts of the language the answer uses. */
  var MAN6 = {
    'Get-Location': 'Get-Location: which folder you’re in', 'Set-Location': 'Set-Location (cd): go into another folder\nSet-Location ..  the folder above', 'Get-Item': 'Get-Item: one file or folder, as an object\n(Get-Item notes.txt).Length  one fact about it',
    'Get-ChildItem': 'Get-ChildItem (ls): what’s in a folder\nGet-ChildItem Documents\nGet-ChildItem *.jpg  only names ending in .jpg', 'New-Item': 'New-Item: make a file\nNew-Item -ItemType Directory Old  make a folder',
    'Copy-Item': 'Copy-Item: copy a file\nCopy-Item notes.txt Desktop  what, then where to', 'Move-Item': 'Move-Item: move a file\nMove-Item notes.txt Old  what, then where to\n-WhatIf  say what would happen, and do nothing', 'Rename-Item': 'Rename-Item: change a name\nRename-Item notes.txt jobs.txt',
    'Remove-Item': 'Remove-Item: delete, for good\n-WhatIf  say what would go, and delete nothing', 'Test-Path': 'Test-Path: True if it’s there, False if not\nTest-Path Documents\\notes.txt', 'Get-Member': 'Get-Member: what an object has, and can do\nGet-Item notes.txt | Get-Member', 'Get-Alias': 'Get-Alias ls: what a short name stands for',
    'Get-Date': 'Get-Date: the date and time\nGet-Date -Format yyyy-MM-dd  year, month, day', 'Get-Help': 'Get-Help: what a cmdlet is for, and how it’s typed\nGet-Help Get-Date -Examples  just the examples', 'Get-Command': 'Get-Command: find commands by name\nGet-Command *date*  any with date in the name',
    'Select-Object': 'Select-Object: choose which properties to show, or how many objects\nSelect-Object Name, Length\nSelect-Object -First 3', 'Where-Object': 'Where-Object: keep the ones that pass a test\nWhere-Object { $_.Length -gt 1MB }  $_ is the one being looked at', 'Sort-Object': 'Sort-Object: put them in order\nSort-Object Length -Descending  biggest first',
    'Measure-Object': 'Measure-Object: count them\nMeasure-Object Length -Sum  and add up a property', 'ForEach-Object': 'ForEach-Object: do something with each one\nForEach-Object { $_.Name }', 'Out-Null': 'Out-Null: throw away what a command shows', 'Get-Random': 'Get-Random -Minimum 1 -Maximum 7: a number from 1 to 6',
    'Set-Content': 'Set-Content: write a file, replacing what was in it\nSet-Content notes.txt "a line"', 'Add-Content': 'Add-Content: add a line to the end of a file\nAdd-Content notes.txt "another line"', 'Get-Content': 'Get-Content: show what’s in a file'
  };
  var LANG6 = [[/^\s*\$\w+\s*=/m, '$name = "Sam": keep a value under a name\n$name  show it'], [/"[^"\n]*\$\w/, '"Hello, $name": double quotes fill in a variable'], [/"[^"\n]*\$\(/, '"Size: $($file.Length)": work out a part of the text first'], [/[)\w\]]\.(?!ps1|txt|jpg|pdf|xlsx|docx|exe|iso)[A-Za-z]+/, 'A dot: one fact about an object\n$file.Length\n(Get-Date).Year'],
    [/=\s*("[^"\n]*"|\d+)\s*,/, '$list = "a", "b", "c": several values in one variable\n$list.Count  how many\n$list[0]  the first\n$list[-1]  the last'], [/\[math\]::round/i, '[math]::Round($n, 1): round to one decimal place'], [/\d[KMGT]B\b/i, '1KB, 1MB, 1GB: sizes, in bytes\n$bytes / 1GB  bytes as gigabytes'], [/\bif\s*\(/i, 'if ( ) { }: do something only when it’s true\nif ($n -eq 0) { "None" }'],
    [/\bforeach\s*\(/i, 'foreach ( ) { }: do it once for each one\nforeach ($f in $files) { $f.Name }'], [/-not\b/i, '-not: turn an answer round'], [/(^|[^->\w])>(?!>)\s*[^\s)]/m, '> file.txt: send what’s shown into a file']];
  var MORE6 = {
    'Import-Csv': 'Import-Csv: read a CSV file, one object for each row\nImport-Csv spending.csv', 'Export-Csv': 'Export-Csv: save objects as a CSV file\nExport-Csv shops.csv -NoTypeInformation', 'Group-Object': 'Group-Object: put the ones that share a value together\nGroup-Object Shop  each has a Name, a Count and a Group',
    'Select-String': 'Select-String: find lines in a file\nSelect-String log.txt -Pattern "ERROR"', 'ConvertFrom-Json': 'ConvertFrom-Json: turn JSON into an object\nGet-Content settings.json -Raw | ConvertFrom-Json', 'ConvertTo-Json': 'ConvertTo-Json: turn an object into JSON',
    'Write-Host': 'Write-Host: a message for the screen, never part of an answer', 'Write-Warning': 'Write-Warning: a message in yellow, for what needs a look'
  };
  Object.keys(MORE6).forEach(function (k) { MAN6[k] = MORE6[k]; });
  LANG6.push([/\bfunction\s+[\w-]+/i, 'function Get-Name { }: give a few lines a name, and use it like a cmdlet'], [/\bparam\s*\(/i, 'param($Path, $Count = 3): what it’s given. = sets what’s used when nothing is'], [/\breturn\b/i, 'return: hand this back, and stop here'], [/^\s*\.\s+\.?\\?\S+\.ps1/m, '. .\\tools.ps1: load a script’s functions into this window'],
    [/\[pscustomobject\]/i, '[PSCustomObject]@{ Name = "Tea"; Price = 2 }: an object of your own'], [/\[(double|int)\]/i, '[double]$text: treat text as a number\n[int]  a whole number'], [/-split\b/i, '-split: cut text into a list\n"a,b" -split ","'], [/-join\b/i, '-join: stick a list together\n$list -join ", "'],
    [/-replace\b/i, '-replace: swap every match\n$name -replace " ", "-"'], [/-(not)?match\b/i, '-match: does the text fit the pattern?\n$Matches[1]  what the first brackets caught'], [/\\d|\\w|\\\./, '\\d a digit, \\w a letter or digit, \\. a real dot\n+ one or more, {4} exactly four, ^ start, $ end'],
    [/\btry\s*\{/i, 'try { } catch { }: if something in try fails, do what’s in catch\n$_.Exception.Message  what went wrong'], [/-erroraction\s+stop|-ea\s+stop/i, '-ErrorAction Stop: make this cmdlet’s errors ones that catch can see'], [/\bfinally\s*\{/i, 'finally { }: done last, whether it worked or not'], [/\bthrow\b/i, 'throw "why": stop here, with an error of your own']);
  /* The help sheet and the error tips for Level 3. */
  var MORE7 = {
    'New-TimeSpan': 'New-TimeSpan: how long from one date to another\n(New-TimeSpan -End 2026-12-25).Days', 'Write-Verbose': 'Write-Verbose: a message shown only with -Verbose', 'Write-Error': 'Write-Error: an error of your own that lets the rest carry on', 'Get-Verb': 'Get-Verb re*: approved verbs for names',
    'New-ScheduledTaskAction': 'New-ScheduledTaskAction: what a task runs\n-Execute powershell.exe  the program\n-Argument "-NoProfile -File C:\\full\\path.ps1"  what comes after its name', 'New-ScheduledTaskTrigger': 'New-ScheduledTaskTrigger: when it runs\n-Daily -At 6pm\n-Weekly -DaysOfWeek Friday -At 16:30', 'New-ScheduledTaskSettingsSet': 'New-ScheduledTaskSettingsSet: how it behaves\n-StartWhenAvailable  catch up if the PC was off',
    'Register-ScheduledTask': 'Register-ScheduledTask: put it on the schedule\nRegister-ScheduledTask Name -Action $do -Trigger $when', 'Unregister-ScheduledTask': 'Unregister-ScheduledTask: take it off the schedule', 'Start-ScheduledTask': 'Start-ScheduledTask Name: run it now, to try it', 'Get-ScheduledTaskInfo': 'Get-ScheduledTaskInfo Name: when it last ran, and how it went\nLastTaskResult 0  it finished well',
    'Import-Module': 'Import-Module .\\Tools.psm1: load a module\n-Force  read it again after a change', 'Get-Module': 'Get-Module: modules loaded in this window\n-ListAvailable  ones that could be', 'Remove-Module': 'Remove-Module: unload one', 'Export-ModuleMember': 'Export-ModuleMember -Function A, B: only these can be used from outside',
    'New-ModuleManifest': 'New-ModuleManifest: a module’s name, version and author, in a .psd1 file\n-RootModule Tools.psm1  the file with the functions\n-ModuleVersion 1.0.0', 'Test-ModuleManifest': 'Test-ModuleManifest: check a .psd1 file', 'Find-Module': 'Find-Module: look in the PowerShell Gallery', 'Install-Module': 'Install-Module Name -Scope CurrentUser: install from the Gallery, just for you'
  };
  keys(MORE7).forEach(function (k) { MAN6[k] = MORE7[k]; });
  LANG6.push([/cmdletbinding\s*\(\s*supportsshouldprocess/i, '[CmdletBinding(SupportsShouldProcess)]: give a function -WhatIf and -Confirm'], [/cmdletbinding\s*\(\s*\)/i, '[CmdletBinding()]: give a function -Verbose and the rest, as cmdlets have'], [/\bmandatory\b/i, '[Parameter(Mandatory)]: it has to be given, or PowerShell asks for it'], [/valuefrompipeline/i, '[Parameter(ValueFromPipeline)]: take what comes down the pipe\nprocess { }  done once for each one'],
    [/\bbegin\s*\{/i, 'begin { }: done once, before the first\nend { }: done once, after the last'], [/validateset/i, '[ValidateSet("A", "B")]: only these will do'], [/validaterange/i, '[ValidateRange(1, 20)]: only from the first to the second'], [/\[switch\]/i, '[switch]$Name: off, unless it’s given\n-Recurse:$Recurse  pass it on to a cmdlet'], [/shouldprocess\s*\(/i, '$PSCmdlet.ShouldProcess("what", "do what"): False with -WhatIf, so nothing’s done'],
    [/\.adddays\s*\(/i, '$date.AddDays(-30): 30 days earlier'], [/\[datetime\]/i, '[datetime]"2026-12-25": text as a date, year first'], [/\.(total)?days\b/i, '($later - $earlier).Days: whole days between\n.TotalDays  with the part of a day'], [/\$psscriptroot/i, '$PSScriptRoot: the folder this script is in'], [/\$pscommandpath/i, '$PSCommandPath: this script’s own path'], [/(^|\s)@[A-Za-z]\w*/m, 'Get-ChildItem @settings: hand over a hash table of settings at once']);
  PSTIPS.unshift([/The input object cannot be bound to any parameters/, 'Something came down the pipe to a function that doesn’t take it. Its setting needs `[Parameter(ValueFromPipeline)]`.'],
    [/does not belong to the set/, 'Only the values listed in `[ValidateSet( )]` will do. The message lists them.'], [/(minimum|maximum) allowed range/, 'That number is outside what `[ValidateRange( )]` allows. The message says the limit.'],
    [/no valid module file was found/, 'PowerShell can’t find that module. For a file in this folder, start with `.\\`. For a name alone, it has to be in a folder of the same name, in one of `$env:PSModulePath`’s folders.'],
    [/Administrator rights are required to install modules/, 'Without an administrator, install it just for you: add `-Scope CurrentUser`.'], [/Cannot create a file when that file already exists[\s\S]*ScheduledTask/, 'There’s a task of that name already. `-Force` replaces it, and `Unregister-ScheduledTask` removes it.'],
    [/A parameter cannot be found that matches parameter name 'WhatIf'/, 'The function doesn’t offer `-WhatIf` yet. `[CmdletBinding(SupportsShouldProcess)]` gives it that, and `-Confirm`.'], [/command was found in the module/, 'PowerShell found the module, and couldn’t load it. `Import-Module` with its name shows why.']);
  /* The help sheet and the error tips for Level 4. */
  var MORE8 = {
    'Invoke-RestMethod': 'Invoke-RestMethod: ask a site for data, and get objects back\n-Method Post -Body $json -ContentType "application/json"  send some\n-Headers @{ }  a key, for sites that want one\n-Body @{ stop = "Station" }  questions, on a plain request', 'Invoke-WebRequest': 'Invoke-WebRequest: get a page or a file as it is\n-OutFile map.pdf  save it\n-UseBasicParsing  don’t stop and ask',
    'ConvertTo-Html': 'ConvertTo-Html: a table of objects as a web page\n-Title "PCs"  -Fragment  just the table', 'Measure-Command': 'Measure-Command { }: how long something takes\n.TotalSeconds  as a number', 'Get-CimInstance': 'Get-CimInstance Win32_OperatingSystem: ask Windows about itself\nWin32_ComputerSystem  Win32_LogicalDisk  Win32_BIOS  Win32_Processor\n-Filter "DriveType=3"  its own way of writing a test, with =',
    'Get-ItemProperty': 'Get-ItemProperty HKCU:\\…: every value in a registry key', 'Get-ItemPropertyValue': 'Get-ItemPropertyValue HKCU:\\… -Name X: just the one value', 'Set-ItemProperty': 'Set-ItemProperty HKCU:\\… -Name X -Value 1: change a value, or make it', 'Remove-ItemProperty': 'Remove-ItemProperty HKCU:\\… -Name X: take a value out',
    'Invoke-Command': 'Invoke-Command -ComputerName A, B -ScriptBlock { }: run it on other PCs\n$using:name  send one of your variables along\nPSComputerName  which PC an answer came from', 'New-PSSession': 'New-PSSession A: a connection that stays open\nInvoke-Command -Session $s { }', 'Remove-PSSession': 'Remove-PSSession $s: close it',
    'Start-Job': 'Start-Job { }: run it in the background, in a PowerShell of its own\n$using:name  send a variable along', 'Get-Job': 'Get-Job: the jobs in this window, and how they’re getting on', 'Wait-Job': 'Wait-Job: wait until they’ve finished', 'Receive-Job': 'Receive-Job: what a job found\n-Keep  leave it there to be read again', 'Remove-Job': 'Remove-Job: clear a finished job away',
    'Get-Credential': 'Get-Credential NAME: ask for a password in a box\n.GetNetworkCredential().Password  the password as text', 'Export-Clixml': 'Export-Clixml file.xml: save a sign-in, so that only you on this PC can read it', 'Import-Clixml': 'Import-Clixml file.xml: read a saved sign-in back',
    'Start-Transcript': 'Start-Transcript C:\\full\\path.txt -Append: keep everything that’s shown in a file', 'Stop-Transcript': 'Stop-Transcript: stop keeping it. It’s safest in finally', 'Start-Sleep': 'Start-Sleep 5: wait five seconds', 'Read-Host': 'Read-Host "Name": ask whoever’s at the keyboard', 'Invoke-Expression': 'Invoke-Expression: run text as if you’d typed it. Never with text from somebody else'
  };
  keys(MORE8).forEach(function (k) { MAN6[k] = MORE8[k]; });
  LANG6.push([/\$using:/i, '$using:name: one of your variables, inside a block that runs somewhere else'], [/exception\.response/i, '[int]$_.Exception.Response.StatusCode: the number a site answered with, inside catch'], [/^\s*exit\s+\d/im, 'exit 1: finish, and say that it went wrong. 0 means it went well'],
    [/^\s*#requires/im, '#Requires -Version 5.1: refuse to run anywhere older\n#Requires -RunAsAdministrator'], [/getnetworkcredential/i, '$cred.GetNetworkCredential().Password: the password out of a sign-in, as text'], [/-in\s/i, '-in: is it one of these?\n$code -in 400, 404']);
  PSTIPS.unshift([/remote name could not be resolved/, 'There’s no site by that name, or the PC’s offline. Check the address letter by letter.'], [/operation has timed out/, 'The site took longer to answer than `-TimeoutSec` allows. It may be busy: try again later, or allow longer.'],
    [/\(400\) Bad Request|needs a place and a problem|Which stop\?|Which street\?|That isn’t JSON/, 'The site understood who you wanted, and not what you asked. Check the names and values you sent.'], [/\(401\) Unauthorized/, 'The site doesn’t know who’s asking. It wants a key, in `-Headers`, and it has to be right.'], [/\(404\) Not Found/, 'The site is there, and it has nothing at that address. Check the end of the address, and any names in it.'],
    [/\(405\) Method Not Allowed/, 'That address doesn’t take that kind of request. Reading is `Get`, which is what you have without `-Method`, and sending is `Post`.'], [/\(415\)|Send the (report|message) as JSON/, 'The site wants JSON, and was sent something else. `ConvertTo-Json` makes it, and `-ContentType "application/json"` says so.'],
    [/\(503\) Server Unavailable/, 'The site is there, and too busy to answer. It’s worth trying again in a little while.'], [/Cannot send a content-body with this verb-type/, 'Something can only be sent with `-Method Post`. A plain request just asks.'], [/hostname could not be parsed/, 'That isn’t a whole address. It starts with `https://`, then the site’s name: check that the variable in it isn’t empty.'],
    [/Requested registry access is not allowed/, 'HKLM: is for the whole PC, so changing it needs an administrator. HKCU: is yours.'], [/Property .* does not exist at path/, 'The key’s there, and it has no value of that name. `Get-ItemProperty` with only the key shows what it has.'], [/registry key at the specified path does not exist/, 'The key above it isn’t there either. `-Force` makes every key on the way.'],
    [/Invalid query/, '`-Filter` here has its own way of writing a test: `=` for equal, `<>` for not equal, and text in single quotes.'], [/contains a "#requires" statement for running as Administrator/, 'The script says that it needs an administrator, so none of it ran.'], [/contained a "#requires" statement/, 'The script says that it needs a newer PowerShell than this one, so none of it ran.'],
    [/Deserialized\./, 'That’s a copy, sent back from another PC or a job. It has the facts, and it can’t do anything. Call the method where the real one is, inside the block.'], [/job is not finished/, 'It’s still running. `Wait-Job` waits for it, and `Stop-Job` stops it.'], [/cannot find the job/, 'There’s no job of that number or name in this window. `Get-Job` lists them.'],
    [/Key not valid for use in specified state/, 'That file was saved by somebody else, or on another PC. Only the person who saved it can read it, on the PC where they did.'], [/cannot protect plain text input/, '`-AsPlainText` needs `-Force` too, to say that you know the text is there to be seen.'], [/user name or password is incorrect/, 'The other PC didn’t accept that name and password.'],
    [/not currently transcribing/, 'There’s no transcript running to stop. `Start-Transcript` starts one.']);
  /* The help sheet and the error tips for Level 5. */
  var MORE9 = {
    'Invoke-Pester': 'Invoke-Pester: run the tests in every file that ends .Tests.ps1\nInvoke-Pester .\\hire.Tests.ps1  just one file\n-Output Detailed  a line for each test\n-PassThru  hand the results back, with .FailedCount', 'Describe': 'Describe "Get-Cost" { }: the tests for one command', 'Context': 'Context "with no bikes" { }: tests that share something',
    'It': 'It "is free for nothing" { }: one test. The name says what should be true', 'Should': 'Should: what the answer has to be\nShould -Be 0  the same\nShould -HaveCount 3  that many\nShould -Match "word"  has that in it\n{ } | Should -Throw  an error, and it needs the curly brackets',
    'BeforeAll': 'BeforeAll { }: done once, before the tests in this block', 'BeforeEach': 'BeforeEach { }: done again before every test', 'AfterEach': 'AfterEach { }: done after every test, even one that fails', 'AfterAll': 'AfterAll { }: done once, at the end', 'BeforeDiscovery': 'BeforeDiscovery { }: done first of all, to make the list for -ForEach',
    'Mock': 'Mock Invoke-RestMethod { }: while the tests run, do this instead', 'Should-Invoke': 'Should-Invoke Name -Times 1 -Exactly: was it used, and how often?', 'Invoke-ScriptAnalyzer': 'Invoke-ScriptAnalyzer .\\sweep.ps1: advice about a script, or a whole folder\n-Severity Error, Warning  only what matters most\n-ExcludeRule PSAvoidUsingWriteHost  leave a rule out\n-Fix  put right what it can', 'Get-ScriptAnalyzerRule': 'Get-ScriptAnalyzerRule: the rules it knows',
    'Get-AuthenticodeSignature': 'Get-AuthenticodeSignature file: who signed it, and has it changed since?\n.Status  Valid, NotSigned or HashMismatch', 'Set-AuthenticodeSignature': 'Set-AuthenticodeSignature file -Certificate $cert: sign it. Do this last', 'New-SelfSignedCertificate': 'New-SelfSignedCertificate: a certificate to practise with',
    'Register-PSRepository': 'Register-PSRepository Name -SourceLocation \\\\server\\folder: a shelf for modules\n-InstallationPolicy Trusted  don’t ask each time', 'Get-PSRepository': 'Get-PSRepository: where modules can come from', 'Publish-Module': 'Publish-Module -Path .\\SamTools -Repository Office: put a module on the shelf',
    'Update-Module': 'Update-Module SamTools: the newest version there is', 'Update-ModuleManifest': 'Update-ModuleManifest .\\SamTools.psd1 -ModuleVersion 1.1.0: change what the manifest says', 'Get-InstalledModule': 'Get-InstalledModule: the ones that came from a repository', 'Compare-Object': 'Compare-Object $old $new: what’s different?\n=>  only in the second\n<=  only in the first'
  };
  keys(MORE9).forEach(function (k) { MAN6[k] = MORE9[k]; });
  LANG6.push([/^\s*class\s+\w+/im, 'class Laptop { [string]$Name }: a kind of object of your own\n[Laptop]::new()  make one'], [/^\s*enum\s+\w+/im, 'enum Grade { Good; Poor }: a short list of words\n[Grade]::Good  one of them'], [/\$this\b/i, '$this: inside a class, the object itself'],
    [/list\[\w+\]/i, '$list = [Collections.Generic.List[string]]::new()\n$list.Add("one"): a list that can grow without being copied'], [/hashset\[/i, '[Collections.Generic.HashSet[string]]: quick at .Contains(), and never holds the same thing twice'], [/-parallel\b/i, 'ForEach-Object -Parallel is PowerShell 7 only'],
    [/-foreach\s+@?\(|-foreach\s+\$/i, '-ForEach @( @{ N = 1 }, @{ N = 2 } ): the same test, once for each\n<N>  in the name shows which'], [/testdrive:/i, 'TestDrive:  a folder for tests, empty at the start and gone at the end'], [/\[version\]/i, '[version]"1.10.0": a version number, so that 1.10 is more than 1.9']);
  PSTIPS.unshift([/Expected .* but got|Expected .* to be thrown/, 'That’s a test doing its job. Read it as: this is what the test wanted, and this is what came back. Then decide which of the two is wrong.'], [/Unable to find type \[/, 'PowerShell doesn’t know that kind of object. Check the spelling, and check that the class is above the line that uses it.'],
    [/property '.*' cannot be found on this object/, 'The object has no property of that name to change. A class only has the ones that were written in it, which is how it catches a spelling mistake.'], [/Unable to match the identifier name/, 'That isn’t one of the words in the list. The message gives the ones that are.'],
    [/is not digitally signed/, 'The policy here only runs signed scripts. If it’s yours, and you’ve read it, sign it with `Set-AuthenticodeSignature`.'], [/contents of file .* might have been changed/, 'The script has changed since it was signed. Find out what changed, and only then sign it again.'],
    [/No match was found for the specified search criteria/, 'Nothing by that name is in the places PowerShell looked. `Get-PSRepository` lists them, and `Find-Module` with a `*` in the name looks wider.'], [/(is already available in the repository|current version .* is already)/, 'That version’s on the shelf already, and a version never changes once it’s out. Give this one a higher number.'],
    [/Module Repository '.*' exists/, 'There’s a repository of that name already. `Set-PSRepository` changes it.']);
  function help(sol, setup) {
    var r = run(sol, { setup: setup }), out = [], own = r.sim.lang6;
    /* a script's own file isn't the only thing that ran: its tests and modules have commands of their own, which aren't part of the answer */
    var said = function (k) { return !/^[A-Z]\w*(-\w+)?$/.test(k) || low(sol).indexOf(low(k)) >= 0 || keys(ALIAS).some(function (a) { return ALIAS[a] === k && new RegExp('(^|[^\\w$.-])' + a.replace(/[?%]/g, '\\$&') + '(?![\\w-])', 'i').test(sol); }); };
    r.sim.keys.forEach(function (k) { var t = own && MAN6[k] || MAN[k]; if (t && (!own || said(k))) out.push(t); });
    if (own) LANG6.forEach(function (x) { if (x[0].test(sol)) out.push(x[1]); });
    return out;
  }
  function words_() { return ['dir', 'cd ', 'cd ..', 'type ', 'copy ', 'move ', 'del ', 'mkdir ', 'ipconfig', 'ipconfig /all', 'ping ', 'nslookup ', 'tasklist', 'taskkill /im ', 'net user', 'sfc /scannow', 'chkdsk', 'shutdown /r /t 0']; }
  /* The PowerShell course (language `ps`): the same PC, always opened in PowerShell. A step's own set-up can still add to that. */
  var psSetup = function (t) { return '@ps\n@lang\n' + (t || ''); }, psStep = function (s) { var o = {}, k; for (k in s) o[k] = s[k]; o.setup = psSetup(s.setup); return o; };
  var PSL = { run: function (code, opts) { var o = {}, k; for (k in opts || {}) o[k] = opts[k]; o.setup = psSetup(o.setup); return run(code, o); }, check: function (s, code) { return check(psStep(s), code); }, goal: function (s) { return goal(psStep(s)); },
    friendly: friendly, help: function (sol, setup) { return help(sol, psSetup(setup)); }, words: function () { return ['Get-ChildItem', 'Get-Content ', 'Get-Help ', 'Get-Member', 'Where-Object { $_.', 'Sort-Object ', 'Select-Object ', 'ForEach-Object { ', 'Measure-Object ']; }, PC: PC };
  return { ps: PSL, run: run, check: check, goal: goal, friendly: friendly, help: help, words: words_, shape: shape, differ: differ, PC: PC };
})();
if (typeof module !== 'undefined') module.exports = LOOP_WIN;
