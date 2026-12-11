/* Electronics, Level 3 (units el9 to el12): the parts round the Pico.
   Transistors, MOSFETs and relays (and never mains), voltage dividers and 5 V parts, capacitors and their time constant, UART with a
   GPS's sentences, SPI in outline, a strip of addressable LEDs with MicroPython's own `neopixel` module, batteries and regulators, and
   state machines. The same practice board as Levels 1 and 2 (course-el.js, ext-el2.js, src/core/12-micropython.js), which gains:
   a 12 V lamp switched by a MOSFET on GP21; a capacitor charged through 10 kΩ from GP20 and read on GP28 (100 µF unless the step
   says `cap`); a strip of eight LEDs on GP22; a GPS on UART0 (GP0 and GP1); a wire from GP8 to GP9, UART1's pins; and VSYS, which
   ADC(29) reads through the Pico's divider of three. A step's `setup` can script the battery on VSYS (`vsys`, volts, or [[seconds,
   volts]]) and the GPS (`gps: { fix, speed }`, the second of its fix and its speed in knots). Unless it says otherwise the Pico is on
   USB (4.8 V on VSYS), and the GPS has its fix at 3 s and speeds up from a standstill to 13.5 knots over 10 s.
   Judging is against the model answer, as before: the lamp and GP20 as pins, the strip by its colours (`rgb`, 4 either way unless the
   step says). */
