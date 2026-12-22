# Loop: working notes (kept in loop-source.zip so they survive between sessions)

## Layout
See README.md for where everything is and how to build, test and release. src/README.md lists the parts of the three largest scripts.
Artifact: (link not shared) (publish with file_path + url). Zip the loop-app folder to loop-app.zip after building.
(Below this line the notes are a history, oldest first. File names in old entries are the names of the time: t_v40.py is now t_yours.py,
t_v42.py is t_hello.py, the patch scripts are in archive/, and src/app/22-yours, 22-zblink and 23-start are now 23-yours, 24-blink and 25-start.)

## Step schema (courses)
learn {h, md, code?, setup?, out?, norun?} · choice {q, opts, a (0-based), why, code?} · blank {q, code with ___, gaps, opts, why}
order {q, lines (correct order), out?, why, inline?} · spot {q, code, a (1-based line), why} · type {q, gap?, answers, why}
code/fix {q, starter, hint, sol, must [[re, msg]], mustNot, verify?, goalNote?, unordered?, carry?, setup?, alt?}
Lesson {id, title, blurb, build?, steps}. Unit {id, title, lessons}. Course {id, lang, name, file, main, says, setup?, units}.
Prose rules: no straight quotes in md/q/why/hint outside backticks; use ’ and “ ”. British spelling. No em dashes.

## Dec 2026 request (the owner)
1. Add Linux, ethical hacking, networking, PC hardware courses, plus ideas of my own.
2. Add more lessons to the existing courses (the six with Level 1 only: tsql, excel, git, react, next, cf).
3. Then a full review of Loop as a learning tool and how to make it one of the best.


## Dec 2026 additions to the request (same session)
4. Pictures/diagrams inside lessons as learning aids.  5. Exercises where the learner builds an app, to solidify learning.

## Dec 2026 design decisions
- sim-sh.js defines LOOP_SH: a practice Linux machine (shell, files, permissions, processes, apt, systemctl, ufw, pretend network).
  Worlds = langs: 'sh' (course id linux), 'net' (course id net), 'sec' (course id sec). core.js: isSh(lang). app.js: isTerm(lang) = git or isSh.
  Steps: setup (commands run silently as root first; `sim ...` commands shape the world: sim wifi off | gateway down | internet down |
  dns <ip> down | host <name> down | proc <pid> <user> <cpu> <cmd> | service <name> <port> on|off | firewall on | upgrades a b | own root <path>).
  Judging (LOOP_SH.check): if the model answer changes the machine -> compare end states (files, modes, owners, processes, packages, services,
  firewall, wifi, exported vars; `where: true` also compares the folder); else -> one of the learner's commands must print what the model's last
  command prints. `show: true` = both. `verify: 'cmd'` = compare that command's output after both. `alt: 'cmds'` = run again on a second world
  (catches typed-in answers). must/mustNot regexes run last. Output tasks get a goal box automatically (LOOP_SH.goal).
- sim-pc.js defines LOOP_PC: parts-list checker, lang 'pc' (course id pc). Steps use rules: { max, keep, min: {cores, ram, storage}, gpu, socket, size }.
- build.js concatenates: CORE = sim-sh.js + sim-pc.js + core.js; COURSE = course-linux/net/sec/pc.js + courses.all.js + ext-*.js (extra levels).
- New lesson id prefixes: lx (linux), nw (net), sc (sec), pc (pc). Test engines in node: t_sh.js; check every step: check-new.js.
- Figures: figs.js defines LOOP_FIGS (inline SVG, theme-aware). A learn or choice step can have fig: 'id'.
- Ethical hacking course is defensive: how attacks work in outline, the law (UK Computer Misuse Act 1990), spotting and fixing weaknesses,
  safe puzzles. No working exploit code, payloads or attack tooling, by design.

## Status (6 Dec 2026, end of session)
DONE and tested through the UI (walk.py right + wrong, e2e_sets):
- course-linux.js (12 lessons, lx), course-net.js (14, nw), course-sec.js (14, sc, defensive), course-pc.js (13, pc).
- figs.js: 19 diagrams; used across the four new courses and in s4l2 (sql-join), g3l1 (git-branch), w4l1 (box-model).
- ext-git.js: Git Level 2, units g5 to g8 (12 lessons). core.js Git simulator gained .gitignore, rm --cached, commit --amend, tag, show,
  stash, reset, revert, cherry-pick, rebase, merge --abort, branch -m, log <ref>/-n, and HEAD~n style names (patch20.py).
- ext-projects.js (written by gen_projects.py, never by hand): six-stage "Project" lessons u8l4 (Python expense tracker), j8l4 (JS to-do list).
  Expected output comes from really running each stage's model answer with python3 / node.
- Total 379 lessons in 14 courses. New lessons sit after the old ones in window.__loop.lessons(): git L2 at 314-325, new courses 326-378;
  the two project lessons are at 24 and 85.
- App changes: choice options render `code` (inline()); learn + choice steps take fig; terminal courses wrap long example lines (style v18);
  sim-sh: ls -l columns as on a real machine, unquoted variables split into words, DNS falls through to the next nameserver, 404 for missing pages.
Helper scripts: check-new.js (new-engine courses, node), check-git.js (Git L2, node), sh.js / pc.js / g.js (try a simulator from the shell),
look.py (screenshots of chosen steps), views.py / views2.py (main screens), figs_preview.py.

NOT DONE (offered to the owner as next steps):
- Level 2 for tsql, excel, react, next, cf (each needs its own engine read first; pattern = ext-<course>.js pushing four units).
- A course of my own: ideas were regular expressions, Bash scripting (needs if/for in sim-sh), PowerShell, how computers work.
- More project lessons (SQL library database, HTML/CSS profile page, React habit tracker), and projects at the end of later levels.

## Review (6 Dec 2026)
Written as a Claude Doc: "Loop as a learning tool: review and next steps", (link not shared)
A short status-and-roadmap copy is in the Project's docs (claude/loop-status-and-roadmap.md).
Order of next work proposed there: open-ended projects; bridge lessons to a real computer; Level 2 for the nine one-level courses;
harder task kinds; three-step hints; diagrams for older courses; a record of what the learner can do.
Published artifact is Version 28 (same URL). loop-app.zip was sent to the owner in this session.

## Second request of 6 Dec 2026 (evening): "do all three for all courses", plus protect-yourself content, a UI review and a code review
DONE and tested through the UI:
- New step kinds in app.js (patch21.py): 'open' = open-ended project (q, md, starter, checks[{text, tip, re|not|out|lines|probe+want|dom|rules}], sol, why)
  and 'do' = tick list for real-world steps (h, md, code?, as?, items[]). Neither is rated, reviewed or put in checkpoints. walk.py plays both;
  walk.py can pick lessons: '=id,id'  '~suffix'  '^prefix' (quote the argument: ~lp is a shell home directory).
- ext-rbridge.js: 14 "Now for real" lessons (ids end 4lr), one per course, at the end of Level 1. Install steps checked on official pages.
- ext-qopen.js: 9 open-ended projects (ids end lp): u8lp, j8lp, s8lp, w4lp, lx4lp, nw4lp, sc4lp, g4lp, pc4lp. NOT done: tsql, excel, react, next, cf
  (their checkers need work first: excel is one formula per task, react/next/cf are flow-based).
- ext-sec.js: Ethical hacking Level 2 "protecting yourself" (sc5 to sc8, 12 lessons). sim-sh ufw now understands `deny from <ip>`.
- UI review fixes (patch22.py, style v20): grouped course lists (GROUPS in app.js), distinct tab labels (linux.sh, network.sh, security.sh),
  course-neutral first-run wording, chips with courses in use first, dashboard Continue button no longer overflows, toasts per course kind.
- Code review: review.js prints the static scan. Fixed: failed saves are now reported (saveOk / cloudOk). Findings to write up:
  big closures (app.js 234 KB, core.js 183 KB, 96 lines over 300 chars), all course text parsed at start (1.3 MB), 70 globals from course files,
  24 empty catch blocks, no unit tests for streak/review dates, simulators tested mostly through lessons, error listeners in checkJsx/checkNext
  removed on normal paths only, older courses' step schema not validated by a node checker. No duplicate ids; learner HTML and tutor text are sanitised.
- Build order of ext files is alphabetical: ext-git, ext-projects, ext-qopen, ext-rbridge, ext-sec. Level 2 files must sort so that anything pushing
  into unit index 3 keeps the order: build lesson, open project (ext-qopen), bridge (ext-rbridge).
- ext-pc.js: PC hardware Level 2 (pc5 to pc8, 12 lessons; shop gained am5-12 and nvme-4000). Passes check-new and walk right/wrong.
STILL TO DO, in this order: Level 2 for next, cf (12 lessons each, file ext-<course>.js
pushing four units); then full test pass, publish, send loop-app.zip, add UI + code review sections to the review doc, update the project roadmap doc.
- sim-sh.js (backup sim-sh.v2.bak.js, patch23.py + patch23/*.js): scripting added. if/elif/else/fi, for, while/until, break/continue, `! cmd`,
  $( ), $(( )), "$@" $# $?, here-documents (<< EOF, quoted or not), [ ] / test, read (with `done < file`, IFS), exit in scripts, scripts run in
  their own shell (only exported variables, cd doesn't leak), date +FORMAT, basename/dirname. sed: s///gip, addresses (N, $, /re/, ranges), d, p, -n, -i.
  awk: a real small interpreter (patterns, fields, NR/NF, variables, arrays + for-in, if/else, printf, BEGIN/END, -F, -v, length/substr/toupper/tolower/int).
  New commands: tar (-c -x -t -z -v -f -C; archives are files starting with TAR marker), crontab (-l, -r, file, -), journalctl -u/-n, useradd/usermod/
  groupadd/userdel/chgrp (edit /etc/passwd, /etc/group), id/groups NAME, ssh-keygen, ssh-copy-id, ssh host cmd (canned), scp (nas.home has ssh + files).
  systemctl --now. shape() now includes `remote` (keys + files on ssh hosts). run()/prepare()/script() group lines with chunks(). Tests: node t_sh2.js (96).
- ext-linux.js: Linux Level 2 (lx5 to lx8, 12 lessons). Passes check-new and walk right/wrong.
- a11y: tab aria-label is now "file, Course" (axe label-content-name-mismatch). Dashboard Continue button wraps instead of cutting (layout.py flagged the ellipsis).
- sim-sh.js (backup sim-sh.v3.bak.js, patch24.py): network additions. dig NAME TYPE (A, AAAA, MX, TXT, NS, CNAME; hosts carry `rec`), nslookup -type=,
  www.shop.example alias (CNAME), flaky.example (drops pings 3, 6, 7 and jitters), curl -w '%{http_code}' / %{time_total} (000 when unreachable, -s hides
  the error), ss -uln (UDP list), ip -6 addr, ipcalc ADDRESS/PREFIX, nc -zv HOST PORT (refused vs timed out; hosts carry `ports`).
- ext-net.js: Networking Level 2 (nw5 to nw8, 12 lessons). Passes check-new and walk right/wrong.
- core.js (backup core.v17.bak.js, patch25.py + two follow-ups): T-SQL engine. GO and USE are one-line statements (GO followed by SELECT used to be swallowed),
  OUTPUT parameters, @@TRANCOUNT with counted BEGIN TRAN/COMMIT/ROLLBACK (errors when none open; a note if one is left open), DECIMAL(p,s) rounds to s,
  CREATE [NONCLUSTERED] INDEX … INCLUDE (…), SET SHOWPLAN_TEXT ON prints a simplified plan from EXPLAIN QUERY PLAN (Scan / Seek / Key Lookup / Sort),
  CREATE VIEW must have a batch to itself, CREATE OR ALTER VIEW and ALTER VIEW. app.js: SQL tasks can carry their own `setup` (base tables + extras),
  window.__loop.run = runCode (test hook). trun.py LANG 'code' runs code in the app's engines from the command line.
- ext-tsql.js: SQL Server Level 2 (t5 to t8, 12 lessons; credit table via T2_DB). check-new.js now checks Level 2 of tsql/excel/react/next/cf for wording and shape.
- core.js XL engine (backup core.v18.bak.js, app.v27.bak.js, patch26.py): dates (XD wrapper; sheet strings dd/mm/yyyy become dates; date +/- number is a
  date; date - date is a number; joined with & a date shows its serial, as in Excel), TODAY DATE YEAR MONTH DAY WEEKDAY EDATE EOMONTH DAYS NETWORKDAYS
  WORKDAY DATEDIF TEXT, COUNTIFS (rewritten) MAXIFS MINIFS AVERAGEIFS, UNIQUE SORT FILTER with spilling (Sheet.spills; #SPILL!, #CALC!), range arithmetic
  inside formulas (broadcast), named cells (step field `names: { Rate: 'B1' }`; cells['@RATE']), task field `also: [...]` = extra cells compared (for spills).
  varied() now shifts dates too. Tests: node t_xl2.js (31). check-new.js runs Excel Level 2 examples and tasks for real (node check-new.js --show x5).
- ext-excel.js: Excel Level 2 (x5 to x8, 12 lessons). Passes check-new and walk right/wrong.
- app.js React sandbox: fetch (pretend network: a step's `net` map; api.loop.dev unknown paths give 404; anything else fails), localStorage (frame.__store,
  lasts between runs in one preview; a task's `stored` seeds it), flow steps `wait: ms`, `saved: [key, text or regex]`, `click` with `nth`. friendlyJsx tells
  custom hooks from React's. trx.py file.json tries React code against a flow from the command line.
- ext-react.js: React Level 2 (r5 to r8, 12 lessons). Passes check-new (wording) and walk right/wrong.
- app.js Next engine (backup app.v28.bak.js, patch27.py + two follow-ups): loading.js and error.js conventions (nearest file up the tree; error.js must be a
  Client Component), next/cache (revalidatePath/revalidateTag/updateTag/refresh mark the page stale; cacheLife/cacheTag are no-ops), slow pretend server for
  URLs containing /slow/ (900 ms in a preview, 160 ms in a check), unknown api.loop.dev paths give 404, process.env (step field `env`; client files only see
  NEXT_PUBLIC_*), FormData, generateMetadata + title templates, forms: a function `action`/`formAction` is called with FormData (page redrawn only if stale or
  redirected), a plain GET form with a string `action` navigates to action?query. Flow steps: `{go, during:[dom rules]}`, `{wait}`, `click` with `nth`.
  Fixed: a flow that OPENS with {go, during} used to skip the during check (the starter passed n6l1). tnx.py file.json tries Next code against a flow.
- ext-next.js: Next.js Level 2 (n5 to n8, 12 lessons). Passes check-new (wording) and walk right/wrong. Taught in prose only (not run): <Suspense>,
  "use cache"/cacheLife, useActionState.
- core.js Cloudflare engine (backup core.v19.bak.js, app.v29.bak.js, patch inline in session): KV put options (expirationTtl >= 60, expiration, metadata),
  get(key, { type }), getWithMetadata, list({ prefix, limit, cursor }) with expiration/metadata, expiry on a pretend clock (request line `wait 600`);
  R2 buckets (step field `r2: { FILES: { key: 'text' | { body, type } } }`: head/get/put/delete/list, body/text()/json(), httpMetadata); D1 batch is one
  transaction (BEGIN/COMMIT refused with a pointer to batch), run() report shared with batch; fetch: `{ $status, $body }` values in `net`, unknown
  api.loop.dev paths give 404; ctx.waitUntil is awaited before the next request; Cron Triggers (request line `cron 0 0 * * *` calls scheduled(controller, env, ctx));
  new Headers(); request.body. Checker: `stored: true` compares what is left in KV, `calls: true` counts calls to other services, `types: true` compares
  every Content-Type, `alt.msg` replaces the generic second-world message. friendlyJs: "x.y is not a function" no longer always mentions console.log.
  tcf.py file.json runs Workers; tcfc.py file.json tries learner code against a task's checker.
- ext-cf.js: Cloudflare Level 2 (c5 to c8, 12 lessons). Passes check-new (wording) and walk right/wrong. Facts checked against developers.cloudflare.com on
  2026-12-07 (KV TTL minimum 60 s, eventual consistency up to 60 s, 1 write/s per key; cron in UTC; batch = one transaction; waitUntil 30 s; free plan 100,000
  requests/day; `cf` CLI in beta since 2026-09-28, Wrangler still the stable tool).
- Open projects for the Level 2 courses (ext-zopen.js, loaded last): t8lp (SQL Server, probes), r8lp (React, flows), n8lp (Next.js, flows), c8lp (Cloudflare,
  reqs + expect; KV or D1 both accepted). app.js openTest: checks may carry `flow` (React/Next) or `reqs` + `expect` (Cloudflare); T-SQL probes get a batch of
  their own (GO); stepOpen's bench gets net/stored/env/cf. Dom rules inside a flow need a msg to count as failing (helper D in ext-zopen.js).
  Cloudflare request lines (`// try:` and step reqs) may carry a body and headers: `POST /path {json} | Header: value`. Also `cron …` and `wait N`.
  window.__loop.openTest(id, code) + topen.py file.json print Y/n per check. Excel has no open project (one formula per task; no free sheet to judge).
- UI pass after Level 2 (style.css v22, backup style.v21.bak.css): read-only code (learn examples, choice/predict/type question code) now wraps on a narrow
  screen: codeLines() draws each line's indent as padding (--in) and a wrapped line hangs 2ch in behind a small arrow. Measured first: at 390 px 35 characters
  fit, and 408 of 1,038 examples (39%) had a longer line; nearly all in React, Next.js and Cloudflare. The editor still scrolls sideways. The Learn screen's
  Continue button wraps a long title on to a second line (.go2). The "Run the example…" placeholder wraps in terminal and SQL courses.
- checkJsx / checkNext: body in try/catch/finally, so the error listener and the hidden page are always removed, and a thrown error becomes a message.
- stats.js prints the counts used in the review. FINAL STATE 2026-12-07: 14 courses, 514 lessons, 3,222 steps, 709 run-for-real tasks, 78 guided builds,
  13 open projects (all but Excel), 14 "Now for real" lessons, 24 diagrams. Full walk right 514/514, wrong 514/514 (2,891 wrong answers tried; the two
  "accepted" notes are the free "print any message" tasks), layout 320/360/412 clean, axe 0 problems, e2e_sets 42, e2e_opt 25, store 11, monkey 3 runs,
  pwa_test 35, CSP samples pass, t_sh2 96, t_xl2 31, check-new 0 failures.
- STILL TO DO (ideas, none started): wrap or shorten long lines in the editor; collapse the brief on open projects after the first check; an Excel free sheet
  so that Excel can have an open project; Level 3 for the nine two-level courses; harder task kinds; three-step hints; diagrams for the older courses.
- 2026-12-07, second pass ("Finish the interface"). Backups app.v30.bak.js, style.v22.bak.css. style.css v23.
  * The editor folds long lines (Editor in app.js). The coloured layer is one block per line; paint() measures each block, gives its number in the gutter the
    same height (a small arrow marks folded rows), and sizes the editor and the step-through band by rows, not lines. A ResizeObserver repaints when the width
    changes. Settings: "Wrap long lines" (S.wrap, on unless false). Safety net: a hidden twin textarea (.ed-probe, no height) holds the same text; if its
    height differs from the coloured layer's, that editor drops back to sideways scrolling. Only Chromium could be tested here (WebKit and Firefox are not
    installed): t_wrap.py puts all 1,106 model answers and starters into editors at six widths, 0 out of step. t_editor.py drives it as a learner would (15 checks).
  * FOUND AND FIXED, an old fault: the line-number gutter set the editor's height, so code longer than the limit (12 rows in lessons) stretched the frame to
    show all of it while the textarea stayed at the limit. The lower lines could be seen and not tapped. The gutter's inner div is now absolutely placed, the
    frame is the height of the typing area, longer code scrolls inside it, and fades at the top and bottom show where more code lies. On a tall screen the
    limit grows (MAXR: (innerHeight - 430) / 24 rows, at most 28).
  * Open projects: the brief and checklist are a <details class="op-fold">, open at first, folded by the first check that leaves something to do
    (count shown in the summary), and left alone after that.
  * window.__loop.Editor exposed for tests. NB the test style QUIET turns every style change into a 1 ms transition, so read positions a frame later.
  Tests on this build: full right walk 514/514 (before the gutter fix), samples after it right 129/129 and wrong 65/65, open projects wrong 13/13, layout
  320/360/412 clean, axe 0, e2e_sets 42, e2e_opt 25, store 11, monkey 3, pwa 35, CSP samples, t_wrap 6, t_editor 15, check-new 0 failures.
- 2026-12-07, third pass ("harder kinds of task"). Backups app.v31.bak.js, core.v20.bak.js, style.v23.bak.css.
  * REBUILD FROM A BLANK PAGE (app.js: canRebuild, rebuilds, rebuildStep, startRebuild; S.rb = { lessonId: day }; S.done[id].d = day first finished).
    A finished Build whose later stages all carry over comes back REBUILD_GAP (7) days later as one task: the first stage's starter, a brief listing
    every stage, and the final stage's own checks. 60 of the 78 builds qualify (not Excel: one formula per stage; not Git or the later Python/JavaScript
    builds, whose stages don't carry). Practise has a card for it ("From a blank page", with "Rebuild it early" while one is waiting) and the dashboard
    lists a ready one under Next up. Session kind 'rebuild': 20 XP, result "Rebuilt from a blank page", the Playground keeps the new version.
    A code step may now carry `md`: shown under the question in a fold that closes after the first miss. Test: python3 t_rebuild.py [all].
  * BUG HUNTS and TIDY-UPS. Lesson flag `hard: 'hunt' | 'tidy'`; their tasks are `long: true`, which keeps them out of reviews, speed rounds and
    checkpoints. gen_hard.py writes ext-hard.js (Python u6lh, u6lt, u10lh; JavaScript j6lh, j6lt, j10lh), running every model answer with python3 / node
    and proving that each buggy program and each half-fixed version fails. ext-yhard.js (by hand, loaded after the Level 2 files): SQL s6lh, HTML & CSS
    w6lh, React r6lh, Cloudflare c6lh. 10 lessons, 20 long tasks. core.js checkCode: `maxLines` (blank lines and comments not counted); stepCode shows a
    live line counter (.lim) for it. Not done: Linux bug hunt, tidy-ups beyond Python and JavaScript Level 2.
  * HELP IN THREE STEPS (stepCode, every code task): miss 1 says what is wrong (+ the task's `nudge`, if it has one) with a "Show a hint" button; from
    miss 2 the hint is shown unasked, with the pieces or the answer on offer as before; long tasks get no pieces, and the answer only after four misses.
    Only the 20 long tasks have a hand-written nudge so far.
  * React handler errors: guardReact() wraps on* handlers of host elements for learner code (mountJsx, and Client Components in mountNext), so an error
    thrown by a press is caught, explained by checkJsx / checkNext, and shown under the live preview (onThrow). It used to arrive as "Script error.".
    friendlyJsx: assigning to state gets its own explanation.
  * Milestones: Bug hunter, From a blank page. Test helpers: tchk.py (py/js/sql checkers), tjx.py (React/Next/HTML checkers), units.js, showl.js.
  FINAL STATE after the third pass: 14 courses, 524 lessons, 3,268 steps, 729 run-for-real tasks, 78 guided builds (60 can come back as rebuilds),
  13 open projects, 14 "Now for real" lessons, 10 bug-hunt / tidy-up lessons. Full walk right 524/524 and wrong 524/524 (2,947 wrong answers), layout
  320/360/412 clean, axe 0, e2e_sets 42, e2e_opt 25, store 11, monkey 3, pwa 35, CSP samples, t_wrap 6, t_editor 15, t_rebuild 12 + all 60, check-new 0 failures.
  NEXT (none started): bug hunts for the other eight courses (Linux first), tidy-ups beyond Python/JavaScript, a written nudge for each ordinary task.
- 2026-12-07, fourth pass ("keep going": the next two rows of the roadmap). Backups app.v32.bak.js, core.v21.bak.js.
  * BUG HUNTS FOR THE OTHER EIGHT COURSES, all in ext-yhard.js (same IIFE as the first four, so they share HOW, Q2 and NUDGE):
    lx6lh (a script that miscounts: grep case + variable case; cut field, > for >>, wrong input file), nw8lh (units[7]: a monitor with $ missing and
    its branches swapped; http for https, > for >>, grep case), sc6lh (DEFENSIVE: safeguards that protect nothing: a log tally with the wrong case and
    no sort; chmod 644, cp without -r, a firewall never enabled), g6lh (a commit with nothing staged, a misspelt command; switch without -c, commit
    without -a, merge of the wrong branch, with a `must` so that skipping the branch can't pass), pc6lh (four faults that uncover a fifth; five faults
    under a budget), x7lh (units[6]: IF with > for >= and an unpinned cell; SUMIF with a quoted reference, the wrong column and a short range),
    t6lh (IF without BEGIN/END, = NULL; a WHILE with no step, a NULL total and an off-by-one), n6lh (a link to /games/ for /game/, params not
    awaited; fetch not awaited, the wrong property, a missing "use client"). Each lesson: learn, choice, a second question, two long fix tasks.
    Proved with scratch cases: for every task, the model answer passes and EVERY subset of the fixes short of all of them fails (120 partial fixes).
    Engine changes for them: app.js shell tasks may set `goal` (shown in place of the worked-out one); core.js xl check drops its "check the dollar
    signs" advice on long tasks (it would mislead on a second bug); core.js Git differ names the first commit whose message is wrong before it
    complains about the count. New helper: txl.py (formula vs an Excel task's checker).
    Known gap: the sheet engine's SUMIF does not stretch a short sum range to match the criteria range, as real Excel does (Range holds values only).
  * THE FIRST STEP OF HELP, FOR EVERY TASK (732 code/fix tasks: 36 have a nudge in the lesson, 243 a written one, 453 a card to read again).
    - ext-zzback.js (written by gen_back.js, which build.js now runs on every build): LOOP_BACK = { lessonId: { stepIndex: cardIndex } }. For each
      ordinary task, the teaching card of the SAME lesson that covers most of what the task's new code needs (tokens weighted by rarity in the course;
      an earlier card wins a near tie; the first card with code is the fallback). back-overrides.json holds 65 corrections made by reading every
      choice (node cards.js courseId lists a lesson's cards beside the choices). Builds, bridge lessons and projects are left out on purpose:
      a card from another lesson is too easy to get wrong.
    - ext-zznudge.js: LOOP_NUDGE = { 'lessonId#step': text }, 243 hand-written nudges for the stages of the 78 builds and the 3 capture-the-flag steps.
    - app.js: at start-up each step takes s.back = { l, i } and s.nudge. At a first miss stepCode shows the nudge, or "A nudge: this uses what you met
      in ‘<card>’. Read it again"; from the second miss the link stays under the hint. lookBack() shows the card in a sheet (text, figure, code, and
      for Excel the sheet worked out), with the lesson's other cards one tap away. Test: python3 t_back.py (40 checks).
    - check-new.js fails if any task in any course has no first step of help, if a pointer isn't a card before its task, or if a written nudge
      breaks the wording rules or repeats the hint.
  * Found by the tests and fixed: the console's output box could not be reached from a keyboard once it scrolled (axe, only when output was long:
    now tabindex 0 with a label; sweep.py axe scans a first miss and the card sheet too); a speed round left by anything but its own button kept its
    clock and could draw a question over another screen (only reachable through the test hooks; go() now stops it).
  FINAL STATE after the fourth pass: 14 courses, 532 lessons, 3,308 steps, 745 run-for-real tasks, 78 guided builds (60 can come back as rebuilds),
  13 open projects, 14 "Now for real" lessons, 18 bug-hunt / tidy-up lessons (16 hunts, one or two in every course; 36 long tasks).
  Tests: full walk right 532/532 and wrong 532/532 (2,995 wrong answers) before the last two small fixes; on the final build, every third lesson right
  (178/178), every fourth wrong (133/133, 727 wrong answers), the eight new lessons wrong, CSP samples 14/14 twice, layout 320/360/412 clean (645 to 656
  screens each), axe 0, e2e_sets 42, e2e_opt 25, store 11, monkey 3 (three times over), pwa 35, t_wrap 6, t_editor 15, t_rebuild 12 + all 60, t_back 40,
  check-new 0 failures, check-git 0, t_sh2 96, t_xl2 31.
  NEXT (none started): a trial with a real learner; tidy-ups beyond Python/JavaScript and a second, harder hunt at the upper levels; written nudges
  for the harder ordinary tasks; diagrams for the older courses; a record of what you can do; splitting the big files.
- 2026-12-07, fifth pass ("keep working through the roadmap until it is done"). Backups app.v33.bak.js, core.v22.bak.js, style.v25.bak.css.
  ROADMAP BEING WORKED, IN ORDER: (2) more harder tasks, (3) written nudges for the harder ordinary tasks, (5) a record of what you can do,
  (4) diagrams for the older courses, (6) tidying the code, (7) Level 3 for the ten two-level courses. (1) needs the owner; (8) needs a server.
  * DONE (2): ext-ytidy.js. Tidy-ups s6lt, w6lt, r6lt, c6lt, lx6lt, t6lt, x7lt (two long tasks each) and second bug hunts s12lh, w12lh.
    core.js overLimit(lang, step, code): `maxLines` now works in every engine (checkCode wraps the terminal, Git, Cloudflare and T-SQL checkers;
    app.js stepCode wraps the HTML, React and Next.js ones). tjx.py applies it too. Proved with scratch cases (92 cases: starters fail, model
    answers pass, every partial fix of the two hunts fails, near-misses behave as intended).
  * DONE (3): 232 more written nudges in ext-zznudge.js, for the ordinary tasks of the upper levels (units 9+ of the four big courses, units 5+
    of the other ten). 475 written nudges in all. A task may now have a sentence AND a card: the sentence shows first, with "Read ‘card’ again".
    stages.js --upper lists such tasks; check-new no longer objects to both. t_back.py: 42 checks.
  * DONE (5): "What you can do" (app.js: lessonKind, proofOf, canDo, canText, viewCan; view 'can'; dashboard section with [data-can]).
    Built from S.done alone: each ordinary finished lesson is a skill, proved by its last written task; builds and projects (with rebuilds),
    harder tasks, and real-computer lessons under their own headings; one <details> per course; "Copy as text" (falls back to a sheet with the
    text selected when the clipboard is refused). Test: python3 t_can.py (42 checks, both themes, axe, 320 px, calm). Added to sweep.py axe and
    monkey, and to layout.py.
  * DONE (4): 47 new diagrams in figs.js (helpers T, B, L, A, N and a new C for dots), placed on 65 teaching cards by ext-zzfigs.js
    (LOOP_FIGMAP: 'lessonId#step' -> figure id; 15 are shared by Python and JavaScript, 3 by SQL and SQL Server). 89 steps now carry a picture
    (24 before). figshots.py draws any set of them in a grid for looking over. check-new verifies placements, captions and descriptions.

## Fifth pass, continued (7 Dec 2026): rows 6 and 7

**Row 6, tidying the code: DONE (in Version 33).**
- `logic.js` (new): `LOOP_LOGIC`, the calendar rules with no page or storage: dkey, addDays, dayNum, streakFrom/streak/bestStreak/daysAway,
  settle (pure: returns what to do), earnsFreeze, goalHit, GAPS/remember/isDue, levelOf/levelStart, TIERS/nextTiers. app.js delegates to it
  (`const LG = LOOP_LOGIC`). Loaded first in CORE_SRC. `node t_logic.js`: 100 direct tests (London clock, both clock-change days,
  400 made-up histories checked against a second way of counting). 21 planted mistakes all caught (scratchpad mut/run.js).
- app.js, core.js, sim-sh.js are now JOINED from parts: `src/app/*.js` (25), `src/core/*.js` (11), `src/sim-sh/*.js` (18).
  `node join.js` (build.js runs it first) joins in name order; `--check` reports staleness; it REFUSES to overwrite a joined file that
  was edited by hand (hash memo in src/.joined.json; `--force` overrides). Middle parts must parse alone (checked on every join).
  **Edit the parts, never app.js/core.js/sim-sh.js.** src/README.md says what each part holds. Still one scope per script (said so).
- sim-sh's 900-line command table became `var CMDS = {}` plus one `Object.assign(CMDS, {…})` per group file.

**Row 7, Level 3 for the ten two-level courses: IN PROGRESS.** Pattern: units 9 to 12, three lessons each, builds in units 10 and 12,
file `ext-<course>3.js`, every task has `nudge:` in the lesson. Levels are counted automatically (four units = a level).

- **Linux: DONE** (`ext-linux3.js`, lx9l1 … lx12l3; 20 tasks). Engine work in src/sim-sh: functions (`name() { }`, `function name`,
  local, return), `case … esac`, `{ }` groups, shift, `set -e/-u/-x/-o pipefail`, `bash -x`, full `${ }` (:- := :? :+ # % %% ## / // ^^ ,,),
  aliases, source/., type, command -v, PATH lookup for own scripts (`onPath`), `&` jobs / jobs / wait / nohup / kill %n and named signals,
  xargs (-n, -I), find (-mtime -size -newer -empty -maxdepth -mindepth -not -type l -exec …\; / + -delete -print), symbolic links
  (`LN`, `P.follow`, node/get take keepLast; ln -s/-f/-n, readlink, ls -l arrows, shape() compares link targets), diff (normal, -u, -q),
  ages and sizes for lessons (`sim age DAYS path…`, `sim size 3M path…`; `ageOf`, `when`), systemd units of your own
  (/etc/systemd/system/*.service, daemon-reload, start/stop/enable with real faults, Restart=always after kill, journal kept in
  sim.journal so the route taken doesn't change the judged state, python3 -m http.server PORT is served to curl and shown by ss).
  Judge now also compares which command a kept process runs.
  Tests: `node t_sh3.js` (127), `node shrun.js lessonIds` (shows every example and model answer), `node shtry.js cases.json`
  (92 right and wrong answers behave as intended; cases in scratchpad lx3cases.json). Walks right 12/12, wrong 12/12 (73 wrong answers).
- Networking, Ethical hacking (defensive only), PC hardware, Git, Excel, SQL Server, React, Next.js, Cloudflare: still to do, in that order.

**Version 34 published (7 Dec, evening): Level 3 for Linux and Networking, plus two fixes.**
- FOUND AND FIXED: `traceroute`, `tracepath` and `host` had been lost from the practice machine some time after the v3 backup (a rewrite of
  curl took its neighbours with it). Walks did not catch it, because the model answer and the learner's answer both said "command not
  found" and so matched. Restored from sim-sh.v3.bak.js. Guards added: check-new FAILS any example or model answer that runs a missing
  command (say `oops: true` where that is the point); t_sh3 checks every command the manual lists exists.
- Accessibility: a code block wider than the screen is now reachable by keyboard (`scrollers()` in 01-icons-helpers, called by reach()
  and openSheet); style v27.
- Networking Level 3 DONE (`ext-net3.js`, nw9l1 … nw12l3, 24 tasks). Engine: ip route add/del/get with longest-prefix choice, networks
  beyond a second router (`sim net 10.8.0.0/24 via 192.168.1.30`, `sim addhost NAME IP`), `tcpdump -r` with filters over saved captures
  (text files whose first line is `# packet capture`), `nmcli dev wifi list` (-f, -t), ufw `allow from NET to any port N` and delete,
  `P.letsIn` / `P.knock`, `ssh host curl|nc` aimed back at this machine (refused = nothing listening or bound to 127.0.0.1; timed out =
  firewall), http.server `--bind`, dig/nslookup/host skip /etc/hosts, `tail -n +N`, `head -n -N`, `grep -x`, ssh stops reading its own
  options at the host name, `systemctl is-active/is-enabled` print on stdout with an exit code (and --quiet). Judge compares routes.
  96 answers tried (scratchpad nw3cases.json): 95 as intended, 1 harmless.
- Tests on the V34 build: shell lessons right 110/110 and wrong 110/110 (660 wrong answers), every fourth of all lessons right 142/142,
  every seventh wrong 81/81, axe 0, rebuild-all 64, monkey 3, store 11, e2e_sets 42, e2e_opt 25, pwa 35, editor 15, rebuild 12, wrap 6,
  back 42, can 42, CSP 16 + 14. (Layout sweep still running when it was published.)

**After V34 (not yet built or published):**
- Ethical hacking Level 3 DONE at source level (`ext-sec3.js`, sc9l1 … sc12l3, 27 tasks; defensive throughout: spotting, checking,
  fixing, scope and law). Engine: `sha256sum -c`, `grep -f`, curl -v certificate details and failures (`sim cert HOST expired|soon|
  selfsigned|wrongname`, error 60, `-k`). 92 answers tried (sc3cases.json), all as intended.
- PC hardware Level 3 DONE at source level (`ext-pc3.js`, pc9l1 … pc12l3, 23 tasks). sim-pc.js: noise (dB) and idle watts in the summary,
  board.sata and .wifi, case.bays/.psu/.damp, new parts (boards am5-atx-wifi, am5-matx-wifi; cases tiny, silent, server; cooler quiet;
  psu sfx-600; storage hdd-8000), rules quiet/idle/wifi/tiny/mirror/disks/ssd. `node pctry.js cases.json` (89 lists tried).
- Still to do: Git, Excel, SQL Server, React, Next.js, Cloudflare.

## Version 35 published (7 Dec 2026): Level 3 for Ethical hacking, PC hardware and Git

- New lesson files: `ext-sec3.js`, `ext-pc3.js`, `ext-git3.js` (12 lessons each, units 9 to 12, builds in units 10 and 12).
- Git simulator (`src/core/07-git.js`): log searching (`--grep`, `-S`, `-- file`, `--stat`, `-p`, ranges `A..B`), `blame`, `diff A B`, `show REV:file`,
  `restore --source`, looking at old commits (detached HEAD), `reflog` and `HEAD@{n}`, `bisect`, `merge --squash`, `commit --amend`, forced pushes with a lease,
  remotes other than origin (`upstream`), `remote rename`, `push --delete`, `fetch --all`, `pull --rebase`, `branch -r/-a`, and `status` against the remote branch.
  Set-up directives: `!readonly URL` (somebody else's project: pushes get a 403) and `!merged FROM BRANCH TO` (a pull request accepted).
  The judge now compares extra remotes, and words a missing-in-the-middle commit and a branch left on GitHub properly.
- Five diagrams for Git Level 3 (`git-reflog`, `git-bisect`, `git-amend`, `git-squash`, `git-fork`).
- New tools: `check-git.js` covers Levels 2 and 3; `gtry.js cases.json` tries right and wrong answers; `t_git.js` has 126 direct tests of the simulator.
  `suite.sh LOG [ids]` runs the whole pre-publish suite (never build while it runs).
- Suite on the published build: Git and Excel lessons right 66/66 and wrong 66/66 (371 wrong answers), sample walk 101/101, axe 0, rebuild-all 70,
  random tapping x3, store, e2e 42 and 25, pwa 35, editor 15, rebuild 12, wrap, back 42, can 42, strict-policy walks 13 and 12, layout clean at 320/360/412.
  The build before it walked all 189 lessons of the five shell-style courses right and wrong (1,124 wrong answers).

## After V35 (since published)

- Excel engine (`src/core/06-excel.js`): LET, IFNA, SWITCH, TEXTBEFORE/TEXTAFTER/TEXTSPLIT, SORTBY, TAKE, DROP, SEQUENCE, CHOOSECOLS, HSTACK, VSTACK, TRANSPOSE,
  ROWS, COLUMNS, XMATCH, RANK, EXACT, MROUND, CEILING, FLOOR, PMT, FV, PV, the `E2#` spill reference, any formula can now spill, functions work across a list
  (`SUMIFS(…, E2#)`, `IF(range>…)`), XLOOKUP match and search modes and whole rows or columns handed back. The "check which references need dollar signs" hint
  is now only given when pinning would really fix the answer. `ext-excel3.js` holds Level 3; `check-xl.js`, `xtry.js`, `xlq.js` are its tools.
- SQL Server engine (`src/core/09-sql-server.js`): UPDATE … FROM with joins, DELETE alias FROM … JOIN, OUTPUT (as RETURNING), MERGE (matched / not matched /
  not matched by source), DATEFROMPARTS, foreign keys enforced, constraint errors worded as SQL Server words them. The engine runs in node with `vendor/sql-asm.js`:
  `node tq.js 'SELECT …'`, and `check-tsql.js` checks the lessons. `ext-tsql3.js` holds Level 3.

## Version 36 published (7 Dec 2026)

Level 3 for Excel (x9 to x12) and SQL Server (t9 to t12), six new diagrams, and SQL Server examples that
stop with an error now show the error. 625 lessons. Suite: Excel and SQL Server lessons right 79/79 and
wrong 79/79 (462 wrong answers), sample 105/105, accessibility 0, rebuild-all 70, random tapping x3, old
saves, e2e 42 and 25, PWA 35, editor 15, rebuild 12, wrap 6, back 42, can 42, strict-policy walks 14 and
12, layout clean at 320, 360 and 412, all node tests. Release copy in /home/claude/rel36.

## After V36 (since published)

Workers engine (src/core/08-cloudflare.js): crypto (randomUUID, subtle digest/importKey/sign/verify,
HMAC-SHA-256 only), a practice clock in place of Date (starts 2026-12-07T08:00Z, moved on by `wait`),
TextEncoder/TextDecoder/btoa/atob, Set-Cookie and Cache-Control compared part by part, `stored: true`
also compares expiry, and D1 practice databases are now closed after each run (they never were, which
ended in Aborted(OOM) after a few hundred runs in one page). Cloudflare Level 3 is ext-cf3.js.

## Version 37 published (7 Dec 2026)

Cloudflare Level 3 (c9 to c12), the Workers engine changes listed above, and Workers examples that stop
with an error now show it. 637 lessons. Suite: all 36 Cloudflare lessons right and wrong (221 wrong
answers), sample 107/107, accessibility 0, rebuild-all 72, random tapping x3, old saves, e2e 42 and 25,
PWA 35, editor 15, rebuild 12, wrap 6, back 42, can 42, strict-policy walks 14 and 13, layout clean at
320, 360 and 412, all node tests. Release copy in /home/claude/rel37.

## Version 38 (7 Dec 2026): what went in

- Blink says something different in every course (ext-zzblink.js, LOOP_BLINK[courseId] = { first, early, go, far, win, miss };
  blinkSay() in src/app/04-progress-rules.js picks by day and lessons done). check-blink.js checks the lines; t_blink.py tests them.
- UK spelling sweep: check-spell.js reads every lesson and every string in the app's source. It found eight places, all in HTML & CSS,
  where the CSS colour `gray` or `prefers-color-scheme` sat in prose. The CSS lessons now use `grey` (valid CSS) throughout. Words that
  belong to a language (`color`, `center`, `Math`, the Authorization header) and real tool output (Git's "Initialized empty Git
  repository", SQL Server's "is not a recognized…") are allowed, and listed in the checker.
- The row of courses on Practise and of languages in the Playground no longer scrolls sideways: it shows the courses in use, wrapped,
  and a More button that opens the Courses sheet (courseSheet({ pick, title, lead, sel, langs })).
- React Level 3 (ext-react3.js, units r9 to r12). The pretend network grew: "POST https://…" keys, a key ending in "?" for any query,
  answers of { $: status, body, wait } ($: 0 is a dead connection) or a function of the request; flow steps `sent`, `key`, `blur`.
  check-rx.py (react|next) checks examples, model answers and starters in the browser; rxcases.py runs wrong-answer cases
  (scratchpad r3cases.py: 115 cases).

## After V38 (the review)

- Home tab strip: whole tabs only (fitTabs in 14-home.js). It used to scroll sideways, and on a wide screen it scrolled the current
  course out of sight (offsetLeft was measured from the page column).
- Editor symbol keys: wrap with a mouse; on touch one scrolling row with a fade (.keys.more) while there is more to the right.
- Feedback buttons wrap rather than cut "Try again" to "Tr…" at 320px. Key colour tiles no longer push the fourth off screen at 320px.
- layout.py: #main no longer counts as a place content may hide sideways; a second miss on a task is visited; buttons half hidden in a
  sideways-scrolling row are reported (LOOP_ROWS switch is temporary).
- Python engine: Skulpt printed floats to 16 significant figures (0.94 came out as 0.9399999999999999). pyFloats() in
  src/core/02-python.js now prints the shortest text that reads back as the same number, as Python does.
- AI from scratch, Level 1 (course-ai.js, id 'ai', lang 'py'): 12 lessons. Two courses can now share a language: canon(lang) in
  13-chrome.js gives the Playground one editor per language. check-py.py checks it; pycases.py runs wrong-answer cases.
- Three drawn maps of real tools (figs.js): xl-window, ssms-window, gh-pr. Real screenshots of Excel, SSMS and GitHub are their
  makers' copyright, and the workspace cannot reach Wikimedia, Unsplash or Pexels (only GitHub and the package registries).

## Next.js Level 3: plan (not started)

Row 7's last course. Units n9 to n12, builds in n10 and n12, nudge and hint on every task; check with `python3 check-rx.py next` and rxcases.py.
Checked on 7 Dec 2026 against https://nextjs.org/docs/app/guides/forms (last updated 23 Nov 2026):
- Validation messages: the form's component becomes a Client Component and uses `const [state, formAction, pending] = useActionState(createUser, initialState)`
  from 'react'; the Server Function's signature becomes `(prevState, formData)` and it returns the new state. `<form action={formAction}>`.
- A pending button in a component of its own: `const { pending } = useFormStatus()` from 'react-dom', nested inside the form.
- Optimistic updates: `const [optimistic, addOptimistic] = useOptimistic(items, (state, newItem) => [...state, newItem])` from 'react'.
- Extra arguments: `updateUser.bind(null, userId)`. Always check who is signed in inside each Server Function.
The practice engine runs React 18.3.1, which has none of these three hooks, so 08-engine-next.js needs shims for them (in ClientReact and in
the 'react-dom' module), and a 'next/headers' module with cookies() if sign-in is taught. Still to verify with a search before writing:
whether middleware.js is now proxy.js in the current Next.js, and the current caching directives. Suggested units: forms people trust
(useActionState, useFormStatus, useOptimistic); signing in (cookies, a protected page, a redirect; Build: a members' area);
data that stays fresh; finishing touches (Build).

## Version 39: published (7 December, late evening)
Review fixes (tab strip shows whole tabs, symbol keys fade and hide with a mouse, feedback buttons share a row on narrow screens, key colours fit, Blink's welcome),
Python prints floats the short way, AI from scratch Level 1 (12 lessons), three drawn tool maps (Excel, SSMS, a pull request).
Suite clean: Python + AI + three map lessons 81/81 right and wrong (473 wrong answers), every-6th walk 111/111, axe 0, monkey x3, store, e2e 42/27, pwa 35, editor 15, rebuild 12, wrap 6, blink 30,
back 42, can 42, strict-policy walks, layout 320/360/412 all 0 (777/775/783 screens), check-rx react 0 failures, check-py ai 0 failures, node checks all clean.
Found while reading for V40: mergeState() drops calm, exp, proj, rb and wrap when the account copy is merged in. Fix in V40.

## Version 40: what went in (7 December, night)
The eight suggestions from the review, the first photographs, and a saving fix.
- New part src/app/22-yours.js holds nearly all of it. The words are in ext-zzyours.js (LOOP_PROJECT: one project a course, a stage for each unit of Level 1; LOOP_REAL: a card for each unit of Level 2).
  State: S.pj[unitId] is a bitmask of ticks, S.real[unitId] = 1, S.fit (Blink's outfit), S.size 0/1/2, S.hc, S.name (for certificates), S.wk { w: Monday's date, n: lessons this week }.
- Learn list: after a unit's checkpoint come "Your project: ..." and "Try it for real: ..." rows (yoursRows). They wait until the unit is finished. Under a folded, finished unit they stay until ticked off.
  The Playground shows the stage in hand above the editor (pjCard). t_project.py runs a model answer for each stage that uses a practice machine or database.
- Search: the magnifier in the header. Every lesson title and blurb and every teaching card (heading, text, code), in every course. A card opens to read; a lesson can be started or shown in the course.
- Week's challenge (weekly): days, XP or lessons, rotating by week, sized to the daily goal. On the dashboard under This week. Done -> a result card with Copy as text (and Share in the installed app). Not in calm mode. No XP.
- Blink: outfits (cap 5 lessons, glasses 15, bow tie a level, crown 50) drawn in CSS on a <u> inside .blink; picker in settings; a spin on a level-up or a finished challenge; tap Blink on Learn for another line.
- Text size: a CSS zoom on #app, #sheet and #toast (--zoom), 1 / 1.1 / 1.2, never letting the layout go under 320 px wide (applyLook). High contrast: token overrides under :root[data-hc="1"], light and dark.
  The settings button is data-hcset, NOT data-hc: the root carries data-hc, so closest('[data-hc]') matched every tap on the page (found by t_v40).
- Certificates (certSheet): one for each finished level, from the Learn list, the skills list and the level-up result. Name kept in S.name. Print only in the installed app (the artifact frame blocks printing). Says plainly it is not a qualification.
- Wide screens (1000 px and up): 760 px column; coding tasks (.step.two with .pane-l / .pane-r) and the Playground (.page.play) in two panes. #app[data-two="1"] puts the footer under the right pane.
- Photographs: photos/*.webp (nine, all CC0 from the WordPress Photo Directory, cropped by photos/make.py; the router's sticker and a wireless card's label are blurred) -> gen_photos.py -> photos.js (LOOP_PHOTOS).
  ext-zzphotos.js has sizes, alt text, captions and the map to teaching cards. figHtml draws an <img> when a figure has .img. Five more pictures from Wikimedia Commons are held back until their licences are confirmed.
- Fixes found on the way: mergeState() dropped calm, exp, wrap, proj and rb when the account copy was merged in (now kept; ticks are OR-ed together);
  screen-reader-only text made the page itself taller than the screen, so scrollIntoView could slide the whole app up (#main is now position: relative).
- Tests: t_v40.py (91 checks, phone, wide and 320 px), t_project.py (12), sweep.py axe now covers the new sheets and high contrast (0 problems), e2e_opt updated for the search chip. Both new scripts are in suite.sh.

## Version 40: published (8 December, 01:45)
Suite clean on the build of 7 Dec 23:16: 69 chosen lessons right and wrong (388 wrong answers), every-6th walk 111/111, axe 0, monkey x3, store, e2e 42/27, pwa 35, editor 15, rebuild 12, wrap 6, blink 30, t_v40 91, t_project 12,
back 42, can 42, strict-policy walks, layout 320/360/412 all 0 (777/769/778 screens), check-rx, check-py and every node check clean. Release copy in /home/claude/rel40.
The session stopped at a usage limit at 23:20 on the 7th with the suite running; it finished at 23:42 and was published when the session resumed.
Next.js Level 3 was started in a second copy, /home/claude/app41 (patch41.py written there, not applied). That copy is now dropped: the work carries on in /home/claude/app.

## Version 41: what went in (8 December, small hours)
Next.js Level 3, which finishes roadmap row 7: every course that had two levels now has three.
- ext-next3.js (units n9 Forms people trust, n10 Signing in) and ext-next3b.js (n11 Data that stays fresh, n12 Finishing touches). 12 lessons, 76 steps, 26 tasks, builds n10l3 (a members' area) and n12l3 (a notice board).
- The practice Next.js (08-engine-next.js, applied by patch41.py and a few edits after it) gained: useActionState and useOptimistic (on ClientReact), useFormStatus ('react-dom'; a <form> whose action is a function is drawn
  through SimForm, which knows when that function is running), cookies() from 'next/headers' (read anywhere; set and delete only while a Server Function or Route Handler runs; an empty value or maxAge 0 deletes),
  proxy.js with a matcher and NextResponse.redirect (middleware.js gets a message saying it was renamed in Next.js 16), and a real small cache: a function declaration that starts with "use cache" is rewritten by cacheWrap()
  to run through __cached, keyed by its name and arguments; cacheTag labels the entry, updateTag deletes it (Server Functions only), revalidateTag marks it stale (the next reader gets the old answer once), revalidatePath empties the cache.
  cookies() inside a cached function is refused. A pressed button's name and value now reach the Server Function (FormData with the submitter).
- New in lesson steps: `cookies: { name: value }` starts the preview's browser with cookies. New in checks: `{ click, during: [rules], after: ms }` looks at the page while the function is still running; `{ cookie: [name, value | true | null] }` looks in the jar.
  An `api` step whose handler throws now gives the error and then the step's own message.
- Expected text must not need a curly apostrophe: the app straightens curly quotes in submitted code (core 01-languages.js), so "That code isn’t right." could never match. check-rx.py now re-checks each model answer with its quotes straightened.
- Facts checked on nextjs.org on 7 and 8 Dec 2026: forms guide, authentication guide, cookies, proxy (Middleware was renamed Proxy in Next.js 16), "use cache" (needs cacheComponents; key = arguments and closed-over values; no cookies/headers inside),
  cacheTag (one or more strings), Revalidating (updateTag in Server Functions only; revalidateTag(tag, 'max') is stale-while-revalidate and works in Route Handlers).
- Two Level 2 sentences that said the preview couldn't run useActionState or cache anything were changed to point at Level 3.
- Tests: check-rx.py next 0 failures; scratchpad nxcases.py 58 wrong-answer cases, all as expected; nxeng.js engine experiments; the 12 lessons walked right and wrong through the UI.

## Version 41: published (8 December, 02:38)
Suite clean: all 39 Next.js lessons right and wrong (220 wrong answers), every-6th walk 113/113, axe 0, monkey x3, store, e2e 42/27, pwa 35, editor 15, rebuild 12, wrap 6, blink 30, t_v40 91, t_project 12,
back 42, can 42, strict-policy walks, layout 320/360/412 all 0 (777/776/775 screens), check-rx react and next 0 failures, check-py ai 0, every node check clean. Release copy in /home/claude/rel41.
Version 42 (five more photographs with credits, and more of Blink) was built alongside the run in a second copy, /home/claude/app42, and brought back into /home/claude/app afterwards.

## Version 42: what went in (8 December, about 02:45)
Five more photographs, with credits, and more of Blink. Built in /home/claude/app42 while the V41 suite ran, then copied back.
- Photographs: ph-m2 (pc1l3#5), ph-board (pc1l2#1), ph-plug (nw3l4#3), ph-fibre (nw1l1#5), ph-tidy (nw11l2#1). All from Wikimedia Commons; the owner read each page's licence and sent screenshots,
  because the workspace cannot open Commons (WebFetch fails, and no browser was connected). M.2 and fibre are CC0; board, plug and rack are CC BY-SA 4.0. LOOP_PHOTO_CREDITS in ext-zzphotos.js lists them;
  figHtml adds a "Photo from Wikimedia Commons, CC BY-SA 4.0" link under those three; creditsSheet() (22-yours.js) is opened from settings. The authors' names are not in the app: the credit links to each
  picture's page, which names its author (CC BY-SA 4.0 section 3(a)(2) allows a link). Add the names if the owner sends them. photos/make.py turns the tall M.2 picture on its side (TURN).
- New part src/app/22-zblink.js: dayPart/HOURS/hourSay (six parts of the day), formSay() (a sentence and a mood from S.rec), noteForm(acc) (records a lesson in S.rec and returns a remark for the result screen),
  fbBlink(ok) (Blink in the feedback panel; L.bad counts misses running), RECOVER titles, helloDue/helloScreen/helloMaybe (the opening screen). patch42.py made the edits to the older parts.
- State: S.rec = last 12 [accuracy, day] for lessons and practice; S.hi = when the opening screen was last shown; S.nohello = switched off. All three are tidied and merged.
- The opening screen is a sheet with class "hello" (full height). It shows over 'home' or 'dash' (someone with a history lands on the dashboard), once a browser session (sessionStorage loop.hi) and once in three hours (S.hi),
  and again on coming back to the tab after three hours. shot.py sets loop.hi to "never" unless new(..., hello=True), so the older tests never meet it. window.__loop.hello() opens it for tests.
- Home message: on a quiet day it opens with hourSay(); the streak line has midday, afternoon and after-midnight forms; on alternate turns a remark on form takes the place of the course line (only when S.rec has something to say).
  Tapping Blink: hour, then form, then course lines, with a different move each time.
- CSS (end of style.css): faces oops, wow, kind, sleepy; moves nod, no, wave, cheer, droop, peek, wake; the eyes glance with `translate` so the wink's `transform` still works.
- Tests: t_v42.py (47 checks), sweep.py axe covers the opening screen, the credits sheet and a credited photograph; t_blink and t_v40 had three expectations brought up to date; check-spell.js skips web addresses.

## Version 42 published (8 December, 03:15)
Suite clean (v42.log): 25 chosen lessons right and wrong (128 wrong answers), every sixth lesson 113/113, axe 0, monkey x3, t_v42 47/0, layout 779/779/774 clean, all checks 0 failures.
Release copy in /home/claude/rel42. Next: V43 = stages and real cards for later levels (ext-zzyours2.js) + AI from scratch Level 2 (ext-ai2.js), being prepared in /home/claude/app43.

## Version 43 published (8 December, about 04:05)
What went in: AI from scratch Level 2 (ext-ai2.js: units a5 to a8, 12 lessons, 72 steps, 26 tasks: a network with layers, training a small network,
longer context, attention in miniature); a project stage for every unit of every course and a "Try it for real" card for every unit from Level 2 up
(ext-zzyours2.js: 148 stages and 92 cards added); course-files.js, the one list of lesson files, which the build and every helper script now ask.
Checked: check-py.py ai 0 failures; cases-ai2.json 66 other answers and wrong answers, all as expected; the 12 lessons walked right and wrong.
Suite clean (v43.log): 29 chosen lessons right and wrong (143 wrong answers), every sixth lesson 115/115, axe 0, monkey x3, layout 777/777/779.
Found on the way: the engine's random numbers differ from ordinary Python's, so a seed that trains in one can fail in the other (the card in a6l2
uses seeds 1 and 2, which were chosen by running them in the engine).
Release copy in /home/claude/rel43. Next: V44 = AI Level 3, AI diagrams, the tidy-up, prepared in /home/claude/app44.

## Version 44 published (8 December, 07:10)
What went in: AI from scratch Level 3 (ext-ai3.js and ext-ai3b.js: units a9 to a12, 12 lessons: a tokeniser that learns its own merges,
positions and the context window, causal attention, residual connections and counting parameters, a tiny transformer that predicts the next token,
perplexity, held-out data and smoothing, evals, top-k and top-p, the context budget, and a build that picks notes for a prompt); stages and real
cards for the AI units; 14 AI diagrams (figs.js, pinned in ext-zzfigs.js, which now walks COURSES); twelve early fix tasks in Python and JavaScript
that passed when the answer was typed out now need a real fix (cases-fixes.json); check-all.js (the shape of every step); check-py.py also tries
"keep the starter's functions and print the goal"; e2e_sets.py everycp (every unit checkpoint and level test of a course).
Tidy-up: README.md (the map of the folder); course-files.js and its load() for every helper script; src/app parts renamed 23-yours, 24-blink,
25-start; t_v40.py and t_v42.py renamed t_yours.py and t_hello.py; one-off patch scripts moved to archive/; old backups, logs and screenshots removed.
Suite clean (v44.log): 44 chosen lessons right and wrong (247 wrong answers), every sixth lesson 117/117, axe 0, monkey x3, layout 777/775/777,
all checks 0 failures. Every checkpoint and level test of all 15 courses taken through the interface (everycp.log): all pass.
Release copy in /home/claude/rel44. /home/claude/app45 is a clean working copy for the next version (builds to /home/claude/out45).

## Version 45 published (8 December, 07:50)
What went in: 19 diagrams (React 3, Next.js 4, Cloudflare 4, Linux 4, Ethical hacking 4; figs.js, pinned in ext-zzfigs.js); a Now for real
lesson for AI from scratch (a4lr, in ext-rbridge.js, sharing the Python install step with u4lr). check-py.py now accepts a lesson that ends on a
tick list. Dropped: reshaping code to 46 characters, because the editor already wraps long lines with a marker and a phone fits about 36.
Suite clean (v45.log): 31 chosen lessons right and wrong (167 wrong answers), every sixth lesson 117/117, axe 0, layout clean, all checks 0 failures.
The user chose: TypeScript, Lua and Ruby next (Rust can't run in the app), then a Level 4 for the 11 three-level courses.
He also asked for a back button in lessons and help for terminal tasks that never fills in the commands (in /home/claude/app46, for V46).

## Version 46 published (8 December, about 12:55)
What went in: a back button in lessons (look again at the cards already seen in this lesson, from the top bar) and help for terminal tasks
(each command's manual entry, and a "Show me the commands" panel that can't be copied: pasting is switched off for those tasks, so the
learner types every command); the TypeScript engine (the real compiler, version 6.0.3, checks the types; ts-blank-space removes them and the
JavaScript runs; engines/ has the standard types and the type stripper; the compiler itself comes from a CDN in the artifact and is in vendor/ in
the installable version) and TypeScript Level 1 (course-ts.js, 13 lessons) with Blink lines, a project, and a Now for real lesson (ts4lr).
Suite clean (v46.log): 28 chosen lessons right and wrong (131 wrong answers), every sixth lesson 119/119, axe 0, layout 823/832/825,
t_help 22/22, check-py ts 0 failures, all checks 0 failures. Release copy in /home/claude/rel46.
Next: V47 = TypeScript Levels 2 and 3 (ext-ts.js, ext-ts3.js), 5 TypeScript diagrams and more error tips, prepared in /home/claude/app46.
Lua (Fengari, bundled in engines/fengari.min.js) is under way in /home/claude/app48.

## Version 47 published (8 December, afternoon)
What went in: TypeScript Levels 2 and 3 (ext-ts.js: units ts5 to ts8, missing values, tuples and records, tagged unions with never, generics;
ext-ts3.js: units ts9 to ts12, classes, keyof and utility types, unknown and type guards, promises and satisfies), with builds of a scoreboard,
an order's journey, a stack, a bank account, settings with defaults, reading saved data and a to-do list; stages and real cards for ts5 to ts12;
5 TypeScript diagrams (ts-erase, ts-narrow, ts-tagged, ts-generic, ts-guard) and 2 shared ones placed; friendlier messages for readonly,
private, unknown, implements, uninitialised fields, missing properties, keys typed as string, a missed case at a never check, and a missing await.
Checked: check-py ts 0 failures; cases-ts.json 52 and cases-ts3.json 59 other answers, all as expected; every TypeScript checkpoint.
Suite clean (v47.log): 30 chosen lessons right and wrong (152 wrong answers), every sixth lesson 123/123, axe 0, layout 832/816/826.
Release copy in /home/claude/rel47.
Ruby: Opal (the only Ruby written in JavaScript) gets 7 / 2 = 3.5 and prints 1.0 as 1, so it's ruled out. Real Ruby needs WebAssembly,
which the hosted page blocks. mruby matches Ruby 3.4 closely (checked against CRuby here), but building it without Emscripten hits
setjmp/longjmp. Asked the user to choose: Ruby in the installable app only, keep trying mruby, or drop Ruby for now.
Next: V48 = Lua Levels 1 to 3 (course-lua.js, ext-lua.js, ext-lua3.js) and the Lua engine, prepared in /home/claude/app48.

## Version 48 published (8 December, evening)
What went in: the Lua course, Levels 1 to 3 (course-lua.js, ext-lua.js, ext-lua3.js: units lu1 to lu12), run by Fengari 0.1.5 (Lua 5.3)
bundled into engines/fengari.min.js; live io.read through a coroutine, a step-through from line hooks, a time limit from the count hook;
friendlier Lua errors; "Now for real: Lua" (lu4lr); a game of your own for Lua; stages and real cards for lu5 to lu12; diagrams lua-list and
lua-scope with shared placements. Ruby was dropped at the user's request ("lets just do code we can actually do stuff with").
Checked: check-py lua 0 failures; cases-lua, cases-lua2 and cases-lua3 (134 other answers) all as expected; every Lua checkpoint.
Suite clean (v48.log): 40 chosen lessons right and wrong (196 wrong answers), every sixth lesson 129/129, axe 0, layout 874/882/881.
Release copy in /home/claude/rel48.
Next: V49 = Level 4 for TypeScript, Lua and AI from scratch, ready in /home/claude/app49. React Level 4 under way in /home/claude/app50
(built on app49, with a small engine change: caught errors go to the preview's console).

## Version 49 published (8 December, evening)
What went in: Level 4 for TypeScript (ext-ts4.js, ts13 to ts16: types that compute, data that stays put, errors you can trust, code fit for
a library; builds of a typed reducer, a form checker and a typed event emitter), Lua (ext-lua4.js, lu13 to lu16: text in depth, algorithms
with a BFS maze, tables that guard themselves, game machinery; builds of a template filler, a maze, a strict record and a tiny engine) and
AI from scratch (ext-ai4.js, a13 to a16: training that works, inside a modern block, from predicting to helping, using models safely; builds
of a race of trainers, positions by waves, a tiny reward model and a careful agent). Stages and real cards for all twelve units; diagrams
ts-mapped, lua-bfs, ai-heads and ai-agent; more TypeScript error tips; jsFmt prints Map and Set by name; ``double backticks`` in prose.
Checked: check-py ts, lua and ai 0 failures; cases-ts4 40, cases-lua4 35, cases-ai4 34, all as expected.
Suite clean (v49.log): 40 chosen lessons right and wrong (184 wrong answers), every sixth lesson 135/135, axe 0, layout 877/873/883.
Release copy in /home/claude/rel49.

## Version 50 published (8 December, night)
What went in: React Level 4 (ext-react4.js, units r13 to r16): fast enough (memo and useCallback, useDeferredValue and useTransition;
build: a quick product finder), when things go wrong (error boundaries, lazy and Suspense; build: a dashboard that keeps going), state
over time (stale closures and updaters, undo and redo; build: a pixel painter), and data from outside (pages of results, a store with
useSyncExternalStore; build: a feed with a memory). Engine: an error a boundary caught goes to the preview's console instead of the
browser's; RX carries React's own names, so `import React, { … }` works; tips for the new hook names. Diagrams react-memo,
react-boundary and react-history; stages and real cards for r13 to r16; rxcases-react4.json (56 cases) and rxcases in the suite.
Suite (v50.log): 19 chosen lessons right and wrong (108 wrong answers); every sixth lesson 136 of 137 (one timing failure while other
tests were running alongside; a re-walk on its own went 137 of 137); axe 0, layout 885/877/877, all checkers and cases clean.
The suite now keeps the walks' FAIL lines in its log. Release copy in /home/claude/rel50.
Next: V51 = Next.js and Cloudflare Level 4, ready in /home/claude/app52 (app51 had Next.js alone).

## Version 51 published (8 December, late)
What went in: Next.js Level 4 (ext-next4.js, n13 to n16: streaming with Suspense and no waterfalls; two languages, with a proxy that
reads a cookie and then Accept-Language; long lists with pages, search and sort in the address; ready to ship, with route groups and
after(); builds of a dashboard that streams, a café in two languages, a seed catalogue and a tea shop) and Cloudflare Level 4
(ext-cf4.js, c13 to c16: Durable Objects with storage, SQL and alarms; queues with retries and a dead letter queue; a whole site from
static assets with the Worker in front; builds of a poll, a booking desk, an order pipeline and a site with an API). Engines: React's
cache and use on the server, Stream for Suspense, request headers, after(); Durable Objects (storage, kv, sql.exec, alarms,
blockConcurrencyWhile), queues and static assets in the practice Cloudflare. Diagrams next-stream, next-waterfall, next-groups,
cf-do and cf-queue; stages and real cards; rxcases-next4.json (33) and cfcases-cf4.json (29), with cfcases.js in the suite.
Python fix, found by this suite: Skulpt pauses a long run every 100 ms so the page can repaint, and the pause lost the value a function
had just given back. Loops inside functions then stopped early, so a correct answer could be marked wrong on a slow phone (the strict
page's walk caught a15l3 giving [3.62, …] for [3.96, …]). 02-python.js now carries that value through the pause (pyPauses). Every Python
and AI example and model answer (562) now gives the same output with no pauses and with a pause at every step; before, 22 differed.
Suite (v51.log, then v51b.log for the Python re-run): 32 chosen lessons right and wrong (165 wrong answers), every sixth lesson
141/141, axe 0, layout 880/885/876, all checkers and cases clean; after the fix, the strict page's sample 16/16 and 12 Python and AI
lessons right and wrong.

## Version 52 published (8 December, late)
What went in: SQL Server Level 4 (ext-tsql4.js, units t13 to t16): tables that react (AFTER INSERT triggers and the inserted table,
SET NOCOUNT ON, the one-row-in-variables mistake, AFTER UPDATE and AFTER DELETE with deleted, triggers that refuse a change with THROW;
build: a price history), talking JSON (FOR JSON PATH with dotted aliases, ROOT, WITHOUT_ARRAY_WRAPPER and INCLUDE_NULL_VALUES;
JSON_VALUE, JSON_QUERY, ISJSON and OPENJSON with WITH and paths; build: orders that arrive as JSON), functions of your own (scalar
functions and why they need dbo., inline table-valued functions and why they can't hold an ORDER BY; build: a sale price kit) and
dynamic SQL done safely (EXEC (@sql), SQL injection shown and explained, sp_executesql with parameters, an apostrophe in a title,
QUOTENAME and allowed lists for names, ASC and DESC; build: a search procedure with optional filters).
Engine (09-sql-server.js): AFTER triggers (INSERT, UPDATE, DELETE, with inserted and deleted, once per statement, undone as a whole
when one throws), FOR JSON PATH and AUTO, OPENJSON, the JSON functions, scalar and inline table-valued functions, EXEC (@sql),
sp_executesql, QUOTENAME and ERROR_NUMBER. New rules, as SQL Server has them: a function of your own needs dbo. when it's called;
an inline function can't hold an ORDER BY without TOP; CREATE TRIGGER and CREATE FUNCTION start their batch; lines after a
procedure's, trigger's or function's END with no GO between are refused with a message saying why. Column names with spaces
come out whole in "Invalid column name". A task can say `last: true`, so that only its final result is compared (builds whose
earlier stages still print).
Diagrams sql-trigger, sql-json and sql-inject; stages and real cards for t13 to t16; check-tsql.js covers Levels 3 and 4;
tsqlcases.js and tsqlcases-tsql4.json (73 cases) run in the suite.
Suite (v52.log): 16 chosen lessons right and wrong (87 wrong answers), every sixth lesson 143/143, the strict pages' samples 19/19 and
17/17, axe 0, layout 884/881/878, all checkers and cases clean (tsqlcases 73). Release copy in /home/claude/rel52.
Next: V53 = Linux Level 4, ready in /home/claude/app54 (built on V52).

## Version 53 published (8 December, late): Linux Level 4
What went in: Linux Level 4 (ext-linux4.js, units lx13 to lx16): patterns in text (grep -E with . [0-9] ^ $ + ? {n} and |, grep -o,
sed -E with groups and other dividers, sed -i.bak, ~ and !~ in awk; build: a report from a web log), lists and options (arrays, "${a[@]}",
${#a[@]}, +=, filled from a pattern or a command; getopts with OPTARG and shift $((OPTIND - 1)), a usage message; build: pack.sh, a
command with options and a dry run), scripts you can trust (mktemp, trap on EXIT and ERR, the error stream and >&2, exit codes, || { …; exit; };
build: a report written aside and moved into place, so it can't half-finish) and looking after a machine (df -h, du -sh | sort -h,
find -size, systemctl --failed, journalctl -u; build: a health check with an exit code, run hourly by cron).
Practice machine (src/sim-sh): arrays (name=(…), +=, name[i]=, ${a[i]}, ${a[@]}, ${#a[@]}, ${!a[@]}, ${a[@]:from:n}, unset a[i]; arrays
stay in their script), getopts (grouped flags, values joined on or apart, --, silent mode), trap EXIT/ERR (and - and -p), mktemp (names
are worked out from a counter, so runs are repeatable), >&2 and 1>&2, a script's errors kept apart when its output or its errors are
sent somewhere (so ./s.sh 2>/dev/null and ./s.sh > f behave as in bash), $( ) as a shell of its own (an exit or set -e inside it no
longer ends the script; x=$(cmd) takes cmd's exit code, so set -e stops there as bash does), escaped dividers in sed's s command,
grep -h, sort -h, df for one disk, sizes written as GNU tools write them (902M, 3.7G), systemctl --failed and failed services in
status, sim disk N and sim failed NAME [HH:MM:SS], OPTIND starting at 1. Manual entries for sed, awk, du, getopts, trap and mktemp.
Diagrams sh-regex and sh-streams; stages and real cards for lx13 to lx16; t_sh4.js (63 tests); shcases.js and shcases-linux4.json
(70 cases) in the suite.
Suite (v53.log): 23 chosen lessons right and wrong (132 wrong answers), every sixth lesson 145/145, the strict pages' samples 19/19 and
17/17, axe 0, layout 882/877/882, all checkers and cases clean (shcases 70, t_sh4 63). Release copy in /home/claude/rel53.
Next: V54 = Git & GitHub Level 4 and fairer choice questions, ready in /home/claude/app55 (built on V53).

## Version 54 published (8 December, late): Git & GitHub Level 4, fairer choice questions
What went in: Git & GitHub Level 4 (ext-git4.js, units g13 to g16): making Git yours (git config, global and per repository, your
name on commits, aliases; log --format with %h %H %s %an %ae %d, --author, shortlog; build: a repository set up properly), releases
(semantic versioning, annotated tags with -a and -m, git show on a tag, ranges such as v1.0..main, git describe, release notes from the
log; build: a fix for an old release, on a release branch with a new tag and cherry-picked into main), keeping secrets out (.gitignore
and an example settings file, git grep and log -S to find a secret, taking it out of an unpushed commit, and why a pushed key must be
replaced rather than hidden; build: a clean push) and checks on GitHub (a workflow in .github/workflows, on: push, jobs, runs-on,
actions/checkout, run steps; gh run list, gh run view and --log-failed; build: a guard for the project, one check, then two, then the
project's own test).
Practice Git (src/core/07-git.js): settings (global and per repository, user.name and user.email, aliases expanded as Git does),
authors kept on each commit, log --format/--pretty=format, --author, shortlog, describe, grep, annotated tags (and their messages on
GitHub), heredocs in cat > file << EOF, redirects for git and gh, and GitHub Actions in miniature: a small YAML reader, and a workflow
that runs on push, each step in the practice Linux machine with bash -e, its log kept for gh run view.
Every choice question in every course (1,250) now passes a balance check: the right answer was much the longest in 185 of them,
which made guessing too easy. Wrong answers were lengthened (or right ones trimmed) without changing what's right. check-choice.js runs
in the suite, so new questions can't slip back.
Diagrams git-semver and git-actions; stages and real cards for g13 to g16; t_git4.js (31 tests); gitcases.js and gitcases-git4.json
(56 cases) in the suite.
Suite (v54.log): 26 chosen lessons right and wrong (146 wrong answers), every sixth lesson 147/147, the strict pages' samples 19/19 and
17/17, axe 0, layout 887/874/878, all checkers and cases clean (gitcases 56, t_git4 31, check-choice 1,250). Release copy in /home/claude/rel54.
Next: V55 = Excel Level 4, ready in /home/claude/app56 (built on V54); V56 = Networking Level 4, ready in /home/claude/app57.

## Version 55 published (8 December, late): Excel Level 4
What went in: Excel Level 4 (ext-excel4.js, units x13 to x16): cleaning up data (TRIM, PROPER, UPPER, CLEAN and LEN; patterns with
REGEXTEST, REGEXEXTRACT and REGEXREPLACE; build: a clean contact list, with names tidied, phone numbers cut to their digits, and repeats
flagged with COUNTIF(B$2:B2, B2)), functions of your own (LAMBDA called at once and named in Name Manager, MAP, BYROW, SCAN and REDUCE;
build: mileage pay, with a named rule tried on hand-worked tests, MAP over every trip, and SCAN over C2#), summaries by formula (GROUPBY
with its function, totals, sort and filter parts, PERCENTOF, PIVOTBY, and when a PivotTable is still the better tool; build: a weekly
report, ending in a headline built from E2#) and sheets that check themselves (totals that must agree, ABS with a tolerance, COUNTA less
COUNT, data validation and conditional formatting rules tried beside the data; build: an expense claim that flags its own lines, pays
only what passes, and gives one verdict). Availability is stated where it matters: LAMBDA in Excel 2024 and Microsoft 365; GROUPBY,
PIVOTBY and the REGEX functions in Microsoft 365 and Excel for the web.
Practice sheet (06-excel.js): function values (LAMBDA, a LAMBDA called straight after with (…), one named with LET and called as f(x),
one named in the Name Manager, and a built-in function passed by its name alone; a function left on its own in a cell shows #CALC!;
parameters that look like cells are refused; r and c are allowed, as in Microsoft's own examples; a LAMBDA that calls itself for ever
stops with #NUM!), MAP, BYROW, BYCOL, REDUCE, SCAN, MAKEARRAY, GROUPBY and PIVOTBY (one column of groups each way; headings found by
themselves or said with 3; totals, sort and filter parts; PERCENTOF as the function), PERCENTOF, REGEXTEST, REGEXEXTRACT (modes 0, 1
and 2), REGEXREPLACE (every match or one, $1 groups, case), CLEAN, and SUBSTITUTE's fourth part (and an empty old text now leaves the
text alone, as in Excel). A task with asName is answered with a LAMBDA, which the sheet keeps under that name and its cells use; the
formula bar then reads "Name Manager: NAME". The dollar-sign hint now also knows answers that pin only a column or a row, such as $D2.
Diagrams xl-lambda and xl-groupby; stages and real cards for x13 to x16; check-xl.js covers Levels 3 and 4 (PIVOTBY's blank top-left
cell allowed); t_xl4.js (71 tests); xlcases.js and xlcases-excel4.json (134 cases) in the suite.
Suite (v55.log): 18 chosen lessons right and wrong (107 wrong answers), every sixth lesson 149/149, the strict pages' samples 19/19 and
17/17, axe 0, layout 882/884/872, all checkers and cases clean (xlcases 134, t_xl4 71, check-choice 1,261). Release copy in /home/claude/rel55.
Next: V56 = Networking Level 4, ready in /home/claude/app57; V57 = Ethical hacking Level 4 in /home/claude/app58; V58 = PC hardware
Level 4 in /home/claude/app59 (each built on the one before).

## Version 56 published (8 December, night): Networking Level 4
What went in: Networking Level 4 (ext-net4.js, units nw13 to nw16): talking to web APIs (status codes, a token in a header read from a
file, POST with a JSON body, DELETE; jq for paths, [], select, -r and "\(…)"; build: an API check that tests the status code first and
then lists what's out of stock), SSH done properly (~/.ssh/config and why ssh refuses a config others can write to; ssh -f -N -L
tunnels to a page that only listens on the far machine's localhost; sshd_config with PasswordAuthentication and PermitRootLogin,
sshd -t before systemctl reload ssh; build: the NAS, safely), a VPN of your own (WireGuard keys, wg0.conf readable by root only,
wg-quick, wg show, the phone's half of the config and what AllowedIPs sends home, ufw allow 51820/udp; build: a way home, ending with
a handshake) and your own domain (TTLs, asking the domain's own name server with @, SPF and DMARC, curl --resolve to test a new server
before the switch, the four steps of a move; build: moving the shop).
Practice machine (src/sim-sh, new part 11b-commands-net4.js): a JSON API at api.shop.example (status, products, orders with a bearer
token, POST with stock checks, DELETE, a report limited to once a minute with 429 and retry-after, 405 and 415 where they belong);
curl's -X, -H (more than once), -d (and -d @file), --json, -i, -f (exit 22), --resolve, --output and --write-out with values, and a
request shown with -v; jq 1.7.1 as an optional package (paths, negative indexes, [], |, ",", //, and/or, comparisons and sums, select,
map, length, keys, add, sort, sort_by, unique, has, join, test, tostring, tonumber, @csv, @tsv, objects, "\(…)", -r, -c, -e, -n, and
jq's own error messages); ~/.ssh/config (Host, HostName, User, IdentityFile, LocalForward, and the bad-permissions refusal); ssh -f -N
-L tunnels, listed by ss and ended with kill or pkill -f (pkill -f now matches the whole command line); /etc/ssh/sshd_config, sshd -t
and -T, and reloads that refuse broken settings, with the judge noticing settings changed and not reloaded; wireguard-tools as an
optional package (wg genkey, pubkey, show, show wg0 public-key and listen-port; wg-quick up and down, with the world-accessible warning
and wg-quick's parsing errors), keys worked out rather than random, and a phone that connects only when both keys, the port, its
allowed address and the firewall are right; ufw rules for one protocol (51820/udp); dig with TTLs, flags, +noall +answer, @ a name
server by name, REFUSED for names it doesn't serve, and no A record where there's none; new places on the practice network (the API,
the shop's new server, its DNS host, _dmarc), the NAS admin page on its own localhost, and https://www.shop.example on the shop's
certificate. Scenes: sim phone, stock, price, order, api, ttl, move, expire, txt and server. Manual entries for jq, wg, wg-quick and
sshd, and fuller ones for curl, dig, ssh and ufw.
Diagrams net-tunnel and net-wg; stages and real cards for nw13 to nw16; t_net4.js (115 tests); shcases-net4.json (85 cases).
Also: two older lessons (nw6l2 and nw9l3) named a TTL of 300, and the resolver's copy now counts down to 186; their wording now matches.
Suite (v56.log): 20 chosen lessons right and wrong (106 wrong answers), every sixth lesson 151/151, the strict pages' samples 20/20 and
18/18, axe 0, layout 876/882/880, all checkers and cases clean (shcases-net4 85, t_net4 115). Release copy in /home/claude/rel56.
A screen-by-screen comparison of every older terminal lesson against the version before (check-new --show) is now done before each
terminal release; it found the TTL wording, and in app58 an nginx start that failed where no settings files exist (fixed).

## Version 57 published (8 December, night): Ethical hacking Level 4
What went in: Ethical hacking Level 4 (ext-sec4.js, units sc13 to sc16), defensive throughout: every task spots, checks or fixes something
on a machine that's yours. Headers that protect a site (what Strict-Transport-Security, Content-Security-Policy, nosniff, X-Frame-Options,
Referrer-Policy and the Secure, HttpOnly and SameSite cookie flags each guard against; counting them with grep -ciE; add_header with always,
nginx -t, systemctl reload nginx, server_tokens off; build: headers.sh, a list of sites, then your own nginx, where HSTS means nothing over
plain HTTP), what an intruder leaves behind (last, root's crontab, new units in /etc/systemd/system, authorized_keys, a second user ID 0,
set-user-ID files with find -perm -4000; evidence first with hashes, then systemctl disable --now, sed '/…/d', userdel -f (it has to be -f:
a user-ID-0 account shares root's processes, and -r would take /root); build: evidence, removal, and check.sh printing FOUND lines or clean),
checking what you download (why a checksum list on the same mirror isn't enough; gpg --import, --verify, Good and BAD, && before sha256sum -c;
fingerprints, the "not certified" warning, and a lookalike key; build: verify.sh, key then signature then file, each stopping with exit 1)
and reporting a weakness (security.txt with Contact, Expires and Policy, one expired and one missing; stop and report, not test further,
with the Computer Misuse Act named; a report in What, Where, Impact and Fix; apt install --only-upgrade for one advisory; a security.txt
of your own served by nginx; before and after; build: a finding, fixed). Two diagrams: sec-persist (sc14l1) and sec-chain (sc15l3).
Project stages and real cards for sc13 to sc16.
Practice machine (src/sim-sh, new part 11c-commands-sec4.js): last (with -n and a user) and who from a login list, and sim login to add
one; nginx installed by apt with /etc/nginx/sites-available/default and /var/www/html, nginx -t and -T with nginx's own errors (a missing
semicolon, an unknown directive), add_header (always), server_tokens, files served from its root with nginx's own 404 page, header names
with capitals over HTTP/1.1, reloads and restarts that refuse broken settings, and the judge noticing settings changed and not reloaded;
gpg with --import (and "not changed" the second time), --list-keys, --fingerprint, --verify (Good, BAD with exit 1, no public key),
--delete-keys, armoured keys and signatures, and its progress messages on stderr counted as information, not as an error (new res.info);
sim release with genuine, tampered, swapped and fakekey; protective headers, cookies, security.txt files and a download page on the
practice sites; set-user-ID, set-group-ID and sticky bits in ls -l and chmod (s, S, t, T, 4755, u+s); sudo, passwd and su as 4755.
Smaller tools it needed: sed's a and i commands and \n, \t in replacements; awk's next; grep -e more than once; find -perm -u=s and
/u=s; cp -p and -a keep times; sha256sum -c --quiet and --status; apt install of a package with a waiting update installs just that
update; apt install --only-upgrade; crontab -u; userdel -f, --force and --remove, and refusing a user-ID-0 account without -f;
systemctl is-active saying inactive for a unit that has gone. The judge now records gpg's keyring and /usr/local (still not the rest
of /usr), and says which updates are still waiting or were installed when they shouldn't have been.
Checks: t_sec4.js (61 tests, in suite.sh), shcases-sec4.json (121 right and wrong answers, all as expected); t_sh, t_sh2, t_sh3, t_sh4,
t_net4, shcases-linux4 and shcases-net4 still pass; check-new, check-all, check-spell (nginx's 404 page allowed) and check-choice clean.
Walked: all 12 new lessons right and wrong (57 wrong answers), console clean.
Also: systemctl start, restart and reload only check nginx's settings once it has some (lx7l2's nginx has none, and was failing to
start); /tmp now shows its sticky bit (drwxrwxrwt); the HTTPS practice sites send their protective headers in older lessons too.
Suite (v57.log): 28 chosen lessons right and wrong (156 wrong answers, including older ones that use nginx, apt, userdel, sed d,
sha256sum -c, find -perm and is-active), every sixth lesson 153/153, the strict pages' samples 20/20 and 18/18, axe 0, layout
880/884/879, all checkers and cases clean (shcases-sec4 121, t_sec4 61). Release copy in /home/claude/rel57.

## Version 58 published (8 December, night): PC hardware Level 4
What went in: PC hardware Level 4 (ext-pc4.js, units pc13 to pc16). Firmware settings (UEFI, EXPO and XMP and why memory runs at 4800
until its profile is on, memory training and Clear CMOS; the TPM 2.0, Secure Boot and what Windows 11 asks for; SVM and VT-x for virtual
machines, WSL 2 and Docker; build: first start, with a CPU newer than the board's firmware, its settings, then a quiet desk), power
(kilowatt-hours and a year of idle at around 30p a kWh, where idle watts go; a UPS sized by watts not VA, shutting down by USB, runtime
against load; build: a server that stays up, with a mirror, a UPS and a virtual machine), a PC for AI at home (graphics memory first, 4-bit
quantising at about half a GB per billion parameters, 8B to 70B, spilling into system memory; a 24 GB card and the 12V-2x6 plug of ATX
3.1; build: an AI box that starts small, grows, and is quietened) and planning for someone else (deleting isn't erasing, secure erase for
SSDs, encryption and Reset this PC, the order for passing a PC on; turning wishes into numbers; build: a home lab using every unit).
Two diagrams: pc-ups (pc14l2) and pc-vram (pc15l1). Project stages and real cards for pc13 to pc16. A fourth Playground example for
PC hardware, with firmware settings.
Parts checker (sim-pc.js): firmware settings written like parts (expo, xmp, docp; tpm, ftpm, ptt; secureboot or "secure boot";
virtualisation, svm, vt-x; firmware: updated), on or off, shown in a Firmware settings section only when a list has one, so older lists
read as before; memory speeds (DDR4 2133 or 3200, DDR5 4800 or 6000) named EXPO on AM5 and XMP elsewhere; Windows 11 ready, installs
without Secure Boot, or won't install without the TPM; a 16-core AM5 CPU that won't start until the firmware is updated; a UPS slot
(600, 1000 and 1500 VA) checked against the draw flat out; each card's graphics memory in its name, and a 24 GB card for AI work; a 96 GB
kit; rules vram, ups, expo, win11 and vm. The editor colours the new setting words.
Checks: t_pc4.js (33 tests) and pccases-pc4.json (103 right and wrong lists, all as expected), both now in suite.sh; check-new,
check-all, check-spell and check-choice clean. Walked: all 12 new lessons right and wrong (59 wrong answers), console clean.
Suite (v58.log): 18 chosen lessons right and wrong (96 wrong answers), every sixth lesson 155/155, the strict pages' samples 20/20 and
18/18, axe 0, layout 879/882/884, all checkers and cases clean (pccases 103, t_pc4 33). Release copy in /home/claude/rel58.
That completes Level 4 in every course.

## After Version 58: a Git repository with GitHub Pages
make-repo.sh writes loop-repo.zip: this folder with vendor/ and icons/ (which save.sh leaves out), .gitignore, and
.github/workflows/pages.yml, which builds on GitHub with LOOP_OUT=dist and publishes dist/loop-app to GitHub Pages on every push to main
(checkout v6, configure-pages v5, upload-pages-artifact v4, deploy-pages v4). NOTES.md in the repository has names and private links
taken out. build.js now falls back to dist/ when /mnt/user-data/outputs isn't there, and makes its output folder. The manifest now
says seventeen courses. Checked: a fresh copy of the repository builds an installable folder identical to the tested one, and served
from a sub-folder (as Pages does) it registers its worker, installs, and opens offline. Send loop-repo.zip with each release from now on.

## After Version 58: Routers and switches, Level 1 (8 December 2026, live since Version 59)
A new course, id rs, lang rs, in the Hardware group beside PC hardware: setting up routers and switches at a Cisco-style command line.
Its topics follow the start of Cisco's CCNA exam topics (v2.0 replaces v1.1 on 3 February 2027); the course says it isn't connected to Cisco.
What went in: course-rs.js (units rs1 to rs4, 13 lessons): the command line (user and privileged mode, ?, configuration mode, hostname,
the wrong mode and Translating "...", short forms and Ambiguous command, running and startup configurations, saving, reload with and
without a save, the set-up dialogue); interfaces and addresses (show ip interface brief and its columns, show interfaces, ip address
and masks, no shutdown and its log lines, description, Bad mask and overlaps, ping with .!!!! and why, show arp, show ip route C and L;
build: a router for two rooms); switches and VLANs (the MAC address table, interface vlan 1 and ip default-gateway, no address on a
port, VLANs, names, access ports, interface range, a VLAN made for you, PCs in different VLANs that can't reach each other; build:
staff and guests); locking the door (enable secret, the console password and login, service password-encryption and why type 7 is
weak, banner motd, SSH: domain, keys, version 2, username, login local, transport input ssh; build: a new switch, set up properly).
ext-qopen.js: rs4lp, Project: a small office (open, six checks by probe). ext-rbridge.js: rs4lr, Now for real: Packet Tracer
(free through Cisco Networking Academy's getting-started course, checked 8 December), then a second-hand switch with a console cable.
Engine: sim-rs.js (LOOP_RS, loaded in the page after sim-pc.js). A practice office (R1; switches S1 and S2; PC1 to PC5), modes and
their prompts, short forms with the real keyword lists (so co is ambiguous and sh is show), ?, do, | include / exclude / begin / section,
commands that fall through from a sub-mode to global configuration, the real messages and log lines, running-config as IOS writes it,
startup-config, reload with its questions, the console log-in, enable secret, type 7 (the real scheme), SSH keys and version 2, VLANs
kept apart from the running configuration (as in vlan.dat), the switch's two groups of vty lines, and pings that travel through cables,
switch ports and VLANs to a router and back, losing the first packet to ARP. PCs have a C:\> prompt with ping and ipconfig.
A step's setup: @on, @console, @mode, @saved, @ping, @unplug, then configuration lines. Judging compares where every device's settings
end up (and the saved ones), then show: true compares what was shown, and where: true the mode it ends in.
App: K.rs; isTerm includes rs; the Console label; the goal box (K.rs.goal); the help sheet (K.rs.help); ! as a comment at the start of
a line, with its own tokenizer; wide output keeps its columns and scrolls sideways; the Playground's start text, keys, words and ideas.
Diagrams rs-office and rs-vlan. Blink's lines. A running project, A router of your own. The manifest says eighteen courses.
check-choice.js now reads the app's own course list too (it missed courses never written as COURSE_X.units).
Checks: t_rs.js (88 tests) and check-rs.js (97 steps, 20 tasks, and 48 other answers in rscases.json), both in suite.sh; check-all,
check-spell, check-choice and check-blink clean. Walked: all 15 lessons right, and wrong (75 wrong answers), console clean.
Python's Playwright wasn't installed in this workspace: pip install playwright==1.63.0 (the version of Node's), and set
LOOP_URL=file:///home/user/Loop/test.html, as the tests default to the Claude project's folder.
Next: Level 2 (trunks and a router between VLANs, static routes, DHCP, ACLs).

## After Version 58: eleven more photographs (9 December 2026, live since Version 59)
The workspace could reach Wikimedia Commons on 9 December (a personal environment, "Loop", allows commons.wikimedia.org and
upload.wikimedia.org). Commons limits its API by address, and the workspace's address is shared, so the search used the ordinary
pages instead: Special:MediaSearch for candidates, each file's ?action=raw for its author and licence (CC0, public domain, CC BY and
CC BY-SA only; non-commercial, no-derivatives and anything up for deletion skipped), and 1280-pixel thumbnails to look at and crop.
Eleven were chosen by eye for showing the part clearly, and made by photos/make_commons.py: ph-socket (pc3l1#3), ph-dimm (pc3l1#5),
ph-boxcool (pc2l3#5), ph-gpu (pc2l1#3), ph-psu (pc2l2#1), ph-tray (pc3l2#6), ph-itx (pc9l3#1), ph-12v (pc15l2#1), ph-minipc (pc8l1#5),
ph-cmos (pc13l1#4) and ph-mesh (nw3l4#5). Credits now carry the author (`who`), shown under the photo ("Photo: name, Wikimedia
Commons, licence") and in the credits sheet, whose count is no longer fixed. Licences added: CC BY 4.0, CC BY-SA 3.0, CC BY 2.0.
docs/pictures-wanted.md says what is still wanted. Checked: check-all, check-spell, the ten lessons walked right, console clean.

## After Version 58: TypeScript Level 5 (9 December 2026, live since Version 59)
What went in: ext-ts5.js, units ts17 to ts20, Expert. Types that can’t be mixed up (brands with `number & { readonly brand }`, functions
that check before they brand, assertion functions with `asserts x is T`; build: money that adds up, in whole pence); types that go all
the way down (types that name themselves: folders, JSON; DeepReadonly and DeepPartial; build: a menu tree, printed and searched);
waiting, done properly (Promise.allSettled and PromiseSettledResult, Promise.race against a Promise<never> timer, a generic retry that
takes a function; build: a careful fetcher, against a server that is busy, slow or missing); code that lasts (a typed check() for
tests, @ts-expect-error type tests in a function that is never called, renaming by following the compiler, assertNever for a new case;
build: a validator whose checks give TypeScript its types, `Check<T>`, `object()`, and `Infer<C>`, as Zod does).
Stages and real cards for ts17 to ts20 in ext-zzyours2.js. cases-ts5.json (35 other answers).
Checks: check-py ts (61 lessons, 345 steps, 127 tasks, 0 failures), cases-ts5 all as expected, check-all, check-spell, check-choice.
Walked: the 12 lessons right and wrong (52 wrong answers), console clean.
Note: a task's must patterns run on the code with comments taken out, so a pattern can't look for // @ts-expect-error.

## After Version 58: Lua Level 5 (9 December 2026, live since Version 59)
What went in: ext-lua5.js, units lu17 to lu20, Expert. Data with a shape (sets as tables of trues, with keys sorted before printing because
pairs promises no order; a queue with first and last, so nothing shifts; a binary heap with children at i * 2 and i * 2 + 1, and a count
of its swaps; build: a waiting room, most urgent first and then in order of arrival, with before() deciding); iterators of your own
(closures that a for loop calls until nil, the stateless kind with a function, a value and a start, as ipairs does; map, filter and take
written by hand, lazy enough to take from an endless count; build: reading a log, with entries() over gmatch, only() and a count of each
level); doing less work (memoisation, shown by counting calls rather than timing them, a memoise() for any function and when it's unsafe,
table.concat against .. in a loop; build: a word counter with its top words and a report); code that lasts (assert, a runner that keeps
going with pcall, error tables with a code, error(msg, 2) to blame the caller, __tostring on an error, nil and a reason; build: a test
runner of your own, with eq() raising error(msg, 0), testing a real slug()).
Stages and real cards for lu17 to lu20 in ext-zzyours2.js. cases-lua5.json (39 other answers).
Checks: check-py lua (61 lessons, 345 steps, 131 tasks, 0 failures), cases-lua5 all as expected, check-all, check-spell, check-choice.
Walked: the 12 lessons right and wrong (50 wrong answers), console clean.
Note: Fengari's assert adds the line number to its message, as real Lua 5.3 does, so expected output avoids printing assert messages;
eq() uses error(msg, 0) to leave the line number out.

## After Version 58: AI from scratch Level 5 (9 December 2026, live since Version 59)
What went in: ext-ai5.js, units a17 to a20, Expert. Smaller models (8-bit storage by scale and rounding, 4 and 2 bits with the worst
error measured, pruning the smallest weights and how far is too far; build: a smaller classifier, counted right at 8, 4 and 2 bits and
after pruning, where dropping even -0.06 cost a borderline answer); teaching a small model (soft labels and what hard labels throw
away, temperature to soften a teacher, cross-entropy, the slope student minus teacher, a student stepped to match; build: soft labels
or hard, where the soft-label student ends 2.84 from the teacher against 4.79); faster answers (keys worked out again or kept, the
KV cache's memory, greedy against beam search, the best pair by trying everything; build: speculative decoding, a small model drafting
and the big one checking, the same sentence in 2 or 3 passes instead of 7); changing a model cheaply (low-rank updates as LoRA makes
them, counted and multiplied by hand, an adapter that starts at nought and trains while the weight stays frozen; build: a rank-1
adapter for a new job on a 2 by 2 model, with the old job still there without it). Plain Python, exact outputs, nothing random, no
line of code over 46 characters. Stages and real cards for a17 to a20 in ext-zzyours2.js. cases-ai5.json (39 other answers).
Checks: check-py ai (61 lessons, 355 steps, 116 tasks, 0 failures), cases-ai5 all as expected, check-all, check-spell, check-choice.
Walked: the 12 lessons right and wrong (51 wrong answers), console clean. Both levels were written by helpers in their own working
copies and brought in here; the 24 lessons were walked again together after the merge.

## After Version 58: PC hardware Level 5 (9 December 2026, live since Version 59)
What went in: ext-pc5.js, units pc17 to pc20, Expert: servers and a home lab. Pools of disks (RAID 0, 1, 5, 6 and 10 worked out: usable
space and how many disks may fail; desktop disks refused in a pool, NAS disks; mixed sizes counted as the smallest; long rebuilds and
why big disks go in RAID 6; build: a family NAS that grows from RAID 5 of three to RAID 6 of six, which needs the server board's SATA
ports, then a quieter cooler); backups that work (a plan written as copy: lines, 3-2-1, a mirror as one copy, old versions, a USB disk
kept offline against ransomware, a tried restore; build: an office's backups, then a day at most, then ransomware); a host for virtual
machines (guest: lines checked against threads, memory with about 4 GB for the host, and SSD space; ECC memory and a board that uses it;
build: a home lab host with four guests, a RAID 10 pool, ECC, remote management and a UPS); running a server properly (the BMC and
keeping it off the internet, a loud 2U rack case against the study, heat in a cupboard, a care plan, the order of a disk replacement;
build: an office server with a RAID 6 pool, ECC, remote management, two guests, a UPS and its backup plan).
Parts checker (sim-pc.js): raid:, guest:, copy: and restore: lines, each inert until a list has one; NAS disks, ECC kits, an AM5 server
board with ECC, 8 SATA ports and remote management, an eight-bay tower and a 2U rack case; rules pool, ecc, bmc, guests and plan.
Every older PC example, model answer and starter was run by the old and the new checker: identical, but for catalogues that gained the
new parts. Stages and real cards for pc17 to pc20 in ext-zzyours2.js. t_pc5.js (93 tests, in suite.sh), pccases-pc5.json (80).
Checks: check-all, check-spell, check-choice and check-new clean; t_pc4 and pccases-pc4 unchanged. Walked: the 12 lessons right and
wrong (58 wrong answers), and eight older PC lessons right, console clean.
Also: check-new.js asks every build stage for a first step of help; Routers and switches' nine build stages now have a nudge each.

## After Version 58: Excel Level 5 (9 December 2026, live since Version 59)
What went in: ext-excel5.js, units x17 to x20, Expert. Lists in any shape (VSTACK with one row of headings, CHOOSECOLS and CHOOSEROWS,
TOCOL with blanks left out, WRAPROWS with its gaps padded, TEXTSPLIT across and down; build: one list from two fairs, stacked, totalled
with GROUPBY from G2#, and badges from J2#); money over time in full (NPV with today's amount outside, IRR, IPMT and PPMT over A6#, what's
still owed with SCAN, NPER; build: a payment plan that ends at 0); models that answer questions (scenarios picked by name with XLOOKUP or
CHOOSECOLS and XMATCH, a model in one LET, a what-if grid from a column against a row, break-even with XLOOKUP(TRUE, …); Goal Seek, Data
Table and Scenario Manager in prose; build: the best price, from SEQUENCE's start and step, a LET over A9#, and XLOOKUP of the MAX);
checking someone else's workbook (Show Formulas, FORMULATEXT, ISFORMULA over a range counted with --, the Formula Auditing tools,
totals that stop short, a formula unlike its neighbours, IFERROR found with SEARCH, checks worked out again; build: an audit of a
commission sheet ending in a FILTER of the rows to send back). Versions are stated where they matter: the new array functions in Excel
2024 and Microsoft 365, spilling from Excel 2021, GROUPBY in Microsoft 365, ISFORMULA and FORMULATEXT from Excel 2013.
Practice sheet (06-excel.js): CHOOSEROWS, TOCOL, TOROW, WRAPROWS, WRAPCOLS, EXPAND (empty cells handed on show 0), NPV, IRR, IPMT,
PPMT, NPER, and PMT and FV paid at the start of each period; ISFORMULA and FORMULATEXT read what's typed in a cell or a range; a column
against a row in a sum gives every pair, and lists of different sizes pad with #N/A, as in Excel; a minus sign or % works on a whole
list; PMT, FV, PV, IPMT, PPMT and NPER work across a list; INDEX with a row or column of 0 hands back the whole column or row; FILTER keeps
columns when its tests run along a row; FIND and SEARCH hand on an error; a missed cell in feedback reads "nothing", not "undefined".
check-xl.js covers Levels 3 to 5; t_xl5.js (53 tests, in suite.sh); xlcases-excel5.json (116 cases).
Every older example, model answer, starter and case gave the same values with the old engine and the new one.
Checks: check-xl 0 failures (36 lessons), xlcases 134 and 116 as expected, check-all, check-spell, check-choice, check-new.
Walked: the 12 lessons right and wrong (71 wrong answers), and 34 older Excel lessons right, console clean.
Facts checked through search snippets only (Microsoft's support site was blocked from that workspace): that ISFORMULA takes a whole range
in Excel 2021 and Microsoft 365, and that Excel 2024 has all fourteen of the newer text and array functions.

## After Version 58: Cloudflare Level 5 (9 December 2026, live since Version 59)
What went in: ext-cf5.js, units c17 to c20, Expert. D1 at scale (EXPLAIN QUERY PLAN, SCAN against SEARCH USING INDEX, an index made in a
migration and one that lower(email) can't use, the leftmost-column rule; upserts with ON CONFLICT, excluded and RETURNING, a sale that
checks and changes in one statement; build: a scoreboard, with the best score kept by one upsert, every game in one batch whose count sees
the insert, and a top three that reads its index); caching at the edge (Workers Cache in front of the Worker, Cf-Cache-Status and Age, what
is bypassed, a basket leaked by a missing Cache-Control, stale-while-revalidate and how s-maxage switches it off, Cache-Tag with
ctx.cache.purge, the Cache API for one part of a personal answer, a body that can be read once; build: a quick price list, purged on
change, with a slow courier's answer kept in caches.default); real time (a WebSocket handshake and 101, WebSocketPair, acceptWebSocket,
the 426 check at the door, broadcasts with getWebSockets, hibernation after ten idle seconds, attachments, webSocketClose; build: a chat
room with its history in SQL and who comes and goes); in production (Wrangler environments and what isn't inherited, secrets per
environment, gradual deployments and rollback, Workers Logs with logged objects, Workers Issues, the Rate Limiting binding; build: ready
for launch, with a log object and a safe 500 for every request, a limit on orders, and two Cron Triggers told apart by controller.cron).
Facts checked against the source of Cloudflare's documentation (its GitHub repository; the documentation site was blocked from that
workspace) and workerd's error messages. Simplifications said in the lessons: D1's meta.rows_read isn't counted; the rate limiter
counts exactly, where the real one is approximate and per location; Workers Cache doesn't model Vary or its two tiers. Not confirmed:
that EXPLAIN QUERY PLAN runs through the Worker binding as well as through wrangler d1 execute.
Practice Workers runtime (src/core/08-cloudflare.js): Workers Cache (`cache: true`: MISS, HIT, EXPIRED, BYPASS, UPDATING, REVALIDATED,
Age, the bypass rules, default lifetimes by status, stale-while-revalidate, Cache-Tag removed, purge by tag, prefix or everything, and
invalidate with a conditional request); the Cache API (caches.default and caches.open, match, put and delete, workerd's errors);
WebSockets (request lines `open NAME /path`, `send NAME text`, `close NAME`; WebSocketPair, acceptWebSocket with tags, getWebSockets,
getTags, attachments, webSocketMessage and webSocketClose, accept() and listeners keeping an object awake, a server-side close, status 101);
the Rate Limiting binding (`limits: { NAME: { limit, period } }`); new Request(url, request) copies; `logs: true` compares the console.
cfOf in src/app/17-steps.js passes the new step fields. Every older Cloudflare example, model answer, starter, wrong answer and case gives
the same result with the old and new engine (431 compared). t_cf5.js (63 tests, in suite.sh) and cfcases-cf5.json (53).
Checks: check-cf --all 0 failures, cfcases-cf4 and cfcases-cf5 as expected, check-all, check-spell, check-choice, check-blink, check-new.
Walked: the 12 lessons right and wrong (71 wrong answers), every third Cloudflare lesson of Levels 1 to 4, and after the merge the 12 new
lessons again with lessons from Routers and switches and PC hardware that share the merged 17-steps.js, console clean.

## After Version 58: SQL Server Level 5 (9 December 2026, live since Version 59)
What went in: ext-tsql5.js, units t17 to t20, Expert. Transactions in depth (by default a failed statement leaves the transaction
going, shown not run, since the practice server stops at the first error; XACT_STATE() at 1 and at -1, SET XACT_ABORT ON, a doomed
transaction refusing COMMIT, the pattern with IF XACT_STATE() <> 0 ROLLBACK; nested BEGIN TRAN only counting, SAVE TRANSACTION and
ROLLBACK TRANSACTION to a savepoint, refused once doomed; READ COMMITTED blocking, NOLOCK's dirty reads and SNAPSHOT with
READ_COMMITTED_SNAPSHOT, on two cards shown, not run, as the practice server has one session; build: a basket that keeps what it can,
one savepoint a line), trees with recursive CTEs (an org chart with no word RECURSIVE, paths and REPLICATE, types that must match, the
100-level limit and OPTION (MAXRECURSION n), a loop in the data stopped by its ids or its level, GENERATE_SERIES from SQL Server 2022;
build: a bill of materials, quantities multiplied down and costs added up), windows further (the default RANGE frame against ROWS,
RANGE refusing a number, LAST_VALUE and UNBOUNDED FOLLOWING, LAG in DATEDIFF, LEAD with a default, gaps and islands, SUM(SUM()), the
WINDOW clause; build: a daily report ending in record days, with a frame that ends at 1 PRECEDING) and keeping history (system-versioned
temporal tables, WAITFOR DELAY, FOR SYSTEM_TIME AS OF, ALL and CONTAINED IN, a deleted row put back, versioning switched off to drop;
build: prices with a memory, a sale, and a report of every change made with LAG over FOR SYSTEM_TIME ALL, ending the course).
Engine (09-sql-server.js): XACT_ABORT, XACT_STATE() and doomed transactions (3930, 3931, 3998), named transactions and savepoints
(628, 6401), error 266, recursive CTEs with SQL Server's limit and rules (530, 310, 240, 246, 252, 253, 460 to 467, 8155), ORDER BY
refused in a CTE (1033), GENERATE_SERIES, REPLICATE, the RANGE rule (4194), temporal tables with FOR SYSTEM_TIME and their refusals
(13536, 13537, 13552, 13559 to 13561), and a practice clock for SYSUTCDATETIME() that WAITFOR DELAY moves on. Fixed: statements after
BEGIN TRAN, COMMIT or ROLLBACK with no semicolon were swallowed, and + inside CAST added text as numbers. 05-check.js hands the error
code to the T-SQL error helper. Every older SQL Server step and case shows exactly what it showed before.
Facts were checked by web search only (Microsoft Learn couldn't be fetched from that workspace): GENERATE_SERIES and the WINDOW clause
(SQL Server 2022), FOR SYSTEM_TIME leaving out versions that lasted no time, and the wording of errors 530, 240, 252, 3931 and 13537.
Other messages follow SQL Server's patterns from memory, and constraint messages are kept out of the new lessons' expected output.
Stages and real cards for t17 to t20 in ext-zzyours2.js. t_tsql5.js (84 tests, in suite.sh), tsqlcases-tsql5.json (60 other answers).
Checks: check-tsql --all 0 failures, tsqlcases-tsql4 73 and tsqlcases-tsql5 60 as expected, check-all, check-spell, check-choice,
check-new. Walked: the 12 lessons right and wrong (69 wrong answers), and 21 older ones right, console clean; after the merge, the 12
again with older SQL Server, Routers and switches, Cloudflare and Python lessons.

## After Version 58: Git & GitHub Level 5 (9 December 2026, live since Version 59)
What went in: ext-git5.js, units g17 to g20, Expert. Rewriting history precisely (rebase --onto for a branch started in the wrong
place and for dropping a commit, commit --fixup and rebase --autosquash, which works without -i from Git 2.44, and the to-do list of
an interactive rebase; build: a branch made ready for review, moved, mended and pushed with a lease); several things at once (switching
with work in progress, stashes with names, -u, show and stash@{n}, worktrees beside the project; build: an interruption, handled, with a
worktree for the urgent fix and a named stash while the branch catches up); how a team works (a protected main that turns pushes away,
gh pr create, view and merge, CODEOWNERS and the last match winning, merge, squash or rebase, Conventional Commits and a changelog from
log --grep; build: a change through the front door, squashed once the code owner approves); hooks and signed work (pre-commit and
commit-msg, chmod +x, --no-verify, sharing them with core.hooksPath, signing with an SSH key, commit.gpgsign, %G?, and what Verified
needs on GitHub; build: guard rails for a project).
Practice Git (src/core/07-git.js): rebase --onto and a branch to rebase, commit --fixup, --autosquash; switching carries uncommitted
changes and lists them as Git does, and refuses only for files it would overwrite; stash -m, -u, show, clear, stash@{n}, and
"Dropped refs/stash@{0} (id)" as Git prints it (the one change older lessons show); git worktree add, list, remove and prune,
cd ../name, "already used by worktree", + in git branch; git add with a folder; log --grep as a basic regular expression (-E, -F,
several patterns), %G? and --show-signature; hooks in .git/hooks or core.hooksPath, run on the practice Linux machine; chmod; an SSH key
in ~/.ssh, gpg.format, user.signingkey, commit.gpgsign and -S; on the pretend GitHub, !protect URL BRANCH [N] and !approves URL NAME,
GH006 for a push to a protected branch, and gh pr create, view and merge (--merge, --squash, --rebase, --delete-branch) with reviews
asked of the code owners. A task's verify lists situations tried on both answers, so hooks are judged by what they do.
Two departures from real output: a GPG failure leaves out GPG's own status lines, and GitHub's GH006 refusal uses its widely reported
wording (GitHub's documentation confirms its first line only; docs.github.com couldn't be reached from that workspace).
Stages and real cards for g17 to g20 in ext-zzyours2.js. t_git5.js (97 tests, in suite.sh); gitcases-git5.json (62 other answers).
Checks: check-git (48 lessons, 342 steps, 101 tasks, 0 failures), t_git, t_git4, t_git5, gitcases git4 and git5 all as expected,
check-all, check-spell, check-choice. Walked: the 12 lessons right and wrong (77 wrong answers), and 23 older Git lessons right, console
clean; after the merge, the 12 again with four older ones.

## After Version 58: React Level 5 (9 December 2026, live since Version 59)
What went in: ext-react5.js, units r17 to r20, Expert. Hooks you can trust (Vitest's test and expect with React Testing Library's
renderHook and act; a copy taken from result.current too early and a change made without act; tests that must catch a broken copy
of the hook; rerender with props, fake timers, spies, a returned function that must stay the same; build: a quiz hook with a score,
an end and a time limit, proved by its own tests and the checker's); forms done properly (aria-describedby and aria-invalid for a
hint and a message, a Field component, noValidate; the first problem focused once flushSync has drawn the messages, a heading
that takes the focus when the form gives way; build: a sign-up form whose server refusals look and sound like its own checks);
measure, then speed up (state moved down, slow parts handed in as children, keys and memo rows, windowing with overscan; build:
5,000 contacts with a search that starts at the top and a pick that draws one row); accessibility as a habit (names for icon
buttons, aria-pressed, aria-expanded with aria-controls and hidden, tabs with a roving tab index and arrow keys, a live region
that's there from the start, focus after a removal; build: a shopping list for everyone).
Engine (07-engine-web-react.js): a small test runner. A file with tests shows the runner's report, with the first line of each
failure as Vitest 5 prints it and "Tests  1 failed | 2 passed (3)". 'vitest' gives test, it, describe, expect (the common matchers
and .not) and vi (fn, and fake timers that move only the file's own timers); '@testing-library/react' gives renderHook, act and
cleanup; a test times out after 5000 ms. A task can carry `probe` (the checker's own tests, run against the learner's hook); flow steps
`probes`, `mutant: [find, put]` (the learner's tests must fail on the broken copy), `focus` and `scroll`; dom rules `name` and
`described`, as a screen reader works them out. Wording checked against Vitest 5.1.2 and React Testing Library 16.3 running React 19.3.
Note: the app turns … into ... in learners' code, so expected text with an ellipsis has to accept both.
Stages and real cards for r17 to r20 in ext-zzyours2.js. rxcases-react5.json (45 other answers).

## After Version 58: Next.js Level 5 (9 December 2026, live since Version 59)
What went in: ext-next5.js, units n17 to n20, Expert. Safe on the server (a Client Component's props are sent to the browser, so
send only what it shows; import "server-only"; Server Functions that check every value and who owns what an id names, since a
hidden field can be changed; return values travel too; build: a kit cupboard with rows that carry `mine`, borrowing with checks,
and returns that check the owner); an API other programs can use (201 with a Location, 204 with no body, the 405 and OPTIONS that
Next.js writes, 400 for bad JSON, 422 with field errors, only the fields you allow; build: a reading list API with limit and read
in the address, checked POSTs and an API key from the environment); found and shared (robots.js and sitemap.js, noindex,
openGraph, metadataBase, metadata replaced rather than merged and a shared module spread in; build: a bakery); ready for real
visitors (next/image with width and height or fill and sizes, alt text, remotePatterns in next.config.js, preload, which replaced
priority in Next.js 16; a not-found.js for each section; generateStaticParams with dynamicParams, which isn't available with Cache
Components; build: a garden gallery whose address comes from SITE_URL, checked at the start).
Engine (08-engine-next.js): the props each Client Component is sent (`show: 'payload'`, flow check `payload`); "server-only" refused
wherever a Client Component reaches it, with the bundler's own message, "use server" files excepted; robots.txt and sitemap.xml written
as Next.js 16 writes them, and a route's own address shows its answer as text; the head's tags from metadata merged one level deep,
with metadataBase, openGraph and Next's warning when the base is missing (`show: 'head'`, flow check `head`); next/image as an <img>
with Next's own errors for a missing size and an unconfigured host, next.config.js read; not-found.js in any folder; dynamicParams;
automatic HEAD and OPTIONS, an empty 405, a body on a 204 refused with Node's TypeError, a Route Handler that throws giving a Client
Component's fetch a 500; `api` checks with headers, raw bodies, text and header. 09-engine-excel.js, 17-steps.js and 18-step-code.js
pass the new `show` field to the previews. Facts checked against the docs and source shipped in Next.js 16.5.1 (nextjs.org couldn't
be reached from that workspace). Stages and real cards for n17 to n20 in ext-zzyours2.js. rxcases-next5.json (54 other answers).
Checks for both: check-rx react and next (36 lessons each, 0 failures), cases react4 56, next4 33, react5 45 and next5 54 all as
expected, check-all, check-spell, check-choice, check-new. Walked: the 24 lessons right and wrong (135 wrong answers), every third older
React and Next.js lesson right (35 of 35), and after the merge the 24 again with lessons from seven other courses, console clean.
## After Version 58: How computers work, Level 1 (9 December 2026, live since Version 59)
A new course, id cw, lang cw, in the Hardware group beside PC hardware and Routers and switches: from switches and binary to logic gates,
an adder, memory and a tiny CPU that runs its own machine code. It's the foundation under every other course, so it's kept plain and exact.
What went in: course-cw.js (units cw1 to cw4, 12 lessons): binary (bits as switches, place values, bytes and 255, kilobytes and kibibytes,
overflow and Pac-Man's level 256, hex as four bits a digit, ASCII, Unicode and UTF-8 in outline); logic gates (AND, OR, NOT, truth tables,
XOR, gates from gates, NAND as the gate that makes the rest, NOR and the Apollo computer; build: a half adder, a full adder, then two 2-bit
numbers added); memory and the clock (feedback, the OR loop, the SR latch from two NORs, a NOT loop that never settles and the clock, GHz,
registers, memory cells and addresses, LOAD, STORE, why there's a cache, with the PC hardware course's desk and filing cabinet; build:
an SR latch, an enable, then a D latch); a tiny CPU (a program as numbers, fetch, decode, execute and PC, ADD and SUB, the carry flag,
JUMP and JUMPZ, testing for equal by taking away, JUMPC to compare; build: multiplying by repeated addition, then saturating at 255).
ext-qopen.js: cw4lp, Project: dividing (open, five checks by probe, each run with other numbers in the cells). ext-rbridge.js: cw4lr,
Now for real: Logisim Evolution (free, GPL, installers with Java included, from GitHub), Nand to Tetris (free projects and online IDE at
nand2tetris.org, the book by Nisan and Schocken, and Coursera with a certificate for a fee), Ben Eater's 8-bit breadboard computer
(free videos, kits sold at eater.net), and where this sits in GCSE and A level Computer Science. Checked on 9 December 2026.
Engine: sim-cw.js (LOOP_CW, loaded in the page after sim-rs.js). Circuits: one line a gate or wire in any order (AND, OR, NAND, NOR with
two to eight inputs; XOR, XNOR; NOT; wires; 1 and 0), `inputs`, `outputs`, `try` for chosen rows in order. Settles by passes in line
order, so feedback works: latches hold, and a loop that never settles is stopped with a message. Names ending in numbers make binary
numbers (with hex and ASCII when there are no inputs: lights). Prints the truth table and draws the circuit as theme-aware SVG (gate
symbols, feedback loops, lit wires for a single row; lights with their place values). The CPU: A, C, PC, 256 bytes; two-byte instructions
HALT 0, LOAD 1, STORE 2, ADD 3, SUB 4, JUMP 5, JUMPZ 6, JUMPC 7, OUT 8; labels, DATA, binary and hex numbers; `listing` and `trace`;
stops after 5,000 instructions, on running into data, or on a jump into the middle of an instruction. Steps for the step-through viewer.
Judging: circuits on every row of the table (step: only, most); programs on what they print and the cells they store into (cells, regs),
then again with other numbers in the cells (alt), so typed-in answers fail. A probe runs a program with other numbers, for open projects.
App: K.cw; the language with gates and instructions coloured; run, friendly and checkCode; the Output label; drawings under the output in
examples, tasks and the Playground (drawHtml); Step through it for programs, in examples and tasks; the goal box (K.cw.goal; hideGoal on
the light tasks); the probe for open projects; the Playground's start text, keys, words and ideas; styles for tables and drawings.
Diagrams cw-places and cw-cycle. Blink's lines. A running project, A machine of your own. The manifest says nineteen courses.
check-spell.js now reads sim-cw.js's own strings too.
Checks: t_cw.js (177 tests) and check-cw.js (94 steps, 26 examples, 21 tasks, and 62 other answers in cwcases.json), both in suite.sh.
Next: Level 2 (a bigger CPU with more registers and indirect addressing, an ALU built from gates, and how a compiler turns code into these
instructions).

## After Version 58: Linux Level 5 (9 December 2026, live since Version 59)
What went in: ext-linux5.js, units lx17 to lx20, Expert. systemd further (a timer instead of cron, Type=oneshot, Persistent=, OnCalendar= checked
with systemd-analyze calendar; drop-in files, Restart=on-failure and why a plain kill is a clean stop, StartLimitBurst, MemoryMax= and CPUQuota=;
build: a morning report, as a job, a timer and limits); who may do what (umask, set-group-ID folders, access lists with setfacl and getfacl and
the mask; sudo rules in /etc/sudoers.d, checked with visudo -cf and installed with -m 440, and why a rule naming an editor or a shell gives
everything; build: a team's own corner); a busy machine (load against nproc, free's available column, top -b, ps -eo with --sort, the OOM
killer in journalctl -k, nice and renice; build: why is it slow?); a tool of your own installed properly (long options read in a while/case
loop, a help page, exit codes 0 and 2, settings in /etc checked with stat before they're read, install into /usr/local/bin; build: tidy).
Practice machine (new part 11d): timers and list-timers, one-shot jobs that really run and log to the journal under their unit, systemctl cat,
show and edit, drop-ins, start limits, journalctl --since, --until, -g, -k and -o cat, umask, setgid inheritance, access lists in permission
checks, sudo -u and -l, visudo -c, stat -c, install, mkdir -m, free with every column, top -b, ps -o, nice, renice, /srv, /opt, /usr/local.
Restart=on-failure no longer restarts after a plain kill, as in systemd. Output checked against procps 4.0.4, systemd 255 and sudo 1.9.15.
Stages and real cards for lx17 to lx20 in ext-zzyours2.js. t_linux5.js (125 tests, in suite.sh), shcases-linux5.json (87 cases).

## After Version 58: Networking Level 5 (9 December 2026, live since Version 59)
What went in: ext-net5.js, units nw17 to nw20, Expert. One front door (nginx as a reverse proxy, proxy_pass and the trailing slash, X-Real-IP,
502 and the error log; certificates and their chains with openssl s_client and x509, the missing intermediate that browsers hide, -checkend;
build: notes.home behind nginx with HTTPS from a home certificate authority trusted with update-ca-certificates); faults that hide (MTU, ping
-M do -s, a router that says so and a black hole that doesn't, ip link mtu; systemd-resolved's cache, stale and negative answers, resolvectl
query and flush-caches; build: netcheck.sh); the network's own services (dnsmasq for names and DHCP, dnsmasq --test, reservations, leases,
one DHCP server per network; NTP with timedatectl, and what a wrong clock breaks; build: the house's own DNS and DHCP); IPv6 in depth
(router advertisements and SLAAC, addresses made from the MAC, privacy addresses, link-local neighbours, dual stack and Happy Eyeballs,
curl -4 and -6, no NAT so the firewall matters; build: v6check.sh).
Practice machine (new part 11e): nginx read as servers and locations, with proxy_pass, proxy_set_header, return and TLS; apps that report what
they were sent; openssl s_client and x509 (outputs from real OpenSSL 3.0.13); chains whole, broken, expired, self-signed or from a home
authority; ping -M do and -6; ip -6 route and neigh; sysctl; resolvectl; dnsmasq; timedatectl; curl -4, -6 and --cacert. Simplification:
dnsmasq doesn't model Ubuntu's port 53 clash with systemd-resolved; a card names bind-interfaces and listen-address instead.
Stages and real cards for nw17 to nw20 in ext-zzyours2.js. t_net5.js (104 tests, in suite.sh), shcases-net5.json (66 cases).

## After Version 58: Ethical hacking Level 5 (9 December 2026, live since Version 59)
What went in: ext-sec5.js, units sc17 to sc20, Expert, defensive throughout. TLS hardened (four versions and RFC 8996, each tested on its own,
Ubuntu's client refusing TLS 1.0 and 1.1 until -cipher DEFAULT@SECLEVEL=0 for one test of your own device; ssl_protocols on your own nginx,
intermediate and modern, HSTS, a private key kept 600; build: tlscheck.sh); logs at scale (logrotate's weeks, zcat and zgrep, counts by day
and by minute, a threshold with awk -v, alerts with logger and journalctl -t; build: authwatch); secrets on a server (keys seen in ps and in
unit files, EnvironmentFile= for root alone made under umask 077, a debugging line that leaks; a leaked API key replaced new-before-old and
the old one proved dead; build: a key, replaced); an incident, practised (a runbook, evidence copied with cp -p, hashed and made read-only,
notes in UTC, a timeline from three logs in one clock; the ICO within 72 hours, Report Fraud, which replaced Action Fraud on 4 December 2025
(checked again on 9 December 2026: the City of London Police and reportfraud.police.uk give 4 December 2025, with a full public launch
in January 2026, and 0300 123 2040; the lessons say "in December 2025", which stands; Scotland reports to Police Scotland on 101), and section 1 of the Computer Misuse Act against hacking back; build: the
night of 6 December). The practice auth.log keeps the older syslog date style; a card says newer Ubuntu releases write full ISO dates.
Practice machine (new part 11f): gzip, gunzip, zcat, zgrep, logger, date -u, the shop API's keys (listed, made, revoked), scenes sim authlogs,
incident and keyleak; add_header ... always on error pages, each nginx server keeping its own headers, and > emptying a file the same command
reads, as bash does. Stages and real cards for sc17 to sc20 in ext-zzyours2.js. t_sec5.js (54 tests, in suite.sh), shcases-sec5.json (69).
Checks for all three: check-new (258 lessons, 0 failures), every older Linux, Networking and Ethical hacking lesson shows exactly what it showed
before (check-new --show, 158 lessons), t_sh to t_sh4, t_net4, t_sec4, the new t_*5 files and all six shcases files as expected, check-all,
check-spell, check-choice; and Git's tests, whose hooks run on the same practice machine. Walked: the 36 lessons right and wrong (236 wrong
answers), every third older lesson of the three courses right (54 of 54), and after the merge the 36 again with five older terminal lessons.
That completes Level 5 in every course that had four levels: all seventeen of the courses from before Routers and switches now have five.
## Electronics, Level 1 (9 December 2026, live since Version 59)
A new course, id el, lang mpy (MicroPython), in the Hardware group beside PC hardware and Routers and switches: electricity in a circuit, then
a Raspberry Pi Pico programmed in MicroPython. Lesson ids el1l1 and on.
What went in: course-el.js (units el1 to el4, 12 lessons): a complete circuit, voltage, current and resistance, milli and kilo, safety (3.3 V and
a few mA, never mains, short circuits); Ohm's law worked in Python; an LED and its resistor (forward voltage, why it needs one, the sum, the
next E12 value up, prices and colour bands); the Pico (RP2040 and RP2350, GPIO against physical pin numbers, 3.3 V logic, the practice board,
Pin("LED") on every Pico and GP25 on the original Pico and Pico 2 only); blinking and timing (sleep, sleep_ms, while True, for, ticks_ms,
ticks_diff); build: UK traffic lights; reading a button (floating pins, pull-ups, pull-downs and the RP2350 A2 pull-down erratum, pressed
reads 0); a light that follows a button, bounce and debouncing; build: a reaction game; ADC (GP26 to GP28, read_u16, twelve bits spread over
sixteen, a light sensor, a knob, volts, percentages, the chip's temperature sensor); PWM (duty cycle, brightness, a buzzer's pitch, slices
that share a frequency); build: a night light that fades on as it gets dark. ext-qopen.js: el4lp, Project: a box alarm (open, six checks,
four of them on the board). ext-rbridge.js: el4lr, Now for real: Wokwi first, then buying a Pico, Thonny and flashing MicroPython, the same
blink, a breadboard, and GCSE Electronics. Diagrams el-circuit, el-pins, el-pullup and el-pwm. Blink's lines. A running project, A gadget of
your own. The manifest says twenty courses, since this was merged after How computers work.
Engine: src/core/12-micropython.js (EL, K.el), a thin layer over the Python engine. runPy now takes `files` (modules of a course's own, which hide
Skulpt's of the same name) and returns the traceback. The board lives in JavaScript (Sk.loopPico), reached through `_pico`, a two-line module,
so it is as quick under the strict hosts, where Skulpt's modules are interpreted; `time` is the same, and `machine` (Pin, ADC, PWM) is Python
on top. Names, error messages and printed forms follow MicroPython's rp2 port (checked against its machine_pin.c, machine_adc.c, machine_pwm.c,
pins.csv and quickref): Pin(25) and "LED", GP and GPIO names, "invalid pin", unknown named pin, no pull unless asked (as rp2 clears it), toggle,
high, low, value=, repr; ADC by channel, pin or number, "Pin doesn't have ADC capabilities", read_u16 as twelve bits spread over sixteen,
channel 4 for temperature; PWM freq/duty_u16/duty_ns/invert/deinit, 8 Hz to 62.5 MHz with "freq too small/large", duty clamped, slices sharing a
frequency, the repr. time: sleep, sleep_ms (a float is a TypeError), sleep_us, ticks_ms/us/add/diff on a 2**30 wrap. random: seeded the same on
every run. Skulpt has no KeyboardInterrupt, so one is added, from BaseException.
The practice board's simplifications, each said in a lesson: reading an input costs 1 ms of its clock (so a loop that only reads moves on);
after `secs` (10) it stops the program with KeyboardInterrupt, as Thonny's Stop does; readings are steady; a floating pin reads noise; no irq or
Timer; random is the same every run. A step's `setup` scripts the inputs: press, bounce, light, knob, secs.
Judging: tasks with `expect` go through the usual Python checker (vary works, with the step's setup). The rest are compared with the model
answer: what it printed (with `near` for numbers from the clock), then every part sampled every 50 ms and between changes, skipping `tol`
either side of each model change (less beside a short pulse), with `duty` for brightness and 1% for a buzzer's pitch. The message names the
moment and the part: "At 0.15 s, the Pico's own LED should be off, but yours is on." Open projects can test the board (check `board: fn(view)`).
App: the language (LANG.mpy, the Python editor's indents, keys and words), the engine loads Skulpt for mpy, the console draws the board and plays
it back (boardView in 11-console-viewer, reduced motion shows the end), examples show it too, a task's goal box shows the model answer's
timeline, the Playground's start text and ideas, styles (.brd, .brd-goal), the review upgrade of choice questions, PRE (best after Python).
Checks: t_el.js (91 tests) and check-el.js (103 steps, 24 tasks, 73 other answers in elcases.json), both in suite.sh; check-all, check-spell,
check-choice, check-blink and check-new clean. Walked: all 14 lessons right, and wrong (82 wrong answers), console clean. walk.py knows mpy
and the board; sweep.py axe now looks at a board and a goal timeline.
Prices checked on 9 December 2026 through web search (the resellers' pages couldn't be fetched here): Pico 2 about £4.80 and Pico 2 W about
£6.60 to £6.70 (The Pi Hut, Pimoroni), headers about £1 more; starter kits about £10 to £30. MicroPython's newest release was 1.29 (August 2026).
Next: Level 2 (motors through a driver board, servos, I2C sensors, a display, Wi-Fi on the Pico W).

Merging Electronics after How computers work: both courses add entries in the same places (the course list, project and real-world
cards, blink's lines, the Playground's examples, the lesson screen's output box). Where the two sides met, a closing bracket was lost four
times; each is back. Every check passes, both courses play through right and wrong, and a sample of every other course plays through.
## After Version 58: IT support, Level 1 (9 December 2026, live since Version 59)
A new course, id it, lang win, in the Hardware group beside PC hardware and Routers and switches: looking after Windows PCs, and the
people who use them, from Command Prompt and with a method. Its ground is that of CompTIA A+ (V15, exams 220-1201 and 220-1202, launched
25 March 2025); the course says it isn't connected to CompTIA, and copies no exam questions.
What went in: course-it.js (units it1 to it4, 14 lessons): the command line (why support staff type, the prompt, hostname, whoami, ver,
"is not recognized", help and /?, where the practice PC is smaller than a real one; dir, cd, paths, quotes and Tab; type, mkdir, copy,
move, wildcards, del and no Recycle Bin, the overwrite question); the network from a PC (ipconfig and /all, Media disconnected, 169.254
and DHCP, /release and /renew; ping and its three ways to fail, Destination host unreachable counted as received, testing from the inside
out, tracert, DNS, nslookup against another server, the DNS cache, /displaydns and /flushdns; build: the internet is down for one user);
a PC that's misbehaving (tasklist and /fi, PIDs, taskkill with and without /f, Windows' own processes, services, sc query, net stop and
start, the stuck print queue; Run as administrator, sfc, DISM then sfc, chkdsk and /f at the next restart, free space and dir /o-s,
Fast Startup and why to restart rather than shut down, System Boot Time; build: a slow, stuck PC); people and the job (net user, one
account in detail, lock-outs and Windows 11's 10 tries for 10 minutes, checking who's asking, passwords typed with *, /logonpasswordchg,
new starters as everyday accounts, leavers switched off; the six-step method in our own words, questions, > and >> for evidence, what a
ticket says and never says; build: a morning of three tickets). ext-qopen.js: it4lp, Project: ready for a new starter (open, six checks).
ext-rbridge.js: it4lr, Now for real: your own Windows PC (Terminal and Command Prompt, read-only commands, the ones that change things,
only on machines you're allowed to look after, where IT support leads).
Engine: sim-win.js (LOOP_WIN, loaded in the page after sim-rs.js). OFFICE-PC14, Sam's Windows 11 Pro PC (25H2, build 26200), on a small
office network: router 192.168.1.1 (DHCP and DNS), files.office.example (.10), printer.office.example (.50), www.loop.example and the
public resolvers beyond. Output as Windows 11 prints it, with UK dates: the prompt keeps the case typed, dir's columns and summary,
ipconfig's dotted labels, ping's statistics (unreachable replies counted as received, averages rounded down), tracert's 30 hops of stars,
nslookup's UnKnown, tasklist's table (names cut at 25), taskkill's SUCCESS and ERROR lines, sc query's block, net's messages and HELPMSG
numbers, sfc's four results, DISM's bar (a 26100 tool on a 26200 image, as on 25H2), chkdsk's stages, and the real errors. Questions
(overwrite, del *, chkdsk /f, passwords) take the next line as the answer; passwords never show. > and >> write files, | find and
| findstr filter. Loop's own notes are in brackets: windows that can't open, help cut short, systeminfo cut short, restarts.
A step's setup: @admin, @cd, @unplug, @apipa, @dhcp down, @dns down, @internet down, @host down, @stale, @proc, @print stuck, @corrupt
(deep), @dirty, @free, @file, @boot, @user; other lines run quietly as an administrator. Judging compares where the PC ends up: programs,
services and the print queue, accounts (lock, on or off, groups, password, change at sign-in), the address, stale cache entries, repairs,
the disk check, restarts and shut downs, and files (new files are let through when the task makes none). show: true wants the model's
last output shown, show: 'all' every one, by a command rather than echo, case aside; a longer output that includes it counts.
App: K.win; isTerm includes win; the Terminal label and idle line; the goal box (K.win.goal); the help sheet (K.win.help); rem and ::
as comments, with a tokenizer; wide output keeps its columns; the Playground's start text, keys, words and ideas. Diagrams it-office and
it-order. Blink's lines. A running project, A support kit of your own. The manifest says twenty-one courses (merged last of the four). win.js tries commands from
the shell.
Checks: t_it.js (190 tests) and check-it.js (110 steps, 19 tasks, and 70 other answers in itcases.json), both in suite.sh; check-all,
check-spell, check-choice, check-blink and check-new clean. Walked: all 14 lessons right, and wrong (76 wrong answers), console clean,
and a sample of 67 lessons across every course right; layout clean at 320, 360 and 412 px; accessibility scan 0 problems.
Checked on 9 December 2026: A+ V15 launched on 25 March 2025; Windows 11's lock-out of 10 tries for 10 minutes, set on new installs since
22H2; DISM 10.0.26100 repairing a 10.0.26200 image on 25H2; Microsoft's advice to run DISM before sfc; ipconfig /renew's DHCP error.
Also checked on 9 December 2026: `net user` shows `Account active  Locked` for a locked-out account, local (a Windows 11 guide to
local lock-outs) as well as domain (two administrators' write-ups); `/active:yes` from an administrator's prompt is the unlock those
guides give. Not confirmed: nslookup's exact wording when the DNS server times out, and DISM's build revision; netsh is left out because
what it prints couldn't be confirmed.
Next: Level 2 (PowerShell's Get-Service, Get-Process, Test-Connection and Get-NetIPConfiguration on the same practice PC; mapped drives;
Active Directory in outline; Wi-Fi, laptops and printers).

Merging IT support after How computers work and Electronics: the three courses add themselves at the same places. One-line lists
(build.js, course-files.js, GROUPS, 99-close, suite.sh, walk.py) now carry all of them; where two entries met in ext-qopen.js, ext-rbridge.js
and the Playground's examples, the closing brackets are kept between them. The Hardware group is pc, rs, it, cw, el. Every check passes,
the four hardware courses play through (IT support right and wrong), and a sample of every other course plays through.

## Version 59 (9 December 2026): merged to main, so GitHub Pages publishes it
Everything after Version 58 above: Level 5 for the thirteen courses that had four; Level 1 of Routers and switches, How computers work,
Electronics and IT support (21 courses, 1,141 lessons, 7,292 steps); eleven photographs from Wikimedia Commons and four drawn screens.
The full suite was run in four parallel parts (every lesson right, every third wrong, then the rest): 1,141 lessons right and 381 wrong
with 2,143 wrong answers tried, console clean; accessibility 0 problems; layout clean at 320, 360 and 412 px; every engine check, every
cases file and every node test clean. Three tests were out of date and are corrected: t_yours.py (25 photographs on cards, not 14),
t_hello.py (16 credited pictures, not 5), and pwa_test.py, which pointed at a scratch folder from an older session and now makes its own
site folder with loop/ linked to the built app (LOOP_APP can name another). The Claude artifact is still Version 58.

## After Version 59 (9 December 2026, merged to main the same day)
SUMIF and AVERAGEIF now stretch their sum range as Excel does: it is read from its top-left cell in the size and shape of the criteria range,
so =SUMIF(A2:A6, "x", C2:C3) adds up C2:C6, one cell (C2) works the same way, and a longer range is cut to size. A range read straight from
the sheet now remembers where it starts (Range.at), which is what makes this possible; ranges worked out by functions don't, and are left
as they are. SUMIFS still wants ranges of the same size. Closes the known gap noted with the bug hunts (x7lh): its partial fixes still
fail, except SUMIF(A2:A6, B9, C2:C5), which real Excel also gets right. Tests: eight cases in t_xl2.js (69 pass); t_xl4, t_xl5, check-xl
and both xlcases files clean; all 63 Excel lessons walked right and wrong (376 wrong answers), console clean.
docs/gallery-card.png: a picture for the app's card in the Claude gallery (1200 by 630 at twice the pixels): the name, the line "Learn to
code, a few minutes a day.", 21 courses, Blink, and two phones (home in light, the Playground after Run in dark). Made from the app's own
screens and font with Playwright. Set from the Share menu by the owner.

## A splash on every launch (9 December 2026, merged to main the same day)
Blink beside the name while Loop starts, as the owner asked: #splash in index.src.html (in the page itself, so it shows before any script runs),
styled at the end of style.css (Blink's face, the eyes blinking from 0.35 s, the wordmark as .brand draws it, on var(--bg) in either theme).
splashOut() (25-start.js) runs once the app is ready: it keeps the splash until about 1.2 s from the first byte, then fades it over 0.3 s and
takes it out. The owner wants the animation on for everyone, so the blink and the fade run even with reduced motion (a blink and a fade, nothing
moving across the screen). 00-open.js takes it out after 9 s whatever happens, so a failed start can't hide the page. Browsers driven by the
test scripts (navigator.webdriver) skip it at once, unless the address has ?splash. The opening screen (Blink's hello) is unchanged: it shows
under the splash when it is due. In a brand new browser the font may still be loading for the first moment, so the name shows plainly at first.
Checked: t_hello 47, pwa_test 35, t_yours 91, e2e_sets 51, t_blink 30, axe 0 problems, lessons from eight courses and the hash-locked build walked,
check-all and check-spell clean; timings measured with and without reduced motion.

## Link previews, and Version 59 inside Claude (9 December 2026)
- The installable version (GitHub Pages) has Open Graph and Twitter tags (build.js, SITE and SHARE; LOOP_SITE overrides the address), so a link to
  https://deccyf.github.io/Loop/ shared in a chat shows icons/share.jpg: the gallery card at 1200 by 630, 93 KB. Live once main has it.
- index.src.html has a claude:search description after the title, as Claude asks of every page.
- The Claude version (mode web) links thumb.jpg as its gallery picture (<link rel="artifact-thumbnail">, inside the first 8 KB). Published to the
  artifact "Loop: learn to code" as index.html (loop.html) and thumb.jpg, labelled Version 59 (seq 59). Before publishing, loop.html was opened:
  the splash came and went, 21 courses, no page errors (Skulpt couldn't load from jsDelivr here, as this workspace can't reach it; Claude can).
- The publish warned that the page offers a file through a download link, which Claude's viewer never allows; saving progress to a file has
  never worked inside Claude. Fix: declare the downloads capability and save through window.claude.downloads.save. Also noted: Claude wraps the
  page in a base style on white, which the app's own styles override.
- Checked: pwa_test 35, check-spell clean.

## The opening screen's setting, and a faster suite (9 December 2026, on the branch)
- Settings, Opening screen: three choices, Every time, Now and then (the old rule: once a session, at most once in three hours) and Off, in a .seg
  row like Text size (87 px each at 320 px wide). S.hialways (every time) is new, tidied and merged like S.nohello, which still means off; saved
  data reads as before (off stays off, everyone else on Now and then). helloMode() in 24-blink.js names the choice. With Every time, opening
  Loop always brings Blink's hello; coming back to an open Loop still waits three hours. t_hello.py: 50 checks (four new).
- suite.sh runs the walks as four browsers at once, then the rest in three groups at once, writing to LOG.parts/ as it goes and gathering them
  into LOG at the end. LOOP_URL defaults to this folder's test.html, and the strict-policy walks use this folder too (they named
  /home/claude/app before).

## A backup inside Claude (10 December 2026, now live)
A correction first: the note above said saving progress to a file "has never worked inside Claude". In fact it was never offered there: the
Backup section belongs to the installed version (pwaHtml), and inside Claude progress is kept with the learner's account (the db capability).
Claude's warning was about the download link in the code, which only the installed version reaches.
Now the Claude version offers the backup too, so that progress can be copied out or moved to the installed app: DL (21-progress.js) is Claude's
downloads capability once it answers (25-start.js asks for it); the Backup section shows only then, with words about the Claude account, and
backupNow() saves through DL.save({ filename, data }), which asks the learner first. Declined: nothing is said. Any other refusal: "The backup
couldn't be saved here". Restoring uses the same file input as the installed version. To do at the next publish: declare downloads beside db,
sample and user (declare first, then publish). t_hello.py: 54 checks (four new, with a stand-in for the capability); pwa_test 35 on this build.

## The pointers back to a card, checked by hand (10 December 2026, now live)
All 500 were read against the task's question, model answer and the lesson's cards (497 pointers, and the three capture-the-flag steps kept
at null). 34 corrected in back-overrides.json (28 new, 6 earlier ones changed; the file now holds 93): python 4, js 3, sql 5, web 9, react 3,
excel 3, git 2, net 1, sec 1, cw 2, el 1. Typical faults: a match on an incidental name (the class Dog) rather than the idea (overriding a
method); a card that only mentions a command in passing; an exact tie won by the earlier card. gen_back.js itself is unchanged.
Left as known limits: a pointer can only name a card in the task's own lesson (02-courses.js and check-new.js both hold it to that), so a
few tasks that want an earlier lesson's card keep a weaker one (u1l3#6 and j1l3#6 want "Text goes in quotes"; nw7l2#8 wants the card with
curl ifconfig.me; s16l2#7 may deserve a written nudge). In the matcher: for the web course tokens() blanks everything between > and <, which
wipes the CSS inside <style> (keeping it fixed 5 choices and broke 5, so it stays); and df is a plain object, so the tokens constructor
and toString score NaN (two tasks, both acceptable as they stand). t_back 42, check-all and check-new clean.


## After Version 59: How computers work, Level 2 (10 December 2026, now live)
Level 2, Improver: numbers, and the parts of a real CPU. The learner arrives from Level 1 with gates, an adder, latches and a CPU of nine
instructions, and leaves having met two's complement, the multiplexer and the decoder, an ALU with its flags, and a CPU with a second
register, immediate values and a jump for every flag.
What went in: ext-cw2.js (units cw5 to cw8, 12 lessons, 90 steps): negative numbers (the top bit worth -128, the same bits read two ways,
flip and add 1, why one adder serves both readings; adding signed numbers, the carry that means nothing, overflow and the V flag, C for
unsigned and V for signed, the Year 2038 problem, JUMPV; build: a 4-bit negator, with a wire for the number that has no opposite); circuits
that choose (why two outputs can't share a wire, the multiplexer from four gates, a mux as hardware's "if", one mux a bit for numbers, four
inputs and two select wires, a mux from four NANDs; the decoder, choosing a memory cell with a write wire, decoding an opcode, the 74HC138;
build: a memory of two cells: a decoder to write, D latches to hold, a mux to read); an ALU (a - b as a + flipped b + 1, XOR as a flip with
a switch, one bit of an adder that subtracts, carry against borrow on Arm, the 6502 and x86; every answer at once and a mux to choose, AND
and OR on bytes as masks, Z, N, C and V from a few gates, the 74181 of 1970; build: one slice of an ALU: logic, an adder, then subtraction);
a bigger CPU (immediate values and the opcode bit that marks them, a number too big for the byte, a label as an address, register B, CMP,
what JUMPZ really tests, JUMPNZ and JUMPNC, counting in B, signed against unsigned jumps; build: Euclid's greatest common divisor by
repeated subtraction, with SWAP, then a guard for 0). Instructive mistakes on cards marked oops: a wire made twice, and LOADI 300.
ext-zzyours2.js: four more stages of A machine of your own, and four Try it for real cards (two's complement in Python, Logisim Evolution's
Plexers, the Nand to Tetris ALU, and a real compiler's signed and unsigned jumps in Compiler Explorer). figs.js: cw-signed, cw-addsub,
cw-alu and cw-opcode.
Engine (sim-cw.js). Circuits: `signed` reads numbered wires as two's complement, in the lights (the top light is worth minus its place),
the table's number columns and the checker's messages; `show 0101 1100` prints only those rows of a truth table, with "(2 of the 32 rows)"
under them, and every row is still judged, so a task can have six inputs. The CPU: register B; the flags Z, N and V beside C; AND 9, OR 10,
XOR 11, CMP 12, SWAP 15; the same with 16 added for an immediate (LOADI 17, ADDI 19, SUBI 20, ANDI 25, ORI 26, XORI 27, CMPI 28) and with
32 added for register B (LOAD B 33, STORE B 34, ADD B 35, SUB B 36, AND B 41, OR B 42, XOR B 43, CMP B 44, INC B 45, DEC B 46); JUMPNZ 64,
JUMPNC 65, JUMPN 66, JUMPNN 67, JUMPV 68, JUMPNV 69, JUMPLT 70 and JUMPGE 71 (the last two for signed numbers). LOAD, AND, OR, XOR, INC and
DEC set Z and N; ADD, SUB and CMP set all four, with C as borrow after a subtraction, as it was; STORE, SWAP, OUT and the jumps set none.
DATA and immediates take -128 to 255, and a label after an I instruction is its address. `signed` on its own line prints bytes from 128 up
as -128 to -1 (what a program prints, its cells, the trace, the step viewer and the checker's messages; what is judged is still the byte).
The trace and the step viewer show the registers a program uses: C alone for a Level 1 program, and for anything newer all four flags
(side by side under ZNCV, so that the trace still fits a phone) and B where it's used. The register is a capital B, and a cell that a
program calls B or b is still that cell.
Level 1 is untouched, and this was checked rather than assumed: 134 pieces of Level 1 text (every example, model answer, starter and case)
and 80 changed copies of each, 33,098 runs and 8,262 checks, gave byte-for-byte the same result, drawing and steps in the old engine and
the new, wherever the old engine ran them. JUMPZ now tests the Z flag, which starts set and follows every load and sum, so for nine
instructions it is still "A is 0". A Level 1 program still stops at a byte above 8, and a mistyped instruction in one still gets Level 1's
suggestion and list. The one thing that does differ is text the old engine refused: a line starting AND, OR or XOR in a program is now an
instruction, and `LOAD B` with no cell called B is the register.
Room for Level 3: below 64 the opcode is in two parts, four bits for what to do and two for where the second number comes from (0 a cell,
16 the instruction, 32 register B), and 48 is kept for the cell B points at, so indirect addressing is one more case and one more way to
write the operand, such as `LOAD (B)`. 13 and 14 are kept for INC and DEC of a cell, 72 and on for more jumps (there is no JUMPLE or JUMPGT
yet), and 128 and on for PUSH, POP, CALL and RET. A new register (a stack pointer) is one line in regs() and a column in the trace. INS in
sim-cw.js is the one table of instructions, and its comment says what to add.
App: the new words coloured (01-languages.js), a minus key on the workbench's row of keys (10-editor.js), and a circuit drawing more than
430 units wide kept at a size it can be read at and slid sideways, with a line in its caption that says so (drawHtml in
11-console-viewer.js, and two rules under the course's own line in style.css). Level 1's drawings are all narrower, and are as they were.
Checked on the web on 10 December 2026: the Year 2038 time (03:14:07 UTC on 19 January 2038, and the wrap to December 1901 worked out
here); x86's CMP as a SUB that keeps only the flags, jb on the carry and jl on sign against overflow, and NEG leaving the lowest number
unchanged with overflow set; the carry after a subtraction meaning "no borrow" on Arm and the 6502, and LDA setting N and Z; RISC-V having
no flags, with branches that compare two registers, 32 registers in it, 16 in x86-64 and 31 in AArch64; the 74HC138 on Nexperia's own page
(3-to-8, three enables, outputs that go low, memory chip select); the 74181 (Texas Instruments, 1970, the first complete ALU on a chip,
16 logic and 16 arithmetic functions); the BBC Micro's 6502; Euclid's Elements VII.2 as repeated subtraction; the chips of Nand to Tetris
projects 1 to 3; Logisim Evolution's Plexers library; Compiler Explorer as free at godbolt.org. Run here: Python's `-5 & 0xFF` and
`bin(251)`, and gcc on x86-64 with no optimisation giving `cmp` then `jge` for int and `cmp` then `jnb` for unsigned.
Not confirmed: docs.riscv.org, nand2tetris.org and Wikipedia couldn't be opened from this workspace, so those facts rest on search results
and not on the pages themselves. That x86's MOV leaves the flags alone, that RISC-V's immediates are named addi, andi and ori, and that
the Nand to Tetris ALU has outputs for zero and for negative, are from general knowledge. The Windows Calculator's Programmer mode was
left out of the real-world card for the same reason.
Checks: t_cw2.js (180 tests) beside t_cw.js (177, unchanged); check-cw.js (184 steps, 56 examples, 42 tasks, and 132 other answers in
cwcases.json, 70 of them new: 25 right and 45 wrong); check-all, check-spell, check-choice, check-blink and check-new clean. The 12 new
lessons walked right, and wrong (73 wrong answers), and Level 1's 14 walked right and wrong, console clean; layout.py clean at 320 px, and
every step of the new lessons clean at 320, 360 and 412 px, example run, model answer run and feedback showing; accessibility 0 problems,
on the sweep's own screens and on every step of the new lessons in dark and light.
Next: Level 3 (cw9 to cw12), programming the machine properly. Memory as data first: `DATA` taking several numbers or a string, `LOADI list`
then `STORE B` to hold an address, the cell B points at (the 48 group), `INC B` to walk it, and `CMP` to find the end; builds such as the
largest of a list and a string's length. Then a stack pointer with PUSH, POP, CALL and RET, input and output through chosen addresses, and
the two passes of an assembler, which `listing` already half shows.

## Electronics, Level 2 (10 December 2026, now live)
Units el5 to el8, Improver: sensors, a screen and movement, on the same practice Pico.
What went in: ext-el2.js (12 lessons, 98 steps, 27 tasks). I2C (two wires, addresses in hexadecimal, `machine.I2C` on GP4 and GP5, `scan()`,
`OSError: [Errno 5] EIO`, the pins a bus can reach, pull-ups, 400 kHz); a real sensor read from its data sheet, the MCP9808 (registers,
`readfrom_mem`, bytes, `&` and `0x0F`, sixteens and sixteenths, the flag bits and the sign bit, `writeto_mem` and the resolution register);
build: a thermometer with a warning light. A small OLED display, the SSD1306, through MicroPython's own `ssd1306` driver (draw then
`show()`, coordinates, 8 by 8 letters, `fill(0)`, `str()`, plain letters only; `framebuf`'s `pixel`, `hline`, `vline`, `line`, `rect`,
`fill_rect`; no decimals; a bar that follows the knob; `invert`, `contrast`, `poweroff`); build: a thermometer you can read. A servo (50 Hz,
the width of the pulse as the angle, `duty_ns`, a `set_angle()` function, power from VBUS and never from 3V3); a DC motor (why never from
a pin, a transistor as a switch in outline, the flyback diode, a DRV8833 driver board and its two inputs, forwards, backwards, coast and
brake, PWM for speed); build: a fan with a dial. Doing two things at once (what `sleep` costs, `ticks_ms` and `ticks_diff` as a beat, a
clock for every job, `ticks_add`; `Timer`, periodic and one-shot, callbacks; `Pin.irq`, `IRQ_FALLING`, short handlers and `global`, bounce
with a flag and a second look); build: a fan that thinks (sensor, display and motor in a loop that never waits, with the button on an
interrupt). Three `oops` cards (EIO, a decimal given to a drawing method, a missing `global`). Diagrams el-i2c, el-oled, el-servo and
el-motor. Four project stages and four "Try it for real" cards in ext-zzyours2.js. Three tasks carry a nudge of their own where the
matching in gen_back.js chose the wrong card.
Engine (src/core/12-micropython.js): the practice board gains an I2C bus on GP4 (SDA) and GP5 (SCL), a servo on GP17 and a motor
through a driver on GP10 and GP11. `machine.I2C` (buses 0 and 1, "I2C(2) doesn't exist", "bad SCL pin" and "bad SDA pin" by the rp2
port's own test, the Pico's default pins, the rate rounded as the Pico SDK rounds it so that 400000 prints as 399361, the repr),
`SoftI2C`, `scan`, `readfrom`, `readfrom_into`, `writeto`, `writevto`, `readfrom_mem`, `readfrom_mem_into`, `writeto_mem` and `addrsize`.
A bus made on other pins is a real bus with nothing on it. Two chips are imitated at the level of their registers and commands. The
MCP9808 at 0x18: its pointer, configuration (shutdown holds the last reading), the three limits and the flags they set, the temperature
with its sign, the maker's and device's numbers (0x0054, 0x0400) and the resolution. The SSD1306 at 0x3C: control bytes, the commands
the driver sends (on and off, invert, contrast, the addressing modes and windows, segment remap and scan direction) and its memory of 128
by 64 dots. MicroPython's `ssd1306.py` is run as it is, from micropython-lib, on a `framebuf` ported line for line from
extmod/modframebuf.c (all seven formats; fill, pixel, hline, vline, line, rect, fill_rect, ellipse, poly, text, scroll, blit) with
MicroPython's own 8 by 8 font, and a small `micropython` module (const, schedule). The font and the driver are MIT-licensed, and their
notice is in the source beside them. This Skulpt has no `bytearray` and no `OSError`, so both are made (OSError prints as
"[Errno 5] EIO" and has `errno`). `machine.Timer` (virtual timers only, as on rp2: period, freq, ONE_SHOT and PERIODIC, init, deinit,
the repr, "Timer doesn't exist") and `Pin.irq` (handler, trigger, the pin handed over, flags and trigger on what it returns) run their
functions while the pretend clock moves, each at its own moment, and never one inside another; `machine.idle()` lets a millisecond pass.
PWM now refuses a decimal for freq, duty_u16 and duty_ns, as MicroPython does ("can't convert float to int"), and a variable changed
without `global` stops with MicroPython's "NameError: local variable referenced before assignment".
The practice board's simplifications, each said in a lesson: reading over I2C takes 1 ms and writing none (a real screenful takes about
25 ms); the servo's 0.5 ms is 0 degrees and its 2.5 ms is 180, it only listens between 40 and 60 pulses a second, and stays put when the
pulses stop; the motor's speed is the difference between the driver's two inputs, exactly; timers and interrupts only run while time
passes; an error inside a callback stops the program, where a real Pico prints it and carries on. Safeguards: over 300 new pictures or
20,000 callbacks with no time passing is an error with its own explanation. A step's `setup` gains `temp` (degrees, or [[seconds,
degrees]]; it warms from 21 to 29 over 10 s unless told).
Drawing and judging: the new parts are drawn under the first row, and only once a program uses one, so Level 1's boards are as they were
(check-el.js --show prints the same for every Level 1 step as before). The servo's arm takes time to arrive, the motor's blades turn, and
the display is drawn dot for dot at one and a half times the size. Each has a row in the timeline, words for screen readers, and the goal
box of a display task shows the last picture. Tasks are judged against the model answer as before: the servo by its angle (`deg`, 2
unless the step says), the motor by its speed and direction (`speed`, 5%), the display by its picture (words first, with `near` for
numbers, then dots, with `px` allowed to differ). Messages name the part: "the servo (GP17) should be at 90°, but yours is at 45°",
"the display should read …, but yours reads …", "Nothing reached the display … call `show()`". EL.view gains temp, angle, speed, words,
lit and dot, for open projects.
App, kept small: the editor's words (I2C, Timer, duty_ns, scan, show and so on), three names coloured as built in, the Playground's start
text names the new parts and it has two more examples, and the new parts' styles are under the Electronics line at the end of style.css.
Checks: t_el2.js (143 tests) beside t_el.js (91: one test, which said the board had no interrupts, now says it has); check-el.js (201
steps, 51 tasks, 135 other answers in elcases.json, 62 of them new); check-all, check-spell, check-choice and check-blink clean. Walked:
the 12 lessons right and wrong (74 wrong answers), console clean, and Level 1's 14 lessons right; three of the builds under the
strict policy; reviews, weak spots and all ten checkpoints and level tests; layout clean at 320 px (layout.py, and its search run on
every step of the new lessons); accessibility 0 problems (sweep.py axe, and the same scan on every card, board and goal box of the new
lessons, in both themes).
Checked on 10 December 2026. docs.micropython.org and the makers' data sheet sites couldn't be fetched here, so MicroPython's facts come
from its source and its docs' source on GitHub (ports/rp2/machine_i2c.c and .h, machine_timer.c, machine_pin.c, machine_pwm.c,
extmod/machine_i2c.c, modframebuf.c, font_petme128_8x8.h, shared/runtime/mpirq.c, docs/rp2/quickref.rst, docs/library and
docs/reference), the Pico SDK's i2c.c and pico.h, and micropython-lib's ssd1306.py. The MCP9808's registers, flags, numbers and sum were
checked against Adafruit's two drivers on GitHub and Microchip's online data sheet through web search (0.0625 degrees and 250 ms at
power-up, about a quarter of a degree typical); the DRV8833's truth table and 2.7 to 10.8 V through TI's data sheet and Adafruit's guide
by search; the SG90's wires, 50 Hz and 4.8 V the same way; the Pico's 300 mA on 3V3 from copies of its data sheet. UK prices from
search results: a 0.96 inch SSD1306 module about £4 and an Adafruit MCP9808 board £4.80 (The Pi Hut), an Adafruit DRV8833 board £5.80,
an SG90-class servo about £5.
Not confirmed: what the MCP9808's reserved register 0 reads (0x001F here) and what it sends when more bytes are asked for than a register
holds (it repeats here); its conversion times other than 250 ms, so the lesson says only "much more quickly"; how MicroPython rounds a
tie when it formats a decimal, so the lessons use `round()` and the judging allows a tenth; the true ends of an SG90's travel, which vary
by source (0.5 to 2.4 ms, or 1 to 2 ms), so the lesson says the practice board's numbers are its own; how far a real Pico falls behind
when a timer's callback overruns; a small motor's stall current, so the lesson gives no figure.
Next: Level 3 (transistors and MOSFETs as switches, relays and never mains; capacitors and RC timing; voltage dividers and 5 V parts;
batteries and regulators; UART with a GPS's sentences, SPI in outline, addressable LEDs with `neopixel`; state machines). The practice
board will want a second serial device to talk to, a strip of addressable LEDs, and a load switched through a transistor. Worth knowing:
this Skulpt has no `struct` and no `int.from_bytes`, which UART and SPI code will reach for; interrupts fire only on the button's pin;
the display, servo and motor are judged through `deg`, `speed`, `px` and `near`.
## Terminal tasks work like a terminal (10 December 2026, now live)
Why: a learner on the Linux course said "the fact that it doesn't actually work like a terminal is a bit of a friction point for me. Like
having to enter the sequential commands one per line and then run to check the solution is odd." A task in the six terminal courses (Linux,
Networking, Ethical hacking, Git & GitHub, Routers and switches, IT support: sh, net, sec, git, rs, win) was an editor: every command on a
line of its own, then Run for a transcript and Check to be judged. No lesson's content has changed.

What it is now (Term, in src/app/11b-terminal.js): scrollback, then one line to type on after the machine's own prompt. Enter runs that one
command and shows what it did at once, then a fresh prompt. The prompt is the engine's, so it follows the machine: the folder after cd
(~/projects$, C:\Users\Sam\Documents>), the mode (Router(config-if)#), and whatever a command is waiting on: the > of a loop or a
here-document, a password (typed as dots, never shown, never recalled), a question that Enter alone answers. A cursor blinks after the
prompt; the phone keyboard's Enter key runs the command (as a key, as a line break on its way in, or as one that slipped into the text);
capitals, correction and spell checking are off; pasting is off in a task, with the same message, and allowed in the Playground and in open
projects as before (several lines run one after another). In the key row: the up and down keys recall earlier commands (the arrows do it on
a keyboard, and commands from before Start again are still there), ^C gives up a loop or here-document that isn't finished (Control and C
does too), then the course's symbols, with up to three ways to finish the word being typed (commands for the first word, names on the
screen after it; Tab takes the first, as in a real terminal). Start again puts the machine back as the task found it. A command that
fails gets the engine's tip under it, until the next command. A session stops at 200 lines (500 in the Playground) and says so.

How it works: the engines run a whole script from the start each time and are deterministic, so the session is kept as the list of lines
entered, which is exactly the script the editor used to hold. Each Enter runs the engine on all of it (K.session, in src/core/05-check.js)
and adds to the screen only what is new, which is also what a screen reader then hears (the scrollback is a polite live region; what is on
it when the terminal opens is not read out; the line has a label with the prompt in it). So there is one source of truth: the checker, the
carried stage (L.carry) and the kept project (S.proj) read the same text as before, and the script view shows the same content. An Enter
on a 200-line session takes the engines 1 to 7 ms here.
What each engine gained, all behind `live` in its run and nowhere else: sim-sh (run, and chunks, which now says when the last command is a
loop or here-document that the lines run out on, and can keep comment lines): the screen ends with the next prompt, an unfinished command is
shown and not run (`more` is how many lines of it there are), a typed comment is shown, and `err` is the last command's alone. Git (run and
heredoc): the same. sim-rs (run only): the screen ends with the prompt or the question waiting (`ask`, `hide` for a password, `blank` if
Enter answers it), and `err` is the last line's. sim-win (run only): the screen always ends with the prompt or the question, a restart or
shutdown that is counting down stays waiting (`pend`) where a script's end plays it, and `closed` says the window has gone (the terminal
then says that Start again opens a new one). One change is not behind `live`: in sim-rs's run a line that starts with ! is a note, shown
and not run, as the Routers Playground's own opening text has always said. It used to draw "Invalid input" in every mode, which in a
terminal was the first thing on the screen.

Checking: after each command the session is judged quietly with the task's own checker (K.checkCode, unchanged), once what the command
printed is on the screen. The moment it passes, the task completes as if Check had been pressed and passed: the same feedback, score, run
of right answers and Another way; the terminal stops taking commands. Check is still there: pressed before the task is right it gives the
same feedback and is a miss, as before; a command typed and not entered is entered first. A mistyped command on its own is never a miss.
From the second miss the feedback also points at Start again, since a session can't be edited. An open project's list fills in as the
commands go in, and the last tick finishes it; Check my project still says what to do next.
A task completes when the checker passes, which can be before the model answer's last line: about 65 of the 416 do, nearly always one
command early, where the last command only looks at the result (./count.sh notes.txt, crontab -l, a router's end). Every later stage of a
build still passes when the learner never types those lines (tried for all eleven such stages).

Where the editor stays, and why (s.asScript, worked out when the app starts, in 18-step-code.js): a `fix` (a broken script to mend, 58 of
them); a tidy-up with a line limit; a task whose model answer changes what it starts with instead of adding to it (a template to fill in,
a script that grows inside a here-document, a rewrite), because what has been entered in a terminal can't be edited; and an earlier stage
of the same build when a later stage will change a line it wrote, so that the later stage has one clean script to edit and not a session
with every slip in it. That is 63 of the 479 code tasks (Linux 29, Networking 21, Ethical hacking 13: the script builds of Levels 2 to 5,
two tidy-ups, the templates, and sc10l3#3, whose starter holds a `cat` that its answer leaves out). The other 416, the six open projects
and the Playground are terminals. A rebuild is a terminal unless its build was a script (33 of the 209 rebuilds). A task that writes a
new file with a here-document is a terminal task (30 of them): the lines go in at the > prompt as they do at a real one, and the script
view is one tap away for anyone who would rather edit. A starter whose last line is begun and not finished (sc4l4#4) waits on the
terminal's line, ready to be carried on.
The switch: Terminal | Script, at the head of the terminal and of the editor of any task that can be either, and in Settings ("Terminal, a
command at a time"). It is remembered (S.script, saved and merged like the other settings, kept by Reset). What was entered in one is the
script in the other; a line with no line break after it waits at the prompt. The script view is the old one in every respect.

On a phone: with the keyboard up the page is already in its typing layout (13-chrome.js), and the terminal's keys dock above the keyboard
like the editor's. The scrollback is given whatever height leaves the line being typed in view (Term's room, called by fit); on the
smallest screens the terminal's head steps aside too; long output scrolls inside the terminal; and the line doesn't move when more is
printed. What the machine prints keeps its columns and scrolls sideways, as the console does (v16; Git's wraps); a command that was typed
folds at the edge, as it did while being typed, so it is never cut short. A long prompt folds, and the typing carries on from where it
ends. Colours are the console's tokens, so light, dark and high contrast follow; the three text sizes are the app's zoom.
Two older faults turned up on the way and are put right for every course: with the keyboard up and a larger text size, the app was a
tenth or a fifth taller than the room above the keyboard, so Check sat behind it (the typing layout's height is now asked for unzoomed);
and a goal box that keeps its columns couldn't be scrolled from a keyboard (it is now somewhere Tab can land, like wide code, and so is
wide output in the terminal).

Decisions worth knowing: the prompt is exactly what the engine prints (~$, not sam@loop:~$), so learn cards and the terminal agree.
Learn cards are untouched: they are demonstrations, with Run. What is carried to the next stage, and kept as the project, is the whole
session, slips included, as a terminal's history would be. Nothing is focused when a task opens (on a phone that would raise the keyboard
over the question): a tap anywhere on the terminal goes to the line.
Tests: walk.py types each command of the model answer and presses Enter, and expects the task to complete by itself; in wrong mode it
enters a wrong command, presses Check, expects to be told, then carries on in the same session (no task needed Start again). The word
script walks the script view, and the suite walks every fifth lesson of the six courses that way. t_term.py is new. shot.py has the
shared way to answer a task that is a terminal, used by e2e_sets, e2e_opt and t_rebuild; layout.py and sweep.py look at the terminal's
states; t_help.py and t_back.py type into the terminal where their task is one.
Checked on the last build: every lesson of the six courses played in the terminal, right (286 of 286) and wrong (286 of 286, with 1,697
wrong answers tried), and both again in the script view, console clean each time; every ninth lesson of all 21 courses (127 of 127), and
the two strict-policy builds; t_term 94, t_help 23, t_editor 15, t_rebuild all 13 (209 builds rebuilt), t_project 24, t_yours 93, t_back 42,
t_can 42, t_blink 30, t_hello 54, t_wrap 6, e2e_sets 51, e2e_opt 27, pwa_test 35; layout clean at 320, 360 and 412 px; the accessibility
scan 0 problems; random tapping and old saved data clean; check-all, check-spell, check-new, check-rs, check-it, check-git, the cases
files and every node test of the engines clean. (t_blink.py borrows e2e_opt.py's lesson-solving script, so it fills in the shared
terminal helper too; look.py, the picture tool, enters a terminal task's answer through the terminal.)
Ideas not done: taking back the last command (a real terminal has none, but a phone might want it); finishing a path a folder at a time.
## After Version 59: How computers work, Level 3 (10 December 2026, now live)
Level 3, Intermediate: programming the machine properly. The learner arrives from Level 2 with a CPU of two registers, four flags and a
jump for every flag, and leaves able to walk lists and strings through a pointer, talk to a screen and a keyboard at memory addresses,
write subroutines on a stack, and say what an assembler's two passes do.
What went in: ext-cw3.js (units cw9 to cw12, 12 lessons, 89 steps): lists in memory (`DATA` with several numbers, `LOADI list` and
`STORE B`, the cell B points at with `LOAD (B)`, opcode 49 as the fourth way to find a number, counting from 0 as start plus position;
walking with a count, writing back with `STORE (B)`, running off the end and Heartbleed; build: the largest in a list, as each new largest,
the largest at the end, then where it was); text, the screen and the keyboard (strings as ASCII with a 0 at the end, Turbo Pascal's length
byte, characters in quotes and the new `JUMPGT` and `JUMPLE`, a string's length as end minus start; memory-mapped devices, `screen` at 255
and `keys` at 254, polling and status registers, a memory map with the RP2040's output register and x86's separate `in` and `out`; build:
capitals, as echo, everything shouted, then small letters only); the stack and subroutines (PUSH and POP, SP starting at 254 and pointing
at the top item, turning "stressed" round, swapping through the stack; CALL and RET, the return address on the stack, a missing `HALT`,
numbers in and answers out in A beside the x86-64 and Arm64 calling conventions, calls inside calls and Arm's link register, interrupts in
outline; build: showing a number, as one digit, two digits with a push, then any byte by splitting digits onto the stack); the assembler
(the listing as its work, the second byte of each kind of operand, what never reaches memory, directives beside NASM's `db` and GNU's
`.byte` and `.asciz`, disassembling bytes by hand; forward references, the two passes and `symbols`, mistakes found in each pass, a label as
a number, object files, the linker and the loader, and a fix task with three assembler errors; build: a bubble sort, as an `order`
subroutine, one pass, then the whole list). Instructive mistakes on cards marked oops: a `POP` with nothing pushed, a program that runs
on into its subroutine, and a misspelt label.
The syllabus puts the stack before input and output. Here strings and the devices come first (unit 10), so that a string has a screen to
go to, and interrupts follow the stack (unit 11), since an interrupt saves PC there. A string's length is a lesson's task, not a build.
ext-zzyours2.js: four more stages of A machine of your own, and four Try it for real cards (a pointer load in Compiler Explorer at -O1, the
memory-mapped screen and key of Easy 6502, a browser's call stack, and a NASM listing). figs.js: cw-pointer, cw-map, cw-stack, cw-passes.
back-overrides.json: three of the new tasks point at a better card than the matching chose (cw9l1#9, cw11l1#9, cw12l2#9).
Engine (sim-cw.js). Only a program that uses something of Level 3's is run the Level 3 way (P.l3), so Levels 1 and 2 run as they did:
`(B)` after LOAD, STORE, ADD, SUB, AND, OR, XOR and CMP, 48 more than the cell form (49 to 60); `DATA` with several numbers (commas or
spaces) and strings in double or single quotes (ASCII only, one byte a character; the 0 is the learner's to add), its label naming the
first byte, the listing showing the whole row, and the memory list showing a row as `3, 9, 4, 7` and a string as `"Hi", 0`; a character in
quotes as a number in an instruction (`CMPI "a"`); JUMPLE 72 and JUMPGT 73 (signed, like JUMPLT and JUMPGE); PUSH 128, POP 129, CALL 130
and RET 131, with SP from 254 (full descending, as on x86 and Arm), POP setting Z and N as LOAD does, and messages for a POP or RET with
nothing on the stack and for a stack that grows down into the program; `screen` (255) and `keys` (254), names unless the program has
labels of its own called that, with `typed "..."` for what was typed (in the setup or the program); `symbols`, the symbol table. A # in
quotes isn't a note. The trace has an SP column when the stack is used; the step viewer shows SP and rows; the output is the screen and
what OUT printed, in order. The opcodes from 48 up and from 72 are instructions only in a Level 3 program, so a Level 2 program that stores
49 over itself still stops as it did. Judging: a row of cells is judged whole (`cells: ['list']`), alt can give a row a list or a string
(`{ list: [5, 2, 9] }`, `{ msg: 'Hi' }`, which gets its 0) and say what was typed (`{ typed: 'abc' }`), a learner's row too short for
the checks says so, what was shown on the screen is judged beside what was printed, and `bytes` gives the bytes a disassembly task must
assemble to. INS in sim-cw.js says what's still free.
Level 1 and Level 2 are untouched, checked rather than assumed: 276 pieces of their text (every example, model answer, starter and case)
and changed copies of each, 13,028 runs and 3,570 checks, gave the same screen, error, drawing, steps, cells and verdict in the base
commit's engine and this one wherever the old engine ran them. Of 1,841 texts the old engine refused, the 105 that now behave differently
are all `DATA` lines with two numbers, which are now rows.
App: the new words and strings in quotes coloured (01-languages.js), keys for `(`, `)` and `"` on the workbench's row (10-editor.js), and
no Step through it for a program the assembler refused (17-steps.js, beside the TypeScript type error): there's nothing to step through.
check-cw.js takes fix tasks as well as code tasks.
Checked on the web on 10 December 2026: the RP2040's SIO block at `0xd0000000`, with its output register at `0xd0000010` (from register
listings and the Rust register crate, not the datasheet itself); Kathleen Booth credited with the first assembly language, described in
1947 for the ARC2 at Birkbeck in London; Easy 6502 by Nick Morgan, free and in a browser, with its screen at `$200` to `$5ff`, one byte a
dot, and the last key's code at `$ff`. Run here: NASM 2.16’s listing (`-l`), with addresses and bytes beside each line, `db "Hi", 0` as
48 69 00, and a data address shown as `[00000000]` for the linker; gcc 13 on x86-64 at `-O0`, with the argument in `edi`, `call`, the
answer in `eax` and `ret`; and at `-O1`, a pointer loop as `movzx edx, BYTE PTR [rdi]` and `add rdi, 1`.
Not confirmed: docs.micropython.org and skilldrick.github.io couldn't be opened from this workspace, so Easy 6502's memory map rests on
search results, and that colour 1 is white (in the real card) is from memory. From general knowledge: the address syntax of x86, Arm
and the 68000; Heartbleed's 64 kilobytes; Turbo Pascal's length byte; the 16550's status register; the System V and Arm64 calling
conventions beyond what gcc showed; Arm's link register; `iret` and `RTI`; the browsers' call stack panes; GNU's `.byte` and `.asciz`,
NASM's `equ`; C's `toupper` in the "C" locale; Python's `max()` giving the first; `objdump -d`. A card about poking the Pico's
registers with MicroPython's `mem32` was left out, because MicroPython's own documentation couldn't be read.
Checks: t_cw3.js (159 tests) beside t_cw.js (177) and t_cw2.js (180), both unchanged; check-cw.js (273 steps, 83 examples, 62 tasks, and
181 other answers in cwcases.json, 49 of them new: 12 right and 37 wrong); check-all, check-spell, check-choice, check-blink and check-new
clean. The 12 new lessons walked right, and wrong (72 wrong answers), and Levels 1 and 2's 26 walked right and wrong (154), console clean;
layout.py clean at 320 px, and every step of the new lessons clean at 320, 360 and 412 px, with examples run, a wrong answer's feedback and
the model answer passing in the app; sweep.py axe 0 problems, and axe on every step of the new lessons, dark and light, 0 problems once
the traced CALL example kept its number in a cell, so that its trace fits a phone (a trace with B and SP both is 41 characters, and
scrolls).
Next: Level 4 (cw13 to cw16), from the code people write down to the machine. The compiler lessons have what they need: JUMPLE and JUMPGT
for every `if`, `(B)` for arrays and pointers, and CALL, RET and the stack for functions. Local variables want a way to reach into the
stack, such as `LOAD (SP+2)`, and saving B in a function wants `PUSH B` and `POP B` (160 and 161, by the rule that B adds 32); opcodes from
132 are free. UTF-8 can use `DATA` strings and the screen, which shows a byte it can't draw as a replacement character. A system call can
be shown as a CALL to a fixed address that the program doesn't own.

## Electronics, Level 3 (10 and 11 December 2026, now live)
Units el9 to el12, Intermediate: the parts round the Pico, on the same practice board.
What went in: ext-el3.js (12 lessons, 98 steps, 27 tasks). Switching bigger things: an NPN transistor as a low-side switch (collector,
base and emitter, gain from the data sheet, three times the base current for fully on, the base resistor from 2.6 V, rounding down,
where a pin's 4 mA runs out), an N-channel MOSFET (gate, drain and source, 220 Ω to the gate and 10 kΩ to ground, on-resistance at
2.5 V and what "logic level" can mean, the heat as I² × R), PWM through it, relays (coil and contacts, COM, NO and NC, isolation, a
70 Ω coil's 71 mA, the transistor and flyback diode on relay boards, never PWM), never mains (the rating on a relay board is about
its contacts, not about you; 12 V or less here; a certified smart plug and an electrician for the wall), and hysteresis, two
thresholds so that nothing chatters; build: a stair light (a press, a fade, and a press that starts it again, by the clock). Volts
and capacitors: dividers (`Vin × R2 ÷ (R1 + R2)`, measuring more than 3.3 V, the Pico's own divider of three on VSYS read by
`ADC(29)`, and why the W boards differ), 5 V parts beside 3.3 V pins (an HC-SR04's echo through 1 kΩ and 2 kΩ, level shifters),
capacitors (µF and nF, electrolytics have a right way round, 100 nF beside a chip), the time constant `τ = R × C` with 63% and five
of them, filling, timing and emptying one on the board, and smoothing PWM into a steady voltage; build: a capacitor meter (time it,
size it, show it on the display). More ways to talk: UART (TX to RX each way and a shared ground, the baud rate, one partner), a
loopback wire, a GPS's NMEA sentences (`$GPRMC` and `$GPGGA`, a fix, `decode()`, `strip()` and `split(",")`, degrees and minutes),
lines in pieces with no `timeout`, nonsense and `UnicodeError` at the wrong speed, SPI in outline; addressable LEDs with MicroPython's
`neopixel` (24 bits each, passed along the strip, `(r, g, b)`, nothing until `write()`, `fill()`, a bar for a reading, 60 mA at full
white and 20 in everyday use by Adafruit's reckoning, 5 V and a level shifter such as the 74AHCT125); build: a speedometer (a GPS's
knots, in miles an hour, in lights). A gadget on its own: batteries into VSYS (pin 39, about 1.8 to 5.5 V, three AA cells or one
lithium cell, a Schottky diode with USB), linear and switching regulators (the heat a linear one makes, the Pico's buck-boost),
capacity and hours with a fifth kept back, an average current, a battery watched through `ADC(29)`; state machines (one `state`
variable, events and what each state does, a table of next states, a state that ends by itself, a crossing); build: a bike light
(two states, then `FLASH`, then a `LOW` state when the battery falls). Two `oops` cards (lines in pieces, the wrong speed). Diagrams
el-npn, el-mosfet, el-relay, el-divider, el-rc, el-uart and el-states. Four project stages and four "Try it for real" cards in
ext-zzyours2.js.
Engine (src/core/12-micropython.js): the practice board gains a third row of parts and a strip. A 12 V lamp through a MOSFET on GP21,
a pin like any other with a name of its own. A capacitor (100 µF unless a step's `cap` says) charged through 10 kΩ from GP20 and read
on GP28: an output drives it towards 3.3 V or 0, PWM towards its average, a pull resistor through another 50 kΩ, and an input holds
it, each by `e^(-t/RC)` exactly. VSYS on ADC channel 3 through the divider of three (4.8 V on USB, or the step's `vsys` battery).
`machine.UART` as the rp2 port has it (ports/rp2/machine_uart.c, extmod/machine_uart.c, py/stream.c): two UARTs, the pins each can
use ("bad TX pin", "bad RX pin", "UART(2) doesn't exist"), 115200 unless told, 256 bytes of buffer and the chip's 32-byte FIFO
behind them, bytes that arrive with no room lost, `timeout` for the first character of a read and `timeout_char` (at least
13000 ÷ baud + 1 ms) between characters, each wait ending when the millisecond count goes past it, `readline()` one byte at a time
with `timeout` for each (so with none it gives up as soon as it catches up), `read()` as MicroPython's readall, `read(n)`,
`readinto`, `readchar`, `write`, `writechar`, `any`, `flush`, `txdone`, `deinit` and the repr. A GPS on UART0 (GP0 and GP1) sends
RMC and GGA at 9600 baud, half a second into every second, with checksums, from Greenwich heading north-east at the speed the step
scripts (`gps: { fix, speed }`; a fix at 3 s and a rider speeding up to 13.5 knots unless told). A wire from GP8 to GP9 brings UART1's
own bytes back, each arriving when its 10 bits have gone. At the wrong speed each character arrives as one wrong byte, with line ends
kept, and `decode()` stops with MicroPython's `UnicodeError`. `machine.bitstream`, and MicroPython's `neopixel.py` from
micropython-lib run as it is (MIT, its notice beside it): a strip of eight on GP22 takes three bytes each, green first, while GP22 is
an output. New messages and tips: "Nothing reached the strip … call `np.write()`", "pixel 2 of the strip should be blue (0, 0, 40),
but yours is green (0, 40, 0)", the capacitor's pin "at 50% duty", the strip changed over 300 times, and tips for the UART's errors,
`None` from a read, and the imports. The board draws the lamp glowing, the capacitor filling with its voltage, the GPS with a light
that blinks once it has a fix, a battery when a step scripts one, and the strip in its colours; each has a row in the timeline (the
strip as eight thin lanes), words for screen readers, and a part in EL.view (pixel, cap, vsys, fix). The new rows are drawn only once a
program uses one, so Levels 1 and 2 draw, say and judge exactly as before (check-el.js --show prints the same for all 201 of their
steps, and a hash of every drawing, timeline and goal box of their examples and model answers is unchanged).
The practice board's simplifications, each said in a lesson: asking a UART how much is waiting takes 1 ms, as reading a pin does;
the GPS sends only two kinds of sentence and ignores what it's sent; the capacitor sees PWM as its average; writing to the strip takes
no time.
App, kept small: the editor's words (`UART(`, `NeoPixel(`, `readline()` and so on), two more names coloured as built in, the
Playground's start text names the new parts and it has two more examples (a rainbow, the GPS), and the new parts' styles are under
the Electronics line at the end of style.css. The tip for a failed `machine` import now names `UART` too, and src/README.md's row
for the engine says what Level 3 added. ADC channel 3 used to read a fixed 33000, which no lesson or test read; it now reads VSYS.
Checks: t_el3.js (82 tests) beside t_el.js (91) and t_el2.js (143), all passing, the older two unchanged; check-el.js (299 steps, 78 tasks, 193
other answers in elcases.json, 58 of them new); check-all, check-spell, check-choice and check-blink clean. Walked: the 12 new lessons right, and
wrong (74 wrong answers), console clean, and Levels 1 and 2 right (26 lessons, the project and Now for real included). Layout clean at
320 px (layout.py, 1077 screens, and its search run on all 197 screens of the new lessons' steps, feedback and second misses);
accessibility 0 problems (sweep.py axe, and the same scan on every card, board and goal box of the new lessons, in both themes, 196
screens).
Checked on 10 December 2026. docs.micropython.org and the makers' sites couldn't be fetched here, so MicroPython's facts come from its
source and docs' source on GitHub (ports/rp2/machine_uart.c, extmod/machine_uart.c, py/stream.c, py/objstr.c, ports/rp2/boards/
manifest.py, docs/rp2/quickref.rst, docs/library/machine.rst, neopixel.rst and machine.UART.rst) and micropython-lib's neopixel.py.
Through web search: the BC337's gain of 100 to 630 and 800 mA; the AO3400A's 48 mΩ at 2.5 V (and 32 mΩ at 4.5 V); the SRD-05VDC's
70 Ω coil and 360 mW; the RP2040's 4 mA default drive and 50 mA for all pins together; VSYS/3 on GP29 and the W boards' shared pin;
VSYS's 1.8 to 5.5 V and the diode from VBUS; a bare Pico at about 20 mA in MicroPython (Jeff Geerling's measurement); an alkaline
AA's 2,900 mAh at 25 mA (Energizer); the HC-SR04's 5 V echo; the WS2812B's input threshold (0.7 × VDD in older data sheets, 0.55 in
newer ones), Adafruit's 60 mA and 20 mA, and their 74AHCT125 advice; the NEO-6M's 9600 baud, 1 Hz and its six default sentences; a
NeoPixel Stick of eight at £5.40 (The Pi Hut).
Not confirmed: the Pico's own regulator by part number (the lesson calls it a buck-boost, which Raspberry Pi's Pico W data sheet does),
so it isn't named; how long a NEO-6M takes to find its first fix (the card says a minute or two); a typical gate resistor and
pull-down (220 Ω and 10 kΩ are common practice, and the lesson says "about"); the exact garbage a UART reads at the wrong speed (the
practice board's is its own, and the lesson says so).
Next: Level 4 (the Pico W and Pico 2 W on Wi-Fi with `network.WLAN`, fetching a page and serving one, MQTT in outline; files on the
Pico, logging to CSV, `main.py` and `boot.py`; `RTC` and NTP; `lightsleep` and `deepsleep` with the battery sums from el12l1).
Worth knowing: the board has no network and no file system yet, and only sleeps and reads move its clock, so a pretend `network` and
a small file store will be the next engine work; the GPS, the capacitor and the battery are ready to log from; there is still no `struct`.
## After Version 59: How computers work, Level 4 (11 December 2026, now live)
Level 4, Advanced: from the code people write down to the machine. The learner arrives from Level 3 with pointers, strings, devices,
a stack with subroutines and an assembler's two passes, and leaves having compiled expressions, ifs, loops and recursive functions by
hand, met floating point and UTF-8 bit by bit, run programs as a user under a kernel, translated a virtual address, and read a file
from a tiny disk by following its chain of blocks.
What went in: ext-cw4.js (units cw13 to cw16, 12 lessons, 91 steps): from code to instructions (a compiler's job beside gcc's own
output, variables as cells, numbers in the code as immediates, a bracket kept in B and Java's and WebAssembly's stacks, SHL and SHR for
multiplying and dividing by powers of 2, and `sal eax, 3` from gcc; an if as a jump over its body on the opposite test, else with two
jumps, while as a jump back, gcc's test at the bottom of a loop, for as a while; build: a function and its frame, with (SP) and (SP+1),
an oops card for a frame left on the stack, then tri by recursion, Fibonacci with two calls, and a caller's B kept with PUSH B and POP B,
callee-saved as rbx is); real numbers and text (binary places below 1, fractions that never end, floating point on eight lights as E5M2
with its bias, the gap round 0.1, IEEE 754's float and double, 0.1 + 0.2 in Python and JavaScript, math.isclose and decimal; code
points, UTF-8's four patterns, the screen reading UTF-8, finding where a character starts, a character cut short, mojibake from
Windows-1252, Python's len against JavaScript's length; build: UTF-8 by hand, as two bytes, one or two, then a whole string of code
points); the operating system (what it's for, the kernel, user mode and rings 0 and 3 as an oops card, a system call with syscall and
svc, exit and its status with echo $?, Linux's numbers on x86-64 and Arm64, strace's write line, reading keys; processes, the
scheduler's context switch, virtual memory, page and offset, page faults, segmentation faults and the TLB, with a task that translates
an address through a page table; build: a program for an operating system, as a write, a read, then an exit status of 1 when nothing
was typed); storage (hard disks, SSDs with pages, erase blocks, wear and TRIM, sectors and 4 KiB blocks, Size on disk, rough times
scaled to a second, and a task that rounds up without overflowing; file systems by name, inodes, ls -i and stat, hard links, FAT's
chain, bitmaps of free space, deleting and recovery, journals, and a task that counts free blocks with SHR and C; build: reading a
file, as one block through a subroutine, the whole chain, then exactly the file's size).
The syllabus's order is kept. Functions with locals and recursion were added to the compiler unit, since they're where a compiler's
stack frames show, as the Level 3 entry suggested. Processes and virtual memory share a lesson; the operating system's build is a
program that uses system calls, and address translation is a lesson's task.
ext-zzyours2.js: four more stages of A machine of your own (compile it by hand, your name in UTF-8, as a user program, a file of your
own), and four Try it for real cards (the same C at -O0 and -O2 in Compiler Explorer, floats and UTF-8 in Python, strace and $?, and
a file's inode with ls -i and stat, or Size on disk on Windows). figs.js: cw-frame, cw-float, cw-utf8, cw-pages, cw-fat.
back-overrides.json: three of the new tasks point at a better card than the matching chose (cw13l1#9, cw14l2#10, cw16l2#8).
Engine (sim-cw.js). Only a program that uses something of Level 4's is run the Level 4 way (P.l4, which also makes it a Level 3
program): SHL 132 and SHR 133 (1 to 7 places, zeros in, C the last bit out, Z and N from the answer, V left alone); (SP) and (SP+n)
after LOAD, STORE, ADD, SUB, AND, OR, XOR and CMP, 192 more than the cell form, with the low four bits saying what to do as below 64;
PUSH B 160 and POP B 161; SYS 134 with 0 (read up to A keys to the address in B), 1 (write A bytes from the address in B) and 60 (exit
with the status in A), Linux's x86-64 numbers, read and write leaving their count in A and setting Z and N by it, and any other
number refused by the assembler; `user` on a line of its own, which refuses HALT and the screen and keys (OUT still works); strings in
DATA and typed beyond ASCII stored in UTF-8, the memory list showing them as text, and a character in an instruction still one byte;
the screen of a Level 4 program reads UTF-8 a byte at a time, with U+FFFD for a byte that can't start a character or a character cut
short. The output ends with "It exited with status n." after SYS 60, and a check compares exit statuses as it compares what was
printed. A string in alt is stored in UTF-8 (ASCII is unchanged). Circuits: `float` reads a group of eight lights as an E5M2 float
(sign, five exponent bits with a bias of 15, two mantissa bits, IEEE 754's rules for zero, subnormals, infinity and NaN), in the
lights' text, the table, the checker's messages and the drawing, which labels sign, exponent and mantissa and works the number out in
its caption. INS in sim-cw.js says what's still free.
Levels 1 to 3 are untouched, checked rather than assumed: 405 pieces of their text (every example, model answer, starter, question's
code and case) and 60 changed copies of each, 98,820 runs and 18,483 checks, gave the same screen, error, drawing, steps, cells,
display and verdict in the base commit's engine and this one wherever the old engine ran them (44,912 runs). Of the runs on text the old
engine refused, 10,060 now behave differently, all through Level 4's words (SHL, SYS, PUSH B, `user`, `float`, characters beyond
ASCII) or a circuit's message that now names a line as an instruction for the CPU. A Level 3 program that stores 195 and 169 to the
screen still shows two replacement characters, as it did. Two tests in t_cw3.js said that `DATA "café"` and `POP B` were refused,
which Level 4 exists to change: they now test what is still refused (`CMPI "é"`, with its new message, and `POP x`).
App: SHL, SHR and SYS coloured, with user, float and SP as the workbench's own words (01-languages.js), and a + key on the workbench's
row (10-editor.js), for (SP+1).
Checked on the web on 11 December 2026: E5M2 and E4M3 from the 8-bit floating point work of NVIDIA, Arm and Intel (OCP's OFP8), with
E5M2's bias of 15, IEEE 754's rules for infinity and NaN, and 57,344 as its largest number. Run here: gcc 13 on x86-64, with
`x = a + b - 1` as `add eax, edx` and `sub eax, 1`, `w * 8` as `sal eax, 3` and `w / 4` as `shr eax, 2` for unsigned numbers, a
signed division with its extra step, `if (t < 0)` as `cmp` and `jns`, a while loop's test at the bottom at -O0 (`jmp`, then `jg` back),
locals at negative offsets from rbp, and tri turned into a loop with no call at -O2; Python's `0.1 + 0.2`, `(0.1).hex()`,
`Decimal(0.1)`, `math.isclose`, `"café".encode()`, the bytes of €, 😀 and naïve, and `cp1252` giving cafÃ©; node's `0.1 + 0.2`,
`1 / 0` and `0 / 0`; Linux's own headers for read 0, write 1 and exit 60 on x86-64, 63, 64 and 93 in the generic table that 64-bit Arm
uses, and ENOSYS as 38; `strace echo hi` printing `write(1, "hi\n", 3) = 3`; a 4096-byte page; mke2fs's 4096-byte blocks; and `stat`
and `ls -i` on a 3-byte file (8 blocks of 512 bytes).
Not confirmed: developer.arm.com and opencompute.org couldn't be opened from this workspace, so the FP8 facts rest on search results
(NVIDIA's blog, AMD's ROCm pages, the arXiv paper "FP8 Formats for Deep Learning"), not the specification itself. From general
knowledge: x86's rings 0 and 3, `svc` on Arm, HLT refused in user mode, the System V ABI's rbx, the TLB, segmentation faults; JVM
bytecode and WebAssembly as stack machines; hard disk speeds of 5,400 and 7,200 turns a minute, SSD and disk latencies, flash pages,
erase blocks, wear and TRIM, Advanced Format's 4,096-byte sectors; Windows' Size on disk; NTFS, APFS, ext4, FAT32 and exFAT, inodes,
hard links, FAT's end-of-chain marks and clusters, bitmaps, journals; Windows-1252, mojibake, Unicode's count of characters; popcnt.
Checks: t_cw4.js (112 tests) beside t_cw.js (177), t_cw2.js (180) and t_cw3.js (159, two of them changed as above); check-cw.js (364
steps, 106 examples, 82 tasks, and 249 other answers in cwcases.json, 68 of them new: 17 right and 51 wrong); check-all, check-spell,
check-choice, check-blink and check-new clean. The 12 new lessons walked right, and wrong (67 wrong answers), and Levels 1 to 3's 38
walked right, console clean; layout.py clean at 320 px (1,113 screens), and every step of the new lessons clean at 320, 360 and 412 px
in a wrong walk with layout.py's check before each press of the footer button (examples run, a wrong answer's feedback, the model
answer passing); sweep.py axe 0 problems.
Next: Level 5 (cw17 to cw20), why modern computers are fast. The workbench could count clock ticks per instruction (a load from
memory costing more than one from a register), so that a pipeline, a taken branch and a cache can be measured on programs the
learner already has: the bubble sort, Fibonacci and the file reader. A small cache in front of memory, shown in the trace as hits and
misses, would let the order of accesses be counted. Opcodes 135 to 159, 162 to 191 and 208 up are free.
## After Version 59: IT support, Level 2 (11 December 2026, now live)
Level 2, Improver: PowerShell, on the same practice PC. The learner arrives knowing Command Prompt, and leaves able to tell the two apart
at a glance, use cmdlets that hand objects down a pipeline, and look after the PC, the network, shared folders and printers from
PowerShell, with a first script.
What went in: ext-it2.js (units it5 to it8, 12 lessons, 89 steps): PowerShell itself (a second command line, `powershell` and `exit`,
the `PS` prompt, cmdlets as a verb and a noun, `Get-Command -Noun`, `Get-Help` and Update-Help, the red text and how to read it; objects
rather than text, `Format-List`, `Select-Object` and `-First`, `Where-Object` in its short form and in braces with `$_`, `-like` and
`-and`, `Sort-Object -Descending`, `Format-Table -AutoSize` and formatting last; build: a services report); the PC (`Get-Process` beside
`tasklist`, `Responding` and `$false`, `Stop-Process` ending a program at once and its names without `.exe`, `-Name` against a bare word
taken as an Id, `Restart-Service` from an administrator's PowerShell; `Get-ComputerInfo -Property` and `Os*`, four properties as a table
and more as a list, `Get-CimInstance Win32_OperatingSystem` and `LastBootUpTime`, `Get-Volume`, `1GB` and `[math]::Round`; build: the
slow PC again, ending with `Restart-Computer`); the network (`Get-NetIPConfiguration`, `Get-NetAdapter`'s Up, Disconnected and Disabled,
an adapter switched off in Windows and `Enable-NetAdapter`, `Clear-DnsClientCache`; `Test-Connection`, `-Count`, `-Quiet` and 5.1's
"Error due to lack of resources" for a timeout, `Test-NetConnection -Port` with 445 and 3389, `Resolve-DnsName` and `-Server`; build:
the PC that fell off the network); shared folders and printers, and a first script (UNC paths, `net use` and its system errors 67, 53
and 5, `New-PSDrive -Persist`, `Get-SmbMapping`, `Get-Printer`, `Get-PrintJob` and `Remove-PrintJob`; variables and lists, `foreach`
with `>>` until the closing brace, `if` and `else` on one line, `Write-Host`, a script written with `Set-Content` and a here-string,
`.\`, the execution policy (Restricted on Windows 11, RemoteSigned for the current user, and the question whose default is No); build:
a morning check script, from a loop at the prompt to `.\morning.ps1`).
ext-zzyours2.js: four more stages of A support kit of your own (services.txt with `>` and `>>`, health from PowerShell, the network
check again, and support.ps1), and four Try it for real cards (PowerShell in Terminal on your own PC, your own boot time and disk,
testing your own network, a script of your own and `Get-ExecutionPolicy -List`). figs.js: it-pipe (objects down a pipeline) and it-unc
(the parts of a UNC path, and a drive letter for it).
Engine (sim-win.js, the part headed "PowerShell"). Windows PowerShell 5.1 runs in the same window: `powershell` starts it (with its
banner) and `exit` comes back, `cmd` the other way round, and a step's `@ps` opens the window as PowerShell; `pwsh` isn't installed on
OFFICE-PC14. The prompt is `PS C:\Users\Sam> ` (an administrator's in system32), with no blank line before it; a command with a brace,
bracket or quote open, a here-string, or a pipe at the end carries on at `>> `, and runs when it's complete. A line is parsed into
statements (pipelines, `$x = ...`, `foreach`, `if`/`elseif`/`else`, `>` and `>>`), with expressions (strings that fill in `$x` and
`$(...)`, `$env:`, numbers with KB to TB, arithmetic, `-eq` to `-notin` with 5.1's rules, `-and`, `-not`, members, `[math]::Round`,
hash tables for calculated properties). Cmdlets hand on objects with PowerShell's properties: services, processes, CIM records,
volumes, adapters, ping replies, DNS records, drives, SMB mappings, printers and print jobs, files. Out-Default lays out a type's own
view (Get-Service's 8, 18 and 38 columns with "...", Get-Process's eight, Get-PSDrive's, Test-Connection's, and others), anything else
as a table sized to fit when it has four properties or fewer (numbers, enums and true or false on the right) or as a list, with 5.1's
blank lines; Format-Table and Format-List do the same on request and leave text. Errors are 5.1's: the message wrapped at 119 columns,
`At line:N char:M`, the line with ~~~ under the command, CategoryInfo and FullyQualifiedErrorId, then a blank line; a parse error, a
script's error (`At C:\...\x.ps1:2 char:1`), and the suggestion for a script typed without `.\`. Questions (Set-ExecutionPolicy,
Disable-NetAdapter, Stop-Process on a service's process) take the next line, Enter alone takes the default, and anything else asks again.
Programs such as ipconfig and net run as in Command Prompt and come back as lines of text. New in both shells: `net use` (lists,
maps, `*`, `/delete`, and system errors 5, 53, 67 and 85), the file server's shares (Shared, Scans, and Accounts, which Sam may not
open), mapped drives in `dir` and `type`, `S:` to change drive, and "CMD does not support UNC paths as current directories". Six
services that stay stopped until asked for (BITS, Fax, RemoteRegistry, TermService, W32Time, WinRM), which Command Prompt's lists of
running services don't show, and a restart leaves stopped. New set-up: `@ps`, `@nic off`, `@map X \\server\share`, `@policy NAME`.
Judging also compares which shell the window ends in, the adapter, mapped drives (made either way) and the execution policy, and a
PowerShell task's messages name PowerShell's cmdlets. App: the key row gains `$ { } ( ) ' ,`, the words PowerShell's cmdlets and
parameters, the colouring cmdlets, `$variables`, single quotes and `#` comments (01-languages.js), and the Playground an idea in PowerShell.
Level 1 is untouched, checked rather than assumed: every Level 1 example, model answer (and every first part of one, as the terminal runs
it), starter, case and open project, and 300 single commands in ten set-ups, give the same screen, live screen, error, outputs, verdict,
goal, help and end state in the base commit's engine and this one. Only five commands differ, all on purpose: `powershell`, `pwsh`
(now "is not recognized", as on a PC without PowerShell 7), `net use`, a drive letter alone, and `cd` to a UNC path.
Checked on the web on 11 December 2026, in Microsoft's PowerShell-Docs (5.1 reference): Get-Service's columns and "..." (Ser..., WS-Manag...),
the four-properties rule, Get-Process's 5.1 columns, Test-Connection's default of 4 and its 5.1 columns, Get-PSDrive's columns, Get-Command's,
Get-ExecutionPolicy -List's, `-AutoSize`, the synopses Get-Help shows, Stop-Process using Process.Kill and printing nothing, Restart-Service
and Set-Content printing nothing, Stop-Process's Id at position 0, `1GB`, the execution policies (Restricted for Windows clients,
RemoteSigned, scopes), Update-Help needing an administrator, `.\` for a script in the current folder, and New-PSDrive -Persist making a
mapped drive that File Explorer and net use see. From searches: "Error due to lack of resources" as 5.1's word for a timed-out ping,
"WARNING: TCP connect to (8.8.8.8 : 30120) failed" with PingSucceeded and TcpTestSucceeded, Resolve-DnsName's columns, and the phrase
"running scripts is disabled on this system ... https:/go.microsoft.com/fwlink/?LinkID=135170" with its single slash. PowerShell's own
source on GitHub for how tables are sized, aligned and cut. Error wrapping at 119 columns matches two remembered errors exactly.
Not confirmed (learn.microsoft.com and the Windows module docs couldn't be opened from this workspace, so these are from memory): the
exact blank lines 5.1 puts round tables and lists, the default views of Get-NetAdapter, Get-NetIPConfiguration (and its Disconnected
form), Get-Volume (Windows 10 and later), Get-SmbMapping, Get-Printer and Get-PrintJob, Test-NetConnection's other warnings, the wording
of the Execution Policy Change question, the banner's copyright line, the CategoryInfo of errors from the Windows modules, and the print
jobs' JobStatus words. PowerShell 7 is described but not run: OFFICE-PC14 has only the Windows PowerShell that comes with Windows 11,
and the first lesson says that 7 can be installed beside it, as `pwsh`. 7's Test-Connection and error view differ from 5.1's.
Checks: t_it2.js (179 tests) beside t_it.js (190, unchanged); check-it.js (199 steps, 39 tasks, and 106 other answers in itcases.json,
36 of them new: 15 right and 21 wrong); check-all, check-spell, check-choice and check-blink clean. Walked: the 12 new lessons right and
wrong (63 wrong answers) in the terminal and in the script view, and Level 1's 14 right and wrong (76) in both, console clean; t_term.py
112 (18 new: PowerShell's prompt, >> and ^C, a question Enter answers, a cmdlet's red text with its tip, exit, completions, a build);
layout.py clean at 320 px; sweep.py axe 0 problems.
Next: Level 3 (it9 to it12), looking after Windows. The engine has what it needs to start: PowerShell for `Get-ScheduledTask` and
`Get-WinEvent` (objects with a default table each), `icacls` and `reg query` in Command Prompt, the file server's shares for share and
NTFS permissions (Accounts is already refused to Sam), and `@policy` for a PC whose policy is set by Group Policy (`gpresult /r`).
## After Version 59: Routers and switches, Level 2 (11 December 2026, now live)
Level 2, Improver: one network out of several devices. The learner arrives from Level 1 with modes, interfaces, VLANs on one switch,
passwords and SSH set up, and leaves able to join switches with trunks, route between VLANs and to other networks, hand out addresses,
and work on every device from one console.
What went in: ext-rs2.js (units rs5 to rs8, 12 lessons, 88 steps, 20 tasks): trunks between switches (two switches cabled g0/2 to g0/2,
a VLAN that can't cross an ordinary port, 802.1Q tags, switchport mode trunk, the far end left as it came agreeing by DTP and showing
`auto`, show interfaces trunk and its four blocks, a trunk missing from show vlan brief; the native VLAN, a mismatch and what spanning
tree and CDP say about it, switchport trunk allowed vlan, a list that replaces the list and `add`; build: a second switch, matched to
the first); routing between networks (a router on a stick: subinterfaces, encapsulation dot1Q before the address, the switch's port to
a router set as a trunk because a router doesn't bargain, a ping across VLANs; a second router on a /30 link, ip route and its next hop,
[1/0], the way back, a default route and the gateway of last resort, the closest match; build: an office's VLANs and a link to an
internet provider, where the provider answers the router and, NAT aside, not a PC); addresses handed out (APIPA when nobody answers,
ip dhcp excluded-address, a pool with network, default-router and dns-server, ipconfig /renew, show ip dhcp binding and its client ID,
the ping before a lease; ip helper-address to a server on R2, how the relay's address picks the pool, and no answer without a route
back; build: a pool for each VLAN of the router on a stick, with eight-hour leases for guests); from device to device (ssh -l admin
192.168.1.2 from R1's console, the password unseen, the other device's banner and prompt, exit and the closed connection, enable asking
the far device's own secret, `% No password set` over a vty, log messages that stay at the console unless `terminal monitor`, reading
the prompt before a reload; CDP and its columns, a long Device ID on a line of its own, detail with each neighbour's address, LLDP off
until lldp run at both ends, no cdp enable on a port that faces outsiders; build: find two switches with CDP, log in to each, turn on
LLDP everywhere and come back). Oops cards: a native VLAN mismatch, a replaced allowed list, an address before its VLAN, DHCP with no
server, a relay with no way back, enable with no secret. Diagrams rs-trunk, rs-stick, rs-routes, rs-relay and rs-hop. Four stages of A
router of your own, and four Try it for real cards (Packet Tracer's 2960s and 2911, a PC's Desktop, IP Configuration, and a map drawn
from show cdp neighbors detail on a network you're allowed to look after).
Engine (sim-rs.js). Set-up directions @router, @switch, @pc (an address, or dhcp), @cable and @ip, and @dhcp for PCs that ask for their
addresses. Frames carry their tags: each switch port says what it puts on the wire and what it takes in (access, trunk, native VLAN,
allowed list, and dynamic auto becoming a trunk opposite a switch port set as one unless it has switchport nonegotiate), routers take
frames by their subinterface's tag, and a native VLAN mismatch between two trunks has spanning tree block both VLANs on that link, with
%SPANTREE-2-BLOCK_PVID_LOCAL and _PEER, CDP's %CDP-4-NATIVE_VLAN_MISMATCH, and UNBLOCK_CONSIST_PORT when the ends agree again. A switch's
MAC table now holds what it would really have heard: every PC in each VLAN it carries (PCs are never quiet), and routers and other
switches once they've sent something, on the port they're heard by. Subinterfaces (config-subif), encapsulation dot1Q [native], the
802.1Q address error and the same-VID error, in show ip interface brief, show interfaces and the running configuration, made in any
order and listed in order. DHCP: excluded addresses, pools (dhcp-config) with network (a mask or /length), default-router, dns-server,
domain-name and lease (days hours minutes, or infinite), show ip dhcp binding as IOS 15 prints it, the ping before each lease (a typed-in
PC or the router's own address is skipped), ip helper-address with the relay's address choosing the pool and the answer needing a route
back, and leases lost on a reload. PCs that use DHCP have a 169.254 address until a server answers, and ask again whenever time passes,
which here is at each command at > or #, or at a PC; ipconfig /renew and /release, with Windows' own messages. ssh -l USER [-v 2]
ADDRESS: reachability there and back, refused by a PC, a device with no keys or vty lines without SSH, the vty's login local (or line
password), three tries, privilege 15 straight to #, the banner, a stack of connections (exit and logout close the innermost, a reload
over SSH closes it too), enable over a vty with no secret, and log lines held back unless terminal monitor, with %SYS-5-CONFIG_I saying
"by admin on vty0 (address)". CDP on by default (cdp run, cdp enable per port), show cdp neighbors and detail with the domain in the
Device ID, LLDP off until lldp run, show lldp neighbors, and "% CDP is not enabled" and "% LLDP is not enabled". `ip dhcp pool`, `cdp
run` and `lldp run` typed inside an interface go up to configuration mode, as other commands of the level above already did. The judge
compares every new setting, names the device when it isn't the one the console is plugged into ("On S1: ..."), and says when the session
is still connected somewhere else; `verify` may be several probes, a line each. "an trunk port" is now "a trunk port".
Level 1 is untouched, and this was checked rather than assumed: every Level 1 example, model answer, starter and case, and every
prefix of each, run live and not, through the old engine and the new (1,922 comparisons): the same screen, error, outputs, questions,
judgement, goal, help sheet and settings, and the same answers to the open project's probes. t_rs.js and check-rs.js as before.
App: the router terminal's suggestions gained the new commands (10-editor.js). check-spell.js allows `neighbors`, which is how IOS spells
its command.
Checked on the web on 11 December 2026: that "% No password set" is what enable says over a vty when no enable secret or password is set;
the 802.1Q subinterface address error, word for word, and that the encapsulation must come first; the shape of show interfaces trunk
(its four blocks, "allowed and active in management domain" meaning the VLANs that exist there); the CDP native VLAN mismatch message,
and spanning tree blocking a port for an inconsistent native VLAN; show cdp neighbors' column headings and its "Total cdp entries
displayed" line, and "% CDP is not enabled"; show lldp neighbors' headings and "Total entries displayed"; show ip dhcp binding's heading
"Bindings from all pools not associated with VRF" with State and Interface on newer releases; the IOS client's form ssh -v 2 -l user
address, its "% Connection timed out; remote host not responding" when nothing answers, and that SSH is refused without RSA keys or
without SSH among the vty's transports; %SYS-5-CONFIG_I's "Configured from console by USER on vty0 (address)" for a change made over
SSH; %SPANTREE-2-UNBLOCK_CONSIST_PORT's "Unblocking ... Port consistency restored."; and the DHCP client ID being 01 and the MAC.
Not confirmed: cisco.com, community.cisco.com and the training sites couldn't be opened from this workspace, so all of the above rests on
search results and not the pages themselves, and these rest on memory: the exact column widths of show cdp neighbors and of show ip dhcp
binding; the IOS SSH client's "% Authentication failed." after three wrong passwords, and what happens with a vty that has login and
a line password; the CDP Platform and Capability codes (the practice devices call themselves
LOOP-RTR and LOOP-SW rather than pretend to be a model); a subinterface showing its port's state when the port is shut. show ip dhcp pool
and show ip dhcp conflict are left out (the router does record a conflict when its ping is answered, but not where a learner can see it).
Checks: t_rs2.js (124 tests) beside t_rs.js (88, unchanged); check-rs.js (185 steps, 40 tasks, and 95 other answers in rscases.json, 47
of them new: 14 right and 33 wrong, each wrong one naming its message); check-all, check-spell, check-choice and check-blink clean;
t_term.py 101 (seven new: a subinterface's and a pool's prompts, and ssh -l to S1 with its hidden password, S1's banner and prompts, the
task waiting until exit, and R1's prompt back). Walked: the 12 new lessons in the terminal right, and wrong (67 wrong answers), and the
same in the script view; Level 1's 15 right and wrong (75 wrong answers, as before); console clean each time. layout.py 320 clean (1,116
screens); sweep.py axe 0 problems. A wider scan, every step of the new lessons in dark and light, found nothing on any step as it opens;
after an example runs, its output box can be wider than the screen and can't be reached by keyboard (scrollable-region-focusable). Level
1's and IT support's examples do the same, so it comes from the app (17-steps.js shows the output without the scrollers() helper that
code and goal boxes get), and is left for whoever next works on the app rather than changed here.
Next: Level 3 (rs9 to rs12), keeping the network safe and standing. Access lists want a list of their own on each device and a check on
each packet in travel() (the router already knows which interface a packet arrives at and leaves by, so `ip access-group in|out` is a
test at each hop); NAT wants the ISP set-up from rs6l3 (WEB at 198.51.100.10, which can't answer a private address) and an address
rewrite on the way out; port security fits beside the MAC table, which now knows which cards are behind which port; spanning tree has
its first behaviour already (a native mismatch blocks VLANs), and a second cable between S1 and S2 beside the trunk (@cable S1 fa0/8 S2
fa0/8) would be the loop to teach on, once flood() is told which port spanning tree blocks; EtherChannel is two such cables treated as one.

## After Version 59: How computers work, Level 5 (11 December 2026, now live)
Level 5, Expert: why modern computers are fast, and their limits. The learner arrives from Level 4 with a CPU of two registers, a stack,
system calls and a file system, and leaves able to count where a program's time goes: clock ticks, trips to memory, a pipeline and
what a jump costs, a cache and the order of reads, several cores sharing memory, and the instruction sets of real chips. The course
ends here.
What went in: ext-cw5.js (units cw17 to cw20, 12 lessons, 86 steps): time and the pipeline (time as ticks divided by ticks a second,
`ticks` on a simple CPU of 3 ticks an instruction, a trip to memory, Level 1's multiply at 371 ticks against Level 2's 91, the real
figures beside the workbench's, a countdown moved into B; the pipeline, its fill, a taken jump throwing 2 instructions away, memory
holding it up, `predict`, the ARM7TDMI's three stages and today's 11 to 20 ticks for a wrong guess, sorted against shuffled data, and
inlining a subroutine; build: Level 3's sum made faster, with the total in A and B compared with `end`, the test moved to the bottom,
then unrolled by two); caches (`cache`, a hit and a miss, a block's neighbours and a list that starts halfway through a block, least
recently used, temporal and spatial locality, real L1 sizes, lines and latencies, and a task that moves five cells together; row-major
tables, a walk along the rows against one down the columns, 10 times as slow in C on a real PC, and a task that turns the walk round;
build, in gates: a tag check, a valid bit, then two lines at once with `way`, the check of a set-associative cache); many cores (the
end of faster clocks and Intel's cancelled 4 GHz chip, `cores 2` with each core's number in B, a list shared out between cores,
Amdahl's law, what a GPU is good at with CUDA's thread numbers and the RTX 4090's 16,384 cores, and doubling a list on two cores; a
count that loses on two cores, race conditions, `XADD` beside `lock xadd`, `ldaddal` and `amoadd.w`, locks, coherent caches and
false sharing, and a racy count mended with `XADD`; build: a picture brightened with saturation, on one core, on four as a GPU would,
then counting the stopped pixels in a shared cell); real instruction sets (x86-64, Arm and RISC-V and who makes them, the RP2350's
cores of both kinds, one C function as clang compiled it for all three, registers, flags or none, load-store against memory operands,
Arm's post-increment load, instruction sizes, and a RISC-V loop rewritten for the tiny CPU; CISC and RISC, microcode and micro-ops,
`define` and an instruction of your own, why it saves on the simple CPU and not on the pipeline, `DJNZ` and `popcnt`, and `DJNZ`
designed and measured; build: a better tiny CPU, as a `strlen` benchmark, an instruction `NEXT`, then `SCAN`, which is the whole loop,
measured on the simple CPU and compared on the pipelined one, with x86's `repne scasb` as the real one that lost).
The syllabus's order is kept, with three choices of my own. GPUs share the cores unit (a teaching card and its build) rather than
having a lesson. Unit 18's build is a circuit, the hit check inside a cache, since the lessons already count misses on programs.
And the last build designs an improvement as the workbench can let a learner make one: new instructions, built from the CPU's own
steps as microcode is, on a free opcode, and measured with a benchmark on two kinds of CPU.
ext-zzyours2.js: four more stages of A machine of your own (time it, your data and the cache, on two cores, an instruction of your
own), and four Try it for real cards (llvm-mca's timeline in Compiler Explorer, rows against columns in C, each core in Task Manager,
Activity Monitor or htop, and three instruction sets side by side in Compiler Explorer). figs.js: cw-pipe, cw-cache, cw-rows,
cw-cores. back-overrides.json: two of the new tasks point at a better card than the matching chose (cw17l2#9, cw18l1#9).
Engine (sim-cw.js). Only a program that uses something of Level 5's is run the Level 5 way (P.l5, which also makes it a Level 4
program, so a timed program's screen reads UTF-8 whatever else it uses): `ticks`, `pipeline` (which counts ticks), `predict` (which
is a pipeline) and `cache`, each on a line of its own; `cores n` for 1 to 8; `define NAME n: step, step`; and XADD 135, of a new
kind `mem` that takes a cell only. P.time says how a program is timed. On the simple CPU an instruction is 3 ticks, and each trip to
memory 10 more (a cell, `(B)`, `(SP+n)`, a push or pop, CALL and RET's address, XADD once, a device, each byte SYS moves);
instruction fetches are never trips, as if from an instruction cache. Pipelined: 2 to fill, then a tick an instruction and the trips,
and 2 for each jump guessed wrong: without `predict` always "not taken", with it whatever that jump did last time, its target
remembered (so RET is guessed by its last target). The cache is 4 lines of 4-byte blocks, fully associative, least recently used:
a hit 1 tick, a miss 10; devices are never cached; with cores, each has its own, and a write takes the block out of the others.
Several cores: each has its registers (swapped in and out of A, B and the rest around each instruction, so that one core runs exactly
as before), its clock, its guesses and its cache, B starting at its number, SP at 254 − 16 × its number with 16 cells each; the core
furthest behind in time runs next, ties to the lowest; each stops at its own HALT; messages start "On core n:"; `user` and SYS are
refused. A defined instruction is one fetch and one decode, then a tick a step and its trips; `@` in a step is the second byte of the
line that uses it (as an immediate, a cell or a jump target); a jump, CALL, RET or HALT only as its last step; up to 4 steps; a
name or opcode already taken is refused with the free opcodes named; it can be used above the line that defines it. The output gains
a report (clock ticks, instructions, memory trips or cache hits and misses, jumps taken or wrong guesses, and each core's share); the
trace gains `time`, `cache` and `core` columns; with `pipeline` and `trace`, the trace is a table of what each stage held at every
tick, with thrown-away instructions marked × and bubbles as -, rebuilt from the instructions that ran; the step viewer shows `ticks`
and `core`. Judging: a task's `fast: n` wants the right answer and then n ticks or fewer with the task's own numbers, on the CPU the
task sets up: a learner's own `pipeline`, `predict`, `cache`, `cores` or extra `define` is turned back with a message. INS in
sim-cw.js says what is still free. check-cw.js measures but doesn't run a `norun` example (real assembly language), and checks that a
`fast` task's model answer meets it and its starter doesn't.
Levels 1 to 4 are untouched, checked rather than assumed: 542 pieces of their text (every example, model answer, starter, question's
code and case) and 60 changed copies of each, 97,539 runs and 24,278 checks, gave the same screen, error, drawing, steps, cells,
display, exit status and verdict in the base commit's engine and this one wherever the old engine ran them (25,579 runs). Of the runs
on text the old engine refused, 3,558 now behave differently, all through Level 5's words (`ticks`, `pipeline`, `predict`, `cache`,
`cores`, `define`, XADD, `@`) or a near miss of XADD, which is now suggested. A Level 1 to 4 program that stores 135 over itself still
stops, as it did.
App: XADD coloured, and `ticks`, `pipeline`, `predict`, `cache`, `cores` and `define` as the workbench's own words (01-languages.js);
an `@` key on the workbench's row (10-editor.js), for `define`.
Checked on the web on 11 December 2026: the ARM7TDMI's three stages and no branch prediction, in the Game Boy Advance at 16.78 MHz;
Zen 4's L1 data cache of 32 KB, 8-way, 64-byte lines, 4 cycles, and L2 at 14; Golden Cove's 48 KB, 12-way, 5 cycles; Apple M1's
128 KB L1 data cache and 128-byte lines; main memory at roughly 80 to 100 ns; Intel's cancellation of Tejas in May 2004 and the power
wall near 4 GHz; the RTX 4090's 16,384 CUDA cores; Amdahl's 1967 AFIPS paper; RISC-V's 32 registers with x0 hardwired to 0, begun at
Berkeley in May 2010; AArch64's 31 registers and 4-byte instructions, and x86's 1 to 15 bytes; the Z80's DJNZ; the RP2350's Arm
Cortex-M33 and Hazard3 RISC-V cores, chosen at boot; LDADD in Armv8.1's LSE, returning the old value, and AMOADD.W putting the old
value in rd; Berkeley RISC (1980 to 1984) and Stanford MIPS (1981); `repne scasb` at about 150 clocks plus 3 a byte, and glibc's
SSE2 and AVX2 `strlen`; llvm-mca's `-timeline`, used in Compiler Explorer. Run here: clang 18 at -O1 for x86-64, AArch64 and RISC-V
(`lea eax, [rdi + rsi]`, `add w0, w1, w0`, `addw a0, a0, a1`, the byte-sum loops with `ldrb w10, [x8], #1` and `bne a0, a1`, the
loop to n turned into a formula, and `lock xadd`, `ldaddal` and `amoadd.w.aqrl`); llvm-mc's encodings (`ret` 1 byte, a 64-bit
`movabs` 10, Arm 4, RISC-V 4 or 2 compressed); gcc 13 at -O1 adding a 4,096 by 4,096 table about 10 times as fast by rows as by
columns, and at -O0 a sorted list's branchy sum in less than half the time of a shuffled one.
Not confirmed: learn.arm.com and agner.org couldn't be opened from this workspace, so a wrong guess's 11 to 20 ticks rests on search
results quoting Agner Fog's tables second-hand (13 typical on Zen 4, 15 to 20 on Broadwell and Skylake); no figure was found for
Golden Cove. That Compiler Explorer adds llvm-mca from its tool menu comes from Abseil's performance tip, not Compiler Explorer's own
pages. From general knowledge: NumPy's C order by default, Fortran and MATLAB's column order, CUDA's `threadIdx` and `blockIdx` and
NVIDIA's groups of 32, coherence and false sharing, locks, micro-operations, `popcnt`, the 32-bit x86's 8 registers, phones of 6 or
more cores and PCs of 4 to 24, Task Manager's view by logical processor, Activity Monitor's CPU History and `htop`.
Checks: t_cw5.js (129 tests) beside t_cw.js (177), t_cw2.js (180), t_cw3.js (159) and t_cw4.js (112), all unchanged; check-cw.js (450
steps, 126 examples, 102 tasks, and 308 other answers in cwcases.json, 59 of them new: 19 right and 40 wrong); check-all, check-spell,
check-choice, check-blink and check-new clean. The 12 new lessons walked right, and wrong (65 wrong answers), and Levels 1 to 4's 50
walked right, console clean; layout.py clean at 320 px (1,106 screens); sweep.py axe 0 problems in both themes.
Next: the course is complete. Ideas for more, if it grows: a superscalar CPU that runs two instructions a tick when they don't
depend on each other, and out-of-order running, on the same report; a cache with sets, to show conflict misses beside capacity ones;
a 2-bit guesser beside the 1-bit one; and the TLB from Level 4 on the workbench, as a cache of page-table entries.
## Electronics, Level 4 (11 December 2026, now live)
Units el13 to el16, Advanced: a Pico that's connected and remembers, on the same practice board, now a Pico W on a home network.
What went in: ext-el4.js (12 lessons, 107 steps, 28 tasks). Files on the Pico: RAM and flash, the drive's size (about 1.4 MB on a
Pico, 3 MB on a Pico 2, 848 KB on a Pico W), `open()` with `"w"`, `"r"` and `"a"`, `write()` and `\n`, `read()`, `with` and why closing
matters, reading a line at a time, `OSError: [Errno 2] ENOENT`, `readlines()`, `os.listdir()` and `os.remove()`; CSV logs (a header
once, a row per reading with an f-string, open, add and close each time, reading a log back with `split(",")`, how long a drive
lasts, littlefs spreading its writes), `main.py` and `boot.py` and the order they run in; build: a light logger (a log, yesterday's
log kept, the log read back and summed up). On the Wi-Fi: the W boards (the CYW43439, 2.4 GHz only, `Pin("LED")`), `scan()`, a
password kept in `secrets.py` and out of Git, `connect()` and `isconnected()`, `ipconfig("addr4")` (and the older `ifconfig()`), the
statuses 0 to 3 and their names, `EPERM` before `active(True)`, a wrong password that keeps it connecting for ever, so a time limit;
`requests` (a URL, `status_code`, `text`, 404, `close()` and `with`, `json()`, a list inside JSON, `OSError: -2` for a name it can't
find, https encrypted but not checked); build: a weather display (fetch it, show it, keep it fresh). The time, and pages of its own:
`ticks_ms()` and the RTC, 1 January 2021 at power-up and Thonny's setting on connection, `time.localtime()`, `:02d`, `time.time()`,
NTP with `ntptime.settime()`, UTC and British Summer Time, `ETIMEDOUT` and trying again, `machine.RTC().datetime()` with its weekday
fourth; the Pico as a web server with `socket` (bind, listen, accept, recv, send, close), the status line, the path, a page that
switches the LED, only at home and never forwarded, MQTT in outline (a broker, topics, publish and subscribe, `umqtt.simple`,
`check_msg()`); build: a thermometer on the web (a page, the time from NTP, a record in CSV). Saving power: what `time.sleep()` costs,
`lightsleep()` and what it keeps, what wakes it, `ValueError: sleep too long` past 4,294,966 ms, the Wi-Fi off first, USB keeping it
awake, average currents; `deepsleep()` as a light sleep ending in a reset (only the files kept, the clock lost), a count kept in a
file, `reset_cause()` (PWRON_RESET or WDT_RESET; the Pico has no DEEPSLEEP_RESET), outputs left on through the sleep, the sums for
months; build: a logger that lasts (a row per wake, a header once, the Wi-Fi every third wake to publish over MQTT). Three `oops`
cards (ENOENT, EPERM, OSError -2) and two more (ETIMEDOUT, sleep too long). Diagrams el-wifi, el-http, el-mqtt and el-sleep. Four
project stages and four "Try it for real" cards in ext-zzyours2.js.
Engine (src/core/12-micropython.js): the board gains a drive, a Wi-Fi chip, a pretend internet, a phone, a broker and sleep. The
drive: `open()` (Skulpt's own is kept for the Python course, and used whenever no program of this course is running) with littlefs's
ways from extmod/vfs_lfsx_file.c: the modes and their ValueError, EEXIST for `"x"`, EBADF for reading a file opened to write, a bare
ValueError for a closed file, `<io.TextIOWrapper>` and `<io.FileIO>`, a new file on the drive at once, and what's written reaching the
drive at `close()` or `flush()` (and at the end of a program, as a soft reset's finalisers do, but not at a reset). `os` with listdir
(in order of name), remove, rename, stat, statvfs, getcwd and sync. Any .py file on the drive can be imported (secrets.py, which is
there unless a step's `files` say otherwise), and boot.py runs before the program, with an error in it printed and the program run
after. MicroPython's "no module named 'x'". `network` from extmod/network_cyw43.c and modnetwork.c: WLAN with active, connect,
disconnect, isconnected, status (and 'rssi'), scan (tuples ending in 1, as the driver gives), ifconfig, ipconfig, config('mac') and
('ssid'), deinit and the repr; STAT_ constants, STA_IF and WLAN.IF_STA, country. Joining takes 2 s (1 for 1.5 s, 2 for half a second,
then 3); a wrong password or a router that's off (`wifi: false`) stays at 1, as the rp2 quickref says. `socket` with lwIP's numbers:
getaddrinfo, bind, listen, accept (with a timeout: ETIMEDOUT), recv, send, sendall, write, read, readline, connect (to the pretend
servers), close, EADDRINUSE. `requests` with micropython-lib's names and errors (its Response, `reason` as bytes, `headers`,
"Unsupported protocol", the AttributeError after `close()`), over a pretend weather.example (a page, now.txt, now.json, hours.json, a
404; `weather` scripts it). `json` as MicroPython's (whole numbers stay whole, "syntax error in JSON", separators). `ntptime` as
micropython-lib's, asking a pretend pool.ntp.org (`ntp` makes it time out first). `umqtt.simple` with its names and errors
(publish before connect, subscribe with no callback), a broker at 192.168.1.10 that sends a client its own messages back on a topic
it subscribed to, and drops messages sent before a subscription (`mqtt` scripts what arrives). `time.localtime`, `gmtime`, `mktime`,
`time` and `time_ns` on the RTC, which Thonny set to 10:15 on 10 December 2026 (the GPS's day) unless `rtc` says 'reset' (1 January
2021) or a date. `machine.RTC`, `lightsleep`, `deepsleep`, `reset`, `reset_cause`, PWRON_RESET and WDT_RESET. A deep sleep (or
`machine.reset()`) resets the pins, timers, UARTs, Wi-Fi, sockets and the RTC (to 2021), loses files not yet closed, and starts the
program again a millisecond later with `ticks_ms()` from 0; a program that catches the reset still restarts, and resets with no time
between them are stopped. More names for OSError's numbers (py/moderrno.c). Judging, after the pins: the pages the phone got (their
words, a missing status line, a phone left waiting, a visit that couldn't get through), the broker's messages (topic, words, time and
count) and the drive at the end (a missing or extra file, a line that differs, or how many lines, with `near` for numbers; `files:
false` leaves it out). The Wi-Fi and sleep are compared like pins ("the Pico should be in a light sleep, but yours is awake"). Drawing:
a fourth row (the router, a battery that shows the current, a clock with the RTC's time, the broker with its last message), the
drive (each file's lines and last line, as it was at that moment) and a phone showing the page it got; rows in the timeline for the
Wi-Fi, the current, the drive, the phone and the broker; words for screen readers; the goal box shows the files the model answer
leaves, the pages and the messages. EL.view gains wifi, asleep, current, clock, files, file, pages, messages and boots. Tips for
the new errors. Older boards draw, say and judge as before: check-el.js --show prints the same for all 299 earlier steps, and a hash
of every drawing, timeline, words and goal box of their examples and model answers is unchanged.
The practice board's simplifications, each said in a lesson or the engine's header: joining takes 2 s, a scan 2 s, a request 120 ms
and NTP 40 ms; asking the Wi-Fi's status takes 1 ms; the currents are round figures of its own (20 mA awake, 25 more with the Wi-Fi
on, 2 mA asleep); every wake's printing is shown; only the station interface (WLAN(1) is refused in words of its own).
App, kept small: the editor's words (`with open(`, `import network`, `from secrets import SSID, PASSWORD`, `lightsleep(` and so on),
`RTC` coloured as built in, the Playground's start text says the Pico W and its Wi-Fi, two more Playground examples (a log, the
Wi-Fi), a task's goal box says "It should do this" when the model answer leaves files, pages or messages (18-step-code.js), the new
parts' styles under the Electronics line at the end of style.css, and src/README.md's row for the engine. The board is labelled a
Pico W once a program uses any of Level 4's parts, and a Pico as before otherwise.
Checks: t_el4.js (151 tests) beside t_el.js (91), t_el2.js (143) and t_el3.js (82), all passing and the older three unchanged;
check-el.js (406 steps, 106 tasks, 254 other answers in elcases.json, 61 of them new); check-all, check-spell, check-choice and
check-blink clean. Walked: the 12 new lessons right, and wrong (70 wrong answers), console clean, and Levels 1 to 3 right (38
lessons). Layout clean at 320 px (layout.py, 1120 screens, and its search run on all 295 screens of the new lessons' steps,
examples, goals and misses); accessibility 0 problems (sweep.py axe, and the same scan on every card, board, goal box and first miss
of the new lessons, in both themes, 230 screens).
Checked on 11 December 2026. The makers' sites couldn't be reached from here, so MicroPython's facts come from its source and docs'
source on GitHub: ports/rp2/modmachine.c (lightsleep's limit, deepsleep as lightsleep then reset, reset_cause, the Wi-Fi chip's
pending work, USB kept while mounted), main.c (the RTC at 2021), machine_rtc.c, modtime.c, mpconfigport.h (the 1970 epoch, f-strings),
the four boards' storage sizes and host names (PicoW, Pico2W), extmod/network_cyw43.c, modnetwork.c, network_lwip.c (ifconfig
deprecated for ipconfig), modlwip.c (getaddrinfo's -2, the socket constants and timeouts), vfs_lfsx_file.c, modjson.c, py/moderrno.c,
objexcept.c, obj.c and builtinimport.c; docs/rp2/quickref.rst (joining retries for ever), docs/library/machine.rst and
docs/reference/reset_boot.rst (boot.py, main.py); micropython-lib's requests, ntptime, umqtt.simple and bundle-networking (what a W
board has built in); the cyw43 driver's link statuses and EPERM; the Pico SDK's watchdog.c (a program's reset reads as a watchdog
reset). Through web search: Thonny sets the RTC to local time when it connects (its wiki); a deep sleep resets the RTC (forum
reports); a Pico W with Wi-Fi on at about 43 to 45 mA, and a light sleep at about 2 mA on a Pico (hobbyists' and Stanford's
measurements); a Pico 2 W at £6.80 at launch and £7.70 at The Pi Hut, so "about £7".
Not confirmed: how long a real join, scan or request takes (the board's own figures, and the lessons say "a couple of seconds"); what
lwIP gives when there's no Wi-Fi at all (the board gives -2 for a name and EHOSTUNREACH for an address) or for an address on the LAN
that nobody has (EHOSTUNREACH after 3 s); the order littlefs lists names in (by name here, which a littlefs fix about name ordering
suggests; the lessons' listings come out the same either way); statvfs's free blocks (an estimate); whether the RTC keeps time
through a light sleep (bug reports for 1.24 to 1.26 say not; the board keeps time, and no lesson leans on it); whether a Pico 2 W's
RTC also resets in a deep sleep; how browsers treat a reply with no status line on port 80 (the board asks for one); how long a Pico
takes to start again after a reset (a millisecond here); the security number a scan gives for WPA2 (5 here, and no lesson prints it).
Next: Level 5 (asyncio for several jobs at once; the watchdog, memory and `gc`, and errors caught and logged to a file; PIO in outline
and the second core; from breadboard to something permanent; a last build that logs, shows, reports and recovers). Worth knowing: a
reset is ready for a watchdog (reboot() sets WDT_RESET), but there is no `machine.WDT`, no `asyncio` (Skulpt has none: one would run
over the pretend clock, as the timers do), no `gc`, no `_thread` and no `rp2`; the drive, the Wi-Fi (`wifi: false`), NTP failures and
the broker are scriptable for a gadget that has to recover; there is still no `struct`.
## After Version 59: IT support, Level 3 (11 December 2026, now live)
Level 3, Intermediate: looking after Windows. The learner arrives from Level 2 able to work in Command Prompt and PowerShell, and leaves
able to read and change who may do what in a folder and a share, read the registry and Group Policy without breaking anything, find
and stop a scheduled task from what the event logs say, and back a PC up, make a restore point, and prove that a backup restores.
What went in: ext-it3.js (units it9 to it12, 12 lessons, 90 steps, 20 tasks): who may do what (a list on every folder, icacls and its
letters F, M, RX, R and W, (OI)(CI) and (I), what a new folder at the top of C inherits, including Authenticated Users' modify, a profile
refused to Sam; groups of your own with net localgroup; /grant, least privilege, /remove leaving inherited entries alone, /inheritance:d
and why not r, a share's own list in front of the folder's and the stricter winning over the network, net share and Windows' own C$,
ADMIN$ and IPC$; build: a private folder for the accounts team, shared to them alone); the registry and Group Policy (keys and values,
HKLM and HKCU, reg query and /v, the Run key, ProductName still saying Windows 10, HKCU being ITAdmin's in an administrator's prompt,
reg export before reg delete, reg import to undo, Task Manager's Startup apps, Get-ItemProperty on HKCU:; Group Policy from above, Local
Group Policy on a PC with no domain, MachinePolicy outranking Set-ExecutionPolicy, the Policies key, gpresult /r, gpupdate /force putting
back a value removed by hand; build: a slow sign-in and a script that won't run); scheduled tasks and event logs (schtasks and /v /fo
list, Get-ScheduledTask and Get-ScheduledTaskInfo, disable rather than delete, schtasks /create; Event Viewer's logs and levels,
Get-WinEvent -MaxEvents, -FilterHashtable with Level and Id, Kernel-Power 41 and EventLog 6008, User32 1074 in full with Format-List,
noise such as DNS Client 1014, the Security log needing an administrator, Jo's ten 4625s and the 4740; build: the PC that restarts at
night, from the 1074 to PhotoSync's updater task); updates, restore points and backups (Patch Tuesday and cumulative updates, Get-HotFix
newest first, uninstalling an update and Roll Back Driver from the Settings and Device Manager windows, restore points and what they
don't touch, Checkpoint-Computer and its one a day; the 3-2-1 rule, robocopy /e to the file server's Backups share, Skipped and Newer on
the next run, /mir deleting and /l first, File History and Windows Backup, Get-FileHash to prove a restore; build: before the new printer
driver). Oops cards: a profile refused, /remove leaving inherited entries, ProductName, MachinePolicy, the Security log, /mir.
ext-zzyours2.js: four more stages of A support kit of your own (who may open it, the Run key saved, tasks and events on file, a backup
proved) and four Try it for real cards. figs.js: it-acl (one icacls entry taken apart) and it-share (the share's list, then the folder's).
Engine (sim-win.js, the part headed "Looking after Windows (Level 3)"). Every folder and file has a list: C:\ (as Windows 10 and 11 set
it, with Authenticated Users' (OI)(CI)(IO)(M) and (AD), and the High Mandatory Level label), C:\Users, and each profile, protected; the
rest inherit, with (OI)(CI) passed to folders and (OI) to files, and a generic inherit-only entry split in two on each folder below, as
Windows shows it; Windows' own folders and Public are a note. icacls lists, grants (merging into the same entry), removes (only a
folder's own entries), and sets /inheritance:e, d or r and /reset; an everyday account may change only what it owns. Once a list has been
changed it is obeyed: Sam is refused a folder that doesn't let Sam in, and can't write where Sam may not. A copy takes the list of where it
goes. net localgroup makes, fills, lists and removes groups of your own (System error 1379, 1378, 1377). net share lists, shares with
/grant:who,READ|CHANGE|FULL (Everyone, READ when none), shows one, and deletes. reg: query (one value, a key, the keys below), export (a
real .reg file, hex(2) for REG_EXPAND_SZ, asking before overwriting), import, delete (asking, or /f) and add; HKLM needs an administrator
to change, and HKCU is the signed-in account's own. @gpo POLICY: Local Group Policy sets the execution policy, written to
HKLM\SOFTWARE\Policies\Microsoft\Windows\PowerShell; MachinePolicy outranks every scope, Set-ExecutionPolicy says it was overridden,
deleting the value lifts it, and gpupdate /force writes it back. gpresult /r (the computer's part only for an administrator), gpupdate.
Scheduled tasks: PhotoSync Updater (Sam's, daily at 03:00, /restart) and three of Windows'; schtasks /query (table, /tn, /fo list, /v),
/create, /change /enable /disable, /run (the updater really restarts the PC), /delete with its question; Get-ScheduledTask (5.1's 46 and
33 columns), Get-ScheduledTaskInfo, .Actions, Disable-, Enable- and Start-ScheduledTask; Windows' tasks need an administrator. Event
logs: System, Application, Security (administrators only) and Setup, newest first; Get-WinEvent -LogName, -MaxEvents, -FilterHashtable
(LogName, Id, Level, ProviderName), -ListLog, -Oldest; the table grouped by ProviderName with the 26, 8 and 16 columns of PowerShell's
own format, a message cut at its first line and at the 119th column; Format-List folding a long message between words. @overnight: the
1074, 6006 and 6005 of a restart at 03:00, and the boot time with them. Get-HotFix (13, 16, 13, 20 and 26 columns), Get-ComputerRestorePoint
and Checkpoint-Computer (administrators only, one a day), Restore-Computer as a note. The file server has a Backups share; robocopy copies
a tree (/e, /s, /mir, /purge, /l, /np), with its header, New Dir, New File, Newer and *EXTRA File lines, and its table of totals;
Get-FileHash is the real SHA-256 of a text file's bytes, and a fingerprint carried with any other file's content. New windows that can't
open: rstrui, regedit, gpedit.msc, taskschd.msc, sysdm.cpl, fsmgmt.msc. schtasks is a program PowerShell can run, and fc is Format-Custom.
Judging also compares groups of your own (by name, case aside, and before the people in them, saying which group someone should be in),
lists changed with icacls (saying what's still inherited, who still has access, who lacks it, and what is too much), shares, the
registry, scheduled tasks (disabled rather than deleted), restore points (by name) and the files in the backup.
App: the terminal's suggestions gain the new commands (10-editor.js), and icacls, reg, gpresult, gpupdate, schtasks and robocopy are
coloured as commands (01-languages.js).
Levels 1 and 2 are untouched, checked rather than assumed: every Level 1 and 2 example, model answer and every first part of one, starter,
case and open project, run live and not, through the base commit's engine and this one (3,502 comparisons): the same screen, error,
outputs, questions, verdict, goal, help, tip and end state. Only single commands that Level 3 adds differ, all on purpose: icacls, reg,
gpresult, gpupdate, schtasks, robocopy, net share, a new group, the new windows, the Backups share, fc in PowerShell, and Get-Command's
full list, which now has Level 3's cmdlets in it.
Checked on 11 December 2026, from Microsoft's own documentation (the windows-commands and PowerShell-Docs repositories, as
learn.microsoft.com couldn't be opened from this workspace): icacls's syntax, permission letters and inheritance flags, and that /remove
takes a name's entries and /inheritance:e|d|r; reg query, reg export and their syntax; gpresult /r and gpupdate /force; schtasks /query,
/create, /change (/ENABLE, /DISABLE) and /run, and the SUCCESS and INFO lines of /create; robocopy's /e, /s, /mir, /purge and /l;
Get-WinEvent's -FilterHashtable keys and levels; Get-HotFix's columns; Get-ComputerRestorePoint's
columns and BEGIN_SYSTEM_C...; Checkpoint-Computer's one a day and its message; Get-FileHash's SHA256 default; the 5.1 Set-ExecutionPolicy
override and MachinePolicy outranking the rest. From PowerShell's own source on GitHub: the EventLogRecord table (26, 8 right, 16, then
Message, grouped by ProviderName), a cell cut at its first line, the last column filling the window, the 119-column line, and lists folded
between words in English. From searches: the C:\ list (Users RX, Authenticated Users (OI)(CI)(IO)(M) and (AD)) and a new folder's
(I)(M) and (I)(OI)(CI)(IO)(M) entries; net share's columns and Windows' own shares; the start of the "updated your execution policy
successfully, but the setting is overridden" message. Later the same day learn.microsoft.com could be read, and confirmed: the
ScheduledTasks module's table (TaskPath 46 and TaskName 33 columns, a long name cut with "...", Disable-ScheduledTask returning the
task); net share's columns, its blank line, and the shares listed in order of name (the engine was put right to match); reg delete's /f
skipping the question, and schtasks /delete's; the text of Kernel-Power 41, and what 1074, 6006 and 6008 mean; the titles of 4625 and
4740; MachinePolicy and UserPolicy coming from Group Policy and outranking Process, CurrentUser and LocalMachine; Turn on Script
Execution's three choices as AllSigned, RemoteSigned and Unrestricted; the event levels 1 Critical, 2 Error, 3 Warning, 4
Informational, 5 Verbose and 0 LogAlways; security updates on the second Tuesday, and cumulative; System Restore making a restore point
before each update. Wikipedia: System Restore covers system files, programs, the registry and settings, and leaves documents out.
Not confirmed (support.microsoft.com is still closed to this workspace): File History's hourly default and Windows Backup saving to
OneDrive; Device Manager's Roll Back Driver needing the earlier driver; Settings' Uninstall updates and Pause updates.
Not confirmed (from memory): the order icacls puts a new grant in among a folder's own entries; the C:\Users list; icacls's "No mapping
between account names and security IDs was done." and "Invalid parameter" layout; net share's detail lines and its error for a name
already shared; reg's prompts (Delete the registry value ... (Yes/No)? and the export overwrite question), the blank line after reg
query, and the Policies key's EnableScripts and ExecutionPolicy values; the whole layout of gpresult /r on a PC with no domain (the
copyright line, the dashes under the RSOP line, the spacing between parts), and that an everyday account sees only the user's part;
schtasks's table widths, its /v /fo list fields, "Interactive only", and the wording of the /delete question; Get-ScheduledTaskInfo's
list; Get-WinEvent's messages for no events, a log that doesn't exist and an everyday
account reading Security; robocopy's exact spacing, tabs, the "100%" lines, "Newer" and "*EXTRA File", sizes in k and m, and leaving the
speed out when nothing was copied; the restore point warning as a WARNING line; Get-ComputerRestorePoint's error for an everyday account.
The KB numbers, Excel's version and the event times are the practice PC's own. Left out: icacls /deny and /save, Get-WinEvent's XPath,
Register-ScheduledTask, Restore-Computer, robocopy's logs and threads, and wusa or DISM for removing a cumulative update (Settings is
taught instead).
Checks: t_it3.js (180 tests) beside t_it.js (190) and t_it2.js (179), unchanged; check-it.js (289 steps, 59 tasks, and 153 other
answers in itcases.json, 47 of them new: 15 right and 32 wrong, each naming its message); check-all, check-spell, check-choice and
check-blink clean. Walked: the 12 new lessons in the terminal right, and wrong (62 wrong answers), and the same in the script view,
and Levels 1 and 2's 26 lessons right, console clean each time; an accessibility scan of every step of the new lessons as it opens, in
dark and light (180 screens), found nothing; sweep.py axe 0 problems; layout.py clean at 320 px (1,113 screens). t_term.py (130 pass) gains reg delete's question as the prompt (Enter alone no answer, y taking it), a task that waits for its
last command, schtasks /delete's question, a Level 3 build carried over with icacls, and robocopy's table in PowerShell.
Next: Level 4 (it13 to it16), security, sign-in and support at a distance. The engine has a start: the Security log already holds failed
sign-ins and a lock-out (4625, 4740) for Jo, so Defender's own log and Get-MpComputerStatus fit beside it; Get-NetFirewallProfile wants
a profile per network (the office's is Private, from NetProfile); manage-bde -status and BitLocker's recovery key want a new part of the
PC; dsregcmd /status, and a domain, would change systeminfo's WORKGROUP, so a step direction (@domain) is the safe way in, with
gpresult /r then naming the domain's policies; Quick Assist and Remote Desktop are windows, and TermService is already a stopped service.
## After Version 59: Routers and switches, Level 3 (11 December 2026, now live)
Level 3, Intermediate: keeping the network safe and standing. The learner arrives from Level 2 with trunks, a router on a stick, routes,
DHCP and SSH from one console, and leaves able to say who may go where, take an office out to the internet, lock a switch's ports, and
give two switches a spare link without a loop.
What went in: ext-rs3.js (units rs9 to rs12, 12 lessons, 95 steps, 20 tasks): who may go where (a server room behind R1's `g0/1` with the
file server SRV, a guest reaching it, standard lists 1 to 99 checked from the top with the first match deciding, wildcard bits, `host` and
`any`, `ip access-group 10 out`, Windows' "Destination host unreachable" counted as a reply, the deny at the end, why a standard list goes
near the destination; extended lists 100 to 199 with a protocol, ports by number and by name (`eq 80` shown as `www`) and ICMP types, near
the source and on the way in, named lists in `(config-ext-nacl)#`, a line with its own number, in and out as the router sees them,
`access-class` on the vty lines; build: GUESTS kept off the staff network and S2, and only staff may log in); out to the internet (private
ranges and why the provider drops the answer, `ip nat inside` and `outside` with the `ip virtual-reassembly in` IOS adds, static NAT both
ways, inside local and inside global, R1 answering for its NAT address on the link, a flow's line with the ICMP identifier; PAT with a list
that picks rather than filters, `overload`, two PCs with the same identifier told apart, a list that leaves the guests out, a pool; build:
the sides, the sharing, and a public address for PC2's page); guarding the switch (port security on an access port only, one card by
default, sticky into the settings, a laptop on PC2's port err-disabling it, restrict and protect, `shutdown` and `no shutdown` once the
stranger has gone; spare ports in VLAN 999 and shut, DTP's switch spoofing closed with `switchport mode access` and `nonegotiate`, a home
router handing out addresses, DHCP snooping with a trusted uplink, option 82 that a router acting as the server drops and `no ip dhcp
snooping information option`, the binding table that dynamic ARP inspection uses; build: a switch with every port accounted for); loops
and links that share (a second cable, a storm with spanning tree off and MACFLAP, the root bridge and its ID, root, designated and
alternate ports, costs 4 and 19, `root primary`, priorities in steps of 4096; PortFast and its warning, BPDU guard err-disabling a link
by mistake, Rapid PVST+, two cables with one idle, `channel-group 1 mode active`, two passives that never bundle; build: the root, the
channel and the edge ports). Oops cards: a dynamic port refusing port security, the deny you can't see, a list on the wrong side, a
rogue DHCP server, snooping with option 82 left on, a storm, a priority not a multiple of 4096, BPDU guard on a link to a switch, two
passive ends, NAT that leaves the guests out. Diagrams rs-acl, rs-nat, rs-secure, rs-loop and rs-channel. Four stages of A router of
your own (a list on your own router, PAT on it, and two on paper: ports you'd lock, and two ways round), and four Try it for real cards
(an extended list, NAT at home and in Packet Tracer, port security tripped and recovered, a loop made and then bundled).
Engine (sim-rs.js, the parts headed Level 3). Packets now travel as packets: travel() takes one (protocol, kind, source and destination,
ports or ICMP identifier, how many), and each router it passes checks the list on the interface it comes in by, swaps a public address
back, and, for traffic it didn't make itself, swaps a private source for a public one and checks the list on the interface it leaves by,
in IOS's order. A refused ping brings an unreachable back (`U.U.U` at a router, "Destination host unreachable." at a PC, counted as
received); pings, SSH (and access-class), DHCP requests and the relay's traffic are all checked. Access lists: numbered and named,
standard and extended (ip, icmp with its types, tcp and udp with `eq` and port names, `established`, `log`), sequence numbers, `no N`,
remarks, the same line twice kept once, `no access-list N` taking the whole list, a list that doesn't exist letting everything through,
matches counted, `show access-lists` and `show ip access-lists`, `clear access-list counters`, and the running configuration as IOS writes
it (named blocks, then numbered lines, a deny lined up with a permit). NAT: inside and outside, static, a list with an interface or a
pool, overload, pools, translations with ICMP identifiers as ports (on a clash IOS's documented search: the first free number in the same
group, from 0 for ICMP), the router answering ARP for its static and pool addresses on the outside network, `show ip nat translations`,
`clear ip nat translation *`. Port security: maximum, violation (shutdown, restrict, protect), sticky and typed-in addresses, learning
and violations at each moment time passes (after every command, and between set-up lines), err-disabled ports with their log lines,
dynamic addresses forgotten when the port goes down, secure addresses STATIC in the MAC table, `show port-security interface`. DHCP
snooping: on, per VLAN, trusted ports, option 82 and an IOS server or relay dropping it (`ip dhcp relay information trust-all` and
`trusted`), the binding table. Spanning tree: a tree for each VLAN, bridge IDs from priority, VLAN and address, path costs 19 and 4 (12
for two bundled 100-megabit links), root, designated, alternate and backup ports, switches with it off passing BPDUs on, blocked ports
neither sending nor taking frames, a loop with it off making a storm (traffic stops, MACFLAP at the console), `show spanning-tree [vlan
N]`, `root primary` and `secondary`, priorities, `mode rapid-pvst`, PortFast (P2p Edge, and its warning), BPDU guard and the global
defaults. EtherChannel: `channel-group N mode` active, passive, desirable, auto or on, Port-channels made and listed first, members
bundled (P), stand-alone (I), suspended (s) or down (D), a Port-channel's switchport settings passed to its members, spanning tree, trunks,
show vlan brief and the MAC table seeing the Port-channel, CDP still seeing each cable, `show etherchannel summary`. `show interfaces`
says err-disabled; a set-up's `@ping` from a PC sends Windows' four. The judge compares every new setting, lists in order unless every
line permits (or every line denies), names the line that differs, and says when a port is still err-disabled. Help: `?` in the new
modes, help-sheet lines for every new command, tips for the new errors; the console's suggestions gained the new commands (10-editor.js).
Levels 1 and 2 are untouched, checked rather than assumed: every Level 1 and 2 example, model answer, starter, case and open project's
probe, and every prefix of each, live and not, through the base commit's engine and this one (3,605 comparisons), give the same screen,
error, outputs, questions, settings, judgement, goal and help sheet. 360 single commands in four set-ups differ only where a command is
new, and in `show ?` on a switch, which now offers `etherchannel` and `port-security` (`?` descriptions for words in old lists were left
as they were, so that rs1l1's `show ip ?` is unchanged).
Checked by search on 11 December 2026 (cisco.com, Wikipedia and Microsoft's documentation couldn't be opened from this workspace, so these
rest on search results, most of them from Cisco's own pages): the priority error and its list of allowed values; PortFast's warning;
"Command rejected: ... is a dynamic port"; %PM-4-ERR_DISABLE followed by %PORT_SECURITY-2-PSECURE_VIOLATION; the BPDU guard pair; the
MACFLAP message as the sign of a loop; port security's defaults (one address, shutdown), restrict counting and protect silent, dynamic
addresses dropped at link down and sticky ones kept, and the order of the port-security lines in the configuration; Windows counting
"Destination host unreachable" as received, and using identifier 1 from Windows 7 on; ICMP unreachables (administratively prohibited)
for denied packets and the 500 ms limit behind `U.U.U`; outbound lists not checking traffic the router makes itself; NAT turning on
virtual reassembly; NAT's ARP alias for an inside global address on the outside subnet; PAT's port groups and the search on a clash
(Cisco's NAT FAQ); the ICMP identifier in the port's place; option 82 with a zero relay address dropped by an IOS DHCP server, and `no ip
dhcp snooping information option` or trust-all as the fixes; the binding table and dynamic ARP inspection using it; `switchport mode
access` and `nonegotiate` against DTP; LACP and PAgP mode pairs (passive and passive, auto and auto, never); `Creating a port-channel
interface`, and `Po1(SU)` with `(P)` members; costs 19 and 4 and the default priority 32768; RSTP as 802.1w; RFC 1918's private ranges,
RFC 5737's example ranges (the course says it uses addresses set aside for examples), and IANA running out in February 2011.
Not confirmed (memory, or search too thin): what Windows prints for an administratively prohibited unreachable (the practice PC says
"Destination host unreachable.", as Packet Tracer does); the exact layout of show access-lists and the running configuration's lists
(the padding of deny, "wildcard bits", "(1 match)", where named and numbered lists sit), a standard list's host lines being shown first
on real IOS (not modelled), "% Duplicate sequence number"; the column widths of show ip nat translations, and its printing nothing when
empty; the field layout of show port-security interface beyond its field names; show ip dhcp snooping binding's column widths and
upper-case MACs; show spanning-tree's layout, the port numbers 9 and 10 for the uplinks of an eight-port switch, Po1's 128.65 and cost
12, and when PortFast's second paragraph appears (here only on a port not set as access); show etherchannel summary's column widths;
whether a stand-alone member shows `I` for every mode clash; `root primary`'s exact rule below a low root. Left out rather than guessed:
`show port-security` and `show port-security address` (their footer is platform-specific), `show ip dhcp snooping`, `show ip nat
statistics`, errdisable recovery, port ACLs on switch ports, `curl` or `ssh` on the PCs.
Checks: t_rs3.js (164 tests) beside t_rs.js (88) and t_rs2.js (124), unchanged; check-rs.js (280 steps, 60 tasks, and 138 other
answers in rscases.json, 43 of them new: 9 right and 34 wrong, each wrong one naming its message); check-all, check-spell, check-choice
and check-blink clean; t_term.py 124 (six new: a named list's prompt and the task waiting until the list is used, a standard named list
with a numbered line, channel-group's Port-channel coming up and the task completing at the summary). Walked: the 12 new lessons in the
terminal, right and wrong (64 wrong answers), and the same in the script view; Levels 1 and 2's 27 lessons right and wrong (144 wrong
answers) in the terminal and right in the script view, as before; console clean each time. layout.py 320 clean (1,112 screens); sweep.py axe
0 problems.
Next: Level 4 (rs13 to rs16), routing that looks after itself. OSPF wants a link-state database on each router and an SPF over the
routers' interfaces (route() already takes a list of routes; O routes would sit beside S and C, with [110/cost], and travel() needs
nothing new); IPv6 wants a second address family on interfaces and a separate route(); a first-hop redundancy protocol can ride on two
routers in the same VLAN (the router on a stick twice); syslog can collect the log lines the engine already writes.

## Fact-check of How computers work and Electronics (11 December 2026)
Read every step of both courses, every level: How computers work's 450 steps (Levels 1 to 5, the project, Now for real), Electronics'
406 (Levels 1 to 4, the project, Now for real), with their project stages, Try it for real cards, Blink's lines, the diagrams' words
and the workbench's own messages about real machines. 27 corrections in all, none to an example's output or a task's answer, so no
model answer, checker or cases file changed, and neither engine.
How computers work (18): history and hardware figures 9, misleading simplifications 7, Blink's lines 2. A NOT gate fed back on
itself (cw3l1) was "fast and steady, one way to make a clock"; a single real inverter settles halfway, and a clock is a ring of an
odd number, three or more (Wikipedia, Ring oscillator). Apollo's computer (cw2l2) was "2,800 chips of one kind"; it was mostly one
kind, with expanders and sense amplifiers (Wikipedia, AGC). "Every Arm instruction is 4 bytes" (cw20l1) now says AArch64, since the
Pico's Cortex-M cores mix 2 and 4 (llvm-mc's Thumb encodings here, Wikipedia's Cortex-M). RISC (cw20l2) began at IBM with the 801
before Berkeley and Stanford (Wikipedia, RISC). A wrong guess on a PC core (cw17l2) costs 15 to 25 ticks by Agner Fog's own
measurements (Skylake 15 to 20, Zen 4 15 to 18, Zen 5 15 to 25, Alder Lake sometimes over 20), not 11 to 20. Today's x86 chips turn
each instruction into one or more micro-ops (cw20l2), "most instructions generate one µop" (Agner), not "break almost every one".
FAT's chains (cw16l3) are FAT's alone: ext4 keeps extents and NTFS data runs (Wikipedia). Also: "every chip has billions of
switches" (cw1l1, and Blink) now says a modern computer's chips; flash wears after one to a few thousand writes (cw16l1); the GNU
tools write x86's pointer as `(%rbx)` (cw9l1, gcc here); a computer mostly maps devices into memory (cw10l2); a trip to memory is one
of the slowest things (cw8l1); most languages, not every one, have locks (cw19l2; Lua's standard libraries have none, run here);
most computers, not nearly every one, run x86, Arm or RISC-V (cw20l1; Arduino's AVR); any two of the RP2350's four cores can run
(cw20l1); the M1's line size, which is disputed, is left out (cw18l1).
Confirmed, among others: gcc 13 and clang 18 here for every compiler output the lessons quote (`add eax, edx`, `sal eax, 3`, `shr`,
`jns`, the test at the bottom at -O0, tri as a loop at -O2, `lea eax, [rdi + rsi]`, `add w0, w1, w0`, `addw a0, a0, a1`, `ldrb w10,
[x8], #1`, the RISC-V byte loop, `lock xadd`, `ldaddal`, `amoadd.w.aqrl`); x86's MOV leaving ZF alone (run here); NASM's `db`, `equ`,
`list + 3` and `[00000000]` in its listing; GNU's `.byte` and `.asciz`; `strace echo hi`; the Year 2038 dates, UTF-8's bytes,
cp1252's cafÃ©, `0.1 + 0.2` and `Decimal(0.1)` in Python; Unicode 17's 159,801 characters; the RP2040's GPIO_OUT at 0xd0000010 (Pico
SDK headers); Zen 4's and Zen 5's L1 data caches (32 and 48 KB, 4 clocks) and Alder Lake's (48 KB, 5); REP SCAS at 2 to 4 clocks a
byte; Pac-Man's level 256, Heartbleed's 64 KiB, the 74181 of February 1970, Kathleen Booth, the Z80's DJNZ, the ARM7's three stages,
the Game Boy Advance's 16.78 MHz, Tejas and the 4 GHz Pentium 4 cancelled in 2004 (Wikipedia); Logisim Evolution's installers with
Java included (its README).
Electronics (9, seven claims): safety 1, hardware 3, prices 1, names 2. The safety card (el1l1) said everything in the course runs
at 3.3 V, but later levels use 5 V and 12 V: it now says this level, and that later ones go to 12 V and nothing higher. A MOSFET's
gate resistor (el9l2, card, choice and why) kept it off "while the pins are still floating at start-up"; an RP2040's or RP2350's
pads come out of reset with their pull-downs on (Pico SDK's pads_bank0.h), so it now keeps the gate off whenever nothing drives it:
no power, starting up, or a loose wire. The Pico (el2l1) is a board built round a microcontroller, not a microcontroller (Wikipedia,
Raspberry Pi). On a Pico W only `"LED"` found the LED; `"WL_GPIO0"` does too (MicroPython's pins.csv), so it says no GP number does.
Resistor prices (el1l3) were low: about £2 to £3 for a hundred of one value, £6 to £10 for a kit of several hundred (search: Digi-Key
UK, The Pi Hut, RobotShop). A bytes object shows any printable character, not only letters (el5l2; MicroPython's objstr.c). Thonny is
"a free editor many people use", not "the one most people use" (el2l2), which nothing confirms.
Confirmed, among others: MicroPython's rp2 quickref (WLAN retrying for ever at STAT_CONNECTING, `ipconfig("addr4")`, I2C(0) on GP4
and GP5, UART pins, the temperature sensor on the fifth channel, RTC's weekday ignored); its source (lightsleep's "sleep too long" past
4,294,966 ms, skipped while the Wi-Fi chip has work, USB kept while mounted, deepsleep as lightsleep then reset, PWRON_RESET and
WDT_RESET only; the four boards' drives of 1408 KB, 848 KB, 3 MB and 2.5 MB; hostnames PicoW and Pico2W; the random seed from the
hardware; underscores in numbers; a soft IRQ's exception printed and the program carrying on; getaddrinfo's -2); micropython-lib
(bundle-networking with requests and ntptime but not umqtt; requests with CERT_NONE); the Pico SDK (4 mA default drive); the RP2350's
E9 erratum fixed in A3 and A4 (Wikipedia); the MCP9808's data sheet (±0.25 °C typical, 0x0054, device 0x04, the resolution register
from 30 to 250 ms, power-up 0.0625 °C; its sample code's `256 - (…)` has the sign the wrong way, and the lesson's `temp -= 256` is
right); the DRV8833's data sheet (coast, reverse, forward, brake, PWM on one input with the other low); Adafruit's 60 mA, 20 mA and
70% of VDD; a Pico 2 at £4.80 (The Pi Hut, search).
Not confirmed: datasheets.raspberrypi.com sends readers to pip.raspberrypi.com, which this workspace can't reach, and
www.raspberrypi.com answers with a challenge page, so the RP2040's 50 mA for all pins together, the Pico's 300 mA from 3V3 and VSYS's
1.8 to 5.5 V still rest on search, as do the RP2350's 5 V tolerance (with IOVDD powered, the ADC pins excepted) and the other prices.
Easy 6502's screen and key addresses and its colour 1 being white (its repository's pages couldn't be found here); Compiler Explorer's
llvm-mca tool; the Nand to Tetris ALU's zr and ng outputs (its site's text couldn't be read through its scripts); the M1's cache line.

## Fact-check of PC hardware (all five levels), Routers and switches (Levels 1 and 2) and IT support (Levels 1 and 2) (11 December 2026)
Read: every step of the three courses (PC hardware 388, Routers and switches 185, IT support 199: 772 steps, with their hints, nudges,
goals and the open projects and Now for real lessons), their project stages and Try it for real cards, Blink's lines, the diagrams'
words and the PC photographs' captions, and the parts list of sim-pc.js. Every example and model answer of IT support and the main
show commands of Routers and switches were run in their engines and read against the real tools' output.
Corrections: 57, in 53 steps and lines. PC hardware 39 (16 facts wrong or out of date, 23 claims softened), Routers and switches 11
(1 wrong, 10 softened), IT support 7 (3 wrong, 4 softened), and one engine fix.
The most important: Windows 11 asks for firmware that is Secure Boot capable, not switched on (pc7l1, learn.microsoft.com's Windows
11 requirements); RAID 10 survives a second failure only in the other mirrored pair (pc10l1, as pc17l1 already said); AM4 arrived
in 2016 (pc1l2, Wikipedia); a laptop's graphics chip is nearly always soldered (pc8l1: Framework Laptop 16's graphics module,
Wikipedia); DDR5 speeds are MT/s (pc5l2, Wikipedia); the UK price of a kWh is about 26p at the end of 2026, not 30p (pc14l1 and
pc14l3, with the quiz's sums; Ofgem's cap of 26.32p, by search); ATX 3.0 and 3.1 supplies both have the 16-pin plug, and adapters,
not only cheap ones, have melted (pc15l2, pc11l2, Wikipedia's 12VHPWR); Reset this PC with Remove everything and Clean data makes
recovery harder, and isn't documented as wiping a BitLocker key (pc16l1, Microsoft's Reset your PC and push-button reset pages);
registered ECC memory won't fit a desktop board (pc19l2, Wikipedia's DDR5); a mistyped word's look-up waits several seconds, not
half a minute (rs1l2, Cisco's note on ip domain-lookup, by search); `Format-List` shows a type's list view and `Format-List *` every
property (it5l2, it5l3 and the it5 stage, PowerShell-Docs); the 10-tries lock-out is for fresh installs of Windows 11 (it4l1, press
reports of Microsoft's change, by search). Softened: "most common" mistakes and culprits, "most boards", memory "sold in pairs", the
shop's "forty" parts (now sixty), 4800 "usually", virtualisation off "on some boards", temperatures where some chips run at 90 to 95
by design, "every network", "best-known" certificates, five vty lines "on a router like this one", Blink's lines.
Engine: sim-win.js's `dir` said drive C had no label while chkdsk, Get-Volume and Win32_LogicalDisk call it Windows; dir now says
"Volume in drive C is Windows" (t_it.js: the header test changed, and a test that all three agree).
Confirmed as they stand (learn.microsoft.com, support.microsoft.com, PowerShell-Docs, Wikipedia): shutdown's 30-second default, ping's
4, tracert's 30 hops, tasklist's MEMUSAGE in KB, taskkill /f, net user's `*`, sfc's four results and DISM before sfc, the execution
policy's Restricted default on Windows clients, Get-PSDrive's columns, Get-SmbMapping's, Windows 10's consumer ESU to 12 October
2027 (so pc16l2's "will soon stop" holds), LGA 1954 not out until 2027 (so LGA1851 is still Intel's newest), the Consumer Rights Act's
30 days, TLER and desktop disks, and msinfo32's BaseBoard Product.
Not confirmed (left, or softened): every IOS message and layout still rests on search results, since cisco.com refuses automated
readers (the list in the Level 2 entry stands); Cisco's clock starting in 1993 (now "a router with no battery-backed clock", from
forum posts and the IOS Cookbook); net user's `Account active  Locked` and `/active:yes` clearing a lock-out (guides disagree; left);
nslookup's timeout lines (forum posts match the engine); DISM's build revision; Get-NetIPConfiguration listing a disconnected adapter
(Microsoft's page says it lists connected interfaces unless -All, while forum outputs show NetAdapter.Status : Disconnected; left as
it is, in it7l1 and the engine); Get-Volume's Windows 10 view (the page shows the older one); chkdsk's read-only stage lines; 5.1's
blank lines; WDAGUtilityAccount on 24H2 and later (a forum says it stays); whether Windows leaves a new monitor at 60 Hz (softened);
SVM's factory default (sources disagree; softened); Ryzen's 95 °C by design (reviewers quoting AMD, by search); the photographed
card's 33 cm.
Checks: check-all, check-spell, check-choice, check-blink and check-new clean; pccases-pc4 103 and pccases-pc5 80 as expected, t_pc4 33,
t_pc5 93; t_rs 88, t_rs2 124, check-rs 185 steps, 40 tasks, 95 other answers; t_it 191 (one new), t_it2 179, check-it 199 steps, 39
tasks, 106 other answers; t_term.py 120. Walked right and wrong, console clean: the 26 changed PC lessons (152 wrong answers), the 8
changed Routers and switches lessons (43), and all 26 IT support lessons (141).
## Electronics, Level 5 (11 December 2026, now live)
Units el17 to el20, Expert: gadgets that don't fall over, on the same practice Pico W. The course's last level.
What went in: ext-el5.js (12 lessons, 94 steps, 25 tasks). Several jobs at once: `asyncio` (built in, and `uasyncio` still works),
`async def`, `await asyncio.sleep()` and `sleep_ms()`, `asyncio.run()`, tasks with `create_task()` and why `main()` has to keep
going, `TypeError: coroutine expected` for a function given without its brackets, `time.sleep()` holding up every task, an
`asyncio.sleep()` with no `await` that waits for nothing; values shared in a dictionary, why tasks can share without locks (a turn ends
only at an `await`), `asyncio.Event` (`set`, `wait`, `clear`), `wait_for()` and `asyncio.TimeoutError`, `gather()` and its answers,
`cancel()`, `CancelledError` and `finally`; build: a desk companion (a heartbeat, a sensing task, a screen, and a button that turns the
page). Gadgets that don't fall over: an uncaught `EIO` from a loose wire, `try` and `except OSError`, why not a bare `except:`, `e.errno`,
`sys.print_exception()` to the screen and to a file, an error log kept to a size with `os.stat()`; stuck but not stopped, the watchdog
(`WDT(timeout=…)`, `feed()`, 8,388 ms on a Pico and 16,777 on a Pico 2, no stopping it, where to feed it, Thonny and the watchdog),
`reset_cause()`, memory (264 KB and 520 KB of RAM, the heap, garbage, `gc.mem_free()`, `mem_alloc()` and `collect()`, a list that only
grows and `pop(0)`, `MemoryError`); build: a logger that keeps going (a header once, rows that skip a failed reading, an error log, the
start's reset cause and a watchdog). Inside the chip and onto a board: PIO (two blocks of four state machines, three on an RP2350,
32 instructions a block), one program read and reasoned about (a 1 Hz blink with `set`, `nop`, delays, `x` and `jmp(x_dec)`, 1,000
cycles on and 1,000 off at `freq=2000`, and about 1,908 Hz as the slowest at 125 MHz), the second core (`_thread`, one more thread only,
`OSError: core1 in use`, a lock, still experimental, `asyncio` usually simpler), shown for reading only; stripboard (0.1 inch, cuts with a
track cutter or a drill bit, a plan on paper), soldering safely (the stand, lead-free solder at about 217 °C, flux fume and asthma,
ventilation, glasses, no food, nothing powered), a good joint and a cold one, headers and sockets, checks before the power; build: a board
that tests itself (lights and a beep, ranges and `scan()`, a report file and a pass or fail light, with the sensor's wire loose). A
complete instrument: a first PCB in outline (KiCad, schematic, layout, design rule check, Gerber files, ordering), a box (standoffs,
strain relief), outdoors (IP65, a cable gland, a Stevenson screen and why the sensor goes outside the box), calibrating with an offset;
staying online (the router off for a while, status back to `STAT_CONNECTING`, joining again by itself, check then send in a `try`,
readings that wait in a list kept to a limit, NTP tried again later); build: a weather station (sense and log, show, report over MQTT
through an outage, then errors logged, a guard task and a watchdog fed only while sensing is alive). Two `oops` cards (coroutine
expected, and the loose wire's EIO), and examples of a stall, a missing `await`, a stuck join and a watchdog reset. Diagrams el-tasks,
el-wdt, el-strip and el-station. Four project stages and four "Try it for real" cards in ext-zzyours2.js. The last build's `why` starts
"That completes Level 5." and ends "That completes Level 5, and the Electronics course."
Engine (src/core/12-micropython.js): `async` and `await`. This Skulpt reads neither, and its generators have no `throw` or `yield from`,
so a program is rewritten line for line before it runs (asyncify: a small tokenizer, so strings and comments are left alone): `async def`
loses its `async`, `await x` becomes `_lp_aw(x)`, and a call to a coroutine function, `f(…)` or `obj.f(…)`, becomes `_lp_co(f)(…)`, which
gives a coroutine object (`<generator object 'f' at …>`) without running it; only functions of the program itself count (`__main__`),
so `asyncio.run` stays itself. MicroPython's "'await' outside function" is kept, a plain `def` that awaits is a coroutine as MicroPython
allows, and `async for` and `async with` stop with words of the practice board's own. Each task is a thread of Skulpt's suspensions:
`_lp_aw` on something that must wait gives back a suspension of the board's own, the event loop keeps it, and resumes the task when
it's due, so `try`, `finally`, return values and exceptions all work as in Python. The loop follows extmod/asyncio/core.py: keys in
ticks_ms, earliest first and, at the same moment, in the order queued (MicroPython's stable pairing heap), the clock moved on with the
board's own `tick()` so that timers, interrupts, the watchdog and Thonny's Stop all happen on the way, `run()` ending with its coroutine,
the main coroutine's exception coming out of `run()`, "Task exception wasn't retrieved" with `<Task>` and a traceback for one nobody
waited for, and `set_exception_handler`. `create_task`, `run`, `sleep`, `sleep_ms`, `current_task`, `wait_for`, `wait_for_ms` (cancel, then
`TimeoutError`), `gather` (with `return_exceptions`), `Event`, `Task.done` and `cancel` (passed on to a task it waits on; "can't cancel
self"), `CancelledError` (a BaseException), `get_event_loop`, `new_event_loop`, and `uasyncio`. Awaiting `None` or a number gives
MicroPython's "'NoneType' object isn't iterable". `machine.WDT` (only id 0, "timeout exceeds 8388"): when nothing feeds it in time, in a
sleep, a light sleep, a wait or a read alike, the Pico resets as in Level 4 (WDT_RESET, and the program starts again); a reset stops it
and empties the event loop. `gc` (collect, mem_free, mem_alloc, enable, disable, isenabled, threshold) over a heap of 160 KB: MicroPython's
share (9 KB here), the program's variables walked from its globals in 16-byte blocks (small whole numbers free, as in a pointer), and
garbage left by each line printed, collected by `collect()` or by itself when the heap is full or past the threshold. `sys` as the rp2
port's (`platform` "rp2", `byteorder`, `print_exception(e, file)`, `exit()`, which ends the program quietly), with what Skulpt's own sys
held kept, since `print()` reads its stdout; importing it puts no board on the screen. Tracebacks name each line's function from the
program itself, outermost first, as "main.py", and give ZeroDivisionError MicroPython's "divide by zero". A step's `wifi` can be
[[from, to]]: the router goes off, the link drops, the status falls back to 1, the Pico joins again JOIN after it's back (all logged on
the Wi-Fi row), requests and connections fail as in Level 4, and a message published on a connection made before is lost. A step's
`loose` makes the sensor at 0x18 silent (EIO, and missing from `scan()`). `rp2` (PIO's constants, and a decorator and StateMachine that
stop with "the practice board has no PIO …") and `_thread` (one core here) import, so that a program reads as on a real Pico. The board
gains a Level 5 row (the watchdog's time left, a red light when it resets the Pico, and the free heap as last asked), a watchdog row in
the timeline (running, each feed, each reset), words for both, and EL.view's watchdog, bites and free. Judging: a reset by the watchdog
that the model answer doesn't have (or the other way round) is named before anything else; the watchdog is judged running or off; and
under asyncio a task that starts a moment late at 0 s is judged as a late change anywhere else is. Tips for the new errors.
Older boards draw, say and judge as before: a fingerprint of every example's and model answer's output, error, words, drawings and goal
box for all 361 of Levels 1 to 4 is unchanged, and t_el.js to t_el4.js pass as they were.
App, kept small: `async` and `await` coloured as keywords and `WDT` as built in for mpy (01-languages), the editor's words (`import
asyncio`, `async def`, `await asyncio.sleep(`, `asyncio.create_task(`, `feed()` and so on), a Playground example (two tasks), the new
styles under the Electronics line at the end of style.css, and src/README.md's row for the engine.
Checks: t_el5.js (86 tests) beside t_el.js (91), t_el2.js (143), t_el3.js (82) and t_el4.js (151), all passing; check-el.js (500 steps,
131 tasks, 309 other answers in elcases.json, 55 of them new); check-all, check-spell, check-choice and check-blink clean. Walked: the
12 new lessons right, and wrong (68 wrong answers), console clean, and Levels 1 to 4 right (50 lessons, the project and Now for real
included). Layout clean at 320 px (layout.py, 1114 screens, and its search run on all 208 screens of the new lessons' steps, examples,
goals and misses); accessibility 0 problems (sweep.py axe, and the same scan on every card, board, goal box and first miss of the new
lessons, in both themes, 238 screens).
Checked on 11 December 2026, against their sources: MicroPython's extmod/asyncio (core.py, funcs.py, event.py, task.py, manifest.py with
`uasyncio.py` and opt=3, so asserts are gone), modasyncio.c, py/pairheap.c (stable), objgenerator.c, compile.c ("'await' outside
function", allowed in any function), runtime.c ("isn't iterable", "memory allocation failed"), mpprint.c and obj.c (`<Task>`), ports/rp2
machine_wdt.c (8388 ms, 16777 on the RP2350, "WDT(%d) doesn't exist", "timeout exceeds"), extmod/machine_wdt.c, modmachine.c (the watchdog
runs through a light sleep), mpthreadport.c ("core1 in use", two threads, no GIL), modthread.c (a lock is a context manager), rp2_pio.c
(PIO's constants, "freq out of range"), modules/rp2.py, modgc.c, docs on docs.micropython.org (asyncio, machine.WDT, gc, sys, _thread,
rp2, rp2.StateMachine with 1908 Hz at 125 MHz, the rp2 quickref with the WDT, 125 MHz at boot and "retry to connect forever", the PIO
tutorial with two blocks of four, three on the RP2350, 32 instructions, the nine instructions, delays and wrap, and the 1 Hz example's
sum, constrained.rst on fragmentation), and the cyw43 driver's cyw43_ctrl.c (a disassociation restarts the join). RP2040's 264 KB and
two Cortex-M0+, RP2350's 520 KB and two Cortex-M33 or Hazard3: MicroPython's rp2 page and Wikipedia. Stripboard's 0.1 inch and its
cuts, KiCad (free, GPL; schematic, layout, DRC, Gerber files), IP65 and a Stevenson screen: Wikipedia. SAC solder's 217 °C: Wikipedia.
A good joint and a cold one, and ventilation: Adafruit's guide to excellent soldering.
Through web search only: the Pico H and Pico WH with their headers on (Adafruit's and SparkFun's listings), an iron at 340 to 400 °C for lead-free solder (so the lesson says "well over 300 °C"), rosin flux fume and
asthma (HSE's leaflets, as listed by search), safety glasses because solder spits (university safety guides), five boards of 10 cm for
about $2 and postage costing more, a week or two (JLCPCB's pages and a review), track cutters of 3 to 3.5 mm (RS, Rapid).
Not confirmed: a real Pico W's free heap (search found figures from 187 KB on an RP2040 and nothing firm for a Pico W, so the practice
board's 160 KB and its estimates are its own, and the lesson says so); what a real Pico W's status is while its router is off, and how
soon it joins again (the board follows the cyw43 driver's source: back to connecting, and joining again by itself, in 2 s); the exact
traceback MicroPython prints for a task's exception (it has a frame in asyncio/core.py, which the board leaves out); the docs couldn't
confirm hand-washing advice, so the lesson says keep food away from the bench; Raspberry Pi's own product pages and data sheets couldn't
be fetched from here (their pages are behind a check, and the data sheets redirect to a host not allowed), so the chips' figures rest
on MicroPython's docs and Wikipedia. Not checked: any price for a Pico H or Pico WH, so none is given.
Next: the Electronics course is complete at Level 5. Worth doing later: running PIO programs on the practice board (rp2.py's assembler
is in MicroPython's source, and a state machine of `set`, `nop`, `jmp` and delays would draw its pin on the timeline), `asyncio.Lock`,
`ThreadSafeFlag` and `async with`/`async for` (the rewrite would need to grow), and a second core of green threads like the tasks.

## Fact-check of Python and AI from scratch (11 December 2026)
Python: all 403 steps of the 66 lessons read (every level, the Now for real lesson, the bug hunts, tidy-ups and projects), with the 20
project stages, 16 "Try it for real" cards, Blink's lines and the words of the 15 diagrams. Every example, shown output, "what does this
print" question, model answer and starter was also run in CPython 3.13 and in the app's Skulpt, and the two compared: every example's
output now matches. Corrections to the lessons (3): an `if` block's lines are indented "usually" by four spaces, not "by four spaces"
(the language reference allows any consistent indent; four is the tutorial's and PEP 8's advice); `in` on a set or dictionary is
"usually" O(1) (the FAQ: constant time when the keys' hashes differ); and `*args` collects the arguments given in order, so a decorator
that only takes `*args` can't wrap a call with named arguments, which need `**kwargs` (u19l3). Engine (src/core/02-python.js, tested by
t_py.js against outputs taken from CPython 3.13): the console now shows Python 3.13's words for the errors where Skulpt used Python 2's
or an older Python 3's (`can only concatenate str (not "int") to str`, `missing 1 required positional argument: 'n'`, `KeyError: 'x'`
with its quotes, `cannot access local variable 'score' …`, `'tuple' object does not support item assignment`, `__str__ returned
non-string`, `max() iterable argument is empty`, `ModuleNotFoundError: No module named 'x'`), for the Python and AI courses only (the
practice Pico keeps Skulpt's, which are nearer MicroPython's); and `>>` works on numbers past 32 bits (`(2 ** 40) >> 8` was 0, `3 >> 32`
was 3). Checked against: Python's own docs (Doc/using/windows.rst for the install manager, its Store app and its `python3` alias;
Doc/faq/design.rst; Doc/reference/lexical_analysis.rst; Doc/tutorial/controlflow.rst). Left as they are: ZeroDivisionError always reads
"division by zero" (Python says "integer division or modulo by zero" for `//`, and "integer modulo by zero" for `%`); a SyntaxError
reads "Python couldn't read this line" rather than Python's own detail; an endless recursion stops as running too long, where Python
stops with a RecursionError (the lesson that says so doesn't run its example).
AI from scratch: all 355 steps of the 61 lessons read, with the 20 project stages, 16 "Try it for real" cards, Blink's lines and the
16 diagrams' words, and every example, question and model answer run in CPython 3.13 and in Skulpt. The maths all checks out: every
figure a card quotes (losses, perplexities, counts, 27 ** 6, 50,000 ** 3, the GPT-2 count's 124,318,464 against the 124,439,808 of the
real model, within a tenth of one per cent) matches what Python prints. What didn't: Skulpt's `random` seeded and picked in ways of its
own, so every seeded example and three builds printed numbers that Python itself never would (`random.seed(3)` gave 9 cats where Python
gives 10, and the text generator's and the names model's output differed throughout); and its `round(x, 2)` multiplied first, so
a13l1 showed 1.78 where Python shows 1.79. Engine (src/core/02-python.js, tested by t_py.js): `random` is now CPython's own, the same
Mersenne Twister seeded as CPython seeds it (whole numbers, decimals by their hash, text by SHA-512) with every function written as
Lib/random.py writes it, so a seed gives the same numbers, choices, shuffles and samples as on a computer (gauss() and the other curves
use the browser's sin, log and exp, which can differ in the last digit); and `round()` to places rounds the exact value, half to even.
The practice Pico keeps its own random and MicroPython's multiply-first round(), which py/modbuiltins.c confirms. Lessons updated to
match: a2l3's stage 2 and 3 and a4l3's stage 3 expected output; a6l2's second seed is now 3 (with Python's numbers seed 2 sticks at a
loss of 0.13, where the card says both seeds fall below 0.01); a2l2's temperature example uses seed 17 (seed 7 never picked "dog" at
3, where the card says the others get a real look in). Corrections to the text (11): vocabularies are "tens or hundreds of thousands"
of tokens, not "tens of thousands" (Llama 3's is 128,000, GPT-4's 100,258: Wikipedia), in a1l2, a7l2 and a12l1; embeddings have
"hundreds or thousands" of numbers (GPT-3's are 12,288 long, GPT-2 small's 768: Wikipedia, the transformers GPT2Config); gradient
descent is how every modern language model is trained "in one form or another" (a3l3, and its blurb no longer says "every modern
model"); "many" real tokenisers start from the 256 bytes (byte-level BPE is GPT-2's and RoBERTa's; others start from characters:
Wikipedia); large models need "tens or hundreds of thousands" of steps (GPT-3: 300 billion tokens at 3.2 million a batch, about 94,000;
Llama 2: 2 trillion at 4 million, 500,000); pruning is "often" followed by more training (SparseGPT prunes in one shot); a 4-bit model
is an eighth of its "32-bit" size; the KV cache is used by chat models "built on transformers" (Mamba models such as Falcon Mamba 7B
keep none); speculative decoding "often" drafts with a model of the same family; LoRA's paper names A and B the other way round
(microsoft/LoRA's loralib: `lora_A` is r by d and `lora_B`, which starts at nought, d by r), now said on the card; and the a18 card asks
for a model with "distil" in its name, not one whose name ends in it (DistilBERT). Confirmed as they stand: GPT-2 small's 50,257 tokens
(256 bytes, 50,000 merges and `<|endoftext|>` at 50256, from tiktoken), 768, 12 blocks, 1,024 and 124M (transformers, nanoGPT),
"Attention Is All You Need" (2017), a token as about three quarters of a word (OpenAI's help article), Ollama's seed giving the same
text, AdamW's decoupled weight decay (PyTorch's source), Elo's logistic curve (Wikipedia). Resting on web search alone: GPT-3's 300
billion tokens and 3.2 million batch, Llama 2's 4 million batch, SparseGPT, Falcon Mamba and the OpenAI token rule. Not confirmed from a
source, and left as it stands: that people agree more often when they compare two replies than when they score them (a15l2).

## Fact-check of JavaScript, TypeScript and Lua (11 December 2026)
Every step of the three courses read, all five levels, with their projects, Try it for real cards, Now for real lessons, Blink's lines
and diagrams. Every example, choice, typed answer and model answer was run for real: JavaScript in Node.js 22.23, TypeScript with tsc
6.0.2 (strict, ES2022 with the DOM's types) and Node's own type stripping, spot checks with tsc 7.0.2 (npm's latest), Lua in Lua 5.4.6
and 5.3.6, and in Lua 5.5 through lupa. Each was also run in the app's own engine, and the two compared.
JavaScript (66 lessons, 406 steps): no output in the lessons was wrong, except in how it's laid out. The app prints an array as
`[1, 2]` and an object as `{a: 1}`, where Node.js prints `[ 1, 2 ]` and `{ a: 1 }`, and browsers have consoles of their own. Changing
the engine would change every lesson that prints a list, in three courses, so the engine stays, and the lessons now say so where an
array and an object are first printed (j5l1, j8l1), and the two typed answers that print an array accept Node's way too (j9l2, j10l1).
12 other corrections: `const` stops a name being given a new value, not the array it holds changing, which the course went on to do
(j2l1, and a line in j10l1 where a `const` array is first sorted); `.sort()` puts capitals before small letters (j10l1); semicolons
can usually be left out, though it's safest not to (j1l1); arrow functions work the same for most jobs, not all (j9l1); a class whose
balance is a plain property can still be changed from outside, so it's the withdrawal that can't overdraw it (j14l3); and five claims
that were too wide ("every page that reacts", "the most common bug there is", "every code editor", and Blink's "every browser on the
planet" and "every button you've ever pressed"). One slip of the course's own: j17l1 said `.indexOf()` had been used before.
Confirmed: F12 and Command, Option and J for Chrome's console (Chrome's shortcut docs on GitHub, MDN), VS Code as the editor most
people use (75.9% in Stack Overflow's 2025 survey, from Wikipedia), Node's test runner and `node --test`, the books' years in j20l3.
TypeScript (61 lessons, 345 steps): the engine and real tsc 6.0.2 agreed on every type error of every example and answer, and tsc 7.0.2
(npm's latest since July) gives the same error codes; the run output matched Node's but for the same list and object layout, now noted
where TypeScript first prints each (ts1l3, ts10l2). 12 other corrections. Now for real's hello.ts named its variable `name`, which
clashes with the DOM's own `name`: both tsc 6 and 7 refuse it (TS2451), so the learner's "saw no errors" couldn't happen. It's `who`
now (ext-rbridge.js). TypeScript 6 made `strict` the default and stopped loading `@types/node` by itself (its release notes, and both
versions tried here), so the Try it for real cards now turn strict off with `--strict false` (ts5) and pass `--types node` (ts6);
Vitest checks `expectTypeOf` only with `--typecheck` (its docs; ts20). ts1l1 said most editors and build tools run nothing until the
types are right, and the ts-erase diagram said so too: tsc writes JavaScript despite errors, and Node.js doesn't check, so both now
say it's Loop that waits. Also: using a `void` result is refused in a sum or a test, not everywhere (ts2l2); `tsc --init` turns on
`noUncheckedIndexedAccess`, so a `Record` lookup isn't always assumed present (ts6l2); since 5.5 a check with no return type is a
type guard by itself (ts11l2, the 5.5 release notes); objects keep insertion order too, except keys that look like numbers (ts14l1,
MDN); `toSorted` is ES2023, which Loop's ES2022 types refuse (ts14l2); Blink's "most big web apps" became "many".
Lua (61 lessons, 345 steps): every example and answer gave the same output in the app's Fengari as in real Lua 5.4.6, and 5.3.6 and
5.5 agree with it, so "any version from 5.3 on runs everything" holds. The one difference: 5.4 adds "(for iterator 'for iterator')"
when a for loop is handed something it can't call (lu18l1's oops example, and two starters), which no lesson quotes. 11 corrections.
lu8l2's example of `error(msg, 2)` printed no line at all, because the call was `return area(…)`, a tail call that leaves no line to
blame (5.3 and 5.4 alike): the call is kept in a local first now, and it blames line 9, in the app and in real Lua. `package.path`
ends with the current folder, rather than starting with it (lu12l1; Lua 5.4's luaconf.h and Debian's 5.3 and 5.4). In 5.3,
`math.random` gives the same number every run unless seeded, where 5.4 seeds itself (tried, and lmathlib.c), so Now for real's random
secret says so. `io.open` on a missing file gives three things, not two (Try it for real, lu8). Two tables can be equal through
`__eq`, which Unit 9 teaches (lu6l2). Caesar's is one of the simplest codes, not the oldest (lu13l1; Wikipedia's Caesar cipher and
History of cryptography). `%w` is a letter or a digit (lu13l2). A stack finds a path but not always a shortest one (lu14l3). Neovim
and LÖVE build in LuaJIT, not a Luau of their own (lu1l1; Neovim's lua.txt, LÖVE's build files). Blink: `repeat` ends with `until`,
not `end`, and three topics aren't "the whole of Lua".
Confirmed as they stand: Lua's 1993 and its name (Wikipedia), LuaJIT has no `//` and has `unpack` (LuaJIT 2.1 through lupa), Lua 5.5
refuses a change to a for loop's variable, `winget install DEVCOM.Lua` (winget-pkgs' manifest: Lua 5.4.6 with `lua` and `luac`),
`sudo apt install lua5.4` gives `lua`, the VS Code extension by sumneko (its package.json), assert's messages with and without a line.
No engine was changed. Not confirmed, and left as they were: that Windows 11's terminal app is called Terminal (Microsoft's pages
here don't say), LÖVE's macOS builds using LuaJIT (its CMake file turns it off on Apple), and how a browser's console lays out an
array, which the lessons now leave unsaid. In all: 1,096 steps read in the three courses, plus their 48 Try it for real cards, 60
project stages, Blink's lines and the words of 33 diagrams; 41 corrections (16 JavaScript, 14 TypeScript, 11 Lua), 29 of them in
lessons and 12 in the extras: Now for real, Try it for real, Blink and a diagram.

## Fact-check of SQL, SQL Server and Excel (11 December 2026)
Read: every step of all five levels of the three courses (SQL 65 lessons and 388 steps, SQL Server 64 and 447, Excel 63 and 441: 1,276
steps), with their project stages (60), Try it for real cards (48), Blink's lines, the Now for real and project lessons, and the words
of the 25 diagrams they use. Every SQL example and model answer was run again in Python's sqlite3 (SQLite 3.53): all 233 give what the
lessons show, apart from EXPLAIN QUERY PLAN's notused column, which newer SQLite fills in and sql.js leaves at 0 (no lesson reads it).
Every Excel date, serial number, PMT, IPMT/PPMT, FV, NPER, NPV and IRR figure was worked out again in Python, and all agree.
Corrections, 37 in all. Out of date (4): SQL Server 2025 has `||` (s2l3, s6l2) and a `json` type (t14l2); SQL Server 2025 calls its full
free edition Enterprise Developer (t4lr). Wrong (7): inside a transaction a failed statement isn't undone by itself in SQLite or SQL
Server, so a ROLLBACK does it (s12l1); SQL Server's CHECK error names the rule, table and column, not the test (t11l1); x7l1's
`SORT(…, 1, -1)` was called alphabetical and gives Z to A; Level 1 of Excel taught LEFT, RIGHT and LEN, not MID and FIND (x9l2); SSMS 20
and later connect to a new local server only with Trust server certificate ticked (t4lr); the Excel Now for real card said every
formula works in any Excel, where XLOOKUP needs 2021 or later (x4lr); NOT NULL refuses a missing value, not empty text (s8l2).
Too general (14): MySQL's `/` gives 3.5 (s13l2); SQLite, not just this database, leaves foreign keys off (s17l2); XACT_ABORT acts on
run-time errors, not compile errors (t6l2, t17l1 twice); locks make others wait on SQL Server's usual settings (t6l1); NTILE's bands are
only as equal as the rows allow (s20l1 twice); a second-column index is usually no help (s18l1); `+` fails between text and a number
unless the text is a number (t1l2); a BIT can be NULL (t3l1); built-in functions by name in BYROW in Microsoft 365 (x14l2); #NAME? is
often, not nearly always, a misspelt function (x7l3); Excel keeps a value without `=` as a number or text (x1l1); "inside every phone"
became every smartphone (s4lr). Superlatives softened (8): "the commonest", "the fastest" and "the most common" in s18l3 (twice),
t7l2, t13l1, x12l1, x8l2, and "an instant and a minute" (t7l2). Excel's PivotTable Auto Refresh, which Microsoft 365 Insiders have,
is mentioned beside "it needs refreshing" (x8l2 twice, x15l1). x20l2 now says no error value appears, since Excel's "Formulas which
omit cells in a region" rule can put a green triangle on such a total.
Engine (src/core/09-sql-server.js): broken rules now give SQL Server's own words, as ERROR_MESSAGE() does: Msg 547 with the rule's name
(or one in SQL Server's pattern, CK__orders__qty__F0A21F42, its hex worked out from the names so that it stays the same), the database,
table and column, for CHECK, FOREIGN KEY and REFERENCE; Msg 2627 PRIMARY KEY or UNIQUE KEY with the duplicate value when it can be read
off an INSERT … VALUES; Msg 2601 for a unique index; Msg 515 with "INSERT fails.". An UPDATE through an alias names the real table. An
engine message that began with SQL Server's words and then explained them (Incorrect syntax near 'LIMIT'. SQL Server uses TOP…; 'LENGTH'
is not a recognized built-in function name. In T-SQL it's LEN.) keeps SQL Server's words as the message, and the explanation becomes
the tip under it. Tests: 18 more in t_tsql5.js (102 pass). The outputs of t6l2 #1 and the error examples of t11l1 and t11l2 changed.
Left as they are, and said where it matters: the SQL and SQL Server practice screens show decimals to two places (s13l2, t12l2 now say
so) and show 19.0 as 19; the SQL screen's "1 row added" is Loop's own; the practice SQL Server leaves out "The statement has been
terminated.". `node check-xl.js --all` reports 6 Level 1 and 2 examples that show a deliberate error without `oops: true` (as before;
the default run, Levels 3 to 5, is clean).
Sources: sqlite3 itself; learn.microsoft.com for T-SQL (||, json, SET XACT_ABORT, GENERATE_SERIES and WINDOW at compatibility 160,
MAXRECURSION, the error lists 0 to 13999 for every message the engine copies, SSMS's connection defaults); support.microsoft.com for
Excel (each function's versions, the alphabetical list's "(2013)" for ISFORMULA and FORMULATEXT, PivotTable Auto Refresh). By web
search alone: MySQL's division (dev.mysql.com), SQLite on every Android phone and iPhone (sqlite.org), SQL Server 2025's editions and
Basic install, SSMS's certificate error on a new server, Google Sheets' XLOOKUP (2022), GROUPBY on Excel for the web (Microsoft's
October 2024 blog), BYROW with a function's name (Exceljet), and the omitted-cells rule.
Not confirmed: whether Excel 2024 takes a built-in function by name in BYROW (so the lesson says Microsoft 365); GROUPBY and PIVOTBY on
Excel for the web (their support pages list Microsoft 365 only; left as the lesson had it); SQL Server's exact rule for the letters
and hex of a system-made constraint name (the engine follows published examples: table to 9 letters, column to 5); whether Excel's
omitted-cells rule flags the x20l2 example.

## Fact-check of HTML & CSS, React, Next.js and Cloudflare (11 December 2026, now live)
Every step of the four courses read, all five levels: 1,600 steps (HTML & CSS 378, React 415, Next.js 384, Cloudflare 423), with their
project stages, Try it for real cards, Now for real lessons, bug hunts, tidy-ups, open projects, nudges, Blink's lines and the words of
their diagrams. 49 corrections, made in 60 places (HTML & CSS 16, React 11, Next.js 11, Cloudflare 11), by kind: wrong about what a tool
or a browser does 34, overclaimed and softened 7, out of date 3 (a new release), setup steps that a tool now asks about 3, and a page
said to show no errors where the developer tools do 2. One engine change. Sources, in order of trust: React 19.3.1 run in jsdom,
Vitest 5.1, Node 22, and the published next@16.5.1, create-next-app@16.5.1 and create-vite@9.4.0 read in full; then the repositories
mdn/content, reactjs/react.dev, vercel/next.js (docs) and cloudflare/cloudflare-docs (docs and changelog); then web search.
The most important:
- Next.js n6l2: error.js is handed `retry` (stable since 16.3), which fetches the page again; `reset` only redraws what the server sent,
  so a server error comes back. The lesson taught `reset` as "tries the page again". The practice engine (src/app/08-engine-next.js)
  now hands error.js both, each as Next.js does (its own error-boundary.js), tested by two new cases in rxcases-next4.json, for which
  rxcases.py now lets a case bring a flow of its own.
- Cloudflare c8l2: the cf command-line tool reached 1.0 on 8 December 2026 and is now recommended over Wrangler (the lesson had it in
  beta). c4l2, c10l1: Cloudflare's edge keeps a Worker's own answers only once Workers Cache is switched on, as Level 5 says.
- React r4l1, r6lh: `setName(e.value)` doesn't wipe the box or make it ignore typing: React lets it go uncontrolled, the text stays,
  the state is undefined and React warns (run in React 19.3.1; Loop's React 18.3.1 does the same). r7l1: a change made through a ref
  isn't overwritten on the next draw, only when React next changes that part. r5l2: Strict Mode's second run of each effect in
  development, which Vite's starter switches on, is now said.
- Next.js: a Server Function is reachable with a POST, not at "an address" (n7l1); hooks work only in Client Components, which also
  draw on the server, rather than "only run in the browser" (n5l3, n9l1); a streamed page's 404 keeps 200, with a noindex tag (n20l2).
- HTML & CSS: a missing colon drops a declaration, not the rule (w3l1); an absolute box measures from any positioned ancestor (w10l1);
  min(), max() and clamp() take sums as well as calc() (w15l1); transition has a fifth, rarer part (w19l2); developer tools do flag
  invalid CSS, so the page, not the browser, is silent (w6lh, w12lh); Lighthouse is in Chrome and Edge only.
- The Now for real lessons: create-vite asks about a linter, DevTools and starting at once, and create-cloudflare offers to deploy at
  once; both now say to answer No. Safari's Inspect needs its developer features switched on.
Confirmed as written (a selection): React Compiler 1.0 (7 October 2025), useEffectEvent in 19.2, error boundaries still classes,
Vitest's "expected +0 to be 1"; cacheLife's profiles and 15-minute default, updateTag and revalidateTag(tag, "max"), after() stable since
15.1, proxy.js since 16, preload replacing priority, dynamicParams unavailable with Cache Components, the automatic 405, OPTIONS and
HEAD, create-next-app's Cache Components default; waitUntil's 30 seconds, KV's limits, D1 refusing BEGIN, Queues' defaults, Durable
Object hibernation after 10 seconds, Workers Cache's rules, the rate limiting binding's 10 or 60 seconds; 1 man in 12 colour blind.
Not confirmed, and left as it was or softened: how many sites set border-box on everything ("many", from "most"); whether removing
the focus outline is among the commonest accessibility faults ("a common"); that a missing useActionState argument is the most common
mistake ("a common"); whether "href" stands for hypertext reference (widely said, never in MDN). The practice Next.js and Cloudflare
engines were not compared message by message with the real ones, beyond Response.json's refusal of a 204, which matches Node exactly.
Checks: check-all, check-spell, check-choice, check-blink clean; check-rx.py react and next (Level 3) 0 failures, and every level
showing only the old structural notes on the bridge and open lessons and n3l3's deliberate error; rxcases react4 56, react5 45, next4
35, next5 54, all as expected; check-cf.js --all 0 failures; cfcases cf4 29 and cf5 53 as expected; t_cf5.js 63 passed; check-new.js
0 failures. Walked right and wrong, console clean: the 13 HTML & CSS lessons, 10 React, 9 Next.js and 10 Cloudflare lessons changed.
## After Version 59: IT support, Level 4 (11 December 2026, now live)
Level 4, Advanced: security, sign-in and support at a distance. The learner arrives from Level 3 able to look after Windows, and leaves
able to read Microsoft Defender's state and remove malware in a safe order, check the firewall and BitLocker, tell how a PC is joined,
deal with a domain lock-out properly, and let people in, or help them, from a distance.
What went in: ext-it4.js (units it13 to it16, 12 lessons, 91 steps, 20 tasks): malware and Microsoft Defender (the signs, Get-MpComputerStatus
with Select-Object and Format-List, signature age, Update-MpSignature, Start-MpScan quick and full, Get-MpThreat and its IsActive and
DidThreatExecute; the order of removal in our own words, Get-MpThreatDetection's ActionSuccess and AdditionalActionsBitMask, Defender's own
log and 1116, 1117 and 1118, quarantine with Disable-NetAdapter, Disable-ComputerRestore deleting the restore points, a full scan,
Remove-MpThreat and Defender Offline, putting it all back, and teaching the user about .exe names; build: an invoice that wasn't, in three
stages of the order); the firewall and BitLocker (three profiles and Windows' default of blocking unasked-for traffic in, the network's
category with Get-NetConnectionProfile, Get-NetFirewallProfile as a table, a profile switched off and Set-NetFirewallProfile, a Public
office network and Set-NetConnectionProfile; BitLocker and the TPM, manage-bde -status and -protectors -get, the 48-digit recovery key
and its ID on the recovery screen, where keys are kept, checking who's asking, Get-BitLockerVolume, Suspend-BitLocker -RebootCount 1
before a firmware update; build: before the firmware update); domains and sign-in (a domain and what a domain controller does, whoami,
systeminfo and %LOGONSERVER% in a domain, dsregcmd /status for a domain, for Entra ID and for hybrid, gpresult /r naming the domain's
policies, net user /domain; lock-outs and resets done properly: identity first, unlock rather than reset when the password is known,
Enter-PSSession DC01, Get-ADUser -Properties LockedOut, Search-ADAccount -LockedOut, DC01's 4740 with its Caller Computer Name,
Unlock-ADAccount, Set-ADAccountPassword -Reset with its two prompts, Set-ADUser -ChangePasswordAtLogon; build: locked out every
morning); support at a distance and on the move (Remote Desktop: business editions only, Settings, TermService, port 3389, the Remote
Desktop Users group, never 3389 to the internet, its firewall rules switched back on; Quick Assist and the scam call; PowerShell
remoting in outline, WinRM on 5985, Enable-PSRemoting, Invoke-Command for Level 5; Wi-Fi profiles with netsh wlan show profiles and
show interfaces, forgetting the guest network, laptops, MDM and selective wipes; build: ready to be reached). Oops cards: a firewall
profile switched off, Remote Desktop's rules switched off.
ext-zzyours2.js: four more stages of A support kit of your own (Defender on file, the firewall and the key, a lock-out checklist, help from
a distance) and four Try it for real cards. figs.js: it-mal (the order of removal) and it-dc (a domain controller and its PCs).
Engine (sim-win.js, the part headed "Security, sign-in and support at a distance (Level 4)", with one-line hooks in the shared code, each
marked Level 4). Defender: Get-MpComputerStatus (the 33 properties of Microsoft's own example, in its order, with a note that a real PC
lists more), Update-MpSignature (needs the internet), Start-MpScan (QuickScan by default, FullScan, CustomScan), Get-MpThreatDetection and
Get-MpThreat (CIM lists, properties in alphabetical order), Remove-MpThreat, Start-MpWDOScan as a note; Defender's Operational log beside
Level 3's four. @malware: Invoice-0412.pdf.exe in Sam's Downloads and running, Trojan:Win32/Invoicer.A (a made-up family in Microsoft's
naming pattern), detected by real-time protection, quarantine failed with 0x80070020 (the file in use), a full scan asked for; a full scan
or Remove-MpThreat ends the program, quarantines the file and writes 1117. Disable- and Enable-ComputerRestore (administrators only;
switching off deletes the restore points, Checkpoint-Computer makes none while it's off, and numbering carries on). The firewall:
Get-NetFirewallProfile (-Name or -Profile), Set-NetFirewallProfile -Enabled, Get-NetConnectionProfile (Private for the office, Public
for an unidentified network, DomainAuthenticated in a domain, LocalNetwork without the internet), Set-NetConnectionProfile, and Remote
Desktop's three rules: Get-NetFirewallRule, Enable- and Disable-NetFirewallRule, one at a time or as a group. BitLocker: manage-bde
-status and -protectors -get (TPM with PCR 7, 11, and a recovery password whose six-digit blocks are multiples of 11, as real ones are),
Get-BitLockerVolume with Microsoft's two-line table and its list, Suspend-BitLocker counting down restarts (0 until Resume-BitLocker; a
shut down doesn't count), Resume-BitLocker; turning it on is a note. A domain (@domain [NAME locked]): office.example, NetBIOS OFFICE,
DC01 at 192.168.1.5, which answers ping and DNS (ipconfig's DNS server becomes DC01) and WinRM on 5985; whoami, systeminfo, Get-CimInstance
Win32_ComputerSystem, Get-ComputerInfo, %LOGONSERVER%, %USERDOMAIN% and $env:USERDOMAIN; net user /domain (and System error 1355 in a
workgroup); gpresult /r with the domain's policies; dsregcmd /status for a workgroup, a domain and @entra (Device State, Device and
Tenant Details, User State, SSO State, as Microsoft's samples lay them out). Enter-PSSession DC01 (administrators only, with 5.1's
access-denied error for Sam) opens a session with the [DC01]: prompt in C:\Users\ITAdmin\Documents, where the ActiveDirectory cmdlets
run: Get-ADUser (alphabetical list; -Properties LockedOut and a few more; -Filter *), Search-ADAccount -LockedOut and -AccountDisabled,
Unlock-ADAccount, Set-ADAccountPassword (with -Reset, the desired password twice; without it, the current one first; a star for each
letter typed; -NewPassword with ConvertTo-SecureString), Set-ADUser -ChangePasswordAtLogon, and Get-WinEvent on DC01's own logs (a password question can now show a star for each letter typed, as
5.1 does; the run's one-line hook), whose
Security log holds two 4740s for jo from RECEPTION-PC; anything else there is a note; exit and Exit-PSSession come back. @rdp [rules off]:
Remote Desktop on, TermService running after restarts. @wifi: a Wi-Fi adapter on Office-Staff, with Office-Guest saved; netsh wlan show
interfaces (a few lines left out, said so), show profiles, delete profile, connect; ipconfig, Get-NetAdapter, Get-NetIPConfiguration and
Get-NetConnectionProfile list it too. @fw off PROFILE and @public. quickassist, wf.msc and firewall.cpl are windows that can't open.
Judging also compares Defender's active threats, updates and scans, System Restore, the firewall's profiles, the network's category,
each Remote Desktop rule, BitLocker's suspension, the domain's accounts (locked, password, change at sign-in), the Wi-Fi profiles, and
whether the window ends in the session on DC01; Level 4's checks come before Level 3's, and the trojan's program is judged as Defender's
threat. Two shared messages were put right: wanting the adapter off now says the PC is still on the network (it used to say the
opposite), and a missing built-in group with spaces in its name is quoted in the command it suggests.
App: the terminal's suggestions gain Level 4's commands (10-editor.js), and manage-bde, dsregcmd and netsh are coloured as commands
(01-languages.js). The run's password prompt can show a star for each letter (Set-ADAccountPassword), as 5.1 does.
Levels 1 to 3 are untouched, checked rather than assumed: every Level 1 to 3 example, model answer and every first part of one, starter,
case and open project, run live and not, through the base commit's engine and this one: the same screen, error, outputs, questions,
verdict, goal, help, tip and end state. Only single commands that Level 4 adds differ, all on purpose: netsh wlan, manage-bde, dsregcmd,
Enter-PSSession, Get-NetFirewallProfile, Get-WinEvent -ListLog * (Defender's log), echo %USERDOMAIN% and %LOGONSERVER% (now expanded,
as Windows does), and Get-Command's full list.
Checked on 11 December 2026 on learn.microsoft.com (read with curl): Get-MpComputerStatus's example (its 33 properties and their order),
Update-MpSignature, Start-MpScan's ScanType values, Get-MpThreat and Get-MpThreatDetection, Remove-MpThreat, the MSFT_MpThreatDetection
and MSFT_MpThreat classes (ActionSuccess, AdditionalActionsBitMask 4 as FullScanRequired, ThreatStatusID 102 as QuarantineFailed,
CategoryID 8 as Trojan, SeverityID 4 as Severe), the malware naming scheme (Type:Platform/Family.Variant), Defender's event IDs 1116,
1117, 1118 and 2000 and their wording, what a quick scan looks at and a full scan taking hours, Defender Offline running outside Windows in
about 15 minutes; Windows Firewall's three profiles, Domain never set by hand, Public the default for unidentified networks, blocking
unsolicited traffic in and allowing traffic out, Get- and Set-NetConnectionProfile; manage-bde -status's layout (Microsoft's own sample),
-protectors -get's layout (a sample in the recovery guide), Get-BitLockerVolume's table and list, Suspend-BitLocker's RebootCount (1 when
left out, 0 until Resume-BitLocker) and Microsoft's advice to suspend before a firmware update, the 48-digit recovery password, its key
ID on the recovery screen, keys in a Microsoft account, Entra ID or AD DS, and the help desk's process (identity first); device encryption
switching itself on; dsregcmd /status's sections and its join states, hybrid included; Enter-PSSession's [Server01]: prompt, exit and
Exit-PSSession, WinRM on 5985; Unlock-ADAccount, Set-ADAccountPassword's prompts (Microsoft's example), Search-ADAccount -LockedOut;
Remote Desktop's requirements, Settings, System, Remote Desktop, the Remote Desktop Users group and Network Level Authentication; Quick
Assist's Ctrl+Windows+Q, the helper's Microsoft account, the time-limited code, Allow, the separate request for control, the helper
having the sharer's rights; "Microsoft doesn't ... make unsolicited phone calls ... to fix your computer" (the support scams page).
From searches: the malware removal order of the A+ objectives (sources differ on how many steps it is, so the lesson gives no number),
disabling System Restore deleting the restore points (Sony's support pages), Get-NetFirewallProfile's properties and NotConfigured values,
Get-NetConnectionProfile's six properties, the "User profiles" heading and "All User Profile" lines of netsh wlan show profiles, and
'Profile "..." is deleted from interface' (a Sony support page).
Not confirmed (from memory): manage-bde's two heading lines and its "Disk volumes that can be protected with" line, the TPM's "PCR
Validation Profile: 7, 11 (Uses Secure Boot for integrity validation)", and a suspended drive showing only "Protection Off"; that
Suspend-BitLocker returns the volume; Get-NetFirewallProfile's property order, and Remote Desktop's rule names, descriptions and Status
line; the alphabetical order of CIM objects' properties (Get-MpThreat, Get-MpThreatDetection) and Get-ADUser's; Search-ADAccount's
properties; Defender's events' level (Warning for 1116 and 1118) and their detail lines; the Enter-PSSession error for an account that
isn't allowed, and C:\Users\ITAdmin\Documents as the session's starting folder; net user /domain's layout, its "User accounts for
\\DC01.office.example" and System error 1355; gpresult's distinguished-name line and "Windows 2008 or later"; netsh wlan's interface
lines, the "Group policy profiles (read only)" heading, quotes round the interface in the delete message, and the connect and not-found
messages; Set-ADAccountPassword asking again when the two differ, and "The specified network password is not correct." for a wrong old
password; Get-ADUser's identity error. Left out: Get-NetConnectionProfile's DomainAuthenticationKind (newer builds may show it), dsregcmd's
Device Name line and diagnostic sections, manage-bde -on and -protectors -adbackup (taught in words), Set-MpPreference, netsh advfirewall,
netsh wlan show profile's settings and key=clear, Intune itself. The threat's family, the PCs' version numbers, GUIDs and SIDs, and the
domain's accounts and policies are the practice PC's own.
Checks: t_it4.js (212 tests) beside t_it.js (190), t_it2.js (179) and t_it3.js (180), unchanged; check-it.js (380 steps, 79 tasks, and 195
other answers in itcases.json, 42 of them new: 14 right and 28 wrong, each naming its message); check-all, check-spell, check-choice and
check-blink clean. Walked: the 12 new lessons right, and wrong (61 wrong answers), in the terminal and in the script view, and Levels 1
to 3's 38 lessons right in both, console clean each time. t_term.py (139 pass) gains a session on DC01 and its prompt, a password asked
for and shown as stars, a reset that wasn't needed refused at Check with its reason, a domain build carried into stage 3 still on DC01,
and netsh in a task that waits for the list again (which found, and fixed, the first listing counting as the last). layout.py clean at 320 px (1,120
screens); sweep.py axe 0 problems, with the two new diagrams.
Next: Level 5 (it17 to it20), many PCs and the desk itself. The engine has a start: Enter-PSSession and a domain give Invoke-Command a
place to run across PCs (RECEPTION-PC is named in DC01's log, and could be a second machine to reach), Defender, the firewall and
BitLocker are objects a report can gather with Export-Csv, and the domain's accounts make a new starter's account and groups a natural
script; winget and Autopilot have no engine yet.

## Fact-check of Linux and Git & GitHub (11 December 2026, now live)
Linux, all five levels: 453 steps read (64 lessons, with the bug hunt, the tidy-up, the project and Now for real), and its 20 project
stages, 16 Try it for real cards, Blink's 15 lines and 10 diagrams. Every example was also run in real bash 5.2 and GNU coreutils 9.4
on Ubuntu 24.04 (a copy of the practice machine's home folder, user sam, host loop, en_GB.UTF-8), and its output compared with the
practice machine's. The systemd parts were checked against systemd 255's source (Ubuntu 24.04's version) and man pages, the services'
descriptions against Ubuntu 24.04's own unit files, cron against its source, sudo against `visudo` 1.9.15 and the sudoers manual.
Corrections, 22 in all. The model answers: the health check (lx16l2#6, lx16l3) pulled failed services out with
`grep -oE '^[a-z-]+\.service'`, which finds nothing on a real machine, where a failed unit's line starts with a dot, so a real health
check would always have said "services ok"; it now matches anywhere on the line. Claims: systemd has looked up a bare `ExecStart=`
name in the system's own folders since version 239, so `ExecStart=python3 …` works and the spot-the-bug card (lx12l2#6) now has a
script named without its path; cron starts jobs in your home folder and only searches /usr/bin:/bin (lx7l3, two cards); plain `grep`
patterns are regular expressions too, `-E` only extends them (lx13l1); in awk `$5 == /^4/` doesn't compare with the text of the
pattern (lx13l2); 2 isn't the usual exit code for a wrong option (most coreutils give 1; lx14l2, lx20l1); systemd restarts a service
only when told to (lx12l2); `rwX` also gives x to a file that already has one (lx18l1); swap in use only usually means memory ran
short (lx19l1); Linux does have a rename command, so the card no longer says it hasn't (lx2l2); "most Linux machines are servers"
became "most Linux servers have no screen" (lx8l2), and ssh accepts 400 as well as 600 for a key; leaving out scp's colon copies on
this machine, which with a slash on the end is an error, not an oddly named file; a Mac runs the everyday commands, but has no `apt`
and no systemd (lx4lr). Disclosures where the practice machine shows less than the real tool: `ps aux`'s columns, apt's progress,
and `systemctl status`'s start time and log lines. The ls -l diagram now has the link count it skipped.
The practice machine, made to print what the real tools print (tests in t_sh5.js, 49, and the older tests brought up to date):
head and tail ("cannot open 'x' for reading", and a heading for each of several files), wc (carries on past a missing file, and
pads its columns as GNU's does), sort, less and more in their own words; ls -l counts a folder's links and its total in disk blocks;
du counts 4 KiB blocks, lists the folders inside without -s, and takes -a and -c; `df -h` writes 9.0G; tree 2.1.1 counts the folder
it started from; mktemp makes files only their maker can read; jobs marks the job before the newest with -; plain ps names each
program without its arguments and lists itself; bash -x shows ++ inside `$( )` and quotes words with spaces; a script's own errors
name the script and the line (`./tidy.sh: line 2: cd: …`); `set -u` stops a script, and catches `$1` when nothing was given;
`diff -u` puts each file's time beside its name; systemctl list-units and --failed have systemd 255's columns, dot, legend and
count, with --plain and --no-legend, and leave stopped services out without --all; `status` names the unit file and its preset;
journalctl writes "Dec 06"; ssh-keygen's public key is the length of a real one. The Networking and Ethical hacking courses run on
the same machine: their checks, cases and walks pass as before, with three tests' dates and one test's columns brought up to date.
Not changed, and noted: Ubuntu 24.04's rsyslog writes /var/log/syslog and auth.log with ISO 8601 times (Debian's rsyslog changelog,
since bookworm), where the practice files have the traditional "Dec  6 09:58:01" (changing it would reach into all three courses'
logs and tasks); `ss -tln` shows fewer columns than the real one (Networking's part of the machine); `cat -n` puts two spaces where
GNU puts a tab (they look the same); a script's syntax errors still say bash rather than the script's name and line; the private key
file holds a sentence, not a real key, and so is smaller than a real one. From web search alone: Linux on about 62% of the websites
whose system W3Techs can see, with Unix-like systems as a whole on about 92% (so "most of the world's web servers" stands).
Git & GitHub, all five levels: 425 steps read (63 lessons), and its 20 project stages, 16 Try it for real cards, Blink's 15 lines and
13 diagrams. Each kind of command the lessons show was run in real git 2.43 (with init.defaultBranch main), and the practice
terminal's words compared with git's own source on GitHub (master, December 2026), gh's source (cli/cli), and GitHub's documentation
(github/docs). Corrections, 15. The ones that would have bitten on a real machine: today's Git (git 2.43, tried here) stops a `git pull`
that has to combine two lines of work and asks how, unless `pull.rebase` is set (g4l2 now says so); a new repository's first branch is master
unless `init.defaultBranch` says main (g3l1); Now for real (g4lr) now sets both, has GitHub's Add README switch where a tick box
was, and says that only Git for Windows opens a browser to sign in (`gh auth login` elsewhere, as GitHub's docs recommend); a branch
protection rule lets the repository's administrators push past it unless told not to, so "turned away, whoever makes it" (g19l1)
and the Try it for real card for unit 19 now say so, and the card uses a ruleset. `actions/checkout@v4` is now `@v6`, as GitHub's
docs use (the action itself is at v7). The hint for g16l3's second step gave a different command from the task's. "Most projects",
"most teams" and "most software" are now "many" and "much". A card in the first lesson says what the practice terminal leaves out
(hints, dates, full IDs), and the Actions lesson what gh shows besides.
The practice Git, brought nearer the real one (tests added to t_git.js, 133 now): the names beside a commit come in git's order
(HEAD and its branch, then tags, then remote branches, then other branches); `log --stat` and `diff --stat` show each file's count of
lines and the totals, where they said "modified" and "new file"; the detached HEAD note is git's own, in place of words of its own;
a squash merge of a branch that's simply ahead reports a fast-forward, as git does; fetch and pull print the address without .git
and line the arrows up; a cherry-pick makes a commit with an ID of its own; a rejected push gives git's whole hint; leaving a
detached HEAD (`git switch -`, `git bisect reset`) says where it left; bisect's answer ends with the commit's changes; `gh run view`
opens with gh's own header and ends with the run's address.
Not changed, and noted: the practice Git still leaves out hints in brackets, dates, line counts after a commit or merge, and full
IDs (said in the first lesson); a pull that needs a merge merges without `pull.rebase` being set (said where it happens);
`origin/HEAD` after a clone, the repository's own core.* settings in `git config --list`, and push's progress lines aren't shown;
`git branch -d`'s refusal is worded as git 2.42 and earlier word it; gh run list has no ELAPSED or AGE columns, and log lines no
times. From web search alone: Git 2.44's date, 23 February 2024 (the change itself is in its release notes); keys in public commits
being found and used within minutes (Comparitech's and Palo Alto Networks' experiments).

## Fact-check of Networking and Ethical hacking (11 December 2026, now live)

Every step of both courses read, all five levels: Networking's 65 lessons and 459 steps, and Ethical hacking's 65 lessons and 433
steps, with what each example and model answer shows on the practice machine, their "Try it for real" cards, project stages, Now
for real and project lessons, Blink's lines and the diagrams' words. 39 steps corrected (15 in Networking, 24 in Ethical hacking)
and eight changes to the practice machine (src/sim-sh), which change what 51 lessons show.
Checked against the real tools in this container (Ubuntu 24.04: iputils ping 20240117, iproute2 6.1, curl 8.5.0, OpenSSL 3.0.13,
nginx 1.24.0, dnsmasq 2.91, GnuPG 2.4.4, OpenSSH 9.6, ufw 0.36.2 and its Python source, sha256sum, nc), and against source on GitHub
(iputils' ping_common.c and ping_output.c, curl's cf-ip-happy.c and strerror.c, systemd's resolvectl.c v255 to v259 and logs-show.c,
OpenSSH's sshd_config.5), the Ubuntu 24.04 rsyslog package's changelog and rsyslog.conf, Ubuntu's 25.10 and 26.04 release notes,
www.legislation.gov.uk (Computer Misuse Act 1990 s.1, with no outstanding changes), ico.org.uk (72 hours), www.ncsc.gov.uk (7726,
report@phishing.gov.uk, Report Fraud on 0300 123 2040, Police Scotland on 101, haveibeenpwned.com) and www.gov.uk (159; Report
Fraud replacing Action Fraud from 4 December 2025; fraud the most common crime). OWASP's ranking of injection (3rd in 2021, 5th in
2025) rests on web search of owasp.org's own pages, which can't be read from here.
The practice machine, changed (tests in t_net5.js and t_sec4.js): `ping` prints as iputils does (the time taken, loss as `37.5%`,
`rtt min/avg/max/mdev` with three decimals, round trips with fewer decimals the longer they are); `ufw` keeps rules in the order
they were added and the first that matches wins, as ufw's iptables chain does, with `ufw insert N`, "Skipping adding existing rule"
and "Rule updated" (the sim used to let any rule naming a caller beat a port rule, so a deny added after `allow 22` seemed to block
ssh; the judge now compares the rules as a set plus what they let in, and says when only the order is wrong); `gpg` adds the
"trustdb created" line, and heads a list of every key with the keyring's name but not a list of keys asked for by name (so `gpg
--fingerprint | sed -n 2p` gives dashes on a real machine; the judge accepts a key list with or without the heading); `resolvectl`
says "resolve call failed:"; nginx's own error pages count their CR LF line ends (a 502 is 166 bytes); `nc` names ports as Ubuntu's
/etc/services does (8080 http-alt, 3306 mysql, and none for 9100), also from the NAS; `ss -p` names the program (sshd, cupsd);
curl's connection failures read as curl 8.5's ("after 0 ms: Couldn't connect to server"), with a tip for them.
Most important corrections: sc8l3 and sc12l1 denied an attacker's address after `allow 22`, which on a real ufw leaves ssh open to
them (now the deny comes first, or `ufw insert 1`); sc15l2 and sc15l3 read gpg's fingerprint as the second line of `gpg
--fingerprint`, which on a real machine is a row of dashes (now the key is named); sc2l3 said modern ciphers have more keys than
there are atoms in the Earth (AES-128's 2^128 is far fewer; now "at least 2 to the power of 128"); sc4l1 said injection has topped
lists of web flaws for twenty years (OWASP has it 3rd in 2021 and 5th in 2025); nw19l2 said Ubuntu keeps time with
systemd-timesyncd (Ubuntu 26.04 uses chrony); nw7l1 said `ufw deny from` refuses an address whatever port it tries (not after an
allow); nw8l1 now reads jitter from ping's mdev; sc12l1, sc18l2 note that Ubuntu 23.04 and later date auth.log lines
2026-12-06T03:10:01.214503+00:00, not `Dec  6 03:10:01`; sc14l1 and sc14l3 note that a real machine has set-user-ID programs under
/usr/lib; sc11l1 notes that a real `ssh-keygen -q` still asks where to save the key and for a passphrase; nw14l2 notes that Ubuntu
reads /etc/ssh/sshd_config.d first and the first value wins. Smaller: a note in each course's first terminal card that real tools
print more detail than the practice machine; curl's progress table when piped (nw2l4, sc7l2); "most" softened to "many" for
break-ins through patched flaws (sc4l2, sc6l1); `grep -c` named where `wc -l` was (nw9l1); 0.0.0.0 in a hosts file (nw9l2);
traceroute's silence at the far end (nw4l1); `ip route add` and a second route (nw11l1); resolv.conf at 127.0.0.53 on "Ubuntu and
many other" systems, not "most desktops" (nw18l2); privacy-minded interface IDs (nw20l1); accounts with `false` as their shell
(sc10l2); British Summer Time lasts more than half the year (sc20l2).
Not changed, and noted: the practice machine still trims `ip`, `ss`, `dig`, `traceroute`, `apt`, `ps` and `ufw status` (no `(v6)`
rows or "Rules updated (v6)"), which the new notes cover; `journalctl` prints `Dec  6` and no `[pid]`, where the real one prints
`Dec 06` and `authwatch[2412]` (shared with the Linux course, so left alone); curl's timeouts read "after 5000 ms", as with a
five-second `--connect-timeout`, which couldn't be tried from here; nginx's default page is 76 bytes, not 615, and its site file is
cut down; the practice SSH keys are 130 and 86 bytes, not about 399 and 90.
Checks: check-all, check-spell, check-choice, check-blink and check-new clean; t_net4 (115), t_net5 (124), t_sec4 (65), t_sec5
(54), t_sh to t_sh4 and t_linux5 passing; shcases for net4, net5, sec4, sec5, linux4 and linux5 all as expected. The Linux course's
examples and answers show exactly what they did before. Walked: the 51 lessons whose text or output changed, right and wrong.
## After Version 59: Routers and switches, Level 4 (11 December 2026, now live)
Level 4, Advanced: routing that looks after itself, and the services around it. The learner arrives from Level 3 with access lists,
NAT, port security, spanning tree and EtherChannel, and leaves able to let routers share their routes, run IPv6 beside IPv4, give PCs a
gateway that survives a router failing, set every clock from one source, keep and send log messages, and find a fault from the cable up.
What went in: ext-rs4.js (units rs13 to rs16, 12 lessons, 91 steps, 20 tasks): routers that share their routes (why static routes don't
last, router ospf and its own mode, router-id, network statements with wildcard bits and area 0, the neighbour coming up as it's typed,
show ip ospf neighbor with FULL, the DR and the BDR, an O route's [110/2], administrative distance against a static route, a statement
that misses, show ip ospf interface brief, ip ospf 1 area 0 on the interface; three routers in a triangle with equal-cost routes and a
cost from the reference bandwidth, ip ospf cost moving a route, auto-cost reference-bandwidth and its warning, passive-interface, and
default-information originate giving O*E2 and a gateway of last resort; build: a third router at the edge joins, hands out its default
route, and PC1 reaches WEB through its PAT); IPv6 (128 bits, the two rules for writing it short, a /64 prefix, 2001:db8::/32 for
examples, ipv6 unicast-routing, ipv6 address, the link-local address made by EUI-64 from the card's address, eui-64; show ipv6 route
with C, L and FF00::/8, ping by either kind of address, ipv6 route and ::/0, a PC's IPv6 ping and ipconfig, a router without
unicast-routing that answers but passes nothing on; build: dual stack on R1); a spare gateway and the right time (first-hop redundancy
in outline: HSRP, VRRP and GLBP named, standby ip, priority and the election, show standby brief, the virtual MAC in the switch's table,
the active router failing and the standby taking over, preempt; an unset clock's *, NTP and stratum, show ntp associations, a switch
taking its time from the router, service timestamps log datetime msec; build: R2 joins R1's HSRP group, takes its time from R1, keeps
its log); finding what's wrong (a message's facility, severity and name, the eight levels, logging buffered and show logging, logging
host and logging trap, logging console; a method from the bottom up, show ip interface brief, traceroute with !H, a neighbour missing for
an area that differs and for a passive interface; build: three faults on R1, a shut link, an area mismatch and an access list on the
wrong interface, found in that order). Oops cards: a network statement that misses, a router without ipv6 unicast-routing, the active
router failing, an area mismatch, a passive link. Diagrams rs-ospf, rs-tri, rs-v6, rs-hsrp, rs-ntp and rs-layers. Four stages of A
router of your own (OSPF on your own router with passive ports, IPv6 on it, two gateways and a time chain on paper, and a fault told in
show logging), and four Try it for real cards (three 2911s in OSPF with a cable pulled, IPv6 at home and in Packet Tracer, HSRP with the
active router unplugged, a home router's log and Packet Tracer's SYSLOG service).
Engine (sim-rs.js, the parts headed Level 4). OSPF: router ospf PID with (config-router)#, router-id, network A W area N (host bits under
the wildcard cleared, a second area refused), passive-interface [default] and no passive-interface, default-information originate
[always], auto-cost reference-bandwidth with IOS's warning, log-adjacency-changes and maximum-paths taken; ip ospf cost and ip ospf PID area
A on an interface (which starts the process). A process picks its router ID as it starts (router-id, or the highest address on an
interface that is up) and keeps it; a router-id typed once an interface is in OSPF says "Reload or use clear ip ospf process", and clear
ip ospf process asks before it starts again. At each moment time passes (after every command, and between set-up lines) the neighbours
are found on each network (same area and network, neither end passive), the DR and BDR chosen by router ID, an SPF run from each router
with equal-cost paths kept, the default route handed out as an E2 route of cost 1 by a router that has one, and every adjacency that
comes or goes logged at both ends (%OSPF-5-ADJCHG, LOADING to FULL; FULL to DOWN with "Interface down or detached" or "Dead timer
expired"). route() uses O routes after static ones, which win a tie as their distance does; pings, access lists, NAT and DHCP's relay follow
them without change. show ip ospf neighbor, show ip ospf interface brief, show ip route ospf (and static, connected), O and O*E2 lines
with a second line for an equal-cost path, the router ospf block in the running configuration. Neighbours know each other's card
addresses, since OSPF's exchange is sent to each one's own address. IPv6: addresses parsed and written short (capitals for IOS, small
letters for Windows), ipv6 unicast-routing, ipv6 address X/LEN [eui-64], ipv6 address FE80::X link-local, ipv6 enable, the link-local
address from EUI-64, ipv6 route PREFIX/LEN NEXT-HOP, show ipv6 interface brief and show ipv6 route, routing hop by hop with only routers
that have unicast-routing passing packets on, ping (with "% No valid route for destination"), and PCs given IPv6 by @ip6 PC
ADDRESS/LEN GATEWAY, with Windows' ping and ipconfig lines. HSRP: standby G ip|priority|preempt, an election at each moment (priority,
then address; the standby takes over; a higher priority takes over only with preempt), %HSRP-5-STATECHANGE at each router, show standby
brief, the active router answering for the virtual address and the virtual MAC (0000.0c07.acXX) in the switch's table. The clock: 2.357
seconds a command; show clock with its *; ntp server, a PC set up with @ntp as a stratum 1 server, a synchronised router answering others
one stratum further on, show ntp associations; service timestamps log datetime [msec] or uptime. Logging: every message on every device
is counted and, once asked, kept (logging buffered [size] [level]) and sent (logging host, or logging A.B.C.D; logging trap by name or
number); logging console hides the milder ones; show logging as a C2900 running IOS 15.2 prints it; what a show command prints is never
taken for a new message. traceroute: probes with a time to live, each router's answer, !H where a router has no route on, !A where a list
refuses it, and stars to 30 hops. The judge compares every new setting; OSPF by what it does (which interfaces, in which area, passive,
cost, router ID, reference, default), so network statements, one wide statement and ip ospf on each interface pass alike, and two
answers that each saved what they run pass the save check. Every Level 4 setting is added to a device's settings only when used, so
earlier lessons' settings are unchanged. Help: ? in router ospf and after the new words, help-sheet lines for every new command, tips
for the new errors; the console's suggestions gained the new commands, and its keys a colon for IPv6 (10-editor.js).
Levels 1 to 3 are untouched, checked rather than assumed: every Level 1 to 3 example, model answer, starter, case and open project's
probe, and every prefix of each, live and not, through the base commit's engine and this one (5,676 comparisons): the same screen,
error, outputs, questions, settings, judgement, goal and help sheet. The 360 single commands in four set-ups that Level 3's author kept
differ only in `show ?` (which now lists ntp and standby, as IOS does, and says what logging and ipv6 show), `?` inside a router's
interface (standby now described), and `logging buffered`, which is now a setting; the Playground's "Ask for help" shows the new `show ?`.
`show clock` now moves with time; no earlier lesson used it.
Checked on the web on 11 December 2026 (cisco.com can't be read from here; these rest on search results, Cisco's own pages among
them, and on real devices' outputs kept as test data in networktocode/ntc-templates and sample IOS configurations in
mpenning/ciscoconfparse, both read from GitHub): show ip ospf neighbor's columns and FULL/DR; show ip ospf interface brief's heading;
O, O E2 and O*E2 lines, the second line for an equal-cost path, and the gateway of last resort through OSPF; %OSPF-5-ADJCHG ... from
LOADING to FULL, Loading Done; "% OSPF: Reload or use "clear ip ospf process" command, for this to take effect"; the reference
bandwidth's warning, word for word; the router ospf block (router-id, then network lines, then default-information originate) after the
interfaces and before the routes; default-information originate needing a default route unless always; show ipv6 interface brief's
layout and show ipv6 route's two-line entries; show standby brief's layout, Init with unknown, %HSRP-5-STATECHANGE and the Active ->
Speak, Speak -> Standby sequence; show logging's layout on a C2900 with IOS 15.2(1)T1; buffered logging off by default on most platforms
(Cisco's command reference); timestamps "*Mar  1 00:12:31.104: " and a synchronised clock without the *; ntp server and logging lines
at the end of the configuration; show ntp associations' columns and legend; traceroute's layout with "VRF info", " * " for a timeout,
!H as no route and !A as an access list; Windows' IPv6 ping, "Reply from ADDRESS: time<1ms" (Microsoft's own archived post).
Not confirmed (memory, or search too thin): exactly when IOS takes a new router ID at once rather than asking for clear ip ospf process
(here: at once until an interface is in OSPF); the blank line before show ip ospf neighbor's heading, and its output with no neighbours;
the Neighbor Down reasons' wording; HSRP's "Speak -> Active" when a router preempts, and where its message falls among the link
messages; show ipv6 route's Codes block (it differs between releases); "% No valid route for destination"; IOS's IPv6 ping not losing
its first packet; Windows' ipconfig IPv6 lines and its %11 (Windows makes its link-local identifier at random; the practice PC's comes
from its name); show ntp associations' figures for delay, offset and dispersion (placeholders) and 15937. for a server not reached; NTP
settling at once (a real one takes minutes); "Buffer logging: disabled" and the Log Buffer section left out when it's off, and 8192 bytes
as the size; the order of ip ospf, standby and ipv6 lines inside an interface; `show ?`'s words for ntp, standby, logging and ipv6;
whether a factory router has service timestamps on (sources differ, so the lesson says many have it on); traceroute's exact spacing
after !H, and whether its first probe is lost to ARP (here it isn't); Packet Tracer's HSRP on the 2911 and its Server's SYSLOG service
(both from memory). Left out rather than guessed: show ip protocols, show ip ospf (the process), show ip ospf interface (in full), show
ipv6 interface (in full), show standby (in full), show ntp status, show clock detail, OSPFv3, ipv6 route with an exit interface, SLAAC on
the PCs (the lesson says what it is), ntp master, tracert on the PCs, and the %OSPF-4-ERRRCV message for an area mismatch.
Checks: t_rs4.js (109 tests) beside t_rs.js (88), t_rs2.js (124) and t_rs3.js (164), unchanged; check-rs.js (371 steps, 80 tasks, and
181 other answers in rscases.json, 43 of them new: 12 right and 31 wrong, each wrong one naming its message); check-all, check-spell,
check-choice and check-blink clean; t_term.py 131 (seven new: OSPF's prompt with the neighbour coming up as typed and the task completing
at show ip ospf neighbor, clear ip ospf process answered by Enter, the colon key and an IPv6 route and ping, and HSRP's state change and
summary). check-spell.js allows `neighbor`, IOS's spelling in show ip ospf neighbor.
Walked: the 12 new lessons in the terminal, right and wrong (65 wrong answers), and the same in the script view; Levels 1 to 3's 39
lessons right in the terminal and in the script view, as before; console clean each time. layout.py 320 clean (1,115 screens); sweep.py
axe 0 problems.
Next: Level 5 (rs17 to rs20), running a network as a job. The engine has what a broken office needs already: set-up directions can shut
a port, put a port in the wrong VLAN, a network statement in the wrong area or a list on the wrong interface (RS4_BROKEN shows how), and
every device keeps its own log. AAA wants aaa new-model with login authentication and a RADIUS or TACACS+ server as a PC set up like @ntp,
which answers or doesn't; backups want a TFTP server the same way (copy running-config tftp:, and back), show flash: and boot system for
an upgrade; automation can be read and reasoned about from JSON that the engine writes from a device's settings (shape() is most of it).

## Polished and premium: a design system for Loop (11 December 2026, now live)
Why: the owner said Loop "looks a bit cheap", and chose this direction: keep the navy, the yellow and Blink, but grown up, with soft
layered shadows instead of hard 3D edges, deeper colour with subtle gradients, a custom icon set, bigger type and more space,
illustrated course cards, and smooth transitions between screens. What made it look cheap, from screenshots of every kind of screen at
390 px in light and dark taken first: every button, answer, word cap, day pill and key sat on a hard 4 px offset edge (box-shadow: 0 4px
0), which read as a toy; the light mode was a flat lavender with a lavender hairline round every box, so nothing had more weight than
anything else; the dark mode was a greyish navy; nearly everything was weight 800 or 900 at 13 to 17 px, so there was no hierarchy; the
icons mixed filled and outlined shapes, three stroke widths and two grids; the course list was rows of plain text; and moving between
screens was an instant swap. One fault turned up too: the splash's .sp rule (9 December) also matched the lesson list's spacer rows
(.row.sp), giving each a 6vh gap, which is why the list on Learn looked so empty. It is scoped to #splash now.

The design system (top of style.css; everything reads these):
- Space, one 4 px scale: --s1 4, --s2 8, --s3 12, --s4 16, --s5 20, --s6 24, --s7 32, --s8 40 px; --pad 20 px at the screen's edges.
- Shape, one radius scale: --r-xs 8, --r-sm 12, --r-md 16, --r-lg 20, --r-xl 26 px, --r-full 999 px. Buttons and answers are --r-md,
  cards --r-lg, the special surfaces and sheets --r-xl.
- Type: --fs-xs 13, --fs-sm 14, --fs-md 16 (body), --fs-lg 17 (prose, answers, list titles, buttons), --fs-xl 19 (section heads),
  --fs-2xl 21 (sheet titles, feedback), --fs-3xl 23 (a step's question), --fs-4xl 30 (screen titles), --fs-5xl 34 (the result).
  Headings weight 800 to 850, tracked in (-.02 to -.03em), with Recursive's CASL axis at .3 to .45 (--head-casl), which keeps them
  friendly without the full casual of the wordmark. Body weight stays 450.
- Depth: three soft shadows tinted with the navy (--sh-rgb 20, 24, 56; black in dark): --sh-1 for resting cards and secondary buttons,
  --sh-2 for raised cards (the lesson list, the editor), --sh-3 for sheets and the special surfaces. --card-edge is a card's own edge:
  nothing in light, a faint top light in dark, a 1.5 px line in high contrast. --ring is the one hairline left (inputs, answer cards,
  secondary buttons). --hi is the light on a raised control's top edge.
- Keys: --key #FFC83D (and the key-colour themes, unchanged), --key-hi (the key mixed towards cream, the top of its gradient), --key-glow
  (its edge colour at 55%, the glow under a primary button), --key-ink (the key's edge darkened, 66% with black, in light: #8B6300 for
  the yellow, and the key itself in dark): the key colour used as text, icons and focus rings, 4.5:1 or better for all four themes.
- Light: --bg #F5F4F0 (warm paper, not lavender), --surface #FFFFFF, --raise #ECEAE4, --line #E3E0D8, --edge #C9C5BA, --text #121530
  (navy ink), --muted #4E536F, --faint #5F647D, --ok #08784B on --ok-bg #E1F3E9, --bad #BF2D45 on --bad-bg #FBE6E9, --code-bg #FFFFFF,
  --con-bg #EFEDE7, --band (a highlight) rgba(255, 200, 61, .24).
- Dark, a deeper navy: --bg #0B0E26, --surface #151A3B, --raise #20264F, --line #2B3263, --edge #3A4275, --text #EEF0FF, --muted
  #A9B0DA, --faint #8D94C2, --ok #5BD99A on #123A2E, --bad #FF8A8A on #3D1729, --code-bg #0F1333, --con-bg #080B20, and --band
  rgba(110, 130, 255, .2): a lift of the navy, because yellow laid thinly on navy turns grey.
- The hero (.hero): the navy special surface, in both themes: a linear gradient (#262E68 to #10143A in light, #2A3272 to #141945 in
  dark) with a faint yellow glow in its top corner. It sets its own --text #F5F6FF, --muted #BCC2EC, --faint #A1A8D8, --ok #6EE0A8 and
  so on, so anything inside it reads them as usual. Used for the day's card on Learn, the dashboard's today, the result and the week's
  result card. Gradients go only on these and on the course tiles, never behind body text.
- High contrast keeps its own colours (unchanged) and drops the hero's navy and every soft shadow for real edges.
- Motion: --ease cubic-bezier(.2, .8, .2, 1), --ease-out cubic-bezier(.16, 1, .3, 1), --t-fast 120 ms (presses), --t-mid 220 ms
  (screens, the shade), --t-slow 300 ms (sheets, the feedback panel, a lesson step). Transform and opacity only.
- Contrast: every text pairing was measured (light, dark, the hero, high contrast): body text 7:1 or better, muted and faint text,
  the syntax colours, ok and bad on their tints and the button labels 4.5:1 or better. The accessibility scan agrees.

What changed, screen by screen:
- Buttons and keys: the primary key is the yellow lit from above (--key-hi to --key) with an inner top light and a warm glow under it;
  a press sinks it 1 px and shrinks it to 97.5% for 120 ms and dims the glow. The secondary is a white (navy in dark) card with --sh-1
  and a hairline. Ok and bad keys are the same shape in green and red. Chosen states in segmented rows (daily goal, text size, settings
  switches that are On) are filled yellow with a ring; the settings switches that are Off stay white. 42 px small keys (38 before);
  the streak, XP and search chips are 36 px with a 44 px target round them. Focus rings are drawn in --key-ink, since the pale yellow
  was faint on the light background. With a mouse, cards and secondary buttons lift a little under the pointer.
- Icons: one set drawn for Loop (01-icons-helpers.js, and the four in 23-yours.js): a 24-unit grid, a 2-unit stroke, round ends and
  corners, outlines only, Run's triangle the one solid. New drawings for home, Learn (an open book), Practise (two arrows going round:
  a loop), Playground (a terminal window), settings (two sliders), streak, XP, search, lesson marks, flags, project, real tool,
  certificate, the Tab key, and a cross for a wrong answer to match the tick for a right one. The CSS-drawn chevrons and ticks are
  the same icons as masks (--i-chev, --i-check). A lit streak or XP icon is tinted inside.
- Home (Learn): the day's card is the navy hero, with Blink, his line in a frosted bubble, the goal bar (a yellow gradient) and the
  quests. The lesson list is a white card with a soft shadow; its file tabs are a tinted strip with a yellow underline for the course
  in hand. Each lesson has a round mark (a green tick, the next one's yellow arrow, a grey lock); the next lesson is a highlighted
  rounded row rather than a band with a bar; titles 17 px. The gaps the splash rule had added are gone.
- The tab bar: frosted (the surface at 86% with a blur), a soft shadow instead of a line, 24 px icons, and the screen in hand marked
  by a pill behind its icon instead of a bar on the edge.
- Lesson steps: the progress bar is a yellow gradient; the question is 23 px; prose 17 px; code, examples and diagrams sit on white
  cards with a soft shadow, consoles are recessed; answers are white cards with a hairline, and choosing one rings it in yellow, a
  right one in green, a wrong one in red (no more sinking); word caps and the build area match; the editor is a raised card whose
  focus is a yellow ring with a soft halo; its keys are small white keys.
- Feedback: a panel with rounded top corners that rises over the foot of the lesson with a shadow above it, tinted green or red
  from lighter to the tint; the tick or cross sits in a filled circle and pops in; the title is 21 px.
- Result: Blink, the headline and the line under it are a navy hero card; the run's numbers stay a console (Loop's identity), below.
- Course list, first run and dashboard courses: each course has its picture (below) on a tile beside its name.
- Dashboard: a 30 px greeting, a round settings button, the day's ring and streak on the navy hero (the ring's arc glows), actions as
  white cards with a yellow-tinted icon tile, the week's bars with rounded tops, courses as cards with their pictures.
- Settings, Practise, Playground, What you can do, search, certificates, the week's card, the opening screen: the same cards, keys and
  type. Settings' switches read as one list. The opening screen has a soft glow behind Blink. Sheets rise on a fading shade with
  rounded tops; they have no grip, since they can't be dragged.
- Blink: his shape and faces are as they were; his body is lit from above with a softer edge and a soft shadow instead of the hard
  4 px edge. The splash is untouched (the owner's), so is the wordmark.
- Course illustrations (src/app/01b-art.js, artTile): an original drawing for each of the 21 courses on a 64-unit grid, navy line
  work with white and yellow, on a tile of the course's own tint (sky, violet, coral, mint, sun, rose, slate). Python a coiled snake,
  JavaScript braces with a spark, SQL a database, SQL Server a database and a gear, HTML & CSS a browser window, React a tree of
  components, Next.js two pages and a route between them, Cloudflare a cloud with a bolt, Excel a grid with a cell picked, Git a
  branch and a merge, Linux a terminal, Networking a router and three devices, Ethical hacking a shield with a keyhole, PC hardware a
  chip, AI from scratch a small network, TypeScript a type tag with a tick, Lua a moon, Routers and switches a router, How computers
  work a gate, Electronics an LED and a resistor, IT support a screen and a spanner. None copies a product's logo. They are the same in
  light and dark, like an app's icon, and aria-hidden, since the name is always beside them.
- Motion: a new screen rises 10 px and fades up in 220 ms (#main.enter, set by go() only when the screen changes, so a setting
  redrawn doesn't replay it); a lesson step slides in from the right; a sheet rises 48 px on a fading shade; the feedback panel rises
  and its mark pops in; the result's card settles; the tab bar's pill grows into place. All of it, and the presses' small shrinks,
  stop under prefers-reduced-motion (the app's rule already made every animation instant; the presses are now still too). The splash
  is the owner's one exception, as before.
- Left as they were, on purpose: each terminal's real look (Ubuntu, Cisco console, Command Prompt, PowerShell), including its keys
  and their press, which now has its own rule so the softened keys elsewhere don't reach it; the splash; the wordmark; Blink's faces
  and outfits; the result's console; the lesson list as numbered lines of a file; the Excel grid's lines; the key-colour themes; the
  three text sizes; calm mode; sounds. No lesson, engine, word or feature changed.
- Not done: a closing animation for sheets (a sheet is taken out at once, and the tests and screen readers rely on that); course
  pictures on the small course buttons of Practise and the Playground (too small to read there; More opens the illustrated list).
- Found on the way and fixed: at 320 px the softened keys cut "Review first" short on the home screen's two-button footer (keys are
  back to 18 px each side, 14 px in the footer on the narrowest phones).
Checked on the last build: layout.py clean at 320, 360 and 412 px (1,124, 1,118 and 1,120 screens); sweep.py axe 0 problems in both
themes; sweep.py monkey clean (fresh, midway, calm); e2e_sets 51, e2e_opt 27, t_blink 30, t_yours 93, t_help 23, t_editor 15,
t_term 153, t_can 42, t_back 42, t_project 24, pwa_test 35, all passing; t_hello 54 of 54 on its own, though once in three, with the
suite running alongside, its check that Every time brings the screen back after a reload missed: the base commit misses it the same
way under load (the seeded save is planted again on the reload, so the setting is lost; the test's own comment describes it), and no
test needed changing for the redesign. check-all and check-spell clean; walk.py right every tenth lesson (131 of 131) and wrong every
fortieth (33, 143 wrong answers), console clean. Before-and-after pictures of 22 screens in both themes were taken with Math.random
seeded so that both sets show the same shuffles.
## Routers and switches, Level 5 (22 December 2026, live since Version 66)
Level 5, Expert, completes the course: looking after a network as a professional does. ext-rs5.js has units rs17 to rs20, 13 lessons, 97
steps, 26 tasks. Who's allowed in: AAA with a RADIUS server and local users as the fallback, RADIUS and TACACS+ compared, test aaa,
the order of methods and why a no is final, exec authorisation, login block-for with show login and its quiet-mode list, scrypt secrets,
the web servers off, SNMPv3 and 802.1X in outline; build: locking R1 down. Wi-Fi on a wired network: bands, channels 1, 6 and 11, WPA2
and WPA3, SSIDs as VLANs, a trunk or an access port for an access point, controllers and CAPWAP, PoE, option 43; build: staff and guest
Wi-Fi with a wall between them. Backups and upgrades: TFTP copies, a merge against configure replace, archive, images, verify /md5, boot
system, reload; build: an upgrade you can undo, with the undoing as its last stage. Networks run by programs: JSON, REST, RESTCONF and
status codes, Ansible and idempotence, the three planes and controllers, settings in git; builds: an office from nothing, and the same
office with three faults. Eight diagrams, four stages of A router of your own, four Try it for real cards, 54 more cases in rscases.json
and t_rs5.js (50 tests).
Engine (sim-rs.js, the parts headed Level 5): aaa new-model, method lists, radius server mode, test aaa, sign-ins over SSH and at the
console through them; login block-for and its logs; algorithm-type; ip http server and secure-server; files in flash and on a TFTP server;
copy with IOS's questions; configure replace; images with sizes and MD5s; boot system and reload; DHCP option. Set-ups gained @radius,
@user, @tftp, @file and @guess (the file's header lists them). Copying a file into running-config now merges, as IOS does.
A step may have `free: ['trunk', 'acl', 'nat']`: those settings may then differ from the model answer, because `verify` shows whether the
fault is put right. The fault-finding build uses it, so a wider list or a trunk that carries every VLAN passes when it works. The judge now
gives a standard list's line as it's typed (`permit 192.168.20.0 0.0.0.255`), not as show access-lists prints it. A `y` typed after
`reload` answers the [confirm] and isn't taken for a command. A learn card with `norun` shows code from another system (JSON, YAML, a web
request, archive) with no Run button, and check-rs.js skips it.
Checked against Cisco's documents: AAA on an access server (10384), what aaa new-model does to login local (200173), RADIUS and TACACS+
(13838), the hardening guide (13608: types 5, 7, 8 and 9, the web servers, exec-timeout, archive), login block-for's messages (226645),
TFTP copies, configure replace and upgrades (46741, 49044), option 43 for access points, access-point ports, WPA3, RESTCONF on IOS XE
17.3. Against others: ntc-templates for show power inline, Ansible's own pages for ios_vlans and the recap.
Not confirmed at a source: the layout of show login and show login failures, "No authoritative response from any server.", what verify
/md5 prints for a mismatch, and CAPWAP's ports (5246 and 5247), all from memory. The practice routers' images, sizes and MD5s are made up,
and the lesson says so.
Simpler than real: reload takes [confirm] as given, an access point is stood in for by a small switch, and TFTP prints one row of `!`.
## Fact-check of Routers and switches 3 and 4, and IT support 3 and 4 (22 December 2026, live since Version 66)
Every claim in the four levels read against a source. Put right: System Protection is off by default on a new PC (Microsoft's System
Protection page; it12l1 said "on some new PCs"); a lock-out, 4740, is an Audit Success and only the failed tries, 4625, are Audit Failure
(the Keywords values in Microsoft's event pages; it11l2); an err-disabled port can be told to recover by itself (errdisable recovery, the
Catalyst 2960 guide; rs11l1); and a router's unset clock starts from "a date long gone", not always 1993 (rs15l2).
Confirmed at Cisco: port security's defaults, modes and sticky addresses; option 82 on by default and every port untrusted; spanning tree's
costs, timers, 24576 and 28672; LACP and PAgP modes; PAT's port ranges; access-list numbers and the deny at the end; distances 1 and 110;
the DR election; HSRP's tie-break and virtual MAC; the eight severities, and informational as logging trap's default; NTP on UDP 123.
Real captures (ntc-templates) match the layouts of show standby brief, show ip ospf neighbor and interface brief, show ipv6 route, show
port-security interface and show clock. Wikipedia: OSPF's 10-second hello, stratum 16, syslog's port 514, modified EUI-64, 802.1w.
Confirmed at Microsoft: icacls letters and flags, /inheritance:d, robocopy /s, /e, /mir and /l, gpupdate /force, Checkpoint-Computer's one
a day, what System Restore touches, Defender's 1116, 1117 and 1118, Defender Offline's 15 minutes, the three firewall profiles and Public as
the default, manage-bde -status's lines, Suspend-BitLocker's RebootCount, the recovery key's digits and ID, dsregcmd's join states, Remote
Desktop not on Home, Quick Assist's keys and permissions, remoting on by default on Windows Server, the update release cycle.
Still from memory: OSPF's reference bandwidth and passive-interface, HSRP's default priority and preempt, the virtual MAC's group number in
hexadecimal, and `!H` and `!A` (the Cisco pages that say so were not found or not readable).
suite.sh now runs in three rounds, with the three phone widths side by side, and prints the failing lines of a browser test.
## Bug hunt: the app read from end to end (22 December 2026, live since Version 66)
Every part in src/app but the web, React and Next.js engines was read for faults. Tests for what was found: `t_sync.py` (three parts, run side by side).
**Progress that could be lost.**
- `tidy` kept only the first 60 finished builds and deleted the rest, the newest ones, each time Loop opened. There are 317 to finish. All are kept
  now, up to 1.5 million characters, and past that the oldest go first.
- One document in a Claude account holds 256 KiB, and Loop kept everything in one. A learner who had finished every course would have had about
  406 KiB, and every save to the account fails once it is over. It is now in parts under data/users/<id>: `progress`, `playground`, and
  `builds-<course>`. The largest that `progress` gets is about 170 KiB. A document from an older version is still read, then split. Only the parts
  that changed are written.
- Joining two devices' progress kept speed-round bests for Python and JavaScript only, forgot the day a lesson was finished (so its rebuild was
  offered at once, and its certificate had no date), and let an old right answer hide a newer wrong one.
- An uncertain read of the account (its cache, or no answer) can no longer be followed by a write that replaces what's there. A failed read used to
  switch saving to the account off for the session: it is now tried again.
**Two devices.** Opening Loop used to count as a change, so the device opened last won back its older settings, course and Playground: `save(true, true)`
is for what the app saves by itself. Inside Claude the streak is settled after the account's copy is read, so a day practised on the phone doesn't
cost a freeze on the laptop, and one spent already is handed back. Loop reads the account again when it is brought back after five minutes.
**Late answers.** A run, a check, a review being put together, or the tutor's marking, finishing after the learner had moved on, could act on the
next lesson (a Continue button, a question marked). Each now checks that its own step is still on the screen. A second press of Check while one
is under way is ignored, and Check says so if it takes long.
**Smaller.** The tutor's follow-ups carry what it first said. Enter on a link or a fold no longer presses Check. The page behind a sheet is out of
reach of the keyboard and screen readers (`inert`), and focus goes back to where the first sheet was opened from. "Step through a program" is a quest
only in courses that can be stepped. Reset keeps calm mode, the daily goal and the opening-screen choice, as it did sound and text size. The dashboard
is drawn again on a new day. "An 8-day streak"; "Level with last week".
`t_wrap.py` measures twenty editors for each frame, not one: the same 22,848 checks in 80 seconds, not 390.
## Interface sweep (22 December 2026, live since Version 66)
Every screen pictured in both themes and compared. Changed:
- **The finish.** XP, accuracy and the streak are three large tiles whose numbers run up (the true number is in the page first, and less motion skips
  it). The console log keeps the rest: combo, today, quests, unlocks. `r.xp`, accuracy and streak are no longer rows in it, except accuracy in
  calm mode, which shows no tiles. Under the week is "Next: …", which starts the next lesson without going back to the Learn list.
- **Settings.** On or off is a real switch (`.tog`, role="switch", named by its row's text; "On"/"Off" stays inside for the tests). It slides where it
  is instead of the page being drawn again, so focus stays on it. The whole row can be tapped. All five are under Preferences.
- **Practice.** A picture on each card. Notes are folded by unit with the latest open; a search opens every unit that has a match.
- **Speed round.** The start has Blink at full size, the sixty seconds and your best.
- **One story.** `greeting()` is shared by the dashboard and the opening screen. The dashboard's review row counts the course on show first, so it gives
  the same number as the opening screen and Practice, and says how many wait in other courses. "Safe for today", not "Today is done", which read as
  if the daily goal had been reached.
- On a sheet, empty days and course rows have an edge or a tint of their own: they were white on white.
Tests: `t_screens.py` (21).
## Documents and the gallery card (22 December 2026, live since Version 66)
README, docs/loop-status-and-roadmap.md and the headings here brought up to date. `gen_card.py` now draws docs/gallery-card.png and icons/share.jpg
from the app's own screens (the dashboard in light, a Linux task in the terminal in dark), so a new look needs one command. The clock in it says ten
in the morning, whenever it is run. thumb.jpg in the Claude version is a copy of share.jpg.
## IT support, Level 5 (22 December 2026, live since Version 67)
The last missing level: every course now has five. `ext-it5.js`, units it17 to it20, twelve lessons.
- **it17 Setting PCs up at scale**: winget by exact ID, images and sysprep, Autopilot, update rings, a list of programs exported and imported; the
  build gives a PC that changes hands the office's programs and nothing else.
- **it18 PowerShell for real jobs**: `Import-Csv` and `Export-Csv`, functions, objects of your own, `try` and `catch`, `Invoke-Command`, `$using:`; the
  build is a report on every PC, with a row for the one that didn't answer.
- **it19 Hard faults**: stop codes and event 1001, event 41, Reliability Monitor's records, the memory test, a drive's own health, and a way to work
  on faults that come and go; the build takes three crashes to a failed memory test and a file of evidence.
- **it20 The desk, and a new starter**: priority, service levels, changes, RTO and RPO, starters and leavers on DC01, people's data, wiping PCs; the
  build takes a new starter's PC from its box to the first sign-in.
**The engine** (`sim-win.js`). The language: `function` with `param` (types, defaults, `[switch]`, `Mandatory`, `ValidateSet`), `return`, `while`,
`do`, `for`, `switch`, `break`, `continue`, `try`/`catch`/`finally`, `throw`, `+=`, `[PSCustomObject]@{}`, splatting, `-join`, `-split`, `-replace`,
`-f`, `..`, block comments, and `&` on a script block. An error in a block no longer ends the block unless it is one that stops, as in PowerShell.
`-ErrorAction` and `$ErrorActionPreference` are honoured. Output held in a variable leaves the practice PC's own notes out (`hold`). Commands:
`Import-Csv`, `Export-Csv`, `ConvertTo-Csv`, `Group-Object`, `Get-Date`, `Invoke-Command`, `winget`, `bcdedit /bootsequence`, `Get-PhysicalDisk`,
`Get-StorageReliabilityCounter`, `Win32_ReliabilityRecords`, `Rename-Computer`, `Add-Computer`, and on DC01 `New-ADUser`, `Enable-` and
`Disable-ADAccount`, and the group cmdlets. Each PC has its own name now: `HOST` follows whichever is running, and the office's other PCs (`@fleet`)
are practice PCs of their own, so a change made on one stays there. Set-ups: `@it`, `@fleet`, `@app`, `@crash`, `@disk failing`, `@leaver`, `@newpc`.
**The app.** A card's lines that each start with "- " or a number are now drawn as a list. Ten cards in Networking, Routers and switches and IT
support had them run together in one paragraph. The Windows keys gained `@ = [ ] ;`.
**Checked against** Microsoft Learn (winget's commands, sysprep, Autopilot, Intune's rings, functions, splatting, try and catch, remote variables,
the CSV and Group-Object cmdlets, Rename- and Add-Computer, the Active Directory cmdlets, the bug check pages, event 41, the stop-error figures,
bcdedit, the storage cmdlets), the NCSC's page on storage media, and Article 33 of the UK GDPR at legislation.gov.uk (72 hours).
The black stop screen came with Windows 11 24H2 (Microsoft's IT pro blog, "Resilience in action for Windows devices"; its support page says the
colour depends on the version).
**Not confirmed from a maker's page:** the memory test's event numbers (1201 and 1202 come from third-party guides and forum answers, which agree)
and the exact wording of winget's messages in its current version. The ICO's own site refuses scripts.
Tests: `t_it5.js` (195), 50 more answers in `itcases.json`, `check-it.js` (467 steps, 99 tasks).
**A test put right.** `t_hello.py` failed now and then on "not shown again in the same session". Opened as a file, Chromium dropped the tab's
sessionStorage on 13 of 42 reloads; served from a web address it kept it on all 14. The test now serves the page itself. Loop needed no change.

## PowerShell, Level 1 (22 December 2026, live since Version 68)
A 22nd course, id and language `ps`: PowerShell for its own sake, on the practice PC that IT support uses. `course-ps.js`, units ps1 to ps4,
twelve lessons, three of them builds, then the project (`ps4lp`, in ext-qopen.js) and "Now for real" (`ps4lr`, in ext-rbridge.js).
- **ps1 Commands that say what they do**: verb and noun, Get-Command and Get-Help, folders and files.
- **ps2 Objects, not text**: properties, Get-Member, the pipeline, Where-, Sort-, Select- and Measure-Object; the build finds what fills the drive.
- **ps3 Values and variables**: variables, quotes, lists, hash tables, sums; the build writes a dated note.
- **ps4 Decisions, loops and scripts**: if, foreach, scripts and the execution policy; the build moves the photos out of Downloads, rehearsed first.
It is Windows PowerShell 5.1, the one that comes with Windows. From ps4l2 on the tasks are scripts, so they open in the editor and not the terminal.
**The engine** (`sim-win.js`, "PowerShell as a language"; `LOOP_WIN.ps` is what the course calls). Types and conversions, sums as .NET does them,
string and date methods, `Get-Member`, `Get-Alias`, `Get-Random`, wildcards and pipeline input for the file cmdlets, `-WhatIf`, the question before a
full folder is deleted, `Get-Help -Examples`, and scripts run from a file, with errors that name their line. `if ($n = 0)` sets the variable, as it
does on Windows, because that slip has a card of its own. Set-ups: `@lang`, `@files`, `@text`, `@script`. A step's `say: true` lets text that was
written out count as shown. A real cmdlet the PC lacks gets a note saying so, not "not recognized".
**IT support is untouched**: every output of its lessons was recorded before the work and compared after it (13,086 lines, no difference).
**Diagrams.** A box marked `ok` or `bad` had no colour, so `gh-pr` (Git), `router-forward` (Networking)
and `rs-secure` (Routers and switches) were drawn plain. Now green and red.
**Checked against** Microsoft Learn: execution policies and their defaults, Remove-Item, Move-Item, Update-Help, the comparison operators, quoting,
and how 5.1 and 7 sit side by side. No page read there mentions the Recycle Bin, or says outright that `-Scope CurrentUser` needs no administrator.
Tests: `t_ps.js` (134), `check-ps.js` (109 steps, 23 tasks) with 123 other answers in `pscases.json`; all 14 lessons walked right, wrong and in the
script view.
The full suite passed on cf4672b but for one check in `t_sync.py`, which expected exactly 21 courses. It now counts the app's own courses.
**Next, if wanted:** Levels 2 to 5. Functions, `try` and `catch`, CSV files and
`Invoke-Command` are in the engine already, from IT support Level 5. Modules, regular expressions' own cmdlets (`Select-String`) and JSON are not.

## PowerShell, Level 2 (22 December 2026, live since Version 69)
Twelve lessons, four of them builds, in `ext-ps2.js`: scripts worth keeping. Same PC and same version (5.1) as Level 1.
- **ps5 Commands of your own**: functions, settings with types and defaults, what a function hands back; the build is a file of three tools.
- **ps6 Data in files**: Import- and Export-Csv, objects of your own, JSON; the build finds where the money went.
- **ps7 Text and patterns**: -split, -join, -replace, -match and `$Matches`, Select-String; the build names the photos properly.
- **ps8 When it goes wrong**: reading an error, try and catch, -ErrorAction Stop, finally, scripts that check first; the build is a backup that
  tells the truth about what it missed.
Four project stages and four "Try it for real" cards (ext-zzyours2.js), and four diagrams (figs.js: ps-function, ps-csv, ps-match, ps-try).
**The engine** (`sim-win.js`). New: Select-String, ConvertTo- and ConvertFrom-Json laid out as 5.1 does, -split with a limit, number formats such as
`{0:00}`, .NET's messages for a bad pattern. In the PowerShell course, errors appear in the order they happen and are kept in `$Error`, and
what Write-Host says never slips into a value or down the pipe. Arguments given by name and by place share out as they should.
**A fault Level 1 had too, live in Version 68:** a variable inside a path without quotes (`Downloads\$n`, `$env:USERPROFILE\Documents`) was not
filled in. Nothing Level 1 teaches needs it, but a learner could have typed it.
**The checker.** A step can have `also` (hidden calls, compared between the learner's PC and the model answer's, so a function is tried with values
the learner hasn't seen) and `only: true` (the answer must be exactly that output, with nothing more).
**The app.** PowerShell's errors are red and its warnings yellow wherever its output is shown, in both Windows courses (`outHtml`,
06-engines.js). The cards say "red text", and until now it wasn't. A file name such as `team-list.csv` is no longer coloured as a command.
**IT support and Level 1 print what they did**: both courses' outputs were recorded before the work and compared after it.
**Checked against** Microsoft Learn's 5.1 pages: the CSV and JSON cmdlets, Select-String, functions and what they return, try, catch and finally,
-ErrorAction, scopes and dot-sourcing, profiles, and regular expressions. How 5.1 writes `' < > &` in JSON isn't on them, and isn't taught.
Tests: `t_ps2.js` (65), `check-ps.js` (198 steps, 53 tasks) with 275 other answers, colours in `t_term.py`; all twelve lessons walked right and
wrong, and the whole course in the script view.

## PowerShell, Level 3 (22 December 2026, live since Version 69)
Twelve lessons, four of them builds, in `ext-ps3.js`: tools that somebody else could use, and that run without you.
- **ps9 Hard to get wrong**: Mandatory, ValidateSet, ValidateRange and switches; -Verbose, Write-Error and help of its own; the build makes a
  function fit to share.
- **ps10 Join the pipeline**: ValueFromPipeline with begin, process and end; SupportsShouldProcess; the build is an archive that can rehearse.
- **ps11 Jobs that run themselves**: dates and limits, splatting, scheduled tasks and the folder they start in; the build is an evening backup
  that puts itself on the schedule.
- **ps12 Modules**: .psm1 files and what they export, approved verbs, PSModulePath, manifests, the Gallery; the build is a toolbox of three tools.
Four project stages and four "Try it for real" cards (ext-zzyours2.js), and four diagrams (ps-gate, ps-blocks, ps-task, ps-module).
**The engine** (`sim-win.js`, "Level 3 of the PowerShell course"). Rules on settings, aliases for them, prompts for what's missing, pipeline
binding, -WhatIf and -Confirm on a learner's own function, comment-based help, Get-Verb, New-TimeSpan, dates read as .NET reads them, scheduled
tasks that really run their script (in System32, with its exit code), `powershell.exe -File` and `-Command`, modules that load by themselves,
manifests, a small Gallery, Out-String, and `2>$null` with its relations. A set-up's plain lines run in PowerShell, as Sam. `@script X.psm1
[command]` saves a module, imports it afresh and runs the command.
**The IT support PC has none of the new commands** (`only6`): it still says that the practice PC lacks them, as its own answers expect.
**A step's hidden calls (`also`) ran as the administrator**, whose folders are different, so a few in the new lessons compared nothing with nothing.
In this course they now run as Sam, and `check-ps.js` refuses one that only gives an error about a missing command or path.
**Colouring lost characters.** `-At 5pm` was shown as `-At pm`: PowerShell's colouring dropped anything no pattern took. Only the new lessons had
such code. `t_colour.js` is new: every piece of code in every course must come through colouring unchanged (10,028 pieces).
**The app.** In this course, long lines in example, goal and comparison boxes wrap, as in the terminal. Tables, and lines that point at something
above them, still scroll sideways (`foldLines`, 06-engines.js).
**Checked against** Microsoft Learn's 5.1 pages: advanced functions and their parameters, ShouldProcess, comment-based help, the scheduled task
cmdlets and settings, about_Modules, PSModulePath, manifests, Install-Module and the Gallery, Get-Date, approved verbs, and output streams.
**Not confirmed there:** the exact words of the questions asked by Unregister-ScheduledTask and by an untrusted repository, ValidateRange's exact
message in 5.1, that one misspelt help name hides the whole comment (long-standing behaviour, but not on the page), and that `2>$null` leaves
an unknown command's error showing. The practice PC's Gallery versions are only an example.
Tests: `t_ps3.js` (104), `t_colour.js`, `check-ps.js` (286 steps, 79 tasks) with 389 other answers; all twelve lessons walked right, wrong and in
the script view.
**Next:** Level 4, below.

## PowerShell, Level 4 (22 December 2026, live since Version 69)
Twelve lessons, four of them builds, in `ext-ps4.js`: scripts that reach beyond this window, and can be left alone.
- **ps13 Ask the web**: Invoke-RestMethod, questions in -Body, Post and JSON, what the numbers mean, Invoke-WebRequest; the build is a morning note
  of weather, bins and buses that copes when the site's down.
- **ps14 Inside Windows**: CIM classes and their filters, the registry, saving a key before changing it; the build is a report on this PC as a web page.
- **ps15 Many PCs, many jobs**: Invoke-Command on several PCs, `$using:`, sessions, Start-Job, and when jobs aren't worth it; the build checks the
  whole office and says what needs doing.
- **ps16 Keys, and nobody watching**: Get-Credential and Export-Clixml, exit numbers, transcripts, trying again, #Requires, why not
  Invoke-Expression; the build posts to the team's board every morning, with no key in it.
Four project stages and four "Try it for real" cards (ext-zzyours2.js), and five diagrams (ps-api, ps-registry, ps-remote, ps-jobs, ps-key).
**The engine** (`sim-win.js`, "Beyond this PC"). A made-up town and message board that answer as sites do, with the right numbers and
messages; HKCU: and HKLM: as drives; CIM with WQL filters; the office's other PCs, which hand back copies; jobs that overlap; saved sign-ins that only
open for the person and PC that made them; transcripts; #Requires; ConvertTo-Html. The practice PC has a clock of its own, which moves on when
something would take time, so nobody waits and Measure-Command still tells the truth.
**New set-up lines:** `@web down`, `@web busy 2`, `@web slow 30`, `@up <date>`, `@cred <file> | <name> | <password> [| <whose>]`, `@var $name = value`.
A hidden check can begin with an `@web` line. (Since Level 5 the PC is put back after each one, so their order doesn't matter.)
**Also put right in the engine:** every file command says so when a drive isn't there (Copy-Item from D: used to say "Copied"), a script block can be
kept in a variable, a line ending in a comma carries on, a list that comes down the pipe in one lump acts as it does in 5.1, and a date
knows its seconds and its day of the year.
**A fault that was live in Version 68: `**bold**` was never bold.** Eleven cards in Git, Networking, Ethical hacking and PC hardware showed the asterisks,
and so did the tutor's answers when they used them. The app now draws it (`MARKS` and `inline`, 01-icons-helpers.js), leaves Python's `**` in code alone, and
`check-all.js` refuses any text whose asterisks would be shown. `unmark` is the same text without its marks, for names and searches.
**Checked against** Microsoft Learn's 5.1 pages: Invoke-RestMethod, Invoke-WebRequest (and Microsoft's page about its warning since December 2025),
CIM and Win32 classes, the registry provider, Run keys, Invoke-Command, sessions, remote output and variables, jobs, Get-Credential, Export-Clixml,
SecureString, Start-Transcript, about_Requires, `powershell.exe -File` and its exit codes, and Avoid using Invoke-Expression. That a leaked key is
found within minutes comes from several researchers' tests with bait keys (Comparitech, Orca Security, Unit 42).
**Not confirmed on a Microsoft page:** that `AppsUseLightTheme` and `HideFileExt` mean what the lessons say (many independent guides agree), the exact
words of some messages, and what ConvertTo-Html writes when nothing is piped in.
**Level 3 and IT support print what they did**: outputs recorded before the work and compared after it.
Tests: `t_ps4.js` (115), `check-ps.js` (375 steps, 105 tasks) with 558 other answers, two for bold in `t_screens.py`; all twelve lessons walked right,
wrong and in the script view.
**Next, if wanted:** Level 5: Pester tests, classes, speed, signing, a style checker, and a release of the module.

## PowerShell, Level 5 (22 December 2026, live since Version 70)
Twelve lessons, four of them builds, in `ext-ps5.js`: "Trust it". That completes the course, and every course now has five levels.
- **ps17 Prove it works**: Pester 6.2 tests, one test for many cases, TestDrive, Mock and Should -Invoke; the build tests the bin reminder and finds
  the mistake that only shows at the end of a month.
- **ps18 Things of your own**: classes, constructors, methods, enums, ToString; the build is the office's lending list.
- **ps19 Make it quick**: Measure-Command first, asking the site for less, what `+=` really does, hash tables; the build takes a report from nearly seven minutes to about one second.
- **ps20 Ready to share**: PSScriptAnalyzer, signatures and AllSigned, a shared folder as a repository; the build is a release.ps1 that tests, checks,
  versions, signs and publishes SamTools 1.1.0.
Four project stages and four "Try it for real" cards (ext-zzyours2.js), and five diagrams (ps-test, ps-mock, ps-class, ps-grow, ps-sign).
**The engine** (`sim-win.js`, "Trust it"). Pester that finds tests and then runs them, each in a scope of its own; classes and enums; List and HashSet; what
each kind of work costs, so that slow code takes longer on the practice PC's clock; 29 of PSScriptAnalyzer's rules, read from the parsed script; a
certificate, signatures and AllSigned; version numbers; repositories, with Publish-, Install- and Update-Module.
**New set-up lines:** `@pester`, `@analyzer`, `@bikes`, `@shelf [office]`, `@script x.ps1 > COMMAND` (run this instead of the script).
**Hidden checks start afresh.** One that swaps a file or takes the site down used to leave the PC that way for the checks after it, so some of them
tested nothing. Trying 112 other answers showed it. The PC is now put back after each (`probe`), and `Set-ExecutionPolicy -Scope Process` counts for that window.
**The help sheet** in the PowerShell course now lists only what the answer itself says, and not what its tests or modules use.
**Checked against real PowerShell.** PowerShell 7.5.5 and Pester 6.2.0 (from Microsoft's and NuGet's package servers) ran the cards and answers of ps17 to
ps19 and 48 of the engine's tests. What still differs is what 7 words differently from 5.1, and folder paths. Also read: Microsoft Learn on classes,
enums, performance, signing, execution policies, Publish-Module, Register-PSRepository and local repositories, and PSScriptAnalyzer's rules.
**The practice PC beside the real thing** (`t_ps_real.js`, with the real answers in `psreal.json`). PSScriptAnalyzer 1.25.0, from the PowerShell Gallery, and
PowerShell's own parser were given the course's 540 scripts and some 1,200 snippets, and the practice PC was changed until it agreed:
- *Reading a script* was rewritten. A mistake is now found where PowerShell finds it, with its message and name; `>>` waits exactly when the real prompt waits.
- *Advice*: a rule told the release lesson's learners that functions with help had none, and one looked for `$null` in places the real one doesn't, so
  ps20l1's task had to change. Eleven rules are new. 527 of 540 scripts now get exactly the same advice; the rest are aliases that Linux hasn't got.
- *New to the language*: `$a, $b = 1, 2`, `++$n`, `%=`, `0xFF`, `1e3`, `$o."Two words"`, a comma or `-join` in front, `switch -Wildcard`, `-Regex`,
  `-CaseSensitive` and `-File`, `continue` in a switch, `$null` going down a pipe once, and where an error was (`$_.InvocationInfo`).
- *Put right*: `if ($n > 3)` makes a file called 3 and is never true (it used to compare); something that calls itself for ever is stopped, where it used
  to crash the practice PC; numbers of 16 digits and more are shown as `1E+16`.
- *In plain words*: each kind of mistake has its own tip, such as what to write instead of `==`, where there was one tip for all of them.
Answers that differ on purpose are kept beside the real ones: 5.1 has no `&&`, `||` or `?:`, words an unfinished hash table differently, and has more aliases.
**Not confirmed:** 5.1's own words for `&&`, `&` and an unfinished hash table (from memory: only 7 runs here); that PowerShellGet 1.0.0.1, which comes with
Windows, needs no -NuGetApiKey for a folder (2.2.5's own code says so); and how 5.1 lays out its signature and certificate tables.
**Left out on purpose:** the question about an untrusted publisher, and the one about installing NuGet; and a real signature block is several times longer.
Tests: `t_ps5.js` (144), `t_ps_real.js` (1,846), `check-ps.js` (469 steps, 135 tasks) with 672 other answers; all twelve lessons walked right and wrong.

## Sounds for Blink (22 December 2026, on the branch, not yet on main)
Asked for by the owner: sounds, and no speaking. Seven soft pops and slides (`MOVES`, `bop` and `moveSound`, 05-extras.js), each made for one of Blink's movements and as
long as it: a hop, nod, wave, cheer, spin, droop, and waking up. They are heard when Blink is tapped or given an outfit, on every fifth right answer in a row, at the
end of a lesson, and when Blink says hello or wakes. An ordinary answer keeps its chime and has nothing added. Where a chime comes first, Blink's
movement and sound both wait for it.
- One switch, Sounds, turns everything off. Calm mode leaves out the sound for a run.
- A browser lets no page make a sound before the first tap, so the opening screen is silent when Loop has only just been opened.
- Pitches keep above 350 Hz, which a phone's speaker can play. Their loudness was measured against the chimes'; nobody but the owner has listened yet.
Tests: `t_sound.py` (19).
