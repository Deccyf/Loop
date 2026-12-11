// Tests for what Level 4 added to the How computers work workbench (sim-cw.js): shifts, the cells above SP, PUSH B and POP B,
// system calls and user mode, UTF-8 in strings and on the screen, the exit status, and eight lights read as a float.   node t_cw4.js
// t_cw.js, t_cw2.js and t_cw3.js still hold the tests of Levels 1 to 3, and they must all still pass.
const CW = require('./sim-cw.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, o) => CW.run(code, Object.assign({ setup: setup || '' }, o || {}));
const out = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err : r.screen; };
const E = (code, setup) => run(code, setup).err || '';
const prints = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.printed.join(' '); };
const shows = (code, setup, o) => { const r = run(code, setup, o); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.display; };
const flags = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : 'A=' + r.cpu.A + ' B=' + r.cpu.B + ' SP=' + r.cpu.SP + ' Z' + r.cpu.Z + ' N' + r.cpu.N + ' C' + r.cpu.C + ' V' + r.cpu.V; };
const bytes = code => { const r = run(code); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.program.mem.slice(0, r.program.end).join(' '); };
const ok = (s, code) => CW.check(s, code).ok;
const msg = (s, code) => CW.check(s, code).msg || '';
const lights = (bits, extra) => (extra || 'float\n') + bits.split('').map((b, i) => 'b' + (7 - i) + ' = ' + b).join('\n');

/* ── shifts ── */
t('SHL multiplies by 2 to the n', prints('LOADI 5\nSHL 3\nOUT\nHALT'), '40');
t('SHR divides, dropping what is left over', prints('LOADI 47\nSHR 2\nOUT\nHALT'), '11');
t('SHL: C is the last bit out', flags('LOADI 0b01000011\nSHL 2\nHALT'), 'A=12 B=0 SP=254 Z0 N0 C1 V0');
t('SHL: N follows the answer', flags('LOADI 0b01000000\nSHL 1\nHALT'), 'A=128 B=0 SP=254 Z0 N1 C0 V0');
t('SHR: C is the last bit out', flags('LOADI 0b00000110\nSHR 2\nHALT'), 'A=1 B=0 SP=254 Z0 N0 C1 V0');
t('SHR to 0 sets Z', flags('LOADI 1\nSHR 1\nHALT'), 'A=0 B=0 SP=254 Z1 N0 C1 V0');
t('a shift leaves V alone', flags('LOADI 127\nADDI 1\nSHR 1\nHALT'), 'A=64 B=0 SP=254 Z0 N0 C0 V1');
t('SHL 7 keeps one bit', prints('LOADI 3\nSHL 7\nOUT\nHALT'), '128');
t('opcodes 132 and 133', bytes('SHL 1\nSHR 7\nHALT'), '132 1 133 7 0 0');
t('a shift of 0', E('SHL 0'), /^Program, line 1: A shift goes 1 to 7 places, and this is 0\.\nA byte has eight bits, so `SHL 3`, say, moves them three places left\./);
t('a shift of 8', E('SHR 8'), /A shift goes 1 to 7 places, and this is 8\..*places right/s);
t('a shift with nothing after it', E('SHL'), /SHL needs a number after it/);
t('the trace names it', out('LOADI 5\nSHL 1\nHALT', 'trace'), /2    SHL 1       4   10  0000/);

