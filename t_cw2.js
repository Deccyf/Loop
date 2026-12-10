// Tests for what Level 2 added to the How computers work workbench (sim-cw.js): signed numbers and chosen rows in circuits,
// and the bigger CPU (a second register, four flags, immediate values, compare, and a jump for every flag).   node t_cw2.js
// t_cw.js still holds the Level 1 tests, and they must all still pass: nothing here changes what a Level 1 program does.
const CW = require('./sim-cw.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, o) => CW.run(code, Object.assign({ setup: setup || '' }, o || {}));
const out = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err : r.screen; };
const E = (code, setup) => run(code, setup).err || '';
const prints = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.printed.join(' '); };
const flags = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : 'A=' + r.cpu.A + ' B=' + r.cpu.B + ' Z' + r.cpu.Z + ' N' + r.cpu.N + ' C' + r.cpu.C + ' V' + r.cpu.V; };
const ok = (s, code) => CW.check(s, code).ok;
const msg = (s, code) => CW.check(s, code).msg || '';
const L8 = v => v.toString(2).padStart(8, '0').split('').map((b, i) => 'b' + (7 - i) + ' = ' + b).join('\n');

/* ── signed numbers on the lights ── */
t('signed lights: both readings', out('signed\n' + L8(251)), 'b7 b6 b5 b4 b3 b2 b1 b0\n1  1  1  1  1  0  1  1\n\nb = 11111011\n  = 251\n  = -5 as a signed number\n  = 0xFB in hex');
t('signed lights: -1', out('signed\n' + L8(255)), /= 255\n  = -1 as a signed number\n  = 0xFF in hex$/);
t('signed lights: -128', out('signed\n' + L8(128)), /= 128\n  = -128 as a signed number/);
t('signed lights: top bit off reads the same', out('signed\n' + L8(75)), /b = 01001011\n  = 75\n  = 0x4B in hex\n  = K in ASCII$/);
t('without signed, nothing changes', out(L8(251)), /b = 11111011\n  = 251\n  = 0xFB in hex$/);
t('signed in capitals', out('SIGNED\n' + L8(255)), /-1 as a signed number/);
t('four signed lights', out('signed\nb3 = 1\nb2 = 0\nb1 = 0\nb0 = 0'), /b = 1000\n  = 8\n  = -8 as a signed number\n  = 0x8 in hex$/);
t('signed caption: the top light is worth minus its place', run('signed\n' + L8(251)).draw.cap, '11111011 is −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5.');
t('signed drawing labels the top light', run('signed\n' + L8(251)).draw.svg, />−128<\/text>/);
t('unsigned drawing is as it was', run(L8(251)).draw.cap, '11111011 is 128 + 64 + 32 + 16 + 8 + 2 + 1 = 251.');
t('signed caption with the top bit off', run('signed\nb3 = 0\nb2 = 1\nb1 = 0\nb0 = 1').draw.cap, '0101 is 4 + 1 = 5.');
t('a wire called signed is still a wire', out('signed = AND a b', 'inputs a b'), 'a b | signed\n0 0 | 0\n0 1 | 0\n1 0 | 0\n1 1 | 1');
t('signed alone is neither kind', CW.kindOf('signed') + '|' + CW.kindOf('signed\nc = AND a b') + '|' + CW.kindOf('signed\nLOAD x'), '|circuit|program');

/* ── signed numbers in a truth table ── */
const NEG = 'f3 = NOT a3\nf2 = NOT a2\nf1 = NOT a1\nf0 = NOT a0\nn0 = NOT f0\nn1 = XOR f1 f0\nc1 = AND f1 f0\nn2 = XOR f2 c1\nc2 = AND f2 c1\nn3 = XOR f3 c2';
const NEGS = 'signed\ninputs a3 a2 a1 a0\noutputs n3 n2 n1 n0';
t('signed table: the header', out(NEG, NEGS).split('\n')[0], 'a3 a2 a1 a0 | n3 n2 n1 n0 | a  n');
t('signed table: 5 gives -5', out(NEG, NEGS).split('\n')[6], '0  1  0  1  | 1  0  1  1  | 5  -5');
t('signed table: -8 gives -8', out(NEG, NEGS).split('\n')[9], '1  0  0  0  | 1  0  0  0  | -8 -8');
t('unsigned table of the same circuit', out(NEG, 'inputs a3 a2 a1 a0\noutputs n3 n2 n1 n0').split('\n')[9], '1  0  0  0  | 1  0  0  0  | 8  8');
const NEGT = { setup: NEGS, sol: NEG };
t('negator: another way passes', ok(NEGT, 'n0 = a0\nx1 = XOR a1 a0\nn1 = x1\no1 = OR a1 a0\nn2 = XOR a2 o1\no2 = OR a2 o1\nn3 = XOR a3 o2'), true);
t('negator: signed numbers in the message', msg(NEGT, 'n3 = NOT a3\nn2 = NOT a2\nn1 = NOT a1\nn0 = NOT a0'), 'When a is 0, n should be 0000 (0), and yours gives 1111 (-1).');
t('negator: a signed input in the message', msg(NEGT, NEG.replace('n3 = XOR f3 c2', 'n3 = OR a2 a1 a0')), 'When a is -8, n should be 1000 (-8), and yours gives 0000 (0).');
const LT = { setup: 'signed\noutputs b7 b6 b5 b4 b3 b2 b1 b0', sol: L8(236) };
t('signed lights task: right', ok(LT, L8(236).split('\n').reverse().join('\n')), true);
t('signed lights task: wrong says the signed number', msg(LT, L8(20)), 'The lights show 00010100, which is 20. They should show -20.');
t('signed lights task: one out', msg(LT, L8(237)), 'The lights show 11101101, which is -19. They should show -20.');

