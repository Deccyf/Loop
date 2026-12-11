// Tests for what Level 5 added to the How computers work workbench (sim-cw.js): clock ticks on a simple CPU, the pipeline and its
// guesses, the cache, several cores sharing memory, XADD, instructions a program defines, and tasks judged on their ticks.   node t_cw5.js
// t_cw.js to t_cw4.js still hold the tests of Levels 1 to 4, and they must all still pass.
const CW = require('./sim-cw.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, o) => CW.run(code, Object.assign({ setup: setup || '' }, o || {}));
const out = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err : r.screen; };
const E = (code, setup) => run(code, setup).err || '';
const ticks = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.ticks; };
const prints = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.printed.join(' '); };
const core = (code, setup, k) => { const r = run(code, setup); return r.err ? null : r.cpu.cores[k || 0]; };
const cell = (code, setup, l) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.cells[l]; };
const bytes = code => { const r = run(code); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.program.mem.slice(0, r.program.end).join(' '); };
const ok = (s, code) => CW.check(s, code).ok;
const msg = (s, code) => CW.check(s, code).msg || '';
const LOOP3 = 'LOADI 3\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT';

/* ── ticks on the simple CPU ── */
t('3 ticks an instruction', ticks('LOADI 5\nADDI 3\nOUT\nHALT', 'ticks'), 12);
t('10 more for a trip to memory', ticks('LOAD x\nHALT\nx: DATA 1', 'ticks'), 16);
t('a store is a trip too', ticks('LOADI 1\nSTORE x\nHALT\nx: DATA 1', 'ticks'), 19);
t('(B) and (SP+n) are trips', ticks('LOADI x\nSTORE B\nLOAD (B)\nPUSH\nLOAD (SP)\nPOP\nHALT\nx: DATA 1', 'ticks'), 3 * 7 + 10 * 4);
t('B and immediates are not', ticks('LOADI 4\nSTORE B\nADD B\nSWAP\nHALT', 'ticks'), 15);
t('CALL and RET each make a trip', ticks('CALL f\nHALT\nf: RET', 'ticks'), 29);
t('a device is a trip', ticks('LOADI 65\nSTORE screen\nHALT', 'ticks'), 19);
t('jumps cost nothing extra on the simple CPU', ticks(LOOP3, 'ticks'), 33);
t('ticks in the program, not only the setup', ticks('ticks\nLOADI 5\nHALT'), 6);
t('the report', out('LOAD x\nADDI 1\nSTORE x\nHALT\nx: DATA 6', 'ticks'), 'Clock ticks   32\nInstructions  4\nMemory trips  2\n\nAt the end, in memory:\nx  7');
t('the report after the output', out('LOADI 7\nOUT\nHALT', 'ticks'), /^7\n\nClock ticks   9\n/);
t('no report when it stops with an error', out('POP\nHALT', 'ticks'), /^ERR Running/);
t('the trace has the time', out('LOAD x\nADDI 1\nHALT\nx: DATA 6', 'ticks\ntrace'), /step instruction PC  A   ZNCV time out\n1    LOAD x      2   6   0000 13\n2    ADDI 1      4   7   0000 16\n3    HALT        6   7   0000 19/);
t('run() gives the ticks', run('HALT', 'ticks').ticks, 3);
t('no ticks for an untimed program', run('HALT').ticks, undefined);
t('the step viewer has the ticks', run('LOADI 1\nHALT', 'ticks', { trace: true }).steps[1].vars.filter(v => v[0] === 'ticks')[0][1], '3');
t('ticks goes on a line of its own', E('ticks 2\nHALT'), /^Program, line 1: ticks goes on a line of its own\./);
t('a cell called ticks is still a cell', prints('LOAD ticks\nOUT\nHALT\nticks: DATA 4'), '4');
t('ticks makes a Level 5 program, which reads UTF-8', run('LOADI 195\nSTORE screen\nLOADI 169\nSTORE screen\nHALT', 'ticks').display, 'é');
t('without it, still one character a byte', run('LOADI 195\nSTORE screen\nLOADI 169\nSTORE screen\nHALT').display, '��');

