# Plays lessons through the real interface in a phone-sized browser, as a learner would.
#   python3 walk.py [url or -] [from] [to] [right|wrong] [every] [script]
# "right" answers everything correctly. "wrong" gives a wrong answer to each question first, reads the feedback, then answers correctly.
# A terminal task is done as a learner does it: each command of the model answer is typed and entered, and the task should complete by
# itself. In wrong mode a wrong command is entered first and Check is pressed, which should say so. Add the word script (anywhere after
# the address) to walk the terminal courses in the script view instead: the editor, Run and Check, as they were before the terminal.
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
ONE = r"""
async ([id, mode]) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const foot = () => { const b = [...document.querySelectorAll('#foot .key.wide')].pop(); if (!b) throw new Error('no footer button'); return b; };
  const waitFor = async (fn, what) => { for (let i = 0; i < 800; i++) { const v = fn(); if (v) return v; await sleep(25); } throw new Error('timeout waiting for ' + what); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const WRONG = { py: 'print("zzz")', js: 'console.log("zzz");', sql: 'SELECT 1;', tsql: "SELECT 'zzz' AS zzz;", html: '<p>zzz</p>', jsx: 'export default function App() {\n  return <p>zzz</p>;\n}',
    next: '// app/page.js\nexport default function Home() {\n  return <p>zzz</p>;\n}', cf: 'export default {\n  async fetch(request, env) {\n    return new Response("zzz");\n  },\n};', xl: '=1', git: 'git status', sh: 'echo zzz', net: 'echo zzz', sec: 'echo zzz', pc: 'cpu: am4-6', rs: 'show version', win: 'echo zzz', ps: '"zzz"', mpy: 'print("zzz")' };
  const tried = {}, notes = []; let wrongs = 0, guard = 0, built = 0;      // built: in a build, how many lines of the model answer the carried work already holds
  // the terminal: a line is typed, then Enter is pressed. The task is judged quietly after each command, and that is waited for.
  const enter = async line => { const ta = $('.term-ta'); if (!ta) throw new Error('the terminal has gone'); ta.focus(); set(ta, line); ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await sleep(0); for (let i = 0; i < 400 && $('.term.judging'); i++) await sleep(5); };
  const lines = t => { t = String(t || '').replace(/\s+$/, ''); return t ? t.split('\n') : []; };
  const screen = () => (($('.term-back') || {}).textContent || '').slice(-220);
  if ($('#sheet [data-begin]')) { $('#sheet [data-begin]').click(); await sleep(30); }
  window.__loop.start(id); await sleep(30);
  const bad = async what => { await waitFor(() => $('#foot.fb'), 'feedback'); if ($('#foot.fb.ok')) { notes.push('WRONG ANSWER ACCEPTED: ' + what); return false; }
    if (($('#foot .fb-t') || $('#foot')).textContent.trim().length < 12 && !$('.con-tip') && !$('.con')) notes.push('no explanation after a wrong answer: ' + what); wrongs++; return true; };
  while (window.__loop.view() === 'lesson') {
    if (++guard > 160) throw new Error('stuck in ' + id);
    const L = window.__loop.L(), idx = L.queue[0], s = L.steps[idx], where = id + ' step ' + (idx + 1) + ' (' + s.t + ')';
    const miss = mode === 'wrong' && !tried[idx] && s.t !== 'learn'; tried[idx] = 1;
    try {
      if (s.t === 'learn') {
        if (s.code && !s.norun) {
          foot().click(); await waitFor(() => /Continue/.test(foot().textContent), 'example run');
          const o = $('.snip-out'), pre = o && o.querySelector('pre'), text = pre ? pre.textContent.trim() : '';
          if (s.out !== undefined) { if (text !== s.out.trim()) throw new Error('example output ' + JSON.stringify(text.slice(0, 200))); }
          else if (!(o && (o.querySelector('.pv-frame') || o.querySelector('.xl-host td.new') || o.querySelector('.brd') || (text && !/^(Run the example|Running)/.test(text))))) throw new Error('example showed nothing');
          if (/Error|Traceback/.test(text) && !/Error|Traceback/.test((s.out || '') + s.code + (s.md || ''))) notes.push('example prints an error: ' + where + ' ' + text.slice(0, 80));
          const sb = $('.snip-step');
          if (sb && mode !== 'wrong') { sb.click(); await waitFor(() => $('.stp-now'), 'stepper'); let n = 0; while ($('.stp [data-f]') && !$('.stp [data-f]').disabled && n++ < 400) $('.stp [data-f]').click();
            if (!/Finished|first/.test($('.stp-now').textContent) && !(s.oops && /stopped with an error/.test($('.stp-now').textContent))) throw new Error('stepper end: ' + $('.stp-now').textContent); $('.stp [data-x]').click(); await sleep(20); }
        }
        foot().click();
      } else if (s.t === 'choice') {
        const opts = $$('.opt');
        if (miss) { opts.find(o => +o.dataset.i !== s.a).click(); foot().click(); if (await bad(where)) { if (!s.why) notes.push('no why: ' + where); foot().click(); await sleep(20); continue; } }
        else { opts.find(o => +o.dataset.i === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); }
        foot().click();
      } else if (s.t === 'type') {
        if (miss) { set($('.tin'), 'zzz'); foot().click(); if (await bad(where)) { foot().click(); await sleep(20); continue; } }
        else { set($('.tin'), s.answers[0]); foot().click(); await waitFor(() => $('#foot.fb'), 'result'); if (!$('#foot.fb.ok')) throw new Error('typed answer rejected: ' + s.answers[0]); }
        foot().click();
      } else if (s.t === 'spot') {
        const lines = $$('.pick .cl');
        if (miss && lines.length > 1) { lines.find(c => +c.dataset.l !== s.a).click(); foot().click(); if (await bad(where)) { foot().click(); await sleep(20); continue; } }
        else { lines.find(c => +c.dataset.l === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); }
        foot().click();
      } else if (s.t === 'blank') {
        const caps = () => $$('.bank .cap').filter(c => !c.disabled);
        let done = false;
        if (miss) { const picks = []; let can = true;
          for (const g of s.gaps) { const c = caps().find(x => x.textContent !== g && picks.indexOf(x) < 0); if (!c) { can = false; break; } picks.push(c); c.click(); }
          if (can) { foot().click(); if (await bad(where)) { foot().click(); await sleep(20); continue; } done = true; }
          else { picks.length = 0; window.__loop.go('lesson'); await sleep(30); } }
        if (!done) { for (const g of s.gaps) $$('.bank .cap').find(c => !c.disabled && c.textContent === g).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); }
        foot().click();
      } else if (s.t === 'order') {
        const rev = s.lines.slice().reverse();
        if (miss && rev.join('\n') !== s.lines.join('\n')) { for (const line of rev) $$('.bank .cap').find(c => !c.disabled && c.textContent === line).click(); foot().click();
          await bad(where); foot().click(); await sleep(20); continue; }
        for (const line of s.lines) $$('.bank .cap').find(c => !c.disabled && c.textContent === line).click();
        foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); foot().click();
      } else if (s.t === 'do') {
        $$('.doit').forEach(b => b.click()); await sleep(20);
        if (!/Done/.test(foot().textContent)) throw new Error('ticking everything should offer Done');
        foot().click();
      } else if (s.t === 'open' && $('.term-ta')) {
        if ($$('.oplist li').length !== s.checks.length) throw new Error('checklist not shown');
        const sol = lines(s.sol), at = window.__loop.term().lines.length;
        if (window.__loop.term().lines.some((l, i) => l !== sol[i])) throw new Error('the terminal does not open with the start of the model answer');
        if (miss) {
          await enter(WRONG[L.lang] || 'zzz'); foot().click();
          await waitFor(() => $('.op-next').textContent.trim() || $('#foot.fb.ok'), 'project check');
          if ($('#foot.fb.ok')) { notes.push('UNFINISHED PROJECT ACCEPTED: ' + where); foot().click(); await sleep(20); continue; }
          wrongs++;
        }
        for (let j = at; j < sol.length && !$('#foot.fb.ok'); j++) { await enter(sol[j]); await sleep(30); }      // the list fills in as the commands go in, and the last tick finishes it
        for (let i = 0; i < 400 && !$('#foot.fb.ok'); i++) await sleep(25);
        if (!$('#foot.fb.ok')) throw new Error('model project not accepted in the terminal: ' + $$('.oplist li').map(li => li.classList.contains('ok') ? 'Y' : 'n').join('') + ' | ' + screen());
        foot().click();
      } else if (s.t === 'open') {
        if (!$('.ed-ta')) throw new Error('no editor');
        if ($$('.oplist li').length !== s.checks.length) throw new Error('checklist not shown');
        if (miss) {
          set($('.ed-ta'), s.starter && s.starter.trim() ? s.starter : (WRONG[L.lang] || 'zzz')); foot().click();
          await waitFor(() => $('.op-next').textContent.trim() || $('#foot.fb.ok'), 'project check');
          if ($('#foot.fb.ok')) { notes.push('UNFINISHED PROJECT ACCEPTED: ' + where); foot().click(); await sleep(20); continue; }
          wrongs++;
        }
        set($('.ed-ta'), s.sol); foot().click();
        for (let i = 0; i < 800 && !$('#foot.fb.ok'); i++) { await sleep(25); if (i > 60 && $('.op-next').textContent.trim() && !document.querySelector('.ed.busy')) { await sleep(600); break; } }
        if (!$('#foot.fb.ok')) throw new Error('model project not accepted: ' + $('.op-next').textContent.slice(0, 160) + ' | ' + $$('.oplist li').map(li => li.classList.contains('ok') ? 'Y' : 'n').join(''));
        foot().click();
      } else if ($('.term-ta')) {
        const T = window.__loop.term(), sol = lines(s.sol), at = T.lines.length;
        if (s.carry && L.carry && T.value.trim() !== L.carry.trim()) throw new Error('carry not applied in the terminal');
        if (T.lines.some((l, i) => l !== sol[i]) && mode !== 'wrong') throw new Error('the terminal does not open with the start of the model answer');
        // what is left of the model answer to enter: after the starter's lines, or, in a build, after what the stages before entered
        const from = s.carry && L.carry ? built : at; let j = from;
        if (miss) {
          await enter(WRONG[L.lang] || 'zzz');
          if ($('#foot.fb.ok')) { notes.push('WRONG ANSWER ACCEPTED: ' + where); foot().click(); await sleep(20); continue; }
          foot().click();                                  // Check, before the task is right: a miss, with the reason
          if (await bad(where)) { const again = $$('#foot .key').find(b => /Try again/.test(b.textContent)); (again || foot()).click(); await sleep(40); }
          else { foot().click(); await sleep(20); continue; }
        }
        for (; j < sol.length && !$('#foot.fb.ok'); j++) await enter(sol[j]);
        if (!$('#foot.fb.ok') && miss) {                   // the wrong command is still part of the session: if that is what stops it, Start again clears it
          notes.push('needed Start again after the wrong command: ' + where); $('.term [data-again]').click(); await sleep(40);
          for (j = from; j < sol.length && !$('#foot.fb.ok'); j++) await enter(sol[j]);
        }
        if (!$('#foot.fb.ok')) throw new Error('the model answer, entered a command at a time, did not complete the task: ' + $('#foot').textContent.slice(0, 120) + ' | terminal: ' + screen());
        if (!$('.term.done')) throw new Error('the terminal still takes commands after the task completed');
        built = j; foot().click();
      } else {
        const ta = $('.ed-ta'); if (!ta) throw new Error('no editor');
        if (s.carry && L.carry && ta.value.trim() !== L.carry.trim() && !miss && mode !== 'wrong') throw new Error('carry not applied');
        if (miss) {
          const w = s.starter && s.starter.trim() && s.starter.trim() !== s.sol.trim() ? s.starter : (WRONG[L.lang] || 'zzz');
          set(ta, w); foot().click();
          if (await bad(where)) { const again = $$('#foot .key').find(b => /Try again/.test(b.textContent)); (again || foot()).click(); await sleep(40); if (!$('.ed-ta')) continue; }
          else { foot().click(); await sleep(20); continue; }
        }
        set($('.ed-ta'), s.sol); foot().click(); await waitFor(() => $('#foot.fb'), 'check result');
        if (!$('#foot.fb.ok')) throw new Error('solution rejected: ' + $('#foot').textContent.slice(0, 160) + ' | console: ' + (($('.con-body') || {}).textContent || '').slice(0, 200));
        built = lines(s.sol).length; foot().click();
      }
    } catch (e) { throw new Error(where + ': ' + e.message); }
    await sleep(20);
  }
  if (window.__loop.view() !== 'result') throw new Error('no result after ' + id + ', view is ' + window.__loop.view());
  if (!/\d/.test($('.res').textContent)) notes.push('result screen has no numbers: ' + id);
  foot().click(); await sleep(20);
  return { wrongs: wrongs, notes: notes };
}
"""
if __name__ == '__main__':
    url = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != '-' else URL
    # lessons can also be picked by name:  walk.py - =u4lr,j4lr right   or by the end of their id:  walk.py - ~4lr wrong   or the start:  walk.py - ^sc right
    script = 'script' in sys.argv[2:]
    if script: sys.argv.remove('script')
    pick = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2][:1] in '=~^' else None
    if pick: sys.argv[2:3] = ['0', '9999']
    lo, hi = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 9999)
    mode = sys.argv[4] if len(sys.argv) > 4 else 'right'; every = int(sys.argv[5]) if len(sys.argv) > 5 else 1
    with sync_playwright() as p:
        b, pg, logs = new(p, 'dark')
        ready = "s => { const S = window.__loop.state(); S.sound = false; S.script = s; }"       # script: terminal tasks as a script in the editor
        pg.goto(url); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
        pg.evaluate(ready, script)
        ids = pg.evaluate("window.__loop.lessons()")[lo:hi:every]
        if pick: ids = [i for i in ids if (pick[0] == '=' and i in pick[1:].split(',')) or (pick[0] == '~' and any(i.endswith(x) for x in pick[1:].split(','))) or (pick[0] == '^' and any(i.startswith(x) for x in pick[1:].split(',')))]
        done = 0; wrongs = 0; fails = []; notes = []
        for n, lid in enumerate(ids):
            try:
                r = pg.evaluate(ONE, [lid, mode]); done += 1; wrongs += r['wrongs']; notes += r['notes']
            except Exception as e:
                msg = str(e).replace('\n', ' ')[:420]; fails.append(msg); print('FAIL ' + msg, flush=True)
                try: pg.screenshot(path='s_walk_fail_%s.png' % lid)
                except Exception: pass
                pg.goto(url); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET); pg.evaluate(ready, script)
            if (n + 1) % 10 == 0: print('... %d of %d (%s)' % (n + 1, len(ids), lid), flush=True)
        for x in notes: print('NOTE ' + x.encode('ascii', 'replace').decode()[:300])
        st = json.loads(pg.evaluate("JSON.stringify(window.__loop.state())"))
        print('%s %d-%d %s: %d of %d lessons completed through the UI, %d failed, %d wrong answers tried | xp %d | done %d | projects %d' % ('PASS' if not fails else 'FAIL', lo, hi, mode + (' (script view)' if script else ''), done, len(ids), len(fails), wrongs, sum(st['days'].values()), len(st['done']), len(st.get('proj', {}))), flush=True)
        e = errs(logs); print('console: ' + (' | '.join(e[:6])[:600].encode('ascii', 'replace').decode() if e else 'clean'))
        b.close()
