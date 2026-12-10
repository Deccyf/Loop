# Bug sweep.  python3 sweep.py store|monkey|axe
#   store:  starts the app on damaged saved data.   monkey: thousands of random taps.   axe: accessibility scan of every kind of screen.
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m.encode('ascii', 'replace').decode(), flush=True)
mode = sys.argv[1] if len(sys.argv) > 1 else 'store'
with sync_playwright() as p:
    if mode == 'store':
        good = {'v': 4, 'days': {'2026-11-16': 30}, 'done': {'u1l1': {'n': 1, 'best': 100}}, 'mem': {}, 'cp': {}, 'sr': {}, 'ob': 1, 'goal': 20}
        V = [('not JSON at all', '{{{'), ('a list', '[1,2,3]'), ('a number', '7'), ('null', 'null'), ('an empty object', '{}'),
             ('every field the wrong type', json.dumps({'v': 'x', 'days': 5, 'done': 'yes', 'mem': [1], 'cp': 'a', 'sr': 3, 'q': 9, 'pg': 4, 'goal': 'lots', 'sg': 'x', 'frz': 99, 'fz': 1, 'theme': 5, 'course': 'nope', 'pgLang': 'zz', 'calm': 'yes', 'exp': 9, 'proj': [1, 2], 'ob': 1})),
             ('junk inside each field', json.dumps(dict(good, days={'banana': 5, '2026-11-16': -3, '2026-11-15': 'x'}, done={'u1l1': 7, 'nope': {'n': 'x', 'best': 900}}, mem={'a': 'x', 'b': [9, 'q'], 'c': [99, 1]}, cp={'u1': 'x', 'u2': 900}, sr={'py': 'fast'}, q={'ids': 'x', 'd': 5}, proj={'u1l3': 5, 'zz': {'a': 1}, 'u2l3': '   ', 'u3l3': 'x' * 50000}, notes=7, lost=4, frzAt='x'))),
             ('a future version with unknown fields', json.dumps(dict(good, v=99, extra={'a': [1, 2]}, calm=True, exp=2, course='tsql'))),
             ('huge numbers', json.dumps(dict(good, days={'2026-11-16': 1e12, '2026-11-15': 1e308}, goal=1e9, frz=1e9, sg=1e9))),
             ('calm mode on, a little progress', json.dumps(dict(good, calm=True))),
             ('old save from before the newer courses', json.dumps({'v': 2, 'days': {'2026-10-01': 20}, 'done': {'u1l1': {'n': 1, 'best': 80}}, 'mem': {}, 'pg': 'print(1)', 'ob': 1}))]
        for name, raw in V:
            b, pg, logs = new(p, 'dark')
            pg.add_init_script("try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('loop.v1', %s); sessionStorage.setItem('seeded', '1'); } } catch (e) {}" % json.dumps(raw))
            pg.goto(URL); pg.wait_for_timeout(900)
            if pg.locator('#sheet [data-begin]').count(): pg.locator('#sheet [data-begin]').first.tap(); pg.wait_for_timeout(200)
            seen = []
            for v in ('dash', 'home', 'practice', 'play', 'stats', 'can'):
                pg.evaluate("v => window.__loop.go(v)", v); pg.wait_for_timeout(150); seen.append(len(pg.locator('#main').inner_text()) > 40)
            pg.evaluate("window.__loop.state().sound = false; window.__loop.start('u1l1')"); pg.wait_for_timeout(250); lesson = pg.evaluate("window.__loop.view()") == 'lesson'
            pg.reload(); pg.wait_for_timeout(700); again = pg.locator('#nav [data-go]').count() == 4 or pg.locator('#sheet [data-begin]').count() > 0
            e = errs(logs); ok(all(seen) and lesson and again and not e, 'starts on saved data that is ' + name + (': ' + ' | '.join(e)[:200] if e else '')); b.close()
    elif mode == 'monkey':
        for seed, prep in ((7, 'fresh'), (21, 'midway'), (33, 'calm')):
            b, pg, logs = new(p, 'dark'); pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
            if prep != 'fresh':
                pg.locator('#sheet [data-begin]').first.tap()
                pg.evaluate("calm => { const S = window.__loop.state(), t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); S.calm = calm; window.__loop.all().forEach((l, i) => { if (i % 3 === 0) { S.done[l.id] = { n: 1, best: 90 }; l.steps.forEach(s => { if (s.t !== 'learn' && !s.carry) S.mem[s.sid] = [i % 4, t - 2]; }); if (l.build) S.proj[l.id] = l.steps[l.steps.length - 1].sol || 'x'; } }); S.days[new Date().toISOString().slice(0, 10)] = 30; window.__loop.go('dash'); }", prep == 'calm')
            r = pg.evaluate("""async seed => {
              let x = seed; const rnd = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
              const sleep = ms => new Promise(r => setTimeout(r, ms)), views = {}; let n = 0; window.__loop.state().sound = false;
              const WORDS = ['print(1)', 'SELECT 1;', '<p>x</p>', 'git status', '=1+1', 'zzz', '', 'x = [', 'while True: pass', "print('", '{{{', 'console.log(1)', 'ls -l', 'cat > a << EOF', 'for f in *; do', 'enable', 'exit', 'cd ..', 'clear'];
              for (let i = 0; i < 1500; i++) {
                const v = window.__loop.view(); views[v] = (views[v] || 0) + 1;
                const els = [...document.querySelectorAll('button:not([disabled]), [data-go], .cap:not([disabled]), .opt, .cl')].filter(e => e.offsetParent !== null && !e.closest('[data-reset]') && !e.matches('[data-reset], [data-backup], [data-restore], [data-install]'));
                const roll = rnd();
                if (roll < 0.06) window.__loop.go(['dash', 'home', 'practice', 'play', 'stats', 'can'][Math.floor(rnd() * 6)]);
                else if (roll < 0.16 && document.querySelector('.ed-ta, .tin, .term-ta')) { const t = document.querySelector('.ed-ta, .tin, .term-ta'); t.value = WORDS[Math.floor(rnd() * WORDS.length)]; t.dispatchEvent(new Event('input', { bubbles: true }));
                  if (t.matches('.term-ta') && rnd() < 0.8) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); }
                else if (roll < 0.19) { const all = window.__loop.lessons(); window.__loop.start(all[Math.floor(rnd() * all.length)]); }
                else if (els.length) { els[Math.floor(rnd() * els.length)].click(); n++; }
                await sleep(rnd() < 0.1 ? 60 : 8);
              }
              return { taps: n, views: views };
            }""", seed)
            pg.wait_for_timeout(2500); e = errs(logs)
            ok(not e, f'random tapping ({prep}): {r["taps"]} taps across {r["views"]}' + (' | ' + ' | '.join(e[:4])[:500] if e else '')); b.close()
    else:
        axe = open('node_modules/axe-core/axe.min.js').read(); total = 0
        for scheme in ('dark', 'light'):
            b, pg, logs = new(p, scheme); pg.goto(URL); pg.wait_for_timeout(800); pg.add_style_tag(content=QUIET); pg.evaluate(axe)
            ev = lambda js, a=None: pg.evaluate(js, a)
            def run(name):
                global total
                pg.wait_for_timeout(350)
                inner = pg.evaluate("[...document.querySelectorAll('.pv-frame')].some(f => f.shadowRoot && f.shadowRoot.querySelector('main, aside'))")
                for v in pg.evaluate("axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations)"):
                    # a preview of a learner's page is a page inside the page: its own main region is expected, as it would be in a frame
                    if inner and v['id'].startswith('landmark-'): continue
                    total += 1; print(f'  [{scheme}] {name}: {v["id"]} ({v["impact"]}) x{len(v["nodes"])} e.g. {v["nodes"][0]["html"][:150]}'.encode('ascii', 'replace').decode(), flush=True)
            step = lambda lid, kind: (ev("id => window.__loop.start(id)", lid), pg.wait_for_timeout(250), ev("k => { const L = window.__loop.L(); const i = L.queue.findIndex(q => L.steps[q].t === k); if (i < 0) return false; L.queue = L.queue.slice(i); window.__loop.go('lesson'); return true; }", kind))[2]
            run('first run: courses'); pg.locator('[data-next]').tap(); run('first run: daily amount'); pg.locator('[data-next]').tap(); run('first run: experience')
            pg.locator('#sheet [data-pick="exp"] [data-v="2"]').tap(); pg.locator('[data-begin]').tap(); pg.wait_for_timeout(400); run('level test offer'); pg.locator('#sheet [data-close]').first.tap()
            ev("() => { const S = window.__loop.state(), t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); S.sound = false; window.__loop.all().forEach((l, i) => { if (i < 14 || (i % 12) < 4) { S.done[l.id] = { n: 1, best: 90 }; l.steps.forEach(s => { if (s.t !== 'learn' && !s.carry) S.mem[s.sid] = [i % 4, t - 2]; }); if (l.build) S.proj[l.id] = 'print(1)'; } }); const d = new Date(); for (let i = 0; i < 9; i++) { const x = new Date(d); x.setDate(d.getDate() - i); S.days[x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')] = 10 + i * 5; } }")
            for calm in (False, True):
                tag = ' (calm)' if calm else ''; ev("c => { window.__loop.state().calm = c; }", calm)
                for v in ('dash', 'home', 'practice', 'play', 'stats', 'can'):
                    ev("v => window.__loop.go(v)", v); run(v + tag)
                    if v in ('dash', 'stats'): ev("document.querySelector('#main').scrollTop = 99999"); run(v + ' end' + tag)
                ev("window.__loop.go('play')"); pg.wait_for_timeout(200); pg.locator('[data-projects]').tap(); run('projects sheet' + tag); pg.locator('#sheet [data-close]').first.tap()
                ev("window.__loop.go('home')"); pg.wait_for_timeout(150); pg.locator('[data-more]').tap(); run('course list' + tag); pg.locator('#sheet [data-close]').first.tap()
            ev("window.__loop.state().calm = false")
            # Version 40: the sheets for a project stage, a real-tool card, search, a certificate and the week's card; a photograph; and high contrast
            ev("() => { const S = window.__loop.state(); S.course = 'python'; COURSES[0].units.slice(0, 6).forEach(u => u.lessons.forEach(l => { S.done[l.id] = { n: 1, best: 90, d: 5 }; })); window.__loop.go('home'); for (let k = 0; k < 40; k++) { const b = [...document.querySelectorAll('#main [data-fold]')].find(x => x.getAttribute('aria-expanded') === 'false'); if (!b) break; b.click(); } }")
            run('learn list, unfolded')
            for sel, name in (('#main [data-pj="u1"]', 'project stage'), ('#main [data-real="u5"]', 'real-tool card'), ('#main [data-cert]', 'certificate')):
                pg.locator(sel).first.tap(); run(name); pg.locator('#sheet [data-close]').first.tap()
            pg.locator('[data-chip="find"]').tap(); pg.locator('.find-in').fill('loop'); pg.wait_for_timeout(300); run('search results')
            pg.locator('.find-out .nrow').last.tap(); run('card from search'); pg.locator('#sheet [data-close]').first.tap()
            ev("() => { const S = window.__loop.state(), dow = (new Date().getDay() + 6) % 7; for (let i = 0; i <= dow; i++) { const x = new Date(); x.setDate(x.getDate() - i); S.days[x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')] = 900; } S.wk = null; window.__loop.weekly(); S.wk.n = 30; window.__loop.go('dash'); }")
            if pg.locator('[data-wcard]').count(): pg.locator('[data-wcard]').tap(); run('week card'); pg.locator('#sheet [data-close]').first.tap()
            ev("() => window.__loop.start('nw3l1')"); run('photograph on a card')
            ev("() => { window.__loop.start('nw3l4'); const L = window.__loop.L(); L.queue = [2].concat(L.queue.filter(x => x !== 2)); window.__loop.go('lesson'); }"); run('photograph with a credit')
            ev("() => { window.__loop.go('home'); window.__loop.hello(); }"); run('opening screen'); pg.keyboard.press('Escape')
            ev("() => window.__loop.go('stats')"); pg.locator('[data-credits]').tap(); run('picture credits'); pg.locator('#sheet [data-close]').first.tap()
            ev("() => { const S = window.__loop.state(); S.hc = true; S.fit = 'specs'; window.__loop.look(); }")
            for v in ('dash', 'home', 'stats', 'play'):
                ev("v => window.__loop.go(v)", v); run(v + ' (high contrast)')
            ev("() => { window.__loop.go('home'); window.__loop.hello(); }"); run('opening screen (high contrast)'); pg.keyboard.press('Escape')
            if step('u1l2', 'code'): run('code step (high contrast)')
            if step('u1l2', 'choice'): pg.locator('.opt').last.tap(); pg.locator('#foot .key.wide').last.tap(); run('feedback (high contrast)')
            ev("() => { const S = window.__loop.state(); S.hc = false; S.fit = 'none'; window.__loop.look(); }")
            for lid, kinds in (('u1l2', ('learn', 'choice', 'code')), ('u2l1', ('blank', 'type')), ('t2l2', ('spot', 'code')), ('g1l2', ('order',)), ('x1l1', ('code',)), ('r1l1', ('code',)), ('c1l1', ('code',)), ('n1l1', ('code',)), ('w1l1', ('code',))):
                for k in kinds:
                    if not step(lid, k): continue
                    run(f'{lid} {k}')
                    if k == 'choice': pg.locator('.opt').first.tap(); pg.locator('#foot .key.wide').last.tap(); run(f'{lid} {k} feedback')
            # the terminal: waiting, after commands (one of them a slip, with its tip), after a failed Check, a carried stage folded away, a here-document,
            # a password question, the Playground, and the script view with its switch
            def cmd(c): pg.locator('.term-ta').fill(c); pg.locator('.term-ta').press('Enter'); pg.wait_for_timeout(120)
            if step('lx1l2', 'code'):
                run('terminal task'); cmd('pwd'); cmd('lss'); run('terminal after commands'); pg.locator('#foot .key.wide').last.tap(); run('terminal after a failed Check')
            ev("() => { window.__loop.start('lx2l3'); const L = window.__loop.L(); L.carry = 'mkdir invoices photos\\nls -l\\nls -l\\n'; const i = L.steps.findIndex(s => s.carry); L.queue = L.queue.slice(L.queue.indexOf(i)); window.__loop.go('lesson'); }"); run('terminal with a carried stage folded away')
            ev("() => { window.__loop.state().pgLang = 'sh'; window.__loop.go('play'); }"); cmd('cat > a.txt << EOF'); cmd('tea'); run('terminal in a here-document (Playground)')
            ev("() => { window.__loop.state().pgLang = 'rs'; window.__loop.go('play'); }")
            for c in ('enable', 'configure terminal', 'enable secret Teal4Door', 'end', 'disable', 'enable'): cmd(c)
            run('terminal at a password question')
            pg.locator('.term .tsw [data-view="script"]').tap(); run('script view, with its switch'); pg.locator('.ed .tsw [data-view="term"]').tap(); pg.wait_for_timeout(200)
            ev("() => { const S = window.__loop.state(); S.hc = true; window.__loop.look(); }")
            if step('it1l2', 'code'): cmd('dir'); run('terminal (high contrast)')
            ev("() => { const S = window.__loop.state(); S.hc = false; window.__loop.look(); }")
            # the practice Pico (Electronics): a board played back under an example, and a task's goal as a timeline
            if step('el2l2', 'learn'): pg.locator('#foot .key.wide').last.tap(); pg.wait_for_timeout(700); run('el2l2 board')
            if step('el2l2', 'code'): pg.wait_for_timeout(700); run('el2l2 goal timeline')
            ev("window.__loop.state().calm = true"); step('u1l2', 'choice'); run('lesson step (calm)'); ev("window.__loop.state().calm = false")
            e = errs(logs)
            if e: print('  console: ' + ' | '.join(e[:4])[:400])
            # a first miss on a task, with its nudge or its card to read again, and the card's sheet
            for lid, k, code in (('u4l1', 6, 'print(1)'), ('x3l3', 5, '=1'), ('lx6l2', 7, 'ls'), ('u7l3', 1, 'print(1)'), ('lx6lh', 3, 'ls'), ('s3l2', 6, 'SELECT 1;'), ('pc2l2', 7, 'cpu: am5-6')):
                ev("([id, i]) => { window.__loop.start(id); const L = window.__loop.L(), at = L.steps.findIndex(s => s.sid === id + '.' + i); L.queue = L.queue.slice(L.queue.indexOf(at)); window.__loop.go('lesson'); }", [lid, k]); pg.wait_for_timeout(250)
                ev("code => { const ta = document.querySelector('.ed-ta, .term-ta'); ta.value = code; ta.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('#foot .key.wide')].pop().click(); }", code); pg.wait_for_timeout(900)
                run('first miss on ' + lid)
                if pg.query_selector('#foot [data-back]'): pg.click('#foot [data-back]'); run('card read again from ' + lid); pg.click('#sheet [data-close]')
            b.close()
        ok(total == 0, f'accessibility scan of every kind of screen, both themes: {total} problems')
