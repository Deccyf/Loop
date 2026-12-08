  var HOME = '/home/sam', USER = 'sam', HOST = 'loop', GROUPS = ['sam', 'adm', 'sudo'];
  var OLD = 'Nov 28 09:15', NOW = 'Dec  6 10:30';
  function Fail(msg, code) { this.msg = msg; this.code = code === undefined ? 1 : code; }
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var keys = function (o) { return Object.keys(o).sort(); };
  var lines = function (t) { if (t === '' || t === null || t === undefined) return []; var a = String(t).split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
  var unlines = function (a) { return a.length ? a.join('\n') + '\n' : ''; };
  var pad = function (s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; };
  var padR = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
  var norm = function (t) { return String(t === null || t === undefined ? '' : t).split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').trim(); };
  var rx = function (s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); };
  var utf8 = function (s) { var out = [], i, c; s = unescape(encodeURIComponent(s)); for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); out.push(c); } return out; };
  var fromUtf8 = function (bytes) { var s = bytes.map(function (b) { return String.fromCharCode(b); }).join(''); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } };

  /* ── hashing and encoding ── */
  function sha256(str) {
    var K = [], H = [], i, j, w = [], h, t1, t2, s0, s1, ch, mj, b = utf8(str), l = b.length * 8;
    var prime = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    var frac = function (x) { return ((x - Math.floor(x)) * 4294967296) | 0; };
    var r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (i = 2, j = 0; j < 64; i++) if (prime(i)) { if (j < 8) H[j] = frac(Math.pow(i, 1 / 2)); K[j++] = frac(Math.pow(i, 1 / 3)); }
    b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    for (i = 0; i < b.length; i += 64) {
      for (j = 0; j < 16; j++) w[j] = (b[i + j * 4] << 24) | (b[i + j * 4 + 1] << 16) | (b[i + j * 4 + 2] << 8) | b[i + j * 4 + 3];
      for (j = 16; j < 64; j++) { s0 = r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3); s1 = r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
      h = H.slice();
      for (j = 0; j < 64; j++) {
        s1 = r(h[4], 6) ^ r(h[4], 11) ^ r(h[4], 25); ch = (h[4] & h[5]) ^ (~h[4] & h[6]); t1 = (h[7] + s1 + ch + K[j] + w[j]) | 0;
        s0 = r(h[0], 2) ^ r(h[0], 13) ^ r(h[0], 22); mj = (h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]); t2 = (s0 + mj) | 0;
        h = [(t1 + t2) | 0, h[0], h[1], h[2], (h[3] + t1) | 0, h[4], h[5], h[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + h[j]) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64enc(str) {
    var b = utf8(str), out = '', i, n;
    for (i = 0; i < b.length; i += 3) {
      n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      out += B64.charAt(n >> 18) + B64.charAt((n >> 12) & 63) + (i + 1 < b.length ? B64.charAt((n >> 6) & 63) : '=') + (i + 2 < b.length ? B64.charAt(n & 63) : '=');
    }
    return out;
  }
  function b64dec(str) {
    var s = str.replace(/\s+/g, ''), out = [], i, n, a, b, c, d;
    if (!/^[A-Za-z0-9+\/]*={0,2}$/.test(s) || s.length % 4) throw new Fail('base64: invalid input');
    for (i = 0; i < s.length; i += 4) {
      a = B64.indexOf(s.charAt(i)); b = B64.indexOf(s.charAt(i + 1)); c = B64.indexOf(s.charAt(i + 2)); d = B64.indexOf(s.charAt(i + 3));
      n = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
      out.push((n >> 16) & 255); if (c >= 0) out.push((n >> 8) & 255); if (d >= 0) out.push(n & 255);
    }
    return fromUtf8(out);
  }

