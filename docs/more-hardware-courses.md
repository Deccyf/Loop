# More hardware courses: options and a recommendation

Written on 9 December 2026. Loop has two hardware courses: PC hardware (four levels) and Routers and switches (Level 1).
These are the other hardware courses worth considering, what each would need built, and the order I'd do them in.

**Update, later on 9 December 2026:** the three recommended courses are now in the app at Level 1, Electronics, IT support and How
computers work, alongside Routers and switches. PC hardware has five levels, and its Level 5 covers servers and a home lab.

## The options

| Course | What it teaches | What it lines up with | What Loop would need |
| --- | --- | --- | --- |
| **Electronics with a microcontroller** | Circuits, Ohm's law, LEDs and resistors, buttons, sensors, motors, then programming a Raspberry Pi Pico in MicroPython | Hobby and school electronics, GCSE and A level electronics, the step into robotics and smart-home projects | MicroPython runs in Loop's Python engine already. It needs a pretend `machine` module (Pin, ADC, PWM, timers) and a drawn breadboard where LEDs light and buttons press. A Pico costs about £5, so the "Now for real" lesson is cheap |
| **IT support** | Windows from the command line (`ipconfig`, `sfc`, `chkdsk`, `diskpart`), users and permissions, laptops and phones, printers, a troubleshooting method, and how support work is run | CompTIA A+ (V15: exams 220-1201 and 220-1202, March 2025, expected to run until about 2028) | A practice Windows command line, much as Linux has one. That engine would also serve the PowerShell course already on the roadmap. PC hardware and Networking cover a good part of A+ Core 1 already |
| **How computers work** | Binary, logic gates, adding circuits, memory, a tiny CPU running its own machine code | School computer science; a foundation under every other course | A logic-gate simulator and a toy CPU. Both are small and easy to check, so this is the cheapest to build |
| **Servers and a home lab** | RAID, storage, virtual machines, backups and recovery, racks, remote management | CompTIA Server+ (SK0-005 is current; a draft SK0-006 has appeared, with no date) | Mostly the PC parts checker and the Linux practice machine, extended. PC hardware Levels 3 and 4 already start here, so this suits a Level 5 of PC hardware better than a course of its own |
| **Network+** | Networking theory for the CompTIA exam | CompTIA Network+ | Nothing new: Networking and Routers and switches already cover most of it. A note in those courses saying so would do |

## The recommendation

1. **Electronics with a microcontroller.** It's the most hands-on, and the course people can show off: a light that blinks, a sensor that reads. The
   engine reuses the Python engine, and the hardware is cheap. Browser simulators such as Wokwi exist for the "Now for real" lesson, so
   learners can try real wiring before they buy anything.
2. **IT support**, with its Windows command-line engine shared with a PowerShell course. It has the clearest job at the end of it, and A+ is the
   standard first certificate in IT.
3. **How computers work.** Small to build, and it makes every other course make more sense.

Servers fit better as PC hardware Level 5 than as a new course, and Network+ is already covered.

The same rule as Routers and switches applies to the names: call each course by the skill, not the exam. Say in its description which
exam it helps with, use no logos, and copy no exam questions.

## Sources

- [CompTIA: best IT certifications for beginners](https://www.comptia.org/en-gb/blog/best-it-certifications-for-beginners/)
- [CompTIA Server+](https://www.comptia.org/en-gb/certifications/server/), SK0-005, V5, launched 18 May 2021
- [Professor Messer: A+ 220-1201](https://www.professormesser.com/free-a-plus-training/a-plus-articles/differences-between-220-1101-and-220-1201/)
- [Wokwi documentation](https://docs.wokwi.com): an Arduino, ESP32 and Raspberry Pi Pico simulator in the browser
- [rp2040js](https://github.com/wokwi/rp2040js): the open-source Pico emulator behind it
