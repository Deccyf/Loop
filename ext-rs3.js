/* Routers and switches, Level 3 (units rs9 to rs12): keeping the network safe and standing. Access lists, standard and extended,
   numbered and named, where each goes, the deny at the end, and access-class on the vty lines; NAT to the internet, static and
   overloaded (PAT), and a pool; port security, unused ports, trunk bargaining and DHCP snooping; spanning tree (loops, the root
   bridge, roles and costs, PortFast and BPDU guard, Rapid PVST+) and EtherChannel. The practice network gained what each needs
   (sim-rs.js, Level 3). As before, tasks are judged on where every device's settings end up, and some also on what a probe shows. */
/* The router on a stick from Level 2 (staff in VLAN 10, guests in VLAN 20), with a server room behind R1's g0/1: the file server SRV
   at 192.168.2.20, on S2. The console is on R1. */
var RS3_ROOM = '\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@pc SRV 192.168.2.20/24 192.168.2.1\n@cable SRV fa0 S2 fa0/2';
var RS3_ACL = RS2_STICK + RS3_ROOM;
var RS3_L10 = '\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\ninterface g0/1\nip access-group 10 out';
var RS3_GUESTS = '\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any';
/* The same, with SSH on R1, S1 at 192.168.10.2 in the staff VLAN, and S2 at 192.168.2.2 in the server room */
var RS3_SSH = RS3_ACL + '\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh' +
  '\n@on S1\ninterface vlan 10\nip address 192.168.10.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.10.1\n@on S2\nhostname S2\ninterface vlan 1\nip address 192.168.2.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.2.1\n@console R1';
/* The router on a stick and the internet provider from rs6l3, with a /29 on the link: 203.0.113.1 is the provider's, 203.0.113.2
   R1's, and .3 to .6 are the office's to use. WEB is a server out on the internet. The console is on R1. */
var RS3_NAT = RS2_STICK + '\n@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.248\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown' +
  '\n@on R1\ninterface g0/2\nip address 203.0.113.2 255.255.255.248\ndescription To the ISP\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1';
var RS3_SIDES = '\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside';
var RS3_LIST1 = '\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255';
var RS3_PAT = RS3_LIST1 + RS3_SIDES + '\nip nat inside source list 1 interface g0/2 overload';
var RS3_STATIC = '\ninterface g0/0.10\nip nat inside\ninterface g0/2\nip nat outside\nip nat inside source static 192.168.10.11 203.0.113.3';
/* Level 1's office: R1 at 192.168.1.1, and S1 with PC1 to PC4. The console is on S1. */
var RS3_PS = RS2_LAN + '\n@on S1\nhostname S1';
var RS3_SEC = '\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky';
var RS3_STRANGER = RS3_PS + RS3_SEC + '\n@unplug PC2 fa0\n@pc LAPTOP 192.168.1.50/24 192.168.1.1\n@cable LAPTOP fa0 S1 fa0/2';
/* R1 hands out addresses, and so does a home router someone has plugged into S1's fa0/5. PC1 and PC2 ask. */
var RS3_SNOOP = RS2_LAN + RS2_POOL + '\n@router HOME\n@cable HOME g0/0 S1 fa0/5\n@on HOME\nhostname HOME\ninterface g0/0\nip address 192.168.1.254 255.255.255.0\nno shutdown\nip dhcp excluded-address 192.168.1.254\n' +
  'ip dhcp pool HOME\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.254\ndns-server 192.168.1.254\n@dhcp PC1 PC2\n@on S1\nhostname S1';
