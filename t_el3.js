// Tests for what Level 3 added to the practice Pico (src/core/12-micropython.js), with no browser:  node t_el3.js
// The UARTs (the GPS on UART0 and the wire from GP8 to GP9), the strip through MicroPython's own neopixel module, the capacitor on
// GP20 and GP28, VSYS on ADC(29), the lamp on GP21, and how each is drawn, put into words and judged. t_el.js and t_el2.js have the rest.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), E = K.el;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 500) + '\n  want: ' + want); } };
const run = (code, setup) => K.run('mpy', code, { setup });
const out = async (code, setup) => { const r = await run(code, setup); return r.err ? 'ERR ' + r.err : K.norm(r.out); };
const H = 'from machine import Pin, PWM, ADC, UART\nimport time\n';
const G = H + 'gps = UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1), timeout=1000)\n';
const L = H + 'u = UART(1, baudrate=9600, tx=Pin(8), rx=Pin(9))\n';
const N = 'from machine import Pin\nfrom neopixel import NeoPixel\nimport time\nnp = NeoPixel(Pin(22), 8)\n';
const C = H + 'charge = Pin(20, Pin.OUT)\ncap = ADC(28)\n';
(async () => {
  // the UARTs
  t('repr, as the rp2 port prints it', await out(H + 'print(UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1)))'), 'UART(0, baudrate=9600, bits=8, parity=None, stop=1, tx=0, rx=1, txbuf=256, rxbuf=256, timeout=0, timeout_char=2, invert=None, irq=0)');
  t('the defaults: 115200, and UART1 on GP4 and GP5', await out(H + 'print(UART(1))'), 'UART(1, baudrate=115200, bits=8, parity=None, stop=1, tx=4, rx=5, txbuf=256, rxbuf=256, timeout=0, timeout_char=1, invert=None, irq=0)');
  t('positional baud, parity and stop, and the buffers', await out(H + 'print(UART(0, 4800, 8, 1, 2, rxbuf=512, timeout=50))'), 'UART(0, baudrate=4800, bits=8, parity=1, stop=2, tx=0, rx=1, txbuf=256, rxbuf=512, timeout=50, timeout_char=3, invert=None, irq=0)');
  t('pins by number or name', await out(H + 'print(UART(0, 9600, tx=12, rx="GP13"))'), /tx=12, rx=13/);
  t('no UART 2', (await run(H + 'UART(2)')).err, "ValueError: UART(2) doesn't exist on line 3");
  t('bad TX pin', (await run(H + 'UART(0, 9600, tx=Pin(1), rx=Pin(1))')).err, /ValueError: bad TX pin/);
  t('bad RX pin', (await run(H + 'UART(1, 9600, tx=Pin(8), rx=Pin(1))')).err, /ValueError: bad RX pin/);
  t('UART1 can\'t use UART0\'s pins', (await run(H + 'UART(1, 9600, tx=Pin(0))')).err, /ValueError: bad TX pin/);
  t('bad pin explained', K.friendly('mpy', 'ValueError: bad TX pin on line 3', '').tip, /UART0 sends on GP0/);
  t('no UART explained', K.friendly('mpy', "ValueError: UART(2) doesn't exist on line 3", '').tip, /two UARTs/);
  t('UART must be imported', K.friendly('mpy', "NameError: name 'UART' isn't defined on line 3", '').tip, /from machine import Pin, UART/);
  // the wire from GP8 to GP9
  t('what goes out comes back, in time', await out(L + 'print(u.write("hello\\n"))\nprint(u.any())\ntime.sleep_ms(10)\nprint(u.any(), u.read())'), '6\n0\n6 b\'hello\\n\'');
  t('a character takes a little over a millisecond at 9600', await out(L + 'u.write("abc")\ntime.sleep_us(2000)\nprint(u.any())'), '1');
  t('read(n) takes some, read() takes the rest', await out(L + 'u.write(b"abcdef")\ntime.sleep_ms(10)\nprint(u.read(2), u.read())'), "b'ab' b'cdef'");
  t('nothing there is None', await out(L + 'print(u.read(), u.readline(), u.read(4))'), 'None None None');
  t('readinto', await out(L + 'u.write(b"xyz")\ntime.sleep_ms(5)\nb = bytearray(5)\nprint(u.readinto(b), b)'), "3 bytearray(b'xyz\\x00\\x00')");
  t('readchar and writechar', await out(L + 'u.writechar(65)\ntime.sleep_ms(2)\nprint(u.readchar(), u.readchar())'), '65 -1');
  t('txdone and flush', await out(L + 'u.write(b"0123456789")\nprint(u.txdone())\nu.flush()\nprint(u.txdone(), time.ticks_ms())'), 'False\nTrue 10');
  t('any() takes a millisecond, as reading a pin does', await out(L + 'u.any()\nu.any()\nprint(time.ticks_ms())'), '2');
  t('a different speed at the far end is nonsense', await out(H + 'a = UART(1, baudrate=9600, tx=Pin(8), rx=Pin(9))\na.write(b"hi")\na.init(baudrate=4800)\ntime.sleep_ms(10)\nprint(a.read())'), /^b'\\x[89a-f]/);
  t('only what arrives after init is heard', await out(L + 'u.write(b"one")\ntime.sleep_ms(10)\nv = UART(1, baudrate=9600, tx=Pin(8), rx=Pin(9))\nprint(v.read())'), 'None');
  t('the buffer holds 256, and the chip 32 more', await out(L + 'u.write(bytes(400))\ntime.sleep(1)\nprint(u.any(), len(u.read()))'), '256 288');
  t('deinit', await out(L + 'u.deinit()\nprint(u)'), /baudrate=0/);
  // the GPS on UART0
  const first = await out(G + 'for i in range(2):\n    print(gps.readline())\nprint(time.ticks_ms())');
  t('no fix yet: empty fields, real checksums', first, "b'$GPRMC,,V,,,,,,,,,,N*53\\r\\n'\nb'$GPGGA,,,,,,0,00,99.99,,,,,,*48\\r\\n'\n560");
  const fixed = await out(G + 'while True:\n    line = gps.readline()\n    if line and b",A," in line:\n        print(line)\n        print(gps.readline())\n        break');
  t('a fix: time, position, knots, course, date', fixed, /^b'\$GPRMC,101503\.00,A,5128\.\d{5},N,00000\.\d{5},W,3\.517,52\.00,101226,,,A\*[0-9A-F]{2}\\r\\n'\nb'\$GPGGA,101503\.00,5128\.\d{5},N,00000\.\d{5},W,1,07,1\.21,46\.3,M,45\.9,M,,\*[0-9A-F]{2}\\r\\n'$/);
  t('every checksum is right', await out(G + 'ok = 0\nfor i in range(12):\n    s = gps.readline().decode().strip()\n    body, cs = s[1:].split("*")\n    x = 0\n    for ch in body:\n        x ^= ord(ch)\n    ok += x == int(cs, 16)\nprint(ok)'), '12');
  t('the step scripts the fix and the speed', await out(G + 'while True:\n    f = gps.readline().decode().split(",")\n    if f[0] == "$GPRMC":\n        print(f[2], f[7])\n        break', { gps: { fix: 0, speed: 5 } }), 'A 5.000');
  t('with no timeout, lines come in pieces', await out(H + 'gps = UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1))\nwhile True:\n    line = gps.readline()\n    if line:\n        print(line)\n        break\n    time.sleep_ms(3)'), /^b'\$GP?R?'$/);
  const wrong = await run(H + 'gps = UART(0, tx=Pin(0), rx=Pin(1), timeout=1000)\nline = gps.readline()\nprint(line[-1], line[0] > 127)\nline.decode()');
  t('the wrong speed: nonsense, with its line ends', K.norm(wrong.out), '10 True');
  t('and MicroPython\'s UnicodeError', wrong.err, 'UnicodeError on line 6');
  t('the wrong speed explained', K.friendly('mpy', 'UnicodeError on line 6', '').tip, /baudrate=9600/);
  t('a read that came back empty, explained', K.friendly('mpy', "AttributeError: 'NoneType' object has no attribute 'decode' on line 4", 'line = gps.readline()\nline.decode()').tip, /if line:/);
  t('a GPS that is never read keeps the first 288 bytes, and loses the rest', await out(H + 'gps = UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1))\ntime.sleep(5)\nprint(len(gps.read()))'), '288');
  t('writing to the GPS is harmless', await out(G + 'print(gps.write("$PUBX,40,GLL,0,0,0,0*5C\\r\\n"))'), '25');
  // the strip
  t('neopixel is MicroPython\'s', await out(N + 'print(np.ORDER, np.bpp, len(np), np.timing)'), '(1, 0, 2, 3) 3 8 (400, 850, 800, 450)');
  const strip = await run(N + 'np[0] = (40, 0, 0)\nnp[1] = (0, 20, 5)\nnp.write()\nprint(np[1], np.buf[0:3])\ntime.sleep(1)\nnp.fill((0, 0, 0))\nnp.write()');
  t('colours read back, and go out green first', K.norm(strip.out), "(0, 20, 5) bytearray(b'\\x00(\\x00')");
  t('write() sends them', JSON.stringify(strip.board.log), '[[0,"STRIP",1,0],[1,"STRIP",0,0]]');
  t('view: pixels', JSON.stringify([E.view(strip.board).pixel(1, 0.5), E.view(strip.board).pixel(0, 1.5)]), '[[0,20,5],[0,0,0]]');
  t('the strip in words', E.now(strip.board, 0.5), 'The practice board at 0.5 s: the strip shows pixel 0 red (40, 0, 0), pixel 1 lit (0, 20, 5), the rest off.');
  t('the strip\'s run in words', E.tell(strip.board), 'Timeline over 1 s: the strip changed twice: pixel 0 red (40, 0, 0), pixel 1 lit (0, 20, 5), the rest off at 0 s; all off at 1 s.');
  t('nothing reaches it without write()', (await run(N + 'np[0] = (40, 0, 0)')).board.log.length, 0);
  t('bitstream on another pin doesn\'t reach it', (await run('from machine import Pin, bitstream\np = Pin(3, Pin.OUT)\nbitstream(p, 0, (400, 850, 800, 450), b"\\x00\\x28\\x00")')).board.log.length, 0);
  t('bitstream straight to GP22, green first', JSON.stringify(E.view((await run('from machine import Pin, bitstream\np = Pin(22, Pin.OUT)\nbitstream(p, 0, (400, 850, 800, 450), b"\\x28\\x00\\x00")')).board).pixel(0, 0)), '[0,40,0]');
  t('four bytes a pixel on a strip of three-byte pixels comes out wrong', JSON.stringify(E.view((await run('from machine import Pin\nfrom neopixel import NeoPixel\nnp = NeoPixel(Pin(22), 8, bpp=4)\nnp[0] = (40, 0, 0, 0)\nnp[1] = (40, 0, 0, 0)\nnp.write()')).board).pixel(1, 0)), '[0,0,40]');
  t('too fast is an error', (await run(N + 'i = 0\nwhile True:\n    i = (i + 1) % 8\n    np.fill((0, 0, 0))\n    np[i] = (9, 9, 9)\n    np.write()')).err, /RuntimeError: the strip changed over 300 times/);
  t('NeoPixel must be imported', K.friendly('mpy', "NameError: name 'NeoPixel' isn't defined on line 3", '').tip, /from neopixel import NeoPixel/);
  const stripStep = { sol: N + 'np[0] = (40, 0, 0)\nnp[2] = (0, 0, 40)\nnp.write()' };
  t('strip: another way to the same colours', (await K.checkCode('mpy', stripStep, N + 'for i, c in [(2, (0, 0, 40)), (0, (40, 0, 0))]:\n    np[i] = c\nnp.write()')).ok, true);
  t('strip: a colour a little out is near enough', (await K.checkCode('mpy', stripStep, N + 'np[0] = (42, 0, 0)\nnp[2] = (0, 0, 38)\nnp.write()')).ok, true);
  t('strip: the wrong colour', (await K.checkCode('mpy', stripStep, N + 'np[0] = (40, 0, 0)\nnp[2] = (0, 40, 0)\nnp.write()')).msg, 'At 0 s, pixel 2 of the strip should be blue (0, 0, 40), but yours is green (0, 40, 0).');
  t('strip: no write()', (await K.checkCode('mpy', stripStep, N + 'np[0] = (40, 0, 0)\nnp[2] = (0, 0, 40)')).msg, /Nothing reached the strip\. .*`np\.write\(\)`/);
  t('strip: never made', (await K.checkCode('mpy', stripStep, 'print(1)')).msg, /Nothing appeared on the strip/);
  t('strip: drawn as a row of eight', (E.pic(strip.board, 0.5).match(/class="pxb"/g) || []).length, 8);
  t('strip: a lit pixel in its colour', E.pic(strip.board, 0.5), /style="fill:rgb\(255,0,0\);opacity:/);
  t('strip: a row in the timeline', E.strip(strip.board), /GP22 strip[\s\S]*fill:rgb\(255,0,0\)/);
  // the capacitor
  t('63% after one time constant', await out(C + 'charge.on()\ntime.sleep(1)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))'), '2.09');
  t('full after five', await out(C + 'charge.on()\ntime.sleep(5)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))'), '3.28');
  t('the step sets the capacitor', await out(C + 'charge.on()\ntime.sleep(0.47)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))', { cap: 47 }), '2.09');
  t('and it empties the same way', await out(C + 'charge.on()\ntime.sleep(10)\ncharge.off()\ntime.sleep(1)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))', { secs: 12 }), '1.21');
  t('an input holds the charge', await out(C + 'charge.on()\ntime.sleep(5)\ncharge.init(Pin.IN)\ntime.sleep(4)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))'), '3.28');
  t('a pull-up charges it slowly, through 60 kΩ', await out(C + 'charge.init(Pin.IN, Pin.PULL_UP)\ntime.sleep(6)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))'), '2.09');
  t('PWM settles at its average', await out(H + 'p = PWM(Pin(20), freq=1000, duty_u16=16384)\ncap = ADC(28)\ntime.sleep(6)\nprint(round(cap.read_u16() * 3.3 / 65535, 2))'), '0.82');
  t('a timed charge', await out(C + 'charge.off()\ntime.sleep(5)\ns = time.ticks_ms()\ncharge.on()\nwhile cap.read_u16() < 41418:\n    pass\nprint(time.ticks_diff(time.ticks_ms(), s))'), '1001');
  const capr = await run(C + 'charge.on()\ntime.sleep(2)');
  t('view: the capacitor', E.view(capr.board).cap(1).toFixed(3), '2.086');
  t('the capacitor in words', E.now(capr.board, 1), 'The practice board at 1 s: the capacitor’s pin is on, the capacitor is at 2.09 V.');
  t('the capacitor drawn, and its curve', /class="canfill"[\s\S]*2\.09 V/.test(E.pic(capr.board, 1)) && /capacitor[\s\S]*class="curve"/.test(E.strip(capr.board)), true);
  t('PWM on GP20 is a duty, not a brightness', (await K.checkCode('mpy', { sol: H + 'p = PWM(Pin(20), freq=1000, duty_u16=32768)\ntime.sleep(1)' }, H + 'p = PWM(Pin(20), freq=1000, duty_u16=16384)\ntime.sleep(1)')).msg, 'At 0 s, the capacitor’s pin (GP20) should be at 50% duty, but yours is at 25% duty.');
  // VSYS, and the battery
  t('VSYS on USB, through the divider of three', await out(H + 'print(round(ADC(29).read_u16() * 3.3 / 65535 * 3, 2), ADC(3).read_u16() == ADC(29).read_u16())'), '4.8 True');
  const bat = await run(H + 'v = ADC(29)\nfor i in range(3):\n    print(round(v.read_u16() * 3.3 / 65535 * 3, 2))\n    time.sleep(4)', { vsys: [[0, 4.5], [10, 3.5]] });
  t('a battery the step scripts', K.norm(bat.out), '4.5\n4.1\n3.7');
  t('the battery drawn when it is scripted', /class="batfill"[\s\S]*3\.75 V/.test(E.pic(bat.board, 7.5)), true);
  t('the battery in words', E.now(bat.board, 7.5), 'The practice board at 7.5 s: the battery is at 3.75 V.');
  t('view: vsys', E.view(bat.board).vsys(5), 4);
  t('on USB there is no battery to draw', /class="batfill"/.test(E.pic((await run(H + 'ADC(29).read_u16()')).board, 0)), false);
  // the lamp
  const lamp = await run(H + 'l = PWM(Pin(21), freq=1000, duty_u16=32768)\ntime.sleep(1)\nl.duty_u16(65535)\ntime.sleep(1)');
  t('the lamp in words', E.now(lamp.board, 0.5), 'The practice board at 0.5 s: the lamp is at 50% brightness.');
  t('the lamp drawn, glowing', /class="glow c-lamp"[\s\S]*lamp 50%[\s\S]*GP21/.test(E.pic(lamp.board, 0.5)), true);
  t('the lamp\'s row in the timeline', E.strip(lamp.board), /GP21 lamp[\s\S]*class="st c-lamp"/);
  t('the lamp judged as a pin', (await K.checkCode('mpy', { sol: H + 'Pin(21, Pin.OUT).on()\ntime.sleep(1)' }, H + 'Pin(15, Pin.OUT).on()\ntime.sleep(1)')).msg, /^At 0 s, the lamp \(GP21\) should be on, but yours is off\.$/);
  // the GPS drawn
  const g = await run(G + 'while True:\n    gps.readline()');
  t('the GPS drawn, with its fix', /no fix[\s\S]*UART0/.test(E.pic(g.board, 1)) && /GPS fix/.test(E.pic(g.board, 4)), true);
  t('the GPS in words', E.now(g.board, 4), 'The practice board at 4 s: the GPS has a fix, moving at 4.4 knots.');
  t('the GPS\'s row: a band from its fix', E.strip(g.board), /GPS[\s\S]*class="st c-gps"/);
  // and Levels 1 and 2 are as they were
  t('Level 1 boards are as they were', /viewBox="0 0 320 128"/.test(E.pic((await run(H + 'Pin(15, Pin.OUT).on()')).board, 0)), true);
  t('a third row only when a part of Level 3 is used', /viewBox="0 0 320 210"/.test(E.pic(lamp.board, 0)), true);
  t('Python still has no machine', await K.run('py', 'import machine').then(r => r.err), /ImportError|No module named machine/);
  console.log(n + ' tests, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})();