/* ── the cells above SP ── */
t('LOAD (SP) and (SP+1)', prints('LOADI 3\nPUSH\nLOADI 5\nPUSH\nLOAD (SP)\nOUT\nLOAD (SP+1)\nOUT\nHALT'), '5 3');
t('STORE (SP+1) changes the frame', prints('LOADI 3\nPUSH\nLOADI 5\nPUSH\nLOADI 9\nSTORE (SP+1)\nPOP\nPOP\nOUT\nHALT'), '9');
t('ADD, SUB, AND, OR, XOR and CMP take it', prints('LOADI 12\nPUSH\nLOADI 10\nADD (SP)\nOUT\nSUB (SP)\nOUT\nAND (SP)\nOUT\nOR (SP)\nOUT\nXOR (SP)\nOUT\nHALT'), '22 10 8 12 0');
t('CMP (SP) sets the flags and keeps A', flags('LOADI 9\nPUSH\nLOADI 3\nCMP (SP)\nHALT'), 'A=3 B=0 SP=253 Z0 N1 C1 V0');
t('the opcodes are 192 more than a cell’s', bytes('LOAD (SP+2)\nSTORE (SP)\nADD (SP+1)\nSUB (SP)\nAND (SP)\nOR (SP)\nXOR (SP)\nCMP (SP+3)\nHALT'), '193 2 194 0 195 1 196 0 201 0 202 0 203 0 204 3 0 0');
t('spaces inside the brackets', bytes('LOAD ( SP + 2 )\nLOAD (SP )\nHALT'), '193 2 193 0 0 0');
t('the listing keeps what was written', out('LOADI 1\nPUSH\nLOAD (SP)\nHALT', 'listing'), /193 0   LOAD \(SP\)/);
t('the trace has SP', out('LOADI 1\nPUSH\nLOAD (SP)\nHALT', 'trace'), /3    LOAD \(SP\)   6   1   253 0000/);
t('a frame on the stack, through a call', prints('LOADI 5\nCALL f\nOUT\nHALT\nf: PUSH\nADD (SP)\nPUSH\nADD (SP+1)\nPOP B\nPOP B\nRET'), '15');
t('(SP) in a jump', E('JUMP (SP)\nHALT'), /There’s no label called \(SP\)/);
t('a small sp', E('LOAD (sp+1)\nHALT'), /^Program, line 1: The stack pointer is a capital SP\.\nWrite `LOAD \(SP\+1\)`, say, for the cell 1 above the top of the stack\./);
t('below SP', E('LOAD (SP-1)\nHALT'), /Below SP is free space/);
t('a word after SP+', E('LOAD (SP+x)\nHALT'), /The number after SP\+ has to be a number, and this is x\./);
t('an immediate given (SP)', E('LOADI (SP+1)\nHALT'), /^Program, line 1: LOADI takes a number, and \(SP\+1\) is a cell\.\nTo use what’s in that cell, write `LOAD \(SP\+1\)`\./);
t('(B) still works beside it', prints('LOADI x\nSTORE B\nLOAD (B)\nPUSH\nLOAD (SP)\nOUT\nHALT\nx: DATA 7'), '7');

/* ── PUSH B and POP B ── */
t('PUSH B and POP B', prints('LOADI 4\nSTORE B\nPUSH B\nLOADI 9\nSTORE B\nPOP B\nLOAD B\nOUT\nHALT'), '4');
t('opcodes 160 and 161', bytes('PUSH B\nPOP B\nHALT'), '160 0 161 0 0 0');
t('POP B sets Z and N', flags('LOADI 0\nPUSH\nLOADI 5\nPOP B\nHALT'), 'A=5 B=0 SP=254 Z1 N0 C0 V0');
t('POP B with nothing pushed', E('POP B\nHALT'), /^Running, line 1: `POP` found nothing on the stack\./);
t('the trace has B and SP', out('PUSH B\nPOP B\nHALT', 'trace'), /PC  A   B   SP  ZNCV out/);
t('PUSH with anything else after it', E('PUSH x\nHALT'), /^Program, line 1: PUSH takes nothing after it\./);

