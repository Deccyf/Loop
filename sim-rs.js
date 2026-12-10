/* The practice network for the Routers and switches course (lang 'rs'): a router, two switches and some PCs, each with a
   Cisco-style command line. The learner types commands, one per line, as at a console, and sees what the device answers.
   Modes (Router>, Router#, Router(config)#, (config-if)#, (config-line)#, (config-vlan)#), short forms (conf t, sh ip int br),
   `?` for help, `do` in configuration modes, and the real messages: % Invalid input with its ^, % Incomplete command,
   % Ambiguous command, Translating "..." for an unknown word, the interface log lines, and the questions that reload,
   copy and enable ask (the next line typed answers them). Pings really travel: through cables, switch ports and VLANs,
   to a router, and back, with the first packet lost while a router asks for an address (ARP), as on real kit.
   The PCs have a command prompt of their own (C:\>) with ping and ipconfig.

   A step's `setup` shapes the network before the learner starts. Lines starting with @ are directions:
     @on R1 | S1 | S2 | PC1 ...   the lines after it are configuration commands for that device (and it becomes the console)
     @console ID                  the device the learner's console is plugged into (default: the last @on, or R1)
     @mode user | priv | config   where the console starts (default: user, the > prompt)
     @saved                       every device's settings so far are saved, as if copy running-config startup-config was run
     @ping ID ADDRESS             a ping is made beforehand, so the devices on the way already know each other's addresses
     @unplug ID INTERFACE         a cable comes out
   Every other line is a configuration command, as if typed in configuration mode, and sub-modes work as in a pasted config.

   The practice office: R1 Gi0/0 to S1 Gi0/1, R1 Gi0/1 to S2 Gi0/1. On S1: PC1 192.168.1.10 (Fa0/1), PC2 .11 (Fa0/2),
   PC3 .12 (Fa0/3), PC4 .13 (Fa0/4), all /24 with gateway 192.168.1.1. On S2: PC5 192.168.2.10/24 (Fa0/1), gateway 192.168.2.1.
   The router and switches start with factory settings: hostnames Router and Switch, router interfaces shut down.

   LOOP_RS.run(code, { setup }) -> { screen, err, sim, outs }      LOOP_RS.check(step, code) -> { ok } or { ok: false, kind, msg }
   LOOP_RS.goal(step) -> what a `show: true` task should show      LOOP_RS.help(sol, setup) -> what each command in an answer does */
