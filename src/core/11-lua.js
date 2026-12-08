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
