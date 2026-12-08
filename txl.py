# Try a formula against an Excel task's checker:  python3 txl.py file.json   (a list of { name, lesson, step (1-based), code }; code may be 'SOL' or 'STARTER')
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("""(c) => {
            let s = null; COURSE_XL.units.forEach(u => u.lessons.forEach(l => { if (l.id === c.lesson) s = l.steps[c.step - 1]; }));
            if (!s) return 'no such step';
            const code = c.code === 'SOL' ? s.sol : c.code === 'STARTER' ? s.starter : c.code, r = CORE.xl.check(s, code);
            return r.ok ? 'ok' : r.kind.toUpperCase() + ': ' + (r.msg || '');
        }""", c)
        print(c['name'] + ' -> ' + r)
    b.close()
