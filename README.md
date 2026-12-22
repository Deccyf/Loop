# Loop: where everything is

Loop is one web page. `node build.js` assembles it from the files in this folder and writes two things:
the page that is published inside Claude (`loop.html`), and a folder that can be put on any web host and
installed on a phone (`loop-app/`). There is no framework and no bundler: the build joins text files.

This file is the map. `NOTES.md` is the history: what was added in each version, and why.

## The commands

| To do this | Run this |
| --- | --- |
| Build the app | `node build.js` |
| Check that what was built matches the sources, without writing | `node build.js --check` |
| Run every test before a release (about an hour, several browsers at once) | `./suite.sh LOG` in a separate copy (see below) |
| Remake the gallery and link-preview picture | `python3 gen_card.py`, after a build |
| Keep a copy of the sources | `./save.sh` |
| Make the Git repository folder, with GitHub Pages set up (`loop-repo.zip`) | `./make-repo.sh` |

The build writes to `/mnt/user-data/outputs` inside Claude, and to `dist/` in this folder anywhere else, unless `LOOP_OUT` names another folder.
Never build while the suite is running: a build rewrites `test.html`, which the tests are reading.
So run it in a copy: `git worktree add --detach ../loop-suite`, then in that folder `LOOP_OUT=$PWD/dist node build.js`,
`npm install --no-save axe-core` (for the accessibility scan) and `./suite.sh LOG`. Work goes on in this one meanwhile.


## On GitHub, and on your phone

This folder is ready to be a Git repository. `.gitignore` keeps out what the build and the tests make, and
`.github/workflows/pages.yml` builds Loop on GitHub and publishes the installable version with GitHub Pages
every time `main` changes.

Once, on github.com:
1. Make a new repository (for example `loop`), and push this folder to its `main` branch.
2. In the repository, open **Settings**, then **Pages**, and under **Build and deployment** set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. The run called "Publish Loop to GitHub Pages" takes a minute or two. When it has a tick,
   Loop is at `https://<your-username>.github.io/<repository>/`.

On the phone, open that address and add it to the home screen: in Safari, Share then **Add to Home Screen**;
in Chrome, the menu then **Install app**. Open it once while online, and after that it works with no connection.
When a new version is pushed, phones fetch it the next time Loop is opened online, and use it from the time after that.

GitHub Pages works with a public repository on a free account. A private repository needs a paid plan, such as
GitHub Pro.

To update: unzip the newest loop-repo.zip over this folder, then commit and push. The workflow does the rest.

## The app itself

| File | What it is |
| --- | --- |
| `index.src.html` | The page's skeleton, with marks where the build drops the styles and scripts |
| `style.css` | Every style, including the themes and Blink's faces |
| `src/app/*.js` | The interface, in numbered parts: saving, home, lessons, the editor, the playground, progress, Blink. `src/README.md` lists what each part holds |
| `src/core/*.js` | The engines that run learners' code and the checkers that mark it |
| `src/sim-sh/*.js` | The practice Linux machine used by the Linux, networking and ethical hacking courses |
| `logic.js` | The rules that depend on the calendar (streaks, freezes, the daily goal, review dates, levels), with their own tests |
| `sim-pc.js` | The parts checker for the PC hardware course |
| `sim-rs.js` | The practice routers, switches and PCs for the Routers and switches course: a Cisco-style command line, and pings that really travel |
| `sim-cw.js` | The workbench for the How computers work course: circuits written one gate to a line (truth tables, drawings, latches), and a tiny CPU with its own machine code |
| `src/core/12-micropython.js` | The practice Pico for the Electronics course: MicroPython's `machine` and `time` on top of the Python engine, a pretend clock, and the board drawn and played back |
| `sim-win.js` | The practice Windows PC for the IT support and PowerShell courses: Command Prompt and PowerShell, with its files, network tools, programs, services, repairs and accounts, and faults a lesson can put on it |
| `sval.patched.js` | The JavaScript interpreter used where the host forbids `eval` |
| `app.js`, `core.js`, `sim-sh.js` | Joined from the parts in `src/` by `join.js`. Change the parts, never these |
| `pwa/`, `icons/`, `vendor/` | What the installable version needs: manifest, service worker, icons, the engines to work offline |
| `engines/` | TypeScript's type stripper and standard types, and the Lua engine (Fengari), which the build puts in the page. `engines/README.md` says where each came from |

## The lessons

`course-files.js` is the one list of lesson files, in the order the build joins them. Every script that
reads the lessons asks it, so a new file is added in one place.

| Files | What they hold |
| --- | --- |
| `courses.all.js` | Level 1 of the ten original courses, and the list of all courses (`COURSES`) |
| `course-linux.js`, `course-net.js`, `course-sec.js`, `course-pc.js`, `course-ai.js`, `course-ts.js`, `course-lua.js`, `course-rs.js`, `course-it.js`, `course-cw.js`, `course-el.js`, `course-ps.js` | Level 1 of the twelve newer courses |
| `ext-<course>.js`, then `ext-<course>3.js` to `ext-<course>5.js` | Levels 2 to 5 of a course. Each pushes four units onto its course (PowerShell has Levels 1 and 2 so far) |
| `ext-hard.js`, `ext-yhard.js`, `ext-ytidy.js`, `ext-qopen.js`, `ext-zopen.js`, `ext-rbridge.js`, `ext-projects.js` | Harder kinds of task: bug hunts, tidy-ups, open projects, the “Now for real” lessons and long projects |
| `ext-zzblink.js` | What Blink says in each course |
| `ext-zzfigs.js`, `figs.js` | Diagrams, and which lesson each one appears in |
| `ext-zzphotos.js`, `photos.js`, `photos/` | Photographs, their captions and credits. `photos.js` is written by `gen_photos.py` |
| `ext-zzyours.js`, `ext-zzyours2.js` | The running project for each course, and the "Try it for real" cards |
| `ext-zznudge.js` | A written nudge for the tasks that no single teaching card covers |
| `ext-zzback.js` | Which teaching card each task leans on. Written by `gen_back.js` on every build |