/* ── show: a few rows of a long table ── */
const MUX2 = 'ns = NOT s\nx1 = AND a1 ns\ny1 = AND b1 s\no1 = OR x1 y1\nx0 = AND a0 ns\ny0 = AND b0 s\no0 = OR x0 y0';
t('show prints the rows asked for, in order', out(MUX2, 'inputs s a1 a0 b1 b0\nshow 00111 10111 01001'), 's a1 a0 b1 b0 | o1 o0 | a b o\n0 0  1  1  1  | 0  1  | 1 3 1\n1 0  1  1  1  | 1  1  | 1 3 3\n0 1  0  0  1  | 1  0  | 2 1 2\n(3 of the 32 rows)');
t('show still works out every row', run(MUX2, 'inputs s a1 a0 b1 b0\nshow 00111').circuit.rows.length, 32);
t('show lines add up', out('c = AND a b', 'inputs a b\nshow 11\nshow 00'), 'a b | c\n1 1 | 1\n0 0 | 0\n(2 of the 4 rows)');
t('show with commas', out('c = AND a b', 'inputs a b\nshow 11, 01'), /\(2 of the 4 rows\)$/);
t('one row shown', out('c = AND a b', 'inputs a b\nshow 11'), /\(1 of the 4 rows\)$/);
t('show still draws the circuit', run(MUX2, 'inputs s a1 a0 b1 b0\nshow 00111').draw.cap, 'Drawn from your lines: 7 gates.');
t('a wire called show is still a wire', out('show = OR a b', 'inputs a b'), /^a b \| show\n/);
t('show makes it a circuit', CW.kindOf('show 11'), 'circuit');
t('show with no rows', E('c = AND a b', 'inputs a b\nshow'), /^Circuit: The show line has no rows\.\nGive the rows of the table to print/);
t('show needs 0s and 1s', E('inputs a b\nshow 12\nc = AND a b'), /^Circuit, line 2: 12 isn’t a row of 0s and 1s/);
t('show row too long', E('inputs a b\nshow 111\nc = AND a b'), /^Circuit, line 2: 111 has 3 digits, and there are 2 inputs\.\nEach row has one digit for each input, in order: a and b\./);
t('show with no inputs', E('show 1\nlight = 1'), /^Circuit, line 1: This circuit has no inputs, so there’s no table to pick rows from/);
t('show and try together', E('inputs a b\ntry 10\nshow 11\nc = AND a b'), /^Circuit, line 3: This circuit has a `try` line, which already chooses its rows\.\n`show` prints a few rows/);
const MUXT = { setup: 'inputs s a1 a0 b1 b0\noutputs o1 o0\nshow 00111 10111', sol: MUX2 };
t('a task with show: the goal is the short table', CW.goal(MUXT), 's a1 a0 b1 b0 | o1 o0 | a b o\n0 0  1  1  1  | 0  1  | 1 3 1\n1 0  1  1  1  | 1  1  | 1 3 3\n(2 of the 32 rows)');
t('a task with show: right', ok(MUXT, MUX2), true);
t('a task with show: judged on rows that are not shown', msg(MUXT, MUX2.replace('y0 = AND b0 s', 'y0 = AND b0 b1')), 'When a is 0, b is 3 and s is 0, o should be 00 (0), and yours gives 01 (1).');
t('a task with show: the learner may show other rows', ok(MUXT, 'show 11111\n' + MUX2), true);
t('a task with show: wrong on a shown row', msg(MUXT, MUX2.replace('o1 = OR x1 y1', 'o1 = AND x1 y1')), /^When a is 2, b is 0 and s is 0, o should be 10 \(2\)/);

