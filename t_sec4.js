// Tests for what the practice machine gained for Level 4 of the Ethical hacking course: last and who, nginx's own settings and the
// files it serves, gpg keys and signatures, set-user-ID files, and the smaller tools the lessons lean on (sed's a, i and d, awk's next,
// grep -e more than once, find -perm u=s, cp -p, sha256sum --quiet, apt install of a waiting update, userdel of a user-ID-0 account).
// Run: node t_sec4.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
function t(name, code, want, setup) {
  const r = c.LOOP_SH.run(code, { world: 'sec', setup: setup || '' });
  const got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
function has(name, code, bit, setup) {               // what's shown includes this
  const r = c.LOOP_SH.run(code, { world: 'sec', setup: setup || '' });
  const got = r.runs.map(x => x.out).join('\n');
  if (got.indexOf(bit) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got:  ' + JSON.stringify(got)); }
}
function e(name, code, want, setup) {                 // what goes to the error stream
  const r = c.LOOP_SH.run(code, { world: 'sec', setup: setup || '' });
  if (String(r.err || '').indexOf(want) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want an error with: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(r.err)); }
}
function ok(name, code, setup) {                      // runs without an error
  const r = c.LOOP_SH.run(code, { world: 'sec', setup: setup || '' });
  if (!r.err) pass++; else { fail++; console.log('FAIL ' + name + ': an error: ' + JSON.stringify(r.err)); }
}
function k(name, step, code, okay, msg) {             // a task's judge
  const r = c.LOOP_SH.check(step, code, 'sec');
  if (r.ok === okay && (!msg || String(r.msg || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify({ ok: r.ok, msg: r.msg, kind: r.kind })); }
}
const NG = '/etc/nginx/sites-available/default', NGX = 'apt install -y nginx';
const XF = `sudo sed -i '/server_name _;/a\\    add_header X-Frame-Options "DENY" always;' ${NG}`;
const TOK = `sudo sed -i '/server_name _;/a\\    server_tokens off;' ${NG}`;

/* ── logins ── */
has('last lists the 03:12 root login', 'last', 'root     pts/1        203.0.113.66     Sun Dec  6 03:12   - 03:40  (00:28)', 'sim login root 203.0.113.66 03:12 03:40');
t('last for one user, newest first', 'last root | head -1', 'root     pts/1        203.0.113.66     Sun Dec  6 03:12   - 03:40  (00:28)', 'sim login root 203.0.113.66 03:12 03:40');
has('last ends with where the log begins', 'last', 'wtmp begins Sun Nov  1 08:00:12 2026');
has('who shows who is on now', 'who', 'sam      pts/0');

/* ── nginx ── */
e('nginx before it is installed', 'curl -I http://localhost', 'Couldn\'t connect to server');
t('a fresh nginx gives its version, with capitals over HTTP/1.1', 'curl -sI http://localhost', 'HTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\nContent-Type: text/html\nContent-Length: 76', NGX);
t('nginx -t on good settings', 'sudo nginx -t', 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful', NGX);
t('a header waits for the reload', XF + '\ncurl -sI http://localhost | grep -ci frame', '0', NGX);
t('then the reload puts it in force', XF + '\nsudo systemctl reload nginx\ncurl -sI http://localhost | grep -i frame', 'X-Frame-Options: DENY', NGX);
t('server_tokens off', TOK + '\nsudo systemctl reload nginx\ncurl -sI http://localhost | grep -i server', 'Server: nginx', NGX);
e('a missing semicolon fails the test', `sudo sed -i '/server_name _;/a\\    server_tokens off' ${NG}\nsudo nginx -t`, 'nginx: configuration file /etc/nginx/nginx.conf test failed', NGX);
e('and the reload refuses it', `sudo sed -i '/server_name _;/a\\    server_tokens off' ${NG}\nsudo systemctl reload nginx`, 'nginx.service', NGX);
t('nginx serves files from its root', 'sudo mkdir -p /var/www/html/.well-known\necho "Contact: mailto:me@loop.home" | sudo tee /var/www/html/.well-known/security.txt > /dev/null\ncurl -s http://localhost/.well-known/security.txt', 'Contact: mailto:me@loop.home', NGX);
has('a missing file is nginx’s own 404 page', 'curl -s http://localhost/nothing.txt', '<center><h1>404 Not Found</h1></center>', NGX);
t('the 404 page names the version until it is hidden', TOK + '\nsudo systemctl reload nginx\ncurl -s http://localhost/nothing.txt | grep hr', '<hr><center>nginx</center>', NGX);
k('judge: edited but not reloaded', { sol: TOK + '\nsudo systemctl reload nginx', setup: NGX }, TOK, false, 'reload nginx');
k('judge: edited and reloaded', { sol: TOK + '\nsudo systemctl reload nginx', setup: NGX }, TOK + '\nsudo nginx -t\nsudo systemctl restart nginx', true);

/* ── headers of the practice sites ── */
t('loop.example sends all five', 'curl -sI https://loop.example | grep -ciE "strict-transport|content-security|x-content-type|x-frame|referrer-policy"', '5');
t('news.example sends one', 'curl -sI https://news.example | grep -ciE "strict-transport|content-security|x-content-type|x-frame|referrer-policy"', '1');
t('shop.example sends two', 'curl -sI https://shop.example | grep -ciE "strict-transport|content-security|x-content-type|x-frame|referrer-policy"', '2');
t('security.txt where there is one', 'curl -s https://loop.example/.well-known/security.txt | grep Contact', 'Contact: mailto:security@loop.example');
has('a 404 where there isn’t', 'curl -s https://news.example/.well-known/security.txt', '404');
t('the fingerprint sits on a line of its own', 'curl -s https://loop.example/download | grep -E "^[0-9A-F]{4} "', '6F1A 2C3B 4D5E 6F70 8192  A3B4 C5D6 E7F8 0912 3456');

/* ── gpg ── */
ok('import alone is not an error', 'gpg --import release-key.asc', 'sim release');
has('import names the key', 'gpg --import release-key.asc', 'gpg: key C5D6E7F809123456: public key "Loop Release Signing <release@loop.example>" imported', 'sim release');
has('importing twice', 'gpg --import release-key.asc\ngpg --import release-key.asc', 'not changed', 'sim release');
t('quiet import', 'gpg --import release-key.asc 2> /dev/null', '', 'sim release');
t('fingerprint in groups of four', 'gpg --import release-key.asc 2> /dev/null\ngpg --fingerprint release@loop.example | sed -n 2p', '      6F1A 2C3B 4D5E 6F70 8192  A3B4 C5D6 E7F8 0912 3456', 'sim release');
t('a lookalike key has another fingerprint', 'gpg --import release-key.asc 2> /dev/null\ngpg --fingerprint release@loop.example | sed -n 2p | tr -d " " | cut -c1-4', '0B7E', 'sim release fakekey');
has('a good signature', 'gpg --verify SHA256SUMS.sig SHA256SUMS', 'gpg: Good signature from "Loop Release Signing <release@loop.example>" [unknown]', 'sim release\ngpg --import release-key.asc');
ok('a good signature is not an error', 'gpg --verify SHA256SUMS.sig SHA256SUMS', 'sim release\ngpg --import release-key.asc');
e('no key yet', 'gpg --verify SHA256SUMS.sig SHA256SUMS', "Can't check signature: No public key", 'sim release');
e('a list that was changed', 'gpg --verify SHA256SUMS.sig SHA256SUMS', 'gpg: BAD signature', 'sim release tampered\ngpg --import release-key.asc');
t('BAD ends with code 1', 'gpg --verify SHA256SUMS.sig SHA256SUMS 2> /dev/null; echo $?', '1', 'sim release tampered\ngpg --import release-key.asc');
t('the download swapped: signature good, file not', 'gpg --verify SHA256SUMS.sig SHA256SUMS 2> /dev/null && sha256sum -c SHA256SUMS', 'loop-2.4.1.tar.gz: FAILED\nsha256sum: WARNING: 1 computed checksum did NOT match', 'sim release swapped\ngpg --import release-key.asc');
t('the genuine release', 'gpg --verify SHA256SUMS.sig SHA256SUMS 2> /dev/null && sha256sum -c SHA256SUMS', 'loop-2.4.1.tar.gz: OK', 'sim release\ngpg --import release-key.asc');
k('judge: the key is missing', { sol: 'gpg --import release-key.asc', setup: 'sim release' }, 'ls', false, 'gpg --import');

/* ── set-user-ID files ── */
t('ls shows the s', 'ls -l /usr/bin/sudo | cut -c1-10', '-rwsr-xr-x');
t('chmod u+s', 'touch f\nchmod 755 f\nchmod u+s f\nls -l f | cut -c1-10', '-rwsr-xr-x');
t('chmod 4644 shows a capital S', 'touch f\nchmod 4644 f\nls -l f | cut -c1-10', '-rwSr--r--');
t('the sticky bit', 'mkdir d\nchmod 1777 d\nls -ld d | cut -c1-10', 'drwxrwxrwt');
t('find -perm -4000', 'find / -perm -4000 -type f 2>/dev/null', '/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo');
t('find -perm -u=s', 'find / -perm -u=s -type f 2>/dev/null', '/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo');
t('a planted copy is found', 'find / -perm -4000 -type f 2>/dev/null | grep -v "^/usr/bin/"', '/usr/local/bin/.sysd', 'mkdir -p /usr/local/bin\ncp /usr/bin/bash /usr/local/bin/.sysd\nchmod 4755 /usr/local/bin/.sysd');

/* ── the smaller tools ── */
t('sed a adds a line after each match', 'printf "a\\nb\\n" > f\nsed -i "/a/a\\\\new" f\ncat f', 'a\nnew\nb');
t('sed i adds a line before', 'printf "a\\nb\\n" > f\nsed "/b/i\\\\new" f', 'a\nnew\nb');
t('sed a keeps leading spaces after the backslash', "printf 'x\\n' > f\nsed '/x/a\\    y;' f", 'x\n    y;');
t('sed d', "printf 'keep\\ndrop\\n' > f\nsed -i '/drop/d' f\ncat f", 'keep');
t('awk next skips the later rules', "printf '## A\\nx\\n## B\\n' > f\nawk '/^## /{print \"H\"; next} {print \"T\"}' f", 'H\nT\nH');
t('awk counts every part', "printf '## A\\nx\\n## B\\n## C\\ny\\n' > f\nawk '/^## /{if (h && n == 0) e = 1; h = 1; n = 0; next} NF{n++} END{print e}' f", '1');
t('grep -e twice', "printf 'a\\nb\\nc\\n' > f\ngrep -c -e a -e b f", '2');
t('grep -e twice, with -i', "printf 'A\\nb\\nc\\n' > f\ngrep -i -e a -e B f", 'A\nb');
t('sha256sum -c --quiet shows only failures', "echo hi > f\nsha256sum f > s\nsha256sum -c --quiet s; echo $?", '0');
t('sha256sum -c --status shows nothing', "echo hi > f\nsha256sum f > s\necho bye > f\nsha256sum -c --status s; echo $?", '1');
t('cp -p keeps the time', 'cp -p /etc/hostname h\nls -l /etc/hostname h | awk \'{print $6, $7, $8}\' | uniq', 'Nov 28 09:15');
t('plain cp takes the time of the copy', 'cp /etc/hostname h\nls -l /etc/hostname h | awk \'{print $6, $7, $8}\' | uniq | wc -l', '2');
t('apt install of a waiting update takes just that one', 'sudo apt install openssl > /dev/null\napt list --upgradable', 'Listing... Done\ncurl/noble-updates [upgradable]\nsudo/noble-updates [upgradable]');
t('--only-upgrade', 'sudo apt install --only-upgrade openssl', 'Reading package lists... Done\nThe following packages will be upgraded:\n  openssl\nSetting up openssl ...\n1 upgraded, 0 newly installed, 0 to remove.');
e('userdel of a user-ID-0 account needs -f', 'sudo userdel support', 'userdel: user support is currently used by process 1', 'echo "support:x:0:0::/root:/bin/bash" >> /etc/passwd');
t('userdel -f does it', 'sudo userdel -f support\ngrep -c support /etc/passwd', '0', 'echo "support:x:0:0::/root:/bin/bash" >> /etc/passwd');
t('is-active for a unit that has gone', 'systemctl is-active nothing-here', 'inactive');

/* ── gpg as 2.4 prints it (the fact-check of December 2026) ── */
has('gpg: a new keyring makes a trust database too', 'gpg --import release-key.asc 2>&1', "gpg: /home/sam/.gnupg/trustdb.gpg: trustdb created", 'sim release');
t('gpg --fingerprint: every key, under the keyring\'s name', 'gpg --import release-key.asc 2> /dev/null\ngpg --fingerprint | head -2', '/home/sam/.gnupg/pubring.kbx\n----------------------------', 'sim release');
t('gpg --fingerprint NAME: that key alone, with no heading', 'gpg --import release-key.asc 2> /dev/null\ngpg --fingerprint release@loop.example | head -1', 'pub   ed25519 2026-01-15 [SC]', 'sim release');
t('gpg --list-keys NAME: no heading either', 'gpg --import release-key.asc 2> /dev/null\ngpg --list-keys Loop | head -1', 'pub   ed25519 2026-01-15 [SC]', 'sim release');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
