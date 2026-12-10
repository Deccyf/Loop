# The terminal that the terminal courses' tasks and Playground use, driven as a learner would drive it:  python3 t_term.py
# (walk.py is the wider check: it plays every lesson of those courses through the terminal, right and wrong.)
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, QUIET
n = [0, 0]
def ok(c, m):
    n[0 if c else 1] += 1; print(('PASS ' if c else 'FAIL ') + m, flush=True)
with sync_playwright() as p:
    b, pg, logs = new(p, 'dark')
    pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    ev = lambda js, a=None: pg.evaluate(js, a)
    ev("window.__loop.state().sound = false")
    if pg.query_selector('.ob-skip'): pg.click('.ob-skip'); pg.wait_for_timeout(400)
    # a lesson, opened at its step n (counted from 1), with the steps after it still to come
    def task(lid, step):
        ev("([id, i]) => { window.__loop.go('home'); window.__loop.start(id); const L = window.__loop.L(), k = L.steps.indexOf(L.lesson.steps[i]); L.queue = L.queue.slice(L.queue.indexOf(k)); window.__loop.go('lesson'); }", [lid, step - 1]); pg.wait_for_timeout(350)
    def typ(text): pg.locator('.term-ta').click(); pg.keyboard.type(text)
    def enter(text=''):
        typ(text); pg.keyboard.press('Enter'); pg.wait_for_timeout(160)
    prompt = lambda: ev("document.querySelector('.term-pt').textContent")
    screen = lambda: ev("document.querySelector('.term-back').innerText")
    typed = lambda: ev("document.querySelector('.term-ta').value")
    lines = lambda: ev("window.__loop.term().lines")
    foot = lambda: ev("document.querySelector('#foot').className + ' | ' + document.querySelector('#foot').textContent")
    misses = lambda: ev("Object.keys(window.__loop.L().miss).length")
    press = lambda label: ev("t => [...document.querySelectorAll('#foot .key')].find(b => b.textContent.trim().indexOf(t) === 0).click()", label)

    # 1. a task in a terminal course is a terminal
    task('lx1l2', 7)
    ok(ev("!!document.querySelector('.step .term') && !document.querySelector('.step .ed-ta')"), 'a Linux task opens as a terminal, with no editor')
    ok(prompt() == '~$ ', 'the line to type on starts with the machine’s own prompt: ' + repr(prompt()))
    a = ev("(() => { const t = document.querySelector('.term-ta'), l = document.getElementById(t.getAttribute('aria-labelledby')); return { hint: t.getAttribute('enterkeyhint'), cap: t.getAttribute('autocapitalize'), cor: t.getAttribute('autocorrect'), spell: t.getAttribute('spellcheck'), name: l ? l.textContent : '' }; })()")
    ok(a['hint'] == 'go' and a['cap'] == 'off' and a['cor'] == 'off' and a['spell'] == 'false', 'the keyboard’s Enter key is set to run the command, with capitals, correction and spell checking off: ' + str(a))
    ok('Command line' in a['name'] and '~$' in a['name'], 'the line has a label for screen readers, with the prompt in it: ' + repr(a['name']))
    ok(ev("(() => { const b = document.querySelector('.term-back'); return b.getAttribute('role') === 'log' && b.getAttribute('aria-live') === 'polite' && !!b.getAttribute('aria-label') && b.tabIndex === 0; })()"), 'the scrollback is a polite live region with a name, and can be reached to scroll it')
    ok(ev("document.querySelector('.term-line').classList.contains('idle') && getComputedStyle(document.querySelector('.term-cur')).animationName === 'term-blink'"), 'a cursor blinks after the prompt while nothing is being typed')

    # 2. Enter runs one command, and shows what it did straight away
    enter('pwd')
    ok('~$ pwd\n/home/sam' in screen() and typed() == '' and prompt() == '~$ ', 'Enter runs the one command and shows its output, then a fresh prompt')
    first = ev("(() => { const o = document.querySelector('.term-out'); o.firstChild.__kept = true; return o.childNodes.length; })()")
    enter('lss')
    ok('lss: command not found' in screen() and ev("!!document.querySelector('.term-x .con-tip')"), 'a command that fails shows what the machine says, and a tip under it')
    ok(ev("document.querySelector('.term-out').firstChild.__kept === true") and ev("document.querySelector('.term-out').childNodes.length") > first, 'new output is added to what is on the screen, which stays as it was (so a screen reader hears only what is new)')
    ok(misses() == 0 and foot().strip() == '| Check', 'a mistyped command is not a miss, and nothing is marked: ' + foot())
    # 3. the prompt follows the machine
    enter('cd projects')
    ok(prompt() == '~/projects$ ', 'after cd the prompt shows the new folder: ' + repr(prompt()))
    ok(ev("!document.querySelector('.term-x .con-tip')"), 'the tip goes when the next command is entered')
    # 4. Check, before the task is right, says why and is a miss
    press('Check'); pg.wait_for_timeout(500)
    ok('fb bad' in foot() and misses() == 1, 'Check pressed before the task is right gives the feedback, and counts as a miss: ' + foot()[:90])
    press('Try again'); pg.wait_for_timeout(120)
    ok(foot().strip() == '| Check', 'Try again brings Check back')
    # 5. the task completes by itself the moment the checker passes
    enter('cd site'); ok('fb' not in foot(), 'half way there, nothing is said')
    enter('ls'); pg.wait_for_timeout(400)
    ok('fb ok' in foot() and 'Continue' in foot(), 'the task completes by itself when the last command makes it right: ' + foot()[:60])
    ok(ev("document.querySelector('.term').classList.contains('done') && document.querySelector('.term-ta').readOnly"), 'and the terminal stops taking commands')
    ok('Another way' in foot(), 'Another way is offered, as after a passed Check')
    ok(ev("window.__loop.L().carry") == 'pwd\nlss\ncd projects\ncd site\nls\n', 'what is kept is the session, as a script: ' + repr(ev("window.__loop.L().carry")))
    # the same, with nothing wrong on the way: no miss, and the run of right answers goes up
    task('lx1l1', 7); enter('whoami'); typ('ls -a')
    ok(typed() == 'ls -a' and 'fb' not in foot(), 'a command typed and not entered has not run')
    press('Check'); pg.wait_for_timeout(500)
    ok('fb ok' in foot() and misses() == 0 and ev("window.__loop.L().combo") == 1 and lines() == ['whoami', 'ls -a'], 'Check enters a command that was typed and not entered, then judges: ' + foot()[:40])

    # 6. a build: each stage opens with the machine as the stage before left it
    task('lx2l3', 2)
    ok(prompt() == '~/inbox$ ', 'a task whose scene starts in a folder shows it in the prompt: ' + repr(prompt()))
    enter('mkdir invoices photos'); pg.wait_for_timeout(400)
    ok('fb ok' in foot(), 'stage 1 completes by itself'); press('Continue'); pg.wait_for_timeout(400)
    ok(lines() == ['mkdir invoices photos'] and 'mkdir invoices photos' in ev("document.querySelector('.term-old').innerText"), 'stage 2 opens with stage 1’s command already run, shown apart from what comes next')
    enter('ls')
    ok('invoices/' in screen() and 'photos/' in screen(), 'and the machine is as stage 1 left it: ' + repr(screen()[-90:]))
    # 7. Start again, and recalling a command
    enter('touch oops.txt'); enter('ls')
    ok('oops.txt' in screen(), 'a slip changes the machine')
    pg.locator('.term [data-again]').click(); pg.wait_for_timeout(200)
    ok(lines() == ['mkdir invoices photos'] and 'oops' not in screen() and prompt() == '~/inbox$ ', 'Start again puts the machine back as the task found it, with the carried command still run')
    enter('ls'); ok('oops.txt' not in screen(), 'and the slip is gone from the machine')
    pg.locator('.term-ta').click()
    ev("document.querySelector('.term .keys [data-h=\"-1\"]').click()"); r1 = typed()
    pg.keyboard.press('ArrowUp'); r2 = typed(); pg.keyboard.press('ArrowUp'); r3 = typed(); pg.keyboard.press('ArrowDown'); r4 = typed()
    ok(r1 == 'ls' and r2 == 'touch oops.txt' and r3 == 'ls' and r4 == 'touch oops.txt', 'the recall key, and the up and down arrows, bring back earlier commands (even ones from before Start again): ' + str([r1, r2, r3, r4]))
    ev("document.querySelector('.term .keys [data-h=\"1\"]').click(); document.querySelector('.term .keys [data-h=\"1\"]').click(); document.querySelector('.term .keys [data-h=\"1\"]').click()")
    ok(typed() == '', 'and coming back down ends on the empty line')
    enter('mv invoice-*.txt invoices/'); enter('mv *.jpg photos/'); pg.wait_for_timeout(400)
    ok('fb ok' in foot(), 'stage 2 completes by itself'); press('Continue'); pg.wait_for_timeout(400)
    f = ev("(() => { const d = document.querySelector('.term-fold'); return d ? { open: d.open, sum: d.querySelector('summary').textContent, n: document.querySelector('.term-out.old').textContent.split('\\n').length } : null; })()")
    ok(f and f['open'] is False and 'Already run' in f['sum'] and 'the stage before' in f['sum'] and f['n'] > 6, 'a long carried session is folded away, under a heading that says what it is: ' + str(f))
    ok(prompt() == '~/inbox$ ' and typed() == '', 'and the prompt is ready under it')

    # 8. the Playground is the same terminal, with nothing checked
    ev("window.__loop.state().pgLang = 'sh'; window.__loop.go('play')"); pg.wait_for_timeout(400)
    ok(ev("!!document.querySelector('.play .term') && !document.querySelector('.play .ed-ta') && !document.querySelector('#foot .key')"), 'the Linux Playground is a terminal, with no Check')
    ok('/home/sam' in screen() and 'Buy milk' in screen(), 'it opens with what was there already run')
    enter('echo hi'); pg.wait_for_timeout(700)
    ok(screen().rstrip().endswith('~$ echo hi\nhi') and ev("window.__loop.state().pg.sh").endswith('echo hi\n'), 'a command runs, and the session is what is saved')
    pg.locator('.term [data-again]').click(); pg.wait_for_timeout(150)
    ok(lines() == [] and ev("window.__loop.state().pg.sh") == '' and 'Type a command' in screen(), 'Start again gives a fresh machine')
    # a here-document: the prompt shows what the command is waiting on
    enter('cat > list.txt << EOF')
    ok(prompt() == '> ' and ev("!document.querySelector('.term .keys [data-cc]').hidden"), 'a here-document waits for its lines, at a > prompt')
    enter('tea'); enter(''); enter('jam')
    ok(lines()[-3:] == ['tea', '', 'jam'] and prompt() == '> ', 'each line goes in, an empty one too')
    enter('EOF'); ok(prompt() == '~$ ', 'the end word finishes it, and the prompt comes back')
    enter('cat list.txt'); ok(screen().rstrip().endswith('~$ cat list.txt\ntea\n\njam'), 'and the file holds the lines: ' + repr(screen()[-40:]))
    enter('for f in *; do'); enter('echo $f')
    ok(prompt() == '> ' and '> echo $f' in screen(), 'a loop waits for its done in the same way')
    ev("document.querySelector('.term .keys [data-cc]').click()"); pg.wait_for_timeout(150)
    ok(prompt() == '~$ ' and lines()[-1] == 'cat list.txt' and 'for f in' not in screen(), 'the ^C key gives the unfinished command up')
    # finishing a word, as Tab does
    typ('cat li'); pg.wait_for_timeout(150)
    sg = ev("[...document.querySelectorAll('.term .keys .sg, #dock .keys .sg')].map(b => b.dataset.c)")
    pg.keyboard.press('Tab'); pg.wait_for_timeout(80)
    ok('list.txt' in sg and typed() == 'cat list.txt', 'names on the screen are offered to finish a word, and Tab takes the first: ' + str(sg))
    pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    # pasting: off in a task, as before, and allowed in the Playground, where several lines run one after another
    pe = ev("(() => { const t = document.querySelector('.term-ta'), e = new Event('paste', { bubbles: true, cancelable: true }); t.dispatchEvent(e); return e.defaultPrevented; })()")
    ev("(() => { const t = document.querySelector('.term-ta'); t.value = 'echo one\\necho two\\necho thr'; t.dispatchEvent(new Event('input', { bubbles: true })); })()"); pg.wait_for_timeout(150)
    ok(pe is False and lines()[-2:] == ['echo one', 'echo two'] and typed() == 'echo thr', 'in the Playground, lines pasted in run one after another, and the last waits for Enter')
    ev("(() => { const t = document.querySelector('.term-ta'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); })()")
    # a phone's keyboard: Enter may arrive as a line break on its way in, not as a key
    typ('echo soft'); r = ev("(() => { const t = document.querySelector('.term-ta'), e = new InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }); t.dispatchEvent(e); return e.defaultPrevented; })()"); pg.wait_for_timeout(120)
    ok(r and lines()[-1] == 'echo soft' and typed() == '', 'a line break from an on-screen keyboard runs the command too')
    # ideas still load
    pg.locator('[data-ideas]').click(); pg.wait_for_timeout(250); pg.locator('#sheet [data-idea]').first.click(); pg.wait_for_timeout(400)
    ok(lines() == ['pwd', 'ls -l', 'ls -a', 'cat notes.txt', 'cat /etc/os-release'] and 'PRETTY_NAME' in screen(), 'an idea loads into the terminal with its commands run')
    ev("window.__loop.go('home'); window.__loop.go('play')"); pg.wait_for_timeout(400)
    ok('PRETTY_NAME' in screen() and lines()[0] == 'pwd', 'the Playground’s session is there when you come back')

    # 9. a router: the prompt follows the mode, and a password question isn't shown as it is typed
    ev("window.__loop.state().pgLang = 'rs'; window.__loop.go('play')"); pg.wait_for_timeout(400)
    pg.locator('.term [data-again]').click(); pg.wait_for_timeout(150)
    ok(prompt() == 'Router>' and ev("document.querySelector('.tsw [aria-pressed=\"true\"]').textContent") == 'Console', 'the router’s console starts at its > prompt: ' + repr(prompt()))
    enter('enable'); p1 = prompt(); enter('configure terminal'); p2 = prompt(); enter('interface g0/0'); p3 = prompt()
    ok([p1, p2, p3] == ['Router#', 'Router(config)#', 'Router(config-if)#'], 'the prompt follows the mode: ' + str([p1, p2, p3]))
    enter('exit'); enter('enable secret Teal4Door'); enter('end'); enter('disable'); enter('enable')
    hid = ev("document.querySelector('.term-line').classList.contains('hide')")
    ok(prompt() == 'Password: ' and hid and 'Your answer' in ev("document.querySelector('.term-pr').textContent"), 'a password question becomes the prompt, and what is typed after it is hidden')
    enter('Teal4Door')
    ok(prompt() == 'Router#' and screen().rstrip().endswith('Router>enable\nPassword:'), 'the right password is taken, and never appears on the screen: ' + repr(screen()[-30:]))
    pg.locator('.term-ta').click(); pg.keyboard.press('ArrowUp')
    ok(typed() == 'enable', 'nor is it kept among the commands to recall: ' + repr(typed()))
    ev("(() => { const t = document.querySelector('.term-ta'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); })()")
    enter('configure terminal'); enter('hostname R1'); enter('ip domain-name office.example'); enter('crypto key generate rsa')
    ok(prompt() == 'How many bits in the modulus [512]: ', 'a command’s question becomes the prompt: ' + repr(prompt()))
    enter(''); ok(prompt() == 'R1(config)#' and 'The key modulus size is 512 bits' in screen(), 'and Enter on its own answers it, where the machine takes that: ' + repr(prompt()))
    # a router task, judged on the mode it finishes in
    task('rs1l2', 9); enter('enable'); enter('configure terminal'); enter('hostname Hub1'); pg.wait_for_timeout(300)
    ok(prompt() == 'Hub1(config)#' and 'fb' not in foot(), 'the new name is in the prompt at once, and the task waits for the mode it asked for')
    enter('end'); pg.wait_for_timeout(400)
    ok('fb ok' in foot(), 'a router task completes by itself: ' + foot()[:40])
    # 10. Windows
    task('it1l2', 9)
    ok(prompt() == 'C:\\Users\\Sam>', 'Command Prompt shows its folder: ' + repr(prompt()))
    enter('cd Documents\\Invoices'); ok(prompt() == 'C:\\Users\\Sam\\Documents\\Invoices>', 'and follows cd: ' + repr(prompt()))
    enter('dir'); pg.wait_for_timeout(400)
    ok('fb ok' in foot() and 'Directory of C:\\Users\\Sam\\Documents\\Invoices' in screen(), 'a Windows task completes by itself')

    # 11. the script view: the same content, a switch away, and remembered
    task('lx1l1', 7); enter('whoami')
    pg.locator('.term .tsw [data-view="script"]').click(); pg.wait_for_timeout(300)
    ok(ev("!document.querySelector('.term') && document.querySelector('.ed-ta').value") == 'whoami\n' and ev("window.__loop.state().script") is True, 'the switch shows the script view, with what was entered as the script')
    ok(ev("document.querySelector('.ed .tsw [aria-pressed=\"true\"]').textContent") == 'Script' and ev("!!document.querySelector('.ed [data-run]') && !!document.querySelector('.con')"), 'it has the editor, Run and the console, as before, and the same switch')
    pg.locator('.ed-ta').click(); pg.keyboard.press('Control+End'); pg.keyboard.type('ls -a')
    pg.locator('.ed .tsw [data-view="term"]').click(); pg.wait_for_timeout(300)
    ok(lines() == ['whoami'] and typed() == 'ls -a' and ev("window.__loop.state().script") is False, 'switching back runs the script’s lines in the terminal, and a line with no line break after it waits at the prompt')
    pg.keyboard.press('Enter') if ev("document.activeElement === document.querySelector('.term-ta')") else enter(''); pg.wait_for_timeout(100)
    if lines() != ['whoami', 'ls -a']: pg.locator('.term-ta').click(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    pg.wait_for_timeout(300); ok('fb ok' in foot(), 'and entering it completes the task')
    task('lx1l2', 7); pg.locator('.term .tsw [data-view="script"]').click(); pg.wait_for_timeout(400)
    pg.reload(); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
    ev("window.__loop.state().sound = false"); task('lx1l1', 7)
    ok(ev("window.__loop.state().script") is True and ev("!!document.querySelector('.step .ed-ta') && !document.querySelector('.step .term')"), 'the choice is remembered after a reload')
    ev("(() => { const t = document.querySelector('.ed-ta'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, 'whoami\\nls -a\\n'); t.dispatchEvent(new Event('input', { bubbles: true })); })()")
    press('Check'); pg.wait_for_timeout(600)
    ok('fb ok' in foot(), 'in the script view a task is written, run and checked as it always was')
    ev("window.__loop.go('stats')"); pg.wait_for_timeout(300)
    ok(ev("document.querySelector('[data-termset]').textContent") == 'Off', 'the settings show the terminal as off')
    ev("document.querySelector('[data-termset]').click()"); pg.wait_for_timeout(300)
    ok(ev("document.querySelector('[data-termset]').textContent") == 'On' and ev("window.__loop.state().script") is False, 'and it can be switched back on there')

    # 12. tasks that are a script to edit keep the editor
    task('lx5l2', 9)
    ok(ev("!!document.querySelector('.step .ed-ta') && !document.querySelector('.step .term') && !document.querySelector('.step .tsw')"), 'a fix task keeps the editor, with no switch')
    task('lx8l3', 2); e1 = ev("!!document.querySelector('.step .ed-ta') && !document.querySelector('.step .tsw')")
    task('lx8l3', 3); e2 = ev("!!document.querySelector('.step .ed-ta') && !document.querySelector('.step .tsw')")
    ok(e1 and e2, 'a build whose script is changed from stage to stage is written in the editor from its first stage')
    task('lx5l1', 8)
    ok(ev("!!document.querySelector('.step .term')"), 'a task that writes a new file with a here-document is a terminal task')
    # pasting stays off in a task, with the same message
    pe = ev("(() => { const t = document.querySelector('.term-ta'), e = new Event('paste', { bubbles: true, cancelable: true }); t.dispatchEvent(e); const d = new Event('drop', { bubbles: true, cancelable: true }); t.dispatchEvent(d); return e.defaultPrevented && d.defaultPrevented; })()")
    ok(pe and 'Type it in yourself' in ev("document.querySelector('#toast').textContent"), 'pasting into a task’s terminal is refused, with the same message as before')
    # help still works
    ok(ev("!!document.querySelector('[data-thelp]')"), 'Help with the commands is still there')
    for k in range(2):
        enter('echo zzz'); press('Check'); pg.wait_for_timeout(450)
        if k == 0: press('Try again'); pg.wait_for_timeout(100)
    labels = ev("[...document.querySelectorAll('#foot button')].map(b => b.textContent.trim())")
    ok('Show the commands' in labels and 'Start again' in ev("document.querySelector('#foot .fb-t').textContent"), 'after two misses the commands are offered to read, and Start again is pointed out: ' + ' | '.join(labels))
    ev("[...document.querySelectorAll('#foot button')].find(b => b.textContent.trim() === 'Show the commands').click()"); pg.wait_for_timeout(200)
    ok(ev("!!document.querySelector('#sheet .th-cmds')") and lines()[-1] == 'echo zzz', 'Show the commands opens them to read, and leaves the terminal as it was')
    ev("document.querySelector('#sheet [data-close]').click()"); pg.wait_for_timeout(150)

    # 13. an open project: the list fills in as the commands go in
    task('lx4lp', 2)
    ok(ev("!!document.querySelector('.step .term')") and 'Check my project' in foot(), 'an open project in a terminal course is a terminal, with its Check')
    enter('mkdir backup'); enter('cp documents/* backup/'); pg.wait_for_timeout(500)
    d1 = ev("document.querySelectorAll('.oplist li.ok').length")
    ok(d1 >= 1 and 'fb' not in foot(), 'ticks appear as the commands are entered: %d so far' % d1)
    for c in ('sha256sum backup/* > backup/manifest.txt', 'chmod 444 backup/*', 'echo "Backed up documents" >> backup.log'): enter(c)
    pg.wait_for_timeout(600)
    ok('fb ok' in foot(), 'and the last one finishes the project: ' + foot()[:50])
    bad = [l for l in logs if 'error' in l.lower()]
    b.close()

    # 14. with the keyboard up (a short screen), the line being typed stays in view and nothing jumps
    for w, h, size in ((390, 430, 0), (412, 500, 0), (320, 300, 0), (390, 430, 2)):      # the last with the largest text
        b, pg, logs2 = new(p, 'light', w, h)
        pg.goto(URL); pg.wait_for_timeout(900); pg.add_style_tag(content=QUIET)
        ev = lambda js, a=None: pg.evaluate(js, a)
        ev("s => { const S = window.__loop.state(); S.sound = false; S.size = s; window.__loop.look(); }", size)
        if pg.query_selector('.ob-skip'): pg.click('.ob-skip'); pg.wait_for_timeout(400)
        task('lx1l2', 7)
        at = '%d by %d%s' % (w, h, ', largest text' if size else '')
        where = "(() => { const l = document.querySelector('.term-line').getBoundingClientRect(), m = document.querySelector('#main').getBoundingClientRect(), k = document.querySelector('.term-back'); return { top: Math.round(l.top), inView: l.top >= m.top - 1 && l.bottom <= m.bottom + 1, typing: document.querySelector('#app').classList.contains('typing'), docked: !!document.querySelector('#dock .keys'), atEnd: k.scrollTop + k.clientHeight >= k.scrollHeight - 2, scrolls: k.scrollHeight > k.clientHeight, sideways: document.documentElement.scrollWidth > innerWidth + 1, slid: (document.scrollingElement || document.documentElement).scrollTop + document.body.scrollTop + document.querySelector('#app').scrollTop, check: document.querySelector('#foot').getBoundingClientRect().bottom <= innerHeight + 1 }; })()"
        enter('ls -la /etc'); enter('cat /var/log/app.log'); a = ev(where)
        enter('ls -la /etc'); c = ev(where)
        ok(a['typing'] and a['docked'] and a['check'], at + ': typing puts the page into its keyboard layout, with the symbol keys docked and Check still on the screen')
        ok(a['inView'] and c['inView'] and a['scrolls'] and c['atEnd'], at + ': long output scrolls inside the terminal, and the line being typed stays in view: ' + str(c))
        ok(a['top'] == c['top'] and not c['sideways'] and c['slid'] == 0, at + ': more output moves nothing: the line stays where it was (%d, %d), and the page has not slid' % (a['top'], c['top']))
        bad += [l for l in logs2 if 'error' in l.lower()]
        b.close()
    print('console:', 'clean' if not bad else bad[:3])
    print('t_term.py: %d pass, %d fail' % (n[0], n[1]))
sys.exit(1 if n[1] else 0)