/* ── a CPU instruction typed into a circuit, and a gate's name on its own ── */
t('a new instruction in a circuit', E('inputs a b\nLOADI 5'), /^Circuit, line 2: This is a circuit, and that line is an instruction for the CPU/);
t('a gate with no wire is still a line that makes nothing', E('inputs a b\nAND a b'), /^Circuit, line 2: This line doesn’t make a wire/);
t('XOR with no wire, the same', E('inputs a b\nXOR a b'), /^Circuit, line 2: This line doesn’t make a wire/);

/* ── immediate values ── */
t('LOADI', prints('LOADI 5\nOUT\nHALT'), '5');
t('ADDI', prints('LOADI 5\nADDI 3\nOUT\nHALT'), '8');
t('SUBI', prints('LOADI 5\nSUBI 3\nOUT\nHALT'), '2');
t('immediates in binary and hex', prints('LOADI 0b101\nADDI 0x10\nOUT\nHALT'), '21');
t('lower-case immediates', prints('loadi 9\nsubi 1\nout\nhalt'), '8');
t('an immediate below zero is stored as a byte', run('LOADI -5\nHALT').program.mem[1], 251);
t('ADDI -1 takes 1 away, and wraps', prints('LOADI 0\nADDI -1\nOUT\nHALT'), '255');
t('LOADI 255 is allowed', prints('LOADI 255\nOUT\nHALT'), '255');
t('LOADI -128 is allowed', prints('LOADI -128\nOUT\nHALT'), '128');
t('a label as an immediate is its address', prints('LOADI x\nOUT\nLOAD x\nOUT\nHALT\nx: DATA 9'), '10 9');
t('countdown with SUBI', prints('loop: LOAD n\nJUMPZ done\nOUT\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3'), '3 2 1');
t('listing of immediates', out('LOADI 5\nADDI 3\nOUT\nHALT', 'listing'), 'address  bytes  line\n0        17 5   LOADI 5\n2        19 3   ADDI 3\n4        8 0    OUT\n6        0 0    HALT\n\n8');
t('a negative immediate in the listing', out('LOADI -1\nHALT', 'listing'), /^address  bytes    line\n0        17 255   LOADI -1\n/);

/* ── AND, OR, XOR ── */
t('AND with a cell', prints('LOAD x\nAND m\nOUT\nHALT\nx: DATA 0x4B\nm: DATA 0b00001111'), '11');
t('OR with a cell', prints('LOAD x\nOR m\nOUT\nHALT\nx: DATA 75\nm: DATA 32'), '107');
t('XOR with a cell', prints('LOAD x\nXOR m\nOUT\nHALT\nx: DATA 0b1100\nm: DATA 0b1010'), '6');
t('ANDI, ORI, XORI', prints('LOADI 107\nANDI 0b11011111\nOUT\nORI 32\nOUT\nXORI 255\nOUT\nHALT'), '75 107 148');
t('flip and add 1 negates', prints('LOADI 5\nXORI 255\nADDI 1\nOUT\nHALT'), '251');
t('AND sets Z', flags('LOADI 12\nANDI 3\nHALT'), 'A=0 B=0 Z1 N0 C0 V0');
t('OR sets N', flags('LOADI 1\nORI 128\nHALT'), 'A=129 B=0 Z0 N1 C0 V0');
t('AND, OR and XOR leave C and V alone', flags('LOADI -100\nADDI -100\nANDI 15\nORI 1\nXORI 2\nHALT'), 'A=11 B=0 Z0 N0 C1 V1');

/* ── register B ── */
t('STORE B and LOAD B', prints('LOADI 7\nSTORE B\nLOADI 0\nLOAD B\nOUT\nHALT'), '7');
t('ADD B and SUB B', prints('LOADI 4\nSTORE B\nLOADI 10\nADD B\nOUT\nSUB B\nSUB B\nOUT\nHALT'), '14 6');
t('AND B, OR B, XOR B', prints('LOADI 12\nSTORE B\nLOADI 10\nAND B\nOUT\nLOADI 10\nOR B\nOUT\nLOADI 10\nXOR B\nOUT\nHALT'), '8 14 6');
t('INC B and DEC B', flags('INC B\nINC B\nINC B\nDEC B\nHALT'), 'A=0 B=2 Z0 N0 C0 V0');
t('DEC B below 0 wraps', flags('DEC B\nHALT'), 'A=0 B=255 Z0 N1 C0 V0');
t('INC B past 255 wraps, and sets Z without a carry', flags('LOADI 255\nSTORE B\nINC B\nHALT'), 'A=255 B=0 Z1 N0 C0 V0');
t('SWAP', flags('LOADI 3\nSTORE B\nLOADI 9\nSWAP\nHALT'), 'A=3 B=9 Z0 N0 C0 V0');
t('swap two cells through B', (r => r.cells.x + ' ' + r.cells.y)(run('LOAD x\nSTORE B\nLOAD y\nSTORE x\nLOAD B\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8')), '8 3');
t('multiply, counting in B', prints('LOADI 4\nSTORE B\nLOADI 0\nloop: ADD x\nDEC B\nJUMPNZ loop\nOUT\nHALT\nx: DATA 6'), '24');
t('listing of the B instructions', out('LOAD B\nSTORE B\nADD B\nSUB B\nAND B\nOR B\nXOR B\nCMP B\nINC B\nDEC B\nSWAP\nHALT', 'listing').split('\n').slice(1, 12).map(l => l.slice(9, 13).trim()).join(), '33 0,34 0,35 0,36 0,41 0,42 0,43 0,44 0,45 0,46 0,15 0');
t('the register is a capital B: a cell called B is still a cell', prints('LOAD B\nOUT\nHALT\nB: DATA 42'), '42');
t('a cell called b is still a cell', prints('LOADI 1\nSTORE b\nLOAD b\nOUT\nHALT\nb: DATA 0'), '1');
t('a label can have a newer instruction’s name', prints('LOAD inc\nADD cmp\nOUT\nHALT\ninc: DATA 4\ncmp: DATA 5'), '9');
t('STORE B does not count as storing to a cell', run('LOADI 1\nSTORE B\nHALT\nx: DATA 0').stored.length, 0);

