# Tests the things of the learner's own (first added in Version 40): the running project and the real-tool cards, search, the week's challenge, Blink's outfits,
# text size and contrast, certificates, photographs, the wide layout, and the saving fixes.   python3 t_yours.py
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:400] if extra != '' else ''))
DAYS = "const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };"
START = "() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); const S = window.__loop.state(); S.sound = false; S.ob = 1; }"
# marks whole units of a course as finished: seed('python', 6) finishes its first six units
SEED = "([c, n]) => { const S = window.__loop.state(), C = COURSES.find(x => x.id === c); S.course = c; C.units.slice(0, n).forEach(u => u.lessons.forEach(l => { S.done[l.id] = { n: 1, best: 100, d: LOOP_LOGIC.dayNum(new Date()) - 2 }; })); window.__loop.go('home'); }"
UNFOLD = "() => { for (let k = 0; k < 40; k++) { const b = [...document.querySelectorAll('#main [data-fold]')].find(x => x.getAttribute('aria-expanded') === 'false'); if (!b) break; b.click(); } }"
CLOSE = "() => { const c = document.querySelector('#sheet [data-close]'); if (c) c.click(); }"
OVER = "() => { const de = document.documentElement, w = window.innerWidth, out = []; document.querySelectorAll('#app *, #sheet *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.height && (r.right > w + 1 || r.left < -1) && !e.closest('.code, .con-body, .xl-host, .tabs, .ed, .sr, .confetti, .keys')) out.push((e.className || e.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right)); }); return [de.scrollWidth > w + 1 ? 'page ' + de.scrollWidth : ''].concat(out.slice(0, 5)).filter(Boolean); }"

