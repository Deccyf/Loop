/* How computers work, Level 3 (units cw9 to cw12): programming the machine properly.
   The same workbench as Levels 1 and 2 (course-cw.js, ext-cw2.js, sim-cw.js), with what the engine gained for this level:
   the cell that B points at, written `(B)` (LOAD (B), STORE (B), ADD (B) and the rest: indirect addressing); DATA with several
   bytes and with strings (`DATA "Hi", 0`); a character in quotes as a number (`CMPI "a"`); JUMPLE and JUMPGT; a screen and a
   keyboard at addresses 255 and 254, named `screen` and `keys`, with `typed "..."` for what was typed; a stack at the top of
   memory with SP, PUSH, POP, CALL and RET; and `symbols`, which prints the assembler's table of labels.
   Tasks can give a list or a string to a row of cells in alt (`{ list: [5, 2, 9] }`, `{ msg: 'Hi' }`), what was typed
   (`{ typed: 'abc' }`), and `bytes`, the bytes a program must assemble to. */
var CW3_LIST = 'list: DATA 3, 9, 4, 7';
var CW3_WALK = 'LOADI list\nSTORE B\nloop: LOAD n\nJUMPZ done\nSUBI 1\nSTORE n';
var CW3_MAX = 'n: DATA 5\nmax: DATA 0';
var CW3_MAXL = 'list: DATA 12, 40, 7, 40, 31';
var CW3_MAX1 = CW3_WALK + '\nLOAD max\nCMP (B)\nJUMPNC next\nLOAD (B)\nSTORE max\nOUT\nnext: INC B\nJUMP loop\ndone: HALT\n' + CW3_MAX + '\n' + CW3_MAXL;
var CW3_MAX2 = CW3_WALK + '\nLOAD max\nCMP (B)\nJUMPNC next\nLOAD (B)\nSTORE max\nnext: INC B\nJUMP loop\ndone: LOAD max\nOUT\nHALT\n' + CW3_MAX + '\n' + CW3_MAXL;
var CW3_MAX3 = CW3_WALK + '\nLOAD max\nCMP (B)\nJUMPNC next\nLOAD (B)\nSTORE max\nLOAD B\nSTORE at\nnext: INC B\nJUMP loop\ndone: LOAD max\nOUT\nLOAD at\nSUBI list\nOUT\nHALT\n' + CW3_MAX + '\nat: DATA 0\n' + CW3_MAXL;
var CW3_ECHO = 'loop: LOAD keys\nJUMPZ done\nSTORE screen\nJUMP loop\ndone: HALT';
var CW3_UP2 = 'loop: LOAD keys\nJUMPZ done\nANDI 0b11011111\nSTORE screen\nJUMP loop\ndone: HALT';
var CW3_UP3 = 'loop: LOAD keys\nJUMPZ done\nCMPI "a"\nJUMPLT show\nCMPI "z"\nJUMPGT show\nANDI 0b11011111\nshow: STORE screen\nJUMP loop\ndone: HALT';
var CW3_DIGIT = 'digit: ADDI "0"\nSTORE screen\nRET';
var CW3_NUM1 = 'LOAD n\nCALL digit\nHALT\n' + CW3_DIGIT + '\nn: DATA 7';
var CW3_NUM2 = 'LOADI 0\nSTORE B\nLOAD n\ntens: CMPI 10\nJUMPC ones\nSUBI 10\nINC B\nJUMP tens\nones: PUSH\nLOAD B\nCALL digit\nPOP\nCALL digit\nHALT\n' + CW3_DIGIT + '\nn: DATA 47';
var CW3_NUM3 = 'LOADI 10\nPUSH\nsplit: LOADI 0\nSTORE B\nLOAD n\ntens: CMPI 10\nJUMPC ones\nSUBI 10\nINC B\nJUMP tens\nones: PUSH\nLOAD B\nSTORE n\nJUMPNZ split\nshow: POP\nCMPI 10\nJUMPZ done\nCALL digit\nJUMP show\ndone: HALT\n' + CW3_DIGIT + '\nn: DATA 147';
var CW3_ORDER = 'order: INC B\nLOAD (B)\nDEC B\nCMP (B)\nJUMPNC fine\nPUSH\nLOAD (B)\nINC B\nSTORE (B)\nDEC B\nPOP\nSTORE (B)\nfine: RET';
var CW3_SORTL = 'list: DATA 9, 4, 7, 1, 5';
var CW3_SORT1 = 'LOADI list\nSTORE B\nCALL order\nHALT\n' + CW3_ORDER + '\n' + CW3_SORTL;
var CW3_SORT2 = 'LOAD n\nSUBI 1\nSTORE left\nLOADI list\nSTORE B\npass: CALL order\nINC B\nLOAD left\nSUBI 1\nSTORE left\nJUMPNZ pass\nHALT\n' + CW3_ORDER + '\nn: DATA 5\nleft: DATA 0\n' + CW3_SORTL;
var CW3_SORT3 = 'LOAD n\nSTORE times\nouter: LOAD times\nSUBI 1\nJUMPZ done\nSTORE times\nSTORE left\nLOADI list\nSTORE B\npass: CALL order\nINC B\nLOAD left\nSUBI 1\nSTORE left\nJUMPNZ pass\nJUMP outer\ndone: HALT\n' + CW3_ORDER + '\nn: DATA 5\ntimes: DATA 0\nleft: DATA 0\n' + CW3_SORTL;
COURSE_CW.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'cw9', title: 'Lists in memory',
    lessons: [
      {
        id: 'cw9l1', title: 'A register that points', blurb: 'Addresses as numbers, and the cell B points at',
        steps: [
          { t: 'learn', h: 'A row of numbers',
            md: 'So far each cell has had a label of its own. A list is many numbers side by side, and `DATA` can take them all at once: `DATA 3, 9, 4, 7` puts them in four cells in a row. The label names the first.\n\nThe listing shows where each one goes. `list` is address 6, so the 3 is in cell 6, the 9 in cell 7, and so on. `LOAD list` loads only the first.',
            code: 'listing\nLOAD list\nOUT\nHALT\n' + CW3_LIST },
          { t: 'choice', q: '`list: DATA 3, 9, 4, 7` starts at address 20. Which address holds the 7?',
            opts: ['23', '27', '20', '24'], a: 0,
            why: 'One cell each, side by side: the 3 is at 20, the 9 at 21, the 4 at 22 and the 7 at 23.' },
          { t: 'learn', h: 'The cell B points at', fig: 'cw-pointer',
            md: 'To work through a list, a program needs to know where it’s got to. Keep the address in B: `LOADI list` loads the address, and `STORE B` puts it in B. Now B points at the list.\n\n`LOAD (B)` loads the cell whose address is in B. The brackets mean “the cell at”. This is called indirect addressing, and a register holding an address is called a pointer. `INC B` moves it on to the next cell. Step through it to watch B.',
            code: 'LOADI list\nSTORE B\nLOAD (B)\nOUT\nINC B\nLOAD (B)\nOUT\nHALT\n' + CW3_LIST },
          { t: 'choice', q: 'B holds 21, and cell 21 holds 9. What do `LOAD B` and `LOAD (B)` each put in A?',
            opts: ['`LOAD B` puts 21, and `LOAD (B)` puts 9', '`LOAD B` puts 9, and `LOAD (B)` puts 21', 'Both of them put 9 in A', 'Both of them put 21 in A'], a: 0,
            why: '`LOAD B` copies the register itself, which is an address. `LOAD (B)` follows the address to the cell, and copies what’s there.' },
          { t: 'learn', h: 'The fourth way to find a number',
            md: 'Level 2 split the opcode into what to do and where the number comes from: 0 for a cell, 16 for the instruction itself, 32 for register B. It kept 48 for this. `LOAD (B)` is 1 + 48, which is 49.\n\nReal CPUs write it in their own ways. x86 puts the register in square brackets, `[rbx]`, and so does Arm, `[x1]`. The Motorola 68000 used round ones, `(a0)`, as the workbench does, and so does the GNU tools’ usual way of writing x86, `(%rbx)`.',
            code: 'listing\nLOADI x\nSTORE B\nLOAD x\nLOADI 5\nLOAD B\nLOAD (B)\nHALT\nx: DATA 7' },
          { t: 'learn', h: 'Counting from 0',
            md: 'An address is a number, so a program can work one out. The first number in `list` is at `list`, the next at `list` + 1, and the one after at `list` + 2. So the number in position i is at `list` + i, if the first is position 0.\n\nThat’s why programmers count from 0. In C, Python and JavaScript, the first item of a list is item 0: the number says how far it is from the start. This loads item 2, the 4.',
            code: 'LOADI list\nADDI 2\nSTORE B\nLOAD (B)\nOUT\nHALT\n' + CW3_LIST },
          { t: 'type', q: 'A list starts at address 40. At which address is item 3, counting from 0?', answers: ['43'],
            why: 'Item 0 is at 40, item 1 at 41, item 2 at 42 and item 3 at 43: the start, plus the position.' },
          { t: 'spot', q: 'This should print the first number in the list, but it prints 10. Which line is wrong?',
            code: 'LOADI list\nSTORE B\nLOAD B\nOUT\nHALT\n' + CW3_LIST, a: 3,
            why: '`LOAD B` copies the address itself, and the list starts at address 10. `LOAD (B)` follows the address to the cell, which holds 3.' },
          { t: 'code', q: 'Print the number in `list` at position `i`, counting from 0. Reach it through B.',
            starter: 'HALT\ni: DATA 2\n' + CW3_LIST, cells: [], alt: [{ i: 0 }, { i: 3 }, { i: 1, list: [8, 6, 5, 2] }],
            must: [[/\(\s*B\s*\)/, 'Reach the number through B, with `LOAD (B)`.']],
            hint: 'Work out the address: `LOADI list`, then `ADD i`, which adds what’s in `i`. `STORE B`, then `LOAD (B)` and `OUT`, all before the `HALT`.',
            sol: 'LOADI list\nADD i\nSTORE B\nLOAD (B)\nOUT\nHALT\ni: DATA 2\n' + CW3_LIST,
            why: 'That’s what `list[i]` means in almost every programming language: the start of the list, plus `i`, and the cell at that address.' }
        ]
      },
      {
        id: 'cw9l2', title: 'Walking a list', blurb: 'A loop, a pointer, and where to stop',
        steps: [
          { t: 'learn', h: 'A loop that walks',
            md: 'Put a pointer and a loop together, and a program can visit every number in a list. B starts at the first. Each time round, `LOAD (B)` gets the number, and `INC B` moves on.\n\nMemory doesn’t say where a list ends, so the program has to know. Here `n` says how many numbers there are, and counts down to 0, just as Level 1’s loops did.',
            code: CW3_WALK + '\nLOAD (B)\nOUT\nINC B\nJUMP loop\ndone: HALT\nn: DATA 4\n' + CW3_LIST },
          { t: 'choice', q: 'Why does the loop need `n`?',
            opts: ['Nothing in memory marks where the list stops', '`INC B` can only go round four times', 'The list would be lost without a count', 'B can’t hold an address bigger than `n`'], a: 0,
            why: 'After the 7 comes whatever is in the next cell, and the CPU can’t tell it from the list. The program has to carry the length itself, or mark the end with a number that can’t be in the list.' },
          { t: 'order', q: 'Put the middle of the walk in order: print the number B points at, move on, and go round again.',
            lines: ['LOAD (B)', 'OUT', 'INC B', 'JUMP loop'],
            why: 'Load the number, print it, move B to the next cell, then back to the top, where `n` decides whether there’s another.' },
          { t: 'learn', h: 'Writing as you go',
            md: '`STORE (B)` goes the other way: it stores A into the cell B points at. So a walk can change a list as it goes. This one doubles every number, in place: `LOAD (B)`, then `ADD (B)` adds the same number again, then `STORE (B)` puts the answer back where it came from.\n\nThe memory under the output shows the list afterwards.',
            code: CW3_WALK + '\nLOAD (B)\nADD (B)\nSTORE (B)\nINC B\nJUMP loop\ndone: HALT\nn: DATA 4\n' + CW3_LIST },
          { t: 'choice', q: 'B holds 30, and A holds 5. What does `STORE (B)` change?',
            opts: ['Cell 30 now holds 5', 'B now holds 5', 'Cell 5 now holds 30', 'A now holds 30'], a: 0,
            why: 'The brackets mean the cell at the address in B. B itself still holds 30, and A still holds 5.' },
          { t: 'learn', h: 'Off the end',
            md: 'Here `n` says 6, but the list holds 4 numbers. The loop carries straight on into the next cells, which belong to `pin`, and prints them. Nothing stops it: not the workbench, and not a real CPU.\n\nReading or writing past the end of a list is one of the most common causes of security holes. In 2014 a bug like this in OpenSSL, called Heartbleed, let anyone read up to 64 kilobytes of a server’s memory at a time, passwords and keys included. Languages such as Python check every position, and stop the program with an error instead.',
            code: CW3_WALK + '\nLOAD (B)\nOUT\nINC B\nJUMP loop\ndone: HALT\nn: DATA 6\n' + CW3_LIST + '\npin: DATA 42, 17' },
          { t: 'spot', q: 'This should print 3, 9, 4 and 7, but it prints 3, 2, 0 and 0. Which line is wrong?',
            code: CW3_WALK + '\nLOAD (B)\nOUT\nDEC B\nJUMP loop\ndone: HALT\nn: DATA 4\n' + CW3_LIST, a: 9,
            why: '`DEC B` moves B back a cell each time, into whatever comes before the list: here `n`, then the bytes of the program’s last instruction. `INC B` moves it on to the next number.' },
          { t: 'type', q: 'A walk starts with B at 30, and `n` is 5. Each pass does `INC B` once. What does B hold when the loop ends?', answers: ['35'],
            why: 'Five passes add 1 each: 30 + 5. B ends just past the list, at the first cell after it.' },
          { t: 'code', q: 'Add up the `n` numbers in `list`. Print the total, and store it in `total`.',
            starter: 'HALT\nn: DATA 4\ntotal: DATA 0\n' + CW3_LIST, cells: ['total'], alt: [{ list: [10, 20, 30, 40] }, { n: 2, list: [5, 6, 99, 99] }, { n: 0 }],
            must: [[/\(\s*B\s*\)/, 'Walk the list with B, and add each number with `ADD (B)`.']],
            hint: 'The walk from the first card, with `LOAD total`, `ADD (B)` and `STORE total` in place of `LOAD (B)` and `OUT`. At `done`, `LOAD total`, then `OUT` and `HALT`.',
            sol: CW3_WALK + '\nLOAD total\nADD (B)\nSTORE total\nINC B\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\n' + CW3_LIST,
            why: 'A count, a pointer and a running total: that’s the shape of nearly every loop over a list, in every language.' }
        ]
      },
      {
        id: 'cw9l3', title: 'Build: the largest in a list', blurb: 'Three stages: each new largest, the largest at the end, and where it was', build: true,
        steps: [
          { t: 'learn', h: 'Keep the best so far',
            md: 'To find the largest number in a list, walk it once, keeping the largest seen so far in a cell, `max`. Each number either beats it, and takes its place, or doesn’t. When the walk ends, `max` holds the answer.\n\n`max` starts at 0, so the first number above 0 beats it. This build has three stages, and your program carries over.' },
          { t: 'code', q: 'Stage 1. Walk `list`, and each time a number is larger than `max`, put it in `max` and print it.',
            starter: 'HALT\n' + CW3_MAX + '\n' + CW3_MAXL, cells: [], alt: [{ list: [5, 3, 8, 8, 9] }, { list: [200, 100, 50, 25, 1] }, { list: [0, 0, 0, 0, 1] }, { n: 3, list: [1, 2, 3, 4, 5] }],
            nudge: 'It’s the walk from the last lesson. Inside it, compare `max` with the number B points at: `CMP (B)` sets C when `max` is the smaller.',
            hint: 'The walk’s top six lines, then `LOAD max`, `CMP (B)` and `JUMPNC next`. Then `LOAD (B)`, `STORE max` and `OUT`. Then `next: INC B`, `JUMP loop` and `done: HALT`.',
            sol: CW3_MAX1 },
          { t: 'code', carry: true, q: 'Stage 2. Now print only the largest, once, when the walk is done.',
            starter: CW3_MAX1 + '\n', cells: [], alt: [{ list: [5, 3, 8, 8, 9] }, { list: [200, 100, 50, 25, 1] }, { list: [0, 0, 0, 0, 0] }, { n: 2, list: [1, 2, 3, 4, 5] }],
            nudge: 'The loop stays as it is. Only the printing moves, to after the loop.',
            hint: 'Take out the `OUT` after `STORE max`. At `done`, put `LOAD max` and `OUT` before the `HALT`.',
            sol: CW3_MAX2 },
          { t: 'code', carry: true, q: 'Stage 3. Print where the largest is, as well: after it, print its position in the list, counting from 0. If it comes more than once, give the first. Each list has a number above 0.',
            starter: CW3_MAX2 + '\n', cells: [], alt: [{ list: [1, 2, 3, 4, 5] }, { list: [9, 1, 9, 1, 9] }, { list: [255, 0, 0, 0, 0] }, { n: 2, list: [3, 7, 9, 9, 9] }],
            nudge: 'When a number takes over `max`, B is pointing at it. Keep that address in a cell. Its position is how far it is from the start of the list.',
            hint: 'After `STORE max`, add `LOAD B` and `STORE at`, with a cell `at: DATA 0`. At `done`, after printing `max`, `LOAD at`, `SUBI list` and `OUT`.',
            sol: CW3_MAX3,
            why: 'Because the jump skips a number that only ties with `max`, the first of two equal numbers is the one kept. Python’s `max()` and its `index()` both give the first, too.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'cw10', title: 'Text, the screen and the keyboard',
    lessons: [
      {
        id: 'cw10l1', title: 'Strings', blurb: 'Text as bytes, with a 0 at the end',
        steps: [
          { t: 'learn', h: 'Text in memory',
            md: 'Text is a list too: one byte for each character, in ASCII. `DATA "Hi!"` puts 72, 105 and 33 in three cells in a row. A row of characters like this is called a string.\n\nThe listing shows the bytes, and the memory under it shows them as text again.',
            code: 'listing\nHALT\nmsg: DATA "Hi!"' },
          { t: 'choice', q: 'In ASCII, A is 65 and a is 97. Which bytes does `DATA "OK"` put in memory?',
            opts: ['79 and 75', '111 and 107', '15 and 11', 'A single byte, 79'], a: 0,
            why: 'O is 65 + 14, which is 79, and K is 65 + 10, which is 75. Small letters would be 32 more.' },
          { t: 'learn', h: 'Where a string ends',
            md: 'A string can be any length, so programs need to know where it stops. C, and many systems since, put a byte of 0 straight after the last character. 0 is never a character anyone prints, so it’s safe as a marker: a null-terminated string.\n\nA walk can then stop at the 0, with no count. `LOAD (B)` sets Z when it loads a 0, so `JUMPZ` is the test.',
            code: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nOUT\nINC B\nJUMP loop\ndone: HALT\nmsg: DATA "Hi!", 0' },
          { t: 'order', q: 'Put the walk in order: load the character, stop at the 0, print it, move on, and go round.',
            lines: ['loop: LOAD (B)', 'JUMPZ done', 'OUT', 'INC B', 'JUMP loop'],
            why: 'The test comes straight after the load, before anything is printed, so the 0 itself is never printed.' },
          { t: 'learn', h: 'Or keep the length',
            md: 'The other way is to keep the length with the string. Turbo Pascal, in the 1980s, kept it in the byte just before the first character, which is why its strings held 255 characters at most. Python and JavaScript keep the length too, in a number big enough for any string.\n\nA 0 at the end costs one byte, but finding the length means walking the whole string. A length kept alongside is there at once.' },
          { t: 'choice', q: 'Why can’t a C string hold a byte of 0 in the middle?',
            opts: ['Anything that walks it would stop at that 0', 'A byte of 0 is too small to be stored', 'C puts a 0 after every character itself', 'The 0 would be printed as a space instead'], a: 0,
            why: 'The first 0 is taken as the end, so everything after it is lost to any code that walks the string.' },
          { t: 'learn', h: 'Characters in instructions',
            md: 'A character in quotes is its ASCII code, wherever a number can go: `CMPI "A"` compares A with 65. That’s far easier to read than the number.\n\nThis checks whether `ch` is a capital: not below `"A"`, and not above `"Z"`. `JUMPGT` jumps if A was greater, and `JUMPLE` if it was less or equal. With `JUMPLT` and `JUMPGE` from Level 2, every comparison has its jump. They read numbers as signed, which is fine here: every ASCII code is below 128.',
            code: 'LOAD ch\nCMPI "A"\nJUMPLT no\nCMPI "Z"\nJUMPGT no\nOUT\nno: HALT\nch: DATA "Q"' },
          { t: 'type', q: 'How many bytes does `DATA "cat", 0` take?', answers: ['4', 'four'],
            why: 'One for each of the three letters, and one for the 0 that marks the end.' },
          { t: 'code', q: 'Print the length of the string in `msg`: the number of characters before its 0.',
            starter: 'HALT\nmsg: DATA "Hello, world", 0', cells: [], alt: [{ msg: 'Hi' }, { msg: '' }, { msg: 'Loop' }],
            must: [[/\(\s*B\s*\)/, 'Walk the string with B, and `LOAD (B)`.']],
            hint: 'Walk to the 0 with B: `loop: LOAD (B)`, `JUMPZ done`, `INC B` and `JUMP loop`. At the end, B points at the 0, so `done: LOAD B`, `SUBI msg` and `OUT` give how far it went.',
            sol: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nINC B\nJUMP loop\ndone: LOAD B\nSUBI msg\nOUT\nHALT\nmsg: DATA "Hello, world", 0',
            why: 'Where the 0 is, take away where the string starts: that’s how C’s `strlen` is often written. A count in a cell works just as well.' }
        ]
      },
      {
        id: 'cw10l2', title: 'The screen and the keyboard', blurb: 'Devices at memory addresses',
        steps: [
          { t: 'learn', h: 'A device at an address',
            md: '`OUT` is the workbench’s own shortcut for printing a number. A real computer mostly talks to its screen, keyboard and other devices the way it talks to memory: some addresses lead to a device instead of a cell. Storing to one of them sends the byte to the device. This is called memory-mapped input and output.\n\nOn the workbench, address 255 is wired to a screen, and the name `screen` stands for it. Each byte stored there appears as a character.',
            code: 'LOADI "H"\nSTORE screen\nLOADI "i"\nSTORE screen\nHALT' },
          { t: 'choice', q: 'A program stores 72 at the screen’s address. What happens?',
            opts: ['An H appears, and no cell keeps the 72', 'Cell 255 keeps 72 until the screen asks', '72 appears on the screen, as a number', 'Nothing, until the program ends'], a: 0,
            why: 'The address leads to the screen, not to a cell. The byte goes straight to the device, and 72 is H in ASCII.' },
          { t: 'learn', h: 'Showing a string',
            md: 'To show a string, walk it and store each character to `screen`, stopping at the 0. This is how text reached the screen on many early computers, and in small devices today.',
            code: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nSTORE screen\nINC B\nJUMP loop\ndone: HALT\nmsg: DATA "Hello!", 0' },
          { t: 'learn', h: 'The keyboard',
            md: 'Address 254 is the keyboard, called `keys`. Loading from it gives the code of the next key that was typed, and 0 when there are none left. A line such as `typed "ok"` says what was typed.\n\nLoading from a device isn’t like loading from memory. A cell gives the same number every time. Each load from `keys` takes one key away, and the next load gets the next. This program shows each key as it comes.',
            code: 'typed "ok"\n' + CW3_ECHO },
          { t: 'choice', q: 'A program does `LOAD keys` twice in a row, and `cat` was typed. What does the second load give?',
            opts: ['97, the code for a', '99, the code for c, again', '0, as the key was used up', '3, the number of keys typed'], a: 0,
            why: 'The first load took the c. Each load takes the next key, so the second gives the a, which is 97.' },
          { t: 'learn', h: 'Waiting for a key',
            md: 'A real keyboard gives nothing until someone presses a key. A program that waits for one loads from it again and again until a key arrives. That’s called polling, and while it polls, the CPU can do nothing else.\n\nReal devices usually have a second address beside the data, a status register, with a bit that says whether anything has arrived. The 16550 serial chip in older PCs has one. The workbench keeps it simple: everything typed is already waiting, and 0 means it has run out. Unit 11 meets the better way to wait.' },
          { t: 'learn', h: 'A map of memory', fig: 'cw-map',
            md: 'Every computer has a memory map: which addresses are memory, and which are devices. On the workbench, the program sits at the bottom, from address 0, and the screen and keyboard sit at the very top.\n\nOn real chips the devices get whole ranges of addresses. The RP2040 chip on a Raspberry Pi Pico sets its output pins through a register at address `0xd0000010`. Arm and RISC-V chips reach every device this way. x86 chips have separate `in` and `out` instructions as well, with port numbers of their own.' },
          { t: 'spot', q: 'This should show what was typed, but nothing appears. Which line is wrong?',
            code: 'typed "ok"\nloop: LOAD keys\nJUMPZ done\nSTORE keys\nJUMP loop\ndone: HALT', a: 4,
            why: 'Storing to the keyboard does nothing. Each character should go to `screen`.' },
          { t: 'code', q: 'Show what was typed on the screen, with every space shown as `_`.', setup: 'typed "to be or not"',
            starter: '', alt: [{ typed: 'a b c' }, { typed: '' }, { typed: 'none' }],
            must: [[/\bkeys\b/, 'Read each key from `keys`.'], [/\bscreen\b/, 'Show each character by storing it to `screen`.']],
            hint: '`loop: LOAD keys` and `JUMPZ done`. Then `CMPI " "` and `JUMPNZ show`, and `LOADI "_"` for the space. Then `show: STORE screen`, `JUMP loop`, and `done: HALT`.',
            sol: 'loop: LOAD keys\nJUMPZ done\nCMPI " "\nJUMPNZ show\nLOADI "_"\nshow: STORE screen\nJUMP loop\ndone: HALT' }
        ]
      },
      {
        id: 'cw10l3', title: 'Build: capitals', blurb: 'Three stages: echo the keys, shout everything, then letters only', build: true,
        steps: [
          { t: 'learn', h: 'Typing in, shouting out',
            md: 'This build reads what was typed and shows it in capitals. In ASCII, a small letter is its capital with the bit worth 32 switched on, as Level 2 showed: `ANDI 0b11011111` switches it off.\n\nBut that bit is in other characters too, and switching it off turns a space, 32, into 0. So the last stage changes small letters only. Your program carries over from stage to stage.' },
          { t: 'code', q: 'Stage 1. Show on the screen everything that was typed, one key at a time, until `keys` gives 0.', setup: 'typed "Hello, world!"',
            starter: '', alt: [{ typed: 'abc' }, { typed: '' }, { typed: 'Loop 3' }],
            must: [[/\bkeys\b/, 'Read each key from `keys`.'], [/\bscreen\b/, 'Show each one by storing it to `screen`.']],
            nudge: 'A loop: load a key, stop if it’s 0, store it to the screen, and go round.',
            hint: '`loop: LOAD keys`, `JUMPZ done`, `STORE screen` and `JUMP loop`, then `done: HALT`.',
            sol: CW3_ECHO },
          { t: 'code', carry: true, q: 'Stage 2. Here only letters are typed. Show them all as capitals.', setup: 'typed "hello"',
            starter: CW3_ECHO + '\n', alt: [{ typed: 'abc' }, { typed: 'LoOp' }, { typed: 'XyZ' }],
            nudge: 'Switch off the bit worth 32 between loading the key and storing it.',
            hint: 'Put `ANDI 0b11011111` after `JUMPZ done`, before `STORE screen`.',
            sol: CW3_UP2 },
          { t: 'code', carry: true, q: 'Stage 3. Now anything can be typed. Change only the small letters, from `"a"` to `"z"`, and show everything else just as it came.', setup: 'typed "Hi, Bob!"',
            starter: CW3_UP2 + '\n', alt: [{ typed: 'a to z' }, { typed: 'Zoo 7!' }, { typed: '{yes}`' }, { typed: '' }],
            nudge: 'Compare with `"a"` and with `"z"`. A character below the one or above the other jumps straight to the `STORE`.',
            hint: 'After `JUMPZ done`: `CMPI "a"` and `JUMPLT show`, then `CMPI "z"` and `JUMPGT show`. Label the `STORE screen` line `show:`.',
            sol: CW3_UP3,
            why: 'That’s what C’s `toupper` does in its plain setting: small letters a to z change, and every other byte is left alone. Languages other than English need more than this, which is why Unicode has tables for it.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'cw11', title: 'The stack and subroutines',
    lessons: [
      {
        id: 'cw11l1', title: 'The stack', blurb: 'Last in, first out',
        steps: [
          { t: 'learn', h: 'A pile of plates',
            md: 'The stack is a part of memory used like a pile of plates. `PUSH` puts what’s in A on the top. `POP` takes the top one off, back into A.\n\nThe last thing pushed is the first thing popped: last in, first out. So this pushes 1, 2 and 3, and prints them as 3, 2 and 1.',
            code: 'LOADI 1\nPUSH\nLOADI 2\nPUSH\nLOADI 3\nPUSH\nPOP\nOUT\nPOP\nOUT\nPOP\nOUT\nHALT' },
          { t: 'choice', q: 'A program pushes 5, then pushes 8, then pops. What does A hold?',
            opts: ['8', '5', '13', '0'], a: 0,
            why: 'The 8 went on last, so it’s on top, and it comes off first. The 5 is still on the stack, under where the 8 was.' },
          { t: 'learn', h: 'SP, the stack pointer', fig: 'cw-stack',
            md: 'The stack has a register of its own, SP, the stack pointer, which holds the address of the top item. The stack sits at the top of memory, just under the keyboard and screen, and grows down.\n\nSP starts at 254, just above the stack, because nothing is on it yet. `PUSH` takes 1 from SP, then stores A in the cell SP points at. `POP` loads A from that cell, then adds 1 to SP. The trace has a column for SP.',
            code: 'trace\nLOADI 5\nPUSH\nLOADI 8\nPUSH\nPOP\nHALT' },
          { t: 'type', q: 'SP holds 254. A program does three `PUSH`es. What does SP hold now?', answers: ['251'],
            why: 'Each `PUSH` takes 1 from SP: 253, 252, then 251. The top item is in cell 251.' },
          { t: 'learn', h: 'Turning things round',
            md: 'Because the last in is the first out, a stack turns things round. This pushes each letter of a string, then pops them all, showing each on the screen.\n\nIt pushes a 0 first, under everything else. When `POP` brings the 0 back, every letter has come off. `POP` sets Z and N, as `LOAD` does, so `JUMPZ` can test it.',
            code: 'LOADI 0\nPUSH\nLOADI msg\nSTORE B\nfill: LOAD (B)\nJUMPZ empty\nPUSH\nINC B\nJUMP fill\nempty: POP\nJUMPZ done\nSTORE screen\nJUMP empty\ndone: HALT\nmsg: DATA "stressed", 0' },
          { t: 'choice', q: 'In the program that turns a string round, why is a 0 pushed before the letters?',
            opts: ['So the popping loop knows when the letters run out', 'So the string ends with a 0 when it’s popped', 'So that SP starts at the right address', 'So that the first letter comes out last'], a: 0,
            why: 'The 0 sits under every letter. When it comes off, there’s nothing left of the string, and the loop stops.' },
          { t: 'learn', h: 'Nothing to POP', oops: true,
            md: 'Every `POP` takes back something that a `PUSH` put there. This program pushes once and pops twice, and the workbench stops it at the second.\n\nA real CPU wouldn’t stop. It would load whatever was in the cell above, and the program would carry on with a wrong number, which is a far harder bug to find.',
            code: 'LOADI 1\nPUSH\nPOP\nPOP\nHALT' },
          { t: 'spot', q: 'This should print 9 and then 7. One line is wrong. Which?',
            code: 'LOADI 7\nPUSH\nLOADI 9\nPUSH\nPOP\nOUT\nPUSH\nOUT\nHALT', a: 7,
            why: 'The second number has to come off the stack too, so it needs `POP`. `PUSH` puts the 9 back on, and prints 9 again.' },
          { t: 'code', q: 'Swap the numbers in `x` and `y`, keeping one of them on the stack on the way. Level 1 used a spare cell for this, and Level 2 used B.',
            starter: 'HALT\nx: DATA 3\ny: DATA 8', cells: ['x', 'y'], alt: [{ x: 5, y: 1 }, { x: 0, y: 200 }],
            must: [[/\bPUSH\b/i, 'Keep one of the numbers on the stack, with `PUSH`.'], [/\bPOP\b/i, 'Take it back off the stack with `POP`.']],
            mustNot: [[/\bB\b/, 'Use the stack this time, not register B.']],
            hint: '`LOAD x` and `PUSH`. Then `LOAD y` and `STORE x`. Last, `POP` and `STORE y`.',
            sol: 'LOAD x\nPUSH\nLOAD y\nSTORE x\nPOP\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8' }
        ]
      },
      {
        id: 'cw11l2', title: 'Subroutines', blurb: 'CALL, RET, and the way back on the stack',
        steps: [
          { t: 'learn', h: 'A piece you use twice',
            md: 'Many programs do the same job in several places. Rather than copy it each time, write it once as a subroutine, and `CALL` it by its label. `RET`, short for return, goes back to the line after the `CALL`.\n\nThis subroutine, `digit`, shows the digit in A on the screen: it adds the code for `"0"`, 48, and stores the answer to `screen`. The program calls it twice. Notice the `HALT` before it.',
            code: 'LOADI 4\nCALL digit\nLOADI 2\nCALL digit\nHALT\n' + CW3_DIGIT },
          { t: 'learn', h: 'How RET knows the way back',
            md: 'A subroutine can be called from anywhere, so it can’t know where to go back to. `CALL` leaves the address on the stack: it pushes the address of the next instruction, then jumps. `RET` pops that address into PC.\n\nIn the trace, the `CALL` at address 2 pushes 4, and SP goes down to 253. The `RET` takes the 4 off, and the program carries on at 4.',
            code: 'trace\nLOADI 3\nCALL twice\nOUT\nHALT\ntwice: STORE t\nADD t\nRET\nt: DATA 0' },
          { t: 'choice', q: 'What does `CALL` put on the stack?',
            opts: ['The address of the instruction just after it', 'The address of the subroutine it jumps to', 'Whatever is in A, to keep it safe', 'The address of the `CALL` itself'], a: 0,
            why: 'That’s where the program must carry on afterwards. `RET` pops it into PC.' },
          { t: 'learn', h: 'Running into a subroutine', oops: true,
            md: 'This program has lost its `HALT`. After the `CALL` comes back, the CPU carries on into the subroutine a second time, as if it were the next part of the program. It adds 48 to A again and shows a d. Then it reaches `RET` with no `CALL` behind it, and nothing on the stack to go back to.',
            code: 'LOADI 4\nCALL digit\n' + CW3_DIGIT },
          { t: 'learn', h: 'Numbers in, answers out',
            md: 'A subroutine needs to be told what to work on, and to hand back its answer. The usual way is to agree on registers: here the number goes in in A, and the answer comes back in A.\n\nReal systems write the agreement down, as a calling convention. On x86-64 Linux and macOS, the first number goes in a register called `rdi`, and the answer comes back in `rax`. On 64-bit Arm, both are `x0`. A compiler sticks to the convention, so that code from different places fits together.',
            code: 'LOADI 7\nCALL triple\nOUT\nLOADI 20\nCALL triple\nOUT\nHALT\ntriple: STORE B\nADD B\nADD B\nRET' },
          { t: 'type', q: 'The main program calls a subroutine `a`, and `a` calls another, `b`. While `b` runs, how many return addresses are on the stack?', answers: ['2', 'two'],
            why: 'One for the way back into the main program, and one for the way back into `a`. `b` returns first, then `a`.' },
          { t: 'learn', h: 'Calls inside calls',
            md: 'Because the way back is on the stack, a subroutine can call another, and that one another, and each `RET` takes off the right address. A subroutine can even call itself. Each call nests inside the last, and the stack grows by one address each time.\n\nx86 chips do it exactly like this. Arm chips put the return address in a register first, the link register, and a subroutine that makes calls of its own pushes it onto the stack.' },
          { t: 'learn', h: 'Interrupts, in outline',
            md: 'Polling wastes the CPU. Real computers let a device interrupt: it raises a signal on a wire into the CPU. Between instructions, the CPU checks it. If it’s raised, the CPU saves PC and the flags, on the stack on many chips, and jumps to an interrupt handler, whose address it finds in a table kept for it. The handler deals with the device, then returns with a special instruction, `iret` on x86 and `RTI` on the 6502, which puts them back.\n\nThe program that was interrupted never knows. A timer interrupts many times a second, and that’s how an operating system shares the CPU between programs. The tiny CPU has no interrupts.' },
          { t: 'choice', q: 'An interrupt handler uses A and B. Why must it put them back as they were before it returns?',
            opts: ['The interrupted program still needs what was in them', 'The CPU can’t return while A or B holds a number', 'The next interrupt would find them full', '`iret` checks them before it will go back'], a: 0,
            why: 'The interrupt could come between any two instructions, and the program has no idea it happened. So the handler pushes anything it changes at the start, and pops it all back at the end.' },
          { t: 'code', q: 'Write a subroutine `show` that shows on the screen the string that B points at, up to its 0. Then use it to show `a`, and then `b`.',
            starter: 'HALT\na: DATA "Hello, ", 0\nb: DATA "world", 0', alt: [{ a: 'Hi ', b: 'there' }, { a: '', b: 'x' }],
            must: [[/\bCALL\b[\s\S]*\bCALL\b/i, 'Call your subroutine twice, once for each string.'], [/\bRET\b/i, 'End the subroutine with `RET`.']],
            hint: '`LOADI a`, `STORE B` and `CALL show`, then the same for `b`, then `HALT`. The subroutine: `show: LOAD (B)`, `JUMPZ back`, `STORE screen`, `INC B` and `JUMP show`, then `back: RET`.',
            sol: 'LOADI a\nSTORE B\nCALL show\nLOADI b\nSTORE B\nCALL show\nHALT\nshow: LOAD (B)\nJUMPZ back\nSTORE screen\nINC B\nJUMP show\nback: RET\na: DATA "Hello, ", 0\nb: DATA "world", 0',
            why: 'Pass a pointer, and one subroutine works for any string. C’s `puts` does this job, and adds a new line at the end.' }
        ]
      },
      {
        id: 'cw11l3', title: 'Build: showing a number', blurb: 'Three stages: one digit, two digits, then any byte', build: true,
        steps: [
          { t: 'learn', h: 'From a number to digits',
            md: 'A screen shows characters, not numbers. To show 147, a program has to show a 1, a 4 and a 7. Finding the digits means finding how many 10s there are and what’s left over, and the tiny CPU can’t divide, so it takes 10 away again and again, as Level 1 multiplied by adding.\n\nEvery language does this job whenever it prints a number, with a real division. This build has three stages, and your program carries over.' },
          { t: 'code', q: 'Stage 1. Write a subroutine `digit` that shows the digit in A, 0 to 9, on the screen. Use it to show `n`.',
            starter: 'HALT\nn: DATA 7', alt: [{ n: 0 }, { n: 9 }, { n: 3 }],
            must: [[/\bCALL\b/i, 'Show the digit by calling your subroutine, with `CALL digit`.'], [/\bRET\b/i, 'End the subroutine with `RET`.']],
            nudge: 'The code for the character `"0"` is 48, and the digits follow it in order. So a digit’s character is the digit plus `"0"`.',
            hint: '`LOAD n`, `CALL digit` and `HALT`. Then `digit: ADDI "0"`, `STORE screen` and `RET`.',
            sol: CW3_NUM1 },
          { t: 'code', carry: true, q: 'Stage 2. Now `n` can be up to 99. Count in B how many 10s can be taken away, and show that digit, then the one that’s left. A number below 10 shows a 0 first: 5 shows as 05.',
            starter: CW3_NUM1 + '\n', alt: [{ n: 5 }, { n: 90 }, { n: 99 }, { n: 10 }],
            nudge: 'Showing the tens digit needs A, but what’s left over is in A. Push it while the tens are shown, and pop it afterwards.',
            hint: 'Start with `LOADI 0`, `STORE B` and `LOAD n`. Then `tens: CMPI 10`, `JUMPC ones`, `SUBI 10`, `INC B` and `JUMP tens`. Then `ones: PUSH`, `LOAD B`, `CALL digit`, `POP`, `CALL digit` and `HALT`.',
            sol: CW3_NUM2 },
          { t: 'code', carry: true, q: 'Stage 3. Show any byte, with no 0 in front: 7 as 7, 40 as 40, and 255 as 255. Split off the last digit again and again, pushing each one, until nothing is left. Then pop and show them.',
            starter: CW3_NUM2 + '\n', alt: [{ n: 0 }, { n: 7 }, { n: 10 }, { n: 100 }, { n: 255 }, { n: 209 }],
            nudge: 'The digits come off last first, and the stack turns them round. Push a 10 before them all: no digit is 10, so it marks the bottom.',
            hint: 'Begin with `LOADI 10` and `PUSH`, and label the `LOADI 0` line `split`. After `ones: PUSH`: `LOAD B`, `STORE n` and `JUMPNZ split`. Then `show: POP`, `CMPI 10`, `JUMPZ done`, `CALL digit` and `JUMP show`, and `done: HALT`.',
            sol: CW3_NUM3,
            why: 'That’s the method behind every number you’ve seen a program print: divide by 10, keep what’s left over, and turn the digits round at the end.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'cw12', title: 'The assembler',
    lessons: [
      {
        id: 'cw12l1', title: 'From words to numbers', blurb: 'What an assembler does',
        steps: [
          { t: 'learn', h: 'The assembler’s job',
            md: 'Every program on the workbench is text, and the CPU only runs numbers. The program that turns one into the other is called an assembler, and the text is assembly language. For each line it looks up the opcode, works out the second byte, and writes the two into memory.\n\nKathleen Booth is usually credited with the first assembly language, which she described in 1947 for a computer she helped to build in London. Before that, people worked out every byte by hand.',
            code: 'listing\nloop: LOAD n\nJUMPZ done\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3' },
          { t: 'type', q: '`LOAD` is opcode 1, and an immediate adds 16. Which two bytes does `LOADI 5` become? Give both, with a space between.', answers: ['17 5', '17, 5'],
            why: '1 + 16 is 17, and the second byte is the number itself: 17 5.' },
          { t: 'learn', h: 'The second byte',
            md: 'The opcode comes from a table of names. The second byte depends on what follows the name. A number is itself. A label is looked up and becomes its address. `B` and `(B)` change the opcode instead, adding 32 or 48, and leave the second byte at 0.\n\nHere are four kinds of `ADD`, side by side. `ADD` is 3, so they assemble to 3, 19, 35 and 51.',
            code: 'listing\nADD x\nADDI 5\nADD B\nADD (B)\nHALT\nx: DATA 1' },
          { t: 'choice', q: '`CMP` is opcode 12. What does the assembler write for `CMP (B)`?',
            opts: ['60 0', '44 0', '28 0', '12 48'], a: 0,
            why: '`(B)` adds 48 to the opcode: 12 + 48 is 60. The second byte isn’t needed, so it’s 0.' },
          { t: 'learn', h: 'What never reaches memory',
            md: 'Notes, label names and spacing are for people. None of them reach memory: the listing of this program, notes and all, is byte for byte the one on the first card. The CPU never sees the word `loop`, only the address 0.\n\nThat’s why a program read back from memory, which is called disassembling it, has no notes, and its labels have to be made up again.',
            code: 'listing\n# Count down from 3\nloop: LOAD n    # the count so far\nJUMPZ done      # 0 means finished\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3' },
          { t: 'learn', h: 'Directives',
            md: '`DATA` isn’t an instruction. The CPU never runs it. It tells the assembler to put bytes in memory, and lines like it are called directives. Real assemblers have the same: NASM writes `db 3, 9, 4`, and the GNU assembler writes `.byte` for numbers and `.asciz` for a string with a 0 on the end.\n\nThe workbench’s `trace`, `listing` and `symbols` aren’t even that. They’re instructions to the workbench, and make no bytes at all.' },
          { t: 'choice', q: 'Which of these lines puts no bytes in memory?',
            opts: ['`loop:` alone, with nothing after it', '`HALT`, which only stops the CPU', '`DATA 0`, a byte holding nothing', '`DATA "a", 0`, a one-letter string'], a: 0,
            why: 'A label on its own just names the address of whatever comes next. `HALT` is two bytes, 0 0, and each `DATA` makes one byte or more.' },
          { t: 'spot', q: 'Someone assembled this by hand, as address, bytes and line. One line’s bytes are wrong. Which?',
            code: '0  17 3   LOADI 3\n2  8 0    loop: OUT\n4  19 1   SUBI 1\n6  64 2   JUMPNZ loop\n8  0 0    HALT', a: 3,
            why: '`SUB` is 4, and an immediate adds 16, so `SUBI` is 20. 19 is `ADDI`, which would count up for ever.' },
          { t: 'code', q: 'Disassemble these bytes: write the program they came from. In order, they’re 17 3, 8 0, 20 1, 64 2 and 0 0. Where a jump’s second byte is an address, give the line there a label.',
            starter: '', bytes: '17 3 8 0 20 1 64 2 0 0',
            hint: '17 is `LOADI`, 8 is `OUT`, 20 is `SUBI`, 64 is `JUMPNZ`, and 0 is `HALT`. The jump goes to address 2, the `OUT`, so label that line `loop:` and write `JUMPNZ loop`.',
            sol: 'LOADI 3\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT',
            why: 'Tools such as `objdump -d` do this to real programs. The bytes come back as instructions, but every name and note the programmer wrote is gone.' }
        ]
      },
      {
        id: 'cw12l2', title: 'Two passes', blurb: 'Labels that come later, and the symbol table',
        steps: [
          { t: 'learn', h: 'A label that comes later',
            md: 'Look at `JUMPZ done` in this program. When the assembler reaches it, on line 3, it hasn’t yet seen the line `done:` labels, so it can’t know its address. A label used before the line it names is called a forward reference, and nearly every program has some.\n\nThe word `symbols` prints the labels, with the address each one got: the assembler’s symbol table.',
            code: 'symbols\nLOAD n\nJUMPZ done\nOUT\ndone: HALT\nn: DATA 5' },
          { t: 'learn', h: 'Pass one, pass two', fig: 'cw-passes',
            md: 'So the assembler reads the program twice. On the first pass it writes nothing. It adds up how big each line is, 2 bytes for an instruction and 1 for each byte of data, so it knows every line’s address, and notes each label’s address in the symbol table.\n\nOn the second pass it writes the bytes, looking every label up. By then, every address is known. Some assemblers manage in one pass, by leaving a gap and coming back to fill it in, but the job is the same.' },
          { t: 'type', q: 'A program’s lines are `LOADI 1`, `JUMP end`, `DATA 5, 6` and `end: HALT`, from address 0. What address does `end` get?', answers: ['6', 'six'],
            why: 'Two instructions of 2 bytes take addresses 0 to 3. The two bytes of data are 4 and 5. So `HALT` is at 6.' },
          { t: 'choice', q: 'Why can’t the assembler write every byte in a single pass, from the top down?',
            opts: ['A line can name a label further down', 'The CPU runs the program from the bottom', 'Memory has to be cleared out first', 'The bytes must be written in reverse'], a: 0,
            why: 'A forward reference needs an address the assembler hasn’t reached yet. The first pass finds them all, so the second can fill them in.' },
          { t: 'learn', h: 'Mistakes the assembler finds', oops: true,
            md: 'An assembler stops at anything it can’t turn into bytes. A word that isn’t an instruction, or a label used twice, shows up on the first pass. A label that no line has only shows up on the second, when it’s looked up and isn’t there.\n\nHere `dne` is a slip for `done`, and the workbench suggests the nearest label.',
            code: 'LOAD n\nJUMPZ dne\nOUT\ndone: HALT\nn: DATA 5' },
          { t: 'learn', h: 'A label is a number',
            md: 'A label is just an address, so it can go wherever a number can. Units 9 and 10 did this with `LOADI list` and `SUBI msg`. A label after the last line names the first cell after the program, so this prints how many bytes the program takes.\n\nReal assemblers go further: NASM takes sums such as `list + 3`, and gives a name to a plain number with `equ`.',
            code: 'LOADI end\nOUT\nHALT\nend:' },
          { t: 'learn', h: 'After the assembler',
            md: 'A real assembler writes its bytes to a file, called an object file, rather than straight into memory. A big program is assembled in many pieces, and a linker joins them into one, filling in addresses that one piece uses and another defines. NASM’s listing shows such an address as zeros, waiting for the linker.\n\nLast, when you run the program, a loader puts its bytes in memory and sets PC to its start. Level 4 begins one step further back, with the compiler that writes assembly language for you.' },
          { t: 'order', q: 'Put an assembler’s work in order.',
            lines: ['Read every line, adding up their sizes', 'Note each label’s address in the symbol table', 'Read every line again', 'Write each line’s bytes, looking labels up'],
            why: 'The first pass gives every line an address and fills the symbol table. The second turns each line into bytes, with every label known.' },
          { t: 'fix', q: 'This program should show `Hi` on the screen. The assembler stops it three times. Fix each mistake it finds.',
            starter: 'LOADI msg\nSTORE B\nnext: LOAD (B)\nJUMPZ end\nSTOR screen\nINC B\nJUMP nxt\nend: HALT\nmsg: DATA "Hi, 0', alt: [{ msg: 'OK' }],
            hint: 'Read each message: `STOR` should be `STORE`, the string needs its closing quote before the 0, `"Hi", 0`, and `nxt` should be `next`.',
            sol: 'LOADI msg\nSTORE B\nnext: LOAD (B)\nJUMPZ end\nSTORE screen\nINC B\nJUMP next\nend: HALT\nmsg: DATA "Hi", 0' }
        ]
      },
      {
        id: 'cw12l3', title: 'Build: sorting a list', blurb: 'Three stages: one pair, one pass, then sorted', build: true,
        steps: [
          { t: 'learn', h: 'Bubble sort',
            md: 'To sort a list, smallest first, compare each pair of neighbours and swap them if they’re the wrong way round. One pass along the list carries the largest number to the end, like a bubble rising. Each pass after that settles one more, so a list of n numbers is sorted after n − 1 passes.\n\nThat’s bubble sort. It’s slow on long lists, because the comparisons grow with the square of the length, and real libraries use cleverer methods. For five numbers it’s fine, and it uses everything in this level: a pointer, a subroutine, the stack and labels. Your program carries over.' },
          { t: 'code', q: 'Stage 1. Write a subroutine `order` that puts the number B points at and the one after it in order, smaller first, and leaves B where it was. Call it once, for the first two numbers in `list`.',
            starter: 'HALT\n' + CW3_SORTL, cells: ['list'], alt: [{ list: [1, 2, 3, 4, 5] }, { list: [200, 100, 0, 0, 0] }, { list: [6, 6, 1, 1, 1] }],
            must: [[/\bCALL\b/i, 'Do the work in a subroutine, and call it with `CALL order`.'], [/\bRET\b/i, 'End the subroutine with `RET`.']],
            nudge: 'Compare the second with the first. If the second is smaller, keep it on the stack while the first moves up a cell.',
            hint: '`order: INC B`, `LOAD (B)`, `DEC B`, `CMP (B)` and `JUMPNC fine`. Then `PUSH`, `LOAD (B)`, `INC B`, `STORE (B)`, `DEC B`, `POP` and `STORE (B)`, and `fine: RET`. The main part: `LOADI list`, `STORE B`, `CALL order`, `HALT`.',
            sol: CW3_SORT1 },
          { t: 'code', carry: true, q: 'Stage 2. Make one pass: call `order` for every pair of neighbours, moving B on one cell each time. `n` says how many numbers there are, so there are n − 1 pairs. Keep the count of pairs left in `left`.',
            starter: CW3_SORT1 + '\n', cells: ['list'], alt: [{ list: [5, 4, 3, 2, 1] }, { list: [1, 2, 3, 4, 5] }, { list: [255, 0, 128, 3, 200] }, { n: 3, list: [9, 8, 7, 0, 0] }],
            nudge: 'It’s a walk, with `CALL order` in place of `LOAD (B)`. Count the pairs down in `left`, from n − 1.',
            hint: 'Add cells `n: DATA 5` and `left: DATA 0`. Start with `LOAD n`, `SUBI 1` and `STORE left`, then `LOADI list` and `STORE B`. Then `pass: CALL order`, `INC B`, `LOAD left`, `SUBI 1`, `STORE left`, `JUMPNZ pass` and `HALT`.',
            sol: CW3_SORT2 },
          { t: 'code', carry: true, q: 'Stage 3. Sort the whole list: make a pass n − 1 times. Each pass needs one pair fewer than the one before, so keep a count `times`, and use it for `left` too.',
            starter: CW3_SORT2 + '\n', cells: ['list'], alt: [{ list: [5, 4, 3, 2, 1] }, { list: [1, 2, 3, 4, 5] }, { list: [255, 0, 128, 3, 200] }, { list: [7, 7, 1, 7, 0] }, { n: 3, list: [3, 2, 1, 0, 0] }],
            nudge: 'Wrap the pass in a second loop. Each time round, take 1 from `times`, stop at 0, and start the pass again from the start of the list with that many pairs.',
            hint: 'Add `times: DATA 0`. Start with `LOAD n` and `STORE times`. Then `outer: LOAD times`, `SUBI 1`, `JUMPZ done`, `STORE times` and `STORE left`, then `LOADI list` and `STORE B`. After `JUMPNZ pass`, put `JUMP outer`, and make the `HALT` `done: HALT`.',
            sol: CW3_SORT3,
            why: 'That completes Level 3. Pointers and lists, strings, a screen and a keyboard at memory addresses, a stack with subroutines, and the assembler’s two passes: that’s how real machine code is written. Run it with `symbols` to see the table the assembler made for it.' }
        ]
      }
    ]
  }
);
