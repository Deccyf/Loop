// Tests for what the practice machine gained for Level 5 of the Networking course: nginx servers, locations, proxy_pass, return and
// TLS in front of small apps, openssl s_client and x509, certificate chains (whole, broken, self-signed, expired, a home authority),
// update-ca-certificates, ping -M do -s and -6, ip link mtu, ip -6 route and neigh, privacy addresses, resolvectl and its cache,
// dnsmasq, timedatectl and a clock that's wrong, and curl -4, -6 and --cacert. Run: node t_net5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
const out = (code, setup) => c.LOOP_SH.run(code, { world: 'net', setup: setup || '' });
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
function ok(name, code, setup) { const r = out(code, setup); if (!r.err) pass++; else { fail++; console.log('FAIL ' + name + ': an error: ' + JSON.stringify(r.err)); } }
const APPS = 'apt install -y nginx\nsim app notes 3000 Notes\nsim app photos 4000 Photos';
const SITE = (body) => `printf '${body.replace(/\n/g, '\\n')}' > s\nsudo cp s /etc/nginx/sites-available/s\nsudo ln -s /etc/nginx/sites-available/s /etc/nginx/sites-enabled/\nsudo rm /etc/nginx/sites-enabled/default\nsudo nginx -t > /dev/null 2>&1\nsudo systemctl reload nginx`;
const SITEX = (body) => `printf '${body.replace(/\n/g, '\\n')}' > s\nsudo cp s /etc/nginx/sites-available/s\nsudo ln -s /etc/nginx/sites-available/s /etc/nginx/sites-enabled/\nsudo nginx -t`;
const P1 = SITE('server {\n  listen 80;\n  location / {\n    proxy_pass http://127.0.0.1:3000;\n  }\n  location /photos/ {\n    proxy_pass http://127.0.0.1:4000/;\n  }\n  location /raw/ {\n    proxy_pass http://127.0.0.1:4000;\n  }\n}\n');
const KEY = 'ssh-keygen -q\nssh-copy-id sam@nas.home';

