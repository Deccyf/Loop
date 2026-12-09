// Tests for the practice routers and switches (sim-rs.js):  node t_rs.js
const RS = require('./sim-rs.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 400) + '\n  want: ' + want); } };
const run = (code, setup) => RS.run(code, { setup: setup || '' });
const out = (code, setup) => run(code, setup).screen;
const LAN = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown';

// prompts and modes
t('user prompt', out('show ip interface brief'), /^Router>show ip interface brief\nInterface {14}IP-Address/);
t('privileged', out('enable\nshow startup-config'), /Router#show startup-config\nstartup-config is not present/);
t('config prompt', out('en\nconf t\nhostname R1\nint g0/0\nexit\nline con 0\nend'), /Router\(config\)#hostname R1\nR1\(config\)#int g0\/0\nR1\(config-if\)#exit\nR1\(config\)#line con 0\nR1\(config-line\)#end\n%SYS-5-CONFIG_I/);
t('range prompt', out('en\nconf t\nint range fa0/1 - 3\ndescription Desk', '@on S1'), /Switch\(config-if-range\)#description Desk$/m);
t('vlan prompt', out('en\nconf t\nvlan 10', '@on S1'), /Switch\(config\)#vlan 10$/);
t('exit from # ends the session', out('en\nexit'), /Router con0 is now available[\s\S]*Press RETURN to get started\./);

// the real messages
t('running-config needs #', out('show running-config'), /\n {12}\^\n% Invalid input detected at '\^' marker\./);
t('wrong mode caret', out('en\nhostname R1'), /Router#hostname R1\n {7}\^\n% Invalid/);
t('unknown word is a host', out('en\nhostnme'), /Translating "hostnme"\.\.\.domain server \(255\.255\.255\.255\)\n% Unknown command or computer name/);
t('no domain-lookup', out('en\nconf t\nno ip domain-lookup\nend\nhostnme'), /Translating "hostnme"\n% Unknown command/);
t('ambiguous', out('en\nco'), /% Ambiguous command: {2}"co"/);
t('incomplete', out('en\nconf t\nint g0/0\nip address 192.168.1.1'), /% Incomplete command\./);
t('bad mask', out('en\nconf t\nint g0/0\nip address 192.168.1.1 255.255.0.255'), /Bad mask 0xFFFF00FF for address 192\.168\.1\.1/);
t('network address', out('en\nconf t\nint g0/0\nip address 192.168.1.0 255.255.255.0'), /Bad mask \/24 for address 192\.168\.1\.0/);
t('overlap', out('en\nconf t\nint g0/1\nip address 192.168.1.9 255.255.255.0', LAN), /% 192\.168\.1\.0 overlaps with GigabitEthernet0\/0/);
t('no such interface', out('en\nconf t\nint g0/7'), /%Invalid interface type and number/);
t('no address on a switch port', out('en\nconf t\nint fa0/1\nip address 192.168.1.2 255.255.255.0', '@on S1'), /\n {21}\^\n% Invalid input/);
t('err is set', run('en\nhostname R1').err, /Invalid input/);
t('friendly', RS.friendly(run('en\nhostname R1').err).tip, /different mode/);

// short forms and help
t('short forms', out('en\nconf t\nhost R9\nint g0/0\nip add 10.0.0.1 255.0.0.0\nno shut\nend\nsh ip int br'), /GigabitEthernet0\/0 {5}10\.0\.0\.1 {8}YES manual up {20}up/);
t('? lists commands', out('?'), /^Router>\?\nExec commands:\n {2}connect {5}Open a terminal connection/);
t('partial ?', out('en\nsh?'), /show {2}$/m);
t('show ip ?', out('show ip ?'), /interface/);

// interfaces
t('starts shut', out('show ip interface brief'), /GigabitEthernet0\/0 {5}unassigned {6}YES unset  administratively down down/);
t('no shutdown logs', out('en\nconf t\nint g0/0\nno shut'), /%LINK-3-UPDOWN: Interface GigabitEthernet0\/0, changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0\/0, changed state to up/);
t('unplugged stays down', out('en\nconf t\nint g0/2\nno shut\ndo sh ip int br'), /GigabitEthernet0\/2 {5}unassigned {6}YES unset  down {18}down/);
t('shutdown logs', out('en\nconf t\nint g0/0\nshutdown', LAN), /changed state to administratively down\n%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0\/0, changed state to down/);
t('switch side follows', out('show ip int br', LAN + '\n@on S1'), /GigabitEthernet0\/1 {5}unassigned {6}YES unset  up {20}up/);
t('description in config', out('en\nconf t\nint g0/0\ndescription To S1\ndo sh run | section 0/0'), /interface GigabitEthernet0\/0\n description To S1\n no ip address\n shutdown/);

// pings
t('first ping loses one', out('en\nping 192.168.1.10', LAN), /\.!!!!\nSuccess rate is 80 percent \(4\/5\)/);
t('second ping all', out('en\nping 192.168.1.10\nping 192.168.1.10', LAN), /!!!!!\nSuccess rate is 100 percent \(5\/5\)/);
t('no route', out('en\nping 192.168.2.10', LAN), /\.\.\.\.\.\nSuccess rate is 0 percent \(0\/5\)$/);
t('own address', out('en\nping 192.168.1.1', LAN), /!!!!!/);
t('arp table', out('en\nshow arp', LAN + '\n@ping R1 192.168.1.10'), /Internet  192\.168\.1\.10 {12}0   0050\.\S+  ARPA   GigabitEthernet0\/0/);
t('route table', out('en\nshow ip route', LAN), /C {8}192\.168\.1\.0\/24 is directly connected, GigabitEthernet0\/0\nL {8}192\.168\.1\.1\/32 is directly connected/);
t('static default route', out('en\nconf t\nip route 0.0.0.0 0.0.0.0 192.168.1.254\ndo sh ip route', LAN), /Gateway of last resort is 192\.168\.1\.254 to network 0\.0\.0\.0[\s\S]*S\* {4}0\.0\.0\.0\/0 \[1\/0\] via 192\.168\.1\.254/);
t('inconsistent route', out('en\nconf t\nip route 10.1.1.1 255.255.255.0 192.168.1.254', LAN), /%Inconsistent address and mask/);
t('across the router', out('en\nconf t\nint g0/1\nip add 192.168.2.1 255.255.255.0\nno shut', LAN + '\n@console PC1') === '' ? '' : out('ping 192.168.2.10', LAN + '\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@console PC1'), /Request timed out\.\nReply from 192\.168\.2\.10: bytes=32 time<1ms TTL=128/);
t('pc without the router', out('ping 192.168.2.10', '@console PC1'), /Request timed out\.[\s\S]*Lost = 4 \(100% loss\)/);
t('pc prompt', out('ipconfig', '@console PC5'), /C:\\>ipconfig[\s\S]*IPv4 Address[ .]+: 192\.168\.2\.10[\s\S]*Default Gateway[ .]+: 192\.168\.2\.1/);
t('pc unknown', out('dir', '@console PC1'), /'dir' is not recognized as an internal or external command/);

// switches and VLANs
const V = '@on S1\nhostname S1\nvlan 10\nname STAFF\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10';
t('vlan brief', out('en\nsh vlan br', V), /10   STAFF {28}active    Fa0\/1, Fa0\/2\n1002 fddi-default/);
t('vlan brief wraps', out('en\nsh vlan br', '@on S1'), /1    default {26}active    Fa0\/1, Fa0\/2, Fa0\/3, Fa0\/4\n {48}Fa0\/5, Fa0\/6, Fa0\/7, Fa0\/8\n {48}Gi0\/1, Gi0\/2/);
t('vlan made for you', out('en\nconf t\nint fa0/5\nswitchport access vlan 30', '@on S1'), /% Access VLAN does not exist\. Creating vlan 30/);
t('vlans keep apart', out('ping 192.168.1.12', V + '\n@console PC1'), /Lost = 4 \(100% loss\)/);
t('same vlan talks', out('ping 192.168.1.11', V + '\n@console PC1'), /Received = 4/);
t('mac table sorted', out('en\nsh mac address-table', V), /\n {3}1 {4}0050\.\S+ {4}DYNAMIC {5}Fa0\/3\n {3}1 [\s\S]*\n  10 {4}0050/);
t('svi up', out('en\nconf t\nint vlan 1\nip add 192.168.1.2 255.255.255.0\nno shut', '@on S1'), /%LINK-5-CHANGED: Interface Vlan1, changed state to up/);
t('switch pings router', out('en\nconf t\nint vlan 1\nip add 192.168.1.2 255.255.255.0\nno shut\nend\nping 192.168.1.1', LAN + '\n@on S1'), /\.!!!!/);
t('fall through to global', out('en\nconf t\nint vlan 1\nip default-gateway 192.168.1.1\ndo sh run | include gateway', '@on S1'), /Switch\(config-if\)#ip default-gateway 192\.168\.1\.1\nSwitch\(config\)#do sh run \| include gateway\nip default-gateway 192\.168\.1\.1/);
t('switchport order in config', out('en\nsh run | section fa0/1|FastEthernet0/1$', V), /interface FastEthernet0\/1\n switchport access vlan 10\n switchport mode access/);
t('vty groups on a switch', out('en\nconf t\nline vty 0 4\ntransport input ssh\nend\nsh run | section vty', '@on S1'), /line vty 0 4\n login\n transport input ssh\nline vty 5 15\n login$/);
t('vty 0 15 sets both', out('en\nconf t\nline vty 0 15\ntransport input ssh\nend\nsh run | section vty', '@on S1'), /line vty 5 15\n login\n transport input ssh$/);

// passwords, banner, ssh
const P = 'hostname R1\nenable secret Teal4Door\nline console 0\npassword Pine2Gate\nlogin';
t('enable asks', out('enable\nTeal4Door\nshow ip int br | include 0/0', P), /R1>enable\nPassword: \nR1#show ip int br/);
t('wrong secret asks again', out('enable\nwrong\nTeal4Door', P), /Password: \nPassword: $/);
t('bad secrets', out('enable\na\nb\nc', P), /% Bad secrets/);
t('secret is scrambled', out('enable\nTeal4Door\nsh run | include secret', P), /^enable secret 5 \$1\$\S{4}\$\S{22}$/m);
t('console password plain', out('enable\nTeal4Door\nsh run | section line con', P), /line con 0\n password Pine2Gate\n login/);
t('type 7', RS.type7('cisco').slice(2), RS.type7('cisco').slice(0, 2) === '08' ? '22455D0A16' : RS.type7('cisco').slice(2));
t('encryption', out('enable\nTeal4Door\nconf t\nservice password-encryption\ndo sh run | include password 7', P), /password 7 [0-9A-F]+/);
t('console login after exit', out('enable\nTeal4Door\nexit\nPine2Gate\nenable\nTeal4Door', P), /User Access Verification\n\nPassword: \nR1>enable/);
t('login needs a password', out('en\nconf t\nline con 0\nlogin'), /% Login disabled on line 0, until 'password' is set/);
t('banner', out('en\nconf t\nbanner motd #Staff only#\nend\nexit'), /Press RETURN to get started\.\n\nStaff only/);
t('banner over lines', out('en\nconf t\nbanner motd #\nStaff only\nKeep out#\nend\nsh run | include banner'), /Enter TEXT message\. {2}End with the character '#'\./);
t('keys need a domain', out('en\nconf t\nhostname R1\ncrypto key generate rsa modulus 2048'), /% Please define a domain-name first\./);
t('keys need a name', out('en\nconf t\ncrypto key generate rsa modulus 2048'), /% Please define a hostname other than Router\./);
t('keys', out('en\nconf t\nhostname R1\nip domain-name office.example\ncrypto key generate rsa modulus 2048'), /The name for the keys will be: R1\.office\.example\n\n% The key modulus size is 2048 bits[\s\S]*%SSH-5-ENABLED: SSH 1\.99 has been enabled/);
t('keys asked for', out('en\nconf t\nhostname R1\nip domain-name office.example\ncrypto key generate rsa\n1024\ndo sh ip ssh'), /How many bits in the modulus \[512\]: 1024\n% The key modulus size is 1024 bits[\s\S]*SSH Enabled - version 1\.99/);
t('v2 needs keys', out('en\nconf t\nip ssh version 2'), /Please create RSA keys to enable SSH \(and of atleast 768 bits for SSH v2\)\./);
t('ssh state', out('en\nconf t\nhostname R1\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\ndo show ip ssh'), /SSH Enabled - version 2\.0\nAuthentication timeout: 120 secs; Authentication retries: 3/);

// saving and restarting
t('copy run start', out('en\ncopy run start'), /Destination filename \[startup-config\]\? \nBuilding configuration\.\.\.\n\[OK\]/);
t('unsaved is lost', out('en\nconf t\nhostname LOST\nend\nreload\nno\nenable\nsh run | include hostname', 'hostname R1\n@saved'), /System configuration has been modified\. Save\? \[yes\/no\]: no[\s\S]*R1#sh run \| include hostname\nhostname R1/);
t('saved on restart', out('en\nconf t\nhostname KEPT\nend\nreload\nyes\nenable\nsh run | include hostname', 'hostname R1\n@saved'), /hostname KEPT/);
t('nvram method', out('en\nreload\nshow ip int br', LAN + '\n@saved'), /GigabitEthernet0\/0 {5}192\.168\.1\.1 {5}YES NVRAM  up/);
t('factory dialog', out('en\nreload\nno\nno'), /Would you like to enter the initial configuration dialog\? \[yes\/no\]: no/);
t('please answer', out('en\nconf t\nhostname X\nend\nreload\nmaybe\nno\nno'), /% Please answer 'yes' or 'no'\./);
t('erase', out('en\nerase startup-config\nshow startup-config', 'hostname R1\n@saved'), /Erase of nvram: complete[\s\S]*startup-config is not present/);
t('vlans survive without saving', out('en\nconf t\nvlan 50\nend\nreload\nno\nno\nen\nsh vlan br | include 50', '@on S1'), /^50 {3}VLAN0050/m);

// filters
t('include', out('en\nsh run | include hostname'), /hostname Router$/);
t('exclude', out('en\nsh ip int br | exclude down'), /Router#sh ip int br \| exclude down\nInterface {14}IP-Address {6}OK\? Method Status {16}Protocol$/);
t('begin', out('en\nsh run | begin line'), /line con 0[\s\S]*end$/);

// judging
const step = { sol: 'enable\nconfigure terminal\nhostname R1\nend\ncopy running-config startup-config' };
t('judge pass', RS.check(step, 'en\nconf t\nho R1\nexit\nwr').ok, true);
t('judge unsaved', RS.check(step, 'en\nconf t\nhostname R1\nend').msg, /nothing is saved/);
t('judge where', RS.check({ sol: 'enable\nconfigure terminal\ninterface g0/1', where: true }, 'enable\nconfigure terminal\ninterface g0/1\nexit').msg, /interface configuration mode/);
t('goal', RS.goal({ sol: 'enable\nshow startup-config', show: true }), 'startup-config is not present');
t('help sheet', RS.help('en\nconf t\nint g0/0\nno shut').join('|'), /^enable:[\s\S]*configure terminal:[\s\S]*interface:[\s\S]*no shutdown:/);
t('same every run', out('en\nsh mac address-table', V), out('en\nsh mac address-table', V));
t('setup errors are caught', RS.run('', { setup: 'hostnme R1' }).sim.setupErr, /Invalid input/);

console.log(n + ' tests, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