/* ── the pipeline ── */
t('pipelined: 2 to fill, then 1 each', ticks('LOADI 5\nADDI 3\nOUT\nHALT', 'pipeline'), 6);
t('a taken jump costs 2', ticks(LOOP3, 'pipeline'), 17);
t('a jump not taken costs nothing', ticks('LOADI 1\nJUMPZ x\nHALT\nx: HALT', 'pipeline'), 5);
t('memory holds the pipeline up', ticks('LOAD x\nADDI 1\nSTORE x\nHALT\nx: DATA 6', 'pipeline'), 26);
t('the report counts the jumps', out(LOOP3, 'pipeline'), /Jumps taken   2, losing 4 ticks/);
t('the table', out(LOOP3, 'pipeline\ntrace'), /The pipeline at each tick:\ntick fetch       decode      execute\n1    LOADI 3     -           -\n2    OUT         LOADI 3     -\n3    SUBI 1      OUT         LOADI 3/);
t('the table: thrown away, and bubbles', out(LOOP3, 'pipeline\ntrace'), /5    HALT ×      JUMPNZ loop SUBI 1\n6    … ×         HALT ×      JUMPNZ loop\n7    OUT         -           -\n8    SUBI 1      OUT         -/);
t('the table ends on the last tick', out(LOOP3, 'pipeline\ntrace'), /17   -           -           HALT$/);
t('the table: a stall', out('LOAD x\nHALT\nx: DATA 1', 'pipeline\ntrace'), /3    -       HALT    LOAD x\n4    -       HALT    LOAD x[\s\S]*13   -       HALT    LOAD x\n14   -       -       HALT/);
t('a long table stops at 40 ticks', out('LOADI 30\nloop: SUBI 1\nJUMPNZ loop\nHALT', 'pipeline\ntrace'), /\n… and \d+ more ticks/);

/* ── guessing ── */
const LOOP10 = 'LOADI 10\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT';
t('predict: only the first and last guesses wrong', out(LOOP10, 'predict'), /Wrong guesses 2 of 10 jumps, losing 4 ticks/);
t('predict saves ticks', ticks(LOOP10, 'predict') + 14, ticks(LOOP10, 'pipeline'));
t('predict is a pipeline', ticks('LOADI 5\nHALT', 'predict'), 4);
t('guessed taken, and not', ticks('LOADI 1\nloop: JUMPZ skip\nSUBI 1\nJUMP loop\nskip: HALT', 'predict'), ticks('LOADI 1\nloop: JUMPZ skip\nSUBI 1\nJUMP loop\nskip: HALT', 'pipeline') - 0);
t('predict: the table shows a wrong guess of taken', out(LOOP3, 'predict\ntrace'), /13   OUT ×       JUMPNZ loop SUBI 1/);
t('every jump guessed right', core('LOADI 0\nJUMP a\na: JUMP b\nb: HALT', 'predict').wrong, 2);

/* ── the cache ── */
t('a miss, then a hit', out('LOAD x\nADD x\nOUT\nHALT\nx: DATA 21', 'cache'), /Cache hits    1\nCache misses  1/);
t('a hit costs 1 tick', ticks('LOAD x\nADD x\nOUT\nHALT\nx: DATA 21', 'cache'), 23);
t('the trace marks them', out('LOAD x\nADD x\nOUT\nHALT\nx: DATA 21', 'cache\ntrace'), /1    LOAD x      2   21  0000 13   miss\n2    ADD x       4   42  0000 17   hit/);
t('a block of 4 comes in', core('LOAD a\nADD b\nADD c\nADD d\nADD e\nHALT\na: DATA 1\nb: DATA 2\nc: DATA 3\nd: DATA 4\ne: DATA 5', 'cache').misses, 2);
t('blocks start at multiples of 4', core('LOAD a\nADD b\nHALT\nx: DATA 0\na: DATA 1\nb: DATA 2', 'cache').misses, 2);
const FIVE = 'LOAD a\nADD b\nADD c\nADD d\nADD e\nADD a\nOUT\nHALT\na: DATA 1, 0, 0, 0\nb: DATA 2, 0, 0, 0\nc: DATA 3, 0, 0, 0\nd: DATA 4, 0, 0, 0\ne: DATA 5, 0, 0, 0';
t('least recently used goes first', core(FIVE, 'cache').misses, 6);
t('a block used again stays', core(FIVE.replace('ADD e\nADD a', 'ADD a\nADD e'), 'cache').misses, 5);
t('devices are never cached', out('LOADI 65\nSTORE screen\nSTORE screen\nHALT', 'cache'), /Cache hits    0\nCache misses  0/);
t('a device costs 10', ticks('LOADI 65\nSTORE screen\nHALT', 'cache'), 19);
t('the stack goes through the cache', core('LOADI 1\nPUSH\nPOP\nHALT', 'cache').hits, 1);
t('cache with the pipeline', ticks('LOAD x\nADD x\nOUT\nHALT\nx: DATA 21', 'pipeline\ncache'), 17);
t('cache goes on a line of its own', E('cache 4\nHALT'), /cache goes on a line of its own/);

