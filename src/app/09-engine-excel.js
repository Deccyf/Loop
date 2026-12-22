  /* ── Excel: a small grid whose formulas are really worked out ── */
  function xlGrid(ev, hot) {
    hot = Object.assign({}, hot);
    (ev.spilled || []).forEach(k => { if (!hot[k]) hot[k] = 'spill'; });
    const rows = Math.max(ev.rows, 2), cols = Math.max(ev.cols, 2);
    let h = '<div class="xl-wrap" tabindex="0" role="group" aria-label="Sheet"><table class="xl"><thead><tr><td class="corner"></td>', r, c;
    for (c = 1; c <= cols; c++) h += '<th scope="col">' + K.xl.colName(c) + '</th>';
    h += '</tr></thead><tbody>';
    for (r = 1; r <= rows; r++) {
      h += '<tr><th scope="row">' + r + '</th>';
      for (c = 1; c <= cols; c++) { const k = K.xl.colName(c) + r, kind = ev.kinds[k] || ''; h += '<td class="' + (kind === 'n' ? 'n' : kind === 'e' ? 'e' : kind === 'b' ? 'b' : '') + (hot[k] ? ' ' + hot[k] : '') + '">' + esc(ev.vals[k] || '') + '</td>'; }
      h += '</tr>';
    }
    return h + '</tbody></table></div>' + ((ev.names || []).length ? '<p class="xl-names">' + ev.names.map(n => '<b class="mono">' + esc(n[0]) + '</b> is the name of ' + esc(n[1])).join(' · ') + '</p>' : '');
  }
  const xlFirst = code => (String(code).split('\n').filter(l => l.trim())[0] || '').trim();
  /* A worked example: the sheet with its formula cells empty, or (with run) worked out. */
  function xlExample(box, s, run) {
    const sc = K.xl.script(s.code), cells = K.xl.build(s.sheet, null, s.names), hot = {};
    sc.order.forEach(k => { hot[k] = run ? 'new' : 'hot'; cells[k] = run ? sc.cells[k] : ''; });
    const ev = K.xl.evaluate(cells);
    box.innerHTML = xlGrid(ev, hot);
    return { ev: ev, order: sc.order };
  }
  const xlGoal = s => { const t = (s.fill || [s.cell]).concat(s.also || []), ev = K.xl.evaluate(K.xl.place(s, s.sol)); return t.map(c => c + ': ' + (ev.vals[c] === undefined || ev.vals[c] === '' ? '(empty)' : ev.vals[c])).join('\n'); };
  /* The panel under the formula bar. In a task (ctx) the formula goes into the target cells; in the playground the text is a whole sheet. */
  function XlOut(host, ctx) {
    host.innerHTML = '<div class="con pv xlp"><div class="con-head"><span>Sheet</span><div class="con-act"></div></div><div class="xl-host"></div><div class="pv-note"></div></div>';
    const grid = $('.xl-host', host), act = $('.con-act', host), note = $('.pv-note', host);
    const targets = ctx ? (ctx.fill || [ctx.cell]) : [];
    const blank = () => { const cells = K.xl.build(ctx.sheet, null, ctx.names), hot = {}; targets.forEach(t => { cells[t] = ''; hot[t] = 'hot'; }); grid.innerHTML = xlGrid(K.xl.evaluate(cells), hot); };
    const api = {
      clear() { act.innerHTML = ''; note.innerHTML = ''; },
      out() { }, flush() { }, diff() { },
      add(html) { const d = document.createElement('div'); d.innerHTML = html; note.appendChild(d); return d; },
      error(f) { api.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
      input() { return Promise.resolve(''); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      render(code) {
        let cells, marks, hot = {};
        if (ctx) {
          const f = xlFirst(code), syn = f.charAt(0) !== '=' ? 'A formula always starts with an equals sign.' : K.xl.syntaxOf(f);
          if (syn) { blank(); api.add('<div class="con-tip">' + esc(syn) + '</div>'); return { err: 'XL', text: '' }; }
          cells = K.xl.place(ctx, f); marks = targets;
        } else {
          const sc = K.xl.script(code); cells = sc.cells;
          marks = sc.order.filter(k => typeof cells[k] === 'string' && cells[k].charAt(0) === '=');
          if (!sc.order.length) { grid.innerHTML = ''; api.add('<div class="con-tip">Write one cell on each line, like `A1: 5` or `B2: =A1*2`.</div>'.replace(/`([^`]+)`/g, '<code>$1</code>')); return { err: 'XL', text: '' }; }
          const badly = marks.find(k => K.xl.syntaxOf(cells[k]));
          if (badly) api.add('<div class="con-tip">' + esc(badly + ': ' + K.xl.syntaxOf(cells[badly])) + '</div>');
        }
        marks.forEach(t => { hot[t] = 'new'; });
        const ev = K.xl.evaluate(cells);
        grid.innerHTML = xlGrid(ev, hot);
        const bad = marks.find(t => ev.kinds[t] === 'e' && ev.vals[t] !== '#SYNTAX');
        if (bad) api.add('<div class="con-tip">' + esc(bad + ' shows ' + ev.vals[bad] + '. ' + (K.xl.TIPS[ev.vals[bad]] || '')) + '</div>');
        return { err: null, text: marks.map(t => t + ' = ' + ev.vals[t]).join('\n') };
      },
      reveal() { peek(host); }
    };
    if (ctx) blank(); else grid.innerHTML = '<p class="con-idle pv-idle">Press Run to work the sheet out.</p>';
    return api;
  }
  function Preview(host, lang) {
    host.innerHTML = '<div class="con pv"><div class="con-head"><span>Preview</span><div class="con-act"></div></div><p class="con-idle pv-idle">Press Run to see your page.</p><div class="pv-frame" hidden></div><div class="pv-note"></div></div>';
    const frame = $('.pv-frame', host), act = $('.con-act', host), note = $('.pv-note', host), head = $('.con-head span', host);
    const api = {
      clear() { act.innerHTML = ''; note.innerHTML = ''; },
      out() { }, flush() { }, diff() { },
      add(html) { const d = document.createElement('div'); d.innerHTML = html; note.appendChild(d); return d; },
      error(f) { api.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
      input() { return Promise.resolve(''); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      render(code) {
        $('.pv-idle', host).hidden = true; frame.hidden = false;
        if (!isRx(lang)) { const r = renderPage(frame, code); head.textContent = r.title ? 'Preview: ' + r.title : 'Preview'; return null; }
        let logEl = null;
        const onLog = t => { if (!logEl) { logEl = api.add('<pre class="pv-log"></pre>').firstChild; } logEl.textContent += t + '\n'; };
        if (api.stored && !frame.__store) frame.__store = Object.assign({}, api.stored);      // what a task says is already saved in the browser
        const told = {};
        const onThrow = e => {                             // something a press or a keystroke ran has thrown: explain it once, under the preview
          const f = friendlyNext(errText(e), code), k = f.name + '|' + f.tip; if (told[k]) return; told[k] = 1;
          api.add('<p class="con-note"><b>' + esc(f.name) + '</b>' + (f.detail ? ': ' + esc(f.detail) : '') + '</p>'); api.error(f);
        };
        return (lang === 'next' ? mountNext : mountJsx)(frame, code, { css: api.css, net: api.net, env: api.env, cookies: api.cookies, headers: api.headers, show: api.show, onLog: onLog, onThrow: onThrow }).then(r => {
          if (r.err) { frame.hidden = !r.page; const f = friendlyNext(r.err, code, r.line); api.add('<p class="con-note"><b>' + esc(f.name) + (f.line ? ' on line ' + f.line : '') + '</b>' + (f.detail ? ': ' + esc(f.detail) : '') + '</p>'); api.error(f); }
          return r;
        });
      },
      reveal() { peek(host); }
    };
    return api;
  }
  const makeOut = (host, idle, lang, ctx) => lang === 'xl' ? XlOut(host, ctx) : lang === 'html' || isRx(lang) ? Preview(host, lang) : Console(host, idle || (isSql(lang) ? 'Press Run to see the answer.' : lang === 'git' ? 'Press Run to see what Git says.' : lang === 'rs' ? 'Press Run to send your commands to the device.' : lang === 'ps' ? 'Press Run to run it on the practice PC.' : lang === 'win' ? 'Press Run to send your commands to the practice PC.' : isSh(lang) ? 'Press Run to send your commands to the practice machine.' : lang === 'pc' ? 'Press Run to check the build.' : lang === 'cw' ? 'Press Run to see what it does.' : lang === 'cf' ? 'Press Run to send the request.' : ''), isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console');

