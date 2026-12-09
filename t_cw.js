// Tests for the How computers work workbench (sim-cw.js): circuits and the tiny CPU.   node t_cw.js
const CW = require('./sim-cw.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 500) + '\n  want: ' + want); } };
const run = (code, setup, o) => CW.run(code, Object.assign({ setup: setup || '' }, o || {}));
const out = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err : r.screen; };
const col = (code, setup, name) => { const r = run(code, setup), C = r.circuit, i = C.outputs.indexOf(name); return C.rows.map(x => x.outs[i]).join(''); };
const ok = (s, code) => CW.check(s, code).ok;
const msg = (s, code) => CW.check(s, code).msg || '';

/* ── gates: every gate's truth table, rows counting up in binary ── */
const AB = 'inputs a b';
t('AND', col('c = AND a b', AB, 'c'), '0001');
t('OR', col('c = OR a b', AB, 'c'), '0111');
t('NAND', col('c = NAND a b', AB, 'c'), '1110');
t('NOR', col('c = NOR a b', AB, 'c'), '1000');
t('XOR', col('c = XOR a b', AB, 'c'), '0110');
t('XNOR', col('c = XNOR a b', AB, 'c'), '1001');
t('NOT', col('c = NOT a', AB, 'c'), '1100');
t('three-input AND', col('x = AND a b c', 'inputs a b c', 'x'), '00000001');
t('three-input OR', col('x = OR a b c', 'inputs a b c', 'x'), '01111111');
t('four-input NOR', col('x = NOR a b c d', 'inputs a b c d', 'x'), '1000000000000000');
t('gates in lower case', col('c = and a b', AB, 'c'), '0001');
t('commas between inputs', col('c = AND a, b', AB, 'c'), '0001');
t('a wire', col('t = XOR a b\nc = t', AB, 'c'), '0110');
t('tied to 1', col('c = AND a 1', AB, 'c'), '0011');
t('tied to 0', col('c = OR b 0', AB, 'c'), '0101');
t('NAND as NOT', col('n = NAND a a', 'inputs a', 'n'), '10');
t('lines in any order', col('c = NAND t t\nt = NAND a b', AB, 'c'), '0001');
t('XOR from four NANDs', col('t = NAND a b\nu = NAND a t\nv = NAND b t\nx = NAND u v', AB, 'x'), '0110');

/* ── the truth table on screen ── */
t('table layout', out('s = XOR a b\nc = AND a b', AB), 'a b | s c\n0 0 | 0 0\n0 1 | 1 0\n1 0 | 1 0\n1 1 | 0 1');
t('wide names line up', out('s = XOR t cin\nt = XOR a b', 'inputs a b cin\noutputs s'), /^a b cin \| s\n0 0 0   \| 0\n0 0 1   \| 1\n/);
t('default outputs: unused wires', run('t = XOR a b\ns = NOT t\nc = AND a b', AB).circuit.outputs.join(' '), 's c');
t('outputs line chooses and orders', run('s = XOR a b\nc = AND a b', 'inputs a b\noutputs c s').circuit.outputs.join(' '), 'c s');
t('numbered names become numbers', out('s0 = XOR a0 b0\nc0 = AND a0 b0\nt = XOR a1 b1\nc = AND a1 b1\ns1 = XOR t c0\nd = AND t c0\ns2 = OR c d', 'inputs a1 a0 b1 b0\noutputs s2 s1 s0'),
  /^a1 a0 b1 b0 \| s2 s1 s0 \| a b s\n0  0  0  0  \| 0  0  0  \| 0 0 0\n[\s\S]*\n1  1  1  1  \| 1  1  0  \| 3 3 6$/);
t('2-bit adder adds', (() => { const r = run('s0 = XOR a0 b0\nc0 = AND a0 b0\nt = XOR a1 b1\nc = AND a1 b1\ns1 = XOR t c0\nd = AND t c0\ns2 = OR c d', 'inputs a1 a0 b1 b0'); return r.circuit.rows.every(x => x.vals.s2 * 4 + x.vals.s1 * 2 + x.vals.s0 === (x.ins[0] * 2 + x.ins[1]) + (x.ins[2] * 2 + x.ins[3])); })(), true);
t('groups need every bit', CW.groupsOf(['b2', 'b0']).length, 0);
t('groups from 0 up', CW.groupsOf(['b2', 'b1', 'b0']).map(g => g.name + ':' + g.bits.join(',')).join(), 'b:b2,b1,b0');
t('try picks rows', out('c = AND a b', 'inputs a b\ntry 11 01'), 'a b | c\n1 1 | 1\n0 1 | 0');

