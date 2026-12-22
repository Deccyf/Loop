/* Routers and switches, Level 4 (units rs13 to rs16): routing that looks after itself, and the services around it. OSPF in one area
   (neighbours, router IDs, network statements and ip ospf on an interface, cost, passive interfaces, a default route handed out),
   IPv6 addresses and static routes beside IPv4, a first-hop redundancy protocol in outline (HSRP), NTP and timestamps, log messages
   and syslog, and a method for finding faults with show commands and traceroute. The practice network gained what each needs
   (sim-rs.js, Level 4). As before, tasks are judged on where every device's settings end up; OSPF on what it does, so that a network
   statement and ip ospf on the interface pass alike. */
/* Two routers, as in Level 2: R1 (PC1 to PC4 on g0/0, 192.168.1.0/24) and R2 (PC6 on g0/1, 192.168.3.0/24), joined by 10.0.0.0/30.
   R2 runs OSPF already. The console is on R1. */
var RS4_R2 = '@on R2\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.0.0 0.0.0.3 area 0\nnetwork 192.168.3.0 0.0.0.255 area 0\n';
var RS4_TWO = RS2_BR + RS4_R2 + '@console R1';
var RS4_R1 = '@on R1\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\n';
var RS4_BOTH = RS2_BR + RS4_R2 + RS4_R1 + '@console R1';
/* Three routers in a triangle, each pair joined by a /30: R1 and R2 by 10.0.12.0, R1 and R3 by 10.0.13.0, R2 and R3 by 10.0.23.0.
   PC1 to PC4 are on R1 (192.168.1.0/24), PC5 on R2 through S2 (192.168.2.0/24). R3 is the way out: its g0/2 goes to the provider,
   with WEB beyond, and it shares the office's one public address with PAT, as in Level 3. */
var RS4_TRI0 = '@router R2\n@router R3\n@unplug R1 g0/1\n@cable R1 g0/2 R2 g0/0\n@cable R1 g0/1 R3 g0/1\n@cable R2 g0/2 R3 g0/0\n@cable S2 g0/1 R2 g0/1\n' +
  '@router ISP\n@cable R3 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n' +
  '@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown\n' +
  '@on R2\nhostname R2\ninterface g0/0\nip address 10.0.12.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.23.1 255.255.255.252\nno shutdown\n' +
  'router ospf 1\nrouter-id 2.2.2.2\npassive-interface g0/1\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 192.168.2.0 0.0.0.255 area 0\n' +
  '@on R3\nhostname R3\ninterface g0/0\nip address 10.0.23.2 255.255.255.252\nip nat inside\nno shutdown\ninterface g0/1\nip address 10.0.13.2 255.255.255.252\nip nat inside\nno shutdown\n' +
  'interface g0/2\nip address 203.0.113.2 255.255.255.252\nip nat outside\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.0.0 0.0.255.255\naccess-list 1 permit 10.0.0.0 0.255.255.255\nip nat inside source list 1 interface g0/2 overload\n';
var RS4_R3 = 'router ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.13.0 0.0.0.3 area 0\nnetwork 10.0.23.0 0.0.0.3 area 0\ndefault-information originate\n';
var RS4_TR1 = '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.13.1 255.255.255.252\nno shutdown\ninterface g0/2\nip address 10.0.12.1 255.255.255.252\nno shutdown\n' +
  'router ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.12.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0\n';
var RS4_TRI = RS4_TRI0 + RS4_R3 + RS4_TR1 + '@console R1';
/* IPv6 beside IPv4 on the two routers. R2 is ready: IPv6 routing, 2001:db8:12::2 on the link, 2001:db8:3::1 for PC6's network, and a
   default route back to R1, as well as IPv4 routes each way. PC1 (2001:db8:1::10) and PC6 (2001:db8:3::10) have their IPv6 addresses
   typed in. */
var RS4_V6 = RS2_BR + '@ip6 PC1 2001:db8:1::10/64 2001:db8:1::1\n@ip6 PC6 2001:db8:3::10/64 2001:db8:3::1\n@on R2\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:12::2/64\ninterface g0/1\nipv6 address 2001:db8:3::1/64\nexit\nipv6 route ::/0 2001:db8:12::1\nip route 0.0.0.0 0.0.0.0 10.0.0.1\n@on R1\nip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console R1';
var RS4_V6A = '\n@on R1\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64';
var RS4_V6R = RS4_V6A + '\nexit\nipv6 route 2001:db8:3::/64 2001:db8:12::2';
/* Two routers on the office's network: R1 at 192.168.1.2 on S1's g0/1, and R2 at 192.168.1.3 on S1's g0/2. The PCs' gateway is
   still 192.168.1.1, which neither has yet. */
var RS4_HS = '@router R2\n@cable R2 g0/0 S1 g0/2\n@on R2\nhostname R2\ninterface g0/0\nip address 192.168.1.3 255.255.255.0\nno shutdown\n@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.2 255.255.255.0\nno shutdown';
var RS4_HS1 = '\nstandby 1 ip 192.168.1.1\nstandby 1 priority 110\nstandby 1 preempt';
var RS4_HSB = RS4_HS + RS4_HS1 + '\n@on R2\ninterface g0/0\nstandby 1 ip 192.168.1.1';
/* R1 with its link to the provider, and TIME, a time server out on the internet at 192.0.2.123. S1 has the address 192.168.1.2. */
var RS4_NTP = '@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc TIME 192.0.2.123/24 192.0.2.1\n@ntp TIME\n@cable TIME fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.0.2.1 255.255.255.0\nno shutdown\n' +
  '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1';
/* For the build: the two routers sharing the gateway, R1 with the provider and its time from TIME. The console is on R2. */
var RS4_HSN = '@router R2\n@cable R2 g0/0 S1 g0/2\n@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc TIME 192.0.2.123/24 192.0.2.1\n@ntp TIME\n@cable TIME fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.0.2.1 255.255.255.0\nno shutdown\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.2 255.255.255.0\nno shutdown' + RS4_HS1 + '\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nntp server 192.0.2.123\n' +
  '@on R2\nhostname R2\ninterface g0/0\nip address 192.168.1.3 255.255.255.0\nno shutdown';
/* R1 and the server room from Level 3: SRV, at 192.168.2.20 on S2, collects log messages. */
var RS4_LOG = RS2_LAN + '\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@pc SRV 192.168.2.20/24 192.168.2.1\n@cable SRV fa0 S2 fa0/2\n@console R1';
/* Faults to find. The two routers with OSPF, and something wrong on R1. */
var RS4_AREA = RS2_BR + RS4_R2 + '@on R1\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 1\n@console R1';
var RS4_PASS = RS4_BOTH + '\n@on R1\nrouter ospf 1\npassive-interface g0/2\n@console R1';
var RS4_STOP = RS2_BR + 'ip route 0.0.0.0 0.0.0.0 10.0.0.2\n@console R1';
var RS4_BROKEN = RS2_BR + RS4_R2 + '@on R1\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 1\naccess-list 10 deny 192.168.1.0 0.0.0.255\naccess-list 10 permit any\n' +
  'interface g0/2\nip access-group 10 out\nshutdown\n@console R1';
