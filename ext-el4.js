/* Electronics, Level 4 (units el13 to el16): a Pico that's connected and remembers.
   Files on the Pico's own drive (writing, reading, appending, CSV logs, main.py and boot.py), Wi-Fi on the Pico W with
   `network.WLAN` and a password kept in `secrets.py`, fetching pages and JSON with `requests`, the time (the RTC, `time.localtime`
   and NTP), a small web page served from the Pico, MQTT in outline, and saving power with `lightsleep` and `deepsleep`, with the
   battery sums. The same practice board as Levels 1 to 3 (course-el.js, ext-el2.js, ext-el3.js, src/core/12-micropython.js), now a
   Pico W on a home network called HomeWiFi, with a drive that holds `secrets.py` unless the step's `files` say otherwise.
   A step's `setup` can also give: `visits` ([[seconds, path]], when a phone on the same Wi-Fi asks for the Pico's page; at 2 and 5 s
   unless it says), `mqtt` ([[seconds, topic, message]] that arrive at the broker for the Pico), `ntp` (how many times the time server
   fails to answer first), `rtc` ('reset' for a clock nobody set, which starts at 1 January 2021), `wifi: false` (the router is off)
   and `weather` (what the pretend weather service says).
   Judging is against the model answer, as before, and then the files it leaves on the drive, the pages the phone gets and the
   messages the broker gets. */
