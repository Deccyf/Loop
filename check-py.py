# Checks a course that runs in the Python, TypeScript or Lua engine, in a browser: examples run and print something, model answers pass, starters and a wrong
# answer fail, each stage of a build starts from the one before, and the prose keeps to the house rules.
#   python3 check-py.py [course id, default ai] [--show a1l1] [--inject course-ai.js]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL
args = sys.argv[1:]
course = args[0] if args and not args[0].startswith('--') else 'ai'
show = args[args.index('--show') + 1] if '--show' in args else None
inject = args[args.index('--inject') + 1] if '--inject' in args else None
JS = r"""async ([course, show]) => {
  const out = [], C = COURSES.find(c => c.id === course) || (typeof COURSE_AI !== 'undefined' && COURSE_AI.id === course ? COURSE_AI : null);
  if (!C) return { out: ['no such course: ' + course], bad: 1 };
  let bad = 0, n = 0, tasks = 0, lessons = 0, wide = 0;
  const lang = C.lang, fail = (w, m) => { bad++; out.push('FAIL ' + w + ': ' + m); };
  const pr = t => lang === 'py' || lang === 'lua' ? 'print(' + JSON.stringify(t) + ')' : 'console.log(' + JSON.stringify(t) + ');', PRINTS = lang === 'py' || lang === 'lua' ? /print/ : /console\.log/;
  const prose = (w, t, f) => { if (typeof t !== 'string') return; const o = t.replace(/`[^`]*`/g, 'x'); if (/["']/.test(o)) fail(w, f + ' has a straight quote: ' + o.slice(Math.max(0, o.search(/["']/) - 25), o.search(/["']/) + 15)); if (/[—–]/.test(t)) fail(w, f + ' has a long dash'); if ((t.match(/`/g) || []).length % 2) fail(w, f + ' has an unpaired backtick'); };
  const run = (code, o) => window.__loop.run(lang, code, o || {});
  const check = (s, code) => CORE.checkCode(lang, s, code, null, (x, o) => window.__loop.run(lang, x, s.setup ? Object.assign({ setup: s.setup }, o) : o));
  const say = r => r.ok ? 'ok' : r.kind === 'err' ? 'error: ' + String(r.res.err).slice(0, 120) : r.kind === 'out' ? 'output was [' + String(r.got).replace(/\n/g, ' / ').slice(0, 120) + ']' : r.kind === 'vary' ? 'with ' + r.name + ' = ' + r.val + ' got [' + String(r.got).replace(/\n/g, ' / ').slice(0, 80) + ']' : r.kind + ': ' + (r.msg || '');
  const seen = {};
  for (const u of C.units) for (const l of u.lessons) {
    const sh = show !== null && l.id.indexOf(show) === 0; if (sh) out.push('', '══ ' + l.id + ' ' + l.title);
    lessons++; let prev = null;
    if (seen[l.id]) fail(l.id, 'this id is used twice'); seen[l.id] = 1;
    prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
    if (l.build && !/^Build: /.test(l.title)) fail(l.id, 'a build should be titled Build: …');
    for (let i = 0; i < l.steps.length; i++) {
      const s = l.steps[i], w = l.id + ' #' + (i + 1) + ' ' + s.t; n++;
      ['h', 'md', 'q', 'why', 'hint', 'nudge'].forEach(f => prose(w, s[f], f)); if (s.opts && s.t !== 'blank' && !s.mono) s.opts.forEach(o => prose(w, o, 'option'));
      (s.must || []).concat(s.mustNot || []).forEach(m => prose(w, m[1], 'a must message'));
      [s.code, s.sol, s.starter].forEach(src => { if (typeof src === 'string') src.split('\n').forEach(line => { if (line.length > 46) { wide++; if (sh) out.push('   (wide line, ' + line.length + ') ' + line); } }); });
      if (s.t === 'learn' && !s.md) fail(w, 'a learn step with no text');
      if (s.t === 'learn' && s.code) {
        const r = await run(s.code, s.ins ? { inputs: s.ins } : {});
        if (sh) out.push('', '── #' + (i + 1) + ' ' + s.h, String(r.out || '').replace(/\n$/, '').split('\n').map(x => '   ' + x).join('\n') + (r.err ? '\n   [' + r.err + ']' : ''));
        if (r.err && !s.oops) fail(w, 'the example stops with an error: ' + String(r.err).slice(0, 160));
        if (!String(r.out || '').trim() && !s.oops) fail(w, 'the example prints nothing');
        if (s.oops && !r.err) fail(w, 'the example is marked oops, and is meant to stop with an error, but runs');
      }
      if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || new Set(s.opts).size !== s.opts.length || s.opts.length !== 4 || !s.why)) fail(w, 'bad choice');
      if (s.t === 'choice' && s.code && PRINTS.test(s.code) && /print/.test(s.q)) { const r = await run(s.code); const got = String(r.out || '').trim(); if (got !== String(s.opts[s.a]).trim()) fail(w, 'the right option is [' + s.opts[s.a] + '] and the code prints [' + got + ']'); }
      if (s.t === 'blank' && (s.code.split('___').length - 1 !== s.gaps.length || s.gaps.some(g => s.opts.indexOf(g) < 0) || !s.why)) fail(w, 'bad blank');
      if (s.t === 'code' || s.t === 'fix') {
        tasks++;
        if (!s.nudge || !s.hint) fail(w, 'no nudge or hint');
        let r = await check(s, s.sol); if (!r.ok) fail(w, 'model answer marked wrong: ' + say(r));
        const sr = await run(s.sol, s.ins ? { inputs: s.ins } : {}); if (sr.err) fail(w, 'the model answer stops with an error: ' + sr.err);
        if (String(sr.out || '').trim() !== String(s.expect || '').trim() && !s.expectRe) fail(w, 'the model answer prints [' + String(sr.out).trim().replace(/\n/g, ' / ') + '] and the goal says [' + String(s.expect).replace(/\n/g, ' / ') + ']');
        r = await check(s, s.starter || ''); if (r.ok) fail(w, 'the starter passes as it stands');
        if (sh) out.push('', '── #' + (i + 1) + ' task: ' + s.q, '   prints: ' + String(sr.out || '').trim().replace(/\n/g, ' / '), '   starter says: ' + say(r));
        r = await check(s, pr('zzz')); if (r.ok) fail(w, 'a wrong answer passes');
        r = await check(s, pr(String(s.expect || ''))); if (r.ok && !l.build) fail(w, 'printing the goal by hand passes');
        // the same cheat from someone who keeps the functions they were given: everything down to the last indented line, then the goal printed by hand
        const given = String(s.starter || '').split('\n'); let cut = -1; given.forEach((line, k) => { if (/^\s+\S/.test(line) || (lang !== 'py' && /^[}\]]/.test(line)) || (lang === 'lua' && /^end\b/.test(line))) cut = k; });
        if (cut >= 0) { r = await check(s, given.slice(0, cut + 1).join('\n') + '\n' + pr(String(s.expect || ''))); if (r.ok && !l.build) fail(w, 'keeping the starter\'s functions and printing the goal by hand passes'); }
        if (s.carry && prev !== null && s.starter.trim().indexOf(prev.trim()) !== 0) fail(w, 'a stage should start from the stage before');
        prev = s.sol;
      }
    }
    const last = l.steps[l.steps.length - 1];
    if (last.t !== 'code' && last.t !== 'fix' && last.t !== 'do') fail(l.id, 'the lesson should end on a task, or for a Now for real lesson a tick list');
  }
  out.push('', C.name + ': ' + lessons + ' lessons, ' + n + ' steps, ' + tasks + ' tasks, ' + bad + ' failures' + (wide ? ', ' + wide + ' lines over 46 characters' : ''));
  return { out: out, bad: bad };
}"""
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(900)
    if inject: pg.add_script_tag(content=open(inject, encoding='utf-8').read())
    r = pg.evaluate(JS, [course, show])
    print('\n'.join(r['out']))
    errs = [l for l in logs if 'Content Security Policy' not in l]
    if errs: print('console:', errs[:4])
    b.close()
sys.exit(1 if r['bad'] else 0)
