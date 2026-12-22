# Tests the opening screen and the rest of what Version 42 added: Blink's words for the hour and for how the lessons are going, the new faces in the feedback
# panel and on the result screen, the setting that switches the opening screen off, and the picture credits.   python3 t_hello.py
import json, re, sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
# Served from a web address, as learners get it. Opened as a file, Chromium sometimes drops the tab's sessionStorage on a reload (13 times in 42),
# so "not shown again in the same session" could fail with nothing wrong in Loop.
if URL.startswith('file://'):
    import functools, http.server, os, threading
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    folder, page = os.path.split(URL[7:])
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=folder))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], page)
ok = bad = 0
def check(name, cond, extra=None):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:300] if extra is not None else ''))
DAYS = "const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };"
def seed(hour, days, rec=(), name='', extra=''):
    return ("(() => { " + DAYS + " Date.prototype.getHours = () => %d; if (sessionStorage.getItem('t.seeded') || localStorage.getItem('loop.v1')) return; sessionStorage.setItem('t.seeded', '1'); const S = { ob: 1, days: {}, done: {}, mem: {}, name: %s, rec: %s, course: 'python', sound: false };"
            " %s.forEach(n => { S.days[d(n)] = 30; }); ['u1l1', 'u1l2', 'u1l3', 'u2l1'].forEach(id => { S.done[id] = { n: 1, best: 100, d: 1 }; }); %s localStorage.setItem('loop.v1', JSON.stringify(S)); })()"
            % (hour, json.dumps(name), json.dumps(list(rec)), json.dumps(list(days)), extra))
def opened(p, hour, days, rec=(), name='', extra='', scheme='dark', w=390, h=780, hello=True):
    b, pg, logs = new(p, scheme, w, h, hello=hello)
    pg.add_init_script(seed(hour, days, rec, name, extra))
    pg.goto(URL); pg.wait_for_timeout(700); pg.add_style_tag(content=QUIET)
    return b, pg, logs
