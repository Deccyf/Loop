# Try learner code against a React / Next.js / HTML task's checker:  python3 tjx.py file.json   (a list of { name, lesson, step (1-based), code })
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("""async (c) => {
            let s = null, lang = null; COURSES.forEach(C => C.lessons.forEach(l => { if (l.id === c.lesson) { s = l.steps[c.step - 1]; lang = C.lang; } }));
            if (!s) return 'no such step';
            const code = c.code === 'SOL' ? s.sol : c.code === 'STARTER' ? s.starter : c.code, t0 = Date.now();
            let r = lang === 'html' ? window.__loop.checkHtml(s, code) : await (lang === 'next' ? window.__loop.checkNext : window.__loop.checkJsx)(s, code);
            if (r.ok) r = CORE.overLimit(lang, s, code) || r;      // the lesson player applies a tidy-up's line limit after the check, and so does this
            return (r.ok ? 'ok' : 'NO: ' + (r.msg || JSON.stringify(r.res))) + '  [' + (Date.now() - t0) + ' ms]';
        }""", c)
        print(c['name'] + ' -> ' + r)
    print('console:', [l for l in logs if 'error' in l.lower()][:2] or 'clean')
    b.close()
