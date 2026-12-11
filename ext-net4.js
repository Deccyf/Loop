/* Networking, Level 4 (units 13 to 16): talking to web APIs with curl and reading their JSON with jq, SSH done properly (a config
   file, tunnels, and the server's own settings), a WireGuard VPN for a phone, and DNS for a domain of your own, ending with a move.
   The practice machine gained a JSON API at api.shop.example, curl's -X, -H, -d, --json, -i, -f and --resolve, jq, ~/.ssh/config,
   ssh -L, sshd -t and -T, reloads that refuse broken settings, wg and wg-quick, TTLs, and answers from a domain's own name server. */
var N4_TOKEN = `echo "demo-7f3k9q" > ~/.shop-token\nchmod 600 ~/.shop-token`;
var N4_JQ = `apt install -y jq\n` + N4_TOKEN;
var N4_KEY = `ssh-keygen -q\nssh-copy-id sam@nas.home`;
var N4_CFG = N4_KEY + `\ncat > ~/.ssh/config << 'EOF'\nHost nas\n  HostName nas.home\n  User sam\nEOF\nchmod 600 ~/.ssh/config`;
var N4_WG = `apt install -y wireguard-tools\nsim phone`;
var N4_WGKEYS = N4_WG + `\nwg genkey | tee server.key | wg pubkey > server.pub\nchmod 600 server.key`;
var N4_CONF = `sudo tee /etc/wireguard/wg0.conf > /dev/null << EOF\n[Interface]\nAddress = 10.8.0.1/24\nListenPort = 51820\nPrivateKey = $(cat server.key)\n\n[Peer]\nPublicKey = $(cat phone.pub)\nAllowedIPs = 10.8.0.2/32\nEOF\nsudo chmod 600 /etc/wireguard/wg0.conf`;
var N4_WGUP = N4_WGKEYS + '\n' + N4_CONF + `\nwg-quick up wg0`;
var N4_FILL = `sed -i "s|SERVER_PUBLIC_KEY|$(cat server.pub)|" phone.conf`;
var N4_AUTH = `-H "Authorization: Bearer $(cat ~/.shop-token)"`;
var N4_A1 = `curl -s -o /dev/null -w "%{http_code}\\n" https://api.shop.example/v1/status`;
var N4_A2 = N4_A1 + `\ncurl -s https://api.shop.example/v1/products | jq -r '.items[] | select(.stock == 0) | .name'`;
var N4_A3 = N4_A2 + `\ncat > check-api.sh << 'EOF'\n#!/bin/bash\ncode=$(curl -s -o /dev/null -w "%{http_code}" https://api.shop.example/v1/status)\nif [ "$code" != "200" ]; then\n  echo "API down: $code"\n  exit 1\nfi\necho "Out of stock:"\ncurl -s https://api.shop.example/v1/products | jq -r '.items[] | select(.stock == 0) | .name'\nEOF\nchmod +x check-api.sh`;
var N4_S1 = `cat > ~/.ssh/config << 'EOF'\nHost nas\n  HostName nas.home\n  User sam\nEOF\nchmod 600 ~/.ssh/config\nssh nas uptime`;
var N4_S2 = N4_S1 + `\nssh -f -N -L 8080:localhost:5000 nas\ncurl -s http://localhost:8080 | grep title`;
var N4_S3 = N4_S2 + `\nsudo sed -i 's/^#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config\nsudo sshd -t\nsudo systemctl reload ssh`;
var N4_W1 = `wg genkey | tee server.key | wg pubkey > server.pub\nchmod 600 server.key`;
var N4_W2 = N4_W1 + '\n' + N4_CONF + `\nsudo wg-quick up wg0`;
var N4_W3 = N4_W2 + '\n' + N4_FILL + `\nsudo ufw allow 22\nsudo ufw allow 51820/udp\nsudo ufw enable\nsudo wg show`;
var N4_D1 = `dig +noall +answer @ns1.dnshost.example shop.example`;
var N4_D2 = N4_D1 + `\ncurl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep -E "^HTTP|^server"`;
var N4_D3 = N4_D2 + `\ncurl -sI https://shop.example | grep server`;
var N4_RELOAD = [[/systemctl\s+(reload|restart)\s+ssh/, 'Put the new settings in force with `sudo systemctl reload ssh`.']];
COURSE_NET.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'nw13', title: 'Talking to web APIs',
    lessons: [
      {
        id: 'nw13l1', title: 'Requests and answers', blurb: 'curl with methods, headers and a body',
        steps: [
          { t: 'learn', h: 'A website for programs',
            md: 'An API answers requests the way a website does, but with data instead of pages, usually written as JSON: names in quotes, a colon, then the value, with lists in square brackets.\n\nThe shop’s API lives at api.shop.example. Ask it for its status. `-i` shows the answer’s headers as well as its body: the status code comes first, then the type of what follows.',
            code: `curl -i https://api.shop.example/v1/status` },
          { t: 'learn', h: 'Status codes',
            md: 'The three digits after `HTTP/2` say how it went. 200 means fine, and 201 that something was made. 4xx means the request was at fault: 400 badly formed, 401 no token or a bad one, 404 no such thing, 429 too many requests. 5xx means the server itself failed.\n\nThe body usually says more, in a field such as `error`.',
            code: `curl -s https://api.shop.example/v1/products/2\ncurl -s https://api.shop.example/v1/products/9` },
          { t: 'choice', q: 'An API answers with 401. What’s most likely wrong?',
            opts: ['The request had no token, or the wrong one', 'The address has a typing mistake in it', 'The server has crashed and needs a restart', 'Too many requests were sent in a minute'], a: 0,
            why: '401 means the API doesn’t know who you are. A mistake in the path gives 404, a crash gives a 5xx code, and too many requests give 429.' },
          { t: 'learn', h: 'Proving who you are',
            md: 'Some parts of an API need a token: a long secret that says who you are. It goes in a header, added with `-H`, in the form `Authorization: Bearer` and then the token.\n\nKeep tokens out of the commands you type, where the shell’s history would keep a copy. Here the token lives in a file only you can read, and `$(cat …)` puts it into the header as the command runs.',
            setup: N4_TOKEN, code: `curl -s https://api.shop.example/v1/orders\ncurl -s ${N4_AUTH} https://api.shop.example/v1/orders` },
          { t: 'code', q: 'Show the order A-1002, from https://api.shop.example/v1/orders/A-1002. It needs the token in ~/.shop-token.', starter: ``, setup: N4_TOKEN,
            mustNot: [[/demo-7f3k9q/, 'Read the token from the file with `$(cat ~/.shop-token)`, so that it never sits in a command.']],
            nudge: 'A header carries the token: `-H "Authorization: Bearer …"`, with the file’s contents where the dots are.',
            hint: '`curl -s -H "Authorization: Bearer $(cat ~/.shop-token)" https://api.shop.example/v1/orders/A-1002`.',
            alt: `sim order A-1002 sent`,
            sol: `curl -s ${N4_AUTH} https://api.shop.example/v1/orders/A-1002` },
          { t: 'learn', h: 'Sending data',
            md: 'To make something, send it. `-X POST` sets the method, `-H "Content-Type: application/json"` says the body is JSON, and `-d` carries the body. Put the JSON in single quotes, so that the shell leaves its double quotes alone. The API answers with the new order.\n\nIn curl 7.82 and later, `--json` does all three at once.',
            setup: N4_TOKEN, code: `curl -s -X POST ${N4_AUTH} -H "Content-Type: application/json" -d '{"product":3,"qty":1}' https://api.shop.example/v1/orders\ncurl -s ${N4_AUTH} --json '{"product":3,"qty":1}' https://api.shop.example/v1/orders` },
          { t: 'code', q: 'Order two of product 1, Green tea, at https://api.shop.example/v1/orders, and show the API’s answer.', starter: ``, setup: N4_TOKEN,
            mustNot: [[/demo-7f3k9q/, 'Read the token from the file with `$(cat ~/.shop-token)`, so that it never sits in a command.']],
            nudge: 'The body is `{"product":1,"qty":2}`, sent as JSON, with the token in its header as before.',
            hint: '`curl -s -H "Authorization: Bearer $(cat ~/.shop-token)" --json \'{"product":1,"qty":2}\' https://api.shop.example/v1/orders`.',
            alt: `sim stock 1 1`,
            sol: `curl -s ${N4_AUTH} --json '{"product":1,"qty":2}' https://api.shop.example/v1/orders` },
          { t: 'code', q: 'The customer has changed their mind. Cancel order A-1002 with the DELETE method, at https://api.shop.example/v1/orders/A-1002, and show the answer.', starter: ``, setup: N4_TOKEN,
            mustNot: [[/demo-7f3k9q/, 'Read the token from the file with `$(cat ~/.shop-token)`, so that it never sits in a command.']],
            nudge: '`-X` sets the method. The token goes in a header, as for every order.',
            hint: '`curl -s -X DELETE -H "Authorization: Bearer $(cat ~/.shop-token)" https://api.shop.example/v1/orders/A-1002`.',
            alt: `sim order A-1002 sent`,
            sol: `curl -s -X DELETE ${N4_AUTH} https://api.shop.example/v1/orders/A-1002` }
        ]
      },
      {
        id: 'nw13l2', title: 'Reading JSON with jq', blurb: 'Pick out the parts you need',
        steps: [
          { t: 'learn', h: 'JSON in one long line',
            md: 'APIs send JSON in one long line, which is hard to read. `jq` lays it out and picks parts out of it. It isn’t there out of the box: `sudo apt install jq` adds it.\n\n`jq .` prints the whole thing, indented. The dot means everything it was given.',
            setup: N4_JQ, code: `curl -s https://api.shop.example/v1/products | jq .` },
          { t: 'learn', h: 'Paths',
            md: 'A path starts with a dot. `.count` is a field, `.items[0]` the first entry in a list, and `.items[0].name` a field inside that entry. `.items[]` goes through every entry in turn, and `|` hands each one on to the next part.',
            setup: N4_JQ, code: `curl -s https://api.shop.example/v1/products | jq '.items[0].name'\ncurl -s https://api.shop.example/v1/products | jq '.items[] | .name'` },
          { t: 'choice', q: 'Which filter gives the price of every product?', mono: true,
            opts: ['.items[] | .price', '.items.price', '.price[]', '.items[0].price'], a: 0,
            why: '`.items[]` goes through the list, and `|` hands each product to `.price`. `.items.price` asks a list for a field, which jq refuses, and `.items[0]` is only the first.' },
          { t: 'code', q: 'Show how many of the third product, Mint tea, are in stock, from https://api.shop.example/v1/products.', starter: ``, setup: N4_JQ, alt: `sim stock 3 8`,
            nudge: 'The products are in `.items`. Counting from 0, the third one is `[2]`, and the number in stock is its `stock` field.',
            hint: '`curl -s https://api.shop.example/v1/products | jq \'.items[2].stock\'`.',
            sol: `curl -s https://api.shop.example/v1/products | jq '.items[2].stock'` },
          { t: 'learn', h: 'Only the ones you want',
            md: '`select` keeps the entries that pass a test, and drops the rest. Tests compare with `==`, `!=`, `>`, `<`, `>=` and `<=`.\n\n`-r` prints text without its quotes, which suits a list you’ll read or hand to another command.',
            setup: N4_JQ, code: `curl -s https://api.shop.example/v1/products | jq -r '.items[] | select(.stock == 0) | .name'` },
          { t: 'code', q: 'List the names of the products with more than 4 in stock, one to a line, without quotes.', starter: ``, setup: N4_JQ, alt: `sim stock 2 7`,
            nudge: 'Go through `.items[]`, keep the ones whose `stock` is over 4 with `select`, and take each one’s `name`. Add `-r` for the quotes.',
            hint: '`curl -s https://api.shop.example/v1/products | jq -r \'.items[] | select(.stock > 4) | .name\'`.',
            sol: `curl -s https://api.shop.example/v1/products | jq -r '.items[] | select(.stock > 4) | .name'` },
          { t: 'learn', h: 'Text with values in it',
            md: 'Inside a jq string, `\\(…)` puts a value in place, much as `$(…)` does in the shell. With `-r`, each product becomes one plain line.',
            setup: N4_JQ, code: `curl -s https://api.shop.example/v1/products | jq -r '.items[] | "\\(.name): \\(.stock) left"'` },
          { t: 'code', q: 'Show each product as one line of its name and price, such as `Green tea costs 4.5`.', starter: ``, setup: N4_JQ,
            nudge: 'Go through `.items[]`, and build each line from a string with `\\(.name)` and `\\(.price)` in it. `-r` leaves the quotes off.',
            hint: '`curl -s https://api.shop.example/v1/products | jq -r \'.items[] | "\\(.name) costs \\(.price)"\'`.',
            alt: `sim price 2 4.1`,
            sol: `curl -s https://api.shop.example/v1/products | jq -r '.items[] | "\\(.name) costs \\(.price)"'` }
        ]
      },
      {
        id: 'nw13l3', title: 'Build: an API check', blurb: 'Three stages: the status, the stock, and a script that says what’s wrong', build: true,
        steps: [
          { t: 'learn', h: 'Every morning, before the shop opens',
            md: 'This build makes a script that checks the shop’s API before the day starts. It answers two questions: is the API up, and which products have run out?\n\n`-o /dev/null` throws the body away, and `-w` prints something of your choosing when curl finishes: here, the status code. It’s built in three stages, and your work carries on from one to the next.',
            setup: N4_JQ, code: `curl -s -o /dev/null -w "%{http_code}\\n" https://api.shop.example/v1/products/9` },
          { t: 'code', q: 'Stage 1. Print only the status code of https://api.shop.example/v1/status, and nothing else.', starter: ``, setup: N4_JQ, alt: `sim api 503`,
            nudge: 'Throw the body away with `-o /dev/null`, and have `-w` print `%{http_code}` and a new line.',
            hint: '`curl -s -o /dev/null -w "%{http_code}\\n" https://api.shop.example/v1/status`.',
            sol: N4_A1 },
          { t: 'code', carry: true, q: 'Stage 2. Below it, print the names of the products that are out of stock, one to a line, without quotes.', setup: N4_JQ, alt: `sim stock 3 0`,
            starter: N4_A1 + `\n`,
            nudge: 'Out of stock means a `stock` of 0. `select` keeps those, and `-r` drops the quotes.',
            hint: '`curl -s https://api.shop.example/v1/products | jq -r \'.items[] | select(.stock == 0) | .name\'`.',
            sol: N4_A2 },
          { t: 'code', carry: true, q: 'Stage 3. Put it together in check-api.sh. If the status code isn’t 200, it prints `API down: ` and the code, and exits with 1. Otherwise it prints `Out of stock:` and then the names, one to a line.', setup: N4_JQ, alt: `sim api 503`,
            starter: N4_A2 + `\ncat > check-api.sh << 'EOF'\n#!/bin/bash\n\nEOF\nchmod +x check-api.sh\n`, hideGoal: true,
            verify: './check-api.sh; echo "code $?"',
            nudge: 'Keep the code in a variable with `code=$(…)`, using the stage 1 command without its `\\n`. Then an `if` that compares it with `"200"`, and the stage 2 command after it.',
            hint: '`code=$(curl -s -o /dev/null -w "%{http_code}" https://api.shop.example/v1/status)`, then `if [ "$code" != "200" ]; then`, `echo "API down: $code"`, `exit 1`, `fi`, then `echo "Out of stock:"` and the stage 2 line.',
            sol: N4_A3,
            why: 'The same script works for any API you rely on: check the status code first, and only then read the data. Run it from cron each morning, and a problem reaches you before a customer does.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'nw14', title: 'SSH, done properly',
    lessons: [
      {
        id: 'nw14l1', title: 'Your machines, by name', blurb: 'A config file for ssh',
        steps: [
          { t: 'learn', h: 'Typing less',
            md: 'Every ssh command so far has spelt out the user and the machine: `ssh sam@nas.home`. A config file, ~/.ssh/config, gives each machine a short name and remembers its details.\n\nA block starts with `Host` and the short name. The lines under it say where the machine really is, and who to log in as.',
            setup: N4_KEY, code: `cat > ~/.ssh/config << 'EOF'\nHost nas\n  HostName nas.home\n  User sam\nEOF\nssh nas hostname` },
          { t: 'learn', h: 'Everything uses it',
            md: 'The short name works wherever ssh does, so `scp` can copy from `nas:` too. A block can say more: `Port` for a machine that listens somewhere other than 22, and `IdentityFile` to choose which key to use.',
            setup: N4_CFG, code: `scp nas:readme.txt .\ncat readme.txt` },
          { t: 'choice', q: 'The config has a block `Host nas` with `User sam`. Which user does `ssh admin@nas uptime` log in as?',
            opts: ['admin: what you type in the command wins', 'sam: the config file always wins', 'Neither: the two clash, and ssh stops', 'root, as for any shared machine'], a: 0,
            why: 'Settings given in the command come first, and the config file only fills in what’s missing.' },
          { t: 'code', q: 'Write ~/.ssh/config so that `ssh nas` reaches nas.home as sam. Then run `hostname` on it, using the short name.', starter: `cat > ~/.ssh/config << 'EOF'\n\nEOF\n`, setup: N4_KEY,
            hideGoal: true, verify: 'ssh nas hostname; ssh nas whoami',
            must: [[/ssh\s+nas\s+hostname/, 'Finish by running `ssh nas hostname`, to try the short name.']],
            nudge: 'Three lines between the `EOF`s: `Host` and the short name, then `HostName` and `User`, indented under it.',
            hint: '`Host nas`, then `  HostName nas.home` and `  User sam`. After `EOF`: `ssh nas hostname`.',
            sol: `cat > ~/.ssh/config << 'EOF'\nHost nas\n  HostName nas.home\n  User sam\nEOF\nssh nas hostname` },
          { t: 'learn', h: 'When ssh refuses',
            md: 'ssh is fussy about its config file, on purpose: if anyone else could change it, they could point your short names at a machine of their own. When others can write to the file, ssh won’t read it at all.',
            setup: N4_CFG + `\nchmod 666 ~/.ssh/config`, code: `ssh nas hostname\nchmod 600 ~/.ssh/config\nssh nas hostname` },
          { t: 'code', q: 'ssh refuses to use the config file here, because of its permissions. Fix them, so that only you can read and write it, then run `hostname` on nas through the short name.', starter: ``, setup: N4_CFG + `\nchmod 664 ~/.ssh/config`,
            nudge: '`chmod` with three digits: 6 for you, and 0 for your group and everyone else.',
            hint: '`chmod 600 ~/.ssh/config`, then `ssh nas hostname`.',
            sol: `chmod 600 ~/.ssh/config\nssh nas hostname` }
        ]
      },
      {
        id: 'nw14l2', title: 'Tunnels, and a locked door', blurb: 'ssh -L, and the server’s own settings',
        steps: [
          { t: 'learn', h: 'A page only the NAS can reach',
            md: 'The NAS has an admin page on port 5000, and it only listens to itself, on localhost. Nothing else on the network can reach it, which is the safest way to run it. ssh can carry you there anyway.\n\n`-L 8080:localhost:5000` opens port 8080 on this machine, and sends whatever arrives through the ssh connection to port 5000, as seen from the NAS. `-f -N` leave the tunnel running in the background, with no command to run.',
            setup: N4_CFG, code: `ssh -f -N -L 8080:localhost:5000 nas\ncurl -s http://localhost:8080` },
          { t: 'choice', q: 'In `ssh -L 9000:localhost:5000 nas`, whose localhost is meant?',
            opts: ['The NAS’s own: the far end of the tunnel', 'This machine’s, where the tunnel starts', 'Every machine on the home network', 'The router’s, which passes traffic on'], a: 0,
            why: 'The address after the first port is looked up at the far end, so localhost there means the NAS itself. The first port is the one that opens here.' },
          { t: 'code', q: 'Open a tunnel so that port 9090 on this machine leads to the NAS admin page, on port 5000 of the NAS itself, and leave it running. Then fetch the page through it.', starter: ``, setup: N4_CFG,
            hideGoal: true, verify: 'curl -s http://localhost:9090 | grep title; ss -tln | grep -c 9090',
            nudge: '`-L` takes the port here, then where to go as the NAS sees it, then that port. `-f -N` leave it in the background.',
            hint: '`ssh -f -N -L 9090:localhost:5000 nas`, then `curl -s http://localhost:9090`.',
            sol: `ssh -f -N -L 9090:localhost:5000 nas\ncurl -s http://localhost:9090` },
          { t: 'learn', h: 'Closing it',
            md: 'The tunnel is an ordinary process. `ps` finds it, and `kill` with its number ends it. `pkill -f` ends every process whose whole command line matches.',
            setup: N4_CFG + `\nssh -f -N -L 8080:localhost:5000 nas`, code: `ps aux | grep "ssh -f"\npkill -f "ssh -f"\nss -tln` },
          { t: 'learn', h: 'Locking the door',
            md: 'Now the server side. This machine runs an SSH server too, with its settings in /etc/ssh/sshd_config. Two changes make it much harder to break into: `PasswordAuthentication no`, so that only keys get in, and `PermitRootLogin no`.\n\nA `#` at the start of a line means the line is only a reminder of the default. Before switching passwords off, make sure your own key works, or you could lock yourself out.',
            code: `grep -E "PasswordAuthentication|PermitRootLogin" /etc/ssh/sshd_config` },
          { t: 'learn', h: 'Test, then reload',
            md: '`sudo sshd -t` checks the file, and says nothing when it’s fine. A mistake would stop the server starting, so test first, every time. Then `sudo systemctl reload ssh` puts the new settings in force, without dropping anyone already connected. `sudo sshd -T` lists every setting, as the server sees it. On Ubuntu, files in /etc/ssh/sshd_config.d are read first, and the first value found wins, so `sshd -T` is the check that counts.',
            code: `sudo sed -i 's/^#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config\nsudo sshd -t\nsudo systemctl reload ssh\nsudo sshd -T | grep passwordauthentication` },
          { t: 'code', q: 'Stop anyone logging in as root over SSH: make the `PermitRootLogin` line say `PermitRootLogin no`. Test the file, and put the change in force.', starter: ``,
            hideGoal: true, verify: 'sudo sshd -T | grep permitrootlogin; sudo sshd -t && echo "no mistakes"',
            must: N4_RELOAD,
            nudge: 'Swap the commented line for a real one with `sed -i`, then the two commands from the last card: the test, and the reload.',
            hint: '`sudo sed -i \'s/^#PermitRootLogin prohibit-password/PermitRootLogin no/\' /etc/ssh/sshd_config`, then `sudo sshd -t` and `sudo systemctl reload ssh`.',
            sol: `sudo sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config\nsudo sshd -t\nsudo systemctl reload ssh` }
        ]
      },
      {
        id: 'nw14l3', title: 'Build: the NAS, safely', blurb: 'Three stages: a short name, a tunnel, and keys only', build: true,
        steps: [
          { t: 'learn', h: 'Reachable, and safe',
            md: 'This build sets up the way you’ll reach the NAS from now on: a short name, a tunnel to its admin page, and an SSH server on this machine that only keys can open.\n\nYour key is already on the NAS, so logging in works. It’s built in three stages, and your work carries on from one to the next.',
            setup: N4_KEY, code: `ssh sam@nas.home uptime` },
          { t: 'code', q: 'Stage 1. Give the NAS a short name, `nas`, in ~/.ssh/config: nas.home, as sam. Make the file readable by you only, then show the NAS’s uptime through the short name.', setup: N4_KEY,
            starter: `cat > ~/.ssh/config << 'EOF'\n\nEOF\n`, hideGoal: true, verify: 'ssh nas uptime; ssh nas whoami',
            nudge: '`Host`, then `HostName` and `User` under it. `chmod 600` for the file, then `ssh nas uptime`.',
            hint: 'Between the `EOF`s: `Host nas`, `  HostName nas.home`, `  User sam`. Then `chmod 600 ~/.ssh/config` and `ssh nas uptime`.',
            sol: N4_S1 },
          { t: 'code', carry: true, q: 'Stage 2. Open a tunnel so that port 8080 here leads to the NAS admin page, on the NAS’s own port 5000, and leave it running. Then fetch the page’s title line through it.', setup: N4_KEY,
            starter: N4_S1 + `\n`, hideGoal: true, verify: 'curl -s http://localhost:8080 | grep title; ssh nas hostname',
            nudge: '`ssh -f -N -L`, with the port here, `localhost`, and the port there. Then `curl` the page, and `grep` its title.',
            hint: '`ssh -f -N -L 8080:localhost:5000 nas`, then `curl -s http://localhost:8080 | grep title`.',
            sol: N4_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Now that your key works, switch password logins off on this machine’s SSH server: `PasswordAuthentication no`. Test the file, and put the change in force.', setup: N4_KEY,
            starter: N4_S2 + `\n`, hideGoal: true, verify: 'sudo sshd -T | grep passwordauthentication; sudo sshd -t && echo "no mistakes"; curl -s http://localhost:8080 | grep title',
            must: N4_RELOAD,
            nudge: 'The same three steps as for root logins: change the line with `sed -i`, test with `sshd -t`, then reload.',
            hint: '`sudo sed -i \'s/^#PasswordAuthentication yes/PasswordAuthentication no/\' /etc/ssh/sshd_config`, then `sudo sshd -t` and `sudo systemctl reload ssh`.',
            sol: N4_S3,
            why: 'Short names, a private page reached only through ssh, and a server that only keys can open: that’s how machines at home stay both easy to reach and hard to break into.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'nw15', title: 'A VPN of your own',
    lessons: [
      {
        id: 'nw15l1', title: 'Keys and a config', blurb: 'WireGuard on the machine at home',
        steps: [
          { t: 'learn', h: 'A way back home',
            md: 'A VPN lets your phone, out on mobile data, reach your home network as if it were on the Wi-Fi. WireGuard is a small, modern VPN built into Linux. This machine at home will be the server, and the phone a peer. The tools come in a package: `sudo apt install wireguard-tools`.\n\nEach side has a key pair: a private key it never shares, and a public key it hands over. `wg genkey` makes a private key, and `wg pubkey` works out the public one from it.',
            setup: N4_WG, code: `wg genkey | tee server.key | wg pubkey > server.pub\nchmod 600 server.key\ncat server.pub` },
          { t: 'choice', q: 'What does the phone need from this machine?',
            opts: ['Its public key, and the address and port to reach it', 'Its private key, so that both ends hold the same one', 'Both of its keys, to check one against the other', 'Nothing: WireGuard finds its peers by itself'], a: 0,
            why: 'Each side keeps its own private key, and is given the other’s public key. The phone also needs the endpoint: your home’s public address, and the port.' },
          { t: 'learn', h: 'The config file',
            md: 'The server’s settings go in /etc/wireguard/wg0.conf. `[Interface]` is this machine: its private key, its own address inside the VPN, and the port it listens on. Each `[Peer]` is a device that’s let in: its public key, and `AllowedIPs`, the address inside the VPN it may use.\n\nThe file holds a private key, so only root should be able to read it.',
            setup: N4_WGKEYS, code: N4_CONF + `\nsudo cat /etc/wireguard/wg0.conf` },
          { t: 'code', q: 'Write /etc/wireguard/wg0.conf for this machine: address 10.8.0.1/24, port 51820, and the private key in server.key. Add the phone as a peer, with the key in phone.pub, allowed 10.8.0.2/32. Then make the file readable by root only.', setup: N4_WGKEYS,
            starter: `sudo tee /etc/wireguard/wg0.conf > /dev/null << EOF\n[Interface]\n\n[Peer]\n\nEOF\n`, hideGoal: true,
            verify: 'sudo wg-quick up wg0 > /dev/null 2>&1; sudo wg show wg0; sudo ls -l /etc/wireguard/wg0.conf | cut -c1-10',
            nudge: 'Under `[Interface]`: `Address`, `ListenPort` and `PrivateKey`. Under `[Peer]`: `PublicKey` and `AllowedIPs`. `$(cat server.key)` puts a key in place. Then `sudo chmod 600` on the file.',
            hint: '`Address = 10.8.0.1/24`, `ListenPort = 51820`, `PrivateKey = $(cat server.key)`, then under `[Peer]`: `PublicKey = $(cat phone.pub)` and `AllowedIPs = 10.8.0.2/32`. After `EOF`: `sudo chmod 600 /etc/wireguard/wg0.conf`.',
            sol: N4_CONF },
          { t: 'learn', h: 'Up, and checking',
            md: '`sudo wg-quick up wg0` reads the file and brings the interface up. `sudo wg show` lists it, with its peers. A peer that has connected shows an endpoint and its latest handshake. One that hasn’t shows only its allowed addresses, as the phone does here: it doesn’t know this machine’s key yet.',
            setup: N4_WGKEYS + '\n' + N4_CONF, code: `sudo wg-quick up wg0\nsudo wg show` },
          { t: 'code', q: 'The config is written. Bring the WireGuard interface up, and show its status.', starter: ``, setup: N4_WGKEYS + '\n' + N4_CONF, show: true,
            nudge: '`wg-quick up` with the interface’s name, then `wg show`. Both need `sudo`.',
            hint: '`sudo wg-quick up wg0`, then `sudo wg show`.',
            sol: `sudo wg-quick up wg0\nsudo wg show` }
        ]
      },
      {
        id: 'nw15l2', title: 'Letting the phone in', blurb: 'Its settings, the firewall, and a handshake',
        steps: [
          { t: 'learn', h: 'The phone’s half',
            md: 'The WireGuard app on the phone has a config of its own. Its `[Peer]` is this machine: the server’s public key, the endpoint, which is your home’s public address and port 51820, and `AllowedIPs`, which says what goes through the VPN.\n\nIn these lessons, phone.conf is what the app shows. Its server key is still a placeholder.',
            setup: N4_WGUP, code: `cat phone.conf` },
          { t: 'learn', h: 'What goes through',
            md: '`AllowedIPs` on the phone is a choice. `192.168.1.0/24, 10.8.0.0/24` sends only traffic for home through the VPN, and everything else goes out as normal. `0.0.0.0/0` sends everything through home, which is worth it on café Wi-Fi you don’t trust, at the cost of some speed.',
            setup: N4_WGUP, code: `grep AllowedIPs phone.conf` },
          { t: 'choice', q: 'The phone’s `AllowedIPs` is `0.0.0.0/0`. What happens when it opens a news site?',
            opts: ['The request goes through home, then out to the site', 'It goes straight to the site, skipping the VPN', 'It fails, as only home addresses are allowed', 'It goes through the mobile company’s own VPN'], a: 0,
            why: '`0.0.0.0/0` covers every address, so everything goes down the tunnel to home first, and leaves for the internet from there.' },
          { t: 'code', q: 'Put this machine’s public key, from server.pub, into phone.conf in place of `SERVER_PUBLIC_KEY`.', starter: ``, setup: N4_WGUP,
            nudge: '`sed -i` with `s`, using `|` between the parts: keys can contain a `/`, which would confuse the usual divider. `$(cat server.pub)` puts the key in.',
            hint: '`sed -i "s|SERVER_PUBLIC_KEY|$(cat server.pub)|" phone.conf`.',
            sol: N4_FILL },
          { t: 'learn', h: 'The firewall, and the router',
            md: 'WireGuard listens on UDP port 51820. When this machine’s firewall is on, that port has to be let in: `sudo ufw allow 51820/udp`. The router must also send the port on to this machine, with a port-forwarding rule like the ones in Level 2, or the phone’s packets never arrive.\n\nWireGuard stays silent to anything without the right key, so the open port gives nothing away.',
            setup: N4_WGUP + '\n' + N4_FILL + `\nufw enable`, code: `sudo ufw status\nsudo wg show` },
          { t: 'code', q: 'The phone still can’t connect: the firewall is on, and blocks WireGuard’s port. Allow the port, for UDP only, then show the interface’s status with the handshake.', starter: ``, setup: N4_WGUP + '\n' + N4_FILL + `\nufw enable`, show: true,
            nudge: '`ufw allow` takes a port and a protocol: the number, a slash, and `udp`. Then `wg show`.',
            hint: '`sudo ufw allow 51820/udp`, then `sudo wg show`.',
            sol: `sudo ufw allow 51820/udp\nsudo wg show` }
        ]
      },
      {
        id: 'nw15l3', title: 'Build: a way home', blurb: 'Three stages: keys, the server, and the phone', build: true,
        steps: [
          { t: 'learn', h: 'From nothing to a handshake',
            md: 'This build sets up WireGuard from the start: keys, the server, and the phone’s side, ending with the phone connected and the firewall on. The tools are installed, and phone.pub and phone.conf come from the phone’s app.\n\nIt’s built in three stages, and your work carries on from one to the next.',
            setup: N4_WG, code: `cat phone.pub` },
          { t: 'code', q: 'Stage 1. Make this machine’s key pair: the private key in server.key, readable by you only, and the public key that goes with it in server.pub.', setup: N4_WG,
            starter: ``, hideGoal: true, verify: '[ "$(wg pubkey < server.key)" = "$(cat server.pub)" ] && echo "the keys match"; ls -l server.key | cut -c1-10',
            nudge: '`wg genkey` makes the private key. `tee` saves it and passes it on to `wg pubkey`. Then `chmod 600` the private key.',
            hint: '`wg genkey | tee server.key | wg pubkey > server.pub`, then `chmod 600 server.key`.',
            sol: N4_W1 },
          { t: 'code', carry: true, q: 'Stage 2. Write /etc/wireguard/wg0.conf: address 10.8.0.1/24, port 51820, this machine’s private key, and the phone as a peer, allowed 10.8.0.2/32. Make it readable by root only, and bring the interface up.', setup: N4_WG,
            starter: N4_W1 + `\n`, hideGoal: true,
            verify: 'sudo wg show wg0 | grep -c "allowed ips: 10.8.0.2/32"; [ "$(sudo wg show wg0 public-key)" = "$(cat server.pub)" ] && echo "the server key is in place"; sudo ls -l /etc/wireguard/wg0.conf | cut -c1-10',
            nudge: 'The same file as in the first lesson of this unit, then `sudo chmod 600` and `sudo wg-quick up wg0`.',
            hint: '`sudo tee /etc/wireguard/wg0.conf > /dev/null << EOF`, the `[Interface]` and `[Peer]` parts with `$(cat server.key)` and `$(cat phone.pub)`, `EOF`, then `sudo chmod 600 /etc/wireguard/wg0.conf` and `sudo wg-quick up wg0`.',
            sol: N4_W2 },
          { t: 'code', carry: true, q: 'Stage 3. Finish the phone’s side: put this machine’s public key into phone.conf. Switch the firewall on, with WireGuard’s UDP port allowed, and SSH’s port 22 too, so that you can’t lock yourself out. Then show the status, with the phone’s handshake.', setup: N4_WG,
            starter: N4_W2 + `\n`, hideGoal: true,
            verify: 'sudo wg show wg0 | grep -c "latest handshake"; sudo ufw status | grep -c ALLOW; grep -c SERVER_PUBLIC_KEY phone.conf',
            nudge: 'Three jobs: `sed -i` swaps the placeholder in phone.conf, two `ufw allow` rules and `ufw enable` set up the firewall, and `wg show` shows the result.',
            hint: '`sed -i "s|SERVER_PUBLIC_KEY|$(cat server.pub)|" phone.conf`, then `sudo ufw allow 22`, `sudo ufw allow 51820/udp`, `sudo ufw enable` and `sudo wg show`.',
            sol: N4_W3,
            why: 'Your phone can now reach home from anywhere, through one UDP port that answers nobody without the right key. That’s the idea behind WireGuard: small, quiet, and hard to get wrong.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'nw16', title: 'Your own domain',
    lessons: [
      {
        id: 'nw16l1', title: 'Records, and how long they last', blurb: 'TTLs, a domain’s own name server, and records for email',
        steps: [
          { t: 'learn', h: 'Time to live',
            md: 'Every DNS answer comes with a time to live, or TTL: the number of seconds anyone may keep a copy before asking again. Resolvers, such as the router or 1.1.1.1, keep answers for that long, so a change to a record can take up to one TTL to reach everyone.\n\n`dig +noall +answer` shows just the answer line. The number after the name is the TTL, counting down in the resolver’s copy.',
            code: `dig +noall +answer shop.example` },
          { t: 'learn', h: 'Asking the source',
            md: 'A domain’s records really live on its own name servers, listed in its NS records. Ask one of them directly, with `@`, and you get the record as it stands, with its full TTL, not a copy. `aa` in the flags means authoritative: this server is in charge of the name.',
            code: `dig NS shop.example +short\ndig @ns1.dnshost.example shop.example` },
          { t: 'choice', q: 'You change a record whose TTL is 3600. How long might some people still be sent to the old address?',
            opts: ['Up to an hour, until their copies run out', 'Not at all: a change reaches everyone at once', '3600 days, the age of the record itself', 'Until the domain is next renewed'], a: 0,
            why: '3600 seconds is an hour. A resolver that fetched the record just before the change keeps its copy until the TTL runs out.' },
          { t: 'learn', h: 'Records for email',
            md: 'Two TXT records stop others sending email that pretends to be from your domain. SPF, on the domain itself, lists the servers allowed to send its mail. DMARC, on `_dmarc` and then the domain, tells other mail servers what to do with mail that fails the checks: `p=quarantine` means put it in the spam folder.',
            code: `dig TXT shop.example +short\ndig TXT _dmarc.shop.example +short` },
          { t: 'code', q: 'Show shop.example’s DMARC policy: only the TXT record of `_dmarc.shop.example`, with nothing around it.', starter: ``,
            nudge: '`dig` with the record type, the name, and `+short`.',
            hint: '`dig TXT _dmarc.shop.example +short`.',
            alt: `sim txt _dmarc.shop.example "v=DMARC1; p=reject"`,
            sol: `dig TXT _dmarc.shop.example +short` },
          { t: 'code', q: 'Show only the answer line for shop.example, as the domain’s own name server, ns1.dnshost.example, gives it.', starter: ``, alt: `sim ttl shop.example 900`,
            nudge: '`@` and the server’s name choose who to ask. `+noall +answer` keeps only the answer.',
            hint: '`dig +noall +answer @ns1.dnshost.example shop.example`.',
            sol: N4_D1 }
        ]
      },
      {
        id: 'nw16l2', title: 'Testing before you switch', blurb: 'curl --resolve, and the order of a move',
        steps: [
          { t: 'learn', h: 'A new server',
            md: 'The shop is moving to a new server, at 203.0.113.50. Before the DNS changes, you’ll want to know that the new server really works. Asking it by its address fails, though: its certificate is for the name, not the number.',
            code: `curl -I https://203.0.113.50` },
          { t: 'learn', h: 'curl --resolve',
            md: '`--resolve` tells curl: for this name and port, use this address, and skip DNS. The request is exactly what a visitor’s browser will send after the move, name and all, so the certificate checks out. The `server:` header shows which machine answered.',
            code: `curl -sI https://shop.example | grep server\ncurl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep server` },
          { t: 'choice', q: 'Why test with `--resolve`, rather than adding the new address to /etc/hosts?',
            opts: ['Both work, but --resolve changes nothing else on the machine', '/etc/hosts can’t hold an address for a name with dots in it', '--resolve also changes the DNS for everyone else', '/etc/hosts only works for addresses on the home network'], a: 0,
            why: 'A line in /etc/hosts works too, but it changes the name for every program until you remember to take it out. `--resolve` lasts for one command.' },
          { t: 'code', q: 'Check the new server before the move: fetch only the headers of https://shop.example from 203.0.113.50, and show only the `server:` line.', starter: ``,
            nudge: '`-sI` for the headers, `--resolve` with the name, port and address, and `grep` for the line you want.',
            hint: '`curl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep server`.',
            alt: `sim server new.shop.example caddy`,
            sol: `curl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep server` },
          { t: 'learn', h: 'The order of a move',
            md: 'A move with no gap goes in four steps:\n\n1. At least one old TTL ahead, lower the TTL at the DNS host, to 300 seconds say, so that copies don’t last long.\n2. Test the new server with `--resolve`.\n3. Change the record at the DNS host.\n4. Check that the name server has it. Wait out the TTL before switching the old server off.\n\nHere the record has just been changed: the name server has the new address, and the resolver’s copy is still the old one.',
            setup: `sim ttl shop.example 300\nsim move shop.example 203.0.113.50`, code: `dig +short @ns1.dnshost.example shop.example\ndig +short shop.example` },
          { t: 'code', q: 'The record has just been changed at the DNS host. Show the address that shop.example’s own name server gives for it now, and nothing else.', starter: ``, setup: `sim ttl shop.example 300\nsim move shop.example 203.0.113.50`,
            nudge: 'Your resolver still has its copy of the old address, so ask the name server itself, with `@`. `+short` keeps only the address.',
            hint: '`dig +short @ns1.dnshost.example shop.example`.',
            alt: `sim move shop.example 203.0.113.51`,
            sol: `dig +short @ns1.dnshost.example shop.example` }
        ]
      },
      {
        id: 'nw16l3', title: 'Build: moving the shop', blurb: 'Three stages: before, during and after', build: true,
        steps: [
          { t: 'learn', h: 'A move nobody notices',
            md: 'This build moves the shop’s site to its new server, 203.0.113.50, checking at each step: before the move, while it’s ready to go, and after. Each stage’s commands stay as a record of the checks.\n\nIt’s built in three stages, and your work carries on from one to the next.',
            code: `dig NS shop.example +short` },
          { t: 'code', q: 'Stage 1. Before. Show the answer line for shop.example from its own name server, ns1.dnshost.example, to see the TTL you’re working with.', starter: ``, alt: `sim ttl shop.example 7200`,
            nudge: '`dig` with `@` for the name server, and `+noall +answer` for the line alone.',
            hint: '`dig +noall +answer @ns1.dnshost.example shop.example`.',
            sol: N4_D1 },
          { t: 'code', carry: true, q: 'Stage 2. A day later, the TTL is down to 300. Test the new server: from 203.0.113.50, show the status line and the `server:` line of https://shop.example.', setup: `sim ttl shop.example 300`,
            starter: N4_D1 + `\n`,
            nudge: '`curl -sI` with `--resolve`, then `grep -E` with both starts of line, joined by `|`.',
            hint: '`curl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep -E "^HTTP|^server"`.',
            alt: `sim server new.shop.example caddy`,
            sol: N4_D2 },
          { t: 'code', carry: true, q: 'Stage 3. After. The record has been changed, and the old copies have had time to run out. Fetch the site the normal way, with no `--resolve`, and show the `server:` line, to prove that visitors now reach the new server.', setup: `sim ttl shop.example 300\nsim move shop.example 203.0.113.50\nsim expire shop.example`,
            starter: N4_D2 + `\n`,
            mustNot: [[/--resolve[^\n]*\|\s*grep\s+server\s*$/, 'Fetch it the normal way, as a visitor would, with no `--resolve`.']],
            nudge: 'The same `curl -sI` as before, without `--resolve`, and `grep` for the server line.',
            hint: '`curl -sI https://shop.example | grep server`.',
            alt: `sim server new.shop.example caddy`,
            sol: N4_D3,
            why: 'That completes Level 4. You’ve talked to an API and read its answers, reached a private page through ssh, given a phone a way home, and moved a website without a gap: the everyday work of keeping a network useful.' }
        ]
      }
    ]
  }
);
