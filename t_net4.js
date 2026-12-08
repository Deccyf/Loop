// Tests for what the practice machine gained for Level 4 of the Networking course: a JSON API and curl's options for talking to it,
// jq, the ssh config file and tunnels, the SSH server's settings, WireGuard, and DNS from a domain's own name server.
// Run: node t_net4.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
function t(name, code, want, setup) {
  const r = c.LOOP_SH.run(code, { world: 'net', setup: setup || '' });
  const got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
function e(name, code, want, setup) {                 // what goes to the error stream
  const r = c.LOOP_SH.run(code, { world: 'net', setup: setup || '' });
  if (String(r.err || '').indexOf(want) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want an error with: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(r.err)); }
}
function k(name, step, code, ok, msg) {               // a task's judge
  const r = c.LOOP_SH.check(step, code, 'net');
  if (r.ok === ok && (!msg || String(r.msg || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify({ ok: r.ok, msg: r.msg, kind: r.kind })); }
}
const API = 'https://api.shop.example/v1', TOKEN = 'echo "demo-7f3k9q" > ~/.shop-token', AUTH = '-H "Authorization: Bearer $(cat ~/.shop-token)"';

/* ── the API, and curl's options ── */
t('status', `curl -s ${API}/status`, '{"status":"ok","version":"2.4.1"}');
t('-i shows headers, a blank line, then the body', `curl -si ${API}/products/9`, 'HTTP/2 404\nserver: nginx\ncontent-type: application/json\ncontent-length: 24\n\n{"error":"no product 9"}');
t('-I alone', `curl -sI ${API}/status`, 'HTTP/2 200\nserver: nginx\ncontent-type: application/json\ncontent-length: 33');
t('no token', `curl -s ${API}/orders`, '{"error":"missing token"}');
t('wrong token', `curl -s -H "Authorization: Bearer nope" ${API}/orders`, '{"error":"bad token"}');
t('header names ignore capitals', `curl -s -H "authorization: bearer demo-7f3k9q" ${API}/orders/A-1001`, '{"id":"A-1001","product":1,"qty":2,"total":9,"status":"sent"}');
t('token from a file', `curl -s ${AUTH} ${API}/orders/A-1002`, '{"id":"A-1002","product":3,"qty":1,"total":4.2,"status":"waiting"}', TOKEN);
t('POST with -X, -H and -d', `curl -s -X POST ${AUTH} -H "Content-Type: application/json" -d '{"product":1,"qty":2}' ${API}/orders`, '{"id":"A-1003","product":1,"qty":2,"total":9,"status":"waiting"}', TOKEN);
t('-d alone means POST', `curl -s ${AUTH} -H "Content-Type: application/json" -d '{"product":3,"qty":1}' ${API}/orders`, '{"id":"A-1003","product":3,"qty":1,"total":4.2,"status":"waiting"}', TOKEN);
t('--json', `curl -s ${AUTH} --json '{"product":1,"qty":1}' ${API}/orders`, '{"id":"A-1003","product":1,"qty":1,"total":4.5,"status":"waiting"}', TOKEN);
t('the body from a file', `echo '{"product":1,"qty":3}' > order.json\ncurl -s ${AUTH} -H "Content-Type: application/json" -d @order.json ${API}/orders`, '{"id":"A-1003","product":1,"qty":3,"total":13.5,"status":"waiting"}', TOKEN);
t('without the JSON content type', `curl -s ${AUTH} -d '{"product":1,"qty":2}' ${API}/orders`, '{"error":"send JSON, with Content-Type: application/json"}', TOKEN);
t('broken JSON', `curl -s ${AUTH} --json '{product:1}' ${API}/orders`, '{"error":"the body is not valid JSON"}', TOKEN);
t('missing field', `curl -s ${AUTH} --json '{"product":1}' ${API}/orders`, '{"error":"qty is required"}', TOKEN);
t('out of stock', `curl -s ${AUTH} --json '{"product":2,"qty":1}' ${API}/orders`, '{"error":"Black tea is out of stock"}', TOKEN);
t('not enough', `curl -s ${AUTH} --json '{"product":3,"qty":9}' ${API}/orders`, '{"error":"only 5 Mint tea left"}', TOKEN);
t('orders are remembered, and stock goes down', `curl -s ${AUTH} --json '{"product":3,"qty":2}' ${API}/orders > /dev/null\ncurl -s ${API}/products/3\ncurl -s ${AUTH} ${API}/orders | grep -o '"count":[0-9]*'`, '{"id":3,"name":"Mint tea","price":4.2,"stock":3}\n"count":3', TOKEN);
t('DELETE', `curl -s -X DELETE ${AUTH} ${API}/orders/A-1002\ncurl -s ${AUTH} ${API}/orders/A-1002`, '{"deleted":"A-1002"}\n{"error":"no order A-1002"}', TOKEN);
t('DELETE a sent order', `curl -s -X DELETE ${AUTH} ${API}/orders/A-1001`, '{"error":"A-1001 has already been sent"}', TOKEN);
t('wrong method', `curl -s -X DELETE ${API}/status`, '{"error":"use GET"}');
t('a second report too soon', `curl -s ${AUTH} ${API}/report\ncurl -si ${AUTH} ${API}/report | grep -E "^HTTP|retry"`, '{"orders":2,"takings":13.2}\nHTTP/2 429\nretry-after: 60', TOKEN);
t('-w with the status code', `curl -s -o /dev/null -w "%{http_code}\\n" ${API}/nothing`, '404');
t('-f: exit 22 on an error', `curl -sf ${API}/nothing\necho "exit $?"`, 'exit 22');
e('-f shows why without -s', `curl -f ${API}/nothing`, 'curl: (22) The requested URL returned error: 404');
t('plain http is sent to https', `curl -sI http://api.shop.example/v1/status`, 'HTTP/1.1 301 Moved Permanently\nlocation: https://api.shop.example/v1/status\ncontent-length: 0');
t('scene: stock', `curl -s ${API}/products/2`, '{"id":2,"name":"Black tea","price":3.9,"stock":7}', 'sim stock 2 7');
t('scene: price', `curl -s ${API}/products/2`, '{"id":2,"name":"Black tea","price":4.1,"stock":0}', 'sim price 2 4.1');
t('scene: the API is down', `curl -s -o /dev/null -w "%{http_code}" ${API}/status`, '503', 'sim api 503');
t('scene: an order is sent', `curl -s ${AUTH} ${API}/orders/A-1002`, '{"id":"A-1002","product":3,"qty":1,"total":4.2,"status":"sent"}', TOKEN + '\nsim order A-1002 sent');
e('an option with nothing after it', `curl -H`, 'curl: option -H: requires parameter');

/* ── jq ── */
const JQ = 'apt install -y jq', P = `curl -s ${API}/products | `;
e('jq needs installing', `echo '{}' | jq .`, "Command 'jq' not found, but can be installed with:");
t('jq . lays it out', `echo '{"a":1,"b":[2,3]}' | jq .`, '{\n  "a": 1,\n  "b": [\n    2,\n    3\n  ]\n}', JQ);
t('a field', P + `jq '.count'`, '3', JQ);
t('an item and a field in it', P + `jq '.items[1].name'`, '"Black tea"', JQ);
t('from the end', P + `jq '.items[-1].id'`, '3', JQ);
t('every item', P + `jq -r '.items[] | .name'`, 'Green tea\nBlack tea\nMint tea', JQ);
t('.items[].name for short', P + `jq -r '.items[].name'`, 'Green tea\nBlack tea\nMint tea', JQ);
t('select', P + `jq -r '.items[] | select(.stock == 0) | .name'`, 'Black tea', JQ);
t('select with and', P + `jq -r '.items[] | select(.stock > 0 and .price < 4.4) | .name'`, 'Mint tea', JQ);
t('length and keys', P + `jq '.items | length'\n` + P + `jq -c '.items[0] | keys'`, '3\n["id","name","price","stock"]', JQ);
t('map and add', P + `jq '[.items[].price] | add'\n` + P + `jq -c 'map(.x)?'`, '12.6', JQ);
t('text with values in it', P + `jq -r '.items[] | "\\(.id) \\(.name)"'`, '1 Green tea\n2 Black tea\n3 Mint tea', JQ);
t('an object of your own', P + `jq -c '.items[] | {name, left: .stock}'`, '{"name":"Green tea","left":12}\n{"name":"Black tea","left":0}\n{"name":"Mint tea","left":5}', JQ);
t('sort_by and a pipe', P + `jq -r '.items | sort_by(.price) | .[0].name'`, 'Black tea', JQ);
t('a missing field is null', P + `jq '.items[0].colour'`, 'null', JQ);
t('alternative', P + `jq '.items[0].colour // "none"'`, '"none"', JQ);
t('@csv', P + `jq -r '.items[] | [.id, .name] | @csv'`, '1,"Green tea"\n2,"Black tea"\n3,"Mint tea"', JQ);
t('a file instead of a pipe', `echo '{"x":5}' > a.json\njq '.x' a.json`, '5', JQ);
e('indexing a number', P + `jq '.count.name'`, 'jq: error (at <stdin>:1): Cannot index number with "name"', JQ);
e('iterating a number', P + `jq '.count[]'`, 'Cannot iterate over number (3)', JQ);
e('a filter with a mistake', P + `jq '.items[0'`, 'jq: 1 compile error', JQ);
e('an unknown function', P + `jq 'frobnicate'`, 'frobnicate/0 is not defined', JQ);
e('not JSON', `echo 'hello' | jq .`, 'jq: parse error', JQ);
t('exit status with -e', `echo '{"a":false}' | jq -e '.a'\necho "exit $?"`, 'false\nexit 1', JQ);

/* ── ssh: the config file, tunnels ── */
const KEY = 'ssh-keygen -q\nssh-copy-id sam@nas.home', CFG = KEY + "\ncat > ~/.ssh/config << 'EOF'\nHost nas\n  HostName nas.home\n  User sam\nEOF\nchmod 600 ~/.ssh/config";
t('a short name', 'ssh nas hostname\nssh nas whoami', 'nas\nsam', CFG);
t('a user in the command wins', 'ssh admin@nas whoami', 'admin', CFG + '\nssh-copy-id admin@nas.home');
t('scp through a short name', 'scp nas:readme.txt .\ncat readme.txt', 'This NAS keeps the household backups.', CFG);
e('writable by others: refused', 'ssh nas hostname', 'Bad owner or permissions on /home/sam/.ssh/config', CFG + '\nchmod 664 ~/.ssh/config');
e('a missing key file', 'ssh nas hostname', 'no such identity: /home/sam/.ssh/id_rsa', CFG + '\necho "  IdentityFile ~/.ssh/id_rsa" >> ~/.ssh/config');
t('the = form', 'ssh box hostname', 'nas', KEY + "\nprintf 'Host box\\n HostName=nas.home\\n' > ~/.ssh/config\nchmod 600 ~/.ssh/config");
t('a tunnel', 'ssh -f -N -L 8080:localhost:5000 nas\ncurl -s http://localhost:8080 | grep title\nss -tln | grep 8080', '<title>NAS admin</title>\nLISTEN  127.0.0.1:8080    ', CFG);
t('a tunnel with grouped flags', 'ssh -fN -L 9090:localhost:5000 nas\ncurl -s http://localhost:9090 | grep -c NAS', '2', CFG);
t('LocalForward in the config', "echo '  LocalForward 8181 localhost:5000' >> ~/.ssh/config\nssh -f -N nas\ncurl -s http://localhost:8181 | grep -c title", '1', CFG);
e('a tunnel needs -f -N here', 'ssh -L 8080:localhost:5000 nas', 'add -f -N', CFG);
e('a port already in use', 'ssh -f -N -L 631:localhost:5000 nas', 'Address already in use', CFG);
e('nothing at the far end', 'ssh -f -N -L 8080:localhost:6000 nas\ncurl http://localhost:8080', 'curl: (52) Empty reply from server', CFG);
t('kill ends a tunnel', 'ssh -f -N -L 8080:localhost:5000 nas\npkill -f "ssh -f"\nss -tln | grep -c 8080', '0', CFG);
e('tunnels need a key too', 'ssh -f -N -L 8080:localhost:5000 sam@nas.home', 'Permission denied (publickey)');

/* ── the SSH server's settings ── */
t('sshd -t is quiet when all is well', 'sudo sshd -t\necho "exit $?"', 'exit 0');
t('sshd -T lists the defaults', 'sudo sshd -T | grep -E "^password|^permitroot"', 'passwordauthentication yes\npermitrootlogin without-password');
t('a change shows in sshd -T', "sudo sed -i 's/^#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config\nsudo sshd -T | grep ^password", 'passwordauthentication no');
t('the first setting wins', "echo 'PasswordAuthentication no' | sudo tee -a /etc/ssh/sshd_config > /dev/null\necho 'PasswordAuthentication yes' | sudo tee -a /etc/ssh/sshd_config > /dev/null\nsudo sshd -T | grep ^password", 'passwordauthentication no');
e('a misspelt setting', "echo 'PasswordAuthenticaton no' | sudo tee -a /etc/ssh/sshd_config > /dev/null\nsudo sshd -t", 'line 17: Bad configuration option: PasswordAuthenticaton');
e('reload refuses a broken file', "echo 'Nonsense here' | sudo tee -a /etc/ssh/sshd_config > /dev/null\nsudo systemctl reload ssh", 'Job for ssh.service failed');
e('sshd -t needs root', 'sshd -t', 'needs root');
k('judge: edited but not reloaded', { sol: "sudo sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config\nsudo systemctl reload ssh" },
  "sudo sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config", false, 'still running with its old settings');
k('judge: edited and reloaded', { sol: "sudo sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config\nsudo systemctl reload ssh" },
  "sudo sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config\nsudo systemctl restart ssh", true);

/* ── WireGuard ── */
const WG = 'apt install -y wireguard-tools\nsim phone', KEYS = WG + '\nwg genkey | tee server.key | wg pubkey > server.pub\nchmod 600 server.key';
const CONF = 'sudo tee /etc/wireguard/wg0.conf > /dev/null << EOF\n[Interface]\nAddress = 10.8.0.1/24\nListenPort = 51820\nPrivateKey = $(cat server.key)\n\n[Peer]\nPublicKey = $(cat phone.pub)\nAllowedIPs = 10.8.0.2/32\nEOF\nsudo chmod 600 /etc/wireguard/wg0.conf';
const FILL = 'sed -i "s|SERVER_PUBLIC_KEY|$(cat server.pub)|" phone.conf';
t('keys are worked out, the same each time', 'wg genkey\nwg genkey | wg pubkey', 'YTM2ZDBiZTFmNjNjOTFlOThhYmUyM2UzMzdmMjZmOGY=\nYWU5YjAzYTc4MTg3ZGZiNDQ5ZWFjODNkMjE2OWE1ODQ=', WG);
t('a public key matches its private key', '[ "$(wg pubkey < server.key)" = "$(cat server.pub)" ] && echo match', 'match', KEYS);
e('pubkey of nonsense', 'echo nonsense | wg pubkey', 'Key is not the correct length or format', WG);
e('wg show needs root', 'wg show', 'Operation not permitted', WG);
e('wg-quick needs root', 'wg-quick up wg0', 'must be run as root', WG);
e('no config yet', 'sudo wg-quick up wg0', "/etc/wireguard/wg0.conf' does not exist", WG);
t('the folder is root’s alone', 'sudo ls -ld /etc/wireguard | cut -c1-10', 'drwx------', WG);
t('up', 'sudo wg-quick up wg0', '[#] ip link add wg0 type wireguard\n[#] wg setconf wg0 /dev/fd/63\n[#] ip -4 address add 10.8.0.1/24 dev wg0\n[#] ip link set mtu 1420 up dev wg0', KEYS + '\n' + CONF);
e('world readable: a warning', 'sudo wg-quick up wg0', "is world accessible", KEYS + '\n' + CONF + '\nchmod 644 /etc/wireguard/wg0.conf');
e('a bad key', 'sudo wg-quick up wg0', 'Configuration parsing error', KEYS + "\nprintf '[Interface]\\nPrivateKey = oops\\n' > /etc/wireguard/wg0.conf");
e('a line it can’t read', 'sudo wg-quick up wg0', 'Line unrecognized: `Nonsense', KEYS + '\n' + CONF + "\necho 'Nonsense' >> /etc/wireguard/wg0.conf");
e('twice', 'sudo wg-quick up wg0\nsudo wg-quick up wg0', "`wg0' already exists", KEYS + '\n' + CONF);
t('show: no handshake yet', 'sudo wg show | grep -c handshake\nsudo wg show | grep "allowed ips"', '0\n  allowed ips: 10.8.0.2/32', KEYS + '\n' + CONF + '\nwg-quick up wg0');
t('the phone connects once it has the key', 'sudo wg show | grep handshake', '  latest handshake: 14 seconds ago', KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL);
t('the firewall blocks it', 'sudo wg show | grep -c handshake', '0', KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL + '\nufw enable');
t('the firewall lets it in', 'sudo ufw allow 51820/udp > /dev/null\nsudo wg show | grep -c handshake\nsudo ufw status | grep 51820', '1\n51820/udp     ALLOW       Anywhere', KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL + '\nufw enable');
t('a tcp-only rule doesn’t', 'sudo ufw allow 51820/tcp > /dev/null\nsudo wg show | grep -c handshake', '0', KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL + '\nufw enable');
t('the wrong port in the phone’s endpoint', "sed -i 's/:51820/:51821/' phone.conf\nsudo wg show | grep -c handshake", '0', KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL);
t('the phone’s address not allowed', 'sudo wg show | grep -c handshake', '0', KEYS + '\n' + CONF.replace('10.8.0.2/32', '10.8.0.3/32') + '\nwg-quick up wg0\n' + FILL);
t('show one value', 'sudo wg show wg0 listen-port', '51820', KEYS + '\n' + CONF + '\nwg-quick up wg0');
t('down', 'sudo wg-quick down wg0\nsudo wg show', '[#] ip link delete dev wg0', KEYS + '\n' + CONF + '\nwg-quick up wg0');
k('judge: up, phone not connected', { sol: 'sudo wg-quick up wg0', setup: KEYS + '\n' + CONF + '\n' + FILL }, 'sudo wg-quick down wg0', false, 'should be up');
k('judge: the firewall still closed', { sol: 'sudo ufw allow 51820/udp', setup: KEYS + '\n' + CONF + '\nwg-quick up wg0\n' + FILL + '\nufw enable' }, 'sudo ufw allow 22', false, 'firewall');

/* ── DNS: TTLs, a domain's own name server, a move ── */
t('the resolver’s copy counts down', 'dig +noall +answer shop.example', 'shop.example.   2232   IN   A   198.51.100.7');
t('the name server gives the full TTL, as the authority', 'dig @ns1.dnshost.example shop.example | head -2', ';; ->>HEADER<<- status: NOERROR\n;; flags: qr aa rd');
t('a resolver isn’t the authority', 'dig shop.example | head -2', ';; ->>HEADER<<- status: NOERROR\n;; flags: qr rd ra');
t('the name server answers for its own names only', 'dig @ns1.dnshost.example loop.example | head -1', ';; ->>HEADER<<- status: REFUSED');
t('DMARC', 'dig TXT _dmarc.shop.example +short', '"v=DMARC1; p=quarantine; rua=mailto:dmarc@shop.example"');
t('no A record for _dmarc', 'dig +short _dmarc.shop.example', '');
t('scene: ttl', 'dig +noall +answer @ns1.dnshost.example shop.example', 'shop.example.   300   IN   A   198.51.100.7', 'sim ttl shop.example 300');
t('scene: moved, and the copies not yet expired', 'dig +short @ns1.dnshost.example shop.example\ndig +short shop.example\ncurl -sI https://shop.example | grep server', '203.0.113.50\n198.51.100.7\nserver: cloudfront', 'sim move shop.example 203.0.113.50');
t('scene: expired', 'dig +short shop.example\ndig +short www.shop.example\ncurl -sI https://www.shop.example | grep server', '203.0.113.50\nshop.example.\n203.0.113.50\nserver: nginx', 'sim move shop.example 203.0.113.50\nsim expire shop.example');
t('--resolve reaches the new server, certificate and all', 'curl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep server', 'server: nginx');
e('by address, the certificate doesn’t match', 'curl -I https://203.0.113.50', 'no alternative certificate subject name matches');
t('--resolve only for its own name and port', 'curl -sI --resolve shop.example:80:203.0.113.50 https://shop.example | grep server', 'server: cloudfront');
t('the www name is on the certificate', 'curl -sI https://www.shop.example | grep server', 'server: cloudfront');
t('scene: txt', 'dig TXT _dmarc.shop.example +short', '"v=DMARC1; p=reject"', 'sim txt _dmarc.shop.example "v=DMARC1; p=reject"');
t('scene: server', 'curl -sI --resolve shop.example:443:203.0.113.50 https://shop.example | grep server', 'server: caddy', 'sim server new.shop.example caddy');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
