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
  PG.ps = '# A practice Windows PC, in Windows PowerShell 5.1.\n# A line starting with # is a note.\nGet-Date\n$name = "Sam"\n"Hello, $name"\nGet-ChildItem\n';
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
    Object.keys(s.done).forEach(k => { const d = s.done[k]; if (!plain(d)) delete s.done[k]; else { d.n = Math.max(1, +d.n || 1); d.best = Math.max(0, Math.min(100, +d.best || 0)); if (+d.d > 0 && isFinite(d.d)) d.d = Math.round(+d.d); else delete d.d; } });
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
    let room = PROJ_MAX;                                     // the newest builds are kept if there is ever too much for the browser's store to hold
    Object.keys(s.proj).reverse().forEach(k => { const t = s.proj[k]; if (typeof t !== 'string' || !t.trim() || (room -= Math.min(t.length, 20000)) < 0) delete s.proj[k]; else s.proj[k] = t.slice(0, 20000); });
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
  const PROJ_MAX = 1500000;                                  // characters of finished builds: many times what every build in every course comes to
  let S = fresh();
  function loadLocal() { try { const r = localStorage.getItem(KEY); if (r) S = tidy(JSON.parse(r)); } catch (e) { } }
  /* Saving can fail without a sound: a private window, a full disk, a blocked cookie setting. The learner is told once, and settings says so. */
  let saveOk = true, cloudOk = true, saveWarned = false;
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; }
    catch (e) { saveOk = false; if (!cloud && !saveWarned && typeof toast === 'function') { saveWarned = true; setTimeout(() => { if (!cloud) toast('This browser isn’t letting Loop save your progress'); }, window.claude ? 9000 : 600); } }
  }

  /* ── the account's copy (inside Claude only) ──
     One document there holds 256 KiB at most, and everything a keen learner saves comes to more. So it is kept in parts, all under the learner's own
     data/users/<id>: `progress` (everything but the two below), `playground` (what is in the Playground in each language, where it has been changed)
     and `builds-<course>` for each course with a finished build. Older versions kept the lot in `progress`, which is still read.
     ACCT is where the parts live, once Claude has said who this is. cloud is set once the account's copy has been read for certain and merged:
     nothing is written before that, so a slow or failed read can't lead to the account's progress being replaced by an empty page's. */
  const CLOUD_MAX = 250000, PULL_AGAIN = 5 * 60000;
  let ACCT = null, cloud = null, cloudBusy = false, cloudDirty = false, touched = false, cloudSplit = false, cloudSent = {}, pullAt = 0, pulling = null;
  const bytes = o => { const t = JSON.stringify(o); try { return new Blob([t]).size; } catch (e) { return t.length * 3; } };
  /* Of two devices' records of a question, the one that was answered last; if both were on the same day, the one that brings it back sooner. */
  const later = (a, b) => { const d = LG.reviewedOn(b) - LG.reviewedOn(a); return d > 0 || (!d && b[1] < a[1]) ? b : a; };
  function mergeState(R) {
    R = tidy(R);
    const both = (a, b, f) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach(k => { o[k] = k in o ? f(o[k], b[k]) : b[k]; }); return o; };
    const newer = (R.at || 0) > (S.at || 0) ? R : S, older = newer === R ? S : R;
    const days = both(R.days, S.days, Math.max), fz = Object.assign({}, R.fz, S.fz);
    const back = Object.keys(newer.fz).filter(k => days[k] && !newer.days[k]).length;      // days that were practised after all, on the other device: they needed no freeze, so it is handed back
    Object.keys(fz).forEach(k => { if (days[k]) delete fz[k]; });
    S = tidy(Object.assign({}, newer, {
      days: days, fz: fz, frz: newer.frz + back, mem: both(R.mem, S.mem, later), cp: both(R.cp, S.cp, Math.max), pz: Object.assign({}, R.pz, S.pz), sr: both(R.sr, S.sr, Math.max), rb: both(R.rb, S.rb, Math.max),
      done: both(R.done, S.done, (a, b) => ({ n: Math.max(a.n || 0, b.n || 0), best: Math.max(a.best || 0, b.best || 0), d: Math.min(a.d || Infinity, b.d || Infinity) })),
      proj: Object.assign({}, older.proj, newer.proj), pj: both(R.pj, S.pj, (a, b) => a | b), real: Object.assign({}, R.real, S.real), name: newer.name || older.name,
      wk: R.wk && S.wk && R.wk.w === S.wk.w ? { w: S.wk.w, n: Math.max(R.wk.n, S.wk.n) } : newer.wk,
      ob: Math.max(R.ob || 0, S.ob || 0), hi: Math.max(R.hi || 0, S.hi || 0), at: Math.max(R.at || 0, S.at || 0) }));
  }
  /* The parts, as they would be written now. A set of texts too big for its document leaves out its longest ones, which stay on the device. */
  function cloudParts() {
    const st = JSON.parse(JSON.stringify(S)), out = {}, course = {};
    const fits = t => { const o = Object.assign({}, t); while (bytes(o) > CLOUD_MAX) delete o[Object.keys(o).sort((a, b) => o[b].length - o[a].length)[0]]; return o; };
    if (cloudSplit) {
      Object.keys(st.pg).forEach(k => { if (st.pg[k] === PG[k]) delete st.pg[k]; });
      out.playground = { pg: fits(st.pg) };
      ALL.forEach(l => { if (typeof st.proj[l.id] === 'string') (course[l.course.id] || (course[l.course.id] = {}))[l.id] = st.proj[l.id]; });
      Object.keys(course).forEach(id => { out['builds-' + id] = { proj: fits(course[id]) }; });
      Object.keys(cloudSent).forEach(n => { if (/^builds-/.test(n) && !out[n]) out[n] = { proj: {} }; });      // builds that are gone from here (progress was reset) go from there too
      delete st.proj; delete st.pg;
    } else {                                                 // the other parts couldn't be read, so all that fits goes in the one document, as it used to
      const left = { proj: st.proj }; st.proj = {}; const base = bytes(st);
      while (Object.keys(left.proj).length && base + bytes(left.proj) > CLOUD_MAX) delete left.proj[Object.keys(left.proj)[0]];
      st.proj = left.proj;
    }
    out.progress = { v: 4, state: st, engine: engineTier };
    return out;
  }
  const waitFor = ms => new Promise(r => setTimeout(r, ms));
  /* Reads the account's copy and merges it in. True if it was read for certain (a copy the store marks fromCache may be old, or missing by mistake). */
  async function pull() {
    if (!window.claude || !window.claude.use) return false;
    pullAt = Date.now();
    if (!ACCT) {
      const got = await Promise.all([window.claude.use('db'), window.claude.use('user')]), db = got[0], id = db && got[1] ? await got[1].id() : null;
      if (!id) return false;
      ACCT = { db: db, path: 'data/users/' + id };
    }
    const ref = ACCT.db.doc(ACCT.path + '/progress');
    let snap = null, rest = null, sure = false;
    for (let i = 0; i < 4 && !sure; i++) { if (i) await waitFor(700 * i); snap = await ref.get(); sure = !(snap.metadata && snap.metadata.fromCache); }
    try { rest = await ACCT.db.collection(ACCT.path).get(); if (rest.metadata && rest.metadata.fromCache) rest = null; } catch (e) { rest = null; }
    const before = JSON.stringify([S.days, S.done]), had = Object.keys(S.done).length + Object.keys(S.days).length;
    let remote = '';
    const d = snap.exists ? snap.data() : null, R = d && d.state ? JSON.parse(JSON.stringify(d.state)) : null;
    if (R) {
      if (!plain(R.proj)) R.proj = {};
      if (!rest && !R.pg) R.pg = S.pg;                       // the Playground's own part couldn't be read: nothing is known about it, which isn't the same as empty
      cloudSent.progress = JSON.stringify(d);
      (rest ? rest.docs : []).forEach(x => {
        const v = x.exists === false ? null : x.data(); if (!plain(v) || x.id === 'progress') return;
        cloudSent[x.id] = JSON.stringify(v);
        if (x.id === 'playground' && plain(v.pg)) R.pg = Object.assign({}, v.pg); else if (/^builds-/.test(x.id) && plain(v.proj)) Object.assign(R.proj, v.proj);
      });
      remote = JSON.stringify([R.days || {}, R.done || {}]); mergeState(R);
    }
    if (sure) { cloud = ref; cloudSplit = !!rest; }
    saveLocal();
    const now = JSON.stringify([S.days, S.done]);
    if (obSheet && (S.ob || Object.keys(S.done).length)) { S.ob = 1; obSheet.onClose = null; obSheet.close(); obSheet = null; }
    applyTheme();
    if (sure && ((now !== remote && now !== '[{},{}]') || touched)) pushCloud();
    if (now !== before || view === 'stats') {
      if (view === 'home' && !had && !touched && totalXp() > 0) go('dash'); else if (/^(dash|home|practice|stats|can)$/.test(view)) go(view);
      if (now !== before) helloAgain();
    }
    return sure;
  }
  const pullCloud = () => pulling || (pulling = pull().catch(() => false).then(ok => { pulling = null; return ok; }));
  async function pushCloud() {
    if (!cloud) { if (window.claude && !pulling && pullAt && Date.now() - pullAt > 60000) pullCloud(); return; }      // it couldn't be read when Loop opened: try again, now and then
    if (cloudBusy) { cloudDirty = true; return; }
    cloudBusy = true; cloudDirty = false;
    let ok = true;
    const parts = cloudParts();
    for (const n of Object.keys(parts)) {                    // one at a time, and only what has changed
      const text = JSON.stringify(parts[n]); if (cloudSent[n] === text) continue;
      try { await (n === 'progress' ? cloud : ACCT.db.doc(ACCT.path + '/' + n)).set(JSON.parse(text)); cloudSent[n] = text; } catch (e) { ok = false; }
    }
    cloudOk = ok;
    cloudBusy = false;
    if (cloudDirty) pushCloud();
  }
  /* quiet: saved by the app itself, not because of something the learner did. S.at stays as it was, since it decides which device's settings are the newer. */
  function save(toCloud, quiet) { if (!quiet) S.at = Date.now(); saveLocal(); if (toCloud) pushCloud(); }

