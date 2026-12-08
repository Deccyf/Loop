# Run Workers in the app's own Cloudflare engine:  python3 tcf.py file.json   (a list of { name, code, reqs, vars, kv, d1, net, r2 })
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("""async (c) => {
            const r = await window.__loop.run('cf', c.code, { reqs: c.reqs, vars: c.vars, kv: c.kv, d1: c.d1, net: c.net, r2: c.r2 });
            return { screen: r.screen, err: r.err ? String(r.err) + ' || ' + (CORE.friendly('cf', r.err, c.code).tip || '') : null };
        }""", c)
        print('=== ' + c['name']); print(r['screen'] if r['screen'] else '(nothing)')
        if r['err']: print('[err] ' + r['err'])
    b.close()
