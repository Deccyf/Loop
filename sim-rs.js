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
   From Level 2, the office can grow:
     @router ID | @switch ID      another device, with factory settings (R2, an ISP's router, S3)
     @pc ID ADDRESS/LEN [GATEWAY] another PC, or @pc ID dhcp for one that gets its address by DHCP
     @cable ID IF ID IF           a cable between two free interfaces: @cable S1 g0/2 S2 g0/2
     @ip ID ADDRESS/LEN [GATEWAY] a PC's address changed          @dhcp ID ID ...   PCs that get their addresses by DHCP

   The practice office: R1 Gi0/0 to S1 Gi0/1, R1 Gi0/1 to S2 Gi0/1. On S1: PC1 192.168.1.10 (Fa0/1), PC2 .11 (Fa0/2),
   PC3 .12 (Fa0/3), PC4 .13 (Fa0/4), all /24 with gateway 192.168.1.1. On S2: PC5 192.168.2.10/24 (Fa0/1), gateway 192.168.2.1.
   The router and switches start with factory settings: hostnames Router and Switch, router interfaces shut down.

   Level 2 added: trunks (802.1Q tags, the native VLAN, the allowed list, DTP's dynamic auto agreeing to a trunk, a native VLAN
   mismatch blocked by spanning tree, show interfaces trunk); subinterfaces on a router port (encapsulation dot1Q, the router on a
   stick); a DHCP server (excluded addresses, pools, bindings, the ping before an offer), ip helper-address, and PCs that ask for an
   address (APIPA until a server answers, ipconfig /renew and /release); ssh -l from one device to another, with its password, the
   other device's prompt, exit back, enable over a vty ("% No password set"), and no log messages over SSH without terminal monitor;
   CDP and LLDP neighbours. Frames really carry their tags: every switch port says what it puts on the wire and what it accepts.

   Level 3 added: packets that routers check against access lists (standard, extended, numbered and named, in or out, access-class on
   the vty lines) and translate with NAT (static, a pool, overload) on their way, with an unreachable sent back for a refused one; port
   security (maximum, violation, sticky) and err-disabled ports; DHCP snooping (trusted ports, option 82, the binding table); a spanning
   tree for each VLAN (root bridge, costs, port roles, blocked ports that really block, a storm when it's off, PortFast, BPDU guard,
   Rapid PVST+); and EtherChannel (LACP, PAgP or on, Port-channels that spanning tree and the MAC table treat as one port).
   Time passes with each command, and between set-up lines: secure ports learn and catch strangers, and BPDU guard catches switches.

   Level 4 added: OSPF in one area (router ospf, router IDs, network statements and ip ospf PID area A, neighbours with a DR and a
   BDR, costs from the reference bandwidth or ip ospf cost, passive interfaces, a default route handed out, and O routes in the table
   beside C and S, which pings and access lists follow); IPv6 (addresses with their link-local ones, ipv6 unicast-routing, static and
   default routes, pings from routers and from PCs set up with @ip6); HSRP (a virtual gateway that the active router answers for, an
   election, preempt, and the state changes logged); a clock that moves 2.357 seconds with each command, NTP from a time server (a PC
   set up with @ntp) and on down the chain; log messages counted, kept in a buffer, sent to syslog servers by severity, and stamped
   with the time; and traceroute. Every Level 4 setting is added to a device's settings only when it is used, so earlier lessons'
   settings look exactly as they did.

   Level 5 added, in the same way: AAA (aaa new-model, method lists, a RADIUS server to ask, test aaa); login block-for and its quiet
   mode; scrypt secrets; ip http server on or off; files, in each device's flash and on a TFTP server (copy with its questions, show
   flash:, dir, delete, verify /md5, boot system, and a restart that starts the image it finds); a copy into running-config that adds
   to it, and configure replace, which replaces it; and DHCP options. Its directions:
     @radius ID KEY               that PC is a RADIUS server on port 1812     @user ID NAME PASSWORD [LEVEL]   a name it knows
     @tftp ID                     that PC is a TFTP server                    @file ID NAME [bad]              an image it has, maybe damaged
     @guess ID ADDRESS NAME N     N wrong passwords, tried over SSH from that device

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
  function type89(pw, n) {                               // scrypt's (9) or PBKDF2's (8) layout, and a stand-in too
    var a = type5(pw).replace(/\$/g, ''), b = type5(pw + n).replace(/\$/g, ''), c = type5(n + pw).replace(/\$/g, '');
    return '$' + n + '$' + (a + b).slice(1, 15) + '$' + (b + c).slice(1, 44);
  }
  var hashed = function (pw, alg) { return alg ? alg + ' ' + type89(pw, alg) : '5 ' + type5(pw); };

  /* ── interfaces ── */
  var TYPES = ['GigabitEthernet', 'FastEthernet', 'Vlan', 'Port-channel'];
  var SHORT = { GigabitEthernet: 'Gi', FastEthernet: 'Fa', Vlan: 'Vlan', 'Port-channel': 'Po' };
  function ifName(type, num) {
    var t = String(type).toLowerCase(), i;
    if (!t) return null;
    for (i = 0; i < TYPES.length; i++) if (TYPES[i].toLowerCase().indexOf(t) === 0) return TYPES[i] + num;
    return null;
  }
  var shortName = function (n) { var m = /^([A-Za-z-]+)(.*)$/.exec(n); return (SHORT[m[1]] || m[1]) + m[2]; };
  var isSvi = function (n) { return /^Vlan/.test(n); };
  var isPo = function (n) { return /^Port-channel/.test(n); };               // an EtherChannel's Port-channel (Level 3)
  var sviNum = function (n) { return +n.slice(4); };
  var isSub = function (n) { return /\./.test(n); };                  // a subinterface: GigabitEthernet0/0.10
  var parentOf = function (n) { return n.split('.')[0]; };
  var subNum = function (n) { return +n.split('.')[1]; };
  /* A list of VLANs as IOS writes one: 1-4094, 10,20,99 */
  function vlanRange(list) {
    var out = [], i = 0, j;
    while (i < list.length) { j = i; while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++; out.push(j > i ? list[i] + '-' + list[j] : String(list[i])); i = j + 1; }
    return out.join(',');
  }
  var ALL_VLANS = (function () { var a = [], v; for (v = 1; v <= 4094; v++) a.push(v); return a; })();

  /* Network cards' addresses are worked out from the device and the interface, so every run gives the same ones. */
  function mac(prefix, id, n) {
    var h = 0, t = id + '/' + n, i;
    for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 65521;
    return prefix + '.' + ('0000' + h.toString(16)).slice(-4);
  }

  /* enc and nat: a subinterface's 802.1Q tag, and whether it is the native (untagged) one. helper: ip helper-address. nocdp: no cdp enable.
     tnative, allowed and noneg: a switch port's trunk settings (native VLAN, the allowed list or null for all, switchport nonegotiate). */
  /* Level 3: acIn and acOut, the access lists an interface checks (ip access-group); nin and nout, its side for NAT (ip nat inside |
     outside); ps, a switch port's port security ({ on, max, viol, sticky, macs: [{ mac, sticky }] }); trust, a port DHCP snooping
     trusts; rtrust, ip dhcp relay information trusted; pf and bg, PortFast and BPDU guard; chan, an EtherChannel ({ g, mode }). */
  function iface(shut) { return { ip: '', mask: '', shut: shut, desc: '', mode: '', vlan: 1, method: 'unset', speed: '', duplex: '', enc: 0, nat: false, helper: [], nocdp: false, tnative: 1, allowed: null, noneg: false,
    acIn: '', acOut: '', nin: false, nout: false, ps: null, trust: false, rtrust: false, pf: false, bg: false, chan: null }; }
  var lineCfg = function () { return { pw: '', login: true, local: false, transport: '', timeout: '', sync: false, acl: '' }; };
  /* Runtime state that isn't settings: err-disabled ports (errdis), port security's learnt addresses, counts and last address (secure,
     psCount, psLast), NAT's translations (xl), each access list's matches (hits), DHCP snooping's bindings (snoopB), and the next ping's
     ICMP identifier (pingId). A reload clears them all. */
  /* Level 4: lg, the log messages counted and kept; orid, OSPF's router ID in use; hsrp and vip, each HSRP group's state and virtual
     address; ntpSync, where the clock's time comes from. Level 5: fails, the sign-ins that failed; quiet, when quiet mode ends. */
  function runtime(d) { d.errdis = {}; d.secure = {}; d.psCount = {}; d.psLast = {}; d.xl = []; d.hits = {}; d.snoopB = []; d.pingId = 0;
    d.lg = { con: 0, mon: 0, buf: 0, trap: 0, hosts: {}, lines: [] }; d.orid = null; d.ospfReset = false; d.hsrp = {}; d.vip = {}; d.ntpSync = null;
    d.fails = []; d.quiet = 0; d.calm = 0; }
  function newDev(id, kind) {
    var d = { id: id, kind: kind, cfg: null, vlans: null, startup: null, arp: {}, talked: {}, macs: {}, leases: {} };
    runtime(d);
    var c = d.cfg = { host: kind === 'router' ? 'Router' : kind === 'switch' ? 'Switch' : id, ifs: {}, order: [], secret: '', enpw: '', con: { pw: '', login: false, local: false, timeout: '', sync: false, acl: '' },
      vty: lineCfg(), vty2: kind === 'switch' ? lineCfg() : null, banner: '', encrypt: false, lookup: true, domain: '', users: {}, sshv2: false, rsa: 0, gateway: '', routes: [],
      cdp: true, lldp: false, pools: {}, excluded: [],
      acls: {}, nat: { pools: {}, rules: [], statics: [] }, stp: { mode: 'pvst', prio: {}, off: [] }, snoop: { on: false, vlans: [], opt82: true }, rtrust: false };
    var add = function (n, shut) { c.ifs[n] = iface(shut); c.order.push(n); d.macs[n] = mac(kind === 'router' ? '0001.4204' : kind === 'switch' ? '000a.f3b1' : '0050.7966', id, n); };
    if (kind === 'router') ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'].forEach(function (n) { add(n, true); });
    else if (kind === 'switch') {
      [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (n) { add('FastEthernet0/' + n, false); });
      add('GigabitEthernet0/1', false); add('GigabitEthernet0/2', false); add('Vlan1', true);
      d.vlans = { 1: 'default' };
    } else add('FastEthernet0', false);
    return d;
  }
  /* Subinterfaces sit just after their port, in number order, however they were made (so that two ways of making them compare equal). */
  function tidy(cf) {
    var order = [], ifs = {};
    cf.order.filter(function (n) { return !isSub(n); }).forEach(function (p) {
      order.push(p);
      cf.order.filter(function (n) { return isSub(n) && parentOf(n) === p; }).sort(function (a, b) { return subNum(a) - subNum(b); }).forEach(function (n) { order.push(n); });
    });
    order.forEach(function (n) { ifs[n] = cf.ifs[n]; });
    cf.order = order; cf.ifs = ifs;
  }
  /* A factory-fresh copy of a device's settings, for a reload with nothing saved. */
  function factory(d) { var f = newDev(d.id, d.kind); return f.cfg; }

  /* ── the network ── */
  /* stack: the SSH connections made from the console, innermost last, each with where it was made from ({ on, mode, ctx, addr, mon }).
     home: the device the console cable is plugged into. */
  function Sim() { this.devs = {}; this.cables = []; this.on = 'R1'; this.mode = 'user'; this.ctx = null; this.err = null; this.pending = null; this.hist = []; this.keys = []; this.setupErr = null; this.stack = []; this.home = 'R1'; this.t = 0; this.ospf = null; }
  Sim.prototype.dev = function (id) { return this.devs[id || this.on]; };
  Sim.prototype.cable = function (a, ai, b, bi) { this.cables.push({ a: a, ai: ai, b: b, bi: bi }); };
  Sim.prototype.unplug = function (a, ai) { this.cables = this.cables.filter(function (k) { return !((k.a === a && k.ai === ai) || (k.b === a && k.bi === ai)); }); };
  /* The far end of a cable, or of a Port-channel (the far switch's Port-channel, through the first member that is bundled) */
  Sim.prototype.peer = function (id, n) {
    if (/^Port-channel/.test(n)) {
      var d = this.devs[id], s = this, m = d ? this.members(d, n).filter(function (x) { return s.bundled(d, x) === 'P'; })[0] : null, p = m ? this.wire(id, m) : null;
      return p ? { d: p.d, n: this.poOf(p.d, p.n) || p.n } : null;
    }
    return this.wire(id, n);
  };
  Sim.prototype.wire = function (id, n) {
    for (var i = 0; i < this.cables.length; i++) {
      var k = this.cables[i];
      if (k.a === id && k.ai === n) return { d: this.devs[k.b], n: k.bi };
      if (k.b === id && k.bi === n) return { d: this.devs[k.a], n: k.ai };
    }
    return null;
  };
  Sim.prototype.addPc = function (id, cidr, gw, sw, port) {
    var d = newDev(id, 'pc');
    this.devs[id] = d; this.address(d, cidr, gw); if (sw) this.cable(id, 'FastEthernet0', sw, port);
  };
  /* A PC's address, typed in (192.168.1.10/24 and a gateway), or `dhcp`: then it has a 169.254 address of its own making until a
     DHCP server answers, as Windows does. */
  Sim.prototype.address = function (d, cidr, gw) {
    var i = d.cfg.ifs.FastEthernet0, m = /^(\S+)\/(\d+)$/.exec(cidr), h = 0, k;
    d.dhcp = cidr === 'dhcp'; d.lease = null; d.released = false;
    if (d.dhcp) { for (k = 0; k < d.id.length; k++) h = (h * 31 + d.id.charCodeAt(k)) % 64007; i.ip = '169.254.' + (h % 254 + 1) + '.' + (Math.floor(h / 254) % 254 + 1); i.mask = '255.255.0.0'; d.cfg.gateway = ''; return; }
    if (!m || ipNum(m[1]) === null) throw new Error('setup: a PC needs ADDRESS/LENGTH or dhcp, not ' + cidr);
    i.ip = m[1]; i.mask = ipStr(maskOf(+m[2])); d.cfg.gateway = gw || '';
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
    if (d.errdis[n]) return ['down', 'down'];                           // err-disabled: port security or BPDU guard shut it
    if (isSub(n)) return this.state(d, parentOf(n));
    if (/^Port-channel/.test(n)) return this.members(d, n).some(function (m) { return s.bundled(d, m) === 'P'; }) ? ['up', 'up'] : ['down', 'down'];                    // a subinterface is as up as the port it's part of
    if (isSvi(n)) {
      var v = sviNum(n);
      if (!d.vlans || !d.vlans[v]) return ['down', 'down'];
      return d.cfg.order.some(function (o) { return !isSvi(o) && s.carries(d, o, v) && s.linked(d, o); }) ? ['up', 'up'] : ['down', 'down'];
    }
    p = this.peer(d.id, n);
    if (!p || p.d.cfg.ifs[p.n].shut || p.d.errdis[p.n]) return ['down', 'down'];
    return ['up', 'up'];
  };
  Sim.prototype.linked = function (d, n) { return this.state(d, n)[1] === 'up'; };

  /* ── switch ports: access or trunk, and what each one carries ── */
  /* A trunk: set as one, or left as it came (dynamic auto, the default) facing a switch whose port is set as a trunk and still
     bargains with DTP. Routers and PCs don't bargain, so a port facing a router has to be set as a trunk. */
  Sim.prototype.trunking = function (d, n) {
    if (d.kind !== 'switch' || isSvi(n)) return false;
    var i = d.cfg.ifs[n], p;
    if (i.mode === 'trunk') return true;
    if (i.mode !== '' || i.noneg) return false;
    p = this.peer(d.id, n);
    return !!p && p.d.kind === 'switch' && p.d.cfg.ifs[p.n].mode === 'trunk' && !p.d.cfg.ifs[p.n].noneg;
  };
  /* A trunk whose two ends disagree on the native VLAN: spanning tree blocks both of those VLANs on it (local first, then the peer's). */
  Sim.prototype.blocked = function (d, n) {
    if (!this.trunking(d, n)) return [];
    var p = this.peer(d.id, n), a, b;
    if (!p || p.d.kind !== 'switch' || !this.trunking(p.d, p.n)) return [];
    a = d.cfg.ifs[n].tnative; b = p.d.cfg.ifs[p.n].tnative;
    return a === b ? [] : [a, b];
  };
  var allows = function (i, v) { return !i.allowed || i.allowed.indexOf(v) >= 0; };
  /* Whether a switch port carries VLAN v: an access port its own VLAN, a trunk the VLANs it allows, as long as the VLAN exists here. */
  Sim.prototype.carries = function (d, n, v) {
    var i = d.cfg.ifs[n];
    if (!d.vlans[v]) return false;
    if (this.trunking(d, n)) return allows(i, v) && this.blocked(d, n).indexOf(v) < 0;
    return i.vlan === v;
  };
  /* A frame for VLAN v leaving switch port n: 0 if it goes untagged, its tag if it's tagged, null if it can't leave by that port. */
  Sim.prototype.egress = function (d, n, v) { if (!this.carries(d, n, v)) return null; return this.trunking(d, n) && v !== d.cfg.ifs[n].tnative ? v : 0; };
  /* A frame arriving at switch port n, untagged (0) or tagged: the VLAN it joins, or null if the port drops it. */
  Sim.prototype.ingress = function (d, n, t) {
    var i = d.cfg.ifs[n], v = this.trunking(d, n) ? (t || i.tnative) : t ? null : i.vlan;
    return v !== null && this.carries(d, n, v) ? v : null;
  };
  /* What a router's or PC's interface puts on the wire: untagged (0), a subinterface's tag, or null for a subinterface with no VLAN yet. */
  Sim.prototype.tagOf = function (d, n) { var i = d.cfg.ifs[n]; if (!isSub(n)) return 0; return i.enc ? (i.nat ? 0 : i.enc) : null; };
  Sim.prototype.accepts = function (d, x, port, t) { var i = d.cfg.ifs[x]; return parentOf(x) === port && !!i.ip && !i.shut && this.tagOf(d, x) === t; };
  Sim.prototype.acc6 = function (d, x, port, t) { var i = d.cfg.ifs[x]; return parentOf(x) === port && !i.shut && this.tagOf(d, x) === t && (d.kind === 'pc' ? !!d.v6 : this.v6On(d, x)); };

  /* Where a frame from interface n of device d gets to without a router. ends: the interfaces with addresses that it reaches,
     { d, n }. visits: each switch and VLAN it passes through, with the port it came in by, which is what a switch learns from. */
  /* From Level 3: a port that spanning tree blocks for the VLAN neither sends nor takes frames, a channel's members send as one
     Port-channel, a secure port in restrict or protect mode drops a stranger's frames, and a frame that comes round to a switch it has
     already been through is in a loop: a storm. */
  /* v6, from Level 4: the interfaces reached are those that speak IPv6, whatever their IPv4 address */
  Sim.prototype.flood = function (d, n, v6) {
    var s = this, ends = [], visits = [], seen = {}, tree = {}, storm = false, mac = d.macs[n] || d.macs[parentOf(n)];
    var reach = function (dev, port, t) {
      if (dev.kind === 'switch') {
        port = s.poOf(dev, port) || port;
        var v = s.ingress(dev, port, t);
        if (v !== null && !s.stpBlocks(dev, port, v, tree) && s.psLets(dev, port, mac)) inSwitch(dev, v, port);
        return;
      }
      dev.cfg.order.forEach(function (x) { if (v6 ? s.acc6(dev, x, port, t) : s.accepts(dev, x, port, t)) ends.push({ d: dev, n: x }); });
    };
    var inSwitch = function (sw, v, from) {
      if (seen[sw.id + '/' + v]) { storm = true; return; } seen[sw.id + '/' + v] = 1;
      visits.push({ sw: sw, port: from, v: v });
      if (!v6 && sw.cfg.ifs['Vlan' + v] && s.linked(sw, 'Vlan' + v)) ends.push({ d: sw, n: 'Vlan' + v });
      sw.cfg.order.forEach(function (o) {
        if (isSvi(o) || o === from || s.inChannel(sw, o) || !s.linked(sw, o) || s.stpBlocks(sw, o, v, tree)) return;
        var t = s.egress(sw, o, v), p;
        if (t === null) return;
        p = s.peer(sw.id, o); reach(p.d, p.n, t);
      });
    };
    if (isSvi(n)) inSwitch(d, sviNum(n), null);
    else {
      var port = parentOf(n), t = this.tagOf(d, n);
      if (t !== null && this.linked(d, port)) { var p = this.peer(d.id, port); reach(p.d, p.n, t); }
    }
    return { ends: ends.filter(function (e) { return !(e.d === d && e.n === n); }), visits: visits, storm: storm };
  };
  /* Everything that can be reached without a router from interface n of device d: a list of { d, n } that have addresses. */
  Sim.prototype.segment = function (d, n) { return this.flood(d, n).ends; };

  /* Where device d sends a packet for dst: { n (the interface it leaves by), hop (the next address) }, or { self }, or null. */
  Sim.prototype.route = function (d, dst) {
    var s = this, best = null, c = d.cfg;
    c.order.forEach(function (n) { var i = c.ifs[n]; if (i.ip === dst && !i.shut) best = { self: true, n: n }; });
    if (!best && d.kind === 'router' && keys(d.hsrp).length) c.order.forEach(function (n) { if (!best && s.vipOf(d, n, dst)) best = { self: true, n: n }; });   // HSRP's virtual address, on the active router
    if (best) return best;
    var up = c.order.filter(function (n) { var i = c.ifs[n]; return i.ip && s.linked(d, n); });
    up.forEach(function (n) { var i = c.ifs[n], len = maskLen(i.mask); if (inNet(dst, i.ip, len) && (!best || len > best.len)) best = { n: n, hop: dst, len: len }; });
    var via = function (hop, len) { up.forEach(function (n) { var i = c.ifs[n]; if (inNet(hop, i.ip, maskLen(i.mask)) && (!best || len > best.len)) best = { n: n, hop: hop, len: len }; }); };
    if (d.kind === 'router') c.routes.forEach(function (r) { var len = maskLen(r.mask); if (inNet(dst, r.net, len)) via(r.hop, len); });
    else if (!best && c.gateway) via(c.gateway, 0);
    /* Level 4: routes from OSPF, after the static ones, which win a tie (their administrative distance is 1, OSPF's 110) */
    if (d.kind === 'router' && this.ospf) this.ospfRoutes(d).forEach(function (r) { if (inNet(dst, r.net, r.len) && (!best || r.len > best.len) && s.linked(d, r.hops[0].n)) best = { n: r.hops[0].n, hop: r.hops[0].hop, len: r.len }; });
    return best;
  };
  /* One leg of a journey: from device d to address dst. Returns { ok, lost, at (the device that has dst), n, dst }.
     pk, from Level 3, is the packet itself (see the access lists below): each router it passes checks the list on the interface it
     comes in by, swaps a public address back (NAT), and, if it didn't make the packet itself, swaps a private source for a public one
     and checks the list on the interface it leaves by. A list that refuses it ends the journey ({ why: 'acl', by, n: where it came
     in }), and so does a NAT pool that has run out, or a storm. */
  /* ttl, from Level 4 (traceroute): the packet goes no further than that many routers, and the last says so ({ why: 'ttl', by, n }).
     A router with no route on says where it got stuck (stuck, and inIf, where the packet came in). */
  Sim.prototype.travel = function (d, dst, pk, ttl) {
    var lost = 0, cur = d, hops = 0, r, nb, i, inIf = null, fl, seen = 0, vg;
    if (pk) pk.dst = dst;
    while (hops++ < 8) {
      r = this.route(cur, dst);
      if (!r) return { ok: false, lost: lost, why: hops === 1 ? 'noroute' : 'lost', stuck: cur, inIf: inIf };
      if (r.self) return { ok: true, lost: lost, at: cur, n: r.n, dst: dst };
      if (pk && inIf && cur.kind === 'router') {
        if (!this.natOut(cur, inIf, r.n, pk)) return { ok: false, lost: lost, why: 'nat' };
        if (this.denies(cur, r.n, 'out', pk, (pk.n || 1) - lost)) return { ok: false, lost: lost, why: 'acl', by: cur, n: inIf };
      }
      fl = this.flood(cur, r.n); nb = null;
      if (fl.storm) return { ok: false, lost: lost, why: 'storm' };
      for (i = 0; i < fl.ends.length; i++) if (fl.ends[i].d.cfg.ifs[fl.ends[i].n].ip === r.hop) nb = fl.ends[i];
      if (!nb && pk) nb = this.alias(fl.ends, r.hop);
      vg = null;
      if (!nb && (nb = this.vipEnd(fl.ends, r.hop))) vg = this.vipOf(nb.d, nb.n, r.hop);     // HSRP: the active router answers for the virtual address
      if (!nb) return { ok: false, lost: lost, why: 'lost' };
      cur.talked[r.n] = true;
      if (cur.kind !== 'pc' && !cur.arp[r.hop]) lost++;
      cur.arp[r.hop] = { mac: vg ? vmac(vg) : nb.d.macs[nb.n], n: r.n }; nb.d.arp[cur.cfg.ifs[r.n].ip] = { mac: cur.macs[r.n], n: nb.n };
      if (pk && nb.d.kind === 'router') {
        if (this.denies(nb.d, nb.n, 'in', pk, (pk.n || 1) - lost)) return { ok: false, lost: lost, why: 'acl', by: nb.d, n: nb.n };
        dst = this.natIn(nb.d, nb.n, pk);
      }
      if (r.hop === dst) return { ok: true, lost: lost, at: nb.d, n: nb.n, dst: dst };
      if (nb.d.kind !== 'router') return { ok: false, lost: lost, why: 'lost' };
      if (ttl && ++seen >= ttl) return { ok: false, lost: lost, why: 'ttl', by: nb.d, n: nb.n };
      cur = nb.d; inIf = nb.n;
    }
    return { ok: false, lost: lost, why: 'lost' };
  };
  /* A ping from d to dst: how many of `count` come back. A router whose access list refuses the echo sends back an ICMP unreachable
     (`unreach`, its address), as IOS does unless told not to; the router a ping comes from gets one every other packet, since IOS
     sends no more than one each half second. Windows asks with ICMP identifier 1; a router counts up. */
  Sim.prototype.ping = function (d, dst, count) {
    var first = this.route(d, dst);
    if (!first) return { got: 0, lost: count, noroute: true };
    var src = first.self ? dst : d.cfg.ifs[first.n].ip, pk = { p: 'icmp', t: 'echo', src: src, id: d.kind === 'pc' ? 1 : ++d.pingId, n: count }, there = this.travel(d, dst, pk);
    if (!there.ok) {
      if (there.why === 'acl' && this.travel(there.by, pk.src, { p: 'icmp', t: 'unreachable', src: there.by.cfg.ifs[there.n].ip, n: count }).ok) return { got: 0, lost: count, unreach: there.by.cfg.ifs[there.n].ip };
      return { got: 0, lost: count };
    }
    if (there.at === d) return { got: count, lost: 0 };
    var back = this.travel(there.at, pk.src, { p: 'icmp', t: 'echo-reply', src: there.dst, id: pk.id, n: count - there.lost });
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
    var w = this.ws[this.i].w, at = this.at(), m = /^([A-Za-z-]+)(\d+(?:\/\d+)?(?:\.\d+)?)$/.exec(w), n = null;
    if (m) { n = ifName(m[1], m[2]); this.i++; }
    else if (/^[A-Za-z-]+$/.test(w)) {
      var t = ifName(w, ''); if (!t) throw { caret: at };
      this.i++; if (!this.more()) throw INCOMPLETE;
      var num = this.ws[this.i].w; if (!/^\d+(?:\/\d+)?(?:\.\d+)?$/.test(num)) throw { caret: this.at() };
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
    'motd-banner': 'Enable the display of the MOTD banner', 'access-class': 'Filter connections based on an IP access list',
    '-c': 'Select encryption algorithm', '-l': 'Log in using this user name', '-m': 'Select HMAC algorithm', '-o': 'Specify options', '-p': 'Connect to this port',
    '-v': 'Specify SSH Protocol Version', '-vrf': 'Specify vrf name', WORD: 'IP address or hostname of a remote system',
    'default-router': 'Default routers', 'dns-server': 'DNS servers', network: 'Network number and mask', lease: 'Address lease time',
    'excluded-address': 'Prevent DHCP from assigning certain addresses', pool: 'Configure DHCP address pools', 'helper-address': 'Specify a destination address for UDP broadcasts',
    dot1Q: 'IEEE 802.1Q Virtual LAN', binding: 'DHCP address bindings',
    permit: 'Specify packets to forward', deny: 'Specify packets to reject', remark: 'Access list entry comment', default: 'Set a command to its defaults',
    etherchannel: 'EtherChannel information', standard: 'Standard Access List', extended: 'Extended Access List',
    'rapid-pvst': 'Per-Vlan rapid spanning tree mode', pvst: 'Per-Vlan spanning tree mode', mst: 'Multiple spanning tree mode',
    translations: 'Translation entries', statistics: 'Translation statistics', protect: 'Security violation protect mode', restrict: 'Security violation restrict mode',
    sticky: 'Configure dynamic secure addresses as sticky', icmp: 'Internet Control Message Protocol', udp: 'User Datagram Protocol', any: 'Any source host',
    /* Level 4 */
    'router-id': 'router-id for this OSPF process', 'passive-interface': 'Suppress routing updates on an interface', 'default-information': 'Control distribution of default information',
    'auto-cost': 'Calculate OSPF interface cost according to bandwidth', area: 'OSPF area parameters', 'log-adjacency-changes': 'Log changes in adjacency state',
    'maximum-paths': 'Forward packets over multiple paths', redistribute: 'Redistribute information from another routing protocol', standby: 'HSRP interface configuration commands',
    'unicast-routing': 'Enable unicast routing', buffered: 'Set buffered logging parameters', trap: 'Set syslog server logging level', preempt: 'Overthrow lower priority Active routers',
    /* Level 5 */
    archive: 'Archive the configuration', radius: 'RADIUS server configuration command', test: 'Test subsystems, memory, and interfaces', verify: 'Verify a file',
    'new-model': 'Enable NEW access control commands and functions.(Disables OLD commands).', authentication: 'Authentication configurations parameters.', authorization: 'Authorization configurations parameters.',
    'block-for': 'Set quiet-mode active time period', 'on-failure': 'Set options for failed login attempt', 'on-success': 'Set options for successful login attempt', 'quiet-mode': 'Set quiet-mode options',
    system: 'System image file', key: 'Per-server encryption key', address: 'Specify the radius server address', 'flash:': 'display information about flash: file system', '/md5': 'Compute an md5 signature for a file',
    associations: 'NTP associations', 'eui-64': 'Use eui-64 interface identifier', 'link-local': 'Use link-local address', originate: 'Distribute a default route'
  };
  var ROUTERD = { network: 'Enable routing on an IP network', priority: 'OSPF topology priority', default: 'Set a command to its defaults', neighbor: 'Specify a neighbor router' };
  var LIST = {
    user: ['connect', 'disable', 'disconnect', 'enable', 'exit', 'logout', 'ping', 'resume', 'show', 'ssh', 'telnet', 'terminal', 'traceroute'],
    priv: ['clear', 'clock', 'configure', 'connect', 'copy', 'debug', 'delete', 'dir', 'disable', 'disconnect', 'enable', 'erase', 'exit', 'logout', 'more', 'no', 'ping', 'reload', 'resume', 'setup', 'show', 'ssh', 'telnet', 'terminal', 'test', 'traceroute', 'undebug', 'verify', 'vlan', 'write'],
    router: ['aaa', 'access-list', 'archive', 'banner', 'boot', 'cdp', 'class-map', 'clock', 'config-register', 'crypto', 'do', 'enable', 'end', 'exit', 'hostname', 'interface', 'ip', 'ipv6', 'key', 'license', 'line', 'lldp', 'logging', 'login', 'no', 'ntp', 'policy-map', 'privilege', 'radius', 'router', 'security', 'service', 'snmp-server', 'spanning-tree', 'username'],
    switch: ['aaa', 'access-list', 'archive', 'banner', 'boot', 'cdp', 'class-map', 'clock', 'crypto', 'do', 'enable', 'end', 'exit', 'hostname', 'interface', 'ip', 'ipv6', 'line', 'lldp', 'logging', 'login', 'mac', 'mls', 'monitor', 'no', 'ntp', 'port-channel', 'privilege', 'radius', 'service', 'snmp-server', 'spanning-tree', 'username', 'vlan', 'vtp'],
    ifRouter: ['arp', 'bandwidth', 'cdp', 'channel-group', 'crypto', 'delay', 'description', 'do', 'duplex', 'encapsulation', 'end', 'exit', 'ip', 'ipv6', 'lldp', 'mac-address', 'mtu', 'no', 'shutdown', 'speed', 'standby'],
    ifSwitch: ['arp', 'bandwidth', 'cdp', 'channel-group', 'delay', 'description', 'do', 'duplex', 'end', 'exit', 'ip', 'ipv6', 'lldp', 'mac-address', 'mdix', 'mls', 'mtu', 'no', 'shutdown', 'spanning-tree', 'speed', 'storm-control', 'switchport'],
    subif: ['arp', 'bandwidth', 'cdp', 'delay', 'description', 'do', 'encapsulation', 'end', 'exit', 'ip', 'ipv6', 'mtu', 'no', 'shutdown', 'standby'],
    dhcp: ['bootfile', 'client-identifier', 'client-name', 'default-router', 'dns-server', 'do', 'domain-name', 'end', 'exit', 'hardware-address', 'host', 'import', 'lease', 'netbios-name-server', 'netbios-node-type', 'network', 'next-server', 'no', 'option', 'origin', 'relay'],
    ifSvi: ['arp', 'bandwidth', 'delay', 'description', 'do', 'end', 'exit', 'ip', 'ipv6', 'mtu', 'no', 'shutdown', 'standby'],
    line: ['access-class', 'do', 'end', 'exec-timeout', 'exit', 'history', 'logging', 'login', 'motd-banner', 'no', 'password', 'privilege', 'transport'],
    vlan: ['do', 'end', 'exit', 'name', 'no'],
    acl: ['default', 'deny', 'do', 'end', 'exit', 'no', 'permit', 'remark'],
    /* Level 5: inside radius server */
    radius: ['address', 'automate-tester', 'backoff', 'do', 'end', 'exit', 'key', 'no', 'non-standard', 'pac', 'retransmit', 'timeout'],
    /* Level 4: inside router ospf */
    ospf: ['address-family', 'area', 'auto-cost', 'bfd', 'capability', 'default', 'default-information', 'default-metric', 'discard-route', 'distance', 'distribute-list', 'do', 'end', 'exit', 'ignore',
      'log-adjacency-changes', 'max-lsa', 'max-metric', 'maximum-paths', 'neighbor', 'network', 'no', 'nsf', 'passive-interface', 'prefix-suppression', 'priority', 'redistribute', 'router-id', 'shutdown', 'summary-address', 'timers']
  };
  var SHOW_USER = ['arp', 'cdp', 'clock', 'crypto', 'dhcp', 'history', 'hosts', 'interfaces', 'ip', 'ipv6', 'lldp', 'logging', 'ntp', 'privilege', 'protocols', 'sessions', 'ssh', 'standby', 'tcp', 'terminal', 'users', 'version'];
  var SHOW_PRIV = ['aaa', 'access-lists', 'arp', 'cdp', 'clock', 'controllers', 'crypto', 'debugging', 'dhcp', 'file', 'flash:', 'history', 'hosts', 'interfaces', 'ip', 'ipv6', 'lldp', 'logging', 'login', 'ntp', 'privilege', 'processes', 'protocols', 'running-config', 'sessions', 'snmp', 'ssh', 'standby', 'startup-config', 'tcp', 'terminal', 'users', 'version'];
  var SHOW_SWITCH = ['etherchannel', 'mac', 'mac-address-table', 'port-security', 'spanning-tree', 'vlan', 'vtp'];
  var MISSING = '% Loop’s practice devices don’t have that command. The lessons only need the ones they teach.';
  /* Level 4: words that mean something else after show */
  var SHOWD = { ntp: 'Network time protocol', standby: 'standby information', logging: 'Show the contents of logging buffers', ipv6: 'IPv6 information' };

  /* ── the settings, written out as show running-config does ── */
  Sim.prototype.config = function (d, c) {
    c = c || d.cfg;
    var L = ['!'], sw = d.kind === 'switch', pw = function (p) { return c.encrypt ? '7 ' + type7(p) : p; }, lc = c.log || {};
    if (c.stamps) L.push('service timestamps log ' + c.stamps);
    L.push(c.encrypt ? 'service password-encryption' : 'no service password-encryption', '!', 'hostname ' + c.host, '!');
    if (c.boot) { L.push('boot-start-marker'); c.boot.forEach(function (n) { L.push('boot system flash:' + n); }); L.push('boot-end-marker', '!'); }
    if (lc.buf || lc.con) { if (lc.buf) L.push('logging buffered' + (lc.bufSize ? ' ' + lc.bufSize : '') + (lc.bufLvl ? ' ' + lc.bufLvl : '')); if (lc.con) L.push('logging console ' + lc.con); if (!c.secret && !c.enpw) L.push('!'); }
    if (c.secret || c.enpw) { if (c.secret) L.push('enable secret ' + hashed(c.secret, c.secAlg)); if (c.enpw) L.push('enable password ' + pw(c.enpw)); L.push('!'); }
    if (c.aaa) {
      L.push('aaa new-model', '!');
      keys(c.aaa.login || {}).forEach(function (n) { L.push('aaa authentication login ' + n + ' ' + c.aaa.login[n].join(' ')); });
      if (c.aaa.exec) L.push('aaa authorization exec default ' + c.aaa.exec.join(' '));
      if (c.aaa.login || c.aaa.exec) L.push('!');
      L.push('aaa session-id common', '!');
    }
    if (c.excluded.length) { c.excluded.forEach(function (x) { L.push('ip dhcp excluded-address ' + x[0] + (x[1] !== x[0] ? ' ' + x[1] : '')); }); L.push('!'); }
    if (c.rtrust) L.push('ip dhcp relay information trust-all', '!');
    keys(c.pools).forEach(function (name) {
      var p = c.pools[name];
      L.push('ip dhcp pool ' + name);
      if (p.net) L.push(' network ' + p.net + ' ' + p.mask);
      if (p.routers.length) L.push(' default-router ' + p.routers.join(' '));
      if (p.dns.length) L.push(' dns-server ' + p.dns.join(' '));
      if (p.domain) L.push(' domain-name ' + p.domain);
      if (p.opts) keys(p.opts).forEach(function (o) { L.push(' option ' + o + ' ' + p.opts[o]); });
      if (p.lease) L.push(' lease ' + p.lease);
      L.push('!');
    });
    if (c.v6uni) L.push('ipv6 unicast-routing', '!');
    var us = keys(c.users).sort();
    if (us.length) { us.forEach(function (u) { var x = c.users[u]; L.push('username ' + u + (x.priv ? ' privilege ' + x.priv : '') + (x.secret ? ' secret ' + hashed(x.secret, x.alg) : ' password ' + pw(x.pw))); }); L.push('!'); }
    if (!c.lookup || c.domain) { if (!c.lookup) L.push('no ip domain-lookup'); if (c.domain) L.push('ip domain-name ' + c.domain); L.push('!'); }
    var bl = c.block;
    if (bl) {
      if (bl.secs) L.push('login block-for ' + bl.secs + ' attempts ' + bl.n + ' within ' + bl.win);
      if (bl.delay) L.push('login delay ' + bl.delay);
      if (bl.acl) L.push('login quiet-mode access-class ' + bl.acl);
      if (bl.fail) L.push('login on-failure log'); if (bl.ok) L.push('login on-success log');
      L.push('!');
    }
    if (c.sshv2) L.push('ip ssh version 2', '!');
    var sn = c.snoop;
    if (sn.vlans.length || !sn.opt82 || sn.on) { if (sn.vlans.length) L.push('ip dhcp snooping vlan ' + vlanRange(sn.vlans)); if (!sn.opt82) L.push('no ip dhcp snooping information option'); if (sn.on) L.push('ip dhcp snooping'); L.push('!'); }
    var st = c.stp, pr = {};
    if (st.mode !== 'pvst' || st.pfDef || st.bgDef || st.off.length || keys(st.prio).length) {
      if (st.mode !== 'pvst') L.push('spanning-tree mode ' + st.mode);
      if (st.pfDef) L.push('spanning-tree portfast default');
      if (st.bgDef) L.push('spanning-tree portfast bpduguard default');
      if (st.off.length) L.push('no spanning-tree vlan ' + vlanRange(st.off));
      keys(st.prio).forEach(function (v) { (pr[st.prio[v]] = pr[st.prio[v]] || []).push(+v); });
      keys(pr).sort(function (a, b) { return pr[a][0] - pr[b][0]; }).forEach(function (p) { L.push('spanning-tree vlan ' + vlanRange(pr[p].sort(function (a, b) { return a - b; })) + ' priority ' + p); });
      L.push('!');
    }
    c.order.forEach(function (n) {
      var i = c.ifs[n];
      L.push('interface ' + n);
      if (i.desc) L.push(' description ' + i.desc);
      if (isSub(n) && i.enc) L.push(' encapsulation dot1Q ' + i.enc + (i.nat ? ' native' : ''));
      if (sw && !isSvi(n)) {
        if (i.vlan !== 1) L.push(' switchport access vlan ' + i.vlan);
        if (i.tnative !== 1) L.push(' switchport trunk native vlan ' + i.tnative);
        if (i.allowed) L.push(' switchport trunk allowed vlan ' + (i.allowed.length ? vlanRange(i.allowed) : 'none'));
        if (i.mode) L.push(' switchport mode ' + i.mode);
        if (i.noneg) L.push(' switchport nonegotiate');
        var ps = i.ps;
        if (ps) {
          if (ps.max !== 1) L.push(' switchport port-security maximum ' + ps.max);
          if (ps.on) L.push(' switchport port-security');
          if (ps.viol !== 'shutdown') L.push(' switchport port-security violation ' + ps.viol);
          ps.macs.forEach(function (m) { if (!m.sticky) L.push(' switchport port-security mac-address ' + m.mac); });
          if (ps.sticky) L.push(' switchport port-security mac-address sticky');
          ps.macs.forEach(function (m) { if (m.sticky) L.push(' switchport port-security mac-address sticky ' + m.mac); });
        }
        if (i.chan) L.push(' channel-group ' + i.chan.g + ' mode ' + i.chan.mode);
      }
      if (!sw || isSvi(n)) { if (i.ip || !isSub(n)) L.push(i.ip ? ' ip address ' + i.ip + ' ' + i.mask : ' no ip address'); }
      if (i.acIn) L.push(' ip access-group ' + i.acIn + ' in');
      if (i.acOut) L.push(' ip access-group ' + i.acOut + ' out');
      i.helper.forEach(function (h) { L.push(' ip helper-address ' + h); });
      if (i.rtrust) L.push(' ip dhcp relay information trusted');
      if (i.nin || i.nout) L.push(' ip nat ' + (i.nin ? 'inside' : 'outside'), ' ip virtual-reassembly in');
      if (i.ocost) L.push(' ip ospf cost ' + i.ocost);
      if (i.oarea) L.push(' ip ospf ' + i.oarea.pid + ' area ' + i.oarea.area);
      if (i.hsrp) keys(i.hsrp).forEach(function (g) { var h = i.hsrp[g]; if (h.ip) L.push(' standby ' + g + ' ip ' + h.ip); if (h.prio && h.prio !== 100) L.push(' standby ' + g + ' priority ' + h.prio); if (h.pre) L.push(' standby ' + g + ' preempt'); });
      if (i.duplex) L.push(' duplex ' + i.duplex);
      if (i.speed) L.push(' speed ' + i.speed);
      if (i.v6ll) L.push(' ipv6 address ' + i.v6ll + ' link-local');
      (i.v6 || []).forEach(function (x) { L.push(' ipv6 address ' + x.a + '/' + x.len + (x.eui ? ' eui-64' : '')); });
      if (i.v6on) L.push(' ipv6 enable');
      if (i.shut) L.push(' shutdown');
      if (i.pf) L.push(' spanning-tree portfast');
      if (i.bg) L.push(' spanning-tree bpduguard enable');
      if (i.trust) L.push(' ip dhcp snooping trust');
      if (i.nocdp) L.push(' no cdp enable');
      L.push('!');
    });
    if (sw && c.gateway) L.push('ip default-gateway ' + c.gateway, '!');
    keys(c.ospf || {}).forEach(function (p) {
      var o = c.ospf[p];
      L.push('router ospf ' + p);
      if (o.rid) L.push(' router-id ' + o.rid);
      if (o.ref && o.ref !== 100) L.push(' auto-cost reference-bandwidth ' + o.ref);
      if (o.pdef) { L.push(' passive-interface default'); o.nopass.forEach(function (n) { L.push(' no passive-interface ' + n); }); }
      else o.passive.forEach(function (n) { L.push(' passive-interface ' + n); });
      o.nets.forEach(function (x) { L.push(' network ' + x.a + ' ' + x.w + ' area ' + x.area); });
      if (o.dio) L.push(' default-information originate' + (o.dio === 'always' ? ' always' : ''));
      L.push('!');
    });
    if (c.http !== undefined || c.https !== undefined) { if (c.http !== undefined) L.push((c.http ? '' : 'no ') + 'ip http server'); if (c.https !== undefined) L.push((c.https ? '' : 'no ') + 'ip http secure-server'); L.push('!'); }
    var nat = c.nat;
    if (nat.rules.length || nat.statics.length || keys(nat.pools).length) {
      keys(nat.pools).forEach(function (k) { var p = nat.pools[k]; L.push('ip nat pool ' + k + ' ' + p.start + ' ' + p.end + ' netmask ' + p.mask); });
      nat.rules.forEach(function (r) { L.push('ip nat inside source list ' + r.acl + ' ' + (r.iface ? 'interface ' + r.iface : 'pool ' + r.pool) + (r.overload ? ' overload' : '')); });
      nat.statics.forEach(function (x) { L.push('ip nat inside source static ' + x.l + ' ' + x.g); });
      if (sw || !c.routes.length) L.push('!');
    }
    if (!sw && c.routes.length) { c.routes.forEach(function (r) { L.push('ip route ' + r.net + ' ' + r.mask + ' ' + r.hop); }); L.push('!'); }
    if (lc.trap || (lc.hosts && lc.hosts.length)) { if (lc.trap) L.push('logging trap ' + lc.trap); (lc.hosts || []).forEach(function (h) { L.push('logging host ' + h); }); L.push('!'); }
    if (c.v6routes && c.v6routes.length) { c.v6routes.forEach(function (r) { L.push('ipv6 route ' + r.pre + '/' + r.len + ' ' + r.hop); }); L.push('!'); }
    this.aclConfig(c, L);
    if (!c.cdp) L.push('no cdp run', '!');
    if (c.lldp) L.push('lldp run', '!');
    keys(c.radius || {}).forEach(function (n) { var r = c.radius[n]; L.push('radius server ' + n); if (r.ip) L.push(' address ipv4 ' + r.ip + ' auth-port ' + r.auth + ' acct-port ' + r.acct); if (r.key) L.push(' key ' + pw(r.key)); L.push('!'); });
    if (c.banner) L.push('banner motd ^C' + c.banner + '^C', '!');
    var line = function (head, x, def) {
      L.push(head);
      if (x.acl) L.push(' access-class ' + x.acl + ' in');
      if (x.timeout) L.push(' exec-timeout ' + x.timeout);
      if (x.pw) L.push(' password ' + pw(x.pw));
      if (x.sync) L.push(' logging synchronous');
      if (x.list) L.push(' login authentication ' + x.list); else if (x.local) L.push(' login local'); else if (x.login) L.push(' login');
      if (x.transport) L.push(' transport input ' + x.transport);
      return def;
    };
    line('line con 0', c.con); L.push('!');
    if (!sw) L.push('line aux 0', '!');
    line('line vty 0 4', c.vty); if (sw) line('line vty 5 15', c.vty2);
    L.push('!');
    if (c.ntp && c.ntp.length) { c.ntp.forEach(function (a) { L.push('ntp server ' + a); }); L.push('!'); }
    L.push('end');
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
      out.push(n + ' is ' + st[0] + ', line protocol is ' + st[1] + (sw ? (st[1] === 'up' ? ' (connected)' : i.shut ? ' (disabled)' : d.errdis[n] ? ' (err-disabled)' : ' (notconnect)') : ''));
      out.push('  Hardware is ' + (isSvi(n) ? 'EtherSVI' : /^Gi/.test(n) ? 'Gigabit Ethernet' : 'Fast Ethernet') + ', address is ' + d.macs[n] + ' (bia ' + d.macs[n] + ')');
      if (i.desc) out.push('  Description: ' + i.desc);
      if (i.ip) out.push('  Internet address is ' + i.ip + '/' + maskLen(i.mask));
      out.push('  MTU 1500 bytes, BW ' + (/^Gi/.test(n) ? '1000000' : '100000') + ' Kbit/sec, DLY 10 usec,', '     reliability 255/255, txload 1/255, rxload 1/255', isSub(n) ? '  Encapsulation 802.1Q Virtual LAN, Vlan ID  ' + i.enc + '.' : '  Encapsulation ARPA, loopback not set');
      if (!isSvi(n) && !isSub(n)) out.push('  ' + (st[1] === 'up' ? 'Full-duplex, ' + (/^Gi/.test(n) ? '1000Mb/s' : '100Mb/s') : 'Auto-duplex, Auto-speed') + ', media type is RJ45');
    });
    return out.join('\n');
  };
  Sim.prototype.vlanBrief = function (d) {
    var s = this, rows = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
    keys(d.vlans).map(Number).sort(function (a, b) { return a - b; }).forEach(function (v) {
      var ports = d.cfg.order.filter(function (n) { var i = d.cfg.ifs[n]; return !isSvi(n) && !s.inChannel(d, n) && !s.trunking(d, n) && i.vlan === v; }).sort(function (a, b) { return (isPo(a) ? 1 : 0) - (isPo(b) ? 1 : 0); }).map(shortName), lines = [], cur = '';
      ports.forEach(function (p) { var add = (cur ? ', ' : '') + p; if ((cur + add).length > 31) { lines.push(cur); cur = p; } else cur += add; });
      if (cur || !lines.length) lines.push(cur);
      rows.push(pad(v, 4) + ' ' + pad(d.vlans[v], 32) + ' ' + pad('active', 9) + ' ' + lines[0]);
      lines.slice(1).forEach(function (l) { rows.push(spaces(48) + l); });
    });
    ['1002 fddi-default', '1003 token-ring-default', '1004 fddinet-default', '1005 trnet-default'].forEach(function (x) { rows.push(pad(x.slice(0, 4), 4) + ' ' + pad(x.slice(5), 32) + ' act/unsup '); });
    return rows.join('\n').replace(/ +$/gm, function (sp) { return sp; });
  };
  /* What a switch has learnt: every PC that can be heard in each VLAN (PCs are always saying something), and every router or other
     switch that has sent something, on the port its frames come in by. */
  Sim.prototype.macTable = function (d) {
    var s = this, rows = ['          Mac Address Table', '-------------------------------------------', '', 'Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----', ''], all = [], have = {};
    keys(s.devs).forEach(function (id) {
      var x = s.devs[id];
      if (x === d) return;
      x.cfg.order.forEach(function (n) {
        var hs = x.kind === 'router' ? keys(x.hsrp).filter(function (k) { return x.hsrp[k] === 'Active' && k.split(' ')[0] === n; }) : [];
        if ((x.kind === 'pc' ? n !== 'FastEthernet0' : !x.talked[n]) && !hs.length) return;
        var vs = s.flood(x, n).visits;
        if (x.kind === 'pc' || x.talked[n]) vs.forEach(function (vi) { var k = vi.v + ' ' + x.macs[n]; if (vi.sw === d && vi.port && !have[k]) { have[k] = 1; all.push([vi.v, x.macs[n], vi.port]); } });
        hs.forEach(function (h) { var vm = vmac(h.split(' ')[1]); vs.forEach(function (vi) { var k = vi.v + ' ' + vm; if (vi.sw === d && vi.port && !have[k]) { have[k] = 1; all.push([vi.v, vm, vi.port]); } }); });   // HSRP's hellos come from the virtual MAC
      });
    });
    all.sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1); }).forEach(function (r) { rows.push(lpad(r[0], 4) + '    ' + r[1] + '    ' + (s.secureMacs(d, r[2]).indexOf(r[1]) >= 0 ? 'STATIC ' : 'DYNAMIC') + '     ' + shortName(r[2])); });   // port security's addresses are static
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
  /* only, from Level 4: show ip route ospf (or static, connected), the same table with only those routes */
  Sim.prototype.routeTable = function (d, only) {
    var s = this, c = d.cfg, rs = [], gw = 'Gateway of last resort is not set', have = {};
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
    /* OSPF's routes, where nothing better (connected or static) already has the network; equal costs each get a line */
    rs.forEach(function (r) { have[r.net + '/' + r.len] = 1; });
    if (d.kind === 'router') this.ospfRoutes(d).forEach(function (r) {
      if (have[r.net + '/' + r.len]) return;
      var t = function (h) { return '[110/' + r.cost + '] via ' + h.hop + ', ' + ageOf(d.id, r.net) + ', ' + h.n; };
      if (r.len === 0) gw = 'Gateway of last resort is ' + r.hops[0].hop + ' to network 0.0.0.0';
      rs.push({ code: r.code, net: r.net, len: r.len, text: t(r.hops[0]), more: r.hops.slice(1).map(t) });
    });
    if (only) { var keep = { ospf: /^O/, static: /^S/, connected: /^[CL]$/ }[only]; rs.forEach(function (r) { r.hide = !keep.test(r.code); }); }
    var head = ['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP', '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area',
      '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2', '       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP',
      '       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area', '       * - candidate default, U - per-user static route, o - ODR',
      '       P - periodic downloaded static route', '', gw, ''], out = [];
    var groups = {};
    rs.forEach(function (r) { var k = r.len === 0 ? '0.0.0.0/0' : ipStr(netOf(r.net, classLen(r.net))); (groups[k] = groups[k] || []).push(r); });
    keys(groups).sort(function (a, b) { return ipNum(a.split('/')[0]) - ipNum(b.split('/')[0]); }).forEach(function (k) {
      var g = groups[k].sort(function (a, b) { return ipNum(a.net) - ipNum(b.net) || a.len - b.len; });
      var line = function (r, w) { if (r.hide) return; var head = pad(r.code, w) + r.net + '/' + r.len + ' '; out.push(head + r.text); (r.more || []).forEach(function (m) { out.push(spaces(head.length) + m); }); };
      if (g.every(function (r) { return r.hide; })) return;
      if (k === '0.0.0.0/0') { g.forEach(function (r) { line(r, 6); }); return; }
      var cl = classLen(g[0].net), masks = {};
      g.forEach(function (r) { masks[r.len] = 1; });
      if (g.length === 1 && g[0].len === cl) { line(g[0], 6); return; }
      var nm = keys(masks).length;
      out.push('      ' + k.split('/')[0] + '/' + cl + ' is ' + (nm > 1 ? 'variably subnetted, ' + g.length + ' subnets, ' + nm + ' masks' : 'subnetted, ' + g.length + ' subnet' + (g.length > 1 ? 's' : '')));
      g.forEach(function (r) { line(r, 9); });
    });
    return head.concat(out).join('\n').replace(/\n+$/, '');
  };
  Sim.prototype.version = function (d) {
    var r = d.kind === 'router';
    var im = d.image || 'practice-' + d.kind + '.bin';
    return 'Loop practice ' + (r ? 'router' : 'switch') + ' software, Version ' + IMAGES[im].ver + '\n' + d.cfg.host + ' uptime is ' + (d.image ? '1 minute' : '12 minutes') + '\nSystem returned to ROM by ' + (d.image ? 'reload' : 'power-on') + '\nSystem image file is "flash:' + im + '"\n\n' +
      (r ? '3 Gigabit Ethernet interfaces' : '8 FastEthernet interfaces\n2 Gigabit Ethernet interfaces') + '\n256K bytes of non-volatile configuration memory.\n\nConfiguration register is 0x2102';
  };
  /* show interfaces trunk: the ports that are trunking now, in four blocks */
  Sim.prototype.trunks = function (d) {
    var s = this, ts = d.cfg.order.filter(function (n) { return s.trunking(d, n) && s.linked(d, n) && !s.inChannel(d, n); }), out = [];
    if (!ts.length) return '';
    var have = keys(d.vlans).map(Number).sort(function (a, b) { return a - b; });
    var list = function (l) { return l.length ? vlanRange(l) : 'none'; };
    out.push('Port        Mode             Encapsulation  Status        Native vlan');
    ts.forEach(function (n) { var i = d.cfg.ifs[n]; out.push(pad(shortName(n), 12) + pad(i.mode === 'trunk' ? 'on' : 'auto', 17) + pad('802.1q', 15) + pad('trunking', 14) + i.tnative); });
    out.push('', 'Port        Vlans allowed on trunk');
    ts.forEach(function (n) { out.push(pad(shortName(n), 12) + list(d.cfg.ifs[n].allowed || ALL_VLANS)); });
    out.push('', 'Port        Vlans allowed and active in management domain');
    ts.forEach(function (n) { out.push(pad(shortName(n), 12) + list(have.filter(function (v) { return allows(d.cfg.ifs[n], v); }))); });
    out.push('', 'Port        Vlans in spanning tree forwarding state and not pruned');
    ts.forEach(function (n) { out.push(pad(shortName(n), 12) + list(have.filter(function (v) { return s.carries(d, n, v) && !s.stpBlocks(d, n, v); }))); });
    return out.join('\n');
  };
  /* What a native VLAN mismatch does to a trunk, said as the switch says it: spanning tree blocks both VLANs at once, and CDP
     complains when the next announcement arrives. And when the two ends agree again, spanning tree lets them through. */
  Sim.prototype.stpNote = function (d, n, before) {
    var after = this.blocked(d, n), p = this.peer(d.id, n), out = [], vl = function (v) { return 'VLAN' + ('000' + v).slice(-4); };
    if (after.join() === before.join()) return '';
    if (after.length) {
      out.push('%SPANTREE-2-BLOCK_PVID_LOCAL: Blocking ' + n + ' on ' + vl(after[0]) + '. Inconsistent local vlan.', '%SPANTREE-2-BLOCK_PVID_PEER: Blocking ' + n + ' on ' + vl(after[1]) + '. Inconsistent peer vlan.');
      if (d.cfg.cdp && !d.cfg.ifs[n].nocdp && p.d.cfg.cdp && !p.d.cfg.ifs[p.n].nocdp) out.push('%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on ' + n + ' (' + after[0] + '), with ' + cdpId(p.d) + ' ' + p.n + ' (' + after[1] + ').');
    } else before.forEach(function (v) { out.push('%SPANTREE-2-UNBLOCK_CONSIST_PORT: Unblocking ' + n + ' on ' + vl(v) + '. Port consistency restored.'); });
    return out.join('\n');
  };

  /* ── neighbours: CDP (Cisco's own, on unless turned off) and LLDP (the standard, off until lldp run) ── */
  var cdpId = function (d) { return d.cfg.host + (d.cfg.domain ? '.' + d.cfg.domain : ''); };
  var cdpIf = function (n) { var m = /^([A-Za-z]{3})[A-Za-z]*(.*)$/.exec(n); return m[1] + ' ' + m[2]; };
  var PLATFORM = { router: 'LOOP-RTR', switch: 'LOOP-SW' }, CAPS = { router: ['R B S I', 'Router Source-Route-Bridge Switch IGMP'], switch: ['S I', 'Switch IGMP'] };
  Sim.prototype.neighbours = function (d, lldp) {
    var s = this, out = [];
    d.cfg.order.forEach(function (n) {
      if (isSvi(n) || isSub(n) || isPo(n) || !s.linked(d, n) || (!lldp && d.cfg.ifs[n].nocdp)) return;
      var p = s.peer(d.id, n), pc;
      if (!p || p.d.kind === 'pc') return;                                  // PCs don't speak CDP; these ones don't speak LLDP either
      pc = p.d.cfg;
      if (lldp ? !pc.lldp : !pc.cdp || pc.ifs[p.n].nocdp) return;
      var h = 0, t = d.id + p.d.id + n, k; for (k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) % 997;
      out.push({ me: n, d: p.d, n: p.n, hold: 180 - h % 55 });
    });
    return out;
  };
  /* The address a neighbour gives: a router the one on the interface facing us, a switch its own management address. */
  Sim.prototype.entryAddr = function (x) {
    var s = this, c = x.d.cfg, a = '';
    if (x.d.kind === 'router') { a = c.ifs[x.n].ip; c.order.forEach(function (n) { if (!a && parentOf(n) === x.n && c.ifs[n].ip) a = c.ifs[n].ip; }); }
    else c.order.forEach(function (n) { if (!a && isSvi(n) && c.ifs[n].ip && s.linked(x.d, n)) a = c.ifs[n].ip; });
    return a;
  };
  Sim.prototype.cdpTable = function (d, detail) {
    var s = this, nb = this.neighbours(d, false), out = [];
    if (detail) {
      nb.forEach(function (x) {
        var a = s.entryAddr(x), ip = a ? '\n  IP address: ' + a : '', pi = x.d.cfg.ifs[x.n];
        out.push('-------------------------', 'Device ID: ' + cdpId(x.d), 'Entry address(es): ' + ip, 'Platform: ' + PLATFORM[x.d.kind] + ',  Capabilities: ' + CAPS[x.d.kind][1] + ' ',
          'Interface: ' + x.me + ',  Port ID (outgoing port): ' + x.n, 'Holdtime : ' + x.hold + ' sec', '', 'Version :', 'Loop practice ' + x.d.kind + ' software, Version 1.0', '', 'advertisement version: 2');
        if (x.d.kind === 'switch') out.push('Native VLAN: ' + (s.trunking(x.d, x.n) ? pi.tnative : pi.vlan));
        out.push('Duplex: full', 'Management address(es): ' + ip, '');
      });
      out.push((nb.length ? '' : '\n') + 'Total cdp entries displayed : ' + nb.length);
      return out.join('\n');
    }
    out.push('Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge', '                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone, ', '                  D - Remote, C - CVTA, M - Two-port Mac Relay ', '',
      'Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID');
    nb.forEach(function (x) {
      var id = cdpId(x.d), rest = pad(cdpIf(x.me), 18) + pad(x.hold, 11) + pad(CAPS[x.d.kind][0], 12) + pad(PLATFORM[x.d.kind], 10) + cdpIf(x.n);
      if (id.length > 16) out.push(id, spaces(17) + rest); else out.push(pad(id, 17) + rest);    // a long name gets a line of its own
    });
    out.push('', 'Total cdp entries displayed : ' + nb.length);
    return out.join('\n');
  };
  Sim.prototype.lldpTable = function (d) {
    var nb = this.neighbours(d, true), out = ['Capability codes:', '    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device', '    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other', '',
      'Device ID           Local Intf     Hold-time  Capability      Port ID'];
    nb.forEach(function (x) { out.push(pad(x.d.cfg.host, 20) + pad(shortName(x.me), 15) + pad('120', 11) + pad(x.d.kind === 'router' ? 'R' : 'B', 16) + shortName(x.n)); });
    out.push('', 'Total entries displayed: ' + nb.length);
    return out.join('\n');
  };

  /* ── DHCP: a server on a router (or switch), and PCs that ask it for an address ── */
  var clientId = function (mac) { var h = ('01' + mac.replace(/\./g, '')).replace(/(.{4})(?=.)/g, '$1.'); return h; };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* When a lease made now ends. The practice devices' clock says 00:12 on 1 March 1993, as a router's does when nobody has set it. */
  function leaseEnd(lease) {
    if (lease === 'infinite') return 'Infinite';
    var p = (lease || '1').split(' ').map(Number), t = new Date(Date.UTC(1993, 2, 1, 0, 12) + (((p[0] || 0) * 24 + (p[1] || 0)) * 60 + (p[2] || 0)) * 60000), h = t.getUTCHours();
    return MONTHS[t.getUTCMonth()] + ' ' + ('0' + t.getUTCDate()).slice(-2) + ' ' + t.getUTCFullYear() + ' ' + ('0' + (h % 12 || 12)).slice(-2) + ':' + ('0' + t.getUTCMinutes()).slice(-2) + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  Sim.prototype.bindings = function (d) {
    var rows = ['Bindings from all pools not associated with VRF:', 'IP address      Client-ID/              Lease expiration        Type       State      Interface', '                Hardware address/', '                User name'];
    keys(d.leases).sort(function (a, b) { return ipNum(a) - ipNum(b); }).forEach(function (ip) { var b = d.leases[ip]; rows.push(pad(ip, 16) + pad(clientId(b.mac), 24) + pad(b.ends, 24) + pad('Automatic', 11) + pad('Active', 11) + b.n); });
    return rows.join('\n');
  };
  /* A PC that has no address asks again whenever time passes, which here is at each command typed at > or #, or at a PC. */
  Sim.prototype.dhcpTick = function () { var s = this; keys(s.devs).forEach(function (id) { var x = s.devs[id]; if (x.kind === 'pc' && x.dhcp && !x.lease && !x.released) s.dhcpAsk(x); }); };
  /* A PC's request, broadcast on its own network. A router (or switch) that hears it answers from a pool of its own for that network;
     one with ip helper-address passes it on to that address, writing in the address it heard it on, which is how the server picks the
     pool, and where it sends the answer back to. */
  /* From Level 3: an access list in on the interface that hears the request may refuse it, and so may DHCP snooping on the way (see
     snoopPath); a switch snooping on the way records the lease it saw. */
  Sim.prototype.dhcpAsk = function (pc) {
    var s = this, fl = this.flood(pc, 'FastEthernet0'), seg = fl.storm ? [] : fl.ends, i, j, e, ip, got, there, sn, dis = { p: 'udp', t: 'dhcp', src: '0.0.0.0', dst: '255.255.255.255', sp: 68, dp: 67 };
    var done = function (lease) { sn.at.forEach(function (a) { a.sw.snoopB = a.sw.snoopB.filter(function (b) { return b.mac !== pc.macs.FastEthernet0; }); a.sw.snoopB.push({ mac: pc.macs.FastEthernet0, ip: lease.ip, secs: lease.secs, v: a.v, port: a.port }); }); return s.take(pc, lease); };
    for (i = 0; i < seg.length; i++) {
      e = seg[i]; if (e.d.kind === 'pc') continue;
      if (s.denies(e.d, e.n, 'in', dis)) continue;
      sn = s.snoopPath(pc, e);
      if (sn.drop || (sn.opt82 && !e.d.cfg.rtrust && !e.d.cfg.ifs[e.n].rtrust)) continue;
      ip = e.d.cfg.ifs[e.n].ip;
      if ((got = s.offer(e.d, ip, e.n, pc))) return done(got);
      for (j = 0; j < e.d.cfg.ifs[e.n].helper.length; j++) {
        there = s.travel(e.d, e.d.cfg.ifs[e.n].helper[j], { p: 'udp', t: 'dhcp', src: ip, sp: 67, dp: 67 });
        if (!there.ok || !s.travel(there.at, ip, { p: 'udp', t: 'dhcp', src: there.dst, sp: 67, dp: 67 }).ok) continue;
        if ((got = s.offer(there.at, ip, there.n, pc))) return done(got);
      }
    }
    return false;
  };
  /* The server's answer: the pool whose network holds the address the request was heard on, and in it the address this PC had
     before, or else the lowest one that isn't kept back, isn't given out, and doesn't answer a ping (the server checks first). */
  Sim.prototype.offer = function (srv, gi, n, pc) {
    var s = this, c = srv.cfg, name = keys(c.pools).filter(function (k) { var p = c.pools[k]; return p.net && inNet(gi, p.net, maskLen(p.mask)); })[0], mac = pc.macs.FastEthernet0, p, ip, a, top;
    if (!name) return null;
    p = c.pools[name];
    keys(srv.leases).forEach(function (k) { if (srv.leases[k].mac === mac) ip = k; });
    if (!ip) {
      a = ipNum(p.net) + 1; top = ipNum(p.net) + Math.pow(2, 32 - maskLen(p.mask)) - 2;
      for (; a <= top && !ip; a++) {
        var cand = ipStr(a);
        if (srv.leases[cand] || c.excluded.some(function (x) { return a >= ipNum(x[0]) && a <= ipNum(x[1]); })) continue;
        if (s.travel(srv, cand).ok) continue;                                  // something answered the ping: that address is in use
        ip = cand;
      }
    }
    if (!ip) return null;
    srv.leases[ip] = { mac: mac, pool: name, n: n, ends: leaseEnd(p.lease) };
    return { ip: ip, mask: p.mask, gw: p.routers[0] || '', dns: p.dns.slice(), domain: p.domain, srv: srv.id, secs: leaseSecs(p.lease) };
  };
  Sim.prototype.take = function (pc, lease) { var i = pc.cfg.ifs.FastEthernet0; pc.lease = lease; i.ip = lease.ip; i.mask = lease.mask; pc.cfg.gateway = lease.gw; return true; };

  Sim.prototype.sshState = function (d) {
    var c = d.cfg, t = 'Authentication timeout: 120 secs; Authentication retries: 3';
    if (!c.rsa) return 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).\n' + t;
    return 'SSH Enabled - version ' + (c.sshv2 ? '2.0' : '1.99') + '\n' + t;
  };
  Sim.prototype.pingText = function (d, dst) {
    var g6 = v6Parse(dst);
    if (g6) {
      var ok6 = this.ping6(d, g6), head6 = 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + v6Str(g6) + ', timeout is 2 seconds:\n';
      if (ok6 === null) return '% No valid route for destination';
      return head6 + (ok6 ? '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 0/0/1 ms' : '.....\nSuccess rate is 0 percent (0/5)');
    }
    if (ipNum(dst) === null) return '% Unrecognized host or address, or protocol not running.';
    var r = this.ping(d, dst, 5), marks = r.unreach ? 'U.U.U' : new Array(r.lost + 1).join('.') + new Array(r.got + 1).join('!'), pct = r.got * 20;
    return 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + dst + ', timeout is 2 seconds:\n' + marks + '\nSuccess rate is ' + pct + ' percent (' + r.got + '/5)' + (r.got ? ', round-trip min/avg/max = 1/1/2 ms' : '');
  };

  /* ── access lists (Level 3): standard and extended, numbered and named, and the packets they're checked against ──
     A list: { type: 'standard' | 'extended', named, list: [entry] }. An entry: { seq, act: 'permit' | 'deny' | 'remark', text, proto,
     src, sp, dst, dp, icmp, est, log }. An address is null for any, or { a, w } (w is 0.0.0.0 for one host).
     A packet: { p: 'icmp' | 'tcp' | 'udp', t (echo, echo-reply, unreachable; syn, ack; dhcp), src, dst, sp, dp, id, n (how many) }. */
  var aclType = function (name) { var n = /^\d+$/.test(name) ? +name : -1; return (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999) ? 'standard' : (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699) ? 'extended' : null; };
  var PORTS = { tcp: { ftp: 21, telnet: 23, smtp: 25, domain: 53, www: 80, pop3: 110 }, udp: { domain: 53, bootps: 67, bootpc: 68, tftp: 69, ntp: 123, snmp: 161 } };
  var portName = function (proto, p) { var t = PORTS[proto] || {}, k; for (k in t) if (t[k] === p) return k; return String(p); };
  var ICMPS = ['echo', 'echo-reply', 'time-exceeded', 'unreachable'];
  var maskInv = function (w) { return (~ipNum(w)) >>> 0; };
  /* An address in an entry: any, host A, or A and its wildcard bits (in a standard list, A alone is one host). */
  Cur.prototype.addr = function (std) {
    var w = this.kw(['any', 'host'], true), a, wc;
    if (w === 'any') return null;
    if (w === 'host') return { a: this.ip(), w: '0.0.0.0' };
    a = this.ip();
    if (std && (!this.more() || ipNum(this.ws[this.i].w) === null)) return { a: a, w: '0.0.0.0' };
    wc = this.ip();
    return { a: ipStr((ipNum(a) & maskInv(wc)) >>> 0), w: wc };
  };
  /* eq PORT after an address in a tcp or udp entry (a number, or a name such as www) */
  Cur.prototype.port = function (proto) {
    var op = this.kw(['eq', 'gt', 'lt', 'neq', 'range'], true), w, p;
    if (!op) return null;
    if (op !== 'eq') throw { missing: true };
    if (!this.more()) throw INCOMPLETE;
    w = this.ws[this.i].w.toLowerCase();
    p = /^\d+$/.test(w) ? +w : (PORTS[proto] || {})[w];
    if (p === undefined || p > 65535) throw { caret: this.at() };
    this.i++; return { op: 'eq', p: p };
  };
  /* The rest of an entry, after permit or deny (or remark) */
  function aclEntry(c, type, act) {
    var e = { act: act };
    if (act === 'remark') { e.text = c.rest().trim(); return e; }
    if (type === 'standard') { e.src = c.addr(true); if (c.kw(['log'], true)) e.log = true; c.end(); return e; }
    e.proto = c.kw(['ahp', 'eigrp', 'esp', 'gre', 'icmp', 'igmp', 'ip', 'ipinip', 'nos', 'ospf', 'pcp', 'pim', 'tcp', 'udp']);
    if (['icmp', 'ip', 'tcp', 'udp'].indexOf(e.proto) < 0) throw { missing: true };
    var tu = e.proto === 'tcp' || e.proto === 'udp';
    e.src = c.addr(false); if (tu) e.sp = c.port(e.proto);
    e.dst = c.addr(false); if (tu) e.dp = c.port(e.proto);
    while (c.more()) {
      var x = c.kw((e.proto === 'icmp' ? ICMPS : []).concat(e.proto === 'tcp' ? ['established'] : []).concat(['log']));
      if (x === 'log') e.log = true; else if (x === 'established') e.est = true; else e.icmp = x;
    }
    return e;
  }
  var addrText = function (x, std, show) { if (!x) return 'any'; if (x.w === '0.0.0.0') return std ? x.a : 'host ' + x.a; return x.a + (std && show ? ', wildcard bits ' : ' ') + x.w; };
  /* An entry as the running configuration writes it (a deny lined up with a permit), or as show access-lists does */
  function entryText(e, std, show) {
    if (e.act === 'remark') return 'remark ' + e.text;
    var t = (e.act === 'deny' && (std || !show) ? 'deny   ' : e.act + ' ') + (std ? '' : e.proto + ' ') + addrText(e.src, std, show);
    if (!std) {
      if (e.sp) t += ' eq ' + portName(e.proto, e.sp.p);
      t += ' ' + addrText(e.dst, false, show);
      if (e.dp) t += ' eq ' + portName(e.proto, e.dp.p);
      if (e.icmp) t += ' ' + e.icmp;
      if (e.est) t += ' established';
    }
    return t + (e.log ? ' log' : '');
  }
  var sameEntry = function (a, b) { var x = copy(a), y = copy(b); delete x.seq; delete y.seq; return JSON.stringify(x) === JSON.stringify(y); };
  var inAddr = function (x, ip) { return !x || ((ipNum(ip) & maskInv(x.w)) >>> 0) === ipNum(x.a); };
  function aclMatch(e, type, pk) {
    if (type === 'standard') return inAddr(e.src, pk.src);
    if (e.proto !== 'ip' && e.proto !== pk.p) return false;
    if (!inAddr(e.src, pk.src) || !inAddr(e.dst, pk.dst)) return false;
    if (e.sp && pk.sp !== e.sp.p) return false;
    if (e.dp && pk.dp !== e.dp.p) return false;
    if (e.icmp && e.icmp !== pk.t) return false;
    if (e.est && pk.t !== 'ack') return false;
    return true;
  }
  /* Add an entry to a list, after the last (or at a sequence number of its own), as IOS does: numbered 10, 20, 30. */
  Sim.prototype.addEntry = function (name, type, named, e, seq) {
    var cf = this.dev().cfg, l = cf.acls[name], at, last = 0;
    if (!l) l = cf.acls[name] = { type: type, named: named, list: [] };
    if (e.act !== 'remark' && seq === undefined && l.list.some(function (x) { return sameEntry(x, e); })) return '';   // the same entry again changes nothing
    l.list.forEach(function (x) { if (x.seq > last) last = x.seq; });
    if (e.act === 'remark') { e.seq = null; l.list.push(e); return ''; }
    if (seq === undefined) { e.seq = last + 10; l.list.push(e); return ''; }
    if (l.list.some(function (x) { return x.seq === seq; })) throw { msg: '% Duplicate sequence number' };
    e.seq = seq;
    for (at = 0; at < l.list.length; at++) if (l.list[at].seq !== null && l.list[at].seq > seq) break;
    while (at > 0 && l.list[at - 1].seq === null) at--;                         // a remark stays with the entry after it
    l.list.splice(at, 0, e);
    return '';
  };
  /* Whether list `name` on device dev lets a packet through, counting the match (n packets of it) unless quiet.
     A list that doesn't exist lets everything through; one that does ends in a deny that no entry shows. */
  Sim.prototype.permits = function (dev, name, pk, n, quiet) {
    var l = dev.cfg.acls[name], k, e, h;
    if (!l) return true;
    for (k = 0; k < l.list.length; k++) {
      e = l.list[k];
      if (e.act === 'remark' || !aclMatch(e, l.type, pk)) continue;
      if (!quiet && n > 0) { h = dev.hits[name] = dev.hits[name] || {}; h[e.seq] = (h[e.seq] || 0) + n; }
      return e.act === 'permit';
    }
    return false;
  };
  Sim.prototype.denies = function (dev, n, dir, pk, count) {
    var i = dev.cfg.ifs[n], name = i && (dir === 'in' ? i.acIn : i.acOut);
    return !!name && !this.permits(dev, name, pk, count === undefined ? 1 : count);
  };
  var byAcl = function (a, b) { var x = /^\d+$/.test(a), y = /^\d+$/.test(b); return x && y ? a - b : x ? -1 : y ? 1 : a < b ? -1 : a > b ? 1 : 0; };
  Sim.prototype.aclShow = function (d, only) {
    var out = [], c = d.cfg;
    keys(c.acls).sort(byAcl).forEach(function (name) {
      if (only && only !== name) return;
      var l = c.acls[name], std = l.type === 'standard', h = d.hits[name] || {};
      out.push((std ? 'Standard' : 'Extended') + ' IP access list ' + name);
      l.list.forEach(function (e) { if (e.act === 'remark') return; var m = h[e.seq]; out.push('    ' + e.seq + ' ' + entryText(e, std, true) + (m ? ' (' + m + ' match' + (m === 1 ? '' : 'es') + ')' : '')); });
    });
    return out.join('\n');
  };
  /* The lists in the running configuration: named ones as blocks, then numbered ones a line at a time */
  Sim.prototype.aclConfig = function (c, L) {
    var names = keys(c.acls).sort(byAcl), named = names.filter(function (n) { return c.acls[n].named; }), numbered = names.filter(function (n) { return !c.acls[n].named; });
    named.forEach(function (n) { var l = c.acls[n]; L.push('ip access-list ' + l.type + ' ' + n); l.list.forEach(function (e) { L.push(' ' + entryText(e, l.type === 'standard', false)); }); L.push('!'); });
    numbered.forEach(function (n) { var l = c.acls[n]; l.list.forEach(function (e) { L.push('access-list ' + n + ' ' + entryText(e, l.type === 'standard', false)); }); });
    if (numbered.length) L.push('!');
  };

  /* ── NAT (Level 3): a router swaps private addresses for public ones on the way out, and back on the way in ──
     cfg.nat: { pools: { NAME: { start, end, mask } }, rules: [{ acl, iface | pool, overload }], statics: [{ l, g }] }.
     d.xl, the translations: { pro: 'icmp' | 'tcp' | 'udp', ig, igp, il, ilp, ol, olp }, or { pro: '---', ig, il } for an address lent
     from a pool. An ICMP echo's identifier stands in for a port, as on real kit. */
  var portOf = function (pk) { return pk.p === 'icmp' ? pk.id : pk.sp; };
  /* PAT keeps a conversation's own port (or ICMP identifier) if it can. If another inside address has it, IOS looks for the first free
     one in the same group (0 to 511, 512 to 1023, 1024 and up), from 0 for ICMP and from 1 otherwise. */
  Sim.prototype.natFree = function (r, pro, ig, want, il, ilp) {
    var used = function (p) { return r.xl.some(function (x) { return x.pro === pro && x.ig === ig && x.igp === p && !(x.il === il && x.ilp === ilp); }); };
    if (!used(want)) return want;
    var lo = want < 512 ? 0 : want < 1024 ? 512 : 1024, hi = want < 512 ? 511 : want < 1024 ? 1023 : 65535;
    for (var p = Math.max(lo, pro === 'icmp' ? 0 : 1); p <= hi; p++) if (!used(p)) return p;
    return null;
  };
  /* On the way out, by an outside interface, of a packet that came in by an inside one. False if a pool has run out. */
  Sim.prototype.natOut = function (r, inIf, outIf, pk) {
    var c = r.cfg, s = this, port = portOf(pk), ig = null, igp = port, k, rule, e, st;
    if (!c.ifs[inIf] || !c.ifs[inIf].nin || !c.ifs[outIf].nout) return true;
    e = r.xl.filter(function (x) { return x.pro === pk.p && x.il === pk.src && x.ilp === port && x.ol === pk.dst; })[0];
    if (e) { ig = e.ig; igp = e.igp; }
    else if ((st = c.nat.statics.filter(function (x) { return x.l === pk.src; })[0])) ig = st.g;
    else {
      for (k = 0; k < c.nat.rules.length && !rule; k++) if (c.acls[c.nat.rules[k].acl] && s.permits(r, c.nat.rules[k].acl, pk, 0, true)) rule = c.nat.rules[k];
      if (!rule) return true;
      if (rule.iface) { ig = c.ifs[rule.iface] && c.ifs[rule.iface].ip; if (!ig) return false; }
      else {
        var pool = c.nat.pools[rule.pool], lent = r.xl.filter(function (x) { return x.pro === '---' && x.il === pk.src; })[0], a;
        if (!pool) return false;
        if (rule.overload) ig = pool.start;
        else if (lent) ig = lent.ig;
        else {
          for (a = ipNum(pool.start); a <= ipNum(pool.end) && !ig; a++) if (!r.xl.some(function (x) { return x.pro === '---' && x.ig === ipStr(a); })) ig = ipStr(a);
          if (!ig) return false;                                               // every address in the pool is lent out
          r.xl.push({ pro: '---', ig: ig, il: pk.src });
        }
      }
      if (rule.overload) { igp = this.natFree(r, pk.p, ig, port, pk.src, port); if (igp === null) return false; }
    }
    if (!e) r.xl.push({ pro: pk.p, ig: ig, igp: igp, il: pk.src, ilp: port, ol: pk.dst, olp: pk.p === 'icmp' ? igp : pk.dp });
    pk.src = ig; if (pk.p === 'icmp') pk.id = igp; else pk.sp = igp;
    return true;
  };
  /* On the way in, by an outside interface: a translation, or a static one, swaps the public address back. Returns the destination. */
  Sim.prototype.natIn = function (r, inIf, pk) {
    var c = r.cfg, i = c.ifs[inIf], port = pk.p === 'icmp' ? pk.id : pk.dp, e, st;
    if (!i || !i.nout) return pk.dst;
    e = r.xl.filter(function (x) { return x.pro === pk.p && x.ig === pk.dst && x.igp === port; })[0];
    if (!e && (st = c.nat.statics.filter(function (x) { return x.g === pk.dst; })[0])) { e = { pro: pk.p, ig: st.g, igp: port, il: st.l, ilp: port, ol: pk.src, olp: pk.p === 'icmp' ? port : pk.sp }; r.xl.push(e); }
    if (e) { pk.dst = e.il; if (pk.p === 'icmp') pk.id = e.ilp; else pk.dp = e.ilp; return pk.dst; }
    e = r.xl.filter(function (x) { return x.pro === '---' && x.ig === pk.dst; })[0];
    if (e) pk.dst = e.il;
    return pk.dst;
  };
  /* A router answers for its NAT addresses on an outside interface's network, as if they were its own (as IOS does). */
  Sim.prototype.alias = function (seg, ip) {
    for (var k = 0; k < seg.length; k++) {
      var x = seg[k], c = x.d.cfg, i = c.ifs[x.n];
      if (x.d.kind !== 'router' || !i.nout || !inNet(ip, i.ip, maskLen(i.mask))) continue;
      if (c.nat.statics.some(function (st) { return st.g === ip; })) return x;
      for (var p in c.nat.pools) if (ipNum(ip) >= ipNum(c.nat.pools[p].start) && ipNum(ip) <= ipNum(c.nat.pools[p].end)) return x;
    }
    return null;
  };
  Sim.prototype.natShow = function (d) {
    var rows = [], c = d.cfg, line = function (pro, ig, il, ol, og) { return pad(pro + ' ' + ig, 22) + ' ' + pad(il, 18) + ' ' + pad(ol, 18) + ' ' + og; };
    c.nat.statics.forEach(function (st) { rows.push(line('---', st.g, st.l, '---', '---')); });
    d.xl.forEach(function (x) {
      if (x.pro === '---') rows.push(line('---', x.ig, x.il, '---', '---'));
      else rows.push(line(x.pro, x.ig + ':' + x.igp, x.il + ':' + x.ilp, x.ol + ':' + x.olp, x.ol + ':' + x.olp));
    });
    return rows.length ? 'Pro Inside global      Inside local       Outside local      Outside global\n' + rows.join('\n') : '';
  };

  /* ── port security (Level 3): a switch port that takes only the cards it knows ──
     i.ps: { on, max, viol: 'shutdown' | 'restrict' | 'protect', sticky, macs: [{ mac, sticky }] }. Cards learnt without sticky live in
     d.secure, and go when the port goes down. A card one over the maximum is a violation: by default the port is err-disabled. */
  var psOf = function (i) { return i.ps || (i.ps = { on: false, max: 1, viol: 'shutdown', sticky: false, macs: [] }); };
  Sim.prototype.secureMacs = function (d, n) { var i = d.cfg.ifs[n]; return (i.ps ? i.ps.macs.map(function (m) { return m.mac; }) : []).concat(d.secure[n] || []); };
  /* The cards heard on a port: a PC's, always (PCs are never quiet), and a router's or a switch's own, which CDP and spanning tree
     announce from. */
  Sim.prototype.heard = function (d, n) {
    var p = this.peer(d.id, n), x;
    if (!p) return [];
    x = p.d;
    if (x.cfg.ifs[p.n].shut || x.errdis[p.n]) return [];
    if (x.kind === 'pc' || x.kind === 'switch' || (x.cfg.cdp && !x.cfg.ifs[p.n].nocdp) || x.talked[p.n]) return [x.macs[p.n]];
    return [];
  };
  /* Learning and violations, at each moment that time passes. Returns the log lines for the console's own device. */
  Sim.prototype.psTick = function () {
    var s = this, out = [];
    keys(s.devs).forEach(function (id) {
      var d = s.devs[id];
      if (d.kind !== 'switch') return;
      d.cfg.order.forEach(function (n) {
        var i = d.cfg.ifs[n], ps = i.ps;
        if (!ps || !ps.on) return;
        if (!s.linked(d, n)) { d.secure[n] = []; return; }
        s.heard(d, n).forEach(function (m) {
          var known = s.secureMacs(d, n), line;
          d.psLast[n] = m;
          if (known.indexOf(m) >= 0) return;
          if (known.length < ps.max) { if (ps.sticky) ps.macs.push({ mac: m, sticky: true }); else (d.secure[n] = d.secure[n] || []).push(m); return; }
          if (ps.viol === 'protect') return;
          d.psCount[n] = (d.psCount[n] || 0) + 1;
          line = '%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ' + m + ' on port ' + n + '.';
          if (ps.viol === 'restrict') { line = s.logIt(d, line); if (id === s.on) out.push(line); return; }
          d.errdis[n] = 'psecure-violation';
          var said = ['%PM-4-ERR_DISABLE: psecure-violation error detected on ' + shortName(n) + ', putting ' + shortName(n) + ' in err-disable state', line,
            '%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to down', '%LINK-3-UPDOWN: Interface ' + n + ', changed state to down'].map(function (x) { return s.logIt(d, x); });
          if (id === s.on) out.push.apply(out, said);
        });
      });
    });
    return out.join('\n');
  };
  /* Whether a frame from card mac may come in at secure port n (restrict and protect drop a stranger's frames) */
  Sim.prototype.psLets = function (d, n, mac) {
    var ps = d.cfg.ifs[n].ps, known;
    if (!ps || !ps.on || !mac) return true;
    known = this.secureMacs(d, n);
    return known.indexOf(mac) >= 0 || known.length < ps.max;
  };
  Sim.prototype.psShow = function (d, n) {
    var i = d.cfg.ifs[n], ps = i.ps || { on: false, max: 1, viol: 'shutdown', sticky: false, macs: [] }, sticky = ps.macs.filter(function (m) { return m.sticky; }).length,
      conf = ps.macs.length - sticky, total = ps.on ? this.secureMacs(d, n).length : 0, last = ps.on && d.psLast[n] ? d.psLast[n] + ':' + (this.trunking(d, n) ? i.tnative : i.vlan) : '0000.0000.0000:0',
      st = !ps.on ? 'Secure-down' : d.errdis[n] === 'psecure-violation' ? 'Secure-shutdown' : this.linked(d, n) ? 'Secure-up' : 'Secure-down', V = { shutdown: 'Shutdown', restrict: 'Restrict', protect: 'Protect' };
    return ['Port Security              : ' + (ps.on ? 'Enabled' : 'Disabled'), 'Port Status                : ' + st, 'Violation Mode             : ' + V[ps.viol],
      'Aging Time                 : 0 mins', 'Aging Type                 : Absolute', 'SecureStatic Address Aging : Disabled', 'Maximum MAC Addresses      : ' + ps.max,
      'Total MAC Addresses        : ' + total, 'Configured MAC Addresses   : ' + conf, 'Sticky MAC Addresses       : ' + sticky, 'Last Source Address:Vlan   : ' + last,
      'Security Violation Count   : ' + (d.psCount[n] || 0)].join('\n');
  };

  /* ── DHCP snooping (Level 3): a switch that lets DHCP's answers in only by the ports it trusts ──
     On the way between a PC and a server, a switch snooping on the VLAN drops an answer that arrives at an untrusted port, and adds
     option 82 to a request heard on an untrusted port, unless told not to; an IOS DHCP server, or relay, drops a request with option 82
     and no relay address in it, unless it trusts that information. */
  Sim.prototype.snoopPath = function (pc, e) {
    var a = this.flood(pc, 'FastEthernet0').visits, b = this.flood(e.d, e.n).visits, out = { drop: false, opt82: false, at: [] };
    a.forEach(function (va) {
      var sw = va.sw, sn = sw.cfg.snoop, vb;
      if (!sn.on || sn.vlans.indexOf(va.v) < 0) return;
      vb = b.filter(function (x) { return x.sw === sw && x.v === va.v; })[0];
      if (!vb || vb.port === va.port) return;                                  // this switch isn't on the way between them
      if (sn.opt82 && !sw.cfg.ifs[va.port].trust) out.opt82 = true;
      if (vb.port && !sw.cfg.ifs[vb.port].trust) out.drop = true;
      out.at.push({ sw: sw, v: va.v, port: va.port });
    });
    return out;
  };
  var leaseSecs = function (lease) { if (lease === 'infinite') return 'infinite'; var p = (lease || '1').split(' ').map(Number); return String((((p[0] || 0) * 24 + (p[1] || 0)) * 60 + (p[2] || 0)) * 60); };
  Sim.prototype.snoopShow = function (d) {
    var rows = ['MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface', '------------------  ---------------  ----------  -------------  ----  --------------------'];
    d.snoopB.forEach(function (b) { rows.push(pad(b.mac.replace(/\./g, '').replace(/(..)(?=.)/g, '$1:').toUpperCase(), 20) + pad(b.ip, 17) + pad(b.secs, 12) + pad('dhcp-snooping', 16) + pad(b.v, 6) + b.port); });
    rows.push('Total number of bindings: ' + d.snoopB.length);
    return rows.join('\n');
  };

  /* ── spanning tree (Level 3): per VLAN, as PVST+ and Rapid PVST+ do it ──
     cfg.stp: { mode: 'pvst' | 'rapid-pvst', prio: { vlan: priority }, off: [vlans with no spanning-tree vlan] }. The root bridge has the
     lowest priority (with the VLAN added to it) and then the lowest address; every other bridge keeps its cheapest way to the root (its
     root port), each link has one designated port (the end nearer the root), and every other port is blocked. A switch with spanning
     tree off for a VLAN passes its BPDUs on, as it would any frame. */
  var BASE = function (d) { return d.macs.Vlan1; };
  /* The port's number in its ID: Fa0/1 to Fa0/8 are 1 to 8 and Gi0/1 and Gi0/2 are 9 and 10, as on an eight-port switch with two uplinks */
  var portNum = function (n) { var m; if ((m = /^FastEthernet0\/(\d+)$/.exec(n))) return +m[1]; if ((m = /^GigabitEthernet0\/(\d+)$/.exec(n))) return 8 + (+m[1]); if ((m = /^Port-channel(\d+)$/.exec(n))) return 64 + (+m[1]); return 0; };
  Sim.prototype.stpOn = function (d, v) { return d.kind === 'switch' && !!d.vlans[v] && d.cfg.stp.off.indexOf(v) < 0; };
  Sim.prototype.prio = function (d, v) { var p = d.cfg.stp.prio[v]; return (p === undefined ? 32768 : p) + v; };
  Sim.prototype.pathCost = function (d, n) {
    if (!isPo(n)) return /^Gi/.test(n) ? 4 : 19;
    var s = this, m = this.members(d, n).filter(function (x) { return s.bundled(d, x) === 'P'; }), gi = m.length && /^Gi/.test(m[0]);
    return m.length <= 1 ? (gi ? 4 : 19) : gi ? 3 : m.length === 2 ? 12 : 9;
  };
  /* The ports spanning tree looks after in VLAN v on switch d: each link carrying v, a channel counting as one */
  Sim.prototype.stpPorts = function (d, v) {
    var s = this;
    return d.cfg.order.filter(function (n) { return !isSvi(n) && !s.inChannel(d, n) && s.linked(d, n) && s.carries(d, n, v); });
  };
  /* The spanning tree ports that hear each other's BPDUs on the link from port n: the far end, or through switches with spanning tree off */
  Sim.prototype.stpSeg = function (d, n, v) {
    var s = this, out = [{ d: d, n: n }], seen = {}, go = function (dev, port) {
      var p = s.peer(dev.id, port);
      if (!p || p.d.kind !== 'switch' || !s.linked(p.d, p.n) || !s.carries(p.d, p.n, v)) return;
      if (s.stpOn(p.d, v)) { out.push({ d: p.d, n: p.n }); return; }
      if (seen[p.d.id]) return; seen[p.d.id] = 1;
      p.d.cfg.order.forEach(function (o) { if (o !== p.n && !isSvi(o) && !s.inChannel(p.d, o) && s.linked(p.d, o) && s.carries(p.d, o, v)) go(p.d, o); });
    };
    go(d, n);
    return out;
  };
  var better = function (a, b) { for (var k = 0; k < a.length; k++) { if (a[k] < b[k]) return true; if (a[k] > b[k]) return false; } return false; };
  /* The whole tree for VLAN v: { br: { id: { bid, root, cost, rootPort } }, port: { 'S1 Fa0/8': { role, sts, cost, pid } } } */
  Sim.prototype.stp = function (v) {
    var s = this, br = keys(s.devs).map(function (id) { return s.devs[id]; }).filter(function (d) { return s.stpOn(d, v); }), ports = [], seg = {}, info = { br: {}, port: {} };
    if (!br.length) return info;
    br.forEach(function (d) { info.br[d.id] = { bid: [s.prio(d, v), BASE(d)], cost: Infinity, root: null, rootPort: null }; s.stpPorts(d, v).forEach(function (n) { ports.push({ d: d, n: n }); }); });
    ports.forEach(function (p) { seg[p.d.id + ' ' + p.n] = s.stpSeg(p.d, p.n, v); });
    var pid = function (p) { return 128 * 1000 + portNum(p.n); }, key = function (p) { return p.d.id + ' ' + p.n; };
    /* each bridge's root: the lowest bridge it can reach */
    br.forEach(function (d) { info.br[d.id].root = info.br[d.id].bid; });
    for (var k = 0; k < br.length; k++) ports.forEach(function (p) { seg[key(p)].forEach(function (q) { if (q.d !== p.d && better(info.br[q.d.id].root, info.br[p.d.id].root)) info.br[p.d.id].root = info.br[q.d.id].root; }); });
    br.forEach(function (d) { var b = info.br[d.id]; if (b.root === b.bid) b.cost = 0; });
    for (k = 0; k <= br.length; k++) ports.forEach(function (p) { seg[key(p)].forEach(function (q) { var c = info.br[q.d.id].cost + s.pathCost(p.d, p.n); if (q.d !== p.d && c < info.br[p.d.id].cost) info.br[p.d.id].cost = c; }); });
    /* root ports: the cheapest way to the root, then the lowest bridge, then the lowest port at the far end, then here */
    br.forEach(function (d) {
      var b = info.br[d.id], best = null;
      if (b.cost === 0) return;
      ports.forEach(function (p) {
        if (p.d !== d) return;
        seg[key(p)].forEach(function (q) { if (q.d === d) return; var vec = [info.br[q.d.id].cost + s.pathCost(d, p.n)].concat(info.br[q.d.id].bid, [pid(q), pid(p)]); if (!best || better(vec, best.vec)) best = { vec: vec, n: p.n }; });
      });
      if (best) b.rootPort = best.n;
    });
    /* designated ports: on each link, the end nearest the root */
    ports.forEach(function (p) {
      var dsg = null;
      seg[key(p)].forEach(function (q) { var vec = [info.br[q.d.id].cost].concat(info.br[q.d.id].bid, [pid(q)]); if (!dsg || better(vec, dsg.vec)) dsg = { vec: vec, q: q }; });
      var b = info.br[p.d.id], role = b.rootPort === p.n ? 'Root' : dsg.q.d === p.d && dsg.q.n === p.n ? 'Desg' : dsg.q.d === p.d ? 'Back' : 'Altn';
      info.port[key(p)] = { role: role, sts: role === 'Root' || role === 'Desg' ? 'FWD' : 'BLK', cost: s.pathCost(p.d, p.n), pid: '128.' + portNum(p.n) };
    });
    return info;
  };
  /* Whether spanning tree blocks port n of switch d for VLAN v. tree: a cache of stp() for one piece of work. */
  Sim.prototype.stpBlocks = function (d, n, v, tree) {
    if (d.kind !== 'switch' || !this.stpOn(d, v)) return false;
    var t = tree ? (tree[v] || (tree[v] = this.stp(v))) : this.stp(v), p = t.port[d.id + ' ' + n];
    return !!p && p.sts === 'BLK';
  };
  Sim.prototype.stpShow = function (d, only) {
    var s = this, out = [], vs = keys(d.vlans).map(Number).sort(function (a, b) { return a - b; });
    if (only !== undefined && (!this.stpOn(d, only) || !this.stpPorts(d, only).length)) return 'Spanning tree instance(s) for vlan ' + only + ' does not exist.';
    vs.forEach(function (v) {
      if ((only !== undefined && v !== only) || !s.stpOn(d, v)) return;
      var ps = s.stpPorts(d, v);
      if (!ps.length) return;
      var t = s.stp(v), b = t.br[d.id], root = b.root, me = b.cost === 0, prio = s.prio(d, v), hello = '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec';
      if (out.length) out.push('');
      out.push('VLAN' + ('000' + v).slice(-4), '  Spanning tree enabled protocol ' + (d.cfg.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + root[0], '             Address     ' + root[1]);
      if (me) out.push('             This bridge is the root'); else out.push('             Cost        ' + b.cost, '             Port        ' + portNum(b.rootPort) + ' (' + b.rootPort + ')');
      out.push(hello, '', '  Bridge ID  Priority    ' + prio + '  (priority ' + (prio - v) + ' sys-id-ext ' + v + ')', '             Address     ' + BASE(d), hello, '             Aging Time  300 sec', '',
        'Interface           Role Sts Cost      Prio.Nbr Type', '------------------- ---- --- --------- -------- --------------------------------');
      ps.slice().sort(function (a, b2) { return (isPo(a) ? 1 : 0) - (isPo(b2) ? 1 : 0); }).forEach(function (n) {
        var p = t.port[d.id + ' ' + n], i = d.cfg.ifs[n];
        out.push(pad(shortName(n), 20) + pad(p.role, 5) + pad(p.sts, 4) + pad(p.cost, 10) + pad(p.pid, 9) + 'P2p' + (s.edge(d, n) ? ' Edge' : ''));            // every link here is full duplex
      });
    });
    if (only === undefined && !out.length) return 'No spanning tree instance exists.';
    return out.join('\n');
  };
  /* PortFast, set on the port or for every access port by default; a trunk's PortFast waits for the port to stop trunking */
  Sim.prototype.edge = function (d, n) { var i = d.cfg.ifs[n]; return !this.trunking(d, n) && (i.pf || (d.cfg.stp.pfDef && i.mode === 'access')); };
  Sim.prototype.bpduGuard = function (d, n) { var i = d.cfg.ifs[n]; return i.bg || (!!d.cfg.stp.bgDef && this.edge(d, n)); };
  /* BPDU guard at work: a port with it that hears a BPDU (from a switch with spanning tree on) is err-disabled. */
  Sim.prototype.stpTick = function () {
    var s = this, out = [];
    keys(s.devs).forEach(function (id) {
      var d = s.devs[id];
      if (d.kind !== 'switch') return;
      d.cfg.order.forEach(function (n) {
        if (isSvi(n) || isPo(n) || !s.bpduGuard(d, n) || !s.linked(d, n)) return;
        var p = s.peer(d.id, n);
        if (!p || p.d.kind !== 'switch' || !keys(p.d.vlans).some(function (v) { return s.stpOn(p.d, +v); })) return;
        d.errdis[n] = 'bpduguard';
        var said = ['%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ' + shortName(n) + ' with BPDU Guard enabled. Disabling port.', '%PM-4-ERR_DISABLE: bpduguard error detected on ' + shortName(n) + ', putting ' + shortName(n) + ' in err-disable state',
          '%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to down', '%LINK-3-UPDOWN: Interface ' + n + ', changed state to down'].map(function (x) { return s.logIt(d, x); });
        if (id === s.on) out.push.apply(out, said);
      });
    });
    return out.join('\n');
  };
  /* A loop with spanning tree off: frames go round for ever. Which VLANs of switch d are in a storm now. */
  Sim.prototype.storms = function (d) {
    var s = this, out = {};
    if (d.kind !== 'switch' || !keys(s.devs).some(function (id) { return s.devs[id].kind === 'switch' && s.devs[id].cfg.stp.off.length; })) return out;
    keys(d.vlans).forEach(function (v) { v = +v; var ports = d.cfg.order.filter(function (n) { return !isSvi(n) && s.linked(d, n) && s.carries(d, n, v); }); if (ports.length && s.flood(d, 'Vlan' + v).storm) out[v] = ports; });
    return out;
  };

  /* ── EtherChannel (Level 3): two or more links between the same two switches, bundled into one Port-channel ──
     i.chan: { g, mode }. LACP's active and passive, PAgP's desirable and auto, or on. A member is bundled (P) when the far end is in a
     channel whose mode agrees, stand-alone (I) when it isn't, suspended (s) when its settings differ from the Port-channel's, down (D). */
  var LACP = ['active', 'passive'], PAGP = ['desirable', 'auto'];
  var agree = function (a, b) {
    if (a === 'on' || b === 'on') return a === b;
    if (LACP.indexOf(a) >= 0) return LACP.indexOf(b) >= 0 && !(a === 'passive' && b === 'passive');
    return PAGP.indexOf(b) >= 0 && !(a === 'auto' && b === 'auto');
  };
  var L2 = ['mode', 'vlan', 'tnative', 'allowed', 'noneg'];
  var sameL2 = function (a, b) { return L2.every(function (k) { return JSON.stringify(a[k]) === JSON.stringify(b[k]); }); };
  Sim.prototype.members = function (d, po) { var g = +po.slice(12); return d.cfg.order.filter(function (n) { var i = d.cfg.ifs[n]; return i.chan && i.chan.g === g; }); };
  Sim.prototype.bundled = function (d, n) {
    var i = d.cfg.ifs[n], p, pi, po;
    if (!i || !i.chan) return '';
    po = d.cfg.ifs['Port-channel' + i.chan.g];
    p = this.wire(d.id, n);
    if (i.shut || d.errdis[n] || !p || p.d.cfg.ifs[p.n].shut || p.d.errdis[p.n] || (po && po.shut)) return 'D';
    if (po && !sameL2(i, po)) return 's';
    pi = p.d.cfg.ifs[p.n];
    if (p.d.kind !== 'switch' || !pi.chan) return i.chan.mode === 'on' ? 'P' : 'I';
    return agree(i.chan.mode, pi.chan.mode) ? 'P' : 'I';
  };
  /* A port the channel speaks for: a member that is bundled, suspended or down (a stand-alone one works as a port of its own) */
  Sim.prototype.inChannel = function (d, n) { var b = this.bundled(d, n); return !!b && b !== 'I'; };
  Sim.prototype.poOf = function (d, n) { return this.bundled(d, n) === 'P' ? 'Port-channel' + d.cfg.ifs[n].chan.g : null; };
  Sim.prototype.chanShow = function (d) {
    var s = this, groups = d.cfg.order.filter(isPo), out = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        H - Hot-standby (LACP only)',
      '        R - Layer3      S - Layer2', '        U - in use      f - failed to allocate aggregator', '', '        M - not in use, minimum links not met', '        u - unsuitable for bundling',
      '        w - waiting to be aggregated', '        d - default port', '', '', 'Number of channel-groups in use: ' + groups.length, 'Number of aggregators:           ' + groups.length, '',
      'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
    groups.forEach(function (po) {
      var m = s.members(d, po), mode = m.length ? d.cfg.ifs[m[0]].chan.mode : '', up = s.linked(d, po);
      out.push(pad(po.slice(12), 7) + pad('Po' + po.slice(12) + '(S' + (up ? 'U' : 'D') + ')', 16) + pad(LACP.indexOf(mode) >= 0 ? 'LACP' : PAGP.indexOf(mode) >= 0 ? 'PAgP' : '-', 10) + m.map(function (n) { return pad(shortName(n) + '(' + s.bundled(d, n) + ')', 12); }).join('').replace(/ +$/, ''));
    });
    return out.join('\n');
  };
  /* What changed in the console device's channels with a command: Port-channels coming up, or going down */
  Sim.prototype.chanStates = function (d) { var s = this, o = {}; if (d.kind === 'switch') d.cfg.order.filter(isPo).forEach(function (po) { o[po] = s.linked(d, po); }); return o; };

  /* ── Level 4: IPv6 addresses, eight groups of 16 bits ── */
  function v6Parse(s) {
    s = String(s || '');
    if (!/^[0-9a-fA-F:]+$/.test(s) || s.indexOf(':') < 0 || /:::/.test(s)) return null;
    var halves = s.split('::'), list = function (t) { return t ? t.split(':') : []; }, a, b, g = [], k;
    if (halves.length > 2) return null;
    a = list(halves[0]); b = halves.length === 2 ? list(halves[1]) : [];
    if (halves.length === 1 ? a.length !== 8 : a.length + b.length > 7) return null;
    for (k = 0; k < a.length; k++) g.push(a[k]);
    if (halves.length === 2) for (k = a.length + b.length; k < 8; k++) g.push('0');
    for (k = 0; k < b.length; k++) g.push(b[k]);
    for (k = 0; k < 8; k++) { if (!/^[0-9a-fA-F]{1,4}$/.test(g[k])) return null; g[k] = parseInt(g[k], 16); }
    return g;
  }
  /* Written short: no leading zeros, and the longest run of two or more zero groups as :: (the first, if two runs tie). IOS writes
     capitals, Windows small letters. */
  function v6Str(g, lower) {
    var best = -1, bl = 0, i, j, h = g.map(function (x) { return x.toString(16); }), out;
    for (i = 0; i < 8; i++) { if (g[i]) continue; for (j = i; j < 8 && !g[j]; j++); if (j - i > bl && j - i >= 2) { best = i; bl = j - i; } i = j; }
    out = best < 0 ? h.join(':') : h.slice(0, best).join(':') + '::' + h.slice(best + bl).join(':');
    return lower ? out : out.toUpperCase();
  }
  var v6Same = function (a, b) { return !!a && !!b && a.join() === b.join(); };
  var v6Net = function (g, len) { return g.map(function (x, k) { var keep = Math.max(0, Math.min(16, len - 16 * k)); return keep >= 16 ? x : keep <= 0 ? 0 : x & (0xFFFF << (16 - keep)) & 0xFFFF; }); };
  var v6In = function (a, pre, len) { return v6Same(v6Net(a, len), v6Net(pre, len)); };
  /* A router's link-local address is made from its card's address (EUI-64): FFFE in the middle, and the seventh bit turned over */
  function eui64(m) {
    var h = m.replace(/\./g, ''), b = [];
    for (var k = 0; k < 6; k++) b.push(parseInt(h.substr(k * 2, 2), 16));
    b[0] ^= 2;
    return [b[0] * 256 + b[1], b[2] * 256 + 0xFF, 0xFE * 256 + b[3], b[4] * 256 + b[5]];
  }
  /* An interface's IPv6: i.v6 [{ a (the address, or the prefix with eui), len, eui }], i.v6ll (a link-local typed in), i.v6on (ipv6 enable) */
  Sim.prototype.v6On = function (d, n) { var i = d.cfg.ifs[n]; return !!i && (!!i.v6on || !!(i.v6 && i.v6.length) || !!i.v6ll); };
  Sim.prototype.v6Addrs = function (d, n) {
    var i = d.cfg.ifs[n];
    return (i.v6 || []).map(function (x) { var g = v6Parse(x.a); return { g: x.eui ? v6Net(g, 64).slice(0, 4).concat(eui64(d.macs[n])) : g, len: x.len }; });
  };
  Sim.prototype.v6Ll = function (d, n) { var i = d.cfg.ifs[n]; return i.v6ll ? v6Parse(i.v6ll) : [0xFE80, 0, 0, 0].concat(eui64(d.macs[n])); };
  /* Whether interface n of d answers to the IPv6 address g. A PC's address is typed in at set-up (@ip6). */
  Sim.prototype.has6 = function (d, n, g) {
    if (d.kind === 'pc') return !!d.v6 && (v6Same(d.v6.a, g) || v6Same(d.v6.ll, g));
    if (!this.v6On(d, n)) return false;
    return v6Same(this.v6Ll(d, n), g) || this.v6Addrs(d, n).some(function (x) { return v6Same(x.g, g); });
  };
  /* Where d sends an IPv6 packet for g: { self, n }, { n, hop }, or null. Connected prefixes, then static routes, the longest first. */
  Sim.prototype.route6 = function (d, g) {
    var s = this, c = d.cfg, best = null;
    if (d.kind === 'pc') {
      if (!d.v6) return null;
      if (v6Same(d.v6.a, g)) return { self: true, n: 'FastEthernet0' };
      if (!this.linked(d, 'FastEthernet0')) return null;
      if (v6In(g, d.v6.a, d.v6.len)) return { n: 'FastEthernet0', hop: g };
      return d.v6.gw && v6In(d.v6.gw, d.v6.a, d.v6.len) ? { n: 'FastEthernet0', hop: d.v6.gw } : null;
    }
    if (d.kind !== 'router') return null;
    c.order.forEach(function (n) { if (!best && s.has6(d, n, g) && !c.ifs[n].shut) best = { self: true, n: n }; });
    if (best) return best;
    var up = c.order.filter(function (n) { return s.v6On(d, n) && s.linked(d, n); });
    up.forEach(function (n) { s.v6Addrs(d, n).forEach(function (x) { if (v6In(g, x.g, x.len) && (!best || x.len > best.len)) best = { n: n, hop: g, len: x.len }; }); });
    (c.v6routes || []).forEach(function (r) {
      var pre = v6Parse(r.pre), hop = v6Parse(r.hop);
      if (!v6In(g, pre, r.len) || (best && r.len <= best.len)) return;
      up.forEach(function (n) { s.v6Addrs(d, n).forEach(function (x) { if (v6In(hop, x.g, x.len) && (!best || r.len > best.len)) best = { n: n, hop: hop, len: r.len }; }); });
    });
    return best;
  };
  /* One leg of an IPv6 journey. Neighbour discovery holds the first packet rather than dropping it, so nothing is lost on the way.
     A router passes packets on only with ipv6 unicast-routing. */
  Sim.prototype.travel6 = function (d, g) {
    var cur = d, hops = 0, r, fl, nb, k;
    while (hops++ < 8) {
      r = this.route6(cur, g);
      if (!r) return { ok: false };
      if (r.self) return { ok: true, at: cur, n: r.n };
      if (hops > 1 && !cur.cfg.v6uni) return { ok: false };
      fl = this.flood(cur, r.n, true); nb = null;
      for (k = 0; k < fl.ends.length; k++) if (this.has6(fl.ends[k].d, fl.ends[k].n, r.hop)) nb = fl.ends[k];
      if (!nb) return { ok: false };
      if (v6Same(r.hop, g)) return { ok: true, at: nb.d, n: nb.n };
      if (nb.d.kind !== 'router') return { ok: false };
      cur = nb.d;
    }
    return { ok: false };
  };
  /* The address a packet from d leaves with, by interface n */
  Sim.prototype.src6 = function (d, n) { if (d.kind === 'pc') return d.v6.a; var a = this.v6Addrs(d, n); return a.length ? a[0].g : this.v6Ll(d, n); };
  Sim.prototype.ping6 = function (d, g) {
    var r = this.route6(d, g), there, back;
    if (!r) return null;
    if (r.self) return true;
    there = this.travel6(d, g);
    if (!there.ok) return false;
    back = this.travel6(there.at, this.src6(d, r.n));
    return !!back.ok;
  };
  Sim.prototype.v6Brief = function (d) {
    var s = this, out = [];
    d.cfg.order.forEach(function (n) {
      var st = s.state(d, n);
      out.push(pad(n, 23) + '[' + st[0] + '/' + st[1] + ']');
      if (!s.v6On(d, n)) { out.push('    unassigned'); return; }
      out.push('    ' + v6Str(s.v6Ll(d, n)));
      s.v6Addrs(d, n).forEach(function (x) { out.push('    ' + v6Str(x.g)); });
    });
    return out.join('\n');
  };
  Sim.prototype.v6Table = function (d) {
    var s = this, c = d.cfg, rs = [];
    c.order.forEach(function (n) {
      if (!s.v6On(d, n) || !s.linked(d, n)) return;
      s.v6Addrs(d, n).forEach(function (x) {
        rs.push({ code: 'C', g: v6Net(x.g, x.len), len: x.len, via: 'via ' + n + ', directly connected', ad: '[0/0]' });
        rs.push({ code: 'L', g: x.g, len: 128, via: 'via ' + n + ', receive', ad: '[0/0]' });
      });
    });
    (c.v6routes || []).forEach(function (r) {
      var hop = v6Parse(r.hop);
      if (!s.route6(d, hop)) return;
      rs.push({ code: 'S', g: v6Parse(r.pre), len: r.len, via: 'via ' + v6Str(hop), ad: '[1/0]' });
    });
    rs.push({ code: 'L', g: [0xFF00, 0, 0, 0, 0, 0, 0, 0], len: 8, via: 'via Null0, receive', ad: '[0/0]' });
    var key = function (x) { return x.g.map(function (v) { return ('0000' + v.toString(16)).slice(-4); }).join('') + ('00' + x.len).slice(-3); };
    rs.sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
    var out = ['IPv6 Routing Table - default - ' + rs.length + ' entries', 'Codes: C - Connected, L - Local, S - Static, U - Per-user Static route', '       B - BGP, R - RIP, H - NHRP, I1 - ISIS L1',
      '       I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary, D - EIGRP', '       EX - EIGRP external, ND - ND Default, NDp - ND Prefix, DCE - Destination',
      '       NDr - Redirect, O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1', '       OE2 - OSPF ext 2, ON1 - OSPF NSSA ext 1, ON2 - OSPF NSSA ext 2'];
    rs.forEach(function (x) { out.push(pad(x.code, 4) + v6Str(x.g) + '/' + x.len + ' ' + x.ad, '     ' + x.via); });
    return out.join('\n');
  };

  /* ── Level 4: the clock. Time passes with each command: 2.357 seconds of it, so that times in the logs differ. A device's clock
     starts at 00:12:31 on 1 March 1993, as an unset router's does, and is shown with a * because nothing vouches for it. A device that
     has its time from NTP shows the time the practice network's time server gives (a morning in December 2026), without the *. ── */
  var T0 = Date.UTC(1993, 2, 1, 0, 12, 31, 104), NTP0 = Date.UTC(2026, 11, 11, 9, 15, 2, 311), WDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var two = function (n) { return ('0' + n).slice(-2); };
  Sim.prototype.when = function (d) { return new Date((d && d.ntpSync ? NTP0 : T0) + this.t * 2357); };
  Sim.prototype.clockText = function (d) {
    var t = this.when(d);
    return (d.ntpSync ? '' : '*') + two(t.getUTCHours()) + ':' + two(t.getUTCMinutes()) + ':' + two(t.getUTCSeconds()) + '.' + ('00' + t.getUTCMilliseconds()).slice(-3) + ' UTC ' + WDAY[t.getUTCDay()] + ' ' + MONTHS[t.getUTCMonth()] + ' ' + t.getUTCDate() + ' ' + t.getUTCFullYear();
  };
  /* service timestamps log datetime msec: each log message starts with the date and time ("*Mar  1 00:12:31.104: ") */
  Sim.prototype.stamp = function (d) {
    var t = this.when(d), how = d.cfg.stamps;
    if (how === 'uptime') { var up = 720 + Math.floor(this.t * 2.357); return two(Math.floor(up / 3600)) + ':' + two(Math.floor(up / 60) % 60) + ':' + two(up % 60) + ': '; }
    return (d.ntpSync ? '' : '*') + MONTHS[t.getUTCMonth()] + ' ' + (t.getUTCDate() < 10 ? ' ' : '') + t.getUTCDate() + ' ' + two(t.getUTCHours()) + ':' + two(t.getUTCMinutes()) + ':' + two(t.getUTCSeconds()) +
      (how === 'datetime msec' ? '.' + ('00' + t.getUTCMilliseconds()).slice(-3) : '') + ': ';
  };

  /* ── Level 4: logging. Every log message is kept count of on its device, as IOS does: at the console (unless logging console sets
     a quieter level), in a buffer in memory once logging buffered is on, and sent to each syslog server (logging host) when it is at
     the trap level or more severe. A severity is the digit in the message's name: %LINK-3-UPDOWN is level 3, errors. ── */
  var SEV = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'];
  var LOGANY = /^(?:[*.]?[A-Z][a-z]{2} [ \d]\d \d\d:\d\d:\d\d(?:\.\d{3})?: |\d\d:\d\d:\d\d: )?%[A-Z][A-Z0-9_]*-(\d)-[A-Z0-9_]+:/;
  var lvlOf = function (x, def) { return x ? SEV.indexOf(x) : def; };
  /* d.lg: { con, mon, buf, trap, hosts: { address: count }, lines: [the buffer] }, kept until a reload. Returns the line as shown. */
  Sim.prototype.logIt = function (d, text) {
    var m = /^%[A-Z][A-Z0-9_]*-(\d)-/.exec(text), sev = m ? +m[1] : 6, c = d.cfg, lc = c.log || {}, lg = d.lg, line = (c.stamps ? this.stamp(d) : '') + text;
    if (sev <= lvlOf(lc.con, 7)) lg.con++;
    if (lc.buf && sev <= lvlOf(lc.bufLvl, 7)) { lg.buf++; lg.lines.push(line); if (lg.lines.length > 60) lg.lines.shift(); }
    if (sev <= lvlOf(lc.trap, 6)) { lg.trap++; (lc.hosts || []).forEach(function (h) { lg.hosts[h] = (lg.hosts[h] || 0) + 1; }); }
    return line;
  };
  /* The log messages in what a command printed on device d are recorded there, and get their timestamps */
  Sim.prototype.logged = function (d, out) {
    if (typeof out !== 'string' || !out || out.indexOf('%') < 0 || !d || d.kind === 'pc') return out;
    var s = this;
    return out.split('\n').map(function (l) { return LOGLINE.test(l) ? s.logIt(d, l) : l; }).join('\n');
  };
  Sim.prototype.logShow = function (d) {
    var lc = d.cfg.log || {}, lg = d.lg, L = ['Syslog logging: enabled (0 messages dropped, 0 messages rate-limited, 0 flushes, 0 overruns, xml disabled, filtering disabled)', '', 'No Active Message Discriminator.', '', '', '',
      'No Inactive Message Discriminator.', '', ''];
    L.push('    Console logging: level ' + (lc.con || 'debugging') + ', ' + lg.con + ' messages logged, xml disabled,', '                     filtering disabled',
      '    Monitor logging: level debugging, ' + lg.mon + ' messages logged, xml disabled,', '                     filtering disabled');
    if (lc.buf) L.push('    Buffer logging:  level ' + (lc.bufLvl || 'debugging') + ', ' + lg.buf + ' messages logged, xml disabled,', '                    filtering disabled');
    else L.push('    Buffer logging:  disabled, xml disabled,', '                    filtering disabled');
    L.push('    Exception Logging: size (4096 bytes)', '    Count and timestamp logging messages: disabled', '    Persistent logging: disabled', '', 'No active filter modules.', '',
      '    Trap logging: level ' + (lc.trap || 'informational') + ', ' + lg.trap + ' message lines logged');
    (lc.hosts || []).forEach(function (h) {
      L.push('        Logging to ' + h + '  (udp port 514, audit disabled,', '              link up),', '              ' + (lg.hosts[h] || 0) + ' message lines logged,', '              0 message lines rate-limited,',
        '              0 message lines dropped-by-MD,', '              xml disabled, sequence number disabled', '              filtering disabled');
    });
    L.push('        Logging Source-Interface:       VRF Name:');
    if (lc.buf) { L.push('', 'Log Buffer (' + (lc.bufSize || 8192) + ' bytes):', ''); lg.lines.forEach(function (l) { L.push(l); }); }
    return L.join('\n');
  };

  /* ── Level 4: OSPF, routers that tell each other what they're joined to, and each work out the shortest way to every network ──
     cfg.ospf: { PID: { rid, nets: [{ a, w, area }], passive: [], pdef (passive-interface default), nopass: [], dio: '' | 'on' | 'always',
     ref (auto-cost reference-bandwidth, in megabits) } }. On an interface: ocost (ip ospf cost) and oarea ({ pid, area }, from
     ip ospf PID area A). d.orid is the router ID the process is using: chosen when it starts, and kept until clear ip ospf process or a
     reload. Each moment time passes, the neighbours and the routes are worked out again, and an adjacency that comes or goes is logged
     at both ends. One area, as the course teaches it; every OSPF network here is Ethernet, with a DR and a BDR. ── */
  var areaNum = function (a) { return /\./.test(String(a)) ? ipNum(a) : +a; };
  var bwOf = function (n) { return /^GigabitEthernet/.test(n) ? 1000 : 100; };
  /* The interfaces of router d that are in OSPF: { name: { pid, area, cost, passive } } */
  Sim.prototype.ospfIfs = function (d) {
    var c = d.cfg, out = {}, ps;
    if (d.kind !== 'router' || !c.ospf) return out;
    ps = keys(c.ospf).map(Number).sort(function (a, b) { return a - b; });
    if (!ps.length) return out;
    c.order.forEach(function (n) {
      var i = c.ifs[n], pid = null, area = null;
      if (!i.ip) return;
      if (i.oarea && c.ospf[i.oarea.pid]) { pid = i.oarea.pid; area = i.oarea.area; }
      else ps.forEach(function (p) { c.ospf[p].nets.forEach(function (x) { if (pid === null && inAddr({ a: x.a, w: x.w }, i.ip)) { pid = p; area = x.area; } }); });
      if (pid === null) return;
      var o = c.ospf[pid], pas = o.pdef ? o.nopass.indexOf(n) < 0 : o.passive.indexOf(n) >= 0;
      out[n] = { pid: pid, area: areaNum(area), at: String(area), cost: i.ocost || Math.max(1, Math.floor((o.ref || 100) / bwOf(n))), passive: pas };
    });
    return out;
  };
  /* The router ID a process would choose now: its router-id, or else the highest address on an interface that is up */
  Sim.prototype.ridFor = function (d) {
    var c = d.cfg, s = this, p = keys(c.ospf || {}).map(Number).sort(function (a, b) { return a - b; })[0], best = '';
    if (p === undefined) return '';
    if (c.ospf[p].rid) return c.ospf[p].rid;
    c.order.forEach(function (n) { var i = c.ifs[n]; if (i.ip && s.linked(d, n) && (!best || ipNum(i.ip) > ipNum(best))) best = i.ip; });
    return best;
  };
  var ospfOn = function (s) { return keys(s.devs).some(function (id) { var c = s.devs[id].cfg; return !!c.ospf && keys(c.ospf).length > 0; }); };
  Sim.prototype.ospfTick = function () {
    var s = this, prev = this.ospf || { adj: {} }, now = { adj: {}, nb: {}, ifs: {}, rt: {} }, out = [], rs, rid = {};
    if (!keys(prev.adj).length && !ospfOn(this)) { this.ospf = null; return ''; }
    rs = keys(s.devs).map(function (id) { return s.devs[id]; }).filter(function (d) { return d.kind === 'router' && d.cfg.ospf && keys(d.cfg.ospf).length; });
    rs.forEach(function (d) { if (!d.orid || d.ospfReset) d.orid = s.ridFor(d) || null; now.ifs[d.id] = s.ospfIfs(d); rid[d.id] = d.orid; now.nb[d.id] = []; });
    /* neighbours: another router's interface in OSPF on the same network, in the same area, neither of them passive */
    rs.forEach(function (d) {
      if (!d.orid) return;
      keys(now.ifs[d.id]).forEach(function (n) {
        var me = now.ifs[d.id][n], i = d.cfg.ifs[n], len = maskLen(i.mask);
        if (me.passive || !s.linked(d, n)) return;
        s.flood(d, n).ends.forEach(function (e) {
          if (e.d === d || e.d.kind !== 'router' || !now.ifs[e.d.id] || !e.d.orid || e.d.orid === d.orid) return;
          var him = now.ifs[e.d.id][e.n], j = e.d.cfg.ifs[e.n];
          if (!him || him.passive || him.area !== me.area || maskLen(j.mask) !== len || !inNet(j.ip, i.ip, len) || !s.linked(e.d, e.n)) return;
          now.nb[d.id].push({ me: n, d: e.d, n: e.n, rid: e.d.orid, addr: j.ip, pid: me.pid });
        });
      });
    });
    /* the DR and BDR of each network: the highest router IDs (every priority here is the default, 1) */
    var role = {};
    rs.forEach(function (d) {
      keys(now.ifs[d.id]).forEach(function (n) {
        var ids = [d.orid].concat(now.nb[d.id].filter(function (x) { return x.me === n; }).map(function (x) { return x.rid; })).filter(function (x) { return x; }).sort(function (a, b) { return ipNum(b) - ipNum(a); });
        role[d.id + ' ' + n] = { dr: ids[0], bdr: ids[1] || null };
      });
    });
    var roleOf = function (id, r) { return !r ? 'DOWN' : id === r.dr ? 'DR' : id === r.bdr ? 'BDR' : 'DROTHER'; };
    rs.forEach(function (d) {
      now.nb[d.id].forEach(function (x) {
        var r = role[d.id + ' ' + x.me], mine = roleOf(d.orid, r), his = roleOf(x.rid, r);
        x.full = mine !== 'DROTHER' || his !== 'DROTHER';
        x.state = (x.full ? 'FULL/' : '2WAY/') + his;
        if (x.full) { now.adj[d.id + '|' + x.me + '|' + x.rid] = { d: d.id, n: x.me, rid: x.rid, pid: x.pid }; d.arp[x.addr] = { mac: x.d.macs[x.n], n: x.me }; d.talked[x.me] = true; }   // the database is exchanged to each neighbour's own address
      });
    });
    now.role = role;
    /* the routes: the shortest way from each router to every network in OSPF, and to the router that hands out a default route */
    rs.forEach(function (src) {
      if (!src.orid) { now.rt[src.id] = []; return; }
      var dist = {}, first = {}, done = {}, q = [src.id], best = {}, out2 = [];
      dist[src.id] = 0; first[src.id] = [];
      while (true) {
        var u = null;
        keys(dist).forEach(function (id) { if (!done[id] && (u === null || dist[id] < dist[u])) u = id; });
        if (u === null) break;
        done[u] = true;
        (now.nb[u] || []).forEach(function (x) {
          var v = x.d.id, c = dist[u] + now.ifs[u][x.me].cost, fh = u === src.id ? [{ n: x.me, hop: x.addr }] : first[u];
          if (dist[v] === undefined || c < dist[v]) { dist[v] = c; first[v] = fh.slice(); }
          else if (c === dist[v]) fh.forEach(function (h) { if (!first[v].some(function (k) { return k.n === h.n && k.hop === h.hop; })) first[v].push(h); });
        });
      }
      var mine = {};
      src.cfg.order.forEach(function (n) { var i = src.cfg.ifs[n]; if (i.ip && s.linked(src, n)) mine[ipStr(netOf(i.ip, maskLen(i.mask))) + '/' + maskLen(i.mask)] = 1; });
      keys(dist).forEach(function (id) {
        if (id === src.id) return;
        var z = s.devs[id];
        keys(now.ifs[id]).forEach(function (m) {
          var j = z.cfg.ifs[m], len = maskLen(j.mask), k = ipStr(netOf(j.ip, len)) + '/' + len, c = dist[id] + now.ifs[id][m].cost;
          if (!s.linked(z, m) || mine[k]) return;
          if (!best[k] || c < best[k].cost) best[k] = { net: ipStr(netOf(j.ip, len)), len: len, cost: c, hops: first[id].slice(), code: 'O' };
          else if (c === best[k].cost) first[id].forEach(function (h) { if (!best[k].hops.some(function (x) { return x.n === h.n && x.hop === h.hop; })) best[k].hops.push(h); });
        });
      });
      /* default-information originate: a router with a default route of its own (or `always`) hands one out, as an external route of cost 1 */
      var asbr = keys(dist).filter(function (id) {
        if (id === src.id) return false;
        var z = s.devs[id], o = z.cfg.ospf[keys(z.cfg.ospf)[0]];
        return o.dio === 'always' || (o.dio === 'on' && z.cfg.routes.some(function (r) { return maskLen(r.mask) === 0 && s.route(z, r.hop); }));
      }), near = null;
      asbr.forEach(function (id) { if (near === null || dist[id] < dist[near]) near = id; });
      if (near !== null) {
        var hops = []; asbr.forEach(function (id) { if (dist[id] === dist[near]) first[id].forEach(function (h) { if (!hops.some(function (x) { return x.n === h.n && x.hop === h.hop; })) hops.push(h); }); });
        best['0.0.0.0/0'] = { net: '0.0.0.0', len: 0, cost: 1, hops: hops, code: 'O*E2' };
      }
      keys(best).forEach(function (k) { if (best[k].hops.length) out2.push(best[k]); });
      now.rt[src.id] = out2;
    });
    /* what changed, logged at each end */
    var reset = {};
    rs.forEach(function (d) { if (d.ospfReset) { reset[d.id] = true; d.ospfReset = false; } });
    keys(prev.adj).forEach(function (k) {
      var a = prev.adj[k], d = s.devs[a.d];
      if (now.adj[k] && !reset[a.d] && !keys(reset).some(function (id) { return s.devs[id] && s.devs[id].orid === a.rid; })) return;
      if (!d) return;
      var mine = now.ifs[a.d] && now.ifs[a.d][a.n], still = !!mine && !mine.passive && s.linked(d, a.n) && !reset[a.d];
      var line = s.logIt(d, '%OSPF-5-ADJCHG: Process ' + a.pid + ', Nbr ' + a.rid + ' on ' + a.n + ' from FULL to DOWN, Neighbor Down: ' + (still ? 'Dead timer expired' : 'Interface down or detached'));
      if (a.d === s.on) out.push(line);
      if (now.adj[k]) delete prev.adj[k];
    });
    keys(now.adj).forEach(function (k) {
      if (prev.adj[k]) return;
      var a = now.adj[k], d = s.devs[a.d], line = s.logIt(d, '%OSPF-5-ADJCHG: Process ' + a.pid + ', Nbr ' + a.rid + ' on ' + a.n + ' from LOADING to FULL, Loading Done');
      if (a.d === s.on) out.push(line);
    });
    this.ospf = now;
    return out.join('\n');
  };
  /* Routes from OSPF that a router uses: { net, len, cost, hops: [{ n, hop }], code } */
  Sim.prototype.ospfRoutes = function (d) { return this.ospf && this.ospf.rt[d.id] || []; };
  var ageOf = function (id, net) { var h = 0, t = id + net, k; for (k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) % 997; return '00:00:' + two(12 + h % 47); };
  Sim.prototype.ospfNbShow = function (d) {
    var nb = this.ospf && this.ospf.nb[d.id] || [], out = ['', 'Neighbor ID     Pri   State           Dead Time   Address         Interface'];
    nb.forEach(function (x) { var h = 0, t = d.id + x.rid, k; for (k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) % 97; out.push(pad(x.rid, 15) + lpad(1, 4) + '   ' + pad(x.state, 16) + pad('00:00:3' + (h % 10), 12) + pad(x.addr, 16) + x.me); });
    return out.join('\n');
  };
  Sim.prototype.ospfIfShow = function (d) {
    var s = this, ifs = this.ospfIfs(d), out = ['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C'];
    keys(ifs).forEach(function (n) {
      var x = ifs[n], i = d.cfg.ifs[n], nb = s.ospf && s.ospf.nb[d.id] ? s.ospf.nb[d.id].filter(function (y) { return y.me === n; }) : [], r = s.ospf && s.ospf.role && s.ospf.role[d.id + ' ' + n];
      var st = !s.linked(d, n) || !d.orid ? 'DOWN' : !r ? 'DR' : d.orid === r.dr ? 'DR' : d.orid === r.bdr ? 'BDR' : 'DROTHER';
      out.push(pad(shortName(n), 13) + pad(x.pid, 6) + pad(x.at, 16) + pad(i.ip + '/' + maskLen(i.mask), 19) + pad(x.cost, 6) + pad(st, 6) + nb.filter(function (y) { return y.full; }).length + '/' + nb.length);
    });
    return out.join('\n');
  };

  /* ── Level 4: HSRP, two routers that share one gateway address. i.hsrp: { GROUP: { ip, prio, pre } }. d.hsrp: each group's state on
     each interface ('GigabitEthernet0/0 1': 'Active'), and d.vip the virtual address it knows. The active router answers for the
     virtual address with the virtual MAC, 0000.0c07.acXX. The highest priority (then the highest address) wins an election; a router
     that comes later takes over from the active one only with preempt. ── */
  var vmac = function (g) { return '0000.0c07.ac' + ('0' + (+g).toString(16)).slice(-2); };
  var HS = { Init: 0, Listen: 1, Standby: 2, Active: 3 };
  Sim.prototype.hsrpTick = function () {
    var s = this, out = [], groups = {}, seen = {};
    var rs = keys(s.devs).map(function (id) { return s.devs[id]; }).filter(function (d) { return d.kind === 'router' && (keys(d.hsrp).length || d.cfg.order.some(function (n) { return d.cfg.ifs[n].hsrp; })); });
    if (!rs.length) return '';
    rs.forEach(function (d) {
      d.cfg.order.forEach(function (n) {
        var hs = d.cfg.ifs[n].hsrp;
        if (!hs || !d.cfg.ifs[n].ip || !s.linked(d, n)) return;
        keys(hs).forEach(function (g) {
          if (seen[d.id + ' ' + n + ' ' + g]) return;
          var mem = [{ d: d, n: n }];
          s.flood(d, n).ends.forEach(function (e) { if (e.d !== d && e.d.kind === 'router' && e.d.cfg.ifs[e.n].hsrp && e.d.cfg.ifs[e.n].hsrp[g] && s.linked(e.d, e.n)) mem.push(e); });
          mem.forEach(function (m) { seen[m.d.id + ' ' + m.n + ' ' + g] = 1; });
          groups[d.id + ' ' + n + ' ' + g] = { g: g, mem: mem };
        });
      });
    });
    var next = {}, vips = {};
    keys(groups).forEach(function (k) {
      var G = groups[k], g = G.g, cfg = function (m) { return m.d.cfg.ifs[m.n].hsrp[g]; }, was = function (m) { return m.d.hsrp[m.n + ' ' + g] || 'Init'; };
      var vip = ''; G.mem.forEach(function (m) { if (!vip && cfg(m).ip) vip = cfg(m).ip; });
      var rank = function (m) { return [cfg(m).prio || 100, ipNum(m.d.cfg.ifs[m.n].ip)]; }, beats = function (a, b) { var x = rank(a), y = rank(b); return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]); };
      var act = G.mem.filter(function (m) { return was(m) === 'Active'; })[0], top = G.mem.slice().sort(function (a, b) { return beats(a, b) ? -1 : 1; })[0], how = {};
      if (!vip) { G.mem.forEach(function (m) { next[m.d.id + ' ' + m.n + ' ' + g] = 'Init'; }); return; }
      if (!act) { act = G.mem.filter(function (m) { return was(m) === 'Standby'; })[0] || top; }
      else if (top !== act && cfg(top).pre && beats(top, act)) { how.coup = top; act = top; }
      var rest = G.mem.filter(function (m) { return m !== act; }).sort(function (a, b) { return beats(a, b) ? -1 : 1; });
      G.mem.forEach(function (m) { next[m.d.id + ' ' + m.n + ' ' + g] = m === act ? 'Active' : m === rest[0] ? 'Standby' : 'Listen'; vips[m.d.id + ' ' + m.n + ' ' + g] = vip; });
      G.coup = how.coup;
    });
    /* log what changed, on every router, as IOS words it */
    rs.forEach(function (d) {
      var ks = {};
      keys(d.hsrp).forEach(function (k) { ks[k] = 1; });
      keys(next).forEach(function (k) { if (k.indexOf(d.id + ' ') === 0) ks[k.slice(d.id.length + 1)] = 1; });
      keys(ks).forEach(function (k) {
        var a = d.hsrp[k] || 'Init', b = next[d.id + ' ' + k] || 'Init', n = k.split(' ')[0], g = k.split(' ')[1], steps = [];
        if (a === b) return;
        var coup = keys(groups).some(function (x) { return groups[x].coup && groups[x].coup.d === d && groups[x].coup.n === n && groups[x].g === g; });
        if (b === 'Init') steps = a === 'Listen' ? [] : [a + ' -> Init'];
        else if (b === 'Active') steps = a === 'Standby' ? ['Standby -> Active'] : coup ? ['Speak -> Active'] : ['Speak -> Standby', 'Standby -> Active'];
        else if (b === 'Standby') steps = a === 'Active' ? ['Active -> Speak', 'Speak -> Standby'] : ['Speak -> Standby'];
        else steps = a === 'Init' ? [] : [a + ' -> Listen'];
        steps.forEach(function (st) { var line = s.logIt(d, '%HSRP-5-STATECHANGE: ' + n + ' Grp ' + g + ' state ' + st); if (d.id === s.on) out.push(line); });
        if (b === 'Init') delete d.hsrp[k]; else d.hsrp[k] = b;
      });
      d.vip = {}; keys(vips).forEach(function (k) { if (k.indexOf(d.id + ' ') === 0) d.vip[k.slice(d.id.length + 1)] = vips[k]; });
    });
    return out.join('\n');
  };
  /* The group, if any, for which d is the active router answering for address ip on interface n */
  Sim.prototype.vipOf = function (d, n, ip) {
    var k, hs = d.hsrp || {};
    for (k in hs) if (hs[k] === 'Active' && k.split(' ')[0] === n && d.vip[k] === ip) return k.split(' ')[1];
    return null;
  };
  Sim.prototype.vipEnd = function (seg, ip) { for (var k = 0; k < seg.length; k++) if (seg[k].d.kind === 'router' && this.vipOf(seg[k].d, seg[k].n, ip)) return seg[k]; return null; };
  Sim.prototype.standbyShow = function (d) {
    var s = this, out = ['                     P indicates configured to preempt.', '                     |', 'Interface   Grp  Pri P State   Active          Standby         Virtual IP'];
    d.cfg.order.forEach(function (n) {
      var hs = d.cfg.ifs[n].hsrp;
      if (!hs) return;
      keys(hs).forEach(function (g) {
        var st = d.hsrp[n + ' ' + g] || 'Init', act = 'unknown', sby = 'unknown', vip = (d.vip && d.vip[n + ' ' + g]) || hs[g].ip || 'unknown';
        if (st !== 'Init') {
          keys(s.devs).forEach(function (id) {
            var x = s.devs[id];
            if (x.kind !== 'router') return;
            keys(x.hsrp).forEach(function (k) {
              var p = k.split(' '), ip = x.cfg.ifs[p[0]] && x.cfg.ifs[p[0]].ip;
              if (p[1] !== g || !x.vip || x.vip[k] !== vip) return;
              if (x.hsrp[k] === 'Active') act = x === d ? 'local' : ip;
              if (x.hsrp[k] === 'Standby') sby = x === d ? 'local' : ip;
            });
          });
        }
        out.push(pad(shortName(n), 12) + pad(g, 5) + pad(hs[g].prio || 100, 4) + (hs[g].pre ? 'P ' : '  ') + pad(st, 8) + pad(act, 16) + pad(sby, 16) + vip);
      });
    });
    return out.join('\n');
  };

  /* ── Level 4: NTP. cfg.ntp: the servers a device asks for the time (ntp server). A PC set up with @ntp is a time server of stratum 1,
     its clock kept by GPS. A device that reaches a server that knows the time takes it, one stratum further from the source, and from
     then on answers others itself, as an IOS router does. d.ntpSync: { srv, st (the server's stratum: this device's is one more), ref }.
     A real one takes a few minutes to settle. ── */
  Sim.prototype.ntpTick = function () {
    var s = this, ds = keys(s.devs).map(function (id) { return s.devs[id]; }).filter(function (d) { return d.cfg.ntp && d.cfg.ntp.length; }), pass;
    if (!ds.length) return '';
    for (pass = 0; pass < 3; pass++) ds.forEach(function (d) {
      var got = null;
      d.cfg.ntp.forEach(function (a) {
        var r = s.route(d, a), pk = { p: 'udp', t: 'ntp', src: r && !r.self ? d.cfg.ifs[r.n].ip : a, sp: 123, dp: 123 }, there = r && !r.self ? s.travel(d, a, pk) : { ok: false }, st;
        if (!there.ok || there.at === d) return;
        st = there.at.ntpSrc ? 1 : there.at.ntpSync ? there.at.ntpSync.st + 1 : 0;
        if (!st || st > 15 || !s.travel(there.at, pk.src, { p: 'udp', t: 'ntp', src: there.dst, sp: 123, dp: 123 }).ok) return;
        if (!got || st < got.st) got = { srv: a, st: st, ref: there.at.ntpSrc ? '.GPS.' : there.at.ntpSync.srv };
      });
      d.ntpSync = got;
    });
    return '';
  };
  Sim.prototype.ntpShow = function (d) {
    var s = this, out = ['  address         ref clock       st   when   poll reach  delay  offset   disp'];
    (d.cfg.ntp || []).forEach(function (a) {
      var sync = d.ntpSync && d.ntpSync.srv === a, w = (s.t * 2) % 64;
      if (sync) out.push('*~' + pad(a, 16) + pad(d.ntpSync.ref, 16) + lpad(d.ntpSync.st, 2) + lpad(w, 7) + lpad(64, 7) + lpad(377, 6) + lpad('1.000', 7) + lpad('0.500', 8) + lpad('1.937', 7));
      else out.push(' ~' + pad(a, 16) + pad('.INIT.', 16) + lpad(16, 2) + lpad('-', 7) + lpad(64, 7) + lpad(0, 6) + lpad('0.000', 7) + lpad('0.000', 8) + lpad('15937.', 7));
    });
    out.push(' * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured');
    return out.join('\n');
  };

  /* ── Level 4: traceroute. Probes go out with a time to live of 1, 2, 3 and so on; each router where one runs out answers from the
     interface it came in by, until the destination answers. !A is a router's access list refusing it, !H a router with no route on. ── */
  Sim.prototype.trace = function (d, dst) {
    var head = 'Type escape sequence to abort.\nTracing the route to ' + dst + '\nVRF info: (vrf in name/id, vrf out name/id)', out = [head], ttl, r = this.route(d, dst), src = r && !r.self ? d.cfg.ifs[r.n].ip : dst, ms = ['1 msec 0 msec 0 msec', '0 msec 1 msec 0 msec', '1 msec 1 msec 0 msec', '0 msec 0 msec 1 msec'];
    for (ttl = 1; ttl <= 30; ttl++) {
      var pk = { p: 'udp', t: 'trace', src: src, sp: 49152 + ttl, dp: 33434 + ttl, n: 3 }, res = r ? this.travel(d, dst, pk, ttl) : { ok: false }, by, addr, back;
      if (res.ok) { if (res.at === d || this.travel(res.at, pk.src, { p: 'icmp', t: 'unreachable', src: res.dst }).ok) { out.push(lpad(ttl, 3) + ' ' + res.dst + ' ' + ms[ttl % 4]); break; } out.push(lpad(ttl, 3) + '  *  *  * '); continue; }
      by = res.why === 'ttl' || res.why === 'acl' ? res.by : res.why === 'lost' && res.stuck && res.stuck !== d && res.stuck.kind === 'router' ? res.stuck : null;
      addr = by ? (res.why === 'acl' || res.why === 'ttl' ? by.cfg.ifs[res.n].ip : by.cfg.ifs[res.inIf].ip) : null;
      back = by && addr ? this.travel(by, pk.src, { p: 'icmp', t: res.why === 'ttl' ? 'time-exceeded' : 'unreachable', src: addr }).ok : false;
      if (!back) { out.push(lpad(ttl, 3) + '  *  *  * '); continue; }
      if (res.why === 'ttl') { out.push(lpad(ttl, 3) + ' ' + addr + ' ' + ms[ttl % 4]); continue; }
      out.push(lpad(ttl, 3) + ' ' + addr + (res.why === 'acl' ? ' !A  *  !A ' : ' !H  *  !H '));
      break;
    }
    return out.join('\n');
  };

  /* ── the console ── */
  Sim.prototype.prompt = function () {
    var d = this.dev(), h = d.cfg.host;
    if (d.kind === 'pc') return 'C:\\>';
    return h + ({ user: '>', priv: '#', config: '(config)#', if: '(config-if)#', range: '(config-if-range)#', line: '(config-line)#', vlan: '(config-vlan)#', subif: '(config-subif)#', dhcp: '(dhcp-config)#', stdacl: '(config-std-nacl)#', extacl: '(config-ext-nacl)#', router: '(config-router)#', radius: '(config-radius-server)#' })[this.mode];
  };
  Sim.prototype.fail = function (e, line, prompt) {
    var text = e.caret !== undefined ? spaces(prompt.length + e.caret) + '^\n% Invalid input detected at \'^\' marker.' : e.amb ? '% Ambiguous command:  "' + e.amb + '"' : e === INCOMPLETE ? '% Incomplete command.' : e.msg ? e.msg : String(e);
    if (!this.err) this.err = prompt + line + '\n' + text;
    return text;
  };
  /* Log messages (%LINK-3-UPDOWN: and the like) go to the console. A session over SSH doesn't see them, unless it asks with
     terminal monitor. */
  var LOGLINE = /^%[A-Z][A-Z0-9_]*-\d-[A-Z0-9_]+:/;
  /* From Level 4, a log message may start with its timestamp, and logging console can ask for only the more severe ones. */
  /* What a show command prints (show logging's buffer, say) is never a new message: its first `keep` lines are left alone. */
  Sim.prototype.exec = function (line) {
    var d = this.dev(), out = this.exec1(line), top = this.stack[this.stack.length - 1], lc = d && d.cfg.log, cl = lc && lc.con ? SEV.indexOf(lc.con) : 7, keep = this.keep || 0;
    var msg = function (l, k) { return k >= keep && LOGANY.test(l); };
    if (top && !top.mon && typeof out === 'string' && out) out = out.split('\n').filter(function (l, k) { return !msg(l, k); }).join('\n');
    else if (top && top.mon && typeof out === 'string' && out) out.split('\n').forEach(function (l, k) { if (msg(l, k)) d.lg.mon++; });
    else if (cl < 7 && typeof out === 'string' && out) out = out.split('\n').filter(function (l, k) { var m = k >= keep && LOGANY.exec(l); return !m || +m[1] <= cl; }).join('\n');
    return out;
  };
  /* Time passes with each command: port security learns and catches strangers, BPDU guard catches switches, a loop with no spanning
     tree storms, and channels come up or go down. What the console's own device says about it follows the command's output. */
  Sim.prototype.exec1 = function (line) {
    var d = this.dev(), po = this.chanStates(d), st = this.storms(d), out = this.exec0(line), more, shown = !this.pending && /^\s*(?:do\s+)?sh(?:ow?)?(?:\s|\||$)/i.test(line);
    this.t++; this.keep = shown && typeof out === 'string' && out ? out.split('\n').length : 0;
    if (!shown) out = this.logged(d, out);
    more = this.after(d, po, st);
    if (more) out = typeof out === 'string' && out ? out + '\n' + more : out || more;
    return out;
  };
  Sim.prototype.after = function (d, po, st) {
    var s = this, out = [], a = this.psTick(), b = this.stpTick(), c = this.hsrpTick(), e = this.ospfTick(), q = this.quietTick(), now;
    this.ntpTick();
    if (a) out.push(a); if (b) out.push(b); if (c) out.push(c); if (e) out.push(e); if (q) out.push(q);
    if (!d || this.dev() !== d) return out.join('\n');
    now = this.chanStates(d);
    keys(now).forEach(function (n) { if (po[n] !== undefined && po[n] === now[n]) return; if (po[n] === undefined && !now[n]) return; out.push(s.logIt(d, '%LINK-3-UPDOWN: Interface ' + n + ', changed state to ' + (now[n] ? 'up' : 'down')), s.logIt(d, '%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to ' + (now[n] ? 'up' : 'down'))); });
    now = this.storms(d);
    keys(now).forEach(function (v) {
      if (st[v]) return;
      var host = keys(s.devs).filter(function (id) { return s.devs[id].kind === 'pc'; }).map(function (id) { return s.devs[id].macs.FastEthernet0; }).sort()[0], ps = now[v].filter(function (n) { var p = s.peer(d.id, n); return p && p.d.kind === 'switch'; });
      if (ps.length > 1) out.push(s.logIt(d, '%SW_MATM-4-MACFLAP_NOTIF: Host ' + host + ' in vlan ' + v + ' is flapping between port ' + shortName(ps[0]) + ' and port ' + shortName(ps[1])));
    });
    return out.join('\n');
  };
  Sim.prototype.exec0 = function (line) {
    var prompt = this.prompt(), d = this.dev();
    if (this.pending) { var p = this.pending; this.pending = null; return p.call(this, line); }
    if (this.yes) { this.yes = false; if (/^\s*y(es)?\s*$/i.test(line)) return ''; }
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
    } catch (e) { if (e && e.stack) throw e; if (e && e.missing) return MISSING; return this.fail(e, line, prompt); }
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
    this.dhcpTick();
    if (k === 'enable') { c.end(); this.key('enable'); if (priv) return ''; return this.askEnable(0); }
    if (k === 'disable') { c.end(); this.key('disable'); this.mode = 'user'; return ''; }
    if (k === 'exit' || k === 'logout') { c.end(); this.key('exit'); return this.endSession(); }
    if (k === 'ssh') return this.ssh(c);
    if (k === 'configure') {
      var how = c.kw(['confirm', 'memory', 'network', 'overwrite-network', 'replace', 'revert', 'terminal'], true);
      if (how === 'replace') return this.replaceCmd(c);
      if (how && how !== 'terminal') return MISSING;
      c.end(); this.key('configure terminal'); this.mode = 'config'; this.ctx = null;
      return (how ? '' : 'Configuring from terminal, memory, or network [terminal]? \n') + 'Enter configuration commands, one per line.  End with CNTL/Z.';
    }
    if (k === 'show') return this.show(c);
    if (k === 'ping') { var to = c.word(); c.end(); this.key(v6Parse(to) ? 'ping ipv6' : 'ping'); return this.pingText(d, to); }
    if (k === 'traceroute') {
      var tt = c.word(); if (/^ip$/i.test(tt)) tt = c.word(); c.end();
      if (ipNum(tt) === null) { if (v6Parse(tt) || /^ipv6$/i.test(tt)) return MISSING; return '% Unrecognized host or address, or protocol not running.'; }
      this.key('traceroute'); return this.trace(d, tt);
    }
    if (k === 'copy') return this.copyCmd(c);
    if (k === 'delete') return this.deleteCmd(c);
    if (k === 'verify') return this.verifyCmd(c);
    if (k === 'test') return this.testAaa(c);
    if (k === 'dir') { if (c.more() && c.place().fs !== 'flash') { if (c.more()) c.rest(); return MISSING; } c.end(); this.key('show flash:'); return this.dirShow(d); }
    if (k === 'write') {
      var w = c.kw(['erase', 'memory', 'network', 'terminal'], true); c.end();
      if (!w || w === 'memory') { this.key('write memory'); d.startup = copy(d.cfg); return 'Building configuration...\n[OK]'; }
      if (w === 'erase') return this.erase(d);
      if (w === 'terminal') return this.running(d);
      return MISSING;
    }
    if (k === 'erase') { var what = c.kw(['flash:', 'nvram:', 'startup-config']); c.end(); if (what === 'flash:') return MISSING; return this.erase(d); }
    if (k === 'reload') { c.end(); this.key('reload'); return this.askReload(); }
    if (k === 'clear') {
      var cw = c.kw(['access-list', 'arp-cache', 'cdp', 'counters', 'host', 'interface', 'ip', 'line', 'logging', 'mac', 'mac-address-table']);
      if (cw === 'access-list') { c.kw(['counters']); var cn = c.more() ? c.word() : null; c.end(); if (cn) delete d.hits[cn]; else d.hits = {}; this.key('clear access-list counters'); return ''; }
      if (cw === 'ip' && d.kind === 'router' && c.more() && pick(c.ws[c.i].w, ['access-list', 'arp', 'dhcp', 'nat', 'ospf', 'route']) === 'ospf') {
        c.i++; var op = c.more() && /^\d+$/.test(c.ws[c.i].w) ? c.num(1, 65535) : null; c.kw(['process']); c.end(); this.key('clear ip ospf process');
        if (!d.cfg.ospf || !keys(d.cfg.ospf).length) return '';
        this.pending = function (ans) { if (/^y(es)?$/i.test(ans)) { d.ospfReset = true; d.orid = null; } return ''; };
        this.pending.blank = true;
        return 'Reset ' + (op ? 'OSPF process ' + op : 'ALL OSPF processes') + '? [no]: ';
      }
      if (cw === 'ip' && d.kind === 'router' && c.kw(['access-list', 'arp', 'dhcp', 'nat', 'ospf', 'route']) === 'nat') {
        c.kw(['statistics', 'translation']); var cs = c.word(); c.end();
        if (cs !== '*') return MISSING;
        this.key('clear ip nat translation'); d.xl = []; return '';           // the static ones stay: they're settings
      }
      if (c.more()) c.rest(); return MISSING;
    }
    if (k === 'terminal') {
      var tw = c.rest().trim().split(/\s+/), top = this.stack[this.stack.length - 1];
      if (top && /^mo/i.test(tw[0])) top.mon = true; else if (top && /^no$/i.test(tw[0]) && /^mo/i.test(tw[1] || '')) top.mon = false;
      return '';
    }
    return MISSING;
  };

  /* ssh -l USER ADDRESS: a session on another device, inside this one. The prompt becomes that device's, every command goes to it,
     and exit closes the connection and brings the console back to where it was. */
  Sim.prototype.ssh = function (c) {
    var s = this, user = null, addr = null, w;
    while (c.more()) {
      w = c.word();
      if (w === '-l') user = c.word();
      else if (w === '-v') c.num(1, 2);
      else if (/^-(c|m|o|p|vrf)$/.test(w)) c.word();
      else if (/^-/.test(w)) throw { caret: c.ws[c.i - 1].at + c.base };
      else { addr = w; c.end(); }
    }
    if (!addr) throw INCOMPLETE;
    this.key('ssh');
    if (user === null) return '(Loop’s practice devices want the user name after -l, as in ssh -l admin 192.168.1.2.)';
    if (ipNum(addr) === null) return '(Loop’s practice network has no names to look up. Use the device’s address.)';
    var me = this.dev(), r = this.route(me, addr), src = r && !r.self ? me.cfg.ifs[r.n].ip : addr, syn = { p: 'tcp', t: 'syn', src: src, sp: 49152, dp: 22 }, there = r ? this.travel(me, addr, syn) : { ok: false };
    if (!there.ok || !(there.at === me || this.travel(there.at, syn.src, { p: 'tcp', t: 'ack', src: there.dst, sp: 22, dp: syn.sp }).ok)) throw { msg: '% Connection timed out; remote host not responding' };
    var t = there.at, tc = t.cfg, vty = tc.vty;
    if (t.kind === 'pc' || !tc.rsa || (vty.transport && !/ssh|all/.test(vty.transport))) throw { msg: '% Connection refused by remote host' };
    if (vty.acl && !this.permits(t, vty.acl, syn, 1)) throw { msg: '% Connection refused by remote host' };      // access-class: not from there
    if (this.inQuiet(t, syn)) throw { msg: '% Connection refused by remote host' };                              // too many wrong passwords: quiet mode
    var as = null, open = function () {
      s.stack.push({ on: s.on, mode: s.mode, ctx: s.ctx, addr: addr, mon: false, user: user, src: src });
      var u = tc.aaa ? (tc.aaa.exec ? as : null) : vty.local ? tc.users[user] : null;
      s.on = t.id; s.mode = u && u.priv === 15 ? 'priv' : 'user'; s.ctx = null;
      if (tc.block && tc.block.ok) s.logIt(t, '%SEC_LOGIN-5-LOGIN_SUCCESS: Login Success [user: ' + user + '] [Source: ' + src + '] [localport: 22] at ' + s.dayTime(t));
      return tc.banner ? '\n' + tc.banner + '\n' : '';
    };
    if (!tc.aaa && !vty.local && !vty.login) return open();
    if (!tc.aaa && !vty.local && !vty.pw) return '\n[Connection to ' + addr + ' closed by foreign host]';
    var ask = function (tries) {
      s.pending = function (pw) {
        var u = tc.users[user], ok = vty.local ? !!u && (u.secret || u.pw) === pw : pw === vty.pw;
        if (tc.aaa) { as = s.aaaCheck(t, aaaList(tc, vty), user, pw, vty); ok = as.ok; }
        if (ok) return open();
        s.failed(t, user, src);
        if (tries < 2 && s.inQuiet(t, syn)) return s.said('[Connection to ' + addr + ' closed by foreign host]');
        if (tries >= 2) { if (!s.err) s.err = '% Authentication failed.'; return '% Authentication failed.'; }
        return ask(tries + 1);
      };
      return 'Password: ';
    };
    return ask(0);
  };
  Sim.prototype.erase = function (d) { this.key('erase startup-config'); d.startup = null; return 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete\n%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram'; };
  Sim.prototype.show = function (c) {
    var d = this.dev(), priv = this.mode === 'priv', list = (priv ? SHOW_PRIV : SHOW_USER).concat(d.kind === 'switch' ? SHOW_SWITCH : []);
    var k = c.kw(list), n;
    if (k === 'running-config') { c.end(); this.key('show running-config'); return this.running(d); }
    if (k === 'startup-config') { c.end(); this.key('show startup-config'); return d.startup ? 'Using ' + (this.config(d, d.startup).length + 1) + ' bytes\n' + this.config(d, d.startup) : 'startup-config is not present'; }
    if (k === 'ipv6') {
      var v6w = c.kw(['access-list', 'cef', 'dhcp', 'interface', 'neighbors', 'ospf', 'protocols', 'route', 'routers', 'traffic']);
      if (v6w === 'interface') { if (c.kw(['brief'], true)) { c.end(); this.key('show ipv6 interface brief'); return this.v6Brief(d); } if (c.more()) c.rest(); return MISSING; }
      if (v6w === 'route' && d.kind === 'router') { c.end(); this.key('show ipv6 route'); return this.v6Table(d); }
      if (c.more()) c.rest(); return MISSING;
    }
    if (k === 'standby') { var sb = c.kw(['all', 'brief', 'delay', 'internal', 'neighbors', 'redirect'], true); if (sb !== 'brief') { if (c.more()) c.rest(); return MISSING; } c.end(); this.key('show standby brief'); return this.standbyShow(d); }
    if (k === 'ntp') { var nw = c.kw(['associations', 'config', 'information', 'packets', 'status']); if (nw !== 'associations') { if (c.more()) c.rest(); return MISSING; } if (c.kw(['detail'], true)) { c.end(); return MISSING; } c.end(); this.key('show ntp associations'); return this.ntpShow(d); }
    if (k === 'logging') { if (c.more()) c.rest(); this.key('show logging'); return this.logShow(d); }
    if (k === 'login') { var lf = c.kw(['failures'], true); c.end(); this.key(lf ? 'show login failures' : 'show login'); return lf ? this.failShow(d) : this.loginShow(d); }
    if (k === 'flash:') { c.end(); this.key('show flash:'); return this.flashShow(d); }
    if (k === 'ip') {
      var k2 = c.kw(['access-lists', 'arp', 'bgp', 'cef', 'dhcp', 'eigrp', 'interface', 'nat', 'ospf', 'protocols', 'rip', 'route', 'ssh']);
      if (k2 === 'ospf' && d.kind === 'router') {
        var ow = c.more() && /^\d+$/.test(c.ws[c.i].w) ? (c.num(1, 65535), null) : null; ow = c.kw(['border-routers', 'database', 'interface', 'neighbor', 'statistics', 'summary-address', 'traffic']);
        if (ow === 'neighbor') { if (c.more()) { c.rest(); return MISSING; } this.key('show ip ospf neighbor'); return this.ospfNbShow(d); }
        if (ow === 'interface' && c.kw(['brief'], true)) { c.end(); this.key('show ip ospf interface brief'); return this.ospfIfShow(d); }
        if (c.more()) c.rest(); return MISSING;
      }
      if (k2 === 'interface') {
        if (c.kw(['brief'], true)) { c.end(); this.key('show ip interface brief'); return this.brief(d); }
        n = c.more() ? c.ifn(d) : null; c.end(); if (n && !d.cfg.ifs[n]) throw { msg: '%Invalid interface type and number' };
        var s = this;
        return d.cfg.order.filter(function (o) { return !n || o === n; }).map(function (o) { var i = d.cfg.ifs[o], st = s.state(d, o); return o + ' is ' + st[0] + ', line protocol is ' + st[1] + '\n' + (i.ip ? '  Internet address is ' + i.ip + '/' + maskLen(i.mask) + '\n  Broadcast address is 255.255.255.255' : '  Internet protocol processing disabled'); }).join('\n');
      }
      if (k2 === 'route') {
        var rw = d.kind === 'router' ? c.kw(['bgp', 'connected', 'eigrp', 'ospf', 'rip', 'static', 'summary'], true) : null;
        if (rw === 'bgp' || rw === 'eigrp' || rw === 'rip' || rw === 'summary') { if (c.more()) c.rest(); return MISSING; }
        c.end(); if (d.kind !== 'router') return 'Default gateway is ' + (d.cfg.gateway || 'not set') + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty'; this.key('show ip route'); return this.routeTable(d, rw);
      }
      if (k2 === 'ssh') { c.end(); this.key('show ip ssh'); return this.sshState(d); }
      if (k2 === 'arp') { c.end(); this.key('show arp'); return this.arpTable(d); }
      if (k2 === 'dhcp') {
        var k3 = c.kw(['binding', 'conflict', 'database', 'import', 'pool', 'relay', 'server'].concat(d.kind === 'switch' ? ['snooping'] : []));
        if (k3 === 'snooping') { if (c.kw(['binding', 'database', 'statistics'], true) !== 'binding') { if (c.more()) c.rest(); return MISSING; } c.end(); this.key('show ip dhcp snooping binding'); return this.snoopShow(d); }
        if (k3 !== 'binding') { if (c.more()) c.rest(); return MISSING; } if (c.more()) c.rest(); this.key('show ip dhcp binding'); return this.bindings(d);
      }
      if (k2 === 'access-lists') { var al = c.more() ? c.word() : null; c.end(); this.key('show access-lists'); return this.aclShow(d, al); }
      if (k2 === 'nat' && d.kind === 'router') { if (c.kw(['statistics', 'translations']) !== 'translations') { if (c.more()) c.rest(); return MISSING; } c.kw(['verbose'], true); c.end(); this.key('show ip nat translations'); return this.natShow(d); }
      return MISSING;
    }
    if (k === 'interfaces' && d.kind === 'switch' && c.more() && pick(c.ws[c.i].w, ['trunk']) === 'trunk' && /^[a-z]+$/i.test(c.ws[c.i].w)) { c.i++; c.end(); this.key('show interfaces trunk'); return this.trunks(d); }
    if (k === 'interfaces') { n = c.more() ? c.ifn(d) : null; c.end(); if (n && !d.cfg.ifs[n]) throw { msg: '%Invalid interface type and number' }; this.key('show interfaces'); return this.interfaces(d, n); }
    if (k === 'cdp') {
      var cw = c.kw(['entry', 'interface', 'neighbors', 'traffic']);
      if (!d.cfg.cdp) { if (c.more()) c.rest(); throw { msg: '% CDP is not enabled' }; }
      if (cw !== 'neighbors') { if (c.more()) c.rest(); return MISSING; }
      var det = !!c.kw(['detail'], true); c.end(); this.key(det ? 'show cdp neighbors detail' : 'show cdp neighbors'); return this.cdpTable(d, det);
    }
    if (k === 'lldp') {
      var lw = c.kw(['entry', 'errors', 'interface', 'neighbors', 'traffic']);
      if (!d.cfg.lldp) { if (c.more()) c.rest(); throw { msg: '% LLDP is not enabled' }; }
      if (lw !== 'neighbors' || c.more()) { if (c.more()) c.rest(); return MISSING; }
      this.key('show lldp neighbors'); return this.lldpTable(d);
    }
    if (k === 'access-lists') { var an = c.more() ? c.word() : null; c.end(); this.key('show access-lists'); return this.aclShow(d, an); }
    if (k === 'port-security') {
      if (!c.kw(['address', 'interface'], true)) { c.end(); return MISSING; }
      if (c.ws[c.i - 1].w.toLowerCase().indexOf('a') === 0) { c.end(); return MISSING; }
      n = c.ifn(d); c.end(); if (!d.cfg.ifs[n] || isSvi(n)) throw { msg: '%Invalid interface type and number' };
      this.key('show port-security interface'); return this.psShow(d, n);
    }
    if (k === 'spanning-tree') {
      var sv = c.kw(['active', 'blockedports', 'bridge', 'detail', 'inconsistentports', 'interface', 'root', 'summary', 'vlan'], true), vn;
      if (sv && sv !== 'vlan') { if (c.more()) c.rest(); return MISSING; }
      if (sv) vn = c.num(1, 4094);
      c.end(); this.key('show spanning-tree'); return this.stpShow(d, vn);
    }
    if (k === 'etherchannel') { var ew = c.kw(['detail', 'load-balance', 'port', 'port-channel', 'protocol', 'summary'], true); c.end(); if (ew !== 'summary') return MISSING; this.key('show etherchannel summary'); return this.chanShow(d); }
    if (k === 'vlan') { c.kw(['brief', 'id', 'name', 'summary'], true); c.end(); this.key('show vlan brief'); return this.vlanBrief(d); }
    if (k === 'mac' || k === 'mac-address-table') { if (k === 'mac') c.kw(['address-table']); c.end(); this.key('show mac address-table'); return this.macTable(d); }
    if (k === 'arp') { c.end(); this.key('show arp'); return this.arpTable(d); }
    if (k === 'version') { c.end(); this.key('show version'); return this.version(d); }
    if (k === 'history') { c.end(); return this.hist.map(function (h) { return '  ' + h; }).join('\n'); }
    if (k === 'clock') { c.end(); this.key('show clock'); return this.clockText(d); }
    if (k === 'ssh') { c.end(); return '%No SSHv2 server connections running.'; }
    return MISSING;
  };

  /* Questions the console asks: the next line typed is the answer. */
  Sim.prototype.askEnable = function (tries) {
    var c = this.dev().cfg, want = c.secret || c.enpw;
    if (!want && this.stack.length) throw { msg: '% No password set' };    // over a network line, enable needs a secret to check
    if (!want) { this.mode = 'priv'; return ''; }
    this.pending = function (typed) {
      if (typed === want) { this.mode = 'priv'; return ''; }
      if (tries >= 2) { if (!this.err) this.err = '% Bad secrets'; return '% Bad secrets'; }
      return this.askEnable(tries + 1);
    };
    return 'Password: ';
  };
  /* The connection over SSH closes, and the console is back on the device it was made from, in the mode it was made from. */
  Sim.prototype.hangUp = function () {
    var b = this.stack.pop();
    this.on = b.on; this.mode = b.mode; this.ctx = b.ctx; this.pending = null;
    return '\n[Connection to ' + b.addr + ' closed by foreign host]';
  };
  Sim.prototype.endSession = function () {
    var d = this.dev();
    if (this.stack.length) { this.key('exit ssh'); return this.hangUp(); }
    this.mode = 'user'; this.ctx = null;
    return d.cfg.host + ' con0 is now available\n\n\n\n\n\nPress RETURN to get started.\n\n' + this.startSession();
  };
  Sim.prototype.startSession = function () {
    var d = this.dev(), c = d.cfg, out = c.banner ? c.banner + '\n' : '', s = this;
    this.mode = 'user';
    var list = c.aaa ? aaaList(c, c.con) : null;
    if (list && list[0] !== 'none') {
      var askAaa = function (tries, name) {
        var pass = function (user) {
          s.pending = function (pw) {
            if (s.aaaCheck(d, list, user, pw, c.con).ok) return '';
            if (tries >= 2) return s.said('% Authentication failed') + '\n\n' + s.endSession();
            return '% Authentication failed\n\n' + askAaa(tries + 1, name);
          };
          return 'Password: ';
        };
        if (!name) return pass('');
        s.pending = pass; return 'Username: ';
      };
      return out + 'User Access Verification\n\n' + askAaa(0, list[0] !== 'enable' && list[0] !== 'line');
    }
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
      d.arp = {}; d.talked = {}; d.leases = {}; runtime(d); s.mode = 'user'; s.ctx = null;
      var im = s.pickImage(d);
      s.yes = true;      // the [confirm] was taken as given, so a y typed next answers it, and isn't a command
      if (s.stack.length) return 'Proceed with reload? [confirm]\n' + s.hangUp();     // the connection goes with the device
      var head ='Proceed with reload? [confirm]\n%SYS-5-RELOAD: Reload requested by console. Reload Reason: Reload Command.\n\n(The ' + d.kind + ' starts up again. A real one prints many lines here, and takes a few minutes.)\n' + im;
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
    if (m === 'subif') return LIST.subif;
    if (m === 'dhcp') return LIST.dhcp;
    if (m === 'stdacl' || m === 'extacl') return LIST.acl;
    if (m === 'router') return LIST.ospf;
    if (m === 'radius') return LIST.radius;
    if (m === 'if' || m === 'range') { if (d.kind === 'router') return LIST.ifRouter; return this.ctx.every(isSvi) ? LIST.ifSvi : LIST.ifSwitch; }
    return null;
  };
  Sim.prototype.cfgCmd = function (c) {
    var d = this.dev(), sub = this.subList(), glob = d.kind === 'router' ? LIST.router : LIST.switch, w = c.ws[0].w, k;
    if ((this.mode === 'stdacl' || this.mode === 'extacl') && /^\d+$/.test(w)) return this.aclCmd(c);     // an entry with its own sequence number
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
  Sim.prototype.leave = function () {
    var top = this.stack[this.stack.length - 1];
    this.mode = 'priv'; this.ctx = null;
    return '%SYS-5-CONFIG_I: Configured from console by ' + (top ? top.user + ' on vty0 (' + top.src + ')' : 'console');
  };
  var ALGS = { md5: 0, sha256: 8, scrypt: 9 };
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
      if (neg) { x = c.ifn(d); c.end(); if ((isSvi(x) && x !== 'Vlan1' || isSub(x)) && cf.ifs[x]) { delete cf.ifs[x]; cf.order.splice(cf.order.indexOf(x), 1); return ''; } throw { msg: '% Removal of physical interfaces is not permitted' }; }
      if (c.kw(['range'], true)) return this.range(c);
      x = c.ifn(d); c.end(); this.key(isSub(x) ? 'interface sub' : 'interface');
      if (!cf.ifs[x]) {
        if (isSvi(x) && d.kind === 'switch' && sviNum(x) >= 1 && sviNum(x) <= 4094) { cf.ifs[x] = iface(false); cf.order.push(x); d.macs[x] = d.macs.Vlan1; }
        else if (isSub(x) && d.kind === 'router' && cf.ifs[parentOf(x)] && subNum(x) >= 1) { cf.ifs[x] = iface(false); cf.order.push(x); d.macs[x] = d.macs[parentOf(x)]; tidy(cf); }
        else if (isPo(x) && d.kind === 'switch' && +x.slice(12) >= 1 && +x.slice(12) <= 6) this.makePo(d, x, null);
        else throw { msg: '%Invalid interface type and number' };
      }
      this.mode = isSub(x) ? 'subif' : 'if'; this.ctx = [x]; return '';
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
      x = c.kw(['algorithm-type', 'password', 'secret']); var alg = 0;
      if (x === 'algorithm-type') { alg = ALGS[c.kw(['md5', 'scrypt', 'sha256'])]; x = c.kw(['secret']); }
      if (neg) { c.rest && c.more() && c.rest(); if (x === 'secret') { cf.secret = ''; delete cf.secAlg; } else cf.enpw = ''; return ''; }
      if (c.more() && /^(0|5|7|8|9|level)$/.test(c.ws[c.i].w)) { if (c.ws[c.i].w === '0') c.i++; else return MISSING; }
      var pw = c.word(); c.end(); this.key(alg ? 'enable algorithm-type' : 'enable ' + x);
      if (x === 'secret') { cf.secret = pw; if (alg) cf.secAlg = alg; else delete cf.secAlg; } else cf.enpw = pw;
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
      if (x === 'timestamps') return this.stampsCmd(c, neg);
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
      if (x === 'http') { var hw = c.kw(['access-class', 'authentication', 'client', 'max-connections', 'path', 'port', 'secure-port', 'secure-server', 'server', 'timeout-policy']); if (hw === 'server' || hw === 'secure-server') { c.end(); this.key((neg ? 'no ' : '') + 'ip http ' + hw); cf[hw === 'server' ? 'http' : 'https'] = !neg; return ''; } if (c.more()) c.rest(); return ''; }
      if (x === 'routing' || x === 'cef' || x === 'forward-protocol') { if (c.more()) c.rest(); return ''; }
      if (x === 'dhcp') return this.dhcpGlobal(c, neg);
      if (x === 'access-list') {
        var at = c.kw(['extended', 'helper', 'log-update', 'logging', 'resequence', 'role-based', 'standard']), an;
        if (at !== 'standard' && at !== 'extended') { if (c.more()) c.rest(); return MISSING; }
        an = c.word(); c.end();
        if (/^\d+$/.test(an) && aclType(an) !== at) throw { caret: c.ws[c.ws.length - 1].at + c.base };
        if (neg) { delete cf.acls[an]; return ''; }
        if (cf.acls[an] && cf.acls[an].type !== at) throw { msg: '% A named ' + cf.acls[an].type + ' IP access list with this name already exists' };
        this.key('ip access-list ' + at);
        if (!cf.acls[an]) cf.acls[an] = { type: at, named: !/^\d+$/.test(an), list: [] };
        this.mode = at === 'standard' ? 'stdacl' : 'extacl'; this.ctx = an; return '';
      }
      if (x === 'nat' && d.kind === 'router') return this.natGlobal(c, neg);
      return MISSING;
    }
    if (k === 'username') {
      var u = c.word(), priv = 0, sec = null, plain = null, ual = 0;
      if (neg) { if (c.more()) c.rest(); delete cf.users[u]; return ''; }
      while (c.more()) {
        var o = c.kw(['algorithm-type', 'password', 'privilege', 'secret']);
        if (o === 'privilege') priv = c.num(0, 15);
        else if (o === 'algorithm-type') { ual = ALGS[c.kw(['md5', 'scrypt', 'sha256'])]; if (!c.more() || pick(c.ws[c.i].w, ['secret']) !== 'secret') { if (c.more()) throw { caret: c.at() }; throw INCOMPLETE; } }
        else if (o === 'secret') { if (c.more() && c.ws[c.i].w === '0') c.i++; sec = c.word(); }
        else if (o === 'password') { if (c.more() && c.ws[c.i].w === '0') c.i++; plain = c.word(); }
        else return MISSING;
      }
      if (sec === null && plain === null) throw INCOMPLETE;
      this.key(ual ? 'username algorithm-type' : 'username'); cf.users[u] = { priv: priv, secret: sec || '', pw: sec ? '' : plain }; if (ual) cf.users[u].alg = ual;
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
    if (k === 'cdp' || k === 'lldp') {
      var cr = c.kw(k === 'cdp' ? ['advertise-v2', 'holdtime', 'run', 'timer', 'tlv'] : ['holdtime', 'reinit', 'run', 'timer', 'tlv-select'], true);
      if (cr === 'run') { c.end(); this.key((neg ? 'no ' : '') + k + ' run'); cf[k] = !neg; return ''; }
      if (c.more()) c.rest(); return '';
    }
    if (k === 'logging') return this.logCmd(c, neg);
    if (k === 'login') return this.loginCmd(c, neg);
    if (k === 'aaa') return this.aaaCmd(c, neg);
    if (k === 'radius') return this.radiusGlobal(c, neg);
    if (k === 'boot') return this.bootCmd(c, neg);
    if (k === 'ntp') return this.ntpCmd(c, neg);
    if (k === 'router' && d.kind === 'router') return this.routerGlobal(c, neg);
    if (k === 'ipv6' && d.kind === 'router') return this.v6Global(c, neg);
    if (k === 'spanning-tree') return d.kind === 'switch' ? this.stpGlobal(c, neg) : MISSING;
    if (k === 'access-list') {
      x = c.word();
      if (neg) { if (c.more()) c.rest(); delete cf.acls[x]; return ''; }                 // no access-list 10 ... takes the whole list out
      var ty = aclType(x);
      if (!ty) throw { caret: c.ws[c.i - 1].at + c.base };
      var act = c.kw(['deny', 'dynamic', 'permit', 'remark']);
      if (act === 'dynamic') { c.rest(); return MISSING; }
      var e = aclEntry(c, ty, act);
      if (cf.acls[x] && cf.acls[x].named) throw { msg: '% ' + x + ' is a named list. Edit it with `ip access-list ' + ty + ' ' + x + '`.' };
      this.key('access-list ' + ty); this.key(act === 'remark' ? 'remark' : 'acl ' + (ty === 'standard' ? 'wildcard' : 'proto'));
      return this.addEntry(x, ty, false, e);
    }
    return MISSING;
  };
  /* Inside ip access-list standard or extended: an entry, maybe with a sequence number of its own, or no and a sequence number */
  Sim.prototype.aclCmd = function (c) {
    var cf = this.dev().cfg, name = this.ctx, l = cf.acls[name], ty = l.type, seq, neg = false, act, e, w = c.ws[0].w;
    if (/^no$/i.test(w)) { neg = true; c.i = 1; if (!c.more()) throw INCOMPLETE; w = c.ws[c.i].w; }
    if (/^\d+$/.test(w)) {
      seq = c.num(1, 2147483647);
      if (neg) { c.end(); l.list = l.list.filter(function (x) { return x.seq !== seq; }); return ''; }
    }
    act = c.kw(['deny', 'permit', 'remark']);
    e = aclEntry(c, ty, act);
    if (neg) { l.list = l.list.filter(function (x) { return !sameEntry(x, e); }); return ''; }
    this.key(act === 'remark' ? 'remark' : 'acl ' + (ty === 'standard' ? 'wildcard' : 'proto'));
    return this.addEntry(name, ty, l.named, e, seq);
  };
  /* ip nat pool, and ip nat inside source: static, or a list with an interface or a pool, and overload */
  Sim.prototype.natGlobal = function (c, neg) {
    var cf = this.dev().cfg, d = this.dev(), y = c.kw(['create', 'inside', 'log', 'outside', 'pool', 'service', 'settings', 'source', 'switchover', 'translation']), nm, a, b, m, at;
    if (y === 'pool') {
      nm = c.word();
      if (neg) { if (c.more()) c.rest(); delete cf.nat.pools[nm]; return ''; }
      a = c.ip(); b = c.ip(); at = c.kw(['netmask', 'prefix-length']);
      if (at === 'netmask') { m = c.ip(); if (maskLen(m) < 0) throw { caret: c.ws[c.i - 1].at + c.base }; } else m = ipStr(maskOf(c.num(1, 32)));
      c.end();
      if (ipNum(b) < ipNum(a)) throw { msg: '%End address less than starting address' };
      this.key('ip nat pool'); cf.nat.pools[nm] = { start: a, end: b, mask: m }; return '';
    }
    if (y !== 'inside') { if (c.more()) c.rest(); return MISSING; }
    if (c.kw(['destination', 'source']) !== 'source') { if (c.more()) c.rest(); return MISSING; }
    y = c.kw(['list', 'route-map', 'static']);
    if (y === 'static') {
      a = c.ip(); b = c.ip(); c.end();
      cf.nat.statics = cf.nat.statics.filter(function (x) { return x.l !== a; });
      if (!neg) { this.key('ip nat inside source static'); cf.nat.statics.push({ l: a, g: b }); }
      d.xl = d.xl.filter(function (x) { return x.il !== a; });
      return '';
    }
    if (y !== 'list') { if (c.more()) c.rest(); return MISSING; }
    nm = c.word(); at = c.kw(['interface', 'pool']);
    var r = { acl: nm }, pool = at === 'pool' ? c.word() : null, ifn = at === 'interface' ? c.ifn(d) : null;
    if (ifn && !cf.ifs[ifn]) throw { msg: '%Invalid interface type and number' };
    if (ifn) r.iface = ifn; else r.pool = pool;
    r.overload = !!c.kw(['overload'], true); c.end();
    cf.nat.rules = cf.nat.rules.filter(function (x) { return x.acl !== nm; });
    if (!neg) { this.key(r.overload ? 'nat overload' : 'nat pool rule'); cf.nat.rules.push(r); }
    return '';
  };
  /* ── Level 4's configuration commands ── */
  /* service timestamps log datetime [msec], or uptime (debug messages' own timestamps are taken, and change nothing here) */
  Sim.prototype.stampsCmd = function (c, neg) {
    var cf = this.dev().cfg, kind = c.kw(['debug', 'log'], true), how = 'uptime', w;
    if (neg) { if (c.more()) c.rest(); if (kind !== 'debug') delete cf.stamps; return ''; }
    if (c.more()) {
      w = c.kw(['datetime', 'uptime']);
      if (w === 'datetime') { how = 'datetime'; while (c.more()) { var o = c.kw(['localtime', 'msec', 'show-timezone', 'year']); if (o === 'msec') how = 'datetime msec'; } }
      else c.end();
    }
    this.key('service timestamps');
    if (kind === 'log') cf.stamps = how;
    return '';
  };
  /* logging buffered [size] [level], logging host A.B.C.D (or logging A.B.C.D), logging trap LEVEL, logging console LEVEL */
  var lvlWord = function (c) {
    if (!c.more()) throw INCOMPLETE;
    var w = c.ws[c.i].w;
    if (/^\d+$/.test(w)) { var n = c.num(0, 7); return SEV[n]; }
    return c.kw(SEV);
  };
  Sim.prototype.logCmd = function (c, neg) {
    var cf = this.dev().cfg, lc = cf.log || {}, s = this, w, h, done = function () { var k; for (k in lc) if (lc[k] && (!Array.isArray(lc[k]) || lc[k].length)) { cf.log = lc; return ''; } delete cf.log; return ''; };
    if (c.more() && ipNum(c.ws[c.i].w) !== null) w = 'host';
    else w = c.kw(['alarm', 'buffered', 'console', 'discriminator', 'event', 'exception', 'facility', 'history', 'host', 'monitor', 'on', 'origin-id', 'persistent', 'queue-limit', 'rate-limit', 'reload', 'server-arp', 'source-interface', 'synchronous', 'trap', 'userinfo']);
    if (w === 'buffered') {
      if (neg) { if (c.more()) c.rest(); delete lc.buf; delete lc.bufSize; delete lc.bufLvl; return done(); }
      var size = 0, lv = '';
      if (c.more() && /^\d+$/.test(c.ws[c.i].w) && +c.ws[c.i].w > 7) size = c.num(4096, 2147483647);
      if (c.more()) lv = lvlWord(c);
      c.end(); this.key('logging buffered');
      lc.buf = true; if (size) lc.bufSize = size; else delete lc.bufSize; if (lv && lv !== 'debugging') lc.bufLvl = lv; else delete lc.bufLvl;
      return done();
    }
    if (w === 'host') {
      h = c.ip(); c.end();
      lc.hosts = (lc.hosts || []).filter(function (x) { return x !== h; });
      if (!neg) { this.key('logging host'); lc.hosts.push(h); }
      return done();
    }
    if (w === 'trap' || w === 'console') {
      if (neg) { if (c.more()) c.rest(); delete lc[w === 'trap' ? 'trap' : 'con']; return done(); }
      var l = lvlWord(c); c.end(); this.key('logging ' + w);
      if (w === 'trap') { if (l === 'informational') delete lc.trap; else lc.trap = l; }
      else { if (l === 'debugging') delete lc.con; else lc.con = l; }
      return done();
    }
    if (c.more()) c.rest();
    return '';
  };
  /* ntp server A.B.C.D: ask that server for the time */
  Sim.prototype.ntpCmd = function (c, neg) {
    var cf = this.dev().cfg, w = c.kw(['access-group', 'authenticate', 'authentication-key', 'broadcastdelay', 'clock-period', 'logging', 'master', 'max-associations', 'peer', 'server', 'source', 'trusted-key', 'update-calendar']), a;
    if (w !== 'server') { if (c.more()) c.rest(); return MISSING; }
    a = c.ip(); if (c.more() && c.kw(['key', 'maxpoll', 'minpoll', 'prefer', 'source', 'version']) !== 'prefer') { if (c.more()) c.rest(); } else c.end();
    cf.ntp = (cf.ntp || []).filter(function (x) { return x !== a; });
    if (!neg) { this.key('ntp server'); cf.ntp.push(a); }
    if (!cf.ntp.length) delete cf.ntp;
    return '';
  };
  /* router ospf PID opens the process's own mode, (config-router)#. On IOS the process picks its router ID as it starts. */
  Sim.prototype.routerGlobal = function (c, neg) {
    var d = this.dev(), cf = d.cfg, w = c.kw(['bgp', 'eigrp', 'isis', 'iso-igrp', 'lisp', 'mobile', 'odr', 'ospf', 'ospfv3', 'rip']), pid;
    if (w !== 'ospf') { if (c.more()) c.rest(); return MISSING; }
    pid = c.num(1, 65535); if (c.more()) { c.kw(['vrf']); c.rest(); return MISSING; }
    if (neg) { if (cf.ospf) { delete cf.ospf[pid]; cf.order.forEach(function (n) { var i = cf.ifs[n]; if (i.oarea && i.oarea.pid === pid) delete i.oarea; }); if (!keys(cf.ospf).length) { delete cf.ospf; d.orid = null; } } return ''; }
    this.key('router ospf');
    if (!cf.ospf) cf.ospf = {};
    if (!cf.ospf[pid]) { cf.ospf[pid] = { rid: '', nets: [], passive: [], pdef: false, nopass: [], dio: '', ref: 100 }; if (!d.orid) d.orid = this.ridFor(d) || null; }
    this.mode = 'router'; this.ctx = pid; return '';
  };
  /* Inside router ospf */
  Sim.prototype.routerCmd = function (k, c, neg) {
    var d = this.dev(), cf = d.cfg, o = cf.ospf[this.ctx], s = this, a, w, ar, n, x;
    if (k === 'router-id') {
      if (neg) { if (c.more()) c.rest(); o.rid = ''; }
      else { a = c.ip(); c.end(); o.rid = a; }
      this.key('router-id');
      var want = this.ridFor(d);
      if (d.orid && want !== d.orid && keys(this.ospfIfs(d)).length) return '% OSPF: Reload or use "clear ip ospf process" command, for this to take effect';
      d.orid = want || null; return '';
    }
    if (k === 'network') {
      a = c.ip(); w = c.ip(); c.kw(['area']); if (!c.more()) throw INCOMPLETE;
      ar = c.ws[c.i].w; if (!/^\d+$/.test(ar) && ipNum(ar) === null) throw { caret: c.at() }; c.i++; c.end();
      if (/^\d+$/.test(ar) && +ar > 4294967295) throw { caret: c.ws[c.i - 1].at + c.base };
      a = ipStr((ipNum(a) & maskInv(w)) >>> 0);
      x = o.nets.filter(function (y) { return y.a === a && y.w === w; })[0];
      if (neg) { o.nets = o.nets.filter(function (y) { return y !== x; }); return ''; }
      this.key('network area');
      if (x && x.area !== ar) throw { msg: '% Network ' + a + ' ' + w + ' is already in area ' + x.area };
      if (!x) o.nets.push({ a: a, w: w, area: ar });
      return '';
    }
    if (k === 'passive-interface') {
      this.key('passive-interface');
      if (c.kw(['default'], true)) { c.end(); o.pdef = !neg; o.nopass = []; o.passive = []; return ''; }
      n = c.ifn(d); c.end();
      if (!cf.ifs[n]) throw { msg: '%Invalid interface type and number' };
      if (o.pdef) { o.nopass = o.nopass.filter(function (y) { return y !== n; }); if (neg) o.nopass.push(n); }
      else { o.passive = o.passive.filter(function (y) { return y !== n; }); if (!neg) o.passive.push(n); }
      var order = function (l) { return cf.order.filter(function (y) { return l.indexOf(y) >= 0; }); };
      o.nopass = order(o.nopass); o.passive = order(o.passive);
      return '';
    }
    if (k === 'default-information') {
      c.kw(['originate']); var al = false;
      while (c.more()) { var dw = c.kw(['always', 'metric', 'metric-type', 'route-map']); if (dw === 'always') al = true; else return MISSING; }
      this.key('default-information originate'); o.dio = neg ? '' : al ? 'always' : 'on'; return '';
    }
    if (k === 'auto-cost') {
      c.kw(['reference-bandwidth']);
      if (neg) { if (c.more()) c.rest(); o.ref = 100; return ''; }
      var bw = c.num(1, 4294967); c.end(); this.key('auto-cost reference-bandwidth'); o.ref = bw;
      return '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.';
    }
    if (k === 'log-adjacency-changes' || k === 'maximum-paths') { if (c.more()) c.rest(); return ''; }
    if (c.more()) c.rest();
    return MISSING;
  };
  /* ipv6 unicast-routing, and ipv6 route PREFIX/LEN NEXT-HOP */
  var v6Pre = function (c) {
    if (!c.more()) throw INCOMPLETE;
    var w = c.ws[c.i].w, m = /^([0-9a-fA-F:]+)\/(\d{1,3})$/.exec(w), g = m && v6Parse(m[1]);
    if (!g || +m[2] > 128) throw { caret: c.at() };
    c.i++; return { g: g, len: +m[2] };
  };
  Sim.prototype.v6Global = function (c, neg) {
    var cf = this.dev().cfg, w = c.kw(['access-list', 'cef', 'dhcp', 'general-prefix', 'host', 'local', 'nd', 'neighbor', 'route', 'router', 'unicast-routing']), p, hop, k;
    if (w === 'unicast-routing') { c.end(); this.key('ipv6 unicast-routing'); if (neg) delete cf.v6uni; else cf.v6uni = true; return ''; }
    if (w === 'cef') { if (c.more()) c.rest(); return ''; }
    if (w !== 'route') { if (c.more()) c.rest(); return MISSING; }
    p = v6Pre(c); if (!c.more()) throw INCOMPLETE;
    hop = v6Parse(c.ws[c.i].w); if (!hop) { if (ifName(c.ws[c.i].w.replace(/[\d\/.]+$/, ''), '')) { c.rest(); return MISSING; } throw { caret: c.at() }; }
    c.i++; if (c.more()) c.num(1, 254); c.end(); this.key('ipv6 route');
    k = { pre: v6Str(v6Net(p.g, p.len)), len: p.len, hop: v6Str(hop) };
    cf.v6routes = (cf.v6routes || []).filter(function (r) { return !(r.pre === k.pre && r.len === k.len && r.hop === k.hop); });
    if (!neg) cf.v6routes.push(k);
    if (!cf.v6routes.length) delete cf.v6routes;
    return '';
  };
  /* On an interface: ip ospf cost N, ip ospf PID area A */
  Sim.prototype.ospfIf = function (c, neg, each) {
    var d = this.dev(), cf = d.cfg, s = this, w;
    if (c.more() && /^\d+$/.test(c.ws[c.i].w)) {
      var pid = c.num(1, 65535); c.kw(['area']); if (!c.more()) throw INCOMPLETE;
      var ar = c.ws[c.i].w; if (!/^\d+$/.test(ar) && ipNum(ar) === null) throw { caret: c.at() }; c.i++; c.end();
      this.key('ip ospf area');
      if (neg) return each(function (n, i) { delete i.oarea; });
      if (!cf.ospf) cf.ospf = {};
      if (!cf.ospf[pid]) { cf.ospf[pid] = { rid: '', nets: [], passive: [], pdef: false, nopass: [], dio: '', ref: 100 }; if (!d.orid) d.orid = this.ridFor(d) || null; }
      return each(function (n, i) { i.oarea = { pid: pid, area: ar }; });
    }
    w = c.kw(['authentication', 'authentication-key', 'bfd', 'cost', 'database-filter', 'dead-interval', 'demand-circuit', 'hello-interval', 'message-digest-key', 'mtu-ignore', 'network', 'priority', 'retransmit-interval', 'shutdown', 'transmit-delay']);
    if (w !== 'cost') { if (c.more()) c.rest(); return MISSING; }
    if (neg) { if (c.more()) c.rest(); return each(function (n, i) { delete i.ocost; }); }
    var cost = c.num(1, 65535); c.end(); this.key('ip ospf cost');
    return each(function (n, i) { i.ocost = cost; });
  };
  /* On an interface: ipv6 address X/LEN [eui-64], ipv6 address FE80::X link-local, ipv6 enable */
  Sim.prototype.v6If = function (c, neg, each) {
    var d = this.dev(), w = c.kw(['access-list', 'address', 'cef', 'dhcp', 'enable', 'mtu', 'nd', 'ospf', 'redirects', 'traffic-filter', 'unnumbered', 'unreachables']), g, p;
    if (w === 'enable') { c.end(); this.key('ipv6 enable'); return each(function (n, i) { if (neg) delete i.v6on; else i.v6on = true; }); }
    if (w !== 'address') { if (c.more()) c.rest(); return MISSING; }
    if (neg && !c.more()) return each(function (n, i) { delete i.v6; delete i.v6ll; });
    if (this.ctx.length > 1) throw { caret: 0 };
    if (!c.more()) throw INCOMPLETE;
    if (/^[0-9a-fA-F:]+$/.test(c.ws[c.i].w)) {
      g = v6Parse(c.ws[c.i].w); if (!g) throw { caret: c.at() }; c.i++;
      c.kw(['link-local']); c.end();
      if ((g[0] & 0xFFC0) !== 0xFE80) throw { msg: '% Invalid link-local address' };
      this.key('ipv6 address link-local');
      return each(function (n, i) { if (neg) delete i.v6ll; else i.v6ll = v6Str(g); });
    }
    p = v6Pre(c); var eui = !!c.kw(['anycast', 'eui-64'], true); c.end();
    if (eui && p.len > 64) throw { msg: '% Prefix length must be 64 or less for EUI-64' };
    this.key(eui ? 'ipv6 address eui-64' : 'ipv6 address');
    var x = { a: v6Str(eui ? v6Net(p.g, p.len) : p.g), len: p.len, eui: eui };
    return each(function (n, i) {
      var l = (i.v6 || []).filter(function (y) { return y.a !== x.a; });
      if (!neg) l.push(x);
      if (l.length) i.v6 = l; else delete i.v6;
    });
  };
  /* On an interface: standby GROUP ip A.B.C.D, standby GROUP priority N, standby GROUP preempt */
  Sim.prototype.standbyCmd = function (c, neg, each) {
    var d = this.dev(), g = 0, w, a, pr;
    if (c.more() && /^\d+$/.test(c.ws[c.i].w)) g = c.num(0, 255);
    w = c.kw(['authentication', 'bfd', 'delay', 'follow', 'ip', 'ipv6', 'mac-address', 'name', 'preempt', 'priority', 'redirect', 'timers', 'track', 'use-bia', 'version']);
    if (w === 'ip') {
      a = c.more() ? c.ip() : ''; if (c.more()) c.kw(['secondary']); c.end();
      if (this.ctx.length > 1) throw { caret: 0 };
      var me = d.cfg.ifs[this.ctx[0]];
      if (a && me.ip && !inNet(a, me.ip, maskLen(me.mask))) throw { msg: '% Address ' + a + ' in group ' + g + ' not within subnet on interface ' + this.ctx[0] };
      this.key('standby ip');
      return each(function (n, i) { var h = (i.hsrp = i.hsrp || {}); h[g] = h[g] || { ip: '', prio: 100, pre: false }; if (neg) delete h[g]; else h[g].ip = a; if (!keys(h).length) delete i.hsrp; });
    }
    if (w === 'priority') {
      if (neg) { if (c.more()) c.rest(); pr = 100; } else { pr = c.num(0, 255); c.end(); }
      this.key('standby priority');
      return each(function (n, i) { var h = (i.hsrp = i.hsrp || {}); h[g] = h[g] || { ip: '', prio: 100, pre: false }; h[g].prio = pr; });
    }
    if (w === 'preempt') {
      if (c.more()) c.rest(); this.key('standby preempt');
      return each(function (n, i) { var h = (i.hsrp = i.hsrp || {}); h[g] = h[g] || { ip: '', prio: 100, pre: false }; h[g].pre = !neg; });
    }
    if (c.more()) c.rest();
    return MISSING;
  };
  /* spanning-tree mode, vlan N priority | root, no spanning-tree vlan N, and portfast's defaults */
  Sim.prototype.stpGlobal = function (c, neg) {
    var st = this.dev().cfg.stp, s = this, y = c.kw(['backbonefast', 'bridge', 'etherchannel', 'extend', 'logging', 'loopguard', 'mode', 'mst', 'pathcost', 'portfast', 'transmit', 'uplinkfast', 'vlan']), at, vs, p;
    if (y === 'mode') {
      if (neg) { if (c.more()) c.rest(); st.mode = 'pvst'; return ''; }
      p = c.kw(['mst', 'pvst', 'rapid-pvst']); c.end();
      if (p === 'mst') return MISSING;
      this.key('spanning-tree mode'); st.mode = p; return '';
    }
    if (y === 'extend') { if (c.more()) c.rest(); return ''; }
    if (y === 'portfast') {
      p = c.kw(['bpdufilter', 'bpduguard', 'default', 'edge']);
      if (p === 'default') { c.end(); st.pfDef = !neg; this.key('spanning-tree portfast default'); return neg ? '' : '%Warning: this command enables portfast by default on all interfaces. You\n should now disable portfast explicitly on switched ports leading to hubs,\n switches and bridges as they may create temporary bridging loops.'; }
      if (p === 'bpduguard') { c.kw(['default']); c.end(); st.bgDef = !neg; this.key('spanning-tree portfast bpduguard default'); return ''; }
      if (c.more()) c.rest(); return MISSING;
    }
    if (y !== 'vlan') { if (c.more()) c.rest(); return MISSING; }
    at = c.at(); vs = []; while (c.more() && /^[\d,-]+$/.test(c.ws[c.i].w)) vs.push(c.word());
    if (!vs.length) throw c.more() ? { caret: c.at() } : INCOMPLETE;
    vs = vlanList(vs.join(','), at);
    if (!c.more()) {
      this.key((neg ? 'no ' : '') + 'spanning-tree vlan');
      vs.forEach(function (v) { st.off = st.off.filter(function (x) { return x !== v; }); if (neg) st.off.push(v); });
      st.off.sort(function (a, b) { return a - b; });
      return '';
    }
    p = c.kw(['forward-time', 'hello-time', 'max-age', 'priority', 'root']);
    if (p === 'priority') {
      if (neg) { if (c.more()) c.rest(); vs.forEach(function (v) { delete st.prio[v]; }); return ''; }
      var pr = c.num(0, 61440); c.end();
      if (pr % 4096) throw { msg: '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440' };
      this.key('spanning-tree vlan priority'); vs.forEach(function (v) { st.prio[v] = pr; }); return '';
    }
    if (p === 'root') {
      if (neg) { if (c.more()) c.rest(); vs.forEach(function (v) { delete st.prio[v]; }); return ''; }
      var which = c.kw(['primary', 'secondary']); if (c.more()) c.rest();
      this.key('spanning-tree vlan root');
      /* primary: 24576, or 4096 below the root if that isn't low enough to win; secondary: 28672 */
      vs.forEach(function (v) {
        var me = s.dev(), root = s.stp(v).br[me.id], rp = root ? root.root[0] - v : 32768;
        st.prio[v] = which === 'secondary' ? 28672 : root && root.root[1] !== BASE(me) && rp <= 24576 ? Math.max(0, rp - 4096) : 24576;
      });
      return '';
    }
    if (c.more()) c.rest(); return MISSING;
  };
  /* ip dhcp excluded-address LOW [HIGH], and ip dhcp pool NAME, which opens the pool's own mode */
  Sim.prototype.dhcpGlobal = function (c, neg) {
    var d = this.dev(), cf = d.cfg, y = c.kw(['bootp', 'conflict', 'database', 'excluded-address', 'ping', 'pool', 'relay', 'route', 'smart-relay', 'snooping', 'use']), lo, hi, nm, at;
    if (y === 'snooping' && d.kind === 'switch') {
      var z = c.kw(['database', 'information', 'verify', 'vlan'], true);
      if (!z) { c.end(); this.key('ip dhcp snooping'); cf.snoop.on = !neg; return ''; }
      if (z === 'information') { c.kw(['option']); c.end(); this.key('no ip dhcp snooping information option'); cf.snoop.opt82 = !neg; return ''; }
      if (z === 'vlan') {
        at = c.at(); var vs = vlanList(c.rest(), at);
        cf.snoop.vlans = cf.snoop.vlans.filter(function (v) { return vs.indexOf(v) < 0; });
        if (!neg) { this.key('ip dhcp snooping vlan'); cf.snoop.vlans = cf.snoop.vlans.concat(vs).sort(function (a, b) { return a - b; }); }
        return '';
      }
      if (c.more()) c.rest(); return MISSING;
    }
    if (y === 'relay') {
      c.kw(['information']); var r = c.kw(['check', 'check-reply', 'option', 'policy', 'policy-action', 'trust-all']);
      if (r !== 'trust-all') { if (c.more()) c.rest(); return MISSING; }
      c.end(); this.key('ip dhcp relay information trust-all'); cf.rtrust = !neg; return '';
    }
    if (y === 'excluded-address') {
      lo = c.ip(); hi = c.more() ? c.ip() : lo; c.end();
      if (ipNum(hi) < ipNum(lo)) throw { caret: c.ws[c.ws.length - 1].at + c.base };
      cf.excluded = cf.excluded.filter(function (x) { return !(x[0] === lo && x[1] === hi); });
      if (!neg) { this.key('ip dhcp excluded-address'); cf.excluded.push([lo, hi]); cf.excluded.sort(function (a, b) { return ipNum(a[0]) - ipNum(b[0]) || ipNum(a[1]) - ipNum(b[1]); }); }
      return '';
    }
    if (y === 'pool') {
      nm = c.word(); c.end();
      if (neg) { delete cf.pools[nm]; return ''; }
      this.key('ip dhcp pool');
      if (!cf.pools[nm]) { cf.pools[nm] = { net: '', mask: '', routers: [], dns: [], domain: '', lease: '' }; var o = {}; keys(cf.pools).sort().forEach(function (k) { o[k] = cf.pools[k]; }); cf.pools = o; }
      this.mode = 'dhcp'; this.ctx = nm; return '';
    }
    if (c.more()) c.rest();
    return MISSING;
  };
  /* Inside a pool: what it hands out */
  Sim.prototype.dhcpCmd = function (k, c, neg) {
    var p = this.dev().cfg.pools[this.ctx], a, m, len, list = [];
    if (k === 'network') {
      if (neg) { if (c.more()) c.rest(); p.net = ''; p.mask = ''; return ''; }
      a = c.ip();
      if (c.more() && /^\/\d+$/.test(c.ws[c.i].w)) { len = +c.ws[c.i].w.slice(1); c.i++; if (len > 32) throw { caret: c.ws[c.i - 1].at + c.base }; }
      else { m = c.ip(); len = maskLen(m); if (len < 0) throw { caret: c.ws[c.i - 1].at + c.base }; }
      c.end(); this.key('network');
      p.net = ipStr(netOf(a, len)); p.mask = ipStr(maskOf(len)); return '';
    }
    if (k === 'default-router' || k === 'dns-server') {
      var f = k === 'default-router' ? 'routers' : 'dns';
      if (neg) { if (c.more()) c.rest(); p[f] = []; return ''; }
      while (c.more() && list.length < 8) list.push(c.ip());
      c.end(); if (!list.length) throw INCOMPLETE;
      this.key(k); p[f] = list; return '';
    }
    if (k === 'option') {
      var on = c.num(0, 254), ow;
      if (neg) { if (c.more()) c.rest(); if (p.opts) { delete p.opts[on]; if (!keys(p.opts).length) delete p.opts; } return ''; }
      ow = c.kw(['ascii', 'hex', 'instance', 'ip']);
      if (ow === 'hex') { var hx = c.word().toLowerCase().replace(/\./g, ''); if (!/^([0-9a-f]{2})+$/.test(hx)) throw { caret: c.ws[c.i - 1].at + c.base }; ow = 'hex ' + hx.replace(/(.{4})(?=.)/g, '$1.'); }
      else if (ow === 'ip') { while (c.more()) list.push(c.ip()); if (!list.length) throw INCOMPLETE; ow = 'ip ' + list.join(' '); }
      else if (ow === 'ascii') ow = 'ascii ' + c.rest(); else { if (c.more()) c.rest(); return MISSING; }
      c.end(); this.key('option dhcp'); p.opts = p.opts || {}; p.opts[on] = ow; return '';
    }
    if (k === 'domain-name') { if (neg) { if (c.more()) c.rest(); p.domain = ''; return ''; } p.domain = c.word(); c.end(); this.key('domain-name dhcp'); return ''; }
    if (k === 'lease') {
      if (neg) { if (c.more()) c.rest(); p.lease = ''; return ''; }
      if (c.kw(['infinite'], true)) { c.end(); p.lease = 'infinite'; this.key('lease'); return ''; }
      var dd = c.num(0, 365), hh = c.more() ? c.num(0, 23) : null, mm = c.more() ? c.num(0, 59) : null; c.end();
      this.key('lease'); p.lease = dd === 1 && !hh && !mm ? '' : [dd].concat(hh === null ? [] : [hh]).concat(mm === null ? [] : [mm]).join(' '); return '';
    }
    if (c.more()) c.rest();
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
    if ((this.mode === 'stdacl' || this.mode === 'extacl') && (k === 'permit' || k === 'deny' || k === 'remark' || k === 'no')) { c.i = 0; return this.aclCmd(c); }
    if (k === 'no' && !neg) { var k2 = c.kw(this.subList().filter(function (y) { return ['do', 'end', 'exit', 'no'].indexOf(y) < 0; })); return this.subCmd(k2, c, true); }
    if (this.mode === 'dhcp') return this.dhcpCmd(k, c, neg);
    if (this.mode === 'router') return this.routerCmd(k, c, neg);
    if (this.mode === 'radius') return this.radiusCmd(k, c, neg);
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
        var newm = this.dev().cfg.aaa, how = c.kw(newm ? ['authentication'] : ['local'], true);     // with aaa new-model on, login local is gone
        if (how === 'authentication') { var ln5 = neg ? 'default' : c.word(); if (c.more() && neg) c.rest(); c.end(); this.key('login authentication'); if (/^default$/i.test(ln5)) { if (ln.list) ln.list = ''; } else ln.list = ln5; return ''; }
        if (newm) throw INCOMPLETE;
        c.end();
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
      if (k === 'access-class') {
        if (neg) { if (c.more()) c.rest(); ln.acl = ''; return ''; }
        var an = c.word(), dir = c.kw(['in', 'out']); c.kw(['vrf-also'], true); c.end();
        if (dir === 'out') return MISSING;
        this.key('access-class'); ln.acl = an; return '';
      }
      if (k === 'history' || k === 'motd-banner' || k === 'privilege') { if (c.more()) c.rest(); return ''; }
      return MISSING;
    }
  };
  /* A list of VLANs as typed after allowed vlan: 10,20,30-32 */
  function vlanList(t, at) {
    var out = [];
    String(t).replace(/\s+/g, '').split(',').forEach(function (p) {
      var m = /^(\d+)(?:-(\d+))?$/.exec(p), a, b, v;
      if (!m) throw { caret: at };
      a = +m[1]; b = m[2] ? +m[2] : a;
      if (a < 1 || b > 4094 || b < a) throw { caret: at };
      for (v = a; v <= b; v++) if (out.indexOf(v) < 0) out.push(v);
    });
    return out.sort(function (x, y) { return x - y; });
  }
  /* A change to a switch port's trunking, and what spanning tree and CDP say about it if the two ends of a trunk now disagree. */
  Sim.prototype.trunkNotes = function (change) {
    var s = this, d = this.dev(), before = {};
    this.ctx.forEach(function (n) { before[n] = s.blocked(d, n); });
    change();
    return this.ctx.map(function (n) { return s.stpNote(d, n, before[n]); }).filter(function (x) { return x; }).join('\n');
  };
  /* an interface, or a range of them */
  Sim.prototype.ifCmd = function (k, c, neg) {
    var d = this.dev(), cf = d.cfg, s = this, out = [];
    /* all: a Port-channel's switchport settings go to its members too, as on a real switch */
    var each = function (fn, all) { var ns = s.ctx.slice(); if (all) s.ctx.forEach(function (n) { if (isPo(n)) s.members(d, n).forEach(function (m) { if (ns.indexOf(m) < 0) ns.push(m); }); }); ns.forEach(function (n) { var r = fn(n, cf.ifs[n]); if (r) out.push(r); }); return out.join('\n'); };
    if (k === 'description') { if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.desc = ''; }); } var t = c.rest(); this.key('description'); return each(function (n, i) { i.desc = t; }); }
    if (k === 'shutdown') {
      c.end(); this.key(neg ? 'no shutdown' : 'shutdown');
      return each(function (n, i) {
        var before = s.state(d, n);
        i.shut = !neg;
        if (!neg) delete d.errdis[n];                                     // shutdown takes a port out of err-disabled
        var after = s.state(d, n);
        if (before[1] !== 'up' && after[1] === 'up') return (isSvi(n) ? '%LINK-5-CHANGED: Interface ' + n + ', changed state to up\n' : '%LINK-3-UPDOWN: Interface ' + n + ', changed state to up\n') + '%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to up';
        if (!neg && before[0] !== 'administratively down') return '%LINK-5-CHANGED: Interface ' + n + ', changed state to administratively down' + (before[1] === 'up' ? '\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to down' : '');
        return '';
      });
    }
    if (k === 'ip') {
      var phys = d.kind === 'switch' && !this.ctx.every(isSvi);
      var x = c.kw(phys ? ['access-group', 'arp', 'dhcp', 'verify'] : ['access-group', 'address', 'dhcp', 'helper-address', 'nat', 'ospf', 'proxy-arp', 'redirects', 'unreachables', 'virtual-reassembly']);
      if (x === 'helper-address') {
        if (neg) { var h0 = c.more() ? c.ip() : null; c.end(); return each(function (n, i) { i.helper = h0 ? i.helper.filter(function (h) { return h !== h0; }) : []; }); }
        var h1 = c.ip(); c.end(); this.key('ip helper-address');
        return each(function (n, i) { if (i.helper.indexOf(h1) < 0) i.helper.push(h1); });
      }
      if (x === 'dhcp') {
        var dz = c.kw(['client', 'relay', 'smart-relay', 'snooping']);    // ip dhcp pool, typed here, is for the level above
        if (dz === 'snooping' && phys) {
          if (c.kw(['information', 'limit', 'trust', 'vlan']) !== 'trust') { if (c.more()) c.rest(); return MISSING; }
          c.end(); this.key('ip dhcp snooping trust'); return each(function (n, i) { i.trust = !neg; });
        }
        if (dz === 'relay' && !phys) {
          c.kw(['information']);
          if (c.kw(['check', 'check-reply', 'option-insert', 'policy-action', 'trusted']) !== 'trusted') { if (c.more()) c.rest(); return MISSING; }
          c.end(); this.key('ip dhcp relay information trusted'); return each(function (n, i) { i.rtrust = !neg; });
        }
        if (c.more()) c.rest(); return '';
      }
      if (x === 'access-group') {
        if (phys) { if (c.more()) c.rest(); return MISSING; }
        var an = c.word(), dir = neg && /^(in|out)$/i.test(an) ? an.toLowerCase() : c.kw(['in', 'out']); c.end();
        this.key('ip access-group');
        return each(function (n, i) { var f = dir === 'in' ? 'acIn' : 'acOut'; i[f] = neg ? '' : an; });
      }
      if (x === 'ospf' && d.kind === 'router') return this.ospfIf(c, neg, each);
      if (x === 'nat' && !phys) {
        var side = c.kw(['enable', 'inside', 'outside']); c.end();
        if (side === 'enable') return MISSING;
        this.key('ip nat ' + side);
        return each(function (n, i) { if (neg) i[side === 'inside' ? 'nin' : 'nout'] = false; else { i.nin = side === 'inside'; i.nout = side === 'outside'; } });
      }
      if (x !== 'address') { if (c.more()) c.rest(); return ''; }
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.ip = ''; i.mask = ''; i.method = 'unset'; }); }
      if (c.more() && /^dhcp$/i.test(c.ws[c.i].w)) return MISSING;
      var a = c.ip(), m = c.ip(); c.end(); this.key('ip address');
      if (isSub(this.ctx[0]) && !cf.ifs[this.ctx[0]].enc) throw { msg: '% Configuring IP routing on a LAN subinterface is only allowed if that subinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q, or ISL vLAN.' };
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
        if (neg) { if (c.more()) c.rest(); return this.trunkNotes(function () { each(function (n, i) { i.mode = ''; }, true); }); }
        var md = c.kw(['access', 'dynamic', 'trunk']); if (md === 'dynamic') c.kw(['auto', 'desirable']); c.end();
        this.key('switchport mode ' + md);
        return this.trunkNotes(function () { each(function (n, i) { i.mode = md === 'dynamic' ? '' : md; }, true); });
      }
      if (y === 'nonegotiate') { c.end(); this.key('switchport nonegotiate'); return this.trunkNotes(function () { each(function (n, i) { i.noneg = !neg; }, true); }); }
      if (y === 'trunk') {
        var z = c.kw(['allowed', 'native', 'pruning']);
        if (z === 'native') {
          c.kw(['vlan']);
          if (neg) { if (c.more()) c.rest(); return this.trunkNotes(function () { each(function (n, i) { i.tnative = 1; }, true); }); }
          var nv = c.num(1, 4094); c.end(); this.key('switchport trunk native vlan');
          return this.trunkNotes(function () { each(function (n, i) { i.tnative = nv; }, true); });
        }
        if (z === 'allowed') {
          c.kw(['vlan']);
          if (neg) { if (c.more()) c.rest(); return this.trunkNotes(function () { each(function (n, i) { i.allowed = null; }, true); }); }
          var how = c.kw(['add', 'all', 'except', 'none', 'remove'], true), at0 = c.at(), vs = how === 'all' || how === 'none' ? [] : vlanList(c.rest(), at0);
          c.end(); this.key('switchport trunk allowed vlan');
          return this.trunkNotes(function () { each(function (n, i) {
            var now = i.allowed || ALL_VLANS, out;
            if (how === 'all') out = null; else if (how === 'none') out = [];
            else if (how === 'add') out = now.concat(vs.filter(function (v) { return now.indexOf(v) < 0; }));
            else if (how === 'remove') out = now.filter(function (v) { return vs.indexOf(v) < 0; });
            else if (how === 'except') out = ALL_VLANS.filter(function (v) { return vs.indexOf(v) < 0; });
            else out = vs;
            if (out) out = out.slice().sort(function (a, b) { return a - b; });
            i.allowed = out && out.length === 4094 ? null : out;
          }, true); });
        }
        if (c.more()) c.rest();
        return MISSING;
      }
      if (y === 'port-security') return this.psCmd(c, neg, each);
      if (y === 'access') {
        c.kw(['vlan']);
        if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.vlan = 1; }, true); }
        var v = c.num(1, 4094); c.end(); this.key('switchport access vlan');
        var note = '';
        if (!d.vlans[v]) { d.vlans[v] = 'VLAN' + ('000' + v).slice(-4); note = '% Access VLAN does not exist. Creating vlan ' + v; }
        each(function (n, i) { i.vlan = v; }, true);
        return note;
      }
      if (c.more()) c.rest();
      return MISSING;
    }
    if (k === 'encapsulation') {
      if (!isSub(this.ctx[0])) { if (c.more()) c.rest(); return MISSING; }
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.enc = 0; i.nat = false; }); }
      c.kw(['dot1Q']); var tag = c.num(1, 4094), nat = !!c.kw(['native'], true); c.end();
      var me = this.ctx[0], twin = null;
      cf.order.forEach(function (n) { if (n !== me && isSub(n) && parentOf(n) === parentOf(me) && cf.ifs[n].enc === tag) twin = n; });
      if (twin) throw { msg: 'Configuration of multiple subinterfaces of the same main interface with the same VID (' + tag + ') is not permitted.\nThis VID is already configured on ' + twin + '.' };
      this.key('encapsulation dot1Q');
      return each(function (n, i) { i.enc = tag; i.nat = nat; });
    }
    if (k === 'ipv6' && d.kind === 'router') return this.v6If(c, neg, each);
    if (k === 'standby' && d.kind === 'router') return this.standbyCmd(c, neg, each);
    if (k === 'channel-group' && d.kind === 'switch') {
      if (this.ctx.some(function (n) { return isSvi(n) || isPo(n); })) { if (c.more()) c.rest(); return MISSING; }
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i.chan = null; }); }
      var g = c.num(1, 6); c.kw(['mode']); var cm = c.kw(['active', 'auto', 'desirable', 'on', 'passive']); if (c.more()) c.kw(['non-silent']); c.end();
      var po = 'Port-channel' + g, said = '';
      this.key('channel-group');
      if (!cf.ifs[po]) { this.makePo(d, po, cf.ifs[this.ctx[0]]); said = 'Creating a port-channel interface Port-channel ' + g; }
      each(function (n, i) { i.chan = { g: g, mode: cm }; L2.forEach(function (f) { i[f] = copy(cf.ifs[po][f]); }); });
      return said;
    }
    if (k === 'spanning-tree' && d.kind === 'switch') {
      var sp = c.kw(['bpdufilter', 'bpduguard', 'cost', 'guard', 'link-type', 'mst', 'port-priority', 'portfast', 'vlan']);
      if (sp === 'portfast') {
        var pv = c.kw(['disable', 'edge', 'network', 'trunk'], true); c.end();
        if (pv && pv !== 'disable') return MISSING;
        this.key('spanning-tree portfast');
        if (neg || pv) return each(function (n, i) { i.pf = false; });
        /* the second paragraph only for a port that could still be a trunk */
        return each(function (n, i) { i.pf = true; return '%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION' + (i.mode === 'access' ? '' : '\n\n%Portfast has been configured on ' + n + ' but will only\n have effect when the interface is in a non-trunking mode.'); });
      }
      if (sp === 'bpduguard') { var bv = neg && !c.more() ? 'disable' : c.kw(['disable', 'enable']); c.end(); this.key('spanning-tree bpduguard enable'); return each(function (n, i) { i.bg = !neg && bv === 'enable'; }); }
      if (c.more()) c.rest(); return MISSING;
    }
    if (k === 'cdp') {
      var ce = c.more() ? c.kw(['enable', 'tlv']) : null;                      // cdp run, typed here, is for the level above
      if (ce === 'enable') { c.end(); this.key(neg ? 'no cdp enable' : 'cdp enable'); return each(function (n, i) { i.nocdp = !!neg; }); }
      if (c.more()) c.rest(); return '';
    }
    if (k === 'lldp') { if (c.more()) { c.kw(['med-tlv-select', 'receive', 'tlv-select', 'transmit']); if (c.more()) c.rest(); } return ''; }
    if (k === 'speed' || k === 'duplex') {
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { i[k] = ''; }); }
      var val = c.kw(k === 'speed' ? ['10', '100', '1000', 'auto'] : ['auto', 'full', 'half']); c.end();
      return each(function (n, i) { i[k] = val === 'auto' ? '' : val; });
    }
    if (c.more()) c.rest();
    return k === 'lldp' || k === 'spanning-tree' || k === 'mdix' || k === 'bandwidth' || k === 'delay' ? '' : MISSING;
  };

  /* switchport port-security, and its maximum, violation and mac-address (sticky) */
  Sim.prototype.psCmd = function (c, neg, each) {
    var d = this.dev(), cf = d.cfg, z = c.kw(['aging', 'mac-address', 'maximum', 'violation'], true), dyn, mx, vm, st, mm;
    if (!z) {
      c.end();
      if (neg) return each(function (n, i) { if (i.ps) i.ps.on = false; d.secure[n] = []; d.psCount[n] = 0; });
      dyn = this.ctx.filter(function (n) { return !cf.ifs[n].mode; })[0];
      if (dyn) throw { msg: 'Command rejected: ' + dyn + ' is a dynamic port.' };
      this.key('switchport port-security');
      return each(function (n, i) { psOf(i).on = true; });
    }
    if (z === 'maximum') {
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { psOf(i).max = 1; }); }
      mx = c.num(1, 8192); if (c.more()) c.kw(['vlan']); c.end(); this.key('switchport port-security maximum');
      return each(function (n, i) { psOf(i).max = mx; });
    }
    if (z === 'violation') {
      if (neg) { if (c.more()) c.rest(); return each(function (n, i) { psOf(i).viol = 'shutdown'; }); }
      vm = c.kw(['protect', 'restrict', 'shutdown']); c.end(); this.key('switchport port-security violation');
      return each(function (n, i) { psOf(i).viol = vm; });
    }
    if (z !== 'mac-address') { if (c.more()) c.rest(); return MISSING; }
    st = !!c.kw(['sticky'], true); mm = c.more() ? c.word() : null; c.end();
    if (mm && !/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(mm)) throw { caret: c.ws[c.ws.length - 1].at + c.base };
    mm = mm && mm.toLowerCase();
    this.key(st && !mm ? 'switchport port-security mac-address sticky' : 'switchport port-security mac-address');
    return each(function (n, i) {
      var ps = psOf(i);
      if (mm) { ps.macs = ps.macs.filter(function (m) { return m.mac !== mm; }); if (!neg) ps.macs.push({ mac: mm, sticky: st }); return; }
      if (neg) { ps.sticky = false; d.secure[n] = (d.secure[n] || []).concat(ps.macs.filter(function (m) { return m.sticky; }).map(function (m) { return m.mac; })); ps.macs = ps.macs.filter(function (m) { return !m.sticky; }); return; }
      ps.sticky = true; (d.secure[n] || []).forEach(function (m) { ps.macs.push({ mac: m, sticky: true }); }); d.secure[n] = [];   // what was learnt becomes sticky
    });
  };
  /* A Port-channel, made by channel-group (with the first member's switchport settings) or by interface port-channel. It comes
     first in the switch's list of interfaces, as on a real one. */
  Sim.prototype.makePo = function (d, po, from) {
    var i = iface(false);
    if (from) L2.forEach(function (f) { i[f] = copy(from[f]); });
    d.cfg.ifs[po] = i; d.cfg.order = d.cfg.order.filter(isPo).concat([po]).sort().concat(d.cfg.order.filter(function (n) { return !isPo(n); }));
    var o = {}; d.cfg.order.forEach(function (n) { o[n] = d.cfg.ifs[n]; }); d.cfg.ifs = o;
    d.macs[po] = mac('000a.f3b1', d.id, po);
  };
  /* `?`: what can come next */
  Sim.prototype.help = function (line) {
    var d = this.dev(), body = line.slice(0, -1), c = new Cur(body), partial = !/\s$/.test(body) && body.length > 0, m = this.mode;
    var top = m === 'user' ? LIST.user : m === 'priv' ? LIST.priv : (this.subList() || (d.kind === 'router' ? LIST.router : LIST.switch));
    var title = m === 'user' || m === 'priv' ? 'Exec commands:' : m === 'config' ? 'Configure commands:' : m === 'line' ? 'Line configuration commands:' : m === 'vlan' ? 'VLAN configuration commands:' : m === 'dhcp' ? 'DHCP pool configuration commands:' : m === 'stdacl' ? 'Standard Access List configuration commands:' : m === 'extacl' ? 'Ext Access List configuration commands:' : m === 'router' ? 'Router configuration commands:' : m === 'radius' ? 'RADIUS server sub-mode commands:' : 'Interface configuration commands:';
    var path = [], table = function (list) { var w = list.reduce(function (n, k) { return Math.max(n, k.length); }, 0), sd = path.join(' ') === 'show' ? SHOWD : m === 'router' && !path.length ? ROUTERD : {}; return list.map(function (k) { return '  ' + pad(k, w + 2) + (sd[k] || D[k] || ''); }).join('\n'); };
    var words = c.ws.map(function (x) { return x.w; });
    if (!words.length) return title + '\n' + table(top);
    var list = top, i, k;
    var next = { show: m === 'user' ? SHOW_USER.concat(d.kind === 'switch' ? SHOW_SWITCH : []) : SHOW_PRIV.concat(d.kind === 'switch' ? SHOW_SWITCH : []),
      'show ip': ['access-lists', 'arp', 'dhcp', 'interface', 'nat', 'ospf', 'route', 'ssh'], 'show ip interface': ['brief'], 'show vlan': ['brief', 'id', 'name', 'summary'],
      copy: ['flash:', 'ftp:', 'nvram:', 'running-config', 'scp:', 'startup-config', 'tftp:'], configure: ['confirm', 'memory', 'network', 'replace', 'terminal'],
      ip: m === 'config' ? (d.kind === 'router' ? ['access-list', 'dhcp', 'domain-lookup', 'domain-name', 'host', 'http', 'nat', 'route', 'routing', 'ssh'] : ['access-list', 'default-gateway', 'dhcp', 'domain-lookup', 'domain-name', 'host', 'http', 'ssh']) : ['address', 'access-group', 'dhcp', 'helper-address', 'nat'],
      switchport: ['access', 'mode', 'nonegotiate', 'port-security', 'trunk', 'voice'], 'switchport mode': ['access', 'dynamic', 'trunk'], line: d.kind === 'router' ? ['aux', 'console', 'vty'] : ['console', 'vty'],
      banner: ['exec', 'login', 'motd'], enable: m === 'config' ? ['algorithm-type', 'password', 'secret'] : [], service: ['password-encryption', 'timestamps'], transport: ['input', 'output', 'preferred'], 'transport input': ['all', 'none', 'ssh', 'telnet'],
      interface: ['FastEthernet', 'GigabitEthernet', 'range', 'Vlan'], write: ['erase', 'memory', 'terminal'], erase: ['nvram:', 'startup-config'], login: m === 'config' ? ['block-for', 'delay', 'on-failure', 'on-success', 'quiet-mode'] : d.cfg.aaa ? ['authentication'] : ['local'],
      'show ip dhcp': ['binding', 'conflict', 'database', 'pool', 'server'], 'show cdp': ['entry', 'interface', 'neighbors', 'traffic'], 'show cdp neighbors': ['detail'], 'show lldp': ['entry', 'errors', 'interface', 'neighbors', 'traffic'],
      'switchport trunk': ['allowed', 'native', 'pruning'], 'switchport trunk allowed': ['vlan'], 'switchport trunk native': ['vlan'], encapsulation: ['dot1Q'], 'ip dhcp': ['excluded-address', 'pool'],
      ssh: ['-c', '-l', '-m', '-o', '-p', '-v', '-vrf', 'WORD'],
      /* Level 3 */
      'ip access-list': ['extended', 'standard'], 'ip nat': m === 'config' ? ['inside', 'outside', 'pool'] : ['inside', 'outside'], 'ip nat inside': m === 'config' ? ['source'] : [],
      'ip nat inside source': ['list', 'static'], 'show ip nat': ['statistics', 'translations'], 'show spanning-tree': ['vlan'], 'show etherchannel': ['summary'], 'show port-security': ['address', 'interface'],
      'switchport port-security': ['aging', 'mac-address', 'maximum', 'violation'], 'switchport port-security violation': ['protect', 'restrict', 'shutdown'], 'switchport port-security mac-address': ['H.H.H', 'sticky'],
      'spanning-tree': m === 'config' ? ['mode', 'portfast', 'vlan'] : ['bpduguard', 'portfast'], 'spanning-tree mode': ['mst', 'pvst', 'rapid-pvst'], 'spanning-tree bpduguard': ['disable', 'enable'],
      'ip dhcp snooping': m === 'config' ? ['information', 'vlan'] : ['trust'], 'channel-group': ['<1-6>'], permit: m === 'stdacl' ? ['A.B.C.D', 'any', 'host'] : ['icmp', 'ip', 'tcp', 'udp'], deny: m === 'stdacl' ? ['A.B.C.D', 'any', 'host'] : ['icmp', 'ip', 'tcp', 'udp'],
      /* Level 4 */
      router: m === 'config' && d.kind === 'router' ? ['bgp', 'eigrp', 'isis', 'ospf', 'rip'] : [], 'router ospf': ['<1-65535>'], 'show ip ospf': ['database', 'interface', 'neighbor'], 'show ip ospf interface': ['brief'],
      'show ip route': d.kind === 'router' ? ['connected', 'ospf', 'static'] : [], ipv6: m === 'config' ? ['route', 'unicast-routing'] : ['address', 'enable'], 'show ipv6': ['interface', 'route'], 'show ipv6 interface': ['brief'],
      standby: ['<0-255>', 'ip', 'preempt', 'priority'], ntp: ['server'], 'show standby': ['brief'], 'show ntp': ['associations', 'status'], logging: m === 'config' ? ['buffered', 'console', 'host', 'trap'] : m === 'line' ? ['synchronous'] : [],
      'logging trap': SEV, 'logging console': SEV, 'service timestamps': ['debug', 'log'], 'service timestamps log': ['datetime', 'uptime'], 'service timestamps log datetime': ['localtime', 'msec', 'show-timezone', 'year'],
      'passive-interface': ['default', 'GigabitEthernet'], 'default-information': ['originate'], 'default-information originate': ['always'], 'auto-cost': ['reference-bandwidth'], 'ip ospf': ['<1-65535>', 'cost'],
      /* Level 5 */
      aaa: d.cfg.aaa ? ['accounting', 'authentication', 'authorization', 'new-model'] : ['new-model'], 'aaa authentication': ['dot1x', 'enable', 'login', 'ppp'], 'aaa authorization': ['commands', 'exec', 'network'], radius: ['server'],
      address: m === 'radius' ? ['ipv4', 'ipv6'] : [], boot: ['config', 'system'], 'show login': ['failures'], 'ip http': ['secure-server', 'server'], verify: ['/md5', 'flash:'], test: ['aaa'], 'test aaa': ['group'], 'enable algorithm-type': ['md5', 'scrypt', 'sha256'] };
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
        if (k === 'network' && m === 'dhcp') return '  A.B.C.D  Network number in dotted-decimal notation';
        if (k === 'default-router') return '  Hostname or A.B.C.D  Router\'s name or IP address';
        if (k === 'dns-server') return '  Hostname or A.B.C.D  Server\'s name or IP address';
        if (k === 'helper-address') return '  A.B.C.D  IP destination address';
        if (k === 'router-id') return '  A.B.C.D  OSPF router-id in IP address format';
        if (k === 'traceroute') return '  WORD  Trace route to destination address or hostname';
        return '  <cr>';
      }
    }
    return table(list);
  };

  /* a PC's command prompt */
  Sim.prototype.pc = function (line) {
    var d = this.dev(), w = line.trim().split(/\s+/), cmd = w[0].toLowerCase(), i = d.cfg.ifs.FastEthernet0, o = (w[1] || '').toLowerCase();
    this.dhcpTick();
    if (cmd === 'ipconfig' && (o === '/renew' || o === '/release')) return this.renew(d, o);
    if (cmd === 'ipconfig') { this.key('ipconfig'); return this.ipShow(d); }
    if (cmd === 'ping') {
      var to6 = w.slice(1).filter(function (x) { return v6Parse(x); })[0];
      if (to6 && !w.slice(1).some(function (x) { return ipNum(x) !== null; })) return this.pcPing6(d, v6Parse(to6));
      var to = w.slice(1).filter(function (x) { return ipNum(x) !== null; })[0];
      this.key('pc ping');
      if (!to) return 'Ping request could not find host ' + (w[1] || '') + '. Please check the name and try again.';
      var r = this.route(d, to), res = r ? this.ping(d, to, 4) : null, out = ['', 'Pinging ' + to + ' with 32 bytes of data:', ''], n;
      for (n = 0; n < 4; n++) out.push(!res ? 'PING: transmit failed. General failure.' : res.unreach ? 'Reply from ' + res.unreach + ': Destination host unreachable.' : n < res.lost ? 'Request timed out.' : 'Reply from ' + to + ': bytes=32 time<1ms TTL=' + res.ttl);
      var got = res ? (res.unreach ? 4 : res.got) : 0;                    // Windows counts an unreachable as a reply received
      out.push('', 'Ping statistics for ' + to + ':', '    Packets: Sent = 4, Received = ' + got + ', Lost = ' + (4 - got) + ' (' + (100 - got * 25) + '% loss),');
      if (got && !res.unreach) out.push('Approximate round trip times in milli-seconds:', '    Minimum = 0ms, Maximum = 0ms, Average = 0ms');
      return out.join('\n');
    }
    if (/^(tracert|nslookup|arp|netstat|hostname|route|ssh|telnet)$/.test(cmd)) return '(This practice PC only knows ping and ipconfig.)';
    if (!this.err) this.err = 'C:\\>' + line + '\n\'' + w[0] + '\' is not recognized as an internal or external command,\noperable program or batch file.';
    return '\'' + w[0] + '\' is not recognized as an internal or external command,\noperable program or batch file.';
  };

  /* Windows' ping to an IPv6 address: its replies say only the time */
  Sim.prototype.pcPing6 = function (d, g) {
    this.key('pc ping');
    var a = v6Str(g, true), ok = d.v6 ? this.ping6(d, g) : null, out = ['', 'Pinging ' + a + ' with 32 bytes of data:'], n;
    for (n = 0; n < 4; n++) out.push(ok === null ? 'PING: transmit failed. General failure.' : ok ? 'Reply from ' + a + ': time<1ms' : 'Request timed out.');
    out.push('', 'Ping statistics for ' + a + ':', '    Packets: Sent = 4, Received = ' + (ok ? 4 : 0) + ', Lost = ' + (ok ? 0 : 4) + ' (' + (ok ? 0 : 100) + '% loss),');
    if (ok) out.push('Approximate round trip times in milli-seconds:', '    Minimum = 0ms, Maximum = 0ms, Average = 0ms');
    return out.join('\n');
  };
  /* What ipconfig shows: an address typed in or leased, one Windows made itself (169.254) while no DHCP server answered, or none. */
  Sim.prototype.ipShow = function (d) {
    var i = d.cfg.ifs.FastEthernet0, L = ['', 'Windows IP Configuration', '', '', 'Ethernet adapter Ethernet:', '', '   Connection-specific DNS Suffix  . :' + (d.lease && d.lease.domain ? ' ' + d.lease.domain : '')];
    if (d.v6) L.push('   IPv6 Address. . . . . . . . . . . : ' + v6Str(d.v6.a, true), '   Link-local IPv6 Address . . . . . : ' + v6Str(d.v6.ll, true) + '%11');
    if (d.dhcp && !d.lease && !d.released) L.push('   Autoconfiguration IPv4 Address. . : ' + i.ip, '   Subnet Mask . . . . . . . . . . . : ' + i.mask);
    else if (i.ip) L.push('   IPv4 Address. . . . . . . . . . . : ' + i.ip, '   Subnet Mask . . . . . . . . . . . : ' + i.mask);
    if (d.v6 && d.v6.gw) L.push('   Default Gateway . . . . . . . . . : ' + v6Str(d.v6.gw, true), '                                       ' + (d.cfg.gateway || ''), '');
    else L.push('   Default Gateway . . . . . . . . . : ' + (d.cfg.gateway || ''), '');
    return L.join('\n');
  };
  /* ipconfig /release gives the address back; /renew asks a DHCP server again (for the same address, if it still has the lease). */
  Sim.prototype.renew = function (d, o) {
    var i = d.cfg.ifs.FastEthernet0, old = d.lease;
    this.key('ipconfig ' + o);
    if (!d.dhcp) { var no = '\nWindows IP Configuration\n\nThe operation failed as no adapter is in the state permissible for this operation.'; if (!this.err) this.err = 'C:\\>ipconfig ' + o + no; return no; }
    if (o === '/release') {
      if (old && this.devs[old.srv]) delete this.devs[old.srv].leases[old.ip];
      d.lease = null; d.released = true; i.ip = ''; i.mask = ''; d.cfg.gateway = '';
      return this.ipShow(d);
    }
    d.released = false; d.lease = null;
    if (this.dhcpAsk(d)) return this.ipShow(d);
    if (old) this.take(d, old); else this.address(d, 'dhcp');
    var fail = '\nWindows IP Configuration\n\nAn error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.';
    if (!this.err) this.err = 'C:\\>ipconfig /renew' + fail;
    return fail;
  };

  /* ── Level 5: who may sign in. aaa new-model hands every sign-in to AAA. A method list says where names are checked, in order: a
     method that gives no answer passes the question to the next, and one that says no ends it. cfg.aaa: { login: { list: [methods] },
     exec: [methods] }. cfg.radius: { NAME: { ip, auth, acct, key } }. A PC set up with @radius is the RADIUS server: it listens on
     port 1812 only, and stays silent unless the key matches, since a router throws away an answer it can't check. ── */
  Sim.prototype.radiusAsk = function (d, r, user, pw) {
    if (!r.ip) return null;
    var w = this.route(d, r.ip), src = w && !w.self ? d.cfg.ifs[w.n].ip : r.ip, pk = { p: 'udp', t: 'radius', src: src, sp: 1645, dp: r.auth }, there = w ? this.travel(d, r.ip, pk) : { ok: false }, srv = there.ok && there.at.radius;
    if (!srv || r.auth !== 1812 || srv.key !== r.key || !this.travel(there.at, pk.src, { p: 'udp', t: 'radius', src: there.dst, sp: r.auth, dp: 1645 }).ok) return null;
    var u = srv.users[user];
    return u && u.pw === pw ? { ok: true, priv: u.priv } : { ok: false };
  };
  Sim.prototype.radiusGroup = function (d, user, pw) {
    var s = this, got = null;
    keys(d.cfg.radius || {}).forEach(function (n) { if (!got) got = s.radiusAsk(d, d.cfg.radius[n], user, pw); });
    return got;
  };
  /* Whether a name and password are let in by a list of methods: { ok, priv }. ln: the line, for the method `line`. */
  Sim.prototype.aaaCheck = function (d, methods, user, pw, ln) {
    var c = d.cfg, i, r, u;
    for (i = 0; i < methods.length; i++) {
      if (methods[i] === 'group radius') { r = this.radiusGroup(d, user, pw); if (r) return r; continue; }
      if (methods[i] === 'local') { u = c.users[user]; return { ok: !!u && (u.secret || u.pw) === pw, priv: u ? u.priv : 0 }; }
      if (methods[i] === 'enable') { if (!c.secret && !c.enpw) continue; return { ok: pw === (c.secret || c.enpw), priv: 0 }; }
      if (methods[i] === 'line') { if (!ln.pw) continue; return { ok: pw === ln.pw, priv: 0 }; }
      if (methods[i] === 'none') return { ok: true, priv: 0 };
    }
    return { ok: false, priv: 0 };
  };
  /* The methods a line uses: its own list, or the default one. With no default list, the vty lines check local names, and the console
     lets anyone in, as Cisco warns. */
  var aaaList = function (c, ln) { var l = c.aaa.login || {}; return ln.list ? l[ln.list] || [] : l['default'] || (ln === c.con ? null : ['local']); };
  Sim.prototype.aaaCmd = function (c, neg) {
    var cf = this.dev().cfg, w = c.kw(cf.aaa ? ['accounting', 'authentication', 'authorization', 'group', 'new-model', 'server', 'session-id'] : ['new-model']), kind, name, list = [], a = cf.aaa, m;
    if (w === 'new-model') {
      c.end();
      if (neg) { if (cf.aaa) { delete cf.aaa; [cf.vty, cf.vty2].forEach(function (l) { if (l) { l.login = true; l.local = false; } }); } return ''; }
      this.key('aaa new-model');
      if (!cf.aaa) { cf.aaa = {}; [cf.con, cf.vty, cf.vty2].forEach(function (l) { if (l) { l.login = false; l.local = false; } }); }
      return '';
    }
    if (w !== 'authentication' && w !== 'authorization') { if (c.more()) c.rest(); return w === 'session-id' ? '' : MISSING; }
    kind = c.kw(w === 'authentication' ? ['arap', 'attempts', 'banner', 'dot1x', 'enable', 'eou', 'fail-message', 'login', 'password-prompt', 'ppp', 'username-prompt'] : ['auth-proxy', 'commands', 'config-commands', 'configuration', 'console', 'exec', 'network']);
    if (kind !== (w === 'authentication' ? 'login' : 'exec')) { if (c.more()) c.rest(); return MISSING; }
    name = c.word(); if (/^default$/i.test(name)) name = 'default';
    if (neg) {
      if (c.more()) c.rest();
      if (kind === 'exec') delete a.exec; else if (a.login) { delete a.login[name]; if (!keys(a.login).length) delete a.login; }
      return '';
    }
    while (c.more()) {
      if (list.length === 4) throw { caret: c.at() };
      m = c.kw(kind === 'login' ? ['cache', 'enable', 'group', 'krb5', 'line', 'local', 'local-case', 'none', 'passwd-expiry'] : ['cache', 'group', 'if-authenticated', 'local', 'none']);
      if (m === 'group') { m = c.more() && pick(c.ws[c.i].w, ['ldap', 'radius', 'tacacs+']); if (m !== 'radius') { if (c.more()) c.rest(); return MISSING; } c.i++; m = 'group radius'; }
      else if (['enable', 'line', 'local', 'none', 'if-authenticated'].indexOf(m) < 0) { if (c.more()) c.rest(); return MISSING; }
      list.push(m);
    }
    if (!list.length) throw INCOMPLETE;
    if (kind === 'exec') { if (name !== 'default') return MISSING; this.key('aaa authorization exec'); a.exec = list; return ''; }
    this.key('aaa authentication login'); a.login = a.login || {}; a.login[name] = list;
    var o = {}; keys(a.login).sort(function (x, y) { return x === 'default' ? -1 : y === 'default' ? 1 : x < y ? -1 : 1; }).forEach(function (k) { o[k] = a.login[k]; }); a.login = o;
    return '';
  };
  /* radius server NAME opens a mode of its own, (config-radius-server)#. The ports are 1645 and 1646 unless said, as on IOS. */
  Sim.prototype.radiusGlobal = function (c, neg) {
    var cf = this.dev().cfg, nm; c.kw(['server']); nm = c.word(); c.end();
    if (neg) { if (cf.radius) { delete cf.radius[nm]; if (!keys(cf.radius).length) delete cf.radius; } return ''; }
    this.key('radius server'); cf.radius = cf.radius || {};
    if (!cf.radius[nm]) cf.radius[nm] = { ip: '', auth: 1645, acct: 1646, key: '' };
    this.mode = 'radius'; this.ctx = nm; return '';
  };
  Sim.prototype.radiusCmd = function (k, c, neg) {
    var r = this.dev().cfg.radius[this.ctx], a, au = 1645, ac = 1646, w;
    if (k === 'address') {
      if (neg) { if (c.more()) c.rest(); r.ip = ''; r.auth = 1645; r.acct = 1646; return ''; }
      if (c.kw(['ipv4', 'ipv6']) === 'ipv6') { if (c.more()) c.rest(); return MISSING; }
      a = c.ip();
      while (c.more()) { w = c.kw(['acct-port', 'alias', 'auth-port']); if (w === 'auth-port') au = c.num(0, 65535); else if (w === 'acct-port') ac = c.num(0, 65535); else { c.rest(); return MISSING; } }
      this.key('address ipv4'); r.ip = a; r.auth = au; r.acct = ac; return '';
    }
    if (k === 'key') {
      if (neg) { if (c.more()) c.rest(); r.key = ''; return ''; }
      if (c.more() && c.ws[c.i].w === '0' && c.ws.length > c.i + 1) c.i++;
      r.key = c.rest().trim(); this.key('radius key'); return '';
    }
    if (c.more()) c.rest();
    return '';
  };
  /* test aaa group radius USER PASSWORD legacy: ask the RADIUS servers about one name, without signing in */
  Sim.prototype.testAaa = function (c) {
    if (c.kw(['aaa', 'cable-diagnostics', 'platform']) !== 'aaa') { if (c.more()) c.rest(); return MISSING; }
    c.kw(['group']); var g = c.kw(['radius', 'tacacs+']), u = c.word(), p = c.word(), how = c.kw(['legacy', 'new-code']), r; c.end();
    if (g !== 'radius' || how !== 'legacy') return MISSING;
    this.key('test aaa'); r = this.radiusGroup(this.dev(), u, p);
    return 'Attempting authentication test to server-group radius using radius\n' + (!r ? this.said('No authoritative response from any server.') : r.ok ? 'User was successfully authenticated.' : this.said('User authentication request was rejected by server.'));
  };
  /* Something went wrong, said in a line that doesn't come from fail() */
  Sim.prototype.said = function (text) { if (!this.err) this.err = text; return text; };

  /* ── Level 5: people who guess. login block-for SECONDS attempts N within SECONDS: that many failed sign-ins over the network in
     that time, and the device refuses every new one for a while (quiet mode), or all but those a list permits (login quiet-mode
     access-class). cfg.block: { secs, n, win, acl, delay, fail, ok }. d.fails: each failure; d.quiet: when quiet mode ends. ── */
  var TICK = 2.357;
  Sim.prototype.dayTime = function (d) { return this.clockText(d).replace(/^\*/, '').replace(/\.\d{3}/, ''); };
  Sim.prototype.inQuiet = function (d, pk) { var b = d.cfg.block; return !!(b && b.secs && d.quiet && this.t < d.quiet) && !(pk && b.acl && this.permits(d, b.acl, pk, 1)); };
  Sim.prototype.failed = function (d, user, src) {
    var b = d.cfg.block || {}, s = this, at = ' at ' + this.dayTime(d), who = '[user: ' + user + '] [Source: ' + src + '] [localport: 22]', recent;
    d.fails.push({ t: this.t, user: user, src: src, at: this.dayTime(d) });
    if (b.fail) this.logIt(d, '%SEC_LOGIN-4-LOGIN_FAILED: Login failed ' + who + ' [Reason: Login Authentication Failed]' + at);
    if (!b.secs || (d.quiet && this.t < d.quiet)) return;
    recent = d.fails.filter(function (f) { return (s.t - f.t) * TICK <= b.win && f.t >= (d.quiet || 0); });
    if (recent.length < b.n) return;
    var left = Math.max(0, Math.round(b.win - (this.t - recent[0].t) * TICK));
    d.quiet = this.t + Math.ceil(b.secs / TICK);
    this.logIt(d, '%SEC_LOGIN-1-QUIET_MODE_ON: Still timeleft for watching failures is ' + left + ' secs, ' + who + ' [Reason: Login Authentication Failed] [ACL: ' + (b.acl || 'sl_def_acl') + ']' + at);
  };
  Sim.prototype.quietTick = function () {
    var s = this, out = '', here = this.dev();
    keys(this.devs).forEach(function (id) {
      var d = s.devs[id], l;
      if (!d.quiet || s.t < d.quiet || d.calm === d.quiet) return;
      d.calm = d.quiet; if (!d.cfg.block) return;
      l = s.logIt(d, '%SEC_LOGIN-5-QUIET_MODE_OFF: Quiet Mode is OFF, because block period timed out at ' + s.dayTime(d));
      if (d === here) out = l;
    });
    return out;
  };
  Sim.prototype.loginCmd = function (c, neg) {
    var cf = this.dev().cfg, b = cf.block || {}, w = c.kw(['block-for', 'delay', 'on-failure', 'on-success', 'quiet-mode']), x, done = function () { if (keys(b).length) cf.block = b; else delete cf.block; return ''; };
    if (w === 'block-for') {
      if (neg) { if (c.more()) c.rest(); delete b.secs; delete b.n; delete b.win; return done(); }
      x = [c.num(1, 65535)]; c.kw(['attempts']); x.push(c.num(1, 65535)); c.kw(['within']); x.push(c.num(1, 65535)); c.end();
      this.key('login block-for'); b.secs = x[0]; b.n = x[1]; b.win = x[2]; return done();
    }
    if (w === 'quiet-mode') { c.kw(['access-class']); if (neg) { if (c.more()) c.rest(); delete b.acl; return done(); } b.acl = c.word(); c.end(); this.key('login quiet-mode'); return done(); }
    if (w === 'delay') { if (neg) { if (c.more()) c.rest(); delete b.delay; return done(); } b.delay = c.num(1, 10); c.end(); return done(); }
    if (c.kw(['log', 'trap'], true) && c.more()) { c.kw(['every']); c.num(1, 65535); } c.end();
    if (neg) delete b[w === 'on-failure' ? 'fail' : 'ok']; else { b[w === 'on-failure' ? 'fail' : 'ok'] = true; this.key('login ' + w); }
    return done();
  };
  Sim.prototype.loginShow = function (d) {
    var b = d.cfg.block || {}, s = this, L = [''], now;
    if (!b.secs) { L.push(b.delay ? '     A login delay of ' + b.delay + ' seconds is applied.' : '     No login delay has been applied.', '     No Quiet-Mode access list has been configured.', '', '     Router NOT enabled to watch for login Attacks'); return L.join('\n'); }
    L.push('     A login delay of ' + (b.delay || 1) + ' seconds is applied.', b.acl ? '     Quiet-Mode access list ' + b.acl + ' is applied.' : '     No Quiet-Mode access list has been configured.');
    if (b.ok) L.push('     All successful login is logged.'); if (b.fail) L.push('     All failed login is logged.');
    L.push('', '     Router enabled to watch for login Attacks.', '     If more than ' + (b.n - 1) + ' login failures occur in ' + b.win + ' seconds or less,', '     logins will be disabled for ' + b.secs + ' seconds.', '');
    if (d.quiet && this.t < d.quiet) L.push('     Router presently in Quiet-Mode.', '     Will remain in Quiet-Mode for ' + Math.round((d.quiet - this.t) * TICK) + ' seconds.', b.acl ? '     Restricted logins filtered by applied ACL ' + b.acl + '.' : '     Denying logins from all sources.');
    else {
      now = d.fails.filter(function (f) { return (s.t - f.t) * TICK <= b.win && f.t >= (d.quiet || 0); });
      L.push('     Router presently in Normal-Mode.', '     Current Watch Window', '         Time remaining: ' + (now.length ? Math.max(0, Math.round(b.win - (this.t - now[0].t) * TICK)) : b.win) + ' seconds.', '         Login failures for current window: ' + now.length + '.', '     Total login failures: ' + d.fails.length + '.');
    }
    return L.join('\n');
  };
  Sim.prototype.failShow = function (d) {
    var by = {}, L = ['Total failed logins: ' + d.fails.length, 'Detailed information about last 50 failures', '', 'Username        SourceIPAddr    lPort Count TimeStamp'];
    if (!d.fails.length) return '*** No logged failed login attempts with the device.***';
    d.fails.forEach(function (f) { var k = f.user + ' ' + f.src; (by[k] = by[k] || { f: f, n: 0 }).n++; by[k].f = f; });
    keys(by).forEach(function (k) { var x = by[k]; L.push(pad(x.f.user, 16) + pad(x.f.src, 16) + pad(22, 6) + pad(x.n, 6) + x.f.at); });
    return L.join('\n');
  };

  /* ── Level 5: files. Each device's flash holds the software it starts from; a PC set up with @tftp is a TFTP server. A file is an
     image (one of IMAGES, or a damaged copy: another MD5), or a configuration: { name, size, md5, cfg }. d.flash is made when it's
     first looked at, and d.image is the image running, once it isn't the first one. ── */
  var IMAGES = {
    'practice-router.bin': { kind: 'router', ver: '1.0', size: 33591768, md5: '3b1e6f0c94d25a7788e0c1fa52d9b647' }, 'practice-router-2.bin': { kind: 'router', ver: '2.0', size: 38284288, md5: 'a94f27d3c05b8e61f7702ec49d1b6538' },
    'practice-switch.bin': { kind: 'switch', ver: '1.0', size: 11792247, md5: '5c07d81ab3f64e2990aa7f1be86d43c2' }, 'practice-switch-2.bin': { kind: 'switch', ver: '2.0', size: 13025280, md5: 'e2608b9f4c1d73a5560fb8d2937ce41a' }
  };
  var FLASH = 128237568, BADMD5 = '07c1f5b82e9a4d6613bb90e5d78a2f4c';
  var imageFile = function (n, bad) { var im = IMAGES[n]; return { name: n, size: bad ? im.size - 1417216 : im.size, md5: bad ? BADMD5 : im.md5 }; };
  var goodImage = function (f, kind) { return !!f && !!IMAGES[f.name] && IMAGES[f.name].md5 === f.md5 && IMAGES[f.name].kind === kind; };
  var inFlash = function (d, n) { return flashOf(d).filter(function (f) { return f.name === n; })[0] || null; };
  function flashOf(d) { if (!d.flash) { d.flash = [imageFile('practice-' + d.kind + '.bin')]; d.flash[0].when = 'Mar  1 1993 00:02:14'; } return d.flash; }
  var flashUsed = function (d) { return flashOf(d).reduce(function (n, f) { return n + f.size; }, 0); };
  Sim.prototype.store = function (d, f) {
    var t = this.when(d), g = copy(f), l = flashOf(d), i;
    g.when = MONTHS[t.getUTCMonth()] + ' ' + (t.getUTCDate() < 10 ? ' ' : '') + t.getUTCDate() + ' ' + t.getUTCFullYear() + ' ' + two(t.getUTCHours()) + ':' + two(t.getUTCMinutes()) + ':' + two(t.getUTCSeconds());
    for (i = 0; i < l.length; i++) if (l[i].name === g.name) { l[i] = g; return; }
    l.push(g);
  };
  Sim.prototype.flashShow = function (d) {
    var out = ['-#- --length-- -----date/time------ path'];
    flashOf(d).forEach(function (f, i) { var w = f.when.split(/ +/); out.push(pad(i + 1, 5) + pad(f.size, 11) + w[0] + ' ' + (w[1].length < 2 ? '0' : '') + w[1] + ' ' + w[2] + ' ' + w[3] + ' +00:00 ' + f.name); });
    out.push('', (FLASH - flashUsed(d)) + ' bytes available (' + flashUsed(d) + ' bytes used)');
    return out.join('\n');
  };
  Sim.prototype.dirShow = function (d) {
    var out = ['Directory of flash:/', ''];
    flashOf(d).forEach(function (f, i) { out.push(lpad(i + 1, 5) + '  -rw-' + lpad(f.size, 12) + '  ' + f.when + ' +00:00  ' + f.name); });
    out.push('', FLASH + ' bytes total (' + (FLASH - flashUsed(d)) + ' bytes free)');
    return out.join('\n');
  };
  /* A place a file comes from or goes to: running-config, startup-config, flash:, flash:NAME, tftp:, tftp://ADDRESS/NAME */
  var PLACES = ['flash:', 'ftp:', 'http:', 'nvram:', 'running-config', 'scp:', 'startup-config', 'tftp:'];
  Cur.prototype.place = function () {
    if (!this.more()) throw INCOMPLETE;
    var m = /^(flash|ftp|http|nvram|scp|tftp):(?:\/\/([^\/\s]+))?\/*(\S*)$/i.exec(this.ws[this.i].w);
    if (m) { this.i++; if (/^nvram$/i.test(m[1]) && /^startup-config$/i.test(m[3])) return { fs: 'startup-config', host: '', file: '' }; return { fs: m[1].toLowerCase(), host: m[2] || '', file: m[3] }; }
    return { fs: this.kw(PLACES).replace(':', ''), host: '', file: '' };
  };
  /* A question with an answer ready: Enter alone takes what's in the brackets */
  Sim.prototype.ask = function (q, def, then) {
    var s = this, go = function (a) { a = String(a).trim() || def; if (!a) return s.ask(q, def, then); return then.call(s, a); };
    go.blank = true; this.pending = go;
    return q + ' [' + def + ']? ';
  };
  Sim.prototype.tftpAt = function (d, host) {
    var w = this.route(d, host), src = w && !w.self ? d.cfg.ifs[w.n].ip : host, pk = { p: 'udp', t: 'tftp', src: src, sp: 50231, dp: 69 }, there = w ? this.travel(d, host, pk) : { ok: false };
    if (!there.ok || !there.at.tftp || !this.travel(there.at, src, { p: 'udp', t: 'tftp', src: there.dst, sp: 69, dp: 50231 }).ok) return null;
    return { srv: there.at, via: w.n };
  };
  var took = function (n) { var s = n > 1e6 ? n / 397000 : 0.416 + n / 9000; return n + ' bytes copied in ' + s.toFixed(3) + ' secs (' + Math.round(n / s) + ' bytes/sec)'; };
  var bangs = function (n) { return new Array(n > 1e6 ? 41 : 2).join('!'); };
  Sim.prototype.cfgFile = function (d, c, name) { return { name: name, size: this.config(d, c).length + 1, md5: '', cfg: copy(c), from: d.id }; };
  var lineFor = function (f) { return f.cfg ? '' : ' (a real one prints thousands of !)'; };
  Sim.prototype.copyCmd = function (c) {
    var d = this.dev(), s = this, from = c.place(), to = c.place(), fs = from.fs, ts = to.fs; c.end();
    if (fs === 'running-config' && ts === 'startup-config') { this.key('copy running-config startup-config'); d.startup = copy(d.cfg); return 'Destination filename [startup-config]? \nBuilding configuration...\n[OK]'; }
    if (fs === 'startup-config' && ts === 'running-config') { if (!d.startup) return '%% Non-volatile configuration memory invalid or not present'; mergeCfg(d, d.cfg, copy(d.startup)); return 'Destination filename [running-config]? \n' + this.config(d).length + ' bytes copied in 0.416 secs'; }
    if (['running-config', 'startup-config', 'flash', 'tftp'].indexOf(fs) < 0 || ['running-config', 'startup-config', 'flash', 'tftp'].indexOf(ts) < 0 || (fs === ts && fs !== 'flash')) return MISSING;
    this.key('copy ' + fs + ' ' + ts);
    var askHost = function (p, then) { return s.ask('Address or name of remote host', p.host, function (h) { if (ipNum(h) === null) return s.said('(Loop’s practice network has no names to look up. Use the server’s address.)'); p.host = h; return then(); }); };
    var askFrom = function (then) { return s.ask('Source filename', from.file, function (n) { from.file = n.replace(/^\/+/, ''); return then(); }); };
    var askTo = function (def, then) { return s.ask('Destination filename', to.file || def, function (n) { to.file = n.replace(/^flash:/i, '').replace(/^\/+/, ''); return then(); }); };
    var url = function (p) { return p.fs === 'tftp' ? 'tftp://' + p.host + '/' + p.file : 'flash:' + p.file; };
    /* read the source: a file, or a line saying why not */
    var read = function () {
      if (fs === 'running-config') return { f: s.cfgFile(d, d.cfg, '') };
      if (fs === 'startup-config') return d.startup ? { f: s.cfgFile(d, d.startup, '') } : { no: '%% Non-volatile configuration memory invalid or not present' };
      if (fs === 'flash') { var g = inFlash(d, from.file); return g ? { f: g } : { no: '%Error opening flash:' + from.file + ' (File not found)' }; }
      var at = s.tftpAt(d, from.host), h;
      if (!at) return { no: '%Error opening ' + url(from) + ' (Timed out)' };
      h = at.srv.tftp[from.file];
      return h ? { f: h, said: 'Loading ' + from.file + ' from ' + from.host + ' (via ' + at.via + '): ' + bangs(h.size) + lineFor(h) + '\n[OK - ' + h.size + ' bytes]\n\n' } : { no: '%Error opening ' + url(from) + ' (No such file or directory)' };
    };
    var write = function () {
      var head = fs === 'tftp' ? 'Accessing ' + url(from) + '...\n' : '', r = read(), f, at, g, done;
      if (r.no) return head + s.said(r.no);
      f = r.f; done = head + (r.said || '');
      if (ts === 'running-config') {
        if (!f.cfg) return s.said('(That file is software, not a configuration, so there’s nothing in it to type in.)');
        mergeCfg(d, d.cfg, copy(f.cfg)); return done + took(f.size) + '\n%SYS-5-CONFIG_I: Configured from ' + url(from) + ' by console';
      }
      if (ts === 'startup-config') { if (!f.cfg) return s.said('(That file is software, not a configuration.)'); d.startup = copy(f.cfg); return done + took(f.size); }
      g = copy(f); g.name = to.file;
      if (ts === 'tftp') {
        at = s.tftpAt(d, to.host); if (!at) return s.said('%Error opening ' + url(to) + ' (Timed out)');
        at.srv.tftp[to.file] = g; return bangs(f.size) + (f.cfg ? '!' : '') + lineFor(f) + '\n' + took(f.size);
      }
      if (FLASH - flashUsed(d) + (inFlash(d, to.file) || { size: 0 }).size < f.size) return head + s.said('%Error copying ' + url(from) + ' (Not enough space on device)');
      s.store(d, g); return done + took(f.size);
    };
    /* the questions, in the order IOS asks them */
    var last = function () {
      var name = to.file || (fs === 'running-config' || fs === 'startup-config' ? (ts === 'tftp' ? d.cfg.host.toLowerCase() + '-confg' : fs) : from.file);
      if (ts === 'running-config' || ts === 'startup-config') return s.ask('Destination filename', ts, function () { return write(); });
      return askTo(name, function () {
        if (ts !== 'flash' || !inFlash(d, to.file)) return write();
        var go = function (a) { return /^n/i.test(a) ? '' : write(); }; go.blank = true; s.pending = go;
        return '%Warning:There is a file already existing with this name\nDo you want to over write? [confirm]';
      });
    };
    var second = function () { return ts === 'tftp' ? askHost(to, last) : last(); };
    if (fs === 'tftp') return askHost(from, function () { return askFrom(second); });
    if (fs === 'flash') return askFrom(second);
    return second();
  };
  /* delete flash:NAME, with its two questions */
  Sim.prototype.deleteCmd = function (c) {
    var d = this.dev(), s = this, p = c.place(); c.end();
    if (p.fs !== 'flash') return MISSING;
    this.key('delete flash');
    return this.ask('Delete filename', p.file, function (n) {
      n = n.replace(/^flash:\/*/i, '');
      var go = function (a) { if (/^n/i.test(a)) return ''; if (!inFlash(d, n)) return s.said('%Error deleting flash:' + n + ' (File not found)'); d.flash = flashOf(d).filter(function (f) { return f.name !== n; }); return ''; };
      go.blank = true; s.pending = go; return 'Delete flash:/' + n + '? [confirm]';
    });
  };
  /* verify /md5 flash:NAME [the MD5 it should have] */
  Sim.prototype.verifyCmd = function (c) {
    var d = this.dev(), w = c.word(), p, want, f, dots = new Array(41).join('.') + 'Done!\n';
    if (!/^\/md5$/i.test(w)) { if (c.more()) c.rest(); return MISSING; }
    p = c.place(); want = c.more() ? c.word().toLowerCase() : ''; c.end();
    if (p.fs !== 'flash') return MISSING;
    this.key('verify /md5');
    f = inFlash(d, p.file); if (!f) throw { msg: '%Error verifying flash:' + p.file + ' (File not found)' };
    var sum = f.md5 || BADMD5.split('').reverse().join('');
    if (!want) return dots + 'verify /md5 (flash:' + p.file + ') = ' + sum;
    if (want === sum) return dots + 'Verified (flash:' + p.file + ') = ' + sum;
    return dots + this.said('%Error verifying flash:' + p.file + '\nComputed signature  = ' + sum + '\nSubmitted signature = ' + want);
  };
  /* boot system flash:NAME: the images to try at the next restart, in order. IOS takes any name, whether the file is there or not. */
  Sim.prototype.bootCmd = function (c, neg) {
    var cf = this.dev().cfg, w = c.kw(['bootstrap', 'config', 'host', 'network', 'system']), p, n;
    if (w !== 'system') { if (c.more()) c.rest(); return MISSING; }
    if (neg && !c.more()) { delete cf.boot; return ''; }
    p = c.place(); n = p.file || (c.more() ? c.word() : ''); c.end();
    if (p.fs !== 'flash') return MISSING;
    if (!n) throw INCOMPLETE;
    cf.boot = (cf.boot || []).filter(function (x) { return x !== n; });
    if (!neg) { this.key('boot system'); cf.boot.push(n); }
    if (!cf.boot.length) delete cf.boot;
    return '';
  };
  /* At a restart: the first image named by boot system that's there and whole, or else the first one in flash */
  Sim.prototype.pickImage = function (d) {
    var said = '', got = null, seen = {};
    if (!d.flash && !d.cfg.boot) return '';
    (d.cfg.boot || []).concat(flashOf(d).map(function (f) { return f.name; })).forEach(function (n) {
      if (got || seen[n]) return; seen[n] = 1;
      var f = inFlash(d, n);
      if (goodImage(f, d.kind)) { got = n; return; }
      if (!f) said += '(flash:' + n + ' isn’t there, so the ' + d.kind + ' tries the next one.)\n';
      else if (IMAGES[n]) said += '(flash:' + n + ' is ' + (IMAGES[n].kind === d.kind ? 'damaged' : 'for another kind of device') + ', so the ' + d.kind + ' tries the next one.)\n';
    });
    if (!got) return said + '(There’s no software in flash it can start. A real one stops at its rescue prompt, rommon 1 >. This one starts as it was.)\n';
    d.image = got; return said;
  };

  /* ── Level 5: configure replace. Every setting becomes the file's, whatever that takes, unlike a copy into running-config, which
     only types the file's lines in on top of what's there. ── */
  Sim.prototype.replaceCmd = function (c) {
    var d = this.dev(), s = this, p = c.place(), force = !!c.kw(['force'], true), f = null, load = '', at; c.end();
    if (p.fs === 'startup-config') { if (!d.startup) return '%% Non-volatile configuration memory invalid or not present'; f = { cfg: d.startup }; }
    else if (p.fs === 'flash') { if (!p.file) throw INCOMPLETE; f = inFlash(d, p.file); if (!f) throw { msg: '%Error opening flash:' + p.file + ' (File not found)' }; }
    else if (p.fs === 'tftp') {
      if (ipNum(p.host) === null || !p.file) throw INCOMPLETE;
      at = this.tftpAt(d, p.host); if (!at) throw { msg: '%Error opening tftp://' + p.host + '/' + p.file + ' (Timed out)' };
      f = at.srv.tftp[p.file]; if (!f) throw { msg: '%Error opening tftp://' + p.host + '/' + p.file + ' (No such file or directory)' };
      load = 'Loading ' + p.file + ' from ' + p.host + ' (via ' + at.via + '): !\n[OK - ' + f.size + ' bytes]\n';
    } else return MISSING;
    if (!f.cfg) return this.said('(That file is software, not a configuration.)');
    this.key('configure replace');
    var go = function (a) {
      if (!/^y/i.test(a)) return '';
      var old = d.cfg; d.cfg = copy(f.cfg);
      d.cfg.order.forEach(function (n) { if (old.ifs[n] && old.ifs[n].ip === d.cfg.ifs[n].ip) d.cfg.ifs[n].method = old.ifs[n].method; });
      return load + 'Total number of passes: 1\nRollback Done';
    };
    if (force) return go('y');
    go.blank = true; this.pending = go;
    return 'This will apply all necessary additions and deletions\nto replace the current running configuration with the\ncontents of the specified configuration file, which is\nassumed to be a complete configuration, not a partial\nconfiguration. Enter Y if you are sure you want to proceed. ? [no]: ';
  };
  /* A saved configuration's lines, typed into the one that's running: what the file says is set or added, and nothing else goes. A file
     never says no shutdown (it isn't written when an interface is on), so an interface that's off stays off, as on a real router. */
  function mergeCfg(d, c, f) {
    var blank = { i: iface(false), l: lineCfg() }, k, union = function (a, b) { (b || []).forEach(function (x) { if (!a.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); })) a.push(x); }); return a; };
    c.host = f.host; c.encrypt = f.encrypt;
    ['secret', 'enpw', 'banner', 'domain', 'gateway', 'stamps', 'v6uni', 'sshv2', 'lldp', 'rtrust', 'http', 'https'].forEach(function (x) { if (f[x]) c[x] = f[x]; });
    if (f.secret) { if (f.secAlg) c.secAlg = f.secAlg; else delete c.secAlg; }
    if (!f.lookup) c.lookup = false; if (!f.cdp) c.cdp = false;
    ['users', 'pools', 'ospf', 'radius', 'aaa', 'block', 'log'].forEach(function (x) { if (!f[x]) return; c[x] = c[x] || {}; keys(f[x]).forEach(function (n) { c[x][n] = f[x][n]; }); });
    ['routes', 'excluded'].forEach(function (x) { union(c[x], f[x]); });
    ['ntp', 'v6routes', 'boot'].forEach(function (x) { if (f[x]) c[x] = union(c[x] || [], f[x]); });
    keys(f.acls).forEach(function (n) { if (!c.acls[n]) c.acls[n] = f.acls[n]; else f.acls[n].list.forEach(function (e) { if (!c.acls[n].list.some(function (y) { return sameEntry(y, e); })) { e.seq = c.acls[n].list.reduce(function (m, y) { return Math.max(m, y.seq || 0); }, 0) + 10; c.acls[n].list.push(e); } }); });
    keys(f.nat.pools).forEach(function (n) { c.nat.pools[n] = f.nat.pools[n]; }); union(c.nat.rules, f.nat.rules); union(c.nat.statics, f.nat.statics);
    if (f.stp.mode !== 'pvst') c.stp.mode = f.stp.mode; keys(f.stp.prio).forEach(function (v) { c.stp.prio[v] = f.stp.prio[v]; }); union(c.stp.off, f.stp.off);
    f.order.forEach(function (n) {
      var a = c.ifs[n], b = f.ifs[n];
      if (!a) { c.ifs[n] = b; c.order.push(n); if (!d.macs[n]) d.macs[n] = isSub(n) ? d.macs[parentOf(n)] : d.macs.Vlan1; return; }
      for (k in b) { if (k === 'shut') a.shut = a.shut || b.shut; else if (k === 'ip' || k === 'mask' || k === 'method') a[k] = b[k]; else if (JSON.stringify(b[k]) !== JSON.stringify(blank.i[k])) a[k] = b[k]; }
    });
    if (d.kind === 'router') tidy(c);
    ['con', 'vty', 'vty2'].forEach(function (n) {
      var a = c[n], b = f[n]; if (!a || !b) return;
      ['pw', 'transport', 'timeout', 'acl', 'list'].forEach(function (x) { if (b[x]) a[x] = b[x]; }); if (b.sync) a.sync = true;
      if (b.local || b.login) { a.local = b.local; a.login = b.login; }
    });
  }

  /* ── setting up a step's network ── */
  Sim.prototype.prepare = function (setup) {
    var s = this, lines = String(setup || '').split('\n'), on = null, startMode = 'user', i, line, m;
    this.office();
    var use = function (id) { if (!s.devs[id]) throw new Error('setup: no device ' + id); s.on = id; s.mode = 'config'; s.ctx = null; on = id; };
    for (i = 0; i < lines.length; i++) {
      this.after(null);                                                  // time passes between the lines, quietly
      line = lines[i].trim(); if (!line || line.charAt(0) === '!') continue;
      if ((m = /^@on\s+(\S+)$/.exec(line))) { use(m[1]); continue; }
      if ((m = /^@console\s+(\S+)$/.exec(line))) { on = m[1]; continue; }
      if ((m = /^@mode\s+(user|priv|config)$/.exec(line))) { startMode = m[1]; continue; }
      if (line === '@saved') { keys(s.devs).forEach(function (k) { if (s.devs[k].kind !== 'pc') s.devs[k].startup = copy(s.devs[k].cfg); }); continue; }
      if ((m = /^@ping\s+(\S+)\s+(\S+)$/.exec(line))) { s.ping(s.devs[m[1]], m[2], s.devs[m[1]].kind === 'pc' ? 4 : 5); continue; }   // Windows sends four
      if ((m = /^@unplug\s+(\S+)\s+(\S+)$/.exec(line))) { s.unplug(m[1], ifName(m[2].replace(/[\d\/]+$/, ''), m[2].replace(/^[A-Za-z]+/, ''))); continue; }
      if ((m = /^@(router|switch)\s+(\S+)$/.exec(line))) { if (s.devs[m[2]]) throw new Error('setup: there is already a ' + m[2]); s.devs[m[2]] = newDev(m[2], m[1]); continue; }
      if ((m = /^@pc\s+(\S+)\s+(\S+)(?:\s+(\S+))?$/.exec(line))) { if (s.devs[m[1]]) throw new Error('setup: there is already a ' + m[1]); s.addPc(m[1], m[2], m[3]); continue; }
      if ((m = /^@ip\s+(\S+)\s+(\S+)(?:\s+(\S+))?$/.exec(line))) { s.address(s.devs[m[1]], m[2], m[3]); continue; }
      if ((m = /^@ip6\s+(\S+)\s+([0-9a-fA-F:]+)\/(\d+)(?:\s+(\S+))?$/.exec(line))) { s.address6(s.devs[m[1]], m[2], +m[3], m[4]); continue; }
      if ((m = /^@ntp\s+(\S+)$/.exec(line))) { if (!s.devs[m[1]]) throw new Error('setup: no device ' + m[1]); s.devs[m[1]].ntpSrc = true; continue; }
      if ((m = /^@radius\s+(\S+)\s+(\S+)$/.exec(line))) { s.devs[m[1]].radius = { key: m[2], users: {} }; continue; }
      if ((m = /^@user\s+(\S+)\s+(\S+)\s+(\S+)(?:\s+(\d+))?$/.exec(line))) { s.devs[m[1]].radius.users[m[2]] = { pw: m[3], priv: +(m[4] || 1) }; continue; }
      if ((m = /^@tftp\s+(\S+)$/.exec(line))) { s.devs[m[1]].tftp = {}; continue; }
      if ((m = /^@file\s+(\S+)\s+(\S+)(\s+bad)?$/.exec(line))) { s.devs[m[1]].tftp[m[2]] = imageFile(m[2], !!m[3]); continue; }
      if ((m = /^@guess\s+(\S+)\s+(\S+)\s+(\S+)\s+(\d+)$/.exec(line))) { s.guess(m[1], m[2], m[3], +m[4]); continue; }
      if ((m = /^@dhcp\s+(.+)$/.exec(line))) { m[1].trim().split(/\s+/).forEach(function (id) { if (!s.devs[id] || s.devs[id].kind !== 'pc') throw new Error('setup: no PC ' + id); s.address(s.devs[id], 'dhcp'); }); continue; }
      if ((m = /^@cable\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)$/.exec(line))) { s.cable(m[1], s.port(m[1], m[2]), m[3], s.port(m[3], m[4])); continue; }
      if (line.charAt(0) === '@') throw new Error('setup: unknown direction ' + line);
      if (!on) use('R1');
      var out = this.exec(line);
      if (this.err && !this.setupErr) this.setupErr = this.err + ' (setup line: ' + line + ')';
      this.err = null;
      if (out === MISSING && !this.setupErr) this.setupErr = out + ' (setup line: ' + line + ')';
    }
    this.after(null);
    this.pending = null; this.on = on || 'R1'; this.mode = this.dev().kind === 'pc' ? 'user' : startMode; this.ctx = null; this.hist = []; this.keys = []; this.err = null;
    this.stack = []; this.home = this.on;
  };
  /* @guess: wrong passwords for NAME, tried over SSH from another device */
  Sim.prototype.guess = function (id, addr, user, n) {
    var me = this.devs[id], r = this.route(me, addr), src = me.cfg.ifs[r.n].ip, syn = { p: 'tcp', t: 'syn', src: src, sp: 49152, dp: 22 }, there = this.travel(me, addr, syn), i;
    if (!there.ok) throw new Error('setup: ' + id + ' can’t reach ' + addr);
    for (i = 0; i < n; i++) { this.t++; if (!this.inQuiet(there.at, syn)) this.failed(there.at, user, src); }
  };
  /* @ip6 PC ADDRESS/LEN [GATEWAY]: a PC's IPv6 address, typed in. Windows makes its link-local address up at random; here it is
     worked out from the PC's name, so that every run gives the same one. */
  Sim.prototype.address6 = function (d, a, len, gw) {
    var g = v6Parse(a), h = 0, k, iid = [];
    if (!d || d.kind !== 'pc' || !g || (gw && !v6Parse(gw))) throw new Error('setup: @ip6 needs a PC, ADDRESS/LENGTH and a gateway');
    for (k = 0; k < d.id.length; k++) h = (h * 131 + d.id.charCodeAt(k)) % 2147483647;
    for (k = 0; k < 4; k++) { h = (h * 48271) % 2147483647; iid.push(h % 65536); }
    d.v6 = { a: g, len: len, gw: gw ? v6Parse(gw) : null, ll: [0xFE80, 0, 0, 0].concat(iid) };
  };
  /* A free interface of a device, for @cable: g0/2, fa0/5, fa0 */
  Sim.prototype.port = function (id, w) {
    var d = this.devs[id], n = d && ifName(w.replace(/[\d\/]+$/, ''), w.replace(/^[A-Za-z]+/, ''));
    if (!d || !n || !d.cfg.ifs[n]) throw new Error('setup: no interface ' + w + ' on ' + id);
    if (this.peer(id, n)) throw new Error('setup: ' + id + ' ' + n + ' already has a cable');
    return n;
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
      out[id] = { kind: d.kind, cfg: c, vlans: copy(d.vlans), startup: st, err: copy(d.errdis), files: d.flash ? copy(d.flash) : null, image: d.image || '', saved: same(st, c) };
    });
    var srv = {}; keys(sim.devs).forEach(function (id) { if (sim.devs[id].tftp) srv[id] = { ip: sim.devs[id].cfg.ifs.FastEthernet0.ip, files: copy(sim.devs[id].tftp) }; });
    return { srv: srv, devs: out, mode: sim.mode, on: sim.on, ctx: sim.ctx, home: sim.home };
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var MODES = { user: 'user mode, with the prompt ending in >', priv: 'privileged mode, with the prompt ending in #', config: 'configuration mode, (config)#', if: 'interface configuration mode, (config-if)#', range: 'interface configuration mode, (config-if-range)#', line: 'line configuration mode, (config-line)#', vlan: 'VLAN configuration mode, (config-vlan)#', subif: 'subinterface configuration mode, (config-subif)#', dhcp: 'DHCP pool configuration mode, (dhcp-config)#', stdacl: 'the standard access list’s configuration mode, (config-std-nacl)#', extacl: 'the extended access list’s configuration mode, (config-ext-nacl)#', router: 'OSPF’s configuration mode, (config-router)#', radius: 'the RADIUS server’s configuration mode, (config-radius-server)#' };
  function differ(got, want, where) {
    var ids = keys(want.devs), j, msg;
    /* What differs on one device. On a device other than the one the console is plugged into, the message says which. */
    var one = function (id) {
      var w = want.devs[id], g = got.devs[id], wc = w.cfg, gc = g.cfg, who = w.kind === 'router' ? 'The router' : 'The switch ' + (wc.host !== 'Switch' ? wc.host : id), n, k;
      if (gc.host !== wc.host) return (w.kind === 'router' ? 'The router' : 'The switch') + ' should be called ' + wc.host + (gc.host === 'Router' || gc.host === 'Switch' ? '. It still has its factory name, ' + gc.host + '.' : ', and it’s called ' + gc.host + '.') + ' Use `hostname ' + wc.host + '` in configuration mode.';
      for (k in w.vlans || {}) {
        if (!g.vlans[k]) return who + ' should have VLAN ' + k + (w.vlans[k] !== 'VLAN' + ('000' + k).slice(-4) ? ', called ' + w.vlans[k] : '') + '. Make it with `vlan ' + k + '` in configuration mode.';
        if (g.vlans[k] !== w.vlans[k]) return 'VLAN ' + k + ' should be called ' + w.vlans[k] + ', and it’s called ' + g.vlans[k] + '. Go into it with `vlan ' + k + '`, then use `name ' + w.vlans[k] + '`.';
      }
      for (k in g.vlans || {}) if (!w.vlans[k]) return 'There’s a VLAN ' + k + ' that shouldn’t be there. Remove it with `no vlan ' + k + '`.';
      var lv3a = differAcl(wc, gc);
      if (lv3a) return lv3a;
      for (n = 0; n < wc.order.length; n++) {
        var name = wc.order[n], wi = wc.ifs[name], gi = gc.ifs[name];
        if (!gi && isPo(name)) { var mem = wc.order.filter(function (o) { return wc.ifs[o].chan && 'Port-channel' + wc.ifs[o].chan.g === name; })[0]; if (mem) return 'There should be a channel group ' + name.slice(12) + ': put ' + mem + ' and its partner in it with `channel-group ' + name.slice(12) + ' mode ' + wc.ifs[mem].chan.mode + '`.'; }
        if (!gi) return 'There should be an interface ' + name + '. Make it with `interface ' + name.toLowerCase().replace('vlan', 'vlan ') + '`.';
        if (gi.ip !== wi.ip || gi.mask !== wi.mask) return wi.ip ? name + ' should have the address ' + wi.ip + ' with the mask ' + wi.mask + (gi.ip ? ', and it has ' + gi.ip + ' ' + gi.mask + '.' : '. It has no address yet.') + ' Go into it with `interface`, then use `ip address`.' : name + ' should have no address, and it has ' + gi.ip + '.';
        if (gi.shut !== wi.shut) return wi.shut ? name + ' should be shut down.' : name + ' is still shut down. Bring it up with `no shutdown`, inside the interface.';
        if (gi.desc !== wi.desc) return wi.desc ? name + ' should have the description “' + wi.desc + '”' + (gi.desc ? ', and it has “' + gi.desc + '”.' : '.') : name + ' shouldn’t have a description.';
        if (gi.vlan !== wi.vlan) return 'Port ' + name + ' should be in VLAN ' + wi.vlan + ', and it’s in VLAN ' + gi.vlan + '. Use `switchport access vlan ' + wi.vlan + '` inside the interface.';
        if (gi.mode !== wi.mode) return wi.mode ? 'Port ' + name + ' should be set as ' + (wi.mode === 'access' ? 'an' : 'a') + ' ' + wi.mode + ' port, with `switchport mode ' + wi.mode + '`.' : 'Port ' + name + ' should be left in its default mode.';
        if (gi.speed !== wi.speed || gi.duplex !== wi.duplex) return name + '’s speed and duplex settings aren’t what was asked for.';
        if (gi.enc !== wi.enc || gi.nat !== wi.nat) return wi.enc ? name + ' should carry VLAN ' + wi.enc + (wi.nat ? ' untagged, as the native VLAN: inside it, use `encapsulation dot1Q ' + wi.enc + ' native`.' : '’s tag. Inside it, use `encapsulation dot1Q ' + wi.enc + '`.') : name + ' shouldn’t carry a VLAN tag.';
        if (gi.helper.join(' ') !== wi.helper.join(' ')) return wi.helper.length ? name + ' should pass DHCP requests on to ' + wi.helper.join(' and ') + ': inside it, use `ip helper-address ' + wi.helper[0] + '`.' : name + ' shouldn’t pass DHCP requests on anywhere. Take out its `ip helper-address`.';
        if (gi.tnative !== wi.tnative) return 'On ' + name + ', the native VLAN should be ' + wi.tnative + ', and it’s ' + gi.tnative + '. Inside it, use `switchport trunk native vlan ' + wi.tnative + '`.';
        if (!same(gi.allowed, wi.allowed)) return wi.allowed ? name + ' should carry only VLAN' + (wi.allowed.length === 1 ? ' ' : 's ') + vlanRange(wi.allowed) + (gi.allowed ? ', and it carries ' + (gi.allowed.length ? vlanRange(gi.allowed) : 'none') : ', and it carries them all') + '. Inside it, use `switchport trunk allowed vlan ' + vlanRange(wi.allowed) + '`.' : name + ' should carry every VLAN, as a trunk does until it’s told otherwise.';
        if (gi.noneg !== wi.noneg) return wi.noneg ? name + ' should stop bargaining over trunking, with `switchport nonegotiate`.' : name + ' shouldn’t have `switchport nonegotiate`.';
        if (gi.nocdp !== wi.nocdp) return wi.nocdp ? 'CDP should be off on ' + name + '. Inside it, use `no cdp enable`.' : 'CDP should be on for ' + name + ': inside it, use `cdp enable`.';
        var lv3 = differIf(name, wi, gi);
        if (lv3) return lv3;
      }
      for (n = 0; n < gc.order.length; n++) if (!wc.ifs[gc.order[n]]) return 'There’s an interface ' + gc.order[n] + ' that shouldn’t be there.';
      if (gc.secret !== wc.secret) return wc.secret ? (gc.secret ? 'The enable secret isn’t the one asked for.' : 'There’s no enable secret yet. Set one with `enable secret` in configuration mode.') : 'There shouldn’t be an enable secret.';
      if (gc.enpw !== wc.enpw) return wc.enpw ? 'The enable password isn’t the one asked for.' : 'There shouldn’t be an enable password. Use `enable secret`, which is stored scrambled.';
      var lines = [['con', 'console line', 'line console 0'], ['vty', 'remote lines (vty 0 to 4)', 'line vty'], ['vty2', 'remote lines (vty 5 to 15)', 'line vty 0 15']];
      for (n = 0; n < lines.length; n++) {
        if (!wc[lines[n][0]]) continue;
        var wl = wc[lines[n][0]], gl = gc[lines[n][0]], what = 'On the ' + lines[n][1] + ', ';
        if (gl.pw !== wl.pw) return what + (wl.pw ? (gl.pw ? 'the password isn’t the one asked for.' : 'there’s no password yet. Go in with `' + lines[n][2] + '`, then use `password`.') : 'there shouldn’t be a password.');
        var aw = !!wc.aaa !== !!gc.aaa;                                      // turning AAA on or off changes the lines, so that comes first
        if (aw) return wc.aaa ? 'AAA isn’t on yet. Turn it on with `aaa new-model` in configuration mode.' : 'AAA should be off: `no aaa new-model`.';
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
      for (k in wc.users) { if (!gc.users[k]) return 'There should be a user called ' + k + '. Add it with `username ' + k + (wc.users[k].alg ? ' algorithm-type scrypt' : '') + ' secret` and its password.'; var ba = copy(gc.users[k]), bb = copy(wc.users[k]); if (bb.alg && !ba.alg && ba.secret === bb.secret) return 'The user ' + k + '’s password is stored as an MD5 hash. Type it again with `algorithm-type scrypt` before `secret`.'; delete ba.alg; delete bb.alg; if (!same(ba, bb)) return 'The user ' + k + ' isn’t set up quite as asked: check the password, and use `secret` rather than `password`.'; }
      for (k in gc.users) if (!wc.users[k]) return 'There’s a user called ' + k + ' that shouldn’t be there.';
      if (!!gc.rsa !== !!wc.rsa) return wc.rsa ? 'There are no keys for SSH yet. Make them with `crypto key generate rsa modulus 2048`.' : 'There shouldn’t be any SSH keys.';
      if (wc.rsa && gc.rsa < Math.min(wc.rsa, 2048)) return 'The SSH keys are only ' + gc.rsa + ' bits. Make them again with `modulus 2048`.';
      if (gc.sshv2 !== wc.sshv2) return wc.sshv2 ? 'Only SSH version 2 should be allowed. Use `ip ssh version 2`.' : 'SSH version 2 shouldn’t be forced.';
      if (gc.gateway !== wc.gateway) return wc.gateway ? who + ' should have the default gateway ' + wc.gateway + '. Use `ip default-gateway ' + wc.gateway + '`.' : who + ' shouldn’t have a default gateway.';
      var rk = function (r) { return r.net + ' ' + r.mask + ' ' + r.hop; }, wr = wc.routes.map(rk).sort(), gr = gc.routes.map(rk).sort();
      for (n = 0; n < wr.length; n++) if (gr.indexOf(wr[n]) < 0) return 'The router needs the route `ip route ' + wr[n] + '`.';
      for (n = 0; n < gr.length; n++) if (wr.indexOf(gr[n]) < 0) return 'The route `ip route ' + gr[n] + '` shouldn’t be there.';
      var ex = function (x) { return x[0] + (x[1] !== x[0] ? ' ' + x[1] : ''); }, we = wc.excluded.map(ex), ge = gc.excluded.map(ex);
      for (n = 0; n < we.length; n++) if (ge.indexOf(we[n]) < 0) return 'DHCP should keep back ' + (/ /.test(we[n]) ? 'the addresses from ' + we[n].replace(' ', ' to ') : 'the address ' + we[n]) + ', with `ip dhcp excluded-address ' + we[n] + '`.';
      for (n = 0; n < ge.length; n++) if (we.indexOf(ge[n]) < 0) return 'DHCP is keeping back ' + ge[n].replace(' ', ' to ') + ', and it shouldn’t: take that `ip dhcp excluded-address` out with `no` in front.';
      for (k in wc.pools) {
        var wp = wc.pools[k], gp = gc.pools[k], pn = 'The pool ' + k + ' ';
        if (!gp) return 'There should be a DHCP pool called ' + k + '. Make it with `ip dhcp pool ' + k + '`.';
        if (gp.net !== wp.net || gp.mask !== wp.mask) return pn + 'should hand out addresses from ' + wp.net + ' ' + wp.mask + (gp.net ? ', and it has ' + gp.net + ' ' + gp.mask + '.' : '.') + ' Inside it, use `network ' + wp.net + ' ' + wp.mask + '`.';
        if (gp.routers.join(' ') !== wp.routers.join(' ')) return pn + (wp.routers.length ? 'should give each PC the gateway ' + wp.routers.join(' ') + ', with `default-router ' + wp.routers.join(' ') + '`.' : 'shouldn’t give a gateway.');
        if (gp.dns.join(' ') !== wp.dns.join(' ')) return pn + (wp.dns.length ? 'should give each PC the DNS server ' + wp.dns.join(' ') + ', with `dns-server ' + wp.dns.join(' ') + '`.' : 'shouldn’t give a DNS server.');
        if (gp.domain !== wp.domain) return pn + (wp.domain ? 'should give the domain ' + wp.domain + ', with `domain-name ' + wp.domain + '`.' : 'shouldn’t give a domain name.');
        if (gp.lease !== wp.lease) return pn + 'should give leases of ' + (wp.lease === 'infinite' ? 'no end' : wp.lease ? '`lease ' + wp.lease + '`' : 'a day, the default') + ', and they’re ' + (gp.lease === 'infinite' ? 'endless' : gp.lease ? '`lease ' + gp.lease + '`' : 'a day') + '.';
      }
      for (k in gc.pools) if (!wc.pools[k]) return 'There’s a DHCP pool called ' + k + ' that shouldn’t be there.';
      if (gc.cdp !== wc.cdp) return wc.cdp ? 'CDP should be on. Turn it back on with `cdp run`.' : 'CDP should be off everywhere on this device, with `no cdp run`.';
      if (gc.lldp !== wc.lldp) return wc.lldp ? 'LLDP isn’t on yet. Turn it on with `lldp run` in configuration mode.' : 'LLDP should be off.';
      var lv3d = differDev(w, g);
      if (lv3d) return lv3d;
      var lv4 = differL4(w, g) || differL5(w, g);
      if (lv4) return lv4;
      for (k in g.err || {}) if (!(w.err || {})[k]) return 'Port ' + k + ' is still err-disabled' + (g.err[k] === 'bpduguard' ? ', by BPDU guard.' : ', by port security.') + ' Inside it, use `shutdown` and then `no shutdown`' + (g.err[k] === 'bpduguard' ? ', once whatever sent the BPDU has gone.' : ', once the stranger has gone.');
      /* from Level 4: both saved what they're running, and what's running was judged above, where two ways of setting OSPF up pass alike */
      if (!same(g.startup, w.startup) && !(w.startup && g.startup && w.saved && g.saved)) {
        if (w.startup && w.saved) return g.startup ? 'What’s saved isn’t the latest. Save again once everything is set: `copy running-config startup-config`.' : 'Everything’s set, but nothing is saved yet, so a restart would lose it. Save it with `copy running-config startup-config`.';
        if (!w.startup) return 'Nothing should be saved yet.';
        return 'What’s saved in the startup configuration isn’t what was asked for.';
      }
      return '';
    };
    for (j = 0; j < ids.length; j++) if ((msg = one(ids[j]))) return ids[j] !== want.home ? 'On ' + want.devs[ids[j]].cfg.host + ': ' + msg : msg;
    msg = differFiles(got, want); if (msg) return msg;
    var host = function (id) { return got.devs[id] ? got.devs[id].cfg.host : id; };
    if (got.on !== want.on) return got.on !== got.home ? 'Everything’s set, but you’re still connected to ' + host(got.on) + '. Type `exit` to close the connection and come back to ' + host(want.on) + '.' : 'Everything’s set, but you should finish connected to ' + host(want.on) + ', with `ssh -l`.';
    if (where && (got.mode !== want.mode || !same(got.ctx, want.ctx))) return 'Everything’s set, but you should finish in ' + MODES[want.mode] + (want.ctx && want.mode !== 'vlan' && want.mode !== 'line' ? ', for ' + [].concat(want.ctx).join(', ') : '') + '.';
    return '';
  }
  /* What differs in what Level 5 added: who may sign in, then software and saved copies */
  function differL5(w, g) {
    var wc = w.cfg, gc = g.cfg, k, n, wa = wc.aaa || {}, ga = gc.aaa || {}, wl = wa.login || {}, gl = ga.login || {}, wr = wc.radius || {}, gr = gc.radius || {}, wb = wc.block || {}, gb = gc.block || {};
    for (k in wr) {
      if (!gr[k]) return 'There should be a RADIUS server called ' + k + '. Make it with `radius server ' + k + '`, then give it its address and its key.';
      if (gr[k].ip !== wr[k].ip) return 'The RADIUS server ' + k + ' should be at ' + wr[k].ip + ': inside `radius server ' + k + '`, use `address ipv4 ' + wr[k].ip + ' auth-port ' + wr[k].auth + ' acct-port ' + wr[k].acct + '`.';
      if (gr[k].auth !== wr[k].auth || gr[k].acct !== wr[k].acct) return 'The RADIUS server listens on ports ' + wr[k].auth + ' and ' + wr[k].acct + ', and the router is asking on ' + gr[k].auth + ' and ' + gr[k].acct + '. Say so after the address: `auth-port ' + wr[k].auth + ' acct-port ' + wr[k].acct + '`.';
      if (gr[k].key !== wr[k].key) return gr[k].key ? 'The key for ' + k + ' isn’t the one the server has. It’s case-sensitive.' : 'The router and ' + k + ' need the same key: inside `radius server ' + k + '`, use `key ' + wr[k].key + '`.';
    }
    for (k in gr) if (!wr[k]) return 'There’s a RADIUS server called ' + k + ' that shouldn’t be there.';
    for (k in wl) if (!same(gl[k], wl[k])) return 'Sign-ins should be checked with ' + wl[k].join(', then ').replace('group radius', 'the RADIUS server').replace('local', 'the device’s own users') + ': `aaa authentication login ' + k + ' ' + wl[k].join(' ') + '`.' + (gl[k] ? ' The order matters.' : '');
    for (k in gl) if (!wl[k]) return 'There’s a list of sign-in methods called ' + k + ' that shouldn’t be there.';
    if (!same(ga.exec, wa.exec)) return wa.exec ? 'The mode people start in should come from ' + (wa.exec[0] === 'local' ? 'the device’s own users' : 'the RADIUS server') + ': `aaa authorization exec default ' + wa.exec.join(' ') + '`.' : 'There shouldn’t be `aaa authorization exec`.';
    var lines = [['con', 'console line'], ['vty', 'remote lines (vty 0 to 4)'], ['vty2', 'remote lines (vty 5 to 15)']];
    for (n = 0; n < lines.length; n++) { var wv = wc[lines[n][0]], gv = gc[lines[n][0]]; if (wv && (wv.list || '') !== (gv.list || '')) return 'On the ' + lines[n][1] + ', ' + (wv.list ? 'sign-ins should use the list ' + wv.list + ', with `login authentication ' + wv.list + '`.' : 'sign-ins should use the default list: `login authentication default`.'); }
    if (gb.secs !== wb.secs || gb.n !== wb.n || gb.win !== wb.win) return wb.secs ? (gb.secs ? 'After ' + wb.n + ' wrong passwords within ' + wb.win + ' seconds, sign-ins should stop for ' + wb.secs + ' seconds' : 'Nothing stops someone guessing passwords yet') + ': `login block-for ' + wb.secs + ' attempts ' + wb.n + ' within ' + wb.win + '`.' : 'There shouldn’t be `login block-for`.';
    if ((gb.acl || '') !== (wb.acl || '')) return wb.acl ? 'While sign-ins are blocked, list ' + wb.acl + ' should still get in: `login quiet-mode access-class ' + wb.acl + '`.' : 'There shouldn’t be a quiet-mode access list.';
    if (!!gb.fail !== !!wb.fail) return wb.fail ? 'Failed sign-ins should be logged: `login on-failure log`.' : 'There shouldn’t be `login on-failure log`.';
    if (!!gb.ok !== !!wb.ok) return wb.ok ? 'Successful sign-ins should be logged: `login on-success log`.' : 'There shouldn’t be `login on-success log`.';
    if (wc.secAlg && !gc.secAlg) return 'The enable secret is stored as an MD5 hash. Type it again as `enable algorithm-type scrypt secret`, and the password.';
    if (!!gc.http !== !!wc.http) return wc.http ? 'The web server should be on: `ip http server`.' : 'The router’s web page is still on, and it isn’t encrypted. Turn it off with `no ip http server`.';
    if (!!gc.https !== !!wc.https) return wc.https ? 'The encrypted web server should be on: `ip http secure-server`.' : 'The router’s encrypted web page is still on. Turn it off with `no ip http secure-server`.';
    for (k in wc.pools) if (!same((gc.pools[k] || {}).opts, wc.pools[k].opts)) { for (n in wc.pools[k].opts || {}) if (((gc.pools[k] || {}).opts || {})[n] !== wc.pools[k].opts[n]) return 'The pool ' + k + ' should hand out option ' + n + ': inside it, use `option ' + n + ' ' + wc.pools[k].opts[n].replace(/\./g, wc.pools[k].opts[n].indexOf('hex') === 0 ? '' : '.') + '`.'; return 'The pool ' + k + ' has a DHCP option that shouldn’t be there.'; }
    if (!same(gc.boot, wc.boot)) {
      if (!wc.boot) return 'There shouldn’t be a `boot system` line.';
      return 'At the next restart, the device should try ' + wc.boot.join(', then ') + ': `boot system flash:' + wc.boot[0] + '`' + (wc.boot.length > 1 ? ' and then the other' : '') + '.' + (gc.boot ? ' It has ' + gc.boot.join(', then ') + '. Clear them with `no boot system`, and type them in order.' : '');
    }
    return '';
  }
  function differFiles(got, want) {
    var id, k, f, h, name = function (d) { return d.cfg.host; }, whole = function (x, side) { return x.cfg && side.devs[x.from] && same(plain(x.cfg), side.devs[x.from].cfg); };
    var match = function (gf, wf) { return wf.cfg ? !!gf.cfg && gf.from === wf.from && (same(plain(gf.cfg), plain(wf.cfg)) || (whole(gf, got) && whole(wf, want))) : gf.md5 === wf.md5; };
    for (id in want.srv) for (k in want.srv[id].files) {
      f = want.srv[id].files[k]; h = (got.srv[id] || { files: {} }).files[k];
      if (!h) return f.cfg ? 'There should be a copy of ' + name(want.devs[f.from]) + '’s settings on the server at ' + want.srv[id].ip + ', called ' + k + ': `copy running-config tftp:`, then answer its questions.' : 'There should be a copy of ' + k + ' on the server at ' + want.srv[id].ip + '.';
      if (!match(h, f)) return 'The copy called ' + k + ' on the server isn’t what was asked for. Copy it again once everything’s set.';
    }
    for (id in want.devs) {
      var w = want.devs[id], g = got.devs[id], who = name(w), gn = {};
      (g.files || []).forEach(function (x) { gn[x.name] = x; });
      for (k = 0; k < (w.files || []).length; k++) {
        f = w.files[k]; h = g.files ? gn[f.name] : f.name === 'practice-' + w.kind + '.bin' ? f : null;
        if (!h) return f.cfg ? 'There should be a copy of the settings in ' + who + '’s flash, called ' + f.name + ': `copy running-config flash:' + f.name + '`.' : f.name + ' isn’t in ' + who + '’s flash yet: `copy tftp: flash:`, then answer its questions.';
        if (!match(h, f)) return f.name + ' in ' + who + '’s flash isn’t the one asked for.' + (f.cfg ? '' : ' Check it with `verify /md5`, and copy it again.');
      }
      if (w.files) for (k in gn) if (IMAGES[k] && !w.files.some(function (x) { return x.name === k; })) return k + ' should be gone from ' + who + '’s flash: `delete flash:' + k + '`.';
      var first = 'practice-' + w.kind + '.bin';
      if ((g.image || first) !== (w.image || first)) return w.image ? who + ' is still running ' + (g.image || first) + ', and it should be running ' + w.image + '. Once `boot system` is set and saved, `reload` starts it.' : who + ' should still be running ' + first + '.';
    }
    return '';
  }
  var plain = function (c) { var x = copy(c); x.order.forEach(function (n) { delete x.ifs[n].method; }); return x; };
  /* What differs in the settings Level 3 added: on an interface, then on the device */
  function differIf(name, wi, gi) {
    var dir, wa, ga, io;
    for (dir in { Out: 1, In: 1 }) {
      wa = wi['ac' + dir]; ga = gi['ac' + dir]; io = dir.toLowerCase();
      if (wa && wa !== ga) return name + ' should check access list ' + wa + ' on the way ' + io + (ga ? ', and it checks ' + ga + '.' : '.') + ' Inside it, use `ip access-group ' + wa + ' ' + io + '`.';
    }
    for (dir in { Out: 1, In: 1 }) {
      wa = wi['ac' + dir]; ga = gi['ac' + dir]; io = dir.toLowerCase();
      if (!wa && ga) return name + ' shouldn’t check an access list on the way ' + io + '. Inside it, use `no ip access-group ' + ga + ' ' + io + '`.';
    }
    if (gi.nin !== wi.nin) return wi.nin ? name + ' should be an inside interface for NAT: inside it, use `ip nat inside`.' : name + ' shouldn’t be an inside interface for NAT.';
    if (gi.nout !== wi.nout) return wi.nout ? name + ' should be the outside interface for NAT: inside it, use `ip nat outside`.' : name + ' shouldn’t be an outside interface for NAT.';
    var wp = wi.ps || { on: false, max: 1, viol: 'shutdown', sticky: false, macs: [] }, gp = gi.ps || { on: false, max: 1, viol: 'shutdown', sticky: false, macs: [] };
    if (gp.on !== wp.on) return wp.on ? 'Port security isn’t on for ' + name + ' yet. Inside it, use `switchport port-security`' + (gi.mode ? '.' : ', after `switchport mode access`.') : name + ' shouldn’t have port security on.';
    if (gp.max !== wp.max) return name + ' should take at most ' + wp.max + ' card' + (wp.max > 1 ? 's' : '') + ', with `switchport port-security maximum ' + wp.max + '`, and it takes ' + gp.max + '.';
    if (gp.viol !== wp.viol) return 'On ' + name + ', a violation should ' + (wp.viol === 'shutdown' ? 'shut the port down' : wp.viol === 'restrict' ? 'drop the stranger’s frames and count them' : 'drop the stranger’s frames, silently') + ': use `switchport port-security violation ' + wp.viol + '`.';
    if (gp.sticky !== wp.sticky) return wp.sticky ? name + ' should remember the cards it learns, with `switchport port-security mac-address sticky`.' : name + ' shouldn’t use sticky learning.';
    var mk = function (m) { return (m.sticky ? 'sticky ' : '') + m.mac; }, wm = wp.macs.map(mk).sort().join(), gm = gp.macs.map(mk).sort().join();
    if (gm !== wm) return name + '’s secure addresses aren’t the ones they should be. Check them with `show port-security interface`.';
    if (gi.trust !== wi.trust) return wi.trust ? 'DHCP snooping should trust ' + name + ', the way to the real DHCP server: inside it, use `ip dhcp snooping trust`.' : 'DHCP snooping shouldn’t trust ' + name + '. Only the port towards the real DHCP server should be trusted.';
    if (gi.rtrust !== wi.rtrust) return wi.rtrust ? name + ' should trust the relay information in DHCP requests: `ip dhcp relay information trusted`.' : name + ' shouldn’t have `ip dhcp relay information trusted`.';
    if (gi.pf !== wi.pf) return wi.pf ? name + ' should be an edge port, with `spanning-tree portfast`.' : name + ' shouldn’t have PortFast: something other than one device is plugged in there.';
    if (gi.bg !== wi.bg) return wi.bg ? name + ' should have BPDU guard, with `spanning-tree bpduguard enable`.' : name + ' shouldn’t have BPDU guard.';
    if (!same(gi.chan, wi.chan)) return wi.chan ? name + ' should be in channel group ' + wi.chan.g + ' in mode ' + wi.chan.mode + ': inside it, use `channel-group ' + wi.chan.g + ' mode ' + wi.chan.mode + '`.' : name + ' shouldn’t be in a channel group.';
    return '';
  }
  function differAcl(wc, gc) {
    var k, n, wl, gl, std;
    for (k in wc.acls) {
      wl = wc.acls[k]; gl = gc.acls[k]; std = wl.type === 'standard';
      if (!gl) return 'There should be ' + (std ? 'a standard' : 'an extended') + ' access list ' + k + '. ' + (wl.named ? 'Make it with `ip access-list ' + wl.type + ' ' + k + '`.' : 'Its lines start `access-list ' + k + '`.');
      if (gl.type !== wl.type) return 'Access list ' + k + ' should be ' + (std ? 'a standard' : 'an extended') + ' one.';
      var we = wl.list.filter(function (e) { return e.act !== 'remark'; }), ge = gl.list.filter(function (e) { return e.act !== 'remark'; });
      /* when every line permits (or every line denies), their order makes no difference */
      var one = function (l) { return l.every(function (e) { return e.act === l[0].act; }); }, byText = function (a, b) { var x = entryText(a, std), y = entryText(b, std); return x < y ? -1 : x > y ? 1 : 0; };
      if (we.length && one(we) && one(ge)) { we = we.slice().sort(byText); ge = ge.slice().sort(byText); }
      for (n = 0; n < we.length; n++) {
        var wt = entryText(we[n], std).replace(/ +/g, ' ');
        if (!ge[n]) return 'Access list ' + k + ' is missing a line' + (n ? ' after its first ' + n : '') + ': `' + wt + '`.';
        if (!sameEntry(ge[n], we[n])) return 'In access list ' + k + ', line ' + (n + 1) + ' should be `' + wt + '`, and it’s `' + entryText(ge[n], std).replace(/ +/g, ' ') + '`. The order matters: the first line that matches decides.';
      }
      if (ge.length > we.length) return 'Access list ' + k + ' has a line too many: `' + entryText(ge[we.length], std).replace(/ +/g, ' ') + '`.';
    }
    for (k in gc.acls) if (!wc.acls[k]) return 'There’s an access list ' + k + ' that shouldn’t be there.';
    return '';
  }
  function differDev(w, g) {
    var wc = w.cfg, gc = g.cfg, k, n;
    var lines = [['con', 'console line'], ['vty', 'remote lines (vty 0 to 4)'], ['vty2', 'remote lines (vty 5 to 15)']];
    for (n = 0; n < lines.length; n++) { var wv = wc[lines[n][0]], gv = gc[lines[n][0]]; if (wv && (wv.acl || '') !== (gv.acl || '')) return 'On the ' + lines[n][1] + ', ' + (wv.acl ? 'log-ins should be checked against access list ' + wv.acl + ', with `access-class ' + wv.acl + ' in`.' : 'there shouldn’t be an `access-class`.'); }
    var wn = wc.nat, gn = gc.nat, sk = function (x) { return x.l + ' ' + x.g; }, rk = function (r) { return r.acl + ' ' + (r.iface ? 'interface ' + r.iface : 'pool ' + r.pool) + (r.overload ? ' overload' : ''); };
    for (k in wn.pools) if (!same(gn.pools[k], wn.pools[k])) return 'There should be a NAT pool ' + k + ' from ' + wn.pools[k].start + ' to ' + wn.pools[k].end + ': `ip nat pool ' + k + ' ' + wn.pools[k].start + ' ' + wn.pools[k].end + ' netmask ' + wn.pools[k].mask + '`.';
    for (k in gn.pools) if (!wn.pools[k]) return 'There’s a NAT pool ' + k + ' that shouldn’t be there.';
    var ws = wn.statics.map(sk).sort(), gs = gn.statics.map(sk).sort(), wr = wn.rules.map(rk).sort(), gr = gn.rules.map(rk).sort();
    for (n = 0; n < ws.length; n++) if (gs.indexOf(ws[n]) < 0) return 'NAT should always swap ' + ws[n].replace(' ', ' for ') + ': `ip nat inside source static ' + ws[n] + '`.';
    for (n = 0; n < gs.length; n++) if (ws.indexOf(gs[n]) < 0) return 'The static NAT `ip nat inside source static ' + gs[n] + '` shouldn’t be there.';
    for (n = 0; n < wr.length; n++) if (gr.indexOf(wr[n]) < 0) return 'NAT needs `ip nat inside source list ' + wr[n] + '`.';
    for (n = 0; n < gr.length; n++) if (wr.indexOf(gr[n]) < 0) return 'The NAT rule `ip nat inside source list ' + gr[n] + '` shouldn’t be there.';
    var ws2 = wc.snoop, gs2 = gc.snoop;
    if (gs2.on !== ws2.on) return ws2.on ? 'DHCP snooping isn’t on yet: `ip dhcp snooping` in configuration mode.' : 'DHCP snooping should be off.';
    if (gs2.vlans.join() !== ws2.vlans.join()) return 'DHCP snooping should watch VLAN' + (ws2.vlans.length === 1 ? ' ' : 's ') + (vlanRange(ws2.vlans) || 'none') + ', with `ip dhcp snooping vlan ' + vlanRange(ws2.vlans) + '`.';
    if (gs2.opt82 !== ws2.opt82) return ws2.opt82 ? 'The switch should add option 82 to DHCP requests, as it does unless told not to.' : 'The router is the DHCP server here, and it drops requests with option 82 in them. Stop the switch adding it: `no ip dhcp snooping information option`.';
    if (gc.rtrust !== wc.rtrust) return wc.rtrust ? 'The router should trust the relay information in DHCP requests: `ip dhcp relay information trust-all`.' : 'There shouldn’t be `ip dhcp relay information trust-all`.';
    var wt2 = wc.stp, gt2 = gc.stp;
    if (gt2.mode !== wt2.mode) return 'Spanning tree should run as ' + (wt2.mode === 'rapid-pvst' ? 'Rapid PVST+: `spanning-tree mode rapid-pvst`.' : 'PVST+, as it does by default.');
    if (gt2.off.join() !== wt2.off.join()) return wt2.off.length ? 'Spanning tree should be off for VLAN ' + vlanRange(wt2.off) + '.' : 'Spanning tree should be on for every VLAN. Turn it back on with `spanning-tree vlan ' + vlanRange(gt2.off) + '`.';
    for (k in wt2.prio) if (gt2.prio[k] !== wt2.prio[k]) return 'For VLAN ' + k + ', this switch’s priority should be ' + wt2.prio[k] + (gt2.prio[k] !== undefined ? ', and it’s ' + gt2.prio[k] : ', and it’s still the default, 32768') + '. Use `spanning-tree vlan ' + k + ' priority ' + wt2.prio[k] + '`' + (wt2.prio[k] === 24576 ? ' or `spanning-tree vlan ' + k + ' root primary`.' : '.');
    for (k in gt2.prio) if (wt2.prio[k] === undefined) return 'For VLAN ' + k + ', this switch’s priority should be the default, 32768.';
    if (!!gt2.pfDef !== !!wt2.pfDef) return wt2.pfDef ? 'PortFast should be on for every access port: `spanning-tree portfast default`.' : 'There shouldn’t be `spanning-tree portfast default`.';
    if (!!gt2.bgDef !== !!wt2.bgDef) return wt2.bgDef ? 'BPDU guard should be on for every PortFast port: `spanning-tree portfast bpduguard default`.' : 'There shouldn’t be `spanning-tree portfast bpduguard default`.';
    return '';
  }
  /* What differs in the settings Level 4 added. OSPF is judged on what it does, not how it was typed: which interfaces are in it, in
     which area, which are passive, what each costs, the router ID and the default route handed out. So a network statement for each
     network, one wider statement, and ip ospf 1 area 0 on each interface all pass alike. */
  function ospfView(c) {
    var ps = keys(c.ospf || {}).map(Number).sort(function (a, b) { return a - b; }), v = { on: ps.length > 0, rid: '', dio: '', ref: 100, ifs: {} };
    if (!v.on) return v;
    var o = c.ospf[ps[0]]; v.rid = o.rid; v.dio = o.dio; v.ref = o.ref || 100;
    c.order.forEach(function (n) {
      var i = c.ifs[n], pid = null, area = null;
      if (!i.ip) return;
      if (i.oarea && c.ospf[i.oarea.pid]) { pid = i.oarea.pid; area = i.oarea.area; }
      else ps.forEach(function (p) { c.ospf[p].nets.forEach(function (x) { if (pid === null && inAddr({ a: x.a, w: x.w }, i.ip)) { pid = p; area = x.area; } }); });
      if (pid === null) return;
      var q = c.ospf[pid];
      v.ifs[n] = { area: areaNum(area), passive: q.pdef ? q.nopass.indexOf(n) < 0 : q.passive.indexOf(n) >= 0, cost: i.ocost || 0 };
    });
    return v;
  }
  function differL4(w, g) {
    var wc = w.cfg, gc = g.cfg, k, n, a = ospfView(wc), b = ospfView(gc), net = function (c, x) { var i = c.ifs[x]; return ipStr(netOf(i.ip, maskLen(i.mask))) + '/' + maskLen(i.mask); };
    if (a.on !== b.on) return a.on ? 'OSPF isn’t running yet. Start it with `router ospf 1` in configuration mode.' : 'OSPF shouldn’t be running here. Take it out with `no router ospf` and its number.';
    if (a.on) {
      if (a.rid !== b.rid) return a.rid ? 'OSPF’s router ID should be ' + a.rid + (b.rid ? ', and it’s ' + b.rid : '') + '. Inside `router ospf 1`, use `router-id ' + a.rid + '`.' : 'OSPF shouldn’t have a router ID set by hand.';
      for (k in a.ifs) {
        if (!b.ifs[k]) return 'OSPF isn’t running on ' + k + ' yet, so its network, ' + net(wc, k) + ', isn’t shared. Add a `network` statement that covers ' + wc.ifs[k].ip + ', in area ' + a.ifs[k].area + ', or use `ip ospf 1 area ' + a.ifs[k].area + '` inside the interface.';
        if (b.ifs[k].area !== a.ifs[k].area) return k + ' is in OSPF area ' + b.ifs[k].area + ', and it should be in area ' + a.ifs[k].area + '. The routers at each end of a link must agree on the area.';
      }
      for (k in b.ifs) if (!a.ifs[k]) return 'OSPF shouldn’t be running on ' + k + '. Check which addresses your `network` statements cover: the wildcard bits decide.';
      for (k in a.ifs) if (b.ifs[k].passive !== a.ifs[k].passive) return a.ifs[k].passive ? k + ' should be passive: its network is shared, but no hellos go out of it. Inside `router ospf 1`, use `passive-interface ' + k + '`.' : k + ' shouldn’t be passive: OSPF needs to find its neighbour through it. Take out its `passive-interface`.';
      for (k in a.ifs) if (b.ifs[k].cost !== a.ifs[k].cost) return a.ifs[k].cost ? k + '’s OSPF cost should be ' + a.ifs[k].cost + ': inside it, use `ip ospf cost ' + a.ifs[k].cost + '`.' : k + ' shouldn’t have a cost of its own. Take out its `ip ospf cost`.';
      if (a.ref !== b.ref) return 'The reference bandwidth should be ' + a.ref + ' megabits: inside `router ospf 1`, use `auto-cost reference-bandwidth ' + a.ref + '`.';
      if (a.dio !== b.dio) return a.dio ? 'This router should hand its default route on to the others: inside `router ospf 1`, use `default-information originate`' + (a.dio === 'always' ? ' always' : '') + '.' : 'This router shouldn’t hand out a default route with OSPF.';
    }
    if (!!gc.v6uni !== !!wc.v6uni) return wc.v6uni ? 'The router isn’t passing IPv6 packets on yet. Turn that on with `ipv6 unicast-routing` in configuration mode.' : 'There shouldn’t be `ipv6 unicast-routing`.';
    for (n = 0; n < wc.order.length; n++) {
      var nm = wc.order[n], wi = wc.ifs[nm], gi = gc.ifs[nm] || {}, six = function (i) { return (i.v6 || []).map(function (x) { return x.a + '/' + x.len + (x.eui ? ' eui-64' : ''); }).sort().join(', '); };
      if (six(gi) !== six(wi)) return six(wi) ? nm + ' should have the IPv6 address ' + six(wi) + (six(gi) ? ', and it has ' + six(gi) : '') + '. Inside it, use `ipv6 address ' + (wi.v6[0].a + '/' + wi.v6[0].len).toLowerCase() + (wi.v6[0].eui ? ' eui-64' : '') + '`.' : nm + ' shouldn’t have an IPv6 address.';
      if ((gi.v6ll || '') !== (wi.v6ll || '')) return wi.v6ll ? nm + '’s link-local address should be ' + wi.v6ll + ': inside it, use `ipv6 address ' + wi.v6ll.toLowerCase() + ' link-local`.' : nm + ' should keep the link-local address it makes for itself.';
      if (!!gi.v6on !== !!wi.v6on) return wi.v6on ? nm + ' should have IPv6 turned on, with `ipv6 enable`.' : nm + ' shouldn’t have `ipv6 enable`.';
      var wh = wi.hsrp || {}, gh = gi.hsrp || {};
      for (k in wh) {
        if (!gh[k]) return nm + ' should be in HSRP group ' + k + (wh[k].ip ? ', with the virtual address ' + wh[k].ip + ': inside it, use `standby ' + k + ' ip ' + wh[k].ip + '`.' : '.');
        if (gh[k].ip !== wh[k].ip) return wh[k].ip ? 'In HSRP group ' + k + ' on ' + nm + ', the virtual address should be ' + wh[k].ip + ': `standby ' + k + ' ip ' + wh[k].ip + '`.' : 'In HSRP group ' + k + ' on ' + nm + ', the virtual address should be learnt from the active router, not typed in.';
        if ((gh[k].prio || 100) !== (wh[k].prio || 100)) return 'On ' + nm + ', HSRP group ' + k + '’s priority should be ' + (wh[k].prio || 100) + ', and it’s ' + (gh[k].prio || 100) + '. Use `standby ' + k + ' priority ' + (wh[k].prio || 100) + '`.';
        if (!!gh[k].pre !== !!wh[k].pre) return wh[k].pre ? 'On ' + nm + ', HSRP group ' + k + ' should take over when it can: `standby ' + k + ' preempt`.' : 'On ' + nm + ', HSRP group ' + k + ' shouldn’t have `preempt`.';
      }
      for (k in gh) if (!wh[k]) return nm + ' shouldn’t be in HSRP group ' + k + '.';
    }
    var r6 = function (c) { return (c.v6routes || []).map(function (r) { return r.pre + '/' + r.len + ' ' + r.hop; }).sort(); }, wr = r6(wc), gr = r6(gc);
    for (n = 0; n < wr.length; n++) if (gr.indexOf(wr[n]) < 0) return 'The router needs the route `ipv6 route ' + wr[n].toLowerCase() + '`.';
    for (n = 0; n < gr.length; n++) if (wr.indexOf(gr[n]) < 0) return 'The route `ipv6 route ' + gr[n].toLowerCase() + '` shouldn’t be there.';
    var wn = (wc.ntp || []).slice().sort(), gn = (gc.ntp || []).slice().sort();
    for (n = 0; n < wn.length; n++) if (gn.indexOf(wn[n]) < 0) return 'This device should take its time from ' + wn[n] + ': `ntp server ' + wn[n] + '` in configuration mode.';
    for (n = 0; n < gn.length; n++) if (wn.indexOf(gn[n]) < 0) return 'There shouldn’t be `ntp server ' + gn[n] + '`.';
    if ((gc.stamps || '') !== (wc.stamps || '')) return wc.stamps ? 'Log messages should carry the date and time, to the millisecond: `service timestamps log datetime msec`.' : 'There shouldn’t be timestamps set on the log messages.';
    var wl = wc.log || {}, gl = gc.log || {};
    if (!!gl.buf !== !!wl.buf) return wl.buf ? 'Log messages should be kept in memory too, with `logging buffered`.' : 'There shouldn’t be `logging buffered`.';
    if ((gl.bufLvl || '') !== (wl.bufLvl || '') || (gl.bufSize || 0) !== (wl.bufSize || 0)) return 'The log buffer should be `logging buffered' + (wl.bufSize ? ' ' + wl.bufSize : '') + (wl.bufLvl ? ' ' + wl.bufLvl : '') + '`.';
    var wh2 = (wl.hosts || []).slice().sort(), gh2 = (gl.hosts || []).slice().sort();
    for (n = 0; n < wh2.length; n++) if (gh2.indexOf(wh2[n]) < 0) return 'Log messages should go to the syslog server at ' + wh2[n] + ': `logging host ' + wh2[n] + '`.';
    for (n = 0; n < gh2.length; n++) if (wh2.indexOf(gh2[n]) < 0) return 'Log messages shouldn’t go to ' + gh2[n] + '. Take out its `logging host`.';
    if ((gl.trap || '') !== (wl.trap || '')) return 'Only messages of level ' + SEV.indexOf(wl.trap || 'informational') + ' (' + (wl.trap || 'informational') + ') and more severe should go to the syslog server: `logging trap ' + (wl.trap || 'informational') + '`.';
    if ((gl.con || '') !== (wl.con || '')) return 'The console should show messages of level ' + SEV.indexOf(wl.con || 'debugging') + ' (' + (wl.con || 'debugging') + ') and more severe: `logging console ' + (wl.con || 'debugging') + '`.';
    return '';
  }
  var tidyOut = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); };
  /* A fault can be put right in more than one way. `free` in a step names what may differ from the model answer, since `verify` shows
     whether it works: trunk (the VLANs a trunk allows), acl (access lists) and nat (NAT rules). The rest is compared as always. */
  function freed(got, want, free) {
    (free || []).forEach(function (f) {
      keys(want.devs).forEach(function (id) {
        var g = got.devs[id].cfg, w = want.devs[id].cfg;
        if (f === 'trunk') w.order.forEach(function (n) { if (g.ifs[n]) g.ifs[n].allowed = w.ifs[n].allowed; });
        else g[f === 'acl' ? 'acls' : f] = w[f === 'acl' ? 'acls' : f];
      });
    });
    return got;
  }
  function check(s, code) {
    var i, src = String(code || '');
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    var want = run(s.sol, { setup: s.setup }), mine = run(src, { setup: s.setup }), ws = shape(want.sim), msg = differ(freed(shape(mine.sim), ws, s.free), ws, s.where);
    if (msg) return { ok: false, kind: 'dom', msg: msg };
    if (s.show) {
      var last = tidyOut(want.outs[want.outs.length - 1]);
      if (!mine.outs.some(function (o) { return tidyOut(o) === last; })) return { ok: false, kind: 'dom', msg: 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
    }
    if (s.verify) {
      var a = probeAll(want.sim, s.verify), b = probeAll(mine.sim, s.verify);
      if (a !== b) return { ok: false, kind: 'dom', msg: s.verifyMsg || 'It isn’t working yet. `' + s.verify + '` should show what’s in the box, and it doesn’t.' };
    }
    return { ok: true };
  }
  /* verify may be several commands, a line each, such as @PC1 ipconfig /renew then @PC1 ping 192.168.20.10 */
  var probeAll = function (sim, v) { return String(v).split('\n').map(function (l) { return tidyOut(sim.probe(l)); }).join('\n\n'); };
  function goal(s) {
    if (!s.sol) return '';
    if (s.verify) { var v = run(s.sol, { setup: s.setup }); return probeAll(v.sim, s.verify); }
    if (!s.show) return '';
    var w = run(s.sol, { setup: s.setup }); return tidyOut(w.outs[w.outs.length - 1]);
  }
  /* A command run as if from # (for open projects' probes and `verify`), leaving the console where it was. */
  Sim.prototype.probe = function (line) {
    var keep = [this.on, this.mode, this.ctx, this.pending, this.err, this.stack], m = /^@(\S+)\s+(.*)$/.exec(line), out;
    if (m) { this.on = m[1]; line = m[2]; }
    this.pending = null; this.mode = this.dev().kind === 'pc' ? 'user' : 'priv'; this.stack = [];
    out = this.exec(line);
    this.on = keep[0]; this.mode = keep[1]; this.ctx = keep[2]; this.pending = keep[3]; this.err = keep[4]; this.stack = keep[5];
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
    [/may not have its name changed|may not be deleted/, 'VLAN 1 is the default VLAN, and it can’t be renamed or deleted. Make a new VLAN instead.'],
    [/LAN subinterface is only allowed/, 'A subinterface needs to know its VLAN before it can have an address. Give it `encapsulation dot1Q` and the VLAN’s number first.'],
    [/same VID/, 'Each VLAN can have only one subinterface on a port. Check the number after `dot1Q`: it should be this subinterface’s own VLAN.'],
    [/Connection refused by remote host/, 'Something answered at that address, but it won’t take SSH. The device there needs SSH keys, a user to log in as, and vty lines that let SSH in.'],
    [/Connection timed out/, 'Nothing answered at that address. Check it, and check that a route leads there and back: `ping` it first.'],
    [/Authentication failed/, 'The user name or the password wasn’t right at the other end. Both are case-sensitive, and the password is the user’s own, from `username`.'],
    [/No password set/, 'Over SSH, `enable` asks for the enable secret of the device you’ve reached, and this one has none. Set one there with `enable secret`.'],
    [/LLDP is not enabled/, 'LLDP is off until it’s turned on with `lldp run` in configuration mode, on this device and on its neighbours.'],
    [/CDP is not enabled/, 'CDP has been turned off on this device with `no cdp run`. `cdp run` turns it back on.'],
    [/no adapter is in the state permissible/, 'This PC has an address typed in, so there’s no lease to renew. Only a PC that gets its address by DHCP can renew it.'],
    [/is a dynamic port/, 'Port security only goes on a port that has been set as an access port (or a trunk). Inside the port, use `switchport mode access` first.'],
    [/Bridge Priority must be in increments/, 'A bridge priority is a multiple of 4096, because the rest of the number holds the VLAN. Pick one of the values listed.'],
    [/Duplicate sequence number/, 'That list already has a line with that number. Pick a number between two of the lines that are there: `show access-lists` lists them.'],
    [/named .* access list with this name already exists/, 'A list’s name belongs to one kind of list. Use the kind it already is, or pick a new name.'],
    [/End address less than starting address/, 'A pool runs from its first address up to its last: put the lower address first.'],
    [/unable to contact your DHCP server/, 'No DHCP server answered. The router needs a pool for this PC’s network, or, if the server is on another network, `ip helper-address` on the interface the PC’s requests arrive at.'],
    [/No valid route for destination/, 'The router has no IPv6 route to that address. `show ipv6 route` lists the ones it has: add one with `ipv6 route`, or give an interface an address in that network.'],
    [/is already in area/, 'A network statement can only be in one area. Take the old one out with `no network`, then type it with the right area.'],
    [/not within subnet/, 'HSRP’s virtual address has to be in the same network as the interface’s own address.'],
    [/\(Timed out\)/, 'The TFTP server didn’t answer. Check its address, and that the device can `ping` it.'],
    [/No such file or directory|File not found/, 'There’s no file with that name there. Names are case-sensitive: `show flash:` lists the ones on this device.'],
    [/Error verifying/, 'The file’s MD5 isn’t the one its maker gives, so it was damaged on the way, or it isn’t the file you think. Copy it again before you start anything from it.'],
    [/Not enough space/, 'The file is bigger than the free space in flash. `show flash:` says how much there is.'],
    [/rejected by server/, 'The server answered, and said no: the name or the password isn’t one it knows. The link and the key are fine.'],
    [/No authoritative response/, 'No server gave an answer the router could use. Check its address, the ports (1812 and 1813 here), the key, and that the router can `ping` it.'],
    [/Invalid link-local address|Prefix length must be 64/, 'A link-local address starts FE80, and eui-64 needs a prefix of 64 bits or fewer.']
  ];
  function friendly(err) {
    var m = String(err), i, lines = m.split('\n'), detail = lines.filter(function (l) { return /^%|Translating|not recognized|^Default VLAN|^Bad mask|^Please create|^Configuration of multiple|^An error occurred|^The operation failed/.test(l); })[0] || lines[lines.length - 1];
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
    ipconfig: 'ipconfig: this PC’s address, mask and gateway', 'pc ping': 'ping: on a PC, sends four test packets and counts the replies',
    'switchport mode trunk': 'switchport mode trunk: make the port a trunk, which carries every VLAN, each frame tagged with its VLAN’s number',
    'show interfaces trunk': 'show interfaces trunk: the trunks, their native VLAN, and the VLANs each one carries',
    'switchport trunk native vlan': 'switchport trunk native vlan: the VLAN a trunk carries without a tag. Both ends must agree\nswitchport trunk native vlan 99  an unused VLAN',
    'switchport trunk allowed vlan': 'switchport trunk allowed vlan: the only VLANs a trunk carries\nswitchport trunk allowed vlan 10,20,99  this list replaces the old one\nswitchport trunk allowed vlan add 30  adds one',
    'switchport nonegotiate': 'switchport nonegotiate: stop the port bargaining over whether to be a trunk',
    'interface sub': 'interface g0/0.10: a subinterface, one part of a port, for one VLAN',
    'encapsulation dot1Q': 'encapsulation dot1Q: the VLAN a subinterface belongs to, by its tag\nencapsulation dot1Q 10  VLAN 10. Before the address',
    'ip helper-address': 'ip helper-address: pass the DHCP requests that arrive here on to a server on another network\nip helper-address 10.0.0.2  the server’s address',
    'ip dhcp excluded-address': 'ip dhcp excluded-address: addresses DHCP must never give out\nip dhcp excluded-address 192.168.1.1 192.168.1.9  .1 to .9',
    'ip dhcp pool': 'ip dhcp pool: make a pool of addresses to hand out, and go into it\nip dhcp pool STAFF  the prompt becomes (dhcp-config)#',
    network: 'network: the network a pool hands out addresses from\nnetwork 192.168.1.0 255.255.255.0  .1 to .254',
    'default-router': 'default-router: the gateway each PC is given', 'dns-server': 'dns-server: the DNS server each PC is given',
    'domain-name dhcp': 'domain-name: the domain each PC is given', lease: 'lease: how long an address is lent for\nlease 0 8  no days and 8 hours',
    'show ip dhcp binding': 'show ip dhcp binding: which address has been lent to which network card',
    'ipconfig /renew': 'ipconfig /renew: ask a DHCP server for an address', 'ipconfig /release': 'ipconfig /release: give the address back',
    ssh: 'ssh -l: log in to another device over the network, from this one\nssh -l admin 192.168.1.2  as the user admin. The password is asked for',
    'exit ssh': 'exit: on a device you reached with ssh, close the connection and come back',
    'show cdp neighbors': 'show cdp neighbors: the Cisco devices plugged into this one, and which port goes where',
    'show cdp neighbors detail': 'show cdp neighbors detail: the same, with each neighbour’s address and software',
    'cdp run': 'cdp run: turn CDP on for the whole device', 'no cdp run': 'no cdp run: turn CDP off for the whole device',
    'no cdp enable': 'no cdp enable: stop CDP on this interface, so a stranger plugged in learns nothing', 'cdp enable': 'cdp enable: turn CDP back on for this interface',
    'lldp run': 'lldp run: turn on LLDP, the standard way to find neighbours, which every maker’s kit speaks', 'no lldp run': 'no lldp run: turn LLDP off',
    'show lldp neighbors': 'show lldp neighbors: the devices plugged into this one that speak LLDP',
    /* Level 3 */
    'access-list standard': 'access-list: a numbered access list, one line each. 1 to 99 are standard: they check where a packet came from\naccess-list 10 deny 192.168.20.0 0.0.0.255  every address that starts 192.168.20',
    'access-list extended': 'access-list: 100 to 199 are extended: they check the kind of traffic, where from and where to\naccess-list 110 deny ip 192.168.20.0 0.0.0.255 any',
    'acl wildcard': 'wildcard bits: 0 means the bit must match, 1 means it can be anything\n0.0.0.255  the last number can be anything\nany  every address\nhost 192.168.2.20  this address only',
    'acl proto': 'permit or deny, then the kind of traffic, where from, and where to\nip  every kind\nicmp  pings\ntcp ... eq 80  the web, port 80\nany, host A, or A and its wildcard bits',
    remark: 'remark: a note in an access list, for the next person', 'ip access-list standard': 'ip access-list standard: a standard list with a name, edited line by line\nthe prompt becomes (config-std-nacl)#',
    'ip access-list extended': 'ip access-list extended: an extended list with a name, edited line by line\n15 permit ...  a line between 10 and 20\nno 20  takes line 20 out',
    'ip access-group': 'ip access-group: check the packets passing an interface against a list\nip access-group 10 out  on their way out\nip access-group GUESTS in  on their way in',
    'access-class': 'access-class: check who may log in on these lines against a standard list\naccess-class 11 in', 'show access-lists': 'show access-lists: every list, its lines in order, and how many packets each line matched',
    'clear access-list counters': 'clear access-list counters: start the counts of matches again from nothing',
    'ip nat inside': 'ip nat inside: this interface faces the private addresses', 'ip nat outside': 'ip nat outside: this interface faces the internet',
    'ip nat inside source static': 'ip nat inside source static: always swap one private address for one public one\nip nat inside source static 192.168.10.11 203.0.113.3',
    'nat overload': 'ip nat inside source list ... overload: everyone the list permits shares one public address, told apart by port numbers (PAT)\nip nat inside source list 1 interface g0/2 overload',
    'nat pool rule': 'ip nat inside source list ... pool: each address the list permits borrows a public one from a pool', 'ip nat pool': 'ip nat pool: a range of public addresses to lend\nip nat pool PUBLIC 203.0.113.3 203.0.113.6 netmask 255.255.255.248',
    'show ip nat translations': 'show ip nat translations: which private address has been swapped for which public one', 'clear ip nat translation': 'clear ip nat translation *: forget the translations made so far',
    'switchport port-security': 'switchport port-security: this port takes only the cards it knows: one, unless told more', 'switchport port-security maximum': 'switchport port-security maximum: how many cards the port takes',
    'switchport port-security violation': 'switchport port-security violation: what a stranger causes\nshutdown  the port is err-disabled (the default)\nrestrict  the stranger is dropped and counted\nprotect  the stranger is dropped',
    'switchport port-security mac-address sticky': 'switchport port-security mac-address sticky: write the cards the port learns into the settings, so that a save keeps them',
    'switchport port-security mac-address': 'switchport port-security mac-address: a card the port always takes, typed in', 'show port-security interface': 'show port-security interface: a secure port’s state, its cards, and its violations',
    'ip dhcp snooping': 'ip dhcp snooping: turn DHCP snooping on, for the VLANs named with ip dhcp snooping vlan', 'ip dhcp snooping vlan': 'ip dhcp snooping vlan: the VLANs whose DHCP the switch watches',
    'no ip dhcp snooping information option': 'no ip dhcp snooping information option: don’t add option 82 to requests. A router acting as the DHCP server drops them',
    'ip dhcp snooping trust': 'ip dhcp snooping trust: DHCP’s answers may come in here: the way to the real server', 'show ip dhcp snooping binding': 'show ip dhcp snooping binding: the leases the switch has seen, card by card',
    'ip dhcp relay information trust-all': 'ip dhcp relay information trust-all: on a router, accept DHCP requests that a switch has added option 82 to',
    'ip dhcp relay information trusted': 'ip dhcp relay information trusted: the same, for one interface',
    'spanning-tree mode': 'spanning-tree mode: which spanning tree runs\nspanning-tree mode rapid-pvst  Rapid PVST+, which settles in a second or two',
    'spanning-tree vlan': 'no spanning-tree vlan: turn spanning tree off for a VLAN. Don’t', 'no spanning-tree vlan': 'no spanning-tree vlan: turn spanning tree off for a VLAN. Don’t',
    'spanning-tree vlan priority': 'spanning-tree vlan priority: this switch’s priority for a VLAN, a multiple of 4096. The lowest becomes the root\nspanning-tree vlan 1 priority 4096',
    'spanning-tree vlan root': 'spanning-tree vlan root primary: make this switch the root for a VLAN, by setting its priority low enough',
    'spanning-tree portfast': 'spanning-tree portfast: a port for one device forwards at once, without spanning tree’s wait',
    'spanning-tree bpduguard enable': 'spanning-tree bpduguard enable: err-disable the port if a switch is plugged into it',
    'spanning-tree portfast default': 'spanning-tree portfast default: PortFast on every access port', 'spanning-tree portfast bpduguard default': 'spanning-tree portfast bpduguard default: BPDU guard on every PortFast port',
    'show spanning-tree': 'show spanning-tree: for each VLAN, the root, and each port’s role (Root, Desg, Altn) and state (FWD or BLK)',
    'channel-group': 'channel-group: bundle this port with others into one Port-channel\nchannel-group 1 mode active  LACP, asking the far end\nmode passive  LACP, answering only', 'show etherchannel summary': 'show etherchannel summary: each channel, and whether each port is bundled (P)',
    /* Level 4 */
    'router ospf': 'router ospf: start OSPF and go into its settings. The number is this router’s own\nrouter ospf 1  the prompt becomes (config-router)#', 'router-id': 'router-id: the name this router goes by in OSPF, written like an address\nrouter-id 1.1.1.1',
    'network area': 'network: run OSPF on the interfaces whose addresses the statement covers, in an area\nnetwork 10.0.0.0 0.0.0.3 area 0  wildcard bits, as in an access list',
    'ip ospf area': 'ip ospf 1 area 0: inside an interface, run OSPF on it, in area 0', 'ip ospf cost': 'ip ospf cost: what sending out of this interface costs OSPF\nip ospf cost 10  the lowest total cost wins',
    'passive-interface': 'passive-interface: share this interface’s network, but send no hellos out of it, where no router should be\npassive-interface g0/0',
    'default-information originate': 'default-information originate: hand this router’s default route on to the others in OSPF', 'auto-cost reference-bandwidth': 'auto-cost reference-bandwidth: the speed, in megabits, that costs 1. Set it the same on every router',
    'show ip ospf neighbor': 'show ip ospf neighbor: the routers this one has met with OSPF, and how far they’ve got (FULL is done)', 'show ip ospf interface brief': 'show ip ospf interface brief: the interfaces in OSPF, their area, cost and neighbours',
    'clear ip ospf process': 'clear ip ospf process: start OSPF again, which makes a new router ID take effect. Every neighbour drops for a moment',
    'ipv6 unicast-routing': 'ipv6 unicast-routing: let the router pass IPv6 packets on from one network to another', 'ipv6 address': 'ipv6 address: give the interface an IPv6 address and its prefix length\nipv6 address 2001:db8:1::1/64',
    'ipv6 address eui-64': 'ipv6 address ... eui-64: the router makes the second half of the address from its card’s address', 'ipv6 address link-local': 'ipv6 address ... link-local: a link-local address of your choosing\nipv6 address fe80::1 link-local',
    'ipv6 enable': 'ipv6 enable: IPv6 on the interface with a link-local address only', 'ipv6 route': 'ipv6 route: tell the router how to reach an IPv6 network\nipv6 route ::/0 2001:db8:12::1  everything else goes this way',
    'show ipv6 interface brief': 'show ipv6 interface brief: each interface’s state, and its IPv6 addresses, link-local first', 'show ipv6 route': 'show ipv6 route: the IPv6 networks the router knows, and how it reaches each\nC  connected\nL  the router’s own address\nS  static',
    'ping ipv6': 'ping: to an IPv6 address too. The router can tell which kind from the address', 'standby ip': 'standby 1 ip: join HSRP group 1, sharing the gateway address with another router\nstandby 1 ip 192.168.1.1',
    'standby priority': 'standby 1 priority: this router’s priority in the group. Higher wins, and 100 is the default', 'standby preempt': 'standby 1 preempt: take over as the active router whenever this one has the higher priority',
    'show standby brief': 'show standby brief: each HSRP group, its state here, and which routers are active and standby', 'ntp server': 'ntp server: take the time from this server\nntp server 192.0.2.123',
    'show ntp associations': 'show ntp associations: the time servers, and which one the clock follows (*)', 'show clock': 'show clock: the time. A * in front means nothing vouches for it',
    'service timestamps': 'service timestamps log datetime msec: put the date and time on every log message', 'logging buffered': 'logging buffered: keep log messages in memory, for show logging',
    'logging host': 'logging host: send log messages to a syslog server\nlogging host 192.168.2.20', 'logging trap': 'logging trap: send the syslog server only messages this severe or worse\nlogging trap warnings  levels 0 to 4',
    'logging console': 'logging console: show only messages this severe or worse at the console', 'show logging': 'show logging: where log messages go, how many, and the ones kept in memory',
    /* Level 5 */
    'aaa new-model': 'aaa new-model: hand every sign-in to AAA. From then on the remote lines ask for a user name, so add a user first',
    'aaa authentication login': 'aaa authentication login: where sign-ins are checked, in order. The next place is tried only if the one before gives no answer\naaa authentication login default group radius local',
    'aaa authorization exec': 'aaa authorization exec: let the server, or the user’s own settings, decide which mode someone starts in', 'radius server': 'radius server: name a RADIUS server and go into its settings\nradius server OFFICE  the prompt becomes (config-radius-server)#',
    'address ipv4': 'address ipv4: the server’s address and its two ports\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813', 'radius key': 'key: the secret the router and the server share. It must match exactly',
    'test aaa': 'test aaa group radius: ask the server about one name and password, without signing in\ntest aaa group radius sam Pa55word legacy', 'login authentication': 'login authentication: the list of methods this line uses',
    'login block-for': 'login block-for: refuse sign-ins for a while after too many wrong passwords\nlogin block-for 120 attempts 3 within 60  3 misses in a minute, and it’s closed for two',
    'login quiet-mode': 'login quiet-mode access-class: the addresses that still get in while sign-ins are blocked', 'login on-failure': 'login on-failure log: write each failed sign-in in the log', 'login on-success': 'login on-success log: write each sign-in in the log',
    'show login': 'show login: whether sign-ins are being watched, and whether they’re blocked now', 'show login failures': 'show login failures: who tried and failed, from where',
    'enable algorithm-type': 'enable algorithm-type scrypt secret: the enable secret, stored as a type 9 hash, which is slow to guess', 'username algorithm-type': 'username ... algorithm-type scrypt secret: a user whose password is stored as a type 9 hash\nusername admin privilege 15 algorithm-type scrypt secret Blue7Kite',
    'no ip http server': 'no ip http server: turn the device’s web page off', 'no ip http secure-server': 'no ip http secure-server: turn its encrypted web page off', 'ip http server': 'ip http server: turn the device’s web page on', 'ip http secure-server': 'ip http secure-server: turn its encrypted web page on',
    'option dhcp': 'option: anything else a pool should tell its clients, by number\noption 43 hex f104c0a8010a  the wireless controller’s address',
    'copy running-config tftp': 'copy running-config tftp: send a copy of the settings to a TFTP server. It asks for the address and a name', 'copy tftp running-config': 'copy tftp: running-config: fetch settings, and type them in on top of what’s there',
    'copy running-config flash': 'copy running-config flash: keep a copy of the settings on the device\ncopy running-config flash:before.cfg', 'copy flash running-config': 'copy flash: running-config: type a saved copy in on top of what’s there',
    'copy tftp flash': 'copy tftp: flash: fetch a file, such as new software. It asks for the address and the name', 'copy flash tftp': 'copy flash: tftp: send a file to a TFTP server', 'copy startup-config tftp': 'copy startup-config tftp: send a copy of the saved settings to a TFTP server',
    'configure replace': 'configure replace: make the settings exactly what a file says, taking out anything that isn’t in it\nconfigure replace tftp://192.168.2.20/r1-confg', 'show flash:': 'show flash: the files on the device, and how much room is left',
    'delete flash': 'delete flash: remove a file from the device', 'verify /md5': 'verify /md5: work out a file’s MD5, and compare it if you give the right one\nverify /md5 flash:FILE  then the MD5 its maker gives',
    'boot system': 'boot system flash: the software to start from at the next restart. Several lines are tried in order',
    traceroute: 'traceroute: list the routers on the way to an address, hop by hop\n*  no answer from that hop\n!H  that router has no route on\n!A  an access list refused it'
  };
  function help(sol, setup) {
    var r = run(sol, { setup: setup }), out = [];
    r.sim.keys.forEach(function (k) { if (MAN[k]) out.push(MAN[k]); });
    return out;
  }
  /* Words for the editor's suggestions. */
  function words() { return ['enable', 'configure terminal', 'hostname', 'interface', 'ip address', 'no shutdown', 'show running-config', 'show ip interface brief', 'copy running-config startup-config', 'ping', 'vlan', 'name', 'switchport mode access', 'switchport access vlan', 'show vlan brief', 'line console 0', 'line vty 0 4', 'password', 'login', 'enable secret', 'banner motd', 'end', 'exit',
    'switchport mode trunk', 'show interfaces trunk', 'encapsulation dot1Q', 'ip dhcp pool', 'ip helper-address', 'show ip dhcp binding', 'ssh -l', 'show cdp neighbors', 'lldp run',
    'access-list', 'ip access-list extended', 'ip access-group', 'show access-lists', 'ip nat inside', 'ip nat outside', 'show ip nat translations', 'switchport port-security', 'show port-security interface',
    'ip dhcp snooping', 'show spanning-tree', 'spanning-tree portfast', 'channel-group', 'show etherchannel summary',
    'router ospf 1', 'router-id', 'network', 'passive-interface', 'default-information originate', 'show ip ospf neighbor', 'show ip ospf interface brief', 'ip ospf cost', 'ipv6 unicast-routing', 'ipv6 address', 'ipv6 route',
    'show ipv6 interface brief', 'show ipv6 route', 'standby 1 ip', 'standby 1 priority', 'standby 1 preempt', 'show standby brief', 'ntp server', 'show ntp associations', 'show clock', 'service timestamps log datetime msec',
    'logging buffered', 'logging host', 'logging trap', 'show logging', 'traceroute',
    'aaa new-model', 'aaa authentication login default group radius local', 'radius server', 'login block-for', 'show login', 'no ip http server', 'copy running-config tftp:', 'copy tftp: flash:', 'configure replace', 'show flash:', 'verify /md5', 'boot system flash:', 'reload']; }
  return { run: run, check: check, goal: goal, friendly: friendly, help: help, words: words, shape: shape, differ: differ, Sim: Sim, type7: type7 };
})();
if (typeof module !== 'undefined') module.exports = LOOP_RS;
