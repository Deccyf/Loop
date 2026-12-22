/* Direct tests of logic.js: streaks, freezes, the daily goal, review dates and levels.
   No browser needed. Run:  node t_logic.js
   The clock is set to London so that the two days a year when the clocks change are tested too. */
process.env.TZ = 'Europe/London';
const L = require('./logic.js');
let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++; else { fail++; console.log('FAIL ' + name + '\n   got  ' + a + '\n   want ' + b); }
};
const at = (ymd, hm) => new Date(ymd + 'T' + (hm || '12:00') + ':00');
const on = (...keys) => { const o = {}; keys.forEach(k => { o[k] = 20; }); return o; };
const run = (from, n) => { const o = {}; let d = at(from); for (let i = 0; i < n; i++) { o[L.dkey(d)] = 10; d = L.addDays(d, 1); } return o; };

/* ── days ── */
eq('a day is named by the local date', L.dkey(at('2026-12-07', '23:59')), '2026-12-07');
eq('single figures get a nought', L.dkey(at('2027-01-05', '00:01')), '2027-01-05');
eq('one day on, over a year end', L.dkey(L.addDays(at('2026-12-31'), 1)), '2027-01-01');
eq('one day back, over a leap day', L.dkey(L.addDays(at('2028-03-01'), -1)), '2028-02-29');
eq('adding days leaves the date given alone', (() => { const d = at('2026-12-07'); L.addDays(d, 5); return L.dkey(d); })(), '2026-12-07');
eq('the day number is the same all day', L.dayNum(at('2026-12-07', '00:01')), L.dayNum(at('2026-12-07', '23:59')));
eq('the next day is one more', L.dayNum(at('2026-12-08', '00:01')) - L.dayNum(at('2026-12-07', '23:59')), 1);
eq('summer time: 00:30 still belongs to its own day', L.dayNum(at('2027-07-10', '00:30')) - L.dayNum(at('2027-07-09', '23:30')), 1);
// the clocks go forward on 28 March 2027 and back on 31 October 2027
['2027-03-27', '2027-03-28', '2027-03-29', '2027-10-30', '2027-10-31', '2027-11-01'].forEach(k => {
  eq('clock change: ' + k + ' is one day after the day before', L.dayNum(at(k, '00:10')) - L.dayNum(L.addDays(at(k, '00:10'), -1)), 1);
  eq('clock change: ' + k + ' late evening is the same day', L.dayNum(at(k, '23:50')), L.dayNum(at(k, '00:10')));
});
eq('a year of day numbers has no gaps or repeats', (() => { let d = at('2027-01-01', '00:05'), bad = 0; for (let i = 0; i < 366; i++) { const e = L.addDays(d, 1); if (L.dayNum(e) - L.dayNum(d) !== 1) bad++; d = e; } return bad; })(), 0);

/* ── streaks ── */
eq('no practice, no streak', L.streak({}, {}, at('2026-12-07')), 0);
eq('today only', L.streak(on('2026-12-07'), {}, at('2026-12-07')), 1);
eq('three days ending today', L.streak(run('2026-12-05', 3), {}, at('2026-12-07')), 3);
eq('yesterday’s streak is still alive this morning', L.streak(run('2026-12-04', 3), {}, at('2026-12-07', '07:00')), 3);
eq('and still alive at one minute to midnight', L.streak(run('2026-12-04', 3), {}, at('2026-12-07', '23:59')), 3);
eq('but gone the day after', L.streak(run('2026-12-04', 3), {}, at('2026-12-08', '00:01')), 0);
eq('a gap breaks it', L.streak(on('2026-12-03', '2026-12-04', '2026-12-06', '2026-12-07'), {}, at('2026-12-07')), 2);
eq('a frozen day bridges the gap without counting', L.streak(on('2026-12-03', '2026-12-04', '2026-12-06', '2026-12-07'), { '2026-12-05': 1 }, at('2026-12-07')), 4);
eq('two frozen days in a row bridge too', L.streak(on('2026-12-03', '2026-12-06'), { '2026-12-04': 1, '2026-12-05': 1 }, at('2026-12-06')), 2);
eq('a frozen yesterday keeps the streak alive today', L.streak(on('2026-12-04', '2026-12-05'), { '2026-12-06': 1 }, at('2026-12-07')), 2);
eq('a freeze with nothing before it is not a streak', L.streak({}, { '2026-12-06': 1 }, at('2026-12-07')), 0);
eq('over a month end', L.streak(run('2026-11-28', 6), {}, at('2026-12-03')), 6);
eq('over a year end', L.streak(run('2026-12-29', 5), {}, at('2027-01-02')), 5);
eq('over the spring clock change', L.streak(run('2027-03-25', 7), {}, at('2027-03-31')), 7);
eq('over the autumn clock change', L.streak(run('2027-10-28', 7), {}, at('2027-11-03')), 7);
eq('a long one', L.streak(run('2026-01-01', 365), {}, at('2026-12-31')), 365);
eq('a day with 0 XP saved is not practice', L.streak({ '2026-12-07': 0, '2026-12-06': 10 }, {}, at('2026-12-07')), 1);
eq('streakFrom counts back from the day given', L.streakFrom(run('2026-12-01', 7), {}, at('2026-12-04')), 4);

