/* Networking, Level 5, Expert (units nw17 to nw20): one front door for the household's apps (nginx as a reverse proxy, then
   certificates and their chains, read with openssl), faults that hide (packets too big for the path, and answers a resolver keeps
   too long), the network's own services (DNS and DHCP with dnsmasq, and the clock), and IPv6 further: where an address comes from,
   privacy addresses, and testing both roads to a site. The practice machine gained nginx servers, locations, proxy_pass, return
   and TLS, small apps that say what they were sent, openssl s_client and x509, update-ca-certificates, ping -M do -s and -6, ip
   link mtu, ip -6 route and neigh, sysctl for privacy addresses, resolvectl and its cache, dnsmasq, timedatectl, and curl -4 and -6. */
var N5_APPS = `apt install -y nginx\nsim app notes 3000 Notes\nsim app photos 4000 Photos`;
var N5_KEY = `ssh-keygen -q\nssh-copy-id sam@nas.home`;
var N5_ON = `sudo cp notes /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/notes /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx`;
var N5_SITE1 = `cat > notes << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
EOF
` + N5_ON;
var N5_SITE2 = `cat > notes << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF
` + N5_ON;
var N5_LIVE = N5_APPS + `\ncat > /etc/nginx/sites-available/notes << 'EOF'\nserver {\n    listen 80;\n    server_name _;\n\n    location / {\n        proxy_pass http://127.0.0.1:3000;\n    }\n}\nEOF\nln -s /etc/nginx/sites-available/notes /etc/nginx/sites-enabled/\nrm /etc/nginx/sites-enabled/default\nsystemctl reload nginx`;
var N5_PHOTOS = (slash) => `cat > notes << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
    }
    location /photos/ {
        proxy_pass http://127.0.0.1:4000${slash};
    }
}
EOF
sudo cp notes /etc/nginx/sites-available/notes
sudo nginx -t
sudo systemctl reload nginx
curl -s localhost/photos/2026/beach.jpg`;
var N5_OSSL = `openssl s_client -connect`;

/* nw17l3: notes.home, behind one front door */
var N5_HOME = N5_APPS + `\nsim certs notes.home\necho "127.0.0.1 notes.home" >> /etc/hosts`;
var N5_B1 = `cat > notes << 'EOF'
server {
    listen 80;
    server_name notes.home;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header X-Real-IP $remote_addr;
    }
    location /photos/ {
        proxy_pass http://127.0.0.1:4000/;
    }
}
EOF
` + N5_ON + `
curl -s http://notes.home/photos/a.jpg`;
var N5_B2 = `cat > notes << 'EOF'
server {
    listen 80;
    server_name notes.home;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    server_name notes.home;
    ssl_certificate /etc/ssl/home/notes.home.crt;
    ssl_certificate_key /etc/ssl/home/notes.home.key;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header X-Real-IP $remote_addr;
    }
    location /photos/ {
        proxy_pass http://127.0.0.1:4000/;
    }
}
EOF
` + N5_ON + `
d=/usr/local/share/ca-certificates
sudo cp /etc/ssl/home/home-ca.crt $d/
sudo update-ca-certificates
curl -s https://notes.home/photos/a.jpg`;
var N5_B3 = N5_B2 + `
${N5_OSSL} notes.home:443 < /dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -enddate -checkend 2592000`;

/* nw18: faults that hide */
var N5_MTU = `sim mtu shop.example 1420\nsim mtu news.example 1400 silent`;
var N5_MTUB = `sim mtu slow.example 1420\nsim mtu news.example 1400 silent`;
var N5_CACHE = `sim resolved
resolvectl query shop.example > /dev/null
resolvectl query newsite.example > /dev/null 2>&1
sim move shop.example 203.0.113.50
sim expire shop.example
sim addhost newsite.example 203.0.113.80`;
var N5_C1 = `cat > netcheck.sh << 'EOF'
#!/bin/bash
for h in loop.example slow.example news.example; do
  out=$(ping -c 1 -M do -s 1472 "$h" 2>&1)
  if [ $? -eq 0 ]; then
    echo "$h: full size ok"
  elif echo "$out" | grep -q "Frag needed"; then
    echo "$h: too big, and a router says so"
  else
    echo "$h: too big, and nothing says so"
  fi
done
EOF
chmod +x netcheck.sh
./netcheck.sh`;
var N5_C2 = N5_C1.replace(`    echo "$h: too big, and nothing says so"
  fi
done`, `    echo "$h: too big, and nothing says so"
  fi
  if [ "$out" != "\${out#*0 received}" ]; then
    for s in 1452 1432 1412 1392 1372 1352; do
      if ping -c 1 -M do -s $s "$h" > /dev/null 2>&1; then
        echo "  largest that gets through: $((s + 28))"
        break
      fi
    done
  fi
done`);
var N5_C3 = N5_C2.replace(`done
EOF`, `done
mine=$(dig +short shop.example)
real=$(dig @ns1.dnshost.example +short shop.example)
if [ "$mine" = "$real" ]; then
  echo "shop.example: up to date"
else
  echo "shop.example: $mine here, $real at its name server"
fi
EOF`);

/* nw19: the house's own DNS, DHCP and clock */
var N5_DM = `sim dnsmasq`;
var N5_DMT = `sudo dnsmasq --test --conf-dir=/etc/dnsmasq.d`;
var N5_H1 = `cat > home.conf << 'EOF'
domain=home
expand-hosts
address=/files.home/192.168.1.30
address=/scan.home/192.168.1.20
EOF
sudo cp home.conf /etc/dnsmasq.d/
${N5_DMT}
sudo systemctl restart dnsmasq
dig @192.168.1.42 +short files.home
dig @192.168.1.42 +short scan.home`;
var N5_H2 = N5_H1.replace(`address=/scan.home/192.168.1.20
EOF`, `address=/scan.home/192.168.1.20
dhcp-range=192.168.1.100,192.168.1.199,12h
dhcp-host=00:11:32:aa:07:30,nas,192.168.1.30
dhcp-host=00:1b:a9:4c:10:20,printer,192.168.1.20
EOF`) + `\ncat /var/lib/misc/dnsmasq.leases`;
var N5_H3 = N5_H2.replace(`dhcp-host=00:1b:a9:4c:10:20,printer,192.168.1.20
EOF`, `dhcp-host=00:1b:a9:4c:10:20,printer,192.168.1.20
dhcp-option=option:router,192.168.1.1
dhcp-option=option:dns-server,192.168.1.42
no-resolv
server=1.1.1.1
EOF`) + `\ndig @192.168.1.42 +short loop.example\njournalctl -u dnsmasq -g nameserver -o cat`;

/* nw20: IPv6 */
var N5_V1 = `cat > v6check.sh << 'EOF'
#!/bin/bash
addr=$(ip -6 addr | grep "scope global" | grep -v temporary | head -1 | awk '{print $2}')
gw=$(ip -6 route | awk '/^default/ {print $3}')
echo "address: \${addr:-none}"
echo "router: \${gw:-none}"
EOF
chmod +x v6check.sh
./v6check.sh`;
var N5_V2 = N5_V1.replace(`echo "router: \${gw:-none}"
EOF`, `echo "router: \${gw:-none}"
for s in loop.example shop.example news.example; do
  if [ -z "$(dig +short AAAA $s)" ]; then
    echo "$s: no IPv6 address"
  elif ping -6 -c 1 $s > /dev/null 2>&1; then
    echo "$s: reachable over IPv6"
  else
    echo "$s: not reachable over IPv6"
  fi
done
EOF`);
var N5_V3 = `cat > v6check.sh << 'EOF'
#!/bin/bash
addr=$(ip -6 addr | grep "scope global" | grep -v temporary | head -1 | awk '{print $2}')
gw=$(ip -6 route | awk '/^default/ {print $3}')
echo "address: \${addr:-none}"
echo "router: \${gw:-none}"
ok=0
for s in loop.example shop.example news.example; do
  if [ -z "$(dig +short AAAA $s)" ]; then
    echo "$s: no IPv6 address"
  elif ping -6 -c 1 $s > /dev/null 2>&1; then
    echo "$s: reachable over IPv6"
    ok=$((ok + 1))
  else
    echo "$s: not reachable over IPv6"
  fi
done
echo "IPv6: $ok of 3 sites"
if [ -z "$addr" ] || [ -z "$gw" ]; then
  exit 1
fi
EOF
chmod +x v6check.sh
./v6check.sh`;

