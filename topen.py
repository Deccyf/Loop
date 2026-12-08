# Try code against an open project's checklist:  python3 topen.py file.json   (a list of { name, lesson, code })   prints Y/n per check
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("async (c) => { try { const r = await window.__loop.openTest(c.lesson, c.code); return r.map(x => x ? 'Y' : 'n').join(''); } catch (e) { return 'ERR ' + e; } }", c)
        print(c['name'] + ' -> ' + r)
    b.close()