eq('best streak: none', L.bestStreak({}, {}), 0);
eq('best streak: the longer of two runs', L.bestStreak(Object.assign(run('2026-10-01', 4), run('2026-11-10', 9)), {}), 9);
eq('best streak: an old run beats today’s', L.bestStreak(Object.assign(run('2026-10-01', 12), run('2026-12-06', 2)), {}), 12);
eq('best streak: a frozen day joins two runs', L.bestStreak(on('2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06'), { '2026-12-03': 1 }), 5);
eq('best streak: without the freeze they stay apart', L.bestStreak(on('2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06'), {}), 3);
eq('best streak: over the clock change', L.bestStreak(run('2027-03-20', 14), {}), 14);
eq('best streak: over a year end', L.bestStreak(run('2026-12-20', 20), {}), 20);

eq('days away: never practised', L.daysAway({}, at('2026-12-07')), -1);
eq('days away: practised today', L.daysAway(on('2026-12-07'), at('2026-12-07')), 0);
eq('days away: yesterday', L.daysAway(on('2026-12-06'), at('2026-12-07')), 1);
eq('days away: a fortnight', L.daysAway(on('2026-11-23'), at('2026-12-07')), 14);
eq('days away: stops counting at 60', L.daysAway(on('2025-01-01'), at('2026-12-07')), 60);

/* the streak must agree with a second way of working it out, for many made-up histories */
(() => {
  let seed = 7, bad = 0, badBest = 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let t = 0; t < 400; t++) {
    const now = L.addDays(at('2027-03-01'), Math.floor(rnd() * 300)), days = {}, fz = {}, marks = [];
    for (let i = 0; i < 40; i++) { const r = rnd(), k = L.dkey(L.addDays(now, -i)); marks.push(r < 0.7 ? 'p' : r < 0.82 ? 'f' : '-'); if (marks[i] === 'p') days[k] = 5; if (marks[i] === 'f') fz[k] = 1; }
    let i = marks[0] === 'p' ? 0 : 1, n = 0;
    while (i < 40 && marks[i] !== '-') { if (marks[i] === 'p') n++; i++; }
    if (L.streak(days, fz, now) !== n) bad++;
    let best = 0, runLen = 0;
    for (let j = 39; j >= 0; j--) { if (marks[j] === '-') runLen = 0; else if (marks[j] === 'p') runLen++; best = Math.max(best, runLen); }
    if (L.bestStreak(days, fz) !== best) badBest++;
    if (L.bestStreak(days, fz) < L.streak(days, fz, now)) badBest++;
  }
  eq('400 made-up histories: the streak agrees with a second count', bad, 0);
  eq('400 made-up histories: the best streak agrees, and is never less than the streak', badBest, 0);
})();

/* ── opening the app after missed days ── */
const st = (days, frz, extra) => Object.assign({ days: days, fz: {}, frz: frz, lost: undefined }, extra || {});
eq('practised today: nothing to settle', L.settle(st(run('2026-12-05', 3), 2), at('2026-12-07')), null);
eq('practised yesterday: nothing to settle', L.settle(st(run('2026-12-04', 3), 2), at('2026-12-07')), null);
eq('brand new: nothing to settle', L.settle(st({}, 1), at('2026-12-07')), null);
eq('one day missed, one freeze: it is spent', L.settle(st(run('2026-12-03', 3), 1), at('2026-12-07')), { t: 'froze', keys: ['2026-12-06'], n: 1, streak: 3 });
eq('two days missed, two freezes: both spent', L.settle(st(run('2026-12-02', 3), 2), at('2026-12-07')), { t: 'froze', keys: ['2026-12-06', '2026-12-05'], n: 2, streak: 3 });
eq('two days missed, one freeze: the streak is lost and the freeze is kept', L.settle(st(run('2026-12-02', 3), 1), at('2026-12-07')), { t: 'lost', key: '2026-12-06', streak: 3 });
eq('one day missed, no freeze: lost', L.settle(st(run('2026-12-03', 3), 0), at('2026-12-07')), { t: 'lost', key: '2026-12-06', streak: 3 });
eq('the same loss is not reported twice', L.settle(st(run('2026-12-03', 3), 0, { lost: '2026-12-06' }), at('2026-12-07')), null);
eq('but a later loss is', L.settle(st(run('2026-12-03', 3), 0, { lost: '2026-11-20' }), at('2026-12-07')), { t: 'lost', key: '2026-12-06', streak: 3 });
eq('three days missed, two freezes: lost', L.settle(st(run('2026-12-01', 3), 2), at('2026-12-07')), { t: 'lost', key: '2026-12-06', streak: 3 });
eq('away longer than three days: the streak went long ago, so nothing is said', L.settle(st(run('2026-11-20', 5), 2), at('2026-12-07')), null);
eq('a day already frozen is not frozen again', L.settle(st(run('2026-12-03', 2), 1, { fz: { '2026-12-05': 1 } }), at('2026-12-07')), { t: 'froze', keys: ['2026-12-06'], n: 1, streak: 2 });
eq('yesterday already frozen: nothing more to do', L.settle(st(run('2026-12-03', 3), 1, { fz: { '2026-12-06': 1 } }), at('2026-12-07')), null);
eq('settling does not change what it was given', (() => { const s = st(run('2026-12-03', 3), 1), before = JSON.stringify(s); L.settle(s, at('2026-12-07')); return JSON.stringify(s) === before; })(), true);
(() => {
  // spending the freeze the way the app does really does save the streak
  const s = st(run('2026-12-03', 3), 1), r0 = L.settle(s, at('2026-12-07')), r = r0 && r0.keys ? r0 : { keys: [], n: 0 };
  r.keys.forEach(k => { s.fz[k] = 1; }); s.frz -= r.n;
  eq('after the freeze is spent, the streak stands', L.streak(s.days, s.fz, at('2026-12-07')), 3);
  eq('and there is nothing left to settle', L.settle(s, at('2026-12-07')), null);
  s.days['2026-12-07'] = 10;
  eq('and today’s practice makes it four', L.streak(s.days, s.fz, at('2026-12-07')), 4);
  eq('with none left, missing another day loses it', L.settle(s, at('2026-12-09')), { t: 'lost', key: '2026-12-08', streak: 4 });
})();

