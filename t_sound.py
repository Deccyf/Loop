# Tests the sounds: Blink's hop, nod, wave and the rest, when each is heard, and that Sounds in the settings turns them all off.   python3 t_sound.py
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
ok = bad = 0
def check(name, cond, extra=None):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:300] if extra is not None else ''))
# Counts the notes the page plays, and the times it asks the browser for sound at all.
EARS = """(() => { window.__notes = 0; window.__asked = 0; const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__asked++; }
  createOscillator() { const o = super.createOscillator(), s = o.start.bind(o); o.start = t => { window.__notes++; s(t); }; return o; } }; })()"""
SEED = """away => { if (localStorage.getItem('loop.v1')) return; const x = new Date(); x.setDate(x.getDate() - away); const k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const S = { ob: 1, days: {}, done: {}, mem: {}, course: 'python' }; S.days[k] = 30; ['u1l1', 'u1l2', 'u1l3', 'u2l1'].forEach(id => { S.done[id] = { n: 1, best: 100, d: 1 }; }); localStorage.setItem('loop.v1', JSON.stringify(S)); }"""
def opened(p, away=1, hello=False):
    b, pg, logs = new(p, hello=hello)
    pg.add_init_script(EARS); pg.add_init_script('(' + SEED + ')(%d)' % away)
    pg.goto(URL); pg.wait_for_timeout(700); pg.add_style_tag(content=QUIET)
    return b, pg, logs
with sync_playwright() as p:
    b, pg, logs = opened(p); ev = pg.evaluate
    moved = lambda: ev('window.__loop.moved()'); notes = lambda: ev('window.__notes')
    since = lambda n: moved()[n:]

    # ── before the first tap ──
    ev("window.__loop.go('home')"); pg.wait_for_timeout(100)
    check('nothing is asked of the browser before the first tap', ev('window.__asked') == 0 and moved() == [])

    # ── a tap on Blink: each move has a sound of its own ──
    for i in range(4): pg.locator('[data-blink]').tap(); pg.wait_for_timeout(90)
    faces = moved(); check('four taps on Blink: a wave, a nod, a cheer and a hop, each with its sound', faces == ['wave', 'nod', 'cheer', 'hop'], faces)
    check('the sounds are really played, through one connection', notes() == 3 + 2 + 3 + 2 and ev('window.__asked') == 1, (notes(), ev('window.__asked')))
    check('the move seen is the move heard', 'hop' in ev("document.querySelector('.say .blink').className"))

    # ── in a lesson ──
    def answer(right):
        ev("() => { const L = window.__loop.L(); const i = L.steps.findIndex((s, k) => s.t === 'choice' && L.queue.indexOf(k) >= 0); L.queue = [i].concat(L.queue.filter(x => x !== i)); window.__loop.go('lesson'); }"); pg.wait_for_timeout(200)
        idx = ev("() => { const L = window.__loop.L(), s = L.steps[L.queue[0]], want = s.opts[s.a].replace(/`/g, ''); return [...document.querySelectorAll('.opt')].findIndex(o => o.innerText.trim().endsWith(want)); }")
        pg.locator('.opt').nth(idx if right else (1 if idx == 0 else 0)).tap(); pg.wait_for_timeout(80)
        n = len(moved()); m = notes(); pg.locator('#foot .key').first.tap(); pg.wait_for_timeout(150)
        got = (since(n), notes() - m); pg.locator('#foot .fb-acts .key').last.tap(); pg.wait_for_timeout(200)
        return got
    ev("window.__loop.start('u2l2')"); pg.wait_for_timeout(400)
    a = answer(False); check('a wrong answer: the chime, and nothing from Blink', a == ([], 2), a)
    a = answer(True); check('a right answer: the chime, and nothing from Blink', a == ([], 2), a)
    ev("window.__loop.start('u2l3')"); pg.wait_for_timeout(400); ev("window.__loop.L().combo = 4")
    a = answer(True); check('five in a row: a hop after the chime', a == (['hop'], 4), a)
    ev("window.__loop.start('u2l3')"); pg.wait_for_timeout(400); ev("window.__loop.L().combo = 5")
    a = answer(True); check('six in a row: only the chime', a == ([], 2), a)
    ev("window.__loop.start('u2l3')"); pg.wait_for_timeout(400); ev("() => { window.__loop.L().combo = 4; window.__loop.state().calm = true; }")
    a = answer(True); check('in calm mode, five in a row is an ordinary answer', a == ([], 2), a); ev("window.__loop.state().calm = false")

    # ── the end of a lesson ──
    def finish(lid, misses=0):
        n = len(moved()); ev("id => window.__loop.start(id)", lid); pg.wait_for_timeout(250)
        ev("n => { const L = window.__loop.L(); for (let i = 0; i < n; i++) L.miss[i] = 1; window.__loop.finishNow(); }", misses); pg.wait_for_timeout(300)
        return since(n), ev("document.querySelector('.res-top .blink').className")
    a = finish('u2l2'); check('a clean lesson: a cheer, or a spin when something more was won', a[0] and a[0][0] in a[1] and a[0][0] in ('cheer', 'spin'), a)
    a = finish('u3l2', 2); check('a lesson with mistakes in it: a hop', a[0] == ['hop'], a)
    ev("() => { const S = window.__loop.state(); S.done = {}; }")

    # ── the settings ──
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    check('the setting says what it covers', 'when Blink moves' in pg.locator('.rowset', has=pg.locator('#sw-sound')).inner_text())
    pg.locator('[data-sound]').tap(); pg.wait_for_timeout(120); n = len(moved()); m = notes()
    ev("window.__loop.go('home')"); pg.wait_for_timeout(100); pg.locator('[data-blink]').tap(); pg.wait_for_timeout(100)
    ev("window.__loop.start('u2l3')"); pg.wait_for_timeout(400); ev("window.__loop.L().combo = 4"); a = answer(True)
    check('with Sounds off there is no sound at all, from Blink or from a chime', since(n) == [] and notes() == m, (since(n), notes() - m))
    check('and that is remembered', ev("JSON.parse(localStorage.getItem('loop.v1')).sound") is False)
    errs = [l for l in logs if 'Content Security Policy' not in l]; check('nothing in the console', not errs, errs[:2]); b.close()

    # ── the opening screen ──
    b, pg, logs = opened(p, 1, True); ev = pg.evaluate; pg.wait_for_timeout(300)
    check('the opening screen is silent, as no page may make a sound yet', pg.locator('.sheet.hello').count() == 1 and ev('window.__asked') == 0)
    pg.locator('[data-close]').first.tap(); pg.wait_for_timeout(300); n = len(ev('window.__loop.moved()'))
    ev("window.__loop.hello()"); pg.wait_for_timeout(300); a = ev('window.__loop.moved()')[n:]
    check('back after a few hours, with Loop still open: a wave', a == ['wave'], a); b.close()
    b, pg, logs = opened(p, 6, True); ev = pg.evaluate; pg.wait_for_timeout(300)
    pg.locator('[data-close]').first.tap(); pg.wait_for_timeout(1600); n = len(ev('window.__loop.moved()'))
    ev("window.__loop.hello()"); pg.wait_for_timeout(500); a = ev('window.__loop.moved()')[n:]; pg.wait_for_timeout(1300); c = ev('window.__loop.moved()')[n:]
    check('asleep after days away: quiet until Blink wakes', a == [] and c == ['wake'], (a, c))
    errs = [l for l in logs if 'Content Security Policy' not in l]; check('nothing in the console there either', not errs, errs[:2]); b.close()
print('\n%d passed, %d failed' % (ok, bad))
sys.exit(1 if bad else 0)
