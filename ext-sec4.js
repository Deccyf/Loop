/* Ethical hacking, Level 4 (units 13 to 16): the headers that protect a website, finding and clearing up what an intruder left behind,
   checking signed downloads, and reporting a weakness and fixing your own. Defensive throughout: every task is something to spot, check
   or fix on a machine that is yours, and nothing here attacks anything.
   The practice machine gained last and who, nginx's own settings (nginx -t, add_header, server_tokens, files from its root), gpg for
   keys and signatures, set-user-ID files, sed's a and i commands and \n, apt install --only-upgrade, and scenes to set each one up. */
var S4_NGINX = `apt install -y nginx`;
var S4_HACKED = `mkdir -p /usr/local/bin ~/.ssh\ncat > /usr/local/bin/sys-update << 'EOF'\n#!/bin/bash\n# not ours: reports this machine to 203.0.113.66\nuname -a > /dev/null\nEOF\nchmod 755 /usr/local/bin/sys-update\ncat > /etc/systemd/system/sys-update.service << 'EOF'\n[Unit]\nDescription=System update helper\n\n[Service]\nExecStart=/usr/local/bin/sys-update\nRestart=always\n\n[Install]\nWantedBy=multi-user.target\nEOF\nsystemctl daemon-reload\nsystemctl enable --now sys-update\necho "*/10 * * * * /usr/local/bin/sys-update" > /tmp/jobs\ncrontab /tmp/jobs\nrm /tmp/jobs\necho "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIA7k2LqPw sam@laptop" > ~/.ssh/authorized_keys\necho "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK9x3RrTm backup@203.0.113.66" >> ~/.ssh/authorized_keys\ncp /usr/bin/bash /usr/local/bin/.sysd\nchmod 4755 /usr/local/bin/.sysd\necho "support:x:0:0::/root:/bin/bash" >> /etc/passwd\nsim login root 203.0.113.66 03:12 03:40`;
var S4_HEADERS = `cat > headers.sh << 'EOF'\n#!/bin/bash\nh=$(curl -sI "$1")\nfor name in strict-transport-security x-content-type-options x-frame-options; do\n  if ! echo "$h" | grep -qi "^$name:"; then\n    echo "missing: $name"\n  fi\ndone\nEOF\nchmod +x headers.sh\n./headers.sh https://news.example`;
var S4_SITES = S4_HEADERS + `\nprintf 'https://loop.example\\nhttps://shop.example\\nhttps://news.example\\n' > sites.txt\nwhile read -r site; do\n  echo "$site"\n  ./headers.sh "$site"\ndone < sites.txt`;
var S4_OWN = S4_SITES + `\nsudo sed -i '/server_name _;/a\\    add_header X-Content-Type-Options "nosniff" always;' /etc/nginx/sites-available/default\nsudo sed -i '/server_name _;/a\\    add_header X-Frame-Options "DENY" always;' /etc/nginx/sites-available/default\nsudo nginx -t\nsudo systemctl reload nginx\n./headers.sh http://localhost`;
var S4_EVID = `mkdir ~/evidence\ncp /etc/systemd/system/sys-update.service /usr/local/bin/sys-update ~/evidence/\nsudo crontab -l > ~/evidence/root-crontab.txt\ncp ~/.ssh/authorized_keys ~/evidence/\ncd ~/evidence\nsha256sum * > hashes.txt\ncd ~`;
var S4_CLEAN = S4_EVID + `\nsudo systemctl disable --now sys-update\nsudo rm /etc/systemd/system/sys-update.service /usr/local/bin/sys-update /usr/local/bin/.sysd\nsudo systemctl daemon-reload\nsudo crontab -r\nsed -i '/203.0.113.66/d' ~/.ssh/authorized_keys\nsudo userdel -f support`;
var S4_CHECK = S4_CLEAN + `\ncat > check.sh << 'EOF'\n#!/bin/bash\nfound=0\nif awk -F: '$3 == 0 && $1 != "root"' /etc/passwd | grep -q .; then\n  echo "FOUND: a second account with user ID 0"\n  found=1\nfi\nif find / -perm -4000 -type f 2>/dev/null | grep -qv "^/usr/bin/"; then\n  echo "FOUND: a set-user-ID file outside /usr/bin"\n  found=1\nfi\nif grep -q 203.0.113.66 ~/.ssh/authorized_keys; then\n  echo "FOUND: a key from 203.0.113.66"\n  found=1\nfi\nif [ $found -eq 0 ]; then\n  echo "clean"\nfi\nEOF\nchmod +x check.sh\n./check.sh`;
var S4_V1 = `cat > verify.sh << 'EOF'\n#!/bin/bash\ngpg --import release-key.asc 2> /dev/null\nmine=$(gpg --fingerprint release@loop.example | sed -n 2p | tr -d ' ')\ntheirs=$(curl -s https://loop.example/download | grep -E "^[0-9A-F]{4} " | tr -d ' ')\nif [ "$mine" != "$theirs" ]; then\n  echo "STOP: wrong key"\n  exit 1\nfi\nEOF\nchmod +x verify.sh\n./verify.sh`;
var S4_V2 = S4_V1.replace('EOF\nchmod +x verify.sh', 'if ! gpg --verify SHA256SUMS.sig SHA256SUMS 2> /dev/null; then\n  echo "STOP: bad signature"\n  exit 1\nfi\nEOF\nchmod +x verify.sh');
var S4_V3 = S4_V2.replace('EOF\nchmod +x verify.sh', 'if ! sha256sum -c SHA256SUMS > /dev/null 2>&1; then\n  echo "STOP: the file has been changed"\n  exit 1\nfi\necho "OK: safe to use"\nEOF\nchmod +x verify.sh');
var S4_R1 = `curl -sI http://localhost > finding.txt\ncat > report.txt << 'EOF'\n## What\nThe site shows its nginx version, and sends no X-Content-Type-Options header.\n## Where\nhttp://localhost, the nginx on this machine.\n## Impact\nThe version tells anyone which known weaknesses to try.\n## Fix\nserver_tokens off, and add_header X-Content-Type-Options nosniff.\nEOF`;
var S4_R2 = S4_R1 + `\nsudo sed -i '/server_name _;/a\\    server_tokens off;' /etc/nginx/sites-available/default\nsudo sed -i '/server_name _;/a\\    add_header X-Content-Type-Options "nosniff" always;' /etc/nginx/sites-available/default\nsudo nginx -t\nsudo systemctl reload nginx\ncurl -sI http://localhost`;
var S4_R3 = S4_R2 + `\nsudo mkdir -p /var/www/html/.well-known\nprintf 'Contact: mailto:security@loop.home\\nExpires: 2027-12-31T23:00:00.000Z\\n' | sudo tee /var/www/html/.well-known/security.txt\ncurl -s http://localhost/.well-known/security.txt`;
var S4_PARTS = `awk '/^## /{if (h && n == 0) e = 1; h = 1; n = 0; next} NF{n++} END{if (h && n == 0) e = 1; if (e) print "a part is empty"; else print "every part has something in it"}' report.txt`;      // every heading has a line under it
var S4_RELOAD = [[/systemctl\s+(reload|restart)\s+nginx/, 'Put the new settings in force with `sudo systemctl reload nginx`.']];
COURSE_SEC.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'sc13', title: 'Headers that protect a site',
    lessons: [
      {
        id: 'sc13l1', title: 'Reading a site’s headers', blurb: 'What each one guards against',
        steps: [
          { t: 'learn', h: 'Instructions for the browser',
            md: 'Along with each page, a site sends headers, and some of them tell the browser how to protect the person reading. `curl -sI` shows them. loop.example sends a good set.',
            code: `curl -sI https://loop.example` },
          { t: 'learn', h: 'What each one does',
            md: '`Strict-Transport-Security` says: only ever reach this site over HTTPS, for the time given. `Content-Security-Policy` lists where scripts and other content may come from, which blunts a script slipped into a page. `X-Content-Type-Options: nosniff` stops the browser guessing a file’s type. `X-Frame-Options: DENY` stops other sites showing the page inside a frame of their own, where clicks can be tricked. `Referrer-Policy` limits how much of the address is passed on.\n\nCompare news.example, which sends almost none. Header names don’t care about capitals.',
            code: `curl -sI https://news.example` },
          { t: 'choice', q: 'A site sends no `Strict-Transport-Security` header. What’s the risk?',
            opts: ['A first visit over plain HTTP can be caught and kept off HTTPS', 'Its pages can be shown inside a frame on another site', 'Browsers may guess the wrong type for its files', 'Its cookies are sent along to every other site'], a: 0,
            why: 'Without it, a browser may start on plain HTTP, and someone on the same Wi-Fi can catch that first step. The others are what the frame, nosniff and cookie settings guard against.' },
          { t: 'code', q: 'Show only the `Strict-Transport-Security` line from https://loop.example’s headers.', starter: ``, alt: `sim header loop.example strict-transport-security max-age=600`,
            nudge: '`curl -sI` for the headers, then `grep` with `-i`, since a header’s name can come in any mix of capitals.',
            hint: '`curl -sI https://loop.example | grep -i strict-transport-security`.',
            sol: `curl -sI https://loop.example | grep -i strict-transport-security` },
          { t: 'learn', h: 'Cookies',
            md: 'A `Set-Cookie` header can carry three protections. `Secure`: send it over HTTPS only. `HttpOnly`: scripts on the page can’t read it, so an injected script can’t steal the session. `SameSite=Lax`: don’t send it with most requests started by other sites.\n\nloop.example’s session cookie has all three. news.example’s has none.',
            code: `curl -sI https://loop.example | grep -i set-cookie\ncurl -sI https://news.example | grep -i set-cookie` },
          { t: 'code', q: 'How many of these five headers does news.example send: Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, X-Frame-Options and Referrer-Policy? Show the number alone.', starter: ``, alt: `sim header news.example referrer-policy no-referrer`,
            nudge: '`grep -c` counts matching lines, `-i` ignores capitals, and `-E` lets you give several names joined by `|`.',
            hint: '`curl -sI https://news.example | grep -ciE "strict-transport|content-security|x-content-type|x-frame|referrer-policy"`.',
            sol: `curl -sI https://news.example | grep -ciE "strict-transport|content-security|x-content-type|x-frame|referrer-policy"` }
        ]
      },
      {
        id: 'sc13l2', title: 'Adding them to your own server', blurb: 'nginx, add_header and a reload',
        steps: [
          { t: 'learn', h: 'Your own server',
            md: 'This machine runs nginx, a web server, with its settings in /etc/nginx/sites-available/default. Its headers say little, and the `server` line gives away the exact version.',
            setup: S4_NGINX, code: `curl -sI http://localhost\ngrep -n "server_name" /etc/nginx/sites-available/default` },
          { t: 'learn', h: 'add_header',
            md: '`add_header`, inside the `server` block, adds a header to every answer. `always` adds it to error pages too. `sed` with `a` adds a line after each one that matches, which puts the new line straight under `server_name`.',
            setup: S4_NGINX, code: `sudo sed -i '/server_name _;/a\\    add_header X-Frame-Options "DENY" always;' /etc/nginx/sites-available/default\nsed -n '4,7p' /etc/nginx/sites-available/default` },
          { t: 'learn', h: 'Test, then reload',
            md: 'As with the SSH server in the Networking course: `sudo nginx -t` checks the settings, and `sudo systemctl reload nginx` puts them in force. Until then, nginx keeps the old ones.',
            setup: S4_NGINX + `\nsed -i '/server_name _;/a\\    add_header X-Frame-Options "DENY" always;' /etc/nginx/sites-available/default`, code: `curl -sI http://localhost | grep -i frame\nsudo nginx -t\nsudo systemctl reload nginx\ncurl -sI http://localhost | grep -i frame` },
          { t: 'choice', q: 'You’ve added a header and saved the file, but `curl` doesn’t show it. What’s missing?',
            opts: ['A reload: nginx still runs the old settings', 'A restart of the whole machine', 'Clearing the browser’s saved copies', 'Nothing: headers take an hour to show'], a: 0,
            why: 'nginx reads its settings when it starts or reloads. Test with `nginx -t`, then `systemctl reload nginx`.' },
          { t: 'code', q: 'Add `X-Content-Type-Options "nosniff"` and `X-Frame-Options "DENY"` to this machine’s nginx, both with `always`, and put them in force. Then show the headers.', starter: ``, setup: S4_NGINX,
            hideGoal: true, verify: 'curl -sI http://localhost | grep -iE "x-content|x-frame" | sort; sudo nginx -t > /dev/null 2>&1 && echo "settings ok"',
            must: S4_RELOAD,
            nudge: 'Two `sed -i` lines with `a`, each adding one `add_header` under `server_name`. Then test, reload, and `curl -sI`.',
            hint: '`sudo sed -i \'/server_name _;/a\\    add_header X-Frame-Options "DENY" always;\' /etc/nginx/sites-available/default`, the same for `X-Content-Type-Options "nosniff"`, then `sudo nginx -t`, `sudo systemctl reload nginx` and `curl -sI http://localhost`.',
            sol: `sudo sed -i '/server_name _;/a\\    add_header X-Content-Type-Options "nosniff" always;' /etc/nginx/sites-available/default\nsudo sed -i '/server_name _;/a\\    add_header X-Frame-Options "DENY" always;' /etc/nginx/sites-available/default\nsudo nginx -t\nsudo systemctl reload nginx\ncurl -sI http://localhost` },
          { t: 'learn', h: 'Hide the version',
            md: '`server: nginx/1.24.0 (Ubuntu)` tells anyone exactly which version to look up weaknesses for. `server_tokens off;` cuts it to just `nginx`. It doesn’t fix anything by itself, but there’s no reason to hand the information out.',
            setup: S4_NGINX, code: `curl -sI http://localhost | grep -i server` },
          { t: 'code', q: 'Stop this machine’s nginx showing its version, put the change in force, and show the `server` line.', starter: ``, setup: S4_NGINX,
            hideGoal: true, verify: 'curl -sI http://localhost | grep -i server; sudo nginx -t > /dev/null 2>&1 && echo "settings ok"',
            must: S4_RELOAD,
            nudge: 'One `sed -i` line adds `server_tokens off;` under `server_name`. Then test, reload, and look.',
            hint: '`sudo sed -i \'/server_name _;/a\\    server_tokens off;\' /etc/nginx/sites-available/default`, then `sudo nginx -t`, `sudo systemctl reload nginx` and `curl -sI http://localhost | grep -i server`.',
            sol: `sudo sed -i '/server_name _;/a\\    server_tokens off;' /etc/nginx/sites-available/default\nsudo nginx -t\nsudo systemctl reload nginx\ncurl -sI http://localhost | grep -i server` }
        ]
      },
      {
        id: 'sc13l3', title: 'Build: a header check', blurb: 'Three stages: one site, a list of sites, and your own', build: true,
        steps: [
          { t: 'learn', h: 'A check you can run again',
            md: 'This build makes a small script that says which of three protective headers a site leaves out, runs it over a list of sites, and then fixes your own server until it passes.\n\nAll three sites are ones the course lets you check. It’s built in three stages, and your work carries on from one to the next.',
            setup: S4_NGINX, code: `curl -sI https://shop.example` },
          { t: 'code', q: 'Stage 1. Write headers.sh: given a site’s address as `$1`, it prints `missing: ` and the name, in small letters, for each of strict-transport-security, x-content-type-options and x-frame-options that the site doesn’t send. Try it on https://news.example.', setup: S4_NGINX,
            starter: `cat > headers.sh << 'EOF'\n#!/bin/bash\n\nEOF\nchmod +x headers.sh\n`, hideGoal: true,
            verify: './headers.sh https://news.example; ./headers.sh https://loop.example; ./headers.sh https://shop.example',
            nudge: 'Fetch the headers once, into a variable. Then a `for` loop over the three names, with `grep -qi "^$name:"` deciding whether each is there.',
            hint: '`h=$(curl -sI "$1")`, then `for name in strict-transport-security x-content-type-options x-frame-options; do`, and inside it `if ! echo "$h" | grep -qi "^$name:"; then echo "missing: $name"; fi`.',
            sol: S4_HEADERS },
          { t: 'code', carry: true, show: true, q: 'Stage 2. Put the three sites in sites.txt, one to a line: https://loop.example, https://shop.example and https://news.example. Then run headers.sh on each, printing the address before what it finds.', setup: S4_NGINX,
            starter: S4_HEADERS + `\n`,
            nudge: '`printf` with `\\n` writes the list. A `while read -r site` loop reads it a line at a time.',
            hint: '`printf \'https://loop.example\\nhttps://shop.example\\nhttps://news.example\\n\' > sites.txt`, then `while read -r site; do echo "$site"; ./headers.sh "$site"; done < sites.txt`.',
            sol: S4_SITES },
          { t: 'code', carry: true, q: 'Stage 3. Your own server serves plain HTTP inside the house, where Strict-Transport-Security does nothing. Add the other two headers to its nginx, with `always`, put them in force, and run `./headers.sh http://localhost`.', setup: S4_NGINX,
            starter: S4_SITES + `\n`, hideGoal: true, verify: './headers.sh http://localhost; sudo nginx -t > /dev/null 2>&1 && echo "settings ok"',
            must: S4_RELOAD,
            nudge: 'Two `sed -i` lines with `a`, then test and reload. headers.sh should then report only the one that needs HTTPS.',
            hint: '`sudo sed -i \'/server_name _;/a\\    add_header X-Content-Type-Options "nosniff" always;\' /etc/nginx/sites-available/default`, the same for `X-Frame-Options "DENY"`, then `sudo nginx -t`, `sudo systemctl reload nginx` and `./headers.sh http://localhost`.',
            sol: S4_OWN,
            why: 'A check that runs in seconds is one you’ll actually run. Point it at your own sites after every change, and a missing header shows up before anyone else notices.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'sc14', title: 'What an intruder leaves behind',
    lessons: [
      {
        id: 'sc14l1', title: 'Where to look', blurb: 'Logins, jobs, services, keys and accounts',
        steps: [
          { t: 'learn', h: 'A way back in',
            md: 'Someone who breaks into a machine usually leaves a way back in, so that fixing the first hole isn’t enough. This practice machine has been broken into, and the next lessons find and clear up what was left.\n\nStart with who has logged in. `last` lists logins, newest first, with where each came from.',
            setup: S4_HACKED, code: `last` },
          { t: 'learn', h: 'Jobs and services',
            md: 'Two ways to make something run again by itself: a scheduled job, and a service. `sudo crontab -l` shows root’s jobs. New files in /etc/systemd/system are services someone added, and `ls -lt` puts the newest first.',
            setup: S4_HACKED, code: `sudo crontab -l\nls -lt /etc/systemd/system\nsystemctl status sys-update` },
          { t: 'choice', q: '`last` shows root logged in from 203.0.113.66 at 03:12, when nobody in the house was awake. What do you do first?',
            opts: ['Note it, and look for what they left behind', 'Restart the machine at once to throw them out', 'Delete the log, so it can’t be read again', 'Ignore it, as the times in last are often wrong'], a: 0,
            why: 'A restart doesn’t remove what they planted, and the log is evidence. Write down what you’ve found, then look in every place a way back in could be.' },
          { t: 'code', q: 'Show only the most recent login by root, as `last` lists it.', starter: ``, setup: S4_HACKED, alt: `sim login root 198.51.100.200 04:00 04:10`,
            nudge: '`last` takes a user’s name. `head -1` keeps the first line, which is the newest.',
            hint: '`last root | head -1`.',
            sol: `last root | head -1` },
          { t: 'learn', h: 'Keys and accounts',
            md: 'Every line in ~/.ssh/authorized_keys is a key that may log in as you, with a comment at the end. And in /etc/passwd, the third field is the user ID. Only root should have 0: any other account with 0 has root’s powers.',
            setup: S4_HACKED, code: `cat ~/.ssh/authorized_keys\nawk -F: '$3 == 0' /etc/passwd` },
          { t: 'learn', h: 'Files that run as root',
            md: 'A program with the set-user-ID bit runs as its owner, whoever starts it. That’s how `sudo` and `passwd` work, and they live in /usr/bin. A real machine has a dozen or so, some under /usr/lib, so compare with a list saved while it was clean. A copy of the shell that runs as root, hidden somewhere else, is a classic way back in. `ls -l` shows the bit as an `s` where the owner’s `x` would be.\n\n`find / -perm -4000` lists every such file. `2>/dev/null` hides the folders you’re not allowed into.',
            setup: S4_HACKED, code: `ls -l /usr/bin/sudo\nls -la /usr/local/bin` },
          { t: 'code', q: 'List every set-user-ID file on the machine, hiding the “Permission denied” messages.', starter: ``, setup: S4_HACKED, alt: `chmod 4755 /usr/local/bin/sys-update`,
            nudge: '`find` from `/`, with `-perm -4000` and `-type f`. Send the errors to /dev/null.',
            hint: '`find / -perm -4000 -type f 2>/dev/null`.',
            sol: `find / -perm -4000 -type f 2>/dev/null` }
        ]
      },
      {
        id: 'sc14l2', title: 'Clearing up, carefully', blurb: 'Evidence first, then switch each thing off',
        steps: [
          { t: 'learn', h: 'Evidence first',
            md: 'Before removing anything, keep a copy, with its hash. The police, an insurer, or you a month from now may need to see exactly what was there, and the hashes prove the copies weren’t changed later.',
            setup: S4_HACKED, code: `mkdir ~/evidence\ncp /etc/systemd/system/sys-update.service ~/evidence/\nsha256sum ~/evidence/*` },
          { t: 'learn', h: 'Services and jobs',
            md: '`systemctl disable --now` stops a service and stops it starting at boot. Then remove its file, and `daemon-reload` makes systemd forget it. `sudo crontab -r` removes all of root’s jobs at once, which is right here, as there was only the one. When there are others to keep, edit the list instead.',
            setup: S4_HACKED, code: `systemctl is-active sys-update\nsudo crontab -l` },
          { t: 'code', q: 'Stop the sys-update service, and stop it starting at boot. Then remove its unit file, and have systemd read its files again.', starter: ``, setup: S4_HACKED,
            nudge: 'Three commands, all with `sudo`: `systemctl disable --now`, `rm` the file in /etc/systemd/system, then `systemctl daemon-reload`.',
            hint: '`sudo systemctl disable --now sys-update`, `sudo rm /etc/systemd/system/sys-update.service`, then `sudo systemctl daemon-reload`.',
            sol: `sudo systemctl disable --now sys-update\nsudo rm /etc/systemd/system/sys-update.service\nsudo systemctl daemon-reload` },
          { t: 'learn', h: 'Keys and accounts',
            md: '`sed -i` with `d` deletes the lines that match, so `/203.0.113.66/d` removes the stranger’s key and leaves yours. And a planted set-user-ID file is simply deleted.\n\n`sudo userdel` removes an account, but this one shares root’s user ID, and root is always running something, so `userdel` refuses: “currently used by process 1”. `-f` forces it. Leave out `-r`, which removes the home folder too: this account’s home is /root.',
            setup: S4_HACKED, code: `grep -n "" ~/.ssh/authorized_keys` },
          { t: 'code', q: 'Remove the key from 203.0.113.66 from ~/.ssh/authorized_keys, and keep your own.', starter: ``, setup: S4_HACKED,
            nudge: '`sed -i` with an address made of the part that marks the bad line, then `d`.',
            hint: '`sed -i \'/203.0.113.66/d\' ~/.ssh/authorized_keys`.',
            sol: `sed -i '/203.0.113.66/d' ~/.ssh/authorized_keys` },
          { t: 'code', q: 'Remove the `support` account, which has user ID 0, and the set-user-ID copy of the shell at /usr/local/bin/.sysd.', starter: ``, setup: S4_HACKED,
            nudge: 'One command removes an account, with `-f`, as it shares root’s user ID. Another removes a file. Both need `sudo`.',
            hint: '`sudo userdel -f support`, then `sudo rm /usr/local/bin/.sysd`.',
            sol: `sudo userdel -f support\nsudo rm /usr/local/bin/.sysd` }
        ]
      },
      {
        id: 'sc14l3', title: 'Build: clearing up a server', blurb: 'Three stages: evidence, removal, and a check that it’s gone', build: true,
        steps: [
          { t: 'learn', h: 'From start to finish',
            md: 'The whole job, in order: keep the evidence, remove everything that was planted, and leave a script behind that checks it hasn’t come back.\n\nIt’s built in three stages, and your work carries on from one to the next.',
            setup: S4_HACKED, code: `last | head -3` },
          { t: 'code', q: 'Stage 1. Make ~/evidence, and copy into it the service’s unit file, the script it runs, root’s list of jobs (as root-crontab.txt) and your authorized_keys. Then, from inside ~/evidence, write the hashes of everything there into hashes.txt, and go back home.', setup: S4_HACKED,
            starter: ``, hideGoal: true, verify: 'ls ~/evidence; cd ~/evidence && sha256sum -c hashes.txt',
            nudge: '`cp` takes several files and a folder. `sudo crontab -l >` saves root’s jobs. Then `cd` in, `sha256sum *` into hashes.txt, and `cd ~`.',
            hint: '`mkdir ~/evidence`, `cp /etc/systemd/system/sys-update.service /usr/local/bin/sys-update ~/evidence/`, `sudo crontab -l > ~/evidence/root-crontab.txt`, `cp ~/.ssh/authorized_keys ~/evidence/`, then `cd ~/evidence`, `sha256sum * > hashes.txt` and `cd ~`.',
            sol: S4_EVID },
          { t: 'code', carry: true, q: 'Stage 2. Remove it all: stop and switch off the service, delete its unit file, the script and the set-user-ID shell, have systemd reread its files, remove root’s jobs, the stranger’s key, and the `support` account.', setup: S4_HACKED,
            starter: S4_EVID + `\n`, hideGoal: true,
            verify: 'systemctl is-active sys-update; sudo crontab -l; grep -c 203.0.113.66 ~/.ssh/authorized_keys; awk -F: \'$3 == 0\' /etc/passwd; find / -perm -4000 -type f 2>/dev/null; ls -a /usr/local/bin /etc/systemd/system; ls ~/evidence',
            nudge: 'Everything from the last lesson, plus `sudo crontab -r` for root’s jobs, and the script in /usr/local/bin.',
            hint: '`sudo systemctl disable --now sys-update`, `sudo rm` the unit file, /usr/local/bin/sys-update and /usr/local/bin/.sysd, `sudo systemctl daemon-reload`, `sudo crontab -r`, `sed -i \'/203.0.113.66/d\' ~/.ssh/authorized_keys` and `sudo userdel -f support`.',
            sol: S4_CLEAN },
          { t: 'code', carry: true, q: 'Stage 3. Write check.sh, which looks again: it prints `FOUND: a second account with user ID 0`, `FOUND: a set-user-ID file outside /usr/bin` or `FOUND: a key from 203.0.113.66` for each one it finds, and `clean` if it finds none. On this practice machine, every genuine one is in /usr/bin.', setup: S4_HACKED,
            starter: S4_CLEAN + `\ncat > check.sh << 'EOF'\n#!/bin/bash\nfound=0\n\nEOF\nchmod +x check.sh\n`, hideGoal: true,
            verify: './check.sh; echo "evil:x:0:0::/root:/bin/bash" | sudo tee -a /etc/passwd > /dev/null; ./check.sh',
            nudge: 'Three `if` blocks, each with a test that succeeds when something is found: `awk … | grep -q .`, `find … | grep -qv "^/usr/bin/"` and `grep -q`. Each sets `found=1`. At the end, `clean` if `found` is still 0.',
            hint: '`if awk -F: \'$3 == 0 && $1 != "root"\' /etc/passwd | grep -q .; then echo "FOUND: a second account with user ID 0"; found=1; fi`, and two more of the same shape, then `if [ $found -eq 0 ]; then echo "clean"; fi`.',
            sol: S4_CHECK,
            why: 'Evidence kept, every way back in removed, and a check you can run from cron each night. The last step that matters is finding how they got in first, and closing that too: an old password, an update not installed, or a service that didn’t need to be open.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'sc15', title: 'Checking what you download',
    lessons: [
      {
        id: 'sc15l1', title: 'Checksums aren’t enough', blurb: 'Signatures, and gpg --verify',
        steps: [
          { t: 'learn', h: 'Two files from the same place',
            md: 'Level 1 checked a download against its checksum with `sha256sum -c`. That catches a damaged file, but someone who can change the download on a mirror can usually change the checksum list beside it too.\n\nA signature fixes that. The project signs its list of checksums with a private key that never leaves the project. Anyone can check the signature with the public key, and nobody can make a new one without the private key.',
            setup: `sim release`, code: `ls\ncat SHA256SUMS` },
          { t: 'learn', h: 'Import, then verify',
            md: '`gpg --import` adds the project’s public key to your keyring. `gpg --verify` checks a signature against the file it signs, and says Good or BAD. Only after a good signature is it worth checking the download against the list.',
            setup: `sim release`, code: `gpg --import release-key.asc\ngpg --verify SHA256SUMS.sig SHA256SUMS\nsha256sum -c SHA256SUMS` },
          { t: 'choice', q: 'gpg says the signature is Good, and `sha256sum -c` says FAILED. What do you know?',
            opts: ['The checksum list is genuine, and the download isn’t', 'Both are fine: FAILED is normal the first time', 'The signature is faked, and the download is fine', 'The key needs to be imported a second time'], a: 0,
            why: 'The signature proves the list came from the key’s owner. The list says what the download should be, and it isn’t: so the download was changed or damaged.' },
          { t: 'code', q: 'Import the key in release-key.asc, and check the signature on SHA256SUMS.', starter: ``, setup: `sim release`, show: true, alt: `sim release tampered`,
            nudge: '`gpg --import` with the key file, then `gpg --verify` with the signature first and the file it signs second.',
            hint: '`gpg --import release-key.asc`, then `gpg --verify SHA256SUMS.sig SHA256SUMS`.',
            sol: `gpg --import release-key.asc\ngpg --verify SHA256SUMS.sig SHA256SUMS` },
          { t: 'learn', h: 'Two checks, one line',
            md: '`&&` runs the second command only if the first succeeded. gpg ends with exit code 0 for a good signature and 1 for a bad one, so `gpg --verify … && sha256sum -c SHA256SUMS` checks the download only when the list can be trusted.',
            setup: `sim release\ngpg --import release-key.asc`, code: `gpg --verify SHA256SUMS.sig SHA256SUMS && echo "the list is genuine"` },
          { t: 'code', q: 'The key is imported. In one line, check the signature, and only if it’s good, check the download against SHA256SUMS.', starter: ``, setup: `sim release\ngpg --import release-key.asc`, alt: `sim release tampered`,
            nudge: 'The `gpg --verify` from before, then `&&`, then `sha256sum -c`.',
            hint: '`gpg --verify SHA256SUMS.sig SHA256SUMS && sha256sum -c SHA256SUMS`.',
            sol: `gpg --verify SHA256SUMS.sig SHA256SUMS && sha256sum -c SHA256SUMS` }
        ]
      },
      {
        id: 'sc15l2', title: 'Whose key is it?', blurb: 'Fingerprints, and keys that only look right',
        steps: [
          { t: 'learn', h: 'Good, but from whom?',
            md: 'A good signature proves only that the file was signed by whoever holds that key. If someone swapped the key file for one of their own, with the same name on it, and signed their own list with it, everything would check out.\n\nThe defence is the key’s fingerprint: a long number that’s different for every key. Compare it with the one the project publishes somewhere the swapper can’t reach, such as its website over HTTPS.',
            setup: `sim release`, code: `gpg --import release-key.asc\ngpg --fingerprint\ncurl -s https://loop.example/download` },
          { t: 'learn', h: 'The warning',
            md: 'After a good signature, gpg warns that the key is “not certified with a trusted signature”. That only means you haven’t told gpg to trust this key, which is normal. Checking the fingerprint is the step that stands in for it.' },
          { t: 'choice', q: 'The signature is Good, but the fingerprint gpg shows doesn’t match the one on the project’s website. What now?',
            opts: ['Don’t use the download: the key isn’t the project’s', 'Use it: a good signature is enough by itself', 'Import the key again until the two match', 'Use it, but only once sha256sum says OK'], a: 0,
            why: 'Someone signed it with a key of their own that only looks like the project’s. The checksums will match too, because the same person wrote them.' },
          { t: 'code', q: 'Import the key in release-key.asc, and show its fingerprint.', starter: ``, setup: `sim release`, show: true, alt: `sim release fakekey`,
            nudge: '`gpg --import`, then `gpg --fingerprint`, which shows the number in groups of four.',
            hint: '`gpg --import release-key.asc`, then `gpg --fingerprint`.',
            sol: `gpg --import release-key.asc\ngpg --fingerprint` },
          { t: 'code', q: 'Check the key without reading it by eye. Import it quietly, and print `right key` if its fingerprint, with the spaces taken out, is 6F1A2C3B4D5E6F708192A3B4C5D6E7F809123456, and `wrong key` if not.', starter: ``, setup: `sim release fakekey`, show: true, alt: `sim release`,
            nudge: 'Given the key’s name, `gpg --fingerprint` lists that key alone, and the fingerprint is its second line: `sed -n 2p` picks it, and `tr -d \' \'` takes the spaces out. Keep it in a variable, and compare in an `if`.',
            hint: '`gpg --import release-key.asc 2> /dev/null`, `fp=$(gpg --fingerprint release@loop.example | sed -n 2p | tr -d \' \')`, then `if [ "$fp" = "6F1A2C3B4D5E6F708192A3B4C5D6E7F809123456" ]; then echo "right key"; else echo "wrong key"; fi`.',
            sol: `gpg --import release-key.asc 2> /dev/null\nfp=$(gpg --fingerprint release@loop.example | sed -n 2p | tr -d ' ')\nif [ "$fp" = "6F1A2C3B4D5E6F708192A3B4C5D6E7F809123456" ]; then echo "right key"; else echo "wrong key"; fi` }
        ]
      },
      {
        id: 'sc15l3', title: 'Build: a download you can trust', blurb: 'Three stages: the right key, a good signature, and the file itself', build: true,
        steps: [
          { t: 'learn', h: 'Three checks, in order',
            md: 'This build makes verify.sh, which runs every check on a download, in the order that matters, and stops at the first that fails: the key, then the signature, then the file. The fingerprint comes from the project’s download page, not from you.\n\nIt’s built in three stages, and your work carries on from one to the next.',
            setup: `sim release`, code: `curl -s https://loop.example/download | grep -E "^[0-9A-F]{4} "` },
          { t: 'code', q: 'Stage 1. Write verify.sh. It imports release-key.asc quietly, takes the fingerprint from gpg and the one from https://loop.example/download, both with their spaces removed, and if they differ prints `STOP: wrong key` and exits with 1.', setup: `sim release`, alt: `sim release fakekey`,
            starter: `cat > verify.sh << 'EOF'\n#!/bin/bash\n\nEOF\nchmod +x verify.sh\n`, hideGoal: true, verify: './verify.sh; echo "code $?"',
            nudge: 'Two variables: gpg’s fingerprint from `gpg --fingerprint release@loop.example` and `sed -n 2p`, and the page’s from `grep -E "^[0-9A-F]{4} "`, each through `tr -d \' \'`. Then an `if` with `!=`.',
            hint: '`mine=$(gpg --fingerprint release@loop.example | sed -n 2p | tr -d \' \')`, `theirs=$(curl -s https://loop.example/download | grep -E "^[0-9A-F]{4} " | tr -d \' \')`, then `if [ "$mine" != "$theirs" ]; then echo "STOP: wrong key"; exit 1; fi`.',
            must: [[/curl[^\n]*loop\.example\/download/, 'Take the published fingerprint from the download page with `curl`, so the script still works when the project changes its key.']],
            sol: S4_V1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the next check to verify.sh: if the signature on SHA256SUMS isn’t good, print `STOP: bad signature` and exit with 1.', setup: `sim release`, alt: `sim release tampered`,
            starter: S4_V1 + `\n`, hideGoal: true, verify: './verify.sh; echo "code $?"',
            nudge: '`if ! gpg --verify …` runs the block when the signature fails. Send gpg’s messages to /dev/null, so that only yours show.',
            hint: 'Before the `EOF`: `if ! gpg --verify SHA256SUMS.sig SHA256SUMS 2> /dev/null; then echo "STOP: bad signature"; exit 1; fi`.',
            sol: S4_V2 },
          { t: 'code', carry: true, q: 'Stage 3. Add the last check: if the download doesn’t match SHA256SUMS, print `STOP: the file has been changed` and exit with 1. If everything passed, print `OK: safe to use`.', setup: `sim release`, alt: `sim release swapped`,
            starter: S4_V2 + `\n`, hideGoal: true, verify: './verify.sh; echo "code $?"',
            nudge: 'The same shape again, with `sha256sum -c SHA256SUMS`, its output sent to /dev/null. Then the final `echo`.',
            hint: 'Before the `EOF`: `if ! sha256sum -c SHA256SUMS > /dev/null 2>&1; then echo "STOP: the file has been changed"; exit 1; fi`, then `echo "OK: safe to use"`.',
            sol: S4_V3,
            why: 'Key, signature, file: each check trusts the one before it, so the order is the whole point. The same three steps protect anything you download and run, from a Linux disc image to a tool off GitHub.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'sc16', title: 'Reporting a weakness',
    lessons: [
      {
        id: 'sc16l1', title: 'Who to tell', blurb: 'security.txt, and what a good report holds',
        steps: [
          { t: 'learn', h: 'security.txt',
            md: 'Many sites say who to tell about a security problem in a small file at /.well-known/security.txt. `Contact` is who to write to, `Expires` the date after which the file shouldn’t be trusted, and `Policy` the rules the site asks reporters to keep to.',
            code: `curl -s https://loop.example/.well-known/security.txt` },
          { t: 'learn', h: 'Out of date, or missing',
            md: 'shop.example’s file expired at the end of November, so its contact may no longer be read: try it, and the site’s general contact too. news.example has no file at all. Then look for a security page on the site, or ask the site’s owner how they’d like to hear.',
            code: `curl -s https://shop.example/.well-known/security.txt\ncurl -s https://news.example/.well-known/security.txt` },
          { t: 'choice', q: 'While using a site normally, you notice something that looks like a security weakness. What’s the right next step?',
            opts: ['Stop there, and report what you saw to its contact', 'Test it further first, to be sure before reporting', 'Post about it, so that other people are warned', 'Use the weakness to fix the problem for them'], a: 0,
            why: 'Without the owner’s permission, testing further can break the law, as it does under the UK’s Computer Misuse Act, even with good intentions. Report what you saw, privately, and let the owner investigate.' },
          { t: 'code', q: 'Show only the `Contact` line of loop.example’s security.txt.', starter: ``, alt: `sim webfile loop.example /.well-known/security.txt "Contact: mailto:report@loop.example\\nExpires: 2027-06-30T23:00:00.000Z"`,
            nudge: 'Fetch the file with `curl -s`, and keep the line with `grep`.',
            hint: '`curl -s https://loop.example/.well-known/security.txt | grep Contact`.',
            sol: `curl -s https://loop.example/.well-known/security.txt | grep Contact` },
          { t: 'learn', h: 'A report someone can act on',
            md: 'A good report is short and calm, with four parts. What the problem is. Where: the address, page or setting. Impact: what someone could do with it. Fix: what you’d suggest.\n\nShow only as much as you need to, never anyone else’s data, and keep it private until it’s fixed. The owner will thank you for a report they can act on in five minutes.' },
          { t: 'code', q: 'Write report.txt about news.example’s missing headers: four sections, headed `## What`, `## Where`, `## Impact` and `## Fix`, in that order, each with at least one line under it.', starter: `cat > report.txt << 'EOF'\n## What\n\nEOF\n`,
            hideGoal: true, verify: 'grep "^## " report.txt; ' + S4_PARTS,
            nudge: 'Between the `EOF`s: each heading on a line of its own, with a sentence under it.',
            hint: '`## What` then a line such as “news.example sends no Strict-Transport-Security or Content-Security-Policy header”, then `## Where`, `## Impact` and `## Fix`, each with a line of its own.',
            sol: `cat > report.txt << 'EOF'\n## What\nnews.example sends no Strict-Transport-Security, Content-Security-Policy or X-Content-Type-Options header.\n## Where\nEvery page of https://news.example.\n## Impact\nA first visit can be kept off HTTPS, and an injected script would run unchecked.\n## Fix\nAdd the three headers in the web server's settings.\nEOF` }
        ]
      },
      {
        id: 'sc16l2', title: 'Fixing your own', blurb: 'Updates, a security.txt of your own, and checking the fix',
        steps: [
          { t: 'learn', h: 'Updates with fixes in',
            md: 'Most weaknesses are fixed by the people who make the software, in an update. A security advisory names what’s affected, usually with a CVE number such as CVE-2026-12345, and the version with the fix. `apt list --upgradable` shows what’s waiting.\n\n`sudo apt install --only-upgrade` and a package’s name installs that one update, and nothing else.',
            code: `apt list --upgradable` },
          { t: 'code', q: 'An advisory says the waiting openssl update fixes a weakness. Install that update and nothing else, then list what’s still waiting.', starter: ``,
            nudge: '`apt install` with `--only-upgrade` and the package’s name, then `apt list --upgradable`.',
            hint: '`sudo apt install --only-upgrade openssl`, then `apt list --upgradable`.',
            sol: `sudo apt install --only-upgrade openssl\napt list --upgradable` },
          { t: 'learn', h: 'A security.txt of your own',
            md: 'If you run a site, publish your own security.txt, so that someone who finds a problem knows who to tell. nginx serves whatever is in its root folder, /var/www/html, so the file goes in /var/www/html/.well-known. Set `Expires` no more than a year ahead, and update it before then.',
            setup: S4_NGINX, code: `curl -s http://localhost/.well-known/security.txt | head -2` },
          { t: 'code', q: 'Publish a security.txt for this machine’s site with two lines: `Contact: mailto:security@loop.home` and `Expires: 2027-12-31T23:00:00.000Z`. Then fetch it from http://localhost/.well-known/security.txt.', starter: ``, setup: S4_NGINX,
            hideGoal: true, verify: 'curl -s http://localhost/.well-known/security.txt',
            nudge: 'Make the .well-known folder with `sudo mkdir -p`, then write the two lines into it with `printf` and `sudo tee`, as the folder belongs to root.',
            hint: '`sudo mkdir -p /var/www/html/.well-known`, then `printf \'Contact: mailto:security@loop.home\\nExpires: 2027-12-31T23:00:00.000Z\\n\' | sudo tee /var/www/html/.well-known/security.txt`, then `curl -s http://localhost/.well-known/security.txt`.',
            sol: `sudo mkdir -p /var/www/html/.well-known\nprintf 'Contact: mailto:security@loop.home\\nExpires: 2027-12-31T23:00:00.000Z\\n' | sudo tee /var/www/html/.well-known/security.txt\ncurl -s http://localhost/.well-known/security.txt` },
          { t: 'learn', h: 'Check the fix the same way',
            md: 'A fix isn’t done until you’ve checked it the same way the problem was found. If `curl -sI` showed the version, `curl -sI` should now show it gone. Note the date, keep the before and after, and tell whoever reported it.',
            setup: S4_NGINX, code: `curl -sI http://localhost > before.txt\ncat before.txt` },
          { t: 'code', q: 'A neighbour’s report says this machine’s site shows its nginx version. Save the headers as they are now in before.txt, fix it, put the fix in force, and save the headers again in after.txt.', starter: ``, setup: S4_NGINX,
            hideGoal: true, verify: 'grep -i server before.txt; grep -i server after.txt',
            must: S4_RELOAD,
            nudge: '`curl -sI http://localhost > before.txt` first. Then `server_tokens off;` added with `sed -i`, a test, a reload, and the same `curl` into after.txt.',
            hint: '`curl -sI http://localhost > before.txt`, `sudo sed -i \'/server_name _;/a\\    server_tokens off;\' /etc/nginx/sites-available/default`, `sudo nginx -t`, `sudo systemctl reload nginx`, then `curl -sI http://localhost > after.txt`.',
            sol: `curl -sI http://localhost > before.txt\nsudo sed -i '/server_name _;/a\\    server_tokens off;' /etc/nginx/sites-available/default\nsudo nginx -t\nsudo systemctl reload nginx\ncurl -sI http://localhost > after.txt` }
        ]
      },
      {
        id: 'sc16l3', title: 'Build: a finding, fixed', blurb: 'Three stages: the report, the fix, and a way to reach you', build: true,
        steps: [
          { t: 'learn', h: 'Your own site, end to end',
            md: 'A neighbour who looked at your home site, with your permission, found two things: it shows its nginx version, and sends no X-Content-Type-Options header. This build writes it up, fixes it, checks the fix, and publishes a way for the next person to reach you.\n\nIt’s built in three stages, and your work carries on from one to the next.',
            setup: S4_NGINX, code: `curl -sI http://localhost` },
          { t: 'code', q: 'Stage 1. Save the headers as they are now in finding.txt. Then write report.txt, with the sections `## What`, `## Where`, `## Impact` and `## Fix`, in that order, each with at least one line under it.', setup: S4_NGINX,
            starter: ``, hideGoal: true, verify: 'grep -i server finding.txt; grep "^## " report.txt; ' + S4_PARTS,
            nudge: '`curl -sI http://localhost > finding.txt`, then the report in a `cat > report.txt << \'EOF\'` block.',
            hint: 'Under `## What`: the version shows, and a header is missing. `## Where`: http://localhost. `## Impact`: what the version tells people. `## Fix`: `server_tokens off` and the header.',
            sol: S4_R1 },
          { t: 'code', carry: true, q: 'Stage 2. Fix both: `server_tokens off;`, and `add_header X-Content-Type-Options "nosniff" always;`. Test, put them in force, and show the headers.', setup: S4_NGINX,
            starter: S4_R1 + `\n`, hideGoal: true, verify: 'curl -sI http://localhost | grep -iE "^server|x-content"; sudo nginx -t > /dev/null 2>&1 && echo "settings ok"',
            must: S4_RELOAD,
            nudge: 'Two `sed -i` lines with `a` under `server_name`, then `nginx -t`, the reload, and `curl -sI`.',
            hint: '`sudo sed -i \'/server_name _;/a\\    server_tokens off;\' /etc/nginx/sites-available/default`, the same with `    add_header X-Content-Type-Options "nosniff" always;`, then `sudo nginx -t`, `sudo systemctl reload nginx` and `curl -sI http://localhost`.',
            sol: S4_R2 },
          { t: 'code', carry: true, q: 'Stage 3. Publish a security.txt at http://localhost/.well-known/security.txt, with `Contact: mailto:security@loop.home` and `Expires: 2027-12-31T23:00:00.000Z`, and fetch it to check.', setup: S4_NGINX,
            starter: S4_R2 + `\n`, hideGoal: true, verify: 'curl -s http://localhost/.well-known/security.txt; curl -sI http://localhost | grep -i server',
            nudge: '`sudo mkdir -p` the .well-known folder under /var/www/html, then `printf` the two lines into `sudo tee`.',
            hint: '`sudo mkdir -p /var/www/html/.well-known`, then `printf \'Contact: mailto:security@loop.home\\nExpires: 2027-12-31T23:00:00.000Z\\n\' | sudo tee /var/www/html/.well-known/security.txt`, and `curl -s http://localhost/.well-known/security.txt`.',
            sol: S4_R3,
            why: 'That completes Level 4. You’ve checked a site’s defences, cleared up after a break-in, proved a download is genuine, and taken a finding from report to fix. That’s the work: patient, careful, and always on things you’re allowed to touch.' }
        ]
      }
    ]
  }
);
