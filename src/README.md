# The parts of Loop's three largest scripts

`app.js`, `core.js` and `sim-sh.js` used to be single files of two to three thousand lines.
They are now kept here as parts, and `node join.js` (which `node build.js` runs first) puts them
back together, in name order, into the three files that the build and the tests read.

**Change the parts, not the joined files.** `join.js` stops if a joined file has been edited by hand.

What kind of split this is: the parts of one script still share one scope, exactly as they did
when they were one file. A part can use anything defined in another part of the same script.
The opening and closing parts (`00-open.js`, `99-close.js`) hold the wrapper; every part in
between is a run of whole statements, and `join.js` checks that each one parses on its own.
The one piece that stands fully alone is `../logic.js` (streaks, freezes, review dates, levels),
which has no access to the page or the saved data and is tested directly by `node t_logic.js`.

## src/app: the app itself (joined as app.js)

| Part | What it holds |
|---|---|
| 01-icons-helpers | Icons, small helpers, the prose formatter, and the bridge to `logic.js` |
| 01b-art | The course illustrations: a small drawing for each course on a tile of its own tint (`artTile`) |
| 02-courses | Indexing the courses, units and lessons; attaching nudges and card pointers to steps |
| 03-saving | The saved state: its shape, tidying an old save, saving on the device and between devices |
| 04-progress-rules | XP, streak and freezes (through `logic.js`), spaced review, levels, daily quests, Blink’s messages |
| 05-extras | Key colours, the daily puzzle, the speed round, sound |
| 06-engines | Loading and running Python, JavaScript and SQL |
| 07-engine-web-react | Rendering the learner’s HTML and CSS safely; React components |
| 08-engine-next | The Next.js App Router simulation |
| 09-engine-excel | The spreadsheet grid |
| 10-editor | The code editor and its keyboard row |
| 11-console-viewer | The console, and the step-through viewer |
| 11b-terminal | The terminal that the terminal courses' tasks and Playground use: scrollback, the machine's prompt, one command at each Enter |
| 12-sheet-tutor | Bottom sheets, and the tutor that explains an error |
| 13-chrome | Top bar, navigation, moving between views |
| 14-home | The home screen |
| 15-lesson-start | Starting a lesson, review, rebuilds, checkpoints, course sheets |
| 16-lesson-run | Running a lesson: progress bar, footer, feedback, scoring, the smaller step types |
| 17-steps | Teaching cards, open projects, “Now for real” steps, choice, blank and order steps |
| 18-step-code | Coding tasks: the editor and console together (or the terminal, and which tasks keep the editor), checking, the three steps of help; awarding XP |
| 19-result-practise | The result screen and the practise tab |
| 20-playground | The playground |
| 21-progress | The progress tab and the dashboard |
| 22-can-do | “What you can do”: the record of proof; settings |
| 23-yours | Things of the learner’s own: the running project, “Try it for real” cards, search, the week’s challenge, Blink’s outfits, text size, certificates, picture credits |
| 24-blink | More of Blink: lines for the hour and for how the lessons are going, faces in the feedback panel, the opening screen |
| 25-start | First run, install prompt, start-up |

## src/core: checking and running code (joined as core.js)

| Part | What it holds |
|---|---|
| 01-languages | Each language’s keywords, colouring, and the text helpers the checkers share |
| 02-python | Running and stepping through Python; explaining its errors |
| 03-javascript | Running and stepping through JavaScript; explaining its errors |
| 04-sql | Running SQL; explaining its errors |
| 05-check | The checker every coding task goes through, and the line limit for tidy-ups |
| 06-excel | The spreadsheet formula engine and its checker |
| 07-git | The Git simulator and its checker |
| 08-cloudflare | The Cloudflare Workers imitation and its checker |
| 09-sql-server | T-SQL on top of the SQL engine |
| 12-micropython | The practice Pico for the Electronics course: MicroPython's `machine`, `time` and `random` in front of the Python engine, the pretend clock, judging on the board, and the board and timeline drawn. From Level 2: an I2C bus with a temperature sensor and a display imitated chip for chip, `framebuf` and MicroPython's own `ssd1306` driver, a servo and a motor, timers and pin interrupts. From Level 3: the two UARTs with a GPS and a loopback wire, MicroPython's own `neopixel` driver on `machine.bitstream` and a strip of eight, a capacitor that charges, VSYS on ADC 3, and a lamp. From Level 4: a Pico W on a home network (`network`, `socket`, `requests`, `ntptime`, `umqtt.simple`, `json`), a drive of its own (`open`, `os`, `secrets.py`, `boot.py`), the RTC and the date, a phone that visits its page, a broker, and `lightsleep` and `deepsleep`. From Level 5: `asyncio` (a program with `async` and `await` rewritten line for line, and its tasks run on the board's clock), `machine.WDT`, `gc` over a heap of the board's own, `sys.print_exception`, a router that goes off and comes back, a sensor's loose wires, and `rp2` and `_thread`, which import but have nothing to run on |

## src/sim-sh: the practice Linux machine (joined as sim-sh.js)

| Part | What it holds |
|---|---|
| 01-basics | Constants, small helpers, hashing and encoding |
| 02-filesystem | Files, folders, permissions, the starting machine, wildcards |
| 03-parsing | Reading a line: words, quotes, pipes; loops, `if` and here-documents |
| 04-options-network | Option parsing, and the pretend network |
| 05-awk | A small awk |
| 06-accounts | Users, groups, and the other machine that `ssh` reaches |
| 07 to 15 commands-… | The commands, in groups: files, text, system, processes, network, scripts, accounts, tools, and the lesson set-up command with the manual |
| 16-run-judge | Running a script as the app shows it, and judging an answer |
