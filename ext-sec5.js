/* Ethical hacking, Level 5, Expert (units sc17 to sc20), defensive throughout: TLS hardened (which versions a server speaks, tested
   one at a time, and a server of your own set to speak only the current ones), logs at scale (weeks of rotated, compressed logs,
   rates rather than totals, and an alert), secrets on a server (keys kept out of command lines and unit files, an environment file
   for root alone, and a leaked key replaced in the right order) and an incident, practised (a runbook, evidence kept with its
   hashes, times in UTC, a timeline from three logs, and who to tell, with the Computer Misuse Act 1990 in view).
   The practice machine gained gzip, zcat, zgrep and logger, date -u, journalctl -t, API keys that can be made and revoked, and the
   scenes sim authlogs, incident and keyleak; the TLS and the services come from the Networking and Linux parts. */
var S5_OLD = `sim tls printer.home TLSv1 TLSv1.1\nsim cert printer.home selfsigned\nsim tls news.example TLSv1.3`;
var S5_LOW = `-cipher DEFAULT@SECLEVEL=0`;
var S5_SITECONF = (extra, tls) => `server {
    listen 80;
    server_name site.home;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    server_name site.home;
    ssl_certificate /etc/ssl/home/site.home.crt;
    ssl_certificate_key /etc/ssl/home/site.home.key;
${tls || ''}${extra || ''}    root /var/www/html;
}
`;
var S5_SITE = `apt install -y nginx
echo "<h1>site.home</h1>" > /var/www/html/index.html
sim certs site.home
echo "127.0.0.1 site.home" >> /etc/hosts
cp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/
update-ca-certificates > /dev/null
cat > /etc/nginx/sites-available/site << 'EOF'
${S5_SITECONF()}EOF
ln -s /etc/nginx/sites-available/site /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
systemctl reload nginx`;
var S5_TRY1 = (v) => `if openssl s_client -${v} -connect site.home:443 < /dev/null > /dev/null 2>&1; then echo "${v}: accepted"; else echo "${v}: refused"; fi`;
var S5_PUT = `sudo cp site /etc/nginx/sites-available/site
sudo nginx -t
sudo systemctl reload nginx`;
var S5_T13 = `    ssl_protocols TLSv1.3;\n`;
var S5_T23 = `    ssl_protocols TLSv1.2 TLSv1.3;\n`;
var S5_HSTS = `    add_header Strict-Transport-Security "max-age=31536000" always;\n`;
var S5_TRY = (v) => `if openssl s_client -${v} -connect site.home:443 < /dev/null > /dev/null 2>&1; then
  echo "${v}: accepted"
else
  echo "${v}: refused"
fi`;

/* sc17l3: tlscheck.sh */
var S5_C1 = `cat > tlscheck.sh << 'EOF'
#!/bin/bash
low="-cipher DEFAULT@SECLEVEL=0"
for h in loop.example news.example printer.home; do
  ok=""
  for v in tls1 tls1_1 tls1_2 tls1_3; do
    if openssl s_client -$v $low -connect $h:443 < /dev/null > /dev/null 2>&1; then
      ok="$ok $v"
    fi
  done
  echo "$h:$ok"
done
EOF
chmod +x tlscheck.sh
./tlscheck.sh`;
var S5_C2 = S5_C1.replace(`  echo "$h:$ok"
done`, `  echo "$h:$ok"
  case "$ok" in
    *"tls1 "*|*tls1_1*) echo "  WARNING: still speaks TLS 1.0 or 1.1" ;;
  esac
  case "$ok" in
    *tls1_2*|*tls1_3*) ;;
    *) echo "  WARNING: no current version at all" ;;
  esac
done`);
var S5_C3 = `cat > tlscheck.sh << 'EOF'
#!/bin/bash
low="-cipher DEFAULT@SECLEVEL=0"
bad=0
for h in loop.example news.example printer.home; do
  ok=""
  for v in tls1 tls1_1 tls1_2 tls1_3; do
    if openssl s_client -$v $low -connect $h:443 < /dev/null > /dev/null 2>&1; then
      ok="$ok $v"
    fi
  done
  echo "$h:$ok"
  case "$ok" in
    *"tls1 "*|*tls1_1*) echo "  WARNING: still speaks TLS 1.0 or 1.1"
      bad=$((bad + 1)) ;;
  esac
  case "$ok" in
    *tls1_2*|*tls1_3*) ;;
    *) echo "  WARNING: no current version at all" ;;
  esac
done
echo "servers speaking old versions: $bad"
if [ "$bad" -gt 0 ]; then
  exit 1
fi
EOF
chmod +x tlscheck.sh
./tlscheck.sh`;

/* sc18: weeks of logs */
var S5_LOGS = `sim authlogs`;
var S5_COUNT = `zgrep -h "Failed password" /var/log/auth.log* | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn`;
var S5_A1 = `cat > authwatch.sh << 'EOF'
#!/bin/bash
limit=10
zgrep -h "Failed password" /var/log/auth.log* | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn > counts.txt
awk -v n=$limit '$1 > n {print "ALERT", $3, $1}' counts.txt
EOF
chmod +x authwatch.sh
./authwatch.sh`;
var S5_A2 = S5_A1.replace(`limit=10\n`, `limit=\${1:-10}\n`).replace(`./authwatch.sh`, `./authwatch.sh\n./authwatch.sh 5`);
var S5_A3 = `cat > authwatch.sh << 'EOF'
#!/bin/bash
limit=\${1:-10}
zgrep -h "Failed password" /var/log/auth.log* | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn > counts.txt
alerts=$(awk -v n=$limit '$1 > n {print "ALERT", $3, $1}' counts.txt)
if [ -z "$alerts" ]; then
  echo "all quiet"
  exit 0
fi
echo "$alerts"
echo "$alerts" | while read -r line; do
  logger -t authwatch "$line"
done
exit 1
EOF
chmod +x authwatch.sh
./authwatch.sh 5
journalctl -t authwatch -o cat`;

/* sc19: a service and its key */
var S5_SYNC = `apt install -y jq
mkdir -p /etc/shop
cat > /usr/local/bin/shop-sync << 'EOF'
#!/bin/bash
api=https://api.shop.example/v1/orders
code=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $SHOP_KEY" $api)
echo "orders: $code"
EOF
chmod 755 /usr/local/bin/shop-sync
cat > /etc/systemd/system/shop-sync.service << 'EOF'
[Unit]
Description=Fetch the shop's orders

[Service]
Type=oneshot
Environment=SHOP_KEY=demo-7f3k9q
ExecStart=/usr/local/bin/shop-sync
EOF
systemctl daemon-reload`;
var S5_U = `/etc/systemd/system/shop-sync.service`;
var S5_E1 = `umask 077
echo "SHOP_KEY=demo-7f3k9q" > sync.env
sudo install -m 600 sync.env /etc/shop/sync.env
rm sync.env
sudo sed -i 's#^Environment=.*#EnvironmentFile=/etc/shop/sync.env#' ${S5_U}
sudo systemctl daemon-reload
sudo systemctl start shop-sync
journalctl -u shop-sync -g "^orders" -o cat`;
var S5_API = `https://api.shop.example/v1`;
var S5_MOVED = S5_SYNC + `\nsim keyleak\nprintf 'SHOP_KEY=demo-7f3k9q\\n' > /etc/shop/sync.env\nchmod 600 /etc/shop/sync.env\nsed -i 's#^Environment=.*#EnvironmentFile=/etc/shop/sync.env#' ${S5_U}\nsystemctl daemon-reload`;
var S5_E2 = S5_E1 + `
old=$(sudo cut -d= -f2 /etc/shop/sync.env)
new=$(curl -s -X POST -H "Authorization: Bearer $old" ${S5_API}/keys | jq -r .token)
echo "SHOP_KEY=$new" > sync.env
sudo install -m 600 sync.env /etc/shop/sync.env
rm sync.env
sudo systemctl start shop-sync
journalctl -u shop-sync -g "^orders" -o cat | tail -1`;
var S5_E3 = S5_E2 + `
curl -s -X DELETE -H "Authorization: Bearer $new" ${S5_API}/keys/key_1
curl -s -o /dev/null -w '%{http_code}\\n' -H "Authorization: Bearer $old" ${S5_API}/orders
echo "$(date -u +%FT%TZ) key_1 revoked, key_2 in use" >> rotation.log`;

