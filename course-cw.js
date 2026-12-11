/* How computers work, Level 1. The learner writes text for two small machines in sim-cw.js, the workbench:
   circuits, one line for each gate or wire (`c = AND a b`), judged on their truth table; and programs for a tiny CPU with one
   register, a carry flag, a program counter and 256 bytes of memory (`LOAD x`), judged on what they print and what memory holds
   at the end, with other numbers put in the cells as well (alt), so that typing the answer in doesn't pass.
   A step's setup names a circuit's inputs and outputs (and `try`, for a circuit that remembers), or holds `trace` or `listing`
   for a program. Circuit tasks can limit the gates (only) and their number (most). Lesson ids: cw1l1 and on. */
var CW_L4 = 'outputs b3 b2 b1 b0';
var CW_L8 = 'outputs b7 b6 b5 b4 b3 b2 b1 b0';
var CW_OFF4 = 'b3 = 0\nb2 = 0\nb1 = 0\nb0 = 0';
var CW_OFF8 = 'b7 = 0\nb6 = 0\nb5 = 0\nb4 = 0\n' + CW_OFF4;
var CW_FULL = 't = XOR a b\nc = AND a b\ns = XOR t cin\nd = AND t cin\ncout = OR c d';
var CW_SR = 'q = NOR r qn\nqn = NOR s q';
var CW_GATED = 'sg = AND s e\nrg = AND r e\nq = NOR rg qn\nqn = NOR sg q';
var CW_DATA = 'x: DATA 6\nn: DATA 4\none: DATA 1\ntotal: DATA 0';
var CW_LOOP1 = 'loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nLOAD x\nOUT\nJUMP loop\ndone: HALT\n' + CW_DATA;
var CW_LOOP2 = 'loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nLOAD total\nADD x\nSTORE total\nJUMP loop\ndone: LOAD total\nOUT\nHALT\n' + CW_DATA;
var COURSE_CW = {
  id: 'cw', lang: 'cw', name: 'How computers work', file: 'workbench', main: 'workbench',
  says: 'From switches to a CPU of your own',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'cw1', title: 'Binary',
      lessons: [
        {
          id: 'cw1l1', title: 'Switches and bits', blurb: 'Everything is on or off',
          steps: [
            { t: 'learn', h: 'A computer is made of switches',
              md: 'Inside a modern computer’s chips are billions of tiny switches called transistors. Each one is either on or off, and everything a computer does, from sums to video, is built out of that.\n\nOne on-or-off value is a bit: 1 for on, 0 for off. On this workbench, the line `light = 1` wires a light to on. Run it and see.',
              code: 'light = 1' },
            { t: 'choice', q: 'What can one bit hold?',
              opts: ['A 0 or a 1, and nothing else', 'Any digit from 0 to 9', 'One letter of the alphabet', 'Any number up to 255'], a: 0,
              why: 'A bit is one switch: off or on, 0 or 1. Everything bigger is made of many bits together.' },
            { t: 'learn', h: 'More bits, more patterns',
              md: 'One bit has two patterns. Two bits have four: 00, 01, 10 and 11. Each bit you add doubles the number of patterns, so three bits have eight, and four have sixteen.\n\nName lights `b1` and `b0`, and the workbench reads them as one binary number, with the highest number on the left.',
              code: 'b1 = 1\nb0 = 0' },
            { t: 'learn', h: 'Counting in twos', fig: 'cw-places',
              md: 'In everyday numbers, each place is worth ten times the one to its right: ones, tens, hundreds. In binary, each place is worth twice the one to its right: 1, 2, 4, 8, and on.\n\nSo 1011 is one 8, no 4, one 2 and one 1: 8 + 2 + 1 = 11. Under each light is what it’s worth.',
              code: 'b3 = 1\nb2 = 0\nb1 = 1\nb0 = 1' },
            { t: 'type', q: 'What is the binary number 101, as an ordinary number?', answers: ['5', 'five'],
              why: '101 is one 4, no 2 and one 1: 4 + 1 = 5.' },
            { t: 'order', q: 'Put these binary numbers in order, smallest first.',
              lines: ['0011', '0101', '1000', '1010'],
              why: '0011 is 3, 0101 is 5, 1000 is 8 and 1010 is 10. As with ordinary numbers, the first place from the left where they differ decides.' },
            { t: 'choice', q: 'How many different patterns can four bits make?',
              opts: ['16', '4', '8', '10'], a: 0,
              why: 'Each bit doubles it: 2, 4, 8, 16. Counting from 0, four bits go up to 15.' },
            { t: 'code', q: 'Make the four lights show 13.', setup: CW_L4, hideGoal: true,
              starter: CW_OFF4,
              hint: '13 is 8 + 4 + 1. Switch on the lights worth 8, 4 and 1, and leave the light worth 2 off.',
              sol: 'b3 = 1\nb2 = 1\nb1 = 0\nb0 = 1' }
          ]
        },
        {
          id: 'cw1l2', title: 'Bytes', blurb: 'Eight bits, and the biggest number they hold',
          steps: [
            { t: 'learn', h: 'Eight bits make a byte',
              md: 'Bits are usually handled eight at a time, and eight bits make a byte. With eight lights, the places are worth 128, 64, 32, 16, 8, 4, 2 and 1.\n\nAll eight on is 255, the biggest number one byte can hold. All off is 0, so a byte has 256 different values.',
              code: 'b7 = 1\nb6 = 1\nb5 = 1\nb4 = 1\nb3 = 1\nb2 = 1\nb1 = 1\nb0 = 1' },
            { t: 'choice', q: 'What is the biggest number one byte can hold?',
              opts: ['255', '256', '128', '999'], a: 0,
              why: '128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. Counting 0 as well, that’s 256 different values.' },
            { t: 'learn', h: 'Kilobytes, megabytes, gigabytes',
              md: 'Bigger amounts go up in thousands: a kilobyte is 1,000 bytes, a megabyte a million, and a gigabyte a billion. A photo is a few megabytes, and a film a few gigabytes.\n\nComputers like powers of two, so you’ll also meet 1,024 bytes counted as a kilobyte, which is properly called a kibibyte. Windows shows file sizes that way, and a Mac counts in thousands, which is why the same file can show two different sizes.' },
            { t: 'learn', h: 'Too big for a byte',
              md: 'Add 1 to 255 in a byte, and there’s nowhere for the carry to go: the eight bits wrap round to 00000000, as a car’s milometer rolls over to all zeros. This is called overflow.\n\nIt’s a real source of bugs. The arcade game Pac-Man kept its level number in one byte, which is why level 256 comes out half garbled and can’t be finished.' },
            { t: 'spot', q: 'These lights should show 6, which is 4 + 2. One line is wrong. Which?',
              code: 'b3 = 0\nb2 = 1\nb1 = 1\nb0 = 1', a: 4,
              why: 'As written, they show 7: 4 + 2 + 1. The light worth 1 should be off.' },
            { t: 'type', q: 'How many different values can one byte hold?', answers: ['256'],
              why: 'From 0 to 255 is 256 values: 2 multiplied by itself eight times.' },
            { t: 'choice', q: 'A game keeps a score in one byte. The score is 255, and the player scores 1 more. What does the byte hold now?',
              opts: ['0', '256', '255', '1'], a: 0,
              why: 'The ninth bit has nowhere to go, so the byte wraps round to 0. A bigger score needs more than one byte.' },
            { t: 'code', q: 'Make the eight lights show 200.', setup: CW_L8, hideGoal: true,
              starter: CW_OFF8,
              hint: '200 is 128 + 64 + 8. Switch on the lights worth those, and leave the rest off.',
              sol: 'b7 = 1\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 0\nb0 = 0' }
          ]
        },
        {
          id: 'cw1l3', title: 'Hexadecimal and text', blurb: 'Shorter numbers, and letters as numbers',
          steps: [
            { t: 'learn', h: 'Sixteen digits',
              md: 'Long rows of bits are hard to read, so programmers often write them in hexadecimal, or hex: counting in sixteens. Hex has sixteen digits, 0 to 9 and then A to F for ten to fifteen.\n\nOne hex digit is exactly four bits, so a byte is always two hex digits. Hex is often written with `0x` in front, so that `0x10`, which is 16, isn’t mistaken for ten.',
              code: 'b3 = 1\nb2 = 1\nb1 = 1\nb0 = 1' },
            { t: 'type', q: 'What is `0xF` as an ordinary number?', answers: ['15', 'fifteen'],
              why: 'F is the last hex digit, worth fifteen. In binary it’s 1111: all four bits on.' },
            { t: 'choice', q: 'Why do programmers write bytes in hex rather than binary?',
              opts: ['Each hex digit is exactly four bits, so a byte is two digits', 'Hex uses less electricity inside the chip', 'Computers store numbers in hex, not binary', 'Hex can hold bigger numbers than binary'], a: 0,
              why: 'Inside, it’s always bits. Hex is a short way to write them: `0xC8` is easier to read than 11001000, and turns straight back into it.' },
            { t: 'learn', h: 'Hex to bits, four at a time',
              md: 'To turn hex into bits, turn each digit into four bits on its own. `0xC8` is C, which is 12 or 1100, then 8, which is 1000. Put them together: 11001000, which is 200.\n\nThe lights show it, with the hex under the number.',
              code: 'b7 = 1\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 0\nb0 = 0' },
            { t: 'learn', h: 'Text is numbers too',
              md: 'A computer only stores numbers, so every letter has a number. The best-known list is ASCII, from the 1960s: A is 65, B is 66, a is 97, and a space is 32. The digit 7 is 55, which isn’t the same as the number 7.\n\nASCII fits in seven bits, so each character takes one byte. The workbench names the letter when eight lights show one.',
              code: 'b7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 0\nb2 = 0\nb1 = 0\nb0 = 1' },
            { t: 'choice', q: 'In ASCII, A is 65. What is C?',
              opts: ['67', '66', '99', '3'], a: 0,
              why: 'The capital letters run in order from 65, so C is 65 + 2. The small letters start at 97, so c is 99.' },
            { t: 'learn', h: 'Every language, and emoji: Unicode',
              md: 'ASCII has 128 characters, which is enough for English and little else. Unicode gives a number to every character in every writing system, and to emoji: well over 150,000 of them.\n\nUTF-8 is the usual way to store Unicode, in one to four bytes a character. Its first 128 characters are stored exactly as in ASCII, so English text is the same in both. Almost every web page uses UTF-8.' },
            { t: 'choice', q: 'In UTF-8, how many bytes does the letter A take?',
              opts: ['One, the same as in ASCII', 'Two, as every character does', 'Four, as every character does', 'It depends on the font'], a: 0,
              why: 'The first 128 characters are kept exactly as in ASCII, in one byte each. Other characters take two, three or four.' },
            { t: 'code', q: 'Put the byte `0x4B` on the eight lights. Then see which letter it is in ASCII.', setup: CW_L8, hideGoal: true,
              starter: CW_OFF8,
              hint: 'Turn each hex digit into four bits: 4 is 0100, and B, which is 11, is 1011. The left four lights take the first digit.',
              sol: 'b7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 1\nb0 = 1',
              why: '`0x4B` is 75, which is K in ASCII. Every letter you’ve ever typed was stored as a byte like this one.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'cw2', title: 'Logic gates',
      lessons: [
        {
          id: 'cw2l1', title: 'AND, OR and NOT', blurb: 'Gates that decide',
          steps: [
            { t: 'learn', h: 'A gate',
              md: 'A logic gate is a few transistors wired so that its output depends on its inputs. An AND gate gives 1 only when both of its inputs are 1.\n\nHere `inputs a b` names the inputs, and `c = AND a b` makes a wire called `c` from an AND gate. Running it lists every combination of the inputs, with the output for each: a truth table. The circuit is drawn underneath.',
              code: 'inputs a b\nc = AND a b' },
            { t: 'learn', h: 'OR and NOT',
              md: 'An OR gate gives 1 when either input is 1, or both are. A NOT gate has one input, and flips it: 1 becomes 0, and 0 becomes 1.\n\nA circuit can have as many gates as it needs, one line for each.',
              code: 'inputs a b\nc = OR a b\nd = NOT a' },
            { t: 'choice', q: 'An AND gate’s inputs are 1 and 0. What is its output?',
              opts: ['0', '1', 'It can be either', 'It flips each time'], a: 0,
              why: 'AND needs every input to be 1. One 0 is enough to make the output 0.' },
            { t: 'learn', h: 'Truth tables',
              md: 'Each row of a truth table is one combination of the inputs, and the rows count up in binary: 00, 01, 10, 11. Two inputs make four rows. Three make eight, and each extra input doubles it. An AND or an OR gate can have more than two inputs.\n\nA truth table says everything a circuit does: two circuits with the same table do the same job, however they’re built.',
              code: 'inputs a b c\nx = AND a b c' },
            { t: 'blank', q: 'A porch light comes on when it’s `dark` and someone `moves`.',
              code: 'light = ___ dark moves', gaps: ['AND'],
              opts: ['AND', 'OR', 'NOT', 'XOR'],
              why: 'Both have to be true at once, which is AND. With OR, it would come on every time anyone moved, even at midday.' },
            { t: 'type', q: 'How many rows does the truth table of a circuit with three inputs have?', answers: ['8', 'eight'],
              why: '2 × 2 × 2 = 8: each input doubles the rows.' },
            { t: 'spot', q: 'A fan should run when it’s `hot` or someone presses `boost`, but never while the window is `open`. One line uses the wrong gate. Which?',
              code: 'inputs hot boost open\nwant = AND hot boost\nshut = NOT open\nfan = AND want shut', a: 2,
              why: 'Either reason is enough to want the fan, so that line needs OR. With AND, it would only run when it’s hot and boost is pressed together.' },
            { t: 'code', q: 'Make a burglar alarm. `alarm` should be 1 when the system is `armed` and the `door` or the `window` is open.', setup: 'inputs armed door window\noutputs alarm',
              starter: '',
              hint: 'Two gates: an OR for the door or the window, then an AND of that with `armed`.',
              sol: 'open = OR door window\nalarm = AND armed open' }
          ]
        },
        {
          id: 'cw2l2', title: 'XOR and NAND', blurb: 'The odd one, and the one that makes the rest',
          steps: [
            { t: 'learn', h: 'XOR: one or the other',
              md: 'XOR, short for exclusive or, gives 1 when its two inputs are different, and 0 when they’re the same.\n\nIt’s the light on a staircase with a switch at each end: flip either switch, and the light changes.',
              code: 'inputs a b\nx = XOR a b' },
            { t: 'choice', q: 'What does XOR give when both of its inputs are 1?',
              opts: ['0', '1', 'It can be either', 'It flips each time'], a: 0,
              why: 'XOR is 1 only when the inputs differ. Two 1s are the same, so the answer is 0. That’s where it differs from OR.' },
            { t: 'code', q: 'Make `same`, which is 1 when `a` and `b` are the same, and 0 when they differ. Use XOR and NOT.', setup: 'inputs a b\noutputs same', only: ['XOR', 'NOT'],
              starter: '',
              hint: 'XOR gives the opposite of what’s wanted, so flip it: `d = XOR a b`, then `same = NOT d`.',
              sol: 'd = XOR a b\nsame = NOT d' },
            { t: 'learn', h: 'Gates from gates',
              md: 'Gates can be built from other gates. XOR is 1 when a OR b is 1, but not when both are: an OR, an AND, a NOT, and an AND to finish.\n\nIts table is the same as XOR’s, so it does the same job.',
              code: 'inputs a b\no = OR a b\nboth = AND a b\nnb = NOT both\nx = AND o nb' },
            { t: 'learn', h: 'NAND: the gate that makes the rest',
              md: 'NAND means NOT AND: it gives 0 only when both inputs are 1. In a chip it takes four transistors, fewer than AND, which is really a NAND with a NOT after it.\n\nEvery other gate can be made from NANDs alone. Feed the same wire into both inputs, and a NAND becomes a NOT.',
              code: 'inputs a\nn = NAND a a' },
            { t: 'learn', h: 'AND from two NANDs',
              md: 'A NAND, then a NAND used as a NOT, gives AND back.\n\nNOR can make everything too. The computer that flew the Apollo missions to the Moon did its logic with about 2,800 chips, nearly all of one kind: a pair of NOR gates.',
              code: 'inputs a b\nt = NAND a b\nc = NAND t t' },
            { t: 'choice', q: 'Why does it matter that every gate can be made from NAND alone?',
              opts: ['A chip can be built from one kind of gate, made very well', 'NAND gates never wear out or break', 'NAND is the only gate that works in binary', 'It makes every truth table shorter'], a: 0,
              why: 'One kind of gate, repeated, is easier to design, make and test. Real chips mix gates freely, but anything can be reduced to NAND.' },
            { t: 'spot', q: 'This should be OR, made from NANDs: flip each input, then NAND the flipped wires. One line is wrong. Which?',
              code: 'inputs a b\nna = NAND a a\nnb = NAND b a\nc = NAND na nb', a: 3,
              why: 'To flip `b`, both of the NAND’s inputs must be `b`. `NAND b a` is a NAND of the two inputs, not a NOT.' },
            { t: 'code', q: 'Make NOR from NAND gates only: `c` is 1 only when `a` and `b` are both 0. Use four gates at most.', setup: 'inputs a b\noutputs c', only: ['NAND'], most: 4,
              starter: '',
              hint: 'NOR is OR flipped. Make OR from three NANDs, as in the question before, then flip it with one more NAND.',
              sol: 'na = NAND a a\nnb = NAND b b\no = NAND na nb\nc = NAND o o' }
          ]
        },
        {
          id: 'cw2l3', title: 'Build: an adder', blurb: 'Three stages: a half adder, a full adder, then two bits', build: true,
          steps: [
            { t: 'learn', h: 'Adding in binary',
              md: 'Adding bits works like adding digits. 0 + 0 is 0, and 0 + 1 is 1. But 1 + 1 is 2, which is 10 in binary: write 0, and carry 1 to the next place.\n\nSo each sum gives two bits. The sum bit is 1 when the inputs differ, which is XOR. The carry is 1 only when both are 1, which is AND. This build has three stages, and your lines carry over.' },
            { t: 'code', setup: 'inputs a b\noutputs s c', q: 'Stage 1. Make a half adder. It adds the bits `a` and `b`, giving a sum `s` and a carry `c`.', starter: '',
              nudge: 'The sum bit is 1 when the inputs differ, and the carry only when both are 1.',
              hint: 'Two lines: `s = XOR a b` and `c = AND a b`.',
              sol: 's = XOR a b\nc = AND a b' },
            { t: 'code', setup: 'inputs a b cin\noutputs s cout', carry: true, q: 'Stage 2. Make a full adder, which adds a carry in as well: `a`, `b` and `cin` make a sum `s` and a carry out `cout`.',
              starter: 's = XOR a b\nc = AND a b\n',
              nudge: 'A full adder is two half adders: one adds `a` and `b`, the other adds `cin` to that sum. Either one can carry.',
              hint: 'Rename the first sum `t`. Then `s = XOR t cin` and `d = AND t cin`, and `cout = OR c d`.',
              sol: CW_FULL },
            { t: 'code', setup: 'inputs a1 a0 b1 b0\noutputs s2 s1 s0', carry: true, q: 'Stage 3. Add two 2-bit numbers: `a1 a0` and `b1 b0` make the 3-bit answer `s2 s1 s0`. Bit 0 needs a half adder, and bit 1 a full adder, fed by bit 0’s carry.',
              starter: CW_FULL + '\n',
              nudge: 'Bit 0 has no carry coming in. Its carry goes in to bit 1, and bit 1’s carry out is `s2`.',
              hint: 'Bit 0: `s0 = XOR a0 b0` and `c0 = AND a0 b0`. Bit 1 is your full adder, with `a1`, `b1` and `c0` in place of `a`, `b` and `cin`, and `s1` and `s2` as its outputs.',
              sol: 's0 = XOR a0 b0\nc0 = AND a0 b0\nt = XOR a1 b1\nc = AND a1 b1\ns1 = XOR t c0\nd = AND t c0\ns2 = OR c d',
              why: 'That’s how a CPU adds: a full adder for each bit, each passing its carry to the next. A 64-bit CPU adds 64 bits at once, with cleverer ways to pass the carry along, so that it never waits for each bit in turn.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'cw3', title: 'Memory and the clock',
      lessons: [
        {
          id: 'cw3l1', title: 'Gates that remember', blurb: 'Feed an output back in',
          steps: [
            { t: 'learn', h: 'Circuits that forget',
              md: 'Every circuit so far forgets. Its outputs depend only on its inputs right now, so put an input back, and the output goes back too.\n\nTo remember, a circuit feeds an output back into its own gates. Here `q = OR s q`: once `s` has been 1, `q` is 1, and the OR keeps it there. `try` gives the inputs one step at a time, in order, because now the order matters.',
              code: 'inputs s\ntry 0 1 0 0\nq = OR s q' },
            { t: 'choice', q: 'After `s` goes back to 0, why does `q` stay at 1?',
              opts: ['`q` feeds back into its own OR gate, which holds it on', 'The OR gate is slow to change', 'The input `s` is still 1 inside the gate', 'Every gate keeps its last output'], a: 0,
              why: 'The OR sees its own output as one of its inputs. While `q` is 1, the OR gives 1, so `q` stays 1. That loop is the memory.' },
            { t: 'learn', h: 'Set and reset: the SR latch',
              md: 'The OR loop can be set but never cleared. Two NOR gates, each feeding the other, can do both: `s` sets `q` to 1, `r` resets it to 0, and with both at 0 it holds what it had. `qn` is always the opposite of `q`.\n\nThis is a latch: one bit of memory. Setting `s` and `r` at once isn’t allowed, because what follows depends on which gate wins the race.',
              code: 'inputs s r\ntry 10 00 01 00\n' + CW_SR },
            { t: 'choice', q: 'In an SR latch, `s` and `r` are both 0. What does `q` do?',
              opts: ['Keeps whatever it was', 'Goes to 0', 'Goes to 1', 'Flips between 0 and 1'], a: 0,
              why: 'With nothing setting or resetting it, the two gates hold each other in place. That’s what makes it memory.' },
            { t: 'learn', h: 'A loop that never settles',
              md: 'Feed a NOT gate’s output straight back into it, and it can never agree with itself: 1 becomes 0, which becomes 1, for ever. The workbench stops it with a message.\n\nOn a real chip, one NOT gate fed back on itself just settles halfway between 0 and 1. A ring of an odd number of them, three or more, flips fast and steadily, and that’s one way to make a clock: a signal that ticks between 0 and 1. Most computers take their beat from a quartz crystal, as a watch does.',
              code: 'x = NOT x', oops: true },
            { t: 'learn', h: 'The clock',
              md: 'A computer’s clock ticks billions of times a second. A CPU sold as 4 GHz, as in the PC hardware course, ticks four billion times a second. On each tick, the parts of the CPU take their next step together, so that nothing races ahead of the rest.\n\nThat’s why a computer works one step at a time, in order, however fast the steps go.' },
            { t: 'choice', q: 'A CPU runs at 3 GHz. Roughly how often does its clock tick?',
              opts: ['Three billion times a second', 'Three million times a second', 'Three thousand times a second', 'Three times a second'], a: 0,
              why: 'Giga means billion. Mega would be million, and kilo thousand.' },
            { t: 'code', q: 'The OR loop can be set but never cleared. Add a reset: `q` should go to 0 whenever `r` is 1, and otherwise work as before.', setup: 'inputs s r\noutputs q\ntry 10 00 01 00 10 00',
              starter: 'q = OR s q',
              hint: 'Let the OR through an AND only while `r` is 0: `t = OR s q`, `nr = NOT r`, then `q = AND t nr`.',
              sol: 't = OR s q\nnr = NOT r\nq = AND t nr' }
          ]
        },
        {
          id: 'cw3l2', title: 'Registers and memory', blurb: 'Rows of bits, and numbered cells',
          steps: [
            { t: 'learn', h: 'A register',
              md: 'A latch holds one bit. Put several side by side, all told to store at the same moment, and you have a register, which holds a whole number at once. In a CPU, the clock’s tick is what tells them.\n\nRegisters are the fastest memory there is, and a CPU has only a few. A PC’s main registers hold 64 bits each. The tiny CPU in this course has one register for numbers, called A, and it holds one byte.' },
            { t: 'learn', h: 'Memory: numbered cells',
              md: 'Memory is a long row of cells, each holding one byte, and each with a number of its own: its address. The tiny CPU has 256 cells, numbered 0 to 255, because an address is one byte too.\n\nA label gives a cell a name. `x: DATA 7` names a cell `x` and puts 7 in it. `LOAD x` copies what’s in `x` into A, `OUT` prints what’s in A, and `HALT` stops.',
              code: 'LOAD x\nOUT\nHALT\nx: DATA 7' },
            { t: 'learn', h: 'STORE',
              md: '`STORE` goes the other way: it copies A into a cell. Copying always leaves the original where it was, so after this, `x` and `y` both hold 7.\n\nUnder anything a program prints, the workbench shows each named cell as it is at the end.',
              code: 'LOAD x\nSTORE y\nHALT\nx: DATA 7\ny: DATA 0' },
            { t: 'choice', q: 'After `LOAD x`, what is in the cell `x`?',
              opts: ['The same number as before', '0, because it moved to A', 'Nothing: the cell is empty', 'Whatever A held before'], a: 0,
              why: 'Loading copies. Reading memory never changes it: only `STORE` writes.' },
            { t: 'order', q: 'Put these in order, to copy the number in `a` into `b`.',
              lines: ['LOAD a', 'STORE b', 'HALT'],
              why: 'Into A first, out to `b` second, then stop.' },
            { t: 'learn', h: 'Why there’s a cache',
              md: 'Memory chips sit centimetres from the CPU, and fetching from them takes about a tenth of a microsecond: hundreds of the CPU’s clock ticks. So a CPU keeps copies of what it has used recently in a cache, a small, very fast memory on the chip itself. Programs use the same data again and again, so most of what the CPU asks for is already there.\n\nIn the PC hardware course, memory was the desk and storage the filing cabinet. The cache is what’s in your hands.' },
            { t: 'choice', q: 'Why does a CPU have a cache?',
              opts: ['Memory is slow, so recent data is kept close at hand', 'It keeps files while the computer is off', 'It lets the CPU run without any memory', 'It makes the clock tick faster'], a: 0,
              why: 'A cache saves a slow trip to memory. It’s small, but programs reuse data so often that it answers most requests. That’s the cache in a CPU’s listing, from the PC hardware course.' },
            { t: 'code', q: 'Swap the numbers in `a` and `b`, using the cell `spare` to hold one of them on the way.',
              starter: 'HALT\na: DATA 3\nb: DATA 8\nspare: DATA 0', cells: ['a', 'b'], alt: [{ a: 5, b: 1 }, { a: 0, b: 200 }],
              hint: 'Three copies: `a` into `spare`, `b` into `a`, then `spare` into `b`. Each copy is a `LOAD` and a `STORE`, and they all go before the `HALT`.',
              sol: 'LOAD a\nSTORE spare\nLOAD b\nSTORE a\nLOAD spare\nSTORE b\nHALT\na: DATA 3\nb: DATA 8\nspare: DATA 0' }
          ]
        },
        {
          id: 'cw3l3', title: 'Build: a bit of memory', blurb: 'Three stages: a latch, a switch to guard it, then a D latch', build: true,
          steps: [
            { t: 'learn', h: 'One bit, kept on command',
              md: 'An SR latch changes the moment `s` or `r` does. A register’s bits must change only when they’re told to, all together. This build makes that kind of bit in three stages, and your lines carry over.\n\nFirst the latch itself. Then an enable input, `e`, that says when it may change. Last, a D latch, which stores whatever is on one data input, `d`, while `e` is 1.' },
            { t: 'code', setup: 'inputs s r\noutputs q qn\ntry 10 00 01 00 10', q: 'Stage 1. Make an SR latch from two NOR gates: `s` sets `q` to 1, `r` resets it to 0, and `qn` is always the opposite of `q`.', starter: '',
              nudge: 'Each NOR takes one of the inputs and the other gate’s output.',
              hint: '`q = NOR r qn` and `qn = NOR s q`.',
              sol: CW_SR },
            { t: 'code', setup: 'inputs s r e\noutputs q qn\ntry 101 001 011 100 001 101 010 000', carry: true, q: 'Stage 2. Add an enable input, `e`. The latch should listen to `s` and `r` only while `e` is 1, and hold what it has while `e` is 0.',
              starter: CW_SR + '\n',
              nudge: 'Put an AND in front of each input, so that `s` and `r` only reach the latch while `e` is 1.',
              hint: 'Add `sg = AND s e` and `rg = AND r e`, and feed `sg` and `rg` into the NORs in place of `s` and `r`.',
              sol: CW_GATED },
            { t: 'code', setup: 'inputs d e\noutputs q qn\ntry 11 01 00 10 11 10 01', carry: true, q: 'Stage 3. Make it a D latch. Swap `s` and `r` for one data input, `d`: while `e` is 1, `q` follows `d`, and while `e` is 0, it keeps the last value.',
              starter: CW_GATED + '\n',
              nudge: 'Setting needs `d` to be 1, and resetting needs it to be 0, so one NOT turns `d` into both.',
              hint: '`nd = NOT d`, then `sg = AND d e` and `rg = AND nd e`. The two NORs stay as they are.',
              sol: 'nd = NOT d\nsg = AND d e\nrg = AND nd e\nq = NOR rg qn\nqn = NOR sg q',
              why: 'That’s one bit of a register. Eight of them side by side, sharing `e`, store a byte at once. Real CPUs use a close cousin, the flip-flop, which stores at the very moment the clock ticks.' }
          ]
        }
      ]
    },
    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'cw4', title: 'A tiny CPU',
      lessons: [
        {
          id: 'cw4l1', title: 'Fetch, decode, execute', blurb: 'How a CPU runs a program',
          steps: [
            { t: 'learn', h: 'A program is numbers',
              md: 'A program sits in memory, in the same cells as its data. Each instruction is two bytes: a number for what to do, called its opcode, and an address. `LOAD` is 1, `OUT` is 8 and `HALT` is 0.\n\nThe word `listing` shows the program as the bytes in memory. The CPU only ever sees those numbers: the words are for people. Real tools usually show the bytes in hex.',
              code: 'listing\nLOAD x\nOUT\nHALT\nx: DATA 7' },
            { t: 'learn', h: 'Fetch, decode, execute', fig: 'cw-cycle',
              md: 'A CPU runs a program with one loop, over and over. Fetch: read the instruction at the address in the program counter, PC, and add 2 to PC, ready for the next. Decode: work out what the opcode means. Execute: do it.\n\nPC starts at 0, which is why a program starts at the top. Step through this one to watch PC and A change.',
              code: 'LOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5' },
            { t: 'choice', q: 'PC holds 6. What happens to it when the next instruction is fetched?',
              opts: ['It goes up by 2, to 8, ready for the next one', 'It goes back to 0', 'It stays at 6 until the program ends', 'It goes up by 1, to 7'], a: 0,
              why: 'Each instruction is two bytes, so the next one starts two cells on. Only a jump changes PC any other way.' },
            { t: 'learn', h: 'ADD and SUB',
              md: '`ADD y` adds the number in `y` to A, and `SUB y` takes it away. The answer stays in A, so a `STORE` can keep it, and an `OUT` can print it.\n\nA holds one byte, so answers wrap round past 255 and below 0, just as in Unit 1.',
              code: 'LOAD x\nSUB y\nOUT\nHALT\nx: DATA 9\ny: DATA 4' },
            { t: 'type', q: 'What is the opcode for `HALT`, the number the CPU sees?', answers: ['0', 'zero'],
              why: '`HALT` is 0, so a cell that holds nothing, all zeros, stops the CPU if it ever runs into one.' },
            { t: 'learn', h: 'The registers, step by step',
              md: 'The word `trace` prints the registers after every instruction: PC, A, and C, the carry flag. `ADD` and `SUB` set C when an answer goes past 255 or below 0.\n\nHere 200 + 100 is 300, too big for a byte: A wraps round to 44, which is 300 − 256, and C is set. The next lesson puts C to work.',
              code: 'trace\nLOAD x\nADD y\nSTORE sum\nHALT\nx: DATA 200\ny: DATA 100\nsum: DATA 0' },
            { t: 'blank', q: 'Print the total of `x` and `y`.',
              code: 'LOAD x\n___ y\n___\nHALT', gaps: ['ADD', 'OUT'],
              opts: ['ADD', 'OUT', 'SUB', 'STORE'],
              why: 'Load one number into A, add the other to it, and print A. `STORE` would keep the answer in memory without printing it.' },
            { t: 'code', q: 'Add `x` and `y`. Print the answer, and store it in `sum`.',
              starter: 'HALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0', alt: [{ x: 100, y: 55 }, { x: 0, y: 9 }],
              hint: 'Load `x`, add `y`, then `OUT` and `STORE sum`, all before the `HALT`.',
              sol: 'LOAD x\nADD y\nOUT\nSTORE sum\nHALT\nx: DATA 12\ny: DATA 30\nsum: DATA 0' }
          ]
        },
        {
          id: 'cw4l2', title: 'Loops and decisions', blurb: 'Jumps, and a CPU that chooses',
          steps: [
            { t: 'learn', h: 'Jumps',
              md: '`JUMP` puts a new address in PC, so the CPU carries on from there. Jumping back to an earlier label makes a loop. `JUMPZ` jumps only if A is 0, which is how a loop gets out.\n\nThis counts down: print `n`, take 1 off, and go round again, until `n` reaches 0.',
              code: 'loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3\none: DATA 1' },
            { t: 'choice', q: 'In the countdown, what makes the loop stop?',
              opts: ['`JUMPZ done`, once `n` is 0', '`HALT`, on every pass', '`JUMP loop`, when memory runs out', 'The CPU, after five passes'], a: 0,
              why: 'Each pass loads `n` and checks it. Once it’s 0, `JUMPZ` jumps past the loop to `HALT`.' },
            { t: 'spot', q: 'This should count down from 3, but it never stops. Which line is wrong?',
              code: 'loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE one\nJUMP loop\ndone: HALT\nn: DATA 3\none: DATA 1', a: 5,
              why: 'The new count has to go back into `n`. Storing it in `one` leaves `n` at 3 for ever, so `JUMPZ` is never taken.' },
            { t: 'learn', h: 'Are they equal?',
              md: 'There’s no instruction that compares two numbers, but taking one from the other does the job: if n − i is 0, they’re equal, and `JUMPZ` can act on it.\n\nThat’s how a loop can count up to a number and stop there.',
              code: 'LOAD n\nSUB i\nJUMPZ same\nHALT\nsame: LOAD n\nOUT\nHALT\nn: DATA 4\ni: DATA 4' },
            { t: 'code', q: 'Count up: print 1, 2, 3 and so on, up to the number in `n`.',
              starter: 'HALT\nn: DATA 4\ni: DATA 0\none: DATA 1', cells: [], alt: [{ n: 7 }, { n: 1 }],
              hint: 'Keep the count in `i`. Each time round, add 1 to it, store it and print it. Then `LOAD n` and `SUB i`: if that’s 0, you’ve reached `n`, so `JUMPZ` to a `HALT`.',
              sol: 'loop: LOAD i\nADD one\nSTORE i\nOUT\nLOAD n\nSUB i\nJUMPZ done\nJUMP loop\ndone: HALT\nn: DATA 4\ni: DATA 0\none: DATA 1' },
            { t: 'learn', h: 'Which is bigger? JUMPC',
              md: 'To compare, take away. `LOAD x` then `SUB y` works out x − y. If y is bigger, the answer goes below 0 and wraps round, and the CPU sets C, the carry flag, to say that it had to borrow.\n\n`JUMPC` jumps only when C is set, so after `SUB y` it means “jump if y was bigger”.',
              code: 'trace\nLOAD x\nSUB y\nHALT\nx: DATA 3\ny: DATA 5' },
            { t: 'choice', q: '`LOAD x` then `SUB y` sets C. What does that tell you?',
              opts: ['`y` is bigger than `x`', '`x` is bigger than `y`', '`x` and `y` are equal', '`x` is 0'], a: 0,
              why: 'C is set when the answer went below 0, which only happens when you take away more than there was.' },
            { t: 'code', q: 'Print the larger of `x` and `y`.',
              starter: 'HALT\nx: DATA 9\ny: DATA 14', alt: [{ x: 20, y: 3 }, { x: 6, y: 6 }, { x: 0, y: 255 }],
              hint: 'Work out x − y. If that sets C, `y` is bigger, so `JUMPC` to a part that prints `y`. Otherwise print `x`. Each part needs a `HALT` of its own.',
              sol: 'LOAD x\nSUB y\nJUMPC ybig\nLOAD x\nOUT\nHALT\nybig: LOAD y\nOUT\nHALT\nx: DATA 9\ny: DATA 14' }
          ]
        },
        {
          id: 'cw4l3', title: 'Build: multiplying', blurb: 'Three stages: a loop, a total, and too big for a byte', build: true,
          steps: [
            { t: 'learn', h: 'Multiplying is adding, again and again',
              md: 'The tiny CPU can add and take away, but it has no instruction to multiply. 6 × 4 is 6 added up four times, so a loop can do it: add `x` to a total, `n` times.\n\nMany early microprocessors had no multiply instruction either, and their programs multiplied with loops of adding, shifting the bits along to go faster. This build has three stages, and your program carries over.' },
            { t: 'code', q: 'Stage 1. Make the loop: print `x` once for each count of `n`, taking 1 off `n` each time round, and stop when `n` is 0.',
              starter: 'HALT\n' + CW_DATA, alt: [{ x: 9, n: 2 }, { x: 5, n: 0 }],
              nudge: 'The countdown from the last lesson is the skeleton: check `n` at the top, take 1 off, and jump back.',
              hint: 'At the top, `loop: LOAD n` and `JUMPZ done`. Then `SUB one`, `STORE n`, `LOAD x`, `OUT` and `JUMP loop`, with `done: HALT` after them.',
              sol: CW_LOOP1 },
            { t: 'code', carry: true, q: 'Stage 2. Now multiply: in place of printing `x` each time round, add it to `total`. When the loop ends, print `total`.',
              starter: CW_LOOP1 + '\n', alt: [{ x: 7, n: 3 }, { x: 5, n: 0 }, { x: 0, n: 9 }],
              nudge: 'The loop stays as it is. Only what happens inside it changes, and the printing moves to after it.',
              hint: 'In place of `LOAD x` and `OUT`: `LOAD total`, `ADD x` and `STORE total`. At `done`, `LOAD total` and `OUT` before the `HALT`.',
              sol: CW_LOOP2 },
            { t: 'code', carry: true, q: 'Stage 3. 20 × 15 is 300, too big for a byte. After each `ADD`, check the carry flag. If it’s set, print 255, the most a byte can hold, and stop.',
              starter: CW_LOOP2 + '\n', cells: [], alt: [{ x: 20, n: 15 }, { x: 16, n: 16 }, { x: 15, n: 17 }, { x: 9, n: 3 }],
              nudge: 'The carry flag is set by the `ADD` that went past 255, so the check goes straight after it, before the `STORE`.',
              hint: 'After `ADD x`, put `JUMPC big`. After the rest, add `big: LOAD max`, `OUT` and `HALT`, and a cell `max: DATA 255`.',
              sol: 'loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nLOAD total\nADD x\nJUMPC big\nSTORE total\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nbig: LOAD max\nOUT\nHALT\n' + CW_DATA + '\nmax: DATA 255',
              why: 'That completes Level 1. Switches, bits, gates, an adder, memory, and a CPU running your own machine code: that’s what sits under every program you’ll ever write. Stopping at the biggest value, rather than wrapping round, is called saturating, and real CPUs have instructions that do it.' }
          ]
        }
      ]
    }
  ]
};