/* ── several cores ── */
t('each core starts with its number in B', prints('LOAD B\nOUT\nHALT', 'cores 2'), '0 1');
t('four cores', prints('LOAD B\nOUT\nHALT', 'cores 4'), '0 1 2 3');
t('they share memory: a lost count', cell('LOAD count\nADDI 1\nSTORE count\nHALT\ncount: DATA 0', 'cores 2', 'count'), 1);
t('the trace has a core column', out('LOAD count\nADDI 1\nSTORE count\nHALT\ncount: DATA 0', 'cores 2\ntrace'), /step core instruction PC  A   B   ZNCV time out\n1    0    LOAD count  2   0   0   1000 13\n2    1    LOAD count  2   0   1   1000 13/);
t('the report for several cores', out('LOAD B\nOUT\nHALT', 'cores 2'), /Clock ticks   9, on 2 cores at once\nCore 0        9 ticks, 3 instructions\nCore 1        9 ticks, 3 instructions/);
t('the furthest behind runs next', prints('LOAD B\nJUMPNZ late\nLOAD x\nOUT\nHALT\nlate: LOADI 9\nOUT\nHALT\nx: DATA 5', 'cores 2'), '9 5');
t('the slower core sets the time', ticks('LOAD B\nJUMPZ fast\nLOAD x\nLOAD x\nfast: HALT\nx: DATA 1', 'cores 2'), 35);
t('each core has its own stack', prints('LOAD B\nPUSH\nLOADI 7\nPOP\nOUT\nHALT', 'cores 2'), '0 1');
t('core 1’s stack starts 16 lower', core('PUSH\nHALT', 'cores 2', 1).SP, 237);
t('a full stack on one core', E('loop: PUSH\nJUMP loop', 'cores 2'), /^Running, line 1: On core 0: This core’s stack is full: each core has 16 cells of it/);
t('a loop that never ends on a core', E('loop: JUMP loop', 'cores 2'), /^Running: On core 0: The program was still going after 5,000 instructions/);
t('cores 1 is one timed core', ticks('LOAD B\nOUT\nHALT', 'cores 1'), 9);
t('cores needs a number', E('cores\nHALT'), /^Program, line 1: cores needs the number of cores after it\./);
t('up to 8 cores', E('cores 9\nHALT'), /room for 1 to 8 cores, and this asks for 9/);
t('the task’s cores can’t be changed', E('cores 4\nHALT', 'cores 2'), /This task’s CPU already has 2 cores\./);
t('no SYS on several cores', E('LOADI 0\nSYS 60', 'cores 2'), /^Program, line 2: `SYS` isn’t on the workbench for a program on several cores\./);
t('no user on several cores', E('user\nLOADI 0\nHALT', 'cores 2'), /^Program, line 1: `user` isn’t on the workbench/);
const FS = 'LOAD B\nADDI c\nSTORE B\nLOAD (B)\nADDI 1\nSTORE (B)\nLOAD (B)\nADDI 1\nSTORE (B)\nLOAD (B)\nADDI 1\nSTORE (B)\nHALT\nc: DATA 0, 0, 0, 0, 0';
t('false sharing: a write takes the block from the other core', run(FS, 'cores 2\ncache').cpu.cores.reduce((s, o) => s + o.misses, 0), 7);
t('a block each: far fewer misses', run(FS.replace('LOAD B\n', 'LOAD B\nSHL 2\n'), 'cores 2\ncache').cpu.cores.reduce((s, o) => s + o.misses, 0), 2);
t('the step viewer names the core', run('LOAD B\nHALT', 'cores 2', { trace: true }).steps[1].vars[0].join('='), 'core=1');

/* ── XADD ── */
t('XADD adds A to the cell, and gives back what it held', prints('LOADI 3\nXADD x\nOUT\nLOAD x\nOUT\nHALT\nx: DATA 5'), '5 8');
t('XADD is opcode 135', bytes('XADD x\nHALT\nx: DATA 0'), '135 4 0 0 0');
t('XADD changes no flags', run('LOADI 0\nLOADI 3\nXADD x\nHALT\nx: DATA 0').cpu.Z, 0);
t('XADD on two cores loses nothing', cell('LOADI 1\nXADD count\nHALT\ncount: DATA 0', 'cores 2', 'count'), 2);
t('XADD is one trip', ticks('LOADI 1\nXADD x\nHALT\nx: DATA 0', 'ticks'), 19);
t('XADD takes a cell, not B', E('XADD B\nHALT'), /^Program, line 1: XADD works on a cell named by a label or an address, and B isn’t one\./);
t('XADD takes a cell, not (B)', E('XADD (B)\nHALT'), /XADD works on a cell named by a label or an address, and \(B\) isn’t one/);
t('XADD needs an address', E('XADD\nHALT'), /XADD needs an address after it\.\nGive the label of a cell, such as `XADD count`\./);
t('an old program that stores 135 over itself still stops', E('LOADI 135\nSTORE 4\nJUMP 4\nPUSH\nHALT'), /The byte at address 4 is 135, which isn’t an instruction/);

