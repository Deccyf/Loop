# Loop: status and roadmap (as of 22 December 2026)

Loop is the learn-to-code app built in this Project. The live version is 65, on `main`: GitHub Pages builds and publishes it as the
installable version at https://deccyf.github.io/Loop/, and the same commit is published inside Claude. What is listed under "Ready to
publish" is on the working branch. NOTES.md has the full history.

## What exists
- 21 courses, 1,322 lessons, 8,686 steps, 2,335 tasks where code really runs (code, fix and open briefs), 319 guided builds.
- Every course has five levels, up to expert, except IT support, which has four.
- Every course has a running project of the learner's own, a "Now for real" lesson at the end of Level 1, "Try it for real" cards from
  Level 2 up, a certificate for each level, its own illustration, Blink's lines, and search.
- Every lesson of every course has been checked against sources, with about 300 corrections. NOTES.md lists what could not be confirmed.
- Practice engines built into the app: a Linux machine (Linux, Networking, Ethical hacking, Git's hooks), an office network with a
  Cisco-style command line (Routers and switches), a Windows PC with Command Prompt and PowerShell (IT support), a parts checker (PC
  hardware), a workbench of logic gates and a tiny CPU (How computers work), and a Raspberry Pi Pico in MicroPython (Electronics). React
  and Next.js run in a real preview; TypeScript is checked by the real compiler.

## New since Version 59
- **Levels 2 to 5** of Routers and switches, How computers work and Electronics, and Levels 2 to 4 of IT support.
- **A real terminal** for the command-line courses: one command at a time, output straight away, and each course looks like its own tool
  (an Ubuntu terminal, a router's console, Command Prompt, PowerShell). It came from a friend's feedback.
- **The premium redesign**: a new palette, soft depth, Loop's own icons, an illustration for every course, larger type, gentle motion,
  and Blink's drawn smile.
- A splash each time Loop opens, link previews, a gallery picture, and a backup file that works inside Claude.

## Ready to publish (on the working branch)
- Routers and switches Level 5, and a fact-check of its Levels 3 and 4 and of IT support 3 and 4.
- A bug hunt through the whole interface. The two that mattered: finished builds past the sixtieth were deleted, and saving to a Claude
  account would have failed for anyone who finished most of the courses. Two devices on one account now agree about streaks and settings.
- An interface sweep: a proper finish to each lesson, real switches in the settings, and a tidier Practice page.

## Proposed order of next work
1. IT support Level 5. A start was made and stopped, and is kept apart from the branch.
2. A trial with a real learner, on a real phone. Only the owner can do it, and it remains the most useful next step: the first friend to
   try it changed the terminal for the better.
3. More hardware or systems courses from docs/more-hardware-courses.md, if wanted.
4. Learning with others. Needs a server.

## Known gaps
- A pointer back to a card can only name a card in the task's own lesson, so a few that want an earlier lesson's card keep a weaker one.
- The practice routers and switches have one console per task; a real engineer would also reach other devices over SSH.
- The practice Next.js is a simulation. Its sign-in keeps a plain name in the cookie, which the lessons say outright.
- About 120 tasks in the Linux, Networking and Ethical hacking courses are about editing a script, so they keep the editor and Run.
- docs/pictures-wanted.md lists the photographs still wanted, and what to send.

## Not yet tested
A real phone in a beginner's hands, and Safari and Firefox. Two devices on one account are tested against a stand-in for Claude's store,
not yet on two real devices.
