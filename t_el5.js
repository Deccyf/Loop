// Tests for what Level 5 added to the practice Pico (src/core/12-micropython.js), with no browser:  node t_el5.js
// async and await rewritten line for line, asyncio's event loop on the board's clock (tasks, gather, wait_for, Event, cancel, and the
// report of an exception nobody waited for), the watchdog, the heap and gc, sys.print_exception, a router that goes off and comes back,
// a sensor's loose wires, rp2 and _thread, and how each is drawn, put into words and judged. t_el.js to t_el4.js have the rest.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c), E = K.el;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup) => K.run('mpy', code, { setup });
const out = async (code, setup) => { const r = await run(code, setup); return r.err ? K.norm(r.out) + (r.out ? '\n' : '') + 'ERR ' + r.err : K.norm(r.out); };
const ok = async (step, code) => { const r = await K.checkCode('mpy', step, code); return r.ok ? 'ok' : r.msg || r.kind; };
const A = 'import asyncio\nimport time\n';
const BLINK = 'async def blink(led, every):\n    while True:\n        led.toggle()\n        await asyncio.sleep(every)\n';
const I2C = 'from machine import Pin, I2C\ni2c = I2C(0, sda=Pin(4), scl=Pin(5))\ndef read_temp():\n    d = i2c.readfrom_mem(0x18, 0x05, 2)\n    return (d[0] & 0x0F) * 16 + d[1] / 16\n';
const J = 'import network\nimport time\nfrom secrets import SSID, PASSWORD\nwlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwlan.connect(SSID, PASSWORD)\n';
(async () => {
  // async and await, rewritten line for line
  t('a coroutine runs under asyncio.run', await out(A + 'async def main():\n    print("hi")\n    return 5\nprint(asyncio.run(main()))'), 'hi\n5');
  t('calling one makes a generator object, and runs nothing', await out(A + 'async def main():\n    print("hi")\nprint(main())'), /^<generator object 'main' at 2001[0-9a-f]{4}>$/);
  t('await outside a function, in MicroPython\'s words', await out(A + 'await asyncio.sleep(1)'), "ERR SyntaxError: 'await' outside function on line 3");
  t('a plain def that awaits is a coroutine too, as MicroPython allows', await out(A + 'def f():\n    await asyncio.sleep(0.1)\n    return 2\nprint(asyncio.run(f()))'), '2');
  t('async with is beyond the practice board, and says so', (await run(A + 'async def f():\n    async with x:\n        pass')).err, "SyntaxError: the practice board can't run 'async with' on line 4");
  t('lines keep their numbers, so errors name the learner\'s line', (await run(A + '\nasync def f():\n\n    await asyncio.sleep(0.1)\n    x = [1][3]\nasyncio.run(f())')).err, 'IndexError: list index out of range on line 7');
  t('await inside strings and comments is left alone', await out(A + 'async def f():\n    s = "await me"  # await this\n    print(s)\nasyncio.run(f())'), 'await me');
  t('a method can be a coroutine', await out(A + 'class Box:\n    async def go(self, n):\n        await asyncio.sleep_ms(10)\n        return n * 2\nasync def main():\n    b = Box()\n    print(await b.go(4))\nasyncio.run(main())'), '8');
  t('asyncio.run of a library function named like a coroutine is left alone', await out(A + 'class K:\n    async def run(self):\n        return 1\nasync def main():\n    print(await K().run())\nasyncio.run(main())'), '1');
  t('uasyncio is the same module', await out('import uasyncio\nasync def f():\n    await uasyncio.sleep(0.2)\n    print("ok")\nuasyncio.run(f())'), 'ok');
  // the event loop, on the board's clock
  t('tasks take turns, earliest first', await out(A + 'async def w(name, ms):\n    for i in range(2):\n        print(name, time.ticks_ms())\n        await asyncio.sleep_ms(ms)\nasync def main():\n    asyncio.create_task(w("a", 300))\n    asyncio.create_task(w("b", 200))\n    await asyncio.sleep(1)\nasyncio.run(main())'), 'a 0\nb 0\nb 200\na 300');
  t('at the same moment, in the order they were queued', await out(A + 'async def w(n):\n    await asyncio.sleep_ms(100)\n    print(n)\nasync def main():\n    for n in [3, 1, 2]:\n        asyncio.create_task(w(n))\n    await asyncio.sleep(1)\nasyncio.run(main())'), '3\n1\n2');
  t('asyncio.run ends when its coroutine does, and the other tasks with it', await out(A + BLINK + 'from machine import Pin\nasync def main():\n    asyncio.create_task(blink(Pin(15, Pin.OUT), 0.2))\n    await asyncio.sleep(1)\nasyncio.run(main())\nprint("after", time.ticks_ms())'), 'after 1000');
  const two = await run(A + BLINK + 'from machine import Pin\nasync def main():\n    asyncio.create_task(blink(Pin(15, Pin.OUT), 0.5))\n    asyncio.create_task(blink(Pin(13, Pin.OUT), 0.2))\n    while True:\n        await asyncio.sleep(1)\nasyncio.run(main())');
  t('two blinking tasks keep their own time', E.tell(two.board), /green LED changed 50 times: on at 0 s, off at 0.2 s[\s\S]*red LED changed 20 times: on at 0 s, off at 0.5 s/);
  t('the board stops a loop that never ends, as Thonny would', JSON.stringify([two.err, two.board.end]), '[null,10]');
  t('time.sleep in a task holds up the rest', E.tell((await run(A + BLINK + 'from machine import Pin\nasync def slow():\n    await asyncio.sleep(1)\n    time.sleep(2)\nasync def main():\n    asyncio.create_task(blink(Pin(13, Pin.OUT), 0.25))\n    asyncio.create_task(slow())\n    await asyncio.sleep(4)\nasyncio.run(main())')).board), /green LED changed 8 times/);
  t('without await, asyncio.sleep waits for nothing', await out(A + 'async def f():\n    asyncio.sleep(1)\n    print(time.ticks_ms())\nasyncio.run(f())'), '0');
  t('sleep_ms wants a whole number', await out(A + 'async def f():\n    await asyncio.sleep_ms(0.5)\nasyncio.run(f())'), "ERR TypeError: can't convert float to int on line 4");
  t('sleep takes seconds, to the millisecond', await out(A + 'async def f():\n    await asyncio.sleep(0.2505)\n    print(time.ticks_ms())\nasyncio.run(f())'), '250');
  t('a reading in a task still takes the board\'s millisecond', await out(A + 'from machine import ADC\nasync def f():\n    ADC(26).read_u16()\n    await asyncio.sleep_ms(100)\n    print(time.ticks_ms())\nasyncio.run(f())'), '101');
  t('a function given without its brackets', await out(A + 'async def tick():\n    pass\nasyncio.create_task(tick)'), 'ERR TypeError: coroutine expected on line 5');
  t('...explained', K.friendly('mpy', 'TypeError: coroutine expected on line 5', 'asyncio.create_task(tick)').tip, /with its brackets/);
  t('asyncio.run of a plain function', await out(A + 'def main():\n    print("ran")\nasyncio.run(main())'), 'ran\nERR TypeError: coroutine expected on line 5');
  t('awaiting time.sleep, in MicroPython\'s words', await out(A + 'async def f():\n    await time.sleep(1)\nasyncio.run(f())'), "ERR TypeError: 'NoneType' object isn't iterable on line 4");
  t('...explained', K.friendly('mpy', "TypeError: 'NoneType' object isn't iterable on line 4", 'async def f():\n    await time.sleep(1)').tip, /await asyncio\.sleep\(\)/);
  t('a task gives back its answer', await out(A + 'async def f():\n    await asyncio.sleep(0.3)\n    return "done"\nasync def main():\n    t = asyncio.create_task(f())\n    print(t.done())\n    print(await t, t.done(), time.ticks_ms())\nasyncio.run(main())'), 'False\ndone True 300');
  t('gather: every answer, in order, as long as the slowest', await out(A + 'async def m(n, s):\n    await asyncio.sleep(s)\n    return n\nasync def main():\n    print(await asyncio.gather(m("a", 3), m("b", 1)), time.ticks_ms())\nasyncio.run(main())'), "['a', 'b'] 3000");
  t('gather raises the first exception', await out(A + 'async def bad():\n    await asyncio.sleep(0.1)\n    raise ValueError("no")\nasync def good():\n    await asyncio.sleep(1)\nasync def main():\n    try:\n        await asyncio.gather(good(), bad())\n    except ValueError as e:\n        print("caught", e, time.ticks_ms())\nasyncio.run(main())'), 'caught no 100');
  t('gather can return the exceptions instead', await out(A + 'async def bad():\n    raise ValueError("no")\nasync def main():\n    r = await asyncio.gather(bad(), return_exceptions=True)\n    print(type(r[0]).__name__)\nasyncio.run(main())'), 'ValueError');
  t('wait_for: in time', await out(A + 'async def f():\n    await asyncio.sleep(0.5)\n    return 7\nasync def main():\n    print(await asyncio.wait_for(f(), 2), time.ticks_ms())\nasyncio.run(main())'), '7 500');
  t('wait_for: too late, the coroutine is cancelled, then TimeoutError', await out(A + 'async def f():\n    try:\n        await asyncio.sleep(5)\n    except asyncio.CancelledError:\n        print("cancelled", time.ticks_ms())\n        raise\nasync def main():\n    try:\n        await asyncio.wait_for(f(), 1.5)\n    except asyncio.TimeoutError:\n        print("timed out", time.ticks_ms())\nasyncio.run(main())'), 'cancelled 1500\ntimed out 1500');
  t('wait_for_ms takes milliseconds', await out(A + 'async def f():\n    await asyncio.sleep(1)\nasync def main():\n    try:\n        await asyncio.wait_for_ms(f(), 250)\n    except asyncio.TimeoutError:\n        print(time.ticks_ms())\nasyncio.run(main())'), '250');
  t('an uncaught TimeoutError', (await run(A + 'async def f():\n    await asyncio.sleep(1)\nasync def main():\n    await asyncio.wait_for(f(), 0.1)\nasyncio.run(main())')).err, /^TimeoutError/);
  t('...explained', K.friendly('mpy', 'TimeoutError:  on line 6', 'await asyncio.wait_for(f(), 0.1)').tip, /except asyncio\.TimeoutError/);
  t('an Event wakes every task waiting on it', await out(A + 'ev = asyncio.Event()\nasync def w(n):\n    print("wait", n, await ev.wait())\nasync def main():\n    asyncio.create_task(w(1))\n    asyncio.create_task(w(2))\n    await asyncio.sleep(0.4)\n    ev.set()\n    print(ev.is_set())\n    await asyncio.sleep(0)\nasyncio.run(main())'), 'True\nwait 1 True\nwait 2 True');
  t('a set Event doesn\'t wait, until it\'s cleared', await out(A + 'ev = asyncio.Event()\nasync def main():\n    ev.set()\n    await ev.wait()\n    ev.clear()\n    print(ev.is_set(), time.ticks_ms())\nasyncio.run(main())'), 'False 0');
  t('the button through an Event', await out(A + 'from machine import Pin\nb = Pin(16, Pin.IN, Pin.PULL_UP)\nev = asyncio.Event()\nasync def watch():\n    while True:\n        if b.value() == 0:\n            ev.set()\n        await asyncio.sleep_ms(20)\nasync def main():\n    asyncio.create_task(watch())\n    await ev.wait()\n    print(time.ticks_ms())\nasyncio.run(main())'), '2017');
  t('cancel: CancelledError at the await, and finally runs', await out(A + 'async def s():\n    try:\n        await asyncio.sleep(10)\n    finally:\n        print("tidy", time.ticks_ms())\nasync def main():\n    t = asyncio.create_task(s())\n    await asyncio.sleep(1)\n    print(t.cancel())\n    await asyncio.sleep(0)\n    print(t.done(), t.cancel())\nasyncio.run(main())'), 'True\ntidy 1000\nTrue False');
  t('awaiting a cancelled task raises CancelledError', await out(A + 'async def s():\n    await asyncio.sleep(10)\nasync def main():\n    t = asyncio.create_task(s())\n    await asyncio.sleep(0)\n    t.cancel()\n    try:\n        await t\n    except asyncio.CancelledError:\n        print("cancelled")\nasyncio.run(main())'), 'cancelled');
  t('CancelledError isn\'t an Exception', await out(A + 'print(issubclass(asyncio.CancelledError, Exception), issubclass(asyncio.TimeoutError, Exception))'), 'False True');
  t('a task can\'t cancel itself', await out(A + 'async def main():\n    asyncio.current_task().cancel()\nasyncio.run(main())'), "ERR RuntimeError: can't cancel self on line 4");
  t('an exception that nobody waits for is reported, and the loop carries on', await out(A + 'async def bad():\n    await asyncio.sleep(0.1)\n    x = 1 / 0\nasync def main():\n    asyncio.create_task(bad())\n    await asyncio.sleep(1)\n    print("still here")\nasyncio.run(main())'), /^Task exception wasn't retrieved\nfuture: <Task> coro= <generator object 'bad' at 2001[0-9a-f]{4}>\nTraceback \(most recent call last\):\n  File "main\.py", line 5, in bad\nZeroDivisionError: divide by zero\nstill here$/);
  t('...but not when something awaited it', await out(A + 'async def bad():\n    raise ValueError("x")\nasync def main():\n    t = asyncio.create_task(bad())\n    try:\n        await t\n    except ValueError:\n        print("caught")\n    await asyncio.sleep(0.1)\nasyncio.run(main())'), 'caught');
  t('the main coroutine\'s exception comes out of asyncio.run', await out(A + 'async def main():\n    raise ValueError("boom")\ntry:\n    asyncio.run(main())\nexcept ValueError as e:\n    print("out:", e)'), 'out: boom');
  t('an exception handler of the program\'s own', await out(A + 'def h(loop, ctx):\n    print("handled", type(ctx["exception"]).__name__)\nasync def bad():\n    raise KeyError(1)\nasync def main():\n    asyncio.get_event_loop().set_exception_handler(h)\n    asyncio.create_task(bad())\n    await asyncio.sleep(0.1)\nasyncio.run(main())'), 'handled KeyError');
  t('Thonny\'s Stop still stops a task that never awaits', (await run(A + 'async def f():\n    while True:\n        time.sleep(1)\nasyncio.run(f())')).err, null);
  t('Task prints as MicroPython\'s', await out(A + 'async def f():\n    pass\nasync def main():\n    print(asyncio.create_task(f()))\nasyncio.run(main())'), '<Task>');
  // the watchdog
  const wd = await run('from machine import WDT, Pin\nimport machine\nimport time\nprint("Start", machine.reset_cause())\nwdt = WDT(timeout=2000)\nfor i in range(4):\n    time.sleep(0.5)\n    wdt.feed()\ntime.sleep(5)', { secs: 7 });
  t('fed, it waits; unfed, it resets the Pico, which starts again', K.norm(wd.out), 'Start 1\nStart 3');
  t('...at its timeout after the last feed', JSON.stringify(wd.board.bites), '[4]');
  t('...in words', E.tell(wd.board), /the watchdog was started twice, and reset the Pico at 4 s\./);
  t('...drawn, with the time it has left', /watchdog|s left/.test(E.pic(wd.board, 1)) && /0\.5 s left/.test(E.pic(wd.board, 3.5)), true);
  t('...and in the timeline', E.strip(wd.board), /watchdog[\s\S]*class="st c-red"/);
  t('...and for screen readers', E.now(wd.board, 3.5), /the watchdog is running, with 0\.5 s left/);
  t('view: watchdog and bites', JSON.stringify([E.view(wd.board).watchdog(1), E.view(wd.board).bites()]), '[1,[4]]');
  t('a timeout too long for a Pico', await out('from machine import WDT\nWDT(timeout=9000)'), 'ERR ValueError: timeout exceeds 8388 on line 2');
  t('...explained', K.friendly('mpy', 'ValueError: timeout exceeds 8388 on line 2', 'WDT(timeout=9000)').tip, /8,388 ms/);
  t('only WDT 0', await out('from machine import WDT\nWDT(1, 2000)'), "ERR ValueError: WDT(1) doesn't exist on line 2");
  t('it keeps counting through a light sleep', await out('from machine import WDT, lightsleep\nimport machine\nprint(machine.reset_cause())\nw = WDT(timeout=1000)\nlightsleep(3000)', { secs: 2 }), '1\n3');
  t('a stuck join, rescued', await out(J + 'from machine import WDT\nprint("Start")\nw = WDT(timeout=3000)\nwhile not wlan.isconnected():\n    time.sleep(0.1)', { wifi: false, secs: 7 }), 'Start\nStart\nStart');
  const wstep = { sol: 'from machine import WDT, Pin\nimport time\nw = WDT(timeout=1500)\nr = Pin(15, Pin.OUT)\nwhile True:\n    r.toggle()\n    time.sleep(0.5)\n    w.feed()' };
  t('judged: fed in time', await ok(wstep, wstep.sol.replace('r.toggle()', 'r.value(not r.value())')), 'ok');
  t('judged: never fed', await ok(wstep, wstep.sol.replace('    w.feed()', '')), 'The watchdog reset your Pico at 1.5 s: nothing fed it in time. Call `wdt.feed()` more often than its timeout.');
  t('judged: no watchdog at all', await ok(wstep, 'from machine import Pin\nimport time\nr = Pin(15, Pin.OUT)\nwhile True:\n    r.toggle()\n    time.sleep(0.5)'), 'At 0 s, the watchdog should be running, but yours is off.');
  // the heap
  t('free and in use add up to the heap', await out('import gc\nprint(gc.mem_free() + gc.mem_alloc())'), '163840');
  t('printing leaves garbage, and collect() takes it back', await out('import gc\nfor i in range(10):\n    print(i)\na = gc.mem_free()\ngc.collect()\nprint(gc.mem_free() - a > 0)'), /True$/);
  t('a list that grows uses more', await out('import gc\nr = []\ngc.collect()\na = gc.mem_free()\nfor i in range(100):\n    r.append(i / 3)\ngc.collect()\nprint(a - gc.mem_free())'), /^\d+$/);
  t('...about 16 bytes for each decimal number, and its place in the list', Number((await out('import gc\nr = []\ngc.collect()\na = gc.mem_free()\nfor i in range(100):\n    r.append(i / 3)\ngc.collect()\nprint(a - gc.mem_free())'))) > 1600, true);
  t('small whole numbers cost nothing', await out('import gc\nr = [0] * 4\ngc.collect()\na = gc.mem_free()\nfor i in range(4):\n    r[i] = i * 1000\ngc.collect()\nprint(a - gc.mem_free())'), '0');
  t('isenabled, threshold, collect', await out('import gc\nprint(gc.isenabled(), gc.threshold(), gc.collect())\ngc.disable()\ngc.threshold(4096)\nprint(gc.isenabled(), gc.threshold())'), 'True -1 None\nFalse 4096');
  t('the heap drawn', /KB free/.test(E.pic((await run('import gc\nprint(gc.mem_free())')).board, 0.5)), true);
  // errors, caught and written down
  t('sys.platform', await out('import sys\nprint(sys.platform, sys.byteorder)'), 'rp2 little');
  t('importing sys puts no board on the screen', (await run('import sys\nprint(1)')).board, undefined);
  t('print_exception: the lines, outermost first, and the error', await out('import sys\n' + I2C + 'try:\n    read_temp()\nexcept OSError as e:\n    sys.print_exception(e)', { loose: [[0, 1]] }), 'Traceback (most recent call last):\n  File "main.py", line 8, in <module>\n  File "main.py", line 5, in read_temp\nOSError: [Errno 5] EIO');
  t('...to a file', await out('import sys\ntry:\n    {}["x"]\nexcept KeyError as e:\n    with open("e.log", "w") as f:\n        sys.print_exception(e, f)\nprint(open("e.log").read())'), 'Traceback (most recent call last):\n  File "main.py", line 3, in <module>\nKeyError: x');
  t('sys.exit ends the program quietly', await out('import sys\nprint("a")\nsys.exit()\nprint("b")'), 'a');
  t('a loose wire: EIO while it lasts, and back after', await out(I2C + 'import time\nfor s in range(5):\n    try:\n        print(round(read_temp(), 1), i2c.scan())\n    except OSError as e:\n        print(e, i2c.scan())\n    time.sleep(1)', { loose: [[2, 4]] }), '21.0 [24, 60]\n21.8 [24, 60]\n[Errno 5] EIO [60]\n[Errno 5] EIO [60]\n24.2 [24, 60]');
  // the router goes off for a while
  t('the link drops, the status goes back to 1, and it joins again by itself', await out(J + 'for s in range(10):\n    print(s, wlan.status(), wlan.isconnected())\n    time.sleep(1)', { wifi: [[4, 6.5]] }), '0 1 False\n1 1 False\n2 3 True\n3 3 True\n4 1 False\n5 1 False\n6 1 False\n7 1 False\n8 2 False\n9 3 True');
  const out1 = await run(J + 'time.sleep(10)', { wifi: [[4, 6.5]] });
  t('...in the log', JSON.stringify(out1.board.log), '[[0,"WIFI",2,0],[2,"WIFI",3,0],[4,"WIFI",2,0],[8.5,"WIFI",3,0]]');
  t('...in words', E.tell(out1.board), /connected at 2 s, then still joining at 4 s, then connected at 8\.5 s/);
  t('requests fail while it\'s off', await out(J + 'import requests\ntime.sleep(4.5)\ntry:\n    requests.get("http://weather.example/now.txt")\nexcept OSError as e:\n    print(e)', { wifi: [[4, 6.5]] }), '-2');
  t('so does connecting to the broker', await out(J + 'from umqtt.simple import MQTTClient\ntime.sleep(4.5)\nMQTTClient("p", "192.168.1.10").connect()', { wifi: [[4, 6.5]] }), 'ERR OSError: [Errno 113] EHOSTUNREACH on line 9');
  t('a message published on a connection made before it went is lost', (await run(J + 'from umqtt.simple import MQTTClient\ntime.sleep(3)\nc = MQTTClient("p", "192.168.1.10")\nc.connect()\nc.publish("a", "1")\ntime.sleep(2)\nc.publish("a", "2")', { wifi: [[4, 6.5]] })).board.mqtt.msgs.length, 1);
  // what can't run here
  t('rp2 imports, with PIO\'s numbers', await out('import rp2\nprint(rp2.PIO.OUT_LOW, rp2.PIO.SHIFT_RIGHT)'), '2 1');
  t('a PIO program can\'t run on the practice board, and says so', await out('import rp2\n@rp2.asm_pio(set_init=rp2.PIO.OUT_LOW)\ndef blink():\n    set(pins, 1)'), /^ERR NotImplementedError: the practice board has no PIO/);
  t('...explained', K.friendly('mpy', 'NotImplementedError: the practice board has no PIO: read this program here, and run it on a real Pico on line 2', '').tip, /real Pico/);
  t('nor can a second core', await out('import _thread\n_thread.start_new_thread(print, ())'), /^ERR NotImplementedError: the practice board has one core/);
  // the editor's words
  t('async and await are coloured as keywords', !!(K.LANG.mpy.KW.async && K.LANG.mpy.KW.await && K.LANG.mpy.BI.WDT), true);
  console.log(n + ' tests, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})();