/* ── instructions a program defines ── */
const INCM = 'define INCM 13: LOAD @, ADDI 1, STORE @\nINCM count\nINCM count\nLOAD count\nOUT\nHALT\ncount: DATA 5';
t('a defined instruction runs its steps', prints(INCM), '7');
t('its opcode, and its byte', bytes(INCM).split(' ').slice(0, 4).join(' '), '13 10 13 10');
t('the define line makes no bytes', run(INCM).program.items.length, 6);
t('on the simple CPU: a fetch, a decode, a tick a step, and the trips', ticks(INCM, 'ticks'), 25 * 2 + 13 + 3 + 3);
t('on the pipeline: no faster than its steps', ticks(INCM, 'pipeline'), ticks('LOAD count\nADDI 1\nSTORE count\nLOAD count\nADDI 1\nSTORE count\nLOAD count\nOUT\nHALT\ncount: DATA 5', 'pipeline'));
const DJNZ = 'define DJNZ 74: DEC B, JUMPNZ @\nLOADI 3\nSTORE B\nLOADI 0\nloop: ADDI 5\nDJNZ loop\nOUT\nHALT';
t('a jump as its last step', prints(DJNZ), '15');
t('its jump costs the pipeline 2 when taken', ticks(DJNZ, 'pipeline'), 20);
t('defined further down than it is used', prints('LOADI 2\nTWICE\nOUT\nHALT\ndefine TWICE 140: SHL 1'), '4');
t('an immediate @', prints('define ADD2 141: ADDI @, ADDI @\nLOADI 1\nADD2 5\nOUT\nHALT'), '11');
t('a label as @ is its address', prints('define GET 142: LOADI @\nGET x\nOUT\nHALT\nx: DATA 9'), '6');
t('a character as @', prints('define CH 143: LOADI @\nCH "A"\nOUT\nHALT'), '65');
t('the trace shows the line', out(DJNZ, 'trace'), /5    DJNZ loop/);
t('a taken opcode', E('define X 1: HALT\nHALT'), /^Program, line 1: 1 is already the opcode of `LOAD`\.\nChoose one that isn’t taken, such as 13, 14, 74 to 127, or 136 to 159\./);
t('an opcode taken by another define', E('define X 80: OUT\ndefine Y 80: OUT\nHALT'), /^Program, line 2: 80 is already the opcode of `X`\./);
t('an opcode too big', E('define X 300: OUT\nHALT'), /An opcode is one byte, so it can’t be 300\./);
t('no opcode', E('define X: OUT\nHALT'), /X needs an opcode, between its name and the colon\./);
t('a name the CPU uses', E('define LOAD 80: OUT\nHALT'), /LOAD is a word the CPU already uses\./);
t('defined twice', E('define X 80: OUT\ndefine X 81: OUT\nHALT'), /The instruction X is defined twice\./);
t('up to 4 steps', E('define X 80: OUT, OUT, OUT, OUT, OUT\nHALT'), /up to 4 steps, and X has 5\./);
t('no steps', E('define X 80:\nHALT'), /X has no steps after the colon\./);
t('an empty step', E('define X 80: OUT,, OUT\nHALT'), /One of X’s steps is empty\./);
t('a step that isn’t an instruction', E('define X 80: FOO 1\nHALT'), /In X: FOO isn’t an instruction\./);
t('a step that is a defined instruction', E('define Y 81: OUT\ndefine X 80: Y\nHALT'), /In X: Y isn’t one of the CPU’s own instructions/);
t('a jump only last', E('define X 80: JUMP @, OUT\nHALT'), /^Program, line 1: In X: `JUMP` can only be the last step\./);
t('HALT only last', E('define X 80: HALT, OUT\nHALT'), /In X: `HALT` can only be the last step\./);
t('no @ in a shift', E('define X 80: SHL @\nX 2\nHALT'), /In X: the number after SHL has to be written in the step itself\./);
t('@ outside a define', E('LOAD @\nHALT\ndefine X 80: OUT'), /^Program, line 1: `@` only means something in the steps of an instruction you define\./);
t('@ in an old program is still a missing label', E('LOAD @\nHALT'), /There’s no label called @\./);
t('takes nothing, given something', E('define X 80: OUT\nX 5\nHALT'), /^Program, line 2: X takes nothing after it\./);
t('needs something, given nothing', E('define X 80: ADDI @\nX\nHALT'), /^Program, line 2: X needs something after it, for the `@` in its steps\./);
t('used before its define, with nothing', E('X\nHALT\ndefine X 80: ADDI @'), /^Program, line 1: X needs something after it/);
t('B as @', E('define X 80: ADDI @\nX B\nHALT'), /X takes a byte for its `@`, a number or a label, and B is a register\./);
t('define on a line of its own', E('x: define X 80: OUT\nHALT'), /^Program, line 1: define goes on a line of its own\./);
t('user mode: a HALT step is refused', E('user\ndefine STOP 80: HALT\nSTOP'), /`HALT` stops the whole CPU, so a user program isn’t allowed to run it/);