/* ── apps and the reverse proxy ── */
t('app: answers what it was sent', 'curl -s localhost:3000/a?b=1', 'Notes\npath: /a?b=1\nhost: localhost:3000', APPS);
has('app: listens on this machine only', 'ss -tln', 'LISTEN  127.0.0.1:3000', APPS);
t('proxy: every path to notes', P1 + '\ncurl -s localhost/x', 'Notes\npath: /x\nhost: 127.0.0.1:3000', APPS);
t('proxy: a trailing slash trims the location', P1 + '\ncurl -s localhost/photos/2026/a.jpg', 'Photos\npath: /2026/a.jpg\nhost: 127.0.0.1:4000', APPS);
t('proxy: no path after the address passes it all', P1 + '\ncurl -s localhost/raw/a.jpg', 'Photos\npath: /raw/a.jpg\nhost: 127.0.0.1:4000', APPS);
t('proxy: headers set on the way', SITE('server {\n  listen 80;\n  location / {\n    proxy_pass http://127.0.0.1:3000;\n    proxy_set_header Host $host;\n    proxy_set_header X-Real-IP $remote_addr;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n}\n') + '\ncurl -s localhost/', 'Notes\npath: /\nhost: localhost\nx-real-ip: 127.0.0.1\nx-forwarded-for: 127.0.0.1', APPS);
has('proxy: the caller from the NAS', SITE('server {\n  listen 80;\n  location / {\n    proxy_pass http://127.0.0.1:3000;\n    proxy_set_header X-Real-IP $remote_addr;\n  }\n}\n') + '\nssh sam@nas.home curl -s http://192.168.1.42/', 'x-real-ip: 192.168.1.30', APPS + '\n' + KEY);
t('proxy: 502 when the app is down', P1 + '\nsudo systemctl stop notes\ncurl -sI localhost/ | head -2', 'HTTP/1.1 502 Bad Gateway\nServer: nginx/1.24.0 (Ubuntu)', APPS);
has('proxy: 502 page', P1 + '\nsudo systemctl stop notes\ncurl -s localhost/', '<center><h1>502 Bad Gateway</h1></center>', APPS);
has('proxy: the error log says why', P1 + '\nsudo systemctl stop notes\ncurl -s localhost/q > /dev/null\nsudo cat /var/log/nginx/error.log', 'connect() failed (111: Connection refused) while connecting to upstream, client: 127.0.0.1, server: , request: "GET /q HTTP/1.1", upstream: "http://127.0.0.1:3000/q", host: "localhost"', APPS);
t('return 301', SITE('server {\n  listen 80;\n  return 301 https://$host$request_uri;\n}\n') + '\ncurl -sI http://localhost/a | grep -i location', 'Location: https://localhost/a', APPS);
e('nginx -t: proxy_pass outside a location', SITEX('server {\n  listen 80;\n  proxy_pass http://127.0.0.1:3000;\n}\n'), 'nginx: [emerg] "proxy_pass" directive is not allowed here in /etc/nginx/sites-enabled/s:3', APPS);
e('nginx -t: a URL without http://', SITEX('server {\n  listen 80;\n  location / {\n    proxy_pass 127.0.0.1:3000;\n  }\n}\n'), 'nginx: [emerg] invalid URL prefix in /etc/nginx/sites-enabled/s:4', APPS);
e('nginx -t: ssl with no certificate', SITEX('server {\n  listen 443 ssl;\n}\n'), 'nginx: [emerg] no "ssl_certificate" is defined for the "listen ... ssl" directive in /etc/nginx/sites-enabled/s:2', APPS);
e('nginx -t: a certificate file missing', SITEX('server {\n  listen 443 ssl;\n  ssl_certificate /etc/ssl/none.crt;\n  ssl_certificate_key /etc/ssl/none.key;\n}\n'), 'nginx: [emerg] cannot load certificate "/etc/ssl/none.crt": BIO_new_file() failed', APPS);
e('nginx -t: an unknown protocol', SITEX('server {\n  listen 80;\n  ssl_protocols TLSv1.2 TLSv1.4;\n}\n'), 'nginx: [emerg] invalid value "TLSv1.4" in /etc/nginx/sites-enabled/s:3', APPS);
/* ── a home certificate authority, and HTTPS on this machine ── */
const HOME = APPS + '\nsim certs notes.home\necho "127.0.0.1 notes.home" >> /etc/hosts';
const TLS = SITE('server {\n  listen 443 ssl;\n  server_name notes.home;\n  ssl_certificate /etc/ssl/home/notes.home.crt;\n  ssl_certificate_key /etc/ssl/home/notes.home.key;\n  location / {\n    proxy_pass http://127.0.0.1:3000;\n  }\n}\n');
has('local https: listening on 443', TLS + '\nss -tln', 'LISTEN  0.0.0.0:443', HOME);
e('local https: not trusted yet', TLS + '\ncurl -s https://notes.home/', '', HOME);
has('local https: curl says why', TLS + '\ncurl https://notes.home/', 'curl: (60) SSL certificate problem: unable to get local issuer certificate', HOME);
t('local https: --cacert', TLS + '\ncurl -s --cacert /etc/ssl/home/home-ca.crt https://notes.home/a', 'Notes\npath: /a\nhost: 127.0.0.1:3000', HOME);
t('update-ca-certificates', TLS + '\nsudo cp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/\nsudo update-ca-certificates', 'Updating certificates in /etc/ssl/certs...\nrehash: warning: skipping ca-certificates.crt,it does not contain exactly one certificate or CRL\n1 added, 0 removed; done.\nRunning hooks in /etc/ca-certificates/update.d...\ndone.', HOME);
t('local https: trusted', TLS + '\nsudo cp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/\nsudo update-ca-certificates > /dev/null\ncurl -s https://notes.home/b', 'Notes\npath: /b\nhost: 127.0.0.1:3000', HOME);
has('local https: the wrong name', TLS + '\ncurl --cacert /etc/ssl/home/home-ca.crt https://localhost/', "curl: (60) SSL: no alternative certificate subject name matches target host name 'localhost'", HOME);
has('local https: s_client sees the home chain', TLS + '\nsudo cp /etc/ssl/home/home-ca.crt /usr/local/share/ca-certificates/\nsudo update-ca-certificates > /dev/null\nopenssl s_client -connect notes.home:443 < /dev/null 2>&1 | grep -E "^depth|Verify return"', 'depth=1 C = GB, O = Home, CN = Home CA\ndepth=0 CN = notes.home\nVerify return code: 0 (ok)', HOME);
e('local https: refused with nothing on 443', 'curl https://localhost/', 'curl: (7) Failed to connect to localhost port 443 after 0 ms: Couldn\'t connect to server', APPS);
/* ── openssl ── */
t('openssl version', 'openssl version', 'OpenSSL 3.0.13 30 Jan 2024 (Library: OpenSSL 3.0.13 30 Jan 2024)');
t('s_client | x509', 'openssl s_client -connect loop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates', "subject=CN = loop.example\nissuer=C = US, O = Let's Encrypt, CN = R11\nnotBefore=Oct 20 00:00:00 2026 GMT\nnotAfter=Jan 18 23:59:59 2027 GMT");
t('x509 prints in the order asked', 'openssl s_client -connect loop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -enddate -subject', 'notAfter=Jan 18 23:59:59 2027 GMT\nsubject=CN = loop.example');
t('x509 -ext subjectAltName', 'openssl s_client -connect shop.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -ext subjectAltName', 'X509v3 Subject Alternative Name: \n    DNS:shop.example, DNS:www.shop.example');
has('s_client: the chain, top lines', 'openssl s_client -connect loop.example:443 < /dev/null 2>/dev/null | head -5', 'CONNECTED(00000003)\n---\nCertificate chain\n 0 s:CN = loop.example\n   i:C = US, O = Let\'s Encrypt, CN = R11');
has('s_client: the root is not sent', 'openssl s_client -connect loop.example:443 < /dev/null 2>/dev/null', ' 1 s:C = US, O = Let\'s Encrypt, CN = R11\n   i:C = US, O = Internet Security Research Group, CN = ISRG Root X1');
has('s_client: TLS 1.3 by default', 'openssl s_client -connect loop.example:443 < /dev/null 2>/dev/null', 'New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384');
has('s_client: progress on the error stream', 'openssl s_client -connect loop.example:443 < /dev/null 2>&1 | head -4', 'depth=2 C = US, O = Internet Security Research Group, CN = ISRG Root X1\nverify return:1\ndepth=1');
t('s_client -brief', 'openssl s_client -brief -connect loop.example:443 < /dev/null 2>&1', 'CONNECTION ESTABLISHED\nProtocol version: TLSv1.3\nCiphersuite: TLS_AES_256_GCM_SHA384\nPeer certificate: CN = loop.example\nHash used: SHA256\nSignature type: RSA-PSS\nVerification: OK\nServer Temp Key: X25519, 253 bits\nDONE');
has('s_client -tls1_2', 'openssl s_client -brief -tls1_2 -connect loop.example:443 < /dev/null 2>&1', 'Protocol version: TLSv1.2\nCiphersuite: ECDHE-RSA-AES256-GCM-SHA384');
has('s_client: a broken chain', 'openssl s_client -connect shop.example:443 < /dev/null 2>&1', 'verify error:num=20:unable to get local issuer certificate', 'sim chain shop.example broken');
has('s_client: return code 21', 'openssl s_client -connect shop.example:443 < /dev/null 2>/dev/null | grep Verify', 'Verify return code: 21 (unable to verify the first certificate)', 'sim chain shop.example broken');
has('s_client: expired', 'openssl s_client -connect news.example:443 < /dev/null 2>&1', 'verify error:num=10:certificate has expired\nnotAfter=Nov 30 23:59:59 2026 GMT', 'sim cert news.example expired');
has('s_client: self-signed', 'openssl s_client -connect news.example:443 < /dev/null 2>/dev/null | grep Verify', 'Verify return code: 18 (self-signed certificate)', 'sim cert news.example selfsigned');
has('s_client: -verify_hostname', 'openssl s_client -connect news.example:443 -verify_hostname other.example < /dev/null 2>&1', 'verify error:num=62:hostname mismatch', '');
e('s_client: nothing listening', 'openssl s_client -connect localhost:443 < /dev/null', 'connect:errno=111');
e('s_client: no such name', 'openssl s_client -connect nope.example:443 < /dev/null', 'BIO_lookup_ex:system lib');
t('x509 -checkend: soon', 'openssl s_client -connect news.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -checkend 2592000; echo $?', 'Certificate will expire\n1', 'sim cert news.example soon');
t('x509 -checkend: fine', 'openssl s_client -connect news.example:443 < /dev/null 2>/dev/null | openssl x509 -noout -checkend 2592000; echo $?', 'Certificate will not expire\n0');
e('x509: nothing to read', 'echo hi | openssl x509 -noout -dates', 'Could not read certificate from <stdin>\nUnable to load certificate');
e('x509: no such file', 'openssl x509 -in none.pem -noout -dates', 'Could not open file or uri for loading certificate from none.pem');
e('curl: a broken chain', 'curl https://shop.example', 'curl: (60) SSL certificate problem: unable to get local issuer certificate', 'sim chain shop.example broken');
/* ── old versions of TLS ── */
e('old: Ubuntu won\'t offer TLS 1.1', 'openssl s_client -brief -tls1_1 -connect printer.home:443 < /dev/null', 'tls_setup_handshake:no protocols available', 'sim tls printer.home TLSv1 TLSv1.1');
has('old: unless told to, for testing', 'openssl s_client -brief -tls1_1 -cipher DEFAULT@SECLEVEL=0 -connect printer.home:443 < /dev/null 2>&1', 'Protocol version: TLSv1.1', 'sim tls printer.home TLSv1 TLSv1.1');
e('old: a modern client and an old server', 'openssl s_client -connect printer.home:443 < /dev/null', 'ssl_choose_client_version:unsupported protocol', 'sim tls printer.home TLSv1 TLSv1.1');
e('old: a modern server asked for TLS 1.1', 'openssl s_client -tls1_1 -cipher DEFAULT@SECLEVEL=0 -connect loop.example:443 < /dev/null', 'tlsv1 alert protocol version');
/* ── MTU ── */
const MTU = 'sim mtu shop.example 1420\nsim mtu news.example 1400 silent';
t('ping -M do: full size gets through', 'ping -c 1 -M do -s 1472 loop.example', 'PING loop.example (203.0.113.10) 1472(1500) bytes of data.\n1480 bytes from 203.0.113.10: icmp_seq=1 ttl=56 time=14.2 ms\n\n--- loop.example ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss, time 0ms\nrtt min/avg/max/mdev = 14.200/14.200/14.200/0.000 ms');
has('ping -M do: a router says so', 'ping -c 2 -M do -s 1472 shop.example', 'From 10.20.0.1 icmp_seq=1 Frag needed and DF set (mtu = 1420)\nping: local error: message too long, mtu=1420\n\n--- shop.example ping statistics ---\n2 packets transmitted, 0 received, +2 errors, 100% packet loss', MTU);
has('ping -M do: silence', 'ping -c 2 -M do -s 1472 news.example', '2 packets transmitted, 0 received, 100% packet loss', MTU);
has('ping -M do: smaller works', 'ping -c 1 -M do -s 1372 news.example', '1380 bytes from 198.51.100.25', MTU);
has('ping -M do: bigger than this machine’s own', 'ping -c 1 -M do -s 1500 loop.example', 'ping: local error: message too long, mtu=1500');
has('ping without -M do is split and answered', 'ping -c 1 -s 1472 news.example', '1 received', MTU);
t('ip link set mtu', 'sudo ip link set dev wlan0 mtu 1400\nip link', '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n2: wlan0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1400 state UP');
has('ip link: as before when unchanged', 'ip link', 'mtu 1500 state UP');
e('ip link set mtu: needs root', 'ip link set dev wlan0 mtu 1400', 'RTNETLINK answers: Operation not permitted');
/* ── resolvectl ── */
const CACHE = 'sim resolved\nresolvectl query shop.example > /dev/null\nresolvectl query newsite.example > /dev/null 2>&1\nsim move shop.example 203.0.113.50\nsim expire shop.example\nsim addhost newsite.example 203.0.113.80';
t('resolved: the stub in resolv.conf', 'grep nameserver /etc/resolv.conf', 'nameserver 127.0.0.53', 'sim resolved');
t('resolvectl query: from the network', 'resolvectl query loop.example', 'loop.example: 203.0.113.10                                  -- link: wlan0\n\n-- Information acquired via protocol DNS in 18.4ms.\n-- Data is authenticated: no; Data was acquired via local or encrypted transport: no\n-- Data from: network', 'sim resolved');
has('resolvectl query: then from the cache', 'resolvectl query loop.example > /dev/null\nresolvectl query loop.example', '-- Data from: cache', 'sim resolved');
has('cache: the old address lingers', 'resolvectl query shop.example', 'shop.example: 198.51.100.7', CACHE);
t('cache: dig goes through it too', 'dig +short shop.example\ndig @192.168.1.1 +short shop.example', '198.51.100.7\n203.0.113.50', CACHE);
has('cache: flushed', 'sudo resolvectl flush-caches\nresolvectl query shop.example', 'shop.example: 203.0.113.50', CACHE);
e('cache: not found, remembered', 'resolvectl query newsite.example', "newsite.example: resolve call failed: 'newsite.example' not found", CACHE);
e('resolvectl flush-caches needs root', 'resolvectl flush-caches', 'Failed to flush caches: Access denied', CACHE);
has('resolvectl status', 'resolvectl status', 'Current DNS Server: 192.168.1.1', 'sim resolved');
e('resolvectl without systemd-resolved', 'resolvectl query loop.example', 'systemd-resolved isn’t answering on this practice machine');
/* ── dnsmasq ── */
const DM = 'sim dnsmasq';
const HC = "printf 'domain=home\\nexpand-hosts\\naddress=/nas.home/192.168.1.30\\ndhcp-range=192.168.1.100,192.168.1.199,12h\\ndhcp-host=00:11:32:aa:07:30,nas,192.168.1.30\\n' > h.conf\nsudo cp h.conf /etc/dnsmasq.d/";
has('apt install dnsmasq', 'sudo apt install dnsmasq\nls /etc/dnsmasq.d\nsystemctl is-active dnsmasq', 'Setting up dnsmasq (2.90) ...\nREADME\nactive');
has('dnsmasq --test: fine', HC + '\nsudo dnsmasq --test --conf-dir=/etc/dnsmasq.d 2>&1', 'dnsmasq: syntax check OK.', DM);
e('dnsmasq --test: a bad range', 'echo "dhcp-range=192.168.1.100,192.168.1.300,12h" > b.conf\nsudo cp b.conf /etc/dnsmasq.d/\nsudo dnsmasq --test --conf-dir=/etc/dnsmasq.d', '\ndnsmasq: bad dhcp-range at line 1 of /etc/dnsmasq.d/b.conf', DM);
e('dnsmasq --test: a bad option', 'echo "dhcp-rang=1" > b.conf\nsudo cp b.conf /etc/dnsmasq.d/\nsudo dnsmasq --test --conf-dir=/etc/dnsmasq.d', 'dnsmasq: bad option at line 1 of /etc/dnsmasq.d/b.conf', DM);
e('dnsmasq --test: a bad address', 'echo "address=nas.home/192.168.1.30" > b.conf\nsudo cp b.conf /etc/dnsmasq.d/\nsudo dnsmasq --test --conf-dir=/etc/dnsmasq.d', 'dnsmasq: Bad address in --address at line 1 of /etc/dnsmasq.d/b.conf', DM);
e('dnsmasq: a restart with a bad file fails', 'echo "dhcp-range=x" > b.conf\nsudo cp b.conf /etc/dnsmasq.d/\nsudo systemctl restart dnsmasq', 'Job for dnsmasq.service failed because the control process exited with error code.', DM);
t('dnsmasq: names it knows, and the rest passed on', HC + '\nsudo systemctl restart dnsmasq\ndig @192.168.1.42 +short nas.home\ndig @192.168.1.42 +short loop.example', '192.168.1.30\n203.0.113.10', DM);
t('dnsmasq: names from /etc/hosts, with the domain', HC + '\nsudo systemctl restart dnsmasq\ndig @192.168.1.42 +short loop.home', '127.0.1.1', DM);
t('dnsmasq: leases, with a reservation', HC + '\nsudo systemctl restart dnsmasq\ncat /var/lib/misc/dnsmasq.leases', '1796596200 7c:64:56:0e:33:60 192.168.1.102 tv 01:7c:64:56:0e:33:60\n1796596200 a4:83:e7:5d:91:51 192.168.1.101 phone 01:a4:83:e7:5d:91:51\n1796596200 00:1b:a9:4c:10:20 192.168.1.100 printer 01:00:1b:a9:4c:10:20\n1796596200 00:11:32:aa:07:30 192.168.1.30 nas 01:00:11:32:aa:07:30', DM);
has('dnsmasq: names from leases', HC + '\nsudo systemctl restart dnsmasq\ndig @192.168.1.42 +short tv.home', '192.168.1.102', DM);
has('dnsmasq: the journal', HC + '\nsudo systemctl restart dnsmasq\njournalctl -u dnsmasq -o cat', 'started, version 2.90 cachesize 150\nDHCP, IP range 192.168.1.100 -- 192.168.1.199, lease time 12h\nusing nameserver 192.168.1.1#53', DM);
/* ── the clock ── */
has('timedatectl', 'timedatectl', '               Local time: Sun 2026-12-06 10:30:00 GMT\n           Universal time: Sun 2026-12-06 10:30:00 UTC\n                 RTC time: Sun 2026-12-06 10:30:00\n                Time zone: Europe/London (GMT, +0000)\nSystem clock synchronized: yes\n              NTP service: active\n          RTC in local TZ: no');
has('timedatectl timesync-status', 'timedatectl timesync-status', '       Server: 185.125.190.56 (ntp.ubuntu.com)\nPoll interval: 34min 8s (min: 32s; max 34min 8s)');
has('clock wrong: not synchronized', 'timedatectl', 'System clock synchronized: no\n              NTP service: inactive', 'sim clock wrong');
t('clock wrong: date', 'date', 'Sun  1 Jan 00:00:00 GMT 2023', 'sim clock wrong');
e('clock wrong: HTTPS fails', 'curl https://loop.example', 'curl: (60) SSL certificate problem: certificate is not yet valid', 'sim clock wrong');
t('clock: set-ntp true puts it right', 'sudo timedatectl set-ntp true\ntimedatectl | grep synchronized\ncurl -sI https://loop.example | head -1', 'System clock synchronized: yes\nHTTP/2 200', 'sim clock wrong');
e('clock: set-ntp needs root', 'timedatectl set-ntp true', 'Failed to set ntp: Access denied', 'sim clock wrong');
t('date: as before when the clock is right', 'date', 'Sun  6 Dec 10:30:00 GMT 2026');
/* ── IPv6 ── */
t('ip -6 route', 'ip -6 route', '::1 dev lo proto kernel metric 256 pref medium\n2001:db8:42::/64 dev wlan0 proto ra metric 600 pref medium\nfe80::/64 dev wlan0 proto kernel metric 1024 pref medium\ndefault via fe80::5aef:68ff:fe11:2201 dev wlan0 proto ra metric 600 pref medium');
t('ip -6 neigh', 'ip -6 neigh', 'fe80::5aef:68ff:fe11:2201 dev wlan0 lladdr 58:ef:68:11:22:01 router REACHABLE');
t('ip -6 addr: as before', 'ip -6 addr | grep global', '    inet6 2001:db8:42:0:3e22:fbff:fe9a:1042/64 scope global dynamic');
t('privacy addresses', 'sudo sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2\nip -6 addr | grep global', 'net.ipv6.conf.wlan0.use_tempaddr = 2\n    inet6 2001:db8:42:0:9c1e:4b2f:a07d:5e11/64 scope global temporary dynamic\n    inet6 2001:db8:42:0:3e22:fbff:fe9a:1042/64 scope global dynamic');
t('sysctl: read one', 'sysctl net.ipv6.conf.wlan0.use_tempaddr', 'net.ipv6.conf.wlan0.use_tempaddr = 0');
e('sysctl: unknown', 'sysctl net.nope', 'sysctl: cannot stat /proc/sys/net/nope: No such file or directory');
e('sysctl -w: needs root', 'sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2', 'sysctl: permission denied on key "net.ipv6.conf.wlan0.use_tempaddr"');
has('ping -6', 'ping -6 -c 1 loop.example', 'PING loop.example (2001:db8:10::10) 56 data bytes\n64 bytes from 2001:db8:10::10: icmp_seq=1 ttl=56 time=14.6 ms');
has('ping an IPv6 address', 'ping -c 1 2001:db8:10::10', '64 bytes from 2001:db8:10::10');
e('ping -6: no AAAA record', 'ping -6 -c 1 shop.example', 'ping: shop.example: No address associated with hostname');
has('ping -6: an address nothing answers on', 'ping -6 -c 2 news.example', '2 packets transmitted, 0 received, 100% packet loss', 'sim aaaa news.example 2001:db8:25::25 dead');
t('curl -6 and -4', 'curl -6 -sI https://loop.example | head -1\ncurl -4 -sI https://loop.example | head -1', 'HTTP/2 200\nHTTP/2 200');
e('curl -6: no AAAA record', 'curl -6 https://shop.example', 'curl: (6) Could not resolve host: shop.example');
e('curl -6: nothing answers', 'curl -6 https://news.example', 'curl: (28) Failed to connect to news.example port 443 after 5000 ms: Timeout was reached', 'sim aaaa news.example 2001:db8:25::25 dead');
ok('curl -4: fine when IPv6 is not', 'curl -4 -sI https://news.example', 'sim aaaa news.example 2001:db8:25::25 dead');

