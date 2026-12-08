/* Checks what Blink says in each course (ext-zzblink.js): every course has every kind of line, and each line keeps to the house rules. */
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/ext-zzblink.js', 'utf8') + '\nthis.B = LOOP_BLINK;', ctx);
const B = ctx.B;
const ids = [];
require('./course-files.js').COURSES.forEach(f => {
  const src = fs.readFileSync(__dirname + '/' + f, 'utf8'), re = /var COURSE_\w+ = \{\s*id: '(\w+)'/g; let m;
  while ((m = re.exec(src))) ids.push(m[1]);
});
const need = { early: 2, go: 6, far: 3, win: 3, miss: 3 }, seen = {}; let bad = 0, n = 0;
const no = (id, k, t, why) => { bad++; console.log('  ' + id + '.' + k + ': ' + why + '  ->  ' + t); };
const line = (id, k, t) => {
  n++;
  if (typeof t !== 'string' || !t.trim()) return no(id, k, t, 'not a line');
  if (/["'`]/.test(t)) no(id, k, t, 'a straight quote or a code mark');
  if (/[–—]| - /.test(t)) no(id, k, t, 'a dash');
  if (/!/.test(t)) no(id, k, t, 'an exclamation mark');
  if (!/[.]$/.test(t)) no(id, k, t, 'should end with a full stop');
  if (t.length > (k === 'win' ? 80 : 105)) no(id, k, t, 'too long (' + t.length + ')');
  if (/\b(color|favorite|organi[zs]e|program(?:me)?d|center|behavior|analyze|gotten|math\b)/i.test(t)) no(id, k, t, 'check the spelling');
  if (/streak|XP\b/.test(t)) no(id, k, t, 'leave the streak and XP to the other messages');
  if (seen[t]) no(id, k, t, 'also said in ' + seen[t]); else seen[t] = id;
};
ids.forEach(id => {
  const b = B[id];
  if (!b) { bad++; console.log('  ' + id + ': Blink has nothing to say'); return; }
  line(id, 'first', b.first);
  Object.keys(need).forEach(k => { if (!Array.isArray(b[k]) || b[k].length < need[k]) no(id, k, '', 'needs at least ' + need[k]); else b[k].forEach(t => line(id, k, t)); });
});
Object.keys(B).forEach(id => { if (ids.indexOf(id) < 0) { bad++; console.log('  ' + id + ': no such course'); } });
console.log('blink: ' + ids.length + ' courses, ' + n + ' lines, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