/* ── the flags ── */
t('at the start, A is 0 and Z says so', flags('HALT'), 'A=0 B=0 Z1 N0 C0 V0');
t('LOAD sets Z and N', flags('LOAD x\nHALT\nx: DATA 200'), 'A=200 B=0 Z0 N1 C0 V0');
t('LOAD of 0 sets Z', flags('LOADI 5\nLOADI 0\nHALT'), 'A=0 B=0 Z1 N0 C0 V0');
t('LOAD leaves C and V alone', flags('LOADI 100\nADDI 100\nSUBI 250\nLOADI 1\nHALT'), 'A=1 B=0 Z0 N0 C1 V0');
t('100 + 100: V and N, no carry', flags('LOADI 100\nADDI 100\nHALT'), 'A=200 B=0 Z0 N1 C0 V1');
t('200 + 100: carry, no V', flags('LOADI 200\nADDI 100\nHALT'), 'A=44 B=0 Z0 N0 C1 V0');
t('-100 + -100: both', flags('LOADI -100\nADDI -100\nHALT'), 'A=56 B=0 Z0 N0 C1 V1');
t('5 + -3: carry, and the right answer', flags('LOADI 5\nADDI -3\nHALT'), 'A=2 B=0 Z0 N0 C1 V0');
t('-1 + 1: zero, with a carry', flags('LOADI -1\nADDI 1\nHALT'), 'A=0 B=0 Z1 N0 C1 V0');
t('127 + 1 overflows', flags('LOADI 127\nADDI 1\nHALT'), 'A=128 B=0 Z0 N1 C0 V1');
t('3 - 5 borrows', flags('LOADI 3\nSUBI 5\nHALT'), 'A=254 B=0 Z0 N1 C1 V0');
t('-128 - 1 overflows', flags('LOADI -128\nSUBI 1\nHALT'), 'A=127 B=0 Z0 N0 C0 V1');
t('100 - -100 overflows', flags('LOADI 100\nSUBI -100\nHALT'), 'A=200 B=0 Z0 N1 C1 V1');
t('0 - -128 is -128 again, with V set: the number with no opposite', flags('LOADI 0\nSUBI -128\nHALT'), 'A=128 B=0 Z0 N1 C1 V1');
t('STORE, SWAP and OUT change no flags', flags('LOADI 0\nSTORE B\nSTORE x\nSWAP\nOUT\nHALT\nx: DATA 9'), 'A=0 B=0 Z1 N0 C0 V0');
t('INC and DEC leave C and V alone', flags('LOADI -100\nADDI -100\nINC B\nDEC B\nHALT'), 'A=56 B=0 Z1 N0 C1 V1');

/* ── CMP ── */
t('CMP keeps A', flags('LOADI 3\nCMPI 5\nHALT'), 'A=3 B=0 Z0 N1 C1 V0');
t('CMP of equals sets Z', flags('LOADI 9\nCMPI 9\nHALT'), 'A=9 B=0 Z1 N0 C0 V0');
t('CMP with a cell', flags('LOADI 9\nCMP y\nHALT\ny: DATA 4'), 'A=9 B=0 Z0 N0 C0 V0');
t('CMP B', flags('LOADI 9\nSTORE B\nLOADI 2\nCMP B\nHALT'), 'A=2 B=9 Z0 N1 C1 V0');
t('200 against 100: not below, but less when signed', flags('LOADI 200\nCMPI 100\nHALT'), 'A=200 B=0 Z0 N0 C0 V1');

