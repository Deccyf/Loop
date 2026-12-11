  /* ── Linux, Level 5: timers and units that look after themselves, umask, shared folders and access lists, sudo rules,
     load and memory, priorities, and a tool of your own installed properly. ── */

  /* /etc/sudoers and its README, as Ubuntu 24.04 ships them */
  var SUDOERS = "#\n# This file MUST be edited with the 'visudo' command as root.\n#\n# Please consider adding local content in /etc/sudoers.d/ instead of\n# directly modifying this file.\n#\n# See the man page for details on how to write a sudoers file.\n#\nDefaults\tenv_reset\nDefaults\tmail_badpass\nDefaults\tsecure_path=\"/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin\"\n\n# This fixes CVE-2005-4890 and possibly breaks some versions of kdesu\n# (#1011624, https://bugs.kde.org/show_bug.cgi?id=452532)\nDefaults\tuse_pty\n\n# This preserves proxy settings from user environments of root\n# equivalent users (group sudo)\n#Defaults:%sudo env_keep += \"http_proxy https_proxy ftp_proxy all_proxy no_proxy\"\n\n# This allows running arbitrary commands, but so does ALL, and it means\n# different sudoers have their choice of editor respected.\n#Defaults:%sudo env_keep += \"EDITOR\"\n\n# Completely harmless preservation of a user preference.\n#Defaults:%sudo env_keep += \"GREP_COLOR\"\n\n# While you shouldn't normally run git as root, you need to with etckeeper\n#Defaults:%sudo env_keep += \"GIT_AUTHOR_* GIT_COMMITTER_*\"\n\n# Per-user preferences; root won't have sensible values for them.\n#Defaults:%sudo env_keep += \"EMAIL DEBEMAIL DEBFULLNAME\"\n\n# \"sudo scp\" or \"sudo rsync\" should be able to use your SSH agent.\n#Defaults:%sudo env_keep += \"SSH_AGENT_PID SSH_AUTH_SOCK\"\n\n# Ditto for GPG agent\n#Defaults:%sudo env_keep += \"GPG_AGENT_INFO\"\n\n# Host alias specification\n\n# User alias specification\n\n# Cmnd alias specification\n\n# User privilege specification\nroot\tALL=(ALL:ALL) ALL\n\n# Members of the admin group may gain root privileges\n%admin ALL=(ALL) ALL\n\n# Allow members of group sudo to execute any command\n%sudo\tALL=(ALL:ALL) ALL\n\n# See sudoers(5) for more information on \"@include\" directives:\n\n@includedir /etc/sudoers.d\n";
  var SUDOERS_README = "#\n# The default /etc/sudoers file created on installation of the\n# sudo  package now includes the directive:\n# \n# \t@includedir /etc/sudoers.d\n# \n# This will cause sudo to read and parse any files in the /etc/sudoers.d \n# directory that do not end in '~' or contain a '.' character, if it\n# exists. It is not an error if the directory does not exist.\n# \n# Note also, that because sudoers contents can vary widely, no attempt is \n# made to add this directive to existing sudoers files on upgrade.  Feel free\n# to add the above directive to the end of your /etc/sudoers file to enable \n# this functionality for existing installations if you wish!\n# Sudo versions older than 1.9.1 will only support the old syntax\n# #includedir. That means that the sudo versions in Debian bullseye (11)\n# and later will happily accept both @includedir and #includedir.\n#\n# Finally, please note that using the visudo command is the recommended way\n# to update sudoers content, since it protects against many failure modes.\n# See the man page for visudo and sudoers for more information.\n#\n";

  /* ── sudo's rules: /etc/sudoers, then each file in /etc/sudoers.d whose name has no dot and doesn't end in ~ ── */
  var SUDO_USAGE = 'usage: sudo -h | -K | -k | -V\nusage: sudo -v [-ABkNnS] [-g group] [-h host] [-p prompt] [-u user]\nusage: sudo -l [-ABkNnS] [-g group] [-h host] [-p prompt] [-U user]\n            [-u user] [command [arg ...]]\nusage: sudo [-ABbEHkNnPS] [-r role] [-t type] [-C num] [-D directory]\n            [-g group] [-h host] [-p prompt] [-R directory] [-T timeout]\n            [-u user] [VAR=value] [-i | -s] [command [arg ...]]\nusage: sudo -e [-ABkNnS] [-r role] [-t type] [-C num] [-D directory]\n            [-g group] [-h host] [-p prompt] [-R directory] [-T timeout]\n            [-u user] file ...';
  var SUDO_DEFAULTS = '    env_reset, mail_badpass,\n    secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin,\n    use_pty\n';
  var sudoFiles = function (sim) {
    var out = ['/etc/sudoers'], d = sim.node('/etc/sudoers.d');
    if (d && d.t === 'd') keys(d.kids).forEach(function (k) { if (k.indexOf('.') < 0 && !/~$/.test(k) && d.kids[k].t === 'f') out.push('/etc/sudoers.d/' + k); });
    return out;
  };
  /* One file of rules, read as sudo reads it. -> { rules: [{ who, runas, tags, cmds }], err } where err is sudo's own report of the first mistake */
  function sudoParse(text, label) {
    var rules = [], err = null, all = lines(text), i, l, m, rest, at, items, tags, k, item, w, pos, runas;
    var fault = function (n, col, msg, line, len) { return label + ':' + n + ':' + col + ': ' + msg + '\n' + line + '\n' + new Array(col).join(' ') + '^' + new Array(Math.max(1, len)).join('~'); };
    for (i = 0; i < all.length && !err; i++) {
      l = all[i].replace(/\s+$/, '');
      if (/^\s*$/.test(l) || /^\s*#(?!include)/.test(l) || /^\s*[@#]include(dir)?\s/.test(l) || /^\s*Defaults\b/.test(l) || /^\s*(User|Runas|Host|Cmnd|Cmd)_Alias\s/.test(l)) continue;
      m = /^(\s*\S+\s+[^\s=]+\s*=\s*)(\([^)]*\)\s*)?(.*)$/.exec(l);
      if (!m) { pos = (/^\s*\S+\s+\S+\s*/.exec(l) || [''])[0].length + 1; err = fault(i + 1, Math.min(pos, l.length + 1), 'syntax error', l, ((/^\S+/.exec(l.slice(pos - 1)) || [''])[0]).length); break; }
      runas = m[2] ? m[2].trim().slice(1, -1).split(':').map(function (x) { return x.trim(); }) : ['root'];
      rest = m[3]; at = m[1].length + (m[2] || '').length;
      items = []; pos = 0;
      rest.split(',').forEach(function (part) { items.push({ s: part, at: at + pos }); pos += part.length + 1; });
      tags = {}; k = { who: l.trim().split(/\s+/)[0], runas: runas, cmds: [], tags: {} };
      for (w = 0; w < items.length && !err; w++) {
        item = items[w].s; pos = items[w].at;
        while (/^\s/.test(item)) { item = item.slice(1); pos++; }
        while ((m = /^(NOPASSWD|PASSWD|SETENV|NOSETENV|NOEXEC|EXEC|LOG_INPUT|NOLOG_INPUT|LOG_OUTPUT|NOLOG_OUTPUT|MAIL|NOMAIL|FOLLOW|NOFOLLOW|INTERCEPT|NOINTERCEPT)\s*:\s*/.exec(item))) { tags[m[1]] = true; item = item.slice(m[0].length); pos += m[0].length; }
        item = item.replace(/\s+$/, '');
        if (item === '') { err = fault(i + 1, pos + 1, 'syntax error', l, 1); break; }
        if ((m = /^([A-Z][A-Z_]*)(\s+)(\S+)/.exec(item)) && m[1] !== 'ALL') { err = fault(i + 1, pos + m[1].length + m[2].length + 1, 'syntax error', l, m[3].length); break; }
        if (item !== 'ALL' && item.charAt(0) !== '/' && !/^[A-Z][A-Z0-9_]*$/.test(item) && item !== 'sudoedit' && !/^sudoedit\s/.test(item)) { err = fault(i + 1, pos + 1, 'expected a fully-qualified path name', l, (/^\S+/.exec(item) || [''])[0].length); break; }
        k.cmds.push(item);
      }
      k.tags = tags;
      if (!err) rules.push(k);
    }
    return { rules: rules, err: err };
  }
  P.sudoRead = function (quiet) {                       // every file sudo would read: its rules, and what it would complain about
    var self = this, out = { rules: [], errs: [], perms: [], files: [] };
    sudoFiles(this).forEach(function (p) {
      var n = self.node(p), r;
      if (!n) return;
      if (n.mode & 2) { out.perms.push('sudo: ' + p + ' is world writable'); return; }
      r = sudoParse(n.data, p);
      out.files.push({ p: p, n: n, err: r.err });
      if (r.err) out.errs.push(r.err); else out.rules = out.rules.concat(r.rules);
    });
    return out;
  };
  P.sudoWarn = function (res) {                         // a broken rule is reported every time sudo runs, and that file's rules are left out
    var r = this.sudoRead();
    if (r.perms.length || r.errs.length) { res.err = res.err.concat(r.perms, r.errs); res.info = true; }
  };
  P.groupsOf = function (user) {
    var a = this.acct(), u = a.u[user], out = [];
    if (!u) return null;
    keys(a.g).forEach(function (g) { if (a.g[g].gid === u.gid) out.unshift(g); else if (a.g[g].who.indexOf(user) >= 0) out.push(g); });
    return out;
  };
  P.sudoList = function (user) {
    var self = this, gs = this.groupsOf(user), r = this.sudoRead(), mine, lines2 = [];
    mine = r.rules.filter(function (k) { return k.who === 'ALL' || k.who === user || (k.who.charAt(0) === '%' && gs.indexOf(k.who.slice(1)) >= 0); });
    mine.forEach(function (k) {
      var t = keys(k.tags).map(function (x) { return x + ': '; }).join('');
      lines2.push('    (' + k.runas.join(' : ') + ') ' + t + k.cmds.join(', '));
    });
    if (!lines2.length) return { text: 'User ' + user + ' is not allowed to run sudo on ' + HOST + '.\n', warn: r.perms.concat(r.errs) };
    return { text: 'Matching Defaults entries for ' + user + ' on ' + HOST + ':\n' + SUDO_DEFAULTS + '\nUser ' + user + ' may run the following commands on ' + HOST + ':\n' + unlines(lines2), warn: r.perms.concat(r.errs) };
  };
  P.sudoOpts = function (args, stdin, res) {             // sudo with options: -u another user, -l to list what's allowed
    var a = args.slice(), user = null, list = false, other = null, f, was = this.su, wasAs = this.as, gs, r;
    while (a.length && a[0].charAt(0) === '-') {
      f = a.shift();
      if (f === '--') break;
      if (f === '-u' || f === '--user') user = a.shift(); else if (/^-u./.test(f)) user = f.slice(2);
      else if (f === '-U' || f === '--other-user') other = a.shift();
      else if (f === '-l' || f === '--list') list = true;
      else if (/^-[nEHSl]+$/.test(f)) { if (f.indexOf('l') >= 0) list = true; }
      else if (f === '-i' || f === '-s' || f === '--login' || f === '--shell') throw new Fail('sudo: this practice machine can’t open a shell of its own. Put sudo in front of each command instead');
      else if (f === '-k' || f === '-K' || f === '-v') return '';
      else throw new Fail('sudo: invalid option -- \'' + f.replace(/^-+/, '').charAt(0) + '\'\n' + SUDO_USAGE);
    }
    if (list) {
      if (other && !this.groupsOf(other)) throw new Fail('sudo: unknown user ' + other);
      if (other && !this.su && !this.groupsOf(USER).some(function (g) { return g === 'sudo'; })) throw new Fail('sudo: a password is required');
      r = this.sudoList(other || this.me());
      if (r.warn.length) { res.err = res.err.concat(r.warn); res.info = true; }
      return r.text;
    }
    if (!a.length) throw new Fail(SUDO_USAGE);
    this.sudoWarn(res);
    if (user !== null && user !== 'root') {
      gs = this.groupsOf(user);
      if (!gs) throw new Fail('sudo: unknown user ' + user + '\nsudo: error ' + 'initializing' + ' audit plugin sudoers_audit');
      this.su = false; this.as = { u: user, g: gs };
    } else this.su = true;
    try { return this.run(a, stdin, res); } finally { this.su = was; this.as = wasAs; }
  };

  /* ── access lists: one more user or group, beyond the owner, the group and everyone else ── */
  var permBits = function (p, n) { var b = 0, k, c; if (/^[0-7]$/.test(p)) return +p; for (k = 0; k < p.length; k++) { c = p.charAt(k); if (c === 'r') b |= 4; else if (c === 'w') b |= 2; else if (c === 'x') b |= 1; else if (c === 'X') { if (n.t === 'd' || (n.mode & 73)) b |= 1; } else if (c !== '-') return -1; } return b; };
  var permText = function (b) { return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); };
  var aclMask = function (a) { var m = a.grp, k; for (k in a.users) if (has(a.users, k)) m |= a.users[k]; for (k in a.groups) if (has(a.groups, k)) m |= a.groups[k]; return m; };
  function aclEntries(spec, withPerms, sim) {           // "u:kim:rw,g:editors:rX" -> [{ def, kind, name, perm, at }], or the character where it goes wrong
    var out = [], pos = 0, bad = null, acct = sim.acct();
    spec.split(',').forEach(function (e) {
      var at = pos + 1, p = e.split(':'), d = false, kind, name, perm;
      pos += e.length + 1;
      if (bad !== null) return;
      if (p[0] === 'd' || p[0] === 'default') { d = true; p.shift(); at += (e.indexOf(':') + 1); }
      if (p.length === (withPerms ? 2 : 1) && !/^(u|user|g|group|m|mask|o|other)$/.test(p[0])) p.unshift('u');      // kim:rw means the user kim
      kind = { u: 'u', user: 'u', g: 'g', group: 'g', m: 'm', mask: 'm', o: 'o', other: 'o' }[p[0]];
      if (!kind) { bad = at; return; }
      name = p[1] || '';
      if (name && kind === 'u' && !has(acct.u, name)) { bad = at + p[0].length + 1; return; }
      if (name && kind === 'g' && !has(acct.g, name)) { bad = at + p[0].length + 1; return; }
      if (withPerms) { perm = p[2]; if (perm === undefined || perm === '' || p.length > 3) { bad = at + e.length; return; } }
      out.push({ def: d, kind: kind, name: name, perm: perm });
    });
    return bad !== null ? { bad: bad } : { list: out };
  }
  Object.assign(CMDS, {
    umask: function (args) {
      var m, self = this;
      if (!args.length) return ('000' + this.umask.toString(8)).slice(-4) + '\n';
      if (args[0] === '-S') { m = 511 & ~this.umask; return 'u=' + permText(m >> 6).replace(/-/g, '') + ',g=' + permText((m >> 3) & 7).replace(/-/g, '') + ',o=' + permText(m & 7).replace(/-/g, '') + '\n'; }
      if (/^[0-7]{1,4}$/.test(args[0])) { this.umask = parseInt(args[0], 8) & 511; return ''; }
      if (/^\d+$/.test(args[0])) throw new Fail('bash: umask: ' + args[0] + ': octal number out of range');
      m = 511 & ~this.umask;
      args[0].split(',').forEach(function (part) {
        var q = /^([ugoa]*)=([rwx]*)$/.exec(part), b;
        if (!q) throw new Fail('bash: umask: `' + (part.replace(/^[ugoa]*/, '').charAt(0) || part.charAt(0)) + '\': invalid symbolic mode operator');
        b = permBits(q[2] || '-', { t: 'f', mode: 0 });
        [['u', 6], ['g', 3], ['o', 0]].forEach(function (w) { if (!q[1] || q[1].indexOf(w[0]) >= 0 || q[1].indexOf('a') >= 0) m = (m & ~(7 << w[1])) | (b << w[1]); });
      });
      self.umask = 511 & ~m; return '';
    },
    setfacl: function (args, stdin, res) {
      var self = this, a = args.slice(), ops = [], rec = false, defOnly = false, files = [], x, r;
      while (a.length) {
        x = a.shift();
        if (x === '-m' || x === '--modify' || x === '-x' || x === '--remove') { if (!a.length) throw new Fail('setfacl: option requires an argument -- \'' + x.replace(/^-+/, '').charAt(0) + '\'\nTry `setfacl --help\' for more information.', 2); ops.push({ op: x.charAt(1) === 'm' || x === '--modify' ? 'm' : 'x', spec: a.shift() }); }
        else if (/^-[bkRd]+$/.test(x)) x.slice(1).split('').forEach(function (c) { if (c === 'b') ops.push({ op: 'b' }); else if (c === 'k') ops.push({ op: 'k' }); else if (c === 'R') rec = true; else defOnly = true; });
        else if (/^-[bkRd]*[mx]$/.test(x)) { x.slice(1, -1).split('').forEach(function (c) { if (c === 'b') ops.push({ op: 'b' }); else if (c === 'k') ops.push({ op: 'k' }); else if (c === 'R') rec = true; else defOnly = true; }); ops.push({ op: x.slice(-1), spec: a.shift() }); }
        else if (x === '--remove-all') ops.push({ op: 'b' });
        else if (x === '--remove-default') ops.push({ op: 'k' });
        else if (x.charAt(0) === '-' && x.length > 1) throw new Fail('setfacl: invalid option -- \'' + x.charAt(1) + '\'\nTry `setfacl --help\' for more information.', 2);
        else files.push(x);
      }
      if (!ops.length) throw new Fail('setfacl 2.3.2 -- set file access control lists\nUsage: setfacl [-bkndRLP] { -m|-M|-x|-X ... } file ...\nTry `setfacl --help\' for more information.', 2);
      ops.forEach(function (o) {
        if (o.spec === undefined) return;
        r = aclEntries(o.spec, o.op === 'm', self);
        if (r.bad) throw new Fail('setfacl: Option -' + o.op + ': Invalid argument near character ' + r.bad, 2);
        o.list = r.list.map(function (e) { if (defOnly) e.def = true; return e; });
      });
      files.forEach(function (p) {
        var n = self.node(p);
        if (!n) { res.err.push('setfacl: ' + p + ': No such file or directory'); res.code = 1; return; }
        if (!self.su && n.own !== self.me()) { res.err.push('setfacl: ' + p + ': Operation not permitted'); res.code = 1; return; }
        (function walk(z, shown) {
          var bad = null;
          ops.forEach(function (o) {
            var acl;
            if (bad) return;
            if (o.op === 'b') { if (z.acl && z.acl.m) z.mode = (z.mode & ~56) | (z.acl.grp << 3); delete z.acl; return; }
            if (o.op === 'k') { if (z.acl) { delete z.acl.def; if (!z.acl.m) delete z.acl; } return; }
            o.list.forEach(function (e) {
              var b, d;
              if (bad) return;
              if (e.def && z.t !== 'd') { bad = 'setfacl: ' + shown + ': Only directories can have default ACLs'; return; }
              b = e.perm === undefined ? 0 : permBits(e.perm, z);
              if (b < 0) { bad = 'setfacl: Option -m: Invalid argument near character ' + (o.spec.indexOf(e.perm) + 1); return; }
              acl = z.acl || (z.acl = { users: {}, groups: {}, grp: (z.mode >> 3) & 7, m: false });
              if (e.def) {
                d = acl.def || (acl.def = { user: (z.mode >> 6) & 7, grp: acl.m ? acl.grp : (z.mode >> 3) & 7, other: z.mode & 7, users: {}, groups: {} });
                if (e.kind === 'u' && !e.name) d.user = b; else if (e.kind === 'o') d.other = b; else if (e.kind === 'm') { d.mask = b; d.maskSet = true; }
                else if (e.kind === 'g' && !e.name) d.grp = b;
                else if (o.op === 'm') (e.kind === 'u' ? d.users : d.groups)[e.name] = b; else delete (e.kind === 'u' ? d.users : d.groups)[e.name];
                if (!d.maskSet) { d.mask = aclMask(d); if (!keys(d.users).length && !keys(d.groups).length) delete d.mask; }
                return;
              }
              if (e.kind === 'u' && !e.name) z.mode = (z.mode & ~448) | (b << 6);
              else if (e.kind === 'o') z.mode = (z.mode & ~7) | b;
              else if (e.kind === 'm') { acl.m = true; acl.maskSet = b; }
              else if (e.kind === 'g' && !e.name) { if (acl.m) acl.grp = b; else { acl.grp = b; z.mode = (z.mode & ~56) | (b << 3); } }
              else if (o.op === 'm') (e.kind === 'u' ? acl.users : acl.groups)[e.name] = b;
              else delete (e.kind === 'u' ? acl.users : acl.groups)[e.name];
            });
            if (bad || !z.acl) return;
            acl = z.acl;
            if (keys(acl.users).length || keys(acl.groups).length || acl.maskSet !== undefined) acl.m = true;
            if (acl.m) { z.mode = (z.mode & ~56) | ((acl.maskSet !== undefined ? acl.maskSet : aclMask(acl)) << 3); delete acl.maskSet; }
            if (!acl.m && !acl.def) delete z.acl;
          });
          if (bad) { res.err.push(bad); res.code = /Invalid argument/.test(bad) ? 2 : 1; return; }
          if (rec && z.t === 'd') keys(z.kids).forEach(function (k) { walk(z.kids[k], shown.replace(/\/$/, '') + '/' + k); });
        })(n, p);
      });
      return '';
    },
    getfacl: function (args, stdin, res) {
      var self = this, abs = args.indexOf('-p') >= 0 || args.indexOf('--absolute-names') >= 0, files = args.filter(function (x) { return x.charAt(0) !== '-'; }), out = [], warned = false;
      if (!files.length) throw new Fail('Usage: getfacl [-aceEsRLPtpndvh] file ...\nTry `getfacl --help\' for more information.', 2);
      files.forEach(function (p) {
        var n = self.node(p), a, mask, l = [], eff, flags, k;
        if (!n) { res.err.push('getfacl: ' + p + ': No such file or directory'); res.code = 1; return; }
        if (p.charAt(0) === '/' && !abs && !warned) { res.err.push("getfacl: Removing leading '/' from absolute path names"); res.info = !res.code; warned = true; }
        a = n.acl && n.acl.m ? n.acl : null; mask = a ? (n.mode >> 3) & 7 : 7;
        eff = function (b) { return a && (b & mask) !== b ? '\t#effective:' + permText(b & mask) : ''; };
        l.push('# file: ' + (abs ? p : p.replace(/^\/+/, '')), '# owner: ' + n.own, '# group: ' + n.grp);
        flags = (n.mode & 2048 ? 's' : '-') + (n.mode & 1024 ? 's' : '-') + (n.mode & 512 ? 't' : '-');
        if (flags !== '---') l.push('# flags: ' + flags);
        l.push('user::' + permText((n.mode >> 6) & 7));
        if (a) keys(a.users).forEach(function (u) { l.push('user:' + u + ':' + permText(a.users[u]) + eff(a.users[u])); });
        l.push('group::' + permText(a ? a.grp : (n.mode >> 3) & 7) + eff(a ? a.grp : 0));
        if (a) { keys(a.groups).forEach(function (g) { l.push('group:' + g + ':' + permText(a.groups[g]) + eff(a.groups[g])); }); l.push('mask::' + permText(mask)); }
        l.push('other::' + permText(n.mode & 7));
        if (n.acl && n.acl.def) {
          k = n.acl.def;
          l.push('default:user::' + permText(k.user));
          keys(k.users).forEach(function (u) { l.push('default:user:' + u + ':' + permText(k.users[u])); });
          l.push('default:group::' + permText(k.grp));
          keys(k.groups).forEach(function (g) { l.push('default:group:' + g + ':' + permText(k.groups[g])); });
          if (k.mask !== undefined) l.push('default:mask::' + permText(k.mask));
          l.push('default:other::' + permText(k.other));
        }
        out.push(unlines(l));
      });
      return out.join('\n') + (out.length ? '\n' : '');
    },
    stat: function (args, stdin, res) {
      var self = this, fmt = null, files = [], i, a = this.acct(), uid = function (x) { return x === 'root' ? 0 : a.u[x] ? a.u[x].uid : 0; }, gid = function (x) { return x === 'root' ? 0 : a.g[x] ? a.g[x].gid : 0; };
      for (i = 0; i < args.length; i++) {
        if (args[i] === '-c' || args[i] === '--format' || args[i] === '--printf') fmt = args[++i];
        else if (/^--(format|printf)=/.test(args[i])) fmt = args[i].replace(/^--\w+=/, '');
        else if (/^-c./.test(args[i])) fmt = args[i].slice(2);
        else if (args[i] === '-L') continue;
        else files.push(args[i]);
      }
      if (fmt === undefined) throw new Fail("stat: option requires an argument -- 'c'\nTry 'stat --help' for more information.");
      if (!files.length) throw new Fail("stat: missing operand\nTry 'stat --help' for more information.");
      if (fmt === null) throw new Fail('stat: on this practice machine, stat answers with a format of your choosing: stat -c \'%a %U %G %n\' file\n  %a permissions as a number   %A as letters   %U owner   %G group\n  %s size   %F kind   %n name');
      return files.map(function (p) {
        var n = self.node(p, true);
        if (!n) { res.err.push("stat: cannot statx '" + p + "': No such file or directory"); res.code = 1; return null; }
        return fmt.replace(/%([aAUGugnNsFhyY%])/g, function (all, c) {
          if (c === 'a') return (n.mode & 4095).toString(8);
          if (c === 'A') return (n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-') + rwx(n.mode);
          if (c === 'U') return n.own; if (c === 'G') return n.grp; if (c === 'u') return String(uid(n.own)); if (c === 'g') return String(gid(n.grp));
          if (c === 'n') return p; if (c === 'N') return "'" + p + "'" + (n.t === 'l' ? " -> '" + n.to + "'" : '');
          if (c === 's') return String(sizeOf(n)); if (c === 'h') return n.t === 'd' ? '2' : '1';
          if (c === 'F') return n.t === 'd' ? 'directory' : n.t === 'l' ? 'symbolic link' : (n.data === '' && n.size === undefined ? 'regular empty file' : 'regular file');
          if (c === 'y') return '2026-' + (n.mt === NOW ? '12-06 10:30:00' : '11-28 09:15:00') + '.000000000 +0000';
          if (c === 'Y') return n.mt === NOW ? '1796553000' : '1795857300';
          return '%';
        }).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      }).filter(function (x) { return x !== null; }).map(function (x) { return x + '\n'; }).join('');
    },
    install: function (args, stdin, res) {
      var self = this, a = args.slice(), mode = 493, own = null, grp = null, dirs = false, lead = false, verbose = false, rest = [], x, dst, srcs, dn, acct = this.acct();
      while (a.length) {
        x = a.shift();
        if (x === '-m' || x === '--mode') mode = a.shift(); else if (/^-m./.test(x)) mode = x.slice(2); else if (/^--mode=/.test(x)) mode = x.slice(7);
        else if (x === '-o' || x === '--owner') own = a.shift(); else if (x === '-g' || x === '--group') grp = a.shift();
        else if (/^-[dDvCcp]+$/.test(x)) { if (x.indexOf('d') >= 0) dirs = true; if (x.indexOf('D') >= 0) lead = true; if (x.indexOf('v') >= 0) verbose = true; }
        else if (x.charAt(0) === '-' && x.length > 1) throw new Fail("install: invalid option -- '" + x.charAt(1) + "'\nTry 'install --help' for more information.");
        else rest.push(x);
      }
      if (typeof mode === 'string') { if (!/^[0-7]{3,4}$/.test(mode)) throw new Fail("install: invalid mode '" + mode + "'"); mode = oct(mode); }
      if (own && !has(acct.u, own)) throw new Fail("install: invalid user '" + own + "'");
      if (grp && !has(acct.g, grp)) throw new Fail("install: invalid group '" + grp + "'");
      var owner = function (p) { if ((own || grp) && !self.su) { res.err.push("install: cannot change ownership of '" + p + "': Operation not permitted"); res.code = 1; return false; } return true; };
      if (dirs) {
        if (!rest.length) throw new Fail("install: missing file operand\nTry 'install --help' for more information.");
        rest.forEach(function (p) { var r = {}; CMDS.mkdir.call(self, ['-p', p], null, r = { err: [], code: 0 }); if (r.code) { res.err = res.err.concat(r.err.map(function (e) { return e.replace(/^mkdir: cannot create directory/, 'install: cannot create directory'); })); res.code = 1; return; } var n = self.node(p); n.mode = mode; if (owner(p)) { if (own) n.own = own; if (grp) n.grp = grp; } if (verbose) res.out = (res.out || '') + "install: creating directory '" + p + "'\n"; });
        return res.out || '';
      }
      if (rest.length < 2) throw new Fail(rest.length ? "install: missing destination file operand after '" + rest[0] + "'\nTry 'install --help' for more information." : "install: missing file operand\nTry 'install --help' for more information.");
      dst = rest[rest.length - 1]; srcs = rest.slice(0, -1); dn = this.node(dst);
      if (srcs.length > 1 && (!dn || dn.t !== 'd')) throw new Fail("install: target '" + dst + "' is not a directory");
      var out = [];
      srcs.forEach(function (src) {
        var n = self.node(src), to = dn && dn.t === 'd' ? dst.replace(/\/$/, '') + '/' + self.parent(src).name : dst, at, d, f;
        if (!n) { res.err.push("install: cannot stat '" + src + "': No such file or directory"); res.code = 1; return; }
        if (n.t === 'd') { res.err.push("install: omitting directory '" + src + "'"); res.code = 1; return; }
        if (!self.can(n, 'r')) { res.err.push("install: cannot open '" + src + "' for reading: Permission denied"); res.code = 1; return; }
        at = self.parent(to); d = self.node(at.dir);
        if ((!d || d.t !== 'd') && lead) { CMDS.mkdir.call(self, ['-p', at.dir], null, { err: [], code: 0 }); d = self.node(at.dir); }
        if (!d || d.t !== 'd') { res.err.push("install: cannot create regular file '" + to + "': No such file or directory"); res.code = 1; return; }
        if (!self.can(d, 'w')) { res.err.push("install: cannot create regular file '" + to + "': Permission denied"); res.code = 1; return; }
        f = F(n.data, mode, self.me()); f.mt = NOW; if (n.size !== undefined) f.size = n.size;
        if (owner(to)) { if (own) f.own = own; if (grp) f.grp = grp; }
        d.kids[at.name] = f;
        if (verbose) out.push("'" + src + "' -> '" + to + "'");
      });
      return unlines(out);
    },
    visudo: function (args, stdin, res) {
      var self = this, o = parse(args, 'visudo', 'cqsh', 'f'), r, out = [], bad = false;
      if (!o.f.c) throw new Fail('visudo: there’s no text editor on this practice machine. Write the rule in a file of your own, check it with sudo visudo -cf FILE, and put it in place with sudo install -m 440 FILE /etc/sudoers.d/NAME');
      if (o.f.f) {
        r = sudoParse(this.read(o.f.f, 'visudo'), o.f.f);
        if (r.err) throw new Fail(r.err, 1);
        return o.f.q ? '' : o.f.f + ': parsed OK\n';
      }
      if (!this.su) throw new Fail('visudo: unable to open /etc/sudoers: Permission denied', 1);
      sudoFiles(this).forEach(function (p) { var n = self.node(p); if (n && (n.mode & 4095) !== 288) { res.err.push(p + ': bad permissions, should be mode 0440'); bad = true; } else if (n && n.own !== 'root') { res.err.push(p + ': wrong owner (uid, gid) should be (0, 0)'); bad = true; } });
      r = sudoFiles(this).map(function (p) { var n = self.node(p); return n ? { p: p, r: sudoParse(n.data, p), ok: (n.mode & 4095) === 288 && n.own === 'root' } : null; }).filter(Boolean);
      if (r.some(function (x) { return x.r.err; })) { r.forEach(function (x) { if (x.r.err) res.err.push(x.r.err); }); res.code = 1; return ''; }
      r.forEach(function (x) { if (x.ok && !o.f.q) out.push(x.p + ': parsed OK'); });
      if (bad) res.code = 1;
      return unlines(out);
    }
  });

  /* ── how busy the machine is: load, memory, and who gets the processor first ── */
  var MEM = function () { return { total: 8039112, used: 2202010, shared: 217088, buff: 2716572, avail: 5837102, swap: 2097148, swapUsed: 0 }; };      // in KiB: about 7.7 GiB, as free shows it
  P.memory = function () { return this.mem || MEM(); };
  var gib = function (k) {                               // free -h: one decimal place below 10, as procps writes it
    var u = ['Ki', 'Mi', 'Gi', 'Ti'], i = 0, v = k;
    if (k === 0) return '0B';
    while (v >= 1024 && i < 3) { v /= 1024; i++; }
    return (v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v))) + u[i];
  };
  var procExtra = function (p) {                         // what top shows beyond ps: sizes in KiB, state, and processor time
    var res = Math.round(p.mem * 80391), h = (p.pid * 7919) % 997;
    return { virt: res * 2 + 7240 + h * 8, res: res, shr: Math.round(res * 0.45) + 1024, st: p.cpu >= 1 ? 'R' : 'S', time: p.cpu > 50 ? '12:41.07' : p.cpu >= 1 ? '0:' + pad(h % 60, 2).replace(/ /g, '0') + '.' + pad(h % 100, 2).replace(/ /g, '0') : '0:00.' + pad((h % 90) + 3, 2).replace(/ /g, '0') };
  };
  var kib = function (v, w) { var t = String(v); if (t.length <= w) return t; t = (v / 1048576).toFixed(1) + 'g'; return t.length <= w ? t : (v / 1073741824).toFixed(1) + 't'; };      // top shrinks a size that won't fit: 4.7g
  var loadText = function (sim) { return (sim.load || [0.08, 0.05, 0.01]).map(function (x) { return x.toFixed(2); }).join(', '); };
  var oldPs = CMDS.ps;
  Object.assign(CMDS, {
    nproc: function () { return '4\n'; },
    uptime: function () { return ' 10:30:00 up 3 days,  2:14,  1 user,  load average: ' + loadText(this) + '\n'; },
    free: function (args) {
      var m = this.memory(), o = parse(args, 'free', 'hmkgtw', '', { '--human': 'h', '--mebi': 'm', '--kibi': 'k', '--gibi': 'g' }), show, row;
      show = o.f.h ? gib : o.f.m ? function (k) { return String(Math.floor(k / 1024)); } : o.f.g ? function (k) { return String(Math.floor(k / 1048576)); } : function (k) { return String(k); };
      row = function (label, vals) { return padR(label, 9) + vals.map(function (v, i) { return (i ? ' ' : '') + pad(show(v), 11); }).join(''); };
      return padR('', 9) + pad('total', 11) + ' ' + pad('used', 11) + ' ' + pad('free', 11) + ' ' + pad('shared', 11) + ' ' + pad('buff/cache', 11) + ' ' + pad('available', 11) + '\n' +
        row('Mem:', [m.total, m.used, m.total - m.used - m.buff, m.shared, m.buff, m.avail]) + '\n' +
        row('Swap:', [m.swap, m.swapUsed, m.swap - m.swapUsed]) + (o.f.t ? '\n' + row('Total:', [m.total + m.swap, m.used + m.swapUsed, m.total - m.used - m.buff + m.swap - m.swapUsed]) : '') + '\n';
    },
    top: (function (old) {
      return function (args, stdin, res) {
        var a = args.join(' '), n, list, m, mib, cpu, us, run, f1 = function (x, w) { return pad(x.toFixed(1), w); };
        if (!/-b/.test(a)) return old.call(this, args, stdin, res);      // top on its own keeps updating; -b (batch) prints once, for scripts
        n = /-n\s*(\d+)|-bn(\d+)/.exec(a);
        if (!n || +(n[1] || n[2]) !== 1) throw new Fail('top: on this practice machine, batch mode prints one screenful: top -b -n 1');
        list = this.procs.slice().sort(function (x, y) { return y.cpu - x.cpu || x.pid - y.pid; });
        m = this.memory(); mib = function (k) { return k / 1024; };
        cpu = Math.min(400, list.reduce(function (s, p) { return s + ((p.ni || 0) > 0 ? 0 : p.cpu); }, 0)) / 4; us = Math.min(400, list.reduce(function (s, p) { return s + ((p.ni || 0) > 0 ? p.cpu : 0); }, 0)) / 4;
        run = list.filter(function (p) { return p.cpu >= 1; }).length || 1;
        return 'top - 10:30:00 up 3 days,  2:14,  1 user,  load average: ' + loadText(this) + '\n' +
          'Tasks: ' + pad(list.length, 3) + ' total, ' + pad(run, 3) + ' running, ' + pad(list.length - run, 3) + ' sleeping,   0 stopped,   0 zombie\n' +
          '%Cpu(s):' + f1(cpu * 0.8, 5) + ' us,' + f1(cpu * 0.2 + 0.4, 5) + ' sy,' + f1(us, 5) + ' ni,' + f1(Math.max(0, 99.6 - cpu - us), 5) + ' id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st \n' +
          'MiB Mem : ' + f1(mib(m.total), 8) + ' total, ' + f1(mib(m.total - m.used - m.buff), 8) + ' free, ' + f1(mib(m.used), 8) + ' used, ' + f1(mib(m.buff), 8) + ' buff/cache     \n' +
          'MiB Swap: ' + f1(mib(m.swap), 8) + ' total, ' + f1(mib(m.swap - m.swapUsed), 8) + ' free, ' + f1(mib(m.swapUsed), 8) + ' used. ' + f1(mib(m.avail), 8) + ' avail Mem \n\n' +
          '    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n' +
          unlines(list.map(function (p) { var x = procExtra(p), ni = p.ni || 0; return pad(p.pid, 7) + ' ' + padR(p.user, 8) + ' ' + pad(20 + ni, 3) + ' ' + pad(ni, 3) + ' ' + pad(kib(x.virt, 7), 7) + ' ' + pad(kib(x.res, 6), 6) + ' ' + pad(kib(x.shr, 6), 6) + ' ' + x.st + ' ' + f1(p.cpu, 5) + ' ' + f1(p.mem, 5) + ' ' + pad(x.time, 9) + ' ' + p.cmd.split(' ')[0].replace(/^.*\//, ''); }));
      };
    })(CMDS.top),
    ps: function (args, stdin, res) {
      var self = this, a = args.slice(), cols = [], sel = null, pids = null, user = null, sortBy = null, x, list, rows, w, heads = true;
      if (!a.some(function (y) { return /^-[a-zA-Z]*o$|^--sort|^-p$|^-u$|^-o$|^--pid|^-C$/.test(y) || /^-[eA]o$/.test(y); })) return oldPs.call(this, args, stdin, res);      // ps and ps aux, as before
      while (a.length) {
        x = a.shift();
        if (/^-[eA]+o?$/.test(x)) { sel = 'all'; if (/o$/.test(x)) cols = cols.concat(a.shift().split(',')); }
        else if (x === '-o' || x === '--format') cols = cols.concat(String(a.shift()).split(','));
        else if (x === '-p' || x === '--pid') pids = String(a.shift()).split(',').map(Number);
        else if (x === '-u' || x === '-U' || x === '--user') user = a.shift();
        else if (/^--sort=/.test(x)) sortBy = x.slice(7);
        else if (x === '--sort') sortBy = a.shift();
        else if (x === '--no-headers') heads = false;
        else throw new Fail('error: unsupported option (BSD syntax)\n\nUsage:\n ps [options]\n\n Try \'ps --help <simple|list|output|threads|misc|all>\'\n  or \'ps --help <s|l|o|t|m|a>\'\n for additional help text.\n\nFor more details see ps(1).');
      }
      var plainCols = !cols.length; if (plainCols) cols = ['pid', 'tty=TTY', 'time', 'comm=CMD'];
      var DEF = { pid: ['PID', 'r'], ppid: ['PPID', 'r'], user: ['USER', 'l'], uid: ['UID', 'r'], ni: ['NI', 'r'], nice: ['NI', 'r'], pri: ['PRI', 'r'], '%cpu': ['%CPU', 'r'], pcpu: ['%CPU', 'r'], '%mem': ['%MEM', 'r'], pmem: ['%MEM', 'r'], rss: ['RSS', 'r'], vsz: ['VSZ', 'r'], stat: ['STAT', 'l'], tty: ['TT', 'l'], time: ['TIME', 'r'], comm: ['COMMAND', 'l'], cmd: ['CMD', 'l'], args: ['COMMAND', 'l'], command: ['COMMAND', 'l'] };
      cols = cols.map(function (c) { var named = /^([^=]+)(=(.*))?$/.exec(c), k = named[1]; if (!DEF[k]) throw new Fail('error: unknown user-defined format specifier "' + k + '"\n\nUsage:\n ps [options]\n\n Try \'ps --help <simple|list|output|threads|misc|all>\'\n  or \'ps --help <s|l|o|t|m|a>\'\n for additional help text.\n\nFor more details see ps(1).'); return { k: k, head: named[2] ? named[3] : DEF[k][0], al: DEF[k][1] }; });
      list = this.procs.filter(function (p) { return pids ? pids.indexOf(p.pid) >= 0 : user ? p.user === user : sel === 'all' || p.user === self.me(); });
      if (!pids && !user && sel !== 'all') list = list.concat([{ pid: PS_PID, user: self.me(), cpu: 0, mem: 0.1, cmd: 'ps ' + args.join(' ') }]);      // ps lists itself among this terminal's programs
      var val = function (p, k) {
        var x = procExtra(p);
        if (k === 'pid') return String(p.pid); if (k === 'ppid') return p.pid === 1 ? '0' : p.job ? '1201' : '1'; if (k === 'user') return p.user; if (k === 'uid') return p.user === 'root' ? '0' : '1000';
        if (k === 'ni' || k === 'nice') return String(p.ni || 0); if (k === 'pri') return String(19 - (p.ni || 0));
        if (k === '%cpu' || k === 'pcpu') return p.cpu.toFixed(1); if (k === '%mem' || k === 'pmem') return p.mem.toFixed(1);
        if (k === 'rss') return String(x.res); if (k === 'vsz') return String(x.virt); if (k === 'stat') return (x.st === 'R' ? 'R' : 'S') + ((p.ni || 0) > 0 ? 'N' : (p.ni || 0) < 0 ? '<' : '');
        if (k === 'tty') return p.job || p.cmd === 'bash' ? 'pts/0' : '?'; if (k === 'time') return p.cpu > 50 ? '00:12:41' : '00:00:00';
        if (k === 'comm') return p.cmd.split(' ')[0].replace(/^.*\//, '').slice(0, 15);
        return p.cmd;
      };
      if (sortBy) sortBy.split(',').reverse().forEach(function (s) { var desc = s.charAt(0) === '-', k = s.replace(/^[-+]/, ''); if (!DEF[k]) throw new Fail('error: unknown sort specifier'); list = list.slice().sort(function (p, q) { var a1 = val(p, k), b1 = val(q, k), n1 = parseFloat(a1), n2 = parseFloat(b1), c = !isNaN(n1) && !isNaN(n2) ? n1 - n2 : a1 < b1 ? -1 : a1 > b1 ? 1 : 0; return desc ? -c : c; }); });
      rows = list.map(function (p) { return cols.map(function (c) { return val(p, c.k); }); });
      w = cols.map(function (c, i) { var base = { pid: 7, ppid: 7, uid: 5, user: 8, ni: 3, nice: 3, pri: 3, '%cpu': 4, pcpu: 4, '%mem': 4, pmem: 4, rss: 5, vsz: 6, stat: 4, tty: 8, time: 8 }[c.k] || 0; return Math.max(base, c.head.length, Math.max.apply(null, rows.map(function (r) { return r[i].length; }).concat([0]))); });
      var line = function (r) { return r.map(function (v, i) { return i === r.length - 1 && cols[i].al === 'l' ? v : cols[i].al === 'l' ? padR(v, w[i]) : pad(v, w[i]); }).join(' ').replace(/\s+$/, ''); };
      if (!list.length) res.code = 1;
      return (heads && cols.some(function (c) { return c.head !== ''; }) ? line(cols.map(function (c) { return c.head; })) + '\n' : '') + unlines(rows.map(line));
    },
    nice: function (args, stdin, res) {
      var a = args.slice(), n = 10, x;
      if (!a.length) return (this.niceNow || 0) + '\n';
      x = a[0];
      if (x === '-n' || x === '--adjustment') { a.shift(); n = parseInt(a.shift(), 10); } else if (/^-n-?\d+$/.test(x)) { a.shift(); n = parseInt(x.slice(2), 10); } else if (/^--?\d+$/.test(x)) { a.shift(); n = parseInt(x.replace(/^-/, ''), 10); }
      if (isNaN(n)) throw new Fail("nice: invalid adjustment '" + x + "'");
      if (!a.length) throw new Fail('nice: a command must be given with an adjustment\nTry \'nice --help\' for more information.', 125);
      if (n < 0 && !this.su) { res.err.push('nice: cannot set niceness: Permission denied'); n = 0; }
      var was = this.niceNow || 0; this.niceNow = Math.max(-20, Math.min(19, was + n));
      try { return this.run(a, stdin, res); } finally { this.niceNow = was; }
    },
    renice: function (args, stdin, res) {
      var self = this, a = args.slice(), n = null, ids = [], x, out = [];
      while (a.length) { x = a.shift(); if (x === '-n' || x === '--priority') n = parseInt(a.shift(), 10); else if (x === '-p' || x === '--pid') continue; else if (x === '-u' || x === '-g') throw new Fail('renice: on this practice machine, renice changes processes by their ID: renice -n 10 -p PID'); else if (n === null && /^-?\d+$/.test(x)) n = parseInt(x, 10); else ids.push(x); }
      if (n === null || isNaN(n) || !ids.length) throw new Fail('renice: not enough arguments\nTry \'renice --help\' for more information.');
      n = Math.max(-20, Math.min(19, n));
      ids.forEach(function (id) {
        var p = self.procs.filter(function (q) { return q.pid === +id; })[0], old;
        if (!p) { res.err.push('renice: failed to get priority for ' + id + ' (process ID): No such process'); res.code = 1; return; }
        old = p.ni || 0;
        if (!self.su && p.user !== self.me()) { res.err.push('renice: failed to set priority for ' + id + ' (process ID): Operation not permitted'); res.code = 1; return; }
        if (!self.su && n < old) { res.err.push('renice: failed to set priority for ' + id + ' (process ID): Permission denied'); res.code = 1; return; }
        p.ni = n; out.push(id + ' (process ID) old priority ' + old + ', new priority ' + n);
      });
      return unlines(out);
    }
  });

  /* ── systemd, further: timers, one-shot jobs, restart limits, resource limits, drop-in files ── */
  var NOW_MS = Date.UTC(2026, 11, 6, 10, 30, 0), DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var two = function (n) { return (n < 10 ? '0' : '') + n; };
  var stamp = function (ms) { var d = new Date(ms); return DAYS[d.getUTCDay()] + ' ' + d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()) + ' ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + ':' + two(d.getUTCSeconds()); };
  /* How far away a time is, the way systemd says it: 15h, 1 day 2h, 3 weeks 1 day */
  function relTime(ms, implicitLeft) {
    var d = Math.abs(ms - NOW_MS) / 1000, s = ms < NOW_MS ? ' ago' : implicitLeft ? '' : ' left', Y = 31557600, M = 2629800, W = 604800, D = 86400, H = 3600, f = Math.floor, pl = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
    if (d === 0) return 'now';
    if (d >= Y) return pl(f(d / Y), 'year') + ' ' + pl(f((d % Y) / M), 'month') + s;
    if (d >= M) return pl(f(d / M), 'month') + ' ' + pl(f((d % M) / D), 'day') + s;
    if (d >= W) return pl(f(d / W), 'week') + ' ' + pl(f((d % W) / D), 'day') + s;
    if (d >= 2 * D) return f(d / D) + ' days' + s;
    if (d >= 25 * H) return '1 day ' + f((d - D) / H) + 'h' + s;
    if (d >= 6 * H) return f(d / H) + 'h' + s;
    if (d >= H) return f(d / H) + 'h ' + f((d % H) / 60) + 'min' + s;
    if (d >= 300) return f(d / 60) + 'min' + s;
    if (d >= 60) return f(d / 60) + 'min ' + f(d % 60) + 's' + s;
    return f(d) + 's' + s;
  }
  /* OnCalendar=: weekdays, a date and a time, each part a list, a range (..) or a repeat (/). -> { norm, next } or null */
  function calendar(text) {
    var SHORT = { minutely: '*-*-* *:*:00', hourly: '*-*-* *:00:00', daily: '*-*-* 00:00:00', monthly: '*-*-01 00:00:00', weekly: 'Mon *-*-* 00:00:00', yearly: '*-01-01 00:00:00', annually: '*-01-01 00:00:00', quarterly: '*-01,04,07,10-01 00:00:00', semiannually: '*-01,07-01 00:00:00' };
    var WD = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], src = String(text).trim(), parts, wd = null, date = '*-*-*', time = '00:00:00', y, field, days = 0, k, normWd = '', run;
    if (has(SHORT, src.toLowerCase())) src = SHORT[src.toLowerCase()];
    parts = src.split(/\s+/);
    if (/^[A-Za-z]/.test(parts[0])) {
      wd = [];
      if (!parts[0].split(',').every(function (item) { var r = item.split(/\.\.|-/), a = WD.indexOf(r[0].slice(0, 3).toLowerCase()), b = r.length > 1 ? WD.indexOf(r[1].slice(0, 3).toLowerCase()) : a, i; if (a < 0 || b < 0 || r.length > 2) return false; for (i = a; ; i = (i + 1) % 7) { wd.push(i); if (i === b) break; } return true; })) return null;
      parts.shift();
      for (k = 0; k < 7; k++) if (wd.indexOf(k) >= 0) days |= 1 << k;
      for (k = 0; k < 7;) { if (!(days & (1 << k))) { k++; continue; } run = k; while (run + 1 < 7 && (days & (1 << (run + 1)))) run++; normWd += (normWd ? ',' : '') + (run - k >= 2 ? WD[k] + '..' + WD[run] : run - k === 1 ? WD[k] + ',' + WD[run] : WD[k]); k = run + 1; }
      normWd = normWd.replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); });
    }
    if (parts[0] && /-/.test(parts[0]) && !/:/.test(parts[0])) { date = parts.shift(); if (date.split('-').length === 2) date = '*-' + date; }
    if (parts[0] && /:/.test(parts[0])) { time = parts.shift(); if (time.split(':').length === 2) time += ':00'; }
    if (parts.length || date.split('-').length !== 3 || time.split(':').length !== 3) return null;
    /* one field: '*', numbers, a..b, a/b, joined by commas -> a test, and the field written out as systemd writes it */
    field = function (f, lo, hi, width) {
      var tests = [], shown = [], ok = f.split(',').every(function (item) {
        var m = /^(\*|\d+)(?:\.\.(\d+))?(?:\/(\d+))?$/.exec(item), a, b, st;
        if (!m) return false;
        a = m[1] === '*' ? lo : +m[1]; b = m[2] !== undefined ? +m[2] : m[3] !== undefined || m[1] === '*' ? hi : a; st = m[3] !== undefined ? +m[3] : 1;
        if (a < lo || b > hi || st < 1) return false;
        tests.push(function (v) { return v >= a && v <= b && (v - a) % st === 0; });
        shown.push(m[1] === '*' && m[3] === undefined ? '*' : (m[1] === '*' ? pad(lo, width).replace(/ /g, '0') : pad(a, width).replace(/ /g, '0')) + (m[2] !== undefined ? '..' + pad(b, width).replace(/ /g, '0') : '') + (m[3] !== undefined ? '/' + st : ''));
        return true;
      });
      return ok ? { test: function (v) { return tests.some(function (t) { return t(v); }); }, text: shown.join(',') } : null;
    };
    y = date.split('-'); time = time.split(':');
    var Y = field(y[0], 1970, 2199, 4), Mo = field(y[1], 1, 12, 2), Dd = field(y[2], 1, 31, 2), Hh = field(time[0], 0, 23, 2), Mi = field(time[1], 0, 59, 2), Ss = field(time[2], 0, 59, 2);
    if (!Y || !Mo || !Dd || !Hh || !Mi || !Ss) return null;
    var norm = (normWd ? normWd + ' ' : '') + Y.text + '-' + Mo.text + '-' + Dd.text + ' ' + Hh.text + ':' + Mi.text + ':' + Ss.text;
    var next = function (after) {
      var day0 = Date.UTC(new Date(after).getUTCFullYear(), new Date(after).getUTCMonth(), new Date(after).getUTCDate()), i, d, h, mi, s, t, dow;
      for (i = 0; i < 3700; i++) {
        d = new Date(day0 + i * 86400000); dow = (d.getUTCDay() + 6) % 7;
        if (!Y.test(d.getUTCFullYear()) || !Mo.test(d.getUTCMonth() + 1) || !Dd.test(d.getUTCDate()) || (wd && !(days & (1 << dow)))) continue;
        for (h = 0; h < 24; h++) if (Hh.test(h)) for (mi = 0; mi < 60; mi++) if (Mi.test(mi)) for (s = 0; s < 60; s++) if (Ss.test(s)) { t = day0 + i * 86400000 + ((h * 60 + mi) * 60 + s) * 1000; if (t > after) return t; }
      }
      return null;
    };
    return { norm: norm, next: next };
  }
  var SYS_TIMERS = [
    { unit: 'apt-daily.timer', act: 'apt-daily.service', next: Date.UTC(2026, 11, 6, 18, 41, 9), last: Date.UTC(2026, 11, 6, 10, 2, 17) },
    { unit: 'logrotate.timer', act: 'logrotate.service', next: Date.UTC(2026, 11, 7, 0, 0, 0), last: Date.UTC(2026, 11, 6, 0, 0, 4) },
    { unit: 'systemd-tmpfiles-clean.timer', act: 'systemd-tmpfiles-clean.service', next: Date.UTC(2026, 11, 7, 10, 11, 9), last: Date.UTC(2026, 11, 6, 10, 11, 9) }
  ];
  var timerOf = function (name, u) { var cal = calendar(u.set['Timer.OnCalendar'] || ''), act = u.set['Timer.Unit'] || name.replace(/\.timer$/, '.service'); return { cal: cal, act: act, next: cal ? cal.next(NOW_MS) : null }; };
  /* What a start does for the two kinds that don't simply keep running: a timer starts waiting, a one-shot job runs to its end. */
  function startOther(sim, name, s) {
    var u = s.unit, d = u.desc ? ' - ' + u.desc : '';
    if (u.timer) { s.active = true; s.failed = false; note(sim, 'systemd[1]: Started ' + name + d + '.'); return; }
    runJob(sim, name, s);
  }
  var envFile = function (sim, spec) {                   // EnvironmentFile=: NAME=value lines; a - in front means it may be missing
    var opt = spec.charAt(0) === '-', p = spec.replace(/^-/, ''), n = sim.node(p), out = {};
    if (!n || n.t !== 'f') return opt ? out : null;
    lines(n.data).forEach(function (l) { var m = /^\s*(?:export\s+)?([A-Za-z_]\w*)=(.*)$/.exec(l); if (m && !/^\s*#/.test(l)) out[m[1]] = m[2].replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1'); });
    return out;
  };
  P.unitEnv = function (u) {                             // the environment a service gets: a plain PATH, then Environment= and EnvironmentFile=
    var env = { PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', LANG: 'C.UTF-8' }, self = this, bad = null;
    u.env.forEach(function (e) { (e.match(/"[^"]*"|\S+/g) || []).forEach(function (kv) { var m = /^"?([A-Za-z_]\w*)=(.*?)"?$/.exec(kv); if (m) env[m[1]] = m[2]; }); });
    if (u.set['Service.EnvironmentFile']) { var f = envFile(this, u.set['Service.EnvironmentFile']); if (!f) bad = u.set['Service.EnvironmentFile']; else keys(f).forEach(function (k) { env[k] = f[k]; }); }
    return { env: env, bad: bad };
  };
  function runJob(sim, name, s) {
    var u = s.unit, d = u.desc ? ' - ' + u.desc : '', pid = unitPid(name, (s.runs = (s.runs || 0) + 1) - 1), prog = u.exec.split(/\s+/)[0], tag = prog.replace(/^.*\//, '') + '[' + pid + ']: ', ue = sim.unitEnv(u), out, errs = [], code;
    var was = { su: sim.su, as: sim.as, cwd: sim.cwd, env: sim.env, exported: sim.exported, sink: sim.errSink, flow: sim.flow, status: sim.status, err: sim.err, pend: sim.pend, opts: sim.opts, arrays: sim.arrays, funcs: sim.funcs };
    note(sim, 'systemd[1]: Starting ' + name + '.service' + d + '...');
    if (ue.bad) {
      note(sim, 'systemd[1]: ' + name + '.service: Failed to load environment files: No such file or directory'); note(sim, 'systemd[1]: ' + name + '.service: Failed to run \'start\' task: No such file or directory'); note(sim, "systemd[1]: " + name + ".service: Failed with result 'resources'."); note(sim, 'systemd[1]: Failed to start ' + name + '.service' + d + '.');
      s.active = false; s.failed = true; s.result = 'resources';
      throw new Fail('Job for ' + name + '.service failed because of unavailable resources or another system error.\nSee "systemctl status ' + name + '.service" and "journalctl -xeu ' + name + '.service" for details.');
    }
    sim.su = !u.user || u.user === 'root'; sim.as = sim.su ? null : { u: u.user, g: sim.groupsOf(u.user) || [u.user] };
    sim.cwd = u.dir || '/'; sim.env = ue.env; sim.exported = {}; keys(ue.env).forEach(function (k) { sim.exported[k] = 1; });
    sim.errSink = errs; sim.pend = []; sim.opts = {}; sim.arrays = {}; sim.funcs = {}; sim.depth++;
    try { out = sim.exec(u.exec); sim.hist.pop(); code = sim.status; }
    finally { sim.depth--; sim.su = was.su; sim.as = was.as; sim.cwd = was.cwd; sim.env = was.env; sim.exported = was.exported; sim.errSink = was.sink; sim.flow = was.flow; sim.status = was.status; sim.err = was.err; sim.pend = was.pend; sim.opts = was.opts; sim.arrays = was.arrays; sim.funcs = was.funcs; }
    lines(out).concat(errs.join('\n').split('\n').filter(Boolean)).forEach(function (l) { note(sim, tag + l + '\u0003' + name); });      // marked with the unit it came from, for journalctl -u
    s.active = false;
    if (!code) { s.failed = false; delete s.result; note(sim, 'systemd[1]: ' + name + '.service: Deactivated successfully.'); note(sim, 'systemd[1]: Finished ' + name + '.service' + d + '.'); return; }
    s.failed = true; s.result = 'exit-code';
    note(sim, 'systemd[1]: ' + name + '.service: Main process exited, code=exited, status=' + code + '/' + (['', 'FAILURE', 'INVALIDARGUMENT', 'NOTIMPLEMENTED', 'NOPERMISSION', 'NOTINSTALLED', 'NOTCONFIGURED', 'NOTRUNNING'][code] || 'n/a'));
    note(sim, "systemd[1]: " + name + ".service: Failed with result 'exit-code'."); note(sim, 'systemd[1]: Failed to start ' + name + '.service' + d + '.');
    throw new Fail('Job for ' + name + '.service failed because the control process exited with error code.\nSee "systemctl status ' + name + '.service" and "journalctl -xeu ' + name + '.service" for details.');
  }
  var secs = function (t, dflt) { var m = /^(\d+(?:\.\d+)?)\s*(ms|s|sec|min|m|h)?$/.exec(String(t === undefined ? '' : t).trim()); if (!m) return dflt; return +m[1] * ({ ms: 0.001, s: 1, sec: 1, min: 60, m: 60, h: 3600 }[m[2] || 's']); };
  function tooQuick(sim, name, sv) {                     // StartLimitBurst= starts within StartLimitIntervalSec=, and no more
    var u = sv.unit, burst = +(u.set['Unit.StartLimitBurst'] || 5), iv = secs(u.set['Unit.StartLimitIntervalSec'], 10), gap = secs(u.set['Service.RestartSec'], 0.1), d = u.desc ? ' - ' + u.desc : '', n = sv.starts || 1, within;
    if (!iv) return false;
    within = gap > 0 ? Math.min(n, Math.floor(iv / gap) + 1) : n;
    if (within < burst) return false;
    note(sim, 'systemd[1]: ' + name + '.service: Scheduled restart job, restart counter is at ' + ((sv.again || 0) + 1) + '.');
    note(sim, 'systemd[1]: ' + name + '.service: Start request repeated too quickly.'); note(sim, "systemd[1]: " + name + ".service: Failed with result 'start-limit-hit'."); note(sim, 'systemd[1]: Failed to start ' + name + '.service' + d + '.');
    sv.again = (sv.again || 0) + 1; sv.active = false; sv.failed = true; sv.result = 'start-limit-hit';
    return true;
  }
  var bytes = function (v) { var m = /^(\d+(?:\.\d+)?)([KMGT])?$/.exec(String(v || '').trim()); return !m ? 'infinity' : String(Math.round(+m[1] * Math.pow(1024, ' KMGT'.indexOf(m[2] || ' ')))); };
  var usecText = function (s) { if (s === 0) return '0'; if (s < 1) return Math.round(s * 1000) + 'ms'; if (s < 60) return (s % 1 ? s.toFixed(6) : s) + 's'; return Math.floor(s / 60) + 'min' + (s % 60 ? ' ' + s % 60 + 's' : ''); };
  P.unitProp = function (name, s, prop) {               // one property, as systemctl show gives it
    var u = s.unit || { set: {}, env: [], exec: '', files: [] }, set = u.set, p = this.procs.filter(function (x) { return x.unit === name; })[0], q;
    switch (prop) {
      case 'MemoryMax': case 'MemoryHigh': return bytes(set['Service.' + prop]);
      case 'CPUQuotaPerSecUSec': q = /^(\d+)%$/.exec(set['Service.CPUQuota'] || ''); return q ? usecText(+q[1] / 100) : 'infinity';
      case 'Restart': return set['Service.Restart'] || 'no';
      case 'RestartUSec': return usecText(secs(set['Service.RestartSec'], 0.1));
      case 'NRestarts': return String(s.again || 0);
      case 'StartLimitBurst': return set['Unit.StartLimitBurst'] || '5';
      case 'StartLimitIntervalUSec': return usecText(secs(set['Unit.StartLimitIntervalSec'], 10)).replace(/^0$/, 'infinity');
      case 'Nice': return set['Service.Nice'] || '0';
      case 'Type': return set['Service.Type'] || 'simple';
      case 'User': return set['Service.User'] || '';
      case 'Description': return u.desc || name;
      case 'ActiveState': return s.active ? 'active' : s.failed ? 'failed' : 'inactive';
      case 'SubState': return s.active ? (u.timer ? 'waiting' : 'running') : s.failed ? 'failed' : 'dead';
      case 'Result': return s.result || 'success';
      case 'MainPID': return String(p ? p.pid : 0);
      case 'UnitFileState': return s.enabled ? 'enabled' : u.wanted ? 'disabled' : 'static';
      case 'FragmentPath': return u.files[0] || '';
      case 'DropInPaths': return u.files.slice(1).join(' ');
      case 'Environment': return u.env.join(' ');
      case 'EnvironmentFiles': return set['Service.EnvironmentFile'] ? set['Service.EnvironmentFile'].replace(/^-/, '') + ' (ignore_errors=' + (set['Service.EnvironmentFile'].charAt(0) === '-' ? 'yes' : 'no') + ')' : '';
      case 'WorkingDirectory': return set['Service.WorkingDirectory'] || '';
      case 'NextElapseUSecRealtime': q = u.timer && s.active ? timerOf(name, u).next : null; return q ? stamp(q) + ' GMT' : '';
      case 'Unit': return u.timer ? timerOf(name, u).act : '';
    }
    return null;
  };
  var oldSystemctl = CMDS.systemctl;
  CMDS.systemctl = function (args, stdin, res) {
    var self = this, a = args.slice(), props = [], value = false, all = false, now = false, quiet = false, rest = [], x, sub, name, s, u, t, out, rows, w;
    for (var i = 0; i < a.length; i++) {
      x = a[i];
      if (x === '-p' || x === '--property') props = props.concat(String(a[++i]).split(','));
      else if (/^--property=/.test(x)) props = props.concat(x.slice(11).split(','));
      else if (x === '-P') { props = props.concat(String(a[++i]).split(',')); value = true; }
      else if (x === '--value') value = true;
      else if (x === '--all' || x === '-a') all = true;
      else if (x === '--now') now = true;
      else if (x === '-q' || x === '--quiet') quiet = true;
      else if (x.charAt(0) === '-') rest.push(x);
      else rest.push(x);
    }
    sub = rest.filter(function (y) { return y.charAt(0) !== '-'; })[0];
    name = rest.filter(function (y) { return y.charAt(0) !== '-'; })[1] || '';
    if (sub === 'list-timers') {
      var pats = rest.filter(function (y) { return y.charAt(0) !== '-'; }).slice(1), list = [];
      SYS_TIMERS.forEach(function (st) { list.push({ unit: st.unit, act: st.act, next: st.next, last: st.last }); });
      keys(this.svc).filter(function (k) { return /\.timer$/.test(k) && self.svc[k].unit && (self.svc[k].active || all); }).forEach(function (k) { var tm = timerOf(k, self.svc[k].unit); list.push({ unit: k, act: tm.act, next: self.svc[k].active ? tm.next : null, last: self.svc[k].last || null }); });
      list = list.filter(function (r) { return !pats.length || pats.some(function (pt) { return globRe(pt.indexOf('.') < 0 && !/[*?]/.test(pt) ? pt + '.timer' : pt).test(r.unit); }); });
      list.sort(function (p, q) { return (p.next === null) - (q.next === null) || (p.next || 0) - (q.next || 0); });
      rows = [['NEXT', 'LEFT', 'LAST', 'PASSED', 'UNIT', 'ACTIVATES']].concat(list.map(function (r) { return [r.next ? stamp(r.next) + ' GMT' : '-', r.next ? relTime(r.next, true) : '-', r.last ? stamp(r.last) + ' GMT' : '-', r.last ? relTime(r.last) : '-', r.unit, r.act]; }));
      w = [0, 1, 2, 3, 4, 5].map(function (k) { return Math.max.apply(null, rows.map(function (r) { return r[k].length; })); });
      out = list.length ? unlines(rows.map(function (r) { return r.map(function (c, k) { return k === 5 ? c : k === 1 || k === 3 ? pad(c, w[k]) : padR(c, w[k]); }).join(' '); })) : '';
      return out + (list.length ? '\n' : '') + list.length + ' timers listed.\n' + (all ? '' : 'Pass --all to see loaded but inactive timers, too.\n');
    }
    if (sub === 'cat' || sub === 'show' || sub === 'edit' || /\.timer$/.test(name)) {
      if (!name) throw new Fail('Too few arguments.');
      if (sub === 'edit') throw new Fail('systemctl edit opens a text editor, and there isn’t one on this practice machine. Write the drop-in file yourself, in /etc/systemd/system/' + name.replace(/\.service$/, '') + '.service.d/override.conf, then run sudo systemctl daemon-reload');
      t = /\.timer$/.test(name); name = t ? name : name.replace(/\.service$/, ''); s = this.svc[name]; u = s && s.unit;
      if (sub === 'cat') {
        if (!u) throw new Fail('No files found for ' + name + (t ? '' : '.service') + '.');
        return u.files.map(function (p) { var n = self.node(p); return '# ' + p + '\n' + (n ? n.data.replace(/\n*$/, '\n') : ''); }).join('\n');
      }
      if (sub === 'show') {
        if (!props.length) throw new Fail('systemctl: on this practice machine, show one property at a time: systemctl show ' + name + ' -p MemoryMax');
        if (!s) s = { active: false, enabled: false, unit: null };
        return props.map(function (p) { var v = self.unitProp(name, s, p); return v === null ? null : value ? v : p + '=' + v; }).filter(function (v) { return v !== null; }).map(function (v) { return v + '\n'; }).join('');
      }
      /* the rest is for timers */
      if (!s) { if (sub === 'is-active') { res.code = 3; return quiet ? '' : 'inactive\n'; } throw new Fail('Unit ' + name + ' could not be found.' + (this.node(UNITDIR + '/' + name) ? '\nThere’s a file for it, but systemd hasn’t read it yet: sudo systemctl daemon-reload' : ''), 4); }
      var tm = timerOf(name, u), d = u.desc ? ' - ' + u.desc : '';
      if (sub === 'status') return (s.active ? '● ' : '○ ') + name + d + '\n     Loaded: loaded (' + UNITDIR + '/' + name + '; ' + (s.enabled ? 'enabled' : 'disabled') + ')\n     Active: ' + (s.active ? 'active (waiting)' : 'inactive (dead)') + '\n    Trigger: ' + (s.active && tm.next ? stamp(tm.next) + ' GMT; ' + relTime(tm.next) : 'n/a') + '\n   Triggers: ' + (this.svc[tm.act.replace(/\.service$/, '')] && this.svc[tm.act.replace(/\.service$/, '')].active ? '● ' : '○ ') + tm.act + '\n';
      if (sub === 'is-active') { if (!s.active) res.code = 3; return quiet ? '' : (s.active ? 'active' : 'inactive') + '\n'; }
      if (sub === 'is-enabled') { if (!s.enabled) res.code = 1; return quiet ? '' : (s.enabled ? 'enabled' : 'disabled') + '\n'; }
      if (['start', 'stop', 'restart', 'enable', 'disable'].indexOf(sub) < 0) throw new Fail('Unknown command verb ' + sub + '.');
      needRoot(this, 'Failed to ' + sub + ' ' + name + ': Access denied');
      if (!tm.cal && (sub === 'start' || sub === 'restart' || (sub === 'enable' && now))) throw new Fail('Failed to start ' + name + ': Unit ' + name + ' has a bad unit file setting.\nSee system logs and \'systemctl status ' + name + '\' for details.');
      if (sub === 'enable' && !u.wanted) throw new Fail('The unit files have no installation config (WantedBy=, RequiredBy=, Also=).\nAdd an [Install] section with WantedBy=timers.target, then reload.');
      if (sub === 'stop' || sub === 'restart' || (sub === 'disable' && now)) { if (s.active) { note(this, 'systemd[1]: ' + name + ': Deactivated successfully.'); note(this, 'systemd[1]: Stopped ' + name + d + '.'); } s.active = false; }
      if ((sub === 'start' || sub === 'restart' || (sub === 'enable' && now)) && !s.active) startOther(this, name, s);
      if (sub === 'enable') s.enabled = true; else if (sub === 'disable') s.enabled = false;
      return '';
    }
    return oldSystemctl.call(this, args, stdin, res);
  };
  CMDS['systemd-analyze'] = function (args) {
    var a = args.filter(function (x) { return x.charAt(0) !== '-'; }), out = [];
    if (a[0] !== 'calendar') throw new Fail('systemd-analyze: on this practice machine, systemd-analyze checks calendar times: systemd-analyze calendar "Mon..Fri 08:15"');
    if (a.length < 2) throw new Fail('Too few arguments.');
    a.slice(1).forEach(function (spec) {
      var c = calendar(spec), n;
      if (!c) throw new Fail((out.length ? unlines(out) + '\n' : '') + 'Failed to parse calendar specification \'' + spec + '\': Invalid argument', 1);
      n = c.next(NOW_MS);
      if (out.length) out.push('');
      if (spec !== c.norm) out.push('  Original form: ' + spec);
      out.push('Normalized' + ' form: ' + c.norm,      /* the tool's own spelling */ '    Next elapse: ' + stamp(n) + ' GMT', '       (in UTC): ' + stamp(n) + ' UTC', '       From now: ' + relTime(n));
    });
    return unlines(out);
  };
  function niceSplit(argv, su) {                        // nice's own options taken off the front of a command
    var a = argv.slice(1), n = 10, x = a[0];
    if (x === '-n' || x === '--adjustment') { a.shift(); n = parseInt(a.shift(), 10); } else if (/^-n-?\d+$/.test(x)) { a.shift(); n = parseInt(x.slice(2), 10); } else if (/^--?\d+$/.test(x)) { a.shift(); n = parseInt(x.replace(/^-/, ''), 10); }
    if (isNaN(n) || (n < 0 && !su)) n = 0;
    return { argv: a, ni: Math.max(-20, Math.min(19, n)) };
  }
