/* Electronics, Level 1: electricity in a circuit, then a Raspberry Pi Pico programmed in MicroPython.
   The learner's code runs in the Python engine with a practice Pico's `machine`, `time` and `random` in front (src/core/12-micropython.js):
   sleeping moves a pretend clock on, every change to a pin is recorded with its time, and the board is drawn and played back.
   The practice board (lang 'mpy'): LEDs green GP13, amber GP14, red GP15 (each through a resistor to ground), the Pico's own LED ("LED",
   or GP25 as on an original Pico), a button from GP16 to ground, a buzzer on GP18, a light sensor on GP26 and a knob on GP27.
   A step's `setup` scripts the inputs: { press: [[from, to] seconds], bounce, light, knob (a number, or [[seconds, reading]]), secs }.
   Unless it says otherwise the button is pressed from 2 to 3 s, the light falls from 52000 to 6000 and the knob turns from 0 to 65535
   over 10 s, and the board stops the program after 10 s, as Thonny's Stop button would.
   Tasks with `expect` are judged on what they print, like Python's. The rest are judged against the model answer: what it printed, and
   which part was on when (`tol` seconds either side of each change, `duty` for PWM brightness, `near` for numbers in the output).
   Unit 1 is plain Python, so its numbers print the same on a real Pico, where decimals are kept to about seven figures, because they are rounded.
   Lesson ids: el1l1 and on. */
