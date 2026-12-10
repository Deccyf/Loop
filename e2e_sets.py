# As a learner would after finishing a course's lessons: reviews, weak-spot sessions and unit checkpoints, for every course.
#   python3 e2e_sets.py [courses,comma,separated] [review,weak,checkpoint]      (everycp in place of checkpoint takes every unit checkpoint and level test)
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs, term
import sys
JS = r"""
async ([course, what]) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const foot = () => { const b = [...document.querySelectorAll('#foot .key.wide')].pop(); if (!b) throw new Error('no footer button'); return b; };
  const waitFor = async (fn, what) => { for (let i = 0; i < 800; i++) { const v = fn(); if (v) return v; await sleep(25); } throw new Error('timeout waiting for ' + what); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  __TERM__
  const S = window.__loop.state(), t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  if ($('#sheet [data-begin]')) { $('#sheet [data-begin]').click(); await sleep(30); }
  S.sound = false; S.course = course;
  const mine = window.__loop.all().filter(l => l.course.id === course);
  mine.forEach(l => { S.done[l.id] = { n: 1, best: 100 }; l.steps.forEach(s => { if (s.t !== 'learn' && !s.carry) S.mem[s.sid] = what === 'weak' ? [0, t] : [3, t - 1]; }); });
  const solve = async () => {
    let guard = 0; const kinds = {};
    while (window.__loop.view() === 'lesson') {
      if (++guard > 80) throw new Error('stuck');
      const L = window.__loop.L(), s = L.steps[L.queue[0]], where = (s.sid || '?') + ' (' + s.t + (s.tag ? ', ' + s.tag : '') + ')';
      kinds[s.t] = (kinds[s.t] || 0) + 1;
      try {
        if (s.t === 'learn') { if (s.code && !s.norun) { foot().click(); await waitFor(() => /Continue/.test(foot().textContent), 'example run'); } foot().click(); }
        else if (s.t === 'choice') { $$('.opt').find(o => +o.dataset.i === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); foot().click(); }
        else if (s.t === 'type') { set($('.tin'), s.answers[0]); foot().click(); await waitFor(() => $('#foot.fb'), 'result'); if (!$('#foot.fb.ok')) throw new Error('typed answer rejected: ' + s.answers[0]); foot().click(); }
        else if (s.t === 'spot') { $$('.pick .cl').find(c => +c.dataset.l === s.a).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); foot().click(); }
        else if (s.t === 'blank') { for (const g of s.gaps) $$('.bank .cap').find(c => !c.disabled && c.textContent === g).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); foot().click(); }
        else if (s.t === 'order') { for (const line of s.lines) $$('.bank .cap').find(c => !c.disabled && c.textContent === line).click(); foot().click(); await waitFor(() => $('#foot.fb.ok'), 'ok'); foot().click(); }
        else if (s.t === 'explain') { throw new Error('an explain-it question appeared with no tutor available'); }
        else if (await answerTerm(s.sol)) { await waitFor(() => $('#foot.fb.ok'), 'the terminal task to complete by itself'); foot().click(); }
        else { const ta = $('.ed-ta'); if (!ta) throw new Error('no editor'); set(ta, s.sol); foot().click(); await waitFor(() => $('#foot.fb'), 'check result'); if (!$('#foot.fb.ok')) throw new Error('solution rejected: ' + $('#foot').textContent.slice(0, 170)); foot().click(); }
      } catch (e) { throw new Error(where + ': ' + e.message); }
      await sleep(20);
    }
    return kinds;
  };
  window.__loop.go('home'); await sleep(40);
  let kinds = {};
  if (what === 'review' || what === 'weak') {
    if (what === 'review') window.__loop.review(); else window.__loop.weak();
    await waitFor(() => window.__loop.view() === 'lesson', 'the set to start');
    kinds = await solve();
    if (window.__loop.view() !== 'result') throw new Error('no result screen, view is ' + window.__loop.view());
    foot().click(); await sleep(30);
  } else {
    mine.forEach(l => { delete S.done[l.id]; }); S.cp = {};
    window.__loop.go('home'); await sleep(40);
    // the levels after the current one are folded away: open them, so that their checkpoints are on the page too
    const unfold = async () => { for (let k = 0; k < 8; k++) { const f = $$('[data-fold][aria-expanded="false"]').find(b => /^lv:/.test(b.getAttribute('data-fold'))); if (!f) break; f.click(); await sleep(40); } };
    if (what === 'everycp') await unfold();
    const count = $$('[data-cp]').length; if (!count) throw new Error('no checkpoint offered');
    // 'checkpoint' takes the first one offered; 'everycp' takes each unit checkpoint and each level test in turn
    for (let i = 0; i < (what === 'everycp' ? count : 1); i++) {
      mine.forEach(l => { delete S.done[l.id]; }); S.cp = {};
      window.__loop.go('home'); await sleep(40); if (what === 'everycp') await unfold();
      const cps = $$('[data-cp]'), name = cps[i].getAttribute('data-cp');
      cps[i].click(); await waitFor(() => $('#sheet [data-start]'), 'checkpoint sheet ' + name); $('#sheet [data-start]').click();
      await waitFor(() => window.__loop.view() === 'lesson', 'the checkpoint ' + name + ' to start');
      const k = await solve(); Object.keys(k).forEach(x => { kinds[x] = (kinds[x] || 0) + k[x]; });
      if (window.__loop.view() !== 'result') throw new Error('no result after the checkpoint ' + name);
      const passed = Object.keys(S.cp).length > 0; foot().click(); await sleep(30);
      if (!passed) throw new Error('checkpoint ' + name + ' answered perfectly but not recorded as passed');
    }
    if (what === 'everycp') kinds['checkpoints'] = count;
  }
  return Object.keys(kinds).map(k => k + ' x' + kinds[k]).join(', ');
}
"""
if __name__ == '__main__':
    courses = sys.argv[1].split(',') if len(sys.argv) > 1 else ['python', 'js', 'sql', 'tsql', 'web', 'react', 'next', 'cf', 'excel', 'git', 'linux', 'net', 'sec', 'pc', 'ai', 'ts', 'lua']
    whats = sys.argv[2].split(',') if len(sys.argv) > 2 else ['review', 'weak', 'checkpoint']
    with sync_playwright() as p:
        for c in courses:
            for w in whats:
                b, pg, logs = new(p, 'dark')
                pg.goto(URL); pg.wait_for_timeout(700); pg.add_style_tag(content=QUIET)
                try: print(('PASS %s %s: ' % (c, w)) + str(pg.evaluate(term(JS), [c, w])), flush=True)
                except Exception as e: print(('FAIL %s %s: ' % (c, w)) + str(e)[:330].replace('\n', ' '), flush=True); pg.screenshot(path='s_sets_fail_%s_%s.png' % (c, w))
                if errs(logs): print('   console: ' + ' | '.join(errs(logs)[:3])[:300])
                b.close()
