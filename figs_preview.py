# Draws every lesson diagram on one page, in both themes, to look at:  python3 figs_preview.py [ids,comma,separated]
import sys
from playwright.sync_api import sync_playwright
css = open('style.css', encoding='utf8').read(); figs = open('figs.js', encoding='utf8').read()
want = sys.argv[1].split(',') if len(sys.argv) > 1 else None
with sync_playwright() as p:
    b = p.chromium.launch()
    for scheme in ('dark', 'light'):
        pg = b.new_context(viewport={'width': 390, 'height': 800}, color_scheme=scheme, device_scale_factor=1).new_page()
        pg.set_content('<!doctype html><html><head><style>@font-face{font-family:"Recursive";src:url("file:///home/claude/app/vendor/recursive.woff2") format("woff2-variations");font-weight:300 1000;}' + css + 'html,body{height:auto;overflow:visible}</style></head><body><div class="step" id="x" style="padding:10px 20px"></div><script>' + figs + '</script></body></html>')
        pg.wait_for_timeout(500)
        ids = pg.evaluate("""want => { const ids = Object.keys(LOOP_FIGS).filter(k => !want || want.indexOf(k) >= 0); document.querySelector('#x').innerHTML = ids.map(k => { const f = LOOP_FIGS[k]; return '<p style="font-size:12px;margin:14px 0 0">' + k + '</p><figure class="fig"><div role="img">' + f.svg + '</div><figcaption>' + f.cap + '</figcaption></figure>'; }).join(''); return ids; }""", want)
        pg.wait_for_timeout(300)
        over = pg.evaluate("""() => [...document.querySelectorAll('.fig')].map((f, i) => { const s = f.querySelector('svg'), sb = s.getBoundingClientRect(); const out = [...s.querySelectorAll('text, rect, circle')].filter(e => { const r = e.getBoundingClientRect(); return r.left < sb.left - 1 || r.right > sb.right + 1 || r.top < sb.top - 1 || r.bottom > sb.bottom + 1; }).map(e => (e.textContent || e.tagName).slice(0, 24)); return out.length ? f.previousElementSibling.textContent + ': ' + out.join(' | ') : null; }).filter(Boolean)""")
        h = pg.evaluate("document.documentElement.scrollHeight")
        n = 0
        for top in range(0, h, 1500):
            pg.screenshot(path=f'figs_{scheme}_{n}.png', clip={'x': 0, 'y': top, 'width': 390, 'height': min(1500, h - top)}, full_page=True); n += 1
        print(scheme, len(ids), 'figures,', n, 'images; outside their frame:', over or 'none')
    b.close()