/* ── a jump for every flag ── */
const J = (first, jump) => prints(first + '\n' + jump + ' yes\nLOADI 0\nOUT\nHALT\nyes: LOADI 1\nOUT\nHALT');
t('JUMPZ after CMP: equal', J('LOADI 7\nCMPI 7', 'JUMPZ') + J('LOADI 7\nCMPI 8', 'JUMPZ'), '10');
t('JUMPNZ', J('LOADI 7\nCMPI 8', 'JUMPNZ') + J('LOADI 7\nCMPI 7', 'JUMPNZ'), '10');
t('JUMPC after CMP: smaller, unsigned', J('LOADI 3\nCMPI 5', 'JUMPC') + J('LOADI 5\nCMPI 3', 'JUMPC'), '10');
t('JUMPNC', J('LOADI 5\nCMPI 3', 'JUMPNC') + J('LOADI 5\nCMPI 5', 'JUMPNC') + J('LOADI 3\nCMPI 5', 'JUMPNC'), '110');
t('JUMPN', J('LOADI -1', 'JUMPN') + J('LOADI 1', 'JUMPN'), '10');
t('JUMPNN', J('LOADI 1', 'JUMPNN') + J('LOADI -1', 'JUMPNN'), '10');
t('JUMPV', J('LOADI 100\nADDI 28', 'JUMPV') + J('LOADI 100\nADDI 27', 'JUMPV'), '10');
t('JUMPNV', J('LOADI 100\nADDI 27', 'JUMPNV') + J('LOADI 100\nADDI 28', 'JUMPNV'), '10');
t('JUMPLT: signed less than', J('LOADI -5\nCMPI 20', 'JUMPLT') + J('LOADI 20\nCMPI -5', 'JUMPLT') + J('LOADI 7\nCMPI 7', 'JUMPLT'), '100');
t('JUMPLT where the subtraction overflows', J('LOADI -100\nCMPI 100', 'JUMPLT') + J('LOADI 100\nCMPI -100', 'JUMPLT'), '10');
t('JUMPGE', J('LOADI 20\nCMPI -5', 'JUMPGE') + J('LOADI 7\nCMPI 7', 'JUMPGE') + J('LOADI -5\nCMPI 20', 'JUMPGE'), '110');
t('JUMPC and JUMPLT disagree about 200 and 100', J('LOADI 200\nCMPI 100', 'JUMPC') + J('LOADI 200\nCMPI 100', 'JUMPLT'), '01');
t('a jump changes no flags', flags('LOADI 3\nCMPI 5\nJUMPC a\na: JUMPNZ b\nb: HALT'), 'A=3 B=0 Z0 N1 C1 V0');
t('listing of the jumps', out('JUMPNZ e\nJUMPNC e\nJUMPN e\nJUMPNN e\nJUMPV e\nJUMPNV e\nJUMPLT e\nJUMPGE e\ne: HALT', 'listing').split('\n').slice(1, 9).map(l => l.slice(9, 11)).join(), '64,65,66,67,68,69,70,71');
t('count up with CMP and JUMPNZ', prints('LOADI 0\nloop: ADDI 1\nOUT\nCMP n\nJUMPNZ loop\nHALT\nn: DATA 4'), '1 2 3 4');
const GCD = 'LOAD y\nJUMPZ yzero\nSTORE B\nLOAD x\nJUMPZ xzero\nloop: CMP B\nJUMPZ done\nJUMPNC big\nSWAP\nbig: SUB B\nJUMP loop\nxzero: LOAD B\ndone: OUT\nHALT\nyzero: LOAD x\nOUT\nHALT\nx: DATA 18\ny: DATA 48';
t('greatest common divisor', [[18, 48], [48, 18], [17, 5], [100, 75], [0, 12], [12, 0], [0, 0], [255, 85]].map(p => run(GCD, '', { data: { x: p[0], y: p[1] } }).printed.join()).join(' '), '6 6 1 25 12 12 0 85');

/* ── Level 1's JUMPZ is the same jump ── */
t('JUMPZ straight after LOAD still tests A', prints('LOAD z\nJUMPZ yes\nHALT\nyes: LOAD x\nOUT\nHALT\nz: DATA 0\nx: DATA 1'), '1');
t('JUMPZ at the very start is taken, as it always was', prints('JUMPZ yes\nLOAD x\nOUT\nyes: HALT\nx: DATA 1'), '');
t('a Level 1 program is traced with C alone', out('LOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5', 'trace'), /step  instruction  PC  A   C  out\n1     LOAD x       2   7   0\n2     ADD y        4   12  0\n3     OUT          6   12  0  12\n4     HALT         8   12  0$/);
t('a Level 1 program is stepped through with PC, A and C', run('LOAD x\nHALT\nx: DATA 7', '', { trace: true }).steps[1].vars.map(v => v.join('=')).join(' '), 'PC=2 A=7 C=0 x=7');
t('a Level 1 program still stops at a byte that is not one of its nine', E('LOAD v\nSTORE 6\nLOAD v\nOUT\nHALT\nv: DATA 17'), /^Running, line 4: The byte at address 6 is 17, which isn’t an instruction/);
t('in a program for the bigger CPU, a stored opcode runs', prints('LOADI 17\nSTORE 6\nLOADI 0\nLOADI 0\nOUT\nHALT'), '0');
t('the bigger CPU still stops at a byte that means nothing', E('LOADI 13\nSTORE 6\nLOADI 0\nLOADI 0\nOUT\nHALT'), /^Running, line 4: The byte at address 6 is 13, which isn’t an instruction/);

