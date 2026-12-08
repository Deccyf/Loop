# Draws diagrams in a grid, in the app's own styles, for looking over:  python3 figshots.py out-prefix [dark|light] [id-prefix-or-list]
import sys, json
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
out = sys.argv[1]; scheme = sys.argv[2] if len(sys.argv) > 2 else 'dark'; want = sys.argv[3].split(',') if len(sys.argv) > 3 else None
with sync_playwright() as p:
    b, pg, logs = new(p, scheme)
    pg.set_viewport_size({'width': 1140, 'height': 900})
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    n = pg.evaluate("""(want) => {
      const ids = Object.keys(LOOP_FIGS).filter(k => !want || want.some(w => k === w || k.indexOf(w) === 0));
      document.body.innerHTML = '<div id="gal" style="display:grid;grid-template-columns:repeat(3,360px);gap:14px;padding:14px;background:var(--bg);width:1140px"></div>';
      const g = document.getElementById('gal');
      ids.forEach(id => { const f = LOOP_FIGS[id]; g.insertAdjacentHTML('beforeend', '<div class="step" style="color:var(--text)"><div style="font:600 11px monospace;color:var(--muted)">' + id + '</div><figure class="fig"><div role="img">' + f.svg + '</div><figcaption>' + f.cap + '</figcaption></figure></div>'); });
      document.documentElement.style.overflow = 'auto'; document.body.style.overflow = 'auto'; document.body.style.height = 'auto';
      return [ids.length, g.scrollHeight];
    }""", want)
    pg.wait_for_timeout(400)
    h = n[1]; k = 0; y = 0
    while y < h:
        pg.screenshot(path='%s_%d.png' % (out, k), clip={'x': 0, 'y': y, 'width': 1140, 'height': min(880, h - y)}, full_page=True); y += 880; k += 1
    print(n[0], 'figures,', k, 'images')
    b.close()