var RS3_SNOOPED = RS3_SNOOP + '\nip dhcp snooping\nip dhcp snooping vlan 1\nno ip dhcp snooping information option\ninterface g0/1\nip dhcp snooping trust';
var RS3_LOCK = RS2_LAN + RS2_POOL + '\n@dhcp PC1 PC2 PC3 PC4\n@on S1\nhostname S1';
/* Two switches joined twice: by g0/2 and by fa0/8. PC5 is on S2, in the same network as PC1 to PC4. */
var RS3_LOOP = '@cable S1 g0/2 S2 g0/2\n@cable S1 fa0/8 S2 fa0/8\n@ip PC5 192.168.1.20/24 192.168.1.1\n@on S1\nhostname S1\n@on S2\nhostname S2';
/* Two switches joined by two 100-megabit cables, fa0/7 and fa0/8 */
var RS3_EC = '@cable S1 fa0/7 S2 fa0/7\n@cable S1 fa0/8 S2 fa0/8\n@ip PC5 192.168.1.20/24 192.168.1.1\n@on S1\nhostname S1\n@on S2\nhostname S2';
var RS3_EC_A = '\ninterface range fa0/7 - 8\nchannel-group 1 mode active';
var RS3_TWO = RS3_EC + '\nspanning-tree mode rapid-pvst' + RS3_EC_A + '\n@console S1';
COURSE_RS.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'rs9', title: 'Who may go where',
    lessons: [
      {
        id: 'rs9l1', title: 'Standard access lists', blurb: 'Rules a router checks, by where packets come from',
        steps: [
          { t: 'learn', h: 'A router lets everything through', fig: 'rs-acl', setup: RS3_ACL + '\n@console PC3',
            md: 'The office now has a server room behind R1’s `g0/1`, with the file server SRV at 192.168.2.20. Staff are in VLAN 10 and guests in VLAN 20, as in Level 2, and the router joins every network to every other.\n\nSo a guest reaches the file server. The console is on PC3, a guest’s PC, and SRV answers. VLANs keep guests apart at the switch; once the router routes, something else has to say who may pass.',
            code: 'ping 192.168.2.20' },
          { t: 'learn', h: 'An access list', setup: RS3_ACL,
            md: 'An access list, or ACL, is a list of rules that a router checks packets against, from the top down. The first rule that matches decides, and the rest aren’t read.\n\nNumbers 1 to 99 make a standard list, which looks at one thing only: where a packet came from. This one denies anything from the guests’ network, 192.168.20.0, and permits everything else. The router numbers the lines 10, 20 and so on.',
            code: 'enable\nconfigure terminal\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\nend\nshow access-lists' },
          { t: 'choice', q: 'A packet from 192.168.20.10 reaches list 10. Which line decides what happens to it?',
            opts: ['Line 10, the deny: it’s the first line that matches', 'Line 20, the permit: the last line that matches wins', 'Both: a deny and a permit cancel each other out', 'Neither: a standard list checks where it’s going'], a: 0,
            why: 'The router stops at the first line that matches. That’s why the order of the lines matters so much.' },
          { t: 'learn', h: 'Wildcard bits', setup: RS3_ACL,
            md: 'The `0.0.0.255` after an address is its wildcard bits, not a mask. A 0 says that part must match, and 255 says it can be anything. So `192.168.20.0 0.0.0.255` is every address that starts 192.168.20.\n\nTwo short forms save typing: `host 192.168.20.10` is that one address, and `any` is every address. In a standard list, the router writes a single host as its address alone.',
            code: 'enable\nconfigure terminal\naccess-list 11 deny host 192.168.20.10\naccess-list 11 permit any\ndo show access-lists 11' },
          { t: 'type', q: 'Type the wildcard bits that match every address in a /24 network, such as 192.168.20.0/24.', answers: ['0.0.0.255'],
            why: 'A /24’s mask is 255.255.255.0, and its wildcard bits are the opposite: the first three numbers must match, and the last can be anything.' },
          { t: 'learn', h: 'Put it on an interface', setup: RS3_ACL + '\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any',
            md: 'A list does nothing until an interface uses it. `ip access-group 10 out` on `g0/1` checks every packet that leaves the router by that interface, towards the server room. `in` would check the packets arriving instead.\n\nAn interface takes one list in each direction.',
            code: 'enable\nconfigure terminal\ninterface g0/1\nip access-group 10 out\nend\nshow run | section 0/1$' },
          { t: 'learn', h: 'Seen from a guest', setup: RS3_ACL + RS3_L10 + '\n@console PC3',
            md: 'PC3 tries SRV again. The router refuses the packets, and says so: `Destination host unreachable`, from the guests’ gateway, 192.168.20.1. Windows counts that as a reply, so the summary says nothing was lost. Don’t be fooled.\n\nThe second ping, to PC1 on the staff network, still works: list 10 only checks what leaves by `g0/1`.',
            code: 'ping 192.168.2.20\nping 192.168.10.10' },
          { t: 'learn', h: 'The deny you can’t see', oops: true, setup: RS3_ACL + '\naccess-list 10 deny 192.168.20.0 0.0.0.255\ninterface g0/1\nip access-group 10 out\n@console PC1',
            md: 'Here list 10 has its deny and nothing else. Now PC1, on the staff network, can’t reach SRV either.\n\nEvery list ends with a deny that `show access-lists` never shows: anything that no line permits is dropped. A list meant to keep one group out needs `permit any` at the end, or it keeps everyone out.',
            code: 'ping 192.168.2.20' },
          { t: 'choice', q: 'A standard list only checks where packets come from. Why put list 10 near where they’re going, on `g0/1`?',
            opts: ['Near the guests, it would keep them away from everything, not just the servers', 'A standard list only works on the way out of an interface', 'Near the guests, the router can’t read the source address yet', 'The interface nearest a server is always the quickest to check'], a: 0,
            why: 'On `g0/0.20`, a list that denies guests stops them reaching anything at all, the internet included. A standard list can’t say where to, so it goes where only the traffic you mean will pass.' },
          { t: 'code', q: 'Guests must not reach the server room, and everyone else may. On R1, make standard list 10: deny 192.168.20.0/24, then permit any. Use it on the way out of `g0/1`.', starter: ``, setup: RS3_ACL,
            verify: '@PC3 ping 192.168.2.20\n@PC1 ping 192.168.2.20', goalNote: 'PC3, a guest, then PC1, on the staff network, should then see this', verifyMsg: 'The list isn’t doing its job yet: PC3 should be turned away from SRV, and PC1 let through.',
            hint: '`access-list 10 deny 192.168.20.0 0.0.0.255` and `access-list 10 permit any` in configuration mode. Then `interface g0/1` and `ip access-group 10 out`.',
            sol: `enable\nconfigure terminal\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\ninterface g0/1\nip access-group 10 out\nend` }
        ]
      },
      {
        id: 'rs9l2', title: 'Extended and named lists', blurb: 'What kind of traffic, from where, and to where',
        steps: [
          { t: 'learn', h: 'More than where from', setup: RS3_ACL,
            md: 'An extended list checks more: the kind of traffic, where it comes from, and where it’s going. Numbers 100 to 199 make one.\n\nEach line names a protocol first, and `ip` means every kind. This list stops guests reaching the staff network, 192.168.10.0, and lets everything else through, the guests’ traffic to the server room included.',
            code: 'enable\nconfigure terminal\naccess-list 110 deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\naccess-list 110 permit ip any any\nend\nshow access-lists' },
          { t: 'learn', h: 'Close to the source', setup: RS3_ACL + '\naccess-list 110 deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\naccess-list 110 permit ip any any',
            md: 'Because an extended list knows where packets are going, it can go where they come in: on the guests’ subinterface, `g0/0.20`, checking packets on their way in. A packet that will be dropped is dropped at once, before the router does any more work on it.',
            code: 'enable\nconfigure terminal\ninterface g0/0.20\nip access-group 110 in\nend\nshow run | section 0/0.20' },
          { t: 'choice', q: 'Where does an extended list usually go?',
            opts: ['Close to where the traffic comes from, on the way in', 'Close to where the traffic is going, on the way out', 'On every interface of the router, in both directions', 'On the switch, beside the ports that the PCs use'], a: 0,
            why: 'It names the destination itself, so it can stop unwanted traffic early. A standard list can’t, which is why it goes near the destination.' },
          { t: 'learn', h: 'Ports and kinds of message', setup: RS3_ACL,
            md: '`tcp` and `udp` lines can name a port after an address: `eq 80` is the web. An `icmp` line can name a kind of message: `echo` is a ping’s question, and `echo-reply` its answer.\n\nThe router writes some ports by name, so 80 comes back as `www`.',
            code: 'enable\nconfigure terminal\naccess-list 120 permit tcp any host 192.168.2.20 eq 80\naccess-list 120 permit icmp any any echo\ndo show access-lists 120' },
          { t: 'learn', h: 'A list with a name', setup: RS3_ACL,
            md: '`ip access-list extended GUESTS` makes a list with a name, which says what it’s for, and goes into it: the prompt becomes `(config-ext-nacl)#`. Each line is typed without the list’s name in front.\n\nA line typed later goes at the end. A number in front puts it where it belongs: `15` goes between lines 10 and 20, and `no 15` takes it out again.',
            code: 'enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\n15 deny ip 192.168.20.0 0.0.0.255 host 192.168.2.2\ndo show access-lists' },
          { t: 'order', q: 'Put these in order, to make a named list for guests and use it.',
            lines: ['ip access-list extended GUESTS', 'deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255', 'permit ip any any', 'interface g0/0.20', 'ip access-group GUESTS in'],
            why: 'The deny has to come before the permit, or the permit would match first and the deny would never be read. Then the list goes on the guests’ subinterface.' },
          { t: 'learn', h: 'In, on the wrong side', oops: true, setup: RS3_ACL + RS3_GUESTS + '\ninterface g0/0.20\nip access-group GUESTS out\n@console PC3',
            md: 'Here GUESTS is on `g0/0.20` with `out`, not `in`. On the way out of that subinterface, packets are going to the guests from somewhere else, so none of them come from 192.168.20.0, and the deny never matches. PC3 reaches PC1 as if there were no list.\n\nIn and out are always as the router sees them.',
            code: 'ping 192.168.10.10' },
          { t: 'learn', h: 'Who may log in', setup: RS3_SSH + '\n@on R1\naccess-list 11 permit 192.168.10.0 0.0.0.255\nline vty 0 4\naccess-class 11 in\n@console S2',
            md: 'A standard list has one more job. Under `line vty 0 4` on R1, `access-class 11 in` checks who may log in at all, against list 11, which permits only the staff network.\n\nThis is switch S2, in the server room, and R1 turns it away before asking for a password.',
            code: 'enable\nssh -l admin 192.168.2.1' },
          { t: 'blank', q: 'Let only list 11’s addresses log in, on R1’s vty lines', code: `line vty 0 4\n___ 11 in`, gaps: ['access-class'],
            opts: ['access-class', 'access-group', 'access-list', 'login'],
            why: 'On an interface it’s `ip access-group`. On the lines you log in by, it’s `access-class`.' },
          { t: 'code', q: 'Guests may reach the server room and the outside world, but not the staff network. On R1, make an extended list called GUESTS: deny ip from 192.168.20.0/24 to 192.168.10.0/24, then permit ip from anywhere to anywhere. Use it on `g0/0.20`, on the way in.', starter: ``, setup: RS3_ACL,
            verify: '@PC3 ping 192.168.10.10\n@PC3 ping 192.168.2.20', goalNote: 'PC3, a guest, should then be turned away from PC1, and reach SRV', verifyMsg: 'GUESTS isn’t doing its job yet: PC3 should be turned away from PC1, on the staff network, and still reach SRV.',
            hint: '`ip access-list extended GUESTS`, then `deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255` and `permit ip any any`. Then `interface g0/0.20` and `ip access-group GUESTS in`.',
            sol: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\nexit\ninterface g0/0.20\nip access-group GUESTS in\nend` }
        ]
      },
      {
        id: 'rs9l3', title: 'Build: rules for the guest network', blurb: 'Three stages: a list, where it goes, and who may log in', build: true,
        steps: [
          { t: 'learn', h: 'Guests, kept in their place', fig: 'rs-acl', setup: RS3_SSH,
            md: 'The office from this unit: staff in VLAN 10, guests in VLAN 20, and the server room behind `g0/1`, where switch S2 has the address 192.168.2.2. R1 is set up for SSH. Guests should reach the server room and the outside world, but nothing of the staff’s and not S2 itself, and only staff should be able to log in to R1.\n\nThis build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS3_SSH, starter: ``,
            q: 'Stage 1. Make an extended list called GUESTS. Its first line denies ip from 192.168.20.0/24 to 192.168.10.0/24, and its second permits ip from anywhere to anywhere.',
            nudge: 'A named list is made with `ip access-list extended`, and its lines are typed inside it, deny first.',
            hint: '`ip access-list extended GUESTS`, then `deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255` and `permit ip any any`.',
            sol: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any` },
          { t: 'code', setup: RS3_SSH, carry: true, show: true,
            q: 'Stage 2. Guests mustn’t reach S2 either. Put a line 15 in GUESTS that denies ip from 192.168.20.0/24 to the host 192.168.2.2. Then use GUESTS on `g0/0.20`, on the way in, and show the lists.',
            starter: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\n`,
            nudge: 'A line typed with no number goes at the end, after the permit, where nothing reaches it. Start it with `15`.',
            hint: '`15 deny ip 192.168.20.0 0.0.0.255 host 192.168.2.2`, then `exit`, `interface g0/0.20` and `ip access-group GUESTS in`. `end`, then `show access-lists`.',
            sol: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\n15 deny ip 192.168.20.0 0.0.0.255 host 192.168.2.2\nexit\ninterface g0/0.20\nip access-group GUESTS in\nend\nshow access-lists` },
          { t: 'code', setup: RS3_SSH, carry: true,
            q: 'Stage 3. Only staff may log in to R1. Make standard list 11, permitting 192.168.10.0/24, and use it with `access-class` on vty lines 0 to 4. Then save.',
            starter: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\n15 deny ip 192.168.20.0 0.0.0.255 host 192.168.2.2\nexit\ninterface g0/0.20\nip access-group GUESTS in\nend\nshow access-lists\n`,
            nudge: 'A standard list for the staff network, then `access-class` under the vty lines. Save from `#`.',
            hint: '`configure terminal`, `access-list 11 permit 192.168.10.0 0.0.0.255`, `line vty 0 4`, `access-class 11 in`, then `end` and `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\n15 deny ip 192.168.20.0 0.0.0.255 host 192.168.2.2\nexit\ninterface g0/0.20\nip access-group GUESTS in\nend\nshow access-lists\nconfigure terminal\naccess-list 11 permit 192.168.10.0 0.0.0.255\nline vty 0 4\naccess-class 11 in\nend\ncopy running-config startup-config`,
            why: 'Guests now reach what they’re meant to and nothing else, and R1 only lets staff knock at its door. The next unit takes the office out to the internet, which its private addresses can’t reach yet.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'rs10', title: 'Out to the internet',
    lessons: [
      {
        id: 'rs10l1', title: 'Private and public addresses', blurb: 'Static NAT: one address inside, one outside',
        steps: [
          { t: 'learn', h: 'The internet can’t answer', fig: 'rs-nat', setup: RS3_NAT + '\n@console PC1',
            md: 'In Level 2, R1 reached the web server WEB at 198.51.100.10, and a PC couldn’t. Here’s why. PC1’s ping gets there, from 192.168.10.10, and WEB answers to that address. But addresses that start 10, 172.16 to 172.31, or 192.168 are private: millions of networks use them at once, so the internet never carries them, and the provider drops the answer.\n\nThe provider has given the office the public addresses 203.0.113.2 to 203.0.113.6, and R1’s `g0/2` has the first. (The practice network uses addresses set aside for examples, in place of real public ones.)',
            code: 'ping 198.51.100.10' },
          { t: 'choice', q: 'Which of these addresses could a server on the internet send its answer to?',
            opts: ['203.0.113.2', '192.168.10.10', '172.16.5.1', '10.0.0.1'], a: 0, mono: true,
            why: 'The other three are private, in 192.168.0.0/16, 172.16.0.0/12 and 10.0.0.0/8. Nothing on the internet routes them.' },
          { t: 'learn', h: 'NAT', setup: RS3_NAT,
            md: 'Network address translation, NAT, is the answer. On the way out, R1 swaps a private source address for a public one, and remembers it. When the answer comes back to the public address, R1 swaps it back and passes it on.\n\nFirst R1 needs to know which side is which: `ip nat inside` on the interfaces that face the private addresses, and `ip nat outside` on the one that faces the internet. IOS adds `ip virtual-reassembly in` beside each, which needs nothing from you.',
            code: 'enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/2\nip nat outside\nend\nshow run | include interface|nat' },
          { t: 'learn', h: 'Static NAT', setup: RS3_NAT + '\ninterface g0/0.10\nip nat inside\ninterface g0/2\nip nat outside',
            md: 'Static NAT ties one inside address to one public address for good. `ip nat inside source static 192.168.10.11 203.0.113.3` makes PC2 appear on the internet as 203.0.113.3, both ways: what PC2 sends goes out from that address, and what anyone sends to that address comes in to PC2. A server inside the office needs just that.\n\n`show ip nat translations` lists the swaps, and a static one is there from the start.',
            code: 'enable\nconfigure terminal\nip nat inside source static 192.168.10.11 203.0.113.3\nend\nshow ip nat translations' },
          { t: 'choice', q: 'In NAT’s words, 192.168.10.11 is PC2’s inside local address. What is 203.0.113.3?',
            opts: ['Its inside global address: the one the internet sees', 'Its outside local address: the one the router uses', 'Its outside global address: the web server’s own', 'Its default gateway, on the provider’s side of R1'], a: 0,
            why: 'Inside means the address belongs to a device in the office. Local is how it looks from inside, and global how it looks from outside.' },
          { t: 'learn', h: 'From the internet', setup: RS3_NAT + RS3_STATIC + '\n@console WEB',
            md: 'This is WEB, out on the internet. It pings 203.0.113.3, and PC2 answers. WEB never learns that PC2’s real address is private. R1 answers for 203.0.113.3 on the link to the provider, as if it were its own.',
            code: 'ping 203.0.113.3' },
          { t: 'learn', h: 'The swaps, as they happen', setup: RS3_NAT + RS3_STATIC + '\n@ping WEB 203.0.113.3\n@console R1',
            md: 'Each conversation through a translation gets a line of its own. For a ping, the number after the colon is the ping’s identifier, which does the job a port number does for other traffic. Outside local and outside global are the far end, here WEB, whose address R1 doesn’t change.',
            code: 'enable\nshow ip nat translations' },
          { t: 'blank', q: 'Mark the interface that faces the internet', code: `interface g0/2\nip nat ___`, gaps: ['outside'],
            opts: ['outside', 'inside', 'public', 'global'],
            why: 'Inside and outside are the only two sides NAT knows. Global is a word for addresses, not interfaces.' },
          { t: 'code', q: 'PC2, at 192.168.10.11, runs a page for the public. On R1, make `g0/0.10` the inside interface and `g0/2` the outside one, and swap PC2’s address for 203.0.113.3 for good.', starter: ``, setup: RS3_NAT,
            verify: '@WEB ping 203.0.113.3', goalNote: 'From WEB, `ping 203.0.113.3` should then show',
            verifyMsg: 'WEB can’t reach PC2 at 203.0.113.3 yet. It needs the static translation, and `ip nat inside` and `ip nat outside` on the right interfaces.',
            hint: '`interface g0/0.10` and `ip nat inside`, `interface g0/2` and `ip nat outside`. Then, in configuration mode, `ip nat inside source static 192.168.10.11 203.0.113.3`.',
            sol: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/2\nip nat outside\nexit\nip nat inside source static 192.168.10.11 203.0.113.3\nend` }
        ]
      },
      {
        id: 'rs10l2', title: 'Many PCs, one address', blurb: 'PAT: everyone out through the router’s own address',
        steps: [
          { t: 'learn', h: 'One address to share',
            md: 'Static NAT needs a public address for each device, and the world ran out of spare IPv4 addresses years ago. Most offices have one, on the router.\n\nPAT, port address translation, lets every PC share it. R1 tells their conversations apart by port number, and gives one a number of its own if two would clash. It’s what almost every home router does.' },
          { t: 'learn', h: 'Who gets translated', setup: RS3_NAT,
            md: 'PAT needs to know which inside addresses to translate, and a standard list tells it. This list isn’t on any interface, so it filters nothing: it only picks out the staff’s and the guests’ networks.',
            code: 'enable\nconfigure terminal\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\ndo show access-lists' },
          { t: 'learn', h: 'Overload', setup: RS3_NAT + RS3_LIST1 + RS3_SIDES,
            md: '`ip nat inside source list 1 interface g0/2 overload` says: anything list 1 permits goes out from `g0/2`’s own address, 203.0.113.2, shared. `overload` is what lets them share it.\n\nThe sides are marked already, with both VLANs’ subinterfaces inside.',
            code: 'enable\nconfigure terminal\nip nat inside source list 1 interface g0/2 overload\nend\nshow run | include nat' },
          { t: 'learn', h: 'Out, and back', setup: RS3_NAT + RS3_PAT + '\n@console PC1',
            md: 'PC1 reaches WEB at last. The first two are lost while R1 and then the provider’s router ask which card has the next address.',
            code: 'ping 198.51.100.10' },
          { t: 'choice', q: 'What does `overload` add to `ip nat inside source list 1 interface g0/2`?',
            opts: ['Many inside addresses can share the one outside address', 'The router drops packets when the link gets too busy', 'Every inside address gets a public address of its own', 'Translations are kept for good, and never time out'], a: 0,
            why: 'Without `overload`, each inside address needs a public one of its own. With it, port numbers keep the conversations apart.' },
          { t: 'learn', h: 'Told apart by number', setup: RS3_NAT + RS3_PAT + '\n@ping PC1 198.51.100.10\n@ping PC2 198.51.100.10\n@console R1',
            md: 'PC1 and PC2 have both pinged WEB, and Windows gives every ping the identifier 1. Both went out from 203.0.113.2, so R1 gave PC2’s another number that was free, here 0, and swaps it back when WEB answers. That’s how one address carries thousands of conversations at once.',
            code: 'enable\nshow ip nat translations' },
          { t: 'learn', h: 'Left out', oops: true, setup: RS3_NAT + '\naccess-list 1 permit 192.168.10.0 0.0.0.255' + RS3_SIDES + '\nip nat inside source list 1 interface g0/2 overload\n@console PC3',
            md: 'Here list 1 permits only the staff network. PC3 is a guest, so its pings go out with their private address, and the answers never come back.\n\nWhen NAT works for some PCs and not others, check the list, and check that each of their interfaces has `ip nat inside`.',
            code: 'ping 198.51.100.10' },
          { t: 'learn', h: 'A pool of addresses', setup: RS3_NAT + RS3_LIST1 + RS3_SIDES,
            md: 'Dynamic NAT lends each inside address a public one of its own, from a pool, for as long as it’s in use. These four addresses can serve four PCs at once, and a fifth has to wait.\n\nWith so few public addresses to go round, offices use overload; a pool without it is rare now.',
            code: 'enable\nconfigure terminal\nip nat pool PUBLIC 203.0.113.3 203.0.113.6 netmask 255.255.255.248\nip nat inside source list 1 pool PUBLIC\nend\nshow run | include nat' },
          { t: 'choice', q: 'An office has one public address, on its router’s `g0/2`. Which line suits it?', mono: true,
            opts: ['`ip nat inside source list 1 interface g0/2 overload`', '`ip nat inside source static 192.168.10.10 203.0.113.2`', '`ip nat inside source list 1 pool PUBLIC`', '`ip nat outside source list 1 interface g0/2`'], a: 0,
            why: 'With one address, only PAT lets every PC out. A static translation would give it to one PC, and a pool needs more addresses than there are.' },
          { t: 'code', q: 'Let every PC out to the internet through R1’s own address. Make standard list 1, permitting 192.168.10.0/24 and 192.168.20.0/24. Make `g0/0.10` and `g0/0.20` inside and `g0/2` outside, and overload `g0/2`’s address for everything list 1 permits.', starter: ``, setup: RS3_NAT,
            verify: '@PC1 ping 198.51.100.10\n@PC3 ping 198.51.100.10', goalNote: 'PC1, then PC3, should then reach WEB',
            verifyMsg: 'PC1 and PC3 can’t both reach WEB yet. Check list 1, `ip nat inside` on both subinterfaces, `ip nat outside` on `g0/2`, and the overload line.',
            hint: '`access-list 1 permit` for each network. `ip nat inside` inside `g0/0.10` and `g0/0.20`, and `ip nat outside` inside `g0/2`. Then `ip nat inside source list 1 interface g0/2 overload`.',
            sol: `enable\nconfigure terminal\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\nip nat inside source list 1 interface g0/2 overload\nend` }
        ]
      },
      {
        id: 'rs10l3', title: 'Build: the office on the internet', blurb: 'Three stages: the sides, the sharing, then a page for the public', build: true,
        steps: [
          { t: 'learn', h: 'Every PC, out', fig: 'rs-nat', setup: RS3_NAT,
            md: 'R1 routes for both VLANs and has its link to the provider, with 203.0.113.2 on `g0/2` and 203.0.113.3 to .6 spare. No PC reaches the internet yet. By the end, every PC will, through R1’s own address, and PC2’s booking page will have a public address of its own.\n\nThis build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS3_NAT, starter: ``,
            q: 'Stage 1. Mark the sides: `g0/0.10` and `g0/0.20` inside, and `g0/2` outside. Then make standard list 1, permitting 192.168.10.0/24 and 192.168.20.0/24.',
            nudge: 'The sides are set inside each interface. The list is made in configuration mode, a line for each network.',
            hint: '`interface g0/0.10`, `ip nat inside`, the same for `g0/0.20`, then `interface g0/2` and `ip nat outside`. `exit`, then `access-list 1 permit 192.168.10.0 0.0.0.255` and the same for 192.168.20.0.',
            sol: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255` },
          { t: 'code', setup: RS3_NAT, carry: true,
            q: 'Stage 2. Overload `g0/2`’s address for everything list 1 permits. Then save.',
            starter: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\n`,
            verify: '@PC3 ping 198.51.100.10', goalNote: 'PC3 should then reach WEB',
            verifyMsg: 'PC3 can’t reach WEB yet: everything list 1 permits should go out from `g0/2`’s address, with `overload`.',
            nudge: 'One line, in configuration mode, names the list, the interface whose address is shared, and `overload`.',
            hint: '`ip nat inside source list 1 interface g0/2 overload`, then `end` and `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend\ncopy running-config startup-config` },
          { t: 'code', setup: RS3_NAT, carry: true, show: true,
            q: 'Stage 3. PC2’s booking page needs a public address of its own: swap 192.168.10.11 for 203.0.113.3 for good. Save again, and show the translations.',
            starter: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend\ncopy running-config startup-config\n`,
            nudge: 'A static translation, in configuration mode. Then save from `#` and show what R1 swaps.',
            hint: '`configure terminal`, `ip nat inside source static 192.168.10.11 203.0.113.3`, `end`, `copy running-config startup-config`, then `show ip nat translations`.',
            sol: `enable\nconfigure terminal\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside\nexit\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend\ncopy running-config startup-config\nconfigure terminal\nip nat inside source static 192.168.10.11 203.0.113.3\nend\ncopy running-config startup-config\nshow ip nat translations`,
            why: 'Every PC now reaches the internet through one shared address, and PC2’s page can be reached from outside at an address of its own. The next unit turns from the router to the switch, and the ways in that it leaves open.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'rs11', title: 'Guarding the switch',
    lessons: [
      {
        id: 'rs11l1', title: 'Port security', blurb: 'Each port takes only the cards it knows',
        steps: [
          { t: 'learn', h: 'Anyone can plug in', setup: RS3_PS,
            md: 'A socket in the wall is a way into the network. Anyone who unplugs a PC and plugs in a laptop is on the office network at once, and the switch learns the laptop’s card like any other.\n\nPort security limits a port to the cards it knows. These are the cards S1 has learnt: a PC on each of ports 1 to 4.',
            code: 'enable\nshow mac address-table' },
          { t: 'learn', h: 'Not on a port that bargains', oops: true, setup: RS3_PS,
            md: 'Port security only goes on a port that has been set as an access port (or a trunk). A port left as it came bargains over trunking, as you saw in Level 2, so the switch refuses. After `switchport mode access`, the same command is taken.',
            code: 'enable\nconfigure terminal\ninterface fa0/1\nswitchport port-security\nswitchport mode access\nswitchport port-security' },
          { t: 'learn', h: 'What it knows', setup: RS3_PS + '\ninterface fa0/1\nswitchport mode access\nswitchport port-security',
            md: 'With nothing else said, a secure port takes one card, the first it hears, and its violation mode is shutdown. PC1 was heard straight away: Total MAC Addresses is 1, and Last Source Address is PC1’s card, in VLAN 1.\n\nA card learnt like this is forgotten if the port goes down. Then whoever plugs in first is the one it knows.',
            code: 'enable\nshow port-security interface fa0/1' },
          { t: 'choice', q: 'Port security is on, with nothing else set. How many cards will the port take?',
            opts: ['One: the first it hears', 'Two: a PC and a phone', 'As many as fit in the table', 'None until they’re typed in'], a: 0,
            why: '`switchport port-security maximum` raises it, for a port with a phone and a PC behind it, say. One is the default.' },
          { t: 'learn', h: 'Sticky', setup: RS3_PS + '\ninterface fa0/1\nswitchport mode access\nswitchport port-security',
            md: '`switchport port-security mac-address sticky` writes each card the port learns into the running configuration, where it stays, and a save keeps it like any other setting. PC1’s card is there now, in black and white.',
            code: 'enable\nconfigure terminal\ninterface fa0/1\nswitchport port-security mac-address sticky\ndo show run | section FastEthernet0/1$' },
          { t: 'learn', h: 'A stranger', fig: 'rs-secure', setup: RS3_STRANGER,
            md: 'Ports 1 to 4 have port security, with sticky cards. Someone has unplugged PC2 and plugged a laptop into `fa0/2`. Its card isn’t the one the port knows, and the port has room for one, so that’s a violation.\n\nIn shutdown mode the switch shuts the port: it’s err-disabled, and Port Status says Secure-shutdown. The laptop gets nowhere, and nor would PC2 now. At the console, the switch said so as it happened, with `%PM-4-ERR_DISABLE` and `%PORT_SECURITY-2-PSECURE_VIOLATION`.',
            code: 'enable\nshow port-security interface fa0/2\nshow interfaces fa0/2 | include line' },
          { t: 'choice', q: 'Which violation mode drops a stranger’s frames and counts them, but leaves the port working for the card it knows?',
            opts: ['`restrict`', '`protect`', '`shutdown`', '`sticky`'], a: 0, mono: true,
            why: '`protect` drops them too, without counting or a word. `shutdown`, the default, err-disables the port. `sticky` isn’t a violation mode: it’s how cards are remembered.' },
          { t: 'learn', h: 'Bringing a port back', setup: RS3_STRANGER + '\n@unplug LAPTOP fa0\n@cable PC2 fa0 S1 fa0/2',
            md: 'The laptop has gone, and PC2 is back. An err-disabled port stays down until someone deals with it, unless the switch has been told to try again by itself. Inside the port, type `shutdown`, then `no shutdown`. It comes back up, hears PC2’s card, which it knows, and carries on.\n\nBring a port back before the stranger has gone, and it shuts again at once.',
            code: 'enable\nconfigure terminal\ninterface fa0/2\nshutdown\nno shutdown' },
          { t: 'blank', q: 'Remember the cards a port learns', code: `switchport port-security ___ sticky`, gaps: ['mac-address'],
            opts: ['mac-address', 'maximum', 'violation', 'learn'],
            why: 'Cards are MAC addresses, and `sticky` writes the ones learnt into the settings. `maximum` and `violation` set how many, and what a stranger causes.' },
          { t: 'code', q: 'Lock ports `fa0/1` to `fa0/4` of S1 to the PCs on them now. Make them access ports, turn on port security, and have them remember the cards they learn. Then save.', starter: ``, setup: RS3_PS,
            hint: '`interface range fa0/1 - 4`, then `switchport mode access`, `switchport port-security` and `switchport port-security mac-address sticky`. `end`, then `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky\nend\ncopy running-config startup-config` }
        ]
      },
      {
        id: 'rs11l2', title: 'Other doors to close', blurb: 'Spare ports, trunk bargaining, and a DHCP server that isn’t yours',
        steps: [
          { t: 'learn', h: 'Ports nobody uses', setup: RS3_PS,
            md: 'Ports 5 to 8 have nothing plugged in, and they’re live, in VLAN 1 with everything else. Close them: put them in a VLAN that nothing uses and nothing routes to, and shut them down. Anyone who plugs in there gets nothing, and a port switched back on by mistake still leads nowhere.',
            code: 'enable\nconfigure terminal\nvlan 999\nname UNUSED\ninterface range fa0/5 - 8\nswitchport mode access\nswitchport access vlan 999\nshutdown\nend\nshow vlan brief' },
          { t: 'learn', h: 'A port that bargains', setup: RS3_PS + '\n@cable S1 g0/2 S2 g0/2\n@on S2\nhostname S2\ninterface g0/2\nswitchport mode trunk\n@console S1',
            md: 'A port left as it came bargains over trunking, as in Level 2: if the far end asks, it becomes a trunk. A laptop can ask, and then it’s on a trunk, with every VLAN on the switch. That’s called switch spoofing.\n\nTwo settings close it: `switchport mode access` on every port meant for a device, which then never becomes a trunk, and `switchport nonegotiate` on trunks, so that they stop bargaining altogether.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nswitchport mode trunk\nswitchport nonegotiate\nend\nshow interfaces trunk' },
          { t: 'choice', q: 'Why set `switchport mode access` on a port for a PC, when the PC works without it?',
            opts: ['So the port can never be talked into becoming a trunk', 'So the PC gets its address from the right DHCP server', 'So the port can carry more than one VLAN at once', 'So the switch learns the PC’s card more quickly'], a: 0,
            why: 'A port left to bargain becomes a trunk for whatever asks. An access port carries one VLAN, whatever is plugged in.' },
          { t: 'learn', h: 'A DHCP server that isn’t yours', oops: true, setup: RS3_SNOOP + '\n@console PC1',
            md: 'Someone has plugged a router from home into `fa0/5`, and it hands out addresses too, with itself as everyone’s gateway. PC1 asks, and the home router answers first: PC1’s gateway is now 192.168.1.254, so everything it sends beyond the office goes through a box nobody here controls.\n\nDone on purpose, that’s an attack. Done by mistake, it still breaks the office.',
            code: 'ipconfig /renew' },
          { t: 'learn', h: 'DHCP snooping', setup: RS3_SNOOP,
            md: 'DHCP snooping has the switch check DHCP. `ip dhcp snooping` turns it on, and `ip dhcp snooping vlan 1` says which VLANs to watch. From then on, a DHCP server’s answers may only come in by a trusted port, and every port is untrusted until it’s told.\n\n`ip dhcp snooping trust` goes on the port towards the real server: here `g0/1`, to R1.',
            code: 'enable\nconfigure terminal\nip dhcp snooping\nip dhcp snooping vlan 1\ninterface g0/1\nip dhcp snooping trust\nend' },
          { t: 'learn', h: 'Nobody answers now', oops: true, setup: RS3_SNOOP + '\nip dhcp snooping\nip dhcp snooping vlan 1\ninterface g0/1\nip dhcp snooping trust\n@console PC1',
            md: 'The home router is shut out, but R1 doesn’t answer either. A snooping switch adds a note to each request, called option 82, saying which port it came in by. A router acting as the DHCP server drops a request that carries the note without having come through a relay, as these haven’t.\n\nOn the switch, `no ip dhcp snooping information option` stops it adding the note.',
            code: 'ipconfig /renew' },
          { t: 'learn', h: 'Snooping, working', setup: RS3_SNOOPED + '\n@console PC1',
            md: 'With the note turned off, PC1 asks again, and the answer is R1’s: 192.168.1.10, with R1 as the gateway.',
            code: 'ipconfig /renew' },
          { t: 'learn', h: 'What the switch saw', setup: RS3_SNOOPED,
            md: 'The switch keeps every lease it lets through: which card has which address, on which port and in which VLAN. Dynamic ARP inspection, another protection, checks this table to catch a PC that claims an address that isn’t its own.',
            code: 'enable\nshow ip dhcp snooping binding' },
          { t: 'choice', q: 'Which port should DHCP snooping trust?',
            opts: ['The one towards the real DHCP server', 'Every port with a PC plugged into it', 'Every port in the VLANs being watched', 'None: a trusted port lets attackers in'], a: 0,
            why: 'Answers may only come in by a trusted port, so trust the way to the real server and nothing else.' },
          { t: 'code', q: 'Protect VLAN 1 on S1 from the home router. Turn DHCP snooping on for VLAN 1, stop the switch adding option 82, and trust `g0/1`, the port to R1.', starter: ``, setup: RS3_SNOOP,
            verify: '@PC1 ipconfig /renew', goalNote: 'PC1 should then be given this',
            verifyMsg: 'PC1 isn’t getting its address from R1 yet. Snooping needs to be on for VLAN 1, `g0/1` trusted, and option 82 turned off.',
            hint: '`ip dhcp snooping`, `ip dhcp snooping vlan 1` and `no ip dhcp snooping information option` in configuration mode. Then `interface g0/1` and `ip dhcp snooping trust`.',
            sol: `enable\nconfigure terminal\nip dhcp snooping\nip dhcp snooping vlan 1\nno ip dhcp snooping information option\ninterface g0/1\nip dhcp snooping trust\nend` }
        ]
      },
      {
        id: 'rs11l3', title: 'Build: a switch with its doors shut', blurb: 'Three stages: the PCs’ ports, the spare ones, then DHCP', build: true,
        steps: [
          { t: 'learn', h: 'Before it goes live', setup: RS3_LOCK,
            md: 'S1 has PC1 to PC4 on its first four ports, which get their addresses from R1, and nothing on ports 5 to 8. By the end, the PCs’ ports will take only their own PCs, the spare ports will lead nowhere, and only R1’s DHCP answers will get through.\n\nThis build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS3_LOCK, starter: ``,
            q: 'Stage 1. Make `fa0/1` to `fa0/4` access ports, with port security that remembers the cards it learns.',
            nudge: 'A range of ports, set as access ports first, then port security and sticky learning.',
            hint: '`interface range fa0/1 - 4`, `switchport mode access`, `switchport port-security`, then `switchport port-security mac-address sticky`.',
            sol: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky` },
          { t: 'code', setup: RS3_LOCK, carry: true,
            q: 'Stage 2. Make VLAN 999, called UNUSED. Put `fa0/5` to `fa0/8` in it as access ports, and shut them down.',
            starter: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky\n`,
            nudge: 'The VLAN first, with its name. Then the range of spare ports, their VLAN, and `shutdown`.',
            hint: '`vlan 999`, `name UNUSED`, then `interface range fa0/5 - 8`, `switchport mode access`, `switchport access vlan 999` and `shutdown`.',
            sol: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky\nvlan 999\nname UNUSED\ninterface range fa0/5 - 8\nswitchport mode access\nswitchport access vlan 999\nshutdown` },
          { t: 'code', setup: RS3_LOCK, carry: true,
            q: 'Stage 3. Turn DHCP snooping on for VLAN 1, without option 82, and trust `g0/1`, the port to R1. Then save.',
            starter: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky\nvlan 999\nname UNUSED\ninterface range fa0/5 - 8\nswitchport mode access\nswitchport access vlan 999\nshutdown\n`,
            verify: '@PC1 ipconfig /renew', goalNote: 'PC1 should then be given this',
            verifyMsg: 'PC1 isn’t getting its address from R1. Check that snooping is on for VLAN 1, that `g0/1` is trusted, and that option 82 is off.',
            nudge: 'Three lines in configuration mode, one inside `g0/1`, and a save from `#`.',
            hint: '`ip dhcp snooping`, `ip dhcp snooping vlan 1`, `no ip dhcp snooping information option`, then `interface g0/1` and `ip dhcp snooping trust`. `end` and `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky\nvlan 999\nname UNUSED\ninterface range fa0/5 - 8\nswitchport mode access\nswitchport access vlan 999\nshutdown\nexit\nip dhcp snooping\nip dhcp snooping vlan 1\nno ip dhcp snooping information option\ninterface g0/1\nip dhcp snooping trust\nend\ncopy running-config startup-config`,
            why: 'Every port on S1 is now accounted for: the PCs’ ports know their PCs, the spare ones lead nowhere, and only R1 can hand out addresses. The last unit keeps the network standing when there’s more than one way through it.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'rs12', title: 'Loops, and links that share',
    lessons: [
      {
        id: 'rs12l1', title: 'Spanning tree', blurb: 'Two cables between two switches, and one way through',
        steps: [
          { t: 'learn', h: 'A spare cable makes a loop', fig: 'rs-loop', setup: RS3_LOOP + '\n@console PC1',
            md: 'S1 and S2 are joined twice now: by `g0/2`, and by a second cable on `fa0/8`, so that one can carry on if the other fails. PC1, on S1, reaches PC5, on S2.\n\nThat works because spanning tree, which every switch runs unless told not to, keeps one of the two cables idle.',
            code: 'ping 192.168.1.20' },
          { t: 'learn', h: 'Why loops are deadly', oops: true, setup: RS3_LOOP + '\nno spanning-tree vlan 1\n@console S1',
            md: 'An Ethernet frame carries no count of how far it has come, so nothing stops it going round a loop for ever. A broadcast goes out by both cables, comes back by the other, and goes out again, copied each time. Within seconds the links are full: a broadcast storm, and the network stops.\n\nHere spanning tree is already off on S2, for VLAN 1, and now it goes off on S1. S1 at once sees a PC’s card arrive by two ports in turn, and says it’s flapping between them.',
            code: 'enable\nconfigure terminal\nno spanning-tree vlan 1' },
          { t: 'choice', q: 'A packet caught in a routing loop dies in the end. Why doesn’t an Ethernet frame caught in a loop?',
            opts: ['A frame has no count of hops that runs out, as a packet does', 'Switches send each broadcast out of only one port at a time', 'An Ethernet frame is too small to carry an address', 'The PCs on the loop answer every copy, which adds more'], a: 0,
            why: 'An IP packet has a time to live that each router counts down, so a looping packet dies. An Ethernet frame has nothing like it, so loops have to be prevented, not survived.' },
          { t: 'learn', h: 'The root bridge', setup: RS3_LOOP + '\n@console S1',
            md: 'Spanning tree starts by choosing one switch as the root bridge. Each switch sends messages called BPDUs with its bridge ID: a priority, 32768 unless changed, with the VLAN’s number added, then its own address. The lowest wins. Every priority here is the same, so the lowest address won, and that’s S1: This bridge is the root.\n\nEvery port of the root forwards: Desg FWD.',
            code: 'enable\nshow spanning-tree' },
          { t: 'learn', h: 'The way to the root', setup: RS3_LOOP + '\n@console S2',
            md: 'S2 keeps one way to the root, its root port: the one that costs least. A gigabit link costs 4 and a 100-megabit one 19, so `Gi0/2` is the root port. S2’s end of `fa0/8` is an alternate, Altn BLK: blocking, and dropping everything but BPDUs, until the root port fails.\n\nOn each link, the end nearer the root is the designated port, and it forwards.',
            code: 'enable\nshow spanning-tree' },
          { t: 'choice', q: 'On S2, why does `Fa0/8` block, and not `Gi0/2`?',
            opts: ['`Gi0/2` is the cheaper way to the root, at a cost of 4, not 19', '`Fa0/8` has the higher number, and the higher number always blocks', 'S2 is the root bridge, so its slowest link is the one that blocks', '`Fa0/8` faces another switch, and only ports to PCs can forward'], a: 0,
            why: 'Each switch keeps its cheapest way to the root. Port numbers only decide between two ways that cost the same.' },
          { t: 'learn', h: 'Choosing the root', setup: RS3_LOOP + '\n@console S2',
            md: 'Leave it to the addresses, and the oldest, slowest switch may become the root, with everything flowing through it. Choose it yourself. `spanning-tree vlan 1 root primary` lowers this switch’s priority for VLAN 1 to 24576, or lower if that wouldn’t win, and S2 is the root now. S1 blocks its end of `fa0/8` instead.\n\n`root secondary` sets 28672, for a switch to take over if the root fails.',
            code: 'enable\nconfigure terminal\nspanning-tree vlan 1 root primary\nend\nshow spanning-tree' },
          { t: 'learn', h: 'Not just any number', oops: true, setup: RS3_LOOP + '\n@console S2',
            md: '`spanning-tree vlan 1 priority` sets the priority directly. It has to be a multiple of 4096, because the rest of the number holds the VLAN, and the switch lists the values it takes.',
            code: 'enable\nconfigure terminal\nspanning-tree vlan 1 priority 5000' },
          { t: 'type', q: 'Type the command that shows the root, and each port’s role and state, for every VLAN.', answers: ['show spanning-tree', 'sh spanning-tree', 'show span', 'sh span', 'sh spa', 'show spa'],
            why: 'Read it from the top: who the root is, then this switch’s ID, then each port’s role (Root, Desg, Altn) and state (FWD or BLK).' },
          { t: 'code', q: 'Make S2 the root bridge for VLAN 1, with a priority of 4096, low enough that no new switch takes over by mistake. Then show the spanning tree.', starter: ``, setup: RS3_LOOP + '\n@console S2', show: true,
            hint: '`spanning-tree vlan 1 priority 4096` in configuration mode, then `end` and `show spanning-tree`.',
            sol: `enable\nconfigure terminal\nspanning-tree vlan 1 priority 4096\nend\nshow spanning-tree` }
        ]
      },
      {
        id: 'rs12l2', title: 'Edge ports and EtherChannel', blurb: 'Quicker where it’s safe, and two cables as one',
        steps: [
          { t: 'learn', h: 'PortFast', setup: RS3_LOOP + '\n@console S1',
            md: 'When a port comes up, spanning tree makes it wait while it listens for BPDUs and then learns addresses: 15 seconds each, the Forward Delay that `show spanning-tree` shows. A PC that asks for an address in that time hears nothing, and gives up.\n\nA port with one device on it can’t make a loop, so `spanning-tree portfast` lets it forward at once. The switch warns that it’s only for ports like that.',
            code: 'enable\nconfigure terminal\ninterface fa0/1\nspanning-tree portfast' },
          { t: 'learn', h: 'BPDU guard', oops: true, setup: RS3_LOOP + '\n@console S1',
            md: 'A port for a PC should never hear a BPDU: one would mean a switch had been plugged in. `spanning-tree bpduguard enable` err-disables a port the moment one arrives, and it belongs beside PortFast.\n\nHere it has gone on `fa0/8` by mistake, the link to S2, and the link goes down at once. Bringing it back means taking BPDU guard off, then `shutdown` and `no shutdown`.',
            code: 'enable\nconfigure terminal\ninterface fa0/8\nspanning-tree bpduguard enable' },
          { t: 'choice', q: 'A switch is plugged into a port with BPDU guard. What happens?',
            opts: ['The port is err-disabled, and the switch gets nothing', 'The port blocks until spanning tree has settled down', 'The new switch becomes the root bridge straight away', 'The new switch is sent a warning, and carries on'], a: 0,
            why: 'BPDU guard doesn’t wait to see what the switch will do. It shuts the port, and someone has to bring it back.' },
          { t: 'learn', h: 'Rapid PVST+', setup: RS3_LOOP + '\nspanning-tree mode rapid-pvst\n@console S1',
            md: 'The spanning tree so far is PVST+: a tree for each VLAN, worked out the way the first standard, 802.1D, did it. When a link fails, it can take 30 to 50 seconds to find another way: the timers in `show spanning-tree` allow up to 20 for the old way to age out, then 15 to listen and 15 to learn. Rapid PVST+ follows the newer rapid standard, 802.1w, and moves to an alternate port in a second or two.\n\nSet it on every switch with `spanning-tree mode rapid-pvst`. S2 already runs it; this is S1. `show spanning-tree` then says `rstp`.',
            code: 'enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nend\nshow spanning-tree | include protocol' },
          { t: 'learn', h: 'Two cables, one idle', fig: 'rs-channel', setup: RS3_EC + '\n@console S2',
            md: 'Now S1 and S2 are joined by two 100-megabit cables, `fa0/7` and `fa0/8`. Spanning tree blocks one of them, so half the bandwidth between the switches sits idle.\n\nEtherChannel bundles links between the same two switches into one, called a Port-channel. Spanning tree sees one link, nothing is blocked, and traffic is spread over both cables. If one fails, the other carries on, and spanning tree doesn’t have to change a thing.',
            code: 'enable\nshow spanning-tree | begin Interface' },
          { t: 'learn', h: 'A channel', setup: RS3_EC + '\n@on S1' + RS3_EC_A + '\n@console S2',
            md: '`channel-group 1 mode active` puts the ports in channel group 1, and makes `interface Port-channel1` for it. `active` means LACP, the standard way for two switches to agree on a bundle, asking the far end. S1’s ports already do.\n\nWhen the two ends agree, Port-channel1 comes up, and each port shows `P`, bundled. Spanning tree now sees `Po1` where the two ports were.',
            code: 'enable\nconfigure terminal\ninterface range fa0/7 - 8\nchannel-group 1 mode active\nend\nshow etherchannel summary | begin Group' },
          { t: 'learn', h: 'Two that only answer', oops: true, setup: RS3_EC + '\n@on S1\ninterface range fa0/7 - 8\nchannel-group 1 mode passive\n@console S2',
            md: '`passive` is LACP too, but only answering. Here both ends are passive, so neither asks, and nothing is bundled: each port shows `I`, stand-alone, and Port-channel1 is down, `SD`. Spanning tree blocks one of the cables again.\n\nAt least one end has to be active.',
            code: 'enable\nconfigure terminal\ninterface range fa0/7 - 8\nchannel-group 1 mode passive\nend\nshow etherchannel summary | begin Group' },
          { t: 'choice', q: 'S1’s ports are in `channel-group 1 mode passive`. Which mode on S2 makes a channel?',
            opts: ['`active`', '`passive`', '`desirable`', '`auto`'], a: 0, mono: true,
            why: 'LACP needs at least one end active. `desirable` and `auto` are PAgP, Cisco’s older way, which doesn’t speak to LACP.' },
          { t: 'order', q: 'Put these in order, to bundle two ports with LACP.',
            lines: ['configure terminal', 'interface range fa0/7 - 8', 'channel-group 1 mode active', 'end', 'show etherchannel summary'],
            why: 'Both ports go into the group together, with a range, and the summary shows whether they’re bundled.' },
          { t: 'code', q: 'S1’s `fa0/7` and `fa0/8` are in channel group 1, in mode active. On S2, bundle its `fa0/7` and `fa0/8` into channel group 1, asking with LACP, then show the summary.', starter: ``, setup: RS3_EC + '\n@on S1' + RS3_EC_A + '\n@console S2', show: true,
            hint: '`interface range fa0/7 - 8`, then `channel-group 1 mode active`. `end`, then `show etherchannel summary`.',
            sol: `enable\nconfigure terminal\ninterface range fa0/7 - 8\nchannel-group 1 mode active\nend\nshow etherchannel summary` }
        ]
      },
      {
        id: 'rs12l3', title: 'Build: two switches you can rely on', blurb: 'Three stages: the root, the channel, then the edge ports', build: true,
        steps: [
          { t: 'learn', h: 'Two switches, two cables', fig: 'rs-channel', setup: RS3_TWO,
            md: 'S1 and S2 are joined by `fa0/7` and `fa0/8`. S2 is ready: it runs Rapid PVST+, and its two ports are in channel group 1, in mode active. S1, with PC1 to PC4 on its first four ports, is as it came. By the end, S1 will be the root, the two cables will be one channel, and the PCs’ ports will be edge ports.\n\nThis build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS3_TWO, starter: ``,
            q: 'Stage 1. Run Rapid PVST+, as S2 does, and make S1 the root bridge for VLAN 1 with `root primary`.',
            nudge: 'Both are spanning-tree commands in configuration mode: one for the mode, one for VLAN 1.',
            hint: '`spanning-tree mode rapid-pvst`, then `spanning-tree vlan 1 root primary`.',
            sol: `enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nspanning-tree vlan 1 root primary` },
          { t: 'code', setup: RS3_TWO, carry: true, show: true,
            q: 'Stage 2. Bundle `fa0/7` and `fa0/8` into channel group 1, with LACP asking (active), as S2’s are. Then show the summary.',
            starter: `enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nspanning-tree vlan 1 root primary\n`,
            nudge: 'Both ports at once, with a range, into group 1 in the mode that asks.',
            hint: '`interface range fa0/7 - 8`, `channel-group 1 mode active`, then `end` and `show etherchannel summary`.',
            sol: `enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nspanning-tree vlan 1 root primary\ninterface range fa0/7 - 8\nchannel-group 1 mode active\nend\nshow etherchannel summary` },
          { t: 'code', setup: RS3_TWO, carry: true,
            q: 'Stage 3. Make `fa0/1` to `fa0/4`, where the PCs are, access ports with PortFast and BPDU guard. Then save.',
            starter: `enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nspanning-tree vlan 1 root primary\ninterface range fa0/7 - 8\nchannel-group 1 mode active\nend\nshow etherchannel summary\n`,
            nudge: 'PortFast only works on a port that isn’t trunking, so make them access ports first. BPDU guard goes beside it.',
            hint: '`configure terminal`, `interface range fa0/1 - 4`, `switchport mode access`, `spanning-tree portfast`, `spanning-tree bpduguard enable`, then `end` and `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\nspanning-tree mode rapid-pvst\nspanning-tree vlan 1 root primary\ninterface range fa0/7 - 8\nchannel-group 1 mode active\nend\nshow etherchannel summary\nconfigure terminal\ninterface range fa0/1 - 4\nswitchport mode access\nspanning-tree portfast\nspanning-tree bpduguard enable\nend\ncopy running-config startup-config`,
            why: 'That completes Level 3. The network now has rules for who goes where, a way out to the internet, switch ports that only take what they should, and links that can fail without a loop or an outage. Level 4 hands the routes themselves over to the routers, with OSPF, and adds IPv6.' }
        ]
      }
    ]
  }
);
