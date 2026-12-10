  const K = CORE, esc = K.esc, hl = K.hl;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const app = $('#app'), topEl = $('#top'), main = $('#main'), foot = $('#foot'), nav = $('#nav');

  const ICON = {
    home: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2.8 9.4 10 3l7.2 6.4V17h-4.7v-4.8h-5V17H2.8z" fill="currentColor"/></svg>',
    tune: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 6h6.5m5 0H17M3 14h2.5m5 0H17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="12" cy="6" r="2.4" fill="currentColor"/><circle cx="8" cy="14" r="2.4" fill="currentColor"/></svg>',
    chev: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    brain: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M10 4.2a3 3 0 0 0-5.4 1.3A3 3 0 0 0 3.5 11 3.2 3.2 0 0 0 7 15.6c1.3.6 2.4.1 3-1m0-10.4a3 3 0 0 1 5.4 1.3 3 3 0 0 1 1.1 5.5 3.2 3.2 0 0 1-3.5 4.6c-1.3.6-2.4.1-3-1m0-10.4v10.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    puzzle: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 7h3.2a1.8 1.8 0 1 1 3.6 0H14v3.2a1.8 1.8 0 1 1 0 3.6V17H4z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M6 3.5v13l11-6.5z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 10.5l4.2 4.2L16.5 5.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="4" y="9" width="12" height="8.5" rx="2.2" fill="currentColor"/><path d="M7 9V6.6a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    arrow: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2.5 7.5h8V3.6L18 10l-7.5 6.4v-3.9h-8z" fill="currentColor"/></svg>',
    flame: '<svg class="fl" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10.6 1.8c.5 3 3.9 4.6 3.9 8.9a4.5 4.5 0 0 1-9 0c0-1.7.7-3 1.6-4 .3 1.3.9 2 1.7 2.3-.3-2.7.3-5.3 1.8-7.2z" fill="currentColor"/></svg>',
    bolt: '<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M11.5 1.5 4 11.2h4.3l-.8 7.3L16 8.3h-4.6z" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fwd: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    steps: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M4 4.5v11l7.5-5.5z" fill="currentColor"/><path d="M14.5 4.5v11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    flag: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 17.5v-14M5 4h9.5l-2.2 3.2 2.2 3.3H5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    learn: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="4.5" cy="6.5" r="1.6" fill="currentColor"/><circle cx="4.5" cy="12" r="1.6" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1.6" fill="currentColor"/></svg>',
    review: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19.5 3.5v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    code: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 7l5.5 5L5 17M13 17.5h6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    stats: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 19v-6M12 19V5M18 19v-9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>'
  };

  /* ───────── helpers ───────── */
  // `code` in lesson text, and ``code with a ` in it`` for the few places that need a backtick inside
  const inline = s => esc(s).replace(/``\s?(.+?)\s?``|`([^`]+)`/g, (m, a, b) => '<code class="ic">' + (a !== undefined ? a : b) + '</code>');
  const rich = s => s.split(/\n\n+/).map(p => '<p>' + inline(p) + '</p>').join('');
  const richAI = (s, lang) => s.split(/```(?:\w+)?\n?/).map((p, i) =>
    i % 2 ? '<pre class="code sm">' + hl(p.replace(/\n+$/, ''), lang) + '</pre>'
      : p.trim() ? p.trim().split(/\n\n+/).map(x => '<p>' + inline(x).replace(/\n/g, '<br>') + '</p>').join('') : '').join('');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  /* The calendar rules (streaks, freezes, review dates, levels) live in logic.js, where they are tested on their own. */
  const LG = LOOP_LOGIC;
  const dkey = d => LG.dkey(d || new Date()), addDays = LG.addDays, dayNum = () => LG.dayNum(new Date());
  /* A code block too wide for the screen scrolls sideways. To be scrolled from a keyboard it has to be somewhere the Tab key can land.
     So does a goal box, which keeps its columns in the terminal courses. */
  const scrollers = root => $$('.code, .goal-box pre', root).forEach(p => { if (p.scrollWidth > p.clientWidth + 1 && !p.hasAttribute('tabindex')) { p.tabIndex = 0; p.setAttribute('role', 'group'); p.setAttribute('aria-label', (p.classList.contains('code') ? 'Code' : 'What it should show') + '. It’s wider than the screen, and scrolls sideways.'); } });
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  /* One element per line. The indent is drawn as padding, not as spaces, so that a line too long for the screen wraps under its own start (see v22 in the styles). */
  const codeLines = (code, lang) => {
    const raw = String(code).split('\n');
    return hl(code, lang).split('\n').map((l, i) => {
      const n = (/^ */.exec(raw[i] || '') || [''])[0].length, cut = n > 0 && l.slice(0, n) === ' '.repeat(n) && l.length > n;
      return '<div class="cl" data-l="' + (i + 1) + '" style="--in:' + (cut ? n : 0) + '">' + ((cut ? l.slice(n) : l) || ' ') + '</div>';
    }).join('');
  };
  const codeBox = (code, lang) => '<div class="code lines" role="group" aria-label="Code">' + codeLines(code, lang) + '</div>';    // read-only code that wraps on a narrow screen
  const peek = el => { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } };

  let toastT = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }

