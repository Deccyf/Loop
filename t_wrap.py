# Checks that the editor's typing layer and coloured layer fold lines at the same places:  python3 t_wrap.py [chromium|webkit|firefox]
# Every model answer in every course is put into an editor at several phone widths; the two layers must come out the same height, row for row.
import sys
from playwright.sync_api import sync_playwright
from shot import URL
eng = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
JS = """async (w) => {
  // twenty editors at a time share one wait for the screen to be drawn: each is still measured after a frame, as a learner would see it
  const root = document.createElement('div'); document.body.appendChild(root); const out = { n: 0, bad: [], folded: 0 }, todo = [];
  for (const C of COURSES) for (const u of C.units) for (const l of u.lessons) for (const s of l.steps) {
    if (!/^(code|fix|open)$/.test(s.t) || !s.sol || C.lang === 'pc') continue;
    for (const code of [s.sol, s.starter || '']) if (code) todo.push([l.id, C.lang, code]);
  }
  for (let k = 0; k < todo.length; k += 20) {
    root.innerHTML = '';
    const set = todo.slice(k, k + 20).map(x => { const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px;visibility:hidden'; root.appendChild(host);
      window.__loop.Editor(host, { value: x[2], lang: x[1], min: 1, max: 99999, file: 'x' }); return [x, host]; });
    await new Promise(r => requestAnimationFrame(() => r()));
    for (const [x, host] of set) {
      const ta = host.querySelector('.ed-ta'), pre = host.querySelector('.ed-hl'), gut = host.querySelector('.ed-gut div');
      const rows = Math.round((pre.offsetHeight - 20) / 24), lines = x[2].split('\\n').length, gh = [...gut.children].reduce((a, i) => a + i.offsetHeight, 0);
      out.n++; if (rows > lines) out.folded++;
      if (ta.scrollHeight !== pre.offsetHeight || gh !== pre.offsetHeight - 20 || ta.clientHeight !== pre.offsetHeight) out.bad.push(x[0] + ' ' + x[1] + ' ta=' + ta.scrollHeight + '/' + ta.clientHeight + ' pre=' + pre.offsetHeight + ' gut=' + gh + ' lines=' + lines);
    }
  }
  root.remove(); return out;
}"""
with sync_playwright() as p:
    b = getattr(p, eng).launch()
    for w in (280, 300, 320, 350, 372, 420):
        pg = b.new_page(viewport={'width': 440, 'height': 800})
        pg.goto(URL); pg.wait_for_function("window.__loop && document.querySelector('#nav')"); pg.wait_for_timeout(400)
        r = pg.evaluate(JS, w)
        print(('PASS' if not r['bad'] else 'FAIL'), eng, 'editor', w, 'px wide:', r['n'], 'pieces of code,', r['folded'], 'with folded lines,', len(r['bad']), 'out of step', flush=True)
        for x in r['bad'][:6]: print('   ', x)
        pg.close()
    b.close()
