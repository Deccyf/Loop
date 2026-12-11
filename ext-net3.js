/* Networking, Level 3 (units 9 to 12): how addresses and names are handed out, reading captured packets, routing, switches and Wi-Fi,
   and putting a service of your own on the network safely.
   The practice machine gained routes of your own (ip route add, del and get), tcpdump for replaying saved captures, nmcli for listing
   Wi-Fi networks, firewall rules that name the caller, and a way to test this machine from another one, for this level. */
var N3_LEASES = `printf 'ADDRESS       MAC                NAME     LEASE\\n192.168.1.20  00:1b:a9:4c:10:20  printer  reserved\\n192.168.1.30  00:11:32:aa:07:30  nas      reserved\\n192.168.1.42  3c:22:fb:9a:10:42  loop     21h\\n192.168.1.51  a4:83:e7:5d:91:51  phone    23h\\n192.168.1.60  7c:64:56:0e:33:60  tv       9h\\n192.168.1.73  d8:3a:dd:07:c1:73  unknown  2h\\n' > leases.txt`;
var N3_STALE = `echo "192.0.2.99 news.example" >> /etc/hosts`;
var N3_WEB = `cat > web.pcap << 'EOF'\n# packet capture\n10:30:00.101 IP 192.168.1.42.40112 > 192.168.1.1.53: 4242+ A? loop.example. (30)\n10:30:00.118 IP 192.168.1.1.53 > 192.168.1.42.40112: 4242 1/0/0 A 203.0.113.10 (46)\n10:30:00.120 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [S], seq 1001, length 0\n10:30:00.134 IP 203.0.113.10.443 > 192.168.1.42.51514: Flags [S.], seq 7001, ack 1002, length 0\n10:30:00.134 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [.], ack 7002, length 0\n10:30:00.136 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [P.], seq 1002:1519, ack 7002, length 517\n10:30:00.151 IP 203.0.113.10.443 > 192.168.1.42.51514: Flags [.], ack 1519, length 0\n10:30:00.153 IP 203.0.113.10.443 > 192.168.1.42.51514: Flags [P.], seq 7002:8402, ack 1519, length 1400\n10:30:00.153 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [.], ack 8402, length 0\n10:30:00.290 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [F.], seq 1519, ack 8402, length 0\n10:30:00.304 IP 203.0.113.10.443 > 192.168.1.42.51514: Flags [F.], seq 8402, ack 1520, length 0\n10:30:00.304 IP 192.168.1.42.51514 > 203.0.113.10.443: Flags [.], ack 8403, length 0\nEOF`;
var N3_HOME = `cat > home.pcap << 'EOF'\n# packet capture\n20:15:00.010 IP 192.168.1.51.39001 > 192.168.1.1.53: 1101+ A? news.example. (30)\n20:15:00.022 IP 192.168.1.1.53 > 192.168.1.51.39001: 1101 1/0/0 A 198.51.100.25 (46)\n20:15:00.030 IP 192.168.1.51.44210 > 198.51.100.25.443: Flags [P.], seq 1:420, ack 1, length 419\n20:15:00.061 IP 198.51.100.25.443 > 192.168.1.51.44210: Flags [P.], seq 1:1401, ack 420, length 1400\n20:15:00.100 IP 192.168.1.60.50112 > 198.51.100.7.443: Flags [P.], seq 1:301, ack 1, length 300\n20:15:00.140 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 1:1401, ack 301, length 1400\n20:15:00.141 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 1401:2801, ack 301, length 1400\n20:15:00.142 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 2801:4201, ack 301, length 1400\n20:15:00.143 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 4201:5601, ack 301, length 1400\n20:15:00.150 IP 192.168.1.60.50112 > 198.51.100.7.443: Flags [.], ack 5601, length 0\n20:15:00.200 IP 192.168.1.42.40555 > 192.168.1.1.53: 2202+ A? loop.example. (30)\n20:15:00.212 IP 192.168.1.1.53 > 192.168.1.42.40555: 2202 1/0/0 A 203.0.113.10 (46)\n20:15:00.220 IP 192.168.1.42.51600 > 203.0.113.10.443: Flags [P.], seq 1:201, ack 1, length 200\n20:15:00.240 IP 203.0.113.10.443 > 192.168.1.42.51600: Flags [P.], seq 1:901, ack 201, length 900\n20:15:00.300 IP 192.168.1.60.50112 > 198.51.100.7.443: Flags [P.], seq 301:601, ack 5601, length 300\n20:15:00.340 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 5601:7001, ack 601, length 1400\n20:15:00.341 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 7001:8401, ack 601, length 1400\n20:15:00.400 IP 192.168.1.51.39002 > 192.168.1.1.53: 1102+ A? shop.example. (30)\n20:15:00.411 IP 192.168.1.1.53 > 192.168.1.51.39002: 1102 1/0/0 A 198.51.100.7 (46)\n20:15:00.500 IP 192.168.1.30.445 > 192.168.1.42.52001: Flags [P.], seq 1:801, ack 1, length 800\nEOF`;
var N3_SCAN = `cat > night.pcap << 'EOF'\n# packet capture\n03:12:40.001 IP 192.168.1.73.40001 > 192.168.1.42.21: Flags [S], seq 100, length 0\n03:12:40.001 IP 192.168.1.42.21 > 192.168.1.73.40001: Flags [R.], seq 0, ack 101, length 0\n03:12:40.002 IP 192.168.1.73.40002 > 192.168.1.42.22: Flags [S], seq 200, length 0\n03:12:40.002 IP 192.168.1.42.22 > 192.168.1.73.40002: Flags [S.], seq 900, ack 201, length 0\n03:12:40.003 IP 192.168.1.73.40003 > 192.168.1.42.23: Flags [S], seq 300, length 0\n03:12:40.003 IP 192.168.1.42.23 > 192.168.1.73.40003: Flags [R.], seq 0, ack 301, length 0\n03:12:40.004 IP 192.168.1.73.40004 > 192.168.1.42.80: Flags [S], seq 400, length 0\n03:12:40.004 IP 192.168.1.42.80 > 192.168.1.73.40004: Flags [R.], seq 0, ack 401, length 0\n03:12:40.005 IP 192.168.1.73.40005 > 192.168.1.42.443: Flags [S], seq 500, length 0\n03:12:40.005 IP 192.168.1.42.443 > 192.168.1.73.40005: Flags [R.], seq 0, ack 501, length 0\n03:12:40.006 IP 192.168.1.73.40006 > 192.168.1.42.631: Flags [S], seq 600, length 0\n03:12:40.006 IP 192.168.1.42.631 > 192.168.1.73.40006: Flags [R.], seq 0, ack 601, length 0\n03:12:40.007 IP 192.168.1.73.40007 > 192.168.1.42.3389: Flags [S], seq 700, length 0\n03:12:40.007 IP 192.168.1.42.3389 > 192.168.1.73.40007: Flags [R.], seq 0, ack 701, length 0\n03:12:55.400 IP 192.168.1.51.39100 > 192.168.1.1.53: 3303+ A? loop.example. (30)\n03:12:55.411 IP 192.168.1.1.53 > 192.168.1.51.39100: 3303 1/0/0 A 203.0.113.10 (46)\nEOF`;
var N3_FAR = `sim net 10.8.0.0/24 via 192.168.1.30\nsim addhost cam.shed 10.8.0.5 554`;
var N3_ARP = `printf '192.168.1.1 dev wlan0 lladdr 58:ef:68:11:22:01 REACHABLE\\n192.168.1.20 dev wlan0 lladdr 00:1b:a9:4c:10:20 REACHABLE\\n192.168.1.30 dev wlan0 lladdr 00:11:32:aa:07:30 REACHABLE\\n192.168.1.51 dev wlan0 lladdr a4:83:e7:5d:91:51 STALE\\n192.168.1.60 dev wlan0 lladdr 7c:64:56:0e:33:60 REACHABLE\\n192.168.1.73 dev wlan0 lladdr 7c:64:56:0e:33:60 REACHABLE\\n' > arp.txt`;
var N3_KEY = `ssh-keygen -q\nssh-copy-id sam@nas.home`;
var N3_LOCAL = `printf '[Unit]\\nDescription=The household site\\n\\n[Service]\\nExecStart=/usr/bin/python3 -m http.server 8080 --bind 127.0.0.1\\nWorkingDirectory=/home/sam/projects/site\\nRestart=always\\n\\n[Install]\\nWantedBy=multi-user.target\\n' > /etc/systemd/system/site.service\nsystemctl daemon-reload\nsystemctl enable --now site\n` + N3_KEY;
var N3_OPEN = `printf '[Unit]\\nDescription=The household site\\n\\n[Service]\\nExecStart=/usr/bin/python3 -m http.server 8080\\nWorkingDirectory=/home/sam/projects/site\\nRestart=always\\n\\n[Install]\\nWantedBy=multi-user.target\\n' > /etc/systemd/system/site.service\nsystemctl daemon-reload\nsystemctl enable --now site\n` + N3_KEY;
var N3_S1 = `sudo tee /etc/systemd/system/site.service > /dev/null << 'EOF'\n[Unit]\nDescription=The household site\n\n[Service]\nExecStart=/usr/bin/python3 -m http.server 8080\nWorkingDirectory=/home/sam/projects/site\nRestart=always\n\n[Install]\nWantedBy=multi-user.target\nEOF\nsudo systemctl daemon-reload\nsudo systemctl enable --now site`;
var N3_S2 = N3_S1 + `\nsudo ufw allow 22\nsudo ufw allow from 192.168.1.0/24 to any port 8080\nsudo ufw enable`;
var N3_S3 = N3_S2 + `\ncat > check.sh << 'EOF'\n#!/bin/bash\nif ! systemctl is-active site > /dev/null; then\n  echo "FAULT: the service is not running"\n  exit 1\nfi\nif ! ss -tln | grep -q ":8080"; then\n  echo "FAULT: nothing is listening on port 8080"\n  exit 1\nfi\nif ! ssh sam@nas.home curl -s http://192.168.1.42:8080 > /dev/null; then\n  echo "FAULT: the NAS cannot reach it"\n  exit 1\nfi\necho "OK"\nEOF\nchmod +x check.sh\n./check.sh`;
COURSE_NET.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'nw9', title: 'Addresses and names, handed out',
    lessons: [
      {
        id: 'nw9l1', title: 'DHCP, step by step', blurb: 'How a device gets its address, and keeps it',
        steps: [
          { t: 'learn', h: 'Four messages',
            md: 'A device that joins a network knows nothing: no address, no router, no resolver. DHCP gets it all three in four messages.\n\n**Discover**: the device shouts to everybody, “is there a DHCP server?”\n**Offer**: the router answers with an address it could have.\n**Request**: the device says “yes, that one, please”.\n**Acknowledge**: the router confirms, and writes it down.\n\nThe word `dynamic` below says this machine’s address came that way.',
            code: `ip addr | grep inet` },
          { t: 'choice', q: 'Why does a device send its first DHCP message to everybody on the network, not straight to the router?',
            opts: ['It doesn’t know the router’s address yet, or have one of its own', 'So that other devices can check the address is free', 'Routers ignore messages sent to them alone', 'To make the answer arrive faster'], a: 0,
            why: 'With no address and no idea who is out there, a broadcast is all it can send. Every device hears it, and only a DHCP server answers.' },
          { t: 'learn', h: 'A lease, not a gift',
            md: 'The address is lent for a set time, the lease, often a day. Halfway through, the device asks to keep it, and the router nearly always says yes. If a device leaves and never asks again, the lease runs out and the address goes back into the pool for somebody else.\n\nMost routers will show their table of leases. This one has been saved as a file.',
            setup: N3_LEASES, code: `cat leases.txt` },
          { t: 'choice', q: 'A lease lasts 24 hours. When does the device first ask to renew it?',
            opts: ['After 12 hours', 'After 24 hours, when it runs out', 'After 1 hour', 'Only when it restarts'], a: 0,
            why: 'Renewal starts at half-time, so there’s plenty of room to try again if the router doesn’t answer at once.' },
          { t: 'learn', h: 'Reservations',
            md: 'Things that other devices need to find, such as a printer or a NAS, shouldn’t wander from address to address. A reservation tells the router: this MAC address always gets this IP address. The device still asks by DHCP, and always hears the same answer.\n\nThat’s easier to manage than typing a fixed address into the device itself, because every address is still written down in one place.',
            setup: N3_LEASES, code: `grep reserved leases.txt` },
          { t: 'choice', q: 'A laptop says its address is 169.254.17.3, and nothing loads. What has happened?',
            opts: ['No DHCP server answered, so it made an address up for itself', 'The router gave it an address from a guest network', 'Its lease has been renewed too many times', 'It has been given a public address by mistake'], a: 0,
            why: 'Addresses starting 169.254 are what a device gives itself when its Discover gets no Offer. Look at the Wi-Fi link and the router, not at the websites.' },
          { t: 'learn', h: 'Picking a column out',
            md: 'Tables like this one are easy to question with two small tools. `awk` splits each line into columns at the spaces: `$1` is the first, `$2` the second, and a test in front picks the lines. `grep -c` counts the lines that match.',
            setup: N3_LEASES, code: `awk '$3 == "tv" {print $1}' leases.txt\ngrep -c reserved leases.txt` },
          { t: 'code', q: 'One device on the list is a stranger: its name is `unknown`. Print its MAC address, and nothing else.', starter: ``, setup: N3_LEASES,
            alt: `sed -i 's/d8:3a:dd:07:c1:73/b8:27:eb:44:19:02/' leases.txt`,
            nudge: 'The name is the third column and the MAC address the second. `awk` can test one column and print another.',
            hint: '`awk \'$3 == "unknown" {print $2}\' leases.txt` tests the name and prints the MAC address.',
            sol: `awk '$3 == "unknown" {print $2}' leases.txt` },
          { t: 'code', q: 'How many addresses are out on a timed lease? Leave out the reserved ones and the heading line, and show the number alone.', starter: ``, setup: N3_LEASES,
            alt: `echo "192.168.1.80  10:2c:6b:9e:00:80  tablet   5h" >> leases.txt`,
            nudge: '`tail -n +2` gives a file without its first line, and `grep -v` keeps the lines that don’t match. Adding `-c` counts them.',
            hint: '`tail -n +2 leases.txt | grep -vc reserved` drops the heading, and counts the lines that don’t say reserved.',
            sol: `tail -n +2 leases.txt | grep -vc reserved` }
        ]
      },
      {
        id: 'nw9l2', title: 'Names without DNS', blurb: 'The hosts file: older than DNS, and still asked first',
        steps: [
          { t: 'learn', h: 'The first place a name is looked up',
            md: 'Before DNS existed, every machine kept a file listing names and their addresses. The file is still there, at /etc/hosts, and it’s still looked at first: a name found in it never reaches DNS at all.\n\nEach line is an address, and then one or more names for it.',
            code: `cat /etc/hosts` },
          { t: 'learn', h: 'Names of your own',
            md: 'That makes it a quick way to give short names to your own devices. The file belongs to root, and a plain `>>` is done by your own shell, which isn’t allowed to write there. So the line is piped into `sudo tee -a`, which does the writing as root. The `-a` adds to the end, and without it the whole file would be replaced.',
            code: `echo "192.168.1.20 printer" | sudo tee -a /etc/hosts\nping -c 1 printer` },
          { t: 'choice', q: 'The hosts file says shop.example is 10.0.0.9. DNS says it’s 198.51.100.7. Which one does a browser on this machine use?',
            opts: ['10.0.0.9, because the hosts file is looked at first', '198.51.100.7, because DNS is newer', 'Whichever answers first', 'Neither: the clash is an error'], a: 0,
            why: 'A match in the hosts file ends the search. That’s useful for testing a new server before the real DNS record is changed, and it’s also how one forgotten line can break a site on one machine only.' },
          { t: 'learn', h: 'Works for everyone but me',
            md: 'A stale line in the hosts file is hard to spot, because the usual DNS tools don’t see it. `dig` asks DNS directly and skips the file, so it reports the right address, while `ping`, `curl` and browsers go on using the wrong one.\n\nWhen the two disagree, read the hosts file.',
            setup: N3_STALE, code: `ping -c 1 news.example\ndig +short news.example\ngrep news /etc/hosts` },
          { t: 'blank', q: 'Add a name for the printer', code: `echo "192.168.1.20 printer" | sudo ___ -a /etc/hosts`, gaps: ['tee'],
            opts: ['tee', 'cat', 'echo', 'write'],
            why: '`tee` writes what it’s given into a file, and because it runs under `sudo`, it’s allowed to. `sudo echo "…" >> /etc/hosts` fails, because the `>>` is done by your own shell before `sudo` is even started.' },
          { t: 'choice', q: 'Somebody adds the line `0.0.0.0 ads.example` to their hosts file. What is that for?',
            opts: ['To block the site: its name now leads nowhere', 'To make the site load faster', 'To give the site a fixed address on the home network', 'To send the site through a VPN'], a: 0,
            why: '0.0.0.0 isn’t the site’s address, so anything asking for that name never reaches the site, and usually fails at once. Lists of advertising and malware names are blocked this way.' },
          { t: 'code', q: 'Give the NAS a short name. Add a line to /etc/hosts so that `backup` means 192.168.1.30, and then ping it once by that name.', starter: ``,
            hideGoal: true, verify: 'ping -c 1 backup | head -1; grep -c localhost /etc/hosts',
            nudge: 'A line in the hosts file is an address and then a name. Writing to that file needs `sudo tee -a`, fed by a pipe.',
            hint: '`echo "192.168.1.30 backup" | sudo tee -a /etc/hosts`, and then `ping -c 1 backup`.',
            sol: `echo "192.168.1.30 backup" | sudo tee -a /etc/hosts\nping -c 1 backup` },
          { t: 'fix', q: 'news.example opens for everybody else in the house, but not on this machine. The two commands below show the symptom. Find the cause, and remove it.', setup: N3_STALE,
            starter: `ping -c 1 news.example\ndig +short news.example\n`,
            hideGoal: true, verify: 'ping -c 1 news.example | head -1; grep -c "" /etc/hosts',
            nudge: '`dig` and `ping` disagree about the address. One of them asks DNS and the other looks somewhere else first.',
            hint: 'There’s a stale line for news.example in /etc/hosts. `sudo sed -i \'/news.example/d\' /etc/hosts` deletes every line that mentions it.',
            sol: `ping -c 1 news.example\ndig +short news.example\nsudo sed -i '/news.example/d' /etc/hosts` }
        ]
      },
      {
        id: 'nw9l3', title: 'Resolvers', blurb: 'Who answers DNS questions, and what to do when they stop',
        steps: [
          { t: 'learn', h: 'The machine that does the asking',
            md: 'Your computer doesn’t work its way through DNS itself. It hands each question to a resolver, which asks the root servers, then the servers for the ending such as `.example`, then the servers for the name itself, and brings back the answer.\n\nAt home the resolver is usually the router, which passes questions on to your provider. The file /etc/resolv.conf says which resolver this machine uses, and `dig` ends by naming the one that answered.',
            code: `cat /etc/resolv.conf\ndig loop.example` },
          { t: 'learn', h: 'How long an answer keeps',
            md: 'Look at the answer line again: after the name comes a number, 186. That’s the TTL: how many more seconds the resolver may keep its copy before asking again. Keeping answers is what makes DNS quick.\n\nIt’s also why a change to a DNS record doesn’t show up everywhere at once: resolvers go on giving out the old answer until their copy runs out.',
            code: `dig loop.example | grep "IN"` },
          { t: 'choice', q: 'A record has a TTL of 3600. You change where it points. What’s the longest anybody should go on getting the old answer?',
            opts: ['About an hour', 'About a minute', 'About a day', 'Until they restart their router'], a: 0,
            why: '3600 seconds is an hour. A resolver that fetched the old answer a moment before the change keeps it for the full hour. People planning a move lower the TTL a day or two beforehand.' },
          { t: 'learn', h: 'Asking a particular resolver',
            md: 'Put `@` and an address in front of the name, and `dig` asks that resolver instead of your usual one. 1.1.1.1, 8.8.8.8 and 9.9.9.9 are public resolvers that anybody may use.\n\nComparing answers from two resolvers tells you whether a problem is with the name or with your resolver.',
            code: `dig @1.1.1.1 loop.example +short\ndig @9.9.9.9 loop.example +short` },
          { t: 'learn', h: 'DNS down is not internet down',
            md: 'When the resolver fails, everything that uses names stops, and it looks exactly as if the internet has gone. Three commands tell the difference. Here a name fails, an address works, and a different resolver answers. So the line is fine, and the fault is the resolver.',
            setup: `sim dns 192.168.1.1 down`, code: `ping -c 1 loop.example\nping -c 1 1.1.1.1 | tail -2\ndig @1.1.1.1 loop.example +short`, oops: true },
          { t: 'choice', q: '`ping 1.1.1.1` works. `ping loop.example` says “Temporary failure in name resolution”. Where is the fault?',
            opts: ['In DNS: the resolver isn’t answering', 'In the Wi-Fi link', 'At loop.example itself', 'In the router’s firewall'], a: 0,
            why: 'Packets are getting out and back, so the link and the router are fine. Only the step that turns a name into an address has failed.' },
          { t: 'blank', q: 'Ask the resolver at 9.9.9.9', code: `dig ___9.9.9.9 shop.example +short`, gaps: ['@'],
            opts: ['@', '-s', '#', '>'],
            why: 'The `@` marks the address as the server to ask. Without it, `dig` would take 9.9.9.9 as one more name to look up.' },
          { t: 'fix', q: 'Pages have stopped loading by name: the router’s resolver has failed. Point this machine at 1.1.1.1 instead, with 9.9.9.9 as a second choice in case the first stops too. The commands below show the fault.', setup: `sim dns 192.168.1.1 down`,
            starter: `ping -c 1 loop.example\ndig @1.1.1.1 loop.example +short\n`,
            hideGoal: true, verify: 'grep -c nameserver /etc/resolv.conf; head -1 /etc/resolv.conf; tail -1 /etc/resolv.conf; ping -c 1 loop.example | head -1',
            nudge: 'The resolvers are listed in /etc/resolv.conf, one `nameserver` line each, tried from the top. The file belongs to root.',
            hint: '`printf \'nameserver 1.1.1.1\\nnameserver 9.9.9.9\\n\' | sudo tee /etc/resolv.conf` replaces the file with the two lines. This time there’s no `-a`, because the old line has to go.',
            sol: `ping -c 1 loop.example\ndig @1.1.1.1 loop.example +short\nprintf 'nameserver 1.1.1.1\\nnameserver 9.9.9.9\\n' | sudo tee /etc/resolv.conf`,
            why: 'On many systems this file is rewritten for you whenever the network reconnects, so the lasting place for the change is the network settings, or the router, which hands a resolver to every device along with its address.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'nw10', title: 'Reading the wire',
    lessons: [
      {
        id: 'nw10l1', title: 'Packets, one line each', blurb: 'What a capture shows, and how to read it',
        steps: [
          { t: 'learn', h: 'A recording of the traffic',
            md: '`tcpdump` records the packets passing through a network interface and prints one line for each. A recording is called a capture. Recording needs root, and on a network you don’t run it also needs permission, because a capture holds other people’s traffic.\n\nThis capture was saved while a browser opened loop.example. `-r` replays a file and `-n` keeps addresses as numbers. Each line gives the time, who sent it and from which port, who it was for and on which port, and then what it was. Real captures show a few more details on each line; these are trimmed to the parts that matter.',
            setup: N3_WEB, code: `tcpdump -n -r web.pcap -c 2` },
          { t: 'choice', q: 'In `192.168.1.42.51514 > 203.0.113.10.443`, what is 51514?',
            opts: ['The port on the sender’s side, picked for this one conversation', 'The number of bytes the packet carries', 'The process ID of the browser sending it', 'The time in milliseconds since it started'], a: 0,
            why: 'tcpdump writes the port straight after the address. The server’s side is the well-known 443; the client’s side is a high number chosen at random, so that the replies find their way back to the right program.' },
          { t: 'learn', h: 'The handshake, in three lines',
            md: 'You met the TCP handshake in Level 2. In a capture it’s three lines, told apart by their flags.\n\n`[S]` is SYN: “I’d like to connect.”\n`[S.]` is SYN with an acknowledgement: “yes, and I heard you.” The dot means ACK.\n`[.]` is a bare ACK: “and I heard you.”\n\nA filter after the file name keeps only the packets it matches. `tcp` leaves out the DNS lines.',
            setup: N3_WEB, code: `tcpdump -n -r web.pcap -c 3 tcp` },
          { t: 'choice', q: 'Which flags, in order, open a TCP connection?',
            opts: ['`[S]`, then `[S.]`, then `[.]`', '`[S]`, then `[.]`, then `[S.]`', '`[P.]`, then `[S.]`, then `[.]`', '`[S]`, then `[F.]`, then `[.]`'], a: 0,
            why: 'The client’s SYN, the server’s SYN with its ACK, and the client’s ACK. Only after those three does any data move.' },
          { t: 'learn', h: 'Data, and goodbye',
            md: '`[P.]` marks a packet carrying data, and `length` says how many bytes. `[F.]` is FIN: “I’ve finished.” Each side says it and each side acknowledges it.\n\nOne more flag matters, though it isn’t in this capture. `[R]` is RST, a reset: the connection is slammed shut, or was never allowed to open.',
            setup: N3_WEB, code: `tcpdump -n -r web.pcap tcp | tail -6` },
          { t: 'choice', q: 'A machine sends `[S]` to port 23 on another, and gets `[R.]` straight back. What does that say?',
            opts: ['Nothing is listening on port 23 there: it was refused', 'The connection opened, and data can flow', 'A firewall threw the packet away', 'The packet was lost on the way'], a: 0,
            why: 'A reset is a prompt, definite “no”. A firewall that drops packets sends nothing at all, and the caller waits until it gives up. That difference, refused against timed out, is one of the most useful clues in fault-finding.' },
          { t: 'code', q: 'How many packets in web.pcap were sent by the server, 203.0.113.10? Show the number alone.', starter: ``, setup: N3_WEB,
            alt: `echo "10:30:00.400 IP 203.0.113.10.443 > 192.168.1.42.51514: Flags [.], ack 1520, length 0" >> web.pcap`,
            nudge: 'A filter can keep only the packets from one sender: `src host` and the address. `wc -l` counts the lines that are left.',
            hint: '`tcpdump -n -r web.pcap src host 203.0.113.10 | wc -l`.',
            sol: `tcpdump -n -r web.pcap src host 203.0.113.10 | wc -l` },
          { t: 'code', q: 'Before the browser could connect, it had to ask where loop.example was. Show only the DNS packets in web.pcap: the ones to or from port 53.', starter: ``, setup: N3_WEB,
            alt: `echo "10:30:00.500 IP 192.168.1.42.40113 > 192.168.1.1.53: 4243+ A? shop.example. (30)" >> web.pcap`,
            nudge: 'A filter can pick packets by port number, whichever side the port is on.',
            hint: '`tcpdump -n -r web.pcap port 53`.',
            sol: `tcpdump -n -r web.pcap port 53` }
        ]
      },
      {
        id: 'nw10l2', title: 'Filters, and who is talking', blurb: 'From hundreds of lines to an answer',
        steps: [
          { t: 'learn', h: 'Filters that combine',
            md: 'A real capture runs to thousands of lines, so the skill is in cutting it down. Filters join with `and`, `or` and `not`.\n\n`host` matches either side, and `src` or `dst` in front pins it to the sender or the receiver. `port` works the same way. `tcp`, `udp` and `icmp` pick the kind of packet.\n\nThis capture is twenty packets from a home network one evening.',
            setup: N3_HOME, code: `tcpdump -n -r home.pcap host 192.168.1.42\ntcpdump -n -r home.pcap src host 192.168.1.51 and not port 53` },
          { t: 'choice', q: 'What does the filter `dst port 443` keep?',
            opts: ['Packets going to port 443', 'Packets coming from port 443', 'Packets with 443 bytes in them', 'Packets to or from port 443'], a: 0,
            why: '`dst` is the destination side. Requests going to a web server match, and the server’s replies, which come from port 443, don’t.' },
          { t: 'learn', h: 'Counting who sent what',
            md: 'To see who is busiest, pull one column out of every line and count how often each value turns up. Three tools do it.\n\n`awk \'{print $3}\'` prints the third column, the sender with its port. `cut -d. -f1-4` keeps the first four pieces between dots, which is the address without the port. `sort | uniq -c` counts each different line, and a last `sort -rn` puts the biggest count on top.',
            setup: N3_HOME, code: `tcpdump -n -r home.pcap | awk '{print $3}' | cut -d. -f1-4 | sort | uniq -c | sort -rn` },
          { t: 'blank', q: 'Count the packets sent by each address', setup: N3_HOME, code: `tcpdump -n -r home.pcap | awk '{print $3}' | cut -d. -f1-4 | sort | ___ -c`, gaps: ['uniq'],
            opts: ['uniq', 'wc', 'grep', 'count'],
            why: '`uniq -c` squashes runs of identical lines into one and counts them. It only notices lines that are next to each other, which is why `sort` goes first.' },
          { t: 'learn', h: 'What a scan looks like',
            md: 'This capture was taken at three in the morning. One device sends a SYN to port after port on this machine, all within a few thousandths of a second. Nothing ordinary behaves like that: it’s a port scan, somebody or something looking for open doors.\n\nThe replies tell you what it found. Most ports answered `[R.]`, closed. Port 22 answered `[S.]`, open. Now check that address against the router’s lease table, and find out what the device is.',
            setup: N3_SCAN, code: `tcpdump -n -r night.pcap src host 192.168.1.73\ntcpdump -n -r night.pcap src host 192.168.1.42 | grep "S\\."` },
          { t: 'choice', q: 'In a capture, what marks a port scan out from ordinary traffic?',
            opts: ['One sender, SYNs to many different ports, in a very short time', 'A great deal of data sent to one port at once', 'Many DNS questions about one name', 'Packets with a length of 0'], a: 0,
            why: 'Ordinary programs know which port they want. Trying dozens of them one after another, and never sending any data, is somebody mapping what’s open. Bare ACKs have a length of 0 too, and they’re everywhere.' },
          { t: 'code', q: 'Which names did devices look up in home.pcap? A DNS question has `A?` in it, with the name straight after. Print the names asked for, one to a line.', starter: ``, setup: N3_HOME,
            alt: `echo "20:15:00.600 IP 192.168.1.60.50200 > 192.168.1.1.53: 1500+ A? slow.example. (30)" >> home.pcap`,
            nudge: 'Keep the DNS packets with a filter, keep the questions with `grep`, and then print the one column that holds the name.',
            hint: '`tcpdump -n -r home.pcap port 53 | grep "A?" | awk \'{print $8}\'`. The name is the eighth column.',
            sol: `tcpdump -n -r home.pcap port 53 | grep "A?" | awk '{print $8}'` },
          { t: 'code', q: 'In night.pcap, the scanner at 192.168.1.73 tried a list of ports on this machine. Print the address and port it aimed at each time, as tcpdump shows them, one to a line.', starter: ``, setup: N3_SCAN,
            alt: `echo "03:12:40.008 IP 192.168.1.73.40008 > 192.168.1.42.8080: Flags [S], seq 800, length 0" >> night.pcap`,
            nudge: 'Filter for the packets the scanner sent. The fifth column of each line is where the packet was going.',
            hint: '`tcpdump -n -r night.pcap src host 192.168.1.73 | awk \'{print $5}\'`. Each line of the answer ends with a colon, as tcpdump writes it.',
            sol: `tcpdump -n -r night.pcap src host 192.168.1.73 | awk '{print $5}'` }
        ]
      },
      {
        id: 'nw10l3', title: 'Build: who is using the line?', blurb: 'Three stages, from a capture to a league table', build: true,
        steps: [
          { t: 'learn', h: 'The evening slowdown',
            md: 'Every evening the connection crawls, and everybody blames everybody else. A capture settles it. This build turns home.pcap into a table of who received the most data, and then into a script that does the same for any capture.\n\nThe bytes are in the last column of each line, which `awk` calls `$NF`. It’s built in three stages, and your work carries over from each stage to the next.',
            setup: N3_HOME, code: `tcpdump -n -r home.pcap tcp | head -4\ntcpdump -n -r home.pcap tcp | awk '{print $NF}' | head -4` },
          { t: 'code', q: 'Stage 1. Add up the bytes carried by every TCP packet in home.pcap, and show the total as a number on its own.', starter: ``, setup: N3_HOME,
            alt: `echo "20:15:00.700 IP 198.51.100.7.443 > 192.168.1.60.50112: Flags [P.], seq 8401:9801, ack 601, length 1400" >> home.pcap`,
            nudge: '`awk` can keep a running total: add the last column to a variable on every line, and print the variable in an `END` block.',
            hint: '`tcpdump -n -r home.pcap tcp | awk \'{sum += $NF} END {print sum}\'`.',
            sol: `tcpdump -n -r home.pcap tcp | awk '{sum += $NF} END {print sum}'` },
          { t: 'code', carry: true, q: 'Stage 2. One total isn’t enough: split it by who the data was sent to. Make a file called usage.txt with a line for each destination, holding its total bytes and then the address with its port, as tcpdump shows it. Biggest first.', setup: N3_HOME,
            starter: `tcpdump -n -r home.pcap tcp | awk '{sum += $NF} END {print sum}'\n`,
            alt: `echo "20:15:00.700 IP 198.51.100.25.443 > 192.168.1.51.44210: Flags [P.], seq 1401:9801, ack 420, length 8400" >> home.pcap`,
            nudge: 'Give `awk` a total for each destination: an array whose key is the fifth column. Print every key with its total at the end, and sort by number.',
            hint: '`tcpdump -n -r home.pcap tcp | awk \'{t[$5] += $NF} END {for (k in t) print t[k], k}\' | sort -rn > usage.txt`.',
            sol: `tcpdump -n -r home.pcap tcp | awk '{sum += $NF} END {print sum}'\ntcpdump -n -r home.pcap tcp | awk '{t[$5] += $NF} END {for (k in t) print t[k], k}' | sort -rn > usage.txt` },
          { t: 'code', carry: true, q: 'Stage 3. Make it a tool. Write a script called usage.sh that takes a capture file as its argument and prints that league table for it, biggest first. After the table it prints one more line: `Busiest: ` and then the address at the top. Make it runnable, and run it on home.pcap.', setup: N3_HOME,
            starter: `tcpdump -n -r home.pcap tcp | awk '{t[$5] += $NF} END {for (k in t) print t[k], k}' | sort -rn > usage.txt\n`,
            hideGoal: true, verify: './usage.sh home.pcap | tail -3; cp home.pcap two.pcap; echo "20:15:00.700 IP 198.51.100.25.443 > 192.168.1.51.44210: Flags [P.], seq 1401:9801, ack 420, length 8400" >> two.pcap; ./usage.sh two.pcap | tail -1; ./usage.sh two.pcap | wc -l',
            nudge: 'Inside the script, `$1` is the capture’s name. Save the table in a file first: then it can be shown, and its top line read again for the last line.',
            hint: 'In the script: the same pipeline with `"$1"` in place of the file name, ending `> /tmp/usage.txt`. Then `cat /tmp/usage.txt`, and `echo "Busiest: $(head -1 /tmp/usage.txt | awk \'{print $2}\')"`.',
            sol: `cat > usage.sh << 'EOF'\n#!/bin/bash\ntcpdump -n -r "$1" tcp | awk '{t[$5] += $NF} END {for (k in t) print t[k], k}' | sort -rn > /tmp/usage.txt\ncat /tmp/usage.txt\necho "Busiest: $(head -1 /tmp/usage.txt | awk '{print $2}')"\nEOF\nchmod +x usage.sh\n./usage.sh home.pcap`,
            why: 'The television, by a long way. A capture, a filter, one column added up for each key, and a sort: the same four moves answer most “who is doing what” questions on a network.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'nw11', title: 'Bigger networks',
    lessons: [
      {
        id: 'nw11l1', title: 'Routing tables', blurb: 'How a machine decides where to send each packet',
        steps: [
          { t: 'learn', h: 'A short list of directions',
            md: 'Every machine keeps a routing table: a list of networks, and where to send packets meant for each. `ip route` shows it.\n\nA home machine has two lines. One says that 192.168.1.0/24 is reached directly, through the Wi-Fi. The other is the default route: anything else goes to the router at 192.168.1.1.',
            code: `ip route` },
          { t: 'learn', h: 'The most exact match wins',
            md: 'When several lines could apply, the one with the longest prefix wins, because it’s the most exact. An address on the home network matches both lines, and /24 beats the default, which is really /0: it matches everything.\n\n`ip route get` shows the choice for one address. `via` names the router the packet is handed to, and when there’s no `via` the packet goes straight to its destination.',
            code: `ip route get 192.168.1.30\nip route get 203.0.113.10` },
          { t: 'choice', q: 'A table has these routes: `default via 192.168.1.1`, `10.0.0.0/8 via 192.168.1.2` and `10.8.0.0/24 via 192.168.1.30`. Where does a packet for 10.8.0.5 go?',
            opts: ['To 192.168.1.30, because /24 is the most exact match', 'To 192.168.1.2, because that route is listed first', 'To 192.168.1.1, the default', 'To all three, and the fastest wins'], a: 0,
            why: 'All three lines match 10.8.0.5. The order they’re written in doesn’t matter: the longest prefix does. /24 is longer than /8, and /8 is longer than the default.' },
          { t: 'learn', h: 'A network the router doesn’t know',
            md: 'Suppose the NAS at 192.168.1.30 also has a cable to a second network, 10.8.0.0/24, with the cameras in the shed on it. Your machine has never heard of that network, so packets for it follow the default route to the main router, which hasn’t heard of it either. They vanish.\n\nA static route fixes it: for 10.8.0.0/24, go through 192.168.1.30. The next router has to be on a network you’re already joined to.',
            setup: N3_FAR, code: `ping -c 1 10.8.0.5 | tail -1\nsudo ip route add 10.8.0.0/24 via 192.168.1.30\nip route\nping -c 1 10.8.0.5 | tail -2` },
          { t: 'blank', q: 'Send traffic for the shed network through the NAS', setup: N3_FAR, code: `sudo ip route add 10.8.0.0/24 ___ 192.168.1.30\nip route get 10.8.0.5`, gaps: ['via'],
            opts: ['via', 'to', 'from', 'dev'],
            why: '`via` names the next router on the way. `dev` names an interface on this machine, which is used for networks that are reached directly.' },
          { t: 'choice', q: 'A route added with `ip route add` works. After a restart it has gone. Why?',
            opts: ['It only changed the table in memory: lasting routes go in the settings', 'Routes last for one lease, like addresses', 'The router deletes routes it didn’t hand out itself', 'It needed `sudo` a second time to be saved'], a: 0,
            why: 'The `ip` command changes the running system and writes nothing to disk. That makes it safe to experiment with: a restart undoes any mistake. A route that should last belongs in the network settings, or better still on the router, which can hand it to every device.' },
          { t: 'code', q: 'The cameras live on 10.8.0.0/24, behind the NAS at 192.168.1.30. Add a route to that network, and then ping the camera at 10.8.0.5 once.', starter: ``, setup: N3_FAR,
            nudge: 'A static route names a network, and the router on your own network that leads to it.',
            hint: '`sudo ip route add 10.8.0.0/24 via 192.168.1.30`, and then `ping -c 1 10.8.0.5`.',
            sol: `sudo ip route add 10.8.0.0/24 via 192.168.1.30\nping -c 1 10.8.0.5` },
          { t: 'fix', q: 'Somebody tried to add the route for the cameras and got it wrong: packets for 10.8.0.0/24 are being sent to the printer. Put the route right, so that it goes through the NAS at 192.168.1.30.', setup: N3_FAR + `\nip route add 10.8.0.0/24 via 192.168.1.20`,
            starter: `ip route\nping -c 1 10.8.0.5 | tail -1\n`,
            nudge: '`ip route add` refuses a second route for a network that already has one. The wrong one has to be deleted before the right one can be added.',
            hint: '`sudo ip route del 10.8.0.0/24` removes the wrong line. Then `sudo ip route add 10.8.0.0/24 via 192.168.1.30`.',
            sol: `ip route\nping -c 1 10.8.0.5 | tail -1\nsudo ip route del 10.8.0.0/24\nsudo ip route add 10.8.0.0/24 via 192.168.1.30` }
        ]
      },
      {
        id: 'nw11l2', title: 'Switches and the ARP table', blurb: 'How devices on one network find each other',
        steps: [
          { t: 'learn', h: 'What a switch does',
            md: 'The box that the cables plug into is a switch, and the back of a home router has a small one built in. A switch works with MAC addresses, the hardware addresses that network cards are made with.\n\nIt watches the sender’s MAC address on everything that arrives, and so learns which device is on which socket. From then on, a frame for that device goes out of that one socket and no other. Only two things go everywhere: broadcasts, and frames for an address it hasn’t learnt yet.',
            code: `ip link` },
          { t: 'learn', h: 'From IP address to MAC address',
            md: 'Programs deal in IP addresses, and the switch deals in MAC addresses. ARP joins the two. Before your machine can send to 192.168.1.30, it broadcasts “who has 192.168.1.30?”, and the NAS replies with its MAC address.\n\nThe answers are kept for a while in the ARP table, which `ip neigh` shows. REACHABLE means the answer was confirmed lately, and STALE means it’s due to be checked.',
            code: `ip neigh` },
          { t: 'choice', q: 'Your machine wants to send to 203.0.113.10, out on the internet. Whose MAC address does it need?',
            opts: ['The router’s, because the packet is handed to the router first', 'The MAC address of 203.0.113.10 itself', 'Nobody’s: MAC addresses aren’t used for the internet', 'The switch’s'], a: 0,
            why: 'MAC addresses only reach as far as your own network. A packet for anywhere else is put in a frame addressed to the router, and the router sends it on in a new frame of its own.' },
          { t: 'learn', h: 'One network cut into several',
            md: 'A bigger switch can be divided into VLANs: separate networks that share the same box and the same cables. Each socket is put in one VLAN, and devices in different VLANs can’t see each other’s broadcasts or reach each other without going through a router, where a firewall can decide what’s allowed.\n\nThat’s how an office keeps its guests, its printers and its accounts department apart without a switch for each. Where one cable has to carry several VLANs, between two switches for instance, each frame gets a tag saying which VLAN it belongs to.',
            code: `ipcalc 192.168.20.0/24` },
          { t: 'choice', q: 'Two devices are plugged into the same switch, in different VLANs. One pings the other. What’s needed for it to work?',
            opts: ['A router between the two VLANs, and a rule that allows it', 'Nothing: the same switch always connects them', 'A longer cable', 'Both devices set to the same MAC address'], a: 0,
            why: 'To the two devices, a VLAN is a separate network. Traffic crosses from one to the other only through a router, and that’s the point: the router is where you decide what may cross.' },
          { t: 'learn', h: 'When the table looks wrong',
            md: 'Every device should have a MAC address of its own. When the same one appears against two IP addresses, look into it. It may be one device with two addresses. It may be a clash. Or it may be a device answering ARP questions that were meant for another, which is a way of getting in the middle of its traffic.\n\n`uniq -d` prints only the lines that turn up more than once.',
            setup: N3_ARP, code: `cat arp.txt\nawk '{print $5}' arp.txt | sort | uniq -d` },
          { t: 'code', q: 'Something on the network has the MAC address a4:83:e7:5d:91:51. Use the live ARP table to print its IP address, and nothing else.', starter: ``,
            nudge: '`ip neigh` prints the table, with the IP address in the first column. `grep` can find the line.',
            hint: '`ip neigh | grep a4:83:e7:5d:91:51 | awk \'{print $1}\'`.',
            must: [[/ip\s+n|arp/, 'Read the address out of the live table, with `ip neigh`.']],
            sol: `ip neigh | grep a4:83:e7:5d:91:51 | awk '{print $1}'` },
          { t: 'code', q: 'In the saved table arp.txt, one MAC address turns up twice. Print the lines for the two IP addresses that share it.', starter: ``, setup: N3_ARP,
            alt: `sed -i 's/192.168.1.73 dev wlan0 lladdr 7c:64:56:0e:33:60/192.168.1.73 dev wlan0 lladdr 00:1b:a9:4c:10:20/' arp.txt`,
            nudge: 'Find the repeated MAC address first, with `sort` and `uniq -d` on that column. `$( )` can hand the result to `grep`.',
            hint: '`grep $(awk \'{print $5}\' arp.txt | sort | uniq -d) arp.txt`. The part in `$( )` finds the repeated address, and `grep` shows the lines with it.',
            sol: `grep $(awk '{print $5}' arp.txt | sort | uniq -d) arp.txt` }
        ]
      },
      {
        id: 'nw11l3', title: 'Wi-Fi that works', blurb: 'Channels, bands and signal, read from a scan',
        steps: [
          { t: 'learn', h: 'What a scan shows',
            md: 'Wi-Fi is radio, and everybody nearby shares the same air. A scan lists every network in range. `nmcli` does it, and `-f` picks the columns.\n\nCHAN is the channel a network transmits on. SIGNAL is strength out of 100, as heard from where this machine sits.',
            code: `nmcli -f SSID,CHAN,SIGNAL,SECURITY dev wifi list` },
          { t: 'learn', h: 'Two bands',
            md: 'Channels 1 to 13 are in the 2.4 GHz band. It reaches further and goes through walls better, but it’s narrow and crowded: there’s only room for three networks that don’t overlap, on channels 1, 6 and 11.\n\nChannels from 36 upwards are in the 5 GHz band: much more room and much faster, with a shorter reach. Newer equipment adds a 6 GHz band above that. A router usually runs a network on each band.',
            code: `nmcli -f SSID,CHAN,FREQ dev wifi list` },
          { t: 'choice', q: 'A laptop sits in the same room as the router, and there are two networks to choose from. Which should it join?',
            opts: ['The 5 GHz one: it’s faster, and the router is close', 'The 2.4 GHz one: lower numbers are faster', 'Either: the band makes no difference to speed', 'The 2.4 GHz one: it’s the more secure of the two'], a: 0,
            why: 'Close to the router, 5 GHz wins easily. The 2.4 GHz band earns its place at the far end of the house, and with small devices such as plugs and sensors that only speak 2.4.' },
          { t: 'learn', h: 'Sharing a channel',
            md: 'Networks on the same channel take turns to speak, so each gets a share of the time. That’s slower, but it’s orderly. Networks on channels that overlap, such as 3 and 6, are worse: they drown each other out. So on 2.4 GHz the rule is to pick 1, 6 or 11, whichever is quietest.\n\n`-t` gives bare values with nothing else on the line, ready for counting.',
            code: `nmcli -t -f CHAN dev wifi list | sort -n | uniq -c` },
          { t: 'choice', q: 'A network’s signal is fine and its speed is poor. The scan shows five other networks on its channel. What’s the likely cause?',
            opts: ['It’s sharing the channel, and waiting its turn to speak', 'Its password is too long to check quickly', 'The router is too close to the laptop', 'Its lease has run out and needs renewing'], a: 0,
            why: 'A strong signal says the radio link is good, not that the air is free. With six networks on one channel, each gets a small share. Moving to a quieter channel, or to 5 GHz, is the fix.' },
          { t: 'blank', q: 'List only the names and channels', code: `nmcli ___ SSID,CHAN dev wifi list`, gaps: ['-f'],
            opts: ['-f', '-t', '-c', '-n'],
            why: '`-f` is for fields: the columns you want. `-t` makes the output terse, with colons between the values.' },
          { t: 'code', q: 'How many of the networks in range leave channel 6 alone? Count the ones on any other channel, and show the number on its own.', starter: ``,
            nudge: 'Ask for the channel column on its own, in the terse form. `grep -v` keeps the lines that don’t match, and `-x` makes a pattern match the whole line.',
            hint: '`nmcli -t -f CHAN dev wifi list | grep -vxc 6`. Without `-x`, the 6 in 36 would count as a match too.',
            must: [[/nmcli/, 'Get the answer out of the scan, with `nmcli`.']],
            sol: `nmcli -t -f CHAN dev wifi list | grep -vxc 6` },
          { t: 'code', q: 'One network in range has no password at all: its SECURITY column shows `--`. Print its name, and nothing else.', starter: ``,
            nudge: 'In the terse form, each line is the fields with a colon between them. `grep` can find the line, and `cut -d:` can split it.',
            hint: '`nmcli -t -f SSID,SECURITY dev wifi list | grep -- "--" | cut -d: -f1`. The first `--` tells `grep` that what follows is a pattern, not an option.',
            must: [[/nmcli/, 'Get the answer out of the scan, with `nmcli`.']],
            sol: `nmcli -t -f SSID,SECURITY dev wifi list | grep -- "--" | cut -d: -f1` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'nw12', title: 'A service on your network',
    lessons: [
      {
        id: 'nw12l1', title: 'Listening, and to whom', blurb: 'Why a service can work here and nowhere else',
        steps: [
          { t: 'learn', h: 'Which address a service listens on',
            md: 'A program that serves the network opens a port and listens. It also chooses which of the machine’s addresses to listen on, and that decides who can reach it.\n\n`ss -tln` shows the choice. 0.0.0.0 means every address the machine has, so other devices can connect. 127.0.0.1 means this machine only: nothing from outside can reach it, whatever the firewall says.',
            setup: N3_LOCAL, code: `ss -tln` },
          { t: 'learn', h: 'It works on my machine',
            md: 'This service listens on 127.0.0.1 only. From this machine it answers. From the NAS, tried over `ssh`, the connection fails at once, as if nothing were there.\n\nA great many “it works for me but nobody else can open it” problems are exactly this.',
            setup: N3_LOCAL, code: `curl -s localhost:8080 | head -1\nssh sam@nas.home curl http://192.168.1.42:8080`, oops: true },
          { t: 'choice', q: '`ss -tln` shows a database listening on `127.0.0.1:5432`. Who can connect to it?',
            opts: ['Only programs on the same machine', 'Any device on the home network', 'Anybody on the internet', 'Nobody, until the firewall is opened'], a: 0,
            why: '127.0.0.1 is the machine talking to itself. That’s the right choice for a database that only a website on the same machine uses: there’s nothing for anybody outside to attack.' },
          { t: 'learn', h: 'Refused, or silence',
            md: 'How a connection fails says where to look.\n\n**Connection refused** arrives at once. The machine was reached, and nothing was listening on that port and address. Look at the service: is it running, and what is it bound to?\n\n**Timed out** arrives after a long wait. Nothing came back at all. A firewall dropped the packet, or the machine isn’t there. Look at the firewall and the path.\n\nHere the firewall allows port 9000, where nothing is listening, and says nothing about port 8080, where the site is.',
            setup: N3_OPEN + `\nufw allow 9000\nufw enable`, code: `sudo ufw status\nssh sam@nas.home nc -zv 192.168.1.42 9000\nssh sam@nas.home nc -zv 192.168.1.42 8080`, oops: true },
          { t: 'choice', q: 'From another machine, a connection to your new service fails instantly with “Connection refused”. What’s the first thing to check?',
            opts: ['Whether the service is running, and where it listens', 'The rules in this machine’s firewall', 'The password for the Wi-Fi network', 'The resolver that DNS questions go to'], a: 0,
            why: 'An instant refusal means the machine answered, so the path and the firewall let the packet through. What’s missing is a listener: `systemctl status` and `ss -tln` come first.' },
          { t: 'learn', h: 'Opening it up',
            md: 'For this small web server, the address is set on the command line. Take `--bind 127.0.0.1` away, tell systemd to read the file again, and restart the service. `sed -i` edits the file where it is.',
            setup: N3_LOCAL, code: `sudo sed -i 's/ --bind 127.0.0.1//' /etc/systemd/system/site.service\nsudo systemctl daemon-reload\nsudo systemctl restart site\nss -tln | grep 8080\nssh sam@nas.home curl -s http://192.168.1.42:8080 | head -1` },
          { t: 'fix', q: 'The household site is meant to be open to every device at home, but only this machine can see it. The command below shows how it’s been started. Change it to listen on every address, and restart it.', setup: N3_LOCAL,
            starter: `grep ExecStart /etc/systemd/system/site.service\n`,
            hideGoal: true, verify: 'ss -tln | grep 8080; ssh sam@nas.home curl -s http://192.168.1.42:8080 | head -1; systemctl is-active site',
            nudge: 'The `--bind` part of the command pins the service to this machine. After the unit file changes, systemd has to read it again before a restart will use it.',
            hint: '`sudo sed -i \'s/ --bind 127.0.0.1//\' /etc/systemd/system/site.service`, then `sudo systemctl daemon-reload`, then `sudo systemctl restart site`.',
            sol: `grep ExecStart /etc/systemd/system/site.service\nsudo sed -i 's/ --bind 127.0.0.1//' /etc/systemd/system/site.service\nsudo systemctl daemon-reload\nsudo systemctl restart site` }
        ]
      },
      {
        id: 'nw12l2', title: 'Firewall rules that name the caller', blurb: 'Open to the household, and to nobody else',
        steps: [
          { t: 'learn', h: 'A port, and who may use it',
            md: 'In Level 2, a firewall rule opened a port to everybody or shut it to everybody. A rule can also say who is calling. This one opens port 8080, but only to addresses on the home network.\n\n`from` takes one address, or a whole network written with its prefix. `to any port` names the port on this machine.',
            setup: N3_OPEN, code: `sudo ufw allow from 192.168.1.0/24 to any port 8080\nsudo ufw enable\nsudo ufw status` },
          { t: 'choice', q: 'The firewall has one rule, `8080 ALLOW 192.168.1.0/24`, and is switched on. A machine at 203.0.113.50 tries port 8080. What happens?',
            opts: ['Nothing comes back: no rule allows it, so the packet is dropped', 'It connects, because the port is open', 'It’s refused at once, with a reset sent back', 'It’s passed on to the router to decide'], a: 0,
            why: 'ufw starts from “nothing comes in”, and each rule is an exception. A caller that no rule mentions is dropped in silence, so from the outside the machine might as well not be there.' },
          { t: 'learn', h: 'Test it from the other side',
            md: 'A firewall rule can’t be tested from the machine it protects, because traffic from a machine to itself doesn’t pass through the rules. Test from another device.\n\nHere the NAS is inside the allowed network, so port 8080 answers. Port 22 was never allowed, so the second test hangs and then times out. Had ssh been your only way into this machine, you’d now be locked out: always allow your own way in before switching a firewall on.',
            setup: N3_OPEN + `\nufw allow from 192.168.1.0/24 to any port 8080\nufw enable`, code: `ssh sam@nas.home nc -zv 192.168.1.42 8080\nssh sam@nas.home nc -zv 192.168.1.42 22`, oops: true },
          { t: 'blank', q: 'Let only the NAS reach port 5432', code: `sudo ufw allow ___ 192.168.1.30 to any port 5432\nsudo ufw status`, gaps: ['from'],
            opts: ['from', 'only', 'host', 'src'],
            why: '`from` and an address limit the rule to that caller. One address with no prefix means that device alone.' },
          { t: 'learn', h: 'Before you open it to the world',
            md: 'Letting the household in is a small step. Letting the internet in, with a port forward on the router, is a large one: within minutes, automatic scanners will have found the port and begun trying it.\n\nIf people outside really need the service, it wants HTTPS, a login, and prompt updates. If only you need it from outside, a VPN into the home network, as in Level 2, gets you in without opening anything to anybody else.',
            code: `curl -s ifconfig.me\nss -tln` },
          { t: 'choice', q: 'You’d like to see your home cameras from your phone when you’re out. Which way exposes the least?',
            opts: ['A VPN into the home network, with nothing forwarded', 'Forwarding the cameras’ port on the router', 'Switching the router’s firewall off while you’re away', 'Giving each camera a public address'], a: 0,
            why: 'With a VPN, the one thing facing the internet is the VPN itself, which is built to be attacked. A forwarded camera port puts the camera’s own software, often years out of date, in front of everybody.' },
          { t: 'code', q: 'Set this machine’s firewall up for a shared service. Allow ssh, on port 22, from anywhere. Allow port 8080 from the home network, 192.168.1.0/24, only. Then switch the firewall on.', starter: ``, setup: N3_OPEN,
            nudge: 'Two rules, and then `enable`. A rule for everybody names only the port, and a rule for some callers starts with `from`.',
            hint: '`sudo ufw allow 22`, then `sudo ufw allow from 192.168.1.0/24 to any port 8080`, then `sudo ufw enable`.',
            sol: `sudo ufw allow 22\nsudo ufw allow from 192.168.1.0/24 to any port 8080\nsudo ufw enable` },
          { t: 'fix', q: 'The firewall is on, and the household site on port 8080 has stopped answering the rest of the house. The command below shows the rules. Add what’s missing, so that the home network, 192.168.1.0/24, can reach port 8080 and nobody else can.', setup: N3_OPEN + `\nufw allow 22\nufw enable`,
            starter: `sudo ufw status\nssh sam@nas.home nc -zv 192.168.1.42 8080\n`,
            nudge: 'The test from the NAS times out, which points at the firewall. The rule has to name the callers as well as the port.',
            hint: '`sudo ufw allow from 192.168.1.0/24 to any port 8080`. A plain `sudo ufw allow 8080` would work for the house, but it would let everybody else in too.',
            sol: `sudo ufw status\nssh sam@nas.home nc -zv 192.168.1.42 8080\nsudo ufw allow from 192.168.1.0/24 to any port 8080` }
        ]
      },
      {
        id: 'nw12l3', title: 'Build: a service, safely shared', blurb: 'Three stages: serve it, fence it, and check it', build: true,
        steps: [
          { t: 'learn', h: 'From a folder to a household service',
            md: 'This build takes the small site in projects/site and shares it with the house, properly: a service that starts by itself, a firewall that lets the household in and nobody else, and a script that checks each layer in turn and names the first one that’s broken.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: N3_KEY, code: `cat projects/site/index.html\nss -tln` },
          { t: 'code', q: 'Stage 1. Serve it. Write a unit file for a service called site: python3’s http.server on port 8080, working in /home/sam/projects/site, listening on every address. It restarts if it dies, and starts at boot. Then get systemd to read it, and enable and start it.', setup: N3_KEY,
            starter: `sudo tee /etc/systemd/system/site.service > /dev/null << 'EOF'\n[Unit]\nDescription=The household site\n\n[Service]\n\n[Install]\n\nEOF\n`,
            hideGoal: true, verify: 'systemctl is-active site; systemctl is-enabled site; ssh sam@nas.home curl -s http://192.168.1.42:8080 | head -1; grep -c "^Restart=always" /etc/systemd/system/site.service',
            nudge: 'The `[Service]` part needs the command with its full path, the folder to work in, and what to do if it stops. With no `--bind`, the server listens on every address.',
            hint: 'Under `[Service]`: `ExecStart=/usr/bin/python3 -m http.server 8080`, `WorkingDirectory=/home/sam/projects/site` and `Restart=always`. Under `[Install]`: `WantedBy=multi-user.target`. After `EOF`: `sudo systemctl daemon-reload`, then `sudo systemctl enable --now site`.',
            sol: N3_S1 },
          { t: 'code', carry: true, q: 'Stage 2. Fence it. Allow ssh, on port 22, from anywhere, so that you can’t lock yourself out. Allow port 8080 from the home network, 192.168.1.0/24, only. Then switch the firewall on.', setup: N3_KEY,
            starter: N3_S1 + `\n`, hideGoal: true,
            verify: 'sudo ufw status | tail -2; ssh sam@nas.home nc -zv 192.168.1.42 8080; ssh sam@nas.home nc -zv 192.168.1.42 22',
            nudge: 'The rule for ssh names only the port. The rule for the site starts with `from` and the home network. The firewall does nothing until it’s enabled.',
            hint: '`sudo ufw allow 22`, then `sudo ufw allow from 192.168.1.0/24 to any port 8080`, then `sudo ufw enable`.',
            sol: N3_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Check it. Write a script called check.sh that tests the layers in order, and stops at the first that fails, with exit code 1. Is the service active? If not: `FAULT: the service is not running`. Is anything listening on port 8080? If not: `FAULT: nothing is listening on port 8080`. Can the NAS fetch the page? If not: `FAULT: the NAS cannot reach it`. If all three pass, it prints `OK`. Make it runnable, and run it.', setup: N3_KEY,
            starter: N3_S2 + `\n`, hideGoal: true,
            verify: './check.sh; sudo ufw delete allow from 192.168.1.0/24 to any port 8080 > /dev/null; ./check.sh; echo "code $?"; sudo systemctl stop site; ./check.sh; echo "code $?"',
            nudge: 'Each test is a command that works or fails, so each can go after `if !`. Send what the commands print to /dev/null, so that only your own messages show.',
            hint: 'Three blocks of the same shape: `if ! systemctl is-active site > /dev/null; then`, the message, `exit 1`, `fi`. The second tests `ss -tln | grep -q ":8080"`, and the third `ssh sam@nas.home curl -s http://192.168.1.42:8080 > /dev/null`. Last line: `echo "OK"`.',
            sol: N3_S3,
            why: 'That completes Level 3. Service, port, firewall, and a test from the far side: when something on a network stops working, that’s the order to check in, and now a script does it for you.' }
        ]
      }
    ]
  }
);
