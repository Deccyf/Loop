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
# In a terminal course a coding task may be a terminal, which takes its answer a command at a time. A test script that answers tasks puts
# __TERM__ in its page script and passes it through term(). That defines answerTerm(sol): if the task on show is a terminal, what is left
# of the model answer is typed in, each line followed by Enter (the task should then complete by itself), and it hands back true. If the
# task is in the editor it hands back false, and the script answers there as it always did.
TERM = r"""
  const answerTerm = async sol => {
    if (!document.querySelector('.term-ta')) return false;
    const nap = ms => new Promise(r => setTimeout(r, ms)), want = String(sol).replace(/\s+$/, '').split('\n'), start = l => { let k = 0; while (k < l.length && l[k] === want[k]) k++; return k; };
    let have = window.__loop.term().lines, k = start(have);
    if (k < have.length) { document.querySelector('.term [data-again]').click(); await nap(30); have = window.__loop.term().lines; k = start(have); }
    for (let j = k; j < want.length && !document.querySelector('#foot.fb.ok'); j++) {
      const ta = document.querySelector('.term-ta'); if (!ta) break;
      ta.focus(); ta.value = want[j]; ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await nap(0); for (let i = 0; i < 400 && document.querySelector('.term.judging'); i++) await nap(5);
    }
    return true;
  };
"""
def term(js): return js.replace('__TERM__', TERM)
def errs(logs): return [l for l in logs if 'Content Security Policy' not in l and "'unsafe-eval'" not in l]
