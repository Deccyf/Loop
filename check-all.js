/* Checks the shape of every step of every course, without a browser:  node check-all.js
   This is about structure, not about whether answers are right (the check-<course> scripts and walk.py do that):
   every kind of step has the parts the app reads, answers point at something that exists, ids are unique, no lesson ends on a teaching card, and no text has asterisks that would be shown as they are. */
const ctx = require('./course-files.js').load(__dirname);
let bad = 0, steps = 0, lessons = 0; const seen = {}, kinds = {};
const fail = (w, m) => { bad++; console.log('FAIL ' + w + ': ' + m); };
const str = v => typeof v === 'string' && v.trim().length > 0;
/* The marks the app turns into code and bold, taken from the app itself. Whatever asterisks are left in pairs would be seen by the learner. */
const MARKS = new RegExp(/const MARKS = \/(.*)\/g;/.exec(require('fs').readFileSync(__dirname + '/src/app/01-icons-helpers.js', 'utf8'))[1], 'g');
const prose = s => [s.h, s.q, s.md, s.why, s.hint, s.nudge].concat(s.mono ? [] : s.opts || [], s.items || [], (s.checks || []).map(c => c.text)).filter(x => typeof x === 'string');
for (const C of ctx.ALL) {
  ['id', 'lang', 'name'].forEach(k => { if (!str(C[k])) fail(C.id || '?', 'the course has no ' + k); });
  C.units.forEach(u => {
    if (!str(u.id) || !str(u.title)) fail(C.id, 'a unit has no id or title');
    if (seen[u.id]) fail(u.id, 'this unit id is used twice'); seen[u.id] = 1;
    if (!u.lessons || !u.lessons.length) fail(u.id, 'the unit has no lessons');
    (u.lessons || []).forEach(l => {
      lessons++;
      if (seen[l.id]) fail(l.id, 'this lesson id is used twice'); seen[l.id] = 1;
      if (!str(l.title) || !str(l.blurb)) fail(l.id, 'no title or blurb');
      if (!l.steps || !l.steps.length) { fail(l.id, 'no steps'); return; }
      const last = l.steps[l.steps.length - 1];
      if (last.t === 'learn') fail(l.id, 'ends on a teaching card, with nothing for the learner to do');
      l.steps.forEach((s, i) => {
        const w = l.id + ' #' + (i + 1) + ' ' + s.t; steps++; kinds[s.t] = (kinds[s.t] || 0) + 1;
        prose(s).forEach(t => { const left = /.{0,20}\*\*.{0,20}/.exec(t.replace(MARKS, '')); if (left) fail(w, 'asterisks that would be shown: ' + left[0]); });
        if (s.t === 'learn') { if (!str(s.h) || !str(s.md)) fail(w, 'no heading or text'); if (s.fig && !(ctx.LOOP_FIGS || {})[s.fig]) fail(w, 'names a diagram that does not exist: ' + s.fig); }
        else if (s.t === 'choice') {
          if (!str(s.q)) fail(w, 'no question');
          if (!Array.isArray(s.opts) || s.opts.length < 2) fail(w, 'fewer than two options');
          else { if (!(s.a >= 0 && s.a < s.opts.length)) fail(w, 'the answer is not one of the options'); if (new Set(s.opts.map(o => String(o).trim())).size !== s.opts.length) fail(w, 'two options are the same'); if (!s.opts.every(str)) fail(w, 'an option is empty'); }
          if (!str(s.why)) fail(w, 'no explanation');
        } else if (s.t === 'blank') {
          const n = (String(s.code || '').match(/___/g) || []).length;
          if (!n) fail(w, 'no gap in the code');
          if (!Array.isArray(s.gaps) || s.gaps.length !== n) fail(w, n + ' gaps in the code but ' + (s.gaps || []).length + ' answers');
          else if (!Array.isArray(s.opts) || !s.gaps.every(g => s.opts.indexOf(g) >= 0)) fail(w, 'an answer is missing from the options');
          // an option may appear twice only when two gaps take the same answer
          if (Array.isArray(s.opts) && Array.isArray(s.gaps) && s.opts.some(o => s.opts.filter(x => x === o).length > Math.max(1, s.gaps.filter(g => g === o).length))) fail(w, 'two options are the same');
          if (!str(s.why)) fail(w, 'no explanation');
        } else if (s.t === 'order') {
          if (!Array.isArray(s.lines) || s.lines.length < 2) fail(w, 'fewer than two lines to put in order');
          if (!str(s.why)) fail(w, 'no explanation');
        } else if (s.t === 'spot') {
          const n = String(s.code || '').split('\n').length;
          if (!(s.a >= 1 && s.a <= n)) fail(w, 'the answer is not a line of the code');
          if (!str(s.q) || !str(s.why)) fail(w, 'no question or explanation');
        } else if (s.t === 'type') {
          if (!str(s.q)) fail(w, 'no question'); if (!Array.isArray(s.answers) || !s.answers.length || !s.answers.every(str)) fail(w, 'no accepted answers');
        } else if (s.t === 'code' || s.t === 'fix') {
          if (!str(s.q)) fail(w, 'no question');
          if (!str(s.sol)) fail(w, 'no model answer');
          if (!str(s.hint)) fail(w, 'no hint');
          if (s.t === 'fix' && !str(s.starter)) fail(w, 'a fix with nothing to fix');
          if (str(s.starter) && s.starter.trim() === String(s.sol).trim()) fail(w, 'the starter is already the model answer');
          ['must', 'mustNot'].forEach(k => (s[k] || []).forEach(m => { if (!Array.isArray(m) || Object.prototype.toString.call(m[0]) !== '[object RegExp]' || !str(m[1])) fail(w, 'a ' + k + ' rule is not [pattern, message]'); }));
if (s.vary && C.lang !== 'xl') {                                   // Excel's vary is a list of other sheets, which check-xl.js looks at
            if (!str(s.vary.name) || !Array.isArray(s.vary.cases) || !s.vary.cases.length) fail(w, 'vary has no name or no cases');
            else if (!new RegExp('^\\s*(?:const |let |var |local )?' + s.vary.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?::[^=\\n]*)?=', 'm').test(String(s.sol))) fail(w, 'vary changes ' + s.vary.name + ', which the model answer never sets on a line of its own');
          }
        } else if (s.t === 'do') {
          if (!str(s.h) && !str(s.q)) fail(w, 'nothing to do');
        } else if (s.t === 'open') {
          if (!str(s.sol)) fail(w, 'no model answer');
        } else fail(w, 'an unknown kind of step');
      });
    });
  });
}
const P = ctx.LOOP_PROJECT || {}, R = ctx.LOOP_REAL || {};
for (const C of ctx.ALL) {
  const st = (P[C.id] || {}).stages || [];
  if (st.length !== C.units.length || st.some((x, i) => x.unit !== C.units[i].id)) fail(C.id, 'the running project does not have one stage for each unit, in order');
  C.units.forEach((u, i) => { if ((i >= 4) !== !!R[u.id]) fail(u.id, i >= 4 ? 'no Try it for real card' : 'a Try it for real card in Level 1'); });
}
Object.keys(ctx.LOOP_FIGMAP || {}).forEach(k => { if (!seen[k.split('#')[0]]) fail(k, 'a diagram is pinned to a lesson that does not exist'); if (!(ctx.LOOP_FIGS || {})[ctx.LOOP_FIGMAP[k]]) fail(k, 'pinned to a diagram that does not exist'); });
console.log('every step: ' + ctx.ALL.length + ' courses, ' + lessons + ' lessons, ' + steps + ' steps (' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join(', ') + '), ' + bad + ' failures');
process.exit(bad ? 1 : 0);
