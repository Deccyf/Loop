/* Works out, for every ordinary code task, which teaching card it leans on, so that the first step of help can say
   "this uses what you met in ‘…’" and offer the card to read again. Writes ext-zzback.js, which the build runs for itself.
     node gen_back.js            writes the file and prints a summary
     node gen_back.js --table [course]   prints every task with the card chosen for it, for review
     node cards.js courseId…             after a build, lists each lesson's cards beside the choices, which is the easier way to review them
   A task that has a nudge of its own, or is a long task, is left alone. back-overrides.json corrects the choices the matching gets wrong:
   "lessonId#step": "lessonId#step" (both counted from 1) points somewhere else, and null means no card fits.
   The stages of builds, bridge lessons and projects are left out: they get a written nudge, in ext-zznudge.js. */
const fs = require('fs');
const ctx = require('./course-files.js').load(__dirname, { skip: 'ext-zzback.js' });
const OVERRIDE = {};
try { Object.assign(OVERRIDE, JSON.parse(fs.readFileSync(__dirname + '/back-overrides.json', 'utf8'))); } catch (e) { }

const STOP = new Set(['S']);
function tokens(code, lang) {
  let s = String(code || '');
  if (lang === 'html') s = s.replace(/>[^<]*</g, '> <');                                   // the words on a page aren't the lesson
  s = s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => /^['"][-\w.*%$@#\/ ]{0,3}['"]$/.test(m) ? m : ' S ');   // what's inside quotes is data
  if (lang !== 'sh' && lang !== 'net' && lang !== 'sec' && lang !== 'git') s = s.replace(/\b\d+(\.\d+)?\b/g, ' ');
  const out = [];
  const re = /[A-Za-z_@$#][\w$]*(?:-[A-Za-z]\w*)*|\s-{1,2}[A-Za-z][\w-]*|[-+*\/%=<>!&|^~?:.]{2,3}|[%$&|\[\]{}]/g; let m;
  while ((m = re.exec(s))) { let t = m[0].trim(); if (lang === 'sql' || lang === 'tsql' || lang === 'xl') t = t.toUpperCase(); if (t === 'S' || STOP.has(t.toLowerCase())) continue; out.push(t); }
  return out;
}
const mdCode = md => (String(md || '').match(/`[^`]+`/g) || []).map(x => x.slice(1, -1)).join('\n');
const lines = s => String(s || '').split('\n').map(l => l.trim()).filter(Boolean);

const result = {}, table = []; let total = 0, linked = 0, none = 0, own = 0, skipped = 0;
for (const C of ctx.ALL) {
  const lang = C.lang, cards = [];                                  // every teaching card in the course, in order
  C.units.forEach((u, ui) => u.lessons.forEach(l => l.steps.forEach((s, si) => { if (s.t === 'learn') cards.push({ l, si, ui, tok: new Set(tokens((s.code || '') + '\n' + mdCode(s.md), lang)), hasCode: !!s.code, order: cards.length }); })));
  const df = {}; cards.forEach(c => c.tok.forEach(t => { df[t] = (df[t] || 0) + 1; }));
  const idf = t => Math.log(1 + cards.length / (1 + (df[t] || 0)));
  const seenLessons = [];
  C.units.forEach(u => u.lessons.forEach(l => {
    let prevSol = '';
    l.steps.forEach((s, si) => {
      if (s.t !== 'code' && s.t !== 'fix') return;
      total++;
      const key = l.id + '#' + (si + 1);
      const base = (s.carry || l.build) && prevSol ? prevSol : (s.starter || '');
      const fresh = (base.trim() ? lines(s.sol).filter(x => lines(base).indexOf(x) < 0).join('\n') : '') || s.sol;
      if (s.sol) prevSol = s.sol;
      if (s.nudge || s.long) { own++; return; }
      const want = new Set(tokens(fresh || s.sol || '', lang));
      const here = cards.filter(c => c.l === l && c.si < si);
      if (l.build || l.real || l.project || l.open) { skipped++; table.push([C.id, key, (s.q || '').slice(0, 70), '(build: written nudge)', '', (fresh || '').split('\n')[0].slice(0, 50)]); return; }
      const pool = here;
      let best = null, bestScore = 0;
      pool.forEach(c => {
        let sc = 0; want.forEach(t => { if (c.tok.has(t)) sc += idf(t); });
        if (!sc) return;
        // the card that covers most of what the task needs; an earlier card wins a near tie, as the lesson's main idea
        if (sc > bestScore * 1.08) { bestScore = sc; best = c; }
      });
      if (!best && here.length) { best = here.filter(c => c.hasCode)[0] || here[0]; }
      let pick = best ? [best.l.id, best.si] : null;
      if (key in OVERRIDE) { const o = OVERRIDE[key]; pick = o ? [o.split('#')[0], +o.split('#')[1] - 1] : null; }
      if (pick) {
        const tl = (() => { let L = null; C.units.forEach(u2 => u2.lessons.forEach(x => { if (x.id === pick[0]) L = x; })); return L; })();
        if (!tl || !tl.steps[pick[1]] || tl.steps[pick[1]].t !== 'learn') throw new Error('bad pointer for ' + key);
        (result[l.id] = result[l.id] || {})[si] = pick[0] === l.id ? pick[1] : pick; linked++;
        table.push([C.id, key, (s.q || '').slice(0, 70), (pick[0] === l.id ? '' : pick[0] + ' ' + tl.title + ' › ') + tl.steps[pick[1]].h, bestScore.toFixed(2), (fresh || '').split('\n')[0].slice(0, 50)]);
      } else { none++; table.push([C.id, key, (s.q || '').slice(0, 70), '(none)', '0', '']); }
    });
    seenLessons.push(l);
  }));
}
if (process.argv.indexOf('--table') >= 0) {
  const only = process.argv[process.argv.indexOf('--table') + 1];
  table.filter(r => !only || r[0] === only).forEach(r => console.log(r[1].padEnd(10) + ' ' + r[4].padStart(5) + '  ' + r[2].padEnd(70) + ' → ' + r[3] + (r[5] ? '   [' + r[5] + ']' : '')));
} else {
  fs.writeFileSync(__dirname + '/ext-zzback.js', '/* Written by gen_back.js: for each ordinary code task, the teaching card it leans on. { lessonId: { stepIndex: cardIndex | [lessonId, cardIndex] } } */\nvar LOOP_BACK = ' + JSON.stringify(result) + ';\n');
  console.log('tasks ' + total + ' · with a nudge of their own ' + own + ' · pointed at a card ' + linked + ' · left for a written nudge ' + skipped + ' · no card ' + none);
}