/* ── numbers below zero in memory, and `signed` ── */
t('DATA -5 is stored as 251', prints('LOAD x\nOUT\nHALT\nx: DATA -5'), '251');
t('signed prints it as -5', prints('LOAD x\nOUT\nHALT\nx: DATA -5', 'signed'), '-5');
t('signed on a line of the program', out('signed\nLOAD zero\nSUB x\nOUT\nHALT\nzero: DATA 0\nx: DATA 5'), '-5\n\nAt the end, in memory:\nzero  0\nx     5');
t('the same program, unsigned', out('LOAD zero\nSUB x\nOUT\nHALT\nzero: DATA 0\nx: DATA 5'), '251\n\nAt the end, in memory:\nzero  0\nx     5');
t('signed cells at the end', out('HALT\nx: DATA 200\ny: DATA -3\nz: DATA 127', 'signed'), 'At the end, in memory:\nx  -56\ny  -3\nz  127');
t('what is judged stays the byte', run('LOAD x\nOUT\nHALT\nx: DATA -5', 'signed').out[0], 251);
t('adding signed numbers', prints('LOAD x\nADD y\nOUT\nHALT\nx: DATA 5\ny: DATA -3', 'signed'), '2');
t('DATA -128 and DATA 255', prints('LOAD a\nOUT\nLOAD b\nOUT\nHALT\na: DATA -128\nb: DATA 255', 'signed'), '-128 -1');
t('signed takes a line to itself', E('signed x\nHALT'), /^Program, line 1: signed goes on a line of its own/);
t('JUMPV in a program of Level 1 instructions', prints('LOAD x\nADD y\nJUMPV over\nOUT\nover: HALT\nx: DATA 100\ny: DATA 27', 'signed') + '|' + prints('LOAD x\nADD y\nJUMPV over\nOUT\nover: HALT\nx: DATA 100\ny: DATA 28', 'signed'), '127|');

/* ── the bigger CPU's trace, and stepping through it ── */
t('trace with four flags', out('LOAD x\nADD y\nOUT\nHALT\nx: DATA 100\ny: DATA 100', 'signed\ntrace'), /The registers after each step:\nstep instruction PC  A    ZNCV out\n1    LOAD x      2   100  0000\n2    ADD y       4   -56  0101\n3    OUT         6   -56  0101 -56\n4    HALT        8   -56  0101$/);
t('trace has a B column when B is used', out('LOADI 20\nSTORE B\nLOADI 3\nADD B\nOUT\nHALT', 'trace'), /step instruction PC  A   B   ZNCV out\n1    LOADI 20    2   20  0   0000\n2    STORE B     4   20  20  0000\n3    LOADI 3     6   3   20  0000\n4    ADD B       8   23  20  0000\n5    OUT         10  23  20  0000 23\n6    HALT        12  23  20  0000$/);
t('trace has no B column otherwise', out('LOADI 200\nCMPI 100\nHALT', 'trace'), /step instruction PC  A   ZNCV out\n1    LOADI 200   2   200 0100\n2    CMPI 100    4   200 0001\n3    HALT        6   200 0001$/);
t('the widest trace line fits a phone', Math.max(...out('LOADI 4\nSTORE B\nLOADI 0\nloop: ADD x\nDEC B\nJUMPNZ loop\nOUT\nHALT\nx: DATA -6', 'signed\ntrace').split('\n').map(l => l.length)) <= 40, true);
const W = run('LOADI 3\nSTORE B\nDEC B\nHALT\nx: DATA -2', 'signed', { trace: true });
t('steps: every register and flag, before the first instruction', W.steps[0].vars.map(v => v.join('=')).join(' '), 'PC=0 A=0 B=0 Z=1 N=0 C=0 V=0 x=-2');
t('steps: after DEC B', W.steps[3].vars.map(v => v.join('=')).join(' '), 'PC=6 A=3 B=2 Z=0 N=0 C=0 V=0 x=-2');
t('steps: no B unless it is used', run('LOADI 3\nHALT', '', { trace: true }).steps[1].vars.map(v => v[0]).join(''), 'PCAZNCV');
t('steps: signed numbers', run('LOADI -3\nOUT\nHALT', 'signed', { trace: true }).steps[1].vars[1].join('='), 'A=-3');
t('steps: what was printed so far, signed', (r => r.screen.slice(0, r.steps[r.steps.length - 1].out))(run('LOADI -3\nOUT\nHALT\nx: DATA 1', 'signed', { trace: true })), '-3\n');
t('the bigger CPU can be stepped to the end', (r => r.steps[r.steps.length - 1].end && !r.steps[r.steps.length - 1].err)(run(GCD, '', { trace: true })), true);
t('isProgram, with signed as the setup', CW.isProgram('LOAD x\nHALT\nx: DATA 1', 'signed') && !CW.isProgram('b1 = 1\nb0 = 0', 'signed\noutputs b1 b0'), true);

