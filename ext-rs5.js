/* Routers and switches, Level 5 (units rs17 to rs20): looking after a network as a professional does. One list of people for every
   device (AAA with RADIUS, and local users when the server doesn't answer) and doors closed (login block-for, scrypt, the web page
   off); Wi-Fi from the wired side (channels, SSIDs as VLANs, the port an access point needs, power, a guest network); copies on a TFTP
   server, configure replace, and an upgrade you can undo; then networks run by programs (JSON, RESTCONF, Ansible), an office built from
   nothing, and a broken one put right. The practice network gained what each needs (sim-rs.js, Level 5). Code from other systems (JSON,
   YAML, web requests) is shown and not run: those cards have `norun`. */
/* R1 with the office on g0/0 and the server room on g0/1, where SRV is at 192.168.2.20. */
var RS5_BASE = RS2_LAN + '\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@pc SRV 192.168.2.20/24 192.168.2.1\n@cable SRV fa0 S2 fa0/2\n';
/* S1, at 192.168.1.2, to sign in to R1 from; and SSH on R1, with the one local user, admin. */
var RS5_S1 = '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n@on R1\n';
var RS5_SSH = 'ip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\nexit\n';
/* SRV as the RADIUS server: sam may do anything (level 15), ali may look (level 1). */
var RS5_RAD = '@radius SRV Loop-Key-7\n@user SRV sam Green5Lamp 15\n@user SRV ali Slow3River\n';
var RS5_IN = RS5_BASE + RS5_RAD + RS5_S1 + RS5_SSH;
var RS5_SERVER = 'aaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\n';
var RS5_AAA = RS5_SERVER + 'aaa authentication login default group radius local\n';
/* R1 as someone left it: old-style sign-in, both web servers on, and nothing watching. */
var RS5_OPEN = RS5_BASE + RS5_RAD + RS5_S1 + RS5_SSH + 'ip http server\nip http secure-server\nlogging buffered\n@console R1';
/* Wi-Fi. AP1 stands in for an access point: a small switch whose Fa0/1 is its Staff SSID (LAPTOP is on it) and Fa0/2 its Guest SSID
   (PHONE is), each put in its VLAN, with a trunk towards S1's g0/2. S1's port isn't set up in RS5_AP0. */
var RS5_AP = '@switch AP1\n@cable AP1 g0/1 S1 g0/2\n@pc LAPTOP dhcp\n@pc PHONE dhcp\n@cable LAPTOP fa0 AP1 fa0/1\n@cable PHONE fa0 AP1 fa0/2\n@on AP1\nhostname AP1\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\nvlan 99\nname APS\n' +
  'interface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\n';
var RS5_VL = '@on S1\nhostname S1\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\nvlan 99\nname APS\n';
var RS5_AP0 = RS5_AP + RS5_VL + '@console S1';
var RS5_WIFI = RS5_AP + RS5_VL + 'interface g0/1\nswitchport mode trunk\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\n@on R1\nhostname R1\n';
var RS5_WSUB = 'interface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\n';
/* SRV as a TFTP server, with the new software on it; and R1's settings copied there as r1-confg. */
var RS5_TFTP = RS5_BASE + '@tftp SRV\n';
var RS5_SAVED = RS5_TFTP + 'do copy running-config tftp:\n192.168.2.20\nr1-confg\n';
var RS5_NEW = RS5_TFTP + '@file SRV practice-router-2.bin\n';
var RS5_GOT = RS5_NEW + 'do copy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\n';
/* An office to build from nothing: only S1 can be reached, by SSH, as admin. WEB is out on the internet, beyond the provider's ISP. */
var RS5_WEB = '@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown\n';
var RS5_S1SSH = '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin privilege 15 secret Blue7Kite\nline vty 0 15\nlogin local\ntransport input ssh\nexit\n';
var RS5_EMPTY = RS5_WEB + '@dhcp PC1 PC2 PC3 PC4\n' + RS5_S1SSH + '@saved\n@console R1';
/* The same office, built, with three faults: S1's trunk leaves VLAN 20 out, the guests' pool names the wrong gateway, and the NAT list
   has the old network in place of the staff's. */
var RS5_BROKEN = RS5_WEB + '@dhcp PC1 PC2 PC3 PC4\n' + RS5_S1SSH + 'vlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\n' +
  'interface g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 1,10\nexit\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\nip nat inside\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nip nat inside\n' +
  'interface g0/2\nip address 203.0.113.2 255.255.255.252\nip nat outside\nno shutdown\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\n' +
  'ip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.254\ndns-server 1.1.1.1\nexit\n' +
  'ip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.1.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\n@saved\n@console R1';