var LOOP_RS = (function () {
  'use strict';
  var keys = Object.keys;
  var copy = function (o) { return o === null || o === undefined ? o : JSON.parse(JSON.stringify(o)); };
  var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var lpad = function (s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; };
  var spaces = function (n) { return new Array(n + 1).join(' '); };

  /* ── addresses ── */
  function ipNum(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s)), n = 0, i;
    if (!m) return null;
    for (i = 1; i <= 4; i++) { if (+m[i] > 255) return null; n = n * 256 + (+m[i]); }
    return n;
  }
  function ipStr(n) { return [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join('.'); }
  function maskOf(len) { return len === 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0; }
  function maskLen(m) { var n = ipNum(m), len; if (n === null) return -1; for (len = 0; len <= 32; len++) if (maskOf(len) === n) return len; return -1; }
  function netOf(ip, len) { return (ipNum(ip) & maskOf(len)) >>> 0; }
  function inNet(ip, net, len) { return netOf(ip, len) === netOf(net, len); }
  function classLen(ip) { var a = Math.floor(ipNum(ip) / 16777216); return a < 128 ? 8 : a < 192 ? 16 : 24; }

  /* ── passwords as the running configuration shows them ── */
  var XLAT = 'dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87';
  function type7(pw) {                                   // the real type 7 scheme: easily reversed, which is why `secret` exists
    var seed = 0, out, i, h;
    for (i = 0; i < pw.length; i++) seed += pw.charCodeAt(i);
    seed %= 16; out = (seed < 10 ? '0' : '') + seed;
    for (i = 0; i < pw.length; i++) { h = (pw.charCodeAt(i) ^ XLAT.charCodeAt((seed + i) % 53)).toString(16).toUpperCase(); out += (h.length < 2 ? '0' : '') + h; }
    return out;
  }
  var B64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function type5(pw) {                                   // looks like an MD5 secret; it's a stand-in, worked out from the password
    var h = 2166136261, out = '', i, k;
    for (k = 0; k < 26; k++) { for (i = 0; i < pw.length; i++) { h ^= pw.charCodeAt(i) + k * 31; h = (h * 16777619) >>> 0; } out += B64.charAt(h % 64); h = (h * 2654435761 + k) >>> 0; }
    return '$1$' + out.slice(0, 4) + '$' + out.slice(4, 26);
  }

  /* ── interfaces ── */
  var TYPES = ['GigabitEthernet', 'FastEthernet', 'Vlan'];
  var SHORT = { GigabitEthernet: 'Gi', FastEthernet: 'Fa', Vlan: 'Vlan' };
  function ifName(type, num) {
    var t = String(type).toLowerCase(), i;
    if (!t) return null;
    for (i = 0; i < TYPES.length; i++) if (TYPES[i].toLowerCase().indexOf(t) === 0) return TYPES[i] + num;
    return null;
  }
  var shortName = function (n) { var m = /^([A-Za-z]+)(.*)$/.exec(n); return (SHORT[m[1]] || m[1]) + m[2]; };
  var isSvi = function (n) { return /^Vlan/.test(n); };
  var sviNum = function (n) { return +n.slice(4); };

  /* Network cards' addresses are worked out from the device and the interface, so every run gives the same ones. */
  function mac(prefix, id, n) {
    var h = 0, t = id + '/' + n, i;
    for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 65521;
    return prefix + '.' + ('0000' + h.toString(16)).slice(-4);
  }

  function iface(shut) { return { ip: '', mask: '', shut: shut, desc: '', mode: '', vlan: 1, method: 'unset', speed: '', duplex: '' }; }
  function newDev(id, kind) {
    var d = { id: id, kind: kind, cfg: null, vlans: null, startup: null, arp: {}, talked: {}, macs: {} };
    var c = d.cfg = { host: kind === 'router' ? 'Router' : kind === 'switch' ? 'Switch' : id, ifs: {}, order: [], secret: '', enpw: '', con: { pw: '', login: false, local: false, timeout: '', sync: false },
      vty: { pw: '', login: true, local: false, transport: '', timeout: '', sync: false }, vty2: kind === 'switch' ? { pw: '', login: true, local: false, transport: '', timeout: '', sync: false } : null, banner: '', encrypt: false, lookup: true, domain: '', users: {}, sshv2: false, rsa: 0, gateway: '', routes: [] };
    var add = function (n, shut) { c.ifs[n] = iface(shut); c.order.push(n); d.macs[n] = mac(kind === 'router' ? '0001.4204' : kind === 'switch' ? '000a.f3b1' : '0050.7966', id, n); };
    if (kind === 'router') ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'].forEach(function (n) { add(n, true); });
    else if (kind === 'switch') {
      [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (n) { add('FastEthernet0/' + n, false); });
      add('GigabitEthernet0/1', false); add('GigabitEthernet0/2', false); add('Vlan1', true);
      d.vlans = { 1: 'default' };
    } else add('FastEthernet0', false);
    return d;
  }
  /* A factory-fresh copy of a device's settings, for a reload with nothing saved. */
  function factory(d) { var f = newDev(d.id, d.kind); return f.cfg; }

  /* ── the network ── */
  function Sim() { this.devs = {}; this.cables = []; this.on = 'R1'; this.mode = 'user'; this.ctx = null; this.err = null; this.pending = null; this.hist = []; this.keys = []; this.setupErr = null; }
  Sim.prototype.dev = function (id) { return this.devs[id || this.on]; };
  Sim.prototype.cable = function (a, ai, b, bi) { this.cables.push({ a: a, ai: ai, b: b, bi: bi }); };
  Sim.prototype.unplug = function (a, ai) { this.cables = this.cables.filter(function (k) { return !((k.a === a && k.ai === ai) || (k.b === a && k.bi === ai)); }); };
  Sim.prototype.peer = function (id, n) {
    for (var i = 0; i < this.cables.length; i++) {
      var k = this.cables[i];
      if (k.a === id && k.ai === n) return { d: this.devs[k.b], n: k.bi };
      if (k.b === id && k.bi === n) return { d: this.devs[k.a], n: k.ai };
    }
    return null;
  };
  Sim.prototype.addPc = function (id, cidr, gw, sw, port) {
    var d = newDev(id, 'pc'), m = /^(\S+)\/(\d+)$/.exec(cidr), i = d.cfg.ifs.FastEthernet0;
    i.ip = m[1]; i.mask = ipStr(maskOf(+m[2])); d.cfg.gateway = gw || '';
    this.devs[id] = d; if (sw) this.cable(id, 'FastEthernet0', sw, port);
  };
  Sim.prototype.office = function () {
    var s = this;
    s.devs.R1 = newDev('R1', 'router'); s.devs.S1 = newDev('S1', 'switch'); s.devs.S2 = newDev('S2', 'switch');
    s.cable('R1', 'GigabitEthernet0/0', 'S1', 'GigabitEthernet0/1'); s.cable('R1', 'GigabitEthernet0/1', 'S2', 'GigabitEthernet0/1');
    s.addPc('PC1', '192.168.1.10/24', '192.168.1.1', 'S1', 'FastEthernet0/1'); s.addPc('PC2', '192.168.1.11/24', '192.168.1.1', 'S1', 'FastEthernet0/2');
    s.addPc('PC3', '192.168.1.12/24', '192.168.1.1', 'S1', 'FastEthernet0/3'); s.addPc('PC4', '192.168.1.13/24', '192.168.1.1', 'S1', 'FastEthernet0/4');
    s.addPc('PC5', '192.168.2.10/24', '192.168.2.1', 'S2', 'FastEthernet0/1');
  };

  /* Whether an interface is up: [status, protocol], as show ip interface brief words them. */
  Sim.prototype.state = function (d, n) {
    var i = d.cfg.ifs[n], p, s = this;
    if (!i) return ['down', 'down'];
    if (i.shut) return ['administratively down', 'down'];
    if (isSvi(n)) {
      var v = sviNum(n);
      if (!d.vlans || !d.vlans[v]) return ['down', 'down'];
      return d.cfg.order.some(function (o) { return !isSvi(o) && s.portIn(d, o, v) && s.linked(d, o); }) ? ['up', 'up'] : ['down', 'down'];
    }
    p = this.peer(d.id, n);
    if (!p || p.d.cfg.ifs[p.n].shut) return ['down', 'down'];
    return ['up', 'up'];
  };
  Sim.prototype.linked = function (d, n) { return this.state(d, n)[1] === 'up'; };
  Sim.prototype.portIn = function (d, n, v) { var i = d.cfg.ifs[n]; return i.mode === 'trunk' ? !!d.vlans[v] : i.vlan === v && !!d.vlans[i.vlan]; };

  /* Everything that can be reached without a router from interface n of device d: a list of { d, n } that have addresses. */
  Sim.prototype.segment = function (d, n) {
    var s = this, out = [], seen = {};
    var inSwitch = function (sw, v) {
      if (seen[sw.id + '/' + v]) return; seen[sw.id + '/' + v] = 1;
      if (sw.cfg.ifs['Vlan' + v] && s.linked(sw, 'Vlan' + v)) out.push({ d: sw, n: 'Vlan' + v });
      sw.cfg.order.forEach(function (o) {
        if (isSvi(o) || !s.portIn(sw, o, v) || !s.linked(sw, o)) return;
        var p = s.peer(sw.id, o);
        if (p.d.kind === 'switch') { if (s.portIn(p.d, p.n, v)) inSwitch(p.d, v); }
        else out.push({ d: p.d, n: p.n });
      });
    };
    if (isSvi(n)) inSwitch(d, sviNum(n));
    else if (this.linked(d, n)) {
      var p = this.peer(d.id, n);
      if (p.d.kind === 'switch') { var pi = p.d.cfg.ifs[p.n]; inSwitch(p.d, pi.mode === 'trunk' ? 1 : pi.vlan); }
      else out.push({ d: p.d, n: p.n });
    }
    return out.filter(function (e) { return !(e.d === d && e.n === n); });
  };

  /* Where device d sends a packet for dst: { n (the interface it leaves by), hop (the next address) }, or { self }, or null. */
  Sim.prototype.route = function (d, dst) {
    var s = this, best = null, c = d.cfg;
    c.order.forEach(function (n) { var i = c.ifs[n]; if (i.ip === dst && !i.shut) best = { self: true, n: n }; });
    if (best) return best;
    var up = c.order.filter(function (n) { var i = c.ifs[n]; return i.ip && s.linked(d, n); });
    up.forEach(function (n) { var i = c.ifs[n], len = maskLen(i.mask); if (inNet(dst, i.ip, len) && (!best || len > best.len)) best = { n: n, hop: dst, len: len }; });
    var via = function (hop, len) { up.forEach(function (n) { var i = c.ifs[n]; if (inNet(hop, i.ip, maskLen(i.mask)) && (!best || len > best.len)) best = { n: n, hop: hop, len: len }; }); };
    if (d.kind === 'router') c.routes.forEach(function (r) { var len = maskLen(r.mask); if (inNet(dst, r.net, len)) via(r.hop, len); });
    else if (!best && c.gateway) via(c.gateway, 0);
    return best;
  };
  /* One leg of a journey: from device d to address dst. Returns { ok, lost, at (the device that has dst) }. */
  Sim.prototype.travel = function (d, dst) {
    var lost = 0, cur = d, hops = 0, r, nb, i;
    while (hops++ < 8) {
      r = this.route(cur, dst);
      if (!r) return { ok: false, lost: lost, why: hops === 1 ? 'noroute' : 'lost' };
      if (r.self) return { ok: true, lost: lost, at: cur, n: r.n };
      var seg = this.segment(cur, r.n); nb = null;
      for (i = 0; i < seg.length; i++) if (seg[i].d.cfg.ifs[seg[i].n].ip === r.hop) nb = seg[i];
      if (!nb) return { ok: false, lost: lost, why: 'lost' };
      cur.talked[r.n] = true;
      if (cur.kind !== 'pc' && !cur.arp[r.hop]) lost++;
      cur.arp[r.hop] = { mac: nb.d.macs[nb.n], n: r.n }; nb.d.arp[cur.cfg.ifs[r.n].ip] = { mac: cur.macs[r.n], n: nb.n };
      if (r.hop === dst) return { ok: true, lost: lost, at: nb.d, n: nb.n };
      if (nb.d.kind !== 'router') return { ok: false, lost: lost, why: 'lost' };
      cur = nb.d;
    }
    return { ok: false, lost: lost, why: 'lost' };
  };
  /* A ping from d to dst: how many of `count` come back. */
  Sim.prototype.ping = function (d, dst, count) {
    var first = this.route(d, dst);
    if (!first) return { got: 0, lost: count, noroute: true };
    var src = first.self ? dst : d.cfg.ifs[first.n].ip, there = this.travel(d, dst);
    if (!there.ok) return { got: 0, lost: count };
    if (there.at === d) return { got: count, lost: 0 };
    var back = this.travel(there.at, src);
    if (!back.ok) return { got: 0, lost: count };
    var lost = Math.min(count, there.lost + back.lost);
    return { got: count - lost, lost: lost, ttl: there.at.kind === 'pc' ? 128 : 255 };
  };

  /* ── reading a line ── */
  var INCOMPLETE = { incomplete: true }, AMBIG = { ambig: true };
  function Cur(line, base) {
    this.line = line; this.base = base || 0; this.ws = []; this.i = 0;
    var re = /\S+/g, m; while ((m = re.exec(line))) this.ws.push({ w: m[0], at: m.index });
  }
  Cur.prototype.more = function () { return this.i < this.ws.length; };
  Cur.prototype.at = function () { return this.base + (this.i < this.ws.length ? this.ws[this.i].at : this.line.length); };
  Cur.prototype.upto = function () { return this.line.slice(0, this.ws[this.i].at + this.ws[this.i].w.length); };
  Cur.prototype.kw = function (list, optional) {
    if (!this.more()) { if (optional) return null; throw INCOMPLETE; }
    var k = pick(this.ws[this.i].w, list);
    if (k === AMBIG) throw { amb: this.upto() };
    if (!k) { if (optional) return null; throw { caret: this.at() }; }
    this.i++; return k;
  };
  Cur.prototype.word = function () { if (!this.more()) throw INCOMPLETE; return this.ws[this.i++].w; };
  Cur.prototype.rest = function () { if (!this.more()) throw INCOMPLETE; var s = this.line.slice(this.ws[this.i].at); this.i = this.ws.length; return s; };
  Cur.prototype.end = function () { if (this.more()) throw { caret: this.at() }; };
  Cur.prototype.num = function (lo, hi) { if (!this.more()) throw INCOMPLETE; var w = this.ws[this.i].w; if (!/^\d+$/.test(w) || +w < lo || +w > hi) throw { caret: this.at() }; this.i++; return +w; };
  Cur.prototype.ip = function () { if (!this.more()) throw INCOMPLETE; var w = this.ws[this.i].w; if (ipNum(w) === null) throw { caret: this.at() }; this.i++; return w; };
  /* An interface name, which may be split over two words: g0/0, Gi0/0, gigabitEthernet 0/0, vlan 1. */
  Cur.prototype.ifn = function (d) {
    if (!this.more()) throw INCOMPLETE;
    var w = this.ws[this.i].w, at = this.at(), m = /^([A-Za-z]+)(\d+(?:\/\d+)?)$/.exec(w), n = null;
    if (m) { n = ifName(m[1], m[2]); this.i++; }
    else if (/^[A-Za-z]+$/.test(w)) {
      var t = ifName(w, ''); if (!t) throw { caret: at };
      this.i++; if (!this.more()) throw INCOMPLETE;
      var num = this.ws[this.i].w; if (!/^\d+(?:\/\d+)?$/.test(num)) throw { caret: this.at() };
      this.i++; n = t + num;
    }
    if (!n) throw { caret: at };
    return n;
  };
  function pick(word, list) {
    var w = word.toLowerCase(), hits = list.filter(function (k) { return k.toLowerCase().indexOf(w) === 0; });
    if (hits.some(function (k) { return k.toLowerCase() === w; })) return hits.filter(function (k) { return k.toLowerCase() === w; })[0];
    return hits.length === 1 ? hits[0] : hits.length ? AMBIG : null;
  }

  /* ── what the device knows, mode by mode (the real lists, so that short forms clash where they do on real kit) ── */
  var D = {
    access: 'Filter connections based on an IP access list', 'access-list': 'Add an access list entry', aaa: 'Authentication, Authorization and Accounting.', arp: 'Arp commands',
    banner: 'Define a login banner', boot: 'Modify system boot parameters', cdp: 'Global CDP configuration subcommands', clear: 'Reset functions', clock: 'Manage the system clock',
    configure: 'Enter configuration mode', connect: 'Open a terminal connection', copy: 'Copy from one file to another', crypto: 'Encryption module', debug: 'Debugging functions (see also \'undebug\')',
    'default-gateway': 'Specify default gateway (if not routing IP)', delete: 'Delete a file', description: 'Interface specific description', dir: 'List files on a filesystem',
    disable: 'Turn off privileged commands', disconnect: 'Disconnect an existing network connection', do: 'To run exec commands in config mode', domain: 'IP DNS Resolver',
    'domain-lookup': 'Enable IP Domain Name System hostname translation', 'domain-name': 'Define the default domain name', duplex: 'Configure duplex operation.',
    enable: 'Turn on privileged commands', end: 'Exit from configure mode', erase: 'Erase a filesystem', 'exec-timeout': 'Set the EXEC timeout', exit: 'Exit from the EXEC',
    history: 'Display the session command history', hostname: 'Set system\'s network name', interface: 'Select an interface to configure', interfaces: 'Interface status and configuration',
    ip: 'Global IP configuration subcommands', ipv6: 'Global IPv6 configuration commands', line: 'Configure a terminal line', logging: 'Modify message logging facilities',
    login: 'Enable password checking', logout: 'Exit from the EXEC', mac: 'MAC configuration', more: 'Display the contents of a file', name: 'Ascii name of the VLAN',
    no: 'Negate a command or set its defaults', password: 'Set a password', ping: 'Send echo messages', reload: 'Halt and perform a cold restart', route: 'Establish static routes',
    'running-config': 'Current operating configuration', service: 'Modify use of network based services', setup: 'Run the SETUP command facility', show: 'Show running system information',
    shutdown: 'Shutdown the selected interface', speed: 'Configure speed operation.', ssh: 'Open a secure shell client connection', 'startup-config': 'Contents of startup configuration',
    switchport: 'Set switching mode characteristics', telnet: 'Open a telnet connection', terminal: 'Set terminal line parameters', traceroute: 'Trace route to destination',
    transport: 'Define transport protocols for line', username: 'Establish User Name Authentication', version: 'System hardware and software status', vlan: 'Vlan commands',
    write: 'Write running configuration to memory, network, or terminal', 'spanning-tree': 'Spanning Tree Subsystem', ntp: 'Configure NTP', router: 'Enable a routing process',
    vtp: 'Configure global VTP state', 'snmp-server': 'Modify SNMP engine parameters', privilege: 'Command privilege parameters', resume: 'Resume an active network connection',
    undebug: 'Disable debugging functions (see also \'debug\')', 'mac-address': 'Manually set interface MAC address', mtu: 'Set the interface Maximum Transmission Unit (MTU)',
    bandwidth: 'Set bandwidth informational parameter', encapsulation: 'Set encapsulation type for an interface', 'channel-group': 'Etherchannel/port bundling configuration',
    'motd-banner': 'Enable the display of the MOTD banner', 'access-class': 'Filter connections based on an IP access list'
  };
  var LIST = {
    user: ['connect', 'disable', 'disconnect', 'enable', 'exit', 'logout', 'ping', 'resume', 'show', 'ssh', 'telnet', 'terminal', 'traceroute'],
    priv: ['clear', 'clock', 'configure', 'connect', 'copy', 'debug', 'delete', 'dir', 'disable', 'disconnect', 'enable', 'erase', 'exit', 'logout', 'more', 'no', 'ping', 'reload', 'resume', 'setup', 'show', 'ssh', 'telnet', 'terminal', 'traceroute', 'undebug', 'vlan', 'write'],
    router: ['aaa', 'access-list', 'banner', 'boot', 'cdp', 'class-map', 'clock', 'config-register', 'crypto', 'do', 'enable', 'end', 'exit', 'hostname', 'interface', 'ip', 'ipv6', 'key', 'license', 'line', 'lldp', 'logging', 'login', 'no', 'ntp', 'policy-map', 'privilege', 'router', 'security', 'service', 'snmp-server', 'spanning-tree', 'username'],
    switch: ['aaa', 'access-list', 'banner', 'boot', 'cdp', 'class-map', 'clock', 'crypto', 'do', 'enable', 'end', 'exit', 'hostname', 'interface', 'ip', 'ipv6', 'line', 'lldp', 'logging', 'mac', 'mls', 'monitor', 'no', 'ntp', 'port-channel', 'privilege', 'service', 'snmp-server', 'spanning-tree', 'username', 'vlan', 'vtp'],
    ifRouter: ['arp', 'bandwidth', 'cdp', 'channel-group', 'crypto', 'delay', 'description', 'do', 'duplex', 'encapsulation', 'end', 'exit', 'ip', 'ipv6', 'mac-address', 'mtu', 'no', 'shutdown', 'speed', 'standby'],
    ifSwitch: ['arp', 'bandwidth', 'cdp', 'channel-group', 'delay', 'description', 'do', 'duplex', 'end', 'exit', 'ip', 'ipv6', 'mac-address', 'mdix', 'mls', 'mtu', 'no', 'shutdown', 'spanning-tree', 'speed', 'storm-control', 'switchport'],
    ifSvi: ['arp', 'bandwidth', 'delay', 'description', 'do', 'end', 'exit', 'ip', 'ipv6', 'mtu', 'no', 'shutdown', 'standby'],
    line: ['access-class', 'do', 'end', 'exec-timeout', 'exit', 'history', 'logging', 'login', 'motd-banner', 'no', 'password', 'privilege', 'transport'],
    vlan: ['do', 'end', 'exit', 'name', 'no']
  };
  var SHOW_USER = ['arp', 'cdp', 'clock', 'crypto', 'dhcp', 'history', 'hosts', 'interfaces', 'ip', 'ipv6', 'logging', 'privilege', 'protocols', 'sessions', 'ssh', 'tcp', 'terminal', 'users', 'version'];
  var SHOW_PRIV = ['aaa', 'access-lists', 'arp', 'cdp', 'clock', 'controllers', 'crypto', 'debugging', 'dhcp', 'file', 'flash:', 'history', 'hosts', 'interfaces', 'ip', 'ipv6', 'logging', 'privilege', 'processes', 'protocols', 'running-config', 'sessions', 'snmp', 'ssh', 'startup-config', 'tcp', 'terminal', 'users', 'version'];
  var SHOW_SWITCH = ['mac', 'mac-address-table', 'spanning-tree', 'vlan', 'vtp'];
  var MISSING = '% Loop’s practice devices don’t have that command. The lessons only need the ones they teach.';

  /* ── the settings, written out as show running-config does ── */
  Sim.prototype.config = function (d, c) {
    c = c || d.cfg;
    var L = ['!'], sw = d.kind === 'switch', pw = function (p) { return c.encrypt ? '7 ' + type7(p) : p; };
    L.push(c.encrypt ? 'service password-encryption' : 'no service password-encryption', '!', 'hostname ' + c.host, '!');
    if (c.secret || c.enpw) { if (c.secret) L.push('enable secret 5 ' + type5(c.secret)); if (c.enpw) L.push('enable password ' + pw(c.enpw)); L.push('!'); }
    var us = keys(c.users).sort();
    if (us.length) { us.forEach(function (u) { var x = c.users[u]; L.push('username ' + u + (x.priv ? ' privilege ' + x.priv : '') + (x.secret ? ' secret 5 ' + type5(x.secret) : ' password ' + pw(x.pw))); }); L.push('!'); }
    if (!c.lookup || c.domain) { if (!c.lookup) L.push('no ip domain-lookup'); if (c.domain) L.push('ip domain-name ' + c.domain); L.push('!'); }
    if (c.sshv2) L.push('ip ssh version 2', '!');
    c.order.forEach(function (n) {
      var i = c.ifs[n];
      L.push('interface ' + n);
      if (i.desc) L.push(' description ' + i.desc);
      if (sw && !isSvi(n)) {
        if (i.vlan !== 1) L.push(' switchport access vlan ' + i.vlan);
        if (i.mode) L.push(' switchport mode ' + i.mode);
      }
      if (!sw || isSvi(n)) L.push(i.ip ? ' ip address ' + i.ip + ' ' + i.mask : ' no ip address');
      if (i.duplex) L.push(' duplex ' + i.duplex);
      if (i.speed) L.push(' speed ' + i.speed);
      if (i.shut) L.push(' shutdown');
      L.push('!');
    });
    if (sw && c.gateway) L.push('ip default-gateway ' + c.gateway, '!');
    if (!sw && c.routes.length) { c.routes.forEach(function (r) { L.push('ip route ' + r.net + ' ' + r.mask + ' ' + r.hop); }); L.push('!'); }
    if (c.banner) L.push('banner motd ^C' + c.banner + '^C', '!');
    var line = function (head, x, def) {
      L.push(head);
      if (x.timeout) L.push(' exec-timeout ' + x.timeout);
      if (x.pw) L.push(' password ' + pw(x.pw));
      if (x.sync) L.push(' logging synchronous');
      if (x.local) L.push(' login local'); else if (x.login) L.push(' login');
      if (x.transport) L.push(' transport input ' + x.transport);
      return def;
    };
    line('line con 0', c.con); L.push('!');
    if (!sw) L.push('line aux 0', '!');
    line('line vty 0 4', c.vty); if (sw) line('line vty 5 15', c.vty2);
    L.push('!', 'end');
    return L.join('\n');
  };
  Sim.prototype.running = function (d) { var t = this.config(d); return 'Building configuration...\n\nCurrent configuration : ' + (t.length + 1) + ' bytes\n' + t; };

  /* ── show commands ── */
  Sim.prototype.brief = function (d) {
    var s = this, rows = ['Interface              IP-Address      OK? Method Status                Protocol'];
    d.cfg.order.forEach(function (n) { var i = d.cfg.ifs[n], st = s.state(d, n); rows.push(pad(n, 23) + pad(i.ip || 'unassigned', 16) + 'YES ' + pad(i.method, 7) + pad(st[0], 22) + st[1]); });
    return rows.join('\n');
  };
  Sim.prototype.interfaces = function (d, only) {
    var s = this, out = [];
    d.cfg.order.forEach(function (n) {
      if (only && n !== only) return;
      var i = d.cfg.ifs[n], st = s.state(d, n), sw = d.kind === 'switch' && !isSvi(n);
      out.push(n + ' is ' + st[0] + ', line protocol is ' + st[1] + (sw ? (st[1] === 'up' ? ' (connected)' : i.shut ? ' (disabled)' : ' (notconnect)') : ''));
      out.push('  Hardware is ' + (isSvi(n) ? 'EtherSVI' : /^Gi/.test(n) ? 'Gigabit Ethernet' : 'Fast Ethernet') + ', address is ' + d.macs[n] + ' (bia ' + d.macs[n] + ')');
      if (i.desc) out.push('  Description: ' + i.desc);
      if (i.ip) out.push('  Internet address is ' + i.ip + '/' + maskLen(i.mask));
      out.push('  MTU 1500 bytes, BW ' + (/^Gi/.test(n) ? '1000000' : '100000') + ' Kbit/sec, DLY 10 usec,', '     reliability 255/255, txload 1/255, rxload 1/255', '  Encapsulation ARPA, loopback not set');
      if (!isSvi(n)) out.push('  ' + (st[1] === 'up' ? 'Full-duplex, ' + (/^Gi/.test(n) ? '1000Mb/s' : '100Mb/s') : 'Auto-duplex, Auto-speed') + ', media type is RJ45');
    });
    return out.join('\n');
  };
  Sim.prototype.vlanBrief = function (d) {
    var s = this, rows = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
    keys(d.vlans).map(Number).sort(function (a, b) { return a - b; }).forEach(function (v) {
      var ports = d.cfg.order.filter(function (n) { var i = d.cfg.ifs[n]; return !isSvi(n) && i.mode !== 'trunk' && i.vlan === v; }).map(shortName), lines = [], cur = '';
      ports.forEach(function (p) { var add = (cur ? ', ' : '') + p; if ((cur + add).length > 31) { lines.push(cur); cur = p; } else cur += add; });
      if (cur || !lines.length) lines.push(cur);
      rows.push(pad(v, 4) + ' ' + pad(d.vlans[v], 32) + ' ' + pad('active', 9) + ' ' + lines[0]);
      lines.slice(1).forEach(function (l) { rows.push(spaces(48) + l); });
    });
    ['1002 fddi-default', '1003 token-ring-default', '1004 fddinet-default', '1005 trnet-default'].forEach(function (x) { rows.push(pad(x.slice(0, 4), 4) + ' ' + pad(x.slice(5), 32) + ' act/unsup '); });
    return rows.join('\n').replace(/ +$/gm, function (sp) { return sp; });
  };
  Sim.prototype.macTable = function (d) {
    var s = this, rows = ['          Mac Address Table', '-------------------------------------------', '', 'Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----', ''], all = [];
    d.cfg.order.forEach(function (o) {
      if (isSvi(o) || !s.linked(d, o)) return;
      var p = s.peer(d.id, o), i = d.cfg.ifs[o], v = i.mode === 'trunk' ? 1 : i.vlan;
      if (p.d.kind === 'pc' || (p.d.kind === 'router' && p.d.talked[p.n])) all.push([v, p.d.macs[p.n], o]);
    });
    all.sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1); }).forEach(function (r) { rows.push(lpad(r[0], 4) + '    ' + r[1] + '    DYNAMIC     ' + shortName(r[2])); });
    rows.push('Total Mac Addresses for this criterion: ' + all.length);
    return rows.join('\n');
  };
  Sim.prototype.arpTable = function (d) {
    var s = this, rows = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'], all = [];
    d.cfg.order.forEach(function (n) { var i = d.cfg.ifs[n]; if (i.ip && s.linked(d, n)) all.push([i.ip, '-', d.macs[n], n]); });
    keys(d.arp).forEach(function (ip) { all.push([ip, '0', d.arp[ip].mac, d.arp[ip].n]); });
    all.sort(function (a, b) { return ipNum(a[0]) - ipNum(b[0]); }).forEach(function (r) { rows.push('Internet  ' + pad(r[0], 16) + lpad(r[1], 9) + '   ' + pad(r[2], 16) + 'ARPA   ' + r[3]); });
    return rows.join('\n');
  };
  Sim.prototype.routeTable = function (d) {
    var s = this, c = d.cfg, rs = [], gw = 'Gateway of last resort is not set';
    c.order.forEach(function (n) {
      var i = c.ifs[n]; if (!i.ip || !s.linked(d, n)) return;
      var len = maskLen(i.mask);
      rs.push({ code: 'C', net: ipStr(netOf(i.ip, len)), len: len, text: 'is directly connected, ' + n });
      rs.push({ code: 'L', net: i.ip, len: 32, text: 'is directly connected, ' + n });
    });
    c.routes.forEach(function (r) {
      if (!s.route(d, r.hop)) return;
      var len = maskLen(r.mask), dflt = len === 0;
      if (dflt) gw = 'Gateway of last resort is ' + r.hop + ' to network 0.0.0.0';
      rs.push({ code: dflt ? 'S*' : 'S', net: r.net, len: len, text: '[1/0] via ' + r.hop });
    });
    var head = ['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP', '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area',
      '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2', '       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP',
      '       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area', '       * - candidate default, U - per-user static route, o - ODR',
      '       P - periodic downloaded static route', '', gw, ''], out = [];
    var groups = {};
    rs.forEach(function (r) { var k = r.len === 0 ? '0.0.0.0/0' : ipStr(netOf(r.net, classLen(r.net))); (groups[k] = groups[k] || []).push(r); });
    keys(groups).sort(function (a, b) { return ipNum(a.split('/')[0]) - ipNum(b.split('/')[0]); }).forEach(function (k) {
      var g = groups[k].sort(function (a, b) { return ipNum(a.net) - ipNum(b.net) || a.len - b.len; });
      if (k === '0.0.0.0/0') { g.forEach(function (r) { out.push(pad(r.code, 6) + r.net + '/' + r.len + ' ' + r.text); }); return; }
      var cl = classLen(g[0].net), masks = {};
      g.forEach(function (r) { masks[r.len] = 1; });
      if (g.length === 1 && g[0].len === cl) { out.push(pad(g[0].code, 6) + g[0].net + '/' + g[0].len + ' ' + g[0].text); return; }
      var nm = keys(masks).length;
      out.push('      ' + k.split('/')[0] + '/' + cl + ' is ' + (nm > 1 ? 'variably subnetted, ' + g.length + ' subnets, ' + nm + ' masks' : 'subnetted, ' + g.length + ' subnet' + (g.length > 1 ? 's' : '')));
      g.forEach(function (r) { out.push(pad(r.code, 9) + r.net + '/' + r.len + ' ' + r.text); });
    });
    return head.concat(out).join('\n').replace(/\n+$/, '');
  };
  Sim.prototype.version = function (d) {
    var r = d.kind === 'router';
    return 'Loop practice ' + (r ? 'router' : 'switch') + ' software, Version 1.0\n' + d.cfg.host + ' uptime is 12 minutes\nSystem returned to ROM by power-on\nSystem image file is "flash:practice-' + d.kind + '.bin"\n\n' +
      (r ? '3 Gigabit Ethernet interfaces' : '8 FastEthernet interfaces\n2 Gigabit Ethernet interfaces') + '\n256K bytes of non-volatile configuration memory.\n\nConfiguration register is 0x2102';
  };
  Sim.prototype.sshState = function (d) {
    var c = d.cfg, t = 'Authentication timeout: 120 secs; Authentication retries: 3';
    if (!c.rsa) return 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).\n' + t;
    return 'SSH Enabled - version ' + (c.sshv2 ? '2.0' : '1.99') + '\n' + t;
  };
  Sim.prototype.pingText = function (d, dst) {
    if (ipNum(dst) === null) return '% Unrecognized host or address, or protocol not running.';
    var r = this.ping(d, dst, 5), marks = new Array(r.lost + 1).join('.') + new Array(r.got + 1).join('!'), pct = r.got * 20;
    return 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + dst + ', timeout is 2 seconds:\n' + marks + '\nSuccess rate is ' + pct + ' percent (' + r.got + '/5)' + (r.got ? ', round-trip min/avg/max = 1/1/2 ms' : '');
  };

  /* ── the console ── */
  Sim.prototype.prompt = function () {
    var d = this.dev(), h = d.cfg.host;
    if (d.kind === 'pc') return 'C:\\>';
    return h + ({ user: '>', priv: '#', config: '(config)#', if: '(config-if)#', range: '(config-if-range)#', line: '(config-line)#', vlan: '(config-vlan)#' })[this.mode];
  };
  Sim.prototype.fail = function (e, line, prompt) {
    var text = e.caret !== undefined ? spaces(prompt.length + e.caret) + '^\n% Invalid input detected at \'^\' marker.' : e.amb ? '% Ambiguous command:  "' + e.amb + '"' : e === INCOMPLETE ? '% Incomplete command.' : e.msg ? e.msg : String(e);
    if (!this.err) this.err = prompt + line + '\n' + text;
    return text;
  };
  Sim.prototype.exec = function (line) {
    var prompt = this.prompt(), d = this.dev();
    if (this.pending) { var p = this.pending; this.pending = null; return p.call(this, line); }
    this.hist.push(line); if (this.hist.length > 10) this.hist.shift();
    if (d.kind === 'pc') return this.pc(line);
    try {
      if (/\?$/.test(line)) return this.help(line);
      var bar = /^((?:do\s+)?sh\S*\s[^|]*?)\s*\|\s*(\S+)\s*(.*)$/i.exec(line);
      if (bar) {
        var how = pick(bar[2], ['begin', 'exclude', 'include', 'section']);
        if (!how || how === AMBIG) throw { caret: line.indexOf('|', bar[1].length) + 2 };
        if (!bar[3]) throw { msg: '% Incomplete command.' };
        var whole = this.exec2(bar[1]), re;
        try { re = new RegExp(bar[3]); } catch (e2) { re = new RegExp(bar[3].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }
        return filter(whole, how, re);
      }
      return this.exec2(line);
    } catch (e) { if (e && e.stack) throw e; return this.fail(e, line, prompt); }
  };
  Sim.prototype.exec2 = function (line) { return this.mode === 'user' || this.mode === 'priv' ? this.execCmd(new Cur(line)) : this.cfgCmd(new Cur(line)); };
  function filter(text, how, re) {
    var ls = String(text).split('\n'), i;
    if (how === 'include') return ls.filter(function (l) { return re.test(l); }).join('\n');
    if (how === 'exclude') return ls.filter(function (l) { return !re.test(l); }).join('\n');
    if (how === 'begin') { for (i = 0; i < ls.length; i++) if (re.test(ls[i])) return ls.slice(i).join('\n'); return ''; }
    var out = [], keep = false;                            // section: a top-level line that matches, with the indented lines under it
    ls.forEach(function (l) { if (!/^ /.test(l)) keep = re.test(l); if (keep && l !== '!') out.push(l); });
    return out.join('\n');
  }
  Sim.prototype.key = function (k) { if (this.keys.indexOf(k) < 0) this.keys.push(k); };

  /* > and # */
  Sim.prototype.execCmd = function (c) {
    var s = this, d = this.dev(), priv = this.mode === 'priv', list = priv ? LIST.priv : LIST.user, first = c.ws[0];
    var k = pick(first.w, d.kind === 'switch' || !priv ? list : list.filter(function (x) { return x !== 'vlan'; }));
    if (k === AMBIG) throw { amb: c.upto() };
    if (!k) {
      if (c.ws.length > 1) throw { caret: c.base };
      if (ipNum(first.w) !== null) return 'Trying ' + first.w + ' ...\n% Connection timed out; remote host not responding';
      throw { msg: 'Translating "' + first.w + '"' + (d.cfg.lookup ? '...domain server (255.255.255.255)' : '') + '\n% Unknown command or computer name, or unable to find computer address' };
    }
    c.i = 1;
    if (k === 'enable') { c.end(); this.key('enable'); if (priv) return ''; return this.askEnable(0); }
    if (k === 'disable') { c.end(); this.key('disable'); this.mode = 'user'; return ''; }
    if (k === 'exit' || k === 'logout') { c.end(); this.key('exit'); return this.endSession(); }
    if (k === 'configure') {
      var how = c.kw(['confirm', 'memory', 'network', 'overwrite-network', 'replace', 'revert', 'terminal'], true);
      if (how && how !== 'terminal') return MISSING;
      c.end(); this.key('configure terminal'); this.mode = 'config'; this.ctx = null;
      return (how ? '' : 'Configuring from terminal, memory, or network [terminal]? \n') + 'Enter configuration commands, one per line.  End with CNTL/Z.';
    }
    if (k === 'show') return this.show(c);
    if (k === 'ping') { var to = c.word(); c.end(); this.key('ping'); return this.pingText(d, to); }
    if (k === 'copy') {
      var from = c.kw(['flash:', 'ftp:', 'http:', 'nvram:', 'running-config', 'scp:', 'startup-config', 'tftp:']), dest = c.kw(['flash:', 'ftp:', 'http:', 'nvram:', 'running-config', 'scp:', 'startup-config', 'tftp:']);
      c.end();
      if (from === 'running-config' && dest === 'startup-config') { this.key('copy running-config startup-config'); d.startup = copy(d.cfg); return 'Destination filename [startup-config]? \nBuilding configuration...\n[OK]'; }
      if (from === 'startup-config' && dest === 'running-config') { if (!d.startup) return '%% Non-volatile configuration memory invalid or not present'; d.cfg = copy(d.startup); return 'Destination filename [running-config]? \n' + this.config(d).length + ' bytes copied in 0.416 secs'; }
      return MISSING;
    }
    if (k === 'write') {
      var w = c.kw(['erase', 'memory', 'network', 'terminal'], true); c.end();
      if (!w || w === 'memory') { this.key('write memory'); d.startup = copy(d.cfg); return 'Building configuration...\n[OK]'; }
      if (w === 'erase') return this.erase(d);
      if (w === 'terminal') return this.running(d);
      return MISSING;
    }
    if (k === 'erase') { var what = c.kw(['flash:', 'nvram:', 'startup-config']); c.end(); if (what === 'flash:') return MISSING; return this.erase(d); }
    if (k === 'reload') { c.end(); this.key('reload'); return this.askReload(); }
    if (k === 'terminal') { c.rest(); return ''; }
    return MISSING;
  };
  Sim.prototype.erase = function (d) { this.key('erase startup-config'); d.startup = null; return 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete\n%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram'; };
  Sim.prototype.show = function (c) {
    var d = this.dev(), priv = this.mode === 'priv', list = (priv ? SHOW_PRIV : SHOW_USER).concat(d.kind === 'switch' ? SHOW_SWITCH : []);
    var k = c.kw(list), n;
    if (k === 'running-config') { c.end(); this.key('show running-config'); return this.running(d); }
    if (k === 'startup-config') { c.end(); this.key('show startup-config'); return d.startup ? 'Using ' + (this.config(d, d.startup).length + 1) + ' bytes\n' + this.config(d, d.startup) : 'startup-config is not present'; }
    if (k === 'ip') {
      var k2 = c.kw(['access-lists', 'arp', 'bgp', 'cef', 'dhcp', 'eigrp', 'interface', 'nat', 'ospf', 'protocols', 'rip', 'route', 'ssh']);
      if (k2 === 'interface') {
        if (c.kw(['brief'], true)) { c.end(); this.key('show ip interface brief'); return this.brief(d); }
        n = c.more() ? c.ifn(d) : null; c.end(); if (n && !d.cfg.ifs[n]) throw { msg: '%Invalid interface type and number' };
        var s = this;
        return d.cfg.order.filter(function (o) { return !n || o === n; }).map(function (o) { var i = d.cfg.ifs[o], st = s.state(d, o); return o + ' is ' + st[0] + ', line protocol is ' + st[1] + '\n' + (i.ip ? '  Internet address is ' + i.ip + '/' + maskLen(i.mask) + '\n  Broadcast address is 255.255.255.255' : '  Internet protocol processing disabled'); }).join('\n');
      }
      if (k2 === 'route') { c.end(); if (d.kind !== 'router') return 'Default gateway is ' + (d.cfg.gateway || 'not set') + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty'; this.key('show ip route'); return this.routeTable(d); }
      if (k2 === 'ssh') { c.end(); this.key('show ip ssh'); return this.sshState(d); }
      if (k2 === 'arp') { c.end(); this.key('show arp'); return this.arpTable(d); }
      return MISSING;
    }
    if (k === 'interfaces') { n = c.more() ? c.ifn(d) : null; c.end(); if (n && !d.cfg.ifs[n]) throw { msg: '%Invalid interface type and number' }; this.key('show interfaces'); return this.interfaces(d, n); }
    if (k === 'vlan') { c.kw(['brief', 'id', 'name', 'summary'], true); c.end(); this.key('show vlan brief'); return this.vlanBrief(d); }
    if (k === 'mac' || k === 'mac-address-table') { if (k === 'mac') c.kw(['address-table']); c.end(); this.key('show mac address-table'); return this.macTable(d); }
    if (k === 'arp') { c.end(); this.key('show arp'); return this.arpTable(d); }
    if (k === 'version') { c.end(); this.key('show version'); return this.version(d); }
    if (k === 'history') { c.end(); return this.hist.map(function (h) { return '  ' + h; }).join('\n'); }
    if (k === 'clock') { c.end(); return '*00:12:31.104 UTC Mon Mar 1 1993'; }
    if (k === 'ssh') { c.end(); return '%No SSHv2 server connections running.'; }
    return MISSING;
  };

  /* Questions the console asks: the next line typed is the answer. */
  Sim.prototype.askEnable = function (tries) {
    var c = this.dev().cfg, want = c.secret || c.enpw;
    if (!want) { this.mode = 'priv'; return ''; }
    this.pending = function (typed) {
      if (typed === want) { this.mode = 'priv'; return ''; }
      if (tries >= 2) { if (!this.err) this.err = '% Bad secrets'; return '% Bad secrets'; }
      return this.askEnable(tries + 1);
    };
    return 'Password: ';
  };
  Sim.prototype.endSession = function () {
    var d = this.dev();
    this.mode = 'user'; this.ctx = null;
    return d.cfg.host + ' con0 is now available\n\n\n\n\n\nPress RETURN to get started.\n\n' + this.startSession();
  };
  Sim.prototype.startSession = function () {
    var d = this.dev(), c = d.cfg, out = c.banner ? c.banner + '\n' : '', s = this;
    this.mode = 'user';
    if (c.con.local && keys(c.users).length) {
      var askUser = function (tries) {
        s.pending = function (user) {
          s.pending = function (pass) {
            var u = c.users[user];
            if (u && (u.secret || u.pw) === pass) return '';
            if (tries >= 2) return '% Login invalid\n\n' + s.endSession();
            return '% Login invalid\n\n' + askUser(tries + 1);
          };
          return 'Password: ';
        };
        return 'User Access Verification\n\nUsername: ';
      };
      return out + askUser(0);
    }
    if (c.con.login && c.con.pw) {
      var ask = function (tries) {
        s.pending = function (pass) {
          if (pass === c.con.pw) return '';
          if (tries >= 2) return '% Bad passwords\n\n' + s.endSession();
          return ask(tries + 1);
        };
        return 'Password: ';
      };
      return out + 'User Access Verification\n\n' + ask(0);
    }
    return out.replace(/\n$/, '');
  };
  Sim.prototype.askReload = function () {
    var d = this.dev(), s = this;
    var go = function () {
      d.cfg = d.startup ? copy(d.startup) : factory(d);
      if (d.startup) d.cfg.order.forEach(function (n) { if (d.cfg.ifs[n].ip) d.cfg.ifs[n].method = 'NVRAM'; });
      d.arp = {}; d.talked = {}; s.mode = 'user'; s.ctx = null;
      var head = 'Proceed with reload? [confirm]\n%SYS-5-RELOAD: Reload requested by console. Reload Reason: Reload Command.\n\n(The ' + d.kind + ' starts up again. A real one prints many lines here, and takes a few minutes.)\n';
      if (!d.startup) {
        s.pending = function ask(ans) {
          if (/^no?$/i.test(ans)) return '\n\nPress RETURN to get started!\n\n' + s.startSession();
          if (/^y(es)?$/i.test(ans)) return '% Loop’s practice devices don’t have the setup dialog. Answering no.\n\nPress RETURN to get started!\n\n' + s.startSession();
          s.pending = ask; return '% Please answer \'yes\' or \'no\'.\nWould you like to enter the initial configuration dialog? [yes/no]: ';
        };
        return head + '\n         --- System Configuration Dialog ---\n\nWould you like to enter the initial configuration dialog? [yes/no]: ';
      }
      return head + '\nPress RETURN to get started!\n\n' + s.startSession();
    };
    if (JSON.stringify(d.startup) === JSON.stringify(d.cfg)) return go();
    this.pending = function ask(ans) {
      if (/^y(es)?$/i.test(ans)) { d.startup = copy(d.cfg); return 'Building configuration...\n[OK]\n' + go(); }
      if (/^no?$/i.test(ans)) return go();
      s.pending = ask; return '% Please answer \'yes\' or \'no\'.\nSystem configuration has been modified. Save? [yes/no]: ';
    };
    return 'System configuration has been modified. Save? [yes/no]: ';
  };

  /* configuration modes */
  Sim.prototype.subList = function () {
    var d = this.dev(), m = this.mode;
    if (m === 'line') return LIST.line;
    if (m === 'vlan') return LIST.vlan;
    if (m === 'if' || m === 'range') { if (d.kind === 'router') return LIST.ifRouter; return this.ctx.every(isSvi) ? LIST.ifSvi : LIST.ifSwitch; }
    return null;
  };
  Sim.prototype.cfgCmd = function (c) {
    var d = this.dev(), sub = this.subList(), glob = d.kind === 'router' ? LIST.router : LIST.switch, w = c.ws[0].w, k;
    if (sub) {
      k = pick(w, sub);
      if (k === AMBIG) throw { amb: c.upto() };
      if (k) {
        /* A command this mode can't take, but the level above can (ip default-gateway, inside an interface), runs there,
           and moves up to it, as on a real device. If neither can take it, the error is this mode's. */
        var keep = [this.mode, this.ctx];
        try { c.i = 1; return this.subCmd(k, c, false); } catch (e) {
          if (!e || e.caret === undefined || !pick(w, glob) || pick(w, glob) === AMBIG) throw e;
          try { this.mode = 'config'; this.ctx = null; var c2 = new Cur(c.line, c.base); c2.i = 1; return this.globalCmd(pick(w, glob), c2, false); }
          catch (e2) { this.mode = keep[0]; this.ctx = keep[1]; throw e; }
        }
      }
      k = pick(w, glob);
      if (!k || k === AMBIG) throw { caret: 0 };
      this.mode = 'config'; this.ctx = null;                // a command from the level above works, and moves up to it
    } else {
      k = pick(w, glob);
      if (k === AMBIG) throw { amb: c.upto() };
      if (!k) throw { caret: 0 };
    }
    c.i = 1;
    return this.globalCmd(k, c, false);
  };
  Sim.prototype.leave = function () { this.mode = 'priv'; this.ctx = null; return '%SYS-5-CONFIG_I: Configured from console by console'; };
  Sim.prototype.globalCmd = function (k, c, neg) {
    var d = this.dev(), cf = d.cfg, s = this, x;
    if (k === 'do') { var at = c.at(), rest = c.rest(), keep = this.mode; this.mode = 'priv'; try { return this.execCmd(new Cur(rest, at)); } finally { if (this.mode === 'priv') this.mode = keep; } }
    if (k === 'end') { c.end(); this.key('end'); return this.leave(); }
    if (k === 'exit') { c.end(); this.key('exit'); return this.leave(); }
    if (k === 'no' && !neg) { var k2 = c.kw((d.kind === 'router' ? LIST.router : LIST.switch).filter(function (y) { return ['do', 'end', 'exit', 'no'].indexOf(y) < 0; })); return this.globalCmd(k2, c, true); }
    if (k === 'hostname') {
      if (neg) { c.end(); cf.host = d.kind === 'router' ? 'Router' : 'Switch'; return ''; }
      x = c.word(); c.end(); this.key('hostname');
      if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(x) || x.length > 63) throw { msg: '% Hostname contains one or more illegal characters.' };
      cf.host = x; return '';
    }
    if (k === 'interface') {
      if (neg) { x = c.ifn(d); c.end(); if (isSvi(x) && x !== 'Vlan1' && cf.ifs[x]) { delete cf.ifs[x]; cf.order.splice(cf.order.indexOf(x), 1); return ''; } throw { msg: '% Removal of physical interfaces is not permitted' }; }
      if (c.kw(['range'], true)) return this.range(c);
      x = c.ifn(d); c.end(); this.key('interface');
      if (!cf.ifs[x]) {
        if (isSvi(x) && d.kind === 'switch' && sviNum(x) >= 1 && sviNum(x) <= 4094) { cf.ifs[x] = iface(false); cf.order.push(x); d.macs[x] = d.macs.Vlan1; }
        else throw { msg: '%Invalid interface type and number' };
      }
      this.mode = 'if'; this.ctx = [x]; return '';
    }
    if (k === 'line') {
      var kind = c.kw(d.kind === 'router' ? ['aux', 'console', 'vty'] : ['console', 'vty']);
      var from = 0, to = 0, top = d.kind === 'router' ? 4 : 15;
      if (kind === 'vty') { from = c.num(0, top); to = c.more() ? c.num(from, top) : from; } else c.num(0, 0);
      c.end(); this.key(kind === 'vty' ? 'line vty' : 'line console 0');
      /* A switch's sixteen vty lines show as two groups, 0 4 and 5 15, and a range sets whichever groups it reaches. */
      this.mode = 'line'; this.ctx = kind === 'console' ? 'con' : kind === 'aux' ? 'aux' : from <= 4 && to >= 5 ? 'vtyall' : from >= 5 ? 'vty2' : 'vty'; return '';
    }
    if (k === 'vlan') {
      var id = c.num(1, 4094); c.end();
      if (id >= 1002 && id <= 1005) throw { msg: 'Default VLAN ' + id + ' may not have its name changed.' };
      if (neg) { if (id === 1) throw { msg: 'Default VLAN 1 may not be deleted.' }; delete d.vlans[id]; return ''; }
      this.key('vlan');
      if (!d.vlans[id]) d.vlans[id] = 'VLAN' + ('000' + id).slice(-4);
      this.mode = 'vlan'; this.ctx = id; return '';
    }
    if (k === 'enable') {
      x = c.kw(['algorithm-type', 'password', 'secret']);
      if (x === 'algorithm-type') return MISSING;
      if (neg) { c.rest && c.more() && c.rest(); if (x === 'secret') cf.secret = ''; else cf.enpw = ''; return ''; }
      if (c.more() && /^(0|5|7|8|9|level)$/.test(c.ws[c.i].w)) { if (c.ws[c.i].w === '0') c.i++; else return MISSING; }
      var pw = c.word(); c.end(); this.key('enable ' + x);
      if (x === 'secret') cf.secret = pw; else cf.enpw = pw;
      return x === 'password' && pw === cf.secret ? 'The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.' : '';
    }
    if (k === 'banner') {
      x = c.kw(['exec', 'incoming', 'login', 'motd', 'prompt-timeout', 'slip-ppp']);
      if (x !== 'motd' && x !== 'login') return MISSING;
      if (neg) { if (c.more()) c.rest(); cf.banner = ''; return ''; }
      this.key('banner motd');
      var raw = c.rest(), dl = raw.charAt(0), body = raw.slice(1), end = body.indexOf(dl);
      if (end >= 0) { cf.banner = body.slice(0, end).trim(); return ''; }
      var lines = [body];
      this.pending = function more(t) {
        var e = t.indexOf(dl);
        if (e >= 0) { lines.push(t.slice(0, e)); cf.banner = lines.join('\n').replace(/^\s+|\s+$/g, ''); return ''; }
        lines.push(t); this.pending = more; return '';
      };
      this.pending.blank = true;
      return 'Enter TEXT message.  End with the character \'' + dl + '\'.';
    }
    if (k === 'service') {
      x = c.kw(['compress-config', 'config', 'dhcp', 'nagle', 'password-encryption', 'sequence-numbers', 'tcp-keepalives-in', 'tcp-keepalives-out', 'timestamps']);
      if (x !== 'password-encryption') { if (c.more()) c.rest(); return ''; }
      c.end(); this.key('service password-encryption'); cf.encrypt = !neg; return '';
    }
    if (k === 'ip') {
      var ipl = d.kind === 'router' ? ['access-list', 'cef', 'dhcp', 'domain', 'domain-lookup', 'domain-name', 'forward-protocol', 'ftp', 'host', 'http', 'name-server', 'nat', 'route', 'routing', 'ssh', 'tcp']
        : ['access-list', 'default-gateway', 'dhcp', 'domain', 'domain-lookup', 'domain-name', 'host', 'http', 'name-server', 'routing', 'ssh'];
      x = c.kw(ipl);
      if (x === 'domain') { x = c.kw(['list', 'lookup', 'name', 'retry', 'timeout']); x = x === 'lookup' ? 'domain-lookup' : x === 'name' ? 'domain-name' : x; }
      if (x === 'domain-lookup') { c.end(); this.key('no ip domain-lookup'); cf.lookup = !neg; return ''; }
      if (x === 'domain-name') { if (neg) { if (c.more()) c.rest(); cf.domain = ''; return ''; } var dn = c.word(); c.end(); this.key('ip domain-name'); cf.domain = dn; return ''; }
      if (x === 'default-gateway') { if (neg) { if (c.more()) c.rest(); cf.gateway = ''; return ''; } var g = c.ip(); c.end(); this.key('ip default-gateway'); cf.gateway = g; return ''; }
      if (x === 'ssh') {
        var y = c.kw(['authentication-retries', 'time-out', 'version']);
        if (y !== 'version') { c.rest(); return ''; }
        if (neg) { if (c.more()) c.rest(); cf.sshv2 = false; return ''; }
        var v = c.num(1, 2); c.end(); this.key('ip ssh version 2');
        if (v === 2 && cf.rsa < 768) throw { msg: 'Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).' };
        cf.sshv2 = v === 2; return '';
      }
      if (x === 'route') {
        var net = c.ip(), mk = c.ip(), hop = c.ip(); if (c.more()) c.num(1, 255); c.end(); this.key('ip route');
        if (maskLen(mk) < 0) throw { caret: 0 };
        if (ipStr(netOf(net, maskLen(mk))) !== net) throw { msg: '%Inconsistent address and mask' };
        cf.routes = cf.routes.filter(function (r) { return !(r.net === net && r.mask === mk && r.hop === hop); });
        if (!neg) cf.routes.push({ net: net, mask: mk, hop: hop });
        return '';
      }
      if (x === 'routing' || x === 'cef' || x === 'forward-protocol' || x === 'http') { if (c.more()) c.rest(); return ''; }
      return MISSING;
    }
    if (k === 'username') {
      var u = c.word(), priv = 0, sec = null, plain = null;
      if (neg) { if (c.more()) c.rest(); delete cf.users[u]; return ''; }
      while (c.more()) {
        var o = c.kw(['algorithm-type', 'password', 'privilege', 'secret']);
        if (o === 'privilege') priv = c.num(0, 15);
        else if (o === 'secret') { if (c.more() && c.ws[c.i].w === '0') c.i++; sec = c.word(); }
        else if (o === 'password') { if (c.more() && c.ws[c.i].w === '0') c.i++; plain = c.word(); }
        else return MISSING;
      }
      if (sec === null && plain === null) throw INCOMPLETE;
      this.key('username'); cf.users[u] = { priv: priv, secret: sec || '', pw: sec ? '' : plain };
      return '';
    }
    if (k === 'crypto') {
      x = c.kw(['ca', 'dynamic-map', 'ipsec', 'isakmp', 'key', 'map', 'pki']);
      if (x !== 'key') return MISSING;
      x = c.kw(['decrypt', 'encrypt', 'export', 'generate', 'import', 'pubkey-chain', 'storage', 'zeroize']);
      if (x === 'zeroize') { c.kw(['rsa', 'ec'], true); c.end(); cf.rsa = 0; cf.sshv2 = false; return '% All keys will be removed.\n% All router certs issued using these keys will also be removed.'; }
      if (x !== 'generate') return MISSING;
      if (c.kw(['ec', 'rsa']) !== 'rsa') return MISSING;
      var bits = 0;
      while (c.more()) { var g2 = c.kw(['exportable', 'general-keys', 'label', 'modulus', 'on', 'redundancy', 'storage', 'usage-keys']); if (g2 === 'modulus') bits = c.num(360, 4096); else if (g2 === 'label' || g2 === 'on' || g2 === 'storage') c.word(); }
      this.key('crypto key generate rsa');
      if (cf.host === 'Router' || cf.host === 'Switch') throw { msg: '% Please define a hostname other than ' + cf.host + '.' };
      if (!cf.domain) throw { msg: '% Please define a domain-name first.' };
      var head = 'The name for the keys will be: ' + cf.host + '.' + cf.domain + '\n';
      var make = function (b) { cf.rsa = b; return '% The key modulus size is ' + b + ' bits\n% Generating ' + b + ' bit RSA keys, keys will be non-exportable...\n[OK] (elapsed time was 1 seconds)\n\n%SSH-5-ENABLED: SSH 1.99 has been enabled'; };
      if (bits) return head + '\n' + make(bits);
      this.pending = function ask(t) { if (!/^\d*$/.test(t) || (t && (+t < 360 || +t > 4096))) { s.pending = ask; return '% You must enter a number between 360 and 4096.\nHow many bits in the modulus [512]: '; } return make(t ? +t : 512); };
      this.pending.blank = true;
      return head + 'Choose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n\nHow many bits in the modulus [512]: ';
    }
    if (k === 'spanning-tree' || k === 'logging' || k === 'cdp' || k === 'lldp') { if (c.more()) c.rest(); return ''; }
    return MISSING;
  };
  Sim.prototype.range = function (c) {
    var d = this.dev(), names = [], text = c.rest(), at = c.at();
    text.split(',').forEach(function (part) {
      var m = /^\s*([A-Za-z]+)\s*(\d+)\/(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part), t, a, b, i;
      if (!m || !(t = ifName(m[1], ''))) throw { caret: at };
      a = +m[3]; b = m[4] ? +m[4] : a;
      if (b < a) throw { caret: at };
      for (i = a; i <= b; i++) { var n = t + m[2] + '/' + i; if (!d.cfg.ifs[n]) throw { msg: '% Command rejected: Bad interface range' }; names.push(n); }
    });
    this.key('interface range'); this.mode = 'range'; this.ctx = names; return '';
  };
  Sim.prototype.subCmd = function (k, c, neg) {
    var d = this.dev(), cf = d.cfg, s = this;
    if (k === 'do' || k === 'end') return this.globalCmd(k, c, neg);
    if (k === 'exit') { c.end(); this.mode = 'config'; this.ctx = null; return ''; }
    if (k === 'no' && !neg) { var k2 = c.kw(this.subList().filter(function (y) { return ['do', 'end', 'exit', 'no'].indexOf(y) < 0; })); return this.subCmd(k2, c, true); }
    if (this.mode === 'vlan') {
      if (k === 'name') { var nm = neg ? 'VLAN' + ('000' + this.ctx).slice(-4) : c.word(); c.end(); this.key('name'); if (this.ctx === 1) throw { msg: 'Default VLAN 1 may not have its name changed.' }; d.vlans[this.ctx] = nm; return ''; }
      return MISSING;
    }
    if (this.mode === 'line') {
      var group = this.ctx === 'vtyall' ? [cf.vty, cf.vty2] : this.ctx === 'aux' ? [] : [cf[this.ctx]], ln = copy(group[0] || {}), said = this.lineCmd(k, c, neg, ln);
      group.forEach(function (g) { keys(ln).forEach(function (f) { g[f] = ln[f]; }); });
      return said;
    }
    return this.ifCmd(k, c, neg);
  };
  Sim.prototype.lineCmd = function (k, c, neg, ln) {
    {
      if (k === 'password') { if (neg) { if (c.more()) c.rest(); ln.pw = ''; return ''; } if (c.more() && c.ws[c.i].w === '0' && c.ws.length > c.i + 1) c.i++; var p = c.rest(); this.key('password'); ln.pw = p.trim(); return ''; }
      if (k === 'login') {
        var how = c.kw(['authentication', 'local'], true); c.end();
        if (how === 'authentication') return MISSING;
        this.key(how ? 'login local' : 'login');
        if (neg) { ln.login = false; ln.local = false; return ''; }
        if (how) { ln.local = true; ln.login = false; return ''; }
        ln.login = true; ln.local = false;
        return this.ctx === 'con' && !ln.pw ? '% Login disabled on line 0, until \'password\' is set' : '';
      }
      if (k === 'transport') {
        c.kw(['input', 'output', 'preferred']);
        if (neg) { if (c.more()) c.rest(); ln.transport = ''; return ''; }
        var ts = [];
        while (c.more()) ts.push(c.kw(['all', 'none', 'ssh', 'telnet']));
        if (!ts.length) throw INCOMPLETE;
        this.key('transport input'); ln.transport = ts.join(' '); return '';
      }
      if (k === 'exec-timeout') { if (neg) { ln.timeout = ''; return ''; } var m1 = c.num(0, 35791), s1 = c.more() ? c.num(0, 2147483) : 0; c.end(); ln.timeout = m1 + ' ' + s1; this.key('exec-timeout'); return ''; }
      if (k === 'logging') { c.kw(['synchronous']); c.end(); ln.sync = !neg; this.key('logging synchronous'); return ''; }
      if (k === 'history' || k === 'motd-banner' || k === 'privilege' || k === 'access-class') { if (c.more()) c.rest(); return ''; }
      return MISSING;
    }
  };
  /* an interface, or a range of them */
  Sim.prototype.ifCmd = function (k, c, neg) {
    var d = this.dev(), cf = d.cfg, s = this, out = [];
    var each = function (fn) { s.ctx.forEach(function (n) { var r = fn(n, cf.ifs[n]); if (r) out.push(r); }); return out.join('\n'); };
    if (k === 'description') { if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.desc = ''; }); } var t = c.rest(); this.key('description'); return each(function (n, i) { i.desc = t; }); }
    if (k === 'shutdown') {
      c.end(); this.key(neg ? 'no shutdown' : 'shutdown');
      return each(function (n, i) {
        var before = s.state(d, n);
        i.shut = !neg;
        var after = s.state(d, n);
        if (before[1] !== 'up' && after[1] === 'up') return (isSvi(n) ? '%LINK-5-CHANGED: Interface ' + n + ', changed state to up\n' : '%LINK-3-UPDOWN: Interface ' + n + ', changed state to up\n') + '%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to up';
        if (!neg && before[0] !== 'administratively down') return '%LINK-5-CHANGED: Interface ' + n + ', changed state to administratively down' + (before[1] === 'up' ? '\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to down' : '');
        return '';
      });
    }
    if (k === 'ip') {
      var phys = d.kind === 'switch' && !this.ctx.every(isSvi);
      var x = c.kw(phys ? ['access-group', 'arp', 'dhcp', 'verify'] : ['access-group', 'address', 'dhcp', 'helper-address', 'nat', 'ospf', 'proxy-arp', 'redirects', 'unreachables', 'virtual-reassembly']);
      if (x !== 'address') { if (c.more()) c.rest(); return ''; }
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.ip = ''; i.mask = ''; i.method = 'unset'; }); }
      if (c.more() && /^dhcp$/i.test(c.ws[c.i].w)) return MISSING;
      var a = c.ip(), m = c.ip(); c.end(); this.key('ip address');
      var len = maskLen(m);
      if (len < 0) throw { msg: 'Bad mask 0x' + ('00000000' + ipNum(m).toString(16).toUpperCase()).slice(-8) + ' for address ' + a };
      if (len < 31 && (netOf(a, len) === ipNum(a) || (netOf(a, len) + Math.pow(2, 32 - len) - 1) === ipNum(a))) throw { msg: 'Bad mask /' + len + ' for address ' + a };
      if (this.ctx.length > 1) throw { caret: 0 };
      var me = this.ctx[0], clash = null;
      cf.order.forEach(function (n) { var i = cf.ifs[n]; if (n !== me && i.ip && (d.kind === 'router' || !i.shut) && (inNet(a, i.ip, Math.min(len, maskLen(i.mask))))) clash = n; });
      if (clash) throw { msg: '% ' + ipStr(netOf(a, len)) + ' overlaps with ' + clash };
      return each(function (n, i) { i.ip = a; i.mask = m; i.method = 'manual'; });
    }
    if (k === 'switchport') {
      var y = c.kw(['access', 'mode', 'native', 'nonegotiate', 'port-security', 'priority', 'trunk', 'voice']);
      if (y === 'mode') {
        if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.mode = ''; }); }
        var md = c.kw(['access', 'dynamic', 'trunk']); if (md === 'dynamic') c.kw(['auto', 'desirable']); c.end();
        this.key('switchport mode ' + md);
        return each(function (n, i) { i.mode = md === 'dynamic' ? '' : md; });
      }
      if (y === 'access') {
        c.kw(['vlan']);
        if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.vlan = 1; }); }
        var v = c.num(1, 4094); c.end(); this.key('switchport access vlan');
        var note = '';
        if (!d.vlans[v]) { d.vlans[v] = 'VLAN' + ('000' + v).slice(-4); note = '% Access VLAN does not exist. Creating vlan ' + v; }
        each(function (n, i) { i.vlan = v; });
        return note;
      }
      if (c.more()) c.rest();
      return MISSING;
    }
    if (k === 'speed' || k === 'duplex') {
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i[k] = ''; }); }
      var val = c.kw(k === 'speed' ? ['10', '100', '1000', 'auto'] : ['auto', 'full', 'half']); c.end();
      return each(function (n, i) { i[k] = val === 'auto' ? '' : val; });
    }
    if (c.more()) c.rest();
    return k === 'cdp' || k === 'spanning-tree' || k === 'mdix' || k === 'bandwidth' || k === 'delay' ? '' : MISSING;
  };

  /* `?`: what can come next */
  Sim.prototype.help = function (line) {
    var d = this.dev(), body = line.slice(0, -1), c = new Cur(body), partial = !/\s$/.test(body) && body.length > 0, m = this.mode;
    var top = m === 'user' ? LIST.user : m === 'priv' ? LIST.priv : (this.subList() || (d.kind === 'router' ? LIST.router : LIST.switch));
    var title = m === 'user' || m === 'priv' ? 'Exec commands:' : m === 'config' ? 'Configure commands:' : m === 'line' ? 'Line configuration commands:' : m === 'vlan' ? 'VLAN configuration commands:' : 'Interface configuration commands:';
    var table = function (list) { var w = list.reduce(function (n, k) { return Math.max(n, k.length); }, 0); return list.map(function (k) { return '  ' + pad(k, w + 2) + (D[k] || ''); }).join('\n'); };
    var words = c.ws.map(function (x) { return x.w; });
    if (!words.length) return title + '\n' + table(top);
    var list = top, i, k;
    var next = { show: m === 'user' ? SHOW_USER.concat(d.kind === 'switch' ? SHOW_SWITCH : []) : SHOW_PRIV.concat(d.kind === 'switch' ? SHOW_SWITCH : []),
      'show ip': ['access-lists', 'arp', 'dhcp', 'interface', 'nat', 'ospf', 'route', 'ssh'], 'show ip interface': ['brief'], 'show vlan': ['brief', 'id', 'name', 'summary'],
      copy: ['flash:', 'ftp:', 'nvram:', 'running-config', 'scp:', 'startup-config', 'tftp:'], configure: ['confirm', 'memory', 'network', 'replace', 'terminal'],
      ip: m === 'config' ? (d.kind === 'router' ? ['access-list', 'dhcp', 'domain-lookup', 'domain-name', 'host', 'nat', 'route', 'routing', 'ssh'] : ['access-list', 'default-gateway', 'dhcp', 'domain-lookup', 'domain-name', 'host', 'ssh']) : ['address', 'access-group', 'dhcp', 'helper-address', 'nat'],
      switchport: ['access', 'mode', 'nonegotiate', 'port-security', 'trunk', 'voice'], 'switchport mode': ['access', 'dynamic', 'trunk'], line: d.kind === 'router' ? ['aux', 'console', 'vty'] : ['console', 'vty'],
      banner: ['exec', 'login', 'motd'], enable: m === 'config' ? ['algorithm-type', 'password', 'secret'] : [], service: ['password-encryption', 'timestamps'], transport: ['input', 'output', 'preferred'], 'transport input': ['all', 'none', 'ssh', 'telnet'],
      interface: ['FastEthernet', 'GigabitEthernet', 'range', 'Vlan'], write: ['erase', 'memory', 'terminal'], erase: ['nvram:', 'startup-config'], login: ['local', 'authentication'] };
    var path = [];
    for (i = 0; i < words.length; i++) {
      var last = i === words.length - 1;
      if (last && partial) {
        var hits = list.filter(function (x) { return x.toLowerCase().indexOf(words[i].toLowerCase()) === 0; });
        return hits.length ? hits.join('  ') + '  ' : '% Unrecognized command';
      }
      k = pick(words[i], list);
      if (!k || k === AMBIG) return k === AMBIG ? '% Ambiguous command:  "' + body.trim() + '"' : i > 0 ? '  <cr>' : spaces(this.prompt().length + c.ws[i].at) + '^\n% Invalid input detected at \'^\' marker.';
      path.push(k);
      var key = path.join(' ');
      list = next[key] || [];
      if (!list.length) {
        if (k === 'hostname') return '  WORD  This system\'s network name';
        if (k === 'ping') return '  WORD  Ping destination address or hostname';
        if (k === 'description') return '  LINE  Up to 240 characters describing this interface';
        if (k === 'password') return '  LINE  The UNENCRYPTED (cleartext) line password';
        if (k === 'name') return '  WORD  The ascii name for the VLAN';
        if (k === 'vlan' && m === 'config') return '  WORD  ISL VLAN IDs 1-1005';
        if (k === 'address') return '  A.B.C.D  IP address\n  dhcp     IP Address negotiated via DHCP';
        if (k === 'secret') return '  0     Specifies an UNENCRYPTED password will follow\n  5     Specifies a MD5 HASHED secret will follow\n  LINE  The UNENCRYPTED (cleartext) \'enable\' secret';
        return '  <cr>';
      }
    }
    return table(list);
  };

  /* a PC's command prompt */
  Sim.prototype.pc = function (line) {
    var d = this.dev(), w = line.trim().split(/\s+/), cmd = w[0].toLowerCase(), i = d.cfg.ifs.FastEthernet0;
    if (cmd === 'ipconfig') { this.key('ipconfig'); return '\nWindows IP Configuration\n\n\nEthernet adapter Ethernet:\n\n   Connection-specific DNS Suffix  . :\n   IPv4 Address. . . . . . . . . . . : ' + i.ip + '\n   Subnet Mask . . . . . . . . . . . : ' + i.mask + '\n   Default Gateway . . . . . . . . . : ' + (d.cfg.gateway || '') + '\n'; }
    if (cmd === 'ping') {
      var to = w.slice(1).filter(function (x) { return ipNum(x) !== null; })[0];
      this.key('pc ping');
      if (!to) return 'Ping request could not find host ' + (w[1] || '') + '. Please check the name and try again.';
      var r = this.route(d, to), res = r ? this.ping(d, to, 4) : null, out = ['', 'Pinging ' + to + ' with 32 bytes of data:', ''], n;
      for (n = 0; n < 4; n++) out.push(!res ? 'PING: transmit failed. General failure.' : n < res.lost ? 'Request timed out.' : 'Reply from ' + to + ': bytes=32 time<1ms TTL=' + res.ttl);
      var got = res ? res.got : 0;
      out.push('', 'Ping statistics for ' + to + ':', '    Packets: Sent = 4, Received = ' + got + ', Lost = ' + (4 - got) + ' (' + (100 - got * 25) + '% loss),');
      if (got) out.push('Approximate round trip times in milli-seconds:', '    Minimum = 0ms, Maximum = 0ms, Average = 0ms');
      return out.join('\n');
    }
    if (/^(tracert|nslookup|arp|netstat|hostname|route|ssh|telnet)$/.test(cmd)) return '(This practice PC only knows ping and ipconfig.)';
    if (!this.err) this.err = 'C:\\>' + line + '\n\'' + w[0] + '\' is not recognized as an internal or external command,\noperable program or batch file.';
    return '\'' + w[0] + '\' is not recognized as an internal or external command,\noperable program or batch file.';
  };

  /* ── setting up a step's network ── */
  Sim.prototype.prepare = function (setup) {
    var s = this, lines = String(setup || '').split('\n'), on = null, startMode = 'user', i, line, m;
    this.office();
    var use = function (id) { if (!s.devs[id]) throw new Error('setup: no device ' + id); s.on = id; s.mode = 'config'; s.ctx = null; on = id; };
    for (i = 0; i < lines.length; i++) {
      line = lines[i].trim(); if (!line || line.charAt(0) === '!') continue;
      if ((m = /^@on\s+(\S+)$/.exec(line))) { use(m[1]); continue; }
      if ((m = /^@console\s+(\S+)$/.exec(line))) { on = m[1]; continue; }
      if ((m = /^@mode\s+(user|priv|config)$/.exec(line))) { startMode = m[1]; continue; }
      if (line === '@saved') { keys(s.devs).forEach(function (k) { if (s.devs[k].kind !== 'pc') s.devs[k].startup = copy(s.devs[k].cfg); }); continue; }
      if ((m = /^@ping\s+(\S+)\s+(\S+)$/.exec(line))) { s.ping(s.devs[m[1]], m[2], 5); continue; }
      if ((m = /^@unplug\s+(\S+)\s+(\S+)$/.exec(line))) { s.unplug(m[1], ifName(m[2].replace(/[\d\/]+$/, ''), m[2].replace(/^[A-Za-z]+/, ''))); continue; }
      if (line.charAt(0) === '@') throw new Error('setup: unknown direction ' + line);
      if (!on) use('R1');
      var out = this.exec(line);
      if (this.err && !this.setupErr) this.setupErr = this.err + ' (setup line: ' + line + ')';
      this.err = null;
      if (out === MISSING && !this.setupErr) this.setupErr = out + ' (setup line: ' + line + ')';
    }
    this.pending = null; this.on = on || 'R1'; this.mode = this.dev().kind === 'pc' ? 'user' : startMode; this.ctx = null; this.hist = []; this.keys = []; this.err = null;
  };

  /* Run the learner's lines. An answer to a question (a password, yes or no, a banner's next line) joins the question's line,
     and a password isn't shown, as on a real console.
     opts.live: the lines are a console session so far, not a finished script (the app's terminal runs the whole session again at each
     Enter). Then the screen ends with what the next line will be typed after: the prompt, or the question a command is waiting on
     (`ask`; `hide` if the answer is a password, `blank` if Enter alone answers it), and `err` is the last line's alone. */
  function run(code, opts) {
    var sim = new Sim(), screen = [], outs = [], lines = String(code || '').split('\n'), i, line, out, hidden, live = !!(opts && opts.live), ask;
    sim.prepare(opts && opts.setup);
    for (i = 0; i < lines.length; i++) {
      line = lines[i].replace(/^\s+|\s+$/g, '');
      if (live && (line || (sim.pending && sim.pending.blank))) sim.err = null;
      if (sim.pending && screen.length && (line || sim.pending.blank)) {
        hidden = /Password: $/.test(screen[screen.length - 1]);
        out = sim.exec(line);
        screen[screen.length - 1] += (hidden ? '' : line) + (out ? '\n' + out : '');
        outs.push(out || ''); continue;
      }
      if (!line) continue;
      var prompt = sim.prompt();
      if (line.charAt(0) === '!') { screen.push(prompt + line); continue; }      // a note, as in a device's saved settings: it is shown, and nothing is run
      out = sim.exec(line);
      outs.push(out || '');
      screen.push(prompt + line + (out ? '\n' + out : ''));
    }
    ask = live && !!sim.pending && screen.length > 0;
    if (live && !ask) screen.push(sim.prompt());
    return { screen: screen.join('\n'), err: sim.err, sim: sim, outs: outs, ask: ask, hide: ask && /Password: $/.test(screen[screen.length - 1]), blank: ask && !!sim.pending.blank };
  }

  /* ── judging an answer: where things have ended up ── */
  function shape(sim) {
    var out = {};
    keys(sim.devs).forEach(function (id) {
      var d = sim.devs[id]; if (d.kind === 'pc') return;
      var c = copy(d.cfg); c.order.forEach(function (n) { delete c.ifs[n].method; });
      var st = d.startup ? copy(d.startup) : null; if (st) st.order.forEach(function (n) { delete st.ifs[n].method; });
      out[id] = { kind: d.kind, cfg: c, vlans: copy(d.vlans), startup: st };
    });
    return { devs: out, mode: sim.mode, on: sim.on, ctx: sim.ctx };
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var MODES = { user: 'user mode, with the prompt ending in >', priv: 'privileged mode, with the prompt ending in #', config: 'configuration mode, (config)#', if: 'interface configuration mode, (config-if)#', range: 'interface configuration mode, (config-if-range)#', line: 'line configuration mode, (config-line)#', vlan: 'VLAN configuration mode, (config-vlan)#' };
  function differ(got, want, where) {
    var ids = keys(want.devs), j;
    for (j = 0; j < ids.length; j++) {
      var id = ids[j], w = want.devs[id], g = got.devs[id], wc = w.cfg, gc = g.cfg, who = w.kind === 'router' ? 'The router' : 'The switch ' + (wc.host !== 'Switch' ? wc.host : id), n, k;
      if (gc.host !== wc.host) return (w.kind === 'router' ? 'The router' : 'The switch') + ' should be called ' + wc.host + (gc.host === 'Router' || gc.host === 'Switch' ? '. It still has its factory name, ' + gc.host + '.' : ', and it’s called ' + gc.host + '.') + ' Use `hostname ' + wc.host + '` in configuration mode.';
      for (k in w.vlans || {}) {
        if (!g.vlans[k]) return who + ' should have VLAN ' + k + (w.vlans[k] !== 'VLAN' + ('000' + k).slice(-4) ? ', called ' + w.vlans[k] : '') + '. Make it with `vlan ' + k + '` in configuration mode.';
        if (g.vlans[k] !== w.vlans[k]) return 'VLAN ' + k + ' should be called ' + w.vlans[k] + ', and it’s called ' + g.vlans[k] + '. Go into it with `vlan ' + k + '`, then use `name ' + w.vlans[k] + '`.';
      }
      for (k in g.vlans || {}) if (!w.vlans[k]) return 'There’s a VLAN ' + k + ' that shouldn’t be there. Remove it with `no vlan ' + k + '`.';
      for (n = 0; n < wc.order.length; n++) {
        var name = wc.order[n], wi = wc.ifs[name], gi = gc.ifs[name];
        if (!gi) return 'There should be an interface ' + name + '. Make it with `interface ' + name.toLowerCase().replace('vlan', 'vlan ') + '`.';
        if (gi.ip !== wi.ip || gi.mask !== wi.mask) return wi.ip ? name + ' should have the address ' + wi.ip + ' with the mask ' + wi.mask + (gi.ip ? ', and it has ' + gi.ip + ' ' + gi.mask + '.' : '. It has no address yet.') + ' Go into it with `interface`, then use `ip address`.' : name + ' should have no address, and it has ' + gi.ip + '.';
        if (gi.shut !== wi.shut) return wi.shut ? name + ' should be shut down.' : name + ' is still shut down. Bring it up with `no shutdown`, inside the interface.';
        if (gi.desc !== wi.desc) return wi.desc ? name + ' should have the description “' + wi.desc + '”' + (gi.desc ? ', and it has “' + gi.desc + '”.' : '.') : name + ' shouldn’t have a description.';
        if (gi.vlan !== wi.vlan) return 'Port ' + name + ' should be in VLAN ' + wi.vlan + ', and it’s in VLAN ' + gi.vlan + '. Use `switchport access vlan ' + wi.vlan + '` inside the interface.';
        if (gi.mode !== wi.mode) return wi.mode ? 'Port ' + name + ' should be set as an ' + wi.mode + ' port, with `switchport mode ' + wi.mode + '`.' : 'Port ' + name + ' should be left in its default mode.';
        if (gi.speed !== wi.speed || gi.duplex !== wi.duplex) return name + '’s speed and duplex settings aren’t what was asked for.';
      }
      for (n = 0; n < gc.order.length; n++) if (!wc.ifs[gc.order[n]]) return 'There’s an interface ' + gc.order[n] + ' that shouldn’t be there.';
      if (gc.secret !== wc.secret) return wc.secret ? (gc.secret ? 'The enable secret isn’t the one asked for.' : 'There’s no enable secret yet. Set one with `enable secret` in configuration mode.') : 'There shouldn’t be an enable secret.';
      if (gc.enpw !== wc.enpw) return wc.enpw ? 'The enable password isn’t the one asked for.' : 'There shouldn’t be an enable password. Use `enable secret`, which is stored scrambled.';
      var lines = [['con', 'console line', 'line console 0'], ['vty', 'remote lines (vty 0 to 4)', 'line vty'], ['vty2', 'remote lines (vty 5 to 15)', 'line vty 0 15']];
      for (n = 0; n < lines.length; n++) {
        if (!wc[lines[n][0]]) continue;
        var wl = wc[lines[n][0]], gl = gc[lines[n][0]], what = 'On the ' + lines[n][1] + ', ';
        if (gl.pw !== wl.pw) return what + (wl.pw ? (gl.pw ? 'the password isn’t the one asked for.' : 'there’s no password yet. Go in with `' + lines[n][2] + '`, then use `password`.') : 'there shouldn’t be a password.');
        if (gl.local !== wl.local) return what + (wl.local ? 'log-ins should check the user names on the device, with `login local`.' : 'log-ins shouldn’t use `login local`.');
        if (gl.login !== wl.login) return what + (wl.login ? 'the password isn’t being asked for yet. Add `login`.' : 'the password shouldn’t be asked for.');
        if (gl.transport !== wl.transport) return what + (wl.transport ? 'the ways in should be limited with `transport input ' + wl.transport + '`.' : 'the ways in shouldn’t be limited.');
        if (gl.timeout !== wl.timeout) return what + 'the time-out should be `exec-timeout ' + (wl.timeout || '10 0') + '`.';
        if (gl.sync !== wl.sync) return what + (wl.sync ? 'messages should wait for your typing, with `logging synchronous`.' : 'there shouldn’t be `logging synchronous`.');
      }
      if (gc.banner.replace(/\s+/g, ' ') !== wc.banner.replace(/\s+/g, ' ')) return wc.banner ? (gc.banner ? 'The banner should say “' + wc.banner + '”, and it says “' + gc.banner + '”.' : 'There’s no banner yet. Add one with `banner motd`, with the message between two # signs.') : 'There shouldn’t be a banner.';
      if (gc.encrypt !== wc.encrypt) return wc.encrypt ? 'Passwords are still shown as plain text. Turn on `service password-encryption`.' : 'Password encryption should be off.';
      if (gc.lookup !== wc.lookup) return wc.lookup ? 'Name look-ups should be on.' : 'Mistyped words are still taken as names to look up. Turn that off with `no ip domain-lookup`.';
      if (gc.domain !== wc.domain) return wc.domain ? 'The domain name should be ' + wc.domain + '. Use `ip domain-name ' + wc.domain + '`.' : 'There shouldn’t be a domain name.';
      for (k in wc.users) { if (!gc.users[k]) return 'There should be a user called ' + k + '. Add it with `username ' + k + ' secret` and its password.'; if (!same(gc.users[k], wc.users[k])) return 'The user ' + k + ' isn’t set up quite as asked: check the password, and use `secret` rather than `password`.'; }
      for (k in gc.users) if (!wc.users[k]) return 'There’s a user called ' + k + ' that shouldn’t be there.';
      if (!!gc.rsa !== !!wc.rsa) return wc.rsa ? 'There are no keys for SSH yet. Make them with `crypto key generate rsa modulus 2048`.' : 'There shouldn’t be any SSH keys.';
      if (wc.rsa && gc.rsa < Math.min(wc.rsa, 2048)) return 'The SSH keys are only ' + gc.rsa + ' bits. Make them again with `modulus 2048`.';
      if (gc.sshv2 !== wc.sshv2) return wc.sshv2 ? 'Only SSH version 2 should be allowed. Use `ip ssh version 2`.' : 'SSH version 2 shouldn’t be forced.';
      if (gc.gateway !== wc.gateway) return wc.gateway ? who + ' should have the default gateway ' + wc.gateway + '. Use `ip default-gateway ' + wc.gateway + '`.' : who + ' shouldn’t have a default gateway.';
      var rk = function (r) { return r.net + ' ' + r.mask + ' ' + r.hop; }, wr = wc.routes.map(rk).sort(), gr = gc.routes.map(rk).sort();
      for (n = 0; n < wr.length; n++) if (gr.indexOf(wr[n]) < 0) return 'The router needs the route `ip route ' + wr[n] + '`.';
      for (n = 0; n < gr.length; n++) if (wr.indexOf(gr[n]) < 0) return 'The route `ip route ' + gr[n] + '` shouldn’t be there.';
      if (!same(g.startup, w.startup)) {
        if (w.startup && same(w.startup, w.cfg)) return g.startup ? 'What’s saved isn’t the latest. Save again once everything is set: `copy running-config startup-config`.' : 'Everything’s set, but nothing is saved yet, so a restart would lose it. Save it with `copy running-config startup-config`.';
        if (!w.startup) return 'Nothing should be saved yet.';
        return 'What’s saved in the startup configuration isn’t what was asked for.';
      }
    }
    if (where && (got.mode !== want.mode || !same(got.ctx, want.ctx))) return 'Everything’s set, but you should finish in ' + MODES[want.mode] + (want.ctx && want.mode !== 'vlan' && want.mode !== 'line' ? ', for ' + [].concat(want.ctx).join(', ') : '') + '.';
    return '';
  }
  var tidyOut = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); };
  function check(s, code) {
    var i, src = String(code || '');
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    var want = run(s.sol, { setup: s.setup }), mine = run(src, { setup: s.setup }), msg = differ(shape(mine.sim), shape(want.sim), s.where);
    if (msg) return { ok: false, kind: 'dom', msg: msg };
    if (s.show) {
      var last = tidyOut(want.outs[want.outs.length - 1]);
      if (!mine.outs.some(function (o) { return tidyOut(o) === last; })) return { ok: false, kind: 'dom', msg: 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
    }
    if (s.verify) {
      var a = tidyOut(want.sim.probe(s.verify)), b = tidyOut(mine.sim.probe(s.verify));
      if (a !== b) return { ok: false, kind: 'dom', msg: s.verifyMsg || 'It isn’t working yet. `' + s.verify + '` should show what’s in the box, and it doesn’t.' };
    }
    return { ok: true };
  }
  function goal(s) {
    if (!s.sol) return '';
    if (s.verify) { var v = run(s.sol, { setup: s.setup }); return tidyOut(v.sim.probe(s.verify)); }
    if (!s.show) return '';
    var w = run(s.sol, { setup: s.setup }); return tidyOut(w.outs[w.outs.length - 1]);
  }
  /* A command run as if from # (for open projects' probes and `verify`), leaving the console where it was. */
  Sim.prototype.probe = function (line) {
    var keep = [this.on, this.mode, this.ctx, this.pending, this.err], m = /^@(\S+)\s+(.*)$/.exec(line), out;
    if (m) { this.on = m[1]; line = m[2]; }
    this.pending = null; this.mode = this.dev().kind === 'pc' ? 'user' : 'priv';
    out = this.exec(line);
    this.on = keep[0]; this.mode = keep[1]; this.ctx = keep[2]; this.pending = keep[3]; this.err = keep[4];
    return out;
  };

  var TIPS = [
    [/Invalid input detected/, 'The ^ points at the first word it couldn’t use. Either that word is misspelt, or the command belongs in a different mode. Check the prompt: `>` and `#` are for looking, and settings need `(config)#`, which `configure terminal` gets you to.'],
    [/^Translating/m, 'In `>` or `#` mode, a word the device doesn’t know is taken as the name of another computer to connect to. Check the spelling. If it’s a setting, go into configuration mode first with `configure terminal`.'],
    [/Incomplete command/, 'The command needs more after it. Type what you have with a space and `?` on the end to see what can come next.'],
    [/Ambiguous command/, 'That short form could mean more than one command. Type a few more letters of it.'],
    [/overlaps with/, 'Two interfaces on one router can’t be on the same network. Check the address and the mask: this one needs a network of its own.'],
    [/Bad mask/, 'The address doesn’t fit the mask. Either the mask isn’t a real one, or the address is the network’s own first or last address, which can’t be given to an interface.'],
    [/Invalid interface type and number/, 'This device has no interface with that name. `show ip interface brief` lists the ones it has.'],
    [/hostname other than/, 'SSH keys are named after the device, so give it a name of its own first, with `hostname`.'],
    [/define a domain-name/, 'SSH keys are named after the device and its domain. Set one first with `ip domain-name`.'],
    [/create RSA keys/, 'SSH needs keys first: `crypto key generate rsa modulus 2048`. Then version 2 can be switched on.'],
    [/Bad secrets|Bad passwords|Login invalid/, 'The password typed wasn’t the right one. It’s case-sensitive, and nothing shows as you type it.'],
    [/Hostname contains/, 'A name has to start with a letter, and can only have letters, numbers and hyphens: no spaces.'],
    [/Inconsistent address and mask/, 'A route names a network, so its address must be the network’s first address, with the host part all zeros.'],
    [/is not recognized as an internal/, 'This is a PC’s command prompt, not the router’s. Here, it knows `ping` and `ipconfig`.'],
    [/may not have its name changed|may not be deleted/, 'VLAN 1 is the default VLAN, and it can’t be renamed or deleted. Make a new VLAN instead.']
  ];
  function friendly(err) {
    var m = String(err), i, lines = m.split('\n'), detail = lines.filter(function (l) { return /^%|Translating|not recognized|^Default VLAN|^Bad mask|^Please create/.test(l); })[0] || lines[lines.length - 1];
    for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'The device said no', line: null, detail: detail.trim(), tip: TIPS[i][1] };
    return { name: 'The device said no', line: null, detail: detail.trim(), tip: 'Read the line starting with %. It usually says what the device expected.' };
  }

  /* What each command does, for the help sheet. */
  var MAN = {
    enable: 'enable: move up from > to #, where every command can be used', disable: 'disable: go back down from # to >',
    'configure terminal': 'configure terminal: go into configuration mode, to change settings\nconf t  the short form everyone uses',
    hostname: 'hostname: give the device its name, which the prompt shows\nhostname R1  the prompt becomes R1(config)#', end: 'end: leave configuration mode, straight back to #',
    exit: 'exit: go back one mode. From # or >, it ends the session', 'show running-config': 'show running-config: the settings in use right now\nsh run  the short form',
    'show startup-config': 'show startup-config: the settings that are saved, and used after a restart', 'copy running-config startup-config': 'copy running-config startup-config: save the settings, so that a restart keeps them\ncopy run start  the short form',
    'write memory': 'write memory: an older way to save the settings, same as copy run start\nwr  the short form', reload: 'reload: restart the device. Unsaved changes are lost',
    'erase startup-config': 'erase startup-config: delete the saved settings, so the next restart starts from nothing',
    'show ip interface brief': 'show ip interface brief: one line for each interface: its address, and whether it’s up\nsh ip int br  the short form',
    interface: 'interface: choose an interface to set up\ninterface g0/0  GigabitEthernet0/0\ninterface vlan 1  a switch’s own address goes here',
    'interface range': 'interface range: set up several interfaces at once\ninterface range fa0/1 - 4  ports 1 to 4',
    'ip address': 'ip address: give the interface an address and a mask\nip address 192.168.1.1 255.255.255.0  a /24 network',
    'no shutdown': 'no shutdown: switch the interface on. A router’s interfaces start switched off', shutdown: 'shutdown: switch the interface off',
    description: 'description: a note on the interface, shown in its settings\ndescription To the office switch  any words you like',
    ping: 'ping: send five test packets to an address, and count the replies\n!  a reply\n.  no reply in time',
    'show ip route': 'show ip route: the networks the router knows, and how it reaches each one\nC  directly connected\nL  the router’s own address on it',
    'show arp': 'show arp: the addresses this device has matched with network cards',
    'show mac address-table': 'show mac address-table: which network card is on which switch port',
    vlan: 'vlan: make a VLAN, or go into one to name it\nvlan 10  makes VLAN 10', name: 'name: give the VLAN a name\nname STAFF  inside vlan 10',
    'switchport mode access': 'switchport mode access: make the port an ordinary one, for one VLAN', 'switchport access vlan': 'switchport access vlan: put the port in a VLAN\nswitchport access vlan 10  the port joins VLAN 10',
    'show vlan brief': 'show vlan brief: every VLAN, and which ports are in it', 'ip default-gateway': 'ip default-gateway: where a switch sends anything for another network',
    'enable secret': 'enable secret: the password that `enable` asks for, stored scrambled', 'enable password': 'enable password: an old kind of enable password, stored as plain text. Use enable secret',
    'line console 0': 'line console 0: settings for the console port, where the cable plugs in', 'line vty': 'line vty: settings for log-ins over the network\nline vty 0 4  the router’s five\nline vty 0 15  the switch’s sixteen',
    password: 'password: the password for this line', login: 'login: ask for the line’s password', 'login local': 'login local: ask for a user name and password from the device’s own list',
    'service password-encryption': 'service password-encryption: scramble the plain passwords in the settings. A weak scramble, against people reading over your shoulder',
    'banner motd': 'banner motd: a message shown to anyone who connects\nbanner motd #Authorised staff only#  the # signs mark where it starts and ends',
    'no ip domain-lookup': 'no ip domain-lookup: stop the device trying to look up every mistyped word as a computer’s name',
    'ip domain-name': 'ip domain-name: the device’s domain, which SSH keys are named after\nip domain-name office.example  an example',
    'crypto key generate rsa': 'crypto key generate rsa: make the keys that SSH needs\ncrypto key generate rsa modulus 2048  a good size',
    username: 'username: add a user to the device’s own list\nusername admin secret Tr4ckS1de  stored scrambled',
    'transport input': 'transport input: which ways in are allowed on these lines\ntransport input ssh  SSH only, so passwords are never sent as plain text',
    'ip ssh version 2': 'ip ssh version 2: allow only the current version of SSH', 'show ip ssh': 'show ip ssh: whether SSH is on, and which version',
    'show interfaces': 'show interfaces: everything about each interface, in detail', 'show version': 'show version: the device’s software, how long it has been up, and its interfaces',
    'exec-timeout': 'exec-timeout: log out a session left idle\nexec-timeout 10 0  after ten minutes', 'logging synchronous': 'logging synchronous: stop messages breaking into what you’re typing',
    'ip route': 'ip route: tell the router how to reach a network\nip route 0.0.0.0 0.0.0.0 203.0.113.1  everything else goes this way',
    ipconfig: 'ipconfig: this PC’s address, mask and gateway', 'pc ping': 'ping: on a PC, sends four test packets and counts the replies'
  };
  function help(sol, setup) {
    var r = run(sol, { setup: setup }), out = [];
    r.sim.keys.forEach(function (k) { if (MAN[k]) out.push(MAN[k]); });
    return out;
  }
  /* Words for the editor's suggestions. */
  function words() { return ['enable', 'configure terminal', 'hostname', 'interface', 'ip address', 'no shutdown', 'show running-config', 'show ip interface brief', 'copy running-config startup-config', 'ping', 'vlan', 'name', 'switchport mode access', 'switchport access vlan', 'show vlan brief', 'line console 0', 'line vty 0 4', 'password', 'login', 'enable secret', 'banner motd', 'end', 'exit']; }
  return { run: run, check: check, goal: goal, friendly: friendly, help: help, words: words, shape: shape, differ: differ, Sim: Sim, type7: type7 };
})();
if (typeof module !== 'undefined') module.exports = LOOP_RS;