`ext-` files run in alphabetical order after the courses, which is why the ones that must come last start `ext-zz`.
Three of them are written by scripts and never by hand: `ext-zzback.js` (`gen_back.js`), `ext-hard.js`
(`gen_hard.py`) and `ext-projects.js` (`gen_projects.py`).

### Rules every lesson keeps

- British spelling. Curly quotes in prose, and straight quotes only inside backticks and code. No long dashes.
- Anything that is code, a file name or a key goes in backticks.
- A lesson ends on a task. A build is titled "Build: …", and each later stage starts from the one before.
- The answer a task expects must never need a curly apostrophe, because the app straightens them in code.
- Code that a learner reads on a phone stays within 46 characters a line where it can.
- The ethical hacking course is defensive: how attacks work in outline, the law, spotting and fixing
  weaknesses. No working exploit code, payloads or attack tooling.

`NOTES.md` has the shape of every kind of step.

## Tests

| File | What it checks |
| --- | --- |
| `suite.sh` | Runs everything below in three rounds, each with several parts at once; its log gathers them in order and ends with `finished`. New `t_*.js` and `check-*.js` files are picked up by themselves, and a new `t_*.py` is added to its list |
| `walk.py` | Plays lessons through the real interface in a phone-sized browser, answering right, or wrong first. Terminal tasks are typed a command at a time; add `script` to play them in the script view |
| `sweep.py` | Accessibility scan (`axe`), random tapping (`monkey`), old saved data (`store`) |
| `layout.py` | Every screen at 320, 360 and 412 pixels wide, for text cut short or spilling over |
| `e2e_sets.py`, `e2e_opt.py`, `pwa_test.py` | Reviews and checkpoints (`everycp` takes every checkpoint and level test of a course), first-run choices, the installable version |
| `t_*.py` | One feature each: the editor, the terminal (`t_term.py`), rebuilds, wrapping, Blink (`t_blink.py`, `t_hello.py`), the back button and terminal help (`t_help.py`), the learner’s own things (`t_yours.py`, `t_project.py`), the first step of help (`t_back.py`), the record of proof (`t_can.py`), two devices sharing an account and answers that arrive late (`t_sync.py`), the result, Practice and the settings (`t_screens.py`) |
| `t_*.js` | The rules and simulators, without a browser: `t_logic.js`, `t_sh*.js`, `t_git.js`, `t_xl2.js`, `t_rs.js`, `t_it.js`, `t_ps.js`, `t_cw.js`, `t_el.js`, and the Python engine against CPython's own output, `t_py.js` |
| `check-all.js` | The shape of every step of every course: nothing missing, answers that point at something real, unique ids |
| `check-<course>.js`, `check-py.py`, `check-rx.py` | Every step of a course in its engine: examples run, model answers pass, starters and wrong answers fail. `check-rs.js` also tries the other answers in `rscases.json`, `check-it.js` those in `itcases.json`, `check-ps.js` those in `pscases.json`, `check-cw.js` those in `cwcases.json`, and `check-el.js` those in `elcases.json` |
| `check-spell.js`, `check-blink.js` | Spelling and house style of every lesson; Blink's lines |
| `cases-*.json` with `pycases.py`, `rxcases.py` | Other right answers that must pass, and wrong ones that must fail |
| `shot.py` | The shared browser set-up the Python tests use, and their shared way of answering a task that is a terminal |

## Tools for writing lessons

Each prints how to use it in its first line.

| Tools | For |
| --- | --- |
| `stats.js`, `units.js`, `showl.js`, `cards.js`, `stages.js`, `review.js` | Counting and listing what is in the courses |
| `trun.py`, `tq.js`, `sh.js`, `g.js`, `pc.js`, `win.js`, `cfq.js`, `xlq.js` | Running a piece of code in one of the app's own engines |
| `tchk.py`, `tjx.py`, `tcfc.py`, `txl.py`, `topen.py`, `trx.py`, `tnx.py`, `tcf.py` | Trying an answer against a task's checker, in a browser |
| `ttry.js`, `xtry.js`, `gtry.js`, `cftry.js`, `shtry.js`, `pctry.js`, `shrun.js` | The same, without a browser, for the simulators |
| `look.py`, `look2.py`, `views.py`, `views2.py`, `uishots.py`, `figshots.py`, `figs_preview.py`, `montage.py` | Screenshots for looking over |
| `gen_back.js`, `gen_hard.py`, `gen_projects.py`, `gen_photos.py` | The scripts that write lesson files |
| `gen_card.py` | Draws `docs/gallery-card.png` and `icons/share.jpg` from the app's own screens |

## Other folders

| Folder | What is in it |
| --- | --- |
| `docs/` | The status and roadmap document that is also kept in the Claude project; `pictures-wanted.md`, the photographs and screenshots still wanted; and `more-hardware-courses.md`, the hardware courses worth adding next |
| `archive/` | Scripts that made one-off changes to earlier versions. Kept for the record, and not run by anything |

## Releasing a version

1. Build, then run the quick checks for what changed (`check-py.py ai`, `walk.py - "=ids" right`, and so on).
2. Run `./suite.sh` in the background. Do not build until it ends with `finished` and nothing has failed.
3. Move `main` to the tested commit: GitHub Pages publishes the installable version within a few minutes.
4. Publish the `loop.html` built from the same commit inside Claude, with `icons/share.jpg` as `thumb.jpg` if the picture changed.
5. Add a few lines to `NOTES.md`.