shown = lambda pg: pg.locator('.sheet.hello').count() == 1
with sync_playwright() as p:
    allerrs = []
    # ── the opening screen ──
    b, pg, logs = new(p, hello=True); pg.goto(URL); pg.wait_for_timeout(700)
    check('a brand new learner gets the first-run welcome, not the opening screen', not shown(pg) and pg.locator('.ob-skip, #sheet [data-begin]').count() >= 1)
    allerrs += errs(logs); b.close()

    b, pg, logs = opened(p, 9, [1, 2, 3], [[100, 1], [100, 1], [100, 1]], 'Declan Finch')
    ev = pg.evaluate
    check('someone with a history is met by the opening screen', shown(pg))
    check('the greeting fits the hour and uses the first name', pg.locator('.hl-h').inner_text() == 'Good morning, Declan', pg.locator('.hl-h').inner_text())
    check('three clean lessons: Blink says so, with a happy face', 'Three lessons in a row without a mistake' in pg.locator('.hl-say').inner_text() and 'happy' in ev("document.querySelector('.hl .blink').className"))
    facts = pg.locator('.hl-facts').inner_text()
    check('the facts row has the streak and today’s XP', '3-day streak' in facts and 'of 20 XP today' in facts, facts)
    check('the next lesson is named', 'Numbers and maths' in pg.locator('.hl-next').inner_text(), pg.locator('.hl-next').inner_text())
    check('it is a dialog with a name, and the main button has the focus', ev("(() => { const s = document.querySelector('.sheet.hello'); return s.getAttribute('role') === 'dialog' && !!s.getAttribute('aria-label') && document.activeElement && document.activeElement.hasAttribute('data-next'); })()"))
    wide = ev("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
    box = ev("(() => { const r = document.querySelector('.hl-acts [data-next]').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; })()")
    check('it fits the screen: nothing spills sideways, and the button is in view', not wide and box[0] > 0 and box[1] <= box[2], box)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    check('Escape closes it, and the dashboard is underneath', not shown(pg) and ev("window.__loop.view()") == 'dash')
    pg.reload(); pg.wait_for_timeout(700)
    check('it is not shown again in the same session', not shown(pg))
    ev("() => { const S = window.__loop.state(); S.hi = Date.now() - 4 * 3600 * 1000; document.dispatchEvent(new Event('visibilitychange')); }"); pg.wait_for_timeout(200)
    check('coming back after four hours brings it up again', shown(pg))
    pg.locator('.hl-acts [data-next]').tap(); pg.wait_for_timeout(500)
    check('Start the lesson goes straight into the next lesson', ev("window.__loop.view()") == 'lesson' and ev("window.__loop.L().lesson.id") == 'u2l2', ev("window.__loop.view()"))
    allerrs += errs(logs); b.close()

    heads = {}
    for hour in (6, 13, 19, 2):
        b, pg, logs = opened(p, hour, [1]); heads[hour] = (pg.locator('.hl-h').inner_text() if shown(pg) else None, pg.locator('.hl-say').inner_text() if shown(pg) else None); allerrs += errs(logs); b.close()
    check('the greeting changes with the hour', [heads[h][0] for h in (6, 13, 19, 2)] == ['Good morning', 'Good afternoon', 'Good evening', 'Hello, night owl'], heads)
    check('and so does what Blink says (four different lines)', len(set(v[1] for v in heads.values())) == 4, heads)

    b, pg, logs = opened(p, 19, [0, 1], [[40, 1], [50, 1], [55, 1]])
    cls = pg.evaluate("document.querySelector('.hl .blink').className")
    check('a hard patch: Blink says so kindly, without the grin', 'hard going' in pg.locator('.hl-say').inner_text() and 'kind' in cls and 'happy' not in cls, cls)
    check('a day already practised is marked safe', 'safe for today' in pg.locator('.hl-facts').inner_text(), pg.locator('.hl-facts').inner_text())
    allerrs += errs(logs); b.close()

    b, pg, logs = new(p, hello=True)
    pg.add_init_script(seed(15, [5, 6], [[80, 5], [90, 5]], 'Declan')); pg.goto(URL); pg.wait_for_timeout(500)
    c0 = pg.evaluate("document.querySelector('.hl .blink').className")
    pg.wait_for_timeout(1500); c1 = pg.evaluate("document.querySelector('.hl .blink').className")
    check('after five days away Blink is found asleep, and wakes up', 'sleepy' in c0 and 'sleepy' not in c1 and 'happy' in c1 and 'nodded off' in pg.locator('.hl-say').inner_text(), [c0, c1])
    allerrs += errs(logs); b.close()

    b, pg, logs = opened(p, 23, [1], extra='S.calm = true;')
    facts = pg.locator('.hl-facts').inner_text() if pg.locator('.hl-facts').count() else ''
    check('calm mode: the opening screen has no streak and no XP', shown(pg) and 'streak' not in facts and 'XP' not in facts and 'streak' not in pg.locator('.hl').inner_text(), facts)
    allerrs += errs(logs); b.close()

    b, pg, logs = opened(p, 9, [1], extra='S.nohello = true;')
    check('switched off in settings, it stays away', not shown(pg))
    pg.evaluate("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    pressed = lambda: [b.get_attribute('data-hello') for b in pg.locator('[data-hello][aria-pressed="true"]').all()]
    check('the setting offers every time, now and then, and off, and reads Off', pg.locator('[data-hello]').count() == 3 and pressed() == ['off'], pressed())
    pg.locator('[data-hello="hours"]').tap(); pg.wait_for_timeout(250)
    check('tapping Now and then switches the opening screen back on, and that is saved', pressed() == ['hours'] and pg.evaluate("JSON.parse(localStorage.getItem('loop.v1')).nohello") is False)
    pg.locator('[data-hello="always"]').tap(); pg.wait_for_timeout(250)
    check('tapping Every time is saved', pressed() == ['always'] and pg.evaluate("JSON.parse(localStorage.getItem('loop.v1')).hialways") is True)
    # (the seed plants its data once a tab: on a reload the test browser can run it before the page's storage is attached, when it would plant it again)
    pg.evaluate("window.__loop.go('dash')"); pg.wait_for_timeout(300); pg.evaluate("sessionStorage.setItem('loop.hi', '1')"); pg.reload()
    try: pg.wait_for_selector('.sheet.hello', timeout=8000)      # a busy machine can take more than a second to start the app
    except Exception: pass
    check('set to Every time, it comes up again when Loop is opened again', shown(pg))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(200)
    check('but not on coming back to Loop a moment later', not shown(pg))
    allerrs += errs(logs); b.close()

    for w, extra, tag in ((320, '', '320 pixels wide'), (360, 'S.size = 2;', 'the largest text size'), (1280, '', 'a wide screen')):
        b, pg, logs = opened(p, 9, [1, 2], [[100, 1], [100, 1]], 'Bartholomew', extra, 'light', w, 640 if w < 1000 else 800)
        m = pg.evaluate("(() => { const de = document.documentElement, s = document.querySelector('.sheet.hello'), r = document.querySelector('.hl-acts [data-next]').getBoundingClientRect(), h = document.querySelector('.hl-h').getBoundingClientRect(); return [de.scrollWidth > de.clientWidth + 1, s.scrollWidth > s.clientWidth + 1, h.left >= 0 && h.right <= innerWidth + 1, r.bottom <= innerHeight + 1 || s.scrollHeight > s.clientHeight]; })()")
        check('the opening screen at %s: nothing spills sideways, and the button can be reached' % tag, m == [False, False, True, True], m)
        allerrs += errs(logs); b.close()

    # ── the home message knows the hour ──
    b, pg, logs = opened(p, 10, [0], hello=False)        # practised today, so that no note about a lost streak is waiting
    ev = pg.evaluate
    say = lambda: pg.locator('.say p').inner_text()
    lines = {}
    for hour in (6, 10, 13, 16, 20, 23):
        ev("(h) => { " + DAYS + " Date.prototype.getHours = () => h; const S = window.__loop.state(); S.days = {}; S.days[d(2)] = 30; S.frz = 0; S.mem = {}; window.__loop.all().forEach(l => l.steps.forEach(s => { if (s.sid) S.mem[s.sid] = [3, LOOP_LOGIC.dayNum(new Date()) + 9]; })); window.__loop.go('home'); }", hour); pg.wait_for_timeout(60)
        lines[hour] = say()
    go = ev("LOOP_BLINK.python.go.concat(LOOP_BLINK.python.early, LOOP_BLINK.python.far)")
    check('on a quiet day Blink opens with a word for the hour, then the course’s line', all(any(v.endswith(g) and len(v) > len(g) + 10 for g in go) for v in lines.values()), lines)
    check('the word for the hour is different at six parts of the day', len(set(v.split('. ')[0] for v in lines.values())) >= 5, [v[:50] for v in lines.values()])
    ev("() => { " + DAYS + " const S = window.__loop.state(); S.days = {}; S.days[d(1)] = 30; }")
    streaks = {}
    for hour in (9, 13, 16, 2):
        ev("(h) => { Date.prototype.getHours = () => h; window.__loop.go('home'); }", hour); pg.wait_for_timeout(60); streaks[hour] = say()
    check('with a streak running, the streak line changes with the hour', 'starts with one lesson' in streaks[9] and 'lunchtime' in streaks[13] and 'this afternoon' in streaks[16] and 'A new day has begun' in streaks[2], streaks)
    # tapping Blink: the hour, then form (when there is something to say), then the course
    ev("() => { Date.prototype.getHours = () => 10; const S = window.__loop.state(); S.rec = [[100, 1], [100, 1]]; window.__loop.go('home'); }"); pg.wait_for_timeout(60)
    taps = []
    for i in range(3): pg.locator('[data-blink]').tap(); pg.wait_for_timeout(80); taps.append((say(), ev("document.querySelector('.say .blink').className")))
    check('tapping Blink brings the hour, then how it’s going, then the course, with a different move each time',
          ('morning' in taps[0][0].lower() or 'fresh head' in taps[0][0]) and 'Two clean lessons running' in taps[1][0] and taps[2][0] in go and len(set(t[1] for t in taps)) == 3, taps)

    # ── in a lesson: Blink's face in the feedback panel ──
    def answer(right):
        ev("() => { const L = window.__loop.L(); const i = L.steps.findIndex((s, k) => s.t === 'choice' && L.queue.indexOf(k) >= 0); L.queue = [i].concat(L.queue.filter(x => x !== i)); window.__loop.go('lesson'); }"); pg.wait_for_timeout(250)
        idx = ev("() => { const L = window.__loop.L(), s = L.steps[L.queue[0]], want = s.opts[s.a].replace(/`/g, ''); return [...document.querySelectorAll('.opt')].findIndex(o => o.innerText.trim().endsWith(want)); }")
        pg.locator('.opt').nth(idx if right else (1 if idx == 0 else 0)).tap(); pg.wait_for_timeout(100)
        pg.locator('#foot .key').first.tap(); pg.wait_for_timeout(250)
        got = (ev("(document.querySelector('.fb-b .blink') || {}).className || ''"), pg.locator('.fb-h').inner_text())
        pg.locator('#foot .fb-acts .key').last.tap(); pg.wait_for_timeout(250)
        return got
    ev("() => { window.__loop.state().calm = false; window.__loop.start('u2l2'); }"); pg.wait_for_timeout(500)
    m1 = answer(False); m2 = answer(False)
    check('a miss: Blink shakes its head, with a flat mouth', 'oops' in m1[0] and ' no' in m1[0] and m1[1] == 'Not quite', m1)
    check('a second miss running: a kinder face', 'kind' in m2[0], m2)
    r1 = answer(True)
    check('a right answer after a miss: a nod, and a word for getting there', 'happy' in r1[0] and 'nod' in r1[0], r1)
    ev("() => { window.__loop.start('u2l3'); }"); pg.wait_for_timeout(400)
    ev("() => { window.__loop.L().combo = 5; }"); r2 = answer(True)
    check('six right in a row: wide eyes', 'wow' in r2[0], r2)
    ev("() => { window.__loop.state().calm = true; window.__loop.L().combo = 7; }"); r3 = answer(True); ev("() => { window.__loop.state().calm = false; }")
    check('in calm mode a long run gets the ordinary nod', 'wow' not in r3[0] and 'nod' in r3[0], r3)
    box = ev("(() => { const f = document.querySelector('#foot'); return f.scrollWidth <= f.clientWidth + 1; })()")
    check('the face does not push the feedback panel wider', box)

    # ── the result screen, and the record of how lessons went ──
    def finish(lid, misses=0):
        ev("(id) => window.__loop.start(id)", lid); pg.wait_for_timeout(300)
        ev("(n) => { const L = window.__loop.L(); for (let i = 0; i < n; i++) L.miss[i] = 1; window.__loop.finishNow(); }", misses); pg.wait_for_timeout(350)
        return pg.locator('.res-sub').inner_text(), ev("(document.querySelector('.res-top .blink') || {}).className || ''"), ev("window.__loop.state().rec.slice()")
    ev("() => { const S = window.__loop.state(); S.rec = []; }")
    a = finish('u2l2'); b2 = finish('u2l3'); c = finish('u3l1')
    check('each finished lesson is recorded, with how accurate it was', [x[0] for x in c[2]] == [100, 100, 100], c[2])
    check('a clean lesson gets a cheer', 'cheer' in a[1] or 'spin' in a[1], a[1])
    check('the third clean lesson in a row is remarked on', 'three clean lessons in a row' in c[0], c[0])
    d4 = finish('u3l2', 6)
    check('a lesson with mistakes is recorded as such, and gets no cheer', d4[2][-1][0] < 100 and 'cheer' not in d4[1], (d4[2][-1], d4[1]))
    e5 = finish('u3l3', 0)
    check('a clean lesson after a hard one is remarked on', ('After a hard one' in e5[0]) if d4[2][-1][0] < 70 else True, (d4[2][-1], e5[0]))
    ev("() => { const S = window.__loop.state(); S.rec = new Array(20).fill([50, 1]); }"); f6 = finish('u4l1')
    check('only the last dozen lessons are kept', len(f6[2]) == 12, len(f6[2]))
    kept = ev("() => { const t = window.__loop.tidy({ rec: [[150, 3.4], 'x', [50, 2], [NaN, 1]], hi: -5, nohello: 'yes', hialways: 1 }); return [t.rec, t.hi, t.nohello, t.hialways]; }")
    check('damaged saved data is tidied', kept == [[[100, 3], [50, 2]], 0, False, False], kept)
    merged = ev("() => { const S = window.__loop.state(); S.rec = [[90, 5]]; S.hi = 500; S.nohello = true; S.at = Date.now(); const M = window.__loop.merge({ days: {}, done: {}, mem: {}, cp: {}, sr: {}, at: 1, rec: [[10, 1]], hi: 900, nohello: false }); return [M.rec, M.hi, M.nohello]; }")
    check('merging the account’s copy keeps the newer record and setting, and the later time', merged == [[[90, 5]], 900, True], merged)
    allerrs += errs(logs); b.close()

    # ── a backup inside Claude: offered only where Claude's downloads capability answers, and saved through it ──
    DL = ("window.__saved = []; window.claude = { use: n => new Promise(r => setTimeout(() => r(n === 'downloads' ? { save: o => window.__no ? Promise.reject({ code: window.__no }) : "
          "(window.__saved.push([o.filename, JSON.parse(o.data).ob]), Promise.resolve({ status: 'saved' })) } : null), 100)) };")
    b, pg, logs = opened(p, 9, [1], hello=False)
    pg.evaluate("window.__loop.go('stats')"); pg.wait_for_timeout(400)
    check('outside Claude and outside the installed app, no backup is offered', pg.locator('[data-backup]').count() == 0)
    allerrs += errs(logs); b.close()
    b, pg, logs = opened(p, 9, [1], extra=DL, hello=False)
    pg.evaluate("window.__loop.go('stats')"); pg.wait_for_timeout(500)
    check('inside Claude, with downloads, the backup is offered', pg.locator('[data-backup]').count() == 1 and 'Claude account' in pg.locator('[data-backup]').locator('xpath=ancestor::section[1]').inner_text())
    pg.locator('[data-backup]').tap(); pg.wait_for_timeout(300)
    saved = pg.evaluate("window.__saved")
    check('Save a backup hands Claude a .json file of the progress', len(saved) == 1 and re.match(r'loop-progress-\d{4}-\d\d-\d\d\.json$', saved[0][0]) and saved[0][1] == 1 and 'Backup saved' in pg.locator('#toast').inner_text(), saved)
    pg.evaluate("window.__no = 'unavailable'"); pg.locator('[data-backup]').tap(); pg.wait_for_timeout(300)
    check('if Claude can’t save it, the learner is told', 'couldn’t be saved' in pg.locator('#toast').inner_text(), pg.locator('#toast').inner_text())
    allerrs += errs(logs); b.close()

    # ── picture credits ──
    b, pg, logs = opened(p, 10, [1], hello=False, scheme='light')
    ev = pg.evaluate
    def fig(lid, q):
        ev("([id, q]) => { window.__loop.start(id); const L = window.__loop.L(); L.queue = [q].concat(L.queue.filter(x => x !== q)); window.__loop.go('lesson'); }", [lid, q]); pg.wait_for_timeout(300)
        return ev("(() => { const f = document.querySelector('.fig.photo'); if (!f) return null; const a = f.querySelector('.fig-by'), i = f.querySelector('img'); return [i.complete && i.naturalWidth > 0, !!i.getAttribute('alt'), a ? [a.getAttribute('href'), a.innerText, a.target, a.rel] : null]; })()")
    got = {k: fig(*v) for k, v in {'m2': ('pc1l3', 4), 'board': ('pc1l2', 0), 'plug': ('nw3l4', 2), 'fibre': ('nw1l1', 4), 'tidy': ('nw11l2', 0), 'dust': ('pc7l3', 2)}.items()}
    check('the five new photographs are drawn in their lessons, each with words for a screen reader', all(got[k] and got[k][0] and got[k][1] for k in ('m2', 'board', 'plug', 'fibre', 'tidy')), got)
    by = [got[k][2] for k in ('board', 'plug', 'tidy')]
    check('the three under CC BY-SA carry a credit that links to their own page and opens outside the app', all(x and x[0].startswith('https://commons.wikimedia.org/wiki/File:') and 'CC BY-SA 4.0' in x[1] and x[2] == '_blank' and 'noopener' in x[3] for x in by), by)
    check('the CC0 pictures carry none', got['m2'][2] is None and got['fibre'][2] is None and got['dust'] and got['dust'][2] is None, [got['m2'], got['fibre'], got['dust']])
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(200); pg.locator('[data-credits]').tap(); pg.wait_for_timeout(250)
    links = ev("[...document.querySelectorAll('#sheet .credits a')].map(a => a.getAttribute('href'))")
    check('settings has a credits list: sixteen pictures, each with its page and its licence', pg.locator('#sheet h3').inner_text() == 'Picture credits' and len([l for l in links if 'commons.wikimedia.org/wiki/File:' in l]) == 16 and len([l for l in links if 'creativecommons.org' in l]) == 17 and pg.locator('#sheet .credits li').count() == 16, links)
    check('nothing in the console', not (allerrs + errs(logs)), (allerrs + errs(logs))[:3])
    b.close()
print('%d pass, %d fail' % (ok, bad))
sys.exit(1 if bad else 0)
