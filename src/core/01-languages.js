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
    KW: set('dir cd chdir type copy move del erase mkdir md rd rmdir ren rename echo cls ver help hostname whoami ipconfig ping tracert nslookup systeminfo tasklist taskkill sc net sfc dism chkdsk shutdown find findstr exit powershell foreach if else elseif icacls reg gpresult gpupdate schtasks robocopy manage-bde dsregcmd netsh winget bcdedit function param try catch finally switch while do return throw'),
    BI: set('user users localgroup accounts start stop query all release renew flushdns displaydns scannow online cleanup-image restorehealth checkhealth add delete active logonpasswordchg im pid fi'),
    re: /("(?:[^"\n])*"?|'(?:[^'\n])*'?)|(\b\d+(?:\.\d+)*\b)|([A-Za-z_][\w.-]*|\$[A-Za-z_]\w*(?::\w+)?)|(\s+)|([^\sA-Za-z_0-9"'$]+|\$)/g };
  /* PowerShell, as a language of its own: # starts a comment anywhere, a cmdlet and the words that steer a script are keywords, and an
     option (-Name) or a comparison (-eq) is a built-in, as is a type in square brackets. */
  LANG.ps = { name: 'PowerShell', ext: 'ps1', indent: '  ', ci: true, CONST: set('$true $false $null'), cmt: function (t) { return '# ' + t; },
    KW: set('if else elseif foreach for while do until switch function param return break continue in try catch finally throw begin process end default'), BI: {},
    re: /(#[^\n]*)|("(?:`[\s\S]|[^"`])*"?|'(?:[^'])*'?)|(\b\d+(?:\.\d+)?(?:[kmgt]b)?\b)|([A-Za-z]+-[A-Za-z]\w*|\$(?:\{[^}\n]*\}|[A-Za-z_]\w*(?::\w+)?|_|\?)|-[A-Za-z]\w*|\[[A-Za-z][\w.]*(?:\[\])?\]|[A-Za-z_][\w.-]*)|(\s+)|([^\sA-Za-z_0-9"'$#\-\[]+|[$\-\[])/gi };
  LANG.ps.tok = function (code) {
    var out = [], re = new RegExp(LANG.ps.re.source, 'gi'), src = String(code), m, w, prev = '', last = 0;
    while ((m = re.exec(src))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m.index > last) { out.push({ t: 'p', s: prev = src.slice(last, m.index) }); }      // what no pattern takes, such as the 5 of 5pm, is shown as it is
      if (m[1] && prev && !/[\s;{(|]$/.test(prev)) { re.lastIndex = m.index + 1; m[0] = '#'; m[1] = ''; }      // a # inside a word is only a character
      w = m[4] ? m[4].toLowerCase() : '';
      out.push({ t: m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : !w ? 'p' : LANG.ps.CONST[w] === 1 ? 'n' : w.charAt(0) === '$' || w.charAt(0) === '-' || w.charAt(0) === '[' ? 'b' : LANG.ps.KW[w] === 1 || /^[a-z]+-[a-z]\w*$/.test(w) && !/[\\\/.]$/.test(prev) && !/^\.\w/.test(src.slice(re.lastIndex)) ? 'k' : 'p', s: m[0] });
      prev = m[0]; last = re.lastIndex;
    }
    if (last < src.length) out.push({ t: 'p', s: src.slice(last) });
    return out;
  };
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

