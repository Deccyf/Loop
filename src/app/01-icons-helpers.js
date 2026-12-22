  const K = CORE, esc = K.esc, hl = K.hl;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const app = $('#app'), topEl = $('#top'), main = $('#main'), foot = $('#foot'), nav = $('#nav');

  /* Loop's own icons: one set, drawn on a 24-unit grid with a 2-unit stroke, round ends and round corners, outlines only (Run's
     triangle is the one solid). The four in 23-yours.js (search, project, real tool, certificate) are drawn the same way. */
  const ico = (body, size, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  const ICON = {
    home: ico('<path d="M3.5 10.8 12 4l8.5 6.8"/><path d="M5.8 9.2v10a1.3 1.3 0 0 0 1.3 1.3H10v-5.3h4v5.3h2.9a1.3 1.3 0 0 0 1.3-1.3v-10"/>', 20),
    tune: ico('<path d="M4 7.5h8.5M18.5 7.5H20M4 16.5h1.5M11.5 16.5H20"/><circle cx="15.5" cy="7.5" r="2.7"/><circle cx="8.5" cy="16.5" r="2.7"/>', 20),
    chev: ico('<path d="m9.5 6 6 6-6 6"/>', 16),
    puzzle: ico('<path d="M5 9h3.3a2.3 2.3 0 1 1 4.4 0H16v3.3a2.3 2.3 0 1 1 0 4.4V20H5z"/>', 20),
    play: ico('<path d="M8 5.6v12.8a.9.9 0 0 0 1.4.8l10-6.4a.9.9 0 0 0 0-1.6l-10-6.4A.9.9 0 0 0 8 5.6z" fill="currentColor"/>', 16),
    check: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20),
    lock: ico('<rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2"/>', 18),
    arrow: ico('<path d="M5 12h14M13 6l6 6-6 6"/>', 20),
    flame: ico('<path d="M12 21c3.8 0 6.6-2.6 6.6-6.4 0-4.4-3.2-6.3-4.9-10.6-1.8 1.5-2.9 3.6-2.9 6.1-1.2-.5-2-1.6-2.2-2.9-1.7 1.6-3.2 3.8-3.2 7.4C5.4 18.4 8.2 21 12 21z"/><path d="M12 21c-1.7 0-2.9-1.2-2.9-2.9 0-1.8 1.4-2.7 2.9-4.6 1.5 1.9 2.9 2.8 2.9 4.6 0 1.7-1.2 2.9-2.9 2.9z"/>', 18, 'fl'),
    bolt: ico('<path d="M13.2 2.8 5 13.3h6.3L10.8 21.2 19 10.7h-6.3z"/>', 18),
    x: ico('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 20),
    back: ico('<path d="M14.5 6l-6 6 6 6"/>', 16),
    fwd: ico('<path d="m9.5 6 6 6-6 6"/>', 16),
    steps: ico('<path d="M5.5 6.3v11.4a.8.8 0 0 0 1.2.7l8.3-5.7a.8.8 0 0 0 0-1.4L6.7 5.6a.8.8 0 0 0-1.2.7z"/><path d="M19 6v12"/>', 16),
    flag: ico('<path d="M5.5 21V4"/><path d="M5.5 4.5h11.8l-2.8 4.2 2.8 4.3H5.5"/>', 18),
    learn: ico('<path d="M12 6.6C10.2 5.2 7.6 4.6 4 4.9v13.7c3.6-.3 6.2.3 8 1.7 1.8-1.4 4.4-2 8-1.7V4.9c-3.6-.3-6.2.3-8 1.7z"/><path d="M12 6.6v13.7"/>', 24),
    review: ico('<path d="M19.6 10.6A7.8 7.8 0 0 0 5.4 7.4"/><path d="M4.4 13.4a7.8 7.8 0 0 0 14.2 3.2"/><path d="M5 3.6v4.2h4.2M19 20.4v-4.2h-4.2"/>', 24),
    code: ico('<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="m7.5 9.5 3 2.5-3 2.5M12.5 15h4"/>', 24),
    stats: ico('<path d="M6 20v-6.5M12 20V5M18 20v-9.5"/>', 24),
    tab: ico('<path d="M4 12h11.5M11.5 8l4 4-4 4M20 6.5v11"/>', 18)
  };

  /* ───────── helpers ───────── */
  // `code` in lesson text, ``code with a ` in it`` for the few places that need a backtick inside, and **bold**. Python's ** in code is left alone.
  const MARKS = /``\s?(.+?)\s?``|`([^`]+)`|\*\*([^\s*](?:[^*]*[^\s*])?)\*\*/g;
  const inline = s => esc(s).replace(MARKS, (m, a, b, c) => c !== undefined ? '<strong>' + c.replace(/`([^`]+)`/g, '<code class="ic">$1</code>') + '</strong>' : '<code class="ic">' + (a !== undefined ? a : b) + '</code>');
  const unmark = s => String(s || '').replace(MARKS, (m, a, b, c) => a !== undefined ? a : b !== undefined ? b : c).replace(/`/g, '');    // the same text with no marks, for names and searches
  /* A card's text: paragraphs with a blank line between them. Lines that each start with "- ", or with a number and a dot, are a list. */
  const listOf = (p, mark, tag) => { const l = p.trim().split('\n'); return l.length > 1 && l.every(x => mark.test(x)) ? '<' + tag + '>' + l.map(x => '<li>' + inline(x.replace(mark, '')) + '</li>').join('') + '</' + tag + '>' : ''; };
  const rich = s => s.split(/\n\n+/).map(p => listOf(p, /^- /, 'ul') || listOf(p, /^\d+\. /, 'ol') || '<p>' + inline(p) + '</p>').join('');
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
  const aDay = n => (/^(8|1[18]$)/.test(n) ? 'an ' : 'a ') + n + '-day';          // an 8-day streak, a 9-day one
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

