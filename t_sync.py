# Tests the copy of the learner's progress that is kept with their Claude account, on two devices that share a stand-in for Claude's store (with its limit of
# 256 KiB for each document), and the things that must not happen late: a run or a check that finishes after its lesson has been left.
#   python3 t_sync.py            every part, side by side
#   python3 t_sync.py store      one part: store, devices or late
import json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
PARTS = ['store', 'devices', 'late']; part = sys.argv[1] if len(sys.argv) > 1 else ''
if part not in PARTS:
    runs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), x], stdout=subprocess.PIPE, text=True) for x in PARTS]
    said = [r.communicate()[0].rstrip().split('\n') for r in runs]; tot = [0, 0]
    for r, lines in zip(runs, said):
        end = re.fullmatch(r'(\d+) pass, (\d+) fail', lines[-1]); print('\n'.join(lines[:-1] if end else lines))
        if end: tot[0] += int(end[1]); tot[1] += int(end[2])
        else: tot[1] += 1; print('FAIL a part stopped before its end')
    print('%d pass, %d fail' % tuple(tot)); sys.exit()
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1; print('PASS ' + name)
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra)[:400] if extra != '' else ''))

class Store:
    """The account's documents. `cached` answers reads as unconfirmed; `refuse` names a document that can't be written."""
    def __init__(self): self.docs = {}; self.cached = False; self.refuse = None; self.writes = []; self.too_big = []
    def get(self, path): return {'has': path in self.docs, 'text': self.docs.get(path, ''), 'cached': self.cached}
    def all(self, prefix): return {'cached': self.cached, 'docs': [[k.rsplit('/', 1)[1], v] for k, v in self.docs.items() if k.rsplit('/', 1)[0] == prefix]}
    def set(self, path, text):
        name = path.rsplit('/', 1)[1]
        if len(text.encode('utf-8')) > 256 * 1024: self.too_big.append(name); return 'invalid_argument'
        if name == self.refuse: return 'unavailable'
        self.docs[path] = text; self.writes.append(name); return ''
CLAUDE = """
  const snap = (id, has, text, cached) => ({ id: id, exists: has, data: () => has ? JSON.parse(text) : undefined, metadata: { fromCache: cached } });
  const db = { doc: p => ({ get: async () => { const r = await window.__dbGet(p); return snap(p.split('/').pop(), r.has, r.text, r.cached); },
      set: async o => { const e = await window.__dbSet(p, JSON.stringify(o)); if (e) throw { code: e }; } }),
    collection: p => ({ get: async () => { const r = await window.__dbAll(p); return { docs: r.docs.map(d => snap(d[0], true, d[1], r.cached)), metadata: { fromCache: r.cached } }; } }) };
  window.__asked = [];
  const sample = async (prompt, o) => { window.__asked.push(prompt); return { text: window.__asked.length === 1 ? 'The first explanation.' : 'A further answer.' }; };
  sample.json = async () => { await new Promise(r => setTimeout(r, 600)); return { verdict: 'yes', note: 'Good.', model: 'It adds up.' }; };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : n === 'sample' ? sample : null };
"""
HOME = 'data/users/u1/'
DAY = "const day = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };"

