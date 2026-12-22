/* Diagrams for lessons. A learn or choice step names one with fig: 'id'.
   They are drawn as SVG from a few helpers, and take every colour from the app's theme, so they work in light and dark.
   LOOP_FIGS[id] -> { w, h, alt, cap, svg }   (alt is read out by screen readers; cap is the caption shown underneath) */
var LOOP_FIGS = (function () {
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  /* text: classes are on (on a key-coloured box), m (muted), s (small), b (bold), mono, l (left-aligned), e (right-aligned) */
  var T = function (x, y, t, c) { return '<text class="ft' + (c ? ' ' + c : '') + '" x="' + x + '" y="' + y + '">' + esc(t) + '</text>'; };
  /* box: classes are k (key colour), r (raised), dash (outline only), ok, bad. `sub` is a second, smaller line. */
  var B = function (x, y, w, h, t, c, sub) {
    var on = /\bk\b/.test(c || '') ? ' on' : '';
    return '<rect class="fb' + (c ? ' ' + c : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7"/>' +
      (t ? T(x + w / 2, y + h / 2 - (sub ? 7 : 0), t, 'b' + on) : '') + (sub ? T(x + w / 2, y + h / 2 + 8, sub, 's' + (on || ' m')) : '');
  };
  var L = function (x1, y1, x2, y2, c) { return '<line class="fl' + (c ? ' ' + c : '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'; };
  var A = function (x1, y1, x2, y2, c) { return '<line class="fl' + (c ? ' ' + c : '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#fa)"/>'; };
  var N = function (x, y, n) { return '<circle class="fn" cx="' + x + '" cy="' + y + '" r="9"/>' + T(x, y + 0.5, n, 'b on s'); };   // a numbered step
  var fig = function (w, h, alt, cap, body) {
    return { w: w, h: h, alt: alt, cap: cap, svg: '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fah" d="M0 0L10 5L0 10z"/></marker></defs>' + body + '</svg>' };
  };
  var F = {};

  /* ── Linux ── */
  F['fs-tree'] = fig(320, 204, 'A tree of folders. At the top is the root folder, written as a slash. Under it are home, etc, var and tmp. Under home is sam, which holds documents and notes.txt. Under var is log.',
    'Every file hangs off one folder at the top, called root and written as a slash.',
    L(160, 34, 160, 48) + L(50, 48, 255, 48) + L(50, 48, 50, 62) + L(120, 48, 120, 62) + L(185, 48, 185, 62) + L(255, 48, 255, 62) + L(50, 88, 50, 116) + L(185, 88, 185, 116) + L(50, 142, 50, 156) + L(46, 156, 133, 156) + L(46, 156, 46, 170) + L(133, 156, 133, 170) +
    B(140, 8, 40, 26, '/', 'k') + B(20, 62, 60, 26, 'home') + B(95, 62, 50, 26, 'etc') + B(160, 62, 50, 26, 'var') + B(225, 62, 60, 26, 'tmp') + B(20, 116, 60, 26, 'sam', 'r') + B(160, 116, 50, 26, 'log') +
    B(4, 170, 84, 26, 'documents') + B(96, 170, 74, 26, 'notes.txt', 'dash') +
    T(120, 100, 'settings', 'm s') + T(218, 129, 'logs', 'm s l') + T(255, 100, 'scratch space', 'm s') + T(180, 183, 'your files: /home/sam', 'm s l'));
  F['perm-bits'] = fig(320, 132, 'The text dash r w dash r dash dash r dash dash, split into four parts. The first character is the type: a dash for a file, d for a folder. The next three are for the owner, the next three for the group, and the last three for everyone else.',
    'Ten characters: one for the type, then three each for the owner, the group and everyone else.',
    B(8, 14, 40, 40, '-', 'r') + B(58, 14, 78, 40, 'rw-', 'k') + B(146, 14, 78, 40, 'r--') + B(234, 14, 78, 40, 'r--') +
    T(28, 68, 'type', 'b s') + T(97, 68, 'owner', 'b s') + T(185, 68, 'group', 'b s') + T(273, 68, 'everyone else', 'b s') +
    T(28, 84, '- file', 'm s') + T(28, 97, 'd folder', 'm s') + T(97, 84, 'read, write', 'm s') + T(185, 84, 'read only', 'm s') + T(273, 84, 'read only', 'm s') +
    T(160, 120, 'r read  ·  w write  ·  x run it  ·  - not allowed', 'm s'));
  F['ls-l'] = fig(320, 204, 'One line of ls -l output, taken apart. The permissions come first, then the number of links, which is 1 for an ordinary file, then the owner, the group, the size in bytes, the date it last changed, and the name.',
    'What each part of a line from ls -l means.',
    [['-rw-r--r--', 'who may do what'], ['1', 'links: 1 for a file'], ['sam', 'the owner'], ['sam', 'the group'], ['45', 'size, in bytes'], ['Nov 28 09:15', 'last changed'], ['notes.txt', 'the name']].map(function (r, i) {
      return B(10, 8 + i * 28, 112, 22, '', i === 0 ? 'k' : 'r') + T(66, 19 + i * 28, r[0], 'mono b' + (i === 0 ? ' on' : '')) + A(128, 19 + i * 28, 148, 19 + i * 28) + T(156, 19 + i * 28, r[1], 'l');
    }).join(''));
  F.pipe = fig(320, 116, 'Three commands in a row, joined by pipes. cat app.log sends every line to grep ERROR, which passes on only the error lines to wc -l, which counts them and prints 2.',
    'A pipe hands one command’s output to the next command as its input.',
    B(6, 14, 88, 34, 'cat app.log', 'r') + A(96, 31, 114, 31) + B(116, 14, 88, 34, 'grep ERROR', 'k') + A(206, 31, 224, 31) + B(226, 14, 88, 34, 'wc -l', 'r') +
    T(50, 62, 'every line', 'm s') + T(160, 62, 'only the errors', 'm s') + T(270, 62, 'how many', 'm s') + T(105, 8, '|', 'b') + T(215, 8, '|', 'b') + A(270, 72, 270, 88) + T(270, 102, '2', 'b mono'));

  /* ── Networking ── */
  F['home-net'] = fig(320, 226, 'A home network. A router sits in the middle with the address 192.168.1.1. A laptop, a phone, a printer and a TV connect to it, each with its own address starting 192.168.1. The router connects up to the internet, where it has one public address.',
    'Every device at home talks to the router. Only the router talks to the internet.',
    B(105, 6, 110, 34, 'The internet', 'dash') + L(160, 40, 160, 84, 'k') + T(166, 62, 'one public address', 'm s l') + B(110, 84, 100, 44, 'Router', 'k', '192.168.1.1') +
    L(130, 128, 52, 168, 'dash') + L(150, 128, 124, 168, 'dash') + L(170, 128, 196, 168) + L(190, 128, 268, 168, 'dash') +
    B(14, 168, 76, 44, 'Laptop', 'r', '.42') + B(96, 168, 62, 44, 'Phone', '', '.51') + B(164, 168, 66, 44, 'Printer', '', '.20') + B(236, 168, 70, 44, 'TV', '', '.60') +
    T(18, 140, 'dashed = Wi-Fi', 'm s l') + T(302, 140, 'solid = cable', 'm s e'));
  F['dns-journey'] = fig(320, 196, 'Four steps. One: your device asks a DNS server for the address of loop.example. Two: the DNS server answers 203.0.113.10. Three: your device sends its request to that address. Four: the web server sends the page back.',
    'A name is looked up first. Only then does the request go to the address.',
    B(8, 44, 92, 46, 'Your device', 'k') + B(214, 6, 98, 44, 'DNS server', '', 'the phone book') + B(214, 86, 98, 44, 'Web server', '', '203.0.113.10') +
    A(100, 52, 212, 20) + A(212, 36, 102, 66) + A(100, 76, 212, 100) + A(212, 116, 70, 92) + N(150, 28, '1') + N(166, 58, '2') + N(160, 80, '3') + N(134, 112, '4') +
    L(8, 140, 312, 140) + N(18, 156, '1') + T(32, 156, 'where is loop.example?', 's l') + N(18, 180, '2') + T(32, 180, 'it’s at 203.0.113.10', 's l') + N(188, 156, '3') + T(202, 156, 'sends the request', 's l') + N(188, 180, '4') + T(202, 180, 'gets the page', 's l'));
  F['ip-parts'] = fig(320, 140, 'The address 192.168.1.42 with a slash 24 mask. The first three numbers, 192.168.1, name the network. The last number, 42, names the device on it.',
    'With a /24 mask, the first three numbers name the network and the last names the device.',
    B(18, 12, 204, 42, '192 . 168 . 1', 'k') + B(230, 12, 72, 42, '42', 'r') + T(120, 68, 'the network', 'b s') + T(266, 68, 'the device', 'b s') +
    T(120, 84, 'same for everything at home', 'm s') + T(266, 84, 'different for each', 'm s') +
    L(18, 100, 302, 100) + T(160, 114, '/24 = the first 24 of the 32 bits are the network', 'm s') + T(160, 129, 'devices can use .1 to .254', 'm s'));
  F.ports = fig(320, 158, 'One server with four numbered doors, called ports. Port 22 is SSH, for remote log-in. Port 53 is DNS. Port 80 is HTTP, plain web. Port 443 is HTTPS, secure web. A browser connects to port 443.',
    'An address finds the machine. A port number finds the program on it.',
    B(150, 8, 160, 142, '', 'r') + T(230, 22, 'one server', 'b s') + [['22', 'SSH: log in remotely'], ['53', 'DNS: look up names'], ['80', 'HTTP: plain web'], ['443', 'HTTPS: secure web']].map(function (p, i) {
      return B(158, 34 + i * 28, 38, 22, p[0], i === 3 ? 'k' : '') + T(202, 45 + i * 28, p[1], 's l');
    }).join('') + B(8, 106, 84, 34, 'A browser', '') + A(92, 123, 156, 131) + T(120, 112, 'port 443', 's m'));
  F['wifi-bands'] = fig(320, 136, 'Three Wi-Fi bands compared. 2.4 gigahertz reaches furthest and goes through walls best, but is slowest. 5 gigahertz is faster with a shorter reach. 6 gigahertz is fastest with the shortest reach.',
    'Lower bands reach further. Higher bands are faster up close.',
    T(121, 12, 'reach', 'b s') + T(252, 12, 'speed', 'b s') + [['2.4 GHz', 110, 42], ['5 GHz', 74, 86], ['6 GHz', 48, 120]].map(function (r, i) {
      var y = 28 + i * 34;
      return T(8, y + 10, r[0], 'b s l') + '<rect class="fb r" x="' + (176 - r[1]) + '" y="' + y + '" width="' + r[1] + '" height="20" rx="5"/><rect class="fb k" x="192" y="' + y + '" width="' + r[2] + '" height="20" rx="5"/>';
    }).join('') + L(184, 22, 184, 124, 'dash'));

  /* ── Ethical hacking ── */
  F.cia = fig(320, 170, 'A triangle with three corners. Confidentiality: only the right people can read it. Integrity: nobody has changed it. Availability: it is there when it is needed.',
    'Security protects three things. Every attack goes after at least one of them.',
    L(160, 44, 66, 118) + L(160, 44, 254, 118) + L(66, 118, 254, 118) + B(66, 8, 188, 40, 'Confidentiality', 'k', 'only the right people can read it') + B(4, 118, 138, 40, 'Integrity', '', 'nobody has changed it') + B(178, 118, 138, 40, 'Availability', '', 'there when needed'));
  F['hash-enc'] = fig(320, 160, 'Two rows. Top row, encryption: a message is locked with a key into scrambled text, and the same key turns it back. Bottom row, hashing: a message goes into a hash function and a fixed-length fingerprint comes out. There is no way back.',
    'Encryption can be undone with the key. A hash can never be turned back.',
    T(8, 12, 'Encryption: two ways', 'b s l') + B(8, 22, 78, 34, 'hello', 'r') + A(88, 33, 118, 33) + A(118, 45, 88, 45) + B(120, 22, 78, 34, 'with a key', 'k') + A(200, 33, 230, 33) + A(230, 45, 200, 45) + B(232, 22, 80, 34, 'x9$Lq2…', '') +
    T(8, 88, 'Hashing: one way only', 'b s l') + B(8, 98, 78, 34, 'hello', 'r') + A(88, 115, 118, 115) + B(120, 98, 78, 34, 'hash', 'k') + A(200, 115, 230, 115) + B(232, 98, 80, 34, '2cf24d…', '') + T(160, 148, 'no key, and no way back to the message', 'm s'));

  /* ── PC hardware ── */
  var mobo = function (quiz) {
    return '<rect class="fb r" x="60" y="6" width="200" height="200" rx="6"/>' +
      B(52, 18, 22, 86, '', '') + B(118, 30, 64, 64, '', 'k') + [0, 1, 2, 3].map(function (i) { return '<rect class="fb" x="' + (196 + i * 12) + '" y="24" width="7" height="82" rx="2"/>'; }).join('') +
      B(84, 12, 34, 12, '', '') + B(248, 46, 14, 56, '', '') + B(104, 116, 92, 12, '', '') + B(72, 144, 150, 12, '', 'k') + B(72, 166, 150, 8, '', '') + B(226, 164, 28, 34, '', '') +
      '<circle class="fb" cx="150" cy="62" r="10"/>' + T(150, 62.5, 'A', 'b s') + N(218, 116, 'B') + N(150, 122, 'C') + N(147, 150, 'D') + N(262, 110, 'E') + N(101, 32, 'F') +
      (quiz ? '' : [['A', 'CPU socket'], ['B', 'memory slots'], ['C', 'M.2 drive slot'], ['D', 'graphics card slot'], ['E', '24-pin power'], ['F', 'CPU power']].map(function (r, i) { var x = i % 2 ? 176 : 20, y = 226 + Math.floor(i / 2) * 22; return N(x, y, r[0]) + T(x + 15, y, r[1], 's l'); }).join(''));
  };
  F.mobo = fig(320, 284, 'A motherboard seen from above, with six places marked. A, the CPU socket, is near the top centre. B, four memory slots, stand to its right. C, an M.2 drive slot, lies just below the CPU. D, the long graphics card slot, runs across the lower half. E, the 24-pin power plug, is on the right edge. F, the CPU power plug, is at the top left.',
    'The main places on a motherboard. Boards differ, but the layout is always roughly this.', mobo(false));
  F['mobo-quiz'] = fig(320, 214, 'A motherboard with six places marked A to F. A is the large square near the top centre. B is the row of four tall slots to the right of it. C is the short flat slot just below A. D is the long slot across the lower half. E is the tall plug on the right edge. F is the small plug at the top left.',
    'A motherboard, with six places marked.', mobo(true));
  F.sizes = fig(320, 172, 'Three motherboard sizes drawn to scale, one inside the other. ATX is the largest at 305 by 244 millimetres. Micro-ATX is 244 by 244. Mini-ITX is the smallest at 170 by 170.',
    'The three common board sizes, to scale. A case must be big enough for the board.',
    '<rect class="fb" x="20" y="10" width="183" height="146" rx="5"/><rect class="fb r" x="20" y="10" width="146" height="146" rx="5"/><rect class="fb k" x="20" y="10" width="102" height="102" rx="5"/>' +
    T(71, 54, 'Mini-ITX', 'b on') + T(71, 70, '170 × 170 mm', 's on') + T(93, 132, 'Micro-ATX', 'b') + T(93, 146, '244 × 244', 's m') + T(250, 60, 'ATX', 'b') + T(250, 76, '305 × 244 mm', 's m') + L(206, 68, 222, 68));
  F.airflow = fig(320, 176, 'A side view of a PC case. Cool air is drawn in by fans at the front, passes over the graphics card and the CPU cooler, and is pushed out by fans at the back and the top.',
    'Cool air in at the front, warm air out at the back and top.',
    '<rect class="fb" x="60" y="20" width="200" height="140" rx="8"/>' + B(64, 40, 14, 44, '', 'r') + B(64, 96, 14, 44, '', 'r') + B(242, 44, 14, 40, '', 'r') + B(150, 22, 50, 12, '', 'r') + B(150, 52, 54, 44, 'CPU', 'k') + B(96, 112, 120, 22, 'graphics card', '') +
    A(18, 62, 58, 62, 'cool') + A(18, 118, 58, 118, 'cool') + A(84, 62, 144, 68, 'cool') + A(84, 118, 94, 122, 'cool') + A(208, 66, 240, 64, 'warm') + A(262, 64, 304, 64, 'warm') + A(176, 48, 176, 36, 'warm') + A(176, 18, 176, 4, 'warm') +
    T(30, 90, 'in', 'b s') + T(290, 84, 'out', 'b s') + T(60, 170, 'front', 's m l') + T(260, 170, 'back', 's m e'));
  var pins = function (x, y, cols, rows, c) { var s = '', i, j; for (i = 0; i < cols; i++) for (j = 0; j < rows; j++) s += '<rect class="fb ' + (c || '') + '" x="' + (x + i * 9) + '" y="' + (y + j * 9) + '" width="7" height="7" rx="1.5"/>'; return s; };
  F.plugs = fig(320, 150, 'Five power plugs. A 24-pin plug, twelve pins wide and two deep, powers the motherboard. An 8-pin plug, four wide and two deep, powers the CPU. A 6 plus 2 pin plug powers a graphics card. A 12V-2x6 plug, with twelve large pins and four small ones, powers newer graphics cards. A thin flat SATA plug powers drives.',
    'The plugs on a power supply. Each one only fits where it belongs.',
    pins(10, 10, 12, 2, 'k') + T(64, 40, '24-pin: motherboard', 's b') + pins(150, 10, 4, 2, 'r') + T(190, 40, '8-pin: CPU', 's b') + pins(250, 10, 3, 2) + pins(280, 10, 1, 2) + T(270, 40, '6+2: graphics', 's b') +
    pins(60, 76, 6, 2, 'k') + [0, 1, 2, 3].map(function (i) { return '<rect class="fb" x="' + (67 + i * 10) + '" y="96" width="5" height="4" rx="1"/>'; }).join('') + T(86, 116, '12V-2x6: newer', 's b') + T(86, 130, 'graphics cards', 's b') +
    '<path class="fb r" d="M196 78h64v10h-56v8h-8z"/>' + T(228, 116, 'SATA power:', 's b') + T(228, 130, 'drives', 's b'));

  /* ── added to earlier courses ── */
  F['git-branch'] = fig(320, 124, 'A row of commits on the main branch. A second branch splits off after the second commit, gains two commits of its own, and then merges back into main.',
    'A branch is a side road. Merging brings its commits back onto the main road.',
    L(30, 40, 290, 40, 'k') + '<path class="fl" d="M108 40 C130 40 130 88 152 88 H212 C234 88 234 40 256 40"/>' + [30, 108, 256, 290].map(function (x) { return '<circle class="fn" cx="' + x + '" cy="40" r="9"/>'; }).join('') + [152, 212].map(function (x) { return '<circle class="fb r" cx="' + x + '" cy="88" r="9"/>'; }).join('') +
    T(30, 16, 'main', 'b s') + T(182, 110, 'a feature branch', 's m') + T(256, 16, 'merge', 'b s') + T(108, 16, 'branch off', 's m'));
  F['box-model'] = fig(320, 168, 'Four boxes, one inside the other. The content is in the middle. Padding surrounds the content. The border surrounds the padding. The margin is the empty space outside the border.',
    'Every element is a box: content, then padding, then border, then margin.',
    B(10, 8, 300, 150, '', 'dash') + B(40, 32, 240, 102, '', 'r') + B(70, 54, 180, 58, 'content', 'k') + T(160, 20, 'margin: space outside', 's m') + T(160, 43, 'padding: space inside', 's') + T(160, 123, 'the border sits between them', 's m'));
  F['sql-join'] = fig(320, 150, 'Two tables side by side. Each row of the games table has a studio id. A join matches it to the row of the studios table with the same id, so each game can be shown with its studio’s name.',
    'A join lines up the rows of two tables wherever the ids match.',
    T(70, 12, 'games', 'b s') + T(250, 12, 'studios', 'b s') + [['Pixel Quest', '1'], ['Moon Miner', '2'], ['Castle Keys', '1']].map(function (r, i) { return B(8, 22 + i * 32, 92, 24, r[0], 'r') + B(102, 22 + i * 32, 30, 24, r[1], 'k'); }).join('') +
    [['1', 'Northlight'], ['2', 'Kumo Works']].map(function (r, i) { return B(196, 38 + i * 32, 30, 24, r[0], 'k') + B(228, 38 + i * 32, 84, 24, r[1], 'r'); }).join('') +
    A(134, 34, 194, 48) + A(134, 66, 194, 80) + A(134, 98, 194, 54) + T(117, 128, 'studio_id', 's m') + T(211, 112, 'id', 's m'));
  /* ── The older courses: pictures for the ideas that are hardest in words. Most are shared between Python and JavaScript, so their
        labels avoid either language's spelling. ext-zzfigs.js says which card each one sits on. ── */
  var C = function (x, y, c) { return '<circle class="fb' + (c ? ' ' + c : '') + '" cx="' + x + '" cy="' + y + '" r="8"/>'; };   // a commit, or any dot

  F['var-box'] = fig(320, 92, 'A label that says name, with an arrow pointing to a box that holds the text Ada.',
    'A variable is a name that points at a value.',
    B(40, 22, 80, 32, 'name', 'k') + A(122, 38, 196, 38) + B(198, 22, 84, 32, '"Ada"', 'r') + T(80, 72, 'the name', 's m') + T(240, 72, 'the value', 's m'));
  F['var-change'] = fig(320, 116, 'A label that says mood. A dashed line leads to an old value, sleepy, and a solid arrow leads to a new value, awake.',
    'Giving a variable a new value moves the name. The old value is let go.',
    B(24, 42, 76, 32, 'mood', 'k') + B(196, 10, 100, 30, '"sleepy"', 'dash') + B(196, 76, 100, 30, '"awake"', 'r') + L(102, 52, 194, 28, 'dash') + A(102, 64, 194, 88) + T(140, 28, 'before', 's m') + T(140, 90, 'now', 's m'));
  F['if-flow'] = fig(320, 166, 'A test at the top with two ways out. When it is true, a block of code runs and then the program carries on. When it is false, the block is skipped and the program carries on.',
    'When the test is false, the block is skipped, and the program carries on underneath.',
    B(110, 6, 100, 30, 'the test', 'k') + A(132, 36, 96, 66) + T(98, 48, 'true', 's m') + B(20, 68, 130, 32, 'the block runs', 'r') + A(96, 100, 140, 126) + A(196, 36, 196, 126) + T(216, 80, 'false', 's m') + B(95, 128, 140, 30, 'the rest carries on', ''));
  F['elif-ladder'] = fig(320, 178, 'Three rows. The first test, if true, runs its block. If false, the second test is tried, and if that is true its block runs. If both are false, the last block runs.',
    'The tests are tried in order. The first one that’s true wins, and the rest are skipped.',
    [['first test', 'k'], ['second test', 'k'], ['otherwise', 'dash']].map(function (r, i) { var y = 8 + i * 58; return B(20, y, 110, 30, r[0], r[1]) + A(132, y + 15, 196, y + 15) + (i < 2 ? T(164, y + 5, 'true', 's m') + A(75, y + 30, 75, y + 56) + T(98, y + 43, 'false', 's m') : '') + B(198, y, 100, 30, 'its block', 'r'); }).join(''));
  F['for-loop'] = fig(320, 126, 'Three values in a row: 1, 2 and 3. The middle one is highlighted, and an arrow leads from it down to a box that says the block runs.',
    'A for loop hands its block one value at a time, and stops when they run out.',
    T(160, 10, 'each value in turn', 's m') + B(60, 22, 44, 30, '1', 'r') + B(138, 22, 44, 30, '2', 'k') + B(216, 22, 44, 30, '3', 'r') + A(106, 37, 136, 37) + A(184, 37, 214, 37) + A(160, 54, 160, 84) + B(95, 86, 130, 30, 'the block runs', 'r'));
  F['while-loop'] = fig(320, 122, 'A test at the top. When it is true, the block runs and an arrow leads back up to the test. When it is false, an arrow leads away to carry on.',
    'A while loop tests, runs its block, and tests again. It ends the first time the test is false.',
    B(90, 8, 100, 30, 'the test', 'k') + A(140, 38, 140, 72) + T(160, 55, 'true', 's m') + B(80, 74, 120, 30, 'the block runs', 'r') + L(80, 89, 46, 89) + L(46, 89, 46, 23) + A(46, 23, 88, 23) + A(192, 23, 236, 23) + T(214, 12, 'false', 's m') + B(238, 8, 76, 30, 'carry on', ''));
  F['list-index'] = fig(320, 88, 'Four boxes in a row holding apple, pear, plum and fig. Above them are their positions: 0, 1, 2 and 3.',
    'Positions count from 0, so the last of four items is at position 3.',
    ['apple', 'pear', 'plum', 'fig'].map(function (t, i) { return T(60 + i * 67, 12, String(i), 's m b') + B(30 + i * 67, 24, 60, 30, t, i === 3 ? 'k' : 'r'); }).join('') + T(160, 72, 'four items, positions 0 to 3', 's m'));
  F['func-call'] = fig(320, 150, 'A call, double of 4, sends the value 4 into a function. Inside, n is 4, and the function works out n times 2. The answer, 8, comes back to where the call was.',
    'A call sends values in. The function works with them, and return sends one answer back.',
    T(58, 10, 'the call', 's m') + B(10, 20, 96, 30, 'double(4)', 'r mono') + A(108, 35, 138, 35) + B(140, 8, 172, 98, '', 'dash') + T(226, 22, 'inside the function', 's m') + B(158, 34, 136, 26, 'n is 4', 'r') + B(158, 68, 136, 26, 'returns n * 2', 'r') +
    A(140, 98, 108, 112) + B(10, 100, 96, 30, '8', 'k') + T(58, 142, 'the answer comes back', 's m'));
  F['dict-keys'] = fig(320, 122, 'Three rows. In each, a label points to a value: Ann to 31, Bo to 27, and Cy to 45.',
    'Each value is found by its label, not by its position.',
    T(90, 10, 'label', 's m') + T(230, 10, 'value', 's m') + [['"Ann"', '31'], ['"Bo"', '27'], ['"Cy"', '45']].map(function (r, i) { var y = 22 + i * 32; return B(40, y, 100, 24, r[0], 'k') + A(142, y + 12, 188, y + 12) + B(190, y, 80, 24, r[1], 'r'); }).join(''));
  F['slice'] = fig(320, 98, 'Four boxes holding Mon, Tue, Wed and Thu. The gaps between them are numbered 0 to 4. A slice from 1 up to 3 covers Tue and Wed.',
    'A slice starts at its first number, and stops just before its second.',
    ['Mon', 'Tue', 'Wed', 'Thu'].map(function (t, i) { return B(30 + i * 66, 28, 60, 30, t, i === 1 || i === 2 ? 'k' : 'r'); }).join('') + [0, 1, 2, 3, 4].map(function (i) { return T(27 + i * 66, 14, String(i), 's m b'); }).join('') +
    L(94, 68, 224, 68, 'k') + T(159, 84, 'from 1, up to 3', 's m'));
  F['class-objects'] = fig(320, 136, 'A dashed box labelled Dog, the blueprint. Arrows lead from it to two solid boxes, each an object with its own name: Rex and Fido.',
    'A class is written once. Every object made from it has values of its own.',
    B(100, 6, 120, 40, 'Dog', 'dash', 'the blueprint') + A(132, 48, 92, 84) + A(188, 48, 228, 84) + B(30, 86, 110, 40, 'name: Rex', 'r', 'an object') + B(180, 86, 110, 40, 'name: Fido', 'r', 'an object'));
  F['call-stack'] = fig(320, 164, 'Four calls stacked up. Countdown of 3 is at the bottom, then 2, then 1, with countdown of 0 on top. Calls pile upwards, and answers come back downwards.',
    'Each call waits underneath the one it made. The last call finishes first, and the answers come back down.',
    ['countdown(3)', 'countdown(2)', 'countdown(1)', 'countdown(0)'].map(function (t, i) { return B(92, 124 - i * 36, 136, 28, t, (i === 3 ? 'k' : 'r') + ' mono'); }).join('') +
    A(70, 150, 70, 20) + T(40, 80, 'each call', 's m') + T(40, 94, 'waits', 's m') + A(250, 20, 250, 150) + T(284, 80, 'answers', 's m') + T(284, 94, 'come back', 's m'));
  F['binary-search'] = fig(320, 134, 'A sorted row of eight numbers, searched for 23 in three steps. Step 1 looks at the middle, 17, and keeps the right half. Step 2 looks at 31, and keeps the left part. Step 3 finds 23.',
    'Each look at the middle throws away half of what’s left.',
    (function () {
      var nums = ['3', '8', '12', '17', '23', '31', '40', '52'], row = function (y, from, to, mid, n) { var out = N(14, y + 12, n), i; for (i = from; i <= to; i++) out += B(30 + i * 35, y, 31, 24, nums[i], i === mid ? 'k' : 'r'); return out; };
      return row(8, 0, 7, 3, '1') + row(52, 4, 7, 5, '2') + row(96, 4, 4, 4, '3') + T(118, 64, 'too small: go right', 's m') + T(118, 108, 'too big: go left', 's m') + T(232, 108, 'found', 's m b');
    })());
  F['stack-queue'] = fig(320, 144, 'On the left, a stack: three items piled up, with things going in and coming out at the top. On the right, a queue: three items in a line, going in at the back and coming out at the front.',
    'A stack hands back the newest item first. A queue hands back the oldest.',
    B(40, 96, 70, 24, 'a', 'r') + B(40, 70, 70, 24, 'b', 'r') + B(40, 44, 70, 24, 'c', 'k') + A(58, 12, 58, 42) + T(40, 24, 'in', 's m') + A(92, 42, 92, 12) + T(112, 24, 'out', 's m') + T(75, 134, 'a stack', 's b') +
    B(170, 70, 40, 24, 'a', 'k') + B(212, 70, 40, 24, 'b', 'r') + B(254, 70, 40, 24, 'c', 'r') + A(318, 82, 298, 82) + T(306, 66, 'in', 's m') + A(168, 82, 148, 82) + T(158, 66, 'out', 's m') + T(232, 134, 'a queue', 's b'));
  F['big-o'] = fig(320, 150, 'A chart of work against the number of items. One line rises steadily: a single loop. Another curves steeply upwards: a loop inside a loop.',
    'Double the items, and one loop does twice the work. A loop inside a loop does four times as much.',
    L(40, 122, 304, 122) + L(40, 122, 40, 10) + L(40, 122, 296, 84, 'cool') + '<path class="fl warm" d="M40 122 Q 190 120 270 14"/>' + T(262, 74, 'one loop', 's m') + T(206, 22, 'a loop in a loop', 's m') + T(172, 138, 'number of items', 's m') + T(62, 8, 'steps', 's m'));

  /* SQL */
  F['sql-table'] = fig(320, 132, 'A table called games with three columns, title, genre and price, and three rows of data.',
    'A table is rows and columns. SELECT chooses the columns, and WHERE chooses the rows.',
    T(186, 8, 'columns', 's m') + T(30, 84, 'rows', 's m') + [['title', 'genre', 'price'], ['Pixel Quest', 'Adventure', '20'], ['Moon Miner', 'Puzzle', '10'], ['Sky Racer', 'Racing', '25']].map(function (r, i) {
      var y = 18 + i * 27, c = i ? 'r' : 'k'; return B(60, y, 108, 24, r[0], c) + B(170, y, 84, 24, r[1], c) + B(256, y, 56, 24, r[2], c); }).join(''));
  F['sql-group'] = fig(320, 148, 'Five rows on the left, three marked Puzzle and two marked Racing. Arrows gather them into two rows on the right: Puzzle with a count of 3, and Racing with a count of 2.',
    'GROUP BY gathers the rows that share a value, and the count is worked out for each pile.',
    ['Puzzle', 'Racing', 'Puzzle', 'Racing', 'Puzzle'].map(function (t, i) { var p = t === 'Puzzle'; return B(14, 8 + i * 26, 96, 22, t, p ? 'k' : 'r') + A(112, 19 + i * 26, 198, p ? 44 + i * 2 : 92 + i * 2); }).join('') +
    B(200, 36, 78, 26, 'Puzzle', 'k') + B(280, 36, 32, 26, '3', '') + B(200, 88, 78, 26, 'Racing', 'r') + B(280, 88, 32, 26, '2', '') + T(256, 132, 'one row for each group', 's m'));
  F['sql-left-join'] = fig(320, 164, 'The games table has Pixel Quest, with studio 1, and Block Party, with no studio. The studios table has studio 1, Northlight. The result keeps both games: Pixel Quest beside Northlight, and Block Party beside NULL.',
    'A LEFT JOIN keeps every row of the first table. Where nothing matches, the gap is filled with NULL.',
    T(70, 10, 'games', 's b') + T(250, 10, 'studios', 's b') + B(8, 20, 92, 24, 'Pixel Quest', 'r') + B(102, 20, 30, 24, '1', 'k') + B(8, 48, 92, 24, 'Block Party', 'r') + B(102, 48, 30, 24, '', 'dash') +
    B(196, 20, 30, 24, '1', 'k') + B(228, 20, 84, 24, 'Northlight', 'r') + A(134, 32, 194, 32) + T(160, 94, 'the result keeps both games', 's m') +
    B(40, 106, 118, 22, 'Pixel Quest', 'r') + B(160, 106, 118, 22, 'Northlight', 'r') + B(40, 132, 118, 22, 'Block Party', 'r') + B(160, 132, 118, 22, 'NULL', 'dash'));
  F['sql-window'] = fig(320, 146, 'Four games listed with their genre and a number. The two Puzzle games are numbered 1 and 2, and then the two Racing games are numbered 1 and 2 again.',
    'A window function adds a column and keeps every row. PARTITION BY makes the numbering start again for each group.',
    T(75, 8, 'title', 's m') + T(172, 8, 'genre', 's m') + T(232, 8, 'n', 's m') + [['Moon Miner', 'Puzzle', '1'], ['Castle Keys', 'Puzzle', '2'], ['Turbo Lane', 'Racing', '1'], ['Sky Racer', 'Racing', '2']].map(function (r, i) {
      var y = 18 + i * 26 + (i > 1 ? 14 : 0); return B(20, y, 110, 22, r[0], 'r') + B(132, y, 80, 22, r[1], 'r') + B(214, y, 36, 22, r[2], 'k'); }).join('') + L(20, 71, 250, 71, 'dash') + T(286, 71, 'starts', 's m') + T(286, 84, 'again', 's m'));
  F['sql-fk'] = fig(320, 116, 'A game whose studio id is 2 points to the studio with id 2. A new game whose studio id is 9 points to nothing, because there is no studio 9, and it is refused.',
    'A foreign key must point at a row that exists. The database refuses anything else.',
    B(10, 12, 100, 24, 'Moon Miner', 'r') + B(112, 12, 30, 24, '2', 'k') + A(144, 24, 196, 24) + B(198, 12, 30, 24, '2', 'k') + B(230, 12, 82, 24, 'Kumo Works', 'r') +
    B(10, 60, 100, 24, 'New Game', 'r') + B(112, 60, 30, 24, '9', 'k') + A(144, 72, 196, 72, 'dash') + B(198, 60, 114, 24, 'no studio 9', 'dash') + T(160, 102, 'so the second insert is refused', 's m'));
  F['sql-index'] = fig(320, 132, 'On the left, with no index, every row of a table is read to find one. On the right, an index of sorted years leads straight to the one row wanted.',
    'Without an index, the database reads every row. With one, it looks the value up, as you would in the back of a book.',
    T(80, 8, 'no index: read every row', 's m') + [0, 1, 2, 3, 4, 5].map(function (i) { return B(30, 18 + i * 17, 100, 13, '', i === 4 ? 'k' : 'r'); }).join('') + A(16, 20, 16, 116) +
    T(240, 8, 'an index: go straight there', 's m') + ['1996', '1998', '2001', '2004'].map(function (t, i) { return B(180, 22 + i * 24, 50, 20, t, i === 2 ? 'k' : 'r'); }).join('') + A(232, 80, 262, 80) + B(264, 68, 48, 24, 'row', 'k'));
  F['sql-txn'] = fig(320, 132, 'BEGIN leads to some changes. From there, COMMIT keeps them for good, and ROLLBACK leaves the data as if they were never made.',
    'Inside a transaction, changes wait. COMMIT keeps all of them, and ROLLBACK throws all of them away.',
    B(8, 50, 70, 30, 'BEGIN', 'k') + A(80, 65, 106, 65) + B(108, 50, 90, 30, 'changes', 'r') + A(200, 58, 228, 30) + A(200, 72, 228, 102) + B(230, 8, 82, 30, 'COMMIT', '') + T(271, 48, 'kept for good', 's m') + B(230, 88, 82, 30, 'ROLLBACK', 'dash') + T(271, 126, 'as if never made', 's m'));
  F['sql-order'] = fig(320, 110, 'Six steps in the order a database runs them: FROM, WHERE, GROUP BY, HAVING, SELECT, and last ORDER BY.',
    'The database works in this order, however the query is written. That’s why WHERE can’t see a name made in SELECT.',
    ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY'].map(function (t, i) { var x = 26 + (i % 3) * 100, y = 14 + Math.floor(i / 3) * 48; return B(x, y, 78, 28, t, i === 4 ? 'k' : 'r') + N(x, y, String(i + 1)) + (i % 3 < 2 ? A(x + 80, y + 14, x + 98, y + 14) : ''); }).join('') + T(160, 100, 'the order it runs in', 's m'));

  /* HTML and CSS */
  F['html-tree'] = fig(320, 168, 'A tree. At the top is html, which holds body. Body holds a heading, a paragraph and a list. The list holds two list items.',
    'Tags sit inside tags, so a page is a tree. The browser reads it from the top down.',
    B(130, 4, 60, 24, 'html', 'k') + L(160, 28, 160, 40) + B(130, 40, 60, 24, 'body', 'r') + L(160, 64, 160, 76) + L(60, 76, 250, 76) + L(60, 76, 60, 88) + L(160, 76, 160, 88) + L(250, 76, 250, 88) +
    B(30, 88, 60, 24, 'h1', 'r') + B(130, 88, 60, 24, 'p', 'r') + B(220, 88, 60, 24, 'ul', 'r') + L(250, 112, 250, 124) + L(215, 124, 285, 124) + L(215, 124, 215, 136) + L(285, 124, 285, 136) + B(188, 136, 54, 24, 'li', 'r') + B(258, 136, 54, 24, 'li', 'r'));
  F['tag-anatomy'] = fig(320, 76, 'A link written out: an opening a tag with an href attribute, then the word Menu, then a closing a tag. The opening tag, the content and the closing tag are each labelled.',
    'An element is an opening tag, its content and a closing tag. Attributes go inside the opening tag.',
    T(110, 8, 'an attribute: a name and its value', 's m') + L(54, 18, 168, 18, 'dash') + T(100, 30, '<a href="menu.html">', 'mono b') + T(204, 30, 'Menu', 'mono b') + T(274, 30, '</a>', 'mono b') +
    L(28, 44, 172, 44, 'k') + T(100, 58, 'opening tag', 's m') + L(188, 44, 220, 44, 'k') + T(204, 58, 'content', 's m') + L(258, 44, 290, 44, 'k') + T(274, 58, 'closing tag', 's m'));
  F['css-rule'] = fig(320, 76, 'A rule: h1, then curly brackets holding color, a colon, purple and a semicolon. The h1 is labelled selector, color is labelled property, and purple is labelled value.',
    'The selector says which elements. Each declaration says what to change, and what to change it to.',
    T(160, 8, 'one declaration', 's m') + L(100, 18, 222, 18, 'dash') + T(46, 30, 'h1', 'mono b') + T(74, 30, '{', 'mono b') + T(124, 30, 'color:', 'mono b') + T(194, 30, 'purple;', 'mono b') + T(244, 30, '}', 'mono b') +
    L(32, 44, 60, 44, 'k') + T(46, 58, 'selector', 's m') + L(100, 44, 148, 44, 'k') + T(124, 58, 'property', 's m') + L(166, 44, 222, 44, 'k') + T(194, 58, 'value', 's m'));
  F['flex-axes'] = fig(320, 132, 'A row of three boxes inside a dashed container. One arrow runs along the row, labelled main axis. Another runs down the side, labelled cross axis.',
    'A flex row has two directions. justify-content spreads the boxes along the row, and align-items lines them up across it.',
    B(34, 8, 270, 66, '', 'dash') + B(46, 22, 60, 38, '1', 'r') + B(118, 22, 60, 38, '2', 'r') + B(190, 22, 60, 38, '3', 'r') + A(34, 90, 304, 90) + T(169, 104, 'main axis: justify-content', 's m') + A(16, 8, 16, 74) + T(96, 122, 'cross axis, down the side: align-items', 's m l'));
  F['grid-lines'] = fig(320, 136, 'Four boxes laid out as two columns and two rows inside a dashed container, with a gap between them. Each column is one share of the width.',
    'A grid is set on the parent. Each fr is one share of the width, and the gap is the space between cells.',
    B(20, 6, 280, 96, '', 'dash') + B(28, 14, 128, 36, '1', 'r') + B(164, 14, 128, 36, '2', 'r') + B(28, 58, 128, 36, '3', 'r') + B(164, 58, 128, 36, '4', 'r') + L(28, 112, 156, 112, 'k') + T(92, 126, '1fr', 's m mono') + L(164, 112, 292, 112, 'k') + T(228, 126, '1fr', 's m mono') + T(160, 126, 'gap', 's m'));
  F['specificity'] = fig(320, 132, 'Three steps going up: a tag selector, then a class selector, then an id selector at the top. An arrow underneath points towards the stronger end.',
    'When two rules disagree, the more specific selector wins. An id beats a class, and a class beats a tag.',
    B(20, 66, 84, 38, 'p', 'r', 'a tag') + B(118, 38, 84, 38, '.sale', 'r', 'a class') + B(216, 10, 84, 38, '#top', 'k', 'an id') + A(20, 116, 300, 116) + T(262, 126, 'stronger', 's m'));
  F['position-abs'] = fig(320, 132, 'A card with a small Sale badge in its top left corner. Marks show the badge’s distance from the top and from the left of the card.',
    'An absolute element is placed against the nearest parent that has position: relative.',
    B(40, 8, 240, 96, '', 'r') + B(64, 28, 62, 24, 'Sale', 'k') + L(95, 8, 95, 28, 'k') + T(112, 18, 'top', 's m') + L(40, 40, 64, 40, 'k') + T(52, 60, 'left', 's m') + T(160, 86, 'the card is the reference point', 's m') + T(160, 120, 'position: relative on the card, absolute on the badge', 's m'));
  F['media-query'] = fig(320, 138, 'On the left, a narrow phone screen with three boxes stacked in a column. On the right, a wide screen with the same three boxes side by side.',
    'A media query changes the rules when the screen passes a certain width, so one page suits a phone and a desk.',
    B(30, 6, 70, 106, '', 'dash') + [0, 1, 2].map(function (i) { return B(38, 14 + i * 32, 54, 26, String(i + 1), 'r'); }).join('') + T(65, 126, 'narrow: stacked', 's m') +
    B(140, 26, 172, 66, '', 'dash') + [0, 1, 2].map(function (i) { return B(149 + i * 53, 38, 47, 42, String(i + 1), 'r'); }).join('') + T(226, 106, 'wide: side by side', 's m'));

  /* React */
  F['react-tree'] = fig(320, 138, 'A tree of components. App is at the top. Under it are Header and Menu, and under Menu are two Dish components.',
    'A page is a tree of components. Each one is a function that returns what to draw.',
    B(120, 4, 80, 26, 'App', 'k') + L(160, 30, 160, 42) + L(85, 42, 235, 42) + L(85, 42, 85, 54) + L(235, 42, 235, 54) + B(40, 54, 90, 26, 'Header', 'r') + B(190, 54, 90, 26, 'Menu', 'r') +
    L(235, 80, 235, 92) + L(194, 92, 276, 92) + L(194, 92, 194, 104) + L(276, 92, 276, 104) + B(158, 104, 72, 26, 'Dish', 'r') + B(240, 104, 72, 26, 'Dish', 'r'));
  F['react-props'] = fig(320, 122, 'A Menu component at the top hands a name down to each of two Dish components: Soup to one, and Pie to the other.',
    'Props are handed down from parent to child, like the arguments of a function.',
    B(100, 4, 120, 30, 'Menu', 'k') + A(134, 36, 86, 74) + A(186, 36, 234, 74) + T(60, 52, 'name="Soup"', 's m mono') + T(262, 52, 'name="Pie"', 's m mono') + B(20, 76, 120, 38, 'Dish', 'r', 'shows Soup') + B(180, 76, 120, 38, 'Dish', 'r', 'shows Pie'));
  F['react-state'] = fig(320, 132, 'A cycle of four steps. One, a press. Two, the setter is called. Three, React runs the component again. Four, the screen updates, ready for the next press.',
    'State changes go through the setter. That tells React to run the component again, and to update the screen.',
    B(24, 12, 116, 30, 'a press', 'r') + B(184, 12, 116, 30, 'the setter runs', 'k') + B(184, 88, 116, 30, 'component runs', 'r') + B(24, 88, 116, 30, 'screen updates', 'r') +
    A(142, 27, 182, 27) + A(242, 44, 242, 86) + A(182, 103, 142, 103) + A(82, 86, 82, 44) + N(24, 12, '1') + N(184, 12, '2') + N(184, 88, '3') + N(24, 88, '4'));
  F['react-effect'] = fig(320, 92, 'Three steps in a row. First the component runs, then the screen is updated, and last of all the effect runs.',
    'An effect runs after the screen has been drawn, which makes it the place for saving, fetching and timers.',
    B(8, 12, 92, 38, 'component', 'r', 'runs') + A(102, 31, 112, 31) + B(114, 12, 92, 38, 'screen', 'r', 'is updated') + A(208, 31, 218, 31) + B(220, 12, 92, 38, 'effect', 'k', 'runs last') + T(160, 74, 'and again, when something in its list changes', 's m'));
  F['react-lift'] = fig(320, 134, 'App, at the top, holds the count. An arrow leads down to one Button, carrying the count. An arrow leads up from another Button, carrying a call to onLike.',
    'State lives in the parent that both children share. Data goes down as props, and events come up as function calls.',
    B(90, 4, 140, 38, 'App', 'k', 'holds the count') + B(20, 90, 120, 34, 'Button', 'r') + B(180, 90, 120, 34, 'Button', 'r') + A(124, 44, 84, 88) + T(74, 62, 'count', 's m mono') + A(236, 88, 196, 44) + T(250, 62, 'onLike()', 's m mono'));

  /* Git */
  F['git-areas'] = fig(320, 96, 'Three places in a row: your folder, the staging area and the history. Git add moves changes from the folder to staging, and git commit moves them from staging into the history.',
    'Saving takes two steps. git add chooses what goes into the next commit, and git commit records it.',
    B(4, 10, 92, 40, 'your folder', 'r', 'edits') + B(114, 10, 92, 40, 'staging', 'r', 'chosen changes') + B(224, 10, 92, 40, 'history', 'k', 'commits') + A(98, 30, 112, 30) + A(208, 30, 222, 30) + T(105, 70, 'git add', 's m mono') + T(215, 70, 'git commit', 's m mono') + L(105, 36, 105, 60, 'dash') + L(215, 36, 215, 60, 'dash'));
  F['git-remote'] = fig(320, 112, 'Your computer on the left and GitHub on the right. Push sends commits from your computer to GitHub, and pull brings commits back the other way.',
    'push sends your commits up. pull brings other people’s commits down.',
    B(8, 22, 124, 50, 'your computer', 'r', 'the repository') + B(188, 22, 124, 50, 'GitHub', 'k', 'a copy online') + A(134, 36, 186, 36) + T(160, 26, 'push', 's m mono') + A(186, 60, 134, 60) + T(160, 72, 'pull', 's m mono') + T(160, 100, 'clone makes the first copy', 's m'));
  F['git-merge'] = fig(320, 108, 'Two lines of commits. Main runs along the top. A branch called hot leaves it, gains two commits, and joins it again at a merge commit.',
    'A merge commit has two parents. It joins the work of both branches.',
    L(48, 30, 102, 30) + L(118, 30, 272, 30) + L(116, 36, 154, 74) + L(168, 80, 212, 80) + L(226, 74, 274, 36) + C(40, 30, 'r') + C(110, 30, 'r') + C(160, 80, 'r') + C(220, 80, 'r') + C(280, 30, 'k') + T(40, 10, 'main', 's b') + T(190, 98, 'hot', 's b') + T(280, 10, 'merge', 's m'));
  F['git-rebase'] = fig(320, 128, 'Before: main has three commits, and your commit hangs off the second. After a rebase: your commit sits after main’s third commit, in one straight line.',
    'Rebase lifts your commits off, and replays them on top of the latest main.',
    L(48, 24, 92, 24) + L(108, 24, 152, 24) + L(105, 30, 134, 52) + C(40, 24, 'r') + C(100, 24, 'r') + C(160, 24, 'r') + C(140, 58, 'k') + T(250, 24, 'before', 's m') + T(190, 60, 'yours', 's m') +
    L(48, 100, 92, 100) + L(108, 100, 152, 100) + L(168, 100, 212, 100) + C(40, 100, 'r') + C(100, 100, 'r') + C(160, 100, 'r') + C(220, 100, 'k') + T(276, 100, 'after', 's m') + T(220, 118, 'yours', 's m'));

  /* Next.js and Cloudflare */
  F['next-routes'] = fig(320, 122, 'Three files and the address each one answers. App page js answers the home address. App about page js answers slash about. App blog id page js answers any address such as slash blog slash 42.',
    'Each folder under app is part of an address, and its page.js is what shows there.',
    [['app/page.js', '/'], ['app/about/page.js', '/about'], ['app/blog/[id]/page.js', '/blog/42']].map(function (r, i) { var y = 8 + i * 38; return B(4, y, 182, 26, r[0], 'r mono') + A(188, y + 13, 222, y + 13) + B(224, y, 92, 26, r[1], 'k mono'); }).join(''));
  F['next-sides'] = fig(320, 118, 'Two boxes. On the server, a component fetches data and reads secrets. In the browser, a component holds state and responds to presses. The server sends the page across as HTML.',
    'A component runs on the server unless its file begins with use client. Only a client component can hold state, or respond to a press.',
    B(8, 8, 136, 74, '', 'r') + T(76, 24, 'on the server', 'b') + T(76, 44, 'fetches data', 's m') + T(76, 60, 'reads secrets', 's m') + A(146, 45, 174, 45) + T(160, 34, 'HTML', 's m') +
    B(176, 8, 136, 74, '', 'r') + T(244, 24, 'in the browser', 'b') + T(244, 44, 'holds state', 's m') + T(244, 60, 'responds to presses', 's m') + T(76, 100, 'Server Component', 's b') + T(244, 100, 'Client Component', 's b'));
  F['cf-edge'] = fig(320, 100, 'A visitor sends a request to a Worker, which runs near the visitor and answers. A dashed arrow shows that the request only goes on to your own site if it needs to.',
    'A Worker runs in a data centre near each visitor, and can answer before the request travels to your own server.',
    B(4, 22, 78, 40, 'visitor', 'r') + A(84, 42, 112, 42) + B(114, 16, 96, 52, 'Worker', 'k', 'near the visitor') + A(212, 42, 240, 42, 'dash') + B(242, 22, 74, 40, 'your site', 'r') + T(226, 84, 'only if it needs to', 's m'));
  F['url-parts'] = fig(320, 72, 'An address split into four labelled parts: https, the protocol. Loop dot dev, the host. Slash teas, the path. And question mark size equals 2, the query.',
    'A Worker reads the path to choose a route, and the query for the details.',
    T(52, 20, 'https://', 'mono b') + T(124, 20, 'loop.dev', 'mono b') + T(196, 20, '/teas', 'mono b') + T(262, 20, '?size=2', 'mono b') +
    L(22, 34, 82, 34, 'k') + T(52, 48, 'protocol', 's m') + L(94, 34, 154, 34, 'k') + T(124, 48, 'host', 's m') + L(176, 34, 216, 34, 'k') + T(196, 48, 'path', 's m') + L(234, 34, 290, 34, 'k') + T(262, 48, 'query', 's m'));

  /* SQL Server and Excel */
  F['try-catch'] = fig(320, 136, 'BEGIN TRY leads to the changes. If all of them work, COMMIT follows. If one fails, control jumps to the CATCH block, where ROLLBACK undoes the rest.',
    'If any statement in the TRY block fails, control jumps to CATCH, where the half-finished work is rolled back.',
    B(10, 8, 110, 30, 'BEGIN TRY', 'k') + A(65, 38, 65, 60) + B(10, 62, 110, 30, 'the changes', 'r') + A(122, 70, 198, 40) + T(150, 44, 'all worked', 's m') + B(200, 16, 110, 30, 'COMMIT', '') + A(122, 84, 198, 106) + T(148, 108, 'one failed', 's m') + B(200, 88, 110, 38, 'ROLLBACK', 'dash', 'in the CATCH block'));
  F['xl-refs'] = fig(320, 130, 'Two columns of formulas, each copied down three rows. On the left every reference changes with its row. On the right, the reference with dollar signs stays on the same cell in every row.',
    'Copied down, an ordinary reference moves with its row. A reference with dollar signs stays where it is.',
    T(79, 10, 'ordinary', 's b') + T(241, 10, 'pinned with $', 's b') + [2, 3, 4].map(function (n, i) { var y = 22 + i * 30; return B(14, y, 130, 24, '=B' + n + '*C' + n, 'r mono') + B(176, y, 130, 24, '=B' + n + '*$F$1', 'r mono') + (i < 2 ? A(79, y + 24, 79, y + 30) + A(241, y + 24, 241, y + 30) : ''); }).join('') + T(160, 120, 'the same formula, copied down', 's m'));
  F['xl-lookup'] = fig(320, 112, 'The word Jam is looked for in a column holding Tea, Jam and Milk. It is found in the second row, and the answer, 2, is taken from the second row of a column of prices.',
    'XLOOKUP finds a value in one column, and hands back what sits beside it in another.',
    B(6, 34, 58, 24, 'Jam', 'k') + A(66, 46, 98, 46) + ['Tea', 'Jam', 'Milk'].map(function (t, i) { return B(100, 8 + i * 26, 70, 22, t, i === 1 ? 'k' : 'r'); }).join('') + A(172, 45, 198, 45) + ['3', '2', '1.5'].map(function (t, i) { return B(200, 8 + i * 26, 50, 22, t, i === 1 ? 'k' : 'r'); }).join('') +
    A(252, 45, 282, 45) + T(298, 45, '2', 'b') + T(35, 98, 'find this', 's m') + T(135, 98, 'look here', 's m') + T(232, 98, 'answer from here', 's m'));

  /* ── Git, Level 3 ── */
  F['git-reflog'] = fig(320, 104, 'A row of six commits. The branch main now points at the third. The last three are drawn with dashed outlines: no branch points at them, and they are still in the repository. The reflog entry HEAD@{1} points at the sixth, where main was before the reset.',
    'A reset moves the branch. The commits it leaves behind stay put, and the reflog knows where they are.',
    L(48, 34, 82, 34) + L(98, 34, 132, 34) + L(148, 34, 182, 34, 'dash') + L(198, 34, 232, 34, 'dash') + L(248, 34, 282, 34, 'dash') + C(40, 34, 'r') + C(90, 34, 'r') + C(140, 34, 'k') + C(190, 34, 'dash') + C(240, 34, 'dash') + C(290, 34, 'dash') +
    T(140, 12, 'main', 's b') + T(240, 12, 'out of sight, not deleted', 's m') + A(140, 62, 140, 46) + A(290, 62, 290, 46) + T(140, 72, 'HEAD@{0}', 's mono') + T(286, 72, 'HEAD@{1}', 's mono') + T(160, 94, 'the reflog: everywhere HEAD has been', 's m'));
  F['git-bisect'] = fig(320, 112, 'A row of eight commits, the oldest marked good and the newest marked bad. Test 1 is the fourth commit, and it’s good. Test 2 is the sixth, and it’s bad. Test 3 is the fifth, and it’s bad, so the fifth is the first bad commit.',
    'Each test rules out half of the commits still under suspicion.',
    L(32, 34, 289, 34) + [24, 63, 102, 141, 180, 219, 258, 297].map(function (x, i) { return C(x, 34, i === 4 ? 'k' : 'r'); }).join('') + T(24, 12, 'good', 's b') + T(297, 12, 'bad', 's b') +
    N(141, 60, '1') + N(219, 60, '2') + N(180, 60, '3') + T(141, 78, 'good', 's m') + T(219, 78, 'bad', 's m') + T(180, 78, 'bad', 's m') + T(160, 100, 'the first bad commit, found in 3 tests', 's m'));
  F['git-amend'] = fig(320, 112, 'Before: two commits, the second with the message Add scnoes. After an amend: the first commit is unchanged, and a new second commit with the message Add scones has taken the old one’s place. The old commit is still there, off to one side, with no branch pointing at it.',
    'Amend doesn’t edit a commit. It makes a new one, and moves the branch to it.',
    L(58, 24, 112, 24) + C(50, 24, 'r') + C(120, 24, 'r') + T(136, 24, 'Add scnoes', 's mono l') + T(304, 24, 'before', 's m e') +
    L(58, 88, 112, 88) + L(57, 83, 113, 63, 'dash') + C(50, 88, 'r') + C(120, 88, 'k') + C(120, 60, 'dash') + T(136, 88, 'Add scones', 's mono l') + T(304, 88, 'after', 's m e') + T(136, 60, 'the old one, left behind', 's m l'));
  F['git-squash'] = fig(320, 96, 'Three small commits called wip, more and oops on the left. An arrow labelled squash leads to a single commit on the right, called Add the cakes list.',
    'Squashing keeps every change and drops the save points.',
    L(32, 36, 52, 36) + L(68, 36, 88, 36) + C(24, 36, 'r') + C(60, 36, 'r') + C(96, 36, 'r') + T(24, 58, 'wip', 's mono m') + T(60, 58, 'more', 's mono m') + T(96, 58, 'oops', 's mono m') +
    A(114, 36, 158, 36) + T(136, 24, 'squash', 's m') + C(174, 36, 'k') + T(188, 36, 'Add the cakes list', 's mono l') + T(160, 84, 'the same changes, told as one commit', 's m'));
  F['git-fork'] = fig(320, 152, 'Three boxes. Top left is the original project, loop/cafe, known as upstream. Top right is your fork, you/cafe, known as origin. Below is your computer, holding the clone. The fork is copied from the original. Your computer fetches from upstream and pushes to origin. A pull request offers work from the fork back to the original.',
    'You fetch from the original, push to your fork, and offer your work with a pull request.',
    B(8, 24, 112, 44, 'loop/cafe', 'r', 'the original') + B(200, 24, 112, 44, 'you/cafe', 'k', 'your fork') + T(64, 12, 'upstream', 's b') + T(256, 12, 'origin', 's b') +
    A(122, 38, 198, 38) + T(160, 28, 'fork', 's m') + A(198, 56, 122, 56) + T(160, 66, 'pull request', 's m') +
    B(104, 106, 112, 40, 'your computer', 'r', 'the clone') + A(64, 70, 122, 104) + A(198, 104, 256, 70) + T(54, 92, 'fetch', 's m mono') + T(266, 92, 'push', 's m mono'));

  /* ── Excel and SQL Server, Level 3 ── */
  F['xl-spill'] = fig(320, 122, 'Column E holds a list of three regions, made by one formula in E2. A dashed box round the three cells is labelled E2 hash: the whole list, however long it is. Column F holds three totals, made by one SUMIFS formula that was handed E2 hash.',
    'E2# is the whole list that starts in E2. Hand it to a function, and you get an answer for every item.',
    T(60, 10, 'E', 's b') + T(272, 10, 'F', 's b') + B(14, 18, 92, 84, '', 'dash') + B(20, 23, 80, 22, 'North', 'k') + B(20, 49, 80, 22, 'South', 'r') + B(20, 75, 80, 22, 'West', 'r') +
    B(232, 23, 80, 22, '410', 'r') + B(232, 49, 80, 22, '230', 'r') + B(232, 75, 80, 22, '50', 'r') + A(110, 60, 142, 60) + T(170, 60, 'E2#', 'mono b') + A(198, 60, 228, 60) +
    T(170, 80, 'the whole list', 's m') + T(60, 113, 'one formula, in E2', 's m') + T(272, 113, 'one formula, in F2', 's m'));
  F['xl-bands'] = fig(320, 112, 'A line of order values, split into three bands. From 0 the charge is 4.50, from 25 it is 2.50, and from 60 delivery is free. An order of 40 falls between 25 and 60, so it takes the band that starts at 25.',
    'With -1, a value that falls between two rows takes the row below it.',
    L(24, 58, 300, 58, 'k') + L(30, 51, 30, 65) + L(130, 51, 130, 65) + L(230, 51, 230, 65) + T(30, 77, '0', 's b') + T(130, 77, '25', 's b') + T(230, 77, '60', 's b') +
    T(80, 43, '4.50', 's') + T(150, 43, '2.50', 's b') + T(266, 43, 'free', 's') + C(173, 58, 'k') + T(173, 14, 'an order of 40', 's m') + A(173, 21, 173, 47) + T(160, 100, 'no row for 40, so the band from 25 is used', 's m'));
  F['xl-model'] = fig(320, 142, 'Three boxes, one above the other, joined by arrows pointing down. Inputs at the top: every number, typed once. Workings in the middle: formulas, one step at a time. Answers at the bottom: what the sheet is for.',
    'Numbers go in at the top. Everything below them is a formula.',
    B(60, 6, 200, 34, 'Inputs', 'r', 'every number, typed once') + A(160, 42, 160, 52) + B(60, 54, 200, 34, 'Workings', 'r', 'formulas, one step at a time') + A(160, 90, 160, 100) + B(60, 102, 200, 34, 'Answers', 'k', 'what the sheet is for'));
  var venn = function (cx, cy, mode) {
    var r = 22, d = 12, h = 18.4, ring = function (x, c) { return '<circle class="' + c + '" cx="' + x + '" cy="' + cy + '" r="' + r + '"/>'; };
    var lens = function (c) { return '<path class="' + c + '" d="M' + cx + ' ' + (cy - h) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy + h) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy - h) + 'z"/>'; };
    return mode === 'either' ? ring(cx - d, 'fb k') + ring(cx + d, 'fb k') + ring(cx - d, 'fl') : mode === 'both' ? ring(cx - d, 'fb') + ring(cx + d, 'fb') + lens('fb k') + ring(cx - d, 'fl') : ring(cx - d, 'fb k') + lens('fb') + ring(cx + d, 'fl');
  };
  F['sql-sets'] = fig(320, 112, 'Three pairs of overlapping circles, each pair standing for the rows of two queries. For UNION both circles are shaded: rows from either. For INTERSECT only the overlap is shaded: rows that are in both. For EXCEPT only the part of the first circle outside the overlap is shaded: rows in the first query and not in the second.',
    'UNION keeps rows from either query, INTERSECT the rows in both, and EXCEPT the rows in the first alone.',
    venn(56, 34, 'either') + venn(160, 34, 'both') + venn(264, 34, 'first') + T(56, 76, 'UNION', 's b mono') + T(160, 76, 'INTERSECT', 's b mono') + T(264, 76, 'EXCEPT', 's b mono') +
    T(56, 94, 'in either', 's m') + T(160, 94, 'in both', 's m') + T(264, 94, 'in the first only', 's m'));
  F['sql-merge'] = fig(320, 128, 'Two columns of rows, the source on the left and the target on the right. Id 2 is in both: it is matched, and the target’s row is updated. Id 9 is only in the source: it is not matched, and a new row is inserted into the target. Id 5 is only in the target, and is left alone unless the statement says otherwise.',
    'MERGE pairs the rows up, and then deals with each kind of pair.',
    T(50, 10, 'source', 's b') + T(270, 10, 'target', 's b') + B(20, 20, 60, 24, 'id 2', 'r') + B(240, 20, 60, 24, 'id 2', 'r') + A(82, 32, 238, 32) + T(160, 22, 'matched: UPDATE', 's m') +
    B(20, 56, 60, 24, 'id 9', 'r') + B(240, 56, 60, 24, 'id 9', 'k') + A(82, 68, 238, 68) + T(160, 58, 'not matched: INSERT', 's m') + B(240, 92, 60, 24, 'id 5', 'dash') + T(128, 104, 'only in the target: left alone', 's m'));
  F['sql-halfopen'] = fig(320, 106, 'A timeline that runs from the first moment of the first of February to the first moment of the first of March. The start is a filled dot: it is included. The end is a hollow dot: it is not. A moment on the morning of the twenty-ninth of February sits inside the range.',
    'A half-open range takes in its first moment, and stops just short of the next range’s first.',
    L(40, 48, 280, 48, 'k') + L(254, 41, 254, 55) + C(40, 48, 'k') + C(280, 48, '') + T(52, 14, '1 Feb, 00:00', 's b') + T(268, 14, '1 Mar, 00:00', 's b') + T(40, 70, 'included', 's m') + T(280, 70, 'left out', 's m') +
    T(214, 33, '29 Feb, 09:30', 's m') + T(160, 94, 'at >= start  AND  at < next start', 's mono m'));

  F['sql-trigger'] = fig(320, 144, 'An UPDATE sets Turbo Lane’s price from 15 to 10. While the trigger runs, a table called deleted holds the row as it was, with the price 15, and a table called inserted holds it as it is now, with the price 10. The trigger joins the two on id to see both.',
    'In an UPDATE trigger, deleted holds the rows as they were, and inserted holds them as they are now.',
    B(80, 6, 160, 28, 'UPDATE: 15 to 10', 'r') + A(126, 34, 84, 56) + A(194, 34, 236, 56) +
    B(8, 58, 148, 44, 'deleted', '', '2 · Turbo Lane · 15') + B(164, 58, 148, 44, 'inserted', 'k', '2 · Turbo Lane · 10') +
    T(82, 114, 'as it was', 's m') + T(238, 114, 'as it is now', 's m') + T(160, 134, 'JOIN deleted d ON d.id = i.id', 's mono m'));
  F['sql-json'] = fig(320, 140, 'One row with three columns, title, studio.name and studio.country, becomes one JSON object. The title is a plain value. The two columns whose names start with studio and a dot go together, inside a nested object called studio.',
    'With FOR JSON PATH, a dot in a column’s name makes an object inside the object.',
    B(6, 10, 128, 36, 'title', 'r', 'Sky Racer') + B(6, 52, 128, 36, 'studio.name', 'k', 'Red Barn') + B(6, 94, 128, 36, 'studio.country', 'k', 'USA') + A(138, 70, 156, 70) +
    B(163, 44, 153, 68, '', 'dash') +
    [['{', 0], ['"title": "Sky Racer",', 1], ['"studio": {', 1], ['"name": "Red Barn",', 2], ['"country": "USA"', 2], ['}', 1], ['}', 0]].map(function (r, i) { return T(158 + r[1] * 12, 18 + i * 17, r[0], 'mono s l'); }).join(''));
  F['sql-inject'] = fig(320, 156, 'Two ways to use the same typed value. Glued into the text, it becomes WHERE genre equals x, OR 1 equals 1, with the rest turned into a comment, so the query itself has changed. Passed as a parameter, the query stays WHERE genre equals @g, and the typed text travels separately as the value of @g, so it is only ever compared with genre.',
    'Glued in, a value can rewrite the query. Passed as a parameter, it can only ever be a value.',
    T(8, 10, 'Glued into the text', 'b s l') + B(6, 20, 308, 30, '', 'r') + T(16, 35, "WHERE genre = 'x' OR 1=1 --'", 'mono s l') + T(160, 62, 'the typed text has become part of the query', 's m') +
    T(8, 88, 'As a parameter', 'b s l') + B(6, 98, 160, 30, '', 'r') + T(16, 113, 'WHERE genre = @g', 'mono s l') +
    B(190, 98, 124, 30, '', 'k') + T(198, 113, "@g = x' OR 1=1 --", 'mono s l on') + A(188, 113, 170, 113) + T(160, 144, 'the typed text is only ever a value', 's m'));

  F['sh-regex'] = fig(320, 132, 'The pattern 07700, a space and a question mark, a digit in square brackets, and 6 in curly brackets, split into four pieces. 07700 must be there as it is. The space may be there or not. Zero to nine in square brackets is any one digit. Six in curly brackets means six of them. Below, 07700 900123 matches, 07700900456 matches, and +44 7700 900789 does not.',
    'Each piece of a pattern says what may come next, and how many times.',
    [['07700', 'just this'], ['·?', 'a space, or not'], ['[0-9]', 'any digit'], ['{6}', 'six times']].map(function (r, i) { return B(8 + i * 77, 8, 72, 30, '', i === 2 ? 'k' : 'r') + T(44 + i * 77, 23, r[0], 'mono b' + (i === 2 ? ' on' : '')) + T(44 + i * 77, 50, r[1], 's m'); }).join('') +
    [['07700 900123', 'matches'], ['07700900456', 'matches'], ['+44 7700 900789', 'no match']].map(function (r, i) { return T(20, 78 + i * 18, r[0], 'mono s l') + T(200, 78 + i * 18, r[1], 's l' + (i === 2 ? ' m' : '')); }).join(''));
  F['sh-streams'] = fig(320, 150, 'A command has two ways out. Its normal output goes one way: that is what > saves to a file and what a pipe passes on. Its errors go the other way, and still reach the screen when the output is saved, unless 2> sends them somewhere. echo with >&2 sends a message the errors way.',
    'Two streams: > and | take the normal output, and errors still reach the screen.',
    B(6, 50, 92, 40, 'command', 'k') + A(98, 62, 146, 32) + A(98, 80, 146, 108) +
    B(148, 10, 166, 40, 'normal output (1)', 'r', 'what > and | take') + B(148, 88, 166, 40, 'errors (2)', 'r', 'on screen, unless 2>') +
    T(160, 142, 'echo "warning" >&2   goes the errors way', 's mono m'));

  F['git-semver'] = fig(320, 100, 'A version number, 2.4.1, in three parts. The first, major, goes up when something people relied on stops working the old way. The second, minor, goes up when something new is added. The third, patch, goes up for a fix. So after 2.4.1 comes 2.4.2 for a fix, 2.5.0 for something new, and 3.0.0 for a change that breaks things.',
    'MAJOR.MINOR.PATCH: the number says how careful an update needs to be.',
    B(24, 8, 76, 40, '2', 'k', 'MAJOR') + T(112, 28, '.', 'b') + B(124, 8, 76, 40, '4', 'r', 'MINOR') + T(212, 28, '.', 'b') + B(224, 8, 76, 40, '1', 'r', 'PATCH') +
    T(62, 62, 'breaks things', 's m') + T(162, 62, 'adds things', 's m') + T(262, 62, 'fixes things', 's m') +
    T(62, 84, 'next: 3.0.0', 's mono') + T(162, 84, 'next: 2.5.0', 's mono') + T(262, 84, 'next: 2.4.2', 's mono'));
  F['git-actions'] = fig(320, 150, 'A push goes to GitHub, which reads the workflow file and runs its steps on a fresh machine. If every step passes, the commit gets a tick. If a step fails, the run stops there and gets a cross, with that step’s output to read.',
    'Every push starts a run: a fresh machine, the workflow’s steps, and a tick or a cross.',
    B(6, 52, 74, 40, 'git push', 'r') + A(80, 72, 100, 72) + B(102, 40, 110, 64, 'GitHub', 'k', 'runs the steps') +
    A(212, 58, 230, 32) + A(212, 86, 230, 112) +
    B(232, 10, 82, 44, 'all pass', 'r', 'a tick') + B(232, 90, 82, 44, 'one fails', 'r', 'a cross, a log') +
    T(160, 144, '.github/workflows/check.yml says what to run', 's mono m'));
  F['net-tunnel'] = fig(320, 112, 'This machine, with port 8080, is joined to the NAS by an arrow labelled ssh, port 22. Inside the NAS is localhost port 5000, the admin page. A request to localhost 8080 here comes out at the NAS, as if made by the NAS itself.',
    'ssh -L opens a port here, and carries whatever arrives there to a port at the far end, as the far machine sees it.',
    B(6, 22, 104, 56, 'this machine', 'r', 'port 8080') + A(110, 50, 200, 50) + T(155, 42, 'ssh, port 22', 's mono m') +
    B(202, 22, 112, 56, 'the NAS', 'k', 'localhost:5000') + T(160, 100, 'curl localhost:8080 comes out at the NAS', 's m'));
  F['net-wg'] = fig(320, 126, 'A phone on mobile data, with the VPN address 10.8.0.2, connects to the home router on UDP port 51820. The router forwards it to this machine, which runs WireGuard as wg0 with the address 10.8.0.1, and from there the phone can reach the home network.',
    'The phone reaches home through one UDP port, which the router forwards to the machine running WireGuard.',
    T(160, 14, 'the tunnel, from anywhere', 's m') + B(4, 24, 312, 60, '', 'dash') +
    B(12, 32, 72, 44, 'phone', 'r', '10.8.0.2') + A(84, 54, 104, 54) + B(106, 32, 82, 44, 'router', 'r', 'UDP 51820') + A(188, 54, 208, 54) + B(210, 32, 98, 44, 'this machine', 'k', 'wg0: 10.8.0.1') +
    T(160, 104, 'each side keeps its private key, and has the other’s public one', 's m'));
  F['sec-persist'] = fig(320, 176, 'Six rows, each pairing something an intruder may leave with where it shows. The login itself shows in last. A service shows in /etc/systemd/system. A scheduled job shows in sudo crontab -l. A key shows in ~/.ssh/authorized_keys. A second root account shows in /etc/passwd as user ID 0. A shell that runs as root shows with find / -perm -4000.',
    'Each way back in leaves a mark somewhere you can look.',
    [['the login', 'last'], ['a service', '/etc/systemd/system'], ['a scheduled job', 'sudo crontab -l'], ['a key', '~/.ssh/authorized_keys'], ['a second root', '/etc/passwd: user ID 0'], ['a root shell', 'find / -perm -4000']].map(function (r, i) {
      return B(8, 8 + i * 28, 112, 22, '', i === 0 ? 'k' : 'r') + T(64, 19 + i * 28, r[0], 'b' + (i === 0 ? ' on' : '')) + A(126, 19 + i * 28, 144, 19 + i * 28) + T(150, 19 + i * 28, r[1], 'mono s l');
    }).join(''));
  F['sec-chain'] = fig(320, 186, 'Four boxes in a column, joined by arrows. The download page, over HTTPS, publishes the key’s fingerprint. The key in release-key.asc must have that fingerprint, checked with gpg --fingerprint. The key’s signature on SHA256SUMS must be Good, checked with gpg --verify. The download must match its line in SHA256SUMS, checked with sha256sum -c.',
    'Each check vouches for the next one down, so they only work in this order.',
    [['download page', 'over HTTPS: the fingerprint', 'loop.example/download'], ['release-key.asc', 'the same fingerprint?', 'gpg --fingerprint'], ['SHA256SUMS', 'a Good signature?', 'gpg --verify'], ['the download', 'the same checksum?', 'sha256sum -c']].map(function (r, i) {
      return B(8, 8 + i * 46, 112, 30, r[0], i === 0 ? 'k' : 'r') + (i < 3 ? A(64, 38 + i * 46, 64, 52 + i * 46) : '') + T(132, 18 + i * 46, r[1], 's l') + T(132, 32 + i * 46, r[2], 'mono s l');
    }).join(''));
  F['pc-ups'] = fig(320, 112, 'Power runs from the wall socket into a UPS, which holds a battery, and on to the PC. A USB cable from the UPS to the PC carries the battery’s state, so the PC can shut itself down before the battery runs out.',
    'In a power cut the battery takes over, and the USB cable tells the PC when to shut down.',
    B(6, 28, 74, 40, 'the wall', 'r') + A(80, 48, 106, 48) + B(108, 22, 104, 52, 'UPS', 'k', 'a battery') + A(212, 48, 238, 48) + B(240, 28, 74, 40, 'the PC', 'r') +
    T(160, 94, 'USB: “battery low” means shut down now', 's m'));
  F['pc-vram'] = fig(320, 150, 'Four bars show how much graphics memory a model needs at 4 bits: an 8B model about 6 GB, a 14B model about 10 GB, a 32B model about 20 GB, and a 70B model about 40 GB. Lines mark cards with 8, 12, 16 and 24 GB. A model runs at full speed on a card whose line is to the right of its bar.',
    'A model runs at full speed only on a card whose line sits past the end of its bar.',
    [[8, '8'], [12, '12'], [16, '16'], [24, '24 GB']].map(function (c) { var x = 48 + c[0] * 5; return L(x, 22, x, 116) + T(x, 14, c[1], 's mono m'); }).join('') +
    [['8B', 6], ['14B', 10], ['32B', 20], ['70B', 40]].map(function (r, i) { var y = 30 + i * 22; return T(24, y + 8, r[0], 'b mono m') + B(48, y, r[1] * 5, 16, '', i === 0 ? 'k' : 'r') + T(258, y + 8, r[1] + ' GB', 's l'); }).join('') +
    T(160, 136, 'at 4 bits: half a GB per billion, plus the conversation', 's m'));
  F['xl-lambda'] = fig(320, 96, 'A cell says equals SHIPPING of 4. The name SHIPPING stands for a LAMBDA, so the 4 arrives as kg, the calculation runs, and 5.9 comes back to the cell.',
    'A name for a LAMBDA works like a built-in function: a value goes in, the calculation runs, the answer comes back.',
    T(160, 12, 'SHIPPING = LAMBDA(kg, IF(kg<=2, …))', 's mono m') +
    B(6, 30, 92, 30, '=SHIPPING(4)', 'r') + A(98, 45, 118, 45) + B(120, 30, 80, 30, 'kg is 4', 'k') + A(200, 45, 220, 45) + B(222, 30, 92, 30, '5.9', 'r') +
    T(52, 78, 'the cell asks', 's m') + T(160, 78, 'the value arrives', 's m') + T(268, 78, 'the answer', 's m'));
  F['xl-groupby'] = fig(320, 132, 'On the left, a list of four sales: North 120, South 80, North 200 and West 50. An arrow labelled GROUPBY with SUM leads to a summary on the right: North 320, South 80, West 50, and a total row of 450.',
    'GROUPBY turns a list into one row for each group, sorted, with a total at the foot.',
    B(10, 18, 92, 20, 'North  120', 'r') + B(10, 42, 92, 20, 'South  80', 'r') + B(10, 66, 92, 20, 'North  200', 'r') + B(10, 90, 92, 20, 'West  50', 'r') +
    A(108, 64, 206, 64) + T(157, 56, 'GROUPBY', 'mono b') + T(157, 80, 'with SUM', 's m') +
    B(214, 18, 96, 20, 'North  320', 'r') + B(214, 42, 96, 20, 'South  80', 'r') + B(214, 66, 96, 20, 'West  50', 'r') + B(214, 90, 96, 20, 'Total  450', 'k') +
    T(56, 124, 'the list', 's m') + T(262, 124, 'a row for each group', 's m'));

  /* ── What the real tools look like: plain maps of their windows, drawn here, with the parts numbered ── */
  F['xl-window'] = fig(320, 202, 'A map of the Excel window. Along the top is the ribbon, with tabs called Home, Insert, Formulas and Data. Under it, marked 1, is the name box, showing B5. Beside it, marked 2, is the formula bar, showing equals SUM of B2 to B4. Below is the grid, with column letters across the top and row numbers down the side. Cell B5, marked 3, is selected and shows 6.5. At the bottom is a tab called Sheet1.',
    'In Excel itself: the name box (1) says which cell is selected, the formula bar (2) shows what was typed into it, and the cell (3) shows the answer.',
    B(8, 6, 304, 22, '', 'r') + T(40, 17, 'Home', 's b') + T(88, 17, 'Insert', 's m') + T(146, 17, 'Formulas', 's m') + T(204, 17, 'Data', 's m') +
    N(18, 48, '1') + B(32, 36, 50, 24, 'B5') + N(96, 48, '2') + B(110, 36, 202, 24, '=SUM(B2:B4)', 'mono') +
    B(8, 68, 304, 108, '', 'r') + B(126, 158, 94, 18, '', 'k') +
    L(8, 86, 312, 86) + L(8, 104, 312, 104) + L(8, 122, 312, 122) + L(8, 140, 312, 140) + L(8, 158, 312, 158) + L(32, 68, 32, 176) + L(126, 68, 126, 176) + L(220, 68, 220, 176) +
    T(79, 77, 'A', 's m') + T(173, 77, 'B', 's m') + T(266, 77, 'C', 's m') + T(20, 95, '1', 's m') + T(20, 113, '2', 's m') + T(20, 131, '3', 's m') + T(20, 149, '4', 's m') + T(20, 167, '5', 's m') +
    T(40, 95, 'Item', 's l b') + T(212, 95, 'Price', 's e b') + T(40, 113, 'Tea', 's l') + T(212, 113, '3', 's e') + T(40, 131, 'Jam', 's l') + T(212, 131, '2', 's e') + T(40, 149, 'Milk', 's l') + T(212, 149, '1.5', 's e') +
    T(40, 167, 'Total', 's l') + T(212, 167, '6.5', 's e b on') + N(236, 167, '3') + B(8, 182, 62, 16, 'Sheet1', 'r'));
  F['ssms-window'] = fig(320, 204, 'A map of SQL Server Management Studio. A toolbar across the top has a New Query button and an Execute button, marked 3. Down the left, marked 1, is the Object Explorer: a tree showing Databases, then Shop, then Tables, then dbo.games and dbo.sales. On the right, marked 2, is the query window, holding a SELECT statement. Under it, marked 4, are two tabs, Results and Messages, with a small table of rows.',
    'In SQL Server Management Studio: the databases and tables are listed on the left (1). A query is written in the window (2) and run with Execute, or F5 (3). Its rows and messages appear underneath (4).',
    B(8, 6, 304, 24, '', 'r') + B(14, 10, 76, 16, 'New Query') + B(96, 10, 64, 16, 'Execute', 'k') + N(172, 18, '3') +
    B(8, 36, 108, 162, '', 'dash') + N(20, 50, '1') + T(70, 50, 'Object Explorer', 's b') +
    T(18, 72, 'Databases', 's l') + T(28, 90, 'Shop', 's l b') + T(38, 108, 'Tables', 's l') + T(48, 126, 'dbo.games', 's l mono') + T(48, 144, 'dbo.sales', 's l mono') +
    L(14, 81, 14, 108) + L(24, 99, 24, 126) + L(34, 117, 34, 144) +
    B(122, 36, 190, 72, '') + N(134, 50, '2') + T(150, 50, 'query window', 's m l') + T(132, 72, 'SELECT title, price', 's l mono') + T(132, 90, 'FROM games;', 's l mono') +
    N(134, 124, '4') + B(148, 114, 62, 20, 'Results', 'r') + B(214, 114, 74, 20, 'Messages') +
    B(122, 138, 190, 60, '') + L(122, 158, 312, 158) + T(132, 148, 'title', 's l b') + T(302, 148, 'price', 's e b') + T(132, 168, 'Night Shift', 's l') + T(302, 168, '12', 's e') + T(132, 186, 'Sky Racer', 's l') + T(302, 186, '20', 's e'));
  F['gh-pr'] = fig(320, 196, 'A map of a pull request page on GitHub. At the top, marked 1, is its title, Add opening hours, with a label saying Open and a line saying that sam wants to merge the branch hours into main. Below are three tabs: Conversation, Commits, and Files changed, which is marked 2. Next, marked 3, is a comment from a reviewer called jo, who has approved the change. Under that, marked 4, a line says that all checks have passed. At the bottom, marked 5, is a button labelled Merge pull request.',
    'A pull request on GitHub: what is being merged into what (1), the changes themselves (2), the review (3), the automatic checks (4), and the button that merges it (5).',
    N(18, 16, '1') + T(34, 16, 'Add opening hours', 'b l') + B(8, 30, 46, 18, 'Open', 'ok') + T(62, 39, 'sam wants to merge hours into main', 's l m') +
    B(8, 56, 96, 20, 'Conversation', 'r') + B(108, 56, 70, 20, 'Commits') + B(182, 56, 104, 20, 'Files changed') + N(298, 66, '2') +
    B(8, 84, 304, 40, '', 'dash') + N(22, 104, '3') + T(38, 97, 'jo approved these changes', 's l b') + T(38, 113, 'Looks good. Thanks for the fix.', 's l m') +
    B(8, 130, 304, 24, '') + N(22, 142, '4') + T(38, 142, 'All checks have passed', 's l') +
    B(8, 162, 150, 28, 'Merge pull request', 'k') + N(172, 176, '5'));

  /* ── AI from scratch ── */
  var O = function (x, y, r, c) { return '<circle class="' + (c || 'fb') + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; };   // a circle of any size
  var P = function (d, c, arrow) { return '<path class="fl' + (c ? ' ' + c : '') + '" d="' + d + '"' + (arrow ? ' marker-end="url(#fa)"' : '') + '/>'; };
  F['ai-neuron'] = fig(320, 112, 'Two inputs on the left. An arrow runs from each to a circle in the middle, and each arrow is marked times its own weight. The circle adds them up, plus a bias, and one arrow leaves it for the answer.',
    'A neuron: each input times its own weight, added up, plus a bias.',
    B(8, 14, 70, 28, 'input 1') + B(8, 70, 70, 28, 'input 2') + A(78, 28, 149, 46) + A(78, 84, 149, 66) + T(126, 24, '× weight 1', 's m') + T(126, 90, '× weight 2', 's m') +
    O(176, 56, 27, 'fb k') + T(176, 50, 'add up', 'b on') + T(176, 64, '+ bias', 's on') + A(203, 56, 258, 56) + T(288, 56, 'answer', 'b'));
  F['ai-descent'] = fig(320, 134, 'A curve shaped like a valley: the loss for each value of the weight. Four dots step down the left side towards the bottom, each step shorter than the last, and the bottom is marked lowest loss.',
    'Gradient descent: step against the slope, again and again, until the loss stops falling.',
    L(30, 118, 296, 118) + T(160, 128, 'the weight', 's m') + T(34, 10, 'loss', 's m') + P('M40 20 Q160 200 280 20') +
    A(68, 57, 89, 79) + A(97, 86, 117, 98) + A(126, 102, 141, 107) + O(64, 52, 5, 'fn') + O(93, 82, 5, 'fn') + O(122, 101, 5, 'fn') + O(146, 109, 5, 'fn') +
    T(78, 44, 'start', 's b l') + T(172, 92, 'lowest loss', 's m'));
  F['ai-xor'] = fig(320, 150, 'A square with a dot at each corner, one for each pair of inputs. The dots for nought nought and one one are hollow, meaning no. The dots for nought one and one nought are filled, meaning yes. A dashed line cuts off the nought nought corner, which leaves one one on the wrong side.',
    'XOR: no single straight line has both filled dots on one side and both hollow dots on the other.',
    L(70, 118, 200, 118) + L(70, 118, 70, 16) + L(60, 62, 138, 128, 'dash') +
    O(92, 100, 9) + O(172, 100, 9, 'fn') + O(92, 36, 9, 'fn') + O(172, 36, 9) +
    T(92, 128, '0', 's m') + T(172, 128, '1', 's m') + T(60, 100, '0', 's m') + T(60, 36, '1', 's m') + T(132, 142, 'first input', 's m') + T(30, 62, 'second', 's m') + T(30, 74, 'input', 's m') +
    T(188, 36, 'wrong side', 's m l') + O(232, 78, 7, 'fn') + T(246, 78, 'yes', 's l') + O(232, 100, 7) + T(246, 100, 'no', 's l') + T(120, 52, 'one line: 3 of 4', 's b l'));
  F['ai-layers'] = fig(320, 128, 'A small network drawn as circles. Two inputs on the left are each joined to both of two neurons in the middle, the hidden layer. Both of those are joined to one output neuron on the right.',
    'Two layers: the hidden neurons each ask an easier question, and the output neuron combines their answers.',
    L(50, 38, 160, 38) + L(50, 38, 160, 90) + L(50, 90, 160, 38) + L(50, 90, 160, 90) + L(160, 38, 270, 64) + L(160, 90, 270, 64) +
    O(50, 38, 16) + T(50, 38, 'a', 'b') + O(50, 90, 16) + T(50, 90, 'b', 'b') + O(160, 38, 16, 'fb k') + O(160, 90, 16, 'fb k') + O(270, 64, 16, 'fb r') +
    T(50, 118, 'inputs', 's m') + T(160, 118, 'hidden layer', 's m') + T(270, 118, 'output', 's m'));
  F['ai-blame'] = fig(320, 112, 'A chain read from left to right: x, which is 2, times the first weight gives the hidden value, 1. That times the second weight gives the output, 3, and 9 was wanted. Underneath, arrows run back from right to left: minus 12 at the output becomes minus 36 at the hidden value. The slope for the second weight is minus 12, and for the first is minus 72.',
    'Forwards to get the answer, then backwards to share out the blame.',
    B(8, 12, 44, 32, 'x', 'r', '2') + A(52, 28, 104, 28) + T(78, 18, '× w1', 's m') + B(104, 12, 64, 32, 'hidden', '', '1') + A(168, 28, 220, 28) + T(194, 18, '× w2', 's m') + B(220, 12, 44, 32, 'out', '', '3') +
    T(293, 21, 'wanted', 's m') + T(293, 35, '9', 'b') +
    T(242, 62, '-12', 'b') + A(224, 62, 160, 62, 'warm') + T(136, 62, '-36', 'b') + A(114, 62, 52, 62, 'warm') + T(30, 62, 'blame', 's m') +
    T(194, 84, 'slope for w2', 's m') + T(194, 98, '-12', 's b') + T(78, 84, 'slope for w1', 's m') + T(78, 98, '-72', 's b'));
  F['ai-attend'] = fig(320, 130, 'Three words in a row: the, river and bank. An arrow runs from each down to a new vector for bank. The arrow from river is thick and marked 0.78. The arrows from the and from bank itself are thin, marked 0.10 and 0.12.',
    'Attention rebuilds “bank” as a mix of the words it can see. Most of the weight goes to “river”.',
    B(20, 8, 70, 28, 'the') + B(125, 8, 70, 28, 'river', 'r') + B(230, 8, 70, 28, 'bank') +
    A(55, 36, 132, 92) + A(160, 36, 160, 92, 'k') + A(265, 36, 188, 92) + T(72, 68, '0.10', 's m') + T(180, 62, '0.78', 's b l') + T(250, 68, '0.12', 's m') +
    B(100, 94, 120, 28, 'bank, in context', 'k'));
  F['ai-qkv'] = fig(320, 122, 'One word, river, joined to three boxes. The first is its query: what it is looking for. The second is its key: what it has to offer. The third is its value: what gets mixed in.',
    'Every word has three vectors. A score is one word’s query against another word’s key.',
    L(72, 61, 112, 21) + L(72, 61, 112, 61) + L(72, 61, 112, 101) + B(8, 45, 64, 32, 'river', 'r') +
    B(112, 8, 62, 26, 'query', 'k') + T(184, 21, 'what it’s looking for', 's l m') + B(112, 48, 62, 26, 'key') + T(184, 61, 'what it has to offer', 's l m') + B(112, 88, 62, 26, 'value') + T(184, 101, 'what gets mixed in', 's l m'));
  F['ai-bpe'] = (function () {
    var x = function (c) { return 37 + c * 36; }, row = function (y, parts) { return parts.map(function (p) { return B(x(p[0]), y, (p[1] - p[0]) * 36 + 30, 24, p[2], p[3] || ''); }).join(''); };
    return fig(320, 166, 'The word singing, drawn four times. First as seven single letters. Then with each i and n joined into the token in. Then with in and g joined into ing. Last, with s and ing joined, as two tokens: sing and ing.',
      'Three merges turn seven letters into two tokens.',
      row(6, [[0, 0, 's'], [1, 1, 'i'], [2, 2, 'n'], [3, 3, 'g'], [4, 4, 'i'], [5, 5, 'n'], [6, 6, 'g']]) + T(160, 40, 'join i and n', 's m') +
      row(50, [[0, 0, 's'], [1, 2, 'in', 'k'], [3, 3, 'g'], [4, 5, 'in', 'k'], [6, 6, 'g']]) + T(160, 84, 'join in and g', 's m') +
      row(94, [[0, 0, 's'], [1, 3, 'ing', 'k'], [4, 6, 'ing', 'k']]) + T(160, 128, 'join s and ing', 's m') +
      row(138, [[0, 3, 'sing', 'k'], [4, 6, 'ing', 'r']]));
  })();
  F['ai-window'] = (function () {
    var s = '';
    for (var i = 0; i < 12; i++) s += B(12 + i * 25, 14, 20, 26, '', i < 6 ? 'dash' : 'r');
    return fig(320, 78, 'A row of twelve tokens. The first six are drawn as faint outlines, and marked no longer seen. The last six are solid, with a line under them marked the context window.',
      'A model sees only the tokens inside its window. The rest might as well never have been written.',
      s + L(162, 50, 307, 50, 'k') + T(234, 64, 'the context window', 's b') + T(84, 64, 'no longer seen', 's m'));
  })();
  F['ai-causal'] = (function () {
    var w = ['the', 'muddy', 'river', 'bank'], s = '';
    w.forEach(function (word, i) {
      s += T(124 + i * 38 + 16, 24, word, 's') + T(114, 50 + i * 34, word, 's e');
      for (var j = 0; j < 4; j++) s += B(124 + j * 38, 35 + i * 34, 32, 28, '', j <= i ? 'k' : 'dash');
    });
    return fig(320, 176, 'A grid with the words the, muddy, river and bank down the side and along the top. Each row shows which words that word may look at. The first row has one filled square, the second two, the third three and the fourth four: each word sees itself and the words before it, and nothing after.',
      'Causal attention: each word may look at itself and what came before, and never ahead.',
      T(200, 8, 'may look at', 's m') + T(60, 24, 'asking', 's m') + s);
  })();
  F['ai-block'] = fig(320, 128, 'Vectors come in on the left and pass through a box marked attention. A line also goes round the box, and the two meet at a plus sign. The result passes through a box marked network, with another line going round it to a second plus sign, and leaves on the right.',
    'One transformer block. The lines that go round each step are the residual connections.',
    T(14, 64, 'in', 'b') + A(24, 64, 46, 64) + B(46, 48, 80, 32, 'attention', 'r') + A(126, 64, 137, 64) + O(148, 64, 10, 'fn') + T(148, 64.5, '+', 'b on') +
    A(158, 64, 176, 64) + B(176, 48, 76, 32, 'network', 'r') + A(252, 64, 263, 64) + O(274, 64, 10, 'fn') + T(274, 64.5, '+', 'b on') + A(284, 64, 298, 64) + T(308, 64, 'out', 'b') +
    P('M34 64 V22 H148 V52', 'k', true) + P('M166 64 V106 H274 V76', 'k', true) + T(91, 12, 'keep what came in', 's m') + T(220, 118, 'and again', 's m'));
  F['ai-overfit'] = fig(320, 140, 'A chart of loss against laps of training, with two lines. The training loss falls all the way across. The validation loss falls with it until lap 4, then turns and rises. A dashed line at lap 4 is marked stop here.',
    'Overfitting: the loss on held-back text turns round while the training loss keeps falling.',
    L(40, 112, 300, 112) + L(40, 112, 40, 12) + L(192, 14, 192, 112, 'dash') + P('M60 28 L104 52 L148 70 L192 82 L236 94 L280 100', 'cool') + P('M60 22 L104 40 L148 52 L192 58 L236 52 L280 40', 'warm') +
    T(284, 86, 'training', 's e') + T(284, 26, 'validation', 's e') + T(192, 124, 'stop here', 's b') + T(22, 62, 'loss', 's m') + T(100, 124, 'laps', 's m'));
  F['ai-topk'] = (function () {
    var words = [['tea', 0.5], ['coffee', 0.25], ['juice', 0.125], ['mud', 0.0625], ['gravel', 0.0625]], s = '';
    words.forEach(function (p, i) {
      var h = p[1] * 150, x = 24 + i * 56;
      s += '<rect class="fb' + (i < 2 ? ' k' : ' dash') + '" x="' + x + '" y="' + (98 - h) + '" width="42" height="' + h + '" rx="5"/>' + T(x + 21, 108, p[0], 's' + (i < 2 ? ' b' : ' m')) + T(x + 21, 90 - h, String(p[1]), 's m');
    });
    return fig(320, 138, 'Five bars for the chances of five words: tea at 0.5, coffee at 0.25, juice at 0.125, and mud and gravel at 0.0625 each. A dashed line after the second bar marks the cut. Tea and coffee are filled in, and the rest are outlines.',
      'Top-k keeps the likeliest few, and cuts the rest off before a word is picked.',
      s + L(128, 8, 128, 114, 'dash') + T(73, 128, 'kept, with a top-k of 2', 's b') + T(222, 128, 'cut off', 's m'));
  })();
  F['ai-rag'] = fig(320, 96, 'Four boxes joined by arrows, left to right. All of the notes are scored against the question. The best two are kept. Those go into the prompt, with the rules and the question, and the prompt goes to the model.',
    'Answering from notes: find the few that matter, and put only those in the prompt.',
    B(3, 16, 68, 38, 'notes', 'r', 'all of them') + A(71, 35, 85, 35) + B(85, 16, 68, 38, 'score', '', 'each one') + A(153, 35, 167, 35) + B(167, 16, 68, 38, 'keep', 'k', 'the best two') + A(235, 35, 249, 35) + B(249, 16, 68, 38, 'prompt', 'r', 'to the model') +
    T(160, 78, 'rules + the chosen notes + the question', 's m'));

  /* ── Version 45: React, Next.js, Cloudflare, Linux and Ethical hacking, which had few ── */
  var SEQ = function (left, right, h) {   // two named columns for a back-and-forth, with lifelines down to h
    return B(6, 6, 96, 28, left, 'r') + B(218, 6, 96, 28, right, 'k') + L(54, 34, 54, h, 'dash') + L(266, 34, 266, h, 'dash');
  };
  var MSG = function (y, n, t, back) {    // one message across the columns, numbered, with its label above
    return (back ? A(264, y, 56, y) : A(56, y, 264, y)) + N(back ? 280 : 40, y, n) + T(160, y - 11, t, 's');
  };
  F['react-controlled'] = fig(320, 112, 'Two boxes. On the left, the state, holding the name typed so far. On the right, the input box. An arrow from the state to the box is marked value: the box shows what the state holds. An arrow back from the box to the state is marked onChange: every keystroke updates the state.',
    'A controlled input: the box shows the state, and every keystroke changes the state.',
    B(8, 34, 112, 44, 'state', 'k', 'name = "Sam"') + B(200, 34, 112, 44, 'input box', 'r', 'shows Sam') +
    A(120, 44, 200, 44) + T(160, 32, 'value', 's b mono') + A(200, 68, 120, 68) + T(160, 82, 'onChange', 's b mono') + T(160, 98, 'on every keystroke', 's m'));
  F['react-reducer'] = fig(320, 124, 'On the left, the current state and an action, a small object with a type, sent by dispatch. Arrows lead from both into a box marked reducer, and one arrow leads out of it to the next state.',
    'A reducer takes the state and an action, and returns the next state.',
    B(6, 10, 100, 40, 'state', '', 'count = 4') + B(6, 64, 100, 40, 'action', 'r', '{ type: "add" }') + T(56, 116, 'sent by dispatch', 's m') +
    A(106, 30, 132, 50) + A(106, 84, 132, 64) + B(132, 38, 80, 38, 'reducer', 'k') + A(212, 57, 238, 57) + B(238, 38, 76, 38, 'state', '', 'next: 5'));
  F['react-context'] = fig(320, 168, 'Four components in a column: App, which holds the provider, then Page, Sidebar and Avatar. Without context, Page and Sidebar would pass the value on, though they never use it. With context, an arrow goes straight from the provider down to Avatar.',
    'Context skips the middle: a deep component reads the value straight from the provider.',
    L(140, 36, 140, 48) + L(140, 76, 140, 88) + L(140, 116, 140, 128) +
    B(90, 8, 100, 28, 'App', 'k', '') + B(90, 48, 100, 28, 'Page') + B(90, 88, 100, 28, 'Sidebar') + B(90, 128, 100, 28, 'Avatar', 'r') +
    T(82, 22, 'the provider', 's m e') + T(82, 62, 'passes it on', 's m e') + T(82, 102, 'passes it on', 's m e') + T(82, 142, 'uses it', 's m e') +
    P('M190 22 C 262 22, 262 142, 192 142', 'k', true) + T(282, 82, 'context', 's b'));
  F['next-layouts'] = fig(320, 142, 'Three boxes, one inside another. The outer box is the root layout, app/layout.js, which wraps every page. Inside it is app/account/layout.js, which wraps the account pages. Inside that is the page itself, the only part that changes when a visitor moves between account pages.',
    'Layouts nest. Moving between pages that share a layout swaps only the page inside it.',
    B(6, 6, 308, 130, '') + T(16, 20, 'app/layout.js', 's b l') + T(304, 20, 'every page', 's m e') +
    B(20, 32, 280, 96, '', 'r') + T(30, 46, 'app/account/layout.js', 's b l') + T(290, 46, 'account pages', 's m e') +
    B(36, 60, 248, 56, 'page.js', 'k', 'the only part that changes'));
  F['next-server-function'] = fig(320, 144, 'A form in the browser is sent to a Server Function, which runs on the server and changes the data. The function then calls revalidatePath, and the page is drawn again and sent back to the browser.',
    'A Server Function: the form is sent, the server changes the data, and the page is drawn again.',
    B(4, 16, 88, 44, 'form', 'r', 'in the browser') + A(92, 38, 112, 38) + B(112, 16, 112, 44, 'Server Function', 'k', 'on the server') + A(224, 38, 244, 38) + B(244, 16, 72, 44, 'data', '', 'changed') +
    A(168, 60, 168, 92) + B(112, 92, 112, 40, 'revalidatePath') + A(112, 112, 92, 112) + B(4, 92, 88, 40, 'page', 'r', 'drawn again'));
  F['next-guard'] = fig(320, 140, 'A request arrives with its cookies. getUser reads the session cookie. If there is one, the members page is drawn. If not, the visitor is redirected to the sign-in page.',
    'One check, in one place: a session means the page, and no session means a redirect.',
    B(4, 48, 84, 44, 'request', 'r', 'with its cookies') + A(88, 70, 112, 70) + B(112, 48, 96, 44, 'getUser', 'k', 'reads the session') +
    A(208, 60, 236, 30) + A(208, 80, 236, 110) + B(236, 8, 80, 44, 'the page', '', 'a session') + B(236, 88, 80, 44, '/sign-in', 'dash', 'no session') +
    T(216, 38, 'yes', 's m e') + T(216, 104, 'no', 's m e'));
  F['next-cache'] = fig(320, 140, 'Three calls in turn: dish 1, dish 2, then dish 1 again. The first two are worked out by asking the database, and kept. The third asks the same question as the first, so it is answered from the cache, and the database is only asked twice.',
    'A cache keeps one answer for each set of arguments, and hands it back when the same question comes again.',
    B(6, 8, 92, 30, 'getDish(1)', 'r') + B(6, 46, 92, 30, 'getDish(2)', 'r') + B(6, 84, 92, 30, 'getDish(1)', 'r') +
    A(98, 23, 128, 23) + A(98, 61, 128, 61) + A(98, 99, 128, 99, 'k') +
    B(128, 8, 186, 30, 'asks the database, keeps it') + B(128, 46, 186, 30, 'asks the database, keeps it') + B(128, 84, 186, 30, 'from the cache', 'k') +
    T(160, 130, 'The database is asked twice, not three times.', 's m'));
  F['cf-kv'] = fig(320, 140, 'A Worker on the left, and on the right a table of keys and values: greeting holds hello, theme holds dark, and visits holds 3. An arrow marked put goes from the Worker to the table, and an arrow marked get comes back.',
    'KV is a store of keys and values. put writes one, and get reads one back.',
    B(6, 50, 80, 40, 'Worker', 'k') + A(86, 60, 128, 60) + T(107, 49, 'put', 's b mono') + A(128, 80, 86, 80) + T(107, 93, 'get', 's b mono') +
    T(176, 14, 'key', 's m') + T(268, 14, 'value', 's m') +
    B(128, 26, 96, 28, 'greeting', 'r') + B(224, 26, 90, 28, 'hello') + B(128, 58, 96, 28, 'theme', 'r') + B(224, 58, 90, 28, 'dark') + B(128, 90, 96, 28, 'visits', 'r') + B(224, 90, 90, 28, '3') +
    T(221, 132, 'Every value is stored as text.', 's m'));
  F['cf-preflight'] = fig(320, 178, 'Two columns, the browser and your Worker, with four arrows between them in order. The browser sends OPTIONS, asking what is allowed. The Worker answers 204 with the methods and headers it accepts. Only then does the browser send the real POST, and the Worker answers it with the Access-Control-Allow-Origin header.',
    'A preflight: the browser asks what’s allowed before it sends a request that could change something.',
    SEQ('browser', 'Worker', 172) + MSG(56, '1', 'OPTIONS: what’s allowed?') + MSG(90, '2', '204, and the methods and headers', true) + MSG(124, '3', 'the real POST, with JSON') + MSG(158, '4', 'Access-Control-Allow-Origin', true));
  F['cf-etag'] = fig(320, 178, 'Two columns, the browser and your Worker. First the browser asks for the menu, and gets it with the label ETag menu-3. Later it asks again, sending If-None-Match menu-3. The labels match, so the Worker answers 304, not modified, with no body.',
    'An ETag lets the browser ask “is my copy still good?”, and a 304 says yes without sending it again.',
    SEQ('browser', 'Worker', 172) + MSG(56, '1', 'GET /menu') + MSG(90, '2', 'the menu, with ETag "menu-3"', true) + MSG(124, '3', 'If-None-Match: "menu-3"') + MSG(158, '4', '304 Not Modified, no body', true));
  F['cf-session'] = fig(320, 136, 'The browser holds a cookie called sid with a long random id in it. The Worker reads the id and looks it up in KV, which says who it belongs to: asha.',
    'A session: a ticket, not a name.',
    B(4, 18, 92, 44, 'browser', 'r', 'sid=7f3a…') + A(96, 40, 120, 40) + B(120, 18, 80, 44, 'Worker', 'k') + A(200, 40, 224, 40) + B(224, 18, 92, 44, 'KV', '', '7f3a… is asha') +
    T(160, 92, 'The cookie holds only a random id.', 's m') + T(160, 110, 'Who it stands for stays on the server.', 's m'));
  F['linux-streams'] = fig(320, 136, 'A command with two outputs. Its results go through the sign greater-than into a file called out.txt. Its error messages go through 2 greater-than into /dev/null, where they are thrown away.',
    'A command has two outputs. > catches the results, and 2> catches the error messages.',
    B(6, 46, 84, 44, 'command', 'k') + A(90, 58, 150, 30) + A(90, 78, 150, 108) + T(116, 32, '>', 'b mono') + T(116, 106, '2>', 'b mono') +
    B(150, 12, 164, 36, 'out.txt', 'r', 'the results') + B(150, 90, 164, 36, '/dev/null', 'dash', 'error messages, thrown away'));
  F['linux-cron'] = (function () {
    var f = ['0', '2', '*', '*', '*'], n = [['minute'], ['hour'], ['day of', 'month'], ['month'], ['day of', 'week']], s = '';
    f.forEach(function (v, i) {
      var x = 6 + i * 48;
      s += B(x, 34, 42, 34, v, i < 2 ? 'k' : 'r') + L(x + 21, 68, x + 21, 78) + n[i].map(function (w, j) { return T(x + 21, 88 + j * 13, w, 's m'); }).join('');
    });
    return fig(320, 128, 'The line 0 2 star star star, then a command, with each part labelled. 0 is the minute, 2 is the hour, then come the day of the month, the month and the day of the week, where a star means every. The command comes last. Together they mean two in the morning, every day.',
      'A crontab line: five time fields, then the command. This one runs at two every morning.',
      T(160, 14, 'a star means “every”', 's m') + s + B(250, 34, 64, 34, 'command') + L(282, 68, 282, 78) + T(282, 88, 'what to run', 's m'));
  })();
  F['linux-ssh-keys'] = fig(320, 140, 'Two machines. Yours holds the private key, which never leaves it. The other machine, nas.home, holds your public key in the list of keys it trusts. An arrow marked ssh joins them. Nothing guessable crosses the network.',
    'An ssh key pair: the private half stays at home, and the public half goes to the machines you want to reach.',
    B(4, 8, 124, 94, '', 'r') + T(66, 24, 'your machine', 's b') + B(14, 40, 104, 30, 'private key', 'k') + T(66, 86, 'never leaves', 's m') +
    B(192, 8, 124, 94, '', 'r') + T(254, 24, 'nas.home', 's b') + B(202, 40, 104, 30, 'public key') + T(254, 86, 'in its trusted list', 's m') +
    A(128, 55, 192, 55, 'k') + T(160, 44, 'ssh', 's b mono') + T(160, 124, 'Nothing guessable crosses the network.', 's m'));
  F['linux-symlink'] = fig(320, 136, 'A link called current, and two folders, releases/v1 and releases/v2. A dashed arrow shows where current used to point, at v1. A solid arrow shows where it points now, at v2.',
    'Going live is one command that swings the link to the new folder. Going back swings it again.',
    B(6, 48, 92, 40, 'current', 'k', 'a link') + B(200, 12, 114, 34, 'releases/v1', 'r') + B(200, 90, 114, 34, 'releases/v2', 'r') +
    A(98, 60, 200, 30, 'dash') + A(98, 78, 200, 106, 'k') + T(150, 34, 'before', 's m') + T(150, 106, 'now', 's b'));
  F['sec-address'] = fig(320, 128, 'The web address loop.example.account-check.example/login, in three parts. On the left, loop.example, in a dashed box marked decoration. In the middle, account-check.example, marked as the real site. On the right, /login, a page on it. An arrow above runs from right to left, from the first single slash.',
    'Read an address from the first single slash, right to left. The name just before it is the real site.',
    A(252, 18, 112, 18) + T(182, 8, 'read from here, right to left', 's m') +
    B(4, 30, 90, 44, '', 'dash') + T(49, 45, 'loop.example.', 's b') + T(49, 61, 'decoration', 's m') +
    B(100, 30, 152, 44, '', 'k') + T(176, 45, 'account-check.example', 's b on') + T(176, 61, 'the real site', 's on') +
    B(258, 30, 58, 44, '', 'r') + T(287, 45, '/login', 's b') + T(287, 61, 'a page', 's m') +
    T(160, 96, 'Anyone can put “loop.example” at the front', 's m') + T(160, 112, 'of an address they own.', 's m'));
  F['sec-321'] = fig(320, 132, 'Three copies of the same files: the original on the laptop, a copy on an external drive, and a copy in a cloud service. The first two are at home, on two different kinds of storage. The third is somewhere else.',
    'The 3-2-1 rule: three copies, on two kinds of storage, with one of them somewhere else.',
    B(4, 18, 96, 46, 'laptop', 'r', 'the original') + B(112, 18, 96, 46, 'drive', 'r', 'an external one') + B(220, 18, 96, 46, 'cloud', 'k', 'a service online') +
    L(8, 78, 204, 78) + L(8, 72, 8, 78) + L(204, 72, 204, 78) + T(106, 92, 'at home', 's m') + L(224, 78, 312, 78) + L(224, 72, 224, 78) + L(312, 72, 312, 78) + T(268, 92, 'somewhere else', 's m') +
    T(160, 120, '3 copies, 2 kinds of storage, 1 away', 's b'));
  F['sec-keypair'] = fig(320, 124, 'A message is locked with the public key, which anybody may have, and becomes scrambled. Only the matching private key opens it again.',
    'What the public key locks, only the private key opens.',
    B(4, 40, 80, 40, 'message', 'r') + A(84, 60, 120, 60) + B(120, 40, 80, 40, 'scrambled', 'dash') + A(200, 60, 236, 60, 'k') + B(236, 40, 80, 40, 'message', 'r') +
    T(102, 18, 'public key', 's b') + T(102, 30, 'locks', 's m') + T(218, 18, 'private key', 's b') + T(218, 30, 'opens', 's m') +
    T(160, 104, 'Anybody can lock it. Only you can open it.', 's m'));
  F['sec-certificate'] = fig(320, 140, 'On the left, a certificate: the name loop.example and the site’s public key, with a signature. On the right, a certificate authority, which signed it, and your machine, which already trusts that authority and checks the signature.',
    'A certificate ties a public key to a name, and someone your machine already trusts vouches for it.',
    B(4, 8, 154, 124, '', 'r') + T(81, 24, 'certificate', 's b') + B(14, 38, 134, 26, 'loop.example', '') + B(14, 70, 134, 26, 'its public key', '') + B(14, 102, 134, 22, '', 'k') + T(81, 113, 'signed', 's b on') +
    B(206, 10, 110, 44, 'authority', 'k', 'checked the name') + B(206, 84, 110, 44, 'your machine', 'r', 'trusts the authority') +
    A(206, 32, 150, 108) + T(184, 56, 'signs', 's m') + A(206, 106, 150, 116, 'dash') + T(186, 124, 'checks', 's m'));


  /* ── TypeScript ── */
  F['ts-erase'] = fig(320, 136, 'Four boxes in a row: your code, in main.ts; check the types; remove the types; and run it as JavaScript. From check the types, a second arrow leads down to a type error, where nothing runs.',
    'In Loop, TypeScript checks the types first. Only when they’re right are the types removed, and the JavaScript that’s left runs.',
    B(4, 20, 66, 40, 'your code', 'r', 'main.ts') + A(70, 40, 84, 40) + B(84, 20, 76, 40, 'check', 'k', 'the types') + A(160, 40, 174, 40) +
    B(174, 20, 76, 40, 'remove', '', 'the types') + A(250, 40, 264, 40) + B(264, 20, 52, 40, 'run', '', 'as JS') +
    A(122, 60, 122, 90) + T(130, 76, 'a mistake', 's m l') + B(70, 90, 104, 40, 'type error', 'dash', 'nothing runs'));
  F['ts-narrow'] = fig(320, 140, 'On the left, x, which is a string or a number. An arrow leads to a check: is typeof x equal to string? If yes, x is a string inside the if. If not, x is a number in the else.',
    'Narrowing: after a check, TypeScript knows which type the value is on each path.',
    B(4, 48, 84, 44, 'x', 'r', 'string | number') + A(88, 70, 110, 70) + B(110, 48, 100, 44, 'typeof x', 'k', '=== "string"?') +
    A(210, 60, 236, 30) + A(210, 80, 236, 110) + B(236, 8, 80, 44, 'a string', '', 'inside the if') + B(236, 88, 80, 44, 'a number', '', 'in the else') +
    T(218, 38, 'yes', 's m e') + T(218, 104, 'no', 's m e'));
  F['ts-tagged'] = fig(320, 140, 'On the left, s, a Shape. An arrow leads to a check on its tag, s.kind. If the kind is circle, s has kind and r. If it is rect, s has kind, w and h.',
    'A tagged union: checking the tag tells TypeScript which shape it has, and so which properties it may use.',
    B(4, 48, 84, 44, 's', 'r', 'a Shape') + A(88, 70, 110, 70) + B(110, 48, 92, 44, 's.kind', 'k', 'the tag') +
    A(202, 60, 228, 30) + A(202, 80, 228, 110) + B(228, 8, 88, 44, '"circle"', '', 'kind, r') + B(228, 88, 88, 44, '"rect"', '', 'kind, w, h'));
  F['ts-generic'] = fig(320, 136, 'Two rows. In the first, the list 3, 1, 2, a list of numbers, goes into first, where T becomes number, and out comes 3, a number. In the second, the list tea, jam, a list of strings, goes in, T becomes string, and out comes tea, a string.',
    'A type parameter follows the argument: call first with numbers and T is number; call it with strings and T is string.',
    B(4, 10, 100, 40, '[3, 1, 2]', 'r', 'number[]') + A(104, 30, 120, 30) + B(120, 10, 98, 40, 'first', 'k', 'T is number') + A(218, 30, 234, 30) + B(234, 10, 82, 40, '3', '', 'a number') +
    B(4, 66, 100, 40, '["tea", "jam"]', 'r', 'string[]') + A(104, 86, 120, 86) + B(120, 66, 98, 40, 'first', 'k', 'T is string') + A(218, 86, 234, 86) + B(234, 66, 82, 40, '"tea"', '', 'a string') +
    T(160, 126, 'One function, and no type is lost.', 's m'));
  F['ts-guard'] = fig(320, 140, 'On the left, v, which is unknown. An arrow leads to the type guard isText of v, whose return type is v is string. If it returns true, v is a string inside the if. If false, v is unknown, as before.',
    'A type guard: when it returns true, TypeScript treats the value as the type the guard promised.',
    B(4, 48, 80, 44, 'v', 'r', 'unknown') + A(84, 70, 104, 70) + B(104, 48, 110, 44, 'isText(v)', 'k', 'v is string') +
    A(214, 60, 238, 30) + A(214, 80, 238, 110) + B(238, 8, 78, 44, 'a string', '', 'inside the if') + B(238, 88, 78, 44, 'unknown', 'dash', 'as before') +
    T(224, 38, 'true', 's m e') + T(224, 104, 'false', 's m e'));

  /* ── Lua ── */
  F['lua-list'] = fig(320, 96, 'Three boxes in a row holding apple, pear and plum. Above them are their positions: 1, 2 and 3. Underneath, a note says that #fruit is 3, and that fruit[0] is nil.',
    'Lua counts from 1: the first item is at position 1, and the last is at position #fruit.',
    ['apple', 'pear', 'plum'].map(function (t, i) { return T(70 + i * 90, 12, String(i + 1), 's m b') + B(30 + i * 90, 24, 80, 32, '"' + t + '"', i === 0 ? 'k' : 'r'); }).join('') +
    T(160, 76, '#fruit is 3, and fruit[0] is nil', 's m'));
  F['lua-scope'] = fig(320, 140, 'A box for the whole program. Inside it, a smaller box for the function f, which holds the line local secret = 7, marked: secret lives here. Below the function, outside it, a note: here, secret is nil.',
    'A local lives from the line that makes it to the end of its block. Outside, the name means nothing.',
    B(6, 6, 308, 128, '', 'dash') + T(16, 20, 'main.lua', 's m l') +
    B(20, 30, 190, 66, '', 'r') + T(30, 46, 'local function f()', 's l mono') + T(42, 64, 'local secret = 7', 's l mono b') + T(30, 84, 'end', 's l mono') +
    A(242, 63, 214, 63) + T(272, 58, 'secret', 's b') + T(272, 72, 'lives here', 's m') +
    T(30, 118, 'print(secret)', 's l mono') + T(304, 118, 'here it’s nil', 's m e'));

  /* ── Level 4: TypeScript, Lua and AI ── */
  F['ts-mapped'] = fig(320, 128, 'On the left, a type User with two keys, name, a string, and age, a number. An arrow marked for each key leads to a new type on the right with the same two keys, each now a boolean.',
    'A mapped type goes through every key of a type, and makes a new property for each.',
    B(6, 14, 116, 100, '', 'r') + T(64, 30, 'User', 's b') + B(16, 42, 96, 26, 'name: string') + B(16, 76, 96, 26, 'age: number') +
    A(124, 64, 196, 64) + T(160, 52, 'for each key', 's m') + T(160, 80, 'K in keyof', 's mono') +
    B(198, 14, 116, 100, '', 'k') + T(256, 30, 'Flags<User>', 's b') + B(208, 42, 96, 26, 'name: boolean') + B(208, 76, 96, 26, 'age: boolean'));
  F['lua-bfs'] = fig(320, 150, 'A grid of squares. The start, S, is in the top left. Each open square is numbered with its distance from the start: 1 next to it, then 2, and so on, spreading out like a ripple, around a wall, until it reaches the end, E, at 6.',
    'Breadth-first search spreads out a step at a time, so the first time it reaches the end is by a shortest path.',
    (function () {
      var g = ['S1#.', '12#.', '#345', '##5E'], out = '';
      g.forEach(function (row, r) { row.split('').forEach(function (ch, c) {
        var x = 80 + c * 40, y = 8 + r * 34, wall = ch === '#';
        out += B(x, y, 36, 30, wall ? '#' : ch === '.' ? '' : ch === 'E' ? 'E 6' : ch, wall ? 'dash' : ch === 'S' || ch === 'E' ? 'k' : '');
      }); });
      return out;
    })());
  F['ai-heads'] = fig(320, 140, 'A vector of four numbers is split into two halves. Each half goes to its own attention head, head 0 and head 1, which each choose a different word to look at: Ann, and saw. Their answers are joined back into one vector of four.',
    'Several heads: each part of the vector does its own attention, and the parts are joined again.',
    B(96, 6, 128, 28, 'one vector of 4', 'r') + A(128, 34, 64, 54) + A(192, 34, 256, 54) +
    B(10, 56, 110, 40, 'head 0', 'k', 'looks at “Ann”') + B(200, 56, 110, 40, 'head 1', 'k', 'looks at “saw”') +
    A(64, 96, 128, 116) + A(256, 96, 192, 116) + B(96, 112, 128, 24, 'joined: 4 again'));
  F['ai-agent'] = fig(320, 156, 'A loop. The model writes a line. The program checks it: an answer ends the loop; a tool call is checked against the list of allowed tools, and a risky one waits for a person’s yes. The tool’s result goes back to the model for the next step.',
    'An agent: the model proposes, the program decides what really runs, and the result goes back in.',
    B(8, 10, 96, 40, 'model', 'k', 'writes a line') + A(104, 30, 136, 30) + B(136, 10, 96, 40, 'program', 'r', 'checks it') +
    A(232, 22, 262, 22) + B(262, 8, 54, 28, 'answer', '') + A(184, 50, 184, 74) +
    B(126, 74, 116, 40, 'allowed tool?', '', 'risky: ask first') + A(184, 114, 184, 128) + B(136, 128, 96, 24, 'run the tool') +
    P('M136 140 C 40 140, 40 80, 56 50', 'k', true) + T(44, 104, 'result', 's m'));

  /* ── Level 4: React ── */
  F['react-memo'] = fig(320, 136, 'App at the top has just drawn again, because its state changed. Below it are three rows wrapped in memo. Tea and Jam were given the same props as last time, so they are skipped, shown dashed. Milk was given a new prop, so it is drawn.',
    'With memo, a child whose props all match last time’s is skipped. Only the one with a changed prop is drawn.',
    B(110, 6, 100, 40, 'App', 'k', 'state changed') + A(140, 46, 54, 84) + A(160, 46, 160, 84) + A(180, 46, 266, 84) +
    B(8, 86, 92, 44, 'Row: Tea', 'dash', 'skipped') + B(114, 86, 92, 44, 'Row: Jam', 'dash', 'skipped') + B(220, 86, 92, 44, 'Row: Milk', 'r', 'prop changed'));
  F['react-boundary'] = fig(320, 132, 'An app with three panels, each inside a dashed error boundary of its own. Sales and Weather show as normal. The third panel, Shares, threw an error, so its boundary shows a fallback in its place. The note underneath says the other panels carry on.',
    'Each boundary catches errors from the components inside it, and shows its fallback in their place. The rest carries on.',
    B(4, 4, 312, 124, '', 'dash') + T(14, 18, 'App', 's m l') +
    [['Sales', ''], ['Weather', ''], ['fallback', 'r']].map(function (p, i) { var x = 14 + i * 100; return B(x, 26, 92, 66, '', 'dash') + T(x + 46, 40, 'Boundary', 's m') + B(x + 6, 48, 80, 36, p[0], p[1], p[1] ? 'Shares broke' : ''); }).join('') +
    T(160, 112, 'one panel fails, two carry on', 's m'));
  F['react-history'] = fig(320, 132, 'Three boxes: past holding 0 and 1, now holding 11, and future, empty. Arrows above, marked Undo, show the last of past moving into now, and now moving to the front of future. Arrows below, marked Redo, go the other way.',
    'Undo moves one step towards the future side, and Redo moves it back. A new change empties future.',
    B(8, 36, 100, 48, 'past', '', '0, 1') + B(118, 36, 84, 48, 'now', 'k', '11') + B(212, 36, 100, 48, 'future', '', 'empty') +
    P('M70 36 C 70 12, 146 12, 146 34', 'k', true) + P('M174 34 C 174 12, 250 12, 250 36', 'k', true) + T(160, 12, 'Undo', 's m b') +
    P('M250 84 C 250 108, 174 108, 174 86', 'r', true) + P('M146 86 C 146 108, 70 108, 70 84', 'r', true) + T(160, 124, 'Redo', 's m b'));

  /* ── Level 4: Next.js ── */
  F['next-stream'] = fig(320, 140, 'Two versions of the same page. On the left, what is sent at once: the name and price of a teapot, and a dashed fallback saying Loading reviews. An arrow marked later leads to the right, where the reviews have been streamed in to take the fallback’s place.',
    'Streaming: everything outside the Suspense is sent at once, and the slow part follows down the same connection.',
    B(6, 8, 132, 124, '', 'r') + T(72, 22, 'sent at once', 's m') + B(16, 30, 112, 24, 'Blue teapot') + B(16, 60, 112, 24, '£24') + B(16, 92, 112, 30, 'Loading…', 'dash') +
    A(142, 76, 176, 76) + T(159, 66, 'later', 's m') +
    B(180, 8, 134, 124, '', 'r') + T(247, 22, 'streamed in', 's m') + B(190, 30, 114, 24, 'Blue teapot') + B(190, 60, 114, 24, '£24') + B(190, 92, 114, 30, 'Pours well', 'k'));
  F['next-waterfall'] = fig(320, 130, 'Two timelines. One after another: the weather bar, 300 milliseconds long, and then the news bar, 150 long, after it, ending at 450. Side by side: both bars start together, and everything is done at 300.',
    'Awaiting one request after another adds their times. Start both, then wait with Promise.all, and only the slowest counts.',
    T(8, 14, 'One after another', 's m l') + B(8, 20, 170, 22, 'weather', 'r') + B(178, 20, 85, 22, 'news', 'r') + T(312, 36, '450 ms', 's m e') +
    T(8, 70, 'Side by side', 's m l') + B(8, 76, 170, 22, 'weather', 'k') + B(8, 102, 85, 22, 'news', 'k') + T(312, 92, '300 ms', 's m e'));
  F['next-groups'] = fig(320, 118, 'Three files on the left: (shop)/page.js, (shop)/basket and (help)/faq. Each has an arrow to the address it answers at: /, /basket and /faq. The group names in brackets don’t appear in any address.',
    'A folder in brackets groups pages under a layout of its own, and leaves no trace in the address.',
    [['(shop)/page.js', '/'], ['(shop)/basket', '/basket'], ['(help)/faq', '/faq']].map(function (r, i) { var y = 8 + i * 36; return B(8, y, 150, 28, r[0], i < 2 ? 'r' : 'k') + A(160, y + 14, 196, y + 14) + B(198, y, 114, 28, r[1], ''); }).join(''));

  /* ── Level 4: Cloudflare ── */
  F['cf-do'] = fig(320, 140, 'On the left, requests from three places: London, Tokyo and São Paulo. The two for the post tea both lead to one box, the object called tea. The one for cake leads to a second box, the object called cake. Each object holds its own count.',
    'One object for each name: every request about tea reaches the same instance, wherever it came from.',
    [['London: tea', 8], ['Tokyo: cake', 54], ['São Paulo: tea', 100]].map(function (r) { return B(6, r[1], 116, 30, r[0], 'r'); }).join('') +
    A(122, 23, 196, 36) + A(122, 115, 196, 48) + A(122, 69, 196, 98) +
    B(198, 18, 116, 44, 'object: tea', 'k', 'likes: 2') + B(198, 80, 116, 44, 'object: cake', 'k', 'likes: 1'));
  F['cf-queue'] = fig(320, 150, 'A request reaches fetch, which sends a message to the queue and answers 202 at once. The queue hands messages in batches to the queue function. A message that fails is retried after a delay, and after too many tries it moves to a dead letter queue.',
    'A queue splits the work: fetch answers at once, and queue() does the slow part later, retrying what fails.',
    B(6, 10, 92, 40, 'fetch()', 'r', 'answers 202') + A(98, 30, 120, 30) + B(122, 10, 80, 40, 'queue', '', 'messages') + A(202, 30, 222, 30) + B(224, 10, 90, 40, 'queue()', 'k', 'a batch') +
    P('M269 50 C 269 84, 162 84, 162 52', 'r', true) + T(216, 88, 'retry, later', 's m') +
    A(269, 50, 269, 104) + B(214, 106, 100, 36, 'dead letters', 'dash') + T(208, 128, 'after too many tries', 's m e'));
  /* ── Windows, firmware and routers: maps of screens that look different on every machine, drawn rather than photographed ── */
  F['win-taskman'] = fig(320, 196, 'A map of the Performance tab of Task Manager on Windows. Down the left, marked 1, each part with how busy it is: CPU 35%, Memory 48%, Disk 6%, and GPU 100%, which is chosen. On the right, marked 2, a graph of the GPU over the last minute, climbing to the top and staying there.',
    'Task Manager’s Performance tab: how busy each part is (1), and the last minute of the one chosen (2). Here the graphics card is flat out, so it’s the bottleneck.',
    T(8, 14, 'Task Manager', 'b l') + B(150, 4, 76, 20, 'Processes') + B(230, 4, 82, 20, 'Performance', 'k') +
    [['CPU', '35%'], ['Memory', '48%'], ['Disk', '6%'], ['GPU', '100%']].map(function (r, i) { return B(8, 34 + i * 38, 96, 32, r[0], i === 3 ? 'k' : 'r', r[1]); }).join('') + N(112, 50, '1') +
    B(124, 34, 188, 146, '', 'dash') + T(132, 48, 'GPU', 'b l') + T(304, 48, '100%', 'b e') + T(132, 62, 'busy, over the last minute', 's l m') +
    P('M132 168 L160 162 L180 140 L196 104 L214 80 L236 76 L304 76', 'k') + N(296, 150, '2'));
  F['uefi-screen'] = fig(320, 190, 'A map of a motherboard’s settings screen. A bar across the top says Firmware settings. Below it, marked 1, the memory: 32 GB in two sticks, running at 4800 MT/s, with its profile off. Marked 2, the storage: one NVMe drive of 1 TB. Marked 3, the CPU’s temperature: 41 °C. At the bottom, the boot order, and the keys to save or to leave without saving.',
    'A motherboard’s settings screen. Every maker’s looks different, but the same three things are there to check: the memory (1), the drive (2) and the CPU’s temperature (3).',
    B(8, 6, 304, 24, 'Firmware settings', 'k') +
    B(8, 38, 196, 48, '', 'r') + N(22, 52, '1') + T(36, 52, 'Memory: 32 GB, 2 sticks', 'b l s') + T(36, 70, '4800 MT/s · profile: off', 's l m') +
    B(8, 92, 196, 40, '', 'r') + N(22, 106, '2') + T(36, 106, 'Storage', 'b l s') + T(36, 122, 'NVMe drive, 1 TB', 's l m') +
    B(212, 38, 100, 94, '', 'r') + N(226, 52, '3') + T(262, 76, 'CPU', 's m') + T(262, 100, '41 °C', 'b') + T(262, 118, 'temperature', 's m') +
    T(8, 150, 'Boot order: Windows Boot Manager, USB', 's l') + T(8, 172, 'F10  save and exit', 's l mono') + T(312, 172, 'Esc  leave', 's e mono'));
  F['router-devices'] = fig(320, 178, 'A map of a home router’s settings page. Down the left are its sections: Status, Wi-Fi, Devices, which is chosen, and Port forwarding. On the right, a list of connected devices with their addresses: a phone at 192.168.1.23, a laptop at .24, a TV at .40, a printer at .30, and, marked 1, a device with no name at 192.168.1.77.',
    'A router’s list of connected devices. Every router’s page looks different, but most have this list somewhere. A device you can’t account for (1) is worth looking into.',
    [['Status', ''], ['Wi-Fi', ''], ['Devices', 'k'], ['Port fwd', '']].map(function (r, i) { return B(8, 8 + i * 30, 72, 24, r[0], r[1] || 'r'); }).join('') +
    B(88, 8, 224, 160, '', 'dash') + T(98, 22, 'Name', 's l b') + T(196, 22, 'Address', 's l b') +
    [['Phone', '192.168.1.23'], ['Laptop', '192.168.1.24'], ['TV', '192.168.1.40'], ['Printer', '192.168.1.30']].map(function (r, i) { return T(98, 46 + i * 24, r[0], 's l') + T(196, 46 + i * 24, r[1], 's l mono'); }).join('') +
    B(92, 134, 216, 26, '', 'bad') + T(98, 147, '(no name)', 's l b') + T(196, 147, '192.168.1.77', 's l mono') + N(300, 128, '1'));
  F['router-forward'] = fig(320, 132, 'A map of a port forwarding rule on a router’s settings page. Its name is Home server. Marked 1, the outside port, 443, over TCP. An arrow leads to, marked 2, the device inside: 192.168.1.30, port 443. A switch shows the rule is on.',
    'A port forward: whatever arrives from the internet on the outside port (1) goes to that device and port inside (2).',
    T(8, 14, 'Port forwarding', 'b l') + B(232, 4, 80, 20, 'Rule on', 'ok') +
    B(8, 34, 304, 22, 'Home server', 'r') +
    B(8, 66, 124, 48, '', 'dash') + N(22, 80, '1') + T(36, 80, 'Outside', 's l m') + T(36, 100, '443 TCP', 'b l mono') + A(134, 90, 172, 90) +
    B(174, 66, 138, 48, '', 'k') + N(188, 80, '2') + T(202, 80, 'Inside', 's l on') + T(202, 100, '192.168.1.30:443', 's l mono on'));
  F['router-reserve'] = fig(320, 112, 'A map of a DHCP reservation on a router’s settings page. A network card’s MAC address, 00:1a:2b:3c:4d:5e, labelled NAS, has an arrow to the address it always gets: 192.168.1.30.',
    'A reservation: the router always lends this card (by its MAC address) the same IP address.',
    T(8, 14, 'DHCP reservations', 'b l') + B(8, 28, 156, 48, 'NAS', 'r', '00:1a:2b:3c:4d:5e') + A(166, 52, 190, 52) + B(192, 28, 120, 48, '192.168.1.30', 'k', 'always') +
    T(160, 98, 'the device still asks; the answer never changes', 's m'));

  /* ── Routers and switches ── */
  F['rs-office'] = fig(320, 186, 'The practice office. The router R1 is at the top. Its interface g0/0 is cabled to switch S1, which has PC1 to PC4 plugged in, at 192.168.1.10 to .13. Its interface g0/1 is cabled to switch S2, with PC5 at 192.168.2.10.',
    'The practice office: one router between two networks, each on a switch of its own.',
    L(140, 42, 80, 70) + L(180, 42, 260, 70) + L(80, 104, 24, 128) + L(80, 104, 64, 128) + L(80, 104, 104, 128) + L(80, 104, 144, 128) + L(260, 104, 260, 128) +
    B(120, 8, 80, 34, 'R1', 'k', 'router') + T(94, 52, 'g0/0', 's mono m') + T(228, 52, 'g0/1', 's mono m') +
    B(30, 70, 100, 34, 'S1', 'r', 'switch') + B(220, 70, 80, 34, 'S2', 'r', 'switch') +
    B(6, 128, 36, 30, 'PC1', '', '.10') + B(46, 128, 36, 30, 'PC2', '', '.11') + B(86, 128, 36, 30, 'PC3', '', '.12') + B(126, 128, 36, 30, 'PC4', '', '.13') + B(242, 128, 36, 30, 'PC5', '', '.10') +
    T(84, 176, '192.168.1.0/24', 's mono m') + T(260, 176, '192.168.2.0/24', 's mono m'));
  F['rs-vlan'] = fig(320, 150, 'Switch S1, split in two. On the left is VLAN 10, called STAFF, with ports fa0/1 and fa0/2, where PC1 and PC2 are plugged in. On the right is VLAN 20, called GUESTS, with ports fa0/3 and fa0/4, for PC3 and PC4. Nothing passes from one side to the other.',
    'One switch, two networks: ports in different VLANs can’t reach each other.',
    T(160, 12, 'switch S1', 's m') + B(8, 20, 304, 58, '', 'dash') + B(16, 28, 134, 42, 'VLAN 10', 'k', 'STAFF') + B(170, 28, 134, 42, 'VLAN 20', 'r', 'GUESTS') + L(160, 24, 160, 74) +
    L(50, 70, 50, 102) + L(116, 70, 116, 102) + L(204, 70, 204, 102) + L(270, 70, 270, 102) +
    B(22, 102, 56, 30, 'PC1', '', 'fa0/1') + B(88, 102, 56, 30, 'PC2', '', 'fa0/2') + B(176, 102, 56, 30, 'PC3', '', 'fa0/3') + B(242, 102, 56, 30, 'PC4', '', 'fa0/4') +
    T(160, 145, 'nothing crosses from one VLAN to the other', 's m'));
  /* Routers and switches, Level 2: a trunk, a router on a stick, routes there and back, DHCP passed on, and SSH from one console */
  F['rs-trunk'] = fig(320, 176, 'Two switches, S1 and S2, joined by one cable called a trunk. On S1 are PC1 in VLAN 10 and PC3 in VLAN 20. On S2 are PC5 in VLAN 10 and PC6 in VLAN 20. Frames on the trunk carry a tag, 10 or 20, saying which VLAN they belong to.',
    'One trunk carries every VLAN between the switches. Each frame on it carries its VLAN’s tag.',
    T(160, 14, 'one cable, every VLAN', 's m') + L(110, 52, 210, 52, 'k') + T(160, 44, 'trunk', 's b') + B(130, 60, 26, 20, '10', 'k') + B(164, 60, 26, 20, '20', 'r') +
    B(20, 34, 90, 36, 'S1', 'r', 'g0/2') + B(210, 34, 90, 36, 'S2', 'r', 'g0/2') +
    L(46, 70, 32, 116) + L(84, 70, 92, 116) + L(236, 70, 228, 116) + L(274, 70, 288, 116) +
    B(6, 116, 52, 32, 'PC1', 'k', 'VLAN 10') + B(66, 116, 52, 32, 'PC3', '', 'VLAN 20') + B(202, 116, 52, 32, 'PC5', 'k', 'VLAN 10') + B(262, 116, 52, 32, 'PC6', '', 'VLAN 20') +
    T(160, 168, 'the far switch reads the tag, and takes it off', 's m'));
  F['rs-stick'] = fig(320, 192, 'The router R1 at the top, with one cable down to switch S1. The router’s port g0/0 is split into two subinterfaces: g0/0.10 with the address 192.168.10.1, for VLAN 10, and g0/0.20 with 192.168.20.1, for VLAN 20. The cable is a trunk. On S1, PC1 is in VLAN 10 and PC3 in VLAN 20. Traffic from PC1 to PC3 goes up the cable to the router and back down.',
    'A router on a stick: one cable, and a subinterface for each VLAN.',
    B(104, 8, 112, 40, 'R1', 'k', 'g0/0') + T(52, 22, 'g0/0.10', 's mono m') + T(52, 36, '192.168.10.1', 's mono m') + T(268, 22, 'g0/0.20', 's mono m') + T(268, 36, '192.168.20.1', 's mono m') +
    L(160, 48, 160, 90, 'k') + A(146, 88, 146, 52, 'cool') + A(174, 52, 174, 88, 'cool') + T(240, 72, 'trunk: 10 and 20', 's m') + B(110, 90, 100, 34, 'S1', 'r', 'switch') +
    L(132, 124, 72, 148) + L(188, 124, 248, 148) + B(32, 148, 80, 34, 'PC1', 'k', 'VLAN 10') + B(208, 148, 80, 34, 'PC3', '', 'VLAN 20'));
  F['rs-routes'] = fig(320, 156, 'Two routers joined by a link, 10.0.0.0/30. R1, on the left, has the address .1 on the link and the network 192.168.1.0/24 behind it. R2, on the right, has .2 and the network 192.168.3.0/24. R1 has a route to 192.168.3.0 via 10.0.0.2. R2 has a default route, for anything else, via 10.0.0.1.',
    'Each router needs a route to the other side, and the way back needs one too.',
    T(65, 20, '192.168.1.0/24', 's mono m') + T(255, 20, '192.168.3.0/24', 's mono m') + L(65, 26, 65, 40) + L(255, 26, 255, 40) +
    B(20, 40, 90, 40, 'R1', 'k', '10.0.0.1') + B(210, 40, 90, 40, 'R2', 'k', '10.0.0.2') + L(110, 60, 210, 60, 'k') + T(160, 52, '10.0.0.0/30', 's mono m') +
    T(65, 100, 'to 192.168.3.0', 's m') + T(65, 114, 'via 10.0.0.2', 's mono') + T(255, 100, 'anything else', 's m') + T(255, 114, 'via 10.0.0.1', 's mono') +
    T(160, 146, 'a route there, and a route back', 's m'));
  F['rs-relay'] = fig(320, 164, 'Three boxes in a row: PC1, the router R1, and the router R2. PC1 asks for an address by broadcast, which R1 hears and does not pass on by itself. With ip helper-address 10.0.0.2 on its g0/0, R1 sends the request on to R2, which has the pool, and passes R2’s answer back to PC1.',
    'A router passes DHCP requests on to a server elsewhere, and passes the answers back.',
    B(6, 56, 62, 40, 'PC1', '', 'asks') + B(120, 56, 80, 40, 'R1', 'k', 'g0/0 helper') + B(252, 56, 62, 40, 'R2', 'k', 'pool') +
    A(68, 68, 118, 68) + A(118, 86, 70, 86) + A(200, 68, 250, 68) + A(250, 86, 202, 86) +
    N(94, 46, '1') + T(94, 112, 'broadcast', 's m') + N(226, 46, '2') + T(226, 112, 'passed on', 's m') +
    T(160, 136, 'ip helper-address 10.0.0.2', 's mono') + T(160, 154, 'R2 answers to 192.168.1.1, so it needs a route back', 's m'));
  F['rs-hop'] = fig(320, 172, 'A laptop with a console cable into router R1, whose prompt is R1#. From R1, ssh -l admin reaches switch S1 at 192.168.1.2, whose prompt is S1>, and switch S2 at 192.168.2.2. Typing exit on a switch closes the connection and brings you back to R1.',
    'One console cable, and every other device over SSH. The prompt says where you are.',
    B(8, 10, 72, 36, 'You', 'r', 'console') + L(80, 28, 120, 28, 'k') + B(120, 10, 80, 36, 'R1', 'k', 'R1#') +
    A(144, 46, 80, 102, 'dash') + A(176, 46, 240, 102, 'dash') + T(60, 70, 'ssh -l admin', 's mono m') + T(260, 70, 'ssh -l admin', 's mono m') +
    B(20, 102, 120, 36, 'S1', 'r', '192.168.1.2') + B(180, 102, 120, 36, 'S2', 'r', '192.168.2.2') +
    T(160, 162, 'exit closes the connection: back to R1#', 's m'));
  /* Routers and switches, Level 3: where access lists go, NAT, a secure port, a loop with one end blocked, and EtherChannel */
  F['rs-acl'] = fig(320, 180, 'Router R1 in the middle. On the left, the guests’ network comes in on g0/0.20, where an extended list checks packets on their way in. On the right, g0/1 leads to the server room, where a standard list checks packets on their way out.',
    'An extended list goes near where traffic comes from; a standard list near where it’s going.',
    B(8, 50, 80, 40, 'Guests', '', 'VLAN 20') + B(120, 50, 80, 40, 'R1', 'k', 'router') + B(232, 50, 80, 40, 'Servers', '', '192.168.2.0') + L(88, 70, 120, 70) + L(200, 70, 232, 70) +
    T(104, 40, 'g0/0.20', 's mono m') + T(216, 40, 'g0/1', 's mono m') + L(104, 112, 104, 74, 'dash') + L(216, 112, 216, 74, 'dash') +
    B(8, 112, 144, 34, 'extended', 'r', 'in, near the source') + B(168, 112, 144, 34, 'standard', 'r', 'out, near where it’s going') +
    T(160, 168, 'the first line that matches decides', 's m'));
  F['rs-nat'] = fig(320, 170, 'PC1, at 192.168.10.10, sends to WEB on the internet. Its packet reaches R1 by an inside interface and leaves by the outside one, g0/2, with its source changed to 203.0.113.2. WEB’s answer comes back to 203.0.113.2, and R1 changes it back to 192.168.10.10.',
    'NAT swaps a private address for a public one on the way out, and back on the way in.',
    T(100, 24, 'from', 's m') + T(100, 38, '192.168.10.10', 's mono') + T(220, 24, 'from', 's m') + T(220, 38, '203.0.113.2', 's mono') +
    B(6, 50, 70, 40, 'PC1', '', 'private') + B(125, 50, 70, 40, 'R1', 'k', 'NAT') + B(244, 50, 70, 40, 'WEB', '', 'internet') +
    A(76, 62, 123, 62) + A(195, 62, 242, 62) + A(242, 80, 197, 80, 'cool') + A(123, 80, 78, 80, 'cool') + T(100, 104, 'inside', 's m') + T(220, 104, 'outside: g0/2', 's m') +
    T(160, 136, 'inside local  192.168.10.10', 's mono') + T(160, 154, 'inside global  203.0.113.2', 's mono'));
  F['rs-secure'] = fig(320, 180, 'Switch S1’s port fa0/2 knows one card, PC2’s, kept in its settings as sticky. PC2 has been unplugged, and a laptop with a different card plugged in instead. The port counts a violation and is err-disabled: shut until someone brings it back with shutdown and no shutdown.',
    'A secure port takes only the cards it knows. A stranger shuts it down.',
    B(100, 8, 120, 36, 'S1', 'r', 'switch') + L(160, 44, 160, 80) + T(168, 62, 'fa0/2 knows PC2’s card', 's m l') +
    L(160, 80, 70, 110, 'dash') + L(160, 80, 250, 110, 'warm') + T(48, 98, 'unplugged', 's m') +
    B(20, 110, 100, 36, 'PC2', 'ok', 'known card') + B(200, 110, 100, 36, 'Laptop', 'bad', 'a stranger') +
    T(160, 168, 'violation: the port is err-disabled', 's m'));
  F['rs-loop'] = fig(320, 180, 'Switches S1 and S2 joined by two cables, g0/2 and fa0/8. S1 is the root bridge. S2’s root port is g0/2, the cheaper way to the root. S2’s end of fa0/8 is blocked, so there is one path between them, and frames can’t go round and round.',
    'Spanning tree blocks one end of the spare link, so there’s one path.',
    B(10, 40, 90, 40, 'S1', 'k', 'root bridge') + B(220, 40, 90, 40, 'S2', 'r', 'root port g0/2') + L(100, 52, 220, 52, 'k') + L(100, 70, 220, 70, 'dash') +
    B(204, 64, 12, 12, '', 'bad') + T(160, 44, 'g0/2: cost 4', 's mono m') + T(160, 86, 'fa0/8: cost 19', 's mono m') +
    L(55, 80, 55, 120) + L(265, 80, 265, 120) + B(25, 120, 60, 30, 'PC1', '', 'fa0/1') + B(235, 120, 60, 30, 'PC5', '', 'fa0/1') +
    T(160, 128, 'S2’s end of fa0/8:', 's m') + T(160, 142, 'Altn BLK', 's mono') + T(160, 170, 'one path, so no loop', 's m'));
  F['rs-channel'] = fig(320, 152, 'Switches S1 and S2 joined by two cables, fa0/7 and fa0/8. EtherChannel bundles them into one link, Port-channel1, agreed with LACP. Spanning tree sees one link, so neither cable is blocked, and traffic is shared between them.',
    'Two cables, bundled with LACP into one Port-channel. Nothing is blocked.',
    B(126, 46, 68, 48, '', 'dash') + B(20, 50, 90, 40, 'S1', 'r', 'active') + B(210, 50, 90, 40, 'S2', 'r', 'active') + L(110, 62, 210, 62, 'k') + L(110, 78, 210, 78, 'k') +
    T(160, 36, 'Port-channel1', 's b') + T(160, 112, 'fa0/7 and fa0/8', 's mono m') + T(160, 140, 'spanning tree sees one link', 's m'));
  /* Routers and switches, Level 4: OSPF neighbours, three routers and their costs, an IPv6 address, HSRP, NTP's strata, and the layers to check */
  F['rs-ospf'] = fig(320, 168, 'Two routers, R1 and R2, joined by the link 10.0.0.0/30. Each sends hellos to the other every 10 seconds, and they swap what they know. R1 has 192.168.1.0/24 behind it, and R2 has 192.168.3.0/24. Each ends up with a route to the other’s network, marked O.',
    'Neighbours swap what they know. Each router then works out its own shortest way to every network.',
    T(65, 16, '192.168.1.0/24', 's mono m') + T(255, 16, '192.168.3.0/24', 's mono m') + L(65, 22, 65, 36) + L(255, 22, 255, 36) +
    B(20, 36, 90, 40, 'R1', 'k', '1.1.1.1') + B(210, 36, 90, 40, 'R2', 'k', '2.2.2.2') + L(110, 56, 210, 56, 'k') + T(160, 48, '10.0.0.0/30', 's mono m') +
    A(126, 72, 194, 72, 'cool') + A(194, 82, 126, 82, 'cool') + T(160, 98, 'hellos, then all they know', 's m') +
    T(65, 124, 'learns', 's m') + T(65, 140, 'O 192.168.3.0/24', 's mono') + T(255, 124, 'learns', 's m') + T(255, 140, 'O 192.168.1.0/24', 's mono') +
    T(160, 162, 'no route typed by hand', 's m'));
  F['rs-tri'] = fig(320, 210, 'Three routers in a triangle. R1 at the top left has the office, 192.168.1.0/24. R2 at the top right has 192.168.2.0/24. R3 at the bottom leads to the internet provider. Every link costs 1. From R1 to R2’s network, the way straight to R2 costs 2, and the way round by R3 costs 3, so OSPF goes straight to R2.',
    'Each link costs 1 here. The cheapest total wins: straight to R2 costs 2, round by R3 costs 3.',
    T(160, 14, 'R1 to 192.168.2.0', 's b') + B(20, 26, 80, 36, 'R1', 'k', '192.168.1.0') + B(220, 26, 80, 36, 'R2', 'k', '192.168.2.0') + B(120, 112, 80, 36, 'R3', 'k', 'to the ISP') +
    L(100, 44, 220, 44, 'k') + L(60, 62, 140, 112) + L(260, 62, 180, 112) + T(160, 34, 'cost 1', 's m') + T(86, 96, 'cost 1', 's m e') + T(234, 96, 'cost 1', 's m l') +
    T(160, 168, 'straight: 1 + 1 = 2', 's mono') + T(160, 184, 'round by R3: 1 + 1 + 1 = 3', 's mono m') + T(160, 202, 'the lowest total cost wins', 's m'));
  F['rs-v6'] = fig(320, 150, 'The IPv6 address 2001:0db8:0000:0001:0000:0000:0000:0010, in eight groups. The first four groups, 64 bits, are the network’s prefix. The last four are the interface’s own part. Leading zeros go, and the run of zero groups becomes a double colon, giving 2001:db8:0:1::10/64.',
    'Eight groups of 16 bits. The first 64 bits name the network, the rest the device.',
    T(160, 16, '2001:0db8:0000:0001:0000:0000:0000:0010', 's mono') + B(10, 26, 146, 34, 'prefix', 'k', 'the network, /64') + B(164, 26, 146, 34, 'interface ID', 'r', 'the device') +
    T(160, 80, 'leading zeros go: 0db8 → db8, 0000 → 0', 's m') + T(160, 98, 'one run of zero groups → ::', 's m') + B(60, 110, 200, 30, '2001:db8:0:1::10/64', 'dash'));
  F['rs-hsrp'] = fig(320, 212, 'Two routers on the office network: R1 at 192.168.1.2, active, and R2 at 192.168.1.3, standing by. Together they answer for a virtual router at 192.168.1.1, which is every PC’s gateway. If R1 fails, R2 takes over the virtual address, and the PCs carry on.',
    'Two routers, one virtual gateway. The standby takes over if the active router fails.',
    B(20, 10, 100, 40, 'R1', 'k', 'active, .2') + B(200, 10, 100, 40, 'R2', 'r', 'standby, .3') + B(100, 66, 120, 36, '192.168.1.1', 'dash', 'virtual gateway') +
    L(70, 50, 120, 66, 'dash') + L(250, 50, 200, 66, 'dash') + L(160, 102, 160, 122) + B(110, 122, 100, 30, 'S1', 'r') + L(130, 152, 70, 166) + L(190, 152, 250, 166) +
    B(30, 166, 80, 22, 'PC1', '') + B(210, 166, 80, 22, 'PC4', '') + T(160, 204, 'every PC’s gateway: 192.168.1.1', 's mono m'));
  F['rs-ntp'] = fig(320, 128, 'A chain of clocks. TIME, a time server with its own clock from GPS, is stratum 1. R1 takes its time from TIME, and is stratum 2. S1 takes its time from R1, and is stratum 3.',
    'Each step away from the source of exact time adds one to the stratum.',
    B(6, 40, 90, 44, 'TIME', 'k', 'stratum 1') + B(115, 40, 90, 44, 'R1', 'r', 'stratum 2') + B(224, 40, 90, 44, 'S1', 'r', 'stratum 3') + A(96, 62, 113, 62) + A(205, 62, 222, 62) +
    T(51, 26, 'GPS', 's m') + T(160, 26, 'ntp server', 's mono m') + T(269, 26, 'ntp server', 's mono m') + T(160, 112, 'the time flows from left to right', 's m'));
  F['rs-layers'] = fig(320, 200, 'Four layers, from the bottom up. At the bottom, the cable and the interface: show ip interface brief. Then switching: show vlan brief and show interfaces trunk. Then routing: show ip route, OSPF’s neighbours, and traceroute. At the top, what filters: show access-lists. Start at the bottom and work up.',
    'Check from the bottom up. A fault low down breaks every layer above it.',
    B(40, 150, 240, 40, 'cable and interface', 'k', 'show ip interface brief') + B(40, 104, 240, 40, 'switching', 'r', 'show vlan brief, interfaces trunk') +
    B(40, 58, 240, 40, 'routing', 'r', 'show ip route, ospf, traceroute') + B(40, 12, 240, 40, 'what filters', 'r', 'show access-lists') + A(20, 176, 20, 18, 'cool') + T(20, 190, 'start', 's m'));
  F['rs-aaa'] = fig(320, 206, 'Sam signs in to router R1 over SSH. R1 asks SRV, the RADIUS server at 192.168.2.20, whether the name and password are right, and SRV answers yes or no. Under R1 is its own list of users, with admin on it, which is used only if SRV doesn’t answer.',
    'The router asks the server. Its own users are for when no answer comes.',
    B(6, 40, 74, 44, 'Sam', 'r', 'at a PC') + B(122, 40, 76, 44, 'R1', 'k', 'asks') + B(240, 40, 74, 44, 'SRV', 'k', 'RADIUS') +
    A(80, 62, 120, 62) + A(198, 54, 238, 54) + A(240, 72, 200, 72, 'cool') + T(100, 26, 'ssh', 's mono m') + T(219, 26, 'yes or no?', 's m') +
    L(160, 84, 160, 128, 'dash') + B(98, 128, 124, 40, 'own users', 'dash', 'admin') + T(168, 108, 'only if no answer', 's m l') + T(160, 190, 'group radius local', 's mono'));
  F['rs-channels'] = fig(320, 158, 'The 2.4 GHz band, with channels 1 to 13 marked along it. Three humps stand side by side, over channels 1, 6 and 11, without touching. A dashed hump over channel 3 overlaps the humps on both sides of it.',
    'Channels 1, 6 and 11 fit side by side. One on channel 3 would spoil two of them.',
    (function () {
      var x = function (c) { return 46 + (c - 1) * 20; }, hump = function (c, k) { var a = x(c); return '<path class="fl ' + k + '" style="fill:none" d="M' + (a - 40) + ' 104C' + (a - 36) + ' 34 ' + (a + 36) + ' 34 ' + (a + 40) + ' 104"/>'; };
      var o = L(2, 104, 318, 104), c;
      for (c = 1; c <= 13; c++) o += L(x(c), 104, x(c), 108) + T(x(c), 118, String(c), 's mono' + (c === 1 || c === 6 || c === 11 ? ' b' : ' m'));
      return o + hump(1, 'k') + hump(6, 'k') + hump(11, 'k') + hump(3, 'dash') + T(x(1), 40, 'AP 1', 's b') + T(x(6), 40, 'AP 2', 's b') + T(x(11), 40, 'AP 3', 's b') + T(160, 142, 'each is about 20 MHz wide, four channels', 's m');
    })());
  F['rs-capwap'] = fig(320, 188, 'Two ways to connect an access point. On the left, with a controller: the access point is on an access port, and all its traffic goes through a CAPWAP tunnel to the controller, whose own port is a trunk. On the right, on its own: the access point puts each network’s traffic in its VLAN, so its port is a trunk.',
    'With a controller, the AP’s port is an access port. On its own, it needs a trunk.',
    T(80, 12, 'with a controller', 's b') + T(240, 12, 'on its own', 's b') + L(160, 6, 160, 182, 'dash') +
    B(46, 24, 68, 32, 'AP', 'k') + B(46, 84, 68, 32, 'S1', 'r') + B(46, 144, 68, 32, 'WLC', 'k') + L(80, 56, 80, 84) + L(80, 116, 80, 144) + T(88, 70, 'access', 's m l') + T(88, 130, 'trunk', 's m l') +
    A(38, 40, 38, 160, 'cool') + T(33, 100, 'tunnel', 's m e') +
    B(206, 24, 68, 32, 'AP', 'k') + B(206, 84, 68, 32, 'S1', 'r') + L(240, 56, 240, 84) + T(248, 70, 'trunk', 's m l') + T(240, 134, 'VLANs 10 and 20,', 's m') + T(240, 150, 'and its own, untagged', 's m'));
  F['rs-wifi'] = fig(320, 214, 'LAPTOP joins the Staff network and PHONE joins the Guest network, both on the access point AP1. A trunk goes from AP1 to switch S1, and another from S1 to router R1, which has a gateway for VLAN 10, 192.168.10.1, and one for VLAN 20, 192.168.20.1.',
    'Two names in the air become two VLANs on the wire, and two gateways on the router.',
    B(14, 8, 96, 40, 'LAPTOP', 'r', 'Staff') + B(210, 8, 96, 40, 'PHONE', 'r', 'Guest') + L(80, 48, 134, 72, 'dash') + L(240, 48, 186, 72, 'dash') + B(116, 72, 88, 32, 'AP1', 'k') +
    L(160, 104, 160, 122) + T(168, 113, 'trunk', 's m l') + B(116, 122, 88, 30, 'S1', 'r') + L(160, 152, 160, 170) + T(168, 161, 'trunk', 's m l') + B(116, 170, 88, 34, 'R1', 'k') +
    T(54, 180, 'VLAN 10', 's b') + T(54, 195, '192.168.10.1', 's mono m') + T(266, 180, 'VLAN 20', 's b') + T(266, 195, '192.168.20.1', 's mono m'));
  F['rs-merge'] = fig(320, 222, 'The backup file has lines A and B. The router is running A and a wrong line, X. Copying the file in is a merge, and gives A, X and B: the wrong line stays. configure replace gives A and B, the same as the file.',
    'A merge only adds. A replacement also takes away what isn’t in the file.',
    B(90, 6, 140, 40, 'A  B', 'dash', 'the backup') + T(80, 66, 'running now', 's m') + T(240, 66, 'running now', 's m') + L(160, 56, 160, 214, 'dash') +
    B(20, 76, 120, 32, 'A  X', 'r') + B(180, 76, 120, 32, 'A  X', 'r') + A(80, 110, 80, 156) + A(240, 110, 240, 156) + T(88, 132, 'copy', 's mono l') + T(248, 132, 'configure', 's mono l') + T(248, 144, 'replace', 's mono l') +
    B(20, 158, 120, 32, 'A  X  B', 'r') + B(180, 158, 120, 32, 'A  B', 'k') + T(80, 206, 'X stays', 's b') + T(240, 206, 'X is gone', 's b'));
  F['rs-api'] = fig(320, 132, 'A script on your computer sends router R1 a request over HTTPS, with a method, GET, and an address for the interface g0/1. R1 answers with a status code, 200, and the interface’s settings as JSON.',
    'A request has a method and an address. The answer has a number, and often some data.',
    B(6, 40, 82, 52, 'script', 'r', 'yours') + B(232, 40, 82, 52, 'R1', 'k', 'the router') + A(90, 54, 230, 54) + A(230, 80, 90, 80, 'cool') +
    T(160, 42, 'GET …/interface=…', 's mono') + T(160, 96, '200 OK, and JSON', 's mono') + T(160, 120, 'over HTTPS, signed in', 's m'));
  F['rs-planes'] = fig(320, 208, 'Two pictures. On the left, each router decides for itself: R1 and R2 both have a control plane above a data plane. On the right, a controller sits above two routers and decides for both, and the routers only move packets.',
    'The control plane decides, the data plane moves. A controller can do the deciding for all.',
    T(80, 12, 'each for itself', 's b') + T(240, 12, 'with a controller', 's b') + L(160, 6, 160, 200, 'dash') +
    B(8, 48, 68, 36, 'control', 'k') + B(8, 90, 68, 36, 'data', 'r') + B(84, 48, 68, 36, 'control', 'k') + B(84, 90, 68, 36, 'data', 'r') + T(42, 142, 'R1', 's b') + T(118, 142, 'R2', 's b') + A(20, 162, 140, 162, 'cool') +
    B(184, 30, 112, 38, 'controller', 'k', 'decides') + A(214, 70, 202, 100) + A(266, 70, 278, 100) + B(168, 102, 68, 36, 'data', 'r') + B(244, 102, 68, 36, 'data', 'r') + T(202, 152, 'R1', 's b') + T(278, 152, 'R2', 's b') + A(180, 170, 300, 170, 'cool') + T(80, 184, 'packets', 's m') + T(240, 190, 'packets', 's m'));
  F['rs-office'] = fig(320, 232, 'The office’s plan. WEB, 198.51.100.10, is on the internet, behind the provider’s router at 203.0.113.1. R1 has 203.0.113.2 outside, and inside it is the gateway for VLAN 10, the staff, 192.168.10.1, and VLAN 20, the guests, 192.168.20.1. A trunk goes to switch S1, at 192.168.1.2. PC1 and PC2 are staff, and PC3 and PC4 are guests.',
    'The plan: two VLANs, one trunk, and one way out.',
    B(100, 6, 120, 30, 'WEB', 'dash') + L(160, 36, 160, 60) + T(168, 48, '203.0.113.0/30', 's mono m l') + B(110, 60, 100, 36, 'R1', 'k', 'NAT, DHCP') +
    T(54, 70, 'VLAN 10', 's b') + T(54, 85, '192.168.10.1', 's mono m') + T(266, 70, 'VLAN 20', 's b') + T(266, 85, '192.168.20.1', 's mono m') +
    L(160, 96, 160, 120) + T(168, 108, 'trunk', 's m l') + B(110, 120, 100, 36, 'S1', 'r', '192.168.1.2') +
    L(122, 156, 40, 180) + L(142, 156, 116, 180) + L(178, 156, 204, 180) + L(198, 156, 280, 180) + B(6, 180, 68, 28, 'PC1') + B(82, 180, 68, 28, 'PC2') + B(170, 180, 68, 28, 'PC3') + B(246, 180, 68, 28, 'PC4') +
    T(78, 222, 'staff', 's b') + T(242, 222, 'guests', 's b'));
  /* ── How computers work ── */
  F['cw-places'] = fig(320, 150, 'Four boxes in a row, holding the binary digits 1, 0, 1 and 1. Above them, from the left, is what each place is worth: 8, 4, 2 and 1, each twice the one to its right. Underneath, 1011 is worked out as 8 + 0 + 2 + 1, which is 11.',
    'In binary, each place is worth twice the one to its right, so 1011 is 8 + 2 + 1 = 11.',
    [['8', '1'], ['4', '0'], ['2', '1'], ['1', '1']].map(function (p, i) {
      var x = 22 + i * 76;
      return T(x + 28, 24, 'worth ' + p[0], 's b') + B(x, 36, 56, 40, p[1], p[1] === '1' ? 'k' : '') + (i < 3 ? T(x + 66, 48, '\u00d72', 's m') + A(x + 73, 62, x + 59, 62) : '');
    }).join('') +
    T(160, 104, '1011 = 8 + 0 + 2 + 1 = 11', 'b mono') + T(160, 128, 'a 1 adds what its place is worth, and a 0 adds nothing', 's m'));
  F['cw-cycle'] = fig(320, 186, 'Three boxes in a loop. Fetch, at the top: read the two bytes at the address in PC, and add 2 to PC. An arrow leads to Decode, at the bottom right: work out what the opcode means. An arrow leads to Execute, at the bottom left: do it. An arrow leads back to Fetch, and round it goes until HALT.',
    'Fetch, decode, execute: the loop every CPU runs, billions of times a second.',
    B(100, 8, 120, 44, 'Fetch', 'k', 'the two bytes at PC') + B(192, 112, 120, 44, 'Decode', 'r', 'what does it mean?') + B(8, 112, 120, 44, 'Execute', 'r', 'do it') +
    A(222, 40, 262, 108) + A(190, 134, 132, 134) + A(58, 108, 98, 40) + T(250, 66, 'PC + 2', 's m l') + T(160, 176, 'and round again, until HALT', 's m'));
  F['cw-signed'] = fig(320, 150, 'A table with two columns. Bytes whose top bit is off read as 0 to 127, whether they are taken as unsigned or as signed. Bytes whose top bit is on read as 128 to 255 unsigned, and as minus 128 to minus 1 signed, which is 256 less.',
    'The same byte, read two ways. The readings differ only when the top bit is on.',
    T(8, 27, 'the byte', 'b s l') + B(84, 10, 112, 34, '0xxxxxxx', 'r', 'top bit off') + B(202, 10, 112, 34, '1xxxxxxx', 'r', 'top bit on') +
    T(8, 71, 'unsigned', 'b s l') + B(84, 58, 112, 26, '0 to 127') + B(202, 58, 112, 26, '128 to 255') +
    T(8, 105, 'signed', 'b s l') + B(84, 92, 112, 26, '0 to 127') + B(202, 92, 112, 26, '−128 to −1', 'k') +
    T(160, 136, 'with the top bit on, the signed reading is 256 less', 's m'));
  F['cw-addsub'] = fig(320, 172, 'The number a goes straight into an adder. The number b goes through a row of XOR gates first. A wire called sub goes to the XOR gates, and also to the adder’s carry input. With sub at 0, the adder gets b unchanged and no carry, so it adds. With sub at 1, it gets b with every bit flipped and a carry of 1, so it works out a minus b.',
    'One wire, sub, flips b and adds the 1, and the adder subtracts.',
    T(135, 12, 'a', 'b mono') + A(135, 22, 135, 94) + T(198, 12, 'b', 'b mono') + A(198, 22, 198, 40) + B(150, 42, 96, 32, 'XOR gates', 'r') + A(198, 74, 198, 94) +
    B(110, 96, 110, 40, 'Adder', 'k') + T(292, 50, 'sub', 'b mono') + A(292, 58, 248, 58) + L(292, 58, 292, 116) + A(292, 116, 222, 116) + T(258, 127, 'carry in', 's m') +
    T(8, 52, 'sub is 0: b as it is', 's m l') + T(8, 66, 'sub is 1: b flipped', 's m l') + A(165, 136, 165, 150) + T(165, 162, 'a + b, or a − b', 'b'));
  F['cw-alu'] = fig(320, 190, 'The numbers a and b go into three parts at once: an AND, an OR and an adder. All three answers go into a multiplexer. Wires called op, from the instruction decoder, tell the multiplexer which answer to let through as the result. Beside the result come four flags: Z, N, C and V.',
    'An ALU works out every answer at once, and a multiplexer lets one of them out.',
    T(160, 12, 'a and b go to all three', 's m') + A(62, 22, 62, 38) + A(160, 22, 160, 38) + A(258, 22, 258, 38) +
    B(20, 40, 84, 30, 'AND') + B(118, 40, 84, 30, 'OR') + B(216, 40, 84, 30, 'Adder', 'r') + A(62, 70, 104, 98) + A(160, 70, 160, 98) + A(258, 70, 216, 98) +
    B(70, 100, 180, 34, 'Multiplexer', 'k', 'lets one through') + T(8, 117, 'op', 'b mono l') + A(30, 117, 68, 117) + A(160, 134, 160, 150) +
    B(110, 152, 100, 28, 'result', 'r') + A(212, 166, 244, 166) + B(246, 152, 68, 28, 'Z N C V', 'dash'));
  F['cw-opcode'] = fig(320, 176, 'Three instructions with their opcodes written as eight bits. LOAD x is 1, which is 00 00 0001. LOADI 5 is 17, which is 00 01 0001. LOAD B is 33, which is 00 10 0001. The last four bits, 0001, are the same in all three, and mean load. The two bits before them say where the number comes from: 00 for a cell, 01 for the number in the instruction itself, and 10 for register B.',
    'One part of the opcode says what to do, and another says where the number comes from.',
    T(8, 14, 'instruction', 'b s l') + T(100, 14, 'opcode', 'b s') + T(184, 14, 'as eight bits', 'b s') + T(254, 14, 'it uses', 'b s l') +
    [['LOAD x', '1', '00', 'a cell'], ['LOADI 5', '17', '01', 'the number'], ['LOAD B', '33', '10', 'register B']].map(function (r, i) {
      var y = 26 + i * 34;
      return T(8, y + 13, r[0], 'mono l') + T(100, y + 13, r[1], 'mono b') + B(120, y, 34, 26, '00', 'dash') + B(158, y, 34, 26, r[2], 'k') + B(196, y, 52, 26, '0001', 'r') + T(254, y + 13, r[3], 's l');
    }).join('') +
    T(160, 144, 'the middle two bits: where the number comes from', 's m') + T(160, 160, 'the last four: what to do with it (0001 is load)', 's m'));
  F['cw-pointer'] = fig(320, 156, 'Four memory cells in a row, at addresses 10 to 13, holding 3, 9, 4 and 7. The first is labelled list. Below, register B holds 11, and an arrow leads from B to the cell at address 11, which holds 9 and is lit.',
    'B holds an address. LOAD (B) follows it to the cell: here, the 9.',
    T(117, 14, 'list', 'b mono') +
    [['10', '3'], ['11', '9'], ['12', '4'], ['13', '7']].map(function (c, i) {
      var x = 92 + i * 56;
      return T(x + 25, 30, c[0], 's m') + B(x, 38, 50, 34, c[1], i === 1 ? 'k' : '');
    }).join('') + T(84, 30, 'address', 's m e') + T(84, 59, 'holds', 's m e') +
    B(8, 98, 76, 36, 'B', 'r', 'holds 11') + A(84, 116, 170, 76) +
    T(200, 112, 'LOAD (B) loads the 9', 's l') + T(200, 128, 'INC B moves on to 12', 's l m'));
  F['cw-map'] = fig(320, 196, 'A tall bar standing for the 256 addresses of memory. At the bottom, from address 0 up, are the program and its data. Above them is free space. Above that is the stack, starting at 253 and growing down into the free space. At the very top are two devices, not memory: the keyboard at 254 and the screen at 255.',
    'The workbench’s memory map: the program grows up from 0, the stack grows down from the top, and the devices sit above it.',
    B(70, 8, 150, 22, 'screen', 'k') + T(228, 19, '255', 'mono s l') + B(70, 32, 150, 22, 'keys', 'k') + T(228, 43, '254', 'mono s l') +
    B(70, 56, 150, 36, 'stack', 'r', 'grows down') + T(228, 66, '253', 'mono s l') + T(228, 82, 'and down', 's m l') + A(145, 94, 145, 112) +
    B(70, 94, 150, 50, '', 'dash') + T(170, 126, 'free', 's m') +
    B(70, 146, 150, 40, 'program and data', 'r') + T(228, 160, '0 and up', 's m l') + A(145, 144, 145, 130) +
    T(62, 31, 'devices', 's m e') + T(62, 74, 'memory', 's m e') + T(62, 166, 'memory', 's m e'));
  F['cw-stack'] = fig(320, 168, 'The stack after pushing 5 and then 8. Cell 253 holds 5, and cell 252 holds 8, which is the top. Cell 251 is still free. Register SP holds 252, and an arrow leads from SP to cell 252. Above the stack is the keyboard, at 254.',
    'SP points at the top of the stack. PUSH moves SP down a cell and stores; POP loads, then moves SP up.',
    B(130, 8, 90, 26, 'keys', 'dash') + T(228, 21, '254', 'mono s l') +
    B(130, 38, 90, 26, '5', 'r') + T(228, 51, '253', 'mono s l') +
    B(130, 68, 90, 26, '8', 'k') + T(228, 81, '252', 'mono s l') + T(258, 81, 'the top', 's m l') +
    B(130, 98, 90, 26, '', 'dash') + T(175, 111, 'free', 's m') + T(228, 111, '251', 'mono s l') +
    B(8, 64, 80, 34, 'SP', 'r', 'holds 252') + A(88, 81, 128, 81) +
    T(160, 144, 'PUSH: SP down 1, then store A there', 's m') + T(160, 160, 'POP: load A from there, then SP up 1', 's m'));
  F['cw-passes'] = fig(320, 190, 'Two passes over the same program. Pass 1 writes no bytes: it adds up the sizes of the lines, and notes each label’s address in the symbol table: loop is 0, done is 10, n is 12. An arrow leads from the symbol table to Pass 2, which reads the lines again and writes their bytes, looking each label up: JUMPZ done becomes 6 10.',
    'Pass 1 finds every label’s address. Pass 2 writes the bytes, with every label known.',
    B(8, 8, 146, 36, 'Pass 1', 'r', 'adds up the sizes') + B(166, 8, 146, 36, 'Pass 2', 'k', 'writes the bytes') +
    B(8, 54, 146, 92, '', 'dash') + T(81, 70, 'the symbol table', 'b s') +
    [['loop', '0'], ['done', '10'], ['n', '12']].map(function (r, i) { return T(30, 92 + i * 18, r[0], 'mono s l') + T(110, 92 + i * 18, r[1], 'mono s l'); }).join('') +
    A(156, 100, 172, 100) +
    T(176, 70, 'each line again:', 's l m') + T(176, 92, 'LOAD n', 'mono s l') + T(256, 92, '1 12', 'mono s l') +
    T(176, 110, 'JUMPZ done', 'mono s l') + T(256, 110, '6 10', 'mono s l b') + T(176, 128, 'HALT', 'mono s l') + T(256, 128, '0 0', 'mono s l') +
    T(160, 172, 'a label further down is known by the second pass', 's m'));
  /* How computers work, Level 4: a stack frame, a float's three parts, UTF-8's patterns, pages, and a FAT chain */
  F['cw-frame'] = fig(320, 178, 'The stack while the function f runs, called with 5. Cell 253 holds 4, the address to go back to, pushed by CALL. Cell 252 holds 5, the variable n. Cell 251 holds 10, the variable d, at the top. Register SP holds 251 and points at it. Beside each cell is how f reaches it: 251 is (SP), 252 is (SP+1), and 253 is (SP+2).',
    'A stack frame: one call’s own variables, reached from SP without popping them.',
    [['keys', '', '254', '', 'dash'], ['4', 'way back', '253', '(SP+2)', 'r'], ['5', 'n', '252', '(SP+1)', 'r'], ['10', 'd', '251', '(SP)', 'k']].map(function (c, i) {
      var y = 8 + i * 34;
      return B(116, y, 90, 30, c[0], c[4], c[1] || undefined) + T(214, y + 15, c[2], 'mono s l') + (c[3] ? T(250, y + 15, c[3], 'mono s l b') : '');
    }).join('') +
    B(8, 110, 80, 30, 'SP', 'r', 'holds 251') + A(88, 125, 114, 125) +
    T(160, 156, 'LOAD (SP+1) reads n, and leaves it where it is', 's m') + T(160, 172, 'every call of f gets a frame of its own', 's m'));
  F['cw-float'] = fig(320, 128, 'Eight bits of an 8-bit float, in three groups. The sign, 0, means plus. The exponent, 10000, is 16, and 16 minus 15 is 1. The mantissa, 01, follows a hidden 1, making 1.01 in binary, which is 1.25. Together: plus 1.25 times 2 to the 1, which is 2.5.',
    'A float has a sign, an exponent and a mantissa: here +1.25 × 2¹ = 2.5.',
    T(35, 14, 'sign', 'b s') + T(134, 14, 'exponent', 'b s') + T(274, 14, 'mantissa', 'b s') +
    [['0', 20], ['1', 70], ['0', 102], ['0', 134], ['0', 166], ['0', 198], ['0', 250], ['1', 282]].map(function (b) { return B(b[1], 24, 30, 30, b[0], b[0] === '1' ? 'k' : 'r'); }).join('') +
    T(35, 72, '+', 'b') + T(134, 72, '10000 = 16, and 16 − 15 = 1', 's m') + T(274, 72, '1.01 = 1.25', 's m') +
    T(160, 106, '+1.25 × 2¹ = 2.5', 'b mono'));
  F['cw-utf8'] = fig(320, 150, 'The four patterns of UTF-8. One byte: 0 then seven bits, as in ASCII. Two bytes: 110 then five bits, and 10 then six bits. Three bytes: 1110 then four bits, and two bytes of 10 then six bits. Four bytes: 11110 then three bits, and three bytes of 10 then six bits. Underneath, é, code point 233, is 110 00011 and 10 101001, which are the bytes 195 and 169.',
    'UTF-8: the first byte says how many follow, and every byte after it starts 10.',
    [['1 byte', '0xxxxxxx'], ['2 bytes', '110xxxxx 10xxxxxx'], ['3 bytes', '1110xxxx 10xxxxxx 10xxxxxx'], ['4 bytes', '11110xxx 10xxxxxx 10xxxxxx 10xxxxxx']].map(function (r, i) {
      return T(8, 20 + i * 26, r[0], 'b s l') + T(60, 20 + i * 26, r[1], 'mono s l');
    }).join('') +
    B(8, 110, 304, 32, 'é is 233: 110 00011, 10 101001 = 195 169', 'k'));
  F['cw-pages'] = fig(320, 176, 'On the left, three virtual pages of one process: page 0, page 1 and page 2. On the right, physical memory. Arrows show the page table: page 0 is in frame 7, page 1 is in frame 3, and page 2 is not in memory but out on disk. Touching it is a page fault.',
    'The page table sends each virtual page to wherever it really is, or says it isn’t in memory.',
    T(60, 14, 'virtual', 'b s') + T(260, 14, 'physical', 'b s') +
    B(8, 24, 104, 28, 'page 0', 'r') + B(8, 60, 104, 28, 'page 1', 'r') + B(8, 96, 104, 28, 'page 2', 'r') +
    B(208, 24, 104, 28, 'frame 3') + B(208, 60, 104, 28, 'frame 7', 'k') + B(208, 96, 104, 28, 'on disk', 'dash') +
    A(112, 38, 206, 72) + A(112, 74, 206, 40) + A(112, 110, 206, 110) +
    T(160, 146, 'one page table for each process', 's m') + T(160, 164, 'a page that isn’t in memory is a page fault', 's m'));
  F['cw-fat'] = fig(320, 168, 'A FAT table with six entries, numbered 0 to 5. Entry 2 holds 5, entry 5 holds 1, and entry 1 holds 255, which marks the end. A file that starts at block 2 is read from blocks 2, 5 and 1, following the arrows from each entry to the next.',
    'FAT: each block’s entry gives the next block of the same file, until the mark for the end.',
    T(160, 12, 'the table: the next block after each one', 's m') +
    ['0', '255', '5', '0', '0', '1'].map(function (v, i) {
      var x = 18 + i * 48, on = i === 1 || i === 2 || i === 5;
      return T(x + 21, 47, String(i), 's m mono') + B(x, 56, 42, 30, v, on ? 'k' : 'r');
    }).join('') +
    P('M150 55 Q 222 16 294 53', '', true) + P('M279 88 Q 184 138 91 90', '', true) +
    T(8, 150, 'start at block 2:', 's l') + T(124, 150, '2, then 5, then 1, then 255 ends it', 's l b'));
  /* How computers work, Level 5: a pipeline, a cache, a table in memory, and two cores */
  F['cw-pipe'] = fig(320, 168, 'A grid with four instructions down the side and ticks 1 to 6 along the top. LOADI 5 is fetched at tick 1, decoded at tick 2 and executed at tick 3. ADDI 3 starts a tick later: fetched at 2, decoded at 3, executed at 4. OUT and HALT follow, a tick later each, so HALT is executed at tick 6. At tick 3, three instructions are in the pipeline at once.',
    'A pipeline: each instruction starts a tick after the one before, so once it’s full, one finishes on every tick.',
    T(70, 14, 'tick', 's m e') + [1, 2, 3, 4, 5, 6].map(function (k) { return T(78 + k * 36 - 18, 14, String(k), 's b'); }).join('') +
    '<rect class="fb dash" x="148" y="21" width="40" height="88" rx="6"/>' +
    ['LOADI 5', 'ADDI 3', 'OUT', 'HALT'].map(function (t, i) {
      var y = 26 + i * 28, x = 80 + i * 36;
      return T(8, y + 12, t, 'mono s l') + B(x, y, 32, 22, 'F', 'r') + B(x + 36, y, 32, 22, 'D', 'r') + B(x + 72, y, 32, 22, 'E', 'k');
    }).join('') +
    T(160, 152, 'F fetch, D decode, E execute: at tick 3, all three are busy', 's m'));
  F['cw-cache'] = fig(320, 172, 'On the left, the CPU. In the middle, the cache: four lines, each holding a copy of one block of 4 bytes from memory, such as the block at addresses 24 to 27. On the right, memory. A read that finds its byte in the cache is a hit, and takes 1 tick. A read that doesn’t is a miss: it goes on to memory, taking 10 ticks, and the whole block it’s in is copied into a line.',
    'The workbench’s cache: 4 lines of 4 bytes. A hit costs 1 tick; a miss costs 10, and brings in its whole block.',
    B(8, 54, 64, 40, 'CPU', 'r') + T(150, 14, 'the cache', 'b s') +
    ['24 to 27', '28 to 31', '200 to 203', '252 to 255'].map(function (t, i) { return B(102, 22 + i * 26, 96, 22, '', i === 0 ? 'k' : 'r') + T(150, 33 + i * 26, 'block ' + t, 's' + (i === 0 ? ' on' : '')); }).join('') +
    B(244, 22, 68, 100, 'memory', 'dash', '256 bytes') +
    A(74, 66, 100, 66) + A(100, 82, 74, 82) + T(87, 106, 'hit:', 's b') + T(87, 120, '1 tick', 's m') +
    A(200, 60, 242, 60) + A(242, 80, 200, 80) + T(221, 106, 'miss:', 's b') + T(221, 120, '10 ticks', 's m') +
    T(160, 146, 'a miss copies the whole block it’s in', 's m') + T(160, 162, 'into the line used longest ago', 's m'));
  F['cw-rows'] = fig(320, 176, 'Above, a table of 4 rows and 4 columns, numbered by row and column. Below, the same table as memory keeps it: one long row of 16 cells, all of row 0 first, then row 1, row 2 and row 3. Moving along a row of the table moves to the next cell in memory. Moving down a column jumps 4 cells on.',
    'Row-major order: a table is kept row after row, so the next number down a column is a whole row further on.',
    T(8, 14, 'the table', 'b s l') +
    [0, 1, 2, 3].map(function (r) { return [0, 1, 2, 3].map(function (c) { return B(98 + c * 32, 6 + r * 22, 30, 20, r + ',' + c, r === 1 ? 'k' : 'r'); }).join(''); }).join('') +
    T(8, 112, 'in memory', 'b s l') +
    [0, 1, 2, 3].map(function (r) { return [0, 1, 2, 3].map(function (c) { return B(8 + (r * 4 + c) * 19, 120, 17, 22, '', r === 1 ? 'k' : 'r'); }).join(''); }).join('') +
    T(46, 154, 'row 0', 's m') + T(122, 154, 'row 1', 's b') + T(198, 154, 'row 2', 's m') + T(274, 154, 'row 3', 's m') +
    T(240, 50, 'along a row:', 's l') + T(240, 64, 'the next cell', 's m l') + T(240, 84, 'down a column:', 's l') + T(240, 98, '4 cells on', 's m l') +
    T(160, 170, 'row r, column c is at the start + r × 4 + c', 's m'));
  F['cw-cores'] = fig(320, 176, 'Two cores side by side, core 0 and core 1. Each has its own registers, A, B, PC and SP, its own clock, and its own cache. Core 0 starts with 0 in B, and core 1 with 1. Below them is one memory that both share, with the cell count in it. Arrows lead from both caches down to the same memory.',
    'Two cores: registers, a clock and a cache each, and one memory between them.',
    [0, 1].map(function (k) {
      var x = 8 + k * 164;
      return B(x, 8, 140, 56, 'core ' + k, 'r', 'A, B, PC, SP, a clock') + T(x + 70, 76, 'starts with ' + k + ' in B', 's m') + B(x, 86, 140, 26, 'its own cache', 'k') + A(x + 70, 112, 160 + (k ? 20 : -20), 132);
    }).join('') +
    B(60, 134, 200, 34, 'one memory, shared', 'dash', 'count: DATA 0'));
  /* ── Electronics ── */
  F['el-circuit'] = fig(320, 168, 'A circuit drawn as a loop. From the 3.3 volt supply on the left, a wire goes up and across to a switch, on to a 330 ohm resistor on the right, down and back along the bottom through an LED, and returns to the other side of the supply. Arrows show the current going round.',
    'A circuit is one loop. Break it anywhere, at the switch or at any other point, and the flow stops everywhere.',
    L(46, 64, 46, 28) + A(46, 28, 126, 28) + L(192, 28, 276, 28) + A(276, 28, 276, 62) + L(276, 104, 276, 140) + A(276, 140, 194, 140) + L(128, 140, 46, 140) + A(46, 140, 46, 106) +
    B(14, 64, 64, 40, '3.3 V', 'k', 'supply') + B(128, 12, 64, 32, 'switch', 'r') + B(244, 64, 64, 40, '330 Ω', 'r', 'resistor') + B(128, 124, 64, 32, 'LED', 'r') +
    T(88, 58, '+', 'b') + T(88, 112, '−', 'b') + T(160, 78, 'current flows', 'm s') + T(160, 92, 'round the loop', 'm s'));
  F['el-pins'] = fig(320, 196, 'A Pico seen from above, with its USB socket at the top. Its pins are counted from 1 at the top left, down to 20 at the bottom left, then from 21 at the bottom right up to 40 at the top right. A table beside it pairs pin numbers with names: pin 1 is GP0, pin 3 is ground, pin 19 is GP14, pin 20 is GP15, pin 21 is GP16, pin 31 is GP26, pin 36 is the 3.3 volt output and pin 38 is ground.',
    'Programs use GPIO numbers. The pins are counted round the board, with grounds in between, so the two numbers don’t match.',
    B(30, 22, 60, 156, 'Pico', 'r') + B(48, 10, 24, 16, '', 'dash') + T(60, 18, 'USB', 's m') +
    T(18, 32, '1', 'b s') + A(18, 44, 18, 156) + T(18, 168, '20', 'b s') + T(102, 168, '21', 'b s') + A(102, 156, 102, 44) + T(102, 32, '40', 'b s') +
    T(130, 14, 'pin', 'b s l') + T(176, 14, 'in your program', 'b s l') + L(126, 24, 312, 24) +
    [['1', 'GP0'], ['3', 'GND (ground)'], ['19', 'GP14'], ['20', 'GP15'], ['21', 'GP16'], ['31', 'GP26'], ['36', '3V3 (3.3 V out)'], ['38', 'GND (ground)']].map(function (r, i) {
      return T(130, 40 + i * 20, r[0], 'mono s l') + T(176, 40 + i * 20, r[1], 'mono s l');
    }).join(''));
  F['el-pullup'] = fig(320, 168, 'A pull-up resistor runs from 3.3 volts to the wire from GP16. The button runs from that same wire to ground. With the button up, the resistor holds the pin at 3.3 volts and it reads 1. When the button is pressed, it joins the pin to ground and it reads 0.',
    'A pull-up holds the pin at 1 until the button joins it to ground.',
    B(110, 6, 60, 24, '3.3 V', 'r') + L(140, 30, 140, 40) + B(98, 40, 84, 36, 'pull-up', 'k', 'inside the Pico') + L(140, 76, 140, 104) + L(140, 92, 222, 92) +
    B(222, 78, 70, 28, 'GP16', 'r') + B(104, 104, 72, 28, 'button', '') + L(140, 132, 140, 142) + B(110, 142, 60, 22, 'ground', 'dash') +
    T(14, 52, 'button up:', 'b s l') + T(14, 66, 'the pin reads 1', 'm s l') + T(14, 114, 'pressed:', 'b s l') + T(14, 128, 'the pin reads 0', 'm s l'));
  F['el-pwm'] = fig(320, 156, 'Three square waves. At 25 percent duty the pin is high for a quarter of each cycle, at 50 percent for half, and at 75 percent for three quarters. Beside each, a circle shows how bright the LED looks, dimmest at 25 percent and brightest at 75.',
    'PWM switches the pin on for a share of each cycle. The eye sees the average.',
    T(156, 10, 'each cycle: a thousandth of a second', 'm s') + T(290, 10, 'looks', 'm s') +
    [0.25, 0.5, 0.75].map(function (d, r) {
      var top = 24 + r * 44, yb = top + 30, yh = top + 8, out = T(8, top + 13, (d * 100) + '%', 'b s l') + T(8, top + 27, 'on', 'm s l');
      for (var k = 0; k < 5; k++) { var x = 56 + k * 40; out += L(x, yb, x, yh, 'cool') + L(x, yh, x + 40 * d, yh, 'cool') + L(x + 40 * d, yh, x + 40 * d, yb, 'cool') + L(x + 40 * d, yb, x + 40, yb, 'cool'); }
      return out + '<circle class="fn" cx="290" cy="' + (top + 19) + '" r="12" style="opacity:' + (0.15 + 0.85 * d).toFixed(2) + '"/>';
    }).join(''));
  /* Electronics, Level 2: the I2C bus, the display's dots, a servo's pulses, and a motor's switch */
  F['el-i2c'] = fig(320, 172, 'A Pico on the left with two wires running to the right: SDA from GP4 and SCL from GP5. A temperature sensor at address 0x18 and a display at address 0x3C each join both wires. Every part hears every message, and only the one whose address is named answers.',
    'Two wires shared by every part. The address says which part a message is for.',
    T(196, 12, 'every part hears every message,', 'm s') + T(196, 26, 'and only the one that is named answers', 'm s') +
    L(78, 62, 308, 62, 'cool') + L(78, 92, 308, 92, 'warm') + T(84, 52, 'SDA, from GP4', 's l') + T(84, 104, 'SCL, from GP5', 's l') +
    L(168, 62, 168, 126, 'cool') + L(190, 92, 190, 126, 'warm') + L(240, 62, 240, 126, 'cool') + L(284, 92, 284, 126, 'warm') +
    [[168, 62], [190, 92], [240, 62], [284, 92]].map(function (d) { return '<circle class="fn" cx="' + d[0] + '" cy="' + d[1] + '" r="3"/>'; }).join('') +
    B(8, 44, 70, 66, 'Pico', 'k', 'in charge') + B(120, 126, 80, 40, 'sensor', 'r', 'address 0x18') + B(220, 126, 86, 40, 'display', 'r', 'address 0x3C'));
  F['el-oled'] = fig(320, 176, 'The display as a grid, 128 dots across and 64 down. The x numbers run from 0 on the left to 127 on the right, and the y numbers from 0 at the top to 63 at the bottom. Letters are squares of 8 by 8 dots, so 16 fit across and 8 lines fit down. A letter drawn at x 16, y 24 starts two letters in and three lines down.',
    'Positions count dots from the top left corner: x across, then y down. Each letter fills a square of 8 by 8.',
    T(64, 12, '0', 's') + T(188, 12, 'x', 'b') + T(256, 12, '127', 's') + A(76, 12, 172, 12) + A(204, 12, 240, 12) +
    T(52, 28, '0', 's e') + T(52, 76, 'y', 'b e') + T(52, 124, '63', 's e') + A(46, 38, 46, 64) + A(46, 88, 46, 114) +
    '<rect class="fb r" x="64" y="28" width="192" height="96" rx="3"/>' +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(function (k) { return '<rect class="fb dash" x="' + (64 + k * 12) + '" y="28" width="12" height="12"/>'; }).join('') +
    [1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<rect class="fb dash" x="64" y="' + (28 + k * 12) + '" width="12" height="12"/>'; }).join('') +
    '<rect class="fb k" x="88" y="64" width="12" height="12"/>' + T(106, 70, 'a letter at x 16, y 24', 's l') +
    T(166, 100, '16 letters across, 8 lines down', 'm s') + T(160, 142, 'text("Hi", 16, 24)', 'mono s') + T(160, 160, 'puts the top left of the H at that dot', 'm s'));
  F['el-servo'] = fig(320, 168, 'Three pulses and the servo arm each one gives. A pulse 0.5 milliseconds wide points the arm to 0 degrees, on the left. A pulse of 1.5 milliseconds points it straight up, at 90 degrees. A pulse of 2.5 milliseconds points it to 180 degrees, on the right. A new pulse comes every 20 milliseconds.',
    'The width of each pulse sets the angle. These are the practice board’s numbers: real servos vary a little.',
    [[58, '0.5 ms', 5, 180, '0°'], [160, '1.5 ms', 15, 90, '90°'], [262, '2.5 ms', 25, 0, '180°']].map(function (c) {
      var x = c[0], a = c[3] * Math.PI / 180;
      return T(x, 12, c[1], 'b') + L(x - 40, 50, x - 22, 50, 'cool') + L(x - 22, 50, x - 22, 28, 'cool') + L(x - 22, 28, x - 22 + c[2], 28, 'cool') + L(x - 22 + c[2], 28, x - 22 + c[2], 50, 'cool') + L(x - 22 + c[2], 50, x + 40, 50, 'cool') +
        '<path class="fl dash" d="M' + (x - 28) + ' 128 a28 28 0 0 1 56 0"/>' + '<line class="fl k" x1="' + x + '" y1="128" x2="' + (x + 26 * Math.cos(a)).toFixed(1) + '" y2="' + (128 - 26 * Math.sin(a)).toFixed(1) + '"/>' +
        '<circle class="fn" cx="' + x + '" cy="128" r="4"/>' + T(x, 146, c[4], 'b');
    }).join('') + T(160, 70, 'a pulse every 20 ms: only its width changes', 'm s'));
  F['el-motor'] = fig(320, 196, 'A motor circuit. Current runs from the positive side of the motor’s own supply, down through the motor, then through a transistor to ground. A diode is joined across the motor. A GPIO pin of the Pico reaches the transistor through a resistor, and switches it on and off. The Pico’s ground is joined to the supply’s ground.',
    'The pin only works the switch. The motor’s current comes from its own supply, and the diode takes the spike when the motor stops.',
    L(160, 30, 160, 52) + L(160, 86, 160, 110) + L(160, 144, 160, 166) + L(160, 40, 262, 40) + L(262, 40, 262, 52) + L(262, 86, 262, 98) + L(262, 98, 160, 98) +
    A(62, 127, 70, 127) + A(112, 127, 122, 127) + L(40, 142, 40, 177, 'dash') + L(40, 177, 122, 177, 'dash') +
    B(118, 6, 84, 24, 'supply +', 'r') + B(122, 52, 76, 34, 'motor', 'k') + B(226, 52, 72, 34, 'diode', '', 'for the spike') +
    B(122, 110, 76, 34, 'transistor', 'r', 'the switch') + B(124, 166, 72, 22, 'ground', 'dash') + B(8, 112, 54, 30, 'GP pin', 'k') + B(70, 116, 42, 22, 'R', '') +
    T(36, 100, 'a few mA', 'm s') + T(206, 127, 'hundreds of mA', 'm s l') + T(8, 189, 'the Pico’s ground joins too', 'm s l'));
  /* Electronics, Level 3: transistors and a relay, a divider, a capacitor filling, a UART, and a state machine */
  F['el-npn'] = fig(320, 196, 'A low-side switch with an NPN transistor. From the positive side of a 12 volt supply, current goes down through the load, a lamp or a relay’s coil, into the transistor’s collector, out of its emitter and on to ground. A GPIO pin reaches the transistor’s base through a resistor. The Pico’s ground is joined to the supply’s ground.',
    'A small current into the base lets a big one flow from collector to emitter. The load’s current never goes through the Pico.',
    L(160, 30, 160, 46) + L(160, 78, 160, 96) + L(160, 136, 160, 158) + A(62, 116, 72, 116) + A(112, 116, 122, 116) + L(35, 131, 35, 169, 'dash') + L(35, 169, 124, 169, 'dash') +
    B(118, 6, 84, 24, '12 V +', 'r') + B(122, 46, 76, 32, 'load', 'k', 'lamp or relay') + B(122, 96, 76, 40, 'NPN', 'r', 'BC337') + B(124, 158, 72, 22, 'ground', 'dash') +
    B(8, 101, 54, 30, 'GP pin', 'k') + B(72, 105, 40, 22, 'R', '') + T(92, 96, 'base', 's m') + T(206, 101, 'collector', 's m l') + T(206, 131, 'emitter', 's m l') +
    T(206, 56, 'the big current', 's m l') + T(206, 70, 'flows down', 's m l') + T(8, 189, 'the Pico’s ground joins too', 'm s l'));
  F['el-mosfet'] = fig(320, 196, 'A low-side switch with an N-channel MOSFET. Current from a 12 volt supply goes down through a lamp into the MOSFET’s drain, out of its source and on to ground. GP21 reaches the MOSFET’s gate through a 220 ohm resistor, and a 10 kilohm resistor joins the gate to ground.',
    'A voltage on the gate turns it on. The 10 kΩ holds the gate at 0 V, and the lamp off, until the pin takes over.',
    L(188, 30, 188, 46) + L(188, 78, 188, 96) + L(188, 136, 188, 160) + A(48, 116, 58, 116) + A(108, 116, 150, 116) + L(126, 116, 126, 138) + L(126, 160, 126, 171) + L(126, 171, 152, 171) +
    '<circle class="fn" cx="126" cy="116" r="3"/>' +
    B(146, 6, 84, 24, '12 V +', 'r') + B(150, 46, 76, 32, 'lamp', 'k', '12 V, 3 W') + B(150, 96, 76, 40, 'MOSFET', 'r', 'N-channel') + B(152, 160, 72, 22, 'ground', 'dash') +
    B(4, 102, 44, 28, 'GP21', 'k') + B(58, 105, 50, 22, '220 Ω', '') + B(102, 138, 48, 22, '10 kΩ', '') + T(130, 106, 'gate', 's m') + T(234, 101, 'drain', 's m l') + T(234, 131, 'source', 's m l') +
    T(4, 154, 'holds it off', 'm s l') + T(4, 168, 'at start-up', 'm s l') + T(4, 190, 'the Pico’s ground joins too', 'm s l'));
  F['el-relay'] = fig(320, 204, 'A relay, in two halves that never touch. On the coil side, 5 volts goes through the coil and then a transistor to ground, and a GPIO pin switches the transistor. On the contact side, the coil pulls an arm from the normally closed contact, NC, to the normally open one, NO, so the common terminal, COM, joins a 12 volt supply to a lamp.',
    'The coil pulls the arm across, and the contacts switch a circuit of their own: here 12 volts at most, and never mains.',
    T(80, 12, 'coil side', 'b s') + T(244, 12, 'contact side', 'b s') + L(160, 20, 160, 176, 'dash') +
    L(80, 48, 80, 60) + L(80, 94, 80, 108) + L(80, 140, 80, 152) + A(36, 124, 44, 124) +
    B(40, 24, 80, 24, '5 V +', 'r') + B(44, 60, 72, 34, 'coil', 'k', 'pulls the arm') + B(44, 108, 72, 32, 'transistor', 'r') + B(48, 152, 64, 22, 'ground', 'dash') + B(2, 112, 34, 24, 'GP', 'k') +
    L(201, 100, 201, 140) + L(287, 108, 287, 140) + L(226, 153, 262, 153) + '<line class="fl k" x1="226" y1="87" x2="262" y2="95"/>' + L(226, 87, 262, 43, 'dash') +
    B(176, 74, 50, 26, 'COM', 'r') + B(262, 30, 50, 26, 'NC', 'r') + B(262, 82, 50, 26, 'NO', 'r') + B(176, 140, 50, 26, '12 V', 'r') + B(262, 140, 50, 26, 'lamp', 'k') +
    T(160, 192, 'the coil and the contacts are never joined', 'm s'));
  F['el-divider'] = fig(320, 196, 'A voltage divider. From 5 volts, a 1 kilohm resistor, R1, goes down to a junction, and a 2 kilohm resistor, R2, goes on down to ground. The junction is joined to a Pico pin, and sits at 3.33 volts.',
    'Two resistors share a voltage out. The point between them sits at Vin × R2 ÷ (R1 + R2).',
    L(75, 30, 75, 42) + L(75, 72, 75, 100) + L(75, 130, 75, 144) + A(75, 86, 138, 86) + '<circle class="fn" cx="75" cy="86" r="3"/>' +
    B(40, 6, 70, 24, '5 V', 'r') + B(45, 42, 60, 30, 'R1', 'r', '1 kΩ') + B(45, 100, 60, 30, 'R2', 'r', '2 kΩ') + B(43, 144, 64, 22, 'ground', 'dash') + B(138, 70, 74, 32, 'GP pin', 'k', '3.33 V') +
    T(262, 40, 'Vout =', 'b s') + T(262, 56, 'Vin × R2', 'mono s') + L(222, 66, 302, 66) + T(262, 76, 'R1 + R2', 'mono s') +
    T(262, 120, '5 × 2 ÷ 3', 'mono s') + T(262, 136, '= 3.33 V', 'mono s b') + T(160, 184, 'two equal resistors would give half', 'm s'));
  F['el-rc'] = fig(320, 196, 'A graph of a capacitor charging through a resistor. The voltage climbs steeply at first, then levels off towards 3.3 volts. After one time constant, tau, it has reached 63 percent of the way; after five, it is nearly full. Tau is the resistance times the capacitance: 10 kilohms times 100 microfarads is 1 second.',
    'Fast at first, then slower: 63% of the way after one time constant, and nearly full after five.',
    L(40, 150, 304, 150) + L(40, 150, 40, 22) + T(34, 30, '3.3 V', 's e') + T(34, 150, '0', 's e') + T(34, 74, '63%', 's e') +
    '<path class="fl k" d="M40 150' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map(function (k) { var t = k / 5; return ' L' + (40 + t * 52).toFixed(1) + ' ' + (150 - 120 * (1 - Math.exp(-t))).toFixed(1); }).join('') + '"/>' +
    L(40, 74, 92, 74, 'dash') + L(92, 74, 92, 150, 'dash') + L(40, 30, 300, 30, 'dash') +
    [1, 2, 3, 4, 5].map(function (k) { return T(40 + k * 52, 162, k + ' τ', 's'); }).join('') +
    T(210, 90, 'nearly full after 5 τ', 'm s') + T(160, 184, 'τ = R × C: 10 kΩ × 100 µF = 1 s', 's'));
  F['el-uart'] = fig(320, 188, 'Two boards joined by a UART. The Pico’s TX, on GP0, goes to the other board’s RX, and the other board’s TX goes to the Pico’s RX, on GP1, so the two wires cross. A third wire joins their grounds. Both ends are set to the same speed, 9600 baud.',
    'Each side’s TX goes to the other’s RX, and the grounds are joined. There’s no clock wire, so both must agree on the speed.',
    T(160, 16, '9600 baud: both ends agree on the speed', 'm s') +
    A(100, 62, 220, 106, 'cool') + A(220, 62, 100, 106, 'warm') + L(55, 130, 55, 150) + L(55, 150, 265, 150) + L(265, 130, 265, 150) +
    B(10, 40, 90, 90, 'Pico', 'k') + B(220, 40, 90, 90, 'GPS', 'r', 'or a board') +
    T(106, 50, 'TX GP0', 's l') + T(106, 118, 'RX GP1', 's l') + T(214, 50, 'TX', 's e') + T(214, 118, 'RX', 's e') + T(160, 162, 'ground to ground', 's m') +
    T(160, 178, 'no clock, no addresses: one partner', 'm s'));
  F['el-states'] = fig(320, 190, 'A state machine for a bike light, drawn as three boxes in a row: OFF, where the strip is dark; ON, where it is all red; and FLASH, where it flashes red. An arrow labelled press goes from OFF to ON, another from ON to FLASH, and a third from FLASH back round to OFF.',
    'One variable says which state it’s in. Events move it along the arrows, and each state decides what the outputs do.',
    T(160, 16, 'state = "OFF", "ON" or "FLASH"', 'mono s') +
    A(90, 92, 124, 92) + A(196, 92, 230, 92) + L(265, 110, 265, 140) + L(265, 140, 55, 140) + A(55, 140, 55, 111) +
    B(20, 74, 70, 36, 'OFF', 'r') + B(125, 74, 70, 36, 'ON', 'k') + B(230, 74, 70, 36, 'FLASH', 'r') +
    T(107, 82, 'press', 's m') + T(213, 82, 'press', 's m') + T(160, 152, 'press', 's m') +
    T(55, 58, 'dark', 's m') + T(160, 58, 'all red', 's m') + T(265, 58, 'red, flashing', 's m') +
    T(160, 178, 'events move it on; each state sets the outputs', 'm s'));
  /* Electronics, Level 4: the Pico W on a home network, a request and its answer, MQTT's broker, and the current of a gadget that sleeps */
  F['el-wifi'] = fig(320, 196, 'A Pico W on the left, with the address 192.168.1.42, joins the home router, HomeWiFi, at 192.168.1.1, over Wi-Fi on the 2.4 gigahertz band. A phone joins the same router. The router is joined to the internet, where a weather service, weather.example, answers.',
    'The Pico W joins the router as a phone does. The router gives it an address, and passes what it sends on to the internet.',
    L(70, 72, 118, 72, 'dash') + L(160, 92, 160, 132, 'dash') + A(202, 72, 232, 72) + A(232, 82, 202, 82) +
    B(6, 50, 64, 44, 'Pico W', 'k', '192.168.1.42') + B(118, 50, 84, 44, 'router', 'r', 'HomeWiFi') + B(232, 50, 82, 44, 'internet', 'dash', 'weather.example') +
    B(118, 132, 84, 34, 'phone', 'r', '192.168.1.23') + T(94, 64, 'Wi-Fi', 's m') + T(94, 86, '2.4 GHz', 's m') + T(206, 120, 'Wi-Fi', 's m l') +
    T(160, 40, 'gives out addresses', 's m') + T(160, 188, 'everything at home shares one router', 'm s'));
  F['el-http'] = fig(320, 196, 'A request and its answer. The Pico, on the left, sends a request across to the server on the right: GET slash now dot json, HTTP 1.1, with the server’s name. The server sends back an answer: a status line, HTTP 1.1 200 OK, then headers, then a blank line, then the body, which holds the data as JSON.',
    'The request names what it wants. The answer starts with a status, then the body: the page, or the data.',
    A(80, 58, 232, 58) + A(232, 118, 80, 118) +
    B(6, 36, 74, 110, 'Pico', 'k', 'asks') + B(232, 36, 82, 110, 'server', 'r', 'answers') +
    T(156, 48, 'GET /now.json HTTP/1.1', 'mono s') + T(156, 72, 'Host: weather.example', 'mono s m') +
    T(156, 100, 'HTTP/1.1 200 OK', 'mono s') + T(156, 132, '{"temp":7.5, …}', 'mono s m') +
    T(160, 170, '200 is OK; 404 is Not Found', 'm s'));
  F['el-mqtt'] = fig(320, 196, 'MQTT through a broker. On the left, a Pico publishes the message 7.5 to the topic home slash garden slash temp. The broker, in the middle, passes it on to the two things that subscribed to that topic: a phone app and a dashboard, on the right.',
    'Gadgets never talk to each other directly. Each publishes to the broker, and the broker passes each message on to whoever subscribed to its topic.',
    A(72, 96, 122, 96) + A(198, 86, 236, 56) + A(198, 106, 236, 136) +
    B(4, 74, 68, 44, 'Pico', 'k', 'publishes') + B(122, 70, 76, 52, 'broker', 'r', '192.168.1.10') + B(236, 34, 80, 40, 'phone app', 'r', 'subscribed') + B(236, 116, 80, 40, 'dashboard', 'r', 'subscribed') +
    T(97, 140, 'home/garden/temp', 'mono s') + T(97, 154, '7.5', 'mono s m') + T(160, 186, 'one topic, any number of listeners', 'm s'));
  F['el-sleep'] = fig(320, 176, 'A graph of a sleeping gadget’s current over time. Most of the time it sits at a low floor of about 2 milliamps, asleep. Every so often it wakes for a moment, and the current jumps to about 45 milliamps with the Wi-Fi on, then falls again. A dashed line shows the average, only a little above the floor.',
    'Awake for moments, asleep for minutes: the average sits close to the sleeping current, so that’s the figure that matters.',
    L(40, 140, 306, 140) + L(40, 140, 40, 20) + T(34, 30, '45 mA', 's e') + T(34, 134, '2 mA', 's e') +
    '<path class="fl k" d="M40 134' + [0, 1, 2, 3].map(function (k) { var x = 52 + k * 66; return ' L' + x + ' 134 L' + x + ' 30 L' + (x + 8) + ' 30 L' + (x + 8) + ' 134'; }).join('') + ' L306 134"/>' +
    L(40, 128, 306, 128, 'dash') + T(250, 120, 'average', 's m') + T(56, 22, 'awake', 's m l') + T(150, 156, 'asleep', 's m') +
    T(160, 170, 'time', 'm s'));
  /* Electronics, Level 5: tasks taking turns, the watchdog's countdown, stripboard, and a weather station out in the garden */
  F['el-tasks'] = fig(320, 186, 'The event loop at the top, started by asyncio.run, joined to three tasks below it: blink red, which sleeps for half a second at a time, blink green, which sleeps for a fifth of a second, and main, which sleeps for a second. An arrow from the loop to each task says it gets a turn; a dashed line back from each says it hands the Pico back at its await.',
    'The event loop runs one task at a time. Each runs until its next `await`, then hands the Pico back for another.',
    A(130, 52, 58, 108) + A(160, 52, 160, 108) + A(190, 52, 262, 108) + L(72, 108, 142, 58, 'dash') + L(172, 108, 172, 58, 'dash') + L(248, 108, 180, 58, 'dash') +
    B(100, 8, 120, 44, 'event loop', 'k', 'asyncio.run()') + B(6, 108, 100, 44, 'blink red', 'r', 'sleep 0.5 s') + B(112, 108, 96, 44, 'blink green', 'r', 'sleep 0.2 s') + B(214, 108, 100, 44, 'main', 'r', 'sleep 1 s') +
    T(76, 74, 'your turn', 's m') + T(250, 74, 'await', 's m') + T(160, 176, 'one at a time, each until its next await', 'm s'));
  F['el-wdt'] = fig(320, 176, 'A graph of the watchdog’s countdown over time. It starts at 2,000 milliseconds and falls steadily. Each feed puts it back to the top, so while the program feeds it every half second, the line is a row of small teeth near the top. Then the feeding stops, the line falls all the way to zero two seconds later, and the Pico resets.',
    'Each `feed()` starts the countdown again. If nothing feeds it before it reaches zero, the watchdog resets the Pico.',
    L(40, 140, 306, 140) + L(40, 140, 40, 22) + T(34, 34, '2,000 ms', 's e') + T(34, 140, '0', 's e') +
    '<path class="fl k" d="M40 30 L65 57.5 L65 30 L90 57.5 L90 30 L115 57.5 L115 30 L140 57.5 L140 30 L240 140"/>' +
    L(240, 140, 240, 116, 'k') + B(214, 92, 72, 24, 'reset', 'k') + T(90, 22, 'feed()  feed()  feed()', 's m') + T(206, 72, 'nothing feeds it', 's m') +
    T(26, 82, 'time left', 's m e') + T(170, 164, 'time', 'm s'));
  F['el-strip'] = fig(320, 196, 'A piece of stripboard seen from the copper side: five copper strips run across it, each with a row of holes 0.1 inch apart. A resistor’s legs sit in the top strip and the third. An LED’s legs sit in the third strip and the fifth, so the third strip joins the resistor to the LED. The top strip has been cut near its right-hand end, so the holes beyond the cut aren’t joined to the rest.',
    'Every hole along a strip is joined. A cut, where a strip must not join two parts, breaks it in two.',
    [0, 1, 2, 3, 4].map(function (i) {
      var y = 22 + i * 26, h = '';
      for (var x = 40; x <= 280; x += 20) h += '<circle class="fl" cx="' + x + '" cy="' + (y + 7) + '" r="2.4"/>';
      return '<rect class="fb r" x="28" y="' + y + '" width="264" height="14" rx="3"/>' + h;
    }).join('') +
    L(100, 29, 100, 81, 'k') + B(88, 40, 24, 30, 'R', 'k') + L(180, 81, 180, 133, 'k') + B(168, 92, 24, 30, 'LED', 'k') +
    '<rect class="fb k" x="236" y="18" width="8" height="22" rx="2"/>' + T(240, 160, 'a cut: the strip stops here', 's m') + L(240, 150, 240, 42, 'dash') +
    T(160, 186, 'holes 0.1 inch (2.54 mm) apart', 'm s'));
  F['el-station'] = fig(320, 196, 'A weather station on a post. At the top, a sealed box marked IP65 holds the Pico W and its display. A lead leaves the bottom of the box through a cable gland and runs down to a shield of stacked plates below it, in the shade, with the temperature sensor inside. Arrows show air flowing in between the plates and out again.',
    'The Pico keeps dry in a sealed box. The sensor hangs below it in a shaded shield, where air flows round it.',
    L(160, 96, 160, 188) + B(104, 10, 112, 64, 'Pico W', 'r', 'sealed box, IP65') + B(146, 74, 28, 14, '', 'k') + T(206, 86, 'cable gland', 's m l') +
    L(160, 88, 160, 110, 'dash') +
    [0, 1, 2, 3].map(function (i) { return L(124, 112 + i * 12, 196, 112 + i * 12); }).join('') + B(148, 122, 24, 18, '', 'k') +
    A(84, 128, 118, 128) + A(202, 128, 236, 128) + T(70, 118, 'air in', 's m') + T(254, 118, 'air out', 's m') +
    T(212, 152, 'sensor, in the shade', 's m l') + T(60, 40, 'out of the sun', 's m'));
  /* ── IT support ── */
  F['it-office'] = fig(320, 200, 'The practice office. Sam’s PC, OFFICE-PC14 at 192.168.1.23, is cabled to the router at 192.168.1.1. The router also connects the file server at 192.168.1.10 and the printer at 192.168.1.50, and it leads to the internet. The router hands out addresses and answers DNS questions.',
    'Every PC in the office reaches the others, and the internet, through the router.',
    B(110, 6, 100, 32, 'The internet', 'dash') + L(160, 38, 160, 70, 'k') + B(100, 70, 120, 44, 'Router', 'k', '192.168.1.1') + T(160, 126, 'addresses (DHCP) and names (DNS)', 'm s') +
    L(130, 114, 56, 150) + L(160, 134, 160, 150) + L(190, 114, 264, 150) +
    B(4, 150, 104, 44, 'OFFICE-PC14', 'r', '.23, Sam’s PC') + B(114, 150, 92, 44, 'files', '', '.10, file server') + B(212, 150, 104, 44, 'printer', '', '.50'));
  F['it-order'] = fig(320, 184, 'Five tests, one under another, each one further from the PC. First ipconfig, for the PC’s own address. Then ping 127.0.0.1, the PC’s own networking. Then a ping to the router, 192.168.1.1, then a ping to 1.1.1.1 on the internet, then a ping to a name, which needs DNS as well. The first test to fail shows where the fault is.',
    'Test from the inside out: the first test to fail shows where to look.',
    [['ipconfig', 'an address?'], ['ping 127.0.0.1', 'its own networking'], ['ping 192.168.1.1', 'the router'], ['ping 1.1.1.1', 'the internet'], ['ping a name', 'DNS as well']].map(function (r, i) {
      return N(14, 21 + i * 30, String(i + 1)) + B(30, 10 + i * 30, 146, 22, '', i === 0 ? 'k' : 'r') + T(103, 21 + i * 30, r[0], 'mono b' + (i === 0 ? ' on' : '')) + A(180, 21 + i * 30, 196, 21 + i * 30) + T(202, 21 + i * 30, r[1], 'l');
    }).join('') + T(160, 174, 'further out at every step', 'm s'));
  /* PowerShell, Level 1: an object with its properties, and objects going down a pipeline */
  F['ps-object'] = fig(320, 190, 'One object, a file. It has a label, notes.txt, and four properties inside: Name, which is notes.txt; Length, which is 94; Extension, which is .txt; and LastWriteTime, which is 3 December 2026. Below, a dot and the word Length pick out one of them: 94.',
    'A file is an object: facts, each with a name. A dot picks one out.',
    B(20, 8, 280, 26, 'a file object', 'k') + [['Name', 'notes.txt'], ['Length', '94'], ['Extension', '.txt'], ['LastWriteTime', '03/12/2026 10:41']].map(function (r, i) {
      return B(20, 38 + i * 25, 122, 22, '', i === 1 ? 'ok' : 'r') + T(81, 49 + i * 25, r[0], 'mono b') + B(146, 38 + i * 25, 154, 22, '', i === 1 ? 'ok' : 'r') + T(223, 49 + i * 25, r[1], 'mono');
    }).join('') + T(130, 164, '$file.Length', 'mono b') + A(186, 164, 214, 164) + T(222, 164, '94', 'l mono b'));
  F['ps-pipe'] = fig(320, 250, 'A pipeline of three cmdlets, one under another, joined by arrows. Get-ChildItem hands on four files: an iso, a jpg, a pdf and an mp4. Where-Object, asked for a Length greater than 100MB, hands on two: the iso and the mp4. Sort-Object Length hands on the same two, smallest first: the mp4, then the iso.',
    'Objects go down the pipe, and each cmdlet passes on what it has done with them.',
    [[4, 'Get-ChildItem', [['.iso', '6000 MB'], ['.jpg', '4 MB'], ['.pdf', '0.1 MB'], ['.mp4', '1400 MB']]], [88, 'Where-Object { $_.Length -gt 100MB }', [['.iso', '6000 MB'], ['.mp4', '1400 MB']]], [172, 'Sort-Object Length', [['.mp4', '1400 MB'], ['.iso', '6000 MB']]]].map(function (r, i) {
      var y = r[0], n = r[2].length, x0 = 160 - (n * 72 - 8) / 2;
      return B(12, y, 296, 24, '', 'k') + T(160, y + 12, r[1], 'mono b on') + A(160, y + 24, 160, y + 33) + r[2].map(function (o, k) { return B(x0 + k * 72, y + 35, 64, 34, o[0], i === 2 ? 'ok' : 'r', o[1]); }).join('') + (i < 2 ? A(160, y + 70, 160, y + 83) : '');
    }).join(''));
  /* PowerShell, Level 2: what goes in and out of a function, a CSV row as an object, a pattern over a file's name, and the two ways through try and catch */
  F['ps-function'] = fig(320, 196, 'The function Get-Share as a box. Two values go in at the top: 60, for $Total, and 4, for $People. Inside is one line, $Total / $People. One value comes out at the bottom, 15, which is what the function hands back.',
    'Values go in, the lines inside run, and an answer comes out.',
    B(60, 6, 90, 26, '60', 'r') + B(170, 6, 90, 26, '4', 'r') + A(105, 32, 105, 50) + A(215, 32, 215, 50) +
    B(30, 52, 260, 90, '') + B(30, 52, 260, 24, 'Get-Share', 'k') + T(105, 90, '$Total', 'mono b') + T(215, 90, '$People', 'mono b') + T(160, 120, '$Total / $People', 'mono') +
    A(160, 142, 160, 160) + B(115, 162, 90, 26, '15', 'ok'));
  F['ps-csv'] = fig(320, 206, 'Two lines of a CSV file. The first, Name,Team,Extension, names the columns. The second, Jo Patel,Front Desk,2015, is a row. Import-Csv turns the row into an object with three properties: Name is Jo Patel, Team is Front Desk, and Extension is 2015.',
    'The first line gives the names. Each line after it becomes an object.',
    B(14, 6, 292, 24, '', 'r') + T(160, 18, 'Name,Team,Extension', 'mono b') + B(14, 34, 292, 24, '', 'ok') + T(160, 46, 'Jo Patel,Front Desk,2015', 'mono') +
    A(160, 60, 160, 90) + T(170, 76, 'Import-Csv', 'l mono b') + B(40, 94, 240, 24, 'one object', 'k') +
    [['Name', 'Jo Patel'], ['Team', 'Front Desk'], ['Extension', '2015']].map(function (r, i) {
      return B(40, 122 + i * 27, 100, 24, '', 'r') + T(90, 134 + i * 27, r[0], 'mono b') + B(144, 122 + i * 27, 136, 24, '', 'ok') + T(212, 134 + i * 27, r[1], 'mono');
    }).join(''));
  F['ps-match'] = fig(320, 150, 'The pattern (\\d+)\\.pdf laid over the file name invoice-1043.pdf. The first part, invoice-, isn’t in the pattern. The brackets catch 1043, which goes in $Matches[1]. The rest of the pattern fits .pdf. $Matches[0] is everything that fitted: 1043.pdf.',
    'Brackets catch the part you want, and keep it for you.',
    B(20, 8, 116, 30, 'invoice-', 'dash') + B(140, 8, 76, 30, '1043', 'ok') + B(220, 8, 76, 30, '.pdf', 'r') +
    T(178, 52, '(\\d+)', 'mono b') + T(258, 52, '\\.pdf', 'mono b') +
    A(178, 64, 178, 82) + B(118, 84, 120, 26, '', 'ok') + T(178, 97, '$Matches[1]', 'mono b') + T(20, 134, '$Matches[0]', 'l mono b') + T(118, 134, 'is all of it: 1043.pdf', 'l'));
  F['ps-try'] = fig(320, 210, 'Two ways through try and catch. In the try block, Copy-Item runs. If it works, the next line, Saved, is shown, and catch is skipped. If it fails, PowerShell leaves the try block at once and runs what is in catch, which says that it wasn’t saved. Both ways then go on to the rest of the script.',
    'If a line in try fails, the rest of try is skipped, and catch runs.',
    B(80, 6, 160, 30, 'Copy-Item', 'k', '') + A(120, 36, 82, 66) + A(200, 36, 238, 66) + T(66, 50, 'it works', 's b') + T(256, 50, 'it fails', 's b') +
    B(14, 68, 136, 58, '', 'ok') + T(82, 86, 'the rest of try', 'b') + T(82, 107, '"Saved"', 'mono') + B(170, 68, 136, 58, '', 'bad') + T(238, 86, 'catch', 'mono b') + T(238, 107, '"Not saved"', 'mono') +
    A(82, 126, 124, 160) + A(238, 126, 196, 160) + B(70, 164, 180, 34, 'the rest of the script', 'r'));
  /* PowerShell, Level 3: settings checked at the door, the three blocks of a function in a pipeline, a scheduled task, and where a module lives */
  F['ps-gate'] = fig(320, 168, 'Two ways of running the function Get-Share, whose rule says that Total has to be given. Get-Share 60 meets the rule, so the function runs and hands back 30. Get-Share, with nothing after it, is stopped at the rule, and PowerShell asks for the Total before anything runs.',
    'The rules are checked at the door, before any line inside runs.',
    T(58, 14, 'you type', 's b') + T(262, 14, 'what happens', 's b') + B(126, 28, 68, 132, '', 'k') + T(160, 74, '$Total', 'mono b on') + T(160, 94, 'has to', 's on') + T(160, 110, 'be given', 's on') +
    B(6, 40, 104, 36, 'Get-Share 60', 'r') + A(110, 58, 124, 58) + A(194, 58, 208, 58) + B(210, 40, 104, 36, '30', 'ok') +
    B(6, 112, 104, 36, 'Get-Share', 'r') + A(110, 130, 124, 130) + A(194, 130, 208, 130) + B(210, 112, 104, 36, 'Total:', 'bad', 'it asks first'));
  F['ps-blocks'] = fig(320, 232, 'A function in a pipeline, as three boxes one under another. The begin block runs once, before the first object. The process block runs once for each object: three files come down the pipe, so it runs three times. The end block runs once, after the last object.',
    'One start, one finish, and as many turns in the middle as there are objects.',
    B(128, 6, 186, 46, 'begin', 'r', 'once, before the first') + A(221, 52, 221, 66) + B(128, 68, 186, 96, 'process', 'k', 'once for each: 3 times') + A(221, 164, 221, 178) + B(128, 180, 186, 46, 'end', 'r', 'once, after the last') +
    ['budget.xlsx', 'notes.txt', 'report.docx'].map(function (n, i) { return B(6, 70 + i * 32, 98, 26, n, 'dash') + A(104, 83 + i * 32, 126, 83 + i * 32); }).join(''));
  F['ps-task'] = fig(320, 196, 'A scheduled task and its two parts. The action, calc.exe, is what to run. The trigger, every day at 17:00, is when. The two go into a task named Sums at five, which Windows keeps in Task Scheduler. When 17:00 comes, Calculator opens.',
    'An action and a trigger make a task. Windows does the rest.',
    T(78, 12, 'what', 's b') + T(242, 12, 'when', 's b') + B(8, 22, 140, 46, 'Action', 'r', 'calc.exe') + B(172, 22, 140, 46, 'Trigger', 'r', 'every day, 17:00') + A(98, 68, 124, 86) + A(222, 68, 196, 86) +
    B(50, 88, 220, 46, 'Sums at five', 'k', 'the task, in Task Scheduler') + A(160, 134, 160, 154) + B(66, 156, 188, 32, '17:00: Calculator opens', 'ok'));
  F['ps-module'] = fig(320, 204, 'Three boxes, one inside another. The outer one is the folder Modules, where PowerShell looks. In it is a folder, SamTools, and in that is a file, SamTools.psm1. The folder and the file have the same name. Get-Size, a function in that file, works in any window.',
    'The folder and the file share a name, so PowerShell can find it.',
    B(20, 4, 280, 144, '') + T(160, 18, 'the folder Modules', 's b') + B(44, 34, 232, 100, '', 'dash') + T(160, 50, 'the folder SamTools', 's b') + B(72, 68, 176, 48, 'SamTools.psm1', 'k', 'the file') +
    A(160, 148, 160, 166) + B(52, 168, 216, 30, 'Get-Size works in any window', 'ok'));
  F['ps-api'] = fig(320, 178, 'Your script asks the site, api.town.example, for /weather. The site answers with JSON, a line of text. Invoke-RestMethod turns that into an object, whose parts are $w.now, $w.high and $w.rain.',
    'A question goes out, text comes back, and you get an object.',
    B(6, 30, 104, 66, 'your script', 'r') + B(204, 30, 110, 66, 'the site', 'k', 'api.town.example') + A(110, 48, 202, 48) + T(156, 40, '/weather', 'mono s') + A(204, 80, 112, 80) + T(156, 96, 'JSON', 's') +
    A(58, 96, 58, 122) + B(6, 124, 308, 46, '$w.now   $w.high   $w.rain', 'ok', 'an object, with a dot for each part'));
  F['ps-registry'] = fig(320, 226, 'The registry has two main drives in PowerShell. HKCU: is yours, and HKLM: is the whole PC’s. Inside HKCU: are keys, like folders one inside another, down to the one for colours. In that key is a value, AppsUseLightTheme, which is set to 1.',
    'Keys are like folders. The settings are the values inside.',
    B(6, 6, 148, 44, 'HKCU:', 'k', 'yours') + B(166, 6, 148, 44, 'HKLM:', 'dash', 'the whole PC’s') + A(80, 50, 80, 64) + B(6, 66, 308, 44, 'Software\\ … \\Themes', 'r', 'keys, one inside another') + A(80, 110, 80, 124) +
    B(6, 126, 308, 34, '\\Personalize', 'r') + A(80, 160, 80, 174) + B(6, 176, 308, 44, 'AppsUseLightTheme = 1', 'ok', 'a value: its name, and what it’s set to'));
  F['ps-remote'] = fig(320, 186, 'Your lines, in curly brackets, go from this PC to three others at the same time. OFFICE-PC15 and RECEPTION-PC run them and send back a copy of the answer. OFFICE-PC16 is asleep, so there is an error for that one.',
    'The lines go there, and a copy of the answer comes back.',
    T(58, 54, 'this PC', 's b') + B(6, 62, 104, 62, '{ … }', 'k', 'your lines') + A(110, 80, 198, 40) + A(110, 93, 198, 93) + A(110, 106, 198, 146) +
    B(200, 12, 114, 44, 'OFFICE-PC15', 'ok', 'a copy comes back') + B(200, 71, 114, 44, 'OFFICE-PC16', 'bad', 'asleep: an error') + B(200, 130, 114, 44, 'RECEPTION-PC', 'ok', 'a copy comes back'));
  F['ps-jobs'] = fig(320, 196, 'Asking about three roads, each taking four seconds. One after another, the three make a line twelve seconds long. As three jobs they overlap, each starting a moment after the last, and all of them are finished in under six seconds.',
    'The same work, in the time of the slowest one.',
    T(160, 14, 'one after another: 12 seconds', 's b') + B(16, 22, 94, 30, 'north', 'r') + B(113, 22, 94, 30, 'bridge', 'r') + B(210, 22, 94, 30, 'east', 'r') +
    T(160, 80, 'as jobs: under 6 seconds', 's b') + B(16, 88, 122, 30, 'north', 'k') + B(23, 122, 122, 30, 'bridge', 'k') + B(30, 156, 122, 30, 'east', 'k') + B(166, 88, 138, 98, 'free', 'dash', 'for something else'));
  F['ps-key'] = fig(320, 164, 'Who can open board.xml, the file with the saved key. Sam, on this PC, can. Somebody else on the same PC can’t, and neither can Sam on another PC.',
    'The file only opens for the person who saved it, on the PC where they did.',
    B(200, 44, 114, 72, 'board.xml', 'k', 'the key, locked') + B(6, 6, 136, 44, 'Sam, on this PC', 'ok', 'it opens') + B(6, 60, 136, 44, 'IT, on this PC', 'bad', 'it won’t open') + B(6, 114, 136, 44, 'Sam, elsewhere', 'bad', 'it won’t open') +
    A(142, 28, 198, 62) + A(142, 82, 198, 82) + A(142, 136, 198, 100));
  F['ps-test'] = fig(320, 196, 'Two files side by side in one folder. hire.ps1 has the function Get-HireCost in it. hire.Tests.ps1 loads that script, and calls the function with 20 minutes: 0 should come back. Invoke-Pester runs the test file, and shows a plus sign for each test that passes.',
    'The test file loads the script, tries it, and checks what comes back.',
    B(6, 6, 130, 62, 'hire.ps1', 'r', 'Get-HireCost') + B(184, 6, 130, 62, 'hire.Tests.ps1', 'k', 'the tests') + A(182, 24, 138, 24) + T(160, 14, 'try 20', 's') + A(138, 52, 182, 52) + T(160, 64, '0', 'mono s') +
    A(249, 68, 249, 88) + B(184, 90, 130, 34, 'Invoke-Pester', '') + A(249, 124, 249, 144) + B(40, 146, 274, 40, '[+] is free for 20 minutes', 'ok', 'one line for each test'));
  F['ps-mock'] = fig(320, 200, 'What Invoke-RestMethod does, normally and in a test. Normally it asks the town’s site, whose answer changes all day. While the tests run, a mock stands in its place and always hands back the same three bikes, so the function’s answer can be checked. Get-DockCount can’t tell the difference.',
    'The function asks as it always does. In a test, something of yours answers.',
    B(6, 66, 118, 62, 'Get-DockCount', 'k', 'asks for the bikes') + A(124, 82, 186, 44) + A(124, 112, 186, 150) + T(146, 40, 'most days', 's') + T(144, 158, 'in a test', 's') +
    B(188, 10, 126, 62, 'the site', 'dash', 'changes all day') + B(188, 122, 126, 62, 'your Mock', 'ok', 'always 3 bikes'));
  F['ps-class'] = fig(320, 206, 'The class Laptop is a plan. It says that a laptop has a Name, which is text, and some Memory, which is a whole number. Laptop::new() makes an object from the plan, and it can be used again and again: here are two laptops, LAP-01 with 16 and LAP-02 with 8.',
    'The class is the plan. Each ::new() makes one more from it.',
    B(50, 6, 220, 74, '') + T(160, 22, 'class Laptop', 'mono b') + T(160, 44, '[string]$Name', 'mono s') + T(160, 62, '[int]$Memory', 'mono s') + A(110, 80, 82, 118) + A(210, 80, 238, 118) + T(160, 100, '::new()', 'mono s') +
    B(6, 120, 148, 44, 'LAP-01', 'ok', 'Memory 16') + B(166, 120, 148, 44, 'LAP-02', 'ok', 'Memory 8') + T(160, 188, 'the same two parts, with values of their own', 's'));
  F['ps-grow'] = fig(320, 214, 'What += does to an array, twice over. An array of three is copied into a new one with four places, and the old one is thrown away. Then the four are copied into one with five places. So every item is copied again each time one is added.',
    'Each += copies everything there is, to add one more.',
    [[4, 3], [82, 4], [160, 5]].map(function (r, j) {
      var out = '', i; for (i = 0; i < r[1]; i++) out += B(20 + i * 42, r[0], 38, 34, String((i + 1) * 2), j && i === r[1] - 1 ? 'k' : j < 2 ? 'dash' : 'r');
      return out + (j < 2 ? A(60, r[0] + 34, 60, r[0] + 76) + T(150, r[0] + 54, j ? 'copy 4, add 1' : 'copy 3, add 1', 's') : '') + (j < 2 ? T(270, r[0] + 18, 'thrown away', 's m') : T(270, r[0] + 18, 'and so on', 's m'));
    }).join(''));
  F['ps-sign'] = fig(320, 250, 'How a signature is checked. When Sam signs a script, PowerShell works out a hash of it, locks that with Sam’s certificate, and puts it at the end of the file. Later, another PC works out the hash of the script again. If it is the same as the one in the signature, the status is Valid. If a line has been added, the hashes differ, and the status is HashMismatch.',
    'The hash is worked out again, and has to match the one that was signed.',
    T(80, 12, 'signed by Sam', 's b') + B(14, 22, 132, 48, 'sweep.ps1', 'r', 'hash 7F3A…') + B(14, 70, 132, 40, '7F3A…', 'k', 'the signature') +
    T(240, 12, 'later, with a line added', 's b') + B(174, 22, 132, 48, 'sweep.ps1', 'bad', 'hash C21E…') + B(174, 70, 132, 40, '7F3A…', 'k', 'the signature') +
    A(80, 110, 80, 142) + B(14, 144, 132, 44, 'the same', 'ok', 'Valid') + A(240, 110, 240, 142) + B(174, 144, 132, 44, 'different', 'bad', 'HashMismatch') + T(160, 216, 'Nobody else can make a signature of Sam’s,', 's') + T(160, 232, 'so nobody can quietly change the script.', 's'));
  /* IT support, Level 2: objects down PowerShell's pipeline, and the parts of a UNC path */
  F['it-pipe'] = fig(320, 316, 'A PowerShell pipeline, one cmdlet under another. Get-Service hands on four service objects: Spooler and Dhcp, which are running, and Fax and BITS, which are stopped. Where-Object Status -eq Stopped keeps Fax and BITS. Sort-Object Name puts them in order, BITS then Fax. Format-Table Name, Status turns them into text for the screen.',
    'Each cmdlet hands objects on to the next. Only the last turns them into text.',
    [[4, 'Get-Service', [['Spooler', 'Running'], ['Fax', 'Stopped'], ['BITS', 'Stopped'], ['Dhcp', 'Running']]], [84, 'Where-Object Status -eq Stopped', [['Fax', 'Stopped'], ['BITS', 'Stopped']]],
      [164, 'Sort-Object Name', [['BITS', 'Stopped'], ['Fax', 'Stopped']]]].map(function (r) {
      var y = r[0], n = r[2].length, x0 = 160 - (n * 70 - 8) / 2;
      return B(20, y, 280, 24, '', 'k') + T(160, y + 12, r[1], 'mono b on') + A(160, y + 24, 160, y + 32) +
        r[2].map(function (o, k) { return B(x0 + k * 70, y + 34, 62, 32, o[0], 'r', o[1]); }).join('') + A(160, y + 68, 160, y + 78);
    }).join('') +
    B(20, 244, 280, 24, '', 'k') + T(160, 256, 'Format-Table Name, Status', 'mono b on') + A(160, 268, 160, 276) + B(70, 278, 180, 32, 'text, for the screen', 'dash'));
  F['it-unc'] = fig(320, 168, 'The UNC path \\\\files\\Shared in three parts: the two backslashes that start a network path, files, the name of the server, and Shared, the name of the shared folder on it. Below, net use S: maps the drive letter S to that path, so that S: opens the shared folder.',
    'A shared folder’s address, and a drive letter that stands for it.',
    [[28, 44, '\\\\', 'a network', 'path'], [78, 84, 'files', 'the', 'server'], [168, 28, '\\', '', ''], [202, 90, 'Shared', 'the', 'share']].map(function (p) {
      return B(p[0], 12, p[1], 32, '', p[2] === 'files' || p[2] === 'Shared' ? 'k' : 'r') + T(p[0] + p[1] / 2, 28, p[2], 'mono b' + (p[2] === 'files' || p[2] === 'Shared' ? ' on' : '')) + (p[3] ? T(p[0] + p[1] / 2, 58, p[3], 's m') + T(p[0] + p[1] / 2, 71, p[4], 's m') : '');
    }).join('') +
    B(20, 100, 70, 40, 'S:', 'r', 'a drive') + A(92, 120, 166, 120) + T(129, 110, 'net use', 'mono s') + B(168, 100, 132, 40, '', 'k') + T(234, 120, '\\\\files\\Shared', 'mono b on') + T(160, 160, 'S: opens the shared folder', 'm s'));
  /* IT support, Level 3: one entry of a folder's permissions taken apart, and a share's list in front of the folder's own */
  F['it-acl'] = fig(320, 176, 'One entry from icacls, OFFICE-PC14 backslash Sam colon, then I, OI, CI and F, each in brackets, taken apart. OFFICE-PC14 backslash Sam is who it is for. I means it was inherited from the folder above. OI passes it on to the files inside, and CI to the folders inside. F is what is allowed: full control. Underneath, the other letters: M modify, RX read and run, R read, W write.',
    'Who, where it came from, where it reaches, and what it allows.',
    [['OFFICE-PC14\\Sam:', 'who it is for'], ['(I)', 'inherited from above'], ['(OI)(CI)', 'reaches files, folders'], ['(F)', 'allowed: full control']].map(function (r, i) {
      return B(6, 8 + i * 30, 134, 24, '', i === 3 ? 'k' : 'r') + T(73, 20 + i * 30, r[0], 'mono b' + (i === 3 ? ' on' : '')) + A(144, 20 + i * 30, 158, 20 + i * 30) + T(164, 20 + i * 30, r[1], 'l s');
    }).join('') +
    T(160, 142, 'F full control  ·  M modify  ·  RX read and run', 'm s') + T(160, 160, 'R read  ·  W write', 'm s'));
  F['it-share'] = fig(320, 206, 'Jo, on another PC, opens the Reports share on OFFICE-PC14. First the share’s own list is checked: it gives Accounts CHANGE. Then the folder’s list, from icacls, is checked: it gives Accounts M, modify. Over the network Jo gets the stricter of the two. Someone sitting at OFFICE-PC14 itself passes only the folder’s list.',
    'Over the network, both lists are checked, and the stricter wins.',
    B(8, 8, 92, 40, 'Jo', 'r', 'another PC') + A(100, 28, 122, 28) + B(124, 8, 188, 40, 'the share’s list', 'k', 'Accounts: CHANGE') +
    A(218, 48, 218, 64) + B(124, 66, 188, 40, 'the folder’s list', 'k', 'Accounts: (OI)(CI)(M)') + A(218, 106, 218, 122) + B(124, 124, 188, 34, 'C:\\Reports', 'r') +
    B(8, 66, 92, 40, 'at the PC', 'dash', 'OFFICE-PC14') + A(100, 86, 122, 86) +
    T(160, 182, 'the stricter list wins over the network', 'm s') + T(160, 198, 'at the PC itself, only the folder’s list counts', 'm s'));
  /* IT support, Level 4: the order for removing malware, and a domain controller with the PCs it looks after */
  F['it-mal'] = fig(320, 244, 'Seven steps, one under another. First find out whether it is malware. Second, quarantine the PC: take it off the network. Third, switch System Restore off, so the malware has no restore point to hide in. Fourth, remediate: update the anti-malware and scan. Fifth, schedule scans and updates. Sixth, switch System Restore back on and make a clean restore point. Seventh, teach the user how it got in.',
    'Cut it off, clean it, put back what was switched off, then talk to the user.',
    [['Find out', 'is it malware?'], ['Quarantine', 'off the network'], ['Restore off', 'nowhere to hide'], ['Remediate', 'update, then scan'], ['Schedule', 'scans and updates'], ['Restore on', 'a clean point'], ['Teach the user', 'how it got in']].map(function (r, i) {
      return N(14, 21 + i * 30, String(i + 1)) + B(30, 10 + i * 30, 146, 22, '', i === 1 ? 'k' : 'r') + T(103, 21 + i * 30, r[0], 'b' + (i === 1 ? ' on' : '')) + A(180, 21 + i * 30, 196, 21 + i * 30) + T(202, 21 + i * 30, r[1], 'l');
    }).join('') + T(160, 234, 'off the network before anything else', 'm s'));
  F['it-dc'] = fig(320, 190, 'DC01, the domain controller, at the top, with lines down to three computers: OFFICE-PC14, RECEPTION-PC and a laptop. Between them, the three jobs it does for every PC in the domain: it checks sign-ins, hands out Group Policy, and answers DNS for office.example.',
    'One directory of accounts, and every PC in the domain asks it.',
    B(60, 8, 200, 48, 'DC01', 'k', 'the domain controller') + T(160, 74, 'sign-ins · Group Policy · DNS', 'm s') +
    L(160, 84, 54, 120) + L(160, 84, 160, 120) + L(160, 84, 266, 120) +
    B(4, 120, 100, 40, 'OFFICE-PC14', 'r') + B(110, 120, 100, 40, 'RECEPTION-PC', 'r') + B(216, 120, 100, 40, 'a laptop', 'r') + T(160, 180, 'every PC in office.example', 'm s'));
  /* IT support, Level 5: a laptop set up by Autopilot, and a way to work on a fault that comes and goes */
  F['it-deploy'] = fig(320, 224, 'A laptop set up with Windows Autopilot. The supplier sends the laptop straight to the new starter, and sends its hardware ID to Microsoft Entra ID and Intune. The new starter signs in, the laptop joins, and Intune sends the settings and programs down to it.',
    'The laptop never visits IT: its ID goes ahead of it.',
    B(8, 10, 118, 42, 'the supplier', 'r') + B(188, 10, 124, 42, 'Entra ID', 'k', 'and Intune') + A(126, 31, 186, 31) + T(156, 20, 'its ID', 'm s') +
    A(67, 52, 67, 128) + T(74, 90, 'the laptop, by post', 'l s') +
    B(8, 130, 304, 46, 'the new starter’s desk', 'r', 'joins the Wi-Fi, and signs in') +
    A(230, 128, 230, 56) + T(224, 116, 'joins', 'm s e') + A(280, 54, 280, 126) +
    T(160, 196, 'up: the laptop joins and enrols', 'm s') + T(160, 212, 'down: its settings and programs arrive', 'm s'));
  F['it-fault'] = fig(320, 214, 'Working on a fault that comes and goes, in five steps, one under another. One, write down each time it happens. Two, look for what the times share. Three, try to make it happen. Four, change one thing. Five, wait longer than its usual gap. If it comes back, an arrow leads from the last step up to the second.',
    'One change at a time, and enough patience to know whether it worked.',
    [['Write it down', 'when, and doing what'], ['Find the pattern', 'what do they share?'], ['Make it happen', 'then it’s half solved'], ['Change one thing', 'only one'], ['Wait', 'past its usual gap']].map(function (r, i) {
      return N(14, 23 + i * 36, String(i + 1)) + B(30, 10 + i * 36, 130, 26, '', i === 3 ? 'k' : 'r') + T(95, 23 + i * 36, r[0], 'b' + (i === 3 ? ' on' : '')) + T(170, 23 + i * 36, r[1], 'l s') + (i < 4 ? A(95, 36 + i * 36, 95, 45 + i * 36) : '');
    }).join('') + L(160, 178, 312, 178) + L(312, 178, 312, 48) + A(312, 48, 162, 48) + T(160, 204, 'back again? look for the pattern once more', 'm s'));
  return F;
})();
