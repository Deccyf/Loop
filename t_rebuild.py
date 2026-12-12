# Rebuild from a blank page:  python3 t_rebuild.py [all]
#   The feature is driven through the interface for one build; with "all", every build that can come back is rebuilt with its model answer,
#   and its first-stage starter is checked not to pass.
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, term
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m, flush=True)
SET = """(v) => { const ta = document.querySelector('.ed-ta'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v); ta.dispatchEvent(new Event('input', { bubbles: true })); }"""
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    pg.evaluate("window.__loop.state().sound = false")
    if pg.query_selector('.ob-skip'): pg.click('.ob-skip'); pg.wait_for_timeout(400)
    day = pg.evaluate("(() => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); })()")
    # nothing finished yet
    pg.evaluate("window.__loop.go('practice')"); pg.wait_for_timeout(300)
    ok('Finish a Build lesson' in pg.evaluate("document.querySelector('#main').textContent"), 'before any build is finished, Practice says what will come')
    # a build finished two days ago waits; one finished eight days ago is ready
    pg.evaluate("(d) => { const S = window.__loop.state(); S.done['u7l3'] = { n: 1, best: 100, d: d - 2 }; }", day)
    pg.evaluate("window.__loop.go('practice')"); pg.wait_for_timeout(300)
    t = pg.evaluate("document.querySelector('[data-rebuild]').closest('.card').textContent")
    ok('ready in 5 days' in t and 'Rebuild it early' in t, 'a build finished two days ago shows as ready in five days, and can be done early')
    pg.evaluate("(d) => { const S = window.__loop.state(); S.done['u7l3'].d = d - 8; }", day)
    pg.evaluate("window.__loop.go('dash')"); pg.wait_for_timeout(300)
    ok('Rebuild ' in pg.evaluate("document.querySelector('.d-acts').textContent"), 'after a week it is on the dashboard under Next up')
    pg.evaluate("window.__loop.go('practice')"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelector('[data-rebuild]').textContent") == 'Rebuild it', 'and Practice offers it')
    pg.evaluate("document.querySelector('[data-rebuild]').click()"); pg.wait_for_timeout(600)
    info = pg.evaluate("({ q: document.querySelector('.q').textContent, tag: (document.querySelector('.tag') || {}).textContent, brief: document.querySelector('.op-fold .prose').textContent, start: document.querySelector('.ed-ta').value, sol: window.__loop.L().steps[0].sol, first: window.__loop.L().lesson.src.steps.filter(s => s.t === 'code')[0].starter || '' })")
    ok(info['q'].startswith('Rebuild ') and info['tag'] == 'From a blank page' and '1. ' in info['brief'] and '3. ' in info['brief'], 'the task is one brief listing every stage: ' + info['q'])
    ok(info['start'] == info['first'], 'the editor starts as the build first did, not with the finished code')
    pg.evaluate("document.querySelector('#foot .key').click()") if info['start'].strip() else None
    pg.wait_for_timeout(2500)
    ok(pg.evaluate("!document.querySelector('#foot.fb.ok')"), 'the starting code alone is not accepted')
    ok(pg.evaluate("document.querySelector('.op-fold').open") is False or not info['start'].strip(), 'the brief folds away after the first miss')
    pg.evaluate("(document.querySelector('#foot .key.bad') || document.querySelector('#foot .key')).click()"); pg.wait_for_timeout(200)
    pg.evaluate(SET, info['sol']); pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(3000)
    ok(pg.evaluate("!!document.querySelector('#foot.fb.ok')"), 'the finished program is accepted')
    pg.evaluate("document.querySelector('#foot .key.wide, #foot .key').click()"); pg.wait_for_timeout(800)
    r = pg.evaluate("({ head: (document.querySelector('.res-h') || {}).textContent, rb: window.__loop.state().rb['u7l3'], proj: typeof window.__loop.state().proj['u7l3'] })")
    ok(r['head'] == 'Rebuilt from a blank page' and r['rb'] == day and r['proj'] == 'string', 'the result screen says so, and the rebuild is recorded: ' + str(r))
    pg.evaluate("document.querySelector('#foot .key').click()"); pg.wait_for_timeout(500)
    ok('Every build you’ve finished has been rebuilt' in pg.evaluate("document.querySelector('#main').textContent"), 'Practice no longer offers it')
    pg.reload(); pg.wait_for_timeout(900)
    ok(pg.evaluate("window.__loop.state().rb['u7l3']") == day, 'and that survives a reload')
    if len(sys.argv) > 1 and sys.argv[1] == 'all':
        pg.add_style_tag(content=QUIET)
        ids = pg.evaluate("window.__loop.lessons().filter(id => { const l = window.__loop.all ? null : null; return true; })")
        res = pg.evaluate(term("""async () => {
          __TERM__
          const out = { n: 0, bad: [], skipped: 0, term: 0 };
          const wait = ms => new Promise(r => setTimeout(r, ms));
          const set = v => { const ta = document.querySelector('.ed-ta'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, v); ta.dispatchEvent(new Event('input', { bubbles: true })); };
          const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await wait(40); } return false; };
          for (const C of COURSES) for (const l of C.lessons) {
            if (!window.__loop.rebuild.can(l)) { if (l.build && !l.open) out.skipped++; continue; }
            window.__loop.state().course = C.id; window.__loop.rebuild.start(l); await wait(250);
            const s = window.__loop.L().steps[0], foot = () => document.querySelector('#foot .key');
            if ((s.starter || '').trim() && (s.starter || '').trim() !== s.sol.trim()) {
              foot().click();
              await until(() => document.querySelector('#foot.fb'), 9000);
              if (document.querySelector('#foot.fb.ok')) { out.bad.push(l.id + ': the starter alone passes'); continue; }
              const again = [...document.querySelectorAll('#foot .key')].find(b => /Try again/.test(b.textContent)); if (again) again.click(); await wait(120);
            }
            if (!document.querySelector('.ed-ta, .term-ta')) { out.bad.push(l.id + ': no editor or terminal after a miss'); continue; }
            if (await answerTerm(s.sol)) out.term++; else { set(s.sol); foot().click(); }       // in a terminal, the commands a line at a time: it completes by itself
            const okk = await until(() => document.querySelector('#foot.fb'), 12000);
            if (!okk || !document.querySelector('#foot.fb.ok')) out.bad.push(l.id + ': model answer not accepted: ' + (document.querySelector('#foot') || {}).textContent.slice(0, 140));
            out.n++;
          }
          return out; }"""))
        ok(not res['bad'], 'every build that can come back: %d rebuilt with the model answer (%d of them in the terminal, a command at a time), %d left out (Excel, or stages that do not carry over)' % (res['n'], res['term'], res['skipped']))
        for x in res['bad'][:12]: print('   ', x)
    bad = [l for l in logs if 'error' in l.lower()]
    print('console:', 'clean' if not bad else bad[:3])
    b.close()