with sync_playwright() as p:
    logsall = []
    def device(store, seed=None, hello='never', wait=900):
        """A browser that has never seen the account before, or one with `seed` (a script that returns the saved state) in its own storage."""
        b, pg, logs = new(p, 'light', 390, 800)
        pg.expose_function('__dbGet', store.get); pg.expose_function('__dbAll', store.all); pg.expose_function('__dbSet', store.set)
        pg.add_init_script("try { sessionStorage.setItem('loop.hi', '%s'); } catch (e) { }" % hello if hello == 'never' else "")
        if seed: pg.add_init_script("if (!localStorage.getItem('loop.v1')) { " + DAY + " localStorage.setItem('loop.v1', JSON.stringify((() => { " + seed + " })())); }")
        pg.add_init_script(CLAUDE); pg.goto(URL); pg.wait_for_timeout(wait); pg.add_style_tag(content=QUIET)
        return b, pg, logs
    def shut(b, logs): logsall.extend(errs(logs)); b.close()
    def doc(store, name): return json.loads(store.docs[HOME + name]) if HOME + name in store.docs else None

    if part == 'store':
        # ── everything finished: more than one document can hold ──
        st = Store()
        b, pg, logs = device(st)
        pg.evaluate("""() => { const S = window.__loop.state(), T = LOOP_LOGIC.dayNum(new Date()); S.ob = 1; S.sound = false; const s = document.querySelector('.ob-skip'); if (s) s.click();
          const X = window.__loop.state();
          window.__loop.all().forEach(l => { X.done[l.id] = { n: 2, best: 90, d: T - 30 }; l.steps.forEach((s, i) => { if (!/^(learn|open|do)$/.test(s.t)) X.mem[l.id + '.' + i] = [5, T + 20]; });
            if (l.build) { const c = l.steps.filter(s => s.sol).pop(); X.proj[l.id] = c ? c.sol + '\\n// mine' : 'mine'; } });
          X.days[LOOP_LOGIC.dkey(new Date())] = 20; X.pg.py = 'print("kept")\\n'; }""")
        builds = pg.evaluate("Object.keys(window.__loop.state().proj).length")
        courses = sorted(pg.evaluate("[...new Set(window.__loop.all().map(l => l.course.id))]"))
        pg.evaluate("window.__loop.saveNow()"); pg.wait_for_timeout(1500)
        names = sorted(k.rsplit('/', 1)[1] for k in st.docs)
        size = {k.rsplit('/', 1)[1]: len(v.encode()) for k, v in st.docs.items()}
        check('there are more builds than the 60 that used to be kept', builds > 300, builds)
        check('a learner who has finished everything can still save to the account: no document is over the limit', not st.too_big and size.get('progress', 0) > 100000, (st.too_big, size.get('progress')))
        check('the builds are kept by course, and the Playground apart', 'playground' in names and [n[7:] for n in names if n.startswith('builds-')] == courses, names)
        check('the progress document holds neither', 'proj' not in doc(st, 'progress')['state'] and 'pg' not in doc(st, 'progress')['state'])
        n0 = len(st.writes); pg.evaluate("() => { window.__loop.state().sound = true; window.__loop.saveNow(); }"); pg.wait_for_timeout(400)
        check('a small change writes only the part it is in', st.writes[n0:] == ['progress'], st.writes[n0:])
        pg.reload(); pg.wait_for_timeout(1200)
        check('every build is still there after Loop is opened again', pg.evaluate("Object.keys(window.__loop.state().proj).length") == builds, pg.evaluate("Object.keys(window.__loop.state().proj).length"))
        shut(b, logs)
        b, pg, logs = device(st, wait=2000)
        got = pg.evaluate("() => { const S = window.__loop.state(); return [Object.keys(S.done).length, Object.keys(S.proj).length, S.pg.py, window.__loop.view(), !document.querySelector('#sheet').hidden]; }")
        check('a new device has all of it: lessons, builds and the Playground', got[0] == pg.evaluate("window.__loop.all().length") and got[1] == builds and got[2] == 'print("kept")\n', got[:3])
        check('and opens on the dashboard, without the first-run welcome', got[3] == 'dash' and not got[4], got[3:])
        # reset: the builds go from the account too
        pg.evaluate("window.__loop.go('stats')"); pg.locator('[data-reset]').tap(); pg.locator('#sheet [data-yes]').tap(); pg.wait_for_timeout(1500)
        left = [n for n in st.docs if '/builds-' in n and json.loads(st.docs[n])['proj']]
        check('Reset all progress clears the account’s builds as well', not left and not doc(st, 'progress')['state']['done'], left)
        shut(b, logs)

        # ── a document from an older version, with everything in it ──
        st = Store(); st.docs[HOME + 'progress'] = json.dumps({'v': 4, 'state': {'v': 4, 'ob': 1, 'at': 5, 'days': {}, 'done': {'u1l1': {'n': 1, 'best': 100}}, 'proj': {'u8l4': 'print("old build")'}, 'pg': {'py': 'print("old play")'}, 'sr': {'sql': 9, 'py': 4}}})
        b, pg, logs = device(st, "return { v: 4, ob: 1, at: 1, days: {}, done: { u1l2: { n: 1, best: 80, d: 100 } }, sr: { sql: 7, sh: 12 } };")
        got = pg.evaluate("() => { const S = window.__loop.state(); return [Object.keys(S.done).sort(), S.proj.u8l4, S.pg.py, S.sr]; }")
        check('an older account document is still read', got[0] == ['u1l1', 'u1l2'] and got[1] == 'print("old build")' and got[2] == 'print("old play")', got)
        check('speed-round bests are kept for every course, not only Python and JavaScript', got[3] == {'sql': 9, 'py': 4, 'sh': 12}, got[3])
        pg.wait_for_timeout(500)
        check('and is then kept in parts', doc(st, 'builds-python') == {'proj': {'u8l4': 'print("old build")'}} and 'proj' not in doc(st, 'progress')['state'], sorted(st.docs))
        shut(b, logs)

        # ── a read that isn't certain must never lead to a write ──
        st = Store(); st.docs[HOME + 'progress'] = json.dumps({'v': 4, 'state': {'v': 4, 'ob': 1, 'at': 5, 'days': {}, 'done': {'u1l1': {'n': 1, 'best': 100}, 'u1l2': {'n': 1, 'best': 100}}}}); whole = dict(st.docs); st.cached = True
        b, pg, logs = device(st, "return { v: 4, ob: 1, at: 9, days: {}, done: { j1l1: { n: 1, best: 80 } } };")
        pg.mouse.click(5, 5); pg.evaluate("window.__loop.saveNow()"); pg.wait_for_timeout(5200)
        check('while the store can only answer from its cache, nothing is written to it', st.docs == whole and not st.writes, st.writes)
        st.cached = False
        pg.evaluate("window.__loop.pull()"); pg.wait_for_timeout(700)
        check('once it answers for certain, the two are merged and saved', len(doc(st, 'progress')['state']['done']) == 3, doc(st, 'progress')['state']['done'])
        st.refuse = 'builds-python'
        pg.evaluate("() => { const S = window.__loop.state(); S.proj.u8l4 = 'x = 1'; S.done.u1l3 = { n: 1, best: 70 }; window.__loop.saveNow(); }"); pg.wait_for_timeout(500)
        pg.evaluate("window.__loop.go('stats')")
        check('if one part can’t be saved, the progress still is, and settings says so', 'u1l3' in doc(st, 'progress')['state']['done'] and 'didn’t go through' in pg.locator('#main').inner_text())
        st.refuse = None; pg.evaluate("window.__loop.saveNow()"); pg.wait_for_timeout(500); pg.evaluate("window.__loop.go('stats')")
        check('and it is tried again with the next save', doc(st, 'builds-python') == {'proj': {'u8l4': 'x = 1'}} and 'saved to your account as well' in pg.locator('#main').inner_text())
        shut(b, logs)

    if part == 'devices':
        # ── two devices: which one is right ──
        two = lambda at, extra: "const T = LOOP_DAY, S = { v: 4, ob: 1, at: " + at + ", days: {}, done: { u1l1: { n: 1, best: 90, d: T - 9 } } }; " + extra + " return S;"
        now = "Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)"
        st = Store(); tmp = {}
        b, pg, logs = device(Store()); remote = pg.evaluate("() => { " + DAY + two("Date.now() - 60000", "S.days[day(1)] = 20; S.days[day(2)] = 20; S.days[day(3)] = 20; S.frz = 1; S.calm = true; S.course = 'sql'; S.mem = { 'u1l1.1': [0, T - 1], 'u1l1.2': [2, T + 1] };").replace('LOOP_DAY', now) + " }"); shut(b, logs)
        st.docs[HOME + 'progress'] = json.dumps({'v': 4, 'state': remote})
        b, pg, logs = device(st, two("Date.now() - 86400000 * 2", "S.days[day(3)] = 10; S.days[day(2)] = 20; S.frz = 1; S.calm = false; S.course = 'python'; S.done.u1l1.d = T - 3; S.mem = { 'u1l1.1': [3, T + 1], 'u1l1.2': [1, T - 4] };").replace('LOOP_DAY', now), hello='now')
        got = pg.evaluate("() => { const S = window.__loop.state(); return { frz: S.frz, fz: Object.keys(S.fz).length, streak: window.__loop.streak(), calm: S.calm, course: S.course, slip: S.mem['u1l1.1'][0], strong: S.mem['u1l1.2'][0], d: S.done.u1l1.d }; }")
        T = pg.evaluate(now)
        check('a day practised on the other device costs no streak freeze here', got['frz'] == 1 and got['fz'] == 0 and got['streak'] == 3, got)
        check('opening Loop is not a change: the settings changed last on the other device win', got['calm'] is True and got['course'] == 'sql', got)
        check('a question missed since on the other device still counts as missed', got['slip'] == 0 and got['strong'] == 2, got)
        check('a lesson keeps the day it was first finished', got['d'] == T - 9, (got['d'], T))
        shut(b, logs)
        # a freeze already spent by a device that hadn't heard is handed back
        b, pg, logs = device(Store())
        got = pg.evaluate("() => { " + DAY + " const S = window.__loop.state(); S.days = {}; S.days[day(2)] = 10; S.fz = {}; S.fz[day(1)] = 1; S.frz = 0; S.at = Date.now(); const R = { at: 1, days: {}, frz: 1 }; R.days[day(1)] = 30; const M = window.__loop.merge(R); return [M.frz, Object.keys(M.fz).length, window.__loop.streak()]; }")
        check('a freeze spent before the other device’s practice arrived is handed back', got == [1, 0, 2], got)
        shut(b, logs)

        # ── coming back after a while ──
        st = Store(); b, pg, logs = device(st, two("1", "").replace('LOOP_DAY', now))
        pg.wait_for_timeout(300); d = doc(st, 'progress'); d['state']['done']['u1l2'] = {'n': 1, 'best': 100}; d['state']['at'] = d['state']['at'] + 1; st.docs[HOME + 'progress'] = json.dumps(d)
        pg.evaluate("() => { const now = Date.now; Date.now = () => now() + 6 * 60000; document.dispatchEvent(new Event('visibilitychange')); }"); pg.wait_for_timeout(700)
        check('back in an open Loop after a while, what another device did is brought in', pg.evaluate("!!window.__loop.state().done.u1l2"))

        # ── the tutor ──
        pg.evaluate("window.__loop.start('u1l2')"); pg.wait_for_timeout(200)
        pg.evaluate("() => { const L = window.__loop.L(), i = L.steps.findIndex(s => s.t === 'choice'); L.queue = [i].concat(L.queue.filter(x => x !== i)); window.__loop.go('lesson'); }"); pg.wait_for_timeout(200)
        w = pg.evaluate("() => { const L = window.__loop.L(), s = L.steps[L.queue[0]]; return s.a; }")
        pg.locator('.opt:not([data-i="%d"])' % w).first.tap(); pg.locator('#foot .key.wide').tap(); pg.locator('#foot [data-tutor]').tap(); pg.wait_for_timeout(300)
        pg.locator('.ask input').fill('What does that mean?'); pg.locator('.ask [data-send]').tap(); pg.wait_for_timeout(300)
        asked = pg.evaluate("window.__asked")
        check('a follow-up question to the tutor carries what it said first', len(asked) == 2 and 'The first explanation.' in asked[1] and 'What does that mean?' in asked[1], [a[-160:] for a in asked])
        check('while a sheet is open the page behind it is out of reach', pg.evaluate("document.querySelector('#app').inert") is True)
        pg.locator('#sheet [data-close]').tap(); pg.wait_for_timeout(150)
        check('and it is back when the sheet closes, with the focus where it was', pg.evaluate("[document.querySelector('#app').inert, document.activeElement.hasAttribute('data-tutor')]") == [False, True], pg.evaluate("document.activeElement.outerHTML.slice(0, 120)"))
        shut(b, logs)

    if part == 'late':
        # ── things that finish late ──
        b, pg, logs = device(Store())
        pg.evaluate("() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const S = window.__loop.state(); S.sound = false; }")
        late = pg.evaluate("""async () => { const W = ms => new Promise(r => setTimeout(r, ms)), out = {}, L = () => window.__loop.L(), wide = () => document.querySelector('#foot .key.wide');
          const at = (id, f) => { window.__loop.start(id); const l = L(), i = l.steps.findIndex(f); l.queue = [i].concat(l.queue.filter(x => x !== i)); window.__loop.go('lesson'); };
          at('u1l2', s => s.t === 'learn' && s.code); wide().click(); window.__loop.start('j1l1'); const b0 = wide().textContent; await W(3000); out.learn = [L().done, wide().textContent === b0];
          at('u1l2', s => s.t === 'code'); document.querySelector('.ed-ta').value = L().steps[L().queue[0]].sol; document.querySelector('.ed-ta').dispatchEvent(new Event('input')); wide().click(); window.__loop.start('j1l1'); await W(1500);
          out.code = [L().done, Object.keys(L().rated).length, document.querySelector('#foot').className];
          at('u1l2', s => s.t === 'code'); const ta = document.querySelector('.ed-ta'); ta.value = 'print("no")'; ta.dispatchEvent(new Event('input')); const b = wide(); b.click(); b.click(); b.click(); await W(1500);
          out.twice = [document.querySelectorAll('#foot .hint').length, [...document.querySelectorAll('#foot button')].some(x => /Show answer|pieces/i.test(x.textContent))];
          return out; }""")
        check('an example that finishes after its lesson was left leaves the next lesson alone', late['learn'] == [0, True], late)
        check('so does a check', late['code'] == [0, 0, ''], late)
        check('pressing Check again while it is checking counts as one try', late['twice'][1] is False, late)
        left = pg.evaluate("""async () => { const W = ms => new Promise(r => setTimeout(r, ms)), S = window.__loop.state(), T = LOOP_LOGIC.dayNum(new Date()); S.course = 'python'; window.__loop.all().slice(0, 12).forEach(l => { S.done[l.id] = { n: 1, best: 90, d: T }; l.steps.forEach((s, i) => { if (s.t !== 'learn') S.mem[l.id + '.' + i] = [3, T]; }); });
          window.__loop.go('practice'); window.__loop.review(); window.__loop.go('home'); await W(4000); return window.__loop.view(); }""")
        check('a review that was still being put together doesn’t open over another screen', left == 'home', left)
        # ── Enter does what is under it ──
        pg.evaluate("() => { const l = window.__loop.all().find(l => l.course.lang === 'py' && l.steps.some(s => s.t === 'open')); window.__loop.start(l.id); const L = window.__loop.L(), k = L.steps.findIndex(s => s.t === 'open'); L.queue = [k].concat(L.queue.filter(x => x !== k)); window.__loop.go('lesson'); }"); pg.wait_for_timeout(250)
        pg.locator('.op-fold summary').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        check('Enter on a fold opens or closes it, and doesn’t press Check', pg.evaluate("[document.querySelector('.op-fold').open, document.querySelector('.op-next').textContent, document.querySelector('#toast').classList.contains('on')]") == [False, '', False], pg.evaluate("document.querySelector('#foot').innerText"))
        shut(b, logs)
        # ── a quest to step through a program is only set where there is one to step through ──
        seen = {}
        for c in ('sql', 'python'):
            b, pg, logs = new(p, 'light', 390, 800); pg.goto(URL); pg.wait_for_timeout(500)
            seen[c] = pg.evaluate("""c => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const S = window.__loop.state(), C = COURSES.find(x => x.id === c), R = Date; S.course = c; S.done[C.units[0].lessons[0].id] = { n: 1, best: 100 };
              const out = {}; for (let i = 0; i < 40; i++) { const t = R.now() + i * 864e5; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }; S.q = null; window.__loop.quests().ids.forEach(q => { out[q] = 1; }); } window.Date = R; return Object.keys(out).sort(); }""", c); shut(b, logs)
        check('stepping through a program is never a quest in SQL, and can be in Python', 'step' not in seen['sql'] and 'step' in seen['python'], seen)
    check('nothing in the console (%s)' % part, not logsall, logsall[:4])
print('%d pass, %d fail' % (ok, bad))
