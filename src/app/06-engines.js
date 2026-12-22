  /* ───────── engines ─────────
     Python is compiled to JavaScript by Skulpt, which then has to evaluate it. Three routes, tried in order:
     the browser's own eval; an injected script tag; and, where a page forbids both, the Sval interpreter. */
  let evalReady = false, engineTier = '';
  function ensureEval() {
    if (evalReady) return; evalReady = true;
    try { if ((0, eval)('1+1') === 2) { engineTier = 'eval'; return; } } catch (e) { }
    const nonce = ($('script[nonce]') || {}).nonce || '';
    let n = 0;
    const split = code => { code = String(code); const i = code.lastIndexOf('\n'); return [code.slice(0, i), code.slice(i + 1).replace(/;\s*$/, '')]; };
    const viaScript = code => {
      const p = split(code), key = '__loop_ret' + (n++), s = document.createElement('script');
      if (nonce) s.nonce = nonce;
      s.textContent = 'window["' + key + '"]=(function(){\n' + p[0] + '\nreturn ' + p[1] + ';\n})();';
      document.head.appendChild(s); s.remove();
      const v = window[key]; try { delete window[key]; } catch (e) { }
      return v;
    };
    const viaSval = code => {
      const p = split(code), it = new window.Sval({ ecmaVer: 'latest', sandBox: true });
      it.import({ Sk: window.Sk });
      it.run('exports.r = (function(){\n' + p[0] + '\nreturn ' + p[1] + ';\n})();');
      return it.exports.r;
    };
    let alt = null;
    try { if (viaScript('\n7') === 7) { alt = viaScript; engineTier = 'script'; } } catch (e) { }
    if (!alt && window.Sval) { alt = viaSval; engineTier = 'sval'; }
    if (!alt) { alt = () => { throw new Error('ENGINE_BLOCKED'); }; engineTier = 'blocked'; }
    const native = window.eval;
    // Only Skulpt's compiled modules take the alternative route; anything else keeps the browser's own behaviour.
    const shim = code => /\n\$(compiledmod|builtinmodule);?\s*$/.test(String(code)) ? alt(code) : native(code);
    try { window.eval = shim; } catch (e) { }
    try { if (window.Sk && Sk.global && Sk.global !== window) Sk.global.eval = shim; } catch (e) { }
  }
  const loaded = new Promise(res => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res(); });
  /* The SQL engine is over a megabyte, so it is only fetched when SQL is first used. */
  let sqlLoad = null;
  const loadSql = () => sqlLoad || (sqlLoad = new Promise(res => {
    if (window.initSqlJs) { res(true); return; }
    const el = document.createElement('script');
    el.src = window.LOOP_SQL_URL; el.onload = () => res(true); el.onerror = () => { sqlLoad = null; res(false); };
    document.head.appendChild(el);
  }));
  /* The TypeScript compiler is bigger still, so it too waits until TypeScript is first used. */
  let tsLoad = null;
  const loadTs = () => tsLoad || (tsLoad = new Promise(res => {
    if (window.ts && window.ts.createProgram) { res(true); return; }
    const el = document.createElement('script');
    el.src = window.LOOP_TS_URL; el.onload = () => res(!!(window.ts && window.ts.createProgram)); el.onerror = () => { tsLoad = null; el.remove(); res(false); };
    document.head.appendChild(el);
  }));
  /* On a patchy connection an engine can fail to download. Each run gives it one more try before giving up. */
  const fetching = {};
  const refetch = src => fetching[src] || (fetching[src] = new Promise(res => {
    const el = document.createElement('script');
    el.src = src; el.onload = () => { delete fetching[src]; res(true); }; el.onerror = () => { delete fetching[src]; el.remove(); res(false); };
    document.head.appendChild(el);
  }));
  const engineSrc = re => { const el = $$('script[src]').find(x => re.test(x.src)); return el ? el.src : ''; };
  async function ensureEngine(lang) {
    if (lang === 'py' || lang === 'mpy') {      // MicroPython runs in the same engine, with the practice Pico's modules in front
      if (window.Sk && Sk.misceval && Sk.builtinFiles) return true;
      const a = engineSrc(/skulpt\.min\.js/), b = engineSrc(/skulpt-stdlib\.js/);
      if (!a || !b) return false;
      if (!(window.Sk && Sk.misceval) && !(await refetch(a))) return false;
      if (!(window.Sk && Sk.builtinFiles) && !(await refetch(b))) return false;
      return !!(window.Sk && Sk.misceval && Sk.builtinFiles);
    }
    if (window.Sval) return true;
    const c = engineSrc(/sval/);
    return !!c && (await refetch(c)) && !!window.Sval;
  }
  /* The installable version, served from its own web address, sets LOOP_PWA. It can be added to a home screen, works offline,
     and keeps progress on the device, so it also offers a backup file. Inside Claude none of this is switched on. */
  const PWA = typeof LOOP_PWA !== 'undefined' && !!LOOP_PWA;
  let installEvt = null;
  const standalone = () => !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true);
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SETUP = {};
  const isSql = l => l === 'sql' || l === 'tsql';   // SQL Server runs on the same engine and the same practice database
  const isSh = K.isSh, isWin = l => l === 'win' || l === 'ps', isTerm = l => l === 'git' || l === 'rs' || isWin(l) || isSh(l);   // commands typed into a terminal (or a router's console, or Command Prompt)
  COURSES.forEach(c => { if (c.setup) SETUP[c.lang] = c.setup; });
  /* What a machine said, as HTML. PowerShell's is coloured as PowerShell colours it: an error in red, from its message down to its
     FullyQualifiedErrorId, and a warning in yellow. (A message folds at 119 characters, so the line above belongs to it if it's full.)
     In the PowerShell course a long line wraps, as it does in the terminal, unless it's part of a table or points at something above it. */
  const foldLines = ls => {
    const out = ls.map(esc); let i = 0;
    while (i < ls.length) {
      let j = i; while (j < ls.length && ls[j].trim()) j++;
      const table = ls.slice(i, j).some(l => /^ *-{2,}( +-{2,})+ *$/.test(l));
      for (let k = i; k < j; k++) if (ls[k].length > 28 && (/^(PS [A-Z]:|>> )/.test(ls[k]) || !table) && !/^ *\+ /.test(ls[k])) out[k] = '<samp class="psfold">' + out[k] + '</samp>';
      i = Math.max(j, i + 1);
    }
    return out;
  };
  const outHtml = (text, lang) => {
    const t = String(text), fold = lang === 'ps', marks = isWin(lang) && /FullyQualifiedErrorId|^(WARNING|VERBOSE): /m.test(t); if (!fold && !marks) return esc(t);
    const ls = t.split('\n'), eh = fold ? foldLines(ls) : ls.map(esc); if (!marks) return eh.join('\n');
    const kind = ls.map(l => /^(WARNING|VERBOSE): /.test(l) ? 'pswarn' : '');
    ls.forEach((l, i) => { if (i && !kind[i] && kind[i - 1] === 'pswarn' && l && ls[i - 1].length + 1 + l.split(' ')[0].length > 119) kind[i] = 'pswarn'; });      // the rest of a long one
    ls.forEach((l, i) => {
      if (!/^ +\+ FullyQualifiedErrorId +: /.test(l)) return;
      let j = i; while (j > 0 && !/^At (line|[A-Za-z]:\\.*):\d+ char:\d+$/.test(ls[j])) j--;
      for (let k = j; k <= i; k++) kind[k] = 'pserr';
      if (/^ +\+ CategoryInfo/.test(ls[j + 3] || '')) while (--j >= 0 && ls[j]) {      // a line PowerShell couldn't read says where first, and what after
        kind[j] = 'pserr';
        const up = ls[j - 1] || ''; if (/^(PS [A-Z]:|>> )/.test(up) || up.length + 1 + ls[j].split(' ')[0].length <= 119) break;
      }
    });
    let html = '';
    for (let i = 0; i < ls.length; i++) {
      if (!kind[i]) { html += eh[i] + (i < ls.length - 1 ? '\n' : ''); continue; }
      let j = i; while (j + 1 < ls.length && kind[j + 1] === kind[i]) j++;
      html += '<samp class="' + kind[i] + '">' + eh.slice(i, j + 1).join('\n') + '</samp>' + (j < ls.length - 1 ? '\n' : ''); i = j;
    }
    return html;
  };
  async function runCode(lang, code, opts) {
    await loaded;
    const none = { out: '', screen: '', err: 'ENGINE', line: null, steps: [] };
    if (lang === 'html' || isTerm(lang) || lang === 'pc' || lang === 'cw') return K.run(lang, code, opts);
    if (lang === 'cf') { if (opts && (opts.d1 || opts.dos) && !(await loadSql())) return none; return K.run(lang, code, opts); }
    if (isSql(lang)) return (await loadSql()) ? K.run(lang, code, Object.assign({ setup: SETUP.sql }, opts)) : none;
    if (lang === 'lua') return K.run(lang, code, opts);      // Lua's engine is part of the page
    if (!(await ensureEngine(lang))) return none;
    if (lang === 'ts' && !(await loadTs())) return none;
    if (lang === 'py' || lang === 'mpy') ensureEval();
    return K.run(lang, code, opts);
  }

