/* Checks every step of the courses that run on the built-in simulators (terminal courses and PC hardware), without a browser.
   node check-new.js                 everything
   node check-new.js --show lx1l1    also print what each example in that lesson shows (prefix match)
   Other courses run on engines that need a browser: use walk.py for those. */
const fs = require('fs'), vm = require('vm');
const ctx = { console, window: {} }; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), ctx, { filename: f });
// every course as the app loads it, so that lessons added by ext-*.js files can be checked too
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].concat(require('./course-files.js')(__dirname)).forEach(load);
const GIT = vm.runInContext('CORE.git', ctx), ALLC = vm.runInContext('COURSES', ctx);
const SH = ctx.LOOP_SH, PC = ctx.LOOP_PC, FIGS = ctx.LOOP_FIGS;
const courses = ['COURSE_LINUX', 'COURSE_NET', 'COURSE_SEC', 'COURSE_PC'].map(n => ctx[n]).filter(Boolean);
const showAt = process.argv.indexOf('--show'), SHOW = showAt > 0 ? process.argv[showAt + 1] || '' : null;
const isSh = l => l === 'sh' || l === 'net' || l === 'sec';
let bad = 0, warn = 0, steps = 0, tasks = 0; const ids = {}, notes = [];
const fail = (where, msg) => { bad++; console.log('FAIL ' + where + ': ' + msg); };
const note = (where, msg) => { warn++; notes.push('note ' + where + ': ' + msg); };