/* sc20: the night of 6 December */
var S5_INC = `sim incident\nsim login root 203.0.113.66 03:12 03:40`;
var S5_EV = `mkdir ~/evidence
cp -p /var/log/auth.log /var/log/nginx/access.log /var/log/app.log ~/evidence/
cd ~/evidence
sha256sum auth.log access.log app.log > SHA256SUMS
chmod 444 auth.log access.log app.log SHA256SUMS
ls -l`;
var S5_TL = `cd ~/evidence
grep -E "203.0.113.66|useradd" auth.log | sed -E 's/^Dec  6 /2026-12-06 /' > ~/timeline.txt
grep 203.0.113.66 access.log | sed -E 's#^([0-9.]+) - - \\[06/Dec/2026:([0-9:]+) \\+0000\\] #2026-12-06 \\2 nginx: \\1 #' >> ~/timeline.txt
grep export app.log | sed -E 's/^([0-9-]+ [0-9:]+) /\\1 app: /' >> ~/timeline.txt
cd
sort timeline.txt > sorted.txt
mv sorted.txt timeline.txt
cat timeline.txt`;
var S5_R3 = S5_EV + `
cd
` + S5_TL.replace('cd ~/evidence\n', 'cd ~/evidence\n') + `
cat > report.txt << EOF
First seen: $(head -1 timeline.txt | cut -c1-19)
Last seen: $(tail -1 timeline.txt | cut -c1-19)
Events: $(wc -l < timeline.txt)
Reported to: ICO, Report Fraud
EOF
cd ~/evidence
sha256sum -c SHA256SUMS
cd
cat report.txt`;

