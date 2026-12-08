# Try learner code against a Cloudflare task's checker:  python3 tcfc.py file.json   (a list of { name, lesson, step (1-based), code })
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    pg.evaluate("window.__loop.run('cf', 'export default { async fetch() { return new Response(\"\"); } };', { d1: { DB: 'CREATE TABLE t (a);' } })")
    for c in cases:
        r = pg.evaluate("""async (c) => {
            let s = null; COURSE_CF.units.forEach(u => u.lessons.forEach(l => { if (l.id === c.lesson) s = l.steps[c.step - 1]; }));
            if (!s) return 'no such step';
            const r = await CORE.cf.check(s, c.code === 'SOL' ? s.sol : c.code === 'STARTER' ? s.starter : c.code);
            return r.ok ? 'ok' : 'NO: ' + (r.msg || JSON.stringify(r.res));
        }""", c)
        print(c['name'] + ' -> ' + r)
    b.close()