/* ── lights: a circuit with no inputs ── */
t('one light', out('light = 1'), 'light\n1');
t('four lights read as a number', out('b3 = 1\nb2 = 1\nb1 = 0\nb0 = 1'), 'b3 b2 b1 b0\n1  1  0  1\n\nb = 1101\n  = 13\n  = 0xD in hex');
t('a byte, in hex and ASCII', out('b7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 1\nb0 = 1'), /b = 01001011\n  = 75\n  = 0x4B in hex\n  = K in ASCII$/);
t('a space in ASCII', out('b7 = 0\nb6 = 0\nb5 = 1\nb4 = 0\nb3 = 0\nb2 = 0\nb1 = 0\nb0 = 0'), /= a space in ASCII$/);
t('no ASCII for 200', out('b7 = 1\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 0\nb0 = 0'), /= 200\n  = 0xC8 in hex$/);
t('two bits have no hex', out('b1 = 1\nb0 = 0'), 'b1 b0\n1  0\n\nb = 10\n  = 2');
t('lights are drawn', run('b1 = 1\nb0 = 0').draw.cap, '10 is 2.');
t('lights caption adds up', run('b3 = 1\nb2 = 0\nb1 = 1\nb0 = 1').draw.cap, '1011 is 8 + 2 + 1 = 11.');
t('all lights off', run('b1 = 0\nb0 = 0').draw.cap, 'Every light is off: 0.');
t('one light caption', run('light = 1').draw.cap, 'The light is on: 1.');
t('lights alt text', run('b1 = 1\nb0 = 0').draw.alt, /^2 lights, b1 to b0: on, off\./);

