# Screenshots of an open project (blank, part done, finished) and a tick list.
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
out = sys.argv[1]; shots = []
PART = 'questions = [\n    {"q": "Capital of France?", "a": "Paris"},\n    {"q": "Legs on a spider?", "a": "8"},\n    {"q": "Colour of grass?", "a": "green"},\n]\nfor item in questions:\n    print(item["q"])\n'
with sync_playwright() as p:
    for scheme in ['dark', 'light']:
        b, pg, logs = new(p, scheme); pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
        go = lambda lid, i: (pg.evaluate("""([id, i]) => { const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); window.__loop.state().sound = false; window.__loop.start(id); const L = window.__loop.L(); L.queue = L.queue.filter(x => x >= i); window.__loop.go('lesson'); }""", [lid, i]), pg.wait_for_timeout(300))
        snap = lambda name, full=False: (pg.screenshot(path='%s_%s_%s.png' % (out[:-4], scheme, name), full_page=full), shots.append('%s_%s_%s.png' % (out[:-4], scheme, name)))
        go('u8lp', 1); snap('open0')
        pg.evaluate("code => { const ta = document.querySelector('.ed-ta'); ta.value = code; ta.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('#foot .key.wide')].pop().click(); }", PART); pg.wait_for_timeout(2500)
        pg.evaluate("document.querySelector('#main').scrollTop = 0"); snap('open1')
        if scheme == 'dark':
            pg.evaluate("document.querySelector('.op-next').scrollIntoView({block:'start'})"); snap('open2')
            go('u4lr', 1); snap('do0')
            pg.evaluate("document.querySelectorAll('.doit').forEach((b, i) => { if (i < 2) b.click(); })"); pg.wait_for_timeout(100); snap('do1')
        b.close()
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in shots]; h = max(i.height for i in ims); gap = 8
im = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (120, 120, 120)); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width + gap
im.save(out); print(out, im.size)
