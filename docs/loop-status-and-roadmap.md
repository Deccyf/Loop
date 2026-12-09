# Loop: status and roadmap (as of 9 December 2026)

Loop is the learn-to-code app built in this Project. The last published version is 58 (Claude artifact, and the installable version on
GitHub Pages from the repository). Everything below "Since Version 58" is in the repository on branch `claude/zealous-curie-p46hoi`,
tested, and not yet published. NOTES.md has the full history.

## What exists
- 18 courses, 955 lessons, 6,003 steps, 1,623 tasks where code really runs, 182 guided builds, 191 diagrams and 25 photographs.
- Five levels: Python, JavaScript, SQL, HTML & CSS, and TypeScript.
- Four levels: SQL Server, React, Next.js, Cloudflare, Excel, Git & GitHub, Linux, Networking, Ethical hacking, PC hardware, AI from scratch, Lua.
- One level: Routers and switches, the newest course.
- Every course has a running project of the learner's own, a "Now for real" lesson at the end of Level 1, "Try it for real" cards from
  Level 2 up, certificates for each level, Blink's lines, and search.
- Linux, Networking, Ethical hacking and Git run on a practice machine built into the app; Routers and switches on a practice office
  network; PC hardware on a parts checker. React and Next.js run in a real preview; TypeScript is checked by the real compiler.

## Since Version 58 (9 December 2026)
- **Routers and switches, Level 1** (15 lessons): a practice office of a router, two switches and five PCs with a Cisco-style command line.
  Modes, saving and restarting; interfaces, addresses and ping; switches and VLANs; passwords, a banner and SSH. Topics follow the start of
  the CCNA exam (v2.0 from 3 February 2027); the course says it isn't connected to Cisco.
- **TypeScript Level 5** (12 lessons): brands and assertion functions, recursive types, allSettled with time limits and retries, typed
  tests and type tests, ending in a validator that gives TypeScript its types.
- **Lua and AI from scratch Level 5**: being written alongside; see NOTES.md for whether they have gone in.
- **Pictures**: eleven photographs from Wikimedia Commons, each credited by name under the picture and in the credits sheet; four drawn
  maps of screens (Task Manager, a firmware screen, a router's devices list, a port forward and a reservation).
  docs/pictures-wanted.md lists the six photographs still wanted, and what to send.
- **More hardware courses**: docs/more-hardware-courses.md recommends electronics with a microcontroller, then IT support, then how
  computers work.
- The workspace has a personal cloud environment, "Loop", that can reach Wikimedia Commons.

## Proposed order of next work
1. Publish: build, run the full suite, and publish the tested loop.html and loop-app (see README, Releasing a version).
2. A trial with a real learner, on a real phone. Only the owner can do it, and it remains the most useful next step.
3. Level 5 for the courses at four levels. Lua and AI from scratch use real engines and are quickest. The others need their simulators
   extended: SQL Server, React, Next.js, Cloudflare, Excel, Git & GitHub, Linux, Networking, Ethical hacking. PC hardware's Level 5 suits
   servers and a home lab.
4. Routers and switches Level 2: trunks and a router between VLANs, static routes, DHCP and access lists.
5. A new hardware course: electronics with a microcontroller (docs/more-hardware-courses.md).
6. Learning with others. Needs a server.

## Known gaps
- The pointers back to a card were chosen by matching code. A few may point at the second-best card.
- The spreadsheet engine's SUMIF does not stretch a short sum range to match the criteria range, as real Excel does.
- The practice Next.js is a simulation. Its sign-in keeps a plain name in the cookie, which the lessons say outright.
- The practice routers and switches have one console per task; a real engineer would also reach other devices over SSH.
- The app has no picture on its gallery card. One can be set from the Share menu.

## Not yet tested
A real phone, a real beginner, Safari and Firefox, and saving progress between two devices.
