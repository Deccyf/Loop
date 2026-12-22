  /* ───────── key colours, unlocked by levelling up ───────── */
  const THEMES = [
    { id: 'classic', name: 'Classic', lvl: 1, key: '#FFC83D' },
    { id: 'sky', name: 'Sky', lvl: 3, key: '#74C7FF', edge: '#2E86C8', band: 'rgba(116, 199, 255, .2)' },
    { id: 'pink', name: 'Bubblegum', lvl: 5, key: '#FF9FD6', edge: '#CC5C9F', band: 'rgba(255, 159, 214, .2)' },
    { id: 'violet', name: 'Violet', lvl: 7, key: '#B9A1FF', edge: '#7C5FD6', band: 'rgba(185, 161, 255, .22)' }
  ];
  function applyTheme() {
    const t = THEMES.find(x => x.id === S.theme) || THEMES[0], st = document.documentElement.style;
    ['--key', '--key-edge', '--band'].forEach(p => st.removeProperty(p));
    if (t.edge && levelOf(totalXp()) >= t.lvl) { st.setProperty('--key', t.key); st.setProperty('--key-edge', t.edge); st.setProperty('--band', t.band); }
    applyLook();
  }

  /* ───────── daily puzzle: one a day, pitched at the units finished so far ───────── */
  const unitsDone = c => c.units.filter(u => u.lessons.every(l => S.done[l.id])).length;
  function todaysPuzzle(C) {
    const lvl = unitsDone(C), open = PUZZLES.filter(p => p.lvl <= lvl && p.sol[C.lang]), today = dkey();
    if (!open.length) return null;
    if (!S.pzd || S.pzd.d !== today) S.pzd = { d: today };
    let p = open.find(x => x.id === S.pzd[C.id]);
    if (!p) {
      const unsolved = open.filter(x => !S.pz[C.id + ':' + x.id]), list = unsolved.length ? unsolved : open;
      const top = Math.max.apply(null, list.map(x => x.lvl)), best = list.filter(x => x.lvl === top);
      p = best[dayNum() % best.length];
      S.pzd[C.id] = p.id;
    }
    return p;
  }
  const puzzleSolved = (C, p) => S.pz[C.id + ':' + p.id] === dkey();
  function startPuzzle() {
    const C = cur(), lang = C.lang, p = todaysPuzzle(C);
    if (!p || puzzleSolved(C, p)) return;
    begin('puzzle', { id: 'puzzle', title: p.title, course: C, puzzle: p }, [{ t: 'code', q: p.task, starter: (p.start && p.start[lang]) || '', expect: p.expect,
      must: Array.isArray(p.must) ? p.must : (p.must && p.must[lang]), mustNot: p.mustNot && p.mustNot[lang], vary: p.vary,
      hint: typeof p.hint === 'string' ? p.hint : p.hint[lang], sol: p.sol[lang] }], lang);
  }

  /* ───────── speed round: quick-fire questions against the clock ───────── */
  let SP = null;
  function spotOf(s) {   // a "fix the bug" task whose fix changes exactly one line can be asked as "tap the bug"
    if (s._spot !== undefined) return s._spot;
    const a = (s.starter || '').split('\n'), b = (s.sol || '').split('\n'), d = [];
    if (a.length === b.length) a.forEach((l, i) => { if (l !== b[i]) d.push(i); });
    return (s._spot = d.length === 1 && a.length > 1 ? { t: 'spot', q: 'Tap the line with the bug', code: s.starter, a: d[0] + 1 } : null);
  }
  function speedPool(C) {
    const pool = [];
    C.lessons.forEach(l => {
      if (!S.done[l.id]) return;
      l.steps.forEach(s => {
        if (s.t === 'choice' && s.opts.every(o => o.length <= 60) && (!s.code || s.code.split('\n').length <= 6)) pool.push(s);
        else if (s.t === 'spot') pool.push(s);
        else if (s.t === 'blank' && s.gaps.length === 1 && s.code.split('\n').length <= 6) {   // a one-gap blank works as "which piece fits?"
          if (!s._quick) { const o = s.opts.filter((x, i, a) => a.indexOf(x) === i); s._quick = { t: 'choice', q: s.q || 'Which piece fills the gap?', code: s.code, opts: o, a: o.indexOf(s.gaps[0]), mono: true }; }
          if (s._quick.a >= 0) pool.push(s._quick);
        }
        else if (s.t === 'fix' && !s.long) { const v = spotOf(s); if (v) pool.push(v); }
      });
    });
    return pool;
  }
  function startSpeed() {
    const C = cur(), pool = speedPool(C);
    if (pool.length < 8) { toast('Finish another lesson or two to unlock the speed round'); return; }
    SP = { lang: C.lang, q: shuffle(pool), i: 0, score: 0, end: 0, timer: 0, lock: false, snap: questSnap() };
    go('speed');
  }
  function viewSpeed() {
    const best = S.sr[SP.lang] || 0;
    topEl.innerHTML = '<div class="ltop"><button type="button" class="x" aria-label="Leave">' + ICON.x + '</button><div class="prog time" role="timer" aria-label="Time left"><i style="width:100%"></i></div><span class="combo" aria-label="Score">0</span></div>';
    $('.x', topEl).onclick = () => { clearInterval(SP.timer); SP = null; go('practice'); };
    main.innerHTML = '<div class="page sp-ready"><div class="hl-b peek">' + blink('happy wave') + '</div><h1 class="hl-h">Speed round</h1><p class="hl-say">Tap the right answer as fast as you can. A wrong one costs three seconds.</p>' +
      '<ul class="hl-facts"><li><b>60</b> seconds</li><li>' + (best ? 'Your best: <b>' + best + '</b>' : 'Set your first score') + '</li></ul></div>';
    footBtn('Start the clock', () => {
      foot.innerHTML = ''; SP.end = Date.now() + 60000;
      SP.timer = setInterval(() => {
        if (!SP) return;
        const left = SP.end - Date.now(), bar = $('.prog.time i', topEl);
        if (bar) bar.style.width = Math.max(0, left / 600) + '%';
        if (left <= 0) endSpeed();
      }, 100);
      speedQ();
    });
  }
  function speedQ() {
    const s = SP.q[SP.i++ % SP.q.length], lang = SP.lang;
    main.scrollTop = 0;
    main.innerHTML = '<article class="step fast"><h2 class="q">' + inline(s.q) + '</h2>' + (s.t === 'spot'
      ? '<div class="code lines pick">' + hl(s.code, lang).split('\n').map((l, i) => '<button type="button" class="cl" data-v="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span>' + (l || ' ') + '</button>').join('') + '</div>'
      : (s.code ? codeBox(s.code, lang) : '') + '<div class="opts">' + shuffle(s.opts.map((_, i) => i)).map(i =>
        '<button type="button" class="opt' + (s.mono ? ' mono' : '') + '" data-v="' + i + '">' + (s.mono ? hl(s.opts[i], lang) : inline(s.opts[i])) + '</button>').join('') + '</div>') + '</article>';
    main.firstChild.onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b || !SP || SP.lock) return;
      SP.lock = true;
      const ok = +b.dataset.v === s.a;
      $$('[data-v]', main).forEach(x => { if (+x.dataset.v === s.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      if (ok) { SP.score++; SND.ok(); const c = $('.combo', topEl); if (c) { c.textContent = SP.score; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
      else { SP.end -= 3000; SND.bad(); }
      setTimeout(() => { if (SP && view === 'speed') { SP.lock = false; if (SP.end > Date.now()) speedQ(); } }, ok ? 240 : 850);
    };
  }
  function endSpeed() {
    clearInterval(SP.timer);
    const lang = SP.lang, score = SP.score, prev = S.sr[lang] || 0, first = S.srd !== dkey();
    S.sr[lang] = Math.max(prev, score); S.srd = dkey(); bump('speed', 1);
    const r = Object.assign(award(Math.min(first ? 10 : 2, score), SP.snap), { kind: 'speed', title: 'Speed round', lang: lang, passed: true, perfect: false, score: score,
      rows: [['score', score + (prev && score > prev ? ', a new best' : '')], ['best', S.sr[lang]]] });
    SP = null; go('result', r);
  }

  /* ───────── sound ───────── */
  let actx = null;
  function beep(seq) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      let t = actx.currentTime + 0.01;
      seq.forEach(n => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + n[1] + 0.02); t += n[1] * 0.75;
      });
    } catch (e) { }
  }
  const SND = {
    ok: () => beep([[659, .09], [988, .16]]),
    bad: () => { beep([[208, .13], [156, .22]]); try { navigator.vibrate && navigator.vibrate(35); } catch (e) { } },
    done: () => beep([[523, .1], [659, .1], [784, .1], [1047, .28]])
  };

