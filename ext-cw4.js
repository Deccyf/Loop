/* How computers work, Level 4 (units cw13 to cw16): from the code people write down to the machine.
   The same workbench as Levels 1 to 3 (course-cw.js, ext-cw2.js, ext-cw3.js, sim-cw.js), with what the engine gained for this level:
   SHL and SHR (shifts, with C as the bit shifted out); `(SP)` and `(SP+2)`, the cells at and above the top of the stack, for a
   function's own variables; PUSH B and POP B; SYS 0, 1 and 60 (read, write and exit, with Linux's numbers on x86-64) and `user`,
   which runs a program in user mode, where HALT and the devices are refused; strings beyond ASCII stored in UTF-8, and a screen
   that reads UTF-8; and `float`, which reads eight lights as an 8-bit float in the E5M2 format.
   Tasks can judge the exit status a program hands back with SYS 60, as they judge what it prints. */
var CW4_PRICE = 'price: DATA 40\ntax: DATA 8\ntotal: DATA 0';
var CW4_TRI = 'tri: CMPI 0\nJUMPZ back\nPUSH\nSUBI 1\nCALL tri\nADD (SP)\nPOP B\nback: RET';
var CW4_FIB = 'fib: CMPI 2\nJUMPC back\nPUSH\nSUBI 1\nCALL fib\nPUSH\nLOAD (SP+1)\nSUBI 2\nCALL fib\nADD (SP)\nPOP B\nPOP B\nback: RET';
var CW4_FIB3 = 'fib: CMPI 2\nJUMPC back\nPUSH B\nPUSH\nSUBI 1\nCALL fib\nPUSH\nLOAD (SP+1)\nSUBI 2\nCALL fib\nADD (SP)\nPOP B\nPOP B\nPOP B\nback: RET';
var CW4_CALL1 = 'LOAD n\nCALL tri\nOUT\nHALT\n' + CW4_TRI + '\nn: DATA 4';
var CW4_CALL2 = 'LOAD n\nCALL fib\nOUT\nHALT\n' + CW4_FIB + '\nn: DATA 7';
var CW4_CALL3 = 'LOADI 0\nSTORE B\nnext: LOAD B\nCALL fib\nOUT\nLOAD B\nCMP n\nJUMPZ done\nINC B\nJUMP next\ndone: HALT\n' + CW4_FIB3 + '\nn: DATA 7';
var CW4_TWO = 'SHR 6\nORI 0b11000000\nSTORE screen';
var CW4_LOW = 'ANDI 0b00111111\nORI 0b10000000';
var CW4_U1 = 'LOAD cp\n' + CW4_TWO + '\nLOAD cp\n' + CW4_LOW + '\nSTORE screen\nHALT\ncp: DATA 233';
var CW4_U2 = 'LOAD cp\nCMPI 128\nJUMPC one\n' + CW4_TWO + '\nLOAD cp\n' + CW4_LOW + '\none: STORE screen\nHALT\ncp: DATA 233';
var CW4_U3 = 'LOADI text\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nCMPI 128\nJUMPC one\n' + CW4_TWO + '\nLOAD (B)\n' + CW4_LOW + '\none: STORE screen\nINC B\nJUMP loop\ndone: HALT\ntext: DATA 99, 97, 102, 233, 33, 0';
var CW4_HI = 'hi: DATA "Hello, "\nname: DATA 0, 0, 0, 0, 0, 0, 0, 0, 0, 0';
var CW4_OS1 = 'LOADI hi\nSTORE B\nLOADI 7\nSYS 1\nLOADI 0\nSYS 60\n' + CW4_HI;
var CW4_OS2 = 'LOADI hi\nSTORE B\nLOADI 7\nSYS 1\nLOADI name\nSTORE B\nLOADI 10\nSYS 0\nSYS 1\nLOADI 0\nSYS 60\n' + CW4_HI;
var CW4_OS3 = 'LOADI hi\nSTORE B\nLOADI 7\nSYS 1\nLOADI name\nSTORE B\nLOADI 10\nSYS 0\nJUMPZ none\nSYS 1\nLOADI 0\nSYS 60\nnone: LOADI 1\nSYS 60\n' + CW4_HI;
var CW4_DISK = 'start: DATA 5\nsize: DATA 12\nfat: DATA 0, 0, 7, 0, 0, 2, 0, 255\ndisk: DATA "........o, d........Hell....isk!"';
var CW4_BLOCK = 'block: SHL 2\nADDI disk\nSTORE B\nLOADI 4\nshow: PUSH\nLOAD (B)\nSTORE screen\nINC B\nPOP\nSUBI 1\nJUMPNZ show\nRET';
var CW4_BLOCK3 = 'block: SHL 2\nADDI disk\nSTORE B\nLOADI 4\nshow: PUSH\nLOAD size\nJUMPZ stop\nSUBI 1\nSTORE size\nLOAD (B)\nSTORE screen\nINC B\nPOP\nSUBI 1\nJUMPNZ show\nRET\nstop: POP\nRET';
var CW4_CHAIN = 'LOAD start\nnext: PUSH\nCALL block\nPOP\nADDI fat\nSTORE B\nLOAD (B)\nCMPI 255\nJUMPNZ next\nHALT';
var CW4_F1 = 'LOAD start\nCALL block\nHALT\n' + CW4_BLOCK + '\n' + CW4_DISK;
var CW4_F2 = CW4_CHAIN + '\n' + CW4_BLOCK + '\n' + CW4_DISK;
var CW4_F3 = CW4_CHAIN + '\n' + CW4_BLOCK3 + '\n' + CW4_DISK;
COURSE_CW.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'cw13', title: 'From code to instructions',
    lessons: [
      {
        id: 'cw13l1', title: 'What a compiler does', blurb: 'A line of code, as the machine runs it',
        steps: [
          { t: 'learn', h: 'The compiler’s job',
            md: 'Hardly anyone writes whole programs in assembly language. They write in languages such as C, Rust or Go, and a program called a compiler turns each line into instructions for one kind of CPU. gcc, a compiler for C, writes them as assembly language, and an assembler like the one in Level 3 turns that into bytes.\n\nTake the line of C `total = price + tax;`. If each variable is a cell, it becomes three instructions. The C is in a note above them, so you can read the two side by side.',
            code: '# total = price + tax;\nLOAD price\nADD tax\nSTORE total\nHALT\n' + CW4_PRICE },
          { t: 'choice', q: 'What does a C compiler make from a program?',
            opts: ['Instructions for one kind of CPU', 'Instructions that run on every CPU', 'A shorter program in C', 'A list of the program’s variables'], a: 0,
            why: 'Each kind of CPU has its own instructions, so the same C is compiled once for a PC’s x86-64 chip and again for a phone’s Arm chip.' },
          { t: 'learn', h: 'Numbers in the code',
            md: 'A number written in the code doesn’t need a cell of its own. The compiler puts it in the instruction, as an immediate value: `- 1` becomes `SUBI 1`.\n\nThat’s just what gcc, a real C compiler, does with this line for a PC: it loads `a` and `b` into registers, then writes `add eax, edx` and `sub eax, 1`, and stores the answer in `x`.',
            code: '# x = a + b - 1;\nLOAD a\nADD b\nSUBI 1\nSTORE x\nHALT\na: DATA 7\nb: DATA 5\nx: DATA 0' },
          { t: 'blank', q: 'Compile `y = y - 3;`, with `y` in a cell.',
            code: 'LOAD y\n___ 3\n___ y\nHALT', gaps: ['SUBI', 'STORE'],
            opts: ['SUBI', 'STORE', 'SUB', 'LOAD', 'ADDI'],
            why: 'The 3 is a number in the code, so it goes in the instruction: `SUBI 3`. Then the answer goes back into `y`. `SUB 3` would take away whatever is in cell 3.' },
          { t: 'learn', h: 'Brackets, and somewhere to keep a part',
            md: 'In `x = a - (b + c);` the bracket has to be worked out first, while A is needed for `a` as well. So the compiler works out `b + c`, keeps it in B, and only then loads `a` and takes B away.\n\nWith more brackets it needs more places, and simple compilers keep the parts on the stack: push one, work out the next, then pop. Java’s bytecode and WebAssembly are designed around a stack in just this way.',
            code: '# x = a - (b + c);\nLOAD b\nADD c\nSTORE B\nLOAD a\nSUB B\nSTORE x\nHALT\na: DATA 20\nb: DATA 3\nc: DATA 4\nx: DATA 0' },
          { t: 'order', q: 'Put the compiled `x = a - (b - c);` in order: the bracket first, kept in B.',
            lines: ['LOAD b', 'SUB c', 'STORE B', 'LOAD a', 'SUB B', 'STORE x'],
            why: 'The bracket is worked out and put aside in B. Then `a` is loaded, B is taken from it, and the answer is stored.' },
          { t: 'learn', h: 'Multiplying by sliding the bits',
            md: 'Move every bit of a number one place to the left, and it doubles, as a 0 on the end of a decimal number makes it ten times bigger. `SHL 3` shifts A three places left, multiplying it by 8. `SHR 2` shifts two places right, dividing by 4 and dropping what’s left over. The last bit pushed out goes into C.\n\nCompilers do this whenever they can, because a shift is quicker than multiplying. gcc turns `w * 8` into `sal eax, 3`, and `w / 4` into `shr eax, 2`. That’s for numbers that can’t be below zero: for signed ones, dividing takes an extra step.',
            code: 'trace\nLOAD w\nSHL 3\nOUT\nSHR 2\nOUT\nHALT\nw: DATA 5' },
          { t: 'choice', q: 'A holds 6. What does it hold after `SHL 2`?',
            opts: ['24', '12', '8', '3'], a: 0,
            why: 'Two places left multiplies by 2 twice: 6 × 4 = 24. In bits, 00000110 becomes 00011000.' },
          { t: 'code', q: 'Compile `total = (a + b) * 2 - c;`, with each variable in its cell. Multiply with a shift.',
            starter: 'HALT\na: DATA 6\nb: DATA 9\nc: DATA 5\ntotal: DATA 0', cells: ['total'], alt: [{ a: 1, b: 2, c: 3 }, { a: 50, b: 20, c: 40 }, { a: 0, b: 0, c: 0 }],
            must: [[/\bSHL\b/i, 'Multiply by 2 with a shift: `SHL 1`.']],
            hint: 'Work left to right: `LOAD a` and `ADD b` for the bracket, then `SHL 1` to double it, `SUB c`, and `STORE total`, all before the `HALT`.',
            sol: 'LOAD a\nADD b\nSHL 1\nSUB c\nSTORE total\nHALT\na: DATA 6\nb: DATA 9\nc: DATA 5\ntotal: DATA 0',
            why: 'The bracket comes first, so it’s worked out while A is free, and nothing needs keeping aside. A compiler chooses the order that needs the fewest places to keep things.' }
        ]
      },
      {
        id: 'cw13l2', title: 'Decisions and loops', blurb: 'If, else, while and for, as jumps',
        steps: [
          { t: 'learn', h: 'Jumping over the body',
            md: 'An `if` runs its body only when its test is true. The CPU can’t skip lines on its own, so the compiler writes a jump over the body, taken when the test is false. That’s why the jump is the opposite of the test: `if (t < 0)` becomes a jump on “not less than”, `JUMPGE`.\n\nThis makes `t` positive. For the same C, gcc wrote `cmp` and then `jns`, a jump if the sign bit isn’t set.',
            code: 'signed\n# if (t < 0) t = 0 - t;\nLOAD t\nCMPI 0\nJUMPGE skip\nLOADI 0\nSUB t\nSTORE t\nskip: HALT\nt: DATA -7' },
          { t: 'choice', q: 'Compiling `if (a == b) { … }`, which jump goes straight after `CMP b`?',
            opts: ['`JUMPNZ`, over the body when they differ', '`JUMPZ`, over the body when they’re equal', '`JUMPC`, over the body when `a` is less', '`JUMP`, over the body every time'], a: 0,
            why: 'The body should run when they’re equal, so the jump past it is taken when they aren’t: Z is clear after the `CMP`.' },
          { t: 'learn', h: 'Else: two parts, two jumps',
            md: 'With an `else`, one part or the other runs, never both. The test jumps to the `else` part when it’s false. The first part ends with a `JUMP` past the `else`, or the CPU would carry on into it.\n\nThis keeps the larger of `x` and `y` in `big`. In C an `int` is signed, so the signed jumps fit.',
            code: '# if (x > y) big = x; else big = y;\nLOAD x\nCMP y\nJUMPLE other\nSTORE big\nJUMP end\nother: LOAD y\nSTORE big\nend: HALT\nx: DATA 4\ny: DATA 9\nbig: DATA 0' },
          { t: 'spot', q: 'This should put the larger of `x` and `y` in `big`, and it puts the smaller. Which line is wrong?',
            code: 'LOAD x\nCMP y\nJUMPGT other\nSTORE big\nJUMP end\nother: LOAD y\nSTORE big\nend: HALT', a: 3,
            why: 'The jump goes to the `else` part, so it has to be taken when the test is false: when `x` is not greater, `JUMPLE`. `JUMPGT` keeps `x` exactly when it’s the smaller.' },
          { t: 'learn', h: 'A loop is a jump back',
            md: 'A `while` loop is an `if` with a jump back to the test at the end of the body. The test jumps out when it’s false, and the `JUMP` goes round again.\n\nThis adds up `n`, `n` − 1 and so on down to 1.',
            code: '# while (n > 0) {\n#   total = total + n;\n#   n = n - 1;\n# }\nloop: LOAD n\nCMPI 0\nJUMPLE done\nLOAD total\nADD n\nSTORE total\nLOAD n\nSUBI 1\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 4\ntotal: DATA 0' },
          { t: 'learn', h: 'The test at the bottom',
            md: 'That loop runs two jumps each time round: the test and the `JUMP` back. gcc puts the test at the bottom instead, even with no optimising. It jumps to the test once, at the start, and then the test itself jumps back while it holds, so each pass needs only one.\n\nThe loop does the same work. Only the order of the lines has changed.',
            code: 'JUMP test\nloop: LOAD total\nADD n\nSTORE total\nLOAD n\nSUBI 1\nSTORE n\ntest: LOAD n\nCMPI 0\nJUMPGT loop\nHALT\nn: DATA 4\ntotal: DATA 0' },
          { t: 'choice', q: 'Why does gcc put a loop’s test at the bottom?',
            opts: ['Each pass then needs one jump, not two', 'The CPU reads programs from the bottom up', 'A test at the top would never be run', 'It keeps the loop’s variables in cells'], a: 0,
            why: 'With the test at the top, every pass ends in a `JUMP` back as well. At the bottom, the test’s own jump goes back, and the extra jump happens only once, at the start.' },
          { t: 'learn', h: 'A for loop is a while loop',
            md: 'C’s `for (i = 0; i < n; i++)` is a `while` loop with its three parts in one line: set `i` to 0 before the loop, test `i < n` each time, and add 1 at the end of each pass. A compiler makes the same jumps for both.\n\nThis prints 0, 1 and 2.',
            code: '# for (i = 0; i < n; i++) print(i);\nLOADI 0\nSTORE i\nloop: LOAD i\nCMP n\nJUMPGE done\nOUT\nADDI 1\nSTORE i\nJUMP loop\ndone: HALT\ni: DATA 0\nn: DATA 3' },
          { t: 'code', q: 'Compile this, where every variable is an unsigned byte in its own cell: `while (n >= 10) { n = n - 10; tens = tens + 1; }`',
            starter: 'HALT\nn: DATA 47\ntens: DATA 0', cells: ['n', 'tens'], alt: [{ n: 9 }, { n: 10 }, { n: 255 }, { n: 0 }, { n: 130, tens: 2 }],
            must: [[/\bJUMP\s+\w+/i, 'Make it a loop, with a `JUMP` back to the test.']],
            hint: '`loop: LOAD n`, `CMPI 10`, and `JUMPC done`, since the numbers are unsigned. Then `SUBI 10` and `STORE n`, `LOAD tens`, `ADDI 1` and `STORE tens`, then `JUMP loop`, and `done: HALT`.',
            sol: 'loop: LOAD n\nCMPI 10\nJUMPC done\nSUBI 10\nSTORE n\nLOAD tens\nADDI 1\nSTORE tens\nJUMP loop\ndone: HALT\nn: DATA 47\ntens: DATA 0',
            why: 'Unsigned numbers want the unsigned jump: `JUMPC` after `CMPI 10` means “less than 10”. With the signed `JUMPLT`, 255 would count as −1, and the loop wouldn’t run at all.' }
        ]
      },
      {
        id: 'cw13l3', title: 'Build: a function and its frame', blurb: 'Three stages: a function that calls itself, Fibonacci, then a register kept safe', build: true,
        steps: [
          { t: 'learn', h: 'A function’s own variables', fig: 'cw-frame',
            md: 'A function’s variables belong to one call of it. If it calls itself, each call needs its own, so compilers keep them on the stack, in a block called a stack frame. `(SP)` is the cell at the top of the stack, and `(SP+1)` the one under it. `LOAD (SP+1)` reaches into the frame without popping.\n\nHere `n` arrives in A and is pushed, and `d` goes above it. At the end, `POP B` takes each item off into B, which here just clears them away and leaves the answer in A. gcc does the same with `rbp` and `rsp`. This build has three stages, and your program carries over.',
            code: 'LOADI 5\nCALL f\nOUT\nHALT\n# int f(int n) {\n#   int d = n + n;\n#   return d + n;\n# }\nf: PUSH\nADD (SP)\nPUSH\nADD (SP+1)\nPOP B\nPOP B\nRET' },
          { t: 'learn', h: 'A frame left behind', oops: true,
            md: 'Everything a function pushes has to come off again before its `RET`, because `RET` takes whatever is on top of the stack as the way back. This `f` has lost its `POP B`, so `RET` takes `n`, 5, for the address, and sends the CPU into the middle of an instruction.\n\nOn a real computer that’s a crash. A bug that writes over the way back on the stack is also one of the oldest ways of breaking into a program, which is why compilers now add checks around it.',
            code: 'LOADI 5\nCALL f\nOUT\nHALT\nf: PUSH\nADD (SP)\nRET' },
          { t: 'code', q: 'Stage 1. Write `tri`, which takes `n` in A and gives back 1 + 2 + … + `n` in A, by calling itself: `if (n == 0) return 0; return n + tri(n - 1);`. Keep `n` in the frame. Print `tri` of the cell `n`.',
            starter: 'HALT\nn: DATA 4', alt: [{ n: 0 }, { n: 1 }, { n: 7 }, { n: 22 }],
            must: [[/\bCALL\s+tri\b[\s\S]*\bCALL\s+tri\b/i, '`tri` should call itself, with `CALL tri` inside it.'], [/\(\s*SP/, 'Reach `n` in the frame with `(SP)`.']],
            nudge: 'Push `n` before the call, and it’s still there, at `(SP)`, when the call comes back with its answer in A.',
            hint: 'The main part: `LOAD n`, `CALL tri`, `OUT` and `HALT`. Then `tri: CMPI 0` and `JUMPZ back`, `PUSH`, `SUBI 1`, `CALL tri`, `ADD (SP)`, `POP B`, and `back: RET`.',
            sol: CW4_CALL1 },
          { t: 'code', carry: true, q: 'Stage 2. Make it Fibonacci: `fib(n)` is `n` when `n` is below 2, and otherwise `fib(n - 1) + fib(n - 2)`. Two calls, so the frame keeps `n` and the first answer.',
            starter: CW4_CALL1 + '\n', alt: [{ n: 0 }, { n: 1 }, { n: 2 }, { n: 10 }],
            must: [[/\bCALL\s+fib\b[\s\S]*\bCALL\s+fib\b[\s\S]*\bCALL\s+fib\b/i, '`fib` should call itself twice, as well as being called once.'], [/\(\s*SP\s*\+\s*1\s*\)/, 'After the first call, push its answer, and reach `n` under it with `(SP+1)`.']],
            nudge: 'After the first call, push its answer. `n` is then one under the top, at `(SP+1)`. Two items in the frame means two `POP B`s at the end.',
            hint: '`fib: CMPI 2` and `JUMPC back`. Then `PUSH`, `SUBI 1`, `CALL fib`, and `PUSH` again. `LOAD (SP+1)`, `SUBI 2`, `CALL fib`, then `ADD (SP)`, `POP B`, `POP B`, and `back: RET`. Change `tri` to `fib` in the main part too.',
            sol: CW4_CALL2 },
          { t: 'code', carry: true, q: 'Stage 3. Print `fib` of every number from 0 up to `n`, counting in B. `fib` clears its frame into B, so it has to give B back as it found it: `PUSH B` as it starts, and `POP B` before it returns.',
            starter: CW4_CALL2 + '\n', cells: [], alt: [{ n: 0 }, { n: 1 }, { n: 5 }, { n: 8 }],
            must: [[/\bPUSH\s+B\b/i, 'Keep the caller’s B safe with `PUSH B` at the start of `fib`.']],
            nudge: 'The main part is a loop in B, from 0 up to `n`. Inside `fib`, `PUSH B` goes before the frame is built, so it comes off last, with one more `POP B`.',
            hint: 'Main: `LOADI 0`, `STORE B`, then `next: LOAD B`, `CALL fib`, `OUT`, `LOAD B`, `CMP n`, `JUMPZ done`, `INC B`, `JUMP next`, `done: HALT`. In `fib`, put `PUSH B` after `JUMPC back`, and a third `POP B` before `back: RET`.',
            sol: CW4_CALL3,
            why: 'Registers a function must give back unchanged are called callee-saved, and a calling convention lists them: on x86-64 Linux, `rbx` is one. At `-O2`, gcc turns a function like `tri` into a plain loop, with no calls at all.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'cw14', title: 'Real numbers and text',
    lessons: [
      {
        id: 'cw14l1', title: 'Floating point', blurb: 'Fractions in binary, and why 0.1 + 0.2 isn’t 0.3',
        steps: [
          { t: 'learn', h: 'Places below 1',
            md: 'In decimal, the places after the point are worth tenths, hundredths and so on. In binary, the places after the point are worth halves, quarters, eighths and sixteenths: each half the one before.\n\nSo 10.11 in binary is 2 + ½ + ¼, which is 2.75.' },
          { t: 'type', q: 'What is the binary 0.101 as a decimal number?', answers: ['0.625', '.625'],
            why: 'A half and an eighth: 0.5 + 0.125 = 0.625.' },
          { t: 'learn', h: 'Some fractions never end',
            md: 'A third in decimal is 0.333… for ever. Binary has the same trouble with other numbers, and one of them is a tenth: 0.1 in binary is 0.000110011001100… with 0011 repeating for ever.\n\nA computer has only so many bits, so it keeps the nearest number it can. Only fractions made of halves, quarters, eighths and the like, such as 0.5, 0.75 or 0.375, come out exactly.' },
          { t: 'choice', q: 'Which of these can a binary fraction hold exactly?',
            opts: ['0.375', '0.1', '0.2', '0.3'], a: 0,
            why: '0.375 is a quarter and an eighth: 0.011 in binary. The other three repeat for ever in binary, as a third does in decimal.' },
          { t: 'learn', h: 'Floating point', fig: 'cw-float',
            md: 'Scientists write very big and very small numbers as 6.02 × 10²³. Computers do the same in binary: a sign, a mantissa of 1-point-something, and an exponent that says how far the point floats. That’s floating point.\n\nThe word `float` reads eight lights as an 8-bit float: one sign bit, five of exponent and two of mantissa, a format called E5M2. The exponent is stored with 15 added, so 10000, which is 16, means 2¹. The mantissa leaves out the 1 in front, since it’s always there. These lights are +1.25 × 2¹ = 2.5.',
            code: 'float\nb7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 0\nb2 = 0\nb1 = 0\nb0 = 1' },
          { t: 'choice', q: 'An 8-bit float’s exponent bits are 10010. With 15 added on the way in, what power of 2 is it?',
            opts: ['2³, which is 8', '2¹⁸, which is 262,144', '2², which is 4', '2¹⁵, which is 32,768'], a: 0,
            why: '10010 is 18, and 18 − 15 = 3. Adding 15 lets the five bits stand for powers from 2⁻¹⁴ to 2¹⁵ without a sign of their own.' },
          { t: 'learn', h: 'Few bits, big gaps',
            md: 'Two bits of mantissa leave only four numbers between 1 and 2: 1, 1.25, 1.5 and 1.75. So most numbers fall between two floats, and are rounded to the nearer. The nearest to 0.1 is 0.09375, which is 1.5 × 2⁻⁴, and these lights show it.\n\nTiny floats like this are real. Arm, Intel and NVIDIA wrote down E5M2, and a cousin with three bits of mantissa, E4M3, for AI chips, which work through vast numbers of rough values.',
            code: 'float\nb7 = 0\nb6 = 0\nb5 = 1\nb4 = 0\nb3 = 1\nb2 = 1\nb1 = 1\nb0 = 0' },
          { t: 'learn', h: 'The floats real programs use',
            md: 'The usual sizes come from a standard called IEEE 754. A float has 32 bits, 8 of them exponent and 23 mantissa, and keeps about 7 decimal digits. A double has 64 bits, 11 and 52, and keeps 15 to 17. Python’s `float` and JavaScript’s numbers are doubles.\n\nBoth print `0.1 + 0.2` as `0.30000000000000004`. 0.1 and 0.2 were each rounded to the nearest double already, and their sum rounds to a different double from the one nearest 0.3.' },
          { t: 'choice', q: 'Why is `0.1 + 0.2 == 0.3` false in Python?',
            opts: ['0.1 and 0.2 can’t be held exactly, so the sum is a little off', 'Python adds decimals in the wrong order', 'The `==` sign only compares whole numbers', 'Python keeps every number as a 32-bit float'], a: 0,
            why: 'Each number is the nearest double to it, and the error shows in the sum. To compare floats, check that they’re close: Python has `math.isclose`. For money, count whole pennies, or use a decimal type such as Python’s `decimal`.' },
          { t: 'code', q: 'Make the eight lights show −6 as an 8-bit float.', setup: 'float\noutputs b7 b6 b5 b4 b3 b2 b1 b0', hideGoal: true,
            starter: CW_OFF8,
            hint: '6 is 1.5 × 2². The exponent is 2 + 15 = 17, which is 10001. 1.5 is the hidden 1 and a half, so the mantissa is 10. For minus, the sign bit is 1.',
            sol: 'b7 = 1\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 0\nb2 = 1\nb1 = 1\nb0 = 0',
            why: 'Sign, exponent and mantissa: 1 10001 10. Change only the sign bit, and it’s +6. Every IEEE 754 float, of any size, is built this way.' }
        ]
      },
      {
        id: 'cw14l2', title: 'UTF-8', blurb: 'Every character, in one to four bytes',
        steps: [
          { t: 'learn', h: 'A number for every character',
            md: 'Unicode gives every character a number, called its code point, written with U+ and hex. A is U+0041, which is 65, just as in ASCII. é is U+00E9, which is 233, € is U+20AC, and 😀 is U+1F600.\n\nThere are well over 150,000 of them, so most don’t fit in a byte. UTF-8 is the way of storing them that almost every web page uses today.' },
          { t: 'learn', h: 'UTF-8’s patterns', fig: 'cw-utf8',
            md: 'Below 128, a character is one byte, exactly as in ASCII. Above that, it takes two to four bytes. The first byte starts 110 for two, 1110 for three and 11110 for four, and every byte after it starts 10. The code point’s bits fill the gaps.\n\nA string in `DATA` is stored this way. é is 233, which is 11101001: the bytes are 110 00011 and 10 101001, which are 195 and 169.',
            code: 'listing\nHALT\nmsg: DATA "café", 0' },
          { t: 'choice', q: '€ is U+20AC, which is 8,364. How many bytes does it take in UTF-8?',
            opts: ['3', '2', '1', '4'], a: 0,
            why: 'Two bytes hold up to U+07FF, which is 2,047, and three hold up to U+FFFF. 8,364 needs three: 226, 130 and 172.' },
          { t: 'learn', h: 'The screen reads UTF-8',
            md: 'From now on the workbench’s screen reads its bytes as UTF-8, as a terminal does. Each byte is stored on its own, and the screen waits for all of a character’s bytes before it shows it.\n\nThis shows a string byte by byte, the same walk as in Level 3.',
            code: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nSTORE screen\nINC B\nJUMP loop\ndone: HALT\nmsg: DATA "Grüße, café", 0' },
          { t: 'type', q: 'ï is U+00EF. How many bytes does `DATA "naïve"` put in memory?', answers: ['6', 'six'],
            why: 'n, a, v and e are one byte each, and ï, above 127, takes two.' },
          { t: 'learn', h: 'Where a character starts',
            md: 'Every byte after the first in a character starts with the bits 10, and no first byte does. So a program can always find where characters start, and count them, by skipping the bytes that start 10.\n\n`ANDI 0b11000000` keeps only a byte’s top two bits, and `CMPI 0b10000000` then sets Z if they were 10.' },
          { t: 'learn', h: 'Cut in the middle',
            md: 'Cut a string between the bytes of one character, and what’s left can’t be read. Here a string ends after the first byte of é. The screen shows the replacement character, \uFFFD, in its place.\n\nSo a program that shortens text to fit a space has to cut between characters, not just after any byte.',
            code: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nSTORE screen\nINC B\nJUMP loop\ndone: HALT\nmsg: DATA "caf", 195, 0' },
          { t: 'learn', h: 'The wrong encoding',
            md: 'Before UTF-8, many countries and systems had their own one-byte table for the characters above 127. Windows used one called Windows-1252, where 195 is Ã and 169 is ©.\n\nSo when UTF-8 is read with the wrong table, café comes out as cafÃ©: each byte turned into a character of its own. Garbled text like this is called mojibake, from the Japanese.' },
          { t: 'choice', q: 'A web page shows “cafÃ©” where it should say “café”. What went wrong?',
            opts: ['Its UTF-8 bytes were read with an older one-byte table', 'The é was stored as two separate characters', 'The font has no é in it, so it drew Ã© instead', 'The page was saved in ASCII, which has no é'], a: 0,
            why: 'The bytes were right: 195 and 169 are é in UTF-8. Whatever read them took each byte as a character of its own. Saying `charset=utf-8` in the page fixes it.' },
          { t: 'code', q: 'Print how many characters the UTF-8 string `msg` has, up to its 0: characters, not bytes.',
            starter: 'HALT\ncount: DATA 0\nmsg: DATA "Grüße", 0', cells: [], alt: [{ msg: 'café' }, { msg: '' }, { msg: '€10' }, { msg: 'abc' }, { msg: '😀!' }],
            must: [[/\(\s*B\s*\)/, 'Walk the string with B, and `LOAD (B)`.']],
            hint: 'Walk to the 0 with B. For each byte, `ANDI 0b11000000` and `CMPI 0b10000000`: if Z is set, it’s part of a character already counted, so `JUMPZ` past the `LOAD count`, `ADDI 1` and `STORE count`.',
            sol: 'LOADI msg\nSTORE B\nloop: LOAD (B)\nJUMPZ done\nANDI 0b11000000\nCMPI 0b10000000\nJUMPZ next\nLOAD count\nADDI 1\nSTORE count\nnext: INC B\nJUMP loop\ndone: LOAD count\nOUT\nHALT\ncount: DATA 0\nmsg: DATA "Grüße", 0',
            why: '“Grüße” is 5 characters in 7 bytes. Languages disagree on which they mean by a string’s length: Python’s `len` counts code points, and JavaScript’s `length` counts 16-bit units, so 😀 has a length of 2 there.' }
        ]
      },
      {
        id: 'cw14l3', title: 'Build: UTF-8 by hand', blurb: 'Three stages: two bytes, one or two, then a whole string', build: true,
        steps: [
          { t: 'learn', h: 'An encoder',
            md: 'An encoder turns code points into UTF-8 bytes. For code points from 128 to 2,047, the 11 bits are split: the top 5 go after 110 in the first byte, and the low 6 after 10 in the second.\n\nA code point up to 255 fits in one byte, so its top bits are just the top two: `SHR 6` brings them down, and `ORI 0b11000000` puts 110 in front. `ANDI 0b00111111` keeps the low six, and `ORI 0b10000000` puts 10 in front. This build has three stages, and your program carries over.' },
          { t: 'code', q: 'Stage 1. Show on the screen the character whose code point is in `cp`, from 128 to 255, as its two UTF-8 bytes.',
            starter: 'HALT\ncp: DATA 233', alt: [{ cp: 252 }, { cp: 163 }, { cp: 191 }, { cp: 247 }],
            must: [[/\bSHR\b/i, 'Bring the top two bits down with `SHR 6`.'], [/\bscreen\b/, 'Show each byte by storing it to `screen`.']],
            nudge: 'Two bytes, so two stores to `screen`: the first from the top two bits, and the second from the low six.',
            hint: '`LOAD cp`, `SHR 6`, `ORI 0b11000000` and `STORE screen`. Then `LOAD cp`, `ANDI 0b00111111`, `ORI 0b10000000` and `STORE screen`, then `HALT`.',
            sol: CW4_U1 },
          { t: 'code', carry: true, q: 'Stage 2. Now `cp` can be anything from 0 to 255. Below 128, show it as one byte, as in ASCII.',
            starter: CW4_U1 + '\n', alt: [{ cp: 65 }, { cp: 252 }, { cp: 128 }, { cp: 127 }, { cp: 255 }, { cp: 32 }],
            nudge: 'Compare with 128 first. Below it, jump straight to a `STORE screen` that the two-byte part shares as its last line.',
            hint: 'After `LOAD cp`, add `CMPI 128` and `JUMPC one`. Label the last `STORE screen` as `one:`. A still holds `cp` when the jump is taken.',
            sol: CW4_U2 },
          { t: 'code', carry: true, q: 'Stage 3. Show a whole string. `text` is a row of code points ending in 0: show each one in UTF-8. Add the line `text: DATA 99, 97, 102, 233, 33, 0`, which is café!.',
            starter: CW4_U2 + '\n', alt: [{ text: [71, 114, 252, 223, 101, 0] }, { text: [163, 53, 0] }, { text: [0] }, { text: [65, 0] }],
            must: [[/\(\s*B\s*\)/, 'Walk `text` with B, and `LOAD (B)`.']],
            nudge: 'It’s a walk to the 0, with stage 2 inside it. Where stage 2 loaded `cp`, load the code point that B points at.',
            hint: 'Start with `LOADI text` and `STORE B`, then `loop: LOAD (B)` and `JUMPZ done`. Use `LOAD (B)` where stage 2 had `LOAD cp`. After `one: STORE screen`, add `INC B` and `JUMP loop`, and make the `HALT` `done: HALT`.',
            sol: CW4_U3,
            why: 'That’s the heart of every UTF-8 encoder. Three-byte and four-byte characters work the same way, with 1110 or 11110 in front of the first byte and more groups of six bits after it.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'cw15', title: 'The operating system',
    lessons: [
      {
        id: 'cw15l1', title: 'The kernel and system calls', blurb: 'Asking for what a program can’t do itself',
        steps: [
          { t: 'learn', h: 'What an operating system is for',
            md: 'Windows, macOS, Linux, Android and iOS are operating systems. They share the CPU between many programs, give each one memory of its own, and look after the devices, the files and the network, so that programs don’t fight over them.\n\nThe heart of one is the kernel. Every program on the workbench so far has had the machine to itself: it wrote to the screen directly, and stopped the whole CPU with `HALT`.' },
          { t: 'choice', q: 'What is an operating system’s kernel?',
            opts: ['The part that owns the devices and shares out the machine', 'The first program the user opens after starting up', 'A chip on the motherboard that starts the computer', 'The folder where every program is installed'], a: 0,
            why: 'The kernel runs underneath everything else. Programs ask it for what they need, and it decides who gets the CPU, the memory and the devices.' },
          { t: 'learn', h: 'User mode', oops: true,
            md: 'A CPU runs in two modes. The kernel runs in kernel mode, where it can do anything. Every other program runs in user mode, where the devices are out of reach and some instructions are refused. x86 chips call the two ring 0 and ring 3.\n\nThe line `user` runs a program in user mode on the workbench. This one tries to write to the screen itself, and is stopped.',
            code: 'user\nLOADI "A"\nSTORE screen\nLOADI 0\nSYS 60' },
          { t: 'learn', h: 'A system call',
            md: 'A user program asks the kernel for what it needs with a system call: a special instruction, `syscall` on x86-64 and `svc` on Arm, jumps into the kernel, which does the job and comes back.\n\nOn the workbench it’s `SYS`, with the call’s number. `SYS 1` is write: it shows the bytes starting at the address in B, as many as A says, and leaves that count in A.',
            code: 'LOADI msg\nSTORE B\nLOADI 6\nSYS 1\nHALT\nmsg: DATA "Hello!"' },
          { t: 'learn', h: 'Exit, with a status',
            md: '`HALT` stops the whole CPU, so it’s refused in user mode too. A program ends by asking: `SYS 60` is exit, and the number in A is its exit status, 0 when all went well and anything else when it didn’t.\n\nThe shell keeps it: on Linux and macOS, `echo $?` shows the last one. This is the program from before, done properly.',
            code: 'user\nLOADI msg\nSTORE B\nLOADI 6\nSYS 1\nLOADI 0\nSYS 60\nmsg: DATA "Hello!"' },
          { t: 'choice', q: 'A program running in user mode wants to show some text. What does it do?',
            opts: ['Asks the kernel to write it, with a system call', 'Stores each byte straight to the screen', 'Switches the CPU into kernel mode itself', 'Stops the CPU with `HALT` so the kernel can'], a: 0,
            why: 'Only the kernel reaches the devices. If a user program could switch modes itself, user mode wouldn’t protect anything.' },
          { t: 'learn', h: 'The real numbers',
            md: '0 for read, 1 for write and 60 for exit are Linux’s own numbers on x86-64. On 64-bit Arm, Linux numbers them 63, 64 and 93. A real write also says where to write: a file descriptor, where 1 means the screen, or standard output.\n\nC’s `printf` and Python’s `print` both end in a write. On Linux, `strace` lists every system call a program makes: `strace echo hi` shows `write(1, "hi\\n", 3) = 3`.' },
          { t: 'learn', h: 'Reading',
            md: '`SYS 0` is read. It takes up to A keys from what was typed into memory, from the address in B, and leaves in A how many it took: 0 when nothing is left.\n\nIt also sets Z and N by that count, so a `JUMPZ` can follow. On a real CPU, a test would come first. This reads a name and writes it back.',
            code: 'typed "Ada"\nLOADI buf\nSTORE B\nLOADI 8\nSYS 0\nSYS 1\nHALT\nbuf: DATA 0, 0, 0, 0, 0, 0, 0, 0' },
          { t: 'spot', q: 'This user program should show `OK` and end well. Which line is wrong?',
            code: 'user\nLOADI msg\nSTORE B\nLOADI 2\nSYS 1\nLOADI 0\nHALT\nmsg: DATA "OK"', a: 7,
            why: 'A user program can’t run `HALT`. With the 0 in A for its status, it should end with `SYS 60`.' },
          { t: 'code', q: 'As a user program, write the `n` bytes of `msg` to the screen, then exit with status 0.', setup: 'user',
            starter: 'LOADI 0\nSYS 60\nn: DATA 13\nmsg: DATA "Hello, kernel"', alt: [{ n: 2, msg: 'Hi' }, { n: 7, msg: 'Grüße' }, { n: 0 }],
            must: [[/\bSYS\s+1\b/i, 'Write with the system call `SYS 1`.']],
            hint: '`LOADI msg` and `STORE B` for where, `LOAD n` for how many, then `SYS 1`. End with `LOADI 0` and `SYS 60`.',
            sol: 'LOADI msg\nSTORE B\nLOAD n\nSYS 1\nLOADI 0\nSYS 60\nn: DATA 13\nmsg: DATA "Hello, kernel"' }
        ]
      },
      {
        id: 'cw15l2', title: 'Processes and virtual memory', blurb: 'Many programs, one CPU, one memory',
        steps: [
          { t: 'learn', h: 'Processes',
            md: 'A program that’s running is a process: its instructions, its memory, its registers and the files it has open. A computer runs hundreds at once. Task Manager on Windows, Activity Monitor on a Mac, and `ps` or `top` on Linux list them.\n\nThe same program can run as several processes, each with memory of its own.' },
          { t: 'learn', h: 'Taking turns',
            md: 'One core runs one process at a time. A timer interrupts it many times a second, as in Level 3. The kernel saves the registers of the process that was running, PC included, picks another to run, puts back that one’s registers, and returns into it. That’s a context switch, and the part of the kernel that picks is the scheduler.\n\nEach turn lasts only milliseconds, so every process seems to run all the time.' },
          { t: 'order', q: 'Put a context switch in order.',
            lines: ['The timer interrupts the running process', 'The kernel saves its registers', 'The scheduler picks the next process', 'The kernel puts back that one’s registers', 'It carries on where it left off'],
            why: 'The registers, PC included, are all a process needs to carry on. Saved and put back, they let it continue as if nothing had happened.' },
          { t: 'learn', h: 'Virtual memory', fig: 'cw-pages',
            md: 'Every process sees memory of its own, starting from the same addresses, as if it had the machine to itself. Those addresses are virtual. A part of the CPU called the memory management unit turns each one into a physical address, through a page table that the kernel keeps for each process.\n\nMemory is handled in pages, 4 KiB each on most PCs, and the table says where each of a process’s pages really is.' },
          { t: 'learn', h: 'Page and offset',
            md: 'An address splits in two: the page number, and the offset, which is how far into the page. With 4 KiB pages, the low 12 bits are the offset. Only the page number is looked up in the table: the offset stays as it is.\n\nOn the workbench’s 256 bytes, take pages of 16 bytes. Then the top four bits are the page and the low four the offset. `SHR 4` gives the page, and `ANDI 0b1111` the offset. `0x2B` is page 2, offset 11.',
            code: 'LOAD v\nSHR 4\nOUT\nLOAD v\nANDI 0b1111\nOUT\nHALT\nv: DATA 0x2B' },
          { t: 'type', q: 'With 16-byte pages, which page is the address `0x5C` in?', answers: ['5', 'five', '0x5'],
            why: 'The top hex digit is the top four bits: page 5. The low digit, C, is the offset, 12.' },
          { t: 'learn', h: 'Pages that aren’t there',
            md: 'A page table entry can say that a page isn’t in memory. Touching it stops the CPU with a page fault, and the kernel takes over. If the page was put out to disk to make room, the kernel reads it back and carries on, and the program never knows. If the address was never the program’s, Linux ends it with a segmentation fault.\n\nThat’s also how processes are kept apart: nothing in one process’s table leads to another’s memory.' },
          { t: 'choice', q: 'Why can’t one process read another process’s memory?',
            opts: ['None of its page table entries lead there', 'Its memory is in a different chip', 'Every process uses its own addresses from 0', 'The other process locks its memory each time'], a: 0,
            why: 'Two processes can use the same virtual address, and their tables send it to different places. The kernel never puts the other’s pages in the table.' },
          { t: 'code', q: 'Translate an address. `table` is a page table: item i is the physical page that virtual page i is in. Print the physical address of `v`: that page times 16, plus the offset.',
            starter: 'HALT\nv: DATA 0x2B\ntable: DATA 7, 3, 12, 5', cells: [], alt: [{ v: 5 }, { v: 0x3F }, { v: 0x10, table: [1, 9, 2, 4] }, { v: 0x20, table: [0, 0, 15, 0] }],
            must: [[/\(\s*B\s*\)/, 'Look the page up in `table` through B, with `LOAD (B)`.']],
            hint: '`LOAD v`, `SHR 4` and `ADDI table`: that’s where the entry is, so `STORE B` and `LOAD (B)`. `SHL 4` makes it the page’s first address. Keep it in B, then `LOAD v`, `ANDI 0b1111`, `ADD B` and `OUT`.',
            sol: 'LOAD v\nSHR 4\nADDI table\nSTORE B\nLOAD (B)\nSHL 4\nSTORE B\nLOAD v\nANDI 0b1111\nADD B\nOUT\nHALT\nv: DATA 0x2B\ntable: DATA 7, 3, 12, 5',
            why: 'The memory management unit does this for every address a program uses, in hardware, with a small cache of recent answers, the TLB, so that it rarely has to read the table at all.' }
        ]
      },
      {
        id: 'cw15l3', title: 'Build: a program for an operating system', blurb: 'Three stages: write, read, then an exit status', build: true,
        steps: [
          { t: 'learn', h: 'A real program’s shape',
            md: 'Programs on a real system have the same shape, whatever they do. They read what they need with system calls, write what they made, and exit with a status that says how it went.\n\nThis build is one of those: it greets whoever is typing. It runs in user mode from start to end, so every key and every byte on the screen goes through the kernel. Your program carries over from stage to stage.' },
          { t: 'code', q: 'Stage 1. Write the 7 bytes of `hi` to the screen, then exit with status 0.', setup: 'user\ntyped "Ada"',
            starter: 'LOADI 0\nSYS 60\n' + CW4_HI, alt: [{ typed: 'Grace' }],
            must: [[/\bSYS\s+1\b/i, 'Write with `SYS 1`.']],
            nudge: 'A write needs to know where, in B, and how many, in A.',
            hint: '`LOADI hi` and `STORE B`, then `LOADI 7` and `SYS 1`. Then `LOADI 0` and `SYS 60`.',
            sol: CW4_OS1 },
          { t: 'code', carry: true, q: 'Stage 2. Then read up to 10 keys into `name`, and write what was read after the greeting.', setup: 'user\ntyped "Ada"',
            starter: CW4_OS1 + '\n', alt: [{ typed: 'Grace' }, { typed: 'Linus T' }, { typed: '' }],
            must: [[/\bSYS\s+0\b/i, 'Read with `SYS 0`.']],
            nudge: 'After a read, A holds how many keys it took, and B still points at `name`: just what a write needs.',
            hint: 'Before the exit, add `LOADI name` and `STORE B`, `LOADI 10` and `SYS 0`, then `SYS 1`.',
            sol: CW4_OS2 },
          { t: 'code', carry: true, q: 'Stage 3. If nothing was typed, exit with status 1, which tells whoever ran it that it failed. Otherwise write the name and exit with 0, as before.', setup: 'user\ntyped "Ada"',
            starter: CW4_OS2 + '\n', alt: [{ typed: '' }, { typed: 'Grace' }, { typed: 'x' }],
            nudge: 'The read sets Z when it took nothing, so a `JUMPZ` straight after it can go to a second exit.',
            hint: 'After `SYS 0`, put `JUMPZ none`. After the first `SYS 60`, add `none: LOADI 1` and `SYS 60`.',
            sol: CW4_OS3,
            why: 'Shells act on the status. On Linux and macOS, `make && ./app` runs the second command only if the first exits with 0, and scripts check `$?` the same way.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'cw16', title: 'Storage',
    lessons: [
      {
        id: 'cw16l1', title: 'Disks and SSDs', blurb: 'Where things are kept when the power is off',
        steps: [
          { t: 'learn', h: 'Memory forgets',
            md: 'Memory loses everything when the power goes off. Storage keeps it: a hard disk or an SSD. Storage is far bigger and cheaper for each gigabyte, and far slower.\n\nIn the PC hardware course, memory was the desk and storage the filing cabinet. This lesson opens the cabinet.' },
          { t: 'learn', h: 'Hard disks',
            md: 'A hard disk keeps data as magnetic patches on spinning platters, read and written by heads on an arm. Most spin at 5,400 or 7,200 turns a minute.\n\nTo reach a new spot, the arm has to swing across, and then wait for the platter to bring the spot round. That takes several milliseconds, which is an age to a CPU. Reading on from there, along the track, is much quicker.' },
          { t: 'learn', h: 'SSDs',
            md: 'An SSD keeps data in flash memory chips, with no moving parts, so it reaches any spot in tens of microseconds, about a hundred times sooner than a hard disk.\n\nFlash has odd rules. It’s written a page of a few KiB at a time, but can only be wiped in much bigger blocks, and each cell wears out after a limited number of writes, often between one and a few thousand. A controller inside the SSD spreads the writes about, and the operating system tells it which blocks are free with a command called TRIM.' },
          { t: 'choice', q: 'Why does a hard disk take so long to reach a spot it wasn’t reading?',
            opts: ['The arm must swing over, and the platter turn round to it', 'Its flash cells must be wiped before they can be read', 'It has to copy the data into memory one bit at a time', 'Its controller must spread the reads about to save wear'], a: 0,
            why: 'Moving parts are slow next to electronics. An SSD has none, which is why it’s so much quicker at jumping about.' },
          { t: 'learn', h: 'Blocks',
            md: 'Disks are read and written in pieces of a fixed size, never a byte at a time: sectors of 512 bytes, or 4,096 on newer disks. File systems use blocks of their own, usually 4 KiB.\n\nA file takes whole blocks, so a file of 3 bytes still uses 4 KiB. That’s why Windows shows a file’s Size on disk beside its Size. Here a file of 40 bytes, in blocks of 16, takes 3, worked out by adding 15 before dividing, to round up.',
            code: '# blocks = (size + 15) / 16\nLOAD size\nADDI 15\nSHR 4\nOUT\nHALT\nsize: DATA 40' },
          { t: 'type', q: 'A file system uses blocks of 4 KiB, which is 4,096 bytes. How many blocks does a file of 10,000 bytes take?', answers: ['3', 'three'],
            why: 'Two blocks hold 8,192 bytes, which isn’t enough, so it takes a third, part used.' },
          { t: 'learn', h: 'How long things take',
            md: 'Roughly: a register answers in under a nanosecond, memory in about 100 nanoseconds, an SSD in tens of microseconds, and a hard disk in about 10 milliseconds.\n\nScale it up so that a trip to memory takes one second. Then an SSD takes several minutes, and a hard disk more than a day. That’s why operating systems keep copies of recently used blocks in memory.' },
          { t: 'choice', q: 'Which order is fastest first?',
            opts: ['Registers, memory, SSD, hard disk', 'Memory, registers, hard disk, SSD', 'Registers, SSD, memory, hard disk', 'SSD, memory, registers, hard disk'], a: 0,
            why: 'Each step down is bigger, cheaper and much slower. Registers are inside the CPU, and a hard disk has to move.' },
          { t: 'code', q: 'Blocks are 16 bytes. Print how many blocks a file of `size` bytes takes. `size` can be anything up to 255.',
            starter: 'HALT\nsize: DATA 40', cells: [], alt: [{ size: 0 }, { size: 16 }, { size: 17 }, { size: 240 }, { size: 255 }],
            hint: 'Adding 15 to 255 doesn’t fit in a byte. Instead, `SHR 4` gives the whole blocks: keep that in B. Then `LOAD size` and `ANDI 0b1111`: if anything is left over, `INC B` for one more block. Print B.',
            sol: 'LOAD size\nSHR 4\nSTORE B\nLOAD size\nANDI 0b1111\nJUMPZ done\nINC B\ndone: LOAD B\nOUT\nHALT\nsize: DATA 40',
            why: 'Rounding up by adding first is the usual trick, and it’s right until the sum is too big for its register. Real file systems use numbers of 64 bits, so their sizes are nowhere near the edge.' }
        ]
      },
      {
        id: 'cw16l2', title: 'What a file system keeps', blurb: 'Names, blocks, and the space that’s free',
        steps: [
          { t: 'learn', h: 'A file system',
            md: 'To the disk, there are only numbered blocks. A file system is the plan for using them: which blocks belong to which file, what each file is called and in which folder, how big it is, when it was changed, and who may read it.\n\nWindows uses NTFS, Macs and iPhones use APFS, Linux usually ext4, and memory cards FAT32 or exFAT.' },
          { t: 'learn', h: 'Names and records',
            md: 'A folder is itself kept on the disk, as a list of names, each with where to find that file’s record. On Linux the record is called an inode: it holds the file’s size, owner, permissions and times, and which blocks it uses, but not its name.\n\n`ls -i` shows each file’s inode number, and `stat` shows what the inode holds. Because the name isn’t in the inode, one file can have two names, called hard links.' },
          { t: 'choice', q: 'On Linux, what does a folder hold?',
            opts: ['Names, each with the number of a file’s inode', 'The files themselves, one after another', 'Every file’s size, owner and times', 'The list of blocks that are still free'], a: 0,
            why: 'The details are in the inode, and the folder only links a name to it. That’s why renaming a big file is instant: only the folder changes.' },
          { t: 'learn', h: 'Following a chain', fig: 'cw-fat',
            md: 'FAT, the file system of MS-DOS that lives on in FAT32 and exFAT, keeps a table with one entry for each block, which FAT calls a cluster: the number of the next block in the same file. A file’s folder entry gives its first block, and the table leads from each block to the next. FAT32 marks the end of a chain with a number near the top of its range. Here it’s 255.\n\nThis follows a file’s chain from block 2, printing each block’s number.',
            code: 'LOAD start\nloop: OUT\nADDI fat\nSTORE B\nLOAD (B)\nCMPI 255\nJUMPNZ loop\nHALT\nstart: DATA 2\nfat: DATA 0, 255, 5, 0, 0, 1' },
          { t: 'learn', h: 'Free space, and deleting',
            md: 'A file system also keeps which blocks are free. ext4 and NTFS use a bitmap, one bit for each block. FAT puts 0 in the table.\n\nDeleting a file mostly takes its name away and marks its blocks free. The bytes stay where they were until something new is written over them, which is why deleted files can sometimes be got back, and why a disk that’s given away should be wiped properly first.' },
          { t: 'learn', h: 'A journal',
            md: 'Saving a file can change several blocks: the data, the record, the bitmap. If the power goes halfway, the plan could be left half changed.\n\nSo ext4 and NTFS first write what they’re about to do in a journal, a small area of the disk kept for it. After a crash, the journal says what was going on, and the change is either finished or undone.' },
          { t: 'choice', q: 'Why can a deleted file sometimes be got back?',
            opts: ['Its blocks were marked free, but not cleared', 'Deleting only moves it to a hidden folder', 'The journal keeps a copy of every file', 'The disk keeps two copies of each block'], a: 0,
            why: 'Until new data lands on those blocks, the old bytes are still there. A recovery tool goes looking for them.' },
          { t: 'code', q: '`map` is a free-space bitmap for 8 blocks: a 1 bit is a block in use, and a 0 bit a free one. Print how many are free.',
            starter: 'HALT\nmap: DATA 0b10110010\nfree: DATA 0', cells: [], alt: [{ map: 0 }, { map: 255 }, { map: 1 }, { map: 0b10000000 }, { map: 0b01010101 }],
            must: [[/\bSHR\b/i, 'Shift the bits out one at a time with `SHR 1`, and look at C.']],
            hint: 'Count 8 bits in B. Each time round, `SHR 1` puts the bit that fell out in C: `JUMPC` past the counting if it’s 1. To count without losing A, `PUSH`, `LOAD free`, `ADDI 1`, `STORE free`, `POP`. Then `DEC B` and `JUMPNZ` back.',
            sol: 'LOADI 8\nSTORE B\nLOAD map\nloop: SHR 1\nJUMPC used\nPUSH\nLOAD free\nADDI 1\nSTORE free\nPOP\nused: DEC B\nJUMPNZ loop\nLOAD free\nOUT\nHALT\nmap: DATA 0b10110010\nfree: DATA 0',
            why: 'Real file systems count much faster: CPUs have an instruction that counts the 1 bits in a register at once, `popcnt` on x86.' }
        ]
      },
      {
        id: 'cw16l3', title: 'Build: reading a file', blurb: 'Three stages: one block, the chain, then just the file’s size', build: true,
        steps: [
          { t: 'learn', h: 'A disk in memory',
            md: 'This build reads a file from a tiny disk, the way an operating system does when a program asks for a file. `disk` is 8 blocks of 4 bytes, with dots in the blocks no file uses. `fat` says which block comes next, with 255 at the end. The file starts at block `start`, and is `size` bytes long.\n\nBlock b starts at `disk` + 4 × b, and `SHL 2` multiplies by 4. Your program carries over from stage to stage.' },
          { t: 'code', q: 'Stage 1. Write a subroutine `block` that shows on the screen the 4 bytes of the block whose number is in A. Use it to show block `start`.',
            starter: 'HALT\n' + CW4_DISK, cells: [], alt: [{ start: 2 }, { start: 7 }, { start: 0 }],
            must: [[/\bCALL\s+block\b/i, 'Show the block by calling your subroutine, `CALL block`.'], [/\bRET\b/i, 'End the subroutine with `RET`.']],
            nudge: 'Work out the block’s address and put it in B. Then it’s a walk of 4 bytes, counted in A, with A pushed while it’s used for each byte.',
            hint: '`block: SHL 2`, `ADDI disk` and `STORE B`. `LOADI 4`, then `show: PUSH`, `LOAD (B)`, `STORE screen`, `INC B`, `POP`, `SUBI 1`, `JUMPNZ show`, and `RET`. The main part: `LOAD start`, `CALL block` and `HALT`.',
            sol: CW4_F1 },
          { t: 'code', carry: true, q: 'Stage 2. Show the whole file: after each block, look up the next one in `fat`, until the 255 that ends the chain.',
            starter: CW4_F1 + '\n', cells: [], alt: [{ start: 2 }, { fat: [0, 0, 255, 0, 0, 7, 0, 2] }, { start: 7 }],
            nudge: '`block` changes A and B, so push the block’s number before the call, and pop it after. Its entry in `fat` is at `fat` + the number.',
            hint: 'Main part: `LOAD start`, then `next: PUSH`, `CALL block`, `POP`, `ADDI fat`, `STORE B`, `LOAD (B)`, `CMPI 255`, `JUMPNZ next`, and `HALT`.',
            sol: CW4_F2 },
          { t: 'code', carry: true, q: 'Stage 3. The file is `size` bytes long, so its last block may be only partly used. Show exactly `size` bytes of it.',
            starter: CW4_F2 + '\n', cells: [], alt: [{ size: 10 }, { size: 4 }, { size: 0 }, { size: 5, start: 2 }],
            nudge: 'Count `size` down as each byte is shown, and have `block` stop early when it reaches 0. Its count is on the stack at that point, so pop it before `RET`.',
            hint: 'In `block`, after `show: PUSH`: `LOAD size`, `JUMPZ stop`, `SUBI 1` and `STORE size`. At the end, add `stop: POP` and `RET`.',
            sol: CW4_F3,
            why: 'That completes Level 4. A compiler’s jumps and frames, floats and UTF-8, the kernel and its system calls, virtual memory, and a file found block by block: that’s the road from a line of code to the machine, and back out to the disk. FAT32 and exFAT follow their chains the same way, with numbers of 32 bits, while ext4 and NTFS keep a list of runs of blocks in a file’s record instead.' }
        ]
      }
    ]
  }
);
