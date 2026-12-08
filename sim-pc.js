/* A parts-list checker for the PC hardware course. The learner writes a list such as
     cpu: am5-6
     board: am5-matx
   and gets back what a careful builder would check: sockets, memory type, case fit, cooling, power and connectors.
   The parts are generic, but every rule is a real one (AM4 takes DDR4, AM5 takes DDR5, and so on).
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
      'lga1851-atx': { name: 'LGA1851 board, ATX', socket: 'LGA1851', ram: 'DDR5', size: 'ATX', slots: 4, m2: 3, sata: 4, price: 190 }
    },
    ram: {
      'ddr4-16': { name: '16 GB DDR4 (2 x 8 GB)', type: 'DDR4', gb: 16, sticks: 2, price: 35 },
      'ddr4-32': { name: '32 GB DDR4 (2 x 16 GB)', type: 'DDR4', gb: 32, sticks: 2, price: 60 },
      'ddr5-16': { name: '16 GB DDR5 (2 x 8 GB)', type: 'DDR5', gb: 16, sticks: 2, price: 50 },
      'ddr5-32': { name: '32 GB DDR5 (2 x 16 GB)', type: 'DDR5', gb: 32, sticks: 2, price: 90 },
      'ddr5-64': { name: '64 GB DDR5 (2 x 32 GB)', type: 'DDR5', gb: 64, sticks: 2, price: 180 },
      'ddr5-96': { name: '96 GB DDR5 (2 x 48 GB)', type: 'DDR5', gb: 96, sticks: 2, price: 280 }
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
      'hdd-8000': { name: '8 TB hard disk', kind: 'SATA', gb: 8000, disk: true, price: 150 }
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
      'server': { name: 'home-server case with six drive bays', fits: ['Micro-ATX', 'Mini-ITX'], gpu: 250, cooler: 160, rad: false, bays: 6, price: 110 }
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
  function catalogue(slot) { return LABEL[slot] + ' options\n' + Object.keys(PARTS[slot]).map(function (k) { var p = PARTS[slot][k]; return '  ' + padR(k, 13) + p.name + (p.price ? ', ' + money(p.price) : ''); }).join('\n'); }

  /* Reads a parts list. Returns { parts: { cpu: [..], ... }, asks: [...], err } */
  function read(code) {
    var b = { parts: {}, asks: [], err: null, lines: 0, set: {}, setAny: false };
    String(code || '').split('\n').forEach(function (raw, i) {
      var line = raw.replace(/#.*$/, '').trim(), m, slot, id;
      if (!line || b.err) return;
      b.lines++;
      m = /^([A-Za-z][A-Za-z -]*?)\s*[:=]\s*(.*)$/.exec(line);
      if (!m) { b.err = 'Line ' + (i + 1) + ': a line should look like cpu: am5-6'; return; }
      slot = m[1].toLowerCase().replace(/[ -]/g, ''); slot = ALIAS[slot] || slot; id = m[2].trim().toLowerCase().replace(/\s+/g, '-');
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
    var total = 0, draw, need, missing = [], sticks, m2, sata, disks, noise = 0, idle = 0;
    SLOTS.forEach(function (s) { (b.parts[s] || []).forEach(function (id) { total += PARTS[s][id].price; }); });
    ['cpu', 'board', 'ram', 'storage', 'psu', 'case'].forEach(function (s) { if (!b.parts[s]) missing.push(LABEL[s].toLowerCase()); });
    for (k in SET_DEFAULT) st[k] = b.set[k] === undefined ? SET_DEFAULT[k] : b.set[k];
    ['cpu', 'board', 'gpu', 'psu', 'case', 'cooler', 'ups'].forEach(function (s) { if ((b.parts[s] || []).length > 1) add(false, '', 'There are two lines for ' + LABEL[s].toLowerCase() + '. A build has one.'); });
    add(!missing.length, 'Every essential part is here', 'Missing: ' + missing.join(', '));
    if (cpu && board && cpu.newer && cpu.socket === board.socket) add(st.firmware, 'The board’s firmware has been updated for this CPU', 'This CPU is newer than the firmware the board left the factory with, so it won’t start. Update the board’s firmware first: firmware: updated');
    if (cpu && board) add(cpu.socket === board.socket, 'The CPU fits the board’s socket (' + cpu.socket + ')', 'The CPU is ' + cpu.socket + ', and the board’s socket is ' + board.socket + '. They have to match.');
    if (rams.length && board) add(rams.every(function (r) { return r.type === board.ram; }), 'The memory is the type the board takes (' + board.ram + ')', 'The board takes ' + board.ram + ', and the memory is ' + (rams.filter(function (r) { return r.type !== board.ram; })[0] || {}).type + '. The two types don’t fit each other’s slots.');
    if (rams.length && board) { sticks = rams.reduce(function (n, r) { return n + r.sticks; }, 0); add(sticks <= board.slots, 'The board has enough memory slots (' + sticks + ' of ' + board.slots + ' used)', 'That’s ' + sticks + ' memory sticks, and the board has ' + board.slots + ' slots.'); }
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
    if (psu && box && box.psu) add(psu.form === box.psu, 'The power supply is the small ' + box.psu + ' size this case takes', 'A ' + box.name.replace(/,.*$/, '') + ' only has room for an ' + box.psu + ' power supply, and this one is full size.');
    draw = (cpu ? cpu.watts : 0) + (gpu ? gpu.watts : 0) + 75; need = Math.ceil(draw * 1.3 / 50) * 50;
    // how loud it is flat out: the loudest part is what you hear, and a damped case takes a little off
    noise = Math.max(cooler ? cooler.db : cpu ? 38 : 0, gpu ? gpu.db : 0) - (box && box.damp ? box.damp : 0);
    // what it draws when it's on and doing nothing: this is what an always-on machine costs to run
    idle = (cpu ? Math.round(12 + cpu.watts / 8) : 0) + (gpu ? gpu.idle : 0) + 10 + drives.filter(function (d) { return d.disk; }).length * 5;
    if (psu && cpu) add(psu.watts >= need, 'The power supply is big enough (' + psu.watts + ' W for about ' + draw + ' W)', 'The parts draw about ' + draw + ' W. With headroom that needs ' + need + ' W or more, and the supply gives ' + psu.watts + ' W.');
    if (ups && cpu) add(ups.watts >= draw, 'The UPS can carry the PC flat out (about ' + draw + ' W of its ' + ups.watts + ' W)', 'The PC draws about ' + draw + ' W flat out, and the UPS gives ' + ups.watts + ' W. It would cut out just when it’s needed.');
    if (psu && gpu) add(psu.plugs.indexOf(gpu.plug) >= 0, 'The power supply has the graphics card’s plug (' + gpu.plug + ')', 'The graphics card needs a ' + gpu.plug + ' plug, and this power supply doesn’t have one.');
    return { checks: checks, total: total, draw: draw, need: need, noise: noise, idle: idle, set: st, mem: board && rams.length ? RATED[board.ram][st.expo ? 1 : 0] : 0, rated: board && rams.length ? RATED[board.ram][1] : 0, profile: board && board.socket === 'AM5' ? 'EXPO' : 'XMP', pass: checks.every(function (c) { return c.ok; }) };
  }
  function report(b, r) {
    var out = [];
    SLOTS.forEach(function (s) { (b.parts[s] || []).forEach(function (id) { out.push(padR(LABEL[s], 9) + PARTS[s][id].name); }); });
    if (out.length) out.push('');
    r.checks.forEach(function (c) { out.push((c.ok ? '✔ ' : '✘ ') + c.text); });
    if (b.parts.cpu) { out.push(''); out.push('Flat out: about ' + r.draw + ' W, and about ' + r.noise + ' dB. Idle: about ' + r.idle + ' W.'); }
    if (b.setAny) {                                                      // the firmware settings, once the list has any
      out.push(''); out.push('Firmware settings');
      if (r.mem) out.push('  Memory: ' + (r.set.expo ? 'runs at its rated ' + r.rated + ' MT/s (' + r.profile + ' on)' : 'runs at ' + r.mem + ' MT/s, not its rated ' + r.rated + '. Turn on ' + r.profile + ': expo: on'));
      out.push('  Windows 11: ' + (!r.set.tpm ? 'won’t install until the TPM is on (tpm: on)' : r.set.secureboot ? 'ready (TPM 2.0 and Secure Boot on)' : 'installs, but Secure Boot should be on (secureboot: on)'));
      out.push('  Virtual machines: ' + (r.set.virt ? 'ready (virtualisation on)' : 'off. Turn on virtualisation (virtualisation: on)'));
    }
    out.push(''); out.push('Total ' + money(r.total) + '. ' + (r.pass ? 'This build works.' : 'This build has ' + (function (n) { return n === 1 ? 'one thing' : n + ' things'; })(r.checks.filter(function (c) { return !c.ok; }).length) + ' to fix.'));
    return out.join('\n');
  }
  function run(code) {
    var b = read(code), r, parts = [];
    if (b.err) return { screen: '', err: b.err, build: b };
    b.asks.forEach(function (s) { parts.push(catalogue(s)); });
    if (!Object.keys(b.parts).length) return { screen: parts.join('\n\n') || 'Add a part on each line, such as cpu: am5-6. To see what the shop has, write cpu: ?', err: null, build: b };
    r = inspect(b); parts.push(report(b, r));
    return { screen: parts.join('\n\n'), err: null, build: b, result: r };
  }
  /* step.rules: { max: budget, keep: ['cpu: am4-6'], min: { cores, ram, storage }, gpu: 1|2|3 (at least this tier) or 'none', socket: 'AM5', size: 'Mini-ITX',
       quiet: most dB flat out, idle: most watts when idle, wifi: true, tiny: true (the 10-litre case), mirror: GB (two equal hard disks of that size or more), disks: how many hard disks, ssd: true,
       vram: GB on the graphics card, ups: true, expo: true (memory at its rated speed), win11: true (TPM and Secure Boot on), vm: true (virtualisation on) } */
  function check(s, code) {
    var b = read(code), r, rules = s.rules || {}, P = function (slot) { var ids = b.parts[slot]; return ids ? PARTS[slot][ids[0]] : null; }, bad = function (msg) { return { ok: false, kind: 'dom', msg: msg }; }, i, k, gb;
    if (b.err) return { ok: false, kind: 'err', res: { err: b.err } };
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
    if (rules.max && r.total > rules.max) return bad('The build works, but it costs ' + money(r.total) + ', and the budget is ' + money(rules.max) + '.');
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'must', msg: s.must[i][1] };
    return { ok: true };
  }
  function friendly(err) {
    var m = String(err);
    return { name: 'Parts list', line: (/^Line (\d+)/.exec(m) || [])[1] ? +(/^Line (\d+)/.exec(m))[1] : null, detail: m, tip: /no part type/.test(m) ? 'Each line starts with a part type, then a colon, then the part.' : /shop has no/.test(m) ? 'Pick one of the options listed. To see them with prices, write the part type and a question mark, such as `gpu: ?`.' : 'Write one part on each line, as a type, a colon and a name.' };
  }
  function words() { var out = SLOTS.map(function (s) { return s + ': '; }).concat(['expo: ', 'tpm: ', 'secureboot: ', 'virtualisation: ', 'firmware: ', 'on', 'off', 'updated']); SLOTS.forEach(function (s) { out = out.concat(Object.keys(PARTS[s])); }); return out.concat(['?', 'none']); }
  return { run: run, check: check, friendly: friendly, words: words, parts: PARTS };
})();
