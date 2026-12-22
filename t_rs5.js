// Tests for what Level 5 of Routers and switches added to the practice network (sim-rs.js):  node t_rs5.js
// AAA and RADIUS, login block-for, password hashes, the web servers, copies over TFTP, configure replace, software images, and the judge.
const RS = require('./sim-rs.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 700) + '\n  want: ' + want); } };
const run = (code, setup, live) => RS.run(code, { setup: setup || '', live: !!live });
const out = (code, setup) => run(code, setup).screen;
const chk = (step, code) => { const r = RS.check(step, code); return r.ok ? 'ok' : r.msg; };

const BASE = '@on R1\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\n@pc SRV 192.168.2.20/24 192.168.2.1\n@cable SRV fa0 S2 fa0/2\n';
const S1 = '@on S1\nhostname S1\ninterface vlan 1\nip address 192.168.1.2 255.255.255.0\nno shutdown\nip default-gateway 192.168.1.1\n@on R1\n';
const SSH = 'ip domain-name office.example\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret Blue7Kite\nline vty 0 4\nlogin local\ntransport input ssh\nexit\n';
const RAD = '@radius SRV Loop-Key-7\n@user SRV sam Green5Lamp 15\n@user SRV ali Slow3River\n';
const IN = BASE + RAD + S1 + SSH, SERVER = 'aaa new-model\nradius server OFFICE\naddress ipv4 192.168.2.20 auth-port 1812 acct-port 1813\nkey Loop-Key-7\nexit\n';
const AAA = SERVER + 'aaa authentication login default group radius local\n', R1 = '@console R1', AT = '@console S1';
const ssh = (user, ...pw) => 'enable\nssh -l ' + user + ' 192.168.1.1\n' + pw.join('\n');

// AAA
t('aaa commands are hidden until aaa new-model', out('en\nconf t\naaa authentication login default local', IN + R1), /% Invalid input detected/);
t('radius server has its own prompt', run('en\nconf t\naaa new-model\nradius server OFFICE', IN + R1, true).screen, /\nR1\(config-radius-server\)#$/);
t('the settings, as a router lists them', out('en\nsh run | section aaa|radius', IN + AAA + R1), /\naaa new-model\naaa authentication login default group radius local\naaa session-id common\nradius server OFFICE\n address ipv4 192\.168\.2\.20 auth-port 1812 acct-port 1813\n key Loop-Key-7$/);
t('ports left out are 1645 and 1646', out('en\nconf t\naaa new-model\nradius server X\naddress ipv4 192.168.2.20\ndo sh run | section radius', IN + R1), / address ipv4 192\.168\.2\.20 auth-port 1645 acct-port 1646/);
t('aaa new-model takes login local off the lines', /login local/.test(out('en\nsh run | section vty', IN + AAA + R1)), false);
t('and no aaa new-model leaves plain login', out('en\nconf t\nno aaa new-model\ndo sh run | section vty', IN + AAA + R1), /\n login\n/);
t('login local is refused under AAA', out('en\nconf t\nline vty 0 4\nlogin local', IN + AAA + R1), /%|authentication/);
t('test aaa: a yes', out('en\ntest aaa group radius sam Green5Lamp legacy', IN + SERVER + R1), /Attempting authentication test to server-group radius using radius\nUser was successfully authenticated\.$/);
t('test aaa: a no', out('en\ntest aaa group radius sam nope legacy', IN + SERVER + R1), /User authentication request was rejected by server\.$/);
t('test aaa: no answer on the wrong port', out('en\ntest aaa group radius sam Green5Lamp legacy', IN + SERVER.replace(' auth-port 1812 acct-port 1813', '') + R1), /No authoritative response from any server\.$/);
t('test aaa: no answer with the wrong key', out('en\ntest aaa group radius sam Green5Lamp legacy', IN + SERVER.replace('Loop-Key-7', 'Other') + R1), /No authoritative response from any server\.$/);
t('sam signs in by RADIUS, at >', run(ssh('sam', 'Green5Lamp'), IN + AAA + AT, true).screen, /\nR1>$/);
t('with exec authorisation, level 15 starts at #', run(ssh('sam', 'Green5Lamp'), IN + AAA + 'aaa authorization exec default group radius local\n' + AT, true).screen, /\nR1#$/);
t('and level 1 at >', run(ssh('ali', 'Slow3River'), IN + AAA + 'aaa authorization exec default group radius local\n' + AT, true).screen, /\nR1>$/);
t('a local user is refused while the server answers', out(ssh('admin', 'Blue7Kite', 'Blue7Kite', 'Blue7Kite'), IN + AAA + AT), /% Authentication failed/);
t('and let in when it doesn’t', run(ssh('admin', 'Blue7Kite'), IN + AAA + '@unplug SRV fa0\n' + AT, true).screen, /\nR1>$/);
t('with no local in the list, nobody gets in', out(ssh('admin', 'Blue7Kite', 'Blue7Kite', 'Blue7Kite'), IN + SERVER + 'aaa authentication login default group radius\n@unplug SRV fa0\n' + AT), /% Authentication failed/);

// guessers, hashes and web servers
const BLOCK = 'login block-for 120 attempts 3 within 60\n';
t('three misses, and the door shuts', out(ssh('admin', 'a', 'b', 'c', 'ssh -l admin 192.168.1.1'), IN + BLOCK + AT), /% Connection refused by remote host$/);
t('two misses don’t shut it', run(ssh('admin', 'a', 'b', 'Blue7Kite'), IN + BLOCK + AT, true).screen, /\nR1>$/);
t('the quiet-mode list still gets in', run(ssh('admin', 'a', 'b', 'c', 'ssh -l admin 192.168.1.1', 'Blue7Kite'), IN + 'ip access-list standard ADMINS\npermit host 192.168.1.2\nexit\n' + BLOCK + 'login quiet-mode access-class ADMINS\n' + AT, true).screen, /\nR1>$/);
t('show login in quiet mode', out('en\nshow login', IN + BLOCK + '@guess S1 192.168.1.1 admin 3\n' + R1), /If more than 2 login failures occur in 60 seconds or less,\n\s+logins will be disabled for 120 seconds\.[^]*Router presently in Quiet-Mode/);
t('show login with nothing set', out('en\nshow login', IN + R1), /No login delay has been applied|Router NOT enabled/);
t('show login failures', out('en\nshow login failures', IN + BLOCK + '@guess S1 192.168.1.1 admin 3\n' + R1), /Total failed logins: 3[^]*\nadmin +192\.168\.1\.2 +22 +3 /);
t('scrypt is type 9', out('en\nconf t\nusername ann algorithm-type scrypt secret Pink2Moon\nenable algorithm-type scrypt secret Teal4Door\ndo sh run | include secret', IN + R1), /enable secret 9 \$9\$\S+\n[^]*username ann secret 9 \$9\$/);
t('plain secret is still type 5', out('en\nsh run | include username', IN + R1), /username admin secret 5 \$1\$/);
t('the web servers go off, and it shows', out('en\nconf t\nno ip http server\nno ip http secure-server\ndo sh run | include http', IN + 'ip http server\nip http secure-server\n' + R1), /\nno ip http server\nno ip http secure-server$/);
t('option 43 is shown in fours', out('en\nconf t\nip dhcp pool APS\noption 43 hex f104c0a8630a\ndo sh run | section dhcp', BASE + R1), /\n option 43 hex f104\.c0a8\.630a$/);

// copies over TFTP
const TFTP = BASE + '@tftp SRV\n', SAVED = TFTP + 'do copy running-config tftp:\n192.168.2.20\nr1-confg\n', WRONG = SAVED + 'interface g0/1\ndescription Wrong\n' + R1;
t('copy to tftp asks twice, and suggests a name', out('en\ncopy run tftp:\n192.168.2.20\n', TFTP + R1), /Address or name of remote host \[\]\? 192\.168\.2\.20\nDestination filename \[r1-confg\]\? \n!!\n\d+ bytes copied in/);
t('no TFTP server at that address', out('en\ncopy run tftp:\n192.168.2.99\n\n', TFTP + R1), /\(Timed out\)/);
t('a file that isn’t there', out('en\ncopy tftp: run\n192.168.2.20\nnope\n\n', TFTP + R1), /No such file/);
t('a copy into running-config merges', out('en\ncopy tftp: run\n192.168.2.20\nr1-confg\n\nsh run | include description', WRONG), /\n description Wrong$/);
t('configure replace takes it away', /\n description Wrong$/.test(out('en\nconfigure replace tftp://192.168.2.20/r1-confg\ny\nsh run | include description', WRONG)), false);
t('configure replace says so', out('en\nconfigure replace tftp://192.168.2.20/r1-confg\ny', WRONG), /assumed to be a complete configuration[^]*\? \[no\]: y\n[^]*Rollback Done$/);
t('and a no leaves everything', out('en\nconfigure replace tftp://192.168.2.20/r1-confg\n\nsh run | include description', WRONG), /\n description Wrong$/);
t('a copy in flash', out('en\ncopy run flash:mine\n\ndir', TFTP + R1), /\n +2 +-rw- +\d+ .*mine\n/);

// software
const NEW = TFTP + '@file SRV practice-router-2.bin\n', GOT = NEW + 'do copy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\n', MD5 = 'a94f27d3c05b8e61f7702ec49d1b6538';
t('the image goes into flash', out('en\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\n\nsh flash:', NEW + R1), /\[OK - 38284288 bytes\][^]*2 +38284288 .*practice-router-2\.bin\n\n56361512 bytes available/);
t('verify /md5 matches', out('en\nverify /md5 flash:practice-router-2.bin ' + MD5, GOT + R1), /Verified \(flash:practice-router-2\.bin\) = a94f27d3/);
t('verify /md5 on its own shows the hash', out('en\nverify /md5 flash:practice-router-2.bin', GOT + R1), /verify \/md5 \(flash:practice-router-2\.bin\) = a94f27d3/);
t('a damaged file doesn’t match', out('en\ncopy tftp: flash:\n192.168.2.20\npractice-router-2.bin\n\nverify /md5 flash:practice-router-2.bin ' + MD5, TFTP + '@file SRV practice-router-2.bin bad\n' + R1), /%Error verifying flash:practice-router-2\.bin\nComputed signature  = 07c1f5b8/);
const BOOT = 'boot system flash:practice-router-2.bin\nboot system flash:practice-router.bin\n';
t('a reload starts the image named first', out('en\nwr\nreload\nen\nsh ver', GOT + BOOT + R1), /Version 2\.0\n[^]*System image file is "flash:practice-router-2\.bin"/);
t('a boot line that isn’t saved doesn’t count', out('en\nreload\nno\nen\nsh ver', GOT + '@saved\n' + BOOT + R1), /Version 1\.0\n/);
t('a damaged image is passed over', out('en\nwr\nreload\nen\nsh ver', TFTP + '@file SRV practice-router-2.bin bad\ndo copy tftp: flash:\n192.168.2.20\npractice-router-2.bin\npractice-router-2.bin\n' + BOOT + R1), /is damaged, so the router tries the next one[^]*Version 1\.0\n/);
t('a y typed after reload isn’t a command', /Translating|Unknown/.test(out('en\nreload\ny\nen', TFTP + '@saved\n' + R1)), false);
t('but y is an ordinary word later', out('en\nreload\nen\ny', TFTP + '@saved\n' + R1), /Translating "y"/);
t('delete asks, then deletes', /practice-router-2/.test(out('en\ndelete flash:practice-router-2.bin\n\n\ndir', GOT + R1).split('dir\n')[1]), false);

// the judge: faults may be put right in more than one way
const FAULT = '@on S1\nhostname S1\nvlan 10\nvlan 20\ninterface g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 1,10\n@console S1';
const step = { t: 'code', setup: FAULT, sol: 'enable\nconfigure terminal\ninterface g0/1\nswitchport trunk allowed vlan add 20' };
t('without free, only the model’s list passes', chk(step, 'en\nconf t\nint g0/1\nno switchport trunk allowed vlan'), /should carry only VLANs 1,10,20, and it carries them all/);
t('with free trunk, all VLANs pass', chk(Object.assign({ free: ['trunk'] }, step), 'en\nconf t\nint g0/1\nno switchport trunk allowed vlan'), 'ok');
t('and the rest is still compared', chk(Object.assign({ free: ['trunk'] }, step), 'en\nconf t\nint g0/1\nno switchport trunk allowed vlan\nshutdown'), /shut down/);
const list = { t: 'code', setup: BASE + 'access-list 1 permit 192.168.9.0 0.0.0.255\n@saved\n' + R1, free: ['acl'], sol: 'enable\nconfigure terminal\naccess-list 1 permit 192.168.1.0 0.0.0.255\nend\nwrite memory' };
t('free acl takes another list', chk(list, 'en\nconf t\naccess-list 1 permit 192.168.0.0 0.0.255.255\nend\nwr'), 'ok');
t('and still wants it saved', chk(list, 'en\nconf t\naccess-list 1 permit 192.168.0.0 0.0.255.255\nend'), /What’s saved isn’t the latest/);

console.log(n + ' tests, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
