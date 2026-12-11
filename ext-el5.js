/* Electronics, Level 5 (units el17 to el20): gadgets that don't fall over.
   Several jobs at once with `asyncio` (coroutines, tasks, shared values, events, time limits, gather and cancel); errors caught and
   written to a log with `sys.print_exception`; the watchdog (`machine.WDT`), memory and `gc`; PIO and the second core in outline,
   with one small PIO program read and reasoned about; from breadboard to stripboard, soldering safely, a first PCB in outline and a
   box; staying online when the Wi-Fi and the time server come and go; and a last build, a weather station that logs, shows, reports
   and recovers. The same practice board as Levels 1 to 4 (course-el.js, ext-el2.js to ext-el4.js, src/core/12-micropython.js), a Pico
   W on a home network.
   A step's `setup` can also give: `loose` ([[from, to]] seconds when the temperature sensor's wires are loose, so that it doesn't
   answer), and `wifi` as [[from, to]] (when the router is off, and the Pico W joins again once it's back).
   Judging is against the model answer, as before; a reset by the watchdog that the model answer doesn't have (or the other way round)
   is named first. The PIO and `_thread` examples can't run on the practice board, so they're shown for reading only. */
var EL5_TEMP = `i2c = I2C(0, sda=Pin(4), scl=Pin(5))

def read_temp():
    data = i2c.readfrom_mem(0x18, 0x05, 2)
    temp = (data[0] & 0x0F) * 16
    temp += data[1] / 16
    return temp
`;
var EL5_BLINK = `async def blink(led, every):
    while True:
        led.toggle()
        await asyncio.sleep(every)
`;
var EL5_DC0 = `import asyncio
from machine import Pin, ADC, I2C
from ssd1306 import SSD1306_I2C

led = Pin("LED", Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
light = ADC(26)
` + EL5_TEMP + `
oled = SSD1306_I2C(128, 64, i2c)
latest = {"temp": 0, "light": 0, "page": 0}
`;
var EL5_DC_HB = `
async def heartbeat():
    while True:
        led.on()
        await asyncio.sleep(0.1)
        led.off()
        await asyncio.sleep(0.9)

async def sense():
    while True:
        temp = round(read_temp(), 1)
        lt = light.read_u16() * 100 // 65535
        latest["temp"] = temp
        latest["light"] = lt
        print(temp, "C", lt, "%")
        await asyncio.sleep(1)
`;
var EL5_DC_MAIN = function (tasks) {
  return `
async def main():
` + tasks.map(function (t) { return '    asyncio.create_task(' + t + '())\n'; }).join('') + `    while True:
        await asyncio.sleep(1)

asyncio.run(main())
`;
};
var EL5_DC_SHOW2 = `
async def show():
    while True:
        oled.fill(0)
        t = str(latest["temp"]) + " C"
        oled.text(t, 0, 0)
        lt = str(latest["light"]) + " %"
        oled.text(lt, 0, 16)
        oled.show()
        await asyncio.sleep(0.5)
`;
var EL5_DC_SHOW3 = `
async def show():
    while True:
        oled.fill(0)
        if latest["page"] == 0:
            t = str(latest["temp"]) + " C"
            oled.text("Temperature", 0, 0)
            oled.text(t, 0, 16)
        else:
            lt = str(latest["light"]) + " %"
            oled.text("Light", 0, 0)
            oled.text(lt, 0, 16)
        oled.show()
        await asyncio.sleep(0.5)

async def buttons():
    last = 1
    while True:
        now = button.value()
        if now == 0 and last == 1:
            flip = 1 - latest["page"]
            latest["page"] = flip
        last = now
        await asyncio.sleep_ms(20)
`;
var EL5_DC1 = EL5_DC0 + EL5_DC_HB + EL5_DC_MAIN(['heartbeat', 'sense']);
var EL5_DC2 = EL5_DC0 + EL5_DC_HB + EL5_DC_SHOW2 + EL5_DC_MAIN(['heartbeat', 'sense', 'show']);
var EL5_DC3 = EL5_DC0 + EL5_DC_HB + EL5_DC_SHOW3 + EL5_DC_MAIN(['heartbeat', 'sense', 'show', 'buttons']);
var EL5_LOOSE = { loose: [[3, 5]] };
var EL5_RT = `from machine import Pin, I2C
import time

` + EL5_TEMP;
var EL5_LG0 = `from machine import Pin, I2C
import time
import os

` + EL5_TEMP;
var EL5_LG_LOOP = function (onError, extra) {
  return `
if "temps.csv" not in os.listdir():
    with open("temps.csv", "w") as f:
        f.write("seconds,temp\\n")
for s in range(8):
    try:
        temp = round(read_temp(), 1)
        with open("temps.csv", "a") as f:
            f.write(f"{s},{temp}\\n")
    except OSError as e:
` + onError + `    time.sleep(1)
` + (extra || '');
};
var EL5_LG_ERR = `        print("Sensor missing")
        with open("errors.log", "a") as f:
            f.write(f"{s}: {e}\\n")
`;
var EL5_LG1 = EL5_LG0 + EL5_LG_LOOP(`        print("Sensor missing")
`);
var EL5_LG2 = EL5_LG0 + EL5_LG_LOOP(EL5_LG_ERR);
var EL5_LG3 = `from machine import Pin, I2C, WDT, reset_cause
import time
import os

` + EL5_TEMP + `
with open("errors.log", "a") as f:
    f.write(f"start {reset_cause()}\\n")
wdt = WDT(timeout=3000)` + EL5_LG_LOOP(EL5_LG_ERR).replace('    time.sleep(1)\n', '    time.sleep(1)\n    wdt.feed()\n');
var EL5_LOGGER = { loose: [[3, 5]], secs: 10 };
var EL5_ST = { loose: [[0, 20]] };
var EL5_ST0 = `from machine import Pin, PWM, ADC, I2C
import time

leds = [Pin(13, Pin.OUT), Pin(14, Pin.OUT),
        Pin(15, Pin.OUT)]
buzzer = PWM(Pin(18))
i2c = I2C(0, sda=Pin(4), scl=Pin(5))
results = []
`;
var EL5_ST1 = EL5_ST0 + `
for led in leds:
    led.on()
    time.sleep(0.3)
    led.off()
buzzer.freq(2000)
buzzer.duty_u16(32768)
time.sleep(0.1)
buzzer.duty_u16(0)
`;
var EL5_ST2 = EL5_ST1 + `
def check(name, ok):
    word = "ok" if ok else "FAIL"
    results.append(name + " " + word)
    print(name, word)

reading = ADC(26).read_u16()
check("light", 1000 < reading < 64000)
found = i2c.scan()
check("sensor", 0x18 in found)
check("display", 0x3C in found)
`;
var EL5_ST3 = EL5_ST2 + `
with open("selftest.txt", "w") as f:
    for line in results:
        f.write(line + "\\n")
good = True
for line in results:
    if line.endswith("FAIL"):
        good = False
if good:
    leds[0].on()
else:
    leds[2].on()
`;
var EL5_NET0 = `import network
import time
from machine import ADC
from umqtt.simple import MQTTClient
from secrets import SSID, PASSWORD

BROKER = "192.168.1.10"
TOPIC = "home/garden/light"
light = ADC(26)
wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
`;
var EL5_NET_SEND = EL5_NET0 + `for s in range(8):
    reading = light.read_u16()
    if wlan.isconnected():
        try:
            c = MQTTClient("garden", BROKER)
            c.connect()
            c.publish(TOPIC, str(reading))
            c.disconnect()
            print("Sent", reading)
        except OSError:
            print("Send failed")
    else:
        print("Offline")
    time.sleep(1)`;
var EL5_NET_WAIT = EL5_NET0 + `waiting = []
for s in range(8):
    waiting.append(str(light.read_u16()))
    if wlan.isconnected():
        try:
            c = MQTTClient("garden", BROKER)
            c.connect()
            while waiting:
                c.publish(TOPIC, waiting[0])
                waiting.pop(0)
            c.disconnect()
        except OSError:
            pass
    print(len(waiting), "waiting")
    time.sleep(1)`;
