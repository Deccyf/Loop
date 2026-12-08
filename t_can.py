# Tests the record of what you can do.   python3 t_can.py [shot.png]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:300] if extra else ''))
with sync_playwright() as p:
    axe = open('node_modules/axe-core/axe.min.js').read()
    for scheme in ('dark', 'light'):
        b, pg, logs = new(p, scheme)
        pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
        pg.evaluate("() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.state().sound = false; }")
        pg.evaluate("window.__loop.go('dash')"); pg.wait_for_timeout(200)
        check(scheme + ': the dashboard says nothing is proved yet', 'Nothing proved yet' in pg.inner_text('[data-can]'), pg.inner_text('[data-can]'))
        pg.click('[data-can]'); pg.wait_for_timeout(200)
        check(scheme + ': an empty record says so', pg.evaluate("window.__loop.view()") == 'can' and 'Nothing here yet' in pg.inner_text('#main'))
        # finish some lessons of several kinds, in two courses
        pg.evaluate("""() => { const S = window.__loop.state();
          ['u1l1', 'u4l1', 'u7l3', 'u8lp', 'u6lh', 'u6lt', 'u4lr', 'pc3l1', 'lx1l1', 'lx2l3'].forEach(id => { S.done[id] = { n: 1, best: 90 }; });
          const real = window.__loop.lessons().filter(id => /^u\\d+lr$/.test(id))[0]; if (real) S.done[real] = { n: 1, best: 100 };
          S.rb = S.rb || {}; S.rb.u7l3 = 1; S.course = 'python'; S.days[Object.keys(S.days)[0] || '2026-12-07'] = 10; window.__loop.go('dash'); }""")
        pg.wait_for_timeout(200)
        t = pg.inner_text('[data-can]')
        check(scheme + ': the dashboard counts the lessons', 'of proof' in t and 'Each skill' in t, t)
        pg.click('[data-can]'); pg.wait_for_timeout(250)
        body = pg.inner_text('#main')
        check(scheme + ': the lead counts skills, things built and harder tasks', 'skills' in body and 'built' in body and 'harder tasks' in body and 'across 3 courses' in body, body[:300])
        check(scheme + ': the current course is open, the others folded', pg.evaluate("[...document.querySelectorAll('.can-c')].map(d => d.open).join()") == 'true,false,false')
        first = pg.inner_text('.can-c[open]')
        check(scheme + ': a skill is listed with its proof', 'For loops' in first and 'Proved by: Print the 3 times table' in first, first[:400])
        check(scheme + ': a build is listed, with its rebuild', 'Rebuilt from a blank page' in first and 'BUILT' in first.upper(), first[:600])
        check(scheme + ': an open project is described', 'A project of your own' in first)
        check(scheme + ': harder tasks are listed', 'Every bug found' in first and 'made shorter' in first)
        check(scheme + ': the real-computer lesson is listed', 'ticked off by you' in first)
        check(scheme + ': a lesson with no written task still counts', pg.evaluate("[...document.querySelectorAll('.can-c')].some(d => /Every question in the lesson answered/.test(d.textContent))"))
        check(scheme + ': nothing spills sideways', pg.evaluate("document.querySelector('#main').scrollWidth <= document.querySelector('#main').clientWidth + 1"))
        if scheme == 'dark' and len(sys.argv) > 1: pg.screenshot(path=sys.argv[1])
        pg.evaluate(axe); v = pg.evaluate("axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(x => x.id + ': ' + x.nodes[0].html.slice(0, 120)))")
        check(scheme + ': accessibility scan', not v, v)
        # copy: allowed, then refused
        pg.evaluate("() => { window.__copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied = t; return Promise.resolve(); } } }); }")
        pg.click('[data-copy]'); pg.wait_for_timeout(200)
        txt = pg.evaluate("window.__copied") or ''
        check(scheme + ': the text is copied', txt.startswith('What I can do, from Loop (') and 'Python: ' in txt and '- For loops. Proved by: Print the 3 times table, from 3 up to 30.' in txt and 'Harder tasks' in txt and 'On a real computer' in txt and '(and rebuilt from a blank page)' in txt, txt[:500])
        check(scheme + ': with no code marks in it', '`' not in txt)
        pg.evaluate("() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } }); }")
        pg.click('[data-copy]'); pg.wait_for_timeout(250)
        check(scheme + ': a refused copy shows the text to select', pg.evaluate("!document.querySelector('#sheet').hidden && document.querySelector('.can-ta').value.startsWith('What I can do')"))
        v = pg.evaluate("axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(x => x.id + ': ' + x.nodes[0].html.slice(0, 120)))")
        check(scheme + ': the sheet passes the scan', not v, v)
        pg.click('#sheet [data-close]'); pg.wait_for_timeout(150)
        check(scheme + ': Home is marked in the bar', pg.evaluate("document.querySelector('#nav [aria-current]').dataset.go") == 'dash')
        pg.click('[data-dash]'); pg.wait_for_timeout(150)
        check(scheme + ': back goes to the dashboard', pg.evaluate("window.__loop.view()") == 'dash')
        # calm mode and a narrow phone
        pg.set_viewport_size({'width': 320, 'height': 640}); pg.evaluate("window.__loop.state().calm = true; window.__loop.go('can')"); pg.wait_for_timeout(200)
        check(scheme + ': fits a 320 px screen, in calm mode', pg.evaluate("document.querySelector('#main').scrollWidth <= document.querySelector('#main').clientWidth + 1 && [...document.querySelectorAll('.can-l li')].every(li => li.scrollWidth <= li.clientWidth + 1)"))
        errs = [l for l in logs if 'error' in l.lower()]
        check(scheme + ': console clean', not errs, errs[:3])
        b.close()
print(('PASS' if not bad else 'FAILED') + ': ' + str(ok) + ' checks' + (', ' + str(bad) + ' failed' if bad else ''))
