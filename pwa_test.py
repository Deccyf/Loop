# The installable version, served the way GitHub Pages would serve it (from a sub-folder of a site).
import json, re, time, threading, functools, http.server
from playwright.sync_api import sync_playwright
import os, tempfile
# the app is served from a sub-folder, as on GitHub Pages: a fresh site folder with loop/ pointing at the built app
APP = os.environ.get('LOOP_APP') or ('/mnt/user-data/outputs/loop-app' if os.path.isdir('/mnt/user-data/outputs/loop-app') else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dist', 'loop-app'))
ROOT = tempfile.mkdtemp(prefix='loop-site-'); os.symlink(APP, ROOT + '/loop')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SITE = 'http://localhost:%d/loop/' % srv.server_address[1]
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m.encode('ascii', 'replace').decode(), flush=True)
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
def until(pg, js, secs=60):
    end = time.time() + secs
    while time.time() < end:
        if pg.evaluate(js): return True
        pg.wait_for_timeout(250)
    return False
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True, color_scheme='dark', accept_downloads=True)
    pg = ctx.new_page(); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)[:200]))
    ev = lambda js, a=None: pg.evaluate(js, a)
    pg.goto(SITE); pg.wait_for_timeout(800)
    ok(ev("window.__loop.pwa().on") is True, 'the installable build knows what it is')
    until(pg, "navigator.serviceWorker.controller !== null")
    c = ev("caches.keys().then(async ks => { const k = ks.find(x => x.indexOf('loop-') === 0); const c = await caches.open(k); return { keys: ks, n: (await c.keys()).length }; })")
    ok(len(c['keys']) == 1 and c['n'] >= 14, f"the phone's copy holds {c['n']} files")
    man = ev("fetch('manifest.webmanifest').then(r => r.json())")
    ok(man['display'] == 'standalone' and man['start_url'] == './' and len(man['icons']) == 4, 'the manifest asks for a full-screen app that starts at its own folder')
    sizes = ev("Promise.all(['icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'].map(u => new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth + 'x' + i.naturalHeight); i.onerror = () => res('missing'); i.src = u; })))")
    ok(sizes == ['192x192', '512x512', '180x180'], 'the icons load at the right sizes: ' + ', '.join(sizes))
    ok(ev("document.fonts.ready.then(() => document.fonts.check('16px Recursive'))"), 'the font comes from the app’s own folder')
    pg.locator('[data-begin]').first.tap(); pg.wait_for_timeout(200)
    # ── with no connection at all ──
    ctx.set_offline(True)
    pg.reload(); pg.wait_for_timeout(1500)
    ok(pg.locator('#nav [data-go]').count() == 4, 'with no connection, the app still opens')
    ev("window.__loop.state().sound = false")
    for lid, what in (('u1l1', 'Python'), ('s1l1', 'SQL'), ('t1l1', 'SQL Server'), ('r1l1', 'React'), ('n1l1', 'Next.js'), ('c1l1', 'Cloudflare'), ('x1l1', 'Excel'), ('g1l1', 'Git')):
        ev("id => window.__loop.start(id)", lid); pg.wait_for_timeout(250)
        ev("(() => { const L = window.__loop.L(); const i = L.queue.findIndex(q => L.steps[q].t === 'learn' && L.steps[q].code); L.queue = L.queue.slice(i); window.__loop.go('lesson'); })()"); pg.wait_for_timeout(250)
        pg.locator('#foot .key.wide').last.tap()
        good = until(pg, "(() => { const o = document.querySelector('.snip-out'); if (!o) return false; const f = o.querySelector('.pv-frame'); if (f) return !!(f.shadowRoot && f.shadowRoot.querySelector('.pv-page') && f.shadowRoot.querySelector('.pv-page').textContent.trim()); if (o.querySelector('td.new')) return true; const p = o.querySelector('pre'); return !!p && !!p.textContent.trim() && !/^(Run the example|Running)/.test(p.textContent.trim()); })()", 25)
        ok(good, f'offline: a {what} example runs')
    ctx.set_offline(False)
    # ── the phone's Back button ──
    back = lambda: (ev("history.back()"), pg.wait_for_timeout(350))
    ev("window.__loop.go('home')"); pg.wait_for_timeout(200); pg.locator('[data-more]').tap(); pg.wait_for_timeout(250)
    back(); ok(pg.locator('#sheet .sheet').count() == 0 and ev("window.__loop.view()") == 'home', 'Back closes an open sheet and stays in the app')
    pg.locator('[data-go="play"]').tap(); pg.wait_for_timeout(200); back(); ok(ev("window.__loop.view()") in ('home', 'dash'), 'Back from the Playground returns to the first screen: ' + ev("window.__loop.view()"))
    ev("window.__loop.start('u1l2')"); pg.wait_for_timeout(300); pg.locator('#main').tap(position={'x': 20, 'y': 20}); back()
    ok(ev("window.__loop.view()") != 'lesson' or pg.locator('#sheet .sheet').count() == 1, 'Back in a lesson does what the close button does (' + ('asks first' if pg.locator('#sheet .sheet').count() else 'leaves the lesson') + ')')
    if pg.locator('#sheet .sheet').count(): back(); ok(ev("window.__loop.view()") == 'lesson' and pg.locator('#sheet .sheet').count() == 0, 'and Back again dismisses the question, staying in the lesson'); ev("window.__loop.go('home')")
    land = ev("window.__loop.go(Object.keys(window.__loop.state().days).length ? 'dash' : 'home'); window.__loop.view()"); pg.locator('#main').tap(position={'x': 20, 'y': 20}); back()
    ok('Back again' in ev("document.querySelector('#toast').textContent") and ev("window.__loop.view()") == land, 'on the first screen, Back says a second press will leave')
    # ── installing ──
    ev("window.__loop.go('dash')"); pg.wait_for_timeout(200)
    ok('home screen' in pg.locator('.d-acts').inner_text(), 'the dashboard suggests adding Loop to the home screen')
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    ok('Install app' in pg.locator('#main').inner_text(), 'settings explains how to install from the browser menu')
    ev("(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); })()"); pg.wait_for_timeout(300)
    ok(pg.locator('[data-install]').count() == 1, 'when the phone offers to install, a button appears')
    pg.locator('[data-install]').tap(); pg.wait_for_timeout(300); ok(ev("window.__prompted === true"), 'and pressing it opens the phone’s install prompt')
    # ── backup and restore ──
    ev("() => { const S = window.__loop.state(); window.__loop.lessons().slice(0, 5).forEach(k => S.done[k] = { n: 1, best: 90 }); S.days['2026-11-12'] = 60; S.calm = true; S.proj = { u1l3: 'print(1)' }; window.__loop.go('stats'); }"); pg.wait_for_timeout(200)
    with pg.expect_download() as dl: pg.locator('[data-backup]').tap()
    path = dl.value.path(); data = json.load(open(path))
    ok(dl.value.suggested_filename.startswith('loop-progress-') and len(data['done']) == 5 and data['calm'] is True and 'u1l3' in data['proj'], 'Save a backup downloads a file holding the progress, settings and projects: ' + dl.value.suggested_filename)
    data['done'] = {k: {'n': 1, 'best': 100} for k in ev("window.__loop.lessons().slice(0, 9)")}; data['calm'] = False; json.dump(data, open(ROOT + '/restore.json', 'w'))
    pg.locator('[data-file]').set_input_files(ROOT + '/restore.json'); pg.wait_for_selector('#sheet [data-yes]', timeout=5000)
    ok('9 finished lessons' in pg.locator('#sheet').inner_text(), 'Restore says what the file holds before replacing anything')
    pg.locator('#sheet [data-yes]').tap(); pg.wait_for_timeout(400)
    ok(ev("Object.keys(window.__loop.state().done).length") == 9 and ev("window.__loop.view()") == 'dash' and ev("window.__loop.state().proj.u1l3") == 'print(1)', 'and restoring it brings the progress and projects back')
    open(ROOT + '/bad.json', 'w').write('{"hello": 1}'); ev("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    pg.locator('[data-file]').set_input_files(ROOT + '/bad.json'); pg.wait_for_timeout(500)
    ok(pg.locator('#sheet [data-yes]').count() == 0 and ev("Object.keys(window.__loop.state().done).length") == 9, 'a file that isn’t a backup is turned away')
    # ── what's switched off outside Claude ──
    ok('saved on this device' in pg.locator('#main').inner_text(), 'settings says progress is kept on the device')
    ev("window.__loop.start('u1l2')"); pg.wait_for_timeout(250); ev("(() => { const L = window.__loop.L(); const i = L.queue.findIndex(q => L.steps[q].t === 'code'); L.queue = L.queue.slice(i); window.__loop.go('lesson'); })()"); pg.wait_for_timeout(300)
    pg.locator('.ed-ta').fill('print(zzz)'); pg.locator('#foot .key.wide').last.tap(); pg.wait_for_selector('#foot.fb', timeout=9000); pg.wait_for_timeout(300)
    ok(pg.locator('[data-tutor]').count() == 0, 'the AI tutor button is hidden, since it only works inside Claude')
    print('console: ' + ('; '.join(logs)[:400].encode('ascii', 'replace').decode() or 'clean'))
    # ── as an installed app, and on an iPhone ──
    ev("(() => { const real = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : real(q); })()")
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    ok('is installed on this device' in pg.locator('#main').inner_text(), 'once installed, settings says so')
    ev("window.__loop.go('dash')"); pg.wait_for_timeout(200); ok('home screen' not in pg.locator('.d-acts').inner_text(), 'and the dashboard stops suggesting it')
    ctx.close()
    ctx = b.new_context(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True, user_agent=IPHONE); pg = ctx.new_page()
    pg.goto(SITE); pg.wait_for_timeout(900); pg.locator('[data-begin]').first.tap(); pg.evaluate("window.__loop.go('stats')"); pg.wait_for_timeout(200)
    t = pg.locator('#main').inner_text(); ok('Share button' in t and 'Add to Home Screen' in t, 'on an iPhone, settings gives Safari’s steps')
    ctx.close()
    # ── a newer release replaces the stored copy ──
    ctx = b.new_context(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True); pg = ctx.new_page()
    pg.goto(SITE); until(pg, "navigator.serviceWorker.controller !== null")
    v1 = pg.evaluate("caches.keys()"); keep = open(APP + '/sw.js').read()
    try:
        open(APP + '/sw.js', 'w').write(re.sub(r"loop-[0-9a-f]+", 'loop-next000001', keep, count=1))
        pg.reload(); pg.wait_for_timeout(600)
        got = until(pg, "caches.keys().then(k => k.length === 1 && k[0] === 'loop-next000001')")
        ok(got, f'a new release replaces the stored copy: {v1} -> ' + str(pg.evaluate("caches.keys()")))
        ok('new version' in pg.evaluate("document.querySelector('#toast').textContent"), 'and the app says a new version is ready')
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1200)
        ok(pg.locator('#nav [data-go]').count() == 4 or pg.locator('[data-begin]').count() > 0, 'and it still opens offline after the update')
    finally:
        open(APP + '/sw.js', 'w').write(keep)
    ctx.close(); b.close()
srv.shutdown()
