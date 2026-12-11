// Tests for what Level 4 of Routers and switches added to the practice network (sim-rs.js):  node t_rs4.js
// OSPF, IPv6, HSRP, the clock and NTP, log messages and syslog, traceroute, and how the judge words them.
const RS = require('./sim-rs.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 700) + '\n  want: ' + want); } };
const run = (code, setup, live) => RS.run(code, { setup: setup || '', live: !!live });
const out = (code, setup) => run(code, setup).screen;
const chk = (step, code) => { const r = RS.check(step, code); return r.ok ? 'ok' : r.msg; };

// two routers, as in Level 2, with R2 running OSPF
const BR = '@router R2\n@cable R1 g0/2 R2 g0/0\n@on R2\nhostname R2\ninterface g0/0\nip address 10.0.0.2 255.255.255.252\nno shutdown\n@pc PC6 192.168.3.10/24 192.168.3.1\n@cable PC6 fa0 R2 g0/1\ninterface g0/1\nip address 192.168.3.1 255.255.255.0\nno shutdown\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown\n';
const R2O = '@on R2\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.0.0 0.0.0.3 area 0\nnetwork 192.168.3.0 0.0.0.255 area 0\n';
const R1O = '@on R1\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\n';
const TWO = BR + R2O + '@console R1', BOTH = BR + R2O + R1O + '@console R1';
const OSPF1 = 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\nend';

// OSPF: the process, its mode and its settings
t('router ospf has its own prompt', run('en\nconf t\nrouter ospf 1', TWO, true).screen, /\nR1\(config-router\)#$/);
t('a neighbour comes up, and says so', out(OSPF1, TWO), /network 10\.0\.0\.0 0\.0\.0\.3 area 0\n%OSPF-5-ADJCHG: Process 1, Nbr 2\.2\.2\.2 on GigabitEthernet0\/2 from LOADING to FULL, Loading Done\n/);
t('show ip ospf neighbor', out('en\nsh ip ospf nei', BOTH), /\n\nNeighbor ID     Pri   State           Dead Time   Address         Interface\n2\.2\.2\.2           1   FULL\/DR         00:00:3\d    10\.0\.0\.2        GigabitEthernet0\/2$/);
t('the other end sees a BDR', out('en\nsh ip ospf nei', BOTH.replace('@console R1', '@console R2')), /1\.1\.1\.1           1   FULL\/BDR        00:00:3\d    10\.0\.0\.1        GigabitEthernet0\/0$/);
t('an O route, with distance and cost', out('en\nsh ip route', BOTH), /\nO     192\.168\.3\.0\/24 \[110\/2\] via 10\.0\.0\.2, 00:00:\d\d, GigabitEthernet0\/2$/);
t('the route really works', out('ping 192.168.3.10', BOTH.replace('@console R1', '@console PC1')), /Reply from 192\.168\.3\.10: bytes=32/);
t('show ip route ospf keeps only O routes', out('en\nsh ip route ospf', BOTH), /Gateway of last resort is not set\n\nO     192\.168\.3\.0\/24 \[110\/2\]/);
t('the running configuration', out('en\nsh run | section ospf', BOTH), /^router ospf 1\n router-id 1\.1\.1\.1\n network 192\.168\.1\.0 0\.0\.0\.255 area 0\n network 10\.0\.0\.0 0\.0\.0\.3 area 0$/m);
t('host bits under the wildcard are cleared', out('en\nconf t\nrouter ospf 1\nnetwork 10.0.0.1 0.0.0.3 area 0\ndo sh run | include network', TWO), /^ network 10\.0\.0\.0 0\.0\.0\.3 area 0$/m);
t('a statement in two areas is refused', out('en\nconf t\nrouter ospf 1\nnetwork 10.0.0.0 0.0.0.3 area 0\nnetwork 10.0.0.0 0.0.0.3 area 1', TWO), /% Network 10\.0\.0\.0 0\.0\.0\.3 is already in area 0$/);
t('ip ospf on the interface does the same', out('en\nconf t\nrouter ospf 1\nrouter-id 1.1.1.1\nint g0/2\nip ospf 1 area 0\nend\nsh run | section GigabitEthernet0/2', TWO), /interface GigabitEthernet0\/2\n ip address 10\.0\.0\.1 255\.255\.255\.252\n ip ospf 1 area 0$/);
t('ip ospf on an interface starts the process', out('en\nconf t\nint g0/2\nip ospf 7 area 0\ndo sh run | include router ospf', TWO), /^router ospf 7$/m);
t('router ID is the highest address', out('en\nsh ip ospf nei', BR + R2O + '@on R1\nrouter ospf 1\nnetwork 0.0.0.0 255.255.255.255 area 0\n@console R2'), /192\.168\.1\.1       1   FULL\/DR /);
t('a router ID typed late needs a clear', out('en\nconf t\nrouter ospf 1\nrouter-id 9.9.9.9', BOTH), /router-id 9\.9\.9\.9\n% OSPF: Reload or use "clear ip ospf process" command, for this to take effect$/);
t('a router ID typed first is taken at once', out('en\nconf t\nrouter ospf 1\nrouter-id 9.9.9.9\nnetwork 10.0.0.0 0.0.0.3 area 0\nend\nsh ip ospf nei', TWO), /2\.2\.2\.2           1   FULL\/BDR/);
const cl = run('en\nclear ip ospf process', BOTH, true); t('clear asks', cl.screen, /Reset ALL OSPF processes\? \[no\]: $/); t('Enter answers it', cl.blank, true);
t('yes resets the neighbours', out('en\nconf t\nrouter ospf 1\nrouter-id 9.9.9.9\nend\nclear ip ospf process\nyes\nsh ip ospf nei', BOTH), /from FULL to DOWN, Neighbor Down: Interface down or detached\n%OSPF-5-ADJCHG: Process 1, Nbr 2\.2\.2\.2 on GigabitEthernet0\/2 from LOADING to FULL, Loading Done[\s\S]*2\.2\.2\.2           1   FULL\/BDR/);
t('show ip ospf interface brief', out('en\nsh ip ospf int br', BOTH), /^Interface    PID   Area            IP Address\/Mask    Cost  State Nbrs F\/C\nGi0\/0        1     0               192\.168\.1\.1\/24     1     DR    0\/0\nGi0\/2        1     0               10\.0\.0\.1\/30        1     BDR   1\/1$/m);
t('a wrong area: no neighbour', out('en\nsh ip ospf nei\nsh ip ospf int br', BR + R2O + R1O.replace('0.0.0.3 area 0', '0.0.0.3 area 1') + '@console R1'), /Interface\nR1#sh ip ospf int br[\s\S]*Gi0\/2        1     1 /);
t('passive: no neighbour', out('en\nsh ip ospf nei', BOTH + '\n@on R1\nrouter ospf 1\npassive-interface g0/2\n@console R1'), /Interface$/);
t('passive, then not: the neighbour comes back', out('en\nconf t\nrouter ospf 1\nno passive-interface g0/2', BOTH + '\n@on R1\nrouter ospf 1\npassive-interface g0/2\n@console R1'), /no passive-interface g0\/2\n%OSPF-5-ADJCHG: Process 1, Nbr 2\.2\.2\.2 on GigabitEthernet0\/2 from LOADING to FULL/);
t('passive-interface default', out('en\nconf t\nrouter ospf 1\npassive-interface default\nno passive-interface g0/2\ndo sh run | section ospf', BOTH), /passive-interface default\n no passive-interface GigabitEthernet0\/2\n network/);
t('passive still shares the network', out('en\nsh ip route ospf', BR + R2O + '@on R2\nrouter ospf 1\npassive-interface g0/1\n' + R1O + '@console R1'), /O     192\.168\.3\.0\/24/);
t('the link going down drops the neighbour', out('en\nconf t\nint g0/2\nshutdown', BOTH), /changed state to down\n%OSPF-5-ADJCHG: Process 1, Nbr 2\.2\.2\.2 on GigabitEthernet0\/2 from FULL to DOWN, Neighbor Down: Interface down or detached$/);
t('the far end is logged too', out('en\nsh logging | include ADJCHG', BOTH + '\n@on R2\nlogging buffered\n@on R1\ninterface g0/2\nshutdown\n@console R2'), /Nbr 1\.1\.1\.1 on GigabitEthernet0\/0 from FULL to DOWN, Neighbor Down: Interface down or detached/);
t('a neighbour that goes quiet: the dead timer', out('en\nsh logging | include ADJCHG', BOTH + '\n@on R2\nlogging buffered\n@on R1\nrouter ospf 1\nno network 10.0.0.0 0.0.0.3 area 0\n@console R2'), /Nbr 1\.1\.1\.1 on GigabitEthernet0\/0 from FULL to DOWN, Neighbor Down: Dead timer expired/);
t('neighbours know each other’s card', out('en\nping 10.0.0.2', BOTH), /!!!!!/);
t('a static route beats OSPF to the same network', out('en\nconf t\nip route 192.168.3.0 255.255.255.0 10.0.0.2\nend\nsh ip route | include 192.168.3', BOTH), /^S        192\.168\.3\.0 \[1\/0\] via 10\.0\.0\.2$|^S     192\.168\.3\.0\/24 \[1\/0\] via 10\.0\.0\.2$/m);
t('no O line where the static one is', out('en\nconf t\nip route 192.168.3.0 255.255.255.0 10.0.0.2\nend\nsh ip route', BOTH), /^((?!O {5}192\.168\.3)[\s\S])*$/);

// three routers: cost, equal costs, reference bandwidth, a default handed out
const TRI = '@router R2\n@router R3\n@unplug R1 g0/1\n@cable R1 g0/2 R2 g0/0\n@cable R1 g0/1 R3 g0/1\n@cable R2 g0/2 R3 g0/0\n@cable S2 g0/1 R2 g0/1\n@router ISP\n@cable R3 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n' +
  '@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown\nip route 0.0.0.0 0.0.0.0 203.0.113.2\n' +
  '@on R2\nhostname R2\ninterface g0/0\nip address 10.0.12.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.23.1 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 2.2.2.2\nnetwork 0.0.0.0 255.255.255.255 area 0\n' +
  '@on R3\nhostname R3\ninterface g0/0\nip address 10.0.23.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 10.0.13.2 255.255.255.252\nno shutdown\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nno shutdown\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nrouter ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.0.0 0.255.255.255 area 0\ndefault-information originate\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.13.1 255.255.255.252\nno shutdown\ninterface g0/2\nip address 10.0.12.1 255.255.255.252\nno shutdown\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 0.0.0.0 255.255.255.255 area 0\n@console R1';
t('the cheaper way', out('en\nsh ip route | include 192.168.2', TRI), /^O     192\.168\.2\.0\/24 \[110\/2\] via 10\.0\.12\.2, 00:00:\d\d, GigabitEthernet0\/2$/m);
t('two equal ways, two lines', out('en\nsh ip route | begin 10.0.23', TRI), /^O        10\.0\.23\.0\/30 \[110\/2\] via 10\.0\.13\.2, 00:00:\d\d, GigabitEthernet0\/1\n {22}\[110\/2\] via 10\.0\.12\.2, 00:00:\d\d, GigabitEthernet0\/2$/m);
t('a cost of your own moves the route', out('en\nconf t\nint g0/2\nip ospf cost 10\nend\nsh ip route | include 192.168.2', TRI), /O     192\.168\.2\.0\/24 \[110\/3\] via 10\.0\.13\.2/);
t('ip ospf cost in the settings', out('en\nconf t\nint g0/2\nip ospf cost 10\ndo sh run | section GigabitEthernet0/2', TRI), /ip address 10\.0\.12\.1 255\.255\.255\.252\n ip ospf cost 10$/);
t('the reference bandwidth, and its warning', out('en\nconf t\nrouter ospf 1\nauto-cost reference-bandwidth 10000\ndo sh ip ospf int br', TRI), /% OSPF: Reference bandwidth is changed\.\n {8}Please ensure reference bandwidth is consistent across all routers\.\n[\s\S]*Gi0\/1        1     0               10\.0\.13\.1\/30       10    /);
t('O*E2 from the edge router', out('en\nsh ip route | begin Gateway', TRI), /^Gateway of last resort is 10\.0\.13\.2 to network 0\.0\.0\.0\n\nO\*E2  0\.0\.0\.0\/0 \[110\/1\] via 10\.0\.13\.2, 00:00:\d\d, GigabitEthernet0\/1$/m);
t('no default to hand out without one of its own', out('en\nsh ip route | include Gateway', TRI.replace('ip route 0.0.0.0 0.0.0.0 203.0.113.1\n', '')), /Gateway of last resort is not set/);
t('always hands one out anyway', out('en\nsh ip route | include Gateway', TRI.replace('ip route 0.0.0.0 0.0.0.0 203.0.113.1\n', '').replace('default-information originate', 'default-information originate always')), /Gateway of last resort is 10\.0\.13\.2/);
t('the default route really leads out', out('en\nping 198.51.100.10', TRI), /Success rate is [1-9]\d* percent/);

// IPv6
const V6 = BR + '@ip6 PC1 2001:db8:1::10/64 2001:db8:1::1\n@ip6 PC6 2001:db8:3::10/64 2001:db8:3::1\n@on R2\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:12::2/64\ninterface g0/1\nipv6 address 2001:db8:3::1/64\nexit\nipv6 route ::/0 2001:db8:12::1\n@console R1';
const V6A = '\n@on R1\nipv6 unicast-routing\ninterface g0/0\nipv6 address 2001:db8:1::1/64\ninterface g0/2\nipv6 address 2001:db8:12::1/64\nexit\nipv6 route 2001:db8:3::/64 2001:db8:12::2';
t('show ipv6 interface brief', out('en\nsh ipv6 int br', V6 + V6A + '\n@console R1'), /^GigabitEthernet0\/0     \[up\/up\]\n    FE80::201:42FF:FE04:DD7E\n    2001:DB8:1::1\nGigabitEthernet0\/1     \[administratively down\/down\]\n    unassigned\n/m);
t('the link-local address is made from the card (EUI-64)', out('en\nsh int g0/0 | include bia', V6 + V6A + '\n@console R1'), /0001\.4204\.dd7e/);
t('addresses are written short, in capitals', out('en\nconf t\nint g0/0\nipv6 address 2001:0DB8:0000:0001:0000:0000:0000:0010/64\ndo sh run | include ipv6 address', V6), /^ ipv6 address 2001:DB8:0:1::10\/64$/m);
t('eui-64 makes the second half', out('en\nconf t\nint g0/0\nipv6 address 2001:db8:1::/64 eui-64\ndo sh ipv6 int br | include 2001', V6), /2001:DB8:1:0:201:42FF:FE04:DD7E/);
t('a link-local address typed in', out('en\nconf t\nint g0/0\nipv6 address fe80::1 link-local\ndo sh ipv6 int br | include FE80::1$', V6), /^    FE80::1$/m);
t('a link-local address must be FE80', out('en\nconf t\nint g0/0\nipv6 address 2001:db8::1 link-local', V6), /% Invalid link-local address$/);
t('a bad address is refused at its place', out('en\nconf t\nint g0/0\nipv6 address 2001:db8:::1/64', V6), /\^\n% Invalid input detected/);
t('show ipv6 route', out('en\nsh ipv6 route', V6 + V6A + '\n@console R1'), /^IPv6 Routing Table - default - 6 entries\nCodes: C - Connected, L - Local, S - Static[\s\S]*\nC   2001:DB8:1::\/64 \[0\/0\]\n     via GigabitEthernet0\/0, directly connected\nL   2001:DB8:1::1\/128 \[0\/0\]\n     via GigabitEthernet0\/0, receive\nS   2001:DB8:3::\/64 \[1\/0\]\n     via 2001:DB8:12::2\n[\s\S]*L   FF00::\/8 \[0\/0\]\n     via Null0, receive$/m);
t('ipv6 route in the settings', out('en\nsh run | include ipv6', V6 + V6A + '\n@console R1'), /^ipv6 unicast-routing\n ipv6 address 2001:DB8:1::1\/64\n ipv6 address 2001:DB8:12::1\/64\nipv6 route 2001:DB8:3::\/64 2001:DB8:12::2$/m);
t('a ping with no route', out('en\nping 2001:db8:9::1', V6 + V6A + '\n@console R1'), /% No valid route for destination$/);
t('an IPv6 ping across', out('en\nping 2001:db8:3::10', V6 + V6A + '\n@console R1'), /Sending 5, 100-byte ICMP Echos to 2001:DB8:3::10, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent \(5\/5\)/);
t('a PC’s IPv6 ping', out('ping 2001:db8:3::10', V6 + V6A + '\n@console PC1'), /Pinging 2001:db8:3::10 with 32 bytes of data:\nReply from 2001:db8:3::10: time<1ms\n/);
t('ipconfig shows IPv6 first', out('ipconfig', V6 + V6A + '\n@console PC1'), /IPv6 Address\. \. \. \. \. \. \. \. \. \. \. : 2001:db8:1::10\n   Link-local IPv6 Address \. \. \. \. \. : fe80::[0-9a-f:]+%11\n   IPv4 Address[\s\S]*Default Gateway \. \. \. \. \. \. \. \. \. : 2001:db8:1::1\n {39}192\.168\.1\.1/);
t('without ipv6 unicast-routing, nothing passes through', out('ping 2001:db8:3::10', V6 + V6A + '\n@on R2\nno ipv6 unicast-routing\n@console PC1'), /Request timed out\.\n[\s\S]*Lost = 4 \(100% loss\)/);
t('but the router still answers for itself', out('ping 2001:db8:12::2', V6 + V6A + '\n@on R2\nno ipv6 unicast-routing\n@console PC1'), /Reply from 2001:db8:12::2: time<1ms/);
t('IPv4 is untouched by IPv6', out('en\nsh ip int br', V6 + V6A + '\n@console R1'), /GigabitEthernet0\/2     10\.0\.0\.1 /);

// HSRP
const HS = '@router R2\n@cable R2 g0/0 S1 g0/2\n@on R2\nhostname R2\ninterface g0/0\nip address 192.168.1.3 255.255.255.0\nno shutdown\n@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.2 255.255.255.0\nno shutdown';
const HS1 = '\nstandby 1 ip 192.168.1.1\nstandby 1 priority 110\nstandby 1 preempt';
const HSB = HS + HS1 + '\n@on R2\ninterface g0/0\nstandby 1 ip 192.168.1.1';
t('alone, a router becomes active', out('en\nconf t\nint g0/0\nstandby 1 ip 192.168.1.1', HS), /%HSRP-5-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Speak -> Standby\n%HSRP-5-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Standby -> Active$/);
t('the second stands by', out('en\nconf t\nint g0/0\nstandby 1 ip 192.168.1.1', HS + HS1 + '\n@console R2'), /standby 1 ip 192\.168\.1\.1\n%HSRP-5-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Speak -> Standby$/);
t('show standby brief, standing by', out('en\nsh standby br', HSB + '\n@console R2'), /^ {21}P indicates configured to preempt\.\n {21}\|\nInterface   Grp  Pri P State   Active          Standby         Virtual IP\nGi0\/0       1    100   Standby 192\.168\.1\.2     local           192\.168\.1\.1$/m);
t('show standby brief, active', out('en\nsh standby br', HSB + '\n@console R1'), /Gi0\/0       1    110 P Active  local           192\.168\.1\.3     192\.168\.1\.1$/);
t('the settings', out('en\nsh run | section GigabitEthernet0/0', HSB + '\n@console R1'), /ip address 192\.168\.1\.2 255\.255\.255\.0\n standby 1 ip 192\.168\.1\.1\n standby 1 priority 110\n standby 1 preempt$/);
t('PCs reach the virtual gateway', out('ping 192.168.1.1', HSB + '\n@console PC1'), /Reply from 192\.168\.1\.1: bytes=32 time<1ms TTL=255/);
t('the virtual MAC on the switch', out('en\nsh mac address-table', HSB + '\n@on S1\nhostname S1\n@console S1'), /   1    0000\.0c07\.ac01    DYNAMIC     Gi0\/1\n/);
t('the active router fails', out('en\nsh standby br', HSB + '\n@on R1\ninterface g0/0\nshutdown\n@console R2'), /Gi0\/0       1    100   Active  local           unknown         192\.168\.1\.1$/);
t('the PCs carry on', out('ping 192.168.1.1', HSB + '\n@on R1\ninterface g0/0\nshutdown\n@console PC1'), /Received = 4, Lost = 0/);
t('logged as it goes', out('en\nconf t\nint g0/0\nshutdown', HSB + '\n@console R1'), /%HSRP-5-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Active -> Init$/);
t('preempt takes over again', out('en\nconf t\nint g0/0\nno shutdown\nend\nsh standby br', HSB + '\n@on R1\ninterface g0/0\nshutdown\n@console R1'), /Gi0\/0       1    110 P Active  local           192\.168\.1\.3/);
t('without preempt, it stays standby', out('en\nconf t\nint g0/0\nno shutdown\nend\nsh standby br', HSB.replace('\nstandby 1 preempt', '') + '\n@on R1\ninterface g0/0\nshutdown\n@console R1'), /Gi0\/0       1    110   Standby 192\.168\.1\.3     local/);
t('the higher address wins a tie', out('en\nsh standby br', HS + '\nstandby 1 ip 192.168.1.1\n@on R2\ninterface g0/0\nstandby 1 ip 192.168.1.1\nstandby 1 preempt\n@console R2'), /Gi0\/0       1    100 P Active  local           192\.168\.1\.2/);
t('a virtual address outside the network', out('en\nconf t\nint g0/0\nstandby 1 ip 10.9.9.9', HS), /% Address 10\.9\.9\.9 in group 1 not within subnet on interface GigabitEthernet0\/0$/);

// the clock and NTP
const NT = '@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc TIME 192.0.2.123/24 192.0.2.1\n@ntp TIME\n@cable TIME fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.0.2.1 255.255.255.0\nno shutdown\n' +
  '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 203.0.113.2 255.255.255.252\nno shutdown\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n@console R1';
t('an unset clock has a star', out('show clock', NT), /^R1>show clock\n\*\d\d:\d\d:\d\d\.\d{3} UTC Mon Mar 1 1993$/);
t('the clock moves on', (() => { const a = out('show clock\nshow clock', NT).split('\n'); return a[1] !== a[3] ? 'moves' : 'stuck'; })(), 'moves');
t('NTP sets it', out('en\nconf t\nntp server 192.0.2.123\nend\nsh clock', NT), /\n\d\d:\d\d:\d\d\.\d{3} UTC Fri Dec 11 2026$/);
t('show ntp associations', out('en\nsh ntp associations', NT + '\n@on R1\nntp server 192.0.2.123\n@console R1'), /^  address         ref clock       st   when   poll reach  delay  offset   disp\n\*~192\.0\.2\.123     \.GPS\.            1 +\d+     64   377  1\.000   0\.500  1\.937\n \* sys\.peer, # selected, \+ candidate, - outlyer, x falseticker, ~ configured$/m);
t('a server out of reach', out('en\nsh ntp associations\nsh clock', NT + '\n@on R1\nntp server 192.0.2.99\n@console R1'), / ~192\.0\.2\.99      \.INIT\.          16      -     64     0  0\.000   0\.000 15937\.\n[\s\S]*\n\*\d\d:\d\d/);
t('down the chain, one stratum more', out('en\nsh ntp associations', NT + '\n@on R1\nntp server 192.0.2.123\n@on S1\nntp server 192.168.1.1\n@console S1'), /\*~192\.168\.1\.1     192\.0\.2\.123      2 /);
t('ntp server in the settings, at the end', out('en\nsh run | begin line vty', NT + '\n@on R1\nntp server 192.0.2.123\n@console R1'), /!\nntp server 192\.0\.2\.123\n!\nend$/);
t('a reload loses the time', out('en\nreload\nno\nno\nsh clock', NT + '\n@on R1\nntp server 192.0.2.123\n@console R1'), /\n\*\d\d:\d\d:\d\d/);

// log messages: timestamps, the buffer, syslog, the console's level
t('a timestamp on each message', out('en\nconf t\nservice timestamps log datetime msec\nint g0/1\nno shutdown', NT), /\n\*Mar  1 00:\d\d:\d\d\.\d{3}: %LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to up\n\*Mar  1 00:\d\d:\d\d\.\d{3}: %LINEPROTO-5-UPDOWN/);
t('with NTP, the real date and no star', out('en\nconf t\nntp server 192.0.2.123\nservice timestamps log datetime msec\nint g0/1\nno shutdown', NT), /\nDec 11 09:\d\d:\d\d\.\d{3}: %LINK-3-UPDOWN/);
t('timestamps in the settings, first', out('en\nconf t\nservice timestamps log datetime msec\ndo sh run | begin service', NT), /^service timestamps log datetime msec\nno service password-encryption$/m);
t('no buffer until asked', out('en\nsh logging', NT), /    Buffer logging:  disabled, xml disabled,\n {20}filtering disabled\n[\s\S]*Logging Source-Interface: {7}VRF Name:$/);
t('the buffer keeps them', out('en\nconf t\nlogging buffered\nint g0/1\nno shutdown\nend\nsh logging | begin Log Buffer', NT), /^Log Buffer \(8192 bytes\):\n\n%LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0\/1, changed state to up\n%SYS-5-CONFIG_I: Configured from console by console$/m);
t('syslog: the host and the trap level', out('en\nconf t\nlogging host 192.168.1.20\nlogging trap warnings\nint g0/1\nno shutdown\nend\nsh logging | begin Trap', NT), /^    Trap logging: level warnings, \d+ message lines logged\n {8}Logging to 192\.168\.1\.20  \(udp port 514, audit disabled,\n {14}link up\),\n {14}1 message lines logged,/m);
t('logging A.B.C.D is logging host', out('en\nconf t\nlogging 192.168.1.20\nlogging trap 4\ndo sh run | include logging', NT), /^logging trap warnings\nlogging host 192\.168\.1\.20$/m);
t('logging buffered in the settings', out('en\nconf t\nlogging buffered\ndo sh run | include logging', NT), /^logging buffered$/m);
t('a quieter console', out('en\nconf t\nlogging console warnings\nint g0/1\nno shutdown', NT), /no shutdown\n%LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to up$/);
t('the quieter console still counts them', out('en\nconf t\nlogging console warnings\nlogging buffered\nint g0/1\nno shutdown\nend\nsh logging | include LINEPROTO', NT), /%LINEPROTO-5-UPDOWN/);
t('over SSH, no messages without terminal monitor', out('enable\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\nservice timestamps log datetime msec\nend', '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nenable secret Teal4Door\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nusername admin secret Blue7Kite\nline vty 0 15\nlogin local\n@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\n@console R1'), /S1\(config\)#service timestamps log datetime msec\nS1\(config\)#end$/);

// traceroute
t('traceroute, hop by hop', out('en\ntraceroute 192.168.3.10', BOTH), /^Type escape sequence to abort\.\nTracing the route to 192\.168\.3\.10\nVRF info: \(vrf in name\/id, vrf out name\/id\)\n  1 10\.0\.0\.2 \d msec \d msec \d msec\n  2 192\.168\.3\.10 \d msec \d msec \d msec$/m);
t('a router with no route: !H', out('en\ntraceroute 172.16.5.1', BR + 'ip route 0.0.0.0 0.0.0.0 10.0.0.2\n@console R1'), /  1 10\.0\.0\.2 \d msec \d msec \d msec\n  2 10\.0\.0\.2 !H  \*  !H $/);
t('an access list: !A', out('en\ntraceroute 192.168.3.10', BOTH + '\n@on R2\nip access-list extended NO\ndeny ip any host 192.168.3.10\npermit ip any any\ninterface g0/0\nip access-group NO in\n@console R1'), /  1 10\.0\.0\.2 !A  \*  !A $/);
t('nothing answers: stars, to 30', out('en\ntraceroute 10.0.0.2', BR + 'interface g0/2\nshutdown\nip route 0.0.0.0 0.0.0.0 192.168.1.254\n@console R1').split('\n').filter(l => /^ {1,2}\d+  \*  \*  \* $/.test(l)).length, 30);
t('a name is not looked up', out('en\ntraceroute loop.example', BOTH), /% Unrecognized host or address, or protocol not running\.$/);

// the judge: OSPF by what it does
const STEP = { setup: TWO, sol: OSPF1 };
t('network statements pass', chk(STEP, OSPF1), 'ok');
t('ip ospf on each interface passes too', chk(STEP, 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\ninterface g0/0\nip ospf 1 area 0\ninterface g0/2\nip ospf 1 area 0\nend'), 'ok');
t('one wide statement passes too', chk(STEP, 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 0.0.0.0 255.255.255.255 area 0\nend'), 'ok');
t('another process number passes too', chk(STEP, OSPF1.replace('router ospf 1', 'router ospf 10')), 'ok');
t('a missing interface is named', chk(STEP, 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 10.0.0.0 0.0.0.3 area 0\nend'), /^OSPF isn’t running on GigabitEthernet0\/0 yet, so its network, 192\.168\.1\.0\/24, isn’t shared/);
t('no OSPF at all', chk(STEP, 'enable'), /^OSPF isn’t running yet/);
t('saved two ways, both pass', chk({ setup: TWO, sol: OSPF1 + '\ncopy run start' }, 'enable\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 0.0.0.0 255.255.255.255 area 0\nend\nwr'), 'ok');
t('saved before the change is still caught', chk({ setup: TWO, sol: OSPF1 + '\ncopy run start' }, 'enable\nwr\nconfigure terminal\nrouter ospf 1\nrouter-id 1.1.1.1\nnetwork 0.0.0.0 255.255.255.255 area 0\nend'), /isn’t the latest/);
t('an IPv6 address', chk({ setup: V6, sol: 'enable\nconfigure terminal\ninterface g0/0\nipv6 address 2001:db8:1::1/64\nend' }, 'enable\nconfigure terminal\ninterface g0/0\nipv6 address 2001:db8:1::2/64\nend'), /^GigabitEthernet0\/0 should have the IPv6 address 2001:DB8:1::1\/64, and it has 2001:DB8:1::2\/64/);
t('logging trap by number or name', chk({ setup: NT, sol: 'enable\nconfigure terminal\nlogging trap warnings\nend' }, 'enable\nconfigure terminal\nlogging trap 4\nend'), 'ok');

// help: ? in the new places
t('? in router ospf', out('en\nconf t\nrouter ospf 1\n?', TWO), /Router configuration commands:\n[\s\S]*  network +Enable routing on an IP network\n[\s\S]*  router-id +router-id for this OSPF process/);
t('router-id ?', out('en\nconf t\nrouter ospf 1\nrouter-id ?', TWO), /  A\.B\.C\.D  OSPF router-id in IP address format$/);
t('show ? has ntp and standby', out('en\nshow ?', TWO), /  ntp +Network time protocol\n[\s\S]*  standby +standby information/);
t('show ip ? is as it was', out('en\nshow ip ?', TWO), /  ospf\s*\n/);
t('a command from configuration mode leaves router ospf', run('en\nconf t\nrouter ospf 1\ninterface g0/0', TWO, true).screen, /\nR1\(config-if\)#$/);
t('ne is ambiguous in router ospf', out('en\nconf t\nrouter ospf 1\nne 10.0.0.0 0.0.0.3 area 0', TWO), /% Ambiguous command:  "ne"/);

console.log(n + ' tests, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
