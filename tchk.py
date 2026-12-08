# Try learner code against a Python / JavaScript / SQL task's checker:  python3 tchk.py file.json   (a list of { name, lesson, step (1-based), code })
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
            const code = c.code === 'SOL' ? s.sol : c.code === 'STARTER' ? s.starter : c.code;
            const r = await CORE.checkCode(lang, s, code, null, (x, o) => window.__loop.run(lang, x, s.setup ? Object.assign({ setup: s.setup }, o) : o));
            if (r.ok) return 'ok';
            if (r.kind === 'err') { const f = CORE.friendly(lang, r.res.err, code); return 'ERROR: ' + f.name + (f.line ? ' on line ' + f.line : '') + ' | ' + f.tip; }
            if (r.kind === 'out') return 'OUTPUT: got [' + String(r.got).replace(/\\n/g, ' / ') + ']';
            if (r.kind === 'vary') return 'VARY: with ' + r.name + ' = ' + r.val + ' got [' + String(r.got).replace(/\\n/g, ' / ') + '] want [' + String(r.want).replace(/\\n/g, ' / ') + ']';
            return r.kind.toUpperCase() + ': ' + (r.msg || '');
        }""", c)
        print(c['name'] + ' -> ' + r)
    b.close()