COURSE_RS.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'rs17', title: 'Who’s allowed in',
    lessons: [
      {
        id: 'rs17l1', title: 'One list of people', blurb: 'AAA, and a server that knows everyone',
        steps: [
          { t: 'learn', h: 'Twenty routers, twenty lists', fig: 'rs-aaa',
            md: 'So far each device has had its own users, with `username` and `login local`. With twenty devices, a new colleague means twenty changes, and someone leaving means twenty more, none of which may be missed.\n\nAAA puts the list in one place. The letters are for three questions: authentication, who are you; authorisation, what may you do; and accounting, what did you do. (Cisco’s commands spell the second one `authorization`.) A server answers them, and every router and switch asks it.' },
          { t: 'learn', h: 'RADIUS or TACACS+',
            md: 'Devices ask that server in one of two languages.\n\nRADIUS is the open standard, over UDP ports 1812 and 1813, and it’s also what Wi‑Fi sign-ins use. It hides only the password in each request.\n\nTACACS+ was designed by Cisco, runs over TCP, and hides the whole message. It keeps the three questions apart, so it can approve or refuse each command someone types.' },
          { t: 'choice', q: 'A bank wants every command typed on its routers checked against what that person may do. Which suits it?',
            opts: ['TACACS+, which can approve each command', 'RADIUS, since it’s the open standard', 'RADIUS, because it runs over UDP', '`login local`, with a user for each person'], a: 0,
            why: 'TACACS+ separates authorisation from authentication, so the router can ask about each command. RADIUS answers both at once, when the person signs in.' },
          { t: 'learn', h: 'Turning it on', setup: RS5_IN + '@console R1',
            md: 'SRV, at 192.168.2.20, is the office’s RADIUS server. `aaa new-model` hands sign-ins to AAA, and `radius server OFFICE` says where the server is, with its two ports and a key both sides know.\n\nCisco has a warning here. From the moment you type `aaa new-model`, every remote line checks user names, and `login local` is gone. So make a user on the router first, as R1 has with `admin`, or you can lock yourself out.',
            code: 'enable\nconfigure terminal\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nend\nshow running-config | section aaa|radius' },
          { t: 'learn', h: 'Asking before relying on it', setup: RS5_IN + RS5_SERVER + '@console R1',
            md: '`test aaa` asks the server about one name and password, without anyone signing in. `legacy` picks the simpler kind of test. Sam is on the server’s list. The second test has a wrong password, and the server says no.',
            code: 'enable\ntest aaa group radius sam Green5Lamp legacy\ntest aaa group radius sam Blue5Lamp legacy' },
          { t: 'learn', h: 'No answer at all', oops: true, setup: RS5_IN + 'aaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20\nkey Loop-Key-7\n@console R1',
            md: 'Here the ports were left out. IOS then uses 1645 and 1646, which RADIUS used before 1812 and 1813 became its own, and this server doesn’t listen there. So nothing comes back.\n\nA key that doesn’t match looks the same. The router can’t trust the reply, so it counts as no answer.',
            code: 'enable\nshow running-config | section radius\ntest aaa group radius sam Green5Lamp legacy' },
          { t: 'learn', h: 'Where to check, in order', setup: RS5_IN + RS5_AAA + '@console S1',
            md: 'A method list says where names are checked. `aaa authentication login default group radius local` means: ask the RADIUS servers, then the router’s own users. `default` covers every line that hasn’t been given another list, the console included.\n\nR1 has that line now. From S1, Sam signs in to it over SSH with a password that only SRV knows.',
            code: 'enable\nssh -l sam 192.168.1.1\nGreen5Lamp\nexit' },
          { t: 'choice', q: 'With `group radius local`, the server says Sam’s password is wrong. What does the router do?',
            opts: ['Refuses Sam: a no from the server is final', 'Tries Sam’s password in its own list of users', 'Asks the server again, up to three times', 'Lets Sam in, but only in user mode'], a: 0,
            why: 'The next method is tried only when the one before gives no answer. A no is an answer. Otherwise anyone barred on the server could try their luck with the router’s own list.' },
          { t: 'learn', h: 'When the server is down', setup: RS5_IN + RS5_AAA + '@unplug SRV fa0\n@console S1',
            md: 'That’s what `local` at the end is for. SRV has been unplugged here, so nobody answers, and the router turns to its own list, where `admin` is.\n\nWhile the server is up, though, `admin` is refused, since SRV doesn’t know that name. Keep the local user for emergencies, with its password somewhere safe.',
            code: 'enable\nssh -l admin 192.168.1.1\nBlue7Kite\nexit' },
          { t: 'code', q: 'R1 has the user `admin`. Turn AAA on, and add the RADIUS server `OFFICE` at 192.168.2.20, on ports 1812 and 1813, with the key `Loop-Key-7`. Check sign-ins with RADIUS, then the router’s own users. Then test the name `sam` with the password `Green5Lamp`.', starter: ``, setup: RS5_IN + '@console R1', show: true,
            hint: '`aaa new-model`, `radius server OFFICE`, then `address ipv4 192.168.2.20 auth-port 1812 acct-port 1813` and `key Loop-Key-7`. `aaa authentication login default group radius local`, `end`, and `test aaa group radius sam Green5Lamp legacy`.',
            sol: `enable\nconfigure terminal\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy` }
        ]
      },
      {
        id: 'rs17l2', title: 'Doors that stay shut', blurb: 'Guessers, slow hashes and services nobody uses',
        steps: [
          { t: 'learn', h: 'What each person may do', setup: RS5_IN + RS5_AAA + 'aaa authorization exec default group radius local\n@console S1',
            md: 'Signed in with AAA, everyone starts at `>`, whatever level they have. `aaa authorization exec default group radius local` lets the server decide instead. On SRV, Sam has level 15, so Sam starts at `#`. Ali has level 1, and starts at `>`.',
            code: 'enable\nssh -l sam 192.168.1.1\nGreen5Lamp\nexit\nssh -l ali 192.168.1.1\nSlow3River\nexit' },
          { t: 'learn', h: 'Someone who guesses', setup: RS5_IN + 'login block-for 120 attempts 3 within 60\n@console S1',
            md: 'A program can try thousands of passwords an hour, day and night. `login block-for 120 attempts 3 within 60` spoils that. After 3 wrong passwords within 60 seconds, the router refuses every new sign-in over the network for 120 seconds.\n\nThis R1 has it. Three wrong passwords from S1, and the next try doesn’t even get a password prompt.',
            code: 'enable\nssh -l admin 192.168.1.1\nletmein\npassword\ncisco\nssh -l admin 192.168.1.1' },
          { t: 'learn', h: 'What the router saw', setup: RS5_IN + 'logging buffered\nlogin block-for 120 attempts 3 within 60\nlogin on-failure log\n@guess S1 192.168.1.1 admin 3\n@console R1',
            md: 'On R1’s console, `show login` says the router is in quiet mode, and for how much longer. `show login failures` says who tried, and from where. With `login on-failure log`, each failure is a log message too, which your syslog server can keep.',
            code: 'enable\nshow login\nshow login failures' },
          { t: 'learn', h: 'A door for you', setup: RS5_IN + 'login block-for 120 attempts 3 within 60\n@console R1',
            md: 'Quiet mode shuts everyone out, you included. Someone could keep you out of your own router by guessing badly on purpose.\n\nSo name the addresses that still get in, in a standard access list, and give it to `login quiet-mode access-class`. Here that’s S1’s address, and nobody else’s.',
            code: 'enable\nconfigure terminal\nip access-list standard ADMINS\npermit host 192.168.1.2\nexit\nlogin quiet-mode access-class ADMINS\nend\nshow running-config | include login' },
          { t: 'choice', q: 'What does `login block-for 100 attempts 5 within 30` do?',
            opts: ['Blocks sign-ins for 100 s after 5 misses in 30 s', 'Blocks sign-ins for 30 s after 5 misses in 100 s', 'Blocks the user for 100 s after 30 misses', 'Signs people out after 100 s, five at a time'], a: 0,
            why: 'The first number is how long the door stays shut. Then come how many misses, and in how many seconds. It’s the whole router that stops answering, not one user.' },
          { t: 'learn', h: 'Hashes that take time', setup: RS5_IN + '@console R1',
            md: 'The number before a stored password says how it’s kept. 0 is plain text. 7 is the weak scramble from `service password-encryption`, which anyone can undo. 5 is an MD5 hash, quick to compute, so quick to guess at. 8 and 9 were designed to be slow, and 9, scrypt, needs plenty of memory as well.\n\n`algorithm-type scrypt` before `secret` asks for type 9.',
            code: 'enable\nconfigure terminal\nenable algorithm-type scrypt secret Teal4Door\nusername admin algorithm-type scrypt secret Blue7Kite\nend\nshow running-config | include secret' },
          { t: 'learn', h: 'Nothing on that you don’t use', setup: RS5_IN + 'ip http server\nip http secure-server\n@console R1',
            md: 'Every service that listens is one more way in. Many Cisco devices can serve a web page for their settings, and `ip http server` serves it unencrypted. If nobody uses it, turn both kinds off.\n\nThe same goes for CDP on ports that face strangers, and for sessions left open. `exec-timeout` closes those after ten minutes unless you change it.',
            code: 'enable\nshow running-config | include http\nconfigure terminal\nno ip http server\nno ip http secure-server\nend\nshow running-config | include http' },
          { t: 'learn', h: 'Two more you’ll meet',
            md: 'SNMP lets a monitoring system read a device’s counters. Versions 1 and 2c send their password, the community string, as plain text. Version 3 signs people in and can encrypt, so choose that.\n\n802.1X guards a switch port, or a Wi‑Fi network, with a sign-in. Until the person or the computer has been checked by the RADIUS server, the port passes nothing else. It answers the question port security can’t: not which card is this, but who.' },
          { t: 'choice', q: 'A visitor plugs a laptop into a meeting room’s socket. The switch port uses 802.1X. What happens?',
            opts: ['Nothing passes until the visitor signs in', 'The port is err-disabled straight away', 'It works, but only as fast as Wi‑Fi', 'It works until the MAC address changes'], a: 0,
            why: 'The switch asks for a sign-in and checks it with the RADIUS server. Many offices put anyone who can’t sign in on a guest VLAN.' },
          { t: 'code', q: 'On R1, block sign-ins for 120 seconds after 3 wrong passwords within 60 seconds, and log each failure. Turn off both of its web servers. Then show how sign-ins are being watched.', starter: ``, setup: RS5_IN + 'ip http server\nip http secure-server\n@console R1', show: true,
            hint: '`login block-for 120 attempts 3 within 60`, `login on-failure log`, `no ip http server`, `no ip http secure-server`, then `end` and `show login`.',
            sol: `enable\nconfigure terminal\nlogin block-for 120 attempts 3 within 60\nlogin on-failure log\nno ip http server\nno ip http secure-server\nend\nshow login` }
        ]
      },
      {
        id: 'rs17l3', title: 'Build: locking R1 down', blurb: 'Three stages: sign-ins, guessers, then what’s left open', build: true,
        steps: [
          { t: 'learn', h: 'A router as it was left', setup: RS5_OPEN,
            md: 'R1 works, and it’s wide open. Its one user is stored as an MD5 hash, nothing slows a guesser down, sessions wait ten minutes, and it serves two web pages nobody reads. SRV, the RADIUS server, is ready at 192.168.2.20, and Sam is on its list.\n\nThis build has three stages, and your commands carry over.',
            code: 'enable\nshow running-config | include username|http|login' },
          { t: 'code', setup: RS5_OPEN, starter: ``, show: true,
            q: 'Stage 1. Store admin’s password, `Blue7Kite`, with scrypt. Turn AAA on, add the RADIUS server `OFFICE` at 192.168.2.20, ports 1812 and 1813, key `Loop-Key-7`, and check sign-ins with RADIUS, then local users. Then test `sam` with `Green5Lamp`.',
            nudge: 'Do the user first, so there’s a way in whatever happens. Then the server, and then the list of methods.',
            hint: '`username admin algorithm-type scrypt secret Blue7Kite`, `aaa new-model`, `radius server OFFICE` with its `address ipv4` and `key`, `aaa authentication login default group radius local`, then `test aaa group radius sam Green5Lamp legacy` from `#`.',
            sol: `enable\nconfigure terminal\nusername admin algorithm-type scrypt secret Blue7Kite\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy` },
          { t: 'code', setup: RS5_OPEN, carry: true, show: true,
            q: 'Stage 2. Block sign-ins for 120 seconds after 3 wrong passwords within 60, except from the addresses in a standard list called `ADMINS`, which permits S1, 192.168.1.2. Log failures. Then show how sign-ins are watched.',
            starter: `enable\nconfigure terminal\nusername admin algorithm-type scrypt secret Blue7Kite\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy\n`,
            nudge: 'The list first, with one `permit host` line. Then three commands that start with `login`.',
            hint: '`ip access-list standard ADMINS`, `permit host 192.168.1.2`, then `login block-for 120 attempts 3 within 60`, `login quiet-mode access-class ADMINS` and `login on-failure log`. `show login` from `#`.',
            sol: `enable\nconfigure terminal\nusername admin algorithm-type scrypt secret Blue7Kite\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy\nconfigure terminal\nip access-list standard ADMINS\npermit host 192.168.1.2\nexit\nlogin block-for 120 attempts 3 within 60\nlogin quiet-mode access-class ADMINS\nlogin on-failure log\nend\nshow login` },
          { t: 'code', setup: RS5_OPEN, carry: true,
            q: 'Stage 3. Turn off both web servers, and close remote sessions left idle for five minutes. Then save.',
            starter: `enable\nconfigure terminal\nusername admin algorithm-type scrypt secret Blue7Kite\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy\nconfigure terminal\nip access-list standard ADMINS\npermit host 192.168.1.2\nexit\nlogin block-for 120 attempts 3 within 60\nlogin quiet-mode access-class ADMINS\nlogin on-failure log\nend\nshow login\n`,
            nudge: 'Two `no` lines in configuration mode, then one setting inside the vty lines, 0 to 4.',
            hint: '`no ip http server`, `no ip http secure-server`, `line vty 0 4`, `exec-timeout 5 0`, `end`, then `copy running-config startup-config`.',
            sol: `enable\nconfigure terminal\nusername admin algorithm-type scrypt secret Blue7Kite\naaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\naaa authentication login default group radius local\nend\ntest aaa group radius sam Green5Lamp legacy\nconfigure terminal\nip access-list standard ADMINS\npermit host 192.168.1.2\nexit\nlogin block-for 120 attempts 3 within 60\nlogin quiet-mode access-class ADMINS\nlogin on-failure log\nend\nshow login\nconfigure terminal\nno ip http server\nno ip http secure-server\nline vty 0 4\nexec-timeout 5 0\nend\ncopy running-config startup-config`,
            why: 'One list of people for every device, a way in when that list can’t be reached, and very little for a stranger to try. The same RADIUS server can check who joins the Wi‑Fi, which is where the next unit goes.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'rs18', title: 'Wi‑Fi on a wired network',
    lessons: [
      {
        id: 'rs18l1', title: 'Radio, channels and names', blurb: 'What an access point does, and who may join',
        steps: [
          { t: 'learn', h: 'A bridge to the air',
            md: 'An access point, or AP, joins radio to cable. On one side it talks to phones and laptops by radio. On the other it’s a device on a switch port, like any other. Your home router has one built in; an office has several, spread over the ceilings.\n\nThe name you pick on a phone is the SSID. One AP can offer several, each a network of its own. And everything on a channel shares the air, one speaking at a time, so forty laptops on one AP each get a slice.' },
          { t: 'learn', h: 'Three bands',
            md: 'Wi‑Fi uses three parts of the radio spectrum:\n\n- 2.4 GHz reaches furthest and through the most walls. It’s slow and crowded, with Bluetooth and microwave ovens in it too.\n- 5 GHz is faster, with many more channels, and fades sooner.\n- 6 GHz is the newest, wide and quiet, for Wi‑Fi 6E and Wi‑Fi 7 devices. It fades soonest of all.\n\nMost offices build for 5 GHz, and leave 2.4 GHz to older and simpler devices.' },
          { t: 'learn', h: 'Channels that don’t overlap', fig: 'rs-channels',
            md: 'A band is split into channels. In 2.4 GHz the channels are 5 MHz apart, but each transmission is about 20 MHz wide, so neighbours overlap and spoil each other. Only three fit side by side: 1, 6 and 11.\n\nSo APs near one another take turns with those three. In 5 GHz the usual 20 MHz channels don’t overlap, and two, four or eight can be joined to make a faster one, which leaves fewer to share out.' },
          { t: 'choice', q: 'Three access points stand in a row, all in 2.4 GHz. Which channels do you give them?',
            opts: ['1, 6 and 11', '1, 2 and 3', '1, 3 and 5', 'All three on 6'], a: 0,
            why: '1, 6 and 11 are far enough apart not to overlap. On 1, 2 and 3, each AP’s signal would land on the other two.' },
          { t: 'learn', h: 'Who may join',
            md: 'Radio goes through walls, so what’s sent has to be encrypted. WEP and the first WPA are broken. WPA2 is sound with a good passphrase, and WPA3 is its replacement.\n\nPersonal means one passphrase for everyone. In WPA3 it’s used in a way, called SAE, that stops someone recording a sign-in and guessing at it later. Enterprise means each person signs in as themselves, by 802.1X, and a RADIUS server checks them: the same server your routers ask.' },
          { t: 'choice', q: 'Someone leaves the company, and must lose the staff Wi‑Fi today. Which kind makes that one small change?',
            opts: ['Enterprise: switch off that one account', 'Personal: change everyone’s passphrase', 'Open: hide the network’s name', 'Either: block their phone’s address'], a: 0,
            why: 'With Enterprise each person has a sign-in of their own. With one shared passphrase, everyone has to be given a new one. And phones can change their addresses.' },
          { t: 'type', q: 'How many 2.4 GHz channels can neighbouring access points use without overlapping? Type the number.', answers: ['3', 'three'],
            why: '1, 6 and 11. A fourth AP nearby has to share one of them, so it goes as far as possible from the AP it shares with.' },
          { t: 'learn', h: 'A name becomes a VLAN', setup: RS5_AP0,
            md: 'On the wired side, each SSID becomes a VLAN. Staff go into the staff VLAN and guests into theirs, and from there it’s the network you already know: trunks, subinterfaces, DHCP pools and access lists.\n\nThe APs often get a VLAN of their own too, for managing them. S1 has all three here.',
            code: 'enable\nshow vlan brief' },
          { t: 'code', q: 'A new switch, S1, will carry the Wi‑Fi. Make VLAN 10 called `STAFF`, VLAN 20 called `GUESTS`, and VLAN 99 called `APS` for the access points. Then list the VLANs.', starter: ``, setup: RS_S1, show: true,
            hint: 'In configuration mode, `vlan 10` then `name STAFF`, and the same for the others. `end`, then `show vlan brief`.',
            sol: `enable\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\nvlan 99\nname APS\nend\nshow vlan brief` }
        ]
      },
      {
        id: 'rs18l2', title: 'The port an access point needs', blurb: 'Trunk or access, controllers, and power',
        steps: [
          { t: 'learn', h: 'On its own, or with a controller', fig: 'rs-capwap',
            md: 'An autonomous AP is set up by itself, like a small switch. That’s fine for two or three. With sixty, a wireless LAN controller, or WLC, runs them all. You name each SSID once, and the controller gives it to every AP, picks channels, and turns the power up or down.\n\nAP and controller talk through a tunnel called CAPWAP, over UDP ports 5246, for control, and 5247, for people’s traffic.' },
          { t: 'learn', h: 'When the AP needs a trunk', setup: RS5_AP0,
            md: 'If the AP itself puts each SSID’s traffic in its VLAN, its port carries several VLANs, so it’s a trunk. An autonomous AP works that way, and so does one told to switch traffic locally, which Cisco calls FlexConnect.\n\nThe AP’s own address goes in the native VLAN, untagged. AP1 hangs on S1’s `g0/2`: native VLAN 99, and only the VLANs it needs.',
            code: 'enable\nconfigure terminal\ninterface g0/2\ndescription AP1\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk' },
          { t: 'learn', h: 'When it doesn’t', setup: RS5_VL + '@console S1',
            md: 'If all the traffic goes through the tunnel to the controller, the switch sees only one kind: CAPWAP packets from the AP’s own address. So the port is an ordinary access port, in the APs’ VLAN, and the trunk with the staff and guest VLANs is at the controller’s end.\n\nThis is the usual way in a building with its own controller. Only one device is on the port, so PortFast suits it.',
            code: 'enable\nconfigure terminal\ninterface fa0/5\nswitchport mode access\nswitchport access vlan 99\nspanning-tree portfast\nend\nshow running-config interface fa0/5' },
          { t: 'choice', q: 'Every AP tunnels all its traffic to a controller. What does an AP’s switch port need?',
            opts: ['To be an access port in the APs’ VLAN', 'To be a trunk with every SSID’s VLAN', 'A VLAN for each phone that joins', 'A second cable for the guests’ traffic'], a: 0,
            why: 'The staff and guest traffic is inside the tunnel, so the switch between never sees those VLANs. The controller’s own port is the one that needs a trunk.' },
          { t: 'learn', h: 'Power on the same cable', norun: true,
            md: 'APs sit on ceilings, where there are no sockets. Power over Ethernet, PoE, sends power down the network cable: up to 15.4 watts from the port in its first version, 30 in the next, and 60 or 90 in the newest.\n\nThe switch has a budget for all its ports together. `show power inline` on a real switch shows it. This is part of a real one’s answer, with some columns left out. Before you hang ten APs on one switch, add them up.',
            code: 'Switch#show power inline\nAvailable   Used   Remaining\n (Watts)   (Watts)  (Watts)\n  740.0     330.0    410.0\n\nInterface  Oper  Power  Class\nGi1/0/1    on    30.0   4\nGi1/0/10   on    23.2   4' },
          { t: 'learn', h: 'Finding the controller', setup: RS2_LAN + '\n@console R1',
            md: 'A new AP gets an address by DHCP. If its controller is on another network, how does it find it? DHCP can tell it, in option 43, written in hexadecimal: `f1`, then the length, 4 bytes for each controller, then each address.\n\nFor a controller at 192.168.99.10: 192 is `c0`, 168 is `a8`, 99 is `63` and 10 is `0a`, so the whole thing is `f104c0a8630a`. The router shows it with dots, four digits at a time.',
            code: 'enable\nconfigure terminal\nip dhcp pool APS\nnetwork 192.168.99.0 255.255.255.0\ndefault-router 192.168.99.1\noption 43 hex f104c0a8630a\nend\nshow running-config | section dhcp' },
          { t: 'blank', q: 'Point the APs at a controller at 192.168.1.10', code: `option 43 hex ___c0a8010a`, gaps: ['f104'],
            opts: ['f104', 'f101', 'f132', 'ff04'],
            why: '`f1` says what follows is a list of controllers, and `04` that it’s four bytes long: one address. Two controllers would be `f108`.' },
          { t: 'spot', q: 'AP1 switches staff and guests locally, and its own address is in VLAN 99. Phones on the guest SSID get no address. Which line is wrong?',
            code: `interface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,99`, a: 4,
            why: 'VLAN 20, the guests’, isn’t on the list, so the trunk drops it. The staff SSID works, which makes it look like a radio problem when it’s a wired one.' },
          { t: 'code', q: 'AP1 switches its traffic locally, on S1’s port `g0/2`. Make that port a trunk with native VLAN 99, carrying only VLANs 10, 20 and 99. Then list the trunks.', starter: ``, setup: RS5_AP0, show: true,
            hint: 'Inside `interface g0/2`: `switchport mode trunk`, `switchport trunk native vlan 99`, `switchport trunk allowed vlan 10,20,99`. `end`, then `show interfaces trunk`.',
            sol: `enable\nconfigure terminal\ninterface g0/2\nswitchport mode trunk\nswitchport trunk native vlan 99\nswitchport trunk allowed vlan 10,20,99\nend\nshow interfaces trunk` }
        ]
      },
      {
        id: 'rs18l3', title: 'Build: staff and guest Wi‑Fi', blurb: 'Three stages: gateways, addresses, then a wall', build: true,
        steps: [
          { t: 'learn', h: 'Radio done, network next', fig: 'rs-wifi', setup: RS5_WIFI + '@console R1',
            md: 'AP1 is up, with two SSIDs. LAPTOP has joined Staff, VLAN 10, and PHONE has joined Guest, VLAN 20. S1’s trunks to AP1 and to R1 are ready. (On this practice network, AP1 is a small switch standing in for an access point.)\n\nR1 has nothing yet, so neither device gets an address. This build has three stages, and your commands carry over.',
            code: 'enable\nshow ip interface brief' },
          { t: 'code', setup: RS5_WIFI + '@console R1', starter: ``, show: true,
            q: 'Stage 1. Switch on `g0/0`, and give it a subinterface for each VLAN: `.10` with 192.168.10.1, `.20` with 192.168.20.1 and `.99` with 192.168.99.1, all /24. Then list the interfaces.',
            nudge: 'A router on a stick, as in Level 2, with three subinterfaces. The tag comes before the address.',
            hint: '`interface g0/0`, `no shutdown`, then for each: `interface g0/0.10`, `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`. `end`, then `show ip interface brief`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\nend\nshow ip interface brief` },
          { t: 'code', setup: RS5_WIFI + '@console R1', carry: true,
            q: 'Stage 2. Keep back .1 to .9 in the staff and guest networks. Then make a DHCP pool `STAFF` for 192.168.10.0 and one called `GUESTS` for 192.168.20.0, each with R1 as its gateway and 1.1.1.1 for DNS.',
            verify: '@LAPTOP ipconfig /renew\n@PHONE ipconfig /renew', goalNote: 'LAPTOP and PHONE should then get addresses',
            verifyMsg: 'LAPTOP and PHONE haven’t both got the addresses they should. Check each pool’s network, gateway and excluded addresses.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\nend\nshow ip interface brief\n`,
            nudge: 'Two `ip dhcp excluded-address` lines, then two pools with three lines each.',
            hint: '`ip dhcp excluded-address 192.168.10.1 192.168.10.9`, and the same for 20. `ip dhcp pool STAFF` with `network 192.168.10.0 255.255.255.0`, `default-router 192.168.10.1` and `dns-server 1.1.1.1`, then `GUESTS`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\nend\nshow ip interface brief\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend` },
          { t: 'code', setup: RS5_WIFI + '@console R1', carry: true,
            q: 'Stage 3. Guests may use the internet and nothing of yours. Make an extended list `GUESTS` that denies IP from 192.168.20.0/24 to 192.168.10.0/24, then to 192.168.99.0/24, and permits the rest. Check it on the way in to `g0/0.20`. Then save.',
            verify: '@PHONE ipconfig /renew\n@LAPTOP ipconfig /renew\n@PHONE ping 192.168.10.10', goalNote: 'PHONE should still get an address, and be refused by the staff network',
            starter: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\nend\nshow ip interface brief\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\n`,
            nudge: 'Three lines in the list, with wildcard bits, and the permit last. Then one line inside the guests’ subinterface.',
            hint: '`ip access-list extended GUESTS`, `deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255`, the same to 192.168.99.0, `permit ip any any`. Inside `g0/0.20`, `ip access-group GUESTS in`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\ninterface g0/0.99\nencapsulation dot1Q 99\nip address 192.168.99.1 255.255.255.0\nend\nshow ip interface brief\nconfigure terminal\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\ndeny ip 192.168.20.0 0.0.0.255 192.168.99.0 0.0.0.255\npermit ip any any\ninterface g0/0.20\nip access-group GUESTS in\nend\ncopy running-config startup-config`,
            why: 'Two names in the air, two VLANs on the wire, and a wall between them. Guests keep their DHCP, because the list refuses only the two networks it names. Now that R1 holds this much work, the next unit makes sure it can’t be lost.' }
        ]
      }
    ]
  }
,

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'rs19', title: 'Backups and upgrades',
    lessons: [
      {
        id: 'rs19l1', title: 'A copy somewhere else', blurb: 'Settings on a server, and two ways back',
        steps: [
          { t: 'learn', h: 'Both copies are in the box',
            md: 'R1 keeps its running settings in memory and its startup settings in NVRAM. If the router burns out or is stolen, both go with it.\n\nSo keep a copy on a server. TFTP is the simplest way to send one: a tiny file service over UDP port 69, with no user names, no passwords and no encryption. That’s fine on your own management network. Anywhere else, use SCP, which sends the file over SSH.' },
          { t: 'learn', h: 'Sending the settings', setup: RS5_TFTP + '@console R1',
            md: '`copy` takes a source and a destination, always in that order. SRV, at 192.168.2.20, runs a TFTP server. The router asks for its address, then what to call the file, and suggests its own name in small letters with `-confg` on the end. Pressing Enter accepts a suggestion.\n\nEach `!` is ten packets that arrived.',
            code: 'enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg' },
          { t: 'choice', q: 'What does `copy tftp: startup-config` do?', mono: true,
            opts: ['Brings a file in, over the startup settings', 'Sends the startup settings to the server', 'Starts the router up from the server', 'Compares the server’s file with NVRAM'], a: 0,
            why: 'Source first, then destination. Read it as from `tftp:` to `startup-config`. The other way round makes a backup.' },
          { t: 'learn', h: 'Coming back: a merge', oops: true, setup: RS5_SAVED + 'interface g0/1\ndescription Wrong\n@console R1',
            md: 'After the backup, someone typed a description on `g0/1` by mistake. Copying the file back into the running settings looks like the cure, and it isn’t.\n\nThe router reads the file as if you had typed it, line by line. That adds and changes things, and takes nothing away. The file says nothing about a description, so the wrong one stays.',
            code: 'enable\ncopy tftp: running-config\n192.168.2.20\nr1-confg\nrunning-config\nshow running-config | include description' },
          { t: 'learn', h: 'Coming back: a replacement', fig: 'rs-merge', setup: RS5_SAVED + 'interface g0/1\ndescription Wrong\n@console R1',
            md: '`configure replace` compares the file with the running settings, then adds what’s missing and removes what shouldn’t be there. It asks first, because the file has to be the whole configuration. Give it only a part, and it removes the rest.',
            code: 'enable\nconfigure replace tftp://192.168.2.20/r1-confg\ny\nshow running-config | include description' },
          { t: 'choice', q: 'A colleague added three wrong routes this morning. Last night’s full backup is on the server. How do you go back to it exactly?',
            opts: ['`configure replace` with the backup file', '`copy tftp: running-config`', '`copy running-config tftp:`', '`copy running-config startup-config`'], a: 0,
            why: 'Only a replacement removes the three routes. The merge would leave them, the third would overwrite the good backup, and the last would save the mistake.' },
          { t: 'learn', h: 'Backups that make themselves', norun: true,
            md: 'A backup nobody remembers to make is no backup. On real routers, `archive` keeps copies for you. This one saves to flash each time someone types `write memory`, and once a day besides, every 1,440 minutes. It keeps the last 14.\n\nPoint `path` at a server instead, and the copies leave the building too.',
            code: 'archive\n path flash:r1-\n maximum 14\n write-memory\n time-period 1440' },
          { t: 'code', q: 'Before a big change, send R1’s running settings to the TFTP server at 192.168.2.20 as `r1-confg`, and put a second copy in flash, called `before-change`. Then list what’s in flash.', starter: ``, setup: RS5_TFTP + '@console R1', show: true,
            hint: '`copy running-config tftp:` asks two questions: 192.168.2.20, then `r1-confg`. `copy running-config flash:before-change` asks one: Enter accepts the name. Then `show flash:`.',
            sol: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy running-config flash:before-change\nbefore-change\nshow flash:` },
          { t: 'code', q: 'Someone changed R1 after last night’s backup, which is on 192.168.2.20 as `r1-confg`. Make the running settings exactly what the backup says.', starter: ``, setup: RS5_SAVED + 'interface g0/1\ndescription Wrong\nshutdown\nexit\nip route 0.0.0.0 0.0.0.0 192.168.2.99\ninterface g0/1\nno shutdown\n@console R1',
            hint: 'A merge would leave the extra lines. `configure replace tftp://192.168.2.20/r1-confg`, then `y`.',
            sol: `enable\nconfigure replace tftp://192.168.2.20/r1-confg\ny` }
        ]
      },
      {
        id: 'rs19l2', title: 'New software', blurb: 'Copy it, check it, then restart into it',
        steps: [
          { t: 'learn', h: 'What a router runs', setup: RS5_NEW + '@console R1',
            md: 'A router’s operating system is one big file, an image, kept in flash. `show version` says which version is running and which file it started from. Updates bring fixes for security holes, so checking for them is part of the job.\n\nThese practice routers have made-up image names. A real one is longer, such as `c2900-universalk9-mz.SPA.157-3.M8.bin`, and says which model and features it’s for.',
            code: 'enable\nshow version' },
          { t: 'learn', h: 'Is there room?', setup: RS5_NEW + '@console R1',
            md: 'The new image has to fit beside the old one. `show flash:` lists the files, their sizes in bytes, and the space left. Here there are about 94 million bytes free, and the new image on SRV is about 38 million. There’s room.\n\nIf there weren’t, you’d delete something old. Never the only image that works.',
            code: 'enable\nshow flash:' },
          { t: 'learn', h: 'Bringing it over', setup: RS5_NEW + '@console R1',
            md: 'From `tftp:` to `flash:`, with three questions. The router carries on working all the while: it’s still running the old image from memory. A real copy over TFTP can take many minutes.',
            code: 'enable\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:' },
          { t: 'learn', h: 'Is it the right file?', setup: RS5_GOT + '@console R1',
            md: 'A file can be damaged on the way, or swapped for another. The maker’s download page gives each image’s hash, a fingerprint of its contents. `verify /md5` works out the fingerprint of the file you have, and compares it with the one you give it.\n\nVerified means every byte is right.',
            code: 'enable\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538' },
          { t: 'learn', h: 'When it isn’t', oops: true, setup: RS5_TFTP + '@file SRV practice-router-2.bin bad\ndo copy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\n@console R1',
            md: 'This copy was cut short on the server, though the transfer said OK. The two fingerprints differ, so the file mustn’t be used. Delete it, and fetch a good one.\n\nFinding this out now costs a minute. Finding out after the restart could leave the office without a router.',
            code: 'enable\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\ndelete flash:practice-router-2.bin\npractice-router-2.bin\ny' },
          { t: 'learn', h: 'Which one to start', setup: RS5_GOT + '@console R1',
            md: '`boot system` names the image to start from. Give two lines, and the router tries them in order: the new one, then the old one if that fails. The lines are settings, so they only count at the next restart if you save.\n\n`reload` restarts the router. A real one waits at `[confirm]` for Enter, then takes a few minutes, with no network meanwhile. So do it when nobody needs it.',
            code: 'enable\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory\nreload\nenable\nshow version' },
          { t: 'order', q: 'Put an upgrade in order.',
            lines: ['Back up the settings', 'Copy the new image to flash', 'Check the image’s MD5', 'Name it with boot system, and save', 'Reload', 'Check show version'],
            why: 'Everything that can go wrong is found before the restart, while the old software is still running. After it, check that the version is the one you wanted, and that the office works.' },
          { t: 'choice', q: 'Why keep the old image in flash after an upgrade?',
            opts: ['So there’s a way back if the new one has a fault', 'Because the router runs half of each image', 'Because the settings are stored inside it', 'So the MD5 of the new one can be checked'], a: 0,
            why: 'A second `boot system` line, naming the old image, turns a bad upgrade into another short restart. Delete the old one weeks later, once you trust the new.' },
          { t: 'code', q: 'The new image, `practice-router-2.bin`, is already in R1’s flash. Check it against the MD5 `a94f27d3c05b8e61f7702ec49d1b6538`. Then start from it next time, with `practice-router.bin` as the second choice, and save. Don’t restart yet.', starter: ``, setup: RS5_GOT + '@console R1',
            must: [[/ver\S*\s+\/md5\s+flash:\/?practice-router-2\.bin\s+a94f27d3c05b8e61f7702ec49d1b6538/i, 'Check the new image against its MD5 as well: `verify /md5 flash:practice-router-2.bin`, then the hash.']],
            hint: '`verify /md5 flash:practice-router-2.bin` and the hash. In configuration mode, two `boot system flash:` lines, the new one first. `end`, then `write memory`.',
            sol: `enable\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory` }
        ]
      },
      {
        id: 'rs19l3', title: 'Build: an upgrade you can undo', blurb: 'Four stages: copies, a check, the restart, and back again', build: true,
        steps: [
          { t: 'learn', h: 'Sunday, six in the morning', setup: RS5_NEW + '@console R1',
            md: 'The office is empty, and R1 is due for its new software. SRV, at 192.168.2.20, has the image, `practice-router-2.bin`, and room for a backup. The maker’s page gives its MD5 as `a94f27d3c05b8e61f7702ec49d1b6538`.\n\nThis build has four stages, and your commands carry over. The last one is the stage people forget to plan.',
            code: 'enable\nshow version' },
          { t: 'code', setup: RS5_NEW + '@console R1', starter: ``, show: true,
            q: 'Stage 1. Send R1’s running settings to SRV as `r1-confg`. Then copy `practice-router-2.bin` from SRV into flash, under the same name, and list what’s in flash.',
            nudge: 'Two `copy` commands: from running-config to `tftp:`, then from `tftp:` to `flash:`. Answer each question on a line of its own.',
            hint: '`copy running-config tftp:`, `192.168.2.20`, `r1-confg`. Then `copy tftp: flash:`, `192.168.2.20`, `practice-router-2.bin`, and Enter or the name again. `show flash:`.',
            sol: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:` },
          { t: 'code', setup: RS5_NEW + '@console R1', carry: true,
            q: 'Stage 2. Check the new image against its MD5, `a94f27d3c05b8e61f7702ec49d1b6538`. Name it first and `practice-router.bin` second for starting up, and save.',
            must: [[/ver\S*\s+\/md5\s+flash:\/?practice-router-2\.bin\s+a94f27d3c05b8e61f7702ec49d1b6538/i, 'Check the new image against its MD5 as well: `verify /md5 flash:practice-router-2.bin`, then the hash.']],
            starter: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\n`,
            nudge: 'The check is from `#`. The two `boot system` lines are settings, so go into configuration mode for them, and mind the order.',
            hint: '`verify /md5 flash:practice-router-2.bin` with the hash, `configure terminal`, `boot system flash:practice-router-2.bin`, `boot system flash:practice-router.bin`, `end`, `write memory`.',
            sol: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory` },
          { t: 'code', setup: RS5_NEW + '@console R1', carry: true, show: true,
            q: 'Stage 3. Restart R1. When it’s back, show which version it runs.',
            starter: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory\n`,
            nudge: 'After the restart you’re back at `>`, with nobody signed in.',
            hint: '`reload`, then `enable` and `show version`.',
            sol: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory\nreload\nenable\nshow version` },
          { t: 'code', setup: RS5_NEW + '@console R1', carry: true, show: true,
            q: 'Stage 4. On Monday, the new version turns out to break the phones. Go back: take away the `boot system` line that names the new image, save, restart, and show the version.',
            starter: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory\nreload\nenable\nshow version\n`,
            nudge: '`no` in front of the line removes it, and the old image is then the first choice. Save before you restart.',
            hint: '`configure terminal`, `no boot system flash:practice-router-2.bin`, `end`, `write memory`, `reload`, `enable`, `show version`.',
            sol: `enable\ncopy running-config tftp:\n192.168.2.20\nr1-confg\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\nshow flash:\nverify /md5 flash:practice-router-2.bin a94f27d3c05b8e61f7702ec49d1b6538\nconfigure terminal\nboot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\nend\nwrite memory\nreload\nenable\nshow version\nconfigure terminal\nno boot system flash:practice-router-2.bin\nend\nwrite memory\nreload\nenable\nshow version`,
            why: 'Two short restarts, and nothing lost. You’d do the same on the next router, and the one after that. With forty of them you’d want a program to do it, and that’s the last unit.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'rs20', title: 'Networks run by programs',
    lessons: [
      {
        id: 'rs20l1', title: 'Settings as data', blurb: 'JSON, REST and RESTCONF',
        steps: [
          { t: 'learn', h: 'Made for eyes', setup: RS5_BASE + '@console R1',
            md: 'You can read this table at a glance. A program finds it hard: it has to know that the second word is the address, that `administratively down` is two words, and that the next version may move a column.\n\nPrograms want data with names on it. So newer routers can also give their settings, and take new ones, as data.',
            code: 'enable\nshow ip interface brief' },
          { t: 'learn', h: 'JSON', norun: true,
            md: 'JSON is the commonest way to write data down. Curly brackets hold pairs, a name and its value. Square brackets hold a list. Text goes in double quotes, while numbers, `true` and `false` don’t. A comma goes between items, and none after the last.\n\nThis is R1’s `g0/1` in JSON. You can see the interface you know in it: its description, its address and mask, and `enabled` for `no shutdown`.',
            code: '{\n  "ietf-interfaces:interface": {\n    "name": "GigabitEthernet0/1",\n    "description": "Server room",\n    "enabled": true,\n    "ietf-ip:ipv4": {\n      "address": [\n        {\n          "ip": "192.168.2.1",\n          "netmask": "255.255.255.0"\n        }\n      ]\n    }\n  }\n}' },
          { t: 'spot', q: 'The router refuses this JSON. Which line needs something added at its end?',
            code: `{\n  "name": "GigabitEthernet0/1",\n  "description": "Server room"\n  "enabled": true\n}`, a: 3,
            why: 'There’s no comma after the description, so the next pair comes as a surprise. The last pair, `enabled`, is right without one.' },
          { t: 'learn', h: 'Asking over the web', fig: 'rs-api',
            md: 'REST is a common style for programs talking over HTTPS, the same way browsers do. Each request has an address, saying what it’s about, and a method, saying what to do with it:\n\n- GET reads\n- POST makes something new\n- PUT makes or replaces the whole thing\n- PATCH changes part of it\n- DELETE removes it' },
          { t: 'learn', h: 'RESTCONF', norun: true,
            md: 'RESTCONF is REST for network devices. Everything on the router has an address. This one, split over four lines here, is R1’s `g0/1`. The slash inside the interface’s name is written `%2F`, so it isn’t taken for part of the path.\n\nOn Cisco’s newer routers, `restconf` and `ip http secure-server` turn it on, and requests sign in through AAA. So it’s one more door: open it only when you use it, and only to your management network.',
            code: 'GET https://192.168.1.1\n  /restconf/data\n  /ietf-interfaces:interfaces\n  /interface=GigabitEthernet0%2F1\n\n200 OK\nContent-Type:\n  application/yang-data+json' },
          { t: 'learn', h: 'The number in the answer',
            md: 'Every answer starts with a status code. Its first digit tells you most of it:\n\n- 2, it worked: 200 OK with an answer, 201 created, 204 done, with nothing to say\n- 4, your request is at fault: 400 it can’t be read, 401 you haven’t signed in, 404 there’s nothing at that address\n- 5, the fault is at the other end: 500 is an error inside the server' },
          { t: 'choice', q: 'A script sends a change to R1 and gets back 401. What do you check first?',
            opts: ['The user name and password it sends', 'The spelling of the interface’s name', 'Whether R1 has crashed and restarted', 'Nothing: a 4 means that it worked'], a: 0,
            why: '401 means not signed in, or signed in wrongly. A misspelt interface would be 404, and a router that’s down gives no answer at all.' },
          { t: 'blank', q: 'Change `g0/1`’s description, and leave its address and everything else alone', code: `___ .../interface=GigabitEthernet0%2F1\n{ "ietf-interfaces:interface": {\n    "description": "Servers" } }`, gaps: ['PATCH'],
            opts: ['PATCH', 'PUT', 'GET', 'DELETE'],
            why: 'PATCH merges in what you send. PUT would replace the whole interface with this one line, and its address would be gone. It’s merge and replace again, as with backups.' },
          { t: 'code', q: 'A program would send R1 this for `g0/1`: `"description": "Server room"`, `"ip": "192.168.2.1"`, `"netmask": "255.255.255.0"`, `"enabled": true`. Make the same change by hand, then list the interfaces.', starter: ``, setup: RS2_LAN + '\n@console R1', show: true,
            hint: 'Four settings, four lines inside `interface g0/1`: `description Server room`, `ip address`, and `no shutdown` for `enabled`. (The address and mask go on one line.)',
            sol: `enable\nconfigure terminal\ninterface g0/1\ndescription Server room\nip address 192.168.2.1 255.255.255.0\nno shutdown\nend\nshow ip interface brief` }
        ]
      },
      {
        id: 'rs20l2', title: 'Say what should be true', blurb: 'Ansible, controllers and git',
        steps: [
          { t: 'learn', h: 'Forty switches',
            md: 'Adding a VLAN to one switch takes a minute. To forty, it takes an hour, and somewhere around the thirtieth you’ll mistype a name.\n\nA script that types the same commands into all forty is quicker, and no wiser. Run it twice, or on a switch that’s already half done, and who knows what happens. A better way is to write down what should be true, and let a tool work out what each switch still needs.' },
          { t: 'learn', h: 'A playbook', norun: true,
            md: 'Ansible is a tool that works that way. Its files are called playbooks, written in YAML, which is like JSON without most of the brackets: the indentation shows what belongs to what, and `-` starts an item in a list.\n\nThis one says that every switch has VLANs 10 and 20, with these names. It runs on your own computer and signs in to each switch over SSH, so the switches need nothing extra.',
            code: '- name: Office VLANs\n  hosts: switches\n  gather_facts: false\n  tasks:\n    - name: Staff and guests exist\n      cisco.ios.ios_vlans:\n        config:\n          - vlan_id: 10\n            name: STAFF\n          - vlan_id: 20\n            name: GUESTS\n        state: merged' },
          { t: 'learn', h: 'Twice does no harm', norun: true,
            md: 'At the end comes a recap, shortened here. S1 already had both VLANs, so nothing was changed there. S2 didn’t, and S3 couldn’t be reached.\n\nRun it again and S2 says `changed=0` too. Doing it twice leaves the same result as doing it once, and the word for that is idempotent. It means you can run the playbook any time, to put back whatever has drifted.',
            code: 'PLAY RECAP ****************\nS1 : ok=1 changed=0 failed=0\nS2 : ok=1 changed=1 failed=0\nS3 : ok=0 unreachable=1' },
          { t: 'choice', q: 'You run a playbook on Monday, and everything works. On Tuesday nothing has been touched, and you run it again. What do you expect?',
            opts: ['`changed=0` on every device', 'Each VLAN is there twice', 'An error: the VLANs already exist', '`changed=1`, as on Monday'], a: 0,
            why: 'It compares before it acts, and there’s nothing left to do. If a device does say `changed=1`, someone changed it by hand since Monday, which is worth knowing.' },
          { t: 'learn', h: 'Three planes, and a controller', fig: 'rs-planes',
            md: 'A router does three kinds of work. The data plane moves packets. The control plane decides where they go: OSPF and spanning tree live there. The management plane is how you reach it: SSH, SNMP, RESTCONF.\n\nA controller takes the deciding, or at least the managing, out of the single boxes and into one place. You tell it what you want, and it sets every device. Cisco’s for offices is Catalyst Center. The Wi‑Fi controller you met two units ago is the same idea.' },
          { t: 'choice', q: 'R1’s OSPF process stops for a few seconds. Packets keep flowing by the routes already in the table. Which plane is still working?',
            opts: ['The data plane', 'The control plane', 'The management plane', 'None of the three'], a: 0,
            why: 'Moving packets is the data plane’s job, and it only needs the table. Working out new routes is the control plane’s, and that has stopped for now.' },
          { t: 'learn', h: 'Settings kept in git', norun: true,
            md: 'Once your settings are files, they can live in git, as code does. Every change has an author, a date and a reason, and can be undone. Someone else can read it before it goes near a router.\n\nHere’s what a reviewer sees: one line out, one line in. Settings written by an AI assistant deserve the same: read every line, and try it on one device first.',
            code: ' interface GigabitEthernet0/1\n- description Server room\n+ description Servers and cameras\n  ip address 192.168.2.1 255.255.255.0' },
          { t: 'order', q: 'Put a careful change to forty switches in order.',
            lines: ['Edit the playbook on a branch', 'Have a colleague read the change', 'Run it on one spare switch', 'Run it on all forty', 'Run it again, and look for changed=0'],
            why: 'Two chances to catch a mistake before it’s on forty switches, and a check at the end that everything took.' },
          { t: 'code', q: 'Be the tool. The playbook says: VLAN 10 is `STAFF`, 20 is `GUESTS`, 30 is `VOICE`. S1 has some of that already. Look at what’s there, put right only what differs, and list the VLANs again.', starter: ``, setup: '@on S1\nhostname S1\nvlan 10\nname STAFF\nvlan 20\nname Visitors\n@console S1', show: true,
            hint: '`show vlan brief` first. VLAN 10 is right. Give 20 its proper name with `vlan 20` and `name GUESTS`, and make 30.',
            sol: `enable\nshow vlan brief\nconfigure terminal\nvlan 20\nname GUESTS\nvlan 30\nname VOICE\nend\nshow vlan brief` }
        ]
      },
      {
        id: 'rs20l3', title: 'Build: an office from nothing', blurb: 'Four stages: switch, gateways, internet, then a wall', build: true,
        steps: [
          { t: 'learn', h: 'The plan', fig: 'rs-office', setup: RS5_EMPTY,
            md: 'An empty office, and all of it is yours. R1 has no settings at all. S1 has only what a colleague gave it: the address 192.168.1.2, SSH, and the user `admin` with the password `Blue7Kite`.\n\nStaff get VLAN 10 and 192.168.10.0/24, on `fa0/1` and `fa0/2`. Guests get VLAN 20 and 192.168.20.0/24, on `fa0/3` and `fa0/4`. The provider is on `g0/2`, and WEB, at 198.51.100.10, is out on the internet.\n\nThis build has four stages, and your commands carry over.',
            code: 'enable\nshow ip interface brief' },
          { t: 'code', setup: RS5_EMPTY, starter: ``,
            q: 'Stage 1. Give R1’s `g0/0` 192.168.1.1/24 and switch it on. From R1, sign in to S1 with SSH as `admin`. Make VLANs 10 `STAFF` and 20 `GUESTS`, put `fa0/1` and `fa0/2` in 10, `fa0/3` and `fa0/4` in 20, and make `g0/1` a trunk. Save S1, and leave it.',
            nudge: 'R1 first, or there’s no way to S1. Then `ssh -l admin 192.168.1.2` from `#`, and everything after that happens on S1 until `exit`.',
            hint: 'On S1: `vlan 10`, `name STAFF`, `vlan 20`, `name GUESTS`, `interface range fa0/1 - 2`, `switchport mode access`, `switchport access vlan 10`, the same for 3 and 4 with 20, `interface g0/1`, `switchport mode trunk`, `end`, `write memory`, `exit`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit` },
          { t: 'code', setup: RS5_EMPTY, carry: true,
            q: 'Stage 2. On R1, add `g0/0.10` with 192.168.10.1/24 and `g0/0.20` with 192.168.20.1/24. Keep back .1 to .9 in both networks, and make the DHCP pools `STAFF` and `GUESTS`, each with its gateway and 1.1.1.1 for DNS.',
            verify: '@PC1 ipconfig /renew\n@PC3 ipconfig /renew', goalNote: 'PC1 and PC3 should then get addresses',
            verifyMsg: 'PC1 and PC3 haven’t both got the addresses they should. Check the subinterfaces’ tags, then each pool’s network and gateway.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\n`,
            nudge: 'The tag before the address on each subinterface. Then two excluded ranges and two pools.',
            hint: '`interface g0/0.10`, `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`. `ip dhcp excluded-address 192.168.10.1 192.168.10.9`. `ip dhcp pool STAFF`, `network 192.168.10.0 255.255.255.0`, `default-router 192.168.10.1`, `dns-server 1.1.1.1`. Then the same for 20.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\nconfigure terminal\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend` },
          { t: 'code', setup: RS5_EMPTY, carry: true,
            q: 'Stage 3. Give `g0/2` 203.0.113.2/30 and switch it on, with a default route to 203.0.113.1. Then share that address by PAT: both subinterfaces inside, `g0/2` outside, and list 1 permitting both networks.',
            verify: '@PC1 ipconfig /renew\n@PC3 ipconfig /renew\n@PC1 ping 198.51.100.10\n@PC3 ping 198.51.100.10', goalNote: 'PC1 and PC3 should then reach WEB',
            verifyMsg: 'PC1 and PC3 can’t both reach WEB yet. Check the default route, which interfaces are inside and outside, and what list 1 permits.',
            starter: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\nconfigure terminal\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\n`,
            nudge: 'A /30’s mask is 255.255.255.252. NAT needs three things: the sides, the list, and the line that joins them.',
            hint: '`ip route 0.0.0.0 0.0.0.0 203.0.113.1`. `ip nat inside` in `g0/0.10` and `g0/0.20`, `ip nat outside` in `g0/2`. `access-list 1 permit 192.168.10.0 0.0.0.255`, the same for 20, and `ip nat inside source list 1 interface g0/2 overload`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\nconfigure terminal\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\nconfigure terminal\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nip nat outside\nno shutdown\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend` },
          { t: 'code', setup: RS5_EMPTY, carry: true,
            q: 'Stage 4. Keep guests to the internet. Make an extended list `GUESTS` that denies IP from 192.168.20.0/24 to 192.168.10.0/24, then to 192.168.1.0/24, and permits the rest. Check it on the way in to `g0/0.20`. Then save.',
            verify: '@PC1 ipconfig /renew\n@PC3 ipconfig /renew\n@PC3 ping 192.168.10.10\n@PC3 ping 198.51.100.10', goalNote: 'PC3 should be refused by the staff network, and still reach WEB',
            starter: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\nconfigure terminal\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\nconfigure terminal\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nip nat outside\nno shutdown\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend\n`,
            nudge: 'The same wall as in the Wi‑Fi build, with the management network behind it this time.',
            hint: '`ip access-list extended GUESTS`, two `deny ip` lines with wildcard bits 0.0.0.255, then `permit ip any any`. Inside `g0/0.20`, `ip access-group GUESTS in`. `end`, `write memory`.',
            sol: `enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nssh -l admin 192.168.1.2\nBlue7Kite\nconfigure terminal\nvlan 10\nname STAFF\nvlan 20\nname GUESTS\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\nend\nwrite memory\nexit\nconfigure terminal\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nexit\nip dhcp excluded-address 192.168.10.1 192.168.10.9\nip dhcp excluded-address 192.168.20.1 192.168.20.9\nip dhcp pool STAFF\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 1.1.1.1\nip dhcp pool GUESTS\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.1\ndns-server 1.1.1.1\nend\nconfigure terminal\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nip nat outside\nno shutdown\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255\nip nat inside source list 1 interface g0/2 overload\nend\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\ndeny ip 192.168.20.0 0.0.0.255 192.168.1.0 0.0.0.255\npermit ip any any\ninterface g0/0.20\nip access-group GUESTS in\nend\nwrite memory`,
            why: 'From an empty router to a working office: switching, addresses, routing, NAT and a wall, each on top of the one before. In the last lesson, someone has been at it.' }
        ]
      },
      {
        id: 'rs20l4', title: 'Build: the broken office', blurb: 'Three faults, three calls, and only the evidence', build: true,
        steps: [
          { t: 'learn', h: 'Three calls before nine', fig: 'rs-office', setup: RS5_BROKEN.replace('@console R1', '@console PC3'),
            md: 'It’s the office you built, and over the weekend someone “tidied up”. Three calls have come in. The first is from the guests: PC3 gets no address at all. An address starting 169.254 is one Windows makes up when no DHCP server answers.\n\nYou know how this should look: the plan is below. Start at the bottom, change one thing at a time, and test.',
            code: 'ipconfig /renew\nipconfig' },
          { t: 'learn', h: 'What to look at', setup: RS5_BROKEN,
            md: 'You’re at R1’s console, and S1 is one `ssh` away, at 192.168.1.2, with `admin` and `Blue7Kite`.\n\nHere the staff have addresses and the guests have none, both from the same router, over the same cable. So R1, the cable and DHCP itself are working. What’s different about VLAN 20? That question is most of the answer.',
            code: 'enable\nshow ip interface brief\nshow ip dhcp binding' },
          { t: 'code', setup: RS5_BROKEN, starter: ``,
            q: 'Call 1. PC3 and PC4, the guests, get no address. The staff do. Find out why, put it right on the device where it’s wrong, and save that device.',
            free: ['trunk'], verify: '@PC3 ipconfig /renew\n@PC1 ipconfig /renew\n@PC1 ping 192.168.1.2', goalNote: 'PC3 should then get an address, and PC1 should still have one and reach S1',
            verifyMsg: 'PC3 should get an address, with PC1 still getting one and reaching S1. PC3’s request has to go from `fa0/3` on S1 to `g0/0.20` on R1. Which VLANs may cross that link?',
            nudge: 'R1’s side of VLAN 20 is up. Sign in to S1, and look at its VLANs, then its trunk.',
            hint: 'On S1, `show interfaces trunk` lists only VLANs 1 and 10 as allowed. Inside `interface g0/1`, `switchport trunk allowed vlan add 20`. `end`, `write memory`, `exit`.',
            sol: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nshow vlan brief\nshow interfaces trunk\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20\nend\nwrite memory\nexit` },
          { t: 'code', setup: RS5_BROKEN, carry: true,
            q: 'Call 2. PC3 has an address now, and still can’t reach WEB, at 198.51.100.10. On PC3, `ipconfig` says its default gateway is 192.168.20.254. Put that right on R1.',
            free: ['trunk'], verify: '@PC3 ipconfig /renew\n@PC3 ping 198.51.100.10', goalNote: 'PC3 should then reach WEB',
            verifyMsg: 'PC3 still can’t reach WEB. Its gateway comes from the `GUESTS` pool, and should be R1’s own address in VLAN 20.',
            starter: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nshow vlan brief\nshow interfaces trunk\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20\nend\nwrite memory\nexit\n`,
            nudge: 'Where does a PC learn its gateway? `show running-config | section dhcp` shows it.',
            hint: '`configure terminal`, `ip dhcp pool GUESTS`, `default-router 192.168.20.1`, `end`.',
            sol: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nshow vlan brief\nshow interfaces trunk\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20\nend\nwrite memory\nexit\nshow running-config | section dhcp\nconfigure terminal\nip dhcp pool GUESTS\ndefault-router 192.168.20.1\nend` },
          { t: 'code', setup: RS5_BROKEN, carry: true,
            q: 'Call 3. The guests are happy. The staff, in 192.168.10.0/24, can reach R1 and each other, and nothing on the internet. Find what lets the guests out and not the staff, put it right, and save R1.',
            free: ['trunk', 'acl', 'nat'], verify: '@PC1 ipconfig /renew\n@PC1 ping 198.51.100.10\n@PC3 ipconfig /renew\n@PC3 ping 198.51.100.10', goalNote: 'PC1 and PC3 should both reach WEB',
            verifyMsg: 'PC1 and PC3 don’t both reach WEB yet. Private addresses only get out once NAT has changed them. Which addresses does it change?',
            starter: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nshow vlan brief\nshow interfaces trunk\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20\nend\nwrite memory\nexit\nshow running-config | section dhcp\nconfigure terminal\nip dhcp pool GUESTS\ndefault-router 192.168.20.1\nend\n`,
            nudge: 'The route out is the same for both. So is `g0/2`. `show running-config | include nat` and `show access-lists` show what isn’t.',
            hint: 'List 1 permits 192.168.1.0 and 192.168.20.0, and leaves the staff’s network out. `access-list 1 permit 192.168.10.0 0.0.0.255`, `end`, `write memory`.',
            sol: `enable\nssh -l admin 192.168.1.2\nBlue7Kite\nshow vlan brief\nshow interfaces trunk\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20\nend\nwrite memory\nexit\nshow running-config | section dhcp\nconfigure terminal\nip dhcp pool GUESTS\ndefault-router 192.168.20.1\nend\nshow running-config | include nat\nshow access-lists\nconfigure terminal\naccess-list 1 permit 192.168.10.0 0.0.0.255\nend\nwrite memory`,
            why: 'Three faults on three layers, and each time the question that found it was the same: what’s different between what works and what doesn’t? That’s the job, on two switches or two thousand. That completes Level 5, and the Routers and switches course.' }
        ]
      }
    ]
  }
);
