/* The rules of Loop that depend on the calendar: streaks, streak freezes, the daily goal,
   when a question comes back for review, and levels.
   Nothing here touches the page or the saved data. Each function is handed the facts it needs
   and gives back an answer, so the rules can be tested on their own:  node t_logic.js
     days  { 'YYYY-MM-DD': XP earned that day }
     fz    { 'YYYY-MM-DD': 1 }  days that a streak freeze covered
     now   a Date; every "today" is worked out from it, in the device's own time zone */
var LOOP_LOGIC = (function () {
  'use strict';
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  /* A day's name, as it is saved: the date on the device's own calendar. */
  function dkey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  /* Whole days since 1970 on the device's own calendar. Review dates are kept as this number. */
  function dayNum(d) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }

  /* A streak counts practised days, going back from d. A day covered by a freeze adds nothing, but doesn't break it. */
  function streakFrom(days, fz, d) {
    var n = 0, k;
    for (;;) { k = dkey(d); if (days[k]) n++; else if (!fz[k]) break; d = addDays(d, -1); }
    return n;
  }
  /* The streak as it stands now. Until today's practice is done, yesterday's streak is still alive. */
  function streak(days, fz, now) { return streakFrom(days, fz, days[dkey(now)] ? now : addDays(now, -1)); }
  function bestStreak(days, fz) {
    var best = 0, run = 0, prev = null;
    Object.keys(Object.assign({}, fz, days)).sort().forEach(function (k) {
      var d = new Date(k + 'T12:00:00');
      if (!(prev && Math.round((d - prev) / 864e5) === 1)) run = 0;
      if (days[k]) run++;
      best = Math.max(best, run); prev = d;
    });
    return best;
  }
  /* Days since the last practice: 0 means today, -1 means never. It stops counting at 60. */
  function daysAway(days, now) {
    var n = 0, d = now;
    if (!Object.keys(days).length) return -1;
    while (n < 60 && !days[dkey(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  /* What should happen to the streak when the app is opened. st is { days, fz, frz, lost }:
     frz is the number of freezes held, lost the first missed day of a streak whose loss has already been reported.
       null                                      nothing to do
       { t: 'froze', keys, n, streak }           spend n freezes on the days in keys; the streak is kept
       { t: 'lost', key, streak }                too many days were missed; report it once, and remember key */
  function settle(st, now) {
    var days = st.days, fz = st.fz, missed = [], d, had;
    if (days[dkey(now)]) return null;
    d = addDays(now, -1);
    while (missed.length < 3 && !days[dkey(d)] && !fz[dkey(d)]) { missed.push(dkey(d)); d = addDays(d, -1); }
    if (!missed.length) return null;
    had = streakFrom(days, fz, d);
    if (!had) return null;
    if (missed.length <= st.frz) return { t: 'froze', keys: missed, n: missed.length, streak: had };
    return st.lost !== missed[0] ? { t: 'lost', key: missed[0], streak: had } : null;
  }
  /* A freeze is earned each time the streak reaches another multiple of five, once for each, and no more than two are held. */
  var MAX_FREEZES = 2;
  function earnsFreeze(before, after, held, lastAt) { return after > before && after % 5 === 0 && lastAt !== after && held < MAX_FREEZES; }
  function goalHit(before, after, goal) { return before < goal && after >= goal; }

  /* Spaced review. Each question has a strength from 0 to 5 and the day it is next due.
     A right answer raises the strength and pushes the day further off; a wrong one starts again, due today. */
  var GAPS = [1, 2, 4, 8, 16, 32];
  function remember(m, ok, today) {
    m = m || [0, 0];
    return ok ? [Math.min(5, m[0] + 1), today + GAPS[m[0]]] : [0, today];
  }
  function isDue(m, today) { return !m || m[1] <= today; }
  /* The day a question was last answered, worked back from what is saved. At strength 5 the gap may have been 16 days or 32: the longer is taken,
     so that when two devices disagree, a slip is never hidden by an old success. */
  function reviewedOn(m) { return m[0] ? m[1] - GAPS[m[0] === 5 ? 5 : m[0] - 1] : m[1]; }

  /* Levels follow a gentle curve, so the early ones come quickly: level n starts at 40 × (n − 1)² XP. */
  function levelOf(xp) { return Math.floor(Math.sqrt(xp / 40)) + 1; }
  function levelStart(level) { return 40 * (level - 1) * (level - 1); }
  var TIERS = [3, 7, 14, 30, 50, 100, 200, 365];
  function nextTiers(st) { var a = TIERS.filter(function (t) { return t > st; }).slice(0, 3); return a.length ? a : [365]; }

  return { dkey: dkey, addDays: addDays, dayNum: dayNum, streakFrom: streakFrom, streak: streak, bestStreak: bestStreak, daysAway: daysAway,
    settle: settle, earnsFreeze: earnsFreeze, MAX_FREEZES: MAX_FREEZES, goalHit: goalHit, GAPS: GAPS, remember: remember, isDue: isDue, reviewedOn: reviewedOn,
    levelOf: levelOf, levelStart: levelStart, TIERS: TIERS, nextTiers: nextTiers };
})();
if (typeof module !== 'undefined') module.exports = LOOP_LOGIC;