/* ── drawings ── */
const D = run('s = XOR a b\nc = AND a b', AB).draw;
t('circuit drawn as svg', D.svg, /^<svg viewBox="0 0 \d+ \d+"[^>]*aria-hidden="true"/);
t('gate shapes', (D.svg.match(/class="cwg/g) || []).length >= 3, true);
t('gate names drawn', /XOR[\s\S]*AND|AND[\s\S]*XOR/.test(D.svg), true);
t('alt text lists gates', D.alt, 'A circuit drawing with inputs a and b. s is XOR of a and b; c is AND of a and b.');
t('caption counts gates', D.cap, 'Drawn from your lines: 2 gates.');
t('a latch is drawn with a loop', run(' q = NOR r qn\nqn = NOR s q', 'inputs s r\ntry 10 00').draw.alt, /loops back/);
t('no drawing without gates', run('c = a', 'inputs a').draw, null);
t('no NaN in drawings', /NaN|undefined/.test(run('t = XOR a b\nc = AND a b\nn = NOT t\nx = OR n c a', AB).draw.svg), false);
t('constants drawn lit', run('x = AND one b\none = 1\nb = 1').draw.svg, /fl k/);

/* ── feedback and memory ── */
t('OR loop remembers', col('q = OR s q', 'inputs s\ntry 0 1 0 0', 'q'), '0111');
t('SR latch', out('q = NOR r qn\nqn = NOR s q', 'inputs s r\ntry 10 00 01 00'), 'step s r | q qn\n1    1 0 | 1 0\n2    0 0 | 1 0\n3    0 1 | 0 1\n4    0 0 | 0 1');
t('D latch follows and holds', col('nd = NOT d\nsg = AND d e\nrg = AND nd e\nq = NOR rg qn\nqn = NOR sg q', 'inputs d e\ntry 11 01 00 10 11 10 01', 'q'), '1000110');
t('gated latch ignores while e is 0', col('sg = AND s e\nrg = AND r e\nq = NOR rg qn\nqn = NOR sg q', 'inputs s r e\ntry 101 001 011 100 001 101 010 000', 'q'), '11000111');
t('feedback needs try', run('q = NOR r qn\nqn = NOR s q', 'inputs s r').err, /^Circuit, line 1: q feeds back into itself[\s\S]*`try 10 00 01`/);
t('oscillator never settles', run('x = NOT x').err, /^Circuit, line 1: x never settles: it keeps flipping between 0 and 1\./);
t('ring of three never settles', run('a = NOT c\nb = NOT a\nc = NOT b').err, /never settles/);

/* ── circuit mistakes ── */
const E = (code, setup) => run(code, setup).err || '';
t('unknown gate', E('c = AN a b', AB), /^Circuit, line 1: AN isn’t a gate\.\nDid you mean `AND`\?/);
t('gate in the middle', E('c = a AND b', AB), /The gate goes first[\s\S]*`c = AND a b`/);
t('unknown wire', E('c = AND a q', AB), /^Circuit, line 1: q isn’t an input, or a wire that another line makes\.\nThe inputs are `a` and `b`\./);
t('case matters, with a hint', E('c = AND A b', AB), /Did you mean `a`\?/);
t('no inputs line', E('c = AND a b'), /Name the circuit’s inputs first/);
t('made twice', E('c = AND a b\nc = OR a b', AB), /^Circuit, line 2: c is made twice, on line 1 and line 2\./);
t('an input made', E('a = NOT b', AB), /a is an input, so no line can make it/);
t('NOT with two', E('c = NOT a b', AB), /NOT takes one input, and this has 2/);
t('AND with one', E('c = AND a', AB), /AND takes two to eight inputs, and this has 1/);
t('XOR with three', E('c = XOR a b a', AB), /XOR takes two inputs, and this has 3/);
t('nothing after =', E('c =', AB), /Nothing comes after c =/);
t('a wire is a bit', E('c = 5'), /A wire is either 1 or 0, so it can’t be 5/);
t('gate name as wire name', E('and = AND a b', AB), /and is a word the circuit uses/);
t('bad name', E('2c = AND a b', AB), /2c can’t be a name/);
t('missing output', E('s = XOR a b', 'inputs a b\noutputs s c'), /There’s no output called c yet[\s\S]*`c =`/);
t('try row too short', E('c = AND a b', 'inputs a b\ntry 1'), /1 has 1 digit, and there are 2 inputs/);
t('try needs 0s and 1s', E('c = AND a b', 'inputs a b\ntry 12'), /12 isn’t a row of 0s and 1s/);
t('setup inputs kept', E('inputs x y\nc = AND x y', AB), /This task’s inputs are already set: a and b/);
t('same inputs line allowed', E('inputs a b\nc = AND a b', AB), '');
t('an instruction in a circuit', E('LOAD x', AB), /^Circuit, line 1: This task is a circuit, and that line is an instruction for the CPU/);
t('empty circuit', E('', AB), /There’s nothing to run yet/);
t('a line that makes nothing', E('inputs a b\nc AND a b'), /^Circuit, line 2: This line doesn’t make a wire/);
t('too many inputs', E('x = AND a b', 'inputs a b c d e f g h i'), /9 inputs, and a truth table here can have 8 at most/);
t('notes are ignored', E('# a note\nc = AND a b # and another', AB), '');

/* ── the CPU ── */
const P = (code, setup, o) => run(code, setup, o);
t('LOAD and OUT', P('LOAD x\nOUT\nHALT\nx: DATA 7').out.join(), '7');
t('ADD', P('LOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5').out.join(), '12');
t('SUB', P('LOAD x\nSUB y\nOUT\nHALT\nx: DATA 9\ny: DATA 4').out.join(), '5');
t('STORE', P('LOAD x\nSTORE y\nHALT\nx: DATA 7\ny: DATA 0').cells.y, 7);
t('ADD wraps and carries', (r => r.cpu.A + ' ' + r.cpu.C)(P('LOAD x\nADD y\nHALT\nx: DATA 200\ny: DATA 100')), '44 1');
t('255 + 0 does not carry', (r => r.cpu.A + ' ' + r.cpu.C)(P('LOAD x\nADD y\nHALT\nx: DATA 255\ny: DATA 0')), '255 0');
t('SUB below 0 wraps and carries', (r => r.cpu.A + ' ' + r.cpu.C)(P('LOAD x\nSUB y\nHALT\nx: DATA 3\ny: DATA 5')), '254 1');
t('SUB to exactly 0 does not carry', (r => r.cpu.A + ' ' + r.cpu.C)(P('LOAD x\nSUB y\nHALT\nx: DATA 5\ny: DATA 5')), '0 0');
t('carry kept by LOAD', P('LOAD x\nSUB y\nLOAD y\nJUMPC c\nHALT\nc: OUT\nHALT\nx: DATA 1\ny: DATA 2').out.join(), '2');
t('JUMP', P('JUMP end\nLOAD x\nOUT\nend: HALT\nx: DATA 7').out.join(), '');
t('JUMPZ taken at 0', P('LOAD z\nJUMPZ yes\nHALT\nyes: LOAD x\nOUT\nHALT\nz: DATA 0\nx: DATA 1').out.join(), '1');
t('JUMPZ not taken', P('LOAD x\nJUMPZ yes\nOUT\nHALT\nyes: HALT\nx: DATA 3').out.join(), '3');
t('countdown', P('loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 5\none: DATA 1').out.join(' '), '5 4 3 2 1');
t('larger of two', P('LOAD x\nSUB y\nJUMPC ybig\nLOAD x\nOUT\nHALT\nybig: LOAD y\nOUT\nHALT\nx: DATA 9\ny: DATA 14').out.join(), '14');
t('multiply', P('loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nLOAD total\nADD x\nSTORE total\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nx: DATA 6\nn: DATA 4\none: DATA 1\ntotal: DATA 0').out.join(), '24');
t('labels on their own line', P('start:\nLOAD x\nOUT\nHALT\nx:\nDATA 9').out.join(), '9');
t('numeric addresses', P('LOAD 6\nOUT\nHALT\nDATA 42').out.join(), '42');
t('binary and hex data', P('LOAD a\nADD b\nOUT\nHALT\na: DATA 0b1010\nb: DATA 0x0F').out.join(), '25');
t('lower-case instructions', P('load x\nout\nhalt\nx: data 3').out.join(), '3');
t('empty memory is HALT', (r => r.err + ' ' + r.cpu.steps)(P('LOAD 10\nSTORE 11\n')), 'null 3');
t('self-modifying code runs from memory', P('LOAD h\nSTORE 4\nLOAD x\nOUT\nHALT\nh: DATA 0\nx: DATA 5').out.join(), '');
t('STORE to an address', P('LOAD x\nSTORE 200\nLOAD 200\nOUT\nHALT\nx: DATA 8').out.join(), '8');

/* ── the screen ── */
t('output then memory', P('LOAD x\nADD y\nOUT\nSTORE sum\nHALT\nx: DATA 7\ny: DATA 5\nsum: DATA 0').screen, '12\n\nAt the end, in memory:\nx    7\ny    5\nsum  12');
t('nothing printed, no labels', P('HALT').screen, '');
t('listing', P('LOAD x\nOUT\nHALT\nx: DATA 7', 'listing').screen, /^address  bytes  line\n0        1 6    LOAD x\n2        8 0    OUT\n4        0 0    HALT\n6        7      x: DATA 7\n\n7\n/);
t('trace', P('LOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5', 'trace').screen, /step  instruction  PC  A   C  out\n1     LOAD x       2   7   0\n2     ADD y        4   12  0\n3     OUT          6   12  0  12\n4     HALT         8   12  0$/);
t('trace in the program', P('trace\nLOAD x\nHALT\nx: DATA 1').screen, /The registers after each step:/);
t('long traces are cut', P('loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 30\none: DATA 1', 'trace').screen, /… and \d+ more steps$/);

/* ── stepping through, for the step-through viewer ── */
const S = run('LOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5', '', { trace: true });
t('steps: one per instruction and an end', S.steps.length, 5);
t('steps: lines', S.steps.map(s => s.line).join(), '1,2,3,4,0');
t('steps: registers before each', S.steps[1].vars.slice(0, 3).map(v => v.join('=')).join(' '), 'PC=2 A=7 C=0');
t('steps: cells shown', S.steps[0].vars.slice(3).map(v => v.join('=')).join(' '), 'x=7 y=5');
t('steps: printed so far', S.steps.map(s => s.out).join(), '0,0,0,3,3');
t('steps: the end', S.steps[4].end && !S.steps[4].err, true);
t('steps with a listing count past it', (r => r.screen.slice(0, r.steps[r.steps.length - 1].out).split('\n\n').pop())(run('LOAD x\nOUT\nHALT\nx: DATA 7', 'listing', { trace: true })), '7\n');
t('steps stop at the cap', (r => r.steps.length <= 401 && r.more)(run('loop: JUMP loop', '', { trace: true })), true);
t('steps for a mistake', run('LOD x', '', { trace: true }).steps[0].err, /isn’t an instruction/);
t('a circuit has no steps', run('c = AND a b', AB, { trace: true }).steps.length, 0);
t('isProgram', CW.isProgram('LOAD x\nHALT\nx: DATA 1', '') && !CW.isProgram('c = AND a b', AB) && CW.isProgram('HALT', 'trace'), true);

/* ── CPU mistakes ── */
t('unknown instruction', E('LOD x\nHALT'), /^Program, line 1: LOD isn’t an instruction\.\nDid you mean `LOAD`\?/);
t('missing address', E('LOAD\nHALT'), /^Program, line 1: LOAD needs an address after it/);
t('OUT takes nothing', E('OUT x\nHALT'), /OUT takes nothing after it/);
t('unknown label', E('LOAD totl\nHALT\ntotal: DATA 1'), /There’s no label called totl\.\nDid you mean `total`\?/);
t('label used twice', E('x: DATA 1\nx: DATA 2'), /^Program, line 2: The label x is used twice/);
t('instruction as label', E('LOAD: HALT'), /LOAD is a word the CPU uses/);
t('DATA too big', E('HALT\nx: DATA 300'), /300 is too big for one byte/);
t('DATA not a number', E('HALT\nx: DATA lots'), /lots isn’t a number/);
t('address past memory', E('LOAD 256\nHALT'), /256 is past the end of memory/);
t('running into data', E('LOAD x\nOUT\nx: DATA 7'), /^Running, line 3: The CPU reached the data at address 4 \(x: DATA 7\)/);
t('a loop that never ends', E('loop: JUMP loop'), /^Running: The program was still going after 5,000 instructions/);
t('jump into the middle', E('JUMP 1\nHALT'), /middle of an instruction/);
t('a circuit line in a program', E('LOAD x\nc = AND a b', 'trace'), /^Program, line 2: This task is a program for the CPU, and that line is part of a circuit/);
t('too big for memory', E(Array(130).fill('OUT').join('\n')), /doesn’t fit in memory/);
t('empty program', E('# nothing yet', 'trace'), /There’s nothing to run yet/);
t('friendly names', CW.friendly(E('LOD x')).name + ' | ' + CW.friendly(E('loop: JUMP loop')).name + ' | ' + CW.friendly(E('c = AN a b', AB)).name, 'The program can’t run | The CPU stopped | The circuit can’t run');
t('friendly line and tip', (f => f.line + ' ' + f.detail + ' / ' + f.tip.slice(0, 15))(CW.friendly(E('HALT\nLOD x'))), '2 LOD isn’t an instruction. / Did you mean `L');

/* ── judging circuits ── */
const HALF = { setup: 'inputs a b\noutputs s c', sol: 's = XOR a b\nc = AND a b' };
t('half adder passes', ok(HALF, 'c = AND a b\ns = XOR b a'), true);
t('half adder from NANDs passes', ok(HALF, 'n = NAND a b\nu = NAND a n\nv = NAND b n\ns = NAND u v\nc = NAND n n'), true);
t('wrong carry fails with the row', msg(HALF, 's = XOR a b\nc = OR a b'), 'When a is 0 and b is 1, c should be 0, and yours gives 1.');
t('missing output fails', CW.check(HALF, 's = XOR a b').kind, 'err');
t('an error is kind err', CW.check(HALF, 's = XOR a b\nc = AN a b').kind, 'err');
t('a program for a circuit fails', CW.check(HALF, 'LOAD x').kind, 'err');
const NOR = { setup: 'inputs a b\noutputs c', only: ['NAND'], most: 4, sol: 'na = NAND a a\nnb = NAND b b\no = NAND na nb\nc = NAND o o' };
t('only NAND: right', ok(NOR, 'x = NAND a a\ny = NAND b b\nz = NAND x y\nc = NAND z z'), true);
t('only NAND: OR refused', msg(NOR, 'o = OR a b\nc = NAND o o'), 'This one is to be built from NAND gates only, and line 1 uses OR.');
t('only NAND: wires allowed', ok(NOR, 'x = NAND a a\ny = NAND b b\nz = NAND x y\nw = NAND z z\nc = w'), true);
t('most: too many gates', msg(NOR, 'x = NAND a a\ny = NAND b b\nz = NAND x y\nw = NAND z z\nv = NAND w w\nu = NAND v v\nc = u'), /It works, which is the first half\. It uses 6 gates, and the aim is 4 or fewer\./);
t('only two kinds listed', msg({ setup: 'inputs a b\noutputs same', only: ['XOR', 'NOT'], sol: 'd = XOR a b\nsame = NOT d' }, 'same = XNOR a b'), /built from XOR and NOT gates only, and line 1 uses XNOR/);
const LIGHTS = { setup: 'outputs b3 b2 b1 b0', sol: 'b3 = 1\nb2 = 1\nb1 = 0\nb0 = 1' };
t('lights right', ok(LIGHTS, 'b0 = 1\nb1 = 0\nb2 = 1\nb3 = 1'), true);
t('lights wrong says the number', msg(LIGHTS, 'b3 = 1\nb2 = 0\nb1 = 0\nb0 = 1'), 'The lights show 1001, which is 9. They should show 13.');
t('lights from gates still count', ok(LIGHTS, 'one = 1\nb3 = one\nb2 = one\nb1 = NOT one\nb0 = one'), true);
const ADD2 = { setup: 'inputs a1 a0 b1 b0\noutputs s2 s1 s0', sol: 's0 = XOR a0 b0\nc0 = AND a0 b0\nt = XOR a1 b1\nc = AND a1 b1\ns1 = XOR t c0\nd = AND t c0\ns2 = OR c d' };
t('2-bit adder: numbers in the message', msg(ADD2, 's0 = XOR a0 b0\ns1 = XOR a1 b1\ns2 = AND a1 b1'), 'When a is 1 and b is 1, s should be 010 (2), and yours gives 000 (0).');
const LATCH = { setup: 'inputs s r\noutputs q\ntry 10 00 01 00 10 00', sol: 't = OR s q\nnr = NOT r\nq = AND t nr' };
t('latch: the NOR way passes', ok(LATCH, 'q = NOR r qn\nqn = NOR s q'), true);
t('latch: lines in another order', ok(LATCH, 'nr = NOT r\nq = AND t nr\nt = OR s q'), true);
t('latch: the step in the message', msg(LATCH, 'q = OR s q'), 'At step 3, when s is 0 and r is 1, q should be 0, and yours gives 1.');
t('latch: own try refused', msg(LATCH, 't = OR s q\nnr = NOT r\nq = AND t nr\ntry 10'), /leave out any `try` line of your own/);
t('goal of a circuit is its table', CW.goal(HALF), 'a b | s c\n0 0 | 0 0\n0 1 | 1 0\n1 0 | 1 0\n1 1 | 0 1');

/* ── judging programs ── */
const ADD = { starter: 'HALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0', alt: [{ x: 100, y: 55 }, { x: 0, y: 9 }], sol: 'LOAD x\nADD y\nOUT\nSTORE sum\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0' };
t('add: right', ok(ADD, 'LOAD y\nADD x\nSTORE sum\nOUT\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0'), true);
t('add: starter fails', msg(ADD, ADD.starter), 'It should print 42, and yours didn’t print anything. `OUT` prints what’s in A.');
t('add: not stored', msg(ADD, 'LOAD x\nADD y\nOUT\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0'), 'At the end, `sum` should hold 42, and yours holds 0.');
t('add: cell missing', msg(ADD, 'LOAD x\nADD y\nOUT\nHALT\nx: DATA 12\ny: DATA 30'), /Your program needs the cell `sum`\. Keep the line `sum: DATA 0`/);
t('add: typed-in answer', msg(ADD, 'LOAD sum\nOUT\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 42'), /^It works for these numbers, but not for others\. With x = 100 and y = 55, it should print 155, and yours prints 42\./);
t('add: data label removed', msg(ADD, 'LOAD a\nADD b\nOUT\nSTORE sum\nHALT\na: DATA 12\nb: DATA 30\nsum: DATA 0'), /Keep the line `x: DATA …`/);
t('add: wrong sum', msg(ADD, 'LOAD x\nSUB y\nOUT\nSTORE sum\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0'), 'It should print 42, and yours printed 238.');
t('add: never stops is an error', CW.check(ADD, 'loop: JUMP loop\nx: DATA 1').kind, 'err');
const SWAP = { cells: ['a', 'b'], alt: [{ a: 5, b: 1 }], sol: 'LOAD a\nSTORE spare\nLOAD b\nSTORE a\nLOAD spare\nSTORE b\nHALT\na: DATA 3\nb: DATA 8\nspare: DATA 0' };
t('swap: the other way round', ok(SWAP, 'LOAD b\nSTORE spare\nLOAD a\nSTORE b\nLOAD spare\nSTORE a\nHALT\na: DATA 3\nb: DATA 8\nspare: DATA 0'), true);
t('swap: data typed in', msg(SWAP, 'HALT\na: DATA 8\nb: DATA 3\nspare: DATA 0'), /^It works for these numbers, but not for others\. With a = 5 and b = 1, `a` should hold 1/);
t('swap: half done', msg(SWAP, 'LOAD b\nSTORE a\nHALT\na: DATA 3\nb: DATA 8\nspare: DATA 0'), 'At the end, `b` should hold 3, and yours holds 8.');
const BIG = { alt: [{ x: 20, y: 3 }, { x: 6, y: 6 }], sol: 'LOAD x\nSUB y\nJUMPC ybig\nLOAD x\nOUT\nHALT\nybig: LOAD y\nOUT\nHALT\nx: DATA 9\ny: DATA 14' };
t('larger: other way', ok(BIG, 'LOAD y\nSUB x\nJUMPC xbig\nLOAD y\nOUT\nHALT\nxbig: LOAD x\nOUT\nHALT\nx: DATA 9\ny: DATA 14'), true);
t('larger: always y', msg(BIG, 'LOAD y\nOUT\nHALT\nx: DATA 9\ny: DATA 14'), /With x = 20 and y = 3, it should print 20, and yours prints 3/);
t('alt error is reported', msg({ alt: [{ n: 0 }], cells: [], sol: 'loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 2\none: DATA 1' }, 'loop: LOAD n\nOUT\nSUB one\nSTORE n\nJUMPZ done\nJUMP loop\ndone: HALT\nn: DATA 2\none: DATA 1'), /With n = 0, it should print nothing, and yours prints 0, 255, 254/);
t('must runs without notes', CW.check({ sol: 'LOAD x\nOUT\nHALT\nx: DATA 1', must: [[/JUMP/, 'Use a jump.']] }, 'LOAD x\nOUT\nHALT # JUMP\nx: DATA 1').msg, 'Use a jump.');
t('goal of a program', CW.goal(ADD), '42\n\nAt the end, in memory:\nx    12\ny    30\nsum  42');
t('goal leaves the listing out', CW.goal({ setup: 'listing', sol: 'LOAD x\nOUT\nHALT\nx: DATA 7' }), '7\n\nAt the end, in memory:\nx  7');

/* ── probes, for the open project ── */
const DIV = 'loop: LOAD n\nSUB d\nJUMPC done\nSTORE n\nLOAD q\nADD one\nSTORE q\nJUMP loop\ndone: LOAD q\nOUT\nLOAD n\nOUT\nHALT\nn: DATA 17\nd: DATA 5\nq: DATA 0\none: DATA 1';
t('probe 17 / 5', CW.probe(DIV, '', 'n=17 d=5'), '3\n2');
t('probe 20 / 4', CW.probe(DIV, '', 'n=20 d=4'), '5\n0');
t('probe 3 / 7', CW.probe(DIV, '', 'n=3 d=7'), '0\n3');
t('probe 200 / 9', CW.probe(DIV, '', 'n=200 d=9'), '22\n2');
t('probe without the cell', CW.probe('LOAD a\nOUT\nHALT\na: DATA 1', '', 'n=1'), null);
t('probe of a broken program', CW.probe('LOD x', '', 'n=1'), null);

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