COURSE_NET.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'nw17', title: 'One front door',
    lessons: [
      {
        id: 'nw17l1', title: 'A reverse proxy', blurb: 'nginx in front, the apps behind it',
        steps: [
          { t: 'learn', h: 'Apps that only listen here',
            md: 'Two small apps run on this machine: notes on port 3000 and photos on port 4000. Both listen on 127.0.0.1, so nothing else on the network can reach them.\n\nThe plan is a front door: nginx on port 80 takes every request and passes it to the right app. That’s a reverse proxy, and it gives one place for certificates, logs and rules. These apps answer with the path and the headers they were sent, which makes it easy to see what nginx passes on.',
            setup: N5_APPS, code: `ss -tln\ncurl -s localhost:3000/hello` },
          { t: 'learn', h: 'proxy_pass',
            md: 'A site file in /etc/nginx/sites-available says what to do, and a link in sites-enabled switches it on. Here `location /` matches every path, and `proxy_pass` sends each request on to the notes app.\n\nThe default site is switched off by removing its link. `nginx -t` checks the settings before `reload` puts them in force.',
            setup: N5_APPS, code: N5_SITE1 + `\ncurl -s localhost/hello` },
          { t: 'choice', q: 'Why keep the apps on 127.0.0.1, with nginx in front, rather than letting each listen on the network?',
            opts: ['Only nginx can reach them, so every request passes its rules', 'Apps that listen on 127.0.0.1 run faster than the others do', 'nginx can only pass requests on to apps on the same machine', 'Ports below 1024 can only be used by one program at a time'], a: 0,
            why: 'With one door, certificates, logging and limits are set up once, in nginx, and a mistake in an app can’t be reached directly from outside.' },
          { t: 'learn', h: 'Who’s calling?',
            md: 'To the app, every request now comes from nginx. `proxy_set_header` adds headers on the way: `Host $host` passes on the name the caller asked for, and `X-Real-IP $remote_addr` the caller’s own address.\n\nFrom the NAS, the app now sees 192.168.1.30, where without the header it would only ever see nginx.',
            setup: N5_APPS + '\n' + N5_KEY, code: N5_SITE2 + `\nssh sam@nas.home curl -s http://192.168.1.42/` },
          { t: 'learn', h: 'When the app is down',
            md: 'If nginx can’t reach the app, it answers `502 Bad Gateway`: nginx itself is fine, but what’s behind it didn’t answer. Its error log names the address it tried, which is the first thing to check.',
            setup: N5_LIVE, oops: true, code: `sudo systemctl stop notes\ncurl -sI localhost/\nsudo tail -1 /var/log/nginx/error.log` },
          { t: 'choice', q: 'A site behind nginx answers `502 Bad Gateway`. Where do you look first?',
            opts: ['At the app behind nginx: is it running, on the port nginx expects?', 'At nginx’s certificate, which has probably run out', 'At the DNS records for the site’s name', 'At the caller’s browser, which is out of date'], a: 0,
            why: 'A 502 comes from nginx, so the name and the connection to nginx worked. Something behind it didn’t answer: the app has stopped, or proxy_pass names the wrong port.' },
          { t: 'learn', h: 'Two apps, one door',
            md: 'Another `location` sends `/photos/` to the photos app. The slash at the end of its `proxy_pass` matters: with a path after the address, nginx swaps the part of the path that matched for it, so `/photos/2026/beach.jpg` reaches the app as `/2026/beach.jpg`. Without it, the app is sent the whole path.',
            setup: N5_LIVE, code: N5_PHOTOS('/') },
          { t: 'blank', q: 'Pass /photos/... on to the photos app without the /photos part', code: `location /photos/ {\n    proxy_pass http://127.0.0.1:4000___;\n}`, gaps: ['/'],
            opts: ['/', '/photos/', '/*', '$uri'],
            why: 'A path after the address replaces the part the location matched. `/photos/` would put it straight back.' },
          { t: 'code', q: 'Put the notes app behind nginx: a site file called notes, in sites-available, that passes every path to 127.0.0.1:3000 with the headers `Host $host` and `X-Real-IP $remote_addr`. Switch it on in place of the default site, check it, reload, and fetch localhost/ with `curl -s`.', starter: ``, setup: N5_APPS,
            hideGoal: true, verify: 'curl -s localhost/abc; ls /etc/nginx/sites-enabled',
            must: [[/nginx\s+-t/, 'Check the settings with `sudo nginx -t` before the reload.']],
            nudge: 'Write the file in your home folder first, then copy it into sites-available, link it into sites-enabled, and remove the default site’s link.',
            hint: 'A `server` block with `listen 80;`, and `location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }`. Then `sudo cp notes /etc/nginx/sites-available/`, `sudo ln -s /etc/nginx/sites-available/notes /etc/nginx/sites-enabled/`, `sudo rm /etc/nginx/sites-enabled/default`, `sudo nginx -t`, `sudo systemctl reload nginx`.',
            sol: N5_SITE2 + `\ncurl -s localhost/` },
          { t: 'code', q: 'The notes site is live. Add a location so that /photos/ goes to the photos app on port 4000, with the /photos part taken off, so that `/photos/2026/beach.jpg` arrives as `/2026/beach.jpg`. Check, reload, and fetch that address.', starter: ``, setup: N5_LIVE,
            hideGoal: true, verify: 'curl -s localhost/photos/2026/beach.jpg; curl -s localhost/x',
            nudge: 'A second `location` block, inside the same `server`. The slash at the end of its proxy_pass does the trimming.',
            hint: 'Add `location /photos/ { proxy_pass http://127.0.0.1:4000/; }` to the server block, copy the file over /etc/nginx/sites-available/notes, then `sudo nginx -t` and `sudo systemctl reload nginx`.',
            sol: N5_PHOTOS('/') },
          { t: 'fix', q: 'The photos app is being sent paths that still start /photos/, so it can’t find a single photo. Fix the site so that it gets the path without that part.', setup: N5_LIVE,
            starter: N5_PHOTOS(''), verify: 'curl -s localhost/photos/2026/beach.jpg',
            nudge: 'Compare the path the app reports with the one you asked for.',
            hint: 'End the photos `proxy_pass` with a slash: `http://127.0.0.1:4000/`.',
            sol: N5_PHOTOS('/') }
        ]
      },
      {
        id: 'nw17l2', title: 'Certificates and their chains', blurb: 'openssl s_client, x509, and the link that goes missing',
        steps: [
          { t: 'learn', h: 'What a server sends',
            md: '`openssl s_client` connects to a site the way a browser would, and shows what it sent. `< /dev/null` hangs up straight away, and `2>/dev/null` hides its progress.\n\nThe chain lists each certificate, with its subject (s) and the one that signed it (i). The site’s own is 0, signed by Let’s Encrypt’s R11, which is 1. R11 was signed by ISRG Root X1, which isn’t sent: it’s already trusted by this machine.',
            code: `${N5_OSSL} loop.example:443 < /dev/null 2>/dev/null | head -11` },
          { t: 'learn', h: 'Reading a certificate',
            md: 'The server’s own certificate is in that output too. `openssl x509` reads it: `-subject`, `-issuer` and `-dates`, and `-ext subjectAltName` for the names it covers. `-noout` leaves out the block of letters itself.',
            code: `${N5_OSSL} loop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates\n${N5_OSSL} loop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -ext subjectAltName` },
          { t: 'choice', q: 'A certificate’s subject is `CN = shop.example`, and its subjectAltName lists shop.example and www.shop.example. Which addresses will a browser accept it for?',
            opts: ['shop.example and www.shop.example, the names in the list', 'shop.example only, because that’s the name in its subject', 'Any name ending in shop.example, such as api.shop.example', 'Any name at all, once the browser trusts whoever signed it'], a: 0,
            why: 'Browsers go by the subjectAltName list alone, and a name has to be in it exactly, unless the list has a wildcard such as `*.shop.example`.' },
          { t: 'learn', h: 'A missing link',
            md: 'shop.example sends its own certificate and nothing else, so nobody can check who signed it: curl refuses, and `s_client` ends with `Verify return code: 21`.\n\nMany browsers fetch the missing certificate themselves, so the site seems fine on a laptop and fails in apps, scripts and some phones. The fix is on the server: send the full chain, the file usually called fullchain.pem.',
            setup: `sim chain shop.example broken`, oops: true, code: `curl -I https://shop.example\n${N5_OSSL} shop.example:443 < /dev/null 2>&1 | grep -E "^ [0-9] s:|Verify return"` },
          { t: 'choice', q: 'A site works in your browser, but curl says “unable to get local issuer certificate”. What’s the likeliest cause?',
            opts: ['The server isn’t sending the certificate that signed its own', 'curl is out of date, and doesn’t know about the new certificates', 'The site’s certificate has run out, and the browser is being lenient', 'curl doesn’t trust Let’s Encrypt, while the browser does'], a: 0,
            why: 'Browsers often fill a gap in the chain from their own store or by downloading it; curl and most apps don’t. The server should send the full chain.' },
          { t: 'learn', h: 'Before it runs out',
            md: '`-checkend` takes a number of seconds, and says whether the certificate will have run out by then, with an exit code to match: 0 if not, 1 if so. 2592000 seconds is 30 days, so a nightly check like this gives a month’s warning.',
            setup: `sim cert news.example soon`, oops: true, code: `${N5_OSSL} news.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -enddate -checkend 2592000\necho "exit code $?"` },
          { t: 'blank', q: 'Show when the certificate became valid, and when it runs out', code: `${N5_OSSL} loop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -___`, gaps: ['dates'],
            opts: ['dates', 'times', 'valid', 'expiry'],
            why: '`-dates` prints notBefore and notAfter. `-enddate` gives only the second.' },
          { t: 'code', q: 'Show when shop.example’s certificate runs out: just its notAfter line.', starter: ``,
            alt: `sim cert shop.example soon`,
            nudge: '`s_client` fetches it, and `openssl x509 -noout` with one option prints the end date alone.',
            hint: `\`${N5_OSSL} shop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -enddate\``,
            sol: `${N5_OSSL} shop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -enddate` },
          { t: 'code', q: 'Will news.example’s certificate run out within the next 14 days? Let openssl answer, with `-checkend` and the right number of seconds.', starter: ``, setup: `sim cert news.example soon`,
            alt: `sim cert news.example ok`,
            must: [[/-checkend\s+1209600\b/, 'Fourteen days is 14 × 24 × 60 × 60 = 1209600 seconds.']],
            nudge: 'A day is 86400 seconds.',
            hint: `\`${N5_OSSL} news.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -checkend 1209600\``,
            sol: `${N5_OSSL} news.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -checkend 1209600` },
          { t: 'code', q: 'Show the line from `openssl s_client` that says whether shop.example’s chain could be checked: the one starting `Verify return code`.', starter: ``, setup: `sim chain shop.example broken`,
            alt: `sim chain shop.example whole`,
            nudge: 'The line is on the normal output. `grep` it out, and throw the progress messages away.',
            hint: `\`${N5_OSSL} shop.example:443 < /dev/null 2>/dev/null | grep "Verify return code"\``,
            sol: `${N5_OSSL} shop.example:443 < /dev/null 2>/dev/null | grep "Verify return code"` }
        ]
      },
      {
        id: 'nw17l3', title: 'Build: one front door, with HTTPS', blurb: 'Three stages: two apps behind nginx, HTTPS, and a check from outside', build: true,
        steps: [
          { t: 'learn', h: 'notes.home, properly',
            md: 'The household’s two apps get one address, notes.home, with HTTPS. The certificate comes from a small certificate authority of the household’s own, which is in /etc/ssl/home with the certificate it signed. Devices trust that authority once, and every certificate it signs after that.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: N5_HOME, code: `ls /etc/ssl/home\ngrep notes /etc/hosts` },
          { t: 'code', q: 'Stage 1. Write a site called notes for `server_name notes.home` on port 80: every path goes to 127.0.0.1:3000 with the header `X-Real-IP $remote_addr`, and /photos/ goes to 127.0.0.1:4000 with /photos taken off. Switch it on in place of the default, check it, reload, and fetch http://notes.home/photos/a.jpg with `curl -s`.', starter: ``, setup: N5_HOME,
            hideGoal: true, verify: 'curl -s http://notes.home/; curl -s http://notes.home/photos/a.jpg',
            must: [[/nginx\s+-t/, 'Check the settings with `sudo nginx -t` before the reload.']],
            nudge: 'One server block, two locations. The photos location’s proxy_pass ends with a slash.',
            hint: '`location / { proxy_pass http://127.0.0.1:3000; proxy_set_header X-Real-IP $remote_addr; }` and `location /photos/ { proxy_pass http://127.0.0.1:4000/; }`, inside `server { listen 80; server_name notes.home; … }`. Then copy, link, remove the default link, test and reload.',
            sol: N5_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Move the site to HTTPS: the same server on `listen 443 ssl`, with the certificate /etc/ssl/home/notes.home.crt and its key /etc/ssl/home/notes.home.key, and a second server on port 80 for notes.home that answers `return 301 https://$host$request_uri;`. Make this machine trust the household’s authority, /etc/ssl/home/home-ca.crt, and fetch https://notes.home/photos/a.jpg.',
            starter: N5_B1 + `\n`, setup: N5_HOME, hideGoal: true, verify: 'curl -sI http://notes.home/x | grep -i "^location"; curl -s https://notes.home/; curl -s https://notes.home/photos/a.jpg',
            must: [[/update-ca-certificates/, 'Trust the authority by copying it into /usr/local/share/ca-certificates and running `sudo update-ca-certificates`.']],
            nudge: 'Two server blocks in the one file. A certificate authority is trusted by putting it in /usr/local/share/ca-certificates, as a .crt file, and running `update-ca-certificates`.',
            hint: 'First server: `listen 80; server_name notes.home; return 301 https://$host$request_uri;`. Second: `listen 443 ssl;`, `ssl_certificate …;`, `ssl_certificate_key …;` and the two locations. Then `sudo cp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/` and `sudo update-ca-certificates`.',
            sol: N5_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Check it from outside, as a monitor would: fetch the certificate nginx serves for notes.home, and print its subject, issuer and end date, and whether it runs out within 30 days.',
            starter: N5_B2 + `\n`, setup: N5_HOME, hideGoal: true, verify: `${N5_OSSL} notes.home:443 -servername notes.home < /dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -enddate -checkend 2592000; ${N5_OSSL} notes.home:443 < /dev/null 2>/dev/null | grep "Verify return code"`,
            must: [[/s_client/, 'Fetch the certificate with `openssl s_client`, as an outsider would.'], [/-checkend\s+2592000\b/, 'Thirty days is 2592000 seconds.']],
            nudge: 'The same pipe as in the last lesson, with four options for `openssl x509`.',
            hint: `\`${N5_OSSL} notes.home:443 < /dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -enddate -checkend 2592000\``,
            sol: N5_B3,
            why: 'One address for everything, HTTPS from a certificate authority that every device at home trusts, plain HTTP sent on to it, and a check that would warn a month before the certificate ran out.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'nw18', title: 'Faults that hide',
    lessons: [
      {
        id: 'nw18l1', title: 'Packets too big', blurb: 'MTU, ping -M do, and the black hole',
        steps: [
          { t: 'learn', h: 'The largest packet',
            md: 'Every link has an MTU: the largest packet it carries in one piece, 1500 bytes on Ethernet and Wi-Fi. `ip link` shows it.\n\n`ping -s` sets how much data each ping carries, and 28 bytes of headers go on top, so `-s 1472` makes exactly 1500. `-M do` forbids splitting the packet on the way, so a packet that’s too big has to fail rather than quietly turn into two.',
            setup: N5_MTU, code: `ip link\nping -c 2 -M do -s 1472 loop.example` },
          { t: 'learn', h: 'Too big for one link',
            md: 'Somewhere on the way to shop.example is a link that only takes 1420 bytes, as a VPN or some broadband lines do. The router there says so: “Frag needed”, with the size it can take. This machine remembers that, and says so itself from then on. 1392 bytes of data, 1420 in all, gets through.',
            setup: N5_MTU, oops: true, code: `ping -c 2 -M do -s 1472 shop.example\nping -c 2 -M do -s 1392 shop.example` },
          { t: 'choice', q: 'Why test with `ping -M do`, rather than an ordinary ping of the same size?',
            opts: ['So that a packet can’t be split up, and one too big fails visibly', 'Because an ordinary ping can’t carry more than 56 bytes of data', 'So that the ping goes the same way as the web pages do', 'Because routers drop pings that are allowed to be split'], a: 0,
            why: 'Without it, a big ping may be split into pieces and still be answered, which proves nothing about the size the path takes in one piece.' },
          { t: 'learn', h: 'The silent kind',
            md: 'news.example also sits behind a smaller link, but a firewall on the way throws the router’s message away. Big packets simply vanish, while small ones get through.\n\nThat’s an MTU black hole, and it gives odd symptoms: pages that start loading and then hang, an SSH login that freezes as soon as a lot of text comes back. Small things work, so the network looks fine.',
            setup: N5_MTU, oops: true, code: `ping -c 2 -M do -s 1472 news.example\nping -c 2 -M do -s 1372 news.example` },
          { t: 'choice', q: 'Small web pages load, big ones hang half-way, and ping works. Which fault fits best?',
            opts: ['Packets too big for a link on the way, with the warning lost', 'A DNS server that answers slowly, but correctly', 'A firewall that blocks pings and nothing else', 'A certificate that has just run out'], a: 0,
            why: 'Only the big packets are lost, so only the big transfers stall. DNS, ping and small pages all fit in small packets, which is why they keep working.' },
          { t: 'learn', h: 'Working round it',
            md: 'The proper fix is where the small link is: a router can tell connections to use smaller packets (MSS clamping), and a VPN can be given a smaller MTU of its own. On one machine, lowering its own MTU works round it, until the next restart.',
            setup: N5_MTU, code: `sudo ip link set dev wlan0 mtu 1400\nip link\nping -c 2 -M do -s 1372 news.example` },
          { t: 'blank', q: 'Send a ping of exactly 1500 bytes, unsplit', code: `ping -c 1 -M do -s ___ loop.example`, gaps: ['1472'],
            opts: ['1472', '1500', '1528', '1450'],
            why: '1472 bytes of data, 8 bytes of ICMP header and 20 bytes of IP header make 1500.' },
          { t: 'code', q: 'Does a packet of 1420 bytes in all get to shop.example in one piece? Send it 2 pings that size that can’t be split, and show the result.', starter: ``, setup: N5_MTU,
            alt: `sim mtu shop.example 1400`,
            nudge: 'Take away the 28 bytes of headers to get the size for `-s`.',
            hint: '`ping -c 2 -M do -s 1392 shop.example`',
            sol: `ping -c 2 -M do -s 1392 shop.example` },
          { t: 'code', q: 'Work round the black hole on this machine: set wlan0’s MTU to 1400, then show the interfaces with `ip link`.', starter: ``, setup: N5_MTU,
            must: [[/ip\s+link\s+set/, 'Change the interface with `ip link set`.']],
            nudge: '`ip link set` changes an interface, and it needs root.',
            hint: '`sudo ip link set dev wlan0 mtu 1400`, then `ip link`.',
            sol: `sudo ip link set dev wlan0 mtu 1400\nip link` },
          { t: 'fix', q: 'This test says full-size packets reach news.example, yet its big pages hang. Make the test honest, so that it fails when the path can’t take 1500 bytes in one piece.', setup: N5_MTU,
            starter: `ping -c 2 -s 1472 news.example`, must: [[/-M\s*do/, 'Forbid splitting with `-M do`.']],
            nudge: 'An ordinary ping is allowed to be split up on the way.',
            hint: 'Add `-M do`: `ping -c 2 -M do -s 1472 news.example`.',
            sol: `ping -c 2 -M do -s 1472 news.example` }
        ]
      },
      {
        id: 'nw18l2', title: 'Answers that linger', blurb: 'The resolver’s cache, and how to make it forget',
        steps: [
          { t: 'learn', h: 'Who keeps the answers',
            md: 'On Ubuntu and many other Linux systems, /etc/resolv.conf points at 127.0.0.53: systemd-resolved, a resolver on this machine, which asks the router and keeps each answer for its time to live. `resolvectl query` looks a name up through it, and says whether the answer came from the network or from its cache.',
            setup: N5_CACHE, code: `cat /etc/resolv.conf\nresolvectl query loop.example\nresolvectl query loop.example` },
          { t: 'learn', h: 'The old address',
            md: 'shop.example has moved to 203.0.113.50. Its own name server says so, and so does the router, but this machine asked before the move, and its resolver still has the old answer. Everyone else sees the new shop; this machine sees the old one.',
            setup: N5_CACHE, code: `resolvectl query shop.example\ndig @192.168.1.1 +short shop.example\ndig @ns1.dnshost.example +short shop.example` },
          { t: 'choice', q: 'The router gives the new address for a name, and this machine still gets the old one. Why?',
            opts: ['Its own resolver kept the old answer, until the time to live runs out', 'The router is lying to this machine, and to nobody else', 'The new address hasn’t reached the domain’s name server yet', 'This machine’s hosts file has the old address written in it'], a: 0,
            why: 'Each resolver on the way keeps its own copy. The hosts file is worth a look too, but here `resolvectl` said the answer came from its cache.' },
          { t: 'learn', h: 'Forgetting',
            md: '`resolvectl flush-caches` throws away everything systemd-resolved kept, so the next question goes to the network. It needs root. Browsers keep caches of their own too, so a browser may need restarting as well.',
            setup: N5_CACHE, code: `sudo resolvectl flush-caches\nresolvectl query shop.example` },
          { t: 'learn', h: 'Remembering that it wasn’t there',
            md: 'A resolver also remembers that a name didn’t exist, usually for a few minutes to an hour, set by the domain. newsite.example was looked up before it was set up, so this machine still says it isn’t there, even though it is now.',
            setup: N5_CACHE, oops: true, code: `resolvectl query newsite.example\ndig @192.168.1.1 +short newsite.example` },
          { t: 'choice', q: 'You set up a new name, and look it up at once. It fails, and five minutes later it still fails. What’s the likely reason?',
            opts: ['The failure itself was cached, and will be until its time runs out', 'New names take a day to work, whatever anybody does about it', 'Your DNS records were typed in the wrong way round', 'The name server only answers once it has been asked twice'], a: 0,
            why: 'Resolvers cache “no such name” too. Looking a new name up before it exists is the commonest way to make it seem broken: flush the cache, or wait.' },
          { t: 'blank', q: 'Make this machine’s resolver forget every answer it kept', code: `sudo resolvectl ___`, gaps: ['flush-caches'],
            opts: ['flush-caches', 'reset', 'clear', 'reload'],
            why: '`flush-caches` empties the cache. `resolvectl statistics` would show how big it had grown.' },
          { t: 'code', q: 'Find out whether this machine’s answer for shop.example is out of date: show what its resolver says with `resolvectl query`, then ask the domain’s own name server, ns1.dnshost.example, with `dig +short`.', starter: ``, setup: N5_CACHE,
            must: [[/resolvectl\s+query/, 'Show this machine’s answer with `resolvectl query`.']],
            nudge: 'Two commands: one for this machine’s view, one for the domain’s own.',
            hint: '`resolvectl query shop.example`, then `dig @ns1.dnshost.example +short shop.example`.',
            sol: `resolvectl query shop.example\ndig @ns1.dnshost.example +short shop.example` },
          { t: 'code', q: 'Make this machine forget its stale answers, then look shop.example up again with `resolvectl query`.', starter: ``, setup: N5_CACHE,
            must: [[/flush-caches/, 'Empty the cache with `resolvectl flush-caches`.']],
            nudge: 'Flushing needs root.',
            hint: '`sudo resolvectl flush-caches`, then `resolvectl query shop.example`.',
            sol: `sudo resolvectl flush-caches\nresolvectl query shop.example` },
          { t: 'fix', q: 'newsite.example is set up now, but this still says it isn’t there. Make it find the site.', setup: N5_CACHE,
            starter: `resolvectl query newsite.example`, must: [[/flush-caches/, 'Empty the cache with `resolvectl flush-caches`.']],
            nudge: 'The answer “not found” is being remembered.',
            hint: 'Put `sudo resolvectl flush-caches` before the query.',
            sol: `sudo resolvectl flush-caches\nresolvectl query newsite.example` }
        ]
      },
      {
        id: 'nw18l3', title: 'Build: a check for hidden faults', blurb: 'Three stages: full-size packets, the largest that fits, and stale answers', build: true,
        steps: [
          { t: 'learn', h: 'The faults that look like something else',
            md: 'A path that can’t take full-size packets, and a resolver with an old answer, both look like “the site is a bit broken” rather than anything obvious. This build makes netcheck.sh, which tests for both, and says what it found in plain words.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: N5_MTUB + '\n' + N5_CACHE, code: `ping -c 1 loop.example | tail -2` },
          { t: 'code', q: 'Stage 1. Write netcheck.sh. For each of loop.example, slow.example and news.example, it sends one unsplittable ping of 1500 bytes, keeping what ping printed in a variable, and prints `NAME: full size ok` if it worked, `NAME: too big, and a router says so` if the output mentions Frag needed, or `NAME: too big, and nothing says so` otherwise. Make it runnable, and run it.', starter: ``, setup: N5_MTUB + '\n' + N5_CACHE,
            hideGoal: true, verify: './netcheck.sh', alt: `sim mtu loop.example 1450`,
            nudge: '`out=$(ping … 2>&1)` keeps both streams, and `$?` straight after it is ping’s exit code.',
            hint: 'In a `for h in …` loop: `out=$(ping -c 1 -M do -s 1472 "$h" 2>&1)`, then `if [ $? -eq 0 ]; then …; elif echo "$out" | grep -q "Frag needed"; then …; else …; fi`.',
            sol: N5_C1 },
          { t: 'code', carry: true, q: 'Stage 2. For a site that failed, find the largest packet that does get through: try data sizes of 1452, 1432, 1412, 1392, 1372 and 1352 in turn, and print `  largest that gets through: N`, with N the size in all, for the first that works.',
            starter: N5_C1 + `\n`, setup: N5_MTUB + '\n' + N5_CACHE, hideGoal: true, verify: './netcheck.sh', alt: `sim mtu slow.example 1460`,
            nudge: 'A failed ping says `0 received`. An inner `for` loop with `break` stops at the first size that works; the size in all is the data plus 28.',
            hint: 'After the `if`: `if [ "$out" != "${out#*0 received}" ]; then for s in 1452 1432 1412 1392 1372 1352; do if ping -c 1 -M do -s $s "$h" > /dev/null 2>&1; then echo "  largest that gets through: $((s + 28))"; break; fi; done; fi`.',
            sol: N5_C2 },
          { t: 'code', carry: true, q: 'Stage 3. After the loop, compare this machine’s answer for shop.example, from `dig +short`, with its name server’s, from `dig @ns1.dnshost.example +short`. Print `shop.example: up to date` if they agree, or `shop.example: OLD here, NEW at its name server`.',
            starter: N5_C2 + `\n`, setup: N5_MTUB + '\n' + N5_CACHE, hideGoal: true, verify: './netcheck.sh; sudo resolvectl flush-caches; ./netcheck.sh | tail -1',
            must: [[/@ns1\.dnshost\.example/, 'Ask the domain’s own name server, ns1.dnshost.example.']],
            nudge: 'Keep both answers in variables, and compare them as text with `=`.',
            hint: '`mine=$(dig +short shop.example)`, `real=$(dig @ns1.dnshost.example +short shop.example)`, then `if [ "$mine" = "$real" ]; then echo "shop.example: up to date"; else echo "shop.example: $mine here, $real at its name server"; fi`.',
            sol: N5_C3,
            why: 'Two of the hardest faults to spot, found in seconds and named in plain words: the size the path really takes, and an answer that’s only out of date on this machine.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'nw19', title: 'Your network’s own services',
    lessons: [
      {
        id: 'nw19l1', title: 'Names and addresses of your own', blurb: 'dnsmasq, for DNS and DHCP at home',
        steps: [
          { t: 'learn', h: 'One small program',
            md: 'dnsmasq answers DNS questions and hands out addresses, for a network the size of a home or a small office. Its settings go in /etc/dnsmasq.conf, or in files of their own in /etc/dnsmasq.d, which the service reads too.\n\nThis machine runs it at 192.168.1.42. On Ubuntu, systemd-resolved also listens on port 53, at 127.0.0.53, so dnsmasq is usually told to listen only on the network address, with `bind-interfaces` and `listen-address`.',
            setup: N5_DM, code: `ls /etc/dnsmasq.d\nsystemctl status dnsmasq` },
          { t: 'learn', h: 'Names for the things at home',
            md: '`address=/files.home/192.168.1.30` gives one name an address. `domain=home` with `expand-hosts` also answers for every short name in /etc/hosts, with .home on the end. Anything it doesn’t know, it asks the router.\n\n`dnsmasq --test` checks every file before a restart, and `dig @192.168.1.42` asks this machine’s dnsmasq directly.',
            setup: N5_DM, code: `printf 'domain=home\\nexpand-hosts\\naddress=/files.home/192.168.1.30\\n' > home.conf\nsudo cp home.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq\ndig @192.168.1.42 +short files.home\ndig @192.168.1.42 +short loop.example` },
          { t: 'choice', q: 'Why run `dnsmasq --test` before restarting it?',
            opts: ['A bad line stops it starting, and every name at home stops working', 'Testing loads the settings, so no restart is needed afterwards', 'dnsmasq refuses to restart unless it was tested first', 'Testing clears its cache, which a restart doesn’t'], a: 0,
            why: 'A restart with a broken file leaves dnsmasq stopped. Every device that asks it for names, or for an address, is then left without one until someone notices.' },
          { t: 'learn', h: 'Handing out addresses',
            md: '`dhcp-range` is the pool it lends from, and for how long. `dhcp-host` reserves an address for one device, by its MAC address, with a name, which DNS then answers for too. The leases it has given are listed in /var/lib/misc/dnsmasq.leases, with when each runs out as seconds since 1970.\n\nTwo DHCP servers on one network would hand out clashing answers, so the router’s own is switched off first. Here, the devices ask straight away, as they would on reconnecting.',
            setup: N5_DM, code: `printf 'dhcp-range=192.168.1.100,192.168.1.199,12h\\ndhcp-host=00:11:32:aa:07:30,nas,192.168.1.30\\n' > dhcp.conf\nsudo cp dhcp.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq\ncat /var/lib/misc/dnsmasq.leases` },
          { t: 'choice', q: 'The router still hands out addresses, and now dnsmasq does too. What happens?',
            opts: ['Devices take whichever answers first, so some get the wrong settings', 'The two agree between themselves who hands out which addresses', 'dnsmasq notices the router, and stays quiet until it stops', 'Every device gets two addresses, one from each of them'], a: 0,
            why: 'DHCP has no way to share. A device takes the first offer, so which settings it ends up with is down to chance. One DHCP server per network.' },
          { t: 'learn', h: 'Mistakes caught early',
            md: 'dnsmasq names the file and the line of the first mistake. A restart with a bad file fails, and its journal says why.',
            setup: N5_DM, oops: true, code: `echo "dhcp-range=192.168.1.100,192.168.1.256,12h" > bad.conf\nsudo cp bad.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq` },
          { t: 'blank', q: 'Always give the NAS the address 192.168.1.30', code: `dhcp-host=00:11:32:aa:07:30,nas,___`, gaps: ['192.168.1.30'],
            opts: ['192.168.1.30', '192.168.1.0/24', '00:11:32:aa:07:30', 'nas.home'],
            why: 'A reservation is the MAC address, a name, and the address, separated by commas.' },
          { t: 'code', q: 'Give the printer’s scanner a name of its own: put `address=/scan.home/192.168.1.20` in a file called names.conf in /etc/dnsmasq.d. Test the settings, restart dnsmasq, and ask it for scan.home with `dig +short`.', starter: ``, setup: N5_DM,
            hideGoal: true, verify: 'dig @192.168.1.42 +short scan.home; systemctl is-active dnsmasq',
            must: [[/--test/, 'Test the settings with `dnsmasq --test` before the restart.']],
            nudge: 'Write the line into names.conf in your home folder, copy it into /etc/dnsmasq.d, then test and restart.',
            hint: `\`echo "address=/scan.home/192.168.1.20" > names.conf\`, \`sudo cp names.conf /etc/dnsmasq.d/\`, \`${N5_DMT}\`, \`sudo systemctl restart dnsmasq\` and \`dig @192.168.1.42 +short scan.home\`.`,
            sol: `echo "address=/scan.home/192.168.1.20" > names.conf\nsudo cp names.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq\ndig @192.168.1.42 +short scan.home` },
          { t: 'code', q: 'Hand out addresses from 192.168.1.100 to 192.168.1.150 for 24 hours each, with the TV, 7c:64:56:0e:33:60, always getting 192.168.1.60 under the name tv. Put it in dhcp.conf in /etc/dnsmasq.d, test, restart, and show the leases file.', starter: ``, setup: N5_DM,
            hideGoal: true, verify: 'cat /var/lib/misc/dnsmasq.leases; systemctl is-active dnsmasq',
            must: [[/--test/, 'Test the settings with `dnsmasq --test` before the restart.']],
            nudge: 'Two lines: `dhcp-range` with the start, the end and `24h`, and `dhcp-host` with the MAC address, the name and the address.',
            hint: `\`printf 'dhcp-range=192.168.1.100,192.168.1.150,24h\\ndhcp-host=7c:64:56:0e:33:60,tv,192.168.1.60\\n' > dhcp.conf\`, copy it in, \`${N5_DMT}\`, restart, and \`cat /var/lib/misc/dnsmasq.leases\`.`,
            sol: `printf 'dhcp-range=192.168.1.100,192.168.1.150,24h\\ndhcp-host=7c:64:56:0e:33:60,tv,192.168.1.60\\n' > dhcp.conf\nsudo cp dhcp.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq\ncat /var/lib/misc/dnsmasq.leases` },
          { t: 'fix', q: 'This range goes past the end of the network, so dnsmasq refuses to start. Hand out 192.168.1.100 to 192.168.1.199 instead, and check before the restart.', setup: N5_DM,
            starter: `echo "dhcp-range=192.168.1.100,192.168.1.300,12h" > dhcp.conf\nsudo cp dhcp.conf /etc/dnsmasq.d/\nsudo systemctl restart dnsmasq\ncat /var/lib/misc/dnsmasq.leases`,
            verify: 'systemctl is-active dnsmasq; cat /var/lib/misc/dnsmasq.leases',
            must: [[/--test/, 'Check with `dnsmasq --test` before the restart.']],
            nudge: 'No part of an address goes above 255.',
            hint: `Make the end of the range \`192.168.1.199\`, and add \`${N5_DMT}\` before the restart.`,
            sol: `echo "dhcp-range=192.168.1.100,192.168.1.199,12h" > dhcp.conf\nsudo cp dhcp.conf /etc/dnsmasq.d/\n${N5_DMT}\nsudo systemctl restart dnsmasq\ncat /var/lib/misc/dnsmasq.leases` }
        ]
      },
      {
        id: 'nw19l2', title: 'Time that agrees', blurb: 'NTP, timedatectl, and what a wrong clock breaks',
        steps: [
          { t: 'learn', h: 'Keeping the clock right',
            md: 'A computer’s own clock drifts by seconds a week. NTP, the Network Time Protocol, keeps it right by asking time servers. On Ubuntu 24.04 and many other systems, systemd-timesyncd does that, asking ntp.ubuntu.com by default. Ubuntu 26.04 uses chrony instead, and `chronyc tracking` reports on it.\n\n`timedatectl` shows the time, the time zone, and whether the clock is being kept in step.',
            code: `timedatectl` },
          { t: 'learn', h: 'How far out',
            md: '`timedatectl timesync-status`, which works with systemd-timesyncd, shows the last conversation with the time server. Offset is how far this clock was out, Delay is how long the round trip took, and Stratum is how many steps the server is from an atomic clock or GPS: 1 is next to one, 2 asks a stratum 1 server, and so on.',
            code: `timedatectl timesync-status` },
          { t: 'choice', q: 'Which of these breaks first when a computer’s clock is a few years wrong?',
            opts: ['HTTPS: every certificate looks not yet valid, or expired', 'Wi-Fi: the router refuses devices whose clocks are wrong', 'DNS: names stop working until the clock is right again', 'Ping: replies come back before they were sent, and are dropped'], a: 0,
            why: 'Certificates are only valid between two dates. Logs that disagree about when things happened, and the six-digit codes of two-factor apps, which depend on the time, are close behind.' },
          { t: 'learn', h: 'A clock that’s wrong',
            md: 'This machine’s clock has been set years back, and time keeping is off. Every HTTPS site now fails, because its certificate seems to come from the future.',
            setup: `sim clock wrong`, oops: true, code: `date\ntimedatectl | tail -3\ncurl -I https://loop.example` },
          { t: 'learn', h: 'Putting it right',
            md: '`timedatectl set-ntp true` switches time keeping on, and the clock is set from the time server straight away.',
            setup: `sim clock wrong`, code: `sudo timedatectl set-ntp true\ntimedatectl | grep synchronized\ncurl -sI https://loop.example | head -1` },
          { t: 'blank', q: 'Switch on time keeping', setup: `sim clock wrong`, code: `sudo timedatectl set-ntp ___\ntimedatectl | grep NTP`, gaps: ['true'],
            opts: ['true', 'start', 'sync', 'now'],
            why: '`set-ntp` takes true or false. It starts the time service, here systemd-timesyncd, and makes sure it starts at every boot.' },
          { t: 'choice', q: 'A time server says it is stratum 2. What does that mean?',
            opts: ['It sets its own clock from a server next to a very accurate clock', 'It’s the second most accurate time server in the world', 'It answers in two hundredths of a second or less', 'It has been in step for two hours without a break'], a: 0,
            why: 'Stratum counts steps from the reference clock. Stratum 2 is a common, perfectly good source for a home or an office.' },
          { t: 'code', q: 'HTTPS sites have stopped working because the clock is wrong. Switch time keeping on, then show only the line of `timedatectl` that says whether the clock is in step.', starter: ``, setup: `sim clock wrong`,
            must: [[/set-ntp/, 'Switch time keeping on with `timedatectl set-ntp`.']],
            nudge: '`set-ntp` needs root. `grep` picks the one line out.',
            hint: '`sudo timedatectl set-ntp true`, then `timedatectl | grep synchronized`.',
            sol: `sudo timedatectl set-ntp true\ntimedatectl | grep synchronized` },
          { t: 'code', q: 'Show which time server this machine uses, and how far out its clock was at the last check: just the Server and Offset lines.', starter: ``,
            must: [[/timesync-status/, 'Ask `timedatectl timesync-status`.']],
            nudge: '`timesync-status` has both. `grep -E` can look for two words at once.',
            hint: '`timedatectl timesync-status | grep -E "Server|Offset"`',
            sol: `timedatectl timesync-status | grep -E "Server|Offset"` }
        ]
      },
      {
        id: 'nw19l3', title: 'Build: the house’s own DNS and DHCP', blurb: 'Three stages: names, addresses, and settings for every device', build: true,
        steps: [
          { t: 'learn', h: 'Taking over from the router',
            md: 'The router does DNS and DHCP well enough, but it can’t give the NAS and the printer names. This build moves both jobs to dnsmasq on this machine, in one file, /etc/dnsmasq.d/home.conf, tested before every restart.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: N5_DM, code: `cat /etc/hosts\nls /etc/dnsmasq.d` },
          { t: 'code', q: 'Stage 1. In home.conf, set the domain to home, with `expand-hosts`, and give the NAS a second name, files.home, for 192.168.1.30, and the printer’s scanner one, scan.home, for 192.168.1.20, with `address=` lines. Put it in /etc/dnsmasq.d, test, restart, and ask dnsmasq for both names with `dig @192.168.1.42 +short`.', starter: ``, setup: N5_DM,
            hideGoal: true, verify: 'dig @192.168.1.42 +short files.home; dig @192.168.1.42 +short scan.home; dig @192.168.1.42 +short loop.home',
            must: [[/--test/, 'Test the settings with `dnsmasq --test` before the restart.']],
            nudge: 'Four lines in the file. `expand-hosts` makes the names in /etc/hosts answer with .home on the end, too.',
            hint: 'home.conf: `domain=home`, `expand-hosts`, `address=/files.home/192.168.1.30`, `address=/scan.home/192.168.1.20`. Then copy it into /etc/dnsmasq.d, test, restart, and the two `dig` lines.',
            sol: N5_H1 },
          { t: 'code', carry: true, q: 'Stage 2. Add DHCP to the same file: a pool from 192.168.1.100 to 192.168.1.199 for 12 hours, and reservations for the NAS, 00:11:32:aa:07:30, as nas at 192.168.1.30, and the printer, 00:1b:a9:4c:10:20, as printer at 192.168.1.20. Test, restart, and show the leases.',
            starter: N5_H1 + `\n`, setup: N5_DM, hideGoal: true, verify: 'cat /var/lib/misc/dnsmasq.leases; dig @192.168.1.42 +short phone.home',
            must: [[/--test/, 'Test the settings with `dnsmasq --test` before the restart.']],
            nudge: 'One `dhcp-range` line and two `dhcp-host` lines, added to home.conf.',
            hint: '`dhcp-range=192.168.1.100,192.168.1.199,12h`, `dhcp-host=00:11:32:aa:07:30,nas,192.168.1.30` and `dhcp-host=00:1b:a9:4c:10:20,printer,192.168.1.20`. Then `cat /var/lib/misc/dnsmasq.leases` after the restart.',
            sol: N5_H2 },
          { t: 'code', carry: true, q: 'Stage 3. Tell every device to use the router, 192.168.1.1, as its way out, and this machine, 192.168.1.42, for names, with two `dhcp-option` lines. Have dnsmasq ask 1.1.1.1 for everything else, rather than what /etc/resolv.conf says, with `no-resolv` and `server=`. Test, restart, look up loop.example through it, and show the journal line that names the server it uses, with `journalctl -u dnsmasq -g nameserver -o cat`.',
            starter: N5_H2 + `\n`, setup: N5_DM, hideGoal: true, verify: 'grep -c "^dhcp-option=" /etc/dnsmasq.d/home.conf; grep -c "192.168.1.42$" /etc/dnsmasq.d/home.conf; dig @192.168.1.42 +short loop.example; journalctl -u dnsmasq -g nameserver -o cat | tail -1',
            must: [[/--test/, 'Test the settings with `dnsmasq --test` before the restart.'], [/option:router|dhcp-option=3,/, 'Give the devices their way out with `dhcp-option=option:router,192.168.1.1`.']],
            nudge: '`dhcp-option=option:router,…` and `dhcp-option=option:dns-server,…`; then `no-resolv` and `server=1.1.1.1`.',
            hint: 'Add `dhcp-option=option:router,192.168.1.1`, `dhcp-option=option:dns-server,192.168.1.42`, `no-resolv` and `server=1.1.1.1` to home.conf. After the restart: `dig @192.168.1.42 +short loop.example` and `journalctl -u dnsmasq -g nameserver -o cat`.',
            sol: N5_H3,
            why: 'Every device now gets its address, its way out and its DNS server from one file, every device has a name, and the router is left doing what it’s best at: routing.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'nw20', title: 'IPv6, in depth',
    lessons: [
      {
        id: 'nw20l1', title: 'Where an address comes from', blurb: 'Router advertisements, addresses made from the MAC, and privacy',
        steps: [
          { t: 'learn', h: 'No DHCP needed',
            md: 'With IPv6, the router announces the network’s prefix, here 2001:db8:42::/64, in messages called router advertisements, and each device makes its own address in it. That’s SLAAC: stateless address autoconfiguration.\n\n`ip -6 route` shows the prefix, and a default route learnt the same way: `proto ra`. The router is reached by its link-local address, starting fe80.',
            code: `ip -6 addr\nip -6 route` },
          { t: 'learn', h: 'Made from the MAC address',
            md: 'The second half of the global address can be made from the MAC address, called EUI-64: split the MAC in the middle, put `ff:fe` between the halves, and flip one bit of the first byte, which turns 3c into 3e.\n\nSo 3c:22:fb:9a:10:42 becomes 3e22:fbff:fe9a:1042, the end of both addresses here. Many systems now make that half from a random secret instead, which gives less away.',
            code: `ip addr | grep ether\nip -6 addr | grep inet6` },
          { t: 'choice', q: 'What’s the privacy problem with an address made from the MAC?',
            opts: ['Its second half is the same on every network, so the device can be followed', 'Anyone who knows the address can read the device’s traffic', 'The MAC address can be used to log in to the device remotely', 'Two devices with the same MAC would share one address'], a: 0,
            why: 'Wherever a laptop goes, the prefix changes but the end stays the same, so websites could recognise it from place to place.' },
          { t: 'learn', h: 'Privacy addresses',
            md: 'Privacy extensions add a second, random address, marked temporary, which is used for outgoing connections and replaced every day or so. The steady address is still there for anything that must find the machine. Many desktops have them on already; `sysctl` turns them on here until the next restart.',
            code: `sysctl net.ipv6.conf.wlan0.use_tempaddr\nsudo sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2\nip -6 addr | grep global` },
          { t: 'learn', h: 'Neighbours, by link-local address',
            md: 'Every IPv6 interface also has a link-local address, starting fe80, which works only on its own network and is never routed. That’s how the router is reached, and `ip -6 neigh` lists it, with the word router.',
            code: `ip -6 neigh` },
          { t: 'blank', q: 'Complete the address made from the MAC 3c:22:fb:9a:10:42', code: `# 3e22:fb___:fe9a:1042\nip -6 addr | grep link`, gaps: ['ff'],
            opts: ['ff', 'fe', '00', '3c'],
            why: '`ff:fe` goes in the middle of the MAC: fb, then ff, then fe, then 9a. The flipped bit is why 3c became 3e.' },
          { t: 'code', q: 'Show only this machine’s global IPv6 addresses: the lines that say `scope global`.', starter: ``,
            alt: `sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2`,
            nudge: '`ip -6 addr` lists them all, and `grep` keeps the global ones.',
            hint: '`ip -6 addr | grep "scope global"`',
            sol: `ip -6 addr | grep "scope global"` },
          { t: 'code', q: 'Turn privacy addresses on for wlan0, then show the global addresses, so the temporary one can be seen beside the steady one.', starter: ``,
            must: [[/use_tempaddr=2/, 'Set `use_tempaddr` to 2: make temporary addresses, and use them for going out.']],
            nudge: '`sysctl -w` changes a setting, with root.',
            hint: '`sudo sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2`, then `ip -6 addr | grep global`.',
            sol: `sudo sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2\nip -6 addr | grep global` },
          { t: 'fix', q: 'This should show the IPv6 default route, the way out learnt from the router’s advertisements, but it shows the IPv4 one. Fix it.',
            starter: `ip route | grep default`, must: [[/ip\s+-6\s+r/, 'Ask for the IPv6 routes with `ip -6 route`.']],
            nudge: 'Without an option, `ip` talks about IPv4.',
            hint: 'Add `-6`: `ip -6 route | grep default`.',
            sol: `ip -6 route | grep default` }
        ]
      },
      {
        id: 'nw20l2', title: 'Two roads to every site', blurb: 'Dual stack: testing IPv4 and IPv6 apart',
        steps: [
          { t: 'learn', h: 'Two addresses for one name',
            md: 'loop.example has an IPv4 address in its A record and an IPv6 one in its AAAA record: it’s dual stack. shop.example has only IPv4. Browsers and curl try IPv6 first and fall back to IPv4 after a fraction of a second, which is called Happy Eyeballs, so a broken road can go unnoticed for months.',
            code: `dig +short A loop.example\ndig +short AAAA loop.example\ndig +short AAAA shop.example` },
          { t: 'learn', h: 'One road at a time',
            md: '`curl -6` uses only IPv6, and `curl -4` only IPv4. A name with no AAAA record can’t be reached with `-6` at all, and curl says it couldn’t resolve the name.\n\nnews.example has just been given an AAAA record, but nothing answers on it. Over IPv4 it’s fine, so a browser would only seem slow.',
            setup: `sim aaaa news.example 2001:db8:25::25 dead`, oops: true, code: `curl -6 -sI https://loop.example | head -1\ncurl -6 -I https://shop.example\ncurl -4 -sI https://news.example | head -1\ncurl -6 -I https://news.example` },
          { t: 'choice', q: 'Your site works for most people, but some on mobile networks get slow first visits. curl -4 is fine; curl -6 hangs. What’s happening?',
            opts: ['Their devices try IPv6 first, wait, and fall back to IPv4', 'Mobile networks block HTTPS until the device has been seen', 'The site’s certificate only covers its IPv4 address', 'IPv6 is always slower, so the visit can’t be quicker'], a: 0,
            why: 'Many mobile networks are IPv6 first. If the AAAA record points somewhere that doesn’t answer, every visit waits before falling back. Fix the IPv6 road, or remove the AAAA record until it works.' },
          { t: 'learn', h: 'No NAT, so a firewall matters',
            md: 'With IPv4, NAT at the router hides every device behind one address. With IPv6, each device has a public address of its own, so what keeps strangers out is the router’s firewall, which blocks incoming connections by default, and the firewall on each machine. ufw writes every rule for IPv6 as well, as long as /etc/default/ufw says `IPV6=yes`, which it does unless someone changed it.' },
          { t: 'choice', q: 'A camera at home has a global IPv6 address. What stops anyone on the internet connecting to it?',
            opts: ['The router’s firewall, which drops connections that start outside', 'NAT at the router, which hides it as it does with IPv4', 'Nothing: IPv6 addresses are too long to guess', 'Its link-local address, which can’t be reached from outside'], a: 0,
            why: 'There’s no NAT in IPv6. The router’s firewall is the barrier, so it’s worth checking that it drops incoming IPv6 by default, as most do.' },
          { t: 'blank', q: 'Fetch the site over IPv6 only', code: `curl ___ -sI https://loop.example | head -1`, gaps: ['-6'],
            opts: ['-6', '-4', '--ipv4', '-v6'],
            why: '`-6`, or `--ipv6`, makes curl use only IPv6 addresses.' },
          { t: 'code', q: 'Show loop.example’s IPv6 address with `dig +short`, then ping it twice over IPv6.', starter: ``,
            must: [[/AAAA/i, 'Ask for the IPv6 address with `dig +short AAAA`.']],
            nudge: 'The record that holds an IPv6 address is AAAA.',
            hint: '`dig +short AAAA loop.example`, then `ping -6 -c 2 loop.example`.',
            sol: `dig +short AAAA loop.example\nping -6 -c 2 loop.example` },
          { t: 'code', q: 'Check both roads to loop.example: fetch its headers over IPv6 and then over IPv4, showing only the first line of each.', starter: ``,
            must: [[/curl\s+(-\w+\s+)*-6|curl\s.*--ipv6/, 'Fetch it once with `curl -6`.'], [/curl\s+(-\w+\s+)*-4|curl\s.*--ipv4/, 'And once with `curl -4`.']],
            nudge: '`curl -sI` gives the headers. `head -1` keeps the status line.',
            hint: '`curl -6 -sI https://loop.example | head -1`, then the same with `-4`.',
            sol: `curl -6 -sI https://loop.example | head -1\ncurl -4 -sI https://loop.example | head -1` }
        ]
      },
      {
        id: 'nw20l3', title: 'Build: an IPv6 check', blurb: 'Three stages: an address and a route, each site, and a verdict', build: true,
        steps: [
          { t: 'learn', h: 'Is IPv6 really working?', setup: `sim aaaa news.example 2001:db8:25::25 dead`,
            md: 'Because everything falls back to IPv4, IPv6 can be broken for a long time before anyone notices. This build makes v6check.sh, which checks this machine’s address and route, then tries each site over IPv6, and ends with a verdict and an exit code.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            code: `ip -6 addr | grep global\nip -6 route | grep default` },
          { t: 'code', setup: `sim aaaa news.example 2001:db8:25::25 dead`, q: 'Stage 1. Write v6check.sh. It finds this machine’s steady global IPv6 address, leaving out any marked temporary, and the router’s address from the IPv6 default route, and prints `address: ADDRESS/64` and `router: ADDRESS`, with `none` for either that’s missing. Make it runnable, and run it.', starter: ``,
            hideGoal: true, verify: './v6check.sh', alt: `sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2`,
            nudge: 'Pick the lines with `grep`, drop temporary ones with `grep -v`, and take the second column with `awk`. In the default route, the router is the third word. `${addr:-none}` fills in a missing value.',
            hint: '`addr=$(ip -6 addr | grep "scope global" | grep -v temporary | head -1 | awk \'{print $2}\')` and `gw=$(ip -6 route | awk \'/^default/ {print $3}\')`, then `echo "address: ${addr:-none}"` and `echo "router: ${gw:-none}"`.',
            sol: N5_V1 },
          { t: 'code', carry: true, q: 'Stage 2. For each of loop.example, shop.example and news.example, print `NAME: no IPv6 address` if it has no AAAA record, `NAME: reachable over IPv6` if one ping over IPv6 works, or `NAME: not reachable over IPv6` if not.',
            starter: N5_V1 + `\n`, setup: `sim aaaa news.example 2001:db8:25::25 dead`, hideGoal: true, verify: './v6check.sh', alt: `sim aaaa news.example 2001:db8:25::25 alive`,
            nudge: '`[ -z "$(dig +short AAAA $s)" ]` is true when there’s no record. Hide the ping’s own output, and use whether it worked.',
            hint: '`for s in …; do if [ -z "$(dig +short AAAA $s)" ]; then …; elif ping -6 -c 1 $s > /dev/null 2>&1; then …; else …; fi; done`.',
            sol: N5_V2 },
          { t: 'code', carry: true, q: 'Stage 3. Count the sites reachable over IPv6, print `IPv6: N of 3 sites`, and finish with exit code 1 if this machine has no global address or no IPv6 route.',
            starter: N5_V2 + `\n`, setup: `sim aaaa news.example 2001:db8:25::25 dead`, hideGoal: true, verify: './v6check.sh; echo "code $?"', alt: `sim aaaa news.example 2001:db8:25::25 alive`,
            must: [[/\bexit\s+1\b/, 'Finish with `exit 1` when there’s no address or no route.']],
            nudge: 'Start `ok=0`, add one for each site that answers, and test `-z` on both variables at the end.',
            hint: '`ok=$((ok + 1))` in the reachable branch, then `echo "IPv6: $ok of 3 sites"` and `if [ -z "$addr" ] || [ -z "$gw" ]; then exit 1; fi`.',
            sol: N5_V3,
            why: 'A check that tests the IPv6 road on its own, so a fault there no longer hides behind IPv4. That completes Level 5, and the Networking course.' }
        ]
      }
    ]
  }
);
