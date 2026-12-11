/* Networking, Level 1. Commands really run, on the practice machine in sim-sh.js, which has a pretend home network around it:
   this machine 192.168.1.42, router 192.168.1.1, a printer, a NAS, a phone and a TV, and a few websites beyond. See NOTES.md. */
var NW_DNS = `sim dns 192.168.1.1 down`;
var NW_TWO = `sim wifi off\nsim dns 192.168.1.1 down`;
var COURSE_NET = {
  id: 'net', lang: 'net', name: 'Networking', file: 'network.sh', main: 'terminal',
  says: 'How devices find and talk to each other',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'nw1', title: 'How networks work',
      lessons: [
        {
          id: 'nw1l1', title: 'What a network is', blurb: 'Devices, routers and packets',
          steps: [
            { t: 'learn', h: 'Devices that can talk', fig: 'home-net',
              md: 'A network is two or more devices that can send data to each other. The devices in your home form a local network, a LAN for short. One box, the router, joins that small network to the biggest one of all: the internet.\n\nThis course has a practice machine built in, with a pretend home network around it. You type a command, press Run and read the reply. Its replies keep to the parts that matter, so a real machine often prints a few more details. `hostname` prints this machine’s name.',
              code: `hostname` },
            { t: 'choice', q: 'What is a router’s main job?',
              opts: ['Passing data between your home network and the internet', 'Turning website names into addresses', 'Storing copies of the websites you visit', 'Checking each device for viruses'], a: 0,
              why: 'A router sits between two networks and passes packets from one to the other.' },
            { t: 'learn', h: 'Who else is here?',
              md: '`ip neigh` lists the neighbours: the devices this machine has talked to on the local network.\n\nEach one has two addresses. The first is its IP address, which the network hands out and which can change. The one after lladdr is its MAC address, which is built into the device’s network hardware.',
              code: `ip neigh` },
            { t: 'choice', q: 'Which address is built into a device’s network hardware?',
              opts: ['Its MAC address', 'Its IP address', 'Its host name', 'Its port number'], a: 0,
              why: 'The MAC address comes with the hardware. The IP address is lent to the device by whichever network it joins.' },
            { t: 'learn', h: 'Data travels in packets',
              md: 'Nothing crosses a network in one piece. A photo, a web page or a video call is cut into small packets, and each is labelled with the address it came from and the address it’s going to.\n\nThe packets travel separately and are put back together at the far end. If one goes missing, only that one is sent again.' },
            { t: 'choice', q: 'Why is data cut into packets?',
              opts: ['A lost piece can be sent again without resending the rest', 'Small pieces can’t be read by anyone else', 'Each packet can go to a different device', 'Routers can only store one packet a second'], a: 0,
              why: 'Packets also let many conversations share one line, each taking turns a piece at a time.' },
            { t: 'type', q: 'What’s the three-letter name for a local network, such as the one in a home?', answers: ['LAN', 'lan', 'Lan', 'a LAN'],
              why: 'LAN stands for local area network. The internet is a network of networks that joins them up.' },
            { t: 'code', q: 'List the devices this machine has seen on the local network.', starter: ``,
              hint: 'The command is `ip neigh`, short for neighbours.',
              sol: `ip neigh` }
          ]
        },
        {
          id: 'nw1l2', title: 'IP addresses', blurb: 'Every device needs one',
          steps: [
            { t: 'learn', h: 'An address for every device', fig: 'ip-parts',
              md: 'Packets need an address to find their way. An IPv4 address is four numbers from 0 to 255, joined by dots.\n\n`ip addr` shows this machine’s addresses. Look for the line that starts with inet under wlan0, which is the Wi-Fi adapter. The one called lo is the machine talking to itself.',
              code: `ip addr` },
            { t: 'choice', q: 'Which of these can’t be an IPv4 address?', mono: true,
              opts: ['192.168.1.300', '10.0.0.1', '172.16.5.9', '8.8.8.8'], a: 0,
              why: 'Each of the four numbers has to be between 0 and 255, and 300 is too big.' },
            { t: 'learn', h: 'Just the address',
              md: '`hostname -I` prints the address and nothing else.\n\nOne address is special. 127.0.0.1 always means this machine itself, whichever machine you’re on. Its name is localhost.',
              code: `hostname -I` },
            { t: 'learn', h: 'Private and public',
              md: 'Some ranges are set aside for private networks and never appear on the internet: anything starting 192.168 or 10, and 172.16 to 172.31. Millions of homes use 192.168.1.42 at the same moment. It doesn’t matter, because the address only means something inside each home.\n\nThe internet sees your router’s public address instead. `curl ifconfig.me` asks a website which address it sees you coming from.',
              code: `hostname -I\ncurl ifconfig.me` },
            { t: 'choice', q: 'Which of these is a private address?', mono: true,
              opts: ['10.4.20.7', '203.0.113.10', '8.8.8.8', '1.1.1.1'], a: 0,
              why: 'Anything starting with 10 is private. The others are public addresses out on the internet.' },
            { t: 'learn', h: 'IPv6',
              md: 'IPv4 has room for about four billion addresses, and the world has used them up. IPv6 is the newer scheme. Its addresses are written as groups of letters and digits, such as `2001:db8::42`, and there are enough for every device ever likely to be made.\n\nBoth are in use today, side by side.' },
            { t: 'choice', q: 'Why was IPv6 created?',
              opts: ['IPv4 was running out of addresses', 'IPv4 was too slow for video', 'IPv4 couldn’t be used over Wi-Fi', 'IPv4 addresses were too hard to remember'], a: 0,
              why: 'Four billion sounded like plenty in 1981. There are now more phones than that.' },
            { t: 'code', q: 'Print this machine’s IP address on its own, with nothing around it.', starter: ``,
              must: [[/\bhostname\b/, 'Use `hostname -I`, which prints only the address.']],
              hint: '`hostname -I`, with a capital I.',
              sol: `hostname -I` }
          ]
        },
        {
          id: 'nw1l3', title: 'Ping', blurb: 'Is anybody there?',
          steps: [
            { t: 'learn', h: 'Send a packet, wait for the echo',
              md: '`ping` sends a small packet to another machine and waits for it to come back. `-c 2` means send two and stop. Without it, ping carries on until you press Ctrl and C.\n\nEach reply shows how long the round trip took, in milliseconds: thousandths of a second.',
              code: `ping -c 2 192.168.1.1` },
            { t: 'choice', q: 'A reply says `time=14.2 ms`. What took 14.2 milliseconds?',
              opts: ['The packet’s trip there and back', 'The packet’s trip there', 'Looking up the name', 'Starting the ping program'], a: 0,
              why: 'Ping times the round trip. Under about 50 ms feels instant, and over about 150 ms makes calls and games feel laggy.' },
            { t: 'learn', h: 'Further away takes longer',
              md: 'The router is a few metres away. A web server may be in another country, and its packets pass through many routers on the way.',
              code: `ping -c 2 loop.example\nping -c 2 slow.example` },
            { t: 'learn', h: 'When nothing comes back',
              md: '100% packet loss means no replies arrived. The machine may be switched off. It may also be up and simply set to ignore pings, so silence isn’t proof on its own.',
              code: `ping -c 2 down.example` },
            { t: 'choice', q: 'A ping shows 100% packet loss. What do you know for certain?',
              opts: ['No replies came back', 'The machine is switched off', 'Your own network is broken', 'The name doesn’t exist'], a: 0,
              why: 'That’s all it proves. Finding out why takes more tests, which is what the last unit of this course is about.' },
            { t: 'blank', q: 'Send exactly four pings', code: `ping ___ 4 loop.example`, gaps: ['-c'],
              opts: ['-c', '-n', '-4', '-t'],
              why: 'The c is for count.' },
            { t: 'choice', q: 'A video call keeps freezing, and a ping shows 20% packet loss. What’s going on?',
              opts: ['Some packets are going missing on the way', 'The other person has hung up', 'DNS has stopped working', 'The call is using the wrong port'], a: 0,
              why: 'Lost packets have to be sent again or done without. Either way a live call stutters. Weak Wi-Fi is the usual cause at home.' },
            { t: 'code', q: 'Send three pings to the printer at 192.168.1.20.', starter: ``,
              hint: '`ping -c 3` and then the address.',
              sol: `ping -c 3 192.168.1.20` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'nw2', title: 'Names, ports and the web',
      lessons: [
        {
          id: 'nw2l1', title: 'DNS', blurb: 'Turning names into addresses',
          steps: [
            { t: 'learn', h: 'The internet’s phone book', fig: 'dns-journey',
              md: 'People remember names, and networks only understand numbers. The Domain Name System, DNS, sits in between. Before your browser can load loop.example, it asks a DNS server for the address behind the name.\n\n`nslookup` does that by hand. The top two lines say which DNS server answered. The last two are the answer.',
              code: `nslookup loop.example` },
            { t: 'choice', q: 'What does a DNS server do?',
              opts: ['Gives the IP address that belongs to a name', 'Stores the pages of a website', 'Hands out addresses to new devices', 'Blocks unsafe websites'], a: 0,
              why: 'It’s a lookup service. The website itself lives on a different server, at the address DNS gives back.' },
            { t: 'learn', h: 'Which server gets asked?',
              md: '`dig +short` is another lookup tool, and prints only the address.\n\nThe file `/etc/resolv.conf` holds the DNS server this machine uses. At home that’s normally your router, which passes the question on to a bigger server.',
              code: `dig +short shop.example\ncat /etc/resolv.conf` },
            { t: 'learn', h: 'Asking someone else',
              md: 'Some DNS servers are open to everyone. 1.1.1.1 is run by Cloudflare, 8.8.8.8 by Google and 9.9.9.9 by Quad9. Put a server’s address after the name to ask that server directly.\n\nIt’s the quickest way to find out whether your usual DNS server is the thing that’s broken.',
              code: `nslookup loop.example 1.1.1.1` },
            { t: 'blank', q: 'Look the name up using the DNS server at 9.9.9.9', code: `nslookup news.example ___`, gaps: ['9.9.9.9'],
              opts: ['9.9.9.9', '+short', '-c 1', '/etc/hosts'],
              why: 'A second word after the name tells `nslookup` which server to ask.' },
            { t: 'learn', h: 'When the name doesn’t exist',
              md: 'NXDOMAIN is DNS for “there’s no such name”. A typing mistake in a web address ends here.',
              code: `nslookup nowhere.example` },
            { t: 'choice', q: 'A website loads when you type its IP address, but not when you type its name. Where’s the fault?',
              opts: ['In DNS', 'At the website’s server', 'In your Wi-Fi', 'In the cable to the router'], a: 0,
              why: 'The address works, so the connection and the server are fine. Only the step that turns the name into the address is failing.' },
            { t: 'code', q: 'Find the IP address of news.example, and print nothing else.', starter: ``,
              must: [[/\b(dig|nslookup|host)\b/, 'Let a DNS tool look it up. `dig +short` prints only the address.']],
              hint: '`dig +short` and then the name.',
              sol: `dig +short news.example` }
          ]
        },
        {
          id: 'nw2l2', title: 'Ports', blurb: 'One machine, many services',
          steps: [
            { t: 'learn', h: 'Which program is it for?', fig: 'ports',
              md: 'An IP address gets a packet to the right machine. But one machine runs many programs at once: a web server, remote log-in, a printer service. A port number says which program a packet is for.\n\nPorts run from 0 to 65535, and well-known services have fixed ones. `ss -tln` lists the ports this machine is listening on.',
              code: `ss -tln` },
            { t: 'choice', q: 'Which port does secure web traffic, HTTPS, use?', mono: true,
              opts: ['443', '80', '22', '53'], a: 0,
              why: 'HTTPS is 443. Plain HTTP is 80, SSH is 22 and DNS is 53.' },
            { t: 'learn', h: 'Who’s behind each port?',
              md: 'Add a p, and `ss` names the program.\n\nThe address in front of the port matters. `0.0.0.0` means the port is open to every network the machine is on. `127.0.0.1` means only programs on this same machine can reach it.',
              code: `ss -tlnp` },
            { t: 'choice', q: 'A service is listening on `127.0.0.1:631`. Who can connect to it?',
              opts: ['Only programs on this same machine', 'Any device on the home network', 'Anyone on the internet', 'Nobody, because the port is closed'], a: 0,
              why: '127.0.0.1 is the machine talking to itself, so nothing outside it can reach that port.' },
            { t: 'learn', h: 'Starting a service opens a port',
              md: 'Here `sudo apt install nginx` installs a web server, and port 80 appears in the list.\n\nEvery open port is a door that someone can knock on. That’s why a well-kept machine only runs the services it needs.',
              code: `sudo apt install nginx\nss -tlnp` },
            { t: 'learn', h: 'Two ways to send: TCP and UDP',
              md: 'TCP checks that every packet arrives, in the right order, and sends again any that go missing. Web pages, email and downloads use it.\n\nUDP just sends, with no checking. It’s used where speed matters more than perfection: video calls, games and DNS lookups.' },
            { t: 'choice', q: 'Which of these suits UDP better than TCP?',
              opts: ['A live video call', 'A bank transfer', 'Downloading a program', 'Sending an email'], a: 0,
              why: 'On a call, a late packet is useless, so there’s no point sending it again. The others must arrive complete.' },
            { t: 'type', q: 'Which port number does SSH, remote log-in, listen on?', answers: ['22', 'port 22'],
              why: 'Port 22. It’s one of the most probed ports on the internet, which is why it’s worth knowing.' },
            { t: 'code', q: 'Show the ports this machine is listening on, with the name of the program behind each one.', starter: ``,
              alt: `sim service nginx 80 on`,
              hint: '`ss -tlnp`. The p adds the program’s name.',
              sol: `ss -tlnp` }
          ]
        },
        {
          id: 'nw2l3', title: 'The web', blurb: 'Requests, responses and status codes',
          steps: [
            { t: 'learn', h: 'A simple conversation',
              md: 'The web runs on a short exchange. Your browser sends a request, and the server sends back a response. The rules of that exchange are called HTTP.\n\n`curl` makes the request without a browser and prints what comes back. Here that’s the page’s HTML.',
              code: `curl https://loop.example` },
            { t: 'learn', h: 'The headers come first',
              md: 'Every response starts with a status line and some headers that describe what follows. `curl -I` shows only those.\n\nThe number on the first line is the status code. 200 means all is well.',
              code: `curl -I https://loop.example` },
            { t: 'learn', h: 'Codes worth knowing',
              md: '404 means the server is fine, but there’s no page at that address. 301 means the page has moved, and the location header says where to. Codes that start with a 5 mean the server itself has gone wrong.',
              code: `curl -I https://news.example/nothing\ncurl -I http://shop.example` },
            { t: 'choice', q: 'A page returns status 404. What does that tell you?',
              opts: ['The server answered, but there’s no page at that address', 'The server is switched off', 'Your internet connection has failed', 'The page has moved to a new address'], a: 0,
              why: 'A 404 is still an answer. Something had to be up and running to send it.' },
            { t: 'learn', h: 'HTTP and HTTPS',
              md: 'Plain HTTP sends everything as readable text, so anyone on the path can see it. HTTPS wraps the same conversation in encryption, on port 443. That’s why shop.example sends visitors from http to https.\n\n`curl -L` follows a redirect, as a browser does.',
              code: `curl -L http://shop.example` },
            { t: 'choice', q: 'What does HTTPS add to HTTP?',
              opts: ['Encryption, so that others on the path can’t read it', 'Compression, so that pages load faster', 'A spare copy of each packet, in case one is lost', 'A way to reach a site without DNS'], a: 0,
              why: 'It also proves that the server is the one the address names. Never type a password into a page that’s plain http.' },
            { t: 'type', q: 'Which status code means a request worked?', answers: ['200', '200 OK'],
              why: 'Codes starting with 2 mean success, 3 a redirect, 4 a mistake in the request and 5 a fault on the server.' },
            { t: 'code', q: 'Show only the headers that news.example sends back over https.', starter: ``,
              hint: '`curl -I` and then the full address, starting with https://.',
              sol: `curl -I https://news.example` }
          ]
        },
        {
          id: 'nw2l4', title: 'Build: a site health check', blurb: 'Three stages, one short report', build: true,
          steps: [
            { t: 'learn', h: 'Is the site up?',
              md: 'When someone says a website is down, three quick checks narrow it down. Does the name resolve? Does the server answer? How long does the trip take? This build saves all three into one report.\n\nThree symbols do the saving. `>` sends a command’s output into a file. `>>` adds to the end of a file. An upright bar hands the output on to another command: `head -n 1` keeps only the first line, and `tail -n 1` only the last.\n\nOn a real machine, `curl` also draws a progress table when its output goes into a pipe or a file. It isn’t saved, and `-s` hides it.',
              code: `curl -I https://loop.example | head -n 1` },
            { t: 'code', q: 'Stage 1. Save the IP address of loop.example, on its own, into a file called report.txt.', starter: ``,
              hint: '`dig +short loop.example > report.txt`.',
              sol: `dig +short loop.example > report.txt` },
            { t: 'code', carry: true, q: 'Stage 2. Add the status line of the site’s response to the end of report.txt. It’s the first line that `curl -I` prints for https://loop.example.',
              starter: `dig +short loop.example > report.txt\n`,
              hint: '`curl -I https://loop.example | head -n 1 >> report.txt`. Two arrows, so that the address stays in the file.',
              sol: `dig +short loop.example > report.txt\ncurl -I https://loop.example | head -n 1 >> report.txt` },
            { t: 'code', carry: true, show: true, q: 'Stage 3. Ping loop.example three times, and add the last line of what ping prints, which holds the timings, to the report. Then show the report.',
              starter: `dig +short loop.example > report.txt\ncurl -I https://loop.example | head -n 1 >> report.txt\n`,
              hint: '`ping -c 3 loop.example | tail -n 1 >> report.txt`, then `cat report.txt`.',
              sol: `dig +short loop.example > report.txt\ncurl -I https://loop.example | head -n 1 >> report.txt\nping -c 3 loop.example | tail -n 1 >> report.txt\ncat report.txt`,
              why: 'Three lines that answer three questions: the name resolves, the server answers, and the trip is quick. People who run websites have checks like this running every minute.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'nw3', title: 'Your home network',
      lessons: [
        {
          id: 'nw3l1', title: 'What the router does', blurb: 'Gateways, NAT and DHCP',
          steps: [
            { t: 'learn', h: 'The way out',
              md: 'Your machine can talk directly to anything on its own network. Everything else it hands to the router, which is called the default gateway.\n\n`ip route` shows that rule on its first line: by default, send it via 192.168.1.1.',
              code: `ip route` },
            { t: 'choice', q: 'What is the default gateway?',
              opts: ['Where packets go when they’re for another network', 'The first device to join the network', 'The server that looks up names', 'The fastest device on the network'], a: 0,
              why: 'At home it’s your router. If the gateway is wrong or unreachable, local devices still work but the internet doesn’t.' },
            { t: 'learn', h: 'One public address, shared',
              md: 'Your internet provider gives your home one public address. The router shares it between every device. It rewrites the address on each packet as it leaves, and remembers who asked, so that the reply goes back to the right device.\n\nThat trick is called NAT, network address translation.',
              code: `hostname -I\ncurl ifconfig.me` },
            { t: 'choice', q: 'Two phones in the same house visit the same website. Which addresses does the website see?',
              opts: ['The same public address for both', 'Each phone’s own private address', 'Each phone’s MAC address', 'The router’s private address, 192.168.1.1'], a: 0,
              why: 'Everything in the home leaves through the router, wearing its one public address.' },
            { t: 'learn', h: 'Addresses, handed out automatically',
              md: 'Nobody types an IP address into a new phone. When a device joins, it asks for one, and the router’s DHCP service lends it an address, along with the gateway and the DNS server to use. The loan is called a lease, and it’s renewed every so often.\n\nThe word dynamic in `ip addr` means this address arrived that way.',
              code: `ip addr` },
            { t: 'choice', q: 'What does DHCP give a device that joins the network?',
              opts: ['An IP address, the gateway and the DNS server to use', 'A MAC address of its own', 'The Wi-Fi password, so it can join next time', 'A public address of its own'], a: 0,
              why: 'Everything a device needs to start talking. When DHCP fails, devices connect to the Wi-Fi but nothing loads.' },
            { t: 'type', q: 'Which three letters name the trick that lets a whole home share one public address?', answers: ['NAT', 'nat', 'Nat'],
              why: 'Network address translation. It’s also why a device at home can’t be reached from outside unless the router is told to allow it.' },
            { t: 'code', q: 'Look up your gateway’s address with `ip route`. Then ping it twice.', starter: ``,
              must: [[/\bip\s+r/, 'Start with `ip route`, which shows the gateway.']],
              hint: 'The gateway is the address after the words default via. Then `ping -c 2` and that address.',
              sol: `ip route\nping -c 2 192.168.1.1` }
          ]
        },
        {
          id: 'nw3l2', title: 'Subnets and masks', blurb: 'Which devices are on your network?',
          steps: [
            { t: 'learn', h: 'Two parts to every address', fig: 'ip-parts',
              md: 'An address has two parts: the network it belongs to, and the device on that network. The mask says where the split comes, and it’s written after a slash.\n\n`/24` means the first 24 bits, which is the first three numbers, name the network. `ip addr` shows this machine as 192.168.1.42/24.',
              code: `ip addr` },
            { t: 'choice', q: 'This machine is 192.168.1.42/24. Which address is on the same network?', mono: true,
              opts: ['192.168.1.200', '192.168.2.42', '192.169.1.42', '10.168.1.42'], a: 0,
              why: 'With a /24 the first three numbers must match. Only the last one changes from device to device.' },
            { t: 'learn', h: 'Why the split matters',
              md: 'A machine uses the mask on every packet it sends. Same network: send it directly. Different network: hand it to the gateway.\n\nThe printer is on this network and answers at once. 192.168.2.30 belongs to a different private network that the router knows nothing about, so the packet goes out and is never heard of again.',
              code: `ping -c 1 192.168.1.20\nping -c 1 192.168.2.30` },
            { t: 'learn', h: 'Counting addresses',
              md: 'In a /24, the last number runs from 0 to 255. Two are spoken for: 0 names the network itself, and 255 is the broadcast address, which reaches every device at once. That leaves 254 for devices.\n\nA smaller number after the slash means a bigger network. A /16 fixes only the first two numbers and has room for over 65,000 devices. The mask is sometimes written the long way: 255.255.255.0 is the same as /24.' },
            { t: 'type', q: 'How many devices can have an address on a /24 network?', answers: ['254'],
              why: '256 possible values, less the network’s own address and the broadcast address.' },
            { t: 'choice', q: 'What is 192.168.1.255 on a /24 network?',
              opts: ['The broadcast address, which reaches every device', 'The router’s address', 'The address of the last device to join', 'An address that can’t exist'], a: 0,
              why: 'A packet sent to the broadcast address is delivered to everything on the network. That’s how a new device finds the DHCP service.' },
            { t: 'choice', q: 'Which of these is the biggest network?', mono: true,
              opts: ['10.0.0.0/16', '10.0.0.0/24', '10.0.0.0/28', '10.0.0.0/30'], a: 0,
              why: 'The smaller the number after the slash, the fewer bits are fixed, and the more are left over for devices.' },
            { t: 'code', q: 'One of these is on your network and the other isn’t: 192.168.2.30 and 192.168.1.30. Ping the one that is, twice.', starter: ``,
              hint: 'This machine is 192.168.1.42/24, so the first three numbers have to be 192.168.1. Then `ping -c 2` and the address.',
              sol: `ping -c 2 192.168.1.30` }
          ]
        },
        {
          id: 'nw3l3', title: 'Wi-Fi', blurb: 'Bands, channels and security',
          steps: [
            { t: 'learn', h: 'Radio, in three bands', fig: 'wifi-bands',
              md: 'Wi-Fi carries packets by radio. It uses three bands, and the trade-off is always the same. Lower frequencies travel further and get through walls. Higher ones carry more data but fade quickly.' },
            { t: 'choice', q: 'A smart plug sits in the garage, two walls away from the router. Which band will reach it best?',
              opts: ['2.4 GHz', '5 GHz', '6 GHz', 'All three reach equally well'], a: 0,
              why: 'The lowest band has the longest reach. It’s slower, but a smart plug sends almost nothing.' },
            { t: 'learn', h: 'Channels, and crowding',
              md: 'Each band is split into channels. When your neighbours’ routers use the same channel as yours, everyone has to take turns, and everything slows down.\n\nOn 2.4 GHz, only channels 1, 6 and 11 don’t overlap one another. Most routers choose a channel by themselves, and many can be told to look again.' },
            { t: 'choice', q: 'Why can Wi-Fi be slow in a block of flats, even right beside the router?',
              opts: ['Many nearby networks are sharing the same channels', 'The walls are too thin to reflect the signal', 'Flats are given slower public addresses', 'Routers slow down when other routers are near'], a: 0,
              why: 'Radio is a shared space. The 5 and 6 GHz bands have many more channels, which is the main reason they feel faster in busy places.' },
            { t: 'learn', h: 'Keeping it private',
              md: 'Radio goes through walls, so Wi-Fi has to be encrypted. WPA3 is the current standard. WPA2 is still acceptable with a long password. WEP is broken, and an open network protects nothing.\n\nThe generations have plain names now: Wi-Fi 5, Wi-Fi 6 and Wi-Fi 7, each faster than the one before. Wi-Fi 6E and Wi-Fi 7 can use the 6 GHz band.' },
            { t: 'choice', q: 'Which security setting should you choose on a new router?',
              opts: ['WPA3, or WPA2 where a device can’t manage WPA3', 'WEP, because every device supports it', 'Open, with the network name hidden', 'Whichever one gives the fastest speed'], a: 0,
              why: 'Hiding the name doesn’t hide the network from anyone who looks, and WEP can be broken in minutes.' },
            { t: 'learn', h: 'Is the adapter up?',
              md: 'On Linux the Wi-Fi adapter is usually called wlan0. `ip link` shows whether it’s UP or DOWN.\n\nAn administrator can switch it on with `sudo ip link set wlan0 up`. The word `sudo` runs one command as the administrator.',
              setup: `sim wifi off`, code: `ip link\nsudo ip link set wlan0 up\nip link` },
            { t: 'code', q: 'This machine’s Wi-Fi adapter has been switched off. Bring wlan0 back up, then ping the router at 192.168.1.1 once to prove it.', starter: ``, setup: `sim wifi off`, show: true,
              hint: '`sudo ip link set wlan0 up`, then `ping -c 1 192.168.1.1`.',
              sol: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1` }
          ]
        },
        {
          id: 'nw3l4', title: 'Building a home network', blurb: 'The boxes, the cables and where to put them',
          steps: [
            { t: 'learn', h: 'Four jobs, often in one box',
              md: 'A modem connects your home to your provider’s line, whether that’s fibre, cable or a phone line. A router joins your network to the internet and hands out addresses. A switch adds more wired sockets. An access point adds Wi-Fi.\n\nThe box your provider sends usually does all four, which is why the names get muddled.' },
            { t: 'choice', q: 'You’ve run out of Ethernet sockets on the router. What do you add?',
              opts: ['A switch', 'A modem', 'A second router', 'An access point'], a: 0,
              why: 'A switch simply passes packets between everything plugged into it. An unmanaged one needs no setting up at all.' },
            { t: 'learn', h: 'A cable beats Wi-Fi',
              md: 'A cable is faster and steadier than Wi-Fi, and nobody else shares it.\n\nEthernet cable comes in categories. Cat 5e carries 1 gigabit a second. Cat 6 carries 10 gigabits over shorter runs, and Cat 6a carries 10 gigabits over the full 100 metres. Anything that stays put, such as a desktop PC, a TV or a games console, is better on a cable.' },
            { t: 'choice', q: 'Which of these gains most from a cable in place of Wi-Fi?',
              opts: ['A desktop PC used for video calls', 'A phone used for messages', 'A tablet used for reading', 'A smart watch used for steps'], a: 0,
              why: 'It never moves, and a call needs a steady connection. Putting it on a cable also frees up Wi-Fi for the things that do move.' },
            { t: 'learn', h: 'Covering the whole home',
              md: 'One router in a corner rarely reaches every room. A mesh system uses several access points that share one network name, and your devices move between them as you walk about.\n\nMesh works best when its points are joined by cable, which is called wired backhaul. Put the main router out in the open and near the middle of the home, not in a cupboard by the front door.' },
            { t: 'choice', q: 'Where should a Wi-Fi router go for the best coverage?',
              opts: ['In the open, near the middle of the home', 'In a cupboard by the front door', 'On the floor behind the TV', 'On the kitchen worktop, next to the microwave'], a: 0,
              why: 'Radio spreads out in every direction, and walls, metal and water all soak it up. Microwave ovens use the 2.4 GHz band too.' },
            { t: 'order', norun: true, q: 'Put the kit in order, from the street to a desktop PC.',
              lines: ['The provider’s line', 'Modem', 'Router', 'Switch', 'Desktop PC'],
              why: 'The modem speaks to the line, the router joins the two networks, and the switch shares one router socket between several wired devices.' },
            { t: 'choice', q: 'A home office at the back of the house has weak Wi-Fi, and the router is at the front. What’s the most dependable fix?',
              opts: ['Run a cable to the office and put an access point there', 'Pay for a faster broadband package', 'Set the router to use 6 GHz only', 'Hide the network’s name from the neighbours'], a: 0,
              why: 'The problem is reach inside the house, so a faster line changes nothing. A cabled access point puts strong Wi-Fi where it’s needed.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'nw4', title: 'Finding faults',
      lessons: [
        {
          id: 'nw4l1', title: 'Following the route', blurb: 'Hop by hop with traceroute',
          steps: [
            { t: 'learn', h: 'Every router on the way',
              md: 'A packet to a far-off server passes through a chain of routers. `traceroute` lists them in order, with how long each took to answer. Each line is one hop, and the first is always your own router.',
              code: `traceroute loop.example` },
            { t: 'choice', q: 'What is the first hop in a traceroute from a home network?',
              opts: ['Your own router', 'The website’s server', 'Your provider’s DNS server', 'Your own machine'], a: 0,
              why: 'Everything leaving the home goes to the default gateway first.' },
            { t: 'learn', h: 'Finding the slow part',
              md: 'Times normally climb gently along the route. A sudden jump shows where the delay comes in.\n\nHere the jump is at hop 2, which is the provider’s network. Your home is fine, and so is the website.',
              code: `traceroute slow.example` },
            { t: 'learn', h: 'Finding where it stops',
              md: 'Stars mean that nothing answered. When a route gets most of the way and then stops, your network and your provider are both working. The trouble is at the far end, though some servers are simply set not to answer, so silence there isn’t proof on its own.',
              code: `traceroute down.example` },
            { t: 'learn', h: 'When it stops at your own router',
              md: 'This time the route dies straight after hop 1. Your router answers, and nothing beyond it does. The line between your home and your provider is down.\n\nThat’s the moment to look at the lights on the router, and then to ring the provider.',
              setup: `sim internet down`, code: `traceroute 1.1.1.1` },
            { t: 'choice', q: 'A traceroute shows your router at hop 1 and then only stars. Where is the fault likely to be?',
              opts: ['Between your router and your provider', 'Inside your own machine', 'At the website', 'In DNS'], a: 0,
              why: 'Hop 1 answered, so your machine and your home network work. The first silent hop marks where the trouble starts.' },
            { t: 'blank', q: 'List the routers on the way to a server', code: `___ news.example`, gaps: ['traceroute'],
              opts: ['traceroute', 'nslookup', 'hostname', 'curl -I'],
              why: '`traceroute` shows the route. On Windows the same tool is called tracert.' },
            { t: 'code', q: 'Trace the route to news.example.', starter: ``,
              hint: '`traceroute` and then the name.',
              sol: `traceroute news.example` }
          ]
        },
        {
          id: 'nw4l2', title: 'A method for faults', blurb: 'Work outwards, one link at a time',
          steps: [
            { t: 'learn', h: 'Guessing wastes time',
              md: 'People who fix networks for a living follow the same steps every time. First, identify the problem: what exactly isn’t working, for whom, and since when? Form a theory of the cause, and test it. Plan the fix and carry it out. Check that everything works again. Last, write down what you found.\n\nThe writing down is the step people skip, and the one that saves the most time when it happens again.' },
            { t: 'order', norun: true, q: 'Put the fault-finding steps in order.',
              lines: ['Identify the problem', 'Form a theory of the cause', 'Test the theory', 'Plan the fix and carry it out', 'Check that everything works', 'Write down what you found'],
              why: 'Testing the theory before changing anything is what stops one fault turning into two.' },
            { t: 'learn', h: 'Start close, and work outwards',
              md: 'For “the internet’s down”, test one link at a time, nearest first. Is my adapter up? Can I reach my router? Can I reach the internet by number? Do names work? Does the site answer?\n\nThe first test that fails is where the fault is. Here the router answers and so does 1.1.1.1, but the name fails.',
              setup: NW_DNS, code: `ping -c 1 192.168.1.1\nping -c 1 1.1.1.1\nping -c 1 loop.example` },
            { t: 'choice', q: 'Pinging 192.168.1.1 works, and pinging 1.1.1.1 fails. Where’s the fault?',
              opts: ['Between the router and the internet', 'In DNS', 'In this machine’s Wi-Fi adapter', 'At the website you wanted'], a: 0,
              why: 'The router answered, so everything up to it works. No name was involved, so it can’t be DNS.' },
            { t: 'choice', q: 'Pinging 1.1.1.1 works. Pinging loop.example says the name can’t be resolved. Where’s the fault?',
              opts: ['In DNS', 'In the Wi-Fi', 'In the router’s line to the provider', 'In the default gateway setting'], a: 0,
              why: 'Packets reach the internet and come back, so the connection is sound. Only the lookup is failing.' },
            { t: 'learn', h: 'Fixing a DNS fault',
              md: 'When the DNS server is the problem, point the machine at a different one. The setting lives in `/etc/resolv.conf`, which only the administrator may change.\n\n`sudo tee` writes what it’s handed into a file, as the administrator.',
              setup: NW_DNS, code: `echo "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf\nping -c 1 loop.example` },
            { t: 'code', q: 'Names have stopped resolving on this machine. Point it at the DNS server 9.9.9.9, then look up shop.example to check that it worked.', starter: ``, setup: NW_DNS,
              verify: 'dig +short shop.example', goalNote: 'Afterwards, looking up shop.example should give',
              hint: '`echo "nameserver 9.9.9.9" | sudo tee /etc/resolv.conf`, then `nslookup shop.example`.',
              sol: `echo "nameserver 9.9.9.9" | sudo tee /etc/resolv.conf\nnslookup shop.example` }
          ]
        },
        {
          id: 'nw4l3', title: 'Build: the internet is down', blurb: 'Three stages, two faults, one method', build: true,
          steps: [
            { t: 'learn', h: 'Nothing loads',
              md: 'A laptop can’t open any website. There are two separate faults, and the second only shows once the first is fixed, which happens in real life more often than you’d hope.\n\nWork from the nearest link outwards. It’s built in three stages, and your commands carry over from each stage to the next.',
              setup: NW_TWO, code: `curl -I https://loop.example\nip link` },
            { t: 'code', q: 'Stage 1. Start with the nearest link. The adapter wlan0 is DOWN. Bring it up, then ping the router at 192.168.1.1 once.', starter: ``, setup: NW_TWO, show: true,
              hint: '`sudo ip link set wlan0 up`, then `ping -c 1 192.168.1.1`.',
              sol: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1` },
            { t: 'code', carry: true, show: true, q: 'Stage 2. The router answers. Test the next two links: ping 1.1.1.1 once, then ping loop.example once. One of them fails, and that tells you what’s still broken.', setup: NW_TWO,
              starter: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1\n`,
              hint: '`ping -c 1 1.1.1.1`, then `ping -c 1 loop.example`.',
              sol: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1\nping -c 1 1.1.1.1\nping -c 1 loop.example` },
            { t: 'code', carry: true, q: 'Stage 3. Numbers work and names don’t, so it’s DNS. Point the machine at the DNS server 1.1.1.1, then ask loop.example for its headers to prove the site loads.', setup: NW_TWO,
              verify: 'curl -I https://loop.example | head -n 1', goalNote: 'Afterwards, the site’s first header line should be',
              starter: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1\nping -c 1 1.1.1.1\nping -c 1 loop.example\n`,
              must: [[/\bcurl\b/, 'Finish by checking the site with `curl -I https://loop.example`.']],
              hint: '`echo "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf`, then `curl -I https://loop.example`.',
              sol: `sudo ip link set wlan0 up\nping -c 1 192.168.1.1\nping -c 1 1.1.1.1\nping -c 1 loop.example\necho "nameserver 1.1.1.1" | sudo tee /etc/resolv.conf\ncurl -I https://loop.example`,
              why: 'That completes Level 1. Two faults found and fixed by testing one link at a time. The last step of the method is to write down what you found: the adapter was off, and the home DNS server had stopped answering.' }
          ]
        }
      ]
    }
  ]
};
