# Checks the React or Next.js lessons in the app's own engine, in a browser: examples draw, model answers pass, starters fail, and the prose
# keeps to the house rules.
#   python3 check-rx.py react|next [--all] [--show r9l1] [--inject ext-react3.js]
# The default is Level 3 (units 9 to 12). --inject loads a lesson file into the built page first, so lessons can be tried before a build.
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL
args = sys.argv[1:]
lang = args[0] if args and not args[0].startswith('--') else 'react'
ALL = '--all' in args
show = args[args.index('--show') + 1] if '--show' in args else None
inject = args[args.index('--inject') + 1] if '--inject' in args else None
JS = r"""async ([lang, ALL, show]) => {
  const out = [], C = lang === 'next' ? COURSE_NEXT : COURSE_REACT, next = lang === 'next';
  let bad = 0, n = 0, tasks = 0, lessons = 0, wide = 0;
  const fail = (w, m) => { bad++; out.push('FAIL ' + w + ': ' + m); };
  const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const check = next ? window.__loop.checkNext : window.__loop.checkJsx, mount = next ? window.__loop.mountNext : window.__loop.mountJsx;
  const seen = {};
  for (const u of C.units) {
    const un = +String(u.id).replace(/\D/g, '');
    if (!ALL && un < 9) continue;
    for (const l of u.lessons) {
      const sh = show !== null && l.id.indexOf(show) === 0; if (sh) out.push('', '══ ' + l.id + ' ' + l.title);
      const l3 = un >= 9; lessons++; let prev = null;
      if (seen[l.id]) fail(l.id, 'this id is used twice'); seen[l.id] = 1;
      prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
      if (l.build && !/^Build: /.test(l.title)) fail(l.id, 'a build should be titled Build: …');
      for (let i = 0; i < l.steps.length; i++) {
        const s = l.steps[i], w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
        ['h', 'md', 'q', 'why', 'hint', 'nudge'].forEach(f => prose(w, s[f], f)); if (s.opts && s.t !== 'blank') s.opts.forEach(o => prose(w, o, 'option'));
        (s.flow || []).forEach(st => { prose(w, st.msg, 'a flow message'); (st.dom || []).concat(st.during || []).forEach(d => { prose(w, d.msg, 'a check message'); if (!d.msg) fail(w, 'a check has no message: ' + d.sel); }); if ((st.sent || st.saved) && !st.msg) fail(w, 'a sent or saved check has no message'); });
        (s.dom || []).forEach(d => { prose(w, d.msg, 'a check message'); if (!d.msg) fail(w, 'a check has no message: ' + d.sel); });
        (s.must || []).concat(s.mustNot || []).forEach(m => prose(w, m[1], 'a must message'));
        [s.code, s.sol, s.starter].forEach(src => { if (typeof src === 'string' && l3) src.split('\n').forEach(line => { if (line.length > 46) { wide++; if (sh) out.push('   (wide line, ' + line.length + ') ' + line); } }); });
        if (s.t === 'learn' && s.code && !s.norun) {
          const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px'; document.body.appendChild(host);
          const logs = []; let m = null;
          try { m = await mount(host, s.code, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: s.path, quick: true, onLog: t => logs.push(t) }); await wait(next ? 120 : 160); } catch (e) { fail(w, 'the example threw: ' + e); }
          if (m) {
            const text = m.page ? m.page.textContent.replace(/\s+/g, ' ').trim() : '', has = m.page && m.page.querySelector('input,button,select,textarea,img,[role]');
            if (sh) out.push('', '── #' + (i + 1) + ' ' + s.h, '   ' + (m.err ? '[' + m.err + '] ' : '') + text.slice(0, 200) + (logs.length ? '   log: ' + logs.join(' | ').slice(0, 160) : ''));
            if (m.err && !s.oops) fail(w, 'the example stops with an error: ' + m.err);
            if (!m.err && !text && !has) fail(w, 'the example shows nothing');
            if (m.unmount) m.unmount();
          }
          host.remove();
        }
        if (s.t === 'learn' && !s.md) fail(w, 'a learn step with no text');
        if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || s.opts.length !== 4 || !s.why)) fail(w, 'bad choice');
        if (s.t === 'blank' && (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0) || !s.why)) fail(w, 'bad blank');
        if (s.t === 'order' && (!Array.isArray(s.lines) || s.lines.length < 3 || !s.why)) fail(w, 'bad order step');
        if (s.t === 'spot' && !(s.a >= 1 && s.a <= s.code.split('\n').length)) fail(w, 'bad spot');
        if (s.t === 'code' || s.t === 'fix') {
          tasks++;
          if (l3 && (!s.nudge || !s.hint)) fail(w, 'no nudge or hint');
          if (!s.sol) { fail(w, 'no model answer'); continue; }
          const t0 = Date.now();
          let r = await check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong: ' + (r.msg || JSON.stringify(r.res)));
          const took = Date.now() - t0;
          if (r.ok) { r = await check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong the second time: ' + r.msg); }
          const plain = s.sol.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");     // the app straightens curly quotes in code before checking it
          if (r.ok && plain !== s.sol) { r = await check(s, plain); if (!r.ok) fail(w, 'model answer marked wrong once its curly quotes are straightened, as the app does: ' + r.msg); }
          r = await check(s, s.starter || ''); if (r.ok) fail(w, 'the starter passes as it stands');
          if (sh) out.push('', '── #' + (i + 1) + ' task (' + took + ' ms): ' + s.q, '   starter says: ' + (r.msg || JSON.stringify(r.res)));
          if (s.carry && prev !== null && s.starter.trim() !== prev.trim()) fail(w, 'a stage should start from the stage before');
          prev = s.sol;
        }
      }
      const last = l.steps[l.steps.length - 1];
      if (last.t !== 'code' && last.t !== 'fix') fail(l.id, 'the lesson should end on a task');
    }
  }
  out.push('', (next ? 'next.js' : 'react') + (ALL ? ', every level: ' : ' level 3: ') + lessons + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures' + (wide ? ', ' + wide + ' lines over 46 characters' : ''));
  return { out: out, bad: bad };
}"""
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    if inject:
        pg.add_script_tag(content=open(inject, encoding='utf-8').read())
    r = pg.evaluate(JS, [lang, ALL, show])
    print('\n'.join(r['out']))
    errs = [l for l in logs if 'Content Security Policy' not in l]
    if errs: print('console:', errs[:4])
    b.close()
sys.exit(1 if r['bad'] else 0)
