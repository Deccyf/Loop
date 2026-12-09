  /* ── commands: setting the scene for a lesson: only usable in a lesson’s set-up ── */
  Object.assign(CMDS, {
    sim: function (args) {
      var a = args, h, self = this;
      if (a[0] === 'wifi') this.net.wifi = a[1] === 'on';
      else if (a[0] === 'gateway') this.net.gw = a[1] === 'up';
      else if (a[0] === 'internet') this.net.internet = a[1] === 'up';
      else if (a[0] === 'dns') this.net.dns[a[1]] = a[2] === 'up';
      else if (a[0] === 'host') { h = this.net.hosts[a[1]]; if (h) h.up = a[2] === 'up'; }
      else if (a[0] === 'proc') this.procs.push({ pid: +a[1], user: a[2], cpu: +a[3], mem: 1.2, cmd: a.slice(4).join(' ') });
      else if (a[0] === 'app') this.svc[a[1]] = { active: true, enabled: true, port: +a[2], bind: '127.0.0.1', app: { title: a.slice(3).join(' ') || a[1] } };      // sim app notes 3000 Notes: an app of the household's own, on this machine only
      else if (a[0] === 'chain') { h = this.net.hosts[a[1]]; if (h && h.web) h.web.chain = a[2]; }      // sim chain shop.example broken: the site leaves out the certificate that signed its own
      else if (a[0] === 'tls') { h = this.net.hosts[a[1]]; if (h && h.web) { h.web.tls = a.slice(2); h.web.https = true; } }      // sim tls printer.home TLSv1 TLSv1.1: the versions a site will speak
      else if (a[0] === 'certs') this.homeCerts(a[1]);      // sim certs notes.home: a home certificate authority and a certificate for that name, in /etc/ssl/home
      else if (a[0] === 'clock') this.clockOff = a[1] === 'wrong';
      else if (a[0] === 'mtu') { h = this.net.hosts[a[1]]; if (h) h.pmtu = { mtu: +a[2], silent: a[3] === 'silent' }; }      // sim mtu shop.example 1420 [silent]: a link on the way takes smaller packets, and may not say so
      else if (a[0] === 'resolved') { this.net.stub = { on: true, cache: {} }; this.net.dns['127.0.0.53'] = true; this.write('/etc/resolv.conf', '# This is /run/systemd/resolve/stub-resolv.conf managed by man:systemd-resolved(8).\n# Do not edit.\nnameserver 127.0.0.53\noptions edns0 trust-ad\nsearch home\n', false, 'sim'); }      // sim resolved: names are looked up through systemd-resolved and its cache, as on a desktop
      else if (a[0] === 'aaaa') { h = this.net.hosts[a[1]]; if (h) { h.rec = h.rec || {}; h.rec.AAAA = [a[2]]; h.v6down = a[3] === 'dead'; } }      // sim aaaa news.example 2001:db8:25::25 dead: an IPv6 address that nothing answers on
      else if (a[0] === 'authlogs') this.authLogs();      // sim authlogs: four weeks of logins, the older ones rotated and compressed
      else if (a[0] === 'incident') this.incident();      // sim incident: a root login from outside at 03:12, an export, and an account added
      else if (a[0] === 'keyleak') this.apiLeak();      // sim keyleak: the shop API key was used at 03:12 from an address that isn't this house's
      else if (a[0] === 'dnsmasq') { this.pkgs.dnsmasq = CATALOGUE.dnsmasq; this.dnsmasqInstall(); }      // sim clock wrong: the machine's clock is years out
      else if (a[0] === 'load') this.load = a.slice(1, 4).map(Number);                                    // sim load 3.92 3.10 2.04: the load averages uptime and top show
      else if (a[0] === 'memory') { h = function (x) { return Math.round(+x * 1024); }; this.mem = { total: h(a[1]), used: h(a[2]), buff: h(a[3]), shared: Math.min(h(a[3]) / 3 | 0, 217088), swap: 2097148, swapUsed: h(a[4] || 0) }; this.mem.avail = Math.max(0, this.mem.total - this.mem.used - this.mem.buff) + Math.round(this.mem.buff * 0.55); }      // sim memory 7851 7120 410 1650: total, used, cache and swap used, in MiB
      else if (a[0] === 'procmem') this.procs.forEach(function (p) { if (p.pid === +a[1]) p.mem = +a[2]; });                // sim procmem 2650 61.4: that process's share of memory
      else if (a[0] === 'nice') this.procs.forEach(function (p) { if (p.pid === +a[1]) p.ni = +a[2]; });                    // sim nice 2650 10
      else if (a[0] === 'oom') this.journal.push('Dec  6 ' + a[3] + ' loop kernel: ' + a[2] + ' invoked oom-killer: gfp_mask=0x140cca(GFP_HIGHUSER_MOVABLE|__GFP_COMP), order=0, oom_score_adj=0', 'Dec  6 ' + a[3] + ' loop kernel: Out of memory: Killed process ' + a[1] + ' (' + a[2] + ') total-vm:6262144kB, anon-rss:5843512kB, file-rss:1280kB, shmem-rss:0kB, UID:1000 pgtables:11568kB oom_score_adj:0');      // sim oom 2650 python3 09:41:07
      else if (a[0] === 'service') this.svc[a[1]] = { active: a[3] !== 'off', enabled: a[3] !== 'off', port: +a[2] || 0, bind: '0.0.0.0' };
      else if (a[0] === 'firewall') this.fw.on = a[1] === 'on';
      else if (a[0] === 'disk') this.disk = Math.max(1, Math.min(100, +a[1] || 45));                         // sim disk 92: the main disk is 92% full
      else if (a[0] === 'failed') { h = this.svc[a[1]] || (this.svc[a[1]] = { active: false, enabled: true, port: 0, bind: '0.0.0.0' }); h.active = false; h.failed = true; h = /^\d\d:\d\d:\d\d$/.test(a[2] || '') ? a[2] : '06:00:03'; this.journal.push('Dec  6 ' + h + ' loop systemd[1]: ' + a[1] + '.service: Main process exited, code=exited, status=1/FAILURE'); this.journal.push('Dec  6 ' + h + ' loop systemd[1]: ' + a[1] + ".service: Failed with result 'exit-code'."); }      // sim failed mailer 06:15:10: it stopped at that time
      else if (a[0] === 'upgrades') this.upgradable = a.slice(1);
      else if (a[0] === 'own') { h = this.node(a[2]); if (h) { h.own = a[1]; h.grp = a[1]; h.keep = true; } }
      else if (a[0] === 'net') this.net.far.push({ dst: a[1], via: a[3] });                                // sim net 10.8.0.0/24 via 192.168.1.30: a network that lies beyond another router at home
      else if (a[0] === 'addhost') this.net.hosts[a[1]] = { ip: a[2], up: a[3] !== 'down', ms: 2.6, hops: [], ports: a.slice(3).map(Number).filter(Boolean) };
      else if (a[0] === 'header') { h = this.net.hosts[a[1]]; if (h && h.web) { h.web.headers = (h.web.headers || []).filter(function (x) { return x.split(':')[0] !== a[2]; }); if (a[3]) h.web.headers.push(a[2] + ': ' + a.slice(3).join(' ')); } }      // sim header news.example referrer-policy no-referrer (nothing after the name takes it away)
      else if (a[0] === 'webfile') { h = this.net.hosts[a[1]]; if (h && h.web) { h.web.files = h.web.files || {}; h.web.files[a[2]] = a.slice(3).join(' ').replace(/\\n/g, '\n') + '\n'; } }   // sim webfile loop.example /path "line one\nline two"
      else if (a[0] === 'login') {                                      // sim login root 203.0.113.66 03:12 03:40: a login today, from that address, in `last`
        var mins = function (t) { var q = t.split(':'); return +q[0] * 60 + +q[1]; }, d = mins(a[4]) - mins(a[3]);
        (this.logins = this.logins || LOGINS()).push({ u: a[1], tty: 'pts/1', from: a[2], day: 'Sun Dec  6', at: a[3], end: '- ' + a[4] + '  (' + (d < 600 ? '0' : '') + Math.floor(d / 60) + ':' + (d % 60 < 10 ? '0' : '') + d % 60 + ')', k: 20000 + +a[3].replace(':', '') });
      }
      else if (a[0] === 'release') {                                    // sim release [tampered | swapped | fakekey]: a download, its checksums, their signature and the signing key
        var tar = 'LOOP 2.4.1, as released\n', bad = 'LOOP 2.4.1, with something added\n', mode = a[1] || 'genuine', sums = function (t) { return sha256(t) + '  loop-2.4.1.tar.gz\n'; };
        this.write('~/loop-2.4.1.tar.gz', mode === 'genuine' ? tar : bad, false, 'sim');
        this.write('~/SHA256SUMS', sums(mode === 'genuine' || mode === 'swapped' ? tar : bad), false, 'sim');
        this.write('~/SHA256SUMS.sig', mode === 'fakekey' ? this.gpgSign(FAKE_KEY, sums(bad)) : this.gpgSign(REAL_KEY, sums(tar)), false, 'sim');
        this.write('~/release-key.asc', armour('PUBLIC KEY BLOCK', mode === 'fakekey' ? FAKE_KEY : REAL_KEY), false, 'sim');
      }
      else if (a[0] === 'phone') {                                      // sim phone: the phone's public key, and the settings its WireGuard app shows, waiting for this machine's key
        this.write('~/phone.pub', WG_PHONE + '\n', false, 'sim');
        this.write('~/phone.conf', '[Interface]\nPrivateKey = (kept on the phone)\nAddress = 10.8.0.2/32\nDNS = 192.168.1.1\n\n[Peer]\nPublicKey = SERVER_PUBLIC_KEY\nEndpoint = 203.0.113.77:51820\nAllowedIPs = 192.168.1.0/24, 10.8.0.0/24\n', false, 'sim');
      }
      else if (a[0] === 'stock') { this.api('GET', '/', [], null); this.apiState.stock[+a[1]] = +a[2]; }      // sim stock 2 7: the API now has 7 of product 2
      else if (a[0] === 'order') { this.api('GET', '/', [], null); this.apiState.orders.forEach(function (o) { if (o.id === a[1]) o.status = a[2]; }); }      // sim order A-1002 sent
      else if (a[0] === 'price') { this.api('GET', '/', [], null); (this.apiState.price = this.apiState.price || {})[+a[1]] = +a[2]; }          // sim price 2 4.1
      else if (a[0] === 'txt') { h = this.net.hosts[a[1]]; if (h) { h.rec = h.rec || {}; h.rec.TXT = ['"' + a.slice(2).join(' ') + '"']; } }   // sim txt _dmarc.shop.example v=DMARC1; p=reject
      else if (a[0] === 'server') { h = this.net.hosts[a[1]]; if (h && h.web) h.web.server = a[2]; }                                            // sim server new.shop.example caddy
      else if (a[0] === 'api') { this.api('GET', '/', [], null); this.apiState.down = +a[1]; }               // sim api 503: every request to the API gets that answer
      else if (a[0] === 'ttl') { h = this.net.hosts[a[1]]; if (h) h.ttl = +a[2]; }                     // sim ttl shop.example 300: the record's time to live, as set at the DNS host
      else if (a[0] === 'move' || a[0] === 'expire') {                    // sim move shop.example 203.0.113.50: the DNS host has the new address; sim expire shop.example: caches have caught up
        keys(this.net.hosts).forEach(function (k) { var x = self.net.hosts[k]; if (k === a[1] || (x.rec && x.rec.CNAME && x.rec.CNAME[0] === a[1] + '.')) { if (a[0] === 'move') x.auth = a[2]; else if (x.auth) { var to = self.hostByIp(x.auth); x.ip = x.auth; if (to && to !== x) { x.web = to.web; x.ms = to.ms; x.hops = to.hops; } } } });
      }
      else if (a[0] === 'cert') { h = this.net.hosts[a[1]]; if (h && h.web) h.web.cert = a[2]; }           // sim cert shop.example expired | soon | selfsigned | wrongname
      else if (a[0] === 'age') a.slice(2).forEach(function (p) { var n = self.node(p, true); if (n) n.age = +a[1]; });            // sim age 30 old.log: last changed 30 days ago
      else if (a[0] === 'size') a.slice(2).forEach(function (p) { var n = self.node(p); if (n && n.t === 'f') n.size = /M$/.test(a[1]) ? parseFloat(a[1]) * 1048576 : /k$/i.test(a[1]) ? parseFloat(a[1]) * 1024 : +a[1]; });
      return '';
    }
  });
  CMDS.mv = CMDS.cp; CMDS.tail = CMDS.head; CMDS.killall = CMDS.pkill; CMDS['apt-get'] = CMDS.apt; CMDS.vim = CMDS.vi = CMDS.nano; CMDS.reboot = CMDS.shutdown; CMDS.su = CMDS.passwd; CMDS['[['] = CMDS.test = CMDS['[']; CMDS['continue'] = CMDS['break'];

  var MAN = {
    ls: 'ls: list what’s in a folder\n  ls -l   one per line, with permissions, owner, size and date\n  ls -a   include hidden files, whose names start with a dot\n  ls -R   include what’s inside each folder too',
    cd: 'cd: change folder\n  cd documents   go into documents\n  cd ..          go up one level\n  cd             go home',
    pwd: 'pwd: print the folder you’re in',
    cat: 'cat: print a file\n  cat -n   number the lines',
    echo: 'echo: print some text\n  echo "hi" > file    put the text in a file\n  echo "hi" >> file   add it to the end of a file',
    mkdir: 'mkdir: make a folder\n  mkdir -p a/b/c   make every folder along the way',
    touch: 'touch: make an empty file, or update a file’s date',
    cp: 'cp: copy\n  cp a.txt b.txt    copy a file\n  cp -r docs backup   copy a folder and everything in it',
    mv: 'mv: move or rename\n  mv old.txt new.txt   rename\n  mv a.txt docs/       move into a folder',
    rm: 'rm: remove, with no recycle bin\n  rm file.txt   remove a file\n  rm -r folder  remove a folder and everything in it',
    rmdir: 'rmdir: remove an empty folder',
    head: 'head: the first lines of a file\n  head -n 3 file   the first 3',
    tail: 'tail: the last lines of a file\n  tail -n 3 file   the last 3',
    wc: 'wc: count\n  wc -l   lines\n  wc -w   words\n  wc -c   bytes',
    grep: 'grep: show the lines that contain a pattern\n  grep -i   ignore capitals\n  grep -v   lines that do NOT match\n  grep -c   count the matching lines\n  grep -n   show line numbers\n  grep -r   search every file in a folder\n  grep -h   leave the file names off, when there are several files\n  grep -E   a pattern: . any character, [0-9] a digit, + one or more, ? maybe, | or, ^ start, $ end\n  grep -o   show only the part that matched',
    sort: 'sort: put lines in order\n  sort -n   by number\n  sort -h   by size, as du -h writes it: 512 before 4.0K before 1.2M\n  sort -r   reversed\n  sort -u   drop duplicates',
    uniq: 'uniq: collapse repeated lines that sit next to each other\n  uniq -c   count how many times each appeared',
    cut: 'cut: take columns out of each line\n  cut -d, -f2   the 2nd field, split on commas',
    tr: 'tr: swap or delete characters\n  tr a-z A-Z   lower case to upper\n  tr -d ,      delete commas',
    find: 'find: look for files\n  find . -name "*.txt"   by name\n  find . -type d         folders only\n  find . -mtime +7       changed more than 7 days ago\n  find . -size +1M       bigger than a megabyte\n  find . -maxdepth 1     this folder only\n  find . -name "*.tmp" -exec rm {} \\;   run a command on each\n  find . -name "*.tmp" -delete          delete what was found\n  find / -perm -4000 -type f 2>/dev/null   set-user-ID files, which run as their owner',
    xargs: 'xargs: turn the lines coming down a pipe into arguments\n  find . -name "*.log" | xargs wc -l\n  ls | xargs -n 1 echo       one at a time\n  ls | xargs -I {} cp {} {}.bak   {} stands for each name',
    ln: 'ln: make a link\n  ln -s target name     a symbolic link called name, pointing at target\n  ln -sfn target name   replace a link that is already there',
    readlink: 'readlink: show where a symbolic link points',
    diff: 'diff: show the lines that differ between two files\n  diff old new      < is from the first file, > from the second\n  diff -u old new   the unified format, as Git shows changes\n  diff -q old new   only say whether they differ',
    alias: 'alias: a short name for a longer command\n  alias ll=\'ls -l\'\n  alias             list the ones you have',
    source: 'source: read a file of commands into this shell\n  source ~/.bashrc',
    getopts: 'getopts: read a script\u2019s options one at a time, in a while loop\n  while getopts "vo:" opt; do\n    case $opt in\n      v) verbose=yes ;;\n      o) out=$OPTARG ;;\n    esac\n  done\n  shift $((OPTIND - 1))   what is left are the other arguments\n  a letter followed by : takes a value, which arrives in $OPTARG',
    trap: 'trap: run commands when a script ends, or when something goes wrong\n  trap \'rm -f "$tmp"\' EXIT   tidy up however the script ends\n  trap \'echo "failed"\' ERR   after any command that fails\n  trap - EXIT               forget it again',
    mktemp: 'mktemp: make a new, empty file with a name nobody else is using, and print the name\n  tmp=$(mktemp)                  in /tmp\n  dir=$(mktemp -d)               a folder\n  mktemp /tmp/report.XXXXXX      the X\u2019s are filled in',
    type: 'type: say what a name is: an alias, a function, or a program and where it lives',
    jobs: 'jobs: list what this terminal has running in the background\n  sleep 300 &   start something in the background\n  kill %1       stop job number 1',
    nohup: 'nohup: keep a command running after the terminal closes\n  nohup ./long-job.sh &',
    set: 'set: change how the shell behaves, most often at the top of a script\n  set -e            stop at the first command that fails\n  set -u            treat a variable that was never set as an error\n  set -o pipefail   a pipe fails if any part of it fails\n  set -x            show each command before it runs',
    chmod: 'chmod: change permissions\n  chmod +x script.sh   let it be run\n  chmod 644 file       owner reads and writes, everyone else reads\n  chmod 4755 file      the same as 755, and set-user-ID (an s in ls -l)',
    sudo: 'sudo: run one command as the administrator, root\n  sudo -u kim cat file   run it as another user instead\n  sudo -l                what you may run\n  sudo -l -U kim         what someone else may run\n  Its rules: /etc/sudoers, and the files in /etc/sudoers.d',
    ps: 'ps: list running programs\n  ps aux   every program, from every user\n  ps -eo pid,user,%cpu,%mem,comm --sort=-%cpu   chosen columns, busiest first\n  ps -o pid,ni,cmd -p 2210   one process, with its niceness',
    kill: 'kill: stop a program by its process ID\n  kill 1234\n  kill -9 1234   stop it by force',
    apt: 'apt: install and update software\n  sudo apt update          refresh the list of what’s available\n  sudo apt install tree    install a package\n  sudo apt upgrade         install every update\n  apt list --upgradable    the updates waiting\n  sudo apt install --only-upgrade openssl   one update, and nothing else',
    man: 'man: the manual. man ls shows the manual page for ls.',
    ping: 'ping: check whether a machine answers\n  ping -c 4 host   send 4 and stop\n  ping -c 2 -M do -s 1472 host   big packets that may not be split: how big gets through?\n  ping -6 -c 2 host   over IPv6',
    ip: 'ip: this machine’s network settings\n  ip addr    its addresses\n  ip route   where traffic is sent',
    nslookup: 'nslookup: ask DNS for the address behind a name\n  nslookup name 1.1.1.1   ask a particular DNS server',
    dig: 'dig: ask DNS, in more detail\n  dig +short name              just the address\n  dig +noall +answer name      just the answer, with its TTL in seconds\n  dig TXT name                 another kind of record: A, AAAA, MX, TXT, NS, CNAME\n  dig @ns1.example.net name    ask one server, such as the domain’s own name server',
    traceroute: 'traceroute: list each router on the way to a machine',
    tcpdump: 'tcpdump: show packets, one to a line\n  tcpdump -n -r web.pcap            replay a saved capture\n  tcpdump -n -r web.pcap port 53    only packets to or from port 53\n  tcpdump -n -r web.pcap host 192.168.1.51 and tcp',
    nmcli: 'nmcli: talk to NetworkManager\n  nmcli dev wifi list                       the Wi-Fi networks in range\n  nmcli -f SSID,CHAN,SIGNAL dev wifi list   only those columns\n  nmcli -t -f SSID,CHAN dev wifi list       bare, with colons between, for scripts',
    host: 'host: look a name up\n  host loop.example',
    curl: 'curl: fetch a web address, or talk to an API\n  curl -I url                 just the headers\n  curl -i url                 the headers, then the body\n  curl -s url                 no progress or error messages\n  curl -f url                 fail, with exit code 22, on a 4xx or 5xx answer\n  curl -X DELETE url          another method: GET, POST, PUT, DELETE\n  curl -H "Name: value" url   send a header; give -H again for more\n  curl -d \'{"a":1}\' url       send a body (and use POST)\n  curl --json \'{"a":1}\' url   send JSON, with the headers that say so\n  curl -o file url            save to a file\n  curl -w "%{http_code}" url  print the status code at the end\n  curl --resolve name:443:ip url   reach a name at an address of your choosing',
    ss: 'ss: sockets\n  ss -tln   the ports this machine is listening on',
    systemctl: 'systemctl: manage background services\n  systemctl status ssh\n  systemctl list-timers            timers, and when each goes off next\n  systemctl cat site               a unit file, and its drop-in files\n  systemctl show site -p MemoryMax one setting, as systemd sees it\n  systemctl --failed     the services that stopped with an error\n  sudo systemctl stop ssh\n  sudo systemctl disable ssh\n  sudo systemctl disable --now ssh   stop it, and stop it starting at boot\n  sudo systemctl reload nginx        read its settings again, without stopping',
    sed: 'sed: change text as it flows past\n  sed \'s/old/new/\' file      the first old on each line\n  sed \'s/old/new/g\' file     every one\n  sed -E \'s/([0-9]+)/[\\1]/\'  -E for + ? | and groups; \\1 is what the first group matched\n  sed -n \'/ERROR/p\' file     print only matching lines\n  sed -i \'s/a/b/\' file       change the file itself (-i.bak keeps a copy)\n  sed \'/pattern/d\' file      delete the lines that match\n  sed \'/pattern/a\\  new line\' file   add a line after each match (i adds it before)',
    awk: 'awk: work with the columns of each line\n  awk \'{print $2}\' file             the 2nd column\n  awk \'$3 > 100\' file               lines whose 3rd column is over 100\n  awk \'$4 ~ /^\\/shop/\' file         4th column matches a pattern\n  awk \'{s += $2} END {print s}\' f   a total\n  awk -F, \'{print $1}\' file         split on commas\n  awk \'/^#/{next} {print}\' file     next: skip to the next line',
    du: 'du: how much space files and folders take\n  du -sh *              each item here, in sizes people can read\n  du -sh * | sort -h    smallest first',
    ufw: 'ufw: a simple firewall\n  sudo ufw status\n  sudo ufw allow 22\n  sudo ufw allow 51820/udp   one protocol only\n  sudo ufw enable',
    base64: 'base64: encode data as plain letters\n  base64 -d   decode it again',
    sha256sum: 'sha256sum: the SHA-256 fingerprint of a file',
    tar: 'tar: pack files into one archive, and unpack them\n  tar -czf backup.tar.gz folder   create, compressed\n  tar -tzf backup.tar.gz          list what’s inside\n  tar -xzf backup.tar.gz          unpack here\n  tar -xzf backup.tar.gz -C dir   unpack into a folder',
    crontab: 'crontab: jobs that run on a schedule\n  crontab -l      list your jobs\n  crontab file    load jobs from a file\n  crontab -r      remove them all\nA job line: minute hour day month weekday command',
    useradd: 'useradd: make a user account\n  sudo useradd -m kim   with a home folder', usermod: 'usermod: change an account\n  sudo usermod -aG group user   add the user to a group', groupadd: 'groupadd: make a group\n  sudo groupadd developers', userdel: 'userdel: remove an account\n  sudo userdel -r kim   and its home folder',
    journalctl: 'journalctl: the system’s log\n  journalctl -u ssh        one service\n  journalctl -u ssh -n 5   its last five lines\n  journalctl --since 09:00 --until 10:00   a stretch of time (also today, yesterday, "1 hour ago")\n  journalctl -g pattern    only messages that match\n  journalctl -k            the kernel’s own messages\n  journalctl -o cat        the messages alone',
    ssh: 'ssh: run a command on another machine\n  ssh sam@nas.home hostname\n  ssh nas hostname                     a name from ~/.ssh/config\n  ssh -f -N -L 8080:localhost:5000 nas   a tunnel: port 8080 here leads to port 5000 there, in the background', sshd: 'sshd: the SSH server, run as a service\n  sudo sshd -t    check /etc/ssh/sshd_config for mistakes (silent when it’s fine)\n  sudo sshd -T    list every setting in force',
    last: 'last: who logged in, when, and from where, newest first\n  last          everyone\n  last root     one user',
    who: 'who: who is logged in now',
    nginx: 'nginx: a web server, run as a service\n  sudo nginx -t    check its settings for mistakes\n  sudo nginx -T    check them, and show them all\n  Its settings: /etc/nginx/sites-available/default\n  Its files: /var/www/html\n  In a server block: add_header Name "value" always;   server_tokens off;',
    gpg: 'gpg: keys and signatures\n  gpg --import key.asc                  add a public key to your keyring\n  gpg --list-keys                       the keys you have\n  gpg --fingerprint                     the same, with each fingerprint in groups of four\n  gpg --verify file.sig file            check a signature: Good or BAD\n  gpg --delete-keys FINGERPRINT         remove a key',
    jq: 'jq: pick things out of JSON\n  jq . file.json            the whole thing, laid out\n  jq \'.name\'                one field\n  jq \'.items[0]\'            the first item of a list\n  jq \'.items[] | .name\'     a field from every item\n  jq \'.items | length\'      how many\n  jq \'.items[] | select(.stock > 0)\'   only the ones that pass a test\n  jq -r                     text without its quotes\n  jq -r \'"\\(.id) \\(.name)"\'  fields inside a line of text',
    wg: 'wg: WireGuard keys and status\n  wg genkey                     a new private key\n  wg pubkey < private.key       the public key that goes with it\n  sudo wg show                  interfaces, peers and their latest handshakes',
    'wg-quick': 'wg-quick: bring a WireGuard interface up or down\n  sudo wg-quick up wg0     reads /etc/wireguard/wg0.conf\n  sudo wg-quick down wg0', scp: 'scp: copy a file to or from another machine\n  scp file sam@nas.home:backups/\n  scp sam@nas.home:readme.txt .', 'ssh-keygen': 'ssh-keygen: make a key pair for ssh\n  ssh-keygen -t ed25519', 'ssh-copy-id': 'ssh-copy-id: install your public key on another machine\n  ssh-copy-id sam@nas.home',
    test: 'test, or [ ]: check something, for an if\n  [ -f file ]     the file exists\n  [ -d folder ]   the folder exists\n  [ -z "$x" ]     the text is empty\n  [ "$a" = "$b" ] the texts match\n  [ "$n" -gt 5 ]  a number is greater (-lt less, -eq equal)',
    read: 'read: take one line of input into a variable\n  while read line; do echo "$line"; done < file', basename: 'basename: a path’s last part\n  basename /var/log/app.log   gives app.log', dirname: 'dirname: a path without its last part',
    ipcalc: 'ipcalc: work out a network from an address and a prefix\n  ipcalc 192.168.1.130/26', nc: 'nc: test whether a port is open\n  nc -zv loop.example 443',
    history: 'history: the commands typed so far', whoami: 'whoami: the user you’re logged in as', date: 'date: the date and time', tee: 'tee: write what it’s given to a file, and pass it on as well', df: 'df: disk space\n  df -h     in sizes people can read\n  df -h /   just the disk that holds /', free: 'free: memory in use\n  free -h   in sizes people can read', which: 'which: where a command lives',
    umask: 'umask: the permissions a new file or folder starts without\n  umask        show it: 0022 takes write away from the group and others\n  umask -S     the same, as the permissions that are left\n  umask 077    from now on, new files are yours alone',
    setfacl: 'setfacl: give one more user or group access to a file\n  setfacl -m u:kim:rw file        kim may read and write it\n  setfacl -m g:editors:rX folder  the group may read, and open folders\n  setfacl -d -m g:editors:rwX dir  a default: what new files inside get\n  setfacl -x u:kim file           take kim\u2019s entry away\n  setfacl -b file                 remove every extra entry',
    getfacl: 'getfacl: show a file\u2019s access list\n  getfacl file\n  A + after the permissions in ls -l means a file has one',
    stat: 'stat: facts about a file, in a layout you choose\n  stat -c \'%a %U %G %n\' file   permissions as a number, owner, group, name\n  %A permissions as letters   %s size   %F kind of file',
    install: 'install: copy a file into place and set its permissions in one go\n  sudo install -m 755 tool.sh /usr/local/bin/tool\n  sudo install -m 644 tool.conf /etc/tool.conf\n  sudo install -d -m 755 /usr/local/share/tool   make a folder',
    visudo: 'visudo: check sudo\u2019s rules before they\u2019re used\n  sudo visudo -c            check every file of rules\n  sudo visudo -cf FILE      check one file, before it goes in /etc/sudoers.d',
    nproc: 'nproc: how many processors this machine has',
    uptime: 'uptime: how long the machine has been on, and its load averages over 1, 5 and 15 minutes',
    nice: 'nice: start a program with a lower priority\n  nice -n 10 ./long-job.sh &   10 is kinder to everything else; 19 is the kindest',
    renice: 'renice: change a running program\u2019s priority\n  renice -n 15 -p 2210         be kinder (anyone, for their own programs)\n  sudo renice -n -5 -p 2210    be less kind (root only)',
    top: 'top: the busiest programs, kept up to date\n  top -b -n 1   one screenful, printed once, for scripts and pipes',
    'systemd-analyze': 'systemd-analyze calendar: check when a timer\u2019s OnCalendar= will next go off\n  systemd-analyze calendar "Mon..Fri 08:15"\n  systemd-analyze calendar daily',
    openssl: 'openssl: certificates and TLS\n  openssl s_client -connect host:443 -servername host < /dev/null   connect, and show the chain\n  openssl s_client -brief -connect host:443 < /dev/null 2>&1        just the summary\n  ... | openssl x509 -noout -subject -issuer -dates                  read the certificate\n  openssl x509 -in cert.pem -noout -checkend 2592000                 does it run out in 30 days?\n  -tls1_2, -tls1_3   one version only',
    'update-ca-certificates': 'update-ca-certificates: trust the certificates in /usr/local/share/ca-certificates (each ending .crt)',
    resolvectl: 'resolvectl: systemd-resolved, the resolver in front of the router\n  resolvectl query name          look a name up, and say where the answer came from\n  sudo resolvectl flush-caches   forget every answer it kept\n  resolvectl status              the DNS servers it asks',
    dnsmasq: 'dnsmasq: names and addresses for a small network, run as a service\n  Its settings: /etc/dnsmasq.conf and /etc/dnsmasq.d/*.conf\n  sudo dnsmasq --test --conf-dir=/etc/dnsmasq.d   check them\n  address=/nas.home/192.168.1.30                  a name it answers itself\n  dhcp-range=192.168.1.100,192.168.1.199,12h      addresses it hands out\n  dhcp-host=MAC,name,192.168.1.30                 always this address for this device\n  The leases it has given: /var/lib/misc/dnsmasq.leases',
    timedatectl: 'timedatectl: the clock\n  timedatectl                  the time, and whether it is kept right\n  timedatectl timesync-status  the time server, and how far out the clock was\n  sudo timedatectl set-ntp true   keep it right from now on',
    sysctl: 'sysctl: the kernel\u2019s settings\n  sysctl net.ipv6.conf.wlan0.use_tempaddr            show one\n  sudo sysctl -w net.ipv6.conf.wlan0.use_tempaddr=2   change it until the next restart',
    gzip: 'gzip: compress a file, as file.gz\n  gzip big.log        replaces it with big.log.gz\n  gzip -k big.log     keeps the original too\n  gunzip big.log.gz   back again',
    zcat: 'zcat: print a compressed file, without unpacking it on disk\n  zcat auth.log.2.gz | head',
    zgrep: 'zgrep: grep that reads compressed files too\n  zgrep -h "Failed password" /var/log/auth.log*   every week of the log, without file names',
    logger: 'logger: write a line in the system\u2019s log\n  logger -t authwatch "ALERT: 17 failed logins from 192.0.2.77"\n  journalctl -t authwatch   read them back'
  };

