# Tests the first step of help on an ordinary task: the card to read again, and the written nudge on a build stage.   python3 t_back.py [shots-prefix]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
ok = 0; bad = 0
def check(name, cond, extra=''):
    global ok, bad
    if cond: ok += 1
    else: bad += 1; print('FAIL ' + name + (' :: ' + str(extra) if extra else ''))
OPEN = """([id, i]) => { const b = document.querySelector('#sheet [data-begin]'); if (b) b.click(); const s = document.querySelector('.ob-skip'); if (s) s.click(); window.__loop.start(id); const L = window.__loop.L(); L.queue = L.queue.filter(x => x >= i); window.__loop.go('lesson'); }"""
# (in a terminal course the task is a terminal: the command is typed on its line, and Check enters it before it judges)
TYPE = """(code) => { const ta = document.querySelector('.ed-ta, .term-ta'); ta.value = code; ta.dispatchEvent(new Event('input', { bubbles: true })); }"""
FOOT = "[...document.querySelectorAll('#foot .key.wide')].pop().click()"
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    pg.evaluate("window.__loop.state().sound = false")
    def miss(lid, step, code, wait=700):
        pg.evaluate(OPEN, [lid, step - 1]); pg.wait_for_timeout(250)
        pg.evaluate(TYPE, code); pg.evaluate(FOOT); pg.wait_for_timeout(wait)
        return pg.evaluate("document.querySelector('#foot .fb-t') ? document.querySelector('#foot .fb-t').innerText : ''")
    # 1. an ordinary Python task: the nudge names a card of the same lesson
    t = miss('u4l1', 7, 'print(1)')
    check('first miss names the card', 'A nudge: this uses what you met in ‘Start and stop’' in t and 'Read it again' in t, t)
    check('no hint yet', 'Hint:' not in t, t)
    if len(sys.argv) > 1: pg.screenshot(path=sys.argv[1] + '_1.png')
    pg.click('#foot [data-back]'); pg.wait_for_timeout(250)
    check('the sheet opens on that card', pg.evaluate("!document.querySelector('#sheet').hidden && document.querySelector('#sheet h3').textContent") == 'Start and stop')
    check('the card has its example', pg.evaluate("document.querySelectorAll('#sheet .code .cl').length") >= 2)
    check('the other cards are offered', pg.evaluate("[...document.querySelectorAll('#sheet [data-card]')].map(x => x.textContent)") == ['Do it again', 'Counting from zero'])
    check('the sheet is a labelled dialog', pg.evaluate("document.querySelector('#sheet .sheet').getAttribute('aria-label')") == 'Start and stop')
    if len(sys.argv) > 1: pg.screenshot(path=sys.argv[1] + '_2.png')
    pg.click('#sheet [data-card] >> nth=0'); pg.wait_for_timeout(200)
    check('another card can be read', pg.evaluate("document.querySelector('#sheet h3').textContent") == 'Do it again')
    check('and the first is offered back', 'Start and stop' in pg.evaluate("[...document.querySelectorAll('#sheet [data-card]')].map(x => x.textContent).join('|')"))
    pg.click('#sheet [data-close]'); pg.wait_for_timeout(200)
    check('closing returns to the task', pg.evaluate("document.querySelector('#sheet').hidden && !!document.querySelector('#foot .fb-t') && document.querySelector('.ed-ta').value") == 'print(1)')
    # second miss: the hint arrives unasked, and the card is still one tap away
    pg.evaluate(FOOT); pg.wait_for_timeout(200); pg.evaluate(FOOT); pg.wait_for_timeout(700)
    t = pg.evaluate("document.querySelector('#foot .fb-t').innerText")
    check('second miss gives the hint and keeps the card', 'Hint:' in t and 'Read ‘Start and stop’ again' in t and 'A nudge' not in t, t)
    # asking for the hint on a first miss keeps the card link
    t = miss('u5l1', 7, 'print(1)')
    check('a corrected choice is used', '‘Picking one out’' in t, t)
    pg.evaluate("[...document.querySelectorAll('#foot .key')].find(b => /Show a hint/.test(b.textContent)).click()"); pg.wait_for_timeout(150)
    t = pg.evaluate("document.querySelector('#foot .fb-t').innerText")
    check('hint on request', 'Hint:' in t and 'Read it again' in t, t)
    # 2. a long task keeps its own nudge and offers no card
    t = miss('u6lh', 4, 'print(1)')
    check('a bug hunt keeps its own nudge', 'A nudge:' in t and 'Read' not in t, t)
    # 3. a build stage has a written nudge, and no card
    t = miss('u7l3', 2, 'print(1)')
    check('a build stage has a written nudge', 'A nudge:' in t and 'this uses what you met' not in t and 'Read it again' not in t, t)
    # an ordinary task at an upper level has a sentence of its own, and the card as well
    t = miss('t5l2', 8, 'SELECT 1;', 1500)
    check('an upper-level task has a sentence and a card', 'A nudge:' in t and 'this uses what you met' not in t and 'Read ‘' in t, t)
    pg.click('#foot [data-back]'); pg.wait_for_timeout(200)
    check('and its card opens', pg.evaluate("!document.querySelector('#sheet').hidden && document.querySelector('#sheet h3').textContent.length > 2"))
    pg.click('#sheet [data-close]'); pg.wait_for_timeout(120)
    # 4. Excel: the card comes with its sheet, worked out
    t = miss('x3l3', 6, '=1')
    check('Excel names a card', 'A nudge: this uses what you met in' in t, t)
    pg.click('#foot [data-back]'); pg.wait_for_timeout(250)
    check('the Excel card shows its sheet', pg.evaluate("!!document.querySelector('#sheet .lb-xl table, #sheet .lb-xl .xl, #sheet .lb-xl > *')"))
    if len(sys.argv) > 1: pg.screenshot(path=sys.argv[1] + '_3.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    check('Escape closes the sheet', pg.evaluate("document.querySelector('#sheet').hidden"))
    # 5. other engines: the terminal, a parts list, a Worker, React
    for lid, step, code in [('lx3l1', 7, 'ls'), ('pc2l2', 8, 'cpu: am5-6'), ('g3l1', 6, 'git status'), ('s3l2', 7, 'SELECT 1;'), ('w4l2', 7, '<p>x</p>'), ('c2l1', 6, 'export default { async fetch() { return new Response("x"); } };'), ('r3l1', 6, 'export default function App() { return <p>x</p>; }'), ('nw2l3', 8, 'ls'), ('sc3l1', 7, 'ls'), ('t1l1', 6, 'SELECT 1;'), ('n3l1', 6, '// app/page.js\nexport default function Home() { return <p>x</p>; }')]:
        t = miss(lid, step, code, 1500)
        check(lid + ' names a card', 'A nudge: this uses what you met in ‘' in t, t[:200])
        pg.click('#foot [data-back]'); pg.wait_for_timeout(200)
        check(lid + ' opens it', pg.evaluate("!document.querySelector('#sheet').hidden && document.querySelector('#sheet h3').textContent.length > 2"))
        pg.click('#sheet [data-close]'); pg.wait_for_timeout(120)
    errs = [l for l in logs if 'error' in l.lower()]
    check('console clean', not errs, errs[:3])
    b.close()
print(('PASS' if not bad else 'FAILED') + ': ' + str(ok) + ' checks' + (', ' + str(bad) + ' failed' if bad else ''))
