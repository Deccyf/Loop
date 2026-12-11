  /* ───────── state ───────── */
  const KEY = 'loop.v1';
  const PG = { py: '# Try anything you like here\nname = "world"\nprint(f"Hello, {name}!")\n', js: '// Try anything you like here\nlet name = "world";\nconsole.log(`Hello, ${name}!`);\n',
    lua: '-- Try anything you like here\nlocal name = "world"\nprint("Hello, " .. name .. "!")\n',
    ts: '// Try anything you like here\nlet name: string = "world";\nconsole.log(`Hello, ${name}!`);\n',
    sql: '-- The practice tables are games, studios and sales\nSELECT title, price FROM games\nORDER BY price DESC;\n',
    html: '<style>\n  h1 { color: tomato; }\n</style>\n<h1>Hello!</h1>\n<p>Change me, then press Run.</p>\n',
    tsql: "DECLARE @genre NVARCHAR(50) = 'Puzzle';\n\nSELECT TOP 3 title, price\nFROM games\nWHERE genre = @genre\nORDER BY price DESC;\n",
    cf: '// try: GET /\n// try: GET /hello?name=Ann\n\nexport default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    if (url.pathname === "/hello") {\n      const name = url.searchParams.get("name");\n      return Response.json({ message: "Hello " + name });\n    }\n    return new Response("Welcome to " + env.SHOP_NAME);\n  },\n};\n',
    next: '// app/page.js\nimport Link from \'next/link\';\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Home</h1>\n      <Link href="/about">About</Link>\n    </main>\n  );\n}\n\n// app/about/page.js\nexport default function About() {\n  return <h1>About us</h1>;\n}\n',
    git: 'git init\necho "Hello" > notes.txt\ngit add notes.txt\ngit commit -m "First commit"\ngit log --oneline\n',
    xl: 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA4: Total\nB4: =SUM(B2:B3)\n',
    jsx: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}\n' };
  PG.sh = '# A practice Linux machine. Nothing here can harm your phone.\npwd\nls\ncat notes.txt\n';
  PG.net = '# A practice network: this machine, a router and a pretend internet\nip addr\nping -c 2 192.168.1.1\nnslookup loop.example\n';
  PG.sec = '# A practice lab. Everything on this machine is yours to test.\nss -tln\necho -n "password123" | sha256sum\n';
  PG.rs = '! A practice office: a router, two switches and five PCs.\n! Lines starting with ! are notes, as in a real device\'s settings.\nenable\nshow ip interface brief\n';
  PG.cw = '# A circuit: name the inputs, then one line for each gate\ninputs a b\nc = AND a b\ns = XOR a b\n\n# Or write a program for the CPU instead, such as:\n# LOAD x\n# OUT\n# HALT\n# x: DATA 7\n';
  PG.mpy = '# A practice Pico W. Its parts are on these pins:\n# LEDs: green GP13, amber GP14, red GP15\n# button GP16, buzzer GP18\n# light sensor GP26, knob GP27\n# servo GP17, motor driver GP10 and GP11\n# I2C on GP4 (SDA) and GP5 (SCL):\n# sensor 0x18, display 0x3C\n# lamp GP21, LED strip GP22\n# capacitor: GP20 charges, GP28 reads\n# GPS on UART0 (GP0, GP1)\n# Wi-Fi: HomeWiFi (see secrets.py)\nfrom machine import Pin\nimport time\n\nled = Pin(15, Pin.OUT)\nfor i in range(6):\n    led.toggle()\n    time.sleep(0.5)\n';
  PG.win = 'rem A practice Windows PC in a small office.\nrem Lines starting with rem are notes.\nhostname\nipconfig\nping 192.168.1.1\n';
  PG.pc = '# Write a parts list, then press Run to check it\ncpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\n';
  const fresh = () => ({ calm: false, exp: 0, proj: {}, rb: {}, v: 4, days: {}, done: {}, mem: {}, cp: {}, fz: {}, pz: {}, sr: {}, theme: 'classic', frz: 1, frzAt: 0, sg: 0, ob: 0, q: null, goal: 20, sound: true, course: COURSES[0].id, pg: Object.assign({}, PG), pgLang: 'py', at: 0, pj: {}, real: {}, fit: 'none', size: 0, hc: false, name: '', wk: null, rec: [], hi: 0, nohello: false });
  /* Saved data can come back damaged or from an older version, so every part is checked before it's trusted. */
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const tidy = o => {
    const s = Object.assign(fresh(), plain(o) ? o : {});
    if (typeof s.pg === 'string') s.pg = { py: s.pg, js: PG.js };
    if (!s.pg || typeof s.pg !== 'object') s.pg = {};
    Object.keys(PG).forEach(k => { if (typeof s.pg[k] !== 'string') s.pg[k] = PG[k]; });
    if (!BY[s.course]) s.course = COURSES[0].id;
    ['days', 'done', 'mem', 'cp', 'fz', 'pz', 'sr', 'rb'].forEach(k => { if (!plain(s[k])) s[k] = {}; });
    Object.keys(s.days).forEach(k => { const v = +s.days[k]; if (!/^\d{4}-\d\d-\d\d$/.test(k) || !(v > 0)) delete s.days[k]; else s.days[k] = Math.min(5000, Math.round(v)); });
    Object.keys(s.done).forEach(k => { const d = s.done[k]; if (!plain(d)) delete s.done[k]; else { d.n = Math.max(1, +d.n || 1); d.best = Math.max(0, Math.min(100, +d.best || 0)); } });
    Object.keys(s.mem).forEach(k => { const m = s.mem[k]; if (!Array.isArray(m) || !isFinite(m[0]) || !isFinite(m[1])) delete s.mem[k]; else s.mem[k] = [Math.max(0, Math.min(5, Math.round(m[0]))), Math.round(m[1])]; });
    Object.keys(s.cp).forEach(k => { if (!(+s.cp[k] > 0)) delete s.cp[k]; else s.cp[k] = Math.min(100, +s.cp[k]); });
    Object.keys(s.sr).forEach(k => { s.sr[k] = Math.max(0, +s.sr[k] || 0); });
    if (!plain(s.q) || !Array.isArray(s.q.ids) || typeof s.q.d !== 'string') s.q = null; else if (!plain(s.q.p)) s.q.p = {};
    s.goal = [10, 20, 40].indexOf(+s.goal) >= 0 ? +s.goal : 20;
    s.sg = Math.max(0, +s.sg || 0); s.frzAt = +s.frzAt || 0; s.at = +s.at || 0; s.ob = s.ob ? 1 : 0; s.sound = s.sound !== false; s.wrap = s.wrap !== false;
    if (typeof s.theme !== 'string') s.theme = 'classic';
    if (typeof s.pgLang !== 'string' || !PG[s.pgLang]) s.pgLang = 'py';
    s.frz = Math.max(0, Math.min(LG.MAX_FREEZES, +s.frz || 0));
    s.calm = s.calm === true; s.exp = [0, 1, 2].indexOf(+s.exp) >= 0 ? +s.exp : 0;
    if (!plain(s.proj)) s.proj = {};
    Object.keys(s.proj).forEach((k, i) => { if (typeof s.proj[k] !== 'string' || !s.proj[k].trim() || i >= 60) delete s.proj[k]; else s.proj[k] = s.proj[k].slice(0, 20000); });
    ['pj', 'real'].forEach(k => { if (!plain(s[k])) s[k] = {}; Object.keys(s[k]).forEach(u => { const n = Math.round(+s[k][u]); if (!(n > 0) || n > 255) delete s[k][u]; else s[k][u] = n; }); });
    s.fit = ['none', 'cap', 'specs', 'bow', 'crown'].indexOf(s.fit) >= 0 ? s.fit : 'none'; s.size = [0, 1, 2].indexOf(+s.size) >= 0 ? +s.size : 0; s.hc = s.hc === true;
    s.name = typeof s.name === 'string' ? s.name.slice(0, 40) : '';
    s.rec = Array.isArray(s.rec) ? s.rec.filter(r => Array.isArray(r) && isFinite(r[0]) && isFinite(r[1])).slice(-12).map(r => [Math.max(0, Math.min(100, Math.round(r[0]))), Math.round(r[1])]) : [];
    s.hi = Math.max(0, +s.hi || 0); s.nohello = s.nohello === true; s.hialways = s.hialways === true;
    s.script = s.script === true;                            // terminal tasks shown as a script to write and run, not as a terminal
    s.wk = plain(s.wk) && /^\d{4}-\d\d-\d\d$/.test(s.wk.w) ? { w: s.wk.w, n: Math.max(0, Math.min(999, Math.round(+s.wk.n || 0))) } : null;
    s.v = 4;
    return s;
  };
  let S = fresh();
  function loadLocal() { try { const r = localStorage.getItem(KEY); if (r) S = tidy(JSON.parse(r)); } catch (e) { } }
  /* Saving can fail without a sound: a private window, a full disk, a blocked cookie setting. The learner is told once, and settings says so. */
  let saveOk = true, cloudOk = true, saveWarned = false;
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; }
    catch (e) { saveOk = false; if (!cloud && !saveWarned && typeof toast === 'function') { saveWarned = true; setTimeout(() => toast('This browser isn’t letting Loop save your progress'), 600); } }
  }

  let cloud = null, cloudBusy = false, cloudDirty = false, touched = false;
  function mergeState(R) {
    R = tidy(R);
    const days = Object.assign({}, R.days);
    Object.keys(S.days).forEach(k => { days[k] = Math.max(days[k] || 0, S.days[k]); });
    const done = Object.assign({}, R.done);
    Object.keys(S.done).forEach(k => {
      const a = S.done[k], b = done[k];
      done[k] = b ? { n: Math.max(a.n || 0, b.n || 0), best: Math.max(a.best || 0, b.best || 0) } : a;
    });
    const mem = Object.assign({}, R.mem);
    Object.keys(S.mem).forEach(k => { if (!mem[k] || S.mem[k][1] > mem[k][1]) mem[k] = S.mem[k]; });
    const cp = Object.assign({}, R.cp);
    Object.keys(S.cp).forEach(k => { cp[k] = Math.max(cp[k] || 0, S.cp[k]); });
    const newer = (R.at || 0) > (S.at || 0) ? R : S, older = newer === R ? S : R;
    const both = (a, b, f) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach(k => { o[k] = k in o ? f(o[k], b[k]) : b[k]; }); return o; };
    S = tidy({ days: days, done: done, mem: mem, cp: cp, fz: Object.assign({}, R.fz, S.fz), pz: Object.assign({}, R.pz, S.pz), pzd: newer.pzd, srd: newer.srd, theme: newer.theme,
      sr: { py: Math.max(R.sr.py || 0, S.sr.py || 0), js: Math.max(R.sr.js || 0, S.sr.js || 0) }, frz: newer.frz, frzAt: newer.frzAt, sg: newer.sg, lost: newer.lost,
      ob: Math.max(R.ob || 0, S.ob || 0), q: newer.q, goal: newer.goal || 20, sound: newer.sound !== false, course: newer.course, pg: newer.pg, pgLang: newer.pgLang, at: Math.max(R.at || 0, S.at || 0),
      /* these used to be dropped here, so a merge with the account's copy switched calm mode off and lost the kept builds */
      calm: newer.calm, exp: newer.exp, wrap: newer.wrap, proj: Object.assign({}, older.proj, newer.proj), rb: both(R.rb, S.rb, Math.max),
      pj: both(R.pj, S.pj, (a, b) => a | b), real: Object.assign({}, R.real, S.real), fit: newer.fit, size: newer.size, hc: newer.hc, name: newer.name || older.name,
      wk: R.wk && S.wk && R.wk.w === S.wk.w ? { w: S.wk.w, n: Math.max(R.wk.n, S.wk.n) } : newer.wk,
      rec: newer.rec, hi: Math.max(R.hi || 0, S.hi || 0), nohello: newer.nohello, hialways: newer.hialways, script: newer.script });
  }
  async function initCloud() {
    try {
      if (!window.claude || !window.claude.use) return;
      const got = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const db = got[0], user = got[1];
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const ref = db.doc('data/users/' + id + '/progress');
      const snap = await ref.get();
      const before = JSON.stringify([S.days, S.done]);
      let remote = '';
      if (snap.exists) {
        const d = snap.data();
        if (d && d.state) { const R = JSON.parse(JSON.stringify(d.state)); remote = JSON.stringify([R.days || {}, R.done || {}]); mergeState(R); }
      }
      cloud = ref; saveLocal();
      if (obSheet && (S.ob || Object.keys(S.done).length)) { S.ob = 1; obSheet.onClose = null; obSheet.close(); obSheet = null; }
      const now = JSON.stringify([S.days, S.done]);
      applyTheme();
      if ((now !== remote && now !== '[{},{}]') || touched) pushCloud();
      if (view === 'stats' || (now !== before && (view === 'home' || view === 'practice'))) go(view);
    } catch (e) { }
  }
  async function pushCloud() {
    if (!cloud) return;
    if (cloudBusy) { cloudDirty = true; return; }
    cloudBusy = true;
    try { await cloud.set({ v: 4, state: JSON.parse(JSON.stringify(S)), engine: engineTier }); cloudOk = true; } catch (e) { cloudOk = false; }
    cloudBusy = false;
    if (cloudDirty) { cloudDirty = false; pushCloud(); }
  }
  function save(toCloud) { S.at = Date.now(); saveLocal(); if (toCloud) pushCloud(); }

