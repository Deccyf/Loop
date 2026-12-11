# Tries changed versions of a React or Next.js model answer against the task's own checker, in the browser.
#   python3 rxcases.py cases.json [--inject ext-file.js]
# cases.json is a list of { lesson, step (1-based), name, sub: [[find, replace], …] or code: "…", want: "ok" | "no", has: "part of the message" },
# with flow: […] in place of the task's own flow when a case tries the engine rather than the task.
# `sub` is applied to the model answer (or to the starter with "from": "starter"). A `find` that isn't there is reported, not skipped.
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
cases = json.load(open(sys.argv[1]))
inject = sys.argv[sys.argv.index('--inject') + 1] if '--inject' in sys.argv else None
bad = 0
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    if inject: pg.add_script_tag(content=open(inject, encoding='utf-8').read())
    for c in cases:
        r = pg.evaluate("""async (c) => {
            let s = null, lang = null;
            [COURSE_REACT, COURSE_NEXT].forEach(C => C.units.forEach(u => u.lessons.forEach(l => { if (l.id === c.lesson) { s = l.steps[c.step - 1]; lang = C.lang; } })));
            if (!s || !s.sol) return { err: 'no such task' };
            let code = c.code !== undefined ? c.code : (c.from === 'starter' ? s.starter : s.sol);
            for (const pair of (c.sub || [])) { if (code.indexOf(pair[0]) < 0) return { err: 'nothing to replace: ' + pair[0].slice(0, 60) }; code = code.split(pair[0]).join(pair[1]); }
            if (c.flow) s = Object.assign({}, s, { flow: c.flow });          // a case can bring a flow of its own, to try the engine itself
            const r = await (lang === 'next' ? window.__loop.checkNext : window.__loop.checkJsx)(s, code);
            return { ok: !!r.ok, msg: r.msg || (r.res ? JSON.stringify(r.res) : '') };
        }""", c)
        tag = c['lesson'] + '#' + str(c['step']) + ' ' + c['name']
        if r.get('err'):
            bad += 1; print('BROKEN  ' + tag + ': ' + r['err']); continue
        got = 'ok' if r['ok'] else 'no'
        fine = got == c['want'] and (not c.get('has') or c['has'].lower() in r['msg'].lower())
        if not fine: bad += 1
        print(('as expected  ' if fine else 'SURPRISE     ') + tag + ' -> ' + got + ('' if r['ok'] else ': ' + r['msg'][:150]))
    b.close()
print('\n%d cases, %d not as expected' % (len(cases), bad))
sys.exit(1 if bad else 0)
