/* Open-ended projects: a brief and a checklist in place of fixed stages. There is no single right answer.
   Each 'open' step has checks (see stepOpen in app.js) and one model answer, `sol`, which the tests use and which is offered after a few tries.
   Loaded after ext-projects.js, so that a course's guided project comes first, and before ext-rbridge.js. */
(function () {
  var HOW = '\n\nThere’s no single right answer. Write it your own way, press Check my project as often as you like, and watch the list fill in. Nothing is marked wrong along the way. When every box is ticked, your project is saved to the Playground.';
  var add = function (course, unit, lesson) { lesson.build = true; lesson.open = true; course.units[unit].lessons.push(lesson); };

  add(COURSE_PY, 7, { id: 'u8lp', title: 'Project: your own quiz', blurb: 'An open brief: build it your way', steps: [
    { t: 'learn', h: 'Your turn to design',
      md: 'The expense tracker told you what to write at each stage. This project doesn’t. You get a brief and a checklist, and the design is yours: the subject, the questions, the names of your variables, how the output looks.' + HOW },
    { t: 'open', q: 'Build a quiz on any subject you like',
      md: 'Keep the questions in a list of dictionaries, each with a question and its answer. Write one function that marks a set of answers, and one that gives a verdict. Then show the questions, and the score for a set of answers of your choosing.\n\nThe checklist tests your functions with answers of its own, so they have to work for any answers, and not only yours.',
      starter: '# A quiz about ...\nquestions = [\n]\n',
      checks: [
        { text: 'A list called `questions`, with at least three questions in it', tip: 'Start with `questions = [ ]`, and put three or more dictionaries inside it.', probe: 'print(len(questions) >= 3)', want: 'True' },
        { text: 'Each question is a dictionary with the keys `"q"` and `"a"`', tip: 'Each one should look like `{"q": "Capital of France?", "a": "Paris"}`.', probe: 'print(all("q" in x and "a" in x for x in questions))', want: 'True' },
        { text: 'A function `mark(given)` that takes a list of answers and returns how many are right', tip: 'Loop over the positions with `range(len(questions))`, and count where `given[i]` equals `questions[i]["a"]`. Return the count.', re: /def\s+mark\s*\(/, probe: 'print(mark([x["a"] for x in questions]) == len(questions), mark(["?" + str(x["a"]) for x in questions]))', want: 'True 0' },
        { text: 'A function `verdict(score, total)` that returns `"Pass"` for half marks or more, and `"Try again"` for less', tip: 'Compare `score` with `total / 2`, and `return` one string or the other.', re: /def\s+verdict\s*\(/, probe: 'print(verdict(2, 4), verdict(1, 4), verdict(4, 4), verdict(0, 3))', want: 'Pass Try again Pass Try again' },
        { text: 'It prints every question, and then a line that starts with `Score:`', tip: 'Print each `"q"` in a loop. Then mark a list of answers, and print `"Score:"` with the result.', out: /^Score:/m, lines: 4 }
      ],
      sol: 'questions = [\n    {"q": "Capital of France?", "a": "Paris"},\n    {"q": "Legs on a spider?", "a": "8"},\n    {"q": "Colour of grass?", "a": "green"},\n]\n\ndef mark(given):\n    score = 0\n    for i in range(len(questions)):\n        if given[i] == questions[i]["a"]:\n            score += 1\n    return score\n\ndef verdict(score, total):\n    if score >= total / 2:\n        return "Pass"\n    return "Try again"\n\nfor item in questions:\n    print(item["q"])\n\nanswers = ["Paris", "6", "green"]\nscore = mark(answers)\nprint("Score:", score, "out of", len(questions))\nprint(verdict(score, len(questions)))',
      why: 'You designed that one yourself. It’s in the Playground under Projects. A natural next step is to ask for the answers with `input()`.' }
  ] });

  add(COURSE_JS, 7, { id: 'j8lp', title: 'Project: a shopping basket', blurb: 'An open brief: build it your way', steps: [
    { t: 'learn', h: 'Your turn to design',
      md: 'The to-do list told you what to write at each stage. This project doesn’t. You get a brief and a checklist, and the design is yours: what’s in the basket, the names of your variables, how the output looks.' + HOW },
    { t: 'open', q: 'Build the workings of a shopping basket',
      md: 'Keep the basket as an array of objects. Each item has a name, a price and a quantity. Write one function that works out the total, and one that finds the dearest item. Then print the basket, and its total.\n\nThe checklist tests your functions with a basket of its own, so they have to work for any items, and not only yours.',
      starter: '// A basket of ...\nlet basket = [\n];\n',
      checks: [
        { text: 'An array called `basket`, holding at least three items', tip: 'Start with `let basket = [ ];`, and put three or more objects inside it.', probe: 'console.log(basket.length >= 3);', want: 'true' },
        { text: 'Each item is an object with a `name`, a `price` and a `qty`', tip: 'Each one should look like `{ name: "Tea", price: 3, qty: 2 }`.', probe: 'console.log(basket.every(x => typeof x.name === "string" && typeof x.price === "number" && typeof x.qty === "number"));', want: 'true' },
        { text: 'A function `total(items)` that returns every price times its quantity, added up', tip: 'Start a sum at 0. Loop over `items`, adding `item.price * item.qty`. Return the sum.', re: /function\s+total\s*\(|total\s*=/, probe: 'console.log(total([{ name: "a", price: 2, qty: 3 }, { name: "b", price: 5, qty: 1 }]), total([]));', want: '11 0' },
        { text: 'A function `dearest(items)` that returns the name of the item with the highest price', tip: 'Keep the dearest item so far in a variable, replace it whenever you meet a higher `price`, and return its `name`.', re: /function\s+dearest\s*\(|dearest\s*=/, probe: 'console.log(dearest([{ name: "a", price: 2, qty: 3 }, { name: "b", price: 5, qty: 1 }, { name: "c", price: 4, qty: 9 }]));', want: 'b' },
        { text: 'It prints a line for every item, and then a line that starts with `Total:`', tip: 'Print each item in a loop. Then print `"Total:"` with what `total(basket)` returns.', out: /^Total:/m, lines: 4 }
      ],
      sol: 'let basket = [\n  { name: "Tea", price: 3, qty: 2 },\n  { name: "Jam", price: 2, qty: 1 },\n  { name: "Honey", price: 6, qty: 1 },\n];\n\nfunction total(items) {\n  let sum = 0;\n  for (let item of items) {\n    sum += item.price * item.qty;\n  }\n  return sum;\n}\n\nfunction dearest(items) {\n  let top = items[0];\n  for (let item of items) {\n    if (item.price > top.price) {\n      top = item;\n    }\n  }\n  return top.name;\n}\n\nfor (let item of basket) {\n  console.log(item.qty, "x", item.name);\n}\nconsole.log("Total:", total(basket));\nconsole.log("Dearest:", dearest(basket));',
      why: 'You designed that one yourself. It’s in the Playground under Projects. A natural next step is a function that removes an item by name.' }
  ] });

  add(COURSE_SQL, 7, { id: 's8lp', title: 'Project: a library database', blurb: 'An open brief: design it your way', steps: [
    { t: 'learn', h: 'Your turn to design',
      md: 'Until now the tables were given to you, or described column by column. This time you get a brief and a checklist, and the design is yours: the column types, the rules, the books themselves.' + HOW },
    { t: 'open', q: 'Design a database for a small library',
      md: 'A library lends books to people. Make a table of books and a table of loans, fill them, and finish with one query that shows who has borrowed which title.\n\nYou’ll need to decide what each column holds, and how a loan points at its book.',
      starter: '-- A library\nCREATE TABLE books (\n  id INTEGER PRIMARY KEY\n);\n',
      checks: [
        { text: 'A table called `books` with the columns `id`, `title`, `author` and `year`', tip: 'Add three more columns to `CREATE TABLE books`, each with a type: `TEXT` for words, `INTEGER` for whole numbers.', probe: "SELECT COUNT(*) AS n FROM pragma_table_info('books') WHERE name IN ('id', 'title', 'author', 'year');", want: /(^|\D)4\s*$/ },
        { text: 'At least five books in it', tip: 'Add rows with `INSERT INTO books VALUES`, one set of brackets for each book.', probe: 'SELECT COUNT(*) >= 5 AS ok FROM books;', want: /(^|\D)1\s*$/ },
        { text: 'A table called `loans`, with a `book_id` and the `borrower`’s name', tip: 'A loan needs an `id` of its own, a `book_id` that matches a book’s id, and a `borrower`.', probe: "SELECT COUNT(*) AS n FROM pragma_table_info('loans') WHERE name IN ('book_id', 'borrower');", want: /(^|\D)2\s*$/ },
        { text: 'At least three loans, each for a book that exists', tip: 'Every `book_id` in `loans` has to be the `id` of a row in `books`.', probe: 'SELECT (SELECT COUNT(*) FROM loans) >= 3 AND (SELECT COUNT(*) FROM loans WHERE book_id NOT IN (SELECT id FROM books)) = 0 AS ok;', want: /(^|\D)1\s*$/ },
        { text: 'A final query that joins the two tables, to show each borrower beside the title they have', tip: 'Finish with a `SELECT` that uses `JOIN ... ON` to match `loans.book_id` to `books.id`.', re: /\bJOIN\b[\s\S]*\bON\b/i, out: /borrower|title/i }
      ],
      sol: 'CREATE TABLE books (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  author TEXT,\n  year INTEGER\n);\nINSERT INTO books VALUES\n  (1, \'Dune\', \'Frank Herbert\', 1965),\n  (2, \'Emma\', \'Jane Austen\', 1815),\n  (3, \'Dracula\', \'Bram Stoker\', 1897),\n  (4, \'Kindred\', \'Octavia Butler\', 1979),\n  (5, \'Ulysses\', \'James Joyce\', 1922);\nCREATE TABLE loans (\n  id INTEGER PRIMARY KEY,\n  book_id INTEGER NOT NULL,\n  borrower TEXT NOT NULL\n);\nINSERT INTO loans VALUES\n  (1, 2, \'Sam\'),\n  (2, 5, \'Jo\'),\n  (3, 1, \'Sam\');\nSELECT loans.borrower, books.title\nFROM loans\nJOIN books\n  ON loans.book_id = books.id\nORDER BY loans.borrower;',
      why: 'You designed that one yourself. It’s in the Playground under Projects. A natural next step is a date column on `loans`, and a query for books that are overdue.' }
  ] });

  add(COURSE_WEB, 3, { id: 'w4lp', title: 'Project: a page of your own', blurb: 'An open brief: design it your way', steps: [
    { t: 'learn', h: 'Your turn to design',
      md: 'The builds so far gave you the design and asked you to match it. This project gives you a brief and a checklist, and the design is yours: the subject, the words, the colours.' + HOW },
    { t: 'open', q: 'Make a page about something you love',
      md: 'A band, a game, a place, a hobby: anything. It should read like a small real page, with a heading, some writing, a list, a link to find out more, and a picture. Then style it so that it looks like yours.\n\nFor a picture, any address will do here, even one that doesn’t exist yet. What matters is the alt text.',
      starter: '<style>\n  body {\n  }\n</style>\n<h1></h1>\n',
      checks: [
        { text: 'One main heading, in an `h1`', tip: 'Put the page’s title between `<h1>` and `</h1>`, once.', dom: [{ sel: 'h1', count: 1 }, { sel: 'h1', text: /\S/ }] },
        { text: 'At least two paragraphs', tip: 'Each paragraph goes in its own `<p>` and `</p>`.', re: /(<p[\s>][\s\S]*){2}/i, dom: [{ sel: 'p', text: /\S/ }] },
        { text: 'A list with at least three items', tip: 'Use `<ul>` or `<ol>`, with three or more `<li>` items inside.', dom: [{ sel: 'li:nth-of-type(3)' }] },
        { text: 'A link to another website', tip: 'An `<a>` whose `href` starts with `https://`.', dom: [{ sel: 'a[href^="http"]', text: /\S/ }] },
        { text: 'A picture, with alt text that describes it', tip: 'An `<img>` with a `src` and an `alt`. The alt text is read out to people who can’t see the picture.', dom: [{ sel: 'img[alt]', attr: { alt: /\S/ } }] },
        { text: 'Your own background colour and font, set in the style block', tip: 'In the `body` rule, set a `background` and a `font-family`.', re: [/<style[\s>]/i, /background(-color)?\s*:/i, /font-family\s*:/i] },
        { text: 'A box with padding and a border', tip: 'Give one element, or a class, both `padding` and a `border`.', re: [/padding\s*:/i, /border\s*:/i] }
      ],
      sol: '<style>\n  body {\n    background: linen;\n    font-family: Georgia, serif;\n  }\n  .card {\n    padding: 12px;\n    border: 2px solid teal;\n  }\n</style>\n<h1>Tea</h1>\n<p>Tea is the most popular drink in the world after water.</p>\n<p>I drink far too much of it.</p>\n<div class="card">\n  <ul>\n    <li>Assam</li>\n    <li>Earl Grey</li>\n    <li>Green</li>\n  </ul>\n</div>\n<img src="teapot.png" alt="A blue teapot on a wooden table">\n<p><a href="https://example.com/tea">More about tea</a></p>',
      why: 'You designed that one yourself. It’s in the Playground under Projects. The next lesson shows how to turn it into a real file on your own computer.' }
  ] });

  add(COURSE_LINUX, 3, { id: 'lx4lp', title: 'Project: back up your documents', blurb: 'An open brief: do it your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds so far told you which command to use at each stage. This project gives you a brief and a checklist, and the commands are yours to choose. Most of the items can be done in more than one way.' + HOW },
    { t: 'open', q: 'Back up the documents folder, and prove the backup is good',
      md: 'A backup you haven’t checked is only a hope. Copy everything in the documents folder into a new folder called backup. Record a fingerprint of each copy, so that any later change can be detected. Protect the copies from being changed by accident. Then leave a note in a log that the job was done.',
      starter: '',
      checks: [
        { text: 'A folder called `backup`, with a copy of every file from `documents`', tip: 'Make the folder with `mkdir`, then copy with `cp documents/* backup/`.', probe: 'ls backup', want: /budget\.csv[\s\S]*letter\.txt[\s\S]*report\.txt/ },
        { text: 'The copies are the same as the originals', tip: 'Copy the files as they are, without changing them.', probe: 'cat documents/report.txt backup/report.txt | sort | uniq -u | wc -l\ncat documents/budget.csv backup/budget.csv | sort | uniq -u | wc -l', want: '0\n0' },
        { text: 'A file `backup/manifest.txt` holding the SHA-256 fingerprint of each copy', tip: '`sha256sum backup/*` prints a fingerprint for each file. Send that into `backup/manifest.txt` with `>`.', probe: 'grep -c -E "^[0-9a-f]{64}  " backup/manifest.txt', want: /^([3-9]|\d\d)$/ },
        { text: 'The copies are read-only, so that they can’t be changed by accident', tip: '`chmod 444 backup/*` leaves everyone able to read the files, and nobody able to write to them.', probe: 'ls -l backup/report.txt backup/letter.txt', want: /^-r--[r-]--[r-]--.*\n-r--[r-]--[r-]--/ },
        { text: 'A line added to a file called `backup.log` in your home folder', tip: 'Add a line with `echo "..." >> backup.log`. Two arrows, so that the log keeps its history.', probe: 'wc -l backup.log', want: /^[1-9]\d* backup\.log$/ }
      ],
      sol: 'mkdir backup\ncp documents/* backup/\nsha256sum backup/* > backup/manifest.txt\nchmod 444 backup/*\necho "Backed up documents" >> backup.log',
      why: 'A copy, a way to check it, protection and a record: that’s what a real backup routine is made of. It’s in the Playground under Projects.' }
  ] });

  add(COURSE_NET, 3, { id: 'nw4lp', title: 'Project: a network check-up', blurb: 'An open brief: do it your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds so far told you which command to run at each stage. This project gives you a brief and a checklist, and the commands are yours to choose.' + HOW },
    { t: 'open', q: 'Write a check-up that records the state of this machine’s network',
      md: 'When a network is working, save the evidence. Then, when it breaks, you have something to compare with. Build a file called checkup.txt that records four things: this machine’s address, whether the router at 192.168.1.1 answers, the address that loop.example resolves to, and the status line the site sends back.\n\nLet the commands find the answers. Typing them in by hand would defeat the purpose.',
      starter: '',
      checks: [
        { text: 'The file `checkup.txt` holds this machine’s IP address', tip: '`hostname -I` prints it. Send it into the file with `>`.', probe: 'cat checkup.txt', want: /192\.168\.1\.42/ },
        { text: 'It shows that the router answered a ping', tip: 'The last two lines that `ping -c 2 192.168.1.1` prints are the summary. Keep them with `tail -n 2`, and add them with `>>`.', probe: 'cat checkup.txt', want: /, 0% packet loss/ },
        { text: 'It holds the address of loop.example', tip: '`dig +short loop.example` prints only the address.', probe: 'cat checkup.txt', want: /203\.0\.113\.10/ },
        { text: 'It holds the status line from https://loop.example', tip: 'The first line that `curl -I` prints is the status line. Keep it with `head -n 1`.', probe: 'cat checkup.txt', want: /HTTP\/2 200/ },
        { text: 'Every answer came from a command', tip: 'Use `hostname` or `ip`, then `ping`, a DNS tool such as `dig`, and `curl`.', re: [/\b(hostname|ip)\b/, /\bping\b/, /\b(dig|nslookup|host)\b/, /\bcurl\b/] }
      ],
      sol: 'hostname -I > checkup.txt\nping -c 2 192.168.1.1 | tail -n 2 >> checkup.txt\ndig +short loop.example >> checkup.txt\ncurl -I https://loop.example | head -n 1 >> checkup.txt\ncat checkup.txt',
      why: 'That file is a baseline. People who run networks keep one for every system, because “what changed?” is the first question in any fault. It’s in the Playground under Projects.' }
  ] });

  add(COURSE_SEC, 3, { id: 'sc4lp', title: 'Project: audit a server', blurb: 'An open brief: find it, fix it, report it', steps: [
    { t: 'learn', h: 'Your turn to investigate',
      md: 'The builds so far told you what was wrong. On a real job nobody does. This project hands you a server you have permission to work on, and a checklist of what a safe one looks like. Finding out what’s wrong is part of the job.' + HOW,
      setup: SC_PERMS + '\n' + SC_AUTH + '\n' + SC_SERVER, code: 'ls -l lab\nss -tlnp' },
    { t: 'open', q: 'Audit this server, fix what you find, and name the attacker',
      md: 'You’ve been asked to make this server safe before it goes live. Look at its files, its updates, its services and its firewall, and fix each weakness. The log-in log, lab/auth.log, shows that someone has been guessing passwords. Find the address behind most of the failures, and save it in a file called audit.txt.',
      setup: SC_PERMS + '\n' + SC_AUTH + '\n' + SC_SERVER, starter: '',
      checks: [
        { text: 'No file in `lab` can be changed by every user', tip: '`find lab -type f -perm -o+w` lists the files at risk. Tighten each with `chmod`: 755 for the script, 600 for the keys.', probe: 'find lab -type f -perm -o+w', want: '' },
        { text: 'Every waiting update is installed', tip: '`sudo apt update`, then `sudo apt upgrade`.', probe: 'apt list --upgradable', want: 'Listing... Done' },
        { text: 'The FTP service is stopped, and won’t come back after a restart', tip: '`ss -tlnp` shows vsftpd listening. Stop it and disable it with `sudo systemctl`.', probe: 'systemctl is-active vsftpd\nsystemctl is-enabled vsftpd', want: /inactive\s+disabled/ },
        { text: 'The firewall is on, and still lets remote log-in through on port 22', tip: 'Allow the port first, then switch it on: `sudo ufw allow 22`, then `sudo ufw enable`.', probe: 'sudo ufw status', want: /Status: active[\s\S]*\b22\b\s+ALLOW/ },
        { text: 'The file `audit.txt` names the address with the most failed log-ins', tip: 'Tally the failures by address, as in the lesson on logs, and send the top line into `audit.txt`.', probe: 'cat audit.txt', want: /203\.0\.113\.50/ }
      ],
      sol: 'chmod 755 lab/deploy.sh\nchmod 600 lab/keys.txt\nsudo apt update\nsudo apt upgrade\nsudo systemctl stop vsftpd\nsudo systemctl disable vsftpd\nsudo ufw allow 22\nsudo ufw enable\ngrep "Failed password" lab/auth.log | awk \'{print $10}\' | sort | uniq -c | sort -rn | head -n 1 > audit.txt\ncat audit.txt',
      why: 'Find, fix and report: that’s a security audit in miniature, and every step was on a machine you had permission to test. It’s in the Playground under Projects.' }
  ] });

  add(COURSE_GIT, 3, { id: 'g4lp', title: 'Project: a repository of your own', blurb: 'An open brief: build it your way', steps: [
    { t: 'learn', h: 'Your turn to decide',
      md: 'The builds so far told you which files to make and what each commit should say. This project gives you a brief and a checklist, and the rest is yours: the subject, the files, the messages.' + HOW },
    { t: 'open', q: 'Start a repository for a project of your choosing',
      md: 'Recipes, a reading list, notes on a game: anything that can live in text files. Give it a history that someone else could follow. That means a README that says what it is, several small commits, and some work done on a branch and merged back.',
      starter: 'git init\n',
      checks: [
        { text: 'A file called `README.md` that says what the project is', tip: 'Make it with `echo "..." > README.md`, then stage and commit it.', probe: 'cat README.md', want: /^(?!cat:)[\s\S]*\S/ },
        { text: 'At least three commits on main', tip: 'Commit each change by itself: one file or one idea at a time.', probe: 'git log --oneline', want: /^.+\n.+\n.+/ },
        { text: 'A branch called `ideas`, merged into main', tip: '`git switch -c ideas`, commit something there, `git switch main`, then `git merge ideas`.', probe: 'git merge ideas', want: /Already up to date/ },
        { text: 'You finish on main', tip: '`git switch main`.', probe: 'git branch', want: /^\* main$/m },
        { text: 'Nothing is left uncommitted', tip: '`git status` shows what’s outstanding. Stage it and commit it.', probe: 'git status', want: /nothing to commit, working tree clean/ }
      ],
      sol: 'git init\necho "Recipes I want to keep" > README.md\ngit add .\ngit commit -m "Start the project"\necho "Tomato soup" > soups.txt\ngit add .\ngit commit -m "Add soups"\ngit switch -c ideas\necho "Try a curry" > ideas.txt\ngit add .\ngit commit -m "Add ideas"\ngit switch main\ngit merge ideas',
      why: 'A README, small commits and a merged branch: anyone could pick that repository up and follow it. It’s in the Playground under Projects.' }
  ] });

  add(COURSE_PC, 3, { id: 'pc4lp', title: 'Project: a build of your own', blurb: 'An open brief: choose every part', steps: [
    { t: 'learn', h: 'Your turn to choose',
      md: 'The builds so far started from a list and asked you to change it. This one starts from a blank page and a budget. There are dozens of lists that meet the brief, and choosing between them is the skill.' + HOW },
    { t: 'open', q: 'Design a gaming PC for £1,500 or less',
      md: 'It’s for 1440p gaming and some video editing, so it wants a capable graphics card, plenty of memory and room for footage. Every part is your choice. Spend where it shows, and save where it doesn’t.\n\nA line left empty shows you the shop.',
      starter: 'cpu: \nboard: \nram: \ngpu: \nstorage: \npsu: \ncase: \ncooler: ',
      checks: [
        { text: 'The build passes every check', tip: 'Run it, and read the lines marked with a cross. Each says what to change.', rules: {} },
        { text: 'It has a mid-range graphics card or better', tip: 'Choose `gpu: mid` or `gpu: high`, and check that the supply and the case can take it.', rules: { gpu: 2 } },
        { text: 'It has at least 32 GB of memory', tip: 'Choose a 32 GB or 64 GB kit of the type your board takes.', rules: { min: { ram: 32 } } },
        { text: 'It has at least 2 TB of storage, including an SSD for the system', tip: 'One 2 TB SSD does it. So does a smaller SSD with a hard disk beside it.', rules: { min: { storage: 2000 } }, re: /storage\s*:\s*(nvme|sata)-/ },
        { text: 'It costs £1,500 or less', tip: 'The total is on the last line of the build check. Look for a part that costs more than the job needs.', rules: { max: 1500 } }
      ],
      sol: 'cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: matx\ncooler: stock',
      why: 'There was no one right list, and yours works. It’s in the Playground under Projects. Try the same brief again at £1,200, and see what you’d give up.' }
  ] });

  if (typeof COURSE_RS !== 'undefined') add(COURSE_RS, 3, { id: 'rs4lp', title: 'Project: a small office', blurb: 'An open brief: the whole router, your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds so far told you which command to type at each stage. This project gives you a router fresh from the box, a brief and a checklist. The commands, and their order, are yours to choose.' + HOW },
    { t: 'open', q: 'Set up the office’s router, from the box to ready',
      md: 'The router joins the office’s two rooms: PCs 1 to 4 on 192.168.1.0/24 through g0/0, and PC5 on 192.168.2.0/24 through g0/1. The PCs use .1 on each network as their gateway.\n\nGive the router a name, connect both rooms, and label its interfaces. Lock it down as in Unit 4, with SSH as the only way in over the network. Save it when you’re done.',
      starter: '',
      checks: [
        { text: 'The router has a name of your own, not Router', tip: '`hostname`, in configuration mode.', probe: 'show running-config | include hostname', want: /^hostname (?!Router$)\S+$/m },
        { text: 'Both rooms answer: PC1 at 192.168.1.10 and PC5 at 192.168.2.10', tip: 'Give g0/0 the address 192.168.1.1 and g0/1 192.168.2.1, both with the mask 255.255.255.0, and switch them on.', probe: 'ping 192.168.1.10\nping 192.168.2.10', want: /Success rate is (80|100) percent[\s\S]*Success rate is (80|100) percent/ },
        { text: 'Each interface in use says where its cable goes', tip: 'Add a `description` inside each interface.', probe: 'show running-config | include description', want: /description[\s\S]*description/ },
        { text: '`enable` asks for a secret, and the console asks for a password', tip: '`enable secret`, then `line console 0` with `password` and `login`.', probe: 'show running-config | include enable secret\nshow running-config | section line con', want: /enable secret 5[\s\S]*line con 0[\s\S]*password[\s\S]*\n login/ },
        { text: 'SSH is the only way in over the network, with a user name and password', tip: 'A domain name, `crypto key generate rsa modulus 2048` and a `username`. Then `line vty 0 4` with `login local` and `transport input ssh`.', probe: 'show ip ssh\nshow running-config | section vty', want: /SSH Enabled[\s\S]*login local[\s\S]*transport input ssh/ },
        { text: 'All of it is saved', tip: 'End with `copy running-config startup-config`.', probe: 'show startup-config | section vty', want: /transport input ssh/ }
      ],
      sol: 'enable\nconfigure terminal\nhostname Office1\ninterface g0/0\ndescription Room 1\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\ndescription Room 2\nip address 192.168.2.1 255.255.255.0\nno shutdown\nexit\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin\nexit\nbanner motd #Authorised staff only#\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\nend\nping 192.168.1.10\nping 192.168.2.10\ncopy running-config startup-config',
      why: 'That’s a router you could put in a real office. People who run networks keep a checklist like this one, and run it on every new device. It’s in the Playground under Projects.' }
  ] });

  if (typeof COURSE_CW !== 'undefined') add(COURSE_CW, 3, { id: 'cw4lp', title: 'Project: dividing', blurb: 'An open brief: division, your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds told you what to write at each stage. This project gives you a brief and a checklist, and the program is yours to design: its labels, its cells and the shape of its loop.' + HOW },
    { t: 'open', q: 'Write a program that divides, by taking away again and again',
      md: 'The tiny CPU can’t divide either. 17 ÷ 5 is 3, with 2 left over: 5 can be taken from 17 three times, and then 2 is left.\n\nKeep the number to divide in a cell `n`, and the number to divide by in a cell `d`, which is never 0. Print how many times `d` goes into `n`, then what’s left over. The checklist tries your program with other numbers in `n` and `d`, so work from the cells.',
      starter: 'HALT\nn: DATA 17\nd: DATA 5',
      checks: [
        { text: 'It runs, stops and prints two numbers', tip: 'Print the answer, then what’s left over, with an `OUT` for each. End with `HALT`, before the data.', probe: 'n=17 d=5', want: /^\d+\n\d+$/ },
        { text: '17 ÷ 5 prints 3, then 2', tip: 'Take `d` from `n` again and again, counting each time, until taking it once more would go below 0. `SUB` and then `JUMPC` tells you when.', probe: 'n=17 d=5', want: '3\n2' },
        { text: '20 ÷ 4 prints 5, then 0: nothing is left over', tip: 'When `n` is used up exactly, that last time still counts. Check what happens when the subtraction gives exactly 0.', probe: 'n=20 d=4', want: '5\n0' },
        { text: '3 ÷ 7 prints 0, then 3: it doesn’t go at all', tip: 'Test before you count: if `d` won’t come out of `n` even once, the answer is 0, and all of `n` is left over.', probe: 'n=3 d=7', want: '0\n3' },
        { text: 'It loops, so big numbers work too: 200 ÷ 9 prints 22, then 2', tip: 'Use a loop with `JUMP`, rather than a line for each subtraction.', re: /\bJUMP\b/i, probe: 'n=200 d=9', want: '22\n2' }
      ],
      sol: 'loop: LOAD n\nSUB d\nJUMPC done\nSTORE n\nLOAD q\nADD one\nSTORE q\nJUMP loop\ndone: LOAD q\nOUT\nLOAD n\nOUT\nHALT\nn: DATA 17\nd: DATA 5\nq: DATA 0\none: DATA 1',
      why: 'Even today, dividing takes a CPU many times longer than adding, because the chip works it out a few bits at a time. Your program is in the Playground under Projects.' }
  ] });

  if (typeof COURSE_EL !== 'undefined') add(COURSE_EL, 3, { id: 'el4lp', title: 'Project: a box alarm', blurb: 'An open brief: a sensor, a light, a sound and a button', steps: [
    { t: 'learn', h: 'Your turn to design',
      md: 'The builds so far told you what to write at each stage. This project gives you a brief and a checklist, and the design is yours: the pins you read, the pattern of the alarm, its note, and what it says.' + HOW },
    { t: 'open', setup: { light: [[0, 5000], [3, 5000], [3.05, 50000]], press: [[6, 6.4]], secs: 9 },
      q: 'Make an alarm for a box that sounds when the lid is opened',
      md: 'The practice Pico sits inside a box, in the dark. When light gets in, so that the light sensor on GP26 reads over 30000, the alarm goes off: the buzzer sounds, the red LED flashes, and a warning is printed. Pressing the button turns it all off.\n\nOn the practice board, the lid is opened 3 seconds in, and the button is pressed at 6 seconds.',
      starter: 'from machine import Pin, ADC, PWM\nimport time\n\n',
      checks: [
        { text: 'It reads the light sensor on GP26', tip: '`light = ADC(26)`, and `light.read_u16()` to read it.', board: function (b) { return b.used.GP26 === 'adc'; } },
        { text: 'All is quiet while the lid is shut, for the first 3 seconds', tip: 'Wait in a loop until the light reading goes over 30000, with a short `time.sleep_ms()` inside it, before switching anything on.', board: function (b) { return b.changes('GP15') + b.changes('GP18') > 0 && [0.5, 1, 1.5, 2, 2.5].every(function (t) { return !b.on('GP15', t) && !b.hz('GP18', t); }); } },
        { text: 'Once the lid opens, the buzzer sounds', tip: 'Make the buzzer `PWM(Pin(18))`, give it a `freq()`, and `duty_u16(32768)` to sound it.', board: function (b) { for (var t = 3.1; t < 5.9; t += 0.05) if (b.hz('GP18', t) > 0) return true; return false; } },
        { text: 'And the red LED flashes', tip: 'Inside a loop, `toggle()` the LED on GP15 with a pause, so it goes on and off at least twice before the button is pressed.', board: function (b) { return b.times('GP15').filter(function (t) { return t > 3 && t < 6; }).length >= 4; } },
        { text: 'It prints a warning when the alarm goes off', tip: 'A `print()` just after the light is seen.', out: /\S/ },
        { text: 'Pressing the button turns the alarm off', tip: 'Keep the alarm going in a `while button.value() == 1:` loop. After it, switch the LED off and set the buzzer’s duty to 0.', board: function (b) { return b.changes('GP18') > 0 && [7, 7.5, 8, 8.5].every(function (t) { return !b.hz('GP18', t) && !b.on('GP15', t); }); } }
      ],
      sol: 'from machine import Pin, ADC, PWM\nimport time\n\nlight = ADC(26)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\nred = Pin(15, Pin.OUT)\nbuzzer = PWM(Pin(18), freq=880)\n\nwhile light.read_u16() < 30000:\n    time.sleep_ms(50)\nprint("Alarm! The box is open")\nwhile button.value() == 1:\n    red.toggle()\n    buzzer.duty_u16(32768 * red.value())\n    time.sleep_ms(200)\nred.off()\nbuzzer.duty_u16(0)\nprint("Alarm off")',
      why: 'That’s a real gadget: a sensor, two outputs and a button, all working together. It’s in the Playground under Projects. On a real Pico, a battery pack would let it guard a real box.' }
  ] });

  if (typeof COURSE_IT !== 'undefined') add(COURSE_IT, 3, { id: 'it4lp', title: 'Project: ready for a new starter', blurb: 'An open brief: a PC and an account, your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds so far told you what to do at each stage. This project gives you a PC, a brief and a checklist. Which commands you use, and in what order, is up to you.' + HOW },
    { t: 'open', q: 'Get OFFICE-PC14 ready for Alex, who starts on Monday',
      md: 'Alex will share OFFICE-PC14, and you have an administrator’s Command Prompt open on it.\n\nGive Alex an everyday account, with a temporary password that never shows on the screen, and that Alex must change at the first sign-in. Make sure the PC is healthy: Windows’ own files, and the network all the way to the file server by name, since someone says it can’t find files. Then leave Alex a note on the Public Desktop, `C:\\Users\\Public\\Desktop`, in welcome.txt, saying where the printer and the shared files are.',
      setup: '@admin\n@corrupt\n@stale files 192.168.1.9', starter: '',
      checks: [
        { text: 'Alex has an account', tip: '`net user Alex * /add`, with the password on each of the next two lines.', probe: 'net user Alex | find "User name"', want: /^User name\s+Alex$/ },
        { text: 'It’s an everyday account, in Users only', tip: 'An account made with `/add` goes in Users. Leave Administrators alone.', probe: 'net user Alex | find "Local Group"', want: /^Local Group Memberships\s+\*Users$/ },
        { text: 'The password never shows on the screen, and Alex must change it', tip: 'Use `*` in place of the password. Then `net user Alex /logonpasswordchg:yes`.', re: /net\s+user\s+alex\s+\/logonpasswordchg:yes/i, not: /net\s+user\s+alex\s+(?![*\/])\S/i },
        { text: 'Windows’ own files are repaired', tip: '`sfc /scannow`. You’re already an administrator.', probe: 'sfc /scannow', want: /did not find any integrity violations/ },
        { text: 'files answers by name, at its new address', tip: 'The server moved, and the PC remembers its old address. `ipconfig /flushdns`, then `ping files` to check.', probe: 'ping -n 1 files', want: /Reply from 192\.168\.1\.10/ },
        { text: 'welcome.txt on the Public Desktop says where the printer and the files are', tip: '`echo` a line into `C:\\Users\\Public\\Desktop\\welcome.txt` with `>`, then add more with `>>`.', probe: 'type C:\\Users\\Public\\Desktop\\welcome.txt', want: /printer[\s\S]*files|files[\s\S]*printer/i }
      ],
      sol: 'net user Alex * /add\nWelcome-2026-Kite\nWelcome-2026-Kite\nnet user Alex /logonpasswordchg:yes\nsfc /scannow\nipconfig /flushdns\nping files\ncd C:\\Users\\Public\\Desktop\necho Welcome, Alex. > welcome.txt\necho Printer: printer >> welcome.txt\necho Shared files: files >> welcome.txt\ntype welcome.txt',
      why: 'That’s a PC, and an account, ready for someone’s first day. Support teams keep a checklist like this one for every new starter. It’s in the Playground under Projects.' }
  ] });

  if (typeof COURSE_PS !== 'undefined') add(COURSE_PS, 3, { id: 'ps4lp', title: 'Project: sort the whole folder', blurb: 'An open brief: every file in its place, your way', steps: [
    { t: 'learn', h: 'Your turn to plan',
      md: 'The builds so far told you what to do at each stage. This project gives you a folder, a brief and a checklist. How you do it is up to you: one loop or several, a list of rules or a set of `if`s.' + HOW },
    { t: 'open', q: 'Write sort.ps1, a script that empties Downloads into folders',
      md: 'Sam’s Downloads folder is still full. Write a script that puts each kind of file into a folder of its own, inside Downloads:\n\n- photos (.jpg) in Pictures\n- PDFs in Papers\n- everything else in Other\n\nThen it should say what it did, in a file called report.txt in Sam’s Documents: how many files went into each folder.\n\nYour script is saved in Downloads as sort.ps1 and run from there. It should leave itself where it is, and give no errors when it’s run again.',
      setup: '@files\n@cd C:\\Users\\Sam\\Downloads\n@script sort.ps1', starter: '# sort.ps1: puts each kind of file in its own folder\n',
      checks: [
        { text: 'The three photos are in Pictures', tip: 'Get them with `Get-ChildItem *.jpg`, make the folder if it isn’t there, then `Move-Item`.', probe: '(Get-ChildItem Pictures\\*.jpg | Measure-Object).Count', want: '3' },
        { text: 'The three PDFs are in Papers', tip: 'The same again with `*.pdf`. A loop over pairs of patterns and folders saves writing it twice.', probe: '(Get-ChildItem Papers\\*.pdf | Measure-Object).Count', want: '3' },
        { text: 'The other five files are in Other', tip: 'Do these last, when the photos and PDFs have gone. `Get-ChildItem -File` leaves the folders out, and `-Exclude` or `Where-Object` can leave out sort.ps1.', probe: '(Get-ChildItem Other -File | Measure-Object).Count', want: '5' },
        { text: 'sort.ps1 is the only file left in Downloads', tip: 'If the script has moved itself, leave it out with `Where-Object { $_.Name -ne "sort.ps1" }`.', probe: '(Get-ChildItem -File).Name -join ","', want: 'sort.ps1' },
        { text: 'report.txt in Documents says how many went where', tip: 'Count each lot with `.Count`, and write a line for each into `C:\\Users\\Sam\\Documents\\report.txt`.', probe: '(Get-Content C:\\Users\\Sam\\Documents\\report.txt) -join " "', want: /\b3\b[\s\S]*\b3\b[\s\S]*\b5\b|\b5\b[\s\S]*\b3\b[\s\S]*\b3\b|\b3\b[\s\S]*\b5\b[\s\S]*\b3\b/ },
        { text: 'It runs a second time with no errors', tip: 'Ask before making a folder: `if (-not (Test-Path Pictures))`. And check there’s something to move.', probe: '.\\sort.ps1 | Out-Null\n$?', want: /^\s*True\s*$/ }
      ],
      sol: '# sort.ps1: puts each kind of file in its own folder\n$report = "C:\\Users\\Sam\\Documents\\report.txt"\nforeach ($d in "Pictures", "Papers", "Other") {\n  if (-not (Test-Path $d)) {\n    New-Item -ItemType Directory $d | Out-Null\n  }\n}\nSet-Content $report "Downloads, sorted"\n\n$files = Get-ChildItem -File |\n  Where-Object { $_.Name -ne "sort.ps1" }\n$counts = [ordered]@{ Pictures = 0; Papers = 0; Other = 0 }\nforeach ($f in $files) {\n  if ($f.Extension -eq ".jpg") {\n    $to = "Pictures"\n  } elseif ($f.Extension -eq ".pdf") {\n    $to = "Papers"\n  } else {\n    $to = "Other"\n  }\n  Move-Item $f.FullName $to\n  $counts[$to] += 1\n}\nforeach ($d in $counts.Keys) {\n  Add-Content $report "$($d): $($counts[$d])"\n}\nGet-Content $report',
      why: 'That’s a tool someone could use every week: it asks before it acts, says what it did, and can be run again safely. It’s in the Playground under Projects.' }
  ] });
})();
