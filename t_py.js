// Tests that the Python engine (src/core/02-python.js) prints what Python 3.13 prints, with no browser:  node t_py.js
// Each program below was run once in CPython 3.13, and its output is the expected answer: shifting right, and the words of the errors that
// the Python and AI courses explain.
const fs = require('fs'), vm = require('vm');
const c = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const K = vm.runInContext('CORE', c);
const CASES = [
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
  // the practice Pico keeps a random of its own, and the words for errors as MicroPython has them
  const p = await K.run('mpy', 'import random\nprint(random.randint(1, 6))\nd = {}\nd["x"]', {});
  n++; if (!/^\d\s*$/.test(K.norm(p.out)) || !/^KeyError: x\b/.test(String(p.err))) { bad++; console.log('FAIL the practice Pico: ' + JSON.stringify([p.out, p.err])); }
  console.log(n + ' tests, ' + bad + ' failures');
  process.exit(bad ? 1 : 0);
})();
