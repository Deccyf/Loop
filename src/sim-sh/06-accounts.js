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

