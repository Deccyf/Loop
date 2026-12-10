# The changes made after the user-research pass: first run, calm mode, kinder streak message, speed round, projects, chips.
from playwright.sync_api import sync_playwright
from shot import new, URL, errs, term
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m.encode('ascii', 'replace').decode(), flush=True)
SOLVE = """async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]; const foot = () => [...document.querySelectorAll('#foot .key.wide')].pop();
  const waitFor = async fn => { for (let i = 0; i < 600; i++) { if (fn()) return; await sleep(25); } };
  __TERM__
  let g = 0; while (window.__loop.view() === 'lesson' && g++ < 60) { const L = window.__loop.L(), s = L.steps[L.queue[0]];
    if (s.t === 'learn') { if (s.code && !s.norun) { foot().click(); await waitFor(() => /Continue/.test(foot().textContent)); } foot().click(); }
    else if (s.t === 'choice') { $$('.opt').find(o => +o.dataset.i === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok')); foot().click(); }
    else if (s.t === 'type') { const i = $('.tin'); i.value = s.answers[0]; i.dispatchEvent(new Event('input', { bubbles: true })); foot().click(); await waitFor(() => $('#foot.fb.ok')); foot().click(); }
    else if (s.t === 'spot') { $$('.pick .cl').find(c => +c.dataset.l === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok')); foot().click(); }
    else if (s.t === 'blank') { for (const x of s.gaps) $$('.bank .cap').find(c => !c.disabled && c.textContent === x).click(); foot().click(); await waitFor(() => $('#foot.fb.ok')); foot().click(); }
    else if (s.t === 'order') { for (const x of s.lines) $$('.bank .cap').find(c => !c.disabled && c.textContent === x).click(); foot().click(); await waitFor(() => $('#foot.fb.ok')); foot().click(); }
    else if (await answerTerm(s.sol)) { await waitFor(() => $('#foot.fb')); foot().click(); }
    else { const ta = $('.ed-ta'); ta.value = s.sol; ta.dispatchEvent(new Event('input', { bubbles: true })); foot().click(); await waitFor(() => $('#foot.fb')); foot().click(); }
    await sleep(30); } return window.__loop.view(); }"""