/* ── earning a freeze ── */
eq('reaching 5 earns one', L.earnsFreeze(4, 5, 0, 0), true);
eq('reaching 10 earns another', L.earnsFreeze(9, 10, 1, 5), true);
eq('4 does not', L.earnsFreeze(3, 4, 0, 0), false);
eq('a second lesson on day 5 does not earn a second', L.earnsFreeze(5, 5, 1, 5), false);
eq('nor does reaching 5 again after it was paid for', L.earnsFreeze(4, 5, 0, 5), false);
eq('no more than two are held', L.earnsFreeze(14, 15, 2, 10), false);
eq('one below the limit still earns', L.earnsFreeze(14, 15, L.MAX_FREEZES - 1, 10), true);

/* ── the daily goal ── */
eq('crossing the goal', L.goalHit(15, 25, 20), true);
eq('landing on it exactly', L.goalHit(10, 20, 20), true);
eq('not there yet', L.goalHit(5, 15, 20), false);
eq('already past it: it is only celebrated once', L.goalHit(20, 30, 20), false);

/* ── review dates ── */
eq('a first right answer: strength 1, back tomorrow', L.remember(undefined, true, 1000), [1, 1001]);
eq('a first wrong answer: strength 0, due today', L.remember(undefined, false, 1000), [0, 1000]);
(() => {
  let m, day = 1000; const gaps = [], strengths = [];
  for (let i = 0; i < 8; i++) { m = L.remember(m, true, day); gaps.push(m[1] - day); strengths.push(m[0]); day = m[1]; }
  eq('right every time: the gaps double, then hold at 32 days', gaps, [1, 2, 4, 8, 16, 32, 32, 32]);
  eq('and strength climbs to 5 and stays', strengths, [1, 2, 3, 4, 5, 5, 5, 5]);
  m = L.remember(m, false, day);
  eq('one wrong answer starts it again, due the same day', m, [0, day]);
  eq('and the next right answer brings it back tomorrow', L.remember(m, true, day), [1, day + 1]);
})();
eq('answering early counts from the day it was answered', L.remember([3, 1010], true, 1004), [4, 1012]);
eq('never seen: due', L.isDue(undefined, 1000), true);
eq('due today', L.isDue([2, 1000], 1000), true);
eq('overdue', L.isDue([2, 990], 1000), true);
eq('not yet', L.isDue([2, 1001], 1000), false);
// the day it was last answered, worked back from what is saved: every strength, right and wrong
[0, 1, 2, 3, 4].forEach(n => eq('answered right at strength ' + n, L.reviewedOn(L.remember([n, 0], true, 1000)), n === 4 ? 984 : 1000));      // 4 to 5 waits 16 days and 5 to 5 waits 32: the longer is taken for both
eq('answered right at strength 5', L.reviewedOn(L.remember([5, 0], true, 1000)), 1000);
eq('answered wrong', L.reviewedOn(L.remember([5, 0], false, 1000)), 1000);

/* ── levels ── */
eq('levels at their boundaries', [0, 39, 40, 159, 160, 359, 360, 4000].map(L.levelOf), [1, 1, 2, 2, 3, 3, 4, 11]);
eq('each level starts where the sum says', [1, 2, 3, 4, 10].map(L.levelStart), [0, 40, 160, 360, 3240]);
eq('level and start agree for the first 60 levels', (() => { let bad = 0; for (let n = 1; n <= 60; n++) { if (L.levelOf(L.levelStart(n)) !== n) bad++; if (n > 1 && L.levelOf(L.levelStart(n) - 1) !== n - 1) bad++; } return bad; })(), 0);
eq('the next three streak targets', L.nextTiers(0), [3, 7, 14]);
eq('a target reached is no longer next', L.nextTiers(7), [14, 30, 50]);
eq('near the top', L.nextTiers(200), [365]);
eq('past the top', L.nextTiers(400), [365]);

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
