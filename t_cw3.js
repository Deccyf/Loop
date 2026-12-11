// Tests for what Level 3 added to the How computers work workbench (sim-cw.js): the cell B points at, rows of data and strings,
// characters in quotes, JUMPLE and JUMPGT, the screen and the keyboard, the stack with CALL and RET, and the symbol table.   node t_cw3.js
// t_cw.js and t_cw2.js still hold the tests of Levels 1 and 2, and they must all still pass.
const CW = require('./sim-cw.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(String(got)) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, o) => CW.run(code, Object.assign({ setup: setup || '' }, o || {}));
const out = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err : r.screen; };
const E = (code, setup) => run(code, setup).err || '';
const prints = (code, setup) => { const r = run(code, setup); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.printed.join(' '); };
const shows = (code, setup, o) => { const r = run(code, setup, o); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.display; };
const flags = code => { const r = run(code); return r.err ? 'ERR ' + r.err.split('\n')[0] : 'A=' + r.cpu.A + ' B=' + r.cpu.B + ' SP=' + r.cpu.SP + ' Z' + r.cpu.Z + ' N' + r.cpu.N + ' C' + r.cpu.C + ' V' + r.cpu.V; };
const bytes = code => { const r = run(code); return r.err ? 'ERR ' + r.err.split('\n')[0] : r.program.mem.slice(0, r.program.end).join(' '); };
const ok = (s, code) => CW.check(s, code).ok;
const msg = (s, code) => CW.check(s, code).msg || '';
const PTR = 'LOADI list\nSTORE B\n';

/* ── the cell B points at ── */
t('LOAD (B)', prints(PTR + 'LOAD (B)\nOUT\nINC B\nLOAD (B)\nOUT\nHALT\nlist: DATA 3, 9, 4, 7'), '3 9');
t('STORE (B)', out(PTR + 'INC B\nLOADI 0\nSTORE (B)\nHALT\nlist: DATA 3, 9, 4, 7'), 'At the end, in memory:\nlist  3, 0, 4, 7');
t('ADD (B) and SUB (B)', prints(PTR + 'LOADI 10\nADD (B)\nOUT\nSUB (B)\nSUB (B)\nOUT\nHALT\nlist: DATA 3'), '13 7');
t('AND (B), OR (B), XOR (B)', prints(PTR + 'LOADI 12\nAND (B)\nOUT\nLOADI 12\nOR (B)\nOUT\nLOADI 12\nXOR (B)\nOUT\nHALT\nlist: DATA 10'), '8 14 6');
t('CMP (B) keeps A and sets the flags', flags(PTR + 'LOADI 3\nCMP (B)\nHALT\nlist: DATA 5'), 'A=3 B=10 SP=254 Z0 N1 C1 V0');
t('the opcodes are 48 more than a cell’s', bytes('LOAD (B)\nSTORE (B)\nADD (B)\nSUB (B)\nAND (B)\nOR (B)\nXOR (B)\nCMP (B)\nHALT'), '49 0 50 0 51 0 52 0 57 0 58 0 59 0 60 0 0 0');
t('every instruction on a cell has a (B) twin, 48 on', ['LOAD', 'STORE', 'ADD', 'SUB', 'AND', 'OR', 'XOR', 'CMP'].every(k => bytes(k + ' (B)\nHALT').split(' ')[0] === String(CW.INS[k].code + 48)), true);
t('spaces inside the brackets', prints(PTR + 'LOAD ( B )\nOUT\nHALT\nlist: DATA 8'), '8');
t('lower-case instruction', prints(PTR + 'load (B)\nout\nhalt\nlist: DATA 8'), '8');
t('B can point at the program itself', prints('LOADI 0\nSTORE B\nLOAD (B)\nOUT\nHALT'), '17');
t('the trace names it', out(PTR + 'LOAD (B)\nHALT\nlist: DATA 3', 'trace'), /3    LOAD \(B\)    6   3   8   0000/);
t('listing', out(PTR + 'LOAD (B)\nHALT\nlist: DATA 3', 'listing'), /^address  bytes  line\n0        17 8   LOADI list\n2        34 0   STORE B\n4        49 0   LOAD \(B\)\n6        0 0    HALT\n8        3      list: DATA 3/);
t('a small b in the brackets', E('LOAD (b)\nHALT'), /^Program, line 1: Only register B can hold the address of a cell, so only B goes in the brackets\.\nWrite `LOAD \(B\)` for the cell that B points at\./);
t('a cell in the brackets', E('LOAD (x)\nHALT\nx: DATA 1'), /Only register B can hold the address of a cell/);
t('an immediate given (B)', E('LOADI (B)\nHALT'), /^Program, line 1: LOADI takes a number, and \(B\) is a cell\.\nTo use the cell that B points at, write `LOAD \(B\)`\./);
t('a jump to (B)', E('JUMP (B)\nHALT'), /^Program, line 1: A jump goes to a label or an address, and \(B\) is a cell\./);
t('INC of (B)', E('INC (B)\nHALT'), /INC works on register B, and this has \(B\)/);