var EL3_STAIR0 = `from machine import Pin, PWM
import time

`;
var EL3_STAIR1 = `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
button = Pin(16, Pin.IN, Pin.PULL_UP)
lamp.duty_u16(0)
while True:
    if button.value() == 0:
        lamp.duty_u16(65535)
        time.sleep(3)
        lamp.duty_u16(0)
    time.sleep_ms(10)
`;
var EL3_STAIR2 = `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
button = Pin(16, Pin.IN, Pin.PULL_UP)
lamp.duty_u16(0)
while True:
    if button.value() == 0:
        lamp.duty_u16(65535)
        time.sleep(2)
        for step in range(9, -1, -1):
            lamp.duty_u16(step * 6553)
            time.sleep(0.1)
    time.sleep_ms(10)
`;
var EL3_STAIR3 = `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
button = Pin(16, Pin.IN, Pin.PULL_UP)
lamp.duty_u16(0)
pressed = None
while True:
    now = time.ticks_ms()
    if button.value() == 0:
        pressed = now
    level = 0
    if pressed is not None:
        gone = time.ticks_diff(now, pressed)
        if gone < 2000:
            level = 65535
        elif gone < 3000:
            left = 3000 - gone
            level = left * 65535 // 1000
    lamp.duty_u16(level)
    time.sleep_ms(10)
`;
var EL3_STAIRS = { press: [[1, 1.08], [2.5, 2.58], [6, 6.08]], secs: 10 };
/* Dusk with a wobble in it: one line flickers, two lines switch once each way. */
var EL3_DUSK = { light: [[0, 30000], [2, 21000], [2.5, 18500], [3, 21500], [3.5, 18200], [4, 20800], [4.5, 17000], [6, 12000], [7, 16000], [7.5, 24500], [10, 30000]], secs: 10 };
var EL3_CAP = `from machine import Pin, ADC
import time

charge = Pin(20, Pin.OUT)
cap = ADC(28)
`;
var EL3_METER1 = EL3_CAP + `charge.off()
time.sleep(3)
start = time.ticks_ms()
charge.on()
while cap.read_u16() < 41418:
    pass
ms = time.ticks_diff(time.ticks_ms(), start)
print("Time:", ms, "ms")
`;
var EL3_METER2 = EL3_METER1 + `farads = ms / 1000 / 10000
print(round(farads * 1000000), "uF")
`;
var EL3_METER3 = `from machine import Pin, ADC, I2C
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
charge = Pin(20, Pin.OUT)
cap = ADC(28)
charge.off()
time.sleep(3)
start = time.ticks_ms()
charge.on()
while cap.read_u16() < 41418:
    pass
ms = time.ticks_diff(time.ticks_ms(), start)
print("Time:", ms, "ms")
farads = ms / 1000 / 10000
print(round(farads * 1000000), "uF")
words = str(round(farads * 1000000)) + " uF"
oled.text("Capacitor", 0, 0)
oled.text(words, 0, 16)
oled.show()
`;
var EL3_GPS = `from machine import Pin, UART

gps = UART(0, baudrate=9600, tx=Pin(0),
           rx=Pin(1), timeout=1000)
`;
var EL3_LOOP = `from machine import Pin, UART
import time

uart = UART(1, baudrate=9600, tx=Pin(8),
            rx=Pin(9))
`;
var EL3_NP = `from machine import Pin
from neopixel import NeoPixel
import time

np = NeoPixel(Pin(22), 8)
`;
var EL3_SPEED0 = `from machine import Pin, UART
from neopixel import NeoPixel

gps = UART(0, baudrate=9600, tx=Pin(0),
           rx=Pin(1), timeout=1000)
np = NeoPixel(Pin(22), 8)
`;
var EL3_SPEED_READ = `while True:
    line = gps.readline()
    if not line:
        continue
    fields = line.decode().strip().split(",")
    if fields[0] != "$GPRMC":
        continue
    if fields[2] == "A":
        knots = float(fields[7])
`;
var EL3_SPEED1 = EL3_SPEED0 + EL3_SPEED_READ + `        print(knots)
`;
var EL3_SPEED2 = EL3_SPEED0 + EL3_SPEED_READ + `        mph = knots * 1.15078
        print(round(mph, 1), "mph")
`;
var EL3_SPEED3 = EL3_SPEED0 + EL3_SPEED_READ + `        mph = knots * 1.15078
        print(round(mph, 1), "mph")
        lit = min(8, int(mph // 2))
        for i in range(8):
            if i < lit:
                np[i] = (0, 30, 0)
            else:
                np[i] = (0, 0, 0)
        np.write()
`;
/* Three AA cells that empty unusually fast, for the battery cards and tasks. */
var EL3_DRAIN = { vsys: [[0, 4.5], [10, 3.3]] };
var EL3_LAMP_BTN = `from machine import Pin
import time

lamp = Pin(21, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
`;
var EL3_TAPS3 = { press: [[1, 1.2], [3, 3.2], [5, 5.2], [7, 7.2]], secs: 9 };
var EL3_BIKE0 = `from machine import Pin, ADC
from neopixel import NeoPixel
import time

np = NeoPixel(Pin(22), 8)
button = Pin(16, Pin.IN, Pin.PULL_UP)
`;
var EL3_BIKE1 = EL3_BIKE0 + `NEXT = {"OFF": "ON", "ON": "OFF"}
state = "OFF"
was = 1
while True:
    b = button.value()
    if b == 0 and was == 1:
        state = NEXT[state]
    was = b
    if state == "ON":
        np.fill((40, 0, 0))
    else:
        np.fill((0, 0, 0))
    np.write()
    time.sleep_ms(10)
`;
var EL3_BIKE2 = EL3_BIKE0 + `NEXT = {"OFF": "ON", "ON": "FLASH",
        "FLASH": "OFF"}
state = "OFF"
was = 1
while True:
    t = time.ticks_ms()
    b = button.value()
    if b == 0 and was == 1:
        state = NEXT[state]
    was = b
    if state == "ON":
        np.fill((40, 0, 0))
    elif state == "FLASH" and t % 500 < 250:
        np.fill((40, 0, 0))
    else:
        np.fill((0, 0, 0))
    np.write()
    time.sleep_ms(10)
`;
var EL3_BIKE3 = EL3_BIKE0 + `vsys = ADC(29)
NEXT = {"OFF": "ON", "ON": "FLASH",
        "FLASH": "OFF", "LOW": "OFF"}
state = "OFF"
was = 1
while True:
    t = time.ticks_ms()
    volts = vsys.read_u16() * 3.3 / 65535 * 3
    b = button.value()
    if b == 0 and was == 1:
        state = NEXT[state]
    was = b
    if volts < 3.8 and state != "OFF":
        state = "LOW"
    np.fill((0, 0, 0))
    if state == "ON":
        np.fill((40, 0, 0))
    elif state == "FLASH" and t % 500 < 250:
        np.fill((40, 0, 0))
    elif state == "LOW" and t % 500 < 250:
        np[3] = (40, 0, 0)
        np[4] = (40, 0, 0)
    np.write()
    time.sleep_ms(10)
`;
var EL3_BIKE = { press: [[1, 1.2], [3, 3.2], [8, 8.2]], vsys: [[0, 4.5], [10, 3.3]], secs: 10 };
COURSE_EL.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'el9', title: 'Switching bigger things',
    lessons: [
      {
        id: 'el9l1', title: 'A transistor as a switch', blurb: 'A small current that controls a big one',
        steps: [
          { t: 'learn', h: 'More than a pin can give',
            md: 'A pin gives a few milliamps at 3.3 volts. A lamp, a relay or a pump wants far more: often hundreds of milliamps, and often 12 volts. Level 2 met a transistor hidden inside a motor driver. This unit looks at transistors themselves.\n\nA transistor is a switch with no moving parts. A small current, or a voltage, on one of its legs decides whether a much bigger current can flow through the other two. The pin only ever works the switch.' },
          { t: 'learn', h: 'Three legs', fig: 'el-npn',
            md: 'The commonest small transistor is the NPN kind, such as the BC337. Its three legs are the collector, the base and the emitter.\n\nThe load goes between its own supply and the collector, and the emitter goes to ground. The pin reaches the base through a resistor. When current flows into the base, a much bigger current can flow from the collector to the emitter, and the load comes on. With the base at 0 volts, it’s off.\n\nThe transistor is on the ground side of the load, so this is called a low-side switch. The load’s supply and the Pico share a ground.' },
          { t: 'choice', q: 'In that circuit, which current comes from the Pico’s pin?',
            opts: ['Only the small current into the base, through its resistor', 'The load’s current, which passes through the pin on its way', 'All of it, since the pin is what switches the load', 'None at all, as a transistor needs nothing to switch'], a: 0,
            why: 'The pin feeds the base, and that’s all. The load’s current goes from its own supply through the collector and the emitter to ground, and never through the Pico.' },
          { t: 'learn', h: 'Gain',
            md: 'A transistor’s gain, written hFE in its data sheet, says how many times bigger the collector’s current can be than the base’s. The BC337’s is somewhere between 100 and 630, depending on which one you get, so a sum uses the lowest.\n\nThe coil of a common 5 V relay, which the next lesson looks at, takes about 71 mA. With a gain of 100, the base needs at least a hundredth of that.',
            code: `load = 0.071    # amps: a relay's coil
gain = 100      # the lowest in the data sheet
base = load / gain
print(round(base * 1000, 2), "mA")` },
          { t: 'learn', h: 'Fully on',
            md: 'As a switch, a transistor should be fully on: then it wastes almost nothing and stays cool. Halfway on, it gets hot. So give the base more than the gain asks for. Three times as much is a sensible margin.\n\nThe base sits at about 0.7 volts while the transistor is on, so its resistor has the rest of the pin’s 3.3 volts across it: 2.6 volts. Ohm’s law gives the resistor.\n\nThis time, round down to the next value you can buy, 1.2 kΩ here: a little more current makes sure it’s on.',
            code: `load = 0.071
gain = 100
base = load / gain * 3
ohms = (3.3 - 0.7) / base
print(round(base * 1000, 2), "mA")
print(round(ohms), "ohms")` },
          { t: 'type', q: 'The base needs 2 mA, and its resistor has 2.6 V across it. How many ohms is the resistor?', answers: ['1300', '1300 ohms', '1300Ω', '1300 Ω', '1.3k', '1.3 kΩ', '1.3kΩ'],
            why: '`R = V ÷ I`: 2.6 ÷ 0.002 is 1,300 Ω. The next value down that you can buy is 1.2 kΩ.' },
          { t: 'learn', h: 'Where a pin runs out',
            md: 'Each pin is designed for about 4 mA. A relay coil’s 2.1 mA is fine. Now try a 12 V lamp that takes 250 mA: with a gain of 100 and the same margin, the base wants 7.5 mA, which is too much for a pin.\n\nThis is where another kind of transistor, the MOSFET, comes in. It’s worked by a voltage, and once it’s on, it takes next to no current from the pin at all. The next lesson uses one.',
            code: `gain = 100
for load in [0.02, 0.071, 0.25, 1.0]:
    base = load / gain * 3
    ok = base <= 0.004
    print(load, "A:", round(base * 1000, 1), "mA", ok)` },
          { t: 'spot', q: 'This should work out a transistor’s base resistor. Which line is wrong?',
            code: `load = 0.071\ngain = 100\nbase = load / gain * 3\nohms = 3.3 / base\nprint(round(ohms))`, a: 4,
            why: 'The base takes about 0.7 V, so its resistor only gets what’s left: `ohms = (3.3 - 0.7) / base`.' },
          { t: 'code', q: 'Write `base_ohms(load, gain)`, which returns the base resistor for a load: three times the current that `load / gain` asks for, with 2.6 V across the resistor. Print it, rounded to a whole number, for `load` with a gain of 100.',
            starter: `load = 0.071\n`, expect: '1221',
            vary: { name: 'load', cases: [['0.1', '867'], ['0.05', '1733']] },
            must: [[/def\s+base_ohms\s*\(/, 'Write the function as `def base_ohms(load, gain):`.']],
            hint: 'Inside `def base_ohms(load, gain):`, work out `base = load / gain * 3` and `return 2.6 / base`. Then `print(round(base_ohms(load, 100)))`.',
            sol: `load = 0.071

def base_ohms(load, gain):
    base = load / gain * 3
    return 2.6 / base

print(round(base_ohms(load, 100)))` },
          { t: 'learn', h: 'A lamp on the practice board',
            md: 'The practice board now has a 12 V lamp on GP21, with a transistor to switch it and a 12 V supply of its own. To your program it’s one more pin: the transistor does the heavy lifting. The board draws the new parts in a row of their own once a program uses one.',
            code: `from machine import Pin
import time

lamp = Pin(21, Pin.OUT)
lamp.on()
time.sleep(1)
lamp.off()` },
          { t: 'code', q: 'Flash the lamp three times: on for half a second, then off for half a second.',
            starter: `from machine import Pin\nimport time\n\n`,
            hint: '`lamp = Pin(21, Pin.OUT)`. Then `for i in range(3):` with `lamp.on()`, `time.sleep(0.5)`, `lamp.off()` and `time.sleep(0.5)` inside.',
            sol: `from machine import Pin
import time

lamp = Pin(21, Pin.OUT)
for i in range(3):
    lamp.on()
    time.sleep(0.5)
    lamp.off()
    time.sleep(0.5)` }
        ]
      },
      {
        id: 'el9l2', title: 'MOSFETs and relays', blurb: 'Switches for bigger loads, and why mains stays out',
        steps: [
          { t: 'learn', h: 'Worked by a voltage', fig: 'el-mosfet',
            md: 'An N-channel MOSFET has three legs too: the gate, the drain and the source. The load goes to the drain and the source to ground, just as with the NPN transistor.\n\nThe difference is that a voltage on the gate turns it on, not a current. Once the gate has charged, which takes a moment, it takes next to nothing from the pin. So one pin can switch amps.\n\nTwo resistors finish it off. About 220 Ω from the pin to the gate tames the rush of current as the gate charges. 10 kΩ from the gate to ground keeps the MOSFET off whenever nothing drives the gate: while the Pico has no power or is starting up, or if a wire comes loose.' },
          { t: 'choice', q: 'Why is there a 10 kΩ resistor from a MOSFET’s gate to ground?',
            opts: ['To keep it off whenever nothing drives the gate', 'To limit the current that flows through the load', 'To share the load’s current between gate and drain', 'To make the gate take more current from the pin'], a: 0,
            why: 'Left to itself, as when the Pico has no power, a gate can hold or pick up a charge and leave the load half on. The resistor holds it at 0 volts until the pin takes over.' },
          { t: 'learn', h: 'Logic level, and heat',
            md: 'A MOSFET starts to conduct at its threshold voltage, but it’s only fully on well above that. Its data sheet gives its on-resistance, `RDS(on)`, at one or two gate voltages. For a Pico, look for one given at 2.5 volts or so. Many sold as “logic level” are only rated at 4.5 or 5 volts, and at 3.3 they may be partly on, and get hot.\n\nThe AO3400A, for one, is rated at no more than 0.048 Ω with 2.5 V on its gate. The heat it makes is the current squared, times that resistance.',
            code: `amps = 0.25      # a 12 V, 3 W lamp
ohms = 0.048     # AO3400A at 2.5 V
watts = amps ** 2 * ohms
print(round(watts * 1000, 1), "mW")` },
          { t: 'type', q: 'A MOSFET with 0.05 Ω of on-resistance carries 2 A. How many watts does it turn into heat?', answers: ['0.2', '0.2 W', '0.2W', '.2', '0.20'],
            why: '2 × 2 × 0.05 is 0.2 W: warm, but fine for most. With 0.5 Ω it would be 2 W, and hot.' },
          { t: 'learn', h: 'Dimming through a MOSFET',
            md: 'A MOSFET switches fast, so PWM works through it as it did on an LED. The practice board’s lamp has a MOSFET under it. Here it brightens in five steps.',
            code: `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
for duty in [0, 16384, 32768, 49152, 65535]:
    lamp.duty_u16(duty)
    time.sleep(0.5)` },
          { t: 'learn', h: 'Relays', fig: 'el-relay',
            md: 'A relay is a switch worked by an electromagnet. Current through its coil pulls a metal arm across, and the arm’s contacts close a second circuit. Most have three terminals for it: common (COM), normally open (NO) and normally closed (NC).\n\nThe coil and the contacts aren’t joined at all, so the two circuits are kept apart. That’s called isolation, and it’s the point of a relay.\n\nA coil is too much for a pin: the SRD-05VDC, a common 5 V relay, has a 70 Ω coil and takes about 71 mA. So a transistor works it, with a flyback diode across the coil, as across a motor. Relay boards for hobbyists have both on them. A relay takes a few milliseconds to move and wears a little each time, so it’s for on, and later off: never PWM.' },
          { t: 'learn', h: 'Never mains',
            md: 'Relay boards are often printed with ratings such as 10 A at 250 V AC. That rating is about the contacts, not about you. Mains in the UK is 230 volts, and a slip with a screwdriver, a loose wire in a screw terminal or a breadboard anywhere near it can kill.\n\nNothing in this course goes near mains, and that includes relays. Here a relay switches 12 volts or less. To switch something that plugs into the wall, use a ready-made, certified smart plug, and leave mains wiring to a qualified electrician.' },
          { t: 'choice', q: 'A relay board says `10A 250VAC` on it. Should it switch a lamp that plugs into the wall?',
            opts: ['No: mains stays out of projects, so use a certified smart plug', 'Yes: the rating on the board says that it can handle mains', 'Yes, as long as the relay board sits on a breadboard', 'Only if the Pico runs from batteries, not from USB'], a: 0,
            why: 'The rating says what the contacts survive, not what is safe to wire by hand. Mains can kill. This course switches 12 volts or less, and leaves the wall to certified products and electricians.' },
          { t: 'learn', h: 'Two thresholds',
            md: 'A switch that flips the instant a reading crosses one line will chatter when the reading wobbles round it: on, off, on, off. A relay wears with every click, and a lamp flickers.\n\nThe cure is two lines. Switch on when the reading falls below the lower one, and off only when it rises above the upper one. In between, leave it as it is. That gap is called hysteresis, and every thermostat has it.\n\nHere the light wobbles as dusk falls, and one line makes the lamp flicker. Watch the board.',
            setup: EL3_DUSK,
            code: `from machine import Pin, ADC
import time

light = ADC(26)
lamp = Pin(21, Pin.OUT)
while True:
    lamp.value(light.read_u16() < 20000)
    time.sleep(0.1)` },
          { t: 'code', q: 'Stop the flicker. Switch the lamp on when the light falls below 19000, and off only when it rises above 23000. In between, leave it as it is. Check ten times a second.',
            setup: EL3_DUSK, tol: 0.15,
            starter: `from machine import Pin, ADC\nimport time\n\nlight = ADC(26)\nlamp = Pin(21, Pin.OUT)\n`,
            hint: 'In `while True:`, read the light into `reading`. `if reading < 19000:` then `lamp.on()`, `elif reading > 23000:` then `lamp.off()`, and nothing else. Then `time.sleep(0.1)`.',
            sol: `from machine import Pin, ADC
import time

light = ADC(26)
lamp = Pin(21, Pin.OUT)
while True:
    reading = light.read_u16()
    if reading < 19000:
        lamp.on()
    elif reading > 23000:
        lamp.off()
    time.sleep(0.1)` }
        ]
      },
      {
        id: 'el9l3', title: 'Build: a stair light', blurb: 'Three stages: a press, a fade, and a press that starts it again', build: true,
        steps: [
          { t: 'learn', h: 'A light on a timer',
            md: 'In many blocks of flats, a press of a button lights the stairs for a while, and then the light goes out by itself. That’s this build, with the lamp on GP21 driven through its MOSFET by PWM, so that it can fade.\n\nOn the practice board the button is pressed at 1, 2.5 and 6 seconds. This build has three stages, and your code carries over.',
            setup: EL3_STAIRS,
            code: `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
lamp.duty_u16(65535)
time.sleep(1)
lamp.duty_u16(0)` },
          { t: 'code', setup: EL3_STAIRS, tol: 0.08, q: 'Stage 1. Drive the lamp on GP21 with PWM at 1,000 Hz, starting dark, and set up the button. When it’s pressed, light the lamp fully for 3 seconds, then put it out. Check the button a hundred times a second.',
            starter: EL3_STAIR0,
            nudge: 'Inside the loop, one decision: if the button is down, the lamp goes up, the program waits, and the lamp goes down.',
            hint: '`lamp = PWM(Pin(21), freq=1000)`, the button with `Pin.PULL_UP`, and `lamp.duty_u16(0)`. In `while True:`, `if button.value() == 0:` then `lamp.duty_u16(65535)`, `time.sleep(3)` and `lamp.duty_u16(0)`. End the loop with `time.sleep_ms(10)`.',
            sol: EL3_STAIR1 },
          { t: 'code', carry: true, setup: EL3_STAIRS, tol: 0.08, q: 'Stage 2. Fade it out. After 2 seconds at full brightness, bring it down over a second in ten steps of 0.1 s: a duty of 9 × 6553, then 8 × 6553, and so on down to 0.',
            starter: EL3_STAIR1,
            nudge: 'The 3 s sleep becomes 2 s at full, then a loop that counts down.',
            hint: 'Replace `time.sleep(3)` and the line after it with `time.sleep(2)`, then `for step in range(9, -1, -1):` with `lamp.duty_u16(step * 6553)` and `time.sleep(0.1)` inside.',
            sol: EL3_STAIR2 },
          { t: 'code', carry: true, setup: EL3_STAIRS, tol: 0.12, duty: 7000, q: 'Stage 3. A press while the lamp is lit should start its time again, which a long sleep can’t notice. Rewrite the loop so it never sleeps more than 10 ms. Keep the time of the last press in `pressed` (starting as `None`), and set the brightness from how long ago that was: full for 2 seconds, then fading over the third second, then off.',
            starter: EL3_STAIR2,
            must: [[/ticks_diff\s*\(/, 'Work out how long ago the press was with `time.ticks_diff()`.']],
            mustNot: [[/time\.sleep\s*\(|sleep_ms\s*\(\s*(?:1[1-9]|[2-9]\d|\d{3,})/, 'No long waits here: the only pause allowed is `time.sleep_ms(10)` or less.']],
            nudge: 'The brightness is now worked out afresh every time round, from one number: how long ago the last press was.',
            hint: 'Before the loop, `pressed = None`. In it: `now = time.ticks_ms()`; if the button is down, `pressed = now`. Start with `level = 0`; if `pressed is not None`, `gone = time.ticks_diff(now, pressed)`, and `level` is 65535 under 2000, or `(3000 - gone) * 65535 // 1000` under 3000. Then `lamp.duty_u16(level)` and `time.sleep_ms(10)`.',
            sol: EL3_STAIR3,
            why: 'A lamp that a pin could never light alone, switched and dimmed through a MOSFET, on a timer that a second press starts again. Next, the parts that share out a voltage and store charge.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'el10', title: 'Volts and capacitors',
    lessons: [
      {
        id: 'el10l1', title: 'Sharing out a voltage', blurb: 'Dividers, and parts that run at 5 V',
        steps: [
          { t: 'learn', h: 'Two resistors in a line', fig: 'el-divider',
            md: 'Two resistors in a line, from a voltage to ground, share it out. The point between them sits at a fraction of the whole:\n\n`Vout = Vin × R2 ÷ (R1 + R2)`\n\nR1 is the one at the top, joined to the voltage, and R2 is the one to ground. Two equal resistors give half. This is a voltage divider. Level 1’s light sensor was one, with the sensor as one of the pair.',
            code: `def divide(vin, r1, r2):
    return vin * r2 / (r1 + r2)

print(divide(5, 10000, 10000))
print(round(divide(9, 20000, 10000), 2))` },
          { t: 'type', q: 'A divider of 10 kΩ on top and 10 kΩ to ground is across 3.3 V. What voltage is between them?', answers: ['1.65', '1.65 V', '1.65V'],
            why: 'Equal resistors share the voltage equally: half of 3.3 V is 1.65 V.' },
          { t: 'learn', h: 'Reading more than 3.3 volts',
            md: 'An ADC pin can only measure up to 3.3 volts. To measure more, a divider brings the voltage down first, and the program multiplies it back up.\n\nThe Pico has one of these built in. Its supply, VSYS, goes through two resistors that divide it by three, to GP29, which is ADC channel 3. On the original Pico and the Pico 2, `ADC(29)` reads it. On the Pico W and Pico 2 W that pin is shared with the wireless chip, which makes it harder.\n\nOn USB, VSYS is a little under 5 volts: the 5 V from the lead, less what a diode on the board takes.',
            code: `from machine import ADC

vsys = ADC(29)
volts = vsys.read_u16() * 3.3 / 65535 * 3
print(round(volts, 2), "V")` },
          { t: 'choice', q: 'A 9 V battery is joined to an ADC pin through a divider that halves it. What does the pin see?',
            opts: ['4.5 V, which is still too much for the pin', '4.5 V, which the pin can read safely', '3.3 V, because the ADC stops there', '9 V, since a divider only cuts current'], a: 0,
            why: 'Half of 9 V is 4.5 V, over the 3.3 V a pin can take. For 9 V it has to divide by three at least: 20 kΩ on top and 10 kΩ to ground gives 3 V.' },
          { t: 'learn', h: '5 V parts beside 3.3 V pins',
            md: 'Some parts run at 5 volts, and their outputs swing up to 5 volts too. The HC-SR04, a common distance sensor, is one: its echo pin gives 5 V, which is too much for a Pico’s pin. A divider of 1 kΩ on top and 2 kΩ to ground turns 5 V into 3.33 V.\n\nThe other way, a 3.3 V output into a 5 V part’s input, often works, but not always: a part on 5 V may want more than 3.3 V before it’s sure a signal is high. A level shifter, a small chip or board for the job, makes the signal 5 V. Addressable LEDs, in the next unit, are the classic case.',
            code: `vin = 5
print(round(vin * 2000 / (1000 + 2000), 2), "V")` },
          { t: 'blank', q: 'Finish the divider’s sum', code: `def divide(vin, r1, r2):\n    return vin * ___ / (r1 + r2)`, gaps: ['r2'],
            opts: ['r2', 'r1', 'vin', '2'],
            why: 'The output is the share of the whole that R2, the resistor to ground, takes: `vin * r2 / (r1 + r2)`.' },
          { t: 'spot', q: 'A 5 V signal goes through 1 kΩ on top and 2 kΩ to ground. This prints 1.67 V, not 3.33 V. Which line is wrong?',
            code: `def divide(vin, r1, r2):\n    return vin * r1 / (r1 + r2)\n\nprint(round(divide(5, 1000, 2000), 2))`, a: 2,
            why: 'It uses the top resistor in place of the bottom one. The output is `vin * r2 / (r1 + r2)`.' },
          { t: 'code', q: 'A 5 V signal goes through `r1` on top and 2,000 Ω to ground. Print the voltage between them, rounded to 2 decimal places, followed by `V`.',
            starter: `r1 = 1000\n`, expect: '3.33 V',
            vary: { name: 'r1', cases: [['2000', '2.5 V'], ['3000', '2.0 V']] },
            hint: '`print(round(5 * 2000 / (r1 + 2000), 2), "V")`.',
            sol: `r1 = 1000
volts = 5 * 2000 / (r1 + 2000)
print(round(volts, 2), "V")` },
          { t: 'code', q: 'This Pico runs on batteries. Read its supply through `ADC(29)` once a second, five times, and print it in volts, rounded to 2 decimal places, followed by `V`.',
            setup: { vsys: [[0, 4.5], [10, 4.3]] }, near: 0.02,
            starter: `from machine import ADC\nimport time\n\n`,
            hint: '`vsys = ADC(29)`. In `for i in range(5):`, work out `volts = vsys.read_u16() * 3.3 / 65535 * 3`, print `round(volts, 2)` and `"V"`, then `time.sleep(1)`.',
            sol: `from machine import ADC
import time

vsys = ADC(29)
for i in range(5):
    volts = vsys.read_u16() * 3.3 / 65535 * 3
    print(round(volts, 2), "V")
    time.sleep(1)` }
        ]
      },
      {
        id: 'el10l2', title: 'Capacitors', blurb: 'Storing charge, timing with it, and smoothing',
        steps: [
          { t: 'learn', h: 'A small store of charge',
            md: 'A capacitor stores electric charge, a little like a tiny battery that fills and empties in moments. Its size is in farads. One farad is huge, so capacitors are marked in microfarads, `µF`, millionths of a farad, or nanofarads, `nF`, thousandths of those.\n\nThe bigger ones, electrolytic capacitors, have a right way round, with the negative leg marked by a stripe. Put one in backwards and it can swell or burst. Small ceramic ones go either way.\n\nMost chips have a 100 nF ceramic capacitor right beside their power pins, ready with the quick gulps of current that the wires can’t give fast enough.' },
          { t: 'learn', h: 'Filling through a resistor', fig: 'el-rc',
            md: 'Charge a capacitor through a resistor, and its voltage rises fast at first, then slower and slower as it nears the supply. How long it takes is set by the time constant: the resistance times the capacitance.\n\n`τ = R × C`\n\nAfter one time constant it has gone 63% of the way. After five, it’s as good as full. 10 kΩ and 100 µF make one second.',
            code: `import math

r = 10000      # ohms
c = 0.0001     # farads: 100 µF
print(r * c, "s")
for n in [1, 2, 3, 5]:
    done = 100 * (1 - math.exp(-n))
    print(n, "x tau:", round(done, 1), "%")` },
          { t: 'type', q: 'A capacitor of 47 µF charges through 10 kΩ. What is the time constant, in seconds?', answers: ['0.47', '0.47 s', '.47', '0.47s'],
            why: '10,000 Ω × 0.000047 F is 0.47 s. In that time it charges 63% of the way.' },
          { t: 'learn', h: 'One on the practice board',
            md: 'The practice board has a 100 µF capacitor that GP20 charges through 10 kΩ, and GP28 reads the voltage across it. Set GP20 high and the capacitor fills. Set it low and it empties back through the same resistor.\n\nRun this and watch it fill.',
            code: EL3_CAP + `charge.on()
for i in range(6):
    volts = cap.read_u16() * 3.3 / 65535
    print(i, "s:", round(volts, 2), "V")
    time.sleep(1)` },
          { t: 'choice', q: 'A capacitor charges through a resistor towards 3.3 V. After one time constant, where is it?',
            opts: ['About 63% of the way, near 2.1 V', 'Exactly half way, at 1.65 V', 'Completely full, at 3.3 V', 'About 10% of the way, near 0.3 V'], a: 0,
            why: 'One time constant takes it 63% of the way, whatever the values. Each one after that covers 63% of what’s left.' },
          { t: 'learn', h: 'Timing it',
            md: 'The Pico can measure a time constant. Empty the capacitor first, by holding GP20 low for five time constants. Then note the time, set GP20 high, and read until the voltage passes 63% of the way: a reading of `65535 × 0.632`, which is 41418.',
            code: EL3_CAP + `charge.off()
time.sleep(5)
start = time.ticks_ms()
charge.on()
while cap.read_u16() < 41418:
    pass
ms = time.ticks_diff(time.ticks_ms(), start)
print(ms, "ms")` },
          { t: 'spot', q: 'This should time how long the capacitor takes to fill, but it says hardly any time at all. Which line is wrong?',
            code: `charge = Pin(20, Pin.OUT)\ncharge.on()\ntime.sleep(5)\nstart = time.ticks_ms()\ncharge.on()\nwhile cap.read_u16() < 41418:\n    pass`, a: 2,
            why: 'It has to start empty: `charge.off()`, for five time constants. Already full, it passes 63% at once.' },
          { t: 'learn', h: 'Smoothing',
            md: 'A capacitor resists quick changes, so it smooths them out. Feed it PWM through the resistor, switching a thousand times a second, and it settles at the average: a duty of a half gives about 1.65 V. That’s a cheap way to make a steady voltage from a pin. The practice board’s capacitor sees just the average.\n\nThe same idea steadies a power supply: a large capacitor beside a motor or a strip of LEDs fills in for the supply when they suddenly want more.',
            code: `from machine import Pin, PWM, ADC
import time

charge = PWM(Pin(20), freq=1000)
cap = ADC(28)
charge.duty_u16(32768)
time.sleep(5)
volts = cap.read_u16() * 3.3 / 65535
print(round(volts, 2), "V")` },
          { t: 'code', q: 'Charge the capacitor from GP20, and print its voltage every 0.2 s, ten times, rounded to 2 decimal places.',
            near: 0.02, starter: EL3_CAP,
            hint: '`charge.on()`, then `for i in range(10):` with `volts = cap.read_u16() * 3.3 / 65535`, `print(round(volts, 2))` and `time.sleep(0.2)`.',
            sol: EL3_CAP + `charge.on()
for i in range(10):
    volts = cap.read_u16() * 3.3 / 65535
    print(round(volts, 2))
    time.sleep(0.2)` },
          { t: 'code', q: 'Time it emptying. Fill the capacitor by holding GP20 high for 5 seconds. Then set GP20 low, and print how many milliseconds it takes to fall below 37% of the way, a reading of 24117, followed by `ms`.',
            near: 5, starter: EL3_CAP,
            must: [[/ticks_diff\s*\(/, 'Measure the time with `time.ticks_ms()` and `time.ticks_diff()`.']],
            hint: '`charge.on()` and `time.sleep(5)`. Then `start = time.ticks_ms()` and `charge.off()`, and `while cap.read_u16() > 24117:` with `pass`. Print `time.ticks_diff(time.ticks_ms(), start)` and `"ms"`.',
            sol: EL3_CAP + `charge.on()
time.sleep(5)
start = time.ticks_ms()
charge.off()
while cap.read_u16() > 24117:
    pass
ms = time.ticks_diff(time.ticks_ms(), start)
print(ms, "ms")` }
        ]
      },
      {
        id: 'el10l3', title: 'Build: a capacitor meter', blurb: 'Three stages: time it, size it, and show it', build: true,
        steps: [
          { t: 'learn', h: 'What size is it?',
            md: 'A capacitor’s value is printed on it, but the print can be tiny or worn off, and the value can be a good 20% out. Its time constant gives it away: time how long it takes to fill through a known resistor, and divide by the resistance.\n\nFor this build the practice board has a capacitor whose value you don’t know, still charged through 10 kΩ from GP20 and read on GP28. This build has three stages, and your code carries over.',
            setup: { cap: 47 },
            code: EL3_CAP + `charge.on()
time.sleep(1)
print(cap.read_u16())` },
          { t: 'code', setup: { cap: 47 }, near: 3, q: 'Stage 1. Empty the capacitor for 3 seconds. Then time how long it takes to pass 63% of the way, a reading of 41418, and print it, as in `Time: 470 ms`.',
            starter: EL3_CAP,
            nudge: 'Empty, note the time, start filling, wait for the reading, and work out the gap.',
            hint: '`charge.off()` and `time.sleep(3)`. Then `start = time.ticks_ms()`, `charge.on()`, and `while cap.read_u16() < 41418:` with `pass`. Then `ms = time.ticks_diff(time.ticks_ms(), start)` and `print("Time:", ms, "ms")`.',
            sol: EL3_METER1 },
          { t: 'code', carry: true, setup: { cap: 47 }, near: 1, q: 'Stage 2. The time constant is the resistance times the capacitance, so the capacitance is the time, in seconds, divided by 10,000 Ω. Print it in microfarads as a whole number, as in `47 uF`.',
            starter: EL3_METER1,
            nudge: 'Milliseconds into seconds, divided by the resistance, gives farads. Microfarads are a million times smaller.',
            hint: '`farads = ms / 1000 / 10000`, then `print(round(farads * 1000000), "uF")`.',
            sol: EL3_METER2 },
          { t: 'code', carry: true, setup: { cap: 47 }, near: 1, q: 'Stage 3. Show the answer on the display as well: `Capacitor` at the top left, and the value in microfarads below it at y 16, as in `47 uF`.',
            starter: EL3_METER2,
            nudge: 'The display needs its imports and set-up at the top. The words are a string made from the number.',
            hint: 'Add `I2C` to the import, `from ssd1306 import SSD1306_I2C`, then `i2c = I2C(0, sda=Pin(4), scl=Pin(5))` and `oled = SSD1306_I2C(128, 64, i2c)`. At the end, `words = str(round(farads * 1000000)) + " uF"`, `oled.text("Capacitor", 0, 0)`, `oled.text(words, 0, 16)` and `oled.show()`.',
            sol: EL3_METER3,
            why: 'That’s a real instrument: a known resistor, a clock and one sum, turned into a reading anybody can use. Next, two more ways for parts to talk, and a strip of lights.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'el11', title: 'More ways to talk',
    lessons: [
      {
        id: 'el11l1', title: 'Serial, and a GPS', blurb: 'UART, sentences from the sky, and SPI in outline',
        steps: [
          { t: 'learn', h: 'A wire each way', fig: 'el-uart',
            md: 'A UART, a universal asynchronous receiver-transmitter, joins two devices with a wire each way. Each one’s TX, for transmit, goes to the other’s RX, for receive, and their grounds are joined. There’s no clock wire, so both have to agree on the speed beforehand: the baud rate, in bits a second. At 9600 baud, a character takes about a thousandth of a second.\n\nThere are no addresses either: a UART talks to exactly one partner. It’s how a Pico talks to a GPS, to another board, or to a computer. The Pico has two, UART0 and UART1.' },
          { t: 'choice', q: 'Two boards are going to talk over a UART. How are they joined?',
            opts: ['TX to RX each way, and the grounds together', 'TX to TX, RX to RX, and the grounds together', 'SDA to SDA and SCL to SCL, with pull-ups', 'One wire from TX to RX, and nothing else'], a: 0,
            why: 'One board’s transmit is the other’s receive, both ways. The shared ground gives both a 0 volts to measure from.' },
          { t: 'learn', h: 'Talking to yourself',
            md: 'The simplest test of a UART is to join its TX to its own RX, and see whether what it sends comes back. The practice board has that wire, from GP8 to GP9, which are UART1’s pins.\n\n`write()` sends, `any()` says how many bytes are waiting, and `read()` takes them. They come as `bytes`, as I2C’s did. Six characters at 9600 baud take about 6 ms to arrive, which is why the program waits.',
            code: EL3_LOOP + `uart.write("hello\\n")
time.sleep_ms(10)
print(uart.any())
print(uart.read())` },
          { t: 'learn', h: 'A GPS module',
            md: 'A GPS module listens to satellites and works out where it is. Most send what they know as lines of text called NMEA sentences, at 9600 baud, once a second.\n\nThe practice board’s GPS is on UART0: its TX goes to GP1, and its RX to GP0. Until it has found enough satellites, its sentences are mostly empty commas. Once it knows where it is, it’s said to have a fix.\n\n`readline()` reads up to the end of a line. `timeout=1000` lets a read wait up to a second for a character to come.',
            code: EL3_GPS + `for i in range(4):
    print(gps.readline())` },
          { t: 'learn', h: 'Reading a sentence',
            md: 'Each sentence is a name after a `$`, then fields separated by commas, then `*` and a checksum. The practice GPS sends two each second, and a real one several more, which a program skips the same way. `$GPRMC` is the recommended minimum: the time, `A` for a fix or `V` for not yet, the latitude and longitude, the speed in knots, and more. `$GPGGA` adds the satellites and the height.\n\n`decode()` turns bytes into a string, `strip()` takes off the line ending, and `split(",")` makes a list of the fields. A latitude of `5128.66113` is 51 degrees and 28.66113 minutes. This GPS sets off from Greenwich, where longitude is 0.',
            code: EL3_GPS + `while True:
    line = gps.readline()
    if not line:
        continue
    fields = line.decode().strip().split(",")
    if fields[0] == "$GPRMC":
        if fields[2] == "A":
            print("Time", fields[1])
            print("Lat", fields[3], fields[4])
            print("Long", fields[5], fields[6])
            print("Knots", fields[7])
            break` },
          { t: 'blank', q: 'Turn a sentence into a list of its fields', code: `fields = line.decode().split(___)`, gaps: ['","'],
            opts: ['","', '" "', '"$"', '"*"'],
            why: 'The fields of an NMEA sentence are separated by commas, so `split(",")` gives one item for each.' },
          { t: 'learn', h: 'Lines in pieces', oops: true,
            md: 'Leave the timeout out, and it’s 0. Then `readline()` takes what has arrived so far, and gives up as soon as it catches up with the GPS, which is only part of the way through its line. A loop that reads often gets each sentence in pieces.\n\nThe cure is the timeout. Without one, a program has to put the pieces together itself.',
            code: `from machine import Pin, UART
import time

gps = UART(0, baudrate=9600, tx=Pin(0),
           rx=Pin(1))
for i in range(6):
    line = gps.readline()
    while not line:
        line = gps.readline()
    print(line)
    time.sleep_ms(5)` },
          { t: 'learn', h: 'The wrong speed', oops: true,
            md: 'If the two ends don’t agree on the baud rate, every character is misread, and what arrives is nonsense. Trying to `decode()` it stops with `UnicodeError`, because those bytes aren’t text at all. On the practice board each character turns into one wrong byte, though the ends of lines come through.\n\nWithout a `baudrate`, a UART starts at 115200. The GPS talks at 9600.',
            code: `from machine import Pin, UART

gps = UART(0, tx=Pin(0), rx=Pin(1),
           timeout=1000)
line = gps.readline()
print(line)
print(line.decode())` },
          { t: 'learn', h: 'SPI, in outline',
            md: 'One more bus is worth knowing by sight. SPI, the serial peripheral interface, has a clock wire, a wire for data out and one for data back, labelled MOSI and MISO, and a chip select wire for each part, which the Pico pulls low to choose who it’s talking to.\n\nWith its own clock and no addresses, SPI is fast: millions of bits a second. SD cards and colour screens use it. MicroPython has `machine.SPI`, and drivers for most parts, as it had for the display.\n\nI2C: two wires, many parts, addresses. UART: a wire each way, one partner, an agreed speed. SPI: four wires or more, and the fastest of the three.' },
          { t: 'choice', q: 'A colour screen needs a lot of data, quickly. Which bus would you expect it to use?',
            opts: ['SPI, which has its own clock and runs fastest', 'UART, since it needs no clock wire at all', 'I2C, because it can share its two wires', 'None: a screen needs a pin for every dot'], a: 0,
            why: 'SPI is the fast one, which is why screens and SD cards use it. I2C suits small sensors, and a UART suits one partner sending lines of text.' },
          { t: 'code', q: 'Send `ping` and a newline round the loopback wire on UART1. Wait 10 ms, then read what came back, and print it as a string with the line ending stripped off.',
            starter: EL3_LOOP, expect: 'ping',
            must: [[/\.write\s*\(/, 'Send it with `uart.write()`.'], [/\.read(line)?\s*\(/, 'Print what `uart.read()` gives back, not the word itself.']],
            hint: '`uart.write("ping\\n")`, `time.sleep_ms(10)`, then `print(uart.read().decode().strip())`.',
            sol: EL3_LOOP + `uart.write("ping\\n")
time.sleep_ms(10)
print(uart.read().decode().strip())` },
          { t: 'code', q: 'Print the fix field of the first five `$GPRMC` sentences the GPS sends: `V` while it’s still looking, and `A` once it has a fix.',
            starter: EL3_GPS,
            hint: 'Count to five with a `while` loop. Read a line, skip it `if not line`, split it into `fields`, and `if fields[0] == "$GPRMC":` print `fields[2]` and add one to the count.',
            sol: EL3_GPS + `count = 0
while count < 5:
    line = gps.readline()
    if not line:
        continue
    fields = line.decode().strip().split(",")
    if fields[0] == "$GPRMC":
        print(fields[2])
        count += 1` }
        ]
      },
      {
        id: 'el11l2', title: 'Lights with an address', blurb: 'A strip of LEDs on one pin, with neopixel',
        steps: [
          { t: 'learn', h: 'Every LED a chip',
            md: 'An addressable LED has a tiny chip of its own inside, beside a red, a green and a blue LED, so a whole strip of them can hang off one pin. The Pico sends a stream of bits. The first LED keeps the first 24, eight each for green, red and blue, and passes the rest along to the next, which does the same.\n\nThe common kind is the WS2812 and its relatives, sold as NeoPixels and under other names. A stick of eight costs about £5.40. The practice board has one on GP22.\n\nMicroPython’s own `neopixel` module drives them, and on a Pico it’s built in.',
            code: EL3_NP + `np[0] = (40, 0, 0)
np.write()` },
          { t: 'learn', h: 'Three numbers for a colour',
            md: 'Each LED takes its colour as three numbers from 0 to 255: red, green and blue, in that order. They mix as light mixes: red and green make yellow, and all three make white.\n\n255 is dazzling, and uses the most current. Indoors, 20 to 40 is plenty. `np[i]` reads a colour back, too.',
            code: EL3_NP + `np[0] = (40, 0, 0)
np[1] = (0, 40, 0)
np[2] = (0, 0, 40)
np[3] = (40, 40, 0)
np[4] = (40, 40, 40)
np.write()
print(np[3])` },
          { t: 'choice', q: 'What colour is `(0, 30, 30)`?',
            opts: ['Cyan, a mix of green and blue', 'Purple, a mix of red and blue', 'Yellow, a mix of red and green', 'A dim white, as two parts are on'], a: 0,
            why: 'The numbers are red, green and blue. No red, with green and blue equal, gives cyan.' },
          { t: 'learn', h: 'Nothing until write()',
            md: 'Setting `np[i]` only changes a list of colours in the Pico’s memory, as drawing on the display did. `write()` sends the whole list down the wire. `fill()` sets every LED at once, and `len(np)` says how many there are.',
            code: EL3_NP + `np.fill((0, 0, 30))
np.write()
time.sleep(1)
np.fill((0, 0, 0))
np.write()` },
          { t: 'spot', q: 'This should light the whole strip green, but it stays dark. Which line has something missing after it?',
            code: `np = NeoPixel(Pin(22), 8)\nfor i in range(len(np)):\n    np[i] = (0, 30, 0)\ntime.sleep(1)`, a: 3,
            why: 'The colours are only in memory. `np.write()`, after the loop and not indented, sends them to the strip.' },
          { t: 'learn', h: 'A bar of light',
            md: 'A strip makes a good gauge. Light the first few LEDs, as many as a reading says, and leave the rest dark. The knob reads 0 to 65535, so `reading * 9 // 65536` gives a count from 0 to 8.',
            code: `from machine import Pin, ADC
from neopixel import NeoPixel
import time

np = NeoPixel(Pin(22), 8)
knob = ADC(27)
while True:
    n = knob.read_u16() * 9 // 65536
    for i in range(8):
        if i < n:
            np[i] = (0, 30, 0)
        else:
            np[i] = (0, 0, 0)
    np.write()
    time.sleep(0.1)` },
          { t: 'learn', h: 'Power, and 5 volts',
            md: 'Each LED can draw up to about 60 mA at full white, by Adafruit’s reckoning, and nearer 20 mA in everyday use. Eight at full white is nearly half an amp, more than the Pico’s 3V3 pin should give. So a strip runs from 5 volts: VBUS for a short one, or a supply of its own for a long one, with its ground joined to the Pico’s.\n\nThat brings back the last unit. On 5 V, a WS2812 may want more than 3.3 V before it’s sure a bit is a 1. A Pico’s signal often works anyway. When the colours come out wrong or flicker, a level shifter such as the 74AHCT125 makes the data 5 V.' },
          { t: 'type', q: 'Eight LEDs at full white take about 60 mA each. How many milliamps is that in all?', answers: ['480', '480 mA', '480mA'],
            why: '8 × 60 is 480 mA, nearly half an amp. At 30 out of 255 they take far less.' },
          { t: 'code', q: 'Light pixel 0 red, pixel 1 green and pixel 2 blue, each at 40, and leave the rest off.',
            starter: EL3_NP,
            hint: '`np[0] = (40, 0, 0)`, `np[1] = (0, 40, 0)` and `np[2] = (0, 0, 40)`, then `np.write()`.',
            sol: EL3_NP + `np[0] = (40, 0, 0)
np[1] = (0, 40, 0)
np[2] = (0, 0, 40)
np.write()` },
          { t: 'code', q: 'A light that runs along the strip: one red pixel at 40, moving on one place every 0.1 s, from 0 to 7 and round again, for ever.',
            setup: { secs: 3 }, starter: EL3_NP,
            hint: 'In `while True:`, `for i in range(8):` with `np.fill((0, 0, 0))`, `np[i] = (40, 0, 0)`, `np.write()` and `time.sleep(0.1)`.',
            sol: EL3_NP + `while True:
    for i in range(8):
        np.fill((0, 0, 0))
        np[i] = (40, 0, 0)
        np.write()
        time.sleep(0.1)` }
        ]
      },
      {
        id: 'el11l3', title: 'Build: a speedometer', blurb: 'Three stages: the speed, in miles an hour, and in lights', build: true,
        steps: [
          { t: 'learn', h: 'Lights for a bike',
            md: 'A GPS knows how fast it’s moving. This build turns that into lights on a bike’s handlebars: the faster you go, the more of the strip lights up.\n\nThe practice GPS has its fix at 3 seconds, and its rider speeds up from a standstill to about 15 miles an hour. This build has three stages, and your code carries over.',
            code: EL3_SPEED0 + `np.fill((0, 30, 0))
np.write()
print(gps.readline())` },
          { t: 'code', q: 'Stage 1. Read the GPS’s sentences for ever. Each time a `$GPRMC` sentence has a fix, print its speed in knots as a number.',
            starter: EL3_SPEED0,
            nudge: 'Skip empty reads and other sentences. What’s left is a list of fields, and the speed is one of them.',
            hint: 'In `while True:`, read a line, `continue` if it’s empty, and split it into `fields`. `continue` unless `fields[0] == "$GPRMC"`. Then `if fields[2] == "A":`, `knots = float(fields[7])` and `print(knots)`.',
            sol: EL3_SPEED1 },
          { t: 'code', carry: true, near: 0.1, q: 'Stage 2. A knot is 1.15078 miles an hour. Print the speed in miles an hour instead, rounded to 1 decimal place, as in `4.0 mph`.',
            starter: EL3_SPEED1,
            nudge: 'One multiplication, and a different print.',
            hint: 'In place of `print(knots)`: `mph = knots * 1.15078` and `print(round(mph, 1), "mph")`.',
            sol: EL3_SPEED2 },
          { t: 'code', carry: true, near: 0.1, q: 'Stage 3. Show it on the strip: light one pixel for every 2 mph, `int(mph // 2)` of them but never more than 8, in green at 30, and the rest off. Keep printing.',
            starter: EL3_SPEED2,
            nudge: 'Work out how many to light, then go along the strip deciding each one. Send them all at the end.',
            hint: 'After the print: `lit = min(8, int(mph // 2))`, then `for i in range(8):` set `np[i]` to `(0, 30, 0)` if `i < lit`, else `(0, 0, 0)`. Then `np.write()`.',
            sol: EL3_SPEED3,
            why: 'A sentence from the sky, read over a serial line, picked apart into fields, and shown in lights. Next, a gadget that runs on its own batteries, and a tidier way to organise its program.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'el12', title: 'A gadget on its own',
    lessons: [
      {
        id: 'el12l1', title: 'Batteries and regulators', blurb: 'Power away from the USB lead, and how long it lasts',
        steps: [
          { t: 'learn', h: 'Off the lead',
            md: 'Away from a computer, a Pico runs from batteries joined to VSYS, pin 39, and a GND pin. VSYS takes anything from about 1.8 to 5.5 volts, and a regulator on the Pico makes the steady 3.3 volts its chip needs.\n\nThree AA cells in a holder give about 4.5 volts when they’re new. A single lithium cell gives about 3.7, and 4.2 when fully charged. Never more than 5.5 volts on VSYS.\n\nIf the USB lead might be plugged in as well, put a Schottky diode in the battery’s lead, so that neither supply pushes current into the other.' },
          { t: 'choice', q: 'Which of these suits VSYS on its own, with no other parts?',
            opts: ['Three AA cells in a holder, about 4.5 V', 'A 9 V battery, for a longer life', 'Four new alkaline AA cells, about 6 V', 'The 12 V supply that the lamp uses'], a: 0,
            why: 'VSYS takes up to 5.5 volts. Three AA cells fit, and so does a single lithium cell. 6, 9 and 12 volts are all too much.' },
          { t: 'learn', h: 'Two kinds of regulator',
            md: 'A regulator turns whatever it’s given into a steady voltage. A linear regulator does it by burning off the difference as heat: the voltage it drops, times the current. From 9 V down to 5 V at 0.2 A, that’s 0.8 W, and a hot regulator, and the battery pays for every bit of it.\n\nA switching regulator chops the supply up and smooths it again, often wasting only a tenth or so. The Pico’s own is a switching one, a buck-boost: it steps down from above 3.3 volts, and up from below.',
            code: `vin = 9
vout = 5
amps = 0.2
print(round((vin - vout) * amps, 2), "W lost")
print(round(vout / vin * 100), "% used")` },
          { t: 'type', q: 'A linear regulator makes 5 V from 12 V, for 0.1 A. How many watts become heat?', answers: ['0.7', '0.7 W', '0.7W', '.7'],
            why: 'It drops 12 − 5 = 7 volts at 0.1 A: 7 × 0.1 is 0.7 W, all of it heat.' },
          { t: 'learn', h: 'How long it lasts',
            md: 'A battery’s capacity is in milliamp-hours, mAh: so many milliamps for so many hours. Divide it by the current, and you have the hours. A real battery gives less than its label as it ages and in the cold, so planners keep back a share, here a fifth.\n\nA Pico running a program takes about 20 mA, by others’ measurements. An alkaline AA holds roughly 2,000 to 3,000 mAh at small currents. Three in a row give more volts, but the same mAh.',
            code: `capacity = 2000   # mAh
current = 20      # mA
hours = capacity / current * 0.8
print(round(hours), "hours")
print(round(hours / 24, 1), "days")` },
          { t: 'learn', h: 'The average current',
            md: 'Most gadgets don’t draw the same all the time. Something that’s on for a tenth of the time adds a tenth of its current. The average is what sets how long the battery lasts.',
            code: `pico = 20       # mA, all the time
strip = 100     # mA, while it's lit
share = 0.1     # lit a tenth of the time
average = pico + strip * share
print(average, "mA")
print(round(2000 / average * 0.8), "hours")` },
          { t: 'spot', q: 'This should say how many hours a 2,000 mAh battery lasts at 25 mA. Which line is wrong?',
            code: `capacity = 2000\ncurrent = 25\nhours = current / capacity * 0.8\nprint(round(hours), "hours")`, a: 3,
            why: 'It’s the capacity divided by the current: `hours = capacity / current * 0.8`. The other way round gives a tiny number.' },
          { t: 'learn', h: 'Watching it run down',
            md: 'As a battery empties, its voltage falls. Three alkaline AA cells start at about 4.5 V, and fall towards 3 V as they empty. `ADC(29)` reads VSYS, so a gadget can warn before it stops.\n\nOn the practice board, for the rest of this unit, the Pico runs from three AA cells that empty unusually fast: in ten seconds.',
            setup: EL3_DRAIN,
            code: `from machine import ADC
import time

vsys = ADC(29)
for i in range(5):
    volts = vsys.read_u16() * 3.3 / 65535 * 3
    print(i * 2, "s:", round(volts, 2), "V")
    time.sleep(2)` },
          { t: 'code', q: 'A gadget takes `ma` mA on average from a 2,000 mAh battery. Keeping back a fifth, print how many hours it lasts, as a whole number, followed by `hours`.',
            starter: `ma = 25\n`, expect: '64 hours',
            vary: { name: 'ma', cases: [['40', '40 hours'], ['16', '100 hours']] },
            hint: '`print(round(2000 / ma * 0.8), "hours")`.',
            sol: `ma = 25
hours = 2000 / ma * 0.8
print(round(hours), "hours")` },
          { t: 'code', q: 'Warn before the batteries run out. Every half second, read VSYS, and light the red LED while it’s below 3.8 V.',
            setup: EL3_DRAIN, tol: 0.1,
            starter: `from machine import Pin, ADC\nimport time\n\n`,
            hint: '`vsys = ADC(29)` and `red = Pin(15, Pin.OUT)`. In `while True:`, `volts = vsys.read_u16() * 3.3 / 65535 * 3`, then `red.value(volts < 3.8)` and `time.sleep(0.5)`.',
            sol: `from machine import Pin, ADC
import time

vsys = ADC(29)
red = Pin(15, Pin.OUT)
while True:
    volts = vsys.read_u16() * 3.3 / 65535 * 3
    red.value(volts < 3.8)
    time.sleep(0.5)` }
        ]
      },
      {
        id: 'el12l2', title: 'Programs with states', blurb: 'A gadget with modes, kept readable',
        steps: [
          { t: 'learn', h: 'Modes', fig: 'el-states',
            md: 'A bike light has modes: off, on and flashing, and one button moves it from each to the next. Programs like that get tangled when they keep a variable for everything, `on`, `flashing`, `was_on`, and every `if` has to look at all of them.\n\nThe tidy way is a state machine. One variable, `state`, says which mode the gadget is in. Events, such as a press, move it from one state to another, and each state says what the gadget does while it’s in it.' },
          { t: 'learn', h: 'One variable',
            md: 'Here `state` is `"OFF"` or `"ON"`, and each press swaps it. `was` holds the button’s last reading, so that a press counts once, at the moment it goes down. The lamp just does what the state says. On the practice board the button is pressed at 1, 3 and 5 seconds.',
            setup: { press: [[1, 1.3], [3, 3.3], [5, 5.3]], secs: 7 },
            code: EL3_LAMP_BTN + `state = "OFF"
was = 1
while True:
    b = button.value()
    if b == 0 and was == 1:
        if state == "OFF":
            state = "ON"
        else:
            state = "OFF"
        print(state)
    was = b
    lamp.value(state == "ON")
    time.sleep_ms(10)` },
          { t: 'choice', q: 'In a state machine, what moves the gadget from one state to the next?',
            opts: ['An event, such as a press or a time running out', 'Each pass of the loop, always in the same order', 'A separate variable for every state it could be in', 'The `print()` that says which state it is in'], a: 0,
            why: 'States change only when something happens. The rest of the time, the state just decides what the outputs do.' },
          { t: 'learn', h: 'Acting on the state',
            md: 'Keep two jobs apart. First, events change the state. Then, every time round, the state decides what the outputs do. A flashing state keeps time by the clock, as in Level 2, so that nothing waits.',
            setup: { press: [[1, 1.3], [3, 3.3], [5, 5.3]], secs: 7 },
            code: EL3_LAMP_BTN + `state = "OFF"
was = 1
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    b = button.value()
    if b == 0 and was == 1:
        if state == "OFF":
            state = "ON"
        elif state == "ON":
            state = "FLASH"
        else:
            state = "OFF"
    was = b
    if state == "OFF":
        lamp.off()
    elif state == "ON":
        lamp.on()
    elif time.ticks_diff(now, last) >= 250:
        lamp.toggle()
        last = now
    time.sleep_ms(10)` },
          { t: 'learn', h: 'A table of next states',
            md: 'When each press always leads to the same next state, a dictionary can hold the order. `NEXT[state]` looks up where to go, and adding a mode is one more entry.',
            code: `NEXT = {"OFF": "ON", "ON": "FLASH",
        "FLASH": "OFF"}
state = "OFF"
for press in range(4):
    state = NEXT[state]
    print(state)` },
          { t: 'order', q: 'Put the lines in order: a light with two states, moved on three times.',
            lines: ['NEXT = {"OFF": "ON", "ON": "OFF"}', 'state = "OFF"', 'for press in range(3):', '    state = NEXT[state]', '    print(state)'],
            out: 'ON\nOFF\nON',
            why: 'The table and the starting state come first. Each time round, the state moves on, and then it’s printed.' },
          { t: 'learn', h: 'Time as an event',
            md: 'A state can end by itself. Note the time when it begins, and when enough has gone by, move on. This lamp comes on at a press, and goes off by itself 2 seconds later. It’s the stair light again, written as states.',
            setup: { press: [[1, 1.3], [5, 5.3]], secs: 8 },
            code: EL3_LAMP_BTN + `state = "OFF"
while True:
    now = time.ticks_ms()
    if state == "OFF":
        lamp.off()
        if button.value() == 0:
            state = "ON"
            since = now
    elif state == "ON":
        lamp.on()
        gone = time.ticks_diff(now, since)
        if gone >= 2000:
            state = "OFF"
    time.sleep_ms(10)` },
          { t: 'spot', q: 'This lamp should stay on for 2 seconds after a press, but it stops with a `NameError` the moment the button is pressed. Which line has something missing after it?',
            code: `if state == "OFF":\n    if button.value() == 0:\n        state = "ON"\nelif state == "ON":\n    gone = time.ticks_diff(now, since)\n    if gone >= 2000:\n        state = "OFF"`, a: 3,
            why: 'Going into a state is the moment to note the time: `since = now`, straight after `state = "ON"`. Without it, `since` doesn’t exist when the `ON` state asks how long it has been.' },
          { t: 'code', q: 'Give the lamp three states, moved on by each press: `OFF`, then `DIM` at a duty of 16384, then `BRIGHT` at 65535, then `OFF` again. Drive it with PWM at 1,000 Hz.',
            setup: EL3_TAPS3, tol: 0.06,
            starter: `from machine import Pin, PWM\nimport time\n\nlamp = PWM(Pin(21), freq=1000)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\n`,
            hint: 'Make `NEXT = {"OFF": "DIM", "DIM": "BRIGHT", "BRIGHT": "OFF"}` and a second dictionary from each state to its duty. In the loop, move on to `NEXT[state]` when the button goes down, then `lamp.duty_u16()` with the state’s duty, and `time.sleep_ms(10)`.',
            sol: `from machine import Pin, PWM
import time

lamp = PWM(Pin(21), freq=1000)
button = Pin(16, Pin.IN, Pin.PULL_UP)
NEXT = {"OFF": "DIM", "DIM": "BRIGHT",
        "BRIGHT": "OFF"}
LEVEL = {"OFF": 0, "DIM": 16384,
         "BRIGHT": 65535}
state = "OFF"
was = 1
while True:
    b = button.value()
    if b == 0 and was == 1:
        state = NEXT[state]
    was = b
    lamp.duty_u16(LEVEL[state])
    time.sleep_ms(10)` },
          { t: 'code', q: 'A crossing, as states. It starts `GREEN`. A press makes it `AMBER` for 1 second, then `RED` for 3 seconds, then `GREEN` again. Presses when it isn’t green do nothing. Light the LED that matches the state.',
            setup: { press: [[1, 1.3], [3, 3.3], [6, 6.3]], secs: 10 }, tol: 0.06,
            starter: `from machine import Pin\nimport time\n\nred = Pin(15, Pin.OUT)\namber = Pin(14, Pin.OUT)\ngreen = Pin(13, Pin.OUT)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\n`,
            must: [[/state\s*=/, 'Keep the crossing’s mode in a variable called `state`.']],
            hint: 'Start with `state = "GREEN"` and `since = time.ticks_ms()`. In the loop, work out `gone` from `since`. `GREEN` and a press: `AMBER`. `AMBER` and 1000 ms gone: `RED`. `RED` and 3000 ms gone: `GREEN`. Set `since = now` at each change. Then `green.value(state == "GREEN")`, and the same for the other two.',
            sol: `from machine import Pin
import time

red = Pin(15, Pin.OUT)
amber = Pin(14, Pin.OUT)
green = Pin(13, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
state = "GREEN"
since = time.ticks_ms()
while True:
    now = time.ticks_ms()
    gone = time.ticks_diff(now, since)
    pressed = button.value() == 0
    if state == "GREEN" and pressed:
        state = "AMBER"
        since = now
    elif state == "AMBER" and gone >= 1000:
        state = "RED"
        since = now
    elif state == "RED" and gone >= 3000:
        state = "GREEN"
        since = now
    green.value(state == "GREEN")
    amber.value(state == "AMBER")
    red.value(state == "RED")
    time.sleep_ms(10)` }
        ]
      },
      {
        id: 'el12l3', title: 'Build: a bike light', blurb: 'Three stages: modes, flashing, and a battery that runs down', build: true,
        steps: [
          { t: 'learn', h: 'A rear light',
            md: 'A rear bike light: the strip lit red, a button for its modes, and three AA cells that will one day run down. Its program is a state machine.\n\nOn the practice board the button is pressed at 1, 3 and 8 seconds, and the cells drain from 4.5 to 3.3 volts over ten seconds. This build has three stages, and your code carries over.',
            setup: EL3_BIKE,
            code: EL3_BIKE0 + `np.fill((40, 0, 0))
np.write()` },
          { t: 'code', setup: EL3_BIKE, tol: 0.06, q: 'Stage 1. Two states, `OFF` and `ON`, swapped at each press, kept in `state`. In `ON` the whole strip is red at 40, and in `OFF` it’s dark. Check the button a hundred times a second.',
            starter: EL3_BIKE0,
            must: [[/state\s*=/, 'Keep the light’s mode in a variable called `state`.']],
            nudge: 'Two jobs each time round: a press changes the state, then the state decides the colour.',
            hint: '`NEXT = {"OFF": "ON", "ON": "OFF"}`, `state = "OFF"` and `was = 1`. In the loop, read the button into `b`; `if b == 0 and was == 1:` then `state = NEXT[state]`; `was = b`. Then fill the strip red or dark by the state, `np.write()` and `time.sleep_ms(10)`.',
            sol: EL3_BIKE1 },
          { t: 'code', carry: true, setup: EL3_BIKE, tol: 0.06, q: 'Stage 2. Add a third state, `FLASH`, after `ON` and before `OFF`. In it the strip is red at 40 while `time.ticks_ms() % 500` is under 250, and dark otherwise.',
            starter: EL3_BIKE1,
            nudge: 'One more entry in the table, and one more case in the part that sets the colour.',
            hint: 'Make `NEXT` go `OFF` to `ON` to `FLASH` to `OFF`. At the top of the loop, `t = time.ticks_ms()`. Then `elif state == "FLASH" and t % 500 < 250:` fills it red too.',
            sol: EL3_BIKE2 },
          { t: 'code', carry: true, setup: EL3_BIKE, tol: 0.06, q: 'Stage 3. Save the battery. Read VSYS through `ADC(29)` every time round. Below 3.8 V, any state but `OFF` becomes `LOW`, in which only pixels 3 and 4 are red, flashing as in `FLASH`. A press in `LOW` switches the light `OFF`.',
            starter: EL3_BIKE2,
            must: [[/ADC\s*\(\s*(29|3)\s*\)/, 'Read the battery with `ADC(29)`.']],
            nudge: 'The battery is one more event, checked after the button. `LOW` needs an entry in the table, and a case of its own for the colours.',
            hint: '`vsys = ADC(29)` before the loop, and `"LOW": "OFF"` in `NEXT`. In the loop, `volts = vsys.read_u16() * 3.3 / 65535 * 3`, and after the press, `if volts < 3.8 and state != "OFF":` then `state = "LOW"`. Start the colours with `np.fill((0, 0, 0))`, and for `LOW` while `t % 500 < 250`, set `np[3]` and `np[4]` red.',
            sol: EL3_BIKE3,
            why: 'That completes Level 3. A light with modes in one tidy state machine, a strip on one pin, and a battery it keeps an eye on: a gadget that could leave the bench. Level 4 connects the Pico to Wi-Fi, gives it files to remember things in, and makes its batteries last.' }
        ]
      }
    ]
  }
);