var EL5_WS = { secs: 10 };
var EL5_WS2SET = { wifi: [[4, 6.5]] };
var EL5_WS3SET = { wifi: [[4, 6.5]], loose: [[5.5, 6.5]] };
var EL5_WS0 = `import asyncio
import time
import os
import network
from machine import Pin, ADC, I2C, WDT
from ssd1306 import SSD1306_I2C
from umqtt.simple import MQTTClient
from secrets import SSID, PASSWORD

BROKER = "192.168.1.10"
light = ADC(26)
` + EL5_TEMP + `
oled = SSD1306_I2C(128, 64, i2c)
wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
latest = {"temp": 0, "light": 0, "at": 0}
`;
var EL5_WS_HEAD = `
async def sense():
    if "weather.csv" not in os.listdir():
        with open("weather.csv", "w") as f:
            f.write("seconds,temp,light\\n")
    while True:
        s = time.ticks_ms() // 1000
`;
var EL5_WS_ROW = `        lt = light.read_u16() * 100 // 65535
        latest["light"] = lt
        t = latest["temp"]
        with open("weather.csv", "a") as f:
            f.write(f"{s},{t},{lt}\\n")
`;
var EL5_WS_SENSE1 = EL5_WS_HEAD + `        latest["temp"] = round(read_temp(), 1)
` + EL5_WS_ROW + `        await asyncio.sleep(2)
`;
var EL5_WS_SENSE3 = EL5_WS_HEAD + `        try:
            temp = round(read_temp(), 1)
            latest["temp"] = temp
        except OSError as e:
            with open("errors.log", "a") as f:
                f.write(f"{s}: {e}\\n")
` + EL5_WS_ROW + `        latest["at"] = time.ticks_ms()
        await asyncio.sleep(2)
`;
var EL5_WS_SHOW = function (online) {
  return `
async def show():
    while True:
        oled.fill(0)
        t = str(latest["temp"]) + " C"
        oled.text(t, 0, 0)
        lt = str(latest["light"]) + " %"
        oled.text(lt, 0, 16)
` + (online ? `        if wlan.isconnected():
            oled.text("online", 0, 32)
        else:
            oled.text("offline", 0, 32)
` : '') + `        oled.show()
        await asyncio.sleep(1)
`;
};
var EL5_WS_REPORT = `
async def report():
    while True:
        await asyncio.sleep(3)
        if not wlan.isconnected():
            print("Offline")
            continue
        try:
            c = MQTTClient("station", BROKER)
            c.connect()
            msg = str(latest["temp"])
            c.publish("home/garden/temp", msg)
            c.disconnect()
            print("Sent", msg)
        except OSError as e:
            print("Send failed:", e)
`;
var EL5_WS_GUARD = `
async def guard(wdt):
    while True:
        t = time.ticks_ms()
        age = time.ticks_diff(t, latest["at"])
        if age < 5000:
            wdt.feed()
        await asyncio.sleep(1)
`;
var EL5_WS1 = EL5_WS0 + EL5_WS_SENSE1 + EL5_WS_SHOW(false) + EL5_DC_MAIN(['sense', 'show']);
var EL5_WS2 = EL5_WS0 + EL5_WS_SENSE1 + EL5_WS_SHOW(true) + EL5_WS_REPORT + EL5_DC_MAIN(['sense', 'show', 'report']);
var EL5_WS3 = EL5_WS0 + EL5_WS_SENSE3 + EL5_WS_SHOW(true) + EL5_WS_REPORT + EL5_WS_GUARD + `
async def main():
    wdt = WDT(timeout=5000)
    asyncio.create_task(sense())
    asyncio.create_task(show())
    asyncio.create_task(report())
    asyncio.create_task(guard(wdt))
    while True:
        await asyncio.sleep(1)

asyncio.run(main())
`;
COURSE_EL.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'el17', title: 'Several jobs at once',
    lessons: [
      {
        id: 'el17l1', title: 'Tasks that take turns', blurb: '`async def`, `await`, and an event loop',
        steps: [
          { t: 'learn', h: 'One loop, many jobs', fig: 'el-tasks',
            md: 'Level 2’s fan that thinks did several jobs at once with `ticks_ms()`: a clock for every job, checked again and again in one loop. It works, but every job you add makes that loop harder to read.\n\n`asyncio` lets each job be a small loop of its own, written as if it had the Pico to itself. The jobs take turns: each one runs until it has to wait, then lets another run. MicroPython on a Pico has `asyncio` built in. Older programs call it `uasyncio`, and that name still works.' },
          { t: 'learn', h: 'A coroutine',
            md: '`async def` makes a coroutine: a function that can stop part-way and carry on later. `await asyncio.sleep(0.5)` is where this one stops. It waits half a second, and while it waits, other jobs can run.\n\n`asyncio.run()` starts the event loop, the part of `asyncio` that runs the jobs, with this one as the first.',
            code: `import asyncio
from machine import Pin

` + EL5_BLINK + `
red = Pin(15, Pin.OUT)
asyncio.run(blink(red, 0.5))` },
          { t: 'choice', q: 'What does `await asyncio.sleep(1)` do that `time.sleep(1)` doesn’t?',
            opts: ['Lets the other jobs run while this one waits', 'Waits more exactly, to the nearest microsecond', 'Puts the whole Pico into a light sleep for a second', 'Waits only when no other job happens to be running'], a: 0,
            why: '`time.sleep()` holds up the whole Pico. `await asyncio.sleep()` hands the Pico back to the event loop, which runs whatever else is ready until the second is up.' },
          { t: 'learn', h: 'Two jobs at once',
            md: '`asyncio.create_task()` adds a job to the loop, as a task, and carries on straight away. Here two LEDs blink at their own speeds, from one function used twice.\n\n`main()` has to keep going: when the coroutine given to `asyncio.run()` ends, the loop stops, and every task with it.',
            code: `import asyncio
from machine import Pin

` + EL5_BLINK + `
async def main():
    red = Pin(15, Pin.OUT)
    green = Pin(13, Pin.OUT)
    asyncio.create_task(blink(red, 0.5))
    asyncio.create_task(blink(green, 0.2))
    while True:
        await asyncio.sleep(1)

asyncio.run(main())` },
          { t: 'blank', q: 'Start a task that blinks the green LED, and carry on', code: `asyncio.___(blink(green, 0.2))`, gaps: ['create_task'],
            opts: ['create_task', 'run', 'sleep', 'gather'],
            why: '`create_task()` hands a coroutine to the event loop and returns at once. `run()` starts the loop itself, once, at the bottom of the program.' },
          { t: 'learn', h: 'Forgot the brackets', oops: true,
            md: '`create_task()` wants a coroutine, which is what calling an `async def` function gives: `tick()`, with its brackets. Given the function itself, it stops with `TypeError: coroutine expected`.',
            code: `import asyncio

async def tick():
    print("tick")

asyncio.create_task(tick)` },
          { t: 'learn', h: 'A job that won’t share',
            md: 'Inside a task, `time.sleep()` still holds up the whole Pico: no other task runs until it ends. Watch the green LED stop for two seconds while the slow job sleeps the old way.\n\nIn a task, always wait with `await`.',
            code: `import asyncio
import time
from machine import Pin

` + EL5_BLINK + `
async def slow():
    await asyncio.sleep(2)
    print("slow job starts")
    time.sleep(2)
    print("slow job ends")

async def main():
    green = Pin(13, Pin.OUT)
    asyncio.create_task(blink(green, 0.2))
    asyncio.create_task(slow())
    await asyncio.sleep(6)

asyncio.run(main())` },
          { t: 'spot', q: 'The red LED should keep blinking while this task works, but it freezes. Which line holds up every other task?',
            code: `async def logger():\n    while True:\n        reading = light.read_u16()\n        print(reading)\n        time.sleep(5)`, a: 5,
            why: '`time.sleep(5)` stops the whole Pico for five seconds. `await asyncio.sleep(5)` would let the blinking go on meanwhile.' },
          { t: 'learn', h: 'Milliseconds, and the await',
            md: '`asyncio.sleep_ms()` is MicroPython’s own, for a wait in whole milliseconds.\n\nThe `await` matters. Without it, `asyncio.sleep(1)` makes something to wait on, and nothing waits on it: the line does nothing at all. Here only the first sleep counts.',
            code: `import asyncio
from time import ticks_ms, ticks_diff

async def main():
    start = ticks_ms()
    await asyncio.sleep_ms(250)
    print(ticks_diff(ticks_ms(), start))
    asyncio.sleep(1)
    print(ticks_diff(ticks_ms(), start))

asyncio.run(main())` },
          { t: 'code', q: 'Blink the red LED every 0.5 s and the amber LED every 0.3 s, for ever, each in a task of its own.',
            starter: `import asyncio\nfrom machine import Pin\n\n`,
            must: [[/create_task\s*\(/, 'Start each blinking with `asyncio.create_task()`, so that they run side by side.']],
            mustNot: [[/time\.sleep/, 'Wait with `await asyncio.sleep()` inside a task, so that the other task can run.']],
            hint: 'Write `async def blink(led, every):` with `led.toggle()` and `await asyncio.sleep(every)` in a `while True:` loop. In `async def main():`, make both pins, `asyncio.create_task(blink(red, 0.5))` and the same for amber, then loop on `await asyncio.sleep(1)`. Finish with `asyncio.run(main())`.',
            sol: `import asyncio
from machine import Pin

` + EL5_BLINK + `
async def main():
    red = Pin(15, Pin.OUT)
    amber = Pin(14, Pin.OUT)
    asyncio.create_task(blink(red, 0.5))
    asyncio.create_task(blink(amber, 0.3))
    while True:
        await asyncio.sleep(1)

asyncio.run(main())` },
          { t: 'code', q: 'While the Pico’s own LED blinks every 0.25 s, print the knob’s reading once a second, from a second task.',
            starter: `import asyncio\nfrom machine import Pin, ADC\n\n`, near: 100,
            must: [[/create_task\s*\(/, 'Start the jobs with `asyncio.create_task()`, so that they run side by side.']],
            mustNot: [[/time\.sleep/, 'Wait with `await asyncio.sleep()` inside a task, so that the other task can run.']],
            hint: 'One coroutine blinks `Pin("LED", Pin.OUT)` with `toggle()` and `await asyncio.sleep(0.25)`. Another, `report(knob)`, prints `knob.read_u16()` and waits a second, in a `while True:` loop. `main()` starts both with `create_task()`, then keeps waiting.',
            sol: `import asyncio
from machine import Pin, ADC

` + EL5_BLINK + `
async def report(knob):
    while True:
        print(knob.read_u16())
        await asyncio.sleep(1)

async def main():
    led = Pin("LED", Pin.OUT)
    knob = ADC(27)
    asyncio.create_task(blink(led, 0.25))
    asyncio.create_task(report(knob))
    while True:
        await asyncio.sleep(1)

asyncio.run(main())` }
        ]
      },
      {
        id: 'el17l2', title: 'Tasks that work together', blurb: 'Shared values, events, and waiting with a time limit',
        steps: [
          { t: 'learn', h: 'Sharing a value',
            md: 'Tasks share the program’s variables. One task can read the light sensor and keep the latest reading; another can use it whenever it likes.\n\nA dictionary is a tidy place for it. A task can change what’s in it without `global`, because the name `latest` itself never changes.',
            code: `import asyncio
from machine import ADC

light = ADC(26)
latest = {"light": 0}

async def sense():
    while True:
        latest["light"] = light.read_u16()
        await asyncio.sleep(0.5)

async def report():
    while True:
        await asyncio.sleep(2)
        print("Light:", latest["light"])

async def main():
    asyncio.create_task(sense())
    asyncio.create_task(report())
    await asyncio.sleep(7)

asyncio.run(main())` },
          { t: 'choice', q: 'Two tasks use `latest`. Why can’t one of them catch the other halfway through changing it?',
            opts: ['A task only gives way at an `await`, never mid-line', 'MicroPython locks a dictionary while it’s changed', 'Each task gets its own copy of every variable', 'The two tasks run on the Pico’s two cores in turn'], a: 0,
            why: 'Tasks take turns, and a turn only ends at an `await`. So everything between two `await`s happens with no other task running. Threads on two cores are another matter, as unit 19 shows.' },
          { t: 'learn', h: 'Waiting for something to happen',
            md: 'An `asyncio.Event` is a flag that tasks can wait on. `wait()`, awaited, waits until something calls `set()`. `clear()` lowers the flag again.\n\nHere one task watches the button every 20 ms, and the other waits for the press without checking anything itself. On the practice board, the button is pressed at 2 seconds.',
            code: `import asyncio
import time
from machine import Pin

button = Pin(16, Pin.IN, Pin.PULL_UP)
pressed = asyncio.Event()

async def watch():
    while True:
        if button.value() == 0:
            pressed.set()
        await asyncio.sleep_ms(20)

async def alarm():
    await pressed.wait()
    print("Pressed at", time.ticks_ms(), "ms")

async def main():
    asyncio.create_task(watch())
    await alarm()

asyncio.run(main())` },
          { t: 'blank', q: 'Wait until another task sets the event', code: `async def alarm():\n    await pressed.___()\n    print("Pressed")`, gaps: ['wait'],
            opts: ['wait', 'set', 'clear', 'is_set'],
            why: '`await pressed.wait()` gives way until the event is set. `set()` is what the other task calls, and `clear()` lowers it again.' },
          { t: 'learn', h: 'A time limit',
            setup: { press: [[2.5, 3]] },
            md: 'Waiting for ever is risky in a gadget. `asyncio.wait_for()` waits for a coroutine with a time limit, in seconds. If the time runs out first, it cancels what it was waiting for, and raises `asyncio.TimeoutError`.\n\nThis gives the button two seconds, three times. It’s pressed at 2.5 seconds.',
            code: `import asyncio
from machine import Pin

button = Pin(16, Pin.IN, Pin.PULL_UP)

async def press():
    while button.value() == 1:
        await asyncio.sleep_ms(20)

async def main():
    for turn in range(3):
        try:
            await asyncio.wait_for(press(), 2)
            print("Pressed")
            return
        except asyncio.TimeoutError:
            print("Nothing yet")

asyncio.run(main())` },
          { t: 'learn', h: 'Several at once, and their answers',
            md: 'A coroutine can `return` an answer, which `await` hands back. `asyncio.gather()` runs several at once and gives back all their answers, in a list, in the order they were given. It takes as long as the slowest of them, not the total.',
            code: `import asyncio
from time import ticks_ms, ticks_diff

async def measure(name, secs):
    await asyncio.sleep(secs)
    return name + " done"

async def main():
    start = ticks_ms()
    results = await asyncio.gather(
        measure("light", 1),
        measure("temp", 3))
    print(results)
    print(ticks_diff(ticks_ms(), start), "ms")

asyncio.run(main())` },
          { t: 'type', q: 'Two coroutines are gathered: one takes 1 second, the other 3. How many seconds until `gather()` gives both answers?', answers: ['3', '3 seconds', 'three'],
            why: 'They wait side by side, so the slow one sets the pace: 3 seconds, not 4.' },
          { t: 'learn', h: 'Stopping a task',
            md: '`create_task()` gives back the task, and its `cancel()` stops it. An `asyncio.CancelledError` arrives at the `await` the task is waiting at, so `finally:` gets the chance to tidy up: here, to switch the siren’s light off.',
            code: `import asyncio
from machine import Pin

red = Pin(15, Pin.OUT)

async def siren():
    try:
        while True:
            red.toggle()
            await asyncio.sleep(0.2)
    finally:
        red.off()
        print("Siren off")

async def main():
    task = asyncio.create_task(siren())
    await asyncio.sleep(2)
    task.cancel()
    await asyncio.sleep(1)

asyncio.run(main())` },
          { t: 'order', q: 'Put the lines in order: a task that toggles the red LED each time the `pressed` event is set.',
            lines: ['async def lamp():', '    while True:', '        await pressed.wait()', '        pressed.clear()', '        red.toggle()'],
            why: 'Wait for the event, then clear it, so that the next `wait()` waits for a new press, then do the job. Without `clear()`, `wait()` would return at once, every time round.' },
          { t: 'code', q: 'Each press of the button should toggle the red LED. Finish the two tasks: `watch()` checks the button every 20 ms and sets `pressed` when a new press starts; `lamp()` waits for it, clears it and toggles the LED.',
            setup: { press: [[1, 1.5], [3, 3.4], [5, 6]] },
            starter: `import asyncio
from machine import Pin

red = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
pressed = asyncio.Event()

`,
            must: [[/\.set\s*\(/, 'Set the event with `pressed.set()` when a press starts.'], [/\.wait\s*\(/, 'Wait for the event with `await pressed.wait()`.']],
            hint: 'In `watch()`, keep `last = 1`; each time round read `now = button.value()`, and `if now == 0 and last == 1: pressed.set()`, then `last = now` and `await asyncio.sleep_ms(20)`. `lamp()` is the order question’s task. `main()` starts `watch()` as a task and awaits `lamp()`.',
            sol: `import asyncio
from machine import Pin

red = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
pressed = asyncio.Event()

async def watch():
    last = 1
    while True:
        now = button.value()
        if now == 0 and last == 1:
            pressed.set()
        last = now
        await asyncio.sleep_ms(20)

async def lamp():
    while True:
        await pressed.wait()
        pressed.clear()
        red.toggle()

async def main():
    asyncio.create_task(watch())
    await lamp()

asyncio.run(main())` },
          { t: 'code', q: 'A game of three rounds. Each round gives the player 2 seconds to press the button, and prints `Pressed` or `Too slow`. Then wait half a second before the next round.',
            setup: { press: [[1, 1.4], [5.5, 6]] },
            starter: `import asyncio
from machine import Pin

button = Pin(16, Pin.IN, Pin.PULL_UP)

async def press():
    while button.value() == 1:
        await asyncio.sleep_ms(20)

`,
            must: [[/wait_for\s*\(/, 'Give each round its time limit with `asyncio.wait_for()`.']],
            mustNot: [[/print\s*\(\s*["']Too slow["']\s*\)\s*\n\s*print/, 'Print one message for each round.']],
            hint: 'In `async def main():`, `for turn in range(3):` with `try:`, `await asyncio.wait_for(press(), 2)` and `print("Pressed")`, then `except asyncio.TimeoutError:` and `print("Too slow")`. After the `try`, `await asyncio.sleep(0.5)`. End with `asyncio.run(main())`.',
            sol: `import asyncio
from machine import Pin

button = Pin(16, Pin.IN, Pin.PULL_UP)

async def press():
    while button.value() == 1:
        await asyncio.sleep_ms(20)

async def main():
    for turn in range(3):
        try:
            await asyncio.wait_for(press(), 2)
            print("Pressed")
        except asyncio.TimeoutError:
            print("Too slow")
        await asyncio.sleep(0.5)

asyncio.run(main())` }
        ]
      },
      {
        id: 'el17l3', title: 'Build: a desk companion', blurb: 'Three stages: a heartbeat, a screen, and a button', build: true,
        steps: [
          { t: 'learn', h: 'Three jobs, one Pico',
            md: 'A small box for the desk: a heartbeat on the Pico’s own LED to show it’s alive, a screen with the temperature and the light, and a button that changes what the screen shows. Each job is a task of its own, sharing what it knows through `latest`.\n\nThe starter has everything set up, and `read_temp()` from Level 2. This build has three stages, and your code carries over.',
            code: EL5_DC0 + `
print(round(read_temp(), 1), latest)` },
          { t: 'code', q: 'Stage 1. Write two tasks. `heartbeat()` lights the Pico’s LED for 0.1 s in every second. `sense()`, once a second, puts the temperature (rounded to 1 decimal place) and the light (as a whole-number percentage) into `latest`, and prints them, as in `21.0 C 79 %`. Start both from `main()`.',
            starter: EL5_DC0, near: 1,
            nudge: 'Two `async def` loops, each with its own `await asyncio.sleep()`, and a `main()` that starts them and keeps waiting.',
            hint: '`heartbeat()`: `led.on()`, `await asyncio.sleep(0.1)`, `led.off()`, `await asyncio.sleep(0.9)`. `sense()`: `latest["temp"] = round(read_temp(), 1)`, `latest["light"] = light.read_u16() * 100 // 65535`, the print, and `await asyncio.sleep(1)`. Then `main()` with two `create_task()`s and `asyncio.run(main())`.',
            sol: EL5_DC1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a third task, `show()`, started after the other two. Twice a second it redraws the display: the temperature followed by ` C` at the top left, and the light followed by ` %` at y 16.',
            starter: EL5_DC1, near: 1,
            nudge: 'The display is drawn from `latest`, so `show()` never reads a sensor itself. Clear, draw, `show()`, then wait.',
            hint: '`async def show():` with `while True:`, `oled.fill(0)`, `t = str(latest["temp"]) + " C"` and `oled.text(t, 0, 0)`, the same for the light at y 16, `oled.show()` and `await asyncio.sleep(0.5)`. Add `asyncio.create_task(show())` to `main()`, after the other two.',
            sol: EL5_DC2 },
          { t: 'code', carry: true, q: 'Stage 3. Add a task, `buttons()`, that checks the button every 20 ms and flips `latest["page"]` between 0 and 1 at each new press. Then make `show()` draw one page: `Temperature` and its reading on page 0, `Light` and its reading on page 1, each title at the top left and its reading at y 16.',
            starter: EL5_DC2, near: 1,
            nudge: 'The button only changes `latest["page"]`. `show()` reads the page each time it draws, and picks what to draw.',
            hint: 'In `buttons()`: `last = 1`, then each time round `now = button.value()`, `if now == 0 and last == 1:` flip with `latest["page"] = 1 - latest["page"]`, then `last = now` and `await asyncio.sleep_ms(20)`. In `show()`, `if latest["page"] == 0:` draw the temperature lines, `else:` the light lines. Start `buttons()` from `main()` too.',
            sol: EL5_DC3,
            why: 'Four jobs, each a few lines long, and none of them waiting on another: that’s what `asyncio` is for. Next: gadgets that keep going when something goes wrong.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'el18', title: 'Gadgets that don’t fall over',
    lessons: [
      {
        id: 'el18l1', title: 'When something goes wrong', blurb: 'Errors caught, and written down',
        steps: [
          { t: 'learn', h: 'A loose wire', oops: true,
            md: 'A gadget left running for months will meet a loose wire, a router that’s off, or a server that doesn’t answer. An error that nothing catches stops the program, and the gadget stays stopped until someone resets it.\n\nOn the practice board, the temperature sensor’s wires come loose from 3 to 5 seconds. Nothing answers at its address, so the read stops with `OSError: [Errno 5] EIO`.',
            setup: EL5_LOOSE,
            code: EL5_RT + `
while True:
    print(round(read_temp(), 1))
    time.sleep(1)` },
          { t: 'learn', h: 'Catch it, and carry on',
            md: '`try` and `except OSError` catch the error where it happens, so that the loop goes round again. When the wires are back, so are the readings.',
            setup: EL5_LOOSE,
            code: EL5_RT + `
for s in range(7):
    try:
        print(round(read_temp(), 1))
    except OSError:
        print("Sensor missing")
    time.sleep(1)` },
          { t: 'choice', q: 'Why is `except OSError:` better than a bare `except:` around a sensor reading?',
            opts: ['A bare one also catches the Stop from Thonny, and mistakes', 'A bare `except:` is slower on a Pico than a named one', 'Only `OSError` can be caught on a microcontroller', 'A bare `except:` catches the first error and no more'], a: 0,
            why: 'A bare `except:` catches everything: the `KeyboardInterrupt` that Thonny’s Stop sends, and a typo’s `NameError` too, which then hides. Name what you expect, or at most `except Exception:`.' },
          { t: 'learn', h: 'What went wrong',
            md: '`except OSError as e:` keeps the error in `e`. Printed, it says what went wrong, and `e.errno` gives its number on its own: 5 is EIO, a problem talking to a device.',
            setup: { loose: [[0, 5]] },
            code: EL5_RT + `
try:
    read_temp()
except OSError as e:
    print("Error number", e.errno)
    print(e)` },
          { t: 'learn', h: 'The whole story',
            md: '`sys.print_exception(e)` is MicroPython’s own: it prints the error the way an uncaught one is printed, with the lines it passed through, outermost first. Here the error came from line 8, inside `read_temp()`, called from line 14.',
            setup: { loose: [[0, 5]] },
            code: `import sys
` + EL5_RT + `
try:
    read_temp()
except OSError as e:
    sys.print_exception(e)` },
          { t: 'learn', h: 'An error log',
            md: 'A gadget on its own has nobody watching its screen, so errors go in a file on its drive. `sys.print_exception()` takes a file as well, after the error.\n\nA log that grows for ever fills the drive in the end. `os.stat()` gives a file’s size, seventh in its tuple, so a program can start the log afresh once it passes a limit.',
            setup: EL5_LOOSE,
            code: `import sys
import os
` + EL5_RT + `
for s in range(6):
    try:
        print(round(read_temp(), 1))
    except OSError as e:
        with open("errors.log", "a") as f:
            f.write(f"At {s} s:\\n")
            sys.print_exception(e, f)
    time.sleep(1)
print(os.stat("errors.log")[6], "bytes")` },
          { t: 'spot', q: 'This should print each temperature, or `Sensor missing`. When the sensor fails, nothing at all is printed. Which line is wrong?',
            code: `while True:\n    try:\n        print(round(read_temp(), 1))\n    except OSError:\n        pass\n    time.sleep(1)`, a: 5,
            why: '`pass` swallows the error and says nothing, so a broken sensor looks like a quiet one. `print("Sensor missing")`, or a line in a log, tells someone.' },
          { t: 'blank', q: 'Write the error’s whole story into the open file `f`', code: `with open("errors.log", "a") as f:\n    sys.print_exception(e, ___)`, gaps: ['f'],
            opts: ['f', '"errors.log"', 'e', 'sys'],
            why: 'The second value is an open file to write to. Without it, the story is printed to the screen.' },
          { t: 'code', q: 'Read the temperature every second, 8 times, and print it to 1 decimal place. When a reading fails, print its error number instead, as in `Error 5`, and carry on. At the end, print how many failed, as in `Missed 2`.',
            setup: EL5_LOOSE, starter: EL5_RT + `\n`,
            must: [[/except\s+(OSError|Exception)\b/, 'Catch the failed reading with `except OSError as e:`.']],
            mustNot: [[/print\s*\(\s*f?["']Error 5/, 'Print the number from the error itself, with `e.errno`.']],
            hint: '`missed = 0`, then `for s in range(8):` with `try:` and the print, `except OSError as e:` with `print("Error", e.errno)` and `missed += 1`, then `time.sleep(1)`. After the loop, `print("Missed", missed)`.',
            sol: EL5_RT + `
missed = 0
for s in range(8):
    try:
        print(round(read_temp(), 1))
    except OSError as e:
        print("Error", e.errno)
        missed += 1
    time.sleep(1)
print("Missed", missed)` },
          { t: 'code', q: 'Read the temperature every second, 8 times, and print it to 1 decimal place. Write each failure to `errors.log` instead, as one line with the seconds and the error, as in `3: [Errno 5] EIO`.',
            setup: EL5_LOOSE, starter: EL5_RT + `\n`,
            must: [[/open\s*\(\s*["']errors\.log["']\s*,\s*["']a["']/, 'Add each error to the end of the log, with `open("errors.log", "a")`.']],
            hint: '`for s in range(8):` with `try:` and the print, and `except OSError as e:` opening `errors.log` with `"a"` and writing `f"{s}: {e}\\n"`. Then `time.sleep(1)`.',
            sol: EL5_RT + `
for s in range(8):
    try:
        print(round(read_temp(), 1))
    except OSError as e:
        with open("errors.log", "a") as f:
            f.write(f"{s}: {e}\\n")
    time.sleep(1)` }
        ]
      },
      {
        id: 'el18l2', title: 'The watchdog, and memory', blurb: 'A timer that resets a stuck Pico, and a heap that doesn’t fill up',
        steps: [
          { t: 'learn', h: 'Stuck, not stopped',
            md: 'Some failures raise no error to catch. This program waits for the Wi-Fi, and tonight the router is off: as far as Python knows, nothing is wrong. It just waits, for ever, and the gadget is as dead as if it had crashed.' ,
            setup: { wifi: false, secs: 5 },
            code: `import network
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
print("Joining")
while not wlan.isconnected():
    time.sleep(0.1)
print("Joined")` },
          { t: 'learn', h: 'A watchdog', fig: 'el-wdt',
            md: 'The chip has a watchdog: a countdown of its own, which `machine.WDT(timeout=2000)` starts, in milliseconds. `feed()` starts the count again. If it ever reaches zero, the watchdog resets the Pico, and `main.py` starts again from the top, as at power-up.\n\nOnce started, it can’t be stopped or changed. On a Pico the timeout can be up to 8,388 ms, and on a Pico 2 up to 16,777. Here the loop feeds it for 3 seconds, then stops.',
            setup: { secs: 7 },
            code: `from machine import WDT, Pin
import time

print("Start")
wdt = WDT(timeout=2000)
led = Pin("LED", Pin.OUT)
for i in range(6):
    led.toggle()
    time.sleep(0.5)
    wdt.feed()
print("Stopped feeding")
time.sleep(5)
print("Never printed")` },
          { t: 'learn', h: 'Rescued',
            md: 'With a watchdog, the stuck program gets a second chance. Each start, `machine.reset_cause()` says why: `machine.PWRON_RESET`, 1, at power-up, and `machine.WDT_RESET`, 3, after a reset like this one.\n\nIt can’t mend the router, but a gadget that starts again will join as soon as the router is back, where one that’s stuck never would.',
            setup: { wifi: false, secs: 8 },
            code: `from machine import WDT
import machine
import network
import time
from secrets import SSID, PASSWORD

print("Start, cause", machine.reset_cause())
wdt = WDT(timeout=3000)
wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
print("Joined")` },
          { t: 'choice', q: 'Where should a program feed its watchdog?',
            opts: ['In its main loop, after each round of work is done', 'In a `Timer` callback, every second, all by itself', 'Once at the top of the program, before the loop', 'Inside each `except`, whenever an error is caught'], a: 0,
            why: 'Feed it only once the work has really been done, so that a stuck loop stops the feeding. A timer would go on feeding it while the rest of the program was stuck, and the watchdog would never help.' },
          { t: 'learn', h: 'Thonny and the watchdog',
            md: 'Thonny’s Stop button stops the program, but nothing stops a watchdog once it has started. When its time runs out, the Pico resets, and Thonny loses its connection to it.\n\nSo while a program is still being written, leave the watchdog out, or give it a long timeout. Add it once the program works, and is saved as `main.py`.' },
          { t: 'learn', h: 'Memory',
            md: 'The RP2040 has 264 KB of RAM, and the Pico 2’s RP2350 has 520 KB. MicroPython keeps its objects in a part of it called the heap: every number with a decimal point, every string, every list. When nothing uses an object any more, it becomes garbage, and the garbage collector takes it back, by itself, when the heap fills.\n\n`gc` shows what’s going on: `mem_free()` and `mem_alloc()` count bytes, and `collect()` collects now. The practice Pico W’s heap is 160 KB, and its figures are its own round estimates: each line printed leaves a little garbage here.',
            code: `import gc

for i in range(8):
    print("Reading", i)
print("Free:", gc.mem_free())
gc.collect()
print("Free:", gc.mem_free())` },
          { t: 'learn', h: 'A list that only grows',
            md: 'A logger that keeps every reading in a list, for ever, is slowly filling the heap. Garbage can be collected; readings in a list can’t, because the list still uses them. In the end it stops with `MemoryError: memory allocation failed`, after hours or weeks, which is why it’s easy to miss on the desk.\n\nHere 50 readings join the list each second.',
            code: `import gc
import time
from machine import ADC

light = ADC(26)
readings = []
for s in range(6):
    for i in range(50):
        v = light.read_u16() / 65535
        readings.append(v)
    gc.collect()
    print(s, "s:", gc.mem_free(), "free")
    time.sleep(1)` },
          { t: 'learn', h: 'Keep only what you need',
            md: 'Keep a fixed number of readings: when the list grows past it, `pop(0)` throws away the oldest. Older readings belong in a file. Now the free memory stays where it is.',
            code: `import gc
import time
from machine import ADC

light = ADC(26)
readings = []
for s in range(6):
    for i in range(50):
        v = light.read_u16() / 65535
        readings.append(v)
        if len(readings) > 50:
            readings.pop(0)
    gc.collect()
    print(s, "s:", gc.mem_free(), "free")
    time.sleep(1)` },
          { t: 'type', q: 'A logger’s list grows by 2 KB an hour, and the heap has 100 KB free. After how many hours does it run out?', answers: ['50', '50 hours'],
            why: '100 ÷ 2 = 50 hours: a little over two days. On the desk it looks fine for an afternoon.' },
          { t: 'code', q: 'Start a watchdog with a timeout of 1,500 ms. Then blink the red LED for ever, on for 0.5 s and off for 0.5 s, feeding the watchdog once each time round.',
            starter: `from machine import Pin, WDT\nimport time\n\n`,
            must: [[/WDT\s*\(/, 'Start the watchdog with `WDT(timeout=1500)`.']],
            hint: '`wdt = WDT(timeout=1500)` and `red = Pin(15, Pin.OUT)`. Then `while True:` with `red.on()`, `time.sleep(0.5)`, `red.off()`, `time.sleep(0.5)` and `wdt.feed()`.',
            sol: `from machine import Pin, WDT
import time

wdt = WDT(timeout=1500)
red = Pin(15, Pin.OUT)
while True:
    red.on()
    time.sleep(0.5)
    red.off()
    time.sleep(0.5)
    wdt.feed()` },
          { t: 'code', q: 'Every second, 8 times, read the light sensor and keep the reading, but only the last 5. Print the average of those kept, as a whole number.',
            starter: `from machine import ADC\nimport time\n\nlight = ADC(26)\nreadings = []\n`,
            must: [[/readings/, 'Keep the readings in the list `readings`.']],
            hint: 'In `for s in range(8):`, `readings.append(light.read_u16())`, then `if len(readings) > 5: readings.pop(0)`. Print `sum(readings) // len(readings)`, then `time.sleep(1)`.',
            sol: `from machine import ADC
import time

light = ADC(26)
readings = []
for s in range(8):
    readings.append(light.read_u16())
    if len(readings) > 5:
        readings.pop(0)
    print(sum(readings) // len(readings))
    time.sleep(1)` }
        ]
      },
      {
        id: 'el18l3', title: 'Build: a logger that keeps going', blurb: 'Three stages: a log, its errors, and a watchdog', build: true,
        steps: [
          { t: 'learn', h: 'Out in the shed',
            md: 'A temperature logger for a shed, where nobody looks at it for weeks. It has to write down every reading it can, carry on when one fails, say what went wrong, and start itself again if it ever gets stuck.\n\nOn the practice board the sensor’s wires come loose from 3 to 5 seconds. This build has three stages, and your code carries over.',
            setup: EL5_LOGGER,
            code: EL5_LG0 + `
print(round(read_temp(), 1))` },
          { t: 'code', setup: EL5_LOGGER, q: 'Stage 1. Write a header, `seconds,temp`, to `temps.csv`, but only if the file isn’t there yet. Then every second, 8 times, add a row with the seconds and the temperature to 1 decimal place, as in `0,21.0`. When a reading fails, print `Sensor missing` instead, and carry on.',
            starter: EL5_LG0,
            nudge: 'The header as in Level 4’s light logger. Inside the loop, the reading and its row go in the `try`, so that a failed reading writes no row.',
            hint: '`if "temps.csv" not in os.listdir():` write the header with `"w"`. Then `for s in range(8):` with `try:`, `temp = round(read_temp(), 1)` and the row added with `"a"`, and `except OSError as e:` with the print. Then `time.sleep(1)`.',
            sol: EL5_LG1 },
          { t: 'code', carry: true, setup: EL5_LOGGER, q: 'Stage 2. Say what went wrong, too: each failure also adds a line to `errors.log`, with the seconds and the error, as in `3: [Errno 5] EIO`.',
            starter: EL5_LG1,
            nudge: 'The `except` already has the error in `e`. Add it to the log there, after the print.',
            hint: 'Inside `except OSError as e:`, after the print: `with open("errors.log", "a") as f:` and `f.write(f"{s}: {e}\\n")`.',
            sol: EL5_LG2 },
          { t: 'code', carry: true, setup: EL5_LOGGER, q: 'Stage 3. Before the loop, add `start` and the reset cause to `errors.log`, as in `start 1`, and start a watchdog with a timeout of 3,000 ms. Feed it at the end of each time round the loop.',
            starter: EL5_LG2,
            must: [[/WDT\s*\(/, 'Start the watchdog with `WDT(timeout=3000)`.'], [/reset_cause\s*\(/, 'Write the reset cause, from `reset_cause()`.']],
            nudge: 'Two lines of set-up before the loop, and one line at the very end of the loop.',
            hint: 'Import `WDT` and `reset_cause` from `machine`. Before the loop: open `errors.log` with `"a"` and write `f"start {reset_cause()}\\n"`, then `wdt = WDT(timeout=3000)`. Last in the loop, after the sleep: `wdt.feed()`.',
            sol: EL5_LG3,
            why: 'A logger that keeps its readings, notes every failure, and starts itself again if it ever hangs. After a watchdog reset, the log’s `start 3` says so. Next: inside the chip, and off the breadboard.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'el19', title: 'Inside the chip, and onto a board',
    lessons: [
      {
        id: 'el19l1', title: 'PIO and the second core', blurb: 'Two helpers inside the chip, in outline',
        steps: [
          { t: 'learn', h: 'Jobs too quick for Python',
            md: 'A line of MicroPython takes microseconds, and never quite the same each time. Some parts want their signals timed to a fraction of that: Level 3’s strip of LEDs, for one.\n\nThe RP2040 has PIO, programmable input and output: two blocks of four state machines, tiny processors that do nothing but drive pins, by themselves, while Python gets on with something else. The RP2350 on a Pico 2 has three blocks, twelve state machines in all. Each block holds 32 instructions, shared by its four machines.' },
          { t: 'learn', h: 'A program to read',
            md: 'A PIO program is written inside a Python function marked `@rp2.asm_pio`, but each line is one instruction for a state machine. `set(pins, 1)` sets its pin high. `[6]` after an instruction adds 6 more cycles of waiting. `set(x, 31)` puts 31 in its scratch register, x, and `jmp(x_dec, "high")` jumps back to the label `"high"` while x isn’t 0, taking 1 off x each time.\n\nThe practice board has no PIO, so this program is here to be read, and run on a real Pico.',
            norun: true,
            code: `import rp2
from machine import Pin

@rp2.asm_pio(set_init=rp2.PIO.OUT_LOW)
def blink_1hz():
    set(pins, 1)
    set(x, 31)          [6]
    label("high")
    nop()               [29]
    jmp(x_dec, "high")
    set(pins, 0)
    set(x, 31)          [6]
    label("low")
    nop()               [29]
    jmp(x_dec, "low")` },
          { t: 'learn', h: 'Counting cycles',
            md: 'Every instruction takes one cycle, plus any delay. `nop()` does nothing, so `nop() [29]` is 30 cycles of waiting. The loop runs while x counts down from 31 to 0, which is 32 times, and each time it’s the `nop` and the `jmp`: 31 cycles.\n\nSo the LED is on for 1 + 7 + 32 × 31 = 1,000 cycles, and off for the same. The program wraps round to the top by itself, at no cost.' },
          { t: 'type', q: 'How many cycles does `nop() [29]` take?', answers: ['30', '30 cycles', 'thirty'],
            why: 'One for the instruction, and 29 more for the delay in its brackets.' },
          { t: 'learn', h: 'Starting it',
            md: 'A `StateMachine` runs the program at a frequency of its choosing, on the pins it’s given. At 2,000 cycles a second, 2,000 cycles on and off is one blink a second.\n\nOnce `active(1)` has started it, the LED blinks by itself, whatever Python does next, sleep included. On a Pico running at its usual 125 MHz, a state machine can go as slowly as about 1,908 cycles a second, which is why examples use 2,000.',
            norun: true,
            code: `sm = rp2.StateMachine(0, blink_1hz,
                      freq=2000,
                      set_base=Pin(15))
sm.active(1)` },
          { t: 'choice', q: 'The same program runs with `freq=4000`. How often does the LED blink?',
            opts: ['Twice a second', 'Once every two seconds', 'Four times a second', 'Once a second, as before'], a: 0,
            why: 'Each blink is still 2,000 cycles, and now 4,000 of them pass every second: two blinks.' },
          { t: 'learn', h: 'The second core',
            md: 'The RP2040 has two processor cores, two Arm Cortex-M0+. The RP2350 has two Arm Cortex-M33, or two RISC-V cores instead. MicroPython runs on the first. `_thread.start_new_thread()` starts a function on the second, and from then on the two really run at the same moment.\n\nThere can only be one more: a second start stops with `OSError: core1 in use`. And since both can change the same variable at once, they take turns with a lock, from `_thread.allocate_lock()`. MicroPython’s own documents still call `_thread` highly experimental. The practice board has one core, so this is for reading too.',
            norun: true,
            code: `import _thread
import time

count = 0
lock = _thread.allocate_lock()

def counter():
    global count
    while True:
        with lock:
            count += 1
        time.sleep_ms(10)

_thread.start_new_thread(counter, ())
while True:
    with lock:
        print(count)
    time.sleep(1)` },
          { t: 'choice', q: 'Which job suits the second core better than an `asyncio` task?',
            opts: ['A long sum that never stops to `await`', 'Blinking an LED once every half second', 'Waiting for the button to be pressed', 'Fetching the weather every ten minutes'], a: 0,
            why: 'Tasks take turns, so a job that never gives way holds up the rest. Blinking, waiting and fetching all spend most of their time waiting, which is what `asyncio` does well, with no locks to think about.' },
          { t: 'code', q: '`delays` lists the delay after each instruction of a PIO program that goes round and round. Each instruction takes 1 cycle plus its delay. Print how many times a second the whole program runs at `freq`, to 1 decimal place.',
            starter: `delays = [31, 31, 31, 31]\nfreq = 2000\n`, expect: '15.6',
            vary: { name: 'delays', cases: [['[9, 9, 9, 9]', '50.0'], ['[31, 31, 31, 31, 31]', '12.5']] },
            hint: 'Add up `1 + d` for each `d` in `delays` to get the cycles. Then `print(round(freq / cycles, 1))`.',
            sol: `delays = [31, 31, 31, 31]
freq = 2000
cycles = 0
for d in delays:
    cycles += 1 + d
print(round(freq / cycles, 1))` }
        ]
      },
      {
        id: 'el19l2', title: 'Off the breadboard', blurb: 'Stripboard, and soldering safely',
        steps: [
          { t: 'learn', h: 'Breadboards wobble',
            md: 'A breadboard is right for trying things out. For a gadget that has to last, it isn’t: its springy contacts loosen, a knock pulls a wire out, and a loose wire is the error from unit 18.\n\nSoldering joins parts for good, with solder: a metal that melts in the heat of a soldering iron, flows round the joint, and sets hard as it cools.' },
          { t: 'learn', h: 'Stripboard', fig: 'el-strip',
            md: 'Stripboard is the usual first step. It has holes 0.1 inch (2.54 mm) apart, the same as a breadboard, and strips of copper along the back. Parts go through from the front and are soldered to the strips behind, and everything on one strip is joined.\n\nWhere a strip must not join two parts, it’s cut: with a track cutter, or a 3 to 3.5 mm drill bit turned by hand in the hole. Plan the layout on squared paper first, with the cuts marked.' },
          { t: 'choice', q: 'Two parts have legs in holes on the same copper strip, and the strip isn’t cut between them. What does that do?',
            opts: ['Joins those two legs, as if by a wire', 'Nothing, until the legs are soldered together', 'Shorts the whole board to ground', 'Joins every strip on the board together'], a: 0,
            why: 'Each strip is one long wire. That’s what makes stripboard quick, and why a cut is needed wherever two parts must stay apart.' },
          { t: 'learn', h: 'Soldering safely',
            md: 'A soldering iron’s tip runs at well over 300 °C, and burns at a touch. Put it back in its stand every time, even for a moment, and keep its lead where it can’t be caught.\n\nLead-free solder melts at about 217 °C. The smoke comes from the flux inside it, which helps the solder flow, and breathing it can cause asthma: work by an open window or with a fume extractor, and don’t lean over the joint. Wear safety glasses, since hot solder can spit. Keep food and drink away from the bench. Never solder anything that’s plugged in or has batteries in it.' },
          { t: 'learn', h: 'A good joint',
            md: 'Hold the iron against the copper and the leg together for a second or two, so that both are hot, then feed the solder into the joint, not on to the iron. Take the solder away, then the iron, and let it cool without moving.\n\nA good joint is smooth, its sides curving in from the copper up the leg. A lumpy blob, or a rough, frosted one that moved as it cooled, may not join at all: heat it again, and let it cool undisturbed. Then check that no solder has bridged the gap to the next strip.' },
          { t: 'choice', q: 'Which of these is a safe habit at the soldering iron?',
            opts: ['Putting the iron back in its stand each time', 'Blowing on a joint to cool it, close up', 'Soldering a board with its batteries in', 'Leaning in close to see the joint melt'], a: 0,
            why: 'The stand keeps a tip at over 300 °C off the bench, and off you. The other three bring your face to the smoke, or power to the board, or both.' },
          { t: 'learn', h: 'Plug the Pico in, don’t solder it down',
            md: 'Solder header pins to the Pico, or buy a Pico H or a Pico WH with them already on. Then solder header sockets to the stripboard, so that the Pico plugs in, and can come out again for a new one or another project.\n\nParts on wires, such as sensors, can have plugs and sockets too, so that the box can be opened without a soldering iron.' },
          { t: 'learn', h: 'Check before the power',
            md: 'Before anything is powered, look over every joint with a magnifier for blobs, whiskers and bridges between strips. A multimeter’s continuity test beeps when two points are joined: try each strip against its neighbours, and 3.3 V against ground, which must never beep.\n\nPower it from USB first, not batteries, and run a self-test program that tries every part in turn.' },
          { t: 'code', q: 'A self-test for the soldered board. Light the green, amber and red LEDs in turn, half a second each. Then sound the buzzer at 1,000 Hz for 0.2 s. Then print the light sensor’s and the knob’s readings, as in `light 51996` and `knob 4256`.',
            starter: `from machine import Pin, PWM, ADC\nimport time\n\n`, near: 300,
            hint: '`for gp in [13, 14, 15]:` make `Pin(gp, Pin.OUT)`, switch it on, sleep 0.5 and switch it off. Then `buzzer = PWM(Pin(18), freq=1000)`, `duty_u16(32768)`, `time.sleep(0.2)` and `duty_u16(0)`. Then `print("light", ADC(26).read_u16())` and the same for the knob on 27.',
            sol: `from machine import Pin, PWM, ADC
import time

for gp in [13, 14, 15]:
    led = Pin(gp, Pin.OUT)
    led.on()
    time.sleep(0.5)
    led.off()
buzzer = PWM(Pin(18), freq=1000)
buzzer.duty_u16(32768)
time.sleep(0.2)
buzzer.duty_u16(0)
print("light", ADC(26).read_u16())
print("knob", ADC(27).read_u16())` }
        ]
      },
      {
        id: 'el19l3', title: 'Build: a board that tests itself', blurb: 'Three stages: lights, checks, and a report', build: true,
        steps: [
          { t: 'learn', h: 'Every part, every time',
            md: 'A soldered board can fail in ways a breadboard never did: a joint that cracked, a cut that missed, a sensor’s wire that came loose. A self-test at power-up finds out before the gadget gets to work, and says what it found.\n\nOn this practice board the temperature sensor’s wires have come loose. This build has three stages, and your code carries over.',
            setup: EL5_ST,
            code: EL5_ST0 + `
print(i2c.scan())` },
          { t: 'code', setup: EL5_ST, q: 'Stage 1. Light each of the three `leds` in turn for 0.3 s. Then beep the buzzer for 0.1 s at 2,000 Hz.',
            starter: EL5_ST0,
            nudge: 'One loop over the list of LEDs, then the beep.',
            hint: '`for led in leds:` with `led.on()`, `time.sleep(0.3)` and `led.off()`. Then `buzzer.freq(2000)`, `buzzer.duty_u16(32768)`, `time.sleep(0.1)` and `buzzer.duty_u16(0)`.',
            sol: EL5_ST1 },
          { t: 'code', carry: true, setup: EL5_ST, q: 'Stage 2. Write `check(name, ok)`, which adds `name` and `ok` or `FAIL` to `results`, as in `light ok`, and prints the same. Then check that the light sensor reads between 1000 and 64000, and that `i2c.scan()` finds the sensor (`0x18`) and the display (`0x3C`), as `light`, `sensor` and `display`.',
            starter: EL5_ST1,
            nudge: 'One small function, then three calls to it, each with a name and a `True` or `False`.',
            hint: 'In `check()`, `word = "ok" if ok else "FAIL"`, then `results.append(name + " " + word)` and `print(name, word)`. Then `reading = ADC(26).read_u16()` and `check("light", 1000 < reading < 64000)`. `found = i2c.scan()`, then `check("sensor", 0x18 in found)` and the same for the display.',
            sol: EL5_ST2 },
          { t: 'code', carry: true, setup: EL5_ST, q: 'Stage 3. Write `results` to `selftest.txt`, one to a line. Then leave the green LED on if every check passed, or the red one if any failed.',
            starter: EL5_ST2,
            nudge: 'The file first. Then look through `results` for a `FAIL`, and light one LED by what you find.',
            hint: 'Open `selftest.txt` with `"w"`, and write `line + "\\n"` for each line. Then `good = True`, and `for line in results:` with `if line.endswith("FAIL"): good = False`. Then `leds[0].on()` if `good`, else `leds[2].on()`.',
            sol: EL5_ST3,
            why: 'The board found its own fault, said which, and wrote it down: the sensor is missing, and the red light says look inside. Next, a printed circuit board, a box, and a weather station.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'el20', title: 'A complete instrument',
    lessons: [
      {
        id: 'el20l1', title: 'A circuit board and a box', blurb: 'A first PCB in outline, and a home outdoors',
        steps: [
          { t: 'learn', h: 'A printed circuit board',
            md: 'For more than one or two of a gadget, a printed circuit board, a PCB, beats stripboard: the wires are copper tracks printed on the board, so every one comes out the same, small and tidy.\n\nKiCad, which is free and open source, is a common place to start. You draw the schematic, the circuit as symbols, then lay out the board, placing each part and routing its tracks. Its design rule check finds tracks too close together, or not joined. It then exports Gerber files, which a PCB maker turns into boards.' },
          { t: 'order', q: 'Put the steps of a first PCB in order.', norun: true,
            lines: ['Draw the schematic', 'Lay out the board and its tracks', 'Run the design rule check', 'Export the Gerber files', 'Order the boards'],
            why: 'The circuit comes first, then where everything goes. The check catches mistakes while they cost nothing, and the Gerber files are what the maker needs.' },
          { t: 'learn', h: 'Ordering boards',
            md: 'PCB makers, many of them in China, make small boards by the five or ten. Five two-layer boards up to 10 cm square can cost a couple of dollars, about £1.50, and the postage to the UK usually costs more than the boards. They take a week or two to arrive.\n\nCheck the board against the real parts before ordering: print the layout at full size, and lay the parts on the paper.' },
          { t: 'learn', h: 'A box for it',
            md: 'A gadget needs a box: a plastic project box from an electronics shop, or one printed on a 3D printer. Mark and drill the holes for the USB lead, the screen and the button before anything goes in, and hold the board on short pillars, called standoffs, so that nothing underneath touches the box.\n\nWhere a lead goes through the side, clamp it inside, so that a tug on the lead doesn’t pull on the joints.' },
          { t: 'learn', h: 'Out in the weather', fig: 'el-station',
            md: 'Outdoors, look for the box’s IP rating. IP65 means dust can’t get in, and jets of water from any direction do no harm, though it isn’t made to go under water. A cable gland seals the hole where a lead comes in.\n\nA temperature sensor can’t live inside a sealed box: in the sun, and with a Pico working beside it, it reads far too warm. Put it below the box, in the shade, with air moving round it, inside a small shield of stacked plates, like a weather station’s white louvred box, a Stevenson screen.' },
          { t: 'choice', q: 'Why does a weather station’s temperature sensor go outside its box, in a shaded shield that lets air through?',
            opts: ['So that it reads the air, not the sun and the Pico', 'So that rain can keep the sensor cool and clean', 'Because I2C wires can’t pass into a sealed box', 'So that the Pico’s Wi-Fi can reach the sensor'], a: 0,
            why: 'Inside a sealed box, the sun and the Pico’s own warmth both heat the sensor. Shade and moving air leave it measuring what you want: the air.' },
          { t: 'learn', h: 'Check it against another',
            md: 'Before trusting a new instrument, set it beside one you trust for a while. If yours reads 1.2 °C high, it has an offset, and the program can take it away. Averaging a few readings smooths out the small changes from one to the next.',
            code: EL5_RT + `
OFFSET = -1.2
for s in range(3):
    raw = read_temp()
    fixed = raw + OFFSET
    print(round(raw, 1), round(fixed, 1))
    time.sleep(1)` },
          { t: 'code', q: 'Every second, 5 times, take three readings 0.1 s apart, average them, add `OFFSET`, and print the result to 1 decimal place.',
            starter: EL5_RT + `\nOFFSET = -1.2\n`, near: 0.1,
            must: [[/OFFSET/, 'Correct the average with `OFFSET`.']],
            hint: '`for s in range(5):` with `total = 0`, then `for i in range(3):` adding `read_temp()` and sleeping 0.1. Then `print(round(total / 3 + OFFSET, 1))` and `time.sleep(0.7)`, so that each round takes a second.',
            sol: EL5_RT + `
OFFSET = -1.2
for s in range(5):
    total = 0
    for i in range(3):
        total += read_temp()
        time.sleep(0.1)
    print(round(total / 3 + OFFSET, 1))
    time.sleep(0.7)` }
        ]
      },
      {
        id: 'el20l2', title: 'Staying online', blurb: 'Wi-Fi that comes and goes, and readings that wait',
        steps: [
          { t: 'learn', h: 'Routers go off',
            md: 'Routers restart for updates, lose power, and get switched off at night. Here the router is off from 3 to 6 seconds, and each line starts with the seconds since start-up. `isconnected()` turns `False` when it goes, and `status()` falls back to 1, `STAT_CONNECTING`.',
            setup: { wifi: [[3, 6]] },
            code: EL5_NET0 + `for i in range(8):
    s = time.ticks_ms() // 1000
    up = wlan.isconnected()
    print(s, up, wlan.status())
    time.sleep(1)` },
          { t: 'learn', h: 'It joins again by itself',
            md: 'MicroPython’s guide to the Pico says that after `connect()`, a Pico W keeps trying to connect for ever. So when the router comes back, it joins again by itself, a couple of seconds later, and its status is 3 again.\n\nWhat it can’t do is tell your program. Anything sent while it’s away fails, so a program checks before it sends, and catches what fails anyway.' },
          { t: 'learn', h: 'Check, then send, and catch',
            md: 'Check `isconnected()` before reaching for the network, and put the sending in a `try`: the Wi-Fi can go between the check and the send. Connecting to the broker for each message, and disconnecting after, means a dropped connection is never left half-open.',
            setup: { wifi: [[3, 6]] },
            code: EL5_NET0 + `for i in range(8):
    s = time.ticks_ms() // 1000
    if wlan.isconnected():
        try:
            c = MQTTClient("garden", BROKER)
            c.connect()
            c.publish(TOPIC, str(s))
            c.disconnect()
            print(s, "sent")
        except OSError as e:
            print(s, "failed:", e)
    else:
        print(s, "offline")
    time.sleep(1)` },
          { t: 'choice', q: 'A program checks `isconnected()`, finds it `True`, and then publishes. Why does it still need a `try`?',
            opts: ['The Wi-Fi can drop between the check and the send', '`isconnected()` is only true while it’s joining', 'MQTT messages fail the first time, every time', 'A `try` makes the message go out more quickly'], a: 0,
            why: 'The check says how things were a moment ago. A router can go at any time, so the send that follows can still fail, and has to be caught.' },
          { t: 'learn', h: 'Readings that wait',
            md: 'While it’s offline, a station can keep its readings, and send them all once it’s back: a list in memory for a short gap, or a file for a long one, so that a reset doesn’t lose them. Keep the list to a limit, as in unit 18, or a long night offline fills the heap.' },
          { t: 'learn', h: 'The time, later',
            md: 'If the time server doesn’t answer at power-up, the clock still says 2021. So keep trying now and then, and until it’s set, don’t trust the date: write the seconds since start-up from `ticks_ms()`, or mark the rows. Here NTP fails three times.',
            setup: { rtc: 'reset', ntp: 3 },
            code: `import network
import time
import ntptime
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
synced = False
for s in range(4):
    if not synced:
        try:
            ntptime.settime()
            synced = True
            print("Clock set")
        except OSError:
            print("No time yet")
    print(time.localtime()[0])
    time.sleep(1)` },
          { t: 'spot', q: 'This should send a reading every 10 seconds, but the first time the router goes off, the whole program stops. Which line needs a `try` round it?',
            code: `while True:\n    reading = str(light.read_u16())\n    c = MQTTClient("garden", BROKER)\n    c.connect()\n    c.publish("home/garden/light", reading)\n    c.disconnect()\n    time.sleep(10)`, a: 4,
            why: '`c.connect()` is where an unreachable broker raises `OSError`. Put the connecting, publishing and disconnecting in a `try`, with `except OSError:` to note it and carry on.' },
          { t: 'code', q: 'The router is off from 4 to 6 seconds. Every second, 8 times, read the light. If the Wi-Fi is connected, publish the reading to `TOPIC` on `BROKER` and print `Sent` and the reading; if not, print `Offline`. Catch `OSError` round the sending.',
            setup: { wifi: [[4, 6]] }, near: 300, starter: EL5_NET0,
            must: [[/isconnected\s*\(/, 'Check the Wi-Fi with `wlan.isconnected()` before sending.'], [/except\s+OSError/, 'Catch a failed send with `except OSError:`.']],
            hint: 'In `for s in range(8):`, `reading = light.read_u16()`. `if wlan.isconnected():` then `try:` connect a `MQTTClient("garden", BROKER)`, publish `str(reading)` to `TOPIC`, disconnect and print, with `except OSError:` printing `Send failed`. `else:` print `Offline`. Then `time.sleep(1)`.',
            sol: EL5_NET_SEND },
          { t: 'code', q: 'Now keep what couldn’t be sent. Every second, 8 times, add the light reading, as text, to the list `waiting`. When the Wi-Fi is connected, publish everything in `waiting` to `TOPIC`, oldest first, and empty it. Each time round, print how many are waiting, as in `0 waiting`.',
            setup: { wifi: [[4, 6]] }, near: 300, starter: EL5_NET0 + `waiting = []\n`,
            must: [[/waiting/, 'Keep the readings in `waiting`.'], [/isconnected\s*\(/, 'Check the Wi-Fi with `wlan.isconnected()` before sending.']],
            hint: 'Each time round, `waiting.append(str(light.read_u16()))`. `if wlan.isconnected():` connect, then `while waiting:` publish `waiting[0]` and `waiting.pop(0)`, then disconnect, all inside `try:` with `except OSError: pass`. Then `print(len(waiting), "waiting")` and sleep.',
            sol: EL5_NET_WAIT }
        ]
      },
      {
        id: 'el20l3', title: 'Build: a weather station', blurb: 'Three stages: sense and show, report and recover, and a watchdog', build: true,
        steps: [
          { t: 'learn', h: 'Everything at once',
            md: 'The last build: a weather station for the garden. It logs the temperature and the light to its drive, shows them on its screen, reports over MQTT, and keeps going when the Wi-Fi goes, a wire comes loose, or something hangs. Every job is a task.\n\nThe starter sets up the parts and starts joining the Wi-Fi. This build has three stages, and your code carries over.',
            setup: EL5_WS,
            code: EL5_WS0 + `
print(round(read_temp(), 1), wlan.status())` },
          { t: 'code', setup: EL5_WS, q: 'Stage 1. Write `sense()`: if `weather.csv` isn’t there, write its header, `seconds,temp,light`. Then every 2 seconds, put the temperature (to 1 decimal place) and the light (as a whole-number percentage) in `latest`, and add a row with the seconds since start-up, as in `4,22.6,65`. Write `show()`, which redraws the display every second: the temperature and ` C` at the top left, the light and ` %` at y 16. Start both from `main()`.',
            starter: EL5_WS0, near: 1,
            nudge: 'Two tasks as in the desk companion, but `sense()` also appends a row each time round.',
            hint: 'In `sense()`, the header as in unit 18. Then in `while True:`, `s = time.ticks_ms() // 1000`, the two readings into `latest`, a row `f"{s},{t},{lt}\\n"` added with `"a"`, and `await asyncio.sleep(2)`. `show()` as in the desk companion, every second. `main()` starts both, then waits.',
            sol: EL5_WS1 },
          { t: 'code', carry: true, setup: EL5_WS2SET, q: 'Stage 2. The router goes off for a while. Add `report()`: every 3 seconds (waiting first), if the Wi-Fi is connected, publish the temperature to `home/garden/temp` on `BROKER` and print `Sent` and the value; if not, print `Offline`. Catch `OSError` round the sending. Make `show()` say `online` or `offline` at y 32, too.',
            starter: EL5_WS1, near: 1,
            nudge: 'A third task, shaped like the sending from the last lesson, and one more line on the screen.',
            hint: '`async def report():` with `while True:`, `await asyncio.sleep(3)`, then `if not wlan.isconnected():` print `Offline` and `continue`. Then `try:` connect a `MQTTClient("station", BROKER)`, publish `str(latest["temp"])`, disconnect and print, `except OSError as e:` print it. In `show()`, `if wlan.isconnected():` draw `online` at y 32, `else:` `offline`. Start `report()` from `main()`.',
            sol: EL5_WS2 },
          { t: 'code', carry: true, setup: EL5_WS3SET, q: 'Stage 3. The sensor’s wires come loose for a moment too. In `sense()`, catch `OSError` round the temperature reading, add the seconds and the error to `errors.log`, as in `6: [Errno 5] EIO`, and keep the last good temperature. Set `latest["at"]` to `time.ticks_ms()` each time round. Then add `guard(wdt)`, which every second feeds the watchdog only if `sense()` went round in the last 5 seconds, and in `main()` start a watchdog of 5,000 ms and pass it to `guard()`.',
            starter: EL5_WS2, near: 1,
            nudge: 'The reading gets a `try` of its own, so that the row is still written. The guard only feeds the watchdog while `sense()` is alive.',
            hint: 'In `sense()`: `try:` round `latest["temp"] = round(read_temp(), 1)`, and `except OSError as e:` writing `f"{s}: {e}\\n"` to `errors.log` with `"a"`. Last in the loop, `latest["at"] = time.ticks_ms()`. `guard(wdt)`: `age = time.ticks_diff(time.ticks_ms(), latest["at"])`, `if age < 5000: wdt.feed()`, then `await asyncio.sleep(1)`. In `main()`, `wdt = WDT(timeout=5000)` and `asyncio.create_task(guard(wdt))`.',
            sol: EL5_WS3,
            why: 'That completes Level 5. A weather station that logs, shows and reports, and carries on through a router that goes off and a wire that comes loose, with a watchdog for whatever nobody thought of. From one LED in a loop to an instrument that looks after itself. That completes Level 5, and the Electronics course.' }
        ]
      }
    ]
  }
);
