/* Routers and switches, Level 2 (units rs5 to rs8): one network out of several devices. Trunks between switches, a router between
   VLANs on one port, static and default routes to a second router and an internet provider, DHCP from the router and from further
   away, and working from one console on every device: ssh -l to another device and exit back, and finding neighbours with CDP and
   LLDP. The practice office grows with set-up directions from sim-rs.js: @cable, @router, @pc, @ip and @dhcp. As in Level 1, tasks
   are judged on where every device's settings end up, and an SSH task also on which device the console finishes on. */
var RS2_VL = 'vlan 10\nname STAFF\nvlan 20\nname GUESTS';
/* Two switches cabled g0/2 to g0/2. On S1, PC1 and PC2 in VLAN 10 and PC3 and PC4 in VLAN 20; on S2, PC5 in VLAN 10 and a new PC6 in
   VLAN 20. All six share 192.168.1.0/24, so only the VLANs keep them apart. The last @on is S2, so lines added after this are S2's. */
var RS2_TWO = '@cable S1 g0/2 S2 g0/2\n@ip PC5 192.168.1.20/24 192.168.1.1\n@pc PC6 192.168.1.21/24 192.168.1.1\n@cable PC6 fa0 S2 fa0/2\n' +
  '@on S1\nhostname S1\n' + RS2_VL + '\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\n' +
  '@on S2\nhostname S2\n' + RS2_VL + '\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20';
var RS2_T = '\ninterface g0/2\nswitchport mode trunk';
var RS2_T99 = RS2_T + '\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99';
/* Each VLAN a network of its own: staff 192.168.10.0/24, guests 192.168.20.0/24. S1's g0/1, to the router, is a trunk in RS2_S1. */
var RS2_ADDR = '@ip PC1 192.168.10.10/24 192.168.10.1\n@ip PC2 192.168.10.11/24 192.168.10.1\n@ip PC3 192.168.20.10/24 192.168.20.1\n@ip PC4 192.168.20.11/24 192.168.20.1\n';
var RS2_S1A = '@on S1\nhostname S1\n' + RS2_VL + '\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\n';
var RS2_S1 = RS2_S1A + 'interface g0/1\nswitchport mode trunk\n';
var RS2_SUBS = '\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0';
/* For the build: S1 done, with a trunk on g0/2 (native VLAN 99, carrying 10, 20 and 99), and S2 as it came, with the console on it. */
var RS2_NEW = '@cable S1 g0/2 S2 g0/2\n@ip PC5 192.168.1.20/24 192.168.1.1\n@pc PC6 192.168.1.21/24 192.168.1.1\n@cable PC6 fa0 S2 fa0/2\n' + RS2_S1A + 'interface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\n@on S2';
var RS2_STICK0 = RS2_ADDR + RS2_S1 + '@on R1\nhostname R1';
var RS2_STICK = RS2_STICK0 + RS2_SUBS;
/* A branch: R2 joined to R1's g0/2 by 10.0.0.0/30, with PC6 on R2's g0/1 in 192.168.3.0/24. PC1 to PC4 are on R1's g0/0, as in Level 1. */
var RS2_R2 = '@router R2\n@cable R1 g0/2 R2 g0/0\n@on R2\nhostname R2\ninterface g0/0\nip address 10.0.0.2 255.255.255.252\nno shutdown\n';
var RS2_BR = RS2_R2 + '@pc PC6 192.168.3.10/24 192.168.3.1\n@cable PC6 fa0 R2 g0/1\ninterface g0/1\nip address 192.168.3.1 255.255.255.0\nno shutdown\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown\n';
var RS2_ISP = '\n@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown\n@console R1';
var RS2_LAN = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown';
var RS2_POOL = '\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1';
/* DHCP from R2: R2 has the pool for R1's 192.168.1.0/24, and a route back to it. PC1 and PC2 ask for addresses. */
var RS2_RELAY0 = RS2_R2 + 'ip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool BRANCH\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1\n';
var RS2_R1REL = '@dhcp PC1 PC2\n@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown';
var RS2_RELAY = RS2_RELAY0 + 'ip route 192.168.1.0 255.255.255.0 10.0.0.1\n' + RS2_R1REL;
var RS2_RELAY2 = RS2_R2 + 'ip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp excluded-address 192.168.2.1 192.168.2.9\nip dhcp pool ROOM1\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\n' +
  'ip dhcp pool ROOM2\nnetwork 192.168.2.0 255.255.255.0\ndefault-router 192.168.2.1\nip route 192.168.1.0 255.255.255.0 10.0.0.1\nip route 192.168.2.0 255.255.255.0 10.0.0.1\n@dhcp PC1 PC5\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown';
