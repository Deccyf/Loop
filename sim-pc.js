/* A parts-list checker for the PC hardware course. The learner writes a list such as
     cpu: am5-6
     board: am5-matx
   and gets back what a careful builder would check: sockets, memory type, case fit, cooling, power and connectors.
   The parts are generic, but every rule is a real one (AM4 takes DDR4, AM5 takes DDR5, and so on).
   Level 5 added three kinds of line, each inert until a list has one, so that older lists read exactly as before:
     raid: 6                              the hard disks form a pool: usable space, how many may fail, and NAS disks
     guest: files, 2 cores, 8 GB, 100 GB  a virtual machine: checked against the host's threads, memory and SSDs
     copy: usb, weekly, offsite, offline  one copy of the data in a backup plan (with restore: tested), checked for 3-2-1
   and parts for servers: NAS disks, ECC memory, a server board with ECC and remote management, an eight-bay tower and a rack case.
   LOOP_PC.run(code) -> { screen, err, build }      LOOP_PC.check(step, code) -> { ok } or { ok: false, kind, msg } */
var LOOP_PC = (function () {
  'use strict';
  var PARTS = {
    cpu: {
      'am4-6': { name: '6-core, socket AM4', socket: 'AM4', watts: 65, cores: 6, igpu: false, price: 95 },
      'am5-6': { name: '6-core, socket AM5', socket: 'AM5', watts: 65, cores: 6, igpu: true, price: 180 },
      'am5-8': { name: '8-core, socket AM5', socket: 'AM5', watts: 105, cores: 8, igpu: true, price: 300 },
      'am5-12': { name: '12-core, socket AM5', socket: 'AM5', watts: 170, cores: 12, igpu: true, price: 480 },
      'lga1700-6': { name: '6-core, socket LGA1700', socket: 'LGA1700', watts: 65, cores: 6, igpu: true, price: 140 },
      'lga1851-8': { name: '8-core, socket LGA1851', socket: 'LGA1851', watts: 125, cores: 8, igpu: true, price: 310 },
      'am5-16': { name: '16-core, socket AM5, the newest generation', socket: 'AM5', watts: 170, cores: 16, igpu: true, price: 620, newer: true }
    },
    board: {
      'am4-matx': { name: 'AM4 board, Micro-ATX', socket: 'AM4', ram: 'DDR4', size: 'Micro-ATX', slots: 4, m2: 1, sata: 4, price: 70 },
      'am5-matx': { name: 'AM5 board, Micro-ATX', socket: 'AM5', ram: 'DDR5', size: 'Micro-ATX', slots: 4, m2: 2, sata: 4, price: 120 },
      'am5-atx': { name: 'AM5 board, ATX', socket: 'AM5', ram: 'DDR5', size: 'ATX', slots: 4, m2: 3, sata: 6, price: 160 },
      'am5-atx-wifi': { name: 'AM5 board, ATX, with Wi-Fi', socket: 'AM5', ram: 'DDR5', size: 'ATX', slots: 4, m2: 3, sata: 6, wifi: true, price: 185 },
      'am5-matx-wifi': { name: 'AM5 board, Micro-ATX, with Wi-Fi', socket: 'AM5', ram: 'DDR5', size: 'Micro-ATX', slots: 4, m2: 2, sata: 4, wifi: true, price: 145 },
      'am5-itx': { name: 'AM5 board, Mini-ITX, with Wi-Fi', socket: 'AM5', ram: 'DDR5', size: 'Mini-ITX', slots: 2, m2: 2, sata: 2, wifi: true, price: 190 },
      'lga1700-ddr4': { name: 'LGA1700 board for DDR4, ATX', socket: 'LGA1700', ram: 'DDR4', size: 'ATX', slots: 4, m2: 2, sata: 4, price: 100 },
      'lga1700-ddr5': { name: 'LGA1700 board for DDR5, ATX', socket: 'LGA1700', ram: 'DDR5', size: 'ATX', slots: 4, m2: 2, sata: 4, price: 130 },
      'lga1851-atx': { name: 'LGA1851 board, ATX', socket: 'LGA1851', ram: 'DDR5', size: 'ATX', slots: 4, m2: 3, sata: 4, price: 190 },
      'am5-matx-srv': { name: 'AM5 server board, Micro-ATX, with ECC and remote management', socket: 'AM5', ram: 'DDR5', size: 'Micro-ATX', slots: 4, m2: 2, sata: 8, ecc: true, bmc: true, price: 330 }
    },
    ram: {
      'ddr4-16': { name: '16 GB DDR4 (2 x 8 GB)', type: 'DDR4', gb: 16, sticks: 2, price: 35 },
      'ddr4-32': { name: '32 GB DDR4 (2 x 16 GB)', type: 'DDR4', gb: 32, sticks: 2, price: 60 },
      'ddr5-16': { name: '16 GB DDR5 (2 x 8 GB)', type: 'DDR5', gb: 16, sticks: 2, price: 50 },
      'ddr5-32': { name: '32 GB DDR5 (2 x 16 GB)', type: 'DDR5', gb: 32, sticks: 2, price: 90 },
      'ddr5-64': { name: '64 GB DDR5 (2 x 32 GB)', type: 'DDR5', gb: 64, sticks: 2, price: 180 },
      'ddr5-96': { name: '96 GB DDR5 (2 x 48 GB)', type: 'DDR5', gb: 96, sticks: 2, price: 280 },
      'ddr5-32-ecc': { name: '32 GB DDR5 with ECC (2 x 16 GB)', type: 'DDR5', gb: 32, sticks: 2, ecc: true, price: 160 },
      'ddr5-64-ecc': { name: '64 GB DDR5 with ECC (2 x 32 GB)', type: 'DDR5', gb: 64, sticks: 2, ecc: true, price: 300 },
      'ddr5-128-ecc': { name: '128 GB DDR5 with ECC (4 x 32 GB)', type: 'DDR5', gb: 128, sticks: 4, ecc: true, price: 600 }
    },
    gpu: {
      'entry': { name: 'entry graphics card, 8 GB', watts: 120, plug: '8-pin', mm: 240, price: 280, tier: 1, db: 30, idle: 8, vram: 8 },
      'mid': { name: 'mid-range graphics card, 12 GB', watts: 220, plug: '2 x 8-pin', mm: 300, price: 480, tier: 2, db: 34, idle: 12, vram: 12 },
      'high': { name: 'high-end graphics card, 16 GB', watts: 320, plug: '12V-2x6', mm: 340, price: 900, tier: 3, db: 38, idle: 18, vram: 16 },
      'ai-24': { name: 'graphics card with 24 GB, for AI work', watts: 350, plug: '12V-2x6', mm: 320, price: 1500, tier: 3, db: 38, idle: 20, vram: 24 }
    },
    storage: {
      'nvme-500': { name: '500 GB NVMe SSD', kind: 'M.2', gb: 500, price: 40 },
      'nvme-1000': { name: '1 TB NVMe SSD', kind: 'M.2', gb: 1000, price: 65 },
      'nvme-2000': { name: '2 TB NVMe SSD', kind: 'M.2', gb: 2000, price: 120 },
      'nvme-4000': { name: '4 TB NVMe SSD', kind: 'M.2', gb: 4000, price: 230 },
      'sata-1000': { name: '1 TB SATA SSD', kind: 'SATA', gb: 1000, price: 60 },
      'hdd-4000': { name: '4 TB hard disk', kind: 'SATA', gb: 4000, disk: true, price: 85 },
      'hdd-8000': { name: '8 TB hard disk', kind: 'SATA', gb: 8000, disk: true, price: 150 },
      'nas-4000': { name: '4 TB NAS hard disk, made for pools', kind: 'SATA', gb: 4000, disk: true, nas: true, price: 95 },
      'nas-8000': { name: '8 TB NAS hard disk, made for pools', kind: 'SATA', gb: 8000, disk: true, nas: true, price: 175 },
      'nas-12000': { name: '12 TB NAS hard disk, made for pools', kind: 'SATA', gb: 12000, disk: true, nas: true, price: 245 }
    },
    psu: {
      '450': { name: '450 W power supply', watts: 450, plugs: ['8-pin'], price: 45 },
      '550': { name: '550 W power supply', watts: 550, plugs: ['8-pin'], price: 60 },
      '650': { name: '650 W power supply', watts: 650, plugs: ['8-pin', '2 x 8-pin'], price: 80 },
      '750': { name: '750 W power supply', watts: 750, plugs: ['8-pin', '2 x 8-pin'], price: 100 },
      '850': { name: '850 W power supply (ATX 3.1)', watts: 850, plugs: ['8-pin', '2 x 8-pin', '12V-2x6'], price: 130 },
      'sfx-600': { name: '600 W SFX power supply, the small size', watts: 600, plugs: ['8-pin', '2 x 8-pin'], form: 'SFX', price: 110 }
    },
    'case': {
      'itx': { name: 'small Mini-ITX case', fits: ['Mini-ITX'], gpu: 320, cooler: 70, rad: false, bays: 2, price: 90 },
      'matx': { name: 'Micro-ATX case', fits: ['Micro-ATX', 'Mini-ITX'], gpu: 330, cooler: 160, rad: true, bays: 2, price: 60 },
      'atx': { name: 'ATX mid-tower case', fits: ['ATX', 'Micro-ATX', 'Mini-ITX'], gpu: 380, cooler: 170, rad: true, bays: 4, price: 80 },
      'tiny': { name: 'tiny 10-litre case, SFX supply only', fits: ['Mini-ITX'], gpu: 305, cooler: 67, rad: false, bays: 0, psu: 'SFX', price: 120 },
      'silent': { name: 'sound-damped ATX case', fits: ['ATX', 'Micro-ATX', 'Mini-ITX'], gpu: 340, cooler: 168, rad: true, bays: 4, damp: 3, price: 115 },
      'server': { name: 'home-server case with six drive bays', fits: ['Micro-ATX', 'Mini-ITX'], gpu: 250, cooler: 160, rad: false, bays: 6, price: 110 },
      'tower-8': { name: 'large tower case with eight drive bays', fits: ['ATX', 'Micro-ATX', 'Mini-ITX'], gpu: 400, cooler: 185, rad: true, bays: 8, price: 160 },
      'rack-2u': { name: '2U rack case with eight drive bays and small, fast fans', fits: ['ATX', 'Micro-ATX', 'Mini-ITX'], gpu: 170, cooler: 70, rad: false, bays: 8, fans: 46, price: 240 }
    },
    cooler: {
      'stock': { name: 'the cooler in the CPU box', upTo: 65, mm: 60, db: 38, price: 0 },
      'lowprofile': { name: 'low-profile air cooler', upTo: 95, mm: 65, db: 35, price: 40 },
      'tower': { name: 'tower air cooler', upTo: 180, mm: 158, db: 31, price: 35 },
      'aio-240': { name: '240 mm liquid cooler', upTo: 250, mm: 55, rad: true, db: 33, price: 90 },
      'quiet': { name: 'large quiet tower cooler', upTo: 220, mm: 165, db: 24, price: 75 }
    },
    ups: {
      'ups-600': { name: '600 VA UPS, 360 W', watts: 360, price: 70 },
      'ups-1000': { name: '1000 VA UPS, 600 W', watts: 600, price: 125 },
      'ups-1500': { name: '1500 VA UPS, 900 W', watts: 900, price: 190 }
    }
  };
  /* Firmware settings, written the same way as parts (expo: on). They change nothing until a list has one, so older lists read as before. */
  var SETTING = { expo: 'expo', xmp: 'expo', docp: 'expo', tpm: 'tpm', ftpm: 'tpm', ptt: 'tpm', secureboot: 'secureboot', virtualisation: 'virt', virtualization: 'virt', svm: 'virt', vtx: 'virt', firmware: 'firmware', bios: 'firmware', uefi: 'firmware' };
  var SET_DEFAULT = { expo: false, tpm: true, secureboot: false, virt: false, firmware: false };
  var RATED = { DDR4: [2133, 3200], DDR5: [4800, 6000] };      // what a kit runs at with no profile, and what it's sold as
  var SLOTS = ['cpu', 'board', 'ram', 'gpu', 'storage', 'psu', 'case', 'cooler', 'ups'];
  var LABEL = { cpu: 'CPU', board: 'Board', ram: 'Memory', gpu: 'Graphics', storage: 'Storage', psu: 'Power', 'case': 'Case', cooler: 'Cooler', ups: 'UPS' };
  var ALIAS = { motherboard: 'board', mobo: 'board', memory: 'ram', graphics: 'gpu', drive: 'storage', ssd: 'storage', power: 'psu', supply: 'psu', cooling: 'cooler' };
  var padR = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var money = function (n) { return '£' + n; };
  function catalogue(slot) {
    if (slot === 'raid') return 'RAID levels\n  0   striped: all the space, and no disk can fail\n  1   mirrored: one disk’s space, and all but one can fail\n  5   3 disks or more: one disk’s space holds parity, and 1 can fail\n  6   4 disks or more: two disks’ space holds parity, and 2 can fail\n  10  an even number, 4 or more: half the space, and 1 can fail for sure';
    return LABEL[slot] + ' options\n' + Object.keys(PARTS[slot]).map(function (k) { var p = PARTS[slot][k]; return '  ' + padR(k, 13) + p.name + (p.price ? ', ' + money(p.price) : ''); }).join('\n'); }

  /* ── Level 5: pools, guests and backup plans ── */
  var tb = function (gb) { var t = gb / 1000; return (t % 1 ? t.toFixed(1) : t) + ' TB'; };
  var POOL = { '0': { min: 2, keep: function (n) { return n; }, fail: function () { return 0; } }, '1': { min: 2, keep: function () { return 1; }, fail: function (n) { return n - 1; } },
    '5': { min: 3, keep: function (n) { return n - 1; }, fail: function () { return 1; } }, '6': { min: 4, keep: function (n) { return n - 2; }, fail: function () { return 2; } },
    '10': { min: 4, keep: function (n) { return n / 2; }, fail: function () { return 1; } } };
  var WHERE = { pc: ['this computer', 'computer'], computer: ['this computer', 'computer'], laptop: ['this computer', 'computer'],
    mirror: ['the server', 'server'], raid: ['the server', 'server'], server: ['the server', 'server'], nas: ['the server', 'server'],
    usb: ['a USB disk', 'USB disk'], 'usb disk': ['a USB disk', 'USB disk'], disk: ['a USB disk', 'USB disk'], cloud: ['the cloud', 'cloud'] };
  var OFTEN = { live: 0, hourly: 1, daily: 2, nightly: 2, weekly: 3, monthly: 4 }, OFTEN_SAY = ['live', 'hourly', 'daily', 'weekly', 'monthly'];
  var AGE = ['', 'n hour', ' day', ' week', ' month'];
  var LEVEL5 = {
    raid: function (b, v) { v = v.replace(/^raid\s*-?\s*/, ''); if (v === 'none') { b.raid = null; return ''; } if (!POOL[v]) return 'the RAID levels are 0, 1, 5, 6 and 10, such as raid: 6'; b.raid = v; return ''; },
    guest: function (b, v) {
      var g = { name: '', cores: 0, mem: 0, disk: 0 }, sizes = [], bad = false;
      v.split(',').forEach(function (t) {
        var m; t = t.trim(); if (!t) return;
        if ((m = /^(\d+)\s*(cores?|vcpus?|cpus?|threads?)$/.exec(t))) g.cores = +m[1];
        else if ((m = /^(\d+(?:\.\d+)?)\s*(gb|tb)$/.exec(t))) sizes.push(+m[1] * (m[2] === 'tb' ? 1000 : 1));
        else if (/^[a-z][\w-]*$/.test(t) && !g.name) g.name = t;
        else bad = true;
      });
      if (bad || !g.cores || sizes.length !== 2) return 'a guest is its cores, its memory and its disk, such as guest: files, 2 cores, 8 GB, 100 GB';
      g.mem = sizes[0]; g.disk = sizes[1]; g.name = g.name || 'guest ' + (b.guests.length + 1); b.guests.push(g); return '';
    },
    copy: function (b, v) {
      var t = v.split(',').map(function (x) { return x.trim(); }), w = WHERE[t[0]], c, i;
      if (!w) return 'a copy is on pc, server, usb or cloud, such as copy: usb, weekly';
      if (t[1] === undefined || OFTEN[t[1]] === undefined) return 'say how often the copy is brought up to date: live, hourly, daily, weekly or monthly, such as copy: ' + t[0] + ', weekly';
      c = { say: w[0], kind: w[1], often: OFTEN[t[1]], offsite: w[1] === 'cloud', versions: false, offline: false };
      for (i = 2; i < t.length; i++) {
        if (t[i] === 'offsite' || t[i] === 'off-site') c.offsite = true;
        else if (t[i] === 'versions') c.versions = true;
        else if (t[i] === 'offline') { if (c.kind !== 'USB disk') return 'only a USB disk can be unplugged between backups, so offline goes with usb'; c.offline = true; }
        else return 'after how often, a copy can be offsite, offline or versions, such as copy: usb, weekly, offsite';
      }
      c.same = b.copies.filter(function (x) { return x.kind === c.kind && x.often === 0 && c.often === 0; }).length ? b.copies.length + 1 : 0;
      b.copies.push(c); return '';
    },
    restore: function (b, v) { if (/^(tested|done|tried|yes)$/.test(v)) { b.restored = true; return ''; } if (/^(never|no|not yet)$/.test(v)) { b.restored = false; return ''; } return 'write restore: tested once a restore has been tried'; }
  };
  LEVEL5.pool = LEVEL5.raid; LEVEL5.backup = LEVEL5.copy;
  /* The 3-2-1 rule and the rest, for a plan written as copy: lines. The first copy is the one people work from. */
  function planOf(b) {
    var all = b.copies, c = all.filter(function (x) { return !x.same; }), kinds = [];
    c.forEach(function (x) { if (kinds.indexOf(x.kind) < 0) kinds.push(x.kind); });
    return { copies: c.length, kinds: kinds, offsite: c.filter(function (x) { return x.offsite; }).length, versions: c.some(function (x) { return x.versions; }),
      offline: c.some(function (x) { return x.offline; }), restored: b.restored, newest: c.slice(1).reduce(function (n, x) { return Math.min(n, x.often); }, 9), same: all.length - c.length };
  }
  function planReport(b) {
    var p = planOf(b), out = ['Backup plan'];
    b.copies.forEach(function (x, i) { out.push('  ' + (i + 1) + '. ' + x.say + ', ' + OFTEN_SAY[x.often] + (i === 0 ? ': the one you work from' : '') + (x.offsite && x.kind !== 'cloud' ? ', kept off-site' : '') + (x.offline ? ', unplugged between backups' : '') + (x.versions ? ', keeps old versions' : '') + (x.same ? '. The same copy as the one above: kept live in the same place, like a mirror' : '')); });
    out.push((p.copies >= 3 ? '✔ ' : '✘ ') + p.copies + (p.copies === 1 ? ' copy' : ' copies') + ', counting the one you work from' + (p.copies >= 3 ? '' : '. 3-2-1 asks for 3'));
    out.push((p.kinds.length >= 2 ? '✔ ' : '✘ ') + 'On ' + p.kinds.length + (p.kinds.length === 1 ? ' kind' : ' kinds') + ' of storage: ' + p.kinds.join(', ') + (p.kinds.length >= 2 ? '' : '. 3-2-1 asks for 2'));
    out.push(p.offsite ? '✔ ' + p.offsite + (p.offsite === 1 ? ' copy' : ' copies') + ' off-site' : '✘ No copy is off-site. A fire or a burglary would take every one');
    out.push(p.versions ? '✔ Old versions are kept, so a deleted or scrambled file can come back' : '✘ No copy keeps old versions, so a mistake is copied over the good file');
    out.push(p.restored ? '✔ A restore has been tried, and it worked' : '✘ Nobody has tried a restore yet. Get a file back, then add restore: tested');
    return out.join('\n');
  }
  function planBad(b, want) {
    var p = planOf(b), lim;
    if (!p.copies) return 'Write the plan as `copy:` lines, one for each copy, starting with the one you work from, such as `copy: pc, live`.';
    if (want.copies && p.copies < want.copies) return 'That’s ' + p.copies + (p.copies === 1 ? ' copy' : ' copies') + ', counting the one you work from, and the plan needs ' + want.copies + '.';
    if (want.kinds && p.kinds.length < want.kinds) return 'Every copy is on ' + (p.kinds.length === 1 ? 'one kind' : p.kinds.length + ' kinds') + ' of storage. Put one on a different kind, such as a USB disk or the cloud.';
    if (want.offsite && p.offsite < want.offsite) return 'Every copy is in the same building. Keep one somewhere else: the cloud, or a disk marked offsite.';
    if (want.versions && !p.versions) return 'No copy keeps old versions, so a deleted or scrambled file would be copied over the good one. Add versions to a copy, such as the cloud.';
    if (want.offline && !p.offline) return 'Every copy is connected all the time, where ransomware can reach it. Unplug the USB disk between backups, and mark it offline.';
    if (want.restore && !p.restored) return 'Nobody has tried a restore yet. Do one, then add `restore: tested`.';
    if (want.often !== undefined && p.newest > (lim = OFTEN[want.often])) return p.copies < 2 ? 'There’s no backup yet: add a copy besides the one you work from.' : 'The newest backup can be up to a' + AGE[p.newest] + ' old, and the plan allows a' + AGE[lim] + '. Make one copy ' + OFTEN_SAY[lim] + ' or more often.';
    return '';
  }

  /* Reads a parts list. Returns { parts: { cpu: [..], ... }, asks: [...], err } */
  function read(code) {
    var b = { parts: {}, asks: [], err: null, lines: 0, set: {}, setAny: false, raid: null, guests: [], copies: [], restored: false };
    String(code || '').split('\n').forEach(function (raw, i) {
      var line = raw.replace(/#.*$/, '').trim(), m, slot, id;
      if (!line || b.err) return;
      b.lines++;
      m = /^([A-Za-z][A-Za-z -]*?)\s*[:=]\s*(.*)$/.exec(line);
      if (!m) { b.err = 'Line ' + (i + 1) + ': a line should look like cpu: am5-6'; return; }
      slot = m[1].toLowerCase().replace(/[ -]/g, ''); slot = ALIAS[slot] || slot; id = m[2].trim().toLowerCase().replace(/\s+/g, '-');
      if (LEVEL5[slot]) {                                                // raid:, guest:, copy: and restore: (an empty one is a blank to fill in)
        if (!m[2].trim()) return;
        if (m[2].trim() === '?') { if (slot === 'raid' || slot === 'pool') b.asks.push('raid'); return; }
        var said = LEVEL5[slot](b, m[2].trim().toLowerCase()); if (said) b.err = 'Line ' + (i + 1) + ': ' + said; return;
      }
      if (SETTING[slot]) {                                                // a firmware setting: on or off, or for the firmware itself, updated
        var key = SETTING[slot], v = id.replace(/-/g, ' ');
        if (key === 'firmware') { if (/^(updated?|latest|new(est)?)$/.test(v)) b.set.firmware = true; else if (/^(old|original|as shipped|shipped)$/.test(v)) b.set.firmware = false; else { b.err = 'Line ' + (i + 1) + ': the firmware is either old or updated, such as firmware: updated'; return; } }
        else if (/^(on|enabled?|yes|true)$/.test(v)) b.set[key] = true; else if (/^(off|disabled?|no|false)$/.test(v)) b.set[key] = false;
        else { b.err = 'Line ' + (i + 1) + ': a setting is on or off, such as ' + m[1].trim().toLowerCase() + ': on'; return; }
        b.setAny = true; return;
      }
      if (slot === 'psu' && !PARTS.psu[id] && /\d/.test(id)) id = id.replace(/\D/g, '');      // 650w and 650 W are the 650 supply
      if (!PARTS[slot]) { b.err = 'Line ' + (i + 1) + ': there’s no part type called ' + m[1].trim() + '. The types are ' + SLOTS.join(', ') + '.'; return; }
      if (id === '?' || id === '') { b.asks.push(slot); return; }
      if (id === 'none') return;
      if (!PARTS[slot][id]) { b.err = 'Line ' + (i + 1) + ': the shop has no ' + LABEL[slot].toLowerCase() + ' called ' + m[2].trim() + '. Options: ' + Object.keys(PARTS[slot]).join(', ') + '.'; return; }
      (b.parts[slot] = b.parts[slot] || []).push(id);
    });
    return b;
  }
  /* Every check a careful builder makes. Returns { checks: [{ ok, text }], total, draw, need } */
  function inspect(b) {
    var P = function (slot, i) { var ids = b.parts[slot]; return ids && ids[i || 0] ? PARTS[slot][ids[i || 0]] : null; }, checks = [], add = function (ok, good, bad) { checks.push({ ok: !!ok, text: ok ? good : bad }); };
    var cpu = P('cpu'), board = P('board'), gpu = P('gpu'), psu = P('psu'), ups = P('ups'), st = {}, k, box = P('case'), cooler = P('cooler'), rams = (b.parts.ram || []).map(function (id) { return PARTS.ram[id]; }), drives = (b.parts.storage || []).map(function (id) { return PARTS.storage[id]; });
    var total = 0, draw, need, missing = [], sticks, m2, sata, disks, noise = 0, idle = 0, pool = null, guests = null, eccOnly = rams.length > 0 && rams.every(function (r) { return r.ecc; });
    SLOTS.forEach(function (s) { (b.parts[s] || []).forEach(function (id) { total += PARTS[s][id].price; }); });
    ['cpu', 'board', 'ram', 'storage', 'psu', 'case'].forEach(function (s) { if (!b.parts[s]) missing.push(LABEL[s].toLowerCase()); });
    for (k in SET_DEFAULT) st[k] = b.set[k] === undefined ? SET_DEFAULT[k] : b.set[k];
    ['cpu', 'board', 'gpu', 'psu', 'case', 'cooler', 'ups'].forEach(function (s) { if ((b.parts[s] || []).length > 1) add(false, '', 'There are two lines for ' + LABEL[s].toLowerCase() + '. A build has one.'); });
    add(!missing.length, 'Every essential part is here', 'Missing: ' + missing.join(', '));
    if (cpu && board && cpu.newer && cpu.socket === board.socket) add(st.firmware, 'The board’s firmware has been updated for this CPU', 'This CPU is newer than the firmware the board left the factory with, so it won’t start. Update the board’s firmware first: firmware: updated');
    if (cpu && board) add(cpu.socket === board.socket, 'The CPU fits the board’s socket (' + cpu.socket + ')', 'The CPU is ' + cpu.socket + ', and the board’s socket is ' + board.socket + '. They have to match.');
    if (rams.length && board) add(rams.every(function (r) { return r.type === board.ram; }), 'The memory is the type the board takes (' + board.ram + ')', 'The board takes ' + board.ram + ', and the memory is ' + (rams.filter(function (r) { return r.type !== board.ram; })[0] || {}).type + '. The two types don’t fit each other’s slots.');
    if (rams.length && board) { sticks = rams.reduce(function (n, r) { return n + r.sticks; }, 0); add(sticks <= board.slots, 'The board has enough memory slots (' + sticks + ' of ' + board.slots + ' used)', 'That’s ' + sticks + ' memory sticks, and the board has ' + board.slots + ' slots.'); }
    if (rams.length && board && rams.some(function (r) { return r.ecc; })) add(board.ecc, 'The board uses the ECC memory, so single-bit errors are corrected as they happen', 'The memory has ECC, and this board doesn’t list support for it. It would work, but correct nothing. Write board: ? for one that does.');
    if (drives.length && board) { m2 = drives.filter(function (d) { return d.kind === 'M.2'; }).length; add(m2 <= board.m2, 'The board has a slot for each drive', 'That’s ' + m2 + ' M.2 drives, and the board has ' + board.m2 + ' M.2 ' + (board.m2 === 1 ? 'slot' : 'slots') + '.'); }
    if (board && box) add(box.fits.indexOf(board.size) >= 0, 'The board fits the case (' + board.size + ')', (board.size === 'ATX' ? 'An ' : 'A ') + board.size + ' board is too big for a ' + box.name + '. It takes ' + box.fits.join(' or ') + '.');
    if (cpu) add(gpu || cpu.igpu, gpu ? 'There’s a graphics card to plug a monitor into' : 'The CPU has built-in graphics, so a monitor can plug into the board', 'Nothing can drive a monitor: this CPU has no built-in graphics, and there’s no graphics card.');
    if (gpu && box) add(gpu.mm <= box.gpu, 'The graphics card fits the case (' + gpu.mm + ' mm of ' + box.gpu + ' mm)', 'The graphics card is ' + gpu.mm + ' mm long, and the case has room for ' + box.gpu + ' mm.');
    if (cpu) {
      if (!cooler) add(cpu.watts <= 65, 'The cooler in the CPU box is enough for ' + cpu.watts + ' W', 'A ' + cpu.watts + ' W CPU needs a proper cooler, and none is listed.');
      else {
        add(cooler.upTo >= cpu.watts, 'The cooler can handle the CPU (' + cpu.watts + ' W)', 'The cooler is rated for ' + cooler.upTo + ' W, and the CPU gives off ' + cpu.watts + ' W.');
        if (box) add(cooler.rad ? box.rad : cooler.mm <= box.cooler, 'The cooler fits the case', cooler.rad ? 'A ' + box.name + ' has nowhere to mount a radiator.' : 'The cooler is ' + cooler.mm + ' mm tall, and the case has room for ' + box.cooler + ' mm.');
      }
    }
    if (drives.length && board) { sata = drives.filter(function (d) { return d.kind === 'SATA'; }).length; if (sata > 2) add(sata <= board.sata, 'The board has a SATA port for each SATA drive (' + sata + ' of ' + board.sata + ' used)', 'That’s ' + sata + ' SATA drives, and the board has ' + board.sata + ' SATA ports.'); }
    if (drives.length && box) { disks = drives.filter(function (d) { return d.disk; }).length; if (disks) add(disks <= box.bays, 'The case has a bay for each hard disk (' + disks + ' of ' + box.bays + ' used)', disks === 1 ? 'A ' + box.name + ' has no bay for a hard disk.' : 'That’s ' + disks + ' hard disks, and a ' + box.name + ' has ' + (box.bays === 1 ? '1 bay' : box.bays + ' bays') + ' for them.'); }
    if (b.raid) {                                                       // the hard disks as one pool
      var hd = drives.filter(function (d) { return d.disk; }), L5 = POOL[b.raid], n5 = hd.length, small = n5 ? Math.min.apply(null, hd.map(function (d) { return d.gb; })) : 0, enough = n5 >= L5.min && (b.raid !== '10' || n5 % 2 === 0);
      pool = { level: b.raid, n: n5, small: small, usable: enough ? L5.keep(n5) * small : 0, survive: enough ? L5.fail(n5) : 0, mixed: hd.some(function (d) { return d.gb !== small; }), ok: enough };
      add(enough, 'The pool is RAID ' + b.raid + ' across ' + n5 + ' disks: ' + tb(pool.usable) + ' usable', b.raid === '10' && n5 >= 4 ? 'RAID 10 pairs its disks, so it needs an even number of them, and there are ' + n5 + '.' : 'RAID ' + b.raid + ' needs ' + L5.min + ' hard disks or more, and there ' + (n5 === 1 ? 'is 1' : 'are ' + n5) + '.');
      if (n5 >= 2) add(hd.every(function (d) { return d.nas; }), 'The disks are NAS disks, made to run all day in a pool', 'Desktop hard disks aren’t made for RAID: in a pool, one can drop out while it retries a bad spot, and a rebuild can fail. Use NAS disks, such as nas-8000.');
    }
    if (psu && box && box.psu) add(psu.form === box.psu, 'The power supply is the small ' + box.psu + ' size this case takes', 'A ' + box.name.replace(/,.*$/, '') + ' only has room for an ' + box.psu + ' power supply, and this one is full size.');
    draw = (cpu ? cpu.watts : 0) + (gpu ? gpu.watts : 0) + 75; need = Math.ceil(draw * 1.3 / 50) * 50;
    // how loud it is flat out: the loudest part is what you hear, and a damped case takes a little off
    noise = Math.max(cooler ? cooler.db : cpu ? 38 : 0, gpu ? gpu.db : 0, box && box.fans ? box.fans : 0) - (box && box.damp ? box.damp : 0);
    // what it draws when it's on and doing nothing: this is what an always-on machine costs to run
    idle = (cpu ? Math.round(12 + cpu.watts / 8) : 0) + (gpu ? gpu.idle : 0) + 10 + drives.filter(function (d) { return d.disk; }).length * 5 + (board && board.bmc ? 5 : 0);
    if (psu && cpu) add(psu.watts >= need, 'The power supply is big enough (' + psu.watts + ' W for about ' + draw + ' W)', 'The parts draw about ' + draw + ' W. With headroom that needs ' + need + ' W or more, and the supply gives ' + psu.watts + ' W.');
    if (ups && cpu) add(ups.watts >= draw, 'The UPS can carry the PC flat out (about ' + draw + ' W of its ' + ups.watts + ' W)', 'The PC draws about ' + draw + ' W flat out, and the UPS gives ' + ups.watts + ' W. It would cut out just when it’s needed.');
    if (psu && gpu) add(psu.plugs.indexOf(gpu.plug) >= 0, 'The power supply has the graphics card’s plug (' + gpu.plug + ')', 'The graphics card needs a ' + gpu.plug + ' plug, and this power supply doesn’t have one.');
    if (b.guests.length && cpu) {                                       // virtual machines, against what the host has
      var threads = cpu.cores * 2, big = b.guests[0], gmem = 0, gdisk = 0, gcores = 0;
      var ramGb = rams.reduce(function (n, r) { return n + r.gb; }, 0), ssd = drives.filter(function (d) { return !d.disk; }).reduce(function (n, d) { return n + d.gb; }, 0);
      b.guests.forEach(function (g) { gmem += g.mem; gdisk += g.disk; gcores += g.cores; if (g.cores > big.cores) big = g; });
      add(big.cores <= threads, 'No guest has more cores than the host’s ' + threads + ' threads', big.name + ' asks for ' + big.cores + ' cores, and the host has ' + threads + ' threads. A guest can’t have more than the host.');
      if (rams.length) add(gmem + 4 <= ramGb, 'Memory: ' + gmem + ' GB for the guests and about 4 GB for the host, of ' + ramGb + ' GB', 'The guests want ' + gmem + ' GB, and the host needs about 4 GB of its own. That’s more than the ' + ramGb + ' GB fitted, and memory can’t be promised twice.');
      add(gdisk <= ssd - 100, 'The guests’ disks fit on the SSDs: ' + gdisk + ' GB, with 100 GB left for the host', 'The guests’ disks come to ' + gdisk + ' GB, and the SSDs have room for ' + Math.max(0, ssd - 100) + ' GB once the host has its 100 GB. Guests run from SSDs.');
      add(st.virt, 'Virtualisation is on, so the guests can run', 'Guests need virtualisation switched on in the firmware: virtualisation: on');
      guests = { cores: gcores, threads: threads, mem: gmem, ram: ramGb };
    }
    return { checks: checks, total: total, draw: draw, need: need, noise: noise, idle: idle, set: st, pool: pool, guests: guests, bmc: !!(board && board.bmc), mem: board && rams.length ? RATED[board.ram][st.expo && !eccOnly ? 1 : 0] : 0, rated: board && rams.length ? RATED[board.ram][eccOnly ? 0 : 1] : 0, eccOnly: eccOnly, profile: board && board.socket === 'AM5' ? 'EXPO' : 'XMP', pass: checks.every(function (c) { return c.ok; }) };
  }
  function report(b, r) {
    var out = [];
    SLOTS.forEach(function (s) { (b.parts[s] || []).forEach(function (id) { out.push(padR(LABEL[s], 9) + PARTS[s][id].name); }); });
    if (out.length) out.push('');
    r.checks.forEach(function (c) { out.push((c.ok ? '✔ ' : '✘ ') + c.text); });
    if (b.parts.cpu) { out.push(''); out.push('Flat out: about ' + r.draw + ' W, and about ' + r.noise + ' dB. Idle: about ' + r.idle + ' W.'); }
    if (r.pool) {
      var pl = r.pool;
      out.push(''); out.push('Storage pool: RAID ' + pl.level + ' across ' + pl.n + (pl.n === 1 ? ' disk' : ' disks') + (pl.n ? ' of ' + tb(pl.small) : ''));
      if (pl.ok) {
        out.push('  Usable: ' + tb(pl.usable) + ({ '0': '. Nothing is kept twice', '1': '. Every disk holds the same copy', '5': '. One disk’s worth holds the parity that rebuilds a lost disk', '6': '. Two disks’ worth hold the parity that rebuilds lost disks', '10': '. Each disk is mirrored by its partner' })[pl.level]);
        out.push('  Disks that can fail at once: ' + (pl.survive === 0 ? 'none. One failure loses everything' : pl.level === '10' ? 'any 1, and up to ' + pl.n / 2 + ' if each is from a different pair' : 'any ' + pl.survive));
        if (pl.mixed) out.push('  The disks aren’t all the same size, so each counts as the smallest, ' + tb(pl.small));
      }
    }
    if (r.guests) {
      out.push(''); out.push('Guests');
      b.guests.forEach(function (g) { out.push('  ' + g.name + ': ' + g.cores + (g.cores === 1 ? ' core, ' : ' cores, ') + g.mem + ' GB memory, ' + g.disk + ' GB disk'); });
      out.push('  Handed out: ' + r.guests.cores + ' cores on ' + r.guests.threads + ' threads, and ' + r.guests.mem + ' GB of ' + r.guests.ram + ' GB memory');
      if (r.guests.cores > r.guests.threads) out.push('  More cores are handed out than there are threads. That’s normal: guests rarely all work at once');
    }
    if (r.bmc) { out.push(''); out.push('Remote management: yes. It can be switched on, watched and fixed from another computer, even when it won’t start.'); }
    if (b.setAny) {                                                      // the firmware settings, once the list has any
      out.push(''); out.push('Firmware settings');
      if (r.mem && r.eccOnly) out.push('  Memory: runs at its rated ' + r.rated + ' MT/s. ECC memory has no profile to turn on');
      else if (r.mem) out.push('  Memory: ' + (r.set.expo ? 'runs at its rated ' + r.rated + ' MT/s (' + r.profile + ' on)' : 'runs at ' + r.mem + ' MT/s, not its rated ' + r.rated + '. Turn on ' + r.profile + ': expo: on'));
      out.push('  Windows 11: ' + (!r.set.tpm ? 'won’t install until the TPM is on (tpm: on)' : r.set.secureboot ? 'ready (TPM 2.0 and Secure Boot on)' : 'installs, but Secure Boot should be on (secureboot: on)'));
      out.push('  Virtual machines: ' + (r.set.virt ? 'ready (virtualisation on)' : 'off. Turn on virtualisation (virtualisation: on)'));
    }
    if (b.copies.length) { out.push(''); out.push(planReport(b)); }
    out.push(''); out.push('Total ' + money(r.total) + '. ' + (r.pass ? 'This build works.' : 'This build has ' + (function (n) { return n === 1 ? 'one thing' : n + ' things'; })(r.checks.filter(function (c) { return !c.ok; }).length) + ' to fix.'));
    return out.join('\n');
  }
  function run(code) {
    var b = read(code), r, parts = [];
    if (b.err) return { screen: '', err: b.err, build: b };
    b.asks.forEach(function (s) { parts.push(catalogue(s)); });
    if (!Object.keys(b.parts).length && b.copies.length) { parts.push(planReport(b)); return { screen: parts.join('\n\n'), err: null, build: b }; }   // a backup plan on its own
    if (!Object.keys(b.parts).length) return { screen: parts.join('\n\n') || 'Add a part on each line, such as cpu: am5-6. To see what the shop has, write cpu: ?', err: null, build: b };
    r = inspect(b); parts.push(report(b, r));
    return { screen: parts.join('\n\n'), err: null, build: b, result: r };
  }
  /* step.rules: { max: budget, keep: ['cpu: am4-6'], min: { cores, ram, storage }, gpu: 1|2|3 (at least this tier) or 'none', socket: 'AM5', size: 'Mini-ITX',
       quiet: most dB flat out, idle: most watts when idle, wifi: true, tiny: true (the 10-litre case), mirror: GB (two equal hard disks of that size or more), disks: how many hard disks, ssd: true,
       vram: GB on the graphics card, ups: true, expo: true (memory at its rated speed), win11: true (TPM and Secure Boot on), vm: true (virtualisation on),
       pool: { level: '6' or ['5', '6'], usable: GB, survive: disks }, ecc: true (ECC memory the board uses), bmc: true (remote management), guests: how many,
       plan: { copies, kinds, offsite, versions: true, offline: true, restore: true, often: 'daily' } (a plan may stand alone, with no parts) } */
  function check(s, code) {
    var b = read(code), r, rules = s.rules || {}, P = function (slot) { var ids = b.parts[slot]; return ids ? PARTS[slot][ids[0]] : null; }, bad = function (msg) { return { ok: false, kind: 'dom', msg: msg }; }, i, k, gb;
    if (b.err) return { ok: false, kind: 'err', res: { err: b.err } };
    if (!Object.keys(b.parts).length && rules.plan) {                   // a backup plan on its own
      if ((k = planBad(b, rules.plan))) return bad(k);
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'must', msg: s.must[i][1] };
      return { ok: true };
    }
    if (!Object.keys(b.parts).length) return bad('List some parts first, one on each line.');
    r = inspect(b);
    if (!r.pass) return bad('The build doesn’t pass every check yet: ' + r.checks.filter(function (c) { return !c.ok; })[0].text);
    for (i = 0; i < (rules.keep || []).length; i++) { k = rules.keep[i].split(':'); if ((b.parts[k[0].trim()] || []).indexOf(k[1].trim()) < 0) return bad('Keep `' + rules.keep[i] + '` in the list. That part isn’t being replaced.'); }
    if (rules.socket && P('cpu') && P('cpu').socket !== rules.socket) return bad('This build should use the ' + rules.socket + ' socket.');
    if (rules.size && P('board') && P('board').size !== rules.size) return bad('This build should use a ' + rules.size + ' board.');
    if (rules.min) {
      if (rules.min.cores && P('cpu').cores < rules.min.cores) return bad('The CPU should have at least ' + rules.min.cores + ' cores.');
      gb = (b.parts.ram || []).reduce(function (n, id) { return n + PARTS.ram[id].gb; }, 0); if (rules.min.ram && gb < rules.min.ram) return bad('It should have at least ' + rules.min.ram + ' GB of memory, and it has ' + gb + ' GB.');
      gb = (b.parts.storage || []).reduce(function (n, id) { return n + PARTS.storage[id].gb; }, 0); if (rules.min.storage && gb < rules.min.storage) return bad('It should have at least ' + (rules.min.storage >= 1000 ? rules.min.storage / 1000 + ' TB' : rules.min.storage + ' GB') + ' of storage.');
    }
    if (rules.gpu === 'none' && P('gpu')) return bad('This build shouldn’t have a graphics card. The CPU’s built-in graphics will do.');
    if (typeof rules.gpu === 'number' && (!P('gpu') || P('gpu').tier < rules.gpu)) return bad('It needs ' + (rules.gpu === 1 ? 'a graphics card' : rules.gpu === 2 ? 'a mid-range graphics card or better' : 'a high-end graphics card') + '.');
    if (rules.vram && (!P('gpu') || P('gpu').vram < rules.vram)) return bad('It needs a graphics card with ' + rules.vram + ' GB or more of its own memory' + (P('gpu') ? ', and this one has ' + P('gpu').vram + ' GB' : '') + '. Write `gpu: ?` to see each card’s.');
    if (rules.ups && !P('ups')) return bad('Add a UPS that can carry it through a power cut. Write `ups: ?` to see them.');
    if (rules.expo && !r.set.expo) return bad('The memory is running at ' + r.mem + ' MT/s, below its rated ' + r.rated + '. Turn on its profile in the firmware: `expo: on`.');
    if (rules.win11 && !(r.set.tpm && r.set.secureboot)) return bad(r.set.tpm ? 'Windows 11 would install, but Secure Boot should be on as well: `secureboot: on`.' : 'Windows 11 won’t install until the TPM is on: `tpm: on`.');
    if (rules.vm && !r.set.virt) return bad('Virtual machines need virtualisation switched on in the firmware: `virtualisation: on`.');
    if (rules.wifi && !(P('board') && P('board').wifi)) return bad('This build needs Wi-Fi, and this board has none. Write `board: ?` to see which boards have it.');
    if (rules.tiny && !(P('case') && P('case').psu)) return bad('This build has to go in the tiny case: `case: tiny`.');
    if (rules.quiet && r.noise > rules.quiet) return bad('It works, but flat out it makes about ' + r.noise + ' dB, and the aim is ' + rules.quiet + ' dB or less. The loudest part is the ' + (P('gpu') && P('gpu').db >= (P('cooler') ? P('cooler').db : 38) ? 'graphics card' : 'CPU cooler') + '.');
    if (rules.idle && r.idle > rules.idle) return bad('It works, but when idle it draws about ' + r.idle + ' W, and the aim is ' + rules.idle + ' W or less. A graphics card and extra hard disks draw power all day.');
    if (rules.mirror) { k = (b.parts.storage || []).filter(function (id) { return PARTS.storage[id].disk && PARTS.storage[id].gb >= rules.mirror; }); if (!k.some(function (id, n) { return k.indexOf(id) !== n; })) return bad('For a mirror it needs two hard disks of the same size, each ' + (rules.mirror / 1000) + ' TB or more, on a line of their own each.'); }
    if (rules.disks && (b.parts.storage || []).filter(function (id) { return PARTS.storage[id].disk; }).length < rules.disks) return bad('It needs ' + rules.disks + ' hard disks or more, each on a line of its own.');
    if (rules.ssd && !(b.parts.storage || []).some(function (id) { return !PARTS.storage[id].disk; })) return bad('Add an SSD for the system itself to start from. Hard disks are for the data.');
    if (rules.pool) {
      if (!r.pool) return bad('Say how the hard disks are pooled, with a line such as `raid: 6`.');
      if (rules.pool.level && [].concat(rules.pool.level).indexOf(r.pool.level) < 0) return bad('This pool should be RAID ' + [].concat(rules.pool.level).join(' or ') + '.');
      if (rules.pool.usable && r.pool.usable < rules.pool.usable) return bad('The pool gives ' + tb(r.pool.usable) + ' usable, and it needs ' + tb(rules.pool.usable) + ' or more.');
      if (rules.pool.survive && r.pool.survive < rules.pool.survive) return bad(r.pool.survive ? 'Only ' + (r.pool.survive === 1 ? '1 disk' : r.pool.survive + ' disks') + ' can fail at once in this pool for certain, and it should survive ' + rules.pool.survive + '.' : 'One failed disk would lose this whole pool, and it should survive ' + rules.pool.survive + '.');
    }
    if (rules.ecc && !((b.parts.ram || []).every(function (id) { return PARTS.ram[id].ecc; }) && P('board') && P('board').ecc)) return bad((b.parts.ram || []).some(function (id) { return PARTS.ram[id].ecc; }) ? 'The board has to use the ECC memory. Write `board: ?` and look for ECC.' : 'This server should have ECC memory. Write `ram: ?` to see the kits with ECC.');
    if (rules.bmc && !(P('board') && P('board').bmc)) return bad('It needs remote management, so that it can be reached when it won’t start. Write `board: ?` to see the board that has it.');
    if (rules.guests && b.guests.length < rules.guests) return bad('Add a `guest:` line for each virtual machine: ' + rules.guests + ' of them.');
    if (rules.plan && (k = planBad(b, rules.plan))) return bad(k);
    if (rules.max && r.total > rules.max) return bad('The build works, but it costs ' + money(r.total) + ', and the budget is ' + money(rules.max) + '.');
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'must', msg: s.must[i][1] };
    return { ok: true };
  }
  function friendly(err) {
    var m = String(err);
    return { name: 'Parts list', line: (/^Line (\d+)/.exec(m) || [])[1] ? +(/^Line (\d+)/.exec(m))[1] : null, detail: m, tip: /no part type/.test(m) ? 'Each line starts with a part type, then a colon, then the part.' : /shop has no/.test(m) ? 'Pick one of the options listed. To see them with prices, write the part type and a question mark, such as `gpu: ?`.' : 'Write one part on each line, as a type, a colon and a name.' };
  }
  function words() { var out = SLOTS.map(function (s) { return s + ': '; }).concat(['expo: ', 'tpm: ', 'secureboot: ', 'virtualisation: ', 'firmware: ', 'on', 'off', 'updated', 'raid: ', 'guest: ', 'copy: ', 'restore: tested', 'cores', 'offsite', 'offline', 'versions', 'live', 'daily', 'weekly']); SLOTS.forEach(function (s) { out = out.concat(Object.keys(PARTS[s])); }); return out.concat(['?', 'none']); }
  return { run: run, check: check, friendly: friendly, words: words, parts: PARTS };
})();