SOLVE = term(SOLVE)
DAYS = "const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };"
STILL = '.brand i,.blink i{animation:none!important}'
with sync_playwright() as p:
    # ── first run ──
    b, pg, logs = new(p, 'dark'); ev = lambda js, a=None: pg.evaluate(js, a)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=STILL)
    rows = pg.locator('#sheet [data-pick="course"] [data-v]')
    ok(rows.count() == ev("COURSES.length") and 'Best after JavaScript' in pg.locator('#sheet').inner_text(), f'the first screen offers all {rows.count()} courses, and says which build on another')
    pg.screenshot(path='o_01_courses.png')
    pg.locator('#sheet [data-v="excel"]').scroll_into_view_if_needed(); pg.locator('#sheet [data-v="excel"]').tap(); pg.locator('[data-next]').tap(); pg.wait_for_timeout(150)
    ok('in settings' in pg.locator('#sheet').inner_text() and 'Progress tab' not in pg.locator('#sheet').inner_text(), 'the daily-amount screen points to settings, not the old Progress tab')
    pg.locator('[data-next]').tap(); pg.wait_for_timeout(150); pg.screenshot(path='o_02_exp.png')
    ok('Have you done this before?' in pg.locator('#sheet').inner_text() and pg.locator('#sheet [data-pick="exp"] [data-v]').count() == 3, 'the last screen asks about experience, in place of a streak target')
    pg.locator('#sheet [data-pick="exp"] [data-v="2"]').tap(); pg.locator('[data-begin]').tap(); pg.wait_for_timeout(500); pg.screenshot(path='o_03_test.png')
    ok(ev("window.__loop.state().course") == 'excel' and pg.locator('#sheet [data-start]').count() == 1 and 'Level 1' in pg.locator('#sheet').inner_text(), 'an experienced learner is offered the test that skips Level 1: ' + pg.locator('#sheet h3').inner_text())
    b.close()
    b, pg, logs = new(p, 'dark'); ev = lambda js, a=None: pg.evaluate(js, a)
    pg.goto(URL); pg.wait_for_timeout(900); pg.locator('[data-next]').tap(); pg.locator('[data-next]').tap(); pg.locator('#sheet [data-pick="exp"] [data-v="1"]').tap(); pg.locator('[data-begin]').tap(); pg.wait_for_timeout(300)
    ok('checkpoint' in pg.locator('.say p').inner_text(), 'someone with a little experience is told about checkpoints: ' + pg.locator('.say p').inner_text()[:70])
    b.close()
    # ── calm mode ──
    b, pg, logs = new(p, 'dark'); ev = lambda js, a=None: pg.evaluate(js, a)
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=STILL); pg.locator('[data-begin]').first.tap(); pg.wait_for_timeout(200)
    ev("() => { const S = window.__loop.state(); " + DAYS + " S.sound = false; window.__loop.lessons().slice(0, 6).forEach(k => S.done[k] = { n: 1, best: 90 }); [1, 2, 3].forEach(n => S.days[d(n)] = 25); window.__loop.go('stats'); }"); pg.wait_for_timeout(200)
    pg.locator('[data-calmset]').tap(); pg.wait_for_timeout(300)
    ok(ev("window.__loop.state().calm") is True and pg.locator('#top .chip:not(.find)').count() == 0 and pg.locator('#top .chip.find').count() == 1, 'switching calm mode on removes the streak and XP counters from the header')
    t = pg.locator('#main').inner_text()
    ok('Daily goal' not in t and 'days running' not in t and 'First lesson' in t, 'settings drops the XP goal and the streak milestones, and keeps the rest')
    ev("window.__loop.go('home')"); pg.wait_for_timeout(200); pg.screenshot(path='o_04_calm_home.png')
    ok(pg.locator('.quests').count() == 0 and pg.locator('.goal-top').count() == 0 and 'streak' not in pg.locator('.say p').inner_text().lower(), 'the Learn screen drops the goal bar and quests: "' + pg.locator('.say p').inner_text() + '"')
    ev("window.__loop.go('dash')"); pg.wait_for_timeout(200); pg.screenshot(path='o_05_calm_dash.png', full_page=False)
    t = pg.locator('.dash').inner_text()
    ok(pg.locator('.d-ring').count() == 0 and 'streak' not in t.lower() and 'XP' not in t and 'goal' not in t.lower() and pg.locator('.d-go').count() == 1, 'the dashboard keeps the next lesson and the charts, with no streak, ring, goal or XP')
    lab = pg.locator('.d-week').get_attribute('aria-label'); ok('XP' not in lab and 'goal' not in lab, 'and its chart is described without them: ' + lab[:80])
    ev("document.querySelector('#main').scrollTop = 99999"); pg.wait_for_timeout(200); pg.screenshot(path='o_05b_calm_dash_end.png')
    ev("window.__loop.start(window.__loop.lessons()[6])"); pg.wait_for_timeout(300); view = ev(SOLVE); pg.wait_for_timeout(1600); pg.screenshot(path='o_06_calm_result.png')
    t = pg.locator('.res').inner_text()
    ok(view == 'result' and 'accuracy' in t and '\nxp' not in t.lower() and 'streak' not in t.lower() and pg.locator('.week').count() == 0, 'the result screen shows the score and nothing else: ' + ' / '.join(x for x in t.split('\n') if x.strip())[:110])
    pg.locator('#foot .key.wide').last.tap(); pg.wait_for_timeout(200)
    ev("window.__loop.go('stats')"); pg.locator('[data-calmset]').tap(); pg.wait_for_timeout(300); ok(pg.locator('#top .chip:not(.find)').count() == 2 and 'Daily goal' in pg.locator('#main').inner_text(), 'switching it off brings everything back')
    # ── a missed day, with and without a freeze ──
    ev("() => { const S = window.__loop.state(); " + DAYS + " S.days = {}; S.fz = {}; S.frz = 0; S.lost = ''; [4, 5, 6, 7, 8].forEach(n => S.days[d(n)] = 25); window.__loop.settle(); window.__loop.go('home'); }"); pg.wait_for_timeout(300)
    m = pg.locator('.say p').inner_text(); pg.screenshot(path='o_07_lost.png')
    ok('still here' in m and pg.locator('.say .blink.sad').count() == 0, 'after a broken streak the message is about what was kept, with no sad face: ' + m[:120])
    ev("() => { const S = window.__loop.state(); " + DAYS + " S.days = {}; S.fz = {}; S.frz = 1; S.lost = ''; [2, 3, 4].forEach(n => S.days[d(n)] = 25); window.__loop.settle(); window.__loop.go('home'); }"); pg.wait_for_timeout(300)
    m = pg.locator('.say p').inner_text(); ok('streak freeze' in m and ev("window.__loop.streak()") == 3, 'one missed day with a freeze in hand keeps the streak: ' + m[:90])
    # ── speed round in the courses that had too few quick questions ──
    for c in ('excel', 'git'):
        n = ev("c => { const S = window.__loop.state(); S.course = c; window.__loop.all().filter(l => l.course.id === c).slice(0, 6).forEach(l => S.done[l.id] = { n: 1, best: 100 }); window.__loop.go('practice'); return window.__loop.speedPool(); }", c)
        ok(n >= 8 and pg.locator('[data-speed]').is_enabled(), f'{c}: halfway through, the speed round is offered ({n} quick questions)')
    pg.locator('[data-speed]').tap(); pg.wait_for_timeout(300); pg.locator('#foot .key.wide').last.tap(); pg.wait_for_timeout(300)
    for i in range(6):
        s = ev("(() => { const sp = window.__loop.speed(); const q = sp.q[(sp.i - 1) % sp.q.length]; return { a: q.a, t: q.t }; })()")
        pg.locator(f'#main [data-v="{s["a"]}"]').first.tap(); pg.wait_for_timeout(330)
    got = ev("window.__loop.speed().score"); pg.screenshot(path='o_08_speed.png')
    ok(got == 6, f'six quick questions answered correctly score six (score {got})'); pg.locator('#top .x').tap(); pg.wait_for_timeout(200)
    on = ev("(() => { const b = document.querySelector('.seg2.wrap [aria-pressed=\"true\"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), name: b.textContent }; })()")
    ok(on and on['left'] >= 0 and on['right'] <= 390, f'on Practise the chosen course’s chip is in view: {on}')
    cut = ev("(() => [...document.querySelectorAll('.seg2.wrap .key')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5; }).length)()")
    ok(cut == 0 and pg.locator('.seg2.wrap [data-more]').count() == 1, f'no course chip runs off the side of the screen, and More offers the rest ({cut} cut off)')
    pg.locator('.seg2.wrap [data-more]').tap(); pg.wait_for_timeout(250)
    names = pg.locator('#sheet [data-pick]').count(); pg.locator('#sheet [data-pick="linux"]').tap(); pg.wait_for_timeout(300)
    ok(names == ev("COURSES.length") and ev("window.__loop.state().course") == 'linux' and ev("document.querySelector('#sheet').hidden") and ev("window.__loop.view()") == 'practice', f'More lists all {names} courses, and picking one switches to it without leaving Practise')
    ev("() => { window.__loop.state().course = 'git'; window.__loop.go('practice'); }"); pg.wait_for_timeout(200)
    # ── projects ──
    ev("() => { const S = window.__loop.state(); S.course = 'python'; }")
    build = ev("window.__loop.all().find(l => l.build && l.course.id === 'python').id"); ev("id => window.__loop.start(id)", build); pg.wait_for_timeout(300); view = ev(SOLVE); pg.wait_for_timeout(300)
    ok(view == 'result' and ev("id => (window.__loop.state().proj[id] || '').length > 20", build), 'finishing a Build lesson keeps what was built')
    pg.locator('#foot .key.wide').last.tap(); ev("window.__loop.go('play')"); pg.wait_for_timeout(300)
    ok(pg.locator('[data-projects]').count() == 1, 'the Playground gains a Projects button'); pg.locator('[data-projects]').tap(); pg.wait_for_timeout(300); pg.screenshot(path='o_10_projects.png')
    name = pg.locator('#sheet [data-proj] b').first.inner_text(); pg.locator('#sheet [data-proj]').first.tap(); pg.wait_for_timeout(400)
    ok(pg.locator('.ed-ta').input_value().strip() == ev("id => window.__loop.state().proj[id].trim()", build), f'opening "{name}" loads it into the editor')
    pg.locator('[data-run]').tap(); pg.wait_for_timeout(1500); ok(len(pg.locator('.con').inner_text()) > 20 and 'Error' not in pg.locator('.con').inner_text(), 'and it runs')
    pg.locator('.ed-ta').fill('print("my own scratch")'); pg.wait_for_timeout(700); pg.locator('[data-projects]').tap(); pg.wait_for_timeout(200); pg.locator('#sheet [data-proj]').first.tap(); pg.wait_for_timeout(200)
    ok(pg.locator('#sheet [data-yes]').count() == 1, 'opening a project over your own code asks first')
    pg.locator('#sheet [data-close]').tap(); pg.wait_for_timeout(200); ok('my own scratch' in pg.locator('.ed-ta').input_value(), 'and Cancel leaves your code alone')
    ev("location.reload()"); pg.wait_for_timeout(1200)
    ok(ev("id => (window.__loop.state().proj[id] || '').length > 20", build) and ev("window.__loop.state().exp") == 0, 'projects are still there after closing and reopening the app')
    print('console: ' + (' | '.join(errs(logs))[:400].encode('ascii', 'replace').decode() or 'clean')); b.close()