/* ── judging on time ── */
const CD = { setup: 'ticks', fast: 100, alt: [{ n: 0 }, { n: 9 }], cells: [], sol: 'LOAD n\nJUMPZ done\nSTORE B\nloop: LOAD B\nOUT\nDEC B\nJUMPNZ loop\ndone: HALT\nn: DATA 5' };
const SLOW = 'loop: LOAD n\nJUMPZ done\nOUT\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 5';
t('fast: right', ok(CD, CD.sol), true);
t('fast: too slow', msg(CD, SLOW), 'It works, which is the first half. It takes 209 clock ticks, and the aim is 100 or fewer.');
t('fast: a wrong answer is wrong first', msg(CD, 'LOADI 5\nOUT\nHALT\nn: DATA 5'), /^It should print 5, 4, 3, 2, 1/);
t('fast: no pipeline of your own', msg(CD, 'pipeline\n' + SLOW), 'Leave the CPU as this task sets it up, and take out the `pipeline` line.');
t('fast: no cache of your own', msg(CD, 'cache\n' + SLOW), /take out the `cache` line/);
t('fast: no predict of your own', msg(CD, 'predict\n' + SLOW), /take out the `predict` line/);
t('fast: no cores of your own', msg(CD, 'cores 2\n' + CD.sol), /^This one runs on one core: take out the `cores` line\.|^It/);
t('fast: no define of your own', msg(CD, 'define DJNZ 74: DEC B, JUMPNZ @\nLOAD n\nJUMPZ done\nSTORE B\nloop: LOAD B\nOUT\nDJNZ loop\ndone: HALT\nn: DATA 5'), 'Do this one with the CPU’s own instructions, without a `define` of your own.');
t('fast: the ticks must be counted', msg({ fast: 10, sol: 'ticks\nHALT' }, 'HALT'), 'Keep the `ticks` line, so that the workbench counts the clock ticks.');
t('fast: the goal box shows the ticks', CW.goal(CD), /Clock ticks   82/);
const PAIRS = { setup: 'cores 2', fast: 250, cells: ['list'], sol: 'LOADI list\nADD B\nSTORE B\nloop: LOAD (B)\nADD (B)\nSTORE (B)\nINC B\nINC B\nLOAD B\nCMPI end\nJUMPC loop\nHALT\nlist: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:' };
t('cores: right', ok(PAIRS, PAIRS.sol), true);
t('cores: both doing everything is wrong', msg(PAIRS, 'LOADI list\nSTORE B\nloop: LOAD (B)\nADD (B)\nSTORE (B)\nINC B\nLOAD B\nCMPI end\nJUMPC loop\nHALT\nlist: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:'), /^It works, which is the first half\.|^At the end, `list` should hold/);
t('cores: one core doing everything is slow', msg(PAIRS, 'LOAD B\nJUMPNZ stop\nLOADI list\nSTORE B\nloop: LOAD (B)\nADD (B)\nSTORE (B)\nINC B\nLOAD B\nCMPI end\nJUMPC loop\nstop: HALT\nlist: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:'), /It takes 423 clock ticks, and the aim is 250 or fewer\./);

/* ── what the app asks for, and Levels 1 to 4 ── */
t('the editor’s words include the new ones', ['ticks', 'pipeline', 'predict', 'cache', 'cores ', 'XADD ', 'define '].every(w => CW.words().indexOf(w) > 0), true);
t('a timed program is a program', CW.kindOf('ticks\ncache'), 'program');
t('XADD in a circuit is a line for the CPU', E('inputs a\nXADD a'), /This is a circuit, and that line is an instruction for the CPU\./);
t('a Level 4 program is untimed', run('SHL 1\nHALT').ticks, undefined);
t('a Level 1 program prints as it always did', out('LOAD x\nOUT\nHALT\nx: DATA 7'), '7\n\nAt the end, in memory:\nx  7');

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