/* prose: curly quotes outside code, British spelling, no long dashes */
const US = /\b(color|colors|behavior|center|centered|organize|organized|recognize|recognized|favorite|program(?:me)?d\b(?!)|license (?:it|the)|analyze|defense|gray|canceled|labeled|modeling|traveling|fulfill|catalog\b|customize|minimize|maximize|optimize|summarize|initialize|prioritize|authorize|authorization|unauthorized)\b/i;
function prose(where, text, field) {
  if (typeof text !== 'string') return;
  const out = text.replace(/`[^`]*`/g, 'x');
  if (/["']/.test(out)) fail(where, field + ' has a straight quote outside code: ' + out.slice(Math.max(0, out.search(/["']/) - 30), out.search(/["']/) + 20));
  if (/[—–]/.test(text)) fail(where, field + ' has a long dash');
  if (/ {2,}/.test(out.replace(/\n/g, ' ')) && !/\n/.test(text)) fail(where, field + ' has a double space');
  const m = US.exec(out); if (m) fail(where, field + ' uses US spelling: ' + m[0]);
  if ((text.match(/`/g) || []).length % 2) fail(where, field + ' has an unpaired backtick');
}
const tidy = t => String(t).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();
/* An open-ended project's checklist, worked out here for the engines that run without a browser. null = needs a browser. */
function openEval(lang, s, code) {
  const src = code.replace(/#[^\n]*/g, '');
  return s.checks.map(c => {
    let ok = true;
    try {
      if (c.re) ok = [].concat(c.re).every(x => x.test(src));
      if (ok && c.not) ok = ![].concat(c.not).some(x => x.test(src));
      if (ok && c.probe !== undefined) {
        if (!isSh(lang) && lang !== 'git') return null;
        const sim = (lang === 'git' ? GIT.run(code, { setup: s.setup }) : SH.run(code, { world: lang, setup: s.setup })).sim;
        const got = tidy(c.probe.split('\n').map(l => sim.exec(l)).join('\n'));
        ok = typeof c.want === 'string' ? got === c.want : c.want.test(got);
      }
      if (ok && c.rules) ok = PC.check({ rules: c.rules }, code).ok;
      if (ok && (c.out || c.lines || c.dom)) return null;
    } catch (e) { ok = false; }
    return ok;
  });
}
function openStep(lang, s, w) {
  if (!s.q || !s.md || !Array.isArray(s.checks) || s.checks.length < 3 || !s.sol || !s.why) return fail(w, 'needs q, md, three or more checks, sol and why');
  if (typeof s.starter !== 'string') fail(w, 'needs a starter, even an empty one');
  s.checks.forEach((c, k) => { prose(w, c.text, 'check ' + (k + 1)); prose(w, c.tip, 'tip ' + (k + 1)); if (!c.tip) fail(w, 'check ' + (k + 1) + ' needs a tip'); if (c.probe !== undefined && c.want === undefined) fail(w, 'check ' + (k + 1) + ' has a probe and no want'); });
  const good = openEval(lang, s, s.sol), here = good.every(x => x !== null);
  good.forEach((ok, k) => { if (ok === false) fail(w, 'the model answer fails check ' + (k + 1) + ': ' + s.checks[k].text); });
  if (here) { [s.starter, isSh(lang) ? 'echo hello' : lang === 'git' ? 'git init' : 'cpu: am4-6'].forEach(code => { if (code.trim() && openEval(lang, s, code).every(Boolean)) fail(w, 'an unfinished answer passes every check'); }); }
  return here;
}
const run = (lang, code, setup) => lang === 'pc' ? PC.run(code) : SH.run(code, { world: lang, setup: setup });
const check = (lang, s, code) => lang === 'pc' ? PC.check(s, code) : SH.check(s, code, lang);

courses.forEach(c => {
  const lang = c.lang;
  if (c.units.length % 4) note(c.id, c.units.length + ' units: levels are four units each');
  prose(c.id, c.says, 'says');
  c.units.forEach(u => {
    if (ids[u.id]) fail(u.id, 'duplicate unit id'); ids[u.id] = 1; prose(u.id, u.title, 'title');
    u.lessons.forEach(l => {
      if (ids[l.id]) fail(l.id, 'duplicate lesson id'); ids[l.id] = 1;
      prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
      if (!l.steps || l.steps.length < (l.open ? 2 : 4)) fail(l.id, 'too few steps');
      if (l.steps[0].t !== 'learn') fail(l.id, 'should open with a learn step');
      if (!/^(code|fix|open|do)$/.test(l.steps[l.steps.length - 1].t)) note(l.id, 'ends with a question, not a task');
      if (l.build && !l.open && l.steps.filter(s => s.t === 'code').length < 3) fail(l.id, 'a build lesson needs three stages');
      const show = SHOW !== null && l.id.indexOf(SHOW) === 0;
      if (show) console.log('\n══ ' + l.id + '  ' + l.title + ' ══');
      l.steps.forEach((s, i) => {
        const w = l.id + ' #' + (i + 1) + ' ' + s.t; steps++;
        ['h', 'md', 'q', 'why', 'hint', 'goalNote'].forEach(f => prose(w, s[f], f));
        if (s.fig && !FIGS[s.fig]) fail(w, 'no figure called ' + s.fig);
        try {
          if (s.t === 'learn') {
            if (!s.h || !s.md) fail(w, 'needs h and md');
            if (s.md && s.md.length > 620) note(w, 'long text (' + s.md.length + ' characters)');
            if (s.code && !s.norun) {
              const r = run(lang, s.code, s.setup);
              if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + (r.err ? '   [ends with an error]' : '') + '\n' + r.screen);
              if (!r.screen) fail(w, 'the example shows nothing');
              if (r.err && !s.oops) note(w, 'example ends with an error: ' + String(r.err).split('\n')[0]);
              // a command the practice machine doesn't have must never reach a learner by accident: say oops: true where it is the point of the example
              if (!s.oops && isSh(lang) && /: command not found$/m.test(r.screen)) fail(w, 'the example runs a command the practice machine does not have: ' + /^(.*): command not found$/m.exec(r.screen)[1]);
              if (r.screen.split('\n').some(x => x.length > 78)) note(w, 'example has a line over 78 characters');
            } else if (show) console.log('\n── #' + (i + 1) + ' ' + s.h + '   [no example]');
          } else if (s.t === 'choice') {
            if (!Array.isArray(s.opts) || s.opts.length < 3 || s.opts.length > 4) fail(w, 'needs three or four options');
            if (!(s.a >= 0 && s.a < s.opts.length)) fail(w, 'answer out of range');
            if (new Set(s.opts).size !== s.opts.length) fail(w, 'repeated option');
            if (!s.mono) s.opts.forEach(o => prose(w, o, 'option'));
            if (!s.why) fail(w, 'needs why');
            const len = s.opts.map(o => o.length), right = len[s.a], others = len.filter((x, k) => k !== s.a);
            if (right > 2.2 * Math.max.apply(null, others) && right > 40) note(w, 'the right answer is much longer than the others');
          } else if (s.t === 'blank') {
            const n = s.code.split('___').length - 1;
            if (n !== s.gaps.length) fail(w, n + ' gaps in the code, ' + s.gaps.length + ' answers');
            s.gaps.forEach(g => { if (s.opts.indexOf(g) < 0) fail(w, 'answer ' + g + ' is not among the options'); });
            if (new Set(s.opts).size !== s.opts.length) fail(w, 'repeated option');
            if (!s.why) fail(w, 'needs why');
          } else if (s.t === 'order') {
            if (!Array.isArray(s.lines) || s.lines.length < 3) fail(w, 'needs three or more pieces');
            if (new Set(s.lines.concat(s.extra || [])).size !== s.lines.length + (s.extra || []).length) fail(w, 'repeated piece');
            if (lang !== 'pc' && !s.norun) {
              const r = run(lang, s.inline ? s.lines.join('') : s.lines.join('\n'), s.setup || l.setup);
              if (r.err) note(w, 'in order, the pieces end with an error: ' + String(r.err).split('\n')[0]);
              if (show) console.log('\n── #' + (i + 1) + ' order\n' + r.screen);
            }
            if (!s.why) fail(w, 'needs why');
          } else if (s.t === 'spot') {
            const n = s.code.split('\n').length;
            if (!(s.a >= 1 && s.a <= n)) fail(w, 'answer line out of range');
            if (!s.why) fail(w, 'needs why');
          } else if (s.t === 'type') {
            if (!Array.isArray(s.answers) || !s.answers.length) fail(w, 'needs answers');
            if (!s.why) fail(w, 'needs why');
          } else if (s.t === 'code' || s.t === 'fix') {
            tasks++;
            if (!s.sol || !s.hint) fail(w, 'needs sol and hint');
            if (typeof s.starter !== 'string') fail(w, 'needs a starter, even an empty one');
            let r = check(lang, s, s.sol);
            if (!r.ok) fail(w, 'the model answer is marked wrong: ' + (r.msg || r.kind + ' want[' + r.want + '] got[' + r.got + ']'));
            if (s.starter.trim() && s.starter.trim() !== s.sol.trim()) { r = check(lang, s, s.starter); if (r.ok) fail(w, 'the starter already passes'); }
            if (!s.starter.trim()) { r = check(lang, s, ''); if (r.ok) fail(w, 'an empty answer passes'); }
            r = check(lang, s, lang === 'pc' ? 'cpu: am4-6' : 'echo hello'); if (r.ok) fail(w, 'a wrong answer passes');
            if (isSh(lang)) {
              const sr = SH.run(s.sol, { world: lang, setup: s.setup });
              if (sr.err && !s.oops) note(w, 'the model answer ends with an error: ' + String(sr.err).split('\n')[0]);
              if (!s.oops && /: command not found$/m.test(sr.screen + '\n' + (s.verify ? sr.sim.exec(s.verify) : ''))) fail(w, 'the model answer or its check runs a command the practice machine does not have');
              const goal = SH.goal(s, lang);
              if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n' + sr.screen + (goal ? '\n   [goal box]\n' + goal : '\n   [judged on where things end up]'));
              if (goal && !s.verify) {
                const typed = "printf '" + goal.replace(/\\/g, '\\\\').replace(/'/g, '').replace(/%/g, '%%').replace(/\n/g, '\\n') + "\\n'";
                r = check(lang, s, typed);
                if (r.ok) (s.alt ? fail : note)(w, 'typing the expected output in passes');
              }
              // the hint's commands, when it spells them out, should be the model answer's
              (s.hint.match(/`[^`]+`/g) || []).forEach(h => { const cmd = h.slice(1, -1).split(/\s+/)[0]; if (/^[a-z0-9./]+$/.test(cmd) && cmd.length > 1 && SH.commands().indexOf(cmd.replace(/^\.\//, '')) < 0 && !/^(sudo|if|then|else|elif|fi|for|do|done|while|\.\/|~|\/)/.test(cmd) && !/[./]/.test(cmd) && !/^\d+$/.test(cmd)) note(w, 'hint mentions `' + cmd + '`, which is not a command here'); });
            } else {
              const pr = PC.run(s.sol);
              if (show) console.log('\n── #' + (i + 1) + ' task: ' + s.q + '\n' + pr.screen);
            }
          } else if (s.t === 'do') {
            if (!s.h || !s.md || !Array.isArray(s.items) || !s.items.length) fail(w, 'needs h, md and items');
            s.items.forEach(x => prose(w, x, 'item'));
          } else if (s.t === 'open') {
            tasks++; openStep(lang, s, w);
            if (show) console.log('\n── #' + (i + 1) + ' open project: ' + s.q + '\n' + run(lang, s.sol, s.setup).screen);
          } else fail(w, 'unknown step type');
        } catch (e) { fail(w, 'threw: ' + e.message); }
      });
    });
  });
});
// lessons added to the older courses: open-ended projects and "now for real" lessons
let extra = 0, browser = 0;
const LEVEL2 = ['tsql', 'excel', 'react', 'next', 'cf'];     // second levels written for courses whose engines only run in a browser
ALLC.filter(c => courses.indexOf(c) < 0).forEach(c => c.units.forEach((u, ui) => u.lessons.forEach(l => {
  const l2 = ui >= 4 && LEVEL2.indexOf(c.id) >= 0 && !l.open;      // an open project at the end of Level 2 is checked like the other open projects
  if (!l.open && !/lr$/.test(l.id) && !l2 && !l.hard) return;       // bug hunts and tidy-ups in any course get the wording checks too
  extra++; prose(l.id, l.title, 'title'); prose(l.id, l.blurb, 'blurb');
  if (l.open && ui >= 4) { if (ids[l.id]) fail(l.id, 'duplicate lesson id'); ids[l.id] = 1; }
  if (l.hard) { if (!l2) { if (ids[l.id]) fail(l.id, 'duplicate lesson id'); ids[l.id] = 1; } if (l.steps[0].t !== 'learn') fail(l.id, 'should open with a learn step'); if (!l.steps.some(x => x.long)) fail(l.id, 'a hard lesson needs a long task'); l.steps.forEach((x, i) => { if (x.t === 'choice' && x.opts) { const L = x.opts.map(o => o.length), mx = Math.max(...L.filter((v, k) => k !== x.a)); if (L[x.a] > mx * 1.6 && L[x.a] > 40) note(l.id + ' #' + (i + 1), 'the right answer is much longer than the others'); } }); }
  if (l2) {
    if (ids[l.id]) fail(l.id, 'duplicate lesson id'); ids[l.id] = 1;
    if (l.steps.length < 4) fail(l.id, 'too few steps');
    if (l.steps[0].t !== 'learn') fail(l.id, 'should open with a learn step');
    if (!/^(code|fix|open|do)$/.test(l.steps[l.steps.length - 1].t)) note(l.id, 'ends with a question, not a task');
    if (l.build && l.steps.filter(s => s.t === 'code').length < 3) fail(l.id, 'a build lesson needs three stages');
  }
  l.steps.forEach((s, i) => {
    const w = l.id + ' #' + (i + 1) + ' ' + s.t; steps++;
    ['h', 'md', 'q', 'why', 'hint', 'goalNote'].forEach(f => prose(w, s[f], f));
    if (s.opts && !s.mono && s.t !== 'blank') s.opts.forEach(o => prose(w, o, 'option'));      // a blank's options are pieces of code
    if (s.t === 'choice' && (!(s.a >= 0 && s.a < s.opts.length) || !s.why)) fail(w, 'bad choice');
    if (l2) {
      if (s.t === 'learn' && (!s.h || !s.md)) fail(w, 'needs h and md');
      if (s.t === 'learn' && s.md && s.md.length > 620) note(w, 'long text (' + s.md.length + ' characters)');
      if (s.t === 'choice') { if (s.opts.length < 3 || s.opts.length > 4) fail(w, 'needs three or four options'); if (new Set(s.opts).size !== s.opts.length) fail(w, 'repeated option'); if (s.a !== 0) note(w, 'the right answer is not first'); const L = s.opts.map(o => o.length), mx = Math.max(...L.filter((x, k) => k !== s.a)); if (L[s.a] > mx * 1.6 && L[s.a] > 40) note(w, 'the right answer is much longer than the others'); }
      if (s.t === 'blank') { if (!s.code || s.code.indexOf('___') < 0 || !s.gaps || !s.opts || s.opts.indexOf(s.gaps[0]) < 0 || !s.why) fail(w, 'bad blank'); }
      if (s.t === 'spot') { if (!s.code || !(s.a >= 1 && s.a <= s.code.split('\n').length) || !s.why) fail(w, 'bad spot'); }
      if (s.t === 'type') { if (!Array.isArray(s.answers) || !s.answers.length || !s.why) fail(w, 'bad type step'); }
      if (s.t === 'order') { if (!Array.isArray(s.lines) || s.lines.length < 3 || !s.why) fail(w, 'bad order step'); }
      if (c.lang === 'xl') {                              // the spreadsheet engine runs here, so its examples and tasks are tried for real
        const X = vm.runInContext('CORE.xl', ctx);
        if (s.t === 'learn' && s.code) { const sc = X.script(s.code), cells = X.build(s.sheet, null, s.names); Object.keys(sc.cells).forEach(k => { cells[k] = sc.cells[k]; }); const ev = X.evaluate(cells); if (SHOW !== null && l.id.indexOf(SHOW) === 0) console.log('── ' + w + ' ' + s.h + '\n   ' + sc.order.concat(ev.spilled).map(k => k + ' = ' + ev.vals[k]).join('   ')); sc.order.forEach(k => { if (ev.kinds[k] === 'e' && !/go wrong|in the way|nothing matches|Every error|Errors travel/i.test(s.h)) note(w, 'example shows ' + ev.vals[k] + ' in ' + k); if (ev.vals[k] === '' && String(sc.cells[k]).indexOf('""') < 0 && !/PIVOTBY/i.test(sc.cells[k])) fail(w, 'example shows nothing in ' + k); /* PIVOTBY leaves its own top-left cell blank, as in Excel */ }); }
        if (s.t === 'code' || s.t === 'fix') {
          const good = X.check(s, s.sol); if (!good.ok) fail(w, 'the model answer is marked wrong: ' + good.msg);
          if (X.check(s, s.starter || '=').ok) fail(w, 'the starter passes');
          const ev = X.evaluate(X.place(s, s.sol)), t = (s.fill || [s.cell]).concat(s.also || []); const shown = t.map(k => ev.vals[k]);
          if (SHOW !== null && l.id.indexOf(SHOW) === 0) console.log('── ' + w + '\n   ' + t.map((k, i) => k + ' = ' + shown[i]).join('   '));
          if (shown.some(v => /^#/.test(v || '')) && !/No calls/.test(s.sol)) fail(w, 'the model answer shows an error');
          if (X.check(s, '="' + (shown[0] || 'x') + '"').ok || (/^-?[\d.]+$/.test(shown[0] || '') && X.check(s, '=' + shown[0]).ok)) note(w, 'typing the first answer in passes');
        }
      }
      if (s.t === 'code' || s.t === 'fix') { tasks++; if (!s.q || !s.hint || (!s.sol && !s.rules)) fail(w, 'a task needs q, hint and sol'); if (s.t === 'fix' && !s.starter) fail(w, 'a fix needs a starter'); if (s.starter && s.sol && s.starter.trim() === s.sol.trim()) fail(w, 'the starter is already the answer'); }
    }
    if (s.t === 'do') { if (!s.h || !s.md || !Array.isArray(s.items) || !s.items.length) fail(w, 'needs h, md and items'); s.items.forEach(x => prose(w, x, 'item')); }
    if (s.t === 'open') { tasks++; if (!openStep(c.lang, s, w)) browser++; }
  });
})));
if (extra) console.log(extra + ' added lessons in the older courses checked for wording; ' + browser + ' of their projects can only be run in a browser (walk.py)');
/* The first step of help. Every task in every course should have one: a nudge of its own, a written nudge (ext-zznudge.js),
   or a teaching card of its own lesson to read again (ext-zzback.js, which gen_back.js writes on every build). */
(function () {
  const NUDGE = ctx.LOOP_NUDGE || {}, BACK = ctx.LOOP_BACK || {}, every = ALLC.concat(courses), seen = {}, used = {};
  let all = 0, own = 0, written = 0, card = 0;
  every.forEach(c => c.units.forEach(u => u.lessons.forEach(l => {
    if (seen[l.id]) return; seen[l.id] = 1;
    l.steps.forEach((x, i) => {
      const key = l.id + '#' + (i + 1), b = (BACK[l.id] || {})[i];
      if (x.nudge) prose(key, x.nudge, 'nudge');
      if (x.t !== 'code' && x.t !== 'fix') { if (NUDGE[key]) fail(key, 'has a written nudge, and is not a task'); if (b !== undefined) fail(key, 'points at a card, and is not a task'); return; }
      all++;
      if (NUDGE[key]) {
        used[key] = 1; written++; prose(key, NUDGE[key], 'written nudge');
        if (NUDGE[key].length > 190) fail(key, 'the written nudge is too long (' + NUDGE[key].length + ' characters)');
        if (x.hint && NUDGE[key].trim() === x.hint.trim()) fail(key, 'the written nudge repeats the hint');
        if (x.nudge) fail(key, 'has a nudge in the lesson and a written one');
      }
      if (b !== undefined) { card++; if (typeof b !== 'number' || b >= i || !l.steps[b] || l.steps[b].t !== 'learn') fail(key, 'points at step ' + (b + 1) + ', which is not a teaching card before it'); if (x.long) fail(key, 'a long task should not point at a card'); }
      if (x.nudge) own++;
      if (!x.nudge && !NUDGE[key] && b === undefined) fail(key, 'has no first step of help: write a nudge for it in ext-zznudge.js');
    });
  })));
  Object.keys(NUDGE).forEach(k => { if (!used[k]) fail(k, 'a written nudge for a task that does not exist'); });
  console.log('first step of help: ' + all + ' tasks · ' + own + ' with a nudge in the lesson · ' + written + ' with a written nudge · ' + card + ' with a card to read again (some have both)');
})();
/* Diagrams: each placement in ext-zzfigs.js has to land on a teaching card and name a picture that exists; every picture has to be used,
   and to have words for a screen reader and a caption in the house style. */
(function () {
  const MAP = ctx.LOOP_FIGMAP || {}, every = ALLC.concat(courses), by = {}, used = {};
  every.forEach(c => c.units.forEach(u => u.lessons.forEach(l => { by[l.id] = l; l.steps.forEach(x => { if (x.fig) { used[x.fig] = 1; if (!FIGS[x.fig]) fail(l.id, 'names a picture that does not exist: ' + x.fig); } }); })));
  Object.keys(MAP).forEach(k => { const p = k.split('#'), l = by[p[0]], x = l && l.steps[p[1] - 1]; if (!x || x.t !== 'learn') fail(k, 'a picture is placed on something that is not a teaching card'); else if (x.fig !== MAP[k]) fail(k, 'already had the picture ' + x.fig + ', so ' + MAP[k] + ' was not placed'); });
  Object.keys(FIGS).forEach(id => { const f = FIGS[id]; if (!used[id]) note('picture ' + id, 'is not used by any step'); if (!f.alt || f.alt.length < 40) fail('picture ' + id, 'needs a description for screen readers'); if (!f.cap) fail('picture ' + id, 'needs a caption');
    [f.alt, f.cap].forEach(t => { if (/["']/.test(t || '')) fail('picture ' + id, 'has a straight quote in its words'); if (/[—–]/.test(t || '')) fail('picture ' + id, 'has a long dash in its words'); }); });
  console.log('pictures: ' + Object.keys(FIGS).length + ' drawn · ' + Object.keys(MAP).length + ' placed by ext-zzfigs.js · ' + Object.keys(by).reduce((n, id) => n + by[id].steps.filter(x => x.fig).length, 0) + ' steps with one');
})();
const n = courses.reduce((a, c) => a + c.units.reduce((b, u) => b + u.lessons.length, 0), 0);
if (SHOW === null) notes.forEach(x => console.log(x));
console.log('\n' + courses.map(c => c.id + ' ' + c.units.reduce((b, u) => b + u.lessons.length, 0)).join(', ') + ' · ' + n + ' lessons, ' + steps + ' steps, ' + tasks + ' tasks · ' + bad + ' failures, ' + warn + ' notes');
process.exit(bad ? 1 : 0);