/* ── rows of data, and strings ── */
t('DATA with several numbers', bytes('HALT\nlist: DATA 3, 9, 4, 7'), '0 0 3 9 4 7');
t('spaces between them work too', bytes('HALT\nlist: DATA 3 9 4'), '0 0 3 9 4');
t('binary, hex and below zero in a row', bytes('HALT\nlist: DATA 0b11, 0x10, -1'), '0 0 3 16 255');
t('the label names the first, and the next label follows the row', run('HALT\nlist: DATA 3, 9, 4\nn: DATA 1').program.labels.n, 5);
t('the listing shows the whole row', out('HALT\nlist: DATA 3, 9, 4, 7', 'listing'), /^address  bytes    line\n0        0 0      HALT\n2        3 9 4 7  list: DATA 3, 9, 4, 7\n/);
t('a string', bytes('HALT\nmsg: DATA "Hi!", 0'), '0 0 72 105 33 0');
t('a string in single quotes', bytes("HALT\nmsg: DATA 'ok'"), '0 0 111 107');
t('a string with a comma, a # and an apostrophe', bytes('HALT\nmsg: DATA "a, #b\'s" # a note'), '0 0 97 44 32 35 98 39 115');
t('a string and numbers mixed', bytes('HALT\nm: DATA 10, "A", 0'), '0 0 10 65 0');
t('the memory shows a string as text', out('HALT\nmsg: DATA "Hi", 0'), 'At the end, in memory:\nmsg  "Hi", 0');
t('the memory shows a changed string', out('LOADI "Y"\nSTORE msg\nHALT\nmsg: DATA "Hi", 0'), 'At the end, in memory:\nmsg  "Yi", 0');
t('a quote mark inside shows as a number', out('HALT\nmsg: DATA \'a"b\''), 'At the end, in memory:\nmsg  "a", 34, "b"');
t('a signed row', out('HALT\nlist: DATA -1, 5', 'signed'), 'At the end, in memory:\nlist  -1, 5');
t('a single number shows as before', out('HALT\nx: DATA 7'), 'At the end, in memory:\nx  7');
t('reaching a row of data, in its middle', E('JUMP 5\nHALT\nlist: DATA 1, 2, 3'), /^Running, line 3: The CPU reached the data at address 5 \(list: DATA 1, 2, 3\), and would have run the number 2 as an instruction\./);
t('DATA alone', E('HALT\nx: DATA'), /^Program, line 2: DATA needs a number after it\.\nPut a number from 0 to 255 after it, such as `DATA 7`\./);
t('a word in a row', E('HALT\nx: DATA 1, lots'), /^Program, line 2: lots isn’t a number\./);
t('too big in a row', E('HALT\nx: DATA 1, 300'), /300 is too big for one byte/);
t('a string with no end', E('HALT\nx: DATA "Hi, 0'), /^Program, line 2: The string "Hi, 0 has no closing quote\.\nEnd it with the same mark it starts with, such as `DATA "Hi", 0`\./);
// Level 4 stores a string beyond ASCII in UTF-8 (t_cw4.js), so the character that is still refused is one in an instruction.
t('a character that isn’t ASCII', E('HALT\nCMPI "é"'), /^Program, line 2: é is 2 bytes in UTF-8, 195 and 169, and an instruction holds one byte\./);
t('an empty string alone', E('HALT\nx: DATA ""'), /An empty string puts nothing in memory/);
t('an empty string with a 0', bytes('HALT\nx: DATA "", 0'), '0 0 0');
t('a = in a string is still a program', CW.kindOf('HALT\nx: DATA "a=b"'), 'program');
t('a # in a string is not a note', bytes('HALT\nx: DATA "#"'), '0 0 35');
t('a row too long for memory', E('HALT\nx: DATA ' + Array(255).fill(1).join(', ')), /doesn’t fit in memory/);

/* ── characters in quotes ── */
t('LOADI "A"', prints('LOADI "A"\nOUT\nHALT'), '65');
t('CMPI with a character', prints('LOADI 97\nCMPI "a"\nJUMPZ y\nHALT\ny: OUT\nHALT'), '97');
t('single quotes', prints("LOADI 'z'\nOUT\nHALT"), '122');
t('a space', prints('LOADI " "\nOUT\nHALT'), '32');
t('a quoted #', prints('LOADI "#"\nOUT\nHALT # a note'), '35');
t('two characters', E('LOADI "ab"\nHALT'), /^Program, line 1: "ab" is 2 characters, and an instruction holds one\.\nPut one character between the quotes, such as `LOADI "a"`\. A string goes in memory, with `DATA`\./);
t('no character', E('LOADI ""\nHALT'), /"" has no character in it/);
t('no closing quote', E('LOADI "a\nHALT'), /^Program, line 1: The character "a has no closing quote\./);
t('a character where an address goes', E('LOAD "a"\nHALT'), /^Program, line 1: LOAD takes an address, and "a" is a character\.\nTo use the character’s code itself, write `LOADI "a"`\./);
t('a character in a jump', E('JUMP "a"\nHALT'), /JUMP takes a label to go to, and "a" is a character/);

/* ── JUMPLE and JUMPGT ── */
const J = (first, jump) => prints(first + '\n' + jump + ' yes\nLOADI 0\nOUT\nHALT\nyes: LOADI 1\nOUT\nHALT');
t('JUMPGT', J('LOADI 9\nCMPI 3', 'JUMPGT') + J('LOADI 3\nCMPI 3', 'JUMPGT') + J('LOADI 3\nCMPI 9', 'JUMPGT'), '100');
t('JUMPLE', J('LOADI 9\nCMPI 3', 'JUMPLE') + J('LOADI 3\nCMPI 3', 'JUMPLE') + J('LOADI 3\nCMPI 9', 'JUMPLE'), '011');
t('JUMPGT is signed', J('LOADI -5\nCMPI 20', 'JUMPGT') + J('LOADI 20\nCMPI -5', 'JUMPGT'), '01');
t('JUMPGT when the subtraction overflows', J('LOADI 100\nCMPI -100', 'JUMPGT') + J('LOADI -100\nCMPI 100', 'JUMPLE'), '11');
t('their opcodes', bytes('JUMPLE e\nJUMPGT e\ne: HALT'), '72 4 73 4 0 0');
t('a capital, with characters and the new jump', prints('LOAD ch\nCMPI "A"\nJUMPLT no\nCMPI "Z"\nJUMPGT no\nOUT\nno: HALT\nch: DATA "Q"'), '81');

/* ── the stack ── */
t('PUSH and POP, last in first out', prints('LOADI 1\nPUSH\nLOADI 2\nPUSH\nLOADI 3\nPUSH\nPOP\nOUT\nPOP\nOUT\nPOP\nOUT\nHALT'), '3 2 1');
t('SP starts at 254', flags('PUSH\nHALT'), 'A=0 B=0 SP=253 Z1 N0 C0 V0');
t('PUSH stores at the new SP', run('LOADI 7\nPUSH\nLOADI 8\nPUSH\nHALT').cpu.mem.slice(252, 254).join(), '8,7');
t('POP sets Z and N, as LOAD does', flags('LOADI 200\nPUSH\nLOADI 0\nPOP\nHALT'), 'A=200 B=0 SP=254 Z0 N1 C0 V0');
t('POP of 0 sets Z', flags('LOADI 0\nPUSH\nLOADI 5\nPOP\nHALT'), 'A=0 B=0 SP=254 Z1 N0 C0 V0');
t('PUSH changes no flags', flags('LOADI 3\nCMPI 5\nPUSH\nHALT'), 'A=3 B=0 SP=253 Z0 N1 C1 V0');
t('the opcodes', bytes('PUSH\nPOP\nCALL e\nRET\ne: HALT'), '128 0 129 0 130 8 131 0 0 0');
t('a string turned round', shows('LOADI 0\nPUSH\nLOADI msg\nSTORE B\nfill: LOAD (B)\nJUMPZ empty\nPUSH\nINC B\nJUMP fill\nempty: POP\nJUMPZ done\nSTORE screen\nJUMP empty\ndone: HALT\nmsg: DATA "stressed", 0'), 'desserts');
t('POP with nothing on the stack', E('LOADI 1\nPUSH\nPOP\nPOP\nHALT'), /^Running, line 4: `POP` found nothing on the stack\.\nEach `POP` takes back what a `PUSH` put there\. A real CPU would load whatever was in that cell, and carry on\.$/);
t('the stack grows into the program', E('loop: PUSH\nJUMP loop'), /^Running, line 1: The stack has grown down as far as the program, and the next item would go at address 3, over the program’s own bytes\.\nEach `PUSH` needs a `POP`, and each `CALL` a `RET`\./);
t('PUSH takes nothing', E('PUSH A\nHALT'), /^Program, line 1: PUSH takes nothing after it\.\n`PUSH` puts what’s in A on the stack, on its own\./);
// Level 4 made `POP B` an instruction (t_cw4.js); anything else after POP is still refused, as it was.
t('POP takes nothing', E('POP x\nHALT'), /^Program, line 1: POP takes nothing after it\.\n`POP` takes the top of the stack back into A, on its own\./);

/* ── CALL and RET ── */
const DIGIT = 'digit: ADDI "0"\nSTORE screen\nRET';
t('CALL and RET', shows('LOADI 4\nCALL digit\nLOADI 2\nCALL digit\nHALT\n' + DIGIT), '42');
t('CALL pushes the address after it', (r => r.cpu.trace[1].SP + ' ' + r.cpu.mem[253] + ' ' + r.cpu.trace[1].PC)(run('LOADI 3\nCALL t\nHALT\nt: RET')), '253 4 6');
t('RET pops it into PC', (r => r.cpu.trace[2].PC + ' ' + r.cpu.trace[2].SP)(run('LOADI 3\nCALL t\nHALT\nt: RET')), '4 254');
t('an answer back in A', prints('LOADI 7\nCALL triple\nOUT\nLOADI 20\nCALL triple\nOUT\nHALT\ntriple: STORE B\nADD B\nADD B\nRET'), '21 60');
t('calls inside calls', prints('CALL a\nOUT\nHALT\na: CALL b\nADDI 1\nRET\nb: LOADI 10\nRET'), '11');
t('a subroutine that calls itself', prints('LOADI 5\nCALL down\nHALT\ndown: JUMPZ back\nOUT\nSUBI 1\nCALL down\nback: RET'), '5 4 3 2 1');
t('RET with no CALL', E('LOADI 4\nCALL digit\n' + DIGIT), /^Running, line 5: `RET` found no address on the stack to go back to\.\nA subroutine is reached with `CALL`, which leaves that address\. Check for a missing `HALT`/);
t('what was shown before it stopped', run('LOADI 4\nCALL digit\n' + DIGIT).display, '4d');
t('calls without end', E('loop: CALL loop'), /^Running, line 1: The stack has grown down as far as the program/);
t('CALL with nothing after it', E('CALL\nHALT'), /^Program, line 1: CALL needs an address after it\.\nGive the label of the subroutine, such as `CALL show`\./);
t('CALL B', E('CALL B\nHALT'), /^Program, line 1: A jump goes to a label or an address, and B is a register\.\nGive the label of the subroutine, such as `CALL show`\./);
t('RET takes nothing', E('RET x\nHALT'), /RET takes nothing after it\.\n`RET` goes back to just after the last `CALL`, on its own\./);
t('a label called ret is still a label', prints('LOAD ret\nOUT\nHALT\nret: DATA 4'), '4');

/* ── the screen and the keyboard ── */
t('storing to the screen', shows('LOADI "H"\nSTORE screen\nLOADI "i"\nSTORE screen\nHALT'), 'Hi');
t('what it shows is the output', out('LOADI "H"\nSTORE screen\nLOADI "i"\nSTORE screen\nHALT'), 'Hi');
t('the screen is address 255', shows('LOADI 65\nSTORE 255\nLOADI 66\nSTORE screen\nHALT'), 'AB');
t('LOADI screen is its address', prints('LOADI screen\nOUT\nLOADI keys\nOUT\nHALT'), '255 254');
t('a new line, and a byte with no character', JSON.stringify(shows('LOADI "a"\nSTORE screen\nLOADI 10\nSTORE screen\nLOADI 7\nSTORE screen\nHALT')), JSON.stringify('a\n�'));
t('the screen holds nothing to read', prints('LOADI 9\nSTORE screen\nLOAD screen\nOUT\nHALT'), '0');
t('typed keys, one a load', prints('typed "ab"\nLOAD keys\nOUT\nLOAD keys\nOUT\nLOAD keys\nOUT\nHALT'), '97 98 0');
t('typed in the setup', shows('loop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT', 'typed "ok"'), 'ok');
t('two typed lines join up', shows('loop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT', 'typed "o"\ntyped "k"'), 'ok');
t('what is typed for a check replaces the setup’s', shows('loop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT', 'typed "ok"', { typed: 'no' }), 'no');
t('keys through B', shows('LOADI keys\nSTORE B\nLOAD (B)\nSTORE screen\nHALT', 'typed "x"'), 'x');
t('storing to the keyboard does nothing', shows('typed "a"\nLOADI 66\nSTORE keys\nLOAD keys\nSTORE screen\nHALT'), 'a');
t('a quoted # in typed text', shows('typed "a#b"\nloop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT'), 'a#b');
t('nothing typed: keys gives 0', prints('LOAD keys\nOUT\nHALT'), '0');
t('waiting for a key that never comes', E('typed ""\nwait: LOAD keys\nJUMPZ wait\nHALT'), /^Running: The program was still going after 5,000 instructions/);
t('a program’s own label called screen wins', out('LOADI 7\nSTORE screen\nHALT\nscreen: DATA 0'), 'At the end, in memory:\nscreen  7');
t('typed needs quotes', E('typed hello\nHALT'), /^Program, line 1: What was typed goes in quotes\.\nWrite it as `typed "hello"`\./);
t('typed with no end quote', E('typed "hello\nHALT'), /The text "hello has no closing quote/);
t('typed is not a label line', E('x: typed "a"\nHALT'), /typed goes on a line of its own/);
t('a misspelt device', E('LOADI 1\nSTORE scren\nHALT'), /There’s no label called scren\.\nDid you mean `screen`\?/);
t('a Level 1 program is not offered a device', E('LOAD x\nSTORE scren\nHALT\nx: DATA 1'), /^Program, line 2: There’s no label called scren\.\nPut `scren:` at the start/);
t('a jump to a device is a missing label', E('JUMP screen'), /There’s no label called screen/);

/* ── a Level 2 program is not a Level 3 one ── */
t('in a Level 2 program, 255 is memory', prints('LOADI 72\nSTORE 255\nLOAD 255\nOUT\nHALT'), '72');
t('in a Level 2 program, nothing is shown', run('LOADI 72\nSTORE 255\nHALT').display, '');
t('a Level 2 program still stops at a Level 3 opcode', E('LOADI 49\nSTORE 6\nLOADI 0\nLOADI 0\nHALT'), /^Running, line 4: The byte at address 6 is 49, which isn’t an instruction/);
t('a Level 3 program runs one', prints('LOADI 49\nSTORE 8\nLOADI 9\nSTORE B\nLOADI 0\nOUT\nHALT\nx: DATA 1, 2'), '0');
t('and still stops at a byte that means nothing', E('LOADI 13\nSTORE 6\nLOADI 0\nLOADI 0\nHALT\nx: DATA 1, 2'), /The byte at address 6 is 13, which isn’t an instruction/);
t('a Level 1 program prints as before', out('LOAD x\nOUT\nOUT\nHALT\nx: DATA 7'), '7\n7\n\nAt the end, in memory:\nx  7');
t('OUT and the screen in one program, in order', out('LOADI 5\nOUT\nLOADI "A"\nSTORE screen\nHALT'), '5\nA');

/* ── the symbol table ── */
t('symbols', out('LOAD n\nJUMPZ done\nOUT\ndone: HALT\nn: DATA 5', 'symbols'), 'label  address\ndone   6\nn      8\n\n5\n\nAt the end, in memory:\nn  5');
t('symbols in address order, a label alone at the end', out('JUMP go\nnums: DATA 1, 2\ngo: LOADI end\nOUT\nHALT\nend:', 'symbols'), /^label  address\nnums   2\ngo     4\nend    10\n\n10\n\nAt the end, in memory:\nnums  1, 2$/);
t('a long label widens the table', out('HALT\nthe_total: DATA 0', 'symbols').split('\n')[0], 'label      address');
t('symbols goes on its own', E('symbols x\nHALT'), /symbols goes on a line of its own/);
t('the listing and the table together', out('HALT', 'listing\nsymbols'), 'address  bytes  line\n0        0 0    HALT\n\nlabel  address');
t('steps after the table count past it', (r => r.screen.slice(0, r.steps[r.steps.length - 1].out).split('\n\n').pop())(run('LOADI 3\nOUT\nHALT\nx: DATA 1, 2', 'symbols', { trace: true })), '3\n');

/* ── the trace and the step viewer ── */
const TR = out('LOADI 3\nCALL twice\nOUT\nHALT\ntwice: STORE B\nADD B\nRET', 'trace');
t('trace has SP when the stack is used', TR, /step instruction PC  A   B   SP  ZNCV out\n1    LOADI 3     2   3   0   254 0000\n2    CALL twice  8   3   0   253 0000\n3    STORE B     10  3   3   253 0000\n4    ADD B       12  6   3   253 0000\n5    RET         4   6   3   254 0000\n6    OUT         6   6   3   254 0000 6/);
t('a stack trace without B fits in 40', Math.max(...out('LOADI 3\nCALL twice\nOUT\nHALT\ntwice: STORE t\nADD t\nRET\nt: DATA 0', 'trace').split('\n').filter(l => /^\d/.test(l)).map(l => l.length)) <= 40, true);
t('no SP otherwise', out(PTR + 'LOAD (B)\nHALT\nlist: DATA 1', 'trace'), /step instruction PC  A   B   ZNCV out/);
t('the widest trace line still fits', Math.max(...out('LOADI 0\nPUSH\nLOADI msg\nSTORE B\nfill: LOAD (B)\nJUMPZ empty\nPUSH\nINC B\nJUMP fill\nempty: POP\nJUMPZ done\nSTORE screen\nJUMP empty\ndone: HALT\nmsg: DATA "abc", 0', 'trace').split('\n').filter(l => /^\d/.test(l)).map(l => l.length)) <= 42, true);
const ST = run('LOADI 5\nPUSH\nHALT\nlist: DATA 1, 2', '', { trace: true });
t('steps show SP', ST.steps[2].vars.map(v => v.join('=')).join(' '), 'PC=4 A=5 SP=253 Z=0 N=0 C=0 V=0 list=1, 2');
t('steps show a string as text', run('HALT\nmsg: DATA "ab", 0', '', { trace: true }).steps[0].vars.pop().join('='), 'msg="ab", 0');
t('steps: what is shown on the screen so far', (r => r.screen.slice(0, r.steps[1].out) + '|' + r.screen.slice(0, r.steps[3].out))(run('LOADI "a"\nSTORE screen\nLOADI "b"\nSTORE screen\nHALT', '', { trace: true })), '|a');
t('a stack program steps through to the end', (r => r.steps[r.steps.length - 1].end && !r.steps[r.steps.length - 1].err)(run('LOADI 1\nPUSH\nPOP\nCALL f\nHALT\nf: RET', '', { trace: true })), true);

/* ── other numbers for the cells: rows, strings and what was typed ── */
const SUM = 'LOADI list\nSTORE B\nloop: LOAD n\nJUMPZ done\nSUBI 1\nSTORE n\nLOAD total\nADD (B)\nSTORE total\nINC B\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\nlist: DATA 3, 9, 4, 7';
t('a row given as a list', run(SUM, '', { data: { list: [10, 20, 30, 40] } }).printed.join(), '100');
t('a shorter list leaves the rest', run(SUM, '', { data: { list: [1, 1] } }).cpu.mem.slice(30, 34).join(), '1,1,4,7');
const LEN = 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nINC B\nJUMP loop\ndone: LOAD B\nSUBI msg\nOUT\nHALT\nmsg: DATA "Hello, world", 0';
t('a string given for a row ends with a 0', run(LEN, '', { data: { msg: 'Hi' } }).printed.join(), '2');
t('an empty string', run(LEN, '', { data: { msg: '' } }).printed.join(), '0');
t('a probe puts a number in the first cell of a row', CW.probe(LEN, '', 'msg=0') + ' ' + CW.probe(LEN, '', 'msg=5'), '0 12');

/* ── judging ── */
const SUMT = { cells: ['total'], alt: [{ list: [10, 20, 30, 40] }, { n: 2, list: [5, 6, 99, 99] }, { n: 0 }], sol: SUM };
t('sum: adding before the count is checked goes wrong when n is 0', ok(SUMT, 'LOADI list\nSTORE B\nloop: LOAD (B)\nADD total\nSTORE total\nINC B\nLOAD n\nJUMPZ done\nSUBI 1\nSTORE n\nJUMPNZ loop\ndone: LOAD total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\nlist: DATA 3, 9, 4, 7'), false);
t('sum: counting with B against the end', ok(SUMT, 'LOAD n\nADDI list\nSTORE end\nLOADI list\nSTORE B\nloop: LOAD B\nCMP end\nJUMPZ done\nLOAD total\nADD (B)\nSTORE total\nINC B\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\nend: DATA 0\nlist: DATA 3, 9, 4, 7'), true);
t('sum: typed in', msg(SUMT, 'LOADI 23\nSTORE total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\nlist: DATA 3, 9, 4, 7'), /^It works for these numbers, but not for others\. With list = `10, 20, 30, 40`, it should print 100, and yours prints 23\./);
t('sum: a list made too short', msg(SUMT, SUM.replace('list: DATA 3, 9, 4, 7', 'list: DATA 23')), /^Keep the line `list: DATA …` as long as it was: the checks put other numbers in it, and need room for 4\./);
t('sum: a list too short for the checks', msg(Object.assign({}, SUMT, { alt: [{ list: [10, 20, 30, 40, 50] }] }), SUM), /^Keep the line `list: DATA …` as long as it was: the checks put other numbers in it, and need room for 5\./);
const DBL = { cells: ['list'], alt: [{ list: [1, 2, 3, 4] }], sol: 'LOADI list\nSTORE B\nloop: LOAD n\nJUMPZ done\nSUBI 1\nSTORE n\nLOAD (B)\nADD (B)\nSTORE (B)\nINC B\nJUMP loop\ndone: HALT\nn: DATA 4\nlist: DATA 3, 9, 4, 7' };
t('a row of cells judged whole', msg(DBL, DBL.sol.replace('n: DATA 4', 'n: DATA 3')), 'At the end, `list` should hold 6, 18, 8, 14, and yours holds 6, 18, 8, 7.');
t('a row of cells, with other numbers', msg(DBL, 'HALT\nn: DATA 4\nlist: DATA 6, 18, 8, 14'), /^It works for these numbers, but not for others\. With list = `1, 2, 3, 4`, `list` should hold 2, 4, 6, 8, and yours holds 1, 2, 3, 4\./);
t('a missing row says its whole line', msg(DBL, 'HALT\nn: DATA 4'), /Keep the line `list: DATA 3, 9, 4, 7`/);
const STR = { cells: ['msg'], sol: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nANDI 0b11011111\nSTORE (B)\nINC B\nJUMP loop\ndone: HALT\nmsg: DATA "hi", 0' };
t('a string row in a message', msg(STR, 'HALT\nmsg: DATA "hi", 0'), 'At the end, `msg` should hold "HI", 0, and yours holds "hi", 0.');
const LENT = { cells: [], alt: [{ msg: 'Hi' }, { msg: '' }], sol: LEN };
t('a string for the checks, in the message', msg(LENT, 'LOADI 12\nOUT\nHALT\nmsg: DATA "Hello, world", 0'), /With msg = `"Hi", 0`, it should print 2, and yours prints 12\./);
const ECHO = { setup: 'typed "ok"', alt: [{ typed: 'abc' }, { typed: '' }], sol: 'loop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT' };
t('the screen: right', ok(ECHO, 'next: LOAD keys\nJUMPZ end\nSTORE 255\nJUMP next\nend: HALT'), true);
t('the screen: nothing shown', msg(ECHO, 'loop: LOAD keys\nJUMPZ done\nSTORE keys\nJUMP loop\ndone: HALT'), 'It should show `ok` on the screen, and yours shows nothing. Each byte stored to `screen` shows one character.');
t('the screen: wrong', msg(ECHO, 'LOADI "o"\nSTORE screen\nHALT'), 'It should show `ok` on the screen, and yours shows `o`.');
t('the screen: typed in', msg(ECHO, 'LOADI "o"\nSTORE screen\nLOADI "k"\nSTORE screen\nHALT'), /^It works here, but not every time\. With `abc` typed, it should show `abc` on the screen, and yours shows `ok`\./);
t('the screen: nothing typed', msg(ECHO, 'LOAD keys\nSTORE screen\nloop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT'), /With nothing typed, it shouldn’t show anything on the screen, and yours shows `·`\./);
t('the screen: printing in place of showing', msg(ECHO, 'loop: LOAD keys\nJUMPZ done\nOUT\nJUMP loop\ndone: HALT'), 'It should print nothing, and yours printed 111, 107.');
t('the goal box shows the screen', CW.goal(ECHO), 'ok');
const DIS = { bytes: '17 3 8 0 20 1 64 2 0 0', sol: 'LOADI 3\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT' };
t('bytes: right', ok(DIS, 'LOADI 3\nback: OUT\nSUBI 1\nJUMPNZ back\nHALT'), true);
t('bytes: by number', ok(DIS, 'LOADI 3\nOUT\nSUBI 1\nJUMPNZ 2\nHALT'), true);
t('bytes: one wrong', msg(DIS, 'LOADI 3\nloop: OUT\nADDI -1\nJUMPNZ loop\nHALT'), 'Your program assembles to 17 3 8 0 19 255 64 2 0 0. The bytes to match are 17 3 8 0 20 1 64 2 0 0, and they differ first at address 4.');
t('bytes: too long', msg(DIS, 'LOADI 3\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT\nx: DATA 1'), /and yours carries on past them\./);
t('bytes: the same output another way is not enough', ok(DIS, 'LOADI 3\nOUT\nLOADI 2\nOUT\nLOADI 1\nOUT\nHALT'), false);
const SORT = { cells: ['list'], alt: [{ list: [5, 4, 3, 2, 1] }, { list: [255, 0, 128, 3, 200] }], sol: 'LOAD n\nSTORE times\nouter: LOAD times\nSUBI 1\nJUMPZ done\nSTORE times\nSTORE left\nLOADI list\nSTORE B\npass: CALL order\nINC B\nLOAD left\nSUBI 1\nSTORE left\nJUMPNZ pass\nJUMP outer\ndone: HALT\norder: INC B\nLOAD (B)\nDEC B\nCMP (B)\nJUMPNC fine\nPUSH\nLOAD (B)\nINC B\nSTORE (B)\nDEC B\nPOP\nSTORE (B)\nfine: RET\nn: DATA 5\ntimes: DATA 0\nleft: DATA 0\nlist: DATA 9, 4, 7, 1, 5' };
t('sort: the model answer sorts', out(SORT.sol).split('\n').pop() + ' | ' + (r => r.cpu.mem.slice(r.program.labels.list, r.program.labels.list + 5).join())(run(SORT.sol, '', { data: { list: [255, 0, 128, 3, 200] } })), 'list   1, 4, 5, 7, 9 | 0,3,128,200,255');
t('sort: one pass is not enough', msg(SORT, SORT.sol.replace('JUMP outer', 'HALT')), 'At the end, `list` should hold 1, 4, 5, 7, 9, and yours holds 4, 7, 1, 5, 9.');

/* ── what the app asks for ── */
t('the editor’s words include the new ones', ['(B)', 'PUSH', 'POP', 'CALL ', 'RET', 'JUMPLE ', 'JUMPGT ', 'screen', 'keys', 'typed "', 'symbols'].every(w => CW.words().indexOf(w) > 0), true);
t('the nine opcodes of Level 1 are unchanged', JSON.stringify(CW.OPS), '{"HALT":0,"LOAD":1,"STORE":2,"ADD":3,"SUB":4,"JUMP":5,"JUMPZ":6,"JUMPC":7,"OUT":8}');
t('isProgram, with typed as the setup', CW.isProgram('LOAD keys\nHALT', 'typed "a"'), true);
t('friendly names for the new mistakes', CW.friendly(E('POP\nHALT')).name + ' | ' + CW.friendly(E('LOADI "ab"')).name, 'The CPU stopped | The program can’t run');

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