var EL_LIGHTS = `from machine import Pin
import time

red = Pin(15, Pin.OUT)
amber = Pin(14, Pin.OUT)
green = Pin(13, Pin.OUT)
`;
var EL_TL1 = EL_LIGHTS + `
red.on()
time.sleep(3)
amber.on()
time.sleep(1)
`;
var EL_TL2 = EL_TL1 + `red.off()
amber.off()
green.on()
time.sleep(3)
green.off()
amber.on()
time.sleep(1)
`;
var EL_TL3 = EL_LIGHTS + `
while True:
    red.on()
    time.sleep(3)
    amber.on()
    time.sleep(1)
    red.off()
    amber.off()
    green.on()
    time.sleep(3)
    green.off()
    amber.on()
    time.sleep(1)
    amber.off()
`;
var EL_GAME = { press: [[1.45, 1.7], [3.6, 3.8], [6.1, 6.3]], secs: 8 };
var EL_RG1 = `from machine import Pin
import time
import random

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)

time.sleep_ms(random.randint(1000, 3000))
led.on()
start = time.ticks_ms()
`;
var EL_RG2 = EL_RG1 + `
while button.value() == 1:
    pass
pressed = time.ticks_ms()
ms = time.ticks_diff(pressed, start)
led.off()
print("Reaction:", ms, "ms")
`;
var EL_RG3 = `from machine import Pin
import time
import random

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)

times = []
for turn in range(3):
    time.sleep_ms(random.randint(1000, 3000))
    led.on()
    start = time.ticks_ms()
    while button.value() == 1:
        pass
    pressed = time.ticks_ms()
    ms = time.ticks_diff(pressed, start)
    led.off()
    print("Reaction:", ms, "ms")
    times.append(ms)
print("Best:", min(times), "ms")
`;
var EL_NL1 = `from machine import Pin, ADC
import time

light = ADC(26)
while True:
    reading = light.read_u16()
    print(reading)
    time.sleep(0.5)
`;
var EL_NL2 = `from machine import Pin, ADC
import time

light = ADC(26)
led = Pin(15, Pin.OUT)
while True:
    reading = light.read_u16()
    print(reading)
    if reading < 20000:
        led.on()
    else:
        led.off()
    time.sleep(0.5)
`;
var EL_NL3 = `from machine import Pin, ADC, PWM
import time

light = ADC(26)
led = PWM(Pin(15), freq=1000)
while True:
    reading = light.read_u16()
    print(reading)
    led.duty_u16(65535 - reading)
    time.sleep(0.5)
`;
var EL_PRESSES = { bounce: true, press: [[1, 1.5], [3, 3.4], [5, 6]], secs: 7 };
var COURSE_EL = {
  id: 'el', lang: 'mpy', name: 'Electronics', file: 'main.py', main: 'main.py',
  says: 'Circuits, LEDs and sensors, with a Pico to run them',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'el1', title: 'Electricity in a circuit',
      lessons: [
        {
          id: 'el1l1', title: 'A complete circuit', blurb: 'Voltage, current and resistance',
          steps: [
            { t: 'learn', h: 'Round in a loop', fig: 'el-circuit',
              md: 'Electricity only flows round a complete loop, called a circuit. It leaves one side of the supply, goes through each part in turn, and comes back to the other side.\n\nBreak the loop anywhere and the flow stops everywhere at once. That’s all a switch does: it opens a gap in the loop, and closes it again.' },
            { t: 'choice', q: 'A torch has a battery, a switch and a bulb in one loop. What happens when the switch is opened?',
              opts: ['The loop is broken, and nothing flows anywhere', 'Only the bulb stops, and the battery keeps flowing', 'The current flows backwards round the loop', 'The bulb dims slowly over a minute'], a: 0,
              why: 'A circuit is one loop. A gap anywhere in it stops the flow everywhere, which is why one switch can turn the whole thing off.' },
            { t: 'learn', h: 'Three words for it',
              md: 'Voltage is the push that drives electricity round the loop. It’s measured in volts, `V`. A Pico works at 3.3 volts.\n\nCurrent is how much flows past a point each second. It’s measured in amps, `A`. The currents in this course are tiny, so they’re given in milliamps, `mA`: thousandths of an amp.\n\nResistance is how hard a part makes it for current to flow. It’s measured in ohms, written `Ω`.\n\nThis course does its sums in Python. Here are two of those numbers, with their units.',
              code: `volts = 3.3
amps = 0.004
print(volts, "V")
print(amps * 1000, "mA")` },
            { t: 'type', q: 'What is current measured in?', answers: ['amps', 'amp', 'amperes', 'ampere', 'A', 'milliamps'],
              why: 'Amps for current, volts for voltage, ohms for resistance. Small currents are given in milliamps.' },
            { t: 'learn', h: 'Thousands and thousandths',
              md: 'Two prefixes turn up all the time. Milli means a thousandth, so 4 mA is 0.004 A. Kilo means a thousand, so 1 kΩ is 1,000 Ω.\n\nTo turn amps into milliamps, multiply by 1,000. `round()` gives a whole number, which reads better than a long decimal.',
              code: `amps = 0.025
print(round(amps * 1000), "mA")

kilohms = 4.7
print(round(kilohms * 1000), "ohms")` },
            { t: 'blank', q: 'Turn kilohms into ohms', code: `kilohms = 2.2\nohms = kilohms * ___\nprint(round(ohms))`, gaps: ['1000'],
              opts: ['1000', '100', '0.001', '60'],
              why: 'Kilo means a thousand, so 2.2 kΩ is 2,200 Ω.' },
            { t: 'learn', h: 'Safe, and staying safe',
              md: 'Everything in this level runs at 3.3 volts with a few milliamps: about as much as a small LED needs. You can touch any of it. Later levels use 5 and 12 volts as well, and nothing higher.\n\nMains electricity, from the sockets in the wall, is 230 volts in the UK. It can kill, and none of this course goes near it. Never open anything that plugs into the wall, and never connect a project to it.\n\nOne mistake to know about even at 3.3 volts: a short circuit. A wire straight from one side of the supply to the other, with nothing in between, lets far too much current flow, and things get hot.' },
            { t: 'choice', q: 'Which of these is a project in this course allowed to use?',
              opts: ['A Pico powered from a computer’s USB port', 'A lamp plugged into a wall socket', 'The wires inside an old phone charger', 'A wire straight from 3.3 V to ground'], a: 0,
              why: 'USB from a computer gives the Pico a safe, low voltage. Mains is never part of a project, and a wire from one side of the supply straight to the other is a short circuit.' },
            { t: 'code', q: 'A circuit draws 0.012 A. Print the current in milliamps as a whole number, followed by `mA`.',
              starter: `amps = 0.012\n`, expect: '12 mA',
              vary: { name: 'amps', cases: [['0.004', '4 mA'], ['0.025', '25 mA']] },
              hint: 'Multiply by 1000 and round it: `print(round(amps * 1000), "mA")`.',
              sol: `amps = 0.012
print(round(amps * 1000), "mA")` }
          ]
        },
        {
          id: 'el1l2', title: 'Ohm’s law', blurb: 'One rule ties the three together',
          steps: [
            { t: 'learn', h: 'Volts, amps and ohms',
              md: 'Ohm’s law links the three: the voltage across a part is the current through it times its resistance.\n\n`V = I × R`\n\n`I` stands for current. Here, 0.01 A through 330 Ω needs 3.3 V, which is just what a Pico’s pin gives.',
              code: `current = 0.01      # amps
resistance = 330    # ohms
volts = current * resistance
print(round(volts, 2), "V")` },
            { t: 'learn', h: 'Turned round',
              md: 'The same rule, rearranged, gives the other two:\n\n`I = V ÷ R`, the current, from the voltage and the resistance.\n\n`R = V ÷ I`, the resistance, from the voltage and the current.\n\nThe second is the one you’ll use most: you know the voltage, and you know the current you want, so you work out the resistor.',
              code: `volts = 3.3
ohms = 1000
amps = volts / ohms
print(round(amps * 1000, 1), "mA")` },
            { t: 'choice', q: 'You know the voltage across a resistor and its resistance. How do you get the current?',
              opts: ['Divide the voltage by the resistance', 'Multiply the voltage by the resistance', 'Divide the resistance by the voltage', 'Add the voltage and the resistance'], a: 0,
              why: '`I = V ÷ R`. More resistance means less current for the same push.' },
            { t: 'choice', q: 'What does this print?', code: `volts = 3.3\namps = 0.01\nprint(round(volts / amps))`, mono: true,
              opts: ['330', '0.033', '33', '3.3'], a: 0,
              why: '`R = V ÷ I`: 3.3 V divided by 0.01 A is 330 Ω.' },
            { t: 'order', q: 'Put the lines in order to work out the resistance that lets 0.005 A flow from 3.3 V',
              lines: ['volts = 3.3', 'amps = 0.005', 'ohms = volts / amps', 'print(round(ohms))'],
              out: '660',
              why: 'Both numbers have to be set before the sum that uses them, and the answer printed last.' },
            { t: 'spot', q: 'This should print the current through a 220 Ω resistor in milliamps. Which line has the wrong sum?',
              code: `volts = 3.3\nohms = 220\namps = volts * ohms\nprint(round(amps * 1000, 1), "mA")`, a: 3,
              why: 'Current is the voltage divided by the resistance: `amps = volts / ohms`.' },
            { t: 'learn', h: 'A sum you can reuse',
              md: 'A function wraps the sum up, so it can be used for any numbers. This one gives the current in milliamps for a voltage and a resistance.',
              code: `def milliamps(volts, ohms):
    return volts / ohms * 1000

print(round(milliamps(3.3, 330), 1))
print(round(milliamps(3.3, 1000), 1))` },
            { t: 'blank', q: 'Finish the function that works out a resistance', code: `def ohms_for(volts, amps):\n    return volts ___ amps`, gaps: ['/'],
              opts: ['/', '*', '+', '-'],
              why: '`R = V ÷ I`, so the voltage is divided by the current.' },
            { t: 'code', q: 'A resistor of `ohms` has 3.3 V across it. Print the current through it in milliamps, rounded to 1 decimal place, followed by `mA`.',
              starter: `ohms = 470\n`, expect: '7.0 mA',
              vary: { name: 'ohms', cases: [['220', '15.0 mA'], ['1000', '3.3 mA']] },
              hint: 'Divide 3.3 by `ohms` for amps, then times 1000: `print(round(3.3 / ohms * 1000, 1), "mA")`.',
              sol: `ohms = 470
amps = 3.3 / ohms
print(round(amps * 1000, 1), "mA")` }
          ]
        },
        {
          id: 'el1l3', title: 'An LED and its resistor', blurb: 'Why it needs one, and which one',
          steps: [
            { t: 'learn', h: 'A light that only goes one way',
              md: 'An LED is a light-emitting diode. A diode lets current through in one direction only, so an LED has a right way round.\n\nThe longer leg, the anode, goes towards the positive side. The shorter leg, the cathode, goes towards ground, the negative side. The rim of the LED is also flat on the cathode’s side. Put in backwards, it just stays dark: at 3.3 volts no harm is done.' },
            { t: 'choice', q: 'Which leg of an LED goes towards the positive side of the supply?',
              opts: ['The longer one, the anode', 'The shorter one, the cathode', 'The one by the flat edge', 'Either: an LED works both ways'], a: 0,
              why: 'Long leg to positive. The short leg, on the flat side, goes to ground.' },
            { t: 'learn', h: 'Why a resistor?',
              md: 'An LED takes a fixed share of the voltage, its forward voltage: about 2 volts for a red one, and around 3 volts for blue or white. Whatever is left over has to go somewhere.\n\nOn its own, an LED does almost nothing to limit the current, so far too much would flow: enough to burn it out, or to damage the Pico’s pin. A resistor in the same loop takes the spare voltage and holds the current down.\n\nEach of the Pico’s pins is designed to give about 4 mA as it starts up, and the chip should give no more than about 50 mA from all its pins together. A few milliamps is plenty to make an LED glow.' },
            { t: 'learn', h: 'Working out its value',
              md: 'The resistor gets whatever voltage the LED doesn’t take: 3.3 − 2.0 = 1.3 volts for a red LED. Ohm’s law turns that into a resistance, for the current you want.\n\n`R = (supply − forward voltage) ÷ current`',
              code: `supply = 3.3
forward = 2.0
amps = 0.004
ohms = (supply - forward) / amps
print(round(ohms))` },
            { t: 'type', q: 'The sum asks for 325 Ω. Resistors come in fixed values, and the nearest are 270, 330 and 390. Which do you use?', answers: ['330', '330 ohms', '330Ω', '330 Ω'],
              why: 'Always the next value up. A little more resistance means a little less current, which is the safe side. 330 Ω gives just under 4 mA.' },
            { t: 'learn', h: 'Values you can buy',
              md: 'Resistors are made in a standard series of values. The most common, the E12 series, has twelve in every factor of ten, and then the same again times ten, and so on.\n\nThey cost pennies: in the UK a pack of a hundred of one value costs two or three pounds, and a mixed kit of several hundred about £6 to £10. Coloured bands on each one give its value: 330 Ω is orange, orange, brown.\n\nThis finds the first value in the series that is at least what the sum asked for.',
              code: `e12 = [100, 120, 150, 180, 220, 270,
       330, 390, 470, 560, 680, 820]
need = 325
for r in e12:
    if r >= need:
        print(r)
        break` },
            { t: 'choice', q: 'Why choose the next resistor value up, and not the nearest one down?',
              opts: ['More resistance lets a little less current flow', 'Bigger values are always cheaper to buy', 'A smaller resistor would make the LED go out', 'The LED only works with even numbers'], a: 0,
              why: 'Rounding up keeps the current at or under what you planned, which protects the LED and the pin.' },
            { t: 'spot', q: 'This should work out the resistor for a red LED. Which line is wrong?',
              code: `supply = 3.3\nforward = 2.0\namps = 0.004\nohms = supply / amps\nprint(round(ohms))`, a: 4,
              why: 'The resistor only gets what the LED leaves over: `(supply - forward) / amps`. Without taking the forward voltage away, the answer is far too big.' },
            { t: 'code', q: 'An LED with a forward voltage of `forward` runs from 3.3 V at 0.004 A. Print the first value in the `e12` list that is at least the resistance it needs.',
              starter: `forward = 2.0\ne12 = [100, 120, 150, 180, 220, 270,\n       330, 390, 470, 560, 680, 820]\n`, expect: '330',
              vary: { name: 'forward', cases: [['1.8', '390'], ['2.2', '330'], ['3.0', '100']] },
              hint: 'Work out `need = (3.3 - forward) / 0.004`. Then loop over `e12`, and print the first value that is `>= need`, with `break` after it.',
              sol: `forward = 2.0
e12 = [100, 120, 150, 180, 220, 270,
       330, 390, 470, 560, 680, 820]
need = (3.3 - forward) / 0.004
for r in e12:
    if r >= need:
        print(r)
        break` }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'el2', title: 'The Pico and its pins',
      lessons: [
        {
          id: 'el2l1', title: 'Meet the Pico', blurb: 'Its pins, and your first light',
          steps: [
            { t: 'learn', h: 'A computer on a stick',
              md: 'The Raspberry Pi Pico is a small board built round a microcontroller: a computer on one chip that runs one program, with no screen or keyboard. It costs a few pounds. The Pico and Pico W use a chip called the RP2040, and the Pico 2 and Pico 2 W its successor, the RP2350.\n\nIt has 40 pins along its edges. Most are GPIO pins, for general-purpose input and output, numbered GP0 to GP28, with GP23 to GP25 kept for the board’s own use. A program can switch each one on or off, or read what’s connected to it. The rest supply power and ground.' },
            { t: 'learn', h: 'Two numbers for every pin', fig: 'el-pins',
              md: 'Each pin has two numbers, and it’s easy to mix them up. Its place on the board counts from 1 at the top left, by the USB socket, down that side to 20, and then up the other side to 40. Its GPIO number is what your program uses.\n\nThey don’t match, because ground pins sit between the GPIO ones. GP15 is the 20th pin, and GP16 is the 21st. When you wire something up, check the pin map, not the count.' },
            { t: 'choice', q: 'Your program uses `Pin(15)`. Which pin on the board is that?',
              opts: ['GP15, which is the 20th pin along', 'The 15th pin along the edge', 'Pin 15 on either side of the board', 'Whichever pin is free'], a: 0,
              why: 'Programs use GPIO numbers. GP15 happens to be physical pin 20, because of the ground pins on the way.' },
            { t: 'learn', h: 'High and low',
              md: 'A GPIO pin set as an output is either high, at 3.3 volts, or low, at 0 volts. In a program, high is 1 and low is 0.\n\nThat 3.3 is a limit as well. Never connect 5 volts to a GPIO pin: it can damage an original Pico, and although the Pico 2’s chip copes with it in some conditions, nothing in this course needs more than 3.3. The pin marked 3V3 gives 3.3 volts for your parts, and the GND pins are ground.' },
            { t: 'learn', h: 'The practice board',
              md: 'This course gives you a practice Pico, already wired up. It has a green LED on GP13, an amber one on GP14 and a red one on GP15, each with its own resistor to ground. A button joins GP16 to ground, a buzzer is on GP18, a light sensor on GP26 and a knob on GP27.\n\n`machine` is MicroPython’s module for the hardware. `Pin(15, Pin.OUT)` makes GP15 an output, and `on()` sets it high, so current flows through the red LED. Run it and watch the board.',
              code: `from machine import Pin

led = Pin(15, Pin.OUT)
led.on()` },
            { t: 'blank', q: 'Set GP14 up to drive the amber LED', code: `from machine import Pin\namber = Pin(14, Pin.___)\namber.on()`, gaps: ['OUT'],
              opts: ['OUT', 'IN', 'ON', 'HIGH'],
              why: '`Pin.OUT` makes the pin an output, which the program sets high or low. `Pin.IN` is for reading.' },
            { t: 'learn', h: 'The Pico’s own LED',
              md: 'Every Pico has a small green LED of its own, next to the USB socket. `Pin("LED")` reaches it on all of them.\n\nOn the original Pico and the Pico 2, it’s wired to GP25, so `Pin(25)` works too. On the Pico W and Pico 2 W it hangs off the wireless chip instead, and no GP number reaches it, but `"LED"` does. Write `"LED"` and your program works on any of them. The practice board answers to both, like an original Pico.\n\n`off()` sets a pin low, and `value()` says which it is, 1 or 0.',
              code: `from machine import Pin

led = Pin("LED", Pin.OUT)
led.on()
print(led.value())
led.off()
print(led.value())` },
            { t: 'spot', q: 'This should light the red LED, but it stays dark. Which line needs changing?',
              code: `from machine import Pin\nred = Pin(15)\nred.on()`, a: 2,
              why: 'Without `Pin.OUT`, the pin isn’t set up to drive anything, so `on()` changes nothing you can see. It needs `Pin(15, Pin.OUT)`.' },
            { t: 'type', q: 'A pin is high. What number does its `value()` give?', answers: ['1'],
              why: 'High is 1, at 3.3 volts. Low is 0, at 0 volts.' },
            { t: 'code', q: 'Light the green and amber LEDs, and leave the red one off.', starter: `from machine import Pin\n\n`,
              hint: 'Two pins, both `Pin.OUT`: `Pin(13, Pin.OUT)` for green and `Pin(14, Pin.OUT)` for amber. Then `on()` for each.',
              sol: `from machine import Pin

green = Pin(13, Pin.OUT)
amber = Pin(14, Pin.OUT)
green.on()
amber.on()` },
            { t: 'code', q: 'Switch on the Pico’s own LED, in the way that works on every Pico.', starter: `from machine import Pin\n\n`,
              must: [[/Pin\(\s*["']LED["']/, 'Use the name `"LED"`, which works on the Pico W and Pico 2 W as well.']],
              hint: '`led = Pin("LED", Pin.OUT)`, then `led.on()`.',
              sol: `from machine import Pin

led = Pin("LED", Pin.OUT)
led.on()` }
          ]
        },
        {
          id: 'el2l2', title: 'Blink, and timing', blurb: 'Wait, repeat, and keep time',
          steps: [
            { t: 'learn', h: 'Wait a moment',
              md: '`time.sleep()` waits for a number of seconds, decimals allowed. `time.sleep_ms()` waits in milliseconds, which must be a whole number.\n\nOn a real Pico the program really waits. The practice board moves its clock on instead, so a run takes no time at all, and the board then plays back what happened at the right speed.',
              code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
led.on()
time.sleep(1)
led.off()
time.sleep_ms(500)
led.on()` },
            { t: 'choice', q: 'What does `time.sleep_ms(250)` do?',
              opts: ['Waits for a quarter of a second', 'Waits for 250 seconds', 'Waits for 2.5 seconds', 'Switches the pin on for 250 ms'], a: 0,
              why: 'There are 1,000 milliseconds in a second, so 250 of them is a quarter of one.' },
            { t: 'learn', h: 'Blink for ever',
              md: 'A gadget’s program usually runs until the power goes, in a `while True:` loop. `toggle()` flips a pin: on if it was off, off if it was on.\n\nThe practice board runs a program for 10 seconds, and then stops it the way the Stop button in Thonny, a free editor many people use with a Pico, would. That stop arrives in the program as a `KeyboardInterrupt`.',
              code: `from machine import Pin
import time

led = Pin("LED", Pin.OUT)
while True:
    led.toggle()
    time.sleep(0.5)` },
            { t: 'order', q: 'Put the lines in order to blink the red LED: on for half a second, then off for half a second, for ever.',
              lines: ['red = Pin(15, Pin.OUT)', 'while True:', '    red.on()', '    time.sleep(0.5)', '    red.off()', '    time.sleep(0.5)'],
              why: 'Set the pin up once, before the loop. Inside it, each change is followed by its wait.' },
            { t: 'learn', h: 'A set number of times',
              md: 'A `for` loop blinks a set number of times and then moves on. Anything after the loop runs once it has finished.',
              code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
for i in range(3):
    led.on()
    time.sleep(0.2)
    led.off()
    time.sleep(0.2)
    print("Blink", i + 1)
print("Done")` },
            { t: 'blank', q: 'Wait for a fifth of a second', code: `import time\ntime.___(200)`, gaps: ['sleep_ms'],
              opts: ['sleep_ms', 'sleep', 'wait', 'ticks_ms'],
              why: '`sleep_ms(200)` is 200 milliseconds. `sleep(200)` would wait more than three minutes.' },
            { t: 'learn', h: 'How long has it been?',
              md: '`time.ticks_ms()` reads a clock that counts milliseconds from when the Pico started. Read it twice and the difference is how long passed in between.\n\n`time.ticks_diff(later, earlier)` does the subtraction. It also copes when the count reaches its limit and starts again from zero, which a plain minus doesn’t.',
              code: `import time

start = time.ticks_ms()
time.sleep(1.5)
gap = time.ticks_diff(time.ticks_ms(), start)
print(gap, "ms")` },
            { t: 'code', q: 'Make the Pico’s own LED beat like a heart, for ever: on 0.1 s, off 0.1 s, on 0.1 s, then off 0.7 s.', starter: `from machine import Pin\nimport time\n\n`,
              hint: 'Inside `while True:`, four changes, each followed by its `time.sleep()`: `on()` 0.1, `off()` 0.1, `on()` 0.1, `off()` 0.7.',
              sol: `from machine import Pin
import time

led = Pin("LED", Pin.OUT)
while True:
    led.on()
    time.sleep(0.1)
    led.off()
    time.sleep(0.1)
    led.on()
    time.sleep(0.1)
    led.off()
    time.sleep(0.7)` },
            { t: 'code', q: 'Blink the red LED five times, on for 0.3 s and off for 0.3 s each time. Then print `Done`.', starter: `from machine import Pin\nimport time\n\nred = Pin(15, Pin.OUT)\n`,
              hint: '`for i in range(5):` with `red.on()`, `time.sleep(0.3)`, `red.off()` and `time.sleep(0.3)` inside it. Then `print("Done")` after the loop, not indented.',
              sol: `from machine import Pin
import time

red = Pin(15, Pin.OUT)
for i in range(5):
    red.on()
    time.sleep(0.3)
    red.off()
    time.sleep(0.3)
print("Done")` }
          ]
        },
        {
          id: 'el2l3', title: 'Build: traffic lights', blurb: 'Three stages, and the lights go round', build: true,
          steps: [
            { t: 'learn', h: 'The British sequence',
              md: 'Traffic lights in the UK go round in four steps: red, to stop; red and amber together, to get ready; green, to go; and amber on its own, to stop if it’s safe. Then red again.\n\nThe practice board has a red LED on GP15, amber on GP14 and green on GP13. This build has three stages, and your code carries over from each stage to the next.',
              code: EL_LIGHTS + `
red.on()` },
            { t: 'code', q: 'Stage 1. Set up the three lights. Show red for 3 seconds, then red and amber together for 1 second.', starter: `from machine import Pin\nimport time\n\n`,
              nudge: 'Three outputs first. Then the lights, each followed by how long it stays.',
              hint: 'Make `red`, `amber` and `green` with `Pin(…, Pin.OUT)`. Then `red.on()`, `time.sleep(3)`, `amber.on()` and `time.sleep(1)`.',
              sol: EL_TL1 },
            { t: 'code', carry: true, q: 'Stage 2. Carry on: green on its own for 3 seconds, then amber on its own for 1 second.', starter: EL_TL1,
              nudge: 'Green has to be on its own, so the two lights from stage 1 go off first.',
              hint: '`red.off()` and `amber.off()`, then `green.on()` and `time.sleep(3)`. Then `green.off()`, `amber.on()` and `time.sleep(1)`.',
              sol: EL_TL2 },
            { t: 'code', carry: true, q: 'Stage 3. Put the whole sequence inside a `while True:` loop, so the lights go round for ever. Each time round starts with red alone, so switch amber off at the end.', starter: EL_TL2,
              nudge: 'The pins are set up once, above the loop. Everything from `red.on()` down goes inside it, indented.',
              hint: 'Write `while True:` after the three `Pin` lines, and indent every line below it by four spaces. Add `amber.off()` as the last line inside the loop.',
              sol: EL_TL3,
              why: 'That’s a sequence a real crossing could run. Next comes the other half of electronics: reading what the outside world is doing.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'el3', title: 'Inputs',
      lessons: [
        {
          id: 'el3l1', title: 'Reading a button', blurb: 'Inputs, and the resistors that steady them',
          steps: [
            { t: 'learn', h: 'Pins that listen',
              md: 'A pin set as an input reads the voltage on it. `value()` gives 1 when it’s near 3.3 volts, and 0 when it’s near 0.\n\nA push button is just two contacts that touch while it’s held down. On the practice board, the button joins GP16 to ground.' },
            { t: 'learn', h: 'Nothing holding it',
              md: 'With the button up, GP16 is connected to nothing at all. A pin like that is said to float: it picks up stray electricity from around it, and can read either 0 or 1, changing from one moment to the next.\n\nThe practice board shows the problem. Each reading of an input takes it a thousandth of a second of its pretend time, so that a loop which only reads still moves the clock on. A real Pico reads a pin in a few millionths of a second.',
              code: `from machine import Pin

button = Pin(16, Pin.IN)
for i in range(8):
    print(button.value())` },
            { t: 'learn', h: 'A pull-up resistor', fig: 'el-pullup',
              md: 'The cure is a resistor that gently holds the pin at a known level. A pull-up joins it to 3.3 volts, so the pin reads 1. When the button is pressed, it joins the pin straight to ground, which wins, and the pin reads 0.\n\nThe Pico has a pull-up built in to every pin. `Pin.PULL_UP` switches it on. So with this wiring, pressed reads 0 and up reads 1. On the practice board, the button is pressed from 2 to 3 seconds.',
              code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
for i in range(4):
    print(i, "s:", button.value())
    time.sleep(1)` },
            { t: 'choice', q: 'GP16 has its pull-up on, and the button joins it to ground. What does `value()` read while the button is held?',
              opts: ['0, because the button joins the pin to ground', '1, because the button is pressed', 'Whatever it read last time', '0 and 1 in turn, while it’s held'], a: 0,
              why: 'Pressed joins the pin to ground, so it reads 0. That catches everyone out once: with a pull-up, pressed means 0.' },
            { t: 'blank', q: 'Read the button, with the Pico’s pull-up switched on', code: `button = Pin(16, Pin.IN, Pin.___)`, gaps: ['PULL_UP'],
              opts: ['PULL_UP', 'PULL_DOWN', 'OUT', 'HIGH'],
              why: 'The button goes to ground, so the pin needs pulling up to 3.3 volts when it’s left alone.' },
            { t: 'learn', h: 'Or pull it down',
              md: 'The mirror image works too: a button from the pin to 3.3 volts, and `Pin.PULL_DOWN`, which holds the pin at ground until the button is pressed. Then pressed reads 1.\n\nThis course wires buttons to ground with a pull-up, for a reason: on early Pico 2 boards, the RP2350 chip has a fault that can stop its built-in pull-down from holding a pin low. Raspberry Pi fixed it in a later version of the chip, but the pull-up works on every Pico.' },
            { t: 'type', q: 'The button joins GP16 to ground, with the pull-up on. What does `value()` read while nobody touches it?', answers: ['1'],
              why: 'The pull-up holds the pin at 3.3 volts, which reads as 1, until the button joins it to ground.' },
            { t: 'code', q: 'Read the button once a second, four times. Each time, print `pressed` or `up`.',
              starter: `from machine import Pin\nimport time\n\n`,
              hint: 'Set the button up with `Pin.PULL_UP`. In `for i in range(4):`, print `pressed` if `button.value() == 0`, else `up`, then `time.sleep(1)`.',
              sol: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
for i in range(4):
    if button.value() == 0:
        print("pressed")
    else:
        print("up")
    time.sleep(1)` }
          ]
        },
        {
          id: 'el3l2', title: 'A light that follows', blurb: 'Read and act, and buttons that bounce',
          steps: [
            { t: 'learn', h: 'Read, act, repeat',
              md: 'To make a light follow a button, a loop reads the button and sets the light, again and again. A short pause in the loop still checks the button a hundred times a second, far quicker than a finger.',
              code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
while True:
    if button.value() == 0:
        led.on()
    else:
        led.off()
    time.sleep_ms(10)` },
            { t: 'learn', h: 'In one line',
              md: '`value()` can set a pin as well as read it, and it takes `True` or `False` as well as 1 or 0. The button reads 0 when pressed, so `button.value() == 0` is `True` exactly when the light should be on.',
              code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
while True:
    led.value(button.value() == 0)
    time.sleep_ms(10)` },
            { t: 'choice', q: 'The loop has `time.sleep_ms(10)` in it. How often does it check the button?',
              opts: ['About a hundred times a second', 'Once every ten seconds', 'Ten times a second', 'Only when the button changes'], a: 0,
              why: 'Ten milliseconds is a hundredth of a second. A press lasts far longer than that, so none is missed.' },
            { t: 'learn', h: 'Buttons bounce',
              md: 'When a button’s contacts meet, they spring apart and touch again several times over a few milliseconds. A fast program sees one press as several.\n\nThis counts presses by spotting the moment the reading changes from 1 to 0. Here the practice board’s button bounces like a real one, and it’s pressed three times. Count what the program says.',
              setup: EL_PRESSES,
              code: `from machine import Pin

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0
last = 1
while True:
    now = button.value()
    if now == 0 and last == 1:
        count += 1
        print("Press", count)
    last = now` },
            { t: 'learn', h: 'Debouncing',
              md: 'The usual cure, called debouncing, is to wait out the bounce. When the reading changes, wait about 20 milliseconds and read it again. Only a change that’s still there counts.\n\nNow each press is counted once.',
              setup: EL_PRESSES,
              code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0
last = 1
while True:
    now = button.value()
    if now != last:
        time.sleep_ms(20)
        now = button.value()
        if now == 0 and last == 1:
            count += 1
            print("Press", count)
        last = now` },
            { t: 'choice', q: 'One press of a bouncy button is counted three times. What’s the fix?',
              opts: ['Wait about 20 ms after a change, and read again', 'Read the button less than once a second', 'Use `Pin.PULL_DOWN` in place of `Pin.PULL_UP`', 'Count only every third press'], a: 0,
              why: 'Bounce lasts a few milliseconds, so a short wait and a second look ignores it. Reading only once a second would miss quick presses altogether.' },
            { t: 'code', q: 'Light the amber LED while the button is held, and only then.', starter: `from machine import Pin\nimport time\n\n`, tol: 0.06, setup: { press: [[2.2, 3.1]] },
              hint: 'Set up `Pin(14, Pin.OUT)` and the button with `Pin.PULL_UP`. In `while True:`, `amber.value(button.value() == 0)` and `time.sleep_ms(10)`.',
              sol: `from machine import Pin
import time

amber = Pin(14, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
while True:
    amber.value(button.value() == 0)
    time.sleep_ms(10)` },
            { t: 'code', q: 'The button bounces, and it’s pressed three times. Count the presses with debouncing, and print `Press 1`, `Press 2` and so on, once for each.', setup: EL_PRESSES,
              starter: `from machine import Pin\nimport time\n\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\ncount = 0\nlast = 1\n`,
              hint: 'In `while True:`, read the button. If it differs from `last`, `time.sleep_ms(20)` and read it again. If it’s now 0 and `last` was 1, add one and print. Then set `last`.',
              sol: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0
last = 1
while True:
    now = button.value()
    if now != last:
        time.sleep_ms(20)
        now = button.value()
        if now == 0 and last == 1:
            count += 1
            print("Press", count)
        last = now` }
          ]
        },
        {
          id: 'el3l3', title: 'Build: a reaction game', blurb: 'Three stages: wait, time, and best of three', build: true,
          steps: [
            { t: 'learn', h: 'How quick are you?',
              md: 'The game: after a random wait, the red LED comes on, and the player presses the button as fast as they can. The Pico times the gap.\n\n`random.randint(1000, 3000)` picks a whole number from 1,000 to 3,000, for a wait in milliseconds. A real Pico picks a different one every time. The practice board picks the same ones on every run, so that each stage can be checked, and its pretend player presses the button a quarter to a third of a second after each light.',
              setup: EL_GAME,
              code: `import random

for i in range(3):
    print(random.randint(1000, 3000))` },
            { t: 'code', setup: EL_GAME, q: 'Stage 1. Set up the red LED and the button. Wait a random time, from 1,000 to 3,000 ms, then light the LED and note the time in `start`.',
              starter: `from machine import Pin\nimport time\nimport random\n\n`,
              nudge: 'A random wait, the light, and the clock read at the moment it comes on.',
              hint: '`time.sleep_ms(random.randint(1000, 3000))`, then `led.on()`, then `start = time.ticks_ms()`.',
              sol: EL_RG1 },
            { t: 'code', setup: EL_GAME, carry: true, near: 10, q: 'Stage 2. Wait until the button is pressed. Then switch the LED off and print the reaction time, as in `Reaction: 291 ms`.', starter: EL_RG1,
              nudge: 'Keep reading the button while it’s up. When the loop ends, the time since `start` is the reaction.',
              hint: '`while button.value() == 1:` with `pass` inside. Then `pressed = time.ticks_ms()`, `ms = time.ticks_diff(pressed, start)`, `led.off()` and `print("Reaction:", ms, "ms")`.',
              sol: EL_RG2 },
            { t: 'code', setup: EL_GAME, carry: true, near: 10, q: 'Stage 3. Play three rounds. Keep each reaction time in a list, and at the end print the best, as in `Best: 256 ms`.', starter: EL_RG2,
              nudge: 'Everything from the random wait to the print goes inside a loop that runs three times. The list starts empty, before it.',
              hint: '`times = []` before `for turn in range(3):`, with the game indented inside it and `times.append(ms)` at the end of each round. After the loop, `print("Best:", min(times), "ms")`.',
              sol: EL_RG3,
              why: 'A game with real timing, and a light, a button and a clock working together. Next: readings that aren’t just on or off.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'el4', title: 'Analogue and PWM',
      lessons: [
        {
          id: 'el4l1', title: 'Reading a voltage', blurb: 'Light sensors, knobs, and a number for each',
          steps: [
            { t: 'learn', h: 'More than on and off',
              md: 'A button is on or off. A knob or a light sensor gives a voltage anywhere between 0 and 3.3 volts. Measuring one takes an analogue-to-digital converter, an ADC, which turns the voltage into a number.\n\nThe Pico has one on three of its pins: GP26, GP27 and GP28. `read_u16()` gives 0 for 0 volts, up to 65535 for 3.3 volts. On the practice board the knob is on GP27, and turns from one end to the other over ten seconds.',
              code: `from machine import ADC
import time

knob = ADC(27)
for i in range(5):
    print(knob.read_u16())
    time.sleep(2)` },
            { t: 'choice', q: 'Which of the Pico’s pins can measure a voltage?',
              opts: ['GP26, GP27 and GP28', 'Every GPIO pin', 'GP0 to GP3', 'Only the pin marked 3V3'], a: 0,
              why: 'Only those three are joined to the ADC. The rest can only tell high from low.' },
            { t: 'learn', h: 'A light sensor',
              md: 'A light-dependent resistor has less resistance the more light falls on it. In line with a fixed resistor, between 3.3 volts and ground, it shares out the voltage, and GP26 is joined at the point between the two. On the practice board, more light means a higher reading.\n\nIts light fades from day to night over ten seconds. Real readings also wobble a little from one to the next. The practice board’s are steady, so that answers can be checked.',
              code: `from machine import ADC
import time

light = ADC(26)
for i in range(5):
    print(light.read_u16())
    time.sleep(2)` },
            { t: 'blank', q: 'Take a reading from the light sensor', code: `from machine import ADC\nlight = ADC(26)\nprint(light.___())`, gaps: ['read_u16'],
              opts: ['read_u16', 'value', 'read', 'level'],
              why: '`read_u16()` reads an ADC: a number from 0 to 65535. `value()` is for digital pins.' },
            { t: 'learn', h: 'Into volts and percentages',
              md: 'A reading is a share of 65535. Times 3.3 and divided by 65535, it’s in volts. Times 100 and divided by 65535, it’s a percentage.\n\nThe Pico’s ADC really measures in 4,096 steps, from 0 to 4095. MicroPython spreads them out over 0 to 65535, so readings go up in steps of about 16.',
              code: `from machine import ADC

light = ADC(26)
reading = light.read_u16()
print(round(reading * 3.3 / 65535, 2), "V")
print(reading * 100 // 65535, "%")` },
            { t: 'type', q: 'What reading does `read_u16()` give for 3.3 volts?', answers: ['65535'],
              why: 'The top of the range. 0 volts reads 0, and halfway, 1.65 volts, reads about 32768.' },
            { t: 'learn', h: 'A thermometer inside',
              md: 'The chip has a temperature sensor of its own, on the ADC’s fifth channel, `ADC(4)`. Its voltage falls as it warms up, and Raspberry Pi’s datasheet gives the sum for turning it into degrees. It measures the chip, which runs a little warmer than the room.',
              code: `from machine import ADC

sensor = ADC(4)
volts = sensor.read_u16() * 3.3 / 65535
celsius = 27 - (volts - 0.706) / 0.001721
print(round(celsius, 1), "C")` },
            { t: 'code', q: 'Print the light level as a whole-number percentage, every 2 seconds, five times.', starter: `from machine import ADC\nimport time\n\n`, near: 1,
              hint: '`light = ADC(26)`. In `for i in range(5):`, print `light.read_u16() * 100 // 65535`, then `time.sleep(2)`.',
              sol: `from machine import ADC
import time

light = ADC(26)
for i in range(5):
    print(light.read_u16() * 100 // 65535)
    time.sleep(2)` },
            { t: 'code', q: 'Light the red LED once the knob is more than halfway round, a reading over 32768, and keep it off until then. Check ten times a second.', starter: `from machine import Pin, ADC\nimport time\n\n`, tol: 0.15,
              hint: '`knob = ADC(27)` and `red = Pin(15, Pin.OUT)`. In `while True:`, `red.value(knob.read_u16() > 32768)`, then `time.sleep(0.1)`.',
              sol: `from machine import Pin, ADC
import time

knob = ADC(27)
red = Pin(15, Pin.OUT)
while True:
    red.value(knob.read_u16() > 32768)
    time.sleep(0.1)` }
          ]
        },
        {
          id: 'el4l2', title: 'PWM: dimming and sound', blurb: 'Fast switching, for brightness and pitch',
          steps: [
            { t: 'learn', h: 'Too fast to see', fig: 'el-pwm',
              md: 'A pin can only be high or low, so how can an LED be half bright? By switching it on and off a thousand times a second. That’s pulse-width modulation, PWM. The eye can’t see the flicker, only the average.\n\nThe share of the time the pin is on is the duty cycle. On for a quarter of each cycle looks about a quarter as bright.' },
            { t: 'learn', h: 'PWM in MicroPython',
              md: '`PWM(Pin(15), freq=1000)` switches GP15 a thousand times a second. `duty_u16()` sets the duty cycle, from 0 for always off to 65535 for always on.\n\nThis fades the red LED up in eight steps. Watch the board.',
              code: `from machine import Pin, PWM
import time

led = PWM(Pin(15), freq=1000)
for duty in range(0, 65536, 8192):
    led.duty_u16(duty)
    time.sleep(0.2)` },
            { t: 'choice', q: 'An LED on PWM has `duty_u16(16384)`. How bright does it look?',
              opts: ['About a quarter as bright as fully on', 'Fully on, because the pin is high', 'Off, because 16384 is too small', 'A sixteenth as bright'], a: 0,
              why: '16384 is a quarter of 65536, so the pin is on for a quarter of each cycle. Our eyes see the bottom of that range a little brighter than the sum says.' },
            { t: 'learn', h: 'Sound',
              md: 'A passive buzzer clicks each time its pin switches. Switch it a few hundred times a second and the clicks become a note. The frequency is the pitch: 262 times a second, 262 hertz (Hz), is middle C, and 440 Hz is the A above it.\n\nA duty of 32768, half the time on, gives the loudest note. A duty of 0 makes it silent.',
              code: `from machine import Pin, PWM
import time

buzzer = PWM(Pin(18))
buzzer.freq(440)
buzzer.duty_u16(32768)
time.sleep(0.5)
buzzer.duty_u16(0)` },
            { t: 'blank', q: 'Play middle C', code: `buzzer = PWM(Pin(18))\nbuzzer.___(262)\nbuzzer.duty_u16(32768)`, gaps: ['freq'],
              opts: ['freq', 'duty_u16', 'value', 'pitch'],
              why: '`freq()` sets how many times a second the pin switches, which is the note you hear.' },
            { t: 'learn', h: 'Pins in pairs',
              md: 'The RP2040 has eight PWM units, called slices, and each drives two pins that share one frequency: GP14 and GP15 are both on slice 7. Change the frequency on one, and the other changes too. Their duty cycles stay separate.\n\nPrinting a PWM shows its slice. The Pico 2’s chip has twelve slices.',
              code: `from machine import Pin, PWM

amber = PWM(Pin(14), freq=1000)
red = PWM(Pin(15), freq=1000)
print(red)
red.freq(500)
print(amber.freq())` },
            { t: 'spot', q: 'This should play a note for half a second, but nothing is heard. Which line is wrong?',
              code: `from machine import Pin, PWM\nimport time\nbuzzer = PWM(Pin(18))\nbuzzer.freq(440)\nbuzzer.duty_u16(0)\ntime.sleep(0.5)`, a: 5,
              why: 'A duty of 0 is silence. It should be `buzzer.duty_u16(32768)` to sound, with `duty_u16(0)` after the wait.' },
            { t: 'code', q: 'Fade the red LED up: brightness 0, 16384, 32768, 49152 and then 65535, a quarter of a second each, at 1,000 Hz.', starter: `from machine import Pin, PWM\nimport time\n\n`,
              hint: '`led = PWM(Pin(15), freq=1000)`. Then loop over the five values with `for duty in [0, 16384, 32768, 49152, 65535]:`, with `led.duty_u16(duty)` and `time.sleep(0.25)`.',
              sol: `from machine import Pin, PWM
import time

led = PWM(Pin(15), freq=1000)
for duty in [0, 16384, 32768, 49152, 65535]:
    led.duty_u16(duty)
    time.sleep(0.25)` },
            { t: 'code', q: 'Play three notes on the buzzer, half a second each: 262 Hz, then 330 Hz, then 392 Hz. Then make it silent.', starter: `from machine import Pin, PWM\nimport time\n\nbuzzer = PWM(Pin(18))\n`,
              hint: '`for hz in [262, 330, 392]:` with `buzzer.freq(hz)`, `buzzer.duty_u16(32768)` and `time.sleep(0.5)`. After the loop, `buzzer.duty_u16(0)`.',
              sol: `from machine import Pin, PWM
import time

buzzer = PWM(Pin(18))
for hz in [262, 330, 392]:
    buzzer.freq(hz)
    buzzer.duty_u16(32768)
    time.sleep(0.5)
buzzer.duty_u16(0)` }
          ]
        },
        {
          id: 'el4l3', title: 'Build: a night light', blurb: 'Three stages, from a reading to a glow', build: true,
          steps: [
            { t: 'learn', h: 'Light when it’s dark',
              md: 'A night light comes on as the room gets dark. You have everything it needs: a light sensor to read, and an LED to light, first on and off and then fading in.\n\nOn the practice board, dusk falls over ten seconds: the light sensor’s reading drops from about 52,000 to about 6,000. This build has three stages, and your code carries over.',
              code: `from machine import ADC

light = ADC(26)
print(light.read_u16())` },
            { t: 'code', setup: { secs: 3 }, near: 150, q: 'Stage 1. Read the light sensor every half a second, for ever, and print each reading.', starter: `from machine import Pin, ADC\nimport time\n\n`,
              nudge: 'One reading, one print and one pause, inside a loop that never ends.',
              hint: '`light = ADC(26)`. In `while True:`, `reading = light.read_u16()`, `print(reading)` and `time.sleep(0.5)`.',
              sol: EL_NL1 },
            { t: 'code', carry: true, near: 150, tol: 0.06, q: 'Stage 2. Add the red LED: on when the reading is below 20000, and off when it isn’t. Keep printing the readings.', starter: EL_NL1,
              nudge: 'The LED is set up once, before the loop. Inside it, a decision after each reading.',
              hint: '`led = Pin(15, Pin.OUT)` above the loop. Inside it, after the print: `if reading < 20000:` then `led.on()`, `else:` then `led.off()`.',
              sol: EL_NL2 },
            { t: 'code', carry: true, near: 150, tol: 0.06, duty: 1500, q: 'Stage 3. Make it fade instead: drive the LED with PWM at 1,000 Hz, and set its brightness to `65535 - reading` each time round, in place of the on and off.', starter: EL_NL2,
              nudge: 'The darker it is, the lower the reading, so the brighter the LED. One sum does it, in place of the decision.',
              hint: 'Import `PWM`, and make the LED `PWM(Pin(15), freq=1000)`. Replace the `if` and `else` with `led.duty_u16(65535 - reading)`.',
              sol: EL_NL3,
              why: 'That completes Level 1. A sensor, a sum and a PWM output are how real gadgets work, from automatic headlights to the screen that dims in a dark room.' }
          ]
        }
      ]
    }
  ]
};
