# Loop: status and roadmap (as of 9 December 2026)

Loop is the learn-to-code app built in this Project. The last published version is 58 (Claude artifact, and the installable version on
GitHub Pages from the repository). Everything below "Since Version 58" is in the repository on branch `claude/zealous-curie-p46hoi`,
tested, and not yet published. NOTES.md has the full history.

## What exists
- 21 courses, 1,141 lessons, 7,292 steps, 2,001 tasks where code really runs (code, fix and open briefs), 233 guided builds, 162 drawn
  diagrams and 25 photographs.
- Five levels: Python, JavaScript, SQL, SQL Server, HTML & CSS, React, Next.js, Cloudflare, Excel, Git & GitHub, Linux, Networking,
  Ethical hacking, PC hardware, AI from scratch, TypeScript, Lua.
- One level: the four hardware courses added since Version 58: Routers and switches, How computers work, Electronics and IT support.
- Every course has a running project of the learner's own, a "Now for real" lesson at the end of Level 1, "Try it for real" cards from
  Level 2 up, certificates for each level, Blink's lines, and search.
- Practice engines built into the app: a Linux machine (Linux, Networking, Ethical hacking, Git's hooks), an office network with a
  Cisco-style command line (Routers and switches), a Windows PC with Command Prompt (IT support), a parts checker (PC hardware), a
  workbench of logic gates and a tiny CPU (How computers work), and a Raspberry Pi Pico in MicroPython (Electronics). React and Next.js
  run in a real preview; TypeScript is checked by the real compiler.

## Since Version 58 (9 December 2026)
- **Level 5 for every course that stopped at Level 4**, twelve lessons each: SQL Server, React, Next.js, Cloudflare, Excel, Git & GitHub,
  Linux, Networking, Ethical hacking, PC hardware (servers and a home lab), AI from scratch, TypeScript and Lua. The simulators were
  extended where Level 5 needed it. NOTES.md lists what each level covers.
- **Four new hardware courses, Level 1 each** (14 or 15 lessons, a project and a "Now for real" lesson):
  - Routers and switches: modes, saving, interfaces, ping, VLANs, passwords and SSH on a practice office network. Topics follow the start
    of the CCNA exam; the course says it isn't connected to Cisco.
  - How computers work: binary, logic gates, adders, a latch, and a tiny CPU with its own machine code.
  - Electronics: circuits, Ohm's law, LEDs and resistors, then a practice Raspberry Pi Pico in MicroPython: lights, buttons, a light
    sensor, PWM and a buzzer.
  - IT support: Command Prompt on a practice Windows PC, the network from a PC, a misbehaving PC (programs, disk, repairs, accounts), and
    the job itself, with tickets. Its ground is that of CompTIA A+; the course says it isn't connected to CompTIA.
- **Pictures**: eleven photographs from Wikimedia Commons, each credited by name under the picture and in the credits sheet; four drawn
  maps of screens (Task Manager, a firmware screen, a router's devices list, a port forward and a reservation).
  docs/pictures-wanted.md lists the six photographs still wanted, and what to send.
- Facts the helpers could check only by web search are listed in NOTES.md, among them the Report Fraud date in Ethical hacking Level 5
  and how Windows 11 shows a locked account in IT support.
- The workspace has a personal cloud environment, "Loop", that can reach Wikimedia Commons.

## Proposed order of next work
1. Publish: build, run the full suite, and publish the tested loop.html and loop-app (see README, Releasing a version).
2. A trial with a real learner, on a real phone. Only the owner can do it, and it remains the most useful next step.
3. Level 2 of the four hardware courses. Routers and switches: trunks, a router between VLANs, static routes, DHCP and access lists.
   IT support: PowerShell. Electronics: I2C sensors, a display and motors. How computers work: a bigger CPU, and memory and storage.
4. More hardware or systems courses from docs/more-hardware-courses.md, if wanted.
5. Learning with others. Needs a server.

## Known gaps
- The pointers back to a card were chosen by matching code. A few may point at the second-best card.
- The spreadsheet engine's SUMIF does not stretch a short sum range to match the criteria range, as real Excel does.
- The practice Next.js is a simulation. Its sign-in keeps a plain name in the cookie, which the lessons say outright.
- The practice routers and switches have one console per task; a real engineer would also reach other devices over SSH.
- The practice Windows PC has Command Prompt only; PowerShell is left for IT support Level 2.
- The app has no picture on its gallery card. One can be set from the Share menu.

## Not yet tested
A real phone, a real beginner, Safari and Firefox, and saving progress between two devices.
