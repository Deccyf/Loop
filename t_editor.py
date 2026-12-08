# The folding editor, driven as a learner would drive it:  python3 t_editor.py
# (t_wrap.py is the wider check that the typing layer and the coloured layer fold every model answer at the same places.)
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m, flush=True)
SET = """(v) => { const ta = document.querySelector('.ed-ta'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v); ta.dispatchEvent(new Event('input', { bubbles: true })); }"""
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    pg.evaluate("window.__loop.state().sound = false")
    if pg.query_selector('.ob-skip'): pg.click('.ob-skip'); pg.wait_for_timeout(400)
    pg.evaluate("window.__loop.go('play')"); pg.wait_for_timeout(500)
    pg.locator('.ed-ta').first.click(); pg.keyboard.press('Control+A'); pg.keyboard.press('Delete')
    pg.keyboard.type('def greet(name):'); pg.keyboard.press('Enter')
    pg.keyboard.type('print("Hello there, " + name + ", and welcome to a line that is far too long for a phone")')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    v = pg.evaluate("document.querySelector('.ed-ta').value")
    ok(v.split('\n')[1].startswith('    print('), 'typing after a colon still indents the next line')
    g = pg.evaluate("[...document.querySelectorAll('.ed-gut i')].map(i => i.offsetHeight)")
    ok(len(g) == 3 and g[1] > 24 and g[0] == 24, 'a long line folds, and its number is as tall as its rows: ' + str(g))
    h = pg.evaluate("(() => { const p = document.querySelector('.ed-hl'), q = document.querySelector('.ed-probe'); return [p.offsetHeight, q.scrollHeight]; })()")
    ok(abs(h[0] - h[1]) <= 1 and abs(h[0] - 20 - sum(g)) <= 1, 'the typing layer and the coloured layer are the same height: ' + str(h))
    ok(pg.evaluate("document.querySelector('.ed-ta').scrollWidth <= document.querySelector('.ed-ta').clientWidth + 1"), 'nothing scrolls sideways')
    pg.keyboard.press('Backspace'); pg.keyboard.type('greet("Ann")'); pg.wait_for_timeout(100)
    pg.evaluate("document.querySelector('[data-run]').click()"); pg.wait_for_timeout(2500)
    out = pg.evaluate("document.querySelector('.con-body').textContent")
    ok('Hello there, Ann' in out, 'folded code runs as written')
    m = pg.evaluate("""async () => {
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:340px;z-index:99'; document.body.appendChild(host);
      const code = 'x = 1\\nprint("a very long line, long enough to fold on to a second row of the editor, and then " + y)\\nprint(x)\\n' + 'print(x)\\n'.repeat(30);
      const ed = window.__loop.Editor(host, { value: code, lang: 'py', min: 4, max: 8, file: 'x.py' });
      await new Promise(r => setTimeout(r, 150));
      const out = [];
      for (const n of [2, 3, 30, 1]) { ed.mark(n); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))); const k = host.querySelector('.ed-mark'), g = host.querySelectorAll('.ed-gut i')[n - 1], body = host.querySelector('.ed-body').getBoundingClientRect(); const kr = k.getBoundingClientRect(), gr = g.getBoundingClientRect(); out.push([Math.abs(kr.top - gr.top) <= 1 && Math.abs(kr.height - gr.height) <= 1 && kr.top >= body.top - 1 && kr.bottom <= body.bottom + 1, n, Math.round(kr.top), Math.round(gr.top), Math.round(kr.height), Math.round(gr.height), Math.round(body.top), Math.round(body.bottom)]); }
      host.remove(); return out; }""")
    ok(all(x[0] for x in m), 'stepping: the band sits on the right line, covers all of its rows, and is scrolled into view' + ('' if all(x[0] for x in m) else ' ' + str(m)))
    r = pg.evaluate("""async () => {
      const st = document.createElement('style'); st.textContent = '.ed-ta,.ed-probe{padding-right:60px !important}'; document.head.appendChild(st);
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:330px'; document.body.appendChild(host);
      const code = 'const a = "a fairly long line of text that will need to fold somewhere along the way, twice over";\\n'.repeat(6);
      const ed = window.__loop.Editor(host, { value: code, lang: 'js', min: 1, max: 999, file: 'x' });
      await new Promise(r => setTimeout(r, 200));
      const out = !host.querySelector('.ed').classList.contains('wrap') && host.querySelector('.ed-ta').getAttribute('wrap') === 'off' && ed.value === code;
      st.remove(); host.remove(); return out; }""")
    ok(r, 'if a browser folded the two layers differently, the editor would go back to scrolling sideways')
    pg.evaluate("window.__loop.go('stats')"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelector('[data-wrapset]').textContent") == 'On', 'the settings show Wrap long lines as On')
    pg.evaluate("document.querySelector('[data-wrapset]').click()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelector('[data-wrapset]').textContent") == 'Off' and pg.evaluate("window.__loop.state().wrap") is False, 'and it can be switched off')
    pg.evaluate("window.__loop.go('play')"); pg.wait_for_timeout(500); pg.evaluate(SET, 'x = "' + 'long ' * 30 + '"')
    r = pg.evaluate("(() => { const e = document.querySelector('.ed'), t = document.querySelector('.ed-ta'); return !e.classList.contains('wrap') && t.getAttribute('wrap') === 'off' && t.scrollWidth > t.clientWidth && !document.querySelector('.ed-probe'); })()")
    ok(r, 'switched off, the editor scrolls sideways as it used to')
    pg.reload(); pg.wait_for_timeout(900)
    ok(pg.evaluate("window.__loop.state().wrap") is False, 'the choice is remembered after a reload')
    # open projects: the brief folds after the first check
    pg.evaluate("window.__loop.state().wrap = true"); pg.evaluate("window.__loop.start('r8lp')"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(600)
    ok(pg.evaluate("document.querySelector('.op-fold').open") is True, 'an open project starts with its brief and checklist showing')
    sol = pg.evaluate("window.__loop.L().lesson.steps[1].sol")
    pg.evaluate(SET, sol.replace('className="clear"', 'className="wipe"'))
    pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(3000)
    f = pg.evaluate("({ open: document.querySelector('.op-fold').open, count: document.querySelector('.op-count').textContent, edTop: Math.round(document.querySelector('.ed').getBoundingClientRect().top - document.querySelector('.op-fold').getBoundingClientRect().top) })")
    ok(f['open'] is False and f['count'] == '7 of 8 done' and f['edTop'] < 260, 'after the first check they fold away, and the editor is just below: ' + str(f))
    pg.evaluate("document.querySelector('.op-fold summary').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(3000)
    ok(pg.evaluate("document.querySelector('.op-fold').open") is True, 'opened again by hand, they stay open on the next check')
    pg.evaluate(SET, sol); pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(3000)
    ok(pg.evaluate("!!document.querySelector('#foot.fb.ok')") and pg.evaluate("document.querySelector('.op-count').textContent") == '8 of 8 done', 'and the finished project is accepted')
    bad = [l for l in logs if 'error' in l.lower()]
    print('console:', 'clean' if not bad else bad[:3])
    b.close()
