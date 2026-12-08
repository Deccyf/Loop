/* More of the harder kinds of task, written by hand. Tidy-ups for seven courses: working code to make shorter or clearer without changing what
   it does (Python and JavaScript have theirs in ext-hard.js). And a second, harder bug hunt for SQL and for HTML & CSS, at Level 3, to match
   the two that Python and JavaScript have. Every task is `long`. Loaded after the Level 2 files, so that every unit named here exists. */
(function () {
  var TIDY = 'Code that works can still be hard to read, and hard to change. Tidying it without changing what it does is called refactoring, and programmers do it every day.\n\nThe rule is the same as for hunting bugs: change one thing, run it, and check that the result hasn’t moved.\n\nEach task here starts with something that already gives the right result. The job is to say it once, and say it clearly, and to keep it right.';
  var TQ = { t: 'choice', q: 'You’ve tidied something that worked. How do you know that it still does the same thing?',
    opts: ['Run it, and compare the result with before', 'It’s shorter now, so it must be right', 'Count the lines a second time', 'Check that the layout looks neat'], a: 0,
    why: 'The result is the only proof. That’s why you run it after every change, and not once at the end.' };
  var SAME = 'Change one thing, run it, and check that the result is the same as before.';
  var HOW = 'By now you’ve hunted bugs that came two or three at a time. These come in longer work, and more of them are the quiet kind: nothing fails, and the answer is wrong.\n\nThe method hasn’t changed. Run it, and read what comes back. Fix one thing, and run it again. When nothing complains, check a result by hand.';
  var NUDGE = 'One bug at a time. Run it, fix what you’re shown, and run it again.';

  /* ── SQL ── */
  COURSE_SQL.units[5].lessons.push({ id: 's6lt', title: 'Tidy up: say it once', blurb: 'Shorter queries, same answers', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY },
    TQ,
    { t: 'choice', q: 'Why is `genre IN (\'Puzzle\', \'Racing\')` better than two tests joined with `OR`?',
      opts: ['One list is easier to read, and to add to', 'It runs on more kinds of database', 'It finds more rows than OR does', 'OR can only join two tests'], a: 0,
      why: 'Both give the same rows. The list says “one of these” in one place, and a fourth genre is one more word.' },
    { t: 'code', long: true, q: 'This query is right, and long-winded. Three tests on the genre can be one list, and two tests on the price can be one range. Get it down to 5 lines or fewer, with the same rows.',
      starter: 'SELECT title, genre, price\nFROM games\nWHERE (genre = \'Puzzle\'\n   OR genre = \'Racing\'\n   OR genre = \'Action\')\n  AND price >= 10\n  AND price <= 25\nORDER BY title;\n',
      expect: 'title       | genre  | price\nCastle Keys | Puzzle | 12\nMoon Miner  | Puzzle | 10\nSky Racer   | Racing | 25\nTurbo Lane  | Racing | 15',
      maxLines: 5, mustNot: [[/\bOR\b/i, 'Three tests on the same column can be one list. `IN` takes the place of every `OR`.']],
      must: [[/\bBETWEEN\b/i, 'The two tests on the price make a range. `BETWEEN` says it in one.']],
      nudge: SAME,
      hint: 'A list is `genre IN (\'Puzzle\', \'Racing\', \'Action\')`. A range is `price BETWEEN 10 AND 25`, and it includes both ends.',
      sol: 'SELECT title, genre, price\nFROM games\nWHERE genre IN (\'Puzzle\', \'Racing\', \'Action\')\n  AND price BETWEEN 10 AND 25\nORDER BY title;' },
    { t: 'code', long: true, q: 'These four queries count one genre each, and somebody has to know the genres to write them. Replace them with one query that shows every genre beside its count, in a column called games, in order of genre. Use 4 lines or fewer.',
      starter: 'SELECT COUNT(*) AS games FROM games\nWHERE genre = \'Action\';\nSELECT COUNT(*) AS games FROM games\nWHERE genre = \'Adventure\';\nSELECT COUNT(*) AS games FROM games\nWHERE genre = \'Puzzle\';\nSELECT COUNT(*) AS games FROM games\nWHERE genre = \'Racing\';\n',
      expect: 'genre     | games\nAction    | 1\nAdventure | 2\nPuzzle    | 3\nRacing    | 2',
      maxLines: 4, mustNot: [[/\bWHERE\b/i, 'No genre needs naming. Group the rows by genre, and the database finds the genres for you.']],
      nudge: SAME,
      hint: 'Select `genre` and `COUNT(*) AS games`, then `GROUP BY genre`, then `ORDER BY genre`. One row comes back for each genre there is.',
      sol: 'SELECT genre, COUNT(*) AS games\nFROM games\nGROUP BY genre\nORDER BY genre;',
      why: 'The four queries knew the genres by heart. The grouped one asks the data, so a fifth genre appears by itself.' }
  ] });

  /* ── HTML & CSS ── */
  COURSE_WEB.units[5].lessons.push({ id: 'w6lt', title: 'Tidy up: say it once', blurb: 'One rule where there were four', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY + '\n\nOn a web page, the commonest mess is the same style written in several places. Change your mind about a colour, and you have to find every copy.' },
    TQ,
    { t: 'choice', q: 'The same colour is written into twelve rules. What’s the cost?',
      opts: ['A change of colour means twelve edits, and one gets missed', 'The page takes twelve times as long to load', 'Browsers only read the first ten rules', 'Nothing: it’s how CSS is meant to be written'], a: 0,
      why: 'Repetition isn’t slow. It’s fragile. One class, or one variable, means one place to change.' },
    { t: 'code', long: true, q: 'Three paragraphs carry the same style, written out three times. Move it into one class called item, in a style block, and put that class on the three paragraphs. The page should look the same, with no `style` attribute left.',
      starter: '<p style="color: teal; font-weight: bold;">Tea</p>\n<p style="color: teal; font-weight: bold;">Jam</p>\n<p style="color: teal; font-weight: bold;">Milk</p>\n<p>Scones are sold out</p>\n',
      mustNot: [[/style\s*=/i, 'There’s still a `style` attribute on a tag. Move the styling into the class, and give the tag `class="item"`.']],
      dom: [{ sel: 'p.item', count: 3, msg: 'Three paragraphs should have the class item.' },
        { sel: 'p.item', css: { color: 'teal', 'font-weight': '700' }, msg: 'The class item should make its text teal and bold.' },
        { sel: 'p:last-of-type', text: 'Scones are sold out', msg: 'Keep the last paragraph, and its words, as they are.' },
        { sel: 'p:last-of-type', css: { 'font-weight': '400' }, msg: 'The last paragraph shouldn’t be bold. Give the class to the first three only.' }],
      nudge: SAME,
      hint: 'In a style block, write `.item { color: teal; font-weight: bold; }`. Then each of the three opening tags becomes `<p class="item">`.',
      sol: '<style>\n  .item { color: teal; font-weight: bold; }\n</style>\n<p class="item">Tea</p>\n<p class="item">Jam</p>\n<p class="item">Milk</p>\n<p>Scones are sold out</p>' },
    { t: 'code', long: true, q: 'The word navy is written four times, and three rules say the same thing. Define the colour once, as a variable called --brand on :root. Then give h1, h2 and .lead one shared rule. The page should look the same.',
      starter: '<style>\n  h1 { color: navy; font-family: sans-serif; }\n  h2 { color: navy; font-family: sans-serif; }\n  .lead { color: navy; font-family: sans-serif; }\n  .btn { background-color: navy; color: white; }\n</style>\n<h1>Loop</h1>\n<h2>Learn to code</h2>\n<p class="lead">Five minutes a day.</p>\n<button class="btn">Start</button>\n',
      maxLines: 9, must: [[/--brand\s*:/, 'Define the colour once: `:root { --brand: navy; }`.'], [/var\(\s*--brand\s*\)/, 'Use the variable where the colour is wanted: `var(--brand)`.']],
      mustNot: [[/navy[\s\S]*navy/i, 'The word navy should appear once, where the variable is defined. Everywhere else, use `var(--brand)`.']],
      dom: [{ sel: 'h1', css: { color: 'navy' }, msg: 'The main heading should still be navy.' }, { sel: 'h2', css: { color: 'navy' }, msg: 'The second heading should still be navy.' },
        { sel: '.lead', css: { color: 'navy' }, msg: 'The lead paragraph should still be navy.' },
        { sel: '.btn', css: { 'background-color': 'navy', color: 'white' }, msg: 'The button should still be navy, with white text.' },
        { sel: 'h1', text: 'Loop', msg: 'Keep the page’s words as they are.' }],
      nudge: SAME,
      hint: 'Start with `:root { --brand: navy; }`. Several selectors can share a rule when they’re separated by commas: `h1, h2, .lead { color: var(--brand); font-family: sans-serif; }`. The button’s background uses the variable too.',
      sol: '<style>\n  :root { --brand: navy; }\n  h1, h2, .lead { color: var(--brand); font-family: sans-serif; }\n  .btn { background-color: var(--brand); color: white; }\n</style>\n<h1>Loop</h1>\n<h2>Learn to code</h2>\n<p class="lead">Five minutes a day.</p>\n<button class="btn">Start</button>',
      why: 'To change the brand colour now is to change one word. Before, it was four, and a fifth would have crept in somewhere.' }
  ] });

  /* ── React ── */
  COURSE_REACT.units[5].lessons.push({ id: 'r6lt', title: 'Tidy up: say it once', blurb: 'Data in an array, not in the tags', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY + '\n\nIn React, the commonest mess is the same tags typed out again and again with different words in them. The words are data. Put them in an array, and let `map` write the tags.' },
    TQ,
    { t: 'choice', q: 'A menu is typed out as ten list items, one for each dish. What’s the tidier shape?',
      opts: ['An array of dishes, drawn with `map`', 'Ten components, one for each dish', 'One long string with ten line breaks', 'Ten pieces of state'], a: 0,
      why: 'The tags are the same each time, and only the data differs. With an array, an eleventh dish is one more item, and the tags don’t change.' },
    { t: 'code', long: true, q: 'The menu is typed out line by line. Put the dishes in an array of objects, each with a name and a price, and draw the list with `map`. The page should look the same, with one `<li>` in the code.',
      starter: 'export default function App() {\n  return (\n    <ul>\n      <li className="dish">Soup: £4</li>\n      <li className="dish">Pie: £7</li>\n      <li className="dish">Cake: £3</li>\n      <li className="dish">Tea: £2</li>\n    </ul>\n  );\n}\n',
      must: [[/\.map\s*\(/, 'Draw the list with `map`, so that each dish in the array becomes a list item.']],
      mustNot: [[/<li[\s\S]*<li/, 'There should be one `<li>` in the code. `map` writes it once for each dish.']],
      flow: [{ dom: [{ sel: 'li.dish', count: 4, msg: 'There should still be four list items with the class dish.' }, { sel: 'li:first-child', text: 'Soup: £4', msg: 'The first item should still say Soup: £4.' },
        { sel: 'li:nth-child(2)', text: 'Pie: £7', msg: 'The second item should still say Pie: £7.' }, { sel: 'li:last-child', text: 'Tea: £2', msg: 'The last item should still say Tea: £2.' }] }],
      nudge: SAME,
      hint: 'Above the component: `const dishes = [{ name: "Soup", price: 4 }, …];`. Inside the ul: `{dishes.map((d) => <li className="dish" key={d.name}>{d.name}: £{d.price}</li>)}`.',
      sol: 'const dishes = [\n  { name: "Soup", price: 4 },\n  { name: "Pie", price: 7 },\n  { name: "Cake", price: 3 },\n  { name: "Tea", price: 2 },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {dishes.map((d) => (\n        <li className="dish" key={d.name}>{d.name}: £{d.price}</li>\n      ))}\n    </ul>\n  );\n}' },
    { t: 'code', long: true, q: 'Three functions do one job with a different letter each, and three buttons are typed out by hand. Draw the buttons from an array with `map`, and let each one set the size itself. It should work as before, in 14 lines or fewer.',
      starter: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [size, setSize] = useState("M");\n\n  function pickS() {\n    setSize("S");\n  }\n  function pickM() {\n    setSize("M");\n  }\n  function pickL() {\n    setSize("L");\n  }\n\n  return (\n    <main>\n      <button onClick={pickS}>S</button>\n      <button onClick={pickM}>M</button>\n      <button onClick={pickL}>L</button>\n      <p className="size">Size: {size}</p>\n    </main>\n  );\n}\n',
      maxLines: 14, must: [[/\.map\s*\(/, 'Draw the three buttons with `map`, from an array of the three letters.']],
      mustNot: [[/function\s+pick/, 'The three `pick` functions can go. A button can set the size itself: `onClick={() => setSize(s)}`.']],
      flow: [{ dom: [{ sel: 'button', count: 3, msg: 'There should still be three buttons.' }, { sel: '.size', text: 'Size: M', msg: 'It should still start on Size: M.' }] },
        { click: 'button' }, { dom: [{ sel: '.size', text: 'Size: S', msg: 'Pressing the first button should still give Size: S.' }] },
        { click: 'button', nth: 2 }, { dom: [{ sel: '.size', text: 'Size: L', msg: 'Pressing the third button should still give Size: L.' }] },
        { click: 'button', nth: 1 }, { dom: [{ sel: '.size', text: 'Size: M', msg: 'Pressing the second button should still give Size: M.' }, { sel: 'button:nth-of-type(2)', text: 'M', msg: 'The buttons should still say S, M and L, in that order.' }] }],
      nudge: SAME,
      hint: 'Inside main: `{["S", "M", "L"].map((s) => <button key={s} onClick={() => setSize(s)}>{s}</button>)}`. The arrow function passes the letter, so no named function is needed.',
      sol: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [size, setSize] = useState("M");\n  return (\n    <main>\n      {["S", "M", "L"].map((s) => (\n        <button key={s} onClick={() => setSize(s)}>{s}</button>\n      ))}\n      <p className="size">Size: {size}</p>\n    </main>\n  );\n}',
      why: 'An extra-large size is now two more characters in an array. Before, it was a new function and a new button, and two chances to mistype.' }
  ] });

  /* ── Cloudflare ── */
  COURSE_CF.units[5].lessons.push({ id: 'c6lt', title: 'Tidy up: say it once', blurb: 'One check, one way to answer', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY + '\n\nIn a Worker, the commonest mess is the same few lines pasted into every route. It works until one copy is changed and the others aren’t.' },
    TQ,
    { t: 'choice', q: 'Five routes each begin with the same check of a token. Where should that check live?',
      opts: ['Once, before any route is looked at', 'In each route, so that none is forgotten', 'In the last route only', 'In a comment, as a reminder'], a: 0,
      why: 'A check written once can’t be left out of a sixth route by mistake. It runs before the routes, whatever they are.' },
    { t: 'code', long: true, q: 'Every answer here is built the long way, and each route repeats the last. Keep the two items in one object, look the path up in it, and answer with `Response.json`. The responses should stay the same, in 14 lines or fewer.',
      starter: 'export default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    if (url.pathname === "/tea") {\n      return new Response(\n        JSON.stringify({ name: "Tea", price: 3 }),\n        { headers: { "Content-Type": "application/json" } });\n    }\n    if (url.pathname === "/jam") {\n      return new Response(\n        JSON.stringify({ name: "Jam", price: 2 }),\n        { headers: { "Content-Type": "application/json" } });\n    }\n    return new Response(\n      JSON.stringify({ error: "Not found" }),\n      { status: 404,\n        headers: { "Content-Type": "application/json" } });\n  },\n};\n',
      reqs: ['GET /tea', 'GET /jam', 'GET /milk'], types: true,
      maxLines: 14, mustNot: [[/JSON\.stringify/, '`Response.json` turns an object into JSON and sets the header for you, so `JSON.stringify` can go.']],
      nudge: SAME,
      hint: 'Above the Worker: `const items = { "/tea": { name: "Tea", price: 3 }, "/jam": { name: "Jam", price: 2 } };`. Inside it, `const item = items[url.pathname];`. If there is one, `return Response.json(item);`. Otherwise return the error, with its status.',
      sol: 'const items = {\n  "/tea": { name: "Tea", price: 3 },\n  "/jam": { name: "Jam", price: 2 },\n};\n\nexport default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    const item = items[url.pathname];\n    if (item) {\n      return Response.json(item);\n    }\n    return Response.json({ error: "Not found" }, { status: 404 });\n  },\n};' },
    { t: 'code', long: true, q: 'Three routes each begin with the same check of the token. Do the check once, before any route is looked at, so that every path needs the token. The responses to these requests should stay the same, in 19 lines or fewer.',
      vars: { API_TOKEN: 'tea-4821' }, alt: { vars: { API_TOKEN: 'leaf-9000' }, msg: 'That works for one token, and not when the secret changes. Compare the header with `env.API_TOKEN`.' },
      starter: 'export default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    if (url.pathname === "/add") {\n      const auth = request.headers.get("Authorization");\n      if (auth !== "Bearer " + env.API_TOKEN) {\n        return Response.json({ error: "Sign in first" }, { status: 401 });\n      }\n      return Response.json({ done: "added" });\n    }\n    if (url.pathname === "/remove") {\n      const auth = request.headers.get("Authorization");\n      if (auth !== "Bearer " + env.API_TOKEN) {\n        return Response.json({ error: "Sign in first" }, { status: 401 });\n      }\n      return Response.json({ done: "removed" });\n    }\n    if (url.pathname === "/clear") {\n      const auth = request.headers.get("Authorization");\n      if (auth !== "Bearer " + env.API_TOKEN) {\n        return Response.json({ error: "Sign in first" }, { status: 401 });\n      }\n      return Response.json({ done: "cleared" });\n    }\n    return Response.json({ error: "Not found" }, { status: 404 });\n  },\n};\n',
      reqs: [{ method: 'GET', path: '/add', headers: { Authorization: 'Bearer tea-4821' } }, 'GET /remove', { method: 'GET', path: '/clear', headers: { Authorization: 'Bearer guess' } },
        { method: 'GET', path: '/clear', headers: { Authorization: 'Bearer tea-4821' } }, { method: 'GET', path: '/other', headers: { Authorization: 'Bearer tea-4821' } }],
      maxLines: 19, mustNot: [[/headers\.get[\s\S]*headers\.get/, 'The header should be read once, before any route is looked at.']],
      nudge: SAME,
      hint: 'Move the two lines that read and test the header to the top, straight after `url` is made. Then each route is left with a single `return`.',
      sol: 'export default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    const auth = request.headers.get("Authorization");\n    if (auth !== "Bearer " + env.API_TOKEN) {\n      return Response.json({ error: "Sign in first" }, { status: 401 });\n    }\n    if (url.pathname === "/add") {\n      return Response.json({ done: "added" });\n    }\n    if (url.pathname === "/remove") {\n      return Response.json({ done: "removed" });\n    }\n    if (url.pathname === "/clear") {\n      return Response.json({ done: "cleared" });\n    }\n    return Response.json({ error: "Not found" }, { status: 404 });\n  },\n};',
      why: 'A fourth route added to the tidy version is protected without anyone remembering to protect it. That’s what one check, in one place, buys.' }
  ] });

  /* ── Linux ── */
  COURSE_LINUX.units[5].lessons.push({ id: 'lx6lt', title: 'Tidy up: let the shell do it', blurb: 'Loops and pipes for copy and paste', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY + '\n\nIn a script, the commonest mess is one command pasted again for every file, and temporary files made only to be read once and deleted. A loop cures the first, and a pipe cures the second.' },
    TQ,
    { t: 'choice', q: 'A script copies three logs with three `cp` lines. A fourth log is added to the folder. What happens?',
      opts: ['The fourth is missed, until someone edits the script', 'The script copies it without being asked', 'The script stops with an error', 'The first three are copied twice'], a: 0,
      why: 'A list typed into a script goes out of date. A loop over `logs/*.log` asks the folder what’s there each time it runs.' },
    { t: 'code', long: true, q: 'This makes a spare copy of each log and says how many it made, and it only knows about three logs. Rewrite it with a loop, and a count that the loop keeps, so that it’s right however many logs there are.',
      setup: L2_LOGS, alt: `echo "10:00 INFO started" > logs/api.log`, show: true,
      starter: `cp logs/web.log logs/web.log.bak\ncp logs/db.log logs/db.log.bak\ncp logs/mail.log logs/mail.log.bak\necho "3 logs copied"\n`,
      must: [[/\bfor\b[\s\S]*\bdone\b/, 'Use a `for` loop over the logs, so that the script doesn’t need to know their names.']],
      mustNot: [[/web\.log|db\.log|mail\.log/, 'No log needs naming. `logs/*.log` stands for all of them.']],
      nudge: SAME,
      hint: 'Start a count with `n=0`. Loop with `for f in logs/*.log; do`, and inside it copy `"$f"` to `"$f.bak"` and add one with `n=$((n + 1))`. After `done`, `echo "$n logs copied"`.',
      sol: `n=0\nfor f in logs/*.log; do\n  cp "$f" "$f.bak"\n  n=$((n + 1))\ndone\necho "$n logs copied"` },
    { t: 'code', long: true, q: 'This prints the names of the north team in alphabetical order. On the way it makes four files, and then has to delete them. Do the same in one line, with pipes, and no files at all.',
      setup: L2_SALES, alt: `echo "Abe,north,60" >> sales.csv`,
      starter: `cat sales.csv > all.txt\ngrep north all.txt > north.txt\ncat north.txt | cut -d, -f1 > names.txt\nsort names.txt > sorted.txt\ncat sorted.txt\nrm all.txt north.txt names.txt sorted.txt\n`,
      maxLines: 1, mustNot: [[/>/, 'No files are needed. A pipe hands the output of one command straight to the next.']],
      nudge: SAME,
      hint: '`grep` can read sales.csv itself, so the first `cat` isn’t needed. Then pipe its lines to `cut -d, -f1`, and pipe those to `sort`.',
      sol: `grep north sales.csv | cut -d, -f1 | sort`,
      why: 'Six lines and four files became one line and none. Nothing is left behind if it stops half-way, and there are no names to clash with someone else’s.' }
  ] });

  /* ── SQL Server ── */
  COURSE_TSQL.units[5].lessons.push({ id: 't6lt', title: 'Tidy up: ask for all of it', blurb: 'Sets for loops, procedures for copies', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: TIDY + '\n\nIn T-SQL, the commonest mess is a loop that fetches one row at a time, written by someone who was thinking in another language. The database is built to answer for every row at once.' },
    TQ,
    { t: 'choice', q: 'A script adds up a column with a `WHILE` loop, one row each time round. What’s the tidier way?',
      opts: ['Ask for the `SUM` of the column, in one query', 'A faster loop, with fewer variables', 'A temporary table for each row', 'Two loops, one inside the other'], a: 0,
      why: 'A query describes the answer, and the database works out how to get it. One statement replaces the loop, its counter and its variables.' },
    { t: 'code', long: true, q: 'This adds up the price of every game, one row at a time. It only works while the ids run from 1 to 8 with no gaps. Get the same total with one query and no loop, in 4 lines or fewer.',
      starter: `DECLARE @id INT = 1;\nDECLARE @total INT = 0;\nDECLARE @price INT;\n\nWHILE @id <= 8\nBEGIN\n  SELECT @price = price FROM games WHERE id = @id;\n  SET @total = @total + @price;\n  SET @id = @id + 1;\nEND\n\nPRINT CONCAT('Total: ', @total);\n`,
      maxLines: 4, mustNot: [[/\bWHILE\b/i, 'No loop is needed. `SUM(price)` adds up every row in one query.']],
      nudge: SAME,
      hint: 'Keep `@total`, and fill it with `SELECT @total = SUM(price) FROM games;`. The counter and `@price` can go, and so can the loop.',
      sol: `DECLARE @total INT;\nSELECT @total = SUM(price) FROM games;\nPRINT CONCAT('Total: ', @total);` },
    { t: 'code', long: true, q: 'The same query is written three times, with a different genre each time. Write it once, in a procedure called CountGenre that takes @genre, and run the procedure three times. The three results should stay the same.',
      starter: `SELECT COUNT(*) AS games FROM games WHERE genre = 'Puzzle';\nSELECT COUNT(*) AS games FROM games WHERE genre = 'Racing';\nSELECT COUNT(*) AS games FROM games WHERE genre = 'Action';\n`,
      must: [[/create\s+proc(edure)?\s+CountGenre\b/i, 'Put the query in a procedure: `CREATE PROCEDURE CountGenre`, with `@genre NVARCHAR(50)` as its parameter.']],
      mustNot: [[/from\s+games[\s\S]*from\s+games/i, 'The query should be written once, inside the procedure. Each run is then one `EXEC` line.']],
      nudge: SAME,
      hint: '`CREATE PROCEDURE CountGenre`, then `@genre NVARCHAR(50)`, `AS`, and the query between `BEGIN` and `END`, with `genre = @genre`. After `GO`, run it three times: `EXEC CountGenre \'Puzzle\';` and so on.',
      sol: `CREATE PROCEDURE CountGenre\n  @genre NVARCHAR(50)\nAS\nBEGIN\n  SELECT COUNT(*) AS games FROM games WHERE genre = @genre;\nEND;\nGO\n\nEXEC CountGenre 'Puzzle';\nEXEC CountGenre 'Racing';\nEXEC CountGenre 'Action';`,
      why: 'This version is longer, and better. If the count ever has to leave out unreleased games, there’s one query to change, and every caller gets the fix.' }
  ] });

  /* ── Excel ── */
  COURSE_XL.units[6].lessons.push({ id: 'x7lt', title: 'Tidy up: the shorter formula', blurb: 'Formulas the next person can read', hard: 'tidy', steps: [
    { t: 'learn', h: 'Working isn’t finished', md: 'A formula that gives the right number can still be hard to read, and easy to break. Someone inserts a row, and a sum written cell by cell quietly leaves it out.\n\nTidying a formula means saying the same thing with the function that was made for it. The rule is the one for hunting bugs: change one thing, and check that the answer hasn’t moved.\n\nEach task here starts with a formula that’s already right.' },
    TQ,
    { t: 'choice', q: 'A total is written as `=B2+B3+B4+B5`. A row is inserted in the middle. What happens?',
      opts: ['The new row is left out of the total, with no warning', 'Excel adds the new cell to the formula', 'The formula shows an error code', 'The total doubles'], a: 0,
      why: 'A list of single cells only ever means those cells. A range, as in `SUM(B2:B5)`, stretches when a row is inserted inside it.' },
    { t: 'code', long: true, q: 'B7 adds up the five sales one cell at a time. Write it the way that survives a new row: with one function, and one range.',
      sheet: [['Rep', 'Sales'], ['Ann', 120], ['Bo', 80], ['Cy', 200], ['Di', 45], ['Eli', 150], ['Total']],
      cell: 'B7', starter: '=B2+B3+B4+B5+B6',
      mustNot: [[/\+/, 'No plus signs are needed. One function adds up a whole range.']],
      nudge: 'Change one thing, and check that the cell still shows the same number.',
      hint: '`SUM` takes a range, written as its first and last cells with a colon between: `SUM(B2:B6)`.',
      sol: '=SUM(B2:B6)' },
    { t: 'code', long: true, q: 'C2 gives each mark a grade, with one `IF` inside another inside another. It’s copied down to C5. Write it with a single function that takes the tests in order, and keep every grade the same.',
      sheet: [['Name', 'Mark', 'Grade'], ['Ann', 82], ['Bo', 55], ['Cy', 40], ['Di', 31]],
      fill: ['C2', 'C3', 'C4', 'C5'], starter: '=IF(B2>=70, "A", IF(B2>=50, "B", IF(B2>=40, "C", "Fail")))',
      vary: [[['Name', 'Mark', 'Grade'], ['Ann', 70], ['Bo', 49], ['Cy', 50], ['Di', 39]]],
      must: [[/\bIFS\s*\(/i, '`IFS` takes pairs of a test and an answer, in order, in one set of brackets.']],
      mustNot: [[/\bIF\s*\(/i, 'There’s still a plain `IF` in there. `IFS` replaces all three.']],
      nudge: 'Change one thing, and check that every cell still shows the same grade.',
      hint: '`IFS(B2>=70, "A", B2>=50, "B", B2>=40, "C", TRUE, "Fail")`. The last pair, `TRUE` and its answer, catches whatever is left.',
      sol: '=IFS(B2>=70, "A", B2>=50, "B", B2>=40, "C", TRUE, "Fail")',
      why: 'Three closing brackets in a row are where nested formulas go wrong. `IFS` has one pair, and reads from left to right like the rule it describes.' }
  ] });

  /* ── SQL: a second bug hunt, at Level 3 ── */
  COURSE_SQL.units[11].lessons.push({ id: 's12lh', title: 'Bug hunt: the report nobody checked', blurb: 'Quiet faults in bigger queries', hard: 'hunt', steps: [
    { t: 'learn', h: 'The quiet kind', md: HOW + '\n\nIn a longer query, look at each layer by itself. Run the inner step alone, and see whether its rows are what the outer step expects.' },
    { t: 'choice', q: 'A query built from a named step gives the wrong answer. What’s a good first move?',
      opts: ['Run the step’s own query, and look at its rows', 'Rewrite the whole query from memory', 'Add `DISTINCT` to the last line', 'Sort the result another way'], a: 0,
      why: 'A layered query is only as right as its first layer. Looking at the rows in the middle shows which layer went wrong.' },
    { t: 'choice', q: 'A script changes some prices and then shows the old ones. No error appeared. What should you suspect?',
      opts: ['The change was undone, or it matched no rows', 'The database is running slowly', 'The table has too many columns', 'The screen needs refreshing'], a: 0,
      why: 'An `UPDATE` that matches nothing is not an error, and neither is a `ROLLBACK`. Both leave the data as it was, without a word.' },
    { t: 'fix', long: true, q: 'This should show the dearest game in each genre, among the games that have a studio: the genre, title, price and studio name, in order of genre. It shows one row, and that row is wrong. There are three bugs.',
      starter: 'WITH ranked AS (\n  SELECT g.genre, g.title, g.price,\n    s.name AS studio,\n    ROW_NUMBER() OVER (\n      ORDER BY g.price) AS place\n  FROM games AS g\n  JOIN studios AS s ON s.id = g.id\n)\nSELECT genre, title, price, studio\nFROM ranked\nWHERE place = 1\nORDER BY genre;\n',
      expect: 'genre     | title       | price | studio\nAction    | Iron Tide   | 30    | Kumo Works\nAdventure | Pixel Quest | 20    | Northlight\nPuzzle    | Castle Keys | 12    | Northlight\nRacing    | Sky Racer   | 25    | Red Barn',
      nudge: NUDGE,
      hint: 'Run the inner query by itself. Each game names its studio in `studio_id`, and the join compares the wrong column. The ranking never starts again, because it has no `PARTITION BY g.genre`. And place 1 goes to the cheapest, because the order isn’t `DESC`.',
      sol: 'WITH ranked AS (\n  SELECT g.genre, g.title, g.price,\n    s.name AS studio,\n    ROW_NUMBER() OVER (\n      PARTITION BY g.genre\n      ORDER BY g.price DESC) AS place\n  FROM games AS g\n  JOIN studios AS s ON s.id = g.studio_id\n)\nSELECT genre, title, price, studio\nFROM ranked\nWHERE place = 1\nORDER BY genre;' },
    { t: 'fix', long: true, q: 'This should add 2 to the price of every game made by the studio in Japan, for good, and then show those games with their new prices, in order of title. It stops with an error, and that’s only the first of three bugs.',
      starter: 'BEGIN;\nUPDATE games SET price + 2\nWHERE studio_id = (\n  SELECT id FROM studios\n  WHERE country = \'japan\');\nROLLBACK;\nSELECT title, price FROM games\nWHERE studio_id = 2\nORDER BY title;\n',
      expect: 'title       | price\nIron Tide   | 32\nMoon Miner  | 12\nNight Shift | 20',
      nudge: NUDGE,
      hint: '`SET` needs to say which column gets the new value: `SET price = price + 2`. Then nothing changes, twice over. Text is compared exactly, and the table says `Japan` with a capital. And `ROLLBACK` throws the change away, where `COMMIT` keeps it.',
      sol: 'BEGIN;\nUPDATE games SET price = price + 2\nWHERE studio_id = (\n  SELECT id FROM studios\n  WHERE country = \'Japan\');\nCOMMIT;\nSELECT title, price FROM games\nWHERE studio_id = 2\nORDER BY title;',
      why: 'One bug stopped the script. The other two let it finish, and report prices that had never moved. A change isn’t made until you’ve looked at the data afterwards.' }
  ] });

  /* ── HTML & CSS: a second bug hunt, at Level 3 ── */
  COURSE_WEB.units[11].lessons.push({ id: 'w12lh', title: 'Bug hunt: names that don’t match', blurb: 'Layouts and forms that half work', hard: 'hunt', steps: [
    { t: 'learn', h: 'The quiet kind', md: 'By now you’ve mended pages with two or three faults. These are bigger, and every fault in them is quiet: a browser never complains about HTML or CSS.\n\nMost of them come down to two names that should match and don’t. A class in the HTML and the selector in the CSS. A label’s `for` and an input’s `id`. A property and its spelling.\n\nSo when a rule does nothing, read both ends of the link, letter by letter. Fix one, and look at the preview again.' },
    { t: 'choice', q: 'A flex rule is written correctly, and the boxes still sit in a column. What’s the likeliest cause?',
      opts: ['The rule’s selector doesn’t match the parent’s class', 'Flex only works on three boxes or fewer', 'The boxes need a width before they’ll move', 'The style block is too long'], a: 0,
      why: 'A rule that’s right and matches nothing does nothing. Compare the selector with the class on the element, one letter at a time.' },
    { t: 'choice', q: 'Tapping a label doesn’t put the cursor in its box. What links the two?',
      opts: ['The label’s `for` must equal the input’s `id`', 'The label must come after the input', 'Both need the same class', 'The input needs a `name` that matches'], a: 0,
      why: '`for` on the label and `id` on the input have to be the same word. Screen readers use the link too, to say what the box is for.' },
    { t: 'fix', long: true, q: 'The three cards should sit in a row and share the width. The middle card should have a teal border. And the Sale badge should sit in the top right corner of the first card. None of the three is happening. There are three bugs.',
      starter: '<style>\n  .row { display: flex; gap: 8px; }\n  .card { flex: 1; padding: 12px; border: 2px solid grey; }\n  .card:nth-child(2) { border-colour: teal; }\n  .badge { position: absolute; top: 4px; right: 4px; }\n</style>\n<div class="rows">\n  <div class="card">Tea <span class="badge">Sale</span></div>\n  <div class="card">Jam</div>\n  <div class="card">Milk</div>\n</div>\n',
      dom: [{ sel: 'div:has(> .card)', css: { display: 'flex' }, msg: 'The cards should sit in a row, and they’re stacked. The flex rule is right. Compare its selector with the class on the outer div.' },
        { sel: '.card:nth-child(2)', css: { 'border-top-color': 'teal' }, msg: 'The middle card’s border should be teal. Check how the property is spelt: CSS uses American spelling.' },
        { sel: '.card:first-child', css: { position: 'relative' }, msg: 'The badge is placed against the whole page, not its card. An absolute element measures from the nearest parent that has `position: relative`.' },
        { sel: '.badge', css: { position: 'absolute' }, msg: 'Keep the badge’s own positioning as it is.' },
        { sel: '.card', count: 3, msg: 'Keep all three cards.' }],
      nudge: 'One fault at a time. Fix what looks wrong in the preview, and look again.',
      hint: 'The outer div’s class is `rows`, and the rule is for `.row`: make them the same. The property is `border-color`. And give `.card` the line `position: relative`, so that the badge measures from its own card.',
      sol: '<style>\n  .row { display: flex; gap: 8px; }\n  .card { flex: 1; padding: 12px; border: 2px solid grey; position: relative; }\n  .card:nth-child(2) { border-color: teal; }\n  .badge { position: absolute; top: 4px; right: 4px; }\n</style>\n<div class="row">\n  <div class="card">Tea <span class="badge">Sale</span></div>\n  <div class="card">Jam</div>\n  <div class="card">Milk</div>\n</div>' },
    { t: 'fix', long: true, q: 'This sign-up form should have a label linked to its box, a box that only accepts an email address, and a teal button with white text. It looks nearly right, and three things are wrong. Each is a name that doesn’t match.',
      starter: '<style>\n  .btn { background-color: teal; color: white; padding: 8px 16px; }\n</style>\n<form>\n  <label for="mail">Email</label>\n  <input id="email" type="emial" required>\n  <button class="button">Join</button>\n</form>\n',
      dom: [{ sel: 'label[for="email"]', count: 1, msg: 'The label isn’t linked to the box. Its `for` has to be the same word as the input’s `id`.' },
        { sel: 'input#email[type="email"]', count: 1, msg: 'The box should only accept an email address. Look closely at the spelling of its type: a browser treats a type it doesn’t know as plain text.' },
        { sel: 'input#email[required]', count: 1, msg: 'Keep the box required.' },
        { sel: 'button', css: { 'background-color': 'teal', color: 'white' }, msg: 'The button should be teal, with white text. The rule is right, and it isn’t reaching the button: compare the class in the rule with the class on the tag.' },
        { sel: 'button', text: 'Join', msg: 'Keep the button’s word as it is.' }],
      nudge: 'One fault at a time. Fix what looks wrong in the preview, and look again.',
      hint: 'The label says `for="mail"`, and the box is called `email`. The type is spelt `email`. And the rule is for `.btn`, where the button’s class is `button`: change one to match the other.',
      sol: '<style>\n  .btn { background-color: teal; color: white; padding: 8px 16px; }\n</style>\n<form>\n  <label for="email">Email</label>\n  <input id="email" type="email" required>\n  <button class="btn">Join</button>\n</form>',
      why: 'Three faults, three pairs of names that didn’t match, and not one error message. On a web page, a mismatch is never reported. It’s simply ignored.' }
  ] });
})();
