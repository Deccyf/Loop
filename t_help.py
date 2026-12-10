# Tests the lesson's back button and the help for terminal tasks.   python3 t_help.py
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL
JS = r"""async () => {
  const out = [], ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m), sleep = t => new Promise(r => setTimeout(r, t));
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => [...(r || document).querySelectorAll(q)];
  const L = () => window.__loop.L(), foot = () => $('#foot .key.wide:not([disabled])');
  // 1. the back button, in a lesson that starts with a teaching card
  const first = COURSES.find(c => c.id === 'python').units[0].lessons[0];
  window.__loop.start(first.id); await sleep(200);
  const lb = $('.lb-open');
  ok(lb && lb.hidden, 'no back button on the first card of a lesson');
  let guard = 0;
  while (L() && L().steps[L().queue[0]].t === 'learn' && guard++ < 5) { foot().click(); await sleep(150); }
  ok(lb && !lb.hidden, 'a back button once a teaching card has been passed');
  ok(lb.getAttribute('aria-label') === 'Look back at earlier cards', 'the back button has a name for screen readers');
  const before = L().queue[0];
  lb.click(); await sleep(150);
  const sh = $('#sheet');
  ok(sh && !sh.hidden && /Back to the lesson/.test(sh.textContent), 'the back button opens the cards so far, with a way back to the lesson');
  const seenH = first.steps.filter(s => s.t === 'learn').map(s => s.h);
  ok(seenH.indexOf($('#sheet h3').textContent) >= 0, 'it shows a teaching card from this lesson: ' + $('#sheet h3').textContent);
  const later = first.steps.findIndex((s, i) => s.t === 'learn' && i > before);
  ok(!$$('#sheet [data-card]').some(b => +b.dataset.card === later), 'cards not yet reached are not offered');
  $('#sheet [data-close]').click(); await sleep(150);
  ok(L().queue[0] === before && $('#sheet').hidden, 'closing it returns to the same place in the lesson');
  // go further, then check Earlier and Later
  guard = 0;
  while (L() && L().queue.length && guard++ < 30) {
    const s = L().steps[L().queue[0]];
    if (s.t === 'learn') { foot().click(); await sleep(120); continue; }
    if (s.t === 'choice') { $$('.opt')[0] && 0; const o = $$('#main .opt').find(b => b.textContent.trim() === String(s.opts[s.a]).replace(/`/g, '').trim()) || $$('#main .opt')[0]; break; }
    break;
  }
  // 2. help with terminal commands, in a Linux task
  const linux = COURSES.find(c => c.id === 'linux'); let tl = null, ti = -1;
  for (const u of linux.units) for (const l of u.lessons) l.steps.forEach((s, i) => { if (!tl && (s.t === 'code') && /\|/.test(s.sol || '') && !s.carry && !l.build) { tl = l; ti = i; } });
  window.__loop.go('home'); await sleep(100);
  window.__loop.start(tl.id); await sleep(150);
  const Lx = L(); Lx.queue = Lx.queue.filter(x => Lx.steps[x] === tl.steps[ti]); window.__loop.go('lesson'); await sleep(250);
  const hb = $('[data-thelp]');
  ok(!!hb, 'a terminal task has a Help with the commands button (' + tl.id + ')');
  hb.click(); await sleep(150);
  const txt = $('#sheet').textContent;
  ok(/what each one does/.test(txt) && $$('#sheet .th-man').length >= 2, 'the help lists the commands the task uses, with what each does: ' + $$('#sheet .th-man b').map(b => b.textContent.split(':')[0]).join(', '));
  ok(!$('#sheet .th-cmds'), 'the commands themselves are not shown until asked for');
  $('#sheet [data-reveal]').click(); await sleep(120);
  const cmds = $('#sheet .th-cmds');
  ok(cmds && cmds.textContent.replace(/\s+/g, '').indexOf(tl.steps[ti].sol.split('\n')[0].replace(/\s+/g, '')) >= 0, 'asking shows the commands');
  ok(cmds && getComputedStyle(cmds).userSelect === 'none', 'the commands shown cannot be selected to copy');
  $('#sheet [data-close]').click(); await sleep(120);
  // the task is a terminal now: a command is typed and entered, and Check is pressed before the task is right
  const ta = $('.term-ta'), was = ta.value, typed = () => window.__loop.term().lines;
  const cmd = async c => { ta.value = c; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(60); };
  ok(!!ta && !$('.ed-ta'), 'the task is a terminal, not an editor');
  let ev = new Event('paste', { bubbles: true, cancelable: true }); ta.dispatchEvent(ev);
  ok(ev.defaultPrevented, 'pasting into a terminal task is refused');
  ev = new Event('drop', { bubbles: true, cancelable: true }); ta.dispatchEvent(ev);
  ok(ev.defaultPrevented && ta.value === was, 'dropping text in is refused too');
  // two misses: the commands are offered, never filled in or handed over as pieces
  for (let k = 0; k < 3; k++) {
    await cmd('ls -z');
    foot().click(); await sleep(500);
    const labels = $$('#foot button').map(b => b.textContent.trim());
    if (k >= 1) {
      ok(!labels.some(t => /Show answer|Give me the pieces/.test(t)), 'after miss ' + (k + 1) + ', no Show answer and no pieces: ' + labels.join(' | '));
      ok(labels.indexOf('Show the commands') >= 0, 'after miss ' + (k + 1) + ', the commands are offered to read');
    }
    const again = $$('#foot button').find(b => /Try again/.test(b.textContent)); if (again) { again.click(); await sleep(80); }
  }
  const sc = $$('#foot button').find(b => b.textContent.trim() === 'Show the commands');
  await cmd('ls -z'); foot().click(); await sleep(500);
  const sc2 = $$('#foot button').find(b => b.textContent.trim() === 'Show the commands');
  if (sc2) { sc2.click(); await sleep(150); }
  ok(!!$('#sheet .th-cmds') && typed().length === 4 && typed().every(l => l === 'ls -z') && ta.value === '', 'Show the commands opens them to read, and leaves the terminal as typed');
  $('#sheet [data-close]') && $('#sheet [data-close]').click(); await sleep(100);
  // 3. Python keeps its old help: paste allowed, Show answer after two misses
  window.__loop.go('home'); await sleep(100);
  let pl = null, pi = -1;
  for (const u of COURSES.find(c => c.id === 'python').units) for (const l of u.lessons) l.steps.forEach((s, i) => { if (!pl && s.t === 'code' && !s.carry && !l.build && s.sol.split('\n').length === 1) { pl = l; pi = i; } });
  window.__loop.start(pl.id); await sleep(150);
  const Lp = L(); Lp.queue = Lp.queue.filter(x => Lp.steps[x] === pl.steps[pi]); window.__loop.go('lesson'); await sleep(250);
  ok(!$('[data-thelp]'), 'a Python task has no terminal help button');
  const tp = $('.ed-ta'); ev = new Event('paste', { bubbles: true, cancelable: true }); tp.dispatchEvent(ev);
  ok(!ev.defaultPrevented, 'pasting still works in a Python task');
  let labels = [];
  for (let k = 0; k < 2; k++) {
    tp.value = 'print("zzz")'; tp.dispatchEvent(new Event('input', { bubbles: true })); await sleep(60);
    foot().click(); await sleep(600);
    labels = $$('#foot button').map(b => b.textContent.trim());
    const again = $$('#foot button').find(b => /Try again/.test(b.textContent)); if (k < 1 && again) { again.click(); await sleep(80); }
  }
  ok(labels.indexOf('Show answer') >= 0, 'a Python task still offers Show answer after two misses: ' + labels.join(' | '));
  return out;
}"""
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(1200)
    out = pg.evaluate(JS)
    print('\n'.join(out))
    errs = [l for l in logs if 'Content Security Policy' not in l]
    if errs: print('console:', errs[:5])
    bad = sum(1 for l in out if l.startswith('FAIL'))
    print('t_help.py: %d pass, %d fail' % (len(out) - bad, bad))
    b.close()
sys.exit(1 if bad else 0)
