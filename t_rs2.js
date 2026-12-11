// Tests for what Level 2 of Routers and switches added to the practice network (sim-rs.js):  node t_rs2.js
// Trunks, subinterfaces, routes to a second router, DHCP and its relay, ssh -l from one device to another, CDP and LLDP, the new set-up directions.
const RS = require('./sim-rs.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 500) + '\n  want: ' + want); } };
const run = (code, setup, live) => RS.run(code, { setup: setup || '', live: !!live });
const out = (code, setup) => run(code, setup).screen;
const VL = 'vlan 10\nname STAFF\nvlan 20\nname GUESTS';
const TWO = '@cable S1 g0/2 S2 g0/2\n@ip PC5 192.168.1.20/24 192.168.1.1\n@pc PC6 192.168.1.21/24 192.168.1.1\n@cable PC6 fa0 S2 fa0/2\n' +
  '@on S1\nhostname S1\n' + VL + '\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\n' +
  '@on S2\nhostname S2\n' + VL + '\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 20';
const TR = '\ninterface g0/2\nswitchport mode trunk';

// set-up directions
t('a new router', out('show ip interface brief', '@router R2\n@on R2\nhostname R2'), /^R2>show ip interface brief\nInterface/);
t('a new PC, cabled', out('ipconfig', '@pc PC6 10.1.1.5/24 10.1.1.1\n@cable PC6 fa0 S1 fa0/5\n@console PC6'), /IPv4 Address[. ]+: 10\.1\.1\.5[\s\S]*Default Gateway[. ]+: 10\.1\.1\.1/);
t('a cable makes a link', out('show ip interface brief | include 0/2', '@cable S1 g0/2 S2 g0/2\n@on S1'), /GigabitEthernet0\/2 {5}unassigned {6}YES unset  up {20}up/);
t('a used port refuses a cable', (() => { try { run('', '@cable S1 fa0/1 S2 g0/2'); return 'no error'; } catch (e) { return e.message; } })(), /already has a cable/);
t('no such interface', (() => { try { run('', '@cable S1 g0/9 S2 g0/2'); return 'no error'; } catch (e) { return e.message; } })(), /no interface g0\/9 on S1/);
t('a PC readdressed', out('ipconfig', '@ip PC1 192.168.10.10/24 192.168.10.1\n@console PC1'), /IPv4 Address[. ]+: 192\.168\.10\.10/);

// trunks
t('no trunk, no VLAN 10 across', out('ping 192.168.1.20', TWO + '\n@console PC1'), /Lost = 4 \(100% loss\)/);
t('trunk mode on', out('en\nconf t\nint g0/2\nsw mode trunk\nend\nsh int trunk', TWO + '\n@console S1'), /^Port {8}Mode {13}Encapsulation  Status {8}Native vlan\nGi0\/2 {7}on {15}802\.1q {9}trunking {6}1\n\nPort {8}Vlans allowed on trunk\nGi0\/2 {7}1-4094\n\nPort {8}Vlans allowed and active in management domain\nGi0\/2 {7}1,10,20\n\nPort {8}Vlans in spanning tree forwarding state and not pruned\nGi0\/2 {7}1,10,20$/m);
t('the other end agrees (dynamic auto)', out('en\nsh int trunk', TWO + '\n@on S1' + TR + '\n@console S2'), /Gi0\/2 {7}auto {13}802\.1q/);
t('nonegotiate: no bargain', out('en\nsh int trunk', TWO + '\n@on S1' + TR + '\nswitchport nonegotiate\n@console S2'), /^S2>en\nS2#sh int trunk$/);
t('both ends: VLAN 10 crosses', out('ping 192.168.1.20', TWO + TR + '\n@on S1' + TR + '\n@console PC1'), /Received = 4/);
t('VLAN 20 stays apart', out('ping 192.168.1.21', TWO + TR + '\n@on S1' + TR + '\n@console PC1'), /Lost = 4/);
t('trunk not in show vlan brief', out('en\nsh vlan br', TWO + TR + '\n@on S1' + TR), /^1 {4}default {26}active    Fa0\/5, Fa0\/6, Fa0\/7, Fa0\/8\n {48}Gi0\/1\n10/m);
t('a trunk port facing a router stays a port', out('en\nsh int trunk', '@on R1\ninterface g0/0\nno shutdown\n@on S1'), /^S1>en|^Switch>en\nSwitch#sh int trunk$/);
t('native mismatch blocks and says so', out('en\nconf t\nint g0/2\nsw trunk native vlan 99', TWO + TR + '\n@on S1' + TR + '\n@console S1'),
  /%SPANTREE-2-BLOCK_PVID_LOCAL: Blocking GigabitEthernet0\/2 on VLAN0099\. Inconsistent local vlan\.\n%SPANTREE-2-BLOCK_PVID_PEER: Blocking GigabitEthernet0\/2 on VLAN0001\. Inconsistent peer vlan\.\n%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0\/2 \(99\), with S2 GigabitEthernet0\/2 \(1\)\.$/);
t('blocked VLANs leave the last block', out('en\nsh int trunk', TWO + TR + '\n@on S1' + TR + '\nswitchport trunk native vlan 99\n@console S1'), /not pruned\nGi0\/2 {7}10,20$/);
t('agreeing again unblocks', out('en\nconf t\nint g0/2\nsw trunk native vlan 99', TWO + TR + '\nswitchport trunk native vlan 99\n@on S1' + TR + '\n@console S1'), /Unblocking GigabitEthernet0\/2 on VLAN0001\. Port consistency restored\.\n%SPANTREE-2-UNBLOCK_CONSIST_PORT: Unblocking GigabitEthernet0\/2 on VLAN0099/);
t('no CDP, no CDP mismatch line', out('en\nconf t\nint g0/2\nsw trunk native vlan 99', TWO + '\nno cdp run' + TR + '\n@on S1' + TR + '\n@console S1'), /Inconsistent peer vlan\.$/);
t('mismatch: other VLANs still cross', out('ping 192.168.1.20', TWO + TR + '\nswitchport trunk native vlan 5\n@on S1' + TR + '\n@console PC1'), /Received = 4/);
const AL = TWO + TR + '\n@on S1' + TR + '\n@console S1';
t('allowed list', out('en\nconf t\nint g0/2\nsw trunk allowed vlan 10,20,99\ndo sh int trunk | include Gi0/2', AL), /Gi0\/2 {7}10,20,99\nGi0\/2 {7}10,20\nGi0\/2 {7}10,20$/);
t('a list replaces the list', out('en\nconf t\nint g0/2\nsw trunk allowed vlan 10,20\nsw trunk allowed vlan 30\ndo sh int trunk | include Gi0/2', AL), /Gi0\/2 {7}30\nGi0\/2 {7}none\nGi0\/2 {7}none$/);
t('add and remove', out('en\nconf t\nint g0/2\nsw trunk allowed vlan 10\nsw trunk allowed vlan add 20-22\nsw trunk allowed vlan remove 21\ndo sh run | section 0/2$', AL), /switchport trunk allowed vlan 10,20,22\n switchport mode trunk/);
t('except', out('en\nconf t\nint g0/2\nsw trunk allowed vlan except 1-9\ndo sh int trunk | include Gi0/2', AL), /Gi0\/2 {7}10-4094\nGi0\/2 {7}10,20/);
t('none, then all again', out('en\nconf t\nint g0/2\nsw trunk allowed vlan none\nsw trunk allowed vlan all\ndo sh run | section 0/2$', AL), /interface GigabitEthernet0\/2\n switchport mode trunk$/);
t('allowed list cuts a VLAN off', out('ping 192.168.1.20', TWO + TR + '\n@on S1' + TR + '\nswitchport trunk allowed vlan 20\n@console PC1'), /Lost = 4/);
t('trunk lines in order', out('en\nsh run | section 0/2$', TWO + TR + '\n@on S1' + TR + '\nswitchport trunk allowed vlan 10,20,99\nswitchport trunk native vlan 99\nswitchport nonegotiate\n@console S1'),
  /interface GigabitEthernet0\/2\n switchport trunk native vlan 99\n switchport trunk allowed vlan 10,20,99\n switchport mode trunk\n switchport nonegotiate$/);
t('bad VLAN list', out('en\nconf t\nint g0/2\nsw trunk allowed vlan 10,5000', AL), /Invalid input detected/);
t('MAC table learns over the trunk', out('en\nsh mac address-table', TWO + TR + '\n@on S1' + TR), /  10 {4}0050\.\S+ {4}DYNAMIC {5}Gi0\/2/);

// a router on a stick
const ADDR = '@ip PC1 192.168.10.10/24 192.168.10.1\n@ip PC3 192.168.20.10/24 192.168.20.1\n';
const S1 = '@on S1\nhostname S1\n' + VL + '\ninterface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/3\nswitchport mode access\nswitchport access vlan 20\ninterface g0/1\nswitchport mode trunk\n';
const SUBS = '\ninterface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0';
const STICK = ADDR + S1 + '@on R1\nhostname R1' + SUBS;
t('subinterface prompt', out('en\nconf t\nint g0/0.10', '@on R1\nhostname R1'), /R1\(config\)#int g0\/0\.10$/);
t('subinterface prompt, live', run('en\nconf t\nint g0/0.10', '', true).screen, /\nRouter\(config-subif\)#$/);
t('the address needs a VLAN first', out('en\nconf t\nint g0/0.10\nip address 192.168.10.1 255.255.255.0'), /\n% Configuring IP routing on a LAN subinterface is only allowed if that subinterface is already configured as part of an IEEE 802\.10, IEEE 802\.1Q, or ISL vLAN\.$/);
t('one VLAN, one subinterface', out('en\nconf t\nint g0/0.10\nencapsulation dot1Q 10\nint g0/0.20\nencapsulation dot1Q 10'), /Configuration of multiple subinterfaces of the same main interface with the same VID \(10\) is not permitted\.\nThis VID is already configured on GigabitEthernet0\/0\.10\.$/);
t('subinterfaces listed after their port', out('en\nsh ip int br', STICK), /GigabitEthernet0\/0 {5}unassigned {6}YES unset  up {20}up\nGigabitEthernet0\/0\.10  192\.168\.10\.1 {4}YES manual up {20}up\nGigabitEthernet0\/0\.20  192\.168\.20\.1 {4}YES manual up {20}up\nGigabitEthernet0\/1/);
t('made in any order, listed in order', out('en\nconf t\nint g0/0.20\nint g0/0.10\ndo sh ip int br | include 0/0', '@on R1\nhostname R1'), /GigabitEthernet0\/0 .*\nGigabitEthernet0\/0\.10 .*\nGigabitEthernet0\/0\.20 /);
t('subinterface in running-config', out('en\nsh run | section 0/0.20', STICK), /^interface GigabitEthernet0\/0\.20\n encapsulation dot1Q 20\n ip address 192\.168\.20\.1 255\.255\.255\.0$/m);
t('native subinterface', out('en\nconf t\nint g0/0.99\nencapsulation dot1Q 99 native\ndo sh run | section 0/0.99', '@on R1\nhostname R1'), /encapsulation dot1Q 99 native/);
t('show interfaces for a subinterface', out('en\nsh interfaces g0/0.10', STICK), /GigabitEthernet0\/0\.10 is up, line protocol is up[\s\S]*Encapsulation 802\.1Q Virtual LAN, Vlan ID  10\.$/);
t('routes on subinterfaces', out('en\nsh ip route | include C', STICK), /C {8}192\.168\.10\.0\/24 is directly connected, GigabitEthernet0\/0\.10\nC {8}192\.168\.20\.0\/24 is directly connected, GigabitEthernet0\/0\.20/);
t('across VLANs through the router', out('ping 192.168.20.10', STICK + '\n@console PC1'), /Request timed out\.\nReply from 192\.168\.20\.10: bytes=32 time<1ms TTL=128\n/);
t('the switch port must be a trunk', out('ping 192.168.20.10', ADDR + S1.replace('interface g0/1\nswitchport mode trunk\n', '') + '@on R1\nhostname R1' + SUBS + '\n@console PC1'), /Lost = 4/);
t('router MAC in both VLANs on the trunk', out('en\nsh mac address-table | include Gi0/1', STICK + '\n@ping PC1 192.168.20.10\n@console S1'), /^  10 {4}0001\.4204\.(\S+) {4}DYNAMIC {5}Gi0\/1\n  20 {4}0001\.4204\.\1 {4}DYNAMIC {5}Gi0\/1$/m);
t('no interface removes a subinterface', out('en\nconf t\nno interface g0/0.20\ndo sh ip int br | include 0/0.20', STICK), /include 0\/0\.20$/);
t('no subinterfaces on a switch', out('en\nconf t\nint fa0/1.10', '@on S1'), /%Invalid interface type and number/);

// static and default routes
const BR = '@router R2\n@cable R1 g0/2 R2 g0/0\n@pc PC6 192.168.3.10/24 192.168.3.1\n@cable PC6 fa0 R2 g0/1\n@on R2\nhostname R2\ninterface g0/0\nip address 10.0.0.2 255.255.255.252\nno shutdown\ninterface g0/1\nip address 192.168.3.1 255.255.255.0\nno shutdown\n' +
  '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown\n';
t('no route, no ping', out('en\nping 192.168.3.10', BR), /\.\.\.\.\.\nSuccess rate is 0 percent/);
t('a static route, two ARPs on the way', out('en\nconf t\nip route 192.168.3.0 255.255.255.0 10.0.0.2\nend\nping 192.168.3.10', BR), /\.\.!!!\nSuccess rate is 60 percent \(3\/5\)/);
t('no way back from a PC', out('ping 192.168.3.10', BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@console PC1'), /Lost = 4/);
t('a default route is the way back', out('ping 192.168.3.10', BR + 'ip route 192.168.3.0 255.255.255.0 10.0.0.2\n@on R2\nip route 0.0.0.0 0.0.0.0 10.0.0.1\n@console PC1'), /Reply from 192\.168\.3\.10/);
t('the gateway of last resort', out('en\nsh ip route | begin Gateway', BR + '@on R2\nip route 0.0.0.0 0.0.0.0 10.0.0.1'), /^Gateway of last resort is 10\.0\.0\.1 to network 0\.0\.0\.0\n\nS\* {4}0\.0\.0\.0\/0 \[1\/0\] via 10\.0\.0\.1/m);
t('the judge names the router', RS.check({ sol: 'enable\nconfigure terminal\nip route 0.0.0.0 0.0.0.0 10.0.0.1', setup: BR + '@console R2' }, 'enable').msg, /^The router needs the route/);
t('and the other device', RS.check({ sol: 'enable\nconfigure terminal\nhostname R1', setup: BR + '@on R2\nip route 0.0.0.0 0.0.0.0 10.0.0.1\n@console R2' }, '').msg, /^The router should be called R1/);

// DHCP
const LAN = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown';
const POOL = '\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\ndns-server 1.1.1.1';
t('a PC with no server makes its own address', out('ipconfig', LAN + '\n@dhcp PC1\n@console PC1'), /Autoconfiguration IPv4 Address\. \. : 169\.254\.\d+\.\d+\n   Subnet Mask[. ]+: 255\.255\.0\.0\n   Default Gateway[. ]+: $/m);
t('renew with no server', out('ipconfig /renew', LAN + '\n@dhcp PC1\n@console PC1'), /An error occurred while renewing interface Ethernet : unable to contact your DHCP server\. Request has timed out\.$/);
t('renew is an error', run('ipconfig /renew', LAN + '\n@dhcp PC1\n@console PC1').err, /unable to contact your DHCP server/);
t('renew on a typed-in address', out('ipconfig /renew', '@console PC1'), /The operation failed as no adapter is in the state permissible for this operation\./);
t('pool prompt', out('en\nconf t\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0', LAN), /R1\(dhcp-config\)#network 192\.168\.1\.0 255\.255\.255\.0$/);
t('pool prompt, live', run('en\nconf t\nip dhcp pool OFFICE', LAN, true).screen, /\nR1\(dhcp-config\)#$/);
t('pool in running-config', out('en\nsh run | section dhcp', LAN + POOL + '\ndomain-name office.example\nlease 0 8'), /^ip dhcp excluded-address 192\.168\.1\.1 192\.168\.1\.9\nip dhcp pool OFFICE\n network 192\.168\.1\.0 255\.255\.255\.0\n default-router 192\.168\.1\.1\n dns-server 1\.1\.1\.1\n domain-name office\.example\n lease 0 8$/m);
t('network with a /length', out('en\nsh run | section pool', LAN + '\nip dhcp pool A\nnetwork 192.168.1.0 /24'), / network 192\.168\.1\.0 255\.255\.255\.0/);
t('a PC gets the first address not kept back', out('ipconfig', LAN + POOL + '\n@dhcp PC1\n@console PC1'), /IPv4 Address[. ]+: 192\.168\.1\.10\n   Subnet Mask[. ]+: 255\.255\.255\.0\n   Default Gateway[. ]+: 192\.168\.1\.1/);
t('bindings', out('en\nsh ip dhcp binding', LAN + POOL + '\n@dhcp PC1 PC2'),
  /^Bindings from all pools not associated with VRF:\nIP address {6}Client-ID\/ {14}Lease expiration {8}Type {7}State {6}Interface\n {16}Hardware address\/\n {16}User name\n192\.168\.1\.10 {4}0100\.5079\.66[0-9a-f]{2}\.[0-9a-f]{2} {7}Mar 02 1993 12:12 AM {4}Automatic  Active {5}GigabitEthernet0\/0\n192\.168\.1\.11 /m);
t('client ID is 01 and the MAC', (() => { const r = run('en\nsh ip dhcp binding', LAN + POOL + '\n@dhcp PC1'); const mac = r.sim.devs.PC1.macs.FastEthernet0.replace(/\./g, ''); return /192\.168\.1\.10 {4}(\S+)/.exec(r.screen)[1].replace(/\./g, '') === '01' + mac; })(), true);
t('a lease of 8 hours', out('en\nsh ip dhcp binding', LAN + POOL + '\nlease 0 8\n@dhcp PC1'), /Mar 01 1993 08:12 AM/);
t('an endless lease', out('en\nsh ip dhcp binding', LAN + POOL + '\nlease infinite\n@dhcp PC1'), /192\.168\.1\.10 {4}\S+ {7}Infinite/);
t('the default lease is not shown', out('en\nsh run | section pool', LAN + POOL + '\nlease 1'), /dns-server 1\.1\.1\.1$/);
t('nothing kept back: the router answers its ping', out('en\nsh ip dhcp binding', LAN + '\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\n@dhcp PC1'), /\n192\.168\.1\.2 /);
t('a typed-in PC answers its ping, and is skipped', out('en\nsh ip dhcp binding', LAN + '\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool OFFICE\nnetwork 192.168.1.0 255.255.255.0\n@dhcp PC2'), /\n192\.168\.1\.11 /);
t('the suffix from the pool', out('ipconfig', LAN + POOL + '\ndomain-name office.example\n@dhcp PC1\n@console PC1'), /Connection-specific DNS Suffix  \. : office\.example/);
t('release, then renew the same address', out('ipconfig /release\nipconfig\nipconfig /renew', LAN + POOL + '\n@dhcp PC1\n@console PC1'), /C:\\>ipconfig \/release[\s\S]*DNS Suffix  \. :\n   Default Gateway[. ]+: \n\nC:\\>ipconfig\n[\s\S]*C:\\>ipconfig \/renew[\s\S]*IPv4 Address[. ]+: 192\.168\.1\.10/);
t('leased: the binding is there', run('ipconfig', LAN + POOL + '\n@dhcp PC1\n@console PC1').sim.probe('@R1 show ip dhcp binding'), /\n192\.168\.1\.10 /);
t('released: the binding goes', run('ipconfig /release', LAN + POOL + '\n@dhcp PC1\n@console PC1').sim.probe('@R1 show ip dhcp binding'), /User name$/);
t('ip dhcp pool typed in an interface goes up a level', out('en\nconf t\nint g0/0\nip dhcp pool X', LAN), /R1\(config-if\)#ip dhcp pool X$/);
t('ip dhcp pool from an interface opens the pool', run('en\nconf t\nint g0/0\nip dhcp pool X', LAN, true).screen, /\nR1\(dhcp-config\)#$/);
t('ip dhcp excluded-address from a pool', run('en\nconf t\nip dhcp pool X\nip dhcp excluded-address 10.0.0.1 10.0.0.5', LAN, true).screen, /\nR1\(config\)#$/);
t('pool order does not matter', RS.check({ sol: 'en\nconf t\nip dhcp pool A\nip dhcp pool B\nend\ncopy run start', setup: LAN }, 'en\nconf t\nip dhcp pool B\nip dhcp pool A\nend\ncopy run start').ok, true);
const REL = '@router R2\n@cable R1 g0/2 R2 g0/0\n@dhcp PC1\n@on R2\nhostname R2\ninterface g0/0\nip address 10.0.0.2 255.255.255.252\nno shutdown\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool BRANCH\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.1\n';
const R1R = '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/2\nip address 10.0.0.1 255.255.255.252\nno shutdown';
t('a router doesn\'t pass the broadcast on', out('ipconfig /renew', REL + 'ip route 192.168.1.0 255.255.255.0 10.0.0.1\n' + R1R + '\n@console PC1'), /unable to contact your DHCP server/);
t('helper address in running-config', out('en\nconf t\nint g0/0\nip helper-address 10.0.0.2\ndo sh run | section 0/0$', REL + R1R), /ip address 192\.168\.1\.1 255\.255\.255\.0\n ip helper-address 10\.0\.0\.2$/);
t('the helper passes it on', out('ipconfig /renew', REL + 'ip route 192.168.1.0 255.255.255.0 10.0.0.1\n' + R1R + '\ninterface g0/0\nip helper-address 10.0.0.2\n@console PC1'), /IPv4 Address[. ]+: 192\.168\.1\.10\n   Subnet Mask[. ]+: 255\.255\.255\.0\n   Default Gateway[. ]+: 192\.168\.1\.1/);
t('the server lists it', out('en\nsh ip dhcp binding', REL + 'ip route 192.168.1.0 255.255.255.0 10.0.0.1\n' + R1R + '\ninterface g0/0\nip helper-address 10.0.0.2\n@console R2'), /192\.168\.1\.10 .* GigabitEthernet0\/0$/m);
t('no route back, no answer', out('ipconfig /renew', REL + R1R + '\ninterface g0/0\nip helper-address 10.0.0.2\n@console PC1'), /unable to contact your DHCP server/);
t('no ip helper-address', out('en\nconf t\nint g0/0\nno ip helper-address 10.0.0.2\ndo sh run | section 0/0$', REL + R1R + '\ninterface g0/0\nip helper-address 10.0.0.2'), /ip address 192\.168\.1\.1 255\.255\.255\.0$/);

// ssh -l, and back
const SSH = 'enable secret Teal4Door\nip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 15\nlogin local\ntransport input ssh';
const HOP = LAN + '\n@on S1\nhostname S1\nbanner motd #Staff only#\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n' + SSH + '\n@console R1';
t('ssh asks for a password, and shows the banner', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nshow version | include uptime', HOP), /R1#ssh -l admin 192\.168\.1\.2\nPassword: \n\nStaff only\n\nS1>show version \| include uptime\nS1 uptime is/);
t('the password is a hidden question', (() => { const r = run('en\nssh -l admin 192.168.1.2', HOP, true); return r.ask + ' ' + r.hide; })(), 'true true');
t('the prompt is the other device\'s', run('en\nssh -l admin 192.168.1.2\nBlue7Kite', HOP, true).screen, /\nS1>$/);
t('exit comes back', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nexit\nshow version | include uptime', HOP), /S1>exit\n\n\[Connection to 192\.168\.1\.2 closed by foreign host\]\nR1#show version \| include uptime\nR1 uptime/);
t('back in the mode it was left in', run('ssh -l admin 192.168.1.2\nBlue7Kite\nlogout', HOP, true).screen, /closed by foreign host\]\nR1>$/);
t('enable there asks for its own secret', run('en\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door', HOP, true).screen, /S1>enable\nPassword: \nS1#$/);
t('no enable secret over a vty', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nenable', HOP.replace('enable secret Teal4Door\n', '')), /S1>enable\n% No password set$/);
t('privilege 15 goes straight to #', run('en\nssh -l boss 192.168.1.2\nGold3Key', HOP + '\n@on S1\nusername boss privilege 15 secret Gold3Key\n@console R1', true).screen, /\nS1#$/);
t('wrong password three times', out('en\nssh -l admin 192.168.1.2\na\nb\nc', HOP), /Password: \nPassword: \nPassword: \n% Authentication failed\.$/);
t('a user that doesn\'t exist', out('en\nssh -l nobody 192.168.1.2\nBlue7Kite\nBlue7Kite\nBlue7Kite', HOP), /% Authentication failed\.$/);
t('nothing there', out('en\nssh -l admin 192.168.1.99', HOP), /% Connection timed out; remote host not responding$/);
t('a PC doesn\'t take SSH', out('en\nssh -l admin 192.168.1.10', HOP), /% Connection refused by remote host$/);
t('no keys, no SSH', out('en\nssh -l admin 192.168.1.2', HOP + '\n@on S1\ncrypto key zeroize rsa\n@console R1'), /% Connection refused by remote host$/);
t('telnet only, no SSH', out('en\nssh -l admin 192.168.1.2', HOP + '\n@on S1\nline vty 0 15\ntransport input telnet\n@console R1'), /% Connection refused by remote host$/);
t('-l is wanted', out('en\nssh 192.168.1.2', HOP), /want the user name after -l/);
t('ssh -v 2 -l', run('en\nssh -v 2 -l admin 192.168.1.2', HOP, true).ask, true);
t('ssh errors are errors', run('en\nssh -l admin 192.168.1.99', HOP).err, /Connection timed out/);
t('no log messages over SSH', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nen\nTeal4Door\nconf t\nint fa0/5\nshutdown\nend', HOP), /S1\(config-if\)#shutdown\nS1\(config-if\)#end\nS1#$|S1\(config-if\)#end$/);
t('terminal monitor shows them', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nen\nTeal4Door\nterminal monitor\nconf t\nend', HOP), /S1\(config\)#end\n%SYS-5-CONFIG_I: Configured from console by admin on vty0 \(192\.168\.1\.1\)$/);
t('a reload over SSH closes the connection', out('en\nssh -l admin 192.168.1.2\nBlue7Kite\nen\nTeal4Door\nreload\nno', HOP), /System configuration has been modified\. Save\? \[yes\/no\]: no\nProceed with reload\? \[confirm\]\n\n\[Connection to 192\.168\.1\.2 closed by foreign host\]$/);
t('from one switch on to another', run('en\nssh -l admin 192.168.1.2\nBlue7Kite\nssh -l admin 192.168.2.2\nBlue7Kite\nexit', HOP.replace('@console R1', '') + '\n@on R1\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@on S2\nhostname S2\ninterface vlan 1\nip address 192.168.2.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.2.1\n' + SSH + '\n@console R1', true).screen, /S2>exit\n\n\[Connection to 192\.168\.2\.2 closed by foreign host\]\nS1>$/);
const HOPSTEP = { setup: HOP, sol: 'enable\nssh -l admin 192.168.1.2\nBlue7Kite\nenable\nTeal4Door\nconfigure terminal\ninterface fa0/5\ndescription Printer\nend\ncopy running-config startup-config\nexit' };
t('judge: finished on the far device', RS.check(HOPSTEP, HOPSTEP.sol.replace(/\nexit$/, '')).msg, /still connected to S1\. Type `exit`/);
t('judge: names the far device', RS.check(HOPSTEP, HOPSTEP.sol.replace('description Printer\n', '')).msg, /^On S1: FastEthernet0\/5 should have the description/);
t('judge: passes', RS.check(HOPSTEP, HOPSTEP.sol).ok, true);
t('help sheet knows ssh', RS.help(HOPSTEP.sol, HOP).join('|'), /ssh -l: log in[\s\S]*exit: on a device you reached with ssh/);

// CDP and LLDP
const NB = 'hostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nno shutdown\n@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\n@on S2\nhostname S2\n@console R1';
t('cdp neighbors', out('show cdp neighbors', NB), /Device ID {8}Local Intrfce {5}Holdtme {4}Capability  Platform  Port ID\nS1 {15}Gig 0\/0 {11}\d{3} {8}S I {9}LOOP-SW   Gig 0\/1\nS2 {15}Gig 0\/1 {11}\d{3} {8}S I {9}LOOP-SW   Gig 0\/1\n\nTotal cdp entries displayed : 2$/);
t('PCs are not neighbours', out('en\nsh cdp neighbors', NB + '\n@console S1'), /Total cdp entries displayed : 1$/);
t('a router seen from a switch', out('en\nsh cdp neighbors', NB + '\n@console S1'), /\nR1 {15}Gig 0\/1 {11}\d{3} {8}R B S I {5}LOOP-RTR  Gig 0\/0\n/);
t('a long name gets a line of its own', out('show cdp neighbors', NB + '\n@on S1\nip domain-name office.example\n@console R1'), /\nS1\.office\.example\n {17}Gig 0\/0 /);
t('cdp detail gives the address', out('show cdp neighbors detail', NB), /Device ID: S1\nEntry address\(es\): \n  IP address: 192\.168\.1\.2\nPlatform: LOOP-SW,  Capabilities: Switch IGMP \nInterface: GigabitEthernet0\/0,  Port ID \(outgoing port\): GigabitEthernet0\/1\nHoldtime : \d+ sec/);
t('cdp detail: native VLAN of a switch port', out('show cdp neighbors detail', NB), /Native VLAN: 1\nDuplex: full/);
t('no cdp enable on a port', out('en\nconf t\nint g0/1\nno cdp enable\nend\nsh cdp neighbors | include S2', NB), /include S2$/);
t('no cdp enable in running-config', out('en\nconf t\nint g0/2\nno cdp enable\ndo sh run | section 0/2', NB), / shutdown\n no cdp enable$/);
t('no cdp run', out('en\nconf t\nno cdp run\nend\nsh cdp neighbors', NB), /% CDP is not enabled$/);
t('no cdp run in running-config', out('en\nconf t\nno cdp run\ndo sh run | include cdp', NB), /^no cdp run$/m);
t('the far end without CDP', out('show cdp neighbors', NB + '\n@on S1\nno cdp run\n@console R1'), /Port ID\nS2 /);
t('lldp off by default', out('show lldp neighbors', NB), /% LLDP is not enabled$/);
t('lldp off is an error, with a tip', RS.friendly(run('show lldp neighbors', NB).err).tip, /lldp run/);
t('lldp needs both ends', out('en\nconf t\nlldp run\nend\nsh lldp neighbors', NB + '\n@on S1\nlldp run\n@console R1'),
  /^Capability codes:\n {4}\(R\) Router, \(B\) Bridge, \(T\) Telephone, \(C\) DOCSIS Cable Device\n {4}\(W\) WLAN Access Point, \(P\) Repeater, \(S\) Station, \(O\) Other\n\nDevice ID {11}Local Intf {5}Hold-time  Capability {6}Port ID\nS1 {18}Gi0\/0 {10}120 {8}B {15}Gi0\/1\n\nTotal entries displayed: 1$/m);
t('lldp run in running-config', out('en\nconf t\nlldp run\ndo sh run | include lldp', NB), /^lldp run$/m);
t('lldp run typed in an interface goes up a level', out('en\nconf t\nint g0/0\nlldp run\ndo sh run | include lldp', NB), /^lldp run$/m);
t('a router in LLDP is R', out('en\nsh lldp neighbors', NB + '\n@on S1\nlldp run\n@on R1\nlldp run\n@console S1'), /\nR1 {18}Gi0\/1 {10}120 {8}R {15}Gi0\/0\n/);

// Level 1's messages, now that there are trunks
t('a trunk port, not "an trunk"', RS.check({ sol: 'en\nconf t\nint g0/2\nswitchport mode trunk', setup: '@on S1' }, 'en').msg, /should be set as a trunk port/);
t('an access port, as before', RS.check({ sol: 'en\nconf t\nint fa0/2\nswitchport mode access', setup: '@on S1' }, 'en').msg, /should be set as an access port/);

console.log(n + ' tests, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
