/* The workbench for the How computers work course (lang 'cw'): two small machines that the learner writes text for.

   1. Circuits. One line for each gate or wire, in any order:
        c = AND a b      s = XOR a b      n = NOT a      out = t      led = 1
      Gates: AND, OR, NAND and NOR (two to eight inputs), XOR and XNOR (two), NOT (one). A wire can also be tied to 1 or 0.
        inputs a b      the inputs, in the order the truth table lists them (a task's setup names them)
        outputs s c     the outputs to show (by default, every wire that no other line uses)
        try 10 01       only these rows, in this order. A circuit with feedback (a latch) needs it, because what it shows depends on
                        what came before: each row starts from where the last one settled.
      Running prints the truth table and draws the circuit. Names that differ only in a number at the end (b3 b2 b1 b0) are read as
      one binary number too, with the highest number worth most. With no inputs, the outputs are lights, and the number they show
      is spelt out in decimal, hex and ASCII.

   2. Programs for a tiny CPU: one register A, a carry flag C, a program counter PC, and 256 bytes of memory. Each instruction is two
      bytes, an opcode and an address, and the program is loaded from address 0, with its data after it.
        HALT 0   LOAD 1   STORE 2   ADD 3   SUB 4   JUMP 5   JUMPZ 6   JUMPC 7   OUT 8
      LOAD x copies memory into A, STORE x copies A into memory, ADD and SUB work on A and set C when the answer went past 255 or
      below 0 (and wrap round, as a byte does), JUMP x goes to x, JUMPZ x goes there if A is 0, JUMPC x goes there if C is set,
      OUT prints A, HALT stops. `name:` labels a line, `DATA n` puts a number in memory, and # starts a note.
      `trace` prints the registers after each instruction, and `listing` the program as the numbers in memory (in a setup or a program).
      A program that hasn't stopped after 5,000 instructions is stopped, with a message about loops.

   3. What Level 2 added. Everything above works exactly as it did: a program that keeps to those nine instructions is run, traced
      and stepped through just as before.
      Circuits: `signed` reads numbered wires as two's complement (the top bit is worth minus its place), in the table, the lights and
      the messages. `show 0101 1100` prints only those rows of a truth table that would be too long, and every row is still judged.
      The CPU: a second register, B, and four flags, Z (the last number loaded or worked out was 0), N (its top bit was 1), C (carry or
      borrow) and V (a signed answer didn't fit). JUMPZ has always meant "Z is set": until now that could only say that A was 0.
        AND 9   OR 10   XOR 11   CMP 12 (SUB that keeps only the flags)   SWAP 15 (A and B change places)
        LOADI 17   ADDI 19   SUBI 20   ANDI 25   ORI 26   XORI 27   CMPI 28      16 more: the second byte is the number itself
        LOAD B 33   STORE B 34   ADD B 35   SUB B 36   AND B 41   OR B 42   XOR B 43   CMP B 44   INC B 45   DEC B 46      32 more: B
        JUMPNZ 64   JUMPNC 65   JUMPN 66   JUMPNN 67   JUMPV 68   JUMPNV 69   JUMPLT 70   JUMPGE 71 (the last two for signed numbers)
      LOAD, AND, OR, XOR, INC and DEC set Z and N. ADD, SUB and CMP set all four. STORE, SWAP, OUT and the jumps change none.
      `DATA -5` and `LOADI -5` put 251 in the byte. `signed` on a line of its own prints bytes from 128 up as -128 to -1.
      The register is a capital B, and a cell that a program itself calls B is still that cell. A program that uses any of this is
      shown with all four flags, and with B if it uses it; others show C alone, as in Level 1.

   4. What Level 3 added. Everything above works exactly as it did. Only a program that uses one of these is run the Level 3 way.
        LOAD (B) 49 and the rest: 48 more than the instruction on a cell, for the cell whose address is in B (indirect addressing).
          LOAD, STORE, ADD, SUB, AND, OR, XOR and CMP all take (B).
        DATA 3, 1, 4   several bytes in a row, the label naming the first.   DATA "Hi", 0   a string, one byte a character.
        LOADI "a"      a character in quotes is its ASCII code, wherever a number can go in an instruction.
        PUSH 128   POP 129   CALL 130   RET 131      a stack, at the top of memory, growing down. SP starts at 254, and points at
          the top item: PUSH takes 1 from SP and stores A there, POP loads A from there (setting Z and N, as LOAD does) and adds 1.
          CALL pushes the address after it and jumps; RET pops that address into PC. A POP or RET with nothing on the stack, and
          a stack that grows down into the program, stop with a message.
        JUMPLE 72   JUMPGT 73      less than or equal, and greater than, for signed numbers (Z set or N and V differ; neither).
        screen and keys     two devices at the top of memory. Storing to 255 (`screen`) shows that character on the screen;
          loading from 254 (`keys`) gives the next key typed, and 0 when there are none left. `typed "abc"` says what was typed.
        symbols        on a line of its own, prints the labels and their addresses: the assembler's symbol table.
      A program that does any of this is shown with SP when it uses the stack, and with what it showed on the screen.

   5. What Level 4 added. Everything above works exactly as it did. Only a program that uses one of these is run the Level 4 way.
        SHL n 132   SHR n 133      shift A left or right by 1 to 7 places, zeros coming in. C is the last bit shifted out, and Z and N
          follow the answer, as on x86 and Arm. Shifting left by n multiplies by 2 to the n, and right divides, for unsigned numbers.
        LOAD (SP+2) 193 and the rest: 192 more than the instruction on a cell, for the cell 2 above the top of the stack. `(SP)` is
          `(SP+0)`. LOAD, STORE, ADD, SUB, AND, OR, XOR and CMP all take it: how a compiled function reaches its own variables.
        PUSH B 160   POP B 161     the stack, for B (32 more, as B always adds). POP B sets Z and N, as POP does.
        SYS n 134      a system call: ask the kernel. SYS 0 reads up to A keys into memory from the address in B, SYS 1 writes A bytes
          from the address in B to the screen (both leave the count in A), and SYS 60 exits, with the exit status in A. They are
          Linux's numbers for read, write and exit on x86-64.
        user           on a line of its own: the program runs as a user program. HALT, `screen` and `keys` belong to the kernel, so
          using them stops it, and it reaches them through SYS. `OUT`, the workbench's own window on A, still works.
        Text beyond ASCII: a string in `DATA` or `typed` is stored in UTF-8, and the screen of a Level 4 program reads its bytes as
          UTF-8, as a terminal does. A character in an instruction must still be one byte.
      Circuits: `float` reads a group of eight lights as an 8-bit float in the E5M2 format (1 sign bit, 5 bits of exponent with a
        bias of 15, 2 bits of mantissa), in the lights, the table and the messages.

   6. What Level 5 added: time. Everything above works exactly as it did. Only a program that uses one of these is run the Level 5
      way, which also makes it a Level 4 program (its screen reads UTF-8).
        ticks          on a line of its own: count the clock ticks. Each instruction takes 3, one for each of fetch, decode and
          execute, and each trip to memory (a cell, the stack or a device) adds 10. Fetching an instruction is never a trip: a
          real CPU keeps its instructions in a cache of their own. A report after the output gives the count.
        pipeline       fetch, decode and execute overlap: once the pipeline is full, an instruction finishes on every tick. A trip
          to memory still holds everything up for 10 ticks, and a jump that is taken throws away the 2 instructions fetched
          behind it, so it costs 2 ticks more. With `trace`, the trace shows what is in each stage at every tick.
        predict        the pipeline guesses that each jump will do what it did the last time it ran (the first time, that it
          won't be taken). Only a wrong guess costs the 2 ticks.
        cache          a data cache of 4 lines, each holding a block of 4 bytes, in front of memory. A trip that finds its byte
          in the cache is a hit, and costs 1 tick; a miss costs 10, and brings in the whole block, in place of the line used
          longest ago. The devices are never cached. The trace marks each hit and miss.
        cores 2        2 to 8 cores run the same program, sharing memory. Each has its own registers, its own clock and (with
          `cache`) its own cache, and starts with its number in B, from 0 up. The core that is furthest behind in time always
          runs next, one instruction at a time. Each core stops at its own `HALT`, and a write to a block takes it out of
          every other core's cache. Each core has 16 cells of stack, from 254 down for core 0. `SYS` and `user` aren't for it.
        XADD x 135     adds A to the cell x, and puts what x held before into A, in one step that no other core can come
          between. It reaches memory once, and changes no flags.
        define NAME n: step, step      a new instruction for the CPU, with a free opcode n and up to 4 steps, each an
          instruction of the CPU. `@` in a step stands for whatever is written after NAME where it is used, as its second byte.
          A jump can only be the last step. It costs one fetch and one decode, then a tick for each step and its trips.
      Tasks can say `fast: n`: the model answer's checks, then no more than n clock ticks.

   LOOP_CW.run(code, { setup, trace, data, typed, as }) -> { kind, screen, err, out, printed, signed, mem, draw, steps, more, ... }
   LOOP_CW.check(step, code) -> { ok } or { ok: false, kind, msg }      step: setup, sol, only, most, cells, regs, alt, must, mustNot
   LOOP_CW.goal(step) -> what the model answer shows                   LOOP_CW.friendly(err) -> { name, line, detail, tip } */
