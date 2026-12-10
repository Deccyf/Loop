# Screenshots of chosen steps:  python3 look.py out.png lessonId:step[:run] ...   (step is 1-based; :run presses the footer button first)
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
out = sys.argv[1]; shots = []
with sync_playwright() as p:
    for scheme in (['light', 'dark'] if '--both' in sys.argv else ['dark']):
        b, pg, logs = new(p, scheme)
        pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
        pg.evaluate("window.__loop.state().sound = false")
        for n, a in enumerate([x for x in sys.argv[2:] if not x.startswith('--')]):
            parts = a.split(':'); lid = parts[0]; step = int(parts[1]) - 1
            pg.evaluate("""([id, i]) => { const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.start(id); const L = window.__loop.L(); L.queue = L.queue.filter(x => x >= i); window.__loop.go('lesson'); }""", [lid, step])
            pg.wait_for_timeout(250)
            if len(parts) > 2:
                if parts[2] == 'sol': pg.evaluate("""() => { const L = window.__loop.L(), s = L.steps[L.queue[0]], T = window.__loop.term(), ta = document.querySelector('.ed-ta'); if (T) { T.set(s.sol.replace(/\\s*$/, '\\n')); return; } ta.value = s.sol; ta.dispatchEvent(new Event('input', { bubbles: true })); const r = [...document.querySelectorAll('.key')].find(b => /Run/.test(b.textContent)); if (r) r.click(); }""")
                else: pg.evaluate("[...document.querySelectorAll('#foot .key.wide')].pop().click()")
                pg.wait_for_timeout(500)
            f = '%s_%s_%d.png' % (out[:-4], scheme, n); pg.screenshot(path=f, full_page=('--full' in sys.argv)); shots.append(f)
        b.close()
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in shots]; h = max(i.height for i in ims); gap = 8
im = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width + gap
im.save(out); print(out, im.size)