/* ── system calls and user mode ── */
const HELLO = 'LOADI msg\nSTORE B\nLOADI 6\nSYS 1\nLOADI 0\nSYS 60\nmsg: DATA "Hello!"';
t('SYS 1 writes', shows(HELLO), 'Hello!');
t('SYS 1 leaves the count in A', flags('LOADI m\nSTORE B\nLOADI 2\nSYS 1\nHALT\nm: DATA "ab"'), 'A=2 B=10 SP=254 Z0 N0 C0 V0');
t('SYS 1 with 0 writes nothing, and sets Z', flags('LOADI 0\nSYS 1\nHALT'), 'A=0 B=0 SP=254 Z1 N0 C0 V0');
t('SYS 60 stops, with a status', out('LOADI 3\nSYS 60\nOUT\nHALT'), 'It exited with status 3.');
t('the status follows the screen', out(HELLO), 'Hello!\nIt exited with status 0.\n\nAt the end, in memory:\nmsg  "Hello!"');
t('the exit status in run()', run(HELLO).exit, 0);
t('no exit status after HALT', run('HALT').exit, undefined);
t('SYS 0 reads into memory', out('typed "Ada"\nLOADI buf\nSTORE B\nLOADI 8\nSYS 0\nOUT\nHALT\nbuf: DATA 0, 0, 0, 0'), '3\n\nAt the end, in memory:\nbuf  65, 100, 97, 0');
t('SYS 0 takes no more than A', out('typed "Ada"\nLOADI buf\nSTORE B\nLOADI 2\nSYS 0\nOUT\nLOADI 9\nSYS 0\nOUT\nHALT\nbuf: DATA 0, 0, 0, 0'), /^2\n1\n/);
t('SYS 0 with nothing left sets Z', flags('LOADI 5\nSYS 0\nHALT'), 'A=0 B=0 SP=254 Z1 N0 C0 V0');
t('SYS 0 then SYS 1 echoes', shows('LOADI b\nSTORE B\nLOADI 9\nSYS 0\nSYS 1\nHALT\nb: DATA 0, 0, 0, 0, 0', '', { typed: 'hey' }), 'hey');
t('an unknown system call', E('SYS 2'), /^Program, line 1: There’s no system call 2 on the workbench\.\nIt has `SYS 0` to read, `SYS 1` to write and `SYS 60` to exit, the numbers Linux uses on x86-64\. A real kernel answers a number it doesn’t know with -38/);
t('opcode 134', bytes('SYS 60'), '134 60');
t('user mode refuses HALT', E('user\nLOADI 1\nHALT'), /^Running, line 3: `HALT` stops the whole CPU, so a user program isn’t allowed to run it\.\nA user program ends by asking the kernel/);
t('user mode refuses the screen', E('user\nLOADI 65\nSTORE screen\nLOADI 0\nSYS 60'), /^Running, line 3: A user program can’t reach the screen or the keyboard itself: they belong to the kernel\./);
t('user mode refuses the keys', E('user\nLOAD keys\nSYS 60'), /^Running, line 2: A user program can’t reach the screen/);
t('user mode lets SYS through', shows('user\n' + HELLO), 'Hello!');
t('user mode keeps OUT', prints('user\nLOADI 7\nOUT\nLOADI 0\nSYS 60'), '7');
t('user in the setup', E('LOADI 1\nHALT', 'user'), /HALT` stops the whole CPU/);
t('user on a line of its own', E('user 1\nHALT'), /^Program, line 1: user goes on a line of its own\./);
t('a cell called user is still a cell', prints('LOAD user\nOUT\nHALT\nuser: DATA 4'), '4');

/* ── UTF-8 ── */
t('a string beyond ASCII is UTF-8', bytes('HALT\nm: DATA "café", 0'), '0 0 99 97 102 195 169 0');
t('three and four bytes', bytes('HALT\nm: DATA "€😀"'), '0 0 226 130 172 240 159 152 128');
t('the memory shows it as text', out('HALT\nm: DATA "Grüße", 0'), 'At the end, in memory:\nm  "Grüße", 0');
t('a lone first byte shows as a number', out('HALT\nm: DATA "caf", 195, 0'), 'At the end, in memory:\nm  "caf", 195, 0');
const WALK = 'LOADI m\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nSTORE screen\nINC B\nJUMP loop\ndone: HALT\nm: DATA ';
t('the screen reads UTF-8', shows(WALK + '"Grüße, café", 0'), 'Grüße, café');
t('an emoji on the screen', shows(WALK + '"ok 😀", 0'), 'ok 😀');
t('a character cut short', shows('SHL 1\n' + WALK + '"ab", 226, 130, 0'), 'ab�');
t('a byte that can’t start one', shows('SHR 1\n' + WALK + '128, 65, 0'), '�A');
t('a first byte with no second', shows('SHR 1\n' + WALK + '195, 65, 0'), '�A');
t('a Level 3 program still shows one character a byte', shows('LOADI 195\nSTORE screen\nLOADI 169\nSTORE screen\nHALT'), '��');
t('typed beyond ASCII', shows('typed "né"\nloop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT'), 'né');
t('typed beyond ASCII is UTF-8 bytes', prints('typed "é"\nLOAD keys\nOUT\nLOAD keys\nOUT\nHALT'), '195 169');
t('a character in an instruction is still one byte', E('CMPI "é"'), /^Program, line 1: é is 2 bytes in UTF-8, 195 and 169, and an instruction holds one byte\./);
t('an emoji in an instruction', E('LOADI "😀"'), /😀 is 4 bytes in UTF-8, 240, 159, 152 and 128/);
t('two characters in an instruction', E('LOADI "ab"'), /"ab" is 2 characters, and an instruction holds one\./);

/* ── judging ── */
const COUNT = { cells: [], alt: [{ msg: 'café' }, { msg: '😀!' }], sol: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nANDI 0b11000000\nCMPI 0b10000000\nJUMPZ next\nLOAD count\nADDI 1\nSTORE count\nnext: INC B\nJUMP loop\ndone: LOAD count\nOUT\nHALT\ncount: DATA 0\nmsg: DATA "Grüße", 0' };
t('counting characters: right', ok(COUNT, COUNT.sol.replace(/next/g, 'skip')), true);
t('counting bytes is wrong', msg(COUNT, 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nINC B\nJUMP loop\ndone: LOAD B\nSUBI msg\nOUT\nHALT\ncount: DATA 0\nmsg: DATA "Grüße", 0'), 'It should print 5, and yours printed 7.');
t('an alt string beyond ASCII, in the message', msg(COUNT, 'LOADI 5\nOUT\nHALT\ncount: DATA 0\nmsg: DATA "Grüße", 0'), /With msg = `"café", 0`, it should print 4, and yours prints 5\./);
t('an alt string too long for the row', msg({ alt: [{ msg: 'Grüße!' }], sol: 'HALT\nmsg: DATA "Grüße", 0' }, 'HALT\nmsg: DATA "Grüße", 0'), /as long as it was: the checks put other numbers in it, and need room for 9\./);
const U2 = { alt: [{ cp: 65 }, { cp: 252 }], sol: 'LOAD cp\nCMPI 128\nJUMPC one\nSHR 6\nORI 0b11000000\nSTORE screen\nLOAD cp\nANDI 0b00111111\nORI 0b10000000\none: STORE screen\nHALT\ncp: DATA 233' };
t('the screen in UTF-8, in a message', msg(U2, 'LOAD cp\nSHR 1\nSTORE screen\nHALT\ncp: DATA 233'), 'It should show `é` on the screen, and yours shows `t`.');
t('the screen, with a character cut short', msg(U2, 'LOAD cp\nSHR 6\nORI 0b11000000\nSTORE screen\nHALT\ncp: DATA 233'), 'It should show `é` on the screen, and yours shows `�`.');
t('the goal box shows the character', CW.goal(U2), 'é\n\nAt the end, in memory:\ncp  233');
const EXIT = { setup: 'user\ntyped "Ada"', alt: [{ typed: '' }, { typed: 'x' }], sol: 'LOADI b\nSTORE B\nLOADI 4\nSYS 0\nJUMPZ none\nLOADI 0\nSYS 60\nnone: LOADI 1\nSYS 60\nb: DATA 0, 0, 0, 0' };
t('the exit status: right', ok(EXIT, 'LOADI b\nSTORE B\nLOADI 4\nSYS 0\nCMPI 0\nJUMPNZ fine\nLOADI 1\nSYS 60\nfine: LOADI 0\nSYS 60\nb: DATA 0, 0, 0, 0'), true);
t('the exit status: wrong', msg(EXIT, 'LOADI 1\nSYS 60\nb: DATA 0, 0, 0, 0'), 'It should exit with status 0, and yours exits with 1.');
t('the exit status: wrong only sometimes', msg(EXIT, 'LOADI 0\nSYS 60\nb: DATA 0, 0, 0, 0'), 'It works here, but not every time. With nothing typed, it should exit with status 1, and yours exits with 0.');
t('the exit status: HALT in place of SYS 60', msg({ sol: 'LOADI 0\nSYS 60' }, 'HALT'), 'It should end with `SYS 60`, with 0 in A for the exit status, and yours stops at `HALT`.');
t('the exit status: SYS 60 in place of HALT', msg({ sol: 'HALT' }, 'LOADI 0\nSYS 60'), 'It should stop at `HALT`, and yours exits with `SYS 60`.');
t('the goal box shows the status', CW.goal({ setup: 'user', sol: 'LOADI 2\nSYS 60' }), 'It exited with status 2.');
t('user mode in a check', msg({ setup: 'user', sol: 'LOADI 0\nSYS 60' }, 'HALT'), /^Running, line 1: `HALT` stops the whole CPU/);

/* ── eight lights as a float ── */
t('2.5', out(lights('01000001')), /b = 01000001\n  = 65\n  = 0x41 in hex\n  = 2.5 as a float$/);
t('the drawing’s caption', run(lights('01000001')).draw.cap, 'Sign 0, plus. Exponent 10000 is 16, and 16 − 15 = 1. Mantissa 01 after the hidden 1 makes 1.25. 1.25 × 2^1 = 2.5.');
t('the drawing labels the parts', run(lights('01000001')).draw.svg, /sign<\/text>.*exponent<\/text>.*mantissa<\/text>/);
t('a negative exponent', out(lights('00101110')), /= 0\.09375 as a float/);
t('minus', out(lights('11000110')), /= -6 as a float/);
t('zero', out(lights('00000000')), /= 0 as a float/);
t('minus zero', out(lights('10000000')), /= -0 as a float/);
t('a subnormal', out(lights('00000001')), /= 0\.0000152587890625 as a float/);
t('a subnormal’s caption', run(lights('00000010')).draw.cap, /Exponent 00000: no hidden 1, so it’s 0\.10 in binary × 2\^−14 = 0\.000030517578125\./);
t('the largest', out(lights('01111011')), /= 57344 as a float/);
t('infinity', out(lights('01111100')), /= infinity as a float/);
t('minus infinity', run(lights('11111100')).draw.cap, 'Exponent all 1s, and a mantissa of 0: minus infinity.');
t('NaN', out(lights('01111101')), /= NaN as a float/);
t('no ASCII line for a float', out(lights('01000001')), /^(?![\s\S]*ASCII)/);
t('float with inputs: the table', out('inputs b7 b6 b5 b4 b3 b2 b1 b0\nshow 01000001\nfloat\nx = AND b7 b6'), /2\.5\n\(1 of the 256 rows\)/);
t('float needs eight', E('float\nb3 = 1\nb2 = 0\nb1 = 0\nb0 = 1'), /^Circuit, line 1: `float` reads eight lights as an 8-bit float, and the b lights are 4\./);
t('float needs a row of lights', E('float\nlight = 1'), /`float` reads eight lights named b7 to b0 as one number/);
t('float and signed', E(lights('01000001', 'float\nsigned\n')), /can read its numbers as `signed` or as `float`, not both/);
const F6 = { setup: 'float\noutputs b7 b6 b5 b4 b3 b2 b1 b0', sol: lights('11000110', '') };
t('a float task: right', ok(F6, lights('11000110', '')), true);
t('a float task: the message', msg(F6, lights('11000101', '')), 'The lights show 11000101, which is -5. They should show -6.');
t('a float task: the sign', msg(F6, lights('01000110', '')), 'The lights show 01000110, which is 6. They should show -6.');
t('a wire called float is still a wire', out('inputs a\nfloat = NOT a'), /^a \| float/);

/* ── what the app asks for ── */
t('the editor’s words include the new ones', ['SHL ', 'SHR ', '(SP)', '(SP+', 'PUSH B', 'POP B', 'SYS ', 'user', 'float'].every(w => CW.words().indexOf(w) > 0), true);
t('the nine opcodes of Level 1 are unchanged', JSON.stringify(CW.OPS), '{"HALT":0,"LOAD":1,"STORE":2,"ADD":3,"SUB":4,"JUMP":5,"JUMPZ":6,"JUMPC":7,"OUT":8}');
t('a Level 3 program that stores 132 over itself still stops', E('LOADI 132\nSTORE 4\nJUMP 4\nPUSH\nHALT'), /The byte at address 4 is 132, which isn’t an instruction/);
t('a Level 4 program runs 132', prints('SHL 1\nLOADI 3\nOUT\nHALT'), '3');
t('friendly names for the new mistakes', CW.friendly(E('user\nHALT')).name + ' | ' + CW.friendly(E('SYS 7')).name, 'The CPU stopped | The program can’t run');
t('a float line alone is not a program', CW.kindOf('float\nb0 = 1'), 'circuit');

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
