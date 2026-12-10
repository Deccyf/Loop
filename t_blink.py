# Tests what Blink says in each course, and the row of courses on Practise and in the Playground.   python3 t_blink.py
import sys, re
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, term
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:300] if extra else ''))
SOLVE = term(open('e2e_opt.py', encoding='utf-8').read().split('SOLVE = """', 1)[1].split('"""', 1)[0])      # (term fills in the shared way to answer a task that is a terminal)
DAYS = "const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };"
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    ev = pg.evaluate
    ev("() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.state().sound = false; }")
    say = lambda: pg.locator('.say p').inner_text()
    ids = ev("COURSES.map(c => c.id)")
    B = ev("LOOP_BLINK")
    check('every course has lines for Blink', all(c in B for c in ids), [c for c in ids if c not in B])
    # a brand new learner: Blink introduces itself and the course
    firsts = {}
    for c in ids:
        ev("c => { const S = window.__loop.state(); S.course = c; window.__loop.go('home'); }", c); pg.wait_for_timeout(60)
        firsts[c] = say()
    wrong = [c for c in ids if not (firsts[c].startswith('I’m Blink. ' + B[c]['first']) and 'Tap Start and' in firsts[c])]
    check('a new learner is welcomed with the course’s own first line, in all %d courses' % len(ids), not wrong, [(c, firsts[c]) for c in wrong][:2])
    check('no two courses open with the same words', len(set(firsts.values())) == len(ids))
    # someone with a history: an ordinary day
    ev("() => { Date.prototype.getHours = () => 10; }")       # mid-morning, so that the evening streak warning stays out of the way
    def seed(course, n, xp=0, streak=False):
        ev("([c, n, xp, st]) => { const S = window.__loop.state(); " + DAYS + " S.course = c; S.done = {}; S.mem = {}; S.days = {}; S.frz = 0; if (st) S.days[d(1)] = 30; else S.days[d(2)] = 30; if (xp) S.days[d(0)] = xp; window.__loop.all().filter(l => l.course.id === c).slice(0, n).forEach(l => S.done[l.id] = { n: 1, best: 100, d: LOOP_LOGIC.dayNum(new Date()) }); window.__loop.go('home'); }", [course, n, xp, streak]); pg.wait_for_timeout(60)
        return say()
    ends = lambda m, lines: any(m.endswith(x) for x in lines)
    for c in ('python', 'excel', 'linux', 'sec'):
        m = seed(c, 8)
        check(c + ': on an ordinary day Blink says one of the course’s own lines', ends(m, B[c]['go']), m)
    ev("() => { const S = window.__loop.state(); window.__loop.all().forEach(l => l.steps.forEach(s => { if (s.sid) S.mem[s.sid] = [3, LOOP_LOGIC.dayNum(new Date()) + 9]; })); window.__loop.go('home'); }"); pg.wait_for_timeout(60)
    m = say(); check('with nothing due for review: a word for the hour, then the course’s line', ends(m, B['sec']['go']) and m not in B['sec']['go'], m)
    a, e = seed('python', 8), seed('excel', 8)
    check('two courses say different things on the same day', a != e, a)
    m = seed('git', 2); check('git, two lessons in: an early line or an everyday one', ends(m, B['git']['early'] + B['git']['go']), m)
    total = ev("COURSES.find(c => c.id === 'net').lessons.length")
    m = seed('net', total - 3); check('networking, nearly finished: a line for someone far in, or an everyday one', ends(m, B['net']['far'] + B['net']['go']), m)
    seen = set()
    for n in range(4, 16): seen.add(seed('react', n))
    check('the line changes as lessons are finished (%d different lines over 12 lessons)' % len(seen), len(seen) >= 4, seen)
    m1 = seed('react', 9); ev("window.__loop.go('dash')"); ev("window.__loop.go('home')"); pg.wait_for_timeout(60)
    check('and stays the same when the screen is drawn again', say() == m1, say())
    m = seed('sql', 6, xp=10)
    check('part of the way to the goal: the XP left, then the course’s line', re.match(r'^\d+ XP to go for today’s goal\. ', m) and any(m.endswith(x) for x in B['sql']['go']), m)
    m = seed('js', 6, streak=True)
    hour = ev("new Date().getHours()")
    check('with a streak running: the streak line, then the course’s line', ('streak' in m) and any(m.endswith(x) for x in B['js']['go']), m)
    ev("() => { Date.prototype.getHours = () => 21; }"); late = seed('js', 6, streak=True); ev("() => { Date.prototype.getHours = () => 10; }")
    check('in the evening the streak warning stands alone', late.startswith('Your 1-day streak ends at midnight') and not any(x in late for x in B['js']['go']), late)
    m = seed('pc', 0)
    check('a course not yet started, by someone with a history: its first line, with no introduction', m.startswith(B['pc']['first']) and 'I’m Blink' not in m and 'Tap Start' in m, m)
    ev("() => { const S = window.__loop.state(); S.calm = true; window.__loop.go('home'); }"); pg.wait_for_timeout(60)
    m = seed('cf', 7); check('calm mode: the course’s line, and no XP or streak talk', ends(m, B['cf']['go']) and 'XP' not in m and 'streak' not in m, m)
    ev("() => { window.__loop.state().calm = false; }")
    # the end of a lesson
    seed('python', 3)
    lid = ev("window.__loop.all().filter(l => l.course.id === 'python')[3].id"); ev("id => window.__loop.start(id)", lid); pg.wait_for_timeout(300)
    view = ev(SOLVE); pg.wait_for_timeout(400)
    sub = pg.locator('.res-sub').inner_text() if view == 'result' else view
    plain = any(x in sub for x in B['python']['win'] + B['python']['miss'])
    check('after a lesson, the result screen carries one of the course’s lines (or a bigger piece of news)', view == 'result' and (plain or re.search(r'goal|streak|Level|row', sub)), sub)
    # the row of courses: nothing hidden off the side, and More lists the rest
    for w in (320, 390, 560):
        pg.set_viewport_size({'width': w, 'height': 760})
        for v, attr in (('play', 'data-pl'), ('practice', 'data-c')):
            seed('python', 5); ev("v => window.__loop.go(v)", v); pg.wait_for_timeout(120)
            cut = ev("() => [...document.querySelectorAll('.seg2.wrap .key')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5; }).length")
            wide = ev("() => document.documentElement.scrollWidth > innerWidth + 1")
            check('%s at %dpx: no chip is cut off, and the page does not scroll sideways' % (v, w), cut == 0 and not wide and pg.locator('.seg2.wrap [data-more]').count() == 1, (cut, wide))
    pg.set_viewport_size({'width': 390, 'height': 760})
    ev("window.__loop.go('play')"); pg.wait_for_timeout(120)
    pg.locator('.seg2.wrap [data-more]').tap(); pg.wait_for_timeout(250)
    n = pg.locator('#sheet [data-pick]').count()
    langs = len(set(ev("COURSES.map(c => c.lang)")))
    check('More in the Playground lists every language once (%d)' % n, n == langs and pg.locator('#sheet h3').inner_text() == 'Choose a language' and pg.locator('#sheet [data-pick="python"][aria-current="true"]').count() == 1)
    pg.screenshot(path='b_more.png')
    pg.locator('#sheet [data-pick="sql"]').tap(); pg.wait_for_timeout(350)
    check('picking SQL there switches the Playground to SQL, and the sheet closes', ev("window.__loop.state().pgLang") == 'sql' and ev("document.querySelector('#sheet').hidden") and pg.locator('.seg2.wrap [data-pl="sql"][aria-pressed="true"]').count() == 1)
    pg.locator('.seg2.wrap [data-more]').tap(); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    check('Escape closes the list without changing anything', ev("document.querySelector('#sheet').hidden") and ev("window.__loop.state().pgLang") == 'sql')
    # a learner who uses every course sees them all, wrapped, and no More button
    ev("() => { const S = window.__loop.state(); COURSES.forEach(c => { S.done[c.lessons[0].id] = { n: 1, best: 100, d: 1 }; }); window.__loop.go('practice'); }"); pg.wait_for_timeout(150)
    cut = ev("() => [...document.querySelectorAll('.seg2.wrap .key')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5; }).length")
    check('with every course in use, all %d chips show and none is cut off' % len(ids), cut == 0 and pg.locator('.seg2.wrap .key').count() == len(ids) and pg.locator('.seg2.wrap [data-more]').count() == 0, cut)
    pg.screenshot(path='b_all.png')
    errs = [l for l in logs if 'Content Security Policy' not in l]
    check('nothing in the console', not errs, errs[:2])
    b.close()
print('\n%d passed, %d failed' % (ok, bad))
sys.exit(1 if bad else 0)
