/* How computers work, Level 5 (units cw17 to cw20): why modern computers are fast, and their limits.
   The same workbench as Levels 1 to 4 (course-cw.js, ext-cw2.js to ext-cw4.js, sim-cw.js), with what the engine gained for this level:
   time. `ticks` counts the clock ticks of a simple CPU (3 an instruction, and 10 for each trip to memory), `pipeline` overlaps
   fetch, decode and execute (a taken jump costs 2 ticks), `predict` guesses each jump from the last time, `cache` puts 4 lines of
   4 bytes in front of memory (a hit costs 1 tick, a miss 10), and `cores 2` runs the program on 2 to 8 cores that share memory,
   each starting with its number in B. XADD adds to a cell in one step no other core can split, and `define` gives the CPU an
   instruction of the program's own, made of up to 4 of its steps. A report after the output gives the ticks and where they went.
   Tasks can say `fast: n`: right, and in n clock ticks or fewer, on the CPU the task sets up. */
var CW5_L1MUL = 'loop: LOAD n\nJUMPZ done\nSUB one\nSTORE n\nLOAD total\nADD x\nSTORE total\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nx: DATA 6\nn: DATA 4\none: DATA 1\ntotal: DATA 0';
var CW5_CD0 = 'loop: LOAD n\nJUMPZ done\nOUT\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 5';
var CW5_CD1 = 'LOAD n\nJUMPZ done\nSTORE B\nloop: LOAD B\nOUT\nDEC B\nJUMPNZ loop\ndone: HALT\nn: DATA 5';
var CW5_DIG0 = 'LOAD n\nloop: CALL digit\nSUBI 1\nJUMPNZ loop\nHALT\ndigit: ADDI "0"\nSTORE screen\nSUBI "0"\nRET\nn: DATA 5';
var CW5_DIG1 = 'LOAD n\nloop: ADDI "0"\nSTORE screen\nSUBI "0"\nSUBI 1\nJUMPNZ loop\nHALT\nn: DATA 5';
var CW5_LIST = 'list: DATA 3, 9, 4, 7\nend:';
var CW5_SUM0 = 'LOADI list\nSTORE B\nloop: LOAD n\nJUMPZ done\nSUBI 1\nSTORE n\nLOAD total\nADD (B)\nSTORE total\nINC B\nJUMP loop\ndone: LOAD total\nOUT\nHALT\nn: DATA 4\ntotal: DATA 0\n' + CW5_LIST;
var CW5_SUM1 = 'LOADI list\nSTORE B\nLOADI 0\nloop: SWAP\nCMPI end\nSWAP\nJUMPZ done\nADD (B)\nINC B\nJUMP loop\ndone: OUT\nHALT\n' + CW5_LIST;
var CW5_SUM2 = 'LOADI list\nSTORE B\nLOADI 0\nloop: ADD (B)\nINC B\nSWAP\nCMPI end\nSWAP\nJUMPNZ loop\nOUT\nHALT\n' + CW5_LIST;
var CW5_SUM3 = 'LOADI list\nSTORE B\nLOADI 0\nloop: ADD (B)\nINC B\nADD (B)\nINC B\nSWAP\nCMPI end\nSWAP\nJUMPNZ loop\nOUT\nHALT\n' + CW5_LIST;
var CW5_WALK8 = 'LOADI list\nSTORE B\nLOADI 0\nloop: ADD (B)\nINC B\nSWAP\nCMPI end\nSWAP\nJUMPNZ loop\nOUT\nHALT\nlist: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:';
var CW5_TABLE = 't: DATA 1, 2, 3, 4\nr1: DATA 2, 3, 4, 1\nDATA 3, 4, 1, 2\nDATA 4, 1, 2, 3\nDATA 1, 3, 2, 4\nDATA 2, 4, 1, 3\nDATA 3, 1, 4, 2\nDATA 4, 2, 3, 1\nend:';
var CW5_ROWS = 'LOADI t\nSTORE B\nLOADI 0\nloop: ADD (B)\nINC B\nSWAP\nCMPI end\nSWAP\nJUMPNZ loop\nOUT\nHALT\n' + CW5_TABLE;
var CW5_COLS = 'LOADI t\nSTORE B\nLOADI 0\nloop: ADD (B)\nSWAP\nADDI 4\nCMPI end\nJUMPC next\nSUBI 31\nCMPI r1\nJUMPZ done\nnext: SWAP\nJUMP loop\ndone: SWAP\nOUT\nHALT\n' + CW5_TABLE;
var CW5_SPREAD = 'LOAD n\nSTORE B\nLOADI 0\nloop: ADD a\nADD b\nADD c\nADD d\nADD e\nDEC B\nJUMPNZ loop\nOUT\nHALT\nn: DATA 3\n';
var CW5_FIELDS0 = 'a: DATA 1\nw1: DATA "red"\nb: DATA 2\nw2: DATA "tan"\nc: DATA 3\nw3: DATA "fig"\nd: DATA 4\nw4: DATA "jam"\ne: DATA 5';
var CW5_FIELDS1 = 'a: DATA 1\nb: DATA 2\nc: DATA 3\nd: DATA 4\ne: DATA 5\nw1: DATA "red"\nw2: DATA "tan"\nw3: DATA "fig"\nw4: DATA "jam"';
var CW5_TAG1 = 'e1 = XNOR t1 a1\ne0 = XNOR t0 a0\nsame = AND e1 e0';
var CW5_TAG2 = CW5_TAG1 + '\nhit = AND same v';
var CW5_TAG3 = CW5_TAG1 + '\nhit0 = AND same v\nf1 = XNOR u1 a1\nf0 = XNOR u0 a0\nsame1 = AND f1 f0\nhit1 = AND same1 w\nhit = OR hit0 hit1\nway = hit1';
var CW5_PAIRS = 'LOADI list\nADD B\nSTORE B\nLOADI 0\nloop: ADD (B)\nINC B\nINC B\nSWAP\nCMPI end\nSWAP\nJUMPC loop\nOUT\nHALT\nlist: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:';
var CW5_L8 = 'list: DATA 3, 9, 4, 7, 1, 5, 2, 6\nend:';
var CW5_DBL = 'LOADI list\nADD B\nSTORE B\nloop: LOAD (B)\nADD (B)\nSTORE (B)\nINC B\nINC B\nLOAD B\nCMPI end\nJUMPC loop\nHALT\n' + CW5_L8;
var CW5_RACE = 'LOAD count\nADDI 1\nSTORE count\n';
var CW5_ADD3 = 'LOADI 1\nXADD count\n';
var CW5_SHARE = 'LOAD B\nADDI c\nSTORE B\nLOAD (B)\nADDI 1\nSTORE (B)\nLOAD (B)\nADDI 1\nSTORE (B)\nLOAD (B)\nADDI 1\nSTORE (B)\nHALT\nc: DATA 0, 0, 0, 0, 0';
var CW5_PIC = 'pic: DATA 10, 200, 30, 240, 50, 60, 220, 80\nend:';
var CW5_PIC1 = 'LOADI pic\nSTORE B\nloop: LOAD (B)\nADDI 40\nJUMPNC keep\nLOADI 255\nkeep: STORE (B)\nINC B\nLOAD B\nCMPI end\nJUMPC loop\nHALT\n' + CW5_PIC;
var CW5_PIC2 = 'LOADI pic\nADD B\nSTORE B\nloop: LOAD (B)\nADDI 40\nJUMPNC keep\nLOADI 255\nkeep: STORE (B)\nLOAD B\nADDI 4\nSTORE B\nCMPI end\nJUMPC loop\nHALT\n' + CW5_PIC;
var CW5_PIC3 = 'LOADI pic\nADD B\nSTORE B\nloop: LOAD (B)\nADDI 40\nJUMPNC keep\nLOADI 1\nXADD bright\nLOADI 255\nkeep: STORE (B)\nLOAD B\nADDI 4\nSTORE B\nCMPI end\nJUMPC loop\nHALT\nbright: DATA 0\n' + CW5_PIC;
var CW5_RV = '# lbu  a1, 0(a2)    a1 = n, from memory\n# li   a0, 0        a0 = 0\n# beqz a1, done\n# loop:\n# add  a0, a0, a1\n# addi a1, a1, -1\n# bnez a1, loop\n# done:\n';
var CW5_INCM = 'define INCM 13: LOAD @, ADDI 1, STORE @\nINCM count\nINCM count\nLOAD count\nOUT\nHALT\ncount: DATA 5';
var CW5_TRI0 = 'LOAD n\nSTORE B\nLOADI 0\nloop: ADD B\nDEC B\nJUMPNZ loop\nOUT\nHALT\nn: DATA 6';
var CW5_TRI1 = 'define DJNZ 74: DEC B, JUMPNZ @\nLOAD n\nSTORE B\nLOADI 0\nloop: ADD B\nDJNZ loop\nOUT\nHALT\nn: DATA 6';
var CW5_MSG = 'msg: DATA "Hello, world", 0';
var CW5_LEN = 'LOAD B\nSUBI msg\nOUT\nHALT\n' + CW5_MSG;
var CW5_STR1 = 'LOADI msg\nSUBI 1\nSTORE B\nloop: INC B\nLOAD (B)\nJUMPNZ loop\n' + CW5_LEN;
var CW5_STR2 = 'define NEXT 13: INC B, LOAD (B)\nLOADI msg\nSUBI 1\nSTORE B\nloop: NEXT\nJUMPNZ loop\n' + CW5_LEN;
var CW5_STR3 = 'define NEXT 13: INC B, LOAD (B)\ndefine SCAN 74: INC B, LOAD (B), JUMPNZ @\nLOADI msg\nSUBI 1\nSTORE B\nloop: SCAN loop\n' + CW5_LEN;
COURSE_CW.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'cw17', title: 'Time and the pipeline',
    lessons: [
      {
        id: 'cw17l1', title: 'Counting clock ticks', blurb: 'Where a program’s time goes',
        steps: [
          { t: 'learn', h: 'Time, in ticks',
            md: 'Level 1 said that a CPU takes its steps on the ticks of a clock. So the time a program takes is the number of ticks it needs, divided by the ticks in a second. There are two ways to make it faster: more ticks each second, or fewer ticks for the job. Most of this level is about the second.\n\nThe word `ticks` makes the workbench count them. Its CPU spends a tick on each part of the cycle from Level 1: fetch, decode and execute. So each instruction here takes 3 ticks, and the report under the output adds them up.',
            code: 'ticks\nLOADI 5\nADDI 3\nOUT\nHALT' },
          { t: 'choice', q: 'A CPU’s clock ticks 3 billion times a second, and a program needs 6 billion ticks. How long does it take?',
            opts: ['2 seconds', '6 seconds', '18 seconds', 'Half a second'], a: 0,
            why: 'The ticks it needs, divided by the ticks in a second: 6 billion ÷ 3 billion is 2. With a clock twice as fast, or half as many ticks, it would take 1.' },
          { t: 'learn', h: 'A trip to memory',
            md: 'An instruction that reads or writes a cell has to go out to memory, and memory is slow. On the workbench each trip adds 10 ticks, so `LOAD x` and `STORE x` take 13 each, while `ADDI 1` takes 3.\n\nWith `trace`, a column shows the time on the clock after each step, so you can see where it jumps. Fetching the instructions themselves costs no trip: a real CPU keeps its instructions in a cache of their own, and the workbench does as if it had one.',
            code: 'ticks\ntrace\nLOAD x\nADDI 1\nSTORE x\nHALT\nx: DATA 6' },
          { t: 'type', q: 'On the workbench’s simple CPU, how many ticks do `LOAD x`, `ADD y`, `OUT` and `HALT` take, all together?', answers: ['32'],
            why: '`LOAD x` and `ADD y` each make a trip to memory, so they take 13 ticks each. `OUT` and `HALT` take 3 each: 13 + 13 + 3 + 3 = 32.' },
          { t: 'learn', h: 'Registers save trips',
            md: 'Level 2 said that register B saves trips to memory. Now they can be counted. This is Level 1’s way of multiplying 6 by 4, with the count, the 1 and the total in cells: six trips each time round, and 371 ticks.\n\nLevel 2’s version kept the count in B and the total in A, so its only trip each time round was for `ADD x`. It took 91 ticks for the same answer.',
            code: 'ticks\n' + CW5_L1MUL },
          { t: 'learn', h: 'The real figures',
            md: 'A real CPU at 4 GHz ticks every quarter of a nanosecond, and in that time light travels only 7.5 cm. A trip to main memory takes something like 80 to 100 nanoseconds: 300 to 400 ticks, where the workbench says 10. The workbench keeps memory quick so that its numbers stay small enough to follow, but the lesson is the same, only stronger.\n\nNor does a real CPU make every instruction take 3 ticks. The next lesson shows how they overlap.' },
          { t: 'choice', q: 'Which change to a loop saves the most time?',
            opts: ['Keeping its count in B, not in a cell', 'Shortening the notes written beside it', 'Giving its labels shorter names', 'Moving its `HALT` nearer the top'], a: 0,
            why: 'The count is read and written on every pass, and each of those is a trip to memory. Notes and label names never reach memory at all, as Level 3 showed, so they cost nothing.' },
          { t: 'code', q: 'This counts down from `n` with the count in a cell, and takes 209 ticks. Keep the count in B instead, so that the loop makes no trips to memory, and make it take 100 ticks or fewer.', setup: 'ticks',
            starter: CW5_CD0, cells: [], alt: [{ n: 0 }, { n: 1 }, { n: 9 }], fast: 100,
            must: [[/\bB\b/, 'Keep the count in register B.']],
            hint: 'Before the loop, once: `LOAD n`, `JUMPZ done` and `STORE B`. Then `loop: LOAD B`, `OUT`, `DEC B` and `JUMPNZ loop`, with `done: HALT` after it.',
            sol: CW5_CD1,
            why: 'From 209 ticks to 82, for the same five numbers: the count now lives in the CPU, and only the first `LOAD n` goes to memory.' }
        ]
      },
      {
        id: 'cw17l2', title: 'The pipeline', blurb: 'Three instructions at once, and what a jump costs',
        steps: [
          { t: 'learn', h: 'Three at once', fig: 'cw-pipe',
            md: 'On the simple CPU, while one instruction executes, the parts that fetch and decode stand idle. A pipeline keeps them all busy, like a production line: while one instruction executes, the next is being decoded, and the one after that fetched. Once it’s full, an instruction finishes on every tick.\n\nThe word `pipeline` gives the workbench’s CPU one, and `trace` then shows what is in each stage at every tick. The four instructions that took 12 ticks now take 6: 2 to fill the pipeline, then one each.',
            code: 'pipeline\ntrace\nLOADI 5\nADDI 3\nOUT\nHALT' },
          { t: 'type', q: 'On the pipelined CPU, how many ticks do 100 instructions take, with no jumps and no trips to memory?', answers: ['102'],
            why: 'Two ticks to fill the pipeline, then one for each instruction: 2 + 100. On the simple CPU they’d take 300.' },
          { t: 'learn', h: 'A jump throws work away',
            md: 'The pipeline fetches whatever comes next in memory, before it knows whether a jump will be taken. When one is, the two instructions behind it were the wrong ones. They’re thrown away, marked ×, and empty stages, called bubbles and shown as -, pass through in their place.\n\nSo a taken jump costs 2 ticks more. This loop goes round three times, and the report counts what its jumps cost.',
            code: 'pipeline\ntrace\nLOADI 3\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT' },
          { t: 'choice', q: 'Why does a taken jump cost the pipeline extra ticks?',
            opts: ['The instructions fetched behind it are the wrong ones', 'A jump has to wait for memory, as a load does', 'The jump is fetched and decoded twice', 'The clock slows down while it jumps'], a: 0,
            why: 'Until the jump executes, the pipeline can’t know where the next instruction is, so it carries on in a straight line. When the jump is taken, that work is thrown away, and the stages start again from the right place.' },
          { t: 'learn', h: 'Memory holds everything up',
            md: 'A trip to memory still takes 10 ticks, and the pipeline can’t move on until the instruction in execute has finished: everything behind it waits. So on the pipelined CPU, memory costs as much as it did, while everything else got three times quicker.\n\nThat’s true of real CPUs too, only more so, and it’s why the next unit is about caches.',
            code: 'pipeline\ntrace\nLOAD x\nADDI 1\nSTORE x\nHALT\nx: DATA 6' },
          { t: 'learn', h: 'Guessing which way',
            md: 'Real CPUs don’t wait to see where a jump goes. They guess, from what each jump has done before, and fetch from there. A right guess costs nothing. The word `predict` gives the workbench’s pipeline the simplest guesser there is: each jump will do what it did the last time it ran.\n\nThis loop goes round 10 times. The first guess is wrong, because the jump has never been taken before, and so is the last, when the loop ends. The 8 in between are right. Take out the `predict`, and it takes 14 ticks more.',
            code: 'predict\nLOADI 10\nloop: OUT\nSUBI 1\nJUMPNZ loop\nHALT' },
          { t: 'learn', h: 'Real pipelines',
            md: 'The ARM7TDMI, the processor in the Game Boy Advance, had exactly these three stages, and no guesser. Today’s cores have much longer pipelines, and fetch, decode and finish several instructions on every tick. A wrong guess throws all that away: on a modern PC core it costs something like 15 to 25 ticks.\n\nSo their guessers are far cleverer than the workbench’s, and remember the patterns of many recent jumps. They’re right far more often than wrong. But a jump that goes one way or the other at random can’t be guessed by anything.' },
          { t: 'choice', q: 'A loop adds up the numbers in a list that are 128 or more, with a jump that skips the others. Why does it run faster when the list is sorted?',
            opts: ['The jump goes the same way for long runs, so the guesses are right', 'A sorted list takes fewer trips to memory to read', 'Sorting the list makes its numbers smaller', 'The loop goes round fewer times over a sorted list'], a: 0,
            why: 'Sorted, the small numbers all come first and the big ones after, so the jump goes one way for a long run and then the other. Shuffled, it goes either way at random, and about half the guesses are wrong. Tried in C on the computer these lessons were checked on, the sorted list took less than half as long.' },
          { t: 'code', q: 'Each `CALL` and `RET` is a taken jump, and each makes a trip to memory for the address on the stack. Put `digit`’s steps straight into the loop, where the `CALL` was, as compilers do with small functions. It takes 227 ticks: make it take 120 or fewer.', setup: 'pipeline',
            starter: CW5_DIG0, alt: [{ n: 1 }, { n: 9 }, { n: 3 }], fast: 120,
            mustNot: [[/\bCALL\b/i, 'Put the subroutine’s steps in the loop itself, with no `CALL`.']],
            hint: 'In the loop, in place of `CALL digit`: `ADDI "0"`, `STORE screen` and `SUBI "0"`. Then the subroutine isn’t needed, and its four lines can go.',
            sol: CW5_DIG1,
            why: 'Putting a function’s body where it’s called is called inlining. It saves the jumps and the trips for the return address, at the cost of a copy of the body at every call. Compilers do it for small functions, all the time.' }
        ]
      },
      {
        id: 'cw17l3', title: 'Build: a faster sum', blurb: 'Three stages: fewer trips, fewer jumps, then half as many', build: true,
        steps: [
          { t: 'learn', h: 'One job, made faster three times',
            md: 'This build takes Level 3’s way of adding up a list and makes it faster, one idea at a time: first fewer trips to memory, then fewer taken jumps. The list here always has 4 numbers, and the label `end` names the cell just after it.\n\nEach stage says which CPU it runs on, and the ticks to beat. Your program carries over.' },
          { t: 'code', setup: 'ticks', q: 'Stage 1. This is Level 3’s sum, on the simple CPU: 349 ticks. Keep the total in A and the place in the list in B, and stop when B reaches `end`, so that each number costs one trip. Make it take 160 ticks or fewer.',
            starter: CW5_SUM0, cells: [], alt: [{ list: [1, 2, 3, 4] }, { list: [200, 50, 5, 0] }, { list: [0, 0, 0, 0] }], fast: 160,
            nudge: '`SWAP` puts B in A for a moment and leaves the flags alone, so `SWAP`, `CMPI end` and `SWAP` again test B while keeping the total safe.',
            hint: '`LOADI list`, `STORE B` and `LOADI 0`. Then `loop: SWAP`, `CMPI end`, `SWAP` and `JUMPZ done`; `ADD (B)`, `INC B` and `JUMP loop`; and `done: OUT` and `HALT`.',
            sol: CW5_SUM1 },
          { t: 'code', setup: 'pipeline', carry: true, q: 'Stage 2. On the pipelined CPU this takes 89 ticks, and each pass takes two jumps: out of the loop if it’s done, and back to the top. Put the test at the bottom, as gcc does, so that each pass takes one. Make it take 80 ticks or fewer.',
            starter: CW5_SUM1 + '\n', cells: [], alt: [{ list: [1, 2, 3, 4] }, { list: [200, 50, 5, 0] }], fast: 80,
            nudge: 'The list always has numbers in it, so the loop can add first and test after, jumping back to the top while B hasn’t reached `end`.',
            hint: '`loop: ADD (B)` and `INC B`, then `SWAP`, `CMPI end`, `SWAP` and `JUMPNZ loop`. Then `OUT` and `HALT`.',
            sol: CW5_SUM2 },
          { t: 'code', setup: 'pipeline', carry: true, q: 'Stage 3. Add two numbers each time round, so that the loop goes round twice and jumps half as often. Make it take 70 ticks or fewer.',
            starter: CW5_SUM2 + '\n', cells: [], alt: [{ list: [1, 2, 3, 4] }, { list: [200, 50, 5, 0] }], fast: 70,
            nudge: 'There’s an even number of numbers, so `ADD (B)` and `INC B` can simply be written twice in each pass, before the test.',
            hint: 'Put a second `ADD (B)` and `INC B` straight after the first pair. The test and the jump stay as they are.',
            sol: CW5_SUM3,
            why: 'Doing two passes’ work in one is called unrolling a loop, and compilers do it to save jumps and counting, at the cost of a longer program. Look at the report, though: 44 of the 65 ticks went on the four trips to memory. That’s the next unit’s problem.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'cw18', title: 'Caches',
    lessons: [
      {
        id: 'cw18l1', title: 'A cache', blurb: 'Keeping copies close at hand',
        steps: [
          { t: 'learn', h: 'Copies close at hand', fig: 'cw-cache',
            md: 'Level 1 said that a CPU keeps copies of recently used data in a cache, a small, fast memory on the chip itself. The word `cache` gives the workbench’s CPU one: 4 lines, each holding a block of 4 bytes that sit side by side in memory. A trip that finds its byte in the cache is a hit, and costs 1 tick. One that doesn’t is a miss: it costs the full 10, and copies the whole block into a line.\n\nHere `x` is read twice. The trace marks the first read a miss and the second a hit.',
            code: 'cache\ntrace\nLOAD x\nADD x\nOUT\nHALT\nx: DATA 21' },
          { t: 'choice', q: 'Why was the second read of `x` a hit?',
            opts: ['The first read had copied its block into the cache', 'Reading a cell twice turns it into a register', 'The CPU remembered the answer of the `ADD`', 'Every second read is a hit on the workbench'], a: 0,
            why: 'A miss doesn’t only fetch the byte: it keeps a copy of its whole block. Until that copy is thrown out, every read of those 4 bytes is a hit.' },
          { t: 'learn', h: 'Neighbours come too',
            md: 'A miss copies the whole block of 4 bytes. So a walk along a list misses on the first number of each block, and hits on the next three: they came in with it. That’s why it pays to keep data that’s used together side by side in memory.\n\nThe blocks start at addresses that are multiples of 4, though, and this list starts at 22, halfway through one. So its 8 numbers touch 3 blocks: 3 misses, and 5 hits.',
            code: 'cache\ntrace\n' + CW5_WALK8 },
          { t: 'type', q: 'A program walks along a list of 32 bytes, from start to end, with the workbench’s cache. The list starts at the start of a block. How many misses are there?', answers: ['8', 'eight'],
            why: '32 bytes is 8 blocks of 4. Each block misses once, on its first byte, and its other three bytes hit.' },
          { t: 'learn', h: 'When the cache is full',
            md: 'With all 4 lines in use, a miss has to make room. The workbench throws out the line used longest ago, which is the usual choice, called least recently used.\n\nThis program reads 5 cells, each in a block of its own, and then the first again. By then its block had been thrown out to make room for the fifth, so it misses a second time.',
            code: 'cache\ntrace\nLOAD a\nADD b\nADD c\nADD d\nADD e\nADD a\nOUT\nHALT\na: DATA 1, 0, 0, 0\nb: DATA 2, 0, 0, 0\nc: DATA 3, 0, 0, 0\nd: DATA 4, 0, 0, 0\ne: DATA 5, 0, 0, 0' },
          { t: 'learn', h: 'Two kinds of nearness',
            md: 'Caches work because programs are predictable in two ways. They use again what they used a moment ago, such as a loop’s count on every pass. And they use what sits next to what they used, such as the next number in a list.\n\nThe first keeps the lines that are in the cache useful. The second means that each miss brings in what’s wanted next. They’re called temporal and spatial locality.' },
          { t: 'learn', h: 'Real caches',
            md: 'A PC core’s first cache for data holds 32 or 48 KiB, in lines of 64 bytes, and answers in about 4 or 5 ticks. Apple’s M1 has 128 KiB. Behind the first cache is a bigger, slower second one, then a third shared by several cores, and only then main memory, hundreds of ticks away.\n\nThe workbench’s cache can put a block in any of its lines. A real one keeps each block to a small set of lines, chosen by its address, so that it only has to look in a few places.' },
          { t: 'choice', q: 'Which of these is most likely to miss in the cache, again and again?',
            opts: ['Following a chain of cells scattered all through memory', 'Reading a loop’s count on every pass', 'Walking along a list from its start to its end', 'Reading the same cell twice, one after the other'], a: 0,
            why: 'Each link of a scattered chain is in a different block, and nothing near it is used next, so neither kind of nearness helps. That’s why programs that follow long chains of pointers through memory are often slow.' },
          { t: 'code', q: 'This loop adds up 5 cells, `n` times over. The data puts each of them in a block of its own, with words between them, so they don’t all fit in the cache, and every pass misses. Move the five cells next to each other, so that they share blocks, and make it take 150 ticks or fewer.', setup: 'cache',
            starter: CW5_SPREAD + CW5_FIELDS0, cells: [], alt: [{ n: 1 }, { n: 5, a: 10, e: 0 }, { b: 7, d: 9 }], fast: 150,
            hint: 'Keep every line, and change only their order: put `a`, `b`, `c`, `d` and `e` one after another, and the four words after them.',
            sol: CW5_SPREAD + CW5_FIELDS1,
            why: 'Five cells side by side take two blocks, and stay in the cache from the first pass on. Real programs do the same with records: the fields used together go together, and the ones rarely used go elsewhere.' }
        ]
      },
      {
        id: 'cw18l2', title: 'The order of accesses', blurb: 'Rows, columns, and a table in memory',
        steps: [
          { t: 'learn', h: 'A table in memory', fig: 'cw-rows',
            md: 'Memory is one long row of cells, so a table of rows and columns is kept one row after another: all of row 0, then all of row 1, and so on. C keeps its tables this way, and so does Python’s NumPy unless told otherwise. It’s called row-major order. Fortran and MATLAB keep each column together instead.\n\nIn a table `w` columns wide, the number in row r and column c is at the start, plus r × w, plus c. This finds row 2, column 1 of a table 4 wide.',
            code: 'LOADI 2\nSHL 2\nADDI 1\nADDI t\nSTORE B\nLOAD (B)\nOUT\nHALT\nt: DATA 10, 11, 12, 13\nDATA 20, 21, 22, 23\nDATA 30, 31, 32, 33\nDATA 40, 41, 42, 43' },
          { t: 'type', q: 'A table 4 columns wide starts at address 100. At which address is row 3, column 2, counting both from 0?', answers: ['114'],
            why: '100 + 3 × 4 + 2 = 114. Rows 0, 1 and 2 take the 12 cells before it.' },
          { t: 'learn', h: 'Along the rows',
            md: 'This table has 8 rows of 4, which is 32 bytes: twice what the cache can hold. Walked in the order it’s stored, row after row, each block misses once and then hits on the rest. The table starts halfway through a block, so it touches 9 blocks: 9 misses, and 23 hits.',
            code: 'cache\n' + CW5_ROWS },
          { t: 'learn', h: 'Down the columns',
            md: 'Now the same sum, column by column: down column 0, then down column 1, and so on. Each step jumps 4 cells on, into the next row’s block. A column touches 8 blocks, which don’t fit in 4 lines, so by the time the walk comes back for column 1, every block it needs has been thrown out.\n\nAll 32 reads miss, and the same sum takes half as long again.',
            code: 'cache\n' + CW5_COLS },
          { t: 'choice', q: 'Why does the walk down the columns miss on every read?',
            opts: ['Each column touches 8 blocks, and only 4 fit in the cache', 'Reading down a column is harder work for the ALU', 'The cache only keeps copies of whole rows', 'Each read has to wait for the one above it'], a: 0,
            why: 'By the time the walk comes back to a block for the next column, 4 other blocks have been used since, and the least recently used has gone each time.' },
          { t: 'learn', h: 'On a real computer',
            md: 'The same happens on real machines, with bigger tables. On the computer these lessons were checked on, a C program added up a table of 4,096 rows of 4,096 numbers about 10 times as fast row by row as column by column: exactly the same sums, in a different order.\n\nSo when two loops go over a table, the one that walks along a row goes inside. Compilers can sometimes swap the loops for you, but only when they can prove that nothing else changes.' },
          { t: 'choice', q: 'In C, `t[r][c]` is the number in row `r` and column `c`. Which way round should two loops over the whole table go?',
            opts: ['`r` in the outer loop, and `c` in the inner one', '`c` in the outer loop, and `r` in the inner one', 'Either: the order makes no difference to a cache', 'Neither: a table has to be read column by column'], a: 0,
            why: 'With `c` changing fastest, the loop reads each row from start to end, in the order the table is stored, so every block is used fully before it’s thrown out.' },
          { t: 'code', q: 'This adds up the table column by column: 32 misses, and 1,040 ticks. Make it add the same numbers row by row, in the order they’re stored, and take 750 ticks or fewer.', setup: 'cache',
            starter: CW5_COLS, cells: [], alt: [{ t: [9, 9, 9, 9] }, { r1: [0, 0, 0, 0] }], fast: 750,
            hint: 'There’s no need to jump at all: walk B from `t` to `end`, one cell at a time. `loop: ADD (B)` and `INC B`, then `SWAP`, `CMPI end`, `SWAP` and `JUMPNZ loop`, then `OUT` and `HALT`.',
            sol: CW5_ROWS,
            why: 'The same 32 numbers, the same total, and under a third of the misses. Choosing the order of the work to suit the cache is one of the biggest speed-ups there is, and it changes no answer.' }
        ]
      },
      {
        id: 'cw18l3', title: 'Build: a cache’s hit check', blurb: 'Three stages: compare tags, a line that holds nothing, then two lines at once', build: true,
        steps: [
          { t: 'learn', h: 'How a cache knows',
            md: 'For each line, a cache keeps which block it holds: the top bits of the block’s address, called its tag. To find a byte, it compares the tag of the address it wants with the tag of each line it might be in. If one matches, that’s a hit.\n\nThis build makes that check from gates, for tags of 2 bits, as Level 2 made a memory and an ALU. A real cache does the same for every line it might use, all at once, in a fraction of a nanosecond. Your lines carry over.' },
          { t: 'code', setup: 'inputs t1 t0 a1 a0\noutputs same', q: 'Stage 1. A line holds the tag `t1 t0`, and the address wants the tag `a1 a0`. Make `same`, which is 1 when the two tags are equal, bit for bit.', starter: '',
            nudge: 'Two bits are equal when their XNOR is 1, and two tags are equal when both pairs of bits are.',
            hint: '`e1 = XNOR t1 a1` and `e0 = XNOR t0 a0`, then `same = AND e1 e0`.',
            sol: CW5_TAG1 },
          { t: 'code', setup: 'inputs v t1 t0 a1 a0\noutputs hit', carry: true, q: 'Stage 2. When the computer starts, the lines hold nothing, but their tags are whatever bits happen to be there. So each line has a valid bit, `v`, which is 1 once it holds a block. Make `hit`: the tags match, and the line is valid.',
            starter: CW5_TAG1 + '\n',
            nudge: 'A line that holds nothing must never hit, however its tag looks.',
            hint: 'Keep the tag check, and add `hit = AND same v`.',
            sol: CW5_TAG2 },
          { t: 'code', setup: 'inputs v t1 t0 w u1 u0 a1 a0\noutputs hit way\nshow 11011101 10011111 11110101 01001001 00000000', carry: true, q: 'Stage 3. Now two lines are checked at once. Line 0 has the valid bit `v` and the tag `t1 t0`, and line 1 has `w` and `u1 u0`. `hit` is 1 when either line hits, and `way` is 1 when line 1 hits.',
            starter: CW5_TAG2 + '\n',
            nudge: 'Make a second tag check for line 1, with wires of its own, and rename line 0’s hit so that `hit` can join the two.',
            hint: 'Rename `hit` to `hit0`. For line 1: `f1 = XNOR u1 a1`, `f0 = XNOR u0 a0`, `same1 = AND f1 f0` and `hit1 = AND same1 w`. Then `hit = OR hit0 hit1` and `way = hit1`.',
            sol: CW5_TAG3,
            why: 'That’s the check at the heart of a real cache. A PC’s first data cache does it for 8 or 12 lines at once, with tags dozens of bits long, and uses wires like `way` to steer a multiplexer, as in Level 2, that lets the right line’s data out. The workbench’s cache, which can put a block in any of its 4 lines, would need the check four times over.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'cw19', title: 'Many cores',
    lessons: [
      {
        id: 'cw19l1', title: 'More cores', blurb: 'When the clock stopped getting faster',
        steps: [
          { t: 'learn', h: 'The end of faster clocks',
            md: 'For decades, each new CPU had a faster clock. In the mid-2000s that stopped, at about 3 to 4 GHz. A faster clock needs more power, and chips were already making about as much heat as a fan and a heatsink could take away. In 2004 Intel cancelled a planned 4 GHz processor for just that reason.\n\nSo the makers put more cores on each chip instead: whole CPUs side by side, each running its own instructions. A phone now has 6 or more, and a PC usually 4 to 24.' },
          { t: 'learn', h: 'Two cores on the workbench', fig: 'cw-cores',
            md: '`cores 2` runs the program on two cores at once. They share the memory, but each has its own registers and its own clock, and each starts with its own number in B: 0 or 1. That’s how a core can tell which part of the work is its own.\n\nEach core stops at its own `HALT`. The program takes as long as the slower core, and the report shows both.',
            code: 'cores 2\nLOAD B\nOUT\nHALT' },
          { t: 'choice', q: 'Two cores run the same program. How does each one know which part of the work to do?',
            opts: ['It finds its own number in B at the start', 'The first core to start takes the first half', 'The program is copied to two different places', 'Each core runs only the odd or even lines'], a: 0,
            why: 'The program is the same, so the number is the only difference between the cores. Everything that differs, such as where in a list to start, is worked out from it.' },
          { t: 'learn', h: 'Splitting the work',
            md: 'To share out a list, each core can take every other number: core 0 the ones at even places, and core 1 the odd ones. Each core here starts at `list` plus its number, moves on by 2, and prints its own part of the total.\n\nOne core alone, moving on by 1, takes 239 ticks over the eight numbers. Two take 142: not quite half, since each core moves on by 2, and still has its own setting up to do.',
            code: 'cores 2\n' + CW5_PAIRS },
          { t: 'learn', h: 'The part that won’t split',
            md: 'Some of every job can’t be shared out: the setting up, adding the parts together at the end, and any steps that each need the one before. More cores don’t make that part any faster.\n\nIf a tenth of a job has to run on one core, then even with a thousand cores it can’t go more than 10 times as fast, because that tenth still takes as long as it did. Gene Amdahl made this point in 1967, and it’s known as Amdahl’s law.' },
          { t: 'type', q: 'A job takes 100 seconds on one core, and 20 of those seconds can’t be shared out. At best, how many seconds does it take on 4 cores?', answers: ['40', '40 seconds'],
            why: 'The 20 seconds stay as they are, and the other 80, shared by 4, take 20. 20 + 20 = 40: two and a half times as fast, not four.' },
          { t: 'learn', h: 'What a GPU is good at',
            md: 'A graphics processor, or GPU, takes the idea much further: thousands of small cores, all running the same short program on different data. Each copy works out its own number, as the workbench’s cores find theirs in B, and works on its own pixel, or its own part of a sum. In NVIDIA’s CUDA, a copy works its number out from `threadIdx.x` and `blockIdx.x`. The GeForce RTX 4090 has 16,384 of these cores.\n\nThat suits pictures, where every pixel is worked out the same way, and the sums inside AI models: millions of multiplications that don’t wait for each other. It doesn’t suit a job where each step needs the one before. That’s why a computer has both kinds of processor.' },
          { t: 'choice', q: 'Which of these jobs suits a GPU best?',
            opts: ['Making every pixel of a photo a little brighter', 'Following a file’s chain of blocks, one by one', 'Working out one Fibonacci number by recursion', 'Waiting for the next key to be pressed'], a: 0,
            why: 'Every pixel is brightened the same way, and none waits for another, so thousands can be done at once. Following a chain can’t be shared out: each block’s number comes from the block before.' },
          { t: 'code', q: 'On two cores, double every number in `list`, in place. Core 0 takes the numbers at even places and core 1 the odd ones, so that each does half. Make it take 250 ticks or fewer.', setup: 'cores 2',
            starter: 'HALT\n' + CW5_L8, cells: ['list'], alt: [{ list: [1, 2, 3, 4, 5, 6, 7, 8] }, { list: [100, 0, 127, 1, 50, 60, 70, 80] }], fast: 250,
            hint: 'Start with `LOADI list`, `ADD B` and `STORE B`. Then `loop: LOAD (B)`, `ADD (B)` and `STORE (B)`; `INC B` twice; `LOAD B`, `CMPI end` and `JUMPC loop`; then `HALT`.',
            sol: CW5_DBL,
            why: 'Each core touches only its own numbers, so they never get in each other’s way. That’s the easy kind of sharing out, and the kind a GPU is built for.' }
        ]
      },
      {
        id: 'cw19l2', title: 'Sharing memory', blurb: 'One cell, two cores, and a count that goes wrong',
        steps: [
          { t: 'learn', h: 'A count that loses',
            md: 'Both cores here add 1 to `count`: load it, add 1, store it. It should end at 2, and it ends at 1.\n\nThe trace shows why. Both cores loaded `count` while it was still 0, before either had stored. Each added 1 to its own 0, and each stored 1. One count was lost.',
            code: 'cores 2\ntrace\n' + CW5_RACE + 'HALT\ncount: DATA 0' },
          { t: 'choice', q: 'Why did `count` end at 1, not 2?',
            opts: ['Each core read it before the other had written it back', 'The second `STORE` was refused by the first core', 'Two cores can’t read the same cell at once', 'The `ADDI 1` only ran on one of the cores'], a: 0,
            why: 'Loading, adding and storing are three steps, and the other core can come between them. Then both start from the same old number, and one answer overwrites the other.' },
          { t: 'learn', h: 'A race',
            md: 'When an answer depends on which core gets there first, it’s called a race condition. On a real computer, two threads, the parts of one program that run on different cores, both doing `count = count + 1`, lose counts in just this way. But only now and then, when their timing happens to overlap, so a program can pass every test and still go wrong once a week.\n\nThe workbench always runs the core that’s furthest behind in time, so here it goes wrong every time, which at least makes it easy to see.' },
          { t: 'learn', h: 'One step that can’t be split',
            md: '`XADD count` adds A to `count` and puts what `count` held before into A, all in one step: no other core can come between the read and the write. Now the count is right.\n\nReal CPUs have the same thing, called an atomic instruction. For C’s `atomic_fetch_add`, compilers write `lock xadd` on x86, `ldaddal` on newer Arm chips, and `amoadd.w` on RISC-V.',
            code: 'cores 2\ntrace\n' + CW5_ADD3 + 'HALT\ncount: DATA 0' },
          { t: 'type', q: 'The cell `x` holds 5, and A holds 3. After `XADD x`, what does A hold?', answers: ['5', 'five'],
            why: 'A gets what `x` held before: 5. And `x` now holds 5 + 3, which is 8. Handing back the old value lets a core know where it came in the queue.' },
          { t: 'learn', h: 'Locks',
            md: 'An atomic instruction covers one small step. For anything bigger, such as adding to a list, the cores take turns with a lock: a cell that says whether some core is busy with it. A core waits until the lock is free, takes it with an atomic instruction, does its work, then frees it. Most languages have locks in their libraries.\n\nA core waiting for a lock does nothing useful. A program whose cores keep queueing for one lock can run slower on many cores than on one.' },
          { t: 'learn', h: 'Each core’s own cache',
            md: 'Each core has its own cache. When one core writes a cell, any copy in another core’s cache is out of date, so the hardware throws those copies out. That’s called keeping the caches coherent, and with `cache` the workbench does it too.\n\nIt has a surprising cost. Here each core counts in a cell of its own, but the two cells share a block, so every write by one core throws the block out of the other’s cache: 7 misses. Put `SHL 2` after the `LOAD B`, so that core 1 uses the cell 4 further on, in a block of its own, and there are only 2. This is called false sharing.',
            code: 'cores 2\ncache\n' + CW5_SHARE },
          { t: 'choice', q: 'Two cores each count in a cell of their own, but the cells share a block. Why are they slow?',
            opts: ['Each write throws the block out of the other core’s cache', 'Only one core at a time can use a cell', 'Their counts get lost, as in the race', 'The cache can only hold one core’s data'], a: 0,
            why: 'Nothing is lost, since each core has its own cell. But the caches work in blocks, so to the hardware the two cells are one thing being written by both. Moving them to blocks of their own cures it.' },
          { t: 'code', q: 'Both cores add 1 to `count` three times, with `LOAD`, `ADDI 1` and `STORE`, and lose counts on the way: it ends at 3, not 6. Make each core add with `XADD`, so that `count` ends at 6.', setup: 'cores 2',
            starter: CW5_RACE + CW5_RACE + CW5_RACE + 'HALT\ncount: DATA 0', cells: ['count'], alt: [{ count: 10 }, { count: 200 }],
            must: [[/\bXADD\s+count\b/i, 'Add to `count` with `XADD count`.']],
            hint: '`XADD` puts the old count into A, so A needs the 1 again before each one: `LOADI 1` and `XADD count`, three times, then `HALT`.',
            sol: CW5_ADD3 + CW5_ADD3 + CW5_ADD3 + 'HALT\ncount: DATA 0' }
        ]
      },
      {
        id: 'cw19l3', title: 'Build: a picture on many cores', blurb: 'Three stages: one core, four cores, then a shared count', build: true,
        steps: [
          { t: 'learn', h: 'A GPU’s kind of job',
            md: 'A picture is a grid of pixels, and in a grey picture each pixel is one byte: 0 for black, up to 255 for white. Brightening it means adding to every byte, and no pixel depends on any other, which is just the job a GPU is built for.\n\nThis build brightens a strip of 8 pixels, first on one core, then on four, the way a GPU hands each pixel to a copy of the same program. Your program carries over.' },
          { t: 'code', setup: 'ticks', q: 'Stage 1. On one core, add 40 to every pixel in `pic`, stopping at 255: a pixel that would go past it becomes 255. `end` names the cell after the last pixel.',
            starter: 'HALT\n' + CW5_PIC, cells: ['pic'], alt: [{ pic: [0, 215, 216, 255, 1, 2, 3, 4] }, { pic: [100, 100, 100, 100, 100, 100, 100, 100] }],
            nudge: '`ADDI 40` sets C when the sum goes past 255, so a `JUMPNC` can skip the line that puts 255 in its place.',
            hint: '`LOADI pic` and `STORE B`. Then `loop: LOAD (B)`, `ADDI 40`, `JUMPNC keep` and `LOADI 255`; `keep: STORE (B)` and `INC B`; `LOAD B`, `CMPI end` and `JUMPC loop`; then `HALT`.',
            sol: CW5_PIC1 },
          { t: 'code', setup: 'cores 4', carry: true, q: 'Stage 2. Now run it on 4 cores, as a GPU would. Each core starts at `pic` plus its number, and moves on 4 pixels at a time, so that each does two. Make it take 120 ticks or fewer.',
            starter: CW5_PIC1 + '\n', cells: ['pic'], alt: [{ pic: [0, 215, 216, 255, 1, 2, 3, 4] }], fast: 120,
            nudge: 'Only the start and the step change. Each core adds its number in B to `pic` before it begins.',
            hint: 'After `LOADI pic`, put `ADD B`. In place of `INC B`, use `LOAD B`, `ADDI 4` and `STORE B`, which leaves the new place in A ready for `CMPI end`.',
            sol: CW5_PIC2 },
          { t: 'code', setup: 'cores 4', carry: true, q: 'Stage 3. Count the pixels that had to be stopped at 255, in a cell `bright` that all four cores share. Count with `XADD`, so that no count is lost, and make it take 140 ticks or fewer.',
            starter: CW5_PIC2 + '\n', cells: ['pic', 'bright'], alt: [{ pic: [0, 215, 216, 255, 1, 2, 3, 4] }, { pic: [250, 250, 250, 250, 250, 250, 250, 250] }], fast: 140,
            must: [[/\bXADD\s+bright\b/i, 'Count with `XADD bright`, so that two cores can’t lose a count between them.']],
            nudge: 'The count goes up in the part that only runs when the sum went past 255, just before the `LOADI 255`.',
            hint: 'Add `bright: DATA 0`. After `JUMPNC keep`, put `LOADI 1` and `XADD bright`, then the `LOADI 255` as before.',
            sol: CW5_PIC3,
            why: 'That’s a GPU’s way of working, in miniature: one small program, many copies, each finding its own pixel from its own number, and an atomic add where they share a total. A real GPU runs its copies in groups, 32 at a time on NVIDIA’s, that move in step, so a jump that sends some of a group one way and the rest the other makes the whole group do both.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'cw20', title: 'Real instruction sets',
    lessons: [
      {
        id: 'cw20l1', title: 'Three real instruction sets', blurb: 'x86-64, Arm and RISC-V, beside the tiny CPU',
        steps: [
          { t: 'learn', h: 'Three families',
            md: 'Most computers today run one of three instruction sets. x86-64, from Intel and AMD, is in most PCs and servers. Arm’s is in almost every phone, in Apple’s Macs and in many servers: Arm designs it, and sells licences to the companies that make the chips. RISC-V, begun at the University of California, Berkeley in 2010, is an open standard that anyone may build without paying for a licence.\n\nThe RP2350 chip on a Raspberry Pi Pico 2 has both: two Arm cores and two RISC-V cores, and any two of the four can be chosen to run. A program compiled for one instruction set runs on none of the others.' },
          { t: 'learn', h: 'The same function, three ways', norun: true,
            md: 'Here’s a one-line C function, compiled for each of the three by clang, a C compiler, at `-O1`. Each takes `a` and `b` in registers, and leaves the answer in a register, by the calling conventions Level 3 described. `eax` and `w0` are the low halves of `rax` and `x0`, because an `int` is 32 bits.\n\nx86-64’s `lea` is meant for working out addresses, but adding two registers into a third is exactly what it does, so compilers use it for plain sums too.',
            code: '# int add(int a, int b) { return a + b; }\n# x86-64:\nlea eax, [rdi + rsi]\nret\n# Arm, AArch64:\nadd w0, w1, w0\nret\n# RISC-V:\naddw a0, a0, a1\nret' },
          { t: 'learn', h: 'Many more registers',
            md: 'The tiny CPU has two registers for numbers, A and B. x86-64 has 16, of 64 bits each, twice as many as the 32-bit x86 before it. Arm’s AArch64 has 31. RISC-V has 32, and the first of them, `x0`, always reads as 0, which saves an instruction whenever a 0 is wanted.\n\nEvery value a program can keep in a register is a trip to memory saved, as Unit 17 counted.' },
          { t: 'choice', q: 'Why do real CPUs have so many more registers than the tiny CPU?',
            opts: ['Every value kept in one saves trips to memory', 'Each of their registers holds a single bit', 'Their programs have more labels to keep', 'A register costs less to make than memory'], a: 0,
            why: 'Registers are the fastest place there is for a number, and a compiler keeps the busiest values in them. With only two, as on the tiny CPU, almost everything has to live in memory.' },
          { t: 'learn', h: 'Flags, or none', norun: true,
            md: 'x86 and Arm have flags, as the tiny CPU does: a compare sets them, and a jump tests them. x86 writes `cmp` then `jl`, and Arm `cmp` then `b.lt`.\n\nRISC-V has no flags at all. One instruction compares two registers and jumps on the answer: `bne a0, a1, loop` jumps if they differ. Here’s a C loop that adds up `n` bytes, as clang compiled it for RISC-V. Its last line compares the pointer with the end, as Unit 17’s sum compared B with `end`, with no flags in between.',
            code: '# t = 0; for (i = 0; i < n; i++) t += p[i];\n      li   a2, 0\n      blez a1, done\n      add  a1, a1, a0\nloop: lbu  a3, 0(a0)\n      addi a0, a0, 1\n      addw a2, a2, a3\n      bne  a0, a1, loop\ndone:' },
          { t: 'learn', h: 'Memory, in the instruction or not',
            md: 'The tiny CPU can add straight from memory, with `ADD x` or `ADD (B)`, and so can x86: `add eax, [rbx]`. Arm and RISC-V can’t. Only their loads and stores touch memory, so a sum from memory takes a load and then an add of two registers, as `lbu` and `addw` in that loop. They’re called load-store designs.\n\nThe same loop for Arm loads each byte with `ldrb w10, [x8], #1`: load the byte at the address in `x8`, then add 1 to `x8`. That’s the tiny CPU’s `LOAD (B)` and `INC B`, in one instruction.' },
          { t: 'learn', h: 'How long an instruction is',
            md: 'Every instruction of the tiny CPU is 2 bytes, and every AArch64 instruction is 4, though the small Arm cores in chips such as the Pico’s mix 2 and 4. A RISC-V instruction is 4 bytes, or 2 for the commonest kinds on chips that have the compressed extension. x86 instructions are anything from 1 byte to 15: `ret` is 1 byte, and one that puts a 64-bit number in a register is 10.\n\nA fixed size makes decoding easy, since the CPU knows where the next instruction starts before it has read this one. An x86 decoder has to work out where each instruction ends before it can find the next.' },
          { t: 'choice', q: 'Which of the three has no flags, and jumps by comparing two registers?',
            opts: ['RISC-V', 'x86-64', 'Arm’s AArch64', 'All three of them'], a: 0,
            why: 'RISC-V’s branches, such as `beq`, `bne` and `blt`, compare two registers themselves. x86 and Arm compare first, setting flags, as the tiny CPU does.' },
          { t: 'code', q: 'The notes at the top are a RISC-V loop that adds up the numbers from `n` down to 1. `beqz` and `bnez` jump if a register is 0, or isn’t. Write it for the tiny CPU underneath them, with A for `a0` and B for `a1`, and print the total.',
            starter: CW5_RV + 'HALT\nn: DATA 5', alt: [{ n: 0 }, { n: 1 }, { n: 10 }], cells: [],
            must: [[/\bDEC\s+B\b/i, 'Count down in B, with `DEC B`, as `addi a1, a1, -1` does.']],
            hint: '`LOAD n` and `JUMPZ done`, for the `beqz`, then `STORE B` and `LOADI 0`. Then `loop: ADD B`, `DEC B` and `JUMPNZ loop`, and `done: OUT` and `HALT`.',
            sol: CW5_RV + 'LOAD n\nJUMPZ done\nSTORE B\nLOADI 0\nloop: ADD B\nDEC B\nJUMPNZ loop\ndone: OUT\nHALT\nn: DATA 5',
            why: 'Line for line, nearly the same program. RISC-V needed its load because it can’t add from memory, and the tiny CPU needed `STORE B` because it can’t load into B. Asked for a loop like this at `-O1`, clang did better still: it turned the whole loop into a formula, n × (n + 1) ÷ 2, worked out with no loop at all.' }
        ]
      },
      {
        id: 'cw20l2', title: 'Simple and complex instructions', blurb: 'RISC, CISC, and an instruction of your own',
        steps: [
          { t: 'learn', h: 'Two ways to design',
            md: 'One way to make a CPU faster is to give it more powerful instructions, each doing more of the job, so that fewer have to be fetched and decoded. x86 grew this way: its instructions can work on memory, and some copy or search whole strings of bytes. It’s called CISC, for complex instruction set computer.\n\nThe other way began at IBM in the late 1970s, and research at Berkeley and Stanford took it up in the early 1980s: RISC, for reduced instruction set computer. Fewer, simpler instructions, all of one size, which suit a pipeline. Arm and RISC-V are RISC designs.' },
          { t: 'learn', h: 'Microcode',
            md: 'A complex instruction is often carried out inside the CPU as a series of simpler steps, kept in a small memory of the CPU’s own, called microcode. The program never sees them: it asked for one instruction, and got it.\n\nToday’s x86 chips go further, turning each instruction into one or more simpler parts, called micro-operations, and running those on a core that works much like a RISC one.' },
          { t: 'learn', h: 'An instruction of your own',
            md: 'On the workbench you can now add an instruction to the CPU, as its designers would: `define`, a name, an opcode that isn’t taken, a colon, then up to 4 steps, each an instruction the CPU already has. An `@` in a step stands for whatever is written after the new instruction where it’s used.\n\nHere `INCM count` adds 1 to a cell in one instruction, with the three steps `LOAD`, `ADDI 1` and `STORE`. On the simple CPU it costs one fetch and one decode, then a tick for each step and 10 for each trip.',
            code: 'ticks\n' + CW5_INCM },
          { t: 'type', q: 'An instruction you define has 3 steps, and 2 of them make a trip to memory. How many ticks does it take on the simple CPU?', answers: ['25'],
            why: 'A tick to fetch it and one to decode it, a tick for each of the 3 steps, and 10 for each of the 2 trips: 2 + 3 + 20 = 25. As three separate instructions it would take 9 + 20 = 29.' },
          { t: 'learn', h: 'No faster on a pipeline',
            md: 'On the simple CPU, `INCM` saves the fetching and decoding of two instructions: 4 ticks each time. On the pipelined CPU it saves nothing at all. Fetching and decoding were already overlapped, and each step still takes its own tick in execute.\n\nThat was the heart of the case for RISC: once a CPU is pipelined, a complex instruction is no faster than the simple ones it’s made of, and simple ones are far easier to pipeline.',
            code: 'pipeline\n' + CW5_INCM },
          { t: 'choice', q: 'Why does an instruction made of 3 steps save almost nothing on a pipelined CPU?',
            opts: ['Each step still takes its own tick in execute', 'A pipeline can’t fetch an instruction of your own', 'Its steps have to be decoded one at a time', 'Trips to memory cost more on a pipelined CPU'], a: 0,
            why: 'The pipeline had already hidden the fetching and decoding of the simple instructions behind the work of the others. All that was left to save was nothing.' },
          { t: 'learn', h: 'Where designers do add instructions',
            md: 'Real designers still add instructions, when a job is common and a new one truly saves time. The Z80 of the 1970s had `DJNZ`, which takes 1 from register B and jumps if it isn’t 0: the end of a counting loop, in one. x86 added `popcnt`, which counts the 1 bits in a register, the job Level 4’s free-space task did with a loop. RISC-V puts instructions like these in optional extensions, so that a small chip can leave them out.' },
          { t: 'spot', q: 'This should define `DJNZ`: take 1 from B, then jump to the label after it if B isn’t 0. One line is wrong. Which?',
            code: 'define DJNZ 74: JUMPNZ @, DEC B\nLOADI 3\nSTORE B\nloop: OUT\nDJNZ loop\nHALT', a: 1,
            why: 'The steps run in order, and a jump has to be the last: once the CPU has jumped, nothing after it in the same instruction would run. `DEC B` comes first, then `JUMPNZ @`.' },
          { t: 'code', q: 'Define `DJNZ`, which takes 1 from B and jumps to its `@` if B isn’t 0, as the Z80’s does. Use it in this loop in place of `DEC B` and `JUMPNZ loop`, and make it take 70 ticks or fewer on the simple CPU.', setup: 'ticks',
            starter: CW5_TRI0, cells: [], alt: [{ n: 1 }, { n: 10 }], fast: 70,
            must: [[/\bdefine\s+DJNZ\b/i, 'Define the instruction, with `define DJNZ`, an opcode and its steps.']],
            hint: 'At the top, `define DJNZ 74: DEC B, JUMPNZ @`. In the loop, `DJNZ loop` takes the place of the last two lines.',
            sol: CW5_TRI1,
            why: 'From 79 ticks to 67: two ticks saved on every pass, for the fetch and decode of the jump. Try it with `pipeline` in place of `ticks`, and the saving is gone.' }
        ]
      },
      {
        id: 'cw20l3', title: 'Build: a better tiny CPU', blurb: 'Three stages: measure, design an instruction, then a bolder one', build: true,
        steps: [
          { t: 'learn', h: 'How designers work',
            md: 'CPU designers don’t guess. They run the programs that matter, called benchmarks, and measure where the time goes. They design a change for the busiest part, and measure again, on the CPU as it will really be built.\n\nThis build does the same for finding a string’s length, the job of C’s `strlen`, on the simple CPU: first the benchmark, then two instructions of your own design, each measured. Your program carries over.' },
          { t: 'code', setup: 'ticks', q: 'Stage 1. Write the benchmark: print the length of the string `msg`, up to its 0. Start B one cell before the string. Each time round, `INC B` first, then `LOAD (B)`, and go round again unless it was the 0. Make it take 300 ticks or fewer.',
            starter: 'HALT\n' + CW5_MSG, cells: [], alt: [{ msg: 'Hi' }, { msg: '' }, { msg: 'Loop' }], fast: 300,
            must: [[/\(\s*B\s*\)/, 'Walk the string with B, and `LOAD (B)`.']],
            nudge: 'Starting one cell before the string, the walk moves on first and then loads, so the `LOAD (B)` that finds the 0 sets Z just before the jump that tests it.',
            hint: '`LOADI msg`, `SUBI 1` and `STORE B`. Then `loop: INC B`, `LOAD (B)` and `JUMPNZ loop`. B ends on the 0, so `LOAD B`, `SUBI msg`, `OUT` and `HALT`.',
            sol: CW5_STR1 },
          { t: 'code', setup: 'ticks', carry: true, q: 'Stage 2. Nearly all the time goes round the loop. Design an instruction `NEXT` that does its first two steps, `INC B` and `LOAD (B)`, and use it there. Give it a free opcode, such as 13. Make it take 250 ticks or fewer.',
            starter: CW5_STR1 + '\n', cells: [], alt: [{ msg: 'Hi' }, { msg: '' }, { msg: 'Loop' }], fast: 250,
            must: [[/\bdefine\s+NEXT\b/i, 'Design the instruction with `define NEXT`, an opcode and its two steps.']],
            nudge: 'An instruction of your own is one fetch and one decode, then its steps. The `JUMPNZ` stays outside it for now.',
            hint: 'Add `define NEXT 13: INC B, LOAD (B)` at the top, and make the loop `loop: NEXT` then `JUMPNZ loop`.',
            sol: CW5_STR2 },
          { t: 'code', setup: 'ticks', carry: true, q: 'Stage 3. Be bolder: design `SCAN`, which does the whole loop, `INC B`, `LOAD (B)` and `JUMPNZ @`, so that the loop is one instruction that jumps back to itself. Use another free opcode, such as 74, and make it take 225 ticks or fewer.',
            starter: CW5_STR2 + '\n', cells: [], alt: [{ msg: 'Hi' }, { msg: '' }, { msg: 'Loop' }], fast: 225,
            must: [[/\bdefine\s+SCAN\b/i, 'Design the instruction with `define SCAN`, an opcode and its three steps.']],
            nudge: 'The jump can be the last step, with `@` for where it goes. Where `SCAN` is used, the label after it is that `@`.',
            hint: 'Add `define SCAN 74: INC B, LOAD (B), JUMPNZ @`, and make the loop the single line `loop: SCAN loop`.',
            sol: CW5_STR3,
            why: 'Each design took ticks off on the simple CPU: 268 for the benchmark, 242 with `NEXT`, and 216 with `SCAN`. Put `pipeline` in place of `ticks` in the Playground, though, and all three take exactly 202, about 15 a character, for the reason the RISC designers gave. x86 has a real `SCAN`, `repne scasb`, and on today’s chips it’s slower than a loop of simple instructions, so C libraries find a string’s length with instructions that test 16 or 32 bytes at once. Measure first, then design, then measure again. That completes Level 5, and the How computers work course.' }
        ]
      }
    ]
  }
);
