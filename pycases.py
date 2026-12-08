# Tries changed versions of a model answer against a Python-engine task's own checker, in the browser.
#   python3 pycases.py cases.json
# cases.json is a list of { lesson, step (1-based), name, sub: [[find, replace], …] or code, want: "ok" | "no" }. `sub` is applied to the model answer.
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1])); bad = 0
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for c in cases:
        r = pg.evaluate("""async (c) => {
            let s = null, lang = null; COURSES.forEach(C => C.units.forEach(u => u.lessons.forEach(l => { if (l.id === c.lesson) { s = l.steps[c.step - 1]; lang = C.lang; } })));
            if (!s || !s.sol) return { err: 'no such task' };
            let code = c.code !== undefined ? c.code : s.sol;
            for (const pair of (c.sub || [])) { if (code.indexOf(pair[0]) < 0) return { err: 'nothing to replace: ' + pair[0].slice(0, 60) }; code = code.split(pair[0]).join(pair[1]); }
            const r = await CORE.checkCode(lang, s, code, null, (x, o) => window.__loop.run(lang, x, s.setup ? Object.assign({ setup: s.setup }, o) : o));
            return { ok: !!r.ok, msg: r.ok ? '' : r.kind === 'err' ? 'error ' + String(r.res.err).slice(0, 90) : r.kind === 'out' ? 'printed [' + String(r.got).replace(/\\n/g, ' / ').slice(0, 90) + ']' : r.kind === 'vary' ? 'with ' + r.name + ' changed, printed [' + String(r.got).replace(/\\n/g, ' / ').slice(0, 70) + ']' : r.kind + ' ' + (r.msg || '') };
        }""", c)
        tag = c['lesson'] + '#' + str(c['step']) + ' ' + c['name']
        if r.get('err'): bad += 1; print('BROKEN  ' + tag + ': ' + r['err']); continue
        got = 'ok' if r['ok'] else 'no'; fine = got == c['want']
        if not fine: bad += 1
        print(('as expected  ' if fine else 'SURPRISE     ') + tag + ' -> ' + got + ('' if r['ok'] else ': ' + r['msg'][:140]))
    b.close()
print('\n%d cases, %d not as expected' % (len(cases), bad)); sys.exit(1 if bad else 0)
