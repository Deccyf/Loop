# Looks for text that is cut short and for anything that spills off the side of the screen, at several phone widths.
#   python3 layout.py [widths,comma,separated]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
FIND = r"""
() => {
  const out = [], W = window.innerWidth, seen = new Set();
  // rows that are meant to scroll: the symbol keys on a touch screen (a fade at the edge says there are more), and a table or code block wider than the screen
  const ROWS_OK = '.keys.more, .keys.end, pre, .tbl, .grid-wrap, .xl-wrap, table';
  const ROWS = __ROWS__;
  const scroller = el => { for (let p = el.parentElement; p; p = p.parentElement) { if (p.id === 'main' || p.classList.contains('sheet')) continue; const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return true; } return false; };
  const name = el => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' "' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"');
  const walk = root => { root.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || !el.getClientRects().length) return;
    if (el.closest('#sheet[hidden], .sr, .vh-file, .confetti, [aria-hidden="true"]')) return;
    let over = 0;
    if (cs.textOverflow === 'ellipsis' && el.firstChild) { const rg = document.createRange(); rg.selectNodeContents(el); over = rg.getBoundingClientRect().width - el.getBoundingClientRect().width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight); }
    if (cs.textOverflow === 'ellipsis' && (el.scrollWidth > el.clientWidth + 1 || over > 0.05)) { const k = 'cut: ' + name(el); if (!seen.has(k)) { seen.add(k); out.push(k); } }
    const r = el.getBoundingClientRect();
    if (/^(BUTTON|INPUT|TEXTAREA|A)$/.test(el.tagName) && r.width > 0) {   // a control partly hidden by the edge of its own box
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') break;
        if (o === 'hidden' || o === 'clip') { const pr = p.getBoundingClientRect(); if (r.right > pr.right + 1.5 || r.left < pr.left - 1.5) { const k = 'clipped by ' + Math.round(Math.max(r.right - pr.right, pr.left - r.left)) + 'px: ' + name(el); if (!seen.has(k)) { seen.add(k); out.push(k); } break; } } }
    }
    if (/^(BUTTON|A)$/.test(el.tagName) && r.width > 0) {                  // a button hidden, or half hidden, in a row that scrolls sideways: it looks cut off, and a mouse can't reach it
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX;
        if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth + 2) { const pr = p.getBoundingClientRect();
          if (ROWS && (r.right > pr.right + 1.5 || r.left < pr.left - 1.5) && !p.matches(ROWS_OK)) { const k = 'in a row that scrolls sideways (' + (p.className || p.tagName) + '): ' + name(el); if (!seen.has(k)) { seen.add(k); out.push(k); } }
          break; } }
    }
    if (r.width > 0 && (r.right > W + 1.5 || r.left < -1.5) && !scroller(el) && cs.position !== 'fixed') { const k = 'off screen by ' + Math.round(Math.max(r.right - W, -r.left)) + 'px: ' + name(el); if (!seen.has(k)) { seen.add(k); out.push(k); } }
  }); };
  walk(document.body);
  if (document.documentElement.scrollWidth > W + 1) out.push('the whole page scrolls sideways (' + document.documentElement.scrollWidth + ' wide)');
  const f = document.querySelector('#foot'); if (f && f.offsetHeight > window.innerHeight * 0.62) out.push('the footer panel covers ' + Math.round(f.offsetHeight / window.innerHeight * 100) + '% of the screen');
  return out.slice(0, 6);
}
"""
FIND = FIND.replace('__ROWS__', 'true')
widths = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else [320, 360, 412]
with sync_playwright() as p:
    for w in widths:
        b, pg, logs = new(p, 'dark', w, 700 if w < 360 else 780); pg.goto(URL); pg.wait_for_timeout(800); pg.add_style_tag(content=QUIET)
        ev = lambda js, a=None: pg.evaluate(js, a); found = []; n = 0
        def look(where):
            global n
            pg.wait_for_timeout(120); n += 1
            for x in ev(FIND): found.append(f'[{w}px] {where}: {x}')
        look('first run 1'); pg.locator('[data-next]').tap(); look('first run 2'); pg.locator('[data-next]').tap(); look('first run 3')
        pg.locator('#sheet [data-pick="exp"] [data-v="2"]').tap(); pg.locator('[data-begin]').tap(); pg.wait_for_timeout(300); look('level test offer'); pg.locator('#sheet [data-close]').first.tap()
        look('home, day one'); ev("window.__loop.go('dash')"); look('dashboard, day one')
        ev("() => { const S = window.__loop.state(), t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; S.sound = false; window.__loop.all().forEach((l, i) => { if (i < 20 || (i % 12) < 5) { S.done[l.id] = { n: 1, best: 90 }; l.steps.forEach(s => { if (s.t !== 'learn' && !s.carry) S.mem[s.sid] = [i % 4, t - 2]; }); if (l.build) S.proj[l.id] = 'print(1)'; } }); for (let i = 4; i < 30; i++) S.days[d(i)] = 20 + (i % 5) * 45; S.frz = 0; S.lost = ''; window.__loop.settle(); }")
        for course in ('python', 'web', 'tsql', 'git', 'excel', 'next'):
            ev("c => { window.__loop.state().course = c; }", course)
            for v in ('home', 'dash', 'practice', 'play'):
                ev("v => window.__loop.go(v)", v); look(f'{v} ({course})')
                if v in ('home', 'dash', 'practice'): ev("document.querySelector('#main').scrollTop = 99999"); look(f'{v} end ({course})')
        ev("window.__loop.go('stats')"); look('settings'); ev("document.querySelector('#main').scrollTop = 99999"); look('settings end')
        ev("window.__loop.go('can')"); look('what you can do'); ev("document.querySelectorAll('.can-c').forEach(d => { d.open = true; })"); look('what you can do, all open'); ev("document.querySelector('#main').scrollTop = 99999"); look('what you can do, end')
        ev("window.__loop.state().calm = true"); 
        for v in ('home', 'dash', 'stats', 'can'): ev("v => window.__loop.go(v)", v); look(v + ' (calm)')
        ev("window.__loop.state().calm = false")
        ev("window.__loop.go('home')"); pg.locator('[data-more]').tap(); pg.wait_for_timeout(200); look('course list'); pg.locator('#sheet [data-close]').first.tap()
        ev("window.__loop.state().course = 'python'; window.__loop.go('play')"); pg.wait_for_timeout(150); pg.locator('[data-projects]').tap(); pg.wait_for_timeout(200); look('projects'); pg.locator('#sheet [data-close]').first.tap()
        pg.locator('[data-ideas]').tap(); pg.wait_for_timeout(200); look('ideas'); pg.locator('#sheet [data-close]').first.tap()
        # the terminal: wide output, a long prompt and a tip under a slip, in the Playground of three terminal courses; and the script view
        for lang, cmds in (('sh', ('ls -l', 'cd /var/log', 'lss')), ('win', ('dir', 'cd Documents\\Invoices')), ('ps', ('Get-ChildItem', 'Get-Item notes')), ('rs', ('enable', 'show running-config'))):
            ev("l => { window.__loop.state().pgLang = l; window.__loop.go('play'); }", lang); pg.wait_for_timeout(200); look(f'terminal ({lang})')
            for c in cmds: pg.locator('.term-ta').fill(c); pg.locator('.term-ta').press('Enter'); pg.wait_for_timeout(120)
            look(f'terminal ({lang}) after commands')
        pg.locator('.term .tsw [data-view="script"]').tap(); pg.wait_for_timeout(250); look('script view'); pg.locator('.ed .tsw [data-view="term"]').tap(); pg.wait_for_timeout(250)
        # every step of the first two lessons of each course, and what the feedback panel does to the screen
        ids = ev("(() => { const out = []; const seen = {}; window.__loop.all().forEach(l => { const c = l.course.id; seen[c] = (seen[c] || 0) + 1; if (seen[c] <= 2 || (l.build && !seen[c + 'b'] && (seen[c + 'b'] = 1))) out.push(l.id); }); return out; })()")
        for lid in ids:
            ev("id => window.__loop.start(id)", lid); pg.wait_for_timeout(200)
            total = ev("window.__loop.L().steps.length")
            for i in range(total):
                kind = ev("i => { const L = window.__loop.L(); L.queue = [i].concat(L.queue.filter(q => q !== i)); window.__loop.go('lesson'); return L.steps[i].t; }", i)
                look(f'{lid} step {i + 1} ({kind})')
                if kind == 'choice':
                    pg.locator('.opt').first.tap(); pg.locator('#foot .key.wide').last.tap(); pg.wait_for_timeout(150); look(f'{lid} step {i + 1} feedback')
                elif kind == 'learn' and pg.locator('#foot .key.wide', has_text='Run').count():
                    pg.locator('#foot .key.wide').last.tap(); pg.wait_for_timeout(700); look(f'{lid} step {i + 1} after running')
                elif kind in ('code', 'fix'):
                    if pg.locator('.term-ta').count():           # a terminal: the command is entered, and what it prints is looked at too
                        pg.locator('.term-ta').fill('zzz'); pg.locator('.term-ta').press('Enter'); pg.wait_for_timeout(150); look(f'{lid} step {i + 1} after a command')
                    else: pg.locator('.ed-ta').fill('zzz')
                    pg.locator('#foot .key.wide').last.tap()
                    try: pg.wait_for_selector('#foot.fb', timeout=9000)
                    except Exception: pass
                    pg.wait_for_timeout(150); look(f'{lid} step {i + 1} feedback')
                    again = pg.locator('#foot .key', has_text='Try again')
                    if again.count():                       # a second miss brings the hint, and a different pair of buttons
                        again.first.tap(); pg.wait_for_timeout(120); pg.locator('#foot .key.wide').last.tap()
                        try: pg.wait_for_selector('#foot.fb', timeout=9000)
                        except Exception: pass
                        pg.wait_for_timeout(150); look(f'{lid} step {i + 1} feedback, second miss')
        ev("window.__loop.go('home')")
        e = errs(logs)
        print(('PASS' if not found and not e else 'FAIL') + f' {w}px wide: {n} screens looked at, {len(found)} with text cut short or spilling over' + (' | console: ' + ' | '.join(e[:3])[:300] if e else ''), flush=True)
        for x in found[:40]: print('   ' + x.encode('ascii', 'replace').decode()[:230])
        kinds = {}
        for x in found:
            k = x.split(': ', 1)[1].split(': ')[0] if ': ' in x else x
            kinds[k] = kinds.get(k, 0) + 1
        if len(found) > 40: print('   by kind: ' + ' | '.join('%s x%d' % (k[:60], v) for k, v in sorted(kinds.items(), key=lambda kv: -kv[1])[:12]))
        b.close()
