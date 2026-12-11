/* Networking, Level 2 (units 5 to 8): subnets, NAT and IPv6; TCP, DNS records and HTTPS; firewalls, VPNs and separate networks; measuring and monitoring.
   The practice network gained DNS record types, ipcalc, nc -zv, curl -w, IPv6 addresses and a line that drops packets for this level. */
var N2_HOSTS = `printf 'router.home\\nnas.home\\nloop.example\\ndown.example\\n' > hosts.txt`;
var N2_M1 = `while read h; do\n  if ping -c 1 $h > /dev/null; then\n    echo "$h up"\n  else\n    echo "$h DOWN"\n  fi\ndone < hosts.txt`;
var N2_M2 = `while read h; do\n  if ping -c 1 $h > /dev/null; then\n    echo "$h up"\n  else\n    echo "$h DOWN"\n  fi\ndone < hosts.txt > status.txt\ngrep -c DOWN status.txt`;
var N2_M3 = N2_M2 + `\nfor s in loop.example shop.example down.example; do\n  echo "$s $(curl -s -o /dev/null -w '%{http_code}' https://$s)" >> status.txt\ndone\ncat status.txt`;
COURSE_NET.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'nw5', title: 'Addresses in depth',
    lessons: [
      {
        id: 'nw5l1', title: 'Subnetting', blurb: 'Cutting a network into smaller ones',
        steps: [
          { t: 'learn', h: 'Each extra bit halves the network',
            md: 'Level 1 met `/24`: the first 24 bits name the network, and the last 8 are left for devices, which gives 256 addresses.\n\nMove the split one bit to the right and the network is cut in half. A `/25` has 128 addresses, a `/26` has 64, and a `/27` has 32. In each, the first address names the network and the last is the broadcast, so two are never given to devices.' },
          { t: 'type', q: 'A /26 has 64 addresses. How many can be given to devices?', answers: ['62', 'sixty-two', 'sixty two'],
            why: 'Take off the network address and the broadcast address: 64 minus 2.' },
          { t: 'learn', h: 'Let ipcalc do the sums',
            md: '`ipcalc` takes any address with its prefix, and shows the network that address belongs to: where it starts, the first and last addresses a device can have, and the broadcast.\n\nA `/26` cuts 192.168.1.0 into four blocks, starting at 0, 64, 128 and 192. The address ending 130 falls in the third.',
            code: `ipcalc 192.168.1.130/26` },
          { t: 'choice', q: 'Two machines are set to 192.168.1.100/26 and 192.168.1.140/26. Can they talk directly, without a router?',
            opts: ['No: they’re in different blocks, 64 and 128', 'Yes: both start 192.168.1', 'Yes: any two private addresses can', 'Only if they share a Wi-Fi channel'], a: 0,
            why: 'With a /26, 100 belongs to the block that starts at 64 and 140 to the one that starts at 128. Each machine will send the other’s packets to the gateway.' },
          { t: 'learn', h: 'Why cut a network up',
            md: 'Smaller networks are easier to keep apart. An office might give staff, guests and printers a subnet each, and let the router decide what may pass between them.\n\nBig prefixes get used too. A `/30` has just four addresses, two of them usable, which is all a link between two routers needs.' },
          { t: 'choice', q: 'A link joins two routers and nothing else. Which prefix wastes the fewest addresses?',
            opts: ['/30', '/24', '/16', '/8'], a: 0,
            why: 'A /30 has two usable addresses, one for each end. A /24 would tie up 254 for a link that needs two.' },
          { t: 'type', q: 'How many addresses are there in a /25, counting the network and broadcast addresses?', answers: ['128'],
            why: 'A /24 has 256, and one more bit of network halves it.' },
          { t: 'code', q: 'A server has the address 172.16.40.200/22. Show the details of the network it belongs to.', starter: ``,
            hint: '`ipcalc 172.16.40.200/22`.',
            sol: `ipcalc 172.16.40.200/22` },
          { t: 'choice', q: 'ipcalc showed that network running from 172.16.40.0 to 172.16.43.255. Is 172.16.42.9 inside it?',
            opts: ['Yes: 42 lies between 40 and 43', 'No: the third number is different', 'No: only addresses starting 172.16.40 are', 'It can’t be told without the gateway'], a: 0,
            why: 'A /22 spans four values of the third number. That’s the trap in subnetting: with prefixes that aren’t 8, 16 or 24, the boundary falls inside a number.' }
        ]
      },
      {
        id: 'nw5l2', title: 'NAT and port forwarding', blurb: 'Why the outside world can’t ring your laptop',
        steps: [
          { t: 'learn', h: 'Two addresses for one machine',
            md: 'Level 1 showed the router sharing one public address between everything at home. That’s network address translation, NAT. This machine knows only its private address. The website it visits sees only the public one.',
            code: `hostname -I\ncurl ifconfig.me` },
          { t: 'learn', h: 'Out is easy, in is not',
            md: 'When a device at home starts a conversation, the router notes it down, so the reply finds its way back. A packet that arrives from outside with no such note has nowhere to go, and the router drops it.\n\nThat’s why a game server or a camera at home can’t be reached from the internet by default. It’s also a useful layer of protection.' },
          { t: 'choice', q: 'A stranger on the internet sends a packet to your home’s public address, port 8080. Nobody at home asked for it. What does a normal router do?',
            opts: ['Drops it, because no device is waiting for it', 'Sends it to every device at home', 'Sends it to the newest device', 'Replies with a list of the devices'], a: 0,
            why: 'With no note of who it’s for, the router has nowhere to send it. Unwanted traffic from outside stops at the router.' },
          { t: 'learn', h: 'Port forwarding',
            md: 'A port forward is a standing instruction on the router: anything arriving on this port goes to that device. It’s how a home server is opened to the world on purpose.\n\nEvery forward is a door left open to the whole internet, so open as few as possible, and only to devices that are kept up to date.' },
          { t: 'choice', q: 'You want a web server on 192.168.1.30 to be reachable from outside. What do you set up on the router?',
            opts: ['Forward port 443 to 192.168.1.30', 'Forward every port to 192.168.1.30', 'Give 192.168.1.30 the router’s own address', 'Turn off the Wi-Fi password'], a: 0,
            why: 'One port, to one device. Forwarding everything, sometimes labelled DMZ, exposes that machine completely.' },
          { t: 'learn', h: 'When the provider uses NAT too',
            md: 'Some providers have run short of public addresses, and put many customers behind one. This is carrier-grade NAT. Your router’s outside address is then private too, often in the range that starts at 100.64, and port forwarding can’t work, because you don’t control the provider’s router.\n\nUPnP is the opposite problem. It lets any program at home ask the router to open a port. It’s convenient for games, and worth switching off if nothing needs it.' },
          { t: 'choice', q: 'Your router’s status page shows its internet address as 100.72.14.9. Port forwarding does nothing. Why?',
            opts: ['The provider shares one public address between customers', 'The router’s firewall is switched off', 'The address is an IPv6 one, not IPv4', 'Port forwarding only works over Wi-Fi'], a: 0,
            why: 'An address from 100.64 to 100.127 means carrier-grade NAT. The fix is to ask the provider for a public address, or to use IPv6.' },
          { t: 'code', q: 'Show this machine’s private address, then the public address the rest of the internet sees.', starter: ``,
            hint: '`hostname -I`, then `curl ifconfig.me`.',
            sol: `hostname -I\ncurl ifconfig.me` }
        ]
      },
      {
        id: 'nw5l3', title: 'IPv6 in practice', blurb: 'Reading the long addresses',
        steps: [
          { t: 'learn', h: 'Eight groups, and two short cuts',
            md: 'An IPv6 address is eight groups of four hexadecimal digits, with colons between them. Two rules make them bearable. Zeros at the front of a group can be dropped. And one run of all-zero groups can be squeezed to `::`.\n\nSo `2001:0db8:0000:0000:0000:0000:0000:0042` is written `2001:db8::42`.' },
          { t: 'type', q: 'Write `2001:0db8:0000:0000:0000:0000:0000:0007` the short way.', answers: ['2001:db8::7'],
            why: 'Drop the zeros at the front of each group, and squeeze the run of empty groups to a double colon.' },
          { t: 'learn', h: 'A machine has several',
            md: '`ip -6 addr` shows this machine’s IPv6 addresses. The one marked `global` works across the internet. The one that starts `fe80` is a link-local address, which every adapter makes for itself and which only works on the local network. `::1` is IPv6’s localhost.',
            code: `ip -6 addr` },
          { t: 'choice', q: 'An address starts with `fe80`. Where can it be reached from?',
            opts: ['Only from the same local network', 'From anywhere on the internet', 'Only from the machine itself', 'Only from the provider’s network'], a: 0,
            why: 'Link-local addresses never cross a router. They let neighbours talk before any other address has been handed out.' },
          { t: 'learn', h: 'No more sharing',
            md: 'There are enough IPv6 addresses for every device to have a public one, so NAT isn’t needed. That doesn’t mean every device is exposed: the router’s firewall still refuses traffic that nobody asked for.\n\nMost networks run both schemes side by side, which is called dual stack. A name can have an address of each kind. The IPv6 one is stored in an AAAA record.',
            code: `dig loop.example AAAA +short\ndig loop.example A +short` },
          { t: 'choice', q: 'With IPv6 and no NAT, what stops strangers reaching the devices at home?',
            opts: ['The router’s firewall', 'Nothing does', 'The length of the addresses', 'The Wi-Fi password'], a: 0,
            why: 'NAT was never meant as protection. A firewall that refuses unrequested traffic does that job properly, for both kinds of address.' },
          { t: 'code', q: 'Show this machine’s IPv6 addresses.', starter: ``,
            hint: '`ip -6 addr`.',
            sol: `ip -6 addr` },
          { t: 'code', q: 'Look up the IPv6 address of loop.example, and print the address alone.', starter: ``,
            hint: '`dig loop.example AAAA +short`.',
            sol: `dig loop.example AAAA +short` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'nw6', title: 'How data really travels',
    lessons: [
      {
        id: 'nw6l1', title: 'TCP up close', blurb: 'Handshakes, and what a closed port looks like',
        steps: [
          { t: 'learn', h: 'Three steps to say hello',
            md: 'Before any data moves, TCP sets up a connection in three steps. The caller sends a packet marked SYN. The server answers SYN-ACK. The caller replies ACK. Only then does the web request, or the email, begin.\n\nEvery packet after that is numbered and acknowledged, which is how TCP notices a missing one and sends it again.' },
          { t: 'order', norun: true, q: 'Put the TCP handshake in order.',
            lines: ['Caller sends SYN', 'Server answers SYN-ACK', 'Caller replies ACK', 'Data starts to flow'],
            why: 'Both sides have now heard from each other and agreed their starting numbers. It costs one round trip before anything useful is sent.' },
          { t: 'learn', h: 'Knocking on a port',
            md: '`nc -zv` tries the handshake on one port and reports what happened, without sending anything else. It’s the quickest way to ask “is that service reachable from here?”.',
            code: `nc -zv loop.example 443\nnc -zv loop.example 22` },
          { t: 'learn', h: 'Refused, or silence',
            md: 'There are two ways to fail, and they mean different things. “Connection refused” is an answer: the machine is there, and nothing is listening on that port. A timeout is no answer at all: the machine is off, or a firewall is throwing the packets away.',
            code: `nc -zv loop.example 22\nnc -zv down.example 443` },
          { t: 'choice', q: 'A port test comes back “Connection refused” straight away. What does that tell you?',
            opts: ['The machine is up, and no program is listening on that port', 'The machine is switched off', 'A firewall is silently dropping the packets', 'The name couldn’t be found'], a: 0,
            why: 'Something had to send the refusal. A machine that’s off, or a firewall set to drop, would say nothing until the test gave up.' },
          { t: 'learn', h: 'UDP has no handshake',
            md: 'UDP sends without asking first, so there’s no connection to see. `ss -uln` lists the UDP ports this machine is listening on, next to the TCP ones from `ss -tln`.\n\nThe newest version of the web’s protocol, HTTP/3, runs over UDP and does its own checking, to save the handshake’s round trip.',
            code: `ss -tln\nss -uln` },
          { t: 'choice', q: 'Why is there no “connection refused” for most UDP services?',
            opts: ['UDP has no handshake, so there’s nothing to refuse', 'UDP ports are never closed', 'UDP is always encrypted', 'UDP only works on a local network'], a: 0,
            why: 'A UDP packet is simply sent. If nothing is listening, the sender often hears nothing back, which makes UDP faults harder to see.' },
          { t: 'code', q: 'Test whether the storage box nas.home accepts connections on port 22.', starter: ``,
            hint: '`nc -zv nas.home 22`.',
            sol: `nc -zv nas.home 22` }
        ]
      },
      {
        id: 'nw6l2', title: 'DNS records', blurb: 'More than names and addresses',
        steps: [
          { t: 'learn', h: 'A name holds several kinds of record',
            md: 'Level 1 used DNS to turn a name into an address. That’s one kind of record, an A record. A name can hold others: AAAA for an IPv6 address, MX for the servers that take its email, TXT for notes that other systems read, and NS for the servers that hold its records.\n\nPut the kind after the name to ask for it.',
            code: `dig shop.example MX +short\ndig shop.example NS +short` },
          { t: 'choice', q: 'Email for someone@shop.example is on its way. Which record tells the sending server where to deliver it?',
            opts: ['MX', 'A', 'TXT', 'CNAME'], a: 0,
            why: 'MX stands for mail exchanger. The number in front of each is a priority, and the lowest is tried first.' },
          { t: 'learn', h: 'Aliases',
            md: 'A CNAME record says “this name is another name for that one”. The resolver then looks up the second name. It’s how `www` is usually pointed at the main site, and how sites are handed to a hosting company without copying addresses about.',
            code: `dig www.shop.example` },
          { t: 'learn', h: 'How long an answer is kept',
            md: 'The number in each answer, 186 here, is its time to live: how many more seconds the resolver may keep its copy before asking again. Keeping answers is what makes DNS fast.\n\nIt’s also why a change to a record seems to take a while to “spread”. Nothing is spreading. Old answers are simply being kept until their time runs out.',
            code: `dig loop.example` },
          { t: 'choice', q: 'A site moves to a new address, and its A record had a time to live of 86400 seconds. How long might some visitors still be sent to the old address?',
            opts: ['Up to a day', 'Up to five minutes', 'Until they restart their router', 'For ever'], a: 0,
            why: '86400 seconds is 24 hours. People who plan a move lower the time to live a few days ahead, so that the change is picked up quickly.' },
          { t: 'learn', h: 'TXT records prove things',
            md: 'TXT records hold text for other machines to read. The commonest is SPF, which lists the servers allowed to send email for a name. Receiving servers check it, and treat mail from anywhere else as suspect.',
            code: `dig shop.example TXT +short` },
          { t: 'code', q: 'Find the servers that take email for shop.example. Print just the records.', starter: ``,
            hint: '`dig shop.example MX +short`.',
            sol: `dig shop.example MX +short` },
          { t: 'code', q: 'www.shop.example is an alias. Print the name it points to, and nothing else.', starter: ``,
            hint: 'Ask for the CNAME record: `dig www.shop.example CNAME +short`.',
            sol: `dig www.shop.example CNAME +short` }
        ]
      },
      {
        id: 'nw6l3', title: 'HTTPS up close', blurb: 'What the padlock does, and doesn’t, promise',
        steps: [
          { t: 'learn', h: 'Two promises',
            md: 'HTTPS wraps a web conversation in TLS, which makes two promises. Nobody on the path can read or change what’s sent. And the server has proved that it really holds the name in the address bar.\n\nThe proof is a certificate: a statement signed by a certificate authority that your device already trusts. Certificates run out after some months, and a well-run site renews them automatically.' },
          { t: 'choice', q: 'What does the padlock in a browser tell you?',
            opts: ['The connection is private, and the server holds that name', 'The site is honest and safe to buy from', 'The site has no viruses', 'The site is run by a registered company'], a: 0,
            why: 'A scam site can have a perfectly good certificate for its own name. The padlock says who you’re talking to, not whether to trust them.' },
          { t: 'learn', h: 'What an onlooker still sees',
            md: 'Someone on the same network can’t read an HTTPS page, but they can see which server you connected to, when, and roughly how much was sent. The lookup that came first is often visible too, since ordinary DNS isn’t encrypted.' },
          { t: 'choice', q: 'On café Wi-Fi you open your bank’s site over HTTPS. What can the café’s owner see?',
            opts: ['That you connected to the bank, but not what you did there', 'Your password and balance', 'Nothing at all, not even that you’re online', 'Every page, but not your password'], a: 0,
            why: 'The contents are sealed. The address on the envelope has to stay readable, or the packets couldn’t be delivered.' },
          { t: 'learn', h: 'Just the status code',
            md: 'For checking sites in bulk, the whole page is noise. This form of `curl` throws the page away and prints only the status code. `-s` hides the progress display, `-o /dev/null` discards the body, and `-w` says what to write at the end.',
            code: `curl -s -o /dev/null -w '%{http_code}\\n' https://loop.example\ncurl -s -o /dev/null -w '%{http_code}\\n' https://loop.example/missing` },
          { t: 'learn', h: 'Following the redirect',
            md: 'shop.example answers plain HTTP with a 301, sending visitors to the HTTPS address. Add `-L` and curl follows it, and reports the final answer.',
            code: `curl -s -o /dev/null -w '%{http_code}\\n' http://shop.example\ncurl -sL -o /dev/null -w '%{http_code}\\n' http://shop.example` },
          { t: 'blank', q: 'Print only the status code of a page', code: `curl -s -o /dev/null -___ '%{http_code}\\n' https://news.example`, gaps: ['w'],
            opts: ['w', 'I', 'L', 'v'],
            why: '`-w` is short for write-out. `-I` would print every header, and `-L` follows redirects.' },
          { t: 'code', q: 'Print the status code that http://shop.example gives when redirects are followed, and nothing else.', starter: ``,
            must: [[/-\w*L|--location/, 'Add `L` to the options, so that curl follows the redirect.']],
            hint: '`curl -sL -o /dev/null -w \'%{http_code}\\n\' http://shop.example`.',
            sol: `curl -sL -o /dev/null -w '%{http_code}\\n' http://shop.example` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'nw7', title: 'Securing a network',
    lessons: [
      {
        id: 'nw7l1', title: 'Firewalls', blurb: 'Deciding which packets get through',
        steps: [
          { t: 'learn', h: 'A list of rules',
            md: 'A firewall looks at each packet and decides: let it through, or not. The usual stance is to refuse everything coming in, then allow the few things that are wanted. Traffic going out is normally allowed, and so are the replies to it.\n\nUbuntu’s firewall is called ufw. It’s installed, and switched off.',
            code: `sudo ufw status` },
          { t: 'learn', h: 'Allow first, then switch on',
            md: 'Rules name a port. Add the ones you need, then enable the firewall. The order matters on a server you reach by ssh: switch it on before allowing port 22, and you’ve locked yourself out.',
            code: `sudo ufw allow 22\nsudo ufw allow 443\nsudo ufw enable\nsudo ufw status` },
          { t: 'choice', q: 'You’re logged in to a distant server over ssh, and about to enable its firewall. What must be done first?',
            opts: ['Allow port 22', 'Allow port 80', 'Reboot the server', 'Disable ssh'], a: 0,
            why: 'With no rule for 22, the firewall cuts the connection you’re typing on, and there’s no way back in without someone at the machine.' },
          { t: 'learn', h: 'Open ports, and allowed ports',
            md: 'These are different lists. `ss -tln` shows what programs are listening. `ufw status` shows what’s allowed in. A service is reachable from outside only when it appears in both.\n\nThe safest port is one where nothing is listening at all, so remove services you don’t need as well as blocking them.',
            code: `ss -tln\nsudo ufw status` },
          { t: 'choice', q: 'A web server is listening on port 80, and the firewall is on with no rule for 80. Can a visitor load the site?',
            opts: ['No: the firewall refuses the packets before the server sees them', 'Yes: a listening port is always reachable', 'Yes, but only over HTTPS', 'Only from another country'], a: 0,
            why: 'The firewall comes first. The server never learns that anyone called.' },
          { t: 'learn', h: 'Blocking one caller',
            md: 'A rule can also name where a packet came from. `ufw deny from` and an address refuses everything from that one machine.\n\nRules are read from the top, and the first that matches wins. A deny added after `allow 22` doesn’t stop that machine reaching port 22: `sudo ufw insert 1 deny from` and the address puts it first.',
            code: `sudo ufw deny from 203.0.113.50\nsudo ufw status` },
          { t: 'blank', q: 'Let web traffic in over HTTPS', code: `sudo ufw ___ 443\nsudo ufw status`, gaps: ['allow'], setup: `sim firewall on`,
            opts: ['allow', 'open', 'deny', 'enable'],
            why: '`allow` adds a rule that lets the port through. `enable` switches the whole firewall on.' },
          { t: 'code', q: 'This machine is going to be a web server that’s managed over ssh. Allow ports 22 and 443, then switch the firewall on.', starter: ``,
            hint: '`sudo ufw allow 22`, `sudo ufw allow 443`, then `sudo ufw enable`.',
            sol: `sudo ufw allow 22\nsudo ufw allow 443\nsudo ufw enable` }
        ]
      },
      {
        id: 'nw7l2', title: 'VPNs', blurb: 'A private tunnel through a public network',
        steps: [
          { t: 'learn', h: 'A tunnel',
            md: 'A VPN, a virtual private network, wraps your packets in encryption and sends them to a VPN server, which unwraps them and sends them on. Anyone between you and that server sees only scrambled traffic going to one address.\n\nTwo kinds are common. A remote-access VPN connects one device to a network, such as a laptop to the office. A site-to-site VPN joins two whole networks, such as two branches.' },
          { t: 'choice', q: 'An employee at home needs to reach files that are only available inside the office network. Which kind of VPN fits?',
            opts: ['Remote access', 'Site to site', 'Neither: a VPN can’t do this', 'Both at once'], a: 0,
            why: 'One device joining a network is remote access. Site to site would join the employee’s whole home to the office, which nobody wants.' },
          { t: 'learn', h: 'What it changes',
            md: 'With a VPN on, the network you’re sitting on, such as a hotel’s Wi-Fi, can’t see where you’re going. The sites you visit see the VPN server’s address in place of yours.\n\nThe trust hasn’t gone away. It has moved to whoever runs the VPN server, who can now see what your provider used to see.' },
          { t: 'choice', q: 'What does a commercial VPN service do for your privacy?',
            opts: ['Moves trust from your network provider to the VPN company', 'Makes you anonymous to every site', 'Stops sites recognising your account', 'Removes viruses from downloads'], a: 0,
            why: 'Sites still know you when you log in, and cookies still work. The VPN changes who can watch the traffic on the way, and that’s all.' },
          { t: 'learn', h: 'What it’s good for',
            md: 'Reaching a private network from outside, as with work files or a home server. Protecting your traffic on a network you don’t trust. Appearing to be in another place.\n\nFor reaching your own home, a VPN on the router is safer than port forwards. One well-guarded door replaces several open ones. WireGuard is the modern, fast choice, and OpenVPN the long-established one.' },
          { t: 'choice', q: 'You want to view a camera at home while you’re away. Which is the safer design?',
            opts: ['A VPN into the home network', 'A port forward straight to the camera', 'Turning off the router’s firewall', 'Giving the camera a public address'], a: 0,
            why: 'Cameras are rarely kept up to date, and a port forward shows one to the whole internet. Behind a VPN, only you can reach it.' },
          { t: 'choice', q: 'With a VPN running, a site you visit records an address. Whose is it?',
            opts: ['The VPN server’s', 'Your home’s public address', 'Your laptop’s private address', 'Your DNS server’s'], a: 0,
            why: 'The VPN server sends the packets on in its own name. To see which address the world sees at any moment, use `curl ifconfig.me`.' },
          { t: 'code', q: 'Before turning a VPN on, people note the address the world sees, to compare afterwards. Print this machine’s public address.', starter: ``,
            hint: '`curl ifconfig.me`.',
            sol: `curl ifconfig.me` }
        ]
      },
      {
        id: 'nw7l3', title: 'Keeping networks apart', blurb: 'Guests, gadgets and VLANs',
        steps: [
          { t: 'learn', h: 'One flat network',
            md: 'On an ordinary home network every device can talk to every other. That’s handy for printing, and a weakness too: one infected gadget can reach the laptop with the banking on it.\n\n`ip neigh` shows who this machine can see.',
            code: `ip neigh` },
          { t: 'learn', h: 'A network for guests',
            md: 'Most routers can run a guest network: a second Wi-Fi name whose devices get the internet and nothing else. Visitors can’t see your storage or your printer, and you can change its password without touching your own devices.\n\nIt’s also a good home for smart gadgets, which need the internet and rarely need each other.' },
          { t: 'choice', q: 'Where should a cheap smart plug that’s never updated be connected?',
            opts: ['The guest network', 'The main network, beside the laptops', 'Straight to the modem', 'It makes no difference'], a: 0,
            why: 'If it’s ever taken over, it can reach the internet and nothing of yours.' },
          { t: 'learn', h: 'VLANs',
            md: 'Offices do the same thing on a larger scale with VLANs: virtual networks that share the same switches and cables but behave as separate networks. Each VLAN gets a subnet of its own, and a router and firewall decide what may cross between them.\n\nA switch that can do this is called a managed switch.' },
          { t: 'choice', q: 'Staff and guests share one building’s switches. What keeps a guest’s laptop from reaching the staff file server?',
            opts: ['Separate VLANs, with a firewall between them', 'Different coloured cables for each group', 'A longer Wi-Fi password for guests', 'A faster switch in the staff room'], a: 0,
            why: 'Each VLAN is its own network. Traffic between them has to pass a router, where the rules live.' },
          { t: 'learn', h: 'A plan on paper',
            md: 'Separate networks need separate address ranges. A tidy plan gives each a `/24` that’s easy to recognise: 192.168.10.0 for the main network, 192.168.20.0 for guests, 192.168.30.0 for gadgets. Anyone reading an address can then tell which network a device is on.',
            code: `ipcalc 192.168.20.0/24` },
          { t: 'choice', q: 'With that plan, a device shows the address 192.168.30.17. Which network is it on?',
            opts: ['Gadgets', 'Main', 'Guests', 'None of them'], a: 0,
            why: 'The third number gives it away, which is the reason for choosing ranges people can read at a glance.' },
          { t: 'code', q: 'A guest network needs room for at most 30 devices. A /27 would do. Show the details of the network 192.168.20.0/27.', starter: ``,
            hint: '`ipcalc 192.168.20.0/27`.',
            sol: `ipcalc 192.168.20.0/27` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'nw8', title: 'Measuring and monitoring',
    lessons: [
      {
        id: 'nw8l1', title: 'Speed, delay and loss', blurb: 'Four numbers that describe a connection',
        steps: [
          { t: 'learn', h: 'Bandwidth is only one of them',
            md: 'Bandwidth is how much data a line carries each second, in megabits. It decides how long a download takes. Latency is the delay for one round trip, in milliseconds, and it’s what you feel in a game or a call. Jitter is how much that delay varies. Loss is the share of packets that never arrive.\n\nA line can be fast and still be poor for calls, if its delay is long or uneven.' },
          { t: 'learn', h: 'Bits and bytes',
            md: 'Providers sell megabits per second, Mbps. File sizes are in megabytes. There are 8 bits in a byte, so divide the speed by 8 to see how fast a file will really arrive.' },
          { t: 'type', q: 'A line is sold as 80 Mbps. About how many megabytes can it download each second?', answers: ['10', '10 MB', '10MB', 'ten'],
            why: '80 divided by 8. A 1,000 megabyte file would take about 100 seconds.' },
          { t: 'learn', h: 'Reading it from ping',
            md: 'Ping measures three of the four. The statistics at the end show the loss, then the lowest, average and highest delay, and last mdev: how much the delay varies, which is the jitter.\n\nThis line is in trouble.',
            code: `ping -c 8 flaky.example` },
          { t: 'choice', q: 'A video call keeps freezing, yet a speed test shows 200 Mbps. Which numbers are worth checking next?',
            opts: ['Loss and jitter', 'The download speed again', 'The size of the hard drive', 'The number of Wi-Fi networks nearby'], a: 0,
            why: 'A call needs a small, steady stream. Lost and late packets break it up, however much bandwidth there is.' },
          { t: 'learn', h: 'Compare with a good line',
            md: 'Always measure against something known. The same test to a healthy server shows no loss, and delays that barely move.',
            code: `ping -c 8 loop.example | tail -2` },
          { t: 'choice', q: 'Pings to your own router show 0% loss and 2 ms. Pings to every website show 30% loss. Where’s the fault likely to be?',
            opts: ['Beyond the router, on the provider’s side', 'In the Wi-Fi at home', 'In this machine’s adapter', 'In the websites, all at once'], a: 0,
            why: 'The first hop is clean, so home is fine. Every site failing at once points at the one thing they share: the line out.' },
          { t: 'code', q: 'Send 8 pings to flaky.example, and show only the two lines of statistics at the end.', starter: ``,
            hint: '`ping -c 8 flaky.example | tail -2`.',
            sol: `ping -c 8 flaky.example | tail -2` }
        ]
      },
      {
        id: 'nw8l2', title: 'Checks that run themselves', blurb: 'A few lines that test a whole network',
        steps: [
          { t: 'learn', h: 'Commands report success',
            md: 'Every command leaves an exit code behind: 0 if it worked, and something else if it didn’t. `ping` fails when nothing answers. `&&` runs the next command only after a success, and `||` only after a failure.\n\nSending ping’s chatter to `/dev/null` throws it away, and leaves just the verdict.',
            code: `ping -c 1 loop.example > /dev/null && echo "loop.example up"\nping -c 1 down.example > /dev/null || echo "down.example DOWN"` },
          { t: 'learn', h: 'if, for a proper answer',
            md: '`if` runs a command and chooses between two blocks by whether it worked. `then` starts the first, `else` the second, and `fi` closes it.',
            code: `if ping -c 1 nas.home > /dev/null; then\n  echo "nas.home up"\nelse\n  echo "nas.home DOWN"\nfi` },
          { t: 'choice', q: 'In `if ping -c 1 printer.home > /dev/null; then`, what is `if` looking at?',
            opts: ['Whether ping succeeded', 'The text that ping printed', 'How long ping took', 'Whether the file /dev/null exists'], a: 0,
            why: '`if` only looks at the exit code. What ping printed has gone to `/dev/null`, which is the shell’s bin.' },
          { t: 'learn', h: 'A loop over many machines',
            md: 'A `for` loop runs the same lines once for each item in a list. Each time round, the variable `$h` holds the next name. `do` opens the block, and `done` closes it.',
            code: `for h in router.home printer.home down.example; do\n  if ping -c 1 $h > /dev/null; then\n    echo "$h up"\n  else\n    echo "$h DOWN"\n  fi\ndone` },
          { t: 'order', q: 'Put these lines in order, to test two machines and report on each.',
            lines: ['for h in nas.home tv.home; do', '  ping -c 1 $h > /dev/null && echo "$h up"', 'done'],
            why: '`for … do` opens the loop, the work goes in the middle, and `done` closes it.' },
          { t: 'learn', h: 'A command inside a command',
            md: '`$( )` runs a command and drops what it printed into the line. With the curl from earlier, it puts a site’s status code straight into a sentence.',
            code: `echo "loop.example answered $(curl -s -o /dev/null -w '%{http_code}' https://loop.example)"` },
          { t: 'code', q: 'Test router.home, nas.home and printer.home with one ping each. For each, print its name and `up`, or its name and `DOWN`. Use a loop.', starter: ``,
            alt: `sim host printer.home down`,
            must: [[/\bfor\b|\bwhile\b/, 'Use a loop, so that adding a fourth machine means adding one word.']],
            hint: 'Start with `for h in router.home nas.home printer.home; do`. Inside, an `if ping -c 1 $h > /dev/null; then` with `echo "$h up"`, an `else` with `echo "$h DOWN"`, and `fi`. Close the loop with `done`.',
            sol: `for h in router.home nas.home printer.home; do\n  if ping -c 1 $h > /dev/null; then\n    echo "$h up"\n  else\n    echo "$h DOWN"\n  fi\ndone` }
        ]
      },
      {
        id: 'nw8l3', title: 'Build: a network monitor', blurb: 'Three stages, from one check to a status report', build: true,
        steps: [
          { t: 'learn', h: 'Know before you’re told',
            md: 'The people who run networks don’t wait for complaints. A small script tests everything that matters every few minutes, and they hear about a fault from the script first.\n\nThis build makes one. The machines to test are listed in a file, one to a line. It’s built in three stages, and your work carries over from each stage to the next.',
            setup: N2_HOSTS, code: `cat hosts.txt` },
          { t: 'code', q: 'Stage 1. For each name in hosts.txt, send one ping, and print the name followed by `up` or `DOWN`. Read the names from the file with `while read`.', starter: ``,
            setup: N2_HOSTS, alt: `sim host nas.home down`,
            must: [[/hosts\.txt/, 'Read the names from hosts.txt, so that the list can change without the script changing.']],
            hint: '`while read h; do`, then the `if ping -c 1 $h > /dev/null; then … else … fi` from the last lesson, then `done < hosts.txt`. The `<` feeds the file to the loop, a line each time round.',
            sol: N2_M1 },
          { t: 'code', carry: true, q: 'Stage 2. Send the report into a file called status.txt, in place of the screen. Then print how many machines are down, as a number on its own.',
            starter: N2_M1 + `\n`, setup: N2_HOSTS, alt: `sim host nas.home down`, show: true,
            hint: 'Add `> status.txt` to the end of the `done` line, after `< hosts.txt`. Then `grep -c DOWN status.txt` counts the lines.',
            sol: N2_M2 },
          { t: 'code', carry: true, q: 'Stage 3. Add web checks. For loop.example, shop.example and down.example, add a line to status.txt holding the name, a space and the status code of its HTTPS site. Then show status.txt.',
            starter: N2_M2 + `\n`, setup: N2_HOSTS, alt: `sim host shop.example down`, show: true,
            hint: 'A `for s in loop.example shop.example down.example; do` loop. Inside: `echo "$s $(curl -s -o /dev/null -w \'%{http_code}\' https://$s)" >> status.txt`. After `done`, `cat status.txt`.',
            sol: N2_M3,
            why: 'That completes Level 2. A site that can’t be reached reports 000, and one that answers reports its real code. Put this in a file, schedule it every five minutes, and you have the beginnings of a monitoring system.' }
        ]
      }
    ]
  }
);
