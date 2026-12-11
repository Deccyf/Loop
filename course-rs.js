/* Routers and switches, Level 1. The learner types commands into a practice router or switch, and sim-rs.js answers as the
   real thing would: modes, short forms, ?, the real error messages, interfaces, VLANs, passwords, SSH, saving and restarting.
   The practice office (see sim-rs.js): R1 with g0/0 to switch S1 (PC1 to PC4, 192.168.1.10 to .13) and g0/1 to switch S2
   (PC5, 192.168.2.10). Everything starts with factory settings. Tasks are judged on where the settings end up (and, with
   show: true, on what was shown), so short forms and any sensible order pass. The topics follow the start of Cisco's CCNA
   exam topics; the course isn't connected to Cisco. Lesson ids: rs1l1 and on. */
var RS_R1 = 'hostname R1';
var RS_LAN = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown';
var RS_S1 = '@on S1\nhostname S1';
var RS_VLANS = RS_S1 + '\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20';
var RS_KEYS = RS_R1 + '\nip domain-name office.example\ncrypto key generate rsa modulus 2048';
var COURSE_RS = {
  id: 'rs', lang: 'rs', name: 'Routers and switches', file: 'console', main: 'console',
  says: 'Set up the boxes that run a network',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'rs1', title: 'The command line',
      lessons: [
        {
          id: 'rs1l1', title: 'Your first console', blurb: 'Talk to a router in its own language',
          steps: [
            { t: 'learn', h: 'Two boxes at the heart of a network', fig: 'rs-office',
              md: 'Most office networks have two kinds of box at their heart. A switch joins the computers in one place. A router joins that place to other networks, such as another room or the internet.\n\nNeither has a screen. You set them up by typing commands into a console: a cable from a laptop, or a log-in over the network. This course gives you a practice office to do it in: one router, two switches and five PCs, all cabled up, and none of them set up yet.' },
            { t: 'learn', h: 'The prompt',
              md: 'When a router is ready for a command, it shows a prompt: its name, then a sign. `Router>` means it’s listening in user mode, where you can look at a few things and change nothing.\n\n`show ip interface brief` lists the router’s interfaces: the sockets its cables plug into. All three are switched off, which is how a new router comes out of the box.',
              code: 'show ip interface brief' },
            { t: 'choice', q: 'What does a switch do?',
              opts: ['Joins the devices in one place, such as an office', 'Joins one network to another, such as the internet', 'Gives each device on the network its address', 'Keeps a copy of everyone’s files'], a: 0,
              why: 'A switch makes one local network out of everything plugged into it. Getting from that network to another one is the router’s job.' },
            { t: 'learn', h: 'Up a level: enable',
              md: 'Most of what matters needs privileged mode. `enable` takes you there, and the prompt ends in `#` instead of `>`.\n\nIn user mode, the router won’t show its settings: it puts a `^` under the word it couldn’t accept. After `enable`, the same command works, and prints the router’s whole set-up.',
              code: 'show running-config\nenable\nshow running-config' },
            { t: 'type', q: 'Type the command that takes you from `Router>` to `Router#`.', answers: ['enable', 'en'],
              why: '`enable` turns on the privileged commands. `disable` turns them off again.' },
            { t: 'learn', h: 'Ask with a question mark',
              md: 'You don’t have to remember everything. A `?` on its own lists every command that can be typed where you are, with a line on what each one does. After a word and a space, it lists what can come next.',
              code: '?\nshow ip ?' },
            { t: 'choice', q: 'The prompt reads `Router#`. What does the `#` tell you?',
              opts: ['You’re in privileged mode, where every command can be used', 'You’re in user mode, where you can only look', 'The router is in the middle of restarting', 'The router is waiting for a password'], a: 0,
              why: 'The sign at the end of the prompt is always worth a glance: `>` to look, and `#` for everything.' },
            { t: 'code', q: 'Move up to privileged mode, then show the running configuration.', starter: ``, show: true,
              hint: 'Two commands: `enable`, then `show running-config`.',
              sol: `enable\nshow running-config` }
          ]
        },
        {
          id: 'rs1l2', title: 'Changing settings', blurb: 'Configuration mode, and a name for the router',
          steps: [
            { t: 'learn', h: 'Configuration mode',
              md: 'Looking happens at `#`. Changing anything happens in configuration mode, which `configure terminal` opens. The prompt gains `(config)` to show it.\n\nThe first change most people make is the name. `hostname` sets it, and the prompt changes straight away.',
              code: 'enable\nconfigure terminal\nhostname R1' },
            { t: 'learn', h: 'Back out again',
              md: '`end` goes straight back to privileged mode from anywhere in configuration mode, and the router notes that its settings were changed. `exit` goes back one level at a time.\n\nThe last line here shows just one line of the settings. A `|` and `include` after a `show` keeps only the lines that contain a word.',
              code: 'enable\nconfigure terminal\nhostname R1\nend\nshow running-config | include hostname' },
            { t: 'choice', q: 'Which prompt means you can change the router’s settings?',
              opts: ['`R1(config)#`', '`R1#`', '`R1>`', '`R1(set)>`'], a: 0, mono: true,
              why: '`(config)` is configuration mode. At `R1#` you can see everything, but changing it needs `configure terminal` first.' },
            { t: 'learn', h: 'The wrong mode',
              md: 'Each command belongs to a mode. `hostname` only works in configuration mode, so at `#` the router puts a `^` under it and refuses.\n\nA word it doesn’t know at all is stranger. At `>` or `#`, the router takes an unknown word as the name of another computer, and tries to look it up. On a real router that wait can last several seconds, which is why engineers turn it off with `no ip domain-lookup`.',
              code: 'enable\nhostname R1\nhostnme' },
            { t: 'blank', q: 'Open configuration mode', code: `configure ___`, gaps: ['terminal'],
              opts: ['terminal', 'mode', 'settings', 'router'],
              why: '“Terminal” means you’ll type the changes in, at this console.' },
            { t: 'learn', h: 'Short forms',
              md: 'Any word can be cut short, as long as no other command starts the same way. So `conf t` means `configure terminal`, `en` means `enable`, and `sh run` means `show running-config`. Engineers type the short forms all day.\n\nIf a short form could mean two commands, the router says it’s ambiguous. `co` could be `configure`, `connect` or `copy`.',
              code: 'en\nco\nconf t\nhost R1' },
            { t: 'order', q: 'Put these in order, to name the router R2 and go back to privileged mode.',
              lines: ['enable', 'configure terminal', 'hostname R2', 'end'],
              why: 'Up to `#`, into configuration mode, make the change, and back out.' },
            { t: 'spot', q: 'One of these lines is in the wrong place, and the router will refuse it. Which?',
              code: `enable\nhostname R1\nconfigure terminal\nend`, a: 2,
              why: '`hostname` changes a setting, so it has to come after `configure terminal`.' },
            { t: 'code', q: 'Give the router the name Hub1, then go back to privileged mode.', starter: ``, where: true,
              hint: '`enable`, `configure terminal`, `hostname Hub1`, then `end`.',
              sol: `enable\nconfigure terminal\nhostname Hub1\nend` }
          ]
        },
        {
          id: 'rs1l3', title: 'Saving your work', blurb: 'What a restart keeps, and what it forgets',
          steps: [
            { t: 'learn', h: 'Two sets of settings',
              md: 'A router keeps its settings in two places. The running configuration is in memory, and it’s what the router is using now. The startup configuration is saved, and it’s what the router loads when it starts.\n\nEvery change you make goes into the running configuration only. A new router has no startup configuration at all.',
              code: 'enable\nconfigure terminal\nhostname R1\nend\nshow startup-config' },
            { t: 'learn', h: 'Saving',
              md: '`copy running-config startup-config` saves what’s running. The router asks for a file name, and offers the right one in brackets, so you just press Enter.\n\nAfterwards, the startup configuration has the new name in it.',
              code: 'enable\nconfigure terminal\nhostname R1\nend\ncopy running-config startup-config\nshow startup-config | include hostname' },
            { t: 'choice', q: 'You’ve set up a router all morning without saving. Then the power goes off. What does it have when it comes back?',
              opts: ['Whatever was last saved in the startup configuration', 'Everything, because the running configuration is kept', 'Only the last change you made', 'Everything except the passwords'], a: 0,
              why: 'The running configuration lives in memory, which empties when the power goes. Save as you go.' },
            { t: 'learn', h: 'A restart proves it',
              md: '`reload` restarts the router. If anything hasn’t been saved, it asks whether to save it first, and the line after `reload` is your answer: `yes` or `no`.\n\nThis router was saved as R1, then renamed LOST without saving, and the answer was no. After the restart, it’s R1 again.',
              setup: RS_R1 + '\n@saved', code: 'enable\nconfigure terminal\nhostname LOST\nend\nreload\nno\nenable\nshow running-config | include hostname' },
            { t: 'learn', h: 'Nothing saved at all',
              md: 'A router that has never been saved starts from its factory settings, named Router again. It offers a set-up dialogue with questions to answer. Most people say `no`, and set it up by hand.',
              code: 'enable\nconfigure terminal\nhostname R1\nend\nreload\nno\nno\nenable' },
            { t: 'type', q: 'Type the command that saves the running configuration.', answers: ['copy running-config startup-config', 'copy run start', 'write memory', 'write', 'wr'],
              why: '`copy run start` is the short form. You’ll also see `wr`, short for `write memory`, which does the same.' },
            { t: 'choice', q: 'Which command shows the settings the router will load the next time it starts?',
              opts: ['`show startup-config`', '`show running-config`', '`show ip interface brief`', '`show version`'], a: 0, mono: true,
              why: 'Startup is what’s saved. Running is what’s in use now. When the two differ, there’s something unsaved.' },
            { t: 'code', q: 'Name the router Core, and make sure it keeps the name after a restart.', starter: ``,
              hint: '`enable`, `configure terminal`, `hostname Core`, `end`, then `copy running-config startup-config`.',
              sol: `enable\nconfigure terminal\nhostname Core\nend\ncopy running-config startup-config` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'rs2', title: 'Interfaces and addresses',
      lessons: [
        {
          id: 'rs2l1', title: 'Interfaces', blurb: 'The sockets, and the state each one is in',
          steps: [
            { t: 'learn', h: 'Where the cables go', fig: 'rs-office',
              md: 'An interface is a socket, named after its speed and numbered. GigabitEthernet0/0 is the router’s first, and it can be shortened to `g0/0`.\n\nIn the practice office, the router’s `g0/0` is cabled to switch S1, where PCs 1 to 4 are plugged in. `g0/1` goes to switch S2, with PC5. `g0/2` has nothing in it.',
              code: 'show ip interface brief' },
            { t: 'learn', h: 'Reading the columns',
              md: 'Each line gives the interface’s address and two states. Status is the physical side: is it switched on, with a working cable? Protocol says whether it can carry traffic.\n\nHere’s switch S1. Its ports with a PC plugged in are up. `Gi0/1` is cabled to the router, and it’s down, because the router’s end is still switched off. Unlike a router’s interfaces, a switch’s ports start switched on.',
              setup: RS_S1, code: 'show ip interface brief' },
            { t: 'choice', q: 'An interface shows `administratively down`. What does that mean?',
              opts: ['It has been switched off with a command', 'Its cable is broken', 'Nothing is plugged into it', 'It has no address yet'], a: 0,
              why: '“Administratively” means someone chose to switch it off, or the factory did. A missing or broken cable shows as plain `down`.' },
            { t: 'learn', h: 'In detail',
              md: '`show interfaces` gives everything about an interface, and the first line is the one to read: whether it’s up, and whether its line protocol is up. Under that come its network card’s address and its speed.',
              setup: RS_S1, code: 'show interfaces fa0/1' },
            { t: 'blank', q: 'Choose the router’s first interface', code: `interface ___`, gaps: ['g0/0'],
              opts: ['g0/0', 'eth0', 'port1', 'gig'],
              why: '`g0/0` is short for GigabitEthernet0/0. A switch’s ports are often FastEthernet, such as `fa0/1`.' },
            { t: 'code', q: 'You’re on switch S1. Move up to privileged mode, and list its interfaces to see which ports have something plugged in.', starter: ``, setup: RS_S1, show: true,
              hint: '`enable`, then `show ip interface brief`.',
              sol: `enable\nshow ip interface brief` }
          ]
        },
        {
          id: 'rs2l2', title: 'An address for an interface', blurb: 'An address, a mask, and no shutdown',
          steps: [
            { t: 'learn', h: 'Inside an interface',
              md: 'To set up an interface, go into it with `interface g0/0` from configuration mode. The prompt becomes `(config-if)`, and every command now applies to that interface.\n\n`ip address` takes two numbers: the address, and the mask that says how big the network is. 255.255.255.0 means a /24 network: here, addresses 192.168.1.1 to 192.168.1.254.',
              code: 'enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nend\nshow ip interface brief' },
            { t: 'learn', h: 'Switching it on',
              md: 'The address is set, but the interface is still off. `no shutdown` switches it on. On these devices, `no` in front of a command undoes it, and `shutdown` is what switched it off.\n\nTwo messages arrive: the link is up, because there’s a working cable, and then the line protocol is up, so it can carry traffic.',
              code: 'enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nshow ip interface brief' },
            { t: 'choice', q: 'You’ve given g0/0 an address, and `show ip interface brief` still says `administratively down`. What’s missing?',
              opts: ['`no shutdown`', '`enable`', 'A mask', '`copy running-config startup-config`'], a: 0, mono: true,
              why: 'A router’s interfaces start switched off. The address can be set either way, but nothing flows until `no shutdown`.' },
            { t: 'learn', h: 'A note on the interface',
              md: '`description` adds a note to an interface. It changes nothing about how it works, but it tells the next person which cable goes where.\n\n`| section` after `show running-config` keeps one block of the settings: here, the one for the interface whose name contains 0/0.',
              code: 'enable\nconfigure terminal\ninterface g0/0\ndescription To switch S1\nend\nshow run | section 0/0' },
            { t: 'learn', h: 'Mistakes it catches',
              md: 'The router checks what it’s given. A network’s first address names the network itself, so it can’t go on an interface. And two interfaces can’t share a network: g0/0 already has 192.168.1.0, so g0/1 can’t join it.',
              setup: RS_LAN, code: 'enable\nconfigure terminal\ninterface g0/1\nip address 192.168.2.0 255.255.255.0\nip address 192.168.1.2 255.255.255.0' },
            { t: 'order', q: 'Put these in order, to give g0/1 an address and switch it on.',
              lines: ['configure terminal', 'interface g0/1', 'ip address 192.168.2.1 255.255.255.0', 'no shutdown'],
              why: 'Into configuration mode, into the interface, then its settings. The address and `no shutdown` can come either way round.' },
            { t: 'type', q: 'Type the mask for a /24 network, in the dotted form `ip address` takes.', answers: ['255.255.255.0'],
              why: 'A /24 has 24 ones then 8 zeros, which is three 255s and a 0. The Networking course explains masks in full.' },
            { t: 'code', q: 'Give g0/0 the address 192.168.1.1 with the mask 255.255.255.0, describe it as To switch S1, and switch it on.', starter: ``, setup: RS_R1,
              hint: 'Into the interface with `interface g0/0`, then `ip address 192.168.1.1 255.255.255.0`, `description To switch S1` and `no shutdown`.',
              sol: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription To switch S1\nno shutdown\nend` }
          ]
        },
        {
          id: 'rs2l3', title: 'Did it work?', blurb: 'Ping, and the router’s table of routes',
          steps: [
            { t: 'learn', h: 'Ping from the router',
              md: '`ping` sends five small test packets to an address. Each `!` is one that came back, and each `.` is one that didn’t come back in time.\n\nThe first one often fails. Before the router can send anything to PC1, it has to ask the network which card has PC1’s address, and it drops the first packet while it asks. The second ping has nothing to wait for.',
              setup: RS_LAN, code: 'enable\nping 192.168.1.10\nping 192.168.1.10' },
            { t: 'learn', h: 'Who answered',
              md: '`show arp` lists the addresses the router has matched to network cards since it started. PC1 is there now, because of the ping. The lines with `-` in the Age column are the router’s own.',
              setup: RS_LAN + '\n@ping R1 192.168.1.10', code: 'enable\nshow arp' },
            { t: 'choice', q: 'A ping from the router shows `.!!!!`. What’s the likeliest reason for the first dot?',
              opts: ['The router was asking which card has that address', 'One of the cables is loose, and keeps dropping out', 'The PC was busy, and refused the first packet', 'The address belongs to a different network'], a: 0,
              why: 'It’s normal the first time. A loose cable or a wrong address would lose all five, or come and go at random.' },
            { t: 'learn', h: 'Five dots',
              md: 'Five dots means nothing came back. Here the router has no interface on the 192.168.2.0 network, so it doesn’t know where to send the packets at all.',
              setup: RS_LAN, code: 'enable\nping 192.168.2.10' },
            { t: 'learn', h: 'The routing table',
              md: '`show ip route` lists every network the router knows how to reach. A `C` line is a network connected straight to one of its interfaces. An `L` line is its own address on that network.\n\nThe list at the top explains every letter, and only C and L matter for now. 192.168.2.0 isn’t there, which is why the last ping failed.',
              setup: RS_LAN, code: 'enable\nshow ip route' },
            { t: 'choice', q: 'In `show ip route`, what does a line starting with `C` mean?',
              opts: ['A network plugged straight into one of the router’s interfaces', 'A network the router has been told about by hand', 'A network that can’t be reached', 'The router’s own address on a network'], a: 0,
              why: 'C for connected. The router knows those networks simply because it has an interface on each, switched on, with an address.' },
            { t: 'code', q: 'The router’s g0/0 is set up. Bring up g0/1 with the address 192.168.2.1 and the mask 255.255.255.0. Then ping PC5 at 192.168.2.10.', starter: ``, setup: RS_LAN, show: true,
              hint: '`interface g0/1`, `ip address 192.168.2.1 255.255.255.0`, `no shutdown`, then `end` and `ping 192.168.2.10`.',
              sol: `enable\nconfigure terminal\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\nend\nping 192.168.2.10` }
          ]
        },
        {
          id: 'rs2l4', title: 'Build: a router for two rooms', blurb: 'Three stages, from a new box to two networks', build: true,
          steps: [
            { t: 'learn', h: 'Two rooms, one router', fig: 'rs-office',
              md: 'The office has two rooms. PCs 1 to 4 are on switch S1, in the 192.168.1.0/24 network. PC5 is on switch S2, in 192.168.2.0/24. The router sits between them, and it’s fresh from the box.\n\nThis build has three stages, and your commands carry over from each stage to the next.' },
            { t: 'code', q: 'Stage 1. Name the router R1. Then give g0/0 the address 192.168.1.1 with the mask 255.255.255.0, describe it as Room 1, and switch it on.', starter: ``,
              nudge: 'Everything here is in configuration mode. `interface g0/0` takes you inside the interface for its three settings.',
              hint: '`hostname R1` in configuration mode, then `interface g0/0` and its three settings.',
              sol: `enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription Room 1\nno shutdown` },
            { t: 'code', carry: true, show: true, q: 'Stage 2. Do the same for g0/1: the address 192.168.2.1, the same mask, and the description Room 2. Then go back to privileged mode, and ping PC1 at 192.168.1.10 and PC5 at 192.168.2.10.',
              starter: `enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription Room 1\nno shutdown\n`,
              must: [[/ping\s+192\.168\.1\.10/, 'Ping PC1 at 192.168.1.10 as well as PC5.']],
              nudge: 'You can go from one interface straight into another. Pings are sent from `#`, so leave configuration mode first.',
              hint: '`interface g0/1` works from inside g0/0. Then `end`, `ping 192.168.1.10` and `ping 192.168.2.10`.',
              sol: `enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription Room 1\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\ndescription Room 2\nno shutdown\nend\nping 192.168.1.10\nping 192.168.2.10` },
            { t: 'code', carry: true, show: true, q: 'Stage 3. Save the settings, so a restart keeps them. Then list the interfaces one last time.',
              starter: `enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription Room 1\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\ndescription Room 2\nno shutdown\nend\nping 192.168.1.10\nping 192.168.2.10\n`,
              nudge: 'Saving copies the running configuration into the startup configuration, from `#`.',
              hint: '`copy running-config startup-config`, then `show ip interface brief`.',
              sol: `enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\ndescription Room 1\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\ndescription Room 2\nno shutdown\nend\nping 192.168.1.10\nping 192.168.2.10\ncopy running-config startup-config\nshow ip interface brief`,
              why: 'Two networks, one router between them, and a save. That’s the first job on almost every router: the rest of the course adds to it.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'rs3', title: 'Switches and VLANs',
      lessons: [
        {
          id: 'rs3l1', title: 'What a switch knows', blurb: 'Card addresses, and an address for the switch',
          steps: [
            { t: 'learn', h: 'A switch learns by itself',
              md: 'A switch works straight out of the box. Every message that arrives carries the address of the network card that sent it, its MAC address. The switch remembers which port each one came in on, and from then on sends traffic for that card to that port only.\n\n`show mac address-table` shows what it has learnt. Each PC is on a port of its own.',
              setup: RS_S1, code: 'enable\nshow mac address-table' },
            { t: 'choice', q: 'How does a switch learn which port a PC is on?',
              opts: ['From the card address on the messages that PC sends', 'Someone types it in for each port', 'It asks the router', 'From the PC’s IP address'], a: 0,
              why: 'Each message carries its sender’s MAC address. A switch notes where it came in, and needs no setting up to do it.' },
            { t: 'learn', h: 'The router appears too',
              md: 'The router’s card shows up on port `Gi0/1` once the router has sent something. Here it was set up, and has pinged PC1.',
              setup: RS_LAN + '\n@ping R1 192.168.1.10\n' + RS_S1, code: 'enable\nshow mac address-table' },
            { t: 'learn', h: 'An address for the switch itself',
              md: 'A switch passes traffic along without an address of its own. To manage it over the network, or to ping from it, it needs one, on a virtual interface: `interface vlan 1`. It starts switched off.\n\n`ip default-gateway` tells the switch where to send anything for another network, which is the router.',
              setup: RS_LAN + '\n' + RS_S1, code: 'enable\nconfigure terminal\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nexit\nip default-gateway 192.168.1.1\nend\nping 192.168.1.1' },
            { t: 'learn', h: 'Not on a port',
              md: 'A switch’s ports don’t take addresses. Try, and the switch refuses at the word `address`.',
              setup: RS_S1, code: 'enable\nconfigure terminal\ninterface fa0/1\nip address 192.168.1.2 255.255.255.0' },
            { t: 'choice', q: 'Where does a switch’s own address go?',
              opts: ['On `interface vlan 1`', 'On port `fa0/1`', 'On the router’s g0/0', 'Nowhere: a switch can’t have one'], a: 0,
              why: 'The switch’s address belongs to the switch as a whole, so it goes on the virtual interface for VLAN 1 rather than on any one port.' },
            { t: 'code', q: 'Give switch S1 the address 192.168.1.2 with the mask 255.255.255.0, and switch that interface on. Set its default gateway to the router, 192.168.1.1. Then ping the router.', starter: ``, setup: RS_LAN + '\n' + RS_S1, show: true,
              hint: '`interface vlan 1`, its address, `no shutdown`, then `exit` and `ip default-gateway 192.168.1.1`. Ping from `#`.',
              sol: `enable\nconfigure terminal\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nexit\nip default-gateway 192.168.1.1\nend\nping 192.168.1.1` }
          ]
        },
        {
          id: 'rs3l2', title: 'VLANs', blurb: 'One switch, separate networks',
          steps: [
            { t: 'learn', h: 'Keeping people apart', fig: 'rs-vlan',
              md: 'Staff and visitors plug into the same switch, and they shouldn’t be able to reach each other. A VLAN, short for virtual LAN, splits one switch into separate networks. Ports in different VLANs can’t talk at all, as if they were on different switches.\n\nEvery port starts in VLAN 1. `show vlan brief` lists the VLANs and their ports.',
              setup: RS_S1, code: 'enable\nshow vlan brief' },
            { t: 'learn', h: 'Make a VLAN',
              md: '`vlan 10` makes VLAN 10 and goes into it, and `name` gives it a name people can read. The four at the bottom of the list, 1002 to 1005, are left over from kinds of network nobody uses now, and switches like this one always have them.',
              setup: RS_S1, code: 'enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\nend\nshow vlan brief' },
            { t: 'learn', h: 'Put ports in it',
              md: 'Inside a port, `switchport mode access` makes it an ordinary port for one device, and `switchport access vlan 10` puts it in VLAN 10.\n\n`interface range` sets up several ports at once: `fa0/1 - 2` is ports 1 and 2.',
              setup: RS_S1 + '\nvlan 10\nname STAFF', code: 'enable\nconfigure terminal\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\nend\nshow vlan brief' },
            { t: 'choice', q: 'Two PCs are plugged into one switch. One is in VLAN 10, and one is in VLAN 20. Can they ping each other?',
              opts: ['No: different VLANs are separate networks', 'Yes: they’re on the same switch', 'Only if they have the same mask', 'Only from the PC in the lower VLAN'], a: 0,
              why: 'Nothing passes between VLANs inside the switch. Joining them takes a router, which comes in Level 2.' },
            { t: 'learn', h: 'Seen from a PC',
              md: 'The PCs have a command prompt too, and here the console is on PC1, in VLAN 10. PC2 is also in VLAN 10, and answers. PC3 has an address on the same network, but it’s in VLAN 20, so nothing gets through.',
              setup: RS_VLANS + '\n@console PC1', code: 'ping 192.168.1.11\nping 192.168.1.12' },
            { t: 'learn', h: 'A VLAN that isn’t there yet',
              md: 'Put a port in a VLAN that hasn’t been made, and the switch makes it for you, with a name like VLAN0030. It’s tidier to make and name the VLAN first.',
              setup: RS_S1, code: 'enable\nconfigure terminal\ninterface fa0/5\nswitchport mode access\nswitchport access vlan 30' },
            { t: 'blank', q: 'Put the port in VLAN 10', code: `switchport ___ vlan 10`, gaps: ['access'],
              opts: ['access', 'mode', 'trunk', 'port'],
              why: 'An access port carries one VLAN, for one device. `switchport mode access` says it’s that kind of port, and `switchport access vlan` says which VLAN.' },
            { t: 'code', q: 'Make VLAN 10, called STAFF, and put ports fa0/1 and fa0/2 in it as access ports. Then show the VLANs.', starter: ``, setup: RS_S1, show: true,
              hint: '`vlan 10`, `name STAFF`, then `interface range fa0/1 - 2`, `switchport mode access` and `switchport access vlan 10`. Finish with `end` and `show vlan brief`.',
              sol: `enable\nconfigure terminal\nvlan 10\nname STAFF\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\nend\nshow vlan brief` }
          ]
        },
        {
          id: 'rs3l3', title: 'Build: staff and guests', blurb: 'Three stages: VLANs, ports, then labels', build: true,
          steps: [
            { t: 'learn', h: 'Two groups, one switch', fig: 'rs-vlan',
              md: 'Switch S1 has four PCs. PC1 and PC2 belong to staff, on ports 1 and 2. PC3 and PC4 are for visitors, on ports 3 and 4. Visitors should get nowhere near the staff machines.\n\nThis build has three stages, and your commands carry over.',
              setup: RS_S1, code: 'enable\nshow vlan brief' },
            { t: 'code', setup: RS_S1, q: 'Stage 1. Make VLAN 10, called STAFF, and VLAN 20, called GUESTS.', starter: ``,
              nudge: '`vlan 10` makes the VLAN and goes into it, where `name` gives it its name.',
              hint: '`vlan 10`, `name STAFF`, then `vlan 20` and `name GUESTS`, in configuration mode.',
              sol: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS` },
            { t: 'code', setup: RS_S1, carry: true, show: true, q: 'Stage 2. Put ports fa0/1 and fa0/2 in VLAN 10, and fa0/3 and fa0/4 in VLAN 20, all as access ports. Then show the VLANs.',
              starter: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\n`,
              nudge: '`interface range` takes ports 1 and 2 together. Each port needs its mode and its VLAN.',
              hint: 'Two ranges: `interface range fa0/1 - 2`, then `interface range fa0/3 - 4`, each with `switchport mode access` and its `switchport access vlan`.',
              sol: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\nend\nshow vlan brief` },
            { t: 'code', setup: RS_S1, carry: true, q: 'Stage 3. Label the ports, so the next person knows: describe fa0/1 and fa0/2 as Staff, and fa0/3 and fa0/4 as Guests. Then save.',
              starter: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\nend\nshow vlan brief\n`,
              nudge: 'Back into configuration mode, then each range again with a `description`. Save from `#`.',
              hint: '`configure terminal`, then each range with `description Staff` or `description Guests`. Finish with `end` and `copy running-config startup-config`.',
              sol: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\nend\nshow vlan brief\nconfigure terminal\ninterface range fa0/1 - 2\ndescription Staff\ninterface range fa0/3 - 4\ndescription Guests\nend\ncopy running-config startup-config`,
              why: 'Staff and guests now share a switch without sharing a network. Letting the two talk in a controlled way needs a router, which is where Level 2 begins.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'rs4', title: 'Locking the door',
      lessons: [
        {
          id: 'rs4l1', title: 'Passwords', blurb: 'Who can get in, and how far',
          steps: [
            { t: 'learn', h: 'Anyone with a cable',
              md: 'At the moment, anyone who plugs into the console can do anything. Two passwords fix that: one that `enable` asks for, and one for the console itself.\n\n`enable secret` sets the first. After that, `enable` asks for it, and the line after `enable` is the password. Nothing shows as it’s typed.',
              setup: RS_R1, code: 'enable\nconfigure terminal\nenable secret Teal4Door\nend\ndisable\nenable\nTeal4Door' },
            { t: 'learn', h: 'The console password',
              md: 'Under `line console 0`, `password` sets the console’s password and `login` says to ask for it. Here the session is ended with `exit`, and the router asks before letting anyone back in.',
              setup: RS_R1, code: 'enable\nconfigure terminal\nline console 0\npassword Pine2Gate\nlogin\nend\nexit\nPine2Gate' },
            { t: 'choice', q: 'You set a console password, and the router never asks for it. What was left out?',
              opts: ['`login`', '`no shutdown`', '`enable secret`', '`end`'], a: 0, mono: true,
              why: '`password` only stores it. `login` is what tells the line to ask.' },
            { t: 'learn', h: 'Plain to read',
              md: 'Look at the settings. The enable secret is scrambled, but the console password is there for anyone who can see the screen.\n\n`service password-encryption` scrambles every plain password in the settings. It’s a weak scramble that tools undo in seconds, so it only stops people reading over your shoulder. A `secret` is the strong kind.',
              setup: RS_R1 + '\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin', code: 'enable\nTeal4Door\nshow run | include secret|password\nconfigure terminal\nservice password-encryption\ndo show run | include password' },
            { t: 'choice', q: 'Why use `enable secret` rather than `enable password`?',
              opts: ['The secret is stored in a form that can’t easily be turned back', 'Only the secret works on new routers', 'The secret can be longer', 'A password shows on the screen as it’s typed'], a: 0,
              why: '`enable password` is kept as plain text, or with the weak scramble at best. Always use `secret`.' },
            { t: 'learn', h: 'A warning at the door',
              md: '`banner motd` sets a message that everyone sees when they connect. The character straight after `motd` marks where it starts, and the same character marks where it ends.\n\nA warning makes nothing illegal that wasn’t already, but nobody who sees it can say they didn’t know they weren’t allowed in.',
              setup: RS_R1, code: 'enable\nconfigure terminal\nbanner motd #Authorised staff only#\nend\nexit' },
            { t: 'type', q: 'In configuration mode, type the command that sets the enable secret to Teal4Door.', answers: ['enable secret Teal4Door'],
              why: 'The secret is case-sensitive, like every password on these devices.' },
            { t: 'code', q: 'Lock the router down. Set the enable secret Teal4Door. On the console, set the password Pine2Gate and make the router ask for it. Then scramble the plain passwords.', starter: ``, setup: RS_R1,
              hint: '`enable secret Teal4Door`, then `line console 0`, `password Pine2Gate`, `login` and `exit`. Last, `service password-encryption`.',
              sol: `enable\nconfigure terminal\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin\nexit\nservice password-encryption\nend` }
          ]
        },
        {
          id: 'rs4l2', title: 'SSH, not Telnet', blurb: 'Logging in over the network, safely',
          steps: [
            { t: 'learn', h: 'Getting in from elsewhere',
              md: 'Engineers rarely stand next to the router with a cable. They log in over the network, on the router’s virtual lines, called vty lines. The old way, Telnet, sends everything as plain text, passwords included, so anyone on the path can read it. SSH encrypts it all.\n\nSSH needs four things: a name for the router, a domain name, a pair of keys, and a user to log in as. This router has a name and nothing else yet.',
              setup: RS_R1, code: 'enable\nshow ip ssh' },
            { t: 'learn', h: 'Keys',
              md: '`ip domain-name` sets the domain. Then `crypto key generate rsa` makes the keys, which are named after the router and its domain. 2048 bits is a sensible size. SSH switches itself on as soon as the keys exist.',
              setup: RS_R1, code: 'enable\nconfigure terminal\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nend\nshow ip ssh' },
            { t: 'learn', h: 'Version 2 only',
              md: 'The first version of SSH has known weaknesses. `ip ssh version 2` turns it off, leaving only version 2.',
              setup: RS_KEYS, code: 'enable\nconfigure terminal\nip ssh version 2\ndo show ip ssh' },
            { t: 'learn', h: 'Users, and the vty lines',
              md: '`username` adds a user to the router’s own list. Then, on the vty lines, `login local` asks for a user name and password from that list, and `transport input ssh` lets SSH in and keeps Telnet out.\n\nA router like this one has five vty lines, numbered 0 to 4, and they’re set up together.',
              setup: RS_KEYS, code: 'enable\nconfigure terminal\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\nend\nshow run | section vty' },
            { t: 'choice', q: 'Why is Telnet a bad way to log in to a router?',
              opts: ['It sends passwords as plain text anyone can read', 'It’s far slower than SSH over a busy network', 'A router accepts only one Telnet session at a time', 'It needs a special cable to reach the router'], a: 0,
              why: 'Anyone who can see the traffic, on the same Wi-Fi or a link on the way, can read a Telnet password as it goes by.' },
            { t: 'order', q: 'Put these in the order SSH needs them.',
              lines: ['hostname R1', 'ip domain-name office.example', 'crypto key generate rsa modulus 2048', 'ip ssh version 2'],
              why: 'The keys are named after the router and its domain, so both come first. Version 2 can only be required once there are keys.' },
            { t: 'learn', h: 'In the wrong order',
              md: 'Try to make keys before there’s a domain, or while the router still has its factory name, and it says what’s missing.',
              code: 'enable\nconfigure terminal\ncrypto key generate rsa modulus 2048\nhostname R1\ncrypto key generate rsa modulus 2048' },
            { t: 'code', q: 'Set up SSH on R1. Use the domain office.example and 2048-bit keys, and allow only version 2. Add the user admin with the secret Blue7Kite. On vty lines 0 to 4, check the router’s own user list, and let only SSH in.', starter: ``, setup: RS_R1,
              hint: '`ip domain-name`, `crypto key generate rsa modulus 2048`, `ip ssh version 2`, `username admin secret Blue7Kite`, then `line vty 0 4` with `login local` and `transport input ssh`.',
              sol: `enable\nconfigure terminal\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\nend` }
          ]
        },
        {
          id: 'rs4l3', title: 'Build: a new switch, set up properly', blurb: 'The checklist every new switch gets', build: true,
          steps: [
            { t: 'learn', h: 'Before it joins the network',
              md: 'A new switch is on the desk, plugged into the office. Before anyone relies on it, it gets the same treatment as every device: a name, passwords, a warning, an address to manage it by, SSH, and a save.\n\nThis build has three stages, and your commands carry over. A switch has sixteen vty lines, numbered 0 to 15.',
              setup: RS_LAN + '\n@on S1', code: 'show ip interface brief' },
            { t: 'code', setup: RS_LAN + '\n@on S1', q: 'Stage 1. Name the switch S1. Turn off the look-up of mistyped words with `no ip domain-lookup`, and set the enable secret Teal4Door.', starter: ``,
              nudge: 'All three are configuration-mode commands: a name, look-ups off, and the secret.',
              hint: 'In configuration mode: `hostname S1`, `no ip domain-lookup` and `enable secret Teal4Door`.',
              sol: `enable\nconfigure terminal\nhostname S1\nno ip domain-lookup\nenable secret Teal4Door` },
            { t: 'code', setup: RS_LAN + '\n@on S1', carry: true, q: 'Stage 2. On the console, set the password Pine2Gate and ask for it. Add the banner Authorised staff only, between # signs. Give the switch the address 192.168.1.2, mask 255.255.255.0, on interface vlan 1, switch it on, and set its default gateway to 192.168.1.1.',
              starter: `enable\nconfigure terminal\nhostname S1\nno ip domain-lookup\nenable secret Teal4Door\n`,
              nudge: 'The console password lives under `line console 0`. The switch’s address goes on `interface vlan 1`.',
              hint: '`line console 0` with `password Pine2Gate` and `login`. `banner motd #Authorised staff only#`. Then `interface vlan 1` with its address and `no shutdown`, and `ip default-gateway 192.168.1.1`.',
              sol: `enable\nconfigure terminal\nhostname S1\nno ip domain-lookup\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin\nbanner motd #Authorised staff only#\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1` },
            { t: 'code', setup: RS_LAN + '\n@on S1', carry: true, q: 'Stage 3. Set up SSH: the domain office.example, 2048-bit keys and version 2 only. Add the user admin with the secret Blue7Kite. On vty lines 0 to 15, check the user list and let only SSH in. Then save.',
              starter: `enable\nconfigure terminal\nhostname S1\nno ip domain-lookup\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin\nbanner motd #Authorised staff only#\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n`,
              nudge: 'The same steps as on the router, with the switch’s sixteen vty lines, `0 15`. Save last.',
              hint: 'The same SSH steps as the router, with `line vty 0 15`. Finish with `end` and `copy running-config startup-config`.',
              sol: `enable\nconfigure terminal\nhostname S1\nno ip domain-lookup\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin\nbanner motd #Authorised staff only#\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 15\nlogin local\ntransport input ssh\nend\ncopy running-config startup-config`,
              why: 'That completes Level 1. It’s the checklist real engineers run on every new device, and you can now do it from memory with the help of `?`.' }
          ]
        }
      ]
    }
  ]
};
