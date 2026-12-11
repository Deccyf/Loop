/* Ethical hacking, Level 3 (units 9 to 12): how websites are broken into, in outline, and how each weakness is found and fixed;
   testing with permission, and writing up what you find; the cryptography in daily use; and watching for trouble.
   Like the rest of this course it is defensive: every example is something to spot, check or fix on a machine that is yours to test.
   The practice machine gained sha256sum -c, grep -f, certificate details in curl -v, and a way to try a port from another machine, for this level. */
var S3_ACCESS = `cat > access.log << 'EOF'\n203.0.113.50 - - [06/Dec/2026:02:10:01 +0000] "GET /login HTTP/1.1" 200 1204\n203.0.113.50 - - [06/Dec/2026:02:10:09 +0000] "GET /invoice/1001 HTTP/1.1" 200 5031\n203.0.113.50 - - [06/Dec/2026:02:10:10 +0000] "GET /invoice/1002 HTTP/1.1" 200 4872\n203.0.113.50 - - [06/Dec/2026:02:10:11 +0000] "GET /invoice/1003 HTTP/1.1" 200 5110\n203.0.113.50 - - [06/Dec/2026:02:10:12 +0000] "GET /invoice/1004 HTTP/1.1" 404 312\n203.0.113.50 - - [06/Dec/2026:02:10:13 +0000] "GET /invoice/1005 HTTP/1.1" 200 4990\n203.0.113.50 - - [06/Dec/2026:02:10:14 +0000] "GET /invoice/1006 HTTP/1.1" 200 5204\n198.51.100.25 - - [06/Dec/2026:07:30:00 +0000] "GET /robots.txt HTTP/1.1" 200 68\n192.168.1.51 - - [06/Dec/2026:09:14:02 +0000] "GET / HTTP/1.1" 200 2310\n192.168.1.51 - - [06/Dec/2026:09:14:09 +0000] "GET /invoice/1041 HTTP/1.1" 200 5120\n192.168.1.60 - - [06/Dec/2026:09:20:44 +0000] "GET /invoice/1077 HTTP/1.1" 200 4980\n192.168.1.51 - - [06/Dec/2026:09:31:20 +0000] "GET /invoice/1041 HTTP/1.1" 200 5120\nEOF`;
var S3_SHOP = `mkdir -p projects/shop\ncat > projects/shop/orders.py << 'EOF'\ndef find_order(db, order_id):\n    return db.execute("SELECT * FROM orders WHERE id = ?", [order_id])\nEOF\ncat > projects/shop/search.py << 'EOF'\ndef search(db, term):\n    return db.execute("SELECT * FROM products WHERE name = '" + term + "'")\n\ndef by_owner(db, owner):\n    return db.execute("SELECT * FROM products WHERE owner = ?", [owner])\nEOF\ncat > projects/shop/reports.py << 'EOF'\ndef monthly(db, month):\n    query = "SELECT total FROM sales WHERE month = " + month\n    return db.execute(query)\nEOF`;
var S3_NAMES = `printf 'ada\\nben99\\nx\\nroot; rm\\nCharlotte\\nsam_w\\nthis-name-is-far-too-long\\nzed7\\n' > names.txt`;
var S3_SECRETS = `mkdir -p projects/app keys\ncat > projects/app/config.py << 'EOF'\nDB_HOST = "localhost"\nDB_PASSWORD = "correct-horse-7"\nEOF\necho "API_KEY=demo-key-not-a-real-one" > projects/app/.env\nprintf '#!/bin/bash\\n# uploads the site; asks for the password each time\\nscp -r site sam@nas.home:www/\\n' > projects/app/deploy.sh\necho "A small app. Settings live in config.py." > projects/app/README.md\necho "(a pretend private key)" > keys/server.key\nchmod 644 projects/app/.env keys/server.key`;
var S3_SCOPE = `printf 'loop.example\\nshop.example\\nwww.shop.example\\n192.168.1.30\\n' > scope.txt\nprintf 'loop.example\\npay.example\\nshop.example\\nnews.example\\nloop.example.evil.test\\n192.168.1.30\\n' > targets.txt`;
var S3_KEY = `ssh-keygen -q\nssh-copy-id sam@nas.home`;
var S3_SRV = `sim service ftp 21\nsim service mysql 3306\nufw allow 22\nufw allow 3306\nufw enable\necho "shared notes" > shared.txt\nchmod 666 shared.txt\n` + S3_KEY;
var S3_CERTS = `sim cert shop.example soon\nsim cert news.example expired\nsim cert slow.example selfsigned`;
var S3_USERS = `printf 'ada:%s\\n' $(echo -n summer2026 | sha256sum | cut -d" " -f1) > users.txt\nprintf 'ben:%s\\n' $(echo -n kT9-vellum-otter | sha256sum | cut -d" " -f1) >> users.txt\nprintf 'cy:%s\\n' $(echo -n summer2026 | sha256sum | cut -d" " -f1) >> users.txt\nprintf 'dee:%s\\n' $(echo -n password1 | sha256sum | cut -d" " -f1) >> users.txt\nprintf 'eli:%s\\n' $(echo -n summer2026 | sha256sum | cut -d" " -f1) >> users.txt\nfor p in 123456 password1 qwerty summer2026 letmein; do echo -n $p | sha256sum | cut -d" " -f1 >> breached.txt; done`;
var S3_AUTH = `cat >> /var/log/auth.log << 'EOF'\nDec  6 03:10:01 loop sshd[2211]: Failed password for root from 203.0.113.50 port 40022 ssh2\nDec  6 03:10:03 loop sshd[2211]: Failed password for root from 203.0.113.50 port 40031 ssh2\nDec  6 03:10:05 loop sshd[2213]: Failed password for invalid user admin from 203.0.113.50 port 40044 ssh2\nDec  6 03:10:07 loop sshd[2213]: Failed password for invalid user test from 203.0.113.50 port 40058 ssh2\nDec  6 03:10:09 loop sshd[2215]: Failed password for sam from 203.0.113.50 port 40061 ssh2\nDec  6 03:10:11 loop sshd[2215]: Failed password for root from 203.0.113.50 port 40077 ssh2\nDec  6 04:22:40 loop sshd[2290]: Failed password for invalid user pi from 198.51.100.77 port 51200 ssh2\nDec  6 04:22:44 loop sshd[2290]: Failed password for root from 198.51.100.77 port 51214 ssh2\nDec  6 09:39:58 loop sshd[2302]: Failed password for sam from 192.168.1.51 port 50310 ssh2\nEOF`;
var S3_BASE = `sha256sum /etc/passwd /etc/hosts /etc/hostname notes.txt > baseline.txt\nss -tln > ports.base\necho "intruder:x:0:0::/root:/bin/bash" >> /etc/passwd\necho "203.0.113.50 updates.example" >> /etc/hosts\nsim service helper 4444`;
var S3_A1 = `ss -tln > ports.txt\napt list --upgradable > updates.txt\nfind /home/sam -type f -perm -o+w > files.txt`;
var S3_A2 = S3_A1 + `\necho "HIGH | port 3306, the database, is open to every address | allow it from the app server only" > findings.txt\necho "MEDIUM | three updates are waiting | install them" >> findings.txt\necho "LOW | shared.txt can be changed by any user | chmod o-w shared.txt" >> findings.txt`;
var S3_A3 = S3_A2 + `\nsudo ufw delete allow 3306\nssh sam@nas.home nc -zv 192.168.1.42 3306 > retest.txt 2>&1`;
var S3_W1 = `grep "Failed password" /var/log/auth.log | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn > offenders.txt`;
var S3_W2 = S3_W1 + `\nsudo ufw deny from $(head -1 offenders.txt | awk '{print $3}')`;
var S3_W3 = S3_W2 + `\nsha256sum -c baseline.txt 2> /dev/null | grep FAILED > report.txt\nss -tln > ports.now\ndiff ports.base ports.now >> report.txt`;
COURSE_SEC.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'sc9', title: 'How websites are broken into',
    lessons: [
      {
        id: 'sc9l1', title: 'Who may see what', blurb: 'The commonest weakness of all, and how it shows in the logs',
        steps: [
          { t: 'learn', h: 'Two different questions',
            md: 'A website has to answer two questions about every request. **Who are you?** is authentication: the login. **Are you allowed this?** is authorisation, and it has to be asked again for every single thing that’s requested.\n\nThe commonest serious weakness on the web is a site that asks the first question and forgets the second. Say your invoice is at an address ending `/invoice/1041`. If the site only checks that somebody is logged in, then changing the number shows a stranger’s invoice. Nothing was broken or guessed: the site simply never asked whether that invoice was yours.',
            setup: S3_ACCESS, code: `head -3 access.log` },
          { t: 'choice', q: 'A logged-in customer asks for an order that belongs to somebody else, and the site shows it. Which check is missing?',
            opts: ['Authorisation: is this order theirs?', 'Authentication: are they logged in?', 'Encryption: was the page sent over HTTPS?', 'Validation: is the order number a number?'], a: 0,
            why: 'They proved who they are, so authentication worked. What nobody checked was whether that person may see that order. HTTPS only keeps outsiders from reading the traffic on the way.' },
          { t: 'learn', h: 'What it looks like from the server',
            md: 'Each line of a web server’s access log is one request: the caller’s address, the time, what was asked for, and the status code sent back. `awk` picks out columns: the address is `$1`, the path `$7` and the status `$9`.\n\nReal customers ask for their own invoice, now and then. Look at the first address here: six invoices, one after another, a second apart, at two in the morning. Somebody is walking through the numbers.',
            setup: S3_ACCESS, code: `grep "/invoice/" access.log | awk '{print $1, $7, $9}'` },
          { t: 'choice', q: 'The log shows the server answering `200` each time that caller asked for somebody else’s invoice. What should it have answered?',
            opts: ['403 or 404: not allowed, or nothing here for you', '200, but with a warning on the page', '301, sending them to the login page', '500, a server error'], a: 0,
            why: '200 means “here it is”. A site that checks ownership answers 403, forbidden, or 404, so as not to reveal that the record exists at all. In a review of your own logs, a 200 for a record that wasn’t the caller’s is the thing to hunt for.' },
          { t: 'learn', h: 'Counting by caller',
            md: 'With thousands of lines, count instead of reading. Print the address column, sort it so that equal lines sit together, and let `uniq -c` count each one. A last `sort -rn` puts the biggest count at the top.',
            setup: S3_ACCESS, code: `grep "/invoice/" access.log | awk '{print $1}' | sort | uniq -c | sort -rn` },
          { t: 'choice', q: 'Where does the fix for this weakness have to live?',
            opts: ['On the server: every request checks that the record belongs to the caller', 'In the page: hide the links to other people’s records', 'In the address: use longer numbers that are harder to guess', 'In the browser: check with JavaScript before asking'], a: 0,
            why: 'Anything in the page or the browser is under the caller’s control, and can be skipped. Hard-to-guess numbers help a little, but they leak in emails and logs. Only a check on the server, on every request, closes it.' },
          { t: 'code', q: 'Which caller asked for the most invoices? Print that one address, and nothing else.', starter: ``, setup: S3_ACCESS,
            alt: `for n in 1 2 3 4 5 6 7 8; do echo "198.51.100.77 - - [06/Dec/2026:11:00:0$n +0000] \\"GET /invoice/20$n HTTP/1.1\\" 200 5000" >> access.log; done`,
            nudge: 'Build the count table from the card above, keep its top line, and then print only the column that holds the address.',
            hint: '`grep "/invoice/" access.log | awk \'{print $1}\' | sort | uniq -c | sort -rn | head -1 | awk \'{print $2}\'`. After `uniq -c`, the count is the first column and the address the second.',
            sol: `grep "/invoice/" access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head -1 | awk '{print $2}'` },
          { t: 'code', q: 'The owner needs to know whose invoices were seen. List the invoice paths that 203.0.113.50 was really given: its requests that were answered with status 200.', starter: ``, setup: S3_ACCESS,
            alt: `echo '203.0.113.50 - - [06/Dec/2026:02:10:15 +0000] "GET /invoice/1007 HTTP/1.1" 403 120' >> access.log\necho '203.0.113.50 - - [06/Dec/2026:02:10:16 +0000] "GET /invoice/1008 HTTP/1.1" 200 5001' >> access.log`,
            nudge: '`awk` can test two columns at once, with `&&` between the tests, and print a third. The login page isn’t an invoice.',
            hint: '`grep "/invoice/" access.log | awk \'$1 == "203.0.113.50" && $9 == 200 {print $7}\'`.',
            sol: `grep "/invoice/" access.log | awk '$1 == "203.0.113.50" && $9 == 200 {print $7}'` }
        ]
      },
      {
        id: 'sc9l2', title: 'Input you can’t trust', blurb: 'Finding the places where data can turn into instructions',
        steps: [
          { t: 'learn', h: 'Three defences',
            md: 'In Level 1 you saw the idea behind injection: a program glues something a user typed into a command, and the typing is carried out as part of the command. It’s been on lists of the worst web weaknesses for over twenty years.\n\nThere are three defences, and good code uses all of them.\n\n**Check what comes in.** Decide what a valid value looks like, and refuse everything else.\n**Keep data apart from commands.** Hand the value to the database separately, so that it can only ever be treated as data.\n**Make it harmless on the way out.** Show what people typed as text, never as part of the page.',
            setup: S3_SHOP, code: `cat projects/shop/orders.py` },
          { t: 'spot', q: 'A code review. Which line builds a database query in a way that lets a visitor’s typing become part of the command?',
            code: `def search(db, term):\n    query = "SELECT * FROM products WHERE name = '" + term + "'"\n    return db.execute(query)`, a: 2,
            why: 'The `+` glues whatever the visitor typed straight into the text of the query. The safe form keeps them apart: `db.execute("SELECT * FROM products WHERE name = ?", [term])`. The `?` is a placeholder, and the database fills it in as data, whatever it contains.' },
          { t: 'learn', h: 'Reviewing code with grep',
            md: 'You don’t have to read a whole project to find the risky places. A query being built with `+` leaves a mark: a quote mark, a space and a plus sign. `grep -rn` searches every file under a folder, and gives the file and line number of each match.\n\nEvery hit needs a person to look at it. Some will be harmless, and that’s fine: the search is there to tell you where to look.',
            setup: S3_SHOP, code: `grep -rn '" +' projects/shop` },
          { t: 'choice', q: 'A sign-up form asks for a username. Which rule is the safer one?',
            opts: ['Accept only 3 to 12 lower-case letters and digits', 'Refuse any name that contains a quote mark', 'Refuse any name on a list of dangerous words', 'Accept anything, and tidy it up afterwards'], a: 0,
            why: 'Saying what’s allowed is safer than listing what isn’t, because nobody can list every dangerous thing. A rule that names the allowed characters and the allowed length turns away what you never thought of.' },
          { t: 'learn', h: 'An allow-list, tested',
            md: 'That rule can be written as a pattern: `[a-z0-9]{3,12}` means 3 to 12 characters, each a lower-case letter or a digit. `grep -E` understands that form, and `-x` insists that the whole line matches, not just a piece of it.\n\nAdd `-v` to turn it round, and you get the names the rule would refuse.',
            setup: S3_NAMES, code: `cat names.txt\ngrep -xE "[a-z0-9]{3,12}" names.txt` },
          { t: 'choice', q: 'A comment box shows visitors what other people have written. Somebody types a comment that contains page markup. What should the site do with it?',
            opts: ['Show it as plain text, exactly as typed', 'Treat it as part of the page', 'Delete the whole comment in silence', 'Show it, but only to its author'], a: 0,
            why: 'This is the third defence. Text from a visitor is turned into harmless characters before it’s put into a page, so that a browser shows it and never acts on it. Good web frameworks do this for you unless you switch it off.' },
          { t: 'code', q: 'Review the shop’s code. Show every line under projects/shop where text is being joined onto a query with a plus sign, with its file name and line number.', starter: ``, setup: S3_SHOP,
            alt: `printf 'def remove(db, sku):\\n    db.execute("DELETE FROM products WHERE sku = " + sku)\\n' > projects/shop/admin.py`,
            nudge: 'A glued query has a closing quote mark, a space and a plus sign. `grep` needs `-r` to go through a folder, and `-n` for line numbers.',
            hint: '`grep -rn \'" +\' projects/shop`. The pattern is in single quotes, because it holds a double quote.',
            sol: `grep -rn '" +' projects/shop` },
          { t: 'code', q: 'The sign-up rule is 3 to 12 lower-case letters and digits. Print the names in names.txt that the rule refuses.', starter: ``, setup: S3_NAMES,
            alt: `printf 'ok123\\nNo\\nabcdefghijklm\\n' >> names.txt`,
            nudge: 'The pattern for an allowed name is in the card above. `-x` makes it match the whole line, and `-v` shows the lines that don’t match.',
            hint: '`grep -vxE "[a-z0-9]{3,12}" names.txt`.',
            sol: `grep -vxE "[a-z0-9]{3,12}" names.txt` }
        ]
      },
      {
        id: 'sc9l3', title: 'Secrets in the wrong place', blurb: 'Passwords and keys that anybody could read',
        steps: [
          { t: 'learn', h: 'Where secrets leak',
            md: 'A password in a file is only as safe as the file. Passwords and keys turn up in source code, in settings files that every user can read, in backups, and in projects published for the world to see. Attackers search for them, and it’s among the first things they do.\n\nSo search first. `grep -rn` goes through a whole folder, and `-i` ignores capitals.',
            setup: S3_SECRETS, code: `grep -rni "password" projects` },
          { t: 'learn', h: 'Who can read it',
            md: 'Then look at who can read the files that hold secrets. In `ls -l`, the last three permission letters are for everybody else on the machine. An `r` there, on a file with a key in it, is a finding.\n\n`chmod 600` leaves a file readable and writable by its owner, and by nobody else.',
            setup: S3_SECRETS, code: `ls -la projects/app\nchmod 600 projects/app/.env\nls -la projects/app/.env` },
          { t: 'choice', q: 'A key was saved into a project by mistake, shared with Git, and then deleted in the next commit. Is it safe now?',
            opts: ['No: the old commit still holds it, so the key must be replaced', 'Yes: the file has gone', 'Yes, once the project has been pushed again', 'Only if nobody has made a copy since'], a: 0,
            why: 'Version control keeps every old version, which is its whole purpose. Anybody with the history has the key. The only fix is to cancel that key and make a new one, which is called rotating it.' },
          { t: 'learn', h: 'Keeping secrets out of code',
            md: 'The lasting fix is that code never contains a secret. The program reads it when it starts, from a place that isn’t shared: a variable in its environment, or a file that only its owner can read and that’s never added to the project.\n\nThen the code can be published without giving anything away.',
            setup: S3_SECRETS, code: `cat projects/app/.env\nfind . -name "*.env" -perm -o+r` },
          { t: 'choice', q: 'You find that a live key for a payment service has been readable by every user of a shared machine for months. What comes first?',
            opts: ['Replace the key with a new one, so that the old one stops working', 'Tighten the file’s permissions straight away', 'Delete the file so nobody else can read it', 'Search the logs for who read it'], a: 0,
            why: 'Assume it has been copied. Tightening the permissions stops new readers, but the old key still opens the door for anybody who already has it. Rotate first, then tidy up, then investigate.' },
          { t: 'code', q: 'Which files under projects mention a password, in capitals or not? List the file names only.', starter: ``, setup: S3_SECRETS,
            alt: `echo "the PASSWORD is in the usual place" > projects/app/notes.txt`,
            nudge: '`grep` has an option that prints only the names of files with a match, one that ignores capitals, and one that searches a whole folder.',
            hint: '`grep -rli password projects`. `-l` lists file names in place of the matching lines.',
            sol: `grep -rli password projects` },
          { t: 'code', q: 'Two files hold secrets and can be read by every user: projects/app/.env and keys/server.key. Change both, so that only you can read or write them.', starter: ``, setup: S3_SECRETS,
            nudge: 'One `chmod` can change several files. The mode wanted is read and write for the owner, and nothing for anybody else.',
            hint: '`chmod 600 projects/app/.env keys/server.key`.',
            sol: `chmod 600 projects/app/.env keys/server.key` },
          { t: 'code', q: 'Check the whole of your home folder: list every file whose name ends in `.env` and that other users can read.', starter: ``, setup: S3_SECRETS,
            alt: `mkdir -p projects/old\necho "TOKEN=another-pretend-one" > projects/old/.env\necho "SAFE=1" > projects/safe.env\nchmod 600 projects/safe.env`,
            nudge: '`find` can test the name and the permissions together. `-perm -o+r` means that others can read it.',
            hint: '`find . -name "*.env" -perm -o+r`.',
            sol: `find . -name "*.env" -perm -o+r` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'sc10', title: 'Testing, with permission',
    lessons: [
      {
        id: 'sc10l1', title: 'Scope, and the rules', blurb: 'What you may test, written down before you start',
        steps: [
          { t: 'learn', h: 'Permission has a shape',
            md: 'Level 1 said it plainly: testing a system without permission is a crime, in the UK under the Computer Misuse Act, whatever your intentions. Professional testing begins with a document, agreed and signed before anything is touched.\n\nIt says **who** is testing, **what** they may test, which is the scope, **when**, **what’s off limits**, and **who to ring** if something breaks. A tester who steps outside it has no more right to be there than a burglar.\n\nA scope is usually a list, like this one.',
            setup: S3_SCOPE, code: `cat scope.txt` },
          { t: 'choice', q: 'A shop hires you to test shop.example. Its payment page turns out to be run by another company, at pay.example. May you test that too?',
            opts: ['No: the shop can’t give permission for a system it doesn’t own', 'Yes: it’s part of the shop’s website', 'Yes, as long as you’re gentle with it', 'Only outside office hours, when it’s quiet'], a: 0,
            why: 'Permission has to come from whoever owns the system. The shop’s signature covers the shop’s machines and nothing else. Tell the shop what you saw, and leave the other company’s system alone.' },
          { t: 'learn', h: 'Check before every action',
            md: 'Careful testers check each target against the scope before they run anything, and build the check into their tools. One look-alike name typed in a hurry is all it takes to end up on somebody else’s machine.\n\n`grep -x` matches whole lines only, and `-f` reads its patterns from a file. Together they keep the targets that appear in the scope exactly, and `-v` turns that round.',
            setup: S3_SCOPE, code: `cat targets.txt\ngrep -xf scope.txt targets.txt` },
          { t: 'choice', q: 'Why does the check need `-x`, for whole lines only?',
            opts: ['Without it, `loop.example.evil.test` passes, as it contains `loop.example`', 'Without it, the search is much slower', 'Without it, capitals wouldn’t match', 'Without it, addresses made of numbers are skipped'], a: 0,
            why: 'A name that contains an allowed name isn’t an allowed name. Look-alike names such as that one are registered on purpose, by people who hope somebody will be careless.' },
          { t: 'learn', h: 'When you find something by accident',
            md: 'Sometimes you notice a weakness without looking for one: an address that shows too much, or a file left where anybody can fetch it. The right course is short.\n\nStop. Don’t dig deeper to see how bad it is. Write down what you saw and when. Tell the owner privately: many sites publish a contact for this in a file called `security.txt`. Then give them time to fix it before saying anything in public.\n\nThat’s called responsible disclosure, and it keeps you on the right side of the law as well as the right side of the owner.',
            code: `curl -s https://loop.example | head -3` },
          { t: 'choice', q: 'You spot that a local club’s website shows every member’s address to anybody. What do you do?',
            opts: ['Tell the club privately, with what you saw, and look no further', 'Download the list, as proof', 'Post about it, so that members are warned', 'Try the admin page, to see what else is open'], a: 0,
            why: 'Downloading the list means taking personal data you’ve no right to, and trying the admin page is unauthorised access. A clear, private report is all the owner needs, and all the law allows.' },
          { t: 'code', q: 'You’ve been handed targets.txt, a list of things somebody would like tested. Show the ones you may test: those that appear, exactly, in scope.txt.', starter: ``, setup: S3_SCOPE,
            alt: `echo "www.shop.example" >> targets.txt\necho "shop.example.co" >> targets.txt`,
            nudge: '`grep` can take its patterns from a file, and can insist that a whole line matches.',
            hint: '`grep -xf scope.txt targets.txt`.',
            sol: `grep -xf scope.txt targets.txt` },
          { t: 'code', q: 'Now the list that matters more. Show the targets that must be left alone: every line of targets.txt that is not exactly in scope.', starter: ``, setup: S3_SCOPE,
            alt: `echo "www.shop.example" >> targets.txt\necho "shop.example.co" >> targets.txt`,
            nudge: 'It’s the same command as before, turned round with one more letter.',
            hint: '`grep -vxf scope.txt targets.txt`. The `-v` keeps the lines that don’t match.',
            sol: `grep -vxf scope.txt targets.txt` }
        ]
      },
      {
        id: 'sc10l2', title: 'Your machine, seen from outside', blurb: 'What a machine says about itself, and what a caller really finds',
        steps: [
          { t: 'learn', h: 'Two views of one machine',
            md: 'An audit of your own machine has two halves. From the inside, ask it what it’s running: `ss -tln` lists what’s listening, and `ufw status` lists what the firewall lets in.\n\nThis machine has an old file-transfer service and a database listening on every address. The firewall is on, and lets two ports through.',
            setup: S3_SRV, code: `ss -tln\nsudo ufw status` },
          { t: 'learn', h: 'Knock from the other side',
            md: 'The second half is to check from outside, because that’s where an attacker stands. From another machine that’s yours, try each port. `nc -zv` reports whether a port answers, and sends nothing else.\n\nThe file-transfer port times out: the firewall drops it. The database port answers. So anything on this network can talk to the database, and the firewall rule is why.',
            setup: S3_SRV, code: `ssh sam@nas.home nc -zv 192.168.1.42 21\nssh sam@nas.home nc -zv 192.168.1.42 3306`, oops: true },
          { t: 'choice', q: 'From outside, a port gives “Connection refused” at once. What does that tell you?',
            opts: ['The machine was reached, and nothing is listening on that port', 'A firewall dropped the packet on the way', 'The machine is switched off or asleep', 'The port is open, but needs a password'], a: 0,
            why: 'A refusal is an answer, so the packet got there. A firewall that drops packets gives silence and a long wait. Telling the two apart tells you whether to look at the service or at the firewall.' },
          { t: 'learn', h: 'Accounts that outlive people',
            md: 'An audit covers who can log in as well as what’s listening. Every line of /etc/passwd is an account, and the ones whose last field is a shell, not `nologin` or `false`, can open a session. An account for somebody who left months ago is an unlocked door that nobody watches.\n\n`userdel -r` removes an account along with its home folder.',
            setup: `useradd -m oldstaff`, code: `grep -v nologin /etc/passwd | cut -d: -f1\nsudo userdel -r oldstaff\ngrep -v nologin /etc/passwd | cut -d: -f1` },
          { t: 'choice', q: 'An audit finds a service you don’t recognise, listening on every address. What’s the right first move?',
            opts: ['Find out what it is and whether anything needs it, before changing anything', 'Stop it at once', 'Block it with the firewall and forget about it', 'Leave it: if it’s running, something must need it'], a: 0,
            why: 'An audit finds things, and a decision follows. Stopping something you don’t understand can break the machine’s real work. Leaving it because “it must be needed” is how forgotten services stay open for years.' },
          { t: 'blank', q: 'From the NAS, test whether port 3306 on this machine answers', setup: S3_SRV, code: `ssh sam@nas.home nc ___ 192.168.1.42 3306`, gaps: ['-zv'],
            opts: ['-zv', '-l', '-rf', '-x'],
            why: '`-z` tests the port and sends no data, and `-v` says what happened. Without `-v`, `nc` would succeed or fail in silence.' },
          { t: 'fix', q: 'The database on port 3306 should only ever be used by programs on this machine, and the firewall is letting the whole network reach it. The command below proves it. Close that port in the firewall, and leave ssh open.', setup: S3_SRV,
            starter: `ssh sam@nas.home nc -zv 192.168.1.42 3306\n`,
            nudge: 'A firewall rule is removed with `ufw delete`, followed by the rule as it was written.',
            hint: '`sudo ufw delete allow 3306` takes the rule away. Nothing else needs to change: with no rule for it, the port is dropped.',
            sol: `ssh sam@nas.home nc -zv 192.168.1.42 3306\nsudo ufw delete allow 3306` },
          { t: 'code', q: 'Somebody who left last year still has an account, called oldstaff. Remove the account and its home folder, and then list the accounts that can still log in.', starter: ``, setup: `useradd -m oldstaff`,
            show: true,
            nudge: '`userdel` with `-r` removes an account and its folder, and needs `sudo`. The accounts that can log in are the lines of /etc/passwd without `nologin`.',
            hint: '`sudo userdel -r oldstaff`, and then `grep -v nologin /etc/passwd | cut -d: -f1`.',
            sol: `sudo userdel -r oldstaff\ngrep -v nologin /etc/passwd | cut -d: -f1` }
        ]
      },
      {
        id: 'sc10l3', title: 'Build: an audit, written up', blurb: 'Three stages: evidence, findings, and a retest', build: true,
        steps: [
          { t: 'learn', h: 'A test that nobody reads changes nothing',
            md: 'What a tester is paid for is the report. Each finding says what’s wrong, how much it matters, and what to do about it. This build audits this machine, and writes up what it finds in that form.\n\nUse these three levels.\n**HIGH**: somebody outside could use it today.\n**MEDIUM**: it weakens the machine, and needs a second problem before it does harm.\n**LOW**: it’s untidy, and worth fixing when there’s time.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S3_SRV, code: `ss -tln\nsudo ufw status | tail -2` },
          { t: 'code', q: 'Stage 1. Gather the evidence, before changing anything. Save what’s listening in ports.txt, the waiting updates in updates.txt, and, in files.txt, every file under /home/sam that other users can write to.', starter: ``, setup: S3_SRV,
            nudge: 'Three commands you know, each with `>` and a file name: `ss`, `apt list` and `find` with a test on the permissions.',
            hint: '`ss -tln > ports.txt`, then `apt list --upgradable > updates.txt`, then `find /home/sam -type f -perm -o+w > files.txt`.',
            sol: S3_A1 },
          { t: 'code', carry: true, q: 'Stage 2. Write the findings in findings.txt, one line each, in the form `LEVEL | what’s wrong | what to do`. There are three: the database port that the firewall opens to everybody, the updates that are waiting, and the file that any user can change. Give each the level it deserves.', setup: S3_SRV,
            starter: S3_A1 + `\ncat files.txt\n`, hideGoal: true,
            verify: 'wc -l < findings.txt; cut -d"|" -f1 findings.txt | sort | uniq -c; grep -c "3306" findings.txt; grep -c " | .* | " findings.txt',
            nudge: 'Ask of each finding: could somebody outside use it today? Does it need a second problem? Or is it only untidy? Each line is written with `echo`, and the second and third are added with `>>`.',
            hint: 'The open database port is HIGH, the waiting updates are MEDIUM and the writable file is LOW. For example: `echo "HIGH | port 3306, the database, is open to every address | allow it from the app server only" > findings.txt`. Mention 3306 in that line, and use `>>` for the other two.',
            sol: S3_A2 },
          { t: 'code', carry: true, q: 'Stage 3. Fix the HIGH finding, and prove it. Remove the firewall rule that lets port 3306 in. Then test that port from the NAS, and save everything the test says in retest.txt.', setup: S3_SRV,
            starter: S3_A2 + `\n`, hideGoal: true,
            verify: 'sudo ufw status | grep -c 3306; grep -c "timed out" retest.txt; sudo ufw status | grep -c "^22 "',
            nudge: 'The rule goes with `ufw delete`. The test is `nc -zv` run on the NAS over `ssh`, and its message is an error, which `>` alone doesn’t catch.',
            hint: '`sudo ufw delete allow 3306`, then `ssh sam@nas.home nc -zv 192.168.1.42 3306 > retest.txt 2>&1`. The `2>&1` sends the error message into the file as well.',
            sol: S3_A3,
            why: 'Evidence, a finding with a level and a fix, and a retest that shows the fix worked. That’s the whole shape of a professional report, and the retest is the part that amateurs leave out.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'sc11', title: 'Cryptography you already use',
    lessons: [
      {
        id: 'sc11l1', title: 'Keys in pairs', blurb: 'One key to give away, and one to guard',
        steps: [
          { t: 'learn', h: 'A lock anybody can close',
            md: 'Older ciphers used one key to lock and to unlock, so two people had to share a secret before they could talk in private. Key pairs removed that problem. You make two keys that belong together. The **public** one you can give to anybody. The **private** one never leaves your machine.\n\nWhat one key locks, only the other opens. So anybody can lock a message that only you can read, and you can sign something in a way that anybody can check and nobody can forge.\n\n`ssh-keygen` makes a pair. On a real machine it first asks where to save it and for a passphrase; pressing Enter takes the default.',
            code: `ssh-keygen -q\nls -l ~/.ssh` },
          { t: 'choice', q: 'Which of the two files is it safe to email to somebody?',
            opts: ['id_ed25519.pub, the public key', 'id_ed25519, the private key', 'Either: they’re the same key in two formats', 'Neither'], a: 0,
            why: 'The public key is made to be handed out. It can lock things for you and check your signature, and it can’t unlock or sign anything. The private key is the one to guard: whoever holds it is you, as far as any server can tell.' },
          { t: 'learn', h: 'Logging in without a password',
            md: 'Put your public key on a server, and it can test you: it makes up a challenge that only the private key can answer. Nothing secret crosses the network, so there’s no password to steal on the way, and none on the server to leak.\n\n`ssh-copy-id` installs the public key on the other machine.',
            code: `ssh-keygen -q\nssh-copy-id sam@nas.home\nssh sam@nas.home hostname` },
          { t: 'learn', h: 'A private key has to be private',
            md: '`ssh` refuses to use a private key that other users of the machine can read, because a key that somebody else may have copied proves nothing. The message is loud, and worth recognising.\n\nThe fix is `chmod 600`: the owner may read and write, and nobody else may do anything.',
            setup: S3_KEY + `\nchmod 644 /home/sam/.ssh/id_ed25519`, code: `ssh sam@nas.home hostname\nchmod 600 ~/.ssh/id_ed25519\nssh sam@nas.home hostname`, oops: true },
          { t: 'choice', q: 'A laptop holding your private key is stolen. What needs doing?',
            opts: ['Take the matching public key off every server, and make a new pair', 'Nothing: the thief doesn’t have the public key', 'Change your password on each server', 'Make a new pair, and leave the old public key where it is'], a: 0,
            why: 'Until the old public key is removed, the stolen private key still opens every server it was installed on. A passphrase on the key, asked for by `ssh-keygen`, buys you the time to do it.' },
          { t: 'blank', q: 'Make the private key readable by you alone', code: `chmod ___ ~/.ssh/id_ed25519\nls -l ~/.ssh/id_ed25519`, gaps: ['600'], setup: `ssh-keygen -q\nchmod 644 /home/sam/.ssh/id_ed25519`,
            opts: ['600', '644', '755', '777'],
            why: '6 is read and write for the owner, and the two zeros give the group and everybody else nothing at all.' },
          { t: 'code', q: 'Set up a login to the NAS that needs no password. Make a key pair, install the public key on sam@nas.home, and prove it works by running `hostname` there.', starter: ``,
            nudge: 'Three commands: one makes the pair, one copies the public half to the other machine, and `ssh` with a command on the end runs that command there.',
            hint: '`ssh-keygen -q`, then `ssh-copy-id sam@nas.home`, then `ssh sam@nas.home hostname`.',
            sol: `ssh-keygen -q\nssh-copy-id sam@nas.home\nssh sam@nas.home hostname` },
          { t: 'fix', q: 'Logging in to the NAS worked yesterday, and today `ssh` refuses, as the command below shows. Read what it says, put the cause right, and log in.', setup: S3_KEY + `\nchmod 644 /home/sam/.ssh/id_ed25519`,
            starter: `ssh sam@nas.home hostname\n`,
            hideGoal: true, verify: 'ssh sam@nas.home hostname; ls -l ~/.ssh/id_ed25519 | cut -c1-10',
            nudge: 'The warning names a file and says its permissions are too open. A private key should be readable by its owner alone.',
            hint: '`chmod 600 ~/.ssh/id_ed25519`, and then `ssh sam@nas.home hostname` again.',
            sol: `ssh sam@nas.home hostname\nchmod 600 ~/.ssh/id_ed25519\nssh sam@nas.home hostname` }
        ]
      },
      {
        id: 'sc11l2', title: 'Certificates', blurb: 'What the padlock checks, and what it means when it fails',
        steps: [
          { t: 'learn', h: 'A public key with a name on it',
            md: 'HTTPS uses a key pair too. But how do you know the public key a server shows you really belongs to loop.example, and not to somebody sitting between you and it?\n\nA **certificate** answers that. It’s the site’s public key and its name, signed by a certificate authority that your machine already trusts. The authority checked that whoever asked for it controls that name.\n\n`curl -v` shows the certificate. The details arrive as messages, not as output, so `2>&1` is needed to pass them to `grep`.',
            code: `curl -vI https://loop.example 2>&1 | grep "^\\*"` },
          { t: 'choice', q: 'What does a valid certificate for shop.example prove?',
            opts: ['That you’re talking to whoever controls the name shop.example', 'That the shop is honest and pays its bills', 'That the site has no weaknesses', 'That the site is run from the UK'], a: 0,
            why: 'A certificate proves a name and nothing more. A fraudster can get a perfectly valid one for a look-alike name. The padlock says the line is private and the name is real, and says nothing about who’s at the other end.' },
          { t: 'learn', h: 'Certificates run out',
            md: 'Every certificate has an expiry date, usually a few months off, so that a stolen one doesn’t work for ever. When the date passes, every browser shows a full-page warning, and every program that talks to the site stops working. It’s among the commonest causes of an outage, and one of the easiest to prevent, by looking.\n\nToday is 6 December on this machine. The shop’s certificate has nine days left.',
            setup: S3_CERTS, code: `curl -vI https://shop.example 2>&1 | grep "expire date"\ncurl -vI https://loop.example 2>&1 | grep "expire date"` },
          { t: 'learn', h: 'When the check fails',
            md: 'If a certificate has run out, or carries the wrong name, or was signed by nobody your machine trusts, `curl` stops before it sends anything, with error 60. That’s the check doing its job.\n\n`curl -k` skips the check, and the internet is full of advice to use it. Don’t. With `-k` you have encryption, and no idea who you’re encrypted to.',
            setup: S3_CERTS, code: `curl -I https://news.example\ncurl -I https://slow.example`, oops: true },
          { t: 'choice', q: 'A script that fetches prices from a supplier starts failing with “certificate has expired”. A colleague suggests adding `-k`. What’s the right answer?',
            opts: ['No: tell the supplier their certificate needs renewing', 'Yes: it’s the standard fix', 'Yes, but only until Friday', 'Yes, as long as the script runs as root'], a: 0,
            why: 'With `-k`, the script would accept anybody who answered at that address, and would go on doing so long after the certificate was fixed, because nobody remembers to take the flag out. The fault is at the supplier’s end, and that’s where the fix belongs.' },
          { t: 'blank', q: 'Show the name the certificate was issued for', code: `curl -vI https://loop.example 2>&1 | grep "___"`, gaps: ['subject'],
            opts: ['subject', 'server', 'issuer', 'host'],
            why: 'The subject is who the certificate is for. The issuer is the authority that signed it.' },
          { t: 'code', q: 'When does the shop’s certificate run out? Show the one line of the details from `https://shop.example` that gives its expiry date.', starter: ``, setup: S3_CERTS,
            must: [[/curl/, 'Ask the site itself, with `curl -v`.']],
            nudge: 'The details come from `curl -vI`, as messages. They have to be joined to the output before `grep` can see them.',
            hint: '`curl -vI https://shop.example 2>&1 | grep "expire date"`.',
            sol: `curl -vI https://shop.example 2>&1 | grep "expire date"` },
          { t: 'fix', q: 'Somebody “fixed” this command by adding `-k`, which skips the certificate check. Take the flag out and run it properly, and save what `curl` then reports in a file called problem.txt, to send to the site’s owner.', setup: S3_CERTS,
            starter: `curl -k -sSI https://news.example\n`,
            mustNot: [[/curl[^\n|;]*\s-[a-zA-Z]*k|--insecure/, 'Take the `-k` out: it switches the certificate check off.']],
            nudge: 'An error from `curl` is a message, not output, so it’s `2>` that sends it into a file.',
            hint: '`curl -sSI https://news.example 2> problem.txt`. The `-S` makes `curl` report errors even though `-s` keeps it quiet.',
            sol: `curl -sSI https://news.example 2> problem.txt` }
        ]
      },
      {
        id: 'sc11l3', title: 'Passwords at rest', blurb: 'What a stolen table of passwords gives away',
        steps: [
          { t: 'learn', h: 'What a site should be storing',
            md: 'Level 1 showed why a site stores a hash of your password and never the password. Suppose a site did only that, and its table of users has been stolen. Here it is: each line is a name and the SHA-256 hash of that person’s password.\n\nHashes can’t be run backwards. Even so, this table gives away a good deal.',
            setup: S3_USERS, code: `cat users.txt | cut -c1-40` },
          { t: 'learn', h: 'The same password gives the same hash',
            md: 'A hash always turns the same input into the same output. So people with the same password have the same hash, and the table shows who they are without anything being cracked. `uniq -d` prints the lines that turn up more than once.\n\nThree of these five accounts share a password. An attacker goes for that one first, because a password that three people chose is likely to be a common one.',
            setup: S3_USERS, code: `cut -d: -f2 users.txt | sort | uniq -c | sort -rn | cut -c1-30` },
          { t: 'choice', q: 'A site adds a salt: a different random value for each user, mixed in before hashing and stored beside the hash. What does that change?',
            opts: ['Two people with the same password now have different hashes', 'The hash can now be turned back into the password', 'Passwords no longer need to be long', 'The table can no longer be stolen'], a: 0,
            why: 'With a salt, equal passwords stop looking equal, and a list of ready-made hashes of common passwords becomes useless: each guess has to be worked out again for every user.' },
          { t: 'learn', h: 'Checking against known leaks',
            md: 'Billions of passwords from past leaks are public, and attackers try those first. Defenders can use the same lists. If the hash of a password is on the list, the password is burnt, however clever it looked.\n\n`echo -n` leaves off the line ending, so that only the password itself is hashed. Here the hash is saved in a file, and `grep -f` looks for it in the list of leaked hashes.',
            setup: S3_USERS, code: `echo -n "summer2026" | sha256sum | cut -d" " -f1 > mine.txt\ngrep -cf mine.txt breached.txt` },
          { t: 'choice', q: 'Why are fast hashes such as SHA-256 a poor choice for storing passwords, even with a salt?',
            opts: ['An attacker with the table can try billions of guesses a second', 'They can be run backwards with enough time', 'Their output is too short to be unique', 'They give a different answer each time'], a: 0,
            why: 'SHA-256 is built for speed, which is right for checking files and wrong for passwords. Password hashes such as bcrypt and Argon2 are slow on purpose: a login takes a tenth of a second, and a billion guesses take years.' },
          { t: 'code', q: 'In the stolen table users.txt, which hash is shared by more than one account? Print that hash, and nothing else.', starter: ``, setup: S3_USERS,
            alt: `sed -i 's/^cy:.*/cy:0000000000000000000000000000000000000000000000000000000000000001/' users.txt\nsed -i 's/^eli:.*/eli:0000000000000000000000000000000000000000000000000000000000000001/' users.txt\nsed -i 's/^ada:.*/ada:0000000000000000000000000000000000000000000000000000000000000001/' users.txt`,
            nudge: 'Cut out the column of hashes, sort it so that equal ones sit together, and ask `uniq` for the lines that repeat.',
            hint: '`cut -d: -f2 users.txt | sort | uniq -d`.',
            sol: `cut -d: -f2 users.txt | sort | uniq -d` },
          { t: 'code', q: 'How many of the hashes in users.txt are on the list of leaked ones, breached.txt? Show the number of accounts at risk, on its own.', starter: ``, setup: S3_USERS,
            alt: `printf 'fay:%s\\n' $(echo -n qwerty | sha256sum | cut -d" " -f1) >> users.txt`,
            nudge: '`grep -f` takes its patterns from a file, and here the leaked hashes are the patterns. `-c` counts the lines that match.',
            hint: '`grep -cf breached.txt users.txt`. Every line of users.txt that contains a leaked hash counts once.',
            sol: `grep -cf breached.txt users.txt` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'sc12', title: 'Watching for trouble',
    lessons: [
      {
        id: 'sc12l1', title: 'Guessing at the door', blurb: 'Password guessing, seen in the logs, and stopped',
        steps: [
          { t: 'learn', h: 'Thousands of guesses a day',
            md: 'Any machine that accepts ssh from the internet is found within hours by programs that try common names and passwords, round the clock. Nobody is behind it. It’s automatic, and it shows up plainly in the log.\n\nEach failed attempt is a line saying `Failed password`, with the account that was tried and the address it came from. This machine dates its lines the classic way; Ubuntu 23.04 and later start them with a full time such as `2026-12-06T03:10:01.214503+00:00`.',
            setup: S3_AUTH, code: `grep "Failed password" /var/log/auth.log | cut -c17-` },
          { t: 'learn', h: 'Who is doing it',
            md: 'The address isn’t always in the same column, because some lines have the extra words `invalid user`. `grep -o` gets round that: it prints only the part of each line that matches, here the word `from` and the address after it. Then the usual count.\n\nOne failure from a machine at home is somebody mistyping. Six in ten seconds from an address abroad is a machine guessing.',
            setup: S3_AUTH, code: `grep "Failed password" /var/log/auth.log | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn` },
          { t: 'choice', q: 'The log shows attempts on `root`, `admin`, `test` and `pi`. What does that list tell you?',
            opts: ['It’s automatic: those are names that exist on many machines', 'Somebody who knows this machine is trying to get in', 'Those accounts have been broken into', 'The machine has four administrators'], a: 0,
            why: 'A person who knew the machine would try its real accounts. A list of stock names is a program working through its script. It’s a nuisance and not a targeted attack, and it’s still worth shutting out.' },
          { t: 'learn', h: 'Shutting one out',
            md: 'A firewall rule can refuse everything from one address. ufw reads its rules from the top and the first that matches wins, so `insert 1` puts this one ahead of the rule that lets ssh in. The count has been saved in offenders.txt. `$( )` runs a command and drops what it printed into the line, so the address comes straight from the top of that file, with no retyping.\n\nReal servers run a tool, fail2ban being the usual one, that does this automatically: so many failures in so many minutes, and the address is blocked for a while.',
            setup: S3_AUTH + `\nufw allow 22\nufw enable\n` + S3_W1, code: `head -1 offenders.txt\nsudo ufw insert 1 deny from $(head -1 offenders.txt | awk '{print $3}')\nsudo ufw status` },
          { t: 'choice', q: 'What stops this kind of guessing most thoroughly?',
            opts: ['Allowing logins by key only, with passwords switched off', 'Choosing a longer password', 'Moving ssh to a different port', 'Blocking each address as it turns up'], a: 0,
            why: 'With password logins off, there’s nothing to guess: no key, no entry. A different port cuts the noise and stops nobody who’s really looking, and blocking one address at a time never ends.' },
          { t: 'blank', q: 'Print only the matching part of each line', setup: S3_AUTH, code: `grep "Failed password" /var/log/auth.log | grep ___ "from [0-9.]*"`, gaps: ['-o'],
            opts: ['-o', '-c', '-v', '-l'],
            why: '`-o` is for only: just the text that matched, and not the whole line it was found in.' },
          { t: 'code', q: 'Make the list of offenders. Count the failed password attempts in /var/log/auth.log by the address they came from, the biggest count first, and save the table in offenders.txt.', starter: ``, setup: S3_AUTH,
            alt: `for n in 1 2 3 4 5 6 7 8; do echo "Dec  6 05:00:0$n loop sshd[2400]: Failed password for root from 198.51.100.77 port 5200$n ssh2" >> /var/log/auth.log; done`,
            nudge: 'Keep the failures, pull out the `from` and the address with `grep -o`, and count them as in the card above. The table goes into the file with `>`.',
            hint: '`grep "Failed password" /var/log/auth.log | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn > offenders.txt`.',
            sol: S3_W1 },
          { t: 'code', q: 'The `root` account is the favourite target. How many of the failed password attempts in /var/log/auth.log were aimed at root? Show the number on its own.', starter: ``, setup: S3_AUTH,
            alt: `for n in 1 2 3; do echo "Dec  6 05:00:0$n loop sshd[2400]: Failed password for root from 198.51.100.77 port 5200$n ssh2" >> /var/log/auth.log; done`,
            nudge: 'The lines wanted all contain the same four words in a row. `grep -c` counts matching lines.',
            hint: '`grep -c "Failed password for root" /var/log/auth.log`.',
            sol: `grep -c "Failed password for root" /var/log/auth.log` }
        ]
      },
      {
        id: 'sc12l2', title: 'A baseline, and what changed', blurb: 'You can only spot a change if you know how things were',
        steps: [
          { t: 'learn', h: 'Know what normal looks like',
            md: 'Level 2 listed the signs of a break-in. Most of them come down to something having changed: a new account, an edited file, a port that wasn’t open before. You can only see a change if you recorded how things were.\n\nThat record is a baseline. For files, it’s a list of checksums, made while you trust the machine. Keep a copy somewhere else as well, because an intruder who can change the files can change a list kept beside them.',
            code: `sha256sum /etc/passwd /etc/hosts /etc/hostname > baseline.txt\ncat baseline.txt | cut -c1-20,65-` },
          { t: 'learn', h: 'Checking against it',
            md: '`sha256sum -c` reads such a list, works out each checksum afresh, and compares. A file that still matches is OK, and a changed one is FAILED.\n\nThis baseline was made last week. Since then, two of the four files have changed.',
            setup: S3_BASE, code: `sha256sum -c baseline.txt`, oops: true },
          { t: 'choice', q: '`sha256sum -c` reports `/etc/passwd: FAILED`. What does that mean, exactly?',
            opts: ['The file isn’t the same as when the baseline was made', 'The file has been deleted from the machine', 'Somebody has broken in and changed it', 'The file’s permissions are wrong'], a: 0,
            why: 'It means changed, and no more than that. Adding an account properly changes /etc/passwd too. FAILED is a reason to look at what changed and to ask who did it. It isn’t a verdict.' },
          { t: 'learn', h: 'Seeing the change itself',
            md: 'Knowing which file changed is half the answer. `diff` shows the lines themselves, as long as you kept a copy to compare with. The same goes for anything that can be saved as text: here, the list of listening ports from last week against the list now.\n\nLines marked `>` are in the second file only. Something new is listening, on port 4444.',
            setup: S3_BASE, code: `ss -tln > ports.now\ndiff ports.base ports.now\ntail -1 /etc/passwd`, oops: true },
          { t: 'choice', q: 'The last line of /etc/passwd is `intruder:x:0:0::/root:/bin/bash`. What makes it so serious?',
            opts: ['Its user number is 0, which gives it root’s powers', 'It has no password set, so anybody can use it', 'Its name gives away what it’s for', 'It’s allowed to use the bash shell'], a: 0,
            why: 'The system decides what you may do by your user number, not your name. Any account with number 0 is root in all but name. An audit of accounts always looks for a second 0.' },
          { t: 'blank', q: 'Check the files against the baseline', setup: S3_BASE, code: `sha256sum ___ baseline.txt`, gaps: ['-c'],
            opts: ['-c', '-b', '-v', '-r'],
            why: '`-c` is for check. Without it, `sha256sum` would print the checksum of baseline.txt itself.' },
          { t: 'code', q: 'Which files have changed since the baseline was made? Show only the lines for the files that failed the check, with no warnings.', starter: ``, setup: S3_BASE,
            alt: `echo "one more line" >> notes.txt`,
            nudge: 'Run the check, send its warning out of sight with `2> /dev/null`, and keep the lines that say FAILED.',
            hint: '`sha256sum -c baseline.txt 2> /dev/null | grep FAILED`.',
            sol: `sha256sum -c baseline.txt 2> /dev/null | grep FAILED` },
          { t: 'code', q: 'Is anything listening now that wasn’t last week? Save the current list of listening ports in ports.now, and show how it differs from ports.base.', starter: ``, setup: S3_BASE,
            show: true, alt: `sim service extra 5555`,
            nudge: '`ss -tln` with `>` saves the list. `diff` takes the older file first and the newer one second.',
            hint: '`ss -tln > ports.now`, and then `diff ports.base ports.now`.',
            sol: `ss -tln > ports.now\ndiff ports.base ports.now` }
        ]
      },
      {
        id: 'sc12l3', title: 'Build: a morning check', blurb: 'Three stages: who knocked, shut them out, and what changed', build: true,
        steps: [
          { t: 'learn', h: 'Five minutes, every morning',
            md: 'Break-ins are rarely found by an alarm. They’re found by somebody who looks, regularly, and notices that today isn’t like yesterday. This build puts together the morning look: who tried the door overnight, shutting out the worst of them, and a report of anything that’s changed since the baseline.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S3_AUTH + `\n` + S3_BASE, code: `grep -c "Failed password" /var/log/auth.log\ncat baseline.txt | cut -c1-12,65-` },
          { t: 'code', q: 'Stage 1. Who knocked? Count the failed password attempts in /var/log/auth.log by the address they came from, the biggest count first, and save the table in offenders.txt.', starter: ``, setup: S3_AUTH + `\n` + S3_BASE,
            alt: `for n in 1 2 3 4 5 6 7 8; do echo "Dec  6 05:00:0$n loop sshd[2400]: Failed password for root from 198.51.100.77 port 5200$n ssh2" >> /var/log/auth.log; done`,
            nudge: 'Keep the failures, pull out `from` and the address with `grep -o`, count them, and sort the counts with the biggest on top.',
            hint: '`grep "Failed password" /var/log/auth.log | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn > offenders.txt`.',
            sol: S3_W1 },
          { t: 'code', carry: true, q: 'Stage 2. Shut out the worst. Refuse everything from the address at the top of offenders.txt, taking the address from the file. This machine’s firewall has no rules yet, so a plain `ufw deny from` is enough to put it first.', setup: S3_AUTH + `\n` + S3_BASE,
            starter: S3_W1 + `\n`,
            alt: `for n in 1 2 3 4 5 6 7 8; do echo "Dec  6 05:00:0$n loop sshd[2400]: Failed password for root from 198.51.100.77 port 5200$n ssh2" >> /var/log/auth.log; done`,
            nudge: 'The top line of the file holds a count, the word `from` and the address. `$( )` can hand that third column to `ufw deny from`.',
            hint: '`sudo ufw deny from $(head -1 offenders.txt | awk \'{print $3}\')`.',
            sol: S3_W2 },
          { t: 'code', carry: true, q: 'Stage 3. What changed? Start a file called report.txt with the lines for the files that fail the check against baseline.txt, and no warnings. Then save the ports that are listening now in ports.now, and add its differences from ports.base to the end of the report.', setup: S3_AUTH + `\n` + S3_BASE,
            starter: S3_W2 + `\n`,
            alt: `echo "one more line" >> notes.txt\nsim service extra 5555`,
            nudge: 'The first part goes into the report with `>`, and the differences are added with `>>`. The warning from the check is sent away with `2> /dev/null`.',
            hint: '`sha256sum -c baseline.txt 2> /dev/null | grep FAILED > report.txt`, then `ss -tln > ports.now`, then `diff ports.base ports.now >> report.txt`.',
            sol: S3_W3,
            why: 'That completes Level 3. Two changed files, one of them the list of accounts, and a new port: on a real machine, that report would be the moment to stop, take it off the network, and work through the recovery steps from Level 2.' }
        ]
      }
    ]
  }
);