COURSE_SEC.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'sc17', title: 'TLS, hardened',
    lessons: [
      {
        id: 'sc17l1', title: 'What a server will speak', blurb: 'TLS versions, tested one at a time',
        steps: [
          { t: 'learn', h: 'Four versions',
            md: 'TLS has had four versions: 1.0 (1999), 1.1 (2006), 1.2 (2008) and 1.3 (2018). The first two have known weaknesses and were formally retired in 2021, by RFC 8996. A well-run server today speaks 1.2 and 1.3 only.\n\n`openssl s_client -brief` says which version a connection agreed. It writes to the error stream, so `2>&1` brings it into the pipe.',
            setup: S5_OLD, code: `openssl s_client -brief -connect loop.example:443 < /dev/null 2>&1 | grep Protocol` },
          { t: 'learn', h: 'One version at a time',
            md: 'A connection uses the best version both sides know, which says nothing about the worse ones a server would also accept. `-tls1_2` and `-tls1_3` allow only that one version, so each can be tested on its own. news.example speaks only TLS 1.3, and refuses a client that offers 1.2.',
            setup: S5_OLD, oops: true, code: `openssl s_client -brief -tls1_3 -connect news.example:443 < /dev/null 2>&1 | grep Protocol\nopenssl s_client -brief -tls1_2 -connect news.example:443 < /dev/null` },
          { t: 'choice', q: 'Why test each version on its own, rather than once with the defaults?',
            opts: ['A default connection only shows the best version, not the worst still accepted', 'Servers answer more quickly when they’re asked for a single version', 'A default connection uses TLS 1.0 first, and so it can’t be trusted', 'openssl can’t show which version was used unless it’s chosen'], a: 0,
            why: 'The risk is in the oldest version a server will still agree to, because an attacker in the middle can try to push both sides down to it. Only asking for that version shows whether it’s accepted.' },
          { t: 'learn', h: 'Your own client won’t even ask',
            md: 'The printer’s admin page speaks only TLS 1.0 and 1.1. Ubuntu’s own OpenSSL refuses to offer those versions at its usual security level, so the first test fails before anything is sent: “no protocols available”.\n\nTo test your own device, `-cipher DEFAULT@SECLEVEL=0` lowers that guard for one command. Leave it there: weakening a client for everyday use helps nobody.',
            setup: S5_OLD, oops: true, code: `openssl s_client -brief -tls1 -connect printer.home:443 < /dev/null\nopenssl s_client -brief -tls1 ${S5_LOW} -connect printer.home:443 < /dev/null 2>&1 | grep Protocol` },
          { t: 'choice', q: 'Your printer’s admin page only speaks TLS 1.0. What’s the sensible response?',
            opts: ['Update its firmware, and keep its admin page off the network others use', 'Lower the security level on every computer, so they can all reach it', 'Nothing: a printer at home holds nothing anyone would want', 'Turn its HTTPS off, since old encryption is worse than none'], a: 0,
            why: 'Newer firmware often brings newer TLS. If it doesn’t, keep the device’s management on a network of its own, as the course did with smart devices in Level 2.' },
          { t: 'learn', h: 'Every version, in a loop',
            md: 'A `for` loop can try each version in turn, and `if` uses whether openssl succeeded, with everything it prints thrown away. What’s left is a plain list of what the server accepts.',
            setup: S5_OLD, code: `for v in tls1 tls1_1 tls1_2 tls1_3; do\n  if openssl s_client -$v ${S5_LOW} -connect printer.home:443 < /dev/null > /dev/null 2>&1; then\n    echo "$v: accepted"\n  fi\ndone` },
          { t: 'blank', q: 'Allow only TLS 1.3 for this test', setup: S5_OLD, code: `openssl s_client -brief -___ -connect loop.example:443 < /dev/null 2>&1 | grep Protocol`, gaps: ['tls1_3'],
            opts: ['tls1_3', 'tls13', 'tlsv1.3', 'TLSv1.3'],
            why: 'openssl’s options use underscores: `-tls1`, `-tls1_1`, `-tls1_2` and `-tls1_3`. nginx writes the same versions as `TLSv1.2` and `TLSv1.3`.' },
          { t: 'code', q: 'Show which TLS version a connection to shop.example agrees: just the `Protocol version` line from `openssl s_client -brief`.', starter: ``, setup: S5_OLD,
            alt: `sim tls shop.example TLSv1.2`,
            nudge: '`-brief` writes to the error stream: bring it into the pipe with `2>&1`, then `grep` the line.',
            hint: '`openssl s_client -brief -connect shop.example:443 < /dev/null 2>&1 | grep Protocol`',
            sol: `openssl s_client -brief -connect shop.example:443 < /dev/null 2>&1 | grep Protocol` },
          { t: 'code', q: 'Does news.example accept TLS 1.2? Test that version alone, throw away everything openssl prints, and print `TLS 1.2: accepted` or `TLS 1.2: refused` from whether it succeeded.', starter: ``, setup: S5_OLD,
            alt: `sim tls news.example TLSv1.2 TLSv1.3`,
            nudge: 'An `if` can run openssl directly, and act on its exit code. `> /dev/null 2>&1` silences both streams.',
            hint: '`if openssl s_client -tls1_2 -connect news.example:443 < /dev/null > /dev/null 2>&1; then echo "TLS 1.2: accepted"; else echo "TLS 1.2: refused"; fi`',
            sol: `if openssl s_client -tls1_2 -connect news.example:443 < /dev/null > /dev/null 2>&1; then\n  echo "TLS 1.2: accepted"\nelse\n  echo "TLS 1.2: refused"\nfi` },
          { t: 'fix', q: 'This test of the printer always fails at once, even though the printer does answer with TLS 1.1. Make it a fair test of the printer, for this one command.', setup: S5_OLD,
            starter: `openssl s_client -brief -tls1_1 -connect printer.home:443 < /dev/null 2>&1 | grep Protocol`,
            must: [[/SECLEVEL=0/, 'Lower the client’s security level for this one test, with `-cipher DEFAULT@SECLEVEL=0`.']],
            nudge: 'Read what openssl said before the pipe hid it: the problem is on this machine, not the printer.',
            hint: 'Add `-cipher DEFAULT@SECLEVEL=0` after `-tls1_1`.',
            sol: `openssl s_client -brief -tls1_1 ${S5_LOW} -connect printer.home:443 < /dev/null 2>&1 | grep Protocol` }
        ]
      },
      {
        id: 'sc17l2', title: 'Your own server, hardened', blurb: 'ssl_protocols, HSTS, and a private key kept private',
        steps: [
          { t: 'learn', h: 'Say exactly what it speaks',
            md: 'site.home is this machine’s nginx, with HTTPS from the household’s own certificate authority. Ubuntu’s nginx.conf lists TLS 1.0 to 1.3, and Ubuntu’s OpenSSL quietly refuses the first two, so what it really speaks is 1.2 and 1.3.\n\nBetter to say so in the site itself, with `ssl_protocols TLSv1.2 TLSv1.3;`, so that the setting is right wherever the file is used. Mozilla’s guidelines call this the intermediate setting.',
            setup: S5_SITE, code: `cat /etc/nginx/sites-available/site\n` + S5_TRY('tls1_2') },
          { t: 'learn', h: 'Only the newest',
            md: '`ssl_protocols TLSv1.3;` alone is what Mozilla calls modern. It’s the strongest choice, and it turns away anything that can’t speak 1.3, which today means only quite old phones, browsers and tools. A site for the public usually keeps 1.2 as well; a site for your own devices can drop it.',
            setup: S5_SITE, code: `cat > site << 'EOF'\n${S5_SITECONF('', S5_T13)}EOF\n${S5_PUT}\n${S5_TRY('tls1_2')}\n${S5_TRY('tls1_3')}` },
          { t: 'choice', q: 'A shop’s website is set to TLS 1.3 only. What’s the cost?',
            opts: ['Customers on old devices that only speak 1.2 can’t reach it', 'Pages load more slowly for everyone, because 1.3 is heavier', 'Its certificate has to be replaced with a TLS 1.3 certificate', 'Search engines stop listing it until it offers 1.2 again'], a: 0,
            why: 'Certificates don’t depend on the version, and 1.3 is, if anything, quicker. The only cost is the few clients that can’t speak it, which matters more for a public shop than for a home server.' },
          { t: 'learn', h: 'HTTPS, every time',
            md: 'The plain HTTP server already sends every visitor on to HTTPS with a 301. `Strict-Transport-Security`, from Level 4, then tells the browser to use HTTPS by itself next time, before anyone can interfere with a plain first request. It belongs on the HTTPS server, with `always`.',
            setup: S5_SITE, code: `curl -sI http://site.home/ | grep -i location\ncat > site << 'EOF'\n${S5_SITECONF(S5_HSTS, S5_T23)}EOF\n${S5_PUT}\ncurl -sI https://site.home/ | grep -i strict` },
          { t: 'learn', h: 'The key stays secret',
            md: 'Anyone who can read the private key can pretend to be the site. It should belong to root, with permissions 600. nginx reads it as root when it starts, before it hands its work to the www-data user.',
            setup: S5_SITE, code: `ls -l /etc/ssl/home\nstat -c "%U %a %n" /etc/ssl/home/site.home.key` },
          { t: 'choice', q: 'You find that a site’s private key has been readable by every user on the server for months. What do you do?',
            opts: ['Replace the key and its certificate, then fix the permissions', 'Fix the permissions: once it’s 600, nobody else can read it', 'Nothing, as long as no other user logs in to that server', 'Restart nginx, so that it loads the key again from the file'], a: 0,
            why: 'Changing the permissions doesn’t take back a copy someone may already have made. A key that may have been read is a key that has to be replaced.' },
          { t: 'blank', q: 'Speak TLS 1.2 and 1.3, and nothing older', code: `ssl_protocols TLSv1.2 ___;`, gaps: ['TLSv1.3'],
            opts: ['TLSv1.3', 'tls1_3', 'TLS1.3', 'v1.3'],
            why: 'nginx writes versions the way the standards do: `TLSv1.2`, `TLSv1.3`. openssl’s options are spelt `-tls1_2`, `-tls1_3`.' },
          { t: 'code', q: 'Make site.home speak TLS 1.3 only: write the site file again with `ssl_protocols TLSv1.3;` in the HTTPS server, check it, reload, and then test TLS 1.2 on its own, printing `tls1_2: accepted` or `tls1_2: refused`.', starter: ``, setup: S5_SITE,
            hideGoal: true, verify: `${S5_TRY1('tls1_2')}; ${S5_TRY1('tls1_3')}; curl -s -o /dev/null -w "%{http_code}" https://site.home/`,
            must: [[/nginx\s+-t/, 'Check the settings with `sudo nginx -t` before the reload.']],
            nudge: 'Write the whole file again, with the one new line inside the second server block, then copy, test and reload.',
            hint: 'Add `ssl_protocols TLSv1.3;` under the two certificate lines. Then `sudo cp site /etc/nginx/sites-available/site`, `sudo nginx -t`, `sudo systemctl reload nginx`, and the `if` test with `-tls1_2`.',
            sol: `cat > site << 'EOF'\n${S5_SITECONF('', S5_T13)}EOF\n${S5_PUT}\n${S5_TRY('tls1_2')}` },
          { t: 'code', q: 'Add Strict-Transport-Security, with `max-age=31536000` and `always`, to site.home’s HTTPS server, along with `ssl_protocols TLSv1.2 TLSv1.3;`. Check, reload, and show the header with `curl -sI` and `grep -i`.', starter: ``, setup: S5_SITE,
            hideGoal: true, verify: 'curl -sI https://site.home/ | grep -i strict; curl -sI http://site.home/ | grep -ci strict; ' + S5_TRY1('tls1_2'),
            must: [[/nginx\s+-t/, 'Check the settings with `sudo nginx -t` before the reload.']],
            nudge: 'Both lines go in the second server block. The header only means anything over HTTPS.',
            hint: '`ssl_protocols TLSv1.2 TLSv1.3;` and `add_header Strict-Transport-Security "max-age=31536000" always;` in the HTTPS server, then copy, test, reload, and `curl -sI https://site.home/ | grep -i strict`.',
            sol: `cat > site << 'EOF'\n${S5_SITECONF(S5_HSTS, S5_T23)}EOF\n${S5_PUT}\ncurl -sI https://site.home/ | grep -i strict` },
          { t: 'fix', q: 'The site’s private key can be read by every user. Nobody else has logged in yet, so it’s caught in time. Make it root’s alone, and show its owner and permissions.', setup: S5_SITE + `\nchmod 644 /etc/ssl/home/site.home.key`,
            starter: `stat -c "%U %a %n" /etc/ssl/home/site.home.key`,
            nudge: 'The file belongs to root, so changing it needs root.',
            hint: '`sudo chmod 600 /etc/ssl/home/site.home.key`, then the `stat` line.',
            sol: `sudo chmod 600 /etc/ssl/home/site.home.key\nstat -c "%U %a %n" /etc/ssl/home/site.home.key` }
        ]
      },
      {
        id: 'sc17l3', title: 'Build: a TLS check', blurb: 'Three stages: every version, warnings, and an exit code', build: true,
        steps: [
          { t: 'learn', h: 'What do my servers really speak?',
            md: 'Old TLS lingers on the devices nobody looks at: printers, cameras, a router’s admin page. This build makes tlscheck.sh, which tries every version against each server in a list, warns about the old ones, and ends with an exit code that a scheduled job can act on.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S5_OLD, code: `openssl s_client -brief -connect loop.example:443 < /dev/null 2>&1 | grep Protocol` },
          { t: 'code', q: 'Stage 1. Write tlscheck.sh. For each of loop.example, news.example and printer.home, it tries `tls1`, `tls1_1`, `tls1_2` and `tls1_3` in turn, with `-cipher DEFAULT@SECLEVEL=0` so that old versions can be tested, and prints the host, a colon, and the versions it accepted, such as `loop.example: tls1_2 tls1_3`. Make it runnable, and run it.', starter: ``, setup: S5_OLD,
            hideGoal: true, verify: './tlscheck.sh', alt: `sim tls loop.example TLSv1.1 TLSv1.2 TLSv1.3`,
            must: [[/SECLEVEL=0/, 'Lower the client’s guard for the test, with `-cipher DEFAULT@SECLEVEL=0`.']],
            nudge: 'Two loops, one inside the other. Build up a variable of the versions that worked, with `ok="$ok $v"`, and print it once per host.',
            hint: '`for h in …; do ok=""; for v in tls1 tls1_1 tls1_2 tls1_3; do if openssl s_client -$v $low -connect $h:443 < /dev/null > /dev/null 2>&1; then ok="$ok $v"; fi; done; echo "$h:$ok"; done`, with `low="-cipher DEFAULT@SECLEVEL=0"` at the top.',
            sol: S5_C1 },
          { t: 'code', carry: true, q: 'Stage 2. After each host’s line, print `  WARNING: still speaks TLS 1.0 or 1.1` if it accepted either, and `  WARNING: no current version at all` if it accepted neither 1.2 nor 1.3.',
            starter: S5_C1 + `\n`, setup: S5_OLD, hideGoal: true, verify: './tlscheck.sh', alt: `sim tls loop.example TLSv1 TLSv1.2 TLSv1.3`,
            nudge: 'A `case` on `$ok` with patterns does it: `*tls1_1*` is anything containing tls1_1. tls1 on its own is the one followed by a space.',
            hint: '`case "$ok" in *"tls1 "*|*tls1_1*) echo "  WARNING: still speaks TLS 1.0 or 1.1" ;; esac`, then a second `case` with `*tls1_2*|*tls1_3*) ;;` and `*) echo "  WARNING: no current version at all" ;;`.',
            sol: S5_C2 },
          { t: 'code', carry: true, q: 'Stage 3. Count the servers that still speak an old version, print `servers speaking old versions: N` at the end, and finish with exit code 1 if there were any.',
            starter: S5_C2 + `\n`, setup: S5_OLD, hideGoal: true, verify: './tlscheck.sh; echo "code $?"', alt: `sim tls printer.home TLSv1.2`,
            must: [[/\bexit\s+1\b/, 'Finish with `exit 1` when any server speaks an old version.']],
            nudge: 'Start `bad=0`, add one in the first warning’s branch, and test it at the end.',
            hint: 'In the first `case`, after the warning: `bad=$((bad + 1))`. At the end: `echo "servers speaking old versions: $bad"` and `if [ "$bad" -gt 0 ]; then exit 1; fi`.',
            sol: S5_C3,
            why: 'A short report of what each device really speaks, with the old ones named. Run from a timer, its exit code turns a forgotten printer into a message, instead of a weakness nobody knew about.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'sc18', title: 'Logs at scale',
    lessons: [
      {
        id: 'sc18l1', title: 'Every log, not just this week’s', blurb: 'Rotated, compressed logs, and zgrep',
        steps: [
          { t: 'learn', h: 'Logs that rotate',
            md: 'A busy log would fill the disk, so logrotate moves it aside each week: auth.log becomes auth.log.1, and older weeks are compressed with gzip, ending .gz. A few weeks are kept, and the oldest go.\n\nSo a `grep` on auth.log sees one week, and a `grep` on the compressed ones sees nothing at all.',
            setup: S5_LOGS, code: `ls -l /var/log/auth.log*\ngrep -h "Failed password" /var/log/auth.log* | wc -l` },
          { t: 'learn', h: 'zcat and zgrep',
            md: '`zcat` prints a compressed file without unpacking it on disk. `zgrep` is grep that reads compressed and ordinary files alike, so one command searches every week. `-h` leaves off the file names.',
            setup: S5_LOGS, code: `zcat /var/log/auth.log.3.gz | head -2\nzgrep -h "Failed password" /var/log/auth.log* | wc -l` },
          { t: 'choice', q: 'Why does `grep "Failed password" /var/log/auth.log*` find fewer lines than `zgrep`?',
            opts: ['In a compressed file, the words aren’t there to match', 'grep stops at the first file that it can’t read', 'grep only reads files changed in the last week', 'zgrep counts each line twice, once per copy'], a: 0,
            why: 'gzip rewrites the bytes, so the text “Failed password” no longer appears in the .gz file. zgrep unpacks each one as it reads it.' },
          { t: 'learn', h: 'Who, across every week',
            md: 'The same count as in Level 3, now over every week: pull out the address, then count and sort. One address stands out that this week’s log alone would have put second.',
            setup: S5_LOGS, code: S5_COUNT },
          { t: 'learn', h: 'Which week',
            md: 'With several files and `-c`, zgrep gives a count for each, by name. That shows whether something is growing or fading.',
            setup: S5_LOGS, code: `zgrep -c "Failed password" /var/log/auth.log*` },
          { t: 'blank', q: 'Search every week of the log, compressed or not', setup: S5_LOGS, code: `___ -h "Failed password" /var/log/auth.log* | wc -l`, gaps: ['zgrep'],
            opts: ['zgrep', 'grep', 'gzip', 'zcat'],
            why: '`zgrep` reads both kinds of file. `zcat` would only print them, and `gzip` would compress them.' },
          { t: 'code', q: 'How many failed password attempts are there in all the auth logs together, compressed or not? Show the number alone.', starter: ``, setup: S5_LOGS,
            alt: `echo "Dec  6 10:20:01 loop sshd[2900]: Failed password for root from 192.0.2.77 port 40100 ssh2" >> /var/log/auth.log`,
            nudge: '`zgrep -h` over `/var/log/auth.log*`, then count the lines.',
            hint: '`zgrep -h "Failed password" /var/log/auth.log* | wc -l`',
            sol: `zgrep -h "Failed password" /var/log/auth.log* | wc -l` },
          { t: 'code', q: 'Which address failed most often, over every week? Show its line from the counted list, such as `     17 from 192.0.2.77`, and nothing else.', starter: ``, setup: S5_LOGS,
            alt: `for i in 1 2 3 4 5 6; do echo "Dec  6 10:2$i:01 loop sshd[2900]: Failed password for root from 203.0.113.66 port 40100 ssh2" >> /var/log/auth.log; done`,
            nudge: 'The counted list from the lesson, then `head -1`.',
            hint: `\`${S5_COUNT} | head -1\``,
            sol: `${S5_COUNT} | head -1` },
          { t: 'fix', q: 'This count leaves out the two oldest weeks without saying so. Fix it.', setup: S5_LOGS,
            starter: `grep -h "Failed password" /var/log/auth.log* | wc -l`, must: [[/zgrep/, 'Read the compressed weeks too, with `zgrep`.']],
            nudge: 'Two of the files are compressed.',
            hint: 'Use `zgrep` in place of `grep`.',
            sol: `zgrep -h "Failed password" /var/log/auth.log* | wc -l` }
        ]
      },
      {
        id: 'sc18l2', title: 'Rates, not totals', blurb: 'When it happened, how fast, and raising the alarm',
        steps: [
          { t: 'learn', h: 'When, not just how many',
            md: 'Seventeen failures spread over a month is background noise; seventeen in three minutes is someone working through a list. The date is the first two words of each line here, so `awk` can print it, and `uniq -c` counts the lines for each day. zgrep reads the newest file first, and each file from its first line to its last.',
            setup: S5_LOGS, code: `zgrep -h "Failed password" /var/log/auth.log* | awk '{print $1, $2}' | uniq -c` },
          { t: 'learn', h: 'A burst',
            md: 'Down to the minute, for one day: `substr` takes the hours and minutes from the time. Nine attempts between 02:00 and 02:03 on 3 December, all from one address: that’s automated guessing.\n\nThe day’s date has two spaces before a single digit, as classic syslog writes it. On Ubuntu 23.04 and later, auth.log starts each line with a full date such as `2026-12-03T02:01:07`, so the columns differ.',
            setup: S5_LOGS, code: `zgrep -h "Failed password" /var/log/auth.log* | grep "^Dec  3" | awk '{print substr($3, 1, 5)}' | uniq -c` },
          { t: 'choice', q: 'Which of these most suggests an attack in progress?',
            opts: ['Nine failures from one address within three minutes', 'Nine failures from nine addresses spread over a month', 'One failure from a known address, after a password change', 'Nine successful logins from the office during the day'], a: 0,
            why: 'Speed and a single source are the signs of a script. Scattered failures are the background noise every server on the internet gets.' },
          { t: 'learn', h: 'A threshold',
            md: '`awk` can keep only the lines whose count is over a limit. With `-v`, the limit comes from outside, so a script can change it.',
            setup: S5_LOGS, code: `${S5_COUNT} | awk -v n=10 '$1 > n {print $3, $1}'` },
          { t: 'learn', h: 'Raising the alarm',
            md: 'An alert in a file nobody reads is no alert. `logger` writes a line in the system’s log, where the rest of the machine’s news goes, with a tag of your choosing. `journalctl -t` reads back the lines with that tag, and a mail or chat message can be sent from there.',
            setup: S5_LOGS, code: `logger -t authwatch "ALERT 192.0.2.77 17"\njournalctl -t authwatch` },
          { t: 'blank', q: 'Keep the addresses with more than 5 failures', setup: S5_LOGS, code: `${S5_COUNT} | awk '$1 ___ 5'`, gaps: ['>'],
            opts: ['>', '<', '==', '~'],
            why: '`$1` is the count that `uniq -c` put first. `~` would compare it with a pattern, not a number.' },
          { t: 'code', q: 'Show how many failed password attempts there were on each day, over every week of the log, in the order zgrep reads them, as `uniq -c` counts them.', starter: ``, setup: S5_LOGS,
            alt: `echo "Dec  6 10:20:01 loop sshd[2900]: Failed password for root from 192.0.2.77 port 40100 ssh2" >> /var/log/auth.log`,
            nudge: 'The date is the first two columns. The lines are already in order, a file at a time.',
            hint: '`zgrep -h "Failed password" /var/log/auth.log* | awk \'{print $1, $2}\' | uniq -c`',
            sol: `zgrep -h "Failed password" /var/log/auth.log* | awk '{print $1, $2}' | uniq -c` },
          { t: 'code', q: 'List the addresses with more than 5 failed attempts over every week, each followed by its count, such as `192.0.2.77 17`.', starter: ``, setup: S5_LOGS,
            alt: `for i in 1 2 3 4; do echo "Dec  6 10:2$i:01 loop sshd[2900]: Failed password for root from 198.51.100.200 port 40100 ssh2" >> /var/log/auth.log; done`,
            nudge: 'The counted list, then `awk` with a test on the first column, printing the third and the first.',
            hint: `\`${S5_COUNT} | awk '$1 > 5 {print $3, $1}'\``,
            sol: `${S5_COUNT} | awk '$1 > 5 {print $3, $1}'` },
          { t: 'code', q: 'Send an alert to the system’s log, tagged `authwatch`, saying `ALERT 192.0.2.77 17`. Then show it with `journalctl -t`.', starter: ``, setup: S5_LOGS,
            nudge: '`logger -t` and the tag, then the message in quotes.',
            hint: '`logger -t authwatch "ALERT 192.0.2.77 17"`, then `journalctl -t authwatch`.',
            sol: `logger -t authwatch "ALERT 192.0.2.77 17"\njournalctl -t authwatch` }
        ]
      },
      {
        id: 'sc18l3', title: 'Build: authwatch', blurb: 'Three stages: counts, a limit you can change, and the alarm', build: true,
        steps: [
          { t: 'learn', h: 'Watching the door, every week of it',
            md: 'This build makes authwatch.sh, which reads every week of the login log, names any address that has failed more than a set number of times, raises the alarm in the system’s log, and says with its exit code whether anything was found.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S5_LOGS, code: `zgrep -c "Failed password" /var/log/auth.log*` },
          { t: 'code', q: 'Stage 1. Write authwatch.sh. It counts the failed password attempts by address over every week, into counts.txt, with the counted list from the lessons. Then it prints `ALERT ADDRESS COUNT` for each address with more than 10, using `awk -v`. Make it runnable, and run it.', starter: ``, setup: S5_LOGS,
            hideGoal: true, verify: './authwatch.sh; head -1 counts.txt', alt: `for i in 1 2 3 4 5 6; do echo "Dec  6 10:2$i:01 loop sshd[2900]: Failed password for root from 198.51.100.200 port 40100 ssh2" >> /var/log/auth.log; done`,
            must: [[/zgrep/, 'Read every week with `zgrep`.'], [/awk\s+-v/, 'Give awk the limit with `-v`.']],
            nudge: 'The counted list goes into counts.txt with `>`. In awk, the address is the third column and the count the first.',
            hint: '`limit=10`, the counted list `> counts.txt`, then `awk -v n=$limit \'$1 > n {print "ALERT", $3, $1}\' counts.txt`.',
            sol: S5_A1 },
          { t: 'code', carry: true, q: 'Stage 2. Take the limit from the first argument, 10 if none is given. Run it as it is, then with a limit of 5.',
            starter: S5_A1 + `\n`, setup: S5_LOGS, hideGoal: true, verify: './authwatch.sh; ./authwatch.sh 5; ./authwatch.sh 1',
            nudge: '`${1:-10}` is the first argument, or 10 when there isn’t one.',
            hint: 'Change the first line to `limit=${1:-10}`, and run `./authwatch.sh` and `./authwatch.sh 5`.',
            sol: S5_A2 },
          { t: 'code', carry: true, q: 'Stage 3. Keep the alerts in a variable. If there are none, print `all quiet` and exit with 0. Otherwise print them, send each to the system’s log with `logger -t authwatch`, and exit with 1. Run it with a limit of 5, then show the journal’s authwatch lines with `-o cat`.',
            starter: S5_A2 + `\n`, setup: S5_LOGS, hideGoal: true, verify: './authwatch.sh 5; echo "code $?"; ./authwatch.sh 50; echo "code $?"; journalctl -t authwatch -o cat',
            must: [[/logger\s+-t\s+authwatch/, 'Send each alert with `logger -t authwatch`.'], [/\bexit\s+1\b/, 'Finish with `exit 1` when there were alerts.']],
            nudge: '`alerts=$(awk …)`, then `[ -z "$alerts" ]` for none. `echo "$alerts" | while read -r line` goes through them one at a time.',
            hint: '`alerts=$(awk -v n=$limit \'$1 > n {print "ALERT", $3, $1}\' counts.txt)`, then `if [ -z "$alerts" ]; then echo "all quiet"; exit 0; fi`, `echo "$alerts"`, `echo "$alerts" | while read -r line; do logger -t authwatch "$line"; done`, and `exit 1`.',
            sol: S5_A3,
            why: 'A month of logs read in a second, a limit that can be tuned, alerts where the rest of the system’s news is, and an exit code a timer can use. Blocking an address is then a decision for a person, with the evidence in front of them.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'sc19', title: 'Secrets on a server',
    lessons: [
      {
        id: 'sc19l1', title: 'Where a service keeps its key', blurb: 'Not in the command, not in the unit: in a file for root alone',
        steps: [
          { t: 'learn', h: 'On the command line, everyone can see',
            md: 'Every user on a Linux machine can list every process, with its whole command line. A key passed as an argument, `--key …`, is on show for as long as the program runs, and often in the shell’s history as well.',
            setup: S5_SYNC + `\nsim proc 2810 www-data 0.3 /usr/local/bin/stock-push --key demo-7f3k9q`, code: `ps aux | grep stock-push` },
          { t: 'learn', h: 'In the unit, everyone can see too',
            md: 'shop-sync gets its key from `Environment=` in its unit file. That file can be read by every user, and so can `systemctl show`, which prints the setting for anyone who asks.',
            setup: S5_SYNC, code: `ls -l /etc/systemd/system/shop-sync.service\nsystemctl show shop-sync -p Environment` },
          { t: 'choice', q: 'Which of these keeps a service’s key from the machine’s other users?',
            opts: ['An EnvironmentFile= that only root can read', 'An Environment= line in the unit file itself', 'A --key option in the ExecStart= line', 'A comment in the unit file, beside ExecStart='], a: 0,
            why: 'Unit files and command lines are public on the machine. A file with permissions 600, owned by root, is read by systemd as it starts the job, and by nobody else.' },
          { t: 'learn', h: 'An environment file, for root alone',
            md: 'The key moves to /etc/shop/sync.env, as `SHOP_KEY=…`, with permissions 600. `umask 077` first means the copy in your home folder is never readable by others either, even for a moment.\n\nThe unit says `EnvironmentFile=` instead, and `systemctl show` now gives only the file’s name.',
            setup: S5_SYNC, code: S5_E1 + `\nsystemctl show shop-sync -p Environment\nsystemctl show shop-sync -p EnvironmentFiles` },
          { t: 'learn', h: 'Never printed',
            md: 'A key also leaks through what a program writes: a debugging line left in a script puts it in the journal, which the adm group can read, and which is often copied to other machines. Scripts should never print a secret, even in part.',
            setup: S5_SYNC + `\nsed -i 's/^echo "orders/echo "using key $SHOP_KEY"\\necho "orders/' /usr/local/bin/shop-sync`, code: `sudo systemctl start shop-sync\njournalctl -u shop-sync -o cat | grep key` },
          { t: 'choice', q: 'Where else should you look, once a key has been found printed in a log?',
            opts: ['Every copy of the log: backups, archives, and machines it’s sent to', 'Nowhere: deleting the line from the log takes the key back', 'Only the screen of whoever was watching the log at the time', 'The script that printed it, which is now the only copy left'], a: 0,
            why: 'Logs are rotated, backed up and shipped elsewhere. Once a secret has been written into one, assume it has been copied, and replace it.' },
          { t: 'blank', q: 'Read the key from a file only root can read', code: `[Service]\nType=oneshot\n___=/etc/shop/sync.env\nExecStart=/usr/local/bin/shop-sync`, gaps: ['EnvironmentFile'],
            opts: ['EnvironmentFile', 'Environment', 'KeyFile', 'Secrets'],
            why: '`EnvironmentFile=` reads `NAME=value` lines from a file. `Environment=` puts the value in the unit itself, for all to read.' },
          { t: 'code', q: 'Move shop-sync’s key out of its unit: put `SHOP_KEY=demo-7f3k9q` in /etc/shop/sync.env, owned by root with permissions 600, replace the unit’s `Environment=` line with `EnvironmentFile=/etc/shop/sync.env`, reload, run the job, and show its `orders` line from the journal.', starter: ``, setup: S5_SYNC,
            hideGoal: true, verify: `systemctl show shop-sync -p Environment; stat -c "%U %a" /etc/shop/sync.env; sudo systemctl start shop-sync; journalctl -u shop-sync -g "^orders" -o cat | tail -1; grep -c "demo-7f3k9q" ${S5_U}`,
            nudge: 'Make the file with `umask 077` and `install -m 600`. `sed -i` can swap the one line in the unit. Then `daemon-reload`.',
            hint: `\`umask 077\`, \`echo "SHOP_KEY=demo-7f3k9q" > sync.env\`, \`sudo install -m 600 sync.env /etc/shop/sync.env\`, \`rm sync.env\`, \`sudo sed -i 's#^Environment=.*#EnvironmentFile=/etc/shop/sync.env#' ${S5_U}\`, then \`daemon-reload\`, \`start shop-sync\` and \`journalctl -u shop-sync -g "^orders" -o cat\`.`,
            sol: S5_E1 },
          { t: 'code', q: 'List the files in /etc/shop that other users can read, then make each of them readable by root alone, and list again.', starter: ``,
            setup: S5_SYNC + `\necho "SHOP_KEY=demo-7f3k9q" > /etc/shop/sync.env\necho "DB_PASSWORD=bL7q2x" > /etc/shop/db.env\nchmod 600 /etc/shop/db.env`,
            hideGoal: true, verify: 'sudo find /etc/shop -type f -perm -o+r; stat -c "%a %n" /etc/shop/sync.env /etc/shop/db.env',
            must: [[/-perm\s+-o\+r|-perm\s+-004/, 'Find them with `find -perm -o+r`.']],
            nudge: '`find` with `-perm -o+r` finds files everyone can read. It can act on each with `-exec`.',
            hint: '`sudo find /etc/shop -type f -perm -o+r`, then `sudo chmod 600 /etc/shop/sync.env`, then the `find` again.',
            sol: `sudo find /etc/shop -type f -perm -o+r\nsudo chmod 600 /etc/shop/sync.env\nsudo find /etc/shop -type f -perm -o+r` },
          { t: 'fix', q: 'Someone left a debugging line in shop-sync that writes the key into the journal. Take it out, and run the job again.', setup: S5_SYNC + `\nsed -i 's/^echo "orders/echo "using key $SHOP_KEY"\\necho "orders/' /usr/local/bin/shop-sync`,
            starter: `sudo sed -i '/using key/d' /usr/local/bin/shop-cync\nsudo systemctl start shop-sync`,
            verify: 'sudo systemctl start shop-sync; journalctl -u shop-sync -o cat | tail -4 | grep -c demo; cat /usr/local/bin/shop-sync',
            nudge: 'Read the starter closely: one name is spelt wrong.',
            hint: 'The script is `/usr/local/bin/shop-sync`, with an s.',
            sol: `sudo sed -i '/using key/d' /usr/local/bin/shop-sync\nsudo systemctl start shop-sync` }
        ]
      },
      {
        id: 'sc19l2', title: 'A key that leaked', blurb: 'Replace it, in an order that never locks you out',
        steps: [
          { t: 'learn', h: 'Assume it has been used',
            md: 'shop-sync’s key turned up in a public place. The shop’s API lists its keys, with when each was last used and from where. key_1 was used at 03:12 from 203.0.113.66, which isn’t this house: someone else has it.',
            setup: S5_MOVED, code: `curl -s -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/keys | jq .` },
          { t: 'learn', h: 'A new key first',
            md: 'A POST to /keys makes a new key, and the answer holds it once, never again. `sudo cut` reads the old key out of the root-only file into a variable, without printing it, and `jq -r .token` keeps just the new one. It goes straight into the environment file, and the service runs with it before anything else changes.',
            setup: S5_MOVED, code: S5_E2.split('\n').slice(8).join('\n') },
          { t: 'order', q: 'A key has leaked. Put the steps in the order that never leaves the service without a working key.',
            lines: ['Make a new key with the old one', 'Put the new key where the service reads it', 'Run the service, and check it works', 'Revoke the old key, using the new one', 'Check the old key is refused'],
            why: 'Revoke first and the service fails until the new key is in place, and you may have nothing left to make a new key with. Last of all, prove the old key really is dead.', norun: true },
          { t: 'learn', h: 'Then revoke the old one',
            md: 'A DELETE to /keys/key_1, sent with the new key, revokes the old. Now the leaked key is refused with 401, and the service carries on with the new one.',
            setup: S5_MOVED, code: S5_E3.split('\n').slice(8).join('\n').replace(/\necho .* >> rotation.log$/, '') },
          { t: 'choice', q: 'A key was pushed to a public repository by mistake, and the commit was removed an hour later. Is rotating it still needed?',
            opts: ['Yes: copies are made within minutes, and an hour is plenty', 'No: once the commit is gone, nobody can see the key', 'Only if the repository has more than a few followers', 'Only if the key was used again after the commit was removed'], a: 0,
            why: 'Public repositories are scanned for keys automatically, often within minutes. Deleting the commit doesn’t remove the copies; replacing the key makes them worthless.' },
          { t: 'learn', h: 'What did they do with it?',
            md: 'Revoking stops new harm. Then find what was done: the API provider’s logs, from that address and around that time, and whatever it could reach, such as orders made or data read. If customers’ personal data was read, that is a breach to report, which the last unit covers.' },
          { t: 'choice', q: 'Which address in the key list shows the leak was used?',
            opts: ['203.0.113.66, at 03:12, which isn’t this house’s address', '203.0.113.77, at 09:58, which is the house’s own', '192.168.1.42, because that is where the service runs', 'None: a list of keys can’t show who used them'], a: 0,
            why: 'This house reaches the internet from 203.0.113.77. A use from anywhere else, at three in the morning, is someone with a copy of the key.' },
          { t: 'code', q: 'The service’s key, demo-7f3k9q, has leaked. Make a new key with a POST to the API’s /keys, keeping its token with `jq -r .token` in a variable called new, and print the HTTP status code that /orders gives with the new key.', starter: ``, setup: S5_SYNC + `\nsim keyleak`,
            must: [[/-X\s+POST/, 'Make the new key with `curl -X POST`.'], [/jq\s+-r\s+\.token/, 'Keep the token with `jq -r .token`.']],
            nudge: 'The new key comes back in the answer’s `token` field. Then ask /orders for its status code with `-w \'%{http_code}\'`.',
            hint: `\`new=$(curl -s -X POST -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/keys | jq -r .token)\`, then \`curl -s -o /dev/null -w '%{http_code}\\n' -H "Authorization: Bearer $new" ${S5_API}/orders\`.`,
            sol: `new=$(curl -s -X POST -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/keys | jq -r .token)\ncurl -s -o /dev/null -w '%{http_code}\\n' -H "Authorization: Bearer $new" ${S5_API}/orders` },
          { t: 'code', q: 'Make a new key, then use it to revoke key_1, and show that the old key, demo-7f3k9q, is now refused: print the status code /orders gives it.', starter: ``, setup: S5_SYNC + `\nsim keyleak`,
            must: [[/-X\s+DELETE/, 'Revoke the old key with `curl -X DELETE`.']],
            nudge: 'Revoke with the new key: a key can’t revoke itself.',
            hint: `Make \`new\` as before, then \`curl -s -X DELETE -H "Authorization: Bearer $new" ${S5_API}/keys/key_1\` and the status code check with the old key.`,
            sol: `new=$(curl -s -X POST -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/keys | jq -r .token)\ncurl -s -X DELETE -H "Authorization: Bearer $new" ${S5_API}/keys/key_1\ncurl -s -o /dev/null -w '%{http_code}\\n' -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/orders` }
        ]
      },
      {
        id: 'sc19l3', title: 'Build: a key, replaced', blurb: 'Three stages: out of the unit, a new key in use, the old one dead', build: true,
        steps: [
          { t: 'learn', h: 'From leak to done',
            md: 'shop-sync’s key has leaked, and it’s still in the unit file for anyone on the machine to read. This build puts it right from end to end: the key moves to a file for root alone, a new key takes over without the service missing a run, and the old one is revoked and proved dead, with a note of what was done.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S5_SYNC + `\nsim keyleak`, code: `systemctl cat shop-sync` },
          { t: 'code', q: 'Stage 1. Move the key into /etc/shop/sync.env, root’s alone with permissions 600, made under `umask 077`. Switch the unit to `EnvironmentFile=`, reload, run the job, and show its orders line.', starter: ``, setup: S5_SYNC + `\nsim keyleak`,
            hideGoal: true, verify: `systemctl show shop-sync -p Environment; stat -c "%U %a" /etc/shop/sync.env; sudo systemctl start shop-sync; journalctl -u shop-sync -g "^orders" -o cat | tail -1`,
            must: [[/umask\s+0?077/, 'Make the file under `umask 077`.']],
            nudge: 'This is the task from the first lesson of this unit.',
            hint: `\`umask 077\`, write sync.env, \`sudo install -m 600 sync.env /etc/shop/sync.env\`, \`rm sync.env\`, the \`sed -i\` on the unit, \`daemon-reload\`, \`start shop-sync\` and \`journalctl -u shop-sync -g "^orders" -o cat\`.`,
            sol: S5_E1 },
          { t: 'code', carry: true, q: 'Stage 2. Read the old key out of the file into a variable called old, without printing it. Make a new key with it, into a variable called new, put `SHOP_KEY=` and the new key in the environment file the same careful way, run the job again, and show its last orders line.',
            starter: S5_E1 + `\n`, setup: S5_SYNC + `\nsim keyleak`, hideGoal: true,
            verify: `sudo systemctl start shop-sync; journalctl -u shop-sync -g "^orders" -o cat | tail -1; sudo grep -c "demo-7f3k9q" /etc/shop/sync.env; stat -c "%U %a" /etc/shop/sync.env`,
            must: [[/-X\s+POST/, 'Make the new key with `curl -X POST`.']],
            nudge: '`sudo cut -d= -f2` gives what comes after the =. The new key goes in with `install -m 600`, as before.',
            hint: `\`old=$(sudo cut -d= -f2 /etc/shop/sync.env)\`, \`new=$(curl -s -X POST -H "Authorization: Bearer $old" ${S5_API}/keys | jq -r .token)\`, then \`echo "SHOP_KEY=$new" > sync.env\`, \`sudo install -m 600 sync.env /etc/shop/sync.env\`, \`rm sync.env\`, start the job and show the line.`,
            sol: S5_E2 },
          { t: 'code', carry: true, q: 'Stage 3. Revoke key_1 with the new key, show that the old key is refused by printing the status code /orders gives it, and add a line to rotation.log in your home folder: the time from `date -u +%FT%TZ`, then `key_1 revoked, key_2 in use`.',
            starter: S5_E2 + `\n`, setup: S5_SYNC + `\nsim keyleak`, hideGoal: true,
            verify: `cat rotation.log; curl -s -o /dev/null -w '%{http_code} ' -H "Authorization: Bearer demo-7f3k9q" ${S5_API}/orders; sudo systemctl start shop-sync; journalctl -u shop-sync -g "^orders" -o cat | tail -1`,
            must: [[/-X\s+DELETE/, 'Revoke the old key with `curl -X DELETE`.'], [/date\s+-u/, 'Write the time in UTC, with `date -u`.']],
            nudge: 'A DELETE to /keys/key_1, sent with `$new`. Then the status code check with `$old`, and `>>` to add the note.',
            hint: `\`curl -s -X DELETE -H "Authorization: Bearer $new" ${S5_API}/keys/key_1\`, \`curl -s -o /dev/null -w '%{http_code}\\n' -H "Authorization: Bearer $old" ${S5_API}/orders\`, and \`echo "$(date -u +%FT%TZ) key_1 revoked, key_2 in use" >> rotation.log\`.`,
            sol: S5_E3,
            why: 'The key is out of sight, the service never missed a run, the leaked key is dead and proved so, and there’s a timed note of it for the report. That order, new before old, is the same for any password, token or certificate.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'sc20', title: 'An incident, practised',
    lessons: [
      {
        id: 'sc20l1', title: 'A runbook, and evidence', blurb: 'Decide the steps before you need them, and keep what you find',
        steps: [
          { t: 'learn', h: 'Decide before it happens',
            md: 'In the middle of an incident, nobody thinks clearly. A runbook is the plan written beforehand: who to call, what to do first, and what not to do. The usual order is contain, keep the evidence, investigate, remove and recover, then report and learn.\n\nThis machine had a visitor at 03:12 last night. The steps that follow are the ones a runbook would list.',
            setup: S5_INC, code: `last -n 3\ngrep 203.0.113.66 /var/log/auth.log` },
          { t: 'order', q: 'Put a runbook’s steps in order.',
            lines: ['Contain: cut off the intruder’s access', 'Keep the evidence, before anything changes it', 'Investigate: what happened, and when', 'Remove what was left, and recover', 'Report, and learn from it'],
            why: 'Containment first limits the harm. Evidence comes before investigation and clean-up, because both change the machine. Reporting has deadlines, so it isn’t left to the very end in practice: it starts as soon as you know what kind of incident it is.', norun: true },
          { t: 'learn', h: 'Evidence first',
            md: 'Work on copies, never the originals. `cp -p` keeps each file’s time, which may matter later. `sha256sum` records a fingerprint of each copy, and `chmod 444` makes them read-only, so nobody changes them by accident.',
            setup: S5_INC, code: S5_EV },
          { t: 'learn', h: 'Times in UTC, written down',
            md: 'Keep notes as you go: what you did, and when. `date -u` gives the time in UTC, which doesn’t jump for summer time and means the same in every country. `+%FT%TZ` writes it in the standard form, such as 2026-12-06T10:30:00Z.',
            setup: S5_INC, code: `echo "$(date -u +%FT%TZ) copied the logs to ~/evidence" >> incident.txt\ncat incident.txt` },
          { t: 'choice', q: 'Why record a hash of each piece of evidence as soon as it’s copied?',
            opts: ['So you can show later that it hasn’t changed since', 'So the files take less space on the disk', 'So nobody else is able to read what’s in them', 'So the files can be found again by searching'], a: 0,
            why: 'A hash is a fingerprint, not a lock. Checking it later with `sha256sum -c` proves the copy is exactly what you took, which matters if anyone asks.' },
          { t: 'learn', h: 'Proving nothing changed',
            md: '`sha256sum -c` checks every file against the list made earlier. OK for each means the evidence is exactly as taken.',
            setup: S5_INC + `\n${S5_EV.replace('ls -l', 'cd')}`, code: `cd ~/evidence\nsha256sum -c SHA256SUMS` },
          { t: 'choice', q: 'The intruder’s address is 203.0.113.66. A colleague suggests logging in to that machine to see who they are. What do you say?',
            opts: ['No: accessing it without permission is an offence under the Computer Misuse Act', 'Yes: they attacked first, so the law allows you to look back', 'Yes, as long as nothing is changed on their machine', 'No, but only because it would warn them that they’ve been seen'], a: 0,
            why: 'Section 1 of the Computer Misuse Act 1990 makes unauthorised access an offence, whoever the computer belongs to. Hacking back is a crime; reporting is the route, as the next lesson covers.' },
          { t: 'blank', q: 'Write the time in UTC, in the standard form', code: `date -u +%FT%___Z`, gaps: ['T'],
            opts: ['T', 'R', 'H', 'Z'],
            why: '`%F` is the date, a literal T, `%T` the time, and a literal Z for UTC: 2026-12-06T10:30:00Z.' },
          { t: 'code', q: 'Keep the evidence: make a folder called evidence in your home folder, copy /var/log/auth.log, /var/log/nginx/access.log and /var/log/app.log into it keeping their times, record their hashes in evidence/SHA256SUMS, and make all four files read-only, with permissions 444.', starter: ``, setup: S5_INC,
            must: [[/cp\s+(-\w*\s+)*-\w*[pa]/, 'Keep the files’ times with `cp -p`.']],
            nudge: 'Do the hashing from inside the folder, so the list holds plain names and can be checked from there later.',
            hint: '`mkdir ~/evidence`, `cp -p /var/log/auth.log /var/log/nginx/access.log /var/log/app.log ~/evidence/`, `cd ~/evidence`, `sha256sum auth.log access.log app.log > SHA256SUMS`, `chmod 444 auth.log access.log app.log SHA256SUMS`.',
            sol: S5_EV },
          { t: 'code', q: 'Start your notes: add a line to incident.txt in your home folder with the time from `date -u +%FT%TZ`, a space, and `evidence copied and hashed`, then show the file.', starter: ``, setup: S5_INC,
            must: [[/date\s+-u/, 'Write the time in UTC, with `date -u`.']],
            nudge: '`$( )` puts the date inside the text, and `>>` adds the line.',
            hint: '`echo "$(date -u +%FT%TZ) evidence copied and hashed" >> incident.txt`, then `cat incident.txt`.',
            sol: `echo "$(date -u +%FT%TZ) evidence copied and hashed" >> incident.txt\ncat incident.txt` }
        ]
      },
      {
        id: 'sc20l2', title: 'A timeline, and who to tell', blurb: 'Three logs in one order, and the people who need to know',
        steps: [
          { t: 'learn', h: 'Three logs, three ways of writing time',
            md: 'Each program writes time its own way. auth.log uses the old syslog style, with no year; nginx writes [06/Dec/2026:03:14:02 +0000]; the app writes 2026-12-06 03:15:29. Newer Ubuntu releases write auth.log with full ISO dates too, but many servers still use this style.\n\nTo see one story, every line needs the same kind of time at the front.',
            setup: S5_INC, code: `grep 203.0.113.66 /var/log/auth.log\ngrep 203.0.113.66 /var/log/nginx/access.log\ngrep export /var/log/app.log` },
          { t: 'learn', h: 'One way of writing time',
            md: '`sed -E` rewrites each start into 2026-12-06 and the time. For nginx, groups keep the address and the time, and a word saying where the line came from goes in after it. Lines that start the same way then sort into time order.',
            setup: S5_INC, code: `grep 203.0.113.66 /var/log/nginx/access.log | sed -E 's#^([0-9.]+) - - \\[06/Dec/2026:([0-9:]+) \\+0000\\] #2026-12-06 \\2 nginx: \\1 #'` },
          { t: 'learn', h: 'One story',
            md: 'With every line written the same way, `sort` puts the night in order: a login as root, the admin pages, an export of customer records, a new account. That’s the timeline, and it answers the questions a report has to: what, when, and how far it got.',
            setup: S5_INC + `\n${S5_EV}\ncd`, code: S5_TL },
          { t: 'choice', q: 'Why put every time in UTC before merging logs from different machines?',
            opts: ['Clocks and time zones differ, and summer time moves them by an hour', 'Logs written in UTC are smaller, and sort more quickly', 'The Computer Misuse Act requires evidence to be in UTC', 'Only times in UTC can be read by the sort command'], a: 0,
            why: 'A machine set to British Summer Time and one in UTC disagree by an hour for more than half the year. Without one clock, events seem to happen in the wrong order.' },
          { t: 'learn', h: 'Who to tell',
            md: 'If personal data was taken, as the export suggests, the Information Commissioner’s Office must hear within 72 hours of your finding out, unless it’s unlikely to put anyone at risk, under UK GDPR. If the risk to people is high, they must be told too.\n\nA crime is reported, in England, Wales and Northern Ireland, to Report Fraud, which replaced Action Fraud in December 2025; in Scotland, to Police Scotland on 101. Organisations can also tell the NCSC.' },
          { t: 'choice', q: 'The timeline shows 1,204 customers’ records were exported by an intruder. When must the ICO be told, at the latest?',
            opts: ['Within 72 hours of finding out about it', 'Within 72 hours of the export itself', 'Within 30 days, along with a full report', 'Only once the investigation is complete'], a: 0,
            why: 'The clock starts when you become aware of the breach. Report what you know within 72 hours; more detail can follow as the investigation goes on.' },
          { t: 'code', q: 'From the evidence copy of auth.log, take the lines mentioning 203.0.113.66 or useradd, and rewrite the start of each, `Dec  6 `, as `2026-12-06 `.', starter: ``, setup: S5_INC + `\n${S5_EV}\ncd`,
            must: [[/sed\s/, 'Rewrite the start of each line with `sed -E`.']],
            nudge: '`grep -E` with `|` for the two words, then `sed -E` on the start of the line. Note the two spaces before the 6.',
            hint: '`grep -E "203.0.113.66|useradd" ~/evidence/auth.log | sed -E \'s/^Dec  6 /2026-12-06 /\'`',
            sol: `grep -E "203.0.113.66|useradd" ~/evidence/auth.log | sed -E 's/^Dec  6 /2026-12-06 /'` },
          { t: 'code', q: 'From the evidence copy of the app’s log, take the lines mentioning export, and put `app:` after each line’s date and time, so that `2026-12-06 03:15:29 WARN …` becomes `2026-12-06 03:15:29 app: WARN …`.', starter: ``, setup: S5_INC + `\n${S5_EV}\ncd`,
            must: [[/sed\s/, 'Rewrite each line with `sed -E`.']],
            nudge: 'Two groups for the date and the time, then put them back with `app:` after.',
            hint: '`grep export ~/evidence/app.log | sed -E \'s/^([0-9-]+ [0-9:]+) /\\1 app: /\'`',
            sol: `grep export ~/evidence/app.log | sed -E 's/^([0-9-]+ [0-9:]+) /\\1 app: /'` },
          { t: 'code', q: 'Build the timeline: the lines from the three evidence copies, each rewritten as in this lesson, into timeline.txt in your home folder, sorted into time order. Show it.', starter: ``, setup: S5_INC + `\n${S5_EV}\ncd`,
            hideGoal: true, verify: 'cat ~/timeline.txt',
            must: [[/\bsort\b/, 'Put the lines in time order with `sort`.']],
            nudge: 'Three commands writing to the same file, the first with `>` and the others with `>>`, then `sort` into a new file and move it into place.',
            hint: 'The three rewrites from this lesson, into ~/timeline.txt, then `sort timeline.txt > sorted.txt`, `mv sorted.txt timeline.txt` and `cat timeline.txt`.',
            sol: S5_TL }
        ]
      },
      {
        id: 'sc20l3', title: 'Build: the night of 6 December', blurb: 'Three stages: evidence, a timeline, and a report', build: true,
        steps: [
          { t: 'learn', h: 'From logs to a report',
            md: 'This build turns last night’s logs into what an incident leaves behind when it’s handled well: evidence with fingerprints, a timeline in one clock, and a short report with the first and last times, the number of events, and who was told. Everything is done on copies, and nothing is done to the intruder’s machine.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: S5_INC, code: `last -n 2\ntail -2 /var/log/nginx/access.log` },
          { t: 'code', q: 'Stage 1. Keep the evidence: copy auth.log, nginx’s access.log and app.log into ~/evidence keeping their times, record their hashes in SHA256SUMS from inside the folder, make all four read-only with 444, and list the folder with `ls -l`.', starter: ``, setup: S5_INC,
            hideGoal: true, verify: 'ls -l ~/evidence; cat ~/evidence/SHA256SUMS',
            must: [[/cp\s+(-\w*\s+)*-\w*[pa]/, 'Keep the files’ times with `cp -p`.']],
            nudge: 'This is the task from the first lesson of this unit, ending with `ls -l`.',
            hint: '`mkdir ~/evidence`, `cp -p` the three logs into it, `cd ~/evidence`, `sha256sum auth.log access.log app.log > SHA256SUMS`, `chmod 444` all four, `ls -l`.',
            sol: S5_EV },
          { t: 'code', carry: true, q: 'Stage 2. Go back to your home folder, and build timeline.txt there from the three copies, as in the last lesson, sorted into time order. Show it.',
            starter: S5_EV + `\n`, setup: S5_INC, hideGoal: true, verify: 'cat ~/timeline.txt; ls -l ~/evidence | head -2',
            must: [[/\bsort\b/, 'Put the lines in time order with `sort`.']],
            nudge: 'Read from the copies in ~/evidence, never from /var/log.',
            hint: '`cd`, then the three rewrites into ~/timeline.txt, `sort timeline.txt > sorted.txt`, `mv sorted.txt timeline.txt` and `cat timeline.txt`.',
            sol: S5_EV + `\ncd\n` + S5_TL },
          { t: 'code', carry: true, q: 'Stage 3. Write report.txt in your home folder with four lines: `First seen: ` and the first event’s date and time, `Last seen: ` and the last one’s, `Events: ` and how many lines the timeline has, and `Reported to: ICO, Report Fraud`. Then check the evidence against its hashes with `sha256sum -c`, and show the report.',
            starter: S5_EV + `\ncd\n` + S5_TL + `\n`, setup: S5_INC, hideGoal: true, verify: 'cat ~/report.txt; cd ~/evidence; sha256sum -c SHA256SUMS',
            must: [[/sha256sum\s+-c/, 'Check the evidence with `sha256sum -c`.']],
            nudge: 'A here-document without quotes around EOF runs the `$( )` inside it. The date and time are the first 19 characters of a line.',
            hint: '`cat > report.txt << EOF`, then `First seen: $(head -1 timeline.txt | cut -c1-19)`, `Last seen: $(tail -1 timeline.txt | cut -c1-19)`, `Events: $(wc -l < timeline.txt)` and `Reported to: ICO, Report Fraud`, then `EOF`. After it: `cd ~/evidence`, `sha256sum -c SHA256SUMS`, `cd` and `cat report.txt`.',
            sol: S5_R3,
            why: 'Evidence that can be shown to be untouched, one clock for the whole night, and a report that says what happened, when, and who was told, all without going near the intruder’s machine. That completes Level 5, and the Ethical hacking course.' }
        ]
      }
    ]
  }
);