/* ── output as the real tools print it (the fact-check of December 2026) ── */
t('ping: iputils summary, with the time taken and mdev', 'ping -c 2 192.168.1.1 | tail -2', '2 packets transmitted, 2 received, 0% packet loss, time 1001ms\nrtt min/avg/max/mdev = 1.900/2.100/2.300/0.200 ms');
t('ping: loss as %g writes it', 'ping -c 8 flaky.example | grep loss', '8 packets transmitted, 5 received, 37.5% packet loss, time 7013ms');
has('ping: two decimals under 10 ms', 'ping -c 1 192.168.1.1', 'time=1.90 ms');
has('ping: no decimals from 100 ms', 'ping -c 1 slow.example', 'time=380 ms');
has('ping: three decimals under 1 ms', 'ping -c 1 192.168.1.30', 'time=0.800 ms');
t('ping: nothing back, and errors', 'ping -c 2 -M do -s 1472 shop.example | tail -1', '2 packets transmitted, 0 received, +2 errors, 100% packet loss, time 1001ms', 'sim mtu shop.example 1420');
t('ss -p: the program, not the service', 'ss -tlnp', 'State   Local Address:Port   Process\nLISTEN  0.0.0.0:22           sshd\nLISTEN  127.0.0.1:631        cupsd');
t('nc: port names from /etc/services', 'nc -zv nas.home 22', 'Connection to nas.home (192.168.1.30) 22 port [tcp/ssh] succeeded!');
t('nc from the NAS: 8080 is http-alt', 'ssh sam@nas.home nc -zv 192.168.1.42 8080', 'Connection to 192.168.1.42 8080 port [tcp/http-alt] succeeded!', KEY + '\nsim service web 8080');
e('curl: refused, as curl 8.5 says it', 'ssh sam@nas.home curl http://192.168.1.42:8080', "curl: (7) Failed to connect to 192.168.1.42 port 8080 after 0 ms: Couldn't connect to server", KEY);
has('nginx: an error page counts its CR LF line ends', 'sudo systemctl stop notes\ncurl -sI localhost/', 'Content-Length: 166', APPS + '\n' + P1.replace(/\nsudo systemctl reload nginx/, '') + '\nsudo systemctl reload nginx');
t('ufw: rules stay in the order they were added', 'sudo ufw allow 443\nsudo ufw allow 22\nsudo ufw enable > /dev/null\nsudo ufw status | tail -2', 'Rules updated\nRules updated\n443           ALLOW       Anywhere\n22            ALLOW       Anywhere');
t('ufw: the same rule twice is skipped', 'sudo ufw allow 22\nsudo ufw allow 22', 'Rules updated\nSkipping adding existing rule');
t('ufw: the first rule that matches wins', 'sudo ufw allow 22 > /dev/null\nsudo ufw deny from 192.168.1.30 > /dev/null\nsudo ufw enable > /dev/null\nssh sam@nas.home nc -zv 192.168.1.42 22', 'Connection to 192.168.1.42 22 port [tcp/ssh] succeeded!', KEY);
e('ufw insert 1: the deny comes first', 'sudo ufw allow 22 > /dev/null\nsudo ufw enable > /dev/null\nsudo ufw insert 1 deny from 192.168.1.30\nssh sam@nas.home nc -zv 192.168.1.42 22', 'nc: connect to 192.168.1.42 port 22 (tcp) timed out: Operation now in progress', KEY);
has('ufw insert 1: says so, and lists it first', 'sudo ufw allow 22 > /dev/null\nsudo ufw enable > /dev/null\nsudo ufw insert 1 deny from 192.168.1.30\nsudo ufw status | sed -n 5p', 'Rule inserted\nAnywhere      DENY        192.168.1.30');
e('ufw insert: no such place', 'sudo ufw insert 1 deny from 192.168.1.30', "ERROR: Invalid position '1'");
(function () {
  const S = { t: 'code', q: 'x', sol: 'sudo ufw deny from 203.0.113.50\nsudo ufw allow 22\nsudo ufw enable', starter: '', setup: '' }, A = { t: 'code', q: 'x', sol: 'sudo ufw allow 22\nsudo ufw allow 443\nsudo ufw enable', starter: '', setup: '' };
  [['rules in another order that come to the same thing pass', A, 'sudo ufw allow 443\nsudo ufw allow 22\nsudo ufw enable', true],
   ['a deny after the allow it should beat fails', S, 'sudo ufw allow 22\nsudo ufw deny from 203.0.113.50\nsudo ufw enable', false],
   ['insert 1 passes where the deny must come first', S, 'sudo ufw allow 22\nsudo ufw insert 1 deny from 203.0.113.50\nsudo ufw enable', true]].forEach(function (x) {
    const r = c.LOOP_SH.check(x[1], x[2], 'net');
    if (!!r.ok === x[3]) pass++; else { fail++; console.log('FAIL judge: ' + x[0] + ' ' + JSON.stringify(r)); }
  });
})();

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
