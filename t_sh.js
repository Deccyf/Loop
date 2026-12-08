// Tries the terminal simulator directly:  node t_sh.js [section]
const vm = require('vm'), fs = require('fs'), crypto = require('crypto');
const g = { console, Math, JSON, Object, Array, String, Number, RegExp, Error, parseInt, parseFloat, isNaN, escape, unescape, encodeURIComponent, decodeURIComponent };
vm.createContext(g); vm.runInContext(fs.readFileSync('sim-sh.js', 'utf8'), g);
const SH = vm.runInContext('LOOP_SH', g), only = process.argv[2];
const show = (t, code, o) => { if (only && t.indexOf(only) < 0) return; const r = SH.run(code, o || {}); console.log('=== ' + t + (r.err ? '   [err: ' + r.err.split('\n')[0] + ' | tip: ' + SH.friendly(r.err).tip.slice(0, 80) + ']' : '')); console.log(r.screen); };
show('perms', 'cat /etc/shadow\nsudo cat /etc/shadow\nls -l projects/hello.sh\n./projects/hello.sh\nchmod +x projects/hello.sh\nls -l projects/hello.sh\n./projects/hello.sh\nbash projects/hello.sh\nchmod 600 notes.txt\nls -l notes.txt\nchmod go+r,u-w notes.txt\nls -l notes.txt\necho x >> notes.txt\ntouch /etc/test\nsudo touch /etc/test\nls -l /etc/test\necho hi > /etc/motd\nsudo echo hi > /etc/motd\necho hi | sudo tee /etc/motd\ncat /etc/motd\nls /root\nsudo ls /root\nwhoami\nsudo whoami\nid\nchmod 644 /etc/hosts\nfind /tmp /etc -perm -o+w\nrm -rf /');
show('procs', 'ps\nps aux\nkill 2314\nps\nkill 412\nsudo kill 412\nkill 9999\ntop', { setup: 'sim proc 2314 sam 97.5 backup.sh' });
show('apt', 'tree projects\napt install tree\nsudo apt install tree\ntree projects\nsudo apt update\napt list --upgradable\nsudo apt upgrade\nsudo apt update\nsudo apt install nope\nsudo apt install cowsay\ncowsay moo\nsystemctl status ssh\nsystemctl stop ssh\nsudo systemctl stop ssh\nsystemctl status ssh\nss -tln\nsudo apt install nginx\nss -tlnp\ncurl localhost\ncurl -I localhost\nsudo ufw status\nsudo ufw allow 22\nsudo ufw enable\nsudo ufw status\nufw status');
show('net ok', 'ip addr\nip route\nip neigh\nping -c 2 192.168.1.1\nping -c 2 loop.example\nping loop.example\nnslookup loop.example\ndig +short shop.example\nhost news.example\ntraceroute loop.example\ncurl -I https://loop.example\ncurl -I http://shop.example\ncurl -sL http://shop.example\ncurl ifconfig.me\nping -c 2 down.example\nping -c 1 nope.example\ncurl https://down.example\nping -c 2 slow.example\nhostname -I\nifconfig', { world: 'net' });
show('net dns down', 'ping -c 1 loop.example\nping -c 1 1.1.1.1\nnslookup loop.example\nnslookup loop.example 1.1.1.1\ncat /etc/resolv.conf\necho "nameserver 1.1.1.1" > /etc/resolv.conf\necho "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf\nping -c 1 loop.example', { world: 'net', setup: 'sim dns 192.168.1.1 down' });
show('net wifi off', 'ping -c 1 192.168.1.1\nip addr\nip route\nip link set wlan0 up\nsudo ip link set wlan0 up\nping -c 1 192.168.1.1', { world: 'net', setup: 'sim wifi off' });
show('net gw down', 'ping -c 2 192.168.1.1\nping -c 2 1.1.1.1\nping -c 1 192.168.1.20\ntraceroute loop.example', { world: 'net', setup: 'sim gateway down' });
show('net isp down', 'ping -c 1 192.168.1.1\nping -c 2 1.1.1.1\ntraceroute loop.example\nping -c 1 loop.example', { world: 'net', setup: 'sim internet down' });
show('sec', 'echo -n "hello" | sha256sum\nsha256sum notes.txt\necho "Loop" | base64\necho "TG9vcAo=" | base64 -d\necho "Uryyb" | tr "A-Za-z" "N-ZA-Mn-za-m"\necho "a,b,c" | tr , "\\n"\nawk \x27{print $1, $3}\x27 /var/log/app.log | head -2\nawk -F: \x27{print $1}\x27 /etc/passwd\nsed s/milk/tea/ notes.txt\ngrep -o "[0-9]*%" /var/log/app.log\nhistory\nman grep\nls --help\nnano x\nfoo\ncat\necho "unterminated\nls |\nexport A=1\nenv | grep A=\necho $(pwd)\ndate; uptime\ntrue && echo yes || echo no\nfalse && echo yes || echo no\nls nofile 2>/dev/null\nls nofile notes.txt\nls nofile > out.txt 2>&1\ncat out.txt\ndf -h\nfile notes.txt projects pictures/cat.png\ndu -sh projects\nwhich ls tree\nseq 3\nprintf "a\\nb\\n" | wc -l', { world: 'sec' });
if (!only) {
  const h = s => crypto.createHash('sha256').update(s).digest('hex');
  for (const s of ['', 'hello', 'The quick brown fox jumps over the lazy dog', 'é✓', 'x'.repeat(200)]) console.log(SH.sha256(s) === h(s) ? 'sha256 ok' : 'SHA256 WRONG for ' + JSON.stringify(s.slice(0, 20)));
}
if (!only || only === 'judge') {
  const J = (name, step, code, want, world) => { const r = SH.check(step, code, world || 'sh'); console.log((r.ok === want ? 'PASS ' : 'FAIL ') + name + ': ' + (r.ok ? 'accepted' : 'rejected (' + r.kind + ') ' + (r.msg || ('want ' + JSON.stringify(r.want).slice(0, 60) + ' got ' + JSON.stringify(r.got).slice(0, 60))))); };
  const out = { sol: 'tail -n 2 notes.txt' };
  J('output task, exact', out, 'tail -n 2 notes.txt', true);
  J('output task, explored first', out, 'ls\ncat notes.txt\ntail -2 notes.txt', true);
  J('output task, another route', out, 'cat notes.txt | tail -n 2', true);
  J('output task, wrong', out, 'head -n 2 notes.txt', false);
  J('output task, nothing printed', out, 'cd documents', false);
  J('output task, empty', out, '   ', false);
  const count = { sol: 'grep -c ERROR /var/log/app.log', alt: 'echo "x ERROR y" >> /var/log/app.log', must: [[/grep/, 'Use grep.']] };
  J('count, right', count, 'grep -c ERROR /var/log/app.log', true);
  J('count, pipe to wc', count, 'grep ERROR /var/log/app.log | wc -l', true);
  J('count, typed in', count, 'echo 2', false);
  const state = { sol: 'mkdir photos\nmv pictures/cat.png photos/' };
  J('state, right', state, 'mkdir photos\nmv pictures/cat.png photos/cat.png', true);
  J('state, cd first', state, 'mkdir photos\ncd pictures\nmv cat.png ../photos', true);
  J('state, copied not moved', state, 'mkdir photos\ncp pictures/cat.png photos/', false);
  J('state, extra file', state, 'mkdir photos\nmv pictures/cat.png photos/\ntouch junk', false);
  J('state, missing folder', state, 'ls', false);
  const perm = { setup: 'echo "echo backup done" > backup.sh', sol: 'chmod +x backup.sh\n./backup.sh', show: true };
  J('perm, right', perm, 'chmod u+x,g+x,o+x backup.sh\n./backup.sh', true);
  J('perm, 755', perm, 'chmod 755 backup.sh\n./backup.sh', true);
  J('perm, only owner', perm, 'chmod u+x backup.sh\n./backup.sh', false);
  J('perm, not run', perm, 'chmod +x backup.sh', false);
  const ver = { setup: 'sim dns 192.168.1.1 down', sol: 'echo "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf', verify: 'dig +short loop.example' };
  J('verify, right', ver, 'echo "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf', true, 'net');
  J('verify, other server', ver, 'echo "nameserver 8.8.8.8" | sudo tee /etc/resolv.conf', true, 'net');
  J('verify, not fixed', ver, 'ping -c 1 1.1.1.1', false, 'net');
  const kill = { setup: 'sim proc 2314 sam 97.5 backup.sh', sol: 'kill 2314' };
  J('kill, right', kill, 'ps\nkill 2314', true); J('kill, by name', kill, 'pkill backup', true); J('kill, wrong', kill, 'ps', false);
  console.log('goal:', JSON.stringify(SH.goal(out, 'sh')), JSON.stringify(SH.goal(state, 'sh')), JSON.stringify(SH.goal(ver, 'net')));
}