var LOOP_CW = (function () {
  'use strict';
  var LIMIT = 5000, TRACE_CAP = 400;
  var keys = Object.keys;
  var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var lines = function (t) { return String(t || '').replace(/\r/g, '').split('\n'); };
  /* A # starts a note, except inside quotes, where it's part of a string or a character. A line with no quotes is cut as it always was. */
  var cut = function (l) {
    if (!/["']/.test(l)) return l.replace(/#.*$/, '');
    for (var i = 0, q = ''; i < l.length; i++) { var c = l.charAt(i); if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '#') return l.slice(0, i); }
    return l;
  };
  var bare = function (l) { return cut(l).trim(); };
  var unq = function (l) { return l.replace(/"[^"]*"?|'[^']*'?/g, ' '); };                // a line with its quoted parts taken out
  var toks = function (t) { return /["']/.test(t) ? t.match(/"[^"]*"?|'[^']*'?|[^\s,"']+/g) || [] : t.split(/[\s,]+/); };
  var list = function (a, and) { a = a.map(String); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + (and || 'and') + ' ' + a[a.length - 1]; };
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  /* Errors carry what kind of text they're about, the line, what's wrong, and a tip on the next line. */
  function Oops(kind, line, detail, tip) { this.kind = kind; this.line = line; this.detail = detail; this.tip = tip || ''; }
  var errText = function (e) { return e.kind + (e.line ? ', line ' + e.line : '') + ': ' + e.detail + (e.tip ? '\n' + e.tip : ''); };
  function near(word, words, names, max) {                  // the closest word, for "did you mean": names need to be closer than keywords
    var w = word.toUpperCase(), best = null, bd = max || (names ? (w.length <= 2 ? 1 : w.length <= 4 ? 2 : 3) : 3);
    words.forEach(function (c) {
      var a = w, b = c.toUpperCase(), d = [], i, j;
      for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; }
      if (d[a.length][b.length] < bd) { bd = d[a.length][b.length]; best = c; }
    });
    return best;
  }
  function num(t) {
    if (/^0b[01]+$/i.test(t)) return parseInt(t.slice(2), 2);
    if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t.slice(2), 16);
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    return null;
  }
  var hex = function (v, bits) { var h = v.toString(16).toUpperCase(); while (h.length < Math.ceil(bits / 4)) h = '0' + h; return '0x' + h; };
  var bin = function (v, bits) { var b = v.toString(2); while (b.length < bits) b = '0' + b; return b; };

  /* ═════════════ circuits ═════════════ */
  var GATE = { AND: [2, 8], OR: [2, 8], NAND: [2, 8], NOR: [2, 8], XOR: [2, 2], XNOR: [2, 2], NOT: [1, 1] };
  var GATES = ['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR', 'XNOR'];
  var GATE_LIST = '`AND`, `OR`, `NOT`, `XOR`, `NAND`, `NOR` and `XNOR`';
  var WORDS_C = { inputs: 1, outputs: 1, try: 1 };
  var isName = function (t) { return /^[A-Za-z_][A-Za-z0-9_]*$/.test(t); };
  function gateOut(g, xs) {
    var ones = xs.filter(function (v) { return v; }).length, n = xs.length;
    switch (g) {
      case 'AND': return ones === n ? 1 : 0;
      case 'OR': return ones ? 1 : 0;
      case 'NAND': return ones === n ? 0 : 1;
      case 'NOR': return ones ? 0 : 1;
      case 'XOR': return ones % 2;
      case 'XNOR': return 1 - ones % 2;
      default: return xs[0] ? 0 : 1;                        // NOT
    }
  }
  function parseCircuit(setup, code) {
    var C = { inputs: null, outputs: null, tries: null, shows: null, signed: false, defs: {}, order: [], gates: 0, from: {} };
    [['setup', setup], ['code', code]].forEach(function (part) {
      var mine = part[0] === 'code';
      lines(part[1]).forEach(function (raw, i) {
        var n = mine ? i + 1 : 0, t = bare(raw), m, k;
        var bad = function (detail, tip) { throw new Oops('Circuit', n, detail, tip); };
        var nameOk = function (w) {
          if (!isName(w)) bad(w + ' can’t be a name.', 'A name starts with a letter, and has only letters, numbers and `_` in it, such as `c` or `sum1`.');
          if (GATE[w.toUpperCase()] || WORDS_C[w.toLowerCase()]) bad(w + ' is a word the circuit uses for itself, so it can’t be a name.', 'Call the wire something else, such as `x` or `out`.');
        };
        if (!t) return;
        if ((m = /^(inputs|outputs)(?:\s+(.*))?$/i.exec(t))) {
          k = m[1].toLowerCase();
          var names = (m[2] || '').split(/[\s,]+/).filter(Boolean);
          if (!names.length) bad('The ' + k + ' line names no ' + k + '.', 'List them after the word, such as `' + k + (k === 'inputs' ? ' a b' : ' s c') + '`.');
          names.forEach(nameOk);
          names.forEach(function (w, j) { if (names.indexOf(w) !== j) bad(w + ' is in the ' + k + ' line twice.', 'Name each one once.'); });
          if (C[k]) {
            if (C[k].join(' ') === names.join(' ')) return;
            bad('This task’s ' + k + ' are already set: ' + list(C[k]) + '.', 'Leave the ' + k + ' line out, or make it `' + k + ' ' + C[k].join(' ') + '`.');
          }
          C[k] = names; C.from[k] = n;
          return;
        }
        if ((m = /^try(?:\s+(.*))?$/i.exec(t))) {
          var rows = (m[1] || '').split(/[\s,]+/).filter(Boolean);
          if (!rows.length) bad('The try line has no rows.', 'Give one group of 0s and 1s for each step, one digit for each input, such as `try 10 01`.');
          rows.forEach(function (r) { if (!/^[01]+$/.test(r)) bad(r + ' isn’t a row of 0s and 1s.', 'Each row is one digit for each input, in the order of the inputs line, such as `10` for a = 1 and b = 0.'); });
          C.tries = (C.tries || []).concat(rows.map(function (r) { return { bits: r.split('').map(Number), line: n }; }));
          return;
        }
        if (!/=/.test(t) && /^signed$/i.test(t)) { C.signed = true; return; }
        if (!/=/.test(t) && /^float$/i.test(t)) { C.float = true; C.floatLine = n; return; }
        if (!/=/.test(t) && (m = /^show(?:\s+(.*))?$/i.exec(t))) {
          var picks = (m[1] || '').split(/[\s,]+/).filter(Boolean);
          if (!picks.length) bad('The show line has no rows.', 'Give the rows of the table to print, one digit for each input, such as `show 10 01`.');
          picks.forEach(function (r) { if (!/^[01]+$/.test(r)) bad(r + ' isn’t a row of 0s and 1s.', 'Each row is one digit for each input, in the order of the inputs line, such as `10` for a = 1 and b = 0.'); });
          C.shows = (C.shows || []).concat(picks.map(function (r) { return { bits: r, line: n }; }));
          return;
        }
        if ((m = /^([^=\s]+)\s*=\s*(.*)$/.exec(t))) {
          var name = m[1], rhs = m[2].replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean), g, d;
          nameOk(name);
          if (!rhs.length) bad('Nothing comes after ' + name + ' =.', 'Say where the wire comes from: a gate and its inputs, such as `' + name + ' = AND a b`, another wire, or 1 or 0.');
          if (C.defs[name]) bad(name + ' is made twice, on line ' + C.defs[name].line + ' and line ' + n + '.', 'A wire can only come from one place, or two outputs would fight over it. Give one of them another name.');
          g = rhs[0].toUpperCase();
          if (GATE[g]) {
            var args = rhs.slice(1);
            if (args.length < GATE[g][0] || args.length > GATE[g][1])
              bad(g + (GATE[g][0] === GATE[g][1] ? ' takes ' + (GATE[g][0] === 1 ? 'one input' : 'two inputs') : ' takes two to eight inputs') + ', and this has ' + (args.length || 'none') + '.', g === 'NOT' ? 'NOT flips one wire: `' + name + ' = NOT a`.' : 'Put its inputs after it, with spaces between: `' + name + ' = ' + g + ' a b`.');
            args.forEach(function (a) { if (a !== '0' && a !== '1') nameOk(a); });
            d = { kind: 'gate', gate: g, args: args, line: n, mine: mine };
            if (mine) C.gates++;
          } else if (rhs.length === 1 && (rhs[0] === '0' || rhs[0] === '1')) d = { kind: 'const', value: +rhs[0], args: [], line: n, mine: mine };
          else if (rhs.length === 1 && isName(rhs[0]) && !/^[A-Z]{2,}$/.test(rhs[0])) { nameOk(rhs[0]); d = { kind: 'wire', args: [rhs[0]], line: n, mine: mine }; }
          else if (rhs.length === 3 && GATE[rhs[1].toUpperCase()]) bad('The gate goes first, then its inputs.', 'Write it as `' + name + ' = ' + rhs[1].toUpperCase() + ' ' + rhs[0] + ' ' + rhs[2] + '`.');
          else if (rhs.length === 1 && num(rhs[0]) !== null) bad('A wire is either 1 or 0, so it can’t be ' + rhs[0] + '.', 'One wire carries one bit. A bigger number needs a wire for each bit, such as `b1 = 1` and `b0 = 0` for 2.');
          else { var w = near(rhs[0], GATES); bad(rhs[0] + ' isn’t a gate.', (w ? 'Did you mean `' + w + '`? ' : '') + 'The gates are ' + GATE_LIST + ', and the gate comes straight after the `=`.'); }
          C.defs[name] = d; C.order.push(name);
          return;
        }
        if (OPS[t.split(/\s+/)[0].toUpperCase()] !== undefined || (INS[t.split(/\s+/)[0].toUpperCase()] && !GATE[t.split(/\s+/)[0].toUpperCase()]) || /^[A-Za-z_]\w*\s*:/.test(t)) bad('This is a circuit, and that line is an instruction for the CPU.', 'A circuit has one line for each gate or wire, such as `c = AND a b`.');
        bad('This line doesn’t make a wire.', 'Each line gives a wire its name, then `=`, then where it comes from: a gate and its inputs, such as `c = AND a b`.');
      });
    });
    var ins = C.inputs || [], known = function (a) { return a === '0' || a === '1' || ins.indexOf(a) >= 0 || !!C.defs[a]; };
    C.order.forEach(function (nm) {
      var d = C.defs[nm];
      if (ins.indexOf(nm) >= 0) throw new Oops('Circuit', d.line, nm + ' is an input, so no line can make it.', 'Inputs come from outside the circuit. Give this wire another name.');
      d.args.forEach(function (a) {
        if (known(a)) return;
        var close = near(a, ins.concat(C.order), true);
        throw new Oops('Circuit', d.line, a + ' isn’t an input, or a wire that another line makes.', !C.inputs ? 'Name the circuit’s inputs first, with a line such as `inputs a b`.' :
          (close ? 'Did you mean `' + close + '`? Names have to match exactly, capitals too.' : 'The inputs are ' + list(ins.map(function (x) { return '`' + x + '`'; })) + '.'));
      });
    });
    if (ins.length > 8) throw new Oops('Circuit', C.from.inputs, 'That’s ' + ins.length + ' inputs, and a truth table here can have 8 at most.', 'Use fewer inputs.');
    var used = {}; C.order.forEach(function (nm) { C.defs[nm].args.forEach(function (a) { used[a] = 1; }); });
    if (C.outputs) C.outputs.forEach(function (o) {
      if (ins.indexOf(o) >= 0) throw new Oops('Circuit', C.from.outputs, o + ' is an input, so it can’t be an output as well.', 'An output is a wire that the circuit makes.');
      if (!C.defs[o]) throw new Oops('Circuit', 0, 'There’s no output called ' + o + ' yet.', 'Add a line that starts `' + o + ' =`.');
    });
    else {
      C.outputs = C.order.filter(function (nm) { return !used[nm]; });
      if (!C.outputs.length) C.outputs = C.order.slice();
    }
    if (!C.order.length) throw new Oops('Circuit', 0, 'There’s nothing to run yet.', 'Add a line for each gate, such as `c = AND a b`.');
    if (C.tries) C.tries.forEach(function (r) {
      if (!ins.length) throw new Oops('Circuit', r.line, 'This circuit has no inputs, so there’s nothing to try.', 'Name the inputs first, with a line such as `inputs a b`.');
      if (r.bits.length !== ins.length) throw new Oops('Circuit', r.line, r.bits.join('') + ' has ' + plural(r.bits.length, 'digit') + ', and there ' + (ins.length === 1 ? 'is 1 input' : 'are ' + ins.length + ' inputs') + '.', 'Each row has one digit for each input, in order: ' + list(ins) + '.');
    });
    if (C.shows) {
      if (C.tries) throw new Oops('Circuit', C.shows[0].line, 'This circuit has a `try` line, which already chooses its rows.', '`show` prints a few rows of a full truth table, and `try` feeds the inputs in step by step. Use one or the other.');
      C.shows.forEach(function (r) {
        if (!ins.length) throw new Oops('Circuit', r.line, 'This circuit has no inputs, so there’s no table to pick rows from.', 'Name the inputs first, with a line such as `inputs a b`.');
        if (r.bits.length !== ins.length) throw new Oops('Circuit', r.line, r.bits + ' has ' + plural(r.bits.length, 'digit') + ', and there ' + (ins.length === 1 ? 'is 1 input' : 'are ' + ins.length + ' inputs') + '.', 'Each row has one digit for each input, in order: ' + list(ins) + '.');
      });
    }
    /* feedback: a wire that depends on itself. The edges that close a loop are noted for the drawing. */
    var state = {}, back = {};
    var visit = function (nm) {
      state[nm] = 1;
      C.defs[nm].args.forEach(function (a) { if (!C.defs[a]) return; if (state[a] === 1) back[nm + '<' + a] = 1; else if (!state[a]) visit(a); });
      state[nm] = 2;
    };
    C.outputs.concat(C.order).forEach(function (nm) { if (!state[nm]) visit(nm); });
    C.back = back; C.loop = keys(back).length > 0;
    return C;
  }
  function settle(C, vals) {
    var limit = C.order.length + 64, pass, i, nm, d, v, changed;
    var val = function (a) { return a === '1' ? 1 : a === '0' ? 0 : vals[a] || 0; };
    for (pass = 0; pass < limit; pass++) {
      changed = null;
      for (i = 0; i < C.order.length; i++) {
        nm = C.order[i]; d = C.defs[nm];
        v = d.kind === 'const' ? d.value : d.kind === 'wire' ? val(d.args[0]) : gateOut(d.gate, d.args.map(val));
        if ((vals[nm] || 0) !== v || vals[nm] === undefined) { if ((vals[nm] || 0) !== v) changed = nm; vals[nm] = v; }
      }
      if (!changed) return null;
    }
    return changed;
  }
  /* Names that differ only in a number at the end, from 0 up with none missing, make one binary number: b3 b2 b1 b0. */
  function groupsOf(names) {
    var by = {}, out = [];
    names.forEach(function (nm) { var m = /^(.*?[A-Za-z_])(\d+)$/.exec(nm); if (m) (by[m[1]] = by[m[1]] || {})[+m[2]] = nm; });
    keys(by).forEach(function (p) {
      var k = keys(by[p]).length, i, bits = [];
      if (k < 2) return;
      for (i = k - 1; i >= 0; i--) { if (!by[p][i]) return; bits.push(by[p][i]); }
      out.push({ name: p, bits: bits });
    });
    return out;
  }
  var groupVal = function (g, vals) { return g.bits.reduce(function (n, b) { return n * 2 + (vals[b] || 0); }, 0); };
  /* With `signed`, a group is read in two's complement: its top bit is worth minus what it would be. */
  var asSigned = function (v, bits) { return v >= Math.pow(2, bits - 1) ? v - Math.pow(2, bits) : v; };
  var groupNum = function (C, g, vals) { var v = groupVal(g, vals); return C.signed ? asSigned(v, g.bits.length) : v; };
  /* With `float` (Level 4), a group of eight is an 8-bit float in the E5M2 format: a sign bit, five bits of exponent with a bias of
     15, and two bits of mantissa after a hidden 1. Its rules are IEEE 754's: an exponent of all 0s has no hidden 1 (and is 0 when the
     mantissa is too), and an exponent of all 1s is infinity, or NaN, not a number. */
  var e5m2 = function (v) {
    var s = v >> 7 ? -1 : 1, e = v >> 2 & 31, m = v & 3;
    if (e === 31) return m ? NaN : s * Infinity;
    return s * (e ? (1 + m / 4) * Math.pow(2, e - 15) : m / 4 * Math.pow(2, -14));
  };
  var fmtF = function (x) { return x !== x ? 'NaN' : x === Infinity ? 'infinity' : x === -Infinity ? '-infinity' : x === 0 && 1 / x < 0 ? '-0' : String(x); };
  var gText = function (C, g, vals) { return C.float ? fmtF(e5m2(groupVal(g, vals))) : groupNum(C, g, vals); };
  var minus = function (v) { return v < 0 ? '\u2212' + (-v) : String(v); };                // a true minus sign, for captions and drawings
  function runCircuit(setup, code) {
    var C = parseCircuit(setup, code), ins = C.inputs || [], rows = [], vals = {}, k, r;
    if (C.loop && ins.length && !C.tries) {
      var nm = keys(C.back)[0].split('<')[1], eg = [];
      for (k = 0; k < 3; k++) eg.push(bin([2, 0, 1][k] % Math.pow(2, ins.length), ins.length));
      throw new Oops('Circuit', C.defs[nm].line, nm + ' feeds back into itself, so what it shows depends on what came before.', 'Give the inputs one step at a time, in order, with a line such as `try ' + eg.join(' ') + '`.');
    }
    var combos = C.tries ? C.tries.map(function (t) { return t.bits; }) : [];
    if (!C.tries) for (k = 0; k < Math.pow(2, ins.length); k++) combos.push(ins.length ? bin(k, ins.length).split('').map(Number) : []);
    combos.forEach(function (bits) {
      if (!C.loop) vals = {};
      ins.forEach(function (x, i) { vals[x] = bits[i]; });
      var stuck = settle(C, vals);
      if (stuck) throw new Oops('Circuit', C.defs[stuck].line, stuck + ' never settles: it keeps flipping between 0 and 1.', 'A loop through a NOT gate, with nothing to hold it still, flips for ever. That’s one way to make a clock, but a circuit that has to give an answer must settle.');
      r = { ins: bits.slice(), outs: C.outputs.map(function (o) { return vals[o] || 0; }), vals: {} };
      keys(vals).forEach(function (x) { r.vals[x] = vals[x] || 0; });
      rows.push(r);
    });
    C.rows = rows;
    C.inGroups = groupsOf(ins); C.outGroups = groupsOf(C.outputs);
    if (C.float) {
      if (C.signed) throw new Oops('Circuit', C.floatLine, 'A circuit can read its numbers as `signed` or as `float`, not both.', 'Keep the one you mean.');
      var fg = C.inGroups.concat(C.outGroups);
      if (!fg.length) throw new Oops('Circuit', C.floatLine, '`float` reads eight lights named b7 to b0 as one number, and this has no such row of lights.', 'Name the lights `b7`, `b6` and on down to `b0`.');
      fg.forEach(function (g) { if (g.bits.length !== 8) throw new Oops('Circuit', C.floatLine, '`float` reads eight lights as an 8-bit float, and the ' + g.name + ' lights are ' + g.bits.length + '.', 'Use eight, named `' + g.name + '7` down to `' + g.name + '0`.'); });
    }
    C.screen = circuitScreen(C);
    C.draw = C.gates || C.order.some(function (x) { return C.defs[x].kind === 'gate'; }) ? drawCircuit(C) : !ins.length ? drawLights(C) : null;
    return C;
  }
  function describeNum(g, v, signed, float) {
    var bits = g.bits.length, out = [g.name + ' = ' + bin(v, bits), pad('', g.name.length) + ' = ' + v];
    if (signed && asSigned(v, bits) !== v) out.push(pad('', g.name.length) + ' = ' + asSigned(v, bits) + ' as a signed number');
    if (bits >= 4) out.push(pad('', g.name.length) + ' = ' + hex(v, bits) + ' in hex');
    if (float) { out.push(pad('', g.name.length) + ' = ' + fmtF(e5m2(v)) + ' as a float'); return out.join('\n'); }
    if (bits >= 7 && v >= 32 && v <= 126) out.push(pad('', g.name.length) + ' = ' + (v === 32 ? 'a space' : String.fromCharCode(v)) + ' in ASCII');
    return out.join('\n');
  }
  function circuitScreen(C) {
    var ins = C.inputs || [], groups = C.inGroups.concat(C.outGroups), cols = [], i;
    var rows = C.shows ? C.shows.map(function (s) { return C.rows[parseInt(s.bits, 2)]; }) : C.rows;
    var col = function (head, cells) { var w = Math.max(head.length, 1); cells.forEach(function (c) { w = Math.max(w, String(c).length); }); return { head: head, cells: cells.map(String), w: w }; };
    if (C.loop && C.tries) cols.push(col('step', rows.map(function (r, j) { return j + 1; })));
    ins.forEach(function (x, j) { cols.push(col(x, rows.map(function (r) { return r.ins[j]; }))); });
    if (ins.length) cols.push('|');
    C.outputs.forEach(function (o, j) { cols.push(col(o, rows.map(function (r) { return r.outs[j]; }))); });
    if (ins.length && groups.length) {
      cols.push('|');
      groups.forEach(function (g) { cols.push(col(g.name, rows.map(function (r) { return gText(C, g, r.vals); }))); });
    }
    var row = function (f) { return cols.map(function (c) { return c === '|' ? '|' : pad(f(c), c.w); }).join(' ').replace(/\s+$/, ''); };
    var text = [row(function (c) { return c.head; })];
    for (i = 0; i < rows.length; i++) text.push(row(function (c) { return c.cells[i]; }));
    if (C.shows) text.push('(' + rows.length + ' of the ' + C.rows.length + ' rows)');
    if (!ins.length && C.outGroups.length) text.push('', C.outGroups.map(function (g) { return describeNum(g, groupVal(g, C.rows[0].vals), C.signed, C.float); }).join('\n\n'));
    return text.join('\n');
  }

  /* ── drawing a circuit, theme-aware like figs.js ── */
  var T = function (x, y, t, c) { return '<text class="ft' + (c ? ' ' + c : '') + '" x="' + Math.round(x) + '" y="' + Math.round(y) + '">' + esc(t) + '</text>'; };
  /* drawn at its own size, a little enlarged, and shrunk to fit a narrow screen by the style sheet */
  var svgOf = function (W, H, k, body) { return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + Math.round(W * k) + '" height="' + Math.round(H * k) + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + body + '</svg>'; };
  var P = function (d, c) { return '<path class="' + c + '" d="' + d + '"/>'; };
  function gateShape(g, x, y, w, h) {
    var bub = /^(NAND|NOR|XNOR|NOT)$/.test(g), bw = bub ? 6 : 0, bodyW = w - bw, s = '', r = h / 2, f = function (v) { return Math.round(v * 10) / 10; };
    if (g === 'NOT') s = P('M' + x + ' ' + y + 'L' + (x + bodyW) + ' ' + f(y + r) + 'L' + x + ' ' + (y + h) + 'Z', 'cwg');
    else if (g === 'AND' || g === 'NAND') s = P('M' + x + ' ' + y + 'H' + (x + bodyW - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + bodyW - r) + ' ' + (y + h) + 'H' + x + 'Z', 'cwg');
    else {
      var xo = /XOR|XNOR/.test(g) ? 5 : 0, bx = x + xo, bwid = bodyW - xo;
      s = P('M' + bx + ' ' + y + 'Q' + f(bx + bwid * 0.6) + ' ' + y + ' ' + (bx + bwid) + ' ' + f(y + r) + 'Q' + f(bx + bwid * 0.6) + ' ' + (y + h) + ' ' + bx + ' ' + (y + h) + 'Q' + f(bx + bwid * 0.25) + ' ' + f(y + r) + ' ' + bx + ' ' + y + 'Z', 'cwg');
      if (xo) s += P('M' + x + ' ' + (y + h) + 'Q' + f(x + bwid * 0.25) + ' ' + f(y + r) + ' ' + x + ' ' + y, 'cwg cwo');
    }
    if (bub) s += '<circle class="cwg" cx="' + (x + bodyW + 3) + '" cy="' + f(y + r) + '" r="3"/>';
    return s + T(x + (g === 'NOT' ? bodyW * 0.36 : bodyW * 0.46 + (/XOR|XNOR/.test(g) ? 2 : 0)), y + r + 0.5, g, 'cwk');
  }
  function pinInset(g, w, h, py) {                        // how far in from the left edge the curved back of an OR-shaped gate is, at a pin
    if (!/^(OR|NOR|XOR|XNOR)$/.test(g)) return 0;
    var t = py / h, bwid = w - (/^(NOR|XNOR)$/.test(g) ? 6 : 0) - (/XOR|XNOR/.test(g) ? 5 : 0);
    return 0.5 * t * (1 - t) * bwid;                      // the back is a curve from the top corner to the bottom one, pulled in by a quarter of the width
  }
  function drawCircuit(C) {
    var ins = C.inputs || [], nodes = {}, colW = 74, rowH = 40, top = 14, single = !ins.length, R0 = C.rows[0].vals;
    var resolve = function (a, seen) { seen = seen || {}; var d = C.defs[a]; if (d && d.kind === 'wire' && !seen[a]) { seen[a] = 1; return resolve(d.args[0], seen); } return a; };
    var src = function (a) { a = resolve(a); return a === '0' || a === '1' ? '#' + a : a; };
    var lw = 8; ins.forEach(function (x) { lw = Math.max(lw, x.length * 7 + 8); });
    C.order.forEach(function (nm) { var d = C.defs[nm]; if (d.kind === 'const') lw = Math.max(lw, nm.length * 7 + 30); });
    var x0 = lw + 6;
    ins.forEach(function (x, i) { nodes[x] = { kind: 'in', name: x, level: 0, ord: i }; });
    C.order.forEach(function (nm, i) {
      var d = C.defs[nm];
      if (d.kind === 'gate') nodes[nm] = { kind: 'gate', name: nm, gate: d.gate, args: d.args.map(src), ord: 100 + i };
      else if (d.kind === 'const') nodes[nm] = { kind: 'const', name: nm, value: d.value, level: 0, ord: 50 + i };
      d.args.forEach(function (a) { var s = src(a); if (s.charAt(0) === '#' && !nodes[s]) nodes[s] = { kind: 'const', name: '', value: +s.charAt(1), level: 0, ord: 90 + +s.charAt(1) }; });
    });
    var level = function (nm, seen) {
      var n = nodes[nm]; if (!n) return 0; if (n.level !== undefined) return n.level;
      seen = seen || {}; if (seen[nm]) return 0; seen[nm] = 1;
      var l = 0; n.args.forEach(function (a) { if (!C.back[nm + '<' + a]) l = Math.max(l, level(a, seen) + 1); });
      n.level = Math.max(1, l); return n.level;
    };
    keys(nodes).forEach(function (nm) { level(nm); });
    var maxL = 0, cols = [], n;
    keys(nodes).forEach(function (nm) { n = nodes[nm]; maxL = Math.max(maxL, n.level); (cols[n.level] = cols[n.level] || []).push(n); });
    var dims = function (n) { if (n.kind !== 'gate') return { w: 0, h: 0 }; return n.gate === 'NOT' ? { w: 30, h: 22 } : { w: 42, h: Math.max(26, n.args.length * 10 + 6) }; };
    for (var L = 0; L <= maxL; L++) {
      var col = (cols[L] || []).slice(), y = top;
      col.forEach(function (n) {
        var ys = n.args ? n.args.filter(function (a) { return nodes[a] && nodes[a].y !== undefined && !C.back[n.name + '<' + a]; }).map(function (a) { return nodes[a].y; }) : [];
        n.want = ys.length ? ys.reduce(function (s, v) { return s + v; }, 0) / ys.length : null;
      });
      col.sort(function (a, b) { return L === 0 || a.want === null || b.want === null ? a.ord - b.ord : a.want - b.want || a.ord - b.ord; });
      col.forEach(function (n) {
        var d = dims(n); n.w = d.w; n.h = d.h;
        var c = Math.max(y + n.h / 2, n.want === null || L === 0 ? 0 : n.want);
        n.y = c; y = c + n.h / 2 + (n.kind === 'gate' ? 16 : rowH);
        n.x = L === 0 ? x0 : x0 + 30 + (L - 1) * colW + 12;
        n.outX = n.kind === 'gate' ? n.x + n.w : n.kind === 'const' ? n.x : n.x;
      });
    }
    var svg = '', maxY = 0, lanes = {}, loops = 0;
    keys(nodes).forEach(function (k) { maxY = Math.max(maxY, nodes[k].y + (nodes[k].h || 8) / 2); });
    var on = function (a) { if (!single) return false; return a.charAt(0) === '#' ? a === '#1' : !!R0[a]; };
    var wire = function (d, a) { return P(d, 'fl' + (on(a) ? ' k' : '')); };
    keys(nodes).forEach(function (k) {
      var g = nodes[k]; if (g.kind !== 'gate') return;
      var laneKey = g.level, used = lanes[laneKey] = lanes[laneKey] || [];
      g.args.forEach(function (a, i) {
        var s = nodes[a], py = g.y - g.h / 2 + g.h * (i + 1) / (g.args.length + 1), px = g.x + pinInset(g.gate, g.w, g.h, py - (g.y - g.h / 2));
        py = Math.round(py * 10) / 10;
        if (C.back[g.name + '<' + a]) {
          var ly = maxY + 14 + loops * 8; loops++;
          var mx = g.x - 10 - loops * 4;
          svg += wire('M' + s.outX + ' ' + s.y + 'H' + (s.outX + 8 + loops * 3) + 'V' + ly + 'H' + mx + 'V' + py + 'H' + px, a);
          return;
        }
        if (Math.abs(s.y - py) < 0.5) { svg += wire('M' + s.outX + ' ' + s.y + 'H' + px, a); return; }
        var lane = used.indexOf(a); if (lane < 0) { used.push(a); lane = used.length - 1; }
        var midX = g.x - 9 - lane * 6;
        if (midX <= s.outX + 2) midX = (s.outX + g.x) / 2;
        svg += wire('M' + s.outX + ' ' + s.y + 'H' + midX + 'V' + py + 'H' + px, a);
      });
    });
    var right = x0 + 30 + maxL * colW - 4, labelled = {};
    keys(nodes).forEach(function (k) {
      var n = nodes[k];
      if (n.kind === 'in') svg += '<circle class="cwd" cx="' + n.x + '" cy="' + n.y + '" r="2.6"/>' + T(n.x - 6, n.y, n.name, 'mono e' + (single ? '' : ''));
      else if (n.kind === 'const') svg += '<rect class="fb' + (n.value ? ' k' : '') + '" x="' + (n.x - 16) + '" y="' + (n.y - 9) + '" width="16" height="18" rx="4"/>' + T(n.x - 8, n.y, String(n.value), 'b s' + (n.value ? ' on' : '')) + (n.name ? T(n.x - 20, n.y, n.name, 'mono e') : '');
      else svg += gateShape(n.gate, n.x, n.y - n.h / 2, n.w, n.h);
    });
    /* outputs end at the right, in the order of their wires, and at least a line apart */
    var ends = C.outputs.map(function (o, i) { var s = src(o); return { o: o, s: s, n: nodes[s], i: i }; }).filter(function (e) { return e.n; });
    ends.sort(function (a, b) { return a.n.y - b.n.y || a.i - b.i; });
    var last = -99, jogs = 0;
    ends.forEach(function (e) {
      var n = e.n, y = Math.max(n.y, last + 15), jx; last = y; labelled[e.s] = 1;
      jx = y !== n.y ? right - 6 - 4 * (jogs++) : 0;
      svg += wire('M' + n.outX + ' ' + n.y + (jx ? 'H' + jx + 'V' + y : '') + 'H' + right, e.s) + '<circle class="cwd" cx="' + right + '" cy="' + y + '" r="2.6"/>' + T(right + 6, y, e.o + (single ? ' = ' + (R0[e.o] || 0) : ''), 'mono l');
      maxY = Math.max(maxY, y + 8);
    });
    keys(nodes).forEach(function (k) {
      var n = nodes[k]; if (n.kind !== 'gate' || labelled[k]) return;
      svg += T(n.outX + 3, n.y - 7, n.name, 's m l mono');
    });
    var wOut = 0; C.outputs.forEach(function (o) { wOut = Math.max(wOut, (o.length + (single ? 4 : 0)) * 7.4); });
    var W = Math.ceil(right + 10 + wOut), H = Math.ceil(maxY + (loops ? 14 + loops * 8 : 0) + 12);
    var parts = C.order.filter(function (x) { return C.defs[x].kind === 'gate'; }).map(function (x) { var d = C.defs[x]; return x + ' is ' + d.gate + ' of ' + list(d.args); });
    return { w: W, h: H, svg: svgOf(W, H, 1.3, svg),
      alt: 'A circuit drawing' + (ins.length ? ' with inputs ' + list(ins) : '') + '. ' + parts.join('; ') + '.' + (C.loop ? ' A wire loops back, so the circuit can remember.' : ''),
      cap: 'Drawn from your lines: ' + plural(parts.length, 'gate') + (single ? ', with the wires that are on in colour' : '') + '.' };
  }
  function drawLights(C) {
    var outs = C.outputs, vals = C.rows[0].vals, g = C.outGroups.length === 1 && C.outGroups[0].bits.length === outs.length && C.outGroups[0].bits.every(function (b, i) { return outs[i] === b; }) ? C.outGroups[0] : null;
    var step = 38, W = 26 * 2 + (outs.length - 1) * step, H = g ? 82 : 66, svg = '';
    var worth = function (i) { var w = Math.pow(2, outs.length - 1 - i); return C.signed && g && i === 0 ? -w : w; };
    if (C.float && g) return drawFloat(C, g, outs, vals, step, W);
    outs.forEach(function (o, i) {
      var cx = 26 + i * step, v = vals[o] || 0;
      svg += T(cx, 10, o, 's m mono') + '<circle class="fb' + (v ? ' k' : '') + '" cx="' + cx + '" cy="38" r="14"/>' + T(cx, 38.5, String(v), 'b' + (v ? ' on' : ''));
      if (g) svg += T(cx, 70, minus(worth(i)), 's m');
    });
    var lit = outs.filter(function (o) { return vals[o]; });
    var cap = g ? (lit.length ? bin(groupVal(g, vals), outs.length) + ' is ' + (lit.length > 1 ? outs.map(function (o, i) { return vals[o] ? minus(worth(i)) : null; }).filter(function (x) { return x !== null; }).join(' + ') + ' = ' : '') + minus(groupNum(C, g, vals)) + '.' : 'Every light is off: 0.')
      : outs.length === 1 ? 'The light is ' + (lit.length ? 'on: 1.' : 'off: 0.') : lit.length + ' of the ' + outs.length + ' lights are on.';
    return { w: W, h: H, svg: svgOf(W, H, 1.5, svg),
      alt: plural(outs.length, 'light') + ', ' + (outs.length > 1 ? outs[0] + ' to ' + outs[outs.length - 1] : outs[0]) + ': ' + outs.map(function (o) { return vals[o] ? 'on' : 'off'; }).join(', ') + '.' + (g ? ' Under each light is what it’s worth.' : ''),
      cap: cap };
  }
  /* Eight lights read as an 8-bit float: under each is its part, and the caption works the number out. */
  function drawFloat(C, g, outs, vals, step, W) {
    var v = groupVal(g, vals), s = v >> 7, e = v >> 2 & 31, m = v & 3, x = e5m2(v), svg = '', H = 100;
    var under = ['±', '16', '8', '4', '2', '1', '½', '¼'];
    outs.forEach(function (o, i) {
      var cx = 26 + i * step, b = vals[o] || 0;
      svg += T(cx, 10, o, 's m mono') + '<circle class="fb' + (b ? ' k' : '') + '" cx="' + cx + '" cy="38" r="14"/>' + T(cx, 38.5, String(b), 'b' + (b ? ' on' : '')) + T(cx, 70, under[i], 's m');
    });
    svg += T(26, 90, 'sign', 's b') + T(26 + 3 * step, 90, 'exponent', 's b') + T(26 + 6.5 * step, 90, 'mantissa', 's b') +
      P('M' + (26 + 0.5 * step) + ' 80V96M' + (26 + 5.5 * step) + ' 80V96', 'fl');
    var eb = bin(e, 5), mb = bin(m, 2), sign = s ? '−' : '', val = minus(x);
    var sup = function (k) { return String(k).replace(/[-−0-9]/g, function (c) { return '⁻⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt('-−0123456789'.indexOf(c)); }); };   // 2¹, 2⁻⁴
    var cap = e === 31 ? (m ? 'Exponent all 1s, and a mantissa that isn’t 0: NaN, not a number.' : 'Exponent all 1s, and a mantissa of 0: ' + (s ? 'minus ' : '') + 'infinity.')
      : e === 0 ? (m ? 'Exponent 00000: no hidden 1, so it’s ' + sign + '0.' + mb + ' in binary × 2⁻¹⁴ = ' + val + '.' : 'Exponent and mantissa all 0: ' + (s ? '−0, zero with its sign bit on.' : 'zero.'))
      : 'Sign ' + (s ? '1, minus' : '0, plus') + '. Exponent ' + eb + ' is ' + e + ', and ' + e + ' − 15 = ' + minus(e - 15) + '. Mantissa ' + mb + ' after the hidden 1 makes ' + (1 + m / 4) + '. ' + sign + (1 + m / 4) + ' × 2' + sup(e - 15) + ' = ' + val + '.';
    return { w: W, h: H, svg: svgOf(W, H, 1.5, svg),
      alt: '8 lights, ' + outs[0] + ' to ' + outs[outs.length - 1] + ': ' + outs.map(function (o) { return vals[o] ? 'on' : 'off'; }).join(', ') + '. Read as a float: the first is the sign, the next five the exponent, and the last two the mantissa.',
      cap: cap };
  }

  /* ═════════════ the tiny CPU ═════════════ */
  var OPS = { HALT: 0, LOAD: 1, STORE: 2, ADD: 3, SUB: 4, JUMP: 5, JUMPZ: 6, JUMPC: 7, OUT: 8 };        // Level 1's nine
  var NAMES = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JUMPZ', 'JUMPC', 'OUT'];
  var OP_LIST = '`LOAD`, `STORE`, `ADD`, `SUB`, `JUMP`, `JUMPZ`, `JUMPC`, `OUT` and `HALT`';
  var WORDS_P = { DATA: 1, TRACE: 1, LISTING: 1 };
  /* Every instruction: its opcode, and what comes after it.
       none   nothing                         cell   a cell (a label or an address), or register B, which adds 32 to the opcode
       imm    the number itself               reg    register B                        jump   a label or an address to go to
     Below 64 the opcode is in two parts. The low four bits say what to do, and the two above them say where the second number comes
     from: 0 a cell, 16 the instruction's own second byte, 32 register B, 48 the cell that B points at (indirect addressing).
     Level 3 filled in 48 (written `(B)`), JUMPLE 72 and JUMPGT 73, and the stack from 128: PUSH, POP, CALL and RET. Those opcodes
     (L3) are instructions only in a program that uses something of Level 3's, so that a Level 2 program runs as it always did.
     Level 4 added SHL 132, SHR 133 and SYS 134, PUSH B 160 and POP B 161, and 192 for the cell a number above SP (written
     `(SP+2)`), with the low four bits saying what to do, as below 64. Those (L4) are instructions only in a Level 4 program.
     Level 5 added XADD 135, which takes a cell only (kind `mem`), and lets a program define instructions of its own on any opcode
     still free. Still free: 13 and 14 (INC and DEC of a cell), 74 and on for more jumps, 136 to 159, 162 to 191 and 208 up. A
     later level adds a row here, a case in execute(), and its name to MORE; and to a level of its own, as L3, L4 and L5 are. */
  var INS = {}, CODE_NAME = {}, VALID = {}, MORE = [], L3 = {}, L4 = {}, L5 = {};
  (function () {
    var def = function (names, kind, codes, lvl) { names.split(' ').forEach(function (nm, i) { INS[nm] = { code: codes[i], kind: kind, l3: lvl === true || lvl === 3, l4: lvl === 4, l5: lvl === 5 }; if (OPS[nm] === undefined) MORE.push(nm); }); };
    def('HALT OUT SWAP', 'none', [0, 8, 15]);
    def('LOAD STORE ADD SUB AND OR XOR CMP', 'cell', [1, 2, 3, 4, 9, 10, 11, 12]);
    def('LOADI ADDI SUBI ANDI ORI XORI CMPI', 'imm', [17, 19, 20, 25, 26, 27, 28]);
    def('INC DEC', 'reg', [45, 46]);
    def('JUMP JUMPZ JUMPC JUMPNZ JUMPNC JUMPN JUMPNN JUMPV JUMPNV JUMPLT JUMPGE', 'jump', [5, 6, 7, 64, 65, 66, 67, 68, 69, 70, 71]);
    def('JUMPLE JUMPGT', 'jump', [72, 73], true);
    def('PUSH POP RET', 'none', [128, 129, 131], true);
    def('CALL', 'jump', [130], true);
    def('SHL SHR SYS', 'imm', [132, 133, 134], 4);
    def('XADD', 'mem', [135], 5);
    keys(INS).forEach(function (nm) {
      var I = INS[nm];
      CODE_NAME[I.code] = nm + (I.kind === 'reg' ? ' B' : ''); VALID[I.code] = 1; if (I.l3) L3[I.code] = 1; if (I.l4) L4[I.code] = 1; if (I.l5) L5[I.code] = 1;
      if (I.kind === 'cell') { CODE_NAME[I.code + 32] = nm + ' B'; VALID[I.code + 32] = 1; CODE_NAME[I.code + 48] = nm + ' (B)'; VALID[I.code + 48] = 1; L3[I.code + 48] = 1;
        CODE_NAME[I.code + 192] = nm + ' (SP+n)'; VALID[I.code + 192] = 1; L4[I.code + 192] = 1; }
    });
    [160, 161].forEach(function (c) { CODE_NAME[c] = (c === 160 ? 'PUSH' : 'POP') + ' B'; VALID[c] = 1; L4[c] = 1; });
  })();
  var SCREEN = 255, KEYS = 254, SP0 = 254, DEVICES = { screen: SCREEN, keys: KEYS };
  var ascii = function (c) { var v = c.charCodeAt(0); return v >= 32 && v <= 126 ? v : -1; };
  var shownAs = function (v) { return v === 10 ? '\n' : v >= 32 && v <= 126 ? String.fromCharCode(v) : '\uFFFD'; };   // a byte on the screen
  /* UTF-8, from Level 4. A character as its bytes: one for ASCII, and two, three or four for the rest, each after the first
     starting with the bits 10. And bytes back into characters, a byte at a time, as a terminal reads them: anything that can't
     start a character, or a character cut short, shows as U+FFFD, the replacement character. */
  var utf8 = function (s) {
    var out = [];
    Array.from(String(s)).forEach(function (c) {
      var p = c.codePointAt(0);
      if (p < 0x80) out.push(p);
      else if (p < 0x800) out.push(0xC0 | p >> 6, 0x80 | p & 63);
      else if (p < 0x10000) out.push(0xE0 | p >> 12, 0x80 | p >> 6 & 63, 0x80 | p & 63);
      else out.push(0xF0 | p >> 18, 0x80 | p >> 12 & 63, 0x80 | p >> 6 & 63, 0x80 | p & 63);
    });
    return out;
  };
  var cpText = function (p) { return p === 10 ? '\n' : p < 32 || (p >= 127 && p < 160) ? '\uFFFD' : String.fromCodePoint(p); };
  function Utf8() {
    var need = 0, cp = 0, min = 0;
    var put = function (v) {
      if (need) {
        if ((v & 0xC0) !== 0x80) { need = 0; return '\uFFFD' + put(v); }
        cp = cp << 6 | v & 63; if (--need) return '';
        return cp < min || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF) ? '\uFFFD' : cpText(cp);
      }
      if (v < 0x80) return cpText(v);
      if (v >= 0xC2 && v <= 0xDF) { need = 1; cp = v & 31; min = 0x80; return ''; }
      if (v >= 0xE0 && v <= 0xEF) { need = 2; cp = v & 15; min = 0x800; return ''; }
      if (v >= 0xF0 && v <= 0xF4) { need = 3; cp = v & 7; min = 0x10000; return ''; }
      return '\uFFFD';
    };
    return { put: put, end: function () { var e = need ? '\uFFFD' : ''; need = 0; return e; } };
  }
  var fromUtf8 = function (bytes) { var d = Utf8(); return bytes.map(d.put).join('') + d.end(); };
  /* the whole character that starts at bytes[i], if it's a valid one of two bytes or more: [its text, how many bytes] */
  var charAt8 = function (bytes, i) {
    var b = bytes[i], n = b >= 0xC2 && b <= 0xDF ? 1 : b >= 0xE0 && b <= 0xEF ? 2 : b >= 0xF0 && b <= 0xF4 ? 3 : 0, d = Utf8(), t = '', k;
    if (!n || i + n > bytes.length - 1) return null;
    for (k = 0; k <= n; k++) t = d.put(bytes[i + k]);
    return t && t !== '\uFFFD' && t.codePointAt(0) >= 160 ? [t, n + 1] : null;
  };
  var isB = function (t) { return t === 'B'; };                                                       // the register is a capital B: a cell called b stays a cell
  var byteOf = function (v) { return ((v % 256) + 256) % 256; };
  var snum = function (t) { return /^-\d+$/.test(t) ? -parseInt(t.slice(1), 10) : num(t); };              // a number that may be below 0
  /* Level 5's words, each on a line of its own (`cores` with a number after it), and the words a new instruction can't be called */
  var WORDS_5 = { TICKS: 1, PIPELINE: 1, PREDICT: 1, CACHE: 1, CORES: 1, DEFINE: 1 };
  var TAKEN = { DATA: 1, TRACE: 1, LISTING: 1, SIGNED: 1, SYMBOLS: 1, USER: 1, TYPED: 1, B: 1, SP: 1 };
  var FREE_TIP = 'Choose one that isn’t taken, such as 13, 14, 74 to 127, or 136 to 159.';
  function assemble(setup, code) {
    var P = { items: [], labels: {}, dataLabels: [], dataItem: {}, flags: {}, at: {}, end: 0, uses: {}, wide: false, l3: false, l4: false, l5: false, typed: '', defs: {}, defName: {}, flagLine: {} }, pending = [], addr = 0;
    /* A program that uses anything Level 1 didn't have is shown with the bigger CPU's registers and flags. */
    P.wide = lines(setup).concat(lines(code)).some(function (raw) {
      var w = bare(raw).replace(/^[^\s:]+\s*:\s*/, '').split(/[\s,]+/)[0].toUpperCase();
      return w === 'SIGNED' || (INS[w] !== undefined && OPS[w] === undefined) || WORDS_5[w] === 1;
    });
    /* Level 5: the names of instructions a program defines, found first, so that a line can use one defined further down */
    lines(setup).concat(lines(code)).forEach(function (raw) {
      var m = /^define\s+([A-Za-z_]\w*)/i.exec(bare(raw));
      if (m && !INS[m[1].toUpperCase()] && !TAKEN[m[1].toUpperCase()] && !WORDS_5[m[1].toUpperCase()]) P.defName[m[1].toUpperCase()] = { name: m[1].toUpperCase(), pending: true };
    });
    var NONE_TIP = { OUT: '`OUT` prints whatever is in A. To print a cell, `LOAD` it first.', SWAP: '`SWAP` swaps what’s in A and B, on its own.',
      PUSH: '`PUSH` puts what’s in A on the stack, on its own.', POP: '`POP` takes the top of the stack back into A, on its own.',
      RET: '`RET` goes back to just after the last `CALL`, on its own.', HALT: '`HALT` stops the program, on its own.' };
    /* One instruction of the CPU, from its words: for a line, and for a step of an instruction the program defines */
    var insItem = function (words, w, n, mine, t, bad) {
      var kind = INS[w].kind, takes = kind !== 'none', old = OPS[w] !== undefined;
      if (INS[w].l3) P.l3 = true; if (INS[w].l4) P.l4 = true; if (INS[w].l5) P.l5 = true;
      if (w === 'PUSH' || w === 'POP' || w === 'CALL' || w === 'RET') P.uses.SP = true;
      if (takes && words.length !== 2) {
        if (kind === 'imm') bad(w + (words.length < 2 ? ' needs a number after it' : ' takes one number, and this has ' + (words.length - 1)) + '.', 'The number itself goes in the instruction, such as `' + w + ' 5`.');
        if (kind === 'reg') bad(w + (words.length < 2 ? ' needs a register after it' : ' takes one register, and this has ' + (words.length - 1)) + '.', '`' + w + ' B` ' + (w === 'INC' ? 'adds 1 to' : 'takes 1 from') + ' register B.');
        bad(w + (words.length < 2 ? ' needs an address after it' : ' takes one address, and this has ' + (words.length - 1)) + '.', old ? 'Give a label or an address, such as `' + w + ' x`.' : w === 'CALL' ? 'Give the label of the subroutine, such as `CALL show`.' : kind === 'jump' ? 'Give the label to jump to, such as `' + w + ' loop`.' : kind === 'mem' ? 'Give the label of a cell, such as `' + w + ' count`.' : 'Give a label, an address or `B`, such as `' + w + ' x`.');
      }
      if ((w === 'PUSH' || w === 'POP') && words.length === 2 && isB(words[1])) { P.l4 = true; P.uses.B = true; return { op: w, arg: 'B', plusB: true, line: n, mine: mine, size: 2, text: t }; }   // PUSH B and POP B
      if (!takes && words.length > 1) bad(w + ' takes nothing after it.', NONE_TIP[w]);
      return { op: w, arg: takes ? words[1] : null, line: n, mine: mine, size: 2, text: t };
    };
    /* Level 5: `define NAME n: step, step`, an instruction of the program's own, with up to 4 steps */
    var define = function (t, n, mine, bad) {
      var m = /^define\s+(\S+)\s+(\S+?)\s*:\s*(.*)$/i.exec(t) || /^define\s+(\S+)\s*(\S*?)\s*:\s*(.*)$/i.exec(t), N, D, code, other;
      if (!m) bad('A new instruction is written `define`, then its name, its opcode, a colon, and its steps.', 'Such as `define INCM 13: LOAD @, ADDI 1, STORE @`.');
      N = m[1].toUpperCase();
      if (!isName(m[1])) bad(m[1] + ' can’t be the name of an instruction.', 'A name starts with a letter, and has only letters, numbers and `_` in it, such as `INCM`.');
      if (INS[N] || TAKEN[N] || WORDS_5[N]) bad(N + ' is a word the CPU already uses.', 'Give your instruction a name of its own, such as `INCM`.');
      if (P.defName[N] && !P.defName[N].pending) bad('The instruction ' + N + ' is defined twice.', 'Each instruction of your own needs a name of its own.');
      if (!m[2]) bad(N + ' needs an opcode, between its name and the colon.', 'Such as `define ' + N + ' 13: …`. ' + FREE_TIP);
      code = num(m[2]);
      if (code === null) bad(m[2] + ' isn’t a number, and an opcode is one.', FREE_TIP);
      if (code > 255) bad('An opcode is one byte, so it can’t be ' + m[2] + '.', FREE_TIP);
      if (VALID[code]) bad(code + ' is already the opcode of `' + CODE_NAME[code] + '`.', FREE_TIP);
      if ((other = P.defs[code])) bad(code + ' is already the opcode of `' + other.name + '`.', FREE_TIP);
      var steps = m[3].split(',').map(function (s) { return s.trim(); });
      if (steps.length === 1 && !steps[0]) bad(N + ' has no steps after the colon.', 'List the CPU’s instructions it should do, with commas between them, such as `LOAD @, ADDI 1, STORE @`.');
      if (steps.some(function (s) { return !s; })) bad('One of ' + N + '’s steps is empty.', 'Put one instruction between each pair of commas.');
      if (steps.length > 4) bad('An instruction of your own can have up to 4 steps, and ' + N + ' has ' + steps.length + '.', 'A real CPU keeps steps like these in a small memory of its own, its microcode, and the workbench has room for 4.');
      D = { name: N, code: code, line: n, takes: false, raw: [], text: t };
      steps.forEach(function (s, k) {
        var ws = toks(s), sw = ws[0].toUpperCase();
        var sbad = function (detail, tip) { bad('In ' + N + ': ' + detail, tip); };
        if (P.defName[sw] || sw === 'DEFINE') sbad(ws[0] + ' isn’t one of the CPU’s own instructions, and each step has to be.', 'Write out its steps here instead.');
        if (!INS[sw]) { var close = near(ws[0], NAMES.concat(MORE)); sbad(ws[0] + ' isn’t an instruction.', (close ? 'Did you mean `' + close + '`? ' : '') + 'Each step is one of the CPU’s instructions, such as `ADDI 1`.'); }
        var st = insItem(ws, sw, n, mine, s, sbad);
        st.step = true;
        if (st.arg === '@') D.takes = true;
        var ends = INS[sw].kind === 'jump' || sw === 'RET' || sw === 'HALT';
        if (ends && k < steps.length - 1) sbad('`' + sw + '` can only be the last step.', 'Once the CPU has jumped or stopped, the steps after it would never run.');
        D.raw.push(st);
      });
      D.jumps = INS[D.raw[D.raw.length - 1].op].kind === 'jump' || D.raw[D.raw.length - 1].op === 'RET';
      P.defs[code] = D; P.defName[N] = D; P.l5 = true;
    };
    [['setup', setup], ['code', code]].forEach(function (part) {
      var mine = part[0] === 'code';
      lines(part[1]).forEach(function (raw, i) {
        var n = mine ? i + 1 : 0, t = bare(raw), m, label = null, words, w, it;
        var bad = function (detail, tip) { throw new Oops('Program', n, detail, tip); };
        if (!t) return;
        if (/=/.test(unq(t))) bad('This is a program for the CPU, and that line is part of a circuit.', 'A program has one instruction on each line, such as `LOAD x`.');
        if ((m = /^([^\s:]+)\s*:\s*(.*)$/.exec(t))) {
          label = m[1]; t = m[2];
          if (!isName(label)) bad(label + ' can’t be a label.', 'A label starts with a letter, and has only letters, numbers and `_` in it, such as `loop` or `total`.');
          if (OPS[label.toUpperCase()] !== undefined || WORDS_P[label.toUpperCase()]) bad(label + ' is a word the CPU uses, so it can’t be a label.', 'Call it something else, such as `loop` or `count`.');
          if (P.labels[label] !== undefined) bad('The label ' + label + ' is used twice.', 'Each label marks one place, so each needs a name of its own.');
          P.labels[label] = -1;
        }
        if (!t) { if (label) pending.push(label); return; }
        if (/\(/.test(t)) t = t.replace(/\(\s*([^()\s]*)\s*\)/g, '($1)');                  // `( B )` is `(B)`
        if (/\(\s*SP\b/.test(t) && !/["']/.test(t)) t = t.replace(/\(\s*SP\s*(?:\+\s*(\w+)\s*)?\)/g, function (x, k) { return k === undefined ? '(SP)' : '(SP+' + k + ')'; });   // and `( SP + 2 )` is `(SP+2)`
        words = toks(t); w = words[0].toUpperCase();
        if (w === 'TRACE' || w === 'LISTING' || w === 'SIGNED' || w === 'SYMBOLS' || w === 'USER' || w === 'TICKS' || w === 'PIPELINE' || w === 'PREDICT' || w === 'CACHE') {
          if (label || words.length > 1) bad(words[0] + ' goes on a line of its own.', 'Write `' + w.toLowerCase() + '` alone on a line.');
          P.flags[w.toLowerCase()] = 1; P.flagLine[w.toLowerCase()] = n; if (w === 'SYMBOLS') P.l3 = true; if (w === 'USER') P.l4 = true; if (WORDS_5[w]) P.l5 = true;
          return;
        }
        if (w === 'CORES') {                                                                // Level 5: how many cores run the program
          if (label) bad('cores goes on a line of its own.', 'Write `cores` and the number of cores, such as `cores 2`.');
          var nc = words.length === 2 ? num(words[1]) : null;
          if (nc === null) bad('cores needs the number of cores after it.', 'Write it as `cores 2`, for 2 cores: anything from 1 to 8.');
          if (nc < 1 || nc > 8) bad('The workbench has room for 1 to 8 cores, and this asks for ' + words[1] + '.', 'Write it as `cores 2`, say.');
          if (P.cores && P.cores !== nc) bad('This task’s CPU already has ' + plural(P.cores, 'core') + '.', 'Leave the cores line out.');
          P.cores = nc; P.flagLine.cores = n; P.l5 = true;
          return;
        }
        if (w === 'DEFINE') {                                                               // Level 5: an instruction of the program's own
          if (label) bad('define goes on a line of its own.', 'Put the label on the line where the new instruction is used.');
          define(t, n, mine, bad);
          return;
        }
        if (w === 'TYPED') {                                                                // what was typed on the keyboard, for `keys`
          var q = words[1] || '';
          if (label) bad('typed goes on a line of its own.', 'Write `typed` and the text in quotes, such as `typed "hello"`.');
          if (words.length !== 2 || !/^["']/.test(q)) bad('What was typed goes in quotes.', 'Write it as `typed "hello"`.');
          if (q.length < 2 || q.charAt(q.length - 1) !== q.charAt(0)) bad('The text ' + q + ' has no closing quote.', 'End it with the same mark it starts with, such as `typed "hello"`.');
          Array.from(q.slice(1, -1)).forEach(function (c) { if (c.codePointAt(0) > 127) P.l4 = true; else if (ascii(c) < 0) bad(c + ' isn’t an ASCII character, so it isn’t one byte.', 'Use the letters, digits and marks of an English keyboard.'); });
          P.typed += q.slice(1, -1); P.l3 = true;
          return;
        }
        if (w === 'DATA') {
          if (words.length < 2) bad('DATA needs a number after it.', 'Put a number from 0 to 255 after it, such as `DATA 7`.');
          var bytes = [], str = false;
          words.slice(1).forEach(function (x) {
            if (/^["']/.test(x)) {
              if (x.length < 2 || x.charAt(x.length - 1) !== x.charAt(0)) bad('The string ' + x + ' has no closing quote.', 'End it with the same mark it starts with, such as `DATA "Hi", 0`.');
              Array.from(x.slice(1, -1)).forEach(function (c) {
                if (c.codePointAt(0) > 127) { P.l4 = true; bytes.push.apply(bytes, utf8(c)); return; }          // beyond ASCII: its UTF-8 bytes
                if (ascii(c) < 0) bad(c + ' isn’t an ASCII character, so it isn’t one byte.', 'Use the letters, digits and marks of an English keyboard. Other characters take two bytes or more in UTF-8.'); bytes.push(ascii(c));
              });
              str = true; return;
            }
            var v = snum(x);
            if (v === null) bad(x + ' isn’t a number.', 'DATA puts a number in memory: a whole number from 0 to 255, such as `DATA 7`, `DATA 0b111` or `DATA 0x07`.');
            if (v > 255) bad(x + ' is too big for one byte.', 'Each memory cell holds one byte: a number from 0 to 255.');
            if (v < -128) bad(x + ' is too far below 0 for one byte.', 'Read as a signed number, a byte goes from -128 to 127.');
            bytes.push(byteOf(v));
          });
          if (!bytes.length) bad('An empty string puts nothing in memory.', 'Put something after `DATA`, such as `DATA "Hi", 0`.');
          if (bytes.length > 1 || str) P.l3 = true;
          it = { data: bytes[0], bytes: bytes, str: str, line: n, mine: mine, size: bytes.length, text: t };
        } else if (INS[w]) {
          it = insItem(words, w, n, mine, t, bad);
        } else if (P.defName[w]) {                                                          // an instruction the program defines (Level 5)
          var D0 = P.defName[w], takesD = !D0.pending ? D0.takes : null;
          it = { op: w, def: D0, arg: words.length > 1 ? words[1] : null, line: n, mine: mine, size: 2, text: t };
          if (words.length > 2) bad(w + ' takes one thing after it at most, and this has ' + (words.length - 1) + '.', 'What comes after it is the byte its `@` stands for.');
          if (takesD === true && words.length < 2) bad(w + ' needs something after it, for the `@` in its steps.', 'Such as `' + w + ' count`.');
          if (takesD === false && words.length > 1) bad(w + ' takes nothing after it.', 'None of its steps has an `@` in it.');
        } else {
          /* In a program that is plainly for the bigger CPU, any instruction may be the one that was meant. Otherwise the suggestion is
             Level 1's, as it always was, unless the word is one letter out from a newer instruction and further from every older one. */
          var first = NAMES.concat(['DATA']), close = near(words[0], first), newer = null;
          if (P.wide) close = near(words[0], first.concat(MORE));
          else if (!GATE[w] && w.length > 3 && !near(words[0], first, false, 2)) newer = near(words[0], MORE, false, 2);
          if (newer) close = newer;
          bad(words[0] + ' isn’t an instruction.', (close ? 'Did you mean `' + close + '`? ' : '') + (P.wide || newer ? 'Each line starts with an instruction, such as `LOADI 5`, or with a label and a colon.' : 'The instructions are ' + OP_LIST + '. `DATA` puts a number in memory.'));
        }
        it.addr = addr; it.labels = pending.concat(label ? [label] : []); pending = [];
        it.labels.forEach(function (l) { P.labels[l] = addr; if (it.data !== undefined) { P.dataLabels.push(l); P.dataItem[l] = it; } });
        P.items.push(it); P.at[addr] = it;
        for (var k = 1; it.data !== undefined && k < it.size; k++) P.at[addr + k] = it;          // every byte of a row of data is data
        addr += it.size;
        if (addr > 256) bad('The program doesn’t fit in memory.', 'Memory has 256 cells, numbered 0 to 255, and the program and its data must fit in them.');
      });
    });
    pending.forEach(function (l) { P.labels[l] = addr; });
    P.end = addr;
    if (!P.items.length) throw new Oops('Program', 0, 'There’s nothing to run yet.', 'Write one instruction on each line, such as `LOAD x`, and end with `HALT`.');
    P.mem = []; for (var i = 0; i < 256; i++) P.mem.push(0);
    /* The second byte of an instruction: a line's, or a step's of an instruction the program defines, where `@` stands for the
       second byte of the line that uses it. An instruction the program defines takes a byte as an immediate does. */
    var encode = function (it) {
      var I = it.def ? { code: it.def.code, kind: 'imm' } : INS[it.op], code = I.code, a = 0, tok = it.arg, cell = true, d;
      var stop = function (detail, tip) { throw new Oops('Program', it.line, detail, tip); };
      if (it.def && !it.def.takes) return { code: code, a: 0, cell: false };
      if (tok === '@' && it.step) {
        if (it.op === 'SHL' || it.op === 'SHR' || it.op === 'SYS') stop('In ' + it.stepOf + ': the number after ' + it.op + ' has to be written in the step itself.', 'Such as `' + it.op + (it.op === 'SYS' ? ' 1' : ' 2') + '`.');
        if (I.kind !== 'none' && I.kind !== 'reg') return { code: code, a: 0, cell: false, dyn: true };
      }
      if (tok === '@' && P.l5 && !it.step) stop('`@` only means something in the steps of an instruction you define.', 'Where the instruction is used, write the byte that `@` stands for, such as a label or a number.');
      var noLabel = function () {
        var close = near(tok, keys(P.labels).concat(P.wide || P.l3 ? keys(DEVICES) : []), true);
        stop('There’s no label called ' + tok + '.', close ? 'Did you mean `' + close + '`? Labels have to match exactly, capitals too.' : tok === 'b' && P.wide ? 'If you mean the register, it’s a capital `B`.' : 'Put `' + tok + ':` at the start of the line it names, such as `' + tok + ': DATA 0`.');
      };
      /* `screen` and `keys` name the two devices, unless the program has labels of its own with those names */
      var device = function () { if (P.labels[tok] !== undefined || DEVICES[tok] === undefined) return null; P.l3 = true; return DEVICES[tok]; };
      var chr = tok && /^["']/.test(tok) ? tok : null;                                      // a character in quotes
      var charOf = function () {
        var s = tok.slice(1, -1);
        if (tok.length < 2 || tok.charAt(tok.length - 1) !== tok.charAt(0)) stop('The character ' + tok + ' has no closing quote.', 'Put one character between quotes, such as `' + it.op + ' "a"`.');
        var cs = Array.from(s);
        if (cs.length !== 1) stop(tok + (cs.length ? ' is ' + cs.length + ' characters' : ' has no character in it') + ', and an instruction holds one.', 'Put one character between the quotes, such as `' + it.op + ' "a"`. A string goes in memory, with `DATA`.');
        if (s.codePointAt(0) > 127) stop(s + ' is ' + utf8(s).length + ' bytes in UTF-8, ' + list(utf8(s)) + ', and an instruction holds one byte.', 'Work on its bytes one at a time, or keep it in memory with `DATA`.');
        if (ascii(s) < 0) stop(s + ' isn’t an ASCII character, so it isn’t one byte.', 'Use the letters, digits and marks of an English keyboard.');
        P.l3 = true; return ascii(s);
      };
      if (it.plusB) { code += 32; cell = false; }                                          // PUSH B and POP B
      else if (I.kind === 'reg') {
        if (!isB(tok)) stop(it.op + ' works on register B, and this has ' + tok + '.', '`' + it.op + ' B` ' + (it.op === 'INC' ? 'adds 1 to' : 'takes 1 from') + ' B. For A, use `' + (it.op === 'INC' ? 'ADDI' : 'SUBI') + ' 1`.');
        P.uses.B = true; cell = false;
      } else if (I.kind === 'imm') {
        cell = false;
        if (chr) a = charOf();
        else if ((a = snum(tok)) === null) {
          if (P.labels[tok] !== undefined) a = P.labels[tok];                  // a label here is its address: the number of the cell, not what's in it
          else if (it.def && (isB(tok) || /^\(/.test(tok))) stop(it.op + ' takes a byte for its `@`, a number or a label, and ' + tok + (isB(tok) ? ' is a register.' : ' is a cell.'), 'Such as `' + it.op + ' count`, with the label of a cell.');
          else if (isB(tok)) stop(it.op + ' takes a number, and B is a register.', 'To use what’s in B, write `' + it.op.slice(0, -1) + ' B`.');
          else if (tok === '(B)') stop(it.op + ' takes a number, and (B) is a cell.', 'To use the cell that B points at, write `' + it.op.slice(0, -1) + ' (B)`.');
          else if (/^\(SP/.test(tok) && INS[it.op.slice(0, -1)]) stop(it.op + ' takes a number, and ' + tok + ' is a cell.', 'To use what’s in that cell, write `' + it.op.slice(0, -1) + ' ' + tok + '`.');
          else if ((d = device()) !== null) a = d;
          else noLabel();
        } else {
          if (a > 255) stop(tok + ' is too big for one byte.', 'The number in an instruction is one byte: 0 to 255, or -128 to 127 read as a signed number.');
          if (a < -128) stop(tok + ' is too far below 0 for one byte.', 'The number in an instruction is one byte: 0 to 255, or -128 to 127 read as a signed number.');
          a = byteOf(a);
        }
        if ((it.op === 'SHL' || it.op === 'SHR') && (a < 1 || a > 7)) stop('A shift goes 1 to 7 places, and this is ' + tok + '.', 'A byte has eight bits, so `' + it.op + ' 3`, say, moves them three places ' + (it.op === 'SHL' ? 'left' : 'right') + '.');
        if (it.op === 'SYS' && a !== 0 && a !== 1 && a !== 60) stop('There’s no system call ' + tok + ' on the workbench.', 'It has `SYS 0` to read, `SYS 1` to write and `SYS 60` to exit, the numbers Linux uses on x86-64. A real kernel answers a number it doesn’t know with -38, which means “no such system call”.');
      } else if (I.kind !== 'none') {
        if (chr) stop(it.op + ' takes ' + (I.kind === 'jump' ? 'a label to go to' : 'an address') + ', and ' + tok + ' is a character.', INS[it.op + 'I'] ? 'To use the character’s code itself, write `' + it.op + 'I ' + tok + '`.' : I.kind === 'mem' ? 'Give the label of a cell, such as `' + it.op + ' count`.' : 'Give a label, such as `' + it.op + ' loop`.');
        a = num(tok);
        if (a === null) {
          if (P.labels[tok] !== undefined) a = P.labels[tok];                  // a label called B is still a label, as it always was
          else if (I.kind === 'mem' && (isB(tok) || tok === 'A' || /^\(/.test(tok))) stop(it.op + ' works on a cell named by a label or an address, and ' + tok + ' isn’t one.', 'Give it the label of the cell, such as `' + it.op + ' count`.');
          else if (isB(tok) && I.kind === 'cell') { code += 32; a = 0; cell = false; P.uses.B = true; }
          else if (tok === '(B)' && I.kind === 'cell') { code += 48; a = 0; cell = false; P.uses.B = true; P.l3 = true; }
          else if ((d = /^\(SP(?:\+(\w+))?\)$/.exec(tok)) && I.kind === 'cell') {           // (SP+2): the cell 2 above the top of the stack
            a = d[1] === undefined ? 0 : num(d[1]);
            if (a === null) stop('The number after SP+ has to be a number, and this is ' + d[1] + '.', 'Write how many cells above the top, such as `' + it.op + ' (SP+2)`.');
            if (a > 255) stop(d[1] + ' is past the end of memory.', 'The top of the stack is `(SP)`, the item under it `(SP+1)`, and so on.');
            code += 192; cell = false; P.uses.SP = true; P.l4 = true;
          }
          else if (/^\(\s*sp\b/i.test(tok) && !/^\(\s*SP\b/.test(tok) && I.kind === 'cell') stop('The stack pointer is a capital SP.', 'Write `' + it.op + ' (SP+1)`, say, for the cell 1 above the top of the stack.');
          else if (/^\(SP-/.test(tok) && I.kind === 'cell') stop('Below SP is free space, so nothing of the program’s is there.', 'Count up from the top of the stack: `(SP)` is the top item, and `(SP+1)` the one under it.');
          else if (isB(tok)) stop('A jump goes to a label or an address, and B is a register.', it.op === 'CALL' ? 'Give the label of the subroutine, such as `CALL show`.' : 'Give the label to jump to, such as `' + it.op + ' loop`.');
          else if (tok === '(B)') stop('A jump goes to a label or an address, and (B) is a cell.', it.op === 'CALL' ? 'Give the label of the subroutine, such as `CALL show`.' : 'Give the label to jump to, such as `' + it.op + ' loop`.');
          else if (/^\(.*\)$/.test(tok) && I.kind === 'cell') stop('Only register B can hold the address of a cell, so only B goes in the brackets.', 'Write `' + it.op + ' (B)` for the cell that B points at.');
          else if (tok === 'A' && I.kind === 'cell' && P.wide) stop(it.op + ' already works on A, so A can’t come after it.', 'Name a cell, or register `B`.');
          else if (I.kind === 'cell' && (d = device()) !== null) a = d;
          else noLabel();
        } else if (a > 255) stop(tok + ' is past the end of memory.', 'Addresses go from 0 to 255. It’s usually clearer to use a label.');
      }
      return { code: code, a: a, cell: cell };
    };
    keys(P.defs).forEach(function (c) {                                                    // the steps of each instruction the program defines
      var D = P.defs[c];
      D.steps = D.raw.map(function (st) { st.stepOf = D.name; var e = encode(st); return { op: st.op, code: e.code, a: e.a, dyn: !!e.dyn, text: st.text }; });
    });
    P.items.forEach(function (it) {
      if (it.data !== undefined) { it.bytes.forEach(function (b, k) { P.mem[it.addr + k] = b; }); return; }
      if (it.def) {                                                                         // used before the line that defines it: its operand is checked here
        it.def = P.defName[it.op];
        if (it.def.takes && it.arg === null) throw new Oops('Program', it.line, it.op + ' needs something after it, for the `@` in its steps.', 'Such as `' + it.op + ' count`.');
        if (!it.def.takes && it.arg !== null) throw new Oops('Program', it.line, it.op + ' takes nothing after it.', 'None of its steps has an `@` in it.');
      }
      var e = encode(it);
      P.mem[it.addr] = e.code; P.mem[it.addr + 1] = e.a;
      it.code = e.code; it.target = e.cell ? e.a : -1;
    });
    /* Level 5: how the program is timed, if it is: on a simple CPU, a pipelined one, with a cache, or on several cores */
    var F = P.flags;
    if (F.ticks || F.pipeline || F.predict || F.cache || P.cores) P.time = { pipe: !!(F.pipeline || F.predict), predict: !!F.predict, cache: !!F.cache, cores: P.cores || 1 };
    if (P.cores > 1) {
      if (F.user) throw new Oops('Program', P.flagLine.user, '`user` isn’t on the workbench for a program on several cores.', 'Take out the `user` line, and end each core with `HALT`.');
      P.items.forEach(function (it) { if (it.op === 'SYS') throw new Oops('Program', it.line, '`SYS` isn’t on the workbench for a program on several cores.', 'Show what you need with `OUT`, and end each core with `HALT`.'); });
      keys(P.defs).forEach(function (c) { P.defs[c].steps.forEach(function (st) { if (st.op === 'SYS') throw new Oops('Program', P.defs[c].line, '`SYS` isn’t on the workbench for a program on several cores.', 'Show what you need with `OUT`, and end each core with `HALT`.'); }); });
      P.uses.B = true;                                                                      // each core starts with its number in B
    }
    if (P.l5) P.l4 = true;
    if (P.l4) P.l3 = true;
    if (P.uses.B || P.l3) P.wide = true;
    return P;
  }
  /* A row of bytes as the memory list shows it: numbers with commas, and a string's characters back in quotes. */
  function rowText(bytes, str, sg, utf) {
    if (!str) return bytes.map(function (b) { return String(sg(b)); }).join(', ');
    var out = [], run = '', i, c;
    for (i = 0; i < bytes.length; i++) {
      var b = bytes[i];
      if (b >= 32 && b <= 126 && b !== 34) run += String.fromCharCode(b);
      else if (utf && (c = charAt8(bytes, i))) { run += c[0]; i += c[1] - 1; }         // in a Level 4 program, a character of UTF-8 shows as itself
      else { if (run) out.push('"' + run + '"'); run = ''; out.push(String(sg(b))); }
    }
    if (run) out.push('"' + run + '"');
    return out.join(', ');
  }
  function execute(P, opts) {
    var mem = P.mem.slice(), A = 0, B = 0, Cf = 0, Zf = 1, Nf = 0, Vf = 0, PC = 0, SP = SP0, out = [], steps = 0, trace = [], tsteps = [], more = false, err = null, op, arg, at, it, shown = '';
    /* Level 5: time. T is null for a program that isn't timed, and then none of what follows on it runs. Each core has its own
       registers, which are loaded into A, B and the rest while it runs, and its own clock, cache and guesses about jumps. */
    var T = P.time || null, NC = T ? T.cores : 1, cores = [], cur = 0, core = null, memX = 0, jumped = false, stopNow = false, cmarks = [], printed = null, pipeRec = [];
    var load = function (k) { core = cores[k]; cur = k; A = core.A; B = core.B; Cf = core.C; Zf = core.Z; Nf = core.N; Vf = core.V; PC = core.PC; SP = core.SP; };
    var save = function () { core.A = A; core.B = B; core.C = Cf; core.Z = Zf; core.N = Nf; core.V = Vf; core.PC = PC; core.SP = SP; };
    if (T) {
      for (var c0 = 0; c0 < NC; c0++) cores.push({ n: c0, A: 0, B: NC > 1 ? c0 : 0, C: 0, Z: 1, N: 0, V: 0, PC: 0, SP: SP0 - (NC > 1 ? 16 * c0 : 0), top: SP0 - (NC > 1 ? 16 * c0 : 0),
        steps: 0, clock: T.pipe ? 2 : 0, done: false, ins: 0, trips: 0, hits: 0, misses: 0, taken: 0, jumps: 0, wrong: 0, lost: 0, lines: [], guess: {} });
      load(0);
    }
    var sg = P.flags.signed ? function (v) { return v > 127 ? v - 256 : v; } : function (v) { return v; };
    var cellText = function (l) { var d = P.dataItem[l], a = P.labels[l]; return d.size > 1 ? rowText(mem.slice(a, a + d.size), d.str, sg, P.l4) : String(sg(mem[a])); };
    var cells = function () { return P.dataLabels.map(function (l) { return [l, cellText(l)]; }); };
    var regs = function () {
      var r = [['PC', String(PC)], ['A', String(sg(A))]];
      if (NC > 1) r.unshift(['core', String(cur)]);
      if (P.uses.B) r.push(['B', String(sg(B))]);
      if (P.uses.SP) r.push(['SP', String(SP)]);
      if (P.wide) r.push(['Z', String(Zf)], ['N', String(Nf)]);
      r.push(['C', String(Cf)]);
      if (P.wide) r.push(['V', String(Vf)]);
      if (T) r.push(['ticks', String(core.clock)]);
      return r.concat(cells());
    };
    var lineAt = function (a) { return P.at[a] && P.at[a].mine ? P.at[a].line : 0; };
    var fail = function (line, detail, tip) { err = new Oops('Running', line, (NC > 1 ? 'On core ' + cur + ': ' : '') + detail, tip); };
    /* The flags. Z and N follow every number that's loaded or worked out. C is the carry out of an addition, or the borrow of a
       subtraction. V says that the answer, read as a signed number, didn't fit: two numbers of one sign gave an answer of the other. */
    var zn = function (v) { Zf = v === 0 ? 1 : 0; Nf = v > 127 ? 1 : 0; return v; };
    var add = function (a, b) { var r = a + b; Cf = r > 255 ? 1 : 0; r &= 255; Vf = (a ^ r) & (b ^ r) & 128 ? 1 : 0; return zn(r); };
    var sub = function (a, b) { var r = a - b; Cf = r < 0 ? 1 : 0; r &= 255; Vf = (a ^ b) & (a ^ r) & 128 ? 1 : 0; return zn(r); };
    /* The devices, in a Level 3 program only: loading `keys` takes the next key typed (0 when there are none left), and storing to
       `screen` shows a character. Reading the screen gives 0, and storing to the keyboard does nothing. Everywhere else is memory. */
    var io = P.l3, typed = String(opts.typed !== undefined ? opts.typed : P.typed || ''), scr = [];
    var keyq = P.l4 ? utf8(typed) : typed.split('').map(function (c) { return c.charCodeAt(0) & 255; });
    /* From Level 4, the screen reads its bytes as UTF-8, and a user program may not reach the devices itself. */
    var dec = P.l4 ? Utf8() : null, user = !!P.flags.user, exit;
    var show = function (v) { scr.push(v); shown += dec ? dec.put(v) : shownAs(v); };
    /* Level 5: a trip to memory. Without a cache it costs 10 ticks. With one, a hit costs 1 and a miss 10, and brings the block of
       4 bytes in, in place of the line used longest ago. The devices are never cached. A write takes the block out of every other
       core's cache, so that none of them can go on reading an old copy. */
    var touch = function (a, write) {
      if (!T) return;
      core.trips++;
      if ((io && (a === KEYS || a === SCREEN)) || !T.cache) { memX += 10; if (T.cache) cmarks.push('dev'); return; }
      var b = a >> 2, L = core.lines, i = L.indexOf(b);
      if (i >= 0) { L.splice(i, 1); L.push(b); memX += 1; core.hits++; cmarks.push('hit'); }
      else { L.push(b); if (L.length > 4) L.shift(); memX += 10; core.misses++; cmarks.push('miss'); }
      if (write && NC > 1) cores.forEach(function (o) { var j = o.lines.indexOf(b); if (o !== core && j >= 0) o.lines.splice(j, 1); });
    };
    var deny = function () { fail(lineAt(at), 'A user program can’t reach the screen or the keyboard itself: they belong to the kernel.', 'Ask the kernel with a system call. `SYS 1` writes to the screen, and `SYS 0` reads the keys.'); };
    var rd = function (a, quiet) { if (!quiet) touch(a, false); if (io && user && (a === KEYS || a === SCREEN)) { deny(); return 0; } if (io && a === KEYS) return keyq.length ? keyq.shift() : 0; if (io && a === SCREEN) return 0; return mem[a]; };
    var wr = function (a, v, quiet) { if (!quiet) touch(a, true); if (io && user && (a === KEYS || a === SCREEN)) { deny(); return; } if (io && a === SCREEN) { show(v); return; } if (io && a === KEYS) return; mem[a] = v; };
    /* The stack: SP points at the top item, and it grows down from just under the devices. On several cores, each core has 16 cells. */
    var push = function (v) {
      if (SP - 1 < P.end) { fail(lineAt(at), 'The stack has grown down as far as the program, and the next item would go at address ' + (SP - 1) + ', over the program’s own bytes.', 'Each `PUSH` needs a `POP`, and each `CALL` a `RET`. One of them in a loop without the other fills memory in the end.'); return false; }
      if (NC > 1 && SP - 1 < core.top - 16) { fail(lineAt(at), 'This core’s stack is full: each core has 16 cells of it, and the next item would go into the stack of core ' + (cur + 1) + '.', 'Each `PUSH` needs a `POP`, and each `CALL` a `RET`.'); return false; }
      touch(SP - 1, true); SP--; mem[SP] = v; return true;
    };
    var pop = function (what) { if (SP >= (core ? core.top : SP0)) { fail(lineAt(at), what === 'RET' ? '`RET` found no address on the stack to go back to.' : '`POP` found nothing on the stack.', what === 'RET' ? 'A subroutine is reached with `CALL`, which leaves that address. Check for a missing `HALT` that lets the program run on into a subroutine.' : 'Each `POP` takes back what a `PUSH` put there. A real CPU would load whatever was in that cell, and carry on.'); return null; } touch(SP, false); return mem[SP++]; };
    /* One instruction, or one step of an instruction the program defines (Level 5). */
    var one = function (op, arg) {
      /* Below 64, the low four bits say what to do and the two above them where the second number comes from: 0 a cell, 16 the
         instruction itself, 32 register B, 48 the cell B points at. A cell is read only by the instructions that use what's in it.
         From 192 (Level 4), the low four bits say what to do as well, and the number is in the cell that far above the top of the stack. */
      var sp = op >= 192 && op < 208, lo = op < 64 || sp ? op & 15 : op, mode = op < 64 ? op & 48 : sp ? 192 : 0, v = 0, r, k;
      var where = function () { return mode === 48 ? B : mode === 192 ? (SP + arg) & 255 : arg; };
      var go = function (yes) { if (yes) { PC = arg; jumped = true; } };
      if ((op < 64 || sp) && (lo === 1 || lo === 3 || lo === 4 || (lo >= 9 && lo <= 12))) v = mode === 16 ? arg : mode === 32 ? B : rd(where());
      switch (lo) {
        case 0: stopNow = true; break;
        case 1: A = zn(v); break;
        case 2: if (mode === 32) B = A; else wr(where(), A); break;
        case 3: A = add(A, v); break;
        case 4: A = sub(A, v); break;
        case 5: go(true); break;
        case 6: go(Zf); break;
        case 7: go(Cf); break;
        case 8: out.push(A); printed = sg(A); shown += printed + '\n'; break;
        case 9: A = zn(A & v); break;
        case 10: A = zn(A | v); break;
        case 11: A = zn(A ^ v); break;
        case 12: sub(A, v); break;                           // CMP: the subtraction's flags, and the answer thrown away
        case 13: B = zn((B + 1) & 255); break;
        case 14: B = zn((B + 255) & 255); break;
        case 15: v = A; A = B; B = v; break;
        case 64: go(!Zf); break;
        case 65: go(!Cf); break;
        case 66: go(Nf); break;
        case 67: go(!Nf); break;
        case 68: go(Vf); break;
        case 69: go(!Vf); break;
        case 70: go(Nf !== Vf); break;                       // less than, for signed numbers
        case 71: go(Nf === Vf); break;
        case 72: go(Zf || Nf !== Vf); break;                 // less than or equal
        case 73: go(!Zf && Nf === Vf); break;                // greater than
        case 128: push(A); break;
        case 129: if ((r = pop('POP')) !== null) A = zn(r); break;
        case 130: if (push(PC)) go(true); break;             // CALL: the address after it goes on the stack, then the jump
        case 131: if ((r = pop('RET')) !== null) { PC = r; jumped = true; } break;
        /* Level 4. A shift moves the bits along, with 0s coming in. C is the last bit pushed out, and Z and N follow the answer. */
        case 132: if (arg) { Cf = arg <= 8 ? A >> (8 - arg) & 1 : 0; A = zn(arg >= 8 ? 0 : A << arg & 255); } break;
        case 133: if (arg) { Cf = arg <= 8 ? A >> (arg - 1) & 1 : 0; A = zn(arg >= 8 ? 0 : A >> arg); } break;
        /* A system call, with Linux's numbers on x86-64: 0 reads, 1 writes and 60 exits. Read and write take how many bytes in A and
           where in memory in B, and hand back how many they did in A, setting Z and N by it. */
        case 134:
          if (arg === 60) exit = A;
          else if (arg === 1) { for (k = 0; k < A; k++) { touch((B + k) & 255, false); show(mem[(B + k) & 255]); } zn(A); }
          else if (arg === 0) { for (k = 0; k < A && keyq.length; k++) { r = keyq.shift(); if (((B + k) & 255) < KEYS) { touch((B + k) & 255, true); mem[(B + k) & 255] = r; } } A = zn(k); }
          break;
        /* Level 5. XADD: the cell gets A added to it, and A gets what the cell held, in one trip that no other core can come between. */
        case 135: touch(arg, true); r = rd(arg, true); wr(arg, (r + A) & 255, true); A = r; break;
        case 160: push(B); break;                           // PUSH B
        case 161: if ((r = pop('POP')) !== null) B = zn(r); break;
      }
    };
    var isJump = function (op) { return (op >= 5 && op <= 7) || (op >= 64 && op <= 73) || op === 130 || op === 131; };
    /* Level 5: the ticks an instruction took, once it has run. On the simple CPU: 3, for fetch, decode and execute, or for an
       instruction of the program's own, a fetch and a decode and then a tick for each step; and 10 for each trip to memory, or 1
       for a hit in the cache. On the pipelined CPU, a tick for each step and the trips; and 2 more when the pipeline guessed a jump
       wrong, without `predict` always guessing that it won't be taken. */
    var timeIt = function (nsteps, jk, own) {
      var pen = 0, wp = null, g = core.guess[at];
      if (T.pipe && jk) {
        core.jumps++; if (jumped) core.taken++;
        var gt = T.predict && g ? g.taken : false, wrong = gt ? !jumped || g.to !== PC : jumped;
        if (wrong) { pen = 2; core.wrong++; core.lost += 2; wp = gt ? [g.to, (g.to + 2) & 255] : [(at + 2) & 255, (at + 4) & 255]; }
        if (T.predict) core.guess[at] = { taken: jumped, to: PC };
      }
      var cost = T.pipe ? nsteps + memX + pen : (own ? 2 + nsteps : 3) + memX;
      if (T.pipe && NC === 1 && pipeRec.length < 300) pipeRec.push({ at: at, d: nsteps + memX, wp: wp, go: jumped && !wrong ? PC : null });
      core.clock += cost; core.ins++;
    };
    while (true) {
      if (NC > 1) {                                          // the core furthest behind in time runs next
        var nx = -1;
        cores.forEach(function (o, k) { if (!o.done && (nx < 0 || o.clock < cores[nx].clock)) nx = k; });
        if (nx < 0) break;
        load(nx);
      }
      it = P.at[PC];
      if (opts.trace) { if (tsteps.length >= TRACE_CAP) { more = true; } else tsteps.push({ line: lineAt(PC), vars: regs(), out: shown.length }); }
      if ((NC > 1 ? core.steps : steps) >= LIMIT) { fail(0, 'The program was still going after ' + '5,000' + ' instructions, so it was stopped.', 'A loop that never reaches `HALT` is the usual cause. Check that each loop changes something, so that its `JUMPZ` or `JUMPC` is taken in the end.'); break; }
      if (it && it.data !== undefined) { fail(it.line, 'The CPU reached the data at address ' + PC + ' (' + it.labels.concat([it.text]).join(': ') + '), and would have run the number ' + it.bytes[PC - it.addr] + ' as an instruction.', 'A real CPU would carry on regardless. Put a `HALT` before the data, or jump past it.'); break; }
      if (!it && PC < P.end) { fail(lineAt(PC - 1), 'A jump sent the CPU to address ' + PC + ', which is the middle of an instruction.', 'Jump to a label rather than a number, so the address is always the start of an instruction.'); break; }
      at = PC; op = mem[PC]; arg = mem[(PC + 1) % 256]; PC = (PC + 2) % 256; steps++; if (core) core.steps++;
      var D = P.defs[op];
      if (!D && (P.wide ? !VALID[op] || (L3[op] && !P.l3) || (L4[op] && !P.l4) || (L5[op] && !P.l5) : op > 8)) { fail(lineAt(at), 'The byte at address ' + at + ' is ' + op + ', which isn’t an instruction.', 'Something was stored over the program. Keep the data cells after `HALT`, and store only into them.'); break; }
      if ((op === 0 || (D && D.steps[D.steps.length - 1].op === 'HALT')) && user) { fail(lineAt(at), '`HALT` stops the whole CPU, so a user program isn’t allowed to run it.', 'A user program ends by asking the kernel: put the exit status in A, 0 for all went well, then `SYS 60`. On a real computer the CPU itself refuses, and the kernel ends the program.'); break; }
      printed = null; memX = 0; jumped = false; stopNow = false; cmarks = [];
      if (D) D.steps.forEach(function (st) { if (!err && exit === undefined) one(st.code, st.dyn ? arg : st.a); });
      else one(op, arg);
      if (err) break;
      if (T) timeIt(D ? D.steps.length : 1, D ? D.jumps : isJump(op), !!D);
      if (trace.length < 200) trace.push({ at: at, text: (P.at[at] ? P.at[at].text.replace(/^[^\s:]+\s*:\s*/, '') : CODE_NAME[op] || NAMES[op] || (D && D.name)), PC: PC, A: A, B: B, SP: SP, Z: Zf, N: Nf, C: Cf, V: Vf, out: printed,
        core: cur, time: core ? core.clock : 0, cache: cmarks.join(' ') });
      if (op === 0 || stopNow || exit !== undefined) {
        if (NC > 1) { save(); core.done = true; continue; }
        break;
      }
      if (NC > 1) save();
    }
    if (NC > 1) { save(); load(0); }
    if (dec) shown += dec.end();
    if (opts.trace) tsteps.push({ end: true, line: 0, vars: regs(), out: shown.length, err: err ? errText(err) : undefined });
    return { mem: mem, A: A, B: B, SP: SP, C: Cf, Z: Zf, N: Nf, V: Vf, PC: PC, out: out, printed: out.map(function (x) { return String(sg(x)); }), scr: scr, shown: shown, steps: steps, trace: trace, tsteps: tsteps, more: more, err: err,
      exit: exit, disp: dec ? fromUtf8(scr) : scr.map(shownAs).join(''),
      cores: T ? cores : null, ticks: T ? Math.max.apply(null, cores.map(function (o) { return o.clock; })) : undefined, pipeRec: pipeRec };
  }
  function programScreen(P, X, flags) {
    /* A Level 3 program's output is the screen and what OUT printed, in the order they came; anything else prints as it always did. */
    var parts = [], body = P.l3 ? X.shown.replace(/\n$/, '') : X.printed.join('\n');
    if (X.exit !== undefined) body += (body ? '\n' : '') + 'It exited with status ' + X.exit + '.';         // after SYS 60, as a shell's $? shows
    var sg = P.flags.signed ? function (v) { return v > 127 ? v - 256 : v; } : function (v) { return v; };
    var bytesOf = function (it) { return it.size > 1 ? it.bytes.join(' ') : String(it.data); };
    if (flags.listing) {
      var w = 0; P.items.forEach(function (it) { w = Math.max(w, it.data !== undefined ? (it.size > 1 ? bytesOf(it).length : 1) : 2 + String(P.mem[it.addr + 1]).length + String(P.mem[it.addr]).length); });
      parts.push(['address  ' + pad('bytes', Math.max(5, w)) + '  line'].concat(P.items.map(function (it) {
        return pad(it.addr, 9) + pad(it.data !== undefined ? bytesOf(it) : P.mem[it.addr] + ' ' + P.mem[it.addr + 1], Math.max(5, w)) + '  ' + (it.labels.length ? it.labels.join(': ') + ': ' : '') + it.text.replace(/^[^\s:]+\s*:\s*/, '');
      })).join('\n'));
    }
    if (flags.symbols) {                                       // the symbol table: every label, and the address the first pass gave it
      var names = keys(P.labels).sort(function (a, b) { return P.labels[a] - P.labels[b]; }), nw = 5;
      names.forEach(function (l) { nw = Math.max(nw, l.length); });
      parts.push([pad('label', nw + 2) + 'address'].concat(names.map(function (l) { return pad(l, nw + 2) + P.labels[l]; })).join('\n'));
    }
    var pre = parts.length ? parts.join('\n\n') + '\n\n' : '';
    if (body) parts.push(body);
    if (P.time && X.cores && !X.err) parts.push(timeReport(P, X));
    if (P.dataLabels.length) {
      var lw = 0; P.dataLabels.forEach(function (l) { lw = Math.max(lw, l.length); });
      parts.push(['At the end, in memory:'].concat(P.dataLabels.map(function (l) {
        var d = P.dataItem[l], a = P.labels[l];
        return pad(l, lw + 2) + (d.size > 1 ? rowText(X.mem.slice(a, a + d.size), d.str, sg, P.l4) : sg(X.mem[a]));
      })).join('\n'));
    }
    if (flags.trace && P.time && P.time.pipe && P.time.cores === 1) parts.push(pipeTable(P, X));          // Level 5: the pipeline, tick by tick
    else if (flags.trace) {
      var tw = 11; X.trace.forEach(function (t) { tw = Math.max(tw, t.text.length); });
      var aw = P.flags.signed ? 5 : 4;
      /* The bigger CPU's trace is packed a little tighter, with the four flags side by side, so that it still fits across a phone.
         A timed program (Level 5) has a column for the clock after each step, one for the cache if it has one, and one for the core
         that ran the step if it has several. */
      var sw = P.wide ? 5 : 6, iw = tw + (P.wide ? 1 : 2), T = P.time, multi = T && T.cores > 1, cw = 0;
      if (T && T.cache) X.trace.forEach(function (t) { cw = Math.max(cw, t.cache.length + 1); });
      var head = !P.wide ? 'PC  A   C  out' : 'PC  ' + pad('A', aw) + (P.uses.B ? pad('B', aw) : '') + (P.uses.SP ? 'SP  ' : '') + 'ZNCV ' + (T ? 'time ' : '') + (cw ? pad('cache', Math.max(cw, 6)) : '') + 'out';
      var rows = X.trace.slice(0, 60).map(function (t, i) {
        var reg = !P.wide ? pad(t.PC, 4) + pad(t.A, 4) + pad(t.C, 3) : pad(t.PC, 4) + pad(sg(t.A), aw) + (P.uses.B ? pad(sg(t.B), aw) : '') + (P.uses.SP ? pad(t.SP, 4) : '') + t.Z + t.N + t.C + t.V + ' ' +
          (T ? pad(t.time, 5) : '') + (cw ? pad(t.cache, Math.max(cw, 6)) : '');
        return (pad(i + 1, sw) + (multi ? pad(t.core, 5) : '') + pad(t.text, iw) + reg + (t.out === null ? '' : t.out)).replace(/\s+$/, '');
      });
      if (X.steps > 60) rows.push('… and ' + (X.steps - 60) + ' more steps');
      parts.push(['The registers after each step:', pad('step', sw) + (multi ? 'core ' : '') + pad('instruction', iw) + head].concat(rows).join('\n'));
    }
    return { screen: parts.join('\n\n'), pre: pre };
  }
  /* Level 5: the report on time, after what the program printed: the clock ticks, the instructions, and what the time went on. */
  function timeReport(P, X) {
    var T = P.time, C = X.cores, out = [], sum = function (k) { return C.reduce(function (s, o) { return s + o[k]; }, 0); };
    var row = function (l, v) { out.push(pad(l, 14) + v); };
    if (C.length === 1) row('Clock ticks', C[0].clock);
    else {
      row('Clock ticks', X.ticks + ', on ' + C.length + ' cores at once');
      C.forEach(function (o) { row('Core ' + o.n, plural(o.clock, 'tick') + ', ' + plural(o.ins, 'instruction')); });
    }
    if (C.length === 1) row('Instructions', C[0].ins);
    if (T.cache) { row('Cache hits', sum('hits')); row('Cache misses', sum('misses')); }
    else row('Memory trips', sum('trips'));
    if (T.predict) row('Wrong guesses', sum('wrong') + ' of ' + plural(sum('jumps'), 'jump') + (sum('wrong') ? ', losing ' + sum('lost') + ' ticks' : ''));
    else if (T.pipe) row('Jumps taken', sum('taken') + (sum('taken') ? ', losing ' + sum('lost') + ' ticks' : ''));
    return out.join('\n');
  }
  /* Level 5: what is in each stage of the pipeline at every tick, worked out again from the instructions that ran. After a jump
     the pipeline guessed wrong, the two instructions fetched behind it are thrown away (marked ×), and a bubble (-) runs through
     in their place. A trip to memory holds an instruction in execute, and everything behind it waits. */
  function pipeTable(P, X) {
    var R = X.pipeRec, items = [];
    var txt = function (a) { var it = P.at[a]; return it && it.data === undefined && it.addr === a ? it.text.replace(/^[^\s:]+\s*:\s*/, '') : '…'; };
    R.forEach(function (r) {
      items.push({ t: txt(r.at), d: r.d, flush: !!r.wp });
      if (r.wp) r.wp.forEach(function (a) { items.push({ t: txt(a) + ' ×', d: 1 }); });
    });
    var F = null, Dd = null, E = null, rem = 0, idx = 0, t = 0, rows = [], w = 8;
    items.forEach(function (x) { w = Math.max(w, x.t.length + 1); });
    var next = function () { return idx < items.length ? items[idx++] : null; };
    var cell = function (x) { return pad(x ? x.t : '-', w); };
    while (t < 2000) {
      t++;
      if (t === 1) F = next();
      else if (!E || rem === 0) {
        if (E && E.flush) { Dd = null; F = null; }
        E = Dd; Dd = F; F = next(); rem = E ? E.d : 0;
      }
      if (!E && !Dd && !F) break;
      if (E) rem--;
      rows.push((pad(t, 5) + cell(F) + cell(Dd) + (E ? E.t : '-')).replace(/\s+$/, ''));
    }
    var shown = rows.slice(0, 40);
    if (rows.length > 40) shown.push('… and ' + (rows.length - 40) + ' more ticks');
    return ['The pipeline at each tick:', pad('tick', 5) + pad('fetch', w) + pad('decode', w) + 'execute'].concat(shown).join('\n');
  }
  /* Other numbers for the cells, from a check or a probe: a number for one cell, or a list or a string (with a 0 after it) for a row. */
  var rowOf = function (v) { return typeof v === 'string' ? utf8(v).concat([0]) : [].concat(v).map(byteOf); };      // a string in UTF-8, which is ASCII for ASCII
  function runProgram(setup, code, opts) {
    var P = assemble(setup, code), flags = P.flags;
    if (opts.data) keys(opts.data).forEach(function (l) {
      if (P.dataLabels.indexOf(l) < 0) return;
      var v = opts.data[l], a = P.labels[l];
      if (typeof v === 'number') P.mem[a] = byteOf(v);
      else rowOf(v).forEach(function (b, k) { if (a + k < 256) P.mem[a + k] = b; });
    });
    var X = execute(P, { trace: opts.trace, flags: flags, typed: opts.typed }), sc = programScreen(P, X, flags);
    var stored = [];
    P.items.forEach(function (it) { if (it.op === 'STORE' && it.mine) P.dataLabels.forEach(function (l) { if (P.labels[l] === it.target && stored.indexOf(l) < 0) stored.push(l); }); });
    if (opts.trace) X.tsteps.forEach(function (s) { s.out += sc.pre.length; });
    return { P: P, X: X, screen: sc.screen, stored: stored };
  }

  /* ═════════════ running either ═════════════ */
  function kindOf(text) {
    var ls = lines(text).map(bare).filter(function (l) { return l && !/^(signed|float)$/i.test(l); });
    if (!ls.length) return '';
    return ls.some(function (l) { return /=/.test(unq(l)) || /^(inputs|outputs|try|show)(\s|$)/i.test(l); }) ? 'circuit' : 'program';
  }
  function run(code, opts) {
    opts = opts || {};
    var setup = opts.setup || '', sk = kindOf(setup), ck = kindOf(code), kind = opts.as || sk || ck || 'circuit';
    var res = { kind: kind, screen: '', err: null, line: null, out: [], draw: null, steps: [], more: false };
    try {
      if (ck && ck !== kind) {
        var first = 0; lines(code).some(function (l, i) { if (bare(l) && kindOf(l) === ck) { first = i + 1; return true; } return false; });
        throw kind === 'circuit' ? new Oops('Circuit', first, 'This task is a circuit, and that line is an instruction for the CPU.', 'A circuit has one line for each gate or wire, such as `c = AND a b`.')
          : new Oops('Program', first, 'This task is a program for the CPU, and that line is part of a circuit.', 'A program has one instruction on each line, such as `LOAD x`, and ends with `HALT`.');
      }
      if (kind === 'circuit') {
        var C = runCircuit(setup, code);
        res.circuit = C; res.screen = C.screen; res.draw = C.draw; res.gates = C.gates;
      } else {
        var R = runProgram(setup, code, opts);
        res.program = R.P; res.cpu = R.X; res.screen = R.screen; res.out = R.X.out; res.printed = R.X.printed; res.signed = !!R.P.flags.signed; res.stored = R.stored; res.steps = R.X.tsteps; res.more = R.X.more;
        res.cells = {}; R.P.dataLabels.forEach(function (l) { res.cells[l] = R.X.mem[R.P.labels[l]]; });
        res.display = R.X.disp;                                                   // what a Level 3 program showed on the screen (in UTF-8, from Level 4)
        res.exit = R.X.exit;                                                      // the exit status, after SYS 60
        res.ticks = R.X.ticks;                                                    // Level 5: the clock ticks it took, if it was timed
        if (R.X.err) { res.err = errText(R.X.err); res.line = R.X.err.line || null; }
      }
    } catch (e) {
      if (!(e instanceof Oops)) throw e;
      res.err = errText(e); res.line = e.line || null;
      if (opts.trace) res.steps = [{ end: true, line: e.line || 0, vars: [], out: 0, err: res.err }];
    }
    return res;
  }

  /* ═════════════ judging ═════════════ */
  var strip = function (code) { return lines(code).map(cut).join('\n'); };
  var says = function (o) { return o.length ? o.join(', ') : 'nothing'; };
  function inWords(C, bits) {
    var ins = C.inputs || [], gs = C.inGroups, covered = {}, parts = [];
    gs.forEach(function (g) { g.bits.forEach(function (b) { covered[b] = 1; }); });
    var vals = {}; ins.forEach(function (x, i) { vals[x] = bits[i]; });
    gs.forEach(function (g) { parts.push(g.name + ' is ' + gText(C, g, vals)); });
    ins.forEach(function (x) { if (!covered[x]) parts.push(x + ' is ' + vals[x]); });
    return list(parts);
  }
  function checkCircuit(s, want, mine, code) {
    var W = want.circuit, M = mine.circuit, i, j;
    if (s.only) {
      var bad = M.order.filter(function (x) { return M.defs[x].mine && M.defs[x].kind === 'gate' && s.only.indexOf(M.defs[x].gate) < 0; })[0];
      if (bad) return { ok: false, kind: 'dom', msg: 'This one is to be built from ' + list(s.only, 'and') + ' gates only, and line ' + M.defs[bad].line + ' uses ' + M.defs[bad].gate + '.' };
    }
    if ((W.inputs || []).join(' ') !== (M.inputs || []).join(' ')) return { ok: false, kind: 'dom', msg: 'The inputs should be ' + list(W.inputs || []) + ', in that order.' };
    for (j = 0; j < W.outputs.length; j++) if (M.outputs.indexOf(W.outputs[j]) < 0 && !M.defs[W.outputs[j]]) return { ok: false, kind: 'dom', msg: 'There’s no wire called `' + W.outputs[j] + '` yet. Add a line that starts `' + W.outputs[j] + ' =`.' };
    if (M.rows.length !== W.rows.length) return { ok: false, kind: 'dom', msg: 'This task chooses the rows of inputs to try itself, so leave out any `try` line of your own.' };
    var ins = W.inputs || [], lightsAll = !ins.length && W.outGroups.length === 1 && W.outGroups[0].bits.length === W.outputs.length;
    for (i = 0; i < W.rows.length; i++) {
      var wv = W.rows[i].vals, mv = M.rows[i].vals;
      if (lightsAll) {
        var g = W.outGroups[0], a = groupVal(g, wv), b = groupVal(g, mv);
        if (a !== b) return { ok: false, kind: 'dom', msg: 'The lights show ' + bin(b, g.bits.length) + ', which is ' + gText(W, g, mv) + '. They should show ' + gText(W, g, wv) + '.' };
        continue;
      }
      var when = ins.length ? (W.loop && W.tries ? 'At step ' + (i + 1) + ', when ' : 'When ') + inWords(W, W.rows[i].ins) + ', ' : '';
      for (j = 0; j < W.outGroups.length; j++) {
        var og = W.outGroups[j], x = groupVal(og, wv), y = groupVal(og, mv);
        if (x !== y) return { ok: false, kind: 'dom', msg: when + og.name + ' should be ' + bin(x, og.bits.length) + ' (' + gText(W, og, wv) + '), and yours gives ' + bin(y, og.bits.length) + ' (' + gText(W, og, mv) + ').' };
      }
      for (j = 0; j < W.outputs.length; j++) {
        var o = W.outputs[j];
        if ((wv[o] || 0) !== (mv[o] || 0)) { var m = when + o + ' should be ' + (wv[o] || 0) + ', and yours gives ' + (mv[o] || 0) + '.'; return { ok: false, kind: 'dom', msg: m.charAt(0).toUpperCase() + m.slice(1) }; }
      }
    }
    if (s.most && M.gates > s.most) return { ok: false, kind: 'dom', msg: 'It works, which is the first half. It uses ' + plural(M.gates, 'gate') + ', and the aim is ' + s.most + ' or fewer.' };
    return null;
  }
  function checkProgram(s, code, want, mine) {
    var cells = s.cells || want.stored, i, k;
    var as = function (r, v) { return r.signed && v > 127 ? v - 256 : v; };
    var sgOf = function (r) { return function (v) { return as(r, v); }; };
    /* what a program showed on the screen, for a message: characters as they are, and anything else as a dot */
    var txt = function (r) {
      if (r.program.l4) return r.cpu.disp.replace(/[\n`]/g, '·');                         // in UTF-8, from Level 4
      return r.cpu.scr.map(function (b) { return b >= 32 && b <= 126 && b !== 96 ? String.fromCharCode(b) : '·'; }).join('');
    };
    var cellMsg = function (w, m, pre) {
      for (var c = 0; c < cells.length; c++) {
        var l = cells[c], wd = w.program.dataItem[l];
        if (m.cells[l] === undefined) return 'Your program needs the cell `' + l + '`. Keep the line `' + l + ': ' + (wd.size > 1 ? wd.text : 'DATA ' + as(want, want.program.mem[want.program.labels[l]])) + '`, and store the answer there.';
        if (wd.size > 1) {                                       // a row of cells: all of them, as far as the model answer's row goes
          var wa = w.program.labels[l], ma = m.program.labels[l], wb = w.cpu.mem.slice(wa, wa + wd.size), mb = m.cpu.mem.slice(ma, ma + wd.size);
          if (wb.join() !== mb.join()) return (pre || 'At the end, ') + '`' + l + '` should hold ' + rowText(wb, wd.str, sgOf(w), w.program.l4) + ', and yours holds ' + rowText(mb, wd.str, sgOf(m), m.program.l4) + '.';
          continue;
        }
        if (m.cells[l] !== w.cells[l]) return (pre || 'At the end, ') + '`' + l + '` should hold ' + as(w, w.cells[l]) + ', and yours holds ' + as(m, m.cells[l]) + '.';
      }
      if (s.regs && w.cpu.A !== m.cpu.A) return (pre || 'At the end, ') + 'A should hold ' + as(w, w.cpu.A) + ', and yours holds ' + as(m, m.cpu.A) + '.';
      return '';
    };
    var screenMsg = function (w, m) {
      var ws = txt(w), ms = txt(m);
      if (w.cpu.scr.join() === m.cpu.scr.join()) return '';
      if (!w.cpu.scr.length) return 'It shouldn’t show anything on the screen, and yours shows `' + ms + '`.';
      return 'It should show `' + ws + '` on the screen, and yours ' + (m.cpu.scr.length ? 'shows `' + ms + '`' : 'shows nothing. Each byte stored to `screen` shows one character') + '.';
    };
    /* the exit status, from Level 4: a program that ends with SYS 60 is judged on the status it hands back */
    var exitMsg = function (w, m) {
      if (w.cpu.exit === m.cpu.exit) return '';
      if (w.cpu.exit === undefined) return 'It should stop at `HALT`, and yours exits with `SYS 60`.';
      if (m.cpu.exit === undefined) return 'It should end with `SYS 60`, with ' + w.cpu.exit + ' in A for the exit status, and yours stops at `HALT`.';
      return 'It should exit with status ' + w.cpu.exit + ', and yours exits with ' + m.cpu.exit + '.';
    };
    /* a disassembly task gives the bytes the program must assemble to */
    if (s.bytes) {
      var wantB = String(s.bytes).split(/\s+/).map(Number), gotB = mine.program.mem.slice(0, wantB.length);
      if (gotB.join(' ') !== wantB.join(' ') || mine.program.end !== wantB.length) {
        var at = 0; while (at < wantB.length && gotB[at] === wantB[at]) at++;
        return { ok: false, kind: 'dom', msg: 'Your program assembles to ' + mine.program.mem.slice(0, Math.max(mine.program.end, 1)).join(' ') + '. The bytes to match are ' + wantB.join(' ') + (at < wantB.length ? ', and they differ first at address ' + at : ', and yours carries on past them') + '.' };
      }
    }
    if (says(want.out) !== says(mine.out)) return { ok: false, kind: 'dom', msg: 'It should print ' + says(want.printed) + ', and yours ' + (mine.out.length ? 'printed ' + says(mine.printed) : 'didn’t print anything. `OUT` prints what’s in A') + '.' };
    var cm = screenMsg(want, mine) || cellMsg(want, mine) || exitMsg(want, mine); if (cm) return { ok: false, kind: 'dom', msg: cm };
    for (k = 0; k < (s.alt || []).length; k++) {
      var d = s.alt[k], names = keys(d).filter(function (n) { return n !== 'typed'; }), typed = d.typed;
      var w = run(s.sol, { setup: s.setup, data: d, typed: typed, as: 'program' }), m = run(code, { setup: s.setup, data: d, typed: typed, as: 'program' });
      var with_ = 'With ' + list(names.map(function (n) { return n + ' = ' + (typeof d[n] === 'number' ? d[n] : '`' + rowText(rowOf(d[n]), typeof d[n] === 'string', function (v) { return v; }, true) + '`'); })
        .concat(typed === undefined ? [] : [typed ? '`' + typed + '` typed' : 'nothing typed'])) + ', ';
      for (i = 0; i < names.length; i++) {
        if (!m.program || m.program.dataLabels.indexOf(names[i]) < 0) return { ok: false, kind: 'dom', msg: 'Keep the line `' + names[i] + ': DATA …`: the checks put other numbers in it, to test your program.' };
        if (typeof d[names[i]] !== 'number' && m.program.dataItem[names[i]].size < rowOf(d[names[i]]).length) return { ok: false, kind: 'dom', msg: 'Keep the line `' + names[i] + ': DATA …` as long as it was: the checks put other numbers in it, and need room for ' + rowOf(d[names[i]]).length + '.' };
      }
      if (m.err) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + with_ + 'it stops: ' + m.err.split('\n')[0].replace(/^\w+(, line \d+)?: /, '') };
      if (says(w.out) !== says(m.out)) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + with_ + 'it should print ' + says(w.printed) + ', and yours prints ' + says(m.printed) + '. Work from what’s in the cells, rather than the numbers you can see.' };
      cm = screenMsg(w, m); if (cm) return { ok: false, kind: 'dom', msg: 'It works here, but not every time. ' + with_ + cm.charAt(0).toLowerCase() + cm.slice(1) };
      cm = cellMsg(w, m, with_); if (cm) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + cm };
      cm = exitMsg(w, m); if (cm) return { ok: false, kind: 'dom', msg: 'It works here, but not every time. ' + with_ + cm.charAt(0).toLowerCase() + cm.slice(1) };
    }
    return null;
  }
  /* Level 5: a task that says `fast: n` wants the job done in n clock ticks or fewer, on the CPU the task sets up, with the
     task's own numbers. A learner's line that changes the CPU, or an instruction of their own, would be a different race. */
  function checkFast(s, want, mine) {
    var W = want.program, M = mine.program, wt = W.time || {}, mt = M.time || {}, line = null;
    if (W.time && !M.time) return { ok: false, kind: 'dom', msg: 'Keep the `ticks` line, so that the workbench counts the clock ticks.' };
    [['predict', mt.predict && !wt.predict && M.flags.predict], ['pipeline', mt.pipe && !wt.pipe], ['cache', mt.cache && !wt.cache]].forEach(function (x) { if (x[1] && !line) line = x[0]; });
    if (line) return { ok: false, kind: 'dom', msg: 'Leave the CPU as this task sets it up, and take out the `' + line + '` line.' };
    if ((mt.cores || 1) !== (wt.cores || 1)) return { ok: false, kind: 'dom', msg: (wt.cores || 1) === 1 ? 'This one runs on one core: take out the `cores` line.' : 'Keep the `cores ' + wt.cores + '` line: this one runs on ' + wt.cores + ' cores.' };
    if (keys(M.defs).length > keys(W.defs).length) return { ok: false, kind: 'dom', msg: 'Do this one with the CPU’s own instructions, without a `define` of your own.' };
    if (mine.ticks > s.fast) return { ok: false, kind: 'dom', msg: 'It works, which is the first half. It takes ' + mine.ticks + ' clock ticks, and the aim is ' + s.fast + ' or fewer.' };
    return null;
  }
  function check(s, code) {
    var src = strip(code), i;
    var want = run(s.sol, { setup: s.setup });
    if (want.err) return { ok: false, kind: 'dom', msg: 'The model answer doesn’t run: ' + want.err.split('\n')[0] };
    var mine = run(code, { setup: s.setup, as: want.kind });
    if (mine.err) return { ok: false, kind: 'err', msg: mine.err, res: { err: mine.err } };
    var bad = want.kind === 'circuit' ? checkCircuit(s, want, mine, code) : checkProgram(s, code, want, mine);
    if (bad) return bad;
    if (s.fast && want.kind === 'program') { bad = checkFast(s, want, mine); if (bad) return bad; }
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'must', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: s.mustNot[i][1] };
    return { ok: true };
  }
  function goal(s) {
    if (!s.sol) return '';
    var w = run(s.sol, { setup: s.setup });
    if (w.err) return '';
    if (w.kind === 'circuit') return w.screen;
    return programScreen(w.program, w.cpu, {}).screen;
  }
  /* An open project's probe: `n=17 d=5` runs the learner's program with those numbers in its cells, and gives back what it printed. */
  function probe(code, setup, p) {
    var d = {}, ok = true;
    String(p || '').split(/[\s,]+/).filter(Boolean).forEach(function (kv) { var m = /^(\w+)=(\S+)$/.exec(kv); if (m && num(m[2]) !== null) d[m[1]] = num(m[2]); else ok = false; });
    var r = run(code, { setup: setup, data: d, as: 'program' });
    if (!ok || r.err || !r.program || keys(d).some(function (l) { return r.program.dataLabels.indexOf(l) < 0; })) return null;
    return r.printed.join('\n');
  }
  function friendly(err) {
    var m = /^(Circuit|Program|Running)(?:, line (\d+))?: ([^\n]*)\n?([\s\S]*)$/.exec(String(err));
    if (!m) return { name: 'It can’t run', line: null, detail: String(err).split('\n')[0], tip: '' };
    return { name: m[1] === 'Circuit' ? 'The circuit can’t run' : m[1] === 'Program' ? 'The program can’t run' : 'The CPU stopped', line: m[2] ? +m[2] : null, detail: m[3], tip: m[4] || 'Read the line it points at, and compare it with the examples.' };
  }
  var isProgram = function (code, setup) { return (kindOf(setup) || kindOf(code)) === 'program'; };
  function words() { return ['inputs ', 'outputs ', 'try ', 'AND ', 'OR ', 'NOT ', 'XOR ', 'NAND ', 'NOR ', 'XNOR ', 'LOAD ', 'STORE ', 'ADD ', 'SUB ', 'JUMP ', 'JUMPZ ', 'JUMPC ', 'OUT', 'HALT', 'DATA ', 'trace', 'listing',
    'show ', 'signed', 'LOADI ', 'ADDI ', 'SUBI ', 'CMP ', 'CMPI ', 'ANDI ', 'ORI ', 'XORI ', 'INC B', 'DEC B', 'SWAP', 'JUMPNZ ', 'JUMPNC ', 'JUMPN ', 'JUMPNN ', 'JUMPV ', 'JUMPNV ', 'JUMPLT ', 'JUMPGE ',
    '(B)', 'PUSH', 'POP', 'CALL ', 'RET', 'JUMPLE ', 'JUMPGT ', 'screen', 'keys', 'typed "', 'symbols',
    'SHL ', 'SHR ', '(SP)', '(SP+', 'PUSH B', 'POP B', 'SYS ', 'user', 'float',
    'ticks', 'pipeline', 'predict', 'cache', 'cores ', 'XADD ', 'define ']; }
  return { run: run, check: check, goal: goal, probe: probe, friendly: friendly, isProgram: isProgram, kindOf: kindOf, words: words, groupsOf: groupsOf, OPS: OPS, INS: INS, LIMIT: LIMIT };
})();
if (typeof module !== 'undefined') module.exports = LOOP_CW;