/* ── mistakes ── */
t('an immediate too big', E('LOADI 300\nHALT'), /^Program, line 1: 300 is too big for one byte\.\nThe number in an instruction is one byte: 0 to 255, or -128 to 127 read as a signed number\./);
t('an immediate too far below zero', E('ADDI -200\nHALT'), /^Program, line 1: -200 is too far below 0 for one byte/);
t('DATA too far below zero', E('HALT\nx: DATA -129'), /^Program, line 2: -129 is too far below 0 for one byte\.\nRead as a signed number, a byte goes from -128 to 127\./);
t('DATA too big is as it was', E('HALT\nx: DATA 300'), /^Program, line 2: 300 is too big for one byte\.\nEach memory cell holds one byte: a number from 0 to 255\./);
t('an immediate with nothing after it', E('LOADI\nHALT'), /^Program, line 1: LOADI needs a number after it\.\nThe number itself goes in the instruction, such as `LOADI 5`\./);
t('an immediate with too much after it', E('ADDI 1 2\nHALT'), /ADDI takes one number, and this has 2/);
t('an immediate given the register', E('LOADI B\nHALT'), /^Program, line 1: LOADI takes a number, and B is a register\.\nTo use what’s in B, write `LOAD B`\./);
t('an immediate given an unknown label', E('LOADI lots\nHALT'), /There’s no label called lots/);
t('INC needs a register', E('INC\nHALT'), /^Program, line 1: INC needs a register after it\.\n`INC B` adds 1 to register B\./);
t('INC A', E('INC A\nHALT'), /^Program, line 1: INC works on register B, and this has A\.\n`INC B` adds 1 to B\. For A, use `ADDI 1`\./);
t('DEC of a cell', E('DEC n\nHALT\nn: DATA 3'), /DEC works on register B, and this has n\.\n`DEC B` takes 1 from B\. For A, use `SUBI 1`\./);
t('SWAP takes nothing', E('SWAP B\nHALT'), /^Program, line 1: SWAP takes nothing after it\.\n`SWAP` swaps what’s in A and B, on its own\./);
t('a jump to the register', E('LOADI 1\nJUMP B\nHALT'), /^Program, line 2: A jump goes to a label or an address, and B is a register/);
t('a newer jump with no label', E('JUMPNZ\nHALT'), /JUMPNZ needs an address after it\.\nGive the label to jump to, such as `JUMPNZ loop`\./);
t('CMP with nothing after it', E('CMP\nHALT'), /CMP needs an address after it\.\nGive a label, an address or `B`, such as `CMP x`\./);
t('A after an instruction', E('LOADI 1\nADD A\nHALT'), /^Program, line 2: ADD already works on A, so A can’t come after it\.\nName a cell, or register `B`\./);
t('a small b, in a program for the bigger CPU', E('LOADI 1\nSTORE b\nHALT'), /^Program, line 2: There’s no label called b\.\nIf you mean the register, it’s a capital `B`\./);
t('a small b, in a Level 1 program, as it was', E('LOAD x\nSTORE b\nHALT\nx: DATA 1'), /^Program, line 2: There’s no label called b\.\nPut `b:` at the start of the line it names/);
t('a mistyped instruction, in a program for the bigger CPU', E('LOADI 1\nCMPP 2\nHALT'), /^Program, line 2: CMPP isn’t an instruction\.\nDid you mean `CMP`\? Each line starts with an instruction, such as `LOADI 5`, or with a label and a colon\./);
t('a newer instruction one letter out, on its own', E('LOADII 1\nHALT'), /LOADII isn’t an instruction\.\nDid you mean `LOADI`\?/);
t('a Level 1 mistake gets Level 1’s answer', E('LOD x\nHALT'), /^Program, line 1: LOD isn’t an instruction\.\nDid you mean `LOAD`\? The instructions are `LOAD`, `STORE`, `ADD`, `SUB`, `JUMP`, `JUMPZ`, `JUMPC`, `OUT` and `HALT`\. `DATA` puts a number in memory\.$/);
t('a gate’s name in a Level 1 program is not offered a newer instruction', E('NOR x\nHALT\nx: DATA 1'), /^Program, line 1: NOR isn’t an instruction\.\nThe instructions are `LOAD`/);
t('a loop on the bigger CPU that never ends', E('LOADI 1\nloop: CMPI 0\nJUMPNZ loop\nHALT'), /^Running: The program was still going after 5,000 instructions/);
t('friendly names for the new mistakes', CW.friendly(E('LOADI 300')).name + ' | ' + CW.friendly(E('inputs a b\nshow 111\nc = AND a b')).name, 'The program can’t run | The circuit can’t run');

