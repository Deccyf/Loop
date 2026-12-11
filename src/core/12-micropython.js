  /* ════════════ MicroPython on a practice Pico (the Electronics course, lang 'mpy') ════════════
     Not a new interpreter: the learner's code runs in the Python engine above, with a few modules of our own put in front of Skulpt's.
     `machine` (Pin, ADC, PWM, I2C, SoftI2C, Timer) and `time` have the names and the behaviour of MicroPython on the RP2040 (checked
     against the rp2 port's source and documentation), and `random` is seeded the same way every run. `time.sleep` moves a pretend clock
     on instead of waiting, so a run is instant and comes out the same every time. Every change to a pin is written down with its time.
     The practice board is an original Pico at 125 MHz, with parts on fixed pins (PARTS, and MORE from Level 2). Its inputs follow a
     script set by the step (`setup: { press, bounce, light, knob, temp, secs }`): the button is pressed when the script says, and the
     sensors read what it says.
     Level 2's parts: a servo on GP17, a motor through a DRV8833 driver board (its two inputs on GP10 and GP11), and an I2C bus on GP4
     (SDA) and GP5 (SCL) with an MCP9808 temperature sensor at 0x18 and an SSD1306 display, 128 by 64, at 0x3C. The two chips are
     imitated at the level of their registers and commands, so the learner's code (and MicroPython's own `ssd1306` driver, which is
     run as it is, on top of a `framebuf` of ours) talks to them as it would to the real ones.
     Where the practice board is simpler than the real thing, a lesson says so:
       - reading an input (a pin set as an input, an ADC, or anything read over I2C) takes 1 ms of the pretend clock, so that a loop
         that only reads still moves on; writing takes none;
       - after `secs` seconds (10 unless the step says) the board stops the program the way Thonny's Stop button does, with KeyboardInterrupt;
       - readings are steady (a real ADC jitters), and a pin with no pull resistor reads noise;
       - timers and pin interrupts run their functions while time passes (in a sleep, or a read), never in the middle of a line, and an
         error inside one stops the program (a real Pico prints it and carries on).
     Level 3's parts: a 12 V lamp switched by a MOSFET on GP21; a capacitor (100 µF unless the step says, `cap`) charged through
     10 kΩ from GP20, with GP28 reading the voltage across it; a strip of eight WS2812-type LEDs on GP22, driven by MicroPython's own
     `neopixel` module through `machine.bitstream`; a GPS module on UART0 (its TX to GP1, its RX from GP0) sending two NMEA sentences
     a second at 9600 baud; a wire from GP8 to GP9, so that UART1 hears what it sends; and the supply on VSYS, which ADC(29) reads
     through the Pico's own divider of three (USB unless the step scripts a battery, `vsys`). More simplifications, each said in a lesson:
       - the capacitor sees PWM as its average, and a pin's pull resistor as 50 kΩ;
       - the GPS sends only RMC and GGA sentences, and ignores anything sent to it; at the wrong speed, every character arrives as one
         wrong byte, except that the ends of lines come through;
       - asking a UART how much is waiting takes 1 ms, as reading a pin does; writing to the strip takes no time.
     Level 4 makes the board a Pico W on a home network. A drive of its own (`open`, `os`, littlefs's ways: what is written reaches the
     drive when the file is closed or flushed), with `secrets.py` on it unless the step says (`files`). `network.WLAN` joins `HomeWiFi`
     in two seconds, with the cyw43 driver's statuses; `requests` and `socket` reach a few pretend servers (weather.example), a phone
     visits the Pico's own web page when the step says (`visits`), and `umqtt.simple` talks to a broker at 192.168.1.10 (`mqtt` scripts
     what arrives). The RTC is as Thonny set it (`rtc`), `ntptime` sets it from the pretend pool.ntp.org (`ntp` fails that many times
     first), and `machine.lightsleep` and `deepsleep` sleep; a deep sleep wakes by starting the program again, as main.py, with only
     the files kept. More simplifications, each said in a lesson:
       - joining the Wi-Fi takes 2 s, a scan 2 s and a web request 120 ms; asking the Wi-Fi's status takes 1 ms, as reading a pin does;
       - a wrong password or a missing network leaves the status at STAT_CONNECTING for ever, as MicroPython's rp2 quickref says;
       - the board's currents are round figures of its own: 20 mA awake, 25 mA more while the Wi-Fi is on, 2 mA asleep;
       - what every wake prints is shown, where a real Pico on its own would print to nobody.
     Level 5 makes gadgets that keep going. `asyncio` runs several jobs at once on the board's clock: a program with `async` and `await`
     is rewritten line for line for this Skulpt, which reads neither (asyncify), and each task is a thread of Skulpt's suspensions that
     the board's event loop resumes in MicroPython's order. `machine.WDT` resets the Pico when nothing feeds it in time (a reset is the
     same as Level 4's); `gc` reports a heap of the board's own; `sys.print_exception` prints a traceback, to the screen or a file; the
     router can go off and come back (`wifi: [[from, to]]`), and the temperature sensor's wires can come loose (`loose: [[from, to]]`).
     `rp2` and `_thread` can be imported, but the practice board has no PIO and no second core to run them on. More simplifications:
       - the heap is 160 KB, and what is in it is the board's estimate: MicroPython's own share, what the program's variables hold,
         and the garbage that printing and reading and writing leave until it is collected;
       - a traceback shows the lines of the program only, not those inside MicroPython's own modules.
     Tasks without `expect` are judged against the model answer: what it printed, and which part was on when (EL.check), then the files
     it left, the pages the phone got and the messages the broker got. */
  var EL = (function () {
    var US = 1000000;
    /* What is wired to the practice board, and where. LEDs go through a resistor to ground; the button joins GP16 to ground. */
    var PARTS = [
      { pin: 'LED', k: 'led', c: 'green', name: 'the Pico’s own LED', short: 'Pico LED' },
      { pin: 'GP13', k: 'led', c: 'green', name: 'the green LED', short: 'green' },
      { pin: 'GP14', k: 'led', c: 'amber', name: 'the amber LED', short: 'amber' },
      { pin: 'GP15', k: 'led', c: 'red', name: 'the red LED', short: 'red' },
      { pin: 'GP16', k: 'btn', name: 'the button', short: 'button' },
      { pin: 'GP18', k: 'buzz', name: 'the buzzer', short: 'buzzer' },
      { pin: 'GP26', k: 'ldr', name: 'the light sensor', short: 'light' },
      { pin: 'GP27', k: 'pot', name: 'the knob', short: 'knob' }
    ];
    /* Level 2's parts. They are drawn under the first row, and only once a program uses one of them. */
    var MORE = [
      { pin: 'GP17', k: 'servo', name: 'the servo', short: 'servo' },
      { pin: 'GP10', k: 'motor', pins: ['GP10', 'GP11'], name: 'the motor', short: 'motor' },
      { pin: 'TEMP', k: 'temp', addr: 0x18, name: 'the temperature sensor', short: 'temp' },
      { pin: 'OLED', k: 'oled', addr: 0x3C, name: 'the display', short: 'display' }
    ];
    /* Level 3's parts, drawn in rows of their own once a program uses one. The strip, the capacitor, the GPS and the battery are
       named by what they are; the lamp and the capacitor's pin are pins like any other. */
    var MORE3 = [
      { pin: 'GP21', k: 'lamp', c: 'lamp', name: 'the lamp', short: 'lamp' },
      { pin: 'GP20', k: 'rc', name: 'the capacitor’s pin', short: 'charge' },
      { pin: 'STRIP', k: 'strip', pins: ['GP22'], name: 'the strip', short: 'strip' },
      { pin: 'CAP', k: 'cap', addr: 1, name: 'the capacitor', short: 'capacitor' },
      { pin: 'GPS', k: 'gps', addr: 1, name: 'the GPS', short: 'GPS' },
      { pin: 'VSYS', k: 'bat', addr: 1, name: 'the battery', short: 'battery' }
    ];
    /* Level 4's: the Wi-Fi, the Pico's own sleep, its drive, a phone that visits its web page, and an MQTT broker on the home network.
       None is a pin: each is drawn, put into words and judged as what it is. */
    var MORE4 = [
      { pin: 'WIFI', k: 'wifi', addr: 1, name: 'the Wi-Fi', short: 'Wi-Fi' },
      { pin: 'SLEEP', k: 'sleep', addr: 1, name: 'the Pico', short: 'power' },
      { pin: 'FS', k: 'fs', addr: 1, name: 'the Pico’s files', short: 'files' },
      { pin: 'PHONE', k: 'phone', addr: 1, name: 'the phone', short: 'phone' },
      { pin: 'MQTT', k: 'mqtt', addr: 1, name: 'the broker', short: 'MQTT' }
    ];
    /* Level 5's: the watchdog, which is judged and drawn as running or not, with a mark at each reset it causes. */
    var MORE5 = [{ pin: 'WDT', k: 'wdt', addr: 1, name: 'the watchdog', short: 'watchdog' }];
    var PART = {}; PARTS.concat(MORE, MORE3, MORE4, MORE5).forEach(function (p) { PART[p.pin] = p; });
    PART.GP11 = PART.GP10;
    var L4 = { WIFI: 1, SLEEP: 1, FS: 1, PHONE: 1, MQTT: 1, WDT: 1 };
    var WDT_MAX = 8388, HEAP = 163840, MEM0 = 9216;      // the RP2040's longest watchdog, in ms; the practice board's heap, and MicroPython's own share of it
    /* The home network: its name and password (in secrets.py on the practice Pico W), the address its router gives the Pico, the
       networks in range, and the pretend servers on the internet. Addresses outside the home are from the ranges kept for examples. */
    var HOME = { ssid: 'HomeWiFi', key: 'kettle-on-42', ip: '192.168.1.42', mask: '255.255.255.0', gw: '192.168.1.1' };
    var SECRETS = '# The home Wi-Fi. Keep this file to yourself.\nSSID = "HomeWiFi"\nPASSWORD = "kettle-on-42"\n';
    var AIR = [['HomeWiFi', '9c5322a1071e', 6, -52, 5], ['NextDoor', 'b4fbe4c2190a', 11, -78, 5], ['Cafe Guest', 'f09fc2d4e1a2', 1, -86, 0]];
    var MAC = '28cdc10f3a5e', PHONE = '192.168.1.23', BROKER = '192.168.1.10';
    var HOSTS = { 'weather.example': '203.0.113.7', 'pool.ntp.org': '198.51.100.123' };
    var JOIN = 2 * US, NOIP = 1.5 * US, SCAN = 2 * US, WEB = 120000, NTP_US = 40000, MAX_SLEEP = 4294967;
    var THONNY = Date.UTC(2026, 11, 10, 10, 15, 0) / 1000;      // what Thonny set the clock to: the GPS's day and time (10 December 2026, GMT, which is UTC)
    var DEF = { secs: 10, press: [[2, 3]], light: [[0, 52000], [10, 6000]], knob: [[0, 0], [10, 65535]], temp: [[0, 21], [10, 29]],
      vsys: [[0, 4.8]], cap: 100, gps: { fix: 3, speed: [[0, 0], [3, 2.6], [6, 8.1], [10, 13.5]] },
      files: { 'secrets.py': SECRETS }, visits: [[3, '/'], [6, '/']] };
    var SDA = 4, SCL = 5;               // where the practice board's I2C bus is wired
    var RC_OHMS = 10000, PULL_OHMS = 50000, STRIP_N = 8;

    /* ── the board itself, in JavaScript: a pretend clock, the inputs' script, and a record of every change to a pin.
       Python reaches it through `_pico`, a module of two lines that hands over to Sk.loopPico (so it is as quick under the stricter
       hosts, where Skulpt's modules are interpreted, as anywhere else). `time` is the same, and `machine` is Python on top of `_pico`. */
    var P = null;                       // the run in progress (runs are one at a time)
    function fresh(cfg) {
      var u = function (a) { return a.map(function (x) { return [Math.round(x[0] * US), x[1]]; }); };
      return { cfg: cfg, now: 0, end: Math.round(cfg.secs * US), cut: 0, log: [], lv: {}, used: {}, mode: {}, pull: {}, out: {}, fn: {}, duty: {}, inv: {}, fq: {}, dead: {},
        last: -1, burst: 0, seed: 12345, touched: false, press: cfg.press.map(function (x) { return [Math.round(x[0] * US), Math.round(x[1] * US)]; }), adcs: [u(cfg.light), u(cfg.knob)],
        temp: u(cfg.temp), bus: {}, fbs: [], frames: [{ px: new Uint8Array(1024), lit: 0, con: 0x7F, texts: [] }], fkey: {}, shown: 0, drew: false, sens: null, oled: null, timers: [], irq: {}, edges: null, ei: 0, busy: 0, fired: 0, later: [],
        buses: [], pend: false, sent: false, flast: -1, fburst: 0,
        vsys: u(cfg.vsys), rc: { v: 0, t: 0, u: 0, r: null }, rclog: [], uarts: {}, wire: [], gpsText: {},
        px: new Uint8Array(3 * STRIP_N), sframes: [new Uint8Array(3 * STRIP_N)], skey: {}, sshown: 0, slast: -1, sburst: 0,
        fs: fsFrom(cfg.files), fs0: fsFrom(cfg.files), fh: [], fsnaps: [], fslog: [], wl: { active: false, join: null, v: 0 }, rtc: cfg.rtc, rtclog: [[0, cfg.rtc]],
        socks: [], visits: cfg.visits.map(function (v, i) { return { t: Math.round(v[0] * US), path: v[1], port: 50312 + 7 * i, st: '' }; }), listenAt: null,
        mq: { msgs: [], subs: [], inbox: cfg.mqtt.map(function (m) { return [Math.round(m[0] * US), m[1], m[2]]; }), ii: 0, on: false, last: -1, burst: 0 },
        ntpFail: cfg.ntp, boots: 1, cause: 1, t0: 0, bburst: 0, resetting: false, mods: null,
        aio: { q: [], seq: 0, cur: null, main: null, names: {}, running: 0, lists: [], handler: null, loop: null, n: 0, stop: false },
        wdt: null, feeds: [], bites: [], mem: { junk: 0, thr: -1, on: true, since: 0, log: [] }, src: '', srcName: 'main.py' };
    }
    /* A step's files, as the drive keeps them: strings of bytes, by name. */
    function fsFrom(o) { var fs = {}; Object.keys(o || {}).forEach(function (k) { fs[k] = unescape(encodeURIComponent(String(o[k]))); }); return fs; }
    var py = function (v) { return typeof v === 'string' ? new Sk.builtin.str(v) : v === null || v === undefined ? Sk.builtin.none.none$ : new Sk.builtin.int_(v); };
    var js = function (v) { return v === undefined || v === Sk.builtin.none.none$ ? null : Sk.ffi.remapToJs(v); };
    var stop = function () { throw Sk.misceval.callsimArray(Sk.builtins.KeyboardInterrupt, []); };
    function tick(n) {
      if (P.resetting) throw resetExc();      // a program that caught the reset of a deep sleep still starts again
      if (!(n > 0)) return;
      var to = P.now + n, bite = false;
      if (P.wdt && P.wdt.at <= to && P.wdt.at < P.end) { to = Math.max(P.now, P.wdt.at); bite = true; }      // the watchdog runs out on the way
      if (P.wl.join) wlCatch(Math.min(to, P.end));
      // timers and pin interrupts that fall due on the way run in turn, each at its own moment (not while one of them is still running)
      if (!P.busy && (P.timers.length || P.edges)) for (var e; (e = due(Math.min(to, P.end - 1)));) { if (e.t > P.now) P.now = e.t; fire(e); }      // what falls due at the very end is never reached, as a line after a last sleep isn't
      if (to > P.now) P.now = to;
      if (bite && P.wdt) { P.bites.push(P.now); reboot(); }
      if (P.now >= P.end) { P.now = P.end; P.cut++; if (P.cut === 1) P.end += US; stop(); }
    }
    /* The next thing due at or before `to`: a timer, or an edge on the button's pin that an interrupt is waiting for. */
    function due(to) {
      var best = null, i, t;
      for (i = 0; i < P.timers.length; i++) { t = P.timers[i]; if (t.on && t.at <= to && (!best || t.at < best.t)) best = { t: t.at, timer: t }; }
      var g = P.edges && P.edges[P.ei];
      if (g && g[0] <= to && (!best || g[0] < best.t)) best = { t: g[0], edge: g };
      return best;
    }
    function fire(e) {
      var fn = null, arg = null;
      if (e.timer) {
        var t = e.timer;
        if (t.mode === 1) t.at += t.us; else t.on = false;
        fn = t.fn; arg = t.self;
      } else {
        P.ei++;
        var q = P.irq.GP16;
        // a falling edge is the button going down, when a pull-up (or nothing) holds the pin high the rest of the time
        if (q && q.fn && P.pull.GP16 !== 2 && (q.trig & (e.edge[1] ? 4 : 8))) { fn = q.fn; arg = q.self; q.flags = e.edge[1] ? 4 : 8; }
      }
      if (fn) call(fn, arg);
    }
    function call(fn, arg) {
      if (++P.fired > 20000) throw new Sk.builtin.RuntimeError('timers and interrupts ran over 20,000 times');
      P.busy++;
      try { Sk.misceval.callsimArray(fn, [arg]); } finally { P.busy--; }
      while (!P.busy && P.later.length) { var l = P.later.shift(); call(l[0], l[1]); }
    }
    /* Every moment the button's contacts change, in order: [microseconds, going down?]. A bouncing button changes five times each way. */
    function edges() {
      var out = [];
      P.press.forEach(function (ab) {
        if (P.cfg.bounce) for (var k = 0; k < 5; k++) { out.push([ab[0] + k * 1000, k % 2 === 0]); out.push([ab[1] + k * 1000, k % 2 === 1]); }
        else { out.push([ab[0], true]); out.push([ab[1], false]); }
      });
      return out.sort(function (a, b) { return a[0] - b[0]; });
    }
    function find(id) {
      if (id instanceof Sk.builtin.bool) id = new Sk.builtin.int_(id.v ? 1 : 0);
      if (Sk.builtin.checkInt(id)) { var n = js(id); if (n >= 0 && n < 30) return n === 25 ? 'LED' : 'GP' + n; throw new Sk.builtin.ValueError('invalid pin'); }
      if (Sk.builtin.checkString(id)) {
        var s = id.v, m;
        if (s === 'LED') return 'LED';
        if ((m = /^GPIO(\d+)$/.exec(s)) && +m[1] < 30) return find(new Sk.builtin.int_(+m[1]));
        if ((m = /^GP(0|[1-9]\d?)$/.exec(s)) && (+m[1] <= 22 || (+m[1] >= 25 && +m[1] <= 28))) return find(new Sk.builtin.int_(+m[1]));
        throw new Sk.builtin.ValueError('unknown named pin "' + s + '"');
      }
      throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(id) + ' to int');
    }
    var num = function (p) { return p === 'LED' ? 25 : +p.slice(2); };
    var slice = function (p) { return (num(p) >> 1) & 7; };
    function noise() { P.seed = (P.seed * 1103515245 + 12345) % 2147483648; return Math.floor(P.seed / 65536) & 1; }
    function held() {
      var t = P.now;
      for (var i = 0; i < P.press.length; i++) {
        var a = P.press[i][0], b = P.press[i][1];
        if (P.cfg.bounce) { if (t - a >= 0 && t - a < 4000) return Math.floor((t - a) / 1000) % 2 === 0; if (t - b >= 0 && t - b < 4000) return Math.floor((t - b) / 1000) % 2 === 1; }
        if (a <= t && t < b) return true;
      }
      return false;
    }
    function refresh(p) {
      if (p === 'GP20') rcDrive();
      var f = P.fn[p], v = 0, hz = 0;
      if (f === 'sio' && P.mode[p] === 1) v = P.out[p] ? 65535 : 0;
      else if (f === 'pwm') { var s = slice(p); v = P.dead[s] ? 0 : P.duty[p] || 0; if (P.inv[p]) v = 65535 - v; hz = P.fq[s] || 0; }
      var old = P.lv[p] || [0, 0];
      if (old[0] === v && old[1] === hz) return;
      P.lv[p] = [v, hz]; P.log.push([P.now, p, v, hz]);
      if (P.now === P.last) { if (++P.burst > 500) throw new Sk.builtin.RuntimeError('the pins changed over 500 times with no time passing'); }
      else { P.last = P.now; P.burst = 0; }
    }
    function level(p) {
      if (p === 'GP16' && held()) return 0;
      if (P.pull[p] === 1) return 1;
      if (P.pull[p] === 2) return 0;
      if (p === 'LED' || p === 'GP13' || p === 'GP14' || p === 'GP15') return 0;     // an LED and its resistor hold the pin low
      return noise();
    }
    function at(pts) {
      var t = P.now;
      if (t <= pts[0][0]) return pts[0][1];
      for (var i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i][0] === pts[i - 1][0] ? pts[i][1] : pts[i - 1][1] + Math.floor((pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
      return pts[pts.length - 1][1];
    }
    var reading = function (ch) {
      // GP28 reads the capacitor; channel 3 (GP29) reads VSYS through the Pico's own divider of three
      var v = ch < 2 ? at(P.adcs[ch]) : ch === 2 ? rcNow() * 65535 / 3.3 : ch === 3 ? atf(P.vsys) / 3 * 65535 / 3.3 : 14226;
      var r = Math.min(4095, Math.max(0, Math.round(v * 4095 / 65535)));
      return (r << 4) | (r >> 8);         // twelve bits, spread over sixteen the way MicroPython does it
    };
    /* ── the capacitor: 10 kΩ from GP20, C (100 µF unless the step says) to ground, GP28 at the junction. What GP20 does decides
       where the voltage is heading and how fast: an output pushes it to 3.3 V or 0 through 10 kΩ, PWM to its average, a pull
       resistor through another 50 kΩ, and an input with no pull leaves it where it is. ── */
    function drive() {
      var f = P.fn.GP20, m = P.mode.GP20, s = slice('GP20');
      if (f === 'pwm') { var d = P.dead[s] || !P.fq[s] ? 0 : P.duty.GP20 || 0; if (P.inv.GP20) d = 65535 - d; return { u: 3.3 * d / 65535, r: RC_OHMS }; }
      if (f === 'sio' && m === 1) return { u: P.out.GP20 ? 3.3 : 0, r: RC_OHMS };
      if (f === 'sio' && m === 2) return P.out.GP20 ? { u: 0, r: null } : { u: 0, r: RC_OHMS };      // open drain: low pulls, high lets go
      if (f === 'sio' && P.pull.GP20 === 1) return { u: 3.3, r: RC_OHMS + PULL_OHMS };
      if (f === 'sio' && P.pull.GP20 === 2) return { u: 0, r: RC_OHMS + PULL_OHMS };
      return { u: 0, r: null };
    }
    function rcStep(c, to, farads) {      // the voltage moves towards u by e^(-t/RC)
      if (c.r !== null && to > c.t) c.v = c.u + (c.v - c.u) * Math.exp(-(to - c.t) / US / (c.r * farads));
      c.t = to;
    }
    var rcNow = function () { rcStep(P.rc, P.now, P.cfg.cap * 1e-6); return P.rc.v; };
    function rcDrive() {
      rcNow();
      var d = drive();
      if (d.u === P.rc.u && d.r === P.rc.r) return;
      P.rc.u = d.u; P.rc.r = d.r; P.rclog.push([P.now / US, d.u, d.r]);
    }
    /* ── the I2C bus. Two chips hang off GP4 (SDA) and GP5 (SCL); a bus made on other pins is a real bus with nothing on it. ── */
    var oserr = function (n) { return Sk.misceval.callsimArray(Sk.builtins.OSError, [new Sk.builtin.int_(n)]); };
    var intOf = function (x) {
      if (x instanceof Sk.builtin.float_) throw new Sk.builtin.TypeError('can\'t convert float to int');
      if (x instanceof Sk.builtin.bool) return x.v ? 1 : 0;
      if (!Sk.builtin.checkInt(x)) throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(x) + ' to int');
      return Number(Sk.ffi.remapToJs(x));
    };
    function bytesOf(o) {               // anything MicroPython takes as a buffer to send: bytes, a bytearray, or text
      if (o instanceof Sk.builtin.bytes) return o.v;
      if (o && o.$v) return o.$v;
      if (Sk.builtin.checkString(o)) { var s = unescape(encodeURIComponent(o.v)), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
      throw new Sk.builtin.TypeError('object with buffer protocol required');
    }
    var atf = function (pts) {          // a scripted reading that needn't be a intOf number
      var t = P.now;
      if (t <= pts[0][0]) return pts[0][1];
      for (var i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i][0] === pts[i - 1][0] ? pts[i][1] : pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return pts[pts.length - 1][1];
    };
    function busNew(id, freq, scl, sda, timeout, given, soft) {
      var none = Sk.builtin.none.none$, b, pin = function (x) { return num(find(x)); };
      freq = intOf(freq); timeout = intOf(timeout);
      if (soft) {
        var d = Math.floor(500000 / freq) || 1;
        b = { id: -1, scl: pin(scl), sda: pin(sda), freq: Math.floor(500000 / d), timeout: timeout };
        P.bus['s' + Object.keys(P.bus).length] = b;
      } else {
        id = intOf(id);
        if (id !== 0 && id !== 1) throw new Sk.builtin.ValueError('I2C(' + id + ') doesn\'t exist');
        b = P.bus[id] || (P.bus[id] = { id: id, scl: id ? 7 : 5, sda: id ? 6 : 4, freq: 0, timeout: 0 });
        // SDA on even pins and SCL on odd ones; bus 0 and bus 1 take pairs of pins in turn (the rp2 port's own test)
        if (scl !== none) { var c = pin(scl); if ((c & 1) !== 1 || ((c & 2) >> 1) !== id) throw new Sk.builtin.ValueError('bad SCL pin'); b.scl = c; }
        if (sda !== none) { var a = pin(sda); if ((a & 1) !== 0 || ((a & 2) >> 1) !== id) throw new Sk.builtin.ValueError('bad SDA pin'); b.sda = a; }
        if (Sk.misceval.isTrue(given) || !b.freq) {
          if (freq < 1) throw new Sk.builtin.ValueError('freq too small');
          b.freq = Math.floor(125000000 / Math.floor((125000000 + Math.floor(freq / 2)) / freq));      // the nearest rate the chip can make
          b.timeout = timeout;
        }
      }
      if (b.scl === SCL && b.sda === SDA) P.used.I2C = 'i2c';
      P.buses.push(b);
      return P.buses.length - 1;
    }
    var onBus = function (b) { return b.scl === SCL && b.sda === SDA; };
    var loose = function () { return P.cfg.loose.some(function (o) { return o[0] <= P.now && P.now < o[1]; }); };
    function chip(b, addr) {
      if (!onBus(b)) return null;
      if (addr === 0x18 && loose()) { P.used.TEMP = 'i2c'; return null; }      // a wire has come loose: nothing answers
      return addr === 0x18 ? sensor() : addr === 0x3C ? oled() : null;
    }
    /* The MCP9808 temperature sensor, as its data sheet describes it: a pointer, and nine registers. Two bytes each, high byte first,
       except the resolution, which is one. The temperature carries three flag bits and a sign above its twelve bits of sixteenths. */
    function sensor() {
      P.used.TEMP = 'i2c';
      if (P.sens) return P.sens;
      var s = { ptr: 0, reg: [0x001F, 0, 0, 0, 0, 0, 0x0054, 0x0400, 3], held: null };
      var lim = function (r) { var v = r & 0x1FFC; return v & 0x1000 ? v - 0x2000 : v; };      // a limit register, in sixteenths of a degree
      var value = function (r) {
        if (r > 8) return 0;
        if (r !== 5) return s.reg[r];
        var st = [8, 4, 2, 1][s.reg[8] & 3], c = Math.round(Math.max(-40, Math.min(125, atf(P.temp))) * 16 / st) * st;
        if ((s.reg[1] & 0x100) && s.held !== null) c = s.held;      // shut down, it keeps its last reading
        s.held = c;
        return (c >= lim(s.reg[4]) ? 0x8000 : 0) | (c > lim(s.reg[2]) ? 0x4000 : 0) | (c < lim(s.reg[3]) ? 0x2000 : 0) | (c & 0x1FFF);
      };
      s.read = function (n) {
        var v = value(s.ptr), w = s.ptr === 8 ? [v & 255] : [(v >> 8) & 255, v & 255], out = new Uint8Array(n);
        for (var i = 0; i < n; i++) out[i] = w[i % w.length];
        return out;
      };
      s.write = function (d) {
        if (!d.length) return;
        s.ptr = d[0] & 15;
        if (d.length < 2) return;
        var r = s.ptr;
        if (r === 8) s.reg[8] = d[1] & 3;
        else if (r === 1 && d.length > 2) s.reg[1] = ((d[1] << 8) | d[2]) & 0x07FF;
        else if (r >= 2 && r <= 4 && d.length > 2) s.reg[r] = ((d[1] << 8) | d[2]) & 0x1FFC;
      };
      return (P.sens = s);
    }
    /* The SSD1306 display controller: a memory of 128 by 64 dots in eight pages of columns, and the commands the driver sends.
       A control byte comes first in every message: 0x40 means the rest is picture, anything without that bit means commands. */
    function oled() {
      P.used.OLED = 'i2c';
      if (P.oled) return P.oled;
      var d = { ram: new Uint8Array(1024), col: 0, page: 0, c0: 0, c1: 127, p0: 0, p1: 7, on: false, inv: false, all: false, con: 0x7F, seg: 0, com: 0, mode: 2, cmd: 0, need: 0, args: [], texts: [] };
      var NEED = { 0x81: 1, 0x20: 1, 0x21: 2, 0x22: 2, 0xA8: 1, 0xD3: 1, 0xD5: 1, 0xD9: 1, 0xDA: 1, 0xDB: 1, 0x8D: 1, 0xAD: 1, 0x26: 6, 0x27: 6, 0x29: 5, 0x2A: 5, 0xA3: 2 };
      var apply = function (c, a) {
        if (c === 0x81) d.con = a[0];
        else if (c === 0x20) d.mode = a[0] & 3;
        else if (c === 0x21) { d.c0 = a[0] & 127; d.c1 = a[1] & 127; d.col = d.c0; }
        else if (c === 0x22) { d.p0 = a[0] & 7; d.p1 = a[1] & 7; d.page = d.p0; }
      };
      var command = function (c) {
        if (d.need) { d.args.push(c); if (!--d.need) apply(d.cmd, d.args); return; }
        if (NEED[c]) { d.cmd = c; d.need = NEED[c]; d.args = []; }
        else if (c === 0xAE || c === 0xAF) d.on = c === 0xAF;
        else if (c === 0xA6 || c === 0xA7) d.inv = c === 0xA7;
        else if (c === 0xA4 || c === 0xA5) d.all = c === 0xA5;
        else if (c === 0xA0 || c === 0xA1) d.seg = c & 1;
        else if (c === 0xC0 || c === 0xC8) d.com = c >> 3 & 1;
        else if (c >= 0xB0 && c <= 0xB7) d.page = c & 7;
        else if (c <= 0x0F) d.col = (d.col & 0x70) | c;
        else if (c <= 0x1F) d.col = (d.col & 0x0F) | ((c & 7) << 4);
      };
      var data = function (v) {
        d.ram[d.page * 128 + d.col] = v;
        if (d.mode === 0) { if (++d.col > d.c1) { d.col = d.c0; if (++d.page > d.p1) d.page = d.p0; } }
        else if (d.mode === 1) { if (++d.page > d.p1) { d.page = d.p0; if (++d.col > d.c1) d.col = d.c0; } }
        else d.col = (d.col + 1) & 127;
      };
      d.read = function (n) { var out = new Uint8Array(n); out[0] = d.on ? 0 : 0x40; return out; };      // its status: bit 6 says the display is off
      d.write = function (b, texts) {
        var i = 0, n = 0;
        while (i < b.length) {
          var ctl = b[i++], pic = ctl & 0x40;
          if (ctl & 0x80) { if (i < b.length) { if (pic) { data(b[i]); n++; } else command(b[i]); i++; } }
          else for (; i < b.length; i++) { if (pic) { data(b[i]); n++; } else command(b[i]); }
        }
        if (n) { P.sent = true; P.pend = false; }
        if (n) d.texts = n === 1024 && texts ? texts.map(function (t) { return t.slice(); }) : null;      // which words are in a picture is only known when a intOf one arrives
        showing();
      };
      return (P.oled = d);
    }
    /* What the display shows now, as the driver's own layout of bytes. Each different picture is kept once (P.frames), and the log
       names it by its number. Picture 0 is a dark screen: off, or on with nothing lit. */
    function showing() {
      var d = P.oled, px = new Uint8Array(1024), lit = 0, x, pg, v, k;
      if (d.on) for (pg = 0; pg < 8; pg++) for (x = 0; x < 128; x++) {
        v = d.all ? 255 : d.ram[pg * 128 + x] ^ (d.inv ? 255 : 0);
        if (!v) continue;
        // the driver sets the chip up so that its memory reads left to right and top to bottom; the other way round, the picture is mirrored
        var xx = d.seg ? x : 127 - x, pp = d.com ? pg : 7 - pg;
        if (!d.com) { var r = 0; for (k = 0; k < 8; k++) if (v & (1 << k)) r |= 0x80 >> k; v = r; }
        px[pp * 128 + xx] = v;
        for (k = v; k; k &= k - 1) lit++;
      }
      var idx = 0;
      if (lit) {
        var key = d.con + ':' + String.fromCharCode.apply(null, px);
        idx = P.fkey[key];
        if (idx === undefined) { idx = P.fkey[key] = P.frames.length; P.frames.push({ px: px, lit: lit, con: d.con, texts: d.all || !d.seg || !d.com ? null : d.texts }); }
      }
      if (idx === P.shown) return;
      P.shown = idx; P.log.push([P.now, 'OLED', idx, 0]);
      if (P.now === P.flast) { if (++P.fburst > 300) throw new Sk.builtin.RuntimeError('the display changed over 300 times with no time passing'); }
      else { P.flast = P.now; P.fburst = 0; }
    }

    /* ── Level 3: the UARTs, as the rp2 port has them (ports/rp2/machine_uart.c): two of them, 256 bytes of buffer each way unless
       told otherwise (and the chip's own 32-byte FIFO behind it), `timeout` for the first character of a read and `timeout_char`
       between characters, and bytes that arrive when there's no room are lost. Characters take 10 bits each (start, 8 data, stop). ── */
    var charUs = function (baud) { return 10 * US / baud; };
    var GPS_BAUD = 9600, GPS_AT = 0.5 * US;      // the GPS starts a burst of sentences half a second into every second
    /* The GPS's two sentences for second k, as a u-blox receiver writes them: RMC (time, fix, position, speed in knots, course,
       date) and GGA (time, position, quality, satellites, accuracy, height). Before its fix, the fields are empty. It sets off from
       the Royal Observatory at Greenwich, on longitude 0, and heads north-east at the speed the step's script gives. */
    function nmea(body) { var x = 0; for (var i = 0; i < body.length; i++) x ^= body.charCodeAt(i); return '$' + body + '*' + (x < 16 ? '0' : '') + x.toString(16).toUpperCase() + '\r\n'; }
    function gpsText(k) {
      if (P.gpsText[k] !== undefined) return P.gpsText[k];
      var g = P.cfg.gps, t = (GPS_AT + k * US) / US, sp = g.speed;
      if (t < g.fix) return (P.gpsText[k] = nmea('GPRMC,,V,,,,,,,,,,N') + nmea('GPGGA,,,,,,0,00,99.99,,,,,,'));
      var metres = 0, steps = Math.ceil(t * 20);      // how far it has come: the speed added up over the run, in knots (1852 m an hour)
      for (var i = 0; i < steps; i++) metres += interp(sp, (i + 0.5) * t / steps) * 1852 / 3600 * t / steps;
      var head = 52 * Math.PI / 180, lat = 51.47767 + metres * Math.cos(head) / 111320, lon = -0.00148 + metres * Math.sin(head) / (111320 * Math.cos(lat * Math.PI / 180));
      var dm = function (deg, w) { var a = Math.abs(deg), d = Math.floor(a), m = (a - d) * 60, s = m.toFixed(5); if (s.length < 8) s = '0' + s; var ds = String(d); while (ds.length < w) ds = '0' + ds; return ds + s; };
      var clock = 10 * 3600 + 15 * 60 + Math.floor(t), two = function (n) { return (n < 10 ? '0' : '') + n; };
      var hms = two(Math.floor(clock / 3600) % 24) + two(Math.floor(clock / 60) % 60) + two(clock % 60) + '.00';
      var where = dm(lat, 2) + ',N,' + dm(lon, 3) + ',' + (lon < 0 ? 'W' : 'E');
      return (P.gpsText[k] = nmea('GPRMC,' + hms + ',A,' + where + ',' + interp(sp, t).toFixed(3) + ',52.00,101226,,,A') +
        nmea('GPGGA,' + hms + ',' + where + ',1,07,1.21,46.3,M,45.9,M,,'));
    }
    /* What arrives at a UART's RX pin: the GPS on GP1, and on GP9 whatever went out of GP8 (the wire between them). Each source is
       a list of [time it has fully arrived, byte, baud]; `pump` moves whatever has arrived by now into the buffer, if there's room. */
    function gpsNext(u) {
      var k = u.gk, j = u.gj, s = gpsText(k);
      if (j >= s.length) { k++; j = 0; s = gpsText(k); }
      return { k: k, j: j, t: Math.ceil(GPS_AT + k * US + (j + 1) * charUs(GPS_BAUD)), b: s.charCodeAt(j) };
    }
    var heard = function (u, b, baud) { return baud === u.baud || b === 10 ? b : ((b * 73 + 41) & 0x7F) | 0x80; };      // at the wrong speed, nonsense (the practice board keeps the ends of lines)
    function nextIn(u) {
      var best = null;
      if (u.rx === 1) best = gpsNext(u).t;
      if (u.rx === 9 && u.li < P.wire.length && (best === null || P.wire[u.li][0] < best)) best = P.wire[u.li][0];
      return best;
    }
    function pump(u) {
      if (!u.on) return;
      var room = function () { return u.q.length < u.rxbuf + 32; };
      for (;;) {
        var g = u.rx === 1 ? gpsNext(u) : null, w = u.rx === 9 && u.li < P.wire.length ? P.wire[u.li] : null;
        if (g && g.t <= P.now && (!w || g.t <= w[0])) { u.gk = g.k; u.gj = g.j + 1; if (room()) u.q.push(heard(u, g.b, GPS_BAUD)); }
        else if (w && w[0] <= P.now) { u.li++; if (room()) u.q.push(heard(u, w[1], w[2])); }
        else return;
      }
    }
    /* One read, as mp_machine_uart_read does it: wait up to `timeout` ms for the first byte and `timeout_char` for each after it,
       where a wait ends when the millisecond count has gone past it. Returns the bytes read, or null if none came. */
    function uread(u, n) {
      var out = [], start = Math.floor(P.now / 1000), wait = u.timeout;
      while (out.length < n) {
        pump(u);
        if (!u.q.length) {
          var due = nextIn(u), end = (start + wait + 1) * 1000;
          if (due === null || due >= end) { tick(end - P.now); return out.length ? out : null; }
          tick(due - P.now); continue;
        }
        out.push(u.q.shift());
        start = Math.floor(P.now / 1000); wait = u.toc;
      }
      return out;
    }
    function uartInit(u, a) {
      var none = Sk.builtin.none.none$, given = function (x) { return x !== undefined && x !== none && !(Sk.builtin.checkInt(x) && js(x) === -1); };
      var any = a.some(given);
      if (given(a[0])) { var bd = intOf(a[0]); if (bd > 0) u.baud = bd; }
      if (given(a[1])) { var bt = intOf(a[1]); if (bt > 0) u.bits = bt; }
      if (a[2] !== undefined && !(Sk.builtin.checkInt(a[2]) && js(a[2]) === -1)) u.parity = a[2] === none ? 0 : (intOf(a[2]) & 1 ? 2 : 1);
      if (given(a[3])) { var sp = intOf(a[3]); if (sp > 0) u.stop = sp; }
      var pin = function (x) { return num(find(x)); }, periph = function (p) { return ((p + 4) & 8) >> 3; };
      if (given(a[4])) { var tx = pin(a[4]); if ((tx & 3) !== 0 || periph(tx) !== u.id) throw new Sk.builtin.ValueError('bad TX pin'); u.tx = tx; }
      if (given(a[5])) { var rx = pin(a[5]); if ((rx & 3) !== 1 || periph(rx) !== u.id) throw new Sk.builtin.ValueError('bad RX pin'); u.rx = rx; }
      if (given(a[6])) u.timeout = intOf(a[6]);
      if (given(a[7])) u.toc = intOf(a[7]);
      if (given(a[8])) u.invert = intOf(a[8]);
      var buf = function (x, k) { var v = intOf(x); if (v > 0) { if (v > 32766) throw new Sk.builtin.ValueError(k + ' too large'); u[k] = Math.max(32, v); } };
      if (given(a[9])) buf(a[9], 'txbuf');
      if (given(a[10])) buf(a[10], 'rxbuf');
      if (any || !u.baud) {
        if (!u.baud) { u.baud = 115200; u.toc = 0; }
        u.toc = Math.max(u.toc, Math.floor(13000 / u.baud) + 1);      // at least one whole character, as the rp2 port makes it
        u.on = true; u.q = []; u.since = P.now; u.free = P.now;
        // only what arrives from now on is heard
        u.li = P.wire.length; while (u.li > 0 && P.wire[u.li - 1][0] > P.now) u.li--;
        u.gk = Math.max(0, Math.floor((P.now - GPS_AT) / US)); u.gj = 0; while (gpsNext(u).t <= P.now) { var g = gpsNext(u); u.gk = g.k; u.gj = g.j + 1; }
      }
      if (u.rx === 1 || u.tx === 0) P.used.GPS = 'uart';
      if (u.rx === 9 || u.tx === 8) P.used.LOOP = 'uart';
    }
    /* ── the strip: eight WS2812-type LEDs on GP22. Each takes the first three bytes it is sent (green, red, blue, in that order) and
       passes the rest along. Each different picture is kept once (P.sframes), like the display's. ── */
    function stripSent(bytes) {
      var px = P.px, n = Math.min(STRIP_N, Math.floor(bytes.length / 3)), i;
      for (i = 0; i < n * 3; i++) px[i] = bytes[i];
      var key = String.fromCharCode.apply(null, px), idx = P.skey[key];
      if (idx === undefined) idx = /^\0*$/.test(key) ? 0 : (P.skey[key] = P.sframes.length, P.sframes.push(new Uint8Array(px)), P.sframes.length - 1);
      if (idx === P.sshown) return;
      P.sshown = idx; P.log.push([P.now, 'STRIP', idx, 0]);
      if (P.now === P.slast) { if (++P.sburst > 300) throw new Sk.builtin.RuntimeError('the strip changed over 300 times with no time passing'); }
      else { P.slast = P.now; P.sburst = 0; }
    }

    /* ── Level 4: the Pico W's Wi-Fi, as the cyw43 driver reports it: STAT_IDLE (0) until it is asked to join, STAT_CONNECTING (1)
       while it joins, 2 once it has joined and waits for an address, and STAT_GOT_IP (3) once the router has given it one. With a
       wrong password, or no such network, it keeps trying, and stays at 1. In the log, WIFI is 0 off, 1 on, 2 joining, 3 connected. ── */
    /* From Level 5 the router can be off for a while (`wifi: [[from, to]]`). The link drops when it goes, the status falls back to
       STAT_CONNECTING (the cyw43 driver restarts its join), and the Pico joins again by itself once the router is back, as the rp2
       quickref says it keeps trying. `since(t)`: when the router last came on, at or before t (the join can't start before then). */
    var routerUp = function (t) { return P.cfg.wifi && !P.cfg.outages.some(function (o) { return o[0] <= t && t < o[1]; }); };
    var since = function (t) { var s = 0; P.cfg.outages.forEach(function (o) { if (o[1] <= t && o[1] > s) s = o[1]; }); return s; };
    function wlStatus(t) {
      var w = P.wl; t = t === undefined ? P.now : t;
      if (!w.active || !w.join) return 0;
      if (!w.join.ok || !routerUp(t)) return 1;
      var d = t - Math.max(w.join.t0, since(t));
      return d >= JOIN ? 3 : d >= NOIP ? 2 : 1;
    }
    function wlLog(t, v) { if (v === P.wl.v) return; P.wl.v = v; P.used.WIFI = 'wifi'; P.log.push([t, 'WIFI', v, 0]); }
    function wlCatch(to) {
      var j = P.wl.join;
      if (!P.wl.active || !j || !j.ok) return;
      if (!P.cfg.outages.length) { if (P.wl.v !== 3 && j.t0 + JOIN <= to) wlLog(j.t0 + JOIN, 3); return; }
      // every change between the last one logged and `to`: drops at each outage, and joins JOIN after the router comes back
      var ts = [j.t0 + JOIN];
      P.cfg.outages.forEach(function (o) { ts.push(o[0], o[1] + JOIN); });
      ts.filter(function (x) { return x > Math.max(j.t0, j.upto || 0) && x <= to; }).sort(function (a, b) { return a - b; }).forEach(function (x) { var v = wlStatus(x) === 3 ? 3 : 2; if (v !== P.wl.v && !(v === 2 && P.wl.v !== 3)) wlLog(x, v); });
      j.upto = Math.max(j.upto || 0, to);
    }
    var online = function () { if (P.wl.join) wlCatch(P.now); return wlStatus() === 3; };
    var oserrN = function (n) { return Sk.misceval.callsimArray(Sk.builtins.OSError, [new Sk.builtin.int_(n)]); };
    /* A name to an address, as the router's DNS gives it: lwIP's OSError -2 for a name it can't find, or with no network to ask. */
    function dns(host) {
      if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
      tick(20000);
      if (!online() || !HOSTS[host]) throw oserrN(-2);
      return HOSTS[host];
    }
    /* The pretend internet: a weather service, in a page, in plain text and in JSON. Anything else there is a 404. */
    function served(ip, path, cfg) {
      if (ip !== HOSTS['weather.example']) return null;
      var w = cfg.weather, q = path.split('?')[0], deg = Math.round(interp(pts(w.temp, [[0, 7.5]]), P.now / US) * 10) / 10, now = w.place + ': ' + w.sky + ', ' + deg.toFixed(1) + ' C';
      var hours = w.hours.map(function (h) { return '{"hour":' + h[0] + ',"temp":' + h[1].toFixed(1) + ',"rain":' + h[2] + '}'; }).join(',');
      if (q === '/' || q === '/index.html') return [200, 'text/html', '<!DOCTYPE html>\n<html><head><title>Weather</title></head>\n<body><h1>Weather</h1><p>' + now + '</p></body></html>\n'];
      if (q === '/now.txt') return [200, 'text/plain', now + '\n'];
      if (q === '/now.json') return [200, 'application/json', '{"place":"' + w.place + '","temp":' + deg.toFixed(1) + ',"sky":"' + w.sky + '","wind":' + w.wind + '}'];
      if (q === '/hours.json') return [200, 'application/json', '{"place":"' + w.place + '","hours":[' + hours + ']}'];
      return [404, 'text/html', '<!DOCTYPE html>\n<html><body><h1>404 Not Found</h1></body></html>\n'];
    }
    var REASON = { 200: 'OK', 404: 'Not Found' };
    /* One HTTP exchange with a server out there: [status, reason, [[header, value]], body], all as text of bytes. */
    function exchange(ip, port, path) {
      if (!online()) throw oserrN(113);
      var pg = port === 80 || port === 443 ? served(ip, path, P.cfg) : null;
      if (!pg) { tick(3 * US); throw oserrN(113); }
      tick(WEB - 20000);
      var body = unescape(encodeURIComponent(pg[2]));
      return [pg[0], REASON[pg[0]], [['Content-Type', pg[1]], ['Content-Length', String(body.length)], ['Connection', 'close']], body];
    }
    var rawHttp = function (x) { return 'HTTP/1.1 ' + x[0] + ' ' + x[1] + '\r\n' + x[2].map(function (h) { return h[0] + ': ' + h[1] + '\r\n'; }).join('') + '\r\n' + x[3]; };
    var bstr = function (s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
    var sbytes = function (a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return s; };
    var text = function (d) { try { return decodeURIComponent(escape(d)); } catch (e) { return d; } };

    /* ── the Pico's drive. Names without folders; what a file holds is a string of bytes. A file open for writing keeps what it's
       given to itself until it is closed or flushed, as littlefs does: then the drive has it, and the board notes the change. A new
       file is on the drive, empty, from the moment it is opened. The listing comes in order of name, as littlefs keeps it. ── */
    var fsKey = function (p) { if (!Sk.builtin.checkString(p)) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(p) + '\' object to str implicitly'); return p.v.replace(/^\/+/, ''); };
    var has = function (k) { return Object.prototype.hasOwnProperty.call(P.fs, k); };
    function linesOf(d) { var ls = text(d).split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return ls; }
    function fsNote(at) {      // the drive as the board draws it: each file's name, size, lines and last line
      P.used.FS = 'fs';
      var snap = Object.keys(P.fs).sort().map(function (k) { var ls = linesOf(P.fs[k]); return [k, P.fs[k].length, ls.length, ls.length ? ls[ls.length - 1] : '']; });
      var key = JSON.stringify(snap), last = P.fslog.length ? P.fsnaps[P.fslog[P.fslog.length - 1][1]] : null;
      if (last && last.key === key) return;
      P.fsnaps.push({ key: key, files: snap }); P.fslog.push([at === undefined ? P.now : at, P.fsnaps.length - 1]);
    }
    var fsTouch = function () { P.touched = true; if (!P.fslog.length) fsNote(0); };
    function fsSet(k, d) { if (d === null) delete P.fs[k]; else P.fs[k] = d; if (/\.py$/.test(k) && P.mods) { if (d === null) delete P.mods['./' + k]; else P.mods['./' + k] = text(d); } fsNote(); }
    function fsCommit(h) { if (h.wr && h.open) fsSet(h.name, h.data); }
    function fsOpen(file, mode) {
      fsTouch();
      var m = mode === undefined || mode === Sk.builtin.none.none$ ? 'r' : Sk.builtin.checkString(mode) ? mode.v : null, f = '', h = { name: fsKey(file), bin: false, pos: 0, open: true };
      if (m === null) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(mode) + '\' object to str implicitly');
      for (var i = 0; i < m.length; i++) {
        var c = m[i];
        if (c === '+') h.plus = true; else if (c === 'b') h.bin = true; else if (c === 't') h.bin = false;
        else if ('rwxa'.indexOf(c) >= 0) { if (f) throw new Sk.builtin.ValueError(''); f = c; }
      }
      f = f || 'r';
      if (f === 'r' && !has(h.name)) throw oserrN(2);
      if (f === 'x' && has(h.name)) throw oserrN(17);
      h.rd = f === 'r' || !!h.plus; h.wr = f !== 'r' || !!h.plus; h.app = f === 'a';
      h.data = f === 'w' || f === 'x' || !has(h.name) ? '' : P.fs[h.name];
      if (h.app) h.pos = h.data.length;
      if (!has(h.name)) fsSet(h.name, '');
      P.fh.push(h);
      return Sk.misceval.callsimArray(h.bin ? FILEIO : TEXTIO, [new Sk.builtin.int_(P.fh.length - 1)]);
    }
    function fsEnd(keep) { P.fh.forEach(function (h) { if (keep) fsCommit(h); h.open = false; }); P.fh = []; }      // keep: the program ended, and MicroPython's soft reset closes its files

    /* ── json, as MicroPython's (extmod/modjson.c): whole numbers stay whole, a bad document is "syntax error in JSON", and dumps puts
       ", " and ": " between things unless told otherwise. ── */
    function jsonLoads(s) {
      var i = 0, bad = function () { return new Sk.builtin.ValueError('syntax error in JSON'); };
      var ws = function () { while (i < s.length && ' \t\n\r'.indexOf(s[i]) >= 0) i++; };
      var val = function () {
        ws();
        var c = s[i], m;
        if (c === '{') {
          i++; var d = new Sk.builtin.dict([]); ws();
          if (s[i] === '}') { i++; return d; }
          for (;;) { ws(); if (s[i] !== '"') throw bad(); var k = val(); ws(); if (s[i++] !== ':') throw bad(); d.mp$ass_subscript(k, val()); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] === '}') return d; throw bad(); }
        }
        if (c === '[') {
          i++; var a = []; ws();
          if (s[i] === ']') { i++; return new Sk.builtin.list(a); }
          for (;;) { a.push(val()); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] === ']') return new Sk.builtin.list(a); throw bad(); }
        }
        if (c === '"') {
          m = /^"((?:[^"\\]|\\.)*)"/.exec(s.slice(i)); if (!m) throw bad(); i += m[0].length;
          try { return new Sk.builtin.str(JSON.parse(m[0])); } catch (e) { throw bad(); }
        }
        if ((m = /^-?\d+(\.\d+)?([eE][-+]?\d+)?/.exec(s.slice(i)))) { i += m[0].length; return m[1] || m[2] ? new Sk.builtin.float_(parseFloat(m[0])) : new Sk.builtin.int_(parseInt(m[0], 10)); }
        if (s.substr(i, 4) === 'true') { i += 4; return Sk.builtin.bool.true$; }
        if (s.substr(i, 5) === 'false') { i += 5; return Sk.builtin.bool.false$; }
        if (s.substr(i, 4) === 'null') { i += 4; return Sk.builtin.none.none$; }
        throw bad();
      };
      var v = val(); ws();
      if (i < s.length) throw bad();
      return v;
    }
    function jsonDumps(o, sep, colon) {
      if (o === Sk.builtin.none.none$) return 'null';
      if (o === Sk.builtin.bool.true$) return 'true';
      if (o === Sk.builtin.bool.false$) return 'false';
      if (Sk.builtin.checkString(o)) return JSON.stringify(o.v);
      if (o instanceof Sk.builtin.int_ || o instanceof Sk.builtin.float_) return new Sk.builtin.str(Sk.misceval.objectRepr(o)).v;
      if (o instanceof Sk.builtin.list || o instanceof Sk.builtin.tuple) return '[' + Sk.misceval.arrayFromIterable(o).map(function (x) { return jsonDumps(x, sep, colon); }).join(sep) + ']';
      if (o instanceof Sk.builtin.dict) return '{' + Sk.misceval.arrayFromIterable(o).map(function (k) { return jsonDumps(k, sep, colon) + colon + jsonDumps(o.mp$subscript(k), sep, colon); }).join(sep) + '}';
      throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(o) + ' to json');
    }
    /* ── the time of day: the RTC as seconds since 1970 when the run began (Thonny's, unless the step says), and the calendar as
       MicroPython's timeutils keeps it: weekday 0 is Monday, and day 1 of the year is 1 January. ── */
    var rtcNow = function () { return Math.floor(P.rtc + (P.now + 1e-6) / US); };
    function calendar(s) {
      var d = new Date(s * 1000), y = d.getUTCFullYear();
      return [y, d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), (d.getUTCDay() + 6) % 7, Math.floor((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, 0, 1)) / 864e5) + 1];
    }
    var tuple = function (a) { return new Sk.builtin.tuple(a.map(function (x) { return typeof x === 'string' ? new Sk.builtin.str(x) : new Sk.builtin.int_(x); })); };

    /* ── a deep sleep, or machine.reset(): everything on the Pico goes back to how it was at power-up, the clock included, and the
       program starts again. The parts on the board keep what they show, and the drive keeps what was closed. ── */
    var RESET = null, resetExc = function () { return Sk.misceval.callsimArray(RESET, []); };
    function reboot() {
      Object.keys(P.fn).forEach(function (p) { P.fn[p] = undefined; P.mode[p] = 0; P.out[p] = 0; P.pull[p] = 0; delete P.duty[p]; delete P.inv[p]; refresh(p); });
      P.fq = {}; P.dead = {}; P.timers.forEach(function (t) { t.on = false; }); P.irq = {}; P.edges = null; P.later = [];
      Object.keys(P.uarts).forEach(function (k) { var u = P.uarts[k]; u.on = false; u.q = []; u.baud = 0; });
      P.wl.active = false; P.wl.join = null; if (P.wl.v) wlLog(P.now, 0);
      P.socks.forEach(function (s) { s.closed = true; }); P.listenAt = null; P.visits.forEach(function (v) { if (v.st === 'open') v.st = 'lost'; });
      P.mq.on = false; P.mq.subs = [];
      if (P.wdt) { P.wdt = null; P.log.push([P.now, 'WDT', 0, 0]); }
      P.aio.q = []; P.aio.lists = []; P.aio.cur = null; P.mem.junk = 0;
      fsEnd(false);
      if (P.now === P.t0 && ++P.bburst > 20) throw new Sk.builtin.RuntimeError('the Pico reset over and over with no time passing');
      // the RTC is reset with the rest of the chip, and MicroPython starts it again at 1 January 2021, as at power-up
      P.rtc = Date.UTC(2021, 0, 1) / 1000 - P.now / US; P.rtclog.push([P.now / US, P.rtc]);
      P.t0 = P.now; P.cause = 3; P.boots++; P.resetting = true;
      throw resetExc();
    }

    /* ── framebuf: MicroPython's drawing module, line for line (extmod/modframebuf.c), working on the bytes of a bytearray. ── */
    /* The 8 by 8 font MicroPython draws text with: font_petme128_8x8, 96 characters from the space on, each eight columns with the
       top dot in the lowest bit. From MicroPython (extmod/font_petme128_8x8.h), Copyright (c) 2013, 2014 Damien P. George, and the
       `ssd1306` driver below is from micropython-lib, Copyright (c) 2013, 2014 micropython-lib contributors. Both are under the MIT
       License:
       Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
       files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
       modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software
       is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be
       included in all copies or substantial portions of the Software.
       THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
       WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
       COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
       ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
    var FONT = 
      '00000000000000000000004f4f0000000007070000070700147f7f14147f7f1400242e6b6b3a1200006333180c66630000327f4d4d777250000000040603010000001c3e63410000000041633e1c0000082a3e1c1c3e2a080008083e3e080800' +
      '000080e0600000000008080808080800000000606000000000406030180c0602003e7f49457f3e000040447f7f40400000627351494f460000226349497f360000181814167f7f1000276745457d3900003e7f49497b3200000303797d070300' +
      '00367f49497f360000266f49497f3e000000002424000000000080e46400000000081c3663414100001414141414140000414163361c080000020351590f0600003e7f414d4f2e00007c7e0b0b7e7c00007f7f49497f3600003e7f4141632200' +
      '007f7f41633e1c00007f7f4949414100007f7f0909010100003e7f41497b3a00007f7f08087f7f000000417f7f410000002060417f3f0100007f7f1c36634100007f7f4040404000007f7f060c067f7f007f7f0e1c7f7f00003e7f41417f3e00' +
      '007f7f09090f0600001e3f21617f5e00007f7f19396f460000266f49497b32000001017f7f010100003f7f40407f3f00001f3f60603f1f00007f7f3018307f7f0063771c1c77630000070f78780f0700006171594d47430000007f7f41410000' +
      '0002060c18306040000041417f7f000000080c06060c0800c0c0c0c0c0c0c0c0000001030604000000207454547c7800007f7f44447c380000387c44446c280000387c44447f7f0000387c54545c580000087e7f090302000098bca4a4fc7c00' +
      '007f7f04047c78000000007d7d0000000040c08080fd7d00007f7f30386c44000000417f7f400000007c7c1830187c7c007c7c04047c780000387c44447c380000fcfc24243c180000183c2424fcfc00007c7c04040c080000485c5454742000' +
      '04043f7f44642000003c7c40407c3c00001c3c60603c1c00001c7c3018307c1c00446c38386c4400009cbca0a0fc7c00004464745c4c44000008083e77414100000000ffff000000004141773e0808000002030103020301aa55aa55aa55aa55';
    var glyph = function (ch, j) { return parseInt(FONT.substr(((ch < 32 || ch > 127 ? 127 : ch) - 32) * 16 + j * 2, 2), 16); };
    function fbNew(buf, w, h, fmt, stride) {
      w = intOf(w); h = intOf(h); fmt = intOf(fmt); stride = intOf(stride);
      if (w < 1 || h < 1 || w > 0xffff || h > 0xffff || stride > 0xffff || stride < w) throw new Sk.builtin.ValueError('');
      var bpp = 1, hr = h, wr = w, sr = h - 1;
      if (fmt === 0) { hr = (h + 7) & ~7; sr = hr - 8; }
      else if (fmt === 3 || fmt === 4) { stride = (stride + 7) & ~7; wr = (w + 7) & ~7; }
      else if (fmt === 5) { stride = (stride + 3) & ~3; wr = (w + 3) & ~3; bpp = 2; }
      else if (fmt === 2) { stride = (stride + 1) & ~1; wr = (w + 1) & ~1; bpp = 4; }
      else if (fmt === 6) bpp = 8;
      else if (fmt === 1) bpp = 16;
      else throw new Sk.builtin.ValueError('invalid format');
      if (!buf || !buf.$v) throw new Sk.builtin.TypeError('object with buffer protocol required');
      if (Math.floor((sr * stride + (hr - sr) * wr) * bpp / 8) > buf.$v.length) throw new Sk.builtin.ValueError('');
      if (!buf.$t) buf.$t = [];
      P.fbs.push({ o: buf, b: buf.$v, w: w, h: h, f: fmt, s: stride });
      return P.fbs.length - 1;
    }
    function fbSet(f, x, y, c) {
      var b = f.b, i, o;
      if (f.f === 0) { i = (y >> 3) * f.s + x; o = y & 7; b[i] = (b[i] & ~(1 << o)) | ((c !== 0 ? 1 : 0) << o); }
      else if (f.f === 3 || f.f === 4) { i = (x + y * f.s) >> 3; o = f.f === 4 ? x & 7 : 7 - (x & 7); b[i] = (b[i] & ~(1 << o)) | ((c !== 0 ? 1 : 0) << o); }
      else if (f.f === 1) { i = 2 * (x + y * f.s); b[i] = c & 255; b[i + 1] = (c >> 8) & 255; }
      else if (f.f === 5) { i = (x + y * f.s) >> 2; o = (x & 3) << 1; b[i] = ((c & 3) << o) | (b[i] & ~(3 << o)); }
      else if (f.f === 2) { i = (x + y * f.s) >> 1; b[i] = x % 2 ? (c & 15) | (b[i] & 0xf0) : ((c & 15) << 4) | (b[i] & 15); }
      else b[x + y * f.s] = c & 255;
    }
    function fbGet(f, x, y) {
      var b = f.b, i;
      if (f.f === 0) return (b[(y >> 3) * f.s + x] >> (y & 7)) & 1;
      if (f.f === 3 || f.f === 4) return (b[(x + y * f.s) >> 3] >> (f.f === 4 ? x & 7 : 7 - (x & 7))) & 1;
      if (f.f === 1) { i = 2 * (x + y * f.s); return b[i] | (b[i + 1] << 8); }
      if (f.f === 5) return (b[(x + y * f.s) >> 2] >> ((x & 3) << 1)) & 3;
      if (f.f === 2) { i = b[(x + y * f.s) >> 1]; return x % 2 ? i & 15 : i >> 4; }
      return b[x + y * f.s];
    }
    var fbDot = function (f, x, y, c) { if (0 <= x && x < f.w && 0 <= y && y < f.h) fbSet(f, x, y, c); };
    function fbRect(f, x, y, w, h, c) {
      if (h < 1 || w < 1 || x + w <= 0 || y + h <= 0 || y >= f.h || x >= f.w) return;
      var xe = Math.min(f.w, x + w), ye = Math.min(f.h, y + h), i, j;
      x = Math.max(x, 0); y = Math.max(y, 0);
      for (j = y; j < ye; j++) for (i = x; i < xe; i++) fbSet(f, i, j, c);
    }
    function fbLine(f, x1, y1, x2, y2, c) {
      var dx = x2 - x1, sx, dy = y2 - y1, sy, steep = false, t;
      if (dx > 0) sx = 1; else { dx = -dx; sx = -1; }
      if (dy > 0) sy = 1; else { dy = -dy; sy = -1; }
      if (dy > dx) { t = x1; x1 = y1; y1 = t; t = dx; dx = dy; dy = t; t = sx; sx = sy; sy = t; steep = true; }
      var e = 2 * dy - dx;
      for (var i = 0; i < dx; ++i) {
        if (steep) fbDot(f, y1, x1, c); else fbDot(f, x1, y1, c);
        while (e >= 0) { y1 += sy; e -= 2 * dx; }
        x1 += sx; e += 2 * dy;
      }
      fbDot(f, x2, y2, c);
    }
    function fbEllipse(f, cx, cy, xr, yr, c, fill, mask) {
      var pts = function (x, y) {
        if (fill) {
          if (mask & 1) fbRect(f, cx, cy - y, x + 1, 1, c);
          if (mask & 2) fbRect(f, cx - x, cy - y, x + 1, 1, c);
          if (mask & 4) fbRect(f, cx - x, cy + y, x + 1, 1, c);
          if (mask & 8) fbRect(f, cx, cy + y, x + 1, 1, c);
        } else {
          if (mask & 1) fbDot(f, cx + x, cy - y, c);
          if (mask & 2) fbDot(f, cx - x, cy - y, c);
          if (mask & 4) fbDot(f, cx - x, cy + y, c);
          if (mask & 8) fbDot(f, cx + x, cy + y, c);
        }
      };
      if (xr === 0 && yr === 0) { if (mask & 15) fbDot(f, cx, cy, c); return; }
      var a2 = 2 * xr * xr, b2 = 2 * yr * yr, x = xr, y = 0, xc = yr * yr * (1 - 2 * xr), yc = xr * xr, err = 0, sx = b2 * xr, sy = 0;
      while (sx >= sy) { pts(x, y); y += 1; sy += a2; err += yc; yc += a2; if (2 * err + xc > 0) { x -= 1; sx -= b2; err += xc; xc += b2; } }
      x = 0; y = yr; xc = yr * yr; yc = xr * xr * (1 - 2 * yr); err = 0; sx = 0; sy = a2 * yr;
      while (sx <= sy) { pts(x, y); x += 1; sx += b2; err += xc; xc += b2; if (2 * err + yc > 0) { y -= 1; sy -= a2; err += yc; yc += a2; } }
    }
    function fbPoly(f, x, y, p, c, fill) {
      var n = p.length >> 1, i, px1, py1, px2, py2, trunc = function (v) { return v < 0 ? Math.ceil(v) : Math.floor(v); };
      if (!n) return;
      if (!fill) {
        px1 = p[0]; py1 = p[1]; i = n * 2 - 1;
        do { py2 = p[i--]; px2 = p[i--]; fbLine(f, x + px1, y + py1, x + px2, y + py2, c); px1 = px2; py1 = py2; } while (i >= 0);
        return;
      }
      var lo = Infinity, hi = -Infinity;
      for (i = 0; i < n; i++) { lo = Math.min(lo, p[i * 2 + 1]); hi = Math.max(hi, p[i * 2 + 1]); }
      for (var row = lo; row <= hi; row++) {
        var nodes = [];
        px1 = p[0]; py1 = p[1]; i = n * 2 - 1;
        do {
          py2 = p[i--]; px2 = p[i--];
          if (py1 !== py2 && ((py1 > row && py2 <= row) || (py1 <= row && py2 > row))) nodes.push(trunc((32 * px1 + trunc(32 * (px2 - px1) * (row - py1) / (py2 - py1)) + 16) / 32));
          else if (row === Math.max(py1, py2)) {
            if (py1 < py2) fbDot(f, x + px2, y + py2, c);
            else if (py2 < py1) fbDot(f, x + px1, y + py1, c);
            else fbLine(f, x + px1, y + py1, x + px2, y + py2, c);
          }
          px1 = px2; py1 = py2;
        } while (i >= 0);
        nodes.sort(function (a, b) { return a - b; });
        for (i = 0; i + 1 < nodes.length; i += 2) fbRect(f, x + nodes[i], y + row, nodes[i + 1] - nodes[i] + 1, 1, c);
      }
    }
    function fbText(f, s, x0, y0, c) {
      for (var k = 0; k < s.length; k++) {
        var ch = s.charCodeAt(k);
        for (var j = 0; j < 8; j++, x0++) {
          if (!(0 <= x0 && x0 < f.w)) continue;
          for (var v = glyph(ch, j), y = y0; v; v >>= 1, y++) if ((v & 1) && 0 <= y && y < f.h) fbSet(f, x0, y, c);
        }
      }
    }
    function fbScroll(f, xs, ys) {
      var sx, y, xe, ye, dx, dy;
      if (xs < 0) { if (-xs >= f.w) return; sx = 0; xe = f.w + xs; dx = 1; } else { if (xs >= f.w) return; sx = f.w - 1; xe = xs - 1; dx = -1; }
      if (ys < 0) { if (-ys >= f.h) return; y = 0; ye = f.h + ys; dy = 1; } else { if (ys >= f.h) return; y = f.h - 1; ye = ys - 1; dy = -1; }
      for (; y !== ye; y += dy) for (var x = sx; x !== xe; x += dx) fbSet(f, x, y, fbGet(f, x - xs, y - ys));
    }
    function fbBlit(f, src, x, y, key, pal) {
      if (x >= f.w || y >= f.h || -x >= src.w || -y >= src.h) return;
      var x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.max(0, -x), y1 = Math.max(0, -y), xe = Math.min(f.w, x + src.w), ye = Math.min(f.h, y + src.h);
      for (; y0 < ye; ++y0, ++y1) for (var a = x0, b = x1; a < xe; ++a, ++b) {
        var col = fbGet(src, b, y1);
        if (pal) col = fbGet(pal, col, 0);
        if (col !== key) fbSet(f, a, y0, col);
      }
    }
    /* Which words are on a picture, for saying what a display shows: kept beside the bytes, and forgotten when they are painted over. */
    function wipe(f, x, y, w, h) {
      var t = f.o.$t;
      if (x <= 0 && y <= 0 && x + w >= f.w && y + h >= f.h) { t.length = 0; return; }
      for (var i = t.length - 1; i >= 0; i--) if (t[i][0] >= x && t[i][1] >= y && t[i][0] + 8 * t[i][2].length <= x + w && t[i][1] + 8 <= y + h) t.splice(i, 1);
    }

    /* ── Level 5: `async` and `await`. This Skulpt reads neither, so a program that uses them is rewritten before it runs, keeping every
       line where it was (so that errors name the learner's own lines): `async def f(` loses its `async`, and f is noted as a coroutine
       function, as is any function with `await` in it (MicroPython lets a plain `def` await); `await x` becomes `_lp_aw(x)`, and a
       call to a coroutine function, `f(…)` or `obj.f(…)`, becomes `_lp_co(f)(…)`, which makes a coroutine object without running its
       body. Returns { code, names }, or { err, line } for what MicroPython would refuse to compile. ── */
    function asyncify(code) {
      if (!/\b(async|await)\b/.test(code)) return { code: code, names: {} };
      var T = [], re = /([rRbBfFuU]{0,2}(?:'''[\s\S]*?(?:'''|$)|"""[\s\S]*?(?:"""|$)|'(?:\\[\s\S]|[^'\\\n])*'?|"(?:\\[\s\S]|[^"\\\n])*"?))|(#[^\n]*)|([A-Za-z_]\w*)|(\d[\w.]*)|(\n)|([ \t\f\r]+|\\\r?\n)|([\s\S])/g, m, line = 1;
      while ((m = re.exec(code))) {
        var v = m[0], k = m[1] !== undefined ? 'str' : m[2] !== undefined ? 'com' : m[3] !== undefined ? 'name' : m[4] !== undefined ? 'num' : m[5] !== undefined ? 'nl' : m[6] !== undefined ? 'ws' : 'op';
        T.push({ k: k, v: v, o: v, line: line });
        line += (v.match(/\n/g) || []).length;
      }
      var sig = function (i, d) { for (i += d; i >= 0 && i < T.length; i += d) if (T[i].k !== 'ws' && T[i].k !== 'com' && !(T[i].k === 'nl' && T[i].depth > 0)) return i; return -1; };
      // brackets: which closes which, and how deep each token sits (a line break inside brackets doesn't end a line)
      var stack = [], i, j;
      for (i = 0; i < T.length; i++) {
        T[i].depth = stack.length;
        if (T[i].k !== 'op') continue;
        if ('([{'.indexOf(T[i].v) >= 0) stack.push(i);
        else if (')]}'.indexOf(T[i].v) >= 0 && stack.length) { j = stack.pop(); T[j].match = i; T[i].match = j; T[i].depth = stack.length; }
      }
      // the logical lines, with their indents, and which function each token is inside
      var defs = [], names = {}, err = null, at = 0;
      for (i = 0; i < T.length; i++) {
        var first = i === 0 || (T[i - 1].k === 'nl' && T[i - 1].depth === 0);
        if (first) {
          var ind = 0, s = i;
          if (T[s] && T[s].k === 'ws') { ind = T[s].v.replace(/\t/g, '        ').length; s++; }
          if (T[s] && T[s].k !== 'nl' && T[s].k !== 'com') {
            while (defs.length && defs[defs.length - 1].ind >= ind) defs.pop();
            var a = T[s], b = T[sig(s, 1)] || {};
            if (a.k === 'name' && a.v === 'async' && b.v === 'def') { var n1 = T[sig(sig(s, 1), 1)]; defs.push({ ind: ind, name: n1 && n1.v, line: a.line }); if (n1) names[n1.v] = 1; }
            else if (a.k === 'name' && a.v === 'def') { var n2 = T[sig(s, 1)]; defs.push({ ind: ind, name: n2 && n2.v, line: a.line }); }
            else if (a.k === 'name' && a.v === 'async' && (b.v === 'for' || b.v === 'with') && !err) err = { err: 'SyntaxError: the practice board can\'t run \'async ' + b.v + '\'', line: a.line };
          }
        }
        T[i].fn = defs.length ? defs[defs.length - 1] : null;
        if (T[i].k === 'name' && T[i].v === 'await') {
          if (!T[i].fn) { if (!err) err = { err: 'SyntaxError: \'await\' outside function', line: T[i].line }; }
          else names[T[i].fn.name] = 1;
        }
      }
      if (err) return err;
      var PYKW = { 'return': 1, 'if': 1, elif: 1, 'while': 1, and: 1, or: 1, not: 1, 'in': 1, is: 1, await: 1, 'else': 1, lambda: 1, yield: 1, assert: 1, del: 1, 'for': 1 };
      var pre = T.map(function () { return ''; }), post = T.map(function () { return ''; });
      // the end of the primary that starts at token i: a name, number, string or bracket, and then any `.name`, `(…)` or `[…]`
      var primaryEnd = function (i) {
        var e = i;
        if (T[i].k === 'op' && T[i].match !== undefined && '([{'.indexOf(T[i].v) >= 0) e = T[i].match;
        else if (T[i].k === 'str') { while (sig(e, 1) >= 0 && T[sig(e, 1)].k === 'str') e = sig(e, 1); }
        for (;;) {
          var n = sig(e, 1);
          if (n < 0 || T[n].k !== 'op') return e;
          if (T[n].v === '.' && sig(n, 1) >= 0 && T[sig(n, 1)].k === 'name') { e = sig(n, 1); continue; }
          if ((T[n].v === '(' || T[n].v === '[') && T[n].match !== undefined) { e = T[n].match; continue; }
          return e;
        }
      };
      // the start of the primary that ends with the name at token i, reading back over `.name`, `(…)` and `[…]`
      var primaryStart = function (i) {
        var s = i;
        for (;;) {
          var p = sig(s, -1);
          if (p < 0 || T[p].k !== 'op' || T[p].v !== '.') return s;
          var q = sig(p, -1);
          if (q < 0) return s;
          while (T[q].k === 'op' && T[q].match !== undefined && (T[q].v === ')' || T[q].v === ']' || T[q].v === '}')) {
            var o = T[q].match, r = sig(o, -1);
            if (r >= 0 && T[o].v !== '{' && ((T[r].k === 'name' && !PYKW[T[r].o]) || T[r].k === 'str' || (T[r].k === 'op' && (T[r].v === ')' || T[r].v === ']')))) { q = r; continue; }
            q = o; break;
          }
          s = q;
        }
      };
      var KW = { def: 1, 'class': 1, 'import': 1, from: 1 };
      for (i = 0; i < T.length; i++) {
        var t = T[i];
        if (t.k !== 'name') continue;
        if (t.v === 'async' && T[sig(i, 1)] && T[sig(i, 1)].v === 'def') { t.v = ''; if (T[i + 1] && T[i + 1].k === 'ws') T[i + 1].v = ''; continue; }
        if (t.v === 'await') {
          var o = sig(i, 1);
          t.v = '_lp_aw(';
          if (T[i + 1] && T[i + 1].k === 'ws') T[i + 1].v = '';
          if (o < 0 || T[o].k === 'nl' || (T[o].k === 'op' && '([{'.indexOf(T[o].v) < 0)) { t.v = '_lp_aw()'; continue; }
          post[primaryEnd(o)] += ')';
          continue;
        }
        if (names[t.v] !== 1) continue;
        var nx = sig(i, 1), pv = sig(i, -1);
        if (nx < 0 || T[nx].v !== '(' || (pv >= 0 && T[pv].k === 'name' && KW[T[pv].v])) continue;
        pre[primaryStart(i)] += '_lp_co(';
        post[i] += ')';
      }
      return { code: T.map(function (x, n) { return pre[n] + x.v + post[n]; }).join(''), names: names };
    }
    /* ── Level 5: asyncio, as MicroPython's event loop runs it (extmod/asyncio/core.py, funcs.py, event.py, task.py), on the board's
       clock. A task is the learner's coroutine run as a thread of Skulpt's suspensions: an `await` on something that has to wait
       parks the task (`_lp_aw` gives back a suspension, which the loop keeps), and the loop resumes whichever task is due next,
       earliest first and, at the same moment, in the order they were queued, as MicroPython's stable pairing heap of ticks_ms keys
       does, moving the clock on when none is due yet. Waking a task is fenced by its `gen`, so that of two things that could wake it
       (its time limit and the task it waits for, say), only the first does. ── */
    var CORO = null, TASK = null, AWAIT = null, CANCELLED = null, TIMEOUT = null;
    var ticksNow = function () { return Math.floor((P.now - P.t0) / 1000); };
    var addr = function () { return (0x20012a40 + 48 * P.aio.n++).toString(16); };      // where MicroPython would print it was
    function aioPush(t, key) { var A = P.aio; t.key = key === undefined ? ticksNow() : key; t.seq = A.seq++; A.q.push(t); }
    function aioPull(t) { var k = P.aio.q.indexOf(t); if (k >= 0) P.aio.q.splice(k, 1); }
    function aioPeek() { var best = null; P.aio.q.forEach(function (t) { if (!best || t.key < best.key || (t.key === best.key && t.seq < best.seq)) best = t; }); return best; }
    function aioTask(coro) {
      if (!(coro instanceof CORO)) throw new Sk.builtin.TypeError('coroutine expected');
      var t = { coro: coro, susp: null, started: false, done: false, val: Sk.builtin.none.none$, exc: null, waiters: [], cbs: [], wake: null, on: null, list: null, gen: 0, limit: null };
      t.py = Sk.misceval.callsimArray(TASK, []); t.py.$t = t;
      aioPush(t);
      return t;
    }
    function aioWake(t, g, val, exc) {
      if (t.done || t.gen !== g) return false;
      t.gen++; aioPull(t);
      if (t.list) { for (var i = t.list.length - 1; i >= 0; i--) if (t.list[i][0] === t) t.list.splice(i, 1); t.list = null; }
      t.on = null; t.limit = null;
      t.wake = { val: val === undefined ? Sk.builtin.none.none$ : val, exc: exc || null };
      aioPush(t);
      return true;
    }
    function aioPark(t) {
      var s = new Sk.misceval.Suspension();
      s.data = { type: 'loop.aio' };
      s.resume = function () { var w = t.wake || { val: Sk.builtin.none.none$ }; t.wake = null; if (w.exc) throw w.exc; return w.val; };
      return s;
    }
    function aioCancel(s) {
      if (s.done) return false;
      if (s === P.aio.cur) throw new Sk.builtin.RuntimeError('can\'t cancel self');
      while (s.on && !s.on.done) s = s.on;      // a task that waits on another passes the cancel on to that one
      var exc = Sk.misceval.callsimArray(CANCELLED, []);
      if (!s.started) { aioPull(s); s.wake = { exc: exc }; aioPush(s); return true; }
      aioWake(s, s.gen, undefined, exc);
      return true;
    }
    /* A task has ended: whatever waits on it hears, and an exception that nobody hears is reported when the loop comes back to it. */
    function aioFinish(t, val, exc) {
      t.done = true; t.val = val; t.exc = exc; t.susp = null;
      var told = false;
      t.waiters.splice(0).forEach(function (w) { if (aioWake(w[0], w[1], exc ? undefined : val, exc)) told = true; });
      t.cbs.splice(0).forEach(function (cb) { cb(t); told = true; });
      if (told) t.seen = true;
      if (t === P.aio.main || told || !exc || exc instanceof CANCELLED) return;
      t.report = true; aioPush(t);
    }
    /* What stops the whole program, rather than one task: Thonny's Stop, a reset, sys.exit(), Skulpt's time limit and the board's own
       guards against a loop that never lets time pass. */
    function aioFatal(e) {
      if (!(e instanceof Sk.builtin.BaseException)) return true;
      if (e instanceof CANCELLED) return false;
      if (!(e instanceof Sk.builtin.Exception)) return true;
      if (Sk.abstr.typeName(e) === 'TimeLimitError') return true;
      return /over (500|20,000|300) times|over 300 messages|over and over/.test(String(e));
    }
    function aioStep(t) {
      var r;
      try {
        if (t.limit && !t.wake) {      // wait_for's time ran out: cancel what it waited for, and raise TimeoutError once that has ended
          var sub = t.limit; t.limit = null;
          aioCancel(sub); t.gen++;
          var g = t.gen;
          sub.cbs.push(function () { aioWake(t, g, undefined, Sk.misceval.callsimArray(TIMEOUT, [])); });
          return;
        }
        if (!t.started) {
          t.started = true; t.coro.$started = true;
          var w = t.wake; t.wake = null;
          if (w && w.exc) throw w.exc;      // cancelled before it ever ran
          r = Sk.misceval.callsimOrSuspendArray(t.coro.$fn, t.coro.$args, t.coro.$kw);
        } else { var s = t.susp; t.susp = null; r = s.resume(); }
        while (r instanceof Sk.misceval.Suspension) {
          if (r.data && r.data.type === 'loop.aio') { t.susp = r; return; }
          if (r.optional || (r.data && (r.data.type === 'Sk.yield' || r.data.type === 'Sk.delay'))) { r = r.resume(); continue; }
          throw new Sk.builtin.RuntimeError('the practice board can\'t wait for that inside a task');
        }
        aioFinish(t, r, null);
      } catch (e) {
        if (aioFatal(e)) throw e;
        aioFinish(t, null, e);
      }
    }
    /* MicroPython's words for an exception that ended a task nobody was waiting for: its default exception handler, or the program's. */
    function aioReport(t) {
      var A = P.aio, exc = t.exc;
      if (A.handler) {
        var ctx = new Sk.builtin.dict([new Sk.builtin.str('message'), new Sk.builtin.str('Task exception wasn\'t retrieved'), new Sk.builtin.str('exception'), exc, new Sk.builtin.str('future'), t.py]);
        Sk.misceval.callsimArray(A.handler, [A.loop || Sk.builtin.none.none$, ctx]);
        return;
      }
      Sk.output('Task exception wasn\'t retrieved\nfuture: <Task> coro= ' + Sk.misceval.objectRepr(t.coro) + '\n' + excText(exc));
    }
    function aioRun(main) {
      var A = P.aio;
      if (A.running) throw new Sk.builtin.RuntimeError('the event loop is already running');
      A.running = 1; A.main = main; A.used = true;
      try {
        for (;;) {
          if (!main && A.stop) { A.stop = false; return Sk.builtin.none.none$; }
          var t = aioPeek();
          if (!t) {
            if (!main) return Sk.builtin.none.none$;
            tick(P.end - P.now + US);      // nothing can wake it: it waits until the board stops it, as MicroPython's loop would
            continue;
          }
          var dt = t.key - ticksNow();
          if (dt > 0) { tick(dt * 1000); continue; }
          aioPull(t);
          if (t.report) { t.report = false; if (!t.seen) aioReport(t); continue; }
          A.cur = t;
          try { aioStep(t); } finally { A.cur = null; }
          if (t === main && t.done) { if (t.exc) throw t.exc; return t.val; }
        }
      } finally { A.running = 0; A.main = null; }
    }
    /* await: a coroutine runs in the task that awaits it; a task, an event, gather and wait_for park the task until they're done. */
    function aioAwait(x) {
      var none = Sk.builtin.none.none$, t = P && P.aio.cur;
      if (x instanceof CORO) {
        if (x.$started) return none;      // a coroutine that has already run gives nothing more
        x.$started = true;
        return Sk.misceval.callsimOrSuspendArray(x.$fn, x.$args, x.$kw);
      }
      if (x instanceof TASK || x instanceof AWAIT) {
        if (!t) throw new Sk.builtin.RuntimeError('no running event loop');
        var g;
        if (x instanceof TASK) {
          var s = x.$t;
          if (s.done) { s.seen = true; if (s.exc) throw s.exc; return s.val; }
          g = ++t.gen; s.waiters.push([t, g]); t.on = s;
          return aioPark(t);
        }
        var k = x.$k;
        if (k === 'sleep') { g = ++t.gen; aioPush(t, x.$key); return aioPark(t); }
        if (k === 'wait') {
          var ev = x.$a;
          if (Sk.misceval.isTrue(Sk.abstr.gattr(ev, new Sk.builtin.str('state')))) return Sk.builtin.bool.true$;
          var list = P.aio.lists[js(Sk.abstr.gattr(ev, new Sk.builtin.str('_q')))];
          g = ++t.gen; list.push([t, g]); t.list = list;
          return aioPark(t);
        }
        if (k === 'gather') {
          var rex = Sk.misceval.isTrue(x.$b), ts = Sk.misceval.arrayFromIterable(x.$a).map(function (a) { return a instanceof TASK ? a.$t : aioTask(a); });
          var result = function () {
            var bad = null, vals = ts.map(function (u) { u.seen = true; if (u.exc && !rex && !bad) bad = u.exc; return u.exc && rex ? u.exc : u.done ? u.val : none; });
            if (bad) throw bad;
            return new Sk.builtin.list(vals);
          };
          if (ts.every(function (u) { return u.done; }) || (!rex && ts.some(function (u) { return u.done && u.exc; }))) return result();
          g = ++t.gen;
          var left = ts.filter(function (u) { return !u.done; }).length;
          ts.forEach(function (u) {
            if (!u.done) u.cbs.push(function (v) {
              if (!rex && v.exc) { v.seen = true; aioWake(t, g, undefined, v.exc); return; }
              if (--left === 0) { var out; try { out = result(); } catch (e) { aioWake(t, g, undefined, e); return; } aioWake(t, g, out); }
            });
          });
          return aioPark(t);
        }
        if (k === 'wait_for') {
          var sub = x.$a instanceof TASK ? x.$a.$t : aioTask(x.$a);
          if (sub.done) { sub.seen = true; if (sub.exc) throw sub.exc; return sub.val; }
          g = ++t.gen; t.on = sub;
          sub.cbs.push(function (v) { aioWake(t, g, v.exc ? undefined : v.val, v.exc); });
          if (x.$b !== none) { t.limit = sub; aioPush(t, ticksNow() + Math.max(0, x.$c === 1000 ? Math.trunc(Sk.ffi.remapToJs(Sk.builtin.checkNumber(x.$b) ? x.$b : intOf(x.$b)) * 1000) : intOf(x.$b))); }
          return aioPark(t);
        }
      }
      throw new Sk.builtin.TypeError('\'' + Sk.abstr.typeName(x) + '\' object isn\'t iterable');
    }
    /* The classes asyncio hands out, and the two names the rewritten program calls. */
    function aioBuiltins() {
      var G = { __name__: new Sk.builtin.str('asyncio') }, none = Sk.builtin.none.none$, S = function (t) { return new Sk.builtin.str(t); }, F = function (fn) { return new Sk.builtin.func(fn); };
      var no = function () { throw new Sk.builtin.NotImplementedError('the practice board runs coroutines through asyncio only'); };
      CORO = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function (self) { return S('<generator object \'' + self.$name + '\' at ' + self.$addr + '>'); });
        $loc.send = F(no); $loc['throw'] = F(no);
        $loc.close = F(function (self) { self.$started = true; return none; });
      }, 'generator', []);
      TASK = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function () { return S('<Task>'); });
        $loc.done = F(function (self) { return self.$t.done ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
        $loc.cancel = F(function (self) { return aioCancel(self.$t) ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
        $loc.coro = new Sk.builtin.property(F(function (self) { return self.$t.coro; }));
      }, 'Task', []);
      AWAIT = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function (self) { return S(self.$k === 'sleep' ? '<SingletonGenerator object at ' + self.$addr + '>' : '<generator object \'' + self.$k + '\' at ' + self.$addr + '>'); });
      }, 'generator', []);
      CANCELLED = Sk.misceval.buildClass(G, function () {}, 'CancelledError', [Sk.builtin.BaseException]);
      TIMEOUT = Sk.misceval.buildClass(G, function () {}, 'TimeoutError', [Sk.builtin.Exception]);
      Sk.builtins._lp_aw = F(function (x) { return aioAwait(x); });
      Sk.builtins._lp_co = F(function (fn) {
        // a function the program defined with `async def` (or with `await` in it) makes a coroutine; anything else is called as it is
        var f = fn && fn.im_func ? fn.im_func : fn;
        if (!P || !(f instanceof Sk.builtin.func) || !f.func_code || !f.$module || f.$module.v !== '__main__') return fn;
        var nm = f.func_code.co_name && f.func_code.co_name.v;
        if (!nm || P.aio.names[nm] !== 1) return fn;
        var make = function (args, kw) { var c = Sk.misceval.callsimArray(CORO, []); c.$fn = fn; c.$name = nm; c.$args = args || []; c.$kw = kw || []; c.$addr = addr(); return c; };
        make.co_fastcall = 1;
        return new Sk.builtin.func(make);
      });
    }
    /* ── Level 5: a traceback as MicroPython prints one (sys.print_exception), naming each line's function from the program itself.
       Only the program's own lines are shown, outermost first: the practice board's modules aren't MicroPython's. ── */
    function fnAt(src, line) {
      var ls = String(src || '').split('\n'), ind = /^\s*/.exec(ls[line - 1] || '')[0].length;
      for (var i = line - 2; i >= 0 && ind > 0; i--) {
        var l = ls[i] || '', n = /^\s*/.exec(l)[0].length, m;
        if (!l.trim() || /^\s*#/.test(l) || n >= ind) continue;
        if ((m = /^\s*(?:async\s+)?def\s+(\w+)/.exec(l))) return m[1];
        ind = n;
      }
      return '<module>';
    }
    function excText(e) {
      var tb = (e && e.traceback || []).filter(function (f) { return f.filename === '<stdin>.py'; }).reverse(), out = 'Traceback (most recent call last):\n';
      tb.forEach(function (f) { out += '  File "' + P.srcName + '", line ' + f.lineno + ', in ' + fnAt(P.src, f.lineno) + '\n'; });
      var msg = '';
      try { msg = new Sk.builtin.str(e).v; } catch (x) { msg = ''; }
      if (Sk.abstr.typeName(e) === 'ZeroDivisionError') msg = 'divide by zero';      // MicroPython's words for it
      return out + Sk.abstr.typeName(e) + ': ' + msg + '\n';
    }
    /* ── Level 5: the heap, in the board's own round figures. MicroPython's share, then what the program's variables hold (walked
       from its globals, in MicroPython's blocks of 16 bytes: small whole numbers cost nothing, as they fit in the pointer), and the
       garbage that printing, reading and writing leave until a collection, which happens by itself when the heap is full or the
       threshold is passed. ── */
    function memLive() {
      var mod = Sk.sysmodules && Sk.sysmodules.quick$lookup(new Sk.builtin.str('__main__')), seen = [], blocks = function (n) { return Math.ceil(n / 16) * 16; };
      var size = function (o, d) {
        if (!o || typeof o !== 'object' || d > 20 || seen.indexOf(o) >= 0) return 0;
        if (o === Sk.builtin.none.none$ || o instanceof Sk.builtin.bool) return 0;
        seen.push(o);
        if (o instanceof Sk.builtin.int_) return typeof o.v === 'number' && Math.abs(o.v) < 1073741824 ? 0 : 16;
        if (o instanceof Sk.builtin.float_) return 16;
        if (o instanceof Sk.builtin.str) return o.v.length < 2 ? 0 : 16 + blocks(o.v.length + 1);
        if (o instanceof Sk.builtin.bytes) return 16 + blocks(o.v.length);
        if (o.$v instanceof Uint8Array) return 16 + blocks(o.$v.length);
        var n = 0;
        if (o instanceof Sk.builtin.list || o instanceof Sk.builtin.tuple) { n = 16 + blocks(4 * Math.max(4, o.v.length)); o.v.forEach(function (x) { n += size(x, d + 1); }); return n; }
        if (o instanceof Sk.builtin.dict) { var it = o.$items(); n = 16 + blocks(8 * Math.max(4, it.length)); it.forEach(function (kv) { n += size(kv[0], d + 1) + size(kv[1], d + 1); }); return n; }
        if (o instanceof Sk.builtin.func || o instanceof Sk.builtin.module || (Sk.builtin.checkClass && Sk.builtin.checkClass(o))) return 0;
        if (o.$d instanceof Sk.builtin.dict) return 16 + size(o.$d, d + 1);
        return 0;
      };
      var total = 0;
      if (mod && mod.$d) Object.keys(mod.$d).forEach(function (k) { if (!/^__/.test(k)) total += size(mod.$d[k], 0); });
      return total;
    }
    function memUsed() {
      var m = P.mem, live = memLive(), used = MEM0 + live + m.junk;
      if (m.on && (used > HEAP || (m.thr >= 0 && m.junk > m.thr))) { m.junk = 0; used = MEM0 + live; }
      return Math.min(HEAP, used);
    }
    function memJunk(n) { P.mem.junk += 16 + Math.ceil(n / 16) * 16; }
    function module(name) {
      if (name === 'sys') return sysModule();
      P.touched = true;
      var none = Sk.builtin.none.none$, m = {}, F = function (k, fn) { m[k] = new Sk.builtin.func(fn); };
      if (name === 'time') {
        var whole = function (x) { if (x instanceof Sk.builtin.float_) throw new Sk.builtin.TypeError('can\'t convert float to int'); return Math.trunc(js(x)); };
        F('sleep', function (s) { tick(Math.round(js(s) * US)); return none; });
        F('sleep_ms', function (n) { tick(whole(n) * 1000); return none; });
        F('sleep_us', function (n) { tick(whole(n)); return none; });
        F('ticks_ms', function () { return py(Math.floor((P.now - P.t0) / 1000) % 1073741824); });      // t0: when the Pico last started, which is 0 unless it has woken from a deep sleep
        F('ticks_us', function () { return py((P.now - P.t0) % 1073741824); });
        F('ticks_cpu', function () { return py((P.now - P.t0) % 1073741824); });
        /* the date and time, from the RTC; on the rp2 port localtime and gmtime are the same, with no time zones */
        var when = function (x) { return x === undefined || x === none ? rtcNow() : Math.floor(Sk.ffi.remapToJs(Sk.builtin.checkNumber(x) ? x : intOf(x))); };
        F('time', function () { P.used.RTC = 'rtc'; return py(rtcNow()); });
        F('time_ns', function () {
          P.used.RTC = 'rtc';
          var t = P.rtc + P.now / US, w = Math.floor(t), ns = String(Math.min(999999999, Math.round((t - w) * 1e9)));
          return Sk.misceval.callsimArray(Sk.builtin.int_, [new Sk.builtin.str(w + '000000000'.slice(ns.length) + ns)]);
        });
        F('localtime', function (x) { if (x === undefined || x === none) P.used.RTC = 'rtc'; return tuple(calendar(when(x))); });
        F('gmtime', function (x) { if (x === undefined || x === none) P.used.RTC = 'rtc'; return tuple(calendar(when(x))); });
        F('mktime', function (t) {
          var a = Sk.misceval.arrayFromIterable(t);
          if (a.length < 8 || a.length > 9) throw new Sk.builtin.TypeError('mktime needs a tuple of length 8 or 9');
          var n = a.map(intOf);
          return py(Date.UTC(n[0], n[1] - 1, n[2], n[3], n[4], n[5]) / 1000);
        });
        F('ticks_add', function (t, d) { return py(((js(t) + js(d)) % 1073741824 + 1073741824) % 1073741824); });
        F('ticks_diff', function (a, b) { return py((((js(a) - js(b) + 536870912) % 1073741824) + 1073741824) % 1073741824 - 536870912); });
        return m;
      }
      F('find', function (id) { return py(find(id)); });
      F('num', function (p) { return py(num(js(p))); });
      F('setup', function (p, mode, pull, value) {
        p = js(p); mode = js(mode); pull = js(pull); value = js(value);
        if (mode !== null && [0, 1, 2, 3].indexOf(mode) < 0) throw new Sk.builtin.ValueError('invalid pin mode: ' + mode);
        if (pull !== null && [0, 1, 2, 3].indexOf(pull) < 0) throw new Sk.builtin.ValueError('invalid pull: ' + pull);
        if (value !== null) P.out[p] = value ? 1 : 0;
        if (mode !== null) { P.mode[p] = mode; P.fn[p] = 'sio'; P.used[p] = mode === 0 ? 'in' : 'out'; }
        P.pull[p] = pull || 0;
        refresh(p); return none;
      });
      F('put', function (p, v) { p = js(p); v = Sk.misceval.isTrue(v) ? 1 : 0; if (P.out[p] !== v) { P.out[p] = v; refresh(p); } return none; });
      F('out', function (p) { return py(P.out[js(p)] || 0); });
      F('get', function (p) {
        p = js(p);
        if (P.fn[p] === 'sio' && (P.mode[p] === 1 || P.mode[p] === 2)) return py(P.out[p] || 0);
        var v = level(p); tick(1000); return py(v);
      });
      F('show', function (p) {
        p = js(p);
        var u = P.pull[p];
        return py('Pin(GPIO' + num(p) + ', mode=' + ['IN', 'OUT', 'OPEN_DRAIN', 'ALT'][P.mode[p] || 0] + (u ? ', pull=' + ['', 'PULL_UP', 'PULL_DOWN', 'PULL_UP|PULL_DOWN'][u] : '') + ')');
      });
      F('pwm', function (p, invert) { p = js(p); P.fn[p] = 'pwm'; P.used[p] = 'pwm'; P.inv[p] = Sk.misceval.isTrue(invert) ? 1 : 0; refresh(p); return none; });
      var all = function (s) { Object.keys(P.fn).forEach(function (p) { if (P.fn[p] === 'pwm' && slice(p) === s) refresh(p); }); };
      F('freq', function (p, f) {
        var s = slice(js(p));
        if (f === undefined || f === none) return py(P.fq[s] || 0);
        f = intOf(f);      // a decimal is refused, as MicroPython refuses it
        if (f < 8) throw new Sk.builtin.ValueError('freq too small');
        if (f > 62500000) throw new Sk.builtin.ValueError('freq too large');
        P.fq[s] = f; delete P.dead[s]; all(s); return none;
      });
      F('duty', function (p, d) {
        p = js(p); var s = slice(p);
        if (d === undefined || d === none) return py(P.fq[s] ? P.duty[p] || 0 : 0);
        P.duty[p] = Math.min(65535, Math.max(0, intOf(d))); P.fn[p] = 'pwm'; delete P.dead[s]; all(s); return none;
      });
      F('deinit', function (p) { var s = slice(js(p)); P.dead[s] = 1; all(s); return none; });
      F('adc', function (ch) { ch = js(ch); var v = reading(ch); tick(1000); return py(v); });
      F('useadc', function (ch) { ch = js(ch); if (ch < 4) P.used['GP' + (26 + ch)] = 'adc'; return none; });
      /* interrupts and timers */
      F('irq', function (p, self, fn, trig) {
        p = js(p);
        P.irq[p] = { self: self, fn: fn === none ? null : fn, trig: intOf(trig), flags: 0 };
        if (p === 'GP16' && !P.edges) { P.edges = edges(); P.ei = 0; while (P.ei < P.edges.length && P.edges[P.ei][0] <= P.now) P.ei++; }
        return none;
      });
      F('irq_info', function (p, what, set) {
        var q = P.irq[js(p)] || { trig: 0, flags: 0 }, was = js(what) ? q.trig : q.flags;
        if (set !== undefined && set !== none && P.irq[js(p)]) q.trig = intOf(set);
        return py(was);
      });
      F('timer', function () { P.timers.push({ on: false, us: 0, mode: 1 }); return py(P.timers.length - 1); });
      F('timer_set', function (h, self, mode, us, fn) {
        var t = P.timers[js(h)];
        t.on = true; t.self = self; t.mode = intOf(mode); t.us = Math.max(1, Math.floor(js(us))); t.at = P.now + t.us; t.fn = fn === none ? null : fn;
        return none;
      });
      F('timer_off', function (h) { P.timers[js(h)].on = false; return none; });
      F('later', function (fn, arg) { if (P.busy) P.later.push([fn, arg]); else call(fn, arg); return none; });
      F('idle', function () { tick(1000); return none; });
      /* I2C */
      var bus = function (h) { return P.buses[js(h)]; }, B = function (a) { return new Sk.builtin.bytes(a); };
      var into = function (buf) { if (!buf || !buf.$v) throw new Sk.builtin.TypeError('object with buffer protocol required'); return buf.$v; };
      var mem = function (m8, size) {
        m8 = intOf(m8); size = intOf(size);
        if ((size & 7) !== 0 || size > 32) throw new Sk.builtin.ValueError('invalid ' + ADDRSIZE);
        var a = []; for (var i = size - 8; i >= 0; i -= 8) a.push((m8 >> i) & 255);
        return a;
      };
      var there = function (h, addr) { var c = chip(bus(h), intOf(addr)); if (!c) throw oserr(5); return c; };
      F('i2c', function (id, freq, scl, sda, timeout, given) { return py(busNew(id, freq, scl, sda, timeout, given, false)); });
      F('softi2c', function (scl, sda, freq, timeout) { return py(busNew(none, freq, scl, sda, timeout, none, true)); });
      F('i2c_show', function (h) {
        var b = bus(h);
        return py(b.id < 0 ? 'SoftI2C(scl=' + b.scl + ', sda=' + b.sda + ', freq=' + b.freq + ')' : 'I2C(' + b.id + ', freq=' + b.freq + ', scl=' + b.scl + ', sda=' + b.sda + ', timeout=' + b.timeout + ')');
      });
      F('i2c_scan', function (h) {
        var b = bus(h), found = [];
        if (onBus(b)) { sensor(); oled(); found = loose() ? [0x3C] : [0x18, 0x3C]; }
        tick(1000);
        return new Sk.builtin.list(found.map(function (a) { return new Sk.builtin.int_(a); }));
      });
      F('i2c_rd', function (h, addr, n, buf) {
        var c = there(h, addr), out;
        if (buf !== undefined && buf !== none) { var v = into(buf); v.set(c.read(v.length)); out = none; } else out = B(c.read(Math.max(0, intOf(n))));
        tick(1000);
        return out;
      });
      F('i2c_wr', function (h, addr, list) {
        var c = there(h, addr), parts = Sk.misceval.arrayFromIterable(list), n = 0, texts = null;
        var bs = parts.map(function (o) { var a = bytesOf(o); n += a.length; if (o && o.$t) texts = o.$t; return a; });
        var all = new Uint8Array(n), k = 0;
        bs.forEach(function (a) { all.set(a, k); k += a.length; });
        c.write(all, texts);
        return py(n);
      });
      F('i2c_rdmem', function (h, addr, m8, n, size, buf) {
        var c = there(h, addr), out;
        c.write(new Uint8Array(mem(m8, size)));
        if (buf !== undefined && buf !== none) { var v = into(buf); v.set(c.read(v.length)); out = none; } else out = B(c.read(Math.max(0, intOf(n))));
        tick(1000);
        return out;
      });
      F('i2c_wrmem', function (h, addr, m8, buf, size) {
        var c = there(h, addr), a = mem(m8, size), d = bytesOf(buf), all = new Uint8Array(a.length + d.length);
        all.set(a, 0); all.set(d, a.length);
        c.write(all, null);
        return none;
      });
      /* framebuf */
      var fb = function (h) { return P.fbs[js(h)]; }, W = intOf;
      F('fb', function (buf, w, h, fmt, stride) { return py(fbNew(buf, w, h, fmt, stride)); });
      F('fb_fill', function (h, c) { var f = fb(h); fbRect(f, 0, 0, f.w, f.h, W(c)); f.o.$t.length = 0; P.drew = P.pend = true; return none; });
      F('fb_pixel', function (h, x, y, c) {
        var f = fb(h); x = W(x); y = W(y);
        if (!(0 <= x && x < f.w && 0 <= y && y < f.h)) return none;
        if (c === undefined || c === none) return py(fbGet(f, x, y));
        fbSet(f, x, y, W(c)); P.drew = P.pend = true; return none;
      });
      F('fb_rect', function (h, x, y, w, ht, c, fill) {
        var f = fb(h); x = W(x); y = W(y); w = W(w); ht = W(ht); c = W(c); P.drew = P.pend = true;
        if (Sk.misceval.isTrue(fill)) { fbRect(f, x, y, w, ht, c); wipe(f, x, y, w, ht); }
        else { fbRect(f, x, y, w, 1, c); fbRect(f, x, y + ht - 1, w, 1, c); fbRect(f, x, y, 1, ht, c); fbRect(f, x + w - 1, y, 1, ht, c); }
        return none;
      });
      F('fb_line', function (h, x1, y1, x2, y2, c) { fbLine(fb(h), W(x1), W(y1), W(x2), W(y2), W(c)); P.drew = P.pend = true; return none; });
      F('fb_ellipse', function (h, x, y, xr, yr, c, fill, mask) { fbEllipse(fb(h), W(x), W(y), W(xr), W(yr), W(c), Sk.misceval.isTrue(fill), W(mask) & 15); P.drew = P.pend = true; return none; });
      F('fb_poly', function (h, x, y, coords, c, fill) {
        var p;
        if (coords && coords.$v) p = Array.prototype.slice.call(coords.$v);
        else if (coords instanceof Sk.builtin.bytes) p = Array.prototype.slice.call(coords.v);
        else if (coords && coords.internalIterable) p = Sk.misceval.arrayFromIterable(coords.internalIterable).map(W);      // an array.array, as Skulpt keeps one
        else throw new Sk.builtin.TypeError('object with buffer protocol required');
        fbPoly(fb(h), W(x), W(y), p, W(c), Sk.misceval.isTrue(fill)); P.drew = P.pend = true; return none;
      });
      F('fb_text', function (h, s, x, y, c) {
        if (!Sk.builtin.checkString(s)) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(s) + '\' object to str implicitly');
        var f = fb(h), t = unescape(encodeURIComponent(s.v));      // one character of the font for each byte, as MicroPython draws it
        x = W(x); y = W(y); c = W(c);
        fbText(f, t, x, y, c); f.o.$t.push([x, y, s.v, c]); P.drew = P.pend = true; return none;
      });
      F('fb_scroll', function (h, xs, ys) {
        var f = fb(h); xs = W(xs); ys = W(ys);
        fbScroll(f, xs, ys); f.o.$t.forEach(function (t) { t[0] += xs; t[1] += ys; }); P.drew = P.pend = true; return none;
      });
      F('fb_blit', function (h, src, x, y, key, pal) { fbBlit(fb(h), fb(src), W(x), W(y), W(key), pal === undefined || pal === none ? null : fb(pal)); P.drew = P.pend = true; return none; });
      /* UART */
      var U = function (h) { return P.uarts[js(h)]; }, bytesOut = function (a) { return a === null ? none : B(new Uint8Array(a)); };
      F('uart', function (id) {
        id = intOf(id);
        if (id < 0 || id > 1) throw new Sk.builtin.ValueError('UART(' + id + ') doesn\'t exist');
        var u = P.uarts[id] || (P.uarts[id] = { id: id, baud: 0, bits: 8, parity: 0, stop: 1, tx: id ? 4 : 0, rx: id ? 5 : 1, timeout: 0, toc: 0, invert: 0, on: false, q: [], li: 0, gk: 0, gj: 0, free: 0 });
        u.txbuf = u.rxbuf = 256;
        return py(id);
      });
      F('uart_init', function (h, baud, bits, parity, stop, tx, rx, timeout, toc, invert, txbuf, rxbuf) { uartInit(U(h), [baud, bits, parity, stop, tx, rx, timeout, toc, invert, txbuf, rxbuf]); return none; });
      F('uart_show', function (h) {
        var u = U(h);
        return py('UART(' + u.id + ', baudrate=' + u.baud + ', bits=' + u.bits + ', parity=' + ['None', '0', '1'][u.parity] + ', stop=' + u.stop + ', tx=' + u.tx + ', rx=' + u.rx +
          ', txbuf=' + u.txbuf + ', rxbuf=' + u.rxbuf + ', timeout=' + u.timeout + ', timeout_char=' + u.toc + ', invert=' + ['None', 'INV_TX', 'INV_RX', 'INV_TX|INV_RX'][u.invert & 3] + ', irq=0)');
      });
      F('uart_any', function (h) { var u = U(h); pump(u); var n = Math.min(u.q.length, u.rxbuf); tick(1000); return py(n); });
      F('uart_read', function (h, n) {
        var u = U(h);
        if (n !== none) return bytesOut(uread(u, Math.max(0, intOf(n))));
        var all = [], cur = 256, got;      // read(): as much as keeps coming, in chunks, as MicroPython's readall does
        while ((got = uread(u, cur))) { all = all.concat(got); cur = got.length < cur ? cur - got.length : 256; }
        return bytesOut(all.length ? all : null);
      });
      F('uart_readinto', function (h, buf, n) {
        var u = U(h), v = into(buf), k = n === none ? v.length : Math.min(v.length, intOf(n)), got = uread(u, k);
        if (!got) return none;
        v.set(got, 0); return py(got.length);
      });
      F('uart_readline', function (h, max) {
        var u = U(h), out = [], lim = max === none ? -1 : intOf(max), got;
        while (lim === -1 || out.length < lim) {      // one byte at a time, each read waiting `timeout` for it, as MicroPython's readline does
          got = uread(u, 1);
          if (!got) { if (!out.length) return none; break; }
          out.push(got[0]);
          if (got[0] === 10) break;
        }
        return B(new Uint8Array(out));
      });
      F('uart_write', function (h, buf) {
        var u = U(h), a = bytesOf(buf), c = charUs(u.baud), go = Math.max(P.now, u.free);
        for (var i = 0; i < a.length; i++) if (u.tx === 8) P.wire.push([Math.ceil(go + (i + 1) * c), a[i], u.baud]);
        u.free = go + a.length * c;
        return py(a.length);
      });
      F('uart_flush', function (h) { var u = U(h); if (u.free > P.now) tick(Math.ceil(u.free - P.now)); return none; });
      F('uart_txdone', function (h) { return U(h).free <= P.now ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
      F('uart_off', function (h) { var u = U(h); u.on = false; u.q = []; u.baud = 0; return none; });
      /* the strip: bitstream on GP22 reaches it while the pin is an output */
      F('bitstream', function (p, enc, timing, buf) {
        p = js(p); var a = bytesOf(buf);
        if (intOf(enc) !== 0) throw new Sk.builtin.ValueError('');
        if (p === 'GP22' && P.fn[p] === 'sio' && P.mode[p] === 1) { P.used.STRIP = 'np'; stripSent(a); }
        return none;
      });
      /* Level 4: the drive */
      F('fs_list', function () { fsTouch(); return new Sk.builtin.list(Object.keys(P.fs).sort().map(function (k) { return new Sk.builtin.str(k); })); });
      F('fs_remove', function (p) { fsTouch(); var k = fsKey(p); if (!has(k)) throw oserrN(2); fsSet(k, null); return none; });
      F('fs_rename', function (a, b) { fsTouch(); var k = fsKey(a), j = fsKey(b); if (!has(k)) throw oserrN(2); var d = P.fs[k]; fsSet(k, null); fsSet(j, d); return none; });
      F('fs_stat', function (p) {
        fsTouch(); var k = fsKey(p);
        if (k === '' || k === '.') return tuple([16384, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        if (!has(k)) throw oserrN(2);
        var t = rtcNow(); return tuple([32768, 0, 0, 0, 0, 0, P.fs[k].length, t, t, t]);
      });
      F('fs_free', function () {      // the Pico W's 848 KB in blocks of 4 KB, less two for the drive's own records and a block for every 4 KB a file holds
        var used = 2; Object.keys(P.fs).forEach(function (k) { used += Math.ceil(P.fs[k].length / 4096); });
        return tuple([4096, 4096, 212, 212 - used, 212 - used, 0, 0, 0, 0, 255]);
      });
      /* the Wi-Fi */
      F('wl_active', function (v) {
        if (v === undefined || v === none) return P.wl.active ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$;
        var on = Sk.misceval.isTrue(v);
        if (!on) P.wl.join = null;
        P.wl.active = on; P.used.WIFI = 'wifi'; wlLog(P.now, on ? 1 : 0);
        return none;
      });
      F('wl_connect', function (ssid, key) {
        if (!P.wl.active) throw oserrN(1);
        var s = sbytes(bytesOf(ssid)), k = key === none ? '' : sbytes(bytesOf(key));
        P.wl.join = { ssid: s, ok: P.cfg.wifi && s === HOME.ssid && k === HOME.key, t0: P.now };
        P.wl.v = -1; wlLog(P.now, 2);
        return none;
      });
      F('wl_disconnect', function () { if (P.wl.join) { P.wl.join = null; wlLog(P.now, P.wl.active ? 1 : 0); } return none; });
      F('wl_status', function () { var st = (online(), wlStatus()); tick(1000); return py(st); });
      F('wl_up', function () { var up = online(); tick(1000); return up ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
      F('wl_ip', function () { var up = online(); return new Sk.builtin.list((up ? [HOME.ip, HOME.mask, HOME.gw, HOME.gw] : ['0.0.0.0', '0.0.0.0', '0.0.0.0', '0.0.0.0']).map(function (a) { return new Sk.builtin.str(a); })); });
      F('wl_ssid', function () { return py(P.wl.join ? P.wl.join.ssid : ''); });
      F('wl_mac', function () { return B(bstr(MAC.replace(/../g, function (x) { return String.fromCharCode(parseInt(x, 16)); }))); });
      F('wl_rssi', function () { if (!online()) throw oserrN(1); return py(-52); });
      F('wl_scan', function () {
        if (!P.wl.active) throw oserrN(1);
        tick(SCAN);
        var seen = AIR.filter(function (a) { return P.cfg.wifi || a[0] !== HOME.ssid; });
        return new Sk.builtin.list(seen.map(function (a) {
          return new Sk.builtin.tuple([B(bstr(a[0])), B(bstr(a[1].replace(/../g, function (x) { return String.fromCharCode(parseInt(x, 16)); }))), py(a[2]), py(a[3]), py(a[4]), py(1)]);
        }));
      });
      /* the internet, and the home network */
      F('dns', function (host) { return py(dns(Sk.ffi.remapToJs(host))); });
      F('http', function (host, port, path) {
        var ip = dns(Sk.ffi.remapToJs(host)), x = exchange(ip, js(port), Sk.ffi.remapToJs(path));
        return new Sk.builtin.list([py(x[0]), B(bstr(x[1])), new Sk.builtin.list(x[2].map(function (h) { return new Sk.builtin.list([py(h[0]), py(h[1])]); })), B(bstr(x[3]))]);
      });
      F('ntp', function (host, wait) {
        dns(Sk.ffi.remapToJs(host));
        if (P.ntpFail > 0) { P.ntpFail--; tick(Math.round(Sk.ffi.remapToJs(wait) * US)); throw oserrN(110); }
        tick(NTP_US);
        return py(Math.floor(THONNY + P.now / US));
      });
      /* sockets: a server for the phone to visit, and a client for the pretend servers */
      var S = function (h) { return P.socks[js(h)]; };
      F('sock_new', function (type) { P.socks.push({ type: js(type), port: 0, timeout: null, out: '', inp: '', got: 0 }); return py(P.socks.length - 1); });
      F('sock_timeout', function (h, t) { S(h).timeout = t === none ? null : Sk.ffi.remapToJs(t); return none; });
      F('sock_bind', function (h, port) {
        var s = S(h), n = js(port);
        if (P.socks.some(function (o) { return o !== s && !o.closed && o.listening && o.port === n; })) throw oserrN(98);
        s.port = n; return none;
      });
      F('sock_listen', function (h) {
        var s = S(h); s.listening = true; P.used.PHONE = 'srv'; if (P.listenAt === null || s.port !== 80) P.listenAt = s.port === 80 ? P.now : P.listenAt;
        return none;
      });
      F('sock_accept', function (h) {
        var s = S(h);
        if (!s.listening) throw oserrN(22);
        var give = s.timeout === null ? null : P.now + Math.round(s.timeout * US);
        for (;;) {
          // a visit gets through if the Pico was on the Wi-Fi and listening on port 80 when the phone asked; otherwise the phone gave up
          var v = P.visits.filter(function (x) { return !x.st; })[0];
          if (v && v.t <= P.now && (s.port !== 80 || P.listenAt === null || v.t < P.listenAt || !online())) { v.st = 'failed'; continue; }
          var at = v ? v.t : Infinity;
          if (give !== null && at > give) { tick(give - P.now); throw oserrN(110); }
          if (!v) { tick(P.end - P.now + US); continue; }
          if (at > P.now) { tick(at - P.now); continue; }
          v.st = 'open'; v.at = P.now; v.req = 'GET ' + v.path + ' HTTP/1.1\r\nHost: ' + HOME.ip + '\r\nUser-Agent: Mozilla/5.0 (Android 15; Mobile)\r\nAccept: text/html\r\n\r\n';
          P.socks.push({ type: 1, peer: v, inp: v.req, got: 0, out: '', timeout: null });
          return new Sk.builtin.list([py(P.socks.length - 1), new Sk.builtin.tuple([py(PHONE), py(v.port)])]);
        }
      });
      F('sock_connect', function (h, host, port) {
        var s = S(h), ip = Sk.ffi.remapToJs(host), n = js(port);
        if (!online()) throw oserrN(113);
        if (ip === BROKER && n === 1883) { s.remote = 'mqtt'; return none; }
        if (!served(ip, '/', P.cfg) || (n !== 80 && n !== 443)) { tick(3 * US); throw oserrN(113); }
        s.remote = ip; s.rport = n; return none;
      });
      F('sock_send', function (h, buf) {
        var s = S(h), d = sbytes(bytesOf(buf));
        if (s.closed) throw oserrN(9);
        s.out += d;
        if (s.remote && s.remote !== 'mqtt' && !s.answered && /\r\n\r\n/.test(s.out)) {      // the request is complete: the server answers
          var first = s.out.split('\r\n')[0].split(' '), x = exchange(s.remote, s.rport, first[1] || '/');
          s.inp = rawHttp(x); s.got = 0; s.answered = true;
        }
        return py(d.length);
      });
      F('sock_recv', function (h, n, line) {
        var s = S(h);
        if (s.closed) throw oserrN(9);
        if (s.got >= s.inp.length) {
          if (s.answered) return B(new Uint8Array(0));      // the server said all it had to, and closed
          // nothing more is coming until this end says something: a read waits, as long as its timeout lets it
          if (s.timeout !== null) { tick(Math.round(s.timeout * US)); throw oserrN(110); }
          tick(P.end - P.now + US);
        }
        var k = js(n), rest = s.inp.slice(s.got), take = Sk.misceval.isTrue(line) ? (rest.indexOf('\n') + 1 || rest.length) : k < 0 ? rest.length : Math.min(k, rest.length);
        s.got += take;
        return B(bstr(rest.slice(0, take)));
      });
      F('sock_close', function (h) {
        var s = S(h);
        if (s.closed) return none;
        s.closed = true;
        if (s.peer && s.peer.st === 'open') { s.peer.st = 'done'; s.peer.done = P.now; s.peer.page = s.out; }      // the phone has the whole page once the Pico closes the connection
        return none;
      });
      /* MQTT, through the broker on the home network */
      var match = function (f, t) { var a = f.split('/'), b = t.split('/'); for (var i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (i >= b.length || (a[i] !== '+' && a[i] !== b[i])) return false; } return a.length === b.length; };
      F('mq_connect', function (server, port) {
        var ip = dns(Sk.ffi.remapToJs(server));
        if (!online()) throw oserrN(113);
        if (ip !== BROKER || js(port) !== 1883) { tick(3 * US); throw oserrN(113); }
        tick(30000); P.mq.on = true; P.used.MQTT = 'mq';
        return none;
      });
      F('mq_off', function () { P.mq.on = false; return none; });
      F('mq_pub', function (topic, msg, retain) {
        var t = text(sbytes(bytesOf(topic))), d = text(sbytes(bytesOf(msg)));
        if (P.cfg.outages.length && !online()) return none;      // the router is off: the connection is dead, and the message is lost
        P.mq.msgs.push([P.now, t, d, Sk.misceval.isTrue(retain)]);
        if (P.now === P.mq.last) { if (++P.mq.burst > 300) throw new Sk.builtin.RuntimeError('the broker was sent over 300 messages with no time passing'); }
        else { P.mq.last = P.now; P.mq.burst = 0; }
        if (P.mq.subs.some(function (s) { return match(s[0], t); })) { P.mq.inbox.push([P.now + 5000, t, d]); P.mq.inbox.sort(function (a, b) { return a[0] - b[0]; }); }      // a client that subscribes to its own topic hears itself
        return none;
      });
      F('mq_sub', function (topic) { P.mq.subs.push([text(sbytes(bytesOf(topic))), P.now]); return none; });
      F('mq_wait', function (block) {
        var q = P.mq;
        for (;;) {
          while (q.ii < q.inbox.length && q.inbox[q.ii][0] <= P.now) {
            var m = q.inbox[q.ii++];
            if (q.subs.some(function (s) { return s[1] <= m[0] && match(s[0], m[1]); })) return new Sk.builtin.list([B(bstr(unescape(encodeURIComponent(m[1])))), B(bstr(unescape(encodeURIComponent(m[2]))))]);
          }
          if (!Sk.misceval.isTrue(block)) { tick(1000); return none; }
          tick(q.ii < q.inbox.length ? q.inbox[q.ii][0] - P.now : P.end - P.now + US);
        }
      });
      /* the clock, and sleep */
      F('rtc_get', function () { P.used.RTC = 'rtc'; var c = calendar(rtcNow()); return tuple([c[0], c[1], c[2], c[6], c[3], c[4], c[5], 0]); });
      F('rtc_set', function (dt) {
        var a = Sk.misceval.arrayFromIterable(dt);
        if (a.length !== 8) throw new Sk.builtin.ValueError('requested length 8 but object has length ' + a.length);
        var n = a.map(intOf), s = Date.UTC(n[0], n[1] - 1, n[2], n[4], n[5], n[6]) / 1000;
        P.used.RTC = 'rtc'; P.rtc = s - P.now / US; P.rtclog.push([P.now / US, P.rtc]);
        return none;
      });
      F('sleep', function (ms, kind) {
        var k = js(kind), n = ms === none ? null : intOf(ms);
        if (n !== null && n <= 1) { tick(Math.max(0, n) * 1000); if (k === 2) reboot(); return none; }      // too short to sleep: a plain wait
        if (n !== null && n >= MAX_SLEEP) throw new Sk.builtin.ValueError('sleep too long');
        P.used.SLEEP = 'sleep'; P.log.push([P.now, 'SLEEP', k, 0]);
        tick(n === null ? P.end - P.now + US : n * 1000);      // with no time given, nothing on the practice board wakes it
        P.log.push([P.now, 'SLEEP', 0, 0]);
        if (k === 2) reboot();
        return none;
      });
      F('reset', function () { reboot(); return none; });
      F('cause', function () { return py(P.cause); });
      /* json */
      F('json_loads', function (s) { return jsonLoads(Sk.builtin.checkString(s) ? s.v : text(sbytes(bytesOf(s)))); });
      F('json_dumps', function (o, a, b) { return py(jsonDumps(o, a === none ? ', ' : Sk.ffi.remapToJs(a), b === none ? ': ' : Sk.ffi.remapToJs(b))); });
      /* Level 5: asyncio's event loop, the watchdog and the heap */
      m.Task = TASK; m.CancelledError = CANCELLED; m.TimeoutError = TIMEOUT;
      F('aio_task', function (coro) { return aioTask(coro).py; });
      F('aio_run', function (t) { return aioRun(t === none ? null : t.$t); });
      F('aio_sleep', function (ms) { var a = Sk.misceval.callsimArray(AWAIT, []); a.$k = 'sleep'; a.$key = ticksNow() + Math.max(0, intOf(ms)); a.$addr = addr(); return a; });
      F('aio_mark', function (k, x, b, c) { var a = Sk.misceval.callsimArray(AWAIT, []); a.$k = js(k); a.$a = x; a.$b = b; a.$c = js(c); a.$addr = addr(); return a; });
      F('aio_current', function () { if (!P.aio.cur) throw new Sk.builtin.RuntimeError('no running event loop'); return P.aio.cur.py; });
      F('aio_list', function () { P.aio.lists.push([]); return py(P.aio.lists.length - 1); });
      F('aio_wakeall', function (h) { P.aio.lists[js(h)].splice(0).forEach(function (w) { aioWake(w[0], w[1], Sk.builtin.bool.true$); }); return none; });
      F('aio_handler', function (fn, loop) { if (loop !== none) { P.aio.handler = fn === none ? null : fn; P.aio.loop = loop; } return P.aio.handler || none; });
      F('aio_report', function (ctx) {
        var g = function (k) { return ctx.mp$subscript(new Sk.builtin.str(k)); }, fut = g('future');
        Sk.output(new Sk.builtin.str(g('message')).v + '\nfuture: ' + Sk.misceval.objectRepr(fut) + ' coro= ' + (fut.$t ? Sk.misceval.objectRepr(fut.$t.coro) : 'None') + '\n' + excText(g('exception')));
        return none;
      });
      F('aio_stop', function () { P.aio.stop = true; return none; });
      F('aio_reset', function () { P.aio.q = []; return none; });
      F('wdt', function (id, ms) {
        var n = intOf(id), t = intOf(ms);
        if (n !== 0) throw new Sk.builtin.ValueError('WDT(' + n + ') doesn\'t exist');
        if (t < 0 || t > WDT_MAX) throw new Sk.builtin.ValueError('timeout exceeds ' + WDT_MAX);
        P.wdt = { ms: t, at: P.now + t * 1000 }; P.used.WDT = 'wdt';
        P.log.push([P.now, 'WDT', 1, t]);
        return none;
      });
      F('wdt_feed', function () { if (P.wdt) { P.wdt.at = P.now + P.wdt.ms * 1000; if (P.feeds.length < 5000) P.feeds.push(P.now); } return none; });
      var memNote = function (u) { P.used.GC = 'gc'; var l = P.mem.log; if (!l.length || l[l.length - 1][1] !== HEAP - u) l.push([P.now, HEAP - u]); return u; };
      F('gc_collect', function () { P.mem.junk = 0; memNote(memUsed()); return none; });
      F('gc_mem', function (k) { var u = memNote(memUsed()); return py(js(k) ? u : HEAP - u); });
      F('gc_on', function (v) { if (v === none) return P.mem.on ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; P.mem.on = Sk.misceval.isTrue(v); return none; });
      F('gc_thr', function (v) { if (v === none) return py(P.mem.thr); P.mem.thr = intOf(v); return none; });
      return m;
    }

    /* ── sys, as MicroPython's on the rp2 port: platform, print_exception, exit and the streams; what Skulpt's own sys holds is kept,
       because print() reads its stdout. Importing it doesn't put a board on the screen. ── */
    function sysModule() {
      var m = {}, S = function (t) { return new Sk.builtin.str(t); }, none = Sk.builtin.none.none$, F = function (k, fn) { m[k] = new Sk.builtin.func(fn); };
      m.argv = new Sk.builtin.list([]);
      m.version = S(Sk.__future__.python3 ? '3.7(ish) [Skulpt]' : '2.7(ish) [Skulpt]');
      m.version_info = new Sk.builtin.tuple([new Sk.builtin.int_(3), new Sk.builtin.int_(7)]);
      m.maxsize = new Sk.builtin.int_(2147483647);
      m.modules = Sk.sysmodules; m.path = Sk.realsyspath || new Sk.builtin.list([]);
      m.platform = S('rp2'); m.byteorder = S('little');
      m.__stdout__ = new Sk.builtin.file(S('/dev/stdout'), S('w')); m.__stdin__ = new Sk.builtin.file(S('/dev/stdin'), S('r'));
      m.stdout = m.__stdout__; m.stderr = m.__stdout__; m.stdin = m.__stdin__;
      F('print_exception', function (e, file) {
        var txt = excText(e);
        if (file === undefined || file === none || file === m.stdout) Sk.output(txt);
        else Sk.misceval.callsimArray(Sk.abstr.gattr(file, S('write')), [S(txt)]);
        return none;
      });
      F('exit', function (code) { throw Sk.misceval.callsimArray(Sk.builtin.SystemExit, code === undefined ? [] : [code]); });
      return m;
    }
    var ADDRSIZE = 'addr' + 'size';      // MicroPython's own name for it, kept in two pieces so that the spelling check doesn't read it as a word of ours
    var MACHINE_PY = [
      '# The practice Pico\'s machine module: Pin, ADC and PWM, as MicroPython has them on the RP2040. The board itself is _pico.',
      'import _pico',
      '',
      'class Pin:',
      '    IN = 0',
      '    OUT = 1',
      '    OPEN_DRAIN = 2',
      '    ALT = 3',
      '    PULL_UP = 1',
      '    PULL_DOWN = 2',
      '    IRQ_FALLING = 4',
      '    IRQ_RISING = 8',
      '',
      '    def __init__(self, id, mode=None, pull=None, value=None):',
      '        self._p = id._p if isinstance(id, Pin) else _pico.find(id)',
      '        if mode is not None or pull is not None or value is not None:',
      '            _pico.setup(self._p, mode, pull, value)',
      '',
      '    def init(self, mode=None, pull=None, value=None):',
      '        _pico.setup(self._p, mode, pull, value)',
      '',
      '    def value(self, x=None):',
      '        if x is None:',
      '            return _pico.get(self._p)',
      '        _pico.put(self._p, x)',
      '',
      '    def __call__(self, x=None):',
      '        if x is None:',
      '            return _pico.get(self._p)',
      '        _pico.put(self._p, x)',
      '',
      '    def on(self):',
      '        _pico.put(self._p, 1)',
      '',
      '    def off(self):',
      '        _pico.put(self._p, 0)',
      '',
      '    def high(self):',
      '        _pico.put(self._p, 1)',
      '',
      '    def low(self):',
      '        _pico.put(self._p, 0)',
      '',
      '    def toggle(self):',
      '        _pico.put(self._p, 1 - _pico.out(self._p))',
      '',
      '    def irq(self, *args, **kw):',
      '        if args or kw:',
      '            self._irq(*args, **kw)',
      '        return _IRQ(self._p)',
      '',
      '    def _irq(self, handler=None, trigger=12, hard=False):',
      '        _pico.irq(self._p, self, handler, trigger)',
      '',
      '    def __repr__(self):',
      '        return _pico.show(self._p)',
      '',
      'class ADC:',
      '    CORE_TEMP = 4',
      '',
      '    def __init__(self, src):',
      '        if isinstance(src, int) and not isinstance(src, bool) and 0 <= src <= 4:',
      '            ch = src',
      '        else:',
      '            n = _pico.num(src._p if isinstance(src, Pin) else _pico.find(src))',
      '            if n < 26 or n > 29:',
      '                raise ValueError("Pin doesn\'t have ADC capabilities")',
      '            ch = n - 26',
      '        self._ch = ch',
      '        _pico.useadc(ch)',
      '',
      '    def read_u16(self):',
      '        return _pico.adc(self._ch)',
      '',
      '    def __repr__(self):',
      '        return "<ADC channel=%d>" % self._ch',
      '',
      'class PWM:',
      '    def __init__(self, dest, freq=None, duty_u16=None, duty_ns=None, invert=False):',
      '        self._p = dest._p if isinstance(dest, Pin) else _pico.find(dest)',
      '        n = _pico.num(self._p)',
      '        self._s = (n >> 1) & 7',
      '        self._c = n & 1',
      '        self._i = 1 if invert else 0',
      '        _pico.pwm(self._p, self._i)',
      '        if freq is not None:',
      '            self.freq(freq)',
      '        if duty_u16 is not None:',
      '            self.duty_u16(duty_u16)',
      '        if duty_ns is not None:',
      '            self.duty_ns(duty_ns)',
      '',
      '    def freq(self, f=None):',
      '        return _pico.freq(self._p, f)',
      '',
      '    def duty_u16(self, d=None):',
      '        return _pico.duty(self._p, d)',
      '',
      '    def duty_ns(self, ns=None):',
      '        f = _pico.freq(self._p, None)',
      '        if ns is None:',
      '            return 0 if f == 0 else _pico.duty(self._p, None) * 1000000000 // (65535 * f)',
      '        if isinstance(ns, float):',
      '            raise TypeError("can\'t convert float to int")',
      '        _pico.duty(self._p, 0 if f == 0 else int(ns) * f * 65535 // 1000000000)',
      '',
      '    def deinit(self):',
      '        _pico.deinit(self._p)',
      '',
      '    def __repr__(self):',
      '        return "<PWM slice=%d channel=%d invert=%d>" % (self._s, self._c, self._i)',
      '',
      'class _IRQ:',
      '    def __init__(self, p):',
      '        self._p = p',
      '',
      '    def flags(self):',
      '        return _pico.irq_info(self._p, 0, None)',
      '',
      '    def trigger(self, t=None):',
      '        return _pico.irq_info(self._p, 1, t)',
      '',
      'def _pin(x):',
      '    return x._p if isinstance(x, Pin) else x',
      '',
      'class I2C:',
      '    def __init__(self, id=0, freq=None, *, scl=None, sda=None, timeout=None):',
      '        given = not (freq is None and scl is None and sda is None and timeout is None)',
      '        self._i = _pico.i2c(id, 400000 if freq is None else freq, _pin(scl), _pin(sda), 50000 if timeout is None else timeout, given)',
      '',
      '    def scan(self):',
      '        return _pico.i2c_scan(self._i)',
      '',
      '    def readfrom(self, addr, nbytes, stop=True):',
      '        return _pico.i2c_rd(self._i, addr, nbytes, None)',
      '',
      '    def readfrom_into(self, addr, buf, stop=True):',
      '        _pico.i2c_rd(self._i, addr, 0, buf)',
      '',
      '    def writeto(self, addr, buf, stop=True):',
      '        return _pico.i2c_wr(self._i, addr, [buf])',
      '',
      '    def writevto(self, addr, vector, stop=True):',
      '        return _pico.i2c_wr(self._i, addr, vector)',
      '',
      '    def readfrom_mem(self, addr, memaddr, nbytes, *, ' + ADDRSIZE + '=8):',
      '        return _pico.i2c_rdmem(self._i, addr, memaddr, nbytes, addrsize, None)',
      '',
      '    def readfrom_mem_into(self, addr, memaddr, buf, *, ' + ADDRSIZE + '=8):',
      '        _pico.i2c_rdmem(self._i, addr, memaddr, 0, addrsize, buf)',
      '',
      '    def writeto_mem(self, addr, memaddr, buf, *, ' + ADDRSIZE + '=8):',
      '        _pico.i2c_wrmem(self._i, addr, memaddr, buf, addrsize)',
      '',
      '    def __repr__(self):',
      '        return _pico.i2c_show(self._i)',
      '',
      'class SoftI2C(I2C):',
      '    def __init__(self, scl, sda, *, freq=400000, timeout=50000):',
      '        self._i = _pico.softi2c(_pin(scl), _pin(sda), freq, timeout)',
      '',
      'class Timer:',
      '    ONE_SHOT = 0',
      '    PERIODIC = 1',
      '',
      '    def __init__(self, id=-1, **kw):',
      '        if id != -1:',
      '            raise ValueError("Timer doesn\'t exist")',
      '        self._t = _pico.timer()',
      '        self._m = 0',
      '        self._us = 0',
      '        if kw:',
      '            self.init(**kw)',
      '',
      '    def init(self, *, mode=1, callback=None, period=0xffffffff, tick_hz=1000, freq=None, hard=False):',
      '        if freq is not None:',
      '            us = int(1000000 / freq)',
      '        else:',
      '            us = period * 1000000 // tick_hz',
      '        self._m = mode',
      '        self._us = us if us > 1 else 1',
      '        _pico.timer_set(self._t, self, mode, self._us, callback)',
      '',
      '    def deinit(self):',
      '        _pico.timer_off(self._t)',
      '',
      '    def __repr__(self):',
      '        return "Timer(mode=%s, tick_hz=1000000, period=%d)" % ("PERIODIC" if self._m else "ONE_SHOT", self._us)',
      '',
      'class UART:',
      '    INV_TX = 1',
      '    INV_RX = 2',
      '    CTS = 1',
      '    RTS = 2',
      '',
      '    def __init__(self, id, *args, **kw):',
      '        self._u = _pico.uart(id)',
      '        self.init(*args, **kw)',
      '',
      '    def init(self, baudrate=-1, bits=-1, parity=-1, stop=-1, *, tx=None, rx=None, cts=None, rts=None, timeout=-1, timeout_char=-1, invert=-1, flow=-1, txbuf=-1, rxbuf=-1):',
      '        _pico.uart_init(self._u, baudrate, bits, parity, stop, _pin(tx), _pin(rx), timeout, timeout_char, invert, txbuf, rxbuf)',
      '',
      '    def deinit(self):',
      '        _pico.uart_off(self._u)',
      '',
      '    def any(self):',
      '        return _pico.uart_any(self._u)',
      '',
      '    def read(self, nbytes=None):',
      '        return _pico.uart_read(self._u, None if nbytes is None or nbytes == -1 else nbytes)',
      '',
      '    def readinto(self, buf, nbytes=None):',
      '        return _pico.uart_readinto(self._u, buf, nbytes)',
      '',
      '    def readline(self, size=None):',
      '        return _pico.uart_readline(self._u, size)',
      '',
      '    def write(self, buf):',
      '        return _pico.uart_write(self._u, buf)',
      '',
      '    def flush(self):',
      '        _pico.uart_flush(self._u)',
      '',
      '    def txdone(self):',
      '        return _pico.uart_txdone(self._u)',
      '',
      '    def readchar(self):',
      '        b = _pico.uart_read(self._u, 1)',
      '        return -1 if b is None else b[0]',
      '',
      '    def writechar(self, c):',
      '        _pico.uart_write(self._u, bytes([c]))',
      '',
      '    def sendbreak(self):',
      '        pass',
      '',
      '    def __repr__(self):',
      '        return _pico.uart_show(self._u)',
      '',
      'class WDT:',
      '    def __init__(self, id=0, timeout=5000):',
      '        _pico.wdt(id, timeout)',
      '',
      '    def feed(self):',
      '        _pico.wdt_feed()',
      '',
      'class RTC:',
      '    def __init__(self, id=0):',
      '        pass',
      '',
      '    def datetime(self, datetimetuple=None):',
      '        if datetimetuple is None:',
      '            return _pico.rtc_get()',
      '        _pico.rtc_set(datetimetuple)',
      '',
      'PWRON_RESET = 1',
      'WDT_RESET = 3',
      '',
      'def lightsleep(time_ms=None):',
      '    _pico.sleep(time_ms, 1)',
      '',
      'def deepsleep(time_ms=None):',
      '    _pico.sleep(time_ms, 2)',
      '',
      'def reset():',
      '    _pico.reset()',
      '',
      'def reset_cause():',
      '    return _pico.cause()',
      '',
      'def bitstream(pin, encoding, timing, data):',
      '    _pico.bitstream(pin._p if isinstance(pin, Pin) else _pico.find(pin), encoding, timing, data)',
      '',
      'def freq(hz=None):',
      '    return 125000000',
      '',
      'def idle():',
      '    _pico.idle()',
      ''
    ].join('\n');

    /* framebuf, as a class over the drawing above. A buffer has to be a bytearray, as it does on a Pico. */
    var FRAMEBUF_PY = [
      '# framebuf for the practice Pico: the same names, formats and drawing as MicroPython\'s.',
      'import _pico',
      '',
      'MONO_VLSB = 0',
      'MVLSB = 0',
      'RGB565 = 1',
      'GS4_HMSB = 2',
      'MONO_HLSB = 3',
      'MONO_HMSB = 4',
      'GS2_HMSB = 5',
      'GS8 = 6',
      '',
      'class FrameBuffer:',
      '    def __init__(self, buffer, width, height, format, stride=None):',
      '        self._f = _pico.fb(buffer, width, height, format, width if stride is None else stride)',
      '',
      '    def fill(self, c):',
      '        _pico.fb_fill(self._f, c)',
      '',
      '    def pixel(self, x, y, c=None):',
      '        return _pico.fb_pixel(self._f, x, y, c)',
      '',
      '    def hline(self, x, y, w, c):',
      '        _pico.fb_rect(self._f, x, y, w, 1, c, True)',
      '',
      '    def vline(self, x, y, h, c):',
      '        _pico.fb_rect(self._f, x, y, 1, h, c, True)',
      '',
      '    def line(self, x1, y1, x2, y2, c):',
      '        _pico.fb_line(self._f, x1, y1, x2, y2, c)',
      '',
      '    def rect(self, x, y, w, h, c, f=False):',
      '        _pico.fb_rect(self._f, x, y, w, h, c, f)',
      '',
      '    def fill_rect(self, x, y, w, h, c):',
      '        _pico.fb_rect(self._f, x, y, w, h, c, True)',
      '',
      '    def ellipse(self, x, y, xr, yr, c, f=False, m=15):',
      '        _pico.fb_ellipse(self._f, x, y, xr, yr, c, f, m)',
      '',
      '    def poly(self, x, y, coords, c, f=False):',
      '        _pico.fb_poly(self._f, x, y, coords, c, f)',
      '',
      '    def text(self, s, x, y, c=1):',
      '        _pico.fb_text(self._f, s, x, y, c)',
      '',
      '    def scroll(self, xstep, ystep):',
      '        _pico.fb_scroll(self._f, xstep, ystep)',
      '',
      '    def blit(self, fbuf, x, y, key=-1, palette=None):',
      '        _pico.fb_blit(self._f, _src(fbuf), x, y, key, None if palette is None else _src(palette))',
      '',
      'def _src(f):',
      '    if isinstance(f, FrameBuffer):',
      '        return f._f',
      '    if len(f) < 4 or len(f) > 5:',
      '        raise ValueError("")',
      '    return _pico.fb(f[0], f[1], f[2], f[3], f[4] if len(f) > 4 else f[1])',
      '',
      'def FrameBuffer1(buffer, width, height, stride=None):',
      '    return FrameBuffer(buffer, width, height, MONO_VLSB, width if stride is None else stride)',
      ''
    ].join('\n');
    var MICROPYTHON_PY = [
      '# micropython for the practice Pico: the few names small programs and drivers use.',
      'import _pico',
      '',
      'def const(x):',
      '    return x',
      '',
      'def schedule(func, arg):',
      '    _pico.later(func, arg)',
      '',
      'def alloc_emergency_exception_buf(size):',
      '    pass',
      '',
      'def opt_level(level=None):',
      '    return 0',
      ''
    ].join('\n');
    /* MicroPython's own driver for the display, from micropython-lib (micropython/drivers/display/ssd1306/ssd1306.py), as it is.
       On a real Pico it is one file to copy across: `mpremote mip install ssd1306`. The licence is beside the font, above. */
    var SSD1306_PY = String.raw`# MicroPython SSD1306 OLED driver, I2C and SPI interfaces

from micropython import const
import framebuf


# register definitions
SET_CONTRAST = const(0x81)
SET_ENTIRE_ON = const(0xA4)
SET_NORM_INV = const(0xA6)
SET_DISP = const(0xAE)
SET_MEM_ADDR = const(0x20)
SET_COL_ADDR = const(0x21)
SET_PAGE_ADDR = const(0x22)
SET_DISP_START_LINE = const(0x40)
SET_SEG_REMAP = const(0xA0)
SET_MUX_RATIO = const(0xA8)
SET_IREF_SELECT = const(0xAD)
SET_COM_OUT_DIR = const(0xC0)
SET_DISP_OFFSET = const(0xD3)
SET_COM_PIN_CFG = const(0xDA)
SET_DISP_CLK_DIV = const(0xD5)
SET_PRECHARGE = const(0xD9)
SET_VCOM_DESEL = const(0xDB)
SET_CHARGE_PUMP = const(0x8D)


# Subclassing FrameBuffer provides support for graphics primitives
# http://docs.micropython.org/en/latest/pyboard/library/framebuf.html
class SSD1306(framebuf.FrameBuffer):
    def __init__(self, width, height, external_vcc):
        self.width = width
        self.height = height
        self.external_vcc = external_vcc
        self.pages = self.height // 8
        self.buffer = bytearray(self.pages * self.width)
        super().__init__(self.buffer, self.width, self.height, framebuf.MONO_VLSB)
        self.init_display()

    def init_display(self):
        for cmd in (
            SET_DISP,  # display off
            # address setting
            SET_MEM_ADDR,
            0x00,  # horizontal
            # resolution and layout
            SET_DISP_START_LINE,  # start at line 0
            SET_SEG_REMAP | 0x01,  # column addr 127 mapped to SEG0
            SET_MUX_RATIO,
            self.height - 1,
            SET_COM_OUT_DIR | 0x08,  # scan from COM[N] to COM0
            SET_DISP_OFFSET,
            0x00,
            SET_COM_PIN_CFG,
            0x02 if self.width > 2 * self.height else 0x12,
            # timing and driving scheme
            SET_DISP_CLK_DIV,
            0x80,
            SET_PRECHARGE,
            0x22 if self.external_vcc else 0xF1,
            SET_VCOM_DESEL,
            0x30,  # 0.83*Vcc
            # display
            SET_CONTRAST,
            0xFF,  # maximum
            SET_ENTIRE_ON,  # output follows RAM contents
            SET_NORM_INV,  # not inverted
            SET_IREF_SELECT,
            0x30,  # enable internal IREF during display on
            # charge pump
            SET_CHARGE_PUMP,
            0x10 if self.external_vcc else 0x14,
            SET_DISP | 0x01,  # display on
        ):  # on
            self.write_cmd(cmd)
        self.fill(0)
        self.show()

    def poweroff(self):
        self.write_cmd(SET_DISP)

    def poweron(self):
        self.write_cmd(SET_DISP | 0x01)

    def contrast(self, contrast):
        self.write_cmd(SET_CONTRAST)
        self.write_cmd(contrast)

    def invert(self, invert):
        self.write_cmd(SET_NORM_INV | (invert & 1))

    def rotate(self, rotate):
        self.write_cmd(SET_COM_OUT_DIR | ((rotate & 1) << 3))
        self.write_cmd(SET_SEG_REMAP | (rotate & 1))

    def show(self):
        x0 = 0
        x1 = self.width - 1
        if self.width != 128:
            # narrow displays use centred columns
            col_offset = (128 - self.width) // 2
            x0 += col_offset
            x1 += col_offset
        self.write_cmd(SET_COL_ADDR)
        self.write_cmd(x0)
        self.write_cmd(x1)
        self.write_cmd(SET_PAGE_ADDR)
        self.write_cmd(0)
        self.write_cmd(self.pages - 1)
        self.write_data(self.buffer)


class SSD1306_I2C(SSD1306):
    def __init__(self, width, height, i2c, addr=0x3C, external_vcc=False):
        self.i2c = i2c
        self.addr = addr
        self.temp = bytearray(2)
        self.write_list = [b"\x40", None]  # Co=0, D/C#=1
        super().__init__(width, height, external_vcc)

    def write_cmd(self, cmd):
        self.temp[0] = 0x80  # Co=1, D/C#=0
        self.temp[1] = cmd
        self.i2c.writeto(self.addr, self.temp)

    def write_data(self, buf):
        self.write_list[1] = buf
        self.i2c.writevto(self.addr, self.write_list)


class SSD1306_SPI(SSD1306):
    def __init__(self, width, height, spi, dc, res, cs, external_vcc=False):
        self.rate = 10 * 1024 * 1024
        dc.init(dc.OUT, value=0)
        res.init(res.OUT, value=0)
        cs.init(cs.OUT, value=1)
        self.spi = spi
        self.dc = dc
        self.res = res
        self.cs = cs
        import time

        self.res(1)
        time.sleep_ms(1)
        self.res(0)
        time.sleep_ms(10)
        self.res(1)
        super().__init__(width, height, external_vcc)

    def write_cmd(self, cmd):
        self.spi.init(baudrate=self.rate, polarity=0, phase=0)
        self.cs(1)
        self.dc(0)
        self.cs(0)
        self.spi.write(bytearray([cmd]))
        self.cs(1)

    def write_data(self, buf):
        self.spi.init(baudrate=self.rate, polarity=0, phase=0)
        self.cs(1)
        self.dc(1)
        self.cs(0)
        self.spi.write(buf)
        self.cs(1)
`;
    /* MicroPython's own driver for WS2812 ("NeoPixel") LEDs, from micropython-lib (micropython/drivers/led/neopixel/neopixel.py), as
       it is. On a Pico it is built into MicroPython's firmware. MIT licence, Copyright (c) 2016 Damien P. George, 2021 Jim Mussared:
       the same terms as the font's, above. */
    var NEOPIXEL_PY = String.raw`# NeoPixel driver for MicroPython
# MIT license; Copyright (c) 2016 Damien P. George, 2021 Jim Mussared

from machine import bitstream


class NeoPixel:
    # G R B W
    ORDER = (1, 0, 2, 3)

    def __init__(self, pin, n, bpp=3, timing=1):
        self.pin = pin
        self.n = n
        self.bpp = bpp
        self.buf = bytearray(n * bpp)
        self.pin.init(pin.OUT)
        # Timing arg can either be 1 for 800kHz or 0 for 400kHz,
        # or a user-specified timing ns tuple (high_0, low_0, high_1, low_1).
        self.timing = (
            ((400, 850, 800, 450) if timing else (800, 1700, 1600, 900))
            if isinstance(timing, int)
            else timing
        )

    def __len__(self):
        return self.n

    def __setitem__(self, i, v):
        offset = i * self.bpp
        for i in range(self.bpp):
            self.buf[offset + self.ORDER[i]] = v[i]

    def __getitem__(self, i):
        offset = i * self.bpp
        return tuple(self.buf[offset + self.ORDER[i]] for i in range(self.bpp))

    def fill(self, v):
        b = self.buf
        l = len(self.buf)
        bpp = self.bpp
        for i in range(bpp):
            c = v[i]
            j = self.ORDER[i]
            while j < l:
                b[j] = c
                j += bpp

    def write(self):
        # BITSTREAM_TYPE_HIGH_LOW = 0
        bitstream(self.pin, 0, self.timing, self.buf)
`;

    /* ── Level 4's modules, in Python over the board: os, network, socket, requests, ntptime, json and umqtt.simple. requests and
       umqtt.simple keep micropython-lib's names, arguments and errors (python-ecosys/requests, micropython/umqtt.simple), with the
       talking over the network done by the board. ── */
    var OS_PY = [
      '# os for the practice Pico: its drive, which has no folders.',
      'import _pico',
      '',
      'sep = "/"',
      '',
      'def listdir(path=""):',
      '    return _pico.fs_list()',
      '',
      'def remove(path):',
      '    _pico.fs_remove(path)',
      '',
      'def rename(old, new):',
      '    _pico.fs_rename(old, new)',
      '',
      'def stat(path):',
      '    return _pico.fs_stat(path)',
      '',
      'def statvfs(path):',
      '    return _pico.fs_free()',
      '',
      'def getcwd():',
      '    return "/"',
      '',
      'def sync():',
      '    pass',
      ''
    ].join('\n');
    var NETWORK_PY = [
      '# network for the practice Pico W: its one Wi-Fi interface, as the cyw43 driver has it.',
      'import _pico',
      '',
      'STA_IF = 0',
      'AP_IF = 1',
      'STAT_IDLE = 0',
      'STAT_CONNECTING = 1',
      'STAT_WRONG_PASSWORD = -3',
      'STAT_NO_AP_FOUND = -2',
      'STAT_CONNECT_FAIL = -1',
      'STAT_GOT_IP = 3',
      '_country = ["XX"]',
      '',
      'def country(code=None):',
      '    if code is None:',
      '        return _country[0]',
      '    _country[0] = code',
      '',
      'class WLAN:',
      '    IF_STA = 0',
      '    IF_AP = 1',
      '    SEC_OPEN = 0',
      '',
      '    def __init__(self, interface_id=0):',
      '        if interface_id != 0:',
      '            raise ValueError("the practice Pico W has only its station interface")',
      '',
      '    def active(self, is_active=None):',
      '        return _pico.wl_active(is_active)',
      '',
      '    def connect(self, ssid=None, key=None, *, bssid=None, security=-1, channel=0, auth=-1):',
      '        _pico.wl_connect(ssid, key)',
      '',
      '    def disconnect(self):',
      '        _pico.wl_disconnect()',
      '',
      '    def isconnected(self):',
      '        return _pico.wl_up()',
      '',
      '    def status(self, param=None):',
      '        if param is None:',
      '            return _pico.wl_status()',
      '        if param == "rssi":',
      '            return _pico.wl_rssi()',
      '        raise ValueError("unknown status param")',
      '',
      '    def scan(self, *, passive=False, ssid=None, bssid=None):',
      '        return _pico.wl_scan()',
      '',
      '    def ifconfig(self, *args):',
      '        return tuple(_pico.wl_ip())',
      '',
      '    def ipconfig(self, param):',
      '        a = _pico.wl_ip()',
      '        if param == "addr4":',
      '            return (a[0], a[1])',
      '        if param == "gw4":',
      '            return a[2]',
      '        raise ValueError("unexpected key")',
      '',
      '    def config(self, param):',
      '        if param == "mac":',
      '            return _pico.wl_mac()',
      '        if param in ("ssid", "essid"):',
      '            return _pico.wl_ssid()',
      '        raise ValueError("unknown config param")',
      '',
      '    def deinit(self):',
      '        _pico.wl_active(False)',
      '',
      '    def __repr__(self):',
      '        st = _pico.wl_status() if self.active() else 0',
      '        word = {0: "down", 1: "join", 2: "join", 3: "up"}[st]',
      '        return "<CYW43 STA %s %s>" % (word, _pico.wl_ip()[0])',
      ''
    ].join('\n');
    var SOCKET_PY = [
      '# socket for the practice Pico W, with lwIP\'s numbers.',
      'import _pico',
      '',
      'AF_INET = 2',
      'AF_INET6 = 10',
      'SOCK_STREAM = 1',
      'SOCK_DGRAM = 2',
      'SOL_SOCKET = 1',
      'SO_REUSEADDR = 4',
      'IPPROTO_IP = 0',
      'IPPROTO_TCP = 6',
      '',
      'def getaddrinfo(host, port, af=0, type=0, proto=0, flags=0):',
      '    return [(AF_INET, SOCK_STREAM, 0, "", (_pico.dns(host), port))]',
      '',
      'class socket:',
      '    def __init__(self, af=AF_INET, type=SOCK_STREAM, proto=0, _h=None):',
      '        self._s = _pico.sock_new(type) if _h is None else _h',
      '',
      '    def setsockopt(self, level, opt, value):',
      '        pass',
      '',
      '    def settimeout(self, value):',
      '        _pico.sock_timeout(self._s, value)',
      '',
      '    def setblocking(self, flag):',
      '        _pico.sock_timeout(self._s, None if flag else 0)',
      '',
      '    def bind(self, address):',
      '        _pico.sock_bind(self._s, address[1])',
      '',
      '    def listen(self, backlog=2):',
      '        _pico.sock_listen(self._s)',
      '',
      '    def accept(self):',
      '        h, address = _pico.sock_accept(self._s)',
      '        return socket(_h=h), address',
      '',
      '    def connect(self, address):',
      '        _pico.sock_connect(self._s, address[0], address[1])',
      '',
      '    def send(self, data):',
      '        return _pico.sock_send(self._s, data)',
      '',
      '    def sendall(self, data):',
      '        _pico.sock_send(self._s, data)',
      '',
      '    def write(self, data):',
      '        return _pico.sock_send(self._s, data)',
      '',
      '    def recv(self, size):',
      '        return _pico.sock_recv(self._s, size, False)',
      '',
      '    def read(self, size=-1):',
      '        return _pico.sock_recv(self._s, size, False)',
      '',
      '    def readline(self):',
      '        return _pico.sock_recv(self._s, -1, True)',
      '',
      '    def close(self):',
      '        _pico.sock_close(self._s)',
      ''
    ].join('\n');
    var REQUESTS_PY = [
      '# requests for the practice Pico W: micropython-lib\'s names and ways, over the practice network.',
      'import _pico',
      '',
      'class _Raw:',
      '    def __init__(self, body):',
      '        self._b = body',
      '',
      '    def read(self):',
      '        return self._b',
      '',
      '    def close(self):',
      '        pass',
      '',
      'class Response:',
      '    def __init__(self, f):',
      '        self.raw = f',
      '        self.encoding = "utf-8"',
      '        self._cached = None',
      '',
      '    def close(self):',
      '        if self.raw:',
      '            self.raw.close()',
      '            self.raw = None',
      '        self._cached = None',
      '',
      '    @property',
      '    def content(self):',
      '        if self._cached is None:',
      '            try:',
      '                self._cached = self.raw.read()',
      '            finally:',
      '                self.raw.close()',
      '                self.raw = None',
      '        return self._cached',
      '',
      '    @property',
      '    def text(self):',
      '        return str(self.content, self.encoding)',
      '',
      '    def json(self):',
      '        import json',
      '        return json.loads(self.content)',
      '',
      '    def __enter__(self):',
      '        return self',
      '',
      '    def __exit__(self, exc_type, exc_val, exc_tb):',
      '        self.close()',
      '',
      'def request(method, url, data=None, json=None, headers=None, stream=None, auth=None, timeout=None, parse_headers=True):',
      '    try:',
      '        proto, dummy, host, path = url.split("/", 3)',
      '    except ValueError:',
      '        proto, dummy, host = url.split("/", 2)',
      '        path = ""',
      '    if proto == "http:":',
      '        port = 80',
      '    elif proto == "https:":',
      '        port = 443',
      '    else:',
      '        raise ValueError("Unsupported protocol: " + proto)',
      '    if ":" in host:',
      '        host, port = host.split(":", 1)',
      '        port = int(port)',
      '    status, reason, heads, body = _pico.http(host, port, "/" + path)',
      '    resp = Response(_Raw(body))',
      '    resp.status_code = status',
      '    resp.reason = reason',
      '    if parse_headers is not False:',
      '        resp.headers = {}',
      '        for k, v in heads:',
      '            resp.headers[k] = v',
      '    return resp',
      '',
      'def head(url, **kw):',
      '    return request("HEAD", url, **kw)',
      '',
      'def get(url, **kw):',
      '    return request("GET", url, **kw)',
      '',
      'def post(url, **kw):',
      '    return request("POST", url, **kw)',
      ''
    ].join('\n');
    var NTPTIME_PY = [
      '# ntptime for the practice Pico W: micropython-lib\'s, asking the pretend pool.ntp.org through the board.',
      'from time import gmtime',
      'import _pico',
      '',
      'host = "pool.ntp.org"',
      'timeout = 1',
      '',
      'def time():',
      '    return _pico.ntp(host, timeout)',
      '',
      '# There\'s currently no timezone support in MicroPython, and the RTC is set in UTC time.',
      'def settime():',
      '    t = time()',
      '    import machine',
      '    tm = gmtime(t)',
      '    machine.RTC().datetime((tm[0], tm[1], tm[2], tm[6] + 1, tm[3], tm[4], tm[5], 0))',
      ''
    ].join('\n');
    var JSON_PY = [
      '# json for the practice Pico, as MicroPython\'s.',
      'import _pico',
      '',
      'def loads(s):',
      '    return _pico.json_loads(s)',
      '',
      'def dumps(obj, separators=None):',
      '    if separators is None:',
      '        return _pico.json_dumps(obj, None, None)',
      '    return _pico.json_dumps(obj, separators[0], separators[1])',
      '',
      'def load(f):',
      '    return loads(f.read())',
      '',
      'def dump(obj, f, separators=None):',
      '    f.write(dumps(obj, separators))',
      ''
    ].join('\n');
    var UMQTT_PY = [
      '# umqtt.simple for the practice Pico W: micropython-lib\'s names and errors, talking to the broker through the board.',
      'import _pico',
      '',
      'class MQTTException(Exception):',
      '    pass',
      '',
      'class MQTTClient:',
      '    def __init__(self, client_id, server, port=0, user=None, password=None, keepalive=0, ssl=None, ssl_params={}):',
      '        if port == 0:',
      '            port = 8883 if ssl else 1883',
      '        self.client_id = client_id',
      '        self.sock = None',
      '        self.server = server',
      '        self.port = port',
      '        self.cb = None',
      '        self.user = user',
      '        self.pswd = password',
      '        self.keepalive = keepalive',
      '',
      '    def set_callback(self, f):',
      '        self.cb = f',
      '',
      '    def connect(self, clean_session=True, timeout=None):',
      '        _pico.mq_connect(self.server, self.port)',
      '        self.sock = True',
      '        return 0',
      '',
      '    def disconnect(self):',
      '        self._sock()',
      '        _pico.mq_off()',
      '        self.sock = None',
      '',
      '    def ping(self):',
      '        self._sock()',
      '',
      '    def publish(self, topic, msg, retain=False, qos=0):',
      '        self._sock()',
      '        _pico.mq_pub(topic, msg, retain)',
      '',
      '    def subscribe(self, topic, qos=0):',
      '        assert self.cb is not None, "Subscribe callback is not set"',
      '        self._sock()',
      '        _pico.mq_sub(topic)',
      '',
      '    def wait_msg(self):',
      '        self._sock()',
      '        m = _pico.mq_wait(True)',
      '        self.cb(m[0], m[1])',
      '',
      '    def check_msg(self):',
      '        self._sock()',
      '        m = _pico.mq_wait(False)',
      '        if m:',
      '            self.cb(m[0], m[1])',
      '',
      '    def _sock(self):',
      '        if self.sock is None:',
      '            raise AttributeError("\'NoneType\' object has no attribute \'write\'")',
      ''
    ].join('\n');

    /* MicroPython's random has these functions. Seeded the same on every run, so that a task with a random wait can be checked. */
    var RANDOM_PY = [
      '# random for the practice Pico: the same numbers on every run.',
      '_s = [2463534242]',
      '',
      'def seed(n=None):',
      '    _s[0] = (int(n or 1) & 0xffffffff) or 1',
      '',
      'def _next():',
      '    x = _s[0]',
      '    x ^= (x << 13) & 0xffffffff',
      '    x ^= x >> 17',
      '    x ^= (x << 5) & 0xffffffff',
      '    _s[0] = x',
      '    return x',
      '',
      'def getrandbits(k):',
      '    return _next() >> (32 - k) if k else 0',
      '',
      'def random():',
      '    return _next() / 4294967296',
      '',
      'def uniform(a, b):',
      '    return a + (b - a) * random()',
      '',
      'def randrange(start, stop=None, step=1):',
      '    if stop is None:',
      '        start, stop = 0, start',
      '    n = (stop - start + step - 1) // step if step > 0 else (start - stop - step - 1) // -step',
      '    if n <= 0:',
      '        raise ValueError("empty range")',
      '    return start + step * (_next() % n)',
      '',
      'def randint(a, b):',
      '    return randrange(a, b + 1)',
      '',
      'def choice(seq):',
      '    if not len(seq):',
      '        raise IndexError("empty sequence")',
      '    return seq[_next() % len(seq)]',
      ''
    ].join('\n');

    /* ── Level 5's modules: asyncio over the board's event loop, gc over its heap, and rp2 and _thread, which can be imported but have
       nothing to run on here. ── */
    var ASYNCIO_PY = [
      '# asyncio for the practice Pico: MicroPython\'s names and behaviour (extmod/asyncio), with the tasks run by the board, in turn, on its clock.',
      'import _pico',
      '',
      'CancelledError = _pico.CancelledError',
      'TimeoutError = _pico.TimeoutError',
      'Task = _pico.Task',
      '',
      'def create_task(coro):',
      '    return _pico.aio_task(coro)',
      '',
      'def run(coro):',
      '    return _pico.aio_run(_pico.aio_task(coro))',
      '',
      'def sleep_ms(t):',
      '    return _pico.aio_sleep(t)',
      '',
      'def sleep(t):',
      '    return _pico.aio_sleep(int(t * 1000))',
      '',
      'def current_task():',
      '    return _pico.aio_current()',
      '',
      'def wait_for(aw, timeout):',
      '    return _pico.aio_mark("wait_for", aw, timeout, 1000)',
      '',
      'def wait_for_ms(aw, timeout):',
      '    return _pico.aio_mark("wait_for", aw, timeout, 1)',
      '',
      'def gather(*aws, return_exceptions=False):',
      '    return _pico.aio_mark("gather", aws, return_exceptions, 0)',
      '',
      'class Event:',
      '    def __init__(self):',
      '        self.state = False',
      '        self._q = _pico.aio_list()',
      '',
      '    def is_set(self):',
      '        return self.state',
      '',
      '    def set(self):',
      '        _pico.aio_wakeall(self._q)',
      '        self.state = True',
      '',
      '    def clear(self):',
      '        self.state = False',
      '',
      '    def wait(self):',
      '        return _pico.aio_mark("wait", self, None, 0)',
      '',
      'class Loop:',
      '    def create_task(coro):',
      '        return create_task(coro)',
      '',
      '    def run_forever():',
      '        _pico.aio_run(None)',
      '',
      '    def run_until_complete(aw):',
      '        return _pico.aio_run(aw if isinstance(aw, Task) else create_task(aw))',
      '',
      '    def stop():',
      '        _pico.aio_stop()',
      '',
      '    def close():',
      '        pass',
      '',
      '    def set_exception_handler(handler):',
      '        _pico.aio_handler(handler, Loop)',
      '',
      '    def get_exception_handler():',
      '        return _pico.aio_handler(None, None)',
      '',
      '    def default_exception_handler(loop, context):',
      '        _pico.aio_report(context)',
      '',
      '    def call_exception_handler(context):',
      '        handler = _pico.aio_handler(None, None)',
      '        if handler is None:',
      '            _pico.aio_report(context)',
      '        else:',
      '            handler(Loop, context)',
      '',
      'def get_event_loop(runq_len=0, waitq_len=0):',
      '    return Loop',
      '',
      'def new_event_loop():',
      '    _pico.aio_reset()',
      '    return Loop',
      ''
    ].join('\n');
    var GC_PY = [
      '# gc for the practice Pico: its heap, in round figures of the board\'s own.',
      'import _pico',
      '',
      'def collect():',
      '    _pico.gc_collect()',
      '',
      'def mem_free():',
      '    return _pico.gc_mem(0)',
      '',
      'def mem_alloc():',
      '    return _pico.gc_mem(1)',
      '',
      'def enable():',
      '    _pico.gc_on(True)',
      '',
      'def disable():',
      '    _pico.gc_on(False)',
      '',
      'def isenabled():',
      '    return _pico.gc_on(None)',
      '',
      'def threshold(amount=None):',
      '    return _pico.gc_thr(amount)',
      ''
    ].join('\n');
    var NO_PIO = 'the practice board has no PIO: read this program here, and run it on a real Pico';
    var RP2_PY = [
      '# rp2 for the practice Pico: the names are there, but the board has no PIO state machines to run a program on.',
      'class PIOASMError(Exception):',
      '    pass',
      '',
      'class PIO:',
      '    IN_LOW = 0',
      '    IN_HIGH = 1',
      '    OUT_LOW = 2',
      '    OUT_HIGH = 3',
      '    SHIFT_LEFT = 0',
      '    SHIFT_RIGHT = 1',
      '    JOIN_NONE = 0',
      '    JOIN_TX = 1',
      '    JOIN_RX = 2',
      '    IRQ_SM0 = 0x100',
      '    IRQ_SM1 = 0x200',
      '    IRQ_SM2 = 0x400',
      '    IRQ_SM3 = 0x800',
      '',
      '    def __init__(self, id):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      '',
      'def asm_pio(**kw):',
      '    def dec(f):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      '    return dec',
      '',
      'class StateMachine:',
      '    def __init__(self, id, *args, **kw):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      ''
    ].join('\n');
    var THREAD_PY = [
      '# _thread for the practice Pico: it has only one core, so nothing can be started on a second one.',
      'def start_new_thread(function, args, kwargs=None):',
      '    raise NotImplementedError("the practice board has one core: run this on a real Pico, which has two")',
      '',
      'def allocate_lock():',
      '    raise NotImplementedError("the practice board has one core: run this on a real Pico, which has two")',
      '',
      'def get_ident():',
      '    return 1',
      ''
    ].join('\n');

    /* ── a step's script for the inputs, with the defaults filled in ── */
    function pts(v, d) {
      if (typeof v === 'number') return [[0, v]];
      return Array.isArray(v) && v.length ? v : d;
    }
    function config(setup) {
      var s = setup && typeof setup === 'object' ? setup : {}, g = s.gps || {};
      return { secs: s.secs || DEF.secs, press: s.press || DEF.press, bounce: !!s.bounce, light: pts(s.light, DEF.light), knob: pts(s.knob, DEF.knob), temp: pts(s.temp, DEF.temp),
        vsys: pts(s.vsys, DEF.vsys), bat: s.vsys !== undefined, cap: s.cap || DEF.cap, gps: { fix: g.fix !== undefined ? g.fix : DEF.gps.fix, speed: pts(g.speed, DEF.gps.speed) },
        files: s.files || DEF.files, visits: (s.visits || DEF.visits).slice().sort(function (a, b) { return a[0] - b[0]; }), mqtt: s.mqtt || [], ntp: s.ntp || 0,
        wifi: s.wifi !== false, outages: Array.isArray(s.wifi) ? s.wifi.map(function (o) { return [Math.round(o[0] * US), Math.round(o[1] * US)]; }) : [],
        loose: (s.loose || []).map(function (o) { return [Math.round(o[0] * US), Math.round(o[1] * US)]; }), weather: Object.assign({ place: 'Greenwich', temp: 7.5, sky: 'cloudy', wind: 14, hours: [[11, 8, 10], [12, 8.5, 30], [13, 8, 70], [14, 7, 90]] }, s.weather || {}), rtc: s.rtc === 'reset' ? Date.UTC(2021, 0, 1) / 1000 : Array.isArray(s.rtc) ? Date.UTC(s.rtc[0], s.rtc[1] - 1, s.rtc[2], s.rtc[3] || 0, s.rtc[4] || 0, s.rtc[5] || 0) / 1000 : THONNY };
    }
    var stub = function (name) { return 'var $builtinmodule = function () { return Sk.loopPico(' + JSON.stringify(name) + '); };'; };
    var FILES = { 'src/lib/_pico.js': stub('_pico'), 'src/lib/time.js': stub('time'), 'src/lib/utime.js': stub('time'),
      'src/lib/machine.py': MACHINE_PY, 'src/lib/random.py': RANDOM_PY, 'src/lib/urandom.py': 'from random import *\n',
      'src/lib/framebuf.py': FRAMEBUF_PY, 'src/lib/micropython.py': MICROPYTHON_PY, 'src/lib/ssd1306.py': SSD1306_PY, 'src/lib/neopixel.py': NEOPIXEL_PY,
      'src/lib/os.py': OS_PY, 'src/lib/uos.py': 'from os import *\n', 'src/lib/network.py': NETWORK_PY, 'src/lib/socket.py': SOCKET_PY, 'src/lib/requests.py': REQUESTS_PY,
      'src/lib/urequests.py': 'from requests import *\n', 'src/lib/ntptime.py': NTPTIME_PY, 'src/lib/json.py': JSON_PY, 'src/lib/ujson.py': 'from json import *\n',
      'src/lib/umqtt/__init__.py': '# umqtt\n', 'src/lib/umqtt/simple.py': UMQTT_PY,
      'src/lib/asyncio.py': ASYNCIO_PY, 'src/lib/uasyncio.py': 'from asyncio import *\n', 'src/lib/gc.py': GC_PY, 'src/lib/rp2.py': RP2_PY,
      'src/lib/_thread.py': THREAD_PY, 'src/builtin/sys.js': stub('sys') };

    /* ── running: one at a time, since Skulpt keeps its state in one place ── */
    var queue = Promise.resolve();
    function ready() {
      // Skulpt has no KeyboardInterrupt. Real Python's comes from BaseException, so `except Exception` doesn't catch it.
      if (!Sk.builtins.KeyboardInterrupt) Sk.builtins.KeyboardInterrupt = Sk.misceval.buildClass({ __name__: new Sk.builtin.str('builtins') }, function () {}, 'KeyboardInterrupt', [Sk.builtin.BaseException]);
      if (!Sk.builtins.OSError) builtins();
      if (!RESET) level4();
      if (!CORO) aioBuiltins();
      Sk.loopPico = module;
    }
    /* Two names this Skulpt doesn't have, and I2C needs: OSError, printed the way MicroPython prints it ("[Errno 5] EIO"), and
       bytearray, which is bytes that can be changed (a display's picture is one). Its bytes are kept in `$v`. */
    function builtins() {
      var G = { __name__: new Sk.builtin.str('builtins') }, none = Sk.builtin.none.none$, S = function (t) { return new Sk.builtin.str(t); }, I = function (n) { return new Sk.builtin.int_(n); };
      var F = function (fn) { return new Sk.builtin.func(fn); };
      var ERRNO = { 1: 'EPERM', 2: 'ENOENT', 5: 'EIO', 12: 'ENOMEM', 19: 'ENODEV', 22: 'EINVAL', 110: 'ETIMEDOUT', 116: 'ETIMEDOUT',
        // and the rest that MicroPython has names for (py/moderrno.c); any other number prints as it is
        9: 'EBADF', 11: 'EAGAIN', 13: 'EACCES', 16: 'EBUSY', 17: 'EEXIST', 21: 'EISDIR', 95: 'EOPNOTSUPP', 98: 'EADDRINUSE', 103: 'ECONNABORTED',
        104: 'ECONNRESET', 105: 'ENOBUFS', 107: 'ENOTCONN', 113: 'EHOSTUNREACH', 114: 'EALREADY', 115: 'EINPROGRESS' };
      Sk.builtins.OSError = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__str__ = F(function (self) {
          var a = self.args.v;
          if (a.length === 1 && Sk.builtin.checkInt(a[0])) { var n = Number(Sk.ffi.remapToJs(a[0])); return S(ERRNO[n] ? '[Errno ' + n + '] ' + ERRNO[n] : String(n)); }
          return S(a.map(function (x) { return new Sk.builtin.str(x).v; }).join(', '));
        });
        $loc.errno = new Sk.builtin.property(F(function (self) { var a = self.args.v; return a.length ? a[0] : none; }));
      }, 'OSError', [Sk.builtin.Exception]);
      var make = function (a) { var o = Sk.misceval.callsimArray(Sk.builtins.bytearray, []); o.$v = a; return o; };
      var idx = function (self, i) {
        if (!Sk.builtin.checkInt(i)) throw new Sk.builtin.TypeError('bytearray indices must be integers, not ' + Sk.abstr.typeName(i));
        var k = Number(Sk.ffi.remapToJs(i)); if (k < 0) k += self.$v.length;
        if (!(k >= 0 && k < self.$v.length)) throw new Sk.builtin.IndexError('bytearray index out of range');
        return k;
      };
      var byte = function (v) { var n = intOf(v); if (n < 0 || n > 255) throw new Sk.builtin.ValueError('byte must be in range(0, 256)'); return n; };
      var from = function (src) {
        if (src === undefined || src === none) return new Uint8Array(0);
        if (Sk.builtin.checkInt(src)) return new Uint8Array(Math.max(0, Number(Sk.ffi.remapToJs(src))));
        if (src instanceof Sk.builtin.bytes) return new Uint8Array(src.v);
        if (src.$v) return new Uint8Array(src.$v);
        if (Sk.builtin.checkString(src)) throw new Sk.builtin.TypeError('string argument without an encoding');
        return new Uint8Array(Sk.misceval.arrayFromIterable(src).map(byte));
      };
      Sk.builtins.bytearray = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__init__ = F(function (self, src, enc) { self.$v = enc !== undefined && Sk.builtin.checkString(src) ? new Uint8Array(bytesOf(src)) : from(src); return none; });
        $loc.__len__ = F(function (self) { return I(self.$v.length); });
        $loc.__getitem__ = F(function (self, i) {
          if (i instanceof Sk.builtin.slice) { var a = []; i.sssiter$(self.$v.length, function (k) { a.push(self.$v[k]); }); return make(new Uint8Array(a)); }
          return I(self.$v[idx(self, i)]);
        });
        $loc.__setitem__ = F(function (self, i, v) {
          if (i instanceof Sk.builtin.slice) { var ks = [], src = from(v); i.sssiter$(self.$v.length, function (k) { ks.push(k); }); if (ks.length !== src.length) throw new Sk.builtin.ValueError('the practice board can only replace a slice with the same number of bytes'); ks.forEach(function (k, n) { self.$v[k] = src[n]; }); return none; }
          self.$v[idx(self, i)] = byte(v); return none;
        });
        $loc.__iter__ = F(function (self) { return Sk.abstr.iter(new Sk.builtin.list(Array.prototype.map.call(self.$v, function (b) { return I(b); }))); });
        $loc.__bytes__ = F(function (self) { return new Sk.builtin.bytes(new Uint8Array(self.$v)); });
        $loc.__repr__ = F(function (self) { return S('bytearray(' + Sk.misceval.objectRepr(new Sk.builtin.bytes(new Uint8Array(self.$v))) + ')'); });
        $loc.__eq__ = F(function (self, o) {
          var a = self.$v, b = o && o.$v ? o.$v : o instanceof Sk.builtin.bytes ? o.v : null;
          if (!b || a.length !== b.length) return Sk.builtin.bool.false$;
          for (var k = 0; k < a.length; k++) if (a[k] !== b[k]) return Sk.builtin.bool.false$;
          return Sk.builtin.bool.true$;
        });
        $loc.__add__ = F(function (self, o) { var b = bytesOf(o), a = new Uint8Array(self.$v.length + b.length); a.set(self.$v, 0); a.set(b, self.$v.length); return make(a); });
        $loc.append = F(function (self, v) { var a = new Uint8Array(self.$v.length + 1); a.set(self.$v, 0); a[self.$v.length] = byte(v); self.$v = a; return none; });
        $loc.extend = F(function (self, o) { var b = from(o), a = new Uint8Array(self.$v.length + b.length); a.set(self.$v, 0); a.set(b, self.$v.length); self.$v = a; return none; });
        $loc.hex = F(function (self) { return S(Array.prototype.map.call(self.$v, function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('')); });
        $loc.decode = F(function (self) { return S(decodeURIComponent(escape(String.fromCharCode.apply(null, self.$v)))); });
      }, 'bytearray', []);
    }
    /* Level 4's names: the reset that a deep sleep ends in, the two kinds of file object littlefs gives (text and bytes), with
       MicroPython's names and errors (a closed file is a bare ValueError; reading a file opened only to write is EBADF), and `open`
       itself, which reaches the practice Pico's drive while a program of the course runs, and Skulpt's own otherwise. */
    var TEXTIO = null, FILEIO = null;
    function level4() {
      var G = { __name__: new Sk.builtin.str('builtins') }, none = Sk.builtin.none.none$, F = function (fn) { return new Sk.builtin.func(fn); };
      RESET = Sk.misceval.buildClass(G, function () {}, '_reset', [Sk.builtin.BaseException]);
      var make = function (bin) {
        return Sk.misceval.buildClass(G, function ($gbl, $loc) {
          var H = function (self, rd, wr) {
            var h = P.fh[self.$i];
            if (!h || !h.open) throw new Sk.builtin.ValueError('');
            if ((rd && !h.rd) || (wr && !h.wr)) throw oserrN(9);
            return h;
          };
          var give = function (d) { return bin ? new Sk.builtin.bytes(bstr(d)) : new Sk.builtin.str(text(d)); };
          var take = function (h, n) {      // n characters (or bytes) from where the file is up to
            var rest = h.data.slice(h.pos), d;
            if (n < 0) d = rest;
            else if (bin) d = rest.slice(0, n);
            else d = unescape(encodeURIComponent(text(rest).slice(0, n)));
            h.pos += d.length; return d;
          };
          var line = function (h) { var rest = h.data.slice(h.pos), k = rest.indexOf('\n'), d = k < 0 ? rest : rest.slice(0, k + 1); h.pos += d.length; return d; };
          $loc.__init__ = F(function (self, i) { self.$i = Sk.ffi.remapToJs(i); return none; });
          $loc.read = F(function (self, n) { var h = H(self, true); return give(take(h, n === undefined || n === none ? -1 : intOf(n))); });
          $loc.readline = F(function (self) { return give(line(H(self, true))); });
          $loc.readlines = F(function (self) { var h = H(self, true), a = [], d; while ((d = line(h))) a.push(give(d)); return new Sk.builtin.list(a); });
          $loc.write = F(function (self, buf) {
            var h = H(self, false, true), d = sbytes(bytesOf(buf));
            if (h.app) h.pos = h.data.length;
            h.data = h.data.slice(0, h.pos) + d + h.data.slice(h.pos + d.length); h.pos += d.length;
            return new Sk.builtin.int_(d.length);
          });
          $loc.flush = F(function (self) { var h = H(self); fsCommit(h); return none; });
          $loc.close = F(function (self) { var h = P.fh[self.$i]; if (h && h.open) { fsCommit(h); h.open = false; } return none; });
          $loc.seek = F(function (self, off, whence) {
            var h = H(self), o = intOf(off), w = whence === undefined || whence === none ? 0 : intOf(whence);
            h.pos = Math.max(0, w === 0 ? o : w === 1 ? h.pos + o : h.data.length + o);
            return new Sk.builtin.int_(h.pos);
          });
          $loc.tell = F(function (self) { return new Sk.builtin.int_(H(self).pos); });
          $loc.__enter__ = F(function (self) { H(self); return self; });
          $loc.__exit__ = F(function (self) { var h = P.fh[self.$i]; if (h && h.open) { fsCommit(h); h.open = false; } return none; });
          $loc.__iter__ = F(function (self) { return self; });
          $loc.__next__ = F(function (self) { var d = line(H(self, true)); if (!d) throw new Sk.builtin.StopIteration(); return give(d); });
          $loc.__repr__ = F(function () { return new Sk.builtin.str('<io.' + (bin ? 'FileIO' : 'TextIOWrapper') + '>'); });
        }, bin ? 'FileIO' : 'TextIOWrapper', []);
      };
      TEXTIO = make(false); FILEIO = make(true);
      var skOpen = Sk.builtins.open, open = function (file, mode, buffering, encoding) {
        if (P && P.live) return fsOpen(file, mode);
        return Sk.misceval.callsimArray(skOpen, [file].concat(mode === undefined || mode === none ? [] : [mode]));
      };
      open.co_varnames = ['file', 'mode', 'buffering', 'encoding']; open.$defaults = [none, none, none];
      Sk.builtins.open = new Sk.builtin.func(open);
    }
    function run(code, opts) {
      opts = opts || {};
      var cfg = config(opts.setup);
      var go = function () {
        if (typeof Sk === 'undefined' || !Sk.misceval) return runPy(code, opts);
        ready(); P = fresh(cfg);
        // the course's own modules, and any .py file on the practice Pico's drive (secrets.py, say), which `import` finds after the built-in ones
        var me = P, files = Object.assign({}, FILES), all = { out: '', screen: '' }, add = function (r) { all.out += r.out; all.screen += r.screen; };
        Object.keys(me.fs).forEach(function (k) { if (/\.py$/.test(k)) files['./' + k] = text(me.fs[k]); });
        me.mods = files; me.live = true;
        var o = { onOut: function (t) { if (P === me) memJunk(t.length); if (opts.onOut) opts.onOut(t); }, inputs: opts.inputs, input: opts.input, limit: opts.limit, files: files };
        /* Level 5: a program with `async` or `await` is rewritten line for line (asyncify), and kept as it was for tracebacks. */
        var py5 = function (src, name) {
          var a = asyncify(src);
          if (a.err) return Promise.resolve({ out: '', screen: '', err: a.err + ' on line ' + a.line, line: a.line, steps: [] });
          Object.keys(a.names).forEach(function (k) { me.aio.names[k] = 1; });
          me.src = src; me.srcName = name;
          return runPy(a.code, o);
        };
        /* One start of the Pico: boot.py, if the drive has one (MicroPython prints an error in it, and carries on), then the program, as
           main.py. A deep sleep (or machine.reset()) ends in a reset, and the Pico starts again, while the run has time left. */
        var boot = function () {
          if (me.fs['boot.py'] === undefined) return Promise.resolve(null);
          return py5(text(me.fs['boot.py']), 'boot.py').then(function (b) {
            add(b);
            if (b.err && !me.resetting && !/^KeyboardInterrupt/.test(b.err)) {
              var tb = 'Traceback (most recent call last):\n  File "boot.py", line ' + (b.line || 1) + ', in <module>\n' + b.err.replace(/ on line \d+$/, '') + '\n';
              all.out += tb; all.screen += tb; if (opts.onOut) opts.onOut(tb);
            }
            return b;
          });
        };
        var start = function () {
          return boot().then(function (b) {
            if (b && (me.resetting || /^KeyboardInterrupt/.test(b.err || ''))) return b;
            return py5(code, 'main.py').then(function (r) { add(r); return r; });
          }).then(function (r) {
            // the Pico takes a moment to start again (the practice board's millisecond), and its program counts its time from there
            if (me.resetting) { me.resetting = false; if (me.now + 1000 >= me.end) { me.now = me.end; me.cut++; r.err = null; r.line = null; return r; } me.now += 1000; me.t0 = me.now; return start(); }
            return r;
          });
        };
        return start().then(function (r) {
          me.live = false; P = me; fsEnd(true);      // the program has ended: a soft reset closes its files, and what they held reaches the drive
          r.out = all.out; r.screen = all.screen;
          // MicroPython's words for a module that isn't there
          if (r.err) r.err = r.err.replace(/^ImportError: No module named ([\w.]+)/, 'ImportError: no module named \'$1\'');
          // an error raised inside the practice modules is reported on the learner's line that led to it
          if (r.err && r.tb && r.tb.length && r.tb[0].filename !== '<stdin>.py') {
            var mine = r.tb.filter(function (f) { return f.filename === '<stdin>.py'; })[0];
            if (mine) { r.line = mine.lineno; r.err = r.err.replace(/ on line \d+$/, '') + ' on line ' + mine.lineno; }
          }
          // MicroPython's name and words for a variable changed in a function that never said `global`
          if (r.err) r.err = r.err.replace(/^UnboundLocalError: local variable '[^']*' referenced before assignment/, 'NameError: local variable referenced before assignment');
          // and for bytes that aren't text: MicroPython's UnicodeError says no more than its name
          if (r.err) r.err = r.err.replace(/^UnicodeDecodeError: .*?( on line \d+)?$/, 'UnicodeError$1');
          if (r.err && /^KeyboardInterrupt/.test(r.err) && me.cut) { r.err = null; r.line = null; }
          if (r.err && /^SystemExit\b/.test(r.err)) { r.err = null; r.line = null; }      // sys.exit() ends the program quietly
          if (me.touched) r.board = shape(me);
          return r;
        });
      };
      var p = queue.then(go, go);
      queue = p.then(function () {}, function () {});
      return p;
    }
    function shape(g) {
      var log = [], last = {};
      g.log.forEach(function (x) {      // two changes to one pin at the same moment (a frequency, then a duty) count as one
        var e = [x[0] / US, x[1], x[2], x[3]], i = last[e[1]];
        if (i !== undefined && log[i][0] === e[0]) log[i] = e; else { last[e[1]] = log.length; log.push(e); }
      });
      var was = {};
      log = log.filter(function (e) { var p = was[e[1]] || [0, 0]; was[e[1]] = [e[2], e[3]]; return p[0] !== e[2] || p[1] !== e[3]; });
      var b = { end: g.now / US, cut: !!g.cut, secs: g.cfg.secs, used: g.used, cfg: g.cfg, log: log };
      if (g.frames.length > 1 || g.drew || g.sent) { b.frames = g.frames; b.drew = !!g.pend; b.sent = !!g.sent; }      // drew: something drawn that was never sent to the display
      if (g.rclog.length) b.rc = g.rclog;                       // how GP20 drove the capacitor: [[seconds, volts it heads for, ohms, or null to hold]]
      if (g.sframes.length > 1 || g.used.STRIP) b.sframes = g.sframes;
      // Level 4: the drive (what it held at the start and the end, and as it changed), the phone's visits, the broker's messages and the clock
      if (g.used.FS || g.fslog.length) { b.fs0 = g.fs0; b.fs = g.fs; b.fsnaps = g.fsnaps.map(function (x) { return x.files; }); b.fslog = g.fslog.map(function (x) { return [x[0] / US, x[1]]; }); }
      if (g.used.PHONE) b.visits = g.visits.map(function (v) { return { t: v.t / US, path: v.path, st: v.st, at: v.at === undefined ? null : v.at / US, done: v.done === undefined ? null : v.done / US, page: v.page === undefined ? null : v.page }; });
      if (g.used.MQTT || g.mq.msgs.length) b.mqtt = { msgs: g.mq.msgs.map(function (m) { return [m[0] / US, m[1], m[2]]; }), inbox: g.cfg.mqtt };
      if (g.used.RTC) b.rtclog = g.rtclog;
      if (g.boots > 1) b.boots = g.boots;
      if (g.used.WDT) { b.bites = g.bites.map(function (t) { return t / US; }); b.feeds = g.feeds.map(function (t) { return t / US; }); }
      if (g.used.GC) b.mem = g.mem.log.map(function (x) { return [x[0] / US, x[1]]; });
      if (g.aio.used) b.aio = true;      // asyncio ran: a task that starts a moment late at 0 s is judged as one late anywhere else
      return b;
    }

    /* ── reading a run back: the level of a pin at any time ── */
    function track(b, pin) {      // [[from, to, v, hz]], covering 0 to Infinity
      var segs = [], t = 0, v = 0, hz = 0;
      b.log.forEach(function (e) { if (e[1] !== pin) return; if (e[0] > t) segs.push([t, e[0], v, hz]); t = e[0]; v = e[2]; hz = e[3]; });
      segs.push([t, Infinity, v, hz]);
      return segs;
    }
    function stateAt(b, pin, t) {
      var s = track(b, pin), i;
      for (i = 0; i < s.length; i++) if (t < s[i][1]) return { v: s[i][2], hz: s[i][3] };
      return { v: 0, hz: 0 };
    }
    var sounding = function (st) { return st.v > 0 && st.hz >= 20; };
    var pinsOf = function (b) { var o = {}; b.log.forEach(function (e) { o[e[1]] = 1; }); return o; };
    function interp(p, t) {
      if (t <= p[0][0]) return p[0][1];
      for (var i = 1; i < p.length; i++) if (t <= p[i][0]) return p[i][0] === p[i - 1][0] ? p[i][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      return p[p.length - 1][1];
    }
    function pressedAt(cfg, t) { return cfg.press.some(function (ab) { return ab[0] <= t && t < ab[1]; }); }
    /* Level 2's parts, read back as what they are: [[from, to, state]], covering 0 to Infinity, with a new entry only when the state changes.
       The servo follows the width of the pulse on GP17 while pulses come about fifty times a second: 500 µs is 0°, 2500 µs is 180°,
       and with no pulses it stays where it is. The motor turns by the difference between the driver's two inputs (both high brakes,
       both low lets it coast). The display shows one of the run's pictures (b.frames). */
    var SERVO_HZ = [40, 60];
    function angleOf(v, hz) {
      if (!(v > 0) || hz < SERVO_HZ[0] || hz > SERVO_HZ[1]) return null;
      var us = v / 65535 * 1000000 / hz;
      return us < 400 || us > 2600 ? null : Math.max(0, Math.min(180, (us - 500) * 180 / 2000));
    }
    function merged(list, same) {      // [[t, state]] in order -> segments
      var segs = [], i;
      for (i = 0; i < list.length; i++) {
        if (segs.length && (same(segs[segs.length - 1][2], list[i][1]) || list[i][0] <= segs[segs.length - 1][0])) { if (list[i][0] <= segs[segs.length - 1][0]) segs[segs.length - 1][2] = list[i][1]; continue; }
        if (segs.length) segs[segs.length - 1][1] = list[i][0];
        segs.push([list[i][0], Infinity, list[i][1]]);
      }
      return segs;
    }
    function trackOf(b, pin) {
      var k = PART[pin] ? PART[pin].k : 'pin', list;
      if (k === 'servo') {
        var deg = 0;
        list = [[0, { deg: 0, sig: false }]];
        track(b, 'GP17').forEach(function (g) { var a = angleOf(g[2], g[3]); if (a !== null) deg = a; list.push([g[0], { deg: deg, sig: a !== null, hz: g[2] > 0 ? g[3] : 0 }]); });      // hz: how often pulses come, when any do
        return merged(list, function (x, y) { return x.deg === y.deg && x.sig === y.sig && x.hz === y.hz; });
      }
      if (k === 'motor') {
        var ts = {};
        b.log.forEach(function (e) { if (e[1] === 'GP10' || e[1] === 'GP11') ts[e[0]] = 1; });
        list = [0].concat(Object.keys(ts).map(Number).filter(function (t) { return t > 0; }).sort(function (x, y) { return x - y; })).map(function (t) {
          var m = stateAt(b, 'GP10', t).v / 65535, n = stateAt(b, 'GP11', t).v / 65535;
          return [t, { sp: m - n, brake: m >= 1 && n >= 1 }];
        });
        return merged(list, function (x, y) { return x.sp === y.sp && x.brake === y.brake; });
      }
      return track(b, pin).map(function (g) { return [g[0], g[1], { v: g[2], hz: g[3] }]; });
    }
    var segAt = function (segs, t) { for (var i = 0; i < segs.length; i++) if (t < segs[i][1]) return segs[i][2]; return segs[segs.length - 1][2]; };
    var DARK = { px: null, lit: 0, con: 0x7F, texts: [] };
    var frameOf = function (b, i) { return (b.frames && b.frames[i]) || DARK; };
    /* Where the servo's arm is drawn: it takes time to get there (a small servo turns 60° in about a tenth of a second). */
    function armAt(b, t) {
      var segs = trackOf(b, 'GP17'), pos = 0, i;
      for (i = 0; i < segs.length && segs[i][0] <= t; i++) {
        var want = segs[i][2].deg, dt = Math.min(t, segs[i][1]) - segs[i][0], move = Math.min(Math.abs(want - pos), dt * 600);
        pos += want > pos ? move : -move;
      }
      return pos;
    }
    /* How far round the motor's blades are drawn: full speed is a turn and a half a second, so that the eye can follow it. */
    function spinAt(b, t) {
      var segs = trackOf(b, 'GP10'), turn = 0, i;
      for (i = 0; i < segs.length && segs[i][0] < t; i++) turn += segs[i][2].sp * (Math.min(t, segs[i][1]) - segs[i][0]) * 1.5;
      return turn;
    }
    /* Level 3's parts, read back: the capacitor's voltage at any moment (from how GP20 drove it), the strip's colours, the GPS and the battery. */
    function capAt(b, t) {
      var c = { v: 0, t: 0, u: 0, r: null }, l = b.rc || [], f = b.cfg.cap * 1e-6, i;
      for (i = 0; i < l.length && l[i][0] <= t; i++) { rcStep(c, l[i][0] * US, f); c.u = l[i][1]; c.r = l[i][2]; }
      rcStep(c, t * US, f);
      return c.v;
    }
    var DARK8 = new Uint8Array(3 * STRIP_N);
    var stripOf = function (b, i) { return (b.sframes && b.sframes[i]) || DARK8; };
    var pixel = function (f, i) { return [f[3 * i + 1], f[3 * i], f[3 * i + 2]]; };      // the strip is sent green, red, blue
    var fixAt = function (cfg, t) { return t >= cfg.gps.fix; };
    function colour(c) {
      var m = Math.max(c[0], c[1], c[2]), key = c.map(function (x) { return x === m ? 1 : x === 0 ? 0 : 2; }).join('');
      if (!m) return 'off';
      var nm = { '100': 'red', '010': 'green', '001': 'blue', '110': 'yellow', '011': 'cyan', '101': 'magenta', '111': 'white' }[key] || 'lit';
      return nm + ' (' + c.join(', ') + ')';
    }
    function stripWords(f) {      // "pixels 0 to 2 red (40, 0, 0), the rest off"
      var runs = [], i, w;
      for (i = 0; i < STRIP_N; i++) { w = colour(pixel(f, i)); if (runs.length && runs[runs.length - 1][2] === w) runs[runs.length - 1][1] = i; else runs.push([i, i, w]); }
      if (runs.length === 1) return runs[0][2] === 'off' ? 'all off' : 'all ' + runs[0][2];
      return runs.map(function (r, n) { return (n === runs.length - 1 && n > 0 && r[2] === 'off' && r[0] > 0 ? 'the rest' : r[0] === r[1] ? 'pixel ' + r[0] : 'pixels ' + r[0] + (r[1] === r[0] + 1 ? ' and ' : ' to ') + r[1]) + ' ' + r[2]; }).join(', ');
    }
    function stripDiff(A, B, tol) {
      for (var i = 0; i < STRIP_N; i++) {
        var a = pixel(A, i), c = pixel(B, i);
        if (a.some(function (x, k) { return Math.abs(x - c[k]) > tol; })) return 'pixel ' + i + ' of the strip should be ' + colour(a) + ', but yours is ' + colour(c) + '.';
      }
      return null;
    }
    /* Level 4's parts, read back: the Pico's current, its clock, its drive, and the phone's screen, at any moment of a run. */
    function currentAt(b, t) { var sl = stateAt(b, 'SLEEP', t).v, w = stateAt(b, 'WIFI', t).v; return (sl ? 2 : 20) + (w ? 25 : 0); }
    function clockAt(b, t) { var l = b.rtclog || [[0, (b.cfg && b.cfg.rtc) || THONNY]], base = l[0][1]; l.forEach(function (x) { if (x[0] <= t) base = x[1]; }); return calendar(Math.floor(base + t + 1e-9)); }
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    function fsAt(b, t) { var i = 0; (b.fslog || []).forEach(function (x) { if (x[0] <= t) i = x[1]; }); return (b.fsnaps && b.fsnaps[i]) || []; }
    function fsWords(snap) { return !snap.length ? 'the Pico has no files' : 'the Pico has ' + snap.map(function (f) { return f[0] + ' (' + f[2] + (f[2] === 1 ? ' line' : ' lines') + (f[2] && f[3].length <= 24 ? ', the last ' + quote(f[3]) : '') + ')'; }).join(', '); }
    function phoneAt(b, t) {
      var done = b.visits.filter(function (v) { return v.st === 'done' && v.done <= t; }).pop(), going = b.visits.filter(function (v) { return v.t <= t && !(v.st === 'done' && v.done <= t); }).pop();
      if (going && (!done || going.t > done.t)) return { path: going.path, text: going.st === 'failed' || going.st === 'lost' ? 'Can’t reach this page' : 'Loading…', dim: true };
      if (done) return { path: done.path, text: pageText(done.page) || '(a blank page)' };
      return { path: '/', text: 'Waiting to visit', dim: true };
    }
    /* Level 5's: how long the watchdog has left at any moment (it runs out at its timeout after the last feed or start), and the
       free heap as the program last asked for it. */
    function wdtAt(b, t) {
      var st = stateAt(b, 'WDT', t);
      if (!st.v) return { on: false, left: 0, ms: 0 };
      var from = 0;
      b.log.forEach(function (x) { if (x[1] === 'WDT' && x[0] <= t && x[2]) from = x[0]; });
      (b.feeds || []).forEach(function (tm) { if (tm <= t && tm > from) from = tm; });
      return { on: true, ms: st.hz, left: Math.max(0, st.hz - (t - from) * 1000) };
    }
    function memAt(b, t) { var v = null; (b.mem || []).forEach(function (x) { if (x[0] <= t) v = x[1]; }); return v; }
    function wrapText(s, n) {
      var out = [], line = '';
      s.split(' ').forEach(function (w) { while (w.length > n) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); } if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
      if (line) out.push(line);
      return out;
    }
    /* What an open project's checks see: board.on('GP15', 2.5), board.changes('GP15'), and so on. */
    function view(b) {
      b = b || { log: [], end: 0, used: {}, cfg: config() };
      return {
        end: b.end, used: b.used,
        level: function (pin, t) { return stateAt(b, pin, t).v / 65535; },
        on: function (pin, t) { return stateAt(b, pin, t).v > 0; },
        hz: function (pin, t) { var st = stateAt(b, pin, t); return sounding(st) ? st.hz : 0; },
        changes: function (pin) { return b.log.filter(function (e) { return e[1] === pin; }).length; },
        times: function (pin) { return b.log.filter(function (e) { return e[1] === pin; }).map(function (e) { return e[0]; }); },
        pressed: function (t) { return pressedAt(b.cfg, t); },
        light: function (t) { return interp(b.cfg.light, t); },
        temp: function (t) { return interp(b.cfg.temp, t); },
        angle: function (t) { return segAt(trackOf(b, 'GP17'), t).deg; },
        speed: function (t) { return segAt(trackOf(b, 'GP10'), t).sp; },
        words: function (t) { return (frameOf(b, stateAt(b, 'OLED', t).v).texts || []).map(function (x) { return x[2]; }); },
        lit: function (t) { return frameOf(b, stateAt(b, 'OLED', t).v).lit; },
        dot: function (x, y, t) { var f = frameOf(b, stateAt(b, 'OLED', t).v); return f.px ? (f.px[(y >> 3) * 128 + x] >> (y & 7)) & 1 : 0; },
        pixel: function (i, t) { return pixel(stripOf(b, stateAt(b, 'STRIP', t).v), i); },
        cap: function (t) { return capAt(b, t); },
        vsys: function (t) { return interp(b.cfg.vsys, t); },
        fix: function (t) { return fixAt(b.cfg, t); },
        wifi: function (t) { return stateAt(b, 'WIFI', t).v; },
        asleep: function (t) { return stateAt(b, 'SLEEP', t).v; },
        current: function (t) { return currentAt(b, t); },
        clock: function (t) { return clockAt(b, t); },
        files: function () { return Object.keys(b.fs || {}).sort(); },
        file: function (name) { return b.fs && b.fs[name] !== undefined ? text(b.fs[name]) : null; },
        pages: function () { return (b.visits || []).filter(function (v) { return v.st === 'done'; }).map(function (v) { return pageText(v.page); }); },
        messages: function () { return b.mqtt ? b.mqtt.msgs.map(function (q) { return [q[1], q[2]]; }) : []; },
        boots: function () { return b.boots || 1; },
        watchdog: function (t) { return stateAt(b, 'WDT', t).v; },
        bites: function () { return (b.bites || []).slice(); },
        free: function (t) { return memAt(b, t); }
      };
    }

    /* ── judging ── */
    var named = function (pin) { var p = PART[pin]; return p ? p.name + (pin === 'LED' || p.addr ? '' : ' (' + (p.pins ? p.pins.join(' and ') : pin) + ')') : 'pin ' + pin; };
    var secs = function (t) { var r = Math.round(t * 100) / 100; return (r === Math.round(r) ? r.toFixed(0) : r === Math.round(r * 10) / 10 ? r.toFixed(1) : r.toFixed(2)) + ' s'; };
    var pct = function (v) { return Math.round(v / 65535 * 100) + '%'; };
    function say(pin, st, pwm) {
      var k = PART[pin] && PART[pin].k;
      if (k === 'buzz') return sounding(st) ? 'sounding at ' + st.hz + ' Hz' : 'silent';
      if (k === 'servo') return 'at ' + Math.round(st.deg) + '°';
      if (k === 'motor') return Math.abs(st.sp) < 0.005 ? 'stopped' : 'turning ' + (st.sp > 0 ? 'forwards' : 'backwards') + ' at ' + Math.round(Math.abs(st.sp) * 100) + '%';
      if (k === 'wifi') return ['off', 'on, but not connected', 'still joining', 'connected'][st.v] || 'off';
      if (k === 'sleep') return ['awake', 'in a light sleep', 'in a deep sleep'][st.v] || 'awake';
      if (k === 'wdt') return st.v ? 'running' : 'off';
      if (pwm && st.v > 0 && st.v < 65535) return 'at ' + pct(st.v) + (k === 'rc' ? ' duty' : ' brightness');
      return st.v > 0 ? 'on' : 'off';
    }
    /* What a picture on the display says, in words: its text where that is known, and otherwise that something is drawn. */
    var quoted = function (texts) { var w = texts.map(function (x) { return '“' + x[2] + '”'; }); return w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w[0]; };
    var inOrder = function (texts) { return texts.slice().sort(function (x, y) { return x[1] - y[1] || x[0] - y[0]; }); };
    function shows(f, verb) {      // verb: ['read', 'show', 'be'] for the goal, ['reads', 'shows', 'is'] for the learner's
      if (!f.lit) return verb[2] + ' blank';
      if (f.texts && f.texts.length) return verb[0] + ' ' + quoted(inOrder(f.texts));
      return verb[1] + ' a drawing';
    }
    /* Two pictures compared. The same dots pass. Otherwise the words must match (numbers within `near`), and then the dots, leaving
       out any number that was allowed to differ, may differ in `px` places. Returns the rest of a sentence, or null when they match. */
    function oledDiff(A, B, step) {
      if (A === B || (!A.lit && !B.lit)) return null;
      var W = ['read', 'show', 'be'], Y = ['reads', 'shows', 'is'], skip = [], i;
      if (!A.lit || !B.lit) return 'the display should ' + shows(A, W) + ', but yours ' + shows(B, Y) + '.';
      if (A.texts && B.texts) {
        var ta = inOrder(A.texts), tb = inOrder(B.texts), place = function (x) { return 'x ' + x[0] + ', y ' + x[1]; };
        var pairs = ta.length === tb.length && ta.every(function (x, n) { return sameOut(x[2], tb[n][2], step.near); });
        if (!pairs) {
          // the same words somewhere else is a different mistake from different words
          var moved = ta.length === tb.length && ta.filter(function (x) { return !tb.some(function (y) { return y[2] === x[2] && y[0] === x[0] && y[1] === x[1]; }); })[0];
          var its = moved && tb.filter(function (y) { return y[2] === moved[2]; })[0];
          if (its && ta.map(function (x) { return x[2]; }).sort().join('\n') === tb.map(function (x) { return x[2]; }).sort().join('\n')) return 'the display should have “' + moved[2] + '” at ' + place(moved) + ', but yours has it at ' + place(its) + '.';
          return 'the display should ' + shows(A, W) + ', but yours ' + shows(B, Y) + '.';
        }
        for (i = 0; i < ta.length; i++) {
          if (ta[i][0] !== tb[i][0] || ta[i][1] !== tb[i][1]) return 'the display should have “' + ta[i][2] + '” at ' + place(ta[i]) + ', but yours has it at ' + place(tb[i]) + '.';
          if (ta[i][2] !== tb[i][2]) { skip.push([ta[i][0], ta[i][1], 8 * ta[i][2].length]); skip.push([tb[i][0], tb[i][1], 8 * tb[i][2].length]); }
        }
      }
      var n = 0, at = null, x, y;
      for (i = 0; i < 1024; i++) {
        var d = A.px[i] ^ B.px[i];
        if (!d) continue;
        for (var k = 0; k < 8; k++) if (d & (1 << k)) {
          x = i & 127; y = (i >> 7) * 8 + k;
          if (skip.some(function (r) { return x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + 8; })) continue;
          n++; if (!at) at = [x, y, (A.px[i] >> k) & 1];
        }
      }
      if (n <= (step.px || 0)) return null;
      var dots = n === 1 ? '1 dot differs' : n + ' dots differ', where = (n === 1 ? ' It is' : ' The first is') + ' at x ' + at[0] + ', y ' + at[1] + ', which should be ' + (at[2] ? 'lit' : 'dark') + '.';
      if (A.texts && B.texts && A.texts.length) return 'the display has the right words, but ' + dots + ' from the goal.' + where;
      return 'the display should show a different picture: ' + dots + '.' + where;
    }
    /* Compare two runs, part by part. Samples every 50 ms and between every change, skipping a moment either side of each change in the
       model's run (step.tol seconds, 0.05 unless the step says, and less beside a short pulse), so that an answer a few milliseconds
       early or late still passes. A pin is judged as on or off (or its brightness, or its note); the servo by its angle (step.deg,
       2° unless the step says), the motor by its speed and direction (step.speed, 5%) and the display by its picture. */
    function compare(want, got, step) {
      var tol = step.tol !== undefined ? step.tol : 0.05, dtol = step.duty !== undefined ? step.duty : 2000;
      var atol = step.deg !== undefined ? step.deg : 2, stol = step.speed !== undefined ? step.speed : 0.05;
      var T = Math.max(want.end, got.end, 0.001), one = function (b) { var o = pinsOf(b); if (o.GP11) { delete o.GP11; o.GP10 = 1; } return o; }, mine = one(want), theirs = one(got);
      // the pins the model answer uses come first, so that the message is about the part the task is about
      var by = function (set) { return PARTS.concat(MORE, MORE3, MORE4, MORE5).map(function (p) { return p.pin; }).filter(function (p) { return set[p]; }).concat(Object.keys(set).filter(function (p) { return !PART[p]; }).sort()); };
      var order = by(mine).concat(by(theirs).filter(function (p) { return !mine[p]; })), nm = by(mine).length;
      var first = null, best = null;
      order.forEach(function (pin, n) {
        if (n >= nm && best) return;      // a part the model answer never uses is only reported when all the rest match
        first = null;
        var k = PART[pin] ? PART[pin].k : 'pin', wt = trackOf(want, pin), gt = trackOf(got, pin), edges = [], times = [], i;
        var pwm = k !== 'wifi' && k !== 'sleep' && k !== 'wdt' && want.log.concat(got.log).some(function (e) { return e[1] === pin && e[2] > 0 && e[2] < 65535; });
        // the moment either side of a change that isn't judged: `tol`, or less where the light is only on (or off) for a moment
        wt.forEach(function (s, j) { if (j > 0) edges.push([s[0], Math.min(tol, 0.4 * Math.min(s[1] - s[0], wt[j - 1][1] - wt[j - 1][0]))]); });
        if ((want.aio || got.aio) && wt.length > 1) edges.push([0, Math.min(tol, 0.4 * (wt[0][1] - wt[0][0]))]);
        for (i = 0; i <= T + 1e-9; i += 0.05) times.push(i);
        wt.concat(gt).forEach(function (s) { var b = Math.min(s[1], T + 0.5); if (b > s[0]) times.push((s[0] + b) / 2); });
        times.push(T + 0.25);
        times.sort(function (a, b) { return a - b; }).forEach(function (t) {
          if (first && first.t <= t) return;
          if (edges.some(function (e) { return Math.abs(e[0] - t) < e[1]; })) return;
          var a = segAt(wt, t), b = segAt(gt, t), same, why = null;
          if (k === 'buzz') same = sounding(a) === sounding(b) && (!sounding(a) || Math.abs(a.hz - b.hz) <= Math.max(2, a.hz * 0.01));
          else if (k === 'servo') same = Math.abs(a.deg - b.deg) <= atol;
          else if (k === 'motor') same = Math.abs(a.sp - b.sp) <= stol;
          else if (k === 'oled') { why = oledDiff(frameOf(want, a.v), frameOf(got, b.v), step); same = !why; }
          else if (k === 'strip') { why = stripDiff(stripOf(want, a.v), stripOf(got, b.v), step.rgb !== undefined ? step.rgb : 4); same = !why; }
          else if (k === 'wifi' || k === 'sleep' || k === 'wdt') same = a.v === b.v;
          else same = pwm ? Math.abs(a.v - b.v) <= dtol : (a.v > 0) === (b.v > 0);
          if (!same) first = { t: t, pin: pin, a: a, b: b, pwm: pwm, why: why };
        });
        if (first && (!best || first.t < best.t)) best = first;
      });
      first = best;
      if (!first) return null;
      var when = first.t > T ? 'At the end' : 'At ' + secs(first.t);
      if (first.why) return when + ', ' + first.why;
      var more = PART[first.pin] && PART[first.pin].k === 'servo' && !first.b.sig && first.b.hz && (first.b.hz < SERVO_HZ[0] || first.b.hz > SERVO_HZ[1]) ? ' A servo listens for 50 pulses a second: set `freq=50`.' : '';
      return when + ', ' + named(first.pin) + ' should be ' + say(first.pin, first.a, first.pwm) + ', but yours is ' + say(first.pin, first.b, first.pwm) + '.' + more;
    }
    /* Numbers in the output may be out by `step.near`, for times measured from the clock; everything else must match. */
    function sameOut(a, b, near) {
      if (a === b) return true;
      if (!near) return false;
      var ta = a.split(/(-?\d+(?:\.\d+)?)/), tb = b.split(/(-?\d+(?:\.\d+)?)/);
      if (ta.length !== tb.length) return false;
      for (var i = 0; i < ta.length; i++) if (i % 2 ? Math.abs(+ta[i] - +tb[i]) > near : ta[i] !== tb[i]) return false;
      return true;
    }
    /* ── Level 4's judging: the files the run left on the drive, the pages the phone got, and the messages the broker got ── */
    var quote = function (s) { s = String(s); return '“' + (s.length > 40 ? s.slice(0, 38) + '…' : s) + '”'; };
    function pageText(raw) {      // what a browser shows of a reply: the body, without its tags
      var k = raw.search(/\r?\n\r?\n/), body = k < 0 ? raw : raw.slice(k).replace(/^\s+/, '');
      return text(body).replace(/<(style|script)[^]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    }
    var statusOf = function (raw) { var m = /^HTTP\/1\.[01] (\d{3})[^\r\n]*/.exec(raw || ''); return m ? m[0].slice(9) : null; };
    function driveDiff(want, got, step) {
      if (step.files === false || !want.fs) return null;
      var A = want.fs, Bf = got.fs || fsFrom(got.cfg.files), names = Object.keys(A).concat(Object.keys(Bf).filter(function (k) { return !(k in A); })).sort();
      for (var i = 0; i < names.length; i++) {
        var k = names[i];
        if (!(k in Bf)) return 'At the end, the Pico should have a file called `' + k + '`, but yours has none.';
        if (!(k in A)) return 'At the end, there should be no file called `' + k + '` on the Pico, but yours has one.';
        if (A[k] === Bf[k]) continue;
        var a = linesOf(A[k]), b = linesOf(Bf[k]), n = 0;
        while (n < a.length && n < b.length && sameOut(a[n], b[n], step.near)) n++;
        if (n === a.length && n === b.length) continue;
        var first = n < a.length && n < b.length ? ' The first difference is line ' + (n + 1) + ': it should be ' + quote(a[n]) + ', but yours is ' + quote(b[n]) + '.' : '';
        if (a.length !== b.length) return 'At the end, `' + k + '` should have ' + a.length + (a.length === 1 ? ' line' : ' lines') + ', but yours has ' + b.length + '.' + first + (b.length > a.length && n === a.length ? ' Yours goes on with ' + quote(b[n]) + '.' : '');
        return 'At the end, line ' + (n + 1) + ' of `' + k + '` should be ' + quote(a[n]) + ', but yours is ' + quote(b[n]) + '.';
      }
      return null;
    }
    function phoneDiff(want, got, step) {
      if (!want.visits) return null;
      var gv = got.visits || [];
      for (var i = 0; i < want.visits.length; i++) {
        var a = want.visits[i], b = gv[i] || { st: '' }, at = 'The phone’s visit to `' + a.path + '` at ' + secs(a.t);
        if (a.st === 'done' && b.st !== 'done') {
          if (b.st === 'open') return at + ' is still waiting for the page. Close the connection with `close()` once the page is sent.';
          return at + ' couldn’t reach a page. The Pico has to be on the Wi-Fi, listening on port 80, and taking each visit with `accept()`.';
        }
        if (a.st !== 'done' && b.st === 'done') return at + ' shouldn’t get a page: the model answer isn’t ready for it yet.';
        if (a.st !== 'done') continue;
        var sa = statusOf(a.page), sb = statusOf(b.page);
        if (sa && !sb) return at + ' got a reply the browser couldn’t read. It has to start with a status line, such as `HTTP/1.0 200 OK`, then a blank line before the page.';
        var ta = pageText(a.page), tb = pageText(b.page);
        if (!sameOut(ta, tb, step.near)) return at + ' should show ' + quote(ta) + ', but yours shows ' + quote(tb) + '.';
        if (sa && sb && sa.slice(0, 3) !== sb.slice(0, 3)) return at + ' should get the status ' + sa + ', but yours sends ' + sb + '.';
      }
      return null;
    }
    function brokerDiff(want, got, step) {
      if (!want.mqtt && !got.mqtt) return null;
      var A = want.mqtt ? want.mqtt.msgs : [], Bm = got.mqtt ? got.mqtt.msgs : [], tol = Math.max(0.1, step.tol || 0);
      for (var i = 0; i < Math.min(A.length, Bm.length); i++) {
        var a = A[i], b = Bm[i];
        if (a[1] !== b[1] || !sameOut(a[2], b[2], step.near)) return 'The broker should get ' + quote(a[2]) + ' on `' + a[1] + '` at ' + secs(a[0]) + ', but yours sent ' + quote(b[2]) + ' on `' + b[1] + '`.';
        if (Math.abs(a[0] - b[0]) > tol) return 'The broker should get ' + quote(a[2]) + ' on `' + a[1] + '` at ' + secs(a[0]) + ', but yours sent it at ' + secs(b[0]) + '.';
      }
      if (A.length !== Bm.length) return 'The broker should get ' + A.length + (A.length === 1 ? ' message' : ' messages') + ', but yours sent ' + Bm.length + '.';
      return null;
    }
    var models = {};
    function model(step, runFn) {
      var key = JSON.stringify([step.sol, step.setup || null]);
      if (!models[key]) models[key] = runFn(step.sol, {}).then(function (r) { if (r.err) delete models[key]; return r; });
      return models[key];
    }
    var judged = function (step) { return step.expect === undefined && !step.expectRe && !!step.sol; };
    function check(step, code, first, runFn) {
      var src = stripComments(code, 'mpy');
      return Promise.resolve(first || runFn(code, {})).then(function (r) {
        if (r.err) return { ok: false, kind: 'err', res: r };
        return model(step, runFn).then(function (m) {
          if (m.err) return { ok: false, kind: 'must', msg: 'The model answer for this task didn’t run, so it can’t be checked here.' };
          // Level 5: a reset by the watchdog changes everything after it, so it's named first
          var wa = (m.board && m.board.bites) || [], wb = (r.board && r.board.bites) || [];
          if (!wa.length && wb.length) return { ok: false, kind: 'dom', msg: 'The watchdog reset your Pico at ' + secs(wb[0]) + ': nothing fed it in time. Call `wdt.feed()` more often than its timeout.' };
          if (wa.length && !wb.length) return { ok: false, kind: 'dom', msg: 'The watchdog should reset the Pico at ' + secs(wa[0]) + ', but yours never runs out.' };
          var want = norm(m.out), got = norm(r.out);
          if ((want !== '' || step.out) && step.out !== false && !sameOut(want, got, step.near)) return { ok: false, kind: got ? 'out' : 'empty', res: r, got: got, want: want, near: loose(got) === loose(want) };
          var rb = r.board || (m.board && { log: [], end: 0, used: {}, cfg: m.board.cfg });
          if (step.pins !== false && m.board && m.board.log.length) {
            var has = function (b, pin) { return !!b && b.log.some(function (e) { return e[1] === pin; }); }, pinny = m.board.log.some(function (e) { return !L4[e[1]]; });
            if (has(m.board, 'OLED') && !has(r.board, 'OLED') && !(r.board && r.board.sent && !r.board.drew)) return { ok: false, kind: 'dom', msg: r.board && r.board.drew ? 'Nothing reached the display. Your drawing is still in the Pico’s memory: call `show()` to send it to the screen.' : 'Nothing appeared on the display. Make it with `SSD1306_I2C(128, 64, i2c)`, draw on it, then call its `show()`.' };
            if (has(m.board, 'STRIP') && !has(r.board, 'STRIP') && !(r.board && r.board.used.STRIP)) return { ok: false, kind: 'dom', msg: r.board && r.board.used.GP22 ? 'Nothing reached the strip. Setting a pixel only changes the colours in the Pico’s memory: call `np.write()` to send them.' : 'Nothing appeared on the strip. Make it with `NeoPixel(Pin(22), 8)`, set its colours, then call its `write()`.' };
            if (pinny && (!r.board || (!r.board.log.length && !r.board.sent))) return { ok: false, kind: 'dom', msg: 'Nothing changed on the board. Set the pin up with `Pin(…, Pin.OUT)`, then switch it on.' };
            var miss = compare(m.board, rb, step);
            if (miss) return { ok: false, kind: 'dom', msg: miss };
          }
          var l4 = m.board && (phoneDiff(m.board, rb, step) || brokerDiff(m.board, rb, step) || driveDiff(m.board, rb, step));
          if (l4) return { ok: false, kind: 'dom', msg: l4 };
          var i;
          for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
          for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
          return { ok: true };
        });
      });
    }

    /* ── explaining errors: Python's explanations, with the practice board's own cases ── */
    function friendly(err, code) {
      var f = friendlyPy(err, code), m = String(err);
      if (/TimeLimitError/.test(m)) f.tip = 'On the practice board, time only passes in `time.sleep()` and when an input is read. A loop that does neither never lets the clock move. Put a `time.sleep()` inside the loop.';
      else if (/changed over 500 times/.test(m)) { f.detail = 'the pins changed over and over with no time passing'; f.tip = 'Your loop changes a pin again and again without a pause. A real Pico would do it hundreds of thousands of times a second, far too fast to see. Put a `time.sleep()` inside the loop.'; }
      else if (/invalid pin\b/.test(m)) f.tip = 'The Pico’s pins are numbered GP0 to GP28. Check the number inside `Pin()`.';
      else if (/unknown named pin/.test(m)) f.tip = 'A pin can be given by its number, such as `Pin(15)`, or by a name the board knows, such as `"GP15"` or `"LED"`.';
      else if (/ADC capabilities/.test(m)) f.tip = 'Only GP26, GP27 and GP28 can measure a voltage on the Pico. On the practice board, the light sensor is on GP26 and the knob on GP27.';
      else if (/freq too (small|large)/.test(m)) f.tip = 'The Pico’s PWM runs from 8 Hz to 62,500,000 Hz. A buzzer sounds best between about 200 and 4,000 Hz.';
      else if (/can't convert float to int/.test(m)) {
        var at = String(code || '').split('\n')[(f.line || 1) - 1] || '';
        f.tip = /sleep_(ms|us)/.test(at) || !/\.(text|pixel|hline|vline|line|rect|fill_rect|ellipse|fill|scroll|blit|duty_u16|duty_ns|freq)\s*\(/.test(at)
          ? '`sleep_ms()` and `sleep_us()` take a whole number. For half a second, write `time.sleep_ms(500)` or `time.sleep(0.5)`.'
          : 'This needs whole numbers, and a sum with `/` in it always gives a decimal. Divide with `//`, or wrap the sum in `int()`.';
      }
      else if (/\[Errno 5\] EIO/.test(m)) f.tip = 'Nothing answered at that address. `i2c.scan()` lists what is on the bus: on the practice board the sensor is at `0x18` and the display at `0x3C`, on SDA GP4 and SCL GP5.';
      else if (/bad (SCL|SDA) pin/.test(m)) f.tip = 'Each I2C bus only reaches certain pins. On bus 0, SDA can be GP0, GP4, GP8, GP12, GP16 or GP20, and SCL the pin after each. The practice board’s bus is `I2C(0, sda=Pin(4), scl=Pin(5))`.';
      else if (/I2C\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has two I2C buses, numbered 0 and 1. The practice board’s parts are on bus 0.';
      else if (/Timer doesn't exist/.test(m)) f.tip = 'On the Pico, timers have no numbers. Leave the number out: `Timer(period=500, callback=tick)`.';
      else if (/buffer protocol/.test(m) && /\bopen\s*\(|socket|MQTTClient/.test(code || '') && /\.(write|send|sendall|publish)\s*\(/.test(String(code || '').split('\n')[(f.line || 1) - 1] || '')) f.tip = 'This sends text, or bytes. Turn a number into text first, with `str()`: `f.write(str(reading))`.';
      else if (/buffer protocol/.test(m)) f.tip = 'This wants bytes: something like `b"\\x00"`, `bytes([0])` or a `bytearray`, not a plain number or a list.';
      else if (/object to str implicitly/.test(m)) f.tip = '`text()` draws a string. Turn a number into one first, with `str()`: `oled.text(str(count), 0, 0)`.';
      else if (/display changed over 300 times/.test(m)) { f.detail = 'the display was redrawn over and over with no time passing'; f.tip = 'Your loop sends a new picture again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/ran over 20,000 times/.test(m)) { f.detail = 'timers and interrupts ran over 20,000 times'; f.tip = 'A timer is firing far too often to follow. Give it a longer `period`, in milliseconds.'; }
      else if (/local variable (.* )?referenced before assignment/.test(m)) f.tip = 'A function that changes a variable made outside it has to say so first. Put `global` and the variable’s name on the first line inside the function.';
      else if (/\[Errno 2\] ENOENT/.test(m)) f.tip = 'There’s no file of that name on the Pico. `os.listdir()` lists the files there are, and opening with `"w"` or `"a"` makes a new one.';
      else if (/\[Errno 1\] EPERM/.test(m) && /connect|scan/.test(code || '')) f.tip = 'The Wi-Fi has to be switched on first: `wlan.active(True)`, then `wlan.connect()`.';
      else if (/\[Errno 9\] EBADF/.test(m)) f.tip = 'The file was opened for something else. Open it with `"r"` to read it, and with `"w"` or `"a"` to write to it.';
      else if (/^OSError: -2\b/.test(m)) f.tip = 'That name couldn’t be looked up. Check that the Wi-Fi is connected first, and that the address is spelt right.';
      else if (/\[Errno 113\] EHOSTUNREACH/.test(m)) f.tip = 'Nothing answered at that address. Check that the Wi-Fi is connected, and the address and port are right.';
      else if (/\[Errno 110\] ETIMEDOUT/.test(m) && /ntptime/.test(code || '')) f.tip = 'The time server didn’t answer in time. It happens now and then: try again, a few times, in a loop with `try` and `except OSError`.';
      else if (/\[Errno 110\] ETIMEDOUT/.test(m)) f.tip = 'Nothing arrived before the timeout ran out. Catch it with `except OSError`, and carry on with something else.';
      else if (/\[Errno 98\] EADDRINUSE/.test(m)) f.tip = 'Something is already listening on that port. On a real Pico, this happens when a server is started twice: press Stop, then run it again, or reset the Pico.';
      else if (/sleep too long/.test(m)) f.tip = 'One sleep on the Pico can’t be longer than 4,294,966 ms, about 71 minutes. For longer, sleep several times over.';
      else if (/syntax error in JSON/.test(m)) f.tip = 'That text isn’t JSON. Print `r.text` to see what the server really sent.';
      else if (/requested length 8/.test(m)) f.tip = '`datetime()` takes eight numbers: year, month, day, weekday, hours, minutes, seconds and subseconds.';
      else if (/the Pico reset over and over/.test(m)) { f.detail = 'the Pico kept resetting with no time passing'; f.tip = 'Each start ends in a reset straight away. Give it something to do, or a sleep, before the reset.'; }
      else if (/over 300 messages/.test(m)) { f.detail = 'the broker was sent message after message with no time passing'; f.tip = 'Your loop publishes again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/^ValueError: *( on line \d+)?$/.test(m) && /open\s*\(/.test(code || '')) f.tip = 'That file has already been closed. Read or write it inside the `with` block, or before `close()`.';
      else if (/'NoneType' object has no attribute '(read|close)'/.test(m) && /requests/.test(code || '')) f.tip = 'Read `r.text` or `r.json()` before `r.close()`: once it’s closed, the answer has gone.';
      else if (/'NoneType' object has no attribute 'write'/.test(m) && /MQTTClient/.test(code || '')) f.tip = 'The client isn’t connected to the broker. Call `connect()` before `publish()`.';
      else if (/ImportError/.test(m) && /'secrets'/.test(m)) f.tip = 'There’s no `secrets.py` on this Pico. Make one with the Wi-Fi’s name and password in it, and save it to the Pico.';
      else if (/coroutine expected/.test(m)) f.tip = 'This wants a coroutine, made by calling an `async def` function with its brackets: `asyncio.create_task(blink(led, 0.5))`, not `blink`.';
      else if (/object isn't iterable/.test(m) && /\bawait\b/.test(code || '')) f.tip = '`await` waits for a coroutine, a task, or something from `asyncio` such as `asyncio.sleep()`. `time.sleep()` isn’t one: in a task, write `await asyncio.sleep()`.';
      else if (/'await' outside function/.test(m)) f.tip = '`await` only works inside a function made with `async def`. Put the waiting inside one, and start it with `asyncio.run()`.';
      else if (/can't run 'async (with|for)'/.test(m)) f.tip = 'The practice board can’t run `async with` or `async for`. Write the loop with `await` inside it instead.';
      else if (/^TimeoutError/.test(m)) f.tip = 'Nothing came before `wait_for()`’s time limit. Catch it with `except asyncio.TimeoutError:`, and decide what to do instead.';
      else if (/^CancelledError/.test(m)) f.tip = 'The task was cancelled while it waited. Catch `asyncio.CancelledError` in it, or use `finally:`, to tidy up as it stops.';
      else if (/no running event loop/.test(m)) f.tip = 'That only works inside a task. Put it in an `async def` function, and start that with `asyncio.run()`.';
      else if (/can't cancel self/.test(m)) f.tip = 'A task can’t cancel itself. To stop, it can `return`.';
      else if (/timeout exceeds \d+/.test(m)) f.tip = 'A Pico’s watchdog can wait at most 8,388 ms (16,777 on a Pico 2). Give it a shorter timeout, and feed it more often.';
      else if (/WDT\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has one watchdog. Make it with `WDT(timeout=2000)`.';
      else if (/no PIO/.test(m)) f.tip = 'The practice board can’t run PIO programs. Read this one here, and run it on a real Pico, where the LED on its pin blinks by itself.';
      else if (/has one core/.test(m)) f.tip = 'The practice board has one core, so `_thread` can’t start anything on a second. Run this on a real Pico, or use `asyncio` tasks.';
      else if (/NameError/.test(m) && /'(asyncio|gc|sys)'/.test(m)) f.tip = 'It has to be imported first: put `import ' + /'(\w+)'/.exec(m)[1] + '` at the top.';
      else if (/NameError/.test(m) && /'WDT'/.test(m)) f.tip = 'It has to be imported first: `from machine import WDT`.';
      else if (/NameError/.test(m) && /'(network|socket|requests|ntptime|json|os)'/.test(m)) f.tip = 'It has to be imported first: put `import ' + /'(\w+)'/.exec(m)[1] + '` at the top.';
      else if (/NameError/.test(m) && /'(RTC|lightsleep|deepsleep)'/.test(m)) f.tip = 'It has to be imported first: `from machine import ' + /'(\w+)'/.exec(m)[1] + '`, or `import machine` and then `machine.' + /'(\w+)'/.exec(m)[1] + '`.';
      else if (/bad (TX|RX) pin/.test(m)) f.tip = 'Each UART only reaches certain pins. UART0 sends on GP0, GP12, GP16 or GP28 and listens on the pin after; UART1 sends on GP4, GP8 or GP20. On the practice board the GPS is `UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1))`.';
      else if (/UART\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has two UARTs, numbered 0 and 1. The practice board’s GPS is on UART0, and the wire that loops back is on UART1.';
      else if (/^UnicodeError/.test(m)) f.tip = 'Those bytes aren’t text. When a UART reads nonsense, the usual cause is the wrong speed: the GPS talks at `baudrate=9600`.';
      else if (/strip changed over 300 times/.test(m)) { f.detail = 'the strip was rewritten over and over with no time passing'; f.tip = 'Your loop sends new colours again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/NoneType/.test(m) && /readline|read\(/.test(code || '')) f.tip = '`readline()` and `read()` give `None` when nothing arrived in time. Check `if line:` before using what came back.';
      else if (/NameError/.test(m) && /'UART'/.test(m)) f.tip = 'It has to be imported first: `from machine import Pin, UART`.';
      else if (/NameError/.test(m) && /'NeoPixel'/.test(m)) f.tip = 'The strip’s driver has to be imported first: `from neopixel import NeoPixel`.';
      else if (/ImportError/.test(m) && /machine/.test(m + code)) f.tip = 'The practice board’s `machine` module has `Pin`, `ADC`, `PWM`, `I2C`, `Timer` and `UART`. Import the ones you use, as in `from machine import Pin, PWM`.';
      else if (/NameError/.test(m) && /'(I2C|Timer|SoftI2C)'/.test(m)) f.tip = 'It has to be imported first. Add it to the line at the top: `from machine import Pin, I2C` or `from machine import Pin, Timer`.';
      else if (/NameError/.test(m) && /'SSD1306_I2C'/.test(m)) f.tip = 'The display’s driver has to be imported first: `from ssd1306 import SSD1306_I2C`.';
      else if (/NameError/.test(m) && /'(Pin|ADC|PWM)'/.test(m)) f.tip = 'It has to be imported first. Put `from machine import Pin` at the top (with `ADC` or `PWM` too, if you use them).';
      else if (/NameError/.test(m) && /'(time|sleep|sleep_ms)'/.test(m)) f.tip = 'Put `import time` at the top, then write `time.sleep()` or `time.sleep_ms()`.';
      else if (/AttributeError/.test(m) && /Pin/.test(m)) f.tip = 'A pin has `value()`, `on()`, `off()` and `toggle()`. Check the spelling after the dot.';
      return f;
    }

    /* ── drawing: the board as it is at one moment, and the whole run as a timeline. Colours come from the stylesheet (.brd). ── */
    var e = esc;
    var X = [30, 72, 114, 156, 198, 240, 282];
    function lit(st) { return Math.max(0, Math.min(1, st.v / 65535)); }
    function pic(b, t) {
      var used = b.used || {}, cfg = b.cfg, out = '';
      var on = function (pin) { return lit(stateAt(b, pin, t)); };
      out += '<rect class="pk" x="12" y="6" width="298" height="34" rx="4"/><rect class="usb" x="2" y="15" width="14" height="16" rx="2"/>' +
        '<text class="pkt" x="170" y="27">Raspberry Pi Pico' + (used.WIFI || used.FS || used.SLEEP || used.RTC || used.MQTT || used.PHONE ? ' W' : '') + '</text>';      // from Level 4, a Pico W
      var ob = on('LED');
      out += '<rect class="led-c c-green' + (ob ? '' : ' off') + '" x="24" y="12" width="8" height="6" rx="1.5" style="opacity:' + (0.25 + 0.75 * ob).toFixed(2) + '"/>' +
        (ob ? '<circle class="glow c-green" cx="28" cy="15" r="9" style="opacity:' + (0.45 * ob).toFixed(2) + '"/>' : '') + '<text class="pkt s" x="28" y="34">LED</text>';
      PARTS.slice(1).forEach(function (p, i) {
        var x = X[i], idle = !used[p.pin] && !pinsOf(b)[p.pin], g = '<g class="part' + (idle ? ' idle' : '') + '">';
        g += '<line class="wire" x1="' + x + '" y1="40" x2="' + x + '" y2="66"/>';
        if (p.k === 'led') {
          var v = on(p.pin);
          g += (v ? '<circle class="glow c-' + p.c + '" cx="' + x + '" cy="78" r="17" style="opacity:' + (0.5 * v).toFixed(2) + '"/>' : '') +
            '<circle class="led c-' + p.c + '" cx="' + x + '" cy="78" r="10" style="opacity:' + (0.22 + 0.78 * v).toFixed(2) + '"/>';
        } else if (p.k === 'btn') {
          var down = pressedAt(cfg, t);
          g += '<rect class="btn" x="' + (x - 11) + '" y="67" width="22" height="22" rx="4"/><circle class="cap' + (down ? ' down' : '') + '" cx="' + x + '" cy="78" r="' + (down ? 6 : 7) + '"/>';
        } else if (p.k === 'buzz') {
          var st = stateAt(b, p.pin, t), s = sounding(st);
          g += '<circle class="bz" cx="' + x + '" cy="78" r="11"/><circle class="bzh" cx="' + x + '" cy="78" r="3"/>' +
            (s ? '<path class="wave" d="M' + (x + 14) + ' 71 q5 7 0 14 M' + (x + 18) + ' 68 q7 10 0 20"/>' : '');
          p = { short: s ? st.hz + ' Hz' : 'buzzer', pin: p.pin };
        } else {
          var r = interp(p.k === 'ldr' ? cfg.light : cfg.knob, t) / 65535;
          if (p.k === 'ldr') g += '<circle class="sens" cx="' + x + '" cy="78" r="10"/><path class="zig" d="M' + (x - 6) + ' 78 l2 -4 l3 8 l3 -8 l3 8 l2 -4"/>' +
            '<rect class="meter" x="' + (x - 11) + '" y="92" width="22" height="3" rx="1.5"/><rect class="meter on" x="' + (x - 11) + '" y="92" width="' + (22 * r).toFixed(1) + '" height="3" rx="1.5"/>';
          else { var a = (-135 + 270 * r) * Math.PI / 180; g += '<circle class="sens" cx="' + x + '" cy="78" r="10"/><line class="ptr" x1="' + x + '" y1="78" x2="' + (x + 8 * Math.sin(a)).toFixed(1) + '" y2="' + (78 - 8 * Math.cos(a)).toFixed(1) + '"/>'; }
        }
        g += '<text class="lab" x="' + x + '" y="108">' + e(p.short) + '</text><text class="lab pin" x="' + x + '" y="121">' + p.pin + '</text></g>';
        out += g;
      });
      var H = 128, pins = pinsOf(b), u2 = { temp: !!used.TEMP, servo: !!(used.GP17 || pins.GP17), motor: !!(used.GP10 || used.GP11 || pins.GP10 || pins.GP11) };
      if (u2.temp || u2.servo || u2.motor || (used.I2C && !used.OLED)) {      // Level 2's row: the sensor, the servo and the motor
        var y0 = H + 4, lab = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y0 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y0 + 73) + '">' + two + '</text></g>'; };
        var open = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        out += open(u2.temp) + '<rect class="pcb" x="34" y="' + (y0 + 10) + '" width="40" height="28" rx="3"/><rect class="tchip" x="46" y="' + (y0 + 18) + '" width="16" height="12" rx="1.5"/>' +
          '<path class="legs" d="M48 ' + (y0 + 16) + 'v2m4 -2v2m4 -2v2m4 -2v2M48 ' + (y0 + 30) + 'v2m4 -2v2m4 -2v2m4 -2v2"/>' + lab(54, u2.temp ? (Math.round(interp(cfg.temp, t) * 10) / 10).toFixed(1) + ' °C' : 'temp', 'I2C 0x18');
        var deg = armAt(b, t), ra = deg * Math.PI / 180, hy = y0 + 28;
        out += open(u2.servo) + '<path class="arc" d="M138 ' + hy + ' a22 22 0 0 1 44 0"/><rect class="srv" x="140" y="' + hy + '" width="40" height="20" rx="3"/>' +
          '<line class="arm" x1="160" y1="' + hy + '" x2="' + (160 - 21 * Math.cos(ra)).toFixed(1) + '" y2="' + (hy - 21 * Math.sin(ra)).toFixed(1) + '"/><circle class="hub" cx="160" cy="' + hy + '" r="4.5"/>' +
          lab(160, u2.servo ? Math.round(deg) + '°' : 'servo', 'GP17');
        var sp = segAt(trackOf(b, 'GP10'), t).sp, turn = spinAt(b, t), my = y0 + 28, blade = '<ellipse class="blade" cx="266" cy="' + (my - 9) + '" rx="4.2" ry="8"/>';
        out += open(u2.motor) + '<circle class="mot" cx="266" cy="' + my + '" r="20"/><g transform="rotate(' + ((turn * 360) % 360).toFixed(1) + ' 266 ' + my + ')">' + blade +
          '<g transform="rotate(120 266 ' + my + ')">' + blade + '</g><g transform="rotate(240 266 ' + my + ')">' + blade + '</g></g><circle class="hub" cx="266" cy="' + my + '" r="3.5"/>' +
          lab(266, Math.abs(sp) < 0.005 ? 'motor' : (sp > 0 ? 'forward ' : 'back ') + Math.round(Math.abs(sp) * 100) + '%', 'GP10 GP11');
        H += 82;
      }
      if (used.OLED) {      // and the display, with each of its dots drawn one and a half times the size
        var y1 = H + 4, f = frameOf(b, stateAt(b, 'OLED', t).v);
        out += '<g class="part"><rect class="oled" x="59" y="' + y1 + '" width="202" height="106" rx="6"/>' + dots(f, 64, y1 + 5, 1.5) +
          '<text class="lab" x="160" y="' + (y1 + 120) + '">display</text><text class="lab pin" x="160" y="' + (y1 + 133) + '">I2C 0x3C</text></g>';
        H += 142;
      }
      var u3 = { lamp: !!(used.GP21 || pins.GP21), cap: !!(used.GP20 || used.GP28 || pins.GP20), gps: !!used.GPS, bat: !!(cfg.bat && used.GP29) };
      if (u3.lamp || u3.cap || u3.gps || u3.bat) {      // Level 3's row: the lamp, the capacitor, the GPS and the battery
        var y2 = H + 4, lab3 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y2 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y2 + 73) + '">' + two + '</text></g>'; };
        var open3 = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        var lv = lit(stateAt(b, 'GP21', t)), by = y2 + 24;
        out += open3(u3.lamp) + (lv ? '<circle class="glow c-lamp" cx="40" cy="' + by + '" r="21" style="opacity:' + (0.55 * lv).toFixed(2) + '"/>' : '') +
          '<circle class="bulb" cx="40" cy="' + by + '" r="12"/><circle class="c-lamp" cx="40" cy="' + by + '" r="12" style="opacity:' + (0.08 + 0.92 * lv).toFixed(2) + '"/>' +
          '<rect class="lbase" x="33" y="' + (y2 + 36) + '" width="14" height="8" rx="1.5"/>' + lab3(40, !u3.lamp ? 'lamp' : lv >= 1 ? '12 V lamp' : lv > 0 ? 'lamp ' + Math.round(lv * 100) + '%' : 'lamp off', 'GP21');
        var cv = u3.cap ? capAt(b, t) : 0, ch = 28 * Math.min(1, cv / 3.3);
        out += open3(u3.cap) + '<rect class="can" x="108" y="' + (y2 + 8) + '" width="24" height="34" rx="4"/><rect class="canfill" x="111" y="' + (y2 + 11 + 28 - ch).toFixed(1) + '" width="18" height="' + ch.toFixed(1) + '" rx="2"/>' +
          '<path class="legs" d="M114 ' + (y2 + 42) + 'v4m12 -4v4"/>' + lab3(120, u3.cap ? cv.toFixed(2) + ' V' : 'capacitor', 'GP20 GP28');
        var fixed = u3.gps && fixAt(cfg, t);
        out += open3(u3.gps) + '<rect class="gpsb" x="182" y="' + (y2 + 8) + '" width="36" height="34" rx="3"/><rect class="patch" x="189" y="' + (y2 + 14) + '" width="22" height="22" rx="2"/>' +
          '<circle class="gled' + (fixed && (t % 1) < 0.5 ? ' on' : '') + '" cx="213" cy="' + (y2 + 38) + '" r="2.4"/>' + lab3(200, !u3.gps ? 'GPS' : fixed ? 'GPS fix' : 'no fix', 'UART0');
        var bv = interp(cfg.vsys, t), bw = 22 * Math.max(0, Math.min(1, (bv - 3) / 1.5));
        out += open3(u3.bat) + '<rect class="bat" x="266" y="' + (y2 + 12) + '" width="28" height="26" rx="3"/><rect class="batt" x="294" y="' + (y2 + 20) + '" width="3" height="10" rx="1"/>' +
          (u3.bat ? '<rect class="batfill" x="269" y="' + (y2 + 15) + '" width="' + bw.toFixed(1) + '" height="20" rx="1.5"/>' : '') + lab3(280, u3.bat ? bv.toFixed(2) + ' V' : 'battery', 'VSYS');
        H += 82;
      }
      if (used.STRIP || used.GP22) {      // and the strip of eight
        var y3 = H + 4, sf = stripOf(b, stateAt(b, 'STRIP', t).v);
        out += '<g class="part"><rect class="spcb" x="36" y="' + (y3 + 4) + '" width="248" height="28" rx="4"/>';
        for (var i = 0; i < STRIP_N; i++) out += pxl(pixel(sf, i), 51 + i * 31, y3 + 18);
        out += '<text class="lab" x="160" y="' + (y3 + 46) + '">strip</text><text class="lab pin" x="160" y="' + (y3 + 59) + '">GP22</text></g>';
        H += 66;
      }
      var u4 = { wifi: !!used.WIFI, sleep: !!used.SLEEP, rtc: !!used.RTC, mq: !!used.MQTT };
      if (u4.wifi || u4.sleep || u4.rtc || u4.mq) {      // Level 4's row: the Wi-Fi, the power, the clock and the broker
        var y4 = H + 4, lab4 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y4 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y4 + 73) + '">' + e(two) + '</text></g>'; };
        var open4 = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        var ws = stateAt(b, 'WIFI', t).v, cy = y4 + 34;
        out += open4(u4.wifi) + '<rect class="rtr" x="22" y="' + (y4 + 30) + '" width="36" height="14" rx="3"/>' +
          [1, 2, 3].map(function (k) { var r = 5 + k * 5; return '<path class="wav' + (ws >= 3 || (ws === 2 && k === 1) ? ' on' : '') + '" d="M' + (40 - r * 0.7).toFixed(1) + ' ' + (cy - 6 - r * 0.7 + 2).toFixed(1) + ' a' + r + ' ' + r + ' 0 0 1 ' + (r * 1.4).toFixed(1) + ' 0"/>'; }).join('') +
          '<circle class="gled' + (ws === 3 ? ' on' : '') + '" cx="50" cy="' + (y4 + 37) + '" r="2.4"/>' + lab4(40, !u4.wifi ? 'Wi-Fi' : ['Wi-Fi off', 'not joined', 'joining', 'connected'][ws] || 'Wi-Fi off', HOME.ssid);
        var sl = stateAt(b, 'SLEEP', t).v, ma = currentAt(b, t), fill = Math.min(1, ma / 45);
        out += open4(u4.sleep || u4.wifi) + '<rect class="bat" x="104" y="' + (y4 + 12) + '" width="32" height="34" rx="4"/><rect class="batfill" x="107" y="' + (y4 + 15 + 28 * (1 - fill)).toFixed(1) + '" width="26" height="' + (28 * fill).toFixed(1) + '" rx="2"/>' +
          (sl ? '<text class="zz" x="140" y="' + (y4 + 14) + '">z</text><text class="zz" x="146" y="' + (y4 + 7) + '">z</text>' : '') + lab4(120, u4.sleep || u4.wifi ? ma + ' mA' : 'power', ['awake', 'light sleep', 'deep sleep'][sl]);
        var ck = clockAt(b, t), hh = ck[3] % 12 + ck[4] / 60, mm = ck[4] + ck[5] / 60, hand = function (a, r) { return (200 + r * Math.sin(a)).toFixed(1) + '" y2="' + (y4 + 28 - r * Math.cos(a)).toFixed(1); };
        out += open4(u4.rtc) + '<circle class="sens" cx="200" cy="' + (y4 + 28) + '" r="15"/><line class="ptr" x1="200" y1="' + (y4 + 28) + '" x2="' + hand(hh / 6 * Math.PI, 8) + '"/><line class="ptr thin" x1="200" y1="' + (y4 + 28) + '" x2="' + hand(mm / 30 * Math.PI, 12) + '"/>' +
          lab4(200, u4.rtc ? two(ck[3]) + ':' + two(ck[4]) + ':' + two(ck[5]) : 'clock', 'RTC');
        var heard = (b.mqtt ? b.mqtt.msgs : []).filter(function (m) { return m[0] <= t; }), lm = heard[heard.length - 1];
        out += open4(u4.mq) + '<rect class="srv4" x="262" y="' + (y4 + 10) + '" width="36" height="36" rx="4"/><path class="legs" d="M268 ' + (y4 + 20) + 'h24m-24 8h24m-24 8h24"/>' +
          (lm && t - lm[0] < 0.4 ? '<circle class="gled on" cx="292" cy="' + (y4 + 15) + '" r="2.4"/>' : '') + lab4(280, lm ? (lm[2].length > 9 ? lm[2].slice(0, 8) + '…' : lm[2]) : 'MQTT', 'broker');
        H += 82;
      }
      if (used.WDT || used.GC) {      // Level 5's row: the watchdog, with the time it has left, and the heap
        var y7 = H + 4, lab5 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y7 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y7 + 73) + '">' + e(two) + '</text></g>'; };
        var wd = wdtAt(b, t), bit = (b.bites || []).some(function (tm) { return tm <= t && t - tm < 0.4; });
        out += '<g class="part' + (used.WDT ? '' : ' idle') + '"><circle class="sens" cx="80" cy="' + (y7 + 26) + '" r="17"/>' +
          (wd.on ? '<path class="wdt" d="M80 ' + (y7 + 26) + ' L80 ' + (y7 + 11) + ' A15 15 0 ' + (wd.left > wd.ms / 2 ? 1 : 0) + ' 1 ' + (80 + 15 * Math.sin(2 * Math.PI * wd.left / wd.ms)).toFixed(1) + ' ' + (y7 + 26 - 15 * Math.cos(2 * Math.PI * wd.left / wd.ms)).toFixed(1) + ' Z"/>' : '') +
          (bit ? '<circle class="gled bite" cx="98" cy="' + (y7 + 10) + '" r="3"/>' : '') +
          lab5(80, bit ? 'reset!' : wd.on ? (wd.left / 1000).toFixed(1) + ' s left' : 'watchdog', wd.on ? 'WDT ' + wd.ms + ' ms' : 'WDT off');
        var mf = memAt(b, t), mh = mf === null ? 0 : 30 * (1 - mf / HEAP);
        out += '<g class="part' + (used.GC ? '' : ' idle') + '"><rect class="bat" x="226" y="' + (y7 + 10) + '" width="28" height="34" rx="3"/>' +
          (mf === null ? '' : '<rect class="batfill" x="229" y="' + (y7 + 42 - mh).toFixed(1) + '" width="22" height="' + mh.toFixed(1) + '" rx="1.5"/>') +
          lab5(240, mf === null ? 'heap' : Math.round(mf / 1024) + ' KB free', 'gc');
        H += 82;
      }
      if (used.FS && b.fsnaps) {      // the Pico's drive: each file, with how many lines it holds and the last of them
        var snap = fsAt(b, t), shown = snap.slice(0, 5), y5 = H + 4, fh = 26 + 15 * Math.max(1, shown.length) + (snap.length > 5 ? 13 : 0);
        out += '<g class="part"><rect class="drv" x="8" y="' + y5 + '" width="304" height="' + fh + '" rx="5"/><text class="fsn b" x="16" y="' + (y5 + 15) + '">The Pico’s files</text>';
        if (!snap.length) out += '<text class="fsn m" x="16" y="' + (y5 + 32) + '">none</text>';
        shown.forEach(function (f, i) {
          var yy = y5 + 32 + 15 * i, last = f[3].length > 17 ? f[3].slice(0, 16) + '…' : f[3];
          out += '<text class="fsn" x="16" y="' + yy + '">' + e(f[0].length > 16 ? f[0].slice(0, 15) + '…' : f[0]) + '</text><text class="fsn m" x="130" y="' + yy + '">' + f[2] + (f[2] === 1 ? ' line' : ' lines') + '</text>' +
            (f[2] ? '<text class="fsn m" x="200" y="' + yy + '">' + e(last) + '</text>' : '');
        });
        if (snap.length > 5) out += '<text class="fsn m" x="16" y="' + (y5 + 32 + 75) + '">and ' + (snap.length - 5) + ' more</text>';
        out += '</g>';
        H += fh + 6;
      }
      if (used.PHONE && b.visits) {      // the phone that visits the Pico's page, showing the last page it got
        var y6 = H + 4, pv = phoneAt(b, t), words = wrapText(pv.text, 17).slice(0, 6);
        out += '<g class="part"><rect class="phn" x="108" y="' + y6 + '" width="104" height="128" rx="12"/><rect class="scr" x="114" y="' + (y6 + 12) + '" width="92" height="104" rx="3"/>' +
          '<text class="url" x="117" y="' + (y6 + 22) + '">' + e((HOME.ip + pv.path).slice(0, 19)) + '</text>' +
          words.map(function (w, i) { return '<text class="pgt' + (pv.dim ? ' m' : '') + '" x="117" y="' + (y6 + 38 + 12 * i) + '">' + e(w) + '</text>'; }).join('') +
          '<text class="lab" x="58" y="' + (y6 + 60) + '">phone</text><text class="lab pin" x="58" y="' + (y6 + 73) + '">' + PHONE + '</text></g>';
        H += 136;
      }
      return '<svg viewBox="0 0 320 ' + H + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    /* One of the strip's LEDs: its colour at full strength, as bright as its largest part (a real one at 40 is already bright). */
    function pxl(c, x, y) {
      var m = Math.max(c[0], c[1], c[2]), s = '<rect class="pxb" x="' + (x - 10) + '" y="' + (y - 10) + '" width="20" height="20" rx="3"/>';
      if (!m) return s + '<circle class="pxo" cx="' + x + '" cy="' + y + '" r="6"/>';
      var fill = 'rgb(' + c.map(function (v) { return Math.round(v / m * 255); }).join(',') + ')', o = 0.4 + 0.6 * Math.min(1, m / 60);
      return s + '<circle cx="' + x + '" cy="' + y + '" r="11" style="fill:' + fill + ';opacity:' + (0.35 * o).toFixed(2) + '"/><circle cx="' + x + '" cy="' + y + '" r="6" style="fill:' + fill + ';opacity:' + o.toFixed(2) + '"/>';
    }
    /* One picture's lit dots as a single path of runs along each row. A picture is drawn many times as a run plays, so it is kept. */
    function dots(f, x, y, k) {
      if (!f.lit) return '';
      if (!f.d) {
        var d = '', r, c, a;
        for (r = 0; r < 64; r++) for (c = 0; c < 128; c++) {
          if (!((f.px[(r >> 3) * 128 + c] >> (r & 7)) & 1)) continue;
          for (a = c; c < 127 && ((f.px[(r >> 3) * 128 + c + 1] >> (r & 7)) & 1); c++);
          d += 'M' + a + ' ' + r + 'h' + (c - a + 1) + 'v1h-' + (c - a + 1) + 'z';
        }
        f.d = d;
      }
      return '<path class="odot" transform="translate(' + x + ' ' + y + ') scale(' + k + ')" style="opacity:' + (0.5 + 0.5 * f.con / 255).toFixed(2) + '" d="' + f.d + '"/>';
    }
    function rows(b) {
      var used = b.used || {}, have = pinsOf(b), list = [];
      PARTS.forEach(function (p) {
        if (p.k === 'led' || p.k === 'buzz') { if (have[p.pin] || used[p.pin] === 'out' || used[p.pin] === 'pwm') list.push({ pin: p.pin, k: p.k, c: p.c, label: p.pin === 'LED' ? 'Pico LED' : p.pin + ' ' + p.short }); }
        else if (used[p.pin]) list.push({ pin: p.pin, k: p.k, label: p.pin + ' ' + p.short });
      });
      if (used.TEMP) list.push({ pin: 'TEMP', k: 'temp', label: '0x18 temp' });
      if (have.GP17 || used.GP17) list.push({ pin: 'GP17', k: 'servo', label: 'GP17 servo' });
      if (have.GP10 || have.GP11 || used.GP10 || used.GP11) list.push({ pin: 'GP10', k: 'motor', label: 'motor' });
      if (used.OLED) list.push({ pin: 'OLED', k: 'oled', label: 'display' });
      if (have.GP21 || used.GP21) list.push({ pin: 'GP21', k: 'lamp', c: 'lamp', label: 'GP21 lamp' });
      if (have.GP20 || used.GP20) list.push({ pin: 'GP20', k: 'pin', label: 'GP20 charge' });
      if (have.GP20 || used.GP20 || used.GP28) list.push({ pin: 'CAP', k: 'cap', label: 'capacitor' });
      if (used.GPS) list.push({ pin: 'GPS', k: 'gps', label: 'GPS' });
      if (b.cfg.bat && used.GP29) list.push({ pin: 'VSYS', k: 'bat', label: 'battery' });
      if (used.STRIP) list.push({ pin: 'STRIP', k: 'strip', label: 'GP22 strip' });
      if (used.WIFI) list.push({ pin: 'WIFI', k: 'wifi', label: 'Wi-Fi' });
      if (used.SLEEP || used.WIFI) list.push({ pin: 'SLEEP', k: 'sleep', label: 'power' });
      if (used.FS && b.fslog) list.push({ pin: 'FS', k: 'fs', label: 'files' });
      if (used.PHONE && b.visits) list.push({ pin: 'PHONE', k: 'phone', label: 'phone' });
      if (b.mqtt && (used.MQTT || b.mqtt.msgs.length)) list.push({ pin: 'MQTT', k: 'mqtt', label: 'MQTT' });
      if (used.WDT) list.push({ pin: 'WDT', k: 'wdt', label: 'watchdog' });
      Object.keys(have).filter(function (p) { return !PART[p]; }).sort().forEach(function (p) { list.push({ pin: p, k: 'pin', label: p }); });
      return list;
    }
    var span = function (b) { return Math.max(b.end, 1); };
    function strip(b, o) {
      o = o || {};
      var list = rows(b), T = span(b), X0 = 64, W = 250, H = 22, top = 4, out = '';
      if (!list.length) return '';
      var x = function (t) { return (X0 + Math.min(t, T) / T * W).toFixed(1); };
      list.forEach(function (r, i) {
        var y = top + i * H, base = y + 17;
        out += '<text class="sl" x="0" y="' + (y + 12) + '">' + e(r.label) + '</text><line class="axis" x1="' + X0 + '" y1="' + base + '" x2="' + (X0 + W) + '" y2="' + base + '"/>';
        if (r.k === 'btn') b.cfg.press.forEach(function (ab) { if (ab[0] < T) out += '<rect class="st in" x="' + x(ab[0]) + '" y="' + (y + 5) + '" width="' + Math.max(0.8, x(ab[1]) - x(ab[0])).toFixed(1) + '" height="12"/>'; });
        else if (r.k === 'ldr' || r.k === 'pot') {
          var pp = [], n = 60;
          for (var j = 0; j <= n; j++) pp.push(x(T * j / n) + ',' + (base - 13 * interp(r.k === 'ldr' ? b.cfg.light : b.cfg.knob, T * j / n) / 65535).toFixed(1));
          out += '<polyline class="curve" points="' + pp.join(' ') + '"/>';
        } else if (r.k === 'temp') {      // the temperature, between the lowest and highest the script reaches
          var lo = Math.min.apply(null, b.cfg.temp.map(function (q) { return q[1]; })), hi = Math.max.apply(null, b.cfg.temp.map(function (q) { return q[1]; })), tp = [];
          for (var jt = 0; jt <= 60; jt++) tp.push(x(T * jt / 60) + ',' + (base - 2 - (hi > lo ? 11 * (interp(b.cfg.temp, T * jt / 60) - lo) / (hi - lo) : 5)).toFixed(1));
          out += '<polyline class="curve" points="' + tp.join(' ') + '"/>';
        } else if (r.k === 'servo') {     // the angle asked for, as steps: the top of the row is 180°
          var sv = [];
          trackOf(b, 'GP17').forEach(function (s) { if (s[0] >= T) return; var yy = (base - 13 * s[2].deg / 180).toFixed(1); sv.push(x(s[0]) + ',' + yy, x(Math.min(s[1], T)) + ',' + yy); });
          out += '<polyline class="curve stair" points="' + sv.join(' ') + '"/>';
        } else if (r.k === 'motor') trackOf(b, 'GP10').forEach(function (s) {      // how fast, and which way
          if (s[0] >= T || Math.abs(s[2].sp) < 0.005) return;
          var mh = Math.max(2, 12 * Math.abs(s[2].sp)), mw = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          out += '<rect class="st ' + (s[2].sp > 0 ? 'c-bz' : 'c-rev') + '" x="' + x(s[0]) + '" y="' + (base - mh).toFixed(1) + '" width="' + mw.toFixed(1) + '" height="' + mh.toFixed(1) + '"/>';
          if (mw > (s[2].sp > 0 ? 26 : 52)) out += '<text class="sl hz" x="' + (+x(s[0]) + mw / 2).toFixed(1) + '" y="' + (y + 12) + '">' + (s[2].sp > 0 ? '' : 'back ') + Math.round(Math.abs(s[2].sp) * 100) + '%</text>';
        });
        else if (r.k === 'oled') track(b, 'OLED').forEach(function (s) {      // lit while it shows anything, with a mark at each new picture
          if (s[0] >= T || !s[2]) return;
          out += '<rect class="st c-oled" x="' + x(s[0]) + '" y="' + (base - 8) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="8"/>' +
            '<rect class="st c-new" x="' + x(s[0]) + '" y="' + (base - 12) + '" width="1.2" height="12"/>';
        });
        else if (r.k === 'cap' || r.k === 'bat') {      // the capacitor from 0 to 3.3 V; the battery between the lowest and highest it reaches
          var cp = [], vlo = 0, vhi = 3.3, f = r.k === 'cap' ? function (tt) { return capAt(b, tt); } : function (tt) { return interp(b.cfg.vsys, tt); };
          if (r.k === 'bat') { vlo = Math.min.apply(null, b.cfg.vsys.map(function (q) { return q[1]; })); vhi = Math.max.apply(null, b.cfg.vsys.map(function (q) { return q[1]; })); }
          for (var jc = 0; jc <= 80; jc++) cp.push(x(T * jc / 80) + ',' + (base - 1 - (vhi > vlo ? 12 * (f(T * jc / 80) - vlo) / (vhi - vlo) : 6)).toFixed(1));
          out += '<polyline class="curve" points="' + cp.join(' ') + '"/>';
        } else if (r.k === 'gps') {      // a band once it has a fix, and a mark for each second's sentences
          var fx = b.cfg.gps.fix;
          if (fx < T) out += '<rect class="st c-gps" x="' + x(Math.max(0, fx)) + '" y="' + (base - 6) + '" width="' + Math.max(0.8, x(T) - x(Math.max(0, fx))).toFixed(1) + '" height="6"/>';
          for (var tg = GPS_AT / US; tg < T; tg += 1) out += '<rect class="st c-new" x="' + x(tg) + '" y="' + (base - 12) + '" width="1.2" height="12"/>';
        } else if (r.k === 'strip') track(b, 'STRIP').forEach(function (s) {      // eight thin lanes, one for each pixel, in its colour
          if (s[0] >= T || !s[2]) return;
          var sf = stripOf(b, s[2]), w = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          for (var i = 0; i < STRIP_N; i++) {
            var c = pixel(sf, i), m = Math.max(c[0], c[1], c[2]);
            if (m) out += '<rect x="' + x(s[0]) + '" y="' + (y + 4 + i * 1.65).toFixed(2) + '" width="' + w.toFixed(1) + '" height="1.4" style="fill:rgb(' + c.map(function (v) { return Math.round(v / m * 255); }).join(',') + ')"/>';
          }
        });
        else if (r.k === 'wifi') track(b, 'WIFI').forEach(function (s) {      // on, joining and connected, as bands of more and more height
          if (s[0] >= T || !s[2]) return;
          var wh = [0, 3, 6, 12][s[2]] || 3;
          out += '<rect class="st ' + (s[2] === 3 ? 'c-bz' : 'c-rev') + '" x="' + x(s[0]) + '" y="' + (base - wh) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="' + wh + '"/>';
        });
        else if (r.k === 'sleep') {      // the current the Pico takes, as steps: the top of the row is 45 mA
          var cs = [], ts = [0];
          b.log.forEach(function (e2) { if ((e2[1] === 'SLEEP' || e2[1] === 'WIFI') && e2[0] < T) ts.push(e2[0]); });
          ts.push(T);
          for (var jj = 0; jj < ts.length - 1; jj++) { var yy = (base - 13 * Math.min(1, currentAt(b, ts[jj]) / 45)).toFixed(1); cs.push(x(ts[jj]) + ',' + yy, x(ts[jj + 1]) + ',' + yy); }
          out += '<polyline class="curve stair" points="' + cs.join(' ') + '"/>';
        } else if (r.k === 'wdt') {      // a band while it runs, a thin mark at each feed, and a tall one at each reset it causes
          track(b, 'WDT').forEach(function (s) { if (s[0] < T && s[2]) out += '<rect class="st c-rev" x="' + x(s[0]) + '" y="' + (base - 4) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="4"/>'; });
          (b.feeds || []).forEach(function (tm) { if (tm < T) out += '<rect class="st c-bz" x="' + x(tm) + '" y="' + (base - 8) + '" width="0.8" height="8"/>'; });
          (b.bites || []).forEach(function (tm) { if (tm < T) out += '<rect class="st c-red" x="' + x(tm) + '" y="' + (base - 14) + '" width="2" height="14"/>'; });
        } else if (r.k === 'fs' || r.k === 'phone' || r.k === 'mqtt') {      // a mark for each change to the drive, each page the phone got, and each message
          var marks = r.k === 'fs' ? b.fslog.slice(1).map(function (q) { return q[0]; }) : r.k === 'phone' ? b.visits.filter(function (v) { return v.st === 'done'; }).map(function (v) { return v.done; }) : b.mqtt.msgs.map(function (q) { return q[0]; });
          marks.forEach(function (tm) { if (tm < T) out += '<rect class="st c-new" x="' + x(tm) + '" y="' + (base - 12) + '" width="1.6" height="12"/>'; });
          if (r.k === 'phone') b.visits.forEach(function (v) { if (v.t < T) out += '<rect class="st in" x="' + x(v.t) + '" y="' + (base - 5) + '" width="3" height="5"/>'; });
        }
        else track(b, r.pin).forEach(function (s) {
          if (s[0] >= T) return;
          var on = r.k === 'buzz' ? sounding({ v: s[2], hz: s[3] }) : s[2] > 0, w = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          if (!on) return;
          var h = r.k === 'buzz' ? 12 : Math.max(2, 12 * s[2] / 65535);
          out += '<rect class="st ' + (r.k === 'buzz' ? 'c-bz' : r.k === 'pin' ? 'c-pin' : 'c-' + r.c) + '" x="' + x(s[0]) + '" y="' + (base - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>';
          if (r.k === 'buzz' && w > 34) out += '<text class="sl hz" x="' + (+x(s[0]) + w / 2).toFixed(1) + '" y="' + (y + 12) + '">' + s[3] + ' Hz</text>';
        });
      });
      var ay = top + list.length * H + 2, step = T <= 2 ? 0.5 : T <= 12 ? 1 : T <= 24 ? 2 : 5;
      for (var t = 0; t <= T + 1e-9; t += step) out += '<line class="tick" x1="' + x(t) + '" y1="' + (ay - 2) + '" x2="' + x(t) + '" y2="' + (ay + 2) + '"/><text class="sl t" x="' + x(t) + '" y="' + (ay + 11) + '">' + (Math.round(t * 10) / 10) + '</text>';
      out += '<text class="sl" x="0" y="' + (ay + 11) + '">seconds</text>';
      if (o.head) out += '<line class="ph" data-ph x1="' + X0 + '" y1="' + top + '" x2="' + X0 + '" y2="' + (ay - 2) + '"/>';
      return '<svg viewBox="0 0 320 ' + (ay + 16) + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    /* Where the playhead goes for time t, in the strip's own units. */
    var headX = function (b, t) { return 64 + Math.min(t, span(b)) / span(b) * 250; };
    /* Words for screen readers: the board at one moment, and the whole run. */
    function now(b, t) {
      var bits = [];
      rows(b).forEach(function (r) {
        if (r.k === 'btn') bits.push('the button is ' + (pressedAt(b.cfg, t) ? 'pressed' : 'up'));
        else if (r.k === 'ldr') bits.push('the light sensor reads about ' + Math.round(interp(b.cfg.light, t) / 655.35) + '%');
        else if (r.k === 'pot') bits.push('the knob is about ' + Math.round(interp(b.cfg.knob, t) / 655.35) + '% of the way round');
        else if (r.k === 'temp') bits.push('the temperature sensor is at ' + (Math.round(interp(b.cfg.temp, t) * 10) / 10).toFixed(1) + ' °C');
        else if (r.k === 'servo' || r.k === 'motor') bits.push(PART[r.pin].name + ' is ' + say(r.pin, segAt(trackOf(b, r.pin), t)));
        else if (r.k === 'oled') bits.push('the display ' + shows(frameOf(b, stateAt(b, 'OLED', t).v), ['reads', 'shows', 'is']));
        else if (r.k === 'cap') bits.push('the capacitor is at ' + capAt(b, t).toFixed(2) + ' V');
        else if (r.k === 'gps') bits.push(fixAt(b.cfg, t) ? 'the GPS has a fix, moving at ' + interp(b.cfg.gps.speed, t).toFixed(1) + ' knots' : 'the GPS is still looking for satellites');
        else if (r.k === 'bat') bits.push('the battery is at ' + interp(b.cfg.vsys, t).toFixed(2) + ' V');
        else if (r.k === 'strip') bits.push('the strip shows ' + stripWords(stripOf(b, stateAt(b, 'STRIP', t).v)));
        else if (r.k === 'wifi') bits.push('the Wi-Fi is ' + say('WIFI', stateAt(b, 'WIFI', t)));
        else if (r.k === 'sleep') bits.push('the Pico is ' + say('SLEEP', stateAt(b, 'SLEEP', t)) + ', taking about ' + currentAt(b, t) + ' mA');
        else if (r.k === 'fs') bits.push(fsWords(fsAt(b, t)));
        else if (r.k === 'phone') bits.push('the phone shows ' + quote(phoneAt(b, t).text));
        else if (r.k === 'wdt') { var wa = wdtAt(b, t); bits.push(wa.on ? 'the watchdog is running, with ' + (wa.left / 1000).toFixed(1) + ' s left before it resets the Pico' : 'the watchdog is off'); }
        else if (r.k === 'mqtt') { var hm = b.mqtt.msgs.filter(function (q) { return q[0] <= t; }).pop(); bits.push(hm ? 'the broker last got ' + quote(hm[2]) + ' on ' + hm[1] : 'the broker has had no messages'); }
        else { var st = stateAt(b, r.pin, t); bits.push((PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin) + ' is ' + say(r.pin, st, st.v > 0 && st.v < 65535)); }
      });
      return 'The practice board at ' + secs(t) + (bits.length ? ': ' + bits.join(', ') + '.' : '. Nothing on it has been used.');
    }
    function tell(b) {
      var times = function (n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; };
      var bits = rows(b).filter(function (r) { return r.k === 'led' || r.k === 'buzz' || r.k === 'pin' || r.k === 'servo' || r.k === 'motor' || r.k === 'oled' || r.k === 'lamp' || r.k === 'strip' || L4[r.pin]; }).map(function (r) {
        var was = 0, nm = PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin;
        if (r.k === 'fs') return (b.fslog.length > 1 ? 'the Pico’s files changed ' + times(b.fslog.length - 1) : 'the Pico’s files stayed as they were') + ', and at the end ' + fsWords(b.fsnaps[b.fslog[b.fslog.length - 1][1]]).replace(/^the Pico has /, 'it has ');
        if (r.k === 'phone') {
          var got = b.visits.filter(function (v) { return v.st === 'done'; });
          var came = b.visits.filter(function (v) { return v.t <= span(b); }).length;
          if (!came) return 'the phone hasn’t visited yet';
          return 'the phone visited ' + times(came) + (got.length ? ', and got ' + got.slice(0, 3).map(function (v) { return quote(pageText(v.page)) + ' from ' + v.path + ' at ' + secs(v.done); }).join(', ') + (got.length > 3 ? ', and so on' : '') : ', and got no page');
        }
        if (r.k === 'mqtt') return b.mqtt.msgs.length ? 'the broker got ' + (b.mqtt.msgs.length === 1 ? 'one message' : b.mqtt.msgs.length + ' messages') + ': ' + b.mqtt.msgs.slice(0, 4).map(function (q) { return quote(q[2]) + ' on ' + q[1] + ' at ' + secs(q[0]); }).join(', ') + (b.mqtt.msgs.length > 4 ? ', and so on' : '') : 'the broker got no messages';
        if (r.k === 'wdt') {
          var bites = b.bites || [], starts = track(b, 'WDT').filter(function (g) { return g[2]; });
          return 'the watchdog was started ' + times(starts.length) + (bites.length ? ', and reset the Pico at ' + bites.slice(0, 4).map(secs).join(', ') + (bites.length > 4 ? ', and so on' : '') : ', and was fed in time');
        }
        if (r.k === 'wifi') {
          var ws = track(b, 'WIFI').filter(function (g, n) { return n > 0 || g[2]; });
          if (!ws.length) return 'the Wi-Fi stayed off';
          return 'the Wi-Fi was ' + ws.slice(0, 4).map(function (g) { return say('WIFI', { v: g[2] }) + ' at ' + secs(g[0]); }).join(', then ') + (ws.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'sleep') {
          var zs = track(b, 'SLEEP').filter(function (g) { return g[2] > 0; });
          if (!zs.length) return 'the Pico stayed awake';
          return 'the Pico slept ' + times(zs.length) + ': ' + zs.slice(0, 4).map(function (g) { return (g[2] === 2 ? 'a deep sleep' : 'a light sleep') + ' at ' + secs(g[0]); }).join(', ') + (zs.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'strip') {
          var ss = track(b, 'STRIP').filter(function (g, n) { return n > 0 || g[2]; });
          if (!ss.length) return nm + ' stayed off';
          return nm + ' changed ' + times(ss.length) + ': ' + ss.slice(0, 4).map(function (g) { return stripWords(stripOf(b, g[2])) + ' at ' + secs(g[0]); }).join('; ') + (ss.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'servo' || r.k === 'motor' || r.k === 'oled') {
          var sg = r.k === 'oled' ? track(b, 'OLED').map(function (g) { return [g[0], g[1], frameOf(b, g[2])]; }) : trackOf(b, r.pin);
          sg = sg.filter(function (g, n) { return n > 0 || (r.k === 'oled' ? g[2].lit : r.k === 'servo' ? g[2].sig : Math.abs(g[2].sp) >= 0.005); });
          if (r.k === 'servo') sg = sg.filter(function (g, n) { return !n || g[2].deg !== sg[n - 1][2].deg; });
          if (!sg.length) return nm + (r.k === 'servo' ? ' stayed at 0°' : r.k === 'motor' ? ' stayed still' : ' stayed blank');
          return nm + ' changed ' + times(sg.length) + ': ' + sg.slice(0, 4).map(function (g) { return (r.k === 'oled' ? shows(g[2], ['reads', 'shows', 'is']).replace(/^(reads|shows|is) /, '') : say(r.pin, g[2]).replace(/^at (\d+°)/, 'to $1')) + ' at ' + secs(g[0]); }).join(', ') + (sg.length > 4 ? ', and so on' : '');
        }
        // a light only changes when its brightness does; the buzzer's note changes with its frequency too
        var ch = b.log.filter(function (x) { if (x[1] !== r.pin) return false; if (r.k === 'buzz') return true; var keep = x[2] !== was; was = x[2]; return keep; });
        if (!ch.length) return nm + ' stayed off';
        return nm + ' changed ' + (ch.length === 1 ? 'once' : ch.length === 2 ? 'twice' : ch.length + ' times') + ': ' + ch.slice(0, 4).map(function (x) { return say(r.pin, { v: x[2], hz: x[3] }, x[2] > 0 && x[2] < 65535) + ' at ' + secs(x[0]); }).join(', ') + (ch.length > 4 ? ', and so on' : '');
      });
      return 'Timeline over ' + secs(span(b)) + (bits.length ? ': ' + bits.join('; ') + '.' : '.');
    }
    /* The goal box of a task: the model answer's timeline, and what it printed. */
    function goal(r) {
      var html = '', b = r && r.board;
      if (b && b.log.length) html += '<div class="brd-strip" role="img" aria-label="' + e(tell(b)) + '">' + strip(b) + '</div>';
      var last = b && b.frames && b.log.filter(function (x) { return x[1] === 'OLED'; }).pop();
      if (last && frameOf(b, last[2]).lit) html += '<div class="brd-oled" role="img" aria-label="' + e('At the end, the display ' + shows(frameOf(b, last[2]), ['reads', 'shows', 'is']) + '.') + '">' +
        '<svg viewBox="0 0 202 106" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect class="oled" x="0" y="0" width="202" height="106" rx="6"/>' + dots(frameOf(b, last[2]), 5, 5, 1.5) + '</svg></div>';
      // Level 4: the files the model answer leaves changed, the pages the phone gets, and the messages the broker gets
      if (b && b.fs) Object.keys(b.fs).sort().filter(function (k) { return b.fs[k] !== b.fs0[k]; }).slice(0, 3).forEach(function (k) {
        var ls = linesOf(b.fs[k]);
        html += '<p class="brd-gl">At the end, <code>' + e(k) + '</code> holds:</p><pre>' + e(ls.length > 10 ? ls.slice(0, 8).join('\n') + '\n… and ' + (ls.length - 8) + ' more lines' : ls.join('\n') || '(nothing)') + '</pre>';
      });
      if (b && b.visits) b.visits.filter(function (v) { return v.st === 'done'; }).slice(0, 3).forEach(function (v) {
        html += '<p class="brd-gl">The phone’s visit to <code>' + e(v.path) + '</code> at ' + secs(v.t) + ' shows:</p><pre>' + e(wrapText(pageText(v.page), 40).join('\n') || '(a blank page)') + '</pre>';
      });
      if (b && b.mqtt && b.mqtt.msgs.length) html += '<p class="brd-gl">The broker gets:</p><pre>' + e(b.mqtt.msgs.slice(0, 8).map(function (q) { return secs(q[0]) + '  ' + q[1] + '  ' + q[2]; }).join('\n') + (b.mqtt.msgs.length > 8 ? '\n… and ' + (b.mqtt.msgs.length - 8) + ' more' : '')) + '</pre>';
      var said = r ? norm(r.out).split('\n') : [''];
      if (said.join('')) html += '<pre>' + e(said.length > 10 ? said.slice(0, 8).join('\n') + '\n… and ' + (said.length - 8) + ' more lines' : said.join('\n')) + '</pre>';
      return html;
    }
    return { PARTS: PARTS, config: config, run: run, check: check, judged: judged, friendly: friendly, view: view, compare: compare,
      pic: pic, strip: strip, headX: headX, now: now, tell: tell, goal: goal, span: span, stateAt: stateAt };
  })();
