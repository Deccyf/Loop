// Tests that the Python engine (src/core/02-python.js) prints what Python 3.13 prints, with no browser:  node t_py.js
// Each program below was run once in CPython 3.13, and its output is the expected answer: seeded random numbers (Python's own generator and
// functions), round() to some places, shifting right, and the words of the errors that the Python and AI courses explain.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c);
const CASES = [
  ["seed and random", "import random\nrandom.seed(3)\nprint(random.random(), random.random())\nrandom.seed(0)\nprint(random.random())", "0.23796462709189137 0.5442292252959519\n0.8444218515250481"],
  ["a big seed and a negative one", "import random\nrandom.seed(10 ** 30)\nprint(random.random())\nrandom.seed(-5)\na = random.random()\nrandom.seed(5)\nprint(a == random.random())", "0.9341508484568806\nTrue"],
  ["randint and randrange", "import random\nrandom.seed(1)\nprint([random.randint(1, 6) for i in range(12)])\nprint(random.randrange(100), random.randrange(0, 100, 7), random.randrange(10, 0, -3))", "[2, 5, 1, 3, 1, 4, 4, 4, 6, 4, 2, 1]\n62 0 1"],
  ["choice, shuffle and sample", "import random\nrandom.seed(42)\nxs = list(range(10))\nprint(random.choice([\"cat\", \"mat\", \"sat\"]), random.choice(\"hello\"))\nrandom.shuffle(xs)\nprint(xs)\nprint(random.sample(range(100), 5), random.sample(range(1000), 8))\nprint(random.sample([\"a\", \"b\", \"c\", \"d\"], k=4, counts=None))", "sat h\n[7, 5, 2, 8, 9, 6, 1, 3, 4, 0]\n[4, 3, 11, 27, 29] [517, 616, 27, 574, 203, 733, 665, 718]\n['d', 'a', 'b', 'c']"],
  ["uniform, choices and weights", "import random\nrandom.seed(7)\nprint(random.uniform(2, 5))\nprint(random.choices([\"a\", \"b\", \"c\"], k=5))\nprint(random.choices([\"a\", \"b\", \"c\"], [5, 1, 1], k=6))\nprint(random.choices(\"xyz\", cum_weights=[1, 2, 10], k=4))", "2.971498294499487\n['a', 'b', 'a', 'b', 'b']\n['a', 'a', 'a', 'a', 'a', 'a']\n['z', 'z', 'y', 'z']"],
  ["gauss and other shapes", "import random\nrandom.seed(9)\nprint(round(random.gauss(0, 1), 9), round(random.gauss(0, 1), 9))\nprint(round(random.normalvariate(5, 2), 9), round(random.expovariate(2), 9), round(random.triangular(0, 10, 3), 9))\nprint(round(random.betavariate(2, 3), 9), round(random.gammavariate(0.5, 1), 9), round(random.paretovariate(3), 9))", "-0.940756884 0.22268634\n5.485731084 0.02087776 3.406925778\n0.415723837 0.079406788 1.265231171"],
  ["getrandbits and instances", "import random\nrandom.seed(11)\nprint(random.getrandbits(5), random.getrandbits(32), random.getrandbits(70))\nr = random.Random(5)\nprint(r.random(), random.Random(5).randint(1, 100))", "14 3718334796 1104164232856498683431\n0.6229016948897019 80"],
  ["a decimal seed, and text", "import random\nrandom.seed(3.0)\na = random.random()\nrandom.seed(3)\nprint(a == random.random())\nrandom.seed(2.5)\nprint(random.random())\nrandom.seed(\"hello\")\nprint(random.random())\nrandom.seed(\"caf\\u00e9 \\U0001F600\" * 30)\nprint(random.random())", "True\n0.41877545666909954\n0.3537754404730722\n0.5186457678465799"],
  ["state saved and put back", "import random\nrandom.seed(4)\ns = random.getstate()\na = [random.random() for i in range(700)]\nrandom.setstate(s)\nprint(a == [random.random() for i in range(700)], round(a[-1], 12))", "True 0.524748298246"],
  ["a long run", "import random\nrandom.seed(123)\nt = 0\nfor i in range(3000):\n    t += random.randint(1, 6)\nprint(t)", "10498"],
  ["round to places", "print(round(1.7850000000000001, 2), round(2.675, 2), round(0.125, 2), round(0.375, 2), round(-2.675, 2))\nprint(round(1234.5678, -2), round(-0.001, 2), round(0.5), round(1.5), round(2.5), round(-0.5))\nprint(round(5e-324, 400), round(1e300, -300), round(0.1 + 0.2, 1), round(1.005, 2), round(7.0, 3))", "1.79 2.67 0.12 0.38 -2.67\n1200.0 -0.0 0 2 2 0\n5e-324 1e+300 0.3 1.0 7.0"],
  ["round, mixed", "w = 0.0\nfor i in range(40):\n    w = w * 0.9 + 0.137\n    print(round(w, 2), end=\" \")\nprint()", "0.14 0.26 0.37 0.47 0.56 0.64 0.71 0.78 0.84 0.89 0.94 0.98 1.02 1.06 1.09 1.12 1.14 1.16 1.18 1.2 1.22 1.24 1.25 1.26 1.27 1.28 1.29 1.3 1.31 1.31 1.32 1.32 1.33 1.33 1.34 1.34 1.34 1.35 1.35 1.35 "],
  ["shifting right", "print(5 >> 1, -5 >> 1, (2 ** 40) >> 3, -(2 ** 40) >> 3, (2 ** 70) >> 65, 3 >> 32, -3 >> 32, 7 >> 100)\nx = 2 ** 40\nx >>= 8\nprint(x, 1 << 60)", "2 -3 137438953472 -137438953472 32 0 -1 0\n4294967296 1152921504606846976"],
  ["words: concatenating", "print(\"a\" + 1)", "ERR TypeError: can only concatenate str (not \"int\") to str"],
  ["words: arguments missing", "def f(a, b, c):\n    pass\nf(1)\n", "ERR TypeError: f() missing 2 required positional arguments: 'b' and 'c'"],
  ["words: three missing", "def f(a, b, c):\n    pass\nf()\n", "ERR TypeError: f() missing 3 required positional arguments: 'a', 'b', and 'c'"],
  ["words: one too many", "def f(a):\n    pass\nf(1, 2)", "ERR TypeError: f() takes 1 positional argument but 2 were given"],
  ["words: a key", "d = {\"a\": 1}\nprint(d[\"b\"])", "ERR KeyError: 'b'"],
  ["words: a number key", "d = {\"a\": 1}\nprint(d[7])", "ERR KeyError: 7"],
  ["words: a local variable", "score = 10\ndef bonus():\n    score += 5\nbonus()", "ERR UnboundLocalError: cannot access local variable 'score' where it is not associated with a value"],
  ["words: a tuple", "t = (1, 2)\nt[0] = 5", "ERR TypeError: 'tuple' object does not support item assignment"],
  ["words: __str__", "class P:\n    def __str__(self):\n        print(\"x\")\nprint(P())", "x\nERR TypeError: __str__ returned non-string (type NoneType)"],
  ["words: max of nothing", "print(max([]))", "ERR ValueError: max() iterable argument is empty"],
  ["words: min of nothing", "print(min([]))", "ERR ValueError: min() iterable argument is empty"],
  ["words: a missing module", "import nosuchthing", "ERR ModuleNotFoundError: No module named 'nosuchthing'"],
  ["words: abs of text", "print(abs(\"x\"))", "ERR TypeError: bad operand type for abs(): 'str'"]
];
let n = 0, bad = 0;
(async () => {
  for (const [name, code, want] of CASES) {
    const r = await K.run('py', code, { limit: 20000 }), f = r.err ? K.friendly('py', r.err, code) : null;
    const got = (K.norm(r.out).replace(/ +$/gm, '').replace(/\n+$/, '') + (f ? (r.out ? '\n' : '') + 'ERR ' + f.name + ': ' + f.detail : '')).replace(/^\n/, '');
    n++; if (got !== want.replace(/ +$/gm, '')) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 500) + '\n  want: ' + JSON.stringify(want).slice(0, 500)); }
  }
  // the practice Pico keeps a random of its own, and round() and the words for errors as MicroPython has them
  const p = await K.run('mpy', 'import random\nprint(random.randint(1, 6))\nprint(round(1.7850000000000001, 2))\nd = {}\nd["x"]', {});
  n++; if (!/^\d\n1\.78\s*$/.test(K.norm(p.out)) || !/^KeyError: x\b/.test(String(p.err))) { bad++; console.log('FAIL the practice Pico: ' + JSON.stringify([p.out, p.err])); }
  console.log(n + ' tests, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})();
