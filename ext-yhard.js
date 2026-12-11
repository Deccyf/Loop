/* Bug hunts for every course but Python and JavaScript: a longer piece of work with several bugs and no pointer to where they are.
   (Python and JavaScript have theirs, and their tidy-ups, in ext-hard.js, which gen_hard.py writes.) Loaded after the Level 2 files, so that
   every unit named here exists. Tasks are marked `long`: they stay out of reviews, speed rounds and checkpoints, their hint is held back
   until it is asked for, and the answer is only offered after four misses. */
(function () {
  var NUDGE = 'One bug at a time. Run it, fix what you’re shown, and run it again.';
  var HOW = 'So far, something broken has had one bug, and the task said roughly where. Real bugs don’t come labelled, and they rarely come alone.\n\nThe method is always the same. Run it, and read what comes back. An error points at a place: fix that one thing, and run it again. No error, and the wrong result? Ask which line could have made the difference.\n\nChange one thing at a time. Fixing the first bug often shows you the second.';
  var Q2 = { t: 'choice', q: 'You’ve fixed one bug, and the result is still wrong. What now?',
    opts: ['Run it again, and look for the next difference', 'Put the first bug back in', 'Start the whole thing again', 'Assume the task itself is wrong'], a: 0,
    why: 'One fix rarely finishes the job. Each run shows you the next thing that’s off.' };

  /* ── SQL ── */
  COURSE_SQL.units[5].lessons.push({ id: 's6lh', title: 'Bug hunt: the wrong numbers', blurb: 'Queries that run, and lie', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nA query has a third way to go wrong. It can run without complaint and give an answer that looks reasonable, and isn’t. The only defence is to check a number or two by hand.' },
    { t: 'choice', q: 'A query runs with no error. How do you know that its answer is right?',
      opts: ['Check one or two rows against the data yourself', 'No error message means that it’s right', 'A right answer always has more rows', 'Run it twice, and compare the results'], a: 0,
      why: 'The database only checks that the query makes sense. Whether it answers your question is for you to check.' },
    Q2,
    { t: 'fix', long: true, q: 'This should list each game that has sold, with the total copies sold, most first. It runs, and the numbers are wrong: Iron Tide has sold 6 copies in all, not 1. There are two bugs.',
      starter: 'SELECT g.title, COUNT(s.copies) AS sold\nFROM games AS g\nJOIN sales AS s ON s.id = g.id\nGROUP BY g.title\nORDER BY sold DESC, g.title;\n',
      expect: 'title       | sold\nIron Tide   | 6\nSky Racer   | 6\nMoon Miner  | 5\nCastle Keys | 3\nNight Shift | 2\nPixel Quest | 1\nTurbo Lane  | 1',
      nudge: NUDGE,
      hint: 'Look at how the two tables are matched. Each sale names its game in `game_id`, and `s.id` is only the sale’s own number. Then look at the summary: `COUNT` counts rows, and the question asks for copies added up.',
      sol: 'SELECT g.title, SUM(s.copies) AS sold\nFROM games AS g\nJOIN sales AS s ON s.game_id = g.id\nGROUP BY g.title\nORDER BY sold DESC, g.title;' },
    { t: 'fix', long: true, q: 'This should show each genre that has more than one game, with how many games it has and their average price, dearest first. It has three bugs.',
      starter: 'SELECT genre, COUNT(*) AS games,\n  AVG(prise) AS avg_price\nFROM games\nWHERE COUNT(*) > 1\nGROUP BY genre\nORDER BY avg_price;\n',
      expect: 'genre     | games | avg_price\nRacing    | 2     | 20\nAdventure | 2     | 19\nPuzzle    | 3     | 10',
      nudge: NUDGE,
      hint: 'The first error names a column that doesn’t exist: check its spelling. The second is about a count in the wrong place: a test on a summary goes in `HAVING`, after `GROUP BY`. Then check the order against the task: dearest first.',
      sol: 'SELECT genre, COUNT(*) AS games,\n  AVG(price) AS avg_price\nFROM games\nGROUP BY genre\nHAVING COUNT(*) > 1\nORDER BY avg_price DESC;',
      why: 'Two of those bugs stopped the query, and the database said where. The third ran happily, and gave the cheapest first. Nothing but reading the task again would have caught it.' }
  ] });

  /* ── HTML & CSS ── */
  COURSE_WEB.units[5].lessons.push({ id: 'w6lh', title: 'Bug hunt: the broken page', blurb: 'A page that almost works', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: 'So far, a broken page has had one fault, and the task said roughly where. Real pages don’t come labelled.\n\nA browser never shows an error on the page for HTML or CSS. It does its best with what it’s given, and carries on. So the page itself is the only clue: look at what’s wrong on it, and ask which line could cause that.\n\nChange one thing at a time, and look at the preview after each change. One missing character can break everything after it, so the first fix often mends more than you expect.' },
    { t: 'choice', q: 'A CSS rule has no effect at all on the page. What’s the likeliest cause?',
      opts: ['A misspelt property, selector or class name', 'The browser has run out of memory', 'CSS only works on some of the tags', 'The rule is too far down the page'], a: 0,
      why: 'A browser skips anything it doesn’t recognise, without a word. A rule that does nothing is nearly always a spelling that doesn’t match.' },
    Q2,
    { t: 'fix', long: true, q: 'This page should have one heading, a list of two teas, and a link to the menu. Three small mistakes in the HTML have broken it. Find them all.',
      starter: '<h1>Tea Shop<h1>\n<p>Open every day</p>\n<ul>\n  <li>Green tea</li>\n  <il>Mint tea</il>\n</ul>\n<a href="menu.html>See the menu</a>\n',
      dom: [{ sel: 'h1', count: 1, msg: 'There should be exactly one heading, and at the moment there are two. Look at how the heading is closed.' },
        { sel: 'h1', text: 'Tea Shop', msg: 'The heading should say Tea Shop, and nothing else. Something after it is being swallowed.' },
        { sel: 'p', text: 'Open every day', msg: 'Keep the paragraph as it is.' },
        { sel: 'ul > li', count: 2, msg: 'The list should have two items, and the browser only sees one. Check the tag on each.' },
        { sel: 'a[href="menu.html"]', text: 'See the menu', msg: 'The link should go to menu.html, and say See the menu. At the moment its address has swallowed its words.' }],
      nudge: 'One fault at a time. Fix what looks wrong in the preview, and look again.',
      hint: 'A closing tag needs a slash: `</h1>`. A list item is `li`, not `il`. And a value in quotes needs a quote at both ends: `"menu.html"`.',
      sol: '<h1>Tea Shop</h1>\n<p>Open every day</p>\n<ul>\n  <li>Green tea</li>\n  <li>Mint tea</li>\n</ul>\n<a href="menu.html">See the menu</a>' },
    { t: 'fix', long: true, q: 'The card should have a linen background and a teal border, the price should be crimson, and the heading should be 28 pixels tall. None of that is happening. There are three bugs, all in how the styles are written or attached.',
      starter: '<style>\n  .card {\n    padding: 12px;\n    border: 2px solid teal\n    background: linen;\n  }\n  .price { colour: crimson; }\n  #title { font-size: 28px; }\n</style>\n<div class="card">\n  <h1 id="tittle">Teapot</h1>\n  <p class="price">£18</p>\n</div>\n',
      dom: [{ sel: '.card', css: { 'border-top-style': 'solid', 'border-top-width': '2px' }, msg: 'The card has no border yet. Look closely at the end of the border line.' },
        { sel: '.card', css: { 'background-color': 'linen' }, msg: 'The card’s background should be linen. The line that sets it is being ignored, and the reason is on the line above.' },
        { sel: '.price', css: { color: 'crimson' }, msg: 'The price should be crimson. Check how the property is spelt: CSS uses American spelling.' },
        { sel: 'h1', css: { 'font-size': '28px' }, msg: 'The heading should be 28 pixels tall. The rule is right, and it isn’t reaching the heading: compare the name in the rule with the name on the tag.' },
        { sel: 'h1', text: 'Teapot', msg: 'Keep the heading’s words as they are.' }],
      nudge: 'One fault at a time. Fix what looks wrong in the preview, and look again.',
      hint: 'Every declaration ends with a semicolon: without one after `teal`, the next line is read as part of the border. The property is `color`. And `#title` only matches a tag whose id is spelt the same way.',
      sol: '<style>\n  .card {\n    padding: 12px;\n    border: 2px solid teal;\n    background: linen;\n  }\n  .price { color: crimson; }\n  #title { font-size: 28px; }\n</style>\n<div class="card">\n  <h1 id="title">Teapot</h1>\n  <p class="price">£18</p>\n</div>',
      why: 'One missing semicolon took out two lines, and the page said nothing. With HTML and CSS, reading your own code slowly is the debugger.' }
  ] });

  /* ── React ── */
  COURSE_REACT.units[5].lessons.push({ id: 'r6lh', title: 'Bug hunt: the list that won’t grow', blurb: 'State bugs, hiding in plain sight', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nReact adds a kind of its own: the code runs, nothing is reported, and the screen doesn’t change. That’s nearly always state that was changed without its setter, or a setter handed the same array it already had.' },
    { t: 'choice', q: 'A button’s handler runs, and the screen doesn’t change. What’s the likeliest cause?',
      opts: ['State was changed without calling its setter', 'React only redraws once a second', 'The button needs a second press', 'The component’s name is too long'], a: 0,
      why: 'React redraws when a setter is called with a new value. Changing a variable, or pushing on to the old array, tells it nothing.' },
    Q2,
    { t: 'fix', long: true, q: 'Each press of the button should add one to the count. This crashes before it even appears. There are two bugs.',
      starter: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n\n  function add() {\n    count = count + 1;\n  }\n\n  return (\n    <main>\n      <p className="count">Clicks: {count}</p>\n      <button onClick={add()}>Add one</button>\n    </main>\n  );\n}\n',
      flow: [{ dom: [{ sel: '.count', text: 'Clicks: 0', msg: 'It should start by showing Clicks: 0.' }] }, { click: 'button' }, { dom: [{ sel: '.count', text: 'Clicks: 1', msg: 'After one press it should say Clicks: 1. The handler has to tell React about the new value.' }] },
        { click: 'button' }, { click: 'button' }, { dom: [{ sel: '.count', text: 'Clicks: 3', msg: 'After three presses it should say Clicks: 3.' }] }],
      nudge: NUDGE,
      hint: 'State is changed with its setter, never by assigning to it: `setCount(count + 1)`. And `onClick` wants the function itself, `onClick={add}`. With brackets after it, `add()` runs while the page is being drawn.',
      sol: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n\n  function add() {\n    setCount(count + 1);\n  }\n\n  return (\n    <main>\n      <p className="count">Clicks: {count}</p>\n      <button onClick={add}>Add one</button>\n    </main>\n  );\n}' },
    { t: 'fix', long: true, q: 'Typing a name and pressing Add should put it on the list, and the line underneath should count the items. Nothing here crashes, and nothing works. There are three bugs.',
      starter: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [items, setItems] = useState(["Tea"]);\n  const [text, setText] = useState("");\n\n  function add() {\n    items.push(text);\n    setItems(items);\n  }\n\n  return (\n    <main>\n      <input\n        value={text}\n        onChange={(e) => setText(e.value)}\n      />\n      <button onClick={add}>Add</button>\n      <ul>\n        {items.map((item) => (\n          <li key={item}>{item}</li>\n        ))}\n      </ul>\n      <p className="count">{items.lenght} items</p>\n    </main>\n  );\n}\n',
      flow: [{ dom: [{ sel: 'li', count: 1, msg: 'The list should start with one item, Tea.' }, { sel: '.count', text: '1 items', msg: 'The line under the list should say 1 items to begin with. It’s showing something else: look at the word it reads the count from.' }] },
        { type: ['input', 'Milk'] }, { dom: [{ sel: 'input', attr: { value: 'Milk' }, msg: 'Typing Milk should show Milk in the box. The handler isn’t getting what was typed: look at where it reads it from.' }] },
        { click: 'button' }, { dom: [{ sel: 'li', count: 2, msg: 'After typing Milk and pressing Add, there should be two items on the list. The array changes, and React isn’t told: it needs a new array, not the old one with more in it.' }, { sel: 'li:last-child', text: 'Milk', msg: 'The new item should say Milk.' }, { sel: '.count', text: '2 items', msg: 'The count should now say 2 items.' }] }],
      nudge: NUDGE,
      hint: 'The count is spelt `length`. What was typed is at `e.target.value`. And `push` changes the old array, which React can’t see: make a new one with `setItems([...items, text])`.',
      sol: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [items, setItems] = useState(["Tea"]);\n  const [text, setText] = useState("");\n\n  function add() {\n    setItems([...items, text]);\n  }\n\n  return (\n    <main>\n      <input\n        value={text}\n        onChange={(e) => setText(e.target.value)}\n      />\n      <button onClick={add}>Add</button>\n      <ul>\n        {items.map((item) => (\n          <li key={item}>{item}</li>\n        ))}\n      </ul>\n      <p className="count">{items.length} items</p>\n    </main>\n  );\n}',
      why: 'None of those three bugs raised an error. `undefined` was shown where a number should be, what was typed never reached the state, and the list stood still. Silent bugs like these are what most React debugging is.' }
  ] });

  /* ── Cloudflare ── */
  COURSE_CF.units[5].lessons.push({ id: 'c6lh', title: 'Bug hunt: the Worker that answers wrongly', blurb: 'Requests in, wrong answers out', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nWith a Worker, the response is the evidence. Read all of it: the status, the headers and the body. A 200 on something that should have failed is a bug, even when the body looks right.' },
    { t: 'choice', q: 'A Worker answers with the right words, and a status of 200 where 404 was wanted. Is that a bug?',
      opts: ['Yes: programs read the status, not the words', 'No: the words are what matter', 'Only if a browser shows an error', 'Only on the paid plan'], a: 0,
      why: 'Whatever calls an API decides what to do from the status. A 200 tells it that everything worked.' },
    Q2,
    { t: 'fix', long: true, q: 'A request such as GET /?name=Ann should be answered Hello, Ann. With no name, the answer should be Who are you? with status 400. This Worker crashes on every request. There are two bugs.',
      starter: 'export default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    const name = url.searchParams.get("name");\n    if (name = null) {\n      return new Response("Who are you?",\n        { status: 400 });\n    }\n    return Response("Hello, " + name);\n  },\n};\n',
      reqs: ['GET /?name=Ann', 'GET /?name=Bo', 'GET /'],
      nudge: NUDGE,
      hint: 'One equals sign gives a value, and three compare: the test should be `name === null`. And a response is made with `new`: `new Response("Hello, " + name)`.',
      sol: 'export default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    const name = url.searchParams.get("name");\n    if (name === null) {\n      return new Response("Who are you?",\n        { status: 400 });\n    }\n    return new Response("Hello, " + name);\n  },\n};' },
    { t: 'fix', long: true, q: 'Each request to /count should add one to the number kept in KV under the key visits, and answer with it as JSON, such as `{ visits: 1 }`. Any other path should get Not found, with status 404. It has three bugs.',
      kv: { STORE: {} }, alt: { kv: { STORE: { visits: '41' } }, msg: 'That counts from nothing, but not from a number that’s already stored. Read the old value, and wait for it, before adding one.' },
      starter: 'export default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    if (url.path === "/count") {\n      const old = env.STORE.get("visits");\n      const visits = Number(old || 0) + 1;\n      await env.STORE.put(\n        "visits", String(visits));\n      return Response.json({ visits });\n    }\n    return new Response("Not found");\n  },\n};\n',
      reqs: ['GET /count', 'GET /count', 'GET /other'],
      nudge: NUDGE,
      hint: 'A URL’s path is `url.pathname`: `url.path` doesn’t exist, so the test is never true. Reading from KV takes a moment, so it needs `await`. And a 404 has to be asked for: `{ status: 404 }`.',
      sol: 'export default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    if (url.pathname === "/count") {\n      const old = await env.STORE.get("visits");\n      const visits = Number(old || 0) + 1;\n      await env.STORE.put(\n        "visits", String(visits));\n      return Response.json({ visits });\n    }\n    return new Response("Not found",\n      { status: 404 });\n  },\n};',
      why: 'A misspelt property gave `undefined` and no error. A missing `await` gave a promise where a number should be. A missing status told every caller that all was well. Three quiet bugs, and the responses showed each one.' }
  ] });

  /* ── The other eight courses. Each engine judges its own way: the terminal courses by what's printed and what's left on the machine,
        Git by the repository at the end, the parts list by the builder's checks, a spreadsheet by what its cells show. ── */
  var QUIET = 'One thing at a time. Run it, read every line that comes back, fix one thing, and run it again.';

  /* ── Linux ── */
  COURSE_LINUX.units[5].lessons.push({ id: 'lx6lh', title: 'Bug hunt: the script that miscounts', blurb: 'Scripts that carry on regardless', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nA shell script has a habit of its own: it carries on after an error. One line fails, the next runs anyway, and the script ends as though all were well. So read everything it prints, from the top.' },
    { t: 'choice', q: 'A script prints an error half-way down, and then a result at the end. Can the result be trusted?',
      opts: ['Not until the error is understood and fixed', 'Yes: a result at the end means it worked', 'Yes: the shell stops at anything serious', 'Only if the result is a number'], a: 0,
      why: 'The shell runs the next line whatever happened to the last one. A result built on a failed step is a guess.' },
    Q2,
    { t: 'fix', long: true, q: 'This should print the name of each log with the number of `ERROR` lines in it, and then the total. It prints noughts, and no total. There are two bugs.',
      setup: L2_LOGS, alt: `echo "10:00 ERROR again" >> logs/db.log`,
      goal: 'logs/db.log: 0\nlogs/mail.log: 2\nlogs/web.log: 1\nTotal: 3', goalNote: 'It should show',
      starter: `total=0\nfor f in logs/*.log; do\n  n=$(grep -c error $f)\n  echo "$f: $n"\n  total=$((total + n))\ndone\necho "Total: $Total"\n`,
      nudge: NUDGE,
      hint: 'Capitals matter in two places here. `grep` looks for exactly what it’s given, and the logs say `ERROR`. And a variable has one name: `$Total` and `$total` are different variables, and the first was never set.',
      sol: `total=0\nfor f in logs/*.log; do\n  n=$(grep -c ERROR $f)\n  echo "$f: $n"\n  total=$((total + n))\ndone\necho "Total: $total"` },
    { t: 'fix', long: true, show: true, q: 'This should save the rows of sales.csv, without the header, in data.csv. Then it should write the name of everyone who sold more than 100 into big.txt, one to a line, and print how many that was, out of how many people. It has three bugs.',
      setup: L2_SALES, alt: `echo "Fay,south,300" >> sales.csv`,
      starter: `sed '1d' sales.csv > data.csv\nbig=0\nall=0\nwhile read line; do\n  name=$(echo "$line" | cut -d, -f1)\n  sales=$(echo "$line" | cut -d, -f2)\n  all=$((all + 1))\n  if [ $sales -gt 100 ]; then\n    echo "$name" > big.txt\n    big=$((big + 1))\n  fi\ndone < sales.csv\necho "$big of $all sold more than 100"\n`,
      nudge: NUDGE,
      hint: 'The error names a word that isn’t a number, and that word is a team: the sales are in the third field, so `-f3`. If the header is still being read, look at which file the loop is fed. And `>` starts big.txt again each time round, where `>>` adds to it.',
      sol: `sed '1d' sales.csv > data.csv\nbig=0\nall=0\nwhile read line; do\n  name=$(echo "$line" | cut -d, -f1)\n  sales=$(echo "$line" | cut -d, -f3)\n  all=$((all + 1))\n  if [ $sales -gt 100 ]; then\n    echo "$name" >> big.txt\n    big=$((big + 1))\n  fi\ndone < data.csv\necho "$big of $all sold more than 100"`,
      why: 'Two of those bugs printed an error. The third printed nothing: big.txt simply held one name where three were due. Reading the files a script leaves behind is part of testing it.' }
  ] });

  /* ── Networking ── */
  COURSE_NET.units[7].lessons.push({ id: 'nw8lh', title: 'Bug hunt: the monitor that cries wolf', blurb: 'Checks that get the network wrong', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nA monitor can fail in a way of its own: by being wrong about the network. A check that always says “up” is worse than no check, because people stop looking. So test it on a machine you know is up, and on one you know is down.' },
    { t: 'choice', q: 'How do you find out whether a monitoring script can be trusted?',
      opts: ['Run it on one machine that’s up, and one that’s down', 'Run it once, and see that it prints something', 'Check that it shows no error messages', 'Leave it running for a week'], a: 0,
      why: 'A check has two jobs: to say yes when things work, and no when they don’t. Each needs testing. On this practice network, down.example is always down, for exactly that purpose.' },
    Q2,
    { t: 'fix', long: true, q: 'This should test three machines with one ping each, and print each name with `up` or `DOWN`. The router and the NAS are up, and down.example is down. It says something else. There are two bugs.',
      alt: `sim host nas.home down`,
      starter: `for h in router.home nas.home down.example; do\n  if ping -c 1 h > /dev/null; then\n    echo "$h DOWN"\n  else\n    echo "$h up"\n  fi\ndone\n`,
      nudge: NUDGE,
      hint: 'The error says that ping was sent to a machine called `h`. A variable needs its `$` to be read. Then test the logic against what you know: ping succeeds when a machine answers, so which branch should say `up`?',
      sol: `for h in router.home nas.home down.example; do\n  if ping -c 1 $h > /dev/null; then\n    echo "$h up"\n  else\n    echo "$h DOWN"\n  fi\ndone` },
    { t: 'fix', long: true, show: true, q: 'This should ask three sites for a page over HTTPS, and add a line for each to web.txt: the name, then `ok` for a status code of 200 and `FAILED` for anything else, then the code. Last, it should print how many failed. Two of the sites are fine, and it reports otherwise. There are three bugs.',
      starter: `for s in loop.example shop.example down.example; do\n  code=$(curl -s -o /dev/null -w '%{http_code}' http://$s)\n  if [ $code = 200 ]; then\n    state=ok\n  else\n    state=FAILED\n  fi\n  echo "$s $state $code" > web.txt\ndone\ngrep -c failed web.txt\n`,
      nudge: NUDGE,
      hint: 'Over `http` the shop answers 301, which means “moved”: it wants `https`, as the task says. Then look at web.txt after a run: `>` replaces the file each time round, where `>>` adds a line. And `grep` is case-sensitive, so it has to look for `FAILED` as it’s written.',
      sol: `for s in loop.example shop.example down.example; do\n  code=$(curl -s -o /dev/null -w '%{http_code}' https://$s)\n  if [ $code = 200 ]; then\n    state=ok\n  else\n    state=FAILED\n  fi\n  echo "$s $state $code" >> web.txt\ndone\ngrep -c FAILED web.txt`,
      why: 'A 301 isn’t a failure, a file with one line isn’t a report, and a count of nought isn’t good news when the search was for the wrong word. Each bug made the network look different from how it was.' }
  ] });

  /* ── Ethical hacking: the defender's version. Safeguards that run, and protect nothing. ── */
  var SC_HUNT = `echo "Bank PIN reminder: the year we met" > documents/bank-notes.txt\nchmod 644 documents/bank-notes.txt\nsim upgrades`;
  COURSE_SEC.units[5].lessons.push({ id: 'sc6lh', title: 'Bug hunt: false comfort', blurb: 'Safeguards that don’t guard', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: 'So far, a broken command has had one fault, and the task said roughly where. Real mistakes don’t come labelled, and they rarely come alone.\n\nIn security, the dangerous mistakes are the quiet ones. A backup that copied nothing. A firewall with rules, and switched off. A search that finds no intruders because it looked for the wrong word. Each one runs without complaint, and leaves you feeling safe.\n\nSo don’t trust a safeguard because it ran. Check what it left behind. Run it, look at the result, fix one thing, and look again.' },
    { t: 'choice', q: 'A command that searches the log for break-ins prints nothing at all. What does that tell you?',
      opts: ['Nothing yet: test it on a line that you know should match', 'That nobody has tried to break in', 'That the log file is empty', 'That the machine is fully up to date'], a: 0,
      why: 'Silence has two causes: nothing to find, and a search that can’t find it. Only a test against a known case tells them apart.' },
    Q2,
    { t: 'fix', long: true, q: 'This should count the failed log-ins in lab/auth.log for each account name, with the most-tried name first. Somebody has been guessing passwords all night, and this prints nothing. There are two bugs.',
      setup: SC_AUTH, alt: `echo "Dec  6 12:00:01 sshd: Failed password for admin from 198.51.100.200" >> lab/auth.log`,
      starter: `grep "failed password" lab/auth.log | awk '{print $8}' | uniq -c | sort -rn\n`,
      nudge: QUIET,
      hint: '`grep` is case-sensitive, and the log writes `Failed` with a capital. Once lines come through, look at the tally: the same name appears several times, because `uniq -c` only merges lines that sit next to each other. Put `sort` in front of it.',
      sol: `grep "Failed password" lab/auth.log | awk '{print $8}' | sort | uniq -c | sort -rn` },
    { t: 'fix', long: true, q: 'These commands were meant to leave this machine safer. The bank notes should be readable by their owner alone, in the documents folder and in the copy. The documents folder should be copied to a folder called backup. The firewall should be on, with port 22 still allowed. Three things are wrong.',
      setup: SC_HUNT,
      starter: `chmod 644 documents/bank-notes.txt\ncp documents backup\nsudo ufw allow 22\nsudo ufw status\n`,
      nudge: QUIET,
      hint: 'Read the three digits: `644` lets every user read the file, and `600` keeps it to its owner. `cp` complained that documents is a folder, and a folder needs `-r`. Then read the first line of the firewall’s status: a rule does nothing until the firewall is switched on, with `sudo ufw enable`.',
      sol: `chmod 600 documents/bank-notes.txt\ncp -r documents backup\nsudo ufw allow 22\nsudo ufw enable\nsudo ufw status`,
      why: 'Only one of the three said anything. The other two left a private file open to every user, and a firewall switched off, with every appearance of a job done. Checking the result, with `ls -l` and `sudo ufw status`, is what finds them.' }
  ] });

  /* ── Git ── */
  COURSE_GIT.units[5].lessons.push({ id: 'g6lh', title: 'Bug hunt: the commits that never happened', blurb: 'Commands that fail, and carry on', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nGit talks a great deal, and nearly all of it is worth reading. A command that fails says why, and often says what to type. After each fix, `git status` and `git log --oneline` show where things really stand.' },
    { t: 'choice', q: 'A list of Git commands runs, and one in the middle fails. What happens to the commands after it?',
      opts: ['They run anyway, on whatever state was left', 'They’re skipped until the failure is fixed', 'Git undoes everything back to the start', 'Git asks whether to carry on'], a: 0,
      why: 'Each command starts from wherever the last one left things. One failed commit can make every later step do something that nobody intended.' },
    Q2,
    { t: 'fix', long: true, q: 'These commands should leave a repository with two commits: Add menu, and then Add coffee. They leave it with none. There are two bugs.',
      starter: 'git init\necho "Tea" > menu.txt\ngit commit -m "Add menu"\necho "Coffee" >> menu.txt\ngit add menu.txt\ngit comit -m "Add coffee"\ngit log --oneline\n',
      nudge: NUDGE,
      hint: 'The first message says that nothing was added: a file has to be staged with `git add` before it can be committed. The second names a command that Git doesn’t know. Check its spelling.',
      sol: 'git init\necho "Tea" > menu.txt\ngit add menu.txt\ngit commit -m "Add menu"\necho "Coffee" >> menu.txt\ngit add menu.txt\ngit commit -m "Add coffee"\ngit log --oneline' },
    { t: 'fix', long: true, q: 'These commands should add coffee to the menu on a branch called hot, merge it into main, and delete the branch. At the end, main should have two commits, and hot should be gone. There are three bugs.',
      starter: 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch hot\necho "Coffee" >> menu.txt\ngit commit -m "Add coffee"\ngit switch main\ngit merge main\ngit branch -d hot\ngit log --oneline\n',
      must: [[/git\s+(switch\s+(-c|--create)|checkout\s+-b|branch)\s+hot\b/, 'The coffee has to be committed on a branch called hot, and these commands never make one.']],
      nudge: NUDGE,
      hint: 'A new branch is made with `git switch -c`. A changed file has to be staged before it’s committed, and `git commit -am` does both for a file that Git already tracks. And `git merge` names the branch to bring in: on main, that’s hot.',
      sol: 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch -c hot\necho "Coffee" >> menu.txt\ngit commit -am "Add coffee"\ngit switch main\ngit merge hot\ngit branch -d hot\ngit log --oneline',
      why: 'The third bug raised no error where it happened. On main, `git merge main` asks for a branch to be merged into itself, and Git says that there’s nothing to do. The clue came a line later, when Git refused to delete a branch whose work hadn’t been merged.' }
  ] });

  /* ── PC hardware ── */
  var CROSS = 'One cross at a time. Fix it, run the list again, and read every line of the result.';
  COURSE_PC.units[5].lessons.push({ id: 'pc6lh', title: 'Bug hunt: the build that fights back', blurb: 'Faults that hide behind faults', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: 'So far, a broken build has had one fault, and the task said which part to look at. A real parts list, written late at night from six browser tabs, can have several.\n\nThe checks tell you what’s wrong, one line each. What they can’t tell you is how the fixes collide. A bigger graphics card wants a bigger power supply and a longer case. A new board can want new memory. So fix one cross, run the list again, and see what your fix has changed.\n\nRead every line of the result each time, and not only the crosses you were expecting.' },
    { t: 'choice', q: 'You swap the board to fix a socket mismatch, and a new cross appears against the memory. What has happened?',
      opts: ['The new board takes a different type of memory', 'The checks have made a mistake', 'The memory was damaged by the swap', 'The CPU needs changing as well'], a: 0,
      why: 'Parts depend on each other. A board fixes the socket, and brings its own rules for memory, size and drive slots.' },
    { t: 'choice', q: 'A list shows four crosses. Which is the sound way to work?',
      opts: ['Fix one, run the list again, and read all of it', 'Change every doubtful part at once', 'Start again with the dearest parts', 'Fix the cheapest part first, whatever it is'], a: 0,
      why: 'One change at a time shows what that change did. Four at once, and a new cross could have come from any of them.' },
    { t: 'fix', long: true, q: 'A friend wants this PC for games, and has already bought the CPU and the graphics card, so those two stay. Make the rest of the list work around them, with 32 GB of memory or more. It has four faults, and fixing one of them uncovers a fifth.',
      starter: 'cpu: am5-8\nboard: am4-matx\nram: ddr4-32\ngpu: high\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock\n',
      rules: { keep: ['cpu: am5-8', 'gpu: high'], min: { ram: 32 } },
      nudge: CROSS,
      hint: 'The CPU is staying, so the board has to change to its socket, and the memory then has to suit the new board. The graphics card is staying too, so the case has to be long enough for it, and the power supply has to have its plug. Last, the cooler in the box is only good for 65 W.',
      sol: 'cpu: am5-8\nboard: am5-matx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 850\ncase: atx\ncooler: tower' },
    { t: 'fix', long: true, q: 'This old PC has been given a new graphics card, more memory and a second drive, and now it won’t start. The CPU, the board and the graphics card are staying. Make it work, with 32 GB of memory and 1.5 TB of storage or more, for £1,000 or less. It has five faults.',
      starter: 'cpu: am4-6\nboard: am4-matx\nram: ddr4-16\nram: ddr5-16\ngpu: mid\nstorage: nvme-500\nstorage: nvme-1000\npsu: 450\ncase: itx\ncooler: stock\n',
      rules: { keep: ['cpu: am4-6', 'board: am4-matx', 'gpu: mid'], min: { ram: 32, storage: 1500 }, max: 1000 },
      nudge: CROSS,
      hint: 'The board is staying, so everything has to suit it. It takes DDR4 memory. It has one M.2 slot, which leaves SATA for the second drive. It’s a Micro-ATX board, so it needs a Micro-ATX case or bigger. And the new graphics card needs about 500 W with headroom, and a `2 x 8-pin` plug, which the 650 W supply has.',
      sol: 'cpu: am4-6\nboard: am4-matx\nram: ddr4-16\nram: ddr4-16\ngpu: mid\nstorage: nvme-500\nstorage: sata-1000\npsu: 650\ncase: matx\ncooler: stock',
      why: 'Every fault here came from buying a part without checking it against the board, the case and the power supply. Those three decide what else can go in.' }
  ] });

  /* ── Excel: one formula, more than one mistake, and no error code to point the way ── */
  var XL_NUDGE = 'One change at a time. After each, work a row out by hand and compare.';
  COURSE_XL.units[6].lessons.push({ id: 'x7lh', title: 'Bug hunt: the formula that’s nearly right', blurb: 'Wrong numbers that look fine', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: 'So far, a broken formula has had one fault, and it usually showed an error code. The worst spreadsheet bugs show a number. It looks reasonable, it’s wrong, and nothing on the sheet says so.\n\nThe defence is to work one or two answers out by hand, and compare. Pick the awkward rows: the one that sits exactly on a limit, the last one in the list, and the one furthest from where the formula was written.\n\nThen change one thing in the formula at a time, and look at every cell it fills.' },
    { t: 'choice', q: 'A formula gives the right answer in the first row, and wrong answers once it’s copied down. What’s the likeliest cause?',
      opts: ['A reference that needed pinning with dollar signs', 'The rows underneath are stored as text, not numbers', 'Excel only checks the first row', 'The formula is too long to copy'], a: 0,
      why: 'Copying moves every reference that isn’t pinned. A cell that every row shares, such as a rate, needs `$` before its letter and before its number.' },
    Q2,
    { t: 'fix', long: true, q: 'D2 should show the price times the quantity, with the discount in B7 taken off for orders of 10 or more. It’s copied down to D5. Row 2 comes out right, and two of the rows under it don’t. There are two bugs.',
      sheet: [['Item', 'Price', 'Qty', 'Total'], ['Mugs', 4, 12], ['Bowls', 5, 20], ['Plates', 6, 10], ['Cups', 3, 2], [], ['Discount', 0.1]],
      fill: ['D2', 'D3', 'D4', 'D5'], starter: '=IF(C2>10, B2*C2*(1-B7), B2*C2)',
      vary: [[['Item', 'Price', 'Qty', 'Total'], ['Mugs', 2, 10], ['Bowls', 8, 9], ['Plates', 3, 40], ['Cups', 7, 11], [], ['Discount', 0.25]]],
      nudge: XL_NUDGE,
      hint: 'Work out row 3 by hand: 20 bowls at 5 is 100, and a tenth off leaves 90. The formula isn’t reading the discount there, because `B7` moved down when it was copied: pin it as `$B$7`. Then look at the plates. Ten is “10 or more”, and `>` leaves it out: use `>=`.',
      sol: '=IF(C2>=10, B2*C2*(1-$B$7), B2*C2)' },
    { t: 'fix', long: true, q: 'B10 should show the total sales for the region named in B9. It shows 0, and North has plainly sold something. There are three bugs.',
      sheet: [['Region', 'Units', 'Sales'], ['North', 3, 120], ['South', 5, 200], ['North', 2, 80], ['West', 4, 160], ['North', 1, 50], [], [], ['Region', 'North'], ['Sales']],
      cell: 'B10', starter: '=SUMIF(A2:A5, "B9", B2:B5)',
      vary: [[['Region', 'Units', 'Sales'], ['North', 3, 120], ['South', 5, 200], ['North', 2, 80], ['West', 4, 160], ['North', 1, 50], [], [], ['Region', 'South'], ['Sales']],
        [['Region', 'Units', 'Sales'], ['East', 7, 310], ['West', 2, 90], ['East', 1, 40], ['West', 6, 275], ['West', 9, 15], [], [], ['Region', 'West'], ['Sales']]],
      nudge: XL_NUDGE,
      hint: 'In quotes, `"B9"` is the text B9, and no region is called that: take the quotes off, to read the cell. Then check the answer by hand. North’s sales are 120, 80 and 50. If the total is far too small, look at which column is being added up. If it’s 50 short, look at where the ranges stop.',
      sol: '=SUMIF(A2:A6, B9, C2:C6)',
      why: 'None of the three raised an error. Each gave a number, and the last of them, 200, even looked believable. The only thing that caught it was adding up three cells by hand.' }
  ] });

  /* ── SQL Server ── */
  COURSE_TSQL.units[5].lessons.push({ id: 't6lh', title: 'Bug hunt: the script that says nothing', blurb: 'The quiet trouble with NULL', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nT-SQL has a quiet kind of its own, called `NULL`. A variable that was never given a value is `NULL`. Anything added to `NULL` is `NULL`, and nothing is ever equal to it. None of this raises an error: the script runs, and prints a blank.' },
    { t: 'choice', q: 'A script declares `@total INT`, adds 5 to it three times, and prints it. What comes out?',
      opts: ['A blank: it was never given a starting value', 'The number 15, counted up from nought', 'An error about a missing value', 'The number 5, three times over'], a: 0,
      why: 'A declared variable starts as `NULL`, and `NULL + 5` is `NULL`. Give it a starting value: `DECLARE @total INT = 0;`.' },
    Q2,
    { t: 'fix', long: true, q: 'One game, Block Party, has no studio. So this should print Games without a studio, and then How many: 1. It doesn’t run at all. There are two bugs.',
      starter: `DECLARE @n INT;\n\nSELECT @n = COUNT(*)\nFROM games\nWHERE studio_id = NULL;\n\nIF @n > 0\n  PRINT 'Games without a studio';\n  PRINT CONCAT('How many: ', @n);\nELSE\n  PRINT 'Every game has a studio';\n`,
      nudge: NUDGE,
      hint: 'An `IF` governs one statement. To make it govern two, wrap them in `BEGIN` and `END`, and the `ELSE` has an `IF` to follow again. After that the answer is wrong, and quietly: nothing is ever equal to `NULL`, so the test has to be `IS NULL`.',
      sol: `DECLARE @n INT;\n\nSELECT @n = COUNT(*)\nFROM games\nWHERE studio_id IS NULL;\n\nIF @n > 0\nBEGIN\n  PRINT 'Games without a studio';\n  PRINT CONCAT('How many: ', @n);\nEND\nELSE\n  PRINT 'Every game has a studio';` },
    { t: 'fix', long: true, q: 'This should add up the copies sold in January, February and March, one month at a time, and print the total for the quarter, which is 24. It never finishes. There are three bugs.',
      starter: `DECLARE @i INT = 1;\nDECLARE @total INT;\n\nWHILE @i < 3\nBEGIN\n  SELECT @total = @total + SUM(copies)\n  FROM sales\n  WHERE MONTH(sold_on) = @i;\nEND\n\nPRINT CONCAT('First quarter: ', @total);\n`,
      nudge: NUDGE,
      hint: 'A loop ends when its test fails, so something inside it has to change `@i`: add `SET @i = @i + 1;`. Then the total prints as a blank, because `@total` was never given a starting value, and `NULL` plus anything is `NULL`. Last, count the months that the loop visits: `@i < 3` stops before March.',
      sol: `DECLARE @i INT = 1;\nDECLARE @total INT = 0;\n\nWHILE @i <= 3\nBEGIN\n  SELECT @total = @total + SUM(copies)\n  FROM sales\n  WHERE MONTH(sold_on) = @i;\n  SET @i = @i + 1;\nEND\n\nPRINT CONCAT('First quarter: ', @total);`,
      why: 'The endless loop was the loud one. The other two were quiet: a blank total, and then a total that looked fine and had missed a month. A figure you can check by hand, even roughly, is the best test a script can have.' }
  ] });

  /* ── Next.js ── */
  COURSE_NEXT.units[5].lessons.push({ id: 'n6lh', title: 'Bug hunt: the page that isn’t there', blurb: 'Links, promises and the wrong side', hard: 'hunt', steps: [
    { t: 'learn', h: 'Hunting, not guessing', md: HOW + '\n\nNext.js adds two kinds of its own. An address that matches no folder gives a 404, with no error anywhere. And a component on the wrong side, server or client, stops the build before any page appears.' },
    { t: 'choice', q: 'A link on your site leads to a 404 page, and no error is shown. Where do you look first?',
      opts: ['At the link’s address, against the folders under `app`', 'At the root layout, for a missing `html` tag', 'At the browser’s settings, for a blocked page', 'At the list of installed packages'], a: 0,
      why: 'A route is a folder. If the address in a link doesn’t match a folder path exactly, there’s no page to show, and to Next.js that isn’t an error.' },
    Q2,
    { t: 'fix', long: true, q: 'Pressing a game on the home page should open its page, at /game/ followed by its id, with the title as a main heading. Pressing one gives a 404, and that isn’t the only fault. There are two bugs.',
      starter: `// lib/games.js\nexport const games = [\n  { id: "pixel", title: "Pixel Quest" },\n  { id: "moon", title: "Moon Miner" },\n];\n\n// app/page.js\nimport Link from 'next/link';\nimport { games } from '@/lib/games';\n\nexport default function Home() {\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>\n          <Link href={"/games/" + g.id}>{g.title}</Link>\n        </li>\n      ))}\n    </ul>\n  );\n}\n\n// app/game/[id]/page.js\nimport { games } from '@/lib/games';\n\nexport default async function Game({ params }) {\n  const { id } = params;\n  const game = games.find((g) => g.id === id);\n  return <h1>{game.title}</h1>;\n}\n`,
      flow: [{ dom: [{ sel: 'li a', count: 2, msg: 'The home page should list both games as links.' }] }, { click: 'li:first-child a' },
        { dom: [{ sel: 'h1', text: 'Pixel Quest', msg: 'Pressing Pixel Quest should open its page, with Pixel Quest as the main heading. Compare the address in the link with the folder that the page lives in.' }] },
        { go: '/game/moon' }, { dom: [{ sel: 'h1', text: 'Moon Miner', msg: 'At /game/moon the heading should say Moon Miner.' }] }],
      nudge: NUDGE,
      hint: 'The page lives in the folder `app/game/[id]`, so its address starts `/game/`, and the link says `/games/`. Then the page crashes, because no game was found: in current Next.js `params` is a promise, so it needs `await` before it’s unpacked.',
      sol: `// lib/games.js\nexport const games = [\n  { id: "pixel", title: "Pixel Quest" },\n  { id: "moon", title: "Moon Miner" },\n];\n\n// app/page.js\nimport Link from 'next/link';\nimport { games } from '@/lib/games';\n\nexport default function Home() {\n  return (\n    <ul>\n      {games.map((g) => (\n        <li key={g.id}>\n          <Link href={"/game/" + g.id}>{g.title}</Link>\n        </li>\n      ))}\n    </ul>\n  );\n}\n\n// app/game/[id]/page.js\nimport { games } from '@/lib/games';\n\nexport default async function Game({ params }) {\n  const { id } = await params;\n  const game = games.find((g) => g.id === id);\n  return <h1>{game.title}</h1>;\n}` },
    { t: 'fix', long: true, q: 'The home page should show a heading, the titles of the three games that the API sends, and a button that counts its presses. Each game from the API has an id and a title. Nothing appears at all. There are three bugs.',
      net: { 'https://api.loop.dev/games': [{ id: 1, title: 'Pixel Quest' }, { id: 2, title: 'Moon Miner' }, { id: 3, title: 'Sky Racer' }] },
      starter: `// app/page.js\nimport LikeButton from './LikeButton';\n\nexport default async function Home() {\n  const res = fetch("https://api.loop.dev/games");\n  const games = await res.json();\n  return (\n    <main>\n      <h1>Games</h1>\n      <ul>\n        {games.map((g) => (\n          <li key={g.id}>{g.name}</li>\n        ))}\n      </ul>\n      <LikeButton />\n    </main>\n  );\n}\n\n// app/LikeButton.js\nimport { useState } from 'react';\n\nexport default function LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return (\n    <button onClick={() => setLikes(likes + 1)}>\n      Likes: {likes}\n    </button>\n  );\n}\n`,
      flow: [{ dom: [{ sel: 'h1', text: 'Games', msg: 'The page should show the heading Games.' }, { sel: 'li', count: 3, msg: 'There should be three list items, one for each game.' },
        { sel: 'li:first-child', text: 'Pixel Quest', msg: 'The first item should say Pixel Quest, and it’s empty. Look at what each game from the API is made of.' },
        { sel: 'button', text: 'Likes: 0', msg: 'The button should start at Likes: 0.' }] },
        { click: 'button' }, { dom: [{ sel: 'button', text: 'Likes: 1', msg: 'Pressing the button should raise the count to Likes: 1.' }] }],
      nudge: NUDGE,
      hint: '`fetch` takes a moment, so it needs `await` before its result can be read. Next, state only works in a Client Component: `"use client";` goes at the top of the file that uses `useState`. Last, the list items are empty, because a game has a `title`, and no `name`.',
      sol: `// app/page.js\nimport LikeButton from './LikeButton';\n\nexport default async function Home() {\n  const res = await fetch("https://api.loop.dev/games");\n  const games = await res.json();\n  return (\n    <main>\n      <h1>Games</h1>\n      <ul>\n        {games.map((g) => (\n          <li key={g.id}>{g.title}</li>\n        ))}\n      </ul>\n      <LikeButton />\n    </main>\n  );\n}\n\n// app/LikeButton.js\n"use client";\nimport { useState } from 'react';\n\nexport default function LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return (\n    <button onClick={() => setLikes(likes + 1)}>\n      Likes: {likes}\n    </button>\n  );\n}`,
      why: 'Two of those stopped the page, and said why. The third showed three empty list items and no error at all: asking an object for a property it doesn’t have gives `undefined`, and React draws that as nothing.' }
  ] });
})();
