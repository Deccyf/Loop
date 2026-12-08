# Opens the app in a phone-sized browser for the test scripts.
import os
# LOOP_URL points the test scripts at another copy of the app, such as a snapshot taken so that building can go on during a long run
URL = os.environ.get('LOOP_URL') or 'file:///home/claude/app/test.html'
QUIET = '*,*::before,*::after{animation-duration:.001s!important;animation-delay:0s!important;transition-duration:.001s!important}'
# hello=True lets the opening screen appear. The other test scripts were written before it existed, and it would sit on top of what they tap.
def new(p, scheme='dark', w=390, h=760, hello=False, **kw):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, color_scheme=scheme, **kw)
    if not hello: ctx.add_init_script("try { sessionStorage.setItem('loop.hi', 'never'); } catch (e) {}")
    pg = ctx.new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:300]))
    return b, pg, logs
def errs(logs): return [l for l in logs if 'Content Security Policy' not in l and "'unsafe-eval'" not in l]
