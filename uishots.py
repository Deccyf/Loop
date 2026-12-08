# The main screens with some progress in place, for a visual review:  python3 uishots.py outprefix [light|dark] [width]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
from PIL import Image
pre = sys.argv[1]; scheme = sys.argv[2] if len(sys.argv) > 2 else 'dark'; W = int(sys.argv[3]) if len(sys.argv) > 3 else 390
def sheet(files, name):
    ims = [Image.open(f).convert('RGB') for f in files]; h = max(i.height for i in ims); gap = 8
    im = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
    for i in ims: im.paste(i, (x, 0)); x += i.width + gap
    im.save(name); print(name, im.size)
with sync_playwright() as p:
    b, pg, logs = new(p, scheme, w=W, h=780); pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    n = [0]
    def snap(full=False):
        f = '%s_%02d.png' % (pre, n[0]); n[0] += 1; pg.screenshot(path=f, full_page=full); return f
    first = [snap()]
    for i in range(2):
        pg.evaluate("() => { const b = [...document.querySelectorAll('#sheet .key')].find(x => /Next/.test(x.textContent)); if (b) b.click(); }"); pg.wait_for_timeout(250); first.append(snap())
    pg.evaluate("() => { const s = document.querySelector('#sheet .ob-body'); if (s) s.scrollTop = 9999; }")
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-begin]') || [...document.querySelectorAll('#sheet .key')].find(x => /Start|Begin|Done|Skip/.test(x.textContent)); if (b) b.click(); }"); pg.wait_for_timeout(300)
    pg.evaluate("""() => { const S = window.__loop.state(); S.sound = false; S.ob = 1; const all = window.__loop.all(); const t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
      const day = k => new Date((t - k) * 864e5).toISOString().slice(0, 10); [0, 1, 2, 3, 5, 6].forEach(k => S.days[day(k)] = 25 + k * 5);
      const take = (c, k) => all.filter(l => l.course.id === c).slice(0, k).forEach(l => S.done[l.id] = { n: 1, best: 90 });
      take('python', 30); take('sec', 17); take('linux', 5); take('git', 14); take('pc', 3); take('web', 2); if (window.__loop.settle) window.__loop.settle(); }""")
    homes = []
    for c in ['python', 'sec']:
        pg.evaluate("c => { window.__loop.state().course = c; window.__loop.go('home'); }", c); pg.wait_for_timeout(300); homes.append(snap())
        pg.evaluate("() => { const n = document.querySelector('.les.next'); if (n) n.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(150); homes.append(snap())
    pg.evaluate("() => { const b = [...document.querySelectorAll('#main button')].find(b => /courses/.test(b.textContent)); if (b) b.click(); }"); pg.wait_for_timeout(350); homes.append(snap())
    pg.evaluate("() => { const sc = [...document.querySelectorAll('#sheet *')].find(e => e.scrollHeight > e.clientHeight + 40); if (sc) sc.scrollTop = sc.scrollHeight; }"); pg.wait_for_timeout(150); homes.append(snap())
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-close]'); if (b) b.click(); }"); pg.wait_for_timeout(200)
    tabs = []
    for v in ['dash', 'practice', 'stats', 'play']:
        pg.evaluate("v => window.__loop.go(v)", v); pg.wait_for_timeout(350); tabs.append(snap())
        pg.evaluate("() => { const m = document.querySelector('#main'); m.scrollTop = m.clientHeight * 0.9; }"); pg.wait_for_timeout(150); tabs.append(snap())
    print('console:', errs(logs)[:4] or 'clean'); b.close()
sheet(first, pre + '_first.png'); sheet(homes, pre + '_homes.png'); sheet(tabs, pre + '_tabs.png')