var EL4_SECRETS = '# The home Wi-Fi. Keep this file to yourself.\nSSID = "HomeWiFi"\nPASSWORD = "kettle-on-42"\n';
var EL4_FILES = function (more) { var o = { 'secrets.py': EL4_SECRETS }; Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; }); return o; };
var EL4_TEMPS = 'hour,temp\n6,4.5\n9,6.0\n12,9.5\n15,9.0\n18,7.5\n21,5.5\n';
var EL4_VISITS = 'visit\nvisit\nvisit\nvisit\nvisit\nvisit\nvisit\n';
var EL4_LIGHT0 = `from machine import ADC
import time

light = ADC(26)
`;
var EL4_LIGHT1 = EL4_LIGHT0 + `with open("light.csv", "w") as f:
    f.write("seconds,light\\n")
for s in range(8):
    reading = light.read_u16()
    with open("light.csv", "a") as f:
        f.write(f"{s},{reading}\\n")
    time.sleep(1)
`;
var EL4_LIGHT2 = `from machine import ADC
import time
import os

light = ADC(26)
if "light.csv" not in os.listdir():
    with open("light.csv", "w") as f:
        f.write("seconds,light\\n")
for s in range(8):
    reading = light.read_u16()
    with open("light.csv", "a") as f:
        f.write(f"{s},{reading}\\n")
    time.sleep(1)
`;
var EL4_LIGHT3 = EL4_LIGHT2 + `count = 0
darkest = 65535
with open("light.csv") as f:
    f.readline()
    for line in f:
        parts = line.strip().split(",")
        count += 1
        darkest = min(darkest, int(parts[1]))
print("Readings:", count)
print("Darkest:", darkest)
`;
var EL4_YESTERDAY = { files: EL4_FILES({ 'light.csv': 'seconds,light\n0,60304\n1,59456\n2,58608\n' }) };
var EL4_JOIN = `import network
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
`;
var EL4_WEB = `import network
import time
import requests
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
`;
var EL4_TYPO = { files: EL4_FILES({ 'secrets.py': '# The home Wi-Fi. Keep this file to yourself.\nSSID = "HomeWiFi"\nPASSWORD = "kettle-on-24"\n' }) };
var EL4_WX = { weather: { temp: [[0, 7.5], [10, 6]], sky: 'cloudy' }, secs: 10 };
var EL4_WX0 = `import network
import time
import requests
from machine import Pin, I2C
from ssd1306 import SSD1306_I2C
from secrets import SSID, PASSWORD

`;
var EL4_WX1 = EL4_WX0 + `wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
URL = "http://weather.example/now.json"
r = requests.get(URL)
data = r.json()
r.close()
print(data["temp"], "C,", data["sky"])
`;
var EL4_WX2 = EL4_WX1 + `i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
oled.text(data["place"], 0, 0)
oled.text(str(data["temp"]) + " C", 0, 16)
oled.text(data["sky"], 0, 32)
oled.show()
`;
var EL4_WX3 = EL4_WX0 + `wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = SSD1306_I2C(128, 64, i2c)
URL = "http://weather.example/now.json"
while True:
    r = requests.get(URL)
    data = r.json()
    r.close()
    print(data["temp"], "C,", data["sky"])
    oled.fill(0)
    oled.text(data["place"], 0, 0)
    oled.text(str(data["temp"]) + " C", 0, 16)
    oled.text(data["sky"], 0, 32)
    oled.show()
    time.sleep(3)
`;
var EL4_NTP = `import network
import time
import ntptime
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
`;
var EL4_SRV = `import network
import socket
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
s = socket.socket()
s.bind(("0.0.0.0", 80))
s.listen(1)
`;
var EL4_HEAD = `    cl.send("HTTP/1.0 200 OK\\r\\n")
    cl.send("Content-Type: text/html\\r\\n\\r\\n")
`;
var EL4_MQ = `import network
import time
from umqtt.simple import MQTTClient
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
`;
var EL4_LAMP = { visits: [[3, '/on'], [6, '/off']] };
var EL4_TH = { visits: [[4, '/'], [7, '/']], rtc: 'reset', ntp: 1 };
var EL4_TH0 = `import network
import socket
import time
from machine import Pin, I2C
from secrets import SSID, PASSWORD

i2c = I2C(0, sda=Pin(4), scl=Pin(5))

def read_temp():
    data = i2c.readfrom_mem(0x18, 0x05, 2)
    temp = (data[0] & 0x0F) * 16
    temp += data[1] / 16
    return temp

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
while not wlan.isconnected():
    time.sleep(0.1)
s = socket.socket()
s.bind(("0.0.0.0", 80))
s.listen(1)
`;
var EL4_TH1 = EL4_TH0 + `while True:
    cl, who = s.accept()
    cl.recv(1024)
    temp = round(read_temp(), 1)
` + EL4_HEAD + `    cl.send("<h1>Thermometer</h1>")
    cl.send(f"<p>{temp} C</p>")
    cl.close()
`;
var EL4_TH_NTP = `import ntptime
for i in range(3):
    try:
        ntptime.settime()
        break
    except OSError:
        print("No answer from NTP")
`;
var EL4_TH2 = EL4_TH0.replace('s.listen(1)\n', 's.listen(1)\n' + EL4_TH_NTP) + `while True:
    cl, who = s.accept()
    cl.recv(1024)
    temp = round(read_temp(), 1)
    t = time.localtime()
    at = f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}"
` + EL4_HEAD + `    cl.send("<h1>Thermometer</h1>")
    cl.send(f"<p>{temp} C</p>")
    cl.send(f"<p>at {at}</p>")
    cl.close()
`;
var EL4_TH3 = EL4_TH0.replace('s.listen(1)\n', 's.listen(1)\n' + EL4_TH_NTP) + `while True:
    cl, who = s.accept()
    cl.recv(1024)
    temp = round(read_temp(), 1)
    t = time.localtime()
    at = f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}"
    with open("temps.csv", "a") as f:
        f.write(f"{at},{temp}\\n")
    with open("temps.csv") as f:
        rows = len(f.readlines())
` + EL4_HEAD + `    cl.send("<h1>Thermometer</h1>")
    cl.send(f"<p>{temp} C</p>")
    cl.send(f"<p>at {at}</p>")
    cl.send(f"<p>{rows} readings kept</p>")
    cl.close()
`;
var EL4_LOG0 = `from machine import ADC, deepsleep
import os

light = ADC(26)
`;
var EL4_LOG_COUNT = `count = 0
if "count.txt" in os.listdir():
    with open("count.txt") as f:
        count = int(f.read())
count += 1
with open("count.txt", "w") as f:
    f.write(str(count))
`;
var EL4_LOG1 = EL4_LOG0 + EL4_LOG_COUNT + `reading = light.read_u16()
with open("log.csv", "a") as f:
    f.write(f"{count},{reading}\\n")
deepsleep(2000)
`;
var EL4_LOG2 = EL4_LOG0 + EL4_LOG_COUNT + `if count == 1:
    with open("log.csv", "w") as f:
        f.write("wake,light\\n")
reading = light.read_u16()
with open("log.csv", "a") as f:
    f.write(f"{count},{reading}\\n")
deepsleep(2000)
`;
var EL4_LOG3 = `from machine import ADC, deepsleep
import os
import network
import time
from umqtt.simple import MQTTClient
from secrets import SSID, PASSWORD

light = ADC(26)
` + EL4_LOG_COUNT + `if count == 1:
    with open("log.csv", "w") as f:
        f.write("wake,light\\n")
reading = light.read_u16()
with open("log.csv", "a") as f:
    f.write(f"{count},{reading}\\n")
if count % 3 == 0:
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    wlan.connect(SSID, PASSWORD)
    while not wlan.isconnected():
        time.sleep(0.1)
    c = MQTTClient("logger", "192.168.1.10")
    c.connect()
    c.publish("home/logger/light", str(reading))
    c.disconnect()
    wlan.active(False)
deepsleep(2000)
`;
var EL4_LOGS = { secs: 12 };
COURSE_EL.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'el13', title: 'A Pico that remembers',
    lessons: [
      {
        id: 'el13l1', title: 'Files on the Pico', blurb: 'Writing, reading and listing files that last',
        steps: [
          { t: 'learn', h: 'Memory that forgets',
            md: 'Every program so far has forgotten everything the moment the Pico lost power. Its variables live in RAM, the chip’s working memory, which empties when the power goes.\n\nThe Pico has a second kind of memory: flash, as in a USB stick, which keeps what’s in it with the power off. MicroPython keeps a small drive there: about 1.4 MB on a Pico and 3 MB on a Pico 2, and less on the W boards, whose wireless firmware takes room: 848 KB on a Pico W. Files on the drive stay until a program changes them.\n\nIn Thonny, View then Files shows them, beside the files on your computer.' },
          { t: 'learn', h: 'Writing a file',
            md: '`open()` takes a file’s name and a mode. `"w"` is for writing: it makes the file, or empties it if it’s there already. `write()` puts text in, and `close()` finishes with it. `\\n` ends a line, as `print()` does by itself.\n\nFrom this level on, the practice board is a Pico W, and it shows its drive.',
            code: `f = open("hello.txt", "w")
f.write("Hello from the Pico\\n")
f.close()
print("Saved")` },
          { t: 'learn', h: 'What’s on the drive',
            md: '`os.listdir()` lists the files on the drive. This practice Pico already has one, `secrets.py`, which holds the home Wi-Fi’s name and password. Unit 14 says why it’s kept apart.',
            code: `import os

print(os.listdir())
f = open("hello.txt", "w")
f.write("Hello\\n")
f.close()
print(os.listdir())` },
          { t: 'choice', q: 'A file called `log.txt` already holds ten lines. What does `open("log.txt", "w")` do to it?',
            opts: ['Empties it, ready for new writing', 'Adds new writing after the ten lines', 'Stops with an error, since it exists', 'Opens it to read the ten lines back'], a: 0,
            why: '`"w"` starts the file afresh, so the ten lines are gone. To add to the end of a file, there’s another mode, coming shortly.' },
          { t: 'learn', h: 'Reading it back',
            md: 'With no mode, or `"r"`, a file opens for reading. `read()` gives the whole file as one string, line endings and all.',
            code: `f = open("hello.txt", "w")
f.write("one\\n")
f.write("two\\n")
f.close()

f = open("hello.txt")
print(f.read())
f.close()` },
          { t: 'learn', h: 'with closes it for you',
            md: 'Until a file is closed, what was written to it may still be in the Pico’s memory, waiting. A power cut or a reset then loses it. `with` closes the file at the end of its block, even if something goes wrong inside.\n\nA file can be read a line at a time with `for`. Each line keeps its `\\n`, and `strip()` takes it off.',
            code: `with open("hello.txt", "w") as f:
    f.write("one\\n")
    f.write("two\\n")

with open("hello.txt") as f:
    for line in f:
        print(line.strip())` },
          { t: 'learn', h: 'A file that isn’t there', oops: true,
            md: 'Reading a file that doesn’t exist stops with `OSError: [Errno 2] ENOENT`: error number 2, no such file. Check the spelling of the name, and what’s on the drive with `os.listdir()`.',
            code: `f = open("notes.txt")
print(f.read())` },
          { t: 'learn', h: 'Adding to the end',
            md: '`"a"` is for append: it adds to the end of a file, and makes the file if it isn’t there yet. It’s the mode for a log, which grows a line at a time. `readlines()` gives every line in a list.',
            code: `with open("visits.txt", "a") as f:
    f.write("visit\\n")
with open("visits.txt", "a") as f:
    f.write("visit\\n")
with open("visits.txt") as f:
    print(len(f.readlines()), "visits")` },
          { t: 'blank', q: 'Open a log so that new lines go on the end', code: `with open("log.txt", ___) as f:\n    f.write("reading\\n")`, gaps: ['"a"'],
            opts: ['"a"', '"w"', '"r"', '"x"'],
            why: '`"a"` appends. `"w"` would empty the log first, and `"r"` only reads.' },
          { t: 'learn', h: 'Removing a file',
            md: '`os.remove()` deletes a file, with no bin to fish it out of. `in` checks whether a name is on the list first.',
            code: `import os

with open("old.txt", "w") as f:
    f.write("delete me\\n")
print("old.txt" in os.listdir())
os.remove("old.txt")
print("old.txt" in os.listdir())` },
          { t: 'code', q: 'Write `Pico was here`, as one line, to a new file called `note.txt`. Then open it again, and print what it holds, with the line ending stripped off.',
            starter: ``,
            mustNot: [[/print\s*\(\s*["']Pico was here/, 'Print what the file holds, read back from it, not the words themselves.']],
            hint: '`with open("note.txt", "w") as f:` and `f.write("Pico was here\\n")`. Then `with open("note.txt") as f:` and `print(f.read().strip())`.',
            sol: `with open("note.txt", "w") as f:
    f.write("Pico was here\\n")
with open("note.txt") as f:
    print(f.read().strip())` },
          { t: 'code', q: 'This Pico keeps a line in `visits.txt` for every visit. Add one more line, `visit`, to the end. Then print how many lines the file holds.',
            setup: { files: EL4_FILES({ 'visits.txt': EL4_VISITS }) }, starter: ``,
            must: [[/["']a["']/, 'Add the line with `"a"`, so that the visits already there stay.']],
            mustNot: [[/print\s*\(\s*\d+\s*\)/, 'Count the lines from the file, not by hand.']],
            hint: '`with open("visits.txt", "a") as f:` and `f.write("visit\\n")`. Then open it to read, and `print(len(f.readlines()))`.',
            sol: `with open("visits.txt", "a") as f:
    f.write("visit\\n")
with open("visits.txt") as f:
    print(len(f.readlines()))` }
        ]
      },
      {
        id: 'el13l2', title: 'Logging to CSV', blurb: 'Readings in rows, and a program that runs at power-up',
        steps: [
          { t: 'learn', h: 'Rows and commas',
            md: 'A log is most useful as CSV, comma-separated values. Each line is one row, the values in it are separated by commas, and the first line, the header, names them. A spreadsheet opens CSV as it is, with each value in a column of its own, ready for a chart.',
            code: `readings = [52000, 47400, 42800]
print("seconds,light")
for s in range(3):
    print(str(s) + "," + str(readings[s]))` },
          { t: 'learn', h: 'Numbers into text, neatly',
            md: 'An f-string makes the joining shorter. Put `f` before the quotes, and anything inside curly brackets is worked out and turned into text. MicroPython on a Pico understands them.',
            code: `s = 4
reading = 33600
row = f"{s},{reading}\\n"
print(row, end="")
print(len(row), "characters")` },
          { t: 'learn', h: 'A log that grows',
            md: 'The header goes in once, with `"w"`. Then each reading opens the file with `"a"`, adds its row, and closes it again. If the power goes, only the row being written can be lost.',
            code: `from machine import ADC
import time

light = ADC(26)
with open("light.csv", "w") as f:
    f.write("seconds,light\\n")
for s in range(4):
    reading = light.read_u16()
    with open("light.csv", "a") as f:
        f.write(f"{s},{reading}\\n")
    time.sleep(1)
with open("light.csv") as f:
    print(f.read())` },
          { t: 'choice', q: 'Why does a logger open the file, add a row and close it every time, rather than keep it open?',
            opts: ['A power cut then loses at most the row being written', 'A file that is kept open fills the drive much faster', 'Each row has to be read back before it can be written', 'MicroPython can only write to a file once while it’s open'], a: 0,
            why: 'Closing makes sure the row has reached the drive. A file left open may hold rows in memory, and lose them all if the power goes.' },
          { t: 'learn', h: 'Reading a log back',
            md: 'This Pico has yesterday’s temperatures in `temps.csv`. `readline()` reads the header, to skip it. Then each row is split at its comma into two strings, which can be given two names at once, and `float()` turns the temperature back into a number.',
            setup: { files: EL4_FILES({ 'temps.csv': EL4_TEMPS }) },
            code: `total = 0
count = 0
with open("temps.csv") as f:
    f.readline()
    for line in f:
        hour, temp = line.strip().split(",")
        total += float(temp)
        count += 1
print(count, "readings")
print("Average:", round(total / count, 1))` },
          { t: 'spot', q: 'Every reading in this log ends up on one long line. Which line is wrong?',
            code: `for s in range(10):\n    v = light.read_u16()\n    with open("log.csv", "a") as f:\n        f.write(str(s) + "," + str(v))\n    time.sleep(1)`, a: 4,
            why: 'Each row needs a line ending of its own: `f.write(str(s) + "," + str(v) + "\\n")`. `write()` adds nothing by itself, unlike `print()`.' },
          { t: 'learn', h: 'How long the drive lasts',
            md: 'A drive fills a row at a time. A row of 11 bytes once a minute is under 16 KB a day, so a Pico W’s 848 KB lasts nearly two months, a little less with programs on it too.\n\nFlash also wears a little with each write. The file system MicroPython uses on a Pico, littlefs, spreads its writes over the whole drive, so that no part wears out first. Still, log as often as you need, not as often as you can.',
            code: `drive = 848 * 1024     # a Pico W
row = len("1440,45000\\n")
per_day = row * 24 * 60
print(per_day, "bytes a day")
print(drive // per_day, "days")` },
          { t: 'type', q: 'A row takes 20 bytes, and one is written every minute. How many bytes is that a day?', answers: ['28800', '28,800', '28800 bytes', '28,800 bytes'],
            why: 'There are 24 × 60 = 1,440 minutes in a day, and 1,440 × 20 is 28,800 bytes.' },
          { t: 'learn', h: 'main.py',
            md: 'So far, Thonny has sent each program to the Pico and run it there. Save it on the Pico’s drive as `main.py` instead (in Thonny, File then Save as, then Raspberry Pi Pico) and MicroPython runs it every time the Pico powers up, with no computer at all. That’s how a logger runs from batteries in a shed.\n\nThonny’s Stop button still interrupts it, so it can be changed. The practice board runs your programs as `main.py`.' },
          { t: 'learn', h: 'boot.py first',
            md: 'If the drive also has `boot.py`, MicroPython runs that first, at every start, and then `main.py`. It’s for setting things up, and it should always come to an end. Many people leave it out, and set things up at the top of `main.py`.\n\nThis practice Pico has a `boot.py` that prints a line.',
            setup: { files: EL4_FILES({ 'boot.py': 'print("boot.py runs first")\n' }) },
            code: `print("then main.py")` },
          { t: 'choice', q: 'A Pico’s drive holds `boot.py` and `main.py`. What happens when it’s plugged into a battery?',
            opts: ['`boot.py` runs, and then `main.py`', '`main.py` runs, and then `boot.py`', 'Only `main.py` runs, as it’s the program', 'Nothing runs until Thonny presses Run'], a: 0,
            why: 'At every start, MicroPython runs `boot.py` if there is one, then `main.py`. No computer is needed for either.' },
          { t: 'code', q: '`temps.csv` holds a day’s temperatures, under a header. Print the highest, and the average to 1 decimal place, as in `Highest: 9.5` and `Average: 7.0`.',
            setup: { files: EL4_FILES({ 'temps.csv': 'hour,temp\n6,3.5\n9,5.0\n12,8.5\n15,10.0\n18,7.5\n21,4.5\n' }) },
            starter: ``,
            must: [[/open\s*\(/, 'Read the temperatures from `temps.csv`.']],
            hint: 'Skip the header with `f.readline()`. For each line, `hour, temp = line.strip().split(",")`, then keep a `total`, a `count` and the `highest` so far, with `float(temp)`. Then print `max` and `round(total / count, 1)`.',
            sol: `total = 0
count = 0
highest = -100
with open("temps.csv") as f:
    f.readline()
    for line in f:
        hour, temp = line.strip().split(",")
        total += float(temp)
        count += 1
        highest = max(highest, float(temp))
print("Highest:", highest)
print("Average:", round(total / count, 1))` },
          { t: 'code', q: 'Log the supply on VSYS. Write a header, `seconds,volts`, to `battery.csv`. Then every second, five times, add a row with the seconds and the voltage from `ADC(29)`, rounded to 2 decimal places, as in `0,4.5`.',
            setup: { vsys: [[0, 4.5], [10, 3.3]] }, near: 0.02,
            starter: `from machine import ADC\nimport time\n\nvsys = ADC(29)\n`,
            hint: 'Write the header with `"w"`. Then `for s in range(5):` work out `volts = vsys.read_u16() * 3.3 / 65535 * 3`, open the file with `"a"`, write `f"{s},{round(volts, 2)}\\n"`, and `time.sleep(1)`.',
            sol: `from machine import ADC
import time

vsys = ADC(29)
with open("battery.csv", "w") as f:
    f.write("seconds,volts\\n")
for s in range(5):
    volts = vsys.read_u16() * 3.3 / 65535 * 3
    with open("battery.csv", "a") as f:
        f.write(f"{s},{round(volts, 2)}\\n")
    time.sleep(1)` }
        ]
      },
      {
        id: 'el13l3', title: 'Build: a light logger', blurb: 'Three stages: a log, yesterday’s log kept, and the log read back', build: true,
        steps: [
          { t: 'learn', h: 'A record of the dusk',
            md: 'A logger on a windowsill, writing down the light as it fades, so that the evening can be looked at afterwards. On the practice board the light falls from bright to dark over ten seconds.\n\nThis build has three stages, and your code carries over.',
            code: EL4_LIGHT0 + `print(light.read_u16())` },
          { t: 'code', q: 'Stage 1. Write a header, `seconds,light`, to a new file `light.csv`. Then every second, eight times, add a row: the seconds so far and the light reading, as in `0,51996`. Open the file for each row, and close it straight after.',
            starter: EL4_LIGHT0,
            nudge: 'The header goes in once, before the loop. Each time round, read, append one row, and wait.',
            hint: '`with open("light.csv", "w") as f:` and write `"seconds,light\\n"`. Then `for s in range(8):` with `reading = light.read_u16()`, `with open("light.csv", "a") as f:` and `f.write(f"{s},{reading}\\n")`, then `time.sleep(1)`.',
            sol: EL4_LIGHT1 },
          { t: 'code', carry: true, setup: EL4_YESTERDAY, q: 'Stage 2. Yesterday’s `light.csv` is already on the Pico, header and all. Write the header only when the file isn’t there yet, and add today’s rows after yesterday’s.',
            starter: EL4_LIGHT1,
            must: [[/listdir\s*\(/, 'Check whether the file is there with `os.listdir()`.']],
            nudge: 'One check, round the part that writes the header. Everything else stays as it is.',
            hint: 'Add `import os`. Put the header’s two lines inside `if "light.csv" not in os.listdir():`.',
            sol: EL4_LIGHT2 },
          { t: 'code', carry: true, setup: EL4_YESTERDAY, q: 'Stage 3. When the eight new readings are in, read the whole file back. Skip the header, and print how many readings it holds and the darkest of them, as in `Readings: 11` and `Darkest: 19764`.',
            starter: EL4_LIGHT2,
            mustNot: [[/print\s*\(\s*["']Darkest:\s*\d/, 'Work the darkest out from the file, not by hand.']],
            nudge: 'Read the header line to skip it. Then each line is split at its comma, counted, and its reading compared with the darkest so far.',
            hint: 'After the loop: `count = 0` and `darkest = 65535`. Open the file, `f.readline()`, then `for line in f:` with `parts = line.strip().split(",")`, `count += 1` and `darkest = min(darkest, int(parts[1]))`. Print both.',
            sol: EL4_LIGHT3,
            why: 'A log that survives the power going off, keeps yesterday’s rows, and can be read back and summed up. Next, the Pico joins the Wi-Fi.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'el14', title: 'On the Wi-Fi',
    lessons: [
      {
        id: 'el14l1', title: 'Joining the Wi-Fi', blurb: 'The Pico W, its statuses, and a password kept apart',
        steps: [
          { t: 'learn', h: 'The W boards', fig: 'el-wifi',
            md: 'A Pico W or a Pico 2 W has a second chip beside the main one: an Infineon CYW43439, for Wi-Fi and Bluetooth. Its Wi-Fi works on the 2.4 GHz band only, so a network that’s only on 5 GHz is invisible to it. A Pico 2 W costs about £7.\n\nThe W boards need MicroPython built for them, which has a `network` module. Their own LED is wired to the wireless chip, which is why it’s `Pin("LED")` and not a GP number.\n\nThe practice board is a Pico W, in a house whose Wi-Fi is called `HomeWiFi`.' },
          { t: 'learn', h: 'What’s in range',
            md: '`network.WLAN(network.STA_IF)` is the Pico’s Wi-Fi as a station: something that joins a network, as a phone does. `active(True)` switches the wireless chip on, and `scan()` lists the networks in range, each as a tuple. Its name comes first, as bytes, and the strength of its signal fourth, in dBm: closer to 0 is stronger, so −50 is good and −80 is weak.',
            code: `import network

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
for net in wlan.scan():
    print(net[0].decode(), net[3])` },
          { t: 'choice', q: 'A router has two networks, `HomeWiFi` on 2.4 GHz and `HomeWiFi-5G` on 5 GHz. Why does only one show in a Pico W’s scan?',
            opts: ['Its wireless chip only works on 2.4 GHz', 'A scan only shows the strongest network', 'Names with a dash in them are left out', 'It only finds networks it has joined before'], a: 0,
            why: 'The CYW43439 on the W boards works on the 2.4 GHz band alone. Most home routers offer both, so the Pico W joins the 2.4 GHz one.' },
          { t: 'learn', h: 'A password kept apart',
            md: 'Programs get shared: pasted into a forum, put on GitHub, sent to a friend. A password typed into one goes with it, and can’t be taken back. So the Wi-Fi’s name and password live in a file of their own, `secrets.py`, saved on the Pico and nowhere public, and the program imports them, as it would any module.\n\nIf your programs go into Git, put `secrets.py` in the `.gitignore` file, so that it’s never committed. And never print the password.',
            code: `from secrets import SSID

print("Joining", SSID)` },
          { t: 'learn', h: 'Joining',
            md: '`connect()` starts the joining, and returns at once. It takes a couple of seconds. `isconnected()` says `True` once the Pico has joined and has an address of its own on the network, which the router gives it. `ipconfig("addr4")` gives that address, and its netmask. Older programs use `ifconfig()` for the same, which still works.',
            code: EL4_JOIN + `print("Connected", wlan.ipconfig("addr4")[0])` },
          { t: 'learn', h: 'Its status',
            md: '`status()` says how it’s getting on, as a number with a name in the `network` module: `STAT_IDLE`, 0, before it’s asked to join; `STAT_CONNECTING`, 1, while it joins; 2 once it has joined and is waiting for an address; and `STAT_GOT_IP`, 3, once it has one. There are names for failures too, such as `STAT_WRONG_PASSWORD`, which is −3.',
            code: `import network
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
print(wlan.status())
wlan.connect(SSID, PASSWORD)
for i in range(6):
    print(wlan.status())
    time.sleep(0.5)` },
          { t: 'type', q: 'What number does `wlan.status()` give once the Pico has its address?', answers: ['3', 'STAT_GOT_IP', 'network.STAT_GOT_IP'],
            why: '3, which the `network` module names `STAT_GOT_IP`. `isconnected()` is `True` from then on.' },
          { t: 'learn', h: 'Not switched on', oops: true,
            md: 'Asking it to join before `active(True)` stops with `OSError: [Errno 1] EPERM`: not permitted. The wireless chip is still off.',
            code: `import network
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.connect(SSID, PASSWORD)` },
          { t: 'learn', h: 'Not for ever',
            md: 'With a wrong password, or a network that isn’t there, a Pico W keeps trying, and MicroPython’s own guide to the Pico says that `status()` stays at `STAT_CONNECTING` all the while. So a program waits for a while, then gives up and says so, rather than wait for ever.\n\nHere the password in `secrets.py` has a typo.',
            setup: EL4_TYPO,
            code: `import network
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
for i in range(10):
    if wlan.isconnected():
        break
    time.sleep(0.5)
print(wlan.status(), wlan.isconnected())` },
          { t: 'code', q: 'Join the home Wi-Fi with the name and password in `secrets.py`. Wait until it’s connected, then print its address, as in `Connected 192.168.1.42`.',
            starter: `import network\nimport time\n\n`,
            must: [[/from\s+secrets\s+import|import\s+secrets/, 'Import the name and password from `secrets.py`.']],
            mustNot: [[/kettle|["']HomeWiFi["']/, 'Keep the name and password in `secrets.py`, and import them: don’t type them into the program.']],
            hint: '`from secrets import SSID, PASSWORD`. Make `wlan`, switch it on with `active(True)`, `connect(SSID, PASSWORD)`, then `while not wlan.isconnected():` with `time.sleep(0.1)`. Print `"Connected"` and `wlan.ipconfig("addr4")[0]`.',
            sol: EL4_JOIN + `print("Connected", wlan.ipconfig("addr4")[0])` },
          { t: 'code', q: 'Tonight the router is off. Try to join, checking ten times, half a second apart. Print `Connected` and the address if it joins, or `No Wi-Fi` if it doesn’t.',
            setup: { wifi: false }, tol: 0.1,
            starter: `import network\nimport time\nfrom secrets import SSID, PASSWORD\n\n`,
            must: [[/isconnected\s*\(|status\s*\(/, 'Ask the Wi-Fi whether it has joined, with `isconnected()`.']],
            hint: 'After `connect()`, `for i in range(10):` with `if wlan.isconnected(): break` and `time.sleep(0.5)`. Then `if wlan.isconnected():` print `"Connected"` and the address, `else:` print `"No Wi-Fi"`.',
            sol: `import network
import time
from secrets import SSID, PASSWORD

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
wlan.connect(SSID, PASSWORD)
for i in range(10):
    if wlan.isconnected():
        break
    time.sleep(0.5)
if wlan.isconnected():
    ip = wlan.ipconfig("addr4")[0]
    print("Connected", ip)
else:
    print("No Wi-Fi")` }
        ]
      },
      {
        id: 'el14l2', title: 'Fetching from the internet', blurb: 'requests, status codes, and JSON',
        steps: [
          { t: 'learn', h: 'Asking a server', fig: 'el-http',
            md: 'A web page, or the latest weather, comes from a server. The Pico sends a request for an address, its URL, and the server answers with a status code and a body: the page, or the data. That’s HTTP.\n\nMicroPython for the W boards has `requests` built in for it. The practice Wi-Fi reaches a pretend internet with a weather service on it, at `weather.example`. Names that end in `.example` are set aside for examples, so they can never belong to anyone.' },
          { t: 'learn', h: 'A first request',
            md: '`requests.get()` sends the request and waits for the answer. `status_code` is 200 when all went well, and `text` is the body, as a string.',
            code: EL4_WEB + `URL = "http://weather.example/now.txt"
r = requests.get(URL)
print(r.status_code)
print(r.text)
r.close()` },
          { t: 'choice', q: 'A request comes back with a `status_code` of 404. What does that mean?',
            opts: ['There’s nothing at that address on the server', 'The page arrived, and 404 is how long it is', 'The Pico has lost its Wi-Fi connection', 'The server is busy, so try again shortly'], a: 0,
            why: '404 is Not Found: the server is there, but has nothing at that address. A missing connection never reaches a server to get a status at all.' },
          { t: 'learn', h: 'Close what you open',
            md: 'Each answer holds a connection, and some of the Pico’s memory, until it’s closed, and the Pico can only keep a few at once. So read the answer, then `close()` it: once it’s closed, the answer has gone. `with` closes it at the end of its block.',
            code: EL4_WEB + `URL = "http://weather.example/now.txt"
with requests.get(URL) as r:
    print(r.text)` },
          { t: 'learn', h: 'Data in JSON',
            md: 'Data for programs usually comes as JSON, which looks like Python’s dictionaries and lists. `json()` turns the answer into them, so that a value can be picked out by its key.',
            code: EL4_WEB + `URL = "http://weather.example/now.json"
r = requests.get(URL)
data = r.json()
r.close()
print(data)
print(data["temp"], "C")` },
          { t: 'blank', q: 'Print the temperature from the weather’s JSON', code: `data = r.json()\nprint(data[___], "C")`, gaps: ['"temp"'],
            opts: ['"temp"', 'temp', '"7.5"', '[temp]'],
            why: 'A key is a string, so it goes in quotes: `data["temp"]`. Without them, Python looks for a variable called `temp`.' },
          { t: 'learn', h: 'A list inside',
            md: 'JSON can hold a list as well. The forecast has one, of hours, and each hour is a dictionary of its own.',
            code: EL4_WEB + `URL = "http://weather.example/hours.json"
r = requests.get(URL)
data = r.json()
r.close()
for h in data["hours"]:
    print(h["hour"], h["temp"], h["rain"])` },
          { t: 'learn', h: 'A name it can’t find', oops: true,
            md: 'A mistyped name stops with `OSError: -2`. The router’s DNS, which turns names into addresses, didn’t know it. Check the spelling, and that the Pico is connected before it asks.',
            code: EL4_WEB + `URL = "http://weather.exmaple/now.txt"
r = requests.get(URL)` },
          { t: 'learn', h: 'Encrypted, but not checked',
            md: '`requests` fetches `https://` addresses too, and the conversation is then encrypted. But MicroPython’s `requests` doesn’t check the server’s certificate, the proof of who it is. So an `https` answer is private, but not proven. Keep that in mind before sending anything that matters.' },
          { t: 'code', q: 'Fetch `http://weather.example/now.json`, and print the place and the temperature, as in `Greenwich: 7.5 C`.',
            setup: { weather: { temp: 4.5 } },
            starter: EL4_WEB,
            mustNot: [[/print\s*\(\s*f?["']Greenwich/, 'Print the place from the data, not typed in.']],
            hint: '`URL = "http://weather.example/now.json"`, then `r = requests.get(URL)`, `data = r.json()` and `r.close()`. Then `print(data["place"] + ":", data["temp"], "C")`.',
            sol: EL4_WEB + `URL = "http://weather.example/now.json"
r = requests.get(URL)
data = r.json()
r.close()
print(data["place"] + ":", data["temp"], "C")` },
          { t: 'code', q: 'Fetch the forecast from `http://weather.example/hours.json`, and print the hour when rain is most likely, as in `Rain most likely at 13:00`.',
            setup: { weather: { hours: [[9, 6, 20], [10, 7, 60], [11, 7.5, 40], [12, 8, 10]] } },
            starter: EL4_WEB,
            mustNot: [[/print\s*\(\s*f?["']Rain most likely at \d/, 'Work the hour out from the data.']],
            hint: 'Keep the `best` hour so far, starting with the first. `for h in data["hours"]:` and `if h["rain"] > best["rain"]:` then `best = h`. Then `hour = best["hour"]` and `print(f"Rain most likely at {hour}:00")`.',
            sol: EL4_WEB + `URL = "http://weather.example/hours.json"
r = requests.get(URL)
data = r.json()
r.close()
best = data["hours"][0]
for h in data["hours"]:
    if h["rain"] > best["rain"]:
        best = h
hour = best["hour"]
print(f"Rain most likely at {hour}:00")` }
        ]
      },
      {
        id: 'el14l3', title: 'Build: a weather display', blurb: 'Three stages: fetch it, show it, keep it fresh', build: true,
        steps: [
          { t: 'learn', h: 'Weather on the wall',
            md: 'A little screen by the door that says what it’s like outside, fetched from a weather service over the Wi-Fi. On the practice board it’s getting colder as the evening comes on.\n\nThis build has three stages, and your code carries over.',
            setup: EL4_WX,
            code: EL4_WX0 + `print(SSID)` },
          { t: 'code', setup: EL4_WX, q: 'Stage 1. Join the Wi-Fi with the name and password from `secrets.py`. Then fetch `http://weather.example/now.json`, and print the temperature and the sky, as in `7.5 C, cloudy`.',
            starter: EL4_WX0,
            mustNot: [[/kettle|["']HomeWiFi["']/, 'Use the name and password imported from `secrets.py`.']],
            nudge: 'First the joining, with its wait. Then one request, its JSON, and a close.',
            hint: 'Make `wlan`, `active(True)`, `connect(SSID, PASSWORD)`, and wait with `while not wlan.isconnected():`. Then keep the address in `URL`, and `r = requests.get(URL)`, `data = r.json()`, `r.close()` and `print(data["temp"], "C,", data["sky"])`.',
            sol: EL4_WX1 },
          { t: 'code', carry: true, setup: EL4_WX, q: 'Stage 2. Show it on the display too: the place at the top left, the temperature followed by ` C` at y 16, and the sky at y 32.',
            starter: EL4_WX1,
            nudge: 'The display is set up as in Level 2. Its words are strings, so a number goes through `str()`.',
            hint: '`i2c = I2C(0, sda=Pin(4), scl=Pin(5))` and `oled = SSD1306_I2C(128, 64, i2c)`. Then `oled.text(data["place"], 0, 0)`, `oled.text(str(data["temp"]) + " C", 0, 16)`, `oled.text(data["sky"], 0, 32)` and `oled.show()`.',
            sol: EL4_WX2 },
          { t: 'code', carry: true, setup: EL4_WX, near: 0.1, q: 'Stage 3. Keep it fresh: fetch the weather again every 3 seconds, for ever, and redraw the whole display each time. A real weather service would want ten minutes or more between fetches.',
            starter: EL4_WX2,
            nudge: 'Join once, and set the display up once. The fetching, the printing and the drawing go into a loop, with a clear first and a wait at the end.',
            hint: 'Move the display’s set-up above the request. Put the request, the print and the drawing inside `while True:`, start the drawing with `oled.fill(0)`, and end the loop with `time.sleep(3)`.',
            sol: EL4_WX3,
            why: 'A screen that keeps itself up to date from the internet, joined with a password that never appears in the program. Next, the Pico gets the time of day, and serves a page of its own.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'el15', title: 'The time, and pages of its own',
    lessons: [
      {
        id: 'el15l1', title: 'What time is it?', blurb: 'The clock, the date, and NTP',
        steps: [
          { t: 'learn', h: 'Two clocks',
            md: '`time.ticks_ms()` counts from the moment the Pico started. It’s right for measuring how long something takes, but it knows nothing of the date. For that the Pico has a real-time clock, the RTC, which keeps the date and the time of day.\n\nAt power-up, MicroPython starts the RTC at midnight on 1 January 2021. When Thonny connects, it sets it to your computer’s time, unless its settings say not to. On the practice board, Thonny set it at 10:15 on 10 December 2026.' },
          { t: 'learn', h: 'The time as a tuple',
            md: '`time.localtime()` gives eight numbers in a tuple: the year, the month, the day, the hours, the minutes and the seconds, then the day of the week, from 0 for Monday, and the day of the year.',
            code: `import time

t = time.localtime()
print(t)
print("Day", t[2], "of month", t[1])
print("Time", t[3], t[4], t[5])` },
          { t: 'learn', h: 'A tidy time',
            md: 'In an f-string, `:02d` after a whole number pads it to two digits with a 0 in front, as clocks do: `5` becomes `05`.',
            code: `import time

t = time.localtime()
print(f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}")
print(f"{5:02d}")` },
          { t: 'blank', q: 'Print the minutes as two digits, as a clock does', code: `t = time.localtime()\nprint(f"{t[4]:___}")`, gaps: ['02d'],
            opts: ['02d', '2', '.2f', '00'],
            why: '`:02d` means a whole number, two digits wide, with 0s in front where needed. `.2f` is for two decimal places.' },
          { t: 'choice', q: 'A Pico runs from batteries, and nobody has set its clock. What date does `time.localtime()` give?',
            opts: ['1 January 2021, when MicroPython started the clock', 'Today’s date, kept by a clock inside the battery', 'The date the program was saved on the Pico', 'No date at all: it stops with an error'], a: 0,
            why: 'MicroPython starts the RTC at 1 January 2021, and nothing sets it unless Thonny, NTP or the program does. A Pico has no battery of its own for the clock.' },
          { t: 'learn', h: 'Seconds since 1970',
            md: '`time.time()` is the time as one number: the seconds since the start of 1970. Times as numbers are easy to add to and take away, and `time.localtime()` turns one back into a tuple.',
            code: `import time

now = time.time()
print(now)
later = now + 90 * 60
print(time.localtime(later)[3:5])` },
          { t: 'learn', h: 'The time from the internet',
            md: 'Away from Thonny, a Pico can ask for the time itself, over the Wi-Fi. NTP, the Network Time Protocol, asks a time server: `ntptime.settime()` asks the servers at `pool.ntp.org`, and sets the RTC.\n\nIt sets it to UTC, the time at Greenwich with no summer time. In the UK that’s right in winter; from the end of March to the end of October, British Summer Time is an hour ahead. This Pico’s clock was never set.',
            setup: { rtc: 'reset' },
            code: EL4_NTP + `print(time.localtime()[:3])
ntptime.settime()
print(time.localtime()[:3])` },
          { t: 'learn', h: 'No answer', oops: true,
            md: 'A time server that doesn’t answer within a second stops it with `OSError: [Errno 110] ETIMEDOUT`: timed out. Over Wi-Fi a message is lost now and then, so this happens in real life.',
            setup: { rtc: 'reset', ntp: 1 },
            code: EL4_NTP + `ntptime.settime()
print(time.localtime())` },
          { t: 'learn', h: 'Trying again',
            md: '`try` and `except OSError` catch the error, so that the loop can go round again, and `break` leaves the loop once it has worked. Three tries is plenty.',
            setup: { rtc: 'reset', ntp: 1 },
            code: EL4_NTP + `for i in range(3):
    try:
        ntptime.settime()
        print("Clock set")
        break
    except OSError:
        print("No answer, trying again")
print(time.localtime()[:6])` },
          { t: 'learn', h: 'The clock itself',
            md: 'The RTC can be read and set directly, through `machine.RTC()`. Its `datetime()` uses a different order: the day of the week comes fourth, before the hours, and the last number is for fractions of a second. Setting it takes all eight; the Pico works the day of the week out for itself.',
            code: `from machine import RTC
import time

rtc = RTC()
print(rtc.datetime())
rtc.datetime((2026, 12, 25, 0, 9, 30, 0, 0))
print(time.localtime())` },
          { t: 'code', q: 'Print the date and the time, as in `2026-12-10 10:15:00`, with two digits for everything after the year.',
            setup: { rtc: [2026, 12, 10, 9, 5, 7] },
            starter: `import time\n\n`,
            hint: '`t = time.localtime()`. Then `date = f"{t[0]}-{t[1]:02d}-{t[2]:02d}"`, the same for the time with colons, and `print(date, clock)`.',
            sol: `import time

t = time.localtime()
date = f"{t[0]}-{t[1]:02d}-{t[2]:02d}"
clock = f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}"
print(date, clock)` },
          { t: 'code', q: 'This Pico’s clock was never set. Set it from NTP, trying up to three times, then print the time, as in `10:15:03`.',
            setup: { rtc: 'reset', ntp: 1 },
            starter: EL4_NTP,
            must: [[/settime\s*\(/, 'Set the clock with `ntptime.settime()`.'], [/except\s+OSError/, 'Catch the time-out with `except OSError`, so that it can try again.']],
            hint: '`for i in range(3):` with `try:`, `ntptime.settime()` and `break`, and `except OSError:` with `pass`. Then `t = time.localtime()` and print it with `:02d`.',
            sol: EL4_NTP + `for i in range(3):
    try:
        ntptime.settime()
        break
    except OSError:
        pass
t = time.localtime()
print(f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}")` }
        ]
      },
      {
        id: 'el15l2', title: 'A page from the Pico', blurb: 'A small web server, and MQTT in outline',
        steps: [
          { t: 'learn', h: 'The Pico as a server',
            md: 'Now the other way round: the Pico as the server, and a phone’s browser asking. The Pico listens on port 80, the usual one for web pages, and a phone on the same Wi-Fi visits its address. On the practice board, a phone visits `http://192.168.1.42/` at 3 and 6 seconds.\n\nThe pieces come from `socket`, which everything on a network is built on: `bind()` chooses the port, with the address `0.0.0.0` for any of the Pico’s own, `listen()` starts listening, and `accept()` waits for a visitor.' },
          { t: 'learn', h: 'A page',
            md: '`accept()` gives a new socket for each visit, and the visitor’s address. `recv()` reads what the browser asked for. The answer starts with a status line and a header saying what’s coming, then a blank line. The page follows, and `close()` ends the visit.',
            code: EL4_SRV + `while True:
    cl, addr = s.accept()
    print("Visit from", addr[0])
    request = cl.recv(1024)
` + EL4_HEAD + `    cl.send("<h1>Hello from the Pico</h1>")
    cl.close()` },
          { t: 'choice', q: 'Why does the Pico send `HTTP/1.0 200 OK` before the page?',
            opts: ['It tells the browser the request worked, and a page follows', 'It tells the phone which Wi-Fi network the Pico is on', 'It turns the page’s words from bytes into text', 'It asks the phone to send its request a second time'], a: 0,
            why: 'Every HTTP answer starts with a status line: the version, the code and its words. 200 OK says all is well; 404 would say there’s no such page.' },
          { t: 'learn', h: 'Which page?',
            md: 'The request’s first line says what the browser wants, as in `GET /on HTTP/1.1`. The second word is the path, so splitting at the spaces finds it. Here a phone visits `/on`, then `/off`, and the LED follows.',
            setup: EL4_LAMP,
            code: `from machine import Pin
` + EL4_SRV + `led = Pin("LED", Pin.OUT)
while True:
    cl, addr = s.accept()
    request = cl.recv(1024).decode()
    path = request.split(" ")[1]
    if path == "/on":
        led.on()
    elif path == "/off":
        led.off()
` + EL4_HEAD + `    cl.send("<p>Light " + path[1:] + "</p>")
    cl.close()` },
          { t: 'spot', q: 'The phone shows this page’s words, but its browser keeps on loading for ever. Which line has something missing after it?',
            code: `while True:\n    cl, addr = s.accept()\n    cl.recv(1024)\n    cl.send("HTTP/1.0 200 OK\\r\\n")\n    cl.send("Content-Type: text/html\\r\\n\\r\\n")\n    cl.send("<h1>Hello</h1>")`, a: 6,
            why: 'With HTTP/1.0, closing the connection is how the browser knows the page has ended. `cl.close()` goes after the last `send()`.' },
          { t: 'learn', h: 'Only at home',
            md: 'A page like this has no password: anyone on the same Wi-Fi can open it, and change what it changes. That’s fine for a light on your desk. Never make a Pico’s page reachable from the internet by forwarding a port on your router. If your router has a guest network, gadgets are safer on it, away from your computers.' },
          { t: 'learn', h: 'MQTT, in outline', fig: 'el-mqtt',
            md: 'Many home gadgets don’t serve pages at all. They use MQTT, where every message goes through a broker: a program such as Mosquitto, often on a Raspberry Pi at home. A gadget publishes a message to a topic, a name such as `home/garden/temp`, and the broker passes it on to everything that has subscribed to that topic: a phone app, a dashboard, another Pico.\n\nMicroPython’s `umqtt.simple` does it. On a real Pico it’s installed once, with Thonny’s Manage packages or `mpremote mip install umqtt.simple`. The practice Pico has it, and a broker at 192.168.1.10.' },
          { t: 'learn', h: 'Publishing',
            md: '`MQTTClient()` takes a name for this gadget and the broker’s address. `connect()`, then `publish()` with a topic and a message, as text, and `disconnect()` at the end.',
            code: EL4_MQ + `c = MQTTClient("pico", "192.168.1.10")
c.connect()
for i in range(3):
    c.publish("home/desk/count", str(i))
    time.sleep(1)
c.disconnect()` },
          { t: 'choice', q: 'What does an MQTT broker do?',
            opts: ['Passes each message to everything subscribed to its topic', 'Stores the web pages that the Pico serves to phones', 'Gives each device on the home network its address', 'Turns the name of a topic into a server’s address'], a: 0,
            why: 'Gadgets never talk to each other directly: each publishes to the broker, and the broker hands the message on to whoever subscribed to that topic.' },
          { t: 'learn', h: 'Listening for messages',
            md: 'To hear messages, a gadget gives the client a function with `set_callback()`, and subscribes to a topic. Then `check_msg()`, called often, runs the function for anything that has arrived, with the topic and the message as bytes. Here a phone app sends `on`, then `off`.',
            setup: { mqtt: [[3, 'home/desk/lamp', 'on'], [6, 'home/desk/lamp', 'off']] },
            code: `from machine import Pin
` + EL4_MQ + `led = Pin("LED", Pin.OUT)

def heard(topic, msg):
    print(topic, msg)
    led.value(msg == b"on")

c = MQTTClient("pico", "192.168.1.10")
c.set_callback(heard)
c.connect()
c.subscribe("home/desk/lamp")
while True:
    c.check_msg()
    time.sleep(0.1)` },
          { t: 'code', q: 'Serve a page that shows the light, read at the moment of each visit: `<h1>Light</h1>`, then the reading in a `<p>`.',
            starter: `from machine import ADC
` + EL4_SRV + `light = ADC(26)
`,
            must: [[/accept\s*\(/, 'Wait for each visit with `s.accept()`.']],
            hint: 'In `while True:`, `cl, addr = s.accept()` and `cl.recv(1024)`. Read the light, then send the status line, the header, `"<h1>Light</h1>"` and `"<p>" + str(reading) + "</p>"`, and `cl.close()`.',
            sol: `from machine import ADC
` + EL4_SRV + `light = ADC(26)
while True:
    cl, addr = s.accept()
    cl.recv(1024)
    reading = light.read_u16()
` + EL4_HEAD + `    cl.send("<h1>Light</h1>")
    cl.send("<p>" + str(reading) + "</p>")
    cl.close()` },
          { t: 'code', q: 'Publish the light reading to `home/desk/light`, every 2 seconds, four times. Then disconnect.',
            starter: `from machine import ADC
` + EL4_MQ + `light = ADC(26)
`,
            hint: '`c = MQTTClient("pico", "192.168.1.10")` and `c.connect()`. Then `for i in range(4):` with `c.publish("home/desk/light", str(light.read_u16()))` and `time.sleep(2)`. Then `c.disconnect()`.',
            sol: `from machine import ADC
` + EL4_MQ + `light = ADC(26)
c = MQTTClient("pico", "192.168.1.10")
c.connect()
for i in range(4):
    reading = light.read_u16()
    c.publish("home/desk/light", str(reading))
    time.sleep(2)
c.disconnect()` }
        ]
      },
      {
        id: 'el15l3', title: 'Build: a thermometer on the web', blurb: 'Three stages: a page, the time, and a record', build: true,
        steps: [
          { t: 'learn', h: 'Check it from the sofa',
            md: 'A thermometer with a web page of its own, for any phone in the house. It reads the temperature sensor from Level 2, and the starter has its function, `read_temp()`, the Wi-Fi and the listening socket ready. The phone visits at 4 and 7 seconds, and the room is warming up.\n\nThis build has three stages, and your code carries over.',
            setup: EL4_TH,
            code: EL4_TH0 + `print(round(read_temp(), 1), "C")` },
          { t: 'code', setup: EL4_TH, q: 'Stage 1. For every visit, send a page with `<h1>Thermometer</h1>` and the temperature, read at that moment and rounded to 1 decimal place, in a `<p>`, as in `<p>21.5 C</p>`.',
            starter: EL4_TH0,
            nudge: 'A loop that takes each visit, reads the sensor, sends the status line, the header and the page, and closes.',
            hint: 'In `while True:`, `cl, who = s.accept()` and `cl.recv(1024)`. Then `temp = round(read_temp(), 1)`, the two header lines, `cl.send("<h1>Thermometer</h1>")`, `cl.send(f"<p>{temp} C</p>")` and `cl.close()`.',
            sol: EL4_TH1 },
          { t: 'code', carry: true, setup: EL4_TH, q: 'Stage 2. This Pico’s clock was never set. Before the loop, set it from NTP, trying up to three times. Then add the time of each reading to the page, as in `<p>at 10:15:04</p>`.',
            starter: EL4_TH1,
            must: [[/settime\s*\(/, 'Set the clock with `ntptime.settime()`.']],
            nudge: 'The clock is set once, with the tries in a loop. Each visit then makes the time into a string, as the last lesson did.',
            hint: '`import ntptime`, then `for i in range(3):` with `try:` `ntptime.settime()` and `break`, and `except OSError:`. In the loop, `t = time.localtime()`, `at = f"{t[3]:02d}:{t[4]:02d}:{t[5]:02d}"`, and `cl.send(f"<p>at {at}</p>")`.',
            sol: EL4_TH2 },
          { t: 'code', carry: true, setup: EL4_TH, q: 'Stage 3. Keep a record: each visit adds a row to `temps.csv`, the time and the temperature, as in `10:15:04,21.6`. Then the page says how many readings the file holds, as in `<p>2 readings kept</p>`.',
            starter: EL4_TH2,
            nudge: 'Append the row, then read the file back to count its lines, before the page is sent.',
            hint: '`with open("temps.csv", "a") as f:` and `f.write(f"{at},{temp}\\n")`. Then open it to read, `rows = len(f.readlines())`, and `cl.send(f"<p>{rows} readings kept</p>")` before `cl.close()`.',
            sol: EL4_TH3,
            why: 'A thermometer any phone in the house can read, that knows the time and keeps a record of its own. Next, making a gadget like it last for months on batteries.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'el16', title: 'Saving power',
    lessons: [
      {
        id: 'el16l1', title: 'Sleeping between jobs', blurb: 'Light sleep, and what it saves',
        steps: [
          { t: 'learn', h: 'Awake and waiting', fig: 'el-sleep',
            md: 'A Pico in `time.sleep()` is still running at full speed, counting the time: about 20 mA, as Level 3 said, and around 45 mA on a Pico W with its Wi-Fi on, by others’ measurements. From 2,000 mAh, keeping back a fifth, 45 mA lasts about a day and a half.\n\nThe practice board now shows the current, in round figures of its own: 20 mA awake, 25 more while the Wi-Fi is on, and 2 mA asleep.',
            code: `capacity = 2000 * 0.8     # mAh
for ma in [45, 20, 2]:
    print(ma, "mA:", round(capacity / ma), "hours")` },
          { t: 'learn', h: 'A light sleep',
            md: '`machine.lightsleep()` stops the chip’s clocks for the time it’s given, in milliseconds. A Pico takes around 2 mA in one, by others’ measurements. Everything is kept: the variables, the pins, and the place in the program, which carries on from the next line when it wakes.',
            code: `from machine import Pin, lightsleep
import time

led = Pin("LED", Pin.OUT)
for i in range(3):
    led.on()
    time.sleep_ms(100)
    led.off()
    lightsleep(2000)
    print("Awake again")` },
          { t: 'choice', q: 'After `lightsleep(5000)`, where does the program carry on?',
            opts: ['The line after the sleep, every variable as it was', 'The top of the program, its variables forgotten', 'The first line of the loop the sleep was in', 'Wherever the button was last pressed'], a: 0,
            why: 'A light sleep keeps everything, so the program carries on from the next line as if it had called `time.sleep()`, only having used far less.' },
          { t: 'learn', h: 'What wakes it',
            md: 'On a Pico, what ends a light sleep is the time running out. With no time at all, `lightsleep()` can sleep until the Pico is reset, so always give one. MicroPython’s own documents add that a sleep can end early, so a program shouldn’t count on having slept the whole time: check the clock if that matters.\n\nOne sleep can last up to 4,294,966 ms, about 71 minutes. For longer, sleep several times over.' },
          { t: 'learn', h: 'Too long', oops: true,
            md: 'An hour and a half in one go is too long, and stops with `ValueError: sleep too long`.',
            code: `from machine import lightsleep

lightsleep(90 * 60 * 1000)` },
          { t: 'learn', h: 'Wi-Fi off first',
            md: 'The wireless chip doesn’t sleep with the Pico. Left on, it carries on taking its share, and MicroPython even skips a light sleep while the chip has work waiting. So switch it off with `active(False)` before sleeping, and on again after. Watch the current on the board.',
            code: EL4_WEB + `from machine import lightsleep

URL = "http://weather.example/now.txt"
r = requests.get(URL)
print(r.text)
r.close()
wlan.active(False)
lightsleep(4000)` },
          { t: 'learn', h: 'Testing on batteries',
            md: 'While a Pico is plugged into a computer, MicroPython keeps the USB going through a light sleep, so that Thonny stays connected. It saves less that way. So measure a sleeping gadget on its batteries, with a USB power meter or a multimeter in the battery’s lead.' },
          { t: 'type', q: 'A gadget is awake at 20 mA for 1 second, then asleep at 2 mA for 9 seconds, over and over. What is its average current, in mA?', answers: ['3.8', '3.8 mA', '3.8mA'],
            why: '(20 × 1 + 2 × 9) ÷ 10 = 3.8 mA, over five times less than staying awake.' },
          { t: 'code', q: 'Flash the Pico’s own LED for 50 ms every 2 seconds, for ever, and light-sleep for the 1,950 ms in between.',
            starter: `from machine import Pin, lightsleep\nimport time\n\nled = Pin("LED", Pin.OUT)\n`,
            must: [[/lightsleep\s*\(/, 'Sleep between the flashes with `lightsleep()`.']],
            hint: 'In `while True:`, `led.on()`, `time.sleep_ms(50)`, `led.off()` and `lightsleep(1950)`.',
            sol: `from machine import Pin, lightsleep
import time

led = Pin("LED", Pin.OUT)
while True:
    led.on()
    time.sleep_ms(50)
    led.off()
    lightsleep(1950)` },
          { t: 'code', q: 'Read the light sensor and print the reading, then light-sleep for 3 seconds. Do it four times.',
            starter: `from machine import ADC, lightsleep\n\nlight = ADC(26)\n`,
            hint: '`for i in range(4):` with `print(light.read_u16())` and `lightsleep(3000)`.',
            sol: `from machine import ADC, lightsleep

light = ADC(26)
for i in range(4):
    print(light.read_u16())
    lightsleep(3000)` }
        ]
      },
      {
        id: 'el16l2', title: 'Deep sleep', blurb: 'Starting again from the top, and the sums for months',
        steps: [
          { t: 'learn', h: 'A deeper sleep',
            md: '`machine.deepsleep()` saves the most. On a Pico it’s a light sleep that ends in a reset: when the time is up, the Pico starts again from the top, and runs `boot.py` and `main.py` afresh, as at power-up. Every variable is forgotten, and so is the time on its clock. Only the files on the drive are kept.\n\nThat’s right for a gadget that wakes, does a job and sleeps again. It only makes sense for a program saved as `main.py`, on batteries: Thonny loses the Pico at the reset. The practice board treats your program as `main.py`, and shows what every wake prints.' },
          { t: 'learn', h: 'Counting the wakes',
            md: 'A count that has to last goes in a file. Each wake reads it, adds one, writes it back, and goes to sleep for 2 seconds.',
            code: `from machine import deepsleep
import os

count = 0
if "count.txt" in os.listdir():
    with open("count.txt") as f:
        count = int(f.read())
count += 1
with open("count.txt", "w") as f:
    f.write(str(count))
print("Wake", count)
deepsleep(2000)` },
          { t: 'choice', q: 'Which of these does a Pico still have after a deep sleep?',
            opts: ['The files on its drive', 'Its variables, as they were', 'The time on its clock', 'Its connection to the Wi-Fi'], a: 0,
            why: 'A deep sleep ends in a reset, which clears the variables, the clock and the Wi-Fi. The drive is flash, and keeps its files.' },
          { t: 'learn', h: 'Why did it start?',
            md: '`machine.reset_cause()` says why the Pico started. On a Pico it’s `machine.PWRON_RESET`, 1, when the power came on, and `machine.WDT_RESET`, 3, after a reset from the program, which is how a deep sleep ends. Other boards have a `DEEPSLEEP_RESET` of their own; the Pico doesn’t, so it can’t tell a deep sleep from `machine.reset()`.',
            setup: { secs: 5 },
            code: `import machine

print(machine.reset_cause())
machine.deepsleep(2000)` },
          { t: 'learn', h: 'Switch things off first',
            md: 'A deep sleep leaves the pins as they are until the reset at its end. So an LED left on stays on for the whole sleep, and the battery pays. Switch outputs off, and the Wi-Fi too, before going to sleep.',
            setup: { secs: 6 },
            code: `from machine import Pin, deepsleep
import time

led = Pin("LED", Pin.OUT)
led.on()
time.sleep_ms(200)
deepsleep(2000)` },
          { t: 'learn', h: 'The sums for months',
            md: 'A gadget that wakes for 3 seconds with its Wi-Fi on, every ten minutes, is asleep almost all the time, so the sleeping current matters most. Its average is little more than 2 mA, and 2,000 mAh, keeping back a fifth, lasts about a month.',
            code: `awake = 3       # seconds, Wi-Fi on
every = 600     # seconds: ten minutes
total = 45 * awake + 2 * (every - awake)
ma = total / every
print(round(ma, 2), "mA on average")
days = 2000 * 0.8 / ma / 24
print(round(days), "days")` },
          { t: 'order', q: 'Put the lines in order: one wake of a counter that keeps its count in a file.',
            lines: ['count = read_count()', 'count += 1', 'save_count(count)', 'print("Wake", count)', 'deepsleep(60000)'],
            why: 'Read what was saved, change it, and save it again before anything else, so that nothing is lost. The sleep comes last, since nothing after it runs.' },
          { t: 'spot', q: 'This should count its wakes, but every wake says `Wake 1`. Which line is wrong?',
            code: `from machine import deepsleep\ncount = 0\ncount += 1\nprint("Wake", count)\ndeepsleep(60000)`, a: 2,
            why: 'A deep sleep forgets every variable, so `count = 0` happens at every wake. The count has to be read from a file at the start, and saved before the sleep.' },
          { t: 'code', q: 'A gadget wakes for `awake` seconds every 10 minutes, at 45 mA, and sleeps at 2 mA the rest of the time. Print how many days 2,000 mAh lasts, keeping back a fifth, as a whole number.',
            starter: `awake = 3\n`, expect: '30',
            vary: { name: 'awake', cases: [['10', '25'], ['60', '11']] },
            hint: '`ma = (45 * awake + 2 * (600 - awake)) / 600`, then `print(round(2000 * 0.8 / ma / 24))`.',
            sol: `awake = 3
ma = (45 * awake + 2 * (600 - awake)) / 600
print(round(2000 * 0.8 / ma / 24))` },
          { t: 'code', q: 'Count the wakes in `count.txt`, starting from 0 when there’s no such file. Each wake adds one, saves it, prints `Wake` and the count, and deep-sleeps for 2 seconds.',
            starter: `from machine import deepsleep\nimport os\n\n`,
            must: [[/deepsleep\s*\(/, 'Sleep with `deepsleep()`.']],
            hint: '`count = 0`, then `if "count.txt" in os.listdir():` read it with `int(f.read())`. Then `count += 1`, write `str(count)` back with `"w"`, `print("Wake", count)` and `deepsleep(2000)`.',
            sol: `from machine import deepsleep
import os

count = 0
if "count.txt" in os.listdir():
    with open("count.txt") as f:
        count = int(f.read())
count += 1
with open("count.txt", "w") as f:
    f.write(str(count))
print("Wake", count)
deepsleep(2000)` }
        ]
      },
      {
        id: 'el16l3', title: 'Build: a logger that lasts', blurb: 'Three stages: log a wake, a header once, and Wi-Fi now and then', build: true,
        steps: [
          { t: 'learn', h: 'Months on one set of batteries',
            md: 'A logger for the garden shed: it wakes, writes down the light, and sleeps, over and over, for months. It keeps everything it needs in files, since each wake starts with nothing. Every so often it sends its latest reading over the Wi-Fi, which costs the most, so not every time.\n\nOn the practice board it sleeps for 2 seconds at a time. This build has three stages, and your code carries over.',
            setup: EL4_LOGS,
            code: EL4_LOG0 + `print(light.read_u16())` },
          { t: 'code', setup: EL4_LOGS, q: 'Stage 1. Keep a count of the wakes in `count.txt`, from 0 when there’s no such file: add one, and save it. Then read the light, add a row to `log.csv` with the count and the reading, as in `1,51996`, and deep-sleep for 2 seconds.',
            starter: EL4_LOG0,
            nudge: 'Three jobs, in order: the count, the row, the sleep.',
            hint: '`count = 0`, `if "count.txt" in os.listdir():` read it, `count += 1`, and write it back. Then `reading = light.read_u16()`, open `log.csv` with `"a"`, write `f"{count},{reading}\\n"`, and `deepsleep(2000)`.',
            sol: EL4_LOG1 },
          { t: 'code', carry: true, setup: EL4_LOGS, q: 'Stage 2. On the very first wake, start `log.csv` afresh with a header, `wake,light`, before its first row.',
            starter: EL4_LOG1,
            nudge: 'The count says which wake it is. The first is the only one that writes the header.',
            hint: 'After the count is saved: `if count == 1:` then `with open("log.csv", "w") as f:` and `f.write("wake,light\\n")`.',
            sol: EL4_LOG2 },
          { t: 'code', carry: true, setup: EL4_LOGS, q: 'Stage 3. On every third wake, join the Wi-Fi with `secrets.py`, publish the reading to `home/shed/light` on the broker at 192.168.1.10, disconnect, and switch the Wi-Fi off before the sleep.',
            starter: EL4_LOG2,
            mustNot: [[/kettle|["']HomeWiFi["']/, 'Use the name and password imported from `secrets.py`.']],
            nudge: 'One more job between the row and the sleep, done only when the count divides by 3.',
            hint: 'Import `network`, `time`, `MQTTClient` from `umqtt.simple`, and `SSID` and `PASSWORD`. Then `if count % 3 == 0:` join and wait, `c = MQTTClient("logger", "192.168.1.10")`, `c.connect()`, `c.publish("home/shed/light", str(reading))`, `c.disconnect()` and `wlan.active(False)`.',
            sol: EL4_LOG3.replace('home/logger/light', 'home/shed/light'),
            why: 'That completes Level 4. A gadget that lives on batteries for months: it remembers in files, wakes on a timer, logs in CSV, and reaches the Wi-Fi only when it must. Level 5 makes gadgets like it sturdy: several jobs at once, a watchdog, and something more permanent than a breadboard.' }
        ]
      }
    ]
  }
);
