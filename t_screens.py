# Tests of the screens around the lessons: the result, Practice, the dashboard, the settings switches and the speed round's start.   python3 t_screens.py
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:400] if extra != '' else ''))
SEED = """() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const S = window.__loop.state(), T = LOOP_LOGIC.dayNum(new Date()); S.ob = 1; S.sound = false; S.course = 'python'; S.name = 'Sam Lee';
  const give = (c, n) => COURSES.find(x => x.id === c).lessons.slice(0, n).forEach((l, i) => { S.done[l.id] = { n: 1, best: 90, d: T - 9 }; l.steps.forEach((q, j) => { if (q.t !== 'learn') S.mem[l.id + '.' + j] = [2, T + (i + j) % 3 - 1]; }); });
  give('python', 12); give('linux', 20); S.days[LOOP_LOGIC.dkey(new Date())] = 5; window.__loop.go('dash'); }"""
with sync_playwright() as p:
    b, pg, logs = new(p, 'light', 390, 844); pg.goto(URL); pg.wait_for_timeout(700); ev = pg.evaluate; ev(SEED); pg.wait_for_timeout(200)
    # ── **bold** in a card's text is bold, and Python's ** in code isn't touched ──
    CARD = """([id, i]) => { window.__loop.start(id); const L = window.__loop.L(), md = COURSES.map(c => c.lessons.find(l => l.id === id)).find(Boolean).steps[i].md; L.queue = L.queue.slice(L.queue.findIndex(x => L.steps[x].md === md)); window.__loop.go('lesson');
      const m = document.querySelector('#main .step'), c = m.cloneNode(true); c.querySelectorAll('code, .code').forEach(x => x.remove());
      return [[...m.querySelectorAll('p strong, li strong')].map(e => e.textContent), c.textContent.includes('**'), [...m.querySelectorAll('code.ic')].some(e => e.textContent.includes('**'))]; }"""
    r = ev(CARD, ['g12l1', 0]); check('two stars either side make a word bold', r[0] == ['fork'] and not r[1], r)
    r = ev(CARD, ['u19l3', 3]); check('two stars in code stay as they are', r[2] and not r[0] and not r[1], r); ev("window.__loop.go('dash')"); pg.wait_for_timeout(200)
    # ── every screen says the same thing ──
    dash = ev("[document.querySelector('.d-hi').textContent, document.querySelector('.d-act b').textContent, document.querySelector('.d-act small').textContent]")
    ev("window.__loop.hello()"); pg.wait_for_timeout(100); hello = pg.locator('.hl-h').inner_text(); facts = pg.locator('.hl-facts').inner_text(); ev("document.querySelector('#sheet [data-close]').click()")
    ev("window.__loop.go('practice')"); pg.wait_for_timeout(100); due = ev("[...document.querySelectorAll('.card')].find(c => /Review/.test(c.querySelector('h2').textContent)).querySelector('p b').textContent")
    check('the dashboard and the opening screen greet in the same words, by first name', dash[0] == hello and 'Sam' in hello and 'Lee' not in hello, (dash[0], hello))
    check('the dashboard, the opening screen and Practice give the same number to review', dash[1] == due + ' to review' and due.split()[0] + ' to review' in facts, (dash, facts, due))
    check('and the dashboard says how many wait in other courses', 'In Python, and ' in dash[2], dash[2])
    # ── notes ──
    n = ev("[...document.querySelectorAll('.nf')].map(d => d.open)")
    check('notes are folded by unit, with the latest open', len(n) >= 3 and n[-1] and not any(n[:-1]), n)
    pg.locator('input.find').fill('loop'); n = ev("[...document.querySelectorAll('.nf')].map(d => d.open)")
    check('searching the notes opens every unit that has a match', len(n) >= 1 and all(n), n)
    pg.locator('.nf .nrow').first.tap(); check('a note opens from there', pg.locator('#sheet .notes').count() == 1); ev("document.querySelector('#sheet [data-close]').click()")
    # ── the speed round ──
    pg.locator('[data-speed]').tap(); pg.wait_for_timeout(100)
    check('the speed round says what it is before the clock starts', '60 seconds' in pg.locator('.sp-ready').inner_text() and ev("document.querySelector('.prog.time i').style.width") == '100%')
    pg.locator('#foot .key.wide').tap(); pg.wait_for_timeout(200); check('and starts with a question', pg.locator('.step.fast .q').count() == 1); pg.locator('#top .x').tap()
    # ── switches ──
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(100)
    sws = pg.get_by_role('switch'); names = [x for x in ('High contrast', 'Sounds', 'Wrap long lines', 'Terminal, a command at a time', 'Calm mode') if pg.get_by_role('switch', name=x).count() == 1]
    check('each setting that is on or off is a switch, named after its row', sws.count() == 5 and len(names) == 5, (sws.count(), names))
    s = pg.get_by_role('switch', name='Wrap long lines'); s.focus(); pg.keyboard.press('Space'); pg.wait_for_timeout(50)
    check('a switch works from the keyboard and keeps the focus', s.get_attribute('aria-checked') == 'false' and ev("window.__loop.state().wrap") is False and ev("document.activeElement.dataset.wrapset !== undefined"), s.get_attribute('aria-checked'))
    pg.locator('#sw-wrapset').tap(); pg.wait_for_timeout(50)
    check('tapping anywhere on the row turns it back', s.get_attribute('aria-checked') == 'true' and ev("window.__loop.state().wrap") is True)
    small = ev("[...document.querySelectorAll('.tog')].map(b => b.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length"); check('the switches are big enough to tap', small == 0, small)
    # ── the result ──
    nxt = ev("() => { const C = COURSES.find(c => c.id === 'python'), l = C.lessons[12]; window.__loop.start(l.id); window.__loop.L().best = 4; window.__loop.finishNow(); return C.lessons[13].title; }"); pg.wait_for_timeout(1500)
    t = ev("[...document.querySelectorAll('.rt')].map(x => [x.querySelector('b').textContent, x.querySelector('small').textContent])")
    xp = ev("window.__loop.state().days[LOOP_LOGIC.dkey(new Date())]") - 5
    check('the result shows XP, accuracy and the streak large, and the running numbers end on the true ones', t == [[str(xp), 'XP earned'], ['100%', 'right first time'], ['1', 'day streak']], (t, xp))
    check('the next lesson is on the result', pg.locator('.res-next b').inner_text() == 'Next: ' + nxt, pg.locator('.res-next').inner_text())
    pg.locator('.res-next').tap(); pg.wait_for_timeout(200); check('and one tap starts it', ev("window.__loop.view() + window.__loop.L().lesson.title") == 'lesson' + nxt)
    ev("() => { window.__loop.state().calm = true; window.__loop.finishNow(); }"); pg.wait_for_timeout(1200)
    txt = pg.locator('.res').inner_text(); check('calm mode keeps XP and streaks off the result, and says how it went', 'XP' not in txt and 'streak' not in txt and '100%' in txt, txt)
    check('nothing in the console', not errs(logs), errs(logs)[:3]); b.close()
    # ── at every size, nothing sticks out or is cut off ──
    for w in (320, 390):
        b, pg, logs = new(p, 'dark', w, 700); pg.goto(URL); pg.wait_for_timeout(600); pg.evaluate(SEED); pg.add_style_tag(content=QUIET)
        for size in (0, 2):
            pg.evaluate("n => { window.__loop.state().size = n; window.__loop.go('stats'); document.querySelector('[data-size=\"' + n + '\"]').click(); }", size); wrong = []
            for v in ('stats', 'practice', 'dash', 'result'):
                pg.evaluate("v => { if (v !== 'result') window.__loop.go(v); else { window.__loop.start(COURSES.find(c => c.id === 'python').lessons[12].id); window.__loop.finishNow(); } }", v); pg.wait_for_timeout(150)
                wrong += [v + ': ' + x for x in pg.evaluate("""() => { const out = [], W = innerWidth; document.querySelectorAll('.rt, .rt *, .tog, .rowset, .card, .card-h *, .nf, .nf *, .res-next, .res-next *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push(e.className + ' ' + Math.round(r.right));
                  if (/^(B|SMALL|H2)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent.slice(0, 30)); }); return out.slice(0, 4); }""")]
            check('at %d px, text size %d, everything fits' % (w, size), not wrong, wrong)
        b.close()
print('%d pass, %d fail' % (ok, bad))
