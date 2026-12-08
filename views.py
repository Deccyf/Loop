# Screenshots of the main screens for chosen courses:  python3 views.py out.png course [course ...]   (views: home, dash, play, practice)
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET, errs
out = sys.argv[1]; shots = []
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    pg.screenshot(path=out[:-4] + '_first.png', full_page=True); shots.append(out[:-4] + '_first.png')
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.state().sound = false; }")
    for c in sys.argv[2:]:
        for v in ['home', 'play']:
            pg.evaluate("([c, v]) => { window.__loop.state().course = c; window.__loop.go(v); }", [c, v]); pg.wait_for_timeout(350)
            f = '%s_%s_%s.png' % (out[:-4], c, v); pg.screenshot(path=f); shots.append(f)
    print('console:', errs(logs)[:4] or 'clean')
    b.close()
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in shots]; h = min(max(i.height for i in ims), 1700); gap = 8
im = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width + gap
im.save(out); print(out, im.size)
