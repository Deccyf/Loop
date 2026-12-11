/* How computers work, Level 2 (units cw5 to cw8): negative numbers, circuits that choose, an ALU, and a bigger CPU.
   The same workbench as Level 1 (course-cw.js, sim-cw.js), with what the engine gained for this level:
   circuits can say `signed` (numbered wires are read as two's complement) and `show 0101 1100` (print only those rows of a long
   truth table: every row is still judged); the CPU has a second register, B, four flags (Z, N, C, V), immediate values (LOADI,
   ADDI, SUBI, ANDI, ORI, XORI, CMPI), AND, OR, XOR and CMP, INC B, DEC B and SWAP, and a jump for each flag set or clear, with
   JUMPLT and JUMPGE for signed numbers. A program's setup can be `signed`, so that what it prints is read as signed bytes. */
var CW2_L8S = 'signed\noutputs b7 b6 b5 b4 b3 b2 b1 b0';
var CW2_FLIP = 'f3 = NOT a3\nf2 = NOT a2\nf1 = NOT a1\nf0 = NOT a0';
var CW2_NEG = CW2_FLIP + '\nn0 = NOT f0\nn1 = XOR f1 f0\nc1 = AND f1 f0\nn2 = XOR f2 c1\nc2 = AND f2 c1\nn3 = XOR f3 c2';
var CW2_RAM1 = 'na = NOT a\nw0 = AND we na\nw1 = AND we a';
var CW2_RAM2 = CW2_RAM1 + '\nnd = NOT d\ns0 = AND d w0\nr0 = AND nd w0\nq0 = NOR r0 qn0\nqn0 = NOR s0 q0';
var CW2_RAM3 = CW2_RAM2 + '\ns1 = AND d w1\nr1 = AND nd w1\nq1 = NOR r1 qn1\nqn1 = NOR s1 q1\nm0 = AND q0 na\nm1 = AND q1 a\nout = OR m0 m1';
var CW2_ADD2 = 'cin = 0\nt0 = XOR a0 b0\ns0 = XOR t0 cin\nc0 = AND a0 b0\nd0 = AND t0 cin\nk0 = OR c0 d0\nt1 = XOR a1 b1\ns1 = XOR t1 k0';
var CW2_SUB2 = 'x0 = XOR b0 sub\nx1 = XOR b1 sub\ncin = sub\nt0 = XOR a0 x0\ns0 = XOR t0 cin\nc0 = AND a0 x0\nd0 = AND t0 cin\nk0 = OR c0 d0\nt1 = XOR a1 x1\ns1 = XOR t1 k0';
var CW2_FLAGS = 's0 = XOR a0 b0\nk0 = AND a0 b0\nt = XOR a1 b1\ns1 = XOR t k0\ne = AND a1 b1\nf = AND t k0\nk1 = OR e f';
var CW2_ALU1 = 'x = AND a b\ny = OR a b\nn0 = NOT op0\np = AND x n0\nq = AND y op0\nr = OR p q';
var CW2_ALU2 = 'x = AND a b\ny = OR a b\nn0 = NOT op0\np = AND x n0\nq = AND y op0\nlg = OR p q\nt = XOR a b\ns = XOR t cin\nd = AND t cin\ncout = OR x d\nn1 = NOT op1\nu = AND lg n1\nw = AND s op1\nr = OR u w';
var CW2_ALU3 = 'x = AND a b\ny = OR a b\nn0 = NOT op0\np = AND x n0\nq = AND y op0\nlg = OR p q\nbx = XOR b sub\nt = XOR a bx\ns = XOR t cin\nc = AND a bx\nd = AND t cin\ncout = OR c d\nn1 = NOT op1\nu = AND lg n1\nw = AND s op1\nr = OR u w';
var CW2_XY = 'x: DATA 18\ny: DATA 48';
var CW2_GCD1 = 'LOAD y\nSTORE B\nLOAD x\nCMP B\nJUMPNC big\nSWAP\nbig: SUB B\nOUT\nHALT\n' + CW2_XY;
var CW2_GCD2 = 'LOAD y\nSTORE B\nLOAD x\nloop: CMP B\nJUMPZ done\nJUMPNC big\nSWAP\nbig: SUB B\nJUMP loop\ndone: OUT\nHALT\n' + CW2_XY;
var CW2_GCD3 = 'LOAD y\nJUMPZ yzero\nSTORE B\nLOAD x\nJUMPZ xzero\nloop: CMP B\nJUMPZ done\nJUMPNC big\nSWAP\nbig: SUB B\nJUMP loop\nxzero: LOAD B\ndone: OUT\nHALT\nyzero: LOAD x\nOUT\nHALT\n' + CW2_XY;
COURSE_CW.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'cw5', title: 'Negative numbers',
    lessons: [
      {
        id: 'cw5l1', title: 'Two’s complement', blurb: 'Numbers below zero, in the same eight bits',
        steps: [
          { t: 'learn', h: 'Below zero',
            md: 'So far a byte has held 0 to 255. To hold numbers below zero, almost every computer uses two’s complement: the top bit keeps its place, but that place is worth −128, not 128. Every other bit is worth what it always was.\n\nThese lights are 11111011. Read the old way, that’s 251. Read as two’s complement, it’s −128 + 123, which is −5. The word `signed` asks the workbench for both readings.',
            code: 'signed\nb7 = 1\nb6 = 1\nb5 = 1\nb4 = 1\nb3 = 1\nb2 = 0\nb1 = 1\nb0 = 1' },
          { t: 'choice', q: 'In a signed byte, what is the top bit worth?',
            opts: ['−128', '128', '−1', '−127'], a: 0,
            why: 'The top place is worth 128 in an ordinary byte, and −128 in two’s complement. The other seven bits add up to 127 at most, so a byte with its top bit on is always below zero.' },
          { t: 'learn', h: 'The same bits, read two ways', fig: 'cw-signed',
            md: 'Nothing in a byte says whether it’s signed. 11111111 is 255 read one way and −1 read the other, and the bits are the same. The program decides which it means.\n\nWith the top bit off, both readings agree, from 0 to 127. With it on, the signed reading is 256 less: 128 becomes −128, and 255 becomes −1. So a signed byte runs from −128 to 127.',
            code: 'signed\nb7 = 1\nb6 = 1\nb5 = 1\nb4 = 1\nb3 = 1\nb2 = 1\nb1 = 1\nb0 = 1' },
          { t: 'type', q: 'What is 10000000 as a signed byte?', answers: ['-128', '−128', 'minus 128'],
            why: 'Only the top bit is on, and its place is worth −128. It’s the lowest number a signed byte can hold.' },
          { t: 'learn', h: 'Flip the bits, and add 1',
            md: 'To turn a number into its negative, flip every bit, then add 1. Take 5, which is 00000101. Flipped, it’s 11111010. Add 1, and it’s 11111011: the −5 from the first card.\n\nThe CPU gets there without being told. 0 − 5 wraps round below zero, as in Level 1, and lands on those very bits. Run this, then take the `signed` line out and run it again.',
            code: 'signed\nLOAD zero\nSUB x\nOUT\nHALT\nzero: DATA 0\nx: DATA 5' },
          { t: 'order', q: 'To find −6, start from 6, flip every bit, then add 1. Put the three bytes in that order.',
            lines: ['00000110', '11111001', '11111010'],
            why: '6 is 00000110. Flipped, it’s 11111001, and adding 1 gives 11111010. Check it: −128 + 64 + 32 + 16 + 8 + 2 is −6.' },
          { t: 'learn', h: 'Why it’s done this way',
            md: 'There are other ways to write a negative number, such as keeping one bit for the sign and the rest for the size. That way has two zeros, +0 and −0, and needs a different circuit for adding.\n\nTwo’s complement has one zero, and something better: the adder you built in Level 1 adds signed numbers correctly, without being changed at all. That’s why CPUs use it.\n\n`DATA` takes numbers below zero too, and stores them this way.',
            code: 'signed\nLOAD x\nADD y\nOUT\nHALT\nx: DATA 5\ny: DATA -3' },
          { t: 'choice', q: 'Why do CPUs use two’s complement for negative numbers?',
            opts: ['One adder works for signed and unsigned numbers alike', 'It lets a byte hold numbers bigger than 255', 'It uses fewer bits than an unsigned number does', 'It’s the only way to tell a number from a letter'], a: 0,
            why: 'The bits add up the same way whichever reading you choose, so one circuit does both jobs. The range moves, from 0 to 255 over to −128 to 127, but it’s still 256 values.' },
          { t: 'spot', q: 'These lights should show −3, which is 11111101. One line is wrong. Which?',
            code: 'b7 = 1\nb6 = 1\nb5 = 1\nb4 = 1\nb3 = 1\nb2 = 1\nb1 = 1\nb0 = 1', a: 7,
            why: 'As written, every light is on, which is −1. For −3, the light worth 2 has to be off: −1 − 2 is −3.' },
          { t: 'code', q: 'Make the eight lights show −20.', setup: CW2_L8S, hideGoal: true,
            starter: CW_OFF8,
            hint: 'Start from 20, which is 00010100. Flip every bit to get 11101011, then add 1: 11101100.',
            sol: 'b7 = 1\nb6 = 1\nb5 = 1\nb4 = 0\nb3 = 1\nb2 = 1\nb1 = 0\nb0 = 0',
            why: 'Read unsigned, the same lights are 236, which is 256 − 20. In a byte, a number below zero is always stored as 256 minus its size.' }
        ]
      },
      {
        id: 'cw5l2', title: 'Overflow and the carry', blurb: 'When the answer doesn’t fit, and how the CPU knows',
        steps: [
          { t: 'learn', h: 'Adding signed numbers',
            md: 'Add 5 and −3 on the CPU. In bits that’s 00000101 + 11111101, which comes to 1 00000010: nine bits. The ninth is the carry, and the eight that stay are 2, the right answer.\n\nSo the carry flag, C, is set here, and nothing has gone wrong. With signed numbers a carry is simply dropped.\n\nThe trace of a signed program shows four flags under the letters ZNCV, with a digit for each. After the `ADD` it reads 0010: only C is set. The next cards meet the others.',
            code: 'signed\ntrace\nLOAD x\nADD y\nOUT\nHALT\nx: DATA 5\ny: DATA -3' },
          { t: 'choice', q: 'On the CPU, −1 + 1 is 11111111 + 00000001. What does it leave in A, and in C?',
            opts: ['0 in A, and C set', '0 in A, and C clear', '256 in A, and C clear', '−2 in A, and C set'], a: 0,
            why: 'The sum is 1 00000000. The eight bits that stay are 0, which is right, and the ninth sets C. For signed numbers, that carry means nothing.' },
          { t: 'learn', h: 'Overflow',
            md: 'Now add 100 and 100. The bits come to 11001000, which is 200. There’s no carry: it fits in a byte. But a signed byte stops at 127, and read as signed, those bits are −56. Two numbers above zero have given one below it.\n\nThat’s overflow, and the CPU has a flag for it: V. It’s set when the answer, read as signed, doesn’t fit. Of the other two, N is the answer’s top bit, the one that makes it negative, and Z is set when the answer is 0. After this `ADD`, the trace reads 0101: N and V.',
            code: 'signed\ntrace\nLOAD x\nADD y\nOUT\nHALT\nx: DATA 100\ny: DATA 100' },
          { t: 'choice', q: 'Which of these sums sets V, the overflow flag?',
            opts: ['127 + 1', '−1 + 1', '5 + −3', '−100 + 100'], a: 0,
            why: '127 is the most a signed byte holds, so 127 + 1 can’t fit: the bits come out as −128. The others have answers between −128 and 127. Adding a number above zero to one below it can never overflow.' },
          { t: 'learn', h: 'Two flags, two readings',
            md: 'The CPU doesn’t know which reading you have in mind, so every `ADD` and `SUB` sets both flags. C says the unsigned answer didn’t fit: it went past 255, or below 0. V says the signed answer didn’t fit: it went past 127, or below −128.\n\nHere the bytes 200 and 100 are added, and C is set but not V. As unsigned numbers that’s 300, too big. As signed ones it’s −56 + 100, as the trace shows it, which is 44, and correct. A program looks at the flag that matches the numbers it means.',
            code: 'signed\ntrace\nLOAD x\nADD y\nHALT\nx: DATA 200\ny: DATA 100' },
          { t: 'choice', q: 'The CPU adds −100 and −100: the bits are 10011100 + 10011100. Which flags does the `ADD` set?',
            opts: ['C and V', 'C only', 'V only', 'Neither of them'], a: 0,
            why: 'As unsigned numbers it’s 156 + 156 = 312, past 255, so C is set. As signed ones it’s −200, below −128, so V is set too. What’s left in A is 56, which is wrong both ways.' },
          { t: 'learn', h: 'When it matters',
            md: 'Overflow bites real systems. Many computers count time as the seconds since the start of 1970, and older ones keep the count in a signed number of 32 bits. The most that holds is 2,147,483,647, which the count reaches at 03:14:07 UTC on 19 January 2038. One second later it wraps round to a huge negative number, and the date jumps back to December 1901.\n\nIt’s known as the Year 2038 problem. The cure is a 64-bit count, which modern systems already use.' },
          { t: 'type', q: 'What is the largest number a signed byte can hold?', answers: ['127'],
            why: 'The top bit is taken up by −128, so the most the other seven can add is 64 + 32 + 16 + 8 + 4 + 2 + 1 = 127.' },
          { t: 'learn', h: 'JUMPV',
            md: '`JUMPC` jumps when C is set. `JUMPV` does the same for V: it jumps when the last `ADD` or `SUB` overflowed. A program that works in signed numbers puts it straight after the sum, to catch an answer that can’t be trusted.\n\nHere 100 + 27 is 127, which just fits, so the jump isn’t taken and the answer is printed. Change `y` to 28 and run it again.',
            code: 'signed\nLOAD x\nADD y\nJUMPV over\nOUT\nover: HALT\nx: DATA 100\ny: DATA 27' },
          { t: 'code', q: 'A thermometer keeps `temp` as a signed byte. Add `rise` to it, where `rise` is never below zero, and print the new temperature. If the sum overflows, print 127, the most a signed byte can hold.', setup: 'signed',
            starter: 'HALT\ntemp: DATA 100\nrise: DATA 50\ntop: DATA 127', cells: [], alt: [{ temp: -20, rise: 30 }, { temp: 100, rise: 27 }, { temp: -100, rise: 27 }, { temp: 60, rise: 90 }],
            hint: 'Load `temp` and add `rise`. Straight after the `ADD`, put `JUMPV over`. Otherwise `OUT` and `HALT`. At `over`, load `top`, then `OUT` and `HALT`.',
            sol: 'LOAD temp\nADD rise\nJUMPV over\nOUT\nHALT\nover: LOAD top\nOUT\nHALT\ntemp: DATA 100\nrise: DATA 50\ntop: DATA 127',
            why: 'With `JUMPC` in place of `JUMPV`, −20 + 30 would have been caught by mistake: its bits carry, though the answer, 10, is fine.' }
        ]
      },
      {
        id: 'cw5l3', title: 'Build: a negator', blurb: 'Three stages: flip the bits, add one, and catch the number with no opposite', build: true,
        steps: [
          { t: 'learn', h: 'A circuit that changes the sign',
            md: 'Flip the bits and add 1: that recipe is simple enough to build from gates. This build makes a negator for 4-bit signed numbers, which run from −8 to 7, in three stages. Your lines carry over.\n\nFirst the flip. Then the adding, with a chain of half adders. Last, a warning wire for the one number that has no opposite.' },
          { t: 'code', setup: 'signed\ninputs a3 a2 a1 a0\noutputs f3 f2 f1 f0', q: 'Stage 1. Flip every bit: `f3 f2 f1 f0` are the opposites of `a3 a2 a1 a0`. The table shows both as signed numbers, so you can see how far each `f` is from the negative you’re after.', starter: '',
            nudge: 'One gate flips one bit, and there are four bits.',
            hint: 'Four lines, one for each bit: `f3 = NOT a3`, and the same for 2, 1 and 0.',
            sol: CW2_FLIP },
          { t: 'code', setup: 'signed\ninputs a3 a2 a1 a0\noutputs n3 n2 n1 n0', carry: true, q: 'Stage 2. Each `f` is one too low. Add 1 to the flipped bits, to make `n3 n2 n1 n0`. Adding 1 always flips bit 0. Each bit after it flips only when there’s a carry from the bit below.',
            starter: CW2_FLIP + '\n',
            nudge: 'It’s a half adder for each bit: XOR for the sum, and AND for the carry into the next bit. The carry into bit 1 is `f0` itself.',
            hint: '`n0 = NOT f0`. Then `n1 = XOR f1 f0` and `c1 = AND f1 f0`, `n2 = XOR f2 c1` and `c2 = AND f2 c1`, and last `n3 = XOR f3 c2`.',
            sol: CW2_NEG },
          { t: 'code', setup: 'signed\ninputs a3 a2 a1 a0\noutputs n3 n2 n1 n0 v', carry: true, q: 'Stage 3. One row is wrong: −8 comes out as −8, because 8 is too big for four signed bits. Add an output `v` that is 1 for that row only: when the number going in and the number coming out are both below zero.',
            starter: CW2_NEG + '\n',
            nudge: 'A number is below zero when its top bit is 1, and both top bits are already wires in your circuit.',
            hint: 'One more gate: `v = AND a3 n3`.',
            sol: CW2_NEG + '\nv = AND a3 n3',
            why: 'A byte has the same gap: it holds −128 but not 128, so negating −128 gives −128 back, with the overflow flag set. A program that takes the size of a number without checking for that has a bug waiting.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'cw6', title: 'Circuits that choose',
    lessons: [
      {
        id: 'cw6l1', title: 'The multiplexer', blurb: 'A switch made of gates',
        steps: [
          { t: 'learn', h: 'Two wires can’t share',
            md: 'A CPU is always choosing: this number or that one, the next instruction or a jump. Suppose `out` should carry `a` at some times and `b` at others. Joining both to it doesn’t work, and the workbench stops you.\n\nOn a real chip it’s worse. If one output pushes a wire to 1 while another pulls it to 0, current pours straight from one into the other, and the wire shows neither. Choosing needs a circuit of its own.',
            code: 'inputs a b\nout = a\nout = b', oops: true },
          { t: 'learn', h: 'The multiplexer',
            md: 'A multiplexer, or mux, has two data inputs, `a` and `b`, and a select input, `s`. When `s` is 0 its output is `a`, and when `s` is 1 it’s `b`.\n\nIt takes four gates. One AND lets `a` through only while `s` is 0, another lets `b` through only while `s` is 1, and an OR joins them. Only one AND can be open at a time, so nothing fights.',
            code: 'inputs s a b\nns = NOT s\nx = AND a ns\ny = AND b s\nout = OR x y' },
          { t: 'choice', q: 'A mux has `s` at 1, `a` at 1 and `b` at 0. What is its output?',
            opts: ['0, because `s` chooses `b`', '1, because `s` chooses `a`', '1, because either input is 1', '0, because the inputs differ'], a: 0,
            why: 'With `s` at 1, the output is whatever `b` is, and `a` is ignored.' },
          { t: 'blank', q: 'Finish the mux: `out` is `a` when `s` is 0, and `b` when `s` is 1.',
            code: 'ns = NOT s\nx = ___ a ns\ny = ___ b s\nout = ___ x y', gaps: ['AND', 'AND', 'OR'],
            opts: ['AND', 'AND', 'OR', 'XOR', 'NOT'],
            why: 'Each AND is a gate in the everyday sense: it lets its data through only while its other input is 1. The OR joins the two paths, and only one of them is ever open.' },
          { t: 'learn', h: 'An if, made of gates',
            md: 'A mux is how hardware says “if”. After every instruction, the tiny CPU has to choose what goes into PC: the address of the next instruction, or the address in a jump. That’s a mux, and for `JUMPZ`, the wire that says A is 0 does the selecting.\n\nTo choose between two numbers, use a mux for each bit, all sharing one `s`. This one chooses between two 2-bit numbers. Its whole table has 32 rows, so `show` picks four of them to print.',
            code: 'inputs s a1 a0 b1 b0\nshow 00111 10111 01001 11001\nns = NOT s\nx1 = AND a1 ns\ny1 = AND b1 s\no1 = OR x1 y1\nx0 = AND a0 ns\ny0 = AND b0 s\no0 = OR x0 y0' },
          { t: 'learn', h: 'More to choose from',
            md: 'With two select wires, a mux can choose among four inputs. Read `s1 s0` as a binary number: it’s the number of the input that gets through. 00 picks `d0`, 01 picks `d1`, 10 picks `d2` and 11 picks `d3`.\n\nEach AND here has three inputs: a data wire, and the two select wires as they must be for that wire’s turn. Three select wires would choose among eight, and each one more doubles it.',
            code: 'inputs s1 s0 d3 d2 d1 d0\nshow 000001 010010 100100 111000 110111\nn1 = NOT s1\nn0 = NOT s0\nt0 = AND d0 n1 n0\nt1 = AND d1 n1 s0\nt2 = AND d2 s1 n0\nt3 = AND d3 s1 s0\nout = OR t0 t1 t2 t3' },
          { t: 'type', q: 'A mux has three select wires. How many data inputs can it choose among?', answers: ['8', 'eight'],
            why: '2 × 2 × 2 = 8: three bits make eight patterns, one for each input.' },
          { t: 'spot', q: 'This mux should give `a` when `s` is 0, and `b` when `s` is 1. One line is wrong. Which?',
            code: 'inputs s a b\nns = NOT s\nx = AND a ns\ny = AND b ns\nout = OR x y', a: 4,
            why: 'Both ANDs open when `s` is 0, and neither when it’s 1. The AND for `b` should take `s` itself, so that `b` gets through when `s` is 1.' },
          { t: 'code', q: 'Make a mux from NAND gates only, four at most: `out` is `a` when `s` is 0, and `b` when `s` is 1.', setup: 'inputs s a b\noutputs out', only: ['NAND'], most: 4,
            starter: '',
            hint: 'Keep the shape of the mux, and make every gate a NAND. `ns = NAND s s` is the NOT. Then `x = NAND a ns`, `y = NAND b s` and `out = NAND x y`.',
            sol: 'ns = NAND s s\nx = NAND a ns\ny = NAND b s\nout = NAND x y',
            why: 'Two ANDs feeding an OR do the same job as two NANDs feeding a NAND: the flips cancel out. It’s one reason chips are so often built from NANDs.' }
        ]
      },
      {
        id: 'cw6l2', title: 'The decoder', blurb: 'One wire for each number',
        steps: [
          { t: 'learn', h: 'From a number to a wire',
            md: 'A decoder takes a binary number in, and has one output for each value the number could have. Exactly one output is 1 at a time: the one whose number is on the inputs.\n\nThis one has two inputs, so four outputs. Each is an AND that spots one pattern: `d2` is 1 only when `a1` is 1 and `a0` is 0, which is 10, or 2. In the table, a single 1 moves along as the number counts up.',
            code: 'inputs a1 a0\noutputs d3 d2 d1 d0\nn1 = NOT a1\nn0 = NOT a0\nd3 = AND a1 a0\nd2 = AND a1 n0\nd1 = AND n1 a0\nd0 = AND n1 n0' },
          { t: 'choice', q: 'A decoder has three inputs. How many outputs does it have?',
            opts: ['8', '3', '6', '9'], a: 0,
            why: 'Three bits make 2 × 2 × 2 = 8 patterns, and a decoder has one output for each. Four inputs would give 16.' },
          { t: 'learn', h: 'Choosing a memory cell',
            md: 'This is how memory finds a cell. The address goes into a decoder, and each output leads to one cell, so only the cell with that address is chosen. The tiny CPU’s 256 cells need a decoder with eight inputs and 256 outputs.\n\nStoring needs one thing more. Each output is ANDed with a write wire, `we`, so that the chosen cell’s latch opens only when the CPU means to store. Here `w1` would go to cell 1’s enable, the `e` of the D latch you built in Level 1.',
            code: 'inputs a we\nna = NOT a\nw1 = AND we a\nw0 = AND we na' },
          { t: 'learn', h: 'Decoding an instruction',
            md: 'The other great use is inside the CPU. An instruction’s opcode goes into a decoder, and the output that comes on switches on the parts that instruction needs. That’s the “decode” in fetch, decode, execute.\n\nHere are the tiny CPU’s first four opcodes, 0 to 3, as two bits. When the opcode is 01, the wire called `load` is on, and the rest are off.',
            code: 'inputs o1 o0\noutputs halt load store add\nn1 = NOT o1\nn0 = NOT o0\nhalt = AND n1 n0\nload = AND n1 o0\nstore = AND o1 n0\nadd = AND o1 o0' },
          { t: 'type', q: 'A memory chip has 5 address wires. How many cells can its decoder choose among?', answers: ['32', 'thirty-two', 'thirty two'],
            why: 'Each address wire doubles it: 2, 4, 8, 16, 32.' },
          { t: 'learn', h: 'On a real chip',
            md: 'Decoders have been sold as chips for decades. The 74HC138 is a 3-to-8 decoder: three address inputs, eight outputs, and three enable inputs, and one of its usual jobs is waking one memory chip out of several. Its outputs are upside down: the chosen one goes to 0, and the rest stay at 1.\n\nA mux has a decoder inside it, too. Look back at the mux with four inputs: its four ANDs spot the patterns of `s1 s0`, just as a decoder’s do, with a data wire added to each.' },
          { t: 'choice', q: 'In a decoder with no enable, how many outputs are 1 at any moment?',
            opts: ['Exactly one', 'One for each 1 in the input', 'Half of them', 'It changes from row to row'], a: 0,
            why: 'Each output spots one pattern of the inputs, and the inputs can only show one pattern at a time. With an enable, none are on while the decoder is switched off.' },
          { t: 'spot', q: 'This decoder’s outputs should come on in turn: `d0` for 00, up to `d3` for 11. One line is wrong. Which?',
            code: 'inputs a1 a0\nn1 = NOT a1\nn0 = NOT a0\nd0 = AND n1 n0\nd1 = AND a1 n0\nd2 = AND a1 n0\nd3 = AND a1 a0', a: 5,
            why: '`d1` is for 01: `a1` off and `a0` on, so it should be `AND n1 a0`. As written it’s the same as `d2`, and nothing comes on for 01.' },
          { t: 'code', q: 'Make a 2-to-4 decoder with an enable. While `en` is 1, exactly one of `d3 d2 d1 d0` is 1: the one numbered by `a1 a0`. While `en` is 0, all four are 0.', setup: 'inputs en a1 a0\noutputs d3 d2 d1 d0',
            starter: '',
            hint: 'Flip both address bits with NOTs. Then each output is an AND of three wires: `en`, and the two that spot its pattern, such as `d2 = AND en a1 n0`.',
            sol: 'n1 = NOT a1\nn0 = NOT a0\nd0 = AND en n1 n0\nd1 = AND en n1 a0\nd2 = AND en a1 n0\nd3 = AND en a1 a0' }
        ]
      },
      {
        id: 'cw6l3', title: 'Build: a memory with an address', blurb: 'Three stages: choose a cell, store a bit, and read it back', build: true,
        steps: [
          { t: 'learn', h: 'Two cells, one address wire',
            md: 'A decoder to choose where to write, latches to hold the bits, and a mux to choose what to read: that’s a memory. This build makes the smallest one there is, two cells of one bit each, in three stages. Your lines carry over.\n\nIts inputs are an address `a`, a data bit `d`, and `we`, which is 1 when the CPU means to store. A PC’s memory is the same plan, billions of times over. Its cells are made more cheaply, each bit held as a tiny electric charge, but the decoding and the choosing are as they are here.' },
          { t: 'code', setup: 'inputs a d we\noutputs w1 w0', q: 'Stage 1. Choose the cell to write. `w0` is 1 when `we` is 1 and the address `a` is 0. `w1` is 1 when `we` is 1 and `a` is 1.', starter: '',
            nudge: 'It’s a decoder with one address bit, and `we` as its enable.',
            hint: '`na = NOT a`, then `w0 = AND we na` and `w1 = AND we a`.',
            sol: CW2_RAM1 },
          { t: 'code', setup: 'inputs a d we\noutputs q0\ntry 011 010 000 101 001 111 000', carry: true, q: 'Stage 2. Make cell 0: a D latch that stores `d` while `w0` is 1, and holds it otherwise. Its output is `q0`. Writing to address 1 must leave it alone.',
            starter: CW2_RAM1 + '\n',
            nudge: 'It’s the D latch from Level 1, with `w0` as its enable.',
            hint: '`nd = NOT d`, then `s0 = AND d w0` and `r0 = AND nd w0`, and the two NORs: `q0 = NOR r0 qn0` and `qn0 = NOR s0 q0`.',
            sol: CW2_RAM2 },
          { t: 'code', setup: 'inputs a d we\noutputs out\ntry 011 101 000 100 111 010 001 100 000', carry: true, q: 'Stage 3. Add cell 1: a second latch, which listens to `w1`, with the output `q1`. Then read: `out` is `q0` when `a` is 0, and `q1` when `a` is 1.',
            starter: CW2_RAM2 + '\n',
            nudge: 'Cell 1 is cell 0 again, with `w1` in place of `w0`. Reading is a mux, with the address as its select.',
            hint: 'Cell 1: `s1 = AND d w1`, `r1 = AND nd w1`, `q1 = NOR r1 qn1` and `qn1 = NOR s1 q1`. Then the mux: `m0 = AND q0 na`, `m1 = AND q1 a` and `out = OR m0 m1`.',
            sol: CW2_RAM3,
            why: 'A decoder steers the write, a mux steers the read, and the address does both. Notice that the steps wrote to each cell before reading it: a real memory wakes up holding rubbish, so a program has to store before it loads.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'cw7', title: 'An ALU',
    lessons: [
      {
        id: 'cw7l1', title: 'Subtracting with an adder', blurb: 'Take away by adding the negative',
        steps: [
          { t: 'learn', h: 'No subtractor needed', fig: 'cw-addsub',
            md: 'A CPU has a part that does its sums, called the arithmetic logic unit, or ALU. You might expect it to hold an adder and a subtractor. It holds only the adder.\n\nTaking `b` away is the same as adding −b, and Unit 5 showed how to make −b: flip the bits of `b`, and add 1. So a − b is a, plus `b` flipped, plus 1. The flipping is a row of gates in front of the adder. The extra 1 goes in at the carry input of bit 0, which was going spare.' },
          { t: 'learn', h: 'A flipper with a switch',
            md: 'The adder has to add at some times and subtract at others, so the flipping must be switchable. XOR does it. With `sub` at 0, `XOR b sub` is just `b`. With `sub` at 1, it’s `b` flipped.\n\nOne wire, `sub`, can then do both jobs at once: it flips every bit of `b`, and it goes into the carry input as the 1 to add.',
            code: 'inputs sub b\nbx = XOR b sub' },
          { t: 'choice', q: 'What does `XOR b 1` give?',
            opts: ['The opposite of `b`', 'The same as `b`', 'Always 1', 'Always 0'], a: 0,
            why: 'XOR is 1 when its inputs differ. Against a 1, that’s when `b` is 0: it flips. Against a 0, it passes `b` through unchanged.' },
          { t: 'learn', h: 'One bit of it',
            md: 'Here’s one bit of an adder that can subtract: a full adder, with an XOR in front of `b`. Look at the row where `sub`, `a`, `b` and `cin` are all 1. That’s 1 − 1 in bit 0, where `cin` is the added 1. The sum is 0, as it should be, and the carry out is 1.\n\nThe last row is 0 − 1. Its sum bit is 1, and its carry out is 0. When an adder subtracts, a carry out of 0 means the answer went below zero.',
            code: 'inputs sub a b cin\nshow 0110 1111 1101 1011\nbx = XOR b sub\nt = XOR a bx\ns = XOR t cin\nc = AND a bx\nd = AND t cin\ncout = OR c d' },
          { t: 'learn', h: 'Carry, or borrow?',
            md: 'So an adder that subtracts gives a carry of 1 when there was no need to borrow, and 0 when there was. Some CPUs keep the flag just like that: on Arm chips, and on the 6502 of the BBC Micro, C after a subtraction means “no borrow”.\n\nOthers, the x86 chips in most PCs among them, flip it first, so that C means “borrow”. The tiny CPU does the same, which is why `JUMPC` after a `SUB` has always meant “it went below zero”.' },
          { t: 'choice', q: 'To work out a − b, what does the adder add up?',
            opts: ['`a`, the flipped bits of `b`, and 1', '`a`, `b`, and a carry of 1', 'The flipped bits of `a`, and `b`', '`a` and `b`, then it flips the answer'], a: 0,
            why: 'Flipping `b` and adding 1 makes −b, and a plus −b is a − b. The 1 goes in at the carry input of bit 0.' },
          { t: 'blank', q: 'This is bit 0 of an adder that subtracts when `sub` is 1. Fill in the gate that flips `b0`, and the wire that adds the 1.',
            code: 'bx = ___ b0 sub\nt = XOR a0 bx\ns0 = XOR t ___', gaps: ['XOR', 'sub'],
            opts: ['XOR', 'sub', 'AND', 'a0', 'NOT'],
            why: 'XOR flips `b0` only while `sub` is 1. The carry into bit 0 is `sub` too: 0 when adding, and the extra 1 when subtracting.' },
          { t: 'code', q: 'Here are two full adders, chained to add the 2-bit numbers `a` and `b`. Make them subtract when `sub` is 1, and still add when it’s 0.', setup: 'inputs sub a1 a0 b1 b0\noutputs s1 s0\nshow 00101 00110 11101 11110 11010 11111',
            starter: CW2_ADD2,
            hint: 'Add `x0 = XOR b0 sub` and `x1 = XOR b1 sub`, and use `x0` and `x1` wherever the adders take `b0` and `b1`. Then change the first line to `cin = sub`.',
            sol: CW2_SUB2,
            why: 'Two XORs and one wire have turned an adder into an adder and subtractor. An 8-bit one is the same, with eight XORs.' }
        ]
      },
      {
        id: 'cw7l2', title: 'Flags, and choosing the answer', blurb: 'One result out of several, and four wires that describe it',
        steps: [
          { t: 'learn', h: 'Work everything out, then choose', fig: 'cw-alu',
            md: 'An ALU doesn’t wait to be told what to do. It works out every answer it knows at once, the AND of its inputs, the OR, the sum, and a multiplexer lets one of them out. The wires that steer the mux come from the instruction decoder.\n\nThis is one bit of the idea, with two answers. When `op` is 0 the result is `a` AND `b`, and when it’s 1, it’s `a` OR `b`.',
            code: 'inputs op a b\nx = AND a b\ny = OR a b\nn = NOT op\np = AND x n\nq = AND y op\nr = OR p q' },
          { t: 'choice', q: 'An ALU can AND, OR and add. While an `ADD` instruction runs, what do its AND and OR gates do?',
            opts: ['They work out their answers too, and the mux ignores them', 'They switch off, to save the adder some time', 'They wait for the adder to finish first', 'They check the adder’s answer for mistakes'], a: 0,
            why: 'Gates can’t stop: whatever is on their inputs, they give an output. Every answer is always there, and the mux lets out the one the instruction asked for.' },
          { t: 'learn', h: 'AND and OR on whole bytes',
            md: 'The tiny CPU has instructions for these. `AND x` works on A and the cell `x`, a bit at a time: each bit of the answer is 1 only where both had a 1. That makes it good for keeping some bits and clearing the rest. An `AND` with 00001111 keeps the low four bits, which is the last hex digit: here, the B of `0x4B`, which is 11.\n\n`OR x` gives a 1 wherever either had one, so it switches bits on. In ASCII, a small letter is its capital with the bit worth 32 switched on: K is 75, and k is 107. There’s an `XOR x` too, which flips the bits of A wherever `x` has a 1.',
            code: 'LOAD x\nAND low\nOUT\nLOAD x\nOR bit5\nOUT\nHALT\nx: DATA 0x4B\nlow: DATA 0b00001111\nbit5: DATA 32' },
          { t: 'type', q: 'What does 12 AND 10 come to? In bits, that’s 1100 AND 1010.', answers: ['8', '1000', 'eight', '0b1000'],
            why: 'Only the bit worth 8 is 1 in both, so the answer is 1000, which is 8. OR would give 1110, which is 14.' },
          { t: 'learn', h: 'Four flags from a few gates',
            md: 'Beside the result, the ALU sends out the four flags, and each is cheap to make. N is the result’s top bit, so it’s just a wire. Z is a NOR of every result bit: 1 only when all of them are 0. C is the carry out of the top bit’s adder.\n\nV is the clever one. A signed sum has gone wrong exactly when the carry into the top bit and the carry out of it differ, so V is one XOR. This circuit makes Z and N for a 4-bit result, `r`. With `signed` on, the table shows that N is 1 on just the rows where `r` is below zero.',
            code: 'signed\ninputs r3 r2 r1 r0\nshow 0000 0001 0111 1000 1111\nz = NOR r3 r2 r1 r0\nn = r3' },
          { t: 'choice', q: 'An 8-bit ALU adds 01100100 and 01100100, which is 100 + 100, and gets 11001000. Which flags does it set?',
            opts: ['N and V', 'C and V', 'N and C', 'Z and C'], a: 0,
            why: 'The top bit of the result is 1, so N is set. Nothing was carried out of the top, so C is clear. But the carry into the top bit was 1 and the carry out of it was 0. They differ, so V is set: as signed numbers, 100 + 100 doesn’t fit.' },
          { t: 'learn', h: 'A chip from 1970',
            md: 'In 1970 Texas Instruments put a complete ALU on one chip, the 74181. It took two 4-bit numbers, could do any of 16 logic operations and 16 arithmetic ones on them, and passed a carry on, so that two chips side by side made an 8-bit ALU and four made 16 bits. Many minicomputers of the 1970s had their sums done by a row of them.\n\nThe ALU in a modern CPU is 64 bits wide and does more, but the plan is the one on these cards: every answer at once, a mux to choose, and flags on the side.' },
          { t: 'spot', q: 'These lines should make the Z and N flags for a 4-bit result. One is wrong. Which?',
            code: 'inputs r3 r2 r1 r0\nz = OR r3 r2 r1 r0\nn = r3', a: 2,
            why: 'An OR is 1 when any bit is 1, which is the opposite of what Z means. Z is 1 only when every bit is 0, and that’s a NOR.' },
          { t: 'code', q: 'Give this 2-bit adder its flags. It’s there already, with its two carries: `k0` goes into the top bit, and `k1` comes out of it. Add `z`, `n`, `c` and `v`.', setup: 'signed\ninputs a1 a0 b1 b0\noutputs s1 s0 z n c v',
            starter: CW2_FLAGS,
            hint: '`z = NOR s1 s0`, since Z is 1 when every result bit is 0. `n = s1`, the top bit. `c = k1`, the carry out. And `v = XOR k0 k1`: the two carries differ.',
            sol: CW2_FLAGS + '\nz = NOR s1 s0\nn = s1\nc = k1\nv = XOR k0 k1',
            why: 'Look down the table: `v` is 1 on exactly the rows where the signed answer is wrong, such as 1 + 1 coming out as −2. Two gates and two wires, and the CPU knows all it needs to about its answer.' }
        ]
      },
      {
        id: 'cw7l3', title: 'Build: an ALU', blurb: 'Three stages: logic, an adder, then subtraction', build: true,
        steps: [
          { t: 'learn', h: 'One slice of an ALU',
            md: 'An ALU is built a bit at a time. This build makes one slice: the gates for a single bit of `a` and `b`, with a carry in and a carry out. Eight slices side by side, each passing its carry to the next, make the ALU of a CPU like the tiny one. It has three stages, and your lines carry over.\n\nFirst the logic, AND and OR, with a mux to choose. Then an adder, and a bigger choice. Last, subtraction, for the price of two more gates.' },
          { t: 'code', setup: 'inputs op0 a b\noutputs r', q: 'Stage 1. Make the logic half. When `op0` is 0, `r` is `a` AND `b`. When `op0` is 1, `r` is `a` OR `b`.', starter: '',
            nudge: 'Work out both answers, then choose between them with a mux whose select is `op0`.',
            hint: '`x = AND a b` and `y = OR a b`. Then the mux: `n0 = NOT op0`, `p = AND x n0`, `q = AND y op0` and `r = OR p q`.',
            sol: CW2_ALU1 },
          { t: 'code', setup: 'inputs op1 op0 a b cin\noutputs r cout\nshow 00110 01100 10110 10111 10001 11101', carry: true, q: 'Stage 2. Add an adder. When `op1` is 1, `r` is the sum bit of `a` + `b` + `cin`. When `op1` is 0, `r` is the logic answer from before. `cout` is always the adder’s carry.',
            starter: CW2_ALU1 + '\n',
            nudge: 'The adder is the full adder from Level 1. A second mux, steered by `op1`, chooses between its sum and the logic answer.',
            hint: 'Rename the old `r` to `lg`. Add `t = XOR a b`, `s = XOR t cin`, `d = AND t cin` and `cout = OR x d`, where `x` is the AND you already have. Then `n1 = NOT op1`, `u = AND lg n1`, `w = AND s op1` and `r = OR u w`.',
            sol: CW2_ALU2 },
          { t: 'code', setup: 'inputs sub op1 op0 a b cin\noutputs r cout\nshow 010110 110111 110101 110011 000110 101100', carry: true, q: 'Stage 3. Make it subtract. When `sub` is 1, the adder takes `b` flipped. The AND and the OR still take `b` as it is.',
            starter: CW2_ALU2 + '\n',
            nudge: 'The adder can’t share the logic half’s AND any more, because its `b` is now a different wire.',
            hint: 'Add `bx = XOR b sub`. In the adder, use `bx` in place of `b`: `t = XOR a bx`, and a carry of its own, `c = AND a bx`, with `cout = OR c d`.',
            sol: CW2_ALU3,
            why: 'That’s a working slice. Put eight in a row, feed `sub` into the first `cin` as well, and take the four flags from the top: you have the ALU of a small CPU. The next unit puts it to work.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'cw8', title: 'A bigger CPU',
    lessons: [
      {
        id: 'cw8l1', title: 'Numbers in the instruction', blurb: 'Immediate values, and a second register',
        steps: [
          { t: 'learn', h: 'Immediate values', fig: 'cw-opcode',
            md: 'In Level 1, every number an instruction used had to sit in a cell, even 1: remember `one: DATA 1`. The bigger CPU can take a number straight from the instruction. `LOADI 5` puts 5 itself into A, and `ADDI 3` adds 3. A number carried like this is called an immediate value.\n\nThe listing shows how. `LOAD` is opcode 1, and `LOADI` is 17, which is 16 + 1. That extra bit says that the second byte is the number, not an address. Inside the CPU, it steers a multiplexer that feeds the ALU from the instruction in place of memory.',
            code: 'listing\nLOADI 5\nADDI 3\nOUT\nHALT' },
          { t: 'choice', q: 'What’s the difference between `LOADI 7` and `LOAD 7`?',
            opts: ['`LOADI 7` loads the number 7, and `LOAD 7` loads what’s in cell 7', '`LOADI 7` loads cell 7, and `LOAD 7` loads the number 7', '`LOADI 7` is quicker to type, and they do the same', '`LOADI 7` loads into B, and `LOAD 7` loads into A'], a: 0,
            why: 'The I stands for immediate: the number is right there in the instruction. Without it, the number is an address, and the CPU goes to memory for what’s kept there.' },
          { t: 'learn', h: 'Shorter, and quicker',
            md: 'Here’s Level 1’s countdown again, with `SUBI 1` in place of `SUB one`. The cell `one` has gone, and so has a trip to memory on every pass, which is one of the slowest things a CPU does.\n\nEvery instruction that takes a cell has a twin with an I: `ADDI`, `SUBI`, `ANDI`, `ORI` and `XORI`. Real CPUs name theirs the same way: RISC-V has `addi`, `andi` and `ori`.',
            code: 'loop: LOAD n\nJUMPZ done\nOUT\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3' },
          { t: 'learn', h: 'A number too big',
            md: 'An immediate has to fit in the instruction’s second byte, so it can’t be more than 255. The workbench says so.\n\nReal CPUs have the same kind of limit, because the number shares the instruction with the opcode. A bigger number has to be built up in steps, or fetched from memory after all.',
            code: 'LOADI 300', oops: true },
          { t: 'learn', h: 'The address, not the cell',
            md: 'Give `LOADI` a label, and the number it loads is the label’s address: the number of the cell, not what’s in it. Here `x` is the cell at address 10, holding 9. `LOADI x` loads 10, and `LOAD x` loads 9.\n\nMixing the two up is one of the commonest mistakes in machine code. In Level 3 it turns useful, when programs start to work with addresses on purpose.',
            code: 'LOADI x\nOUT\nLOAD x\nOUT\nHALT\nx: DATA 9' },
          { t: 'code', q: 'Print the letter in `ch` as a capital, then as a small letter, whichever it starts as. In ASCII, a capital has the bit worth 32 off, and a small letter has it on. `ANDI 0b11011111` switches that bit off, and `ORI 32` switches it on.',
            starter: 'HALT\nch: DATA 107', cells: [], alt: [{ ch: 65 }, { ch: 122 }, { ch: 77 }],
            must: [[/\b(ANDI|ORI)\b/i, 'Use `ANDI` and `ORI`, so that the two numbers sit in the instructions themselves.']],
            hint: '`LOAD ch`, then `ANDI 0b11011111` and `OUT` for the capital. A is still holding it, so `ORI 32` and `OUT` give the small letter.',
            sol: 'LOAD ch\nANDI 0b11011111\nOUT\nORI 32\nOUT\nHALT\nch: DATA 107',
            why: 'A number used like this, to pick out or change chosen bits, is called a mask. 107 is k, so this prints 75 and 107: K and k.' },
          { t: 'learn', h: 'A second register',
            md: 'Level 1’s CPU had one register for numbers, so anything it wasn’t working on had to go back to memory. The bigger CPU has a second, called B. Use it wherever a cell’s name could go: `STORE B` copies A into B, `LOAD B` copies B into A, and `ADD B` adds B to A.\n\nNothing leaves the CPU, so it’s fast. The trace has a column for B. Real CPUs have more: 16 such registers in the x86-64 chip of a PC, and 31 in the Arm chips in phones.',
            code: 'trace\nLOADI 20\nSTORE B\nLOADI 3\nADD B\nADD B\nOUT\nHALT' },
          { t: 'choice', q: 'After `LOADI 4`, `STORE B`, `LOADI 10` and `SUB B`, what is in A?',
            opts: ['6', '4', '14', '10'], a: 0,
            why: '`STORE B` copies the 4 into B. Then A becomes 10, and `SUB B` takes B’s 4 away from it, leaving 6. B still holds 4.' },
          { t: 'code', q: 'Swap the numbers in `x` and `y`. In Level 1 this needed a spare cell. Now keep one of them in B on the way.',
            starter: 'HALT\nx: DATA 3\ny: DATA 8', cells: ['x', 'y'], alt: [{ x: 5, y: 1 }, { x: 0, y: 200 }],
            must: [[/\bB\b/, 'Keep one of the numbers in register B on the way, with `STORE B` and `LOAD B`.']],
            hint: '`LOAD x` and `STORE B` put `x` aside. Then `LOAD y` and `STORE x`. Last, `LOAD B` and `STORE y`.',
            sol: 'LOAD x\nSTORE B\nLOAD y\nSTORE x\nLOAD B\nSTORE y\nHALT\nx: DATA 3\ny: DATA 8' }
        ]
      },
      {
        id: 'cw8l2', title: 'Compare, and jump on flags', blurb: 'CMP, and a jump for every flag',
        steps: [
          { t: 'learn', h: 'CMP',
            md: 'To compare two numbers, Level 1 took one from the other, and the answer wiped out what was in A. `CMP y` does the same subtraction, A − y, and throws the answer away. It keeps only the flags.\n\nAfterwards Z is set if they were equal, and C is set if A was the smaller, because the subtraction had to borrow. A is untouched, as the trace shows. There’s a `CMPI` to compare with a number, and `CMP B`.',
            code: 'trace\nLOAD x\nCMP y\nJUMPC less\nHALT\nless: OUT\nHALT\nx: DATA 3\ny: DATA 5' },
          { t: 'learn', h: 'What JUMPZ really tests',
            md: 'Until now, `JUMPZ` has meant “jump if A is 0”. More exactly, it jumps if the Z flag is set, and Z is set whenever the last number loaded, or worked out by the ALU, was 0. With one register that number was always A’s, so the programs you’ve written run just as they did.\n\nAfter a `CMP`, Z is about the comparison: it’s set when the two were equal. So `CMP y` then `JUMPZ same` means “jump if A equals `y`”. CPUs differ in the details: on x86, a load leaves the flags alone, and only the ALU sets them.',
            code: 'LOAD x\nCMP y\nJUMPZ same\nHALT\nsame: OUT\nHALT\nx: DATA 7\ny: DATA 7' },
          { t: 'choice', q: 'A holds 9. After `CMPI 9`, which flags are set?',
            opts: ['Z only', 'C only', 'Z and C', 'None of them'], a: 0,
            why: '9 − 9 is 0, so Z is set. Nothing was borrowed, so C is clear. A still holds 9.' },
          { t: 'learn', h: 'Jumping when a flag is clear',
            md: 'Each flag has a second jump, for when it’s clear: an N goes into the name. `JUMPNZ` jumps if Z is not set, and `JUMPNC` if C is not set. After a `CMP`, those mean “not equal” and “not smaller”.\n\nThis counts up to `n`. Each time round it compares the count with `n`, and goes round again unless they’re equal. Level 1’s version needed eight instructions and two more cells.',
            code: 'LOADI 0\nloop: ADDI 1\nOUT\nCMP n\nJUMPNZ loop\nHALT\nn: DATA 4' },
          { t: 'learn', h: 'Counting in B',
            md: '`INC B` adds 1 to B, and `DEC B` takes 1 away. Like every instruction that works a number out, they set Z, so a loop can count down in B and end on `JUMPNZ`: round again, unless B has reached 0.\n\nThis multiplies 6 by 4. Level 1’s version ran eight instructions on every pass, and this runs three. `SWAP` is the last of B’s instructions: it makes A and B change places.',
            code: 'trace\nLOADI 4\nSTORE B\nLOADI 0\nloop: ADD x\nDEC B\nJUMPNZ loop\nOUT\nHALT\nx: DATA 6' },
          { t: 'blank', q: 'Print 5, 4, 3, 2, 1, counting down in B.',
            code: 'LOADI 5\nSTORE B\nloop: LOAD B\nOUT\n___ B\n___ loop\nHALT', gaps: ['DEC', 'JUMPNZ'],
            opts: ['DEC', 'JUMPNZ', 'INC', 'JUMPZ', 'JUMPNC'],
            why: '`DEC B` takes 1 off, and sets Z when B reaches 0. `JUMPNZ` goes round again while it hasn’t. `LOAD B` copies B into A each time, because `OUT` prints A.' },
          { t: 'learn', h: 'Signed or unsigned? The jump decides',
            md: 'Is 200 smaller than 100? As unsigned numbers, no. But the bits of 200 are also −56, and −56 is smaller. `CMP` can’t know which you mean, so it sets the flags for both, and you choose by the jump you use.\n\n`JUMPC` after a `CMP` is “smaller, as unsigned numbers”. `JUMPLT`, for less than, is “smaller, as signed numbers”: it jumps when N and V differ. `JUMPGE` is its opposite. Here the first jump isn’t taken, and the second is. Real CPUs have the same pairs: on x86 they’re `jb` and `jl`.',
            code: 'trace\nLOADI 200\nCMPI 100\nJUMPC lower\nJUMPLT less\nHALT\nlower: HALT\nless: OUT\nHALT' },
          { t: 'choice', q: 'A program compares two temperatures, which can be below zero, with `CMP`. Which jump means “A is the colder one”?',
            opts: ['`JUMPLT`, which reads them as signed', '`JUMPC`, which reads them as unsigned', '`JUMPZ`, which tests if they’re equal', '`JUMPV`, which tests for overflow'], a: 0,
            why: 'Temperatures below zero are signed numbers, so the signed jump is the right one. `JUMPC` would treat −5, which is 251 in bits, as far bigger than 20.' },
          { t: 'spot', q: 'This should print the larger of `x` and `y`, as unsigned numbers. One line is wrong. Which?',
            code: 'LOAD x\nCMP y\nJUMPC xbig\nLOAD y\nxbig: OUT\nHALT\nx: DATA 9\ny: DATA 14', a: 3,
            why: '`JUMPC` jumps when A, which holds `x`, is the smaller, so this prints the smaller one. `JUMPNC` jumps when `x` is not the smaller, which is when it should be kept.' },
          { t: 'code', q: 'Print the smaller of `x` and `y`, read as signed numbers.', setup: 'signed',
            starter: 'HALT\nx: DATA -5\ny: DATA 20', cells: [], alt: [{ x: 20, y: -5 }, { x: -100, y: 100 }, { x: 100, y: -100 }, { x: 7, y: 7 }, { x: -3, y: -90 }],
            must: [[/\bCMP\b/i, 'Use `CMP` to compare them: it leaves A as it was.']],
            nudge: 'Numbers below zero need the signed jump after the `CMP`: `JUMPLT`, not `JUMPC`.',
            hint: '`LOAD x`, then `CMP y`. If A is the smaller, as signed numbers, `JUMPLT` to an `OUT`. Otherwise `LOAD y` first.',
            sol: 'LOAD x\nCMP y\nJUMPLT done\nLOAD y\ndone: OUT\nHALT\nx: DATA -5\ny: DATA 20',
            why: 'With `JUMPN` in place of `JUMPLT`, −100 against 100 would go wrong: the subtraction overflows, and the answer’s sign comes out upside down. Comparing N with V puts that right, and it’s exactly what `JUMPLT` does.' }
        ]
      },
      {
        id: 'cw8l3', title: 'Build: the greatest common divisor', blurb: 'Three stages: a difference, a loop, and a guard', build: true,
        steps: [
          { t: 'learn', h: 'An old algorithm for a new CPU',
            md: 'The greatest common divisor of two numbers is the biggest number that divides both: for 48 and 18, it’s 6. More than two thousand years ago, Euclid’s Elements gave a way to find it that needs only taking away. Keep subtracting the smaller number from the larger, until the two are equal. What’s left is the answer.\n\nIt suits the bigger CPU well: one number in A and the other in B, `CMP` to see which is larger, and `SWAP` to put the larger in A. It has three stages, and your program carries over.' },
          { t: 'code', q: 'Stage 1. Put `x` in A and `y` in B. If A is the smaller, swap them. Then take B from A, and print what’s left: the difference between the two, whichever is larger.',
            starter: 'HALT\n' + CW2_XY, cells: [], alt: [{ x: 48, y: 18 }, { x: 9, y: 9 }, { x: 0, y: 200 }],
            nudge: '`CMP B` sets C when A is the smaller. `JUMPNC` can skip over the `SWAP` when it isn’t.',
            hint: '`LOAD y`, `STORE B` and `LOAD x`. Then `CMP B`, `JUMPNC big` and `SWAP`. At `big`, `SUB B`, `OUT` and `HALT`.',
            sol: CW2_GCD1 },
          { t: 'code', carry: true, q: 'Stage 2. Make it a loop. Before each subtraction, if A and B are equal, stop and print A. Otherwise swap if you need to, subtract, and go round again.',
            starter: CW2_GCD1 + '\n', cells: [], alt: [{ x: 48, y: 18 }, { x: 9, y: 9 }, { x: 17, y: 5 }, { x: 100, y: 75 }],
            nudge: 'One `CMP` serves both tests: `JUMPZ` for equal, then `JUMPNC` for not smaller. A jump doesn’t change the flags.',
            hint: 'Label the `CMP B` line `loop`, and put `JUMPZ done` after it. After `SUB B`, put `JUMP loop` in place of the `OUT` and `HALT`. Then add `done: OUT` and `HALT`.',
            sol: CW2_GCD2 },
          { t: 'code', carry: true, q: 'Stage 3. If either number is 0, the loop never ends. The greatest common divisor of 0 and any number is that number. So before the loop, if `y` is 0, print `x`, and if `x` is 0, print `y`.',
            starter: CW2_GCD2 + '\n', cells: [], alt: [{ x: 0, y: 12 }, { x: 12, y: 0 }, { x: 48, y: 18 }, { x: 0, y: 0 }, { x: 21, y: 14 }],
            nudge: 'A `LOAD` sets Z when what it loaded was 0, so a `JUMPZ` straight after it is the test.',
            hint: 'After `LOAD y`, add `JUMPZ yzero`, and after `LOAD x`, add `JUMPZ xzero`. Just before `done`, put `xzero: LOAD B`. After the `HALT`, add `yzero: LOAD x`, `OUT` and `HALT`.',
            sol: CW2_GCD3,
            why: 'That completes Level 2. Numbers below zero, circuits that choose, an ALU with its flags, and a CPU with a second register, immediate values and a jump for every flag: those are the main working parts of a real processor. Computers still find a greatest common divisor with this loop, with a division in place of the repeated taking away, to get there sooner.' }
        ]
      }
    ]
  }
);
