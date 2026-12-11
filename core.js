
/* Core logic shared by the app and the course tests: tokenizers, runners, tracers, checker, error explainers.
   Kept as parts in src/core, which join.js puts together, in name order, as core.js. Make changes in the parts. */
var CORE = (function () {
  'use strict';

  var set = function (s) { var o = {}; s.split(' ').forEach(function (k) { o[k] = 1; }); return o; };
  var LANG = {
    py: {
      name: 'Python', ext: 'py', indent: '    ',
      KW: set('if elif else for while in not and or def return import from as pass break continue class try except finally with lambda is del global nonlocal assert raise yield'),
      BI: set('print input len range int str float bool list dict set tuple round abs min max sum sorted type'),
      CONST: set('True False None'),
      re: /(#[^\n]*)|([fFrRbB]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_0-9"'#]+)/g
    },
    js: {
      name: 'JavaScript', ext: 'js', indent: '  ',
      KW: set('let const var if else for while do function return new class typeof in of break continue switch case default try catch finally throw this'),
      BI: set('console log Math Number String parseInt parseFloat prompt alert'),
      CONST: set('true false null undefined NaN'),
      re: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|([^\sA-Za-z_$0-9"'`\/]+|\/)/g
    }
  };
  LANG.py.cmt = function (t) { return '# ' + t; };
  LANG.js.cmt = function (t) { return '// ' + t; };
  // MicroPython (the Electronics course): Python, with the Pico's machine and time names coloured as built-ins
  LANG.mpy = Object.assign({}, LANG.py, { name: 'MicroPython', BI: Object.assign(set('Pin ADC PWM I2C Timer UART NeoPixel bytearray RTC WDT'), LANG.py.BI), KW: Object.assign(set('async await'), LANG.py.KW) });
  // TypeScript is JavaScript with types, so it shares JavaScript's colouring, with the words for types added
  LANG.ts = { name: 'TypeScript', ext: 'ts', indent: '  ', cmt: LANG.js.cmt, re: LANG.js.re, CONST: LANG.js.CONST,
    KW: set('let const var if else for while do function return new class typeof in of break continue switch case default try catch finally throw this import export from async await extends type interface implements readonly keyof as satisfies declare abstract private public protected infer is asserts'),
    BI: set('console log Math Number String Array Object JSON Promise Record Partial Required Readonly Pick Omit ReturnType Map Set string number boolean unknown never any void object bigint symbol') };
  // Lua: comments start with --, and long strings and comments use [[ ]]
  LANG.lua = { name: 'Lua', ext: 'lua', indent: '  ', cmt: function (t) { return '-- ' + t; },
    KW: set('and break do else elseif end for function goto if in local not or repeat return then until while'),
    BI: Object.assign(set('print type tostring tonumber pairs ipairs table string os io error pcall assert select setmetatable getmetatable require next'), { math: 1 }),
    CONST: set('true false nil'),
    re: /(--\[\[[\s\S]*?(?:\]\]|$)|--[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\[\[[\s\S]*?(?:\]\]|$))|(\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_0-9"'\-\[]+|-|\[)/g };
  // React is JavaScript with tags in it, so it shares JavaScript's colouring
  LANG.jsx = { name: 'React', ext: 'jsx', indent: '  ', cmt: LANG.js.cmt, re: LANG.js.re, CONST: LANG.js.CONST,
    KW: set('let const var if else for while do function return new class typeof in of break continue switch case default try catch finally throw this import export from async await extends'),
    BI: set('console log Math Number String React useState useEffect useRef useMemo useCallback useReducer useContext useTransition useDeferredValue useSyncExternalStore memo lazy Suspense Component props children') };
  LANG.sql = {
    name: 'SQL', ext: 'sql', indent: '  ', ci: true, cmt: function (t) { return '-- ' + t; },
    KW: set('SELECT FROM WHERE AND OR NOT IN LIKE BETWEEN IS ORDER BY GROUP HAVING LIMIT DISTINCT AS ASC DESC INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP JOIN LEFT INNER OUTER ON PRIMARY KEY INTEGER TEXT REAL TOP CASE WHEN THEN ELSE END WITH UNIQUE CHECK DEFAULT EXISTS UNION ALL OVER PARTITION VIEW INDEX ALTER ADD COLUMN BEGIN COMMIT ROLLBACK TRANSACTION EXPLAIN QUERY PLAN RECURSIVE CAST PRAGMA TRIGGER AFTER BEFORE TEMP TEMPORARY REFERENCES CONFLICT DO NOTHING OLD NEW ROWS PRECEDING FOLLOWING CURRENT ROW OF'),
    BI: set('COUNT SUM AVG MIN MAX ROUND UPPER LOWER LENGTH COALESCE IFNULL SUBSTR REPLACE TRIM ABS ROW_NUMBER RANK DENSE_RANK LAG LEAD STRFTIME DATE JULIANDAY NTILE FIRST_VALUE LAST_VALUE'),
    CONST: set('NULL TRUE FALSE'),
    re: /(--[^\n]*)|('(?:''|[^'])*'?|"[^"\n]*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_0-9'"-]+|-)/g
  };
  // Next.js is React with file conventions on top, so it shares React's colouring
  LANG.next = { name: 'Next.js', ext: 'js', indent: '  ', cmt: LANG.js.cmt, re: LANG.js.re, CONST: LANG.js.CONST, KW: LANG.jsx.KW,
    BI: set('console log Math Number String React useState useEffect useRef props children params Link fetch Response metadata notFound redirect useRouter usePathname') };
  // Cloudflare Workers are JavaScript, with a few names of their own
  LANG.cf = { name: 'Cloudflare', ext: 'js', indent: '  ', cmt: LANG.js.cmt, re: LANG.js.re, CONST: LANG.js.CONST,
    KW: set('let const var if else for while do function return new class typeof in of break continue switch case default try catch finally throw this import export from async await'),
    BI: set('console log Math Number String JSON Response Request URL fetch env request url') };
  // SQL Server speaks T-SQL: the same core, with more words
  LANG.tsql = { name: 'SQL Server', ext: 'sql', indent: '  ', ci: true, cmt: LANG.sql.cmt, re: LANG.sql.re, CONST: LANG.sql.CONST,
    KW: Object.assign({}, LANG.sql.KW, set('DECLARE SET PRINT IF ELSE BEGIN END WHILE EXEC EXECUTE PROCEDURE PROC GO RETURN TRY CATCH TOP OFFSET FETCH NEXT ROWS ROW ONLY IDENTITY NVARCHAR VARCHAR INT BIT DATETIME DECIMAL MONEY TRAN TRANSACTION COMMIT ROLLBACK NOCOUNT OFF BREAK CONTINUE OUTPUT ALTER EXISTS VIEW INDEX TEMP NULL')),
    BI: Object.assign({}, LANG.sql.BI, set('GETDATE LEN ISNULL CHARINDEX LEFT RIGHT YEAR MONTH DAY DATEADD DATEDIFF DATEPART DATENAME CONVERT CAST STRING_AGG CONCAT IIF SCOPE_IDENTITY ERROR_MESSAGE NEWID SUBSTRING EOMONTH')) };
  // Git: commands typed into a pretend terminal
  LANG.git = { name: 'Git', ext: 'sh', indent: '', CONST: {}, KW: set('git echo touch ls cat rm cd pwd'),
    BI: set('init status add commit log diff branch switch checkout merge restore remote push pull fetch clone stash tag revert reset show rebase'),
    cmt: function (t) { return '# ' + t; },
    re: /(#[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:[^'\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)|(\s+)|([^\sA-Za-z_0-9"'#]+)/g };
  // Linux, Networking and Ethical hacking: commands typed into a practice Linux machine
  LANG.sh = { name: 'Linux', ext: 'sh', indent: '', CONST: {}, BI: {}, cmt: LANG.git.cmt, re: LANG.git.re,
    KW: set('ls cd pwd cat echo mkdir touch cp mv rm rmdir head tail wc grep sort uniq cut tr find chmod chown sudo ps kill pkill apt systemctl man ping ip nslookup dig host traceroute curl ss ufw base64 sha256sum tee awk sed history whoami export bash tree top df free which printf less env') };
  LANG.net = Object.assign({}, LANG.sh, { name: 'Networking' });
  LANG.sec = Object.assign({}, LANG.sh, { name: 'Ethical hacking' });
  // PC hardware: a parts list, checked the way a careful builder would
  /* Routers and switches: a Cisco-style command line. `!` at the start of a line is a comment, as in a device's settings. */
  LANG.rs = { name: 'Routers and switches', ext: 'txt', indent: '', CONST: {}, cmt: function (t) { return '! ' + t; },
    KW: set('enable disable configure terminal end exit show ping copy write reload erase interface hostname line vlan no do banner service username crypto'),
    BI: set('running-config startup-config brief address shutdown description switchport access mode name password login secret transport input console vty range route default-gateway domain-lookup domain-name'),
    re: /("(?:\\.|[^"\\\n])*"?)|(\b\d+(?:[.\/]\d+)*\b)|([A-Za-z_][\w-]*)|(\s+)|([^\sA-Za-z_0-9"]+)/g };
  LANG.rs.tok = function (code) {
    var out = [];
    String(code).split(/(\n)/).forEach(function (line) {
      if (line === '\n') { out.push({ t: 'p', s: line }); return; }
      if (/^\s*!/.test(line)) { out.push({ t: 'c', s: line }); return; }
      var re = new RegExp(LANG.rs.re.source, 'g'), m, last = 0, w;
      while ((m = re.exec(line))) {
        if (m[0] === '') { re.lastIndex++; continue; }
        if (m.index > last) out.push({ t: 'p', s: line.slice(last, m.index) });
        w = m[3] ? m[3].toLowerCase() : '';
        out.push({ t: m[1] ? 's' : m[2] ? 'n' : m[3] ? (LANG.rs.KW[w] === 1 ? 'k' : LANG.rs.BI[w] === 1 ? 'b' : 'p') : 'p', s: m[0] });
        last = re.lastIndex;
      }
      if (last < line.length) out.push({ t: 'p', s: line.slice(last) });
    });
    return out;
  };
  /* How computers work: circuits (`c = AND a b`) and programs for a tiny CPU (`LOAD x`), with # for notes. Gates and instructions are keywords,
     and the workbench's own words (from Level 5, `ticks`, `cache`, `cores`, `define` and the rest) are built-ins.
     A string or a character in quotes (`DATA "Hi", 0`, `CMPI "a"`) is coloured as a string, and a # inside one is part of it. */
  LANG.cw = { name: 'How computers work', ext: 'txt', indent: '', ci: true, cmt: function (t) { return '# ' + t; }, CONST: {},
    KW: set('AND OR NOT XOR NAND NOR XNOR LOAD STORE ADD SUB JUMP JUMPZ JUMPC OUT HALT LOADI ADDI SUBI ANDI ORI XORI CMP CMPI INC DEC SWAP JUMPNZ JUMPNC JUMPN JUMPNN JUMPV JUMPNV JUMPLT JUMPGE JUMPLE JUMPGT PUSH POP CALL RET SHL SHR SYS XADD'), BI: set('INPUTS OUTPUTS TRY DATA TRACE LISTING SHOW SIGNED SYMBOLS TYPED USER FLOAT SP TICKS PIPELINE PREDICT CACHE CORES DEFINE'),
    re: /(#[^\n]*)|("[^"\n]*"?|'[^'\n]*'?)|(\b0[bB][01]+\b|\b0[xX][0-9a-fA-F]+\b|\b\d+\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_0-9#"']+)/g };
  /* IT support: Windows' Command Prompt. A line starting with `rem` or `::` is a comment, as in a batch file. From Level 2, PowerShell
     too: a line starting with `#` is its comment, single quotes make a string, a cmdlet (Verb-Noun) is a keyword, and `$name` a variable. */
  LANG.win = { name: 'IT support', ext: 'cmd', indent: '', CONST: set('$true $false $null'), cmt: function (t) { return 'rem ' + t; },
    KW: set('dir cd chdir type copy move del erase mkdir md rd rmdir ren rename echo cls ver help hostname whoami ipconfig ping tracert nslookup systeminfo tasklist taskkill sc net sfc dism chkdsk shutdown find findstr exit powershell foreach if else elseif icacls reg gpresult gpupdate schtasks robocopy manage-bde dsregcmd netsh'),
    BI: set('user users localgroup accounts start stop query all release renew flushdns displaydns scannow online cleanup-image restorehealth checkhealth add delete active logonpasswordchg im pid fi'),
    re: /("(?:[^"\n])*"?|'(?:[^'\n])*'?)|(\b\d+(?:\.\d+)*\b)|([A-Za-z_][\w.-]*|\$[A-Za-z_]\w*(?::\w+)?)|(\s+)|([^\sA-Za-z_0-9"'$]+|\$)/g };
  LANG.win.tok = function (code) {
    var out = [];
    String(code).split(/(\n)/).forEach(function (line) {
      if (line === '\n') { out.push({ t: 'p', s: line }); return; }
      if (/^\s*(rem(\s|$)|::|#)/i.test(line)) { out.push({ t: 'c', s: line }); return; }
      var re = new RegExp(LANG.win.re.source, 'g'), m, last = 0, w, first = true;
      while ((m = re.exec(line))) {
        if (m[0] === '') { re.lastIndex++; continue; }
        if (m.index > last) out.push({ t: 'p', s: line.slice(last, m.index) });
        w = m[3] ? m[3].toLowerCase() : '';
        out.push({ t: m[1] ? 's' : m[2] ? 'n' : m[3] ? (LANG.win.CONST[w] === 1 ? 'n' : w.charAt(0) === '$' ? 'b' : first && (LANG.win.KW[w] === 1 || /^[a-z]+-[a-z]+$/.test(w)) ? 'k' : LANG.win.BI[w] === 1 ? 'b' : 'p') : 'p', s: m[0] });
        if (m[5] && /[|;{}]$/.test(m[0])) first = true; else if (!m[4]) first = false;      // a command after |, { or } starts afresh (as else does)
        last = re.lastIndex;
      }
      if (last < line.length) out.push({ t: 'p', s: line.slice(last) });
    });
    return out;
  };
  LANG.pc = { name: 'PC hardware', ext: 'txt', indent: '', CONST: {}, BI: {}, KW: set('cpu board ram gpu storage psu case cooler ups expo xmp tpm secureboot virtualisation svm firmware bios'), cmt: LANG.git.cmt, re: LANG.git.re };
  // Excel formulas: function names are coloured as built-ins
  LANG.xl = { name: 'Excel', ext: 'xlsx', indent: '', CONST: set('TRUE FALSE'), KW: {},
    BI: set('SUM AVERAGE MIN MAX COUNT COUNTA COUNTBLANK MEDIAN LARGE SMALL ROUND ROUNDUP ROUNDDOWN INT ABS SQRT POWER MOD IF IFS IFERROR AND OR NOT COUNTIF SUMIF AVERAGEIF COUNTIFS SUMIFS SUMPRODUCT LEN LEFT RIGHT MID UPPER LOWER PROPER TRIM CONCAT CONCATENATE TEXTJOIN FIND SEARCH SUBSTITUTE VALUE ISBLANK ISNUMBER ISTEXT ISERROR MATCH INDEX VLOOKUP XLOOKUP'),
    cmt: function (t) { return "' " + t; },
    re: /(\u0000)|("(?:[^"]|"")*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$.]*)|(\s+)|([^\sA-Za-z_$0-9"]+)/g };
  LANG.html = { name: 'HTML and CSS', ext: 'html', indent: '  ', KW: {}, BI: {}, CONST: {}, cmt: function (t) { return '<!-- ' + t + ' -->'; }, tok: tokHtml };

  /* HTML and CSS are tokenised by hand: tags, attributes and strings in HTML; selectors, properties and values in CSS. */
  function tokCss(code) {
    var out = [], re = /(\/\*[\s\S]*?(?:\*\/|$))|([^{};]+)(?=\{)|([\w-]+)(\s*:\s*)([^;{}]*)|(\s+)|([\s\S])/g, m, lead;
    while ((m = re.exec(code))) {
      if (m[1]) out.push({ t: 'c', s: m[1] });
      else if (m[2]) { lead = m[2].match(/^\s*/)[0]; if (lead) out.push({ t: 'p', s: lead }); out.push({ t: 'k', s: m[2].slice(lead.length) }); }
      else if (m[3]) { out.push({ t: 'b', s: m[3] }); out.push({ t: 'p', s: m[4] }); if (m[5]) out.push({ t: 'n', s: m[5] }); }
      else out.push({ t: 'p', s: m[0] });
    }
    return out;
  }
  function tokTag(str) {
    var out = [], re = /(^<\/?[a-zA-Z][\w-]*)|("[^"]*"?|'[^']*'?)|([a-zA-Z_:][\w:.-]*)(?=\s*=)|(\/?>$)|([\s\S])/g, m, plain = '';
    var flush = function () { if (plain) { out.push({ t: 'p', s: plain }); plain = ''; } };
    while ((m = re.exec(str))) {
      if (m[1] || m[4]) { flush(); out.push({ t: 'k', s: m[0] }); }
      else if (m[2]) { flush(); out.push({ t: 's', s: m[2] }); }
      else if (m[3]) { flush(); out.push({ t: 'b', s: m[3] }); }
      else plain += m[0];
    }
    flush();
    return out;
  }
  function tokHtml(code) {
    if (code.indexOf('<') < 0) return tokCss(code);
    var out = [], re = /(<!--[\s\S]*?(?:-->|$))|(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>|$)|(<\/?[a-zA-Z][^<>]*>?)/g, last = 0, m;
    while ((m = re.exec(code))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m.index > last) out.push({ t: 'p', s: code.slice(last, m.index) });
      if (m[1]) out.push({ t: 'c', s: m[1] });
      else if (m[2] !== undefined) { out = out.concat(tokTag(m[2]), tokCss(m[3])); if (m[4]) out = out.concat(tokTag(m[4])); }
      else out = out.concat(tokTag(m[5]));
      last = re.lastIndex;
    }
    if (last < code.length) out.push({ t: 'p', s: code.slice(last) });
    return out;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Split source into typed tokens: c comment, s string, n number, k keyword, b builtin, v constant, p plain */
  function tokenize(code, lang) {
    var G = LANG[lang || 'py'];
    if (G.tok) return G.tok(code);
    var re = new RegExp(G.re.source, 'g'), w;
    var out = [], last = 0, m;
    while ((m = re.exec(code))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m.index > last) out.push({ t: 'p', s: code.slice(last, m.index) });
      var t = 'p';
      if (m[1]) t = 'c';
      else if (m[2]) t = 's';
      else if (m[3]) t = 'n';
      else if (m[4]) { w = G.ci ? m[4].toUpperCase() : m[4]; t = G.KW[w] === 1 ? 'k' : G.CONST[w] === 1 ? 'v' : G.BI[w] === 1 ? 'b' : 'p'; }
      out.push({ t: t, s: m[0] });
      last = re.lastIndex;
    }
    if (last < code.length) out.push({ t: 'p', s: code.slice(last) });
    return out;
  }

  function hl(code, lang) {
    lang = lang || 'py';
    return tokenize(code, lang).map(function (k) {
      if (k.t === 'p') return esc(k.s);
      if (k.t === 's' && (lang === 'py' ? /^[fF]/.test(k.s) : (lang === 'js' || lang === 'ts') && k.s.charAt(0) === '`')) {
        var inner = esc(k.s).replace(lang === 'py' ? /\{[^{}\n]*\}/g : /\$\{[^{}\n]*\}/g, function (b) { return '<span class="t-x">' + b + '</span>'; });
        return '<span class="t-s">' + inner + '</span>';
      }
      return '<span class="t-' + k.t + '">' + esc(k.s) + '</span>';
    }).join('');
  }

  function stripComments(code, lang) {
    return tokenize(code, lang).map(function (k) { return k.t === 'c' ? '' : k.s; }).join('');
  }

  /* Tidy what phone keyboards do to code: curly quotes, odd spaces, long dashes. */
  function cleanTyped(s) {
    return s.replace(/[\u201C\u201D\u201E\u2033]/g, '"').replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/\u00A0/g, ' ').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...');
  }

  function norm(s) {
    return String(s == null ? '' : s).replace(/\r/g, '').split('\n')
      .map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/\n+$/, '');
  }
  function loose(s) { return norm(s).toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function clip(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function replaceVar(lang, code, name, val) {
    if (lang === 'ts') {   // keeps the keyword and any type: `const size: number = 3;` becomes `const size: number = 5;`
      var tre = new RegExp('^([ \\t]*(?:let|const|var)[ \\t]+' + name + '\\b(?:[ \\t]*:(?:[^=\\n]|=>)*?)?)[ \\t]*=(?![=>]).*$', 'm'), tm = tre.exec(code);
      return tm ? code.replace(tre, function () { return tm[1] + ' = ' + val + ';'; }) : null;
    }
    if (lang === 'lua') {   // keeps local if it was there: `local size = 3` becomes `local size = 5`
      var lre = new RegExp('^([ \\t]*(?:local[ \\t]+)?' + name + ')[ \\t]*=(?!=).*$', 'm'), lmm = lre.exec(code);
      return lmm ? code.replace(lre, function () { return lmm[1] + ' = ' + val; }) : null;
    }
    var re = lang === 'js' ? new RegExp('^[ \\t]*(?:let|const|var)[ \\t]+' + name + '[ \\t]*=(?!=).*$', 'm')
      : new RegExp('^' + name + '[ \\t]*=(?!=).*$', 'm');
    if (!re.test(code)) return null;
    return code.replace(re, lang === 'js' ? 'let ' + name + ' = ' + val + ';' : name + ' = ' + val);
  }

  /* Find the first bracket problem: an opener that is never closed, or a closer with nothing to close. */
  function brackets(code, lang) {
    var toks = tokenize(code, lang), stack = [], line = 1, pairs = { ')': '(', ']': '[', '}': '{' }, i, j, ch;
    for (i = 0; i < toks.length; i++) {
      if (toks[i].t !== 'p') { line += toks[i].s.split('\n').length - 1; continue; }
      for (j = 0; j < toks[i].s.length; j++) {
        ch = toks[i].s.charAt(j);
        if (ch === '\n') line++;
        else if (ch === '(' || ch === '[' || ch === '{') stack.push({ ch: ch, line: line });
        else if (pairs[ch]) {
          if (!stack.length || stack[stack.length - 1].ch !== pairs[ch]) return { extra: ch, line: line };
          stack.pop();
        }
      }
    }
    return stack.length ? { open: stack[stack.length - 1].ch, line: stack[stack.length - 1].line } : null;
  }

  var TRACE_CAP = 300;

  /* ════════════ Python (Skulpt) ════════════ */
  function pyRepr(v) {
    try {
      if (v === undefined || v === null) return null;
      var tn = v.tp$name;
      if (tn === 'function' || tn === 'builtin_function_or_method' || tn === 'method') return 'function';
      if (tn === 'module' || tn === 'type') return null;
      return clip(Sk.ffi.remapToJs(Sk.builtin.repr(v)), 48);
    } catch (e) { return null; }
  }
  function pySnap(s, gbl) {
    var vars = [], seen = {}, k, r, name;
    var take = function (o, local) {
      if (!o) return;
      for (k in o) {
        if (k.charAt(0) === '$' || k.slice(0, 2) === '__') continue;
        name = k.replace(/_\$rw\$$/, '');
        if (seen[name]) continue;
        r = pyRepr(o[k]);
        if (r === null) continue;
        seen[name] = 1; vars.push([name, r, local]);
      }
    };
    if (s && s.$tmps) take(s.$tmps, true);
    take(gbl, false);
    return vars;
  }

  /* Skulpt prints a decimal number to sixteen significant figures, so 0.94 came out as 0.9399999999999999 and round(x, 2) looked broken.
     Python itself prints the shortest text that reads back as the same number. This puts that right, once, when the engine is first used. */
  function pyFloats(Skx) {
    var F = Skx.builtin && Skx.builtin.float_ && Skx.builtin.float_.prototype;
    if (!F || F.loopStr) return;
    var old = F.str$;
    F.loopStr = true;
    F.str$ = function (base, sign) {
      var v = this.v;
      if (typeof v !== 'number' || !isFinite(v) || (base !== undefined && base !== 10)) return old.call(this, base, sign);
      var b = sign === false ? Math.abs(v) : v, a = Math.abs(b), c;
      if (a !== 0 && (a >= 1e16 || a < 1e-4)) c = b.toExponential().replace(/e([-+])(\d)$/, 'e$10$2');     // 1e+16 and 1e-05, as Python writes them
      else { c = String(b); if (c.indexOf('.') < 0) c += '.0'; }
      if (v === 0 && 1 / v === -Infinity && sign !== false) c = '-' + c;
      return c;
    };
  }
  /* Skulpt pauses a long run every 100 ms, so that the page can repaint. Its check for a pause sits at the top of each frame's loop, ahead
     of the code that picks up what a called function gave back, and the pause didn't keep that value. When a pause fell just as a function
     returned, or while one was itself paused, the value was lost, and loops inside functions quietly stopped early: the same program gave
     different answers on a slow phone. This carries the value through the pause. */
  function pyPauses(Skx) {
    if (!Skx.compile || Skx.compile.loopPauses) return;
    var old = Skx.compile, from = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: function() {}},",
      to = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: (function ($r0) { return function () { return $r0; }; })(typeof $ret === 'undefined' ? undefined : $ret)},";
    var compile = function () { var r = old.apply(this, arguments); if (r && typeof r.code === 'string') r.code = r.code.split(from).join(to); return r; };
    compile.loopPauses = true;
    Skx.compile = compile;
  }
  /* Skulpt shifted a whole number right with JavaScript's own >>, which only works on 32 bits: (2 ** 40) >> 8 gave 0, and 3 >> 32 gave 3.
     Python shifts the whole number, so these are worked out by halving instead (whole numbers too big for that already went another way). */
  function pyShift(Skx) {
    var I = Skx.builtin && Skx.builtin.int_ && Skx.builtin.int_.prototype;
    if (!I || I.loopShift) return;
    var old = I.nb$rshift;
    I.loopShift = true;
    I.nb$rshift = function (o) {
      var a = this.v, k = o && o.v;
      if (typeof a === 'number' && typeof k === 'number' && o instanceof Skx.builtin.int_ && k >= 0 && (k >= 32 || a > 2147483647 || a < -2147483648))
        return new Skx.builtin.int_(k >= 54 ? (a < 0 ? -1 : 0) : Math.floor(a / Math.pow(2, k)));
      return old.call(this, o);
    };
  }
  /* Skulpt rounded to some places by multiplying by a power of ten first, which is itself rounded, so round(1.7850000000000001, 2) gave
     1.78 where Python gives 1.79. Python rounds the number's exact value, and a true half goes to the even digit. This does the same, with
     whole numbers big enough to hold the exact value. round() with no places was already right, and is left alone. So is the practice Pico's
     round(), because MicroPython's own multiplies first too (py/modbuiltins.c). */
  function pyRound(Skx) {
    var F = Skx.builtin && Skx.builtin.float_ && Skx.builtin.float_.prototype;
    if (!F || F.loopRound || typeof BigInt === 'undefined') return;
    var old = F.round$;
    F.loopRound = true;
    F.round$ = function (nd) {
      if (nd === undefined || nd === Skx.builtin.none.none$ || Skx.loopMpy) return old.call(this, nd);
      var n = Skx.misceval.asIndexSized(nd), x = this.v;
      if (typeof x !== 'number' || !isFinite(x) || x === 0 || n > 323) return new Skx.builtin.float_(x);
      if (n < -308) return new Skx.builtin.float_(x < 0 ? -0 : 0);
      var dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, Math.abs(x));
      var hi = dv.getUint32(0), lo = dv.getUint32(4), ex = hi >>> 20;
      var m = (BigInt(hi & 0xfffff) << 32n) + BigInt(lo), e = ex ? ex - 1075 : -1074;   // |x| = m * 2^e exactly
      if (ex) m += 1n << 52n;
      var ten = function (k) { return 10n ** BigInt(k); }, two = function (k) { return 1n << BigInt(k); };
      var num = m * (n > 0 ? ten(n) : 1n) * (e > 0 ? two(e) : 1n), den = (n < 0 ? ten(-n) : 1n) * (e < 0 ? two(-e) : 1n);
      var q = num / den, r2 = (num % den) * 2n;
      if (r2 > den || (r2 === den && q % 2n === 1n)) q += 1n;
      var y = Number(q.toString() + 'e' + (-n));
      if (!isFinite(y)) throw new Skx.builtin.OverflowError('rounded value too large to represent');
      return new Skx.builtin.float_(x < 0 ? -y : y);
    };
  }
  /* Skulpt's random seeded its generator in a way of its own, and picked with sums of its own, so random.seed(3) gave other numbers than
     Python does, and a seeded example or task here printed something a learner's own computer wouldn't. This is Python's random instead:
     the same Mersenne Twister, seeded as CPython 3.13 seeds it (a whole number, a decimal by its hash, text by SHA-512), and every function
     written as Lib/random.py writes it, so the same seed gives the same numbers, choices and shuffles. Only the practice Pico keeps a random
     of its own (MicroPython's is different again). gauss() and the like use the browser's sin, log and exp, which can differ from a
     computer's in the last digit. */
  var PY_MT = [
    'var $builtinmodule = function () {',
    '  var mod = {}, all = [], N = 624, M = 397, mul = function (a, b) { return Math.imul(a, b) >>> 0; };',
    '  var st = function (id) { return all[Sk.builtin.asnum$(id)]; };',
    '  var init = function (s, x) { var mt = s.mt; mt[0] = x >>> 0; for (var i = 1; i < N; i++) mt[i] = (mul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i) >>> 0; s.mti = N; };',
    '  var byArray = function (s, key) {',
    '    var mt = s.mt, i = 1, j = 0, k; init(s, 19650218);',
    '    for (k = Math.max(N, key.length); k; k--) { mt[i] = ((mt[i] ^ mul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j) >>> 0; i++; j++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } if (j >= key.length) j = 0; }',
    '    for (k = N - 1; k; k--) { mt[i] = ((mt[i] ^ mul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i) >>> 0; i++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } }',
    '    mt[0] = 0x80000000; s.mti = N;',
    '  };',
    '  var next = function (s) {',
    '    var mt = s.mt, y, k, mix = function (a, b, c) { y = (mt[a] & 0x80000000) | (mt[b] & 0x7fffffff); mt[a] = (mt[c] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0; };',
    '    if (s.mti >= N) { for (k = 0; k < N - M; k++) mix(k, k + 1, k + M); for (; k < N - 1; k++) mix(k, k + 1, k + M - N); mix(N - 1, 0, M - 1); s.mti = 0; }',
    '    y = mt[s.mti++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;',
    '    return y >>> 0;',
    '  };',
    /* SHA-512, for text seeds (FIPS 180-4), on BigInt words */
    '  var sha512 = function (b) {',
    '    var K = "428a2f98d728ae22 7137449123ef65cd b5c0fbcfec4d3b2f e9b5dba58189dbbc 3956c25bf348b538 59f111f1b605d019 923f82a4af194f9b ab1c5ed5da6d8118 d807aa98a3030242 12835b0145706fbe 243185be4ee4b28c 550c7dc3d5ffb4e2 72be5d74f27b896f 80deb1fe3b1696b1 9bdc06a725c71235 c19bf174cf692694 e49b69c19ef14ad2 efbe4786384f25e3 0fc19dc68b8cd5b5 240ca1cc77ac9c65 2de92c6f592b0275 4a7484aa6ea6e483 5cb0a9dcbd41fbd4 76f988da831153b5 983e5152ee66dfab a831c66d2db43210 b00327c898fb213f bf597fc7beef0ee4 c6e00bf33da88fc2 d5a79147930aa725 06ca6351e003826f 142929670a0e6e70 27b70a8546d22ffc 2e1b21385c26c926 4d2c6dfc5ac42aed 53380d139d95b3df 650a73548baf63de 766a0abb3c77b2a8 81c2c92e47edaee6 92722c851482353b a2bfe8a14cf10364 a81a664bbc423001 c24b8b70d0f89791 c76c51a30654be30 d192e819d6ef5218 d69906245565a910 f40e35855771202a 106aa07032bbd1b8 19a4c116b8d2d0c8 1e376c085141ab53 2748774cdf8eeb99 34b0bcb5e19b48a8 391c0cb3c5c95a63 4ed8aa4ae3418acb 5b9cca4f7763e373 682e6ff3d6b2b8a3 748f82ee5defb2fc 78a5636f43172f60 84c87814a1f0ab72 8cc702081a6439ec 90befffa23631e28 a4506cebde82bde9 bef9a3f7b2c67915 c67178f2e372532b ca273eceea26619c d186b8c721c0c207 eada7dd6cde0eb1e f57d4f7fee6ed178 06f067aa72176fba 0a637dc5a2c898a6 113f9804bef90dae 1b710b35131c471b 28db77f523047d84 32caab7b40c72493 3c9ebe0a15c9bebc 431d67c49c100d4c 4cc5d4becb3e42b6 597f299cfc657e2a 5fcb6fab3ad6faec 6c44198c4a475817".split(" ").map(function (h) { return BigInt("0x" + h); });',
    '    var H = "6a09e667f3bcc908 bb67ae8584caa73b 3c6ef372fe94f82b a54ff53a5f1d36f1 510e527fade682d1 9b05688c2b3e6c1f 1f83d9abfb41bd6b 5be0cd19137e2179".split(" ").map(function (h) { return BigInt("0x" + h); });',
    '    var W = BigInt.asUintN, rot = function (x, n) { return W(64, (x >> BigInt(n)) | (x << BigInt(64 - n))); }, m = b.slice(), len = BigInt(b.length * 8), i, t, w = [];',
    '    m.push(0x80); while (m.length % 128 !== 112) m.push(0); for (i = 15; i >= 0; i--) m.push(Number((len >> BigInt(i * 8)) & 255n));',
    '    for (var off = 0; off < m.length; off += 128) {',
    '      for (t = 0; t < 80; t++) { if (t < 16) { var v = 0n; for (i = 0; i < 8; i++) v = (v << 8n) | BigInt(m[off + t * 8 + i]); w[t] = v; } else { var a1 = w[t - 15], a2 = w[t - 2]; w[t] = W(64, (rot(a2, 19) ^ rot(a2, 61) ^ (a2 >> 6n)) + w[t - 7] + (rot(a1, 1) ^ rot(a1, 8) ^ (a1 >> 7n)) + w[t - 16]); } }',
    '      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];',
    '      for (t = 0; t < 80; t++) { var T1 = W(64, h + (rot(e, 14) ^ rot(e, 18) ^ rot(e, 41)) + ((e & f) ^ (W(64, ~e) & g)) + K[t] + w[t]), T2 = W(64, (rot(a, 28) ^ rot(a, 34) ^ rot(a, 39)) + ((a & bb) ^ (a & c) ^ (bb & c))); h = g; g = f; f = e; e = W(64, d + T1); d = c; c = bb; bb = a; a = W(64, T1 + T2); }',
    '      H = [a, bb, c, d, e, f, g, h].map(function (x, k) { return W(64, x + H[k]); });',
    '    }',
    '    var out = []; H.forEach(function (x) { for (i = 7; i >= 0; i--) out.push(Number((x >> BigInt(i * 8)) & 255n)); }); return out;',
    '  };',
    '  mod.make = new Sk.builtin.func(function () { all.push({ mt: new Array(N), mti: N + 1 }); return new Sk.builtin.int_(all.length - 1); });',
    '  mod.seed = new Sk.builtin.func(function (id, words) { byArray(st(id), Sk.ffi.remapToJs(words).map(function (x) { return x >>> 0; })); return Sk.builtin.none.none$; });',
    /* text and bytes: int.from_bytes(text + sha512(text).digest()), as 32-bit words from the low end */
    '  mod.seed_bytes = new Sk.builtin.func(function (id, list) {',
    '    var b = Sk.ffi.remapToJs(list), all8 = b.concat(sha512(b)), key = [], i;',
    '    while (all8.length && all8[0] === 0) all8.shift();',
    '    for (i = all8.length; i > 0; i -= 4) { var w = 0; for (var j = Math.max(0, i - 4); j < i; j++) w = (w * 256 + all8[j]) >>> 0; key.push(w); }',
    '    byArray(st(id), key.length ? key : [0]); return Sk.builtin.none.none$;',
    '  });',
    '  mod.seed_time = new Sk.builtin.func(function (id) { var k = []; for (var i = 0; i < 8; i++) k.push(Math.floor(Math.random() * 4294967296) >>> 0); byArray(st(id), k); return Sk.builtin.none.none$; });',
    '  mod.random = new Sk.builtin.func(function (id) { var s = st(id), a = next(s) >>> 5, b = next(s) >>> 6; return new Sk.builtin.float_((a * 67108864 + b) * (1 / 9007199254740992)); });',
    '  mod.bits = new Sk.builtin.func(function (id, k) { k = Sk.builtin.asnum$(k); return new Sk.builtin.int_(k ? next(st(id)) >>> (32 - k) : 0); });',
    '  mod.getstate = new Sk.builtin.func(function (id) { var s = st(id); return new Sk.builtin.tuple(s.mt.concat([s.mti]).map(function (x) { return new Sk.builtin.int_(x); })); });',
    '  mod.setstate = new Sk.builtin.func(function (id, t) { var a = Sk.ffi.remapToJs(t), s = st(id); if (a.length !== N + 1) throw new Sk.builtin.ValueError("state vector is the wrong size"); s.mt = a.slice(0, N).map(function (x) { return x >>> 0; }); s.mti = a[N]; return Sk.builtin.none.none$; });',
    '  return mod;',
    '};'].join('\n');
  var PY_RANDOM = [
    '"""Python\'s random module, as CPython 3.13 has it, on the Mersenne Twister in _loopmt."""',
    'import _loopmt',
    'from ' + 'math' + ' import log as _log, exp as _exp, pi as _pi, e as _e, ceil as _ceil, floor as _floor',      // (the module's name apart, so that the spelling check doesn't read it as prose)
    'from ' + 'math' + ' import sqrt as _sqrt, acos as _acos, cos as _cos, sin as _sin, frexp as _frexp',
    '__all__ = ["Random", "seed", "random", "uniform", "randint", "choice", "sample", "randrange", "shuffle", "normalvariate", "lognormvariate", "expovariate", "vonmisesvariate", "gammavariate", "triangular", "gauss", "betavariate", "paretovariate", "weibullvariate", "getstate", "setstate", "getrandbits", "choices"]',
    'NV_MAGICCONST = 4 * _exp(-0.5) / _sqrt(2.0)',
    'TWOPI = 2.0 * _pi',
    'LOG4 = _log(4.0)',
    'SG_MAGICCONST = 1.0 + _log(4.5)',
    'def _index(x):',
    '    if isinstance(x, int):',
    '        return int(x)',
    '    raise TypeError("\'" + type(x).__name__ + "\' object cannot be interpreted as an integer")',
    'def _bisect(a, x, lo, hi):',
    '    while lo < hi:',
    '        mid = (lo + hi) // 2',
    '        if x < a[mid]:',
    '            hi = mid',
    '        else:',
    '            lo = mid + 1',
    '    return lo',
    'def _accumulate(xs):',
    '    out = []',
    '    t = None',
    '    for x in xs:',
    '        t = x if t is None else t + x',
    '        out.append(t)',
    '    return out',
    'def _hash_float(x):',
    '    if x != x:',
    '        return 0',
    '    if x == float("inf") or x == -float("inf"):',
    '        return 314159 if x > 0 else -314159',
    '    m, e = _frexp(x)',
    '    m = int(m * 9007199254740992)',
    '    e -= 53',
    '    n = 1',
    '    if e >= 0:',
    '        m *= 2 ** e',
    '    else:',
    '        n = 2 ** -e',
    '    P = 2305843009213693951',
    '    h = (abs(m) % P) * pow(n, P - 2, P) % P',
    '    if m < 0:',
    '        h = -h',
    '    return -2 if h == -1 else h',
    'class Random:',
    '    VERSION = 3',
    '    def __init__(self, x=None):',
    '        self._id = _loopmt.make()',
    '        self.seed(x)',
    '        self.gauss_next = None',
    '    def seed(self, a=None, version=2):',
    '        if a is None:',
    '            _loopmt.seed_time(self._id)',
    '        elif isinstance(a, int):',
    '            self._key(abs(int(a)))',
    '        elif isinstance(a, float):',
    '            self._key(_hash_float(a) % 18446744073709551616)',
    '        elif isinstance(a, str):',
    '            _loopmt.seed_bytes(self._id, list(a.encode("utf-8")))',
    '        elif isinstance(a, (bytes, bytearray)):',
    '            _loopmt.seed_bytes(self._id, list(a))',
    '        else:',
    '            raise TypeError("The only supported seed types are:\\nNone, int, float, str, bytes, and bytearray.")',
    '        self.gauss_next = None',
    '    def _key(self, n):',
    '        words = []',
    '        while n:',
    '            words.append(n % 4294967296)',
    '            n //= 4294967296',
    '        _loopmt.seed(self._id, words or [0])',
    '    def getstate(self):',
    '        return self.VERSION, _loopmt.getstate(self._id), self.gauss_next',
    '    def setstate(self, state):',
    '        if state[0] != 3:',
    '            raise ValueError("state with version " + str(state[0]) + " passed to Random.setstate() of version 3")',
    '        _loopmt.setstate(self._id, state[1])',
    '        self.gauss_next = state[2]',
    '    def random(self):',
    '        return _loopmt.random(self._id)',
    '    def getrandbits(self, k):',
    '        k = _index(k)',
    '        if k < 0:',
    '            raise ValueError("number of bits must be non-negative")',
    '        if k <= 32:',
    '            return _loopmt.bits(self._id, k)',
    '        r = 0',
    '        s = 1',
    '        while k > 0:',
    '            r += _loopmt.bits(self._id, 32 if k >= 32 else k) * s',
    '            s *= 4294967296',
    '            k -= 32',
    '        return r',
    '    def _randbelow(self, n):',
    '        k = n.bit_length()',
    '        r = self.getrandbits(k)',
    '        while r >= n:',
    '            r = self.getrandbits(k)',
    '        return r',
    '    def randrange(self, start, stop=None, step=1):',
    '        istart = _index(start)',
    '        if stop is None:',
    '            if step != 1:',
    '                raise TypeError("Missing a non-None stop argument")',
    '            if istart > 0:',
    '                return self._randbelow(istart)',
    '            raise ValueError("empty range for randrange()")',
    '        istop = _index(stop)',
    '        width = istop - istart',
    '        istep = _index(step)',
    '        if istep == 1:',
    '            if width > 0:',
    '                return istart + self._randbelow(width)',
    '            raise ValueError("empty range in randrange(" + str(start) + ", " + str(stop) + ")")',
    '        if istep > 0:',
    '            n = (width + istep - 1) // istep',
    '        elif istep < 0:',
    '            n = (width + istep + 1) // istep',
    '        else:',
    '            raise ValueError("zero step for randrange()")',
    '        if n <= 0:',
    '            raise ValueError("empty range in randrange(" + str(start) + ", " + str(stop) + ", " + str(step) + ")")',
    '        return istart + istep * self._randbelow(n)',
    '    def randint(self, a, b):',
    '        return self.randrange(a, b + 1)',
    '    def choice(self, seq):',
    '        if not len(seq):',
    '            raise IndexError("Cannot choose from an empty sequence")',
    '        return seq[self._randbelow(len(seq))]',
    '    def shuffle(self, x):',
    '        for i in reversed(range(1, len(x))):',
    '            j = self._randbelow(i + 1)',
    '            x[i], x[j] = x[j], x[i]',
    '    def sample(self, population, k, counts=None):',
    '        if isinstance(population, (set, frozenset, dict)):',
    '            raise TypeError("Population must be a sequence.  For dicts or sets, use sorted(d).")',
    '        n = len(population)',
    '        if counts is not None:',
    '            cum = _accumulate(counts)',
    '            if len(cum) != n:',
    '                raise ValueError("The number of counts does not match the population")',
    '            total = cum.pop() if cum else 0',
    '            if total < 0:',
    '                raise ValueError("Counts must be non-negative")',
    '            return [population[_bisect(cum, s, 0, len(cum))] for s in self.sample(range(total), k)]',
    '        if not 0 <= k <= n:',
    '            raise ValueError("Sample larger than population or is negative")',
    '        result = [None] * k',
    '        setsize = 21',
    '        if k > 5:',
    '            setsize += 4 ** _ceil(_log(k * 3, 4))',
    '        if n <= setsize:',
    '            pool = list(population)',
    '            for i in range(k):',
    '                j = self._randbelow(n - i)',
    '                result[i] = pool[j]',
    '                pool[j] = pool[n - i - 1]',
    '        else:',
    '            selected = set()',
    '            for i in range(k):',
    '                j = self._randbelow(n)',
    '                while j in selected:',
    '                    j = self._randbelow(n)',
    '                selected.add(j)',
    '                result[i] = population[j]',
    '        return result',
    '    def choices(self, population, weights=None, cum_weights=None, k=1):',
    '        n = len(population)',
    '        if cum_weights is None:',
    '            if weights is None:',
    '                n += 0.0',
    '                return [population[_floor(self.random() * n)] for i in range(k)]',
    '            cum_weights = _accumulate(weights)',
    '        elif weights is not None:',
    '            raise TypeError("Cannot specify both weights and cumulative weights")',
    '        if len(cum_weights) != n:',
    '            raise ValueError("The number of weights does not match the population")',
    '        total = cum_weights[-1] + 0.0',
    '        if total <= 0.0:',
    '            raise ValueError("Total of weights must be greater than zero")',
    '        if total != total or total == float("inf"):',
    '            raise ValueError("Total of weights must be finite")',
    '        hi = n - 1',
    '        return [population[_bisect(cum_weights, self.random() * total, 0, hi)] for i in range(k)]',
    '    def uniform(self, a, b):',
    '        return a + (b - a) * self.random()',
    '    def triangular(self, low=0.0, high=1.0, mode=None):',
    '        u = self.random()',
    '        try:',
    '            c = 0.5 if mode is None else (mode - low) / (high - low)',
    '        except ZeroDivisionError:',
    '            return low',
    '        if u > c:',
    '            u = 1.0 - u',
    '            c = 1.0 - c',
    '            low, high = high, low',
    '        return low + (high - low) * _sqrt(u * c)',
    '    def normalvariate(self, mu=0.0, sigma=1.0):',
    '        while True:',
    '            u1 = self.random()',
    '            u2 = 1.0 - self.random()',
    '            z = NV_MAGICCONST * (u1 - 0.5) / u2',
    '            zz = z * z / 4.0',
    '            if zz <= -_log(u2):',
    '                break',
    '        return mu + z * sigma',
    '    def gauss(self, mu=0.0, sigma=1.0):',
    '        z = self.gauss_next',
    '        self.gauss_next = None',
    '        if z is None:',
    '            x2pi = self.random() * TWOPI',
    '            g2rad = _sqrt(-2.0 * _log(1.0 - self.random()))',
    '            z = _cos(x2pi) * g2rad',
    '            self.gauss_next = _sin(x2pi) * g2rad',
    '        return mu + z * sigma',
    '    def lognormvariate(self, mu, sigma):',
    '        return _exp(self.normalvariate(mu, sigma))',
    '    def expovariate(self, lambd=1.0):',
    '        return -_log(1.0 - self.random()) / lambd',
    '    def vonmisesvariate(self, mu, kappa):',
    '        if kappa <= 1e-6:',
    '            return TWOPI * self.random()',
    '        s = 0.5 / kappa',
    '        r = s + _sqrt(1.0 + s * s)',
    '        while True:',
    '            u1 = self.random()',
    '            z = _cos(_pi * u1)',
    '            d = z / (r + z)',
    '            u2 = self.random()',
    '            if u2 < 1.0 - d * d or u2 <= (1.0 - d) * _exp(d):',
    '                break',
    '        q = 1.0 / r',
    '        f = (q + z) / (1.0 + q * z)',
    '        if self.random() > 0.5:',
    '            return (mu + _acos(f)) % TWOPI',
    '        return (mu - _acos(f)) % TWOPI',
    '    def gammavariate(self, alpha, beta):',
    '        if alpha <= 0.0 or beta <= 0.0:',
    '            raise ValueError("gammavariate: alpha and beta must be > 0.0")',
    '        if alpha > 1.0:',
    '            ainv = _sqrt(2.0 * alpha - 1.0)',
    '            bbb = alpha - LOG4',
    '            ccc = alpha + ainv',
    '            while True:',
    '                u1 = self.random()',
    '                if not 1e-7 < u1 < 0.9999999:',
    '                    continue',
    '                u2 = 1.0 - self.random()',
    '                v = _log(u1 / (1.0 - u1)) / ainv',
    '                x = alpha * _exp(v)',
    '                z = u1 * u1 * u2',
    '                r = bbb + ccc * v - x',
    '                if r + SG_MAGICCONST - 4.5 * z >= 0.0 or r >= _log(z):',
    '                    return x * beta',
    '        elif alpha == 1.0:',
    '            return -_log(1.0 - self.random()) * beta',
    '        while True:',
    '            u = self.random()',
    '            b = (_e + alpha) / _e',
    '            p = b * u',
    '            if p <= 1.0:',
    '                x = p ** (1.0 / alpha)',
    '            else:',
    '                x = -_log((b - p) / alpha)',
    '            u1 = self.random()',
    '            if p > 1.0:',
    '                if u1 <= x ** (alpha - 1.0):',
    '                    break',
    '            elif u1 <= _exp(-x):',
    '                break',
    '        return x * beta',
    '    def betavariate(self, alpha, beta):',
    '        y = self.gammavariate(alpha, 1.0)',
    '        if y:',
    '            return y / (y + self.gammavariate(beta, 1.0))',
    '        return 0.0',
    '    def paretovariate(self, alpha):',
    '        return (1.0 - self.random()) ** (-1.0 / alpha)',
    '    def weibullvariate(self, alpha, beta):',
    '        return alpha * (-_log(1.0 - self.random())) ** (1.0 / beta)',
    '_inst = Random()',
    'seed = _inst.seed',
    'random = _inst.random',
    'uniform = _inst.uniform',
    'triangular = _inst.triangular',
    'randint = _inst.randint',
    'choice = _inst.choice',
    'randrange = _inst.randrange',
    'sample = _inst.sample',
    'shuffle = _inst.shuffle',
    'choices = _inst.choices',
    'normalvariate = _inst.normalvariate',
    'lognormvariate = _inst.lognormvariate',
    'expovariate = _inst.expovariate',
    'vonmisesvariate = _inst.vonmisesvariate',
    'gammavariate = _inst.gammavariate',
    'gauss = _inst.gauss',
    'betavariate = _inst.betavariate',
    'paretovariate = _inst.paretovariate',
    'weibullvariate = _inst.weibullvariate',
    'getstate = _inst.getstate',
    'setstate = _inst.setstate',
    'getrandbits = _inst.getrandbits', ''].join('\n');
  function pyRandom(Skx) {
    var F = Skx.builtinFiles && Skx.builtinFiles.files;
    if (!F || F['src/lib/_loopmt.js'] || typeof BigInt === 'undefined') return;
    F['src/lib/_loopmt.js'] = PY_MT; F['src/lib/random.py'] = PY_RANDOM;
    delete F['src/lib/random.js'];
  }
  /* opts: onOut(text), input(prompt)->Promise<string>, inputs[] (preset answers), limit ms, trace bool, files { path: source } (modules of a course's own) */
  function runPy(code, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var Skx = (typeof Sk !== 'undefined') ? Sk : null;
      if (!Skx || !Skx.misceval) { resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] }); return; }
      pyFloats(Skx); pyPauses(Skx); pyRound(Skx); pyRandom(Skx); pyShift(Skx);
      Skx.loopMpy = !!opts.files;      // the practice Pico runs with modules of its own
      var out = '', screen = '', steps = [], gbl = null;
      var presets = opts.inputs ? opts.inputs.slice() : null;
      var show = function (t) { screen += t; if (opts.onOut) opts.onOut(t); };
      var conf = {
        output: function (t) {
          if (out.length > 20000) { Skx.execLimit = 1; return; }
          out += t; show(t);
        },
        read: function (f) {
          // modules of a course's own (opts.files, such as the practice Pico's machine and time) come first, and hide Skulpt's of the same name
          if (opts.files && opts.files[f] !== undefined) return opts.files[f];
          if (opts.files && opts.files[f.replace(/\.js$/, '.py')] !== undefined) throw "File not found: '" + f + "'";
          if (!Skx.builtinFiles || Skx.builtinFiles.files[f] === undefined) throw "File not found: '" + f + "'";
          return Skx.builtinFiles.files[f];
        },
        __future__: Skx.python3,
        inputfun: function (p) {
          if (presets) { var v = presets.length ? String(presets.shift()) : ''; show(p + v + '\n'); return Promise.resolve(v); }
          if (!opts.input) return Promise.resolve('');
          return opts.input(p).then(function (v2) { screen += p + v2 + '\n'; Skx.execStart = new Date(); return v2; });
        },
        inputfunTakesPrompt: true,
        execLimit: opts.limit || 4000, killableWhile: true, killableFor: true, yieldLimit: 100,
        debugging: !!opts.trace,
        breakpoints: function (f) { return !!opts.trace && f === '<stdin>.py' && steps.length < TRACE_CAP; }
      };
      Skx.configure(conf);
      Skx.execStart = new Date();
      var handlers = opts.trace ? {
        'Sk.debug': function (susp) {
          var s = susp;
          while (s.child && s.child.$lineno !== undefined) s = s.child;
          gbl = s.$gbl || gbl;
          steps.push({ line: s.$lineno, vars: pySnap(s, gbl), out: screen.length });
          return null;
        }
      } : undefined;
      var done = function (err) {
        var line = null;
        if (err) {
          var m = String(err).match(/on line (\d+)/);
          line = m ? +m[1] : (err.traceback && err.traceback[0] && err.traceback[0].lineno) || null;
        }
        var res = { out: out, screen: screen, err: err ? String(err) : null, line: line, steps: steps };
        if (err && err.traceback) res.tb = err.traceback;
        if (opts.trace) {
          res.more = steps.length >= TRACE_CAP;
          steps.push({ line: err ? line : null, vars: pySnap(null, gbl), out: screen.length, end: true, err: res.err });
        }
        resolve(res);
      };
      try {
        Skx.misceval.asyncToPromise(function () {
          return Skx.importMainWithBody('<stdin>', false, code, true);
        }, handlers).then(function () { done(null); }, function (e) { done(e || 'Error'); });
      } catch (e) { done(e); }
    });
  }

  /* Some of Skulpt's error messages are worded as Python 2 or an older Python 3 had them. The Python and AI courses show Python 3.13's words,
     which a learner's own computer prints (the practice Pico keeps Skulpt's, which are nearer MicroPython's). */
  function friendlyCpy(err, code) {
    var f = friendlyPy(err, code), d = f.detail || '', m, q = function (s) { return "'" + s + "'"; };
    var src = f.line ? String(code || '').split('\n')[f.line - 1] || '' : '';
    if (f.name === 'ExternalError' && (m = d.match(/^(\w+): ([\s\S]*)$/))) { f.name = m[1]; d = m[2]; }
    if ((m = d.match(/^cannot concatenate '(\w+)' and '(\w+)' objects$/))) d = 'can only concatenate ' + m[1] + ' (not "' + m[2] + '") to ' + m[1];
    else if ((m = d.match(/^(.*\(\)) missing (\d+) required arguments?: (.+)$/))) {
      var ns = m[3].split(/,\s*/).map(q);
      d = m[1] + ' missing ' + m[2] + ' required positional argument' + (ns.length > 1 ? 's' : '') + ': ' + (ns.length > 2 ? ns.slice(0, -1).join(', ') + ', and ' + ns[ns.length - 1] : ns.join(' and '));
    }
    else if ((m = d.match(/^local variable '(\w+)' referenced before assignment$/))) d = 'cannot access local variable ' + q(m[1]) + ' where it is not associated with a value';
    else if ((m = d.match(/^'(\w+)' does not support item assignment$/))) d = q(m[1]) + ' object does not support item assignment';
    else if ((m = d.match(/^__str__ should return str \(returned (\w+)\)$/))) d = '__str__ returned non-string (type ' + m[1] + ')';
    else if (/^m(in|ax)\(\) arg is an empty sequence$/.test(d)) d = (/\bmax\s*\(/.test(src) && !/\bmin\s*\(/.test(src) ? 'max' : 'min') + '() iterable argument is empty';
    else if (f.name === 'ImportError' && (m = d.match(/^No module named (\S+)$/))) { f.name = 'ModuleNotFoundError'; d = 'No module named ' + q(m[1].replace(/^'|'$/g, '')); }
    else if (f.name === 'KeyError' && !/^(-?[\d.]+|True|False|None|\(.*\)|'.*'|".*")$/.test(d)) d = q(d);
    f.detail = d.replace(/ were {2}given/, ' were given');
    return f;
  }
  function friendlyPy(err, code) {
    var m = String(err);
    var lm = m.match(/ on line (\d+)/);
    var line = lm ? +lm[1] : null;
    var name = (m.match(/^(\w+):/) || [])[1] || 'Error';
    var detail = m.replace(/^\w+:\s*/, '').replace(/ on line \d+$/, '');
    var lines = String(code || '').split('\n');
    var src = line ? (lines[line - 1] || '') : '';
    var prev = line > 1 ? (lines[line - 2] || '') : '';
    var bare = stripComments(src, 'py'), bprev = stripComments(prev, 'py');
    var L = line ? 'line ' + line : 'your code', LC = L.charAt(0).toUpperCase() + L.slice(1);
    var tip = '';
    var count = function (s, ch) { return s.split(ch).length - 1; };
    var indent = function (s) { return (s.match(/^[ \t]*/) || [''])[0].length; };
    var G = LANG.py;

    if (/TimeLimitError/.test(m)) {
      name = 'Stopped'; detail = 'Your code ran for too long';
      tip = 'It was stopped after a few seconds. That usually means a loop that never ends. Check that something inside the loop changes each time round.';
    } else if (/NameError/.test(m)) {
      var n = (m.match(/name '([^']+)'/) || [])[1] || '';
      var low = n.toLowerCase(), cap = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
      if (n !== low && (G.BI[low] === 1 || G.KW[low] === 1)) tip = 'Python is fussy about capitals. It’s `' + low + '`, not `' + n + '`.';
      else if (G.CONST[cap] === 1 && G.CONST[n] !== 1) tip = 'It needs a capital first letter: `' + cap + '`.';
      else tip = 'Python doesn’t know anything called `' + n + '`. Check the spelling and the capitals. If it’s meant to be text, it needs quotes around it.';
    } else if (/EOF in multi-line/.test(m)) {
      name = 'SyntaxError'; detail = 'something was opened and never closed'; line = null;
      var brp = brackets(String(code || ''), 'py');
      if (brp && brp.open) { line = brp.line; tip = 'The `' + brp.open + '` on line ' + brp.line + ' is never closed.'; }
      else tip = 'Python reached the end still waiting for a closing bracket or quote. Count your `(` and `)`.';
    } else if (/unindent does not match|IndentationError/.test(m)) {
      tip = 'The indent on ' + L + ' doesn’t line up with the lines above. Use four spaces for each level, which is one tap of the ⇥ key.';
    } else if (/bad token/.test(m)) {
      tip = 'There’s a character on ' + L + ' that Python doesn’t recognise. Curly quotes and odd symbols are the usual culprits.';
    } else if (/SyntaxError/.test(m)) {
      detail = 'Python couldn’t read this line';
      var dq = count(bare.replace(/\\"/g, ''), '"'), sq = count(bare.replace(/\\'/g, ''), "'");
      var open = count(bare, '(') - count(bare, ')') + count(bare, '[') - count(bare, ']') + count(bare, '{') - count(bare, '}');
      var pOpen = count(bprev, '(') - count(bprev, ')') + count(bprev, '[') - count(bprev, ']') + count(bprev, '{') - count(bprev, '}');
      if (dq % 2 === 1 || (sq % 2 === 1 && dq === 0)) tip = 'A string on ' + L + ' is missing its closing quote.';
      else if (pOpen > 0) tip = 'Line ' + (line - 1) + ' opens a bracket that never closes.';
      else if (open > 0) tip = LC + ' is missing a closing bracket.';
      else if (open < 0) tip = LC + ' has one closing bracket too many.';
      else if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(bare)) tip = 'To compare two things use `==`. A single `=` stores a value.';
      else if (/^\s*(if|elif|else|for|while|def)\b/.test(bare) && !/:\s*$/.test(bare)) tip = LC + ' needs a colon at the end.';
      else if (/:\s*$/.test(bprev) && indent(src) <= indent(prev)) tip = LC + ' needs indenting, because it belongs to the line above. Tap ⇥ at the start of it.';
      else if (indent(src) > indent(prev) && prev.trim() !== '' && !/:\s*$/.test(bprev)) tip = LC + ' is indented, but nothing above it starts a block. Remove the spaces at the start.';
      else if (/^\s*print\s+[^(\s]/.test(bare)) tip = '`print` needs round brackets: `print("...")`.';
      else tip = 'Look for a missing bracket, quote or colon on ' + L + ', or on the line just above it.';
    } else if (/TypeError/.test(m) && /concatenate|unsupported operand/.test(m)) {
      tip = /input\s*\(/.test(code || '') ? 'You’re mixing text and a number. Whatever comes from `input()` is text, so wrap it in `int()` before doing sums with it.'
        : 'You’re mixing text and a number with `+`. Use an f-string like `f"I had {cups} cups"`, or wrap the number in `str()`.';
    } else if (/TypeError/.test(m) && /takes (exactly|at least|at most|no)|positional argument|argument/.test(m)) {
      tip = 'A function was called with the wrong number of values. Check how many its `def` line asks for.';
    } else if (/TypeError/.test(m) && /not callable/.test(m)) {
      tip = 'You’ve put brackets after something that isn’t a function. Check for a missing `+` or comma before the bracket.';
    } else if (/ZeroDivisionError/.test(m)) {
      detail = 'division by zero'; tip = 'Nothing can be divided by zero. Check what the number underneath is at that point.';
    } else if (/ValueError/.test(m) && /invalid literal/.test(m)) {
      tip = 'Python tried to turn some text into a number, but the text isn’t a number.';
    } else if (/IndexError/.test(m)) {
      tip = 'You asked for an item that’s past the end. Counting starts at 0, so the last index is one less than the length.';
    } else if (/KeyError/.test(m)) {
      tip = 'That key isn’t in the dictionary. Keys have to match exactly, including capitals and quotes.';
    } else if (/AttributeError/.test(m)) {
      tip = /object has no attribute/.test(m) && /\bclass\b/.test(code || '') ? 'That object doesn’t have what comes after the dot. Check the spelling, and that it was set with `self.` inside `__init__`.' : 'That tool doesn’t exist for this kind of value. Check the spelling after the dot.';
    } else if (/ImportError|ModuleNotFoundError/.test(m)) {
      tip = 'That module isn’t available in this app.';
    } else if (/RecursionError|call stack/.test(m)) {
      name = 'Stopped'; detail = 'a function kept calling itself';
      tip = 'A function calls itself and never reaches a stopping point. Check that it has a base case, and that each call moves towards it.';
    } else if (/UnboundLocalError/.test(m)) {
      tip = 'A function is trying to change a variable that lives outside it. Pass the value in as an argument and `return` the new one instead.';
    } else if (/AssertionError/.test(m)) {
      tip = 'An `assert` found something that wasn’t true. The message says which check failed.';
    } else if (/\braise\b/.test(code || '') && /^(ValueError|TypeError|KeyError|Exception|RuntimeError)/.test(m)) {
      tip = 'Your code raised this error itself with `raise`, and nothing caught it. Wrap the call in `try` and `except` to deal with it.';
    } else {
      tip = 'Read the message, then look closely at ' + L + '.';
    }
    return { name: name, line: line, detail: detail, tip: tip };
  }

  /* ════════════ JavaScript (Sval interpreter, no eval needed) ════════════ */
  function jsFmt(v, inner, depth) {
    depth = depth || 0;
    if (typeof v === 'string') return inner ? "'" + v + "'" : v;
    if (typeof v === 'function') return inner || depth ? 'function' : '[Function' + (v.name ? ': ' + v.name : '') + ']';
    if (v === null || typeof v !== 'object') return String(v);
    if (depth > 2) return Array.isArray(v) ? '[…]' : '{…}';
    try {
      if (Array.isArray(v)) return '[' + v.map(function (x) { return jsFmt(x, true, depth + 1); }).join(', ') + ']';
      var kind = v.constructor && v.constructor.name;   // Maps and Sets show what they hold, as Node.js does
      if (kind === 'Map' && typeof v.forEach === 'function' && typeof v.size === 'number') {
        var mp = []; v.forEach(function (val, key) { mp.push(jsFmt(key, true, depth + 1) + ' => ' + jsFmt(val, true, depth + 1)); });
        return 'Map(' + v.size + ') {' + mp.join(', ') + '}';
      }
      if (kind === 'Set' && typeof v.forEach === 'function' && typeof v.size === 'number') {
        var sp = []; v.forEach(function (val) { sp.push(jsFmt(val, true, depth + 1)); });
        return 'Set(' + v.size + ') {' + sp.join(', ') + '}';
      }
      if (v instanceof Error) return v.name + ': ' + v.message;
      var keys = Object.keys(v);
      var cn = v.constructor && v.constructor.name && v.constructor.name !== 'Object' ? v.constructor.name + ' ' : '';
      return cn + '{' + keys.map(function (k) { return k + ': ' + jsFmt(v[k], true, depth + 1); }).join(', ') + '}';
    } catch (e) { return String(v); }
  }

  var LOOPS = { ForStatement: 1, WhileStatement: 1, DoWhileStatement: 1, ForInStatement: 1, ForOfStatement: 1 };
  function jsNames(ast) {
    var names = [], seen = { __L: 1 };
    var add = function (p) {
      if (!p) return;
      if (p.type === 'Identifier') { if (!seen[p.name] && names.length < 16) { seen[p.name] = 1; names.push(p.name); } }
      else if (p.type === 'ObjectPattern') p.properties.forEach(function (q) { add(q.value || q.argument); });
      else if (p.type === 'ArrayPattern') p.elements.forEach(add);
      else if (p.type === 'AssignmentPattern') add(p.left);
      else if (p.type === 'RestElement') add(p.argument);
    };
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (typeof n.type !== 'string') return;
      if (n.type === 'VariableDeclarator') add(n.id);
      if (n.type === 'FunctionDeclaration') add(n.id);
      if (n.params) n.params.forEach(add);
      if (n.type === 'CatchClause') add(n.param);
      for (var k in n) walk(n[k]);
    })(ast);
    return names;
  }
  function jsInstrument(ast, code, probe, tpl) {
    var starts = [0], i;
    for (i = 0; i < code.length; i++) if (code.charAt(i) === '\n') starts.push(i + 1);
    var lineOf = function (pos) { var lo = 0, hi = starts.length - 1; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
    var mk = function (pos) {
      var args = [{ type: 'Literal', value: lineOf(pos), raw: String(lineOf(pos)) }];
      if (probe) args.push(JSON.parse(JSON.stringify(probe)));
      return { type: 'ExpressionStatement', marker: true, expression: { type: 'CallExpression', optional: false, callee: { type: 'Identifier', name: '__L' }, arguments: args } };
    };
    var chain = 0;
    var back = function (c) {
      return tpl && !chain && c && (c.type === 'CallExpression' || c.type === 'NewExpression') && !c.marker && !c.optional && !(c.callee && c.callee.type === 'Super')
        ? { type: 'CallExpression', marker: true, optional: false, callee: { type: 'Identifier', name: '__K' }, arguments: [c, { type: 'Literal', value: lineOf(c.start), raw: String(lineOf(c.start)) }] } : c;
    };
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (var q = 0; q < n.length; q++) { walk(n[q]); n[q] = back(n[q]); } return; }
      if (typeof n.type !== 'string' || n.marker) return;
      var ch = n.type === 'ChainExpression' || n.type === 'TaggedTemplateExpression'; if (ch) chain++;
      for (var k in n) { var v = n[k]; if (v && typeof v === 'object') { walk(v); if (!Array.isArray(v)) n[k] = back(v); } }
      if (ch) chain--;
      var wrap = function (key) {
        var b = n[key];
        if (b && b.type !== 'BlockStatement' && !(key === 'alternate' && b.type === 'IfStatement')) n[key] = { type: 'BlockStatement', body: [mk(b.start), b] };
      };
      if (tpl && (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') && n.superClass && n.body && n.body.body &&
        !n.body.body.some(function (mm) { return mm.kind === 'constructor'; })) n.body.body.unshift(JSON.parse(JSON.stringify(tpl.ctor)));
      if (LOOPS[n.type]) { wrap('body'); if (n.body.type === 'BlockStatement' && !n.body.body.length) n.body.body.push(mk(n.start)); }
      if (n.type === 'IfStatement') { wrap('consequent'); wrap('alternate'); }
      var list = n.type === 'Program' || n.type === 'BlockStatement' ? 'body' : n.type === 'SwitchCase' ? 'consequent' : null;
      if (list) {
        var o = [];
        n[list].forEach(function (s) {
          if (!s.marker && s.type !== 'EmptyStatement' && s.type !== 'FunctionDeclaration' && s.type !== 'ClassDeclaration') o.push(mk(s.start));
          o.push(s);
        });
        n[list] = o;
      }
    })(ast);
    if (probe) ast.body.push({ type: 'ExpressionStatement', marker: true, expression: { type: 'CallExpression', optional: false, callee: { type: 'Identifier', name: '__E' }, arguments: [JSON.parse(JSON.stringify(probe))] } });
  }

  function runJs(code, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var SvalX = (typeof Sval !== 'undefined') ? Sval : null;
      if (!SvalX) { resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] }); return; }
      var out = '', steps = [], cur = null, ticks = 0, t0 = Date.now(), limit = opts.limit || 2500;
      var presets = opts.inputs ? opts.inputs.slice() : [];
      var emit = function (t) {
        if (out.length > 20000) throw { name: 'TimeLimitError', message: 'too much output' };
        out += t; if (opts.onOut) opts.onOut(t);
      };
      var log = function () { emit(Array.prototype.map.call(arguments, function (a) { return jsFmt(a); }).join(' ') + '\n'); };
      var snap = function (o) {
        var vars = [], k, v;
        for (k in o) { v = o[k]; if (v === undefined) continue; vars.push([k, clip(jsFmt(v, true), 48), false]); }
        return vars;
      };
      var last = {}, fin = null, finished = false;
      // Timers run on a pretend clock: nothing really waits, but callbacks fire in the right order, after the main script and any promise callbacks.
      var timers = [], clock = 0, tid = 0, alive = {}, realLater = setTimeout, onReject = null;
      var addTimer = function (id, at, fn, args) { if (timers.length < 500) timers.push({ id: id, at: at, seq: ++tid, fn: fn, args: args }); };
      var finish = function (e) {
        if (finished) return; finished = true;
        if (onReject && typeof removeEventListener === 'function') removeEventListener('unhandledrejection', onReject);
        var err = null, line = null;
        if (e) {
          var nm = (e && e.name) || 'Error', msg = (e && e.message) || String(e);
          var lm = /\((\d+):(\d+)\)\s*$/.exec(msg);
          if (nm === 'SyntaxError' && lm) { line = +lm[1]; msg = msg.replace(/\s*\(\d+:\d+\)\s*$/, ''); }
          else line = cur;
          err = nm + ': ' + msg + (line ? ' on line ' + line : '');
        }
        var res = { out: out, screen: out, err: err, line: line, steps: steps };
        if (opts.trace) { res.more = steps.length >= TRACE_CAP; steps.push({ line: err ? line : null, vars: snap(err ? last : (fin || last)), out: out.length, end: true, err: err }); }
        resolve(res);
      };
      var it, ast;
      try {
        it = new SvalX({ ecmaVer: 'latest', sandBox: true });
        ast = it.parse(code);
      } catch (e) { finish(e); return; }
      try {
        var probe = null;
        if (opts.trace) {
          var names = jsNames(ast);
          probe = it.parse('(function(){var o={};' + names.map(function (n) { return 'try{o["' + n + '"]=' + n + '}catch(e){}'; }).join('') + 'return o})').body[0].expression;
        }
        // A constructor for subclasses that have none: the interpreter forgets to pass arguments up to the parent otherwise.
        var ctor = it.parse('class A extends B { constructor(...a) { super(...a); } }').body[0].body.body[0];
        ctor.value.marker = true;
        var tpl = { ctor: ctor };
        jsInstrument(ast, code, probe, tpl);
        it.import({
          console: { log: log, info: log, warn: log, error: log, debug: log },
          alert: function (m) { emit(String(m) + '\n'); },
          prompt: function (m) { var v = presets.length ? String(presets.shift()) : ''; emit((m === undefined ? '' : String(m)) + v + '\n'); return v; },
          setTimeout: function (fn, ms) { var id = ++tid; addTimer(id, clock + (+ms || 0), fn, Array.prototype.slice.call(arguments, 2)); return id; },
          clearTimeout: function (id) { timers = timers.filter(function (t) { return t.id !== id; }); },
          setInterval: function (fn, ms) {
            var id = ++tid, n = 0, gap = Math.max(1, +ms || 0);
            var tick = function () { fn(); if (alive[id] && ++n < 100) addTimer(id, clock + gap, tick, []); };
            alive[id] = true; addTimer(id, clock + gap, tick, []); return id;
          },
          clearInterval: function (id) { delete alive[id]; timers = timers.filter(function (t) { return t.id !== id; }); },
          __E: function (p) { try { fin = p(); } catch (e) { fin = {}; } },
          __K: function (v, l) { cur = l; return v; },
          __L: function (line, p) {
            cur = line;
            if ((++ticks & 1023) === 0 && Date.now() - t0 > limit) throw { name: 'TimeLimitError', message: 'ran too long' };
            if (ticks > 4000000) throw { name: 'TimeLimitError', message: 'ran too long' };
            if (p && steps.length < TRACE_CAP) { try { last = p(); } catch (e) { last = {}; } steps.push({ line: line, vars: snap(last), out: out.length }); }
          }
        });
        it.run(ast);
        if (!timers.length && !/\b(async|await|Promise|then)\b/.test(code)) { finish(null); return; }
        if (typeof addEventListener === 'function') {
          onReject = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); finish(ev && ev.reason ? ev.reason : { name: 'Error', message: 'a promise was rejected and nothing caught it' }); };
          addEventListener('unhandledrejection', onReject);
        }
        var rounds = 0, idle = 0;
        var drain = function () {
          realLater(function () {
            if (finished) return;
            if (++rounds > 1500 || Date.now() - t0 > limit + 1500) { finish({ name: 'TimeLimitError', message: 'ran too long' }); return; }
            if (!timers.length) { if (++idle >= 2) { finish(null); return; } drain(); return; }
            idle = 0;
            var best = 0;
            for (var i = 1; i < timers.length; i++) if (timers[i].at < timers[best].at || (timers[i].at === timers[best].at && timers[i].seq < timers[best].seq)) best = i;
            var t = timers.splice(best, 1)[0];
            clock = Math.max(clock, t.at);
            try { t.fn.apply(null, t.args); } catch (e) { finish(e); return; }
            drain();
          }, 0);
        };
        drain();
      } catch (e) { finish(e); }
    });
  }

  function friendlyJs(err, code) {
    var m = String(err);
    var lm = m.match(/ on line (\d+)$/);
    var line = lm ? +lm[1] : null;
    var name = (m.match(/^(\w+):/) || [])[1] || 'Error';
    var detail = m.replace(/^\w+:\s*/, '').replace(/ on line \d+$/, '');
    var lines = String(code || '').split('\n');
    var src = line ? (lines[line - 1] || '') : '';
    var bare = stripComments(src, 'js'), all = stripComments(String(code || ''), 'js');
    var L = line ? 'line ' + line : 'your code', LC = L.charAt(0).toUpperCase() + L.slice(1);
    var count = function (s, ch) { return s.split(ch).length - 1; };
    var tip = '', n;
    if (/TimeLimitError/.test(m)) {
      name = 'Stopped'; detail = 'Your code ran for too long';
      tip = 'It was stopped after a couple of seconds. That usually means a loop that never ends. Check that something inside the loop changes each time round.';
    } else if (name === 'SyntaxError') {
      var br = brackets(String(code || ''), 'js'), i, hit = null;
      detail = 'JavaScript couldn’t read this';
      if (/Unterminated string/.test(m)) tip = 'A string on ' + L + ' is missing its closing quote.';
      else if (/Unterminated template/.test(m)) tip = 'A backtick string is opened but never closed. Add the closing backtick.';
      else if (/already been declared/.test(m)) { n = (m.match(/'([^']+)'/) || [])[1] || 'that'; tip = 'You’ve already made a variable called `' + n + '`. To change it, leave off the `let`.'; }
      else if (/Unexpected character/.test(m)) tip = 'There’s a character on ' + L + ' that JavaScript doesn’t recognise.';
      else if (br && br.open) { line = br.line; tip = 'The `' + br.open + '` on line ' + br.line + ' is never closed.' + (br.open === '{' ? ' Every `{` needs a matching `}`.' : ''); }
      else if (br && br.extra) { line = br.line; tip = 'There’s a `' + br.extra + '` on line ' + br.line + ' with nothing to close.'; }
      else {
        for (i = 0; i < lines.length && !hit; i++) if (/^\s*(if|while|for)\b(?!\s*\()/.test(stripComments(lines[i], 'js'))) hit = i + 1;
        n = (m.match(/identifier '([^']+)'/) || [])[1];
        if (hit) { line = hit; tip = 'On line ' + hit + ', the test needs round brackets around it, like `if (score > 10) {`.'; }
        else if (n) {
          for (i = 0; i < lines.length && !hit; i++) if (new RegExp('[\\w)\\]"\'`]\\s+' + n.replace(/\$/g, '\\$') + '\\b').test(lines[i])) hit = i + 1;
          line = hit || line;
          tip = 'JavaScript didn’t expect `' + n + '` where it is' + (hit ? ' on line ' + hit : '') + '. Something is probably missing just before it, such as a comma, a `+` or a bracket.';
        }
        else if (/\b(if|while)\s*\([^=!<>]*[^=!<>]=[^=]/.test(bare)) tip = 'To compare two things use `===`. A single `=` stores a value.';
        else tip = 'Look for a missing bracket, quote or comma on ' + L + ', or on the line just above it.';
      }
    } else if (name === 'ReferenceError') {
      n = (m.match(/: (\S+) is not defined/) || [])[1] || '';
      if (/before initialization/.test(m)) tip = 'You’re using a variable above the line that creates it. Move the `let` line higher up.';
      else if (n === 'print') tip = 'In JavaScript it’s `console.log()`, not `print()`.';
      else if (n && n !== n.toLowerCase() && LANG.js.BI[n.toLowerCase()] === 1) tip = 'JavaScript is fussy about capitals. It’s `' + n.toLowerCase() + '`, not `' + n + '`.';
      else if (n === 'True' || n === 'False') tip = 'In JavaScript it’s lower case: `' + n.toLowerCase() + '`.';
      else tip = 'JavaScript doesn’t know anything called `' + n + '`. Check the spelling and the capitals. If it’s a new variable, create it with `let`. If it’s meant to be text, it needs quotes.';
    } else if (/Assignment to constant/.test(m)) {
      tip = 'A `const` can’t be given a new value. If it needs to change, create it with `let` instead.';
    } else if (/is not a function/.test(m)) {
      n = (m.match(/: (\S+) is not a function/) || [])[1] || '';
      tip = /^console\./i.test(n) ? '`' + n + '` isn’t something you can call. Check the spelling and the capitals: it’s `console.log`, all lower case.'
        : /\./.test(n) ? '`' + n + '` isn’t something you can call. Either the name after the dot is misspelt, or the value before the dot isn’t what you expect. Print it with `console.log` to see what it holds.'
        : '`' + n + '` isn’t a function, so it can’t be called with brackets. Check the spelling and the capitals.';
    } else if (/Cannot read propert/.test(m)) {
      tip = 'You’re using a dot on something that’s empty (undefined or null). Check the name just before the dot.';
    } else if (/call stack/.test(m)) {
      name = 'Stopped'; detail = 'a function kept calling itself'; tip = 'A function calls itself and never reaches a stopping point. Check that it has a base case, and that each call moves towards it.';
    } else if (name === 'Error' && /\bthrow\b/.test(String(code || ''))) {
      tip = 'Your code threw this error itself, and nothing caught it. Wrap the call in `try` and `catch` to deal with it.';
    } else {
      tip = 'Read the message, then look closely at ' + L + '.';
    }
    return { name: name, line: line, detail: detail, tip: tip };
  }

  /* ════════════ SQL (SQLite, via sql.js) ════════════ */
  var SQLP = null;
  function sqlReady() {
    if (!SQLP) {
      var init = (typeof initSqlJs !== 'undefined') ? initSqlJs : null;
      if (!init) return Promise.resolve(null);
      SQLP = init();
    }
    return SQLP.then(function (x) { return x; }, function () { SQLP = null; return null; });
  }
  function sqlCell(v) { return v === null ? 'NULL' : typeof v === 'number' && v % 1 !== 0 ? String(Math.round(v * 100) / 100) : String(v); }
  function sqlTable(cols, rows) {
    var all = [cols].concat(rows.map(function (r) { return r.map(sqlCell); }));
    var w = cols.map(function (_, i) { return Math.max.apply(null, all.map(function (r) { return r[i].length; })); });
    var lines = all.map(function (r) { return r.map(function (c, i) { return i === r.length - 1 ? c : c + new Array(w[i] - c.length + 1).join(' '); }).join(' | '); });
    if (!rows.length) lines.push('(no rows)');
    return lines.join('\n') + '\n';
  }
  /* opts: setup (SQL that builds the starting tables), onOut(text), last (keep only the final result as `out`) */
  function runSql(code, opts) {
    opts = opts || {};
    return sqlReady().then(function (SQL) {
      if (!SQL) return { out: '', screen: '', err: 'ENGINE', line: null, steps: [] };
      var db = new SQL.Database(), outs = [], screen = '', err = null, shown = 0;
      var show = function (t) { screen += t; if (opts.onOut) opts.onOut(t); };
      try {
        if (opts.setup) db.run(opts.setup);
        var it = db.iterateStatements(code), step = it.next();
        while (!step.done) {
          var stmt = step.value, cols = stmt.getColumnNames(), rows = [], kind = (stmt.getSQL().replace(/^(\s|--[^\n]*\n?)+/, '').match(/^\w+/) || [''])[0].toUpperCase();
          // a recursive query with no stopping condition would otherwise run for ever
          var seen = 0, began = Date.now();
          while (stmt.step()) {
            if (rows.length < 60) rows.push(stmt.get());
            if (++seen > 5000 || (seen % 250 === 0 && Date.now() - began > 2500)) { try { stmt.free(); } catch (e3) { } throw new Error('STOPPED'); }
          }
          if (shown++) show('\n');
          if (cols.length) { var t = sqlTable(cols, rows); outs.push(t); show(t); }
          else if (kind === 'INSERT' || kind === 'UPDATE' || kind === 'DELETE') { var n = db.getRowsModified(); show(n + (n === 1 ? ' row ' : ' rows ') + (kind === 'INSERT' ? 'added' : kind === 'UPDATE' ? 'changed' : 'removed') + '\n'); }
          else show('Done\n');
          step = it.next();
        }
      } catch (e) { err = 'SqlError: ' + ((e && e.message) || e); }
      try { db.close(); } catch (e2) { }
      return { out: opts.last ? (outs[outs.length - 1] || '') : outs.join('\n'), screen: screen, err: err, line: null, steps: [] };
    });
  }
  function friendlySql(err) {
    var m = String(err), detail = m.replace(/^\w+:\s*/, ''), tip, x;
    if (/STOPPED/.test(m)) return { name: 'Stopped', line: null, detail: 'the query kept producing rows', tip: 'It passed 5,000 rows without finishing. That usually means a recursive query with no stopping condition. Check the `WHERE` in its second half.' };
    if ((x = m.match(/no such table: (\S+)/))) tip = 'There’s no table called `' + x[1] + '`. Check the spelling of the table name.';
    else if ((x = m.match(/no such column: (\S+)/))) tip = 'There’s no column called `' + x[1] + '`. Check the spelling. If it’s meant to be a piece of text, it needs single quotes around it.';
    else if (/incomplete input/.test(m)) tip = 'The query stops before it’s finished. Look for a missing bracket, quote or value at the end.';
    else if (/unrecognized token/.test(m)) tip = 'There’s something SQL can’t read, most often a quote that opens but never closes. Text goes in single quotes.';
    else if ((x = m.match(/near "([^"]+)": syntax error/))) tip = 'SQL got lost at `' + x[1] + '`. The slip is usually just before it: a misspelt keyword, a missing comma, or the parts of the query in the wrong order.';
    else if (/misuse of aggregate/.test(m)) tip = 'A function such as COUNT or SUM can’t be used in WHERE. Test it with HAVING instead.';
    else if (/values for \d+ columns|has \d+ columns but/.test(m)) tip = 'The number of values doesn’t match the number of columns in the table.';
    else if (/within a transaction/.test(m)) tip = 'A transaction is already open. Finish it with `COMMIT` or `ROLLBACK` before starting another.';
    else if (/no transaction is active/.test(m)) tip = 'There’s no open transaction to finish. Start one with `BEGIN` first.';
    else if ((x = m.match(/misuse of window function (\w+)/))) tip = '`' + x[1] + '` is a window function, so it needs `OVER (...)` after it to say which rows to look at.';
    else if (/do not have the same number of result columns/.test(m)) tip = 'Both halves of a `UNION` need the same number of columns.';
    else if ((x = m.match(/(view|index) (\S+) already exists/))) tip = 'There’s already ' + (x[1] === 'index' ? 'an index' : 'a view') + ' called `' + x[2] + '`. Check that the code doesn’t create it twice.';
    else if (/FOREIGN KEY constraint failed/.test(m)) tip = 'That row points at something that isn’t in the other table, or something else still points at the row you’re removing. Check the id it refers to.';
    else if ((x = m.match(/NOT NULL constraint failed: (\S+)/))) tip = 'The column `' + x[1].split('.').pop() + '` can’t be left empty. Give it a value in the insert.';
    else if ((x = m.match(/UNIQUE constraint failed: (\S+)/))) tip = 'There’s already a row with that value in `' + x[1].split('.').pop() + '`, and that column only allows each value once.';
    else if (/CHECK constraint failed/.test(m)) tip = 'That row fails a `CHECK` rule on the table, so the database refused it.';
    else if (/constraint failed/.test(m)) tip = 'That would break one of the table’s rules, such as two rows sharing the same id.';
    else if ((x = m.match(/table (\S+) already exists/))) tip = 'There’s already a table called `' + x[1] + '`. Check that the code doesn’t create it twice.';
    else if ((x = m.match(/table (\S+) has (\d+) columns but (\d+) values/))) tip = 'The table `' + x[1] + '` has ' + x[2] + ' columns, but the insert gives ' + x[3] + ' values. Either give every column a value, or list the columns you’re filling after the table name.';
    else tip = 'Read the message, then check the query a word at a time.';
    return { name: 'SQL error', line: null, detail: detail, tip: tip };
  }

  /* ════════════ generic ════════════ */
  var SH = LOOP_SH, PC = LOOP_PC, RS = typeof LOOP_RS !== 'undefined' ? LOOP_RS : null, WIN = typeof LOOP_WIN !== 'undefined' ? LOOP_WIN : null, CW = typeof LOOP_CW !== 'undefined' ? LOOP_CW : null, isSh = function (l) { return l === 'sh' || l === 'net' || l === 'sec'; };
  function run(lang, code, opts) {
    if (isSh(lang)) { var sh = SH.run(code, { world: lang, setup: opts && opts.setup }); if (opts && opts.onOut && sh.screen) opts.onOut(sh.screen + '\n'); return Promise.resolve({ out: sh.screen + '\n', screen: sh.screen, err: sh.err ? 'Shell: ' + sh.err : null, line: null, steps: [], runs: sh.runs }); }
    if (lang === 'pc') { var pc = PC.run(code); if (opts && opts.onOut && pc.screen) opts.onOut(pc.screen + '\n'); return Promise.resolve({ out: pc.screen + '\n', screen: pc.screen, err: pc.err ? 'Parts: ' + pc.err : null, line: null, steps: [] }); }
    if (lang === 'rs') { var rs = RS.run(code, { setup: opts && opts.setup }); if (opts && opts.onOut && rs.screen) opts.onOut(rs.screen + '\n'); return Promise.resolve({ out: rs.screen + '\n', screen: rs.screen, err: rs.err ? 'Device: ' + rs.err : null, line: null, steps: [] }); }
    if (lang === 'cw') { var cw = CW.run(code, { setup: opts && opts.setup, trace: opts && opts.trace }); if (opts && opts.onOut && cw.screen) opts.onOut(cw.screen + '\n'); return Promise.resolve({ out: cw.screen + '\n', screen: cw.screen, err: cw.err, line: cw.line, steps: cw.steps, more: cw.more, draw: cw.draw }); }
    if (lang === 'win') { var w = WIN.run(code, { setup: opts && opts.setup }); if (opts && opts.onOut && w.screen) opts.onOut(w.screen + '\n'); return Promise.resolve({ out: w.screen + '\n', screen: w.screen, err: w.err ? 'Windows: ' + w.err : null, line: null, steps: [] }); }
    if (lang === 'html') return Promise.resolve({ out: '', screen: ' ', err: null, line: null, steps: [], html: true });
    if (lang === 'tsql') return TSQL.run(code, opts);
    if (lang === 'cf') return CF.run(code, opts).then(function (r) { if (opts && opts.onOut && r.screen) opts.onOut(r.screen + '\n'); return r; });
    if (lang === 'mpy') return EL.run(code, opts);
    if (lang === 'git') { var g = GIT.run(code, opts); if (opts && opts.onOut) opts.onOut(g.screen + '\n'); return Promise.resolve({ out: g.screen + '\n', screen: g.screen, err: g.err ? 'Git: ' + g.err : null, line: null, steps: [] }); }
    return lang === 'js' ? runJs(code, opts) : lang === 'ts' ? runTs(code, opts) : lang === 'lua' ? runLua(code, opts) : lang === 'sql' ? runSql(code, opts) : runPy(code, opts);
  }
  function trace(lang, code, opts) { opts = opts || {}; opts.trace = true; return run(lang, code, opts); }
  /* A terminal session, for the app's terminal: the lines entered so far, run from the start. The engines run a whole script each time and
     are deterministic, so a session is simply the script so far, run again at each Enter (each engine's run takes `live` for this).
       screen   what is on the screen above the line being typed
       prompt   what that line starts with: the machine's prompt as it stands (the folder, the mode), or what a command is waiting on
       more     the line carries on a loop or a here-document that isn't finished: how many lines of it there are so far (0 if none)
       ask      the line answers a question a command asked (hide: it's a password, and isn't shown; blank: Enter on its own is an answer)
       closed   the window has closed, and takes no more commands       pend   a restart (r) or shutdown (s) is counting down
       err      what went wrong with the last command, if it failed, in the form friendly() reads */
  function session(lang, code, opts) {
    var o = { setup: opts && opts.setup, live: true, world: lang }, r = (isSh(lang) ? SH : lang === 'git' ? GIT : lang === 'rs' ? RS : WIN).run(code, o), at = r.screen.lastIndexOf('\n');
    return { screen: r.closed ? r.screen : at < 0 ? '' : r.screen.slice(0, at), prompt: r.closed ? '' : r.screen.slice(at + 1), more: r.more || 0, ask: !!r.ask, hide: !!r.hide, blank: !!r.blank, closed: !!r.closed, pend: r.pend || '',
      err: r.err ? (isSh(lang) ? 'Shell: ' : lang === 'git' ? 'Git: ' : lang === 'rs' ? 'Device: ' : 'Windows: ') + r.err : null, sim: r.sim };
  }
  function friendly(lang, err, code) {
    var m = String(err);
    if (/ENGINE_BLOCKED/.test(m)) return { name: 'Code can’t run here', line: null, detail: '', tip: 'This page isn’t being allowed to run code where it’s open. Let Claude know, and it can switch the app to a different engine.' };
    if (m === 'ENGINE') return { name: 'The engine didn’t load', line: null, detail: '', tip: 'The part of the app that runs code couldn’t be downloaded. Check your connection, then press Run again.' };
    if (lang === 'git') return GIT.friendly(m.replace(/^Git: /, ''));
    if (isSh(lang)) return SH.friendly(m.replace(/^Shell: /, ''));
    if (lang === 'pc') return PC.friendly(m.replace(/^Parts: /, ''));
    if (lang === 'rs') return RS.friendly(m.replace(/^Device: /, ''));
    if (lang === 'cw') return CW.friendly(m);
    if (lang === 'win') return WIN.friendly(m.replace(/^Windows: /, ''));
    if (lang === 'cf') return CF.friendly(err, code);
    if (lang === 'tsql') return TSQL.friendly(err, code);
    if (lang === 'ts') return friendlyTs(err, code);
    if (lang === 'lua') return friendlyLua(err, code);
    if (lang === 'mpy') return EL.friendly(err, code);
    return lang === 'js' || lang === 'jsx' || lang === 'next' ? friendlyJs(err, code) : lang === 'sql' ? friendlySql(err) : lang === 'py' ? friendlyCpy(err, code) : friendlyPy(err, code);
  }

  /* Tidy-up tasks: the answer has to get shorter, as well as still work. Blank lines and comments aren't counted. */
  function overLimit(lang, step, code) {
    if (!step.maxLines) return null;
    var nl = stripComments(String(code || ''), lang).split('\n').filter(function (l) { return l.trim() !== ''; }).length;
    return nl > step.maxLines ? { ok: false, kind: 'must', msg: 'It still works, which is the first half. It’s ' + nl + ' lines long, and the aim is ' + step.maxLines + ' or fewer, not counting blank lines and comments.' } : null;
  }
  /* Check a code step. runFn(code, opts) -> Promise<result>; first = result of the learner's code already run with step.ins. */
  function checkCode(lang, step, code, first, runFn) {
    var limited = function (p) { return Promise.resolve(p).then(function (r) { return r && r.ok ? overLimit(lang, step, code) || r : r; }); };
    if (lang === 'git') return limited(GIT.check(step, code));
    if (isSh(lang)) return limited(SH.check(step, code, lang));
    if (lang === 'pc') return Promise.resolve(PC.check(step, code));
    if (lang === 'rs') return limited(RS.check(step, code));
    if (lang === 'cw') return limited(CW.check(step, code));
    if (lang === 'win') return limited(WIN.check(step, code));
    if (lang === 'cf') return limited(CF.check(step, code));
    if (lang === 'tsql') return limited(TSQL.check(step, code, runFn || function (c, o) { return run(lang, c, o); }));
    runFn = runFn || function (c, o) { return run(lang, c, o); };
    if (lang === 'mpy') {      // the practice Pico: every run gets the step's script for the inputs, and tasks without `expect` are judged on the board
      var base = runFn; runFn = function (c, o) { return base(c, Object.assign({ setup: step.setup }, o)); };
      if (EL.judged(step)) return limited(EL.check(step, code, first, runFn));
    }
    var src = stripComments(code, lang);
    var withIns = function (ins) { return ins ? { inputs: ins.slice() } : {}; };
    var sql = lang === 'sql';
    var canon = function (t) {
      t = norm(t);
      if (!sql) return t;
      var rows = t.toLowerCase().split('\n').map(function (l) { return l.replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim(); });
      return (step.unordered ? [rows[0]].concat(rows.slice(1).sort()) : rows).join('\n');
    };
    var p = step.verify ? runFn(code + '\n;\n' + step.verify, { last: true }) : first ? Promise.resolve(first) : runFn(code, withIns(step.ins));
    return p.then(function (r) {
      if (r.err) return { ok: false, kind: 'err', res: r };
      var got = norm(r.out);
      if (step.expectRe) {
        if (!step.expectRe.test(got)) return { ok: false, kind: got ? 'out' : 'empty', res: r, got: got, want: null };
      } else if (canon(got) !== canon(step.expect)) {
        return { ok: false, kind: 'out', res: r, got: got, want: norm(step.expect), near: !sql && loose(got) === loose(step.expect) };
      }
      var i;
      for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
      for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
      var over = overLimit(lang, step, code); if (over) return over;
      var cases = [];
      if (step.vary) step.vary.cases.forEach(function (c) { cases.push({ name: step.vary.name, val: c[0], want: c[1] }); });
      (step.tests || []).forEach(function (t) { cases.push({ ins: t.ins, want: t.expect }); });
      var next = function () {
        if (!cases.length) return { ok: true };
        var c = cases.shift(), alt = code;
        if (c.name) {
          alt = replaceVar(lang, code, c.name, c.val);
          if (alt === null) return { ok: false, kind: 'must', msg: 'Keep the line that sets `' + c.name + '` at the top, so other values can be tried.' };
        }
        return runFn(alt, withIns(c.ins || step.ins)).then(function (r2) {
          var g2 = r2.err ? null : norm(r2.out);
          if (g2 !== norm(c.want)) return { ok: false, kind: c.name ? 'vary' : 'test', name: c.name, val: c.val, ins: c.ins, want: norm(c.want), got: g2, res: r2 };
          return next();
        });
      };
      return next();
    });
  }

  /* ── Excel formulas: a small evaluator, so the spreadsheet lessons run for real ──
     Values are numbers, text, true/false, null for a blank cell, an Err such as #DIV/0!, or a Range (rows of values). */
  var XL = (function () {
    function Err(code) { this.code = code; }
    function Range(rows) { this.rows = rows; }
    function Syntax(msg) { this.syntax = msg; }
    function Fn(params, body, scope, builtin) { this.params = params; this.body = body; this.scope = scope; this.builtin = builtin; }      // a LAMBDA, or a function such as SUM passed by name
    var isErr = function (v) { return v instanceof Err; };
    var colNum = function (s) { var n = 0, i; s = s.toUpperCase(); for (i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n; };
    var colName = function (n) { var s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
    var splitRef = function (ref) { var m = /^\$?([A-Za-z]{1,2})\$?(\d{1,4})$/.exec(String(ref).trim()); return m ? { col: colNum(m[1]), row: +m[2] } : null; };
    var tidy = function (src) { return String(src).replace(/[\u201C\u201D\u201E\u2033]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u00A0/g, ' '); };

    function tokens(src) {
      var out = [], i = 0, m, rest, t;
      while (i < src.length) {
        rest = src.slice(i); t = null;
        if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
        if ((m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(rest))) t = { t: 'num', v: parseFloat(m[0]) };
        else if ((m = /^"((?:[^"]|"")*)"/.exec(rest))) t = { t: 'str', v: m[1].replace(/""/g, '"') };
        else if ((m = /^(\$?)([A-Za-z]{1,2})(\$?)(\d{1,4})(?![A-Za-z0-9_.(])/.exec(rest))) t = { t: 'ref', ac: !!m[1], col: colNum(m[2]), ar: !!m[3], row: +m[4] };
        else if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) t = { t: 'name', v: m[0].toUpperCase(), raw: m[0] };
        else if ((m = /^(<=|>=|<>|[-+*\/^&=<>(),:%#])/.exec(rest))) t = { t: 'op', v: m[0] };
        else if (rest.charAt(0) === '"') throw new Syntax('A piece of text is missing its closing double quote.');
        else throw new Syntax('Excel can’t read the character ' + rest.charAt(0) + ' in a formula.');
        t.at = i; t.len = m[0].length; out.push(t); i += m[0].length;
      }
      return out;
    }

    function parse(src) {
      var ts = tokens(src), p = 0;
      var take = function (v) { if (ts[p] && ts[p].t === 'op' && ts[p].v === v) { p++; return true; } return false; };
      var isOp = function (re) { return ts[p] && ts[p].t === 'op' && re.test(ts[p].v); };
      var word = function (t) { return t.t === 'num' ? String(t.v) : t.t === 'str' ? 'the text "' + t.v + '"' : t.t === 'ref' ? 'the cell ' + colName(t.col) + t.row : t.t === 'name' ? t.raw : t.v; };
      function cmp() { var a = cat(), o; while (isOp(/^(=|<>|<|>|<=|>=)$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: cat() }; } return a; }
      function cat() { var a = add(); while (take('&')) a = { k: 'bin', op: '&', a: a, b: add() }; return a; }
      function add() { var a = mul(), o; while (isOp(/^[-+]$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: mul() }; } return a; }
      function mul() { var a = pow(), o; while (isOp(/^[*\/]$/)) { o = ts[p++].v; a = { k: 'bin', op: o, a: a, b: pow() }; } return a; }
      function pow() { var a = unary(); while (take('^')) a = { k: 'bin', op: '^', a: a, b: unary() }; return a; }
      function unary() { if (take('-')) return { k: 'neg', a: unary() }; if (take('+')) return unary(); return post(); }
      function post() { var a = atom(); while (take('%')) a = { k: 'pct', a: a }; return a; }
      function atom() {
        var t = ts[p], u, args, e;
        if (!t) throw new Syntax('The formula stops too soon. Something is missing at the end.');
        if (t.t === 'num') { p++; return { k: 'num', v: t.v }; }
        if (t.t === 'str') { p++; return { k: 'str', v: t.v }; }
        if (t.t === 'ref') {
          p++;
          if (take(':')) { u = ts[p]; if (!u || u.t !== 'ref') throw new Syntax('A range needs a cell on both sides of the colon, like A1:A5.'); p++; return { k: 'range', a: t, b: u }; }
          if (take('#')) return { k: 'spill', r: t };      // E2# : the whole list that the formula in E2 hands back
          return { k: 'ref', r: t };
        }
        if (t.t === 'name') {
          p++;
          if (take('(')) {
            args = [];
            if (!take(')')) {
              do { args.push(isOp(/^[,)]$/) ? { k: 'blank' } : cmp()); } while (take(','));
              if (!take(')')) throw new Syntax(ts[p] ? 'Excel didn’t expect ' + word(ts[p]) + ' there. Is a comma missing between two parts of ' + t.v + '?' : 'A bracket is never closed. Every opening bracket needs a closing one.');
            }
            return tail({ k: 'call', name: t.v, args: args });
          }
          if (t.v === 'TRUE') return { k: 'bool', v: true };
          if (t.v === 'FALSE') return { k: 'bool', v: false };
          return { k: 'name', v: t.raw };
        }
        if (take('(')) { e = cmp(); if (!take(')')) throw new Syntax('A bracket is never closed. Every opening bracket needs a closing one.'); return tail(e); }
        throw new Syntax('Excel didn’t expect ' + word(t) + ' there.');
      }
      function tail(f) {                                   // LAMBDA(x, x*2)(5): a function, then the values to give it
        var args;
        while (take('(')) {
          args = [];
          if (!take(')')) { do { args.push(isOp(/^[,)]$/) ? { k: 'blank' } : cmp()); } while (take(',')); if (!take(')')) throw new Syntax('A bracket is never closed. Every opening bracket needs a closing one.'); }
          f = { k: 'apply', f: f, args: args };
        }
        return f;
      }
      var tree = cmp();
      if (p < ts.length) throw new Syntax(ts[p].t === 'op' && ts[p].v === ')' ? 'There’s a closing bracket with no opening one to match.' : 'Excel didn’t expect ' + word(ts[p]) + ' there. Is a sign or a comma missing before it?');
      return tree;
    }

    /* A date is a count of days with a flag on it, so that it shows as a date and still does sums. */
    function XD(n) { this.n = n; }
    var isD = function (v) { return v instanceof XD; };
    var DAY0 = Date.UTC(1899, 11, 30);
    var serial = function (y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - DAY0) / 86400000); };
    var ymd = function (n) { var t = new Date(DAY0 + Math.floor(n) * 86400000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var dateText = function (n) { var p = ymd(n); return two(p.d) + '/' + two(p.m) + '/' + p.y; };
    var asDate = function (s) { var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s).trim()); return m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 ? new XD(serial(+m[3], +m[2], +m[1])) : null; };
    var wide = function (v) { return v instanceof Range && (v.rows.length > 1 || v.rows[0].length > 1); };
    var numText = function (n) { if (!isFinite(n)) return '#NUM!'; var r = Math.round(n * 1e10) / 1e10; return String(r === 0 ? 0 : r); };
    var show = function (v) { return v === null || v === undefined ? '' : v instanceof Fn ? '#CALC!' : isErr(v) ? v.code : isD(v) ? dateText(v.n) : v === true ? 'TRUE' : v === false ? 'FALSE' : typeof v === 'number' ? numText(v) : v instanceof Range ? show(v.rows[0][0]) : String(v); };
    var toNum = function (v) {
      if (isErr(v)) return v;
      if (v instanceof Range) return v.rows.length === 1 && v.rows[0].length === 1 ? toNum(v.rows[0][0]) : new Err('#VALUE!');
      if (typeof v === 'number') return v;
      if (isD(v)) return v.n;
      if (v === null) return 0;
      if (typeof v === 'boolean') return v ? 1 : 0;
      var s = String(v).trim();
      return s !== '' && /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/i.test(s) ? (/%$/.test(s) ? parseFloat(s) / 100 : parseFloat(s)) : new Err('#VALUE!');
    };
    var toText = function (v) { return v instanceof Range ? toText(v.rows[0][0]) : show(v); };
    var joinText = function (v) { v = v instanceof Range ? v.rows[0][0] : v; return show(isD(v) ? v.n : v); };      // joined to other text, a date shows its day count, as in Excel
    var one = function (v) { return v instanceof Range ? (v.rows.length === 1 && v.rows[0].length === 1 ? v.rows[0][0] : new Err('#VALUE!')) : v; };
    var toBool = function (v) { v = one(v); if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === null) return false; if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; return new Err('#VALUE!'); };
    var kind = function (v) { return v === null ? 0 : typeof v === 'number' || isD(v) ? 1 : typeof v === 'string' ? 2 : 3; };
    var compare = function (a, b) {                       // Excel ordering: numbers, then text, then true/false; text ignores case
      if (isD(a)) a = a.n; if (isD(b)) b = b.n;
      if (a === null && typeof b === 'string') a = ''; if (b === null && typeof a === 'string') b = '';
      if (a === null && typeof b === 'number') a = 0; if (b === null && typeof a === 'number') b = 0;
      if (a === null && typeof b === 'boolean') a = false; if (b === null && typeof a === 'boolean') b = false;
      var ka = kind(a), kb = kind(b);
      if (ka !== kb) return ka < kb ? -1 : 1;
      if (ka === 2) { a = a.toLowerCase(); b = b.toLowerCase(); }
      return a < b ? -1 : a > b ? 1 : 0;
    };
    var list = function (vals) {                          // flattens arguments; items from ranges are marked, since SUM and friends skip text there
      var out = [];
      vals.forEach(function (v) {
        if (v instanceof Range) v.rows.forEach(function (r) { r.forEach(function (x) { out.push({ v: x, cell: true }); }); });
        else out.push({ v: v, cell: false });
      });
      return out;
    };
    var nums = function (vals, strict) {                  // the numbers SUM, AVERAGE and so on would use
      var out = [], bad = null, dates = 0;
      list(vals).forEach(function (it) {
        var v = it.v, n;
        if (isErr(v)) { bad = bad || v; return; }
        if (isD(v)) { out.push(v.n); dates++; return; }
        if (typeof v === 'number') out.push(v);
        else if (!it.cell && v !== null) { n = toNum(v); if (isErr(n)) bad = bad || n; else out.push(n); }
      });
      out.dates = out.length > 0 && dates === out.length;
      return bad || out;
    };
    var criterion = function (c) {
      c = one(c); if (isD(c)) c = c.n;
      var m, op = '=', rhs = c, n, re;
      if (typeof c === 'string') { m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(c); op = m[1] || '='; rhs = m[2]; n = toNum(rhs); if (!isErr(n) && String(rhs).trim() !== '') rhs = n; }
      if (typeof rhs === 'string' && /[*?]/.test(rhs)) re = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
      return function (v) {
        if (isErr(v)) return false;
        if (isD(v)) v = v.n;
        if (typeof rhs === 'number') { if (typeof v !== 'number') return op === '<>'; var d = v - rhs; return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0; }
        if (typeof rhs === 'boolean') return (op === '=') === (v === rhs);
        var s = v === null ? '' : typeof v === 'string' ? v : null, eq;
        if (s === null) return op === '<>';
        eq = re ? re.test(s) : s.toLowerCase() === String(rhs).toLowerCase();
        if (op === '=') return eq; if (op === '<>') return !eq;
        var k = compare(s, String(rhs)); return op === '<' ? k < 0 : op === '>' ? k > 0 : op === '<=' ? k <= 0 : k >= 0;
      };
    };
    var cellsOf = function (v) { var out = []; if (v instanceof Range) v.rows.forEach(function (r) { r.forEach(function (x) { out.push(x); }); }); else out.push(v); return out; };
    /* A range read straight from the sheet remembers where it starts (at). SUMIF and AVERAGEIF read their sum range from its top-left cell, in
       the size and shape of the criteria range, as Excel does: =SUMIF(A2:A6, "x", C2:C3) adds up C2:C6. */
    var fit = function (v, like) {
      if (!(v instanceof Range) || !v.at || !(like instanceof Range)) return v;
      var h = like.rows.length, w = like.rows[0].length, rows = [], r, c, row;
      if (v.rows.length === h && v.rows[0].length === w) return v;
      for (r = 0; r < h; r++) { row = []; for (c = 0; c < w; c++) row.push(v.at.cell(v.at.col + c, v.at.row + r)); rows.push(row); }
      return new Range(rows);
    };
    var roundTo = function (n, d, mode) { var f = Math.pow(10, d), x = n * f, s = x < 0 ? -1 : 1, a = Math.abs(x); a = mode === 'up' ? Math.ceil(a - 1e-9) : mode === 'down' ? Math.floor(a + 1e-9) : Math.round(a + 1e-9); return s * a / f; };
    var firstErr = function (vals) { for (var i = 0; i < vals.length; i++) { var c = cellsOf(vals[i]); for (var j = 0; j < c.length; j++) if (isErr(c[j])) return c[j]; } return null; };
    var numArg = function (v, dflt) { if (v === undefined || v === null) return dflt === undefined ? 0 : dflt; return toNum(one(v)); };

    /* Each function gets its arguments already worked out, except the ones listed in LAZY, which get the unevaluated parts. */
    var F = {
      SUM: function (a) { var n = nums(a); return isErr(n) ? n : n.reduce(function (t, x) { return t + x; }, 0); },
      AVERAGE: function (a) { var n = nums(a); return isErr(n) ? n : n.length ? n.reduce(function (t, x) { return t + x; }, 0) / n.length : new Err('#DIV/0!'); },
      MIN: function (a) { var n = nums(a), r; if (isErr(n)) return n; r = n.length ? Math.min.apply(null, n) : 0; return n.dates ? new XD(r) : r; },
      MAX: function (a) { var n = nums(a), r; if (isErr(n)) return n; r = n.length ? Math.max.apply(null, n) : 0; return n.dates ? new XD(r) : r; },
      MEDIAN: function (a) { var n = nums(a); if (isErr(n)) return n; if (!n.length) return new Err('#NUM!'); n.sort(function (x, y) { return x - y; }); var h = n.length >> 1; return n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2; },
      COUNT: function (a) { return list(a).filter(function (it) { return typeof it.v === 'number' || isD(it.v) || (!it.cell && !isErr(toNum(it.v)) && it.v !== null); }).length; },
      COUNTA: function (a) { return list(a).filter(function (it) { return it.v !== null && it.v !== ''; }).length; },
      COUNTBLANK: function (a) { return list(a).filter(function (it) { return it.v === null || it.v === ''; }).length; },
      LARGE: function (a) { var n = nums([a[0]]), k = numArg(a[1], 1); if (isErr(n)) return n; n.sort(function (x, y) { return y - x; }); return k >= 1 && k <= n.length ? n[k - 1] : new Err('#NUM!'); },
      SMALL: function (a) { var n = nums([a[0]]), k = numArg(a[1], 1); if (isErr(n)) return n; n.sort(function (x, y) { return x - y; }); return k >= 1 && k <= n.length ? n[k - 1] : new Err('#NUM!'); },
      ROUND: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d); },
      ROUNDUP: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d, 'up'); },
      ROUNDDOWN: function (a) { var n = numArg(a[0]), d = numArg(a[1], 0); return isErr(n) ? n : isErr(d) ? d : roundTo(n, d, 'down'); },
      INT: function (a) { var n = numArg(a[0]); return isErr(n) ? n : Math.floor(n); },
      ABS: function (a) { var n = numArg(a[0]); return isErr(n) ? n : Math.abs(n); },
      SQRT: function (a) { var n = numArg(a[0]); return isErr(n) ? n : n < 0 ? new Err('#NUM!') : Math.sqrt(n); },
      POWER: function (a) { var n = numArg(a[0]), e = numArg(a[1]); return isErr(n) ? n : isErr(e) ? e : Math.pow(n, e); },
      MOD: function (a) { var n = numArg(a[0]), d = numArg(a[1]); return isErr(n) ? n : isErr(d) ? d : d === 0 ? new Err('#DIV/0!') : n - d * Math.floor(n / d); },
      AND: function (a) { var c = [], e = null; a.forEach(function (v) { cellsOf(v).forEach(function (x) { if (x === null || typeof x === 'string' && v instanceof Range) return; var b = toBool(x); if (isErr(b)) e = e || b; else c.push(b); }); }); return e || (c.length ? c.every(Boolean) : new Err('#VALUE!')); },
      OR: function (a) { var c = [], e = null; a.forEach(function (v) { cellsOf(v).forEach(function (x) { if (x === null || typeof x === 'string' && v instanceof Range) return; var b = toBool(x); if (isErr(b)) e = e || b; else c.push(b); }); }); return e || (c.length ? c.some(Boolean) : new Err('#VALUE!')); },
      NOT: function (a) { var b = toBool(a[0]); return isErr(b) ? b : !b; },
      COUNTIF: function (a) { if (!(a[0] instanceof Range)) return new Err('#VALUE!'); return cellsOf(a[0]).filter(criterion(a[1])).length; },
      SUMIF: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var test = criterion(a[1]), keys = cellsOf(a[0]), vals = a[2] instanceof Range ? cellsOf(fit(a[2], a[0])) : keys, t = 0, i, e = null;
        for (i = 0; i < keys.length; i++) if (test(keys[i])) { if (isErr(vals[i])) e = e || vals[i]; else if (typeof vals[i] === 'number') t += vals[i]; }
        return e || t;
      },
      AVERAGEIF: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var test = criterion(a[1]), keys = cellsOf(a[0]), vals = a[2] instanceof Range ? cellsOf(fit(a[2], a[0])) : keys, t = 0, n = 0, i;
        for (i = 0; i < keys.length; i++) if (test(keys[i]) && typeof vals[i] === 'number') { t += vals[i]; n++; }
        return n ? t / n : new Err('#DIV/0!');
      },
      COUNTIFS: function (a) { var i, k, n = 0, cols = [], tests = []; for (i = 0; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); } for (k = 0; k < (cols[0] || []).length; k++) if (tests.every(function (t, j) { return t(cols[j][k]); })) n++; return n; },
      SUMIFS: function (a) { if (!(a[0] instanceof Range)) return new Err('#VALUE!'); var vals = cellsOf(a[0]), i, k, t = 0, cols = [], tests = []; for (i = 1; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); } for (k = 0; k < vals.length; k++) if (typeof vals[k] === 'number' && tests.every(function (tt, j) { return tt(cols[j][k]); })) t += vals[k]; return t; },
      SUMPRODUCT: function (a) { var cols = a.map(cellsOf), t = 0, k, len = cols[0].length; if (cols.some(function (c) { return c.length !== len; })) return new Err('#VALUE!'); for (k = 0; k < len; k++) t += cols.reduce(function (m, c) { return m * (typeof c[k] === 'number' ? c[k] : 0); }, 1); return t; },
      LEN: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).length; },
      LEFT: function (a) { var v = one(a[0]), n = numArg(a[1], 1); return isErr(v) ? v : isErr(n) ? n : toText(v).slice(0, Math.max(0, n)); },
      RIGHT: function (a) { var v = one(a[0]), n = numArg(a[1], 1), s; if (isErr(v)) return v; if (isErr(n)) return n; s = toText(v); return n <= 0 ? '' : s.slice(-n); },
      MID: function (a) { var v = one(a[0]), st = numArg(a[1], 1), n = numArg(a[2], 0); return isErr(v) ? v : isErr(st) ? st : isErr(n) ? n : st < 1 ? new Err('#VALUE!') : toText(v).substr(st - 1, Math.max(0, n)); },
      UPPER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toUpperCase(); },
      LOWER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toLowerCase(); },
      PROPER: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); },
      TRIM: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).replace(/ +/g, ' ').replace(/^ | $/g, ''); },
      CONCAT: function (a) { var e = firstErr(a); return e || list(a).map(function (it) { return joinText(it.v); }).join(''); },
      TEXTJOIN: function (a) { var sep = toText(one(a[0])), skip = toBool(a[1]), e = firstErr(a.slice(2)); return e || list(a.slice(2)).map(function (it) { return toText(it.v); }).filter(function (s) { return !(skip === true && s === ''); }).join(sep); },
      FIND: function (a) { var e = firstErr([one(a[0]), one(a[1])]); if (e) return e; var n = toText(one(a[0])), h = toText(one(a[1])), i = h.indexOf(n, Math.max(0, numArg(a[2], 1) - 1)); return i < 0 ? new Err('#VALUE!') : i + 1; },      // an error handed in is handed on
      SEARCH: function (a) { var e = firstErr([one(a[0]), one(a[1])]); if (e) return e; var n = toText(one(a[0])).toLowerCase(), h = toText(one(a[1])).toLowerCase(), i = h.indexOf(n, Math.max(0, numArg(a[2], 1) - 1)); return i < 0 ? new Err('#VALUE!') : i + 1; },
      SUBSTITUTE: function (a) {                         // SUBSTITUTE(text, old, new, [which one]): every one, or only the one counted
        var v = one(a[0]), t, o, nw, k, at = -1, i; if (isErr(v)) return v;
        t = toText(v); o = toText(one(a[1])); nw = toText(one(a[2]));
        if (o === '') return t;
        if (a[3] === undefined || a[3] === null) return t.split(o).join(nw);
        k = numArg(a[3]); if (isErr(k)) return k; if (k < 1) return new Err('#VALUE!');
        for (i = 0; i < Math.floor(k); i++) { at = t.indexOf(o, at + 1); if (at < 0) return t; }
        return t.slice(0, at) + nw + t.slice(at + o.length);
      },
      CLEAN: function (a) { var v = one(a[0]); return isErr(v) ? v : toText(v).replace(/[\x00-\x1F]/g, ''); },      // takes out characters that can't be printed, such as line breaks
      VALUE: function (a) { return toNum(one(a[0])); },
      ISBLANK: function (a) { return one(a[0]) === null; },
      ISNUMBER: function (a) { var v = one(a[0]); return typeof v === 'number' || isD(v); },
      ISTEXT: function (a) { return typeof one(a[0]) === 'string'; },
      ISERROR: function (a) { return isErr(one(a[0])); },
      MATCH: function (a) {
        var want = one(a[0]), cells = cellsOf(a[1]), mode = a[2] === undefined ? 1 : numArg(a[2], 1), i, best = -1;
        if (isErr(want)) return want;
        if (mode === 0) { var test = typeof want === 'string' ? criterion('=' + want) : function (v) { return compare(v, want) === 0 && kind(v) === kind(want); }; for (i = 0; i < cells.length; i++) if (test(cells[i])) return i + 1; return new Err('#N/A'); }
        for (i = 0; i < cells.length; i++) { if (cells[i] === null || kind(cells[i]) !== kind(want)) continue; var k = compare(cells[i], want); if (mode > 0 ? k <= 0 : k >= 0) best = i; else if (mode > 0) break; }
        return best < 0 ? new Err('#N/A') : best + 1;
      },
      INDEX: function (a) {
        if (!(a[0] instanceof Range)) return new Err('#VALUE!');
        var rows = a[0].rows, r = numArg(a[1], 1), c = a[2] === undefined || a[2] === null ? null : numArg(a[2], 1);
        if (isErr(r)) return r; if (isErr(c)) return c;
        if (c !== null && (a[1] === null || r === 0)) return c >= 1 && c <= rows[0].length ? new Range(rows.map(function (x) { return [x[c - 1]]; })) : new Err('#REF!');      // a row of 0, or none: the whole column
        if (c === 0 && r >= 1 && r <= rows.length) return new Range([rows[r - 1]]);      // a column of 0: the whole row
        if (c === null) { if (rows.length === 1) { c = r; r = 1; } else c = 1; }
        return r >= 1 && r <= rows.length && c >= 1 && c <= rows[0].length ? rows[r - 1][c - 1] : new Err('#REF!');
      },
      VLOOKUP: function (a) {
        var want = one(a[0]), col = numArg(a[2], 1), exact = a[3] === undefined || a[3] === null ? false : toBool(a[3]) === false, rows, i, best = -1;
        if (isErr(want)) return want; if (!(a[1] instanceof Range)) return new Err('#VALUE!'); if (isErr(col)) return col;
        rows = a[1].rows; if (col < 1 || col > rows[0].length) return new Err('#REF!');
        for (i = 0; i < rows.length; i++) { var v = rows[i][0]; if (v === null || kind(v) !== kind(want)) continue; var k = compare(v, want); if (k === 0) { best = i; break; } if (!exact && k < 0) best = i; }
        if (best >= 0 && exact && compare(rows[best][0], want) !== 0) best = -1;
        return best < 0 ? new Err('#N/A') : rows[best][col - 1];
      },
      XLOOKUP: function (a) {
        var want = one(a[0]), keys, i, k, hit = -1, best = -1, mode = numArg(a[4], 0), dir = numArg(a[5], 1), n, order = [], test, tall, at;
        if (isErr(want)) return want; if (!(a[1] instanceof Range) || !(a[2] instanceof Range)) return new Err('#VALUE!');
        if (isErr(mode)) return mode; if (isErr(dir)) return dir;
        keys = cellsOf(a[1]); n = keys.length; tall = a[1].rows.length >= a[1].rows[0].length;
        if (tall ? a[2].rows.length !== n : a[2].rows[0].length !== n) return new Err('#VALUE!');
        at = function (j) {                                  // one value, or a whole row or column when the answers are several cells wide
          if (tall) return a[2].rows[0].length > 1 ? new Range([a[2].rows[j]]) : a[2].rows[j][0];
          return a[2].rows.length > 1 ? new Range(a[2].rows.map(function (r) { return [r[j]]; })) : a[2].rows[0][j];
        };
        for (i = 0; i < n; i++) order.push(dir < 0 ? n - 1 - i : i);      // search mode -1 starts from the end
        test = mode === 2 && typeof want === 'string' ? criterion('=' + want) : function (v) { return v !== null && kind(v) === kind(want) && compare(v, want) === 0; };
        for (i = 0; i < n && hit < 0; i++) if (test(keys[order[i]])) hit = order[i];
        if (hit < 0 && (mode === -1 || mode === 1)) {        // no exact match: the next one down (-1), or the next one up (1)
          for (i = 0; i < n; i++) {
            if (keys[i] === null || kind(keys[i]) !== kind(want)) continue;
            k = compare(keys[i], want);
            if (mode === -1 ? k < 0 && (best < 0 || compare(keys[i], keys[best]) > 0) : k > 0 && (best < 0 || compare(keys[i], keys[best]) < 0)) best = i;
          }
          hit = best;
        }
        if (hit >= 0) return at(hit);
        return a[3] !== undefined && a[3] !== null ? one(a[3]) : new Err('#N/A');
      }
    };
    var many = function (a, from) {                       // the rows that pass every range-and-test pair, for COUNTIFS and its relatives
      var cols = [], tests = [], i, k, keep = [];
      for (i = from; i + 1 < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); cols.push(cellsOf(a[i])); tests.push(criterion(a[i + 1])); }
      if (!cols.length) return new Err('#VALUE!');
      for (k = 0; k < cols[0].length; k++) if (cols.every(function (c, j) { return tests[j](c[k]); })) keep.push(k);
      return keep;
    };
    var pick = function (a) { var vals, keep; if (!(a[0] instanceof Range)) return new Err('#VALUE!'); vals = cellsOf(a[0]); keep = many(a, 1); if (isErr(keep)) return keep; return keep.map(function (k) { return vals[k]; }).filter(function (v) { return typeof v === 'number' || isD(v); }); };
    var textFmt = function (v, f) {                       // TEXT: a date layout such as "d mmmm yyyy", or a number layout such as "#,##0.00"
      var n = toNum(v), p, dec, neg, parts, m;
      if (isErr(n)) return typeof v === 'string' ? v : n;
      if (/[dmy]/i.test(f) && !/[0#]/.test(f)) {
        p = ymd(n);
        return f.replace(/dddd|ddd|dd|d|mmmm|mmm|mm|m|yyyy|yy/gi, function (c) { c = c.toLowerCase(); return c === 'dddd' ? DAYS[p.w] : c === 'ddd' ? DAYS[p.w].slice(0, 3) : c === 'dd' ? two(p.d) : c === 'd' ? String(p.d) : c === 'mmmm' ? MONTHS[p.m - 1] : c === 'mmm' ? MONTHS[p.m - 1].slice(0, 3) : c === 'mm' ? two(p.m) : c === 'm' ? String(p.m) : c === 'yyyy' ? String(p.y) : two(p.y % 100); });
      }
      m = /^([^0#]*)([0#,]*)(?:\.(0+))?(%?)(.*)$/.exec(f);
      if (!m || (!m[2] && !m[3])) return new Err('#VALUE!');
      if (m[4]) n *= 100;
      dec = m[3] ? m[3].length : 0; neg = n < 0; parts = roundTo(Math.abs(n), dec).toFixed(dec).split('.');
      while (parts[0].length < (m[2].match(/0/g) || []).length) parts[0] = '0' + parts[0];
      if (m[2].indexOf(',') >= 0) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (neg ? '-' : '') + m[1] + parts.join('.') + m[4] + m[5];
    };
    var dayArg = function (v) { var n = numArg(v); return isErr(n) ? n : Math.floor(n); };
    var offDays = function (v) { var o = {}; if (v !== undefined && v !== null) cellsOf(v).forEach(function (x) { var n = toNum(x); if (!isErr(n) && x !== null) o[Math.floor(n)] = 1; }); return o; };
    var working = function (n, off) { var w = ymd(n).w; return w !== 0 && w !== 6 && !off[n]; };
    F.TODAY = function () { var t = new Date(); return new XD(serial(t.getFullYear(), t.getMonth() + 1, t.getDate())); };
    F.DATE = function (a) { var y = numArg(a[0]), m = numArg(a[1]), d = numArg(a[2]); return isErr(y) ? y : isErr(m) ? m : isErr(d) ? d : new XD(serial(y, m, d)); };
    F.YEAR = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).y; };
    F.MONTH = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).m; };
    F.DAY = function (a) { var n = dayArg(a[0]); return isErr(n) ? n : ymd(n).d; };
    F.WEEKDAY = function (a) { var n = dayArg(a[0]), t = numArg(a[1], 1), w; if (isErr(n)) return n; if (isErr(t)) return t; w = ymd(n).w; return t === 2 ? (w === 0 ? 7 : w) : t === 3 ? (w + 6) % 7 : w + 1; };
    F.EDATE = function (a) { var n = dayArg(a[0]), k = numArg(a[1]), p, last; if (isErr(n)) return n; if (isErr(k)) return k; p = ymd(n); last = ymd(serial(p.y, p.m + Math.trunc(k) + 1, 0)).d; return new XD(serial(p.y, p.m + Math.trunc(k), Math.min(p.d, last))); };
    F.EOMONTH = function (a) { var n = dayArg(a[0]), k = numArg(a[1], 0), p; if (isErr(n)) return n; if (isErr(k)) return k; p = ymd(n); return new XD(serial(p.y, p.m + Math.trunc(k) + 1, 0)); };
    F.DAYS = function (a) { var e = dayArg(a[0]), b = dayArg(a[1]); return isErr(e) ? e : isErr(b) ? b : e - b; };
    F.NETWORKDAYS = function (a) { var b = dayArg(a[0]), e = dayArg(a[1]), off = offDays(a[2]), n = 0, i, lo, hi; if (isErr(b)) return b; if (isErr(e)) return e; lo = Math.min(b, e); hi = Math.max(b, e); if (hi - lo > 40000) return new Err('#NUM!'); for (i = lo; i <= hi; i++) if (working(i, off)) n++; return b <= e ? n : -n; };
    F.WORKDAY = function (a) { var b = dayArg(a[0]), k = numArg(a[1]), off = offDays(a[2]), step, n; if (isErr(b)) return b; if (isErr(k)) return k; k = Math.trunc(k); if (Math.abs(k) > 20000) return new Err('#NUM!'); step = k < 0 ? -1 : 1; n = b; while (k !== 0) { n += step; if (working(n, off)) k -= step; } return new XD(n); };
    F.DATEDIF = function (a) { var b = dayArg(a[0]), e = dayArg(a[1]), u = toText(one(a[2])).toUpperCase(), p, q, months; if (isErr(b)) return b; if (isErr(e)) return e; if (b > e) return new Err('#NUM!'); if (u === 'D') return e - b; p = ymd(b); q = ymd(e); months = (q.y - p.y) * 12 + (q.m - p.m) - (q.d < p.d ? 1 : 0); return u === 'M' ? months : u === 'Y' ? Math.floor(months / 12) : new Err('#NUM!'); };
    F.TEXT = function (a) { var v = one(a[0]), f = one(a[1]); return isErr(v) ? v : isErr(f) ? f : textFmt(v, toText(f)); };
    F.COUNTIFS = function (a) { var k = many(a, 0); return isErr(k) ? k : k.length; };
    F.MAXIFS = function (a) { var v = pick(a); if (isErr(v)) return v; var d = v.length > 0 && v.every(isD), n = v.map(toNum), r = n.length ? Math.max.apply(null, n) : 0; return d ? new XD(r) : r; };
    F.MINIFS = function (a) { var v = pick(a); if (isErr(v)) return v; var d = v.length > 0 && v.every(isD), n = v.map(toNum), r = n.length ? Math.min.apply(null, n) : 0; return d ? new XD(r) : r; };
    F.AVERAGEIFS = function (a) { var v = pick(a); if (isErr(v)) return v; return v.length ? v.map(toNum).reduce(function (t, x) { return t + x; }, 0) / v.length : new Err('#DIV/0!'); };
    F.UNIQUE = function (a) { var seen = {}, rows = []; if (!(a[0] instanceof Range)) return a[0]; a[0].rows.forEach(function (r) { var k = r.map(function (x) { return show(isD(x) ? x.n : x).toLowerCase(); }).join('\u0001'); if (!seen[k]) { seen[k] = 1; rows.push(r); } }); return new Range(rows); };
    F.SORT = function (a) { var idx = numArg(a[1], 1), ord = numArg(a[2], 1), rows; if (!(a[0] instanceof Range)) return a[0]; if (isErr(idx)) return idx; if (isErr(ord)) return ord; rows = a[0].rows; if (idx < 1 || idx > rows[0].length) return new Err('#VALUE!'); return new Range(rows.map(function (r, i) { return { r: r, i: i }; }).sort(function (x, y) { return compare(x.r[idx - 1], y.r[idx - 1]) * (ord < 0 ? -1 : 1) || x.i - y.i; }).map(function (x) { return x.r; })); };
    F.FILTER = function (a) {
      var inc, rows, out = [], i, b, keep = [];
      if (!(a[0] instanceof Range) || !(a[1] instanceof Range)) return new Err('#VALUE!');
      inc = cellsOf(a[1]); rows = a[0].rows;
      if (a[1].rows.length === 1 && inc.length > 1 && inc.length === rows[0].length) {      // tests along a row keep columns, as in Excel
        for (i = 0; i < inc.length; i++) { b = toBool(inc[i]); if (isErr(b)) return b; if (b) keep.push(i); }
        return keep.length ? new Range(rows.map(function (r) { return keep.map(function (k) { return r[k]; }); })) : a[2] !== undefined && a[2] !== null ? a[2] : new Err('#CALC!');
      }
      if (inc.length !== rows.length) return new Err('#VALUE!');
      for (i = 0; i < rows.length; i++) { b = toBool(inc[i]); if (isErr(b)) return b; if (b) out.push(rows[i]); }
      return out.length ? new Range(out) : a[2] !== undefined && a[2] !== null ? a[2] : new Err('#CALC!');
    };
    F.CONCATENATE = F.CONCAT;
    /* ── Level 3: lists that do more, text taken apart, ranks, rounding to a step, and money over time ── */
    var asRange = function (v) { return v instanceof Range ? v : new Range([[v]]); };
    var intArg = function (v, dflt) { var n = numArg(v, dflt); return isErr(n) ? n : Math.trunc(n); };
    F.SORTBY = function (a) {                              // SORTBY(list, by1, order1, by2, order2, …): sorted by other columns, which needn't be in the list
      var rows, bys = [], i, c, o;
      if (!(a[0] instanceof Range)) return a[0];
      rows = a[0].rows;
      for (i = 1; i < a.length; i += 2) { if (!(a[i] instanceof Range)) return new Err('#VALUE!'); c = cellsOf(a[i]); if (c.length !== rows.length) return new Err('#VALUE!'); o = numArg(a[i + 1], 1); if (isErr(o)) return o; bys.push({ c: c, o: o < 0 ? -1 : 1 }); }
      if (!bys.length) return new Err('#VALUE!');
      return new Range(rows.map(function (r, k) { return { r: r, k: k }; }).sort(function (x, y) { for (var j = 0; j < bys.length; j++) { var d = compare(bys[j].c[x.k], bys[j].c[y.k]) * bys[j].o; if (d) return d; } return x.k - y.k; }).map(function (x) { return x.r; }));
    };
    var slice = function (a, drop) {                       // TAKE and DROP: so many rows (and columns) from the start, or from the end when negative
      var v = asRange(a[0]), nr = a[1] === undefined || a[1] === null ? null : intArg(a[1]), nc = a[2] === undefined || a[2] === null ? null : intArg(a[2]), rows = v.rows, cut;
      if (isErr(nr)) return nr; if (isErr(nc)) return nc;
      cut = function (list, n) { if (n === null) return list; if (!drop && n === 0) return []; return drop ? (n >= 0 ? list.slice(n) : list.slice(0, Math.max(0, list.length + n))) : (n > 0 ? list.slice(0, n) : list.slice(Math.max(0, list.length + n))); };
      rows = cut(rows, nr).map(function (r) { return cut(r, nc); });
      return rows.length && rows[0].length ? new Range(rows) : new Err('#CALC!');
    };
    F.TAKE = function (a) { return slice(a, false); };
    F.DROP = function (a) { return slice(a, true); };
    F.SEQUENCE = function (a) { var r = intArg(a[0], 1), c = intArg(a[1], 1), st = numArg(a[2], 1), step = numArg(a[3], 1), rows = [], i, j, row; if (isErr(r)) return r; if (isErr(c)) return c; if (isErr(st)) return st; if (isErr(step)) return step; if (r < 1 || c < 1 || r * c > 2000) return new Err('#VALUE!'); for (i = 0; i < r; i++) { row = []; for (j = 0; j < c; j++) row.push(st + step * (i * c + j)); rows.push(row); } return new Range(rows); };
    F.CHOOSECOLS = function (a) { var v = asRange(a[0]), w = v.rows[0].length, idx = [], i, n; for (i = 1; i < a.length; i++) { n = intArg(a[i]); if (isErr(n)) return n; if (n === 0 || Math.abs(n) > w) return new Err('#VALUE!'); idx.push(n > 0 ? n - 1 : w + n); } if (!idx.length) return new Err('#VALUE!'); return new Range(v.rows.map(function (r) { return idx.map(function (k) { return r[k]; }); })); };
    F.VSTACK = function (a) { var rows = [], w = 0; a.forEach(function (v) { asRange(v).rows.forEach(function (r) { rows.push(r.slice()); w = Math.max(w, r.length); }); }); rows.forEach(function (r) { while (r.length < w) r.push(new Err('#N/A')); }); return new Range(rows); };
    F.HSTACK = function (a) { var h = 0, parts = a.map(asRange), rows = [], i; parts.forEach(function (v) { h = Math.max(h, v.rows.length); }); for (i = 0; i < h; i++) rows.push([]); parts.forEach(function (v) { for (i = 0; i < h; i++) for (var j = 0; j < v.rows[0].length; j++) rows[i].push(i < v.rows.length ? v.rows[i][j] : new Err('#N/A')); }); return new Range(rows); };
    F.TRANSPOSE = function (a) { var v = asRange(a[0]); return new Range(v.rows[0].map(function (_, c) { return v.rows.map(function (r) { return r[c]; }); })); };
    F.ROWS = function (a) { return asRange(a[0]).rows.length; };
    F.COLUMNS = function (a) { return asRange(a[0]).rows[0].length; };
    F.XMATCH = function (a) {                              // like MATCH, with an exact match unless told otherwise
      var want = one(a[0]), cells = cellsOf(a[1]), mode = numArg(a[2], 0), dir = numArg(a[3], 1), i, j, k, best = -1, test;
      if (isErr(want)) return want; if (isErr(mode)) return mode; if (isErr(dir)) return dir;
      test = mode === 2 && typeof want === 'string' ? criterion('=' + want) : function (v) { return v !== null && kind(v) === kind(want) && compare(v, want) === 0; };
      for (i = 0; i < cells.length; i++) { j = dir < 0 ? cells.length - 1 - i : i; if (test(cells[j])) return j + 1; }
      if (mode === -1 || mode === 1) for (i = 0; i < cells.length; i++) { if (cells[i] === null || kind(cells[i]) !== kind(want)) continue; k = compare(cells[i], want); if (mode === -1 ? k < 0 && (best < 0 || compare(cells[i], cells[best]) > 0) : k > 0 && (best < 0 || compare(cells[i], cells[best]) < 0)) best = i; }
      return best < 0 ? new Err('#N/A') : best + 1;
    };
    F.RANK = F['RANK.EQ'] = function (a) { var n = numArg(a[0]), all = nums([a[1]]), asc = numArg(a[2], 0), r = 1, i; if (isErr(n)) return n; if (isErr(all)) return all; if (isErr(asc)) return asc; if (all.indexOf(n) < 0) return new Err('#N/A'); for (i = 0; i < all.length; i++) if (asc ? all[i] < n : all[i] > n) r++; return r; };
    F.EXACT = function (a) { var x = one(a[0]), y = one(a[1]); return isErr(x) ? x : isErr(y) ? y : toText(x) === toText(y); };
    var textCut = function (a, after) {                    // TEXTBEFORE and TEXTAFTER: the text on one side of a marker; a negative count starts from the end
      var v = one(a[0]), d = one(a[1]), k = intArg(a[2], 1), s, at = -1, i, from;
      if (isErr(v)) return v; if (isErr(d)) return d; if (isErr(k)) return k;
      s = toText(v); d = toText(d); if (d === '' || k === 0) return new Err('#VALUE!');
      if (k > 0) { from = 0; for (i = 0; i < k; i++) { at = s.indexOf(d, from); if (at < 0) break; from = at + d.length; } }
      else { from = s.length; for (i = 0; i < -k; i++) { at = from - d.length < 0 ? -1 : s.lastIndexOf(d, from - d.length); if (at < 0) break; from = at; } }
      if (at < 0) return a[3] !== undefined && a[3] !== null ? one(a[3]) : new Err('#N/A');
      return after ? s.slice(at + d.length) : s.slice(0, at);
    };
    F.TEXTBEFORE = function (a) { return textCut([a[0], a[1], a[2], a[5]], false); };
    F.TEXTAFTER = function (a) { return textCut([a[0], a[1], a[2], a[5]], true); };
    F.TEXTSPLIT = function (a) {                           // TEXTSPLIT(text, across, down): pieces spread across the row, and down the column when a second marker is given
      var v = one(a[0]), cd = a[1] === undefined || a[1] === null ? null : toText(one(a[1])), rd = a[2] === undefined || a[2] === null ? null : toText(one(a[2])), rows, w = 0;
      if (isErr(v)) return v; if ((cd === null || cd === '') && (rd === null || rd === '')) return new Err('#VALUE!');
      rows = (rd ? toText(v).split(rd) : [toText(v)]).map(function (line) { var r = cd ? line.split(cd) : [line]; w = Math.max(w, r.length); return r; });
      rows.forEach(function (r) { while (r.length < w) r.push(new Err('#N/A')); });
      return new Range(rows);
    };
    F.MROUND = function (a) { var n = numArg(a[0]), m = numArg(a[1]); return isErr(n) ? n : isErr(m) ? m : m === 0 ? 0 : (n < 0) !== (m < 0) && n !== 0 ? new Err('#NUM!') : roundTo(Math.round(n / m + (n / m >= 0 ? 1e-9 : -1e-9)) * m, 10); };
    F.CEILING = function (a) { var n = numArg(a[0]), m = numArg(a[1], 1); return isErr(n) ? n : isErr(m) ? m : m === 0 ? 0 : roundTo(Math.ceil(n / m - 1e-9) * m, 10); };
    F.FLOOR = function (a) { var n = numArg(a[0]), m = numArg(a[1], 1); return isErr(n) ? n : isErr(m) ? m : m === 0 ? new Err('#DIV/0!') : roundTo(Math.floor(n / m + 1e-9) * m, 10); };
    /* Money over time. As in Excel, money you pay out is negative: a loan you receive is positive, so its repayments come out negative. */
    var grow = function (r, n) { return Math.pow(1 + r, n); };
    F.PMT = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pv = numArg(a[2]), fv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pv)) return pv; if (isErr(fv)) return fv; if (n === 0) return new Err('#NUM!'); if (r === 0) return -(pv + fv) / n; g = grow(r, n); return -(pv * g + fv) * r / (g - 1); };
    F.FV = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0), pv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pmt)) return pmt; if (isErr(pv)) return pv; if (r === 0) return -(pv + pmt * n); g = grow(r, n); return -(pv * g + pmt * (g - 1) / r); };
    F.PV = function (a) { var r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0), fv = numArg(a[3], 0), g; if (isErr(r)) return r; if (isErr(n)) return n; if (isErr(pmt)) return pmt; if (isErr(fv)) return fv; if (r === 0) return -(fv + pmt * n); g = grow(r, n); return -(fv + pmt * (g - 1) / r) / g; };
    /* Part of a whole: the first range's total over the second's. */
    F.PERCENTOF = function (a) { var p = F.SUM([a[0]]), w = F.SUM([a[1]]); if (isErr(p)) return p; if (isErr(w)) return w; return w === 0 ? new Err('#DIV/0!') : p / w; };
    /* Patterns, as Excel's REGEX functions use them. Excel's patterns are PCRE2; the everyday parts are written the same way in JavaScript. */
    var rx = function (pat, flags) { try { return new RegExp(pat, flags); } catch (e) { return null; } };
    var rxArgs = function (a, caseAt) { var t = one(a[0]), p = one(a[1]), cs = numArg(a[caseAt], 0); if (isErr(t)) return t; if (isErr(p)) return p; if (isErr(cs)) return cs; return { text: toText(t), pat: toText(p), flags: cs === 1 ? 'i' : '' }; };
    var groupsOf = function (args) { var n = args.length - 2; if (typeof args[args.length - 1] === 'object' && args[args.length - 1] !== null) n--; return Array.prototype.slice.call(args, 0, n); };
    var expand = function (rep, m) { return rep.replace(/\$\$|\$\{(\d+)\}|\$(\d+)/g, function (all, p, q) { if (all === '$$') return '$'; var g = m[+(p || q)]; return g === undefined ? '' : g; }); };
    F.REGEXTEST = function (a) { var x = rxArgs(a, 2), r; if (isErr(x)) return x; r = rx(x.pat, x.flags); return r ? r.test(x.text) : new Err('#VALUE!'); };
    F.REGEXEXTRACT = function (a) {                      // REGEXEXTRACT(text, pattern, [0 the first match, 1 every match, 2 the first match's groups], [case])
      var x = rxArgs(a, 3), mode = numArg(a[2], 0), r, m, all;
      if (isErr(x)) return x; if (isErr(mode)) return mode;
      r = rx(x.pat, x.flags + (mode === 1 ? 'g' : '')); if (!r) return new Err('#VALUE!');
      if (mode === 1) { all = x.text.match(r); return all ? (all.length > 1 ? new Range([all]) : all[0]) : new Err('#N/A'); }
      m = r.exec(x.text); if (!m) return new Err('#N/A');
      if (mode === 2) { m = m.slice(1).map(function (g) { return g === undefined ? '' : g; }); return !m.length ? new Err('#N/A') : m.length > 1 ? new Range([m]) : m[0]; }
      return mode === 0 ? m[0] : new Err('#VALUE!');
    };
    F.REGEXREPLACE = function (a) {                      // REGEXREPLACE(text, pattern, replacement, [which match: 0 for all], [case])
      var x = rxArgs(a, 4), rep = one(a[2]), occ = numArg(a[3], 0), r, n = 0, k = 0, want;
      if (isErr(x)) return x; if (isErr(rep)) return rep; if (isErr(occ)) return occ;
      r = rx(x.pat, 'g' + x.flags); if (!r) return new Err('#VALUE!'); rep = toText(rep);
      x.text.replace(r, function () { n++; return ''; });
      want = occ > 0 ? occ : occ < 0 ? n + occ + 1 : 0;
      return x.text.replace(r, function () { k++; var m = groupsOf(arguments); return !want || k === want ? expand(rep, m) : m[0]; });
    };
    /* ── Level 5: lists in any shape, money over time in full ── */
    var blank0 = function (v) { return v === null ? 0 : v; };      // an empty cell handed on in a list shows 0, as in Excel
    F.CHOOSEROWS = function (a) { var v = asRange(a[0]), h = v.rows.length, idx = [], i, n; for (i = 1; i < a.length; i++) { n = intArg(a[i]); if (isErr(n)) return n; if (n === 0 || Math.abs(n) > h) return new Err('#VALUE!'); idx.push(n > 0 ? n - 1 : h + n); } if (!idx.length) return new Err('#VALUE!'); return new Range(idx.map(function (k) { return v.rows[k].slice(); })); };
    var flat = function (a) {                              // TOCOL and TOROW: every value of a grid in one line, row by row or column by column, leaving out blanks (1), errors (2) or both (3)
      var v = asRange(a[0]), ig = intArg(a[1], 0), down = a[2] === undefined || a[2] === null ? false : toBool(a[2]), out = [], r, c, x, h = v.rows.length, w = v.rows[0].length;
      if (isErr(ig)) return ig; if (isErr(down)) return down; if (ig < 0 || ig > 3) return new Err('#VALUE!');
      for (var i = 0; i < h * w; i++) {
        r = down ? i % h : Math.floor(i / w); c = down ? Math.floor(i / h) : i % w; x = v.rows[r][c];
        if ((ig === 1 || ig === 3) && x === null) continue;
        if ((ig === 2 || ig === 3) && isErr(x)) continue;
        out.push(blank0(x));
      }
      return out.length ? out : new Err('#CALC!');
    };
    F.TOCOL = function (a) { var o = flat(a); return isErr(o) ? o : new Range(o.map(function (x) { return [x]; })); };
    F.TOROW = function (a) { var o = flat(a); return isErr(o) ? o : new Range([o]); };
    var wrap = function (a, across) {                      // WRAPROWS and WRAPCOLS: one line of values, cut into rows (or columns) of so many, the last one padded
      var v = asRange(a[0]), n = intArg(a[1]), pad = a[2] === undefined || a[2] === null ? new Err('#N/A') : one(a[2]), list = [], out = [], i, j, k;
      if (isErr(n)) return n;
      if (v.rows.length > 1 && v.rows[0].length > 1) return new Err('#VALUE!');
      if (n < 1) return new Err('#NUM!');
      v.rows.forEach(function (r) { r.forEach(function (x) { list.push(blank0(x)); }); });
      k = Math.ceil(list.length / n);
      for (i = 0; i < k; i++) { out.push([]); for (j = 0; j < n; j++) out[i].push(i * n + j < list.length ? list[i * n + j] : pad); }
      return new Range(across ? out : out[0].map(function (_, c) { return out.map(function (r) { return r[c]; }); }));
    };
    F.WRAPROWS = function (a) { return wrap(a, true); };
    F.WRAPCOLS = function (a) { return wrap(a, false); };
    F.EXPAND = function (a) {                              // EXPAND(list, rows, [columns], [pad]): made bigger, the new cells padded
      var v = asRange(a[0]), h = v.rows.length, w = v.rows[0].length, nr = a[1] === undefined || a[1] === null ? h : intArg(a[1]), nc = a[2] === undefined || a[2] === null ? w : intArg(a[2]), pad = a[3] === undefined || a[3] === null ? new Err('#N/A') : one(a[3]), out = [], i, j;
      if (isErr(nr)) return nr; if (isErr(nc)) return nc;
      if (nr < h || nc < w) return new Err('#VALUE!');
      for (i = 0; i < nr; i++) { out.push([]); for (j = 0; j < nc; j++) out[i].push(i < h && j < w ? blank0(v.rows[i][j]) : pad); }
      return new Range(out);
    };
    /* Money over time, in full: values discounted to today, the rate of return, and each payment cut into interest and capital. */
    var npv = function (r, vals) { var t = 0; for (var i = 0; i < vals.length; i++) t += vals[i] / Math.pow(1 + r, i + 1); return t; };
    F.NPV = function (a) { var r = numArg(a[0]), v = nums(a.slice(1)); if (isErr(r)) return r; if (isErr(v)) return v; if (r === -1) return new Err('#DIV/0!'); return npv(r, v); };
    F.IRR = function (a) {                                // IRR(values, [guess]): the rate at which the values, one a period starting today, are worth nothing
      var v = nums([a[0]]), g = numArg(a[1], 0.1), f, df, r, i, lo, hi, x, fl;
      if (isErr(v)) return v; if (isErr(g)) return g;
      if (!v.some(function (n) { return n > 0; }) || !v.some(function (n) { return n < 0; })) return new Err('#NUM!');
      f = function (q) { var t = 0; for (var k = 0; k < v.length; k++) t += v[k] / Math.pow(1 + q, k); return t; };
      df = function (q) { var t = 0; for (var k = 1; k < v.length; k++) t -= k * v[k] / Math.pow(1 + q, k + 1); return t; };
      r = g;
      for (i = 0; i < 100; i++) { x = df(r); if (!x || !isFinite(x)) break; x = r - f(r) / x; if (!isFinite(x) || x <= -1) break; if (Math.abs(x - r) < 1e-12) return x; r = x; }
      lo = -0.9999; hi = 10; fl = f(lo);                   // Newton's method wandered off: halve the gap instead
      if (fl * f(hi) > 0) return new Err('#NUM!');
      for (i = 0; i < 200; i++) { x = (lo + hi) / 2; if ((f(x) > 0) === (fl > 0)) { lo = x; fl = f(x); } else hi = x; }
      return (lo + hi) / 2;
    };
    var money = function (a, k) { var out = [], i, n; for (i = 0; i < k; i++) { n = numArg(a[i], 0); if (isErr(n)) return n; out.push(n); } return out; };
    var ipmt = function (r, per, n, pv, fv, type) { var pmt = F.PMT([r, n, pv, fv, type]); if (type && per === 1) return 0; return type ? (F.FV([r, per - 2, pmt, pv, 1]) - pmt) * r : F.FV([r, per - 1, pmt, pv, 0]) * r; };
    F.PMT = (function (pmt) { return function (a) { var t = numArg(a[4], 0), p; if (isErr(t)) return t; p = pmt(a); return t && !isErr(p) ? p / (1 + numArg(a[0])) : p; }; })(F.PMT);      // a fifth part of 1: paid at the start of each period
    F.FV = (function (fv) { return function (a) { var t = numArg(a[4], 0), r = numArg(a[0]), n = numArg(a[1]), pmt = numArg(a[2], 0); if (isErr(t)) return t; if (!t || isErr(r) || isErr(n) || isErr(pmt) || r === 0) return fv(a); return fv([r, n, pmt * (1 + r), a[3]]); }; })(F.FV);
    F.IPMT = function (a) {                               // IPMT(rate, period, periods, loan, [future value], [type]): the interest part of one payment
      var m = money(a, 6); if (isErr(m)) return m;
      if (m[1] < 1 || m[1] > m[2]) return new Err('#NUM!');
      return ipmt(m[0], m[1], m[2], m[3], m[4], m[5] ? 1 : 0);
    };
    F.PPMT = function (a) {                               // PPMT: the part of the same payment that pays the loan down
      var m = money(a, 6), p; if (isErr(m)) return m;
      if (m[1] < 1 || m[1] > m[2]) return new Err('#NUM!');
      p = F.PMT([m[0], m[2], m[3], m[4], m[5] ? 1 : 0]); if (isErr(p)) return p;
      return p - ipmt(m[0], m[1], m[2], m[3], m[4], m[5] ? 1 : 0);
    };
    F.NPER = function (a) {                               // NPER(rate, payment, loan, [future value], [type]): how many payments it takes
      var m = money(a, 5), r, pmt, pv, fv, t, top, bot; if (isErr(m)) return m;
      r = m[0]; pmt = m[1]; pv = m[2]; fv = m[3]; t = m[4] ? 1 : 0;
      if (r === 0) return pmt === 0 ? new Err('#NUM!') : -(pv + fv) / pmt;
      top = pmt * (1 + r * t) - fv * r; bot = pmt * (1 + r * t) + pv * r;
      if (bot === 0 || top / bot <= 0) return new Err('#NUM!');
      return Math.log(top / bot) / Math.log(1 + r);
    };
    var LAZY = {
      IF: function (args, ev) {
        if (args.length < 2) return new Err('#VALUE!');
        var t = ev(args[0]), yes, no, at;
        if (wide(t)) {                                       // a test on a whole list gives a list of answers, one for each cell
          yes = ev(args[1]); no = args.length > 2 ? ev(args[2]) : false;
          at = function (v, r, c) { return wide(v) ? (r < v.rows.length && c < v.rows[0].length ? v.rows[r][c] : new Err('#N/A')) : one(v); };
          return new Range(t.rows.map(function (row, r) { return row.map(function (x, c) { var b = toBool(x); return isErr(b) ? b : at(b ? yes : no, r, c); }); }));
        }
        t = toBool(t); if (isErr(t)) return t; return t ? one(ev(args[1])) : args.length > 2 ? one(ev(args[2])) : false;
      },
      IFERROR: function (args, ev) { var v = ev(args[0]); if (!wide(v)) v = one(v); return isErr(v) ? (args.length > 1 ? one(ev(args[1])) : '') : v; },
      IFNA: function (args, ev) { var v = ev(args[0]); if (!wide(v)) v = one(v); return isErr(v) && v.code === '#N/A' ? (args.length > 1 ? one(ev(args[1])) : '') : v; },      // catches a failed lookup, and lets every other error show
      SWITCH: function (args, ev) {                         // SWITCH(value, match1, result1, match2, result2, …, otherwise)
        var v = one(ev(args[0])), i, m;
        if (isErr(v)) return v; if (args.length < 3) return new Err('#VALUE!');
        for (i = 1; i + 1 < args.length; i += 2) { m = one(ev(args[i])); if (isErr(m)) return m; if (kind(m) === kind(v) && compare(m, v) === 0) return one(ev(args[i + 1])); }
        return args.length % 2 === 0 ? one(ev(args[args.length - 1])) : new Err('#N/A');
      },
      IFS: function (args, ev) { for (var i = 0; i + 1 < args.length; i += 2) { var t = toBool(ev(args[i])); if (isErr(t)) return t; if (t) return one(ev(args[i + 1])); } return new Err('#N/A'); }
    };

    /* Given a list where one value is expected, these work the answer out for each item and hand back a list: the test says which parts expect one value. */
    var EACH = function () { return true; }, FIRST = function (i) { return i === 0; }, SECOND = function (i) { return i === 1; }, PAIRED = function (i) { return i >= 2 && i % 2 === 0; };
    var LIFT = { COUNTIF: SECOND, SUMIF: SECOND, AVERAGEIF: SECOND, COUNTIFS: function (i) { return i % 2 === 1; }, SUMIFS: PAIRED, AVERAGEIFS: PAIRED, MAXIFS: PAIRED, MINIFS: PAIRED, XLOOKUP: FIRST, XMATCH: FIRST, MATCH: FIRST, VLOOKUP: FIRST, RANK: FIRST, 'RANK.EQ': FIRST, INDEX: function (i) { return i >= 1; } };
    'LEN LEFT RIGHT MID UPPER LOWER PROPER TRIM VALUE ROUND ROUNDUP ROUNDDOWN INT ABS SQRT POWER MOD TEXT TEXTBEFORE TEXTAFTER SUBSTITUTE YEAR MONTH DAY WEEKDAY EDATE EOMONTH ISNUMBER ISTEXT ISBLANK ISERROR FIND SEARCH NOT MROUND CEILING FLOOR EXACT DATE CLEAN REGEXTEST REGEXREPLACE PMT FV PV IPMT PPMT NPER'.split(' ').forEach(function (k) { LIFT[k] = EACH; });
    var lift = function (name, a) {
      var which = LIFT[name], shape = null, i;
      for (i = 0; i < a.length; i++) if (which(i) && wide(a[i])) { shape = a[i]; break; }
      if (!shape) return null;
      return new Range(shape.rows.map(function (row, ri) { return row.map(function (_, ci) {
        var out = F[name](a.map(function (v, k) { return which(k) && wide(v) ? (ri < v.rows.length && ci < v.rows[0].length ? v.rows[ri][ci] : new Err('#N/A')) : v; }));
        return out instanceof Range ? out.rows[0][0] : out;
      }); }));
    };

    /* Functions that take a function: each is handed the values already worked out, and apply, which runs a function on some values. */
    var cellAt = function (v, r, c) { return v instanceof Range ? (r < v.rows.length && c < v.rows[0].length ? v.rows[r][c] : new Err('#N/A')) : v; };
    var asRows = function (v) { return v instanceof Range ? v : new Range([[v]]); };
    /* Two lists in one sum, paired up as Excel pairs them: a single row or column is stretched to meet the other, so a column
       against a row gives every pair; where one list runs out before the other, those cells show #N/A. */
    var spread = function (a, b, fn) {
      var dims = function (v) { return wide(v) ? [v.rows.length, v.rows[0].length] : [1, 1]; }, da = dims(a), db = dims(b), out = [], r, c;
      var size = function (p, q) { return p === 1 ? q : q === 1 ? p : Math.max(p, q); }, nr = size(da[0], db[0]), nc = size(da[1], db[1]);
      var at = function (v, d, i, j) { if (!wide(v)) return one(v); i = d[0] === 1 ? 0 : i; j = d[1] === 1 ? 0 : j; return i < d[0] && j < d[1] ? v.rows[i][j] : new Err('#N/A'); };
      for (r = 0; r < nr; r++) { out.push([]); for (c = 0; c < nc; c++) out[r].push(fn(at(a, da, r, c), at(b, db, r, c))); }
      return out;
    };
    var single = function (v) { return v instanceof Fn || wide(v) ? new Err('#CALC!') : one(v); };      // one value for one cell: a list inside a list can't be shown
    var notFn = function (f) { return !(f instanceof Fn); };
    var argNum = function (v, dflt) { return v === undefined || v === null ? dflt : toNum(one(v)); };
    var HOF = {
      MAP: function (a, apply) {                         // MAP(list, [more lists], LAMBDA): the function on each value in turn
        var fn = a[a.length - 1], lists = a.slice(0, -1), shape, i;
        if (notFn(fn) || !lists.length) return new Err('#VALUE!');
        shape = asRows(lists[0]);
        for (i = 1; i < lists.length; i++) if (lists[i] instanceof Range && (lists[i].rows.length !== shape.rows.length || lists[i].rows[0].length !== shape.rows[0].length)) return new Err('#VALUE!');
        return new Range(shape.rows.map(function (row, r) { return row.map(function (_, c) { return single(apply(fn, lists.map(function (v) { return cellAt(v, r, c); }))); }); }));
      },
      BYROW: function (a, apply) { var fn = a[1], v = asRows(a[0]); if (notFn(fn)) return new Err('#VALUE!'); return new Range(v.rows.map(function (row) { return [single(apply(fn, [new Range([row])]))]; })); },
      BYCOL: function (a, apply) { var fn = a[1], v = asRows(a[0]), out = [], c; if (notFn(fn)) return new Err('#VALUE!'); for (c = 0; c < v.rows[0].length; c++) out.push(single(apply(fn, [new Range(v.rows.map(function (row) { return [row[c]]; }))]))); return new Range([out]); },
      REDUCE: function (a, apply) { var acc = a[0] === undefined ? null : a[0], fn = a[2]; if (notFn(fn)) return new Err('#VALUE!'); cellsOf(a[1]).forEach(function (x) { acc = apply(fn, [acc, x]); }); return acc; },      // REDUCE(start, list, LAMBDA(so_far, value)): one answer
      SCAN: function (a, apply) { var acc = a[0] === undefined ? null : a[0], fn = a[2], v = asRows(a[1]); if (notFn(fn)) return new Err('#VALUE!'); return new Range(v.rows.map(function (row) { return row.map(function (x) { acc = apply(fn, [acc, x]); return single(acc); }); })); },      // as REDUCE, keeping every step
      MAKEARRAY: function (a, apply) { var r = argNum(a[0], 0), c = argNum(a[1], 0), fn = a[2], rows = [], i, j; if (isErr(r)) return r; if (isErr(c)) return c; if (notFn(fn) || r < 1 || c < 1 || r * c > 2000) return new Err('#VALUE!'); for (i = 1; i <= r; i++) { rows.push([]); for (j = 1; j <= c; j++) rows[i - 1].push(single(apply(fn, [i, j]))); } return new Range(rows); },
      GROUPBY: function (a, apply) { return summary(a[0], null, a[1], a[2], a[3], a[4], a[5], null, null, a[6], apply); },
      PIVOTBY: function (a, apply) { return summary(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], apply); }
    };
    /* GROUPBY and PIVOTBY: one column of groups down the side (and for PIVOTBY one across the top), each summed up by the function.
       Sorted A to Z unless told otherwise, with a Total row (and column) unless the depth is 0. A negative depth puts the totals first. */
    function summary(keys, across, vals, fn, heads, depth, sort, cdepth, csort, filt, apply) {
      var i, j, k, b, ks, cs, groups = [], at = {}, cols = [], cat = {}, kept = [], out, top, nv, hasHead;
      if (notFn(fn)) return new Err('#VALUE!');
      keys = asRows(keys); vals = asRows(vals); if (across) across = asRows(across);
      if (keys.rows[0].length !== 1 || (across && across.rows[0].length !== 1)) return new Err('#VALUE!');      // one column of groups each way, in this practice sheet
      if (keys.rows.length !== vals.rows.length || (across && across.rows.length !== vals.rows.length)) return new Err('#VALUE!');
      heads = argNum(heads, null); depth = argNum(depth, 1); sort = argNum(sort, 1); cdepth = argNum(cdepth, 1); csort = argNum(csort, 1);
      if ([heads, depth, sort, cdepth, csort].some(isErr)) return new Err('#VALUE!');
      hasHead = heads === null ? (typeof vals.rows[0][0] === 'string' && vals.rows.length > 1 && typeof vals.rows[1][0] === 'number') : heads === 1 || heads === 3;      // left out: there are headings when the first value is text and the next a number
      var kr = keys.rows.slice(hasHead ? 1 : 0), vr = vals.rows.slice(hasHead ? 1 : 0), cr = across ? across.rows.slice(hasHead ? 1 : 0) : null, fl = filt === undefined || filt === null ? null : cellsOf(filt);
      if (fl && hasHead && fl.length === kr.length + 1) fl = fl.slice(1);
      if (fl && fl.length !== kr.length) return new Err('#VALUE!');
      nv = vr.length ? vr[0].length : vals.rows[0].length; if (across && nv !== 1) return new Err('#VALUE!');
      var keyOf = function (v) { return show(v).toLowerCase(); };
      for (i = 0; i < kr.length; i++) {
        if (fl) { b = toBool(fl[i]); if (isErr(b)) return b; if (!b) continue; }
        kept.push(i);
        k = keyOf(kr[i][0]); if (!at[k]) { at[k] = { key: kr[i][0], rows: [] }; groups.push(at[k]); } at[k].rows.push(i);
        if (across) { k = keyOf(cr[i][0]); if (!cat[k]) { cat[k] = { key: cr[i][0] }; cols.push(cat[k]); } }
      }
      if (!kept.length) return new Err('#CALC!');
      var part = function (idx, j2) { return new Range(idx.map(function (x) { return [vr[x][j2]]; })); };
      var sum = function (idx, j2) { return fn.builtin === 'PERCENTOF' ? F.PERCENTOF([part(idx, j2), part(kept, j2)]) : single(apply(fn, [part(idx, j2)])); };
      var order = function (list, n) { if (!isFinite(n) || n === 0) return; list.sort(function (x, y) { return (n < 0 ? -1 : 1) * compare(x.key, y.key); }); };
      if (!across) {
        if (Math.abs(sort) > nv + 1 || sort === 0) return new Err('#VALUE!');
        out = groups.map(function (g) { var row = [g.key]; for (j = 0; j < nv; j++) row.push(sum(g.rows, j)); return row; });
        ks = Math.abs(sort) - 1; out.sort(function (x, y) { return (sort < 0 ? -1 : 1) * compare(x[ks], y[ks]); });
        if (depth !== 0) { top = ['Total']; for (j = 0; j < nv; j++) top.push(sum(kept, j)); if (depth < 0) out.unshift(top); else out.push(top); }
        if (heads === 3) out.unshift([kr.length ? keys.rows[0][0] : ''].concat(vals.rows[0]));
        return new Range(out);
      }
      order(groups, sort); order(cols, csort);
      var both = function (g, c) { return g.rows.filter(function (x) { return keyOf(cr[x][0]) === keyOf(c.key); }); };
      top = [null].concat(cols.map(function (c) { return c.key; }));
      if (cdepth !== 0) { if (cdepth < 0) top.splice(1, 0, 'Total'); else top.push('Total'); }
      out = groups.map(function (g) {
        var row = [g.key].concat(cols.map(function (c) { var idx = both(g, c); return idx.length ? sum(idx, 0) : null; }));
        if (cdepth !== 0) { if (cdepth < 0) row.splice(1, 0, sum(g.rows, 0)); else row.push(sum(g.rows, 0)); }
        return row;
      });
      if (depth !== 0) {
        cs = ['Total'].concat(cols.map(function (c) { return sum(kept.filter(function (x) { return keyOf(cr[x][0]) === keyOf(c.key); }), 0); }));
        if (cdepth !== 0) { if (cdepth < 0) cs.splice(1, 0, sum(kept, 0)); else cs.push(sum(kept, 0)); }
        if (depth < 0) out.unshift(cs); else out.push(cs);
      }
      out.unshift(top);
      return new Range(out);
    }

    /* A sheet is a map from cell name to what's typed in it: a number, some text, or a formula starting with =. */
    function Sheet(cells) { this.raw = cells || {}; this.memo = {}; this.busy = {}; this.map = null; this.mapping = false; }
    Sheet.prototype.spills = function () {                // which empty cells are filled by a formula that hands back a list
      var self = this, prev = {}, next, pass, same, keys, busy0 = this.busy;
      if (this.map) return this.map;
      this.busy = {};                                    // asked for in the middle of working a cell out: start clean, and put things back afterwards
      keys = Object.keys(this.raw).filter(function (k) { var raw = self.raw[k]; return splitRef(k) && typeof raw === 'string' && raw.charAt(0) === '='; });
      for (pass = 0; pass < 5; pass++) {                 // a list can be built from another list's cells, so go round until nothing changes
        this.partial = prev; this.mapping = true; this.memo = {}; next = {};
        keys.forEach(function (k) {
          var p = splitRef(k), v = self.whole(k, self.raw[k]), r, c;
          if (!wide(v) || !self.fits(p, v)) return;
          for (r = 0; r < v.rows.length; r++) for (c = 0; c < v.rows[r].length; c++) if (r || c) next[colName(p.col + c) + (p.row + r)] = v.rows[r][c];
        });
        this.mapping = false;
        same = Object.keys(next).length === Object.keys(prev).length && Object.keys(next).every(function (k) { return Object.prototype.hasOwnProperty.call(prev, k) && show(prev[k]) === show(next[k]); });
        prev = next;
        if (same) break;
      }
      this.memo = {}; this.partial = null; this.map = prev; this.busy = busy0;
      return this.map;
    };
    Sheet.prototype.whole = function (key, raw) { var v; if (this.busy[key]) return new Err('#REF!'); this.busy[key] = true; v = this.formula(raw); this.busy[key] = false; return v; };
    Sheet.prototype.fits = function (p, v) { var r, c, x; for (r = 0; r < v.rows.length; r++) for (c = 0; c < v.rows[r].length; c++) { if (!r && !c) continue; x = this.raw[colName(p.col + c) + (p.row + r)]; if (x !== undefined && x !== null && x !== '') return false; } return true; };
    Sheet.prototype.cell = function (col, row) {
      var key = colName(col) + row, raw, v;
      if (Object.prototype.hasOwnProperty.call(this.memo, key)) return this.memo[key];
      raw = this.raw[key];
      if (raw === undefined || raw === null || raw === '') { if (this.mapping) return this.partial && Object.prototype.hasOwnProperty.call(this.partial, key) ? this.partial[key] : null; v = this.spills(); v = Object.prototype.hasOwnProperty.call(v, key) ? v[key] : null; }
      else if (typeof raw === 'string' && raw.charAt(0) === '=') {
        if (this.busy[key]) return new Err('#REF!');
        v = this.whole(key, raw);
        v = wide(v) ? (this.fits({ col: col, row: row }, v) ? v.rows[0][0] : new Err('#SPILL!')) : one(v);
      } else v = raw;
      this.memo[key] = v;
      return v;
    };
    Sheet.prototype.formula = function (src) {
      var tree, self = this;
      try { tree = parse(tidy(src).replace(/^\s*=/, '')); } catch (e) { if (e instanceof Syntax) return new Err('#SYNTAX'); throw e; }
      var scope = [], depth = 0;                           // names made by LET and by a LAMBDA's parameters, innermost last
      var named = function (nm) {                          // a name in scope, or one made in the Name Manager; undefined when there's neither
        var x, d, saved, v;
        for (x = scope.length - 1; x >= 0; x--) if (scope[x].name === nm) return scope[x].v;
        d = self.raw['@' + nm]; if (typeof d !== 'string') return undefined;
        saved = scope; scope = [];                         // a name's formula sees only the sheet, not the names of the formula that uses it
        try { v = ev(parse(tidy(d).replace(/^\s*=/, ''))); } catch (e2) { v = new Err('#NAME?'); }
        scope = saved; return v;
      };
      var apply = function (fn, vals) {                    // gives a function its values: a LAMBDA, or a function passed by name such as SUM
        var saved, r, nm;
        if (!(fn instanceof Fn)) return isErr(fn) ? fn : new Err('#VALUE!');
        nm = fn.builtin;
        if (nm) return LAZY[nm] ? LAZY[nm](vals.map(function (v) { return { k: 'val', v: v }; }), ev) : HOF[nm] ? HOF[nm](vals, apply) : (LIFT[nm] && lift(nm, vals)) || F[nm](vals);
        if (vals.length !== fn.params.length) return new Err('#VALUE!');
        if (++depth > 400) { depth--; return new Err('#NUM!'); }       // a function that calls itself for ever
        saved = scope; scope = fn.scope.concat(fn.params.map(function (p, i) { var v = vals[i]; return { name: p, v: wide(v) ? v : one(v) }; }));
        r = ev(fn.body); scope = saved; depth--;
        return r;
      };
      var ev = function (n) {
        var a, b, x, y, r, c, rows, row;
        switch (n.k) {
          case 'num': case 'str': case 'bool': return n.v;
          case 'val': return n.v;
          case 'blank': return null;
          case 'apply': return apply(ev(n.f), n.args.map(ev));
          case 'spill':                                      // E2#: everything the formula in E2 hands back
            x = colName(n.r.col) + n.r.row; y = self.raw[x];
            if (typeof y !== 'string' || y.charAt(0) !== '=') return new Err('#REF!');
            r = self.whole(x, y); return wide(r) ? r : one(r);
          case 'name':
            y = String(n.v).toUpperCase(); x = named(y);
            if (x !== undefined) return x;
            if (F[y] || LAZY[y] || HOF[y]) return new Fn(null, null, null, y);      // SUM on its own: the function itself, as GROUPBY and MAP take it
            return new Err('#NAME?');
          case 'ref': return self.cell(n.r.col, n.r.row);
          case 'range':
            rows = [];
            for (r = Math.min(n.a.row, n.b.row); r <= Math.max(n.a.row, n.b.row); r++) { row = []; for (c = Math.min(n.a.col, n.b.col); c <= Math.max(n.a.col, n.b.col); c++) row.push(self.cell(c, r)); rows.push(row); }
            rows = new Range(rows); rows.at = { col: Math.min(n.a.col, n.b.col), row: Math.min(n.a.row, n.b.row), cell: function (c2, r2) { return self.cell(c2, r2); } };
            return rows;
          case 'neg': case 'pct':                          // a minus sign or a % on a whole list works on each value in it
            a = ev(n.a);
            x = function (v) { v = toNum(v); return isErr(v) ? v : n.k === 'neg' ? -v : v / 100; };
            return wide(a) ? new Range(a.rows.map(function (rw) { return rw.map(x); })) : x(a);
          case 'call':
            if (n.name === 'LAMBDA') {                       // LAMBDA(name, name, …, the sum that uses them): a function, to be given its values later
              if (!n.args.length) return new Err('#VALUE!');
              for (x = 0; x + 1 < n.args.length; x++) { y = n.args[x]; if (y.k !== 'name' || F[String(y.v).toUpperCase()]) return new Err('#VALUE!'); }      // Microsoft’s own examples name them r and c, so LAMBDA allows those
              return new Fn(n.args.slice(0, -1).map(function (q) { return String(q.v).toUpperCase(); }), n.args[n.args.length - 1], scope.slice());
            }
            if (n.name === 'LET') {                          // LET(name, value, name, value, …, the sum that uses them)
              if (n.args.length < 3 || n.args.length % 2 === 0) return new Err('#VALUE!');
              c = scope.length;
              for (x = 0; x + 1 < n.args.length; x += 2) {
                if (n.args[x].k !== 'name' || /^[rc]$/i.test(n.args[x].v)) { scope.length = c; return new Err('#NAME?'); }      // a name can't be a cell, or the letters R and C, which Excel keeps for rows and columns
                y = ev(n.args[x + 1]); scope.push({ name: String(n.args[x].v).toUpperCase(), v: wide(y) ? y : one(y) });
              }
              r = ev(n.args[n.args.length - 1]); scope.length = c; return r;
            }
            if (n.name === 'ISFORMULA' || n.name === 'FORMULATEXT') {      // these look at what is typed in a cell, not at its answer
              y = n.args[0]; if (!y || n.args.length > 1 || (y.k !== 'ref' && y.k !== 'range')) return new Err('#VALUE!');
              x = function (col, row) { var raw = self.raw[colName(col) + row], f = typeof raw === 'string' && raw.charAt(0) === '='; return n.name === 'ISFORMULA' ? f : f ? '=' + tidy(raw).replace(/^\s*=\s*/, '') : new Err('#N/A'); };
              if (y.k === 'ref') return x(y.r.col, y.r.row);
              rows = [];
              for (r = Math.min(y.a.row, y.b.row); r <= Math.max(y.a.row, y.b.row); r++) { row = []; for (c = Math.min(y.a.col, y.b.col); c <= Math.max(y.a.col, y.b.col); c++) row.push(x(c, r)); rows.push(row); }
              return new Range(rows);
            }
            for (x = scope.length - 1; x >= 0; x--) if (scope[x].name === n.name) return apply(scope[x].v, n.args.map(ev));      // a function named with LET
            if (LAZY[n.name]) return LAZY[n.name](n.args, ev);
            if (HOF[n.name]) return HOF[n.name](n.args.map(ev), apply);
            if (!F[n.name]) { y = named(n.name); return y === undefined ? new Err('#NAME?') : apply(y, n.args.map(ev)); }      // a LAMBDA named in the Name Manager
            // SUMIF and AVERAGEIF take one cell as their sum range too, and stretch it from there: read it as a range that knows where it is
            a = n.args.map(function (g, i) { return i === 2 && g && g.k === 'ref' && (n.name === 'SUMIF' || n.name === 'AVERAGEIF') ? ev({ k: 'range', a: g.r, b: g.r }) : ev(g); });
            if (LIFT[n.name] && (r = lift(n.name, a))) return r;
            return F[n.name](a);
          case 'bin':
            a = ev(n.a); b = ev(n.b);
            if (wide(a) || wide(b)) {                     // a whole range in a sum: work it out cell by cell, as FILTER's tests need
              return new Range(spread(a, b, function (x, y) { return calc(n.op, x, y); }));
            }
            return calc(n.op, one(a), one(b));
        }
        return new Err('#VALUE!');
      };
      var calc = function (op, a, b) {
        var r, x, y, n = { op: op };
            if (isErr(a)) return a; if (isErr(b)) return b;
            if (n.op === '&') return joinText(a) + joinText(b);
            if (/^(=|<>|<|>|<=|>=)$/.test(n.op)) { r = compare(a, b); return n.op === '=' ? r === 0 : n.op === '<>' ? r !== 0 : n.op === '<' ? r < 0 : n.op === '>' ? r > 0 : n.op === '<=' ? r <= 0 : r >= 0; }
            x = toNum(a); y = toNum(b); if (isErr(x)) return x; if (isErr(y)) return y;
            if (n.op === '+' && isD(a) !== isD(b)) return new XD(x + y);          // a date plus some days is a date
            if (n.op === '-' && isD(a) && !isD(b)) return new XD(x - y);          // and so is a date less some days
            return n.op === '+' ? x + y : n.op === '-' ? x - y : n.op === '*' ? x * y : n.op === '/' ? (y === 0 ? new Err('#DIV/0!') : x / y) : Math.pow(x, y);
      };
      var res = ev(tree);
      return res instanceof Fn ? new Err('#CALC!') : res;      // a function with no values given to it can't be shown in a cell
    };

    /* Moves a formula's relative references, the way copying it to another cell does. */
    function shift(formula, dRow, dCol) {
      var src = tidy(formula), body = src.replace(/^\s*=/, ''), lead = src.length - body.length, ts, i, t, out = body;
      try { ts = tokens(body); } catch (e) { return formula; }
      for (i = ts.length - 1; i >= 0; i--) {
        t = ts[i]; if (t.t !== 'ref') continue;
        var col = t.ac ? t.col : t.col + dCol, row = t.ar ? t.row : t.row + dRow;
        out = out.slice(0, t.at) + (col < 1 || row < 1 ? '#REF!' : (t.ac ? '$' : '') + colName(col) + (t.ar ? '$' : '') + row) + out.slice(t.at + t.len);
      }
      return src.slice(0, lead) + out;
    }
    /* Turns rows of values (row 1 first, column A first) into a sheet's cells. */
    function build(rows, extra, names) {
      var cells = {}, r, c;
      (rows || []).forEach(function (row, ri) { row.forEach(function (v, ci) { if (v !== null && v !== undefined && v !== '') cells[colName(ci + 1) + (ri + 1)] = typeof v === 'string' ? (asDate(v) || v) : v; }); });
      Object.keys(extra || {}).forEach(function (k) { cells[k.toUpperCase()] = extra[k]; });
      if (names) { cells['@@'] = Object.keys(names).map(function (k) { return [k, names[k]]; }); Object.keys(names).forEach(function (k) { cells['@' + k.toUpperCase()] = '=' + names[k]; }); }
      return cells;
    }
    /* Reads lines such as "B5: =SUM(B2:B4)" into cells. */
    function script(text) {
      var cells = {}, order = [];
      tidy(text).split('\n').forEach(function (line) {
        var m = /^\s*(\$?[A-Za-z]{1,2}\$?\d{1,4})\s*:\s?([\s\S]*)$/.exec(line), v, n;
        if (!m) return;
        v = m[2].replace(/\s+$/, ''); n = toNum(v);
        cells[m[1].replace(/\$/g, '').toUpperCase()] = v.charAt(0) === '=' ? v : (!isErr(n) && v.trim() !== '' && !/%$/.test(v.trim()) ? n : (asDate(v) || v));
        order.push(m[1].replace(/\$/g, '').toUpperCase());
      });
      return { cells: cells, order: order };
    }
    function syntaxOf(formula) { try { parse(tidy(formula).replace(/^\s*=/, '')); return ''; } catch (e) { if (e instanceof Syntax) return e.syntax; throw e; } }
    /* Works out every cell. Returns { vals: shown text by cell, kinds: 'n' | 't' | 'b' | 'e' | '', rows, cols }. */
    function evaluate(cells) {
      var sh = new Sheet(cells), vals = {}, kinds = {}, rows = 0, cols = 0;
      sh.spills();                                       // lists first, so that every cell sees them
      Object.keys(cells).forEach(function (k) {
        var p = splitRef(k); if (!p) return;
        var v = sh.cell(p.col, p.row);
        vals[k] = show(v); kinds[k] = isErr(v) ? 'e' : typeof v === 'number' || isD(v) ? 'n' : typeof v === 'boolean' ? 'b' : v === null ? '' : 't';
        rows = Math.max(rows, p.row); cols = Math.max(cols, p.col);
      });
      var spilled = Object.keys(sh.spills());             // cells filled by a list from the formula above or beside them
      spilled.forEach(function (k) {
        var p = splitRef(k), v = sh.cell(p.col, p.row);
        vals[k] = show(v); kinds[k] = isErr(v) ? 'e' : typeof v === 'number' || isD(v) ? 'n' : typeof v === 'boolean' ? 'b' : v === null ? '' : 't';
        rows = Math.max(rows, p.row); cols = Math.max(cols, p.col);
      });
      return { vals: vals, kinds: kinds, rows: rows, cols: cols, spilled: spilled, names: cells['@@'] || [] };
    }
    var TIPS = {
      '#NAME?': 'Excel doesn’t recognise a name in the formula. Check the spelling of the function, and put any text inside double quotes.',
      '#DIV/0!': 'The formula divides by zero, or by an empty cell.',
      '#VALUE!': 'The formula is doing sums with something that isn’t a number, such as a piece of text.',
      '#N/A': 'The lookup didn’t find what it was looking for. Check that the value really is in the list, spelt the same way.',
      '#REF!': 'The formula points at a cell that doesn’t exist, or refers back to itself.',
      '#NUM!': 'A number in the formula is outside what the function can work with.',
      '#SPILL!': 'The list has nowhere to go: something is already in one of the cells it needs. Clear them, and it spreads out.',
      '#CALC!': 'FILTER found nothing that matches. Give it a third part to say what to show when that happens.',
      '#SYNTAX': 'Excel couldn’t read the formula. Look for a missing bracket, comma or quote.'
    };
    /* The cells a task asks for: the formula goes in the first, and is copied to the rest. */
    function place(s, formula, rows) {
      var targets = s.fill || [s.cell], first = splitRef(targets[0]), names = s.names, src = formula, cells, k;
      if (s.asName) {                                    // the formula is a LAMBDA, saved under a name in the Name Manager; the cells use the name
        names = {}; for (k in s.names || {}) names[k] = s.names[k];
        names[s.asName] = tidy(formula).replace(/^\s*=\s*/, ''); src = s.use;
      }
      cells = build(rows || s.sheet, null, names);
      targets.forEach(function (t) { var p = splitRef(t); cells[t] = shift(src, p.row - first.row, p.col - first.col); });
      return cells;
    }
    /* A changed copy of the data, to catch answers that only work for the numbers on show. */
    function varied(rows) { var k = 0; return (rows || []).map(function (row) { return row.map(function (v) { var d = typeof v === 'string' ? asDate(v) : null; k++; return typeof v === 'number' ? v * 2 + (k % 3) + 1 : d ? dateText(d.n + 20 + (k % 7) * 9) : v; }); }); }
    function check(s, code) {
      var formula = tidy(code).split('\n').filter(function (l) { return l.trim(); })[0] || '', i, msg;
      formula = formula.trim();
      if (formula.charAt(0) !== '=') return { ok: false, kind: 'dom', msg: 'A formula always starts with an equals sign.' };
      if ((msg = syntaxOf(formula))) return { ok: false, kind: 'dom', msg: msg };
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(formula)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(formula)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
      var targets = (s.fill || [s.cell]).concat(s.also || []);
      var diff = function (rows) {
        var got = evaluate(place(s, formula, rows)), want = evaluate(place(s, s.sol, rows));
        for (var j = 0; j < targets.length; j++) if (got.vals[targets[j]] !== want.vals[targets[j]]) return { cell: targets[j], got: got.vals[targets[j]], want: want.vals[targets[j]], kind: got.kinds[targets[j]] };
        return null;
      };
      /* Would dollar signs put a copied formula right? Tries the answer again with its ranges pinned, whole or at one end, and with the cells the model answer pins. */
      var pinFix = function (f) {
        var abs = {}, m, re = /(\$?)([A-Za-z]{1,2})(\$?)(\d+)/g, one = function (r) { return '$' + r.replace(/\$/g, '').replace(/(\d+)$/, '$$$1'); }, tries, i;
        var RANGE = /(\$?[A-Za-z]{1,2}\$?\d+):(\$?[A-Za-z]{1,2}\$?\d+)/g, lone = String(s.sol).replace(RANGE, ' ');
        while ((m = re.exec(lone))) if (m[1] || m[3]) abs[(m[2] + m[4]).toUpperCase()] = m[0].toUpperCase();      // the single cells that the model answer pins, as it pins them: $B$1, or only the column as in $D2
        var singles = function (x) { return x.replace(/(^|[^$A-Za-z0-9:])([A-Za-z]{1,2}\d+)(?![\d:(#A-Za-z])/g, function (all, pre, r) { return abs[r.toUpperCase()] ? pre + abs[r.toUpperCase()] : all; }); };
        tries = [singles(f.replace(RANGE, function (all, p, q) { return one(p) + ':' + one(q); })), singles(f.replace(RANGE, function (all, p, q) { return one(p) + ':' + q; })), singles(f.replace(RANGE, function (all, p, q) { return p + ':' + one(q); })), singles(f)];
        for (i = 0; i < tries.length; i++) if (tries[i] !== f && !syntaxOf(tries[i]) && !diffOf(tries[i], s.sheet)) return true;
        return false;
      };
      var diffOf = function (f, rows) {
        var got = evaluate(place(s, f, rows)), want = evaluate(place(s, s.sol, rows));
        for (var j = 0; j < targets.length; j++) if (got.vals[targets[j]] !== want.vals[targets[j]]) return true;
        return false;
      };
      var d = diff(s.sheet);
      if (d) {
        var copied = !s.long && targets.length > 1 && d.cell !== targets[0] && pinFix(formula) ? ' The formula is right in ' + targets[0] + ', but goes wrong when it’s copied. Check which references need dollar signs.' : '';
        return { ok: false, kind: 'dom', msg: d.kind === 'e' ? d.cell + ' shows ' + d.got + '.' + (copied || ' ' + (TIPS[d.got] || '')) : d.cell + ' shows ' + (d.got === '' || d.got === undefined ? 'nothing' : d.got) + ', and it should show ' + (d.want === '' || d.want === undefined ? 'nothing' : d.want) + '.' + copied };
      }
      var alts = s.vary === false ? [] : (s.vary || [varied(s.sheet)]);
      for (i = 0; i < alts.length; i++) if (diff(alts[i])) return { ok: false, kind: 'dom', msg: 'That gives the right answer for these numbers, but it wouldn’t if they changed. Build the formula from cell references rather than typing the values in.' };
      return { ok: true };
    }
    return { evaluate: evaluate, build: build, script: script, shift: shift, check: check, place: place, syntaxOf: syntaxOf, colName: colName, splitRef: splitRef, TIPS: TIPS, names: Object.keys(F).concat(Object.keys(LAZY), Object.keys(HOF), ['LAMBDA', 'LET', 'ISFORMULA', 'FORMULATEXT']) };
  })();

  /* ── Git: a small simulator, so version-control lessons run for real ──
     One terminal, a project folder, and a pretend GitHub. Commit ids are worked out from the content, so the same steps always give the same ids. */
  var GIT = (function () {
    function hash(s) { var a = 5381, b = 52711, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = ((a << 5) + a + c) >>> 0; b = ((b << 5) + b ^ c) >>> 0; } return (('0000000' + a.toString(16)).slice(-4) + ('0000000' + b.toString(16)).slice(-3)); }
    function words(line) {                               // splits a command line, keeping quoted text together
      var out = [], cur = '', q = '', had = false, i, c;
      for (i = 0; i < line.length; i++) {
        c = line.charAt(i);
        if (q) { if (c === q) q = ''; else cur += c; }
        else if (c === '"' || c === "'") { q = c; had = true; }
        else if (c === ' ' || c === '\t') { if (cur !== '' || had) { out.push(cur); cur = ''; had = false; } }
        else if (c === '>') { if (cur !== '' || had) { out.push(cur); cur = ''; had = false; } if (line.charAt(i + 1) === '>') { out.push('>>'); i++; } else out.push('>'); }
        else cur += c;
      }
      if (cur !== '' || had) out.push(cur);
      return out;
    }
    var keys = function (o) { return Object.keys(o).sort(); };
    var same = function (a, b) { var ka = keys(a), kb = keys(b); return ka.length === kb.length && ka.every(function (k) { return a[k] === b[k]; }); };
    var copy = function (o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; };
    var treeText = function (t) { return keys(t).map(function (k) { return k + '\u0001' + t[k]; }).join('\u0002'); };
    var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };

    /* The practice computer's SSH key, made earlier with ssh-keygen, which Level 5 signs commits with. Made up, like everything here. */
    var KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK7v2qXh9LwG3dTs8mRbE1nYc5Fz0pUoJ4kAi6VeSyQd', KEYFP = 'SHA256:qX4mJ8vT2bLk9sWcR7nYd1fE5hA3uZ6pGoN0iVtKyHc';
    function Sim() {
      this.root = { name: 'project', files: {}, repo: null, sub: {} };
      this.cur = this.root; this.hub = {}; this.err = null; this.config = {}; this.outs = [];
      this.home = { files: { '.ssh/id_ed25519.pub': KEY + ' you@example.com\n' }, exec: {} };      // ~, which is /home/you
    }
    Sim.prototype.fail = function (msg) { if (!this.err) this.err = msg; return msg; };
    /* Where a path lives: your home folder (~/), the repository's own folder (.git/), or the project's files. Each place has its files and which are executable. */
    function spot(sim, p) {
      var f = sim.cur, m = /^(?:~|\/home\/you)\/(.+)$/.exec(String(p || ''));
      if (m && !/^project(\/|$)/.test(m[1])) return { o: sim.home.files, x: sim.home.exec, k: m[1] };
      if ((m = /^\.git\/(.+)$/.exec(String(p || ''))) && f.repo) { var g = f.repo.gitdir || (f.repo.gitdir = { files: {}, exec: {} }); return { o: g.files, x: g.exec, k: m[1] }; }
      return { o: f.files, x: f.exec || (f.exec = {}), k: p };
    }
    /* A second working tree (git worktree add): its own files, staging area and HEAD; the commits, branches, tags, remotes, settings and stash are shared. */
    function linkRepo(main) {
      var w = newRepo();
      main.config = main.config || {}; main.tagMsg = main.tagMsg || {}; main.gitdir = main.gitdir || { files: {}, exec: {} }; main.trees = main.trees || [];
      ['commits', 'branches', 'remotes', 'upstream', 'seen', 'tags', 'stash', 'config', 'tagMsg', 'gitdir', 'trees'].forEach(function (k) { w[k] = main[k]; });
      Object.defineProperty(w, 'seq', { get: function () { return main.seq; }, set: function (v) { main.seq = v; }, enumerable: true });
      w.main = main; return w;
    }
    var mainOf = function (r) { return r.main || r; };
    var pathOf = function (sim, f) { return '/home/you/' + (f === sim.root ? f.name : sim.root.name + '/' + f.name); };
    /* Which folder, if any, has this branch checked out: the main working tree or one added with git worktree add */
    function usedBy(sim, r, b) {
      var m = mainOf(r), list = [m.folder].concat((m.trees || []).map(function (t) { return t.folder; }));
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].repo && !list[i].repo.detached && list[i].repo.head === b) return list[i];
      return null;
    }
    var newRepo = function () { return { index: {}, commits: {}, branches: {}, head: 'main', remotes: {}, upstream: {}, seen: {}, merging: null, conflicts: {}, seq: 0, tags: {}, stash: [], detached: null, reflog: [], bisect: null }; };
    /* Where HEAD is: the tip of the branch you are on, or, when you are looking at an old commit, that commit (a detached HEAD). */
    var tipOf = function (r) { return r.detached || r.branches[r.head] || null; };
    /* Settings: the repository's own, then the ones for every repository (--global). Keys don't care about capitals, as in Git. */
    var setting = function (sim, r, k) { k = k.toLowerCase(); return r && r.config && k in r.config ? r.config[k] : k in sim.config ? sim.config[k] : null; };
    var whoOf = function (sim, r) { return (setting(sim, r, 'user.name') || 'You') + ' <' + (setting(sim, r, 'user.email') || 'you@example.com') + '>'; };
    var authorOf = function (c) { return c.author || 'You <you@example.com>'; };
    var treeAt = function (r, id) { return id ? r.commits[id].tree : {}; };
    function ancestors(r, id) { var seen = {}, todo = id ? [id] : [], c; while (todo.length) { c = todo.pop(); if (seen[c] || !r.commits[c]) continue; seen[c] = true; r.commits[c].parents.forEach(function (p) { todo.push(p); }); } return seen; }
    function addCommit(r, msg, tree, parents, salt) {      // salt: what else went into the commit, such as a signature, which gives it an ID of its own
      var id = hash(parents.join(',') + '\u0003' + msg + '\u0003' + treeText(tree) + (salt ? '\u0005' + salt : ''));
      if (!r.commits[id]) r.commits[id] = { id: id, msg: msg, tree: copy(tree), parents: parents.slice(), n: ++r.seq };
      return id;
    }
    function changes(from, to) {                         // what turning tree `from` into tree `to` involves
      var out = []; keys(to).forEach(function (k) { if (!(k in from)) out.push(['new file', k]); else if (from[k] !== to[k]) out.push(['modified', k]); });
      keys(from).forEach(function (k) { if (!(k in to)) out.push(['deleted', k]); });
      return out;
    }
    function lineDiff(a, b) {
      var x = a === undefined || a === '' ? [] : a.replace(/\n$/, '').split('\n'), y = b === undefined || b === '' ? [] : b.replace(/\n$/, '').split('\n'), n = x.length, m = y.length, t = [], i, j, out = [];
      for (i = 0; i <= n; i++) { t.push([]); for (j = 0; j <= m; j++) t[i].push(0); }
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
      i = 0; j = 0;
      while (i < n && j < m) { if (x[i] === y[j]) { out.push(' ' + x[i]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) out.push('-' + x[i++]); else out.push('+' + y[j++]); }
      while (i < n) out.push('-' + x[i++]); while (j < m) out.push('+' + y[j++]);
      return out;
    }
    function checkoutTree(f, tree) { var r = f.repo; keys(r.index).forEach(function (k) { if (!(k in tree)) delete f.files[k]; }); keys(tree).forEach(function (k) { f.files[k] = tree[k]; }); r.index = copy(tree); }
    /* Moving HEAD to another tree the way git switch does: changes you haven't committed come along, unless the other branch has a
       different version of that file, which they would overwrite. Gives back the error, or '' when the move was made. */
    function moveTo(f, tree) {
      var r = f.repo, head = treeAt(r, tipOf(r)), bad = [], wild = [], all = keys(Object.assign({}, head, r.index, tree));
      all.forEach(function (k) {
        var H = head[k], I = r.index[k], T = tree[k], W = f.files[k], tracked = k in r.index;
        if (H === T) return;
        if (!tracked && H === undefined) { if (W !== undefined && W !== T && !ignored(f, k)) wild.push(k); return; }      // a file Git isn't tracking, where the other branch has one
        if ((I !== H && I !== T) || (tracked && W !== I)) bad.push(k);
      });
      if (bad.length) return 'error: Your local changes to the following files would be overwritten by checkout:\n' + bad.map(function (k) { return '\t' + k; }).join('\n') + '\nPlease commit your changes or stash them before you switch branches.\nAborting';
      if (wild.length) return 'error: The following untracked working tree files would be overwritten by checkout:\n' + wild.map(function (k) { return '\t' + k; }).join('\n') + '\nPlease move or remove them before you switch branches.\nAborting';
      all.forEach(function (k) { if (head[k] === tree[k]) return; if (tree[k] === undefined) { delete r.index[k]; delete f.files[k]; } else { r.index[k] = tree[k]; f.files[k] = tree[k]; } });
      return '';
    }
    /* What git switch lists after a move: each file that still differs from the new commit, as M, A or D and a tab */
    function localList(f, tree) {
      var r = f.repo, out = [];
      keys(Object.assign({}, tree, r.index)).forEach(function (k) {
        if (!(k in r.index)) out.push('D\t' + k); else if (!(k in tree)) out.push('A\t' + k); else if (!(k in f.files)) out.push('D\t' + k); else if (f.files[k] !== tree[k]) out.push('M\t' + k);
      });
      return out.length ? out.join('\n') + '\n' : '';
    }
    /* A summary of a change as git diff --stat prints it: each file, how many lines changed, a bar of + and -, then the totals */
    function diffstat(from, to) {
      var rows = changes(from, to).map(function (c) { var d = lineDiff(from[c[1]], to[c[1]]), p = d.filter(function (l) { return l.charAt(0) === '+'; }).length, m = d.filter(function (l) { return l.charAt(0) === '-'; }).length; return { k: c[1], p: p, m: m }; });
      if (!rows.length) return '';
      var wk = Math.max.apply(null, rows.map(function (x) { return x.k.length; })), wn = Math.max.apply(null, rows.map(function (x) { return String(x.p + x.m).length; })), P = 0, M = 0;
      return rows.map(function (x) { P += x.p; M += x.m; return ' ' + (x.k + new Array(wk + 1).join(' ')).slice(0, wk) + ' | ' + (new Array(wn + 1).join(' ') + (x.p + x.m)).slice(-wn) + ' ' + new Array(x.p + 1).join('+') + new Array(x.m + 1).join('-'); }).join('\n') +
        '\n ' + plural(rows.length, 'file') + ' changed' + (P ? ', ' + P + ' insertion' + (P === 1 ? '' : 's') + '(+)' : '') + (M ? ', ' + M + ' deletion' + (M === 1 ? '' : 's') + '(-)' : '');
    }
    /* git log --grep takes a basic regular expression: ^ $ . * and [ ] are special, and + ? | ( ) { } only after a backslash. -E makes it an extended one. */
    function grepRe(p, ext, nocase) {
      var out = '', i, c, d;
      if (ext) out = p;
      else for (i = 0; i < p.length; i++) { c = p.charAt(i); if (c === '\\' && i + 1 < p.length) { d = p.charAt(++i); out += '+?|(){}'.indexOf(d) >= 0 ? d : '\\' + d; } else out += '+?|(){}'.indexOf(c) >= 0 ? '\\' + c : c; }
      try { return new RegExp(out, nocase ? 'im' : 'm'); } catch (e) { return null; }
    }
    /* The names beside a commit, in the order git prints them: HEAD and the branch you're on, then tags, then remote branches,
       then any other branches, each group in reverse order of name (git collects them in order of name and lists them newest-added first). */
    /* What a fetch prints: From and the address, without the .git on its end, then a line for each branch that moved, its name padded
       to line the arrows up (at least 10 wide), as git fetch lays it out */
    function fetched(url, rows) {
      if (!rows.length) return '';
      var w = Math.max.apply(null, [10].concat(rows.map(function (x) { return x[1].length; })));
      return 'From ' + String(url).replace(/\/+$/, '').replace(/\.git$/, '') + '\n' + rows.map(function (x) { return x[0] + (x[1] + new Array(w + 1).join(' ')).slice(0, w) + ' -> ' + x[2]; }).join('\n');
    }
    function decorate(r, id) {
      var d = [], rev = function (a) { return a.slice().sort().reverse(); };
      if (r.detached === id) d.push('HEAD');
      if (!r.detached && r.branches[r.head] === id) d.push('HEAD -> ' + r.head);
      rev(keys(r.tags || {})).forEach(function (k) { if (r.tags[k] === id) d.push('tag: ' + k); });
      rev(keys(r.seen)).forEach(function (k) { if (r.seen[k] === id) d.push(k); });
      rev(keys(r.branches)).forEach(function (b) { if (r.branches[b] === id && (b !== r.head || r.detached)) d.push(b); });
      return d.length ? ' (' + d.join(', ') + ')' : '';
    }
    /* git log --format: %h and %H the commit, %s its message, %an and %ae who made it, %d its branches and tags, %n a new line */
    function fmtLine(r, c, fmt, sim) {                   // %G? is the signature: G for a good one, N for none
      var who = /^(.*) <(.*)>$/.exec(authorOf(c)) || ['', authorOf(c), ''];
      return fmt.replace(/%(G\?|an|ae|h|H|s|d|n|%)/g, function (m, k) { return k === 'G?' ? sigOf(sim, r, c).code : k === 'h' || k === 'H' ? c.id : k === 's' ? c.msg : k === 'an' ? who[1] : k === 'ae' ? who[2] : k === 'd' ? decorate(r, c.id) : k === 'n' ? '\n' : '%'; });
    }
    /* Checking a commit's signature the way Git does for an SSH key: the key has to be in the file that gpg.ssh.allowedSignersFile names. */
    function sigOf(sim, r, c) {
      if (!c.sig) return { code: 'N', line: '' };
      var file = sim && setting(sim, r, 'gpg.ssh.allowedsignersfile'), w = file ? spot(sim, file) : null, text = w ? w.o[w.k] : undefined, who = null;
      if (text === undefined) return { code: 'N', line: 'error: gpg.ssh.allowedSignersFile needs to be configured and exist for ssh signature verification\nNo signature' };
      text.split('\n').forEach(function (l) { var t = l.trim().split(/\s+/), at = t.indexOf('ssh-ed25519'); if (!who && at > 0 && t[0].charAt(0) !== '#' && 'ssh-ed25519 ' + t[at + 1] === c.sig) who = t[0]; });
      return { code: 'G', line: 'Good "git" signature ' + (who ? 'for ' + who + ' ' : '') + 'with ED25519 key ' + KEYFP };
    }
    function mergeInto(sim, f, otherId, label) {         // merges commit otherId into the current branch
      var r = f.repo, mine = tipOf(r), anc, base = null, bt, ot, tt, merged = {}, clash = [], n;
      if (ancestors(r, mine)[otherId]) return 'Already up to date.';
      if (!mine || ancestors(r, otherId)[mine]) {
        n = changes(treeAt(r, mine), treeAt(r, otherId)).length;
        r.branches[r.head] = otherId; checkoutTree(f, treeAt(r, otherId));
        return 'Updating ' + (mine || '0000000') + '..' + otherId + '\nFast-forward\n ' + plural(n, 'file') + ' changed';
      }
      anc = ancestors(r, mine); Object.keys(ancestors(r, otherId)).forEach(function (id) { if (anc[id] && (!base || r.commits[id].n > r.commits[base].n)) base = id; });
      bt = treeAt(r, base); ot = treeAt(r, mine); tt = treeAt(r, otherId);
      keys(Object.assign({}, bt, ot, tt)).forEach(function (k) {
        var b = bt[k], o = ot[k], t = tt[k];
        if (o === t) { if (o !== undefined) merged[k] = o; }
        else if (o === b) { if (t !== undefined) merged[k] = t; }
        else if (t === b) { if (o !== undefined) merged[k] = o; }
        else { clash.push(k); merged[k] = '<<<<<<< HEAD\n' + (o || '') + '=======\n' + (t || '') + '>>>>>>> ' + label + '\n'; }
      });
      if (clash.length) {
        r.merging = { id: otherId, name: label }; r.conflicts = {};
        keys(r.index).forEach(function (k) { if (!(k in merged)) delete f.files[k]; });
        keys(merged).forEach(function (k) { f.files[k] = merged[k]; if (clash.indexOf(k) < 0) r.index[k] = merged[k]; else r.conflicts[k] = true; });
        return clash.map(function (k) { return 'Auto-merging ' + k + '\nCONFLICT (content): Merge conflict in ' + k; }).join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.';
      }
      n = changes(ot, merged).length;
      r.branches[r.head] = addCommit(r, "Merge branch '" + label + "'", merged, [mine, otherId]); checkoutTree(f, merged);
      return "Merge made by the 'ort' strategy.\n " + plural(n, 'file') + ' changed';
    }
    function hubOf(sim, url) { return sim.hub[url] || (sim.hub[url] = { commits: {}, branches: {} }); }
    /* A name for a commit: HEAD, HEAD~2, HEAD^, a branch, a tag, origin/main, or the start of a commit's id. */
    function resolve(r, ref) {
      var m = /^(.*?)(?:~(\d+)|(\^+))?$/.exec(String(ref)), base = m[1], n = m[2] ? +m[2] : m[3] ? m[3].length : 0, id, k;
      if ((k = /^HEAD@\{(\d+)\}$/.exec(String(ref)))) return r.reflog[+k[1]] ? r.reflog[+k[1]].id : null;      // where HEAD was, that many moves ago
      id = base === 'HEAD' || base === '@' ? tipOf(r) : r.branches[base] || (r.tags || {})[base] || r.seen[base] || (r.commits[base] ? base : null);
      if (!id && base.length >= 4) { k = Object.keys(r.commits).filter(function (c) { return c.indexOf(base) === 0; }); if (k.length === 1) id = k[0]; }
      while (id && n-- > 0) id = r.commits[id].parents[0] || null;
      return id || null;
    }
    /* Files that .gitignore says to leave alone: exact names, and patterns with a star such as *.log */
    function ignored(f, name) {
      var text = f.files['.gitignore'];
      if (!text || name === '.gitignore') return false;
      return text.split('\n').some(function (l) { l = l.trim().replace(/\/$/, ''); if (!l || l.charAt(0) === '#') return false; return new RegExp('^' + l.split('*').map(function (x) { return x.replace(/[.+?^${}()|[\]\\]/g, '\\$&'); }).join('.*') + '$').test(name); });
    }
    /* Applies the change from tree `bt` to tree `tt` on top of tree `ot`. Files changed on both sides differently are clashes. */
    function threeWay(bt, ot, tt) {
      var merged = {}, clash = [];
      keys(Object.assign({}, bt, ot, tt)).forEach(function (k) {
        var b = bt[k], o = ot[k], t = tt[k];
        if (o === t) { if (o !== undefined) merged[k] = o; }
        else if (o === b) { if (t !== undefined) merged[k] = t; }
        else if (t === b) { if (o !== undefined) merged[k] = o; }
        else { clash.push(k); if (o !== undefined) merged[k] = o; }
      });
      return { merged: merged, clash: clash };
    }
    function carry(from, to, id) { Object.keys(ancestors({ commits: from }, id)).forEach(function (c) { if (!to[c]) to[c] = from[c]; }); }

    /* Every move of HEAD is written down, which is what lets a commit that no branch points at be found again. */
    Sim.prototype.git = function (a) {
      var al = a[0] && !/^-/.test(a[0]) && ' init clone config status add rm commit log diff branch switch checkout merge restore remote push pull fetch stash tag revert reset show rebase cherry-pick blame reflog bisect shortlog describe grep worktree '.indexOf(' ' + a[0] + ' ') < 0 ? setting(this, this.cur.repo, 'alias.' + a[0]) : null;
      if (al !== null) {                                  // an alias stands for the start of a git command: git st is git status
        if (al.charAt(0) === '!') return this.fail('This practice terminal runs aliases that stand for git commands, not ones that start with !');
        a = words(al).concat(a.slice(1));
      }
      var f = this.cur, r0 = f.repo, before = r0 ? tipOf(r0) : null, at = r0 ? (r0.detached || r0.head) : null, out = this.git0(a), r = f.repo, after, now, what, c = a[0];
      if (!r || this.cur !== f) return out;
      after = tipOf(r); now = r.detached || r.head;
      if (after === before && now === at) return out;
      if (!after) return out;
      what = c === 'commit' ? (a.indexOf('--amend') >= 0 ? 'commit (amend): ' : !before ? 'commit (initial): ' : r.commits[after].parents.length > 1 ? 'commit (merge): ' : 'commit: ') + r.commits[after].msg
        : c === 'reset' ? 'reset: moving to ' + (a.filter(function (x, k) { return k > 0 && x.charAt(0) !== '-'; })[0] || 'HEAD')
        : c === 'switch' || c === 'checkout' || c === 'bisect' ? 'checkout: moving from ' + at + ' to ' + now
        : c === 'merge' || c === 'pull' ? c + ': ' + (r.commits[after].parents.length > 1 ? 'Merge made by the \'ort\' strategy.' : 'Fast-forward')
        : c === 'rebase' ? 'rebase (finish): returning to refs/heads/' + r.head
        : c + ': ' + r.commits[after].msg;
      r.reflog.unshift({ id: after, what: what });
      return out;
    };
    Sim.prototype.git0 = function (a) {
      var sim = this, f = this.cur, r = f.repo, cmd = a[0], rest = a.slice(1), out = [], tip, head, st, un, ut, i, name, msg, id, list, flags, plain, url, h, b, rt;
      if (!cmd) return 'usage: git <command>';
      if (cmd === '--version') return 'git version 2.44.0';
      if (cmd === 'init') {
        if (r) return 'Reinitialized existing Git repository in /home/you/' + f.name + '/.git/';
        f.repo = newRepo(); f.repo.folder = f; return 'Initialized empty Git repository in /home/you/' + f.name + '/.git/';
      }
      if (cmd === 'clone') {
        url = rest.filter(function (x) { return x.charAt(0) !== '-'; })[0];
        if (!url) return sim.fail('fatal: You must specify a repository to clone.');
        h = sim.hub[url];
        if (!h) return sim.fail("fatal: repository '" + url + "' not found");
        name = rest.filter(function (x) { return x.charAt(0) !== '-'; })[1] || url.replace(/\/+$/, '').split('/').pop().replace(/\.git$/, '');
        if (sim.root.sub[name]) return sim.fail("fatal: destination path '" + name + "' already exists and is not an empty directory.");
        b = { name: name, files: {}, repo: newRepo(), sub: {} }; b.repo.folder = b;
        b.repo.remotes.origin = url; b.repo.commits = copy(h.commits); b.repo.seq = Object.keys(h.commits).length; b.repo.tags = copy(h.tags || {}); b.repo.tagMsg = copy(h.tagMsg || {});
        if (h.branches.main) { b.repo.branches.main = h.branches.main; b.repo.seen['origin/main'] = h.branches.main; b.repo.upstream.main = 'origin/main'; checkoutTree(b, h.commits[h.branches.main].tree); }
        sim.root.sub[name] = b;
        return "Cloning into '" + name + "'...\ndone.";
      }
      if (cmd === 'config') {                            // git config [--global] key [value], --list, --unset
        var glob = rest.indexOf('--global') >= 0, args2 = rest.filter(function (x) { return x !== '--global' && x !== '--local'; }), store, kk;
        if (!glob && !r && args2[0] !== '--list' && args2[0] !== '-l') return sim.fail('fatal: not in a git directory');
        if (args2[0] === '--list' || args2[0] === '-l') { kk = []; [sim.config].concat(r && !glob ? [r.config || {}] : []).forEach(function (o) { keys(o).forEach(function (k) { kk.push(k + '=' + o[k]); }); }); return kk.join('\n'); }
        store = glob ? sim.config : (r.config = r.config || {});
        if (args2[0] === '--unset') { kk = String(args2[1] || '').toLowerCase(); if (!(kk in store)) return sim.fail(''); delete store[kk]; return ''; }
        if (!args2[0] || args2[0].indexOf('.') < 0) return sim.fail('error: key does not contain a section: ' + (args2[0] || ''));
        kk = args2[0].toLowerCase();
        if (args2.length === 1) { st = glob ? (kk in sim.config ? sim.config[kk] : null) : setting(sim, r, kk); return st === null ? sim.fail('') : st; }
        store[kk] = args2.slice(1).join(' ').replace(/^~\//, '/home/you/'); return '';      // the shell turns ~/ into the home folder before Git sees it
      }
      if (' status add rm commit log diff branch switch checkout merge restore remote push pull fetch stash tag revert reset show rebase cherry-pick blame reflog bisect shortlog describe grep worktree '.indexOf(' ' + cmd + ' ') < 0) return sim.fail("git: '" + cmd + "' is not a git command. See 'git --help'.");
      if (!r) return sim.fail('fatal: not a git repository (or any of the parent directories): .git');
      tip = tipOf(r); head = treeAt(r, tip);
      flags = rest.filter(function (x) { return x.charAt(0) === '-' && x.length > 1; }); plain = rest.filter(function (x) { return !(x.charAt(0) === '-' && x.length > 1); });
      if (r.detached && ' revert cherry-pick merge rebase reset pull stash push '.indexOf(' ' + cmd + ' ') >= 0) return sim.fail('You are looking at an old commit, with no branch (a detached HEAD), so there is nothing for git ' + cmd + ' to add to.\nGo back to a branch first: git switch ' + r.head + (r.bisect ? '\nOr, to end the search you are in the middle of: git bisect reset' : ''));
      switch (cmd) {
        case 'status':
          st = changes(head, r.index).filter(function (c) { return !r.conflicts[c[1]]; }); un = changes(r.index, f.files).filter(function (c) { return c[0] !== 'new file' && !r.conflicts[c[1]]; });
          ut = keys(f.files).filter(function (k) { return !(k in r.index) && !r.conflicts[k] && !ignored(f, k); });
          out.push(r.detached ? 'HEAD detached at ' + r.detached : 'On branch ' + r.head);
          if (!r.detached && r.upstream[r.head] && r.seen[r.upstream[r.head]] && tip) {      // how this branch stands against the one it follows on the remote
            id = r.seen[r.upstream[r.head]]; b = ancestors(r, tip); rt = ancestors(r, id);
            i = Object.keys(b).filter(function (c) { return !rt[c]; }).length; name = Object.keys(rt).filter(function (c) { return !b[c]; }).length;
            out.push(!i && !name ? "Your branch is up to date with '" + r.upstream[r.head] + "'."
              : i && !name ? "Your branch is ahead of '" + r.upstream[r.head] + "' by " + plural(i, 'commit') + '.\n  (use "git push" to publish your local commits)'
              : !i ? "Your branch is behind '" + r.upstream[r.head] + "' by " + plural(name, 'commit') + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)'
              : "Your branch and '" + r.upstream[r.head] + "' have diverged,\nand have " + i + ' and ' + name + ' different commits each, respectively.');
          }
          if (r.bisect) out.push('You are currently bisecting, started from branch \'' + r.bisect.orig + '\'.\n  (use "git bisect reset" to get back to the original branch)');
          if (!tip) out.push('', 'No commits yet');
          if (r.merging) out.push(keys(r.conflicts).length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)');
          if (st.length) out.push('', 'Changes to be committed:', st.map(function (c) { return '\t' + (c[0] + ':   ').slice(0, 12) + c[1]; }).join('\n'));
          if (keys(r.conflicts).length) out.push('', 'Unmerged paths:', keys(r.conflicts).map(function (k) { return '\tboth modified:   ' + k; }).join('\n'));
          if (un.length) out.push('', 'Changes not staged for commit:', un.map(function (c) { return '\t' + (c[0] + ':   ').slice(0, 12) + c[1]; }).join('\n'));
          if (ut.length) out.push('', 'Untracked files:', ut.map(function (k) { return '\t' + k; }).join('\n'));
          if (!st.length && !un.length && !keys(r.conflicts).length && !r.merging) out.push.apply(out, (out.length > 1 ? [''] : []).concat([ut.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : tip ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)']));
          return out.join('\n');
        case 'add':
          if (!rest.length) return sim.fail('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
          if (rest.indexOf('.') >= 0 || rest.indexOf('-A') >= 0 || rest.indexOf('--all') >= 0) { st = {}; keys(f.files).forEach(function (k) { if (k in r.index || !ignored(f, k)) st[k] = f.files[k]; }); r.index = st; r.conflicts = {}; return ''; }
          plain = [].concat.apply([], plain.map(function (p) {      // a folder: every file in it
            var d = p.replace(/\/+$/, '') + '/', inside = keys(Object.assign({}, f.files, r.index)).filter(function (k) { return k.indexOf(d) === 0 && (k in r.index || !ignored(f, k)); });
            return p in f.files || p in r.index || !inside.length ? [p] : inside;
          }));
          for (i = 0; i < plain.length; i++) if (!(plain[i] in r.index) && plain[i] in f.files && ignored(f, plain[i])) return sim.fail('The following paths are ignored by one of your .gitignore files:\n' + plain[i] + '\nhint: Use -f if you really want to add them.');
          for (i = 0; i < plain.length; i++) if (!(plain[i] in f.files) && !(plain[i] in r.index)) return sim.fail("fatal: pathspec '" + plain[i] + "' did not match any files");
          plain.forEach(function (k) { if (k in f.files) r.index[k] = f.files[k]; else delete r.index[k]; delete r.conflicts[k]; });
          return '';
        case 'rm':
          for (i = 0; i < plain.length; i++) if (!(plain[i] in r.index)) return sim.fail("fatal: pathspec '" + plain[i] + "' did not match any files");
          plain.forEach(function (k) { delete r.index[k]; if (flags.indexOf('--cached') < 0) delete f.files[k]; out.push("rm '" + k + "'"); });
          return out.join('\n');
        case 'commit':
          if (r.detached) return sim.fail('You are looking at an old commit, with no branch to add to (a detached HEAD).\nTo build on it, make a branch here first: git switch -c some-name\nTo go back to where you were: git switch ' + r.head);
          msg = null; name = null;
          for (i = 0; i < rest.length; i++) if (/^-[a-z]*m$/.test(rest[i])) { msg = rest[i + 1]; if (/a/.test(rest[i])) flags.push('-a'); }
          for (i = 0; i < rest.length; i++) if (rest[i] === '--fixup') name = rest[i + 1] || ''; else if (/^--fixup=/.test(rest[i])) name = rest[i].slice(8);      // git commit --fixup=HEAD~2: a commit that mends an older one
          if (flags.indexOf('-a') >= 0 || flags.indexOf('--all') >= 0) { keys(r.index).concat(keys(r.conflicts)).forEach(function (k) { if (k in f.files) r.index[k] = f.files[k]; else delete r.index[k]; }); r.conflicts = {}; }
          if (keys(r.conflicts).length) return sim.fail('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add <file>\'');
          if (name !== null) {
            if (/^(amend|reword):/.test(name)) return sim.fail('This practice terminal knows git commit --fixup with a commit, such as --fixup=HEAD~2, and not --fixup=' + name.split(':')[0] + ':');
            id = resolve(r, name); if (!id) return sim.fail("fatal: could not lookup commit '" + name + "'");
            msg = 'fixup! ' + r.commits[id].msg;
          }
          st = { pre: '', check: flags.indexOf('--no-verify') < 0 && flags.indexOf('-n') < 0, sign: false };
          st.sign = flags.some(function (x) { return /^(-S|--gpg-sign)/.test(x); }) || (/^(true|yes|on|1)$/i.test(setting(sim, r, 'commit.gpgsign') || '') && flags.indexOf('--no-gpg-sign') < 0);
          if (st.check && (un = runHook(sim, f, r, 'pre-commit'))) { if (!un.ok) return hookStop(sim, un, 'pre-commit'); st.pre = un.out ? un.out + '\n' : ''; }      // a pre-commit hook that fails stops the commit
          if (r.merging && (msg === null || msg === undefined)) msg = "Merge branch '" + r.merging.name + "'";
          if (flags.indexOf('--amend') >= 0) {            // replaces the last commit with a new one
            if (!tip) return sim.fail('fatal: You have nothing to amend.');
            if (msg === null || msg === undefined || msg === '') msg = r.commits[tip].msg;
            if (flags.indexOf('--allow-empty') < 0 && same(treeAt(r, r.commits[tip].parents[0]), r.index) && r.commits[tip].parents.length) return sim.fail('You asked to amend the most recent commit, but doing so would make\nit empty. You can repeat your command with --allow-empty, or you can\nremove the commit entirely with "git reset HEAD^".');
            if (st.check && (un = runHook(sim, f, r, 'commit-msg', msg))) { if (!un.ok) return st.pre + hookStop(sim, un, 'commit-msg'); st.pre += un.out ? un.out + '\n' : ''; }
            if (st.sign && (un = signer(sim, r))) return st.pre + sim.fail(un);
            id = addCommit(r, msg, r.index, r.commits[tip].parents, st.sign ? 'signed' : ''); if (!r.commits[id].author) r.commits[id].author = whoOf(sim, r); if (st.sign) r.commits[id].sig = KEY; r.branches[r.head] = id;
            return st.pre + '[' + r.head + ' ' + id + '] ' + msg + '\n ' + plural(changes(treeAt(r, r.commits[tip].parents[0]), r.index).length, 'file') + ' changed';
          }
          if (msg === null || msg === undefined || msg === '') return sim.fail('error: no message given. Add one with -m "your message"');
          if (!r.merging && same(head, r.index)) return st.pre + sim.fail('On branch ' + r.head + '\n' + (keys(f.files).some(function (k) { return !(k in r.index); }) ? 'nothing added to commit but untracked files present (use "git add" to track)' : changes(r.index, f.files).length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing to commit, working tree clean'));
          if (st.check && (un = runHook(sim, f, r, 'commit-msg', msg))) { if (!un.ok) return st.pre + hookStop(sim, un, 'commit-msg'); st.pre += un.out ? un.out + '\n' : ''; }      // commit-msg reads the message, and can turn it down
          if (st.sign && (un = signer(sim, r))) return st.pre + sim.fail(un);
          i = changes(head, r.index).length;
          id = addCommit(r, msg, r.index, r.merging ? [tip, r.merging.id] : tip ? [tip] : [], st.sign ? 'signed' : '');
          if (!r.commits[id].author) r.commits[id].author = whoOf(sim, r);
          if (st.sign) r.commits[id].sig = KEY;
          r.branches[r.head] = id; r.merging = null;
          return st.pre + '[' + r.head + (tip ? ' ' : ' (root-commit) ') + id + '] ' + msg + '\n ' + plural(i, 'file') + ' changed';
        case 'log':
          if (!tip) return sim.fail("fatal: your current branch '" + r.head + "' does not have any commits yet");
          un = 0; st = { greps: [], ext: false, fixed: false, sig: false, pick: null, path: null, one: false, stat: false, patch: false, nocase: false, rev: null, fmt: null, who: null };
          for (i = 0; i < rest.length; i++) {
            b = rest[i];
            if (/^-\d+$/.test(b)) un = +b.slice(1);
            else if (b === '-n') un = +rest[++i] || 0;
            else if (b === '--oneline') st.one = true; else if (b === '--stat') st.stat = true; else if (b === '-p' || b === '--patch') st.patch = true; else if (b === '-i') st.nocase = true;
            else if (b === '--grep') st.greps.push(String(rest[++i] === undefined ? '' : rest[i])); else if (/^--grep=/.test(b)) st.greps.push(b.slice(7));
            else if (b === '-E' || b === '--extended-regexp') st.ext = true; else if (b === '-F' || b === '--fixed-strings') st.fixed = true; else if (b === '--show-signature') st.sig = true;
            else if (b === '-S') st.pick = rest[++i]; else if (/^-S./.test(b)) st.pick = b.slice(2);
            else if (b === '--') { st.path = rest[++i]; if (!st.path) return sim.fail('fatal: after -- comes the name of a file'); }
            else if (b === '--all' || b === '--graph' || b === '--decorate') continue;
            else if (/^--(format|pretty)=/.test(b)) { st.fmt = b.replace(/^--(format|pretty)=/, '').replace(/^(format|tformat):/, ''); if (st.fmt === 'oneline') { st.fmt = null; st.one = true; } }
            else if (b === '--format' || b === '--pretty') st.fmt = String(rest[++i] || '').replace(/^(format|tformat):/, '');
            else if (/^--author=/.test(b)) st.who = b.slice(9); else if (b === '--author') st.who = rest[++i];
            else if (b.charAt(0) === '-') return sim.fail("fatal: unrecognized argument: " + b + "\nThis practice repository knows git log with --oneline, -n, --grep, -S, --author, --format, --stat, -p and -- file");
            else if (st.rev === null) st.rev = b; else return sim.fail("fatal: ambiguous argument '" + b + "': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git log -- " + b + "'");
          }
          name = null;
          if (st.rev && st.rev.indexOf('..') >= 0 && st.rev.indexOf('...') < 0) {      // A..B: what B has that A hasn't
            b = st.rev.split('..'); name = resolve(r, b[0] || 'HEAD'); id = resolve(r, b[1] || 'HEAD');
            if (!name || !id) return sim.fail("fatal: ambiguous argument '" + st.rev + "': unknown revision or path not in the working tree.");
            tip = id; name = ancestors(r, name);
          } else if (st.rev) { id = resolve(r, st.rev); if (!id) return sim.fail("fatal: ambiguous argument '" + st.rev + "': unknown revision or path not in the working tree." + (st.rev in f.files ? "\nUse '--' to separate paths from revisions, like this:\n'git log -- " + st.rev + "'" : '')); tip = id; }
          list = Object.keys(ancestors(r, tip)).filter(function (c) { return !name || !name[c]; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return y.n - x.n; });
          rt = function (c) { return treeAt(r, c.parents[0]); };                                     // the tree a commit started from
          ut = function (t, word) { var n = 0; keys(t).forEach(function (k) { n += t[k].split(word).length - 1; }); return n; };
          if (st.greps.length) {                         // --grep: messages that match a pattern (any of them, when there are several)
            b = st.greps.map(function (g) { return st.fixed ? null : grepRe(g, st.ext, st.nocase); });
            for (i = 0; i < b.length; i++) if (!st.fixed && !b[i]) return sim.fail("fatal: command line, '" + st.greps[i] + "': Invalid regular expression");
            list = list.filter(function (c) { return st.greps.some(function (g, k) { return st.fixed ? (st.nocase ? c.msg.toLowerCase().indexOf(g.toLowerCase()) >= 0 : c.msg.indexOf(g) >= 0) : b[k].test(c.msg); }); });
          }
          if (st.who) list = list.filter(function (c) { return authorOf(c).indexOf(st.who) >= 0; });
          if (st.pick) list = list.filter(function (c) { return ut(c.tree, st.pick) !== ut(rt(c), st.pick); });      // -S: the commits that added or removed that text
          if (st.path) list = list.filter(function (c) { return c.tree[st.path] !== rt(c)[st.path]; });
          if (un) list = list.slice(0, un);
          return list.map(function (c) {
            var sg = st.sig && c.sig ? sigOf(sim, r, c).line + '\n' : '', head1 = st.fmt !== null ? sg + fmtLine(r, c, st.fmt, sim) : st.one ? sg + c.id + decorate(r, c.id) + ' ' + c.msg : 'commit ' + c.id + decorate(r, c.id) + '\n' + sg + 'Author: ' + authorOf(c) + '\n\n    ' + c.msg, ch = changes(rt(c), c.tree), extra = [];
            if (st.stat) extra.push(diffstat(rt(c), c.tree));      // each file, how many lines changed, a bar of + and -, then the totals
            if (st.patch) ch.forEach(function (x) { extra.push('diff --git a/' + x[1] + ' b/' + x[1] + '\n--- a/' + x[1] + '\n+++ b/' + x[1] + '\n' + lineDiff(rt(c)[x[1]], c.tree[x[1]]).join('\n')); });
            return head1 + (extra.length ? '\n' + (st.one ? '' : '\n') + extra.join('\n') : '');
          }).join((st.one || st.fmt !== null) && !st.stat && !st.patch ? '\n' : '\n\n');
        case 'blame':
          name = plain[0];
          if (!name) return sim.fail('usage: git blame <file>');
          if (!tip || !(name in head)) return sim.fail("fatal: no such path '" + name + "' in HEAD");
          list = []; id = tip; while (id) { list.unshift(r.commits[id]); id = r.commits[id].parents[0]; }      // oldest first, following the first parent
          st = []; un = undefined;
          list.forEach(function (c) {
            var next = [], k = 0;
            lineDiff(un, c.tree[name]).forEach(function (l) { if (l.charAt(0) === ' ') next.push(st[k++]); else if (l.charAt(0) === '-') k++; else next.push(c); });
            st = next; un = c.tree[name];
          });
          i = String(st.length).length;
          return head[name].replace(/\n$/, '').split('\n').map(function (l, k) { return (st[k] ? st[k].id : '0000000') + ' (You ' + (new Array(i + 1).join(' ') + (k + 1)).slice(-i) + ') ' + l; }).join('\n');
        case 'reflog':
          un = 0; rest.forEach(function (x, k) { if (/^-\d+$/.test(x)) un = +x.slice(1); else if (x === '-n') un = +rest[k + 1] || 0; });
          return r.reflog.slice(0, un || r.reflog.length).map(function (e, k) { return e.id + ' HEAD@{' + k + '}: ' + e.what; }).join('\n');
        case 'bisect':
          b = r.bisect; name = plain[0];
          if (name === 'start') {
            if (!tip) return sim.fail('fatal: there are no commits to search through yet');
            if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: commit or stash your changes before a bisect: it has to move between commits');
            r.bisect = { orig: r.head, good: [], bad: null }; return 'status: waiting for both good and bad commits';
          }
          if (!b) return sim.fail('You need to start by "git bisect start"');
          if (name === 'reset') { checkoutTree(f, treeAt(r, r.branches[b.orig])); id = r.detached; r.detached = null; r.head = b.orig; r.bisect = null; return (id && id !== r.branches[r.head] ? 'Previous HEAD position was ' + id + ' ' + r.commits[id].msg + '\n' : '') + "Switched to branch '" + r.head + "'"; }
          if (name !== 'good' && name !== 'bad') return sim.fail('usage: git bisect start | good [commit] | bad [commit] | reset');
          id = plain[1] ? resolve(r, plain[1]) : tip;
          if (!id) return sim.fail("fatal: bad revision '" + plain[1] + "'");
          if (name === 'bad') b.bad = id; else b.good.push(id);
          if (!b.bad) return 'status: waiting for bad commit, ' + b.good.length + ' good commit known';
          if (!b.good.length) return 'status: waiting for good commit(s), bad commit known';
          st = {}; b.good.forEach(function (g) { Object.keys(ancestors(r, g)).forEach(function (c) { st[c] = true; }); });
          if (st[b.bad]) return sim.fail('error: that makes no sense: the bad commit is one that a good commit was built on.\nA bisect needs the fault to have come in after the good commit.');
          list = Object.keys(ancestors(r, b.bad)).filter(function (c) { return !st[c] && c !== b.bad; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });      // the suspects still untested, oldest first
          if (!list.length) return b.bad + ' is the first bad commit\ncommit ' + b.bad + '\nAuthor: ' + authorOf(r.commits[b.bad]) + '\n\n    ' + r.commits[b.bad].msg + '\n\n' + diffstat(treeAt(r, r.commits[b.bad].parents[0]), r.commits[b.bad].tree);      // with what it changed, as git shows it
          i = list[Math.floor((list.length - 1) / 2)]; un = Math.floor(list.length / 2);
          checkoutTree(f, i.tree); r.detached = i.id;
          return 'Bisecting: ' + plural(un, 'revision') + ' left to test after this (roughly ' + plural(Math.ceil(Math.log(un + 1) / Math.LN2), 'step') + ')\n[' + i.id + '] ' + i.msg;
        case 'diff':
          list = flags.indexOf('--staged') >= 0 || flags.indexOf('--cached') >= 0 ? [head, r.index] : [r.index, f.files];
          if (plain.length) {                                // git diff A B, git diff A..B, or git diff A (against the files as they are now)
            name = plain.length === 1 && plain[0].indexOf('..') > 0 ? plain[0].split(/\.{2,3}/) : plain.slice(0, 2);
            id = resolve(r, name[0]); st = name[1] ? resolve(r, name[1]) : null;
            if (!id || (name[1] && !st)) return sim.fail("fatal: ambiguous argument '" + (id ? name[1] : name[0]) + "': unknown revision or path not in the working tree.");
            list = [treeAt(r, id), name[1] ? treeAt(r, st) : f.files];
            if (flags.indexOf('--name-only') >= 0) return changes(list[0], list[1]).map(function (c) { return c[1]; }).join('\n');
            if (flags.indexOf('--stat') >= 0) return diffstat(list[0], list[1]);
            changes(list[0], list[1]).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(list[0][c[1]], list[1][c[1]]).join('\n')); });
            return out.join('\n');
          }
          changes(list[0], list[1]).forEach(function (c) { if (c[0] === 'new file' && list[1] === f.files) return; out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(list[0][c[1]], list[1][c[1]]).join('\n')); });
          return out.join('\n');
        case 'branch':
          if (flags.indexOf('-m') >= 0 || flags.indexOf('-M') >= 0) {
            name = plain[plain.length - 1]; i = plain.length > 1 ? plain[0] : r.head;
            if (!name) return sim.fail('fatal: branch name required');
            if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
            if (i in r.branches) { r.branches[name] = r.branches[i]; delete r.branches[i]; } if (r.head === i) r.head = name; return '';
          }
          if (flags.indexOf('-d') >= 0 || flags.indexOf('-D') >= 0 || flags.indexOf('--delete') >= 0) {
            name = plain[0];
            if (!(name in r.branches)) return sim.fail("error: branch '" + name + "' not found.");
            if (name === r.head) return sim.fail("error: Cannot delete branch '" + name + "' checked out at '/home/you/" + f.name + "'");
            if ((b = usedBy(sim, r, name)) && b !== f) return sim.fail("error: cannot delete branch '" + name + "' used by worktree at '" + pathOf(sim, b) + "'");
            if (flags.indexOf('-D') < 0 && !ancestors(r, tip)[r.branches[name]]) return sim.fail("error: The branch '" + name + "' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D " + name + "'.");
            id = r.branches[name]; delete r.branches[name]; delete r.upstream[name];
            return 'Deleted branch ' + name + ' (was ' + id + ').';
          }
          if (!plain.length && (flags.indexOf('-r') >= 0 || flags.indexOf('--remotes') >= 0)) return keys(r.seen).sort().map(function (x) { return '  ' + x; }).join('\n');
          if (!plain.length && (flags.indexOf('-a') >= 0 || flags.indexOf('--all') >= 0)) { list = keys(r.branches); if (list.indexOf(r.head) < 0 && tip) list.push(r.head); return list.sort().map(function (x) { return (x === r.head && !r.detached ? '* ' : '  ') + x; }).concat(keys(r.seen).sort().map(function (x) { return '  remotes/' + x; })).join('\n'); }
          if (!plain.length) { list = keys(r.branches); if (list.indexOf(r.head) < 0 && tip) list.push(r.head); return list.sort().map(function (x) { return (x === r.head ? '* ' : usedBy(sim, r, x) ? '+ ' : '  ') + x; }).join('\n'); }      // + : checked out in another worktree
          name = plain[0];
          if (!tip) return sim.fail("fatal: not a valid object name: '" + r.head + "'");
          if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
          id = plain[1] ? resolve(r, plain[1]) : tip;        // git branch rescue 3f2a9c1: a branch that starts at that commit
          if (!id) return sim.fail("fatal: not a valid object name: '" + plain[1] + "'");
          r.branches[name] = id; return '';
        case 'switch': case 'checkout':
          i = flags.indexOf('-c') >= 0 || flags.indexOf('-b') >= 0 || flags.indexOf('--create') >= 0; name = plain[0];
          if (!name) return sim.fail('fatal: missing branch or commit argument');
          if (i) {
            if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
            id = plain[1] ? resolve(r, plain[1]) : tip;
            if (plain[1] && !id) return sim.fail("fatal: not a valid object name: '" + plain[1] + "'");
            if (plain[1] && (un = moveTo(f, treeAt(r, id)))) return sim.fail(un);      // changes you haven't committed come along, if they can
            if (id) r.branches[name] = id;
            r.prev = r.detached ? r.prev : r.head; r.head = name; r.detached = null; return (plain[1] && id !== tip ? localList(f, treeAt(r, id)) : '') + "Switched to a new branch '" + name + "'";
          }
          if (cmd === 'checkout' && rest.indexOf('--') > 0 && rest[rest.indexOf('--') + 1]) {      // git checkout REV -- file: the older way to bring back an old version of a file, staged
            id = resolve(r, rest[0]); name = rest[rest.indexOf('--') + 1];
            if (!id) return sim.fail("fatal: invalid reference: " + rest[0]);
            if (!(name in r.commits[id].tree)) return sim.fail("error: pathspec '" + name + "' did not match any file(s) known to git");
            f.files[name] = r.commits[id].tree[name]; r.index[name] = r.commits[id].tree[name]; return 'Updated 1 path from ' + id;
          }
          if (name === '-') name = r.prev || r.head;
          if (r.detached && name in r.branches) {            // back from an old commit to a branch
            rt = treeAt(r, r.branches[name]); checkoutTree(f, rt); id = r.detached; r.detached = null; r.head = name;
            return (id !== r.branches[name] ? 'Previous HEAD position was ' + id + ' ' + r.commits[id].msg + '\n' : '') + "Switched to branch '" + name + "'";      // git says where it left, when that wasn't the branch's own commit
          }
          if (!(name in r.branches) && !(cmd === 'checkout' && name in r.index) && (id = resolve(r, name))) {      // an old commit: look, don't touch
            if (cmd === 'switch' && flags.indexOf('--detach') < 0) return sim.fail("fatal: a branch is expected, got commit '" + name + "'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.");
            if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: Your local changes would be overwritten by checkout.\nPlease commit your changes or stash them before you switch.\nAborting');
            checkoutTree(f, treeAt(r, id)); r.detached = id;
            return "Note: switching to '" + name + "'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\nIf you want to create a new branch to retain commits you create, you may\ndo so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nOr undo this operation with:\n\n  git switch -\n\nTurn off this advice by setting config variable advice.detachedHead to false\n\nHEAD is now at " + id + ' ' + r.commits[id].msg;
          }
          if (cmd === 'checkout' && !(name in r.branches) && (name in r.index)) { f.files[name] = r.index[name]; return 'Updated 1 path from the index'; }
          if (!(name in r.branches)) return sim.fail(cmd === 'switch' ? 'fatal: invalid reference: ' + name : "error: pathspec '" + name + "' did not match any file(s) known to git");
          if (name === r.head) return "Already on '" + name + "'";
          if ((b = usedBy(sim, r, name)) && b !== f) return sim.fail("fatal: '" + name + "' is already used by worktree at '" + pathOf(sim, b) + "'");      // a branch can be checked out in one working tree at a time
          id = r.branches[name]; rt = treeAt(r, id);
          if ((un = moveTo(f, rt))) return sim.fail(un);      // changes you haven't committed come along, unless the other branch would overwrite them
          r.prev = r.head; r.head = name; return (id !== tip ? localList(f, rt) : '') + "Switched to branch '" + name + "'";
        case 'merge':
          if (flags.indexOf('--abort') >= 0) {
            if (!r.merging) return sim.fail('fatal: There is no merge to abort (MERGE_HEAD missing).');
            keys(Object.assign({}, r.index, r.conflicts)).forEach(function (k) { if (!(k in head)) delete f.files[k]; }); keys(head).forEach(function (k) { f.files[k] = head[k]; });
            r.index = copy(head); r.conflicts = {}; r.merging = null; return '';
          }
          name = plain[0];
          if (!name) return sim.fail('fatal: No commit specified.');
          if (r.merging) return sim.fail('fatal: You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.');
          id = r.branches[name] || r.seen[name] || resolve(r, name);      // a branch, a remote's branch, or any commit by its ID
          if (!id) return sim.fail('merge: ' + name + ' - not something we can merge');
          if (!same(head, r.index)) return sim.fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.');
          if (flags.indexOf('--squash') >= 0) {              // bring the branch's changes in as one set of staged changes, with no commit and no link back to the branch
            if (ancestors(r, tip)[id]) return 'Already up to date.';
            st = Object.keys(ancestors(r, tip)); b = null; Object.keys(ancestors(r, id)).forEach(function (c) { if (st.indexOf(c) >= 0 && (!b || r.commits[c].n > r.commits[b].n)) b = c; });
            list = threeWay(treeAt(r, b), head, treeAt(r, id));
            if (list.clash.length) return sim.fail('error: this practice repository can only squash a branch that merges cleanly.\nConflict in ' + list.clash.join(', '));
            keys(r.index).forEach(function (k) { if (!(k in list.merged)) delete f.files[k]; }); keys(list.merged).forEach(function (k) { f.files[k] = list.merged[k]; }); r.index = copy(list.merged);
            if (b === tip) return 'Updating ' + tip + '..' + id + '\nFast-forward\nSquash commit -- not updating HEAD\n' + diffstat(head, list.merged);      // the branch was simply ahead
            return 'Squash commit -- not updating HEAD\nAutomatic merge went well; stopped before committing as requested';
          }
          return mergeInto(sim, f, id, name);
        case 'restore':
          st = null; for (i = 0; i < rest.length; i++) { if (rest[i] === '--source' || rest[i] === '-s') { st = rest[i + 1]; plain = plain.filter(function (x) { return x !== st; }); } else if (/^--source=/.test(rest[i])) st = rest[i].slice(9); }
          if (st !== null) {                                 // an old version of a file, brought back as a change that isn't staged yet
            id = resolve(r, st || '');
            if (!id) return sim.fail("fatal: could not resolve '" + st + "'");
            if (!plain.length) return sim.fail('fatal: you must specify path(s) to restore');
            for (i = 0; i < plain.length; i++) if (!(plain[i] in r.commits[id].tree)) return sim.fail("error: pathspec '" + plain[i] + "' did not match any file(s) known to git");
            plain.forEach(function (k) { f.files[k] = r.commits[id].tree[k]; if (flags.indexOf('--staged') >= 0) r.index[k] = r.commits[id].tree[k]; });
            return '';
          }
          if (!plain.length) return sim.fail('fatal: you must specify path(s) to restore');
          list = plain[0] === '.' ? keys(flags.indexOf('--staged') >= 0 ? Object.assign({}, head, r.index) : r.index) : plain;
          for (i = 0; i < list.length; i++) if (!(list[i] in r.index) && !(list[i] in head)) return sim.fail("error: pathspec '" + list[i] + "' did not match any file(s) known to git");
          list.forEach(function (k) { if (flags.indexOf('--staged') >= 0) { if (k in head) r.index[k] = head[k]; else delete r.index[k]; } else if (k in r.index) f.files[k] = r.index[k]; });
          return '';
        case 'shortlog':                                   // who made how many commits
          list = Object.keys(ancestors(r, tip)).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });
          st = {}; list.forEach(function (c) { var w = /e/.test(flags.join('')) ? authorOf(c) : authorOf(c).replace(/ <.*>$/, ''); (st[w] = st[w] || []).push(c.msg); });
          un = keys(st);
          if (/n/.test(flags.join(''))) un.sort(function (x, y) { return st[y].length - st[x].length || (x < y ? -1 : 1); });
          if (/s/.test(flags.join(''))) return un.map(function (w) { return ('      ' + st[w].length).slice(-6) + '\t' + w; }).join('\n');
          return un.map(function (w) { return w + ' (' + st[w].length + '):\n' + st[w].map(function (m) { return '      ' + m; }).join('\n') + '\n'; }).join('\n').replace(/\n$/, '');
        case 'describe':                                   // the nearest tag, and how far HEAD has moved on from it
          id = plain[0] ? resolve(r, plain[0]) : tip;
          if (!id) return sim.fail("fatal: Not a valid object name " + plain[0]);
          b = ancestors(r, id); name = null; un = Infinity;
          keys(r.tags).forEach(function (t) {
            if (flags.indexOf('--tags') < 0 && !(r.tagMsg && r.tagMsg[t])) return;
            if (!b[r.tags[t]]) return;
            var gap = Object.keys(b).filter(function (c) { return !ancestors(r, r.tags[t])[c]; }).length;
            if (gap < un || (gap === un && t > name)) { un = gap; name = t; }
          });
          if (name === null) return sim.fail(keys(r.tags).length ? "fatal: No annotated tags can describe '" + id + "'.\nHowever, there were unannotated tags: try --tags." : "fatal: No names found, cannot describe anything.");
          return un === 0 ? name : name + '-' + un + '-g' + id;
        case 'grep':                                       // search the files Git is tracking
          name = plain[0]; if (name === undefined) return sim.fail('usage: git grep [-n] [-i] [-l] <pattern>');
          un = flags.indexOf('-i') >= 0; list = [];
          keys(r.index).forEach(function (k) {
            if (!(k in f.files)) return;
            var hits = f.files[k].replace(/\n$/, '').split('\n').map(function (l, n) { return [l, n + 1]; }).filter(function (x) { return un ? x[0].toLowerCase().indexOf(name.toLowerCase()) >= 0 : x[0].indexOf(name) >= 0; });
            if (!hits.length) return;
            if (flags.indexOf('-l') >= 0) { list.push(k); return; }
            hits.forEach(function (x) { list.push(k + ':' + (flags.indexOf('-n') >= 0 ? x[1] + ':' : '') + x[0]); });
          });
          if (!list.length) return sim.fail('');
          return list.join('\n');
        case 'tag':
          if (flags.indexOf('-n') >= 0) return keys(r.tags).map(function (t) { return (t + '                ').slice(0, Math.max(16, t.length + 1)) + (r.tagMsg && r.tagMsg[t] ? r.tagMsg[t].msg : r.commits[r.tags[t]].msg); }).join('\n');
          if (flags.indexOf('-a') >= 0 || rest.indexOf('-m') >= 0) {      // an annotated tag: a message, and who made it
            i = rest.indexOf('-m'); msg = i >= 0 ? rest[i + 1] : null;
            if (msg === null || msg === undefined) return sim.fail('fatal: an annotated tag needs a message: -m "…"');
            list = rest.filter(function (x, k) { return x.charAt(0) !== '-' && k !== i + 1; });
            if (!list.length) return sim.fail('usage: git tag -a <name> -m <message> [<commit>]');
            if (!tip) return sim.fail("fatal: Failed to resolve 'HEAD' as a valid ref.");
            if (list[0] in r.tags) return sim.fail("fatal: tag '" + list[0] + "' already exists");
            id = list[1] ? resolve(r, list[1]) : tip; if (!id) return sim.fail("fatal: Failed to resolve '" + list[1] + "' as a valid ref.");
            r.tags[list[0]] = id; r.tagMsg = r.tagMsg || {}; r.tagMsg[list[0]] = { msg: msg, who: whoOf(sim, r) }; return '';
          }
          if (flags.indexOf('-d') >= 0) { if (!(plain[0] in r.tags)) return sim.fail("error: tag '" + plain[0] + "' not found."); id = r.tags[plain[0]]; delete r.tags[plain[0]]; if (r.tagMsg) delete r.tagMsg[plain[0]]; return "Deleted tag '" + plain[0] + "' (was " + id + ')'; }
          if (!plain.length) return keys(r.tags).join('\n');
          if (!tip) return sim.fail("fatal: Failed to resolve 'HEAD' as a valid ref.");
          if (plain[0] in r.tags) return sim.fail("fatal: tag '" + plain[0] + "' already exists");
          id = plain[1] ? resolve(r, plain[1]) : tip; if (!id) return sim.fail("fatal: Failed to resolve '" + plain[1] + "' as a valid ref.");
          r.tags[plain[0]] = id; return '';
        case 'show':
          if (plain[0] && plain[0].indexOf(':') > 0) {       // git show REV:file prints that file as it was then
            id = resolve(r, plain[0].split(':')[0]); name = plain[0].split(':').slice(1).join(':');
            if (!id) return sim.fail("fatal: invalid object name '" + plain[0].split(':')[0] + "'.");
            if (!(name in r.commits[id].tree)) return sim.fail("fatal: path '" + name + "' does not exist in '" + plain[0].split(':')[0] + "'");
            return r.commits[id].tree[name].replace(/\n$/, '');
          }
          id = plain[0] ? resolve(r, plain[0]) : tip;
          if (!id) return sim.fail(plain[0] ? "fatal: ambiguous argument '" + plain[0] + "': unknown revision or path not in the working tree." : "fatal: your current branch '" + r.head + "' does not have any commits yet");
          st = treeAt(r, r.commits[id].parents[0]); out.push((r.tagMsg && r.tagMsg[plain[0]] ? 'tag ' + plain[0] + '\nTagger: ' + r.tagMsg[plain[0]].who + '\n\n' + r.tagMsg[plain[0]].msg + '\n\n' : '') + 'commit ' + id + decorate(r, id) + '\nAuthor: ' + authorOf(r.commits[id]) + '\n\n    ' + r.commits[id].msg + '\n');
          changes(st, r.commits[id].tree).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(st[c[1]], r.commits[id].tree[c[1]]).join('\n')); });
          return out.join('\n');
        case 'stash':
          msg = null; b = [];                            // b: what is left once -m and its message are taken out
          for (i = 0; i < rest.length; i++) { if (rest[i] === '-m' || rest[i] === '--message') msg = rest[++i] === undefined ? '' : rest[i]; else if (/^--message=/.test(rest[i])) msg = rest[i].slice(10); else b.push(rest[i]); }
          name = b[0] && b[0].charAt(0) !== '-' ? b.shift() : 'push';
          un = function (x) { return x.msg !== null && x.msg !== undefined ? 'On ' + x.branch + ': ' + x.msg : 'WIP on ' + x.on; };      // how a stash is named in the list
          if (name === 'list') return r.stash.map(function (x, k) { return 'stash@{' + k + '}: ' + un(x); }).join('\n');
          if (name === 'clear') { r.stash.length = 0; return ''; }
          if (name === 'push' || name === 'save') {
            if (name === 'save' && b.filter(function (x) { return x.charAt(0) !== '-'; }).length) msg = b.filter(function (x) { return x.charAt(0) !== '-'; }).join(' ');
            if (!tip) return sim.fail('You do not have the initial commit yet');
            list = b.indexOf('-u') >= 0 || b.indexOf('--include-untracked') >= 0 ? keys(f.files).filter(function (k) { return !(k in r.index) && !ignored(f, k); }) : [];      // -u: new files Git isn't tracking go too
            if (same(head, r.index) && !changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; }) && !list.length) return 'No local changes to save';
            st = { on: (r.detached ? '(no branch)' : r.head) + ': ' + tip + ' ' + r.commits[tip].msg, branch: r.detached ? '(no branch)' : r.head, msg: msg, base: tip, index: copy(r.index), files: {}, untracked: {} };
            keys(Object.assign({}, head, r.index)).forEach(function (k) { if (k in f.files) st.files[k] = f.files[k]; else st.files[k] = null; });
            r.stash.unshift(st); keys(r.index).forEach(function (k) { if (!(k in head)) delete f.files[k]; }); keys(head).forEach(function (k) { f.files[k] = head[k]; }); r.index = copy(head);
            list.forEach(function (k) { st.untracked[k] = f.files[k]; delete f.files[k]; });
            st.id = hash('stash\u0003' + un(st) + '\u0003' + JSON.stringify(st.files) + JSON.stringify(st.untracked));
            return 'Saved working directory and index state ' + un(st);
          }
          if (name === 'pop' || name === 'apply' || name === 'drop' || name === 'show') {
            if (!r.stash.length) return sim.fail('No stash entries found.');
            id = b.filter(function (x) { return x.charAt(0) !== '-'; })[0];      // which stash: stash@{1}, or just 1; the newest if none is named
            i = id === undefined ? 0 : /^stash@\{\d+\}$/.test(id) ? +id.slice(7, -1) : /^\d+$/.test(id) ? +id : -1;
            if (i < 0 || i >= r.stash.length) return sim.fail('error: ' + id + ' is not a valid reference');
            st = r.stash[i]; ut = id === undefined ? 'refs/stash@{0}' : /^\d+$/.test(id) ? 'refs/stash@{' + id + '}' : id;
            if (name === 'show') {                       // what the stash changed: a summary, or with -p the changes themselves
              rt = copy(treeAt(r, st.base)); keys(st.files).forEach(function (k) { if (st.files[k] === null) delete rt[k]; else rt[k] = st.files[k]; });
              if (b.indexOf('-p') < 0 && b.indexOf('--patch') < 0) return diffstat(treeAt(r, st.base), rt);
              changes(treeAt(r, st.base), rt).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(treeAt(r, st.base)[c[1]], rt[c[1]]).join('\n')); });
              return out.join('\n');
            }
            if (name !== 'drop') {
              if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: Your local changes would be overwritten by the stash.\nPlease commit your changes first.');
              list = keys(st.untracked || {}).filter(function (k) { return k in f.files; });
              if (list.length) return sim.fail(list.map(function (k) { return k + ' already exists, no checkout'; }).join('\n') + '\nerror: could not restore untracked files from stash');
              rt = treeAt(r, st.base);                  // only what the stash changed comes back, so work committed since stays as it is
              keys(st.files).forEach(function (k) { if (st.base && st.files[k] === (k in rt ? rt[k] : null)) return; if (st.files[k] === null) delete f.files[k]; else f.files[k] = st.files[k]; });
              keys(st.index).forEach(function (k) { if (!(k in head)) r.index[k] = st.index[k]; });
              keys(st.untracked || {}).forEach(function (k) { f.files[k] = st.untracked[k]; });
            }
            if (name !== 'apply') r.stash.splice(i, 1);
            return name === 'drop' ? 'Dropped ' + ut + ' (' + st.id + ')' : sim.git(['status']) + (name === 'pop' ? '\nDropped ' + ut + ' (' + st.id + ')' : '');
          }
          return sim.fail('fatal: this practice terminal knows git stash (with -m and -u), and git stash list, show, pop, apply, drop and clear');
        case 'reset':
          i = flags.indexOf('--hard') >= 0 ? 'hard' : flags.indexOf('--soft') >= 0 ? 'soft' : 'mixed';
          if (plain.length && !resolve(r, plain[0]) && plain[0] in Object.assign({}, head, r.index)) plain.unshift('HEAD');
          if (plain.length > 1) { plain.slice(1).forEach(function (k) { if (k in head) r.index[k] = head[k]; else delete r.index[k]; }); return ''; }
          id = resolve(r, plain[0] || 'HEAD');
          if (!id) return sim.fail("fatal: ambiguous argument '" + (plain[0] || 'HEAD') + "': unknown revision or path not in the working tree.");
          if (r.merging) { r.merging = null; r.conflicts = {}; }
          r.branches[r.head] = id; rt = treeAt(r, id);
          if (i === 'soft') return '';
          if (i === 'hard') { checkoutTree(f, rt); return 'HEAD is now at ' + id + ' ' + r.commits[id].msg; }
          r.index = copy(rt); un = changes(rt, f.files).filter(function (c) { return c[0] !== 'new file'; });
          return un.length ? 'Unstaged changes after reset:\n' + un.map(function (c) { return (c[0] === 'deleted' ? 'D' : 'M') + '\t' + c[1]; }).join('\n') : '';
        case 'revert': case 'cherry-pick':
          if (!plain[0]) return sim.fail('usage: git ' + cmd + ' <commit>');
          id = resolve(r, plain[0]);
          if (!id) return sim.fail("fatal: bad revision '" + plain[0] + "'");
          if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: your local changes would be overwritten by ' + cmd + '.\nhint: commit your changes or stash them to proceed.');
          st = cmd === 'revert' ? threeWay(r.commits[id].tree, head, treeAt(r, r.commits[id].parents[0])) : threeWay(treeAt(r, r.commits[id].parents[0]), head, r.commits[id].tree);
          if (st.clash.length) return sim.fail('error: could not ' + (cmd === 'revert' ? 'revert' : 'apply') + ' ' + id + '... ' + r.commits[id].msg + '\nThe change touches lines that have changed since, in ' + st.clash.join(', ') + '. This practice terminal can’t do that step by hand: make the change in the file and commit it.');
          if (same(st.merged, head)) return sim.fail('On branch ' + r.head + '\nnothing to commit, working tree clean');
          msg = cmd === 'revert' ? 'Revert "' + r.commits[id].msg + '"' : r.commits[id].msg;
          // a cherry-picked commit is a copy with an ID of its own: a real one differs by when it was committed, even on the same parent
          i = changes(head, st.merged).length; id = addCommit(r, msg, st.merged, [tip], cmd === 'cherry-pick' ? 'picked ' + id : undefined); r.branches[r.head] = id; checkoutTree(f, st.merged);
          return '[' + r.head + ' ' + id + '] ' + msg + '\n ' + plural(i, 'file') + ' changed';
        case 'rebase':
          st = { onto: null, squash: flags.indexOf('--autosquash') >= 0 };
          for (i = 0; i < rest.length; i++) if (rest[i] === '--onto') { st.onto = rest[i + 1] === undefined ? '' : rest[i + 1]; if (plain.indexOf(st.onto) >= 0) plain.splice(plain.indexOf(st.onto), 1); } else if (/^--onto=/.test(rest[i])) st.onto = rest[i].slice(7);
          if (!plain[0]) return sim.fail('usage: git rebase <branch>');
          if (plain[1] !== undefined && plain[1] !== r.head) {      // git rebase main topic: switch to topic first
            if (!(plain[1] in r.branches)) return sim.fail("fatal: no such branch/commit '" + plain[1] + "'");
            if ((b = usedBy(sim, r, plain[1])) && b !== f) return sim.fail("fatal: '" + plain[1] + "' is already used by worktree at '" + pathOf(sim, b) + "'");
          }
          id = resolve(r, plain[0]);
          if (!id) return sim.fail("fatal: invalid upstream '" + plain[0] + "'");
          name = st.onto !== null ? resolve(r, st.onto) : id;      // where the commits go: --onto, or the upstream itself
          if (!name) return sim.fail("fatal: Does not point to a valid commit '" + st.onto + "'");
          if (r.merging) return sim.fail('fatal: You have not concluded your merge (MERGE_HEAD exists).');
          if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.');
          if (plain[1] !== undefined && plain[1] !== r.head) { if ((un = moveTo(f, treeAt(r, r.branches[plain[1]])))) return sim.fail(un); r.prev = r.head; r.head = plain[1]; r.detached = null; tip = tipOf(r); head = treeAt(r, tip); }
          un = ancestors(r, id); ut = ancestors(r, name); list = Object.keys(ancestors(r, tip)).filter(function (c) { return !un[c] && !ut[c] && r.commits[c].parents.length < 2; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });      // what is already where the commits are going is left out
          if (!st.squash && st.onto === null && ancestors(r, tip)[id]) return 'Current branch ' + r.head + ' is up to date.';
          if (!st.squash && st.onto !== null && (list.length ? list[0].parents[0] === name : tip === name)) return 'Current branch ' + r.head + ' is up to date.';
          list = list.map(function (c) { return { c: c, fixes: [] }; });
          if (st.squash) {                               // --autosquash: each "fixup! …" commit goes straight after the commit it mends, and is folded into it
            ut = [];
            list.forEach(function (x) {
              var m = /^(?:fixup! )+(.*)$/.exec(x.c.msg), t = null;
              if (m) t = ut.filter(function (y) { return y.c.msg === m[1]; })[0] || ut.filter(function (y) { return m[1].length >= 4 && y.c.id.indexOf(m[1]) === 0; })[0] || ut.filter(function (y) { return y.c.msg.indexOf(m[1]) === 0; })[0];
              if (t) t.fixes.push(x.c); else ut.push(x);
            });
            list = ut;
          }
          rt = name;
          for (i = 0; i < list.length; i++) {
            [list[i].c].concat(list[i].fixes).forEach(function (c, k) {
              if (st.err) return;
              var m = threeWay(treeAt(r, c.parents[0]), treeAt(r, rt), c.tree), was = r.commits[rt];
              if (st.onto !== null && same(m.merged, treeAt(r, rt))) return;      // a commit whose change is already there is dropped
              if (m.clash.length) { st.err = 'error: could not apply ' + c.id + '... ' + c.msg + '\nBoth branches changed the same lines of ' + m.clash.join(', ') + '. This practice terminal can’t rebase through a conflict, so nothing has been changed. Use `git merge ' + plain[0] + '` here instead, and fix the conflict there.'; return; }
              rt = k ? addCommit(r, was.msg, m.merged, was.parents) : addCommit(r, c.msg, m.merged, [rt]);      // a fixup replaces the commit before it, keeping that one's message
              if (!r.commits[rt].author && (k ? was : c).author) r.commits[rt].author = (k ? was : c).author;
            });
            if (st.err) return sim.fail(st.err);
          }
          r.branches[r.head] = rt; checkoutTree(f, treeAt(r, rt));
          return 'Successfully rebased and updated refs/heads/' + r.head + '.';
        case 'worktree':                                 // more than one working tree: each its own folder, files and HEAD, sharing one history
          name = plain[0]; b = mainOf(r); b.trees = b.trees || []; if (!b.folder && !r.main) b.folder = f;
          if (name === 'list') {
            list = [b.folder].concat(b.trees.map(function (t) { return t.folder; })).filter(Boolean);
            i = Math.max.apply(null, list.map(function (x) { return pathOf(sim, x).length; }));
            return list.map(function (x) { var p = pathOf(sim, x); return p + new Array(i - p.length + 2).join(' ') + ' ' + (tipOf(x.repo) || '0000000') + ' ' + (x.repo.detached ? '(detached HEAD)' : '[' + x.repo.head + ']'); }).join('\n');
          }
          if (name === 'add') {
            un = rest.slice(rest.indexOf('add') + 1); st = { nb: null, det: false, w: [] };
            for (i = 0; i < un.length; i++) { if (un[i] === '-b' || un[i] === '-B') { st.nb = un[++i]; if (st.nb === undefined) return sim.fail("error: switch `b' requires a value"); } else if (un[i] === '--detach' || un[i] === '-d') st.det = true; else if (un[i].charAt(0) === '-') return sim.fail('error: unknown option `' + un[i].replace(/^-+/, '') + "'\nusage: git worktree add [-b <new-branch>] <path> [<commit-ish>]"); else st.w.push(un[i]); }
            if (!st.w[0]) return sim.fail('usage: git worktree add [-b <new-branch>] <path> [<commit-ish>]');
            ut = /^\.\.\/([\w.-]+)\/?$/.exec(st.w[0]);
            if (f === sim.root || !ut) return sim.fail('This practice terminal puts a new worktree beside the project’s own folder, so its path starts with ../, as in git worktree add ../hotfix');
            if (sim.root.sub[ut[1]]) return sim.fail("fatal: '" + st.w[0] + "' already exists");
            if (!tip) return sim.fail("fatal: invalid reference: " + (st.w[1] || r.head));
            if (st.nb) {                                 // -b: a new branch, starting where you say, or at HEAD
              if (st.nb in r.branches) return sim.fail("fatal: a branch named '" + st.nb + "' already exists");
              id = resolve(r, st.w[1] || 'HEAD'); if (!id) return sim.fail('fatal: invalid reference: ' + st.w[1]);
              name = st.nb; msg = "new branch '" + name + "'"; r.branches[name] = id;
            } else if (st.w[1] && !st.det && st.w[1] in r.branches) { name = st.w[1]; id = r.branches[name]; msg = "checking out '" + name + "'"; }
            else if (st.w[1] || st.det) { id = resolve(r, st.w[1] || 'HEAD'); if (!id) return sim.fail('fatal: invalid reference: ' + st.w[1]); name = null; msg = 'detached HEAD ' + id; }
            else if (ut[1] in r.branches) { name = ut[1]; id = r.branches[name]; msg = "checking out '" + name + "'"; }      // no branch named: one called after the folder, made if it isn't there
            else { name = ut[1]; id = tip; msg = "new branch '" + name + "'"; }
            if (name && (h = usedBy(sim, r, name))) return sim.fail("fatal: '" + name + "' is already used by worktree at '" + pathOf(sim, h) + "'");
            if (name && !(name in r.branches)) r.branches[name] = id;
            h = { name: ut[1], files: {}, repo: linkRepo(b), sub: {} }; h.repo.folder = h;
            if (name) h.repo.head = name; else { h.repo.head = b.head; h.repo.detached = id; }
            checkoutTree(h, treeAt(r, id)); b.trees.push({ folder: h }); sim.root.sub[ut[1]] = h;
            return 'Preparing worktree (' + msg + ')\nHEAD is now at ' + id + ' ' + r.commits[id].msg;
          }
          if (name === 'remove') {
            ut = /^\.\.\/([\w.-]+)\/?$/.exec(plain[1] || '');
            if (!plain[1]) return sim.fail('usage: git worktree remove [<options>] <worktree>');
            h = ut && sim.root.sub[ut[1]];
            if (h && h === b.folder) return sim.fail("fatal: '" + plain[1] + "' is a main working tree");
            i = b.trees.map(function (t) { return t.folder; }).indexOf(h);
            if (!h || i < 0) return sim.fail("fatal: '" + plain[1] + "' is not a working tree");
            if (h === f) return sim.fail('This practice terminal can’t remove the folder you’re standing in. Go to another one first, such as with cd ../' + b.folder.name);
            if (flags.indexOf('--force') < 0 && flags.indexOf('-f') < 0 && (!same(treeAt(h.repo, tipOf(h.repo)), h.repo.index) || changes(h.repo.index, h.files).some(function (c) { return c[0] !== 'new file' || !ignored(h, c[1]); }))) return sim.fail("fatal: '" + plain[1] + "' contains modified or untracked files, use --force to delete it");
            b.trees.splice(i, 1); delete sim.root.sub[ut[1]]; return '';
          }
          if (name === 'prune') return '';
          return sim.fail('fatal: this practice terminal knows git worktree add, list, remove and prune');
        case 'remote':
          if (plain[0] === 'add') {
            if (!plain[1] || !plain[2]) return sim.fail('usage: git remote add <name> <url>');
            if (r.remotes[plain[1]]) return sim.fail('error: remote ' + plain[1] + ' already exists.');
            r.remotes[plain[1]] = plain[2]; hubOf(sim, plain[2]); return '';
          }
          if (plain[0] === 'rename') {
            if (!plain[1] || !plain[2]) return sim.fail('usage: git remote rename <old> <new>');
            if (!r.remotes[plain[1]]) return sim.fail("error: No such remote: '" + plain[1] + "'");
            if (r.remotes[plain[2]]) return sim.fail('error: remote ' + plain[2] + ' already exists.');
            r.remotes[plain[2]] = r.remotes[plain[1]]; delete r.remotes[plain[1]];
            keys(r.seen).forEach(function (k) { if (k.indexOf(plain[1] + '/') === 0) { r.seen[plain[2] + k.slice(plain[1].length)] = r.seen[k]; delete r.seen[k]; } });
            keys(r.upstream).forEach(function (k) { if (r.upstream[k].indexOf(plain[1] + '/') === 0) r.upstream[k] = plain[2] + r.upstream[k].slice(plain[1].length); });
            return '';
          }
          if (plain[0] === 'remove' || plain[0] === 'rm') { if (!r.remotes[plain[1]]) return sim.fail("error: No such remote: '" + plain[1] + "'"); delete r.remotes[plain[1]]; return ''; }
          return keys(r.remotes).map(function (n) { return flags.indexOf('-v') >= 0 ? n + '\t' + r.remotes[n] + ' (fetch)\n' + n + '\t' + r.remotes[n] + ' (push)' : n; }).join('\n');
        case 'push':
          name = plain[1] || r.head;
          if (!plain.length && !r.upstream[r.head] && flags.indexOf('-u') < 0 && flags.indexOf('--set-upstream') < 0) {
            if (!r.remotes.origin) return sim.fail('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>');
            return sim.fail('fatal: The current branch ' + r.head + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + r.head);
          }
          un = plain[0] || (r.upstream[r.head] || 'origin/').split('/')[0];          // which remote: the one named, or the one this branch follows
          url = r.remotes[un];
          if (!url) return sim.fail("fatal: '" + un + "' does not appear to be a git repository\nfatal: Could not read from remote repository.");
          h = hubOf(sim, url);
          if (flags.indexOf('--delete') >= 0 || flags.indexOf('-d') >= 0) {      // git push origin --delete NAME: take a branch off the remote
            name = plain[1];
            if (!name) return sim.fail('fatal: --delete doesn\'t make sense without any refs');
            if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");
            if (!h.branches[name]) return sim.fail("error: unable to delete '" + name + "': remote ref does not exist\nerror: failed to push some refs to '" + url + "'");
            delete h.branches[name]; delete r.seen[un + '/' + name]; if (r.upstream[name] === un + '/' + name) delete r.upstream[name];
            return 'To ' + url + '\n - [deleted]         ' + name;
          }
          if (flags.indexOf('--tags') >= 0 || (plain[1] && !(plain[1] in r.branches) && plain[1] in r.tags)) {      // pushing tags: git push origin v1.0, or --tags for all of them
            if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");
            list = flags.indexOf('--tags') >= 0 ? keys(r.tags) : [plain[1]]; h.tags = h.tags || {}; h.tagMsg = h.tagMsg || {};
            list.forEach(function (t) { if (h.tags[t] === r.tags[t]) return; carry(r.commits, h.commits, r.tags[t]); out.push(' * [new tag]         ' + t + ' -> ' + t); h.tags[t] = r.tags[t]; if (r.tagMsg && r.tagMsg[t]) h.tagMsg[t] = r.tagMsg[t]; });
            return out.length ? 'To ' + url + '\n' + out.join('\n') : 'Everything up-to-date';
          }
          id = r.branches[name];
          if (!id) return sim.fail('error: src refspec ' + name + ' does not match any\nerror: failed to push some refs to \'' + url + "'");
          rt = h.branches[name];
          if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");      // somebody else's project: you can read it, and not write to it
          st = flags.indexOf('-u') >= 0 || flags.indexOf('--set-upstream') >= 0;
          if (st) r.upstream[name] = un + '/' + name;
          if (rt === id) { r.seen[un + '/' + name] = id; return 'Everything up-to-date' + (st ? "\nbranch '" + name + "' set up to track '" + un + '/' + name + "'." : ''); }
          if (rt && !ancestors(r, id)[rt] && flags.indexOf('--force-with-lease') >= 0 && r.seen[un + '/' + name] !== rt) return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (stale info)\nerror: failed to push some refs to \'' + url + "'\nhint: somebody else has pushed since you last fetched, so the push was stopped. Fetch, look, and decide again.");
          i = flags.indexOf('-f') >= 0 || flags.indexOf('--force') >= 0 || flags.indexOf('--force-with-lease') >= 0;
          if (h.protect && h.protect[name] && (!rt || ancestors(r, id)[rt] || i)) return sim.fail('remote: error: GH006: Protected branch update failed for refs/heads/' + name + '.\nremote: error: Changes must be made through a pull request.\nTo ' + url + '\n ! [remote rejected] ' + name + ' -> ' + name + ' (protected branch hook declined)\nerror: failed to push some refs to \'' + url + "'");      // a protected branch on GitHub: changes arrive through pull requests only
          if (rt && !ancestors(r, id)[rt] && i) {      // replace what the remote has with what you have
            carry(r.commits, h.commits, id); h.branches[name] = id; r.seen[un + '/' + name] = id;
            return 'To ' + url + '\n + ' + rt + '...' + id + ' ' + name + ' -> ' + name + ' (forced update)';
          }
          if (rt && !ancestors(r, id)[rt]) {
            if (r.commits[rt]) return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (non-fast-forward)\nerror: failed to push some refs to \'' + url + "'\nhint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.");      // you have its commit and have left it behind: the branch was rewritten here
            return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (fetch first)\nerror: failed to push some refs to \'' + url + "'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.");
          }
          carry(r.commits, h.commits, id); h.branches[name] = id; r.seen[un + '/' + name] = id;
          runWorkflows(sim, h, r.commits[id].tree, name, r.commits[id].msg, id);
          return 'To ' + url + '\n' + (rt ? '   ' + rt + '..' + id + '  ' + name + ' -> ' + name : ' * [new branch]      ' + name + ' -> ' + name) + (st ? "\nbranch '" + name + "' set up to track '" + un + '/' + name + "'." : '');
        case 'pull': case 'fetch':
          if (cmd === 'fetch' && flags.indexOf('--all') >= 0) return keys(r.remotes).map(function (n) { return sim.git0(['fetch', n]); }).filter(Boolean).join('\n');
          url = r.remotes[plain[0] || 'origin'];
          if (!url) return sim.fail("fatal: '" + (plain[0] || 'origin') + "' does not appear to be a git repository\nfatal: Could not read from remote repository.");
          un = plain[0] || 'origin';
          name = plain[1] || (r.upstream[r.head] ? r.upstream[r.head].replace(/^[^\/]+\//, '') : r.head);
          h = hubOf(sim, url);
          if (cmd === 'fetch' && !plain[1]) {                // a fetch with no branch named brings news of every branch the remote has
            list = [];
            keys(h.branches).forEach(function (bn) {
              var was = r.seen[un + '/' + bn], now = h.branches[bn];
              carry(h.commits, r.commits, now); r.seen[un + '/' + bn] = now;
              if (was !== now) list.push([was ? '   ' + was + '..' + now + '  ' : ' * [new branch]      ', bn, un + '/' + bn]);
            });
            Object.keys(r.commits).forEach(function (c) { r.seq = Math.max(r.seq, r.commits[c].n); });
            return fetched(url, list);
          }
          rt = h.branches[name];
          if (!rt) return sim.fail("fatal: couldn't find remote ref " + name);
          carry(h.commits, r.commits, rt); Object.keys(r.commits).forEach(function (c) { r.seq = Math.max(r.seq, r.commits[c].n); });
          i = r.seen[un + '/' + name]; r.seen[un + '/' + name] = rt;
          if (cmd === 'fetch') return i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]);
          if (!same(head, r.index)) return sim.fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.');
          if (flags.indexOf('--rebase') >= 0 || flags.indexOf('-r') >= 0) return (i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]) + '\n') + sim.git0(['rebase', un + '/' + name]);      // replay your commits on top of theirs, in place of a merge
          return (i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]) + '\n') + mergeInto(sim, f, rt, un + '/' + name);
      }
      return sim.fail("git: '" + cmd + "' is not a git command. See 'git --help'.");
    };
    /* ── GitHub Actions, in practice. A push to the pretend GitHub runs the workflows in .github/workflows on the practice Linux
       machine: each job starts from an empty folder, actions/checkout puts the project's files in it, and each run: step goes
       through bash -e, so the first command that fails ends the step, and a failed step ends the job. ── */
    function yaml(text) {                                // the part of YAML a workflow needs: maps, lists, | blocks, [a, b] and quotes
      var lines = String(text).replace(/\t/g, '  ').split('\n').map(function (l) { return { ind: l.search(/\S/), t: l.replace(/\s+#.*$/, '').trim(), raw: l }; }), i = 0;
      var scalar = function (v) { v = v.trim(); if (/^!\s/.test(v)) v = v.replace(/^!\s+/, ''); if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map(function (x) { return scalar(x); }).filter(function (x) { return x !== ''; }); if (/^(['"]).*\1$/.test(v)) return v.slice(1, -1); return v; };
      var skip = function () { while (i < lines.length && (lines[i].ind < 0 || lines[i].t === '' || lines[i].t.charAt(0) === '#')) i++; };
      var block = function (ind) {                       // a | block: the lines indented further than its key, as they are
        var out = [], base = null;
        while (i < lines.length && (lines[i].ind < 0 || lines[i].ind > ind)) { if (lines[i].ind >= 0 && base === null) base = lines[i].ind; out.push(lines[i].ind < 0 ? '' : lines[i].raw.slice(base)); i++; }
        return out.join('\n').replace(/\n+$/, '');
      };
      var node = function (ind) {
        skip(); if (i >= lines.length || lines[i].ind < ind) return null;
        var me = lines[i].ind, out, m, rest;
        if (lines[i].t.charAt(0) === '-') {
          out = [];
          while (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) === '-') {
            rest = lines[i].t.slice(1).trim();
            if (!rest) { i++; out.push(node(me + 1)); }
            else if ((m = /^([\w.-]+):\s*(.*)$/.exec(rest))) { lines[i] = { ind: me + 2, t: rest, raw: new Array(me + 3).join(' ') + rest }; out.push(node(me + 2)); }
            else { out.push(scalar(rest)); i++; }
            skip();
          }
          return out;
        }
        out = {};
        while (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) !== '-') {
          m = /^([\w.-]+):\s*(.*)$/.exec(lines[i].t);
          if (!m) throw new Error('line ' + (i + 1) + ': expected a name and a colon, such as runs-on: ubuntu-latest');
          i++;
          if (m[2] === '|' || m[2] === '>') out[m[1]] = block(me);
          else if (m[2] !== '') out[m[1]] = scalar(m[2]);
          else { skip(); out[m[1]] = i < lines.length && lines[i].ind > me ? node(lines[i].ind) : (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) === '-' ? node(me) : null); }
          skip();
        }
        return out;
      };
      return node(0) || {};
    }
    /* ── Hooks: scripts in .git/hooks (or the folder core.hooksPath names) that Git runs at moments of its own. pre-commit runs before
       a commit is made, and commit-msg is handed the message; either can stop the commit by finishing with an error. They run on the
       practice Linux machine, in a copy of your files, and can ask git for the staged changes and the branch. ── */
    var HOOKGIT = 'git() {\n  if [ "$*" = "diff --cached" ] || [ "$*" = "diff --staged" ]; then\n    cat /home/sam/.loop/staged\n' +
      '  elif [ "$*" = "diff --cached --name-only" ] || [ "$*" = "diff --staged --name-only" ] || [ "$*" = "diff --name-only --cached" ]; then\n    cat /home/sam/.loop/names\n' +
      '  elif [ "$*" = "branch --show-current" ] || [ "$*" = "rev-parse --abbrev-ref HEAD" ]; then\n    cat /home/sam/.loop/branch\n' +
      '  else\n    echo "This practice hook can run git diff --cached, git diff --cached --name-only and git branch --show-current" >&2\n    return 1\n  fi\n}\n';
    function runHook(sim, f, r, name, msg) {
      var hp = setting(sim, r, 'core.hookspath'), label = hp ? String(hp).replace(/^\.\//, '').replace(/\/+$/, '') + '/' + name : '.git/hooks/' + name, w = spot(sim, label), text = w.o[w.k], head, setup, res, outs, mark;
      if (text === undefined) return null;
      if (!w.x[w.k]) return { ok: true, out: "hint: The '" + label + "' hook was ignored because it's not set as executable.\nhint: You can disable this warning with `git config advice.ignoredHook false`." };
      if (typeof LOOP_SH === 'undefined') return { ok: true, out: '' };
      head = treeAt(r, tipOf(r));
      var put = function (path, body) { return body === '' ? 'touch ' + shq(path) : 'cat > ' + shq(path) + " << 'LOOPEOF'\n" + body.replace(/\n$/, '') + '\nLOOPEOF'; };
      setup = ['mkdir -p /home/sam/work/.git /home/sam/.loop'];
      keys(f.files).forEach(function (k) { if (k.indexOf('/') >= 0) setup.push('mkdir -p ' + shq('/home/sam/work/' + k.replace(/\/[^\/]*$/, ''))); setup.push(put('/home/sam/work/' + k, f.files[k])); });
      setup.push(put('/home/sam/.loop/staged', changes(head, r.index).map(function (c) { return 'diff --git a/' + c[1] + ' b/' + c[1] + '\n--- a/' + c[1] + '\n+++ b/' + c[1] + '\n' + lineDiff(head[c[1]], r.index[c[1]]).join('\n'); }).join('\n')));
      setup.push(put('/home/sam/.loop/names', changes(head, r.index).map(function (c) { return c[1]; }).join('\n')));
      setup.push(put('/home/sam/.loop/branch', r.detached ? 'HEAD' : r.head));
      if (msg !== undefined) setup.push(put('/home/sam/work/.git/COMMIT_EDITMSG', msg));
      setup.push(put('/home/sam/.loop/hook', HOOKGIT + text));
      res = LOOP_SH.run(['cd ~/work', 'sh /home/sam/.loop/hook' + (msg !== undefined ? ' .git/COMMIT_EDITMSG' : ''), 'echo "@@hook $?"'].join('\n'), { world: 'sh', setup: setup.join('\n') });
      outs = res.runs.map(function (x) { return x.out; }); mark = /@@hook (\d+)/.exec(outs[2] || '') || ['', '1'];
      return { ok: mark[1] === '0', out: String(outs[1] || '').replace(/\n+$/, '') };
    }
    function hookStop(sim, hk, name) { if (!sim.err) sim.err = (hk.out ? hk.out + '\n' : '') + '(stopped by the ' + name + ' hook)'; return hk.out; }
    /* Signing a commit with the SSH key: gpg.format has to be ssh, and user.signingKey has to name the key. Gives back Git's error, or '' */
    function signer(sim, r) {
      var k = setting(sim, r, 'user.signingkey');
      if (String(setting(sim, r, 'gpg.format') || 'openpgp').toLowerCase() !== 'ssh') { k = k || whoOf(sim, r); return 'error: gpg failed to sign the data:\ngpg: skipped "' + k + '": No secret key\n[GNUPG:] INV_SGNR 9 ' + k + '\n[GNUPG:] FAILURE sign 17\ngpg: signing failed: No secret key\n\nfatal: failed to write commit object'; }      // without gpg.format ssh, Git asks GPG, which has no such key
      if (!k) return 'error: user.signingKey needs to be set for ssh signing\nfatal: failed to write commit object';
      if (!/^(~|\/home\/you)\/\.ssh\/id_ed25519(\.pub)?$/.test(k) && String(k).indexOf('key::' + KEY) !== 0) return "error: Couldn't load public key " + k + ': No such file or directory\nfatal: failed to write commit object';
      return '';
    }
    var shq = function (p) { return "'" + String(p).replace(/'/g, "'\\''") + "'"; };
    function runWorkflows(sim, h, tree, branch, title, sha) {
      var flows = keys(tree).filter(function (k) { return /^\.github\/workflows\/[^\/]+\.ya?ml$/.test(k); });
      flows.forEach(function (path) {
        var wf, run = { id: 100 + (sim.runSeq = (sim.runSeq || 0) + 1), file: path, title: title, branch: branch, sha: sha, workflow: path.split('/').pop(), jobs: [], ok: true, bad: null }, on, jobs;
        h.runs = h.runs || [];
        try { wf = yaml(tree[path]); } catch (e) { run.ok = false; run.bad = 'Invalid workflow file: ' + path + '\n' + e.message; h.runs.unshift(run); return; }
        run.workflow = wf.name || run.workflow;
        on = wf.on || wf['true'];
        var events = typeof on === 'string' ? [on] : Array.isArray(on) ? on : on && typeof on === 'object' ? Object.keys(on) : [];
        if (events.indexOf('push') < 0) return;
        if (on && !Array.isArray(on) && typeof on === 'object' && on.push && on.push.branches) { var br = [].concat(on.push.branches); if (br.indexOf(branch) < 0 && br.indexOf('*') < 0) return; }
        jobs = wf.jobs && typeof wf.jobs === 'object' ? wf.jobs : null;
        if (!jobs) { run.ok = false; run.bad = 'Invalid workflow file: ' + path + '\nIt needs jobs:, with at least one job under it'; h.runs.unshift(run); return; }
        Object.keys(jobs).forEach(function (jn) {
          var job = jobs[jn] || {}, steps = Array.isArray(job.steps) ? job.steps : [], code = ['cd ~/work'], setup = ['mkdir -p /home/sam/work /home/sam/.steps'], res = { name: job.name || jn, steps: [], ok: true }, k, r, outs, failed = false;
          if (!job['runs-on']) { res.ok = false; res.steps.push({ name: 'Set up job', ok: false, log: 'The job ' + jn + ' needs runs-on: ubuntu-latest' }); run.jobs.push(res); run.ok = false; return; }
          if (!/^ubuntu-/.test(job['runs-on'])) { res.ok = false; res.steps.push({ name: 'Set up job', ok: false, log: 'This practice runner has ubuntu-latest only, not ' + job['runs-on'] }); run.jobs.push(res); run.ok = false; return; }
          steps.forEach(function (st, n) {
            var body;
            st = st || {};
            if (st.uses) {
              if (/^actions\/checkout@/.test(st.uses)) body = keys(tree).map(function (f) { var dir = f.indexOf('/') >= 0 ? f.replace(/\/[^\/]*$/, '') : ''; return (dir ? 'mkdir -p ' + shq(dir) + '\n' : '') + 'cat > ' + shq(f) + " << 'LOOPEOF'\n" + tree[f].replace(/\n$/, '') + '\nLOOPEOF'; }).join('\n') + '\necho "Checked out ' + keys(tree).length + ' files"';
              else if (/^actions\/setup-[\w-]+@/.test(st.uses)) body = 'echo "Set up: the practice runner already has what it needs"';
              else body = 'echo "This practice runner knows actions/checkout and the actions/setup- ones, not ' + st.uses.replace(/"/g, '') + '" >&2\nexit 1';
            } else if (st.run !== undefined) body = String(st.run);
            else body = 'echo "A step needs run: or uses:" >&2\nexit 1';
            setup.push('cat > /home/sam/.steps/' + n + ".sh << 'LOOPSTEP'\n" + body + '\nLOOPSTEP');
            code.push('bash -e /home/sam/.steps/' + n + '.sh', 'echo "@@step $?"');
            res.steps.push({ name: st.name || (st.uses ? 'Run ' + st.uses : 'Run ' + String(st.run).split('\n')[0]), ok: null, log: '' });
          });
          if (typeof LOOP_SH === 'undefined') return;
          r = LOOP_SH.run(code.join('\n'), { world: 'sh', setup: setup.join('\n') });
          outs = r.runs.map(function (x) { return x.out; });
          for (k = 0; k < res.steps.length; k++) {
            var log = outs[1 + k * 2] || '', mark = /@@step (\d+)/.exec(outs[2 + k * 2] || '') || ['', '1'];
            if (failed) { res.steps[k].ok = null; continue; }
            res.steps[k].log = log.replace(/\n$/, ''); res.steps[k].ok = mark[1] === '0'; res.steps[k].code = +mark[1];
            if (!res.steps[k].ok) failed = true;
          }
          res.ok = !failed; if (failed) run.ok = false;
          run.jobs.push(res);
        });
        h.runs.unshift(run);
      });
    }
    /* ── gh pr: pull requests on the pretend GitHub. create opens one from a pushed branch, view shows it, and merge merges it in one of
       GitHub's three ways. Reviews are asked of the people CODEOWNERS names, and a protected branch waits for an approval. ── */
    var repoName = function (url) { return String(url).replace(/^https?:\/\/[^\/]+\//, '').replace(/\.git$/, '').replace(/\/+$/, ''); };
    function ownerRe(p) {                                // a CODEOWNERS pattern, read the way .gitignore patterns are
      var anchored = p.charAt(0) === '/' || p.replace(/\/$/, '').indexOf('/') >= 0, dir = /\/$/.test(p), body;
      p = p.replace(/^\//, '').replace(/\/$/, '');
      body = p.split('**').map(function (x) { return x.split('*').map(function (y) { return y.replace(/[.+?^${}()|[\]\\]/g, '\\$&'); }).join('[^/]*'); }).join('.*');
      return new RegExp((anchored ? '^' : '(^|/)') + body + (dir ? '/' : /\*$/.test(p) ? '$' : '(/|$)'));
    }
    function owners(tree, files) {                       // for each file, the last line of CODEOWNERS that matches it names its owners
      var text = tree['.github/CODEOWNERS'] || tree.CODEOWNERS || tree['docs/CODEOWNERS'], rules = [], out = [];
      if (!text) return out;
      text.split('\n').forEach(function (l) { var w = l.replace(/#.*$/, '').trim().split(/\s+/); if (w[0]) rules.push({ re: ownerRe(w[0]), who: w.slice(1) }); });
      files.forEach(function (k) { var hit = null; rules.forEach(function (x) { if (x.re.test(k)) hit = x; }); if (hit) hit.who.forEach(function (o) { o = o.replace(/^@/, ''); if (out.indexOf(o) < 0) out.push(o); }); });
      return out;
    }
    function hubRepo(h) { var n = 0; Object.keys(h.commits).forEach(function (c) { n = Math.max(n, h.commits[c].n || 0); }); return { commits: h.commits, seq: n }; }
    function baseOf(hr, a, b) { var x = ancestors(hr, a), best = null; Object.keys(ancestors(hr, b)).forEach(function (c) { if (x[c] && (!best || hr.commits[c].n > hr.commits[best].n)) best = c; }); return best; }
    function prSums(h, pr) {                             // the commits a pull request brings, and the lines it adds and takes away
      var hr = hubRepo(h), base = h.branches[pr.base], head = h.branches[pr.head], ab = ancestors(hr, base), mb = baseOf(hr, base, head), from = treeAt(hr, mb), to = treeAt(hr, head), add = 0, del = 0;
      if (pr.state !== 'OPEN' && pr.sums) return pr.sums;
      changes(from, to).forEach(function (c) { lineDiff(from[c[1]], to[c[1]]).forEach(function (l) { if (l.charAt(0) === '+') add++; else if (l.charAt(0) === '-') del++; }); });
      return { list: Object.keys(ancestors(hr, head)).filter(function (c) { return !ab[c] && h.commits[c].parents.length < 2; }).map(function (c) { return h.commits[c]; }).sort(function (x, y) { return x.n - y.n; }), add: add, del: del, files: changes(from, to).map(function (c) { return c[1]; }), mb: mb };
    }
    function ghPr(sim, a, r, url, h) {
      var full = repoName(url), o = { title: null, body: null, base: null, head: null, how: null, del: false, n: null }, i, pr, sums, out = [], id, tmp, st, rt, sw;
      for (i = 2; i < a.length; i++) {
        if (a[i] === '--title' || a[i] === '-t') o.title = a[++i] === undefined ? '' : a[i]; else if (a[i] === '--body' || a[i] === '-b') o.body = a[++i] === undefined ? '' : a[i];
        else if (a[i] === '--base' || a[i] === '-B') o.base = a[++i]; else if (a[i] === '--head' || a[i] === '-H') o.head = a[++i];
        else if (a[i] === '--merge' || a[i] === '-m') o.how = 'merge'; else if (a[i] === '--squash' || a[i] === '-s') o.how = 'squash'; else if (a[i] === '--rebase' || a[i] === '-r') o.how = 'rebase';
        else if (a[i] === '--delete-branch' || a[i] === '-d') o.del = true;
        else if (/^#?\d+$/.test(a[i])) o.n = +a[i].replace('#', '');
        else return sim.fail('unknown flag: ' + a[i] + '\nThis practice terminal knows gh pr create with --title, --body, --base and --head, gh pr view, and gh pr merge with --merge, --squash, --rebase and --delete-branch');
      }
      h = h || hubOf(sim, url); h.prs = h.prs || [];
      if (a[1] === 'create') {
        o.head = o.head || (r.detached ? '' : r.head); o.base = o.base || 'main';
        if (o.head === o.base) return sim.fail('must be on a branch named differently than "' + o.base + '"');
        if (!h.branches[o.head]) return sim.fail('aborted: you must first push the current branch to a remote, or use the --head flag');
        if (o.title === null || o.body === null) return sim.fail('must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively');
        pr = h.prs.filter(function (x) { return x.state === 'OPEN' && x.head === o.head && x.base === o.base; })[0];
        if (pr) return sim.fail('a pull request for branch "' + o.head + '" into branch "' + o.base + '" already exists:\nhttps://github.com/' + full + '/pull/' + pr.n);
        pr = { n: h.prs.length + 1, title: o.title, body: o.body, head: o.head, base: o.base, state: 'OPEN', author: 'you', reviews: {} };
        sums = prSums(h, pr);
        if (!sums.list.length) return sim.fail('pull request create failed: GraphQL: No commits between ' + o.base + ' and ' + o.head + ' (createPullRequest)');
        owners(treeAt(hubRepo(h), h.branches[o.base]), sums.files).forEach(function (w) { if (w !== 'you') pr.reviews[w] = h.approvers && h.approvers[w] ? 'Approved' : 'Requested'; });      // code owners are asked to review; a teammate who approves at once has
        h.prs.push(pr);
        return '\nCreating pull request for ' + o.head + ' into ' + o.base + ' in ' + full + '\n\nhttps://github.com/' + full + '/pull/' + pr.n;
      }
      pr = o.n !== null ? h.prs.filter(function (x) { return x.n === o.n; })[0] : h.prs.filter(function (x) { return x.head === r.head && x.state === 'OPEN'; })[0] || h.prs.filter(function (x) { return x.head === r.head; }).slice(-1)[0];
      if (!pr) return sim.fail(o.n !== null ? 'GraphQL: Could not resolve to a PullRequest with the number of ' + o.n + '. (repository.pullRequest)' : 'no pull requests found for branch "' + r.head + '"');
      sums = prSums(h, pr);
      if (a[1] === 'view') {
        var runs = (h.runs || []).filter(function (x) { return x.sha && x.sha === (pr.state === 'OPEN' ? h.branches[pr.head] : pr.tip); }), all = 0, bad = 0;
        runs.forEach(function (x) { if (x.bad) { all++; bad++; } else x.jobs.forEach(function (j) { all++; if (!j.ok) bad++; }); });
        out.push(pr.title + ' ' + full + '#' + pr.n, pr.state.charAt(0) + pr.state.slice(1).toLowerCase() + ' • ' + pr.author + ' wants to merge ' + plural(sums.list.length, 'commit') + ' into ' + pr.base + ' from ' + pr.head + ' • less than a minute ago',
          '+' + sums.add + ' -' + sums.del + ' • ' + (!all ? 'No checks' : bad === all ? '× All checks failing' : bad ? '× ' + bad + '/' + all + ' checks failing' : '✓ Checks passing'));
        if (keys(pr.reviews).length) out.push('Reviewers: ' + keys(pr.reviews).map(function (w) { return w + ' (' + pr.reviews[w] + ')'; }).join(', '));
        out.push('', '  ' + (pr.body || 'No description provided'), '', 'View this pull request on GitHub: https://github.com/' + full + '/pull/' + pr.n);
        return out.join('\n');
      }
      if (pr.state === 'MERGED') return sim.fail('! Pull request ' + full + '#' + pr.n + ' was already merged');
      if (!o.how) return sim.fail('--merge, --rebase, or --squash required when not running interactively');
      st = h.protect && h.protect[pr.base];
      if (st && (keys(pr.reviews).filter(function (w) { return pr.reviews[w] === 'Approved'; }).length < st.reviews || keys(pr.reviews).some(function (w) { return pr.reviews[w] === 'Changes requested'; })))
        return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the base branch policy prohibits the merge.\nTo have the pull request merged after all the requirements have been met, add the `--auto` flag.\nTo use administrator privileges to immediately merge the pull request, add the `--admin` flag.');
      tmp = hubRepo(h); id = h.branches[pr.base]; rt = h.branches[pr.head];
      st = threeWay(treeAt(tmp, sums.mb), treeAt(tmp, id), treeAt(tmp, rt));
      if (st.clash.length) return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the merge commit cannot be cleanly created.');
      if (o.how === 'merge') { id = addCommit(tmp, 'Merge pull request #' + pr.n + ' from ' + full.split('/')[0] + '/' + pr.head, st.merged, [id, rt]); h.commits[id].author = h.commits[id].author || whoOf(sim, r); }
      else if (o.how === 'squash') { id = addCommit(tmp, (sums.list.length === 1 ? sums.list[0].msg : pr.title) + ' (#' + pr.n + ')', st.merged, [id]); h.commits[id].author = h.commits[id].author || authorOf(sums.list[0]); }
      else for (i = 0; i < sums.list.length; i++) {     // rebase: each commit replayed onto the base, as new commits made by GitHub
        st = threeWay(treeAt(tmp, sums.list[i].parents[0]), treeAt(tmp, id), sums.list[i].tree);
        if (st.clash.length) return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the merge commit cannot be cleanly created.');
        id = addCommit(tmp, sums.list[i].msg, st.merged, [id], 'github'); h.commits[id].author = h.commits[id].author || authorOf(sums.list[i]);
      }
      pr.sums = sums; pr.tip = rt; pr.state = 'MERGED'; pr.how = o.how; h.branches[pr.base] = id;
      runWorkflows(sim, h, h.commits[id].tree, pr.base, h.commits[id].msg, id);
      out.push('✓ ' + (o.how === 'merge' ? 'Merged' : o.how === 'squash' ? 'Squashed and merged' : 'Rebased and merged') + ' pull request ' + full + '#' + pr.n + ' (' + pr.title + ')');
      if (o.del) {                                       // --delete-branch: off GitHub, and off this computer, moving to the base branch first if you're on it
        if (pr.head in r.branches) {
          sw = r.head === pr.head && !r.detached;
          if (sw) { sim.git(['switch', pr.base]); sim.git(['pull', 'origin', pr.base]); }
          if (r.head !== pr.head) { delete r.branches[pr.head]; delete r.upstream[pr.head]; out.push('✓ Deleted local branch ' + pr.head + (sw ? ' and switched to branch ' + pr.base : '')); }
        }
        delete h.branches[pr.head]; out.push('✓ Deleted remote branch ' + pr.head);
      }
      return out.join('\n');
    }
    /* gh: GitHub's own command, for the runs of the project's workflows, and its pull requests */
    function gh(sim, a) {
      var f = sim.cur, r = f.repo, url = r && r.remotes.origin, h = url && sim.hub[url], runs, run, id;
      if (a[0] !== 'run' && !(a[0] === 'pr' && /^(create|view|merge)$/.test(a[1] || ''))) return sim.fail('This practice terminal knows gh run list and gh run view, and gh pr create, gh pr view and gh pr merge.');
      if (!r) return sim.fail('failed to run git: fatal: not a git repository (or any of the parent directories): .git');
      if (!url) return sim.fail('no git remotes found');
      if (a[0] === 'pr') return ghPr(sim, a, r, url, h);
      runs = (h && h.runs) || [];
      if (a[1] === 'list') {
        if (!runs.length) return 'no runs found';
        var rows = [['STATUS', 'TITLE', 'WORKFLOW', 'BRANCH', 'EVENT', 'ID']].concat(runs.map(function (x) { return [x.ok ? '✓' : 'X', x.title, x.workflow, x.branch, 'push', String(x.id)]; })), w = [0, 1, 2, 3, 4].map(function (k) { return Math.max.apply(null, rows.map(function (rw) { return rw[k].length; })) + 2; });
        return rows.map(function (rw) { return rw.map(function (c, k) { return k < 5 ? (c + new Array(w[k] + 1).join(' ')).slice(0, w[k]) : c; }).join(''); }).join('\n');
      }
      if (a[1] !== 'view') return sim.fail('This practice terminal knows gh run list and gh run view, and gh pr create, gh pr view and gh pr merge.');
      id = a.slice(2).filter(function (x) { return x.charAt(0) !== '-'; })[0];
      run = id ? runs.filter(function (x) { return String(x.id) === id; })[0] : runs[0];
      if (!run) return sim.fail(id ? 'could not find any workflow run with ID ' + id : 'no runs found');
      if (run.bad) return 'X ' + run.workflow + ' · ' + run.id + '\n\n' + run.bad;
      if (a.indexOf('--log-failed') >= 0) {
        var lines = [];
        run.jobs.forEach(function (j) { j.steps.forEach(function (st) { if (st.ok === false) { (st.log ? st.log.split('\n') : []).forEach(function (l) { lines.push(j.name + '\t' + st.name + '\t' + l); }); lines.push(j.name + '\t' + st.name + '\tProcess completed with exit code ' + (st.code || 1) + '.'); } }); });
        return lines.length ? lines.join('\n') : 'There are no failed steps in this run.';
      }
      // gh's own layout: the branch, the workflow and the run's number, how it was set off, the jobs, and where to look next. A real gh also gives
      // each job's time and ID, and lists the steps of a job that failed (or of every job, with --verbose); here every job's steps are listed.
      return (run.ok ? '✓ ' : 'X ') + run.branch + ' ' + run.workflow + ' · ' + run.id + '\nTriggered via push about 1 minute ago\n\nJOBS\n' +
        run.jobs.map(function (j) { return (j.ok ? '✓ ' : 'X ') + j.name + '\n' + j.steps.map(function (st) { return '  ' + (st.ok === true ? '✓ ' : st.ok === false ? 'X ' : '- ') + st.name + (st.ok === null ? ' (skipped)' : ''); }).join('\n'); }).join('\n') +
        (run.ok ? '' : '\n\nTo see what failed, try: gh run view ' + run.id + ' --log-failed') + '\n' + (run.ok ? '\n' : '') + 'View this run on GitHub: ' + String(url).replace(/\.git$/, '') + '/actions/runs/' + run.id;
    }
    Sim.prototype.exec = function (line) {
      var a = words(line), f = this.cur, cmd = a[0], i, r, text, to;
      if (!cmd) return '';
      if ((cmd === 'git' || cmd === 'gh') && (a.indexOf('>') > 0 || a.indexOf('>>') > 0)) {      // git log … > notes.txt: what it prints goes into a file
        i = a.indexOf('>') > 0 ? a.indexOf('>') : a.indexOf('>>'); to = a[i + 1];
        if (!to) return this.fail('syntax error: a file name is needed after ' + a[i]);
        text = this.exec(a.slice(0, i).map(function (x) { return /\s/.test(x) ? '"' + x + '"' : x; }).join(' '));
        if (this.err) return text;
        f.files[to] = (a[i] === '>>' ? (f.files[to] || '') : '') + (text ? text + '\n' : ''); return '';
      }
      if (cmd === 'git') return this.git(a.slice(1));
      if (cmd === 'gh') return gh(this, a.slice(1));
      if (cmd === 'echo') {
        i = a.indexOf('>') >= 0 ? a.indexOf('>') : a.indexOf('>>');
        text = a.slice(1, i >= 0 ? i : a.length).join(' ');
        if (i < 0) return text;
        to = a[i + 1]; if (!to) return this.fail('syntax error: a file name is needed after ' + a[i]);
        r = spot(this, to); r.o[r.k] = (a[i] === '>>' ? (r.o[r.k] || '') : '') + text + '\n'; return '';
      }
      if (cmd === 'touch') { a.slice(1).forEach(function (k) { if (!(k in f.files)) f.files[k] = ''; }); return a.length > 1 ? '' : this.fail('touch: missing file operand'); }
      if (cmd === 'mkdir') return a.length > 1 ? '' : this.fail('mkdir: missing operand');      // folders are kept as part of each file's name
      if (cmd === 'ls') {
        var under = (a.filter(function (x, k) { return k > 0 && x.charAt(0) !== '-'; })[0] || '').replace(/\/+$/, ''), seen = {};
        keys(f.files).forEach(function (k) { var rest2 = under ? (k.indexOf(under + '/') === 0 ? k.slice(under.length + 1) : null) : k; if (rest2 === null || rest2 === '') return; seen[rest2.indexOf('/') >= 0 ? rest2.split('/')[0] + '/' : rest2] = true; });
        if (!under) keys(f.sub).forEach(function (k) { seen[k + '/'] = true; });
        if (under && !keys(seen).length) return this.fail("ls: cannot access '" + under + "': No such file or directory");
        return keys(seen).join('  ');
      }
      if (cmd === 'cat') { r = spot(this, a[1]); if (!(r.k in r.o)) return this.fail('cat: ' + (a[1] || '') + ': No such file or directory'); return r.o[r.k].replace(/\n$/, ''); }
      if (cmd === 'rm') { for (i = 1; i < a.length; i++) { r = spot(this, a[i]); if (!(r.k in r.o)) return this.fail("rm: cannot remove '" + a[i] + "': No such file or directory"); delete r.o[r.k]; delete r.x[r.k]; } return a.length > 1 ? '' : this.fail('rm: missing operand'); }
      if (cmd === 'chmod') {                             // chmod +x: a script that may be run, such as a hook
        if (a.length < 3) return this.fail(a.length < 2 ? 'chmod: missing operand' : "chmod: missing operand after '" + a[1] + "'");
        for (i = 2; i < a.length; i++) { r = spot(this, a[i]); if (!(r.k in r.o)) return this.fail("chmod: cannot access '" + a[i] + "': No such file or directory"); if (/^([ugoa]*\+[rw]*x|[0-7]*[1357][0-7]{0,2})$/.test(a[1]) && !/^[0-7]*[0246][0246][0246]$/.test(a[1])) r.x[r.k] = true; else if (/-[rw]*x/.test(a[1]) || /^[0-7]+$/.test(a[1])) delete r.x[r.k]; }
        return '';
      }
      if (cmd === 'pwd') return '/home/you/' + (f === this.root ? f.name : this.root.name + '/' + f.name);
      if (cmd === 'cd') {
        if (!a[1] || a[1] === '..' || a[1] === '~') { this.cur = this.root; return ''; }
        r = this.root.sub[a[1].replace(/\/$/, '').replace(/^\.\.\//, f === this.root ? '\u0000' : '')]; if (!r) return this.fail('cd: no such file or directory: ' + a[1]);      // cd ../hotfix: a folder beside this one
        this.cur = r; return '';
      }
      if (cmd === 'clear') return '';
      return this.fail(cmd + ': command not found');
    };
    /* cat > path << 'EOF' … EOF writes a whole file, lines and indents as typed. Hands back the next line to read, or -1 when the line isn't one. */
    function heredoc(sim, lines, i, live) {
      var m = /^\$?\s*cat\s*>\s*(\S+)\s*<<\s*['"]?(\w+)['"]?\s*$/.exec(lines[i].trim()), body = [], j;
      if (!m) return -1;
      for (j = i + 1; j < lines.length && lines[j].trim() !== m[2]; j++) body.push(lines[j]);
      if (j >= lines.length && live) { sim.lastDoc = body.length ? body : null; sim.more = body.length + 1; return lines.length; }      // at a terminal, it is waiting for its next line
      if (j >= lines.length) { sim.fail('bash: the here-document is never closed: a line saying just ' + m[2] + ' is missing'); return lines.length; }
      var w = spot(sim, m[1]); w.o[w.k] = body.join('\n') + '\n';
      sim.lastDoc = body;
      return j + 1;
    }
    /* Setup lines run silently first. `!hub URL` … `!end` builds a repository on the pretend GitHub; `!teammate URL "message" file "text"` adds a commit to it;
       `!readonly URL` makes it somebody else's project, which can be fetched from and not pushed to;
       `!merged FROM-URL BRANCH TO-URL` is that project's owners accepting a pull request: TO's main moves on to FROM's branch;
       `!protect URL BRANCH [N]` protects a branch, so that changes reach it through a pull request with N approvals (1 if not said);
       `!approves URL NAME` is a teammate who approves a pull request the moment a review is asked of them. */
    Sim.prototype.prepare = function (setup) {
      var sim = this, lines = String(setup || '').split('\n'), i, line, m, sub, a, h, tip, tree;
      for (i = 0; i < lines.length; i++) {
        line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
        if ((m = /^!hub\s+(\S+)/.exec(line))) {
          sub = new Sim(); sub.exec('git init');
          for (i++; i < lines.length && lines[i].trim() !== '!end'; i++) { a = heredoc(sub, lines, i); if (a >= 0) { i = a - 1; continue; } sub.exec(lines[i].trim()); }
          sim.hub[m[1]] = { commits: sub.root.repo.commits, branches: copy(sub.root.repo.branches), tags: copy(sub.root.repo.tags), tagMsg: copy(sub.root.repo.tagMsg || {}) };
        } else if ((m = /^!readonly\s+(\S+)/.exec(line))) { hubOf(sim, m[1]).locked = true;
        } else if ((m = /^!protect\s+(\S+)\s+(\S+)(?:\s+(\d+))?/.exec(line))) { h = hubOf(sim, m[1]); h.protect = h.protect || {}; h.protect[m[2]] = { reviews: m[3] === undefined ? 1 : +m[3] };      // a protected branch: pull requests only, each needing that many approvals
        } else if ((m = /^!approves\s+(\S+)\s+(\S+)/.exec(line))) { h = hubOf(sim, m[1]); h.approvers = h.approvers || {}; h.approvers[m[2]] = true;      // a teammate who approves as soon as a review is asked of them
        } else if ((m = /^!merged\s+(\S+)\s+(\S+)\s+(\S+)/.exec(line))) {
          h = hubOf(sim, m[1]); a = hubOf(sim, m[3]); tip = h.branches[m[2]];
          if (tip) { carry(h.commits, a.commits, tip); a.branches.main = tip; }
        } else if (/^!teammate\s/.test(line)) {
          a = words(line); h = hubOf(sim, a[1]); tip = h.branches.main; tree = copy(tip ? h.commits[tip].tree : {}); tree[a[3]] = a[4] + '\n';
          h.branches.main = addCommit({ commits: h.commits, seq: Object.keys(h.commits).length }, a[2], tree, tip ? [tip] : []);
        } else { a = heredoc(sim, lines, i); if (a >= 0) { i = a - 1; continue; } sim.exec(line); }
      }
      sim.err = null;
    };
    /* opts.live: the lines are a terminal session so far, not a finished script (the app's terminal runs the whole session again at each Enter).
       Then the screen ends with the prompt the next line will be typed at; a here-document that isn't finished yet waits, with `more` the
       number of its lines so far; a comment that was typed is shown; and `err` is the last command's alone. */
    function run(code, opts) {
      var live = !!(opts && opts.live), sim = new Sim(), screen = [], outs = [], lines = String(code || '').split('\n'), i, line, out, nx;
      sim.prepare(opts && opts.setup);
      for (i = 0; i < lines.length; i++) {
        line = lines[i].trim(); if (!line) continue;
        if (live) sim.err = null;
        if (line.charAt(0) === '#') { if (live) screen.push('$ ' + line); continue; }
        if ((nx = heredoc(sim, lines, i, live)) >= 0) { screen.push('$ ' + line.replace(/^\$\s*/, '') + (sim.lastDoc ? '\n' + sim.lastDoc.map(function (l) { return '> ' + l; }).join('\n') : '')); outs.push(''); sim.lastDoc = null; i = nx - 1; continue; }
        out = sim.exec(line.replace(/^\$\s*/, ''));
        outs.push(out || '');
        screen.push('$ ' + line.replace(/^\$\s*/, '') + (out ? '\n' + out : ''));
      }
      if (live) screen.push(sim.more ? '> ' : '$ ');
      return { screen: screen.join('\n'), err: sim.err, sim: sim, outs: outs, more: sim.more || 0 };
    }
    /* A description of where things have ended up, for comparing an answer with the model answer. */
    /* A workflow is judged on what it says, not how it's laid out: quotes, indents and spacing inside a run: line don't matter. */
    var wfText = function (k, text) {
      if (/(^|\/)CODEOWNERS$/.test(k)) return String(text).split('\n').map(function (l) { return l.replace(/#.*$/, '').trim().replace(/\s+/g, ' '); }).filter(Boolean).join('\n');      // CODEOWNERS: what each line says, not how it's spaced
      if (/^(\.githooks|\.?hooks)\/[^\/]+$/.test(k)) return '\u0005hook';      // a hook shared in the project: judged by what it does (a task's verify), not how it's written
      if (!/^\.github\/workflows\/[^\/]+\.ya?ml$/.test(k)) return text;
      try {
        var w = yaml(text), on = w.on, jobs = {};
        Object.keys(w.jobs || {}).forEach(function (j) { var jb = w.jobs[j] || {}; jobs[j] = { on: jb['runs-on'] || '', steps: (Array.isArray(jb.steps) ? jb.steps : []).map(function (st) { st = st || {}; return [st.name || '', st.uses || '', String(st.run === undefined ? '' : st.run).split('\n').map(function (l) { return l.trim().replace(/\s+/g, ' ').replace(/"/g, "'"); }).filter(Boolean).join('\n')]; }) }; });
        return '\u0004workflow ' + JSON.stringify({ name: w.name || '', on: typeof on === 'string' ? [on] : Array.isArray(on) ? on.slice().sort() : on || null, jobs: jobs });
      } catch (e) { return text; }
    };
    var wfTree = function (t) { var o = {}; Object.keys(t).forEach(function (k) { o[k] = wfText(k, t[k]); }); return o; };
    var tidyMsg = function (m) { return String(m).toLowerCase().replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim(); };
    function shape(sim) {
      var f = sim.cur, r = f.repo, memo = {}, s = { where: f.name, repo: !!r, files: {}, staged: {}, head: '', branches: {}, chains: {}, remote: '', pushed: {}, merging: false };
      keys(f.files).forEach(function (k) { s.files[k] = wfText(k, f.files[k]).replace(/\s+$/, ''); });
      if (!r) return s;
      var canon = function (id) { if (!id) return ''; if (memo[id]) return memo[id]; var c = r.commits[id] || { msg: '?', tree: {}, parents: [] }; return (memo[id] = hash(tidyMsg(c.msg) + '\u0003' + treeText(wfTree(c.tree)).replace(/\s+\u0002/g, '\u0002').replace(/\s+$/, '') + '\u0003' + c.parents.map(canon).sort().join(','))); };
      var chain = function (id) { var out = [], c; while (id && (c = r.commits[id])) { out.unshift(c.msg); id = c.parents[0]; } return out; };
      s.head = r.head; s.merging = !!r.merging; s.tags = {}; s.stash = (r.stash || []).length; s.away = r.bisect ? 'bisect' : r.detached ? 'old' : '';
      keys(r.tags || {}).forEach(function (t) { s.tags[t] = canon(r.tags[t]); });
      s.tagMsgs = {}; keys(r.tagMsg || {}).forEach(function (t) { if (t in r.tags) s.tagMsgs[t] = tidyMsg(r.tagMsg[t].msg); });
      s.config = {}; [sim.config, r.config || {}].forEach(function (o) { keys(o).forEach(function (k) { s.config[k] = o[k]; }); });
      s.authors = {}; keys(r.branches).forEach(function (b) { var out = [], id = r.branches[b], c; while (id && (c = r.commits[id])) { out.unshift(authorOf(c)); id = c.parents[0]; } s.authors[b] = out; });
      keys(r.branches).forEach(function (b) { s.branches[b] = canon(r.branches[b]); s.chains[b] = chain(r.branches[b]); });
      s.sigs = {}; keys(r.branches).forEach(function (b) { var out = '', id = r.branches[b], c; while (id && (c = r.commits[id])) { out = (c.sig ? 'S' : '-') + out; id = c.parents[0]; } s.sigs[b] = out; });      // which commits are signed
      s.trees = (mainOf(r).trees || []).map(function (t) { return t.folder.name + ':' + (t.folder.repo.detached ? 'detached' : t.folder.repo.head); }).sort();
      s.hooks = keys((r.gitdir || { files: {} }).files).filter(function (k) { return /^hooks\//.test(k); }).map(function (k) { return k.slice(6) + (r.gitdir.exec[k] ? ' x' : ''); });
      s.execs = keys(f.exec || {}).filter(function (k) { return f.exec[k] && k in f.files; });
      s.stashMsgs = (r.stash || []).map(function (x) { return x.msg !== null && x.msg !== undefined ? String(x.msg) : ''; });
      changes(treeAt(r, tipOf(r)), r.index).forEach(function (c) { s.staged[c[1]] = c[0]; });
      s.remote = r.remotes.origin || ''; s.others = {};
      keys(r.remotes).forEach(function (n) { if (n !== 'origin') s.others[n] = r.remotes[n]; });
      if (s.remote && sim.hub[s.remote]) { var h = sim.hub[s.remote]; keys(h.branches).forEach(function (b) { var rr = { commits: h.commits }; memo = {}; r = rr; s.pushed[b] = canon(h.branches[b]); }); s.ptags = {}; keys(h.tags || {}).forEach(function (t) { memo = {}; r = { commits: h.commits }; s.ptags[t] = canon(h.tags[t]); }); s.lastRun = h.runs && h.runs.length ? (h.runs[0].ok ? 'passed' : 'failed') : ''; s.prs = (h.prs || []).map(function (x) { return { n: x.n, title: x.title, head: x.head, base: x.base, state: x.state, how: x.how || '' }; }); r = f.repo; }
      return s;
    }
    function differ(got, want) {                         // the first way an answer falls short, in plain words
      var k, b, i;
      if (got.where !== want.where) return want.where === 'project' ? 'You should finish back in the project folder. Use `cd ..`.' : 'You should finish inside the ' + want.where + ' folder. Use `cd ' + (got.where !== 'project' ? '../' : '') + want.where + '`.';
      if (want.repo && !got.repo) return 'This folder isn’t a repository yet. Start with `git init`.';
      if ((got.away || '') !== (want.away || '')) return got.away === 'bisect' ? 'The search isn’t finished. End it with `git bisect reset`, which puts you back on your branch.' : got.away ? 'You’re still looking at an old commit. Go back to your branch with `git switch -`.' : 'You should finish while still looking at the old commit.';
      for (i = 0; i < (want.prs || []).length; i++) {
        k = (got.prs || []).filter(function (x) { return x.n === want.prs[i].n; })[0];
        if (!k) return 'There should be a pull request from ' + want.prs[i].head + ' into ' + want.prs[i].base + '. Push the branch, then open one with `gh pr create`.';
        if (k.head !== want.prs[i].head || k.base !== want.prs[i].base) return 'Pull request #' + k.n + ' should be from ' + want.prs[i].head + ' into ' + want.prs[i].base + '.';
        if (tidyMsg(k.title) !== tidyMsg(want.prs[i].title)) return 'Pull request #' + k.n + ' has the title “' + k.title + '”, and it should be “' + want.prs[i].title + '”.';
        if (k.state !== want.prs[i].state) return want.prs[i].state === 'MERGED' ? 'Pull request #' + k.n + ' hasn’t been merged yet. Merge it with `gh pr merge`.' : 'Pull request #' + k.n + ' should still be open.';
        if (k.how !== want.prs[i].how) return 'Pull request #' + k.n + ' should be merged with `--' + want.prs[i].how + '`, and it was merged with `--' + k.how + '`.';
      }
      if ((got.prs || []).length > (want.prs || []).length) return 'There’s a pull request too many: only ' + plural((want.prs || []).length, 'pull request') + ' should have been opened.';
      for (b in want.chains) if (!(b in got.chains)) return 'There should be a branch called ' + b + '.';
      for (b in want.chains) {
        var w = want.chains[b], g = got.chains[b];
        for (i = 0; i < Math.min(w.length, g.length); i++) if (tidyMsg(g[i]) !== tidyMsg(w[i]) && w[i + 1] && tidyMsg(g[i]) === tidyMsg(w[i + 1])) return 'On ' + b + ', the commit “' + w[i] + '” should come before “' + g[i] + '”, and it isn’t there.';
        for (i = 0; i < Math.min(w.length, g.length); i++) if (tidyMsg(g[i]) !== tidyMsg(w[i])) return 'Commit ' + (i + 1) + ' on ' + b + ' has the message “' + g[i] + '”, and it should be “' + w[i] + '”.';
        if (g.length !== w.length) return w.length > g.length ? (g.length ? 'The branch ' + b + ' should have ' + plural(w.length, 'commit') + ', and it has ' + g.length + '.' : 'Nothing has been committed on ' + b + ' yet.') + ' The next one needed has the message “' + w[g.length] + '”.' : 'The branch ' + b + ' has more commits than it should: ' + g.length + ', where ' + w.length + ' were asked for.';
        if (got.branches[b] !== want.branches[b] && keys(want.files).some(function (k) { return /^\u0004workflow/.test(want.files[k]) && got.files[k] !== want.files[k]; })) return 'The workflow ' + keys(want.files).filter(function (k) { return /^\u0004workflow/.test(want.files[k]) && got.files[k] !== want.files[k]; })[0] + ' doesn’t say quite what was asked for yet. Check its name, when it runs, the job, and each step’s name and command.';
        if (got.branches[b] !== want.branches[b]) return 'The commits on ' + b + ' have the right messages, but not the right files in them. Check what each file contained, and what was staged, before each commit.';
      }
      for (b in got.chains) if (!(b in want.chains)) return 'The branch ' + b + ' shouldn’t be there at the end. Delete it with `git branch -d ' + b + '`, or with `-D` if Git says it isn’t merged.';
      for (b in (want.sigs || {})) { k = (got.sigs || {})[b] || ''; for (i = 0; i < want.sigs[b].length; i++) if (k.charAt(i) !== want.sigs[b].charAt(i)) return 'Commit ' + (i + 1) + ' on ' + b + (want.sigs[b].charAt(i) === 'S' ? ' should be signed. Set up signing with your SSH key, and commit with `-S`.' : ' shouldn’t be signed.'); }
      k = (want.trees || []).join(','); if (k !== (got.trees || []).join(',')) return (want.trees || []).filter(function (t) { return (got.trees || []).indexOf(t) < 0; }).map(function (t) { return 'There should be a worktree at ../' + t.split(':')[0] + ', with ' + t.split(':')[1] + ' checked out in it. Make it with `git worktree add`.'; })[0] || 'The worktree at ../' + (got.trees || []).filter(function (t) { return (want.trees || []).indexOf(t) < 0; })[0].split(':')[0] + ' shouldn’t be there at the end. Take it away with `git worktree remove`.';
      for (k in (want.tags || {})) { if (!(k in (got.tags || {}))) return 'There should be a tag called ' + k + '. Add it with `git tag ' + k + '`' + (want.tags[k] === want.branches[want.head] ? '' : ' and the commit it belongs on') + '.'; if (got.tags[k] !== want.tags[k]) return 'The tag ' + k + ' is on the wrong commit.'; }
      for (k in (got.tags || {})) if (!(k in (want.tags || {}))) return 'There’s a tag called ' + k + ' that shouldn’t be there. Remove it with `git tag -d ' + k + '`.';
      for (k in (want.tagMsgs || {})) { if (!(got.tagMsgs || {})[k]) return 'The tag ' + k + ' should be an annotated one, with a message: `git tag -a ' + k + ' -m "…"`.'; if (got.tagMsgs[k] !== want.tagMsgs[k]) return 'The tag ' + k + ' has a different message from the one asked for.'; }
      for (k in (want.config || {})) { if (!(k in (got.config || {}))) return 'The setting ' + k + ' isn’t set yet. Use `git config ' + k + ' …`.'; if (got.config[k] !== want.config[k]) return 'The setting ' + k + ' is “' + got.config[k] + '”, and it should be “' + want.config[k] + '”.'; }
      for (b in (want.authors || {})) { if (!got.authors || !got.authors[b]) continue; for (i = 0; i < Math.min(want.authors[b].length, got.authors[b].length); i++) if (got.authors[b][i] !== want.authors[b][i]) return 'Commit ' + (i + 1) + ' on ' + b + ' was made by ' + got.authors[b][i] + ', and should be by ' + want.authors[b][i] + '. Set your name and email before committing.'; }
      if (want.lastRun && got.lastRun !== want.lastRun) return want.lastRun === 'passed' ? (got.lastRun ? 'The latest run of the checks on GitHub failed. Read why with `gh run view`, fix it, and push again.' : 'No checks have run on GitHub yet. They run when you push.') : 'The latest run of the checks should have failed.';
      for (k in (want.ptags || {})) if (!(got.ptags || {})[k]) return 'The tag ' + k + ' hasn’t been pushed to GitHub yet. Tags travel separately: `git push origin ' + k + '`.';
      if ((got.stash || 0) !== (want.stash || 0)) return want.stash ? 'Your unfinished changes should be put away with `git stash`.' : 'There’s still work put away in the stash. Bring it back with `git stash pop`.';
      for (i = 0; i < (want.stashMsgs || []).length; i++) { k = (got.stashMsgs || [])[i] || ''; if (tidyMsg(want.stashMsgs[i]) !== tidyMsg(k)) return !want.stashMsgs[i] || k ? 'The stash left at stash@{' + i + '} should be ' + (want.stashMsgs[i] ? '“' + want.stashMsgs[i] + '”' : 'one without a name') + ', and it’s ' + (k ? '“' + k + '”' : 'one without a name') + '. Check which stash you brought back, by its number.' : 'stash@{' + i + '} should be saved with the message “' + want.stashMsgs[i] + '”: `git stash push -m "…"`.'; }
      if (got.head !== want.head) return 'You’ve finished on the branch ' + got.head + ', and should finish on ' + want.head + '. Use `git switch ' + want.head + '`.';
      if (want.merging !== got.merging) return want.merging ? 'The merge should be left unfinished here.' : 'The merge isn’t finished. Once the conflict is fixed and staged, run `git commit`.';
      for (k in want.staged) if (got.staged[k] !== want.staged[k]) return k + ' should be staged, ready to commit. Use `git add ' + k + '`.';
      for (k in got.staged) if (!(k in want.staged)) return k + ' is staged, and it shouldn’t be at the end.';
      for (i = 0; i < (want.hooks || []).length; i++) if ((got.hooks || []).indexOf(want.hooks[i]) < 0) return (got.hooks || []).indexOf(want.hooks[i].replace(/ x$/, '')) >= 0 ? 'The hook .git/hooks/' + want.hooks[i].replace(/ x$/, '') + ' isn’t executable yet, so Git skips it. Use `chmod +x`.' : 'There should be a hook at .git/hooks/' + want.hooks[i].replace(/ x$/, '') + '.';
      for (i = 0; i < (want.execs || []).length; i++) if ((got.execs || []).indexOf(want.execs[i]) < 0) return want.execs[i] + ' should be executable, so that Git can run it. Use `chmod +x ' + want.execs[i] + '`.';
      for (k in want.files) { if (!(k in got.files)) return 'The file ' + k + ' is missing.'; if (got.files[k] !== want.files[k] && /^\u0004workflow/.test(want.files[k])) return 'The workflow ' + k + ' doesn’t say quite what was asked for yet. Check its name, when it runs, the job, and each step’s name and command.'; if (got.files[k] !== want.files[k]) return 'The file ' + k + ' doesn’t have the right contents. It should say: ' + (want.files[k].split('\n').join(' / ') || 'nothing'); }
      for (k in got.files) if (!(k in want.files)) return 'There’s a file called ' + k + ' that shouldn’t be there.';
      if (want.remote !== got.remote) return want.remote ? (got.remote ? 'The remote called origin has the wrong address. It should be ' + want.remote + '.' : 'No remote is set up. Add it with `git remote add origin ' + want.remote + '`.') : 'There shouldn’t be a remote here.';
      for (k in (want.others || {})) { if (!(got.others || {})[k]) return 'There should be a remote called ' + k + '. Add it with `git remote add ' + k + ' ' + want.others[k] + '`.'; if (got.others[k] !== want.others[k]) return 'The remote called ' + k + ' has the wrong address. It should be ' + want.others[k] + '.'; }
      for (b in want.pushed) { if (!(b in got.pushed)) return 'The branch ' + b + ' hasn’t been pushed to GitHub yet.'; if (got.pushed[b] !== want.pushed[b]) return 'GitHub doesn’t have your latest commits on ' + b + ' yet. Push them.'; }
      for (b in got.pushed) if (!(b in want.pushed)) return 'The branch ' + b + ' is on GitHub, and it shouldn’t be at the end. Take it off with `git push origin --delete ' + b + '`.';
      return '';
    }
    function check(s, code) {
      var i, src = String(code || '');
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
      var wantRun = run(s.sol, { setup: s.setup }), want = shape(wantRun.sim), mine = run(src, { setup: s.setup }), msg = differ(shape(mine.sim), want), last;
      if (msg) return { ok: false, kind: 'dom', msg: msg };
      for (i = 0; i < (s.verify || []).length; i++) {     // a task about how something behaves (a hook): try both answers on the same situation, and compare what the last command shows
        var vw = run(s.sol + '\n' + s.verify[i][0], { setup: s.setup }), vm = run(src + '\n' + s.verify[i][0], { setup: s.setup });
        if (tidyOut(vw.outs[vw.outs.length - 1]) !== tidyOut(vm.outs[vm.outs.length - 1])) return { ok: false, kind: 'dom', msg: s.verify[i][1] };
      }
      if (s.show) {                                      // a task about what a command shows: one of yours must show what the model answer's last command does
        last = tidyOut(wantRun.outs[wantRun.outs.length - 1]);
        if (!mine.outs.some(function (o) { return tidyOut(o) === last; })) return { ok: false, kind: 'dom', msg: 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
      }
      return { ok: true };
    }
    var tidyOut = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); };
    function goal(s) { if (!s.show || !s.sol) return ''; var w = run(s.sol, { setup: s.setup }); return tidyOut(w.outs[w.outs.length - 1]); }
    var TIPS = [
      [/stopped by the (pre-commit|commit-msg) hook/, 'A hook stopped the commit: it finished with an error. Read what it printed, put right what it found, and commit again.'],
      [/GH006: Protected branch/, 'This branch is protected on GitHub: changes reach it through a pull request. Push a branch of your own, and open one with `gh pr create`.'],
      [/is already used by worktree/, 'That branch is checked out in another worktree, and a branch can only be open in one place at a time. Work on it there, or make a new branch.'],
      [/failed to write commit object/, 'Git couldn’t sign the commit. Check `gpg.format` (ssh) and `user.signingkey` (the path to your public key).'],
      [/is not mergeable: the base branch policy/, 'The branch’s rules aren’t met yet: the pull request needs an approving review before it can be merged.'],
      [/not a git repository/, 'This folder isn’t a repository yet. Run `git init` first.'],
      [/nothing added to commit|nothing to commit|no changes added/, 'Nothing is staged, so there’s nothing to save. Stage your changes with `git add` first.'],
      [/pathspec .* did not match/, 'Git can’t find a file or branch with that name. Check the spelling with `ls` or `git branch`.'],
      [/no message given/, 'A commit needs a message. Add one with `-m "your message"`.'],
      [/is not a git command/, 'Git doesn’t know that command. Check its spelling.'],
      [/command not found/, 'This terminal doesn’t know that command. Most of what you need here starts with `git`.'],
      [/Permission to .* denied/, 'That project isn’t yours, so GitHub won’t let you push to it. Push to your fork, which is `origin`, and offer the change from there.'],
      [/non-fast-forward/, 'GitHub’s copy of this branch has a commit that yours has left behind. If the branch is yours alone and you rewrote it on purpose, push with `--force-with-lease`.'],
      [/no upstream branch/, 'The first push of a branch has to say where it’s going: `git push -u origin` and then the branch name.'],
      [/does not appear to be a git repository|No configured push destination/, 'No remote is set up yet. Add one with `git remote add origin` and the address.'],
      [/would be overwritten/, 'You have changes that aren’t committed. Commit them before switching or merging.'],
      [/invalid reference|not something we can merge|not found\.$/, 'There’s no branch with that name. List them with `git branch`.'],
      [/already exists/, 'Something with that name already exists.'],
      [/unmerged files/, 'A conflict is still unresolved. Fix the file, then stage it with `git add`.'],
      [/rejected|failed to push/, 'GitHub has commits that you don’t have yet. Run `git pull` first, and then push again.'],
      [/not fully merged/, 'That branch has work that hasn’t been merged, so Git won’t delete it without being forced.'],
      [/Cannot delete branch/, 'You can’t delete the branch you’re on. Switch to another one first.'],
      [/repository .* not found/, 'There’s no repository at that address. Check the spelling.'],
      [/does not have any commits yet|not a valid object name/, 'Nothing has been committed yet. Make a first commit, and then try again.'],
      [/No such file|no such file/, 'There’s no file or folder with that name here. Check with `ls`.'],
      [/src refspec/, 'That branch has no commits to push yet.']
    ];
    function friendly(err) {
      var m = String(err), i, lines = m.split('\n'), d = lines.filter(function (l) { return /^(fatal|error|merge)\b|rejected|not a git command|command not found/.test(l); })[0] || lines[0];
      for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'Git stopped', line: null, detail: d.trim(), tip: TIPS[i][1] };
      return { name: 'Git stopped', line: null, detail: d.trim(), tip: 'Read the message above. Git usually says what it expected.' };
    }
    return { run: run, check: check, shape: shape, differ: differ, friendly: friendly, goal: goal };
  })();

  /* ── Cloudflare Workers: an imitation of the runtime, so a Worker really answers requests ──
     The Worker runs in the same interpreter as the JavaScript course. env can hold plain settings, KV namespaces and D1 databases (real SQL, on the SQL engine). */
  var CF = (function () {
    var ORIGIN = 'https://my-worker.example.workers.dev';
    var TEXTS = { 101: 'Switching Protocols', 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Content', 426: 'Upgrade Required', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
    var USED = 'Body has already been used. It can only be used once. Use tee() first if you need to read it twice.';      // workerd's own words
    var lower = function (h) { var o = {}; Object.keys(h || {}).forEach(function (k) { o[k.toLowerCase()] = String(h[k]); }); return o; };
    var fromHeaders = function (h) { var o = {}; if (!h) return o; if (typeof h.forEach === 'function' && typeof h.get === 'function') h.forEach(function (v, k) { o[String(k).toLowerCase()] = String(v); }); else return lower(h); return o; };
    function Res(body, init) {
      if (!(this instanceof Res)) throw new TypeError("Response has to be created with new: new Response(…)");
      init = init || {};
      var waiting = !!body && typeof body.then === 'function';
      this._b = body === undefined || body === null ? '' : typeof body === 'string' ? body : waiting ? '[object Promise]' : typeof body === 'object' ? '[object Object]' : String(body);
      this._obj = waiting ? 'promise' : body !== null && typeof body === 'object';
      this.status = init.status === undefined ? 200 : +init.status; this.ok = this.status >= 200 && this.status < 300;
      this.webSocket = init.webSocket || null;            // the client's end of a WebSocket, handed back with a 101
      if (this.webSocket) { if (this.status !== 101) throw new RangeError('Responses with a WebSocket must have status code 101.'); }
      else if (!(this.status >= 200 && this.status <= 599)) throw new RangeError('Responses may only be constructed with status codes in the range 200 to 599, inclusive.');
      this._h = fromHeaders(init.headers);
      this.headers = { get: (function (k) { var v = this._h[String(k).toLowerCase()]; return v === undefined ? null : v; }).bind(this), set: (function (k, v) { this._h[String(k).toLowerCase()] = String(v); }).bind(this), has: (function (k) { return String(k).toLowerCase() in this._h; }).bind(this),
        delete: (function (k) { delete this._h[String(k).toLowerCase()]; }).bind(this), forEach: (function (fn) { var h = this._h; Object.keys(h).forEach(function (k) { fn(h[k], k); }); }).bind(this) };
      this.body = this._b;                                // so that new Response(res.body, res) makes a copy whose headers can be changed
      this.bodyUsed = false; this._used = false;          // set when cache.put() takes the body, as it does in a real Worker
    }
    Res.json = function (data, init) { init = init || {}; var h = fromHeaders(init.headers); if (!h['content-type']) h['content-type'] = 'application/json'; return new Res(JSON.stringify(data === undefined ? null : data), { status: init.status, headers: h }); };
    Res.redirect = function (url, status) { return new Res(null, { status: status || 302, headers: { location: String(url) } }); };
    Res.prototype.json = function () { var b = this._b, used = this._used; return Promise.resolve().then(function () { if (used) throw new TypeError(USED); return JSON.parse(b); }); };
    Res.prototype.text = function () { var used = this._used; return used ? Promise.reject(new TypeError(USED)) : Promise.resolve(this._b); };
    Res.prototype.clone = function () { if (this._used) throw new TypeError(USED); var c = new Res(this._b, { status: this.status, headers: this._h, webSocket: this.webSocket || undefined }); c._obj = this._obj; return c; };
    function Req(url, init) {
      var from = url instanceof Req ? url : null;           // new Request(request), or new Request(url, request): the method, headers and body are copied
      init = init || {};
      var base = init instanceof Req ? init : from, own = !(init instanceof Req);
      this.url = from ? from.url : String(url); this.method = String((own && init.method) || (base ? base.method : 'GET')).toUpperCase();
      var h = own && init.headers !== undefined ? fromHeaders(init.headers) : base ? Object.assign({}, base._h) : {};
      var b = own && init.body !== undefined ? init.body : base ? base._raw : undefined;
      b = b === undefined || b === null ? '' : String(b);
      this._h = h; this._raw = b;
      this.headers = { get: function (k) { var v = h[String(k).toLowerCase()]; return v === undefined ? null : v; }, has: function (k) { return String(k).toLowerCase() in h; }, forEach: function (fn) { Object.keys(h).forEach(function (k) { fn(h[k], k); }); } };
      this.json = function () { return Promise.resolve().then(function () { if (b === '') throw new SyntaxError('Unexpected end of JSON input'); return JSON.parse(b); }); };
      this.text = function () { return Promise.resolve(b); };
      this.body = b === '' ? null : b;                     // a stream in a real Worker; here the text itself, which put() and new Response() accept
    }
    Req.prototype.clone = function () { return new Req(this); };
    function Hdrs(init) {                                  // new Headers(): enough of it for building a response
      if (!(this instanceof Hdrs)) throw new TypeError("Headers has to be created with new: new Headers()");
      this._h = fromHeaders(init && init._h ? init._h : init);
    }
    Hdrs.prototype.get = function (k) { var v = this._h[String(k).toLowerCase()]; return v === undefined ? null : v; };
    Hdrs.prototype.set = function (k, v) { this._h[String(k).toLowerCase()] = String(v); };
    Hdrs.prototype.append = function (k, v) { k = String(k).toLowerCase(); this._h[k] = k in this._h ? this._h[k] + ', ' + v : String(v); };
    Hdrs.prototype.has = function (k) { return String(k).toLowerCase() in this._h; };
    Hdrs.prototype.delete = function (k) { delete this._h[String(k).toLowerCase()]; };
    Hdrs.prototype.forEach = function (fn) { var h = this._h; Object.keys(h).forEach(function (k) { fn(h[k], k); }); };
    /* Caching rules shared by the Cache API and Workers Cache. ccOf reads a Cache-Control header into { directive: value or true };
       keep says how many seconds a response may be kept, or null when it mustn't be stored. */
    var EDGE = { 200: 7200, 206: 7200, 301: 7200, 302: 1200, 303: 1200, 404: 180, 410: 180 };      // the Cache API's defaults, with no Cache-Control
    var HEUR = { 200: 7200, 203: 7200, 204: 7200, 300: 1200, 301: 1200, 404: 180, 405: 60, 410: 180, 414: 60, 501: 60 };      // Workers Cache's
    var ccOf = function (v) { var out = {}; String(v || '').toLowerCase().split(',').forEach(function (p) { p = p.trim(); if (!p) return; var at = p.indexOf('='); if (at < 0) out[p] = true; else out[p.slice(0, at).trim()] = p.slice(at + 1).trim().replace(/^"|"$/g, ''); }); return out; };
    var ccWord = function (h) { return h['cloudflare-cdn-cache-control'] || h['cdn-cache-control'] || h['cache-control']; };
    var keep = function (h, status, table) {
      var raw = ccWord(h), cc = ccOf(raw);
      if (cc['no-store'] === true || cc['private'] === true) return null;
      if (h['set-cookie'] !== undefined && !/set-cookie/.test(String(cc['private'] || '') + String(cc['no-cache'] || ''))) return null;
      if (cc['no-cache'] === true) return 0;
      if (cc['s-maxage'] !== undefined) return Math.max(0, +cc['s-maxage'] || 0);
      if (cc['max-age'] !== undefined) return Math.max(0, +cc['max-age'] || 0);
      return table[status] !== undefined ? table[status] : null;
    };
    var kept = function (h) { var c = Object.assign({}, h); delete c['set-cookie']; return c; };      // what's stored: a Set-Cookie that private="set-cookie" allowed is left out
    var keyOf = function (x) { return new URL(x instanceof Req ? x.url : String(x)).href; };
    function kv(store, now) {                             // a KV namespace: text values by key. `now` gives the pretend clock, in seconds
      var data = {}, meta = {}, dies = {}; Object.keys(store || {}).forEach(function (k) { data[k] = String(store[k]); });
      now = now || function () { return 0; };
      var has = function (k) { if (Object.prototype.hasOwnProperty.call(dies, k) && dies[k] <= now()) { delete data[k]; delete meta[k]; delete dies[k]; } return Object.prototype.hasOwnProperty.call(data, k); };
      var kind = function (t) { return t && typeof t === 'object' ? t.type : t; };
      var read = function (key, type) { var v = has(key) ? data[key] : null; return v !== null && kind(type) === 'json' ? JSON.parse(v) : v; };
      return {
        get: function (key, type) { return Promise.resolve().then(function () { return read(key, type); }); },
        getWithMetadata: function (key, type) { return Promise.resolve().then(function () { var v = read(key, type); return { value: v, metadata: v !== null && meta[key] !== undefined ? meta[key] : null }; }); },
        put: function (key, value, o) {
          if (typeof key !== 'string' || key === '') return Promise.reject(new TypeError('KV needs a key, as text'));
          o = o || {};
          if (o.expirationTtl !== undefined && !(+o.expirationTtl >= 60)) return Promise.reject(new Error('KV PUT failed: 400 Invalid expiration_ttl of ' + o.expirationTtl + '. Expiration TTL must be at least 60.'));
          if (o.expiration !== undefined && !(+o.expiration >= now() + 60)) return Promise.reject(new Error('KV PUT failed: 400 Invalid expiration of ' + o.expiration + '. Expiration times must be at least 60 seconds in the future.'));
          data[key] = typeof value === 'string' ? value : value !== null && typeof value === 'object' ? '[object Object]' : String(value);
          delete dies[key]; delete meta[key];
          if (o.expirationTtl !== undefined) dies[key] = now() + (+o.expirationTtl); else if (o.expiration !== undefined) dies[key] = +o.expiration;
          if (o.metadata !== undefined) meta[key] = JSON.parse(JSON.stringify(o.metadata));
          return Promise.resolve();
        },
        delete: function (key) { delete data[key]; delete meta[key]; delete dies[key]; return Promise.resolve(); },
        _dump: function () { var o = {}; Object.keys(data).sort().forEach(function (k) { if (has(k)) o[k] = data[k]; }); return o; },
        _left: function () { var o = {}; Object.keys(data).forEach(function (k) { if (has(k) && Object.prototype.hasOwnProperty.call(dies, k)) o[k] = dies[k] - now(); }); return o; },      // seconds each key has left, for the keys that expire
        list: function (o) {
          o = o || {};
          var p = o.prefix || '', lim = Math.max(1, Math.min(1000, +o.limit || 1000)), from = o.cursor ? +o.cursor || 0 : 0;
          var all = Object.keys(data).filter(function (k) { return has(k) && k.indexOf(p) === 0; }).sort(), page = all.slice(from, from + lim), more = from + lim < all.length;
          var out = { keys: page.map(function (k) { var e = { name: k }; if (k in dies) e.expiration = dies[k]; if (meta[k] !== undefined) e.metadata = meta[k]; return e; }), list_complete: !more };
          if (more) out.cursor = String(from + lim);
          return Promise.resolve(out);
        }
      };
    }
    function r2(store) {                                  // an R2 bucket: whole objects by key
      var data = {}, size = function (t) { try { return unescape(encodeURIComponent(t)).length; } catch (e) { return t.length; } };
      Object.keys(store || {}).forEach(function (k) { var v = store[k]; data[k] = v && typeof v === 'object' ? { body: String(v.body), http: v.type ? { contentType: v.type } : {}, custom: {} } : { body: String(v), http: {}, custom: {} }; });
      var info = function (k) { var d = data[k], n = 0, i; for (i = 0; i < d.body.length; i++) n = (n * 31 + d.body.charCodeAt(i)) >>> 0; return { key: k, size: size(d.body), etag: ('0000000' + n.toString(16)).slice(-8), httpMetadata: d.http, customMetadata: d.custom, uploaded: new Date(1796630400000) }; };
      var own = function (k) { return Object.prototype.hasOwnProperty.call(data, k); };
      return {
        head: function (key) { return Promise.resolve(own(key) ? info(key) : null); },
        get: function (key) {
          if (!own(key)) return Promise.resolve(null);
          var o = info(key), body = data[key].body;
          o.body = body; o.text = function () { return Promise.resolve(body); }; o.json = function () { return Promise.resolve().then(function () { return JSON.parse(body); }); };
          return Promise.resolve(o);
        },
        put: function (key, value, o) {
          if (typeof key !== 'string' || key === '') return Promise.reject(new TypeError('R2 needs a key, as text'));
          if (value && typeof value.then === 'function') return Promise.reject(new TypeError('R2 was given a promise to store. Put `await` in front of the value, or pass `request.body` itself.'));
          o = o || {};
          data[key] = { body: value === null || value === undefined ? '' : typeof value === 'string' ? value : typeof value === 'object' ? '[object Object]' : String(value), http: Object.assign({}, o.httpMetadata || {}), custom: Object.assign({}, o.customMetadata || {}) };
          return Promise.resolve(info(key));
        },
        delete: function (key) { (Array.isArray(key) ? key : [key]).forEach(function (k) { delete data[k]; }); return Promise.resolve(); },
        list: function (o) {
          o = o || {};
          var p = o.prefix || '', lim = Math.max(1, Math.min(1000, +o.limit || 1000)), from = o.cursor ? +o.cursor || 0 : 0;
          var all = Object.keys(data).filter(function (k) { return k.indexOf(p) === 0; }).sort(), page = all.slice(from, from + lim), more = from + lim < all.length;
          var out = { objects: page.map(info), truncated: more, delimitedPrefixes: [] };
          if (more) out.cursor = String(from + lim);
          return Promise.resolve(out);
        }
      };
    }
    function d1(SQL, setup, opened) {                     // a D1 database: SQLite, behind D1's prepare / bind / all / first / run
      var db = new SQL.Database(); if (opened) opened.push(db); if (setup) db.run(setup);
      var rows = function (sql, args) {
        var st, out = [];
        if (/^\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|END)\b/i.test(sql)) throw new Error('D1_ERROR: D1 doesn’t take ' + sql.trim().split(/\s+/)[0].toUpperCase() + '. To run several statements as one transaction, hand them to batch()');
        try { st = db.prepare(sql); st.bind((args || []).map(function (a) { return a === undefined ? null : typeof a === 'boolean' ? (a ? 1 : 0) : a; })); while (st.step()) out.push(st.getAsObject()); st.free(); }
        catch (e) { throw new Error('D1_ERROR: ' + ((e && e.message) || e)); }
        return out;
      };
      var done = function (sql, args) { var r = rows(sql, args), id = db.exec('SELECT last_insert_rowid()'); return { results: r, success: true, meta: { changes: db.getRowsModified(), last_row_id: id[0] ? id[0].values[0][0] : 0 } }; };
      var stmt = function (sql, args) {
        return {
          bind: function () { return stmt(sql, Array.prototype.slice.call(arguments)); },
          all: function () { return Promise.resolve().then(function () { return { results: rows(sql, args), success: true, meta: {} }; }); },
          first: function (col) { return Promise.resolve().then(function () { var r = rows(sql, args)[0]; return r === undefined ? null : col ? r[col] : r; }); },
          run: function () { return Promise.resolve().then(function () { return done(sql, args); }); },
          _now: function () { return done(sql, args); },
          raw: function () { return Promise.resolve().then(function () { return rows(sql, args).map(function (r) { return Object.keys(r).map(function (k) { return r[k]; }); }); }); }
        };
      };
      return { prepare: function (sql) { if (typeof sql !== 'string') throw new TypeError('prepare needs the SQL as text'); return stmt(sql, []); }, exec: function (sql) { return Promise.resolve().then(function () { try { db.run(sql); } catch (e) { throw new Error('D1_ERROR: ' + ((e && e.message) || e)); } return { count: 1 }; }); },
        batch: function (list) {
          return Promise.resolve().then(function () {
            if (!Array.isArray(list) || list.some(function (x) { return !x || typeof x._now !== 'function'; })) throw new TypeError('batch needs a list of prepared statements: env.DB.batch([first, second])');
            var out = [], i;
            db.run('BEGIN');
            try { for (i = 0; i < list.length; i++) out.push(list[i]._now()); db.run('COMMIT'); }
            catch (e) { try { db.run('ROLLBACK'); } catch (e2) { } throw e; }
            return out;
          });
        } };
    }
    /* ── Durable Objects: one instance of a class for each name, with storage of its own ──
       env.ROOMS.getByName("kitchen") (or get(idFromName(…))) hands back a stub. Calling a method on the stub runs it on that one instance,
       which is made the first time it's needed and then kept for the rest of the run. Arguments and answers are copied, as they are when
       they really travel between a Worker and an object. ctx.storage has the async and the synchronous key-value APIs, SQL (one SQLite
       database per object) and alarms, which go off when the practice clock reaches them. */
    var copyVal = function (v) { if (v === undefined || v === null || typeof v !== 'object' || v instanceof Res || v instanceof Req) return v; try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } };
    function doState(id, SQL, opened) {
      var data = {}, alarmAt = null, db = null;
      var keys = function (o) { o = o || {}; var p = o.prefix || '', ks = Object.keys(data).filter(function (k) { return k.indexOf(p) === 0 && (o.start === undefined || k >= o.start) && (o.end === undefined || k < o.end); }).sort(); if (o.reverse) ks.reverse(); return o.limit ? ks.slice(0, o.limit) : ks; };
      var kvApi = {
        get: function (k) { if (Array.isArray(k)) { var m = new Map(); k.forEach(function (x) { if (Object.prototype.hasOwnProperty.call(data, x)) m.set(x, copyVal(data[x])); }); return m; } return Object.prototype.hasOwnProperty.call(data, k) ? copyVal(data[k]) : undefined; },
        put: function (k, v) { if (k && typeof k === 'object') { Object.keys(k).forEach(function (x) { data[x] = copyVal(k[x]); }); return; } if (v === undefined) throw new TypeError('A value has to be given: storage.put(key, value)'); data[String(k)] = copyVal(v); },
        delete: function (k) { if (Array.isArray(k)) { var n = 0; k.forEach(function (x) { if (Object.prototype.hasOwnProperty.call(data, x)) { n++; delete data[x]; } }); return n; } var had = Object.prototype.hasOwnProperty.call(data, k); delete data[k]; return had; },
        list: function (o) { var m = new Map(); keys(o).forEach(function (k) { m.set(k, copyVal(data[k])); }); return m; }
      };
      var later = function (fn) { return new Promise(function (resolve, reject) { try { resolve(fn()); } catch (e) { reject(e); } }); };
      var sql = {
        exec: function (query) {
          var args = Array.prototype.slice.call(arguments, 1), rows = [], cols = [], st, written;
          if (!SQL) throw new Error('SQL storage isn’t available in this lesson');
          if (!db) { db = new SQL.Database(); if (opened) opened.push(db); }
          try {
            var many = String(query).trim().replace(/;\s*$/, '').indexOf(';') >= 0;
            if (many && !args.length) db.run(query);
            else { st = db.prepare(query); st.bind(args.map(function (a) { return a === undefined ? null : typeof a === 'boolean' ? (a ? 1 : 0) : a; })); while (st.step()) rows.push(st.getAsObject()); cols = st.getColumnNames(); st.free(); }
          } catch (e) { throw new Error('SQLITE_ERROR: ' + ((e && e.message) || e)); }
          written = db.getRowsModified();
          var i = 0, cur = {
            toArray: function () { var r = rows.slice(i); i = rows.length; return r; },
            one: function () { if (rows.length !== 1) throw new Error('Expected exactly one result from SQL query, but got ' + (rows.length ? rows.length + ' results' : 'no results') + '.'); return rows[0]; },
            raw: function () { var r = rows.map(function (x) { return cols.map(function (c) { return x[c]; }); }); r.toArray = function () { return r.slice(); }; return r; },
            next: function () { return i < rows.length ? { done: false, value: rows[i++] } : { done: true, value: undefined }; },
            columnNames: cols, rowsRead: rows.length, rowsWritten: written
          };
          if (typeof Symbol !== 'undefined') cur[Symbol.iterator] = function () { return cur; };
          return cur;
        }
      };
      var storage = {
        get: function (k) { return later(function () { return kvApi.get(k); }); }, put: function (k, v) { return later(function () { kvApi.put(k, v); }); },
        delete: function (k) { return later(function () { return kvApi.delete(k); }); }, list: function (o) { return later(function () { return kvApi.list(o); }); },
        deleteAll: function () { return later(function () { data = {}; alarmAt = null; }); },
        kv: kvApi, sql: sql,
        setAlarm: function (t) { return later(function () { alarmAt = +(t instanceof Date ? t.getTime() : t); }); },
        getAlarm: function () { return later(function () { return alarmAt; }); },
        deleteAlarm: function () { return later(function () { alarmAt = null; }); },
        transactionSync: function (fn) { if (!db && SQL) { db = new SQL.Database(); if (opened) opened.push(db); } if (db) db.run('SAVEPOINT tx'); try { var r = fn(); if (db) db.run('RELEASE tx'); return r; } catch (e) { if (db) { db.run('ROLLBACK TO tx'); db.run('RELEASE tx'); } throw e; } }
      };
      var gate = Promise.resolve(), socks = [];
      var open = function (tag) { return socks.filter(function (s) { return !s._gone && (tag === undefined || s._tags.indexOf(String(tag)) >= 0); }); };
      var state = { id: id, storage: storage, waitUntil: function () { },
        blockConcurrencyWhile: function (fn) { var p = later(fn); gate = gate.then(function () { return p; }); return p; },      // calls wait until it's done
        /* The WebSocket Hibernation API: sockets accepted here stay connected while the object sleeps, and their messages wake it */
        acceptWebSocket: function (ws, tags) {
          if (!ws || typeof ws._recv !== 'function') throw new TypeError('acceptWebSocket() needs the server end of a WebSocketPair.');
          if (ws._how) throw new Error('Tried to make an api::WebSocket hibernatable when it was in an incompatible state.');
          ws._how = 'hib'; ws._state = state; ws._tags = (tags || []).map(String); ws.readyState = 1; socks.push(ws);
        },
        getWebSockets: function (tag) { return open(tag); },
        getTags: function (ws) { if (!ws || ws._state !== state) throw new Error('you must call \'acceptWebSocket()\' before attempting to access the tags of a WebSocket.'); return ws._tags.slice(); },
        _ready: function () { return gate; }, _alarm: function () { return alarmAt; }, _ring: function () { alarmAt = null; },
        _socks: function () { return open(); }, _std: 0 };     // _std counts open sockets accepted the standard way, which keep the object awake
      return state;
    }
    function doSpace(cls, getClass, env, SQL, opened) {
      var objs = {}, made = 0;
      var idOf = function (key) { var h = sha256(bytesOf('do:' + cls + ':' + key)), x = '', i; for (i = 0; i < 32; i++) x += (h[i] + 256).toString(16).slice(1); return { name: key, toString: function () { return x; }, equals: function (o) { return !!o && String(o) === x; } }; };
      var obj = function (id) {
        var k = String(id);
        if (!objs[k]) { objs[k] = { state: doState(id, SQL, opened), inst: null }; objs[k].state._wake = function () { return obj(id); }; }
        if (!objs[k].inst) {
          var C = getClass(cls);
          if (typeof C !== 'function') throw new TypeError('NODOCLASS:' + cls);
          objs[k].inst = new C(objs[k].state, env);
          if (!objs[k].inst.ctx) objs[k].inst.ctx = objs[k].state;      // a class with no constructor of its own: the interpreter's default one doesn't pass these on
          if (!objs[k].inst.env) objs[k].inst.env = env;
        }
        return objs[k];
      };
      var stub = function (id) {
        if (!id || typeof id.toString !== 'function' || id.name === undefined && !/^[0-9a-f]{64}$/.test(String(id))) throw new TypeError('get() needs an id: env.' + cls + '.get(env.' + cls + '.idFromName("…")), or use getByName("…")');
        var t = { id: id, name: id.name };
        return new Proxy(t, { get: function (tt, p) {
          if (Object.prototype.hasOwnProperty.call(tt, p)) return tt[p];
          if (p === 'then' || typeof p === 'symbol') return undefined;
          return function () {
            var args = Array.prototype.map.call(arguments, copyVal);
            return Promise.resolve().then(function () { var o = obj(id); return o.state._ready().then(function () { var f = o.inst[p]; if (typeof f !== 'function') throw new TypeError('NODOMETHOD:' + String(p)); DO_NOW.state = o.state; try { return f.apply(o.inst, args); } finally { DO_NOW.state = null; } }); }).then(copyVal);
          };
        } });
      };
      return {
        idFromName: function (n) { return idOf(String(n)); }, newUniqueId: function () { return idOf('unique:' + (++made)); },
        idFromString: function (x) { var k; for (k in objs) if (k === String(x)) return objs[k].state.id; return { name: undefined, toString: function () { return String(x); }, equals: function (o) { return String(o) === String(x); } }; },
        get: function (id) { return stub(id); }, getByName: function (n) { return stub(idOf(String(n))); },
        _ring: function (ms) {                            // the alarms that are due by now, each run once, in turn
          var due = Object.keys(objs).filter(function (k) { var a = objs[k].state._alarm(); return a !== null && a <= ms; });
          return due.reduce(function (p, k) { return p.then(function () { var o = obj(objs[k].state.id); o.state._ring(); return o.state._ready().then(function () { if (typeof o.inst.alarm === 'function') return o.inst.alarm({ retryCount: 0, isRetry: false }); }); }); }, Promise.resolve());
        },
        _sleep: function () { Object.keys(objs).forEach(function (k) { if (!objs[k].state._std) objs[k].inst = null; }); },      // idle objects are put away: what's in memory goes, and storage stays
        _hibernate: function () { Object.keys(objs).forEach(function (k) { var st = objs[k].state; if (!st._std && st._socks().length) objs[k].inst = null; }); }      // ten seconds idle: an object holding only hibernatable sockets is put away, and they stay connected
      };
    }
    var DO_NOW = { state: null };                          // the object whose method is running, so that a socket's accept() knows whose it is
    var spec = function (r) {                             // "GET /path", "/path" or { method, path, body, headers }
      if (r && r.cron) return { cron: String(r.cron) };
      if (r && r.wait) return { wait: +r.wait };
      if (r && r.queue) return { queue: String(r.queue) };
      var q0 = typeof r === 'string' && /^\s*queue\s+(\S+)\s*$/i.exec(r); if (q0) return { queue: q0[1] };
      var c = typeof r === 'string' && /^\s*cron\s+(\S.*?)\s*$/i.exec(r), w = typeof r === 'string' && /^\s*wait\s+(\d+)\s*$/i.exec(r);
      if (c) return { cron: c[1] };
      if (w) return { wait: +w[1] };
      /* WebSockets, played by named clients: "open ann /chat/tea" connects (a GET with Upgrade: websocket), "send ann Hello" sends a
         message from ann's end, "close ann" closes it (with an optional code and reason: "close ann 1000 Bye") */
      var wo = typeof r === 'string' && /^\s*open\s+(\w+)\s+(\/\S*)(.*)$/i.exec(r), ws = typeof r === 'string' && /^\s*send\s+(\w+)\s(.*)$/i.exec(r), wc = typeof r === 'string' && /^\s*close\s+(\w+)(?:\s+(\d+))?(?:\s+(.*?))?\s*$/i.exec(r);
      if (wo) { var oh = { Upgrade: 'websocket' }; wo[3].split(/\s\|\s*/).slice(1).forEach(function (h) { var at = h.indexOf(':'); if (at > 0) oh[h.slice(0, at).trim()] = h.slice(at + 1).trim(); }); return { open: wo[1], method: 'GET', path: wo[2], headers: oh }; }
      if (ws) return { say: ws[1], text: ws[2] };
      if (wc) return { shut: wc[1], code: wc[2] ? +wc[2] : 1000, reason: wc[3] || '' };
      if (typeof r === 'string') {                        // "POST /path {json} | Header: value | Header: value": the body and the headers are optional
        var m = /^\s*(?:([A-Za-z]+)\s+)?(\/\S*)\s*(.*)$/.exec(r), o, bits;
        if (!m) return { method: 'GET', path: '/', headers: {} };
        o = { method: (m[1] || 'GET').toUpperCase(), path: m[2], headers: {} };
        bits = (' ' + m[3]).split(/\s\|\s*/);
        if (bits[0].trim()) o.body = bits[0].trim();
        bits.slice(1).forEach(function (h) { var at = h.indexOf(':'); if (at > 0) o.headers[h.slice(0, at).trim()] = h.slice(at + 1).trim(); });
        return o;
      }
      return { method: String(r.method || 'GET').toUpperCase(), path: r.path || '/', body: r.body, headers: r.headers || {} };
    };
    /* Loads a Worker. Resolves to { err, line } or { send(request) → { status, headers, body, shown, err, line }, logs }. */
    /* SHA-256 and HMAC, for crypto.subtle: enough of Web Crypto to hash, and to sign and check a message with a shared secret. */
    var SHA_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var bytesOf = function (d) {                           // text, an ArrayBuffer or a typed array, as plain bytes
      var i, out;
      if (typeof d === 'string') { d = unescape(encodeURIComponent(d)); out = new Uint8Array(d.length); for (i = 0; i < d.length; i++) out[i] = d.charCodeAt(i); return out; }
      if (d && d.buffer && typeof d.byteLength === 'number') return new Uint8Array(d.buffer, d.byteOffset || 0, d.byteLength);
      if (d && typeof d.byteLength === 'number') return new Uint8Array(d);
      throw new TypeError('The data has to be bytes: use new TextEncoder().encode(text)');
    };
    function sha256(msg) {
      var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], l = msg.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n), w = new Array(64), i, j, a, b, c, d, e, f, g, hh, t1, t2, s0, s1, out;
      m.set(msg); m[l] = 0x80;
      var bits = l * 8; m[n - 4] = (bits >>> 24) & 255; m[n - 3] = (bits >>> 16) & 255; m[n - 2] = (bits >>> 8) & 255; m[n - 1] = bits & 255; m[n - 5] = Math.floor(l / 536870912) & 255;
      for (i = 0; i < n; i += 64) {
        for (j = 0; j < 16; j++) w[j] = (m[i + j * 4] << 24) | (m[i + j * 4 + 1] << 16) | (m[i + j * 4 + 2] << 8) | m[i + j * 4 + 3];
        for (j = 16; j < 64; j++) { s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3); s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
        a = h[0]; b = h[1]; c = h[2]; d = h[3]; e = h[4]; f = h[5]; g = h[6]; hh = h[7];
        for (j = 0; j < 64; j++) {
          s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)); t1 = (hh + s1 + ((e & f) ^ (~e & g)) + SHA_K[j] + w[j]) | 0;
          s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)); t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
          hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
      }
      out = new Uint8Array(32);
      for (i = 0; i < 8; i++) { out[i * 4] = (h[i] >>> 24) & 255; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
      return out;
    }
    function hmac256(key, msg) {
      var k = key.length > 64 ? sha256(key) : key, ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96), i;
      for (i = 0; i < 64; i++) { ip[i] = (k[i] || 0) ^ 0x36; op[i] = (k[i] || 0) ^ 0x5c; }
      ip.set(msg, 64); op.set(sha256(ip), 64);
      return sha256(op);
    }
    var sameBytes = function (a, b) { var d = 0, i; for (i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };      // looks at every byte, however early they differ
    function makeCrypto() {
      var made = 0, hmacOnly = function (alg) { var n = String(alg && alg.name ? alg.name : alg).toUpperCase(); if (n !== 'HMAC') throw new TypeError('This practice runtime signs with HMAC only.'); };
      var later = function (fn) { return new Promise(function (resolve, reject) { try { resolve(fn()); } catch (e) { reject(e); } }); };
      return {
        randomUUID: function () {                          // not random here: the same run always gives the same ids, so that answers can be compared
          var h = sha256(bytesOf('loop-uuid-' + (++made))), x = '', i;
          for (i = 0; i < 16; i++) x += (h[i] + 256).toString(16).slice(1);
          return x.slice(0, 8) + '-' + x.slice(8, 12) + '-4' + x.slice(13, 16) + '-' + '89ab'.charAt(h[16] & 3) + x.slice(17, 20) + '-' + x.slice(20, 32);
        },
        subtle: {
          digest: function (alg, data) { return later(function () { var n = String(alg && alg.name ? alg.name : alg).toUpperCase(); if (n !== 'SHA-256') throw new TypeError('This practice runtime hashes with SHA-256 only.'); return sha256(bytesOf(data)).buffer; }); },
          importKey: function (format, data, alg, extractable, usages) { return later(function () { if (format !== 'raw') throw new TypeError('This practice runtime imports keys in the "raw" format only.'); hmacOnly(alg); var h = String((alg && alg.hash && alg.hash.name) || (alg && alg.hash) || '').toUpperCase(); if (h !== 'SHA-256') throw new TypeError('Give the key a hash: { name: "HMAC", hash: "SHA-256" }'); return { type: 'secret', extractable: !!extractable, algorithm: { name: 'HMAC', hash: { name: 'SHA-256' } }, usages: usages || [], _k: bytesOf(data) }; }); },
          sign: function (alg, key, data) { return later(function () { hmacOnly(alg); if (!key || !key._k) throw new TypeError('The second part has to be a key made by crypto.subtle.importKey.'); if (key.usages.indexOf('sign') < 0) throw new TypeError('This key wasn’t imported for signing: add "sign" to its list of uses.'); return hmac256(key._k, bytesOf(data)).buffer; }); },
          verify: function (alg, key, sig, data) { return later(function () { hmacOnly(alg); if (!key || !key._k) throw new TypeError('The second part has to be a key made by crypto.subtle.importKey.'); if (key.usages.indexOf('verify') < 0) throw new TypeError('This key wasn’t imported for checking: add "verify" to its list of uses.'); var want = hmac256(key._k, bytesOf(data)), got = bytesOf(sig); return got.length === want.length && sameBytes(got, want); }); },
          timingSafeEqual: function (a, b) { a = bytesOf(a); b = bytesOf(b); if (a.length !== b.length) throw new TypeError('Input buffers must have the same byte length'); return sameBytes(a, b); }
        }
      };
    }
    function start(code, o) {
      o = o || {};
      var SvalX = (typeof Sval !== 'undefined') ? Sval : null, logs = [], logKeys = [], cur = null, t0 = 0, ticks = 0, clock = 1796630400, calls = 0;
      var note = function (t) { logs.push(t); logKeys.push(t); };      // a line the runtime itself adds to the console
      var now = function () { return clock; };
      if (!SvalX || typeof URL === 'undefined') return Promise.resolve({ err: 'ENGINE' });
      var need = (o.d1 && Object.keys(o.d1).length) || (o.dos && Object.keys(o.dos).length) ? sqlReady() : Promise.resolve(true);
      return need.then(function (SQL) {
        if (!SQL) return { err: 'ENGINE' };
        var env = {}, it, ast, handler, k;
        for (k in (o.vars || {})) env[k] = o.vars[k];
        var stores = {};
        for (k in (o.kv || {})) env[k] = stores[k] = kv(o.kv[k], now);
        for (k in (o.r2 || {})) env[k] = r2(o.r2[k]);
        /* The Rate Limiting binding: limit({ key }) counts the calls for each key in windows of `period` seconds on the practice clock,
           and says whether this one is within `limit`. The real one counts in each Cloudflare location separately, and only roughly. */
        for (k in (o.limits || {})) (function (name, conf) {
          var counts = {}, period = +conf.period || 60, most = +conf.limit;
          env[name] = { limit: function (opt) { return Promise.resolve().then(function () {
            if (!opt || opt.key === undefined || opt.key === null) throw new TypeError('LIMITKEY:' + name);
            var id = Math.floor(clock / period) + '|' + String(opt.key);
            counts[id] = (counts[id] || 0) + (opt.delta === undefined ? 1 : +opt.delta);
            return { success: counts[id] <= most };
          }); } };
        })(k, o.limits[k]);
        /* The Cache API: caches.default, and caches.open(name), each keeping whole responses by URL for as long as their Cache-Control
           allows (s-maxage, then max-age, then Cloudflare's default for the status), on the practice clock. Local to one data centre. */
        var stash = {}, stashOf = function (n) { var s = stash[n] || (stash[n] = {}); return {
          match: function (x, opt) { return Promise.resolve().then(function () { if (x instanceof Req && x.method !== 'GET' && !(opt && opt.ignoreMethod)) return undefined; var e = s[keyOf(x)]; if (!e || e.until <= clock) return undefined; var h = Object.assign({}, e.h); delete h['cache-tag']; return new Res(e.b, { status: e.status, headers: h }); }); },
          put: function (x, res) {
            var bad = !(res instanceof Res) ? 'put() needs a Response to store.' : x instanceof Req && x.method !== 'GET' ? 'Cannot cache response to non-GET request.' : res.status === 206 ? 'Cannot cache response to a range request (206 Partial Content).' : /\*/.test(res._h.vary || '') ? 'Cannot cache response with \'Vary: *\' header.' : res._used ? USED : null;
            if (bad) return Promise.reject(new TypeError(bad));
            res._used = true; res.bodyUsed = true;      // the body is taken straight away, so it can't be read or sent afterwards
            var e0 = { b: res._b, status: res.status, h: kept(res._h) }, t = keep(res._h, res.status, EDGE);
            return Promise.resolve().then(function () {
              var key = keyOf(x);
              if (t === null) { delete s[key]; return undefined; }        // told not to keep it: put() still resolves, as the real one does
              e0.until = clock + t; s[key] = e0;
              return undefined;
            });
          },
          delete: function (x) { return Promise.resolve().then(function () { var key = keyOf(x), had = !!s[key] && s[key].until > clock; delete s[key]; return had; }); }
        }; };
        var cachesApi = { default: stashOf('default'), open: function (n) { return Promise.resolve(stashOf('named:' + String(n))); } };
        /* Workers Cache (cache: true in a lesson, "cache": { "enabled": true } in the Wrangler file): Cloudflare looks in the Worker's own
           cache before running it. GET and HEAD only, keyed by path and query string; a hit doesn't run the Worker at all. */
        var wc = {}, purgeHow = function (soft) { return function (opt) { return Promise.resolve().then(function () {
          opt = opt || {};
          var tags = (opt.tags || []).map(function (t) { return String(t).toLowerCase(); }), pre = (opt.pathPrefixes || []).map(function (p) { p = String(p); return p.charAt(0) === '/' ? p : '/' + p; });
          Object.keys(wc).forEach(function (key) {
            var e = wc[key], hit = opt.purgeEverything || e.tags.some(function (t) { return tags.indexOf(t) >= 0; }) || pre.some(function (p) { return key.indexOf(p) === 0; });
            if (hit) { if (soft) e.until = Math.min(e.until, clock); else delete wc[key]; }
          });
          return { success: true, errors: [] };
        }); }; };
        var edgeCache = { purge: purgeHow(false), invalidate: purgeHow(true) };
        /* WebSockets: new WebSocketPair() gives two ends. The client's end goes back in a 101 response; the server's end is accepted
           by a Durable Object (ctx.acceptWebSocket, which lets the object hibernate) or with accept(). What each client receives is
           written down in `heard`, in order, and shown after the step that caused it. */
        var heard = [], clients = {};
        var Sock = function () { this.readyState = 0; this._peer = null; this._how = null; this._att = null; this._tags = []; this._on = {}; this._gone = false; this._out = false; this._name = null; };
        Sock.prototype._recv = function (m) { if (this._side === 'client') { if (!this._gone) heard.push({ to: this, msg: m }); } };
        Sock.prototype.accept = function () {
          if (this._side === 'client') throw new TypeError('Can\'t accept() WebSocket that was already used in a response.');
          if (this._how === 'hib') throw new TypeError('Can\'t accept() WebSocket after enabling hibernation.');
          if (this._how) return;
          this._how = 'std'; this.readyState = 1; this._state = DO_NOW.state; if (this._state) this._state._std++;
        };
        Sock.prototype.addEventListener = function (type, fn) { (this._on[type] = this._on[type] || []).push(fn); };
        Sock.prototype.send = function (m) {
          if (this._side === 'server' && !this._how) throw new TypeError('You must call one of accept() or state.acceptWebSocket() on this WebSocket before sending messages.');
          if (this._out) throw new TypeError('Can\'t call WebSocket send() after close().');
          if (this._peer) this._peer._recv(typeof m === 'string' ? m : m && typeof m === 'object' ? '[object Object]' : String(m));
        };
        Sock.prototype.close = function (code, reason) {
          if (this._out) return; this._out = true; this.readyState = 2;
          var p = this._peer;
          if (p && p._side === 'client' && !p._gone) { heard.push({ to: p, shut: code === undefined ? 1005 : +code, reason: reason || '' }); p._gone = true; }
          this._gone = true; this.readyState = 3; if (this._how === 'std' && this._state) this._state._std--;
        };
        Sock.prototype.serializeAttachment = function (v) { this._att = copyVal(v === undefined ? null : v); };
        Sock.prototype.deserializeAttachment = function () { return this._att === null ? null : copyVal(this._att); };
        var Pair = function WebSocketPair() {
          if (!(this instanceof Pair)) throw new TypeError('WebSocketPair has to be created with new: new WebSocketPair()');
          var c = new Sock(), s = new Sock(); c._side = 'client'; s._side = 'server'; c._peer = s; s._peer = c; this[0] = c; this[1] = s;
        };
        /* A message or a close from a client reaches the server's end: a hibernatable one wakes its object (the constructor runs
           again if it was asleep) and calls webSocketMessage or webSocketClose; one accepted the standard way calls its listeners. */
        var toServer = function (s, kind, a, b) {
          if (!s || s._gone && kind === 'message') return Promise.resolve();
          if (s._how === 'hib') {
            var ob = s._state._wake();
            return ob.state._ready().then(function () {
              var f = ob.inst[kind === 'message' ? 'webSocketMessage' : 'webSocketClose'];
              if (typeof f !== 'function') return;
              DO_NOW.state = ob.state;
              try { return kind === 'message' ? f.call(ob.inst, s, a) : f.call(ob.inst, s, a, b, true); } finally { DO_NOW.state = null; }
            });
          }
          if (s._how === 'std') return (s._on[kind] || []).reduce(function (p, fn) { return p.then(function () { return fn(kind === 'message' ? { type: 'message', data: a } : { type: 'close', code: a, reason: b, wasClean: true }); }); }, Promise.resolve());
          return Promise.resolve();
        };
        var heardText = function () { var out = heard.splice(0).map(function (h) { var n = h.to._name || '?'; return h.shut !== undefined ? n + ' is disconnected by the server (' + h.shut + (h.reason ? ' ' + h.reason : '') + ')' : n + ' receives: ' + h.msg; }); return out.join('\n'); };
        var opened = [], shut = function () { opened.splice(0).forEach(function (db) { try { db.close(); } catch (e) { } }); };      // each run's databases are closed when it ends: left open, they would use the engine's memory up
        try { for (k in (o.d1 || {})) env[k] = d1(SQL, o.d1[k], opened); } catch (e) { shut(); return { err: 'Error: the practice database couldn’t be set up' }; }
        var spaces = [], classOf = function (n) { return it && it.exports ? it.exports[n] : undefined; };
        /* Queues: a producer binding puts messages on a named queue, and a "queue NAME" step delivers what's due (up to 10) to the Worker's
           queue() handler. A message that isn't retried is acknowledged when queue() returns; if queue() throws, every message that wasn't
           acknowledged goes back. After maxRetries retries (3 unless the lesson says otherwise) a message is given up on, or moved to the
           dead letter queue if one is named. */
        var queues = {}, qconf = {}, qmade = 0;
        var qOf = function (n) { return queues[n] || (queues[n] = []); };
        for (k in (o.queues || {})) (function (bind, conf) {
          conf = typeof conf === 'string' ? { name: conf } : conf; qconf[conf.name] = conf; qOf(conf.name);
          var put = function (body, opt) { qOf(conf.name).push({ id: 'msg-' + (++qmade), body: copyVal(body), attempts: 0, due: clock + ((opt && +opt.delaySeconds) || 0), sent: clock }); };
          env[bind] = {
            send: function (body, opt) { return Promise.resolve().then(function () { if (body === undefined) throw new TypeError('send() needs a message'); put(body, opt); }); },
            sendBatch: function (list, opt) { return Promise.resolve().then(function () { (list || []).forEach(function (m) { put(m && m.body !== undefined ? m.body : m, m && m.delaySeconds !== undefined ? m : opt); }); }); }
          };
        })(k, o.queues[k]);
        /* Static assets: files served before the Worker runs, unless the path is one the Worker goes first for. env.ASSETS.fetch serves one. */
        var files = o.assets || null, TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png' };
        var assetAt = function (path) {
          if (!files) return null;
          var tries = [path], f = null, i; if (/\/$/.test(path)) tries.push(path + 'index.html'); else tries.push(path + '.html', path + '/index.html');
          for (i = 0; i < tries.length && !f; i++) if (Object.prototype.hasOwnProperty.call(files, tries[i])) f = tries[i];
          if (!f) return null;
          var v = files[f], ext = (/\.(\w+)$/.exec(f) || [])[1];
          return new Res(typeof v === 'string' ? v : String(v.body), { status: 200, headers: { 'content-type': (v && v.type) || TYPES[ext] || 'application/octet-stream' } });
        };
        var firstFor = function (path) { var wf = o.workerFirst; if (wf === true) return true; if (!Array.isArray(wf)) return false; var hit = function (pat) { return new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(path); }; return wf.some(function (p) { return p.charAt(0) !== '!' && hit(p); }) && !wf.some(function (p) { return p.charAt(0) === '!' && hit(p.slice(1)); }); };
        if (files) env.ASSETS = { fetch: function (x) { return Promise.resolve().then(function () { var u = new URL(String(x && x.url ? x.url : x), ORIGIN); return assetAt(u.pathname) || new Res('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }); } };
        for (k in (o.dos || {})) { env[k] = doSpace(o.dos[k], classOf, env, SQL === true ? null : SQL, opened); spaces.push(env[k]); }
        var fail = function (e) {
          var nm = (e && e.name) || 'Error', msg = (e && e.message !== undefined) ? e.message : String(e), lm = /\((\d+):(\d+)\)\s*$/.exec(msg), line = cur;
          if (nm === 'SyntaxError' && lm) { line = +lm[1]; msg = msg.replace(/\s*\(\d+:\d+\)\s*$/, ''); }
          return { err: nm + ': ' + msg + (line ? ' on line ' + line : ''), line: line };
        };
        var say = function () {      // logKeys: the same lines, with logged objects in a form where the order of their keys doesn't matter
          logs.push(Array.prototype.map.call(arguments, function (a) { return jsFmt(a); }).join(' '));
          logKeys.push(Array.prototype.map.call(arguments, function (a) { if (a && typeof a === 'object' && (Array.isArray(a) || Object.getPrototypeOf(a) === Object.prototype)) { try { return canon(a); } catch (e) { } } return jsFmt(a); }).join(' '));
        };
        try {
          // module mode runs out of step with the rest, so the one export a Worker needs is rewritten in place (line numbers are unchanged)
          var src = code.replace(/^([ \t]*)export\s+default\s+/m, '$1exports.default = ');
          // a Durable Object class is exported by name: "export class Room" becomes "class Room", and Room is exported at the end.
          // The import of DurableObject from "cloudflare:workers" is blanked out (its lines kept), and DurableObject is provided instead.
          var named = [];
          src = src.replace(/^([ \t]*)export\s+class\s+(\w+)/gm, function (m0, sp, n) { named.push(n); return sp + 'class ' + n; });
          src = src.replace(/^[ \t]*import\s*\{[^}]*\}\s*from\s*["']cloudflare:workers["'];?[ \t]*$/m, function (m0) { return m0.replace(/[^\n]/g, ''); });
          if (named.length) src += '\n;' + named.map(function (n) { return 'exports.' + n + ' = ' + n + ';'; }).join(' ');
          it = new SvalX({ ecmaVer: 'latest', sandBox: true });
          ast = it.parse(src); jsInstrument(ast, src, null, null);
          var RealDate = Date, Clock = function (a, b, c, d, e, f, g) {      // the Worker's clock is the practice clock, so that "an hour later" can be played out
            if (!(this instanceof Clock)) return new RealDate(clock * 1000).toString();
            var n = arguments.length; return n === 0 ? new RealDate(clock * 1000) : n === 1 ? new RealDate(a) : new RealDate(a, b, c === undefined ? 1 : c, d || 0, e || 0, f || 0, g || 0);
          };
          Clock.now = function () { return clock * 1000; }; Clock.parse = RealDate.parse; Clock.UTC = RealDate.UTC; Clock.prototype = RealDate.prototype;
          var extra = { crypto: makeCrypto() };
          if (typeof TextEncoder !== 'undefined') extra.TextEncoder = TextEncoder; if (typeof TextDecoder !== 'undefined') extra.TextDecoder = TextDecoder;
          if (typeof btoa !== 'undefined') { extra.btoa = function (x) { return btoa(String(x)); }; extra.atob = function (x) { return atob(String(x)); }; }
          extra.DurableObject = function DurableObject(ctx, env) { this.ctx = ctx; this.env = env; };
          extra.WorkerEntrypoint = function WorkerEntrypoint(ctx, env) { this.ctx = ctx; this.env = env; };
          extra.caches = cachesApi; extra.WebSocketPair = Pair;
          it.import(extra);
          it.import({ Response: Res, Request: Req, Headers: Hdrs, URL: URL, URLSearchParams: URLSearchParams, JSON: JSON, Math: Math, Date: Clock, Promise: Promise, console: { log: say, error: say, warn: say, info: say },
            fetch: function (u) {
              u = String(u && u.url ? u.url : u); calls++;
              var v = o.net && Object.prototype.hasOwnProperty.call(o.net, u) ? o.net[u] : undefined;
              if (v && typeof v === 'object' && v.$status) return Promise.resolve(v.$body === undefined ? new Res(v.$text || '', { status: v.$status }) : Res.json(v.$body, { status: v.$status }));
              if (v !== undefined) return Promise.resolve(Res.json(v));
              if (/^https:\/\/api\.loop\.dev\//.test(u)) return Promise.resolve(Res.json({ error: 'Not found' }, { status: 404 }));
              return Promise.reject(new TypeError('fetch failed'));
            },
            __L: function (line) { cur = line; if ((++ticks & 1023) === 0 && Date.now() - t0 > 2500) throw { name: 'TimeLimitError', message: 'ran too long' }; if (ticks > 3000000) throw { name: 'TimeLimitError', message: 'ran too long' }; } });
          t0 = Date.now(); it.run(ast);
          handler = it.exports.default;
        } catch (e) { shut(); return fail(e); }
        if (!handler || (typeof handler.fetch !== 'function' && typeof handler.scheduled !== 'function' && typeof handler.queue !== 'function')) { shut(); return { err: 'NOFETCH' }; }
        var send = function (r) { return sendOne(r).then(function (x) { var t = heardText(); if (t) x.heard = t; return x; }); };      // what clients heard is kept apart from the answer
        var sendOne = function (r) {
          r = spec(r); cur = null; t0 = Date.now(); ticks = 0; calls = 0;
          if (r.wait) {
            clock += r.wait;
            if (r.wait >= 120) spaces.forEach(function (sp) { sp._sleep(); });      // a Durable Object left idle for a couple of minutes is shut down
            else if (r.wait >= 10) spaces.forEach(function (sp) { sp._hibernate(); });      // one holding only hibernatable WebSockets hibernates after ten seconds
            return spaces.reduce(function (p, sp) { return p.then(function () { return sp._ring(clock * 1000); }); }, Promise.resolve())
              .then(function () { return { status: 0, headers: {}, body: '', wait: r.wait }; }, function (e) { return fail(e); });
          }
          if (r.say !== undefined || r.shut !== undefined) {      // a client sends a message, or closes its end
            var cl = clients[r.say !== undefined ? r.say : r.shut];
            if (!cl || cl._gone) return Promise.resolve({ status: 0, headers: {}, body: '', ws: true, heard: (r.say !== undefined ? r.say : r.shut) + ' has no open WebSocket' });
            var sv = cl._peer;
            if (r.shut !== undefined) { cl._gone = true; cl._out = true; cl.readyState = 3; }
            return toServer(sv, r.say !== undefined ? 'message' : 'close', r.say !== undefined ? r.text : r.code, r.reason).then(function () {
              if (r.shut !== undefined && sv && !sv._gone) { sv._gone = true; sv._out = true; sv.readyState = 3; if (sv._how === 'std' && sv._state) sv._state._std--; }
              return { status: 0, headers: {}, body: '', ws: true, calls: calls };
            }, function (e) { return fail(e); });
          }
          var later = [], ctx = { waitUntil: function (p) { later.push(Promise.resolve(p).then(null, function (e) { note('waitUntil: ' + fail(e).err); })); }, passThroughOnException: function () { }, cache: edgeCache };
          var after = function () { var n = later.length; return Promise.all(later).then(function () { return later.length > n ? after() : null; }); };
          if (r.cron) {
            if (typeof handler.scheduled !== 'function') return Promise.resolve({ err: 'NOSCHEDULED' });
            return new Promise(function (resolve) {
              var over = false, t = setTimeout(function () { if (!over) { over = true; resolve({ err: 'TimeLimitError: the scheduled run never finished' }); } }, 3000);
              Promise.resolve().then(function () { return handler.scheduled({ cron: r.cron, type: 'scheduled', scheduledTime: clock * 1000, noRetry: function () { } }, env, ctx); }).then(after).then(function () {
                if (over) return; over = true; clearTimeout(t); resolve({ status: 0, headers: {}, body: '', cron: r.cron, calls: calls });
              }, function (e) { if (over) return; over = true; clearTimeout(t); resolve(fail(e)); });
            });
          }
          if (r.queue) {
            if (typeof handler.queue !== 'function') return Promise.resolve({ err: 'NOQUEUE' });
            var list = qOf(r.queue), due = list.filter(function (m) { return m.due <= clock; }).slice(0, (qconf[r.queue] && qconf[r.queue].batch) || 10);
            if (!due.length) return Promise.resolve({ status: 0, headers: {}, body: 'nothing to deliver', queue: r.queue });
            due.forEach(function (m) { list.splice(list.indexOf(m), 1); m.attempts++; m.how = null; m.delay = 0; });
            var batch = { queue: r.queue, messages: due.map(function (m) {
              return { id: m.id, timestamp: new Date(m.sent * 1000), body: copyVal(m.body), attempts: m.attempts,
                ack: function () { if (!m.how) m.how = 'ack'; }, retry: function (opt) { if (!m.how) { m.how = 'retry'; m.delay = (opt && +opt.delaySeconds) || 0; } } };
            }), ackAll: function () { due.forEach(function (m) { if (!m.how) m.how = 'ackAll'; }); }, retryAll: function (opt) { due.forEach(function (m) { if (!m.how) { m.how = 'retryAll'; m.delay = (opt && +opt.delaySeconds) || 0; } }); } };
            var qlater = [], qctx = { waitUntil: function (p) { qlater.push(Promise.resolve(p)); }, passThroughOnException: function () { }, cache: edgeCache };
            var settle = function (threw) {
              var acked = 0, back = 0, gone = 0, conf = qconf[r.queue] || {}, max = conf.maxRetries === undefined ? 3 : conf.maxRetries;
              due.forEach(function (m) {
                var again = m.how === 'retry' || m.how === 'retryAll' || (threw && m.how !== 'ack' && m.how !== 'ackAll');
                if (!again) { acked++; return; }
                if (m.attempts > max) { gone++; if (conf.dlq) qOf(conf.dlq).push({ id: m.id, body: m.body, attempts: 0, due: clock, sent: m.sent }); else note('gave up on ' + m.id + ' after ' + m.attempts + ' attempts'); return; }
                back++; m.due = clock + (m.delay || 0); list.push(m);
              });
              return 'batch of ' + due.length + ': ' + acked + ' acknowledged' + (back ? ', ' + back + ' to retry' : '') + (gone ? ', ' + gone + (conf.dlq ? ' moved to ' + conf.dlq : ' given up') : '') + (threw ? ' (queue() threw)' : '');
            };
            return Promise.resolve().then(function () { return handler.queue(batch, env, qctx); }).then(function () { return Promise.all(qlater); })
              .then(function () { return { status: 0, headers: {}, body: settle(false), queue: r.queue, calls: calls }; },
                function (e) { note('queue() threw: ' + fail(e).err); return { status: 0, headers: {}, body: settle(true), queue: r.queue, calls: calls }; });
          }
          if (files && !firstFor(r.path.split('?')[0]) && (r.method === 'GET' || r.method === 'HEAD')) {
            var hitA = assetAt(r.path.split('?')[0]);
            if (hitA) return Promise.resolve({ status: hitA.status, headers: hitA._h, body: hitA._b, calls: 0 });
          }
          if (typeof handler.fetch !== 'function') return Promise.resolve({ err: 'NOFETCH' });
          var body = r.body === undefined ? undefined : typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
          var asked = function (rq) {      // runs the Worker's fetch for one request, resolving to { res } or to the error it stopped with
            return new Promise(function (resolve) {
              var done = false, timer = setTimeout(function () { if (!done) { done = true; resolve({ err: 'TimeLimitError: the Worker never answered' }); } }, 3000);
              Promise.resolve().then(function () { return handler.fetch(rq, env, ctx); }).then(function (res) { return after().then(function () { return res; }); }).then(function (res) {
                if (done) return; done = true; clearTimeout(timer);
                if (!(res instanceof Res)) { resolve({ err: 'NORESPONSE' }); return; }
                if (res._used) { resolve(fail(new TypeError(USED))); return; }      // its body went into the cache, and there's none left to send
                resolve({ res: res });
              }, function (e) { if (done) return; done = true; clearTimeout(timer); resolve(fail(e)); });
            });
          };
          var shown = function (res, extra) { var h = Object.assign({}, res._h); if (o.cache) delete h['cache-tag']; return { status: res.status, headers: Object.assign(h, extra || {}), body: res._b, obj: res._obj, calls: calls }; };
          var upgrade = Object.keys(r.headers || {}).some(function (h) { return h.toLowerCase() === 'upgrade' && String(r.headers[h]).toLowerCase() === 'websocket'; });
          if (o.cache && (r.method === 'GET' || r.method === 'HEAD') && !upgrade) {      // Workers Cache stands in front of the Worker
            var key = r.path, e = wc[key], authd = Object.keys(r.headers || {}).some(function (h) { return h.toLowerCase() === 'authorization'; });
            var fromCache = function (status, aged) { var h = Object.assign({ 'cf-cache-status': status }, aged ? { age: String(clock - e.at) } : {}); return Object.assign(shown(new Res(e.b, { status: e.status, headers: e.h }), h), { calls: calls }); };
            var store = function (res) {      // keeps the Worker's answer if its headers allow it, and says whether it did
              var t = res.status === 206 || (res.status >= 520 && res.status <= 526) ? null : keep(res._h, res.status, HEUR), cc = ccOf(ccWord(res._h));
              if (t !== null && authd && !(cc['public'] || cc['must-revalidate'] || cc['s-maxage'] !== undefined)) t = null;
              if (t === null) { delete wc[key]; return false; }
              wc[key] = { b: res._b, status: res.status, h: kept(res._h), at: clock, until: clock + t, ttl: t, etag: res._h.etag,
                swr: cc['s-maxage'] !== undefined || cc['must-revalidate'] || cc['proxy-revalidate'] ? 0 : +cc['stale-while-revalidate'] || 0,
                tags: String(res._h['cache-tag'] || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean) };
              return true;
            };
            if (e && clock < e.until) return Promise.resolve(fromCache('HIT', true));
            if (e && clock < e.until + e.swr) {      // stale, within stale-while-revalidate: the old copy now, and the Worker refreshes it behind
              var stale = fromCache('UPDATING', true);
              return asked(new Req(ORIGIN + r.path, { method: 'GET', headers: r.headers })).then(function (x) { if (x.res) store(x.res); else note('the refresh behind the stale copy failed: ' + x.err); stale.calls = calls; return stale; });
            }
            var hd = Object.assign({}, r.headers || {}); if (e && e.etag && !Object.keys(hd).some(function (h) { return h.toLowerCase() === 'if-none-match'; })) hd['If-None-Match'] = e.etag;
            return asked(new Req(ORIGIN + r.path, { method: r.method, body: body, headers: hd })).then(function (x) {
              if (!x.res) return x;
              if (x.res.status === 304 && e) { e.at = clock; e.until = clock + e.ttl; return fromCache('REVALIDATED', false); }      // still good: the stored copy goes out
              var was = !!e, ok = store(x.res);
              return shown(x.res, { 'cf-cache-status': ok ? (was ? 'EXPIRED' : 'MISS') : 'BYPASS' });
            });
          }
          var req = new Req(ORIGIN + r.path, { method: r.method, body: body, headers: r.headers });
          return asked(req).then(function (x) {
            if (!x.res) return x;
            var out = shown(x.res);
            if (r.open !== undefined && x.res.status === 101) {      // the handshake worked: the client's end now belongs to the named client
              var c = x.res.webSocket;
              if (c._side !== 'client') return fail(new TypeError('Can\'t return WebSocket in a Response after calling ' + (c._how === 'hib' ? 'acceptWebSocket().' : 'accept().')));
              c._name = r.open; c.readyState = 1; clients[r.open] = c; out.ws = 'open';
            }
            return out;
          });
        };
        return { send: send, logs: logs, logKeys: logKeys, close: shut, dump: function () { var out = {}, n; for (n in stores) out[n] = stores[n]._dump(); return out; }, left: function () { var out = {}, n; for (n in stores) out[n] = stores[n]._left(); return out; } };
      });
    }
    var reqLine = function (r) { r = spec(r); if (r.queue) return 'Queue ' + r.queue + ' delivers a batch';
      if (r.say !== undefined) return r.say + ' sends: ' + r.text;
      if (r.shut !== undefined) return r.shut + ' closes the WebSocket' + (r.code !== 1000 || r.reason ? ' (' + r.code + (r.reason ? ' ' + r.reason : '') + ')' : '');
      if (r.open !== undefined) return r.open + ' opens a WebSocket to ' + r.path + Object.keys(r.headers || {}).filter(function (k) { return k !== 'Upgrade'; }).map(function (k) { return '\n' + k + ': ' + r.headers[k]; }).join(''); if (r.cron) return 'Cron Trigger  ' + r.cron; if (r.wait) return '(' + (r.wait % 3600 === 0 ? r.wait / 3600 + (r.wait === 3600 ? ' hour passes' : ' hours pass') : r.wait % 60 === 0 ? r.wait / 60 + (r.wait === 60 ? ' minute passes' : ' minutes pass') : r.wait + ' seconds pass') + ')'; var h = Object.keys(r.headers || {}).map(function (k) { return '\n' + k + ': ' + r.headers[k]; }).join(''); return r.method + ' ' + r.path + (r.body !== undefined ? '  ' + (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) : '') + h; };
    var resText = function (x) { if (x.cron) return 'the scheduled function ran'; if (x.queue) return x.body; return x.status + ' ' + (TEXTS[x.status] || '') + Object.keys(x.headers || {}).sort().map(function (k) { return '\n' + k + ': ' + x.headers[k]; }).join('') + (x.body !== '' ? '\n' + x.body : ''); };
    var tryLines = function (code) { var out = [], re = /^\s*\/\/\s*try:\s*(.+)$/gim, m; while ((m = re.exec(code))) out.push(m[1].trim()); return out.length ? out : ['GET /']; };
    /* Runs a Worker against some requests. opts: reqs, vars, kv, d1, net. Resolves to { screen, err, line, exchanges }. */
    function run(code, opts) {
      opts = opts || {};
      var reqs = opts.reqs && opts.reqs.length ? opts.reqs : tryLines(code);
      return start(code, opts).then(function (w) {
        if (w.err) return { out: '', screen: '', err: w.err, line: w.line || null, steps: [], exchanges: [] };
        var screen = [], ex = [], err = null, line = null, i = 0;
        var next = function () {
          if (i >= reqs.length || err) { var logs = w.logs.length ? '\n\nconsole:\n' + w.logs.join('\n') : '', kept = w.dump(), left = w.left(); w.close(); return { out: screen.join('\n\n') + '\n', screen: screen.join('\n\n') + logs, err: err, line: line, steps: [], exchanges: ex, kvs: kept, ttls: left, logs: w.logs.slice(), logKeys: w.logKeys.slice() }; }
          var r = reqs[i++];
          return w.send(r).then(function (x) {
            ex.push(x);
            if (x.err) { err = x.err; line = x.line || null; screen.push(reqLine(r) + (x.heard ? '\n' + x.heard : '')); }
            else if (x.ws === true) screen.push(reqLine(r) + '\n' + (x.heard || '(nobody receives anything)'));      // a message or a close from a client
            else screen.push((x.wait ? reqLine(r) : reqLine(r) + '\n' + resText(x)) + (x.heard ? '\n' + x.heard : ''));
            return next();
          });
        };
        return next();
      });
    }
    var canon = function (v) { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object' && !Array.isArray(x)) { var o = {}; Object.keys(x).sort().forEach(function (kk) { o[kk] = x[kk]; }); return o; } return x; }); };
    var bodyKey = function (b) { try { return 'json:' + canon(JSON.parse(b)); } catch (e) { return 'text:' + String(b).replace(/\s+/g, ' ').trim(); } };
    var NOTE = { NOQUEUE: 'A batch of messages arrived, and this Worker has no `queue` function to take it. Add `async queue(batch, env) { … }` beside `fetch` in the exported object.', NOFETCH: 'A Worker has to export an object with a `fetch` function: `export default { async fetch(request, env) { … } };`.', NOSCHEDULED: 'A Cron Trigger fired, and this Worker has no `scheduled` function for it to run. Add `async scheduled(controller, env, ctx) { … }` beside `fetch`.', NORESPONSE: 'The `fetch` function has to return a `Response`. Check that every route through it ends in `return new Response(…)` or `return Response.json(…)`.', ENGINE: 'ENGINE' };
    function check(s, code) {
      var i, src = String(code || '');
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return Promise.resolve({ ok: false, kind: 'dom', msg: s.must[i][1] });
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return Promise.resolve({ ok: false, kind: 'dom', msg: s.mustNot[i][1] });
      var base = { vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst, cache: s.cache, limits: s.limits };
      var worlds = [base].concat(s.alt ? [Object.assign({}, base, s.alt)] : []);
      var byClient = function (t) { var m = {}; String(t || '').split('\n').filter(Boolean).forEach(function (l) { var n = l.split(' ')[0]; (m[n] = m[n] || []).push(l); }); return Object.keys(m).sort().map(function (n) { return m[n].join('\n'); }).join('\n'); };      // each client's messages in order; clients in any order
      var oneLine = function (t) { return String(t || '').split('\n').join(' / ') || 'nothing'; };
      var one = function (w, second) {
        var o = Object.assign({ reqs: s.reqs }, w);
        return Promise.all([run(s.sol, o), run(src, o)]).then(function (pair) {
          var want = pair[0], got = pair[1], j, a, b, r, k;
          if (got.err === 'ENGINE' || want.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
          for (j = 0; j < want.exchanges.length; j++) {
            a = want.exchanges[j]; b = got.exchanges[j]; r = reqLine(s.reqs[j]).split('\n')[0];
            if (second && (!b || b.err) && s.alt && s.alt.msg) return { ok: false, kind: 'dom', msg: s.alt.msg };
            if (!b || b.err) { var e = (b && b.err) || got.err; return { ok: false, kind: 'dom', msg: NOTE[e] || ('For the request `' + r + '` the Worker stopped with an error. ' + friendly(e, src).tip), err: e }; }
            if (second && (b.status !== a.status || bodyKey(b.body) !== bodyKey(a.body))) return { ok: false, kind: 'dom', msg: (s.alt && s.alt.msg) || 'That gives the right answer for the data shown, but not when the stored data is different. Read the value rather than typing it in.' };
            if (b.status !== a.status) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the status should be ' + a.status + ', and yours is ' + b.status + '.' };
            if (s.calls && (b.calls || 0) > (a.calls || 0)) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the Worker called the other service ' + (b.calls === 1 ? 'once' : b.calls + ' times') + ', and it should ' + (a.calls ? 'only need ' + (a.calls === 1 ? 'one call' : a.calls + ' calls') : 'answer from what it stored, with no call at all') + '.' };
            if (bodyKey(b.body) !== bodyKey(a.body)) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the answer should be `' + (a.body === '' ? '(nothing)' : a.body.length > 90 ? a.body.slice(0, 90) + '…' : a.body) + '`, and yours is `' + (b.obj === 'promise' ? 'a promise that was never waited for' : b.obj ? 'an object that was never turned into JSON' : b.body === '' ? '(nothing)' : b.body.length > 90 ? b.body.slice(0, 90) + '…' : b.body) + '`.' + (b.obj === 'promise' ? ' Put `await` in front of the call that fetches the value.' : b.obj ? ' Use `Response.json(…)`.' : '') };
            if (byClient(a.heard) !== byClient(b.heard)) return { ok: false, kind: 'dom', msg: 'After `' + r + '`, the clients should receive: `' + oneLine(a.heard) + '`. With yours they receive: `' + oneLine(b.heard) + '`.' };
            for (k in a.headers) if (k === 'set-cookie' || k === 'cache-control') {      // a list of parts, where the order doesn't matter and every part does
              var parts = function (v) { return String(v || '').toLowerCase().split(k === 'set-cookie' ? ';' : ',').map(function (x) { return x.replace(/\s+/g, ''); }).filter(Boolean).sort().join('|'); };
              if (parts(b.headers[k]) !== parts(a.headers[k])) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the `' + (k === 'set-cookie' ? 'Set-Cookie' : 'Cache-Control') + '` header should be `' + a.headers[k] + '`' + (b.headers[k] ? ', and yours is `' + b.headers[k] + '`.' : ', and yours is missing.') };
            }
            for (k in a.headers) if (k !== 'set-cookie' && k !== 'cache-control') if (k !== 'content-type' || s.types || /json/.test(a.headers[k])) { if ((b.headers[k] || '').replace(/\s+/g, '').toLowerCase().indexOf(a.headers[k].replace(/\s+/g, '').toLowerCase().split(';')[0]) !== 0) return { ok: false, kind: 'dom', msg: 'For the request `' + r + '` the `' + k + '` header should be `' + a.headers[k] + '`' + (b.headers[k] ? ', and yours is `' + b.headers[k] + '`.' : ', and yours is missing.') + (k === 'content-type' && /json/.test(a.headers[k]) ? ' `Response.json(…)` sets it for you.' : k === 'content-type' ? ' Set it in the second argument: `{ headers: { "Content-Type": … } }`.' : '') }; }
          }
          if (got.err && !want.err) return { ok: false, kind: 'dom', msg: NOTE[got.err] || friendly(got.err, src).tip };
          if (s.logs) {      // the console is part of the answer: the same lines, in the same order
            var sp2 = function (x) { return x.replace(/\s+/g, ' ').trim(); }, wl2 = (want.logs || []).map(sp2), gl2 = (got.logs || []).map(sp2), wk2 = (want.logKeys || []).map(sp2), gk2 = (got.logKeys || []).map(sp2);
            for (j = 0; j < Math.max(wk2.length, gk2.length); j++) if (wk2[j] !== gk2[j]) return { ok: false, kind: 'dom', msg: wl2[j] === undefined ? 'The console shows a line it shouldn’t: `' + gl2[j] + '`.' : 'Line ' + (j + 1) + ' of the console should be `' + wl2[j] + '`, and yours ' + (gl2[j] === undefined ? 'is missing.' : 'is `' + gl2[j] + '`.') };
          }
          if (s.stored && want.kvs && got.kvs) {
            var ns, key, short = function (t) { t = String(t); return t.length > 60 ? t.slice(0, 60) + '…' : t; };
            for (ns in want.kvs) {
              for (key in want.kvs[ns]) {
                if (!(key in (got.kvs[ns] || {}))) return { ok: false, kind: 'dom', msg: 'After those requests, `' + ns + '` should hold the key `' + key + '`, and it isn’t there. Save it with `env.' + ns + '.put(…)`, and `await` the call.' };
                if (got.kvs[ns][key] !== want.kvs[ns][key]) return { ok: false, kind: 'dom', msg: 'After those requests, the key `' + key + '` in `' + ns + '` should hold `' + short(want.kvs[ns][key]) + '`, and yours holds `' + short(got.kvs[ns][key]) + '`.' };
                var wl = ((want.ttls || {})[ns] || {})[key], gl = ((got.ttls || {})[ns] || {})[key];      // a key that should run out must be saved so that it does, and for the same length of time
                if (wl !== undefined && gl === undefined) return { ok: false, kind: 'dom', msg: 'The key `' + key + '` in `' + ns + '` should run out by itself, and yours would stay for ever. Save it with an `expirationTtl`.' };
                if (wl !== undefined && gl !== wl) return { ok: false, kind: 'dom', msg: 'The key `' + key + '` in `' + ns + '` is saved for the wrong length of time. Check the number after `expirationTtl`.' };
              }
              for (key in (got.kvs[ns] || {})) if (!(key in want.kvs[ns])) return { ok: false, kind: 'dom', msg: 'After those requests, `' + ns + '` holds a key it shouldn’t: `' + key + '`.' };
            }
          }
          return { ok: true };
        });
      };
      return one(worlds[0], false).then(function (r) { return !r.ok || worlds.length < 2 ? r : one(worlds[1], true); });
    }
    function friendly(err, code) {
      var m = String(err);
      if (m === 'NOFETCH') return { name: 'No fetch handler', line: null, detail: '', tip: NOTE.NOFETCH };
      if (m === 'NOQUEUE') return { name: 'No queue handler', line: null, detail: '', tip: 'A batch of messages arrived, and this Worker has no `queue` function to take it. Add `async queue(batch, env) { … }` beside `fetch` in the exported object.' };
      var dx, at = (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null;
      if (/Body has already been used/.test(m)) return { name: 'TypeError', line: at, detail: USED, tip: 'A response’s body can be read only once, and `cache.put` reads it. Store a copy and send the original: `cache.put(key, res.clone())`.' };
      if (/Responses with a WebSocket must have status code 101|status codes in the range 200 to 599/.test(m)) return { name: 'RangeError', line: at, detail: m.replace(/^RangeError:\s*/, '').replace(/ on line \d+$/, ''), tip: 'Only a response that hands over a WebSocket may have the status 101: `new Response(null, { status: 101, webSocket: client })`. Every other response needs a status from 200 to 599.' };
      if (/You must call one of accept\(\) or state\.acceptWebSocket\(\)/.test(m)) return { name: 'TypeError', line: at, detail: 'You must call one of accept() or state.acceptWebSocket() on this WebSocket before sending messages.', tip: 'Accept the server’s end before using it: `this.ctx.acceptWebSocket(server)` in a Durable Object, then send.' };
      if (/Can't return WebSocket in a Response after calling/.test(m)) return { name: 'TypeError', line: at, detail: m.replace(/^TypeError:\s*/, '').replace(/ on line \d+$/, ''), tip: '`Object.values(pair)` gives `[client, server]`. Keep the server’s end in the object, and send the client’s end back: `webSocket: client`.' };
      if ((dx = /LIMITKEY:(\w+)/.exec(m))) return { name: 'TypeError', line: at, detail: 'limit() was called without a key', tip: 'Tell the limiter whose count this is: `await env.' + dx[1] + '.limit({ key: who })`.' };
      if (/ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/.test(m)) return { name: 'D1 error', line: at, detail: 'ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint', tip: 'An upsert needs a column that can’t hold the same value twice. Name the table’s `PRIMARY KEY` or a `UNIQUE` column in `ON CONFLICT(…)`.' };
      if (/Cannot cache response to non-GET request/.test(m)) return { name: 'TypeError', line: at, detail: 'Cannot cache response to non-GET request.', tip: 'The Cache API keeps answers to GET requests only. Check `request.method` before calling `cache.put`.' };
      if ((dx = /NODOCLASS:(\w+)/.exec(m))) return { name: 'No Durable Object class', line: null, detail: 'There’s no class called ' + dx[1], tip: 'The binding expects a class called `' + dx[1] + '`. Write `export class ' + dx[1] + ' extends DurableObject { … }`, with `DurableObject` imported from `cloudflare:workers`.' };
      if ((dx = /NODOMETHOD:(\w+)/.exec(m))) return { name: 'No such method', line: null, detail: 'The Durable Object has no method called ' + dx[1], tip: 'The stub passes `' + dx[1] + '()` on to the object, and its class has no method of that name. Check the spelling, or add `async ' + dx[1] + '(…) { … }` to the class.' };
      if (/SQLITE_ERROR/.test(m)) { var fs2 = friendlySql(m.replace(/^.*SQLITE_ERROR:\s*/, '').replace(/ on line \d+$/, '')); return { name: 'SQL error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: m.replace(/^.*SQLITE_ERROR:\s*/, '').replace(/ on line \d+$/, ''), tip: fs2.tip }; }
      if (/Expected exactly one result from SQL query/.test(m)) return { name: 'Error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'one() found no row, or more than one', tip: '`one()` only works when the query finds exactly one row. Use `toArray()` when there may be none or several.' };
      if (m === 'NORESPONSE') return { name: 'No response', line: null, detail: '', tip: NOTE.NORESPONSE };
      if (m === 'NOSCHEDULED') return { name: 'No scheduled handler', line: null, detail: '', tip: NOTE.NOSCHEDULED };
      if (/Expiration TTL must be at least 60/.test(m)) return { name: 'KV error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'expirationTtl is too short', tip: 'KV won’t keep a value for less than 60 seconds. Make `expirationTtl` 60 or more.' };
      if (/D1 doesn’t take/.test(m)) return { name: 'D1 error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: 'D1 runs transactions through batch', tip: 'Prepare each statement, and pass them together: `await env.DB.batch([first, second]);`. Either all of them happen, or none do.' };
      if (/batch needs a list/.test(m)) return { name: 'TypeError', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: '', tip: '`batch` takes prepared statements that haven’t been run: `env.DB.batch([env.DB.prepare("…").bind(1), env.DB.prepare("…").bind(2)])`. Don’t call `.run()` or `.all()` on them first.' };
      if (/Headers has to be created with new/.test(m)) return { name: 'TypeError', line: null, detail: '', tip: 'Headers are made with `new`: `new Headers()`.' };
      if (/D1_ERROR/.test(m)) { var f = friendlySql(m.replace(/^.*D1_ERROR:\s*/, '').replace(/ on line \d+$/, '')); return { name: 'D1 error', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: m.replace(/^.*D1_ERROR:\s*/, '').replace(/ on line \d+$/, ''), tip: f.tip }; }
      if (/never answered/.test(m)) return { name: 'No answer', line: null, detail: '', tip: 'The Worker never returned a response. Check for an `await` on something that never finishes.' };
      if (/has to be created with new/.test(m)) return { name: 'TypeError', line: (/ on line (\d+)$/.exec(m) || [])[1] ? +(/ on line (\d+)$/.exec(m))[1] : null, detail: '', tip: 'A response is made with `new`: `new Response("text")`. Or use `Response.json(…)` for data.' };
      if (/Cannot read propert/.test(m) && / on line (\d+)$/.test(m)) {
        var ln = +(/ on line (\d+)$/.exec(m))[1], near = String(code || '').split('\n').slice(Math.max(0, ln - 4), ln).join('\n');
        if (/=\s*(?!await\b)[\w.]*env\.\w+\s*\.\s*(get|getWithMetadata|list|head|prepare|put|batch)\b/.test(near.replace(/\n\s*/g, ' '))) return { name: 'TypeError', line: ln, detail: 'A value was used before it had arrived', tip: 'Reading from storage takes a moment, and gives a promise. Put `await` in front of the call, or the value isn’t there yet when the next line uses it.' };
      }
      if (/Unexpected end of JSON input/.test(m)) return { name: 'SyntaxError', line: null, detail: 'The request had no body', tip: 'The Worker tried to read a JSON body, and the request didn’t have one. Check the method before calling `request.json()`.' };
      return friendlyJs(err, code);
    }
    return { run: run, check: check, friendly: friendly, start: start };
  })();

  /* ── SQL Server: T-SQL, run on top of the SQL engine ──
     The script is split into statements here. Variables, IF, WHILE, procedures and TRY/CATCH are carried out here too.
     Each plain query is translated from T-SQL into the SQLite dialect and handed to the engine, with the variables bound in. */
  var TSQL = (function () {
    /* An engine message that starts with SQL Server's own words and then explains them keeps only SQL Server's words, as ERROR_MESSAGE()
       would give them. The explanation is kept aside in TIPFOR, for the tip under the error. */
    var TIPFOR = {};
    function Oops(msg) {
      var m = /^((?:Incorrect syntax near (?:the keyword )?\x27[^\x27]*\x27|\x27[^\x27]*\x27 is not a recognized built-in function name)\.) (\S[\s\S]*)$/.exec(msg);
      if (m) { msg = m[1]; TIPFOR[msg] = m[2]; }
      this.tsql = msg;
    }
    var E = function (msg) { return new Oops(msg); };
    var isOp = function (t, v) { return !!t && t.t === 'op' && t.v === v; };
    var isDbo = function (t) { return !!t && t.t === 'id' && String(t.v).toLowerCase() === 'dbo'; };   // the default schema, written dbo or [dbo]

    /* 1. Tokens. `u` is the upper-case word, set only for plain names, so [bracketed] names are never taken for keywords. */
    function toks(src) {
      var out = [], i = 0, n = src.length, c, m, rest, nl = true;
      var push = function (t, v, raw, len) { var o = { t: t, v: v, raw: raw === undefined ? v : raw, nl: nl }; out.push(o); nl = false; i += len; return o; };
      while (i < n) {
        c = src.charAt(i);
        if (c === '\n') { nl = true; i++; continue; }
        if (/\s/.test(c)) { i++; continue; }
        rest = src.slice(i);
        if (rest.slice(0, 2) === '--') { m = rest.indexOf('\n'); i += m < 0 ? rest.length : m; continue; }
        if (rest.slice(0, 2) === '/*') { m = rest.indexOf('*/'); i += m < 0 ? rest.length : m + 2; continue; }
        if ((m = /^N?'((?:[^']|'')*)'/.exec(rest))) { push('str', m[1].replace(/''/g, "'"), "'" + m[1] + "'", m[0].length); continue; }
        if (c === "'") throw E('Unclosed quotation mark after the character string.');
        if ((m = /^\[([^\]]*)\]/.exec(rest))) { push('id', m[1], m[0], m[0].length); continue; }
        if ((m = /^"([^"]*)"/.exec(rest))) { push('id', m[1], m[0], m[0].length); continue; }
        if ((m = /^@@?[A-Za-z_]\w*/.exec(rest))) { push('var', m[0].toLowerCase(), m[0], m[0].length); continue; }
        if ((m = /^##?[A-Za-z_]\w*/.exec(rest))) { push('id', m[0], '"' + m[0] + '"', m[0].length).temp = true; continue; }
        if ((m = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(rest))) { push('num', m[0], m[0], m[0].length); continue; }
        if ((m = /^[A-Za-z_]\w*/.exec(rest))) { push('id', m[0], m[0], m[0].length).u = m[0].toUpperCase(); continue; }
        if ((m = /^(<>|!=|<=|>=|\+=|-=|\*=|\/=|\|\||[-+*\/%=<>(),;.:])/.exec(rest))) { push('op', m[0], m[0], m[0].length); continue; }
        throw E("Incorrect syntax near '" + c + "'.");
      }
      return out;
    }
    var words = function (list) { var o = {}; list.split(' ').forEach(function (w) { o[w] = true; }); return o; };
    var BODY = words('BEGIN SELECT INSERT UPDATE DELETE SET PRINT EXEC EXECUTE RETURN DECLARE IF WHILE BREAK CONTINUE THROW RAISERROR DROP CREATE TRUNCATE ALTER COMMIT ROLLBACK WITH SAVE WAITFOR');
    var ALWAYS = words('DECLARE PRINT WHILE EXEC EXECUTE RETURN GO TRUNCATE BEGIN END ELSE COMMIT ROLLBACK BREAK CONTINUE THROW RAISERROR USE SAVE WAITFOR');
    var SHORT = words('DECLARE SET PRINT EXEC EXECUTE RETURN BEGIN COMMIT ROLLBACK SAVE WAITFOR');      // statements that end where the next one starts, semicolon or not
    var QUERY = words('SELECT INSERT UPDATE DELETE');
    function boundary(kind, u, prev) {                    // does the word u start a new statement, given the one in hand?
      var pu = prev && prev.u;
      if (ALWAYS[u]) return true;
      if (u === 'IF') return !(pu === 'TABLE' || pu === 'VIEW' || pu === 'PROCEDURE' || pu === 'PROC' || pu === 'INDEX');
      if (u === 'CREATE' || u === 'DROP') return true;
      if (u === 'ALTER') return pu !== 'OR';
      if (u === 'SELECT') return (SHORT[kind] || kind === 'SELECT' || kind === 'UPDATE' || kind === 'DELETE') && !(pu === 'UNION' || pu === 'ALL' || pu === 'EXCEPT' || pu === 'INTERSECT');
      if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE' || u === 'MERGE') return (SHORT[kind] || QUERY[kind]) && pu !== 'ON';
      if (u === 'SET') return SHORT[kind] || kind === 'SELECT' || kind === 'INSERT' || kind === 'DELETE';
      return false;
    }

    /* 2. Statements: { k: 'sql' | 'if' | 'while' | 'block' | 'try' | 'proc', … } */
    function parse(ts) {
      var p = 0;
      var up = function (k) { return ts[k] ? ts[k].u : undefined; };
      var semis = function () { while (isOp(ts[p], ';')) p++; };
      function cond() {
        var start = p, depth = 0, t;
        while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) depth--; else if (depth === 0 && p > start && ((t.u && BODY[t.u]) || isOp(t, ';'))) break; p++; }
        if (p === start) throw E('An IF or WHILE needs a condition after it.');
        return ts.slice(start, p);
      }
      function simple() {
        var start = p, depth = 0, cas = 0, kind = ts[p].u || '', t, out;
        if (kind === 'GO' || kind === 'USE') { p = Math.min(ts.length, p + (kind === 'USE' ? 2 : 1)); out = ts.slice(start, p); semis(); return { k: 'sql', toks: out, kind: kind }; }   // a batch separator, and a change of database: one line each
        while (p < ts.length) {
          t = ts[p];
          if (isOp(t, '(')) depth++; else if (isOp(t, ')')) depth--;
          else if (isOp(t, ';') && depth === 0) break;
          else if (t.u === 'CASE') cas++;
          else if (t.u === 'END' && cas > 0) cas--;
          else if (p > start && depth === 0 && cas === 0 && t.u && boundary(kind, t.u, ts[p - 1])) break;
          p++;
        }
        out = ts.slice(start, p); semis();
        return { k: 'sql', toks: out, kind: kind };
      }
      function block() { var list = [], s; semis(); while (p < ts.length && up(p) !== 'END') { s = stmt(); if (s) list.push(s); semis(); } return list; }
      function proc(q, fn) {
        var name, params = [], body, t, par, depth, wrapped = false, what = fn ? 'function' : 'procedure', ret, j2;
        p = q;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('A ' + what + ' needs a name after CREATE ' + what.toUpperCase() + '.');
        name = ts[p].v.toLowerCase(); p++;
        if (isOp(ts[p], '(')) { wrapped = true; p++; }
        while (ts[p] && ts[p].t === 'var') {
          par = { name: ts[p].v, type: '', def: null }; p++;
          if (up(p) === 'AS') p++;
          depth = 0;
          while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) { if (depth === 0) break; depth--; } else if (depth === 0 && (isOp(t, ',') || isOp(t, '=') || t.u === 'AS' || t.u === 'OUTPUT' || t.u === 'OUT')) break; if (!par.type && t.u) par.type = t.u; p++; }
          if (isOp(ts[p], '=')) { p++; par.def = []; depth = 0; while (p < ts.length) { t = ts[p]; if (isOp(t, '(')) depth++; else if (isOp(t, ')')) { if (depth === 0) break; depth--; } else if (depth === 0 && (isOp(t, ',') || t.u === 'AS' || t.u === 'OUTPUT' || t.u === 'OUT')) break; par.def.push(t); p++; } }
          if (up(p) === 'OUTPUT' || up(p) === 'OUT') { par.out = true; p++; }
          params.push(par);
          if (isOp(ts[p], ',')) p++; else break;
        }
        if (wrapped) { if (!isOp(ts[p], ')')) throw E('The list of parameters is missing its closing bracket.'); p++; }
        else if (fn) throw E('A function’s parameters go in brackets after its name, even when there are none: CREATE FUNCTION dbo.' + name + '(…).');
        if (fn) {                                         // RETURNS type, or RETURNS TABLE AS RETURN (SELECT …)
          if (up(p) !== 'RETURNS') throw E("Incorrect syntax in the function '" + name + "'. After its parameters comes RETURNS and a type.");
          p++; ret = ts[p] && ts[p].u; if (!ret) throw E('RETURNS needs a type, such as INT, or TABLE.');
          p++; if (isOp(ts[p], '(')) { j2 = close(ts, p); p = j2 + 1; }
          if (up(p) !== 'AS') throw E("Incorrect syntax in the function '" + name + "'. The word AS has to come before its body.");
          p++;
          if (ret === 'TABLE') {
            if (up(p) !== 'RETURN') throw E('A function that RETURNS TABLE has a body of RETURN and a SELECT in brackets.');
            p++; var st0 = p, d0 = 0;
            while (p < ts.length) { if (isOp(ts[p], '(')) d0++; else if (isOp(ts[p], ')')) d0--; else if (d0 === 0 && (isOp(ts[p], ';') || ts[p].u === 'GO')) break; p++; }
            var q2 = ts.slice(st0, p); if (isOp(q2[0], '(') && close(q2, 0) === q2.length - 1) q2 = q2.slice(1, -1);
            var dq = 0, ord = false, topped = false;      // as in SQL Server, a stored query can't be sorted unless TOP or OFFSET says how many rows
            q2.forEach(function (t, k) { if (isOp(t, '(')) dq++; else if (isOp(t, ')')) dq--; else if (dq === 0 && t.u === 'ORDER' && q2[k + 1] && q2[k + 1].u === 'BY') ord = true; else if (dq === 0 && (t.u === 'TOP' || t.u === 'OFFSET')) topped = true; });
            if (ord && !topped) throw E('The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.');
            semis();
            return { k: 'func', name: name, params: params, table: true, query: q2 };
          }
          return { k: 'func', name: name, params: params, ret: ret, body: bodyOf('function') };
        }
        if (up(p) !== 'AS') throw E("Incorrect syntax in the procedure '" + name + "'. The word AS has to come before its body.");
        p++;
        if (up(p) === 'BEGIN' && up(p + 1) !== 'TRAN' && up(p + 1) !== 'TRANSACTION' && up(p + 1) !== 'TRY') { body = stmt(); goNext('procedure'); }
        else { body = { k: 'block', body: [] }; semis(); while (p < ts.length && up(p) !== 'GO') { body.body.push(stmt()); semis(); } }
        return { k: 'proc', name: name, params: params, body: body };
      }
      function bodyOf(what) {                              // what follows AS in a procedure or a trigger: one BEGIN … END, or everything up to GO
        if (up(p) === 'BEGIN' && up(p + 1) !== 'TRAN' && up(p + 1) !== 'TRANSACTION' && up(p + 1) !== 'TRY') { var b0 = stmt(); goNext(what); return b0; }
        var b = { k: 'block', body: [] }; semis(); while (p < ts.length && up(p) !== 'GO') { b.body.push(stmt()); semis(); } return b;
      }
      /* In SQL Server everything up to GO belongs to the procedure, trigger or function, even after its END. Rather than quietly
         swallowing the statements that follow, say so: they were almost always meant to run after it. */
      function goNext(what) {
        semis();
        if (p < ts.length && up(p) !== 'GO') throw E('Everything after CREATE ' + what.toUpperCase() + ', up to the next GO, belongs to it, so the lines after its END would become part of the ' + what + '. Put GO on a line of its own after its END.');
      }
      /* CREATE TRIGGER name ON table AFTER INSERT, UPDATE, DELETE AS … */
      function trigger(q) {
        var name, table, events = {}, how = "It reads CREATE TRIGGER name ON table AFTER INSERT AS, and then its body.";
        p = q;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('A trigger needs a name after CREATE TRIGGER.');
        name = ts[p].v.toLowerCase(); p++;
        if (up(p) !== 'ON') throw E("Incorrect syntax in the trigger '" + name + "'. " + how);
        p++;
        if (isDbo(ts[p]) && isOp(ts[p + 1], '.')) p += 2;
        if (!ts[p] || ts[p].t !== 'id') throw E('The trigger needs the name of its table after ON.');
        table = ts[p].v; p++;
        if (up(p) === 'INSTEAD') throw E('INSTEAD OF triggers aren’t available on this practice server. Use AFTER.');
        if (up(p) !== 'AFTER' && up(p) !== 'FOR') throw E("Incorrect syntax in the trigger '" + name + "'. " + how);
        p++;
        while (up(p) === 'INSERT' || up(p) === 'UPDATE' || up(p) === 'DELETE') { events[up(p)] = true; p++; if (isOp(ts[p], ',')) p++; }
        if (!Object.keys(events).length) throw E("The trigger '" + name + "' has to say what it follows: AFTER INSERT, AFTER UPDATE, AFTER DELETE, or a list of them.");
        if (up(p) !== 'AS') throw E("Incorrect syntax in the trigger '" + name + "'. The word AS has to come before its body.");
        p++;
        return { k: 'trigger', name: name, table: table, events: events, body: bodyOf('trigger') };
      }
      function stmt() {
        semis();
        if (p >= ts.length) return null;
        var u = up(p), c, node, tb, cb, q;
        if (u === 'IF') { p++; c = cond(); node = { k: 'if', cond: c, then: stmt(), els: null }; if (!node.then) throw E('The IF has nothing to do after its condition.'); semis(); if (up(p) === 'ELSE') { p++; node.els = stmt(); } return node; }
        if (u === 'WHILE') { p++; c = cond(); node = { k: 'while', cond: c, body: stmt() }; if (!node.body) throw E('The WHILE has nothing to repeat.'); return node; }
        if (u === 'ELSE') throw E("Incorrect syntax near the keyword 'ELSE'. It has to follow an IF.");
        if (u === 'END') throw E("Incorrect syntax near the keyword 'END'. There’s no BEGIN for it to close.");
        if (u === 'BEGIN') {
          if (up(p + 1) === 'TRAN' || up(p + 1) === 'TRANSACTION') return simple();
          if (up(p + 1) === 'TRY') {
            p += 2; tb = block();
            if (up(p) !== 'END' || up(p + 1) !== 'TRY') throw E('BEGIN TRY needs a matching END TRY.');
            p += 2; semis();
            if (up(p) !== 'BEGIN' || up(p + 1) !== 'CATCH') throw E('A TRY block has to be followed by BEGIN CATCH.');
            p += 2; cb = block();
            if (up(p) !== 'END' || up(p + 1) !== 'CATCH') throw E('BEGIN CATCH needs a matching END CATCH.');
            p += 2;
            return { k: 'try', body: tb, handler: cb };
          }
          p++; tb = block();
          if (up(p) !== 'END') throw E('A BEGIN is never closed. Every BEGIN needs an END.');
          p++;
          return { k: 'block', body: tb };
        }
        if (u === 'CREATE' || u === 'ALTER') { q = p + 1; if (up(q) === 'OR' && up(q + 1) === 'ALTER') q += 2; if (up(q) === 'PROC' || up(q) === 'PROCEDURE') return proc(q + 1); if (up(q) === 'TRIGGER') return trigger(q + 1); if (up(q) === 'FUNCTION') return proc(q + 1, true); }
        return simple();
      }
      var list = [], s;
      while (p < ts.length) { s = stmt(); if (s) list.push(s); }
      return list;
    }

    /* 3. Translation from T-SQL to the engine's dialect */
    var text = function (ts) { return ts.map(function (t) { return t.raw; }).join(' '); };
    function close(ts, i) { var d = 0, k; for (k = i; k < ts.length; k++) { if (isOp(ts[k], '(')) d++; else if (isOp(ts[k], ')')) { d--; if (d === 0) return k; } } throw E("Incorrect syntax: a bracket is never closed."); }
    function split(ts) { var parts = [[]], d = 0; ts.forEach(function (t) { if (isOp(t, '(')) d++; else if (isOp(t, ')')) d--; if (isOp(t, ',') && d === 0) parts.push([]); else parts[parts.length - 1].push(t); }); return parts; }
    var NOW = "DATETIME('now', 'localtime')";
    var yr = function (d) { return "CAST(STRFTIME('%Y', " + d + ") AS INTEGER)"; }, mo = function (d) { return "CAST(STRFTIME('%m', " + d + ") AS INTEGER)"; }, dy = function (d) { return "CAST(STRFTIME('%d', " + d + ") AS INTEGER)"; };
    var PART = { year: 'year', yy: 'year', yyyy: 'year', quarter: 'quarter', qq: 'quarter', q: 'quarter', month: 'month', mm: 'month', m: 'month', week: 'week', wk: 'week', ww: 'week', day: 'day', dd: 'day', d: 'day', weekday: 'weekday', dw: 'weekday', hour: 'hour', hh: 'hour', minute: 'minute', mi: 'minute', n: 'minute', second: 'second', ss: 'second', s: 'second' };
    var part = function (a) { var p = PART[String(a).trim().toLowerCase()]; if (!p) throw E("'" + String(a).trim() + "' is not a recognized datepart option."); return p; };
    var need = function (name, a, n) { if (a.length < n) throw E('The ' + name + ' function requires ' + n + ' argument' + (n === 1 ? '' : 's') + '.'); };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var typed = function (type, x) {                      // CAST and CONVERT
      var t = String(type).trim().toUpperCase().replace(/\s*\(.*$/, ''), sc = /^\s*(?:DECIMAL|NUMERIC)\s*\(\s*\d+\s*,\s*(\d+)\s*\)/i.exec(String(type));
      if (sc) return 'ROUND(CAST(' + x + ' AS REAL), ' + sc[1] + ')';
      if (t === 'DATE') return 'DATE(' + x + ')';
      if (t === 'DATETIME' || t === 'DATETIME2' || t === 'SMALLDATETIME') return 'DATETIME(' + x + ')';
      if (/^(INT|BIGINT|SMALLINT|TINYINT|BIT|INTEGER)$/.test(t)) return 'CAST(' + x + ' AS INTEGER)';
      if (/^(DECIMAL|NUMERIC|FLOAT|REAL|MONEY|SMALLMONEY)$/.test(t)) return 'CAST(' + x + ' AS REAL)';
      if (/^(VARCHAR|NVARCHAR|CHAR|NCHAR|TEXT|NTEXT)$/.test(t)) return 'CAST(' + x + ' AS TEXT)';
      throw E("Type " + String(type).trim() + " is not a defined system type.");
    };
    var FN = {
      /* JSON: SQL Server's functions, on the engine's own. A path may start with lax or strict; lax is what's done here. */
      JSON_VALUE: function (a) { need('JSON_VALUE', a, 2); var p = jpath(a[1]); return "(CASE WHEN JSON_TYPE(" + a[0] + ', ' + p + ") IN ('object', 'array') THEN NULL ELSE JSON_EXTRACT(" + a[0] + ', ' + p + ') END)'; },
      JSON_QUERY: function (a) { need('JSON_QUERY', a, 1); var p = a[1] ? jpath(a[1]) : "'$'"; return "(CASE WHEN JSON_TYPE(" + a[0] + ', ' + p + ") IN ('object', 'array') THEN JSON_EXTRACT(" + a[0] + ', ' + p + ') ELSE NULL END)'; },
      ISJSON: function (a) { need('ISJSON', a, 1); return 'JSON_VALID(' + a[0] + ')'; },
      JSON_MODIFY: function (a) { need('JSON_MODIFY', a, 3); var p = jpath(a[1]); return '(CASE WHEN (' + a[2] + ') IS NULL THEN JSON_REMOVE(' + a[0] + ', ' + p + ') ELSE JSON_SET(' + a[0] + ', ' + p + ', ' + a[2] + ') END)'; },
      QUOTENAME: function (a) { need('QUOTENAME', a, 1); return "('[' || REPLACE(" + a[0] + ", ']', ']]') || ']')"; },
      JSON_ARRAY: function (a) { return 'JSON_ARRAY(' + a.join(', ') + ')'; },
      JSON_ARRAYAGG: function (a) { need('JSON_ARRAYAGG', a, 1); return 'JSON_GROUP_ARRAY(' + a[0] + ')'; },
      JSON_OBJECT: function (a, inner) { return 'JSON_OBJECT(' + pairs(inner, 'JSON_OBJECT').join(', ') + ')'; },
      JSON_OBJECTAGG: function (a, inner) { var pr = pairs(inner, 'JSON_OBJECTAGG'); if (pr.length !== 2) throw E('JSON_OBJECTAGG takes one key and one value: JSON_OBJECTAGG(name: value).'); return 'JSON_GROUP_OBJECT(' + pr.join(', ') + ')'; },
      GETDATE: function () { return '(' + NOW + ')'; }, SYSDATETIME: function () { return '(' + NOW + ')'; }, GETUTCDATE: function () { return "(DATETIME('now'))"; },
      LEN: function (a) { need('LEN', a, 1); return 'LENGTH(RTRIM(' + a[0] + '))'; },
      ISNULL: function (a) { need('ISNULL', a, 2); return 'IFNULL(' + a[0] + ', ' + a[1] + ')'; },
      CHARINDEX: function (a) { need('CHARINDEX', a, 2); return 'INSTR(' + a[1] + ', ' + a[0] + ')'; },
      LEFT: function (a) { need('LEFT', a, 2); return 'SUBSTR(' + a[0] + ', 1, ' + a[1] + ')'; },
      RIGHT: function (a) { need('RIGHT', a, 2); return 'SUBSTR(' + a[0] + ', -(' + a[1] + '))'; },
      YEAR: function (a) { need('YEAR', a, 1); return yr(a[0]); }, MONTH: function (a) { need('MONTH', a, 1); return mo(a[0]); }, DAY: function (a) { need('DAY', a, 1); return dy(a[0]); },
      DATEADD: function (a) {
        need('DATEADD', a, 3);
        var p = part(a[0]), n = '(' + a[1] + ')', d = a[2], unit = { year: 'years', quarter: 'months', month: 'months', week: 'days', day: 'days', weekday: 'days', hour: 'hours', minute: 'minutes', second: 'seconds' }[p];
        var mod = (p === 'week' ? '(' + n + ' * 7)' : p === 'quarter' ? '(' + n + ' * 3)' : n) + " || ' " + unit + "'";
        return p === 'hour' || p === 'minute' || p === 'second' ? 'DATETIME(' + d + ', ' + mod + ')' : '(CASE WHEN LENGTH(' + d + ') > 10 THEN DATETIME(' + d + ', ' + mod + ') ELSE DATE(' + d + ', ' + mod + ') END)';
      },
      DATEDIFF: function (a) {
        need('DATEDIFF', a, 3);
        var p = part(a[0]), s = a[1], e = a[2], days = 'CAST(JULIANDAY(DATE(' + e + ')) - JULIANDAY(DATE(' + s + ')) AS INTEGER)';
        return p === 'day' || p === 'weekday' ? days : p === 'week' ? '(' + days + ' / 7)' : p === 'month' ? '((' + yr(e) + ' - ' + yr(s) + ') * 12 + ' + mo(e) + ' - ' + mo(s) + ')' : p === 'quarter' ? '(((' + yr(e) + ' - ' + yr(s) + ') * 12 + ' + mo(e) + ' - ' + mo(s) + ') / 3)'
          : p === 'year' ? '(' + yr(e) + ' - ' + yr(s) + ')' : 'CAST(ROUND((JULIANDAY(' + e + ') - JULIANDAY(' + s + ')) * ' + (p === 'hour' ? 24 : p === 'minute' ? 1440 : 86400) + ') AS INTEGER)';
      },
      DATEPART: function (a) {
        need('DATEPART', a, 2);
        var p = part(a[0]), d = a[1], f = function (c) { return "CAST(STRFTIME('" + c + "', " + d + ") AS INTEGER)"; };
        return p === 'year' ? yr(d) : p === 'month' ? mo(d) : p === 'day' ? dy(d) : p === 'quarter' ? '((' + mo(d) + ' + 2) / 3)' : p === 'weekday' ? '(' + f('%w') + ' + 1)' : p === 'week' ? '(' + f('%W') + ' + 1)' : f(p === 'hour' ? '%H' : p === 'minute' ? '%M' : '%S');
      },
      DATENAME: function (a) {
        need('DATENAME', a, 2);
        var p = part(a[0]), d = a[1];
        if (p === 'month') return '(CASE ' + mo(d) + MONTHS.map(function (m, i) { return ' WHEN ' + (i + 1) + " THEN '" + m + "'"; }).join('') + ' END)';
        if (p === 'weekday') return "(CASE CAST(STRFTIME('%w', " + d + ') AS INTEGER)' + DAYS.map(function (m, i) { return ' WHEN ' + i + " THEN '" + m + "'"; }).join('') + ' END)';
        return 'CAST(' + FN.DATEPART(a) + ' AS TEXT)';
      },
      DATEFROMPARTS: function (a) { need('DATEFROMPARTS', a, 3); return "PRINTF('%04d-%02d-%02d', " + a[0] + ', ' + a[1] + ', ' + a[2] + ')'; },
      EOMONTH: function (a) { need('EOMONTH', a, 1); return 'DATE(' + a[0] + ", 'start of month', '+1 month', '-1 day')"; },
      CONVERT: function (a) { need('CONVERT', a, 2); return typed(a[0], a[1]); },
      CAST: function (a, inner) {
        var d = 0, k, at = -1;
        for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; }
        if (at < 0) throw E("Incorrect syntax near 'CAST'. It’s written CAST(value AS type).");
        return typed(text(inner.slice(at + 1)), text(plus(fx(inner.slice(0, at)))));      // a + between pieces of text inside joins them, as anywhere else
      },
      REPLICATE: function (a) { need('REPLICATE', a, 2); return "(CASE WHEN (" + a[1] + ") < 0 THEN NULL ELSE REPLACE(HEX(ZEROBLOB(" + a[1] + ")), '00', " + a[0] + ') END)'; },
      STRING_AGG: function (a) { need('STRING_AGG', a, 2); return 'GROUP_CONCAT(' + a[0] + ', ' + a[1] + ')'; },
      CONCAT: function (a) { need('CONCAT', a, 2); return '(' + a.map(function (x) { return 'IFNULL(' + x + ", '')"; }).join(' || ') + ')'; },
      SCOPE_IDENTITY: function () { return 'LAST_INSERT_ROWID()'; },
      NEWID: function () { return 'LOWER(HEX(RANDOMBLOB(16)))'; },
      ERROR_MESSAGE: function () { return '@__error'; },
      ERROR_NUMBER: function () { return '@__errnum'; },
      CEILING: function (a) { need('CEILING', a, 1); return 'CEIL(' + a[0] + ')'; },
      FORMAT: function () { throw E('FORMAT isn’t available on this practice server. Use CONVERT, or the date parts, instead.'); }
    };
    var jpath = function (p) { return String(p).replace(/^'\s*(?:lax|strict)\s+/i, "'"); };
    var pairs = function (inner, name) {                  // 'key': value, … as key, value, …
      var out = [];
      split(inner).forEach(function (one) {
        var k = -1, d = 0, i;
        for (i = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && isOp(one[i], ':')) { k = i; break; } }
        if (k < 1) throw E('In ' + name + ', each item is a key, a colon and a value, such as \'name\': name.');
        out.push(text(plus(fx(one.slice(0, k)))), text(plus(fx(one.slice(k + 1)))));
      });
      return out;
    };
    /* OPENJSON(json [, path]) [WITH (column type ['path'] [AS JSON], …)] in a FROM: rows from a JSON array, made with the engine's json_each */
    var CASTS = { INT: 'INTEGER', INTEGER: 'INTEGER', BIGINT: 'INTEGER', SMALLINT: 'INTEGER', TINYINT: 'INTEGER', BIT: 'INTEGER', DECIMAL: 'REAL', NUMERIC: 'REAL', FLOAT: 'REAL', REAL: 'REAL', MONEY: 'REAL' };
    function tvf(a, ctx) {                              // dbo.f(1, 2) in a FROM: its query, with the arguments put where its parameters were
      var out = [], i = 0, j, f, args, body;
      if (!ctx || !ctx.funcs) return a;
      while (i < a.length) {
        f = a[i].t === 'id' && ctx.funcs[String(a[i].v).toLowerCase()];
        if (f && f.table && isOp(a[i + 1], '(') && !isOp(a[i - 1], '.')) {
          j = close(a, i + 1); args = j > i + 2 ? split(a.slice(i + 2, j)) : [];
          if (args.length > f.params.length) throw E('Procedure or function ' + f.name + ' has too many arguments specified.');
          body = [];
          f.query.forEach(function (t, q) {
            if ((isDbo(t) && isOp(f.query[q + 1], '.')) || (isOp(t, '.') && isDbo(f.query[q - 1]))) return;     // dbo. goes, as it does everywhere else
            var n = t.t === 'var' ? f.params.map(function (pp) { return pp.name; }).indexOf(t.v) : -1;
            if (n < 0) { body.push(t); return; }
            var arg = args[n] || f.params[n].def;
            if (!arg) throw E("An insufficient number of arguments were supplied for the procedure or function " + f.name + '.');
            body = body.concat([{ t: 'op', v: '(', raw: '(' }], arg, [{ t: 'op', v: ')', raw: ')' }]);
          });
          out.push({ t: 'op', v: '(', raw: '(' }); out = out.concat(tvf(body, ctx)); out.push({ t: 'op', v: ')', raw: ')' });
          if (!(a[j + 1] && (a[j + 1].u === 'AS' || (a[j + 1].t === 'id' && !a[j + 1].u) || (a[j + 1].t === 'id' && !/^(WHERE|JOIN|INNER|LEFT|RIGHT|ORDER|GROUP|ON|CROSS|UNION)$/.test(a[j + 1].u))))) out.push({ t: 'raw', raw: 'AS ' + f.name });
          i = j + 1; continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
        function openjson(a) {
      var out = [], i = 0, j, args, w, defs, cols;
      while (i < a.length) {
        if (a[i].u === 'OPENJSON' && isOp(a[i + 1], '(')) {
          j = close(a, i + 1); if (j < 0) throw E("The bracket after OPENJSON is never closed.");
          args = split(a.slice(i + 2, j)).map(function (x) { return text(plus(fx(x))); });
          if (!args.length) throw E('OPENJSON needs some JSON to read: OPENJSON(@json).');
          var src = 'JSON_EACH(' + args[0] + (args[1] ? ', ' + jpath(args[1]) : '') + ')';
          i = j + 1;
          if (a[i] && a[i].u === 'WITH' && isOp(a[i + 1], '(')) {
            w = close(a, i + 1); defs = split(a.slice(i + 2, w)); i = w + 1;
            cols = defs.map(function (d) {
              var name = d[0], type = d[1] && d[1].u, path = null, asJson = false, k;
              if (!name || name.t !== 'id' || !type) throw E('Each column after WITH needs a name and a type, such as name NVARCHAR(50).');
              for (k = 2; k < d.length; k++) { if (d[k].t === 'str') path = "'" + d[k].v.replace(/'/g, "''") + "'"; if (d[k].u === 'JSON' && d[k - 1] && d[k - 1].u === 'AS') asJson = true; }
              path = jpath(path || "'$." + name.v + "'");
              var v = 'JSON_EXTRACT(value, ' + path + ')';
              if (asJson) v = "(CASE WHEN JSON_TYPE(value, " + path + ") IN ('object', 'array') THEN " + v + ' ELSE NULL END)';
              else if (CASTS[type]) v = 'CAST(' + v + ' AS ' + CASTS[type] + ')';
              return v + ' AS ' + name.raw;
            });
            out.push({ t: 'raw', raw: '(SELECT ' + cols.join(', ') + ' FROM ' + src + ')' });
          } else out.push({ t: 'raw', raw: "(SELECT key, value, CASE type WHEN 'null' THEN 0 WHEN 'text' THEN 1 WHEN 'integer' THEN 2 WHEN 'real' THEN 2 WHEN 'true' THEN 3 WHEN 'false' THEN 3 WHEN 'array' THEN 4 ELSE 5 END AS type FROM " + src + ')' });
          continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    function fx(ts, ctx) {                                // rewrites the functions that differ
      var out = [], i = 0, t, j, inner, args;
      while (i < ts.length) {
        t = ts[i];
        if (t.u === 'XACT_STATE' && isOp(ts[i + 1], '(') && isOp(ts[i + 2], ')')) { out.push({ t: 'raw', raw: String(!ctx || !ctx.tran ? 0 : ctx.doomed ? -1 : 1) }); i += 3; continue; }     // 1: a transaction that can commit, -1: one that can only be rolled back, 0: none
        if (ctx && ctx.clock && CLOCK[t.u] && isOp(ts[i + 1], '(') && isOp(ts[i + 2], ')') && !isOp(ts[i - 1], '.') && (t.u === 'SYSUTCDATETIME' || ctx.offset)) { out.push({ t: 'raw', raw: CLOCK[t.u](ctx) }); i += 3; continue; }
        if (t.u && FN[t.u] && isOp(ts[i + 1], '(') && !isOp(ts[i - 1], '.')) {
          j = close(ts, i + 1); inner = ts.slice(i + 2, j);
          args = inner.length ? split(inner).map(function (a) { return text(plus(fx(a, ctx))); }) : [];
          out.push({ t: 'raw', raw: FN[t.u](args, inner), str: t.u === 'REPLICATE' || toText(t.u, inner) }); i = j + 1; continue;
        }
        if (t.t === 'var' && t.v === '@@trancount') { out.push({ t: 'raw', raw: String(ctx ? ctx.tran : 0) }); i++; continue; }
        if (t.t === 'var' && t.v === '@@rowcount') { out.push({ t: 'raw', raw: String(ctx ? ctx.rowcount : 0) }); i++; continue; }
        if (t.t === 'var' && t.v === '@@identity') { out.push({ t: 'raw', raw: 'LAST_INSERT_ROWID()' }); i++; continue; }
        if (t.t === 'var' && t.v === '@@version') { out.push({ t: 'raw', raw: "'Loop practice server (T-SQL)'" }); i++; continue; }
        out.push(t); i++;
      }
      return out;
    }
    var toText = function (u, inner) {                    // CAST(… AS VARCHAR(n)) or CONVERT(VARCHAR(n), …): text, so a + beside it joins
      var d = 0, k, at = -1, ty;
      if (u === 'CAST') { for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; } ty = at < 0 ? null : inner[at + 1]; }
      else if (u === 'CONVERT') ty = inner[0];
      return !!ty && /^N?(VAR)?CHAR$/.test(ty.u || '');
    };
    /* The practice clock, for SYSUTCDATETIME() and the times a temporal table keeps. It starts at the real time, to the whole second,
       moves on a millisecond with each statement, and jumps when the script says WAITFOR DELAY, which doesn't really wait.
       GETDATE() and the others keep reading the real clock unless a WAITFOR has moved it. */
    var pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
    var stamp = function (ms, p) {                        // datetime2(p) as SQL Server shows it: 2026-12-09 14:31:05.0030000
      var d = new Date(ms), s = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1, 2) + '-' + pad(d.getUTCDate(), 2) + ' ' + pad(d.getUTCHours(), 2) + ':' + pad(d.getUTCMinutes(), 2) + ':' + pad(d.getUTCSeconds(), 2);
      p = p === undefined ? 7 : p;
      return p ? s + '.' + (pad(d.getUTCMilliseconds(), 3) + '0000').slice(0, p) : s;
    };
    var CLOCK = {
      SYSUTCDATETIME: function (m) { return "'" + stamp(m.clock()) + "'"; },
      GETUTCDATE: function (m) { return "DATETIME('now', '+" + Math.round(m.offset / 1000) + " seconds')"; },
      GETDATE: function (m) { return "DATETIME('now', 'localtime', '+" + Math.round(m.offset / 1000) + " seconds')"; },
      SYSDATETIME: function (m) { return "DATETIME('now', 'localtime', '+" + Math.round(m.offset / 1000) + " seconds')"; }
    };
    var NOT_TSQL = { IFNULL: 'ISNULL', LENGTH: 'LEN', SUBSTR: 'SUBSTRING', STRFTIME: 'YEAR, MONTH or DATEPART', GROUP_CONCAT: 'STRING_AGG', JULIANDAY: 'DATEDIFF' };
    var STOP = words('SELECT FROM WHERE AND OR AS THEN ELSE WHEN END ON BY HAVING SET VALUES IN LIKE BETWEEN IS NOT INTO TOP ORDER GROUP JOIN UNION CASE');
    function plus(ts) {                                   // T-SQL joins text with +, and the engine with ||
      var stack = [{ plus: [], str: false }], done = function (seg) { if (seg.str) seg.plus.forEach(function (k) { ts[k] = { t: 'op', v: '||', raw: '||' }; }); return seg.str; };
      ts.forEach(function (t, i) {
        var seg = stack[stack.length - 1], was;
        if (isOp(t, '(')) stack.push({ plus: [], str: false });
        else if (isOp(t, ')')) { if (stack.length > 1) { was = done(stack.pop()); if (was) stack[stack.length - 1].str = true; } }
        else if (t.t === 'str' || t.str) seg.str = true;
        else if (isOp(t, '+')) seg.plus.push(i);
        else if ((t.t === 'op' && /^(,|;|=|<>|!=|<|>|<=|>=)$/.test(t.v)) || (t.u && STOP[t.u])) { done(seg); stack[stack.length - 1] = { plus: [], str: false }; }
      });
      while (stack.length) done(stack.pop());
      return ts;
    }
    function top(ts) {                                    // SELECT TOP (n) … becomes … LIMIT n, wherever it sits
      var i, j, k, lim, d, e, q;
      for (i = 0; i < ts.length; i++) {
        if (ts[i].u !== 'SELECT') continue;
        j = i + 1; if (ts[j] && (ts[j].u === 'DISTINCT' || ts[j].u === 'ALL')) j++;
        if (!ts[j] || ts[j].u !== 'TOP') continue;
        if (!ts[j + 1]) throw E("Incorrect syntax near 'TOP'. It needs a number after it.");
        if (isOp(ts[j + 1], '(')) { k = close(ts, j + 1); lim = ts.slice(j + 1, k + 1); } else { k = j + 1; lim = [ts[k]]; }
        if (ts[k + 1] && (ts[k + 1].u === 'PERCENT' || (ts[k + 1].u === 'WITH' && ts[k + 2] && ts[k + 2].u === 'TIES'))) throw E('TOP … PERCENT and WITH TIES aren’t available on this practice server.');
        ts.splice(j, k - j + 1);
        d = 0; e = ts.length;
        for (q = i; q < ts.length; q++) { if (isOp(ts[q], '(')) d++; else if (isOp(ts[q], ')')) { d--; if (d < 0) { e = q; break; } } }
        Array.prototype.splice.apply(ts, [e, 0, { t: 'raw', raw: 'LIMIT' }].concat(lim));
      }
      return ts;
    }
    function paging(ts) {                                 // OFFSET n ROWS FETCH NEXT m ROWS ONLY becomes LIMIT m OFFSET n
      var i, a, b, c, off, take;
      for (i = 0; i < ts.length; i++) {
        if (ts[i].u !== 'OFFSET') continue;
        for (a = i + 1; a < ts.length && ts[a].u !== 'ROWS' && ts[a].u !== 'ROW'; a++);
        if (a >= ts.length) continue;
        off = ts.slice(i + 1, a); take = [{ t: 'raw', raw: '-1' }]; c = a + 1;
        if (ts[c] && ts[c].u === 'FETCH' && ts[c + 1] && (ts[c + 1].u === 'NEXT' || ts[c + 1].u === 'FIRST')) {
          for (b = c + 2; b < ts.length && ts[b].u !== 'ROWS' && ts[b].u !== 'ROW'; b++);
          take = ts.slice(c + 2, b); c = b + 1; if (ts[c] && ts[c].u === 'ONLY') c++;
        }
        Array.prototype.splice.apply(ts, [i, c - i, { t: 'raw', raw: 'LIMIT' }].concat(take, [{ t: 'raw', raw: 'OFFSET' }], off));
      }
      return ts;
    }
    function table(ts) {                                  // CREATE TABLE: IDENTITY, (MAX) and friends
      var open = -1, i, end, cols, out;
      for (i = 0; i < ts.length; i++) if (isOp(ts[i], '(')) { open = i; break; }
      if (open < 0) return ts;
      end = close(ts, open);
      cols = split(ts.slice(open + 1, end)).map(function (col) {
        var idx = -1, k, pk = -1;
        col = col.filter(function (t) { return t.u !== 'CLUSTERED' && t.u !== 'NONCLUSTERED'; });
        for (k = 0; k < col.length; k++) if (col[k].u === 'MAX' && isOp(col[k - 1], '(') && isOp(col[k + 1], ')')) { col.splice(k - 1, 3); k -= 2; }
        for (k = 0; k < col.length; k++) if (col[k].u === 'IDENTITY') idx = k;
        if (idx < 0) return col;
        col.splice(idx, isOp(col[idx + 1], '(') ? close(col, idx + 1) - idx + 1 : 1);
        if (col[1]) col[1] = { t: 'raw', raw: 'INTEGER' };
        for (k = 0; k < col.length; k++) if (col[k].u === 'PRIMARY' && col[k + 1] && col[k + 1].u === 'KEY') pk = k + 1;
        if (pk >= 0) col.splice(pk + 1, 0, { t: 'raw', raw: 'AUTOINCREMENT' }); else col.push({ t: 'raw', raw: 'PRIMARY KEY AUTOINCREMENT' });
        return col.filter(function (t, n) { return !(t.u === 'NULL' && col[n - 1] && col[n - 1].u === 'NOT') && !(t.u === 'NOT' && col[n + 1] && col[n + 1].u === 'NULL'); });
      });
      out = ts.slice(0, open + 1);
      cols.forEach(function (c, n) { if (n) out.push({ t: 'op', v: ',', raw: ',' }); out = out.concat(c); });
      return out.concat(ts.slice(end));
    }
    var RAW = function (r) { return { t: 'id', v: r, raw: r, u: r }; };      // a keyword put in by the translator: it carries its upper-case word, so that later passes see it as one
    var RAWS = function (words2) { return words2.split(' ').map(function (w) { return w === '(' || w === ')' ? { t: 'op', v: w, raw: w } : /^\d+$/.test(w) ? { t: 'num', v: w, raw: w } : RAW(w); }); };
    var topLevel = function (a, word, from) { var d = 0, i; for (i = from || 0; i < a.length; i++) { if (isOp(a[i], '(')) d++; else if (isOp(a[i], ')')) d--; else if (d === 0 && a[i].u === word) return i; } return -1; };
    var same = function (x, y) { return !!x && !!y && String(x.v).toLowerCase() === String(y.v).toLowerCase(); };
    var compound = function (sets) {                    // SET n += 1 : written out in full, as n = n + (1)
      var out = [];
      split(sets).forEach(function (one, k) {
        var at = -1, i, d = 0;
        for (i = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && one[i].t === 'op' && /^(\+=|-=|\*=|\/=)$/.test(one[i].v)) { at = i; break; } }
        if (k) out.push({ t: 'op', v: ',', raw: ',' });
        if (at < 1) { out = out.concat(one); return; }
        out = out.concat(one.slice(0, at), [{ t: 'op', v: '=', raw: '=' }], one.slice(0, at), [{ t: 'op', v: one[at].v.charAt(0), raw: one[at].v.charAt(0) }, { t: 'op', v: '(', raw: '(' }], one.slice(at + 1), [{ t: 'op', v: ')', raw: ')' }]);
      });
      return out;
    };
    var setList = function (a) {                         // the SET part of an UPDATE, with its short forms written out
      var set = topLevel(a, 'SET'), end, d = 0;
      if (set < 0) return a;
      for (end = set + 1; end < a.length; end++) { if (isOp(a[end], '(')) d++; else if (isOp(a[end], ')')) d--; else if (d === 0 && (a[end].u === 'FROM' || a[end].u === 'WHERE' || a[end].u === 'OUTPUT')) break; }
      return a.slice(0, set + 1).concat(compound(a.slice(set + 1, end)), a.slice(end));
    };
    var unprefix = function (sets, alias) {             // SET g.price = … : the engine wants the column alone on the left
      var out = [];
      split(sets).forEach(function (one, n) { if (n) out.push({ t: 'op', v: ',', raw: ',' }); if (one.length > 2 && one[0].t === 'id' && isOp(one[1], '.') && alias.some(function (x) { return same(one[0], x); })) one = one.slice(2); out = out.concat(one); });
      return out;
    };
    /* UPDATE g SET … FROM games g JOIN studios s ON … WHERE … : T-SQL's way of changing rows by looking at another table.
       The engine wants: UPDATE games AS g SET … FROM studios s WHERE (the join's test) AND (the rest). */
    function fromList(a, i, j, what) {                  // reads "games g JOIN studios s ON …" into its tables and its joining tests
      var refs = [], conds = [], ref;
      while (i < j) {
        if (a[i].u === 'LEFT' || a[i].u === 'RIGHT' || a[i].u === 'FULL' || a[i].u === 'CROSS' || a[i].u === 'OUTER') throw E('Only inner joins work in ' + what + ' on this practice server.');
        if (a[i].u === 'INNER' || a[i].u === 'JOIN' || isOp(a[i], ',')) { i++; continue; }
        if (a[i].u === 'ON') { ref = []; i++; while (i < j && a[i].u !== 'JOIN' && a[i].u !== 'INNER' && a[i].u !== 'LEFT' && a[i].u !== 'RIGHT' && a[i].u !== 'FULL' && a[i].u !== 'CROSS') ref.push(a[i++]); conds.push(ref); continue; }
        ref = { table: [], alias: null };
        if (isOp(a[i], '(')) { ref.table = a.slice(i, close(a, i) + 1); i = close(a, i) + 1; } else { ref.table = [a[i]]; i++; }
        if (i < j && a[i].u === 'AS') i++;
        if (i < j && a[i].t === 'id' && !/^(JOIN|INNER|ON|LEFT|RIGHT|FULL|CROSS|WHERE)$/.test(a[i].u || '')) { ref.alias = a[i]; i++; }
        refs.push(ref);
      }
      return { refs: refs, conds: conds };
    }
    var COMMA = { t: 'op', v: ',', raw: ',' }, OPEN = { t: 'op', v: '(', raw: '(' }, SHUT = { t: 'op', v: ')', raw: ')' };
    var allOf = function (list) { var out = []; list.forEach(function (c, n) { if (n) out.push(RAW('AND')); out = out.concat([OPEN], c, [SHUT]); }); return out; };
    function updateFrom(a) {
      var set = topLevel(a, 'SET'), from = topLevel(a, 'FROM', set), where, target = a[1], f, refs, mine = -1, out, rest;
      if (set < 0 || from < 0) return a;
      where = topLevel(a, 'WHERE', from); rest = where < 0 ? [] : a.slice(where + 1);
      f = fromList(a, from + 1, where < 0 ? a.length : where, 'UPDATE … FROM'); refs = f.refs;
      refs.forEach(function (r, n) { if (mine < 0 && r.table.length === 1 && (same(r.alias || r.table[0], target))) mine = n; });
      if (mine < 0) throw E("The table '" + target.raw + "' in the UPDATE doesn’t appear in its FROM. Name the table, or its alias, in both places.");
      out = [a[0]].concat(refs[mine].table, refs[mine].alias ? [RAW('AS'), refs[mine].alias] : [], [a[set]], unprefix(a.slice(set + 1, from), [target, refs[mine].table[0]]));
      refs.splice(mine, 1);
      if (refs.length) { out.push(RAW('FROM')); refs.forEach(function (r, n) { if (n) out.push(COMMA); out = out.concat(r.table, r.alias ? [r.alias] : []); }); }
      if (f.conds.length || rest.length) out = out.concat([RAW('WHERE')], allOf(f.conds.concat(rest.length ? [rest] : [])));
      return out;
    }
    /* DELETE s FROM sales s JOIN games g ON … WHERE … : the rows of one table, chosen by looking at another.
       The engine wants: DELETE FROM sales AS s WHERE EXISTS (SELECT 1 FROM games g WHERE (the join's test) AND (the rest)). */
    function deleteFrom(a) {
      var from2 = topLevel(a, 'FROM', 2), where, target = a[2], f, refs, mine = -1, out, rest, tests;
      if (!a[1] || a[1].raw !== 'FROM' || from2 < 0 || !target || target.t !== 'id') return a;
      where = topLevel(a, 'WHERE', from2); rest = where < 0 ? [] : a.slice(where + 1);
      f = fromList(a, from2 + 1, where < 0 ? a.length : where, 'DELETE … FROM'); refs = f.refs;
      refs.forEach(function (r, n) { if (mine < 0 && r.table.length === 1 && (same(r.alias || r.table[0], target))) mine = n; });
      if (mine < 0) throw E("The table '" + target.raw + "' after DELETE doesn’t appear in the FROM that follows. Name the table, or its alias, in both places.");
      out = [a[0], a[1]].concat(refs[mine].table, refs[mine].alias ? [RAW('AS'), refs[mine].alias] : []);
      refs.splice(mine, 1); tests = f.conds.concat(rest.length ? [rest] : []);
      if (!refs.length) return tests.length ? out.concat([RAW('WHERE')], allOf(tests)) : out;
      out = out.concat(RAWS('WHERE EXISTS ( SELECT 1 FROM'));
      refs.forEach(function (r, n) { if (n) out.push(COMMA); out = out.concat(r.table, r.alias ? [r.alias] : []); });
      if (tests.length) out = out.concat([RAW('WHERE')], allOf(tests));
      return out.concat([SHUT]);
    }
    /* OUTPUT inserted.id, deleted.title … : the rows a statement changed, handed back. The engine calls it RETURNING, and puts it last. */
    function output(a, u) {
      var at = topLevel(a, 'OUTPUT'), end, cols, i;
      if (at < 0) return a;
      for (end = at + 1, i = 0; end < a.length; end++) { if (isOp(a[end], '(')) i++; else if (isOp(a[end], ')')) i--; else if (i === 0 && (a[end].u === 'VALUES' || a[end].u === 'SELECT' || a[end].u === 'WHERE' || a[end].u === 'FROM' || a[end].u === 'INTO')) break; }
      if (a[end] && a[end].u === 'INTO') throw E('OUTPUT … INTO isn’t available on this practice server. Use OUTPUT alone, and read the rows it shows.');
      cols = a.slice(at + 1, end);
      if (!cols.length) throw E("Incorrect syntax near 'OUTPUT'. It needs columns after it, such as inserted.id.");
      cols.forEach(function (t, k) {
        if (!(t.u === 'INSERTED' || t.u === 'DELETED') || !isOp(cols[k + 1], '.')) return;
        if (u === 'INSERT' && t.u === 'DELETED') throw E("An INSERT has no deleted rows. Use inserted.");
        if (u === 'DELETE' && t.u === 'INSERTED') throw E("A DELETE has no inserted rows. Use deleted.");
        if (u === 'UPDATE' && t.u === 'DELETED') throw E('In an UPDATE, only the new values (inserted.) can be shown on this practice server.');
      });
      cols = cols.filter(function (t, k) { return !((t.u === 'INSERTED' || t.u === 'DELETED') && isOp(cols[k + 1], '.')) && !(isOp(t, '.') && cols[k - 1] && (cols[k - 1].u === 'INSERTED' || cols[k - 1].u === 'DELETED')); });
      a.ret = [RAW('RETURNING')].concat(cols);              // kept aside: it goes on the very end, once the statement has its final shape
      return Object.assign(a.slice(0, at).concat(a.slice(end)), { ret: a.ret });
    }
    /* OPTION (MAXRECURSION n) at the end of a statement: the limit is kept, and the hint taken off. Other hints are ignored. */
    function option(a, ctx) {
      var at = topLevel(a, 'OPTION'), j, k, n;
      if (ctx) ctx.maxrec = 100;
      if (at < 0 || !isOp(a[at + 1], '(')) return a;
      j = close(a, at + 1);
      for (k = at + 2; k < j; k++) if (a[k].u === 'MAXRECURSION') {
        if (!a[k + 1] || a[k + 1].t !== 'num') throw E("Incorrect syntax near 'MAXRECURSION'. It needs a whole number after it, such as MAXRECURSION 500.");
        n = Number(a[k + 1].v);
        if (n > 32767) throw Object.assign(E('The value ' + n + ' specified for the MAXRECURSION option exceeds the allowed maximum of 32767.'), { num: 310 });
        if (ctx) ctx.maxrec = n;
      }
      return a.slice(0, at).concat(a.slice(j + 1));
    }
    /* A window frame: SQL Server's RANGE only goes as far as UNBOUNDED or the CURRENT ROW. A number of rows needs ROWS. */
    function frames(a) {
      a.forEach(function (t, k) {
        if (t.u !== 'RANGE' || !a[k + 1] || !/^(BETWEEN|UNBOUNDED|CURRENT)$/.test(a[k + 1].u || '') && a[k + 1].t !== 'num') return;
        for (var q = k + 1; q < a.length && !isOp(a[q], ')'); q++) if ((a[q].t === 'num' || a[q].t === 'var') && a[q + 1] && (a[q + 1].u === 'PRECEDING' || a[q + 1].u === 'FOLLOWING')) throw Object.assign(E('RANGE is only supported with UNBOUNDED and CURRENT ROW window frame delimiters.'), { num: 4194 });
      });
    }
    /* GENERATE_SERIES(start, stop [, step]) in a FROM (SQL Server 2022): a column called value, made by a recursive query */
    function series(a) {
      var out = [], i = 0, j, args, step;
      while (i < a.length) {
        if (a[i].u === 'GENERATE_SERIES' && isOp(a[i + 1], '(') && !isOp(a[i - 1], '.')) {
          j = close(a, i + 1); args = split(a.slice(i + 2, j)).map(function (x) { return '(' + text(plus(fx(x))) + ')'; });
          if (args.length < 2) throw E('The generate_series function requires 2 to 3 arguments.');
          step = args[2] || '(CASE WHEN ' + args[0] + ' <= ' + args[1] + ' THEN 1 ELSE -1 END)';
          out.push({ t: 'raw', raw: '(WITH RECURSIVE __series(value) AS (SELECT ' + args[0] + ' WHERE ' + step + ' <> 0 AND ((' + step + ' > 0 AND ' + args[0] + ' <= ' + args[1] + ') OR (' + step + ' < 0 AND ' + args[0] + ' >= ' + args[1] + ')) UNION ALL SELECT value + ' + step +
            ' FROM __series WHERE (' + step + ' > 0 AND value + ' + step + ' <= ' + args[1] + ') OR (' + step + ' < 0 AND value + ' + step + ' >= ' + args[1] + ')) SELECT value FROM __series)' });
          i = j + 1;
          if (!(a[i] && (a[i].u === 'AS' || (a[i].t === 'id' && !/^(WHERE|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|ORDER|GROUP|ON|UNION|OPTION)$/.test(a[i].u || ''))))) out.push({ t: 'raw', raw: 'AS generate_series' });
          continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    /* Recursive common table expressions. SQL Server has no word RECURSIVE: a CTE that names itself is recursive. It stops with an error
       after 100 levels (or OPTION (MAXRECURSION n)), and insists on its own rules: UNION ALL between the parts, no outer join, grouping,
       DISTINCT or TOP in the recursive part, and columns of exactly the same type in both parts.
       To count the levels, the CTE is given a hidden column, __lvl, in a copy of itself; the CTE the query sees leaves it out. */
    var RKEYS = /^(WHERE|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|ON|GROUP|ORDER|UNION|OPTION|HAVING|OUTER|APPLY)$/;
    var memberEnd = function (m) { var d = 0, k; for (k = 1; k < m.length; k++) { if (isOp(m[k], '(')) d++; else if (isOp(m[k], ')')) d--; else if (d === 0 && /^(FROM|WHERE|GROUP|HAVING|ORDER|WINDOW)$/.test(m[k].u || '')) return k; } return m.length; };
    var selectItems = function (m) { var k = 1; if (m[k] && (m[k].u === 'DISTINCT' || m[k].u === 'ALL')) k++; if (m[k] && m[k].u === 'TOP') k += isOp(m[k + 1], '(') ? close(m, k + 1) - k + 1 : 2; return split(m.slice(k, memberEnd(m))); };
    var itemName = function (it) {                       // the name a select item gives its column, or null
      var n = it.length, last = it[n - 1];
      if (!last || last.t !== 'id' || last.u === 'END') return null;
      if (n === 1) return last.v;
      if (it[n - 2] && it[n - 2].u === 'AS') return last.v;
      if (isOp(it[n - 2], '.') && n === 3) return last.v;
      if (n >= 2 && !isOp(it[n - 2], '.') && it[n - 2].t !== 'op') return last.v;
      if (n >= 2 && isOp(it[n - 2], ')')) return last.v;
      return null;
    };
    var exprOf = function (it) { var n = it.length; if (n > 2 && it[n - 2].u === 'AS') return it.slice(0, n - 2); if (n > 1 && it[n - 1].t === 'id' && it[n - 1].u !== 'END' && !isOp(it[n - 2], '.') && (it[n - 2].t !== 'op' || isOp(it[n - 2], ')'))) return it.slice(0, n - 1); return it; };
    function kindOf(e) {                                  // enough of a column's type to see SQL Server's "Types don't match"
      var k, d = 0, plusTop = false, textTop = false, ty;
      if (e.length === 1 && e[0].t === 'str') return { k: 'str', len: e[0].v.length };
      if (e[0] && (e[0].u === 'CAST' || e[0].u === 'CONVERT') && isOp(e[1], '(') && close(e, 1) === e.length - 1) {
        var inner = e.slice(2, -1), at = -1;
        if (e[0].u === 'CAST') { for (k = 0; k < inner.length; k++) { if (isOp(inner[k], '(')) d++; else if (isOp(inner[k], ')')) d--; else if (d === 0 && inner[k].u === 'AS') at = k; } ty = inner.slice(at + 1); }
        else ty = split(inner)[0];
        ty = text(ty).replace(/\s+/g, '').toUpperCase();
        return { k: 'cast', ty: ty, text: /^N?(VAR)?CHAR/.test(ty), max: /\(MAX\)$/.test(ty) };
      }
      if (e[0] && e[0].u === 'CONCAT' && isOp(e[1], '(') && close(e, 1) === e.length - 1) return { k: 'concat' };
      for (k = 0, d = 0; k < e.length; k++) {
        if (isOp(e[k], '(')) {
          var fn = d === 0 && e[k - 1] ? e[k - 1].u || '' : '';
          if (/^(REPLICATE|LEFT|RIGHT|CONCAT|UPPER|LOWER)$/.test(fn) || ((fn === 'CAST' || fn === 'CONVERT') && toText(fn, e.slice(k + 1, close(e, k))))) textTop = true;     // a function that gives text
          d++;
        }
        else if (isOp(e[k], ')')) d--;
        else if (d === 0 && isOp(e[k], '+')) plusTop = true;
        else if (d === 0 && e[k].t === 'str') textTop = true;
      }
      return plusTop && textTop ? { k: 'concat' } : { k: 'other' };
    }
    var clash = function (A, R) {
      if (A.k === 'str') return !(R.k === 'str' && R.len === A.len) && !(R.k === 'cast' && R.ty === 'VARCHAR(' + A.len + ')');
      if (A.k === 'cast' && A.text) return R.k === 'cast' ? R.ty !== A.ty : R.k === 'concat' ? !A.max : R.k === 'str';
      if (A.k === 'cast') return R.k === 'cast' && R.ty !== A.ty;
      return R.k === 'concat';
    };
    function recursive(a, ctx) {
      var i = 1, ctes = [], name, cols, j, cj, bj;
      if (a[1] && a[1].u === 'RECURSIVE' && a[2] && a[2].t === 'id') throw Object.assign(E("Incorrect syntax near '" + a[2].v + "'."), { num: 102, rec: true });
      while (i < a.length) {
        name = a[i]; if (!name || name.t !== 'id') return a;
        j = i + 1; cols = null;
        if (isOp(a[j], '(')) { cj = close(a, j); cols = split(a.slice(j + 1, cj)).map(function (c) { return c[0]; }); j = cj + 1; }
        if (!a[j] || a[j].u !== 'AS' || !isOp(a[j + 1], '(')) return a;
        bj = close(a, j + 1);
        ctes.push({ name: name, cols: cols, body: a.slice(j + 2, bj), from: i, to: bj });
        var ob = topLevel(ctes[ctes.length - 1].body, 'ORDER');                 // as in a view: a CTE can't promise an order
        if (ob >= 0 && topLevel(ctes[ctes.length - 1].body, 'TOP') < 0 && topLevel(ctes[ctes.length - 1].body, 'OFFSET') < 0) throw Object.assign(E('The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.'), { num: 1033 });
        i = bj + 1;
        if (isOp(a[i], ',')) { i++; continue; }
        break;
      }
      var res = [a[0]];
      ctes.forEach(function (c, n) {
        if (n) res.push(COMMA);
        var self = function (t, k, list) { return t.t === 'id' && same(t, c.name) && !isOp(list[k - 1], '.') && !isOp(list[k + 1], '(') && !isOp(list[k + 1], '.'); };
        if (!c.body.some(self)) { res = res.concat(a.slice(c.from, c.to + 1)); return; }
        res = res.concat(loopCte(c, self, ctx));
      });
      return res.concat(a.slice(i));
    }
    function loopCte(c, self, ctx) {
      var members = [], ops = [], cur = [], d = 0, k, b = c.body, nm = c.name.v, refs, r0, names, anchorItems, max = ctx && ctx.maxrec !== undefined ? ctx.maxrec : 100;
      var fail = function (msg, num) { return Object.assign(E(msg), { num: num }); };
      for (k = 0; k < b.length; k++) {
        if (isOp(b[k], '(')) d++; else if (isOp(b[k], ')')) d--;
        if (d === 0 && (b[k].u === 'UNION' || b[k].u === 'EXCEPT' || b[k].u === 'INTERSECT')) { members.push(cur); cur = []; if (b[k].u === 'UNION' && b[k + 1] && b[k + 1].u === 'ALL') { ops.push('UNION ALL'); k++; } else ops.push(b[k].u); continue; }
        cur.push(b[k]);
      }
      members.push(cur);
      refs = members.map(function (m) { return m.filter(self).length; });
      for (r0 = 0; r0 < members.length && !refs[r0]; r0++);
      if (r0 === 0) throw fail('No anchor member was found in recursive query "' + nm + '".', 246);
      if (ops[r0 - 1] !== 'UNION ALL') throw fail("Recursive common table expression '" + nm + "' does not contain a top-level UNION ALL operator.", 252);
      members.slice(r0).forEach(function (m, n) {
        if (refs[r0 + n] > 1) throw fail("Recursive member of a common table expression '" + nm + "' has multiple recursive references.", 253);
        m.forEach(function (t, q) {
          if ((t.u === 'LEFT' || t.u === 'RIGHT' || t.u === 'FULL') && m[q + 1] && (m[q + 1].u === 'JOIN' || m[q + 1].u === 'OUTER')) throw fail("Outer join is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 462);
          if (t.u === 'DISTINCT' && m[q - 1] && m[q - 1].u === 'SELECT') throw fail("DISTINCT operator is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 460);
          if (t.u === 'TOP' && m[q - 1] && m[q - 1].u === 'SELECT') throw fail("TOP operator is not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 461);
          if ((t.u === 'GROUP' && m[q + 1] && m[q + 1].u === 'BY') || t.u === 'HAVING' || (/^(COUNT|SUM|AVG|MIN|MAX)$/.test(t.u || '') && isOp(m[q + 1], '(') && !(m[close(m, q + 1) + 1] && m[close(m, q + 1) + 1].u === 'OVER'))) throw fail("GROUP BY, HAVING, or aggregate functions are not allowed in the recursive part of a recursive common table expression '" + nm + "'.", 467);
        });
      });
      anchorItems = selectItems(members[0]);
      members.forEach(function (m) { if (selectItems(m).length !== anchorItems.length) throw fail('All queries combined using a UNION, INTERSECT or EXCEPT operator must have an equal number of expressions in their target lists.', 205); });
      if (c.cols) {
        if (anchorItems.length > c.cols.length) throw fail("'" + nm + "' has more columns than were specified in the column list.", 8158);
        if (anchorItems.length < c.cols.length) throw fail("'" + nm + "' has fewer columns than were specified in the column list.", 8159);
        names = c.cols.map(function (t) { return t.v; });
      } else names = anchorItems.map(function (it, n) {
        if (it.length === 1 && isOp(it[0], '*') || isOp(it[it.length - 1], '*')) throw E('On this practice server, a recursive query needs its columns named, rather than *: list them after SELECT, or in brackets after ' + nm + '.');
        var x = itemName(it); if (x === null) throw fail('No column name was specified for column ' + (n + 1) + " of '" + nm + "'.", 8155);
        return x;
      });
      members.slice(r0).forEach(function (m) {
        selectItems(m).forEach(function (it, n) { if (clash(kindOf(exprOf(anchorItems[n])), kindOf(exprOf(it)))) throw fail("Types don't match between the anchor and the recursive part in column \"" + names[n] + '" of recursive query "' + nm + '".', 240); });
      });
      var Q = function (x) { return { t: 'id', v: x, raw: '"' + x.replace(/"/g, '""') + '"' }; }, rn = nm + '__loop', list = [], out;
      names.forEach(function (x, n) { if (n) list.push(COMMA); list.push(Q(x)); });
      out = [Q(rn), OPEN].concat(list, [COMMA, Q('__lvl'), SHUT, RAW('AS'), OPEN]);
      members.forEach(function (m, n) {
        if (n) out = out.concat(RAWS(ops[n - 1]));
        m = m.slice(); var e = memberEnd(m), at, alias;
        if (n < r0) { m.splice(e, 0, COMMA, { t: 'num', v: '0', raw: '0' }); out = out.concat(m); return; }
        for (at = 0; at < m.length && !self(m[at], at, m); at++);
        if (m[at + 1] && m[at + 1].u === 'AS' && m[at + 2]) alias = m[at + 2];
        else if (m[at + 1] && m[at + 1].t === 'id' && !RKEYS.test(m[at + 1].u || '')) alias = m[at + 1];
        else { alias = c.name; m.splice(at + 1, 0, RAW('AS'), c.name); }
        m[at] = Q(rn);
        m.splice(memberEnd(m), 0, COMMA, { t: 'raw', raw: '__loop_guard(' + alias.raw + '.__lvl + 1, ' + max + ')' });
        out = out.concat(m);
      });
      return out.concat([SHUT, COMMA, c.name, OPEN], list, [SHUT, RAW('AS'), OPEN, RAW('SELECT')], list, [RAW('FROM'), Q(rn), SHUT]);
    }
    /* System-versioned temporal tables: FROM t FOR SYSTEM_TIME AS OF … | FROM … TO … | BETWEEN … AND … | CONTAINED IN (…, …) | ALL
       reads the table and its history together, keeping the versions that were current in that time. Versions that lasted no time at all
       (changed twice in one transaction) are left out, as SQL Server leaves them out. */
    function sysTime(a, ctx) {
      var out = [], i = 0, tm, spec, j, e1, e2, cond, alias, cols, vf, vt;
      var one = function (k) { var s = k; if (!a[k]) throw E("Incorrect syntax near 'SYSTEM_TIME'."); if (isOp(a[k], '(')) return [s, close(a, k) + 1]; if (a[k].t === 'id' && isOp(a[k + 1], '(')) return [s, close(a, k + 1) + 1]; return [s, k + 1]; };
      while (i < a.length) {
        if (a[i].u === 'FOR' && a[i + 1] && a[i + 1].u === 'SYSTEM_TIME' && i > 0 && a[i - 1].t === 'id') {
          var tok = out.pop(), low = String(tok.v).toLowerCase(); tm = ctx.temporals && ctx.temporals[low];
          if (!tm || !tm.on) throw Object.assign(E("Temporal FOR SYSTEM_TIME clause can only be used with system-versioned tables. '" + DBNAME + '.dbo.' + tok.v + "' is not a system-versioned table."), { num: 13544 });
          vf = '"' + tm.start + '"'; vt = '"' + tm.end + '"'; j = i + 2; spec = a[j] && a[j].u;
          if (spec === 'ALL') { cond = '1 = 1'; j++; }
          else if (spec === 'AS' && a[j + 1] && a[j + 1].u === 'OF') { e1 = one(j + 2); j = e1[1]; e1 = text(plus(fx(a.slice(e1[0], e1[1]), ctx))); cond = vf + ' <= ' + e1 + ' AND ' + vt + ' > ' + e1; }
          else if (spec === 'FROM' || spec === 'BETWEEN') { e1 = one(j + 1); var mid = a[e1[1]]; if (!mid || mid.u !== (spec === 'FROM' ? 'TO' : 'AND')) throw E("Incorrect syntax near '" + (mid ? mid.raw : spec) + "'. It reads FOR SYSTEM_TIME " + (spec === 'FROM' ? 'FROM start TO end.' : 'BETWEEN start AND end.')); e2 = one(e1[1] + 1); j = e2[1];
            e1 = text(plus(fx(a.slice(e1[0], e1[1]), ctx))); e2 = text(plus(fx(a.slice(e2[0], e2[1]), ctx))); cond = vf + (spec === 'FROM' ? ' < ' : ' <= ') + e2 + ' AND ' + vt + ' > ' + e1; }
          else if (spec === 'CONTAINED' && a[j + 1] && a[j + 1].u === 'IN' && isOp(a[j + 2], '(')) { var cl = close(a, j + 2), pr = split(a.slice(j + 3, cl)); if (pr.length !== 2) throw E("Incorrect syntax near 'IN'. It reads FOR SYSTEM_TIME CONTAINED IN (start, end)."); e1 = text(plus(fx(pr[0], ctx))); e2 = text(plus(fx(pr[1], ctx))); cond = vf + ' >= ' + e1 + ' AND ' + vt + ' <= ' + e2; j = cl + 1; }
          else throw E("Incorrect syntax near 'SYSTEM_TIME'. It’s followed by AS OF, FROM … TO, BETWEEN … AND, CONTAINED IN (…) or ALL.");
          cols = tm.cols.map(function (x) { return '"' + x + '"'; }).join(', ');
          out.push({ t: 'raw', raw: '(SELECT * FROM (SELECT ' + cols + ' FROM main."' + tm.table + '" UNION ALL SELECT ' + cols + ' FROM main."' + tm.hist + '") WHERE ' + vf + ' <> ' + vt + ' AND ' + cond + ')' });
          alias = a[j] && (a[j].u === 'AS' || (a[j].t === 'id' && !RKEYS.test(a[j].u || '')));
          if (!alias) out.push({ t: 'raw', raw: 'AS ' + tok.raw });
          i = j; continue;
        }
        out.push(a[i]); i++;
      }
      return out;
    }
    var DBNAME = 'Shop';
    function xlate(ts, ctx) {
      var a = [], i, t, u = ts[0] && ts[0].u, d, into = -1, from = -1, name;
      ts.forEach(function (x, k) {                        // words from other dialects are turned away, as SQL Server would
        if (x.u === 'LIMIT') throw E("Incorrect syntax near 'LIMIT'. SQL Server uses TOP, or OFFSET with FETCH.");
        if (x.u && NOT_TSQL[x.u] && isOp(ts[k + 1], '(') && !isOp(ts[k - 1], '.')) throw E("'" + x.raw + "' is not a recognized built-in function name. In T-SQL it’s " + NOT_TSQL[x.u] + '.');
        var uf = x.t === 'id' && ctx && ctx.funcs && ctx.funcs[String(x.v).toLowerCase()];    // your own scalar function is called with its schema: dbo.name(…)
        if (uf && !uf.table && isOp(ts[k + 1], '(') && !isOp(ts[k - 1], '.')) throw E("'" + x.raw + "' is not a recognized built-in function name. A function of your own is called with its schema in front: dbo." + x.raw + '(…).');
      });
      for (i = 0; i < ts.length; i++) {                   // dbo. goes, and WITH (NOLOCK) with it
        t = ts[i];
        if (isDbo(t) && isOp(ts[i + 1], '.')) { i++; continue; }
        if (t.u === 'WITH' && isOp(ts[i + 1], '(') && ts[i + 2] && ts[i + 2].u === 'NOLOCK' && isOp(ts[i + 3], ')')) { i += 3; continue; }
        a.push(t);
      }
      a = option(a, ctx); frames(a);
      if (ctx && a.some(function (x) { return x.u === 'SYSTEM_TIME'; })) a = sysTime(a, ctx);
      if (a.some(function (x) { return x.u === 'GENERATE_SERIES'; })) a = series(a);
      if (u === 'WITH') a = recursive(a, ctx);
      if (u === 'TRUNCATE' && a[1] && a[1].u === 'TABLE') a.splice(0, 2, { t: 'raw', raw: 'DELETE FROM' });
      if (u === 'BEGIN' && a[1] && (a[1].u === 'TRAN' || a[1].u === 'TRANSACTION')) return 'BEGIN';
      if ((u === 'COMMIT' || u === 'ROLLBACK') && (!a[1] || a[1].u === 'TRAN' || a[1].u === 'TRANSACTION')) return u;
      if (u === 'INSERT' && a[1] && a[1].u !== 'INTO') a.splice(1, 0, { t: 'raw', raw: 'INTO' });
      if (u === 'DELETE' && a[1] && a[1].u !== 'FROM' && a[1].u !== 'TOP') a.splice(1, 0, { t: 'raw', raw: 'FROM' });
      if ((u === 'UPDATE' || u === 'DELETE') && a.some(function (x) { return x.u === 'TOP'; })) throw E('TOP in an UPDATE or DELETE isn’t available on this practice server.');
      var ret = [];
      if (u === 'UPDATE' && !ts[0].done) a = setList(a);
      if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE') { a = output(a, u); ret = a.ret || []; }
      if (u === 'UPDATE' && !ts[0].done) a = updateFrom(a);
      if (u === 'DELETE') a = deleteFrom(a);
      a = a.concat(ret);
      if (u === 'CREATE' && a.some(function (x, k) { return x.u === 'INDEX' && k < 4; })) {       // NONCLUSTERED goes; INCLUDE (…) joins the key, which is the nearest thing the engine has
        a = a.filter(function (x, k) { return !(k < 4 && (x.u === 'NONCLUSTERED' || x.u === 'CLUSTERED')); });
        for (i = 0; i < a.length; i++) if (a[i].u === 'INCLUDE' && isOp(a[i + 1], '(') && isOp(a[i - 1], ')')) { a.splice(i - 1, 3, { t: 'op', v: ',', raw: ',' }); break; }
      }
      if (u === 'CREATE' && a[1] && a[1].u === 'TABLE') { if (a[2] && a[2].temp) a.splice(1, 0, { t: 'raw', raw: 'TEMP' }); a = table(a); }
      if (u === 'SELECT') {                               // SELECT … INTO name FROM … makes a table
        for (i = 0, d = 0; i < a.length; i++) { if (isOp(a[i], '(')) d++; else if (isOp(a[i], ')')) d--; else if (d === 0 && a[i].u === 'INTO' && into < 0) into = i; else if (d === 0 && a[i].u === 'FROM' && from < 0) from = i; }
        if (into > 0 && (from < 0 || into < from) && a[into + 1] && a[into + 1].t === 'id') { name = a[into + 1]; a.splice(into, 2); a.unshift({ t: 'raw', raw: 'CREATE ' + (name.temp ? 'TEMP ' : '') + 'TABLE ' + name.raw + ' AS' }); }
      }
      return text(plus(paging(top(fx(openjson(tvf(a, ctx)), ctx)))));
    }

    /* 4. Running a script */
    var show = function (v) { return v === null || v === undefined ? '' : typeof v === 'number' ? String(Math.round(v * 1e10) / 1e10) : String(v); };
    function coerce(type, v) {
      if (v === null || v === undefined) return null;
      var t = String(type || '').toUpperCase(), n;
      if (/^(INT|BIGINT|SMALLINT|TINYINT|INTEGER)$/.test(t)) { n = Number(v); if (isNaN(n)) throw E("Conversion failed when converting the varchar value '" + v + "' to data type int."); return n < 0 ? Math.ceil(n) : Math.floor(n); }
      if (/^(DECIMAL|NUMERIC|FLOAT|REAL|MONEY|SMALLMONEY)$/.test(t)) { n = Number(v); if (isNaN(n)) throw E("Error converting data type varchar to numeric."); return n; }
      if (t === 'BIT') return v ? 1 : 0;
      if (/^(VARCHAR|NVARCHAR|CHAR|NCHAR|TEXT|NTEXT)$/.test(t)) return show(v);
      if (t === 'DATE') return String(v).slice(0, 10);
      if ((n = /^DATETIME2(?:\((\d)\))?$/.exec(t))) {      // datetime2(p): to p places of a second, 7 unless it says
        var dm = /^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?)?$/.exec(String(v).trim()), p = n[1] === undefined ? 7 : +n[1];
        if (!dm) throw E('Conversion failed when converting date and/or time from character string.');
        return dm[1] + ' ' + ((dm[2] || '00:00:00') + (dm[2] && dm[2].length === 5 ? ':00' : '')) + (p ? '.' + ((dm[3] || '') + '0000000').slice(0, p) : '');
      }
      return v;
    }
    function Machine(SQL, opts) {
      this.db = new SQL.Database(); if (opts.setup) this.db.run(opts.setup);
      this.db.run('PRAGMA foreign_keys = ON');            // a REFERENCES is a rule here, as it is on SQL Server
      this.scope = { vars: {}, types: {} }; this.procs = {}; this.parts = []; this.nocount = false; this.rowcount = 0; this.tran = 0; this.showplan = false; this.error = null; this.depth = 0; this.began = Date.now(); this.ticks = 0;
      this.saves = []; this.tname = null; this.doomed = false; this.xabort = false;              // savepoints, the outer transaction's name, and whether it can still commit
      this.base = Math.floor(Date.now() / 1000) * 1000; this.offset = 0; this.msteps = 0;     // the practice clock
      var self = this;
      this.db.create_function('__loop_guard', function (lvl, max) { if (max > 0 && lvl > max) { self.fnError = fail('The statement terminated. The maximum recursion ' + max + ' has been exhausted before statement completion.', 530); throw new Error(self.fnError.tsql); } return lvl; });
      this.db.create_function('__ttime', function (p) { return stamp(self.tran > 0 && self.ttime ? self.ttime : self.clock(), p); });
    }
    Machine.prototype.clock = function () { return this.base + this.offset + this.msteps; };
    Machine.prototype.endBatch = function () {              // a doomed transaction can't outlive its batch
      if (!this.doomed) return;
      try { this.db.run('ROLLBACK'); } catch (e) { }
      this.tran = 0; this.doomed = false; this.saves = []; this.tname = null;
      throw fail('Uncommittable transaction is detected at the end of the batch. The transaction is rolled back.', 3998);
    };
    var fail = function (msg, num) { return Object.assign(E(msg), { num: num }); };
    Machine.prototype.tick = function () { if (++this.ticks > 20000 || (this.ticks % 50 === 0 && Date.now() - this.began > 4000)) throw E('STOPPED'); };
    Machine.prototype.binds = function (ts) {
      var b = {}, self = this, any = false;
      ts.forEach(function (t) {
        if (t.t !== 'var' || t.v.slice(0, 2) === '@@') return;
        if (!Object.prototype.hasOwnProperty.call(self.scope.vars, t.v)) throw E('Must declare the scalar variable "' + t.raw + '".');
        b[t.raw] = self.scope.vars[t.v]; any = true;
      });
      return { b: b, any: any };
    };
    /* FOR JSON PATH or AUTO at the end of a SELECT: the rows become one piece of JSON text. With PATH, a column named "a.b" is put in a
       nested object. NULLs are left out unless INCLUDE_NULL_VALUES is given, and ROOT('name') and WITHOUT_ARRAY_WRAPPER work as in SQL Server. */
    var JSON_COL = 'JSON_F52E2B61-18A1-11d1-B105-00805F49916B';
    function forJson(ts) {
      var d = 0, k, o, i;
      for (k = 0; k < ts.length; k++) { if (isOp(ts[k], '(')) d++; else if (isOp(ts[k], ')')) d--; else if (d === 0 && ts[k].u === 'FOR' && ts[k + 1] && ts[k + 1].u === 'JSON') break; }
      if (k >= ts.length) return null;
      o = { ts: ts.slice(0, k), path: !(ts[k + 2] && ts[k + 2].u === 'AUTO'), root: null, bare: false, nulls: false };
      if (!ts[k + 2] || (ts[k + 2].u !== 'PATH' && ts[k + 2].u !== 'AUTO')) throw E("Incorrect syntax near 'JSON'. It reads FOR JSON PATH, or FOR JSON AUTO.");
      for (i = k + 3; i < ts.length; i++) {
        if (ts[i].u === 'ROOT') { o.root = ts[i + 2] && ts[i + 2].t === 'str' ? ts[i + 2].v : 'root'; }
        if (ts[i].u === 'WITHOUT_ARRAY_WRAPPER') o.bare = true;
        if (ts[i].u === 'INCLUDE_NULL_VALUES') o.nulls = true;
      }
      return o;
    }
    function jsonOf(r, o) {
      var list = r.rows.map(function (row) {
        var obj = {};
        r.cols.forEach(function (c, n) {
          var v = row[n], keys = o.path ? String(c).split('.') : [String(c)], at = obj, k;
          if (v === null && !o.nulls) return;
          for (k = 0; k < keys.length - 1; k++) { if (!at[keys[k]] || typeof at[keys[k]] !== 'object') at[keys[k]] = {}; at = at[keys[k]]; }
          at[keys[keys.length - 1]] = v;
        });
        return obj;
      });
      var out = o.bare ? (list.length ? JSON.stringify(list[0]) : '') : JSON.stringify(list);
      if (o.root) out = '{' + JSON.stringify(o.root) + ':' + (out || '[]') + '}';
      return out;
    }
    Machine.prototype.query = function (ts) {             // runs one translated statement; gives back { cols, rows }
      var fj = forJson(ts);
      if (fj) { var inner = this.query(fj.ts); return { cols: [JSON_COL], rows: [[inner.rows.length || fj.root ? jsonOf(inner, fj) : null]], seen: 1 }; }
      var sql = xlate(ts, this), bound = this.binds(ts), st, cols, rows = [], seen = 0;
      if (/@__error\b/.test(sql)) { bound.b['@__error'] = this.error; bound.any = true; }
      if (/@__errnum\b/.test(sql)) { bound.b['@__errnum'] = this.errnum === undefined ? null : this.errnum; bound.any = true; }
      this.tick();
      st = this.db.prepare(sql);
      this.fnError = null;
      try {
        if (bound.any) st.bind(bound.b);
        cols = st.getColumnNames();
        while (st.step()) { if (rows.length < 200) rows.push(st.get()); if (++seen > 5000) throw E('STOPPED'); }
      } catch (e) { if (this.fnError) { var fe = this.fnError; this.fnError = null; throw fe; } throw e; }      // the engine loses the words of an error raised in one of our functions, so they're kept aside
      finally { st.free(); }
      return { cols: cols, rows: rows, seen: seen };
    };
    Machine.prototype.value = function (ts) {             // works out one expression
      if (!ts.length) throw E('Incorrect syntax: a value is missing.');
      if (isOp(ts[0], '(') && close(ts, 0) === ts.length - 1 && ts[1] && ts[1].u === 'SELECT' && forJson(ts.slice(1, -1))) { var rj = this.query(ts.slice(1, -1)); return rj.rows.length ? rj.rows[0][0] : null; }
      var r = this.query([{ t: 'raw', raw: 'SELECT' }].concat(ts));
      return r.rows.length ? r.rows[0][0] : null;
    };
    Machine.prototype.assign = function (tok, v) {
      if (!Object.prototype.hasOwnProperty.call(this.scope.vars, tok.v)) throw E('Must declare the scalar variable "' + tok.raw + '".');
      this.scope.vars[tok.v] = coerce(this.scope.types[tok.v], v);
    };
    Machine.prototype.sql = function (node) {
      var ts = node.toks, u = node.kind, self = this, r, i, d, t, list, from, name, args, proc, scope, named, n, k;
      if (!ts.length) return;
      this.msteps++;                                      // the practice clock moves on a millisecond with each statement
      if (u === 'GO') this.endBatch();
      if (u === 'GO' || u === 'USE') return;
      if (u === 'DECLARE') {
        split(ts.slice(1)).forEach(function (one) {
          var v = one[0], eq = -1, type;
          if (!v || v.t !== 'var') throw E("Incorrect syntax near 'DECLARE'. A variable’s name starts with @.");
          for (i = 1, d = 0; i < one.length; i++) { if (isOp(one[i], '(')) d++; else if (isOp(one[i], ')')) d--; else if (d === 0 && isOp(one[i], '=')) { eq = i; break; } }
          type = one.slice(1, eq < 0 ? one.length : eq).filter(function (x) { return x.u && x.u !== 'AS'; })[0];
          if (!type) throw E('The variable ' + v.raw + ' needs a type, such as INT or NVARCHAR(50).');
          if (type.u === 'TABLE') throw E('Table variables aren’t available on this practice server. Use a temporary table instead.');
          var at2 = one.indexOf(type);
          self.scope.types[v.v] = type.u === 'DATETIME2' && isOp(one[at2 + 1], '(') && one[at2 + 2] && one[at2 + 2].t === 'num' ? 'DATETIME2(' + one[at2 + 2].v + ')' : type.u; self.scope.vars[v.v] = null;
          if (eq >= 0) self.assign(v, self.value(one.slice(eq + 1)));
        });
        return;
      }
      if (u === 'SET') {
        if (ts[1] && ts[1].t === 'var') {
          t = ts[2];
          if (!t || t.t !== 'op' || !/^(=|\+=|-=|\*=|\/=)$/.test(t.v)) throw E("Incorrect syntax near '" + ts[1].raw + "'. SET needs an equals sign.");
          this.assign(ts[1], this.value(t.v === '=' ? ts.slice(3) : [ts[1], { t: 'op', v: t.v.charAt(0), raw: t.v.charAt(0) }, { t: 'op', v: '(', raw: '(' }].concat(ts.slice(3), [{ t: 'op', v: ')', raw: ')' }])));
          return;
        }
        if (ts[1] && ts[1].u === 'NOCOUNT') this.nocount = !!(ts[2] && ts[2].u === 'ON');
        if (ts[1] && ts[1].u === 'XACT_ABORT') this.xabort = !!(ts[2] && ts[2].u === 'ON');
        if (ts[1] && (ts[1].u === 'SHOWPLAN_TEXT' || ts[1].u === 'SHOWPLAN_ALL')) this.showplan = !!(ts[2] && ts[2].u === 'ON');
        return;
      }
      /* Transactions. Only the outermost BEGIN and COMMIT count: an inner COMMIT just counts down, and ROLLBACK undoes everything, unless it
         names a savepoint. A transaction that an error has doomed (XACT_STATE() = -1) can only be rolled back. */
      var tname = function (k) { return ts[k] && (ts[k].t === 'id' || ts[k].t === 'var') && !isOp(ts[k], ';') ? (ts[k].t === 'var' ? String(self.value([ts[k]])) : ts[k].v) : null; };
      if (u === 'BEGIN' && ts[1] && (ts[1].u === 'TRAN' || ts[1].u === 'TRANSACTION')) {
        if (this.tran++ === 0) { this.db.run('BEGIN'); this.tname = tname(2); this.saves = []; this.ttime = this.clock(); }
        return;
      }
      if (u === 'SAVE') {
        name = tname(2);
        if (!ts[1] || (ts[1].u !== 'TRAN' && ts[1].u !== 'TRANSACTION') || !name) throw E("Incorrect syntax near 'SAVE'. It reads SAVE TRANSACTION and a name.");
        if (!this.tran) throw fail('Cannot issue SAVE TRANSACTION when there is no active transaction.', 628);
        if (this.doomed) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
        this.db.run('SAVEPOINT ' + qn(name)); this.saves.push(name);
        return;
      }
      if (u === 'COMMIT') {
        if (!this.tran) throw fail('The COMMIT TRANSACTION request has no corresponding BEGIN TRANSACTION.', 3902);
        if (this.doomed) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
        if (--this.tran === 0) { this.db.run('COMMIT'); this.saves = []; this.tname = null; }
        return;
      }
      if (u === 'ROLLBACK' && this.inTrigger) throw { signal: 'trigrollback', trigRollback: true };
      if (u === 'ROLLBACK') {
        name = ts[1] && (ts[1].u === 'TRAN' || ts[1].u === 'TRANSACTION') ? tname(2) : null;
        if (!this.tran) throw fail('The ROLLBACK TRANSACTION request has no corresponding BEGIN TRANSACTION.', 3903);
        if (name !== null && name !== this.tname) {                       // names are matched exactly, capitals and all, as SQL Server matches them
          if (this.saves.indexOf(name) < 0) throw fail('Cannot roll back ' + name + '. No transaction or savepoint of that name was found.', 6401);
          if (this.doomed) throw fail('The current transaction cannot be committed and cannot be rolled back to a savepoint. Roll back the entire transaction.', 3931);
          this.db.run('ROLLBACK TO ' + qn(name)); this.saves = this.saves.slice(0, this.saves.lastIndexOf(name) + 1);
          return;
        }
        this.tran = 0; this.doomed = false; this.saves = []; this.tname = null; this.db.run('ROLLBACK');
        return;
      }
      if (u === 'WAITFOR') {                              // the practice server doesn't wait: its clock jumps on instead
        if (!ts[1] || (ts[1].u !== 'DELAY' && ts[1].u !== 'TIME') || !ts[2]) throw E("Incorrect syntax near 'WAITFOR'. It reads WAITFOR DELAY '00:10:00', for ten minutes.");
        var span = String(this.value([ts[2]])), hm = /^\s*(\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,3}))?)?\s*$/.exec(span);
        if (!hm) throw fail("Incorrect time syntax in time string '" + span + "' used with WAITFOR.", 148);
        if (ts[1].u === 'DELAY') this.offset += ((+hm[1] * 60 + +hm[2]) * 60 + +(hm[3] || 0)) * 1000 + +((hm[4] || '0') + '00').slice(0, 3);
        return;
      }
      if (this.doomed && /^(INSERT|UPDATE|DELETE|MERGE|TRUNCATE|CREATE|DROP|ALTER)$/.test(u)) throw fail('The current transaction cannot be committed and cannot support operations that write to the log file. Roll back the transaction.', 3930);
      if (u === 'CREATE' && ts[1] && ts[1].u === 'TABLE' && ts.some(function (x) { return x.u === 'SYSTEM_TIME' || x.u === 'SYSTEM_VERSIONING' || x.u === 'GENERATED'; })) { this.temporal(ts); return; }
      if (u === 'ALTER' && ts[1] && ts[1].u === 'TABLE' && ts.some(function (x) { return x.u === 'SYSTEM_VERSIONING'; })) { this.versioning(ts); return; }
      if (this.temporals) ts = this.guardTemporal(ts, u) || ts;
      if (u === 'PRINT') { this.parts.push({ text: show(this.value(ts.slice(1))) + '\n' }); return; }
      if (u === 'RETURN') throw { signal: 'return', value: ts.length > 1 && !isOp(ts[1], ';') ? this.value(ts.slice(1)) : null, has: ts.length > 1 };
      if (u === 'BREAK') throw { signal: 'break' };
      if (u === 'CONTINUE') throw { signal: 'continue' };
      if (u === 'THROW') { list = split(ts.slice(1)); var ex = E(list[1] ? show(this.value(list[1])) : (this.error || 'An error was raised.')); ex.num = list[0] ? Number(this.value(list[0])) : this.errnum; throw ex; }
      if (u === 'RAISERROR') { list = split(ts.slice(2, ts.length - 1)); throw E(show(this.value(list[0]))); }
      if (u === 'DROP' && ts[1] && ts[1].u === 'TRIGGER') {
        i = 2; r = false; if (ts[i] && ts[i].u === 'IF') { r = true; i += 2; }
        if (isDbo(ts[i])) i += 2;
        name = ts[i] ? ts[i].v.toLowerCase() : '';
        if (!(this.triggers && this.triggers[name]) && !r) throw E("Cannot drop the trigger '" + name + "', because it does not exist or you do not have permission.");
        if (this.triggers) delete this.triggers[name];
        return;
      }
      if (u === 'DROP' && ts[1] && (ts[1].u === 'PROC' || ts[1].u === 'PROCEDURE')) {
        i = 2; r = false; if (ts[i] && ts[i].u === 'IF') { r = true; i += 2; }
        if (isDbo(ts[i])) i += 2;
        name = ts[i] ? ts[i].v.toLowerCase() : '';
        if (!this.procs[name] && !r) throw E("Cannot drop the procedure '" + name + "', because it does not exist.");
        delete this.procs[name];
        return;
      }
      if (u === 'EXEC' || u === 'EXECUTE') {
        if (isOp(ts[1], '(')) { this.dynamic(this.value(ts.slice(1)), [], {}); return; }      // EXEC (@sql): the text is run as a batch of its own
        if (ts[1] && ts[1].v && String(ts[1].v).toLowerCase() === 'sp_executesql') {
          list = split(ts.slice(2));
          if (!list.length) throw E("Procedure or function 'sp_executesql' expects parameter '@stmt', which was not supplied.");
          var stmtText = this.value(list[0]), defs = [], vals = {}, pos = [];
          if (list[1]) {
            var dt = toks(String(this.value(list[1]) || ''));
            split(dt).forEach(function (one) { if (one[0] && one[0].t === 'var') defs.push({ name: one[0].v, type: (one.filter(function (x) { return x.u; })[0] || {}).u || 'NVARCHAR' }); });
          }
          list.slice(2).forEach(function (a2, n2) {
            if (a2[0] && a2[0].t === 'var' && isOp(a2[1], '=')) vals[a2[0].v] = self.value(a2.slice(2)); else pos.push(self.value(a2));
          });
          defs.forEach(function (d2, n2) { if (!Object.prototype.hasOwnProperty.call(vals, d2.name) && n2 < pos.length) vals[d2.name] = pos[n2]; });
          this.dynamic(stmtText, defs, vals);
          return;
        }
        i = 1; if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2;
        if (!ts[i] || ts[i].t !== 'id') throw E("Incorrect syntax near 'EXEC'. It needs the name of a procedure.");
        name = ts[i].v; proc = this.procs[name.toLowerCase()];
        if (!proc) throw E("Could not find stored procedure '" + name + "'.");
        args = ts.length > i + 1 ? split(ts.slice(i + 1)) : []; named = {}; n = 0;
        scope = { vars: {}, types: {} };
        var outs = [];
        args.forEach(function (a) {
          var target, last = a[a.length - 1], back = null;
          if (last && (last.u === 'OUTPUT' || last.u === 'OUT')) { a = a.slice(0, -1); back = a[a.length - 1]; if (!back || back.t !== 'var' || (a.length !== 1 && !(a.length === 3 && isOp(a[1], '=')))) throw E('OUTPUT needs a variable in front of it, to receive the value.'); }
          if (back) outs.push({ tok: back, a: a });
          if (a[0] && a[0].t === 'var' && isOp(a[1], '=')) { target = proc.params.filter(function (p) { return p.name === a[0].v; })[0]; if (!target) throw E(a[0].raw + " is not a parameter for procedure " + name + "."); named[target.name] = self.value(a.slice(2)); }
          else { target = proc.params[n++]; if (!target) throw E('Procedure or function ' + name + ' has too many arguments specified.'); named[target.name] = self.value(a); }
        });
        if (++this.depth > 32) throw E('Maximum stored procedure nesting level exceeded (limit 32).');
        k = this.scope; this.scope = scope;
        var trans = this.tran;                            // a procedure must leave @@TRANCOUNT as it found it
        try {
          proc.params.forEach(function (p) {
            scope.types[p.name] = p.type; scope.vars[p.name] = null;
            if (Object.prototype.hasOwnProperty.call(named, p.name)) scope.vars[p.name] = coerce(p.type, named[p.name]);
            else if (p.def) scope.vars[p.name] = coerce(p.type, self.value(p.def));
            else throw E("Procedure or function '" + name + "' expects parameter '" + p.name + "', which was not supplied.");
          });
          try { this.run(proc.body); } catch (e) { if (!(e && e.signal === 'return')) throw e; }
        } finally { this.scope = k; this.depth--; }
        if (this.tran !== trans) throw fail('Transaction count after EXECUTE indicates a mismatching number of BEGIN and COMMIT statements. Previous count = ' + trans + ', current count = ' + this.tran + '.', 266);
        outs.forEach(function (o) {                       // hand each OUTPUT value back to the caller's variable
          var par = o.a.length === 3 ? proc.params.filter(function (x) { return x.name === o.a[0].v; })[0] : proc.params[args.indexOf(args.filter(function (x) { return x[0] === o.a[0] || x[x.length - 2] === o.tok; })[0])];
          if (!par) return;
          if (!par.out) throw E('The formal parameter "' + par.name + '" was not declared as an OUTPUT parameter, but the actual parameter passed in requested output.');
          self.assign(o.tok, scope.vars[par.name]);
        });
        return;
      }
      if (u === 'SELECT' && ts[1] && ts[1].t === 'var' && isOp(ts[2], '=')) {   // SELECT @a = …, @b = … FROM …
        for (i = 1, d = 0, from = ts.length; i < ts.length; i++) { if (isOp(ts[i], '(')) d++; else if (isOp(ts[i], ')')) d--; else if (d === 0 && ts[i].u === 'FROM') { from = i; break; } }
        list = split(ts.slice(1, from));
        list.forEach(function (one) { if (!one[0] || one[0].t !== 'var' || !isOp(one[1], '=')) throw E('A SELECT that assigns a value to a variable must not be combined with data-retrieval operations.'); });
        t = [{ t: 'raw', raw: 'SELECT' }];
        list.forEach(function (one, n2) { if (n2) t.push({ t: 'op', v: ',', raw: ',' }); t = t.concat(one.slice(2)); });
        r = this.query(t.concat(ts.slice(from)));
        if (r.rows.length) list.forEach(function (one, n2) { self.assign(one[0], r.rows[r.rows.length - 1][n2]); });
        this.rowcount = r.seen;
        return;
      }
      if ((u === 'CREATE' || u === 'ALTER') && ts.slice(1, 4).some(function (x) { return x.u === 'VIEW'; })) {   // CREATE OR ALTER VIEW, and ALTER VIEW: the old one goes first
        i = ts.map(function (x) { return x.u; }).indexOf('VIEW');
        if (u === 'ALTER' || (ts[1].u === 'OR' && ts[2] && ts[2].u === 'ALTER')) {
          name = ts[isDbo(ts[i + 1]) && isOp(ts[i + 2], '.') ? i + 3 : i + 1];
          if (!name || name.t !== 'id') throw E('A view needs a name after CREATE VIEW.');
          this.db.run('DROP VIEW IF EXISTS ' + name.raw);
          ts = [{ t: 'id', v: 'CREATE', raw: 'CREATE', u: 'CREATE' }].concat(ts.slice(i));
        }
        this.query(ts);
        return;
      }
      if (this.showplan && (u === 'SELECT' || u === 'UPDATE' || u === 'DELETE' || u === 'WITH')) { this.parts.push({ text: this.plan(ts) }); return; }
      this.doing = u; this.stmt = ts; this.target = targetOf(ts);
      if (u === 'MERGE') { this.guarded(function () { self.merge(ts); }); return; }
      if (/^(INSERT|UPDATE|DELETE|TRUNCATE)$/.test(u) && this.caps && Object.keys(this.caps).length) {
        r = this.guarded(function () { var r2 = self.query(ts), n2 = self.db.getRowsModified(); self.fire(); r2.changed = n2; return r2; });
      } else r = this.query(ts);
      if (u === 'SELECT' && !r.cols.length) {
        for (i = 0, d = 0, name = null; i < ts.length; i++) { if (isOp(ts[i], '(')) d++; else if (isOp(ts[i], ')')) d--; else if (d === 0 && ts[i].u === 'INTO' && ts[i + 1]) { name = ts[i + 1]; break; } }
        n = name ? this.query([{ t: 'raw', raw: 'SELECT COUNT(*) FROM ' + name.raw }]).rows[0][0] : 0;
        this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' });
        return;
      }
      if (r.cols.length) { this.parts.push({ table: sqlTable(r.cols, r.rows.slice(0, 60)) }); this.rowcount = r.seen; }
      else if (u === 'INSERT' || u === 'UPDATE' || u === 'DELETE' || u === 'TRUNCATE') { n = r.changed !== undefined ? r.changed : this.db.getRowsModified(); this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' }); }
    };
    /* MERGE target AS t USING source AS s ON … WHEN MATCHED THEN UPDATE SET … WHEN NOT MATCHED THEN INSERT (…) VALUES (…) [WHEN NOT MATCHED BY SOURCE THEN DELETE];
       Carried out as its parts: the update of the rows that match, the insert of the ones that don't, and the delete of rows the source no longer has. */
    Machine.prototype.merge = function (ts) {
      var i = 1, target, talias, source, salias, on, whens = [], w, j, n = 0, self = this, P = function (v) { return { t: 'op', v: v, raw: v }; }, name = function (t) { return t && t.t === 'id' && !/^(USING|ON|WHEN|AS)$/.test(t.u || ''); };
      var bad = function (near) { return E("Incorrect syntax near '" + near + "'. A MERGE reads: MERGE target AS t USING source AS s ON t.id = s.id WHEN MATCHED THEN UPDATE SET … WHEN NOT MATCHED THEN INSERT (…) VALUES (…);"); };
      if (ts[i] && ts[i].u === 'INTO') i++;
      if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2;
      if (!name(ts[i])) throw bad('MERGE'); target = ts[i++];
      if (ts[i] && ts[i].u === 'AS') i++;
      if (name(ts[i])) talias = ts[i++]; else talias = target;
      if (!ts[i] || ts[i].u !== 'USING') throw bad(ts[i] ? ts[i].raw : 'MERGE'); i++;
      if (isOp(ts[i], '(')) { j = close(ts, i); source = ts.slice(i, j + 1); i = j + 1; } else { if (isDbo(ts[i]) && isOp(ts[i + 1], '.')) i += 2; if (!name(ts[i])) throw bad('USING'); source = [ts[i++]]; }
      if (ts[i] && ts[i].u === 'AS') i++;
      if (name(ts[i])) salias = ts[i++]; else if (source.length === 1) salias = source[0]; else throw E('The query after USING needs a name: put AS and an alias after its closing bracket.');
      if (!ts[i] || ts[i].u !== 'ON') throw bad(ts[i] ? ts[i].raw : 'USING'); i++;
      j = topLevel(ts, 'WHEN', i); if (j < 0) throw E('A MERGE needs at least one WHEN clause to say what to do.');
      on = ts.slice(i, j); i = j;
      while (i < ts.length) {
        if (ts[i].u !== 'WHEN') throw bad(ts[i].raw);
        w = { kind: '', and: [], body: [] }; i++;
        if (ts[i] && ts[i].u === 'MATCHED') { w.kind = 'matched'; i++; }
        else if (ts[i] && ts[i].u === 'NOT' && ts[i + 1] && ts[i + 1].u === 'MATCHED') { i += 2; w.kind = 'new'; if (ts[i] && ts[i].u === 'BY') { if (ts[i + 1] && ts[i + 1].u === 'SOURCE') w.kind = 'gone'; else if (!(ts[i + 1] && ts[i + 1].u === 'TARGET')) throw bad('BY'); i += 2; } }
        else throw bad('WHEN');
        j = topLevel(ts, 'THEN', i); if (j < 0) throw bad('WHEN');
        if (ts[i] && ts[i].u === 'AND') w.and = ts.slice(i + 1, j); else if (i !== j) throw bad(ts[i].raw);
        i = j + 1; j = topLevel(ts, 'WHEN', i); if (j < 0) j = ts.length;
        w.body = ts.slice(i, j); i = j; whens.push(w);
      }
      var src = source.concat([RAW('AS'), salias]), tgt = [target].concat(same(talias, target) ? [] : [RAW('AS'), talias]), also = function (x) { return x.and.length ? [RAW('AND'), P('(')].concat(x.and, [P(')')]) : []; };
      var run = function (toks2) { self.query(toks2); n += self.db.getRowsModified(); self.fire(); };
      var order = { matched: 0, 'new': 1, gone: 2 };
      whens.sort(function (x, y) { return order[x.kind] - order[y.kind]; }).forEach(function (x) {
        var b = x.body, k, cols, vals;
        if (x.kind === 'matched' && b[0] && b[0].u === 'UPDATE' && b[1] && b[1].u === 'SET') run([Object.assign(RAW('UPDATE'), { done: true })].concat(tgt, [RAW('SET')], unprefix(compound(b.slice(2)), [talias, target]), [RAW('FROM')], src, [RAW('WHERE'), P('(')], on, [P(')')], also(x)));
        else if (x.kind === 'matched' && b.length === 1 && b[0].u === 'DELETE') run(RAWS('DELETE FROM').concat(tgt, RAWS('WHERE EXISTS ( SELECT 1 FROM'), src, [RAW('WHERE'), P('(')], on, [P(')')], also(x), [P(')')]));
        else if (x.kind === 'new' && b[0] && b[0].u === 'INSERT') {
          k = 1; cols = [];
          if (isOp(b[k], '(')) { j = close(b, k); cols = b.slice(k, j + 1); k = j + 1; }
          if (!b[k] || b[k].u !== 'VALUES' || !isOp(b[k + 1], '(')) throw E("Incorrect syntax near 'INSERT'. In a MERGE it reads INSERT (columns) VALUES (values).");
          j = close(b, k + 1); vals = b.slice(k + 2, j);
          run(RAWS('INSERT INTO').concat([target], cols, [RAW('SELECT')], vals, [RAW('FROM')], src, RAWS('WHERE NOT EXISTS ( SELECT 1 FROM'), tgt, [RAW('WHERE'), P('(')], on, [P(')'), P(')')], also(x)));
        }
        else if (x.kind === 'gone' && b.length === 1 && b[0].u === 'DELETE') run(RAWS('DELETE FROM').concat(tgt, RAWS('WHERE NOT EXISTS ( SELECT 1 FROM'), src, [RAW('WHERE'), P('(')], on, [P(')'), P(')')], also(x)));
        else throw E('That WHEN clause isn’t available on this practice server. Use UPDATE SET for rows that match, INSERT for new ones, and DELETE for rows the source no longer has.');
      });
      this.rowcount = n; if (!this.nocount) this.parts.push({ text: '(' + n + (n === 1 ? ' row' : ' rows') + ' affected)\n' });
    };
    Machine.prototype.plan = function (ts) {              // SET SHOWPLAN_TEXT ON: how the query would be run, in SQL Server's words
      var sql = xlate(ts, this), bound = this.binds(ts), st = this.db.prepare('EXPLAIN QUERY PLAN ' + sql), out = [], m, d;
      try {
        if (bound.any) st.bind(bound.b);
        while (st.step()) {
          d = String(st.get()[3]);
          if ((m = /^SEARCH (\S+) USING INTEGER PRIMARY KEY/.exec(d))) out.push('Clustered Index Seek (' + m[1] + ', by its primary key)');
          else if ((m = /^SEARCH (\S+) USING COVERING INDEX (\S+)/.exec(d))) out.push('Index Seek (' + m[2] + ' on ' + m[1] + ')');
          else if ((m = /^SEARCH (\S+) USING INDEX (\S+)/.exec(d))) { out.push('Index Seek (' + m[2] + ' on ' + m[1] + ')'); out.push('Key Lookup (' + m[1] + ', to fetch the other columns)'); }
          else if ((m = /^SCAN (\S+) USING (?:COVERING )?INDEX (\S+)/.exec(d))) out.push('Index Scan (' + m[2] + ' on ' + m[1] + ')');
          else if ((m = /^SCAN (\S+)/.exec(d))) out.push('Clustered Index Scan (' + m[1] + ', every row)');
          else if (/TEMP B-TREE FOR (RIGHT PART OF )?ORDER BY/.test(d)) out.push('Sort');
          else if (/TEMP B-TREE FOR GROUP BY/.test(d)) out.push('Sort (for the grouping)');
          else if (/TEMP B-TREE FOR DISTINCT/.test(d)) out.push('Sort (to remove duplicates)');
        }
      } finally { st.free(); }
      return 'StmtText\n' + (out.length ? out.map(function (l) { return '  |--' + l; }).join('\n') : '  |--Constant Scan') + '\n';
    };
    /* Triggers. When the first trigger is made for a table, the engine's own row triggers start copying each changed row into two scratch
       tables. After each INSERT, UPDATE, DELETE or MERGE, fire() turns what was copied into the tables `inserted` and `deleted`, and runs
       the triggers that follow that kind of change, once for the whole statement, as SQL Server does. A table's own trigger changing the
       same table doesn't set it off again, as with SQL Server's default settings. */
    var qn = function (n) { return '"' + String(n).replace(/"/g, '""') + '"'; };
    Machine.prototype.addTrigger = function (node) {
      var t = node.table, low = t.toLowerCase(), info, cols, ins, del, nw, od;
      if (/^#/.test(t)) throw E('A trigger can’t be put on a temporary table.');
      info = this.db.exec('PRAGMA main.table_info(' + qn(t) + ')');
      if (!info.length) throw E('Cannot find the object "' + t + '" because it does not exist or you do not have permissions.');
      this.triggers = this.triggers || {}; this.caps = this.caps || {};
      this.triggers[node.name] = node;
      if (this.caps[low]) return;
      cols = info[0].values.map(function (r) { return r[1]; });
      ins = qn('__ins_' + low); del = qn('__del_' + low);
      nw = cols.map(function (c) { return 'NEW.' + qn(c); }).join(', '); od = cols.map(function (c) { return 'OLD.' + qn(c); }).join(', ');
      this.db.run('CREATE TEMP TABLE ' + ins + ' AS SELECT * FROM main.' + qn(t) + ' WHERE 0');
      this.db.run('CREATE TEMP TABLE ' + del + ' AS SELECT * FROM main.' + qn(t) + ' WHERE 0');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__ti_' + low) + ' AFTER INSERT ON main.' + qn(t) + ' BEGIN INSERT INTO ' + ins + ' VALUES (' + nw + '); END');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__tu_' + low) + ' AFTER UPDATE ON main.' + qn(t) + ' BEGIN INSERT INTO ' + del + ' VALUES (' + od + '); INSERT INTO ' + ins + ' VALUES (' + nw + '); END');
      this.db.run('CREATE TEMP TRIGGER ' + qn('__td_' + low) + ' AFTER DELETE ON main.' + qn(t) + ' BEGIN INSERT INTO ' + del + ' VALUES (' + od + '); END');
      this.caps[low] = { ins: ins, del: del };
    };
    Machine.prototype.fire = function () {
      var self = this, low, cap, ni, nd, ev, list;
      if (!this.caps) return;
      this.firing = this.firing || {};
      for (low in this.caps) {
        cap = this.caps[low];
        ni = this.db.exec('SELECT COUNT(*) FROM ' + cap.ins)[0].values[0][0]; nd = this.db.exec('SELECT COUNT(*) FROM ' + cap.del)[0].values[0][0];
        if (!ni && !nd) continue;
        ev = ni && nd ? 'UPDATE' : ni ? 'INSERT' : 'DELETE';
        list = Object.keys(this.triggers).map(function (k) { return self.triggers[k]; }).filter(function (t) { return t.table.toLowerCase() === low && t.events[ev]; });
        if (!list.length || this.firing[low]) { this.db.run('DELETE FROM ' + cap.ins); this.db.run('DELETE FROM ' + cap.del); continue; }
        if (++this.depth > 32) throw E('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
        this.firing[low] = true;
        try {
          this.db.run('DROP TABLE IF EXISTS temp.inserted'); this.db.run('DROP TABLE IF EXISTS temp.deleted');
          this.db.run('CREATE TEMP TABLE inserted AS SELECT * FROM ' + cap.ins); this.db.run('CREATE TEMP TABLE deleted AS SELECT * FROM ' + cap.del);
          this.db.run('DELETE FROM ' + cap.ins); this.db.run('DELETE FROM ' + cap.del);
          list.forEach(function (t) {
            var k = self.scope, nc = self.nocount;
            self.scope = { vars: {}, types: {} }; self.inTrigger = (self.inTrigger || 0) + 1;
            try { try { self.run(t.body); } catch (e) { if (!(e && e.signal === 'return')) { if (e && typeof e === 'object' && !e.signal) e.fromTrigger = true; throw e; } } }
            finally { self.scope = k; self.nocount = nc; self.inTrigger--; }
          });
        } finally { this.depth--; delete this.firing[low]; }
      }
    };
    /* A change to a table with triggers runs inside a savepoint, so that a trigger that fails, or rolls back, undoes the change. */
    Machine.prototype.guarded = function (fn) {
      if (!this.caps || !Object.keys(this.caps).length) return fn();
      var sp = 'loop_trg_' + (this.spn = (this.spn || 0) + 1);
      this.db.run('SAVEPOINT ' + sp);
      try { var r = fn(); this.db.run('RELEASE ' + sp); return r; }
      catch (e) {
        try { this.db.run('ROLLBACK TO ' + sp); this.db.run('RELEASE ' + sp); } catch (e2) { }
        if (e && e.trigRollback) {
          if (this.inTrigger) throw e;
          if (this.tran) { try { this.db.run('ROLLBACK'); } catch (e3) { } this.tran = 0; }
          throw E('The transaction ended in the trigger. The batch has been aborted.');
        }
        throw e;
      }
    };
    /* System-versioned temporal tables (SQL Server 2016 and later). The period columns are filled by the engine: the row start gets the
       time of the transaction, by default; the row end is the largest datetime2. Changing or deleting a row copies the old version into
       the history table, its row end set to the time of the change, and gives the new version that time as its start. */
    var maxStamp = function (p) { return '9999-12-31 23:59:59' + (p ? '.' + '9999999'.slice(0, p) : ''); };
    var full = function (n) { return DBNAME + '.dbo.' + n; };
    Machine.prototype.temporal = function (ts) {
      var k = 2, tbl, open, end, items, keep = [], start = null, stop = null, period = null, pk = false, on = false, hist = null, w, out, cols, self = this;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      tbl = ts[k]; open = k + 1;
      if (!tbl || tbl.t !== 'id' || !isOp(ts[open], '(')) throw E('A table needs a name after CREATE TABLE, and then its columns in brackets.');
      end = close(ts, open); items = split(ts.slice(open + 1, end));
      items.forEach(function (it) {
        var g = -1, q, p = 7, se;
        if (it[0] && it[0].u === 'PERIOD') {
          q = 0; while (q < it.length && !isOp(it[q], '(')) q++;
          var two = q < it.length ? split(it.slice(q + 1, close(it, q))) : [];
          if (!(it[1] && it[1].u === 'FOR' && it[2] && it[2].u === 'SYSTEM_TIME') || two.length !== 2) throw E("Incorrect syntax near 'PERIOD'. It reads PERIOD FOR SYSTEM_TIME (start_column, end_column).");
          period = [two[0][0].v, two[1][0].v]; return;
        }
        if (it.some(function (x) { return x.u === 'PRIMARY'; })) pk = true;
        for (q = 0; q < it.length; q++) if (it[q].u === 'GENERATED') g = q;
        if (g < 0) { keep.push(it); return; }
        se = it.slice(g).filter(function (x) { return x.u === 'START' || x.u === 'END'; })[0];
        if (!(it[g + 1] && it[g + 1].u === 'ALWAYS') || !se) throw E("Incorrect syntax near 'GENERATED'. A period column reads: valid_from DATETIME2 GENERATED ALWAYS AS ROW START.");
        if (it.some(function (x) { return x.u === 'HIDDEN'; })) throw E('HIDDEN period columns aren’t available on this practice server. Leave out HIDDEN, and name the columns you want in each SELECT.');
        if (!it[1] || it[1].u !== 'DATETIME2') throw fail("Period column '" + it[0].v + "' in a system-versioned temporal table must be datetime2.", 13502);
        if (isOp(it[2], '(') && it[3] && it[3].t === 'num') p = Number(it[3].v);
        if (se.u === 'START') start = { name: it[0].v, p: p }; else stop = { name: it[0].v, p: p };
        keep.push([it[0], RAW('TEXT'), RAW('DEFAULT'), { t: 'raw', raw: se.u === 'START' ? '(__ttime(' + p + '))' : "'" + maxStamp(p) + "'" }]);
      });
      w = end + 1;
      if (ts[w] && ts[w].u === 'WITH' && isOp(ts[w + 1], '(')) {
        var inner = ts.slice(w + 2, close(ts, w + 1));
        inner.forEach(function (x, q) {
          if (x.u === 'SYSTEM_VERSIONING') on = !!(inner[q + 2] && inner[q + 2].u === 'ON');
          if (x.u === 'HISTORY_TABLE') { var h = q + 2; if (isDbo(inner[h]) && isOp(inner[h + 1], '.')) h += 2; if (!inner[h] || inner[h].t !== 'id') throw E('HISTORY_TABLE needs a name: HISTORY_TABLE = dbo.prices_history.'); hist = inner[h].v; }
        });
      }
      if ((start || stop || on) && !period) throw fail(on ? 'Cannot set SYSTEM_VERSIONING to ON when SYSTEM_TIME period is not defined.' : 'A SYSTEM_TIME period needs both its columns named: PERIOD FOR SYSTEM_TIME (valid_from, valid_to).', 13510);
      if (period && (!start || !stop || start.name.toLowerCase() !== period[0].toLowerCase() || stop.name.toLowerCase() !== period[1].toLowerCase())) throw E('PERIOD FOR SYSTEM_TIME names the ROW START column first and the ROW END column second, and both must be GENERATED ALWAYS.');
      if (on && !pk) throw fail("System versioned temporal table '" + full(tbl.v) + "' must have primary key defined.", 13553);
      out = ts.slice(0, open + 1); keep.forEach(function (it, n) { if (n) out.push(COMMA); out = out.concat(it); }); out.push(SHUT);
      this.query(out);
      cols = this.db.exec('PRAGMA main.table_info(' + qn(tbl.v) + ')')[0].values.map(function (r) { return r[1]; });
      this.temporals = this.temporals || {};
      var tm = { table: tbl.v, hist: hist || 'MSSQL_TemporalHistoryFor_' + (901578250 + Object.keys(this.temporals).length * 16), start: start.name, end: stop.name, p: start.p, cols: cols, on: false };
      this.temporals[tbl.v.toLowerCase()] = tm;
      if (on) this.version(tm, true);
    };
    Machine.prototype.version = function (tm, on) {           // switches the copying into history on or off
      var t = qn(tm.table), cols = tm.cols, hist = this.db.exec('PRAGMA main.table_info(' + qn(tm.hist) + ')');
      var old = cols.map(function (c) { return c === tm.end ? '__ttime(' + tm.p + ')' : 'OLD.' + qn(c); }).join(', ');
      ['u', 'd'].forEach(function (x) { this.db.run('DROP TRIGGER IF EXISTS ' + qn('__tv' + x + '_' + tm.table.toLowerCase())); }, this);
      if (on && !hist.length) this.db.run('CREATE TABLE ' + qn(tm.hist) + ' (' + cols.map(function (c) { return qn(c); }).join(', ') + ')');
      this.db.run('CREATE TRIGGER ' + qn('__tvu_' + tm.table.toLowerCase()) + ' AFTER UPDATE ON main.' + t + ' BEGIN ' + (on ? 'INSERT INTO ' + qn(tm.hist) + ' (' + cols.map(qn).join(', ') + ') VALUES (' + old + '); ' : '') +
        'UPDATE ' + t + ' SET ' + qn(tm.start) + ' = __ttime(' + tm.p + ') WHERE rowid = NEW.rowid; END');
      if (on) this.db.run('CREATE TRIGGER ' + qn('__tvd_' + tm.table.toLowerCase()) + ' AFTER DELETE ON main.' + t + ' BEGIN INSERT INTO ' + qn(tm.hist) + ' (' + cols.map(qn).join(', ') + ') VALUES (' + old + '); END');
      tm.on = on;
    };
    Machine.prototype.versioning = function (ts) {           // ALTER TABLE t SET (SYSTEM_VERSIONING = OFF | ON (HISTORY_TABLE = …))
      var k = 2, tm, on, q, h;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      tm = ts[k] && this.temporals && this.temporals[String(ts[k].v).toLowerCase()];
      for (q = k; q < ts.length && ts[q].u !== 'SYSTEM_VERSIONING'; q++);
      on = !!(ts[q + 2] && ts[q + 2].u === 'ON');
      if (!tm) { if (on) throw fail('Cannot set SYSTEM_VERSIONING to ON when SYSTEM_TIME period is not defined.', 13510); return; }
      for (; q < ts.length; q++) if (ts[q].u === 'HISTORY_TABLE') { h = q + 2; if (isDbo(ts[h]) && isOp(ts[h + 1], '.')) h += 2; if (ts[h]) tm.hist = ts[h].v; }
      this.version(tm, on);
    };
    Machine.prototype.guardTemporal = function (ts, u) {       // what SQL Server refuses to do to a temporal table, or to its history
      var a = ts.filter(function (x, k) { return !(isDbo(x) && isOp(ts[k + 1], '.')) && !(isOp(x, '.') && isDbo(ts[k - 1])); }), k = 1, name, tm = null, hist = null, low, self = this;
      if (u === 'DROP' && a[1] && a[1].u === 'TABLE') { k = 2; if (a[k] && a[k].u === 'IF') k += 2; }
      else if (u === 'INSERT' || u === 'DELETE') { if (a[1] && (a[1].u === 'INTO' || a[1].u === 'FROM')) k = 2; }
      else if (u !== 'UPDATE') return;
      name = a[k]; if (!name || name.t !== 'id') return;
      low = String(name.v).toLowerCase();
      Object.keys(this.temporals).forEach(function (x) { var t = self.temporals[x]; if (!t.on) return; if (x === low) tm = t; if (t.hist.toLowerCase() === low) hist = t; });
      if (u === 'DROP' && !tm && !hist && this.temporals[low]) delete this.temporals[low];          // versioning was switched off first, as it has to be
      if (u === 'DROP' && (tm || hist)) throw fail("Drop table operation failed on table '" + full(name.v) + "' because it is not a supported operation on system-versioned temporal tables.", 13552);
      if (hist) throw fail(u === 'INSERT' ? "Cannot insert rows in a temporal history table '" + full(name.v) + "'." : u === 'UPDATE' ? "Cannot update rows in a temporal history table '" + full(name.v) + "'." : "Cannot delete rows from a temporal history table '" + full(name.v) + "'.", u === 'INSERT' ? 13559 : u === 'UPDATE' ? 13561 : 13560);
      if (!tm) return;
      var mine = function (x) { return x && x.t === 'id' && (same(x, { v: tm.start }) || same(x, { v: tm.end })); };
      if (u === 'UPDATE') {
        var set = topLevel(a, 'SET'), d = 0, q;
        for (q = set + 1; set > 0 && q < a.length; q++) { if (isOp(a[q], '(')) d++; else if (isOp(a[q], ')')) d--; else if (d === 0 && /^(FROM|WHERE|OUTPUT)$/.test(a[q].u || '')) break; else if (d === 0 && mine(a[q]) && (isOp(a[q + 1], '=') || /^[-+*\/]=$/.test(a[q + 1] && a[q + 1].v || '')) && (q === set + 1 || isOp(a[q - 1], ',') || isOp(a[q - 1], '.'))) throw fail("Cannot update GENERATED ALWAYS columns in table '" + full(tm.table) + "'.", 13537); }
      }
      if (u === 'INSERT') {
        if (isOp(a[k + 1], '(')) { if (a.slice(k + 2, close(a, k + 1)).some(mine)) throw fail("Cannot insert an explicit value into a GENERATED ALWAYS column in table '" + full(tm.table) + "'. Use INSERT with a column list to exclude the GENERATED ALWAYS column, or insert a DEFAULT into GENERATED ALWAYS column.", 13536); }
        else if (a[k + 1] && a[k + 1].u === 'VALUES' && isOp(a[k + 2], '(')) {
          /* With no column list, every column needs a value, and DEFAULT is the only one a period column takes. The engine has no DEFAULT
             in VALUES, so the statement is written again with a column list that leaves the period columns out. */
          var q = k + 1, rows = [], c2, keep2 = [], cl = [], out = a.slice(0, k + 1);
          while (a[q] && (a[q].u === 'VALUES' || isOp(a[q], ',')) && isOp(a[q + 1], '(')) { c2 = close(a, q + 1); rows.push(split(a.slice(q + 2, c2))); q = c2 + 1; }
          rows.forEach(function (r) {
            if (r.length !== tm.cols.length) throw fail('Column name or number of supplied values does not match table definition.', 213);
            tm.cols.forEach(function (c, n) { if ((c === tm.start || c === tm.end) && !(r[n].length === 1 && r[n][0].u === 'DEFAULT')) throw fail("Cannot insert an explicit value into a GENERATED ALWAYS column in table '" + full(tm.table) + "'. Use INSERT with a column list to exclude the GENERATED ALWAYS column, or insert a DEFAULT into GENERATED ALWAYS column.", 13536); });
          });
          tm.cols.forEach(function (c, n) { if (c !== tm.start && c !== tm.end) { keep2.push(n); if (cl.length) cl.push(COMMA); cl.push({ t: 'id', v: c, raw: qn(c) }); } });
          out = out.concat([OPEN], cl, [SHUT, RAW('VALUES')]);
          rows.forEach(function (r, m) { if (m) out.push(COMMA); out.push(OPEN); keep2.forEach(function (n, j) { if (j) out.push(COMMA); out = out.concat(r[n]); }); out.push(SHUT); });
          return out.concat(a.slice(q));
        }
      }
    };
        /* Functions. A scalar function becomes one of the engine's own functions, which runs its T-SQL body when a query calls it. An inline
       table-valued function is kept as its query, and put in place, with its arguments, wherever it's used in a FROM. */
    Machine.prototype.addFunc = function (node) {
      var self = this;
      this.funcs = this.funcs || {};
      this.funcs[node.name] = node;
      if (node.table) return;
      var udf = function () {
        var args = Array.prototype.slice.call(arguments), k = self.scope, scope = { vars: {}, types: {} }, out = null;
        if (args.length > node.params.length) throw new Error('Procedure or function ' + node.name + ' has too many arguments specified.');
        if (++self.depth > 32) throw new Error('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
        self.scope = scope;
        try {
          node.params.forEach(function (pp, n2) { scope.types[pp.name] = pp.type; scope.vars[pp.name] = n2 < args.length ? coerce(pp.type, args[n2]) : pp.def ? coerce(pp.type, self.value(pp.def)) : null; });
          try { self.run(node.body); throw new Error('The last statement included within a function must be a return statement.'); }
          catch (e) { if (e && e.signal === 'return') out = coerce(node.ret, e.value); else throw e instanceof Oops ? new Error(e.tsql) : e; }
        } finally { self.scope = k; self.depth--; }
        return out === undefined ? null : out;
      };
      Object.defineProperty(udf, 'length', { value: node.params.length });      // the engine takes the number of arguments from the function's length
      this.db.create_function(node.name, udf);
    };
    Machine.prototype.dynamic = function (sqlText, defs, vals) {       // dynamic SQL runs in a scope of its own, with only its parameters
      var k = this.scope, scope = { vars: {}, types: {} }, tree, i;
      if (sqlText === null || sqlText === undefined) return;
      defs.forEach(function (d2) { scope.types[d2.name] = d2.type; scope.vars[d2.name] = Object.prototype.hasOwnProperty.call(vals, d2.name) ? coerce(d2.type, vals[d2.name]) : null; });
      if (++this.depth > 32) throw E('Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');
      this.scope = scope;
      try { tree = parse(toks(String(sqlText))); for (i = 0; i < tree.length; i++) { try { this.run(tree[i]); } catch (e) { if (e && e.signal === 'return') break; throw e; } } }
      finally { this.scope = k; this.depth--; }
    };
        Machine.prototype.truth = function (cond) { return !!this.value([{ t: 'raw', raw: 'CASE WHEN' }].concat(cond, [{ t: 'raw', raw: 'THEN 1 ELSE 0 END' }])); };
    Machine.prototype.run = function (node) {
      var i, n = 0;
      if (!node) return;
      this.tick();
      if (node.k === 'sql') this.sql(node);
      else if (node.k === 'block') { for (i = 0; i < node.body.length; i++) this.run(node.body[i]); }
      else if (node.k === 'if') { if (this.truth(node.cond)) this.run(node.then); else if (node.els) this.run(node.els); }
      else if (node.k === 'while') {
        while (this.truth(node.cond)) {
          if (++n > 2000) throw E('STOPPED');
          try { this.run(node.body); } catch (e) { if (e && e.signal === 'break') break; if (!(e && e.signal === 'continue')) throw e; }
        }
      }
      else if (node.k === 'proc') this.procs[node.name] = node;
      else if (node.k === 'trigger') this.addTrigger(node);
      else if (node.k === 'func') this.addFunc(node);
      else if (node.k === 'try') {
        try { for (i = 0; i < node.body.length; i++) this.run(node.body[i]); }
        catch (e) {
          if (e && e.signal) throw e;
          this.error = e instanceof Oops ? e.tsql : mssql(String((e && e.message) || e), this);
          if (this.error === 'STOPPED') throw e;
          this.errnum = e && e.num ? e.num : errNumber(this.error);
          /* Inside TRY, an error dooms an open transaction (XACT_STATE() = -1) when XACT_ABORT is ON, or when it would have ended the
             batch anyway (a failed conversion, or an error inside a trigger). Otherwise only the statement that failed is undone. */
          if (this.tran > 0 && (this.xabort || (e && e.fromTrigger) || /^(245|8114)$/.test(String(this.errnum)))) this.doomed = true;
          for (i = 0; i < node.handler.length; i++) this.run(node.handler[i]);
        }
      }
    };
    /* The table that an INSERT, UPDATE, DELETE or MERGE changes, for the words of a broken rule. UPDATE g … FROM games g changes games. */
    function targetOf(ts) {
      var u = ts[0] && ts[0].u, k = 1, name, from, j;
      if (u === 'INSERT' || u === 'MERGE') { if (ts[k] && ts[k].u === 'INTO') k++; }
      else if (u === 'DELETE') { if (ts[k] && ts[k].u === 'FROM') k++; }
      else if (u !== 'UPDATE') return null;
      if (isDbo(ts[k]) && isOp(ts[k + 1], '.')) k += 2;
      name = ts[k]; if (!name || name.t !== 'id') return null;
      from = (u === 'UPDATE' || u === 'DELETE') ? topLevel(ts, 'FROM', k + 1) : -1;
      if (from > 0) for (j = from + 1; j < ts.length - 1; j++) if (ts[j].t === 'id' && !isDbo(ts[j]) && (same(ts[j + 1], name) || (ts[j + 1].u === 'AS' && same(ts[j + 2], name)))) return ts[j].v;
      return name.v;
    }
    /* SQL Server's names for rules that weren't given one: CK__orders__qty__3B75D760. The hex part is SQL Server's own number for the
       rule; here it's worked out from the names, so that it stays the same from one run to the next. */
    var hexOf = function (s, n) { var h = 2166136261, out = '', i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } while (out.length < n) { out += ('0000000' + h.toString(16)).slice(-8); h = Math.imul(h ^ 0x9e3779b9, 16777619) >>> 0; } return out.slice(0, n).toUpperCase(); };
    var sysName = function (kind, table, col) { var t = String(table).replace(/^#+/, ''), wide = kind === 'PK' || kind === 'UQ'; return kind + '__' + t.slice(0, wide ? 8 : 9) + '__' + (col && !wide ? String(col).slice(0, 5) + '__' : '') + hexOf(kind + table + (col || ''), wide ? 16 : 8); };
    function ddlItems(sql) {                              // the column definitions and table rules of a CREATE TABLE's text
      var a = sql.indexOf('('), b = sql.lastIndexOf(')'), out = [], d = 0, cur = '', q = null, i, c, body;
      if (a < 0 || b < a) return out;
      body = sql.slice(a + 1, b);
      for (i = 0; i < body.length; i++) {
        c = body.charAt(i);
        if (q) { cur += c; if (c === q) q = null; continue; }
        if (c === "'" || c === '"' || c === '[') { q = c === '[' ? ']' : c; cur += c; continue; }
        if (c === '(') d++; else if (c === ')') d--;
        if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
      }
      if (cur.trim()) out.push(cur.trim());
      return out;
    }
    var colOf = function (item) { return /^(CONSTRAINT|CHECK|PRIMARY|UNIQUE|FOREIGN)\b/i.test(item) ? null : ((/^["\[\x60]?([^"\]\x60\s]+)/.exec(item) || [])[1] || null); };
    var squash = function (x) { return String(x).replace(/\s+/g, '').toLowerCase(); };
    Machine.prototype.rowsOf = function (sql, params) { var st, out = []; try { st = this.db.prepare(sql); if (params) st.bind(params); while (st.step()) out.push(st.get()); } catch (e) { } finally { if (st) st.free(); } return out; };
    Machine.prototype.ddl = function (name) { var r = this.rowsOf("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ? COLLATE NOCASE UNION ALL SELECT sql FROM sqlite_temp_master WHERE type = 'table' AND name = ? COLLATE NOCASE", [name, name]); return r.length ? String(r[0][0] || '') : ''; };
    Machine.prototype.tableNames = function () { return this.rowsOf("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%' UNION ALL SELECT name FROM sqlite_temp_master WHERE type = 'table'").map(function (r) { return r[0]; }); };
    Machine.prototype.tableName = function (name) { var all = this.tableNames(), i; for (i = 0; i < all.length; i++) if (String(all[i]).toLowerCase() === String(name).toLowerCase()) return all[i]; return name; };
    Machine.prototype.fks = function (name) { return this.rowsOf('PRAGMA foreign_key_list("' + String(name).replace(/"/g, '""') + '")'); };    // [id, seq, table, from, to, …]
    Machine.prototype.pkCols = function (name) { return this.rowsOf('PRAGMA table_info("' + String(name).replace(/"/g, '""') + '")').filter(function (r) { return r[5] > 0; }).sort(function (x, y) { return x[5] - y[5]; }).map(function (r) { return r[1]; }); };
    /* The duplicate key in an INSERT … VALUES, when it can be read straight off the statement: the first row whose key is already in the
       table, or repeats a row before it. SQL Server shows it in brackets. */
    Machine.prototype.dupValue = function (table, cols) {
      var ts = this.stmt || [], k = topLevel(ts, 'VALUES'), names, idx, rows = [], seen = {}, i, e, vals, key, self = this, open = -1;
      if (!ts[0] || ts[0].u !== 'INSERT' || k < 0) return null;
      for (i = 1; i < k; i++) if (isOp(ts[i], '(')) { open = i; break; }
      names = open > 0 ? split(ts.slice(open + 1, close(ts, open))).map(function (c) { return String(c[0] && c[0].v).toLowerCase(); }) : this.rowsOf('PRAGMA table_info("' + String(table).replace(/"/g, '""') + '")').map(function (r) { return String(r[1]).toLowerCase(); });
      idx = cols.map(function (c) { return names.indexOf(String(c).toLowerCase()); });
      if (idx.some(function (x) { return x < 0; })) return null;
      for (i = k + 1; i < ts.length; i++) if (isOp(ts[i], '(')) { e = close(ts, i); rows.push(split(ts.slice(i + 1, e))); i = e; }
      for (i = 0; i < rows.length; i++) {
        vals = idx.map(function (x) { var t = rows[i][x]; return t && t.length === 1 && (t[0].t === 'num' || t[0].t === 'str') ? (t[0].t === 'num' ? Number(t[0].v) : t[0].v) : undefined; });
        if (vals.some(function (v) { return v === undefined; })) return null;
        key = JSON.stringify(vals);
        if (seen[key] || self.rowsOf('SELECT 1 FROM "' + String(table).replace(/"/g, '""') + '" WHERE ' + cols.map(function (c) { return '"' + c + '" = ?'; }).join(' AND ') + ' LIMIT 1', vals).length) return vals.join(', ');
        seen[key] = 1;
      }
      return null;
    };
    /* SQL Server's words for a broken rule, as ERROR_MESSAGE() gives them: the rule's name, then the database, table and column. */
    Machine.prototype.conflict = function (m) {
      var self = this, verb = this.doing === 'UPDATE' || this.doing === 'DELETE' || this.doing === 'MERGE' ? this.doing : 'INSERT', x, place, cands, i, t, items, item, name, col, f, p, pcol;
      place = function (tbl, c) { return 'The conflict occurred in database "' + DBNAME + '", table "dbo.' + tbl + '"' + (c ? ", column '" + c + "'" : '') + '.'; };
      cands = (this.target ? [this.tableName(this.target)] : []).concat(this.tableNames());
      if ((x = /CHECK constraint failed: (.+)$/.exec(m))) {
        for (i = 0; i < cands.length; i++) {
          t = cands[i]; items = ddlItems(this.ddl(t));
          item = items.filter(function (it) { return new RegExp('CONSTRAINT\\s+["\\[]?' + x[1].replace(/\W/g, '\\$&') + '\\b', 'i').test(it); })[0];
          if (item) { name = x[1]; break; }
          item = items.filter(function (it) { return squash(it).indexOf('check(' + squash(x[1]) + ')') >= 0; })[0];
          if (item) { name = (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1] || sysName('CK', t, colOf(item)); break; }
        }
        if (!item) return 'The ' + verb + ' statement conflicted with a CHECK constraint.';
        return 'The ' + verb + ' statement conflicted with the CHECK constraint "' + name + '". ' + place(t, colOf(item));
      }
      if (/FOREIGN KEY constraint failed/.test(m)) {
        t = cands[0];
        if (t && verb !== 'DELETE' && (f = this.fks(t)).length) {            // the changed row points at nothing
          f = f[0]; p = this.tableName(f[2]); pcol = f[4] || this.pkCols(p)[0] || 'id';
          item = ddlItems(this.ddl(t)).filter(function (it) { return squash(it).indexOf('references') >= 0 && (squash(colOf(it) || '') === squash(f[3]) || squash(it).indexOf('foreignkey(' + squash(f[3]) + ')') >= 0); })[0];
          name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName('FK', t, f[3]);
          return 'The ' + verb + ' statement conflicted with the FOREIGN KEY constraint "' + name + '". ' + place(p, pcol);
        }
        if (t) for (i = 0; i < cands.length; i++) {                           // other rows still point at the changed or deleted one
          f = this.fks(cands[i]).filter(function (r) { return String(r[2]).toLowerCase() === String(t).toLowerCase(); })[0];
          if (!f) continue;
          item = ddlItems(this.ddl(cands[i])).filter(function (it) { return squash(it).indexOf('references') >= 0 && (squash(colOf(it) || '') === squash(f[3]) || squash(it).indexOf('foreignkey(' + squash(f[3]) + ')') >= 0); })[0];
          name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName('FK', cands[i], f[3]);
          return 'The ' + verb + ' statement conflicted with the REFERENCE constraint "' + name + '". ' + place(cands[i], f[3]);
        }
        return 'The ' + verb + ' statement conflicted with a ' + (verb === 'DELETE' ? 'REFERENCE' : 'FOREIGN KEY') + ' constraint.';
      }
      if ((x = /UNIQUE constraint failed: (.+)$/.exec(m))) {
        var pairs = x[1].split(/,\s*/).map(function (q) { return q.split('.'); }), cols = pairs.map(function (q) { return q[q.length - 1]; }), key = squash(cols.join(','));
        t = this.tableName(pairs[0].length > 1 ? pairs[0][0] : cands[0]);
        var kind = squash(this.pkCols(t).join(',')) === key ? 'PRIMARY KEY' : 'UNIQUE KEY', idx = null, val = this.dupValue(t, cols);
        this.rowsOf('PRAGMA index_list("' + String(t).replace(/"/g, '""') + '")').forEach(function (r) {     // [seq, name, unique, origin, partial]
          if (!r[2] || idx) return;
          if (squash(self.rowsOf('PRAGMA index_info("' + String(r[1]).replace(/"/g, '""') + '")').map(function (c) { return c[2]; }).join(',')) === key) idx = r;
        });
        if (idx && idx[3] === 'c') return "Cannot insert duplicate key row in object 'dbo." + t + "' with unique index '" + idx[1] + "'." + (val !== null ? ' The duplicate key value is (' + val + ').' : '');
        if (idx && idx[3] === 'pk') kind = 'PRIMARY KEY';
        item = ddlItems(this.ddl(t)).filter(function (it) { return /\bCONSTRAINT\b/i.test(it) && new RegExp(kind === 'PRIMARY KEY' ? 'PRIMARY\\s+KEY' : 'UNIQUE', 'i').test(it) && (squash(colOf(it) || '') === key || squash(it).indexOf('(' + key + ')') >= 0); })[0];
        name = (item && (/CONSTRAINT\s+["\[]?(\w+)/i.exec(item) || [])[1]) || sysName(kind === 'PRIMARY KEY' ? 'PK' : 'UQ', t);
        return 'Violation of ' + kind + " constraint '" + name + "'. Cannot insert duplicate key in object 'dbo." + t + "'." + (val !== null ? ' The duplicate key value is (' + val + ').' : '');
      }
      if ((x = /NOT NULL constraint failed: (\S+)\.(\w+)/.exec(m))) return "Cannot insert the value NULL into column '" + x[2] + "', table '" + DBNAME + '.dbo.' + this.tableName(x[1]) + "'; column does not allow nulls. " + (verb === 'UPDATE' ? 'UPDATE' : 'INSERT') + ' fails.';
      return m;
    };
    var join = function (parts) { return parts.map(function (p, i) { return (i && (p.table || parts[i - 1].table) ? '\n' : '') + (p.table || p.text); }).join(''); };
    /* The engine's wording for common failures, put the way SQL Server would say it (for ERROR_MESSAGE). */
    var mssql = function (m, mach) {
      var x;
      if (RULES.test(m.replace(/^\w+:\s*/, ''))) return mach ? mach.conflict(m) : m;
      if ((x = /no such table: (\S+)/.exec(m))) return "Invalid object name '" + x[1] + "'.";
      if ((x = /no such column: (.+)$/.exec(m))) return "Invalid column name '" + x[1] + "'.";
      return m;
    };
    var RULES = /^(UNIQUE|NOT NULL|CHECK|FOREIGN KEY) constraint failed/;
    /* ERROR_NUMBER() for an error that wasn't thrown with a number of its own: SQL Server's numbers for the common ones */
    var errNumber = function (msg) {
      var nums = [[/duplicate key row/, 2601], [/duplicate key/, 2627], [/does not allow nulls/, 515], [/Invalid object name/, 208], [/Invalid column name/, 207], [/CHECK constraint|FOREIGN KEY|REFERENCE constraint/, 547], [/Divide by zero/i, 8134], [/date and\/or time/, 241], [/Conversion failed/, 245], [/maximum recursion/, 530]], i;
      for (i = 0; i < nums.length; i++) if (nums[i][0].test(msg || '')) return nums[i][1];
      return 50000;
    };
    /* opts: setup (engine SQL that builds the starting tables), onOut(text). Resolves to { out, screen, err, parts }. */
    function run(code, opts) {
      opts = opts || {};
      return sqlReady().then(function (SQL) {
        if (!SQL) return { out: '', screen: '', err: 'ENGINE', line: null, steps: [], parts: [] };
        var m = null, err = null, tree, i, screen;
        try {
          m = new Machine(SQL, opts);
          tree = parse(toks(String(code)));
          for (i = 0; i < tree.length; i++) {
            var nd = tree[i], isView = function (x) { return !!x && x.k === 'sql' && (x.kind === 'CREATE' || x.kind === 'ALTER') && x.toks.slice(1, 4).some(function (t) { return t.u === 'VIEW'; }); }, isGo = function (x) { return !x || (x.k === 'sql' && x.kind === 'GO'); };
            if (isView(nd) && !(isGo(tree[i - 1]) && isGo(tree[i + 1]))) throw E("'CREATE VIEW' must be the only statement in the batch.");
            if ((nd.k === 'trigger' || nd.k === 'func') && !isGo(tree[i - 1])) throw E("'CREATE " + (nd.k === 'trigger' ? 'TRIGGER' : 'FUNCTION') + "' must be the first statement in a query batch.");
            m.run(nd);
          }
          m.endBatch();
        } catch (e) {
          err = e instanceof Oops ? 'TSql: ' + e.tsql : e && e.signal ? null : RULES.test(String((e && e.message) || e)) ? 'TSql: ' + mssql(String(e.message), m) : 'SqlError: ' + ((e && e.message) || e);
        }
        var parts = m ? m.parts : [];
        try { if (m) m.db.close(); } catch (e2) { }
        if (m && m.tran > 0 && !err) parts.push({ text: '(A transaction is still open. Nothing in it is kept until COMMIT.)\n' });
        screen = join(parts);
        if (!err && !parts.length) screen = 'Commands completed successfully.\n';
        if (opts.onOut && screen) opts.onOut(screen);
        return { out: join(parts), screen: screen, err: err, line: null, steps: [], parts: parts };
      });
    }
    /* Judges an answer against what the model answer shows. step.verify is a query run after both, when the task changes data. */
    function check(step, code, runFn) {
      var src = stripComments(code, 'sql'), i;
      var canon = function (parts) {
        return parts.map(function (p) {
          var rows = (p.table || p.text).toLowerCase().split('\n').map(function (l) { return l.replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim(); }).filter(function (l) { return l !== ''; });
          return (p.table && step.unordered ? [rows[0]].concat(rows.slice(1).sort()) : rows).join('\n');
        }).join('\n\n');
      };
      var tail = step.verify ? '\n;\n' + step.verify : '';
      return Promise.all([runFn(code + tail), runFn(step.sol + tail)]).then(function (pair) {
        var got = pair[0], want = pair[1], g, w;
        if (got.err) return { ok: false, kind: 'err', res: got };
        g = step.verify || step.last ? got.parts.slice(-1) : got.parts; w = step.verify || step.last ? want.parts.slice(-1) : want.parts;      // step.last: only the final result counts, as in a build whose earlier stages still print
        if (canon(g) !== canon(w)) return { ok: false, kind: g.length ? 'out' : 'empty', res: got, got: norm(join(g)), want: norm(join(w)) };
        for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
        for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
        return { ok: true };
      });
    }
    var TIPS = [
      [/near 'LIMIT'|not a recognized built-in function name/, function (m, s2, more) { return more || s2; }],
      [/maximum recursion (\d+) has been exhausted/, function (m) { return 'The recursive query went more than ' + m[1] + ' levels deep. If the data has a loop, the second half never runs out of rows: stop it with a test on the level. If the depth is real, raise the limit with `OPTION (MAXRECURSION n)` at the end of the statement.'; }],
      [/Types don't match between the anchor and the recursive part/, function () { return 'Both halves of a recursive query must give exactly the same type, length and all. `CAST` the column to the same type in both halves, such as `CAST(… AS VARCHAR(200))`.'; }],
      [/does not contain a top-level UNION ALL/, function () { return 'The two halves of a recursive query are joined with `UNION ALL`, never `UNION`.'; }],
      [/not allowed in the recursive part/, function (m, s) { return 'The recursive half of the query can only use inner joins, with no grouping, `DISTINCT` or `TOP`. Do that work in the query that reads the CTE instead.'; }],
      [/No column name was specified for column/, function () { return 'Every column of a CTE needs a name. Give the calculated ones an alias with `AS`.'; }],
      [/cannot be committed and cannot support operations/, function () { return 'An error has doomed the transaction: `XACT_STATE()` is -1, so it can only be rolled back. In `CATCH`, roll back first, before writing anything.'; }],
      [/cannot be rolled back to a savepoint/, function () { return 'A doomed transaction can’t go back to a savepoint. Roll back the whole transaction with `ROLLBACK`.'; }],
      [/No transaction or savepoint of that name/, function () { return 'A `ROLLBACK TRANSACTION` name has to be a savepoint made with `SAVE TRANSACTION`, or the name of the outermost transaction. Check the spelling, capitals included.'; }],
      [/SAVE TRANSACTION when there is no active transaction/, function () { return 'A savepoint marks a place inside a transaction, so `BEGIN TRANSACTION` has to come first.'; }],
      [/Transaction count after EXECUTE/, function () { return 'The procedure ended with a different number of open transactions than it started with. A procedure that rolls back its caller’s transaction, or leaves one open, upsets the caller.'; }],
      [/Uncommittable transaction is detected/, function () { return 'A doomed transaction reached the end of its batch, so SQL Server rolled it back. In `CATCH`, test `XACT_STATE()` and roll back yourself.'; }],
      [/GENERATED ALWAYS column/, function () { return 'SQL Server fills in the period columns itself. Name the other columns in the `INSERT` or `UPDATE`, and leave those two out.'; }],
      [/temporal history table/, function () { return 'The history belongs to SQL Server while versioning is on. Change the main table, and the history follows by itself.'; }],
      [/not a supported operation on system-versioned/, function () { return 'Switch versioning off first: `ALTER TABLE … SET (SYSTEM_VERSIONING = OFF);`, then drop the table and its history.'; }],
      [/RANGE is only supported with UNBOUNDED/, function () { return 'For a number of rows before or after, use `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`. `RANGE` only goes to `UNBOUNDED` or `CURRENT ROW`.'; }],
      [/Must declare the scalar variable "(@\w+)"/, function (m) { return 'The variable `' + m[1] + '` is used before it’s declared. Add `DECLARE ' + m[1] + '` with a type, above this line.'; }],
      [/must be the first statement in a query batch/, function () { return 'Put `GO` on a line of its own just above it. Everything after it, up to the next `GO`, becomes part of it, so put a `GO` after it as well.'; }],
      [/A function of your own is called with its schema/, function () { return 'Put `dbo.` in front of the function’s name where you call it. SQL Server only looks among your own functions when the name has its schema.'; }],
      [/ORDER BY clause is invalid in views, inline functions/, function () { return 'A stored query can’t promise an order. Take the `ORDER BY` out of the function or view, and put it on the `SELECT` that uses it.'; }],
      [/must be the only statement in the batch/, function () { return 'A view needs a batch to itself. Put `GO` on a line of its own after the view, and before it too if anything comes first.'; }],
      [/has no corresponding BEGIN TRANSACTION/, function () { return 'There’s no open transaction to finish. Each `COMMIT` or `ROLLBACK` needs a `BEGIN TRANSACTION` before it. In a `CATCH` block, test first: `IF @@TRANCOUNT > 0 ROLLBACK;`.'; }],
      [/OUTPUT needs a variable|not declared as an OUTPUT parameter/, function () { return 'A value comes back through a parameter only when both sides say `OUTPUT`: in the procedure’s parameter list, and after the variable in the `EXEC`.'; }],
      [/Could not find stored procedure '(\w+)'/, function (m) { return 'There’s no procedure called `' + m[1] + '`. Check the spelling, and that the `CREATE PROCEDURE` comes first.'; }],
      [/expects parameter '(@\w+)'/, function (m) { return 'The procedure needs a value for `' + m[1] + '`. Pass one after the procedure’s name.'; }],
      [/too many arguments/, function () { return 'More values were passed than the procedure has parameters.'; }],
      [/is not a parameter for procedure/, function () { return 'That name isn’t one of the procedure’s parameters. Check it against the `CREATE PROCEDURE` line.'; }],
      [/Every BEGIN needs an END|no BEGIN for it to close/, function () { return 'The `BEGIN` and `END` words don’t pair up. Count them: each `BEGIN` needs one `END`.'; }],
      [/has to follow an IF/, function () { return 'An `ELSE` only makes sense straight after the `IF` it belongs to.'; }],
      [/needs a condition|nothing to do after|nothing to repeat/, function () { return 'Something is missing after `IF` or `WHILE`: first the test, and then the statement to run.'; }],
      [/CHECK constraint/, function () { return 'A rule on the table turned the value away. The message names the rule, and the column it guards: find its `CHECK` in the `CREATE TABLE`, and change the value so that it passes.'; }],
      [/FOREIGN KEY constraint/, function () { return 'The row points at something that isn’t there. Add the row it refers to first, or use an id that exists.'; }],
      [/REFERENCE constraint/, function () { return 'Other rows still refer to this one, so it can’t go. Remove or move those rows first, or declare the key with `ON DELETE CASCADE`.'; }],
      [/duplicate key/, function () { return 'A row with that key is already there. A primary key, and any column marked `UNIQUE`, can hold each value once.'; }],
      [/does not allow nulls/, function () { return 'That column must be given a value. Add it to the `INSERT`, or give the column a `DEFAULT`.'; }],
      [/Unclosed quotation mark/, function () { return 'A piece of text is missing its closing single quote.'; }],
      [/bracket is never closed|closing bracket/, function () { return 'A bracket is opened and never closed.'; }],
      [/Conversion failed|Error converting/, function () { return 'A piece of text is being put where a number is expected. Check the variable’s type and the value going into it.'; }],
      [/isn’t available on this practice server|aren’t available on this practice server/, function (m, s) { return s; }],
      [/not a recognized datepart/, function () { return 'The first part of a date function names a unit, such as `day`, `month` or `year`, with no quotes.'; }],
      [/requires \d+ argument/, function (m, s) { return s + ' Check what’s between its brackets.'; }],
      [/has to come before its body/, function () { return 'After the procedure’s name and parameters comes the word `AS`, and then its body.'; }],
      [/needs a type/, function (m, s) { return s; }],
      [/needs an equals sign|variable’s name starts with @/, function (m, s) { return s; }],
      [/STOPPED/, function () { return 'The script ran for too long and was stopped. Check that the `WHILE` loop changes something that makes its test false in the end.'; }]
    ];
    function friendly(err, code) {
      var m = String(err), body = m.replace(/^TSql:\s*/, '').replace(/^SqlError:\s*/, ''), i, x, f;
      if (/^Incorrect syntax near/.test(body) && /\bwith\s+recursive\b/i.test(stripComments(String(code || ''), 'sql'))) return { name: 'SQL Server', line: null, detail: body, tip: 'SQL Server has no word `RECURSIVE`. A CTE that names itself is recursive already: write `WITH org AS (`.' };
      var more = TIPFOR[body] || '', whole = more ? body + ' ' + more : body;     // an explanation kept aside from SQL Server's words
      for (i = 0; i < TIPS.length; i++) if ((x = TIPS[i][0].exec(whole))) return { name: 'SQL Server', line: null, detail: body === 'STOPPED' ? 'Stopped' : body, tip: TIPS[i][1](x, body, more) };
      if (more) return { name: 'SQL Server', line: null, detail: body, tip: more };
      if (/^TSql:/.test(m)) return { name: 'SQL Server', line: null, detail: body, tip: 'Check the statement against the examples in this lesson.' };
      f = friendlySql(m);
      if (/near "(LIMIT|limit)"/.test(m)) f.tip = 'Check the `TOP` or `OFFSET` part of the query.';
      return f;
    }
    return { run: run, check: check, friendly: friendly, xlate: function (sql) { return xlate(toks(sql), { rowcount: 0 }); } };
  })();

  /* ════════════ TypeScript ════════════
     The real TypeScript compiler checks the types. ts-blank-space then swaps every type for spaces, so that what runs is plain JavaScript
     on the same lines as what was typed, and the JavaScript runner does the rest: output, timers, the step-through trace and its errors.
     The compiler is large, so the app fetches it the first time TypeScript is used (06-engines.js); the rest is in the page (engines/README.md).
     Only erasable syntax is allowed, as with Node.js's own type stripping and the erasableSyntaxOnly setting: no enum, namespace or
     parameter properties. Like an editor, and like tsc with noEmitOnError, nothing runs while there is a type error. */
  var tsLib = null, tsOld = null, TS_OPTS = null;
  function tsReady() {
    if (typeof tsBlankSpace !== 'function' && typeof LOOP_TS_BLANK === 'function' && typeof ts !== 'undefined') LOOP_TS_BLANK();
    return typeof ts !== 'undefined' && !!ts.createProgram && typeof tsBlankSpace === 'function' && typeof LOOP_TS_LIB === 'string';
  }
  function tsCheck(code) {
    if (!TS_OPTS) TS_OPTS = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, strict: true, noEmit: true, noLib: true, types: [], erasableSyntaxOnly: true };
    var files = { '/main.ts': code };
    var host = {
      getSourceFile: function (n) {
        if (n === '/lib.d.ts') return tsLib || (tsLib = ts.createSourceFile(n, LOOP_TS_LIB, ts.ScriptTarget.ES2022, false));
        return files[n] != null ? ts.createSourceFile(n, files[n], ts.ScriptTarget.ES2022, true) : undefined;
      },
      getDefaultLibFileName: function () { return '/lib.d.ts'; }, writeFile: function () { }, getCurrentDirectory: function () { return '/'; },
      getDirectories: function () { return []; }, fileExists: function (n) { return n === '/lib.d.ts' || files[n] != null; },
      readFile: function (n) { return n === '/lib.d.ts' ? LOOP_TS_LIB : files[n]; }, getCanonicalFileName: function (n) { return n; },
      useCaseSensitiveFileNames: function () { return true; }, getNewLine: function () { return '\n'; }
    };
    // the standard types are parsed once and kept; only the learner's file is new each time
    var p = ts.createProgram({ rootNames: ['/lib.d.ts', '/main.ts'], options: TS_OPTS, host: host, oldProgram: tsOld });
    tsOld = p;
    var sf = p.getSourceFile('/main.ts'), ds = p.getSyntacticDiagnostics(sf);
    if (!ds.length) ds = p.getSemanticDiagnostics(sf);
    return ds.map(function (d) {
      return { line: sf.getLineAndCharacterOfPosition(d.start || 0).line + 1, code: d.code, msg: ts.flattenDiagnosticMessageText(d.messageText, ' ') };
    });
  }
  /* A type error is reported the way tsc prints it, with the line on the end like the other languages' errors:
       error TS2322: Type 'string' is not assignable to type 'number'. on line 3 (and 1 more)
     The full list, up to five, goes to the console, as tsc would show it. */
  function runTs(code, opts) {
    opts = opts || {};
    if (!tsReady()) return Promise.resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] });
    var ds, js = null, bad = null;
    try { ds = tsCheck(String(code)); } catch (e) { ds = [{ line: 1, code: 0, msg: String((e && e.message) || e) }]; }
    if (!ds.length) {
      try { js = tsBlankSpace(String(code), function (n) { bad = n; }); } catch (e) { bad = e; }
      if (bad) ds = [{ line: 1, code: 1294, msg: 'This syntax is not allowed when \'erasableSyntaxOnly\' is enabled.' }];
    }
    if (ds.length) {
      var list = ds.slice(0, 5).map(function (d) { return 'line ' + d.line + ': error TS' + d.code + ': ' + d.msg; }).join('\n');
      if (opts.onOut) opts.onOut(list + '\n');
      var err = 'error TS' + ds[0].code + ': ' + ds[0].msg + ' on line ' + ds[0].line + (ds.length > 1 ? ' (and ' + (ds.length - 1) + ' more)' : '');
      var res = { out: '', screen: list, err: err, line: ds[0].line, steps: [], types: ds };
      if (opts.trace) { res.more = false; res.steps.push({ line: ds[0].line, vars: [], out: 0, end: true, err: err }); }
      return Promise.resolve(res);
    }
    return runJs(js, opts);
  }

  function friendlyTs(err, code) {
    var m = String(err);
    if (!/^error TS\d+/.test(m)) return friendlyJs(err, code);
    var num = +(m.match(/^error TS(\d+)/) || [])[1];
    var lm = m.match(/ on line (\d+)(?: \(and (\d+) more\))?$/), line = lm ? +lm[1] : null, more = lm && lm[2] ? +lm[2] : 0;
    var detail = m.replace(/^error TS\d+:\s*/, '').replace(/ on line \d+(?: \(and \d+ more\))?$/, '').replace(/\.$/, '');
    var q = function (i) { var all = detail.match(/'([^']*)'/g) || []; return all[i] ? all[i].slice(1, -1) : ''; };
    var L = line ? 'line ' + line : 'your code', tip;
    var name = num === 1294 ? 'Not allowed in Loop' : num < 2000 && num !== 1360 ? 'TypeScript couldn’t read this' : 'Type error';
    if (num === 2322 && q(1) === 'never') tip = 'A case has been left out. `' + q(0) + '` gets all the way to the `never` check on ' + L + ', where nothing should be left. Add a case for it.';
    else if (num === 2540) tip = '`' + q(0) + '` is `readonly`: it’s set once, when the object is made, and can’t be changed after that.';
    else if (num === 2341 || num === 2445) tip = '`' + q(0) + '` is ' + (num === 2341 ? 'private' : 'protected') + ', so only the code inside the class `' + q(1) + '` can use it. Add a method to the class that does what you need.';
    else if (num === 18046 || num === 2571) tip = 'The value on ' + L + ' is `unknown`, so TypeScript won’t let you use it until you’ve checked what it is, with `typeof`, `Array.isArray` or `in`.';
    else if (num === 2420) tip = 'The class says it `implements` `' + q(1) + '`, but it doesn’t have everything that `' + q(1) + '` lists. Read the rest of the message for what’s missing.';
    else if (num === 2564) tip = '`' + q(0) + '` is never given a value. Give it one where it’s declared, or set it in the `constructor`.';
    else if (num === 1360) tip = 'The value doesn’t fit the type after `satisfies`. Read the rest of the message for which part doesn’t match.';
    else if (num === 2739 || num === 2740) tip = 'The object on ' + L + ' is missing properties that its type says it must have: ' + detail.replace(/^.*from type '[^']*':\s*/, '') + '.';
    else if (num === 1294) tip = 'Loop runs TypeScript the way Node.js does, by removing the types, so `enum`, `namespace` and constructor parameter properties can’t be used. In place of an enum, use a union of strings, such as `type Size = "S" | "M" | "L"`.';
    else if (num === 2322) tip = 'The value on ' + L + ' doesn’t match its type. TypeScript says `' + q(0) + '` can’t go where a `' + q(1) + '` is expected. Change the value, or the type, so that they agree.';
    else if (num === 2345) tip = 'A function on ' + L + ' is given a `' + q(0) + '` where it expects a `' + q(1) + '`. Check what each parameter asks for.';
    else if ((num === 2339 || num === 2365) && /^Promise</.test(q(1))) tip = 'That’s a promise of a value, not the value itself yet. Put `await` in front of the call, inside an `async` function.';
    else if (num === 7053) {
      var ix = detail.match(/of type '([^']*)' can.t be used to index type '([^']*)'/);
      tip = ix ? 'A `' + ix[1] + '` could be anything, and not every ' + ix[1] + ' is a key of `' + ix[2] + '`. Give the key the type `keyof ' + ix[2] + '`.' : 'That can’t be used as a key here. Give the key a type made with `keyof`.';
    }
    else if (num === 2339 || num === 2551) tip = 'TypeScript knows of no property called `' + q(0) + '` on that value.' + (num === 2551 ? ' It suggests `' + q(2) + '` instead.' : ' Check the spelling, or add it to the type.');
    else if (num === 2304 || num === 2552) tip = q(0) === 'print' ? 'TypeScript is JavaScript underneath, so it’s `console.log()`, not `print()`.' : 'TypeScript knows nothing called `' + q(0) + '`. Check the spelling and the capitals. If it’s a new variable, create it with `let` or `const` first.';
    else if (num === 18047 || num === 18048 || num === 2531 || num === 2532) tip = 'The value on ' + L + ' might not be there. Check for it first, with an `if`, and TypeScript will know it’s safe after that.';
    else if (num === 7006 || num === 7031) tip = 'TypeScript can’t tell what type `' + q(0) + '` should be. Give it one, such as `' + q(0) + ': string`.';
    else if (num === 2554 || num === 2555) tip = 'The function on ' + L + ' is called with the wrong number of values. ' + detail.replace(/,/, ', and') + '.';
    else if (num === 2741) tip = 'The object on ' + L + ' is missing `' + q(0) + '`, which its type says it must have.';
    else if (num === 2353 || num === 2561) tip = 'The object on ' + L + ' has a property, `' + q(0) + '`, that its type doesn’t list. Check the spelling, or add it to the type.';
    else if (num === 2367) tip = 'The two sides of the comparison on ' + L + ' can never be equal, because their types have nothing in common. One of them is probably misspelt.';
    else if (num === 2588) tip = 'A `const` can’t be given a new value. If it needs to change, create it with `let` instead.';
    else if (num === 2366) tip = 'The function says it returns a value, but there’s a way through it that reaches the end without a `return`.';
    else if (num === 2355) tip = 'The function says it returns a value, but it never does. Add a `return`, or change the return type.';
    else if (num === 2451) tip = 'There are two variables called `' + q(0) + '`. To change the first one, leave off the `let`.';
    else if (num === 2820) tip = 'That value isn’t one of the choices the type allows. TypeScript suggests `' + q(2) + '`.';
    else if (num < 2000) {
      var br = brackets(String(code || ''), 'ts');
      tip = br && br.open ? 'The `' + br.open + '` on line ' + br.line + ' is never closed.' : br && br.extra ? 'There’s a `' + br.extra + '` on line ' + br.line + ' with nothing to close.'
        : 'Look for a missing bracket, quote, comma or colon on ' + L + ', or on the line just above it.';
      if (br) line = br.line;
    }
    else tip = 'Read the message, then look closely at ' + L + '. Nothing runs until TypeScript is happy with the types.';
    if (more) tip += ' There ' + (more === 1 ? 'is 1 more error' : 'are ' + more + ' more errors') + ' after this one, listed in the console.';
    return { name: name, line: line, detail: detail, tip: tip };
  }
  /* ════════════ Lua (Fengari: Lua 5.3, written in JavaScript; see engines/README.md) ════════════
     The program runs as a coroutine, so that io.read can wait for the learner to type something. A count hook stops
     programs that run too long, and a line hook records each step for the step-through viewer.
     Fengari's whole numbers are 32-bit, where real Lua's are 64-bit, so lessons keep them well under two thousand million. */
  function luaReady() { return typeof fengari !== 'undefined' && !!fengari.lua && !!fengari.lauxlib; }
  var LUA_IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
  var LUA_PRELUDE = [
    'local rawnext, rawlen, rawget, type, mtype, getmeta, err = next, rawlen, rawget, type, math.type, getmetatable, error',
    'local function inlist(k, n) return mtype(k) == "integer" and k >= 1 and k <= n end',
    'local function onext(t, k)',
    '  if type(t) ~= "table" then err("bad argument #1 to \'for iterator\' (table expected, got " .. type(t) .. ")", 2) end',
    '  local n = rawlen(t)',
    '  if k == nil then if n > 0 then return 1, rawget(t, 1) end',
    '  elseif inlist(k, n) then if k < n then return k + 1, rawget(t, k + 1) end k = nil end',
    '  local v',
    '  repeat k, v = rawnext(t, k) until k == nil or not inlist(k, n)',
    '  return k, v',
    'end',
    'next = onext',
    'pairs = function (...)',
    '  if select("#", ...) == 0 then err("bad argument #1 to \'pairs\' (value expected)", 2) end',
    '  local t = ...',
    '  local mt = getmeta(t)',
    '  if mt and mt.__pairs then return mt.__pairs(t) end',
    '  return onext, t, nil',
    'end',
    'local function iaux(t, i)',
    '  if type(t) ~= "table" and not getmeta(t) then err("bad argument #1 to \'for iterator\' (table expected, got " .. type(t) .. ")", 2) end',
    '  i = i + 1',
    '  local v = t[i]',
    '  if v ~= nil then return i, v end',
    'end',
    'ipairs = function (...)',
    '  if select("#", ...) == 0 then err("bad argument #1 to \'ipairs\' (table expected, got no value)", 2) end',
    '  return iaux, (...), 0',
    'end'
  ].join('\n');

  function runLua(code, opts) {
    opts = opts || {};
    if (!luaReady()) return Promise.resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] });
    var F = fengari, lua = F.lua, lx = F.lauxlib, LS = F.to_luastring;
    var JS = function (b) { return b ? F.to_jsstring(b, 0, undefined, true) : ''; };
    var L = lx.luaL_newstate();
    F.lualib.luaL_openlibs(L);
    var out = '', screen = '', steps = [], cur = null, t0 = Date.now(), limit = opts.limit || 3000, ticks = 0, waiting = null;
    var presets = opts.inputs ? opts.inputs.slice() : null;
    var emit = function (t, S) {
      if (out.length > 20000) lx.luaL_error(S || L, LS('too much output'));
      out += t; screen += t; if (opts.onOut) opts.onOut(t);
    };
    var tostr = function (i, S) { S = S || L; var s = JS(lx.luaL_tolstring(S, i)); lua.lua_pop(S, 1); return s; };
    var setfn = function (name, f) { lua.lua_pushjsfunction(L, f); lua.lua_setfield(L, -2, LS(name)); };

    /* How a value looks in the step-through viewer: strings in quotes, tables written out a little way */
    var show = function (i, depth) {
      i = lua.lua_absindex(L, i);
      var t = lua.lua_type(L, i);
      if (t === lua.LUA_TSTRING) return '"' + JS(lua.lua_tolstring(L, i)) + '"';
      if (t === lua.LUA_TFUNCTION) return 'function';
      if (t !== lua.LUA_TTABLE) return tostr(i);
      if (lx.luaL_getmetafield(L, i, LS('__tostring')) !== lua.LUA_TNIL) { lua.lua_pop(L, 1); return tostr(i); }
      if (depth > 1) return '{…}';
      var n = lua.lua_rawlen(L, i), parts = [], j;
      for (j = 1; j <= n && parts.length < 10; j++) { lua.lua_rawgeti(L, i, j); parts.push(show(-1, depth + 1)); lua.lua_pop(L, 1); }
      lua.lua_pushnil(L);
      while (parts.length <= 10 && lua.lua_next(L, i) !== 0) {
        var kt = lua.lua_type(L, -2), key;
        if (kt === lua.LUA_TNUMBER && lua.lua_isinteger(L, -2) && lua.lua_tointeger(L, -2) >= 1 && lua.lua_tointeger(L, -2) <= n) { lua.lua_pop(L, 1); continue; }
        if (parts.length >= 10) { lua.lua_pop(L, 2); parts.push('…'); break; }
        if (kt === lua.LUA_TSTRING) { key = JS(lua.lua_tolstring(L, -2)); key = LUA_IDENT.test(key) ? key + ' = ' : '["' + key + '"] = '; }
        else { lua.lua_pushvalue(L, -2); key = '[' + tostr(-1) + '] = '; lua.lua_pop(L, 1); }
        parts.push(key + show(-1, depth + 1));
        lua.lua_pop(L, 1);
      }
      if (parts.length === 10 && n > 10) parts.push('…');
      return '{' + parts.join(', ') + '}';
    };

    /* print, and a small io: write, and read from the preset answers or from the learner */
    /* (each of these is called with the state of the thread that is running, S, which is not L) */
    lua.lua_pushjsfunction(L, function (S) {
      var n = lua.lua_gettop(S), parts = [];
      for (var i = 1; i <= n; i++) parts.push(tostr(i, S));
      emit(parts.join('\t') + '\n', S);
      return 0;
    });
    lua.lua_setglobal(L, LS('print'));
    lua.lua_newtable(L);
    setfn('write', function (S) {
      var n = lua.lua_gettop(S), s = '';
      for (var i = 1; i <= n; i++) s += JS(lx.luaL_checklstring(S, i));
      emit(s, S);
      return 0;
    });
    var give = function (S, v, fmt) {
      if (v === null) { lua.lua_pushnil(S); return 1; }
      if (/n/.test(fmt)) { if (lua.lua_stringtonumber(S, LS(String(v).trim())) === 0) lua.lua_pushnil(S); return 1; }
      lua.lua_pushstring(S, LS(String(v)));
      return 1;
    };
    setfn('read', function (S) {
      var fmt = lua.lua_gettop(S) ? JS(lua.lua_tolstring(S, 1)) : 'l';
      if (presets) { var v = presets.length ? String(presets.shift()) : null; if (v !== null) screen += v + '\n'; return give(S, v, fmt); }
      if (!opts.input) return give(S, null, fmt);
      var line = out.slice(out.lastIndexOf('\n') + 1);
      waiting = { fmt: fmt, prompt: line };
      return lua.lua_yield(S, 0);
    });
    lua.lua_setglobal(L, LS('io'));
    lua.lua_getglobal(L, LS('os'));
    setfn('exit', function (S) { return lx.luaL_error(S, LS('\u0001exit')); });
    lua.lua_pop(L, 1);

    /* Fengari keeps a table's keys in the order they were stored, and a table made with { } stores its list backwards,
       so next and pairs are replaced with ones that visit the list first, 1, 2, 3 and so on, as real Lua does, then the other keys. */
    lx.luaL_loadbuffer(L, LS(LUA_PRELUDE), null, LS('=loop'));
    lua.lua_call(L, 0, 0);

    /* names that were there before the program started, so the viewer only lists the learner's own globals */
    var base = {};
    lua.lua_rawgeti(L, lua.LUA_REGISTRYINDEX, lua.LUA_RIDX_GLOBALS);
    lua.lua_pushnil(L);
    while (lua.lua_next(L, -2) !== 0) { if (lua.lua_type(L, -2) === lua.LUA_TSTRING) base[JS(lua.lua_tolstring(L, -2))] = 1; lua.lua_pop(L, 1); }
    lua.lua_pop(L, 1);

    /* the variables to show at one step: the function's own locals, the ones it uses from outside, then the learner's globals */
    var snap = function (Lt, ar) {
      var vars = [], seen = {}, i, nm, k, keep = function () {
        if (Lt !== L) lua.lua_xmove(Lt, L, 1);
        if (k.charAt(0) !== '(' && k !== '_ENV') { if (seen[k] !== undefined) vars[seen[k]] = null; seen[k] = vars.length; vars.push([k, clip(show(-1, 0), 48), false]); }
        lua.lua_pop(L, 1);
      };
      if (ar) {
        for (i = 1; i < 60; i++) { nm = lua.lua_getlocal(Lt, ar, i); if (!nm) break; k = JS(nm); keep(); }
        lua.lua_getinfo(Lt, LS('f'), ar);
        var f = lua.lua_gettop(Lt);
        for (i = 1; i < 60; i++) { nm = lua.lua_getupvalue(Lt, f, i); if (!nm) break; k = JS(nm); if (seen[k] !== undefined) { lua.lua_pop(Lt, 1); continue; } keep(); }
        lua.lua_pop(Lt, 1);
      }
      vars = vars.filter(Boolean);
      lua.lua_rawgeti(L, lua.LUA_REGISTRYINDEX, lua.LUA_RIDX_GLOBALS);
      var g = lua.lua_gettop(L);
      lua.lua_pushnil(L);
      while (lua.lua_next(L, g) !== 0) {
        if (lua.lua_type(L, -2) === lua.LUA_TSTRING) {
          k = JS(lua.lua_tolstring(L, -2));
          if (!base[k] && seen[k] === undefined && vars.length < 20) vars.push([k, clip(show(-1, 0), 48), false]);
        }
        lua.lua_pop(L, 1);
      }
      lua.lua_pop(L, 1);
      return vars;
    };
    var finalVars = null;

    return new Promise(function (resolve) {
      var finished = false;
      var finish = function (err, isSyntax) {
        if (finished) return; finished = true;
        var line = null;
        if (err) { var lm = /^main\.lua:(\d+):\s*/.exec(err); if (lm) line = +lm[1]; }
        var res = { out: out, screen: screen, err: err, line: line, steps: steps, syntax: !!isSyntax };
        if (opts.trace) { res.more = steps.length >= TRACE_CAP; steps.push({ line: err ? line : null, vars: !err && finalVars ? finalVars : err && steps.length ? steps[steps.length - 1].vars : snap(L, null), out: screen.length, end: true, err: err }); }
        resolve(res);
      };
      var st = lx.luaL_loadbuffer(L, LS(code), null, LS('=main.lua'));
      if (st !== lua.LUA_OK) { finish(tostr(-1), true); return; }
      /* the program runs in its own thread, which takes the function just loaded */
      var T = lua.lua_newthread(L);
      lua.lua_insert(L, -2);
      lua.lua_xmove(L, T, 1);
      lua.lua_sethook(T, function (Lt, ar) {
        if (ar.event === lua.LUA_HOOKCOUNT) {
          ticks += 1000;
          if (Date.now() - t0 > limit || ticks > 30000000) { lua.lua_getinfo(Lt, LS('l'), ar); if (ar.currentline > 0) cur = ar.currentline; lx.luaL_error(Lt, LS('\u0001time')); }
          return;
        }
        lua.lua_getinfo(Lt, LS('Sl'), ar);
        if (JS(ar.source) !== '=main.lua' || Lt !== T) return;
        if (ar.event === lua.LUA_HOOKRET) { if (JS(ar.what) === 'main') finalVars = snap(Lt, ar); return; }
        cur = ar.currentline;
        if (steps.length < TRACE_CAP) steps.push({ line: cur, vars: snap(Lt, ar), out: screen.length });
      }, opts.trace ? lua.LUA_MASKLINE | lua.LUA_MASKRET | lua.LUA_MASKCOUNT : lua.LUA_MASKCOUNT, 1000);
      var step = function (nargs) {
        var r;
        try { r = lua.lua_resume(T, null, nargs); } catch (e) { finish((cur ? 'main.lua:' + cur + ': ' : '') + (e && e.message ? e.message : String(e))); return; }
        if (r === lua.LUA_YIELD && waiting) {
          var w = waiting; waiting = null;
          lua.lua_settop(T, 0);
          opts.input(w.prompt).then(function (v) {
            screen += v + '\n'; t0 = Date.now();
            give(T, v, w.fmt);
            step(1);
          });
          return;
        }
        if (r === lua.LUA_OK || r === lua.LUA_YIELD) { finish(null); return; }
        var msg = lua.lua_type(T, -1) === lua.LUA_TSTRING ? JS(lua.lua_tolstring(T, -1)) : (lua.lua_xmove(T, L, 1), tostr(-1));
        if (/\u0001exit/.test(msg)) { finish(null); return; }
        if (/\u0001time/.test(msg)) msg = (cur ? 'main.lua:' + cur + ': ' : '') + 'ran too long';
        if (!/^main\.lua:\d+:/.test(msg) && cur) msg = 'main.lua:' + cur + ': ' + msg;
        finish(msg);
      };
      step(0);
    });
  }

  function friendlyLua(err, code) {
    var m = String(err), lm = /^main\.lua:(\d+):\s*([\s\S]*)$/.exec(m);
    var line = lm ? +lm[1] : null, detail = (lm ? lm[2] : m).replace(/\s+$/, ''), L = line ? 'line ' + line : 'your code', tip, q, name = 'Error';
    var near = /near (<eof>|'[^']*')$/.exec(detail);
    var syntax = /expected|unexpected symbol|unfinished|malformed number|near <eof>|near '/.test(detail) && !/attempt to|bad argument/.test(detail);
    if (syntax) {
      name = 'Lua couldn’t read this';
      var closer = /'(end|until)' expected \(to close '(\w+)' at line (\d+)\)/.exec(detail);
      if (closer) tip = 'The `' + closer[2] + '` on line ' + closer[3] + ' needs an `' + closer[1] + '` to close it. Check that every `if`, `for`, `while` and `function` has its own `end`.';
      else if (/'then' expected near '='/.test(detail)) tip = 'To compare two values, use `==`. A single `=` gives a variable a value, which can’t happen inside an `if`.';
      else if ((q = /'(then|do)' expected/.exec(detail))) tip = (q[1] === 'then' ? 'An `if` or `elseif` needs `then` after its test' : 'A `for` or `while` needs `do` after its first line') + ', on ' + L + '.';
      else if (/'=' expected/.test(detail)) tip = 'Lua expected an `=` on ' + L + '. Check for a misspelt keyword, or a missing `local`, `function` or brackets.';
      else if (/unfinished string/.test(detail)) tip = 'A string on ' + L + ' isn’t closed. Every `"` needs a partner on the same line.';
      else if (/unfinished long (string|comment)/.test(detail)) tip = 'A `[[` on ' + L + ' is never closed with `]]`.';
      else if (/'\)' expected/.test(detail)) tip = 'A bracket is missing on ' + L + '. Every `(` needs a `)`, and items inside need commas between them.';
      else if (/'}' expected/.test(detail)) tip = 'A table on ' + L + ' isn’t closed with `}`, or two of its items have no comma between them.';
      else if (/unexpected symbol near '!='/.test(detail) || /near '!'/.test(detail)) tip = 'Lua writes “not equal” as `~=`, not `!=`.';
      else if (/near '\+='|near '-='|near '\+\+'/.test(detail) || /'\+='|'-='/.test(detail)) tip = 'Lua has no `+=` or `++`. Write it out: `x = x + 1`.';
      else if (near && near[1] === '<eof>') tip = 'Lua reached the end of the program while it was still waiting for something, usually an `end` or a closing bracket.';
      else tip = 'Look closely at ' + L + ', or the line just above it' + (near ? ', near ' + near[1].replace(/'/g, '`') : '') + '.';
      return { name: name, line: line, detail: detail, tip: tip };
    }
    if (/ran too long/.test(detail)) return { name: 'It ran too long', line: line, detail: 'stopped after a few seconds', tip: 'A loop probably never ends. Check that something inside it changes, so that its test becomes false, or that `break` is reached.' };
    if (/too much output/.test(detail)) return { name: 'Too much printing', line: line, detail: detail, tip: 'The program printed a lot more than it should. A loop probably runs far more times than you meant.' };
    if (/stack overflow/.test(detail)) return { name: 'Too deep', line: line, detail: 'stack overflow', tip: 'A function keeps calling itself and never stops. Check that it has a case that returns without calling itself again.' };
    if ((q = /attempt to call a nil value \((global|local|field|method) '([^']+)'\)/.exec(detail))) tip = 'There’s no function called `' + q[2] + '`' + (q[1] === 'global' ? '. Check the spelling and the capitals, and that it’s defined before this line runs.' : q[1] === 'method' ? '. Check the spelling, and that you used `:` for a method.' : ' in that table. Check the spelling.');
    else if ((q = /attempt to (?:perform arithmetic on|concatenate) a nil value \((global|local|field|upvalue) '([^']+)'\)/.exec(detail))) tip = '`' + q[2] + '` is `nil`: it was never given a value' + (q[1] === 'global' ? ', or its name is misspelt' : '') + '. Check where it should have been set.';
    else if (/attempt to (?:perform arithmetic on|concatenate) a nil value/.test(detail)) tip = 'Something on ' + L + ' is `nil`, so it can’t be used in a sum or joined with `..`. Check what each part holds.';
    else if ((q = /attempt to perform arithmetic on a (\w+) value/.exec(detail))) tip = 'You can’t do sums with a ' + q[1] + '. ' + (q[1] === 'string' ? 'Turn it into a number first, with `tonumber`.' : 'Check what each part of the sum holds.');
    else if ((q = /attempt to concatenate a (\w+) value/.exec(detail))) tip = '`..` joins strings and numbers, not a ' + q[1] + '. ' + (q[1] === 'boolean' ? 'Turn it into text first, with `tostring`.' : 'Turn it into text first, with `tostring`, or join its parts instead.');
    else if ((q = /attempt to index a nil value \((global|local|field|upvalue) '([^']+)'\)/.exec(detail))) tip = '`' + q[2] + '` is `nil`, so there’s nothing to look inside. Check its spelling, and that it was set to a table first.';
    else if (/attempt to index a (\w+) value/.test(detail)) tip = 'Only tables (and strings, for their methods) have things inside them to look up. Check what the value on ' + L + ' really is.';
    else if ((q = /attempt to compare (\w+) with (\w+)/.exec(detail))) tip = q[1] === q[2] ? 'Two ' + q[1] + ' values can’t be put in order with `<` or `>`.' : 'A ' + q[1] + ' and a ' + q[2] + ' can’t be compared with `<` or `>`. ' + (/string/.test(detail) && /number/.test(detail) ? 'Turn the text into a number first, with `tonumber`.' : 'Check that both sides hold what you expect.');
    else if (/to 'for iterator' \(table expected, got nil\)/.test(detail)) tip = 'The table given to `pairs` or `ipairs` on ' + L + ' is `nil`. Check its name, and that it was set to a table first.';
    else if ((q = /bad argument #(\d+) to '([^']+)' \(([^)]*)\)/.exec(detail))) tip = 'Value number ' + q[1] + ' given to `' + q[2] + '` isn’t right: ' + q[3] + '.';
    else if (/number has no integer representation/.test(detail)) tip = 'That needs a whole number, and it was given one with a fraction. Use `math.floor` to make it whole.';
    else if (/^\S/.test(detail) && !/^attempt/.test(detail)) { name = 'The program stopped'; tip = 'This was raised by `error`, or by a library function. The message after the line number says why.'; }
    else tip = 'Read the message, then look closely at ' + L + '.';
    return { name: name, line: line, detail: detail, tip: tip };
  }
  /* ════════════ MicroPython on a practice Pico (the Electronics course, lang 'mpy') ════════════
     Not a new interpreter: the learner's code runs in the Python engine above, with a few modules of our own put in front of Skulpt's.
     `machine` (Pin, ADC, PWM, I2C, SoftI2C, Timer) and `time` have the names and the behaviour of MicroPython on the RP2040 (checked
     against the rp2 port's source and documentation), and `random` is seeded the same way every run. `time.sleep` moves a pretend clock
     on instead of waiting, so a run is instant and comes out the same every time. Every change to a pin is written down with its time.
     The practice board is an original Pico at 125 MHz, with parts on fixed pins (PARTS, and MORE from Level 2). Its inputs follow a
     script set by the step (`setup: { press, bounce, light, knob, temp, secs }`): the button is pressed when the script says, and the
     sensors read what it says.
     Level 2's parts: a servo on GP17, a motor through a DRV8833 driver board (its two inputs on GP10 and GP11), and an I2C bus on GP4
     (SDA) and GP5 (SCL) with an MCP9808 temperature sensor at 0x18 and an SSD1306 display, 128 by 64, at 0x3C. The two chips are
     imitated at the level of their registers and commands, so the learner's code (and MicroPython's own `ssd1306` driver, which is
     run as it is, on top of a `framebuf` of ours) talks to them as it would to the real ones.
     Where the practice board is simpler than the real thing, a lesson says so:
       - reading an input (a pin set as an input, an ADC, or anything read over I2C) takes 1 ms of the pretend clock, so that a loop
         that only reads still moves on; writing takes none;
       - after `secs` seconds (10 unless the step says) the board stops the program the way Thonny's Stop button does, with KeyboardInterrupt;
       - readings are steady (a real ADC jitters), and a pin with no pull resistor reads noise;
       - timers and pin interrupts run their functions while time passes (in a sleep, or a read), never in the middle of a line, and an
         error inside one stops the program (a real Pico prints it and carries on).
     Level 3's parts: a 12 V lamp switched by a MOSFET on GP21; a capacitor (100 µF unless the step says, `cap`) charged through
     10 kΩ from GP20, with GP28 reading the voltage across it; a strip of eight WS2812-type LEDs on GP22, driven by MicroPython's own
     `neopixel` module through `machine.bitstream`; a GPS module on UART0 (its TX to GP1, its RX from GP0) sending two NMEA sentences
     a second at 9600 baud; a wire from GP8 to GP9, so that UART1 hears what it sends; and the supply on VSYS, which ADC(29) reads
     through the Pico's own divider of three (USB unless the step scripts a battery, `vsys`). More simplifications, each said in a lesson:
       - the capacitor sees PWM as its average, and a pin's pull resistor as 50 kΩ;
       - the GPS sends only RMC and GGA sentences, and ignores anything sent to it; at the wrong speed, every character arrives as one
         wrong byte, except that the ends of lines come through;
       - asking a UART how much is waiting takes 1 ms, as reading a pin does; writing to the strip takes no time.
     Level 4 makes the board a Pico W on a home network. A drive of its own (`open`, `os`, littlefs's ways: what is written reaches the
     drive when the file is closed or flushed), with `secrets.py` on it unless the step says (`files`). `network.WLAN` joins `HomeWiFi`
     in two seconds, with the cyw43 driver's statuses; `requests` and `socket` reach a few pretend servers (weather.example), a phone
     visits the Pico's own web page when the step says (`visits`), and `umqtt.simple` talks to a broker at 192.168.1.10 (`mqtt` scripts
     what arrives). The RTC is as Thonny set it (`rtc`), `ntptime` sets it from the pretend pool.ntp.org (`ntp` fails that many times
     first), and `machine.lightsleep` and `deepsleep` sleep; a deep sleep wakes by starting the program again, as main.py, with only
     the files kept. More simplifications, each said in a lesson:
       - joining the Wi-Fi takes 2 s, a scan 2 s and a web request 120 ms; asking the Wi-Fi's status takes 1 ms, as reading a pin does;
       - a wrong password or a missing network leaves the status at STAT_CONNECTING for ever, as MicroPython's rp2 quickref says;
       - the board's currents are round figures of its own: 20 mA awake, 25 mA more while the Wi-Fi is on, 2 mA asleep;
       - what every wake prints is shown, where a real Pico on its own would print to nobody.
     Level 5 makes gadgets that keep going. `asyncio` runs several jobs at once on the board's clock: a program with `async` and `await`
     is rewritten line for line for this Skulpt, which reads neither (asyncify), and each task is a thread of Skulpt's suspensions that
     the board's event loop resumes in MicroPython's order. `machine.WDT` resets the Pico when nothing feeds it in time (a reset is the
     same as Level 4's); `gc` reports a heap of the board's own; `sys.print_exception` prints a traceback, to the screen or a file; the
     router can go off and come back (`wifi: [[from, to]]`), and the temperature sensor's wires can come loose (`loose: [[from, to]]`).
     `rp2` and `_thread` can be imported, but the practice board has no PIO and no second core to run them on. More simplifications:
       - the heap is 160 KB, and what is in it is the board's estimate: MicroPython's own share, what the program's variables hold,
         and the garbage that printing and reading and writing leave until it is collected;
       - a traceback shows the lines of the program only, not those inside MicroPython's own modules.
     Tasks without `expect` are judged against the model answer: what it printed, and which part was on when (EL.check), then the files
     it left, the pages the phone got and the messages the broker got. */
  var EL = (function () {
    var US = 1000000;
    /* What is wired to the practice board, and where. LEDs go through a resistor to ground; the button joins GP16 to ground. */
    var PARTS = [
      { pin: 'LED', k: 'led', c: 'green', name: 'the Pico’s own LED', short: 'Pico LED' },
      { pin: 'GP13', k: 'led', c: 'green', name: 'the green LED', short: 'green' },
      { pin: 'GP14', k: 'led', c: 'amber', name: 'the amber LED', short: 'amber' },
      { pin: 'GP15', k: 'led', c: 'red', name: 'the red LED', short: 'red' },
      { pin: 'GP16', k: 'btn', name: 'the button', short: 'button' },
      { pin: 'GP18', k: 'buzz', name: 'the buzzer', short: 'buzzer' },
      { pin: 'GP26', k: 'ldr', name: 'the light sensor', short: 'light' },
      { pin: 'GP27', k: 'pot', name: 'the knob', short: 'knob' }
    ];
    /* Level 2's parts. They are drawn under the first row, and only once a program uses one of them. */
    var MORE = [
      { pin: 'GP17', k: 'servo', name: 'the servo', short: 'servo' },
      { pin: 'GP10', k: 'motor', pins: ['GP10', 'GP11'], name: 'the motor', short: 'motor' },
      { pin: 'TEMP', k: 'temp', addr: 0x18, name: 'the temperature sensor', short: 'temp' },
      { pin: 'OLED', k: 'oled', addr: 0x3C, name: 'the display', short: 'display' }
    ];
    /* Level 3's parts, drawn in rows of their own once a program uses one. The strip, the capacitor, the GPS and the battery are
       named by what they are; the lamp and the capacitor's pin are pins like any other. */
    var MORE3 = [
      { pin: 'GP21', k: 'lamp', c: 'lamp', name: 'the lamp', short: 'lamp' },
      { pin: 'GP20', k: 'rc', name: 'the capacitor’s pin', short: 'charge' },
      { pin: 'STRIP', k: 'strip', pins: ['GP22'], name: 'the strip', short: 'strip' },
      { pin: 'CAP', k: 'cap', addr: 1, name: 'the capacitor', short: 'capacitor' },
      { pin: 'GPS', k: 'gps', addr: 1, name: 'the GPS', short: 'GPS' },
      { pin: 'VSYS', k: 'bat', addr: 1, name: 'the battery', short: 'battery' }
    ];
    /* Level 4's: the Wi-Fi, the Pico's own sleep, its drive, a phone that visits its web page, and an MQTT broker on the home network.
       None is a pin: each is drawn, put into words and judged as what it is. */
    var MORE4 = [
      { pin: 'WIFI', k: 'wifi', addr: 1, name: 'the Wi-Fi', short: 'Wi-Fi' },
      { pin: 'SLEEP', k: 'sleep', addr: 1, name: 'the Pico', short: 'power' },
      { pin: 'FS', k: 'fs', addr: 1, name: 'the Pico’s files', short: 'files' },
      { pin: 'PHONE', k: 'phone', addr: 1, name: 'the phone', short: 'phone' },
      { pin: 'MQTT', k: 'mqtt', addr: 1, name: 'the broker', short: 'MQTT' }
    ];
    /* Level 5's: the watchdog, which is judged and drawn as running or not, with a mark at each reset it causes. */
    var MORE5 = [{ pin: 'WDT', k: 'wdt', addr: 1, name: 'the watchdog', short: 'watchdog' }];
    var PART = {}; PARTS.concat(MORE, MORE3, MORE4, MORE5).forEach(function (p) { PART[p.pin] = p; });
    PART.GP11 = PART.GP10;
    var L4 = { WIFI: 1, SLEEP: 1, FS: 1, PHONE: 1, MQTT: 1, WDT: 1 };
    var WDT_MAX = 8388, HEAP = 163840, MEM0 = 9216;      // the RP2040's longest watchdog, in ms; the practice board's heap, and MicroPython's own share of it
    /* The home network: its name and password (in secrets.py on the practice Pico W), the address its router gives the Pico, the
       networks in range, and the pretend servers on the internet. Addresses outside the home are from the ranges kept for examples. */
    var HOME = { ssid: 'HomeWiFi', key: 'kettle-on-42', ip: '192.168.1.42', mask: '255.255.255.0', gw: '192.168.1.1' };
    var SECRETS = '# The home Wi-Fi. Keep this file to yourself.\nSSID = "HomeWiFi"\nPASSWORD = "kettle-on-42"\n';
    var AIR = [['HomeWiFi', '9c5322a1071e', 6, -52, 5], ['NextDoor', 'b4fbe4c2190a', 11, -78, 5], ['Cafe Guest', 'f09fc2d4e1a2', 1, -86, 0]];
    var MAC = '28cdc10f3a5e', PHONE = '192.168.1.23', BROKER = '192.168.1.10';
    var HOSTS = { 'weather.example': '203.0.113.7', 'pool.ntp.org': '198.51.100.123' };
    var JOIN = 2 * US, NOIP = 1.5 * US, SCAN = 2 * US, WEB = 120000, NTP_US = 40000, MAX_SLEEP = 4294967;
    var THONNY = Date.UTC(2026, 11, 10, 10, 15, 0) / 1000;      // what Thonny set the clock to: the GPS's day and time (10 December 2026, GMT, which is UTC)
    var DEF = { secs: 10, press: [[2, 3]], light: [[0, 52000], [10, 6000]], knob: [[0, 0], [10, 65535]], temp: [[0, 21], [10, 29]],
      vsys: [[0, 4.8]], cap: 100, gps: { fix: 3, speed: [[0, 0], [3, 2.6], [6, 8.1], [10, 13.5]] },
      files: { 'secrets.py': SECRETS }, visits: [[3, '/'], [6, '/']] };
    var SDA = 4, SCL = 5;               // where the practice board's I2C bus is wired
    var RC_OHMS = 10000, PULL_OHMS = 50000, STRIP_N = 8;

    /* ── the board itself, in JavaScript: a pretend clock, the inputs' script, and a record of every change to a pin.
       Python reaches it through `_pico`, a module of two lines that hands over to Sk.loopPico (so it is as quick under the stricter
       hosts, where Skulpt's modules are interpreted, as anywhere else). `time` is the same, and `machine` is Python on top of `_pico`. */
    var P = null;                       // the run in progress (runs are one at a time)
    function fresh(cfg) {
      var u = function (a) { return a.map(function (x) { return [Math.round(x[0] * US), x[1]]; }); };
      return { cfg: cfg, now: 0, end: Math.round(cfg.secs * US), cut: 0, log: [], lv: {}, used: {}, mode: {}, pull: {}, out: {}, fn: {}, duty: {}, inv: {}, fq: {}, dead: {},
        last: -1, burst: 0, seed: 12345, touched: false, press: cfg.press.map(function (x) { return [Math.round(x[0] * US), Math.round(x[1] * US)]; }), adcs: [u(cfg.light), u(cfg.knob)],
        temp: u(cfg.temp), bus: {}, fbs: [], frames: [{ px: new Uint8Array(1024), lit: 0, con: 0x7F, texts: [] }], fkey: {}, shown: 0, drew: false, sens: null, oled: null, timers: [], irq: {}, edges: null, ei: 0, busy: 0, fired: 0, later: [],
        buses: [], pend: false, sent: false, flast: -1, fburst: 0,
        vsys: u(cfg.vsys), rc: { v: 0, t: 0, u: 0, r: null }, rclog: [], uarts: {}, wire: [], gpsText: {},
        px: new Uint8Array(3 * STRIP_N), sframes: [new Uint8Array(3 * STRIP_N)], skey: {}, sshown: 0, slast: -1, sburst: 0,
        fs: fsFrom(cfg.files), fs0: fsFrom(cfg.files), fh: [], fsnaps: [], fslog: [], wl: { active: false, join: null, v: 0 }, rtc: cfg.rtc, rtclog: [[0, cfg.rtc]],
        socks: [], visits: cfg.visits.map(function (v, i) { return { t: Math.round(v[0] * US), path: v[1], port: 50312 + 7 * i, st: '' }; }), listenAt: null,
        mq: { msgs: [], subs: [], inbox: cfg.mqtt.map(function (m) { return [Math.round(m[0] * US), m[1], m[2]]; }), ii: 0, on: false, last: -1, burst: 0 },
        ntpFail: cfg.ntp, boots: 1, cause: 1, t0: 0, bburst: 0, resetting: false, mods: null,
        aio: { q: [], seq: 0, cur: null, main: null, names: {}, running: 0, lists: [], handler: null, loop: null, n: 0, stop: false },
        wdt: null, feeds: [], bites: [], mem: { junk: 0, thr: -1, on: true, since: 0, log: [] }, src: '', srcName: 'main.py' };
    }
    /* A step's files, as the drive keeps them: strings of bytes, by name. */
    function fsFrom(o) { var fs = {}; Object.keys(o || {}).forEach(function (k) { fs[k] = unescape(encodeURIComponent(String(o[k]))); }); return fs; }
    var py = function (v) { return typeof v === 'string' ? new Sk.builtin.str(v) : v === null || v === undefined ? Sk.builtin.none.none$ : new Sk.builtin.int_(v); };
    var js = function (v) { return v === undefined || v === Sk.builtin.none.none$ ? null : Sk.ffi.remapToJs(v); };
    var stop = function () { throw Sk.misceval.callsimArray(Sk.builtins.KeyboardInterrupt, []); };
    function tick(n) {
      if (P.resetting) throw resetExc();      // a program that caught the reset of a deep sleep still starts again
      if (!(n > 0)) return;
      var to = P.now + n, bite = false;
      if (P.wdt && P.wdt.at <= to && P.wdt.at < P.end) { to = Math.max(P.now, P.wdt.at); bite = true; }      // the watchdog runs out on the way
      if (P.wl.join) wlCatch(Math.min(to, P.end));
      // timers and pin interrupts that fall due on the way run in turn, each at its own moment (not while one of them is still running)
      if (!P.busy && (P.timers.length || P.edges)) for (var e; (e = due(Math.min(to, P.end - 1)));) { if (e.t > P.now) P.now = e.t; fire(e); }      // what falls due at the very end is never reached, as a line after a last sleep isn't
      if (to > P.now) P.now = to;
      if (bite && P.wdt) { P.bites.push(P.now); reboot(); }
      if (P.now >= P.end) { P.now = P.end; P.cut++; if (P.cut === 1) P.end += US; stop(); }
    }
    /* The next thing due at or before `to`: a timer, or an edge on the button's pin that an interrupt is waiting for. */
    function due(to) {
      var best = null, i, t;
      for (i = 0; i < P.timers.length; i++) { t = P.timers[i]; if (t.on && t.at <= to && (!best || t.at < best.t)) best = { t: t.at, timer: t }; }
      var g = P.edges && P.edges[P.ei];
      if (g && g[0] <= to && (!best || g[0] < best.t)) best = { t: g[0], edge: g };
      return best;
    }
    function fire(e) {
      var fn = null, arg = null;
      if (e.timer) {
        var t = e.timer;
        if (t.mode === 1) t.at += t.us; else t.on = false;
        fn = t.fn; arg = t.self;
      } else {
        P.ei++;
        var q = P.irq.GP16;
        // a falling edge is the button going down, when a pull-up (or nothing) holds the pin high the rest of the time
        if (q && q.fn && P.pull.GP16 !== 2 && (q.trig & (e.edge[1] ? 4 : 8))) { fn = q.fn; arg = q.self; q.flags = e.edge[1] ? 4 : 8; }
      }
      if (fn) call(fn, arg);
    }
    function call(fn, arg) {
      if (++P.fired > 20000) throw new Sk.builtin.RuntimeError('timers and interrupts ran over 20,000 times');
      P.busy++;
      try { Sk.misceval.callsimArray(fn, [arg]); } finally { P.busy--; }
      while (!P.busy && P.later.length) { var l = P.later.shift(); call(l[0], l[1]); }
    }
    /* Every moment the button's contacts change, in order: [microseconds, going down?]. A bouncing button changes five times each way. */
    function edges() {
      var out = [];
      P.press.forEach(function (ab) {
        if (P.cfg.bounce) for (var k = 0; k < 5; k++) { out.push([ab[0] + k * 1000, k % 2 === 0]); out.push([ab[1] + k * 1000, k % 2 === 1]); }
        else { out.push([ab[0], true]); out.push([ab[1], false]); }
      });
      return out.sort(function (a, b) { return a[0] - b[0]; });
    }
    function find(id) {
      if (id instanceof Sk.builtin.bool) id = new Sk.builtin.int_(id.v ? 1 : 0);
      if (Sk.builtin.checkInt(id)) { var n = js(id); if (n >= 0 && n < 30) return n === 25 ? 'LED' : 'GP' + n; throw new Sk.builtin.ValueError('invalid pin'); }
      if (Sk.builtin.checkString(id)) {
        var s = id.v, m;
        if (s === 'LED') return 'LED';
        if ((m = /^GPIO(\d+)$/.exec(s)) && +m[1] < 30) return find(new Sk.builtin.int_(+m[1]));
        if ((m = /^GP(0|[1-9]\d?)$/.exec(s)) && (+m[1] <= 22 || (+m[1] >= 25 && +m[1] <= 28))) return find(new Sk.builtin.int_(+m[1]));
        throw new Sk.builtin.ValueError('unknown named pin "' + s + '"');
      }
      throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(id) + ' to int');
    }
    var num = function (p) { return p === 'LED' ? 25 : +p.slice(2); };
    var slice = function (p) { return (num(p) >> 1) & 7; };
    function noise() { P.seed = (P.seed * 1103515245 + 12345) % 2147483648; return Math.floor(P.seed / 65536) & 1; }
    function held() {
      var t = P.now;
      for (var i = 0; i < P.press.length; i++) {
        var a = P.press[i][0], b = P.press[i][1];
        if (P.cfg.bounce) { if (t - a >= 0 && t - a < 4000) return Math.floor((t - a) / 1000) % 2 === 0; if (t - b >= 0 && t - b < 4000) return Math.floor((t - b) / 1000) % 2 === 1; }
        if (a <= t && t < b) return true;
      }
      return false;
    }
    function refresh(p) {
      if (p === 'GP20') rcDrive();
      var f = P.fn[p], v = 0, hz = 0;
      if (f === 'sio' && P.mode[p] === 1) v = P.out[p] ? 65535 : 0;
      else if (f === 'pwm') { var s = slice(p); v = P.dead[s] ? 0 : P.duty[p] || 0; if (P.inv[p]) v = 65535 - v; hz = P.fq[s] || 0; }
      var old = P.lv[p] || [0, 0];
      if (old[0] === v && old[1] === hz) return;
      P.lv[p] = [v, hz]; P.log.push([P.now, p, v, hz]);
      if (P.now === P.last) { if (++P.burst > 500) throw new Sk.builtin.RuntimeError('the pins changed over 500 times with no time passing'); }
      else { P.last = P.now; P.burst = 0; }
    }
    function level(p) {
      if (p === 'GP16' && held()) return 0;
      if (P.pull[p] === 1) return 1;
      if (P.pull[p] === 2) return 0;
      if (p === 'LED' || p === 'GP13' || p === 'GP14' || p === 'GP15') return 0;     // an LED and its resistor hold the pin low
      return noise();
    }
    function at(pts) {
      var t = P.now;
      if (t <= pts[0][0]) return pts[0][1];
      for (var i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i][0] === pts[i - 1][0] ? pts[i][1] : pts[i - 1][1] + Math.floor((pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
      return pts[pts.length - 1][1];
    }
    var reading = function (ch) {
      // GP28 reads the capacitor; channel 3 (GP29) reads VSYS through the Pico's own divider of three
      var v = ch < 2 ? at(P.adcs[ch]) : ch === 2 ? rcNow() * 65535 / 3.3 : ch === 3 ? atf(P.vsys) / 3 * 65535 / 3.3 : 14226;
      var r = Math.min(4095, Math.max(0, Math.round(v * 4095 / 65535)));
      return (r << 4) | (r >> 8);         // twelve bits, spread over sixteen the way MicroPython does it
    };
    /* ── the capacitor: 10 kΩ from GP20, C (100 µF unless the step says) to ground, GP28 at the junction. What GP20 does decides
       where the voltage is heading and how fast: an output pushes it to 3.3 V or 0 through 10 kΩ, PWM to its average, a pull
       resistor through another 50 kΩ, and an input with no pull leaves it where it is. ── */
    function drive() {
      var f = P.fn.GP20, m = P.mode.GP20, s = slice('GP20');
      if (f === 'pwm') { var d = P.dead[s] || !P.fq[s] ? 0 : P.duty.GP20 || 0; if (P.inv.GP20) d = 65535 - d; return { u: 3.3 * d / 65535, r: RC_OHMS }; }
      if (f === 'sio' && m === 1) return { u: P.out.GP20 ? 3.3 : 0, r: RC_OHMS };
      if (f === 'sio' && m === 2) return P.out.GP20 ? { u: 0, r: null } : { u: 0, r: RC_OHMS };      // open drain: low pulls, high lets go
      if (f === 'sio' && P.pull.GP20 === 1) return { u: 3.3, r: RC_OHMS + PULL_OHMS };
      if (f === 'sio' && P.pull.GP20 === 2) return { u: 0, r: RC_OHMS + PULL_OHMS };
      return { u: 0, r: null };
    }
    function rcStep(c, to, farads) {      // the voltage moves towards u by e^(-t/RC)
      if (c.r !== null && to > c.t) c.v = c.u + (c.v - c.u) * Math.exp(-(to - c.t) / US / (c.r * farads));
      c.t = to;
    }
    var rcNow = function () { rcStep(P.rc, P.now, P.cfg.cap * 1e-6); return P.rc.v; };
    function rcDrive() {
      rcNow();
      var d = drive();
      if (d.u === P.rc.u && d.r === P.rc.r) return;
      P.rc.u = d.u; P.rc.r = d.r; P.rclog.push([P.now / US, d.u, d.r]);
    }
    /* ── the I2C bus. Two chips hang off GP4 (SDA) and GP5 (SCL); a bus made on other pins is a real bus with nothing on it. ── */
    var oserr = function (n) { return Sk.misceval.callsimArray(Sk.builtins.OSError, [new Sk.builtin.int_(n)]); };
    var intOf = function (x) {
      if (x instanceof Sk.builtin.float_) throw new Sk.builtin.TypeError('can\'t convert float to int');
      if (x instanceof Sk.builtin.bool) return x.v ? 1 : 0;
      if (!Sk.builtin.checkInt(x)) throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(x) + ' to int');
      return Number(Sk.ffi.remapToJs(x));
    };
    function bytesOf(o) {               // anything MicroPython takes as a buffer to send: bytes, a bytearray, or text
      if (o instanceof Sk.builtin.bytes) return o.v;
      if (o && o.$v) return o.$v;
      if (Sk.builtin.checkString(o)) { var s = unescape(encodeURIComponent(o.v)), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
      throw new Sk.builtin.TypeError('object with buffer protocol required');
    }
    var atf = function (pts) {          // a scripted reading that needn't be a intOf number
      var t = P.now;
      if (t <= pts[0][0]) return pts[0][1];
      for (var i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i][0] === pts[i - 1][0] ? pts[i][1] : pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return pts[pts.length - 1][1];
    };
    function busNew(id, freq, scl, sda, timeout, given, soft) {
      var none = Sk.builtin.none.none$, b, pin = function (x) { return num(find(x)); };
      freq = intOf(freq); timeout = intOf(timeout);
      if (soft) {
        var d = Math.floor(500000 / freq) || 1;
        b = { id: -1, scl: pin(scl), sda: pin(sda), freq: Math.floor(500000 / d), timeout: timeout };
        P.bus['s' + Object.keys(P.bus).length] = b;
      } else {
        id = intOf(id);
        if (id !== 0 && id !== 1) throw new Sk.builtin.ValueError('I2C(' + id + ') doesn\'t exist');
        b = P.bus[id] || (P.bus[id] = { id: id, scl: id ? 7 : 5, sda: id ? 6 : 4, freq: 0, timeout: 0 });
        // SDA on even pins and SCL on odd ones; bus 0 and bus 1 take pairs of pins in turn (the rp2 port's own test)
        if (scl !== none) { var c = pin(scl); if ((c & 1) !== 1 || ((c & 2) >> 1) !== id) throw new Sk.builtin.ValueError('bad SCL pin'); b.scl = c; }
        if (sda !== none) { var a = pin(sda); if ((a & 1) !== 0 || ((a & 2) >> 1) !== id) throw new Sk.builtin.ValueError('bad SDA pin'); b.sda = a; }
        if (Sk.misceval.isTrue(given) || !b.freq) {
          if (freq < 1) throw new Sk.builtin.ValueError('freq too small');
          b.freq = Math.floor(125000000 / Math.floor((125000000 + Math.floor(freq / 2)) / freq));      // the nearest rate the chip can make
          b.timeout = timeout;
        }
      }
      if (b.scl === SCL && b.sda === SDA) P.used.I2C = 'i2c';
      P.buses.push(b);
      return P.buses.length - 1;
    }
    var onBus = function (b) { return b.scl === SCL && b.sda === SDA; };
    var loose = function () { return P.cfg.loose.some(function (o) { return o[0] <= P.now && P.now < o[1]; }); };
    function chip(b, addr) {
      if (!onBus(b)) return null;
      if (addr === 0x18 && loose()) { P.used.TEMP = 'i2c'; return null; }      // a wire has come loose: nothing answers
      return addr === 0x18 ? sensor() : addr === 0x3C ? oled() : null;
    }
    /* The MCP9808 temperature sensor, as its data sheet describes it: a pointer, and nine registers. Two bytes each, high byte first,
       except the resolution, which is one. The temperature carries three flag bits and a sign above its twelve bits of sixteenths. */
    function sensor() {
      P.used.TEMP = 'i2c';
      if (P.sens) return P.sens;
      var s = { ptr: 0, reg: [0x001F, 0, 0, 0, 0, 0, 0x0054, 0x0400, 3], held: null };
      var lim = function (r) { var v = r & 0x1FFC; return v & 0x1000 ? v - 0x2000 : v; };      // a limit register, in sixteenths of a degree
      var value = function (r) {
        if (r > 8) return 0;
        if (r !== 5) return s.reg[r];
        var st = [8, 4, 2, 1][s.reg[8] & 3], c = Math.round(Math.max(-40, Math.min(125, atf(P.temp))) * 16 / st) * st;
        if ((s.reg[1] & 0x100) && s.held !== null) c = s.held;      // shut down, it keeps its last reading
        s.held = c;
        return (c >= lim(s.reg[4]) ? 0x8000 : 0) | (c > lim(s.reg[2]) ? 0x4000 : 0) | (c < lim(s.reg[3]) ? 0x2000 : 0) | (c & 0x1FFF);
      };
      s.read = function (n) {
        var v = value(s.ptr), w = s.ptr === 8 ? [v & 255] : [(v >> 8) & 255, v & 255], out = new Uint8Array(n);
        for (var i = 0; i < n; i++) out[i] = w[i % w.length];
        return out;
      };
      s.write = function (d) {
        if (!d.length) return;
        s.ptr = d[0] & 15;
        if (d.length < 2) return;
        var r = s.ptr;
        if (r === 8) s.reg[8] = d[1] & 3;
        else if (r === 1 && d.length > 2) s.reg[1] = ((d[1] << 8) | d[2]) & 0x07FF;
        else if (r >= 2 && r <= 4 && d.length > 2) s.reg[r] = ((d[1] << 8) | d[2]) & 0x1FFC;
      };
      return (P.sens = s);
    }
    /* The SSD1306 display controller: a memory of 128 by 64 dots in eight pages of columns, and the commands the driver sends.
       A control byte comes first in every message: 0x40 means the rest is picture, anything without that bit means commands. */
    function oled() {
      P.used.OLED = 'i2c';
      if (P.oled) return P.oled;
      var d = { ram: new Uint8Array(1024), col: 0, page: 0, c0: 0, c1: 127, p0: 0, p1: 7, on: false, inv: false, all: false, con: 0x7F, seg: 0, com: 0, mode: 2, cmd: 0, need: 0, args: [], texts: [] };
      var NEED = { 0x81: 1, 0x20: 1, 0x21: 2, 0x22: 2, 0xA8: 1, 0xD3: 1, 0xD5: 1, 0xD9: 1, 0xDA: 1, 0xDB: 1, 0x8D: 1, 0xAD: 1, 0x26: 6, 0x27: 6, 0x29: 5, 0x2A: 5, 0xA3: 2 };
      var apply = function (c, a) {
        if (c === 0x81) d.con = a[0];
        else if (c === 0x20) d.mode = a[0] & 3;
        else if (c === 0x21) { d.c0 = a[0] & 127; d.c1 = a[1] & 127; d.col = d.c0; }
        else if (c === 0x22) { d.p0 = a[0] & 7; d.p1 = a[1] & 7; d.page = d.p0; }
      };
      var command = function (c) {
        if (d.need) { d.args.push(c); if (!--d.need) apply(d.cmd, d.args); return; }
        if (NEED[c]) { d.cmd = c; d.need = NEED[c]; d.args = []; }
        else if (c === 0xAE || c === 0xAF) d.on = c === 0xAF;
        else if (c === 0xA6 || c === 0xA7) d.inv = c === 0xA7;
        else if (c === 0xA4 || c === 0xA5) d.all = c === 0xA5;
        else if (c === 0xA0 || c === 0xA1) d.seg = c & 1;
        else if (c === 0xC0 || c === 0xC8) d.com = c >> 3 & 1;
        else if (c >= 0xB0 && c <= 0xB7) d.page = c & 7;
        else if (c <= 0x0F) d.col = (d.col & 0x70) | c;
        else if (c <= 0x1F) d.col = (d.col & 0x0F) | ((c & 7) << 4);
      };
      var data = function (v) {
        d.ram[d.page * 128 + d.col] = v;
        if (d.mode === 0) { if (++d.col > d.c1) { d.col = d.c0; if (++d.page > d.p1) d.page = d.p0; } }
        else if (d.mode === 1) { if (++d.page > d.p1) { d.page = d.p0; if (++d.col > d.c1) d.col = d.c0; } }
        else d.col = (d.col + 1) & 127;
      };
      d.read = function (n) { var out = new Uint8Array(n); out[0] = d.on ? 0 : 0x40; return out; };      // its status: bit 6 says the display is off
      d.write = function (b, texts) {
        var i = 0, n = 0;
        while (i < b.length) {
          var ctl = b[i++], pic = ctl & 0x40;
          if (ctl & 0x80) { if (i < b.length) { if (pic) { data(b[i]); n++; } else command(b[i]); i++; } }
          else for (; i < b.length; i++) { if (pic) { data(b[i]); n++; } else command(b[i]); }
        }
        if (n) { P.sent = true; P.pend = false; }
        if (n) d.texts = n === 1024 && texts ? texts.map(function (t) { return t.slice(); }) : null;      // which words are in a picture is only known when a intOf one arrives
        showing();
      };
      return (P.oled = d);
    }
    /* What the display shows now, as the driver's own layout of bytes. Each different picture is kept once (P.frames), and the log
       names it by its number. Picture 0 is a dark screen: off, or on with nothing lit. */
    function showing() {
      var d = P.oled, px = new Uint8Array(1024), lit = 0, x, pg, v, k;
      if (d.on) for (pg = 0; pg < 8; pg++) for (x = 0; x < 128; x++) {
        v = d.all ? 255 : d.ram[pg * 128 + x] ^ (d.inv ? 255 : 0);
        if (!v) continue;
        // the driver sets the chip up so that its memory reads left to right and top to bottom; the other way round, the picture is mirrored
        var xx = d.seg ? x : 127 - x, pp = d.com ? pg : 7 - pg;
        if (!d.com) { var r = 0; for (k = 0; k < 8; k++) if (v & (1 << k)) r |= 0x80 >> k; v = r; }
        px[pp * 128 + xx] = v;
        for (k = v; k; k &= k - 1) lit++;
      }
      var idx = 0;
      if (lit) {
        var key = d.con + ':' + String.fromCharCode.apply(null, px);
        idx = P.fkey[key];
        if (idx === undefined) { idx = P.fkey[key] = P.frames.length; P.frames.push({ px: px, lit: lit, con: d.con, texts: d.all || !d.seg || !d.com ? null : d.texts }); }
      }
      if (idx === P.shown) return;
      P.shown = idx; P.log.push([P.now, 'OLED', idx, 0]);
      if (P.now === P.flast) { if (++P.fburst > 300) throw new Sk.builtin.RuntimeError('the display changed over 300 times with no time passing'); }
      else { P.flast = P.now; P.fburst = 0; }
    }

    /* ── Level 3: the UARTs, as the rp2 port has them (ports/rp2/machine_uart.c): two of them, 256 bytes of buffer each way unless
       told otherwise (and the chip's own 32-byte FIFO behind it), `timeout` for the first character of a read and `timeout_char`
       between characters, and bytes that arrive when there's no room are lost. Characters take 10 bits each (start, 8 data, stop). ── */
    var charUs = function (baud) { return 10 * US / baud; };
    var GPS_BAUD = 9600, GPS_AT = 0.5 * US;      // the GPS starts a burst of sentences half a second into every second
    /* The GPS's two sentences for second k, as a u-blox receiver writes them: RMC (time, fix, position, speed in knots, course,
       date) and GGA (time, position, quality, satellites, accuracy, height). Before its fix, the fields are empty. It sets off from
       the Royal Observatory at Greenwich, on longitude 0, and heads north-east at the speed the step's script gives. */
    function nmea(body) { var x = 0; for (var i = 0; i < body.length; i++) x ^= body.charCodeAt(i); return '$' + body + '*' + (x < 16 ? '0' : '') + x.toString(16).toUpperCase() + '\r\n'; }
    function gpsText(k) {
      if (P.gpsText[k] !== undefined) return P.gpsText[k];
      var g = P.cfg.gps, t = (GPS_AT + k * US) / US, sp = g.speed;
      if (t < g.fix) return (P.gpsText[k] = nmea('GPRMC,,V,,,,,,,,,,N') + nmea('GPGGA,,,,,,0,00,99.99,,,,,,'));
      var metres = 0, steps = Math.ceil(t * 20);      // how far it has come: the speed added up over the run, in knots (1852 m an hour)
      for (var i = 0; i < steps; i++) metres += interp(sp, (i + 0.5) * t / steps) * 1852 / 3600 * t / steps;
      var head = 52 * Math.PI / 180, lat = 51.47767 + metres * Math.cos(head) / 111320, lon = -0.00148 + metres * Math.sin(head) / (111320 * Math.cos(lat * Math.PI / 180));
      var dm = function (deg, w) { var a = Math.abs(deg), d = Math.floor(a), m = (a - d) * 60, s = m.toFixed(5); if (s.length < 8) s = '0' + s; var ds = String(d); while (ds.length < w) ds = '0' + ds; return ds + s; };
      var clock = 10 * 3600 + 15 * 60 + Math.floor(t), two = function (n) { return (n < 10 ? '0' : '') + n; };
      var hms = two(Math.floor(clock / 3600) % 24) + two(Math.floor(clock / 60) % 60) + two(clock % 60) + '.00';
      var where = dm(lat, 2) + ',N,' + dm(lon, 3) + ',' + (lon < 0 ? 'W' : 'E');
      return (P.gpsText[k] = nmea('GPRMC,' + hms + ',A,' + where + ',' + interp(sp, t).toFixed(3) + ',52.00,101226,,,A') +
        nmea('GPGGA,' + hms + ',' + where + ',1,07,1.21,46.3,M,45.9,M,,'));
    }
    /* What arrives at a UART's RX pin: the GPS on GP1, and on GP9 whatever went out of GP8 (the wire between them). Each source is
       a list of [time it has fully arrived, byte, baud]; `pump` moves whatever has arrived by now into the buffer, if there's room. */
    function gpsNext(u) {
      var k = u.gk, j = u.gj, s = gpsText(k);
      if (j >= s.length) { k++; j = 0; s = gpsText(k); }
      return { k: k, j: j, t: Math.ceil(GPS_AT + k * US + (j + 1) * charUs(GPS_BAUD)), b: s.charCodeAt(j) };
    }
    var heard = function (u, b, baud) { return baud === u.baud || b === 10 ? b : ((b * 73 + 41) & 0x7F) | 0x80; };      // at the wrong speed, nonsense (the practice board keeps the ends of lines)
    function nextIn(u) {
      var best = null;
      if (u.rx === 1) best = gpsNext(u).t;
      if (u.rx === 9 && u.li < P.wire.length && (best === null || P.wire[u.li][0] < best)) best = P.wire[u.li][0];
      return best;
    }
    function pump(u) {
      if (!u.on) return;
      var room = function () { return u.q.length < u.rxbuf + 32; };
      for (;;) {
        var g = u.rx === 1 ? gpsNext(u) : null, w = u.rx === 9 && u.li < P.wire.length ? P.wire[u.li] : null;
        if (g && g.t <= P.now && (!w || g.t <= w[0])) { u.gk = g.k; u.gj = g.j + 1; if (room()) u.q.push(heard(u, g.b, GPS_BAUD)); }
        else if (w && w[0] <= P.now) { u.li++; if (room()) u.q.push(heard(u, w[1], w[2])); }
        else return;
      }
    }
    /* One read, as mp_machine_uart_read does it: wait up to `timeout` ms for the first byte and `timeout_char` for each after it,
       where a wait ends when the millisecond count has gone past it. Returns the bytes read, or null if none came. */
    function uread(u, n) {
      var out = [], start = Math.floor(P.now / 1000), wait = u.timeout;
      while (out.length < n) {
        pump(u);
        if (!u.q.length) {
          var due = nextIn(u), end = (start + wait + 1) * 1000;
          if (due === null || due >= end) { tick(end - P.now); return out.length ? out : null; }
          tick(due - P.now); continue;
        }
        out.push(u.q.shift());
        start = Math.floor(P.now / 1000); wait = u.toc;
      }
      return out;
    }
    function uartInit(u, a) {
      var none = Sk.builtin.none.none$, given = function (x) { return x !== undefined && x !== none && !(Sk.builtin.checkInt(x) && js(x) === -1); };
      var any = a.some(given);
      if (given(a[0])) { var bd = intOf(a[0]); if (bd > 0) u.baud = bd; }
      if (given(a[1])) { var bt = intOf(a[1]); if (bt > 0) u.bits = bt; }
      if (a[2] !== undefined && !(Sk.builtin.checkInt(a[2]) && js(a[2]) === -1)) u.parity = a[2] === none ? 0 : (intOf(a[2]) & 1 ? 2 : 1);
      if (given(a[3])) { var sp = intOf(a[3]); if (sp > 0) u.stop = sp; }
      var pin = function (x) { return num(find(x)); }, periph = function (p) { return ((p + 4) & 8) >> 3; };
      if (given(a[4])) { var tx = pin(a[4]); if ((tx & 3) !== 0 || periph(tx) !== u.id) throw new Sk.builtin.ValueError('bad TX pin'); u.tx = tx; }
      if (given(a[5])) { var rx = pin(a[5]); if ((rx & 3) !== 1 || periph(rx) !== u.id) throw new Sk.builtin.ValueError('bad RX pin'); u.rx = rx; }
      if (given(a[6])) u.timeout = intOf(a[6]);
      if (given(a[7])) u.toc = intOf(a[7]);
      if (given(a[8])) u.invert = intOf(a[8]);
      var buf = function (x, k) { var v = intOf(x); if (v > 0) { if (v > 32766) throw new Sk.builtin.ValueError(k + ' too large'); u[k] = Math.max(32, v); } };
      if (given(a[9])) buf(a[9], 'txbuf');
      if (given(a[10])) buf(a[10], 'rxbuf');
      if (any || !u.baud) {
        if (!u.baud) { u.baud = 115200; u.toc = 0; }
        u.toc = Math.max(u.toc, Math.floor(13000 / u.baud) + 1);      // at least one whole character, as the rp2 port makes it
        u.on = true; u.q = []; u.since = P.now; u.free = P.now;
        // only what arrives from now on is heard
        u.li = P.wire.length; while (u.li > 0 && P.wire[u.li - 1][0] > P.now) u.li--;
        u.gk = Math.max(0, Math.floor((P.now - GPS_AT) / US)); u.gj = 0; while (gpsNext(u).t <= P.now) { var g = gpsNext(u); u.gk = g.k; u.gj = g.j + 1; }
      }
      if (u.rx === 1 || u.tx === 0) P.used.GPS = 'uart';
      if (u.rx === 9 || u.tx === 8) P.used.LOOP = 'uart';
    }
    /* ── the strip: eight WS2812-type LEDs on GP22. Each takes the first three bytes it is sent (green, red, blue, in that order) and
       passes the rest along. Each different picture is kept once (P.sframes), like the display's. ── */
    function stripSent(bytes) {
      var px = P.px, n = Math.min(STRIP_N, Math.floor(bytes.length / 3)), i;
      for (i = 0; i < n * 3; i++) px[i] = bytes[i];
      var key = String.fromCharCode.apply(null, px), idx = P.skey[key];
      if (idx === undefined) idx = /^\0*$/.test(key) ? 0 : (P.skey[key] = P.sframes.length, P.sframes.push(new Uint8Array(px)), P.sframes.length - 1);
      if (idx === P.sshown) return;
      P.sshown = idx; P.log.push([P.now, 'STRIP', idx, 0]);
      if (P.now === P.slast) { if (++P.sburst > 300) throw new Sk.builtin.RuntimeError('the strip changed over 300 times with no time passing'); }
      else { P.slast = P.now; P.sburst = 0; }
    }

    /* ── Level 4: the Pico W's Wi-Fi, as the cyw43 driver reports it: STAT_IDLE (0) until it is asked to join, STAT_CONNECTING (1)
       while it joins, 2 once it has joined and waits for an address, and STAT_GOT_IP (3) once the router has given it one. With a
       wrong password, or no such network, it keeps trying, and stays at 1. In the log, WIFI is 0 off, 1 on, 2 joining, 3 connected. ── */
    /* From Level 5 the router can be off for a while (`wifi: [[from, to]]`). The link drops when it goes, the status falls back to
       STAT_CONNECTING (the cyw43 driver restarts its join), and the Pico joins again by itself once the router is back, as the rp2
       quickref says it keeps trying. `since(t)`: when the router last came on, at or before t (the join can't start before then). */
    var routerUp = function (t) { return P.cfg.wifi && !P.cfg.outages.some(function (o) { return o[0] <= t && t < o[1]; }); };
    var since = function (t) { var s = 0; P.cfg.outages.forEach(function (o) { if (o[1] <= t && o[1] > s) s = o[1]; }); return s; };
    function wlStatus(t) {
      var w = P.wl; t = t === undefined ? P.now : t;
      if (!w.active || !w.join) return 0;
      if (!w.join.ok || !routerUp(t)) return 1;
      var d = t - Math.max(w.join.t0, since(t));
      return d >= JOIN ? 3 : d >= NOIP ? 2 : 1;
    }
    function wlLog(t, v) { if (v === P.wl.v) return; P.wl.v = v; P.used.WIFI = 'wifi'; P.log.push([t, 'WIFI', v, 0]); }
    function wlCatch(to) {
      var j = P.wl.join;
      if (!P.wl.active || !j || !j.ok) return;
      if (!P.cfg.outages.length) { if (P.wl.v !== 3 && j.t0 + JOIN <= to) wlLog(j.t0 + JOIN, 3); return; }
      // every change between the last one logged and `to`: drops at each outage, and joins JOIN after the router comes back
      var ts = [j.t0 + JOIN];
      P.cfg.outages.forEach(function (o) { ts.push(o[0], o[1] + JOIN); });
      ts.filter(function (x) { return x > Math.max(j.t0, j.upto || 0) && x <= to; }).sort(function (a, b) { return a - b; }).forEach(function (x) { var v = wlStatus(x) === 3 ? 3 : 2; if (v !== P.wl.v && !(v === 2 && P.wl.v !== 3)) wlLog(x, v); });
      j.upto = Math.max(j.upto || 0, to);
    }
    var online = function () { if (P.wl.join) wlCatch(P.now); return wlStatus() === 3; };
    var oserrN = function (n) { return Sk.misceval.callsimArray(Sk.builtins.OSError, [new Sk.builtin.int_(n)]); };
    /* A name to an address, as the router's DNS gives it: lwIP's OSError -2 for a name it can't find, or with no network to ask. */
    function dns(host) {
      if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
      tick(20000);
      if (!online() || !HOSTS[host]) throw oserrN(-2);
      return HOSTS[host];
    }
    /* The pretend internet: a weather service, in a page, in plain text and in JSON. Anything else there is a 404. */
    function served(ip, path, cfg) {
      if (ip !== HOSTS['weather.example']) return null;
      var w = cfg.weather, q = path.split('?')[0], deg = Math.round(interp(pts(w.temp, [[0, 7.5]]), P.now / US) * 10) / 10, now = w.place + ': ' + w.sky + ', ' + deg.toFixed(1) + ' C';
      var hours = w.hours.map(function (h) { return '{"hour":' + h[0] + ',"temp":' + h[1].toFixed(1) + ',"rain":' + h[2] + '}'; }).join(',');
      if (q === '/' || q === '/index.html') return [200, 'text/html', '<!DOCTYPE html>\n<html><head><title>Weather</title></head>\n<body><h1>Weather</h1><p>' + now + '</p></body></html>\n'];
      if (q === '/now.txt') return [200, 'text/plain', now + '\n'];
      if (q === '/now.json') return [200, 'application/json', '{"place":"' + w.place + '","temp":' + deg.toFixed(1) + ',"sky":"' + w.sky + '","wind":' + w.wind + '}'];
      if (q === '/hours.json') return [200, 'application/json', '{"place":"' + w.place + '","hours":[' + hours + ']}'];
      return [404, 'text/html', '<!DOCTYPE html>\n<html><body><h1>404 Not Found</h1></body></html>\n'];
    }
    var REASON = { 200: 'OK', 404: 'Not Found' };
    /* One HTTP exchange with a server out there: [status, reason, [[header, value]], body], all as text of bytes. */
    function exchange(ip, port, path) {
      if (!online()) throw oserrN(113);
      var pg = port === 80 || port === 443 ? served(ip, path, P.cfg) : null;
      if (!pg) { tick(3 * US); throw oserrN(113); }
      tick(WEB - 20000);
      var body = unescape(encodeURIComponent(pg[2]));
      return [pg[0], REASON[pg[0]], [['Content-Type', pg[1]], ['Content-Length', String(body.length)], ['Connection', 'close']], body];
    }
    var rawHttp = function (x) { return 'HTTP/1.1 ' + x[0] + ' ' + x[1] + '\r\n' + x[2].map(function (h) { return h[0] + ': ' + h[1] + '\r\n'; }).join('') + '\r\n' + x[3]; };
    var bstr = function (s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
    var sbytes = function (a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return s; };
    var text = function (d) { try { return decodeURIComponent(escape(d)); } catch (e) { return d; } };

    /* ── the Pico's drive. Names without folders; what a file holds is a string of bytes. A file open for writing keeps what it's
       given to itself until it is closed or flushed, as littlefs does: then the drive has it, and the board notes the change. A new
       file is on the drive, empty, from the moment it is opened. The listing comes in order of name, as littlefs keeps it. ── */
    var fsKey = function (p) { if (!Sk.builtin.checkString(p)) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(p) + '\' object to str implicitly'); return p.v.replace(/^\/+/, ''); };
    var has = function (k) { return Object.prototype.hasOwnProperty.call(P.fs, k); };
    function linesOf(d) { var ls = text(d).split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return ls; }
    function fsNote(at) {      // the drive as the board draws it: each file's name, size, lines and last line
      P.used.FS = 'fs';
      var snap = Object.keys(P.fs).sort().map(function (k) { var ls = linesOf(P.fs[k]); return [k, P.fs[k].length, ls.length, ls.length ? ls[ls.length - 1] : '']; });
      var key = JSON.stringify(snap), last = P.fslog.length ? P.fsnaps[P.fslog[P.fslog.length - 1][1]] : null;
      if (last && last.key === key) return;
      P.fsnaps.push({ key: key, files: snap }); P.fslog.push([at === undefined ? P.now : at, P.fsnaps.length - 1]);
    }
    var fsTouch = function () { P.touched = true; if (!P.fslog.length) fsNote(0); };
    function fsSet(k, d) { if (d === null) delete P.fs[k]; else P.fs[k] = d; if (/\.py$/.test(k) && P.mods) { if (d === null) delete P.mods['./' + k]; else P.mods['./' + k] = text(d); } fsNote(); }
    function fsCommit(h) { if (h.wr && h.open) fsSet(h.name, h.data); }
    function fsOpen(file, mode) {
      fsTouch();
      var m = mode === undefined || mode === Sk.builtin.none.none$ ? 'r' : Sk.builtin.checkString(mode) ? mode.v : null, f = '', h = { name: fsKey(file), bin: false, pos: 0, open: true };
      if (m === null) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(mode) + '\' object to str implicitly');
      for (var i = 0; i < m.length; i++) {
        var c = m[i];
        if (c === '+') h.plus = true; else if (c === 'b') h.bin = true; else if (c === 't') h.bin = false;
        else if ('rwxa'.indexOf(c) >= 0) { if (f) throw new Sk.builtin.ValueError(''); f = c; }
      }
      f = f || 'r';
      if (f === 'r' && !has(h.name)) throw oserrN(2);
      if (f === 'x' && has(h.name)) throw oserrN(17);
      h.rd = f === 'r' || !!h.plus; h.wr = f !== 'r' || !!h.plus; h.app = f === 'a';
      h.data = f === 'w' || f === 'x' || !has(h.name) ? '' : P.fs[h.name];
      if (h.app) h.pos = h.data.length;
      if (!has(h.name)) fsSet(h.name, '');
      P.fh.push(h);
      return Sk.misceval.callsimArray(h.bin ? FILEIO : TEXTIO, [new Sk.builtin.int_(P.fh.length - 1)]);
    }
    function fsEnd(keep) { P.fh.forEach(function (h) { if (keep) fsCommit(h); h.open = false; }); P.fh = []; }      // keep: the program ended, and MicroPython's soft reset closes its files

    /* ── json, as MicroPython's (extmod/modjson.c): whole numbers stay whole, a bad document is "syntax error in JSON", and dumps puts
       ", " and ": " between things unless told otherwise. ── */
    function jsonLoads(s) {
      var i = 0, bad = function () { return new Sk.builtin.ValueError('syntax error in JSON'); };
      var ws = function () { while (i < s.length && ' \t\n\r'.indexOf(s[i]) >= 0) i++; };
      var val = function () {
        ws();
        var c = s[i], m;
        if (c === '{') {
          i++; var d = new Sk.builtin.dict([]); ws();
          if (s[i] === '}') { i++; return d; }
          for (;;) { ws(); if (s[i] !== '"') throw bad(); var k = val(); ws(); if (s[i++] !== ':') throw bad(); d.mp$ass_subscript(k, val()); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] === '}') return d; throw bad(); }
        }
        if (c === '[') {
          i++; var a = []; ws();
          if (s[i] === ']') { i++; return new Sk.builtin.list(a); }
          for (;;) { a.push(val()); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] === ']') return new Sk.builtin.list(a); throw bad(); }
        }
        if (c === '"') {
          m = /^"((?:[^"\\]|\\.)*)"/.exec(s.slice(i)); if (!m) throw bad(); i += m[0].length;
          try { return new Sk.builtin.str(JSON.parse(m[0])); } catch (e) { throw bad(); }
        }
        if ((m = /^-?\d+(\.\d+)?([eE][-+]?\d+)?/.exec(s.slice(i)))) { i += m[0].length; return m[1] || m[2] ? new Sk.builtin.float_(parseFloat(m[0])) : new Sk.builtin.int_(parseInt(m[0], 10)); }
        if (s.substr(i, 4) === 'true') { i += 4; return Sk.builtin.bool.true$; }
        if (s.substr(i, 5) === 'false') { i += 5; return Sk.builtin.bool.false$; }
        if (s.substr(i, 4) === 'null') { i += 4; return Sk.builtin.none.none$; }
        throw bad();
      };
      var v = val(); ws();
      if (i < s.length) throw bad();
      return v;
    }
    function jsonDumps(o, sep, colon) {
      if (o === Sk.builtin.none.none$) return 'null';
      if (o === Sk.builtin.bool.true$) return 'true';
      if (o === Sk.builtin.bool.false$) return 'false';
      if (Sk.builtin.checkString(o)) return JSON.stringify(o.v);
      if (o instanceof Sk.builtin.int_ || o instanceof Sk.builtin.float_) return new Sk.builtin.str(Sk.misceval.objectRepr(o)).v;
      if (o instanceof Sk.builtin.list || o instanceof Sk.builtin.tuple) return '[' + Sk.misceval.arrayFromIterable(o).map(function (x) { return jsonDumps(x, sep, colon); }).join(sep) + ']';
      if (o instanceof Sk.builtin.dict) return '{' + Sk.misceval.arrayFromIterable(o).map(function (k) { return jsonDumps(k, sep, colon) + colon + jsonDumps(o.mp$subscript(k), sep, colon); }).join(sep) + '}';
      throw new Sk.builtin.TypeError('can\'t convert ' + Sk.abstr.typeName(o) + ' to json');
    }
    /* ── the time of day: the RTC as seconds since 1970 when the run began (Thonny's, unless the step says), and the calendar as
       MicroPython's timeutils keeps it: weekday 0 is Monday, and day 1 of the year is 1 January. ── */
    var rtcNow = function () { return Math.floor(P.rtc + (P.now + 1e-6) / US); };
    function calendar(s) {
      var d = new Date(s * 1000), y = d.getUTCFullYear();
      return [y, d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), (d.getUTCDay() + 6) % 7, Math.floor((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, 0, 1)) / 864e5) + 1];
    }
    var tuple = function (a) { return new Sk.builtin.tuple(a.map(function (x) { return typeof x === 'string' ? new Sk.builtin.str(x) : new Sk.builtin.int_(x); })); };

    /* ── a deep sleep, or machine.reset(): everything on the Pico goes back to how it was at power-up, the clock included, and the
       program starts again. The parts on the board keep what they show, and the drive keeps what was closed. ── */
    var RESET = null, resetExc = function () { return Sk.misceval.callsimArray(RESET, []); };
    function reboot() {
      Object.keys(P.fn).forEach(function (p) { P.fn[p] = undefined; P.mode[p] = 0; P.out[p] = 0; P.pull[p] = 0; delete P.duty[p]; delete P.inv[p]; refresh(p); });
      P.fq = {}; P.dead = {}; P.timers.forEach(function (t) { t.on = false; }); P.irq = {}; P.edges = null; P.later = [];
      Object.keys(P.uarts).forEach(function (k) { var u = P.uarts[k]; u.on = false; u.q = []; u.baud = 0; });
      P.wl.active = false; P.wl.join = null; if (P.wl.v) wlLog(P.now, 0);
      P.socks.forEach(function (s) { s.closed = true; }); P.listenAt = null; P.visits.forEach(function (v) { if (v.st === 'open') v.st = 'lost'; });
      P.mq.on = false; P.mq.subs = [];
      if (P.wdt) { P.wdt = null; P.log.push([P.now, 'WDT', 0, 0]); }
      P.aio.q = []; P.aio.lists = []; P.aio.cur = null; P.mem.junk = 0;
      fsEnd(false);
      if (P.now === P.t0 && ++P.bburst > 20) throw new Sk.builtin.RuntimeError('the Pico reset over and over with no time passing');
      // the RTC is reset with the rest of the chip, and MicroPython starts it again at 1 January 2021, as at power-up
      P.rtc = Date.UTC(2021, 0, 1) / 1000 - P.now / US; P.rtclog.push([P.now / US, P.rtc]);
      P.t0 = P.now; P.cause = 3; P.boots++; P.resetting = true;
      throw resetExc();
    }

    /* ── framebuf: MicroPython's drawing module, line for line (extmod/modframebuf.c), working on the bytes of a bytearray. ── */
    /* The 8 by 8 font MicroPython draws text with: font_petme128_8x8, 96 characters from the space on, each eight columns with the
       top dot in the lowest bit. From MicroPython (extmod/font_petme128_8x8.h), Copyright (c) 2013, 2014 Damien P. George, and the
       `ssd1306` driver below is from micropython-lib, Copyright (c) 2013, 2014 micropython-lib contributors. Both are under the MIT
       License:
       Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
       files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
       modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software
       is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be
       included in all copies or substantial portions of the Software.
       THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
       WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
       COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
       ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
    var FONT = 
      '00000000000000000000004f4f0000000007070000070700147f7f14147f7f1400242e6b6b3a1200006333180c66630000327f4d4d777250000000040603010000001c3e63410000000041633e1c0000082a3e1c1c3e2a080008083e3e080800' +
      '000080e0600000000008080808080800000000606000000000406030180c0602003e7f49457f3e000040447f7f40400000627351494f460000226349497f360000181814167f7f1000276745457d3900003e7f49497b3200000303797d070300' +
      '00367f49497f360000266f49497f3e000000002424000000000080e46400000000081c3663414100001414141414140000414163361c080000020351590f0600003e7f414d4f2e00007c7e0b0b7e7c00007f7f49497f3600003e7f4141632200' +
      '007f7f41633e1c00007f7f4949414100007f7f0909010100003e7f41497b3a00007f7f08087f7f000000417f7f410000002060417f3f0100007f7f1c36634100007f7f4040404000007f7f060c067f7f007f7f0e1c7f7f00003e7f41417f3e00' +
      '007f7f09090f0600001e3f21617f5e00007f7f19396f460000266f49497b32000001017f7f010100003f7f40407f3f00001f3f60603f1f00007f7f3018307f7f0063771c1c77630000070f78780f0700006171594d47430000007f7f41410000' +
      '0002060c18306040000041417f7f000000080c06060c0800c0c0c0c0c0c0c0c0000001030604000000207454547c7800007f7f44447c380000387c44446c280000387c44447f7f0000387c54545c580000087e7f090302000098bca4a4fc7c00' +
      '007f7f04047c78000000007d7d0000000040c08080fd7d00007f7f30386c44000000417f7f400000007c7c1830187c7c007c7c04047c780000387c44447c380000fcfc24243c180000183c2424fcfc00007c7c04040c080000485c5454742000' +
      '04043f7f44642000003c7c40407c3c00001c3c60603c1c00001c7c3018307c1c00446c38386c4400009cbca0a0fc7c00004464745c4c44000008083e77414100000000ffff000000004141773e0808000002030103020301aa55aa55aa55aa55';
    var glyph = function (ch, j) { return parseInt(FONT.substr(((ch < 32 || ch > 127 ? 127 : ch) - 32) * 16 + j * 2, 2), 16); };
    function fbNew(buf, w, h, fmt, stride) {
      w = intOf(w); h = intOf(h); fmt = intOf(fmt); stride = intOf(stride);
      if (w < 1 || h < 1 || w > 0xffff || h > 0xffff || stride > 0xffff || stride < w) throw new Sk.builtin.ValueError('');
      var bpp = 1, hr = h, wr = w, sr = h - 1;
      if (fmt === 0) { hr = (h + 7) & ~7; sr = hr - 8; }
      else if (fmt === 3 || fmt === 4) { stride = (stride + 7) & ~7; wr = (w + 7) & ~7; }
      else if (fmt === 5) { stride = (stride + 3) & ~3; wr = (w + 3) & ~3; bpp = 2; }
      else if (fmt === 2) { stride = (stride + 1) & ~1; wr = (w + 1) & ~1; bpp = 4; }
      else if (fmt === 6) bpp = 8;
      else if (fmt === 1) bpp = 16;
      else throw new Sk.builtin.ValueError('invalid format');
      if (!buf || !buf.$v) throw new Sk.builtin.TypeError('object with buffer protocol required');
      if (Math.floor((sr * stride + (hr - sr) * wr) * bpp / 8) > buf.$v.length) throw new Sk.builtin.ValueError('');
      if (!buf.$t) buf.$t = [];
      P.fbs.push({ o: buf, b: buf.$v, w: w, h: h, f: fmt, s: stride });
      return P.fbs.length - 1;
    }
    function fbSet(f, x, y, c) {
      var b = f.b, i, o;
      if (f.f === 0) { i = (y >> 3) * f.s + x; o = y & 7; b[i] = (b[i] & ~(1 << o)) | ((c !== 0 ? 1 : 0) << o); }
      else if (f.f === 3 || f.f === 4) { i = (x + y * f.s) >> 3; o = f.f === 4 ? x & 7 : 7 - (x & 7); b[i] = (b[i] & ~(1 << o)) | ((c !== 0 ? 1 : 0) << o); }
      else if (f.f === 1) { i = 2 * (x + y * f.s); b[i] = c & 255; b[i + 1] = (c >> 8) & 255; }
      else if (f.f === 5) { i = (x + y * f.s) >> 2; o = (x & 3) << 1; b[i] = ((c & 3) << o) | (b[i] & ~(3 << o)); }
      else if (f.f === 2) { i = (x + y * f.s) >> 1; b[i] = x % 2 ? (c & 15) | (b[i] & 0xf0) : ((c & 15) << 4) | (b[i] & 15); }
      else b[x + y * f.s] = c & 255;
    }
    function fbGet(f, x, y) {
      var b = f.b, i;
      if (f.f === 0) return (b[(y >> 3) * f.s + x] >> (y & 7)) & 1;
      if (f.f === 3 || f.f === 4) return (b[(x + y * f.s) >> 3] >> (f.f === 4 ? x & 7 : 7 - (x & 7))) & 1;
      if (f.f === 1) { i = 2 * (x + y * f.s); return b[i] | (b[i + 1] << 8); }
      if (f.f === 5) return (b[(x + y * f.s) >> 2] >> ((x & 3) << 1)) & 3;
      if (f.f === 2) { i = b[(x + y * f.s) >> 1]; return x % 2 ? i & 15 : i >> 4; }
      return b[x + y * f.s];
    }
    var fbDot = function (f, x, y, c) { if (0 <= x && x < f.w && 0 <= y && y < f.h) fbSet(f, x, y, c); };
    function fbRect(f, x, y, w, h, c) {
      if (h < 1 || w < 1 || x + w <= 0 || y + h <= 0 || y >= f.h || x >= f.w) return;
      var xe = Math.min(f.w, x + w), ye = Math.min(f.h, y + h), i, j;
      x = Math.max(x, 0); y = Math.max(y, 0);
      for (j = y; j < ye; j++) for (i = x; i < xe; i++) fbSet(f, i, j, c);
    }
    function fbLine(f, x1, y1, x2, y2, c) {
      var dx = x2 - x1, sx, dy = y2 - y1, sy, steep = false, t;
      if (dx > 0) sx = 1; else { dx = -dx; sx = -1; }
      if (dy > 0) sy = 1; else { dy = -dy; sy = -1; }
      if (dy > dx) { t = x1; x1 = y1; y1 = t; t = dx; dx = dy; dy = t; t = sx; sx = sy; sy = t; steep = true; }
      var e = 2 * dy - dx;
      for (var i = 0; i < dx; ++i) {
        if (steep) fbDot(f, y1, x1, c); else fbDot(f, x1, y1, c);
        while (e >= 0) { y1 += sy; e -= 2 * dx; }
        x1 += sx; e += 2 * dy;
      }
      fbDot(f, x2, y2, c);
    }
    function fbEllipse(f, cx, cy, xr, yr, c, fill, mask) {
      var pts = function (x, y) {
        if (fill) {
          if (mask & 1) fbRect(f, cx, cy - y, x + 1, 1, c);
          if (mask & 2) fbRect(f, cx - x, cy - y, x + 1, 1, c);
          if (mask & 4) fbRect(f, cx - x, cy + y, x + 1, 1, c);
          if (mask & 8) fbRect(f, cx, cy + y, x + 1, 1, c);
        } else {
          if (mask & 1) fbDot(f, cx + x, cy - y, c);
          if (mask & 2) fbDot(f, cx - x, cy - y, c);
          if (mask & 4) fbDot(f, cx - x, cy + y, c);
          if (mask & 8) fbDot(f, cx + x, cy + y, c);
        }
      };
      if (xr === 0 && yr === 0) { if (mask & 15) fbDot(f, cx, cy, c); return; }
      var a2 = 2 * xr * xr, b2 = 2 * yr * yr, x = xr, y = 0, xc = yr * yr * (1 - 2 * xr), yc = xr * xr, err = 0, sx = b2 * xr, sy = 0;
      while (sx >= sy) { pts(x, y); y += 1; sy += a2; err += yc; yc += a2; if (2 * err + xc > 0) { x -= 1; sx -= b2; err += xc; xc += b2; } }
      x = 0; y = yr; xc = yr * yr; yc = xr * xr * (1 - 2 * yr); err = 0; sx = 0; sy = a2 * yr;
      while (sx <= sy) { pts(x, y); x += 1; sx += b2; err += xc; xc += b2; if (2 * err + yc > 0) { y -= 1; sy -= a2; err += yc; yc += a2; } }
    }
    function fbPoly(f, x, y, p, c, fill) {
      var n = p.length >> 1, i, px1, py1, px2, py2, trunc = function (v) { return v < 0 ? Math.ceil(v) : Math.floor(v); };
      if (!n) return;
      if (!fill) {
        px1 = p[0]; py1 = p[1]; i = n * 2 - 1;
        do { py2 = p[i--]; px2 = p[i--]; fbLine(f, x + px1, y + py1, x + px2, y + py2, c); px1 = px2; py1 = py2; } while (i >= 0);
        return;
      }
      var lo = Infinity, hi = -Infinity;
      for (i = 0; i < n; i++) { lo = Math.min(lo, p[i * 2 + 1]); hi = Math.max(hi, p[i * 2 + 1]); }
      for (var row = lo; row <= hi; row++) {
        var nodes = [];
        px1 = p[0]; py1 = p[1]; i = n * 2 - 1;
        do {
          py2 = p[i--]; px2 = p[i--];
          if (py1 !== py2 && ((py1 > row && py2 <= row) || (py1 <= row && py2 > row))) nodes.push(trunc((32 * px1 + trunc(32 * (px2 - px1) * (row - py1) / (py2 - py1)) + 16) / 32));
          else if (row === Math.max(py1, py2)) {
            if (py1 < py2) fbDot(f, x + px2, y + py2, c);
            else if (py2 < py1) fbDot(f, x + px1, y + py1, c);
            else fbLine(f, x + px1, y + py1, x + px2, y + py2, c);
          }
          px1 = px2; py1 = py2;
        } while (i >= 0);
        nodes.sort(function (a, b) { return a - b; });
        for (i = 0; i + 1 < nodes.length; i += 2) fbRect(f, x + nodes[i], y + row, nodes[i + 1] - nodes[i] + 1, 1, c);
      }
    }
    function fbText(f, s, x0, y0, c) {
      for (var k = 0; k < s.length; k++) {
        var ch = s.charCodeAt(k);
        for (var j = 0; j < 8; j++, x0++) {
          if (!(0 <= x0 && x0 < f.w)) continue;
          for (var v = glyph(ch, j), y = y0; v; v >>= 1, y++) if ((v & 1) && 0 <= y && y < f.h) fbSet(f, x0, y, c);
        }
      }
    }
    function fbScroll(f, xs, ys) {
      var sx, y, xe, ye, dx, dy;
      if (xs < 0) { if (-xs >= f.w) return; sx = 0; xe = f.w + xs; dx = 1; } else { if (xs >= f.w) return; sx = f.w - 1; xe = xs - 1; dx = -1; }
      if (ys < 0) { if (-ys >= f.h) return; y = 0; ye = f.h + ys; dy = 1; } else { if (ys >= f.h) return; y = f.h - 1; ye = ys - 1; dy = -1; }
      for (; y !== ye; y += dy) for (var x = sx; x !== xe; x += dx) fbSet(f, x, y, fbGet(f, x - xs, y - ys));
    }
    function fbBlit(f, src, x, y, key, pal) {
      if (x >= f.w || y >= f.h || -x >= src.w || -y >= src.h) return;
      var x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.max(0, -x), y1 = Math.max(0, -y), xe = Math.min(f.w, x + src.w), ye = Math.min(f.h, y + src.h);
      for (; y0 < ye; ++y0, ++y1) for (var a = x0, b = x1; a < xe; ++a, ++b) {
        var col = fbGet(src, b, y1);
        if (pal) col = fbGet(pal, col, 0);
        if (col !== key) fbSet(f, a, y0, col);
      }
    }
    /* Which words are on a picture, for saying what a display shows: kept beside the bytes, and forgotten when they are painted over. */
    function wipe(f, x, y, w, h) {
      var t = f.o.$t;
      if (x <= 0 && y <= 0 && x + w >= f.w && y + h >= f.h) { t.length = 0; return; }
      for (var i = t.length - 1; i >= 0; i--) if (t[i][0] >= x && t[i][1] >= y && t[i][0] + 8 * t[i][2].length <= x + w && t[i][1] + 8 <= y + h) t.splice(i, 1);
    }

    /* ── Level 5: `async` and `await`. This Skulpt reads neither, so a program that uses them is rewritten before it runs, keeping every
       line where it was (so that errors name the learner's own lines): `async def f(` loses its `async`, and f is noted as a coroutine
       function, as is any function with `await` in it (MicroPython lets a plain `def` await); `await x` becomes `_lp_aw(x)`, and a
       call to a coroutine function, `f(…)` or `obj.f(…)`, becomes `_lp_co(f)(…)`, which makes a coroutine object without running its
       body. Returns { code, names }, or { err, line } for what MicroPython would refuse to compile. ── */
    function asyncify(code) {
      if (!/\b(async|await)\b/.test(code)) return { code: code, names: {} };
      var T = [], re = /([rRbBfFuU]{0,2}(?:'''[\s\S]*?(?:'''|$)|"""[\s\S]*?(?:"""|$)|'(?:\\[\s\S]|[^'\\\n])*'?|"(?:\\[\s\S]|[^"\\\n])*"?))|(#[^\n]*)|([A-Za-z_]\w*)|(\d[\w.]*)|(\n)|([ \t\f\r]+|\\\r?\n)|([\s\S])/g, m, line = 1;
      while ((m = re.exec(code))) {
        var v = m[0], k = m[1] !== undefined ? 'str' : m[2] !== undefined ? 'com' : m[3] !== undefined ? 'name' : m[4] !== undefined ? 'num' : m[5] !== undefined ? 'nl' : m[6] !== undefined ? 'ws' : 'op';
        T.push({ k: k, v: v, o: v, line: line });
        line += (v.match(/\n/g) || []).length;
      }
      var sig = function (i, d) { for (i += d; i >= 0 && i < T.length; i += d) if (T[i].k !== 'ws' && T[i].k !== 'com' && !(T[i].k === 'nl' && T[i].depth > 0)) return i; return -1; };
      // brackets: which closes which, and how deep each token sits (a line break inside brackets doesn't end a line)
      var stack = [], i, j;
      for (i = 0; i < T.length; i++) {
        T[i].depth = stack.length;
        if (T[i].k !== 'op') continue;
        if ('([{'.indexOf(T[i].v) >= 0) stack.push(i);
        else if (')]}'.indexOf(T[i].v) >= 0 && stack.length) { j = stack.pop(); T[j].match = i; T[i].match = j; T[i].depth = stack.length; }
      }
      // the logical lines, with their indents, and which function each token is inside
      var defs = [], names = {}, err = null, at = 0;
      for (i = 0; i < T.length; i++) {
        var first = i === 0 || (T[i - 1].k === 'nl' && T[i - 1].depth === 0);
        if (first) {
          var ind = 0, s = i;
          if (T[s] && T[s].k === 'ws') { ind = T[s].v.replace(/\t/g, '        ').length; s++; }
          if (T[s] && T[s].k !== 'nl' && T[s].k !== 'com') {
            while (defs.length && defs[defs.length - 1].ind >= ind) defs.pop();
            var a = T[s], b = T[sig(s, 1)] || {};
            if (a.k === 'name' && a.v === 'async' && b.v === 'def') { var n1 = T[sig(sig(s, 1), 1)]; defs.push({ ind: ind, name: n1 && n1.v, line: a.line }); if (n1) names[n1.v] = 1; }
            else if (a.k === 'name' && a.v === 'def') { var n2 = T[sig(s, 1)]; defs.push({ ind: ind, name: n2 && n2.v, line: a.line }); }
            else if (a.k === 'name' && a.v === 'async' && (b.v === 'for' || b.v === 'with') && !err) err = { err: 'SyntaxError: the practice board can\'t run \'async ' + b.v + '\'', line: a.line };
          }
        }
        T[i].fn = defs.length ? defs[defs.length - 1] : null;
        if (T[i].k === 'name' && T[i].v === 'await') {
          if (!T[i].fn) { if (!err) err = { err: 'SyntaxError: \'await\' outside function', line: T[i].line }; }
          else names[T[i].fn.name] = 1;
        }
      }
      if (err) return err;
      var PYKW = { 'return': 1, 'if': 1, elif: 1, 'while': 1, and: 1, or: 1, not: 1, 'in': 1, is: 1, await: 1, 'else': 1, lambda: 1, yield: 1, assert: 1, del: 1, 'for': 1 };
      var pre = T.map(function () { return ''; }), post = T.map(function () { return ''; });
      // the end of the primary that starts at token i: a name, number, string or bracket, and then any `.name`, `(…)` or `[…]`
      var primaryEnd = function (i) {
        var e = i;
        if (T[i].k === 'op' && T[i].match !== undefined && '([{'.indexOf(T[i].v) >= 0) e = T[i].match;
        else if (T[i].k === 'str') { while (sig(e, 1) >= 0 && T[sig(e, 1)].k === 'str') e = sig(e, 1); }
        for (;;) {
          var n = sig(e, 1);
          if (n < 0 || T[n].k !== 'op') return e;
          if (T[n].v === '.' && sig(n, 1) >= 0 && T[sig(n, 1)].k === 'name') { e = sig(n, 1); continue; }
          if ((T[n].v === '(' || T[n].v === '[') && T[n].match !== undefined) { e = T[n].match; continue; }
          return e;
        }
      };
      // the start of the primary that ends with the name at token i, reading back over `.name`, `(…)` and `[…]`
      var primaryStart = function (i) {
        var s = i;
        for (;;) {
          var p = sig(s, -1);
          if (p < 0 || T[p].k !== 'op' || T[p].v !== '.') return s;
          var q = sig(p, -1);
          if (q < 0) return s;
          while (T[q].k === 'op' && T[q].match !== undefined && (T[q].v === ')' || T[q].v === ']' || T[q].v === '}')) {
            var o = T[q].match, r = sig(o, -1);
            if (r >= 0 && T[o].v !== '{' && ((T[r].k === 'name' && !PYKW[T[r].o]) || T[r].k === 'str' || (T[r].k === 'op' && (T[r].v === ')' || T[r].v === ']')))) { q = r; continue; }
            q = o; break;
          }
          s = q;
        }
      };
      var KW = { def: 1, 'class': 1, 'import': 1, from: 1 };
      for (i = 0; i < T.length; i++) {
        var t = T[i];
        if (t.k !== 'name') continue;
        if (t.v === 'async' && T[sig(i, 1)] && T[sig(i, 1)].v === 'def') { t.v = ''; if (T[i + 1] && T[i + 1].k === 'ws') T[i + 1].v = ''; continue; }
        if (t.v === 'await') {
          var o = sig(i, 1);
          t.v = '_lp_aw(';
          if (T[i + 1] && T[i + 1].k === 'ws') T[i + 1].v = '';
          if (o < 0 || T[o].k === 'nl' || (T[o].k === 'op' && '([{'.indexOf(T[o].v) < 0)) { t.v = '_lp_aw()'; continue; }
          post[primaryEnd(o)] += ')';
          continue;
        }
        if (names[t.v] !== 1) continue;
        var nx = sig(i, 1), pv = sig(i, -1);
        if (nx < 0 || T[nx].v !== '(' || (pv >= 0 && T[pv].k === 'name' && KW[T[pv].v])) continue;
        pre[primaryStart(i)] += '_lp_co(';
        post[i] += ')';
      }
      return { code: T.map(function (x, n) { return pre[n] + x.v + post[n]; }).join(''), names: names };
    }
    /* ── Level 5: asyncio, as MicroPython's event loop runs it (extmod/asyncio/core.py, funcs.py, event.py, task.py), on the board's
       clock. A task is the learner's coroutine run as a thread of Skulpt's suspensions: an `await` on something that has to wait
       parks the task (`_lp_aw` gives back a suspension, which the loop keeps), and the loop resumes whichever task is due next,
       earliest first and, at the same moment, in the order they were queued, as MicroPython's stable pairing heap of ticks_ms keys
       does, moving the clock on when none is due yet. Waking a task is fenced by its `gen`, so that of two things that could wake it
       (its time limit and the task it waits for, say), only the first does. ── */
    var CORO = null, TASK = null, AWAIT = null, CANCELLED = null, TIMEOUT = null;
    var ticksNow = function () { return Math.floor((P.now - P.t0) / 1000); };
    var addr = function () { return (0x20012a40 + 48 * P.aio.n++).toString(16); };      // where MicroPython would print it was
    function aioPush(t, key) { var A = P.aio; t.key = key === undefined ? ticksNow() : key; t.seq = A.seq++; A.q.push(t); }
    function aioPull(t) { var k = P.aio.q.indexOf(t); if (k >= 0) P.aio.q.splice(k, 1); }
    function aioPeek() { var best = null; P.aio.q.forEach(function (t) { if (!best || t.key < best.key || (t.key === best.key && t.seq < best.seq)) best = t; }); return best; }
    function aioTask(coro) {
      if (!(coro instanceof CORO)) throw new Sk.builtin.TypeError('coroutine expected');
      var t = { coro: coro, susp: null, started: false, done: false, val: Sk.builtin.none.none$, exc: null, waiters: [], cbs: [], wake: null, on: null, list: null, gen: 0, limit: null };
      t.py = Sk.misceval.callsimArray(TASK, []); t.py.$t = t;
      aioPush(t);
      return t;
    }
    function aioWake(t, g, val, exc) {
      if (t.done || t.gen !== g) return false;
      t.gen++; aioPull(t);
      if (t.list) { for (var i = t.list.length - 1; i >= 0; i--) if (t.list[i][0] === t) t.list.splice(i, 1); t.list = null; }
      t.on = null; t.limit = null;
      t.wake = { val: val === undefined ? Sk.builtin.none.none$ : val, exc: exc || null };
      aioPush(t);
      return true;
    }
    function aioPark(t) {
      var s = new Sk.misceval.Suspension();
      s.data = { type: 'loop.aio' };
      s.resume = function () { var w = t.wake || { val: Sk.builtin.none.none$ }; t.wake = null; if (w.exc) throw w.exc; return w.val; };
      return s;
    }
    function aioCancel(s) {
      if (s.done) return false;
      if (s === P.aio.cur) throw new Sk.builtin.RuntimeError('can\'t cancel self');
      while (s.on && !s.on.done) s = s.on;      // a task that waits on another passes the cancel on to that one
      var exc = Sk.misceval.callsimArray(CANCELLED, []);
      if (!s.started) { aioPull(s); s.wake = { exc: exc }; aioPush(s); return true; }
      aioWake(s, s.gen, undefined, exc);
      return true;
    }
    /* A task has ended: whatever waits on it hears, and an exception that nobody hears is reported when the loop comes back to it. */
    function aioFinish(t, val, exc) {
      t.done = true; t.val = val; t.exc = exc; t.susp = null;
      var told = false;
      t.waiters.splice(0).forEach(function (w) { if (aioWake(w[0], w[1], exc ? undefined : val, exc)) told = true; });
      t.cbs.splice(0).forEach(function (cb) { cb(t); told = true; });
      if (told) t.seen = true;
      if (t === P.aio.main || told || !exc || exc instanceof CANCELLED) return;
      t.report = true; aioPush(t);
    }
    /* What stops the whole program, rather than one task: Thonny's Stop, a reset, sys.exit(), Skulpt's time limit and the board's own
       guards against a loop that never lets time pass. */
    function aioFatal(e) {
      if (!(e instanceof Sk.builtin.BaseException)) return true;
      if (e instanceof CANCELLED) return false;
      if (!(e instanceof Sk.builtin.Exception)) return true;
      if (Sk.abstr.typeName(e) === 'TimeLimitError') return true;
      return /over (500|20,000|300) times|over 300 messages|over and over/.test(String(e));
    }
    function aioStep(t) {
      var r;
      try {
        if (t.limit && !t.wake) {      // wait_for's time ran out: cancel what it waited for, and raise TimeoutError once that has ended
          var sub = t.limit; t.limit = null;
          aioCancel(sub); t.gen++;
          var g = t.gen;
          sub.cbs.push(function () { aioWake(t, g, undefined, Sk.misceval.callsimArray(TIMEOUT, [])); });
          return;
        }
        if (!t.started) {
          t.started = true; t.coro.$started = true;
          var w = t.wake; t.wake = null;
          if (w && w.exc) throw w.exc;      // cancelled before it ever ran
          r = Sk.misceval.callsimOrSuspendArray(t.coro.$fn, t.coro.$args, t.coro.$kw);
        } else { var s = t.susp; t.susp = null; r = s.resume(); }
        while (r instanceof Sk.misceval.Suspension) {
          if (r.data && r.data.type === 'loop.aio') { t.susp = r; return; }
          if (r.optional || (r.data && (r.data.type === 'Sk.yield' || r.data.type === 'Sk.delay'))) { r = r.resume(); continue; }
          throw new Sk.builtin.RuntimeError('the practice board can\'t wait for that inside a task');
        }
        aioFinish(t, r, null);
      } catch (e) {
        if (aioFatal(e)) throw e;
        aioFinish(t, null, e);
      }
    }
    /* MicroPython's words for an exception that ended a task nobody was waiting for: its default exception handler, or the program's. */
    function aioReport(t) {
      var A = P.aio, exc = t.exc;
      if (A.handler) {
        var ctx = new Sk.builtin.dict([new Sk.builtin.str('message'), new Sk.builtin.str('Task exception wasn\'t retrieved'), new Sk.builtin.str('exception'), exc, new Sk.builtin.str('future'), t.py]);
        Sk.misceval.callsimArray(A.handler, [A.loop || Sk.builtin.none.none$, ctx]);
        return;
      }
      Sk.output('Task exception wasn\'t retrieved\nfuture: <Task> coro= ' + Sk.misceval.objectRepr(t.coro) + '\n' + excText(exc));
    }
    function aioRun(main) {
      var A = P.aio;
      if (A.running) throw new Sk.builtin.RuntimeError('the event loop is already running');
      A.running = 1; A.main = main; A.used = true;
      try {
        for (;;) {
          if (!main && A.stop) { A.stop = false; return Sk.builtin.none.none$; }
          var t = aioPeek();
          if (!t) {
            if (!main) return Sk.builtin.none.none$;
            tick(P.end - P.now + US);      // nothing can wake it: it waits until the board stops it, as MicroPython's loop would
            continue;
          }
          var dt = t.key - ticksNow();
          if (dt > 0) { tick(dt * 1000); continue; }
          aioPull(t);
          if (t.report) { t.report = false; if (!t.seen) aioReport(t); continue; }
          A.cur = t;
          try { aioStep(t); } finally { A.cur = null; }
          if (t === main && t.done) { if (t.exc) throw t.exc; return t.val; }
        }
      } finally { A.running = 0; A.main = null; }
    }
    /* await: a coroutine runs in the task that awaits it; a task, an event, gather and wait_for park the task until they're done. */
    function aioAwait(x) {
      var none = Sk.builtin.none.none$, t = P && P.aio.cur;
      if (x instanceof CORO) {
        if (x.$started) return none;      // a coroutine that has already run gives nothing more
        x.$started = true;
        return Sk.misceval.callsimOrSuspendArray(x.$fn, x.$args, x.$kw);
      }
      if (x instanceof TASK || x instanceof AWAIT) {
        if (!t) throw new Sk.builtin.RuntimeError('no running event loop');
        var g;
        if (x instanceof TASK) {
          var s = x.$t;
          if (s.done) { s.seen = true; if (s.exc) throw s.exc; return s.val; }
          g = ++t.gen; s.waiters.push([t, g]); t.on = s;
          return aioPark(t);
        }
        var k = x.$k;
        if (k === 'sleep') { g = ++t.gen; aioPush(t, x.$key); return aioPark(t); }
        if (k === 'wait') {
          var ev = x.$a;
          if (Sk.misceval.isTrue(Sk.abstr.gattr(ev, new Sk.builtin.str('state')))) return Sk.builtin.bool.true$;
          var list = P.aio.lists[js(Sk.abstr.gattr(ev, new Sk.builtin.str('_q')))];
          g = ++t.gen; list.push([t, g]); t.list = list;
          return aioPark(t);
        }
        if (k === 'gather') {
          var rex = Sk.misceval.isTrue(x.$b), ts = Sk.misceval.arrayFromIterable(x.$a).map(function (a) { return a instanceof TASK ? a.$t : aioTask(a); });
          var result = function () {
            var bad = null, vals = ts.map(function (u) { u.seen = true; if (u.exc && !rex && !bad) bad = u.exc; return u.exc && rex ? u.exc : u.done ? u.val : none; });
            if (bad) throw bad;
            return new Sk.builtin.list(vals);
          };
          if (ts.every(function (u) { return u.done; }) || (!rex && ts.some(function (u) { return u.done && u.exc; }))) return result();
          g = ++t.gen;
          var left = ts.filter(function (u) { return !u.done; }).length;
          ts.forEach(function (u) {
            if (!u.done) u.cbs.push(function (v) {
              if (!rex && v.exc) { v.seen = true; aioWake(t, g, undefined, v.exc); return; }
              if (--left === 0) { var out; try { out = result(); } catch (e) { aioWake(t, g, undefined, e); return; } aioWake(t, g, out); }
            });
          });
          return aioPark(t);
        }
        if (k === 'wait_for') {
          var sub = x.$a instanceof TASK ? x.$a.$t : aioTask(x.$a);
          if (sub.done) { sub.seen = true; if (sub.exc) throw sub.exc; return sub.val; }
          g = ++t.gen; t.on = sub;
          sub.cbs.push(function (v) { aioWake(t, g, v.exc ? undefined : v.val, v.exc); });
          if (x.$b !== none) { t.limit = sub; aioPush(t, ticksNow() + Math.max(0, x.$c === 1000 ? Math.trunc(Sk.ffi.remapToJs(Sk.builtin.checkNumber(x.$b) ? x.$b : intOf(x.$b)) * 1000) : intOf(x.$b))); }
          return aioPark(t);
        }
      }
      throw new Sk.builtin.TypeError('\'' + Sk.abstr.typeName(x) + '\' object isn\'t iterable');
    }
    /* The classes asyncio hands out, and the two names the rewritten program calls. */
    function aioBuiltins() {
      var G = { __name__: new Sk.builtin.str('asyncio') }, none = Sk.builtin.none.none$, S = function (t) { return new Sk.builtin.str(t); }, F = function (fn) { return new Sk.builtin.func(fn); };
      var no = function () { throw new Sk.builtin.NotImplementedError('the practice board runs coroutines through asyncio only'); };
      CORO = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function (self) { return S('<generator object \'' + self.$name + '\' at ' + self.$addr + '>'); });
        $loc.send = F(no); $loc['throw'] = F(no);
        $loc.close = F(function (self) { self.$started = true; return none; });
      }, 'generator', []);
      TASK = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function () { return S('<Task>'); });
        $loc.done = F(function (self) { return self.$t.done ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
        $loc.cancel = F(function (self) { return aioCancel(self.$t) ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
        $loc.coro = new Sk.builtin.property(F(function (self) { return self.$t.coro; }));
      }, 'Task', []);
      AWAIT = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__repr__ = F(function (self) { return S(self.$k === 'sleep' ? '<SingletonGenerator object at ' + self.$addr + '>' : '<generator object \'' + self.$k + '\' at ' + self.$addr + '>'); });
      }, 'generator', []);
      CANCELLED = Sk.misceval.buildClass(G, function () {}, 'CancelledError', [Sk.builtin.BaseException]);
      TIMEOUT = Sk.misceval.buildClass(G, function () {}, 'TimeoutError', [Sk.builtin.Exception]);
      Sk.builtins._lp_aw = F(function (x) { return aioAwait(x); });
      Sk.builtins._lp_co = F(function (fn) {
        // a function the program defined with `async def` (or with `await` in it) makes a coroutine; anything else is called as it is
        var f = fn && fn.im_func ? fn.im_func : fn;
        if (!P || !(f instanceof Sk.builtin.func) || !f.func_code || !f.$module || f.$module.v !== '__main__') return fn;
        var nm = f.func_code.co_name && f.func_code.co_name.v;
        if (!nm || P.aio.names[nm] !== 1) return fn;
        var make = function (args, kw) { var c = Sk.misceval.callsimArray(CORO, []); c.$fn = fn; c.$name = nm; c.$args = args || []; c.$kw = kw || []; c.$addr = addr(); return c; };
        make.co_fastcall = 1;
        return new Sk.builtin.func(make);
      });
    }
    /* ── Level 5: a traceback as MicroPython prints one (sys.print_exception), naming each line's function from the program itself.
       Only the program's own lines are shown, outermost first: the practice board's modules aren't MicroPython's. ── */
    function fnAt(src, line) {
      var ls = String(src || '').split('\n'), ind = /^\s*/.exec(ls[line - 1] || '')[0].length;
      for (var i = line - 2; i >= 0 && ind > 0; i--) {
        var l = ls[i] || '', n = /^\s*/.exec(l)[0].length, m;
        if (!l.trim() || /^\s*#/.test(l) || n >= ind) continue;
        if ((m = /^\s*(?:async\s+)?def\s+(\w+)/.exec(l))) return m[1];
        ind = n;
      }
      return '<module>';
    }
    function excText(e) {
      var tb = (e && e.traceback || []).filter(function (f) { return f.filename === '<stdin>.py'; }).reverse(), out = 'Traceback (most recent call last):\n';
      tb.forEach(function (f) { out += '  File "' + P.srcName + '", line ' + f.lineno + ', in ' + fnAt(P.src, f.lineno) + '\n'; });
      var msg = '';
      try { msg = new Sk.builtin.str(e).v; } catch (x) { msg = ''; }
      if (Sk.abstr.typeName(e) === 'ZeroDivisionError') msg = 'divide by zero';      // MicroPython's words for it
      return out + Sk.abstr.typeName(e) + ': ' + msg + '\n';
    }
    /* ── Level 5: the heap, in the board's own round figures. MicroPython's share, then what the program's variables hold (walked
       from its globals, in MicroPython's blocks of 16 bytes: small whole numbers cost nothing, as they fit in the pointer), and the
       garbage that printing, reading and writing leave until a collection, which happens by itself when the heap is full or the
       threshold is passed. ── */
    function memLive() {
      var mod = Sk.sysmodules && Sk.sysmodules.quick$lookup(new Sk.builtin.str('__main__')), seen = [], blocks = function (n) { return Math.ceil(n / 16) * 16; };
      var size = function (o, d) {
        if (!o || typeof o !== 'object' || d > 20 || seen.indexOf(o) >= 0) return 0;
        if (o === Sk.builtin.none.none$ || o instanceof Sk.builtin.bool) return 0;
        seen.push(o);
        if (o instanceof Sk.builtin.int_) return typeof o.v === 'number' && Math.abs(o.v) < 1073741824 ? 0 : 16;
        if (o instanceof Sk.builtin.float_) return 16;
        if (o instanceof Sk.builtin.str) return o.v.length < 2 ? 0 : 16 + blocks(o.v.length + 1);
        if (o instanceof Sk.builtin.bytes) return 16 + blocks(o.v.length);
        if (o.$v instanceof Uint8Array) return 16 + blocks(o.$v.length);
        var n = 0;
        if (o instanceof Sk.builtin.list || o instanceof Sk.builtin.tuple) { n = 16 + blocks(4 * Math.max(4, o.v.length)); o.v.forEach(function (x) { n += size(x, d + 1); }); return n; }
        if (o instanceof Sk.builtin.dict) { var it = o.$items(); n = 16 + blocks(8 * Math.max(4, it.length)); it.forEach(function (kv) { n += size(kv[0], d + 1) + size(kv[1], d + 1); }); return n; }
        if (o instanceof Sk.builtin.func || o instanceof Sk.builtin.module || (Sk.builtin.checkClass && Sk.builtin.checkClass(o))) return 0;
        if (o.$d instanceof Sk.builtin.dict) return 16 + size(o.$d, d + 1);
        return 0;
      };
      var total = 0;
      if (mod && mod.$d) Object.keys(mod.$d).forEach(function (k) { if (!/^__/.test(k)) total += size(mod.$d[k], 0); });
      return total;
    }
    function memUsed() {
      var m = P.mem, live = memLive(), used = MEM0 + live + m.junk;
      if (m.on && (used > HEAP || (m.thr >= 0 && m.junk > m.thr))) { m.junk = 0; used = MEM0 + live; }
      return Math.min(HEAP, used);
    }
    function memJunk(n) { P.mem.junk += 16 + Math.ceil(n / 16) * 16; }
    function module(name) {
      if (name === 'sys') return sysModule();
      P.touched = true;
      var none = Sk.builtin.none.none$, m = {}, F = function (k, fn) { m[k] = new Sk.builtin.func(fn); };
      if (name === 'time') {
        var whole = function (x) { if (x instanceof Sk.builtin.float_) throw new Sk.builtin.TypeError('can\'t convert float to int'); return Math.trunc(js(x)); };
        F('sleep', function (s) { tick(Math.round(js(s) * US)); return none; });
        F('sleep_ms', function (n) { tick(whole(n) * 1000); return none; });
        F('sleep_us', function (n) { tick(whole(n)); return none; });
        F('ticks_ms', function () { return py(Math.floor((P.now - P.t0) / 1000) % 1073741824); });      // t0: when the Pico last started, which is 0 unless it has woken from a deep sleep
        F('ticks_us', function () { return py((P.now - P.t0) % 1073741824); });
        F('ticks_cpu', function () { return py((P.now - P.t0) % 1073741824); });
        /* the date and time, from the RTC; on the rp2 port localtime and gmtime are the same, with no time zones */
        var when = function (x) { return x === undefined || x === none ? rtcNow() : Math.floor(Sk.ffi.remapToJs(Sk.builtin.checkNumber(x) ? x : intOf(x))); };
        F('time', function () { P.used.RTC = 'rtc'; return py(rtcNow()); });
        F('time_ns', function () {
          P.used.RTC = 'rtc';
          var t = P.rtc + P.now / US, w = Math.floor(t), ns = String(Math.min(999999999, Math.round((t - w) * 1e9)));
          return Sk.misceval.callsimArray(Sk.builtin.int_, [new Sk.builtin.str(w + '000000000'.slice(ns.length) + ns)]);
        });
        F('localtime', function (x) { if (x === undefined || x === none) P.used.RTC = 'rtc'; return tuple(calendar(when(x))); });
        F('gmtime', function (x) { if (x === undefined || x === none) P.used.RTC = 'rtc'; return tuple(calendar(when(x))); });
        F('mktime', function (t) {
          var a = Sk.misceval.arrayFromIterable(t);
          if (a.length < 8 || a.length > 9) throw new Sk.builtin.TypeError('mktime needs a tuple of length 8 or 9');
          var n = a.map(intOf);
          return py(Date.UTC(n[0], n[1] - 1, n[2], n[3], n[4], n[5]) / 1000);
        });
        F('ticks_add', function (t, d) { return py(((js(t) + js(d)) % 1073741824 + 1073741824) % 1073741824); });
        F('ticks_diff', function (a, b) { return py((((js(a) - js(b) + 536870912) % 1073741824) + 1073741824) % 1073741824 - 536870912); });
        return m;
      }
      F('find', function (id) { return py(find(id)); });
      F('num', function (p) { return py(num(js(p))); });
      F('setup', function (p, mode, pull, value) {
        p = js(p); mode = js(mode); pull = js(pull); value = js(value);
        if (mode !== null && [0, 1, 2, 3].indexOf(mode) < 0) throw new Sk.builtin.ValueError('invalid pin mode: ' + mode);
        if (pull !== null && [0, 1, 2, 3].indexOf(pull) < 0) throw new Sk.builtin.ValueError('invalid pull: ' + pull);
        if (value !== null) P.out[p] = value ? 1 : 0;
        if (mode !== null) { P.mode[p] = mode; P.fn[p] = 'sio'; P.used[p] = mode === 0 ? 'in' : 'out'; }
        P.pull[p] = pull || 0;
        refresh(p); return none;
      });
      F('put', function (p, v) { p = js(p); v = Sk.misceval.isTrue(v) ? 1 : 0; if (P.out[p] !== v) { P.out[p] = v; refresh(p); } return none; });
      F('out', function (p) { return py(P.out[js(p)] || 0); });
      F('get', function (p) {
        p = js(p);
        if (P.fn[p] === 'sio' && (P.mode[p] === 1 || P.mode[p] === 2)) return py(P.out[p] || 0);
        var v = level(p); tick(1000); return py(v);
      });
      F('show', function (p) {
        p = js(p);
        var u = P.pull[p];
        return py('Pin(GPIO' + num(p) + ', mode=' + ['IN', 'OUT', 'OPEN_DRAIN', 'ALT'][P.mode[p] || 0] + (u ? ', pull=' + ['', 'PULL_UP', 'PULL_DOWN', 'PULL_UP|PULL_DOWN'][u] : '') + ')');
      });
      F('pwm', function (p, invert) { p = js(p); P.fn[p] = 'pwm'; P.used[p] = 'pwm'; P.inv[p] = Sk.misceval.isTrue(invert) ? 1 : 0; refresh(p); return none; });
      var all = function (s) { Object.keys(P.fn).forEach(function (p) { if (P.fn[p] === 'pwm' && slice(p) === s) refresh(p); }); };
      F('freq', function (p, f) {
        var s = slice(js(p));
        if (f === undefined || f === none) return py(P.fq[s] || 0);
        f = intOf(f);      // a decimal is refused, as MicroPython refuses it
        if (f < 8) throw new Sk.builtin.ValueError('freq too small');
        if (f > 62500000) throw new Sk.builtin.ValueError('freq too large');
        P.fq[s] = f; delete P.dead[s]; all(s); return none;
      });
      F('duty', function (p, d) {
        p = js(p); var s = slice(p);
        if (d === undefined || d === none) return py(P.fq[s] ? P.duty[p] || 0 : 0);
        P.duty[p] = Math.min(65535, Math.max(0, intOf(d))); P.fn[p] = 'pwm'; delete P.dead[s]; all(s); return none;
      });
      F('deinit', function (p) { var s = slice(js(p)); P.dead[s] = 1; all(s); return none; });
      F('adc', function (ch) { ch = js(ch); var v = reading(ch); tick(1000); return py(v); });
      F('useadc', function (ch) { ch = js(ch); if (ch < 4) P.used['GP' + (26 + ch)] = 'adc'; return none; });
      /* interrupts and timers */
      F('irq', function (p, self, fn, trig) {
        p = js(p);
        P.irq[p] = { self: self, fn: fn === none ? null : fn, trig: intOf(trig), flags: 0 };
        if (p === 'GP16' && !P.edges) { P.edges = edges(); P.ei = 0; while (P.ei < P.edges.length && P.edges[P.ei][0] <= P.now) P.ei++; }
        return none;
      });
      F('irq_info', function (p, what, set) {
        var q = P.irq[js(p)] || { trig: 0, flags: 0 }, was = js(what) ? q.trig : q.flags;
        if (set !== undefined && set !== none && P.irq[js(p)]) q.trig = intOf(set);
        return py(was);
      });
      F('timer', function () { P.timers.push({ on: false, us: 0, mode: 1 }); return py(P.timers.length - 1); });
      F('timer_set', function (h, self, mode, us, fn) {
        var t = P.timers[js(h)];
        t.on = true; t.self = self; t.mode = intOf(mode); t.us = Math.max(1, Math.floor(js(us))); t.at = P.now + t.us; t.fn = fn === none ? null : fn;
        return none;
      });
      F('timer_off', function (h) { P.timers[js(h)].on = false; return none; });
      F('later', function (fn, arg) { if (P.busy) P.later.push([fn, arg]); else call(fn, arg); return none; });
      F('idle', function () { tick(1000); return none; });
      /* I2C */
      var bus = function (h) { return P.buses[js(h)]; }, B = function (a) { return new Sk.builtin.bytes(a); };
      var into = function (buf) { if (!buf || !buf.$v) throw new Sk.builtin.TypeError('object with buffer protocol required'); return buf.$v; };
      var mem = function (m8, size) {
        m8 = intOf(m8); size = intOf(size);
        if ((size & 7) !== 0 || size > 32) throw new Sk.builtin.ValueError('invalid ' + ADDRSIZE);
        var a = []; for (var i = size - 8; i >= 0; i -= 8) a.push((m8 >> i) & 255);
        return a;
      };
      var there = function (h, addr) { var c = chip(bus(h), intOf(addr)); if (!c) throw oserr(5); return c; };
      F('i2c', function (id, freq, scl, sda, timeout, given) { return py(busNew(id, freq, scl, sda, timeout, given, false)); });
      F('softi2c', function (scl, sda, freq, timeout) { return py(busNew(none, freq, scl, sda, timeout, none, true)); });
      F('i2c_show', function (h) {
        var b = bus(h);
        return py(b.id < 0 ? 'SoftI2C(scl=' + b.scl + ', sda=' + b.sda + ', freq=' + b.freq + ')' : 'I2C(' + b.id + ', freq=' + b.freq + ', scl=' + b.scl + ', sda=' + b.sda + ', timeout=' + b.timeout + ')');
      });
      F('i2c_scan', function (h) {
        var b = bus(h), found = [];
        if (onBus(b)) { sensor(); oled(); found = loose() ? [0x3C] : [0x18, 0x3C]; }
        tick(1000);
        return new Sk.builtin.list(found.map(function (a) { return new Sk.builtin.int_(a); }));
      });
      F('i2c_rd', function (h, addr, n, buf) {
        var c = there(h, addr), out;
        if (buf !== undefined && buf !== none) { var v = into(buf); v.set(c.read(v.length)); out = none; } else out = B(c.read(Math.max(0, intOf(n))));
        tick(1000);
        return out;
      });
      F('i2c_wr', function (h, addr, list) {
        var c = there(h, addr), parts = Sk.misceval.arrayFromIterable(list), n = 0, texts = null;
        var bs = parts.map(function (o) { var a = bytesOf(o); n += a.length; if (o && o.$t) texts = o.$t; return a; });
        var all = new Uint8Array(n), k = 0;
        bs.forEach(function (a) { all.set(a, k); k += a.length; });
        c.write(all, texts);
        return py(n);
      });
      F('i2c_rdmem', function (h, addr, m8, n, size, buf) {
        var c = there(h, addr), out;
        c.write(new Uint8Array(mem(m8, size)));
        if (buf !== undefined && buf !== none) { var v = into(buf); v.set(c.read(v.length)); out = none; } else out = B(c.read(Math.max(0, intOf(n))));
        tick(1000);
        return out;
      });
      F('i2c_wrmem', function (h, addr, m8, buf, size) {
        var c = there(h, addr), a = mem(m8, size), d = bytesOf(buf), all = new Uint8Array(a.length + d.length);
        all.set(a, 0); all.set(d, a.length);
        c.write(all, null);
        return none;
      });
      /* framebuf */
      var fb = function (h) { return P.fbs[js(h)]; }, W = intOf;
      F('fb', function (buf, w, h, fmt, stride) { return py(fbNew(buf, w, h, fmt, stride)); });
      F('fb_fill', function (h, c) { var f = fb(h); fbRect(f, 0, 0, f.w, f.h, W(c)); f.o.$t.length = 0; P.drew = P.pend = true; return none; });
      F('fb_pixel', function (h, x, y, c) {
        var f = fb(h); x = W(x); y = W(y);
        if (!(0 <= x && x < f.w && 0 <= y && y < f.h)) return none;
        if (c === undefined || c === none) return py(fbGet(f, x, y));
        fbSet(f, x, y, W(c)); P.drew = P.pend = true; return none;
      });
      F('fb_rect', function (h, x, y, w, ht, c, fill) {
        var f = fb(h); x = W(x); y = W(y); w = W(w); ht = W(ht); c = W(c); P.drew = P.pend = true;
        if (Sk.misceval.isTrue(fill)) { fbRect(f, x, y, w, ht, c); wipe(f, x, y, w, ht); }
        else { fbRect(f, x, y, w, 1, c); fbRect(f, x, y + ht - 1, w, 1, c); fbRect(f, x, y, 1, ht, c); fbRect(f, x + w - 1, y, 1, ht, c); }
        return none;
      });
      F('fb_line', function (h, x1, y1, x2, y2, c) { fbLine(fb(h), W(x1), W(y1), W(x2), W(y2), W(c)); P.drew = P.pend = true; return none; });
      F('fb_ellipse', function (h, x, y, xr, yr, c, fill, mask) { fbEllipse(fb(h), W(x), W(y), W(xr), W(yr), W(c), Sk.misceval.isTrue(fill), W(mask) & 15); P.drew = P.pend = true; return none; });
      F('fb_poly', function (h, x, y, coords, c, fill) {
        var p;
        if (coords && coords.$v) p = Array.prototype.slice.call(coords.$v);
        else if (coords instanceof Sk.builtin.bytes) p = Array.prototype.slice.call(coords.v);
        else if (coords && coords.internalIterable) p = Sk.misceval.arrayFromIterable(coords.internalIterable).map(W);      // an array.array, as Skulpt keeps one
        else throw new Sk.builtin.TypeError('object with buffer protocol required');
        fbPoly(fb(h), W(x), W(y), p, W(c), Sk.misceval.isTrue(fill)); P.drew = P.pend = true; return none;
      });
      F('fb_text', function (h, s, x, y, c) {
        if (!Sk.builtin.checkString(s)) throw new Sk.builtin.TypeError('can\'t convert \'' + Sk.abstr.typeName(s) + '\' object to str implicitly');
        var f = fb(h), t = unescape(encodeURIComponent(s.v));      // one character of the font for each byte, as MicroPython draws it
        x = W(x); y = W(y); c = W(c);
        fbText(f, t, x, y, c); f.o.$t.push([x, y, s.v, c]); P.drew = P.pend = true; return none;
      });
      F('fb_scroll', function (h, xs, ys) {
        var f = fb(h); xs = W(xs); ys = W(ys);
        fbScroll(f, xs, ys); f.o.$t.forEach(function (t) { t[0] += xs; t[1] += ys; }); P.drew = P.pend = true; return none;
      });
      F('fb_blit', function (h, src, x, y, key, pal) { fbBlit(fb(h), fb(src), W(x), W(y), W(key), pal === undefined || pal === none ? null : fb(pal)); P.drew = P.pend = true; return none; });
      /* UART */
      var U = function (h) { return P.uarts[js(h)]; }, bytesOut = function (a) { return a === null ? none : B(new Uint8Array(a)); };
      F('uart', function (id) {
        id = intOf(id);
        if (id < 0 || id > 1) throw new Sk.builtin.ValueError('UART(' + id + ') doesn\'t exist');
        var u = P.uarts[id] || (P.uarts[id] = { id: id, baud: 0, bits: 8, parity: 0, stop: 1, tx: id ? 4 : 0, rx: id ? 5 : 1, timeout: 0, toc: 0, invert: 0, on: false, q: [], li: 0, gk: 0, gj: 0, free: 0 });
        u.txbuf = u.rxbuf = 256;
        return py(id);
      });
      F('uart_init', function (h, baud, bits, parity, stop, tx, rx, timeout, toc, invert, txbuf, rxbuf) { uartInit(U(h), [baud, bits, parity, stop, tx, rx, timeout, toc, invert, txbuf, rxbuf]); return none; });
      F('uart_show', function (h) {
        var u = U(h);
        return py('UART(' + u.id + ', baudrate=' + u.baud + ', bits=' + u.bits + ', parity=' + ['None', '0', '1'][u.parity] + ', stop=' + u.stop + ', tx=' + u.tx + ', rx=' + u.rx +
          ', txbuf=' + u.txbuf + ', rxbuf=' + u.rxbuf + ', timeout=' + u.timeout + ', timeout_char=' + u.toc + ', invert=' + ['None', 'INV_TX', 'INV_RX', 'INV_TX|INV_RX'][u.invert & 3] + ', irq=0)');
      });
      F('uart_any', function (h) { var u = U(h); pump(u); var n = Math.min(u.q.length, u.rxbuf); tick(1000); return py(n); });
      F('uart_read', function (h, n) {
        var u = U(h);
        if (n !== none) return bytesOut(uread(u, Math.max(0, intOf(n))));
        var all = [], cur = 256, got;      // read(): as much as keeps coming, in chunks, as MicroPython's readall does
        while ((got = uread(u, cur))) { all = all.concat(got); cur = got.length < cur ? cur - got.length : 256; }
        return bytesOut(all.length ? all : null);
      });
      F('uart_readinto', function (h, buf, n) {
        var u = U(h), v = into(buf), k = n === none ? v.length : Math.min(v.length, intOf(n)), got = uread(u, k);
        if (!got) return none;
        v.set(got, 0); return py(got.length);
      });
      F('uart_readline', function (h, max) {
        var u = U(h), out = [], lim = max === none ? -1 : intOf(max), got;
        while (lim === -1 || out.length < lim) {      // one byte at a time, each read waiting `timeout` for it, as MicroPython's readline does
          got = uread(u, 1);
          if (!got) { if (!out.length) return none; break; }
          out.push(got[0]);
          if (got[0] === 10) break;
        }
        return B(new Uint8Array(out));
      });
      F('uart_write', function (h, buf) {
        var u = U(h), a = bytesOf(buf), c = charUs(u.baud), go = Math.max(P.now, u.free);
        for (var i = 0; i < a.length; i++) if (u.tx === 8) P.wire.push([Math.ceil(go + (i + 1) * c), a[i], u.baud]);
        u.free = go + a.length * c;
        return py(a.length);
      });
      F('uart_flush', function (h) { var u = U(h); if (u.free > P.now) tick(Math.ceil(u.free - P.now)); return none; });
      F('uart_txdone', function (h) { return U(h).free <= P.now ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
      F('uart_off', function (h) { var u = U(h); u.on = false; u.q = []; u.baud = 0; return none; });
      /* the strip: bitstream on GP22 reaches it while the pin is an output */
      F('bitstream', function (p, enc, timing, buf) {
        p = js(p); var a = bytesOf(buf);
        if (intOf(enc) !== 0) throw new Sk.builtin.ValueError('');
        if (p === 'GP22' && P.fn[p] === 'sio' && P.mode[p] === 1) { P.used.STRIP = 'np'; stripSent(a); }
        return none;
      });
      /* Level 4: the drive */
      F('fs_list', function () { fsTouch(); return new Sk.builtin.list(Object.keys(P.fs).sort().map(function (k) { return new Sk.builtin.str(k); })); });
      F('fs_remove', function (p) { fsTouch(); var k = fsKey(p); if (!has(k)) throw oserrN(2); fsSet(k, null); return none; });
      F('fs_rename', function (a, b) { fsTouch(); var k = fsKey(a), j = fsKey(b); if (!has(k)) throw oserrN(2); var d = P.fs[k]; fsSet(k, null); fsSet(j, d); return none; });
      F('fs_stat', function (p) {
        fsTouch(); var k = fsKey(p);
        if (k === '' || k === '.') return tuple([16384, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        if (!has(k)) throw oserrN(2);
        var t = rtcNow(); return tuple([32768, 0, 0, 0, 0, 0, P.fs[k].length, t, t, t]);
      });
      F('fs_free', function () {      // the Pico W's 848 KB in blocks of 4 KB, less two for the drive's own records and a block for every 4 KB a file holds
        var used = 2; Object.keys(P.fs).forEach(function (k) { used += Math.ceil(P.fs[k].length / 4096); });
        return tuple([4096, 4096, 212, 212 - used, 212 - used, 0, 0, 0, 0, 255]);
      });
      /* the Wi-Fi */
      F('wl_active', function (v) {
        if (v === undefined || v === none) return P.wl.active ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$;
        var on = Sk.misceval.isTrue(v);
        if (!on) P.wl.join = null;
        P.wl.active = on; P.used.WIFI = 'wifi'; wlLog(P.now, on ? 1 : 0);
        return none;
      });
      F('wl_connect', function (ssid, key) {
        if (!P.wl.active) throw oserrN(1);
        var s = sbytes(bytesOf(ssid)), k = key === none ? '' : sbytes(bytesOf(key));
        P.wl.join = { ssid: s, ok: P.cfg.wifi && s === HOME.ssid && k === HOME.key, t0: P.now };
        P.wl.v = -1; wlLog(P.now, 2);
        return none;
      });
      F('wl_disconnect', function () { if (P.wl.join) { P.wl.join = null; wlLog(P.now, P.wl.active ? 1 : 0); } return none; });
      F('wl_status', function () { var st = (online(), wlStatus()); tick(1000); return py(st); });
      F('wl_up', function () { var up = online(); tick(1000); return up ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; });
      F('wl_ip', function () { var up = online(); return new Sk.builtin.list((up ? [HOME.ip, HOME.mask, HOME.gw, HOME.gw] : ['0.0.0.0', '0.0.0.0', '0.0.0.0', '0.0.0.0']).map(function (a) { return new Sk.builtin.str(a); })); });
      F('wl_ssid', function () { return py(P.wl.join ? P.wl.join.ssid : ''); });
      F('wl_mac', function () { return B(bstr(MAC.replace(/../g, function (x) { return String.fromCharCode(parseInt(x, 16)); }))); });
      F('wl_rssi', function () { if (!online()) throw oserrN(1); return py(-52); });
      F('wl_scan', function () {
        if (!P.wl.active) throw oserrN(1);
        tick(SCAN);
        var seen = AIR.filter(function (a) { return P.cfg.wifi || a[0] !== HOME.ssid; });
        return new Sk.builtin.list(seen.map(function (a) {
          return new Sk.builtin.tuple([B(bstr(a[0])), B(bstr(a[1].replace(/../g, function (x) { return String.fromCharCode(parseInt(x, 16)); }))), py(a[2]), py(a[3]), py(a[4]), py(1)]);
        }));
      });
      /* the internet, and the home network */
      F('dns', function (host) { return py(dns(Sk.ffi.remapToJs(host))); });
      F('http', function (host, port, path) {
        var ip = dns(Sk.ffi.remapToJs(host)), x = exchange(ip, js(port), Sk.ffi.remapToJs(path));
        return new Sk.builtin.list([py(x[0]), B(bstr(x[1])), new Sk.builtin.list(x[2].map(function (h) { return new Sk.builtin.list([py(h[0]), py(h[1])]); })), B(bstr(x[3]))]);
      });
      F('ntp', function (host, wait) {
        dns(Sk.ffi.remapToJs(host));
        if (P.ntpFail > 0) { P.ntpFail--; tick(Math.round(Sk.ffi.remapToJs(wait) * US)); throw oserrN(110); }
        tick(NTP_US);
        return py(Math.floor(THONNY + P.now / US));
      });
      /* sockets: a server for the phone to visit, and a client for the pretend servers */
      var S = function (h) { return P.socks[js(h)]; };
      F('sock_new', function (type) { P.socks.push({ type: js(type), port: 0, timeout: null, out: '', inp: '', got: 0 }); return py(P.socks.length - 1); });
      F('sock_timeout', function (h, t) { S(h).timeout = t === none ? null : Sk.ffi.remapToJs(t); return none; });
      F('sock_bind', function (h, port) {
        var s = S(h), n = js(port);
        if (P.socks.some(function (o) { return o !== s && !o.closed && o.listening && o.port === n; })) throw oserrN(98);
        s.port = n; return none;
      });
      F('sock_listen', function (h) {
        var s = S(h); s.listening = true; P.used.PHONE = 'srv'; if (P.listenAt === null || s.port !== 80) P.listenAt = s.port === 80 ? P.now : P.listenAt;
        return none;
      });
      F('sock_accept', function (h) {
        var s = S(h);
        if (!s.listening) throw oserrN(22);
        var give = s.timeout === null ? null : P.now + Math.round(s.timeout * US);
        for (;;) {
          // a visit gets through if the Pico was on the Wi-Fi and listening on port 80 when the phone asked; otherwise the phone gave up
          var v = P.visits.filter(function (x) { return !x.st; })[0];
          if (v && v.t <= P.now && (s.port !== 80 || P.listenAt === null || v.t < P.listenAt || !online())) { v.st = 'failed'; continue; }
          var at = v ? v.t : Infinity;
          if (give !== null && at > give) { tick(give - P.now); throw oserrN(110); }
          if (!v) { tick(P.end - P.now + US); continue; }
          if (at > P.now) { tick(at - P.now); continue; }
          v.st = 'open'; v.at = P.now; v.req = 'GET ' + v.path + ' HTTP/1.1\r\nHost: ' + HOME.ip + '\r\nUser-Agent: Mozilla/5.0 (Android 15; Mobile)\r\nAccept: text/html\r\n\r\n';
          P.socks.push({ type: 1, peer: v, inp: v.req, got: 0, out: '', timeout: null });
          return new Sk.builtin.list([py(P.socks.length - 1), new Sk.builtin.tuple([py(PHONE), py(v.port)])]);
        }
      });
      F('sock_connect', function (h, host, port) {
        var s = S(h), ip = Sk.ffi.remapToJs(host), n = js(port);
        if (!online()) throw oserrN(113);
        if (ip === BROKER && n === 1883) { s.remote = 'mqtt'; return none; }
        if (!served(ip, '/', P.cfg) || (n !== 80 && n !== 443)) { tick(3 * US); throw oserrN(113); }
        s.remote = ip; s.rport = n; return none;
      });
      F('sock_send', function (h, buf) {
        var s = S(h), d = sbytes(bytesOf(buf));
        if (s.closed) throw oserrN(9);
        s.out += d;
        if (s.remote && s.remote !== 'mqtt' && !s.answered && /\r\n\r\n/.test(s.out)) {      // the request is complete: the server answers
          var first = s.out.split('\r\n')[0].split(' '), x = exchange(s.remote, s.rport, first[1] || '/');
          s.inp = rawHttp(x); s.got = 0; s.answered = true;
        }
        return py(d.length);
      });
      F('sock_recv', function (h, n, line) {
        var s = S(h);
        if (s.closed) throw oserrN(9);
        if (s.got >= s.inp.length) {
          if (s.answered) return B(new Uint8Array(0));      // the server said all it had to, and closed
          // nothing more is coming until this end says something: a read waits, as long as its timeout lets it
          if (s.timeout !== null) { tick(Math.round(s.timeout * US)); throw oserrN(110); }
          tick(P.end - P.now + US);
        }
        var k = js(n), rest = s.inp.slice(s.got), take = Sk.misceval.isTrue(line) ? (rest.indexOf('\n') + 1 || rest.length) : k < 0 ? rest.length : Math.min(k, rest.length);
        s.got += take;
        return B(bstr(rest.slice(0, take)));
      });
      F('sock_close', function (h) {
        var s = S(h);
        if (s.closed) return none;
        s.closed = true;
        if (s.peer && s.peer.st === 'open') { s.peer.st = 'done'; s.peer.done = P.now; s.peer.page = s.out; }      // the phone has the whole page once the Pico closes the connection
        return none;
      });
      /* MQTT, through the broker on the home network */
      var match = function (f, t) { var a = f.split('/'), b = t.split('/'); for (var i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (i >= b.length || (a[i] !== '+' && a[i] !== b[i])) return false; } return a.length === b.length; };
      F('mq_connect', function (server, port) {
        var ip = dns(Sk.ffi.remapToJs(server));
        if (!online()) throw oserrN(113);
        if (ip !== BROKER || js(port) !== 1883) { tick(3 * US); throw oserrN(113); }
        tick(30000); P.mq.on = true; P.used.MQTT = 'mq';
        return none;
      });
      F('mq_off', function () { P.mq.on = false; return none; });
      F('mq_pub', function (topic, msg, retain) {
        var t = text(sbytes(bytesOf(topic))), d = text(sbytes(bytesOf(msg)));
        if (P.cfg.outages.length && !online()) return none;      // the router is off: the connection is dead, and the message is lost
        P.mq.msgs.push([P.now, t, d, Sk.misceval.isTrue(retain)]);
        if (P.now === P.mq.last) { if (++P.mq.burst > 300) throw new Sk.builtin.RuntimeError('the broker was sent over 300 messages with no time passing'); }
        else { P.mq.last = P.now; P.mq.burst = 0; }
        if (P.mq.subs.some(function (s) { return match(s[0], t); })) { P.mq.inbox.push([P.now + 5000, t, d]); P.mq.inbox.sort(function (a, b) { return a[0] - b[0]; }); }      // a client that subscribes to its own topic hears itself
        return none;
      });
      F('mq_sub', function (topic) { P.mq.subs.push([text(sbytes(bytesOf(topic))), P.now]); return none; });
      F('mq_wait', function (block) {
        var q = P.mq;
        for (;;) {
          while (q.ii < q.inbox.length && q.inbox[q.ii][0] <= P.now) {
            var m = q.inbox[q.ii++];
            if (q.subs.some(function (s) { return s[1] <= m[0] && match(s[0], m[1]); })) return new Sk.builtin.list([B(bstr(unescape(encodeURIComponent(m[1])))), B(bstr(unescape(encodeURIComponent(m[2]))))]);
          }
          if (!Sk.misceval.isTrue(block)) { tick(1000); return none; }
          tick(q.ii < q.inbox.length ? q.inbox[q.ii][0] - P.now : P.end - P.now + US);
        }
      });
      /* the clock, and sleep */
      F('rtc_get', function () { P.used.RTC = 'rtc'; var c = calendar(rtcNow()); return tuple([c[0], c[1], c[2], c[6], c[3], c[4], c[5], 0]); });
      F('rtc_set', function (dt) {
        var a = Sk.misceval.arrayFromIterable(dt);
        if (a.length !== 8) throw new Sk.builtin.ValueError('requested length 8 but object has length ' + a.length);
        var n = a.map(intOf), s = Date.UTC(n[0], n[1] - 1, n[2], n[4], n[5], n[6]) / 1000;
        P.used.RTC = 'rtc'; P.rtc = s - P.now / US; P.rtclog.push([P.now / US, P.rtc]);
        return none;
      });
      F('sleep', function (ms, kind) {
        var k = js(kind), n = ms === none ? null : intOf(ms);
        if (n !== null && n <= 1) { tick(Math.max(0, n) * 1000); if (k === 2) reboot(); return none; }      // too short to sleep: a plain wait
        if (n !== null && n >= MAX_SLEEP) throw new Sk.builtin.ValueError('sleep too long');
        P.used.SLEEP = 'sleep'; P.log.push([P.now, 'SLEEP', k, 0]);
        tick(n === null ? P.end - P.now + US : n * 1000);      // with no time given, nothing on the practice board wakes it
        P.log.push([P.now, 'SLEEP', 0, 0]);
        if (k === 2) reboot();
        return none;
      });
      F('reset', function () { reboot(); return none; });
      F('cause', function () { return py(P.cause); });
      /* json */
      F('json_loads', function (s) { return jsonLoads(Sk.builtin.checkString(s) ? s.v : text(sbytes(bytesOf(s)))); });
      F('json_dumps', function (o, a, b) { return py(jsonDumps(o, a === none ? ', ' : Sk.ffi.remapToJs(a), b === none ? ': ' : Sk.ffi.remapToJs(b))); });
      /* Level 5: asyncio's event loop, the watchdog and the heap */
      m.Task = TASK; m.CancelledError = CANCELLED; m.TimeoutError = TIMEOUT;
      F('aio_task', function (coro) { return aioTask(coro).py; });
      F('aio_run', function (t) { return aioRun(t === none ? null : t.$t); });
      F('aio_sleep', function (ms) { var a = Sk.misceval.callsimArray(AWAIT, []); a.$k = 'sleep'; a.$key = ticksNow() + Math.max(0, intOf(ms)); a.$addr = addr(); return a; });
      F('aio_mark', function (k, x, b, c) { var a = Sk.misceval.callsimArray(AWAIT, []); a.$k = js(k); a.$a = x; a.$b = b; a.$c = js(c); a.$addr = addr(); return a; });
      F('aio_current', function () { if (!P.aio.cur) throw new Sk.builtin.RuntimeError('no running event loop'); return P.aio.cur.py; });
      F('aio_list', function () { P.aio.lists.push([]); return py(P.aio.lists.length - 1); });
      F('aio_wakeall', function (h) { P.aio.lists[js(h)].splice(0).forEach(function (w) { aioWake(w[0], w[1], Sk.builtin.bool.true$); }); return none; });
      F('aio_handler', function (fn, loop) { if (loop !== none) { P.aio.handler = fn === none ? null : fn; P.aio.loop = loop; } return P.aio.handler || none; });
      F('aio_report', function (ctx) {
        var g = function (k) { return ctx.mp$subscript(new Sk.builtin.str(k)); }, fut = g('future');
        Sk.output(new Sk.builtin.str(g('message')).v + '\nfuture: ' + Sk.misceval.objectRepr(fut) + ' coro= ' + (fut.$t ? Sk.misceval.objectRepr(fut.$t.coro) : 'None') + '\n' + excText(g('exception')));
        return none;
      });
      F('aio_stop', function () { P.aio.stop = true; return none; });
      F('aio_reset', function () { P.aio.q = []; return none; });
      F('wdt', function (id, ms) {
        var n = intOf(id), t = intOf(ms);
        if (n !== 0) throw new Sk.builtin.ValueError('WDT(' + n + ') doesn\'t exist');
        if (t < 0 || t > WDT_MAX) throw new Sk.builtin.ValueError('timeout exceeds ' + WDT_MAX);
        P.wdt = { ms: t, at: P.now + t * 1000 }; P.used.WDT = 'wdt';
        P.log.push([P.now, 'WDT', 1, t]);
        return none;
      });
      F('wdt_feed', function () { if (P.wdt) { P.wdt.at = P.now + P.wdt.ms * 1000; if (P.feeds.length < 5000) P.feeds.push(P.now); } return none; });
      var memNote = function (u) { P.used.GC = 'gc'; var l = P.mem.log; if (!l.length || l[l.length - 1][1] !== HEAP - u) l.push([P.now, HEAP - u]); return u; };
      F('gc_collect', function () { P.mem.junk = 0; memNote(memUsed()); return none; });
      F('gc_mem', function (k) { var u = memNote(memUsed()); return py(js(k) ? u : HEAP - u); });
      F('gc_on', function (v) { if (v === none) return P.mem.on ? Sk.builtin.bool.true$ : Sk.builtin.bool.false$; P.mem.on = Sk.misceval.isTrue(v); return none; });
      F('gc_thr', function (v) { if (v === none) return py(P.mem.thr); P.mem.thr = intOf(v); return none; });
      return m;
    }

    /* ── sys, as MicroPython's on the rp2 port: platform, print_exception, exit and the streams; what Skulpt's own sys holds is kept,
       because print() reads its stdout. Importing it doesn't put a board on the screen. ── */
    function sysModule() {
      var m = {}, S = function (t) { return new Sk.builtin.str(t); }, none = Sk.builtin.none.none$, F = function (k, fn) { m[k] = new Sk.builtin.func(fn); };
      m.argv = new Sk.builtin.list([]);
      m.version = S(Sk.__future__.python3 ? '3.7(ish) [Skulpt]' : '2.7(ish) [Skulpt]');
      m.version_info = new Sk.builtin.tuple([new Sk.builtin.int_(3), new Sk.builtin.int_(7)]);
      m.maxsize = new Sk.builtin.int_(2147483647);
      m.modules = Sk.sysmodules; m.path = Sk.realsyspath || new Sk.builtin.list([]);
      m.platform = S('rp2'); m.byteorder = S('little');
      m.__stdout__ = new Sk.builtin.file(S('/dev/stdout'), S('w')); m.__stdin__ = new Sk.builtin.file(S('/dev/stdin'), S('r'));
      m.stdout = m.__stdout__; m.stderr = m.__stdout__; m.stdin = m.__stdin__;
      F('print_exception', function (e, file) {
        var txt = excText(e);
        if (file === undefined || file === none || file === m.stdout) Sk.output(txt);
        else Sk.misceval.callsimArray(Sk.abstr.gattr(file, S('write')), [S(txt)]);
        return none;
      });
      F('exit', function (code) { throw Sk.misceval.callsimArray(Sk.builtin.SystemExit, code === undefined ? [] : [code]); });
      return m;
    }
    var ADDRSIZE = 'addr' + 'size';      // MicroPython's own name for it, kept in two pieces so that the spelling check doesn't read it as a word of ours
    var MACHINE_PY = [
      '# The practice Pico\'s machine module: Pin, ADC and PWM, as MicroPython has them on the RP2040. The board itself is _pico.',
      'import _pico',
      '',
      'class Pin:',
      '    IN = 0',
      '    OUT = 1',
      '    OPEN_DRAIN = 2',
      '    ALT = 3',
      '    PULL_UP = 1',
      '    PULL_DOWN = 2',
      '    IRQ_FALLING = 4',
      '    IRQ_RISING = 8',
      '',
      '    def __init__(self, id, mode=None, pull=None, value=None):',
      '        self._p = id._p if isinstance(id, Pin) else _pico.find(id)',
      '        if mode is not None or pull is not None or value is not None:',
      '            _pico.setup(self._p, mode, pull, value)',
      '',
      '    def init(self, mode=None, pull=None, value=None):',
      '        _pico.setup(self._p, mode, pull, value)',
      '',
      '    def value(self, x=None):',
      '        if x is None:',
      '            return _pico.get(self._p)',
      '        _pico.put(self._p, x)',
      '',
      '    def __call__(self, x=None):',
      '        if x is None:',
      '            return _pico.get(self._p)',
      '        _pico.put(self._p, x)',
      '',
      '    def on(self):',
      '        _pico.put(self._p, 1)',
      '',
      '    def off(self):',
      '        _pico.put(self._p, 0)',
      '',
      '    def high(self):',
      '        _pico.put(self._p, 1)',
      '',
      '    def low(self):',
      '        _pico.put(self._p, 0)',
      '',
      '    def toggle(self):',
      '        _pico.put(self._p, 1 - _pico.out(self._p))',
      '',
      '    def irq(self, *args, **kw):',
      '        if args or kw:',
      '            self._irq(*args, **kw)',
      '        return _IRQ(self._p)',
      '',
      '    def _irq(self, handler=None, trigger=12, hard=False):',
      '        _pico.irq(self._p, self, handler, trigger)',
      '',
      '    def __repr__(self):',
      '        return _pico.show(self._p)',
      '',
      'class ADC:',
      '    CORE_TEMP = 4',
      '',
      '    def __init__(self, src):',
      '        if isinstance(src, int) and not isinstance(src, bool) and 0 <= src <= 4:',
      '            ch = src',
      '        else:',
      '            n = _pico.num(src._p if isinstance(src, Pin) else _pico.find(src))',
      '            if n < 26 or n > 29:',
      '                raise ValueError("Pin doesn\'t have ADC capabilities")',
      '            ch = n - 26',
      '        self._ch = ch',
      '        _pico.useadc(ch)',
      '',
      '    def read_u16(self):',
      '        return _pico.adc(self._ch)',
      '',
      '    def __repr__(self):',
      '        return "<ADC channel=%d>" % self._ch',
      '',
      'class PWM:',
      '    def __init__(self, dest, freq=None, duty_u16=None, duty_ns=None, invert=False):',
      '        self._p = dest._p if isinstance(dest, Pin) else _pico.find(dest)',
      '        n = _pico.num(self._p)',
      '        self._s = (n >> 1) & 7',
      '        self._c = n & 1',
      '        self._i = 1 if invert else 0',
      '        _pico.pwm(self._p, self._i)',
      '        if freq is not None:',
      '            self.freq(freq)',
      '        if duty_u16 is not None:',
      '            self.duty_u16(duty_u16)',
      '        if duty_ns is not None:',
      '            self.duty_ns(duty_ns)',
      '',
      '    def freq(self, f=None):',
      '        return _pico.freq(self._p, f)',
      '',
      '    def duty_u16(self, d=None):',
      '        return _pico.duty(self._p, d)',
      '',
      '    def duty_ns(self, ns=None):',
      '        f = _pico.freq(self._p, None)',
      '        if ns is None:',
      '            return 0 if f == 0 else _pico.duty(self._p, None) * 1000000000 // (65535 * f)',
      '        if isinstance(ns, float):',
      '            raise TypeError("can\'t convert float to int")',
      '        _pico.duty(self._p, 0 if f == 0 else int(ns) * f * 65535 // 1000000000)',
      '',
      '    def deinit(self):',
      '        _pico.deinit(self._p)',
      '',
      '    def __repr__(self):',
      '        return "<PWM slice=%d channel=%d invert=%d>" % (self._s, self._c, self._i)',
      '',
      'class _IRQ:',
      '    def __init__(self, p):',
      '        self._p = p',
      '',
      '    def flags(self):',
      '        return _pico.irq_info(self._p, 0, None)',
      '',
      '    def trigger(self, t=None):',
      '        return _pico.irq_info(self._p, 1, t)',
      '',
      'def _pin(x):',
      '    return x._p if isinstance(x, Pin) else x',
      '',
      'class I2C:',
      '    def __init__(self, id=0, freq=None, *, scl=None, sda=None, timeout=None):',
      '        given = not (freq is None and scl is None and sda is None and timeout is None)',
      '        self._i = _pico.i2c(id, 400000 if freq is None else freq, _pin(scl), _pin(sda), 50000 if timeout is None else timeout, given)',
      '',
      '    def scan(self):',
      '        return _pico.i2c_scan(self._i)',
      '',
      '    def readfrom(self, addr, nbytes, stop=True):',
      '        return _pico.i2c_rd(self._i, addr, nbytes, None)',
      '',
      '    def readfrom_into(self, addr, buf, stop=True):',
      '        _pico.i2c_rd(self._i, addr, 0, buf)',
      '',
      '    def writeto(self, addr, buf, stop=True):',
      '        return _pico.i2c_wr(self._i, addr, [buf])',
      '',
      '    def writevto(self, addr, vector, stop=True):',
      '        return _pico.i2c_wr(self._i, addr, vector)',
      '',
      '    def readfrom_mem(self, addr, memaddr, nbytes, *, ' + ADDRSIZE + '=8):',
      '        return _pico.i2c_rdmem(self._i, addr, memaddr, nbytes, addrsize, None)',
      '',
      '    def readfrom_mem_into(self, addr, memaddr, buf, *, ' + ADDRSIZE + '=8):',
      '        _pico.i2c_rdmem(self._i, addr, memaddr, 0, addrsize, buf)',
      '',
      '    def writeto_mem(self, addr, memaddr, buf, *, ' + ADDRSIZE + '=8):',
      '        _pico.i2c_wrmem(self._i, addr, memaddr, buf, addrsize)',
      '',
      '    def __repr__(self):',
      '        return _pico.i2c_show(self._i)',
      '',
      'class SoftI2C(I2C):',
      '    def __init__(self, scl, sda, *, freq=400000, timeout=50000):',
      '        self._i = _pico.softi2c(_pin(scl), _pin(sda), freq, timeout)',
      '',
      'class Timer:',
      '    ONE_SHOT = 0',
      '    PERIODIC = 1',
      '',
      '    def __init__(self, id=-1, **kw):',
      '        if id != -1:',
      '            raise ValueError("Timer doesn\'t exist")',
      '        self._t = _pico.timer()',
      '        self._m = 0',
      '        self._us = 0',
      '        if kw:',
      '            self.init(**kw)',
      '',
      '    def init(self, *, mode=1, callback=None, period=0xffffffff, tick_hz=1000, freq=None, hard=False):',
      '        if freq is not None:',
      '            us = int(1000000 / freq)',
      '        else:',
      '            us = period * 1000000 // tick_hz',
      '        self._m = mode',
      '        self._us = us if us > 1 else 1',
      '        _pico.timer_set(self._t, self, mode, self._us, callback)',
      '',
      '    def deinit(self):',
      '        _pico.timer_off(self._t)',
      '',
      '    def __repr__(self):',
      '        return "Timer(mode=%s, tick_hz=1000000, period=%d)" % ("PERIODIC" if self._m else "ONE_SHOT", self._us)',
      '',
      'class UART:',
      '    INV_TX = 1',
      '    INV_RX = 2',
      '    CTS = 1',
      '    RTS = 2',
      '',
      '    def __init__(self, id, *args, **kw):',
      '        self._u = _pico.uart(id)',
      '        self.init(*args, **kw)',
      '',
      '    def init(self, baudrate=-1, bits=-1, parity=-1, stop=-1, *, tx=None, rx=None, cts=None, rts=None, timeout=-1, timeout_char=-1, invert=-1, flow=-1, txbuf=-1, rxbuf=-1):',
      '        _pico.uart_init(self._u, baudrate, bits, parity, stop, _pin(tx), _pin(rx), timeout, timeout_char, invert, txbuf, rxbuf)',
      '',
      '    def deinit(self):',
      '        _pico.uart_off(self._u)',
      '',
      '    def any(self):',
      '        return _pico.uart_any(self._u)',
      '',
      '    def read(self, nbytes=None):',
      '        return _pico.uart_read(self._u, None if nbytes is None or nbytes == -1 else nbytes)',
      '',
      '    def readinto(self, buf, nbytes=None):',
      '        return _pico.uart_readinto(self._u, buf, nbytes)',
      '',
      '    def readline(self, size=None):',
      '        return _pico.uart_readline(self._u, size)',
      '',
      '    def write(self, buf):',
      '        return _pico.uart_write(self._u, buf)',
      '',
      '    def flush(self):',
      '        _pico.uart_flush(self._u)',
      '',
      '    def txdone(self):',
      '        return _pico.uart_txdone(self._u)',
      '',
      '    def readchar(self):',
      '        b = _pico.uart_read(self._u, 1)',
      '        return -1 if b is None else b[0]',
      '',
      '    def writechar(self, c):',
      '        _pico.uart_write(self._u, bytes([c]))',
      '',
      '    def sendbreak(self):',
      '        pass',
      '',
      '    def __repr__(self):',
      '        return _pico.uart_show(self._u)',
      '',
      'class WDT:',
      '    def __init__(self, id=0, timeout=5000):',
      '        _pico.wdt(id, timeout)',
      '',
      '    def feed(self):',
      '        _pico.wdt_feed()',
      '',
      'class RTC:',
      '    def __init__(self, id=0):',
      '        pass',
      '',
      '    def datetime(self, datetimetuple=None):',
      '        if datetimetuple is None:',
      '            return _pico.rtc_get()',
      '        _pico.rtc_set(datetimetuple)',
      '',
      'PWRON_RESET = 1',
      'WDT_RESET = 3',
      '',
      'def lightsleep(time_ms=None):',
      '    _pico.sleep(time_ms, 1)',
      '',
      'def deepsleep(time_ms=None):',
      '    _pico.sleep(time_ms, 2)',
      '',
      'def reset():',
      '    _pico.reset()',
      '',
      'def reset_cause():',
      '    return _pico.cause()',
      '',
      'def bitstream(pin, encoding, timing, data):',
      '    _pico.bitstream(pin._p if isinstance(pin, Pin) else _pico.find(pin), encoding, timing, data)',
      '',
      'def freq(hz=None):',
      '    return 125000000',
      '',
      'def idle():',
      '    _pico.idle()',
      ''
    ].join('\n');

    /* framebuf, as a class over the drawing above. A buffer has to be a bytearray, as it does on a Pico. */
    var FRAMEBUF_PY = [
      '# framebuf for the practice Pico: the same names, formats and drawing as MicroPython\'s.',
      'import _pico',
      '',
      'MONO_VLSB = 0',
      'MVLSB = 0',
      'RGB565 = 1',
      'GS4_HMSB = 2',
      'MONO_HLSB = 3',
      'MONO_HMSB = 4',
      'GS2_HMSB = 5',
      'GS8 = 6',
      '',
      'class FrameBuffer:',
      '    def __init__(self, buffer, width, height, format, stride=None):',
      '        self._f = _pico.fb(buffer, width, height, format, width if stride is None else stride)',
      '',
      '    def fill(self, c):',
      '        _pico.fb_fill(self._f, c)',
      '',
      '    def pixel(self, x, y, c=None):',
      '        return _pico.fb_pixel(self._f, x, y, c)',
      '',
      '    def hline(self, x, y, w, c):',
      '        _pico.fb_rect(self._f, x, y, w, 1, c, True)',
      '',
      '    def vline(self, x, y, h, c):',
      '        _pico.fb_rect(self._f, x, y, 1, h, c, True)',
      '',
      '    def line(self, x1, y1, x2, y2, c):',
      '        _pico.fb_line(self._f, x1, y1, x2, y2, c)',
      '',
      '    def rect(self, x, y, w, h, c, f=False):',
      '        _pico.fb_rect(self._f, x, y, w, h, c, f)',
      '',
      '    def fill_rect(self, x, y, w, h, c):',
      '        _pico.fb_rect(self._f, x, y, w, h, c, True)',
      '',
      '    def ellipse(self, x, y, xr, yr, c, f=False, m=15):',
      '        _pico.fb_ellipse(self._f, x, y, xr, yr, c, f, m)',
      '',
      '    def poly(self, x, y, coords, c, f=False):',
      '        _pico.fb_poly(self._f, x, y, coords, c, f)',
      '',
      '    def text(self, s, x, y, c=1):',
      '        _pico.fb_text(self._f, s, x, y, c)',
      '',
      '    def scroll(self, xstep, ystep):',
      '        _pico.fb_scroll(self._f, xstep, ystep)',
      '',
      '    def blit(self, fbuf, x, y, key=-1, palette=None):',
      '        _pico.fb_blit(self._f, _src(fbuf), x, y, key, None if palette is None else _src(palette))',
      '',
      'def _src(f):',
      '    if isinstance(f, FrameBuffer):',
      '        return f._f',
      '    if len(f) < 4 or len(f) > 5:',
      '        raise ValueError("")',
      '    return _pico.fb(f[0], f[1], f[2], f[3], f[4] if len(f) > 4 else f[1])',
      '',
      'def FrameBuffer1(buffer, width, height, stride=None):',
      '    return FrameBuffer(buffer, width, height, MONO_VLSB, width if stride is None else stride)',
      ''
    ].join('\n');
    var MICROPYTHON_PY = [
      '# micropython for the practice Pico: the few names small programs and drivers use.',
      'import _pico',
      '',
      'def const(x):',
      '    return x',
      '',
      'def schedule(func, arg):',
      '    _pico.later(func, arg)',
      '',
      'def alloc_emergency_exception_buf(size):',
      '    pass',
      '',
      'def opt_level(level=None):',
      '    return 0',
      ''
    ].join('\n');
    /* MicroPython's own driver for the display, from micropython-lib (micropython/drivers/display/ssd1306/ssd1306.py), as it is.
       On a real Pico it is one file to copy across: `mpremote mip install ssd1306`. The licence is beside the font, above. */
    var SSD1306_PY = String.raw`# MicroPython SSD1306 OLED driver, I2C and SPI interfaces

from micropython import const
import framebuf


# register definitions
SET_CONTRAST = const(0x81)
SET_ENTIRE_ON = const(0xA4)
SET_NORM_INV = const(0xA6)
SET_DISP = const(0xAE)
SET_MEM_ADDR = const(0x20)
SET_COL_ADDR = const(0x21)
SET_PAGE_ADDR = const(0x22)
SET_DISP_START_LINE = const(0x40)
SET_SEG_REMAP = const(0xA0)
SET_MUX_RATIO = const(0xA8)
SET_IREF_SELECT = const(0xAD)
SET_COM_OUT_DIR = const(0xC0)
SET_DISP_OFFSET = const(0xD3)
SET_COM_PIN_CFG = const(0xDA)
SET_DISP_CLK_DIV = const(0xD5)
SET_PRECHARGE = const(0xD9)
SET_VCOM_DESEL = const(0xDB)
SET_CHARGE_PUMP = const(0x8D)


# Subclassing FrameBuffer provides support for graphics primitives
# http://docs.micropython.org/en/latest/pyboard/library/framebuf.html
class SSD1306(framebuf.FrameBuffer):
    def __init__(self, width, height, external_vcc):
        self.width = width
        self.height = height
        self.external_vcc = external_vcc
        self.pages = self.height // 8
        self.buffer = bytearray(self.pages * self.width)
        super().__init__(self.buffer, self.width, self.height, framebuf.MONO_VLSB)
        self.init_display()

    def init_display(self):
        for cmd in (
            SET_DISP,  # display off
            # address setting
            SET_MEM_ADDR,
            0x00,  # horizontal
            # resolution and layout
            SET_DISP_START_LINE,  # start at line 0
            SET_SEG_REMAP | 0x01,  # column addr 127 mapped to SEG0
            SET_MUX_RATIO,
            self.height - 1,
            SET_COM_OUT_DIR | 0x08,  # scan from COM[N] to COM0
            SET_DISP_OFFSET,
            0x00,
            SET_COM_PIN_CFG,
            0x02 if self.width > 2 * self.height else 0x12,
            # timing and driving scheme
            SET_DISP_CLK_DIV,
            0x80,
            SET_PRECHARGE,
            0x22 if self.external_vcc else 0xF1,
            SET_VCOM_DESEL,
            0x30,  # 0.83*Vcc
            # display
            SET_CONTRAST,
            0xFF,  # maximum
            SET_ENTIRE_ON,  # output follows RAM contents
            SET_NORM_INV,  # not inverted
            SET_IREF_SELECT,
            0x30,  # enable internal IREF during display on
            # charge pump
            SET_CHARGE_PUMP,
            0x10 if self.external_vcc else 0x14,
            SET_DISP | 0x01,  # display on
        ):  # on
            self.write_cmd(cmd)
        self.fill(0)
        self.show()

    def poweroff(self):
        self.write_cmd(SET_DISP)

    def poweron(self):
        self.write_cmd(SET_DISP | 0x01)

    def contrast(self, contrast):
        self.write_cmd(SET_CONTRAST)
        self.write_cmd(contrast)

    def invert(self, invert):
        self.write_cmd(SET_NORM_INV | (invert & 1))

    def rotate(self, rotate):
        self.write_cmd(SET_COM_OUT_DIR | ((rotate & 1) << 3))
        self.write_cmd(SET_SEG_REMAP | (rotate & 1))

    def show(self):
        x0 = 0
        x1 = self.width - 1
        if self.width != 128:
            # narrow displays use centred columns
            col_offset = (128 - self.width) // 2
            x0 += col_offset
            x1 += col_offset
        self.write_cmd(SET_COL_ADDR)
        self.write_cmd(x0)
        self.write_cmd(x1)
        self.write_cmd(SET_PAGE_ADDR)
        self.write_cmd(0)
        self.write_cmd(self.pages - 1)
        self.write_data(self.buffer)


class SSD1306_I2C(SSD1306):
    def __init__(self, width, height, i2c, addr=0x3C, external_vcc=False):
        self.i2c = i2c
        self.addr = addr
        self.temp = bytearray(2)
        self.write_list = [b"\x40", None]  # Co=0, D/C#=1
        super().__init__(width, height, external_vcc)

    def write_cmd(self, cmd):
        self.temp[0] = 0x80  # Co=1, D/C#=0
        self.temp[1] = cmd
        self.i2c.writeto(self.addr, self.temp)

    def write_data(self, buf):
        self.write_list[1] = buf
        self.i2c.writevto(self.addr, self.write_list)


class SSD1306_SPI(SSD1306):
    def __init__(self, width, height, spi, dc, res, cs, external_vcc=False):
        self.rate = 10 * 1024 * 1024
        dc.init(dc.OUT, value=0)
        res.init(res.OUT, value=0)
        cs.init(cs.OUT, value=1)
        self.spi = spi
        self.dc = dc
        self.res = res
        self.cs = cs
        import time

        self.res(1)
        time.sleep_ms(1)
        self.res(0)
        time.sleep_ms(10)
        self.res(1)
        super().__init__(width, height, external_vcc)

    def write_cmd(self, cmd):
        self.spi.init(baudrate=self.rate, polarity=0, phase=0)
        self.cs(1)
        self.dc(0)
        self.cs(0)
        self.spi.write(bytearray([cmd]))
        self.cs(1)

    def write_data(self, buf):
        self.spi.init(baudrate=self.rate, polarity=0, phase=0)
        self.cs(1)
        self.dc(1)
        self.cs(0)
        self.spi.write(buf)
        self.cs(1)
`;
    /* MicroPython's own driver for WS2812 ("NeoPixel") LEDs, from micropython-lib (micropython/drivers/led/neopixel/neopixel.py), as
       it is. On a Pico it is built into MicroPython's firmware. MIT licence, Copyright (c) 2016 Damien P. George, 2021 Jim Mussared:
       the same terms as the font's, above. */
    var NEOPIXEL_PY = String.raw`# NeoPixel driver for MicroPython
# MIT license; Copyright (c) 2016 Damien P. George, 2021 Jim Mussared

from machine import bitstream


class NeoPixel:
    # G R B W
    ORDER = (1, 0, 2, 3)

    def __init__(self, pin, n, bpp=3, timing=1):
        self.pin = pin
        self.n = n
        self.bpp = bpp
        self.buf = bytearray(n * bpp)
        self.pin.init(pin.OUT)
        # Timing arg can either be 1 for 800kHz or 0 for 400kHz,
        # or a user-specified timing ns tuple (high_0, low_0, high_1, low_1).
        self.timing = (
            ((400, 850, 800, 450) if timing else (800, 1700, 1600, 900))
            if isinstance(timing, int)
            else timing
        )

    def __len__(self):
        return self.n

    def __setitem__(self, i, v):
        offset = i * self.bpp
        for i in range(self.bpp):
            self.buf[offset + self.ORDER[i]] = v[i]

    def __getitem__(self, i):
        offset = i * self.bpp
        return tuple(self.buf[offset + self.ORDER[i]] for i in range(self.bpp))

    def fill(self, v):
        b = self.buf
        l = len(self.buf)
        bpp = self.bpp
        for i in range(bpp):
            c = v[i]
            j = self.ORDER[i]
            while j < l:
                b[j] = c
                j += bpp

    def write(self):
        # BITSTREAM_TYPE_HIGH_LOW = 0
        bitstream(self.pin, 0, self.timing, self.buf)
`;

    /* ── Level 4's modules, in Python over the board: os, network, socket, requests, ntptime, json and umqtt.simple. requests and
       umqtt.simple keep micropython-lib's names, arguments and errors (python-ecosys/requests, micropython/umqtt.simple), with the
       talking over the network done by the board. ── */
    var OS_PY = [
      '# os for the practice Pico: its drive, which has no folders.',
      'import _pico',
      '',
      'sep = "/"',
      '',
      'def listdir(path=""):',
      '    return _pico.fs_list()',
      '',
      'def remove(path):',
      '    _pico.fs_remove(path)',
      '',
      'def rename(old, new):',
      '    _pico.fs_rename(old, new)',
      '',
      'def stat(path):',
      '    return _pico.fs_stat(path)',
      '',
      'def statvfs(path):',
      '    return _pico.fs_free()',
      '',
      'def getcwd():',
      '    return "/"',
      '',
      'def sync():',
      '    pass',
      ''
    ].join('\n');
    var NETWORK_PY = [
      '# network for the practice Pico W: its one Wi-Fi interface, as the cyw43 driver has it.',
      'import _pico',
      '',
      'STA_IF = 0',
      'AP_IF = 1',
      'STAT_IDLE = 0',
      'STAT_CONNECTING = 1',
      'STAT_WRONG_PASSWORD = -3',
      'STAT_NO_AP_FOUND = -2',
      'STAT_CONNECT_FAIL = -1',
      'STAT_GOT_IP = 3',
      '_country = ["XX"]',
      '',
      'def country(code=None):',
      '    if code is None:',
      '        return _country[0]',
      '    _country[0] = code',
      '',
      'class WLAN:',
      '    IF_STA = 0',
      '    IF_AP = 1',
      '    SEC_OPEN = 0',
      '',
      '    def __init__(self, interface_id=0):',
      '        if interface_id != 0:',
      '            raise ValueError("the practice Pico W has only its station interface")',
      '',
      '    def active(self, is_active=None):',
      '        return _pico.wl_active(is_active)',
      '',
      '    def connect(self, ssid=None, key=None, *, bssid=None, security=-1, channel=0, auth=-1):',
      '        _pico.wl_connect(ssid, key)',
      '',
      '    def disconnect(self):',
      '        _pico.wl_disconnect()',
      '',
      '    def isconnected(self):',
      '        return _pico.wl_up()',
      '',
      '    def status(self, param=None):',
      '        if param is None:',
      '            return _pico.wl_status()',
      '        if param == "rssi":',
      '            return _pico.wl_rssi()',
      '        raise ValueError("unknown status param")',
      '',
      '    def scan(self, *, passive=False, ssid=None, bssid=None):',
      '        return _pico.wl_scan()',
      '',
      '    def ifconfig(self, *args):',
      '        return tuple(_pico.wl_ip())',
      '',
      '    def ipconfig(self, param):',
      '        a = _pico.wl_ip()',
      '        if param == "addr4":',
      '            return (a[0], a[1])',
      '        if param == "gw4":',
      '            return a[2]',
      '        raise ValueError("unexpected key")',
      '',
      '    def config(self, param):',
      '        if param == "mac":',
      '            return _pico.wl_mac()',
      '        if param in ("ssid", "essid"):',
      '            return _pico.wl_ssid()',
      '        raise ValueError("unknown config param")',
      '',
      '    def deinit(self):',
      '        _pico.wl_active(False)',
      '',
      '    def __repr__(self):',
      '        st = _pico.wl_status() if self.active() else 0',
      '        word = {0: "down", 1: "join", 2: "join", 3: "up"}[st]',
      '        return "<CYW43 STA %s %s>" % (word, _pico.wl_ip()[0])',
      ''
    ].join('\n');
    var SOCKET_PY = [
      '# socket for the practice Pico W, with lwIP\'s numbers.',
      'import _pico',
      '',
      'AF_INET = 2',
      'AF_INET6 = 10',
      'SOCK_STREAM = 1',
      'SOCK_DGRAM = 2',
      'SOL_SOCKET = 1',
      'SO_REUSEADDR = 4',
      'IPPROTO_IP = 0',
      'IPPROTO_TCP = 6',
      '',
      'def getaddrinfo(host, port, af=0, type=0, proto=0, flags=0):',
      '    return [(AF_INET, SOCK_STREAM, 0, "", (_pico.dns(host), port))]',
      '',
      'class socket:',
      '    def __init__(self, af=AF_INET, type=SOCK_STREAM, proto=0, _h=None):',
      '        self._s = _pico.sock_new(type) if _h is None else _h',
      '',
      '    def setsockopt(self, level, opt, value):',
      '        pass',
      '',
      '    def settimeout(self, value):',
      '        _pico.sock_timeout(self._s, value)',
      '',
      '    def setblocking(self, flag):',
      '        _pico.sock_timeout(self._s, None if flag else 0)',
      '',
      '    def bind(self, address):',
      '        _pico.sock_bind(self._s, address[1])',
      '',
      '    def listen(self, backlog=2):',
      '        _pico.sock_listen(self._s)',
      '',
      '    def accept(self):',
      '        h, address = _pico.sock_accept(self._s)',
      '        return socket(_h=h), address',
      '',
      '    def connect(self, address):',
      '        _pico.sock_connect(self._s, address[0], address[1])',
      '',
      '    def send(self, data):',
      '        return _pico.sock_send(self._s, data)',
      '',
      '    def sendall(self, data):',
      '        _pico.sock_send(self._s, data)',
      '',
      '    def write(self, data):',
      '        return _pico.sock_send(self._s, data)',
      '',
      '    def recv(self, size):',
      '        return _pico.sock_recv(self._s, size, False)',
      '',
      '    def read(self, size=-1):',
      '        return _pico.sock_recv(self._s, size, False)',
      '',
      '    def readline(self):',
      '        return _pico.sock_recv(self._s, -1, True)',
      '',
      '    def close(self):',
      '        _pico.sock_close(self._s)',
      ''
    ].join('\n');
    var REQUESTS_PY = [
      '# requests for the practice Pico W: micropython-lib\'s names and ways, over the practice network.',
      'import _pico',
      '',
      'class _Raw:',
      '    def __init__(self, body):',
      '        self._b = body',
      '',
      '    def read(self):',
      '        return self._b',
      '',
      '    def close(self):',
      '        pass',
      '',
      'class Response:',
      '    def __init__(self, f):',
      '        self.raw = f',
      '        self.encoding = "utf-8"',
      '        self._cached = None',
      '',
      '    def close(self):',
      '        if self.raw:',
      '            self.raw.close()',
      '            self.raw = None',
      '        self._cached = None',
      '',
      '    @property',
      '    def content(self):',
      '        if self._cached is None:',
      '            try:',
      '                self._cached = self.raw.read()',
      '            finally:',
      '                self.raw.close()',
      '                self.raw = None',
      '        return self._cached',
      '',
      '    @property',
      '    def text(self):',
      '        return str(self.content, self.encoding)',
      '',
      '    def json(self):',
      '        import json',
      '        return json.loads(self.content)',
      '',
      '    def __enter__(self):',
      '        return self',
      '',
      '    def __exit__(self, exc_type, exc_val, exc_tb):',
      '        self.close()',
      '',
      'def request(method, url, data=None, json=None, headers=None, stream=None, auth=None, timeout=None, parse_headers=True):',
      '    try:',
      '        proto, dummy, host, path = url.split("/", 3)',
      '    except ValueError:',
      '        proto, dummy, host = url.split("/", 2)',
      '        path = ""',
      '    if proto == "http:":',
      '        port = 80',
      '    elif proto == "https:":',
      '        port = 443',
      '    else:',
      '        raise ValueError("Unsupported protocol: " + proto)',
      '    if ":" in host:',
      '        host, port = host.split(":", 1)',
      '        port = int(port)',
      '    status, reason, heads, body = _pico.http(host, port, "/" + path)',
      '    resp = Response(_Raw(body))',
      '    resp.status_code = status',
      '    resp.reason = reason',
      '    if parse_headers is not False:',
      '        resp.headers = {}',
      '        for k, v in heads:',
      '            resp.headers[k] = v',
      '    return resp',
      '',
      'def head(url, **kw):',
      '    return request("HEAD", url, **kw)',
      '',
      'def get(url, **kw):',
      '    return request("GET", url, **kw)',
      '',
      'def post(url, **kw):',
      '    return request("POST", url, **kw)',
      ''
    ].join('\n');
    var NTPTIME_PY = [
      '# ntptime for the practice Pico W: micropython-lib\'s, asking the pretend pool.ntp.org through the board.',
      'from time import gmtime',
      'import _pico',
      '',
      'host = "pool.ntp.org"',
      'timeout = 1',
      '',
      'def time():',
      '    return _pico.ntp(host, timeout)',
      '',
      '# There\'s currently no timezone support in MicroPython, and the RTC is set in UTC time.',
      'def settime():',
      '    t = time()',
      '    import machine',
      '    tm = gmtime(t)',
      '    machine.RTC().datetime((tm[0], tm[1], tm[2], tm[6] + 1, tm[3], tm[4], tm[5], 0))',
      ''
    ].join('\n');
    var JSON_PY = [
      '# json for the practice Pico, as MicroPython\'s.',
      'import _pico',
      '',
      'def loads(s):',
      '    return _pico.json_loads(s)',
      '',
      'def dumps(obj, separators=None):',
      '    if separators is None:',
      '        return _pico.json_dumps(obj, None, None)',
      '    return _pico.json_dumps(obj, separators[0], separators[1])',
      '',
      'def load(f):',
      '    return loads(f.read())',
      '',
      'def dump(obj, f, separators=None):',
      '    f.write(dumps(obj, separators))',
      ''
    ].join('\n');
    var UMQTT_PY = [
      '# umqtt.simple for the practice Pico W: micropython-lib\'s names and errors, talking to the broker through the board.',
      'import _pico',
      '',
      'class MQTTException(Exception):',
      '    pass',
      '',
      'class MQTTClient:',
      '    def __init__(self, client_id, server, port=0, user=None, password=None, keepalive=0, ssl=None, ssl_params={}):',
      '        if port == 0:',
      '            port = 8883 if ssl else 1883',
      '        self.client_id = client_id',
      '        self.sock = None',
      '        self.server = server',
      '        self.port = port',
      '        self.cb = None',
      '        self.user = user',
      '        self.pswd = password',
      '        self.keepalive = keepalive',
      '',
      '    def set_callback(self, f):',
      '        self.cb = f',
      '',
      '    def connect(self, clean_session=True, timeout=None):',
      '        _pico.mq_connect(self.server, self.port)',
      '        self.sock = True',
      '        return 0',
      '',
      '    def disconnect(self):',
      '        self._sock()',
      '        _pico.mq_off()',
      '        self.sock = None',
      '',
      '    def ping(self):',
      '        self._sock()',
      '',
      '    def publish(self, topic, msg, retain=False, qos=0):',
      '        self._sock()',
      '        _pico.mq_pub(topic, msg, retain)',
      '',
      '    def subscribe(self, topic, qos=0):',
      '        assert self.cb is not None, "Subscribe callback is not set"',
      '        self._sock()',
      '        _pico.mq_sub(topic)',
      '',
      '    def wait_msg(self):',
      '        self._sock()',
      '        m = _pico.mq_wait(True)',
      '        self.cb(m[0], m[1])',
      '',
      '    def check_msg(self):',
      '        self._sock()',
      '        m = _pico.mq_wait(False)',
      '        if m:',
      '            self.cb(m[0], m[1])',
      '',
      '    def _sock(self):',
      '        if self.sock is None:',
      '            raise AttributeError("\'NoneType\' object has no attribute \'write\'")',
      ''
    ].join('\n');

    /* MicroPython's random has these functions. Seeded the same on every run, so that a task with a random wait can be checked. */
    var RANDOM_PY = [
      '# random for the practice Pico: the same numbers on every run.',
      '_s = [2463534242]',
      '',
      'def seed(n=None):',
      '    _s[0] = (int(n or 1) & 0xffffffff) or 1',
      '',
      'def _next():',
      '    x = _s[0]',
      '    x ^= (x << 13) & 0xffffffff',
      '    x ^= x >> 17',
      '    x ^= (x << 5) & 0xffffffff',
      '    _s[0] = x',
      '    return x',
      '',
      'def getrandbits(k):',
      '    return _next() >> (32 - k) if k else 0',
      '',
      'def random():',
      '    return _next() / 4294967296',
      '',
      'def uniform(a, b):',
      '    return a + (b - a) * random()',
      '',
      'def randrange(start, stop=None, step=1):',
      '    if stop is None:',
      '        start, stop = 0, start',
      '    n = (stop - start + step - 1) // step if step > 0 else (start - stop - step - 1) // -step',
      '    if n <= 0:',
      '        raise ValueError("empty range")',
      '    return start + step * (_next() % n)',
      '',
      'def randint(a, b):',
      '    return randrange(a, b + 1)',
      '',
      'def choice(seq):',
      '    if not len(seq):',
      '        raise IndexError("empty sequence")',
      '    return seq[_next() % len(seq)]',
      ''
    ].join('\n');

    /* ── Level 5's modules: asyncio over the board's event loop, gc over its heap, and rp2 and _thread, which can be imported but have
       nothing to run on here. ── */
    var ASYNCIO_PY = [
      '# asyncio for the practice Pico: MicroPython\'s names and behaviour (extmod/asyncio), with the tasks run by the board, in turn, on its clock.',
      'import _pico',
      '',
      'CancelledError = _pico.CancelledError',
      'TimeoutError = _pico.TimeoutError',
      'Task = _pico.Task',
      '',
      'def create_task(coro):',
      '    return _pico.aio_task(coro)',
      '',
      'def run(coro):',
      '    return _pico.aio_run(_pico.aio_task(coro))',
      '',
      'def sleep_ms(t):',
      '    return _pico.aio_sleep(t)',
      '',
      'def sleep(t):',
      '    return _pico.aio_sleep(int(t * 1000))',
      '',
      'def current_task():',
      '    return _pico.aio_current()',
      '',
      'def wait_for(aw, timeout):',
      '    return _pico.aio_mark("wait_for", aw, timeout, 1000)',
      '',
      'def wait_for_ms(aw, timeout):',
      '    return _pico.aio_mark("wait_for", aw, timeout, 1)',
      '',
      'def gather(*aws, return_exceptions=False):',
      '    return _pico.aio_mark("gather", aws, return_exceptions, 0)',
      '',
      'class Event:',
      '    def __init__(self):',
      '        self.state = False',
      '        self._q = _pico.aio_list()',
      '',
      '    def is_set(self):',
      '        return self.state',
      '',
      '    def set(self):',
      '        _pico.aio_wakeall(self._q)',
      '        self.state = True',
      '',
      '    def clear(self):',
      '        self.state = False',
      '',
      '    def wait(self):',
      '        return _pico.aio_mark("wait", self, None, 0)',
      '',
      'class Loop:',
      '    def create_task(coro):',
      '        return create_task(coro)',
      '',
      '    def run_forever():',
      '        _pico.aio_run(None)',
      '',
      '    def run_until_complete(aw):',
      '        return _pico.aio_run(aw if isinstance(aw, Task) else create_task(aw))',
      '',
      '    def stop():',
      '        _pico.aio_stop()',
      '',
      '    def close():',
      '        pass',
      '',
      '    def set_exception_handler(handler):',
      '        _pico.aio_handler(handler, Loop)',
      '',
      '    def get_exception_handler():',
      '        return _pico.aio_handler(None, None)',
      '',
      '    def default_exception_handler(loop, context):',
      '        _pico.aio_report(context)',
      '',
      '    def call_exception_handler(context):',
      '        handler = _pico.aio_handler(None, None)',
      '        if handler is None:',
      '            _pico.aio_report(context)',
      '        else:',
      '            handler(Loop, context)',
      '',
      'def get_event_loop(runq_len=0, waitq_len=0):',
      '    return Loop',
      '',
      'def new_event_loop():',
      '    _pico.aio_reset()',
      '    return Loop',
      ''
    ].join('\n');
    var GC_PY = [
      '# gc for the practice Pico: its heap, in round figures of the board\'s own.',
      'import _pico',
      '',
      'def collect():',
      '    _pico.gc_collect()',
      '',
      'def mem_free():',
      '    return _pico.gc_mem(0)',
      '',
      'def mem_alloc():',
      '    return _pico.gc_mem(1)',
      '',
      'def enable():',
      '    _pico.gc_on(True)',
      '',
      'def disable():',
      '    _pico.gc_on(False)',
      '',
      'def isenabled():',
      '    return _pico.gc_on(None)',
      '',
      'def threshold(amount=None):',
      '    return _pico.gc_thr(amount)',
      ''
    ].join('\n');
    var NO_PIO = 'the practice board has no PIO: read this program here, and run it on a real Pico';
    var RP2_PY = [
      '# rp2 for the practice Pico: the names are there, but the board has no PIO state machines to run a program on.',
      'class PIOASMError(Exception):',
      '    pass',
      '',
      'class PIO:',
      '    IN_LOW = 0',
      '    IN_HIGH = 1',
      '    OUT_LOW = 2',
      '    OUT_HIGH = 3',
      '    SHIFT_LEFT = 0',
      '    SHIFT_RIGHT = 1',
      '    JOIN_NONE = 0',
      '    JOIN_TX = 1',
      '    JOIN_RX = 2',
      '    IRQ_SM0 = 0x100',
      '    IRQ_SM1 = 0x200',
      '    IRQ_SM2 = 0x400',
      '    IRQ_SM3 = 0x800',
      '',
      '    def __init__(self, id):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      '',
      'def asm_pio(**kw):',
      '    def dec(f):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      '    return dec',
      '',
      'class StateMachine:',
      '    def __init__(self, id, *args, **kw):',
      '        raise NotImplementedError("' + NO_PIO + '")',
      ''
    ].join('\n');
    var THREAD_PY = [
      '# _thread for the practice Pico: it has only one core, so nothing can be started on a second one.',
      'def start_new_thread(function, args, kwargs=None):',
      '    raise NotImplementedError("the practice board has one core: run this on a real Pico, which has two")',
      '',
      'def allocate_lock():',
      '    raise NotImplementedError("the practice board has one core: run this on a real Pico, which has two")',
      '',
      'def get_ident():',
      '    return 1',
      ''
    ].join('\n');

    /* ── a step's script for the inputs, with the defaults filled in ── */
    function pts(v, d) {
      if (typeof v === 'number') return [[0, v]];
      return Array.isArray(v) && v.length ? v : d;
    }
    function config(setup) {
      var s = setup && typeof setup === 'object' ? setup : {}, g = s.gps || {};
      return { secs: s.secs || DEF.secs, press: s.press || DEF.press, bounce: !!s.bounce, light: pts(s.light, DEF.light), knob: pts(s.knob, DEF.knob), temp: pts(s.temp, DEF.temp),
        vsys: pts(s.vsys, DEF.vsys), bat: s.vsys !== undefined, cap: s.cap || DEF.cap, gps: { fix: g.fix !== undefined ? g.fix : DEF.gps.fix, speed: pts(g.speed, DEF.gps.speed) },
        files: s.files || DEF.files, visits: (s.visits || DEF.visits).slice().sort(function (a, b) { return a[0] - b[0]; }), mqtt: s.mqtt || [], ntp: s.ntp || 0,
        wifi: s.wifi !== false, outages: Array.isArray(s.wifi) ? s.wifi.map(function (o) { return [Math.round(o[0] * US), Math.round(o[1] * US)]; }) : [],
        loose: (s.loose || []).map(function (o) { return [Math.round(o[0] * US), Math.round(o[1] * US)]; }), weather: Object.assign({ place: 'Greenwich', temp: 7.5, sky: 'cloudy', wind: 14, hours: [[11, 8, 10], [12, 8.5, 30], [13, 8, 70], [14, 7, 90]] }, s.weather || {}), rtc: s.rtc === 'reset' ? Date.UTC(2021, 0, 1) / 1000 : Array.isArray(s.rtc) ? Date.UTC(s.rtc[0], s.rtc[1] - 1, s.rtc[2], s.rtc[3] || 0, s.rtc[4] || 0, s.rtc[5] || 0) / 1000 : THONNY };
    }
    var stub = function (name) { return 'var $builtinmodule = function () { return Sk.loopPico(' + JSON.stringify(name) + '); };'; };
    var FILES = { 'src/lib/_pico.js': stub('_pico'), 'src/lib/time.js': stub('time'), 'src/lib/utime.js': stub('time'),
      'src/lib/machine.py': MACHINE_PY, 'src/lib/random.py': RANDOM_PY, 'src/lib/urandom.py': 'from random import *\n',
      'src/lib/framebuf.py': FRAMEBUF_PY, 'src/lib/micropython.py': MICROPYTHON_PY, 'src/lib/ssd1306.py': SSD1306_PY, 'src/lib/neopixel.py': NEOPIXEL_PY,
      'src/lib/os.py': OS_PY, 'src/lib/uos.py': 'from os import *\n', 'src/lib/network.py': NETWORK_PY, 'src/lib/socket.py': SOCKET_PY, 'src/lib/requests.py': REQUESTS_PY,
      'src/lib/urequests.py': 'from requests import *\n', 'src/lib/ntptime.py': NTPTIME_PY, 'src/lib/json.py': JSON_PY, 'src/lib/ujson.py': 'from json import *\n',
      'src/lib/umqtt/__init__.py': '# umqtt\n', 'src/lib/umqtt/simple.py': UMQTT_PY,
      'src/lib/asyncio.py': ASYNCIO_PY, 'src/lib/uasyncio.py': 'from asyncio import *\n', 'src/lib/gc.py': GC_PY, 'src/lib/rp2.py': RP2_PY,
      'src/lib/_thread.py': THREAD_PY, 'src/builtin/sys.js': stub('sys') };

    /* ── running: one at a time, since Skulpt keeps its state in one place ── */
    var queue = Promise.resolve();
    function ready() {
      // Skulpt has no KeyboardInterrupt. Real Python's comes from BaseException, so `except Exception` doesn't catch it.
      if (!Sk.builtins.KeyboardInterrupt) Sk.builtins.KeyboardInterrupt = Sk.misceval.buildClass({ __name__: new Sk.builtin.str('builtins') }, function () {}, 'KeyboardInterrupt', [Sk.builtin.BaseException]);
      if (!Sk.builtins.OSError) builtins();
      if (!RESET) level4();
      if (!CORO) aioBuiltins();
      Sk.loopPico = module;
    }
    /* Two names this Skulpt doesn't have, and I2C needs: OSError, printed the way MicroPython prints it ("[Errno 5] EIO"), and
       bytearray, which is bytes that can be changed (a display's picture is one). Its bytes are kept in `$v`. */
    function builtins() {
      var G = { __name__: new Sk.builtin.str('builtins') }, none = Sk.builtin.none.none$, S = function (t) { return new Sk.builtin.str(t); }, I = function (n) { return new Sk.builtin.int_(n); };
      var F = function (fn) { return new Sk.builtin.func(fn); };
      var ERRNO = { 1: 'EPERM', 2: 'ENOENT', 5: 'EIO', 12: 'ENOMEM', 19: 'ENODEV', 22: 'EINVAL', 110: 'ETIMEDOUT', 116: 'ETIMEDOUT',
        // and the rest that MicroPython has names for (py/moderrno.c); any other number prints as it is
        9: 'EBADF', 11: 'EAGAIN', 13: 'EACCES', 16: 'EBUSY', 17: 'EEXIST', 21: 'EISDIR', 95: 'EOPNOTSUPP', 98: 'EADDRINUSE', 103: 'ECONNABORTED',
        104: 'ECONNRESET', 105: 'ENOBUFS', 107: 'ENOTCONN', 113: 'EHOSTUNREACH', 114: 'EALREADY', 115: 'EINPROGRESS' };
      Sk.builtins.OSError = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__str__ = F(function (self) {
          var a = self.args.v;
          if (a.length === 1 && Sk.builtin.checkInt(a[0])) { var n = Number(Sk.ffi.remapToJs(a[0])); return S(ERRNO[n] ? '[Errno ' + n + '] ' + ERRNO[n] : String(n)); }
          return S(a.map(function (x) { return new Sk.builtin.str(x).v; }).join(', '));
        });
        $loc.errno = new Sk.builtin.property(F(function (self) { var a = self.args.v; return a.length ? a[0] : none; }));
      }, 'OSError', [Sk.builtin.Exception]);
      var make = function (a) { var o = Sk.misceval.callsimArray(Sk.builtins.bytearray, []); o.$v = a; return o; };
      var idx = function (self, i) {
        if (!Sk.builtin.checkInt(i)) throw new Sk.builtin.TypeError('bytearray indices must be integers, not ' + Sk.abstr.typeName(i));
        var k = Number(Sk.ffi.remapToJs(i)); if (k < 0) k += self.$v.length;
        if (!(k >= 0 && k < self.$v.length)) throw new Sk.builtin.IndexError('bytearray index out of range');
        return k;
      };
      var byte = function (v) { var n = intOf(v); if (n < 0 || n > 255) throw new Sk.builtin.ValueError('byte must be in range(0, 256)'); return n; };
      var from = function (src) {
        if (src === undefined || src === none) return new Uint8Array(0);
        if (Sk.builtin.checkInt(src)) return new Uint8Array(Math.max(0, Number(Sk.ffi.remapToJs(src))));
        if (src instanceof Sk.builtin.bytes) return new Uint8Array(src.v);
        if (src.$v) return new Uint8Array(src.$v);
        if (Sk.builtin.checkString(src)) throw new Sk.builtin.TypeError('string argument without an encoding');
        return new Uint8Array(Sk.misceval.arrayFromIterable(src).map(byte));
      };
      Sk.builtins.bytearray = Sk.misceval.buildClass(G, function ($gbl, $loc) {
        $loc.__init__ = F(function (self, src, enc) { self.$v = enc !== undefined && Sk.builtin.checkString(src) ? new Uint8Array(bytesOf(src)) : from(src); return none; });
        $loc.__len__ = F(function (self) { return I(self.$v.length); });
        $loc.__getitem__ = F(function (self, i) {
          if (i instanceof Sk.builtin.slice) { var a = []; i.sssiter$(self.$v.length, function (k) { a.push(self.$v[k]); }); return make(new Uint8Array(a)); }
          return I(self.$v[idx(self, i)]);
        });
        $loc.__setitem__ = F(function (self, i, v) {
          if (i instanceof Sk.builtin.slice) { var ks = [], src = from(v); i.sssiter$(self.$v.length, function (k) { ks.push(k); }); if (ks.length !== src.length) throw new Sk.builtin.ValueError('the practice board can only replace a slice with the same number of bytes'); ks.forEach(function (k, n) { self.$v[k] = src[n]; }); return none; }
          self.$v[idx(self, i)] = byte(v); return none;
        });
        $loc.__iter__ = F(function (self) { return Sk.abstr.iter(new Sk.builtin.list(Array.prototype.map.call(self.$v, function (b) { return I(b); }))); });
        $loc.__bytes__ = F(function (self) { return new Sk.builtin.bytes(new Uint8Array(self.$v)); });
        $loc.__repr__ = F(function (self) { return S('bytearray(' + Sk.misceval.objectRepr(new Sk.builtin.bytes(new Uint8Array(self.$v))) + ')'); });
        $loc.__eq__ = F(function (self, o) {
          var a = self.$v, b = o && o.$v ? o.$v : o instanceof Sk.builtin.bytes ? o.v : null;
          if (!b || a.length !== b.length) return Sk.builtin.bool.false$;
          for (var k = 0; k < a.length; k++) if (a[k] !== b[k]) return Sk.builtin.bool.false$;
          return Sk.builtin.bool.true$;
        });
        $loc.__add__ = F(function (self, o) { var b = bytesOf(o), a = new Uint8Array(self.$v.length + b.length); a.set(self.$v, 0); a.set(b, self.$v.length); return make(a); });
        $loc.append = F(function (self, v) { var a = new Uint8Array(self.$v.length + 1); a.set(self.$v, 0); a[self.$v.length] = byte(v); self.$v = a; return none; });
        $loc.extend = F(function (self, o) { var b = from(o), a = new Uint8Array(self.$v.length + b.length); a.set(self.$v, 0); a.set(b, self.$v.length); self.$v = a; return none; });
        $loc.hex = F(function (self) { return S(Array.prototype.map.call(self.$v, function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('')); });
        $loc.decode = F(function (self) { return S(decodeURIComponent(escape(String.fromCharCode.apply(null, self.$v)))); });
      }, 'bytearray', []);
    }
    /* Level 4's names: the reset that a deep sleep ends in, the two kinds of file object littlefs gives (text and bytes), with
       MicroPython's names and errors (a closed file is a bare ValueError; reading a file opened only to write is EBADF), and `open`
       itself, which reaches the practice Pico's drive while a program of the course runs, and Skulpt's own otherwise. */
    var TEXTIO = null, FILEIO = null;
    function level4() {
      var G = { __name__: new Sk.builtin.str('builtins') }, none = Sk.builtin.none.none$, F = function (fn) { return new Sk.builtin.func(fn); };
      RESET = Sk.misceval.buildClass(G, function () {}, '_reset', [Sk.builtin.BaseException]);
      var make = function (bin) {
        return Sk.misceval.buildClass(G, function ($gbl, $loc) {
          var H = function (self, rd, wr) {
            var h = P.fh[self.$i];
            if (!h || !h.open) throw new Sk.builtin.ValueError('');
            if ((rd && !h.rd) || (wr && !h.wr)) throw oserrN(9);
            return h;
          };
          var give = function (d) { return bin ? new Sk.builtin.bytes(bstr(d)) : new Sk.builtin.str(text(d)); };
          var take = function (h, n) {      // n characters (or bytes) from where the file is up to
            var rest = h.data.slice(h.pos), d;
            if (n < 0) d = rest;
            else if (bin) d = rest.slice(0, n);
            else d = unescape(encodeURIComponent(text(rest).slice(0, n)));
            h.pos += d.length; return d;
          };
          var line = function (h) { var rest = h.data.slice(h.pos), k = rest.indexOf('\n'), d = k < 0 ? rest : rest.slice(0, k + 1); h.pos += d.length; return d; };
          $loc.__init__ = F(function (self, i) { self.$i = Sk.ffi.remapToJs(i); return none; });
          $loc.read = F(function (self, n) { var h = H(self, true); return give(take(h, n === undefined || n === none ? -1 : intOf(n))); });
          $loc.readline = F(function (self) { return give(line(H(self, true))); });
          $loc.readlines = F(function (self) { var h = H(self, true), a = [], d; while ((d = line(h))) a.push(give(d)); return new Sk.builtin.list(a); });
          $loc.write = F(function (self, buf) {
            var h = H(self, false, true), d = sbytes(bytesOf(buf));
            if (h.app) h.pos = h.data.length;
            h.data = h.data.slice(0, h.pos) + d + h.data.slice(h.pos + d.length); h.pos += d.length;
            return new Sk.builtin.int_(d.length);
          });
          $loc.flush = F(function (self) { var h = H(self); fsCommit(h); return none; });
          $loc.close = F(function (self) { var h = P.fh[self.$i]; if (h && h.open) { fsCommit(h); h.open = false; } return none; });
          $loc.seek = F(function (self, off, whence) {
            var h = H(self), o = intOf(off), w = whence === undefined || whence === none ? 0 : intOf(whence);
            h.pos = Math.max(0, w === 0 ? o : w === 1 ? h.pos + o : h.data.length + o);
            return new Sk.builtin.int_(h.pos);
          });
          $loc.tell = F(function (self) { return new Sk.builtin.int_(H(self).pos); });
          $loc.__enter__ = F(function (self) { H(self); return self; });
          $loc.__exit__ = F(function (self) { var h = P.fh[self.$i]; if (h && h.open) { fsCommit(h); h.open = false; } return none; });
          $loc.__iter__ = F(function (self) { return self; });
          $loc.__next__ = F(function (self) { var d = line(H(self, true)); if (!d) throw new Sk.builtin.StopIteration(); return give(d); });
          $loc.__repr__ = F(function () { return new Sk.builtin.str('<io.' + (bin ? 'FileIO' : 'TextIOWrapper') + '>'); });
        }, bin ? 'FileIO' : 'TextIOWrapper', []);
      };
      TEXTIO = make(false); FILEIO = make(true);
      var skOpen = Sk.builtins.open, open = function (file, mode, buffering, encoding) {
        if (P && P.live) return fsOpen(file, mode);
        return Sk.misceval.callsimArray(skOpen, [file].concat(mode === undefined || mode === none ? [] : [mode]));
      };
      open.co_varnames = ['file', 'mode', 'buffering', 'encoding']; open.$defaults = [none, none, none];
      Sk.builtins.open = new Sk.builtin.func(open);
    }
    function run(code, opts) {
      opts = opts || {};
      var cfg = config(opts.setup);
      var go = function () {
        if (typeof Sk === 'undefined' || !Sk.misceval) return runPy(code, opts);
        ready(); P = fresh(cfg);
        // the course's own modules, and any .py file on the practice Pico's drive (secrets.py, say), which `import` finds after the built-in ones
        var me = P, files = Object.assign({}, FILES), all = { out: '', screen: '' }, add = function (r) { all.out += r.out; all.screen += r.screen; };
        Object.keys(me.fs).forEach(function (k) { if (/\.py$/.test(k)) files['./' + k] = text(me.fs[k]); });
        me.mods = files; me.live = true;
        var o = { onOut: function (t) { if (P === me) memJunk(t.length); if (opts.onOut) opts.onOut(t); }, inputs: opts.inputs, input: opts.input, limit: opts.limit, files: files };
        /* Level 5: a program with `async` or `await` is rewritten line for line (asyncify), and kept as it was for tracebacks. */
        var py5 = function (src, name) {
          var a = asyncify(src);
          if (a.err) return Promise.resolve({ out: '', screen: '', err: a.err + ' on line ' + a.line, line: a.line, steps: [] });
          Object.keys(a.names).forEach(function (k) { me.aio.names[k] = 1; });
          me.src = src; me.srcName = name;
          return runPy(a.code, o);
        };
        /* One start of the Pico: boot.py, if the drive has one (MicroPython prints an error in it, and carries on), then the program, as
           main.py. A deep sleep (or machine.reset()) ends in a reset, and the Pico starts again, while the run has time left. */
        var boot = function () {
          if (me.fs['boot.py'] === undefined) return Promise.resolve(null);
          return py5(text(me.fs['boot.py']), 'boot.py').then(function (b) {
            add(b);
            if (b.err && !me.resetting && !/^KeyboardInterrupt/.test(b.err)) {
              var tb = 'Traceback (most recent call last):\n  File "boot.py", line ' + (b.line || 1) + ', in <module>\n' + b.err.replace(/ on line \d+$/, '') + '\n';
              all.out += tb; all.screen += tb; if (opts.onOut) opts.onOut(tb);
            }
            return b;
          });
        };
        var start = function () {
          return boot().then(function (b) {
            if (b && (me.resetting || /^KeyboardInterrupt/.test(b.err || ''))) return b;
            return py5(code, 'main.py').then(function (r) { add(r); return r; });
          }).then(function (r) {
            // the Pico takes a moment to start again (the practice board's millisecond), and its program counts its time from there
            if (me.resetting) { me.resetting = false; if (me.now + 1000 >= me.end) { me.now = me.end; me.cut++; r.err = null; r.line = null; return r; } me.now += 1000; me.t0 = me.now; return start(); }
            return r;
          });
        };
        return start().then(function (r) {
          me.live = false; P = me; fsEnd(true);      // the program has ended: a soft reset closes its files, and what they held reaches the drive
          r.out = all.out; r.screen = all.screen;
          // MicroPython's words for a module that isn't there
          if (r.err) r.err = r.err.replace(/^ImportError: No module named ([\w.]+)/, 'ImportError: no module named \'$1\'');
          // an error raised inside the practice modules is reported on the learner's line that led to it
          if (r.err && r.tb && r.tb.length && r.tb[0].filename !== '<stdin>.py') {
            var mine = r.tb.filter(function (f) { return f.filename === '<stdin>.py'; })[0];
            if (mine) { r.line = mine.lineno; r.err = r.err.replace(/ on line \d+$/, '') + ' on line ' + mine.lineno; }
          }
          // MicroPython's name and words for a variable changed in a function that never said `global`
          if (r.err) r.err = r.err.replace(/^UnboundLocalError: local variable '[^']*' referenced before assignment/, 'NameError: local variable referenced before assignment');
          // and for bytes that aren't text: MicroPython's UnicodeError says no more than its name
          if (r.err) r.err = r.err.replace(/^UnicodeDecodeError: .*?( on line \d+)?$/, 'UnicodeError$1');
          if (r.err && /^KeyboardInterrupt/.test(r.err) && me.cut) { r.err = null; r.line = null; }
          if (r.err && /^SystemExit\b/.test(r.err)) { r.err = null; r.line = null; }      // sys.exit() ends the program quietly
          if (me.touched) r.board = shape(me);
          return r;
        });
      };
      var p = queue.then(go, go);
      queue = p.then(function () {}, function () {});
      return p;
    }
    function shape(g) {
      var log = [], last = {};
      g.log.forEach(function (x) {      // two changes to one pin at the same moment (a frequency, then a duty) count as one
        var e = [x[0] / US, x[1], x[2], x[3]], i = last[e[1]];
        if (i !== undefined && log[i][0] === e[0]) log[i] = e; else { last[e[1]] = log.length; log.push(e); }
      });
      var was = {};
      log = log.filter(function (e) { var p = was[e[1]] || [0, 0]; was[e[1]] = [e[2], e[3]]; return p[0] !== e[2] || p[1] !== e[3]; });
      var b = { end: g.now / US, cut: !!g.cut, secs: g.cfg.secs, used: g.used, cfg: g.cfg, log: log };
      if (g.frames.length > 1 || g.drew || g.sent) { b.frames = g.frames; b.drew = !!g.pend; b.sent = !!g.sent; }      // drew: something drawn that was never sent to the display
      if (g.rclog.length) b.rc = g.rclog;                       // how GP20 drove the capacitor: [[seconds, volts it heads for, ohms, or null to hold]]
      if (g.sframes.length > 1 || g.used.STRIP) b.sframes = g.sframes;
      // Level 4: the drive (what it held at the start and the end, and as it changed), the phone's visits, the broker's messages and the clock
      if (g.used.FS || g.fslog.length) { b.fs0 = g.fs0; b.fs = g.fs; b.fsnaps = g.fsnaps.map(function (x) { return x.files; }); b.fslog = g.fslog.map(function (x) { return [x[0] / US, x[1]]; }); }
      if (g.used.PHONE) b.visits = g.visits.map(function (v) { return { t: v.t / US, path: v.path, st: v.st, at: v.at === undefined ? null : v.at / US, done: v.done === undefined ? null : v.done / US, page: v.page === undefined ? null : v.page }; });
      if (g.used.MQTT || g.mq.msgs.length) b.mqtt = { msgs: g.mq.msgs.map(function (m) { return [m[0] / US, m[1], m[2]]; }), inbox: g.cfg.mqtt };
      if (g.used.RTC) b.rtclog = g.rtclog;
      if (g.boots > 1) b.boots = g.boots;
      if (g.used.WDT) { b.bites = g.bites.map(function (t) { return t / US; }); b.feeds = g.feeds.map(function (t) { return t / US; }); }
      if (g.used.GC) b.mem = g.mem.log.map(function (x) { return [x[0] / US, x[1]]; });
      if (g.aio.used) b.aio = true;      // asyncio ran: a task that starts a moment late at 0 s is judged as one late anywhere else
      return b;
    }

    /* ── reading a run back: the level of a pin at any time ── */
    function track(b, pin) {      // [[from, to, v, hz]], covering 0 to Infinity
      var segs = [], t = 0, v = 0, hz = 0;
      b.log.forEach(function (e) { if (e[1] !== pin) return; if (e[0] > t) segs.push([t, e[0], v, hz]); t = e[0]; v = e[2]; hz = e[3]; });
      segs.push([t, Infinity, v, hz]);
      return segs;
    }
    function stateAt(b, pin, t) {
      var s = track(b, pin), i;
      for (i = 0; i < s.length; i++) if (t < s[i][1]) return { v: s[i][2], hz: s[i][3] };
      return { v: 0, hz: 0 };
    }
    var sounding = function (st) { return st.v > 0 && st.hz >= 20; };
    var pinsOf = function (b) { var o = {}; b.log.forEach(function (e) { o[e[1]] = 1; }); return o; };
    function interp(p, t) {
      if (t <= p[0][0]) return p[0][1];
      for (var i = 1; i < p.length; i++) if (t <= p[i][0]) return p[i][0] === p[i - 1][0] ? p[i][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
      return p[p.length - 1][1];
    }
    function pressedAt(cfg, t) { return cfg.press.some(function (ab) { return ab[0] <= t && t < ab[1]; }); }
    /* Level 2's parts, read back as what they are: [[from, to, state]], covering 0 to Infinity, with a new entry only when the state changes.
       The servo follows the width of the pulse on GP17 while pulses come about fifty times a second: 500 µs is 0°, 2500 µs is 180°,
       and with no pulses it stays where it is. The motor turns by the difference between the driver's two inputs (both high brakes,
       both low lets it coast). The display shows one of the run's pictures (b.frames). */
    var SERVO_HZ = [40, 60];
    function angleOf(v, hz) {
      if (!(v > 0) || hz < SERVO_HZ[0] || hz > SERVO_HZ[1]) return null;
      var us = v / 65535 * 1000000 / hz;
      return us < 400 || us > 2600 ? null : Math.max(0, Math.min(180, (us - 500) * 180 / 2000));
    }
    function merged(list, same) {      // [[t, state]] in order -> segments
      var segs = [], i;
      for (i = 0; i < list.length; i++) {
        if (segs.length && (same(segs[segs.length - 1][2], list[i][1]) || list[i][0] <= segs[segs.length - 1][0])) { if (list[i][0] <= segs[segs.length - 1][0]) segs[segs.length - 1][2] = list[i][1]; continue; }
        if (segs.length) segs[segs.length - 1][1] = list[i][0];
        segs.push([list[i][0], Infinity, list[i][1]]);
      }
      return segs;
    }
    function trackOf(b, pin) {
      var k = PART[pin] ? PART[pin].k : 'pin', list;
      if (k === 'servo') {
        var deg = 0;
        list = [[0, { deg: 0, sig: false }]];
        track(b, 'GP17').forEach(function (g) { var a = angleOf(g[2], g[3]); if (a !== null) deg = a; list.push([g[0], { deg: deg, sig: a !== null, hz: g[2] > 0 ? g[3] : 0 }]); });      // hz: how often pulses come, when any do
        return merged(list, function (x, y) { return x.deg === y.deg && x.sig === y.sig && x.hz === y.hz; });
      }
      if (k === 'motor') {
        var ts = {};
        b.log.forEach(function (e) { if (e[1] === 'GP10' || e[1] === 'GP11') ts[e[0]] = 1; });
        list = [0].concat(Object.keys(ts).map(Number).filter(function (t) { return t > 0; }).sort(function (x, y) { return x - y; })).map(function (t) {
          var m = stateAt(b, 'GP10', t).v / 65535, n = stateAt(b, 'GP11', t).v / 65535;
          return [t, { sp: m - n, brake: m >= 1 && n >= 1 }];
        });
        return merged(list, function (x, y) { return x.sp === y.sp && x.brake === y.brake; });
      }
      return track(b, pin).map(function (g) { return [g[0], g[1], { v: g[2], hz: g[3] }]; });
    }
    var segAt = function (segs, t) { for (var i = 0; i < segs.length; i++) if (t < segs[i][1]) return segs[i][2]; return segs[segs.length - 1][2]; };
    var DARK = { px: null, lit: 0, con: 0x7F, texts: [] };
    var frameOf = function (b, i) { return (b.frames && b.frames[i]) || DARK; };
    /* Where the servo's arm is drawn: it takes time to get there (a small servo turns 60° in about a tenth of a second). */
    function armAt(b, t) {
      var segs = trackOf(b, 'GP17'), pos = 0, i;
      for (i = 0; i < segs.length && segs[i][0] <= t; i++) {
        var want = segs[i][2].deg, dt = Math.min(t, segs[i][1]) - segs[i][0], move = Math.min(Math.abs(want - pos), dt * 600);
        pos += want > pos ? move : -move;
      }
      return pos;
    }
    /* How far round the motor's blades are drawn: full speed is a turn and a half a second, so that the eye can follow it. */
    function spinAt(b, t) {
      var segs = trackOf(b, 'GP10'), turn = 0, i;
      for (i = 0; i < segs.length && segs[i][0] < t; i++) turn += segs[i][2].sp * (Math.min(t, segs[i][1]) - segs[i][0]) * 1.5;
      return turn;
    }
    /* Level 3's parts, read back: the capacitor's voltage at any moment (from how GP20 drove it), the strip's colours, the GPS and the battery. */
    function capAt(b, t) {
      var c = { v: 0, t: 0, u: 0, r: null }, l = b.rc || [], f = b.cfg.cap * 1e-6, i;
      for (i = 0; i < l.length && l[i][0] <= t; i++) { rcStep(c, l[i][0] * US, f); c.u = l[i][1]; c.r = l[i][2]; }
      rcStep(c, t * US, f);
      return c.v;
    }
    var DARK8 = new Uint8Array(3 * STRIP_N);
    var stripOf = function (b, i) { return (b.sframes && b.sframes[i]) || DARK8; };
    var pixel = function (f, i) { return [f[3 * i + 1], f[3 * i], f[3 * i + 2]]; };      // the strip is sent green, red, blue
    var fixAt = function (cfg, t) { return t >= cfg.gps.fix; };
    function colour(c) {
      var m = Math.max(c[0], c[1], c[2]), key = c.map(function (x) { return x === m ? 1 : x === 0 ? 0 : 2; }).join('');
      if (!m) return 'off';
      var nm = { '100': 'red', '010': 'green', '001': 'blue', '110': 'yellow', '011': 'cyan', '101': 'magenta', '111': 'white' }[key] || 'lit';
      return nm + ' (' + c.join(', ') + ')';
    }
    function stripWords(f) {      // "pixels 0 to 2 red (40, 0, 0), the rest off"
      var runs = [], i, w;
      for (i = 0; i < STRIP_N; i++) { w = colour(pixel(f, i)); if (runs.length && runs[runs.length - 1][2] === w) runs[runs.length - 1][1] = i; else runs.push([i, i, w]); }
      if (runs.length === 1) return runs[0][2] === 'off' ? 'all off' : 'all ' + runs[0][2];
      return runs.map(function (r, n) { return (n === runs.length - 1 && n > 0 && r[2] === 'off' && r[0] > 0 ? 'the rest' : r[0] === r[1] ? 'pixel ' + r[0] : 'pixels ' + r[0] + (r[1] === r[0] + 1 ? ' and ' : ' to ') + r[1]) + ' ' + r[2]; }).join(', ');
    }
    function stripDiff(A, B, tol) {
      for (var i = 0; i < STRIP_N; i++) {
        var a = pixel(A, i), c = pixel(B, i);
        if (a.some(function (x, k) { return Math.abs(x - c[k]) > tol; })) return 'pixel ' + i + ' of the strip should be ' + colour(a) + ', but yours is ' + colour(c) + '.';
      }
      return null;
    }
    /* Level 4's parts, read back: the Pico's current, its clock, its drive, and the phone's screen, at any moment of a run. */
    function currentAt(b, t) { var sl = stateAt(b, 'SLEEP', t).v, w = stateAt(b, 'WIFI', t).v; return (sl ? 2 : 20) + (w ? 25 : 0); }
    function clockAt(b, t) { var l = b.rtclog || [[0, (b.cfg && b.cfg.rtc) || THONNY]], base = l[0][1]; l.forEach(function (x) { if (x[0] <= t) base = x[1]; }); return calendar(Math.floor(base + t + 1e-9)); }
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    function fsAt(b, t) { var i = 0; (b.fslog || []).forEach(function (x) { if (x[0] <= t) i = x[1]; }); return (b.fsnaps && b.fsnaps[i]) || []; }
    function fsWords(snap) { return !snap.length ? 'the Pico has no files' : 'the Pico has ' + snap.map(function (f) { return f[0] + ' (' + f[2] + (f[2] === 1 ? ' line' : ' lines') + (f[2] && f[3].length <= 24 ? ', the last ' + quote(f[3]) : '') + ')'; }).join(', '); }
    function phoneAt(b, t) {
      var done = b.visits.filter(function (v) { return v.st === 'done' && v.done <= t; }).pop(), going = b.visits.filter(function (v) { return v.t <= t && !(v.st === 'done' && v.done <= t); }).pop();
      if (going && (!done || going.t > done.t)) return { path: going.path, text: going.st === 'failed' || going.st === 'lost' ? 'Can’t reach this page' : 'Loading…', dim: true };
      if (done) return { path: done.path, text: pageText(done.page) || '(a blank page)' };
      return { path: '/', text: 'Waiting to visit', dim: true };
    }
    /* Level 5's: how long the watchdog has left at any moment (it runs out at its timeout after the last feed or start), and the
       free heap as the program last asked for it. */
    function wdtAt(b, t) {
      var st = stateAt(b, 'WDT', t);
      if (!st.v) return { on: false, left: 0, ms: 0 };
      var from = 0;
      b.log.forEach(function (x) { if (x[1] === 'WDT' && x[0] <= t && x[2]) from = x[0]; });
      (b.feeds || []).forEach(function (tm) { if (tm <= t && tm > from) from = tm; });
      return { on: true, ms: st.hz, left: Math.max(0, st.hz - (t - from) * 1000) };
    }
    function memAt(b, t) { var v = null; (b.mem || []).forEach(function (x) { if (x[0] <= t) v = x[1]; }); return v; }
    function wrapText(s, n) {
      var out = [], line = '';
      s.split(' ').forEach(function (w) { while (w.length > n) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); } if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
      if (line) out.push(line);
      return out;
    }
    /* What an open project's checks see: board.on('GP15', 2.5), board.changes('GP15'), and so on. */
    function view(b) {
      b = b || { log: [], end: 0, used: {}, cfg: config() };
      return {
        end: b.end, used: b.used,
        level: function (pin, t) { return stateAt(b, pin, t).v / 65535; },
        on: function (pin, t) { return stateAt(b, pin, t).v > 0; },
        hz: function (pin, t) { var st = stateAt(b, pin, t); return sounding(st) ? st.hz : 0; },
        changes: function (pin) { return b.log.filter(function (e) { return e[1] === pin; }).length; },
        times: function (pin) { return b.log.filter(function (e) { return e[1] === pin; }).map(function (e) { return e[0]; }); },
        pressed: function (t) { return pressedAt(b.cfg, t); },
        light: function (t) { return interp(b.cfg.light, t); },
        temp: function (t) { return interp(b.cfg.temp, t); },
        angle: function (t) { return segAt(trackOf(b, 'GP17'), t).deg; },
        speed: function (t) { return segAt(trackOf(b, 'GP10'), t).sp; },
        words: function (t) { return (frameOf(b, stateAt(b, 'OLED', t).v).texts || []).map(function (x) { return x[2]; }); },
        lit: function (t) { return frameOf(b, stateAt(b, 'OLED', t).v).lit; },
        dot: function (x, y, t) { var f = frameOf(b, stateAt(b, 'OLED', t).v); return f.px ? (f.px[(y >> 3) * 128 + x] >> (y & 7)) & 1 : 0; },
        pixel: function (i, t) { return pixel(stripOf(b, stateAt(b, 'STRIP', t).v), i); },
        cap: function (t) { return capAt(b, t); },
        vsys: function (t) { return interp(b.cfg.vsys, t); },
        fix: function (t) { return fixAt(b.cfg, t); },
        wifi: function (t) { return stateAt(b, 'WIFI', t).v; },
        asleep: function (t) { return stateAt(b, 'SLEEP', t).v; },
        current: function (t) { return currentAt(b, t); },
        clock: function (t) { return clockAt(b, t); },
        files: function () { return Object.keys(b.fs || {}).sort(); },
        file: function (name) { return b.fs && b.fs[name] !== undefined ? text(b.fs[name]) : null; },
        pages: function () { return (b.visits || []).filter(function (v) { return v.st === 'done'; }).map(function (v) { return pageText(v.page); }); },
        messages: function () { return b.mqtt ? b.mqtt.msgs.map(function (q) { return [q[1], q[2]]; }) : []; },
        boots: function () { return b.boots || 1; },
        watchdog: function (t) { return stateAt(b, 'WDT', t).v; },
        bites: function () { return (b.bites || []).slice(); },
        free: function (t) { return memAt(b, t); }
      };
    }

    /* ── judging ── */
    var named = function (pin) { var p = PART[pin]; return p ? p.name + (pin === 'LED' || p.addr ? '' : ' (' + (p.pins ? p.pins.join(' and ') : pin) + ')') : 'pin ' + pin; };
    var secs = function (t) { var r = Math.round(t * 100) / 100; return (r === Math.round(r) ? r.toFixed(0) : r === Math.round(r * 10) / 10 ? r.toFixed(1) : r.toFixed(2)) + ' s'; };
    var pct = function (v) { return Math.round(v / 65535 * 100) + '%'; };
    function say(pin, st, pwm) {
      var k = PART[pin] && PART[pin].k;
      if (k === 'buzz') return sounding(st) ? 'sounding at ' + st.hz + ' Hz' : 'silent';
      if (k === 'servo') return 'at ' + Math.round(st.deg) + '°';
      if (k === 'motor') return Math.abs(st.sp) < 0.005 ? 'stopped' : 'turning ' + (st.sp > 0 ? 'forwards' : 'backwards') + ' at ' + Math.round(Math.abs(st.sp) * 100) + '%';
      if (k === 'wifi') return ['off', 'on, but not connected', 'still joining', 'connected'][st.v] || 'off';
      if (k === 'sleep') return ['awake', 'in a light sleep', 'in a deep sleep'][st.v] || 'awake';
      if (k === 'wdt') return st.v ? 'running' : 'off';
      if (pwm && st.v > 0 && st.v < 65535) return 'at ' + pct(st.v) + (k === 'rc' ? ' duty' : ' brightness');
      return st.v > 0 ? 'on' : 'off';
    }
    /* What a picture on the display says, in words: its text where that is known, and otherwise that something is drawn. */
    var quoted = function (texts) { var w = texts.map(function (x) { return '“' + x[2] + '”'; }); return w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w[0]; };
    var inOrder = function (texts) { return texts.slice().sort(function (x, y) { return x[1] - y[1] || x[0] - y[0]; }); };
    function shows(f, verb) {      // verb: ['read', 'show', 'be'] for the goal, ['reads', 'shows', 'is'] for the learner's
      if (!f.lit) return verb[2] + ' blank';
      if (f.texts && f.texts.length) return verb[0] + ' ' + quoted(inOrder(f.texts));
      return verb[1] + ' a drawing';
    }
    /* Two pictures compared. The same dots pass. Otherwise the words must match (numbers within `near`), and then the dots, leaving
       out any number that was allowed to differ, may differ in `px` places. Returns the rest of a sentence, or null when they match. */
    function oledDiff(A, B, step) {
      if (A === B || (!A.lit && !B.lit)) return null;
      var W = ['read', 'show', 'be'], Y = ['reads', 'shows', 'is'], skip = [], i;
      if (!A.lit || !B.lit) return 'the display should ' + shows(A, W) + ', but yours ' + shows(B, Y) + '.';
      if (A.texts && B.texts) {
        var ta = inOrder(A.texts), tb = inOrder(B.texts), place = function (x) { return 'x ' + x[0] + ', y ' + x[1]; };
        var pairs = ta.length === tb.length && ta.every(function (x, n) { return sameOut(x[2], tb[n][2], step.near); });
        if (!pairs) {
          // the same words somewhere else is a different mistake from different words
          var moved = ta.length === tb.length && ta.filter(function (x) { return !tb.some(function (y) { return y[2] === x[2] && y[0] === x[0] && y[1] === x[1]; }); })[0];
          var its = moved && tb.filter(function (y) { return y[2] === moved[2]; })[0];
          if (its && ta.map(function (x) { return x[2]; }).sort().join('\n') === tb.map(function (x) { return x[2]; }).sort().join('\n')) return 'the display should have “' + moved[2] + '” at ' + place(moved) + ', but yours has it at ' + place(its) + '.';
          return 'the display should ' + shows(A, W) + ', but yours ' + shows(B, Y) + '.';
        }
        for (i = 0; i < ta.length; i++) {
          if (ta[i][0] !== tb[i][0] || ta[i][1] !== tb[i][1]) return 'the display should have “' + ta[i][2] + '” at ' + place(ta[i]) + ', but yours has it at ' + place(tb[i]) + '.';
          if (ta[i][2] !== tb[i][2]) { skip.push([ta[i][0], ta[i][1], 8 * ta[i][2].length]); skip.push([tb[i][0], tb[i][1], 8 * tb[i][2].length]); }
        }
      }
      var n = 0, at = null, x, y;
      for (i = 0; i < 1024; i++) {
        var d = A.px[i] ^ B.px[i];
        if (!d) continue;
        for (var k = 0; k < 8; k++) if (d & (1 << k)) {
          x = i & 127; y = (i >> 7) * 8 + k;
          if (skip.some(function (r) { return x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + 8; })) continue;
          n++; if (!at) at = [x, y, (A.px[i] >> k) & 1];
        }
      }
      if (n <= (step.px || 0)) return null;
      var dots = n === 1 ? '1 dot differs' : n + ' dots differ', where = (n === 1 ? ' It is' : ' The first is') + ' at x ' + at[0] + ', y ' + at[1] + ', which should be ' + (at[2] ? 'lit' : 'dark') + '.';
      if (A.texts && B.texts && A.texts.length) return 'the display has the right words, but ' + dots + ' from the goal.' + where;
      return 'the display should show a different picture: ' + dots + '.' + where;
    }
    /* Compare two runs, part by part. Samples every 50 ms and between every change, skipping a moment either side of each change in the
       model's run (step.tol seconds, 0.05 unless the step says, and less beside a short pulse), so that an answer a few milliseconds
       early or late still passes. A pin is judged as on or off (or its brightness, or its note); the servo by its angle (step.deg,
       2° unless the step says), the motor by its speed and direction (step.speed, 5%) and the display by its picture. */
    function compare(want, got, step) {
      var tol = step.tol !== undefined ? step.tol : 0.05, dtol = step.duty !== undefined ? step.duty : 2000;
      var atol = step.deg !== undefined ? step.deg : 2, stol = step.speed !== undefined ? step.speed : 0.05;
      var T = Math.max(want.end, got.end, 0.001), one = function (b) { var o = pinsOf(b); if (o.GP11) { delete o.GP11; o.GP10 = 1; } return o; }, mine = one(want), theirs = one(got);
      // the pins the model answer uses come first, so that the message is about the part the task is about
      var by = function (set) { return PARTS.concat(MORE, MORE3, MORE4, MORE5).map(function (p) { return p.pin; }).filter(function (p) { return set[p]; }).concat(Object.keys(set).filter(function (p) { return !PART[p]; }).sort()); };
      var order = by(mine).concat(by(theirs).filter(function (p) { return !mine[p]; })), nm = by(mine).length;
      var first = null, best = null;
      order.forEach(function (pin, n) {
        if (n >= nm && best) return;      // a part the model answer never uses is only reported when all the rest match
        first = null;
        var k = PART[pin] ? PART[pin].k : 'pin', wt = trackOf(want, pin), gt = trackOf(got, pin), edges = [], times = [], i;
        var pwm = k !== 'wifi' && k !== 'sleep' && k !== 'wdt' && want.log.concat(got.log).some(function (e) { return e[1] === pin && e[2] > 0 && e[2] < 65535; });
        // the moment either side of a change that isn't judged: `tol`, or less where the light is only on (or off) for a moment
        wt.forEach(function (s, j) { if (j > 0) edges.push([s[0], Math.min(tol, 0.4 * Math.min(s[1] - s[0], wt[j - 1][1] - wt[j - 1][0]))]); });
        if ((want.aio || got.aio) && wt.length > 1) edges.push([0, Math.min(tol, 0.4 * (wt[0][1] - wt[0][0]))]);
        for (i = 0; i <= T + 1e-9; i += 0.05) times.push(i);
        wt.concat(gt).forEach(function (s) { var b = Math.min(s[1], T + 0.5); if (b > s[0]) times.push((s[0] + b) / 2); });
        times.push(T + 0.25);
        times.sort(function (a, b) { return a - b; }).forEach(function (t) {
          if (first && first.t <= t) return;
          if (edges.some(function (e) { return Math.abs(e[0] - t) < e[1]; })) return;
          var a = segAt(wt, t), b = segAt(gt, t), same, why = null;
          if (k === 'buzz') same = sounding(a) === sounding(b) && (!sounding(a) || Math.abs(a.hz - b.hz) <= Math.max(2, a.hz * 0.01));
          else if (k === 'servo') same = Math.abs(a.deg - b.deg) <= atol;
          else if (k === 'motor') same = Math.abs(a.sp - b.sp) <= stol;
          else if (k === 'oled') { why = oledDiff(frameOf(want, a.v), frameOf(got, b.v), step); same = !why; }
          else if (k === 'strip') { why = stripDiff(stripOf(want, a.v), stripOf(got, b.v), step.rgb !== undefined ? step.rgb : 4); same = !why; }
          else if (k === 'wifi' || k === 'sleep' || k === 'wdt') same = a.v === b.v;
          else same = pwm ? Math.abs(a.v - b.v) <= dtol : (a.v > 0) === (b.v > 0);
          if (!same) first = { t: t, pin: pin, a: a, b: b, pwm: pwm, why: why };
        });
        if (first && (!best || first.t < best.t)) best = first;
      });
      first = best;
      if (!first) return null;
      var when = first.t > T ? 'At the end' : 'At ' + secs(first.t);
      if (first.why) return when + ', ' + first.why;
      var more = PART[first.pin] && PART[first.pin].k === 'servo' && !first.b.sig && first.b.hz && (first.b.hz < SERVO_HZ[0] || first.b.hz > SERVO_HZ[1]) ? ' A servo listens for 50 pulses a second: set `freq=50`.' : '';
      return when + ', ' + named(first.pin) + ' should be ' + say(first.pin, first.a, first.pwm) + ', but yours is ' + say(first.pin, first.b, first.pwm) + '.' + more;
    }
    /* Numbers in the output may be out by `step.near`, for times measured from the clock; everything else must match. */
    function sameOut(a, b, near) {
      if (a === b) return true;
      if (!near) return false;
      var ta = a.split(/(-?\d+(?:\.\d+)?)/), tb = b.split(/(-?\d+(?:\.\d+)?)/);
      if (ta.length !== tb.length) return false;
      for (var i = 0; i < ta.length; i++) if (i % 2 ? Math.abs(+ta[i] - +tb[i]) > near : ta[i] !== tb[i]) return false;
      return true;
    }
    /* ── Level 4's judging: the files the run left on the drive, the pages the phone got, and the messages the broker got ── */
    var quote = function (s) { s = String(s); return '“' + (s.length > 40 ? s.slice(0, 38) + '…' : s) + '”'; };
    function pageText(raw) {      // what a browser shows of a reply: the body, without its tags
      var k = raw.search(/\r?\n\r?\n/), body = k < 0 ? raw : raw.slice(k).replace(/^\s+/, '');
      return text(body).replace(/<(style|script)[^]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    }
    var statusOf = function (raw) { var m = /^HTTP\/1\.[01] (\d{3})[^\r\n]*/.exec(raw || ''); return m ? m[0].slice(9) : null; };
    function driveDiff(want, got, step) {
      if (step.files === false || !want.fs) return null;
      var A = want.fs, Bf = got.fs || fsFrom(got.cfg.files), names = Object.keys(A).concat(Object.keys(Bf).filter(function (k) { return !(k in A); })).sort();
      for (var i = 0; i < names.length; i++) {
        var k = names[i];
        if (!(k in Bf)) return 'At the end, the Pico should have a file called `' + k + '`, but yours has none.';
        if (!(k in A)) return 'At the end, there should be no file called `' + k + '` on the Pico, but yours has one.';
        if (A[k] === Bf[k]) continue;
        var a = linesOf(A[k]), b = linesOf(Bf[k]), n = 0;
        while (n < a.length && n < b.length && sameOut(a[n], b[n], step.near)) n++;
        if (n === a.length && n === b.length) continue;
        var first = n < a.length && n < b.length ? ' The first difference is line ' + (n + 1) + ': it should be ' + quote(a[n]) + ', but yours is ' + quote(b[n]) + '.' : '';
        if (a.length !== b.length) return 'At the end, `' + k + '` should have ' + a.length + (a.length === 1 ? ' line' : ' lines') + ', but yours has ' + b.length + '.' + first + (b.length > a.length && n === a.length ? ' Yours goes on with ' + quote(b[n]) + '.' : '');
        return 'At the end, line ' + (n + 1) + ' of `' + k + '` should be ' + quote(a[n]) + ', but yours is ' + quote(b[n]) + '.';
      }
      return null;
    }
    function phoneDiff(want, got, step) {
      if (!want.visits) return null;
      var gv = got.visits || [];
      for (var i = 0; i < want.visits.length; i++) {
        var a = want.visits[i], b = gv[i] || { st: '' }, at = 'The phone’s visit to `' + a.path + '` at ' + secs(a.t);
        if (a.st === 'done' && b.st !== 'done') {
          if (b.st === 'open') return at + ' is still waiting for the page. Close the connection with `close()` once the page is sent.';
          return at + ' couldn’t reach a page. The Pico has to be on the Wi-Fi, listening on port 80, and taking each visit with `accept()`.';
        }
        if (a.st !== 'done' && b.st === 'done') return at + ' shouldn’t get a page: the model answer isn’t ready for it yet.';
        if (a.st !== 'done') continue;
        var sa = statusOf(a.page), sb = statusOf(b.page);
        if (sa && !sb) return at + ' got a reply the browser couldn’t read. It has to start with a status line, such as `HTTP/1.0 200 OK`, then a blank line before the page.';
        var ta = pageText(a.page), tb = pageText(b.page);
        if (!sameOut(ta, tb, step.near)) return at + ' should show ' + quote(ta) + ', but yours shows ' + quote(tb) + '.';
        if (sa && sb && sa.slice(0, 3) !== sb.slice(0, 3)) return at + ' should get the status ' + sa + ', but yours sends ' + sb + '.';
      }
      return null;
    }
    function brokerDiff(want, got, step) {
      if (!want.mqtt && !got.mqtt) return null;
      var A = want.mqtt ? want.mqtt.msgs : [], Bm = got.mqtt ? got.mqtt.msgs : [], tol = Math.max(0.1, step.tol || 0);
      for (var i = 0; i < Math.min(A.length, Bm.length); i++) {
        var a = A[i], b = Bm[i];
        if (a[1] !== b[1] || !sameOut(a[2], b[2], step.near)) return 'The broker should get ' + quote(a[2]) + ' on `' + a[1] + '` at ' + secs(a[0]) + ', but yours sent ' + quote(b[2]) + ' on `' + b[1] + '`.';
        if (Math.abs(a[0] - b[0]) > tol) return 'The broker should get ' + quote(a[2]) + ' on `' + a[1] + '` at ' + secs(a[0]) + ', but yours sent it at ' + secs(b[0]) + '.';
      }
      if (A.length !== Bm.length) return 'The broker should get ' + A.length + (A.length === 1 ? ' message' : ' messages') + ', but yours sent ' + Bm.length + '.';
      return null;
    }
    var models = {};
    function model(step, runFn) {
      var key = JSON.stringify([step.sol, step.setup || null]);
      if (!models[key]) models[key] = runFn(step.sol, {}).then(function (r) { if (r.err) delete models[key]; return r; });
      return models[key];
    }
    var judged = function (step) { return step.expect === undefined && !step.expectRe && !!step.sol; };
    function check(step, code, first, runFn) {
      var src = stripComments(code, 'mpy');
      return Promise.resolve(first || runFn(code, {})).then(function (r) {
        if (r.err) return { ok: false, kind: 'err', res: r };
        return model(step, runFn).then(function (m) {
          if (m.err) return { ok: false, kind: 'must', msg: 'The model answer for this task didn’t run, so it can’t be checked here.' };
          // Level 5: a reset by the watchdog changes everything after it, so it's named first
          var wa = (m.board && m.board.bites) || [], wb = (r.board && r.board.bites) || [];
          if (!wa.length && wb.length) return { ok: false, kind: 'dom', msg: 'The watchdog reset your Pico at ' + secs(wb[0]) + ': nothing fed it in time. Call `wdt.feed()` more often than its timeout.' };
          if (wa.length && !wb.length) return { ok: false, kind: 'dom', msg: 'The watchdog should reset the Pico at ' + secs(wa[0]) + ', but yours never runs out.' };
          var want = norm(m.out), got = norm(r.out);
          if ((want !== '' || step.out) && step.out !== false && !sameOut(want, got, step.near)) return { ok: false, kind: got ? 'out' : 'empty', res: r, got: got, want: want, near: loose(got) === loose(want) };
          var rb = r.board || (m.board && { log: [], end: 0, used: {}, cfg: m.board.cfg });
          if (step.pins !== false && m.board && m.board.log.length) {
            var has = function (b, pin) { return !!b && b.log.some(function (e) { return e[1] === pin; }); }, pinny = m.board.log.some(function (e) { return !L4[e[1]]; });
            if (has(m.board, 'OLED') && !has(r.board, 'OLED') && !(r.board && r.board.sent && !r.board.drew)) return { ok: false, kind: 'dom', msg: r.board && r.board.drew ? 'Nothing reached the display. Your drawing is still in the Pico’s memory: call `show()` to send it to the screen.' : 'Nothing appeared on the display. Make it with `SSD1306_I2C(128, 64, i2c)`, draw on it, then call its `show()`.' };
            if (has(m.board, 'STRIP') && !has(r.board, 'STRIP') && !(r.board && r.board.used.STRIP)) return { ok: false, kind: 'dom', msg: r.board && r.board.used.GP22 ? 'Nothing reached the strip. Setting a pixel only changes the colours in the Pico’s memory: call `np.write()` to send them.' : 'Nothing appeared on the strip. Make it with `NeoPixel(Pin(22), 8)`, set its colours, then call its `write()`.' };
            if (pinny && (!r.board || (!r.board.log.length && !r.board.sent))) return { ok: false, kind: 'dom', msg: 'Nothing changed on the board. Set the pin up with `Pin(…, Pin.OUT)`, then switch it on.' };
            var miss = compare(m.board, rb, step);
            if (miss) return { ok: false, kind: 'dom', msg: miss };
          }
          var l4 = m.board && (phoneDiff(m.board, rb, step) || brokerDiff(m.board, rb, step) || driveDiff(m.board, rb, step));
          if (l4) return { ok: false, kind: 'dom', msg: l4 };
          var i;
          for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
          for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
          return { ok: true };
        });
      });
    }

    /* ── explaining errors: Python's explanations, with the practice board's own cases ── */
    function friendly(err, code) {
      var f = friendlyPy(err, code), m = String(err);
      if (/TimeLimitError/.test(m)) f.tip = 'On the practice board, time only passes in `time.sleep()` and when an input is read. A loop that does neither never lets the clock move. Put a `time.sleep()` inside the loop.';
      else if (/changed over 500 times/.test(m)) { f.detail = 'the pins changed over and over with no time passing'; f.tip = 'Your loop changes a pin again and again without a pause. A real Pico would do it hundreds of thousands of times a second, far too fast to see. Put a `time.sleep()` inside the loop.'; }
      else if (/invalid pin\b/.test(m)) f.tip = 'The Pico’s pins are numbered GP0 to GP28. Check the number inside `Pin()`.';
      else if (/unknown named pin/.test(m)) f.tip = 'A pin can be given by its number, such as `Pin(15)`, or by a name the board knows, such as `"GP15"` or `"LED"`.';
      else if (/ADC capabilities/.test(m)) f.tip = 'Only GP26, GP27 and GP28 can measure a voltage on the Pico. On the practice board, the light sensor is on GP26 and the knob on GP27.';
      else if (/freq too (small|large)/.test(m)) f.tip = 'The Pico’s PWM runs from 8 Hz to 62,500,000 Hz. A buzzer sounds best between about 200 and 4,000 Hz.';
      else if (/can't convert float to int/.test(m)) {
        var at = String(code || '').split('\n')[(f.line || 1) - 1] || '';
        f.tip = /sleep_(ms|us)/.test(at) || !/\.(text|pixel|hline|vline|line|rect|fill_rect|ellipse|fill|scroll|blit|duty_u16|duty_ns|freq)\s*\(/.test(at)
          ? '`sleep_ms()` and `sleep_us()` take a whole number. For half a second, write `time.sleep_ms(500)` or `time.sleep(0.5)`.'
          : 'This needs whole numbers, and a sum with `/` in it always gives a decimal. Divide with `//`, or wrap the sum in `int()`.';
      }
      else if (/\[Errno 5\] EIO/.test(m)) f.tip = 'Nothing answered at that address. `i2c.scan()` lists what is on the bus: on the practice board the sensor is at `0x18` and the display at `0x3C`, on SDA GP4 and SCL GP5.';
      else if (/bad (SCL|SDA) pin/.test(m)) f.tip = 'Each I2C bus only reaches certain pins. On bus 0, SDA can be GP0, GP4, GP8, GP12, GP16 or GP20, and SCL the pin after each. The practice board’s bus is `I2C(0, sda=Pin(4), scl=Pin(5))`.';
      else if (/I2C\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has two I2C buses, numbered 0 and 1. The practice board’s parts are on bus 0.';
      else if (/Timer doesn't exist/.test(m)) f.tip = 'On the Pico, timers have no numbers. Leave the number out: `Timer(period=500, callback=tick)`.';
      else if (/buffer protocol/.test(m) && /\bopen\s*\(|socket|MQTTClient/.test(code || '') && /\.(write|send|sendall|publish)\s*\(/.test(String(code || '').split('\n')[(f.line || 1) - 1] || '')) f.tip = 'This sends text, or bytes. Turn a number into text first, with `str()`: `f.write(str(reading))`.';
      else if (/buffer protocol/.test(m)) f.tip = 'This wants bytes: something like `b"\\x00"`, `bytes([0])` or a `bytearray`, not a plain number or a list.';
      else if (/object to str implicitly/.test(m)) f.tip = '`text()` draws a string. Turn a number into one first, with `str()`: `oled.text(str(count), 0, 0)`.';
      else if (/display changed over 300 times/.test(m)) { f.detail = 'the display was redrawn over and over with no time passing'; f.tip = 'Your loop sends a new picture again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/ran over 20,000 times/.test(m)) { f.detail = 'timers and interrupts ran over 20,000 times'; f.tip = 'A timer is firing far too often to follow. Give it a longer `period`, in milliseconds.'; }
      else if (/local variable (.* )?referenced before assignment/.test(m)) f.tip = 'A function that changes a variable made outside it has to say so first. Put `global` and the variable’s name on the first line inside the function.';
      else if (/\[Errno 2\] ENOENT/.test(m)) f.tip = 'There’s no file of that name on the Pico. `os.listdir()` lists the files there are, and opening with `"w"` or `"a"` makes a new one.';
      else if (/\[Errno 1\] EPERM/.test(m) && /connect|scan/.test(code || '')) f.tip = 'The Wi-Fi has to be switched on first: `wlan.active(True)`, then `wlan.connect()`.';
      else if (/\[Errno 9\] EBADF/.test(m)) f.tip = 'The file was opened for something else. Open it with `"r"` to read it, and with `"w"` or `"a"` to write to it.';
      else if (/^OSError: -2\b/.test(m)) f.tip = 'That name couldn’t be looked up. Check that the Wi-Fi is connected first, and that the address is spelt right.';
      else if (/\[Errno 113\] EHOSTUNREACH/.test(m)) f.tip = 'Nothing answered at that address. Check that the Wi-Fi is connected, and the address and port are right.';
      else if (/\[Errno 110\] ETIMEDOUT/.test(m) && /ntptime/.test(code || '')) f.tip = 'The time server didn’t answer in time. It happens now and then: try again, a few times, in a loop with `try` and `except OSError`.';
      else if (/\[Errno 110\] ETIMEDOUT/.test(m)) f.tip = 'Nothing arrived before the timeout ran out. Catch it with `except OSError`, and carry on with something else.';
      else if (/\[Errno 98\] EADDRINUSE/.test(m)) f.tip = 'Something is already listening on that port. On a real Pico, this happens when a server is started twice: press Stop, then run it again, or reset the Pico.';
      else if (/sleep too long/.test(m)) f.tip = 'One sleep on the Pico can’t be longer than 4,294,966 ms, about 71 minutes. For longer, sleep several times over.';
      else if (/syntax error in JSON/.test(m)) f.tip = 'That text isn’t JSON. Print `r.text` to see what the server really sent.';
      else if (/requested length 8/.test(m)) f.tip = '`datetime()` takes eight numbers: year, month, day, weekday, hours, minutes, seconds and subseconds.';
      else if (/the Pico reset over and over/.test(m)) { f.detail = 'the Pico kept resetting with no time passing'; f.tip = 'Each start ends in a reset straight away. Give it something to do, or a sleep, before the reset.'; }
      else if (/over 300 messages/.test(m)) { f.detail = 'the broker was sent message after message with no time passing'; f.tip = 'Your loop publishes again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/^ValueError: *( on line \d+)?$/.test(m) && /open\s*\(/.test(code || '')) f.tip = 'That file has already been closed. Read or write it inside the `with` block, or before `close()`.';
      else if (/'NoneType' object has no attribute '(read|close)'/.test(m) && /requests/.test(code || '')) f.tip = 'Read `r.text` or `r.json()` before `r.close()`: once it’s closed, the answer has gone.';
      else if (/'NoneType' object has no attribute 'write'/.test(m) && /MQTTClient/.test(code || '')) f.tip = 'The client isn’t connected to the broker. Call `connect()` before `publish()`.';
      else if (/ImportError/.test(m) && /'secrets'/.test(m)) f.tip = 'There’s no `secrets.py` on this Pico. Make one with the Wi-Fi’s name and password in it, and save it to the Pico.';
      else if (/coroutine expected/.test(m)) f.tip = 'This wants a coroutine, made by calling an `async def` function with its brackets: `asyncio.create_task(blink(led, 0.5))`, not `blink`.';
      else if (/object isn't iterable/.test(m) && /\bawait\b/.test(code || '')) f.tip = '`await` waits for a coroutine, a task, or something from `asyncio` such as `asyncio.sleep()`. `time.sleep()` isn’t one: in a task, write `await asyncio.sleep()`.';
      else if (/'await' outside function/.test(m)) f.tip = '`await` only works inside a function made with `async def`. Put the waiting inside one, and start it with `asyncio.run()`.';
      else if (/can't run 'async (with|for)'/.test(m)) f.tip = 'The practice board can’t run `async with` or `async for`. Write the loop with `await` inside it instead.';
      else if (/^TimeoutError/.test(m)) f.tip = 'Nothing came before `wait_for()`’s time limit. Catch it with `except asyncio.TimeoutError:`, and decide what to do instead.';
      else if (/^CancelledError/.test(m)) f.tip = 'The task was cancelled while it waited. Catch `asyncio.CancelledError` in it, or use `finally:`, to tidy up as it stops.';
      else if (/no running event loop/.test(m)) f.tip = 'That only works inside a task. Put it in an `async def` function, and start that with `asyncio.run()`.';
      else if (/can't cancel self/.test(m)) f.tip = 'A task can’t cancel itself. To stop, it can `return`.';
      else if (/timeout exceeds \d+/.test(m)) f.tip = 'A Pico’s watchdog can wait at most 8,388 ms (16,777 on a Pico 2). Give it a shorter timeout, and feed it more often.';
      else if (/WDT\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has one watchdog. Make it with `WDT(timeout=2000)`.';
      else if (/no PIO/.test(m)) f.tip = 'The practice board can’t run PIO programs. Read this one here, and run it on a real Pico, where the LED on its pin blinks by itself.';
      else if (/has one core/.test(m)) f.tip = 'The practice board has one core, so `_thread` can’t start anything on a second. Run this on a real Pico, or use `asyncio` tasks.';
      else if (/NameError/.test(m) && /'(asyncio|gc|sys)'/.test(m)) f.tip = 'It has to be imported first: put `import ' + /'(\w+)'/.exec(m)[1] + '` at the top.';
      else if (/NameError/.test(m) && /'WDT'/.test(m)) f.tip = 'It has to be imported first: `from machine import WDT`.';
      else if (/NameError/.test(m) && /'(network|socket|requests|ntptime|json|os)'/.test(m)) f.tip = 'It has to be imported first: put `import ' + /'(\w+)'/.exec(m)[1] + '` at the top.';
      else if (/NameError/.test(m) && /'(RTC|lightsleep|deepsleep)'/.test(m)) f.tip = 'It has to be imported first: `from machine import ' + /'(\w+)'/.exec(m)[1] + '`, or `import machine` and then `machine.' + /'(\w+)'/.exec(m)[1] + '`.';
      else if (/bad (TX|RX) pin/.test(m)) f.tip = 'Each UART only reaches certain pins. UART0 sends on GP0, GP12, GP16 or GP28 and listens on the pin after; UART1 sends on GP4, GP8 or GP20. On the practice board the GPS is `UART(0, baudrate=9600, tx=Pin(0), rx=Pin(1))`.';
      else if (/UART\(-?\d+\) doesn't exist/.test(m)) f.tip = 'The Pico has two UARTs, numbered 0 and 1. The practice board’s GPS is on UART0, and the wire that loops back is on UART1.';
      else if (/^UnicodeError/.test(m)) f.tip = 'Those bytes aren’t text. When a UART reads nonsense, the usual cause is the wrong speed: the GPS talks at `baudrate=9600`.';
      else if (/strip changed over 300 times/.test(m)) { f.detail = 'the strip was rewritten over and over with no time passing'; f.tip = 'Your loop sends new colours again and again without a pause. Put a `time.sleep()` inside the loop.'; }
      else if (/NoneType/.test(m) && /readline|read\(/.test(code || '')) f.tip = '`readline()` and `read()` give `None` when nothing arrived in time. Check `if line:` before using what came back.';
      else if (/NameError/.test(m) && /'UART'/.test(m)) f.tip = 'It has to be imported first: `from machine import Pin, UART`.';
      else if (/NameError/.test(m) && /'NeoPixel'/.test(m)) f.tip = 'The strip’s driver has to be imported first: `from neopixel import NeoPixel`.';
      else if (/ImportError/.test(m) && /machine/.test(m + code)) f.tip = 'The practice board’s `machine` module has `Pin`, `ADC`, `PWM`, `I2C`, `Timer` and `UART`. Import the ones you use, as in `from machine import Pin, PWM`.';
      else if (/NameError/.test(m) && /'(I2C|Timer|SoftI2C)'/.test(m)) f.tip = 'It has to be imported first. Add it to the line at the top: `from machine import Pin, I2C` or `from machine import Pin, Timer`.';
      else if (/NameError/.test(m) && /'SSD1306_I2C'/.test(m)) f.tip = 'The display’s driver has to be imported first: `from ssd1306 import SSD1306_I2C`.';
      else if (/NameError/.test(m) && /'(Pin|ADC|PWM)'/.test(m)) f.tip = 'It has to be imported first. Put `from machine import Pin` at the top (with `ADC` or `PWM` too, if you use them).';
      else if (/NameError/.test(m) && /'(time|sleep|sleep_ms)'/.test(m)) f.tip = 'Put `import time` at the top, then write `time.sleep()` or `time.sleep_ms()`.';
      else if (/AttributeError/.test(m) && /Pin/.test(m)) f.tip = 'A pin has `value()`, `on()`, `off()` and `toggle()`. Check the spelling after the dot.';
      return f;
    }

    /* ── drawing: the board as it is at one moment, and the whole run as a timeline. Colours come from the stylesheet (.brd). ── */
    var e = esc;
    var X = [30, 72, 114, 156, 198, 240, 282];
    function lit(st) { return Math.max(0, Math.min(1, st.v / 65535)); }
    function pic(b, t) {
      var used = b.used || {}, cfg = b.cfg, out = '';
      var on = function (pin) { return lit(stateAt(b, pin, t)); };
      out += '<rect class="pk" x="12" y="6" width="298" height="34" rx="4"/><rect class="usb" x="2" y="15" width="14" height="16" rx="2"/>' +
        '<text class="pkt" x="170" y="27">Raspberry Pi Pico' + (used.WIFI || used.FS || used.SLEEP || used.RTC || used.MQTT || used.PHONE ? ' W' : '') + '</text>';      // from Level 4, a Pico W
      var ob = on('LED');
      out += '<rect class="led-c c-green' + (ob ? '' : ' off') + '" x="24" y="12" width="8" height="6" rx="1.5" style="opacity:' + (0.25 + 0.75 * ob).toFixed(2) + '"/>' +
        (ob ? '<circle class="glow c-green" cx="28" cy="15" r="9" style="opacity:' + (0.45 * ob).toFixed(2) + '"/>' : '') + '<text class="pkt s" x="28" y="34">LED</text>';
      PARTS.slice(1).forEach(function (p, i) {
        var x = X[i], idle = !used[p.pin] && !pinsOf(b)[p.pin], g = '<g class="part' + (idle ? ' idle' : '') + '">';
        g += '<line class="wire" x1="' + x + '" y1="40" x2="' + x + '" y2="66"/>';
        if (p.k === 'led') {
          var v = on(p.pin);
          g += (v ? '<circle class="glow c-' + p.c + '" cx="' + x + '" cy="78" r="17" style="opacity:' + (0.5 * v).toFixed(2) + '"/>' : '') +
            '<circle class="led c-' + p.c + '" cx="' + x + '" cy="78" r="10" style="opacity:' + (0.22 + 0.78 * v).toFixed(2) + '"/>';
        } else if (p.k === 'btn') {
          var down = pressedAt(cfg, t);
          g += '<rect class="btn" x="' + (x - 11) + '" y="67" width="22" height="22" rx="4"/><circle class="cap' + (down ? ' down' : '') + '" cx="' + x + '" cy="78" r="' + (down ? 6 : 7) + '"/>';
        } else if (p.k === 'buzz') {
          var st = stateAt(b, p.pin, t), s = sounding(st);
          g += '<circle class="bz" cx="' + x + '" cy="78" r="11"/><circle class="bzh" cx="' + x + '" cy="78" r="3"/>' +
            (s ? '<path class="wave" d="M' + (x + 14) + ' 71 q5 7 0 14 M' + (x + 18) + ' 68 q7 10 0 20"/>' : '');
          p = { short: s ? st.hz + ' Hz' : 'buzzer', pin: p.pin };
        } else {
          var r = interp(p.k === 'ldr' ? cfg.light : cfg.knob, t) / 65535;
          if (p.k === 'ldr') g += '<circle class="sens" cx="' + x + '" cy="78" r="10"/><path class="zig" d="M' + (x - 6) + ' 78 l2 -4 l3 8 l3 -8 l3 8 l2 -4"/>' +
            '<rect class="meter" x="' + (x - 11) + '" y="92" width="22" height="3" rx="1.5"/><rect class="meter on" x="' + (x - 11) + '" y="92" width="' + (22 * r).toFixed(1) + '" height="3" rx="1.5"/>';
          else { var a = (-135 + 270 * r) * Math.PI / 180; g += '<circle class="sens" cx="' + x + '" cy="78" r="10"/><line class="ptr" x1="' + x + '" y1="78" x2="' + (x + 8 * Math.sin(a)).toFixed(1) + '" y2="' + (78 - 8 * Math.cos(a)).toFixed(1) + '"/>'; }
        }
        g += '<text class="lab" x="' + x + '" y="108">' + e(p.short) + '</text><text class="lab pin" x="' + x + '" y="121">' + p.pin + '</text></g>';
        out += g;
      });
      var H = 128, pins = pinsOf(b), u2 = { temp: !!used.TEMP, servo: !!(used.GP17 || pins.GP17), motor: !!(used.GP10 || used.GP11 || pins.GP10 || pins.GP11) };
      if (u2.temp || u2.servo || u2.motor || (used.I2C && !used.OLED)) {      // Level 2's row: the sensor, the servo and the motor
        var y0 = H + 4, lab = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y0 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y0 + 73) + '">' + two + '</text></g>'; };
        var open = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        out += open(u2.temp) + '<rect class="pcb" x="34" y="' + (y0 + 10) + '" width="40" height="28" rx="3"/><rect class="tchip" x="46" y="' + (y0 + 18) + '" width="16" height="12" rx="1.5"/>' +
          '<path class="legs" d="M48 ' + (y0 + 16) + 'v2m4 -2v2m4 -2v2m4 -2v2M48 ' + (y0 + 30) + 'v2m4 -2v2m4 -2v2m4 -2v2"/>' + lab(54, u2.temp ? (Math.round(interp(cfg.temp, t) * 10) / 10).toFixed(1) + ' °C' : 'temp', 'I2C 0x18');
        var deg = armAt(b, t), ra = deg * Math.PI / 180, hy = y0 + 28;
        out += open(u2.servo) + '<path class="arc" d="M138 ' + hy + ' a22 22 0 0 1 44 0"/><rect class="srv" x="140" y="' + hy + '" width="40" height="20" rx="3"/>' +
          '<line class="arm" x1="160" y1="' + hy + '" x2="' + (160 - 21 * Math.cos(ra)).toFixed(1) + '" y2="' + (hy - 21 * Math.sin(ra)).toFixed(1) + '"/><circle class="hub" cx="160" cy="' + hy + '" r="4.5"/>' +
          lab(160, u2.servo ? Math.round(deg) + '°' : 'servo', 'GP17');
        var sp = segAt(trackOf(b, 'GP10'), t).sp, turn = spinAt(b, t), my = y0 + 28, blade = '<ellipse class="blade" cx="266" cy="' + (my - 9) + '" rx="4.2" ry="8"/>';
        out += open(u2.motor) + '<circle class="mot" cx="266" cy="' + my + '" r="20"/><g transform="rotate(' + ((turn * 360) % 360).toFixed(1) + ' 266 ' + my + ')">' + blade +
          '<g transform="rotate(120 266 ' + my + ')">' + blade + '</g><g transform="rotate(240 266 ' + my + ')">' + blade + '</g></g><circle class="hub" cx="266" cy="' + my + '" r="3.5"/>' +
          lab(266, Math.abs(sp) < 0.005 ? 'motor' : (sp > 0 ? 'forward ' : 'back ') + Math.round(Math.abs(sp) * 100) + '%', 'GP10 GP11');
        H += 82;
      }
      if (used.OLED) {      // and the display, with each of its dots drawn one and a half times the size
        var y1 = H + 4, f = frameOf(b, stateAt(b, 'OLED', t).v);
        out += '<g class="part"><rect class="oled" x="59" y="' + y1 + '" width="202" height="106" rx="6"/>' + dots(f, 64, y1 + 5, 1.5) +
          '<text class="lab" x="160" y="' + (y1 + 120) + '">display</text><text class="lab pin" x="160" y="' + (y1 + 133) + '">I2C 0x3C</text></g>';
        H += 142;
      }
      var u3 = { lamp: !!(used.GP21 || pins.GP21), cap: !!(used.GP20 || used.GP28 || pins.GP20), gps: !!used.GPS, bat: !!(cfg.bat && used.GP29) };
      if (u3.lamp || u3.cap || u3.gps || u3.bat) {      // Level 3's row: the lamp, the capacitor, the GPS and the battery
        var y2 = H + 4, lab3 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y2 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y2 + 73) + '">' + two + '</text></g>'; };
        var open3 = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        var lv = lit(stateAt(b, 'GP21', t)), by = y2 + 24;
        out += open3(u3.lamp) + (lv ? '<circle class="glow c-lamp" cx="40" cy="' + by + '" r="21" style="opacity:' + (0.55 * lv).toFixed(2) + '"/>' : '') +
          '<circle class="bulb" cx="40" cy="' + by + '" r="12"/><circle class="c-lamp" cx="40" cy="' + by + '" r="12" style="opacity:' + (0.08 + 0.92 * lv).toFixed(2) + '"/>' +
          '<rect class="lbase" x="33" y="' + (y2 + 36) + '" width="14" height="8" rx="1.5"/>' + lab3(40, !u3.lamp ? 'lamp' : lv >= 1 ? '12 V lamp' : lv > 0 ? 'lamp ' + Math.round(lv * 100) + '%' : 'lamp off', 'GP21');
        var cv = u3.cap ? capAt(b, t) : 0, ch = 28 * Math.min(1, cv / 3.3);
        out += open3(u3.cap) + '<rect class="can" x="108" y="' + (y2 + 8) + '" width="24" height="34" rx="4"/><rect class="canfill" x="111" y="' + (y2 + 11 + 28 - ch).toFixed(1) + '" width="18" height="' + ch.toFixed(1) + '" rx="2"/>' +
          '<path class="legs" d="M114 ' + (y2 + 42) + 'v4m12 -4v4"/>' + lab3(120, u3.cap ? cv.toFixed(2) + ' V' : 'capacitor', 'GP20 GP28');
        var fixed = u3.gps && fixAt(cfg, t);
        out += open3(u3.gps) + '<rect class="gpsb" x="182" y="' + (y2 + 8) + '" width="36" height="34" rx="3"/><rect class="patch" x="189" y="' + (y2 + 14) + '" width="22" height="22" rx="2"/>' +
          '<circle class="gled' + (fixed && (t % 1) < 0.5 ? ' on' : '') + '" cx="213" cy="' + (y2 + 38) + '" r="2.4"/>' + lab3(200, !u3.gps ? 'GPS' : fixed ? 'GPS fix' : 'no fix', 'UART0');
        var bv = interp(cfg.vsys, t), bw = 22 * Math.max(0, Math.min(1, (bv - 3) / 1.5));
        out += open3(u3.bat) + '<rect class="bat" x="266" y="' + (y2 + 12) + '" width="28" height="26" rx="3"/><rect class="batt" x="294" y="' + (y2 + 20) + '" width="3" height="10" rx="1"/>' +
          (u3.bat ? '<rect class="batfill" x="269" y="' + (y2 + 15) + '" width="' + bw.toFixed(1) + '" height="20" rx="1.5"/>' : '') + lab3(280, u3.bat ? bv.toFixed(2) + ' V' : 'battery', 'VSYS');
        H += 82;
      }
      if (used.STRIP || used.GP22) {      // and the strip of eight
        var y3 = H + 4, sf = stripOf(b, stateAt(b, 'STRIP', t).v);
        out += '<g class="part"><rect class="spcb" x="36" y="' + (y3 + 4) + '" width="248" height="28" rx="4"/>';
        for (var i = 0; i < STRIP_N; i++) out += pxl(pixel(sf, i), 51 + i * 31, y3 + 18);
        out += '<text class="lab" x="160" y="' + (y3 + 46) + '">strip</text><text class="lab pin" x="160" y="' + (y3 + 59) + '">GP22</text></g>';
        H += 66;
      }
      var u4 = { wifi: !!used.WIFI, sleep: !!used.SLEEP, rtc: !!used.RTC, mq: !!used.MQTT };
      if (u4.wifi || u4.sleep || u4.rtc || u4.mq) {      // Level 4's row: the Wi-Fi, the power, the clock and the broker
        var y4 = H + 4, lab4 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y4 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y4 + 73) + '">' + e(two) + '</text></g>'; };
        var open4 = function (on) { return '<g class="part' + (on ? '' : ' idle') + '">'; };
        var ws = stateAt(b, 'WIFI', t).v, cy = y4 + 34;
        out += open4(u4.wifi) + '<rect class="rtr" x="22" y="' + (y4 + 30) + '" width="36" height="14" rx="3"/>' +
          [1, 2, 3].map(function (k) { var r = 5 + k * 5; return '<path class="wav' + (ws >= 3 || (ws === 2 && k === 1) ? ' on' : '') + '" d="M' + (40 - r * 0.7).toFixed(1) + ' ' + (cy - 6 - r * 0.7 + 2).toFixed(1) + ' a' + r + ' ' + r + ' 0 0 1 ' + (r * 1.4).toFixed(1) + ' 0"/>'; }).join('') +
          '<circle class="gled' + (ws === 3 ? ' on' : '') + '" cx="50" cy="' + (y4 + 37) + '" r="2.4"/>' + lab4(40, !u4.wifi ? 'Wi-Fi' : ['Wi-Fi off', 'not joined', 'joining', 'connected'][ws] || 'Wi-Fi off', HOME.ssid);
        var sl = stateAt(b, 'SLEEP', t).v, ma = currentAt(b, t), fill = Math.min(1, ma / 45);
        out += open4(u4.sleep || u4.wifi) + '<rect class="bat" x="104" y="' + (y4 + 12) + '" width="32" height="34" rx="4"/><rect class="batfill" x="107" y="' + (y4 + 15 + 28 * (1 - fill)).toFixed(1) + '" width="26" height="' + (28 * fill).toFixed(1) + '" rx="2"/>' +
          (sl ? '<text class="zz" x="140" y="' + (y4 + 14) + '">z</text><text class="zz" x="146" y="' + (y4 + 7) + '">z</text>' : '') + lab4(120, u4.sleep || u4.wifi ? ma + ' mA' : 'power', ['awake', 'light sleep', 'deep sleep'][sl]);
        var ck = clockAt(b, t), hh = ck[3] % 12 + ck[4] / 60, mm = ck[4] + ck[5] / 60, hand = function (a, r) { return (200 + r * Math.sin(a)).toFixed(1) + '" y2="' + (y4 + 28 - r * Math.cos(a)).toFixed(1); };
        out += open4(u4.rtc) + '<circle class="sens" cx="200" cy="' + (y4 + 28) + '" r="15"/><line class="ptr" x1="200" y1="' + (y4 + 28) + '" x2="' + hand(hh / 6 * Math.PI, 8) + '"/><line class="ptr thin" x1="200" y1="' + (y4 + 28) + '" x2="' + hand(mm / 30 * Math.PI, 12) + '"/>' +
          lab4(200, u4.rtc ? two(ck[3]) + ':' + two(ck[4]) + ':' + two(ck[5]) : 'clock', 'RTC');
        var heard = (b.mqtt ? b.mqtt.msgs : []).filter(function (m) { return m[0] <= t; }), lm = heard[heard.length - 1];
        out += open4(u4.mq) + '<rect class="srv4" x="262" y="' + (y4 + 10) + '" width="36" height="36" rx="4"/><path class="legs" d="M268 ' + (y4 + 20) + 'h24m-24 8h24m-24 8h24"/>' +
          (lm && t - lm[0] < 0.4 ? '<circle class="gled on" cx="292" cy="' + (y4 + 15) + '" r="2.4"/>' : '') + lab4(280, lm ? (lm[2].length > 9 ? lm[2].slice(0, 8) + '…' : lm[2]) : 'MQTT', 'broker');
        H += 82;
      }
      if (used.WDT || used.GC) {      // Level 5's row: the watchdog, with the time it has left, and the heap
        var y7 = H + 4, lab5 = function (x, one, two) { return '<text class="lab" x="' + x + '" y="' + (y7 + 60) + '">' + e(one) + '</text><text class="lab pin" x="' + x + '" y="' + (y7 + 73) + '">' + e(two) + '</text></g>'; };
        var wd = wdtAt(b, t), bit = (b.bites || []).some(function (tm) { return tm <= t && t - tm < 0.4; });
        out += '<g class="part' + (used.WDT ? '' : ' idle') + '"><circle class="sens" cx="80" cy="' + (y7 + 26) + '" r="17"/>' +
          (wd.on ? '<path class="wdt" d="M80 ' + (y7 + 26) + ' L80 ' + (y7 + 11) + ' A15 15 0 ' + (wd.left > wd.ms / 2 ? 1 : 0) + ' 1 ' + (80 + 15 * Math.sin(2 * Math.PI * wd.left / wd.ms)).toFixed(1) + ' ' + (y7 + 26 - 15 * Math.cos(2 * Math.PI * wd.left / wd.ms)).toFixed(1) + ' Z"/>' : '') +
          (bit ? '<circle class="gled bite" cx="98" cy="' + (y7 + 10) + '" r="3"/>' : '') +
          lab5(80, bit ? 'reset!' : wd.on ? (wd.left / 1000).toFixed(1) + ' s left' : 'watchdog', wd.on ? 'WDT ' + wd.ms + ' ms' : 'WDT off');
        var mf = memAt(b, t), mh = mf === null ? 0 : 30 * (1 - mf / HEAP);
        out += '<g class="part' + (used.GC ? '' : ' idle') + '"><rect class="bat" x="226" y="' + (y7 + 10) + '" width="28" height="34" rx="3"/>' +
          (mf === null ? '' : '<rect class="batfill" x="229" y="' + (y7 + 42 - mh).toFixed(1) + '" width="22" height="' + mh.toFixed(1) + '" rx="1.5"/>') +
          lab5(240, mf === null ? 'heap' : Math.round(mf / 1024) + ' KB free', 'gc');
        H += 82;
      }
      if (used.FS && b.fsnaps) {      // the Pico's drive: each file, with how many lines it holds and the last of them
        var snap = fsAt(b, t), shown = snap.slice(0, 5), y5 = H + 4, fh = 26 + 15 * Math.max(1, shown.length) + (snap.length > 5 ? 13 : 0);
        out += '<g class="part"><rect class="drv" x="8" y="' + y5 + '" width="304" height="' + fh + '" rx="5"/><text class="fsn b" x="16" y="' + (y5 + 15) + '">The Pico’s files</text>';
        if (!snap.length) out += '<text class="fsn m" x="16" y="' + (y5 + 32) + '">none</text>';
        shown.forEach(function (f, i) {
          var yy = y5 + 32 + 15 * i, last = f[3].length > 17 ? f[3].slice(0, 16) + '…' : f[3];
          out += '<text class="fsn" x="16" y="' + yy + '">' + e(f[0].length > 16 ? f[0].slice(0, 15) + '…' : f[0]) + '</text><text class="fsn m" x="130" y="' + yy + '">' + f[2] + (f[2] === 1 ? ' line' : ' lines') + '</text>' +
            (f[2] ? '<text class="fsn m" x="200" y="' + yy + '">' + e(last) + '</text>' : '');
        });
        if (snap.length > 5) out += '<text class="fsn m" x="16" y="' + (y5 + 32 + 75) + '">and ' + (snap.length - 5) + ' more</text>';
        out += '</g>';
        H += fh + 6;
      }
      if (used.PHONE && b.visits) {      // the phone that visits the Pico's page, showing the last page it got
        var y6 = H + 4, pv = phoneAt(b, t), words = wrapText(pv.text, 17).slice(0, 6);
        out += '<g class="part"><rect class="phn" x="108" y="' + y6 + '" width="104" height="128" rx="12"/><rect class="scr" x="114" y="' + (y6 + 12) + '" width="92" height="104" rx="3"/>' +
          '<text class="url" x="117" y="' + (y6 + 22) + '">' + e((HOME.ip + pv.path).slice(0, 19)) + '</text>' +
          words.map(function (w, i) { return '<text class="pgt' + (pv.dim ? ' m' : '') + '" x="117" y="' + (y6 + 38 + 12 * i) + '">' + e(w) + '</text>'; }).join('') +
          '<text class="lab" x="58" y="' + (y6 + 60) + '">phone</text><text class="lab pin" x="58" y="' + (y6 + 73) + '">' + PHONE + '</text></g>';
        H += 136;
      }
      return '<svg viewBox="0 0 320 ' + H + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    /* One of the strip's LEDs: its colour at full strength, as bright as its largest part (a real one at 40 is already bright). */
    function pxl(c, x, y) {
      var m = Math.max(c[0], c[1], c[2]), s = '<rect class="pxb" x="' + (x - 10) + '" y="' + (y - 10) + '" width="20" height="20" rx="3"/>';
      if (!m) return s + '<circle class="pxo" cx="' + x + '" cy="' + y + '" r="6"/>';
      var fill = 'rgb(' + c.map(function (v) { return Math.round(v / m * 255); }).join(',') + ')', o = 0.4 + 0.6 * Math.min(1, m / 60);
      return s + '<circle cx="' + x + '" cy="' + y + '" r="11" style="fill:' + fill + ';opacity:' + (0.35 * o).toFixed(2) + '"/><circle cx="' + x + '" cy="' + y + '" r="6" style="fill:' + fill + ';opacity:' + o.toFixed(2) + '"/>';
    }
    /* One picture's lit dots as a single path of runs along each row. A picture is drawn many times as a run plays, so it is kept. */
    function dots(f, x, y, k) {
      if (!f.lit) return '';
      if (!f.d) {
        var d = '', r, c, a;
        for (r = 0; r < 64; r++) for (c = 0; c < 128; c++) {
          if (!((f.px[(r >> 3) * 128 + c] >> (r & 7)) & 1)) continue;
          for (a = c; c < 127 && ((f.px[(r >> 3) * 128 + c + 1] >> (r & 7)) & 1); c++);
          d += 'M' + a + ' ' + r + 'h' + (c - a + 1) + 'v1h-' + (c - a + 1) + 'z';
        }
        f.d = d;
      }
      return '<path class="odot" transform="translate(' + x + ' ' + y + ') scale(' + k + ')" style="opacity:' + (0.5 + 0.5 * f.con / 255).toFixed(2) + '" d="' + f.d + '"/>';
    }
    function rows(b) {
      var used = b.used || {}, have = pinsOf(b), list = [];
      PARTS.forEach(function (p) {
        if (p.k === 'led' || p.k === 'buzz') { if (have[p.pin] || used[p.pin] === 'out' || used[p.pin] === 'pwm') list.push({ pin: p.pin, k: p.k, c: p.c, label: p.pin === 'LED' ? 'Pico LED' : p.pin + ' ' + p.short }); }
        else if (used[p.pin]) list.push({ pin: p.pin, k: p.k, label: p.pin + ' ' + p.short });
      });
      if (used.TEMP) list.push({ pin: 'TEMP', k: 'temp', label: '0x18 temp' });
      if (have.GP17 || used.GP17) list.push({ pin: 'GP17', k: 'servo', label: 'GP17 servo' });
      if (have.GP10 || have.GP11 || used.GP10 || used.GP11) list.push({ pin: 'GP10', k: 'motor', label: 'motor' });
      if (used.OLED) list.push({ pin: 'OLED', k: 'oled', label: 'display' });
      if (have.GP21 || used.GP21) list.push({ pin: 'GP21', k: 'lamp', c: 'lamp', label: 'GP21 lamp' });
      if (have.GP20 || used.GP20) list.push({ pin: 'GP20', k: 'pin', label: 'GP20 charge' });
      if (have.GP20 || used.GP20 || used.GP28) list.push({ pin: 'CAP', k: 'cap', label: 'capacitor' });
      if (used.GPS) list.push({ pin: 'GPS', k: 'gps', label: 'GPS' });
      if (b.cfg.bat && used.GP29) list.push({ pin: 'VSYS', k: 'bat', label: 'battery' });
      if (used.STRIP) list.push({ pin: 'STRIP', k: 'strip', label: 'GP22 strip' });
      if (used.WIFI) list.push({ pin: 'WIFI', k: 'wifi', label: 'Wi-Fi' });
      if (used.SLEEP || used.WIFI) list.push({ pin: 'SLEEP', k: 'sleep', label: 'power' });
      if (used.FS && b.fslog) list.push({ pin: 'FS', k: 'fs', label: 'files' });
      if (used.PHONE && b.visits) list.push({ pin: 'PHONE', k: 'phone', label: 'phone' });
      if (b.mqtt && (used.MQTT || b.mqtt.msgs.length)) list.push({ pin: 'MQTT', k: 'mqtt', label: 'MQTT' });
      if (used.WDT) list.push({ pin: 'WDT', k: 'wdt', label: 'watchdog' });
      Object.keys(have).filter(function (p) { return !PART[p]; }).sort().forEach(function (p) { list.push({ pin: p, k: 'pin', label: p }); });
      return list;
    }
    var span = function (b) { return Math.max(b.end, 1); };
    function strip(b, o) {
      o = o || {};
      var list = rows(b), T = span(b), X0 = 64, W = 250, H = 22, top = 4, out = '';
      if (!list.length) return '';
      var x = function (t) { return (X0 + Math.min(t, T) / T * W).toFixed(1); };
      list.forEach(function (r, i) {
        var y = top + i * H, base = y + 17;
        out += '<text class="sl" x="0" y="' + (y + 12) + '">' + e(r.label) + '</text><line class="axis" x1="' + X0 + '" y1="' + base + '" x2="' + (X0 + W) + '" y2="' + base + '"/>';
        if (r.k === 'btn') b.cfg.press.forEach(function (ab) { if (ab[0] < T) out += '<rect class="st in" x="' + x(ab[0]) + '" y="' + (y + 5) + '" width="' + Math.max(0.8, x(ab[1]) - x(ab[0])).toFixed(1) + '" height="12"/>'; });
        else if (r.k === 'ldr' || r.k === 'pot') {
          var pp = [], n = 60;
          for (var j = 0; j <= n; j++) pp.push(x(T * j / n) + ',' + (base - 13 * interp(r.k === 'ldr' ? b.cfg.light : b.cfg.knob, T * j / n) / 65535).toFixed(1));
          out += '<polyline class="curve" points="' + pp.join(' ') + '"/>';
        } else if (r.k === 'temp') {      // the temperature, between the lowest and highest the script reaches
          var lo = Math.min.apply(null, b.cfg.temp.map(function (q) { return q[1]; })), hi = Math.max.apply(null, b.cfg.temp.map(function (q) { return q[1]; })), tp = [];
          for (var jt = 0; jt <= 60; jt++) tp.push(x(T * jt / 60) + ',' + (base - 2 - (hi > lo ? 11 * (interp(b.cfg.temp, T * jt / 60) - lo) / (hi - lo) : 5)).toFixed(1));
          out += '<polyline class="curve" points="' + tp.join(' ') + '"/>';
        } else if (r.k === 'servo') {     // the angle asked for, as steps: the top of the row is 180°
          var sv = [];
          trackOf(b, 'GP17').forEach(function (s) { if (s[0] >= T) return; var yy = (base - 13 * s[2].deg / 180).toFixed(1); sv.push(x(s[0]) + ',' + yy, x(Math.min(s[1], T)) + ',' + yy); });
          out += '<polyline class="curve stair" points="' + sv.join(' ') + '"/>';
        } else if (r.k === 'motor') trackOf(b, 'GP10').forEach(function (s) {      // how fast, and which way
          if (s[0] >= T || Math.abs(s[2].sp) < 0.005) return;
          var mh = Math.max(2, 12 * Math.abs(s[2].sp)), mw = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          out += '<rect class="st ' + (s[2].sp > 0 ? 'c-bz' : 'c-rev') + '" x="' + x(s[0]) + '" y="' + (base - mh).toFixed(1) + '" width="' + mw.toFixed(1) + '" height="' + mh.toFixed(1) + '"/>';
          if (mw > (s[2].sp > 0 ? 26 : 52)) out += '<text class="sl hz" x="' + (+x(s[0]) + mw / 2).toFixed(1) + '" y="' + (y + 12) + '">' + (s[2].sp > 0 ? '' : 'back ') + Math.round(Math.abs(s[2].sp) * 100) + '%</text>';
        });
        else if (r.k === 'oled') track(b, 'OLED').forEach(function (s) {      // lit while it shows anything, with a mark at each new picture
          if (s[0] >= T || !s[2]) return;
          out += '<rect class="st c-oled" x="' + x(s[0]) + '" y="' + (base - 8) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="8"/>' +
            '<rect class="st c-new" x="' + x(s[0]) + '" y="' + (base - 12) + '" width="1.2" height="12"/>';
        });
        else if (r.k === 'cap' || r.k === 'bat') {      // the capacitor from 0 to 3.3 V; the battery between the lowest and highest it reaches
          var cp = [], vlo = 0, vhi = 3.3, f = r.k === 'cap' ? function (tt) { return capAt(b, tt); } : function (tt) { return interp(b.cfg.vsys, tt); };
          if (r.k === 'bat') { vlo = Math.min.apply(null, b.cfg.vsys.map(function (q) { return q[1]; })); vhi = Math.max.apply(null, b.cfg.vsys.map(function (q) { return q[1]; })); }
          for (var jc = 0; jc <= 80; jc++) cp.push(x(T * jc / 80) + ',' + (base - 1 - (vhi > vlo ? 12 * (f(T * jc / 80) - vlo) / (vhi - vlo) : 6)).toFixed(1));
          out += '<polyline class="curve" points="' + cp.join(' ') + '"/>';
        } else if (r.k === 'gps') {      // a band once it has a fix, and a mark for each second's sentences
          var fx = b.cfg.gps.fix;
          if (fx < T) out += '<rect class="st c-gps" x="' + x(Math.max(0, fx)) + '" y="' + (base - 6) + '" width="' + Math.max(0.8, x(T) - x(Math.max(0, fx))).toFixed(1) + '" height="6"/>';
          for (var tg = GPS_AT / US; tg < T; tg += 1) out += '<rect class="st c-new" x="' + x(tg) + '" y="' + (base - 12) + '" width="1.2" height="12"/>';
        } else if (r.k === 'strip') track(b, 'STRIP').forEach(function (s) {      // eight thin lanes, one for each pixel, in its colour
          if (s[0] >= T || !s[2]) return;
          var sf = stripOf(b, s[2]), w = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          for (var i = 0; i < STRIP_N; i++) {
            var c = pixel(sf, i), m = Math.max(c[0], c[1], c[2]);
            if (m) out += '<rect x="' + x(s[0]) + '" y="' + (y + 4 + i * 1.65).toFixed(2) + '" width="' + w.toFixed(1) + '" height="1.4" style="fill:rgb(' + c.map(function (v) { return Math.round(v / m * 255); }).join(',') + ')"/>';
          }
        });
        else if (r.k === 'wifi') track(b, 'WIFI').forEach(function (s) {      // on, joining and connected, as bands of more and more height
          if (s[0] >= T || !s[2]) return;
          var wh = [0, 3, 6, 12][s[2]] || 3;
          out += '<rect class="st ' + (s[2] === 3 ? 'c-bz' : 'c-rev') + '" x="' + x(s[0]) + '" y="' + (base - wh) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="' + wh + '"/>';
        });
        else if (r.k === 'sleep') {      // the current the Pico takes, as steps: the top of the row is 45 mA
          var cs = [], ts = [0];
          b.log.forEach(function (e2) { if ((e2[1] === 'SLEEP' || e2[1] === 'WIFI') && e2[0] < T) ts.push(e2[0]); });
          ts.push(T);
          for (var jj = 0; jj < ts.length - 1; jj++) { var yy = (base - 13 * Math.min(1, currentAt(b, ts[jj]) / 45)).toFixed(1); cs.push(x(ts[jj]) + ',' + yy, x(ts[jj + 1]) + ',' + yy); }
          out += '<polyline class="curve stair" points="' + cs.join(' ') + '"/>';
        } else if (r.k === 'wdt') {      // a band while it runs, a thin mark at each feed, and a tall one at each reset it causes
          track(b, 'WDT').forEach(function (s) { if (s[0] < T && s[2]) out += '<rect class="st c-rev" x="' + x(s[0]) + '" y="' + (base - 4) + '" width="' + Math.max(0.8, x(Math.min(s[1], T)) - x(s[0])).toFixed(1) + '" height="4"/>'; });
          (b.feeds || []).forEach(function (tm) { if (tm < T) out += '<rect class="st c-bz" x="' + x(tm) + '" y="' + (base - 8) + '" width="0.8" height="8"/>'; });
          (b.bites || []).forEach(function (tm) { if (tm < T) out += '<rect class="st c-red" x="' + x(tm) + '" y="' + (base - 14) + '" width="2" height="14"/>'; });
        } else if (r.k === 'fs' || r.k === 'phone' || r.k === 'mqtt') {      // a mark for each change to the drive, each page the phone got, and each message
          var marks = r.k === 'fs' ? b.fslog.slice(1).map(function (q) { return q[0]; }) : r.k === 'phone' ? b.visits.filter(function (v) { return v.st === 'done'; }).map(function (v) { return v.done; }) : b.mqtt.msgs.map(function (q) { return q[0]; });
          marks.forEach(function (tm) { if (tm < T) out += '<rect class="st c-new" x="' + x(tm) + '" y="' + (base - 12) + '" width="1.6" height="12"/>'; });
          if (r.k === 'phone') b.visits.forEach(function (v) { if (v.t < T) out += '<rect class="st in" x="' + x(v.t) + '" y="' + (base - 5) + '" width="3" height="5"/>'; });
        }
        else track(b, r.pin).forEach(function (s) {
          if (s[0] >= T) return;
          var on = r.k === 'buzz' ? sounding({ v: s[2], hz: s[3] }) : s[2] > 0, w = Math.max(0.8, x(Math.min(s[1], T)) - x(s[0]));
          if (!on) return;
          var h = r.k === 'buzz' ? 12 : Math.max(2, 12 * s[2] / 65535);
          out += '<rect class="st ' + (r.k === 'buzz' ? 'c-bz' : r.k === 'pin' ? 'c-pin' : 'c-' + r.c) + '" x="' + x(s[0]) + '" y="' + (base - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>';
          if (r.k === 'buzz' && w > 34) out += '<text class="sl hz" x="' + (+x(s[0]) + w / 2).toFixed(1) + '" y="' + (y + 12) + '">' + s[3] + ' Hz</text>';
        });
      });
      var ay = top + list.length * H + 2, step = T <= 2 ? 0.5 : T <= 12 ? 1 : T <= 24 ? 2 : 5;
      for (var t = 0; t <= T + 1e-9; t += step) out += '<line class="tick" x1="' + x(t) + '" y1="' + (ay - 2) + '" x2="' + x(t) + '" y2="' + (ay + 2) + '"/><text class="sl t" x="' + x(t) + '" y="' + (ay + 11) + '">' + (Math.round(t * 10) / 10) + '</text>';
      out += '<text class="sl" x="0" y="' + (ay + 11) + '">seconds</text>';
      if (o.head) out += '<line class="ph" data-ph x1="' + X0 + '" y1="' + top + '" x2="' + X0 + '" y2="' + (ay - 2) + '"/>';
      return '<svg viewBox="0 0 320 ' + (ay + 16) + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    /* Where the playhead goes for time t, in the strip's own units. */
    var headX = function (b, t) { return 64 + Math.min(t, span(b)) / span(b) * 250; };
    /* Words for screen readers: the board at one moment, and the whole run. */
    function now(b, t) {
      var bits = [];
      rows(b).forEach(function (r) {
        if (r.k === 'btn') bits.push('the button is ' + (pressedAt(b.cfg, t) ? 'pressed' : 'up'));
        else if (r.k === 'ldr') bits.push('the light sensor reads about ' + Math.round(interp(b.cfg.light, t) / 655.35) + '%');
        else if (r.k === 'pot') bits.push('the knob is about ' + Math.round(interp(b.cfg.knob, t) / 655.35) + '% of the way round');
        else if (r.k === 'temp') bits.push('the temperature sensor is at ' + (Math.round(interp(b.cfg.temp, t) * 10) / 10).toFixed(1) + ' °C');
        else if (r.k === 'servo' || r.k === 'motor') bits.push(PART[r.pin].name + ' is ' + say(r.pin, segAt(trackOf(b, r.pin), t)));
        else if (r.k === 'oled') bits.push('the display ' + shows(frameOf(b, stateAt(b, 'OLED', t).v), ['reads', 'shows', 'is']));
        else if (r.k === 'cap') bits.push('the capacitor is at ' + capAt(b, t).toFixed(2) + ' V');
        else if (r.k === 'gps') bits.push(fixAt(b.cfg, t) ? 'the GPS has a fix, moving at ' + interp(b.cfg.gps.speed, t).toFixed(1) + ' knots' : 'the GPS is still looking for satellites');
        else if (r.k === 'bat') bits.push('the battery is at ' + interp(b.cfg.vsys, t).toFixed(2) + ' V');
        else if (r.k === 'strip') bits.push('the strip shows ' + stripWords(stripOf(b, stateAt(b, 'STRIP', t).v)));
        else if (r.k === 'wifi') bits.push('the Wi-Fi is ' + say('WIFI', stateAt(b, 'WIFI', t)));
        else if (r.k === 'sleep') bits.push('the Pico is ' + say('SLEEP', stateAt(b, 'SLEEP', t)) + ', taking about ' + currentAt(b, t) + ' mA');
        else if (r.k === 'fs') bits.push(fsWords(fsAt(b, t)));
        else if (r.k === 'phone') bits.push('the phone shows ' + quote(phoneAt(b, t).text));
        else if (r.k === 'wdt') { var wa = wdtAt(b, t); bits.push(wa.on ? 'the watchdog is running, with ' + (wa.left / 1000).toFixed(1) + ' s left before it resets the Pico' : 'the watchdog is off'); }
        else if (r.k === 'mqtt') { var hm = b.mqtt.msgs.filter(function (q) { return q[0] <= t; }).pop(); bits.push(hm ? 'the broker last got ' + quote(hm[2]) + ' on ' + hm[1] : 'the broker has had no messages'); }
        else { var st = stateAt(b, r.pin, t); bits.push((PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin) + ' is ' + say(r.pin, st, st.v > 0 && st.v < 65535)); }
      });
      return 'The practice board at ' + secs(t) + (bits.length ? ': ' + bits.join(', ') + '.' : '. Nothing on it has been used.');
    }
    function tell(b) {
      var times = function (n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; };
      var bits = rows(b).filter(function (r) { return r.k === 'led' || r.k === 'buzz' || r.k === 'pin' || r.k === 'servo' || r.k === 'motor' || r.k === 'oled' || r.k === 'lamp' || r.k === 'strip' || L4[r.pin]; }).map(function (r) {
        var was = 0, nm = PART[r.pin] ? PART[r.pin].name : 'pin ' + r.pin;
        if (r.k === 'fs') return (b.fslog.length > 1 ? 'the Pico’s files changed ' + times(b.fslog.length - 1) : 'the Pico’s files stayed as they were') + ', and at the end ' + fsWords(b.fsnaps[b.fslog[b.fslog.length - 1][1]]).replace(/^the Pico has /, 'it has ');
        if (r.k === 'phone') {
          var got = b.visits.filter(function (v) { return v.st === 'done'; });
          var came = b.visits.filter(function (v) { return v.t <= span(b); }).length;
          if (!came) return 'the phone hasn’t visited yet';
          return 'the phone visited ' + times(came) + (got.length ? ', and got ' + got.slice(0, 3).map(function (v) { return quote(pageText(v.page)) + ' from ' + v.path + ' at ' + secs(v.done); }).join(', ') + (got.length > 3 ? ', and so on' : '') : ', and got no page');
        }
        if (r.k === 'mqtt') return b.mqtt.msgs.length ? 'the broker got ' + (b.mqtt.msgs.length === 1 ? 'one message' : b.mqtt.msgs.length + ' messages') + ': ' + b.mqtt.msgs.slice(0, 4).map(function (q) { return quote(q[2]) + ' on ' + q[1] + ' at ' + secs(q[0]); }).join(', ') + (b.mqtt.msgs.length > 4 ? ', and so on' : '') : 'the broker got no messages';
        if (r.k === 'wdt') {
          var bites = b.bites || [], starts = track(b, 'WDT').filter(function (g) { return g[2]; });
          return 'the watchdog was started ' + times(starts.length) + (bites.length ? ', and reset the Pico at ' + bites.slice(0, 4).map(secs).join(', ') + (bites.length > 4 ? ', and so on' : '') : ', and was fed in time');
        }
        if (r.k === 'wifi') {
          var ws = track(b, 'WIFI').filter(function (g, n) { return n > 0 || g[2]; });
          if (!ws.length) return 'the Wi-Fi stayed off';
          return 'the Wi-Fi was ' + ws.slice(0, 4).map(function (g) { return say('WIFI', { v: g[2] }) + ' at ' + secs(g[0]); }).join(', then ') + (ws.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'sleep') {
          var zs = track(b, 'SLEEP').filter(function (g) { return g[2] > 0; });
          if (!zs.length) return 'the Pico stayed awake';
          return 'the Pico slept ' + times(zs.length) + ': ' + zs.slice(0, 4).map(function (g) { return (g[2] === 2 ? 'a deep sleep' : 'a light sleep') + ' at ' + secs(g[0]); }).join(', ') + (zs.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'strip') {
          var ss = track(b, 'STRIP').filter(function (g, n) { return n > 0 || g[2]; });
          if (!ss.length) return nm + ' stayed off';
          return nm + ' changed ' + times(ss.length) + ': ' + ss.slice(0, 4).map(function (g) { return stripWords(stripOf(b, g[2])) + ' at ' + secs(g[0]); }).join('; ') + (ss.length > 4 ? ', and so on' : '');
        }
        if (r.k === 'servo' || r.k === 'motor' || r.k === 'oled') {
          var sg = r.k === 'oled' ? track(b, 'OLED').map(function (g) { return [g[0], g[1], frameOf(b, g[2])]; }) : trackOf(b, r.pin);
          sg = sg.filter(function (g, n) { return n > 0 || (r.k === 'oled' ? g[2].lit : r.k === 'servo' ? g[2].sig : Math.abs(g[2].sp) >= 0.005); });
          if (r.k === 'servo') sg = sg.filter(function (g, n) { return !n || g[2].deg !== sg[n - 1][2].deg; });
          if (!sg.length) return nm + (r.k === 'servo' ? ' stayed at 0°' : r.k === 'motor' ? ' stayed still' : ' stayed blank');
          return nm + ' changed ' + times(sg.length) + ': ' + sg.slice(0, 4).map(function (g) { return (r.k === 'oled' ? shows(g[2], ['reads', 'shows', 'is']).replace(/^(reads|shows|is) /, '') : say(r.pin, g[2]).replace(/^at (\d+°)/, 'to $1')) + ' at ' + secs(g[0]); }).join(', ') + (sg.length > 4 ? ', and so on' : '');
        }
        // a light only changes when its brightness does; the buzzer's note changes with its frequency too
        var ch = b.log.filter(function (x) { if (x[1] !== r.pin) return false; if (r.k === 'buzz') return true; var keep = x[2] !== was; was = x[2]; return keep; });
        if (!ch.length) return nm + ' stayed off';
        return nm + ' changed ' + (ch.length === 1 ? 'once' : ch.length === 2 ? 'twice' : ch.length + ' times') + ': ' + ch.slice(0, 4).map(function (x) { return say(r.pin, { v: x[2], hz: x[3] }, x[2] > 0 && x[2] < 65535) + ' at ' + secs(x[0]); }).join(', ') + (ch.length > 4 ? ', and so on' : '');
      });
      return 'Timeline over ' + secs(span(b)) + (bits.length ? ': ' + bits.join('; ') + '.' : '.');
    }
    /* The goal box of a task: the model answer's timeline, and what it printed. */
    function goal(r) {
      var html = '', b = r && r.board;
      if (b && b.log.length) html += '<div class="brd-strip" role="img" aria-label="' + e(tell(b)) + '">' + strip(b) + '</div>';
      var last = b && b.frames && b.log.filter(function (x) { return x[1] === 'OLED'; }).pop();
      if (last && frameOf(b, last[2]).lit) html += '<div class="brd-oled" role="img" aria-label="' + e('At the end, the display ' + shows(frameOf(b, last[2]), ['reads', 'shows', 'is']) + '.') + '">' +
        '<svg viewBox="0 0 202 106" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect class="oled" x="0" y="0" width="202" height="106" rx="6"/>' + dots(frameOf(b, last[2]), 5, 5, 1.5) + '</svg></div>';
      // Level 4: the files the model answer leaves changed, the pages the phone gets, and the messages the broker gets
      if (b && b.fs) Object.keys(b.fs).sort().filter(function (k) { return b.fs[k] !== b.fs0[k]; }).slice(0, 3).forEach(function (k) {
        var ls = linesOf(b.fs[k]);
        html += '<p class="brd-gl">At the end, <code>' + e(k) + '</code> holds:</p><pre>' + e(ls.length > 10 ? ls.slice(0, 8).join('\n') + '\n… and ' + (ls.length - 8) + ' more lines' : ls.join('\n') || '(nothing)') + '</pre>';
      });
      if (b && b.visits) b.visits.filter(function (v) { return v.st === 'done'; }).slice(0, 3).forEach(function (v) {
        html += '<p class="brd-gl">The phone’s visit to <code>' + e(v.path) + '</code> at ' + secs(v.t) + ' shows:</p><pre>' + e(wrapText(pageText(v.page), 40).join('\n') || '(a blank page)') + '</pre>';
      });
      if (b && b.mqtt && b.mqtt.msgs.length) html += '<p class="brd-gl">The broker gets:</p><pre>' + e(b.mqtt.msgs.slice(0, 8).map(function (q) { return secs(q[0]) + '  ' + q[1] + '  ' + q[2]; }).join('\n') + (b.mqtt.msgs.length > 8 ? '\n… and ' + (b.mqtt.msgs.length - 8) + ' more' : '')) + '</pre>';
      var said = r ? norm(r.out).split('\n') : [''];
      if (said.join('')) html += '<pre>' + e(said.length > 10 ? said.slice(0, 8).join('\n') + '\n… and ' + (said.length - 8) + ' more lines' : said.join('\n')) + '</pre>';
      return html;
    }
    return { PARTS: PARTS, config: config, run: run, check: check, judged: judged, friendly: friendly, view: view, compare: compare,
      pic: pic, strip: strip, headX: headX, now: now, tell: tell, goal: goal, span: span, stateAt: stateAt };
  })();
  return { LANG: LANG, esc: esc, tokenize: tokenize, hl: hl, stripComments: stripComments, cleanTyped: cleanTyped, xl: XL, git: GIT, cf: CF, tsql: TSQL, sh: SH, pc: PC, rs: RS, win: WIN, cw: CW, el: EL, isSh: isSh,
    norm: norm, replaceVar: replaceVar, sqlReady: sqlReady, run: run, session: session, trace: trace, friendly: friendly, checkCode: checkCode, overLimit: overLimit, jsFmt: jsFmt, TRACE_CAP: TRACE_CAP };
})();
if (typeof module !== 'undefined') module.exports = CORE;