COURSE_RS.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'rs13', title: 'Routers that share their routes',
    lessons: [
      {
        id: 'rs13l1', title: 'OSPF', blurb: 'Routers that tell each other what they know',
        steps: [
          { t: 'learn', h: 'Routes by hand don’t last', fig: 'rs-ospf',
            md: 'In Level 2 you gave each router its routes by hand. That works for two routers. With twenty, every new network means a route on every router, and when a link fails, a static route goes on pointing at it.\n\nA routing protocol lets routers do it themselves. OSPF, Open Shortest Path First, is the one most networks use inside a company. Each router tells its neighbours what it’s joined to, every router builds the same map from what it hears, and each works out the shortest way from itself to every network. When a link fails, the news spreads and they all work it out again.' },
          { t: 'learn', h: 'Turning it on', setup: RS4_TWO,
            md: 'R2 runs OSPF already. `router ospf 1` starts it on R1 and goes into its settings, `(config-router)#`. The 1 is a process number that matters only on this router, so R2’s may differ.\n\n`router-id` gives the router the name it goes by in OSPF, written like an address. Then each `network` statement says where OSPF runs: on every interface whose address it covers, here with wildcard bits as in an access list, and in area 0. As soon as the link to R2 is covered, the two become neighbours.',
            code: 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0' },
          { t: 'choice', q: 'What does `network 10.0.0.0 0.0.0.3 area 0` do?',
            opts: ['Runs OSPF on interfaces with addresses from 10.0.0.0 to 10.0.0.3', 'Adds a route to 10.0.0.0/30 that points at area 0', 'Gives the router’s link the address 10.0.0.0 in area 0', 'Lets R1 accept routes from neighbours in 10.0.0.0'], a: 0,
            why: 'The statement picks interfaces by their addresses. Each one it covers sends OSPF’s hellos, and its network is shared with the others.' },
          { t: 'learn', h: 'Neighbours', setup: RS4_BOTH,
            md: '`show ip ospf neighbor` lists the routers this one has met. R2 calls itself 2.2.2.2, at 10.0.0.2 on `g0/2`. FULL means they have swapped everything they know.\n\nOn a network like Ethernet, one router is chosen to collect and share the news for that network: the designated router, DR, with a backup, the BDR. Every priority here is the default, so the highest router ID wins, and R2 is the DR. Dead Time counts down; a hello every 10 seconds sets it back to 40.',
            code: 'enable\nshow ip ospf neighbor' },
          { t: 'learn', h: 'Routes it learnt', setup: RS4_BOTH,
            md: 'R1’s table now has an `O` route, from OSPF, to R2’s network, and nobody typed it. In `[110/2]`, 110 is OSPF’s administrative distance, how far the router trusts where the route came from. A static route’s is 1, so if both lead to the same network, the static one wins. The 2 is the cost, the total of the links on the way, and the next part says where to send packets and by which interface.',
            code: 'enable\nshow ip route | begin Gateway' },
          { t: 'choice', q: 'R1 has a static route and an OSPF route to the same network, with the same mask. Which does it use?',
            opts: ['The static route: its distance, 1, beats OSPF’s 110', 'The OSPF route: it was learnt more recently', 'Both, taking turns packet by packet', 'The one with the lower cost, whichever kind'], a: 0,
            why: 'Administrative distance decides between two sources of a route to the same network. Lower is trusted more, and a typed-in route counts as very trustworthy.' },
          { t: 'learn', h: 'A statement that misses', oops: true, setup: RS2_BR + RS4_R2 + '@on R1\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.4 0.0.0.3 area 0\n@console R1',
            md: 'Here R1’s second statement says `10.0.0.4 0.0.0.3`, which covers 10.0.0.4 to 10.0.0.7. R1’s link is 10.0.0.1, so OSPF isn’t running on it, and no neighbour appears.\n\n`show ip ospf interface brief` lists the interfaces OSPF runs on, with each one’s area, cost and neighbours. `Gi0/2` isn’t there.',
            code: 'enable\nshow ip ospf neighbor\nshow ip ospf interface brief' },
          { t: 'blank', q: 'Run OSPF on R1’s 192.168.1.0/24 network', code: `network 192.168.1.0 ___ area 0`, gaps: ['0.0.0.255'],
            opts: ['0.0.0.255', '255.255.255.0', '0.0.0.0', '255.0.0.0'],
            why: 'Wildcard bits, as in an access list: 0 must match, 255 can be anything. It’s the mask turned inside out.' },
          { t: 'spot', q: 'R1’s link to R2 is 10.0.0.1/30, and no neighbour appears. Which line is wrong?',
            code: `router ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.0 area 0`, a: 4,
            why: 'Wildcard bits of 0.0.0.0 cover one address only, 10.0.0.0, which isn’t R1’s. `0.0.0.3` covers the whole /30, or `10.0.0.1 0.0.0.0` the one interface.' },
          { t: 'learn', h: 'Or on the interface', setup: RS4_TWO,
            md: 'There’s a second way that many find clearer: `ip ospf 1 area 0` inside each interface. It does the same as a network statement that covers that interface, and on a real router it starts process 1 if it isn’t running.\n\nUse one way or the other on a router, not both, so that the next person finds everything in one place.',
            code: 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\ninterface g0/2\nip ospf 1 area 0\ninterface g0/0\nip ospf 1 area 0\ndo show ip ospf interface brief' },
          { t: 'code', q: 'R2 runs OSPF. On R1, start OSPF process 1 with the router ID 1.1.1.1, and run it in area 0 on `g0/0` (192.168.1.0/24) and on the link to R2 (10.0.0.0/30). Then list R1’s OSPF neighbours.', starter: ``, setup: RS4_TWO, show: true,
            hint: '`router ospf 1`, `router-id 1.1.1.1`, then `network 192.168.1.0 0.0.0.255 area 0` and `network 10.0.0.0 0.0.0.3 area 0`. `end`, then `show ip ospf neighbor`.',
            sol: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\nend\nshow ip ospf neighbor` }
        ]
      },
      {
        id: 'rs13l2', title: 'Costs, quiet ports and a way out', blurb: 'Which way OSPF goes, and what it hands out',
        steps: [
          { t: 'learn', h: 'Three routers', fig: 'rs-tri', setup: RS4_TRI,
            md: 'Now there are three routers in a triangle, each pair joined by a link of its own, all running OSPF. R1 has the office, R2 has PC5’s network, 192.168.2.0, and R3 is the way out to the provider.\n\nFrom R1, the way to 192.168.2.0 through R2 costs 2, and through R3 it would cost 3, so OSPF goes through R2. The link between R2 and R3, 10.0.23.0, costs 2 either way, so R1 has two routes to it and shares the traffic between them.',
            code: 'enable\nshow ip route ospf | begin 10.0.0.0' },
          { t: 'learn', h: 'What a link costs', setup: RS4_TRI,
            md: 'An interface’s cost is a reference bandwidth, 100 megabits a second unless changed, divided by the interface’s own bandwidth, and never less than 1. A 100-megabit link costs 1, and so does a gigabit one: 100 divided by 1,000 is less than 1, which counts as 1.\n\nThe Cost column of `show ip ospf interface brief` shows each one.',
            code: 'enable\nshow ip ospf interface brief' },
          { t: 'learn', h: 'A cost of your own', setup: RS4_TRI,
            md: 'Suppose the link to R2 is the slow one, and you’d rather traffic went round by R3. `ip ospf cost 10` inside `g0/2` sets that interface’s cost by hand. Going through R2 now costs 11, through R3 still 3, and R1’s route to 192.168.2.0 moves to R3, at 10.0.13.2.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nip ospf cost 10\nend\nshow ip route | include 192.168.2' },
          { t: 'choice', q: 'R1 can reach a network through R2 at a cost of 11, or through R3 at a cost of 3. Which way does it send traffic?',
            opts: ['Through R3: the lowest total cost wins', 'Through R2: it’s the neighbour it met first', 'Through R2: fewer routers on the way', 'Both ways, since both routes are good'], a: 0,
            why: 'OSPF adds up the cost of every link on the way, and keeps the cheapest. Only routes that cost exactly the same share the traffic.' },
          { t: 'learn', h: 'A faster reference', setup: RS4_TRI,
            md: 'With the default reference, a gigabit link and a 10-gigabit link both cost 1, so OSPF can’t tell them apart. `auto-cost reference-bandwidth 10000` makes 10,000 megabits cost 1, a gigabit 10, and 100 megabits 100. The router reminds you to set the same on every router, since each works out its own links’ costs.',
            code: 'enable\nconfigure terminal\nrouter ospf 1\nauto-cost reference-bandwidth 10000\ndo show ip ospf interface brief' },
          { t: 'learn', h: 'Quiet where no router is', setup: RS4_TRI,
            md: 'R1’s `g0/0` faces PCs, and no router should ever answer there. Yet OSPF sends hellos out of it every 10 seconds, and anyone who plugs in something that speaks OSPF could join in and offer routes.\n\n`passive-interface g0/0` stops the hellos. The network is still shared with the other routers; only the neighbours are gone. R2 already does this on its PCs’ port.',
            code: 'enable\nconfigure terminal\nrouter ospf 1\npassive-interface g0/0\nend\nshow running-config | section ospf' },
          { t: 'choice', q: 'After `passive-interface g0/0`, what happens to R1’s 192.168.1.0 network?',
            opts: ['The other routers still learn it; no hellos go out of g0/0', 'The other routers forget it, and nothing can reach the PCs', 'It moves out of area 0 into an area of its own', 'R1 stops using g0/0 until the setting is taken out'], a: 0,
            why: 'Passive means no hellos, so no neighbours on that port. The network is still in OSPF, and shared as before.' },
          { t: 'learn', h: 'A default route for everyone', setup: RS4_TRI,
            md: 'R3 has a static default route to the provider, and its OSPF settings have `default-information originate`, which hands that route on to every other router. In R1’s table it shows as `O*E2`: from OSPF, a candidate default, and external, since it came from outside OSPF. R1’s gateway of last resort is R3.\n\nWithout a default route of its own, R3 would hand out nothing, unless the line ended `always`.',
            code: 'enable\nshow ip route | begin Gateway\nping 198.51.100.10' },
          { t: 'code', q: 'On R1, make `g0/0` passive in OSPF, and give `g0/2` an OSPF cost of 10, so that traffic for R2’s network goes round by R3. Then show the routing table.', starter: ``, setup: RS4_TRI, show: true,
            hint: 'Inside `router ospf 1`, `passive-interface g0/0`. Inside `interface g0/2`, `ip ospf cost 10`. `end`, then `show ip route`.',
            sol: `enable\nconfigure terminal\nrouter ospf 1\npassive-interface g0/0\ninterface g0/2\nip ospf cost 10\nend\nshow ip route` }
        ]
      },
      {
        id: 'rs13l3', title: 'Build: a third router joins', blurb: 'Three stages: neighbours, the way out, then a save', build: true,
        steps: [
          { t: 'learn', h: 'A new router at the edge', fig: 'rs-tri', setup: RS4_TRI0 + RS4_TR1 + '@console R3',
            md: 'R1 and R2 run OSPF. R3 is new: its links to them have their addresses, its `g0/2` goes to the provider, with a default route there, and it shares the office’s public address with PAT. But it doesn’t run OSPF, so R1 has no way out, and the PCs can’t reach WEB.\n\nThe console is on R3. This build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS4_TRI0 + RS4_TR1 + '@console R3', starter: ``,
            q: 'Stage 1. Start OSPF process 1 on R3 with the router ID 3.3.3.3, and run it in area 0 on the links to R2 (10.0.23.0/30) and R1 (10.0.13.0/30). Not on `g0/2`: the provider isn’t part of your OSPF.',
            nudge: 'Two network statements, one for each link, with wildcard bits for a /30.',
            hint: '`router ospf 1`, `router-id 3.3.3.3`, then `network 10.0.23.0 0.0.0.3 area 0` and `network 10.0.13.0 0.0.0.3 area 0`.',
            sol: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0` },
          { t: 'code', setup: RS4_TRI0 + RS4_TR1 + '@console R3', carry: true, show: true,
            q: 'Stage 2. Hand R3’s default route on to the other routers. Then list R3’s OSPF neighbours.',
            starter: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0\n`,
            nudge: 'One line inside `router ospf 1` shares a default route that R3 already has.',
            hint: '`default-information originate`, then `end` and `show ip ospf neighbor`.',
            sol: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0\ndefault-information originate\nend\nshow ip ospf neighbor` },
          { t: 'code', setup: RS4_TRI0 + RS4_TR1 + '@console R3', carry: true,
            q: 'Stage 3. Save R3’s settings. PC1 should now reach WEB, at 198.51.100.10, through R1 and R3.',
            starter: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0\ndefault-information originate\nend\nshow ip ospf neighbor\n`,
            verify: '@PC1 ping 198.51.100.10', goalNote: 'PC1 should then reach WEB',
            verifyMsg: 'PC1 can’t reach WEB yet. R1 needs the default route that R3 hands out with `default-information originate`.',
            nudge: 'You’re at `#`, where saving happens.',
            hint: '`copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.23.0 0.0.0.3 area 0\nnetwork 10.0.13.0 0.0.0.3 area 0\ndefault-information originate\nend\nshow ip ospf neighbor\ncopy running-config startup-config`,
            why: 'A new router joined, met its neighbours, and handed out the way to the internet, and nobody typed a route on R1 or R2. Add a fourth router, or lose a link, and they sort it out again. Next comes the other half of the modern internet: IPv6.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'rs14', title: 'IPv6',
    lessons: [
      {
        id: 'rs14l1', title: 'IPv6 addresses', blurb: 'Longer addresses, written shorter',
        steps: [
          { t: 'learn', h: 'Why another kind of address',
            md: 'An IPv4 address has 32 bits, enough for about four billion addresses, and the spare ones ran out years ago. NAT, from Level 3, stretches them. IPv6 replaces them, with 128 bits: enough for every device to have its own, many times over.\n\nAn IPv6 address is written as eight groups of four hexadecimal digits, 0 to 9 and a to f, with colons between: `2001:0db8:0000:0001:0000:0000:0000:0010`. Many networks now run both side by side, and so will the practice one.' },
          { t: 'learn', h: 'Writing it shorter', fig: 'rs-v6',
            md: 'Two rules shorten an address. Leading zeros in a group can go: `0db8` is `db8`, and `0000` is `0`. And one run of groups that are all zeros can become `::`, once in an address, so that it’s clear how many were taken out.\n\nSo `2001:0db8:0000:0001:0000:0000:0000:0010` is `2001:db8:0:1::10`. The first part is the network’s prefix: on an office network, 64 bits of it, written `/64`. The rest identifies the device.' },
          { t: 'choice', q: 'Which is `2001:0db8:0000:0000:0000:0000:0000:0001` written short?', mono: true,
            opts: ['`2001:db8::1`', '`2001:db8::0::1`', '`2001:db8:1`', '`21:db8::1`'], a: 0,
            why: 'The six groups of zeros become one `::`. Two `::` would be ambiguous, dropping the zeros altogether loses groups, and only leading zeros can go: `2001` keeps its zeros.' },
          { t: 'learn', h: 'Addresses on a router', setup: RS4_V6,
            md: '`ipv6 address 2001:db8:1::1/64` inside an interface gives it an address and its prefix length. `ipv6 unicast-routing` lets the router pass IPv6 packets on between its networks, which a router doesn’t do until told.\n\nThe addresses here start 2001:db8, a range set aside for examples, as 203.0.113.0 is for IPv4. Real ones come from the provider. IOS writes them in capitals.',
            code: 'enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\nend\nshow ipv6 interface brief' },
          { t: 'learn', h: 'An address it made itself', setup: RS4_V6 + RS4_V6A,
            md: 'Each interface with IPv6 has a second address, starting FE80: its link-local address. The router makes it itself, and it only works on the link the interface is on, between neighbours. Routers use it to talk to each other, and PCs to find their router.\n\nIOS builds it from the interface’s card address, with FFFE put in the middle and one bit turned over, a recipe called EUI-64. Compare the end of FE80::201:42FF:FE04:DD7E with the address in `show interfaces`.',
            code: 'enable\nshow ipv6 interface brief\nshow interfaces g0/0 | include address' },
          { t: 'choice', q: 'What is a link-local address, starting FE80, for?',
            opts: ['Talking to devices on the same link, such as the router next door', 'Reaching any device on the internet from this one', 'Naming the router for the routing protocols to use', 'Standing in for an address until DHCP has given one'], a: 0,
            why: 'A router never passes on a packet to a link-local address. Every interface has one, so neighbours can always reach each other, before any other address is set.' },
          { t: 'learn', h: 'The second half, made for you', setup: RS4_V6,
            md: 'Typing every address in full is slow. `ipv6 address 2001:db8:1::/64 eui-64` gives the prefix, and the router makes the second half itself, by the same recipe as its link-local address.',
            code: 'enable\nconfigure terminal\ninterface g0/0\nipv6 address 2001:db8:1::/64 eui-64\ndo show ipv6 interface brief | include 2001' },
          { t: 'spot', q: 'The router refuses one of these addresses. Which line?',
            code: `interface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8::12::1/64`, a: 4,
            why: 'An address can have only one `::`, or nobody could tell how many zero groups each stands for. `2001:db8:0:12::1` says the same without the second one.' },
          { t: 'type', q: 'Type `2001:0db8:0000:0010:0000:0000:0000:0001` written as short as it can be, in small letters.', answers: ['2001:db8:0:10::1'],
            why: 'Leading zeros go in each group, `0010` becomes `10`, and the run of three zero groups becomes `::`. The single `0` group can’t also be squeezed out: only one `::` is allowed.' },
          { t: 'code', q: 'Turn on IPv6 routing on R1. Give `g0/0` the address 2001:db8:1::1/64, and `g0/2`, the link to R2, 2001:db8:12::1/64. Then list the IPv6 interfaces.', starter: ``, setup: RS4_V6, show: true,
            hint: '`ipv6 unicast-routing`, then inside each interface `ipv6 address` with the address and `/64`. `end`, then `show ipv6 interface brief`.',
            sol: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\nend\nshow ipv6 interface brief` }
        ]
      },
      {
        id: 'rs14l2', title: 'IPv6 routes', blurb: 'Static routes, a default, and pings across',
        steps: [
          { t: 'learn', h: 'The IPv6 table', setup: RS4_V6 + RS4_V6A,
            md: '`show ipv6 route` is the IPv6 table, with each route on two lines. A `C` is a connected network, and an `L` the router’s own address on it, as in IPv4. `FF00::/8` is every multicast address, IPv6’s way of calling to a group, such as all routers.\n\nThere’s no route to R2’s network, 2001:db8:3::/64, yet.',
            code: 'enable\nshow ipv6 route' },
          { t: 'learn', h: 'Ping works the same', setup: RS4_V6 + RS4_V6A,
            md: '`ping` takes an IPv6 address as well, and the router sees which kind it is. R2 answers on the link. PC6 doesn’t: R1 has no route to its network, and says so.',
            code: 'enable\nping 2001:db8:12::2\nping 2001:db8:3::10' },
          { t: 'learn', h: 'A static route', setup: RS4_V6 + RS4_V6A,
            md: '`ipv6 route` works like `ip route`: the network, with its prefix length, then the next hop. It shows in the table as `S`, with `[1/0]`, as a static IPv4 route does. R2 already has a default route back, so PC6 answers.',
            code: 'enable\nconfigure terminal\nipv6 route 2001:db8:3::/64 2001:db8:12::2\nend\nshow ipv6 route | include ::/64|via 2001\nping 2001:db8:3::10' },
          { t: 'learn', h: 'A default route', setup: RS4_V6 + RS4_V6R + '\n@console R2',
            md: 'This is R2. Its way back is a default route: `::/0` is IPv6’s 0.0.0.0 0.0.0.0, a prefix of length 0 that every address matches.',
            code: 'enable\nshow running-config | include ipv6 route' },
          { t: 'choice', q: 'What does `ipv6 route ::/0 2001:db8:12::1` match?', mono: true,
            opts: ['Every IPv6 address that no longer route matches', 'Only the address `::`, which means none', 'Only link-local addresses, starting FE80', 'Only the network 2001:db8:12::/64'], a: 0,
            why: 'A prefix of length 0 says none of the address has to match, so every address does. A longer route still wins where there is one.' },
          { t: 'learn', h: 'From a PC', setup: RS4_V6 + RS4_V6R + '\n@console PC1',
            md: 'PC1 has the IPv6 address 2001:db8:1::10, with R1 as its gateway, typed in here. Most PCs make their own address from what their router announces, with SLAAC, which needs no typing at all.\n\nWindows writes IPv6 addresses in small letters, and its IPv6 ping replies give only the time.',
            code: 'ipconfig\nping 2001:db8:3::10' },
          { t: 'learn', h: 'A router that doesn’t pass it on', oops: true, setup: RS4_V6 + RS4_V6R + '\n@on R2\nno ipv6 unicast-routing\n@console PC1',
            md: 'Here R2 has its addresses and its route, but not `ipv6 unicast-routing`. It answers to its own addresses, as any IPv6 device does, and passes nothing on. PC1’s pings reach R2 and stop there.\n\nWhen IPv6 works to a router and not through it, check that line first.',
            code: 'ping 2001:db8:12::2\nping 2001:db8:3::10' },
          { t: 'blank', q: 'R2’s default route, through R1', code: `ipv6 route ___ 2001:db8:12::1`, gaps: ['::/0'],
            opts: ['::/0', '0.0.0.0 0.0.0.0', '::/128', 'fe80::/10'],
            why: '`::/0` is every IPv6 address. `0.0.0.0 0.0.0.0` is the IPv4 way, and it belongs to `ip route`.' },
          { t: 'code', q: 'R1 has its IPv6 addresses. Give it a static route to R2’s network, 2001:db8:3::/64, through R2 at 2001:db8:12::2. Then ping PC6 at 2001:db8:3::10.', starter: ``, setup: RS4_V6 + RS4_V6A, show: true,
            hint: '`ipv6 route 2001:db8:3::/64 2001:db8:12::2` in configuration mode. `end`, then `ping 2001:db8:3::10`.',
            sol: `enable\nconfigure terminal\nipv6 route 2001:db8:3::/64 2001:db8:12::2\nend\nping 2001:db8:3::10` }
        ]
      },
      {
        id: 'rs14l3', title: 'Build: IPv6 beside IPv4', blurb: 'Three stages: addresses, a route, then a test', build: true,
        steps: [
          { t: 'learn', h: 'Both at once', setup: RS4_V6,
            md: 'R1 and R2 already carry IPv4 between the office and PC6. R2 is ready for IPv6 too, with a default route back to R1. PC1 and PC6 have IPv6 addresses. R1 has none yet.\n\nRunning both side by side is called dual stack, and it’s how most networks move to IPv6. This build has three stages, and your commands carry over.',
            code: 'show ipv6 interface brief' },
          { t: 'code', setup: RS4_V6, starter: ``,
            q: 'Stage 1. Turn on IPv6 routing on R1. Give `g0/0` the address 2001:db8:1::1/64, and `g0/2` the address 2001:db8:12::1/64.',
            nudge: 'One global command, then an address inside each interface, with its prefix length.',
            hint: '`ipv6 unicast-routing`, then `interface g0/0` with `ipv6 address 2001:db8:1::1/64`, and `interface g0/2` with `ipv6 address 2001:db8:12::1/64`.',
            sol: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64` },
          { t: 'code', setup: RS4_V6, carry: true, show: true,
            q: 'Stage 2. Add a static route to 2001:db8:3::/64 through R2, at 2001:db8:12::2. Then show the IPv6 routing table.',
            starter: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\n`,
            nudge: 'A route goes in configuration mode, outside any interface.',
            hint: '`exit`, then `ipv6 route 2001:db8:3::/64 2001:db8:12::2`. `end`, then `show ipv6 route`.',
            sol: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\nexit\nipv6 route 2001:db8:3::/64 2001:db8:12::2\nend\nshow ipv6 route` },
          { t: 'code', setup: RS4_V6, carry: true, show: true,
            q: 'Stage 3. Save. Then ping PC6 at 2001:db8:3::10, and PC6 again by its IPv4 address, 192.168.3.10.',
            starter: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\nexit\nipv6 route 2001:db8:3::/64 2001:db8:12::2\nend\nshow ipv6 route\n`,
            must: [[/ping\s+2001:db8:3::10/i, 'Ping PC6’s IPv6 address, 2001:db8:3::10, as well.']],
            nudge: 'You’re at `#`. The router sees from each address which kind of ping to send.',
            hint: '`copy running-config startup-config`, `ping 2001:db8:3::10`, then `ping 192.168.3.10`.',
            sol: `enable\nconfigure terminal\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\nexit\nipv6 route 2001:db8:3::/64 2001:db8:12::2\nend\nshow ipv6 route\ncopy running-config startup-config\nping 2001:db8:3::10\nping 192.168.3.10`,
            why: 'One router, two kinds of address, and each finds its way. Next: what happens when a router itself fails, and how the network keeps time.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'rs15', title: 'A spare gateway, and the right time',
    lessons: [
      {
        id: 'rs15l1', title: 'Two routers, one gateway', blurb: 'HSRP keeps the PCs’ gateway up',
        steps: [
          { t: 'learn', h: 'One gateway, one weak spot', fig: 'rs-hsrp',
            md: 'Every PC sends traffic for other networks to one address, its default gateway. If that router fails, the PCs are cut off, even if another router sits on the same network, because they don’t know to use it.\n\nA first-hop redundancy protocol fixes that. Two routers share a virtual gateway address, with a virtual card address to go with it. One router is active and answers for both; the other stands by, and takes over if the active one goes quiet. Cisco’s is HSRP, the Hot Standby Router Protocol. VRRP is the open standard that does the same, and GLBP, also Cisco’s, shares the traffic between the routers too.' },
          { t: 'learn', h: 'Joining a group', setup: RS4_HS,
            md: 'R1 is at 192.168.1.2 and R2 at 192.168.1.3, and the PCs’ gateway stays 192.168.1.1, which is now the virtual address. Inside the interface, `standby 1 ip 192.168.1.1` puts R1 in HSRP group 1 with that address.\n\nR1 is alone in the group, so it becomes active, and says so. A real router takes about ten seconds to decide.',
            code: 'enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1' },
          { t: 'learn', h: 'Who is active', setup: RS4_HS + RS4_HS1 + '\n@on R2\ninterface g0/0\nstandby 1 ip 192.168.1.1\n@console R2',
            md: 'R1 joined with `standby 1 priority 110`. Every router starts at 100, and the highest priority wins; between equals, the highest address. This is R2, in the same group: it’s the standby, and R1 the active one.\n\n`show standby brief` sums it up: the state here, who is active and who is standing by, and the virtual address. The `P` says R1 takes over whenever it can, which comes on the next card.',
            code: 'enable\nshow standby brief' },
          { t: 'choice', q: 'R1 has HSRP priority 110 and R2 has the default. Which is active?',
            opts: ['R1: the higher priority wins', 'R2: the default always wins', 'Whichever has the lower address', 'Both, sharing the traffic between them'], a: 0,
            why: 'The default is 100, so 110 wins. Only between equal priorities does the higher address decide.' },
          { t: 'learn', h: 'The gateway answers', setup: RS4_HSB + '\n@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.4 255.255.255.0\nno shutdown\n@console S1',
            md: 'This is S1, at 192.168.1.4. It pings the gateway, 192.168.1.1, and R1 answers for it, as it does for every PC.\n\nIn S1’s MAC address table, the virtual card address, 0000.0c07.ac01, is learnt on `Gi0/1`, the port to R1, because the active router sends HSRP’s hellos from it. The last two digits are the group’s number, in hexadecimal.',
            code: 'enable\nping 192.168.1.1\nshow mac address-table' },
          { t: 'learn', h: 'R1 fails', oops: true, setup: RS4_HSB + '\n@on R1\ninterface g0/0\nshutdown\n@console R2',
            md: 'R1’s `g0/0` has gone down. R2 stopped hearing its hellos, and became active. PCs still send to 192.168.1.1 with the same card address, and now R2 answers, so nothing on them changes at all.',
            code: 'enable\nshow standby brief' },
          { t: 'learn', h: 'Taking over again', setup: RS4_HSB + '\n@on R1\ninterface g0/0\nshutdown\n@console R1',
            md: 'When R1 comes back, R2 is active. Without preempt, it would stay that way: HSRP doesn’t change a working active router. With `standby 1 preempt`, which R1 has, a router with a higher priority takes over as soon as it’s back.',
            code: 'enable\nconfigure terminal\ninterface g0/0\nno shutdown\nend\nshow standby brief' },
          { t: 'spot', q: 'The PCs’ gateway is 192.168.1.1. Which line of R1’s settings is wrong?',
            code: `interface g0/0\nip address 192.168.1.2 255.255.255.0\nstandby 1 ip 192.168.1.254\nstandby 1 priority 110\nstandby 1 preempt`, a: 3,
            why: 'The virtual address is the one the PCs use as their gateway, so it has to be 192.168.1.1. The router’s own address, .2, is never the gateway.' },
          { t: 'blank', q: 'Let R1 take over whenever its priority is higher', code: `interface g0/0\nstandby 1 ___`, gaps: ['preempt'],
            opts: ['preempt', 'priority', 'active', 'track'],
            why: 'Preempt is off by default, so a router that comes back doesn’t snatch the job. `priority` sets the number it’s judged by.' },
          { t: 'code', q: 'R1 is active for the PCs’ gateway, 192.168.1.1, in HSRP group 1. On R2, join group 1 on `g0/0` with the same virtual address. Then show the HSRP summary.', starter: ``, setup: RS4_HS + RS4_HS1 + '\n@console R2', show: true,
            hint: '`interface g0/0`, then `standby 1 ip 192.168.1.1`. `end`, then `show standby brief`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief` }
        ]
      },
      {
        id: 'rs15l2', title: 'The right time', blurb: 'NTP, and timestamps on log messages',
        steps: [
          { t: 'learn', h: 'A clock nobody set', setup: RS4_NTP,
            md: 'A router has a clock, and one that nobody has set starts from a date long gone: here, 1993. The `*` in front of the time means nothing vouches for it.\n\nTime matters more than it seems. Log messages from ten devices can only be put in order if their clocks agree, and security certificates are refused by a device whose clock is wrong.',
            code: 'show clock' },
          { t: 'learn', h: 'NTP', fig: 'rs-ntp', setup: RS4_NTP,
            md: 'NTP, the Network Time Protocol, sets clocks from a time server, over UDP port 123. TIME, at 192.0.2.123, is one out on the internet. `ntp server 192.0.2.123` tells R1 to take its time from there, and the star goes. A real router takes a few minutes to trust a server, and these practice ones are quicker.',
            code: 'enable\nconfigure terminal\nntp server 192.0.2.123\nend\nshow clock' },
          { t: 'learn', h: 'Where the time comes from', setup: RS4_NTP + '\nntp server 192.0.2.123\n@console R1',
            md: '`show ntp associations` lists the servers. The `*` marks the one the clock follows, and `~` one that was configured. Its ref clock, `.GPS.`, says where that server gets its own time: satellites.\n\n`st` is the server’s stratum, its distance from a source of exact time. A server with its own clock is stratum 1, R1 becomes stratum 2, and anything that takes its time from R1, stratum 3.',
            code: 'enable\nshow ntp associations' },
          { t: 'choice', q: 'S1 takes its time from R1, which takes its time from a stratum 1 server. What stratum is S1?',
            opts: ['3: each step from the source adds one', '1: it has the same time as the source', '2: switches are always one below routers', '16: a switch can’t be a time server'], a: 0,
            why: 'Each device is one stratum further than the server it follows. 16 means a clock that isn’t synchronised at all.' },
          { t: 'learn', h: 'Down the chain', setup: RS4_NTP + '\nntp server 192.0.2.123\n@console S1',
            md: 'Once its clock is set by NTP, R1 answers NTP requests too. This is S1, at 192.168.1.2, which takes its time from R1. The ref clock column shows R1’s own source.',
            code: 'enable\nconfigure terminal\nntp server 192.168.1.1\nend\nshow ntp associations' },
          { t: 'learn', h: 'A time on every message', setup: RS4_NTP + '\nntp server 192.0.2.123\n@console R1',
            md: '`service timestamps log datetime msec` puts the date and time, to the millisecond, at the start of every log message. Many routers have it on already; these practice ones start without it.\n\nWith NTP behind it, the time means something, and messages from different devices can be laid side by side.',
            code: 'enable\nconfigure terminal\nservice timestamps log datetime msec\ninterface g0/1\nno shutdown' },
          { t: 'order', q: 'Put these in order, to set the time from a server and stamp log messages with it.',
            lines: ['configure terminal', 'ntp server 192.0.2.123', 'service timestamps log datetime msec', 'end', 'show clock'],
            why: 'Both settings are made in configuration mode, in either order. `show clock` then shows the time, without a star.' },
          { t: 'code', q: 'On R1, take the time from the server at 192.0.2.123, and put the date and time, to the millisecond, on log messages.', starter: ``, setup: RS4_NTP,
            hint: '`ntp server 192.0.2.123` and `service timestamps log datetime msec`, both in configuration mode.',
            sol: `enable\nconfigure terminal\nntp server 192.0.2.123\nservice timestamps log datetime msec\nend` }
        ]
      },
      {
        id: 'rs15l3', title: 'Build: a gateway that stays up, on time', blurb: 'Three stages: HSRP, the clock, then a save', build: true,
        steps: [
          { t: 'learn', h: 'A second router for the office', fig: 'rs-hsrp', setup: RS4_HSN + '\n@console R2',
            md: 'R1 is the office’s gateway, sharing 192.168.1.1 with HSRP group 1, at priority 110 with preempt. It also has the link to the provider, and its time from TIME. R2 is new, at 192.168.1.3, and has nothing else yet.\n\nThe console is on R2. This build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS4_HSN + '\n@console R2', starter: ``,
            q: 'Stage 1. On `g0/0`, join HSRP group 1, with the virtual address 192.168.1.1. Then show the HSRP summary.', show: true,
            nudge: 'A standby command inside the interface, then the brief summary from `#`.',
            hint: '`interface g0/0`, `standby 1 ip 192.168.1.1`, then `end` and `show standby brief`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief` },
          { t: 'code', setup: RS4_HSN + '\n@console R2', carry: true,
            q: 'Stage 2. Take the time from R1, at 192.168.1.2, and put the date and time, to the millisecond, on log messages.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief\n`,
            nudge: 'R1 has its time from TIME, so it answers NTP too. Both settings are in configuration mode.',
            hint: '`configure terminal`, `ntp server 192.168.1.2`, `service timestamps log datetime msec`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief\nconfigure terminal\nntp server 192.168.1.2\nservice timestamps log datetime msec` },
          { t: 'code', setup: RS4_HSN + '\n@console R2', carry: true,
            q: 'Stage 3. Keep log messages in memory as well, with `logging buffered`. Then save.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief\nconfigure terminal\nntp server 192.168.1.2\nservice timestamps log datetime msec\n`,
            nudge: 'One more line in configuration mode, then a save from `#`.',
            hint: '`logging buffered`, `end`, then `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nstandby 1 ip 192.168.1.1\nend\nshow standby brief\nconfigure terminal\nntp server 192.168.1.2\nservice timestamps log datetime msec\nlogging buffered\nend\ncopy running-config startup-config`,
            why: 'If R1 fails, R2 answers for the gateway, and the PCs never notice. And when something does go wrong, R2’s messages carry a time that agrees with R1’s. Reading those messages is where the last unit starts.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'rs16', title: 'Finding what’s wrong',
    lessons: [
      {
        id: 'rs16l1', title: 'Log messages', blurb: 'How serious, kept where, and sent to whom',
        steps: [
          { t: 'learn', h: 'Reading a message', setup: RS4_LOG,
            md: 'You’ve seen many log messages already. Each starts with three parts between `%` and the colon: the facility, the part of the device it’s about, such as LINK; a severity, the digit; and a name for the event, such as UPDOWN. Then comes the message in words.\n\nSo `%LINK-3-UPDOWN` is about a link, at severity 3, going up or down.',
            code: 'enable\nconfigure terminal\ninterface g0/1\nshutdown\nno shutdown' },
          { t: 'learn', h: 'Eight levels',
            md: 'The lower the number, the worse the news:\n\n- 0 emergencies: the device can’t be used\n- 1 alerts: act now\n- 2 critical\n- 3 errors\n- 4 warnings\n- 5 notifications: normal, but worth knowing\n- 6 informational\n- 7 debugging: only when you ask\n\nA link going down is an error, 3, and its line protocol following is a notification, 5. Many people learn the names with a sentence such as “Every Awesome Cisco Engineer Will Need Ice cream Daily”.' },
          { t: 'choice', q: 'Which of these is the most serious?', mono: true,
            opts: ['`%SPANTREE-2-BLOCK_BPDUGUARD`', '`%LINK-3-UPDOWN`', '`%PM-4-ERR_DISABLE`', '`%SYS-5-CONFIG_I`'], a: 0,
            why: 'Severity 2, critical, is the lowest number here, and the lowest number is the most serious. 5 is a notification of something normal.' },
          { t: 'learn', h: 'Kept in memory', setup: RS4_LOG,
            md: 'Messages at the console scroll away, and nobody is watching it at three in the morning. `logging buffered` keeps them in the router’s memory as well, and `show logging` shows them, after a summary of where messages go and how many there have been. Memory empties when the router restarts.',
            code: 'enable\nconfigure terminal\nlogging buffered\ninterface g0/1\nshutdown\nend\nshow logging | begin Log Buffer' },
          { t: 'learn', h: 'Sent to a server', setup: RS4_LOG,
            md: 'A syslog server collects messages from every device in one place, kept safe when a router restarts or fails. SRV, at 192.168.2.20, is one. `logging host 192.168.2.20` sends it R1’s messages, over UDP port 514.\n\n`logging trap warnings` sends only levels 0 to 4, the worst news. It’s informational, up to 6, unless changed.',
            code: 'enable\nconfigure terminal\nlogging host 192.168.2.20\nlogging trap warnings\nend\nshow logging | begin Trap' },
          { t: 'type', q: 'Type the number of the severity level called `warnings`.', answers: ['4'],
            why: '0 emergencies, 1 alerts, 2 critical, 3 errors, 4 warnings. `logging trap warnings` sends those five levels.' },
          { t: 'blank', q: 'Send the syslog server errors and worse, levels 0 to 3', code: `logging trap ___`, gaps: ['errors'],
            opts: ['errors', 'warnings', 'critical', 'debugging'],
            why: 'The level named, and everything more severe. `logging trap 3` does the same; the router writes it as `errors`.' },
          { t: 'learn', h: 'A quieter console', setup: RS4_LOG,
            md: 'The console can be told to show only the more serious messages: `logging console warnings` hides the notifications. They are still counted, and kept in the buffer if it’s on. Here the line protocol’s level 5 message no longer appears, and the level 3 one does.',
            code: 'enable\nconfigure terminal\nlogging console warnings\ninterface g0/1\nshutdown\nno shutdown' },
          { t: 'code', q: 'On R1, keep log messages in memory, send them to the syslog server at 192.168.2.20, and send it only warnings and worse.', starter: ``, setup: RS4_LOG,
            hint: '`logging buffered`, `logging host 192.168.2.20` and `logging trap warnings`, in configuration mode.',
            sol: `enable\nconfigure terminal\nlogging buffered\nlogging host 192.168.2.20\nlogging trap warnings\nend` }
        ]
      },
      {
        id: 'rs16l2', title: 'A method for faults', blurb: 'From the cable up, with show commands',
        steps: [
          { t: 'learn', h: 'Start at the bottom', fig: 'rs-layers',
            md: 'When something doesn’t work, guessing wastes hours. A method saves them. First pin the problem down: who can’t reach what, since when, and what changed. Then check from the bottom up, each layer resting on the one below:\n\n- the cable and the interface: `show ip interface brief`, `show interfaces`\n- switching: `show vlan brief`, `show interfaces trunk`\n- addresses and routes: `show ip route`, `show ip ospf neighbor`, `ping`, `traceroute`\n- what filters: `show access-lists`, `show ip nat translations`\n\nChange one thing at a time, test it, and write down what you found.' },
          { t: 'learn', h: 'The interfaces first', setup: RS2_BR + 'interface g0/2\nshutdown\n@console R1',
            md: '`show ip interface brief` is the quickest look at the bottom layer. Up and up is healthy. `administratively down` means someone typed `shutdown`. `down` and `down` means no working cable, or the far end is off.\n\nHere R1’s link to R2, `g0/2`, has been shut, so nothing can cross it.',
            code: 'enable\nshow ip interface brief' },
          { t: 'learn', h: 'Following the path', setup: RS4_STOP,
            md: '`traceroute` lists the routers on the way, one line each, by sending probes that die one router further each time. Here R1 sends everything it doesn’t know to R2. R2 answers the first probe, then says `!H`: it has no route on to 172.16.5.1, so the trail stops there.\n\nA line of stars instead means a router that didn’t answer at all.',
            code: 'enable\ntraceroute 172.16.5.1' },
          { t: 'choice', q: 'A traceroute ends `2 10.0.0.2 !H  *  !H`. Where should you look first?',
            opts: ['At the routing table of the router at 10.0.0.2', 'At the cable between the first two routers', 'At the PC that the traceroute was sent to', 'At the router where the traceroute started'], a: 0,
            why: '`!H` is that router saying it has nowhere to send the probe. The path up to it works.' },
          { t: 'learn', h: 'No neighbour', oops: true, setup: RS4_AREA,
            md: 'R1 and R2 run OSPF, and there’s no neighbour, so no routes. The link is up. `show ip ospf interface brief` shows why: R1 has `Gi0/2` in area 1, and R2 has its end in area 0. Two routers only become neighbours if, among other things, they agree on the area and the network, and neither end is passive.',
            code: 'enable\nshow ip ospf neighbor\nshow ip ospf interface brief' },
          { t: 'learn', h: 'Reading the settings', oops: true, setup: RS4_PASS,
            md: 'Sometimes the quickest clue is the configuration itself. Here R1 and R2 have no neighbours either, with the right areas this time. `show running-config | section ospf` shows the slip: `passive-interface` on `g0/2`, the link to R2, where hellos are needed most.',
            code: 'enable\nshow ip ospf neighbor\nshow running-config | section ospf' },
          { t: 'order', q: 'Put these checks in order, from the bottom layer up.',
            lines: ['show ip interface brief', 'show interfaces trunk', 'show ip route', 'show access-lists'],
            why: 'The interface first, then switching, then routing, and the filters on top. A fault low down shows up in every layer above it, so the lowest one is the real cause.' },
          { t: 'choice', q: 'PC1 can’t reach PC6. `show ip interface brief` on R1 shows every interface up and up. What next?',
            opts: ['Check the routes, and whether OSPF has its neighbours', 'Replace the cable between R1 and its switch', 'Reload the router and try again', 'Turn every interface off and on again'], a: 0,
            why: 'The bottom layer is fine, so move up a layer. Changing things before you know what’s wrong can add a second fault to the first.' },
          { t: 'code', q: 'R1 has no OSPF neighbours, and the areas agree. Find the slip in R1’s OSPF settings and put it right, so that PC1 reaches PC6 at 192.168.3.10.', starter: ``, setup: RS4_PASS,
            verify: '@PC1 ping 192.168.3.10', goalNote: 'PC1 should then reach PC6',
            verifyMsg: 'PC1 still can’t reach PC6. R1 needs a neighbour on `g0/2`, so hellos must go out of it.',
            hint: '`show running-config | section ospf` shows `passive-interface g0/2`. Inside `router ospf 1`, `no passive-interface g0/2`.',
            sol: `enable\nshow running-config | section ospf\nconfigure terminal\nrouter ospf 1\nno passive-interface g0/2\nend` }
        ]
      },
      {
        id: 'rs16l3', title: 'Build: three faults', blurb: 'Three stages: the interface, the neighbour, then what filters', build: true,
        steps: [
          { t: 'learn', h: 'Something is wrong', setup: RS4_BROKEN,
            md: 'R1 and R2 run OSPF, and PC1 should reach PC6, on R2’s network. It doesn’t, and three different things are wrong on R1. Each stage finds one, working from the bottom up.\n\nThe console is on R1, and it’s still in user mode. This build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS4_BROKEN, starter: ``,
            q: 'Stage 1. Start at the bottom: list R1’s interfaces, find the one that should be up and isn’t, and bring it up.',
            verify: '@R1 show ip interface brief', goalNote: 'R1’s interfaces should then show',
            verifyMsg: 'One of R1’s interfaces is still down. The link to R2 has to be up before anything else can work.',
            nudge: 'Read the Status column. Something that says `administratively down` was shut by hand.',
            hint: '`enable`, `show ip interface brief`, then `configure terminal`, `interface g0/2` and `no shutdown`.',
            sol: `enable\nshow ip interface brief\nconfigure terminal\ninterface g0/2\nno shutdown` },
          { t: 'code', setup: RS4_BROKEN, carry: true,
            q: 'Stage 2. The link is up, and R1 still has no OSPF neighbour. Find out why with `show ip ospf interface brief`, and fix it. R2 has its end in area 0.',
            starter: `enable\nshow ip interface brief\nconfigure terminal\ninterface g0/2\nno shutdown\n`,
            verify: '@R1 show ip ospf neighbor', goalNote: 'R1’s neighbours should then show',
            verifyMsg: 'R1 still has no neighbour on `g0/2`. The two ends must agree on the area.',
            nudge: 'A network statement can’t be edited: take the wrong one out with `no`, and type it again.',
            hint: '`do show ip ospf interface brief` shows `Gi0/2` in area 1. Inside `router ospf 1`: `no network 10.0.0.0 0.0.0.3 area 1`, then `network 10.0.0.0 0.0.0.3 area 0`.',
            sol: `enable\nshow ip interface brief\nconfigure terminal\ninterface g0/2\nno shutdown\ndo show ip ospf interface brief\nrouter ospf 1\nno network 10.0.0.0 0.0.0.3 area 1\nnetwork 10.0.0.0 0.0.0.3 area 0` },
          { t: 'code', setup: RS4_BROKEN, carry: true,
            q: 'Stage 3. R1 has its route to PC6’s network, and PC1 still can’t reach PC6. Something on `g0/2` turns PC1’s packets away. Take it off the interface, leave the list itself for whoever wrote it, and save.',
            starter: `enable\nshow ip interface brief\nconfigure terminal\ninterface g0/2\nno shutdown\ndo show ip ospf interface brief\nrouter ospf 1\nno network 10.0.0.0 0.0.0.3 area 1\nnetwork 10.0.0.0 0.0.0.3 area 0\n`,
            verify: '@PC1 ping 192.168.3.10', goalNote: 'PC1 should then reach PC6',
            verifyMsg: 'PC1 still can’t reach PC6. Look at what `g0/2` checks on the way out.',
            nudge: '`show access-lists` shows which line is matching, and `show running-config | section 0/2` what the interface uses.',
            hint: '`interface g0/2`, `no ip access-group 10 out`, then `end` and `copy running-config startup-config`.',
            sol: `enable\nshow ip interface brief\nconfigure terminal\ninterface g0/2\nno shutdown\ndo show ip ospf interface brief\nrouter ospf 1\nno network 10.0.0.0 0.0.0.3 area 1\nnetwork 10.0.0.0 0.0.0.3 area 0\ninterface g0/2\nno ip access-group 10 out\nend\ncopy running-config startup-config`,
            why: 'That completes Level 4. Three faults, found in order from the cable up, each with the show command that points at it. Routers now share their routes, speak IPv6, cover for each other, keep time and keep their logs. Level 5 is about running a network as a job: sign-in, wireless, backups, upgrades and automation.' }
        ]
      }
    ]
  }
);