/* ── judging programs for the bigger CPU ── */
const TEMP = { setup: 'signed', cells: [], alt: [{ temp: -20, rise: 30 }, { temp: 100, rise: 27 }, { temp: -100, rise: 27 }, { temp: 60, rise: 90 }],
  sol: 'LOAD temp\nADD rise\nJUMPV over\nOUT\nHALT\nover: LOAD top\nOUT\nHALT\ntemp: DATA 100\nrise: DATA 50\ntop: DATA 127' };
t('signed task: right, another way round', ok(TEMP, 'LOAD rise\nADD temp\nJUMPNV fine\nLOAD top\nfine: OUT\nHALT\ntemp: DATA 100\nrise: DATA 50\ntop: DATA 127'), true);
t('signed task: JUMPC is caught with numbers below zero', msg(TEMP, TEMP.sol.replace('JUMPV', 'JUMPC')), 'It should print 127, and yours printed -106.');
t('signed task: the message reads the numbers as signed', msg(TEMP, 'LOAD temp\nADD rise\nJUMPV over\nJUMPC over\nOUT\nHALT\nover: LOAD top\nOUT\nHALT\ntemp: DATA 100\nrise: DATA 50\ntop: DATA 127'), /^It works for these numbers, but not for others\. With temp = -20 and rise = 30, it should print 10, and yours prints 127\./);
t('signed task: the goal is signed too', CW.goal({ setup: 'signed', sol: 'LOAD x\nOUT\nHALT\nx: DATA -5' }), '-5\n\nAt the end, in memory:\nx  -5');
const SWAPB = { cells: ['x', 'y'], alt: [{ x: 5, y: 1 }], must: [[/\bB\b/, 'Keep one of the numbers in register B.']], sol: 'LOAD x\nSTORE B\nLOAD y\nSTORE x\nLOAD B\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8' };
t('swap through B: with SWAP', ok(SWAPB, 'LOAD x\nSTORE B\nLOAD y\nSTORE x\nSWAP\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8'), true);
t('swap through B: a spare cell is asked to use B', msg(SWAPB, 'LOAD x\nSTORE t\nLOAD y\nSTORE x\nLOAD t\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8\nt: DATA 0'), 'Keep one of the numbers in register B.');
t('a signed cell in a message', msg({ setup: 'signed', alt: [{ x: 3 }], sol: 'LOAD z\nSUB x\nSTORE y\nHALT\nz: DATA 0\nx: DATA 5\ny: DATA 0' }, 'LOAD x\nSTORE y\nHALT\nz: DATA 0\nx: DATA 5\ny: DATA 0'), 'At the end, `y` should hold -5, and yours holds 5.');
t('other numbers can be below zero', msg({ setup: 'signed', cells: [], alt: [{ x: -100, y: 100 }], sol: 'LOAD x\nCMP y\nJUMPLT d\nLOAD y\nd: OUT\nHALT\nx: DATA -5\ny: DATA 20' }, 'LOAD x\nCMP y\nJUMPN d\nLOAD y\nd: OUT\nHALT\nx: DATA -5\ny: DATA 20'), /With x = -100 and y = 100, it should print -100, and yours prints 100/);
t('a probe gives back what was printed, signed or not', CW.probe('LOAD n\nSUBI 9\nOUT\nHALT\nn: DATA 0', 'signed', 'n=4') + ' ' + CW.probe('LOAD n\nSUBI 9\nOUT\nHALT\nn: DATA 0', '', 'n=4'), '-5 251');

/* ── what the app asks for ── */
t('the editor’s words include the new ones, after the old', (w => w.indexOf('LOAD ') < w.indexOf('LOADI ') && w.indexOf('JUMPC ') < w.indexOf('JUMPNC ') && w.indexOf('show ') > 0 && w.indexOf('signed') > 0)(CW.words()), true);
t('the nine opcodes of Level 1 are unchanged', JSON.stringify(CW.OPS), '{"HALT":0,"LOAD":1,"STORE":2,"ADD":3,"SUB":4,"JUMP":5,"JUMPZ":6,"JUMPC":7,"OUT":8}');
t('an immediate is its cell instruction with 16 added', ['LOAD', 'ADD', 'SUB', 'AND', 'OR', 'XOR', 'CMP'].every(k => CW.INS[k + 'I'].code === CW.INS[k].code + 16), true);

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
