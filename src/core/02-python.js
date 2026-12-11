  /* ════════════ Python (Skulpt) ════════════ */
  function pyRepr(v) {
    try {
      if (v === undefined || v === null) return null;
      var tn = v.tp$name;
      if (tn === 'function' || tn === 'builtin_function_or_method' || tn === 'method') return 'function';
      if (tn === 'module' || tn === 'type') return null;
      return clip(Sk.ffi.remapToJs(Sk.builtin.repr(v)), 48);
    } catch (e) { return null; }
  }
  function pySnap(s, gbl) {
    var vars = [], seen = {}, k, r, name;
    var take = function (o, local) {
      if (!o) return;
      for (k in o) {
        if (k.charAt(0) === '$' || k.slice(0, 2) === '__') continue;
        name = k.replace(/_\$rw\$$/, '');
        if (seen[name]) continue;
        r = pyRepr(o[k]);
        if (r === null) continue;
        seen[name] = 1; vars.push([name, r, local]);
      }
    };
    if (s && s.$tmps) take(s.$tmps, true);
    take(gbl, false);
    return vars;
  }

  /* Skulpt prints a decimal number to sixteen significant figures, so 0.94 came out as 0.9399999999999999 and round(x, 2) looked broken.
     Python itself prints the shortest text that reads back as the same number. This puts that right, once, when the engine is first used. */
  function pyFloats(Skx) {
    var F = Skx.builtin && Skx.builtin.float_ && Skx.builtin.float_.prototype;
    if (!F || F.loopStr) return;
    var old = F.str$;
    F.loopStr = true;
    F.str$ = function (base, sign) {
      var v = this.v;
      if (typeof v !== 'number' || !isFinite(v) || (base !== undefined && base !== 10)) return old.call(this, base, sign);
      var b = sign === false ? Math.abs(v) : v, a = Math.abs(b), c;
      if (a !== 0 && (a >= 1e16 || a < 1e-4)) c = b.toExponential().replace(/e([-+])(\d)$/, 'e$10$2');     // 1e+16 and 1e-05, as Python writes them
      else { c = String(b); if (c.indexOf('.') < 0) c += '.0'; }
      if (v === 0 && 1 / v === -Infinity && sign !== false) c = '-' + c;
      return c;
    };
  }
  /* Skulpt pauses a long run every 100 ms, so that the page can repaint. Its check for a pause sits at the top of each frame's loop, ahead
     of the code that picks up what a called function gave back, and the pause didn't keep that value. When a pause fell just as a function
     returned, or while one was itself paused, the value was lost, and loops inside functions quietly stopped early: the same program gave
     different answers on a slow phone. This carries the value through the pause. */
  function pyPauses(Skx) {
    if (!Skx.compile || Skx.compile.loopPauses) return;
    var old = Skx.compile, from = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: function() {}},",
      to = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: (function ($r0) { return function () { return $r0; }; })(typeof $ret === 'undefined' ? undefined : $ret)},";
    var compile = function () { var r = old.apply(this, arguments); if (r && typeof r.code === 'string') r.code = r.code.split(from).join(to); return r; };
    compile.loopPauses = true;
    Skx.compile = compile;
  }
  /* Skulpt shifted a whole number right with JavaScript's own >>, which only works on 32 bits: (2 ** 40) >> 8 gave 0, and 3 >> 32 gave 3.
     Python shifts the whole number, so these are worked out by halving instead (whole numbers too big for that already went another way). */
  function pyShift(Skx) {
    var I = Skx.builtin && Skx.builtin.int_ && Skx.builtin.int_.prototype;
    if (!I || I.loopShift) return;
    var old = I.nb$rshift;
    I.loopShift = true;
    I.nb$rshift = function (o) {
      var a = this.v, k = o && o.v;
      if (typeof a === 'number' && typeof k === 'number' && o instanceof Skx.builtin.int_ && k >= 0 && (k >= 32 || a > 2147483647 || a < -2147483648))
        return new Skx.builtin.int_(k >= 54 ? (a < 0 ? -1 : 0) : Math.floor(a / Math.pow(2, k)));
      return old.call(this, o);
    };
  }
  /* Skulpt rounded to some places by multiplying by a power of ten first, which is itself rounded, so round(1.7850000000000001, 2) gave
     1.78 where Python gives 1.79. Python rounds the number's exact value, and a true half goes to the even digit. This does the same, with
     whole numbers big enough to hold the exact value. round() with no places was already right, and is left alone. So is the practice Pico's
     round(), because MicroPython's own multiplies first too (py/modbuiltins.c). */
  function pyRound(Skx) {
    var F = Skx.builtin && Skx.builtin.float_ && Skx.builtin.float_.prototype;
    if (!F || F.loopRound || typeof BigInt === 'undefined') return;
    var old = F.round$;
    F.loopRound = true;
    F.round$ = function (nd) {
      if (nd === undefined || nd === Skx.builtin.none.none$ || Skx.loopMpy) return old.call(this, nd);
      var n = Skx.misceval.asIndexSized(nd), x = this.v;
      if (typeof x !== 'number' || !isFinite(x) || x === 0 || n > 323) return new Skx.builtin.float_(x);
      if (n < -308) return new Skx.builtin.float_(x < 0 ? -0 : 0);
      var dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, Math.abs(x));
      var hi = dv.getUint32(0), lo = dv.getUint32(4), ex = hi >>> 20;
      var m = (BigInt(hi & 0xfffff) << 32n) + BigInt(lo), e = ex ? ex - 1075 : -1074;   // |x| = m * 2^e exactly
      if (ex) m += 1n << 52n;
      var ten = function (k) { return 10n ** BigInt(k); }, two = function (k) { return 1n << BigInt(k); };
      var num = m * (n > 0 ? ten(n) : 1n) * (e > 0 ? two(e) : 1n), den = (n < 0 ? ten(-n) : 1n) * (e < 0 ? two(-e) : 1n);
      var q = num / den, r2 = (num % den) * 2n;
      if (r2 > den || (r2 === den && q % 2n === 1n)) q += 1n;
      var y = Number(q.toString() + 'e' + (-n));
      if (!isFinite(y)) throw new Skx.builtin.OverflowError('rounded value too large to represent');
      return new Skx.builtin.float_(x < 0 ? -y : y);
    };
  }
  /* Skulpt's random seeded its generator in a way of its own, and picked with sums of its own, so random.seed(3) gave other numbers than
     Python does, and a seeded example or task here printed something a learner's own computer wouldn't. This is Python's random instead:
     the same Mersenne Twister, seeded as CPython 3.13 seeds it (a whole number, a decimal by its hash, text by SHA-512), and every function
     written as Lib/random.py writes it, so the same seed gives the same numbers, choices and shuffles. Only the practice Pico keeps a random
     of its own (MicroPython's is different again). gauss() and the like use the browser's sin, log and exp, which can differ from a
     computer's in the last digit. */
  var PY_MT = [
    'var $builtinmodule = function () {',
    '  var mod = {}, all = [], N = 624, M = 397, mul = function (a, b) { return Math.imul(a, b) >>> 0; };',
    '  var st = function (id) { return all[Sk.builtin.asnum$(id)]; };',
    '  var init = function (s, x) { var mt = s.mt; mt[0] = x >>> 0; for (var i = 1; i < N; i++) mt[i] = (mul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i) >>> 0; s.mti = N; };',
    '  var byArray = function (s, key) {',
    '    var mt = s.mt, i = 1, j = 0, k; init(s, 19650218);',
    '    for (k = Math.max(N, key.length); k; k--) { mt[i] = ((mt[i] ^ mul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j) >>> 0; i++; j++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } if (j >= key.length) j = 0; }',
    '    for (k = N - 1; k; k--) { mt[i] = ((mt[i] ^ mul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i) >>> 0; i++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } }',
    '    mt[0] = 0x80000000; s.mti = N;',
    '  };',
    '  var next = function (s) {',
    '    var mt = s.mt, y, k, mix = function (a, b, c) { y = (mt[a] & 0x80000000) | (mt[b] & 0x7fffffff); mt[a] = (mt[c] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0; };',
    '    if (s.mti >= N) { for (k = 0; k < N - M; k++) mix(k, k + 1, k + M); for (; k < N - 1; k++) mix(k, k + 1, k + M - N); mix(N - 1, 0, M - 1); s.mti = 0; }',
    '    y = mt[s.mti++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;',
    '    return y >>> 0;',
    '  };',
    /* SHA-512, for text seeds (FIPS 180-4), on BigInt words */
    '  var sha512 = function (b) {',
    '    var K = "428a2f98d728ae22 7137449123ef65cd b5c0fbcfec4d3b2f e9b5dba58189dbbc 3956c25bf348b538 59f111f1b605d019 923f82a4af194f9b ab1c5ed5da6d8118 d807aa98a3030242 12835b0145706fbe 243185be4ee4b28c 550c7dc3d5ffb4e2 72be5d74f27b896f 80deb1fe3b1696b1 9bdc06a725c71235 c19bf174cf692694 e49b69c19ef14ad2 efbe4786384f25e3 0fc19dc68b8cd5b5 240ca1cc77ac9c65 2de92c6f592b0275 4a7484aa6ea6e483 5cb0a9dcbd41fbd4 76f988da831153b5 983e5152ee66dfab a831c66d2db43210 b00327c898fb213f bf597fc7beef0ee4 c6e00bf33da88fc2 d5a79147930aa725 06ca6351e003826f 142929670a0e6e70 27b70a8546d22ffc 2e1b21385c26c926 4d2c6dfc5ac42aed 53380d139d95b3df 650a73548baf63de 766a0abb3c77b2a8 81c2c92e47edaee6 92722c851482353b a2bfe8a14cf10364 a81a664bbc423001 c24b8b70d0f89791 c76c51a30654be30 d192e819d6ef5218 d69906245565a910 f40e35855771202a 106aa07032bbd1b8 19a4c116b8d2d0c8 1e376c085141ab53 2748774cdf8eeb99 34b0bcb5e19b48a8 391c0cb3c5c95a63 4ed8aa4ae3418acb 5b9cca4f7763e373 682e6ff3d6b2b8a3 748f82ee5defb2fc 78a5636f43172f60 84c87814a1f0ab72 8cc702081a6439ec 90befffa23631e28 a4506cebde82bde9 bef9a3f7b2c67915 c67178f2e372532b ca273eceea26619c d186b8c721c0c207 eada7dd6cde0eb1e f57d4f7fee6ed178 06f067aa72176fba 0a637dc5a2c898a6 113f9804bef90dae 1b710b35131c471b 28db77f523047d84 32caab7b40c72493 3c9ebe0a15c9bebc 431d67c49c100d4c 4cc5d4becb3e42b6 597f299cfc657e2a 5fcb6fab3ad6faec 6c44198c4a475817".split(" ").map(function (h) { return BigInt("0x" + h); });',
    '    var H = "6a09e667f3bcc908 bb67ae8584caa73b 3c6ef372fe94f82b a54ff53a5f1d36f1 510e527fade682d1 9b05688c2b3e6c1f 1f83d9abfb41bd6b 5be0cd19137e2179".split(" ").map(function (h) { return BigInt("0x" + h); });',
    '    var W = BigInt.asUintN, rot = function (x, n) { return W(64, (x >> BigInt(n)) | (x << BigInt(64 - n))); }, m = b.slice(), len = BigInt(b.length * 8), i, t, w = [];',
    '    m.push(0x80); while (m.length % 128 !== 112) m.push(0); for (i = 15; i >= 0; i--) m.push(Number((len >> BigInt(i * 8)) & 255n));',
    '    for (var off = 0; off < m.length; off += 128) {',
    '      for (t = 0; t < 80; t++) { if (t < 16) { var v = 0n; for (i = 0; i < 8; i++) v = (v << 8n) | BigInt(m[off + t * 8 + i]); w[t] = v; } else { var a1 = w[t - 15], a2 = w[t - 2]; w[t] = W(64, (rot(a2, 19) ^ rot(a2, 61) ^ (a2 >> 6n)) + w[t - 7] + (rot(a1, 1) ^ rot(a1, 8) ^ (a1 >> 7n)) + w[t - 16]); } }',
    '      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];',
    '      for (t = 0; t < 80; t++) { var T1 = W(64, h + (rot(e, 14) ^ rot(e, 18) ^ rot(e, 41)) + ((e & f) ^ (W(64, ~e) & g)) + K[t] + w[t]), T2 = W(64, (rot(a, 28) ^ rot(a, 34) ^ rot(a, 39)) + ((a & bb) ^ (a & c) ^ (bb & c))); h = g; g = f; f = e; e = W(64, d + T1); d = c; c = bb; bb = a; a = W(64, T1 + T2); }',
    '      H = [a, bb, c, d, e, f, g, h].map(function (x, k) { return W(64, x + H[k]); });',
    '    }',
    '    var out = []; H.forEach(function (x) { for (i = 7; i >= 0; i--) out.push(Number((x >> BigInt(i * 8)) & 255n)); }); return out;',
    '  };',
    '  mod.make = new Sk.builtin.func(function () { all.push({ mt: new Array(N), mti: N + 1 }); return new Sk.builtin.int_(all.length - 1); });',
    '  mod.seed = new Sk.builtin.func(function (id, words) { byArray(st(id), Sk.ffi.remapToJs(words).map(function (x) { return x >>> 0; })); return Sk.builtin.none.none$; });',
    /* text and bytes: int.from_bytes(text + sha512(text).digest()), as 32-bit words from the low end */
    '  mod.seed_bytes = new Sk.builtin.func(function (id, list) {',
    '    var b = Sk.ffi.remapToJs(list), all8 = b.concat(sha512(b)), key = [], i;',
    '    while (all8.length && all8[0] === 0) all8.shift();',
    '    for (i = all8.length; i > 0; i -= 4) { var w = 0; for (var j = Math.max(0, i - 4); j < i; j++) w = (w * 256 + all8[j]) >>> 0; key.push(w); }',
    '    byArray(st(id), key.length ? key : [0]); return Sk.builtin.none.none$;',
    '  });',
    '  mod.seed_time = new Sk.builtin.func(function (id) { var k = []; for (var i = 0; i < 8; i++) k.push(Math.floor(Math.random() * 4294967296) >>> 0); byArray(st(id), k); return Sk.builtin.none.none$; });',
    '  mod.random = new Sk.builtin.func(function (id) { var s = st(id), a = next(s) >>> 5, b = next(s) >>> 6; return new Sk.builtin.float_((a * 67108864 + b) * (1 / 9007199254740992)); });',
    '  mod.bits = new Sk.builtin.func(function (id, k) { k = Sk.builtin.asnum$(k); return new Sk.builtin.int_(k ? next(st(id)) >>> (32 - k) : 0); });',
    '  mod.getstate = new Sk.builtin.func(function (id) { var s = st(id); return new Sk.builtin.tuple(s.mt.concat([s.mti]).map(function (x) { return new Sk.builtin.int_(x); })); });',
    '  mod.setstate = new Sk.builtin.func(function (id, t) { var a = Sk.ffi.remapToJs(t), s = st(id); if (a.length !== N + 1) throw new Sk.builtin.ValueError("state vector is the wrong size"); s.mt = a.slice(0, N).map(function (x) { return x >>> 0; }); s.mti = a[N]; return Sk.builtin.none.none$; });',
    '  return mod;',
    '};'].join('\n');
  var PY_RANDOM = [
    '"""Python\'s random module, as CPython 3.13 has it, on the Mersenne Twister in _loopmt."""',
    'import _loopmt',
    'from ' + 'math' + ' import log as _log, exp as _exp, pi as _pi, e as _e, ceil as _ceil, floor as _floor',      // (the module's name apart, so that the spelling check doesn't read it as prose)
    'from ' + 'math' + ' import sqrt as _sqrt, acos as _acos, cos as _cos, sin as _sin, frexp as _frexp',
    '__all__ = ["Random", "seed", "random", "uniform", "randint", "choice", "sample", "randrange", "shuffle", "normalvariate", "lognormvariate", "expovariate", "vonmisesvariate", "gammavariate", "triangular", "gauss", "betavariate", "paretovariate", "weibullvariate", "getstate", "setstate", "getrandbits", "choices"]',
    'NV_MAGICCONST = 4 * _exp(-0.5) / _sqrt(2.0)',
    'TWOPI = 2.0 * _pi',
    'LOG4 = _log(4.0)',
    'SG_MAGICCONST = 1.0 + _log(4.5)',
    'def _index(x):',
    '    if isinstance(x, int):',
    '        return int(x)',
    '    raise TypeError("\'" + type(x).__name__ + "\' object cannot be interpreted as an integer")',
    'def _bisect(a, x, lo, hi):',
    '    while lo < hi:',
    '        mid = (lo + hi) // 2',
    '        if x < a[mid]:',
    '            hi = mid',
    '        else:',
    '            lo = mid + 1',
    '    return lo',
    'def _accumulate(xs):',
    '    out = []',
    '    t = None',
    '    for x in xs:',
    '        t = x if t is None else t + x',
    '        out.append(t)',
    '    return out',
    'def _hash_float(x):',
    '    if x != x:',
    '        return 0',
    '    if x == float("inf") or x == -float("inf"):',
    '        return 314159 if x > 0 else -314159',
    '    m, e = _frexp(x)',
    '    m = int(m * 9007199254740992)',
    '    e -= 53',
    '    n = 1',
    '    if e >= 0:',
    '        m *= 2 ** e',
    '    else:',
    '        n = 2 ** -e',
    '    P = 2305843009213693951',
    '    h = (abs(m) % P) * pow(n, P - 2, P) % P',
    '    if m < 0:',
    '        h = -h',
    '    return -2 if h == -1 else h',
    'class Random:',
    '    VERSION = 3',
    '    def __init__(self, x=None):',
    '        self._id = _loopmt.make()',
    '        self.seed(x)',
    '        self.gauss_next = None',
    '    def seed(self, a=None, version=2):',
    '        if a is None:',
    '            _loopmt.seed_time(self._id)',
    '        elif isinstance(a, int):',
    '            self._key(abs(int(a)))',
    '        elif isinstance(a, float):',
    '            self._key(_hash_float(a) % 18446744073709551616)',
    '        elif isinstance(a, str):',
    '            _loopmt.seed_bytes(self._id, list(a.encode("utf-8")))',
    '        elif isinstance(a, (bytes, bytearray)):',
    '            _loopmt.seed_bytes(self._id, list(a))',
    '        else:',
    '            raise TypeError("The only supported seed types are:\\nNone, int, float, str, bytes, and bytearray.")',
    '        self.gauss_next = None',
    '    def _key(self, n):',
    '        words = []',
    '        while n:',
    '            words.append(n % 4294967296)',
    '            n //= 4294967296',
    '        _loopmt.seed(self._id, words or [0])',
    '    def getstate(self):',
    '        return self.VERSION, _loopmt.getstate(self._id), self.gauss_next',
    '    def setstate(self, state):',
    '        if state[0] != 3:',
    '            raise ValueError("state with version " + str(state[0]) + " passed to Random.setstate() of version 3")',
    '        _loopmt.setstate(self._id, state[1])',
    '        self.gauss_next = state[2]',
    '    def random(self):',
    '        return _loopmt.random(self._id)',
    '    def getrandbits(self, k):',
    '        k = _index(k)',
    '        if k < 0:',
    '            raise ValueError("number of bits must be non-negative")',
    '        if k <= 32:',
    '            return _loopmt.bits(self._id, k)',
    '        r = 0',
    '        s = 1',
    '        while k > 0:',
    '            r += _loopmt.bits(self._id, 32 if k >= 32 else k) * s',
    '            s *= 4294967296',
    '            k -= 32',
    '        return r',
    '    def _randbelow(self, n):',
    '        k = n.bit_length()',
    '        r = self.getrandbits(k)',
    '        while r >= n:',
    '            r = self.getrandbits(k)',
    '        return r',
    '    def randrange(self, start, stop=None, step=1):',
    '        istart = _index(start)',
    '        if stop is None:',
    '            if step != 1:',
    '                raise TypeError("Missing a non-None stop argument")',
    '            if istart > 0:',
    '                return self._randbelow(istart)',
    '            raise ValueError("empty range for randrange()")',
    '        istop = _index(stop)',
    '        width = istop - istart',
    '        istep = _index(step)',
    '        if istep == 1:',
    '            if width > 0:',
    '                return istart + self._randbelow(width)',
    '            raise ValueError("empty range in randrange(" + str(start) + ", " + str(stop) + ")")',
    '        if istep > 0:',
    '            n = (width + istep - 1) // istep',
    '        elif istep < 0:',
    '            n = (width + istep + 1) // istep',
    '        else:',
    '            raise ValueError("zero step for randrange()")',
    '        if n <= 0:',
    '            raise ValueError("empty range in randrange(" + str(start) + ", " + str(stop) + ", " + str(step) + ")")',
    '        return istart + istep * self._randbelow(n)',
    '    def randint(self, a, b):',
    '        return self.randrange(a, b + 1)',
    '    def choice(self, seq):',
    '        if not len(seq):',
    '            raise IndexError("Cannot choose from an empty sequence")',
    '        return seq[self._randbelow(len(seq))]',
    '    def shuffle(self, x):',
    '        for i in reversed(range(1, len(x))):',
    '            j = self._randbelow(i + 1)',
    '            x[i], x[j] = x[j], x[i]',
    '    def sample(self, population, k, counts=None):',
    '        if isinstance(population, (set, frozenset, dict)):',
    '            raise TypeError("Population must be a sequence.  For dicts or sets, use sorted(d).")',
    '        n = len(population)',
    '        if counts is not None:',
    '            cum = _accumulate(counts)',
    '            if len(cum) != n:',
    '                raise ValueError("The number of counts does not match the population")',
    '            total = cum.pop() if cum else 0',
    '            if total < 0:',
    '                raise ValueError("Counts must be non-negative")',
    '            return [population[_bisect(cum, s, 0, len(cum))] for s in self.sample(range(total), k)]',
    '        if not 0 <= k <= n:',
    '            raise ValueError("Sample larger than population or is negative")',
    '        result = [None] * k',
    '        setsize = 21',
    '        if k > 5:',
    '            setsize += 4 ** _ceil(_log(k * 3, 4))',
    '        if n <= setsize:',
    '            pool = list(population)',
    '            for i in range(k):',
    '                j = self._randbelow(n - i)',
    '                result[i] = pool[j]',
    '                pool[j] = pool[n - i - 1]',
    '        else:',
    '            selected = set()',
    '            for i in range(k):',
    '                j = self._randbelow(n)',
    '                while j in selected:',
    '                    j = self._randbelow(n)',
    '                selected.add(j)',
    '                result[i] = population[j]',
    '        return result',
    '    def choices(self, population, weights=None, cum_weights=None, k=1):',
    '        n = len(population)',
    '        if cum_weights is None:',
    '            if weights is None:',
    '                n += 0.0',
    '                return [population[_floor(self.random() * n)] for i in range(k)]',
    '            cum_weights = _accumulate(weights)',
    '        elif weights is not None:',
    '            raise TypeError("Cannot specify both weights and cumulative weights")',
    '        if len(cum_weights) != n:',
    '            raise ValueError("The number of weights does not match the population")',
    '        total = cum_weights[-1] + 0.0',
    '        if total <= 0.0:',
    '            raise ValueError("Total of weights must be greater than zero")',
    '        if total != total or total == float("inf"):',
    '            raise ValueError("Total of weights must be finite")',
    '        hi = n - 1',
    '        return [population[_bisect(cum_weights, self.random() * total, 0, hi)] for i in range(k)]',
    '    def uniform(self, a, b):',
    '        return a + (b - a) * self.random()',
    '    def triangular(self, low=0.0, high=1.0, mode=None):',
    '        u = self.random()',
    '        try:',
    '            c = 0.5 if mode is None else (mode - low) / (high - low)',
    '        except ZeroDivisionError:',
    '            return low',
    '        if u > c:',
    '            u = 1.0 - u',
    '            c = 1.0 - c',
    '            low, high = high, low',
    '        return low + (high - low) * _sqrt(u * c)',
    '    def normalvariate(self, mu=0.0, sigma=1.0):',
    '        while True:',
    '            u1 = self.random()',
    '            u2 = 1.0 - self.random()',
    '            z = NV_MAGICCONST * (u1 - 0.5) / u2',
    '            zz = z * z / 4.0',
    '            if zz <= -_log(u2):',
    '                break',
    '        return mu + z * sigma',
    '    def gauss(self, mu=0.0, sigma=1.0):',
    '        z = self.gauss_next',
    '        self.gauss_next = None',
    '        if z is None:',
    '            x2pi = self.random() * TWOPI',
    '            g2rad = _sqrt(-2.0 * _log(1.0 - self.random()))',
    '            z = _cos(x2pi) * g2rad',
    '            self.gauss_next = _sin(x2pi) * g2rad',
    '        return mu + z * sigma',
    '    def lognormvariate(self, mu, sigma):',
    '        return _exp(self.normalvariate(mu, sigma))',
    '    def expovariate(self, lambd=1.0):',
    '        return -_log(1.0 - self.random()) / lambd',
    '    def vonmisesvariate(self, mu, kappa):',
    '        if kappa <= 1e-6:',
    '            return TWOPI * self.random()',
    '        s = 0.5 / kappa',
    '        r = s + _sqrt(1.0 + s * s)',
    '        while True:',
    '            u1 = self.random()',
    '            z = _cos(_pi * u1)',
    '            d = z / (r + z)',
    '            u2 = self.random()',
    '            if u2 < 1.0 - d * d or u2 <= (1.0 - d) * _exp(d):',
    '                break',
    '        q = 1.0 / r',
    '        f = (q + z) / (1.0 + q * z)',
    '        if self.random() > 0.5:',
    '            return (mu + _acos(f)) % TWOPI',
    '        return (mu - _acos(f)) % TWOPI',
    '    def gammavariate(self, alpha, beta):',
    '        if alpha <= 0.0 or beta <= 0.0:',
    '            raise ValueError("gammavariate: alpha and beta must be > 0.0")',
    '        if alpha > 1.0:',
    '            ainv = _sqrt(2.0 * alpha - 1.0)',
    '            bbb = alpha - LOG4',
    '            ccc = alpha + ainv',
    '            while True:',
    '                u1 = self.random()',
    '                if not 1e-7 < u1 < 0.9999999:',
    '                    continue',
    '                u2 = 1.0 - self.random()',
    '                v = _log(u1 / (1.0 - u1)) / ainv',
    '                x = alpha * _exp(v)',
    '                z = u1 * u1 * u2',
    '                r = bbb + ccc * v - x',
    '                if r + SG_MAGICCONST - 4.5 * z >= 0.0 or r >= _log(z):',
    '                    return x * beta',
    '        elif alpha == 1.0:',
    '            return -_log(1.0 - self.random()) * beta',
    '        while True:',
    '            u = self.random()',
    '            b = (_e + alpha) / _e',
    '            p = b * u',
    '            if p <= 1.0:',
    '                x = p ** (1.0 / alpha)',
    '            else:',
    '                x = -_log((b - p) / alpha)',
    '            u1 = self.random()',
    '            if p > 1.0:',
    '                if u1 <= x ** (alpha - 1.0):',
    '                    break',
    '            elif u1 <= _exp(-x):',
    '                break',
    '        return x * beta',
    '    def betavariate(self, alpha, beta):',
    '        y = self.gammavariate(alpha, 1.0)',
    '        if y:',
    '            return y / (y + self.gammavariate(beta, 1.0))',
    '        return 0.0',
    '    def paretovariate(self, alpha):',
    '        return (1.0 - self.random()) ** (-1.0 / alpha)',
    '    def weibullvariate(self, alpha, beta):',
    '        return alpha * (-_log(1.0 - self.random())) ** (1.0 / beta)',
    '_inst = Random()',
    'seed = _inst.seed',
    'random = _inst.random',
    'uniform = _inst.uniform',
    'triangular = _inst.triangular',
    'randint = _inst.randint',
    'choice = _inst.choice',
    'randrange = _inst.randrange',
    'sample = _inst.sample',
    'shuffle = _inst.shuffle',
    'choices = _inst.choices',
    'normalvariate = _inst.normalvariate',
    'lognormvariate = _inst.lognormvariate',
    'expovariate = _inst.expovariate',
    'vonmisesvariate = _inst.vonmisesvariate',
    'gammavariate = _inst.gammavariate',
    'gauss = _inst.gauss',
    'betavariate = _inst.betavariate',
    'paretovariate = _inst.paretovariate',
    'weibullvariate = _inst.weibullvariate',
    'getstate = _inst.getstate',
    'setstate = _inst.setstate',
    'getrandbits = _inst.getrandbits', ''].join('\n');
  function pyRandom(Skx) {
    var F = Skx.builtinFiles && Skx.builtinFiles.files;
    if (!F || F['src/lib/_loopmt.js'] || typeof BigInt === 'undefined') return;
    F['src/lib/_loopmt.js'] = PY_MT; F['src/lib/random.py'] = PY_RANDOM;
    delete F['src/lib/random.js'];
  }
  /* opts: onOut(text), input(prompt)->Promise<string>, inputs[] (preset answers), limit ms, trace bool, files { path: source } (modules of a course's own) */
  function runPy(code, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var Skx = (typeof Sk !== 'undefined') ? Sk : null;
      if (!Skx || !Skx.misceval) { resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] }); return; }
      pyFloats(Skx); pyPauses(Skx); pyRound(Skx); pyRandom(Skx); pyShift(Skx);
      Skx.loopMpy = !!opts.files;      // the practice Pico runs with modules of its own
      var out = '', screen = '', steps = [], gbl = null;
      var presets = opts.inputs ? opts.inputs.slice() : null;
      var show = function (t) { screen += t; if (opts.onOut) opts.onOut(t); };
      var conf = {
        output: function (t) {
          if (out.length > 20000) { Skx.execLimit = 1; return; }
          out += t; show(t);
        },
        read: function (f) {
          // modules of a course's own (opts.files, such as the practice Pico's machine and time) come first, and hide Skulpt's of the same name
          if (opts.files && opts.files[f] !== undefined) return opts.files[f];
          if (opts.files && opts.files[f.replace(/\.js$/, '.py')] !== undefined) throw "File not found: '" + f + "'";
          if (!Skx.builtinFiles || Skx.builtinFiles.files[f] === undefined) throw "File not found: '" + f + "'";
          return Skx.builtinFiles.files[f];
        },
        __future__: Skx.python3,
        inputfun: function (p) {
          if (presets) { var v = presets.length ? String(presets.shift()) : ''; show(p + v + '\n'); return Promise.resolve(v); }
          if (!opts.input) return Promise.resolve('');
          return opts.input(p).then(function (v2) { screen += p + v2 + '\n'; Skx.execStart = new Date(); return v2; });
        },
        inputfunTakesPrompt: true,
        execLimit: opts.limit || 4000, killableWhile: true, killableFor: true, yieldLimit: 100,
        debugging: !!opts.trace,
        breakpoints: function (f) { return !!opts.trace && f === '<stdin>.py' && steps.length < TRACE_CAP; }
      };
      Skx.configure(conf);
      Skx.execStart = new Date();
      var handlers = opts.trace ? {
        'Sk.debug': function (susp) {
          var s = susp;
          while (s.child && s.child.$lineno !== undefined) s = s.child;
          gbl = s.$gbl || gbl;
          steps.push({ line: s.$lineno, vars: pySnap(s, gbl), out: screen.length });
          return null;
        }
      } : undefined;
      var done = function (err) {
        var line = null;
        if (err) {
          var m = String(err).match(/on line (\d+)/);
          line = m ? +m[1] : (err.traceback && err.traceback[0] && err.traceback[0].lineno) || null;
        }
        var res = { out: out, screen: screen, err: err ? String(err) : null, line: line, steps: steps };
        if (err && err.traceback) res.tb = err.traceback;
        if (opts.trace) {
          res.more = steps.length >= TRACE_CAP;
          steps.push({ line: err ? line : null, vars: pySnap(null, gbl), out: screen.length, end: true, err: res.err });
        }
        resolve(res);
      };
      try {
        Skx.misceval.asyncToPromise(function () {
          return Skx.importMainWithBody('<stdin>', false, code, true);
        }, handlers).then(function () { done(null); }, function (e) { done(e || 'Error'); });
      } catch (e) { done(e); }
    });
  }

  /* Some of Skulpt's error messages are worded as Python 2 or an older Python 3 had them. The Python and AI courses show Python 3.13's words,
     which a learner's own computer prints (the practice Pico keeps Skulpt's, which are nearer MicroPython's). */
  function friendlyCpy(err, code) {
    var f = friendlyPy(err, code), d = f.detail || '', m, q = function (s) { return "'" + s + "'"; };
    var src = f.line ? String(code || '').split('\n')[f.line - 1] || '' : '';
    if (f.name === 'ExternalError' && (m = d.match(/^(\w+): ([\s\S]*)$/))) { f.name = m[1]; d = m[2]; }
    if ((m = d.match(/^cannot concatenate '(\w+)' and '(\w+)' objects$/))) d = 'can only concatenate ' + m[1] + ' (not "' + m[2] + '") to ' + m[1];
    else if ((m = d.match(/^(.*\(\)) missing (\d+) required arguments?: (.+)$/))) {
      var ns = m[3].split(/,\s*/).map(q);
      d = m[1] + ' missing ' + m[2] + ' required positional argument' + (ns.length > 1 ? 's' : '') + ': ' + (ns.length > 2 ? ns.slice(0, -1).join(', ') + ', and ' + ns[ns.length - 1] : ns.join(' and '));
    }
    else if ((m = d.match(/^local variable '(\w+)' referenced before assignment$/))) d = 'cannot access local variable ' + q(m[1]) + ' where it is not associated with a value';
    else if ((m = d.match(/^'(\w+)' does not support item assignment$/))) d = q(m[1]) + ' object does not support item assignment';
    else if ((m = d.match(/^__str__ should return str \(returned (\w+)\)$/))) d = '__str__ returned non-string (type ' + m[1] + ')';
    else if (/^m(in|ax)\(\) arg is an empty sequence$/.test(d)) d = (/\bmax\s*\(/.test(src) && !/\bmin\s*\(/.test(src) ? 'max' : 'min') + '() iterable argument is empty';
    else if (f.name === 'ImportError' && (m = d.match(/^No module named (\S+)$/))) { f.name = 'ModuleNotFoundError'; d = 'No module named ' + q(m[1].replace(/^'|'$/g, '')); }
    else if (f.name === 'KeyError' && !/^(-?[\d.]+|True|False|None|\(.*\)|'.*'|".*")$/.test(d)) d = q(d);
    f.detail = d.replace(/ were {2}given/, ' were given');
    return f;
  }
  function friendlyPy(err, code) {
    var m = String(err);
    var lm = m.match(/ on line (\d+)/);
    var line = lm ? +lm[1] : null;
    var name = (m.match(/^(\w+):/) || [])[1] || 'Error';
    var detail = m.replace(/^\w+:\s*/, '').replace(/ on line \d+$/, '');
    var lines = String(code || '').split('\n');
    var src = line ? (lines[line - 1] || '') : '';
    var prev = line > 1 ? (lines[line - 2] || '') : '';
    var bare = stripComments(src, 'py'), bprev = stripComments(prev, 'py');
    var L = line ? 'line ' + line : 'your code', LC = L.charAt(0).toUpperCase() + L.slice(1);
    var tip = '';
    var count = function (s, ch) { return s.split(ch).length - 1; };
    var indent = function (s) { return (s.match(/^[ \t]*/) || [''])[0].length; };
    var G = LANG.py;

    if (/TimeLimitError/.test(m)) {
      name = 'Stopped'; detail = 'Your code ran for too long';
      tip = 'It was stopped after a few seconds. That usually means a loop that never ends. Check that something inside the loop changes each time round.';
    } else if (/NameError/.test(m)) {
      var n = (m.match(/name '([^']+)'/) || [])[1] || '';
      var low = n.toLowerCase(), cap = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
      if (n !== low && (G.BI[low] === 1 || G.KW[low] === 1)) tip = 'Python is fussy about capitals. It’s `' + low + '`, not `' + n + '`.';
      else if (G.CONST[cap] === 1 && G.CONST[n] !== 1) tip = 'It needs a capital first letter: `' + cap + '`.';
      else tip = 'Python doesn’t know anything called `' + n + '`. Check the spelling and the capitals. If it’s meant to be text, it needs quotes around it.';
    } else if (/EOF in multi-line/.test(m)) {
      name = 'SyntaxError'; detail = 'something was opened and never closed'; line = null;
      var brp = brackets(String(code || ''), 'py');
      if (brp && brp.open) { line = brp.line; tip = 'The `' + brp.open + '` on line ' + brp.line + ' is never closed.'; }
      else tip = 'Python reached the end still waiting for a closing bracket or quote. Count your `(` and `)`.';
    } else if (/unindent does not match|IndentationError/.test(m)) {
      tip = 'The indent on ' + L + ' doesn’t line up with the lines above. Use four spaces for each level, which is one tap of the ⇥ key.';
    } else if (/bad token/.test(m)) {
      tip = 'There’s a character on ' + L + ' that Python doesn’t recognise. Curly quotes and odd symbols are the usual culprits.';
    } else if (/SyntaxError/.test(m)) {
      detail = 'Python couldn’t read this line';
      var dq = count(bare.replace(/\\"/g, ''), '"'), sq = count(bare.replace(/\\'/g, ''), "'");
      var open = count(bare, '(') - count(bare, ')') + count(bare, '[') - count(bare, ']') + count(bare, '{') - count(bare, '}');
      var pOpen = count(bprev, '(') - count(bprev, ')') + count(bprev, '[') - count(bprev, ']') + count(bprev, '{') - count(bprev, '}');
      if (dq % 2 === 1 || (sq % 2 === 1 && dq === 0)) tip = 'A string on ' + L + ' is missing its closing quote.';
      else if (pOpen > 0) tip = 'Line ' + (line - 1) + ' opens a bracket that never closes.';
      else if (open > 0) tip = LC + ' is missing a closing bracket.';
      else if (open < 0) tip = LC + ' has one closing bracket too many.';
      else if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(bare)) tip = 'To compare two things use `==`. A single `=` stores a value.';
      else if (/^\s*(if|elif|else|for|while|def)\b/.test(bare) && !/:\s*$/.test(bare)) tip = LC + ' needs a colon at the end.';
      else if (/:\s*$/.test(bprev) && indent(src) <= indent(prev)) tip = LC + ' needs indenting, because it belongs to the line above. Tap ⇥ at the start of it.';
      else if (indent(src) > indent(prev) && prev.trim() !== '' && !/:\s*$/.test(bprev)) tip = LC + ' is indented, but nothing above it starts a block. Remove the spaces at the start.';
      else if (/^\s*print\s+[^(\s]/.test(bare)) tip = '`print` needs round brackets: `print("...")`.';
      else tip = 'Look for a missing bracket, quote or colon on ' + L + ', or on the line just above it.';
    } else if (/TypeError/.test(m) && /concatenate|unsupported operand/.test(m)) {
      tip = /input\s*\(/.test(code || '') ? 'You’re mixing text and a number. Whatever comes from `input()` is text, so wrap it in `int()` before doing sums with it.'
        : 'You’re mixing text and a number with `+`. Use an f-string like `f"I had {cups} cups"`, or wrap the number in `str()`.';
    } else if (/TypeError/.test(m) && /takes (exactly|at least|at most|no)|positional argument|argument/.test(m)) {
      tip = 'A function was called with the wrong number of values. Check how many its `def` line asks for.';
    } else if (/TypeError/.test(m) && /not callable/.test(m)) {
      tip = 'You’ve put brackets after something that isn’t a function. Check for a missing `+` or comma before the bracket.';
    } else if (/ZeroDivisionError/.test(m)) {
      detail = 'division by zero'; tip = 'Nothing can be divided by zero. Check what the number underneath is at that point.';
    } else if (/ValueError/.test(m) && /invalid literal/.test(m)) {
      tip = 'Python tried to turn some text into a number, but the text isn’t a number.';
    } else if (/IndexError/.test(m)) {
      tip = 'You asked for an item that’s past the end. Counting starts at 0, so the last index is one less than the length.';
    } else if (/KeyError/.test(m)) {
      tip = 'That key isn’t in the dictionary. Keys have to match exactly, including capitals and quotes.';
    } else if (/AttributeError/.test(m)) {
      tip = /object has no attribute/.test(m) && /\bclass\b/.test(code || '') ? 'That object doesn’t have what comes after the dot. Check the spelling, and that it was set with `self.` inside `__init__`.' : 'That tool doesn’t exist for this kind of value. Check the spelling after the dot.';
    } else if (/ImportError|ModuleNotFoundError/.test(m)) {
      tip = 'That module isn’t available in this app.';
    } else if (/RecursionError|call stack/.test(m)) {
      name = 'Stopped'; detail = 'a function kept calling itself';
      tip = 'A function calls itself and never reaches a stopping point. Check that it has a base case, and that each call moves towards it.';
    } else if (/UnboundLocalError/.test(m)) {
      tip = 'A function is trying to change a variable that lives outside it. Pass the value in as an argument and `return` the new one instead.';
    } else if (/AssertionError/.test(m)) {
      tip = 'An `assert` found something that wasn’t true. The message says which check failed.';
    } else if (/\braise\b/.test(code || '') && /^(ValueError|TypeError|KeyError|Exception|RuntimeError)/.test(m)) {
      tip = 'Your code raised this error itself with `raise`, and nothing caught it. Wrap the call in `try` and `except` to deal with it.';
    } else {
      tip = 'Read the message, then look closely at ' + L + '.';
    }
    return { name: name, line: line, detail: detail, tip: tip };
  }

