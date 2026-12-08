import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
out = sys.argv[1]; shots = []
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.state().sound = false; window.__loop.go('play'); }"); pg.wait_for_timeout(300)
    chips = pg.evaluate("[...document.querySelectorAll('#main .chip, #main [data-lang-pick], #main .page button')].map(b => b.textContent.trim()).slice(0, 30)")
    print('buttons:', chips)
    for name in ['Linux', 'Networking', 'Ethical hacking', 'PC hardware']:
        ok = pg.evaluate("n => { const b = [...document.querySelectorAll('#main button')].find(b => b.textContent.trim() === n); if (!b) return false; b.click(); return true; }", name)
        pg.wait_for_timeout(300)
        if not ok: print('no chip', name); continue
        pg.evaluate("() => { const r = [...document.querySelectorAll('#main .key')].find(b => /Run/.test(b.textContent)); if (r) r.click(); }"); pg.wait_for_timeout(500)
        f = '%s_%s.png' % (out[:-4], name.split()[0]); pg.screenshot(path=f); shots.append(f)
    pg.evaluate("window.__loop.go('home')"); pg.wait_for_timeout(200)
    pg.evaluate("() => { const b = [...document.querySelectorAll('#main button')].find(b => /courses/.test(b.textContent)); if (b) b.click(); }"); pg.wait_for_timeout(400)
    f = out[:-4] + '_courses.png'; pg.screenshot(path=f); shots.append(f)
    pg.evaluate("() => { const s = document.querySelector('#sheet .sheet, #sheet'); const sc = [...document.querySelectorAll('#sheet *')].find(e => e.scrollHeight > e.clientHeight + 40); if (sc) sc.scrollTop = sc.scrollHeight; }"); pg.wait_for_timeout(200)
    f = out[:-4] + '_courses2.png'; pg.screenshot(path=f); shots.append(f)
    print('console:', errs(logs)[:4] or 'clean')
    b.close()
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in shots]; h = max(i.height for i in ims); gap = 8
im = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width + gap
im.save(out); print(out, im.size)
