// Tests for what Level 3 of Routers and switches added to the practice network (sim-rs.js):  node t_rs3.js
// Access lists, NAT, port security, DHCP snooping, spanning tree, PortFast and BPDU guard, EtherChannel, and how the judge words them.
const RS = require('./sim-rs.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, live) => RS.run(code, { setup: setup || '', live: !!live });
const out = (code, setup) => run(code, setup).screen;
const VL = 'vlan 10\nname STAFF\nvlan 20\nname GUESTS';
const STICK = '@ip PC1 192.168.10.10/24 192.168.10.1\n@ip PC2 192.168.10.11/24 192.168.10.1\n@ip PC3 192.168.20.10/24 192.168.20.1\n@ip PC4 192.168.20.11/24 192.168.20.1\n' +
  '@on S1\nhostname S1\n' + VL + '\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\n' +
  '@on R1\nhostname R1\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0';
const ACL = STICK + '\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@pc SRV 192.168.2.20/24 192.168.2.1\n@cable SRV fa0 S2 fa0/2';
const L10 = '\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\ninterface g0/1\nip access-group 10 out';
const GUESTS = '\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any';

// standard access lists
t('a standard list, shown', out('en\nconf t\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\nend\nsh access-lists', ACL), /Standard IP access list 10\n {4}10 deny {3}192\.168\.20\.0, wildcard bits 0\.0\.0\.255\n {4}20 permit any$/);
t('in the running configuration, after the routes', out('en\nsh run | include access-list', ACL + L10), /^access-list 10 deny {3}192\.168\.20\.0 0\.0\.0\.255\naccess-list 10 permit any$/m);
t('a host in a standard list is its address alone', out('en\nconf t\naccess-list 11 deny host 192.168.20.10\ndo sh access-lists 11', ACL), /10 deny {3}192\.168\.20\.10$/);
t('an address alone is a host', out('en\nconf t\naccess-list 11 permit 192.168.20.10\ndo sh run | include access-list', ACL), /^access-list 11 permit 192\.168\.20\.10$/m);
t('host bits under the wildcard are cleared', out('en\nconf t\naccess-list 12 permit 192.168.20.77 0.0.0.255\ndo sh access-lists 12', ACL), /10 permit 192\.168\.20\.0, wildcard bits 0\.0\.0\.255$/);
t('a number out of range', out('en\nconf t\naccess-list 100 permit any', ACL), /Invalid input|Incomplete/);
t('the same line twice is kept once', out('en\nconf t\naccess-list 10 permit any\naccess-list 10 permit any\ndo sh access-lists', ACL), /20 permit any|10 permit any$/);
t('no access-list takes the whole list', out('en\nconf t\naccess-list 10 permit any\nno access-list 10 permit any\ndo sh access-lists', ACL), /do sh access-lists$/);
t('on an interface', out('en\nsh run | section 0/1$', ACL + L10), /interface GigabitEthernet0\/1\n ip address 192\.168\.2\.1 255\.255\.255\.0\n ip access-group 10 out$/);
t('a guest is turned away, by the router', out('ping 192.168.2.20', ACL + L10 + '\n@console PC3'), /(Reply from 192\.168\.20\.1: Destination host unreachable\.\n){4}\nPing statistics for 192\.168\.2\.20:\n {4}Packets: Sent = 4, Received = 4, Lost = 0 \(0% loss\),$/);
t('staff get through', out('ping 192.168.2.20', ACL + L10 + '\n@console PC1'), /Reply from 192\.168\.2\.20: bytes=32/);
t('guests still reach staff', out('ping 192.168.10.10', ACL + L10 + '\n@console PC3'), /Reply from 192\.168\.10\.10: bytes=32/);
t('the deny at the end', out('ping 192.168.2.20', ACL + '\naccess-list 10 deny 192.168.20.0 0.0.0.255\ninterface g0/1\nip access-group 10 out\n@console PC1'), /Destination host unreachable/);
t('a list that doesn\'t exist lets everything through', out('ping 192.168.2.20', ACL + '\ninterface g0/1\nip access-group 99 out\n@console PC3'), /Reply from 192\.168\.2\.20: bytes=32/);
t('matches are counted', out('en\nsh access-lists', ACL + L10 + '\n@ping PC3 192.168.2.20\n@ping PC1 192.168.2.20\n@console R1'), /10 deny {3}192\.168\.20\.0, wildcard bits 0\.0\.0\.255 \(4 matches\)\n {4}20 permit any \(4 matches\)$/);
t('one match', out('en\nsh access-lists', ACL + '\naccess-list 10 permit any\ninterface g0/1\nip access-group 10 out\n@console S2\n@on S2\ninterface vlan 1\nip address 192.168.2.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.2.1\n@console R1'), /permit any$/);
t('clear access-list counters', out('en\nclear access-list counters\nsh access-lists', ACL + L10 + '\n@ping PC3 192.168.2.20\n@console R1'), /20 permit any$/);
t('a router\'s own ping is not checked on the way out', out('en\nping 192.168.2.20', ACL + '\naccess-list 10 deny any\ninterface g0/1\nip access-group 10 out\n@console R1'), /!!!!/);
t('a ping turned away from a router: U.U.U', out('en\nping 192.168.20.10', ACL + '\nip access-list extended NOPING\ndeny icmp any any\npermit ip any any\ninterface g0/0.20\nip access-group NOPING in\n@on R1\n@router R2\n@cable R1 g0/2 R2 g0/0\n@on R2\nhostname R2\ninterface g0/0\nip address 10.0.0.2 255.255.255.252\nno shutdown\nip route 0.0.0.0 0.0.0.0 10.0.0.1\n@on R1\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown\ninterface g0/2\nip access-group NOPING in\n@console R2'), /U\.U\.U\nSuccess rate is 0 percent \(0\/5\)/);

// extended and named lists
t('an extended list', out('en\nconf t\naccess-list 110 deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\naccess-list 110 permit ip any any\ndo sh access-lists', ACL), /Extended IP access list 110\n {4}10 deny ip 192\.168\.20\.0 0\.0\.0\.255 192\.168\.10\.0 0\.0\.0\.255\n {4}20 permit ip any any$/);
t('extended in the running configuration: deny lined up', out('en\nconf t\naccess-list 110 deny ip any any\ndo sh run | include access-list', ACL), /^access-list 110 deny {3}ip any any$/m);
t('a port by name', out('en\nconf t\naccess-list 120 permit tcp any host 192.168.2.20 eq 80\ndo sh access-lists', ACL), /10 permit tcp any host 192\.168\.2\.20 eq www$/);
t('a udp port by name', out('en\nconf t\naccess-list 121 permit udp any any eq 67\ndo sh access-lists', ACL), /eq bootps$/);
t('an icmp type', out('en\nconf t\naccess-list 122 permit icmp any any echo-reply\ndo sh access-lists', ACL), /permit icmp any any echo-reply$/);
t('established', out('en\nconf t\naccess-list 123 permit tcp any any established\ndo sh access-lists', ACL), /permit tcp any any established$/);
t('a named list\'s prompt', run('en\nconf t\nip access-list extended GUESTS', ACL, true).screen, /\nR1\(config-ext-nacl\)#$/);
t('a standard named list\'s prompt', run('en\nconf t\nip access-list standard STAFF', ACL, true).screen, /\nR1\(config-std-nacl\)#$/);
t('named, in the running configuration', out('en\nsh run | section access-list', ACL + GUESTS), /^ip access-list extended GUESTS\n deny {3}ip 192\.168\.20\.0 0\.0\.0\.255 192\.168\.10\.0 0\.0\.0\.255\n permit ip any any$/m);
t('a line with its own number', out('en\nconf t\nip access-list extended GUESTS\n15 deny ip any host 192.168.2.2\ndo sh access-lists', ACL + GUESTS), /10 deny ip [^\n]+\n {4}15 deny ip any host 192\.168\.2\.2\n {4}20 permit ip any any$/);
t('no and a number', out('en\nconf t\nip access-list extended GUESTS\nno 10\ndo sh access-lists', ACL + GUESTS), /Extended IP access list GUESTS\n {4}20 permit ip any any$/);
t('a number already used', out('en\nconf t\nip access-list extended GUESTS\n10 permit ip any any', ACL + GUESTS), /% Duplicate sequence number$/);
t('a remark is in the settings, not in show', out('en\nconf t\nip access-list extended GUESTS\nremark Guests stay off the staff network\ndo sh access-lists\ndo sh run | include remark', ACL + GUESTS), /permit ip any any\nR1\(config-ext-nacl\)#do sh run \| include remark\n remark Guests stay off the staff network$/);
t('a numbered list edited by name', out('en\nconf t\nip access-list standard 10\n5 permit host 192.168.20.10\ndo sh access-lists', ACL + L10), /5 permit 192\.168\.20\.10\n {4}10 deny/);
t('ip access-list standard 100 is refused', out('en\nconf t\nip access-list standard 100', ACL), /Invalid input/);
t('guests in, near the source', out('ping 192.168.10.10\nping 192.168.2.20', ACL + GUESTS + '\ninterface g0/0.20\nip access-group GUESTS in\n@console PC3'), /Reply from 192\.168\.20\.1: Destination host unreachable\.[\s\S]*Reply from 192\.168\.2\.20: bytes=32/);
t('out on the guests\' side matches nothing', out('ping 192.168.10.10', ACL + GUESTS + '\ninterface g0/0.20\nip access-group GUESTS out\n@console PC3'), /Reply from 192\.168\.10\.10: bytes=32/);
t('echo replies can be stopped', out('ping 192.168.20.10', ACL + '\naccess-list 130 deny icmp any any echo-reply\naccess-list 130 permit ip any any\ninterface g0/0.20\nip access-group 130 in\n@console PC1'), /Lost = 4 \(100% loss\)/);
t('an inbound list sees DHCP requests too', out('ipconfig /renew', 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nip dhcp pool A\nnetwork 192.168.1.0 255.255.255.0\naccess-list 10 permit 192.168.1.0 0.0.0.255\ninterface g0/0\nip access-group 10 in\n@dhcp PC1\n@console PC1'), /unable to contact your DHCP server/);
const SSH = ACL + '\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\n@on S2\nhostname S2\ninterface vlan 1\nip address 192.168.2.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.2.1\n@on S1\ninterface vlan 10\nip address 192.168.10.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.10.1\n@on R1\naccess-list 11 permit 192.168.10.0 0.0.0.255\nline vty 0 4\naccess-class 11 in';
t('access-class turns a log-in away', out('en\nssh -l admin 192.168.2.1', SSH + '\n@console S2'), /% Connection refused by remote host$/);
t('and lets staff in', run('en\nssh -l admin 192.168.10.1', SSH + '\n@console S1', true).ask, true);
t('access-class in the running configuration', out('en\nsh run | section vty', SSH + '\n@console R1'), /line vty 0 4\n access-class 11 in\n login local\n transport input ssh/);
t('an extended list can stop SSH', out('en\nssh -l admin 192.168.10.1', SSH + '\n@on R1\naccess-list 140 deny tcp any any eq 22\naccess-list 140 permit ip any any\ninterface g0/0.10\nip access-group 140 in\n@console S1'), /Connection timed out/);

// NAT
const ISP = STICK + '\n@router ISP\n@cable R1 g0/2 ISP g0/0\n@pc WEB 198.51.100.10/24 198.51.100.1\n@cable WEB fa0 ISP g0/1\n@on ISP\nhostname ISP\ninterface g0/0\nip address 203.0.113.1 255.255.255.248\nno shutdown\ninterface g0/1\nip address 198.51.100.1 255.255.255.0\nno shutdown\n@on R1\ninterface g0/2\nip address 203.0.113.2 255.255.255.248\nno shutdown\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1';
const SIDES = '\ninterface g0/0.10\nip nat inside\ninterface g0/0.20\nip nat inside\ninterface g0/2\nip nat outside';
const PAT = '\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255' + SIDES + '\nip nat inside source list 1 interface g0/2 overload';
t('a private address gets no answer', out('ping 198.51.100.10', ISP + '\n@console PC1'), /Lost = 4 \(100% loss\)/);
t('the router itself gets one', out('en\nping 198.51.100.10', ISP), /!!!/);
t('sides in the running configuration', out('en\nsh run | section 0/2$', ISP + SIDES), / ip address 203\.0\.113\.2 255\.255\.255\.248\n ip nat outside\n ip virtual-reassembly in$/);
t('PAT: out and back', out('ping 198.51.100.10', ISP + PAT + '\n@console PC1'), /Reply from 198\.51\.100\.10: bytes=32/);
t('PAT: a guest too', out('ping 198.51.100.10', ISP + PAT + '\n@console PC3'), /Reply from 198\.51\.100\.10: bytes=32/);
t('PAT: translations, told apart by number', out('en\nsh ip nat translations', ISP + PAT + '\n@ping PC1 198.51.100.10\n@ping PC2 198.51.100.10\n@console R1'),
  /^Pro Inside global {6}Inside local {7}Outside local {6}Outside global\nicmp 203\.0\.113\.2:1 {5}192\.168\.10\.10:1 {4}198\.51\.100\.10:1 {4}198\.51\.100\.10:1\nicmp 203\.0\.113\.2:0 {5}192\.168\.10\.11:1 {4}198\.51\.100\.10:0 {4}198\.51\.100\.10:0$/m);
t('a third PC gets the next free number', out('en\nsh ip nat translations | include 192.168.20.10', ISP + PAT + '\n@ping PC1 198.51.100.10\n@ping PC2 198.51.100.10\n@ping PC3 198.51.100.10\n@console R1'), /^icmp 203\.0\.113\.2:2 /m);
t('the same PC again keeps its translation', out('en\nsh ip nat translations', ISP + PAT + '\n@ping PC1 198.51.100.10\n@ping PC1 198.51.100.10\n@console R1').split('\n').filter(l => /^icmp/.test(l)).length, 1);
t('no translations, nothing shown', out('en\nsh ip nat translations', ISP + PAT), /sh ip nat translations$/);
t('clear ip nat translation *', out('en\nclear ip nat translation *\nsh ip nat translations', ISP + PAT + '\n@ping PC1 198.51.100.10\n@console R1'), /sh ip nat translations$/);
t('left out of the list, left behind', out('ping 198.51.100.10', ISP + '\naccess-list 1 permit 192.168.10.0 0.0.0.255' + SIDES + '\nip nat inside source list 1 interface g0/2 overload\n@console PC3'), /Lost = 4 \(100% loss\)/);
t('no ip nat inside, no translation', out('ping 198.51.100.10', ISP + '\naccess-list 1 permit 192.168.10.0 0.0.0.255\ninterface g0/2\nip nat outside\nip nat inside source list 1 interface g0/2 overload\n@console PC1'), /Lost = 4 \(100% loss\)/);
const STATIC = '\ninterface g0/0.10\nip nat inside\ninterface g0/2\nip nat outside\nip nat inside source static 192.168.10.11 203.0.113.3';
t('static NAT is listed from the start', out('en\nsh ip nat translations', ISP + STATIC), /\n--- 203\.0\.113\.3 {8}192\.168\.10\.11 {6}--- {16}---$/);
t('static NAT answers from outside', out('ping 203.0.113.3', ISP + STATIC + '\n@console WEB'), /Reply from 203\.0\.113\.3: bytes=32/);
t('and from the provider\'s router', out('en\nping 203.0.113.3', ISP + STATIC + '\n@console ISP'), /\.\.!!!/);
t('a flow through static NAT', out('en\nsh ip nat translations', ISP + STATIC + '\n@ping WEB 203.0.113.3\n@console R1'), /\nicmp 203\.0\.113\.3:1 {5}192\.168\.10\.11:1 {4}198\.51\.100\.10:1 {4}198\.51\.100\.10:1$/);
t('static NAT on the way out', out('ping 198.51.100.10', ISP + STATIC + '\n@console PC2'), /Reply from 198\.51\.100\.10/);
t('static NAT in the running configuration', out('en\nsh run | include ip nat inside source', ISP + STATIC), /^ip nat inside source static 192\.168\.10\.11 203\.0\.113\.3$/m);
const POOL = '\naccess-list 1 permit 192.168.10.0 0.0.0.255\naccess-list 1 permit 192.168.20.0 0.0.0.255' + SIDES + '\nip nat pool PUBLIC 203.0.113.3 203.0.113.4 netmask 255.255.255.248\nip nat inside source list 1 pool PUBLIC';
t('a pool lends addresses in turn', out('en\nsh ip nat translations | include ---', ISP + POOL + '\n@ping PC1 198.51.100.10\n@ping PC2 198.51.100.10\n@console R1'), /--- 203\.0\.113\.3 {8}192\.168\.10\.10 [^\n]*\n--- 203\.0\.113\.4 {8}192\.168\.10\.11 /);
t('a pool runs out', out('ping 198.51.100.10', ISP + POOL + '\n@ping PC1 198.51.100.10\n@ping PC2 198.51.100.10\n@console PC3'), /Lost = 4 \(100% loss\)/);
t('a pool in the running configuration', out('en\nsh run | include pool', ISP + POOL), /^ip nat pool PUBLIC 203\.0\.113\.3 203\.0\.113\.4 netmask 255\.255\.255\.248\nip nat inside source list 1 pool PUBLIC$/m);
t('a pool backwards', out('en\nconf t\nip nat pool X 203.0.113.6 203.0.113.3 netmask 255.255.255.248', ISP), /%End address less than starting address$/);
t('ip nat inside source typed in an interface goes up a level', run('en\nconf t\ninterface g0/2\nip nat inside source static 192.168.10.11 203.0.113.3', ISP, true).screen, /\nR1\(config\)#$/);

// port security
const PS = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\n@on S1\nhostname S1';
const SEC = '\ninterface range fa0/1 - 4\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky';
const LAP = PS + SEC + '\n@unplug PC2 fa0\n@pc LAPTOP 192.168.1.50/24 192.168.1.1\n@cable LAPTOP fa0 S1 fa0/2';
t('not on a dynamic port', out('en\nconf t\nint fa0/1\nswitchport port-security', PS), /Command rejected: FastEthernet0\/1 is a dynamic port\.$/);
t('the rejection is an error, with a tip', RS.friendly(run('en\nconf t\nint fa0/1\nswitchport port-security', PS).err).tip, /switchport mode access/);
t('one card, learnt at once', out('en\nsh port-security interface fa0/1', PS + '\ninterface fa0/1\nswitchport mode access\nswitchport port-security'),
  /^Port Security {14}: Enabled\nPort Status {16}: Secure-up\nViolation Mode {13}: Shutdown\nAging Time {17}: 0 mins\nAging Type {17}: Absolute\nSecureStatic Address Aging : Disabled\nMaximum MAC Addresses {6}: 1\nTotal MAC Addresses {8}: 1\nConfigured MAC Addresses {3}: 0\nSticky MAC Addresses {7}: 0\nLast Source Address:Vlan {3}: 0050\.7966\.[0-9a-f]{4}:1\nSecurity Violation Count {3}: 0$/m);
t('a port without it', out('en\nsh port-security interface fa0/5', PS), /Port Security {14}: Disabled\nPort Status {16}: Secure-down/);
t('sticky cards in the running configuration', out('en\nsh run | section FastEthernet0/1$', PS + SEC), /interface FastEthernet0\/1\n switchport mode access\n switchport port-security\n switchport port-security mac-address sticky\n switchport port-security mac-address sticky 0050\.7966\.[0-9a-f]{4}$/);
t('maximum and violation, in order', out('en\nsh run | section FastEthernet0/1$', PS + '\ninterface fa0/1\nswitchport mode access\nswitchport port-security maximum 2\nswitchport port-security\nswitchport port-security violation restrict'),
  / switchport mode access\n switchport port-security maximum 2\n switchport port-security\n switchport port-security violation restrict$/);
t('secure cards are static in the MAC table', out('en\nsh mac address-table | include Fa0/1$', PS + SEC), /STATIC {6}Fa0\/1$/);
t('a stranger err-disables the port', out('en\nsh port-security interface fa0/2', LAP), /Port Status {16}: Secure-shutdown[\s\S]*Security Violation Count {3}: 1$/);
t('err-disabled in show interfaces', out('en\nsh interfaces fa0/2 | include line', LAP), /FastEthernet0\/2 is down, line protocol is down \(err-disabled\)$/);
t('down in show ip interface brief', out('en\nsh ip int br | include FastEthernet0/2', LAP), /FastEthernet0\/2 +unassigned +YES unset  down +down$/);
t('the laptop gets nowhere', out('ping 192.168.1.1', LAP + '\n@console LAPTOP'), /Lost = 4/);
t('violation as it happens', out('en\nconf t\nint fa0/2\nswitchport mode access\nswitchport port-security mac-address 0050.7966.aaaa\nswitchport port-security', PS),
  /%PM-4-ERR_DISABLE: psecure-violation error detected on Fa0\/2, putting Fa0\/2 in err-disable state\n%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 0050\.7966\.[0-9a-f]{4} on port FastEthernet0\/2\.\n%LINEPROTO-5-UPDOWN: Line protocol on Interface FastEthernet0\/2, changed state to down\n%LINK-3-UPDOWN: Interface FastEthernet0\/2, changed state to down$/);
t('back with the stranger still there: shut again', out('en\nconf t\nint fa0/2\nshutdown\nno shutdown', LAP), /changed state to up\n%PM-4-ERR_DISABLE: psecure-violation/);
t('back once the stranger has gone', out('en\nconf t\nint fa0/2\nshutdown\nno shutdown\ndo sh port-security interface fa0/2 | include Status', LAP + '\n@unplug LAPTOP fa0\n@cable PC2 fa0 S1 fa0/2'), /changed state to up\nS1\(config-if\)#do sh port-security interface fa0\/2 \| include Status\nPort Status {16}: Secure-up$/);
t('no shutdown alone leaves it err-disabled', out('en\nconf t\nint fa0/2\nno shutdown\ndo sh interfaces fa0/2 | include line', LAP + '\n@unplug LAPTOP fa0\n@cable PC2 fa0 S1 fa0/2'), /\(err-disabled\)$/);
t('restrict drops and counts, and the port stays up', out('en\nsh port-security interface fa0/2', LAP.replace('mac-address sticky', 'mac-address sticky\nswitchport port-security violation restrict')), /Port Status {16}: Secure-up\nViolation Mode {13}: Restrict[\s\S]*Security Violation Count {3}: [1-9]/);
t('restrict: the laptop still gets nowhere', out('ping 192.168.1.1', LAP.replace('mac-address sticky', 'mac-address sticky\nswitchport port-security violation restrict') + '\n@console LAPTOP'), /Lost = 4/);
t('maximum 2 takes the laptop', out('en\nsh port-security interface fa0/2 | include Status|Total', PS + SEC + '\ninterface fa0/2\nswitchport port-security maximum 2\n@unplug PC2 fa0\n@pc LAPTOP 192.168.1.50/24 192.168.1.1\n@cable LAPTOP fa0 S1 fa0/2'), /Secure-up\nTotal MAC Addresses {8}: 2$/);
t('sticky afterwards keeps what was learnt', out('en\nsh run | include sticky 0050', PS + '\ninterface fa0/1\nswitchport mode access\nswitchport port-security\nswitchport port-security mac-address sticky'), /sticky 0050\.7966/);
t('a reload clears err-disabled', out('en\nreload\nno\nno\nen\nsh interfaces fa0/2 | include line', LAP), /line protocol is (up|down) \((connected|notconnect)\)$/);

// unused ports and DTP (Level 1 and 2 commands, in Level 3's lessons)
t('spare ports in an unused VLAN, shut', out('en\nsh vlan brief | include UNUSED', PS + '\nvlan 999\nname UNUSED\ninterface range fa0/5 - 8\nswitchport mode access\nswitchport access vlan 999\nshutdown'), /^999  UNUSED {27}active    Fa0\/5, Fa0\/6, Fa0\/7, Fa0\/8$/m);

// DHCP snooping
const LAN = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1';
const HOME = LAN + '\n@router HOME\n@cable HOME g0/0 S1 fa0/5\n@on HOME\nhostname HOME\ninterface g0/0\nip address 192.168.1.254 255.255.255.0\nno shutdown\nip dhcp excluded-address 192.168.1.254\nip dhcp pool HOME\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.254\n@dhcp PC1 PC2\n@on S1\nhostname S1';
const SNOOP = '\nip dhcp snooping\nip dhcp snooping vlan 1\nno ip dhcp snooping information option\ninterface g0/1\nip dhcp snooping trust';
t('a rogue server answers first', out('ipconfig /renew', HOME + '\n@console PC1'), /Default Gateway[. ]+: 192\.168\.1\.254/);
t('snooping without trust: nobody', out('ipconfig /renew', HOME + '\nip dhcp snooping\nip dhcp snooping vlan 1\nno ip dhcp snooping information option\n@console PC1'), /unable to contact your DHCP server/);
t('snooping with option 82: R1 drops it', out('ipconfig /renew', HOME + '\nip dhcp snooping\nip dhcp snooping vlan 1\ninterface g0/1\nip dhcp snooping trust\n@console PC1'), /unable to contact your DHCP server/);
t('or R1 trusts it', out('ipconfig /renew', HOME + '\nip dhcp snooping\nip dhcp snooping vlan 1\ninterface g0/1\nip dhcp snooping trust\n@on R1\nip dhcp relay information trust-all\n@console PC1'), /Default Gateway[. ]+: 192\.168\.1\.1$/m);
t('snooping working: R1 answers', out('ipconfig /renew', HOME + SNOOP + '\n@console PC1'), /IPv4 Address[. ]+: 192\.168\.1\.10\n[\s\S]*Default Gateway[. ]+: 192\.168\.1\.1$/m);
t('on for the switch but not the VLAN: nothing changes', out('ipconfig /renew', HOME + '\nip dhcp snooping\n@console PC1'), /Default Gateway[. ]+: 192\.168\.1\.254/);
t('the binding table', out('en\nsh ip dhcp snooping binding', HOME + SNOOP),
  /^MacAddress {10}IpAddress {8}Lease\(sec\)  Type {11}VLAN  Interface\n-{18}  -{15}  -{10}  -{13}  -{4}  -{20}\n00:50:79:66:[0-9A-F]{2}:[0-9A-F]{2} {3}192\.168\.1\.10 {5}86400 {7}dhcp-snooping {3}1 {5}FastEthernet0\/1\n[\s\S]*Total number of bindings: 2$/m);
t('snooping in the running configuration', out('en\nsh run | section snooping', HOME + SNOOP), /^ip dhcp snooping vlan 1\nno ip dhcp snooping information option\nip dhcp snooping$/m);
t('trust in the running configuration', out('en\nsh run | section GigabitEthernet0/1$', HOME + SNOOP), / ip dhcp snooping trust$/);
t('not on a router', out('en\nconf t\nip dhcp snooping', LAN), /Loop’s practice devices don’t have that command/);

// spanning tree
const LOOP = '@cable S1 g0/2 S2 g0/2\n@cable S1 fa0/8 S2 fa0/8\n@ip PC5 192.168.1.20/24 192.168.1.1\n@on S1\nhostname S1\n@on S2\nhostname S2';
t('across the loop, one path', out('ping 192.168.1.20', LOOP + '\n@console PC1'), /Received = 4/);
t('the root', out('en\nsh spanning-tree', LOOP + '\n@console S1'),
  /^VLAN0001\n  Spanning tree enabled protocol ieee\n  Root ID    Priority    32769\n {13}Address     000a\.f3b1\.0cb2\n {13}This bridge is the root\n {13}Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec\n\n  Bridge ID  Priority    32769  \(priority 32768 sys-id-ext 1\)\n {13}Address     000a\.f3b1\.0cb2\n {13}Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec\n {13}Aging Time  300 sec\n\nInterface {11}Role Sts Cost {6}Prio\.Nbr Type\n-{19} -{4} -{3} -{9} -{8} -{32}\nFa0\/1 {15}Desg FWD 19 {8}128\.1 {4}P2p\n/m);
t('the other bridge: root port, and an alternate', out('en\nsh spanning-tree', LOOP + '\n@console S2'), /             Cost        4\n             Port        10 \(GigabitEthernet0\/2\)[\s\S]*Fa0\/8 {15}Altn BLK 19 {8}128\.8 {4}P2p\nGi0\/2 {15}Root FWD 4 {9}128\.10 {3}P2p$/);
t('a blocked port is out of the trunk\'s last block', out('en\nsh interfaces trunk', LOOP + '\ninterface range g0/2, fa0/8\nswitchport mode trunk\n@on S1\ninterface range g0/2, fa0/8\nswitchport mode trunk\n@console S2'), /not pruned\nFa0\/8 {7}none\nGi0\/2 {7}1$/);
t('root primary', out('en\nconf t\nspanning-tree vlan 1 root primary\nend\nsh spanning-tree | include Priority|Fa0/8', LOOP + '\n@console S2'), /Root ID    Priority    24577[\s\S]*Bridge ID  Priority    24577  \(priority 24576 sys-id-ext 1\)\nFa0\/8 {15}Desg FWD/);
t('and S1 blocks instead', out('en\nsh spanning-tree | include Fa0/8', LOOP + '\nspanning-tree vlan 1 root primary\n@console S1'), /Fa0\/8 {15}Altn BLK/);
t('root primary below a low root', out('en\nsh run | include priority', LOOP + '\n@on S1\nspanning-tree vlan 1 priority 8192\n@on S2\nspanning-tree vlan 1 root primary\n@console S2'), /^spanning-tree vlan 1 priority 4096$/m);
t('root secondary', out('en\nsh run | include priority', LOOP + '\nspanning-tree vlan 1 root secondary\n@console S2'), /^spanning-tree vlan 1 priority 28672$/m);
t('a priority that is not a multiple of 4096', out('en\nconf t\nspanning-tree vlan 1 priority 5000', LOOP + '\n@console S2'), /% Bridge Priority must be in increments of 4096\.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440$/);
t('priorities grouped in the running configuration', out('en\nsh run | include priority', LOOP + '\nvlan 10\nvlan 20\nspanning-tree vlan 1 priority 4096\nspanning-tree vlan 10 priority 4096\nspanning-tree vlan 20 priority 8192\n@console S2'), /^spanning-tree vlan 1,10 priority 4096\nspanning-tree vlan 20 priority 8192$/m);
t('a VLAN of its own', out('en\nsh spanning-tree vlan 1 | include VLAN', LOOP + '\n@console S1'), /^VLAN0001$/m);
t('a VLAN with no ports', out('en\nsh spanning-tree vlan 30', LOOP + '\nvlan 30\n@console S2'), /Spanning tree instance\(s\) for vlan 30 does not exist\.$/);
t('no spanning tree: a storm, as it starts', out('en\nconf t\nno spanning-tree vlan 1', LOOP + '\nno spanning-tree vlan 1\n@console S1'), /\n%SW_MATM-4-MACFLAP_NOTIF: Host 0050\.7966\.[0-9a-f]{4} in vlan 1 is flapping between port Fa0\/8 and port Gi0\/2$/);
t('a storm stops traffic', out('ping 192.168.1.20', LOOP + '\nno spanning-tree vlan 1\n@on S1\nno spanning-tree vlan 1\n@console PC1'), /Lost = 4/);
t('off on one switch: the other still blocks', out('ping 192.168.1.20', LOOP + '\nno spanning-tree vlan 1\n@console PC1'), /Received = 4/);
t('off on one switch: it blocks a port of its own', out('en\nsh spanning-tree | include Gi0/2|Fa0/8', LOOP + '\nno spanning-tree vlan 1\n@console S1'), /Fa0\/8 {15}Desg FWD 19 {8}128\.8 {4}P2p\nGi0\/2 {15}Back BLK 4 {9}128\.10 {3}P2p/);
t('no instance at all', out('en\nsh spanning-tree', LOOP + '\nno spanning-tree vlan 1\n@console S2'), /No spanning tree instance exists\.$/);
t('Rapid PVST+', out('en\nconf t\nspanning-tree mode rapid-pvst\ndo sh spanning-tree | include protocol\ndo sh run | include mode', LOOP + '\n@console S2'), /protocol rstp\n[\s\S]*^spanning-tree mode rapid-pvst$/m);
t('PortFast warns', out('en\nconf t\nint fa0/1\nspanning-tree portfast', LOOP + '\n@console S1'), /%Warning: portfast should only be enabled on ports connected to a single\n host\. Connecting hubs, concentrators, switches, bridges, etc\.\.\. to this\n interface  when portfast is enabled, can cause temporary bridging loops\.\n Use with CAUTION\n\n%Portfast has been configured on FastEthernet0\/1 but will only\n have effect when the interface is in a non-trunking mode\.$/);
t('PortFast on an access port: one warning', out('en\nconf t\nint fa0/1\nswitchport mode access\nspanning-tree portfast', LOOP + '\n@console S1'), /Use with CAUTION$/);
t('PortFast is an edge port', out('en\nsh spanning-tree | include Fa0/1', LOOP + '\n@on S1\ninterface fa0/1\nswitchport mode access\nspanning-tree portfast\n@console S1'), /Fa0\/1 {15}Desg FWD 19 {8}128\.1 {4}P2p Edge$/);
t('PortFast and BPDU guard in the running configuration', out('en\nsh run | section FastEthernet0/1$', LOOP + '\n@on S1\ninterface fa0/1\nswitchport mode access\nspanning-tree portfast\nspanning-tree bpduguard enable\n@console S1'), / switchport mode access\n spanning-tree portfast\n spanning-tree bpduguard enable$/);
t('BPDU guard on a link to a switch', out('en\nconf t\nint fa0/8\nspanning-tree bpduguard enable', LOOP + '\n@console S1'),
  /%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port Fa0\/8 with BPDU Guard enabled\. Disabling port\.\n%PM-4-ERR_DISABLE: bpduguard error detected on Fa0\/8, putting Fa0\/8 in err-disable state\n%LINEPROTO-5-UPDOWN: Line protocol on Interface FastEthernet0\/8, changed state to down\n%LINK-3-UPDOWN: Interface FastEthernet0\/8, changed state to down$/);
t('BPDU guard on a PC\'s port: nothing', out('en\nconf t\nint fa0/1\nspanning-tree bpduguard enable', LOOP + '\n@console S1'), /bpduguard enable$/);
t('the far end goes down too', out('en\nsh ip int br | include FastEthernet0/8', LOOP + '\n@on S1\ninterface fa0/8\nspanning-tree bpduguard enable\n@console S2'), /down +down$/);
t('BPDU guard by default on PortFast ports', out('en\nsh interfaces fa0/8 | include line', LOOP + '\n@on S1\nspanning-tree portfast default\nspanning-tree portfast bpduguard default\ninterface fa0/8\nswitchport mode access\n@console S1'), /\(err-disabled\)$/);

// EtherChannel
const EC = '@cable S1 fa0/7 S2 fa0/7\n@cable S1 fa0/8 S2 fa0/8\n@ip PC5 192.168.1.20/24 192.168.1.1\n@on S1\nhostname S1\n@on S2\nhostname S2';
const EA = '\ninterface range fa0/7 - 8\nchannel-group 1 mode active';
t('two cables: one blocked', out('en\nsh spanning-tree | include Fa0/8', EC + '\n@console S2'), /Fa0\/8 {15}Altn BLK/);
t('channel-group makes the Port-channel', out('en\nconf t\nint range fa0/7 - 8\nchannel-group 1 mode active', EC + '\n@console S2'), /channel-group 1 mode active\nCreating a port-channel interface Port-channel 1$/);
t('and it comes up when the far end agrees', out('en\nconf t\nint range fa0/7 - 8\nchannel-group 1 mode active', EC + '\n@on S1' + EA + '\n@console S2'), /Creating a port-channel interface Port-channel 1\n%LINK-3-UPDOWN: Interface Port-channel1, changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface Port-channel1, changed state to up$/);
t('etherchannel summary', out('en\nsh etherchannel summary', EC + EA + '\n@on S1' + EA + '\n@console S2'),
  /^Flags:  D - down        P - bundled in port-channel\n[\s\S]*Number of channel-groups in use: 1\nNumber of aggregators: {11}1\n\nGroup  Port-channel  Protocol    Ports\n------\+-------------\+-----------\+-{47}\n1      Po1\(SU\)         LACP      Fa0\/7\(P\)    Fa0\/8\(P\)$/m);
t('active and passive agree', out('en\nsh etherchannel summary | include Po1', EC + '\ninterface range fa0/7 - 8\nchannel-group 1 mode passive\n@on S1' + EA + '\n@console S2'), /Po1\(SU\) {9}LACP {6}Fa0\/7\(P\)    Fa0\/8\(P\)$/);
t('two passives don\'t', out('en\nsh etherchannel summary | include Po1', EC + '\ninterface range fa0/7 - 8\nchannel-group 1 mode passive\n@on S1\ninterface range fa0/7 - 8\nchannel-group 1 mode passive\n@console S2'), /Po1\(SD\) {9}LACP {6}Fa0\/7\(I\)    Fa0\/8\(I\)$/);
t('PAgP desirable and auto agree', out('en\nsh etherchannel summary | include Po1', EC + '\ninterface range fa0/7 - 8\nchannel-group 1 mode auto\n@on S1\ninterface range fa0/7 - 8\nchannel-group 1 mode desirable\n@console S2'), /Po1\(SU\) {9}PAgP/);
t('LACP and PAgP don\'t', out('en\nsh etherchannel summary | include Po1', EC + EA + '\n@on S1\ninterface range fa0/7 - 8\nchannel-group 1 mode desirable\n@console S2'), /\(I\)/);
t('spanning tree sees one port', out('en\nsh spanning-tree | begin Interface', EC + EA + '\n@on S1' + EA + '\n@console S2'), /Fa0\/1 {15}Desg FWD 19 {8}128\.1 {4}P2p\nPo1 {17}Root FWD 12 {8}128\.65 {3}P2p$/);
t('traffic crosses the channel', out('ping 192.168.1.10', EC + EA + '\n@on S1' + EA + '\n@console PC5'), /Received = 4/);
t('the MAC table says Po1', out('en\nsh mac address-table | include Po1', EC + EA + '\n@on S1' + EA + '\n@console S2'), /DYNAMIC {5}Po1$/m);
t('Port-channel first in the running configuration', out('en\nsh run | include ^interface', EC + EA + '\n@console S2'), /^interface Port-channel1\ninterface FastEthernet0\/1$/m);
t('members in the running configuration', out('en\nsh run | section FastEthernet0/7$', EC + EA + '\n@console S2'), /interface FastEthernet0\/7\n channel-group 1 mode active$/);
t('a trunk on the Port-channel reaches its members', out('en\nconf t\ninterface port-channel 1\nswitchport mode trunk\ndo sh run | section FastEthernet0/8$\nend\nsh interfaces trunk | include Po1', EC + EA + '\n@on S1' + EA + '\ninterface port-channel 1\nswitchport mode trunk\n@console S2'), /interface FastEthernet0\/8\n switchport mode trunk\n channel-group 1 mode active[\s\S]*\nPo1 {9}on/);
t('a member changed on its own is suspended', out('en\nsh etherchannel summary | include Po1', EC + EA + '\ninterface fa0/8\nswitchport access vlan 5\n@on S1' + EA + '\n@console S2'), /Fa0\/8\(s\)/);
t('CDP still lists each cable', out('en\nsh cdp neighbors | include S1', EC + EA + '\n@on S1' + EA + '\n@console S2'), /^S1 {15}Fas 0\/7 [^\n]*\nS1 {15}Fas 0\/8 /m);
t('vlan brief lists Po1, not its members', out('en\nsh vlan brief', EC + EA + '\n@on S1' + EA + '\n@console S2'), /Fa0\/1, Fa0\/2, Fa0\/3, Fa0\/4\n {48}Fa0\/5, Fa0\/6, Gi0\/1, Gi0\/2, Po1\n/);
t('interface po1 when there is none', run('en\nconf t\ninterface po1', EC + '\n@console S2', true).screen, /\nS2\(config-if\)#$/);

// help and the prompts
t('help in a named list', out('en\nconf t\nip access-list extended GUESTS\n?', ACL), /Ext Access List configuration commands:\n  default/);
t('a standard list\'s help', out('en\nconf t\nip access-list standard STAFF\npermit ?', ACL), /A\.B\.C\.D[\s\S]*any/);
t('show etherchannel ?', out('en\nshow etherchannel ?', EC), /summary/);

// the judge
const step = (setup, sol) => ({ setup, sol });
const jA = step(ACL, 'enable\nconfigure terminal\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\ninterface g0/1\nip access-group 10 out\nend');
t('judge: passes', RS.check(jA, jA.sol).ok, true);
t('judge: short forms pass', RS.check(jA, 'en\nconf t\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\nint g0/1\nip access-group 10 out').ok, true);
t('judge: the lines in the wrong order', RS.check(jA, 'en\nconf t\naccess-list 10 permit any\naccess-list 10 deny 192.168.20.0 0.0.0.255\nint g0/1\nip access-group 10 out').msg, /^In access list 10, line 1 should be `deny 192\.168\.20\.0, wildcard bits 0\.0\.0\.255`, and it’s `permit any`\. The order matters/);
t('judge: no permit any', RS.check(jA, 'en\nconf t\naccess-list 10 deny 192.168.20.0 0.0.0.255\nint g0/1\nip access-group 10 out').msg, /^Access list 10 is missing a line after its first 1: `permit any`\./);
t('judge: the wrong direction', RS.check(jA, 'en\nconf t\naccess-list 10 deny 192.168.20.0 0.0.0.255\naccess-list 10 permit any\nint g0/1\nip access-group 10 in').msg, /GigabitEthernet0\/1 should check access list 10 on the way out/);
t('judge: no list at all', RS.check(jA, 'en').msg, /^There should be a standard access list 10\. Its lines start `access-list 10`\./);
const jN = step(ACL, 'enable\nconfigure terminal\nip access-list extended GUESTS\ndeny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\npermit ip any any\nexit\ninterface g0/0.20\nip access-group GUESTS in\nend');
t('judge: a named list made as a numbered one', RS.check(jN, 'en\nconf t\naccess-list 110 deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255\naccess-list 110 permit ip any any\nint g0/0.20\nip access-group 110 in').msg, /^There should be an extended access list GUESTS\. Make it with `ip access-list extended GUESTS`\./);
const jP = step(ISP, 'enable\nconfigure terminal' + PAT + '\nend');
t('judge: PAT passes', RS.check(jP, jP.sol).ok, true);
t('judge: overload left out', RS.check(jP, jP.sol.replace(' overload', '')).msg, /^NAT needs `ip nat inside source list 1 interface GigabitEthernet0\/2 overload`\./);
t('judge: a side left out', RS.check(jP, jP.sol.replace('\ninterface g0/0.20\nip nat inside', '')).msg, /^GigabitEthernet0\/0\.20 should be an inside interface for NAT/);
const jS = step(PS, 'enable\nconfigure terminal' + SEC + '\nend');
t('judge: port security passes', RS.check(jS, jS.sol).ok, true);
t('judge: no sticky', RS.check(jS, jS.sol.replace('\nswitchport port-security mac-address sticky', '')).msg, /^FastEthernet0\/1 should remember the cards it learns/);
t('judge: err-disabled left behind', RS.check(step(LAP + '\n@unplug LAPTOP fa0\n@cable PC2 fa0 S1 fa0/2', 'enable\nconfigure terminal\ninterface fa0/2\nshutdown\nno shutdown\nend'), 'enable').msg, /Port FastEthernet0\/2 is still err-disabled, by port security\./);
const jD = step(HOME, 'enable\nconfigure terminal' + SNOOP + '\nend');
t('judge: snooping with option 82 still on', RS.check(jD, jD.sol.replace('\nno ip dhcp snooping information option', '')).msg, /no ip dhcp snooping information option/);
t('judge: snooping not trusted', RS.check(jD, jD.sol.replace('\ninterface g0/1\nip dhcp snooping trust', '')).msg, /should trust GigabitEthernet0\/1/);
const jT = step(LOOP + '\n@console S2', 'enable\nconfigure terminal\nspanning-tree vlan 1 priority 4096\nend');
t('judge: root primary is not 4096', RS.check(jT, 'en\nconf t\nspanning-tree vlan 1 root primary').msg, /priority should be 4096, and it’s 24576/);
const jE = step(EC + '\n@on S1' + EA + '\n@console S2', 'enable\nconfigure terminal' + EA + '\nend');
t('judge: no channel yet', RS.check(jE, 'en').msg, /^There should be a channel group 1: put FastEthernet0\/7 and its partner in it with `channel-group 1 mode active`\./);
t('judge: passive is not active', RS.check(jE, 'en\nconf t\nint range fa0/7 - 8\nchannel-group 1 mode passive').msg, /in channel group 1 in mode active/);

// the help sheet
t('help sheet: access lists', RS.help(jN.sol, ACL).join('|'), /ip access-list extended:[\s\S]*ip access-group:/);
t('help sheet: NAT', RS.help(jP.sol, ISP).join('|'), /ip nat inside:[\s\S]*overload/);
t('help sheet: EtherChannel', RS.help(jE.sol, jE.setup).join('|'), /channel-group:/);

console.log(n + ' tests, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
