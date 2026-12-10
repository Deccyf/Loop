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

   LOOP_CW.run(code, { setup, trace, data, as }) -> { kind, screen, err, out, printed, signed, mem, draw, steps, more, ... }
   LOOP_CW.check(step, code) -> { ok } or { ok: false, kind, msg }      step: setup, sol, only, most, cells, regs, alt, must, mustNot
   LOOP_CW.goal(step) -> what the model answer shows                   LOOP_CW.friendly(err) -> { name, line, detail, tip } */
var LOOP_CW = (function () {
  'use strict';
  var LIMIT = 5000, TRACE_CAP = 400;
  var keys = Object.keys;
  var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var lines = function (t) { return String(t || '').replace(/\r/g, '').split('\n'); };
  var bare = function (l) { return l.replace(/#.*$/, '').trim(); };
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
    C.screen = circuitScreen(C);
    C.draw = C.gates || C.order.some(function (x) { return C.defs[x].kind === 'gate'; }) ? drawCircuit(C) : !ins.length ? drawLights(C) : null;
    return C;
  }
  function describeNum(g, v, signed) {
    var bits = g.bits.length, out = [g.name + ' = ' + bin(v, bits), pad('', g.name.length) + ' = ' + v];
    if (signed && asSigned(v, bits) !== v) out.push(pad('', g.name.length) + ' = ' + asSigned(v, bits) + ' as a signed number');
    if (bits >= 4) out.push(pad('', g.name.length) + ' = ' + hex(v, bits) + ' in hex');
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
      groups.forEach(function (g) { cols.push(col(g.name, rows.map(function (r) { return groupNum(C, g, r.vals); }))); });
    }
    var row = function (f) { return cols.map(function (c) { return c === '|' ? '|' : pad(f(c), c.w); }).join(' ').replace(/\s+$/, ''); };
    var text = [row(function (c) { return c.head; })];
    for (i = 0; i < rows.length; i++) text.push(row(function (c) { return c.cells[i]; }));
    if (C.shows) text.push('(' + rows.length + ' of the ' + C.rows.length + ' rows)');
    if (!ins.length && C.outGroups.length) text.push('', C.outGroups.map(function (g) { return describeNum(g, groupVal(g, C.rows[0].vals), C.signed); }).join('\n\n'));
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

  /* ═════════════ the tiny CPU ═════════════ */
  var OPS = { HALT: 0, LOAD: 1, STORE: 2, ADD: 3, SUB: 4, JUMP: 5, JUMPZ: 6, JUMPC: 7, OUT: 8 };        // Level 1's nine
  var NAMES = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JUMPZ', 'JUMPC', 'OUT'];
  var OP_LIST = '`LOAD`, `STORE`, `ADD`, `SUB`, `JUMP`, `JUMPZ`, `JUMPC`, `OUT` and `HALT`';
  var WORDS_P = { DATA: 1, TRACE: 1, LISTING: 1 };
  /* Every instruction: its opcode, and what comes after it.
       none   nothing                         cell   a cell (a label or an address), or register B, which adds 32 to the opcode
       imm    the number itself               reg    register B                        jump   a label or an address to go to
     Below 64 the opcode is in two parts. The low four bits say what to do, and the two above them say where the second number comes
     from: 0 a cell, 16 the instruction's own second byte, 32 register B. 48 is kept for the cell that B points at (indirect
     addressing), 72 and on for more jumps, and 128 and on for a stack: PUSH, POP, CALL and RET. A later level adds a row here, a
     case in execute(), and its name to MORE. */
  var INS = {}, CODE_NAME = {}, VALID = {}, MORE = [];
  (function () {
    var def = function (names, kind, codes) { names.split(' ').forEach(function (nm, i) { INS[nm] = { code: codes[i], kind: kind }; if (OPS[nm] === undefined) MORE.push(nm); }); };
    def('HALT OUT SWAP', 'none', [0, 8, 15]);
    def('LOAD STORE ADD SUB AND OR XOR CMP', 'cell', [1, 2, 3, 4, 9, 10, 11, 12]);
    def('LOADI ADDI SUBI ANDI ORI XORI CMPI', 'imm', [17, 19, 20, 25, 26, 27, 28]);
    def('INC DEC', 'reg', [45, 46]);
    def('JUMP JUMPZ JUMPC JUMPNZ JUMPNC JUMPN JUMPNN JUMPV JUMPNV JUMPLT JUMPGE', 'jump', [5, 6, 7, 64, 65, 66, 67, 68, 69, 70, 71]);
    keys(INS).forEach(function (nm) {
      var I = INS[nm];
      CODE_NAME[I.code] = nm + (I.kind === 'reg' ? ' B' : ''); VALID[I.code] = 1;
      if (I.kind === 'cell') { CODE_NAME[I.code + 32] = nm + ' B'; VALID[I.code + 32] = 1; }
    });
  })();
  var isB = function (t) { return t === 'B'; };                                                       // the register is a capital B: a cell called b stays a cell
  var byteOf = function (v) { return ((v % 256) + 256) % 256; };
  var snum = function (t) { return /^-\d+$/.test(t) ? -parseInt(t.slice(1), 10) : num(t); };              // a number that may be below 0
  function assemble(setup, code) {
    var P = { items: [], labels: {}, dataLabels: [], flags: {}, at: {}, end: 0, uses: {}, wide: false }, pending = [], addr = 0;
    /* A program that uses anything Level 1 didn't have is shown with the bigger CPU's registers and flags. */
    P.wide = lines(setup).concat(lines(code)).some(function (raw) {
      var w = bare(raw).replace(/^[^\s:]+\s*:\s*/, '').split(/[\s,]+/)[0].toUpperCase();
      return w === 'SIGNED' || (INS[w] !== undefined && OPS[w] === undefined);
    });
    [['setup', setup], ['code', code]].forEach(function (part) {
      var mine = part[0] === 'code';
      lines(part[1]).forEach(function (raw, i) {
        var n = mine ? i + 1 : 0, t = bare(raw), m, label = null, words, w, it;
        var bad = function (detail, tip) { throw new Oops('Program', n, detail, tip); };
        if (!t) return;
        if (/=/.test(t)) bad('This is a program for the CPU, and that line is part of a circuit.', 'A program has one instruction on each line, such as `LOAD x`.');
        if ((m = /^([^\s:]+)\s*:\s*(.*)$/.exec(t))) {
          label = m[1]; t = m[2];
          if (!isName(label)) bad(label + ' can’t be a label.', 'A label starts with a letter, and has only letters, numbers and `_` in it, such as `loop` or `total`.');
          if (OPS[label.toUpperCase()] !== undefined || WORDS_P[label.toUpperCase()]) bad(label + ' is a word the CPU uses, so it can’t be a label.', 'Call it something else, such as `loop` or `count`.');
          if (P.labels[label] !== undefined) bad('The label ' + label + ' is used twice.', 'Each label marks one place, so each needs a name of its own.');
          P.labels[label] = -1;
        }
        if (!t) { if (label) pending.push(label); return; }
        words = t.split(/[\s,]+/); w = words[0].toUpperCase();
        if (w === 'TRACE' || w === 'LISTING' || w === 'SIGNED') { if (label || words.length > 1) bad(words[0] + ' goes on a line of its own.', 'Write `' + w.toLowerCase() + '` alone on a line.'); P.flags[w.toLowerCase()] = 1; return; }
        if (w === 'DATA') {
          if (words.length !== 2) bad('DATA takes one number' + (words.length > 2 ? ', and this has ' + (words.length - 1) : '') + '.', 'Put a number from 0 to 255 after it, such as `DATA 7`.');
          var v = snum(words[1]);
          if (v === null) bad(words[1] + ' isn’t a number.', 'DATA puts a number in memory: a whole number from 0 to 255, such as `DATA 7`, `DATA 0b111` or `DATA 0x07`.');
          if (v > 255) bad(words[1] + ' is too big for one byte.', 'Each memory cell holds one byte: a number from 0 to 255.');
          if (v < -128) bad(words[1] + ' is too far below 0 for one byte.', 'Read as a signed number, a byte goes from -128 to 127.');
          it = { data: byteOf(v), line: n, mine: mine, size: 1, text: t };
        } else if (INS[w]) {
          var kind = INS[w].kind, takes = kind !== 'none', old = OPS[w] !== undefined;
          if (takes && words.length !== 2) {
            if (kind === 'imm') bad(w + (words.length < 2 ? ' needs a number after it' : ' takes one number, and this has ' + (words.length - 1)) + '.', 'The number itself goes in the instruction, such as `' + w + ' 5`.');
            if (kind === 'reg') bad(w + (words.length < 2 ? ' needs a register after it' : ' takes one register, and this has ' + (words.length - 1)) + '.', '`' + w + ' B` ' + (w === 'INC' ? 'adds 1 to' : 'takes 1 from') + ' register B.');
            bad(w + (words.length < 2 ? ' needs an address after it' : ' takes one address, and this has ' + (words.length - 1)) + '.', old ? 'Give a label or an address, such as `' + w + ' x`.' : kind === 'jump' ? 'Give the label to jump to, such as `' + w + ' loop`.' : 'Give a label, an address or `B`, such as `' + w + ' x`.');
          }
          if (!takes && words.length > 1) bad(w + ' takes nothing after it.', (w === 'OUT' ? '`OUT` prints whatever is in A. To print a cell, `LOAD` it first.' : w === 'SWAP' ? '`SWAP` swaps what’s in A and B, on its own.' : '`HALT` stops the program, on its own.'));
          it = { op: w, arg: takes ? words[1] : null, line: n, mine: mine, size: 2, text: t };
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
        it.labels.forEach(function (l) { P.labels[l] = addr; if (it.data !== undefined) P.dataLabels.push(l); });
        P.items.push(it); P.at[addr] = it; addr += it.size;
        if (addr > 256) bad('The program doesn’t fit in memory.', 'Memory has 256 cells, numbered 0 to 255, and the program and its data must fit in them.');
      });
    });
    pending.forEach(function (l) { P.labels[l] = addr; });
    P.end = addr;
    if (!P.items.length) throw new Oops('Program', 0, 'There’s nothing to run yet.', 'Write one instruction on each line, such as `LOAD x`, and end with `HALT`.');
    P.mem = []; for (var i = 0; i < 256; i++) P.mem.push(0);
    P.items.forEach(function (it) {
      if (it.data !== undefined) { P.mem[it.addr] = it.data; return; }
      var I = INS[it.op], code = I.code, a = 0, tok = it.arg, cell = true;
      var stop = function (detail, tip) { throw new Oops('Program', it.line, detail, tip); };
      var noLabel = function () {
        var close = near(tok, keys(P.labels), true);
        stop('There’s no label called ' + tok + '.', close ? 'Did you mean `' + close + '`? Labels have to match exactly, capitals too.' : tok === 'b' && P.wide ? 'If you mean the register, it’s a capital `B`.' : 'Put `' + tok + ':` at the start of the line it names, such as `' + tok + ': DATA 0`.');
      };
      if (I.kind === 'reg') {
        if (!isB(tok)) stop(it.op + ' works on register B, and this has ' + tok + '.', '`' + it.op + ' B` ' + (it.op === 'INC' ? 'adds 1 to' : 'takes 1 from') + ' B. For A, use `' + (it.op === 'INC' ? 'ADDI' : 'SUBI') + ' 1`.');
        P.uses.B = true; cell = false;
      } else if (I.kind === 'imm') {
        a = snum(tok); cell = false;
        if (a === null) {
          if (P.labels[tok] !== undefined) a = P.labels[tok];                  // a label here is its address: the number of the cell, not what's in it
          else if (isB(tok)) stop(it.op + ' takes a number, and B is a register.', 'To use what’s in B, write `' + it.op.slice(0, -1) + ' B`.');
          else noLabel();
        } else {
          if (a > 255) stop(tok + ' is too big for one byte.', 'The number in an instruction is one byte: 0 to 255, or -128 to 127 read as a signed number.');
          if (a < -128) stop(tok + ' is too far below 0 for one byte.', 'The number in an instruction is one byte: 0 to 255, or -128 to 127 read as a signed number.');
          a = byteOf(a);
        }
      } else if (I.kind !== 'none') {
        a = num(tok);
        if (a === null) {
          if (P.labels[tok] !== undefined) a = P.labels[tok];                  // a label called B is still a label, as it always was
          else if (isB(tok) && I.kind === 'cell') { code += 32; a = 0; cell = false; P.uses.B = true; }
          else if (isB(tok)) stop('A jump goes to a label or an address, and B is a register.', 'Give the label to jump to, such as `' + it.op + ' loop`.');
          else if (tok === 'A' && I.kind === 'cell' && P.wide) stop(it.op + ' already works on A, so A can’t come after it.', 'Name a cell, or register `B`.');
          else noLabel();
        } else if (a > 255) stop(tok + ' is past the end of memory.', 'Addresses go from 0 to 255. It’s usually clearer to use a label.');
      }
      P.mem[it.addr] = code; P.mem[it.addr + 1] = a;
      it.code = code; it.target = cell ? a : -1;
    });
    if (P.uses.B) P.wide = true;
    return P;
  }
  function execute(P, opts) {
    var mem = P.mem.slice(), A = 0, B = 0, Cf = 0, Zf = 1, Nf = 0, Vf = 0, PC = 0, out = [], steps = 0, trace = [], tsteps = [], more = false, err = null, op, arg, at, it, shown = '';
    var sg = P.flags.signed ? function (v) { return v > 127 ? v - 256 : v; } : function (v) { return v; };
    var cells = function () { return P.dataLabels.map(function (l) { return [l, String(sg(mem[P.labels[l]]))]; }); };
    var regs = function () {
      var r = [['PC', String(PC)], ['A', String(sg(A))]];
      if (P.uses.B) r.push(['B', String(sg(B))]);
      if (P.wide) r.push(['Z', String(Zf)], ['N', String(Nf)]);
      r.push(['C', String(Cf)]);
      if (P.wide) r.push(['V', String(Vf)]);
      return r.concat(cells());
    };
    var lineAt = function (a) { return P.at[a] && P.at[a].mine ? P.at[a].line : 0; };
    var fail = function (line, detail, tip) { err = new Oops('Running', line, detail, tip); };
    /* The flags. Z and N follow every number that's loaded or worked out. C is the carry out of an addition, or the borrow of a
       subtraction. V says that the answer, read as a signed number, didn't fit: two numbers of one sign gave an answer of the other. */
    var zn = function (v) { Zf = v === 0 ? 1 : 0; Nf = v > 127 ? 1 : 0; return v; };
    var add = function (a, b) { var r = a + b; Cf = r > 255 ? 1 : 0; r &= 255; Vf = (a ^ r) & (b ^ r) & 128 ? 1 : 0; return zn(r); };
    var sub = function (a, b) { var r = a - b; Cf = r < 0 ? 1 : 0; r &= 255; Vf = (a ^ b) & (a ^ r) & 128 ? 1 : 0; return zn(r); };
    while (true) {
      it = P.at[PC];
      if (opts.trace) { if (tsteps.length >= TRACE_CAP) { more = true; } else tsteps.push({ line: lineAt(PC), vars: regs(), out: shown.length }); }
      if (steps >= LIMIT) { fail(0, 'The program was still going after ' + '5,000' + ' instructions, so it was stopped.', 'A loop that never reaches `HALT` is the usual cause. Check that each loop changes something, so that its `JUMPZ` or `JUMPC` is taken in the end.'); break; }
      if (it && it.data !== undefined) { fail(it.line, 'The CPU reached the data at address ' + PC + ' (' + it.labels.concat([it.text]).join(': ') + '), and would have run the number ' + it.data + ' as an instruction.', 'A real CPU would carry on regardless. Put a `HALT` before the data, or jump past it.'); break; }
      if (!it && PC < P.end) { fail(lineAt(PC - 1), 'A jump sent the CPU to address ' + PC + ', which is the middle of an instruction.', 'Jump to a label rather than a number, so the address is always the start of an instruction.'); break; }
      at = PC; op = mem[PC]; arg = mem[(PC + 1) % 256]; PC = (PC + 2) % 256; steps++;
      if (P.wide ? !VALID[op] : op > 8) { fail(lineAt(at), 'The byte at address ' + at + ' is ' + op + ', which isn’t an instruction.', 'Something was stored over the program. Keep the data cells after `HALT`, and store only into them.'); break; }
      var printed = null, mode = op < 64 ? op & 48 : 0, v = mode === 16 ? arg : mode === 32 ? B : mem[arg];
      switch (op < 64 ? op & 15 : op) {
        case 1: A = zn(v); break;
        case 2: if (mode === 32) B = A; else mem[arg] = A; break;
        case 3: A = add(A, v); break;
        case 4: A = sub(A, v); break;
        case 5: PC = arg; break;
        case 6: if (Zf) PC = arg; break;
        case 7: if (Cf) PC = arg; break;
        case 8: out.push(A); printed = sg(A); shown += printed + '\n'; break;
        case 9: A = zn(A & v); break;
        case 10: A = zn(A | v); break;
        case 11: A = zn(A ^ v); break;
        case 12: sub(A, v); break;                           // CMP: the subtraction's flags, and the answer thrown away
        case 13: B = zn((B + 1) & 255); break;
        case 14: B = zn((B + 255) & 255); break;
        case 15: v = A; A = B; B = v; break;
        case 64: if (!Zf) PC = arg; break;
        case 65: if (!Cf) PC = arg; break;
        case 66: if (Nf) PC = arg; break;
        case 67: if (!Nf) PC = arg; break;
        case 68: if (Vf) PC = arg; break;
        case 69: if (!Vf) PC = arg; break;
        case 70: if (Nf !== Vf) PC = arg; break;             // less than, for signed numbers
        case 71: if (Nf === Vf) PC = arg; break;
      }
      if (trace.length < 200) trace.push({ at: at, text: (P.at[at] ? P.at[at].text.replace(/^[^\s:]+\s*:\s*/, '') : CODE_NAME[op] || NAMES[op]), PC: PC, A: A, B: B, Z: Zf, N: Nf, C: Cf, V: Vf, out: printed });
      if (op === 0) break;
    }
    if (opts.trace) tsteps.push({ end: true, line: 0, vars: regs(), out: shown.length, err: err ? errText(err) : undefined });
    return { mem: mem, A: A, B: B, C: Cf, Z: Zf, N: Nf, V: Vf, PC: PC, out: out, printed: out.map(function (x) { return String(sg(x)); }), steps: steps, trace: trace, tsteps: tsteps, more: more, err: err };
  }
  function programScreen(P, X, flags) {
    var parts = [], body = X.printed.join('\n');
    var sg = P.flags.signed ? function (v) { return v > 127 ? v - 256 : v; } : function (v) { return v; };
    if (flags.listing) {
      var w = 0; P.items.forEach(function (it) { w = Math.max(w, it.data !== undefined ? 1 : 2 + String(P.mem[it.addr + 1]).length + String(P.mem[it.addr]).length); });
      parts.push(['address  ' + pad('bytes', Math.max(5, w)) + '  line'].concat(P.items.map(function (it) {
        return pad(it.addr, 9) + pad(it.data !== undefined ? String(it.data) : P.mem[it.addr] + ' ' + P.mem[it.addr + 1], Math.max(5, w)) + '  ' + (it.labels.length ? it.labels.join(': ') + ': ' : '') + it.text.replace(/^[^\s:]+\s*:\s*/, '');
      })).join('\n'));
    }
    var pre = parts.length ? parts.join('\n\n') + '\n\n' : '';
    if (body) parts.push(body);
    if (P.dataLabels.length) {
      var lw = 0; P.dataLabels.forEach(function (l) { lw = Math.max(lw, l.length); });
      parts.push(['At the end, in memory:'].concat(P.dataLabels.map(function (l) { return pad(l, lw + 2) + sg(X.mem[P.labels[l]]); })).join('\n'));
    }
    if (flags.trace) {
      var tw = 11; X.trace.forEach(function (t) { tw = Math.max(tw, t.text.length); });
      var aw = P.flags.signed ? 5 : 4;
      /* The bigger CPU's trace is packed a little tighter, with the four flags side by side, so that it still fits across a phone. */
      var sw = P.wide ? 5 : 6, iw = tw + (P.wide ? 1 : 2);
      var head = !P.wide ? 'PC  A   C  out' : 'PC  ' + pad('A', aw) + (P.uses.B ? pad('B', aw) : '') + 'ZNCV out';
      var rows = X.trace.slice(0, 60).map(function (t, i) {
        var reg = !P.wide ? pad(t.PC, 4) + pad(t.A, 4) + pad(t.C, 3) : pad(t.PC, 4) + pad(sg(t.A), aw) + (P.uses.B ? pad(sg(t.B), aw) : '') + t.Z + t.N + t.C + t.V + ' ';
        return (pad(i + 1, sw) + pad(t.text, iw) + reg + (t.out === null ? '' : t.out)).replace(/\s+$/, '');
      });
      if (X.steps > 60) rows.push('… and ' + (X.steps - 60) + ' more steps');
      parts.push(['The registers after each step:', pad('step', sw) + pad('instruction', iw) + head].concat(rows).join('\n'));
    }
    return { screen: parts.join('\n\n'), pre: pre };
  }
  function runProgram(setup, code, opts) {
    var P = assemble(setup, code), flags = P.flags;
    if (opts.data) keys(opts.data).forEach(function (l) { if (P.dataLabels.indexOf(l) >= 0) P.mem[P.labels[l]] = byteOf(opts.data[l]); });
    var X = execute(P, { trace: opts.trace, flags: flags }), sc = programScreen(P, X, flags);
    var stored = [];
    P.items.forEach(function (it) { if (it.op === 'STORE' && it.mine) P.dataLabels.forEach(function (l) { if (P.labels[l] === it.target && stored.indexOf(l) < 0) stored.push(l); }); });
    if (opts.trace) X.tsteps.forEach(function (s) { s.out += sc.pre.length; });
    return { P: P, X: X, screen: sc.screen, stored: stored };
  }

  /* ═════════════ running either ═════════════ */
  function kindOf(text) {
    var ls = lines(text).map(bare).filter(function (l) { return l && !/^signed$/i.test(l); });
    if (!ls.length) return '';
    return ls.some(function (l) { return /=/.test(l) || /^(inputs|outputs|try|show)(\s|$)/i.test(l); }) ? 'circuit' : 'program';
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
  var strip = function (code) { return lines(code).map(function (l) { return l.replace(/#.*$/, ''); }).join('\n'); };
  var says = function (o) { return o.length ? o.join(', ') : 'nothing'; };
  function inWords(C, bits) {
    var ins = C.inputs || [], gs = C.inGroups, covered = {}, parts = [];
    gs.forEach(function (g) { g.bits.forEach(function (b) { covered[b] = 1; }); });
    var vals = {}; ins.forEach(function (x, i) { vals[x] = bits[i]; });
    gs.forEach(function (g) { parts.push(g.name + ' is ' + groupNum(C, g, vals)); });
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
        if (a !== b) return { ok: false, kind: 'dom', msg: 'The lights show ' + bin(b, g.bits.length) + ', which is ' + groupNum(W, g, mv) + '. They should show ' + groupNum(W, g, wv) + '.' };
        continue;
      }
      var when = ins.length ? (W.loop && W.tries ? 'At step ' + (i + 1) + ', when ' : 'When ') + inWords(W, W.rows[i].ins) + ', ' : '';
      for (j = 0; j < W.outGroups.length; j++) {
        var og = W.outGroups[j], x = groupVal(og, wv), y = groupVal(og, mv);
        if (x !== y) return { ok: false, kind: 'dom', msg: when + og.name + ' should be ' + bin(x, og.bits.length) + ' (' + groupNum(W, og, wv) + '), and yours gives ' + bin(y, og.bits.length) + ' (' + groupNum(W, og, mv) + ').' };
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
    var cellMsg = function (w, m, pre) {
      for (var c = 0; c < cells.length; c++) {
        var l = cells[c];
        if (m.cells[l] === undefined) return 'Your program needs the cell `' + l + '`. Keep the line `' + l + ': DATA ' + as(want, want.program.mem[want.program.labels[l]]) + '`, and store the answer there.';
        if (m.cells[l] !== w.cells[l]) return (pre || 'At the end, ') + '`' + l + '` should hold ' + as(w, w.cells[l]) + ', and yours holds ' + as(m, m.cells[l]) + '.';
      }
      if (s.regs && w.cpu.A !== m.cpu.A) return (pre || 'At the end, ') + 'A should hold ' + as(w, w.cpu.A) + ', and yours holds ' + as(m, m.cpu.A) + '.';
      return '';
    };
    if (says(want.out) !== says(mine.out)) return { ok: false, kind: 'dom', msg: 'It should print ' + says(want.printed) + ', and yours ' + (mine.out.length ? 'printed ' + says(mine.printed) : 'didn’t print anything. `OUT` prints what’s in A') + '.' };
    var cm = cellMsg(want, mine); if (cm) return { ok: false, kind: 'dom', msg: cm };
    for (k = 0; k < (s.alt || []).length; k++) {
      var d = s.alt[k], names = keys(d), w = run(s.sol, { setup: s.setup, data: d, as: 'program' }), m = run(code, { setup: s.setup, data: d, as: 'program' });
      var with_ = 'With ' + list(names.map(function (n) { return n + ' = ' + d[n]; })) + ', ';
      for (i = 0; i < names.length; i++) if (!m.program || m.program.dataLabels.indexOf(names[i]) < 0) return { ok: false, kind: 'dom', msg: 'Keep the line `' + names[i] + ': DATA …`: the checks put other numbers in it, to test your program.' };
      if (m.err) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + with_ + 'it stops: ' + m.err.split('\n')[0].replace(/^\w+(, line \d+)?: /, '') };
      if (says(w.out) !== says(m.out)) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + with_ + 'it should print ' + says(w.printed) + ', and yours prints ' + says(m.printed) + '. Work from what’s in the cells, rather than the numbers you can see.' };
      cm = cellMsg(w, m, with_); if (cm) return { ok: false, kind: 'dom', msg: 'It works for these numbers, but not for others. ' + cm };
    }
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
    'show ', 'signed', 'LOADI ', 'ADDI ', 'SUBI ', 'CMP ', 'CMPI ', 'ANDI ', 'ORI ', 'XORI ', 'INC B', 'DEC B', 'SWAP', 'JUMPNZ ', 'JUMPNC ', 'JUMPN ', 'JUMPNN ', 'JUMPV ', 'JUMPNV ', 'JUMPLT ', 'JUMPGE ']; }
  return { run: run, check: check, goal: goal, probe: probe, friendly: friendly, isProgram: isProgram, kindOf: kindOf, words: words, groupsOf: groupsOf, OPS: OPS, INS: INS, LIMIT: LIMIT };
})();
if (typeof module !== 'undefined') module.exports = LOOP_CW;
