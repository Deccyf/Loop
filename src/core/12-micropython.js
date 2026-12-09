  /* ════════════ MicroPython on a practice Pico (the Electronics course, lang 'mpy') ════════════
     Not a new interpreter: the learner's code runs in the Python engine above, with a few modules of our own put in front of Skulpt's.
     `machine` (Pin, ADC, PWM) and `time` have the names and the behaviour of MicroPython on the RP2040 (checked against the rp2 port's
     source and documentation), and `random` is seeded the same way every run. `time.sleep` moves a pretend clock on instead of waiting,
     so a run is instant and comes out the same every time. Every change to a pin is written down with its time.
     The practice board is an original Pico at 125 MHz, with parts on fixed pins (PARTS). Its inputs follow a script set by the step
     (`setup: { press, bounce, light, knob, secs }`): the button is pressed when the script says, and the sensors read what it says.
     Where the practice board is simpler than the real thing, a lesson says so:
       - reading an input (a pin set as an input, or an ADC) takes 1 ms of the pretend clock, so that a loop that only reads still moves on;
       - after `secs` seconds (10 unless the step says) the board stops the program the way Thonny's Stop button does, with KeyboardInterrupt;
       - readings are steady (a real ADC jitters), a pin with no pull resistor reads noise, and `Pin.irq` and `Timer` aren't there.
     Tasks without `expect` are judged against the model answer: what it printed, and which part was on when (EL.check). */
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
    var PART = {}; PARTS.forEach(function (p) { PART[p.pin] = p; });
    var DEF = { secs: 10, press: [[2, 3]], light: [[0, 52000], [10, 6000]], knob: [[0, 0], [10, 65535]] };

    /* ── the board itself, in JavaScript: a pretend clock, the inputs' script, and a record of every change to a pin.
       Python reaches it through `_pico`, a module of two lines that hands over to Sk.loopPico (so it is as quick under the stricter
       hosts, where Skulpt's modules are interpreted, as anywhere else). `time` is the same, and `machine` is Python on top of `_pico`. */
    var P = null;                       // the run in progress (runs are one at a time)
    function fresh(cfg) {
      var u = function (a) { return a.map(function (x) { return [Math.round(x[0] * US), x[1]]; }); };
      return { cfg: cfg, now: 0, end: Math.round(cfg.secs * US), cut: 0, log: [], lv: {}, used: {}, mode: {}, pull: {}, out: {}, fn: {}, duty: {}, inv: {}, fq: {}, dead: {},
        last: -1, burst: 0, seed: 12345, touched: false, press: cfg.press.map(function (x) { return [Math.round(x[0] * US), Math.round(x[1] * US)]; }), adcs: [u(cfg.light), u(cfg.knob)] };
    }
    var py = function (v) { return typeof v === 'string' ? new Sk.builtin.str(v) : v === null || v === undefined ? Sk.builtin.none.none$ : new Sk.builtin.int_(v); };
    var js = function (v) { return v === undefined || v === Sk.builtin.none.none$ ? null : Sk.ffi.remapToJs(v); };
    var stop = function () { throw Sk.misceval.callsimArray(Sk.builtins.KeyboardInterrupt, []); };
    function tick(n) {
      if (!(n > 0)) return;
      P.now += n;
      if (P.now >= P.end) { P.now = P.end; P.cut++; if (P.cut === 1) P.end += US; stop(); }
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
      var v = ch < 2 ? at(P.adcs[ch]) : ch === 2 ? 300 + 40 * noise() + 20 * noise() : ch === 3 ? 33000 : 14226;
      var r = Math.min(4095, Math.max(0, Math.round(v * 4095 / 65535)));
      return (r << 4) | (r >> 8);         // twelve bits, spread over sixteen the way MicroPython does it
    };
    function module(name) {
      P.touched = true;
      var none = Sk.builtin.none.none$, m = {}, F = function (k, fn) { m[k] = new Sk.builtin.func(fn); };
      if (name === 'time') {
        var whole = function (x) { if (x instanceof Sk.builtin.float_) throw new Sk.builtin.TypeError('can\'t convert float to int'); return Math.trunc(js(x)); };
        F('sleep', function (s) { tick(Math.round(js(s) * US)); return none; });
        F('sleep_ms', function (n) { tick(whole(n) * 1000); return none; });
        F('sleep_us', function (n) { tick(whole(n)); return none; });
        F('ticks_ms', function () { return py(Math.floor(P.now / 1000) % 1073741824); });
        F('ticks_us', function () { return py(P.now % 1073741824); });
        F('ticks_cpu', function () { return py(P.now % 1073741824); });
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
        f = Math.trunc(js(f));
        if (f < 8) throw new Sk.builtin.ValueError('freq too small');
        if (f > 62500000) throw new Sk.builtin.ValueError('freq too large');
        P.fq[s] = f; delete P.dead[s]; all(s); return none;
      });
      F('duty', function (p, d) {
        p = js(p); var s = slice(p);
        if (d === undefined || d === none) return py(P.fq[s] ? P.duty[p] || 0 : 0);
        P.duty[p] = Math.min(65535, Math.max(0, Math.trunc(js(d)))); P.fn[p] = 'pwm'; delete P.dead[s]; all(s); return none;
      });
      F('deinit', function (p) { var s = slice(js(p)); P.dead[s] = 1; all(s); return none; });
      F('adc', function (ch) { ch = js(ch); var v = reading(ch); tick(1000); return py(v); });
      F('useadc', function (ch) { ch = js(ch); if (ch < 4) P.used['GP' + (26 + ch)] = 'adc'; return none; });
      return m;
    }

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
      '    def irq(self, handler=None, trigger=None, hard=False):',
      '        raise NotImplementedError("the practice board doesn\'t run interrupts: read the pin in a loop instead")',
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
      '        _pico.duty(self._p, 0 if f == 0 else int(ns) * f * 65535 // 1000000000)',
      '',
      '    def deinit(self):',
      '        _pico.deinit(self._p)',
      '',
      '    def __repr__(self):',
      '        return "<PWM slice=%d channel=%d invert=%d>" % (self._s, self._c, self._i)',
      '',
      'def freq(hz=None):',
      '    return 125000000',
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

    /* ── a step's script for the inputs, with the defaults filled in ── */
    function pts(v, d) {
      if (typeof v === 'number') return [[0, v]];
      return Array.isArray(v) && v.length ? v : d;
    }
    function config(setup) {
      var s = setup && typeof setup === 'object' ? setup : {};
      return { secs: s.secs || DEF.secs, press: s.press || DEF.press, bounce: !!s.bounce, light: pts(s.light, DEF.light), knob: pts(s.knob, DEF.knob) };
    }
    var stub = function (name) { return 'var $builtinmodule = function () { return Sk.loopPico(' + JSON.stringify(name) + '); };'; };
    var FILES = { 'src/lib/_pico.js': stub('_pico'), 'src/lib/time.js': stub('time'), 'src/lib/utime.js': stub('time'),
      'src/lib/machine.py': MACHINE_PY, 'src/lib/random.py': RANDOM_PY, 'src/lib/urandom.py': 'from random import *\n' };

    /* ── running: one at a time, since Skulpt keeps its state in one place ── */
    var queue = Promise.resolve();
    function ready() {
      // Skulpt has no KeyboardInterrupt. Real Python's comes from BaseException, so `except Exception` doesn't catch it.
      if (!Sk.builtins.KeyboardInterrupt) Sk.builtins.KeyboardInterrupt = Sk.misceval.buildClass({ __name__: new Sk.builtin.str('builtins') }, function () {}, 'KeyboardInterrupt', [Sk.builtin.BaseException]);
      Sk.loopPico = module;
    }
    function run(code, opts) {
      opts = opts || {};
      var cfg = config(opts.setup);
      var go = function () {
        if (typeof Sk === 'undefined' || !Sk.misceval) return runPy(code, opts);
        ready(); P = fresh(cfg);
        var me = P, o = { onOut: opts.onOut, inputs: opts.inputs, input: opts.input, limit: opts.limit, files: FILES };
        return runPy(code, o).then(function (r) {
          // an error raised inside the practice modules is reported on the learner's line that led to it
          if (r.err && r.tb && r.tb.length && r.tb[0].filename !== '<stdin>.py') {
            var mine = r.tb.filter(function (f) { return f.filename === '<stdin>.py'; })[0];
            if (mine) { r.line = mine.lineno; r.err = r.err.replace(/ on line \d+$/, '') + ' on line ' + mine.lineno; }
          }
          if (r.err && /^KeyboardInterrupt/.test(r.err) && me.cut) { r.err = null; r.line = null; }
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
      return { end: g.now / US, cut: !!g.cut, secs: g.cfg.secs, used: g.used, cfg: g.cfg, log: log };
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
        light: function (t) { return interp(b.cfg.light, t); }
      };
    }

    /* ── judging ── */
    var named = function (pin) { var p = PART[pin]; return p ? p.name + (pin === 'LED' ? '' : ' (' + pin + ')') : 'pin ' + pin; };
    var secs = function (t) { var r = Math.round(t * 100) / 100; return (r === Math.round(r) ? r.toFixed(0) : r === Math.round(r * 10) / 10 ? r.toFixed(1) : r.toFixed(2)) + ' s'; };
    var pct = function (v) { return Math.round(v / 65535 * 100) + '%'; };
    function say(pin, st, pwm) {
      if (PART[pin] && PART[pin].k === 'buzz') return sounding(st) ? 'sounding at ' + st.hz + ' Hz' : 'silent';
      if (pwm && st.v > 0 && st.v < 65535) return 'at ' + pct(st.v) + ' brightness';
      return st.v > 0 ? 'on' : 'off';
    }
    /* Compare two runs' pins. Samples every 50 ms and between every change, skipping a moment either side of each change in the
       model's run (step.tol seconds, 0.05 unless the step says, and less beside a short pulse), so that an answer a few milliseconds
       early or late still passes. */
    function compare(want, got, step) {
      var tol = step.tol !== undefined ? step.tol : 0.05, dtol = step.duty !== undefined ? step.duty : 2000;
      var T = Math.max(want.end, got.end, 0.001), mine = pinsOf(want), theirs = pinsOf(got);
      // the pins the model answer uses come first, so that the message is about the part the task is about
      var by = function (set) { return PARTS.map(function (p) { return p.pin; }).filter(function (p) { return set[p]; }).concat(Object.keys(set).filter(function (p) { return !PART[p]; }).sort()); };
      var order = by(mine).concat(by(theirs).filter(function (p) { return !mine[p]; })), nm = by(mine).length;
      var first = null, best = null;
      order.forEach(function (pin, n) {
        if (n >= nm && best) return;      // a part the model answer never uses is only reported when all the rest match
        first = null;
        var wt = track(want, pin), gt = track(got, pin), edges = [], times = [], i;
        var pwm = want.log.concat(got.log).some(function (e) { return e[1] === pin && e[2] > 0 && e[2] < 65535; });
        // the moment either side of a change that isn't judged: `tol`, or less where the light is only on (or off) for a moment
        wt.forEach(function (s, j) { if (j > 0) edges.push([s[0], Math.min(tol, 0.4 * Math.min(s[1] - s[0], wt[j - 1][1] - wt[j - 1][0]))]); });
        for (i = 0; i <= T + 1e-9; i += 0.05) times.push(i);
        wt.concat(gt).forEach(function (s) { var b = Math.min(s[1], T + 0.5); if (b > s[0]) times.push((s[0] + b) / 2); });
        times.push(T + 0.25);
        times.sort(function (a, b) { return a - b; }).forEach(function (t) {
          if (first && first.t <= t) return;
          if (edges.some(function (e) { return Math.abs(e[0] - t) < e[1]; })) return;
          var a = stateAt(want, pin, t), b = stateAt(got, pin, t), same;
          if (PART[pin] && PART[pin].k === 'buzz') same = sounding(a) === sounding(b) && (!sounding(a) || Math.abs(a.hz - b.hz) <= Math.max(2, a.hz * 0.01));
          else same = pwm ? Math.abs(a.v - b.v) <= dtol : (a.v > 0) === (b.v > 0);
          if (!same) first = { t: t, pin: pin, a: a, b: b, pwm: pwm };
        });
        if (first && (!best || first.t < best.t)) best = first;
      });
      first = best;
      if (!first) return null;
      var when = first.t > T ? 'At the end' : 'At ' + secs(first.t);
      return when + ', ' + named(first.pin) + ' should be ' + say(first.pin, first.a, first.pwm) + ', but yours is ' + say(first.pin, first.b, first.pwm) + '.';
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
          var want = norm(m.out), got = norm(r.out);
          if ((want !== '' || step.out) && step.out !== false && !sameOut(want, got, step.near)) return { ok: false, kind: got ? 'out' : 'empty', res: r, got: got, want: want, near: loose(got) === loose(want) };
          if (step.pins !== false && m.board && m.board.log.length) {
            if (!r.board || !r.board.log.length) return { ok: false, kind: 'dom', msg: 'Nothing changed on the board. Set the pin up with `Pin(…, Pin.OUT)`, then switch it on.' };
            var miss = compare(m.board, r.board, step);
            if (miss) return { ok: false, kind: 'dom', msg: miss };
          }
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
      else if (/can't convert float to int/.test(m)) f.tip = '`sleep_ms()` and `sleep_us()` take a whole number. For half a second, write `time.sleep_ms(500)` or `time.sleep(0.5)`.';
      else if (/doesn't run interrupts/.test(m)) f.tip = 'Read the pin with `.value()` inside a `while True:` loop instead, with a short `time.sleep_ms()` in it.';
      else if (/ImportError/.test(m) && /machine/.test(m + code)) f.tip = 'The practice board’s `machine` module has `Pin`, `ADC` and `PWM`. Import them with `from machine import Pin, ADC, PWM`.';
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
        '<text class="pkt" x="170" y="27">Raspberry Pi Pico</text>';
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
      return '<svg viewBox="0 0 320 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    function rows(b) {
      var used = b.used || {}, have = pinsOf(b), list = [];
      PARTS.forEach(function (p) {
        if (p.k === 'led' || p.k === 'buzz') { if (have[p.pin] || used[p.pin] === 'out' || used[p.pin] === 'pwm') list.push({ pin: p.pin, k: p.k, c: p.c, label: p.pin === 'LED' ? 'Pico LED' : p.pin + ' ' + p.short }); }
        else if (used[p.pin]) list.push({ pin: p.pin, k: p.k, label: p.pin + ' ' + p.short });
      });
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
        } else track(b, r.pin).forEach(function (s) {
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
        else { var st = stateAt(b, r.pin, t); bits.push((PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin) + ' is ' + say(r.pin, st, st.v > 0 && st.v < 65535)); }
      });
      return 'The practice board at ' + secs(t) + (bits.length ? ': ' + bits.join(', ') + '.' : '. Nothing on it has been used.');
    }
    function tell(b) {
      var bits = rows(b).filter(function (r) { return r.k === 'led' || r.k === 'buzz' || r.k === 'pin'; }).map(function (r) {
        var was = 0, nm = PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin;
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
      var said = r ? norm(r.out).split('\n') : [''];
      if (said.join('')) html += '<pre>' + e(said.length > 10 ? said.slice(0, 8).join('\n') + '\n… and ' + (said.length - 8) + ' more lines' : said.join('\n')) + '</pre>';
      return html;
    }
    return { PARTS: PARTS, config: config, run: run, check: check, judged: judged, friendly: friendly, view: view, compare: compare,
      pic: pic, strip: strip, headX: headX, now: now, tell: tell, goal: goal, span: span, stateAt: stateAt };
  })();
