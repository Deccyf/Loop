// Tests for the practice Pico (src/core/12-micropython.js), with no browser:  node t_el.js
// MicroPython runs in Skulpt, as in the app; each test runs a little program and looks at what it printed, the error, or the board.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), E = K.el;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 400) + '\n  want: ' + want); } };
const run = (code, setup) => K.run('mpy', code, { setup });
const out = async (code, setup) => { const r = await run(code, setup); return r.err ? 'ERR ' + r.err : K.norm(r.out); };
const H = 'from machine import Pin, ADC, PWM\nimport time\n';
(async () => {
  // pins as outputs
  t('on and value', await out(H + 'p = Pin(15, Pin.OUT)\np.on()\nprint(p.value())\np.off()\nprint(p.value())'), '1\n0');
  t('toggle', await out(H + 'p = Pin(15, Pin.OUT)\np.toggle()\nprint(p())\np.toggle()\nprint(p())'), '1\n0');
  t('value= on creation', await out(H + 'p = Pin(14, Pin.OUT, value=1)\nprint(p.value())'), '1');
  t('high and low', await out(H + 'p = Pin(13, Pin.OUT)\np.high()\nprint(p.value())\np.low()\nprint(p.value())'), '1\n0');
  t('repr', await out(H + 'print(Pin(15, Pin.OUT))\nprint(Pin(16, Pin.IN, Pin.PULL_UP))\nprint(Pin("LED", Pin.OUT))'), 'Pin(GPIO15, mode=OUT)\nPin(GPIO16, mode=IN, pull=PULL_UP)\nPin(GPIO25, mode=OUT)');
  t('constants', await out(H + 'print(Pin.IN, Pin.OUT, Pin.PULL_UP, Pin.PULL_DOWN)'), '0 1 1 2');
  t('names for one pin', (await run(H + 'Pin("GP15", Pin.OUT).on()\nPin("GPIO14", Pin.OUT).on()')).board.log.map(e => e[1]).join(' '), 'GP15 GP14');
  t('LED and 25 are the same', (await run(H + 'Pin(25, Pin.OUT).on()')).board.log[0][1], 'LED');
  t('invalid pin', (await run(H + 'Pin(30)')).err, 'ValueError: invalid pin on line 3');
  t('unknown named pin', (await run(H + 'Pin("GP23")')).err, /ValueError: unknown named pin "GP23"/);
  t('not a pin', (await run(H + 'Pin(1.5)')).err, /TypeError: can't convert float to int/);
  t('bad mode', (await run(H + 'Pin(15, 7)')).err, /ValueError: invalid pin mode: 7/);
  t('the error is on the learner\'s line', (await run(H + '\n\nled = Pin(40, Pin.OUT)')).line, 5);
  t('no Pin.OUT, no light', (await run(H + 'p = Pin(15)\np.on()')).board.log.length, 0);
  t('OUT later shows the value', (await run(H + 'p = Pin(15)\np.on()\np.init(Pin.OUT)')).board.log.length, 1);
  t('irq is not on the board', (await run(H + 'Pin(16, Pin.IN).irq(handler=None)')).err, /NotImplementedError: the practice board doesn't run interrupts/);
  t('machine.freq', await out('import machine\nprint(machine.freq())'), '125000000');
  // the clock
  t('sleep moves the clock', (await run(H + 'p = Pin(15, Pin.OUT)\np.on()\ntime.sleep(1.5)\np.off()')).board.log.map(e => e[0]).join(' '), '0 1.5');
  t('sleep_ms and sleep_us', await out(H + 'time.sleep_ms(250)\ntime.sleep_us(500)\nprint(time.ticks_ms(), time.ticks_us())'), '250 250500');
  t('sleep_ms wants a whole number', (await run(H + 'time.sleep_ms(0.5)')).err, /TypeError: can't convert float to int on line 3/);
  t('ticks_diff', await out(H + 'a = time.ticks_ms()\ntime.sleep(2)\nprint(time.ticks_diff(time.ticks_ms(), a))'), '2000');
  t('ticks_diff wraps', await out(H + 'print(time.ticks_diff(5, 1073741820), time.ticks_add(1073741820, 10))'), '9 6');
  t('utime is time', await out('import utime\nutime.sleep(1)\nprint(utime.ticks_ms())'), '1000');
  t('a run stops after 10 s', (await run(H + 'while True:\n    time.sleep(1)')).board.end, 10);
  t('stopped is not an error', (await run(H + 'while True:\n    time.sleep(1)')).err, null);
  t('secs sets the length', (await run(H + 'while True:\n    time.sleep(1)', { secs: 3 })).board.end, 3);
  t('the stop is a KeyboardInterrupt', await out(H + 'try:\n    while True:\n        time.sleep(1)\nexcept KeyboardInterrupt:\n    print("stopped", time.ticks_ms())'), 'stopped 10000');
  t('except Exception lets it through', await out(H + 'try:\n    while True:\n        time.sleep(1)\nexcept Exception:\n    print("caught")\nprint("after")'), '');
  t('flat out is an error', (await run(H + 'p = Pin(15, Pin.OUT)\nwhile True:\n    p.toggle()')).err, /RuntimeError: the pins changed over 500 times/);
  t('flat out explained', K.friendly('mpy', 'RuntimeError: the pins changed over 500 times with no time passing on line 4', '').tip, /time\.sleep\(\)/);
  t('time limit explained', K.friendly('mpy', 'TimeLimitError: Program exceeded run time limit. on line 3', '').tip, /time only passes/);
  // inputs
  t('pull-up reads 1', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\nprint(b.value())'), '1');
  t('pressed reads 0', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\ntime.sleep(2.5)\nprint(b.value())'), '0');
  t('the press ends', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\ntime.sleep(3.5)\nprint(b.value())'), '1');
  t('pull-down and a button to ground', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_DOWN)\nprint(b.value())\ntime.sleep(2.5)\nprint(b.value())'), '0\n0');
  t('a floating pin reads both', /0/.test(await out(H + 'b = Pin(16, Pin.IN)\nfor i in range(12):\n    print(b.value())')) && /1/.test(await out(H + 'b = Pin(16, Pin.IN)\nfor i in range(12):\n    print(b.value())')), true);
  t('a reading takes 1 ms', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\nb.value()\nb.value()\nprint(time.ticks_ms())'), '2');
  t('reading an output is free', await out(H + 'p = Pin(15, Pin.OUT)\np.value()\nprint(time.ticks_ms())'), '0');
  t('the step scripts the press', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\ntime.sleep(0.5)\nprint(b.value())', { press: [[0.4, 0.6]] }), '0');
  t('bounce', await out(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\ntime.sleep(1)\nprint([b.value() for i in range(6)])', { press: [[1, 2]], bounce: true }), '[0, 1, 0, 1, 0, 0]');
  t('a poll loop is quick enough', (await (async () => { const t0 = Date.now(); await run(H + 'b = Pin(16, Pin.IN, Pin.PULL_UP)\nled = Pin(15, Pin.OUT)\nwhile True:\n    led.value(b.value() == 0)'); return Date.now() - t0; })()) < 2500, true);
  // ADC
  t('ADC by number, pin or channel', await out(H + 'print(ADC(26).read_u16() == ADC(Pin(26)).read_u16() == ADC(0).read_u16())'), 'True');
  t('ADC repr', await out(H + 'print(ADC(27), ADC(4))'), '<ADC channel=1> <ADC channel=4>');
  t('no ADC on GP15', (await run(H + 'ADC(Pin(15))')).err, "ValueError: Pin doesn't have ADC capabilities on line 3");
  t('readings are twelve bits spread over sixteen', await out(H + 'v = ADC(26).read_u16()\nprint(v, (v >> 4) << 4 | (v >> 12) == v)'), '51996 True');
  t('the light falls', await out(H + 'a = ADC(26)\nx = a.read_u16()\ntime.sleep(5)\nprint(x > a.read_u16())'), 'True');
  t('a constant knob', await out(H + 'print(ADC(27).read_u16())', { knob: 65535 }), '65535');
  t('a scripted light', await out(H + 'a = ADC(26)\ntime.sleep(1)\nprint(a.read_u16())', { light: [[0, 0], [2, 32768]] }), /^163\d\d$/);
  t('the temperature sensor', await out(H + 'v = ADC(4).read_u16() * 3.3 / 65535\nprint(round(27 - (v - 0.706) / 0.001721))'), '21');
  t('used for the strip', JSON.stringify((await run(H + 'ADC(26).read_u16()')).board.used), '{"GP26":"adc"}');
  // PWM
  t('PWM getters', await out(H + 'p = PWM(Pin(15), freq=1000, duty_u16=32768)\nprint(p.freq(), p.duty_u16())'), '1000 32768');
  t('PWM repr', await out(H + 'print(PWM(Pin(15)), PWM(Pin(18)))'), '<PWM slice=7 channel=1 invert=0> <PWM slice=1 channel=0 invert=0>');
  t('freq too small', (await run(H + 'PWM(Pin(15)).freq(5)')).err, /ValueError: freq too small/);
  t('freq too large', (await run(H + 'PWM(Pin(15)).freq(70000000)')).err, /ValueError: freq too large/);
  t('duty is clamped', await out(H + 'p = PWM(Pin(15), freq=1000)\np.duty_u16(70000)\nprint(p.duty_u16())'), '65535');
  t('pins in a slice share a frequency', await out(H + 'a = PWM(Pin(14), freq=1000)\nb = PWM(Pin(15), freq=1000)\nb.freq(500)\nprint(a.freq())'), '500');
  t('duty for brightness', (await run(H + 'p = PWM(Pin(15), freq=1000)\np.duty_u16(16384)')).board.log.slice(-1)[0][2], 16384);
  t('deinit stops the slice', (await run(H + 'p = PWM(Pin(15), freq=1000, duty_u16=30000)\ntime.sleep(1)\np.deinit()')).board.log.slice(-1)[0].slice(0, 3).join(' '), '1 GP15 0');
  t('invert', (await run(H + 'p = PWM(Pin(15), freq=1000, duty_u16=0, invert=True)')).board.log.slice(-1)[0][2], 65535);
  t('duty_ns', await out(H + 'p = PWM(Pin(15), freq=1000)\np.duty_ns(250000)\nprint(p.duty_u16())'), '16383');
  t('back to a plain output', (await run(H + 'p = PWM(Pin(15), freq=1000, duty_u16=30000)\nq = Pin(15, Pin.OUT)\nq.on()')).board.log.slice(-1)[0][2], 65535);
  // random: the same every run
  t('random is repeatable', await out('import random\nprint(random.randint(1000, 3000), random.randint(1000, 3000))'), '1160 1847');
  t('random is repeatable again', await out('import random\nprint(random.randint(1000, 3000))'), '1160');
  t('choice and range', await out('import random\nx = [random.randint(1, 6) for i in range(200)]\nprint(min(x), max(x), random.choice("ab") in "ab", 0 <= random.random() < 1)'), '1 6 True True');
  t('seed', await out('import random\nrandom.seed(7)\na = random.random()\nrandom.seed(7)\nprint(a == random.random())'), 'True');
  // what the app shows
  const blink = await run(H + 'p = Pin(15, Pin.OUT)\nwhile True:\n    p.toggle()\n    time.sleep(0.5)');
  t('the timeline in words', E.tell(blink.board), /^Timeline over 10 s: the red LED changed 20 times: on at 0 s, off at 0\.5 s/);
  t('the board in words', E.now(blink.board, 0.25), 'The practice board at 0.25 s: the red LED is on.');
  t('the board is drawn', E.pic(blink.board, 0.25), /^<svg[\s\S]*class="led c-red" cx="114" cy="78" r="10" style="opacity:1\.00"/);
  t('the strip is drawn', E.strip(blink.board, { head: true }), /GP15 red[\s\S]*data-ph/);
  t('the goal box', E.goal(blink), /brd-strip/);
  t('long output is cut in the goal box', E.goal({ out: Array(20).fill('x').join('\n') }), /and 12 more lines/);
  t('the playhead', E.headX(blink.board, 5), 189);
  const v = E.view(blink.board);
  t('view: on', v.on('GP15', 0.25) && !v.on('GP15', 0.75), true);
  t('view: changes', v.changes('GP15'), 20);
  const tune = await run(H + 'b = PWM(Pin(18), freq=440, duty_u16=32768)\ntime.sleep(1)\nb.freq(880)\ntime.sleep(1)\nb.duty_u16(0)');
  t('view: hz', [0.5, 1.5, 2.5].map(x => E.view(tune.board).hz('GP18', x)).join(' '), '440 880 0');
  // judging
  const step = { sol: H + 'p = Pin(15, Pin.OUT)\nwhile True:\n    p.on()\n    time.sleep(0.5)\n    p.off()\n    time.sleep(0.5)', setup: { secs: 4 } };
  t('a different way passes', (await K.checkCode('mpy', step, H + 'p = Pin(15, Pin.OUT)\nwhile True:\n    p.toggle()\n    time.sleep_ms(500)')).ok, true);
  t('too fast fails, with the moment', (await K.checkCode('mpy', step, H + 'p = Pin(15, Pin.OUT)\nwhile True:\n    p.toggle()\n    time.sleep(0.25)')).msg, 'At 0.25 s, the red LED (GP15) should be on, but yours is off.');
  t('the wrong LED', (await K.checkCode('mpy', step, H + 'p = Pin(14, Pin.OUT)\nwhile True:\n    p.toggle()\n    time.sleep(0.5)')).msg, 'At 0 s, the red LED (GP15) should be on, but yours is off.');
  t('nothing on the board', (await K.checkCode('mpy', step, 'print("zzz")')).msg, /Nothing changed on the board/);
  t('an error', (await K.checkCode('mpy', step, H + 'Pin(99)')).kind, 'err');
  const fade = { sol: H + 'p = PWM(Pin(15), freq=1000)\np.duty_u16(32768)\ntime.sleep(1)' };
  t('brightness', (await K.checkCode('mpy', fade, H + 'p = PWM(Pin(15), freq=1000)\np.duty_u16(6000)\ntime.sleep(1)')).msg, /should be at 50% brightness, but yours is at 9% brightness/);
  const note = { sol: H + 'b = PWM(Pin(18), freq=440, duty_u16=32768)\ntime.sleep(1)\nb.duty_u16(0)' };
  t('pitch', (await K.checkCode('mpy', note, H + 'b = PWM(Pin(18), freq=330, duty_u16=32768)\ntime.sleep(1)\nb.duty_u16(0)')).msg, /should be sounding at 440 Hz, but yours is sounding at 330 Hz/);
  t('any loud duty will do', (await K.checkCode('mpy', note, H + 'b = PWM(Pin(18), freq=440, duty_u16=20000)\ntime.sleep(1)\nb.duty_u16(0)')).ok, true);
  const said = { sol: 'print("Reaction:", 300, "ms")', near: 10 };
  t('near numbers', (await K.checkCode('mpy', said, 'print("Reaction: 305 ms")')).ok, true);
  t('not near enough', (await K.checkCode('mpy', said, 'print("Reaction: 330 ms")')).kind, 'out');
  t('expect is judged as Python is', (await K.checkCode('mpy', { expect: '12 mA', sol: 'print("12 mA")' }, 'print("12 mA")')).ok, true);
  t('must', (await K.checkCode('mpy', { sol: H + 'Pin("LED", Pin.OUT).on()', must: [[/"LED"/, 'Use the name']] }, H + 'Pin(25, Pin.OUT).on()')).msg, 'Use the name');
  t('pins: false judges the printing only', (await K.checkCode('mpy', { sol: H + 'Pin(15, Pin.OUT).on()\nprint("on")', pins: false }, H + 'print("on")')).ok, true);
  // and Python itself is untouched
  t('Python keeps its own time', await K.run('py', 'import time\nprint(time.time() > 1000000000)').then(r => K.norm(r.out)), 'True');
  t('Python has no machine', await K.run('py', 'import machine').then(r => r.err), /ImportError|No module named machine/);
  t('KeyboardInterrupt, once defined, is a BaseException as in Python', await K.run('py', 'print(issubclass(KeyboardInterrupt, Exception), issubclass(KeyboardInterrupt, BaseException))').then(r => K.norm(r.out)), 'False True');
  console.log(n + ' tests, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})();
