# Run code in the app's own engines from the command line:
#   python3 trun.py LANG 'code' ['code2' ...]      (LANG = tsql, sql, py, js; each code is run in a fresh world; \n in the text becomes a new line)
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
lang = sys.argv[1]
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    for code in sys.argv[2:]:
        code = code.replace('\\n', '\n')
        r = pg.evaluate("""async ([lang, code]) => {
            const r = await window.__loop.run(lang, code, {});
            return { screen: r.screen, err: r.err ? (CORE.friendly(lang, r.err, code).detail || String(r.err)) + ' | ' + String(r.err) : null };
        }""", [lang, code])
        print('--- ' + code.replace('\n', ' ⏎ ')[:150]); print(r['screen'] if r['screen'] else '(nothing)');
        if r['err']: print('[err] ' + r['err'])
    b.close()