/* Every device set up as Level 1 left them: S1 at 192.168.1.2 and S2 at 192.168.2.2, each with SSH, the user admin and an enable secret. */
var RS2_SSH = 'enable secret Teal4Door\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 15\nlogin local\ntransport input ssh';
var RS2_HOPR = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n';
var RS2_HOP1 = '@on S1\nhostname S1\nbanner motd #Authorised staff only#\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n' + RS2_SSH + '\n';
var RS2_HOP2 = '@on S2\nhostname S2\ninterface vlan 1\nip address 192.168.2.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.2.1\n';
var RS2_HOP = RS2_HOPR + RS2_HOP1 + RS2_HOP2 + RS2_SSH + '\n@console R1';
var RS2_SSH_IN = 'enable\nssh -l admin 192.168.1.2\nBlue7Kite';
COURSE_RS.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'rs5', title: 'Trunks between switches',
    lessons: [
      {
        id: 'rs5l1', title: 'Trunks', blurb: 'One cable that carries every VLAN',
        steps: [
          { t: 'learn', h: 'One VLAN, two switches', fig: 'rs-trunk', setup: RS2_TWO + '\n@console PC1',
            md: 'Staff now sit at both switches: PC1 and PC2 on S1, and PC5 on S2, all in VLAN 10. Guests are in VLAN 20 on both: PC3 and PC4, and a new PC6. A cable joins S1’s `g0/2` to S2’s `g0/2`.\n\nThe console is on PC1, and PC5 at 192.168.1.20 doesn’t answer. The cable between the switches is an ordinary port in VLAN 1, so VLAN 1 is all it carries.',
            code: 'ping 192.168.1.20' },
          { t: 'choice', q: 'Why not join the switches with one cable for VLAN 10 and another for VLAN 20?',
            opts: ['Every new VLAN would need another cable, and two more ports', 'A switch can’t have two cables to the same switch', 'VLAN 20’s traffic would leak into VLAN 10’s cable', 'Two cables would make the PCs’ addresses clash'], a: 0,
            why: 'It would work, for a while. A trunk does the same job on one cable however many VLANs there are, which is why networks with more than one switch use them.' },
          { t: 'learn', h: 'A trunk', setup: RS2_TWO + '\n@console S1',
            md: 'A trunk carries every VLAN on one cable. Each frame that crosses gets a tag: four bytes, put in by the switch that sends it, saying which VLAN it belongs to. The switch at the far end reads the tag, takes it off, and sends the frame to that VLAN’s ports. The tags follow a standard, IEEE 802.1Q, so every make of switch understands them.\n\n`switchport mode trunk` makes a port a trunk, and `show interfaces trunk` lists the trunks.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nswitchport mode trunk\nend\nshow interfaces trunk' },
          { t: 'learn', h: 'The other end agreed', setup: RS2_TWO + '\n@on S1' + RS2_T + '\n@console S2',
            md: 'This is S2, whose `g0/2` was left as it came. It’s a trunk too: a new switch’s port bargains, and becomes a trunk when the port at the other end is set as one. That’s why its Mode column says `auto` where S1’s says `on`.\n\nDon’t leave it to the bargain. Set both ends, so that nothing depends on how the other switch happens to be set.',
            code: 'enable\nshow interfaces trunk' },
          { t: 'choice', q: 'In `show interfaces trunk`, the Encapsulation column says `802.1q`. What is that?',
            opts: ['The standard for the VLAN tags the trunk adds', 'The speed of the link, in megabits a second', 'How many VLANs the trunk is carrying', 'The model of the switch at the far end'], a: 0,
            why: '802.1Q is the standard way to tag a frame with its VLAN, so a trunk between two makes of switch still works.' },
          { t: 'learn', h: 'Reading the four blocks', setup: RS2_TWO + RS2_T + '\n@on S1' + RS2_T + '\n@console S1',
            md: 'The first block says the port is trunking, and names its native VLAN, which the next lesson explains. The second lists the VLANs it may carry: `1-4094`, which is all of them. The third keeps those that exist on this switch: 1, 10 and 20. The last keeps those that are really getting through.\n\nWhen a VLAN that should cross is missing from the last line, that’s where to start looking.',
            code: 'enable\nshow interfaces trunk' },
          { t: 'learn', h: 'Seen from a PC', setup: RS2_TWO + RS2_T + '\n@on S1' + RS2_T + '\n@console PC1',
            md: 'With both ends set, VLAN 10 crosses, and PC1 reaches PC5 on the other switch.\n\nPC6 has an address on the same network, but it’s in VLAN 20, so it stays out of reach. A trunk keeps every VLAN apart, just as one switch does.',
            code: 'ping 192.168.1.20\nping 192.168.1.21' },
          { t: 'blank', q: 'Make the port a trunk', code: `switchport mode ___`, gaps: ['trunk'],
            opts: ['trunk', 'access', 'tagged', 'dot1q'],
            why: '`switchport mode access` is for one device in one VLAN. `switchport mode trunk` is for a link that carries every VLAN, usually to another switch or a router.' },
          { t: 'type', q: 'Type the command that lists a switch’s trunks.', answers: ['show interfaces trunk', 'sh interfaces trunk', 'show int trunk', 'sh int trunk', 'sh int tr', 'sh int tru'],
            why: 'It works at `>` as well as `#`. A port that isn’t trunking, or whose cable is out, isn’t listed at all.' },
          { t: 'code', q: 'S2’s `g0/2` is already a trunk. On S1, set `g0/2` as a trunk too, then list S1’s trunks.', starter: ``, setup: RS2_TWO + RS2_T + '\n@console S1', show: true,
            hint: '`interface g0/2`, then `switchport mode trunk`. Back at `#`, `show interfaces trunk`.',
            sol: `enable\nconfigure terminal\ninterface g0/2\nswitchport mode trunk\nend\nshow interfaces trunk` }
        ]
      },
      {
        id: 'rs5l2', title: 'The native VLAN and the allowed list', blurb: 'What crosses untagged, and what crosses at all',
        steps: [
          { t: 'learn', h: 'One VLAN without a tag', setup: RS2_TWO + RS2_T + '\nswitchport trunk native vlan 99\n@on S1' + RS2_T + '\nswitchport trunk native vlan 99\n@console S1',
            md: 'One VLAN crosses a trunk without a tag: the native VLAN, which is VLAN 1 unless you change it. A frame that arrives at a trunk with no tag is put in it.\n\nVLAN 1 is where every unused port starts, so as the native VLAN it lets stray traffic onto the trunk. The usual fix is a VLAN used for nothing else, such as 99. Both ends of this trunk have been set with `switchport trunk native vlan 99`, and the first block shows it.',
            code: 'enable\nshow interfaces trunk' },
          { t: 'choice', q: 'A frame with no tag arrives at a trunk. Which VLAN does it join?',
            opts: ['The trunk’s native VLAN', 'VLAN 1, however the trunk is set', 'None: untagged frames are dropped', 'The VLAN with the lowest number'], a: 0,
            why: 'The native VLAN is the one that travels untagged, both ways. That’s why both ends have to agree on which it is.' },
          { t: 'learn', h: 'Two ends that disagree', oops: true, setup: RS2_TWO + RS2_T + '\n@on S1' + RS2_T + '\n@console S1',
            md: 'Here S2’s end still has VLAN 1 as its native VLAN, and S1’s is changed to 99. Spanning tree, which guards against loops and comes in Level 3, blocks both VLANs on that link at once. CDP, which comes in Unit 8, reports the mismatch.\n\nNothing in VLAN 1 or 99 crosses now, though the other VLANs still do. The fix is to make the two ends agree, and when they do, spanning tree says it’s unblocking them.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nswitchport trunk native vlan 99' },
          { t: 'learn', h: 'Only the VLANs it needs', setup: RS2_TWO + RS2_T99 + '\n@on S1' + RS2_T + '\nswitchport trunk native vlan 99\n@console S1',
            md: 'A trunk carries every VLAN unless it’s told otherwise. `switchport trunk allowed vlan` names the only ones it may carry, which keeps a VLAN that has no business on the other switch off the cable. The native VLAN goes in the list too.\n\nThe third block leaves out 99, because VLAN 99 has never been made on this switch. Nothing travels in it, which is the point.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk' },
          { t: 'learn', h: 'A list replaces the list', oops: true, setup: RS2_TWO + RS2_T99 + '\n@on S1' + RS2_T99 + '\n@console S1',
            md: '`switchport trunk allowed vlan 30` doesn’t add VLAN 30 to the list. It replaces the list, and VLANs 10 and 20 stop crossing at once. On a busy network, that’s an outage.\n\nTo add a VLAN, say `add`, and to take one out, `remove`. Here the list is put right with `add`. VLAN 30 doesn’t exist yet, so it’s allowed but not active.',
            code: 'enable\nconfigure terminal\ninterface g0/2\nswitchport trunk allowed vlan 30\ndo show interfaces trunk | include Gi0/2\nswitchport trunk allowed vlan add 10,20,99\ndo show interfaces trunk | include Gi0/2' },
          { t: 'spot', q: 'This trunk carried VLANs 10, 20 and 99, and VLAN 40 was meant to join them. Which line cuts 10 and 20 off?',
            code: `interface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nswitchport trunk allowed vlan 40`, a: 5,
            why: 'Without `add`, the list is replaced, and only VLAN 40 crosses. `switchport trunk allowed vlan add 40` was what was meant.' },
          { t: 'order', q: 'Put these in order, to set up a trunk with the native VLAN 99 that carries only VLANs 10, 20 and 99.',
            lines: ['interface g0/2', 'switchport mode trunk', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 10,20,99'],
            why: 'The port first, then what kind of port it is, then its trunk settings. The native VLAN and the list could come either way round.' },
          { t: 'choice', q: 'Why move the native VLAN off VLAN 1?',
            opts: ['Unused ports start in VLAN 1, so stray traffic could ride the trunk', 'VLAN 1 can’t be carried on a trunk at all', 'A trunk is faster when every frame carries a tag', 'VLAN 1 is kept for the router, and can’t be shared'], a: 0,
            why: 'Anything untagged joins the native VLAN. Using one that nothing else is in keeps the trunk for the traffic you meant it for.' },
          { t: 'code', q: 'S2’s `g0/2` is a trunk with the native VLAN 99, carrying only VLANs 10, 20 and 99. Make S1’s `g0/2` match it, then list S1’s trunks.', starter: ``, setup: RS2_TWO + RS2_T99 + '\n@console S1', show: true,
            hint: 'Inside `interface g0/2`: `switchport mode trunk`, `switchport trunk native vlan 99`, and `switchport trunk allowed vlan 10,20,99`. Then `end` and `show interfaces trunk`.',
            sol: `enable\nconfigure terminal\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk` }
        ]
      },
      {
        id: 'rs5l3', title: 'Build: two switches, one set of VLANs', blurb: 'Three stages: VLANs, the trunk, then labels', build: true,
        steps: [
          { t: 'learn', h: 'A second switch to join', fig: 'rs-trunk', setup: RS2_NEW,
            md: 'S1 is done: VLAN 10 for staff, VLAN 20 for guests, and a trunk on `g0/2` with the native VLAN 99, carrying 10, 20 and 99. S2, at the other end of that cable, is as it came from the box. PC5 on its `fa0/1` is staff, and PC6 on `fa0/2` is a guest.\n\nThe console is on S2. This build has three stages, and your commands carry over.',
            code: 'show vlan brief' },
          { t: 'code', setup: RS2_NEW,
            q: 'Stage 1. Name the switch S2. Make VLAN 10, called STAFF, and VLAN 20, called GUESTS, as on S1. Put `fa0/1` in VLAN 10 and `fa0/2` in VLAN 20, both as access ports.', starter: ``,
            nudge: 'The same VLANs as S1, with the same numbers and names, then each PC’s port in its VLAN.',
            hint: '`hostname S2`, `vlan 10` with `name STAFF`, `vlan 20` with `name GUESTS`. Then each port: `switchport mode access` and `switchport access vlan`.',
            sol: `enable\nconfigure terminal\nhostname S2\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20` },
          { t: 'code', setup: RS2_NEW, carry: true, show: true,
            q: 'Stage 2. Make `g0/2` a trunk that matches S1’s end: the native VLAN 99, carrying only VLANs 10, 20 and 99. Then list the trunks.',
            starter: `enable\nconfigure terminal\nhostname S2\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20\n`,
            nudge: 'Three settings inside `g0/2`: its mode, its native VLAN, and its list. Watch what the switch says when the two ends agree.',
            hint: '`interface g0/2`, then `switchport mode trunk`, `switchport trunk native vlan 99` and `switchport trunk allowed vlan 10,20,99`. `end`, then `show interfaces trunk`.',
            sol: `enable\nconfigure terminal\nhostname S2\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk` },
          { t: 'code', setup: RS2_NEW, carry: true, show: true,
            q: 'Stage 3. Describe `g0/2` as Trunk to S1, and save. Then show the VLANs: `g0/2` shouldn’t be listed under any of them.',
            starter: `enable\nconfigure terminal\nhostname S2\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk\n`,
            nudge: 'Back into configuration mode for the description. Saving and showing happen at `#`.',
            hint: '`configure terminal`, `interface g0/2`, `description Trunk to S1`, `end`, `copy running-config startup-config`, then `show vlan brief`.',
            sol: `enable\nconfigure terminal\nhostname S2\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk\nconfigure terminal\ninterface g0/2\ndescription Trunk to S1\nend\ncopy running-config startup-config\nshow vlan brief`,
            why: 'Staff on either switch now share one network, and so do guests, while the two groups stay apart. Getting from one VLAN to the other in a controlled way takes a router, which is the next unit.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'rs6', title: 'Routing between networks',
    lessons: [
      {
        id: 'rs6l1', title: 'A router on a stick', blurb: 'One router port for every VLAN',
        steps: [
          { t: 'learn', h: 'From VLAN to VLAN', fig: 'rs-stick',
            md: 'Now each VLAN has a network of its own: staff in 192.168.10.0/24, and guests in 192.168.20.0/24. Getting from one network to another is a router’s job, so a router is how VLANs reach each other, when they’re allowed to.\n\nOne router port can serve every VLAN. The switch’s port to the router is a trunk, and the router divides its own port into subinterfaces, one for each VLAN. With its single cable, it’s called a router on a stick.' },
          { t: 'learn', h: 'Subinterfaces', setup: RS2_STICK0,
            md: '`interface g0/0.10` makes a subinterface, part of `g0/0`. It’s numbered after its VLAN by habit: the number itself means nothing to the router. The prompt becomes `(config-subif)`.\n\n`encapsulation dot1Q 10` ties it to VLAN 10: what it sends carries VLAN 10’s tag, and frames that arrive with that tag are its own. Then it gets an address, the gateway for that VLAN’s PCs. The port itself needs `no shutdown`, and no address.',
            code: 'enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\nend\nshow ip interface brief' },
          { t: 'choice', q: 'What does `encapsulation dot1Q 20` do on a subinterface?',
            opts: ['Ties it to VLAN 20, by the tag its frames carry', 'Gives it the twentieth address on its network', 'Lets it carry up to twenty VLANs at once', 'Turns the router’s port into a switch port'], a: 0,
            why: 'The subinterface takes frames tagged for VLAN 20 as its own, and tags what it sends the same way. The number after `dot1Q` is the VLAN.' },
          { t: 'learn', h: 'The address first', oops: true, setup: RS2_STICK0,
            md: 'Give a subinterface its address before its VLAN, and the router refuses with one of its longest messages. Until a subinterface knows its VLAN, the router can’t tell which frames are its own, so an address would be no use.\n\n`encapsulation dot1Q` first, then the address.',
            code: 'enable\nconfigure terminal\ninterface g0/0.10\nip address 192.168.10.1 255.255.255.0' },
          { t: 'learn', h: 'The switch’s end', setup: RS2_ADDR + RS2_S1A + '@on R1\nhostname R1' + RS2_SUBS + '\n@console S1',
            md: 'On S1, `g0/1` is the cable to the router, and it has to be a trunk to carry both VLANs. A router doesn’t bargain over trunking the way a switch does, so a port left as it came stays an ordinary port. It has to be set with `switchport mode trunk`.',
            code: 'enable\nconfigure terminal\ninterface g0/1\nswitchport mode trunk\nend\nshow interfaces trunk' },
          { t: 'learn', h: 'Across the router', setup: RS2_STICK + '\n@console PC1',
            md: 'Now PC1, in VLAN 10, reaches PC3 in VLAN 20. Its ping goes to its gateway, `g0/0.10`, up the cable tagged for VLAN 10. The router sends it back down the same cable, tagged for VLAN 20, to PC3.\n\nThe first one is lost while the router asks which card has PC3’s address.',
            code: 'ping 192.168.20.10' },
          { t: 'order', q: 'Put these in order, to make the subinterface for VLAN 20.',
            lines: ['interface g0/0.20', 'encapsulation dot1Q 20', 'ip address 192.168.20.1 255.255.255.0'],
            why: 'Into the subinterface, tell it its VLAN, and only then give it its address.' },
          { t: 'type', q: 'Type the command that makes and goes into a subinterface of `g0/0` for VLAN 30, numbered after its VLAN.', answers: ['interface g0/0.30', 'int g0/0.30', 'interface gi0/0.30', 'int gi0/0.30', 'interface GigabitEthernet0/0.30', 'interface gigabitethernet0/0.30'],
            why: 'The number after the dot is the subinterface’s own. Matching it to the VLAN is a habit that saves a lot of confusion later.' },
          { t: 'code', q: 'S1 is ready, with VLANs 10 and 20 and a trunk to the router. On R1, switch on `g0/0`, and give it subinterfaces for VLAN 10, with the address 192.168.10.1, and VLAN 20, with 192.168.20.1. Both have the mask 255.255.255.0. Then list R1’s interfaces.', starter: ``, setup: RS2_STICK0, show: true,
            hint: '`interface g0/0` and `no shutdown`. Then `interface g0/0.10`, `encapsulation dot1Q 10` and its `ip address`, and the same for `g0/0.20`. `end`, then `show ip interface brief`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nend\nshow ip interface brief` }
        ]
      },
      {
        id: 'rs6l2', title: 'Routes to other networks', blurb: 'Static routes, the way back, and a default route',
        steps: [
          { t: 'learn', h: 'A second router', fig: 'rs-routes', setup: RS2_BR + '@console R1',
            md: 'The office has a branch. Router R2 is joined to R1’s `g0/2` by a link of its own, 10.0.0.0/30, and R2’s network, 192.168.3.0/24, is behind it, with PC6. A /30 has just two addresses to give, one for each end, which is all a link between two routers needs.\n\nR1 knows the networks it’s plugged into, and nothing more. 192.168.3.0 isn’t one of them, so a ping to PC6 goes nowhere.',
            code: 'enable\nping 192.168.3.10' },
          { t: 'learn', h: 'A static route', setup: RS2_BR + '@console R1',
            md: '`ip route` tells the router about a network by hand: the network, its mask, and the next hop, which is the address of the next router on the way. The route shows in the table with an `S`, for static.\n\n`[1/0]` holds two numbers the router uses to choose between routes to the same place. The first says how far it trusts where the route came from, and lower is better: 1 is the most trusted after a network that’s plugged in.',
            code: 'enable\nconfigure terminal\nip route 192.168.3.0 255.255.255.0 10.0.0.2\nend\nshow ip route | include via' },
          { t: 'choice', q: 'In `ip route 192.168.3.0 255.255.255.0 10.0.0.2`, what is 10.0.0.2?',
            opts: ['The next router on the way, which knows what to do next', 'The address of PC6, where the packets end up', 'The address of R1’s own `g0/2`', 'The network the route is for'], a: 0,
            why: 'A route names a network and the next hop towards it. The next hop must be on a network the router is plugged into, or it couldn’t hand anything over.' },
          { t: 'learn', h: 'It works from the router', setup: RS2_BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console R1',
            md: 'With the route in place, R1’s ping reaches PC6. The first two are lost while each router asks which card has the next address.\n\nThis ping comes from R1’s own address on the link, 10.0.0.1, and R2 is plugged into that network, so it knows where to send the replies. That matters on the next card.',
            code: 'enable\nping 192.168.3.10' },
          { t: 'learn', h: 'The way back', setup: RS2_BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console PC1',
            md: 'From PC1 the same ping fails. It gets to PC6, but PC6’s replies go to R2, and R2 has never heard of 192.168.1.0, so they go nowhere.\n\nEvery route needs one coming back. Traffic only works when each router on the way knows both directions.',
            code: 'ping 192.168.3.10' },
          { t: 'learn', h: 'A default route', setup: RS2_BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console R2',
            md: 'R2 is a branch with one way out, so it doesn’t need a route for every network. A default route covers everything it doesn’t know: the network 0.0.0.0 with the mask 0.0.0.0 matches any address. It shows as `S*`, and R1 becomes R2’s gateway of last resort.\n\nThat’s the way back to 192.168.1.0, and to anywhere else.',
            code: 'enable\nconfigure terminal\nip route 0.0.0.0 0.0.0.0 10.0.0.1\nend\nshow ip route | begin Gateway' },
          { t: 'choice', q: 'R2 has a route to 192.168.3.0/24 on its `g0/1`, and a default route to R1. Where does it send a packet for 192.168.3.10?',
            opts: ['Out of `g0/1`: the route that matches more of the address wins', 'To R1: a default route is always tried first', 'Both ways, and the first answer is kept', 'Nowhere: the two routes clash, and it gives up'], a: 0,
            why: 'A router uses the route that matches the most of the address. The /24 matches 24 bits and the default matches none, so a default route is only used when nothing better fits.' },
          { t: 'blank', q: 'A default route, through R1', code: `ip route 0.0.0.0 ___ 10.0.0.1`, gaps: ['0.0.0.0'],
            opts: ['0.0.0.0', '255.255.255.255', '255.255.255.0', '10.0.0.0'],
            why: 'A mask of all zeros means none of the address has to match, so every address does.' },
          { t: 'code', q: 'R1 already has a route to R2’s network. Give R2 a default route through R1, at 10.0.0.1. Then, from R2, ping PC1 at 192.168.1.10.', starter: ``, setup: RS2_BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console R2', show: true,
            hint: '`ip route 0.0.0.0 0.0.0.0 10.0.0.1` in configuration mode, then `end` and `ping 192.168.1.10`.',
            sol: `enable\nconfigure terminal\nip route 0.0.0.0 0.0.0.0 10.0.0.1\nend\nping 192.168.1.10` }
        ]
      },
      {
        id: 'rs6l3', title: 'Build: an office with a way out', blurb: 'Three stages: VLANs, the internet link, then a test', build: true,
        steps: [
          { t: 'learn', h: 'Two VLANs and the internet', fig: 'rs-stick', setup: RS2_STICK0 + RS2_ISP,
            md: 'S1 is set up, with staff in VLAN 10 and guests in VLAN 20, and a trunk to R1’s `g0/0`. R1’s `g0/2` is now cabled to the internet provider’s router, which has the address 203.0.113.1 on that link. Beyond it is a web server, at 198.51.100.10.\n\nR1 has its name and nothing else. This build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS2_STICK0 + RS2_ISP, q: 'Stage 1. Switch on `g0/0`, and give it subinterfaces for VLAN 10, at 192.168.10.1, and VLAN 20, at 192.168.20.1. Both have the mask 255.255.255.0.', starter: ``,
            nudge: 'Each subinterface needs its VLAN before its address. The port itself only needs switching on.',
            hint: '`interface g0/0`, `no shutdown`, then `interface g0/0.10` with `encapsulation dot1Q 10` and `ip address 192.168.10.1 255.255.255.0`, and the same for 20.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0` },
          { t: 'code', setup: RS2_STICK0 + RS2_ISP, carry: true,
            q: 'Stage 2. Give `g0/2` the address 203.0.113.2 with the mask 255.255.255.252, describe it as To the ISP, and switch it on. Then add a default route through the provider’s router, 203.0.113.1.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\n`,
            nudge: 'The link is a /30, so its mask is 255.255.255.252. Everything the router doesn’t know about goes to the provider.',
            hint: '`interface g0/2`, its `ip address`, `description To the ISP` and `no shutdown`. Then `exit`, and `ip route 0.0.0.0 0.0.0.0 203.0.113.1`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\ndescription To the ISP\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1` },
          { t: 'code', setup: RS2_STICK0 + RS2_ISP, carry: true, show: true,
            q: 'Stage 3. Go back to privileged mode and save. Then ping the web server at 198.51.100.10.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\ndescription To the ISP\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n`,
            nudge: 'Saving and pinging both happen at `#`.',
            hint: '`end`, `copy running-config startup-config`, then `ping 198.51.100.10`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\ndescription To the ISP\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nend\ncopy running-config startup-config\nping 198.51.100.10`,
            why: 'From the router, the internet answers. From a PC it wouldn’t yet: 192.168.10.0 is a private network, nobody on the internet has a route back to it, and the provider drops the replies. Swapping private addresses for the router’s public one is NAT, in Level 3.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'rs7', title: 'Addresses handed out',
    lessons: [
      {
        id: 'rs7l1', title: 'A DHCP server on the router', blurb: 'Pools, addresses kept back, and who has what',
        steps: [
          { t: 'learn', h: 'Asking for an address', setup: RS2_LAN + '\n@dhcp PC1 PC2\n@console PC1',
            md: 'Typing an address into every PC doesn’t scale, and one slip gives two PCs the same address. So most PCs ask for one, with DHCP: the PC calls out on its network, and a DHCP server answers with an address, a mask, a gateway and a DNS server to use.\n\nPC1 now asks, and nothing on its network answers yet. Windows gives up and makes itself an address starting 169.254, which only reaches other PCs that also failed.',
            code: 'ipconfig' },
          { t: 'choice', q: 'A PC’s address starts with 169.254. What does that tell you?',
            opts: ['It asked for an address, and no DHCP server answered', 'The router gave it that address from its pool', 'Someone typed the address in by hand', 'It’s on the internet, outside the office'], a: 0,
            why: 'Windows makes up a 169.254 address only when DHCP fails. Seeing one is the first clue that the PC can’t reach a DHCP server.' },
          { t: 'learn', h: 'Keep some back', setup: RS2_LAN,
            md: 'A router can be the DHCP server, and the first thing to tell it is what not to hand out. `ip dhcp excluded-address` keeps addresses back: here .1 to .9, for the router and for anything whose address is typed in, such as a printer.\n\nBefore it lends an address, the router pings it, and skips it if something answers. That only catches devices that are switched on, so keeping addresses back is still the job.',
            code: 'enable\nconfigure terminal\nip dhcp excluded-address 192.168.1.1 192.168.1.9\ndo show run | include excluded' },
          { t: 'learn', h: 'A pool', setup: RS2_LAN + '\nip dhcp excluded-address 192.168.1.1 192.168.1.9',
            md: '`ip dhcp pool` makes a pool of addresses and goes into it, and the prompt becomes `(dhcp-config)`. Inside it, `network` says where the addresses come from, `default-router` is the gateway each PC is given, and `dns-server` is the DNS server it’s told to use.\n\n1.1.1.1 is a public DNS server, run by Cloudflare.',
            code: 'enable\nconfigure terminal\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1\nend\nshow run | section pool' },
          { t: 'order', q: 'Put these in the order a careful engineer types them.',
            lines: ['ip dhcp excluded-address 192.168.1.1 192.168.1.9', 'ip dhcp pool OFFICE', 'network 192.168.1.0 255.255.255.0', 'default-router 192.168.1.1'],
            why: 'The exclusions go in first, so that nothing is lent before they’re in place. Then the pool, and what goes inside it.' },
          { t: 'learn', h: 'Seen from the PC', setup: RS2_LAN + RS2_POOL + '\n@dhcp PC1 PC2\n@console PC1',
            md: 'PCs keep asking every few minutes, so PC1 would get an address soon. `ipconfig /renew` makes it ask now. It gets the first address that isn’t kept back, 192.168.1.10, with the mask, the gateway and the DNS server from the pool, and the router answers its ping.',
            code: 'ipconfig /renew\nping 192.168.1.1' },
          { t: 'learn', h: 'Who has what', setup: RS2_LAN + RS2_POOL + '\n@dhcp PC1 PC2',
            md: 'On the router, `show ip dhcp binding` lists every address it has lent, to which network card, and until when. The card is shown as a client ID: `01`, then the PC’s MAC address.\n\nA lease lasts a day unless the pool says otherwise. The dates are in 1993 because these practice routers’ clocks have never been set, and that’s where a router with no battery-backed clock starts after a restart.',
            code: 'enable\nshow ip dhcp binding' },
          { t: 'choice', q: 'Why keep back 192.168.1.1 to .9 before making the pool?',
            opts: ['So the router and devices with fixed addresses never have theirs lent out', 'Because a pool can only hand out 245 addresses at once', 'So that PCs are given even-numbered addresses first', 'Because DHCP can’t lend an address that ends in one digit'], a: 0,
            why: 'The pool holds the whole network, router included. The ping before each lease catches some clashes, but only with devices that are on at the time.' },
          { t: 'code', q: 'Make R1 the DHCP server for 192.168.1.0/24. Keep back .1 to .9, and make a pool called OFFICE that gives the gateway 192.168.1.1 and the DNS server 1.1.1.1. Then show the bindings.', starter: ``, setup: RS2_LAN + '\n@dhcp PC1 PC2', show: true,
            hint: '`ip dhcp excluded-address 192.168.1.1 192.168.1.9`, then `ip dhcp pool OFFICE` with `network`, `default-router` and `dns-server`. `end`, then `show ip dhcp binding`.',
            sol: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1\nend\nshow ip dhcp binding` }
        ]
      },
      {
        id: 'rs7l2', title: 'DHCP from further away', blurb: 'ip helper-address, and the way back',
        steps: [
          { t: 'learn', h: 'A server on another network', fig: 'rs-relay', oops: true, setup: RS2_RELAY + '\n@console PC1',
            md: 'Larger networks keep DHCP in one place, serving every site. Here it’s R2, the router at the other end of R1’s `g0/2`, which has a pool for R1’s network, 192.168.1.0/24.\n\nBut a PC asks by broadcast, a call to everyone on its own network, and a router never passes broadcasts on. PC1’s request stops at R1, and nobody answers it.',
            code: 'ipconfig /renew' },
          { t: 'learn', h: 'ip helper-address', setup: RS2_RELAY,
            md: '`ip helper-address` goes on the interface where the requests arrive, here R1’s `g0/0`, and names the server. R1 then takes each DHCP request it hears there and sends it on to that address as an ordinary packet, and passes the answer back to the PC.',
            code: 'enable\nconfigure terminal\ninterface g0/0\nip helper-address 10.0.0.2\nend\nshow run | section 0/0' },
          { t: 'learn', h: 'It answers', setup: RS2_RELAY + '\ninterface g0/0\nip helper-address 10.0.0.2\n@console PC1',
            md: 'PC1 asks again, and gets an address from R2’s pool, with R1’s `g0/0` as its gateway. R2’s table of bindings now lists it.',
            code: 'ipconfig /renew' },
          { t: 'choice', q: 'Where does `ip helper-address 10.0.0.2` go?',
            opts: ['On the interface where the PCs’ requests arrive', 'On the DHCP server, naming the PCs’ network', 'On every PC that needs an address', 'Inside the pool, beside `default-router`'], a: 0,
            why: 'The router that hears the broadcast is the one that has to pass it on, so the helper goes on the interface facing the PCs.' },
          { t: 'learn', h: 'How the server chooses', setup: RS2_RELAY + '\n@console R2',
            md: 'When R1 passes a request on, it writes in the address of the interface it heard it on, 192.168.1.1. That’s how R2 knows which pool to answer from: the one whose network holds 192.168.1.1. It’s also where R2 sends its answer, so R2 needs a route back to 192.168.1.0. Here R2 has a static route for that.',
            code: 'enable\nshow running-config | section dhcp|ip route' },
          { t: 'learn', h: 'No way back', oops: true, setup: RS2_RELAY0 + RS2_R1REL + '\ninterface g0/0\nip helper-address 10.0.0.2\n@console PC1',
            md: 'Here R2 has its pool, and R1 has its helper, but R2 has no route back to 192.168.1.0. R2 makes an answer, and has nowhere to send it, so PC1 hears nothing.\n\nWhen a helper doesn’t seem to work, check the route back from the server.',
            code: 'ipconfig /renew' },
          { t: 'blank', q: 'Pass the requests on to the server at 10.0.0.2', code: `ip ___ 10.0.0.2`, gaps: ['helper-address'],
            opts: ['helper-address', 'dhcp-server', 'default-router', 'forward'],
            why: '`ip helper-address` is the one. `default-router` belongs inside a pool, where it names the PCs’ gateway.' },
          { t: 'code', q: 'R2 has pools for both of R1’s networks, and routes back to them. On R1, pass the DHCP requests that arrive at `g0/0` and at `g0/1` on to R2, at 10.0.0.2.', starter: ``, setup: RS2_RELAY2,
            verify: '@PC1 ipconfig /renew\n@PC5 ipconfig /renew', goalNote: 'PC1, then PC5, should then be given these',
            verifyMsg: 'PC1 and PC5 aren’t getting their addresses from R2 yet. Each interface that PCs are on needs its own `ip helper-address 10.0.0.2`.',
            hint: '`interface g0/0`, then `ip helper-address 10.0.0.2`. Then the same inside `interface g0/1`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nip helper-address 10.0.0.2\ninterface g0/1\nip helper-address 10.0.0.2\nend` }
        ]
      },
      {
        id: 'rs7l3', title: 'Build: addresses for every VLAN', blurb: 'Three stages: staff, guests, then a check', build: true,
        steps: [
          { t: 'learn', h: 'Two VLANs, no addresses', fig: 'rs-stick', setup: RS2_STICK + '\n@dhcp PC1 PC2 PC3 PC4',
            md: 'The router on a stick from the last unit is working, with `g0/0.10` for staff and `g0/0.20` for guests. The PCs have been told to ask for their addresses, and nobody is answering yet.\n\nThis build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS2_STICK + '\n@dhcp PC1 PC2 PC3 PC4', starter: ``,
            q: 'Stage 1. Keep back 192.168.10.1 to 192.168.10.9. Then make a pool called STAFF for 192.168.10.0/24, with the gateway 192.168.10.1 and the DNS server 1.1.1.1.',
            nudge: 'The exclusion first, then the pool and the three things inside it.',
            hint: '`ip dhcp excluded-address 192.168.10.1 192.168.10.9`, then `ip dhcp pool STAFF` with `network 192.168.10.0 255.255.255.0`, `default-router` and `dns-server`.',
            sol: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1` },
          { t: 'code', setup: RS2_STICK + '\n@dhcp PC1 PC2 PC3 PC4', carry: true, show: true,
            q: 'Stage 2. The same for guests: keep back 192.168.20.1 to .9, and make a pool called GUESTS for 192.168.20.0/24, with the gateway 192.168.20.1 and the DNS server 1.1.1.1. Guests come and go, so make their leases 8 hours with `lease 0 8`. Then show the bindings.',
            starter: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\n`,
            nudge: '`ip dhcp excluded-address` works from inside a pool too: it moves you up to configuration mode, as on a real router.',
            hint: '`ip dhcp excluded-address 192.168.20.1 192.168.20.9`, then `ip dhcp pool GUESTS` with its `network`, `default-router`, `dns-server` and `lease 0 8`. `end`, then `show ip dhcp binding`.',
            sol: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nlease 0 8\nend\nshow ip dhcp binding` },
          { t: 'code', setup: RS2_STICK + '\n@dhcp PC1 PC2 PC3 PC4', carry: true, show: true,
            q: 'Stage 3. Save. Then check from the router that PC3, which was given 192.168.20.10, answers a ping.',
            starter: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nlease 0 8\nend\nshow ip dhcp binding\n`,
            nudge: 'You’re at `#` already, where saving and pinging both happen.',
            hint: '`copy running-config startup-config`, then `ping 192.168.20.10`.',
            sol: `enable\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nlease 0 8\nend\nshow ip dhcp binding\ncopy running-config startup-config\nping 192.168.20.10`,
            why: 'Every PC now gets its address, its gateway and its DNS server from the router, in the right network for its VLAN. A new PC plugged into a guest port just works, and stays a guest.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'rs8', title: 'From device to device',
    lessons: [
      {
        id: 'rs8l1', title: 'One console, every device', blurb: 'ssh -l to another device, and exit back',
        steps: [
          { t: 'learn', h: 'Hop, don’t walk', fig: 'rs-hop', setup: RS2_HOP,
            md: 'In Level 1 you set up SSH on switch S1, so that it could be managed over the network. Now use it. From the router’s console, `ssh -l admin 192.168.1.2` logs in to S1 as the user admin. S1 asks for admin’s password, and nothing shows as it’s typed. Then comes S1’s banner.\n\nWatch the prompt: it’s S1’s now. Every command you type goes to S1, over the network, such as this one, which asks how long S1 has been running.',
            code: RS2_SSH_IN + '\nshow version | include uptime' },
          { t: 'learn', h: 'Coming back', setup: RS2_HOP,
            md: '`exit` on S1 closes the connection, and R1 says the far end has closed it. The prompt is R1’s again, in the mode you left it in.\n\nWhatever you changed while you were on S1 stays on S1. Only the connection has gone.',
            code: RS2_SSH_IN + '\nexit\nshow version | include uptime' },
          { t: 'choice', q: 'At `R1#` you typed `ssh -l admin 192.168.1.2`, then the password. Whose settings does `show running-config` show now?',
            opts: ['S1’s: every command goes to S1 until you exit', 'R1’s: the console cable is plugged into R1', 'Both, R1’s first and then S1’s', 'Neither: settings can’t be shown over SSH'], a: 0,
            why: 'The session is on S1 now. The prompt says so, and it’s the thing to read before typing anything.' },
          { t: 'learn', h: 'Enable, over there', setup: RS2_HOP,
            md: 'admin lands at `S1>`, so `enable` comes next. It asks for S1’s enable secret, not R1’s: each device checks its own.',
            code: RS2_SSH_IN + '\nenable\nTeal4Door\nshow running-config | include hostname' },
          { t: 'learn', h: 'No secret, no way up', oops: true, setup: RS2_HOPR + RS2_HOP1 + RS2_HOP2 + RS2_SSH.replace('enable secret Teal4Door\n', '') + '\n@console R1',
            md: 'S2 has no enable secret. At its own console, `enable` would let anyone straight up to `#`. Over the network it refuses instead, with `% No password set`.\n\nA device you reach over SSH needs an enable secret before you can change anything on it.',
            code: 'enable\nssh -l admin 192.168.2.2\nBlue7Kite\nenable' },
          { t: 'learn', h: 'Messages stay at the console', setup: RS2_HOP,
            md: 'A device’s log messages, such as `%SYS-5-CONFIG_I`, go to its console, so over SSH you don’t see them. The first `end` here is silent.\n\n`terminal monitor` asks for them in this session too. After it, the same `end` says who changed the settings: admin, on S1’s first vty line, from 192.168.1.1, which is R1.',
            code: RS2_SSH_IN + '\nenable\nTeal4Door\nconfigure terminal\nend\nterminal monitor\nconfigure terminal\nend' },
          { t: 'type', q: 'You’re on S1 over SSH. Type the command that closes the connection and takes you back to R1.', answers: ['exit', 'logout'],
            why: '`exit` at `S1#` or `S1>` ends the session on S1, which closes the connection. `logout` does the same.' },
          { t: 'choice', q: 'You’re about to type `reload` to restart S1, and the prompt says `R1#`. What has happened?',
            opts: ['The connection to S1 has closed, and you’re back on R1', 'S1 has been renamed R1 by mistake', 'R1 and S1 now share one set of settings', 'The ping to S1 failed, and R1 took over its job'], a: 0,
            why: 'The prompt is the only sign of which device you’re talking to. Read it before anything that can’t be undone, such as `reload`.' },
          { t: 'code', q: 'From R1’s console, log in to S1 at 192.168.1.2 as admin, password Blue7Kite, and move up with its enable secret, Teal4Door. Describe `fa0/5` as Printer, save S1’s settings, and come back to R1.', starter: ``, setup: RS2_HOP,
            hint: '`ssh -l admin 192.168.1.2` and the password, `enable` and the secret. Then `interface fa0/5` and `description Printer` in configuration mode, `end`, `copy running-config startup-config`, and `exit`.',
            sol: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\ninterface fa0/5\ndescription Printer\nend\ncopy running-config startup-config\nexit` }
        ]
      },
      {
        id: 'rs8l2', title: 'Who’s next door?', blurb: 'Neighbours, with CDP and LLDP',
        steps: [
          { t: 'learn', h: 'CDP', setup: RS2_HOP,
            md: 'Cisco devices announce themselves every minute to whatever is plugged into them, with the Cisco Discovery Protocol, CDP. It’s on unless someone turns it off. `show cdp neighbors` lists what this router has heard: S1 on its `g0/0`, and S2 on its `g0/1`. PCs don’t speak CDP, so they aren’t listed.\n\nA name too long for its column gets a line to itself, with the rest underneath.',
            code: 'show cdp neighbors' },
          { t: 'learn', h: 'Reading a line',
            md: 'Device ID is the neighbour’s name, with its domain if it has one. Local Intrfce is your port, and Port ID is theirs, at the other end of the cable. Holdtme counts down the seconds until the entry is forgotten, unless another announcement arrives.\n\nCapability says what it is: `R` a router, `S` a switch, and the codes at the top explain the rest. Platform is its model; Loop’s practice devices call themselves `LOOP-RTR` and `LOOP-SW`.' },
          { t: 'choice', q: 'In R1’s list, S2’s line says Local Intrfce `Gig 0/1` and Port ID `Gig 0/1`. Whose is the Port ID?',
            opts: ['S2’s: its port at the other end of the cable', 'R1’s: the port the announcement arrived on', 'Neither: it’s the VLAN the link is in', 'The PC’s, plugged in behind S2'], a: 0,
            why: 'Local is yours, and Port ID is the neighbour’s. Between them they say exactly where the cable runs.' },
          { t: 'learn', h: 'The detail that matters', setup: RS2_HOP,
            md: '`detail` adds each neighbour’s address and software, and for a switch, the native VLAN of its port.\n\nThe address is the useful part. It’s what you `ssh` to: S1 is at 192.168.1.2 and S2 at 192.168.2.2. On a network nobody has drawn for you, this is how you find your way round it.',
            code: 'show cdp neighbors detail' },
          { t: 'learn', h: 'LLDP', setup: RS2_HOPR + RS2_HOP1 + 'lldp run\n' + RS2_HOP2 + RS2_SSH + '\n@console R1',
            md: 'CDP is Cisco’s own. Other makers’ switches, phones and wireless access points speak LLDP, a standard that does the same job. On most Cisco devices it’s off until `lldp run` turns it on, and a neighbour only shows up if it runs LLDP too: here S1 does, and S2 doesn’t. LLDP calls a switch `B`, for bridge, an old name for one.\n\nA real device can take half a minute to hear from its neighbours. These are quicker.',
            code: 'enable\nconfigure terminal\nlldp run\nend\nshow lldp neighbors' },
          { t: 'learn', h: 'Saying less', setup: RS2_HOP,
            md: 'CDP tells anyone plugged into a port what the device is, its model, its software and its addresses, which is just what an attacker would like to know. On a port that faces people you don’t control, such as the link to an internet provider, turn it off with `no cdp enable` inside the interface. `no cdp run` turns it off for the whole device.\n\nHere it’s off on `g0/1`, and S2 drops out of the list.',
            code: 'enable\nconfigure terminal\ninterface g0/1\nno cdp enable\nend\nshow cdp neighbors' },
          { t: 'choice', q: 'Why turn CDP off on the port to the internet provider?',
            opts: ['It tells whoever is plugged in your model and software', 'It slows the link down with an announcement a second', 'The provider’s router would refuse to work with it on', 'It hands out addresses to the provider’s customers'], a: 0,
            why: 'Knowing the exact model and software version tells an attacker which known weaknesses to try. Inside the office, CDP helps you; facing outsiders, it helps them.' },
          { t: 'blank', q: 'Show the neighbours, with their addresses', code: `show cdp neighbors ___`, gaps: ['detail'],
            opts: ['detail', 'all', 'brief', 'address'],
            why: 'Without `detail`, CDP lists names and ports. With it, each neighbour’s addresses and software too.' },
          { t: 'code', q: 'S1 and S2 both run LLDP. On R1, turn LLDP on, and turn CDP off on `g0/1`. Then list R1’s LLDP neighbours.', starter: ``, setup: RS2_HOPR + RS2_HOP1 + 'lldp run\n' + RS2_HOP2 + RS2_SSH + '\nlldp run\n@console R1', show: true,
            hint: '`lldp run` in configuration mode. Then `interface g0/1` and `no cdp enable`. `end`, then `show lldp neighbors`.',
            sol: `enable\nconfigure terminal\nlldp run\ninterface g0/1\nno cdp enable\nend\nshow lldp neighbors` }
        ]
      },
      {
        id: 'rs8l3', title: 'Build: a walk round the network', blurb: 'Three stages: find the switches, then visit each', build: true,
        steps: [
          { t: 'learn', h: 'Two switches you can’t see', fig: 'rs-hop', setup: RS2_HOP,
            md: 'You’re at R1’s console, and the office has two switches out of sight. Both were set up with SSH: the user admin with the password Blue7Kite, and the enable secret Teal4Door. Nobody wrote down their addresses.\n\nThe job is to find them, log in to each, and turn on LLDP everywhere, without leaving the chair. This build has three stages, and your commands carry over.',
            code: 'show ip interface brief' },
          { t: 'code', setup: RS2_HOP, show: true, q: 'Stage 1. Move up to privileged mode, and find the switches’ addresses with CDP.', starter: ``,
            nudge: 'CDP’s plain list gives names and ports. One more word adds the addresses.',
            hint: '`enable`, then `show cdp neighbors detail`.',
            sol: `enable\nshow cdp neighbors detail` },
          { t: 'code', setup: RS2_HOP, carry: true,
            q: 'Stage 2. Log in to S1 and move up to `#`. Turn on LLDP, describe `fa0/5` as Printer, save, and come back to R1.',
            starter: `enable\nshow cdp neighbors detail\n`,
            nudge: 'S1’s address is in the detail you just found. Everything you type after logging in goes to S1, until `exit`.',
            hint: '`ssh -l admin 192.168.1.2`, `Blue7Kite`, `enable`, `Teal4Door`. Then `configure terminal`, `lldp run`, `interface fa0/5`, `description Printer`, `end`, `copy running-config startup-config` and `exit`.',
            sol: `enable\nshow cdp neighbors detail\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\nlldp run\ninterface fa0/5\ndescription Printer\nend\ncopy running-config startup-config\nexit` },
          { t: 'code', setup: RS2_HOP, carry: true, show: true,
            q: 'Stage 3. Do the same for S2: log in, turn on LLDP, save, and come back. Then turn on LLDP on R1 too, and list R1’s LLDP neighbours.',
            starter: `enable\nshow cdp neighbors detail\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\nlldp run\ninterface fa0/5\ndescription Printer\nend\ncopy running-config startup-config\nexit\n`,
            nudge: 'S2 is the other address from stage 1. R1’s own LLDP is switched on at R1’s prompt, once you’re back.',
            hint: '`ssh -l admin 192.168.2.2`, the password, `enable`, the secret, `configure terminal`, `lldp run`, `end`, `copy running-config startup-config`, `exit`. Then on R1: `configure terminal`, `lldp run`, `end`, `show lldp neighbors`.',
            sol: `enable\nshow cdp neighbors detail\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\nlldp run\ninterface fa0/5\ndescription Printer\nend\ncopy running-config startup-config\nexit\nssh -l admin 192.168.2.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\nlldp run\nend\ncopy running-config startup-config\nexit\nconfigure terminal\nlldp run\nend\nshow lldp neighbors`,
            why: 'That completes Level 2. From one console you found every device, logged in to each, changed it and saved it, and came back, as engineers do all day. Level 3 is about keeping this network safe and standing: access lists, NAT, port security and spanning tree.' }
        ]
      }
    ]
  }
);
