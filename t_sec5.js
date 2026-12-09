// Tests for what the practice machine gained for Level 5 of the Ethical hacking course: gzip, gunzip, zcat and zgrep over rotated
// logs, logger and journalctl -t, date -u, the shop API's keys (made, listed, revoked), TLS versions tested one at a time on the
// practice sites and on this machine's own nginx (ssl_protocols, add_header always), and the scenes sim authlogs, incident and keyleak.
// Run: node t_sec5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
const out = (code, setup) => c.LOOP_SH.run(code, { world: 'sec', setup: setup || '' });
function t(name, code, want, setup) {
  const r = out(code, setup), got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
function has(name, code, bit, setup) {
  const r = out(code, setup), got = r.runs.map(x => x.out).join('\n');
  if (got.indexOf(bit) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got:  ' + JSON.stringify(got)); }
}
function e(name, code, want, setup) {
  const r = out(code, setup);
  if (String(r.err || '').indexOf(want) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want an error with: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(r.err)); }
}
function k(name, step, code, okay, msg) {
  const r = c.LOOP_SH.check(step, code, 'sec');
  if (r.ok === okay && (!msg || String(r.msg || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify({ ok: r.ok, msg: r.msg, kind: r.kind })); }
}
const LOGS = 'sim authlogs';
/* ── rotated logs ── */
t('the rotated files, oldest compressed', 'ls -1 /var/log/auth.log*', '/var/log/auth.log\n/var/log/auth.log.1\n/var/log/auth.log.2.gz\n/var/log/auth.log.3.gz', LOGS);
has('rotation dates', 'ls -l /var/log/auth.log*', 'Dec  5 09:15 /var/log/auth.log.1\n-rw-r----- 1 root adm 1092 Nov 28 09:15 /var/log/auth.log.2.gz', LOGS);
t('grep misses the compressed weeks', 'grep -h "Failed password" /var/log/auth.log* | wc -l', '21', LOGS);
t('zgrep reads them all', 'zgrep -h "Failed password" /var/log/auth.log* | wc -l', '31', LOGS);
t('zgrep -c, a count for each file', 'zgrep -c "Failed password" /var/log/auth.log*', '/var/log/auth.log:7\n/var/log/auth.log.1:14\n/var/log/auth.log.2.gz:7\n/var/log/auth.log.3.gz:3', LOGS);
has('zgrep with names', 'zgrep "git from" /var/log/auth.log*', '/var/log/auth.log.3.gz:Nov 17 03:30:41 loop sshd[1403]: Failed password for invalid user git from 192.0.2.77', LOGS);
t('zgrep -l', 'zgrep -l "Nov 26" /var/log/auth.log*', '/var/log/auth.log.2.gz', LOGS);
t('zgrep: one file, no name', 'zgrep -c root /var/log/auth.log.3.gz', '2', LOGS);
t('every week, by address', 'zgrep -h "Failed password" /var/log/auth.log* | grep -o "from [0-9.]*" | sort | uniq -c | sort -rn', '     17 from 192.0.2.77\n     12 from 203.0.113.66\n      2 from 198.51.100.200', LOGS);
t('each file is in time order', 'zcat /var/log/auth.log.2.gz | cut -c1-6 | uniq', 'Nov 23\nNov 24\nNov 26', LOGS);
t('zcat', 'zcat /var/log/auth.log.3.gz | head -1', 'Nov 17 03:30:00 loop sshd[1400]: Failed password for root from 192.0.2.77 port 51800 ssh2', LOGS);
e('zcat on a file that isn’t compressed', 'zcat /var/log/auth.log.1', 'gzip: /var/log/auth.log.1: not in gzip format', LOGS);
has('file knows a compressed log', 'file /var/log/auth.log.2.gz', '/var/log/auth.log.2.gz: gzip compressed data, was "auth.log.2", from Unix', LOGS);
t('gzip and gunzip', 'cp notes.txt n.txt\ngzip n.txt\nls n.*\nzcat n.txt.gz | head -1\ngunzip n.txt.gz\nls n.*\nhead -1 n.txt', 'n.txt.gz\nBuy milk\nn.txt\nBuy milk');
t('gzip -k keeps the original', 'cp notes.txt n.txt\ngzip -k n.txt\nls -1 n.*', 'n.txt\nn.txt.gz');
e('gzip: already compressed', 'cp notes.txt n.txt\ngzip n.txt\ngzip n.txt.gz', 'gzip: n.txt.gz already has .gz suffix -- unchanged');
has('gzip keeps the permissions', 'cp notes.txt n.txt\nchmod 600 n.txt\ngzip n.txt\nls -l n.txt.gz', '-rw------- 1 sam sam');
/* ── logger, journalctl -t, date -u ── */
t('logger and journalctl -t', 'logger -t authwatch "ALERT 192.0.2.77 17"\njournalctl -t authwatch', 'Dec  6 10:30:00 loop authwatch: ALERT 192.0.2.77 17');
t('logger: in syslog too', 'logger -t authwatch "x y"\ntail -1 /var/log/syslog', 'Dec  6 10:30:00 loop authwatch: x y');
t('logger: the user’s name by default', 'logger hello\njournalctl -t sam -o cat', 'hello');
t('journalctl -t: nothing yet', 'journalctl -t authwatch', '-- No entries --');
t('date -u', 'date -u\ndate -u +%FT%TZ', 'Sun  6 Dec 10:30:00 UTC 2026\n2026-12-06T10:30:00Z');
t('date: as before', 'date', 'Sun  6 Dec 10:30:00 GMT 2026');
/* ── the API's keys ── */
const API = 'https://api.shop.example/v1', H = (k) => `-H "Authorization: Bearer ${k}"`;
t('keys: listed', `curl -s ${H('demo-7f3k9q')} ${API}/keys`, '{"keys":[{"id":"key_1","created":"2026-03-02","last_used":"2026-12-06T09:58:11Z","last_ip":"203.0.113.77","revoked":false}]}');
has('keys: the leak shows', `curl -s ${H('demo-7f3k9q')} ${API}/keys`, '"last_used":"2026-12-06T03:12:44Z","last_ip":"203.0.113.66"', 'sim keyleak');
t('keys: a new one', `curl -s -X POST ${H('demo-7f3k9q')} ${API}/keys`, '{"id":"key_2","token":"live-b10253","created":"2026-12-06"}');
t('keys: the new one works', `n=$(curl -s -X POST ${H('demo-7f3k9q')} ${API}/keys | jq -r .token)\ncurl -s -o /dev/null -w "%{http_code}" ${H('$n')} ${API}/orders`, '200', 'apt install -y jq');
t('keys: revoked with the new one', `n=$(curl -s -X POST ${H('demo-7f3k9q')} ${API}/keys | jq -r .token)\ncurl -s -X DELETE ${H('$n')} ${API}/keys/key_1\ncurl -s ${H('demo-7f3k9q')} ${API}/orders`, '{"revoked":"key_1"}\n{"error":"token revoked"}', 'apt install -y jq');
t('keys: a key can’t revoke itself', `curl -s -X DELETE ${H('demo-7f3k9q')} ${API}/keys/key_1`, '{"error":"a key can’t revoke itself: use another key"}');
t('keys: no such key', `curl -s -X DELETE ${H('demo-7f3k9q')} ${API}/keys/key_9`, '{"error":"no key key_9"}');
t('keys: a bad token', `curl -s ${H('nope')} ${API}/keys`, '{"error":"bad token"}');
t('orders: as before, without touching the keys', `curl -s -o /dev/null -w "%{http_code}" ${H('demo-7f3k9q')} ${API}/orders`, '200');
t('orders: a bad token as before', `curl -s ${H('nope')} ${API}/orders`, '{"error":"bad token"}');
/* ── a service's key, through an environment file ── */
const SYNC = `mkdir -p /etc/shop\nprintf '#!/bin/bash\\ncode=$(curl -s -o /dev/null -w "%%{http_code}" -H "Authorization: Bearer $SHOP_KEY" ${API}/orders)\\necho "orders: $code"\\n' > /usr/local/bin/sync\nchmod 755 /usr/local/bin/sync\nprintf 'SHOP_KEY=demo-7f3k9q\\n' > /etc/shop/sync.env\nchmod 600 /etc/shop/sync.env\nprintf '[Service]\\nType=oneshot\\nEnvironmentFile=/etc/shop/sync.env\\nExecStart=/usr/local/bin/sync\\n' > /etc/systemd/system/sync.service\nsystemctl daemon-reload`;
t('environment file: the job gets the key', 'sudo systemctl start sync\njournalctl -u sync -g "^orders" -o cat', 'orders: 200', SYNC);
t('environment file: not on show', 'systemctl show sync -p Environment\nsystemctl show sync -p EnvironmentFiles', 'Environment=\nEnvironmentFiles=/etc/shop/sync.env (ignore_errors=no)', SYNC);
e('environment file: not for sam to read', 'cat /etc/shop/sync.env', 'cat: /etc/shop/sync.env: Permission denied', SYNC);
has('environment file: a revoked key fails the job', `n=$(curl -s -X POST ${H('demo-7f3k9q')} ${API}/keys | jq -r .token)\ncurl -s -X DELETE ${H('$n')} ${API}/keys/key_1 > /dev/null\nsudo systemctl start sync\njournalctl -u sync -g "^orders" -o cat`, 'orders: 401', SYNC + '\napt install -y jq');
/* ── TLS versions ── */
const OLD = 'sim tls printer.home TLSv1 TLSv1.1\nsim cert printer.home selfsigned\nsim tls news.example TLSv1.3';
const LOW = '-cipher DEFAULT@SECLEVEL=0';
t('a TLS 1.3-only site refuses 1.2', 'openssl s_client -tls1_2 -connect news.example:443 < /dev/null > /dev/null 2>&1; echo $?', '1', OLD);
t('and speaks 1.3', 'openssl s_client -tls1_3 -connect news.example:443 < /dev/null > /dev/null 2>&1; echo $?', '0', OLD);
has('the printer: self-signed, old TLS', `openssl s_client -brief -tls1 ${LOW} -connect printer.home:443 < /dev/null 2>&1`, 'Protocol version: TLSv1\nCiphersuite: ECDHE-RSA-AES256-SHA\nPeer certificate: CN = localhost', OLD);
const SITE = 'apt install -y nginx\nsim certs site.home\necho "127.0.0.1 site.home" >> /etc/hosts\ncp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/\nupdate-ca-certificates > /dev/null';
const CONF = (extra) => `printf 'server {\\n  listen 443 ssl;\\n  server_name site.home;\\n  ssl_certificate /etc/ssl/home/site.home.crt;\\n  ssl_certificate_key /etc/ssl/home/site.home.key;\\n${extra}}\\n' > s\nsudo cp s /etc/nginx/sites-available/default\nsudo nginx -t > /dev/null 2>&1\nsudo systemctl reload nginx`;
t('own server: 1.2 and 1.3 by default', CONF('') + `\nfor v in tls1_1 tls1_2 tls1_3; do openssl s_client -$v ${LOW} -connect site.home:443 < /dev/null > /dev/null 2>&1 && echo $v; done`, 'tls1_2\ntls1_3', SITE);
t('own server: ssl_protocols TLSv1.3', CONF('  ssl_protocols TLSv1.3;\\n') + `\nfor v in tls1_2 tls1_3; do openssl s_client -$v -connect site.home:443 < /dev/null > /dev/null 2>&1 && echo $v; done`, 'tls1_3', SITE);
t('own server: TLS 1.0 can’t be switched back on', CONF('  ssl_protocols TLSv1 TLSv1.2;\\n') + `\nfor v in tls1 tls1_2; do openssl s_client -$v ${LOW} -connect site.home:443 < /dev/null > /dev/null 2>&1 && echo $v; done`, 'tls1_2', SITE);
t('own server: add_header always, even on a 404', CONF('  add_header Strict-Transport-Security "max-age=31536000" always;\\n') + '\ncurl -sI https://site.home/nothing | grep -i -e "^HTTP" -e strict', 'HTTP/1.1 404 Not Found\nStrict-Transport-Security: max-age=31536000', SITE);
t('own server: without always, not on a 404', CONF('  add_header X-Frame-Options "DENY";\\n') + '\ncurl -sI https://site.home/nothing | grep -ci frame', '0', SITE);
/* ── the night of 6 December ── */
const INC = 'sim incident\nsim login root 203.0.113.66 03:12 03:40';
has('incident: the login', 'last -n 2', 'root     pts/1        203.0.113.66     Sun Dec  6 03:12   - 03:40  (00:28)', INC);
t('incident: auth.log', 'grep -E "203.0.113.66|useradd" /var/log/auth.log | cut -c1-40', 'Dec  6 03:12:40 loop sshd[2211]: Accepte\nDec  6 03:16:05 loop useradd[2240]: new ', INC);
t('incident: nginx', 'grep -c 203.0.113.66 /var/log/nginx/access.log', '2', INC);
t('incident: the app', 'grep -c export /var/log/app.log', '2', INC);
has('incident: the other logs are as they were', 'tail -1 /var/log/app.log', '2026-12-06 10:20:45 INFO  nightly job queued', INC);
/* ── the shell: > empties its file before the command runs ── */
t('sort into the same file leaves it empty', 'sort notes.txt > notes.txt\nwc -l < notes.txt', '0');
t('sort into another file, as before', 'sort notes.txt > s.txt\nhead -1 s.txt', 'Buy milk');
/* ── judging ── */
k('judge: alert sent', { t: 'code', setup: LOGS, sol: 'logger -t authwatch "ALERT 1"' }, 'logger -t authwatch "ALERT 1"\njournalctl -t authwatch', true);
k('judge: alert with another tag', { t: 'code', setup: LOGS, sol: 'logger -t authwatch "ALERT 1"' }, 'logger -t watch "ALERT 1"', false);

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
