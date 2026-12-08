# Try Next.js code against a flow, in the app's own engine:  python3 trx.py file.json   (a list of { name, code, flow, net, stored })
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("""async (c) => {
            const fix = f => (f || []).map(st => { const o = Object.assign({}, st); if (o.dom) o.dom = o.dom.map(d => { const e = Object.assign({}, d); if (typeof e.text === 'string' && e.text.startsWith('re:')) e.text = new RegExp(e.text.slice(3)); return e; }); if (o.saved && typeof o.saved[1] === 'string' && o.saved[1].startsWith('re:')) o.saved = [o.saved[0], new RegExp(o.saved[1].slice(3))]; return o; });
            const r = await window.__loop.checkNext({ flow: fix(c.flow).map(st => { if (st.during) st.during = st.during.map(d => { const e = Object.assign({}, d); if (typeof e.text === "string" && e.text.startsWith("re:")) e.text = new RegExp(e.text.slice(3)); return e; }); return st; }), net: c.net, env: c.env }, c.code);
            return r.ok ? 'ok' : 'FAIL: ' + r.msg;
        }""", c)
        print(c['name'] + ': ' + r)
    b.close()
