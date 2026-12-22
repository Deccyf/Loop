/* "Now for real" lessons: one at the end of Level 1 of every course, moving the learner onto their own computer.
   The app can't see that computer, so these use 'do' steps, which the learner ticks off. Nothing in them is marked.
   Install steps were checked against the official pages on 6 December 2026 (see NOTES.md). Keep version numbers out of the text. */
(function () {
  var OUT = 'Everything so far has run inside Loop. Real work happens on your own computer, with the tools professionals use. This lesson gets you set up.\n\nLoop can’t see your computer, so you tick each step off yourself. It takes about fifteen minutes, and you only do it once. If you’re away from your computer, carry on and come back to this lesson later.';
  var EDITOR = { t: 'do', h: 'Install an editor',
    md: 'Code is plain text, and a code editor is the tool for writing it. Visual Studio Code is free, and is the one most people use. Get it from code.visualstudio.com.\n\nMake a folder for your projects, and open it in the editor with File, then Open Folder.',
    items: ['Installed Visual Studio Code', 'Made a folder called projects', 'Opened that folder in the editor'] };
  var NODE = { t: 'do', h: 'Install Node.js',
    md: 'Node.js runs JavaScript outside a browser, and comes with npm, the tool that fetches other people’s code. Install the LTS version from nodejs.org.\n\nThen open a terminal. On Windows that’s the app called Terminal, and on a Mac it’s also called Terminal.',
    code: 'node --version\nnpm --version',
    items: ['Installed Node.js from nodejs.org', 'Opened a terminal', 'Ran both commands, and saw two version numbers'] };
  var PYTHON = { t: 'do', h: 'Install Python',
    md: 'On Windows, go to python.org/downloads and install the Python install manager. It’s also in the Microsoft Store. On a Mac, download the installer from the same page.\n\nThen open a terminal: the app called Terminal on either system. On a Mac, type `python3` wherever these steps say `python`.',
    code: 'python --version',
    items: ['Installed Python from python.org/downloads', 'Opened a terminal', 'Ran the command, and saw a version number'] };
  var add = function (course, lesson) { course.units[3].lessons.push(lesson); };

  add(COURSE_PY, { id: 'u4lr', title: 'Now for real: Python', blurb: 'Run Python on your own computer', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT },
    PYTHON,
    EDITOR,
    { t: 'do', h: 'Run your first file',
      md: 'In the editor, make a new file called hello.py and write one line in it: `print("Hello from my own computer")`. Save it.\n\nThe editor has a terminal of its own, under View, then Terminal. It opens in your project folder, which is where the file is.',
      code: 'python hello.py',
      items: ['Made hello.py, and saved it', 'Opened the editor’s terminal', 'Ran the file, and saw the message'] },
    { t: 'choice', q: 'In a terminal, what does `python hello.py` do?',
      opts: ['Runs the code in the file hello.py', 'Makes a new file called hello.py', 'Installs Python', 'Opens hello.py in the editor'], a: 0,
      why: 'The first word is the program, and the second is the file to hand it. Loop’s Run button does the same thing for you.' },
    { t: 'do', h: 'Bring something across',
      md: 'Open the Playground in Loop, go to Projects, and copy one of the programs you built. Paste it into a new file on your computer and run it. Then change it: new data, a new message, one more feature.\n\nFrom here on, try each new idea in both places.',
      items: ['Ran one of my Loop programs on my own computer', 'Changed it, and ran it again'] }
  ] });

  add(COURSE_JS, { id: 'j4lr', title: 'Now for real: JavaScript', blurb: 'Run JavaScript on your own computer', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT },
    { t: 'do', h: 'The one you already have',
      md: 'Every web browser runs JavaScript, and has a console to try it in. On a computer, open any web page, press F12, and choose the Console tab. On a Mac it’s Option, Command and J in Chrome.\n\nType a line and press Enter.',
      code: 'console.log("Hello from my browser");', as: 'js',
      items: ['Opened the console in my browser', 'Ran a line of JavaScript in it'] },
    NODE, EDITOR,
    { t: 'do', h: 'Run your first file',
      md: 'In the editor, make a new file called hello.js with one line in it: `console.log("Hello from my own computer");`. Save it.\n\nOpen the editor’s own terminal, under View, then Terminal, and run the file.',
      code: 'node hello.js',
      items: ['Made hello.js, and saved it', 'Ran it, and saw the message'] },
    { t: 'choice', q: 'Where can JavaScript run?',
      opts: ['In a browser, and in Node.js on a computer or server', 'Only inside a web page in a browser', 'Only in Node.js, on a server', 'Only in an app such as Loop'], a: 0,
      why: 'The browser runs it for web pages. Node.js runs it everywhere else, which is how the same language ends up on servers.' },
    { t: 'do', h: 'Bring something across',
      md: 'Open the Playground in Loop, go to Projects, and copy one of the programs you built. Paste it into a new file on your computer and run it with `node`. Then change it.',
      items: ['Ran one of my Loop programs on my own computer', 'Changed it, and ran it again'] }
  ] });

  add(COURSE_SQL, { id: 's4lr', title: 'Now for real: a database', blurb: 'Run SQL on your own computer', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('with the tools professionals use', 'on databases that you make and keep') },
    { t: 'do', h: 'Install a database tool',
      md: 'Loop’s practice database is SQLite, the most widely used database in the world. It’s inside every smartphone. A free program called DB Browser for SQLite lets you make and query SQLite databases with no setting up. Get it from sqlitebrowser.org.',
      items: ['Installed DB Browser for SQLite', 'Opened it'] },
    { t: 'do', h: 'Make a database',
      md: 'Choose New Database and save it as practice.db. Close the table window that pops up. Then open the Execute SQL tab, paste this in, and press the run button. Choose Write Changes to save.',
      code: 'CREATE TABLE games (\n  id INTEGER PRIMARY KEY,\n  title TEXT,\n  year INTEGER\n);\nINSERT INTO games VALUES\n  (1, \'Pixel Quest\', 1998),\n  (2, \'Sky Racer\', 2004);', as: 'sql',
      items: ['Made practice.db', 'Ran the SQL to make and fill a table', 'Saved it with Write Changes'] },
    { t: 'do', h: 'Ask it something',
      md: 'Still in the Execute SQL tab, write a query of your own. Then add three more rows about anything you like, and query those.',
      code: 'SELECT title\nFROM games\nWHERE year > 2000;', as: 'sql',
      items: ['Ran a SELECT and saw the result', 'Added rows of my own', 'Wrote a query with WHERE and ORDER BY'] },
    { t: 'choice', q: 'In DB Browser, what does Write Changes do?',
      opts: ['Saves your changes into the database file', 'Runs the query again', 'Undoes the last statement', 'Exports the table as a spreadsheet'], a: 0,
      why: 'Until then your changes are held back, so that a mistake can be undone. Professional databases have the same idea, called a transaction.' }
  ] });

  add(COURSE_TSQL, { id: 't4lr', title: 'Now for real: SQL Server', blurb: 'Your own server, and Management Studio', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('It takes about fifteen minutes', 'It takes about half an hour, mostly waiting for installers') + '\n\nSQL Server’s own tools run on Windows.' },
    { t: 'do', h: 'Install a server of your own',
      md: 'Microsoft gives away two editions of SQL Server for learning: Developer, which has every feature (SQL Server 2025 calls it Enterprise Developer), and Express, which is smaller. Download either from Microsoft’s SQL Server downloads page and choose the Basic installation.\n\nNothing you do on your own server can touch anyone else’s data, which makes it the right place to experiment.',
      items: ['Downloaded SQL Server Developer or Express', 'Ran the Basic installation'] },
    { t: 'do', h: 'Install Management Studio',
      md: 'SQL Server Management Studio, SSMS, is the program for writing and running queries. Install it from Microsoft’s SSMS download page.\n\nOpen it and connect. The server name is `localhost` for Developer edition, or `localhost\\SQLEXPRESS` for Express. Tick Trust server certificate, since a new server’s own certificate isn’t one your computer trusts yet, and leave the rest as it is.',
      items: ['Installed SQL Server Management Studio', 'Connected to my own server'] },
    { t: 'do', h: 'Run your first query',
      md: 'Press New Query, type this, and press Execute or F5. The first line asks the server what it is. The rest makes a database to play in and moves into it.',
      code: 'SELECT @@VERSION;\n\nCREATE DATABASE Practice;\nGO\nUSE Practice;', as: 'tsql',
      items: ['Ran a query and saw the result', 'Made a database called Practice'] },
    { t: 'choice', q: 'Why practise on your own server and not on one at work?',
      opts: ['A mistake there can’t damage real data', 'Work servers don’t accept T-SQL', 'Your own server is faster', 'Management Studio only connects to one server'], a: 0,
      why: 'An UPDATE or DELETE without a WHERE changes every row. On your own Practice database that’s a lesson, and on a live one it’s an incident.' },
    { t: 'do', h: 'Bring something across',
      md: 'In your Practice database, make a small table, fill it, and then rewrite one of the stored procedures from this course so that it works on your table.',
      items: ['Made and filled a table in Practice', 'Wrote a stored procedure and ran it with EXEC'] }
  ] });

  add(COURSE_WEB, { id: 'w4lr', title: 'Now for real: a page of your own', blurb: 'Make and open a real web page', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('It takes about fifteen minutes', 'It takes about ten minutes') },
    EDITOR,
    { t: 'do', h: 'Make a page',
      md: 'In the editor, make a new file called index.html. Put a heading and a paragraph in it, and save. Then find the file in your projects folder and double-click it. It opens in your browser.',
      code: '<h1>My first real page</h1>\n<p>Made on my own computer.</p>', as: 'html',
      items: ['Made index.html, and saved it', 'Opened it in a browser'] },
    { t: 'do', h: 'Change, save, refresh',
      md: 'That’s the whole working loop of web design. Change the file, save it, and refresh the browser to see the result. Add a `<style>` block with a background colour and a font, as you did in Loop.',
      items: ['Changed the page, saved, and refreshed', 'Added a style block and saw it take effect'] },
    { t: 'do', h: 'Look inside any page',
      md: 'Right-click anything on a web page and choose Inspect. (In Safari, first turn on Show features for web developers, under Advanced in its settings.) The browser shows the HTML and the CSS behind it, and lets you change them to see what happens. Nothing you change there is saved.\n\nIt’s how web designers learn from each other, and how they find their own mistakes.',
      items: ['Inspected an element on my own page', 'Inspected a page on a site I like', 'Changed a colour in the inspector'] },
    { t: 'choice', q: 'You change index.html in the editor, and the browser still shows the old page. What’s the usual reason?',
      opts: ['The file hasn’t been saved, or the page hasn’t been refreshed', 'The browser needs restarting', 'HTML files can only be opened once', 'The editor is still running the old version'], a: 0,
      why: 'The browser shows the file as it was when it last loaded it. Save, then refresh.' }
  ] });

  add(COURSE_REACT, { id: 'r4lr', title: 'Now for real: a React app', blurb: 'Start a real project with Vite', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT + '\n\nA real React project is a folder of files, with a tool that turns them into a page and refreshes it as you type. The usual tool is called Vite.' },
    NODE,
    { t: 'do', h: 'Make a project',
      md: 'In a terminal, move into your projects folder, and run these one at a time. The first makes a new folder called my-app with a starter React project in it. It may ask a question or two first: the suggested answers are fine, but say No to installing and starting now, since the next two lines do that. The second and third go into it and fetch what it needs.',
      code: 'npm create vite@latest my-app -- --template react\ncd my-app\nnpm install',
      items: ['Ran the create command', 'Moved into my-app', 'Ran npm install'] },
    { t: 'do', h: 'Run it',
      md: 'Start the development server, and open the address it prints, which is normally http://localhost:5173. Leave it running.\n\nThen open the my-app folder in your editor and change some text in `src/App.jsx`. The page updates the moment you save.',
      code: 'npm run dev',
      items: ['Started the development server', 'Saw the starter page in my browser', 'Changed App.jsx, and watched the page update'] },
    { t: 'choice', q: 'What does `npm run dev` do in a Vite project?',
      opts: ['Starts a local server that shows your app and updates on save', 'Puts your app on the internet for others', 'Installs React and the other packages', 'Checks your code for mistakes and stops'], a: 0,
      why: 'It’s for development only, on your own machine. Publishing is a separate step, which starts with `npm run build`.' },
    { t: 'do', h: 'Bring something across',
      md: 'Replace what’s in `src/App.jsx` with the to-do list you built in this course. It’s in Loop’s Playground, under Projects, and it works as it stands, import line and all.',
      items: ['Pasted my to-do list into App.jsx', 'Saved it, and used it in my browser', 'Changed how it looks or works'] }
  ] });

  add(COURSE_NEXT, { id: 'n4lr', title: 'Now for real: a Next.js app', blurb: 'Start a real project', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT + '\n\nIn Loop the files of your app were shown in one editor. A real Next.js project is a folder, and each of those files is a real file inside its `app` folder.' },
    NODE,
    { t: 'do', h: 'Make a project',
      md: 'In a terminal, move into your projects folder and run the first line. It asks a few questions. The recommended defaults use TypeScript, which is JavaScript with types added, so files end in .tsx. To match these lessons exactly, choose to customise the settings and answer No to TypeScript.',
      code: 'npx create-next-app@latest my-app\ncd my-app',
      items: ['Ran create-next-app', 'Moved into the my-app folder'] },
    { t: 'do', h: 'Run it',
      md: 'Start the development server and open http://localhost:3000. Then open the my-app folder in your editor, and change the page file inside the `app` folder. The browser updates when you save.',
      code: 'npm run dev',
      items: ['Started the development server', 'Saw the starter page', 'Changed the page file, and watched it update'] },
    { t: 'choice', q: 'In a real Next.js project, where does the page for the address /about live?',
      opts: ['In a page file inside app/about', 'In a file called about.html', 'In the public folder', 'In package.json'], a: 0,
      why: 'Exactly as in Loop: folders inside `app` are the routes, and each one’s page file is what’s shown.' },
    { t: 'do', h: 'Add a route of your own',
      md: 'Make a folder called `about` inside `app`, and put a page file in it that returns a heading. Visit http://localhost:3000/about. Then add a link to it from the home page, using `Link`.',
      items: ['Made app/about with a page file', 'Visited /about in my browser', 'Linked to it from the home page'] }
  ] });

  add(COURSE_CF, { id: 'c4lr', title: 'Now for real: a Worker online', blurb: 'Put code on the internet', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT + '\n\nBy the end of this one, code you wrote will be answering requests at a public address.' },
    NODE,
    { t: 'do', h: 'Make a Worker',
      md: 'You need a Cloudflare account, which is free, from dash.cloudflare.com. Then, in a terminal, run the first line and choose the Hello World example when asked. When it offers to deploy, say No: that comes later in this lesson.',
      code: 'npm create cloudflare@latest -- my-first-worker\ncd my-first-worker',
      items: ['Made a free Cloudflare account', 'Ran the create command', 'Moved into the my-first-worker folder'] },
    { t: 'do', h: 'Run it on your machine',
      md: 'This starts your Worker locally. Open http://localhost:8787 to see its reply. Then open the folder in your editor, change the text the Worker returns, save, and refresh.',
      code: 'npx wrangler dev',
      items: ['Started the Worker locally', 'Saw its reply in my browser', 'Changed the reply, and saw the change'] },
    { t: 'do', h: 'Put it online',
      md: 'Stop the local server with Ctrl and C. Then deploy. The first time, a browser window opens to sign in to Cloudflare. When it finishes, it prints your Worker’s public address, which ends in workers.dev.',
      code: 'npx wrangler deploy',
      items: ['Ran the deploy command', 'Opened the workers.dev address on my phone'] },
    { t: 'choice', q: 'What is the difference between `wrangler dev` and `wrangler deploy`?',
      opts: ['dev runs the Worker on your own machine, and deploy puts it on the internet', 'dev is for JavaScript, and deploy is for TypeScript', 'deploy runs tests, and dev skips them', 'There is none: they are two names for one command'], a: 0,
      why: 'Try things locally first. Deploy when you’re happy for the world to see them.' }
  ] });

  add(COURSE_XL, { id: 'x4lr', title: 'Now for real: a real spreadsheet', blurb: 'The same formulas, in Excel itself', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('with the tools professionals use', 'in the real thing').replace('It takes about fifteen minutes', 'It takes about ten minutes') + '\n\nEvery formula so far works unchanged in Excel 2021 or later, in Microsoft 365, and in Google Sheets, which is free. Later levels say when a function needs a newer Excel.' },
    { t: 'do', h: 'Rebuild the invoice',
      md: 'Open a blank workbook. Type a few items, quantities and prices into columns A, B and C, and write a formula in D2 that multiplies the quantity by the price. Start it with an equals sign, as always.',
      code: '=B2*C2', as: 'xl',
      items: ['Typed in some items, quantities and prices', 'Wrote the formula in D2'] },
    { t: 'do', h: 'Fill it down',
      md: 'Click D2. The small square at the bottom right corner of the cell is the fill handle. Drag it down the column, or double-click it, and the formula is copied to every row, with its row numbers adjusting as they did in Loop.\n\nThen total the column with SUM.',
      code: '=SUM(D2:D6)', as: 'xl',
      items: ['Filled the formula down the column', 'Added a total with SUM'] },
    { t: 'do', h: 'Three keys worth knowing',
      md: 'F2 opens a cell for editing, and shows which cells its formula uses in colour. While editing a formula, F4 adds the dollar signs to a reference: on a Mac it’s Command and T. And Ctrl with the backtick key switches the whole sheet between showing results and showing formulas.',
      items: ['Pressed F2 on a formula', 'Used F4 to fix a reference with dollar signs', 'Switched the sheet to show its formulas'] },
    { t: 'choice', q: 'What does dragging the fill handle do to a formula?',
      opts: ['Copies it down, adjusting its references for each row', 'Moves it to a new cell', 'Turns it into its result', 'Adds dollar signs to its references'], a: 0,
      why: 'It’s the copy from the second unit of this course, done with the mouse. References with dollar signs stay fixed, and the rest shift.' },
    { t: 'do', h: 'Use it on something of yours',
      md: 'Pick a real list: a budget, a collection, a rota. Put it in a sheet, and add one formula that answers a question you actually have about it, using IF, COUNTIF or a lookup.',
      items: ['Put a real list of mine into a sheet', 'Wrote a formula that answers a real question'] }
  ] });

  add(COURSE_GIT, { id: 'g4lr', title: 'Now for real: Git and GitHub', blurb: 'A real repository, pushed to GitHub', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT },
    { t: 'do', h: 'Install Git',
      md: 'Download Git from git-scm.com/downloads and install it with the suggested settings. A Mac may already have it. Then open a terminal and tell Git who you are, once: the first two settings put your name on every commit you make. The other two make it work as this course did: a new repository’s first branch is called main, and a pull merges.',
      code: 'git --version\ngit config --global user.name "Your Name"\ngit config --global user.email "you@example.com"\ngit config --global init.defaultBranch main\ngit config --global pull.rebase false',
      items: ['Installed Git', 'Saw a version number', 'Set my name and my email address', 'Set main and merging as the defaults'] },
    { t: 'do', h: 'Make a repository on GitHub',
      md: 'Make a free account at github.com if you haven’t one. Press New to make a repository, call it practice, and switch Add README on. Then press the green Code button and copy the address.',
      items: ['Signed in to GitHub', 'Made a repository called practice, with a README', 'Copied its address'] },
    { t: 'do', h: 'Clone, change, push',
      md: 'In a terminal, move into your projects folder, and clone the repository using the address you copied. Add a file, commit it, and push. The first push asks you to sign in to GitHub: Git for Windows opens a browser window for it, and on a Mac or Linux the easiest way is GitHub’s own `gh` tool, with `gh auth login`, before you push.',
      code: 'git clone <the address you copied>\ncd practice\necho "My first real commit" > notes.txt\ngit add .\ngit commit -m "Add notes"\ngit push',
      items: ['Cloned my repository', 'Committed a new file', 'Pushed, and saw the file appear on GitHub'] },
    { t: 'choice', q: 'What does `git config --global user.name` set?',
      opts: ['The name recorded on every commit you make', 'Your GitHub password', 'The name of the current branch', 'The name of the repository'], a: 0,
      why: 'Every commit records who made it. Setting it once, with `--global`, covers every repository on this computer.' },
    { t: 'do', h: 'Keep one project in it',
      md: 'Pick one thing you’re working on, in any course, and keep it in a repository from now on. Commit each time something works. In a month you’ll have a history you can read back, and a copy that survives a lost laptop.',
      items: ['Put a real project of mine into a repository', 'Pushed it to GitHub'] }
  ] });

  add(COURSE_LINUX, { id: 'lx4lr', title: 'Now for real: a real Linux', blurb: 'A Linux machine of your own', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT + '\n\nLoop’s practice machine knows about a hundred commands. A real one has thousands, and everything you’ve learnt works on it unchanged.' },
    { t: 'do', h: 'On Windows: install Linux inside it',
      md: 'Windows can run a complete Ubuntu system alongside itself. Open PowerShell as an administrator: right-click it and choose Run as administrator. Run this command, then restart the computer.\n\nOn a Mac you can skip this step. Its Terminal is a close relative of Linux, and the everyday commands in this course work there, though a Mac has no `apt`, and systemd doesn’t run its services.',
      code: 'wsl --install',
      items: ['Ran the command in PowerShell as an administrator', 'Restarted the computer'] },
    { t: 'do', h: 'First log-in',
      md: 'After the restart, open Ubuntu from the Start menu. The first time, it asks you to choose a user name and a password. The password doesn’t show as you type, which is normal.\n\nThen try the commands you know. This time the machine is real, and so are the files.',
      code: 'whoami\npwd\nls -la\ncat /etc/os-release',
      items: ['Chose a user name and password', 'Ran the commands, and read what they printed'] },
    { t: 'do', h: 'Install something',
      md: 'Refresh the package list, then install a real program. `htop` is a live view of everything that’s running: press q to leave it. This time `sudo` asks for your password.',
      code: 'sudo apt update\nsudo apt install htop\nhtop',
      items: ['Ran apt update', 'Installed htop, and ran it'] },
    { t: 'choice', q: 'On a real machine, `sudo` asks for a password. Whose?',
      opts: ['Your own', 'The root user’s', 'The one for your Microsoft or Apple account', 'It doesn’t matter: any password works'], a: 0,
      why: 'It checks that it’s really you at the keyboard before lending you root’s powers for one command.' },
    { t: 'do', h: 'Repeat a build for real',
      md: 'Do the log report from this course again on your new machine. A real log to practise on is `/var/log/dpkg.log`, which records every package installed. Count how many lines mention the word install.',
      code: 'grep -c install /var/log/dpkg.log',
      items: ['Searched a real log with grep', 'Built a pipeline of my own with sort and uniq'] }
  ] });

  add(COURSE_NET, { id: 'nw4lr', title: 'Now for real: your own network', blurb: 'The same checks on your own connection', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'The commands in this course are already on it.').replace('It takes about fifteen minutes, and you only do it once.', 'It takes about ten minutes.') },
    { t: 'do', h: 'Find your address and your gateway',
      md: 'Open a terminal. On Windows the command is `ipconfig`. Look for the lines IPv4 Address and Default Gateway. On a Mac, open System Settings, then Network, and look at the details of your connection. On Linux, use `ip addr` and `ip route`.',
      code: 'ipconfig',
      items: ['Found my computer’s IP address', 'Found my default gateway, which is my router'] },
    { t: 'do', h: 'Work outwards',
      md: 'Run the checks from this course, nearest first: your router, then the internet by number, then a name. Windows sends four pings and stops. On a Mac or Linux, add `-c 4`.\n\nOn Windows, the route tracer is spelt `tracert`.',
      code: 'ping 192.168.1.1\nping 1.1.1.1\nnslookup example.com\ntracert example.com',
      items: ['Pinged my own router, using my gateway’s address', 'Pinged 1.1.1.1', 'Looked up a name', 'Traced a route, and counted the hops'] },
    { t: 'choice', q: 'On Windows, which command shows your IP address and default gateway?',
      opts: ['ipconfig', 'ip addr', 'hostname -I', 'netstat'], a: 0, mono: true,
      why: 'Windows has its own names for some tools: `ipconfig` and `tracert`. The ideas behind them are identical.' },
    { t: 'do', h: 'Meet your router',
      md: 'Type your gateway’s address into a browser. That’s your router’s own settings page. The log-in is usually printed on a label on the router. Look for the list of connected devices, and for the Wi-Fi band and channel.\n\nOnly ever do this on a router that’s yours.',
      items: ['Opened my router’s settings page', 'Found the list of connected devices', 'Found which Wi-Fi bands it’s using'] },
    { t: 'do', h: 'Next time something breaks',
      md: 'The next time the internet stops working at home, don’t restart everything. Run the four checks in order, and find out which link failed. Then write down what it was.',
      items: ['I’ll work outwards, one link at a time'] }
  ] });

  add(COURSE_SEC, { id: 'sc4lr', title: 'Now for real: legal practice', blurb: 'A real server, built to be broken into', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson takes you to a real server that you have permission to attack.') + '\n\nOverTheWire runs free practice servers. Its beginners’ game, Bandit, is a chain of puzzles like the capture-the-flag lesson, on a real Linux machine. Each level’s prize is the password for the next.' },
    { t: 'do', h: 'Log in to level 0',
      md: 'Open a terminal. The `ssh` command logs you in to another computer, and it’s built into Windows, macOS and Linux. The password for this first level is bandit0. It won’t show as you type.',
      code: 'ssh bandit0@bandit.labs.overthewire.org -p 2220',
      items: ['Ran the ssh command', 'Typed the password, and reached a prompt on the server'] },
    { t: 'do', h: 'Find the first password',
      md: 'You’re now on someone else’s machine, with their permission. Look around with the commands you know. A file in the home folder holds the password for the user bandit1. Type `exit` to leave, and log in again as bandit1 with that password.\n\nThe rules for each level are on overthewire.org, under Wargames, then Bandit.',
      code: 'ls\ncat readme',
      items: ['Found the password for bandit1', 'Logged in as bandit1'] },
    { t: 'choice', q: 'Why is attacking the Bandit server legal, when attacking another server wouldn’t be?',
      opts: ['Its owners have given everyone permission, within their rules', 'It’s too small a server to matter to anyone', 'It’s outside the UK, so UK law doesn’t apply', 'Nothing on it is valuable enough to protect'], a: 0,
      why: 'Permission is the whole difference, as it was in the second lesson of this course. Their rules are the scope.' },
    { t: 'do', h: 'Keep going',
      md: 'Work through the first five levels. Each one needs a single idea from the Linux course: hidden files, awkward file names, `find`. When you’re stuck, each level’s page lists the commands that may help. Look those up with `man` before you look anywhere else.',
      items: ['Reached level 5 of Bandit'] },
    { t: 'do', h: 'Then protect yourself',
      md: 'The other half of this subject is defending what’s yours. Three things do most of the work: a password manager, so that every account has its own password; a second factor on your email account; and automatic updates on every device.',
      items: ['My email account has a second factor turned on', 'I use a different password for every important account', 'Automatic updates are on for my phone and computer'] }
  ] });

  add(COURSE_PC, { id: 'pc4lr', title: 'Now for real: a real PC', blurb: 'Read a real machine, and plan a real build', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson points what you’ve learnt at a real machine.').replace('It takes about fifteen minutes, and you only do it once.', 'It takes about fifteen minutes.') },
    { t: 'do', h: 'Read the parts of a PC you can reach',
      md: 'On Windows, press Ctrl, Shift and Esc together to open Task Manager, and choose the Performance tab. It names the CPU, the amount and speed of the memory, each drive, and the graphics card.\n\nFor the motherboard, press the Windows key, type `msinfo32` and press Enter. Look for the line BaseBoard Product.',
      items: ['Found the CPU’s name', 'Found how much memory there is, and how many slots are used', 'Found the graphics card', 'Found the motherboard’s model'] },
    { t: 'do', h: 'Find its bottleneck',
      md: 'Leave Task Manager open on the Performance tab while you do something demanding: a game, a big spreadsheet, twenty browser tabs. Watch which graph reaches the top first. That part is the bottleneck for that job.',
      items: ['Watched the graphs during a demanding task', 'Worked out which part was the limit'] },
    { t: 'choice', q: 'During a game, the GPU graph sits at 100% and the CPU at 35%. What would speed the game up?',
      opts: ['A faster graphics card', 'A faster CPU', 'More memory', 'A bigger drive'], a: 0,
      why: 'The part that’s flat out is the limit. Spending on anything else would change nothing you could see.' },
    { t: 'do', h: 'Plan with real parts',
      md: 'Loop’s shop has about sixty generic parts. Real ones number in the thousands, and compatibility sites do the checks you’ve learnt across all of them. PCPartPicker is the best known, and has a UK version with current prices.\n\nBuild a list there for a budget of your choosing. It flags the same problems Loop’s checker does: sockets, clearances and power.',
      items: ['Made a parts list with real parts', 'Read every compatibility note it gave', 'Looked up the board maker’s list of supported CPUs'] },
    { t: 'do', h: 'If you can, look inside',
      md: 'With the PC switched off and unplugged, take the side panel off and name what you see: the CPU cooler, the memory, the graphics card, the power supply and its cables. Touch the bare metal of the case first.\n\nYou don’t need to remove anything. Recognising the parts is the point.',
      items: ['Opened a PC, and named each part I could see'] }
  ] });

  add(COURSE_AI, { id: 'a4lr', title: 'Now for real: your own model', blurb: 'Train the names model on your own computer', steps: [
    { t: 'learn', h: 'Out of the app', md: 'Everything so far has run inside Loop. The models you’ve built are plain Python, so they run just as well on your own computer, where there’s no limit on how much data you give them. This lesson gets you set up.\n\nLoop can’t see your computer, so you tick each step off yourself. It takes about fifteen minutes, and you only do it once. If you’re away from your computer, carry on and come back to this lesson later.' },
    PYTHON,
    EDITOR,
    { t: 'do', h: 'Bring the model across',
      md: 'Open the Playground in Loop, go to Projects, and copy “A model that learns”, the names model from the last build. Paste it into a new file called names.py in your projects folder, and save it.\n\nRun it from the editor’s own terminal, under View, then Terminal.',
      code: 'python names.py',
      items: ['Made names.py from the build, and saved it', 'Ran it, and saw names come out'] },
    { t: 'choice', q: 'The model learned from eight names. What’s the likeliest way to make the names it invents better?',
      opts: ['Give it many more names to learn from', 'Run it more times', 'Make every name shorter', 'Print the names in capitals'], a: 0,
      why: 'A model can only learn the patterns in its data. Eight names hold very few of them. A few hundred hold far more.' },
    { t: 'do', h: 'Feed it more',
      md: 'Replace the list of names with at least thirty of your own: friends, places, characters from a book. Run it again, and compare what it invents with what it made before.\n\nThen try a list of something else that has a pattern to it, such as street names or band names.',
      items: ['Trained it on thirty or more names of my own', 'Compared the new names with the old ones', 'Tried a list of something else'] }
  ] });

  if (typeof COURSE_LUA !== 'undefined') add(COURSE_LUA, { id: 'lu4lr', title: 'Now for real: Lua', blurb: 'Install Lua, and run a file of your own', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT },
    EDITOR,
    { t: 'do', h: 'Install Lua',
      md: 'Open a terminal: the app called Terminal on Windows and on a Mac. Then install Lua with the command for your system.\n\nOn Windows: `winget install DEVCOM.Lua`, then close the terminal and open a new one, so that it can find `lua`. On a Mac, with Homebrew: `brew install lua`. On Ubuntu Linux: `sudo apt install lua5.4`.\n\nAny version from 5.3 on runs everything in this course.',
      code: 'lua -v',
      items: ['Installed Lua', 'Opened a new terminal', 'Ran the command, and saw a version number'] },
    { t: 'do', h: 'Run a Lua file',
      md: 'In your projects folder, make a file called hello.lua, with the line `print("Hello from my own computer")`. Save it, and run it from the editor’s own terminal, under View, then Terminal.\n\nThe editor can help with Lua too: in its Extensions panel, search for Lua, and install the one by sumneko. It underlines mistakes as you type.',
      code: 'lua hello.lua',
      items: ['Made hello.lua, and saved it', 'Ran it, and saw the message'] },
    { t: 'choice', q: 'A friend’s game uses LuaJIT, which follows an older version of Lua. Which of these lines won’t work there?',
      opts: ['`print(7 // 2)`', '`print(7 / 2)`', '`print(#"hi")`', '`print(math.floor(3.5))`'], a: 0,
      why: '`//` arrived in Lua 5.3, and LuaJIT follows Lua 5.1. `math.floor(7 / 2)` works in every version.' },
    { t: 'do', h: 'Bring something across',
      md: 'Open the Playground in Loop, go to Projects, and copy the guessing game from the build in Unit 2. Paste it into a file called guess.lua, and run it. In a real terminal, `io.read()` waits for you to type a guess and press Enter.\n\nThen change the secret number, so that it’s picked at random each time: `local secret = math.random(1, 100)`. Lua 5.4 gives different numbers each time it runs. In 5.3, put `math.randomseed(os.time())` on the line before, or it picks the same number every time.',
      code: 'lua guess.lua',
      items: ['Played the guessing game on my own computer', 'Made the secret number random'] }
  ] });

  add(COURSE_TS, { id: 'ts4lr', title: 'Now for real: TypeScript', blurb: 'Run TypeScript on your own computer, and check its types', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT },
    NODE, EDITOR,
    { t: 'do', h: 'Run a TypeScript file',
      md: 'In your projects folder, make a file called hello.ts with two lines: `const who: string = "world";` and `console.log("Hello, " + who);`. Save it.\n\nNode.js runs a TypeScript file as it is. It removes the types, just as Loop does, and runs what’s left. Run it from the editor’s own terminal, under View, then Terminal.',
      code: 'node hello.ts',
      items: ['Made hello.ts, and saved it', 'Ran it, and saw the message'] },
    { t: 'do', h: 'Check the types',
      md: 'Node.js doesn’t check the types. It only removes them. The checking is done by the TypeScript compiler, called tsc. Install it in your projects folder, then ask it to check hello.ts without writing any files.\n\nThen change `"world"` to a number, check again, and read the error. The editor shows the same errors as you type, underlined in red.',
      code: 'npm install --save-dev typescript\nnpx tsc --noEmit --strict hello.ts',
      items: ['Installed TypeScript in my projects folder', 'Checked hello.ts, and saw no errors', 'Broke a type on purpose, and saw tsc report it'] },
    { t: 'choice', q: 'Node.js runs a file that has a type error in it without complaint. Why?',
      opts: ['It removes the types without checking them', 'Node.js fixes type errors as it runs', 'Type errors only matter in a browser', 'It only runs files that tsc has checked'], a: 0,
      why: 'Running and checking are separate jobs. Node.js runs, and tsc checks, which is why projects check with tsc too, in the editor or before anything goes live.' },
    { t: 'do', h: 'Bring something across',
      md: 'Open the Playground in Loop, go to Projects, and copy the pizza order from the last build. Paste it into a new file called pizza.ts, check it with tsc, and run it with node. Then add a topping of your own to the menu.',
      items: ['Checked and ran the pizza order on my own computer', 'Added a topping, and saw the order still check'] }
  ] });

  if (typeof COURSE_RS !== 'undefined') add(COURSE_RS, { id: 'rs4lr', title: 'Now for real: Packet Tracer', blurb: 'Cisco’s own simulator, and then a real switch', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson takes you to Cisco’s own practice network, and then to real hardware.') },
    { t: 'do', h: 'Install Packet Tracer',
      md: 'Packet Tracer is Cisco’s network simulator, used in its own courses. It’s free: make an account at netacad.com, Cisco Networking Academy, and enrol in its free course on getting started with Packet Tracer. The download for Windows, macOS or Linux is there.\n\nOnly ever download it from Cisco. Copies offered elsewhere aren’t to be trusted.',
      items: ['Made a Networking Academy account', 'Enrolled in the free Packet Tracer course', 'Installed Packet Tracer, and opened it'] },
    { t: 'do', h: 'Build the practice office',
      md: 'In Packet Tracer, drag in a router, two switches and five PCs, and cable them as the practice office was: the router’s g0/0 to the first switch, g0/1 to the second. Give each PC its address and gateway on its Desktop tab, under IP Configuration.\n\nClick the router, open its CLI tab, and you’re at the same prompt as in this course.',
      code: 'enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown',
      items: ['Built and cabled the office', 'Set up the router from its CLI tab', 'Pinged a PC from the router, and saw it answer'] },
    { t: 'choice', q: 'In Packet Tracer, a PC can’t ping a PC on the other side of the router. What’s the first thing to check on the router?',
      opts: ['`show ip interface brief`: are both interfaces up?', 'Whether the router’s settings have been saved yet', 'Whether the router’s banner is set', '`show version`, for the software it runs'], a: 0,
      why: 'The same as in Loop: an interface never switched on, or an address on the wrong network, is the usual cause. Check that both PCs have the router as their gateway too.' },
    { t: 'do', h: 'A real switch, if you’d like one',
      md: 'Old business switches and routers sell cheaply second-hand, and the commands are the same. You need a console cable: USB at your end, and at the device’s end either a blue RJ45 plug or a small USB socket, depending on the model. Then a terminal program, such as PuTTY on Windows, set to serial at 9600.\n\nStart by wiping what the last owner left: `write erase`, and on a switch `delete vlan.dat` as well, because VLANs are kept in a file of their own. Then `reload`. Only ever change kit that’s yours.',
      items: ['Found the console port on the device', 'Connected at 9600, and saw a prompt', 'Wiped the old settings, and restarted it'] },
    { t: 'do', h: 'Where this leads',
      md: 'This course covers ground from the start of Cisco’s CCNA exam, one of the best-known first certificates in networking. Loop isn’t connected to Cisco, and its certificates aren’t qualifications. But everything here is real, and Packet Tracer is where many people practise for it.',
      items: ['Looked up the CCNA exam topics on Cisco’s site'] }
  ] });

  if (typeof COURSE_CW !== 'undefined') add(COURSE_CW, { id: 'cw4lr', title: 'Now for real: build one yourself', blurb: 'Free tools, a famous course, and a computer on a breadboard', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson points you to free tools and courses that take this further, as far as a computer you build yourself.') },
    { t: 'do', h: 'Logisim Evolution: circuits you can click',
      md: 'Logisim Evolution is a free, open-source program for drawing logic circuits and watching them work: click an input, and the wires light up. Download it from its page on GitHub, github.com/logisim-evolution/logisim-evolution, under Releases. The installers for Windows, macOS and Linux include everything it needs.\n\nRebuild the adders from Unit 2 with real gate symbols, and click through every input.',
      items: ['Installed Logisim Evolution', 'Built a half adder, and clicked through all four rows', 'Built the 2-bit adder from the build'] },
    { t: 'do', h: 'Nand to Tetris: a whole computer from NAND',
      md: 'Nand to Tetris is a famous course that starts where Unit 2 did, with the NAND gate, and ends with a computer that runs a game you write for it. At nand2tetris.org, the projects and the software are free, including an online IDE that runs in a browser.\n\nThe book that goes with it is The Elements of Computing Systems, by Noam Nisan and Shimon Schocken. The course is also on Coursera, in two parts, with a certificate for a fee.',
      items: ['Opened nand2tetris.org, and found Project 1', 'Built Not, And and Or from Nand in the online IDE'] },
    { t: 'do', h: 'A computer on a breadboard',
      md: 'Ben Eater’s video series on YouTube builds an 8-bit computer on breadboards from simple logic chips: a clock, registers, an adder, memory and a program counter, much like this course’s tiny CPU. The videos are free to watch.\n\nKits of the parts are sold on his site, eater.net, for anyone who wants to build it. Watching alone teaches a lot.',
      items: ['Watched the first video in the 8-bit computer series', 'Watched the clock being built'] },
    { t: 'choice', q: 'In Logisim, your half adder gives a carry of 0 when both inputs are 1. Which mistake would do that?',
      opts: ['The carry gate is an XOR, not an AND', 'The inputs need more power', 'A half adder can’t add 1 and 1', 'The sum gate is an XOR'], a: 0,
      why: '1 + 1 is 10: a sum of 0 and a carry of 1. An XOR gives 0 when both inputs are 1, so as the carry gate it loses the carry. The sum gate should be an XOR.' },
    { t: 'do', h: 'Where this leads',
      md: 'Much of this course is on the syllabus of school computer science. In England, GCSE Computer Science covers binary, hex, ASCII and Unicode, logic gates and truth tables, and the fetch-execute cycle, and A level goes on to adders, flip-flops and assembly language. Courses elsewhere, such as Scotland’s National 5 and Higher, cover much of it too.\n\nLoop’s certificates aren’t qualifications. But everything here is real, and it sits under every other course in Loop.',
      items: ['Looked up the computer science syllabus of a course I could take'] }
  ] });

  if (typeof COURSE_EL !== 'undefined') add(COURSE_EL, { id: 'el4lr', title: 'Now for real: a Pico on your desk', blurb: 'A free simulator first, then a real Pico and a breadboard', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson takes you to a free simulator first, and then to a real Pico, which costs about as much as a sandwich.') },
    { t: 'do', h: 'Try it free in Wokwi',
      md: 'Wokwi is a free electronics simulator that runs in a web browser, at wokwi.com. It has the Raspberry Pi Pico, with MicroPython, and parts to wire to it: LEDs, resistors, buttons, buzzers and more. It’s a good way to try your wiring before you buy anything.\n\nStart a new Pico project with MicroPython. Add an LED and a resistor, and wire them as on the practice board: GP15, then the resistor, then the LED’s long leg, and its short leg to a GND pin. Then paste in a program from this course.',
      as: 'mpy', code: 'from machine import Pin\nimport time\n\nled = Pin(15, Pin.OUT)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)',
      items: ['Started a Pico project in MicroPython on wokwi.com', 'Wired an LED and a resistor to GP15 and ground', 'Ran the blink, and saw the LED flash'] },
    { t: 'do', h: 'Buy a Pico',
      md: 'In December 2026 a Pico 2 costs about £5 in the UK, and a Pico 2 W, which adds Wi-Fi and Bluetooth, about £7. Raspberry Pi sells them through approved resellers, which in the UK include The Pi Hut and Pimoroni. Check the price on the day.\n\nGet one with headers: the pins come soldered on, for about £1 more, so it plugs straight into a breadboard. You also need a micro USB cable that carries data, not one that only charges. A starter kit with a breadboard, jumper wires, LEDs, 330 Ω resistors, buttons, a buzzer and a light sensor costs about £10 to £30.',
      items: ['Chose a Pico, with headers', 'Found a micro USB cable that carries data', 'Got a breadboard, wires, LEDs, resistors and a button'] },
    { t: 'do', h: 'Thonny, and MicroPython on the Pico',
      md: 'Thonny is a free Python editor, made for learners, which can talk to a Pico. Get it from thonny.org.\n\nA new Pico needs MicroPython put on it once. Hold down its BOOTSEL button while you plug it into the computer, and it shows up as a drive. In Thonny, open Tools, then Options, then Interpreter, choose MicroPython (Raspberry Pi Pico), and follow the link to install or update MicroPython. Pick your exact board, and Thonny does the rest.\n\nThe other way: download the file for your exact board from micropython.org/download, and copy it on to that drive. The Pico restarts by itself when it’s done.',
      items: ['Installed Thonny', 'Put MicroPython on the Pico', 'Saw the `>>>` prompt in Thonny’s Shell'] },
    { t: 'do', h: 'The same blink, for real',
      md: 'Type this into Thonny and press the green Run button. The LED on the Pico itself blinks, and `Pin("LED")` finds it whichever Pico you have. The red Stop button sends the `KeyboardInterrupt` that the practice board sends after 10 seconds.\n\nSave it on the Pico as `main.py`, and it runs by itself whenever the Pico has power, from a computer or a USB battery pack.',
      as: 'mpy', code: 'from machine import Pin\nimport time\n\nled = Pin("LED", Pin.OUT)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)',
      items: ['Ran the blink, and saw the Pico’s LED flash', 'Stopped it with the Stop button', 'Saved it on the Pico as main.py'] },
    { t: 'choice', q: 'You save a program on the Pico as `main.py`. What does that do?',
      opts: ['It runs by itself whenever the Pico gets power', 'It makes a backup copy on your computer', 'It runs once, and is then deleted', 'It updates MicroPython on the Pico'], a: 0,
      why: 'When MicroPython starts, it runs `main.py` if there is one. That’s how a gadget works away from a computer.' },
    { t: 'do', h: 'Wire up the red LED',
      md: 'With the Pico unplugged, push it into the breadboard across the middle gap. Wire GP15, which is pin 20, to a 330 Ω resistor, the resistor to the LED’s long leg, and the short leg to a GND pin: pin 18 is the nearest. Plug in, and run the blink with `Pin(15)`.\n\nKeep to the rules from Unit 1: 3.3 volts, an LED always with its resistor, and nothing ever connected to the mains.',
      items: ['Wired GP15 to a resistor and an LED, and back to ground', 'Saw the red LED blink', 'Added a button on GP16 to ground, and made the LED follow it'] },
    { t: 'do', h: 'Where this leads',
      md: 'This course covers some of the ground of school electronics, such as Ohm’s law and resistors, which are part of GCSE Electronics. Loop’s certificates aren’t qualifications, but everything here works on a real Pico.\n\nFrom here, the same pins drive motors through a driver board, read temperature and distance sensors, and, on a Pico W or Pico 2 W, talk to the internet.',
      items: ['Chose a gadget to build next'] }
  ] });

  if (typeof COURSE_IT !== 'undefined') add(COURSE_IT, { id: 'it4lr', title: 'Now for real: your own Windows PC', blurb: 'Command Prompt and Terminal, safely', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson takes you to the Command Prompt on a Windows PC of your own.') },
    { t: 'do', h: 'Open Command Prompt',
      md: 'On Windows 11, right-click the Start button and choose Terminal. It opens with PowerShell, which comes in Level 2. The arrow beside the tab offers Command Prompt, and everything in this course works there.\n\nOn a Mac, or a computer running Linux, there’s no Command Prompt: the Linux course is the one to take there, and this one waits for a Windows PC.',
      items: ['Opened Terminal on a Windows PC of my own', 'Opened a Command Prompt tab', 'Saw a prompt ending in my own user folder'] },
    { t: 'do', h: 'Look, and change nothing',
      md: 'These commands only read, so they’re safe to try on any PC that’s yours. Compare what they show with OFFICE-PC14: your address, your router, your DNS servers, and when your PC last really started.',
      code: 'hostname\nwhoami\nipconfig /all\nping 1.1.1.1\nnslookup example.com\nsysteminfo | find "Boot Time"\ntasklist',
      items: ['Found my PC’s address and its router', 'Pinged 1.1.1.1, and read the statistics', 'Found when my PC last really started'] },
    { t: 'choice', q: 'On your own PC, which of these is safe to try just to see what happens?',
      opts: ['`ipconfig /all`', '`ipconfig /release`', '`taskkill /im svchost.exe /f`', '`del /q *`'], a: 0, mono: true,
      why: '`/all` only reads. `/release` takes the PC off the network, ending `svchost.exe` can stop Windows working, and `del /q *` deletes without asking.' },
    { t: 'do', h: 'The ones that change things',
      md: '`taskkill`, `del`, `net user`, `ipconfig /release`, `sfc`, `chkdsk /f` and `shutdown` change things, so use them on a PC you’re responsible for, and only when there’s a reason.\n\nA work PC belongs to your employer: follow its rules, and many don’t allow staff to run these at all. Only ever work on machines you’re allowed to look after, and never use these to get into someone else’s account or files.',
      items: ['Opened Terminal as administrator on my own PC, from the Start button’s right-click menu', 'Ran `sfc /scannow`, and read what it found'] },
    { t: 'do', h: 'Where this leads',
      md: 'IT support is where many careers in IT start: on a service desk answering tickets, then hands-on support, then networks, security or the cloud.\n\nThis course covers ground from CompTIA A+, one of the best-known first certificates in IT support, whose current version, V15, is exams 220-1201 and 220-1202. Loop isn’t connected to CompTIA, and its certificates aren’t qualifications. Microsoft’s own guide to every command is on learn.microsoft.com, under Windows commands.',
      items: ['Looked up the A+ exam objectives on CompTIA’s site', 'Found Microsoft’s Windows commands reference'] }
  ] });

  if (typeof COURSE_PS !== 'undefined') add(COURSE_PS, { id: 'ps4lr', title: 'Now for real: PowerShell on your own PC', blurb: 'The window, an editor, and your first script', steps: [
    { t: 'learn', h: 'Out of the app', md: OUT.replace('This lesson gets you set up.', 'This lesson takes you to PowerShell on a Windows PC of your own.') },
    { t: 'do', h: 'Open PowerShell',
      md: 'On Windows 11, right-click the Start button and choose Terminal. It opens with PowerShell, unless someone has changed it.\n\n`$PSVersionTable` says which one you have. 5.1 is Windows PowerShell, which came with the PC and is what this course uses. 7 is PowerShell, a newer one that’s installed separately. On Windows, everything in this level works in both.\n\n7 also runs on a Mac and Linux, but short names such as `ls` and `mv` belong to the computer itself there, so use the full names.',
      code: '$PSVersionTable.PSVersion\nGet-Location', items: ['Opened a window with a prompt starting PS', 'Found which version I have'] },
    { t: 'do', h: 'Look, and change nothing',
      md: 'These only read, so they’re safe on any PC that’s yours. The third one finds the ten biggest files in your Downloads.',
      code: 'Get-Date\nGet-ChildItem\nGet-ChildItem ~\\Downloads -File |\n  Sort-Object Length -Descending |\n  Select-Object Name, Length -First 10',
      items: ['Listed the files in my own folder', 'Found the biggest file in my Downloads'] },
    { t: 'choice', q: 'You’re about to run a line that deletes old files from your own Downloads folder. What do you do first?',
      opts: ['Add `-WhatIf` to the end, and read what it lists', 'Close every other window, so that it runs faster', 'Run it as an administrator, to be on the safe side', 'Copy it from a website, so you know that it’s right'], a: 0,
      why: 'On your own PC the files are real, and `Remove-Item` doesn’t use the Recycle Bin. A rehearsal takes two seconds.' },
    { t: 'do', h: 'Somewhere to write scripts',
      md: 'Notepad will do. Visual Studio Code is better: it’s free, and its PowerShell extension colours your script and finishes words for you.\n\nMake a folder called Scripts in your Documents. In it, save a file called hello.ps1 with these two lines.',
      code: '$name = $env:USERNAME\n"Good morning, $name"', items: ['Made a folder for my scripts', 'Saved hello.ps1 in it'] },
    { t: 'do', h: 'Run it',
      md: 'Go into the folder with `Set-Location`, then type `.\\hello.ps1`. If PowerShell says that running scripts is disabled, this line lets the ones you write yourself run, for you and nobody else.\n\nA PC from work or school belongs to them, and may not let you change this. Ask before you try.',
      code: 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', items: ['Ran a script I wrote, on my own PC'] },
    { t: 'do', h: 'Where this leads',
      md: 'Almost everything in Windows can be done from PowerShell, and so can Microsoft 365 and Azure. The people who look after a company’s computers use it every day.\n\nMicrosoft’s own guide is on learn.microsoft.com, under PowerShell, and it’s free. Pick one job you do every week, and make that your first real script. The IT support course uses PowerShell to look after PCs, if that’s where you’re heading.',
      items: ['Chose a job of my own to script', 'Found the PowerShell pages on Microsoft Learn'] }
  ] });
})();
