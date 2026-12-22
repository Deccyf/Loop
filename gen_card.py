# Makes the picture shown for Loop in the Claude gallery and in link previews, from the app's own screens:   python3 gen_card.py   (after a build)
# Writes docs/gallery-card.png (2400 by 1260) and icons/share.jpg (1200 by 630). The gallery's thumb.jpg, published beside loop.html, is a copy of share.jpg.
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
from shot import QUIET
HERE = os.path.dirname(os.path.abspath(__file__)); URL = os.environ.get('LOOP_URL') or 'file://' + HERE + '/test.html'
SEED = """() => { const s = document.querySelector('.ob-skip'); if (s) s.click(); const S = window.__loop.state(), T = LOOP_LOGIC.dayNum(new Date()), k = n => { const x = new Date(); x.setDate(x.getDate() - n); return LOOP_LOGIC.dkey(x); };
  S.sound = false; S.course = 'python';
  const give = (c, n) => COURSES.find(x => x.id === c).lessons.slice(0, n).forEach((l, i) => { S.done[l.id] = { n: 1, best: 90, d: T - 20 }; l.steps.forEach((q, j) => { if (q.t !== 'learn') S.mem[l.id + '.' + j] = [3, T + (i + j) % 9]; }); });
  give('python', 17); give('linux', 6); [35, 20, 45, 30, 25, 60, 40, 15, 35, 20, 55, 30].forEach((v, i) => { S.days[k(i + 1)] = v; }); S.days[k(0)] = 15; window.__loop.go('dash'); }"""
TASK = """() => { const l = window.__loop.all().find(l => l.course.id === 'linux' && l.steps.some(s => s.t === 'code' && s.sol && s.sol.split('\\n').length > 2)); window.__loop.start(l.id);
  const L = window.__loop.L(), i = L.steps.findIndex(s => s.t === 'code' && s.sol && s.sol.split('\\n').length > 2); L.queue = [i].concat(L.queue.filter(x => x !== i)); L.done = 3; window.__loop.go('lesson'); }"""
CARD = """<div class="gc"><div class="gc-t"><div class="gc-n">loop<i></i></div><h1>Learn to code, a few minutes a day.</h1><p><b>22 courses</b>, from Python and the web to Linux, networks, PCs and electronics. Real code, run right on your phone.</p>
  <div class="gc-b">%s<span>Blink will keep you company.</span></div></div><div class="gc-p a"><img src="%s"></div><div class="gc-p b"><img src="%s"></div></div>"""
CSS = """body > *:not(.gc) { display: none !important; } html, body { margin: 0; overflow: hidden; }
.gc { position: fixed; inset: 0; z-index: 99; display: block; overflow: hidden; color: #F5F6FF; background: radial-gradient(60% 90% at 84% 12%, rgba(255, 200, 61, .2), transparent 62%), linear-gradient(150deg, #262E68 0%, #161B46 48%, #0D1130 100%); }
.gc-t { position: absolute; left: 72px; top: 74px; width: 530px; }
.gc-n { display: flex; align-items: flex-end; gap: 9px; font-size: 128px; line-height: .86; font-weight: 900; letter-spacing: -.055em; --casl: 1; } .gc-n i { width: 42px; height: 82px; margin-bottom: 7px; border-radius: 9px; background: linear-gradient(180deg, #FFE08A, #FFC83D 62%); }
.gc h1 { margin: 44px 0 0; font-size: 41px; line-height: 1.12; font-weight: 850; letter-spacing: -.028em; } .gc p { margin: 22px 0 0; font-size: 23.5px; line-height: 1.38; color: #BCC2EC; } .gc p b { color: #FFC83D; font-weight: 800; }
.gc-b { display: flex; align-items: center; gap: 18px; margin-top: 34px; font-size: 21px; color: #BCC2EC; } .gc-b .blink { zoom: 1.35; }
.gc-p { position: absolute; width: 300px; border: 8px solid #323A78; border-radius: 44px; overflow: hidden; background: #0B0E26; box-shadow: 0 30px 70px -14px rgba(0, 0, 0, .65), inset 0 0 0 1px rgba(255, 255, 255, .1); } .gc-p img { display: block; width: 100%; }
.gc-p.a { left: 622px; top: 52px; transform: rotate(-4deg); } .gc-p.b { left: 862px; top: 96px; transform: rotate(4deg); }"""
def uri(png): im = Image.open(io.BytesIO(png)).convert('RGB'); o = io.BytesIO(); im.save(o, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(o.getvalue()).decode()
with sync_playwright() as p:
    b = p.chromium.launch(); shots = []; face = ''
    for scheme in ('light', 'dark'):
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True, color_scheme=scheme); c.add_init_script("try { sessionStorage.setItem('loop.hi', 'never'); } catch (e) {}")
        # the clock says ten in the morning, whenever this is run
        c.add_init_script("(() => { const R = Date, d = new R(); d.setHours(10, 0, 0, 0); const off = d - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; })()")
        pg = c.new_page(); pg.goto(URL); pg.wait_for_timeout(1200); pg.evaluate(SEED); pg.add_style_tag(content=QUIET); pg.wait_for_timeout(400)
        if scheme == 'light':
            shots.append(uri(pg.screenshot())); pg.evaluate("window.__loop.hello()"); pg.wait_for_timeout(200); face = pg.evaluate("document.querySelector('.hello .blink').outerHTML")
        else:
            pg.evaluate(TASK); pg.wait_for_timeout(300); sol = pg.evaluate("(() => { const L = window.__loop.L(); return L.steps[L.queue[0]].sol.split('\\n'); })()")
            have = pg.evaluate("window.__loop.term().lines.length")
            for line in (['ls'] + sol[have:-1])[:4]: pg.locator('.term-ta').fill(line); pg.locator('.term-ta').press('Enter'); pg.wait_for_timeout(250)
            pg.locator('.term-ta').fill(sol[-1][:14]); pg.wait_for_timeout(200); shots.append(uri(pg.screenshot()))
        c.close()
    c = b.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=2, color_scheme='dark'); pg = c.new_page(); pg.goto(URL); pg.wait_for_timeout(900)
    pg.evaluate("([h, s]) => { document.body.insertAdjacentHTML('beforeend', h); const e = document.createElement('style'); e.textContent = s; document.head.appendChild(e); }", [CARD % (face, shots[0], shots[1]), CSS + QUIET]); pg.wait_for_timeout(700)
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); b.close()
im.save(HERE + '/docs/gallery-card.png', optimize=True); im.resize((1200, 630), Image.LANCZOS).save(HERE + '/icons/share.jpg', quality=88, optimize=True)
print('docs/gallery-card.png', im.size, os.path.getsize(HERE + '/docs/gallery-card.png') // 1024, 'KB; icons/share.jpg', os.path.getsize(HERE + '/icons/share.jpg') // 1024, 'KB')