with sync_playwright() as p:
    b, pg, logs = new(p, 'light', 390, 800)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    ev = pg.evaluate
    ev(START)

    # ── the words: every course has its project and its cards ──
    data = ev("() => COURSES.map(c => ({ id: c.id, units: c.units.map(u => u.id), pj: (LOOP_PROJECT[c.id] || { stages: [] }).stages.map(s => [s.unit, s.ticks.length, !!s.title && !!s.brief]), real: c.units.map(u => LOOP_REAL[u.id] ? 1 : 0) }))")
    wrong = [c['id'] for c in data if [s[0] for s in c['pj']] != c['units'] or any(not (2 <= s[1] <= 4 and s[2]) for s in c['pj'])]
    check('every one of the %d courses has a project with a stage for each of its units, in order' % len(data), not wrong, wrong)
    wrong = [c['id'] for c in data if any(c['real'][:4]) or not all(c['real'][4:])]
    check('every unit from Level 2 upwards has a real-tool card, and Level 1 has none', not wrong, wrong)
    check('no card or stage belongs to a unit that does not exist', ev("() => { const ids = new Set(); COURSES.forEach(c => c.units.forEach(u => ids.add(u.id))); return Object.keys(LOOP_REAL).every(k => ids.has(k)) && Object.keys(LOOP_PROJECT).every(k => COURSES.some(c => c.id === k)); }"))

    # ── the Learn list ──
    ev(SEED, ['python', 0]); ev(UNFOLD)
    rows = ev("() => [...document.querySelectorAll('#main [data-pj]')].map(b => [b.dataset.pj, b.closest('.row').className, b.innerText])")
    check('a new learner sees a project row under every unit, waiting', len(rows) == len(data[0]['units']) and all('wait' in r[1] and 'Opens when this unit is finished' in r[2] for r in rows), rows[:2])
    pg.locator('#main [data-pj]').first.click(); pg.wait_for_timeout(80)
    check('a stage that is not open yet says why, and has no ticks', ev("() => !document.querySelector('#sheet [data-tick]') && /opens when the unit is finished/.test(document.querySelector('#sheet .sheet').innerText)"))
    ev(CLOSE)
    ev(SEED, ['python', 6]); ev(UNFOLD)
    rows = ev("() => [...document.querySelectorAll('#main [data-pj]')].map(b => b.closest('.row').className)")
    check('once units are finished their stages are open, and the rest still wait', len(rows) == len(data[0]['units']) and ['wait' in r for r in rows] == [False] * 6 + [True] * (len(rows) - 6), rows)
    real = ev("() => [...document.querySelectorAll('#main [data-real]')].map(b => [b.dataset.real, b.closest('.row').className])")
    check('every unit from Level 2 upwards has a real-tool row, open for the finished ones only', [r[0] for r in real] == data[0]['units'][4:] and ['wait' in r[1] for r in real] == [False, False] + [True] * (len(real) - 2), real)
    pg.locator('#main [data-pj="u1"]').click(); pg.wait_for_timeout(80)
    n = pg.locator('#sheet [data-tick]').count()
    check('the stage sheet shows the brief and a tick list', n == 3 and 'Open the shop' in pg.locator('#sheet h3').inner_text())
    pg.locator('#sheet [data-tick]').nth(0).click(); pg.locator('#sheet [data-tick]').nth(1).click()
    check('ticks are kept as they are made', ev("() => window.__loop.state().pj.u1") == 3 and pg.locator('#sheet [data-tick][aria-pressed="true"]').count() == 2)
    pg.locator('#sheet [data-tick]').nth(1).click()
    check('a tick can be taken back', ev("() => window.__loop.state().pj.u1") == 1)
    pg.locator('#sheet [data-tick]').nth(1).click(); pg.locator('#sheet [data-tick]').nth(2).click(); ev(CLOSE); pg.wait_for_timeout(80)
    check('with every tick made the row is marked done', 'won' in ev("() => document.querySelector('#main [data-pj=\"u1\"]').closest('.row').className") and 'Ticked off' in pg.locator('#main [data-pj="u1"]').inner_text())
    saved = ev("() => JSON.parse(localStorage.getItem('loop.v1')).pj")
    check('and it is saved', saved == {'u1': 7}, saved)
    pg.locator('#main [data-pj="u2"]').click(); pg.locator('#sheet [data-play]').click(); pg.wait_for_timeout(250)
    check('Open the Playground goes there, in the course’s language, with the stage in hand shown', ev("() => window.__loop.view()") == 'play' and 'Put a price on things' in pg.locator('.pj-card summary').inner_text())
    pg.locator('.pj-card summary').click(); pg.locator('.pj-card [data-tick]').first.click()
    check('the card in the Playground ticks the same list', ev("() => window.__loop.state().pj.u2") == 1)
    ev("() => window.__loop.go('home')"); ev(UNFOLD)
    pg.locator('#main [data-real="u5"]').click(); pg.wait_for_timeout(80)
    check('a real-tool card gives the job, and says it is not marked', 'shopping.py' in pg.locator('#sheet .sh-t').inner_text() and 'can’t check it' in pg.locator('#sheet .sh-t').inner_text())
    pg.locator('#sheet [data-did]').click(); pg.wait_for_timeout(80)
    check('ticking it off marks the row, with no XP given', ev("() => window.__loop.state().real.u5") == 1 and 'won' in ev("() => document.querySelector('#main [data-real=\"u5\"]').closest('.row').className") and ev("() => Object.keys(window.__loop.state().days).length") == 0)
    pg.locator('#main [data-real="u7"]').click(); pg.wait_for_timeout(80)
    check('a card for an unfinished unit waits', ev("() => !document.querySelector('#sheet [data-did]')")); ev(CLOSE)
    ev("() => { const S = window.__loop.state(); S.course = 'excel'; COURSES.find(c => c.id === 'excel').units.slice(0, 5).forEach(u => u.lessons.forEach(l => { S.done[l.id] = { n: 1, best: 90, d: 5 }; })); window.__loop.go('home'); }"); ev(UNFOLD)
    pg.locator('#main [data-real="x5"]').click(); pg.wait_for_timeout(80)
    check('where there is a drawn map of the real tool, the card shows it', pg.locator('#sheet .fig svg').count() == 1); ev(CLOSE)
    ev("() => { const S = window.__loop.state(); S.course = 'python'; window.__loop.go('home'); }")
    for u in ('u5', 'u6'):
        ev("u => { const b = document.querySelector('#main [data-fold=\"' + u + '\"]'); if (b && b.getAttribute('aria-expanded') === 'true') b.click(); }", u)
    folded = ev("() => [...document.querySelectorAll('#main [data-real]')].map(b => b.dataset.real)")
    check('under a folded, finished unit the card still shows until it is ticked off', 'u6' in folded and 'u5' not in folded and ev("() => document.querySelector('#main [data-fold=u6]').getAttribute('aria-expanded')") == 'false', folded)

    # ── search ──
    pg.locator('[data-chip="find"]').click(); pg.wait_for_timeout(100)
    check('the search button opens a sheet with a box to type in', pg.locator('.find-in').count() == 1 and 'every lesson' in pg.locator('.find-n').inner_text())
    pg.locator('.find-in').fill('join'); pg.wait_for_timeout(350)
    hits = ev("() => [...document.querySelectorAll('.find-out .nrow')].map(b => b.innerText)")
    check('typing finds lessons and teaching cards in other courses too', len(hits) > 5 and any('SQL' in h for h in hits) and 'teaching card' in pg.locator('.find-n').inner_text(), hits[:2])
    pg.locator('.find-in').fill('zzqx'); pg.wait_for_timeout(350)
    check('a search with no match says so', pg.locator('.find-out .nrow').count() == 0 and 'Nothing found' in pg.locator('.find-n').inner_text())
    pg.locator('.find-in').fill('left join'); pg.wait_for_timeout(350)
    first = pg.locator('.find-out .nrow').first.inner_text()
    card = ev("() => { const b = [...document.querySelectorAll('.find-out .tag')].find(t => t.textContent === 'Teaching cards'); return b ? b.nextElementSibling.dataset.hit : null; }")
    check('two words must both be there', 'join' in first.lower(), first)
    pg.locator('.find-out .nrow[data-hit="%s"]' % card).click(); pg.wait_for_timeout(120)
    check('a teaching card opens to be read, with its example', pg.locator('#sheet .prose').count() == 1 and pg.locator('#sheet [data-goto]').inner_text() == 'Show it in the course')
    pg.locator('#sheet [data-back]').click(); pg.wait_for_timeout(350)
    check('Results goes back to the same search', pg.locator('.find-in').input_value() == 'left join' and pg.locator('.find-out .nrow').count() > 0)
    pg.locator('.find-out .nrow[data-hit="%s"]' % card).click(); pg.wait_for_timeout(120); pg.locator('#sheet [data-goto]').click(); pg.wait_for_timeout(250)
    st = ev("() => { const f = document.querySelector('.row.flash'), m = document.querySelector('#main').getBoundingClientRect(), r = f ? f.getBoundingClientRect() : null; return [window.__loop.view(), window.__loop.state().course, !!f, r ? r.top >= m.top && r.bottom <= m.bottom : false, document.documentElement.scrollTop]; }")
    check('Show it in the course switches course and brings the lesson into view', st[0] == 'home' and st[1] in ('sql', 'tsql') and st[2] and st[3] and st[4] == 0, st)
    pg.locator('[data-chip="find"]').click(); pg.locator('.find-in').fill('hello world'); pg.wait_for_timeout(350)
    pg.locator('.find-out .nrow').first.click(); pg.wait_for_timeout(100)
    lab = pg.locator('#sheet [data-goto]').inner_text(); pg.locator('#sheet [data-goto]').click(); pg.wait_for_timeout(300)
    check('a lesson that is open can be started from the search', lab in ('Do it again', 'Start the lesson') and ev("() => window.__loop.view()") == 'lesson', lab)
    ev("() => { window.__loop.L(); window.__loop.go('home'); }")

    # ── the week's challenge ──
    ev("() => { const S = window.__loop.state(); " + DAYS + " S.days = {}; S.wk = null; S.goal = 20; S.calm = false; window.__loop.go('dash'); }")
    w = ev("() => window.__loop.weekly()")
    check('the dashboard shows this week’s challenge, with nothing done yet', pg.locator('.d-chal').count() == 1 and w['got'] == 0 and not w['done'] and w['say'] in pg.locator('.d-chal').inner_text(), w)
    ev("() => { const S = window.__loop.state(); const now = new Date(), dow = (now.getDay() + 6) % 7; " + DAYS + " S.days[d(0)] = 500; for (let i = 1; i <= dow; i++) S.days[d(i)] = 20; S.wk.n = 12; window.__loop.go('dash'); }")
    w = ev("() => window.__loop.weekly()")
    dow = ev("() => (new Date().getDay() + 6) % 7")
    done = w['done'] or (w['kind'] == 'days' and dow < 3)
    check('XP, days and lessons this week are counted from Monday', w['xp'] == 500 + 20 * dow and w['days'] == dow + 1 and w['n'] == 12, w)
    if w['done']:
        pg.locator('[data-wcard]').click(); pg.wait_for_timeout(100)
        txt = pg.locator('#sheet .wcard').inner_text()
        check('a finished challenge gives a result card with the week’s numbers', 'Challenge done' in txt and str(w['xp']) in txt and pg.locator('#sheet [data-copy]').count() == 1, txt)
        check('the card fits the screen', ev(OVER) == [], ev(OVER)); ev(CLOSE)
    else:
        check('a days challenge cannot be finished before enough days have passed', w['kind'] == 'days' and not pg.locator('[data-wcard]').count(), w)
    ev("() => { const S = window.__loop.state(); S.calm = true; window.__loop.go('dash'); }")
    check('calm mode has no challenge', pg.locator('.d-chal').count() == 0)
    ev("() => { const S = window.__loop.state(); S.calm = false; S.wk = { w: '2020-01-06', n: 9 }; }")
    check('a new week starts the count again', ev("() => window.__loop.weekly().n") == 0)
    n0 = ev("() => window.__loop.weekly().n")
    ev("() => window.__loop.start('u9l1')"); pg.wait_for_timeout(200); ev("() => window.__loop.finishNow()"); pg.wait_for_timeout(250)
    check('finishing a lesson counts towards the week', ev("() => window.__loop.state().wk.n") == n0 + 1 and ev("() => window.__loop.view()") == 'result')

    # ── Blink's outfits ──
    ev("() => { const S = window.__loop.state(); S.done = {}; S.days = {}; S.fit = 'none'; S.course = 'python'; window.__loop.go('stats'); }")
    fits = ev("() => [...document.querySelectorAll('.fit')].map(b => [b.dataset.fit, b.disabled])")
    check('a new learner has only the plain Blink', fits == [['none', False], ['cap', True], ['specs', True], ['bow', True], ['crown', True]], fits)
    ev("() => { const S = window.__loop.state(); COURSES[0].lessons.slice(0, 4).forEach(l => { S.done[l.id] = { n: 1, best: 100, d: 3 }; }); window.__loop.start(COURSES[0].lessons[4].id); }"); pg.wait_for_timeout(200)
    ev("() => window.__loop.finishNow()"); pg.wait_for_timeout(250)
    check('the fifth lesson unlocks the cap, and the result says so', 'Blink’s cap' in pg.locator('.res-con').inner_text(), pg.locator('.res-con').inner_text())
    ev("() => window.__loop.go('stats')"); pg.locator('[data-fit="cap"]').click(); pg.wait_for_timeout(100)
    ev("() => window.__loop.go('home')")
    check('the outfit chosen is worn wherever Blink appears', ev("() => window.__loop.state().fit") == 'cap' and pg.locator('.say .blink.fit-cap').count() == 1)
    box = ev("() => { const u = document.querySelector('.say .blink u').getBoundingClientRect(); return [u.width > 10, u.height > 5]; }")
    check('and it is drawn', box == [True, True], box)
    a = pg.locator('.say p').inner_text(); pg.locator('[data-blink]').click(); pg.wait_for_timeout(60); b2 = pg.locator('.say p').inner_text(); pg.locator('[data-blink]').click(); pg.wait_for_timeout(60); c2 = pg.locator('.say p').inner_text()
    check('tapping Blink brings another line about the course', b2 != a or c2 != b2, [a, b2, c2])
    lines = ev("() => LOOP_BLINK.python.go")
    pg.locator('[data-blink]').click(); pg.wait_for_timeout(60); d2 = pg.locator('.say p').inner_text()
    check('the first tap brings a word for the hour, and by the third the lines are the course’s own', b2 not in lines and len(b2) > 10 and d2 in lines, [b2, c2, d2])

    # ── text size ──
    ev("() => window.__loop.go('stats')"); pg.locator('[data-size="2"]').click(); pg.wait_for_timeout(150)
    z = ev("() => [getComputedStyle(document.documentElement).getPropertyValue('--zoom'), window.__loop.state().size, Math.round(document.querySelector('#app').getBoundingClientRect().height), window.innerHeight, Math.round(document.querySelector('#app').getBoundingClientRect().width)]")
    check('Larger zooms the app by a fifth, and it still fills the screen exactly', z[0] == '1.2' and z[1] == 2 and z[2] == z[3] and z[4] == 390, z)
    check('nothing is pushed off the side in the settings', ev(OVER) == [], ev(OVER))
    for v in ('home', 'dash', 'practice', 'play'):
        ev("v => window.__loop.go(v)", v); pg.wait_for_timeout(120)
        check('nothing is pushed off the side at the larger size: ' + v, ev(OVER) == [], ev(OVER))
    ev("() => window.__loop.start('u2l2')"); pg.wait_for_timeout(250)
    for i in range(14):
        if ev("() => !!document.querySelector('.step .ed-ta')"): break
        ev("() => { const L = window.__loop.L(); L.queue.shift(); L.done++; window.__loop.go('lesson'); }"); pg.wait_for_timeout(120)
    pg.locator('.step .ed-ta').click(); pg.keyboard.press('Control+A'); pg.keyboard.type('print(6 * 7)'); pg.wait_for_timeout(100)
    pg.locator('.step [data-run], .step .run').first.click(); pg.wait_for_timeout(1200)
    con = pg.locator('.con-body').first.inner_text()
    check('the editor still types and runs at the larger size', '42' in con, con[:120])
    check('and a coding task fits the screen', ev(OVER) == [], ev(OVER))
    ev("() => window.__loop.go('home')")
    pg.set_viewport_size({'width': 330, 'height': 760}); pg.wait_for_timeout(200)
    z = ev("() => getComputedStyle(document.documentElement).getPropertyValue('--zoom')")
    ev("() => window.__loop.go('stats')")
    check('on a very narrow screen the size is held back, and the settings say so', float(z or 1) <= 1.04 and 'held back' in pg.locator('#main').inner_text(), z)
    check('nothing is cut off there', ev(OVER) == [], ev(OVER))
    pg.set_viewport_size({'width': 390, 'height': 800}); pg.wait_for_timeout(200)
    ev("() => window.__loop.go('stats')"); pg.locator('[data-size="0"]').click(); pg.wait_for_timeout(100)
    check('Normal puts it back', ev("() => getComputedStyle(document.documentElement).getPropertyValue('--zoom')") == '')

    # ── high contrast ──
    before = ev("() => getComputedStyle(document.documentElement).getPropertyValue('--text').trim()")
    pg.locator('[data-hcset]').click(); pg.wait_for_timeout(100)
    after = ev("() => [document.documentElement.dataset.hc, getComputedStyle(document.documentElement).getPropertyValue('--text').trim(), getComputedStyle(document.documentElement).getPropertyValue('--line').trim(), window.__loop.state().hc]")
    check('high contrast changes the colours and is remembered', after[0] == '1' and after[1] == '#000000' and before != after[1] and after[3] is True, [before, after])
    pg.emulate_media(color_scheme='dark'); pg.wait_for_timeout(100)
    dk = ev("() => [getComputedStyle(document.documentElement).getPropertyValue('--text').trim(), getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()]")
    check('and it has a dark version', dk == ['#FFFFFF', '#000000'], dk)
    pg.emulate_media(color_scheme='light')
    ev("() => { const b = [...document.querySelectorAll('#main [data-reset]')][0]; b.click(); document.querySelector('#sheet [data-yes]').click(); }"); pg.wait_for_timeout(200)
    check('a reset keeps the reading settings', ev("() => window.__loop.state().hc") is True and ev("() => document.documentElement.dataset.hc") == '1')
    ev("() => { const S = window.__loop.state(); S.hc = false; S.ob = 1; window.__loop.look(); }")

    # ── certificates ──
    ev(SEED, ['python', 4]); ev(UNFOLD)
    check('a finished level has a certificate on the Learn list, and an unfinished one has none', pg.locator('#main [data-cert]').count() == 1)
    pg.locator('#main [data-cert]').click(); pg.wait_for_timeout(100)
    txt = pg.locator('#sheet .cert').inner_text()
    check('it names the level, the course and what was done', 'Level 1, Beginner' in txt and 'Python course' in txt and '13 lessons' in txt and 'Say hello' in txt, txt)
    check('it carries the date the level was finished', ev("() => { const d = new Date(); d.setDate(d.getDate() - 2); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }") in txt, txt)
    check('it says plainly that it is not a qualification', 'isn’t a formal qualification' in pg.locator('#sheet').inner_text())
    pg.locator('.cert-name input').fill('Sam Example'); pg.wait_for_timeout(50)
    check('it fits the screen', ev(OVER) == [], ev(OVER))
    check('there is no Print button where printing is blocked', pg.locator('#sheet [data-print]').count() == 0)
    ev(CLOSE); pg.wait_for_timeout(100)
    check('the name is remembered', ev("() => JSON.parse(localStorage.getItem('loop.v1')).name") == 'Sam Example')
    ev("() => window.__loop.go('can')"); pg.wait_for_timeout(100)
    check('the certificate is also beside the list of skills', pg.locator('.can-certs [data-cert]').count() == 1)
    pg.locator('.can-certs [data-cert]').click(); pg.wait_for_timeout(100)
    check('and opens from there with the name filled in', pg.locator('.cert-name input').input_value() == 'Sam Example'); ev(CLOSE)
    ev("() => { const S = window.__loop.state(), C = COURSES.find(c => c.id === 'git'); S.course = 'git'; const ls = C.levels[0].lessons; ls.slice(0, -1).forEach(l => { S.done[l.id] = { n: 1, best: 100, d: 7 }; }); window.__loop.start(ls[ls.length - 1].id); }"); pg.wait_for_timeout(250)
    ev("() => window.__loop.finishNow()"); pg.wait_for_timeout(300)
    check('finishing a level offers its certificate on the result screen', pg.locator('#foot [data-cert]').count() == 1 and 'That completes Level 1' in pg.locator('.res-sub').inner_text())
    check('Blink marks the moment', pg.locator('.res-top .blink.spin').count() == 1)
    pg.locator('#foot [data-cert]').click(); pg.wait_for_timeout(100)
    check('and it opens', 'Git' in pg.locator('#sheet .cert').inner_text()); ev(CLOSE)
    check('the two buttons fit side by side', ev(OVER) == [], ev(OVER))

    # ── photographs ──
    ph = ev("() => { const out = []; COURSES.forEach(c => c.lessons.forEach(l => l.steps.forEach((s, i) => { if (s.fig && LOOP_FIGS[s.fig] && LOOP_FIGS[s.fig].img) out.push([l.id + '#' + (i + 1), s.fig, LOOP_FIGS[s.fig].alt.length > 40, LOOP_FIGS[s.fig].cap.length > 20]); }))); return out; }")
    check('twenty-five photographs sit on teaching cards in PC hardware and Networking', len(ph) == 25 and all(x[2] and x[3] for x in ph) and all(x[0][:2] in ('pc', 'nw') for x in ph), ph)
    ev("() => window.__loop.start('nw3l1')"); pg.wait_for_timeout(500)
    im = ev("() => { const i = document.querySelector('.step .fig.photo img'); return i ? [i.complete, i.naturalWidth, i.alt.length > 40, Math.round(i.getBoundingClientRect().width)] : null; }")
    check('a photograph loads, with words for a screen reader, and fits the card', im and im[0] and im[1] == 840 and im[2] and 200 < im[3] <= 390, im)

    # ── the page itself never scrolls ──
    ev(SEED, ['python', 6]); ev(UNFOLD)
    ev("() => { const r = [...document.querySelectorAll('#main .les-btn')].pop(); r.scrollIntoView({ block: 'start' }); }")
    sc = ev("() => [document.documentElement.scrollHeight, document.documentElement.clientHeight, document.documentElement.scrollTop, Math.round(document.querySelector('#app').getBoundingClientRect().top)]")
    check('scrolling a row into view cannot slide the whole app up', sc[0] == sc[1] and sc[2] == 0 and sc[3] == 0, sc)

    # ── saving ──
    t = ev("() => { const t = window.__loop.tidy({ pj: { u1: 7, bad: -2, big: 9999 }, real: { u5: 1, x: 'no' }, fit: 'tutu', size: 9, hc: 'yes', name: 5, wk: { w: 'soon', n: 4 } }); return [t.pj, t.real, t.fit, t.size, t.hc, t.name, t.wk]; }")
    check('saved data that has been damaged is put right', t == [{'u1': 7}, {'u5': 1}, 'none', 0, False, '', None], t)
    m = ev("() => { const S = window.__loop.state(); S.calm = true; S.wrap = false; S.exp = 2; S.proj = { u7l3: 'print(1)' }; S.rb = { u7l3: 10 }; S.pj = { u1: 1 }; S.real = { u5: 1 }; S.fit = 'cap'; S.size = 1; S.hc = true; S.name = 'Sam'; S.at = 50;"
           " const R = JSON.parse(JSON.stringify(S)); R.at = 10; R.calm = false; R.wrap = true; R.proj = { u8l3: 'print(2)' }; R.rb = { u7l3: 30, u8l3: 5 }; R.pj = { u1: 6, u2: 1 }; R.real = { u6: 1 }; R.fit = 'none'; R.size = 0; R.hc = false; R.name = '';"
           " const M = window.__loop.merge(R); return [M.calm, M.wrap, M.exp, Object.keys(M.proj).sort(), M.rb, M.pj, Object.keys(M.real).sort(), M.fit, M.size, M.hc, M.name]; }")
    check('merging with the account’s copy keeps calm mode, kept builds and the rest, and adds the ticks together', m == [True, False, 2, ['u7l3', 'u8l3'], {'u7l3': 30, 'u8l3': 5}, {'u1': 7, 'u2': 1}, ['u5', 'u6'], 'cap', 1, True, 'Sam'], m)
    ev("() => { const S = window.__loop.state(); S.calm = false; S.wrap = true; S.hc = false; S.size = 0; S.fit = 'none'; window.__loop.look(); window.__loop.go('home'); }")
    check('no errors on the console', errs(logs) == [], errs(logs)[:3])
    b.close()

    # ── a wide screen ──
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 800}, color_scheme='light'); pg = ctx.new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:300]))
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET); ev = pg.evaluate
    ev(START); ev(SEED, ['python', 1])
    wd = ev("() => Math.round(document.querySelector('#app').getBoundingClientRect().width)")
    check('on a wide screen the Learn list has a roomier column', wd == 760, wd)
    ev("() => window.__loop.go('play')"); pg.wait_for_timeout(300)
    g = ev("() => { const l = document.querySelector('.page.play > .pane-l').getBoundingClientRect(), r = document.querySelector('.page.play > .pane-r').getBoundingClientRect(); return [Math.round(l.right), Math.round(r.left), Math.round(r.width), Math.abs(l.top - r.top) < 4]; }")
    check('the Playground puts the editor beside the words', g[0] < g[1] and g[2] > 600 and g[3], g)
    ev("() => window.__loop.start('u2l2')"); pg.wait_for_timeout(250)
    one = ev("() => { const s = document.querySelector('.step').getBoundingClientRect(); return [document.querySelector('.step').classList.contains('two'), Math.round(s.width)]; }")
    for i in range(14):
        if ev("() => !!document.querySelector('.step.two')"): break
        ev("() => { const L = window.__loop.L(); L.queue.shift(); L.done++; window.__loop.go('lesson'); }"); pg.wait_for_timeout(120)
    g = ev("() => { const l = document.querySelector('.step.two > .pane-l').getBoundingClientRect(), r = document.querySelector('.step.two > .pane-r').getBoundingClientRect(), f = document.querySelector('#foot .key').getBoundingClientRect(); return [Math.round(l.right), Math.round(r.left), Math.abs(l.top - r.top) < 4, Math.round(f.left) >= Math.round(r.left) - 2, document.querySelector('#app').dataset.two]; }")
    check('a teaching card stays in one readable column', one[0] is False and one[1] <= 760, one)
    check('a coding task has the question on the left and the editor on the right, with Check under the editor', g[0] < g[1] and g[2] and g[3] and g[4] == '1', g)
    pg.locator('.step .ed-ta').click(); pg.keyboard.press('Control+A'); pg.keyboard.type('print(6 * 7)')
    pg.locator('.step [data-run], .step .run').first.click(); pg.wait_for_timeout(1200)
    check('and it runs', '42' in pg.locator('.con-body').first.inner_text())
    check('no errors on the console (wide)', errs(logs) == [], errs(logs)[:3])
    b.close()

    # ── a phone keeps the single column ──
    b, pg, logs = new(p, 'light', 390, 800)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET); ev = pg.evaluate
    ev(START); ev("() => window.__loop.start('u2l2')"); pg.wait_for_timeout(250)
    for i in range(14):
        if ev("() => !!document.querySelector('.step.two')"): break
        ev("() => { const L = window.__loop.L(); L.queue.shift(); L.done++; window.__loop.go('lesson'); }"); pg.wait_for_timeout(120)
    g = ev("() => { const l = document.querySelector('.step.two > .pane-l').getBoundingClientRect(), r = document.querySelector('.step.two > .pane-r').getBoundingClientRect(); return [Math.round(l.bottom) <= Math.round(r.top) + 1, Math.round(l.left) === Math.round(r.left)]; }")
    check('on a phone the same task is one column, question first', g == [True, True], g)
    b.close()
    # ── the narrowest phone the layout is checked at ──
    b, pg, logs = new(p, 'dark', 320, 640)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET); ev = pg.evaluate
    ev(START); ev(SEED, ['tsql', 6]); ev(UNFOLD)
    def fits(name):
        o = ev(OVER); check('at 320 pixels wide nothing is cut off: ' + name, o == [], o)
    fits('the Learn list with its new rows')
    pg.locator('#main [data-pj="t1"]').click(); pg.wait_for_timeout(80); fits('a project stage'); ev(CLOSE)
    pg.locator('#main [data-real="t5"]').click(); pg.wait_for_timeout(80); fits('a real-tool card with its map'); ev(CLOSE)
    pg.locator('#main [data-cert]').click(); pg.wait_for_timeout(80); pg.locator('.cert-name input').fill('Alexandria Featherstonehaugh-Smythe'); fits('a certificate with a long name'); ev(CLOSE)
    pg.locator('[data-chip="find"]').click(); pg.locator('.find-in').fill('select'); pg.wait_for_timeout(350); fits('search results')
    pg.locator('.find-out .nrow').last.click(); pg.wait_for_timeout(100); fits('a card opened from search'); ev(CLOSE)
    ev("() => { const S = window.__loop.state(); " + DAYS + " const dow = (new Date().getDay() + 6) % 7; for (let i = 0; i <= dow; i++) S.days[d(i)] = 2000; S.wk = null; window.__loop.weekly(); S.wk.n = 30; window.__loop.go('dash'); }")
    fits('the dashboard with the week’s challenge')
    if pg.locator('[data-wcard]').count():
        pg.locator('[data-wcard]').click(); pg.wait_for_timeout(80); fits('the result card, with large numbers'); ev(CLOSE)
    ev("() => window.__loop.go('stats')"); fits('the settings')
    ev("() => window.__loop.go('play')"); pg.wait_for_timeout(200); fits('the Playground with the project card')
    if pg.locator('.pj-card summary').count():
        pg.locator('.pj-card summary').click(); fits('the project card, open')
    ev("() => window.__loop.go('can')"); fits('the skills list with certificates')
    ev("() => { const S = window.__loop.state(), C = COURSES.find(c => c.id === 'git'); S.course = 'git'; const ls = C.levels[0].lessons; ls.slice(0, -1).forEach(l => { S.done[l.id] = { n: 1, best: 100, d: 7 }; }); window.__loop.start(ls[ls.length - 1].id); }"); pg.wait_for_timeout(250)
    ev("() => window.__loop.finishNow()"); pg.wait_for_timeout(300); fits('the result screen with a certificate button')
    check('no errors on the console (320)', errs(logs) == [], errs(logs)[:3])
    b.close()
print('%d pass, %d fail' % (ok, bad))
