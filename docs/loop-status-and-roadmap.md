# Loop: status and roadmap (as of 8 December 2026)

Loop is the learn-to-code app built in this Project. It is published as a Claude artifact (https://claude.ai/artifact/LqBLpNssBiMjZpaQ2JQcWQ, Version 41) and as an installable version (loop-app.zip). Sources and working notes are in loop-source.zip (see NOTES.md inside it).

## What exists
- 15 courses, 673 lessons, 4,331 steps, 1,077 tasks where code really runs, 113 guided builds, 80 diagrams and 9 photographs.
- Five levels (65 or 66 lessons): Python, JavaScript, SQL, HTML & CSS.
- Three levels (39 to 41 lessons): SQL Server, React, Next.js, Cloudflare, Excel, Git & GitHub, Linux, Networking, Ethical hacking, PC hardware.
- One level (12 lessons): AI from scratch, which builds a small language model in plain Python.
- Every course has a running project of the learner's own, a stage for each unit of Level 1, done in the Playground. Every unit of Level 2 ends with a "Try it for real" card: the same kind of job, done in the real tool.
- Search (the magnifier in the header) covers every lesson and every teaching card in every course.
- A challenge for each week, on the dashboard, with a result card to copy. It is left out in calm mode.
- Blink, the mascot, says something different in every course, has outfits to unlock, and spins at milestones.
- Settings for text size (three steps) and high contrast, alongside light, dark and calm mode.
- A certificate for each finished level. It says plainly that it is not a qualification.
- On a wide screen, a coding task shows the lesson on the left and the editor and output on the right.
- Help on a missed code task comes in three steps: what is wrong plus a nudge, then the hint, then the answer.
- Linux, Networking, Ethical hacking and Git run on a practice machine built into the app. PC hardware uses a parts-list checker. React and Next.js run in a real preview with a pretend network; the Next.js preview also has cookies, a proxy file and a working cache.
- Ethical hacking is defensive by design: how attacks work in outline, the law, finding and fixing weaknesses, protecting yourself. No exploit code, payloads or attack tooling.
- The whole app is written in British English. A check (check-spell.js) reads every lesson and every screen before each release.

## Done on 7 and 8 December 2026 (Versions 33 to 41)
- V33: harder tasks, written nudges, about 40 diagrams, a record of what the learner can do, code tidied into modules (roadmap rows 2 to 6).
- V34 to V37: Level 3 for Linux, Networking, Ethical hacking, PC hardware, Git & GitHub, Excel, SQL Server and Cloudflare.
- V38: Blink's lines for each course, a UK spelling sweep, chip rows that no longer run off the side, React Level 3.
- V39: fixes from a review of every screen, Python printing numbers as real Python does, AI from scratch Level 1, drawn maps of Excel, SQL Server Management Studio and a GitHub pull request.
- V40: the eight suggestions from the review (wide-screen layout, "Try it for real" cards, a running project in each course, search, a weekly challenge, more from Blink, text size and high contrast, certificates), the first nine photographs, and a fix to saving: merging the account's copy of progress used to drop calm mode and a few other settings.
- V41: Next.js Level 3 (12 lessons): forms that answer back (`useActionState`, `useFormStatus`, `bind`, `useOptimistic`), signing in (cookies, a guarded page, a guarded function, `proxy.js`), a cache that can be watched (`"use cache"`, `cacheTag`, `updateTag`, `revalidateTag`), and an API that checks who is asking. Its facts were checked against the Next.js documentation on 7 and 8 December. This finishes roadmap row 7: every course that had two levels has three.

## Photographs and screenshots
- Screenshots of Excel, SQL Server Management Studio and GitHub are their makers' copyright, so the app uses drawn maps of those windows.
- Nine photographs, attached by the owner, are in PC hardware and Networking. All nine are CC0 from the WordPress Photo Directory. The sticker on a router, which showed a Wi-Fi name and part of a password, is blurred.
- Five more attached pictures (an M.2 drive, a network plug, optical fibre, a motherboard, a tidy rack) are held back. The page each came from is needed, so that its author and licence can be confirmed and credited.
- The workspace that builds the app can reach GitHub and the package registries only, so pictures cannot be fetched from here.

## Proposed order of next work
1. A trial with a real learner, on a real phone. Only the owner can do it, and it remains the most useful next step.
2. The five held-back pictures, once their source pages are known.
3. AI from scratch, Level 2 (a network with layers, longer context, attention in miniature) and Level 3 (how real models are trained, measured and used).
4. Learning with others (roadmap row 8). Needs a server.
5. Smaller things: project stages beyond Level 1, "Try it for real" cards for Level 3, an open project for Excel, projects for Levels 3 to 5 of the big four.
- Ideas for new courses: regular expressions, PowerShell, TypeScript, APIs and JSON, how computers work.

## Review
The full review is the doc "Loop as a learning tool: review and next steps": https://claude.ai/artifact/LGvPC1Aq8btGnor2ob8Wdz

## Testing on the Version 41 build
All 39 Next.js lessons were done right and done wrong through the real screens: 39 of 39 both ways, with 220 wrong answers tried. Every sixth lesson across the app was done right as well (113 of 113). The Next.js lesson checker found 0 failures in 76 steps and 26 tasks, and 58 deliberately wrong answers each drew the message written for them. The accessibility scan found 0 problems, the random-tapping runs (about 3,600 taps) raised no errors, and the layout check found no text cut short or spilling over at 320, 360 and 412 pixels wide (777, 776 and 775 screens). Every source check, spelling included, reported 0 failures.

## Known gaps
- The pointers back to a card were chosen by matching code. A few may point at the second-best card.
- The spreadsheet engine's SUMIF does not stretch a short sum range to match the criteria range, as real Excel does.
- The practice Next.js is a simulation. Its sign-in keeps a plain name in the cookie, which the lessons say outright; a real app needs a signed or encrypted token from a library.
- The app has no picture on its gallery card. One can be set from the Share menu.

## Not yet tested
A real phone, a real beginner, Safari and Firefox, and saving progress between two devices.
