/* Electronics, Level 2 (units el5 to el8): sensors, a screen and movement.
   I2C and a real sensor read from its data sheet (an MCP9808), a small OLED display (an SSD1306, through MicroPython's own `ssd1306`
   driver and `framebuf`), a servo and a motor through a driver board (a DRV8833), and doing two things at once: `ticks_ms`, timers
   and a pin interrupt. The same practice board as Level 1 (course-el.js, src/core/12-micropython.js), which gains the parts to see:
   the I2C bus is on GP4 (SDA) and GP5 (SCL) with the sensor at 0x18 and the display at 0x3C, the servo is on GP17, and the motor
   driver's two inputs are on GP10 and GP11. They are drawn under the first row once a program uses them.
   A step's `setup` can also script the temperature, in degrees: `temp: 23.3`, or [[seconds, degrees]]. Unless it says otherwise the
   sensor warms from 21 to 29 degrees over 10 s, as if a finger were resting on it.
   Judging is against the model answer, as in Level 1: `deg` is how many degrees a servo may be out (2 unless the step says), `speed`
   how far a motor's speed may be out (0.05, which is 5%), `px` how many dots of the display may differ, and `near` covers numbers
   written on the display as well as printed ones. */
var EL2_BUS = `from machine import Pin, I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
`;
var EL2_READ = `
def read_temp():
    data = i2c.readfrom_mem(0x18, 0x05, 2)
    temp = (data[0] & 0x0F) * 16
    temp += data[1] / 16
    if data[0] & 0x10:
        temp -= 256
    return temp
`;
var EL2_TH1 = EL2_BUS + EL2_READ + `
print(read_temp())
`;
var EL2_TH2 = EL2_BUS + EL2_READ + `
while True:
    print(round(read_temp(), 1), "C")
    time.sleep(0.5)
`;
var EL2_TH3 = EL2_BUS + `red = Pin(15, Pin.OUT)
` + EL2_READ + `
while True:
    temp = read_temp()
    print(round(temp, 1), "C")
    red.value(temp > 24)
    time.sleep(0.5)
`;
var EL2_SCREEN = `from machine import Pin, I2C
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
`;
var EL2_FACE0 = EL2_SCREEN + EL2_READ;
var EL2_FACE1 = EL2_FACE0 + `
oled.text("Room temp", 0, 0)
oled.hline(0, 10, 128, 1)
oled.show()
`;
var EL2_FACE2 = EL2_FACE0 + `
while True:
    temp = read_temp()
    oled.fill(0)
    oled.text("Room temp", 0, 0)
    oled.hline(0, 10, 128, 1)
    words = str(round(temp, 1)) + " C"
    oled.text(words, 0, 20)
    oled.show()
    time.sleep(0.5)
`;
var EL2_FACE3 = EL2_FACE0 + `
while True:
    temp = read_temp()
    oled.fill(0)
    oled.text("Room temp", 0, 0)
    oled.hline(0, 10, 128, 1)
    words = str(round(temp, 1)) + " C"
    oled.text(words, 0, 20)
    width = int((temp - 15) * 128 / 20)
    oled.rect(0, 40, 128, 10, 1)
    oled.fill_rect(0, 40, width, 10, 1)
    oled.show()
    time.sleep(0.5)
`;
var EL2_SERVO = `from machine import Pin, PWM
import time

servo = PWM(Pin(17), freq=50)
`;
var EL2_ANGLE = `
def set_angle(degrees):
    ns = 500_000 + degrees * 2_000_000 // 180
    servo.duty_ns(ns)
`;
var EL2_FAN0 = `from machine import Pin, ADC, PWM
import time

knob = ADC(27)
in1 = PWM(Pin(10), freq=1000)
in2 = Pin(11, Pin.OUT)
in2.off()
`;
var EL2_FAN1 = EL2_FAN0 + `
while True:
    reading = knob.read_u16()
    in1.duty_u16(reading)
    time.sleep(0.1)
`;
var EL2_FAN2 = EL2_FAN0 + `servo = PWM(Pin(17), freq=50)
` + EL2_ANGLE + `
while True:
    reading = knob.read_u16()
    in1.duty_u16(reading)
    set_angle(reading * 180 // 65535)
    time.sleep(0.1)
`;
var EL2_FAN3 = EL2_FAN0 + `servo = PWM(Pin(17), freq=50)
button = Pin(16, Pin.IN, Pin.PULL_UP)
` + EL2_ANGLE + `
while True:
    reading = knob.read_u16()
    if button.value() == 0:
        reading = 0
    in1.duty_u16(reading)
    set_angle(reading * 180 // 65535)
    time.sleep(0.1)
`;
var EL2_STAT0 = `from machine import Pin, PWM, I2C
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
` + EL2_READ;
var EL2_STAT1 = EL2_STAT0 + `
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 500:
        last = now
        temp = read_temp()
        oled.fill(0)
        words = str(round(temp, 1)) + " C"
        oled.text(words, 0, 0)
        oled.show()
    time.sleep_ms(1)
`;
var EL2_STAT2 = EL2_STAT0 + `
fan = PWM(Pin(10), freq=1000)
Pin(11, Pin.OUT).off()
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 500:
        last = now
        temp = read_temp()
        oled.fill(0)
        words = str(round(temp, 1)) + " C"
        oled.text(words, 0, 0)
        if temp > 24:
            fan.duty_u16(65535)
            oled.text("Fan on", 0, 16)
        else:
            fan.duty_u16(0)
            oled.text("Fan off", 0, 16)
        oled.show()
    time.sleep_ms(1)
`;
var EL2_STAT3 = EL2_STAT0 + `
fan = PWM(Pin(10), freq=1000)
Pin(11, Pin.OUT).off()
button = Pin(16, Pin.IN, Pin.PULL_UP)
auto = True

def pressed(pin):
    global auto
    auto = not auto

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 500:
        last = now
        temp = read_temp()
        oled.fill(0)
        words = str(round(temp, 1)) + " C"
        oled.text(words, 0, 0)
        if not auto:
            fan.duty_u16(0)
            oled.text("Off", 0, 16)
        elif temp > 24:
            fan.duty_u16(65535)
            oled.text("Fan on", 0, 16)
        else:
            fan.duty_u16(0)
            oled.text("Fan off", 0, 16)
        oled.show()
    time.sleep_ms(1)
`;
var EL2_TAPS = { press: [[1, 1.3], [3, 3.4], [5, 5.2]], secs: 7 };
var EL2_BOUNCY = { bounce: true, press: [[1, 1.5], [3, 3.4], [5, 6]], secs: 7 };
var EL2_OVERRIDE = { press: [[6.2, 6.5], [8.2, 8.5]] };
/* The knob rests while the button is held, so that an answer which looks at the button a moment earlier or later than the model is still in step with it. */
var EL2_HELD = { knob: [[0, 0], [3, 40000], [7, 40000], [10, 65535]], press: [[4, 6]] };
COURSE_EL.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'el5', title: 'I2C and a real sensor',
    lessons: [
      {
        id: 'el5l1', title: 'Two wires, many parts', blurb: 'The I2C bus, addresses, and scan()',
        steps: [
          { t: 'learn', h: 'One bus for many parts', fig: 'el-i2c',
            md: 'So far every part has had a pin to itself, and a Pico only has so many. I2C, said “eye squared see”, joins many parts to the same two wires. SDA carries the data. SCL carries a clock, a steady tick that keeps both ends in step.\n\nAdd power and ground, and a sensor or a small screen needs only four wires, however much it has to say.\n\nThe Pico is in charge of the bus. It starts every exchange, and a part only speaks when it’s spoken to.' },
          { t: 'learn', h: 'Every part has an address',
            md: 'Each part on the bus has an address, a number from 8 to 119, fixed by its maker or set by a link on its board. The Pico begins each message with an address, and only that part answers.\n\nAddresses are nearly always written in hexadecimal, base 16, which Python marks with `0x`. `0x18` means 1 sixteen and 8 ones: 24. The digits after 9 are the letters A to F, so `0x3C` is 3 sixteens and 12 ones. `hex()` turns a number into that form.',
            code: `print(0x18)
print(0x3C)
print(hex(24), hex(60))` },
          { t: 'type', q: 'What is `0x10` as an ordinary number?', answers: ['16', 'sixteen'],
            why: 'One sixteen and no ones. It’s the same trick as 10 meaning one ten and no ones, with sixteens in place of tens.' },
          { t: 'learn', h: 'The bus in MicroPython',
            md: '`machine.I2C` runs a bus. The Pico has two, numbered 0 and 1. The practice board’s is bus 0, with SDA on GP4 and SCL on GP5. Say which pins every time: the ones MicroPython picks for you differ from board to board.\n\n`scan()` calls every address in turn, and gives back a list of the ones that answered. Run it.\n\nTwo parts answer. 24 is `0x18`, a temperature sensor, and 60 is `0x3C`, a small display. The practice board draws the new parts under its first row once a program uses them.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
print(i2c.scan())` },
          { t: 'choice', q: '`i2c.scan()` gives `[24, 60]`. What does that tell you?',
            opts: ['Two parts answered, at addresses 0x18 and 0x3C', 'The bus is running between 24 and 60 kHz', 'The sensor reads 24 degrees, and 60% humidity', 'There are 24 parts, and 60 addresses left over'], a: 0,
            why: '`scan()` lists the addresses that answered, as ordinary numbers. 24 is `0x18` and 60 is `0x3C`.' },
          { t: 'blank', q: 'Make the practice board’s bus', code: `i2c = I2C(0, sda=Pin(___), scl=Pin(___))`, gaps: ['4', '5'],
            opts: ['4', '5', '18', '26'],
            why: 'SDA is on GP4 and SCL on GP5. GP18 is the buzzer and GP26 the light sensor.' },
          { t: 'learn', h: 'When nothing answers', oops: true,
            md: 'Ask for a part that isn’t there, and MicroPython stops with `OSError: [Errno 5] EIO`, an input and output error. It nearly always means one of three things: the wrong address, the two wires swapped over, or a wire that has come loose.\n\n`scan()` is the first thing to try. If it gives an empty list, `[]`, nothing on the bus is answering at all.\n\n`readfrom(address, 1)` asks a part for one byte. Nothing lives at `0x50` here.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
print(i2c.readfrom(0x50, 1))` },
          { t: 'spot', q: 'This should make the practice board’s bus, but it stops with `ValueError: bad SCL pin`. Which line is wrong?',
            code: `from machine import Pin, I2C\ni2c = I2C(0, sda=Pin(5), scl=Pin(4))\nprint(i2c.scan())`, a: 2,
            why: 'The two pins are the wrong way round: SDA is GP4 and SCL is GP5. Each bus only reaches certain pins. On bus 0, SDA can be GP0, GP4, GP8, GP12, GP16 or GP20, and SCL is always the pin after it.' },
          { t: 'learn', h: 'Four wires, and how fast',
            md: 'On a real Pico, a part on a small board of its own has four pins to join: its power pin to 3V3, GND to GND, SDA to GP4 and SCL to GP5. Check first that it runs at 3.3 volts. Most made for hobbyists do.\n\nThe two signal wires each need a pull-up resistor to 3.3 volts, as a button did. Boards like that nearly always have them built in.\n\nPrinting the bus shows how it’s set up. MicroPython asks for 400,000 ticks of the clock a second unless you say otherwise, and the Pico gets as near as it can. A few older parts want `freq=100000`.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
print(i2c)` },
          { t: 'code', q: 'Make the bus, scan it, and print each address that answers in hexadecimal, one to a line.',
            starter: `from machine import Pin, I2C\n\n`, expect: '0x18\n0x3c',
            nudge: 'Make the bus as the cards did, then loop over the list that `scan()` gives back.',
            must: [[/\.scan\s*\(/, 'Find the addresses with `i2c.scan()`, so that it works for any parts.'], [/hex\s*\(/, 'Turn each address into hexadecimal with `hex()`.']],
            hint: '`i2c = I2C(0, sda=Pin(4), scl=Pin(5))`. Then `for address in i2c.scan():` with `print(hex(address))` inside.',
            sol: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
for address in i2c.scan():
    print(hex(address))` }
        ]
      },
      {
        id: 'el5l2', title: 'Reading a sensor', blurb: 'Registers, bytes, and real degrees',
        steps: [
          { t: 'learn', h: 'A real part, and its data sheet',
            md: 'The sensor at `0x18` is an MCP9808, a temperature sensor made by Microchip. It’s typically right to within a quarter of a degree, and one on a small board costs about £5 in the UK.\n\nLike most I2C parts, it keeps what it knows in registers: numbered boxes, each holding a byte or two. The maker’s data sheet lists them all.\n\n`readfrom_mem(address, register, how_many)` reads bytes from one. Register `0x07` says which chip this is. The data sheet promises a 4, then a 0.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
data = i2c.readfrom_mem(0x18, 0x07, 2)
print(data[0], data[1])` },
          { t: 'choice', q: 'What does `i2c.readfrom_mem(0x18, 0x05, 2)` do?',
            opts: ['Reads 2 bytes from register 5 of the part at 0x18', 'Reads 5 bytes from each of the 2 parts on the bus', 'Writes a 5 and then a 2 to the part at 0x18', 'Reads register 2 of the part at address 5'], a: 0,
            why: 'The address comes first, then the register, then how many bytes to read.' },
          { t: 'learn', h: 'Bytes',
            md: 'What comes back is a `bytes` object: a row of numbers, each from 0 to 255. `data[0]` is the first, and `len(data)` says how many there are.\n\nPrinting one whole is confusing. Each byte shows as `\\x` and two hexadecimal digits, unless it happens to be the code for a letter, a digit or another printable character, which is shown instead. So print the numbers.\n\nThe temperature is in register `0x05`, as two bytes. On the practice board, each read over I2C takes a millisecond of its clock, as reading a pin does.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
data = i2c.readfrom_mem(0x18, 0x05, 2)
print(data)
print(data[0], data[1])` },
          { t: 'learn', h: 'Keeping some of the bits',
            md: 'A byte is eight bits, and a data sheet often gives different bits different jobs. `bin()` shows a number’s bits.\n\n`&` compares two numbers bit by bit, and keeps a bit only where both have a 1. `0x0F` is four 0s and then four 1s, so `& 0x0F` keeps the bottom four bits of a byte and clears the top four.',
            code: `print(bin(193))
print(bin(0x0F))
print(193 & 0x0F)` },
          { t: 'type', q: 'What does `print(200 & 0x0F)` show? 200 is 12 sixteens and 8 ones.', answers: ['8'],
            why: '`& 0x0F` keeps the bottom four bits, which is whatever is left over after the sixteens: 8.' },
          { t: 'learn', h: 'From two bytes to degrees',
            md: 'The data sheet says how to read the two bytes. The top four bits of the first byte aren’t temperature at all: three are warning flags, and one is the sign. `& 0x0F` clears them away.\n\nWhat’s left of the first byte counts sixteens of a degree, and the second byte counts sixteenths. So the temperature is\n\n`(data[0] & 0x0F) * 16 + data[1] / 16`\n\nIn a program it reads better as two short lines. `+=` adds to what a variable already holds.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
data = i2c.readfrom_mem(0x18, 0x05, 2)
temp = (data[0] & 0x0F) * 16
temp += data[1] / 16
print(temp, "C")` },
          { t: 'spot', q: 'A room is at 21 degrees, and this prints `3093.0`. Which line is wrong?',
            code: `data = i2c.readfrom_mem(0x18, 0x05, 2)\ntemp = data[0] * 16 + data[1] / 16\nprint(temp)`, a: 2,
            why: 'The flag bits are still in the first byte, and they’re being counted as thousands of degrees. `(data[0] & 0x0F)` clears them first.' },
          { t: 'learn', h: 'Below zero, and a function',
            md: 'The bit worth 16 in the first byte, `0x10`, is the sign. When it’s set, the temperature is below zero, and the sum comes out 256 too high.\n\nA function keeps the whole recipe in one place. For this card, the practice board’s sensor is in a freezer.',
            setup: { temp: -5.5 },
            code: EL2_BUS + EL2_READ + `
print(read_temp(), "C")` },
          { t: 'learn', h: 'Writing to a register',
            md: '`writeto_mem(address, register, data)` goes the other way. Register `0x08` sets how finely the MCP9808 measures. It starts at 3, sixteenths of a degree. 0 is halves of a degree, which it can measure much more quickly.\n\nThe data has to be bytes. `bytes([0])` is one byte, with the value 0.',
            setup: { temp: 23.3 },
            code: EL2_BUS + EL2_READ + `
print(read_temp())
i2c.writeto_mem(0x18, 0x08, bytes([0]))
print(read_temp())` },
          { t: 'code', q: 'Register `0x06` holds the maker’s own number. Read its 2 bytes from the part at `0x18`, and print them as two numbers on one line.',
            starter: `from machine import Pin, I2C\n\ni2c = I2C(0, sda=Pin(4), scl=Pin(5))\n`, expect: '0 84',
            must: [[/readfrom_mem\s*\(\s*(0x18|24)\s*,\s*(0x0?6|6)\s*,\s*2\s*\)/i, 'Read 2 bytes from register `0x06` of the part at `0x18`, with `readfrom_mem()`.']],
            hint: '`data = i2c.readfrom_mem(0x18, 0x06, 2)`, then `print(data[0], data[1])`.',
            sol: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
data = i2c.readfrom_mem(0x18, 0x06, 2)
print(data[0], data[1])` },
          { t: 'code', q: 'A warm finger is on the sensor. Print the temperature in degrees once a second, five times.', near: 0.07,
            starter: EL2_BUS,
            hint: 'In `for i in range(5):`, read 2 bytes from register `0x05`, work out `(data[0] & 0x0F) * 16 + data[1] / 16`, print it, then `time.sleep(1)`.',
            sol: EL2_BUS + `for i in range(5):
    data = i2c.readfrom_mem(0x18, 0x05, 2)
    temp = (data[0] & 0x0F) * 16
    temp += data[1] / 16
    print(temp)
    time.sleep(1)` }
        ]
      },
      {
        id: 'el5l3', title: 'Build: a thermometer', blurb: 'Three stages, from two bytes to a warning light', build: true,
        steps: [
          { t: 'learn', h: 'Degrees you can trust',
            md: 'Level 1 measured the chip’s own warmth with a rough sum. This thermometer reads a part made for the job, and warns when the room gets too warm.\n\nOn the practice board, a finger rests on the sensor, and it climbs from 21 to 29 degrees over ten seconds. This build has three stages, and your code carries over.',
            code: `from machine import Pin, I2C

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
print(hex(i2c.scan()[0]))` },
          { t: 'code', q: 'Stage 1. Write `read_temp()`, which reads register `0x05` of the sensor at `0x18` and returns the temperature in degrees, right below zero too. Print what it returns.',
            starter: EL2_BUS, near: 0.07,
            must: [[/def\s+read_temp\s*\(\s*\)\s*:/, 'Write the function as `def read_temp():`.'], [/&\s*0x10|&\s*16\b/, 'Check the sign bit with `data[0] & 0x10`, and take 256 off when it’s set.']],
            nudge: 'Two bytes in, one number out. The sign bit is the only decision.',
            hint: 'Inside `def read_temp():` read 2 bytes with `i2c.readfrom_mem(0x18, 0x05, 2)`, work out `(data[0] & 0x0F) * 16 + data[1] / 16`, take 256 off `if data[0] & 0x10:`, and `return temp`. Then `print(read_temp())`.',
            sol: EL2_TH1 },
          { t: 'code', carry: true, setup: { secs: 4 }, near: 0.11, q: 'Stage 2. Print the temperature every half second, for ever, rounded to 1 decimal place and followed by `C`, as in `21.4 C`.', starter: EL2_TH1,
            nudge: 'The function stays as it is. Only the last line changes, into a loop.',
            hint: 'In place of the last line: `while True:` with `print(round(read_temp(), 1), "C")` and `time.sleep(0.5)` inside.',
            sol: EL2_TH2 },
          { t: 'code', carry: true, setup: { secs: 6 }, near: 0.11, tol: 0.06, q: 'Stage 3. Add a warning: the red LED is on while the temperature is above 24 degrees, and off while it isn’t. Keep printing.', starter: EL2_TH2,
            nudge: 'Read once each time round, and keep the answer in a variable: it’s needed twice.',
            hint: '`red = Pin(15, Pin.OUT)` above the loop. Inside it, `temp = read_temp()`, print `round(temp, 1)` and `"C"`, then `red.value(temp > 24)` before the sleep.',
            sol: EL2_TH3,
            why: 'Two bytes from a real chip, a recipe from its data sheet kept in one function, and a decision made in degrees. Next, somewhere better to show the number than a console that won’t be there.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'el6', title: 'A small screen',
    lessons: [
      {
        id: 'el6l1', title: 'Words on a screen', blurb: 'An OLED display, its driver, and show()',
        steps: [
          { t: 'learn', h: 'A display on the same two wires',
            md: 'The part at `0x3C` is a small OLED display, a little under an inch from corner to corner: 128 dots across and 64 down, each a tiny light of its own, run by a chip called the SSD1306. One costs about £4. It shares the bus with the sensor, and the addresses keep the two apart.\n\nTalking to it a byte at a time would take pages. So you use a driver: a module somebody has already written for that chip. MicroPython’s own is called `ssd1306`. It isn’t built in, so on a real Pico you copy it across once. On the practice board it’s already there.',
            code: EL2_SCREEN + `oled.text("Hello", 0, 0)
oled.show()` },
          { t: 'learn', h: 'Draw, then show',
            md: 'The driver keeps a copy of the picture in the Pico’s memory. `text()`, and every other drawing method, only changes that copy. Nothing reaches the screen until `show()` sends the whole picture down the wires.\n\nForgetting `show()` is the commonest mistake there is with these displays. The program runs with no error, and the screen stays dark. Run this one and see.\n\nOn a real Pico, sending a whole picture takes about 25 ms. On the practice board it takes no time at all.',
            code: EL2_SCREEN + `oled.text("Hello", 0, 0)` },
          { t: 'choice', q: 'A program draws with `oled.text("Hi", 0, 0)`. It runs with no error, and the screen stays dark. What’s missing?',
            opts: ['`oled.show()`, to send the picture to the screen', '`oled.fill(1)`, to light the screen up first', '`time.sleep(1)`, to give the screen time to draw', 'A second `oled.text()`, to finish the line off'], a: 0,
            why: 'Drawing only changes the copy in memory. `show()` is what puts it on the screen.' },
          { t: 'learn', h: 'Where things go', fig: 'el-oled',
            md: 'Positions are counted in dots from the top left corner: x across, then y down. `text(words, x, y)` puts the top left of the first letter there.\n\nEvery letter is 8 dots wide and 8 tall, and there’s no other size. So a line holds 16 letters, and the screen holds 8 lines: y is 0 for the first, 8 for the second, 16 for the third.',
            code: EL2_SCREEN + `oled.text("Line one", 0, 0)
oled.text("Line two", 0, 8)
oled.text("Further in", 16, 24)
oled.show()` },
          { t: 'type', q: 'A line of text starts at y = 0. What y puts the next line straight underneath it?', answers: ['8', 'y = 8', 'y=8'],
            why: 'Letters are 8 dots tall, so each line starts 8 further down than the last.' },
          { t: 'learn', h: 'Clearing, and numbers',
            md: 'Drawing adds to what’s already in the picture. `fill(0)` sets every dot dark again, ready for a new one, and `fill(1)` lights them all.\n\n`text()` only takes a string, so a number goes through `str()` first.\n\nThis counts, clearing the picture before each number. Press Change it, take the `fill(0)` line out, and see why it’s there.',
            code: EL2_SCREEN + `for count in range(4):
    oled.fill(0)
    oled.text("Count: " + str(count), 0, 0)
    oled.show()
    time.sleep(1)` },
          { t: 'spot', q: 'This should show the temperature, but it stops with a `TypeError`. Which line is wrong?',
            code: `temp = 21.5\noled.fill(0)\noled.text(temp, 0, 0)\noled.show()`, a: 3,
            why: '`text()` draws a string, and `temp` is a number. It should be `oled.text(str(temp), 0, 0)`.' },
          { t: 'learn', h: 'Plain letters only',
            md: 'The driver’s letters come from one small set built in to MicroPython: capitals, small letters, digits and the usual punctuation. Anything else, such as a degree sign or an accented letter, comes out as chequered blocks.\n\nSo write `C` for degrees, and `GBP` if you can’t do without a pound sign.',
            code: EL2_SCREEN + `oled.text("21.5 C", 0, 0)
oled.text("21.5 °C", 0, 16)
oled.show()` },
          { t: 'code', q: 'Show two lines on the display: `Loop` at the top left, and `Pico` on the line straight below it.', starter: EL2_SCREEN,
            hint: '`oled.text("Loop", 0, 0)`, then `oled.text("Pico", 0, 8)`, then `oled.show()`.',
            sol: EL2_SCREEN + `oled.text("Loop", 0, 0)
oled.text("Pico", 0, 8)
oled.show()` },
          { t: 'code', q: 'Count down at the top left of the display: `3`, then `2`, then `1`, then `Go!`, each on its own for one second.', starter: EL2_SCREEN,
            hint: '`for words in ["3", "2", "1", "Go!"]:` with `oled.fill(0)`, `oled.text(words, 0, 0)`, `oled.show()` and `time.sleep(1)` inside.',
            sol: EL2_SCREEN + `for words in ["3", "2", "1", "Go!"]:
    oled.fill(0)
    oled.text(words, 0, 0)
    oled.show()
    time.sleep(1)` }
        ]
      },
      {
        id: 'el6l2', title: 'Lines, boxes and a bar', blurb: 'Drawing with dots, and a bar that follows a reading',
        steps: [
          { t: 'learn', h: 'A picture made of dots',
            md: 'The driver is built on `framebuf`, a module that is part of MicroPython and does the drawing. Each of its methods ends with a colour: 1 lights dots, and 0 puts them out.\n\n`pixel(x, y, 1)` lights one dot. Lines save doing that dot by dot. `hline(x, y, width, 1)` runs across, `vline(x, y, height, 1)` runs down, and `line(x1, y1, x2, y2, 1)` joins any two points.',
            code: EL2_SCREEN + `oled.text("Lines", 0, 0)
oled.hline(0, 10, 128, 1)
oled.vline(64, 14, 50, 1)
oled.line(0, 63, 127, 14, 1)
oled.pixel(100, 5, 1)
oled.show()` },
          { t: 'choice', q: 'The screen is 128 dots wide. Which x is its last column, on the right?',
            opts: ['127, because the count starts at 0', '128, the width of the screen', '129, one past the width', '64, half of the width'], a: 0,
            why: 'The first column is x = 0, so the 128th is x = 127. In the same way, the bottom row is y = 63.' },
          { t: 'learn', h: 'Boxes',
            md: '`rect(x, y, width, height, 1)` draws the outline of a box, and `fill_rect()` draws a solid one. Anything that would fall off the edge of the screen is just left out.',
            code: EL2_SCREEN + `oled.rect(0, 0, 128, 64, 1)
oled.fill_rect(10, 10, 40, 20, 1)
oled.rect(60, 10, 40, 20, 1)
oled.show()` },
          { t: 'blank', q: 'Draw a solid box, 20 dots wide and 10 tall, at the top left', code: `oled.___(0, 0, 20, 10, 1)\noled.show()`, gaps: ['fill_rect'],
            opts: ['fill_rect', 'rect', 'hline', 'pixel'],
            why: '`fill_rect()` lights every dot inside the box. `rect()` would draw only its outline.' },
          { t: 'learn', h: 'A bar for a reading',
            md: 'A bar is a solid box whose width follows a number. The knob reads 0 to 65535, and the screen is 128 dots wide, so the width is the reading times 128, divided by 65536.\n\nDivide with `//`, which gives a whole number. On the practice board, the knob turns all the way round in ten seconds.',
            code: `from machine import Pin, I2C, ADC
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
knob = ADC(27)
while True:
    width = knob.read_u16() * 128 // 65536
    oled.fill(0)
    oled.text("Knob", 0, 0)
    oled.rect(0, 16, 128, 12, 1)
    oled.fill_rect(0, 16, width, 12, 1)
    oled.show()
    time.sleep(0.2)` },
          { t: 'learn', h: 'No decimals', oops: true,
            md: 'Divide with `/` and Python always gives a decimal, even when the answer is a whole number. The drawing methods refuse one: `TypeError: can\'t convert float to int`.\n\nThe cure is `//`, or wrapping the sum in `int()`, which throws away whatever follows the decimal point.',
            code: EL2_SCREEN + `oled.hline(0, 0, 128 / 2, 1)
oled.show()` },
          { t: 'type', q: 'The knob reads 32768, halfway round. What width does `32768 * 128 // 65536` give?', answers: ['64'],
            why: '32768 is half of 65536, and half of 128 dots is 64.' },
          { t: 'learn', h: 'Dimmer, and inside out',
            md: 'The driver has a few methods of its own that act on the screen at once, with no `show()`. `invert(1)` swaps light and dark, and `invert(0)` swaps them back. `contrast()` sets the brightness, from 0 to 255. `poweroff()` and `poweron()` switch the whole panel.',
            code: EL2_SCREEN + `oled.text("Loop", 48, 28)
oled.show()
time.sleep(1)
oled.invert(1)
time.sleep(1)
oled.invert(0)
oled.contrast(20)
time.sleep(1)
oled.poweroff()` },
          { t: 'code', q: 'Draw a frame: the outline of a box right round the edge of the screen, with `Loop` inside it at x 48, y 28.', starter: EL2_SCREEN,
            nudge: 'An outline is `rect()`, starting at the top left corner and as big as the screen. The words go on after it.',
            hint: '`oled.rect(0, 0, 128, 64, 1)`, then `oled.text("Loop", 48, 28)`, then `oled.show()`.',
            sol: EL2_SCREEN + `oled.rect(0, 0, 128, 64, 1)
oled.text("Loop", 48, 28)
oled.show()` },
          { t: 'code', q: 'Show the light level as a bar. Five times a second: clear the picture, write `Light` at the top left, and draw a solid box at x 0, y 16, 12 dots tall, as wide as the light reading times 128 `//` 65536.', px: 30,
            starter: `from machine import Pin, I2C, ADC
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
light = ADC(26)
`,
            hint: 'In `while True:`, `width = light.read_u16() * 128 // 65536`, then `oled.fill(0)`, `oled.text("Light", 0, 0)`, `oled.fill_rect(0, 16, width, 12, 1)`, `oled.show()` and `time.sleep(0.2)`.',
            sol: `from machine import Pin, I2C, ADC
from ssd1306 import SSD1306_I2C
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
light = ADC(26)
while True:
    width = light.read_u16() * 128 // 65536
    oled.fill(0)
    oled.text("Light", 0, 0)
    oled.fill_rect(0, 16, width, 12, 1)
    oled.show()
    time.sleep(0.2)` }
        ]
      },
      {
        id: 'el6l3', title: 'Build: a thermometer you can read', blurb: 'Three stages: a heading, a number, and a bar', build: true,
        steps: [
          { t: 'learn', h: 'A face for the thermometer',
            md: 'The thermometer from the last unit printed to a console, and a gadget on a shelf has no console. Now it gets a face: a heading, the temperature in figures, and a bar underneath that grows as the room warms.\n\nThe starter already has the bus, the display and your `read_temp()`. This build has three stages, and your code carries over.',
            code: EL2_FACE0 + `
oled.text(str(read_temp()), 0, 0)
oled.show()` },
          { t: 'code', q: 'Stage 1. Show a heading: `Room temp` at the top left, with a line under it right across the screen at y 10.', starter: EL2_FACE0,
            nudge: 'Two drawing calls, and the one that sends them.',
            hint: '`oled.text("Room temp", 0, 0)`, then `oled.hline(0, 10, 128, 1)`, then `oled.show()`.',
            sol: EL2_FACE1 },
          { t: 'code', carry: true, near: 0.11, setup: { secs: 5 }, q: 'Stage 2. Every half second, redraw the whole picture: clear it, draw the heading and its line, and put the temperature at x 0, y 20, rounded to 1 decimal place with ` C` after it, as in `21.4 C`.', starter: EL2_FACE1,
            nudge: 'Everything that draws moves inside a loop, after a `fill(0)`. The number has to become a string.',
            hint: 'In `while True:`, `temp = read_temp()`, `oled.fill(0)`, the heading and line, then `words = str(round(temp, 1)) + " C"` and `oled.text(words, 0, 20)`, `oled.show()` and `time.sleep(0.5)`.',
            sol: EL2_FACE2 },
          { t: 'code', carry: true, near: 0.11, px: 24, q: 'Stage 3. Add a bar at y 40, 10 dots tall: the outline of a box 128 wide, and inside it a solid box whose width is `int((temp - 15) * 128 / 20)`, so that 15 degrees is empty and 35 is full.', starter: EL2_FACE2,
            nudge: 'An outline that never changes, and a solid box whose width does. Both go before `show()`.',
            hint: 'Before `oled.show()`: `width = int((temp - 15) * 128 / 20)`, then `oled.rect(0, 40, 128, 10, 1)` and `oled.fill_rect(0, 40, width, 10, 1)`.',
            sol: EL2_FACE3,
            why: 'A sensor and a display sharing two wires, and a picture redrawn from scratch twice a second. That loop of read, clear, draw and show is how nearly every small screen is run.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'el7', title: 'Things that move',
    lessons: [
      {
        id: 'el7l1', title: 'A servo', blurb: 'Pulses, angles, and where the power comes from',
        steps: [
          { t: 'learn', h: 'A motor that goes where it’s told',
            md: 'A hobby servo is a small motor, a set of gears and a position sensor in one case. You don’t switch it on and off. You tell it an angle, and it turns its arm there and holds it. Most turn through about 180 degrees.\n\nThe common small one is called the SG90, and costs a few pounds. It has three wires: brown for ground, red for power, and orange for the signal.' },
          { t: 'learn', h: 'Told by the width of a pulse', fig: 'el-servo',
            md: 'The signal is PWM again, read in a different way. A servo expects a pulse about 50 times a second, and it’s the length of each pulse that sets the angle, not the share of the time it’s on.\n\nA pulse of about 1.5 milliseconds is the middle. Shorter turns the arm one way, and longer the other. On the practice board’s servo, 0.5 ms is 0 degrees and 2.5 ms is 180.\n\nReal servos vary a little, so try yours gently. One driven past the end of its travel buzzes and gets hot.' },
          { t: 'learn', h: 'Pulses in MicroPython',
            md: '`freq=50` gives 50 pulses a second, one every 20 ms. `duty_ns()` sets how long the pin stays high in each one, in nanoseconds: billionths of a second. A millisecond is 1,000,000 of them, so the middle is `duty_ns(1500000)`.\n\nPython lets you put underscores in a long number to keep your place: `1_500_000`.\n\nThe servo’s signal wire is on GP17. Watch the arm.',
            code: EL2_SERVO + `servo.duty_ns(1_500_000)
time.sleep(1)
servo.duty_ns(500_000)
time.sleep(1)
servo.duty_ns(2_500_000)` },
          { t: 'choice', q: 'A servo gets a pulse 1.5 ms long, fifty times a second. Where does its arm go?',
            opts: ['To the middle of its travel, and it holds there', 'Round and round, at half its full speed', 'To one end of its travel, and it stays there', 'Nowhere: 1.5 ms is too short to count'], a: 0,
            why: 'The width of the pulse is the angle asked for, and 1.5 ms is the middle. The servo keeps holding that angle for as long as the pulses come.' },
          { t: 'learn', h: 'From an angle to a pulse',
            md: 'On the practice board 0 degrees is 500,000 ns and 180 is 2,500,000, so the 180 degrees between them share out 2,000,000 ns. A function does the sum.\n\n`duty_ns()` refuses a decimal, as the drawing methods did, so the sum divides with `//`.',
            code: EL2_SERVO + EL2_ANGLE + `
for degrees in [0, 45, 90, 135, 180]:
    set_angle(degrees)
    time.sleep(0.5)` },
          { t: 'type', q: 'At 50 Hz, how many milliseconds is it from the start of one pulse to the start of the next?', answers: ['20', '20 ms', '20ms', 'twenty'],
            why: 'Fifty a second means each takes a fiftieth of a second, and 1,000 ms ÷ 50 is 20 ms.' },
          { t: 'learn', h: 'Power for a servo',
            md: 'A servo’s motor takes far more current than anything so far: a few hundred milliamps while it moves, and more if something holds it back. That’s too much to ask of the 3V3 pin, which Raspberry Pi says to keep under 300 mA for everything joined to it.\n\nSo the red wire goes to VBUS, pin 40, which is the 5 volts straight from the USB lead. Brown goes to any GND pin, and only the orange signal wire goes to a GPIO pin.\n\nThe Pico sends the signal at 3.3 volts, which a servo reads happily, and nothing comes back along that wire, so the rule about 5 volts and GPIO pins is kept.' },
          { t: 'spot', q: 'This should move the servo to the middle of its travel, but the arm never moves. Which line is wrong?',
            code: `from machine import Pin, PWM\nservo = PWM(Pin(17), freq=1000)\nservo.duty_ns(1_500_000)`, a: 2,
            why: 'A servo listens for 50 pulses a second: `freq=50`. At 1,000 Hz each cycle lasts only 1 ms, so a pulse of 1.5 ms can’t fit, and the pin just stays high.' },
          { t: 'code', q: 'Move the servo to 0 degrees, then to 90, then to 180, staying one second at each.', starter: EL2_SERVO,
            hint: 'Three pulse widths: `servo.duty_ns(500_000)`, `servo.duty_ns(1_500_000)` and `servo.duty_ns(2_500_000)`, each followed by `time.sleep(1)`.',
            sol: EL2_SERVO + `servo.duty_ns(500_000)
time.sleep(1)
servo.duty_ns(1_500_000)
time.sleep(1)
servo.duty_ns(2_500_000)
time.sleep(1)` },
          { t: 'code', q: 'Write `set_angle(degrees)`, then use it to sweep the servo from 0 to 180 degrees in steps of 10, a tenth of a second at each.', starter: EL2_SERVO,
            must: [[/def\s+set_angle\s*\(/, 'Write the function as `def set_angle(degrees):`.']],
            hint: 'In `set_angle`, `servo.duty_ns(500_000 + degrees * 2_000_000 // 180)`. Then `for degrees in range(0, 181, 10):` with `set_angle(degrees)` and `time.sleep(0.1)`.',
            sol: EL2_SERVO + EL2_ANGLE + `
for degrees in range(0, 181, 10):
    set_angle(degrees)
    time.sleep(0.1)` }
        ]
      },
      {
        id: 'el7l2', title: 'A motor needs help', blurb: 'Why not from a pin, a switch, a diode and a driver',
        steps: [
          { t: 'learn', h: 'Too much for a pin',
            md: 'A small DC motor spins when current flows through it, and spins the other way when the current is reversed. It wants hundreds of milliamps, and several times more at the moment it starts. A GPIO pin is good for a few.\n\nWire a motor straight to a pin, and the best that can happen is nothing. The worst is a damaged Pico.\n\nSo a pin never powers a motor. It works a switch, and the switch lets current reach the motor from a supply of its own.' },
          { t: 'learn', h: 'A transistor is that switch', fig: 'el-motor',
            md: 'A transistor is a switch worked by electricity in place of a finger. A small current from the pin, through a resistor, turns it on, and a much larger current then flows from the supply, through the motor, to ground. Set the pin low and it turns off.\n\nThe ground of the motor’s supply is joined to the Pico’s ground, so that both circuits agree on what 0 volts is.\n\nLevel 3 looks inside transistors. For now, one is a switch.' },
          { t: 'learn', h: 'The diode that protects it',
            md: 'A motor is a coil of wire, and a coil fights any sudden change in the current through it. Switch it off, and for an instant it pushes back with a spike of voltage many times the supply’s, enough to destroy the transistor.\n\nA diode joined across the motor, facing the way that normally lets nothing through, gives that spike a safe way round. It’s called a flyback diode, and anything with a coil in it needs one: motors, relays and solenoids.' },
          { t: 'choice', q: 'Why is a diode joined across a motor?',
            opts: ['To take the voltage spike when the motor is switched off', 'To make the motor spin in one direction only', 'To cut the current down to what a pin can give', 'To hold the motor’s speed steady as it warms up'], a: 0,
            why: 'The coil kicks back when its current is cut. The diode gives that kick somewhere harmless to go, and does nothing the rest of the time.' },
          { t: 'learn', h: 'A driver board',
            md: 'A driver board puts the switches and their protection on one chip. Four switches arranged as an H-bridge can also send the current through the motor either way, so the motor can run backwards.\n\nThe practice board has a DRV8833, a common driver chip that costs about £6 on a board. A motor has two inputs on it, here on GP10 and GP11. One high and the other low turns the motor forwards. Swap them, and it runs backwards. Both low lets it coast to a stop, and both high brakes it.',
            code: `from machine import Pin
import time

in1 = Pin(10, Pin.OUT)
in2 = Pin(11, Pin.OUT)
in1.on()
time.sleep(2)
in1.off()
time.sleep(1)
in2.on()
time.sleep(2)
in2.off()` },
          { t: 'choice', q: 'On the driver board, GP10 is low and GP11 is high. What does the motor do?',
            opts: ['It turns backwards', 'It turns forwards', 'It coasts to a stop', 'It brakes at once'], a: 0,
            why: 'GP10 high and GP11 low is forwards, so the other way round is backwards. Both low coasts, and both high brakes.' },
          { t: 'learn', h: 'How fast',
            md: 'PWM sets a motor’s speed as it set an LED’s brightness: put PWM on one input, and hold the other low. A duty of 32768 is about half speed.\n\nThe practice board’s motor is tidier than a real one, which needs a fair push before it turns at all. At the bottom of the range, a real motor may only hum.',
            code: `from machine import Pin, PWM
import time

in1 = PWM(Pin(10), freq=1000)
in2 = Pin(11, Pin.OUT)
in2.off()
for duty in [16384, 32768, 65535]:
    in1.duty_u16(duty)
    time.sleep(1)
in1.duty_u16(0)` },
          { t: 'blank', q: 'Run the motor backwards at half speed', code: `in1 = Pin(10, Pin.OUT)\nin2 = PWM(Pin(11), freq=1000)\nin1.___()\nin2.duty_u16(___)`, gaps: ['off', '32768'],
            opts: ['off', 'on', '32768', '0'],
            why: 'Backwards is GP10 low and GP11 driven, and a duty of 32768 is half of the way to 65535.' },
          { t: 'code', q: 'Run the motor forwards at full speed for 2 seconds, stop it for 1 second, run it backwards at full speed for 2 seconds, then stop it.',
            starter: `from machine import Pin\nimport time\n\nin1 = Pin(10, Pin.OUT)\nin2 = Pin(11, Pin.OUT)\n`,
            hint: '`in1.on()` and `time.sleep(2)`, `in1.off()` and `time.sleep(1)`, then `in2.on()` and `time.sleep(2)`, and `in2.off()` to finish.',
            sol: `from machine import Pin
import time

in1 = Pin(10, Pin.OUT)
in2 = Pin(11, Pin.OUT)
in1.on()
time.sleep(2)
in1.off()
time.sleep(1)
in2.on()
time.sleep(2)
in2.off()` },
          { t: 'code', q: 'Speed the motor up: run it forwards with a duty of 20000, then 40000, then 60000, for one second each. Then stop it.',
            starter: `from machine import Pin, PWM\nimport time\n\nin1 = PWM(Pin(10), freq=1000)\nin2 = Pin(11, Pin.OUT)\nin2.off()\n`,
            hint: '`for duty in [20000, 40000, 60000]:` with `in1.duty_u16(duty)` and `time.sleep(1)`. After the loop, `in1.duty_u16(0)`.',
            sol: `from machine import Pin, PWM
import time

in1 = PWM(Pin(10), freq=1000)
in2 = Pin(11, Pin.OUT)
in2.off()
for duty in [20000, 40000, 60000]:
    in1.duty_u16(duty)
    time.sleep(1)
in1.duty_u16(0)` }
        ]
      },
      {
        id: 'el7l3', title: 'Build: a fan with a dial', blurb: 'Three stages: a speed, a pointer, and a stop button', build: true,
        steps: [
          { t: 'learn', h: 'A desk fan',
            md: 'The knob will set how fast a fan turns, a servo will point at the speed like the needle of a dial, and the button will stop the blades while it’s held.\n\nOn the practice board, the knob turns from one end to the other over ten seconds. This build has three stages, and your code carries over.',
            code: EL2_FAN0 + `in1.duty_u16(30000)
time.sleep(2)
in1.duty_u16(0)` },
          { t: 'code', q: 'Stage 1. Ten times a second, read the knob and set the motor’s forward speed to the reading.', starter: EL2_FAN0,
            nudge: 'A reading is already a number from 0 to 65535, which is just what a duty is.',
            hint: 'In `while True:`, `reading = knob.read_u16()`, then `in1.duty_u16(reading)`, then `time.sleep(0.1)`.',
            sol: EL2_FAN1 },
          { t: 'code', carry: true, deg: 5, q: 'Stage 2. Add the dial: set up the servo with `set_angle()`, and each time round point it at `reading * 180 // 65535` degrees.', starter: EL2_FAN1,
            must: [[/def\s+set_angle\s*\(/, 'Write the function as `def set_angle(degrees):`.']],
            nudge: 'The servo and its function are set up once, above the loop. Inside the loop it’s one more line.',
            hint: 'Above the loop, `servo = PWM(Pin(17), freq=50)` and `def set_angle(degrees):` with `servo.duty_ns(500_000 + degrees * 2_000_000 // 180)`. Inside it, `set_angle(reading * 180 // 65535)`.',
            sol: EL2_FAN2 },
          { t: 'code', carry: true, deg: 5, setup: EL2_HELD, tol: 0.12, q: 'Stage 3. Add a stop button: while it’s held, the fan stops and the pointer drops to 0. When it’s let go, both carry on following the knob. For this stage the knob is left alone, partway round, while the button is down.', starter: EL2_FAN2,
            nudge: 'If the button is down, treat the reading as 0. Everything after that already does the right thing.',
            hint: 'Above the loop, `button = Pin(16, Pin.IN, Pin.PULL_UP)`. Inside it, straight after the reading: `if button.value() == 0:` with `reading = 0`.',
            sol: EL2_FAN3,
            why: 'A motor, a servo and two inputs in one loop, with the pin only ever working a switch. One sleep served both jobs here because they keep the same time. Next, jobs that don’t.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'el8', title: 'Two things at once',
    lessons: [
      {
        id: 'el8l1', title: 'Without sleep', blurb: 'Keeping time with ticks_ms, so that nothing waits',
        steps: [
          { t: 'learn', h: 'The trouble with sleep',
            md: '`time.sleep()` is simple, and it has a cost: while the Pico sleeps, it does nothing else at all.\n\nThis blinks a light, and is meant to say when the button is pressed. On the practice board the button is pressed from 2.2 to 2.7 seconds. Run it, and watch the press go by unnoticed.',
            setup: { press: [[2.2, 2.7]], secs: 5 },
            code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
while True:
    led.toggle()
    time.sleep(1)
    if button.value() == 0:
        print("Pressed")` },
          { t: 'choice', q: 'Why did that program miss the press?',
            opts: ['It only looks at the button once a second, between sleeps', 'The button needs a pull-down in place of its pull-up', 'A press shorter than a second can never be read', 'The light and the button can’t be used together'], a: 0,
            why: 'The press came and went inside one sleep. The program looked at 2 seconds and at 3, and the button was up both times.' },
          { t: 'learn', h: 'Ask the clock instead',
            md: 'The cure is never to wait. Go round the loop as fast as it will go, and each time round ask the clock whether it’s time yet. `ticks_ms()` and `ticks_diff()` are the same two from Level 1, and `last` remembers when the light last changed.\n\nThe practice board’s clock only moves in a sleep or a read, so these loops keep a `sleep_ms(1)`. A real Pico doesn’t need it, though so short a pause does no harm.',
            setup: { secs: 4 },
            code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 500:
        led.toggle()
        last = now
    time.sleep_ms(1)` },
          { t: 'learn', h: 'Now nothing is missed',
            md: 'With no long sleep, the loop comes round at least a thousand times a second, and can look at the button every time. This is the first program again, done properly: the light keeps its beat, and the press is caught.\n\n`was` holds the last reading, so that one press is reported once and not a thousand times.',
            setup: { press: [[2.2, 2.7]], secs: 5 },
            code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
last = time.ticks_ms()
was = 1
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 1000:
        led.toggle()
        last = now
    state = button.value()
    if state == 0 and was == 1:
        print("Pressed")
    was = state` },
          { t: 'order', q: 'Put the lines in order to change a light every 500 ms without sleeping.',
            lines: ['last = time.ticks_ms()', 'while True:', '    now = time.ticks_ms()', '    if time.ticks_diff(now, last) >= 500:', '        led.toggle()', '        last = now'],
            why: 'Note the time once before the loop. Inside it, read the clock, and act only when enough has passed, noting the new time as you do.' },
          { t: 'learn', h: 'A clock for every job',
            md: 'Each job gets its own gap, and its own variable to remember when it last happened. This changes the red LED every 300 ms and the green one every 500 ms: two beats that no arrangement of sleeps could keep together.',
            setup: { secs: 4 },
            code: `from machine import Pin
import time

red = Pin(15, Pin.OUT)
green = Pin(13, Pin.OUT)
red_at = time.ticks_ms()
green_at = red_at
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, red_at) >= 300:
        red.toggle()
        red_at = now
    if time.ticks_diff(now, green_at) >= 500:
        green.toggle()
        green_at = now
    time.sleep_ms(1)` },
          { t: 'learn', h: 'A beat that doesn’t slip',
            md: '`last = now` starts the next gap from the moment the loop noticed, which may be a little late, and the lateness adds up. Moving `last` on by exactly the gap keeps the beat true however long the rest of the loop takes.\n\n`ticks_add(last, 500)` does that. It’s `+` for the clock, and like `ticks_diff()` it copes when the count starts again from zero.',
            setup: { secs: 3 },
            code: `from machine import Pin
import time

led = Pin(15, Pin.OUT)
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 500:
        led.toggle()
        last = time.ticks_add(last, 500)
    time.sleep_ms(1)` },
          { t: 'spot', q: 'This should change the light every 500 ms. Instead, after half a second it flickers too fast to see. Which line has something missing after it?',
            code: `last = time.ticks_ms()\nwhile True:\n    now = time.ticks_ms()\n    if time.ticks_diff(now, last) >= 500:\n        led.toggle()\n    time.sleep_ms(1)`, a: 5,
            why: 'After the toggle, `last` has to move on, with `last = now`. Without that, the gap is always over 500 ms, and the light changes every time round.' },
          { t: 'code', q: 'The red LED starts off. Change it every 400 ms, for ever, by asking the clock: no sleep longer than `sleep_ms(1)`.', setup: { secs: 4 },
            starter: `from machine import Pin\nimport time\n\nred = Pin(15, Pin.OUT)\n`,
            must: [[/ticks_ms\s*\(/, 'Read the clock with `time.ticks_ms()`.']],
            nudge: 'Note the time once, before the loop. Each time round, ask how long it’s been, and act only when 400 ms have gone by.',
            mustNot: [[/time\.sleep\s*\(|sleep_ms\s*\(\s*(?:[2-9]|\d\d)/, 'No waiting here: the only pause allowed is `time.sleep_ms(1)`.']],
            hint: '`last = time.ticks_ms()` before `while True:`. Inside, `now = time.ticks_ms()`, then `if time.ticks_diff(now, last) >= 400:` with `red.toggle()` and `last = now`, and `time.sleep_ms(1)` at the end.',
            sol: `from machine import Pin
import time

red = Pin(15, Pin.OUT)
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 400:
        red.toggle()
        last = now
    time.sleep_ms(1)` },
          { t: 'code', q: 'Two jobs at once. The red LED changes every 400 ms, and the green LED follows the button: on while it’s held, however short the press.', setup: { press: [[1.1, 1.35], [2.5, 3.3]], secs: 4 }, tol: 0.06,
            starter: `from machine import Pin\nimport time\n\nred = Pin(15, Pin.OUT)\ngreen = Pin(13, Pin.OUT)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\n`,
            mustNot: [[/time\.sleep\s*\(|sleep_ms\s*\(\s*(?:[2-9]|\d\d)/, 'No waiting here: the only pause allowed is `time.sleep_ms(1)`.']],
            hint: 'The loop from the last task, for `red`, with one more line inside it: `green.value(button.value() == 0)`.',
            sol: `from machine import Pin
import time

red = Pin(15, Pin.OUT)
green = Pin(13, Pin.OUT)
button = Pin(16, Pin.IN, Pin.PULL_UP)
last = time.ticks_ms()
while True:
    now = time.ticks_ms()
    if time.ticks_diff(now, last) >= 400:
        red.toggle()
        last = now
    green.value(button.value() == 0)` }
        ]
      },
      {
        id: 'el8l2', title: 'Timers and interrupts', blurb: 'Let the Pico call you',
        steps: [
          { t: 'learn', h: 'A function that’s called for you',
            md: 'Asking the clock every time round works, and MicroPython will also do the asking for you. A `Timer` calls a function of yours at a steady interval, whatever the rest of the program is doing. `period` is in milliseconds.\n\nThe function is known as a callback. It’s handed the timer as its one argument, whether it wants it or not.\n\nOn the practice board, callbacks run while time passes: during a sleep, or a read.',
            setup: { secs: 4 },
            code: `from machine import Pin, Timer
import time

led = Pin(15, Pin.OUT)

def blink(t):
    led.toggle()

timer = Timer(period=500, callback=blink)
while True:
    time.sleep(1)` },
          { t: 'choice', q: 'What does `Timer(period=250, callback=tick)` do?',
            opts: ['Calls `tick` every 250 ms, for as long as the timer runs', 'Calls `tick` once, after 250 seconds have passed', 'Makes the program sleep 250 ms, then calls `tick`', 'Calls `tick` 250 times in every second'], a: 0,
            why: 'The period is in milliseconds, and a timer repeats unless it’s told otherwise. The program carries straight on after making it.' },
          { t: 'learn', h: 'Once only, and stopping',
            md: '`mode=Timer.ONE_SHOT` calls the function once, after the period, and never again: a beep that ends by itself, or a light that goes out after a minute.\n\n`deinit()` stops any timer.',
            code: `from machine import Pin, PWM, Timer
import time

buzzer = PWM(Pin(18), freq=440)
buzzer.duty_u16(32768)

def quiet(t):
    buzzer.duty_u16(0)

Timer(period=1500, mode=Timer.ONE_SHOT,
      callback=quiet)
print("The program carries on")
time.sleep(3)` },
          { t: 'spot', q: 'This should blink the light twice a second, but it stops with a `TypeError` before the timer is even made. Which line is wrong?',
            code: `def blink(t):\n    led.toggle()\ntimer = Timer(period=500, callback=blink())`, a: 3,
            why: '`callback=blink` hands the function over, to be called later. `blink()`, with brackets, calls it there and then, with nothing to give it for `t`.' },
          { t: 'learn', h: 'A pin that interrupts',
            md: 'A timer interrupts on the clock. A pin can interrupt on a change. `irq()` asks for a function to be called the moment the pin’s voltage falls, or rises.\n\nWith a pull-up, pressing the button makes the pin fall from 1 to 0, so `Pin.IRQ_FALLING` means “on a press”. The function is handed the pin.\n\nNow a press is caught even in the middle of a long sleep.',
            setup: { secs: 6 },
            code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)

def pressed(pin):
    print("Pressed!")

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
while True:
    time.sleep(5)` },
          { t: 'blank', q: 'Call `pressed` when the button, wired to ground with a pull-up, is pressed', code: `button.irq(handler=pressed,\n           trigger=Pin.___)`, gaps: ['IRQ_FALLING'],
            opts: ['IRQ_FALLING', 'IRQ_RISING', 'PULL_UP', 'IN'],
            why: 'Pressing joins the pin to ground, so its voltage falls. `IRQ_RISING` would call the function when the button is let go.' },
          { t: 'learn', h: 'Keep it short, and say global',
            md: 'An interrupt can arrive in the middle of anything, so its function should do as little as it can: note what happened, and leave the real work to the main program. The note is usually a variable.\n\nA function that changes a variable made outside it has to say so, with `global`. On the practice board the button is pressed three times.',
            setup: EL2_TAPS,
            code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0

def pressed(pin):
    global count
    count += 1

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
time.sleep(6)
print("Presses:", count)` },
          { t: 'learn', h: 'Without global', oops: true,
            md: 'Leave the `global` line out, and Python takes `count` inside the function to be a new variable, one that has no value yet to add to. The first press stops the practice board with a `NameError`.\n\nA real Pico prints the same error at every press and carries on with the main program, which makes it easier to miss.',
            setup: EL2_TAPS,
            code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0

def pressed(pin):
    count += 1

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
time.sleep(6)
print("Presses:", count)` },
          { t: 'learn', h: 'Bounce, again',
            md: 'A real button bounces, so one press can interrupt several times, and so can letting go. The cure from Level 1 still works, done in two halves.\n\nThe interrupt only raises a flag. The main loop, which is going round anyway, sees the flag, waits 20 ms, and looks at the pin itself. Still down? Then it was a real press.\n\nHere the button bounces, and it’s pressed three times.',
            setup: EL2_BOUNCY,
            code: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
flag = False
count = 0

def pressed(pin):
    global flag
    flag = True

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
while True:
    if flag:
        time.sleep_ms(20)
        if button.value() == 0:
            count += 1
            print("Press", count)
        flag = False
    time.sleep_ms(1)` },
          { t: 'code', q: 'Use a timer to change the green LED every 250 ms. The main program does nothing but sleep.', setup: { secs: 3 },
            starter: `from machine import Pin, Timer\nimport time\n\ngreen = Pin(13, Pin.OUT)\n`,
            must: [[/Timer\s*\(/, 'Make a `Timer`, and let it do the calling.']],
            mustNot: [[/callback\s*=\s*\w+\s*\(\s*\)/, 'Hand the timer your function by name, as in `callback=blink`, with no brackets after it.']],
            hint: 'Write `def blink(t):` with `green.toggle()` inside. Then `timer = Timer(period=250, callback=blink)`, and `while True:` with `time.sleep(1)`.',
            sol: `from machine import Pin, Timer
import time

green = Pin(13, Pin.OUT)

def blink(t):
    green.toggle()

timer = Timer(period=250, callback=blink)
while True:
    time.sleep(1)` },
          { t: 'code', q: 'Count presses with an interrupt. The button is pressed three times, and doesn’t bounce here. After 6 seconds, print the count, as in `Presses: 3`.', setup: EL2_TAPS,
            starter: `from machine import Pin\nimport time\n\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\ncount = 0\n`,
            must: [[/\.irq\s*\(/, 'Ask for the interrupt with `button.irq()`.'], [/global\s+count/, 'Inside the function, say `global count` before changing it.']],
            hint: 'Write `def pressed(pin):` with `global count` and `count += 1`. Then `button.irq(handler=pressed, trigger=Pin.IRQ_FALLING)`, `time.sleep(6)` and `print("Presses:", count)`.',
            sol: `from machine import Pin
import time

button = Pin(16, Pin.IN, Pin.PULL_UP)
count = 0

def pressed(pin):
    global count
    count += 1

button.irq(handler=pressed,
           trigger=Pin.IRQ_FALLING)
time.sleep(6)
print("Presses:", count)` }
        ]
      },
      {
        id: 'el8l3', title: 'Build: a fan that thinks', blurb: 'Three stages: sense and show, act, and obey a button', build: true,
        steps: [
          { t: 'learn', h: 'Everything at once',
            md: 'This build puts the level together: the sensor, the display and the motor, in a loop that never waits, with the button on an interrupt.\n\nThe fan will come on by itself when the room is warm, say so on its screen, and switch off altogether at a press. The starter has the bus, the display and `read_temp()`. On the practice board the sensor warms from 21 to 29 degrees over ten seconds.',
            code: EL2_STAT0 + `
oled.text("Ready", 0, 0)
oled.text(str(read_temp()) + " C", 0, 16)
oled.show()` },
          { t: 'code', near: 0.11, setup: { secs: 4 }, q: 'Stage 1. A loop that never waits: every 500 ms by the clock, read the temperature and show it alone at the top left, rounded to 1 decimal place, as in `21.4 C`. The only pause is `sleep_ms(1)`.', starter: EL2_STAT0,
            mustNot: [[/time\.sleep\s*\(|sleep_ms\s*\(\s*(?:[2-9]|\d\d)/, 'No waiting here: the only pause allowed is `time.sleep_ms(1)`.']],
            nudge: 'The beat is the one from the lesson. What happens on each beat is read, clear, draw and show.',
            hint: '`last = time.ticks_ms()`, then `while True:` with `now = time.ticks_ms()`. `if time.ticks_diff(now, last) >= 500:` set `last = now`, read the temperature, `oled.fill(0)`, `oled.text(str(round(temp, 1)) + " C", 0, 0)` and `oled.show()`. End the loop with `time.sleep_ms(1)`.',
            sol: EL2_STAT1 },
          { t: 'code', carry: true, near: 0.11, setup: { secs: 6 }, tol: 0.06, q: 'Stage 2. Add the fan, with GP10 on PWM and GP11 held low. On each beat: above 24 degrees, run it at full speed and write `Fan on` at x 0, y 16. Otherwise stop it and write `Fan off` there.', starter: EL2_STAT1,
            nudge: 'One decision, with two things to do on each side of it: the motor, and the words.',
            hint: 'Above the loop, `fan = PWM(Pin(10), freq=1000)` and `Pin(11, Pin.OUT).off()`. Before `oled.show()`: `if temp > 24:` with `fan.duty_u16(65535)` and `oled.text("Fan on", 0, 16)`, `else:` with `fan.duty_u16(0)` and `oled.text("Fan off", 0, 16)`.',
            sol: EL2_STAT2 },
          { t: 'code', carry: true, near: 0.11, setup: EL2_OVERRIDE, tol: 0.06, q: 'Stage 3. Add an off switch. A press of the button, caught by an interrupt, flips a variable `auto` between `True` and `False`. On each beat, when `auto` is `False`, stop the fan and write `Off` on the second line, whatever the temperature.', starter: EL2_STAT2,
            must: [[/\.irq\s*\(/, 'Catch the press with `button.irq()`.'], [/global\s+auto/, 'Inside the function, say `global auto` before changing it.']],
            nudge: 'The interrupt only flips the variable. The loop reads it on the next beat, as a third case in front of the other two.',
            hint: '`button = Pin(16, Pin.IN, Pin.PULL_UP)`, `auto = True`, and `def pressed(pin):` with `global auto` and `auto = not auto`. Then `button.irq(handler=pressed, trigger=Pin.IRQ_FALLING)`. In the loop, start the decision with `if not auto:`, stopping the fan and writing `Off`, and turn the old `if` into `elif`.',
            sol: EL2_STAT3,
            why: 'That completes Level 2. A gadget that senses over two wires, shows what it found, moves something, and never keeps its owner waiting. Level 3 goes round the Pico: transistors, power and batteries, and more ways for parts to talk.' }
        ]
      }
    ]
  }
);
