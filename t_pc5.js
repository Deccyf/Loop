// Tests for what the parts checker gained for Level 5 of the PC hardware course: pools of disks (raid:), virtual machines (guest:),
// backup plans (copy: and restore:), NAS disks, ECC memory, a server board with remote management, an eight-bay tower and a rack case.
// Lists without any of these must read exactly as before.   Run: node t_pc5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-pc.js', 'utf8') + ';this.PC=LOOP_PC', c);
let pass = 0, fail = 0;
const run = code => c.PC.run(code);
const got = code => { const r = run(code); return r.screen + (r.err ? '\nERR ' + r.err : ''); };
function has(name, code, bit) { const g = got(code); if (g.indexOf(bit) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got: ' + JSON.stringify(g.slice(0, 900))); } }
function hasnt(name, code, bit) { const g = got(code); if (g.indexOf(bit) < 0) pass++; else { fail++; console.log('FAIL ' + name + ': should not show ' + JSON.stringify(bit)); } }
function k(name, rules, code, okay, msg) { const r = c.PC.check({ rules }, code); if (!!r.ok === okay && (!msg || String(r.msg || (r.res && r.res.err) || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify(r)); } }
const NAS = n => new Array(n + 1).join('\nstorage: nas-8000');
const BASE = 'cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: tower-8';
const HOST = 'cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: tower\nvirtualisation: on';
const SRV = 'cpu: am5-6\nboard: am5-matx-srv\nram: ddr5-32-ecc\nstorage: nvme-500' + NAS(5) + '\npsu: 450\ncase: server\nraid: 6';

/* ── pools ── */
has('RAID 5 of four', BASE + NAS(4) + '\nraid: 5', '✔ The pool is RAID 5 across 4 disks: 24 TB usable');
has('RAID 5 survives one', BASE + NAS(4) + '\nraid: 5', 'Disks that can fail at once: any 1');
has('RAID 6 of five', BASE + NAS(5) + '\nraid: 6', 'RAID 6 across 5 disks: 24 TB usable');
has('RAID 6 survives two', BASE + NAS(5) + '\nraid: 6', 'Disks that can fail at once: any 2');
has('RAID 10 halves it', BASE + NAS(4) + '\nraid: 10', 'RAID 10 across 4 disks: 16 TB usable');
has('RAID 10 pairs', BASE + NAS(4) + '\nraid: 10', 'any 1, and up to 2 if each is from a different pair');
has('RAID 10 needs an even number', BASE + NAS(5) + '\nraid: 10', '✘ RAID 10 pairs its disks, so it needs an even number of them, and there are 5.');
has('RAID 1 mirror', BASE + NAS(2) + '\nraid: 1', 'RAID 1 across 2 disks: 8 TB usable');
has('RAID 0 loses everything', BASE + NAS(2) + '\nraid: 0', 'none. One failure loses everything');
has('RAID 6 needs four', BASE + NAS(3) + '\nraid: 6', '✘ RAID 6 needs 4 hard disks or more, and there are 3.');
has('RAID 5 needs three', BASE + NAS(1) + '\nraid: 5', 'and there is 1.');
has('raid written in full', BASE + NAS(4) + '\nRAID: RAID-5', 'RAID 5 across 4 disks');
has('pool is a name for it', BASE + NAS(4) + '\npool: 6', 'RAID 6 across 4 disks: 16 TB usable');
has('mixed sizes', BASE + NAS(3) + '\nstorage: nas-4000\nraid: 5', 'RAID 5 across 4 disks: 12 TB usable');
has('mixed sizes said', BASE + NAS(3) + '\nstorage: nas-4000\nraid: 5', 'each counts as the smallest, 4 TB');
has('desktop disks refused', BASE + '\nstorage: hdd-8000\nstorage: hdd-8000\nstorage: hdd-8000\nraid: 5', '✘ Desktop hard disks aren’t made for RAID');
has('NAS disks', BASE + NAS(3) + '\nraid: 5', '✔ The disks are NAS disks, made to run all day in a pool');
has('SSDs are not in the pool', BASE + NAS(3) + '\nraid: 5', 'across 3 disks');
has('a bad level', BASE + '\nraid: 7', 'ERR Line 7: the RAID levels are 0, 1, 5, 6 and 10, such as raid: 6');
has('raid: ? lists the levels', 'raid: ?', 'RAID levels\n  0   striped');
hasnt('an empty raid line is a blank', 'cpu: am5-6\nraid: ', 'ERR');
hasnt('no raid line, no pool', BASE + NAS(4), 'Storage pool');
has('NAS disks in the catalogue', 'storage: ?', 'nas-8000     8 TB NAS hard disk, made for pools, £175');
has('the eight-bay tower', 'case: ?', 'tower-8      large tower case with eight drive bays, £160');
has('eight bays', BASE + NAS(6), 'The case has a bay for each hard disk (6 of 8 used)');

/* ── server parts ── */
has('ECC on a server board', SRV, '✔ The board uses the ECC memory, so single-bit errors are corrected as they happen');
has('ECC on an ordinary board', BASE.replace('ddr5-16', 'ddr5-32-ecc'), '✘ The memory has ECC, and this board doesn’t list support for it');
hasnt('no ECC, no ECC line', BASE, 'ECC');
has('ECC memory has no profile', SRV + '\nexpo: off', 'Memory: runs at its rated 4800 MT/s. ECC memory has no profile to turn on');
has('the server board has 8 SATA ports', SRV.replace('NAS', '') + NAS(2), 'SATA port for each SATA drive (7 of 8 used)');
has('remote management', SRV, 'Remote management: yes.');
hasnt('no remote management on an ordinary board', BASE, 'Remote management');
has('the BMC adds to the idle draw', SRV, 'Idle: about 60 W');
has('the rack case is loud', 'cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: rack-2u\ncooler: lowprofile', 'about 46 dB');
has('a tower cooler is too tall for 2U', 'cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: rack-2u\ncooler: tower', '✘ The cooler is 158 mm tall, and the case has room for 70 mm.');
has('128 GB uses four slots', HOST.replace('ddr5-32', 'ddr5-128-ecc').replace('am5-matx', 'am5-matx-srv'), '4 of 4 used');

/* ── guests ── */
const G2 = '\nguest: files, 2 cores, 8 GB, 100 GB\nguest: web, 2 cores, 4 GB, 50 GB';
has('guests listed', HOST + G2, 'Guests\n  files: 2 cores, 8 GB memory, 100 GB disk');
has('handed out', HOST + G2, 'Handed out: 4 cores on 16 threads, and 12 GB of 32 GB memory');
has('memory fits', HOST + G2, '✔ Memory: 12 GB for the guests and about 4 GB for the host, of 32 GB');
has('memory promised twice', HOST + G2 + '\nguest: big, 4 cores, 20 GB, 100 GB', '✘ The guests want 32 GB, and the host needs about 4 GB of its own. That’s more than the 32 GB fitted');
has('exactly full is fine', HOST + G2 + '\nguest: big, 4 cores, 16 GB, 100 GB', '✔ Memory: 28 GB for the guests and about 4 GB for the host, of 32 GB');
has('too many cores for one guest', HOST + '\nguest: huge, 20 cores, 4 GB, 50 GB', '✘ huge asks for 20 cores, and the host has 16 threads.');
has('sharing cores is normal', HOST + '\nguest: a, 10 cores, 2 GB, 50 GB\nguest: b, 10 cores, 2 GB, 50 GB', 'More cores are handed out than there are threads. That’s normal');
has('disks on the SSD', HOST + G2, '✔ The guests’ disks fit on the SSDs: 150 GB, with 100 GB left for the host');
has('disks too big', HOST + '\nguest: big, 2 cores, 4 GB, 950 GB', '✘ The guests’ disks come to 950 GB, and the SSDs have room for 900 GB');
has('TB for a disk', HOST + '\nguest: big, 2 cores, 4 GB, 1 TB', 'big: 2 cores, 4 GB memory, 1000 GB disk');
has('virtualisation needed', HOST.replace('virtualisation: on', 'virtualisation: off') + G2, '✘ Guests need virtualisation switched on in the firmware');
has('a guest with no name', HOST + '\nguest: 1 core, 2 GB, 20 GB', 'guest 1: 1 core, 2 GB memory, 20 GB disk');
has('a guest missing its disk', HOST + '\nguest: files, 2 cores, 8 GB', 'ERR Line 9: a guest is its cores, its memory and its disk');
hasnt('no guests, no guest section', HOST, 'Guests');

/* ── backup plans ── */
const P3 = 'copy: server, live\ncopy: usb, weekly, offsite, offline\ncopy: cloud, daily, versions\nrestore: tested';
has('a plan on its own', P3, 'Backup plan\n  1. the server, live: the one you work from');
has('the usb line', P3, '  2. a USB disk, weekly, kept off-site, unplugged between backups');
has('three copies', P3, '✔ 3 copies, counting the one you work from');
has('three kinds', P3, '✔ On 3 kinds of storage: server, USB disk, cloud');
has('off-site', P3, '✔ 2 copies off-site');
has('versions', P3, '✔ Old versions are kept');
has('restore tested', P3, '✔ A restore has been tried, and it worked');
has('too few copies', 'copy: pc, live\ncopy: usb, weekly', '✘ 2 copies, counting the one you work from. 3-2-1 asks for 3');
has('one kind', 'copy: pc, live\ncopy: laptop, daily\ncopy: computer, weekly', '✘ On 1 kind of storage: computer');
has('nothing off-site', 'copy: pc, live\ncopy: usb, weekly', '✘ No copy is off-site');
has('the cloud is off-site', 'copy: pc, live\ncopy: cloud, weekly', '✔ 1 copy off-site');
has('no restore yet', 'copy: pc, live', '✘ Nobody has tried a restore yet');
has('offline only for usb', 'copy: cloud, daily, offline', 'ERR Line 1: only a USB disk can be unplugged between backups');
has('where it is', 'copy: attic, weekly', 'ERR Line 1: a copy is on pc, server, usb or cloud');
has('how often', 'copy: usb', 'ERR Line 1: say how often the copy is brought up to date');
has('the same copy twice', 'copy: server, live\ncopy: server, live\ncopy: cloud, daily', '✘ 2 copies, counting the one you work from');
k('the mirror counted twice', { plan: { copies: 3 } }, 'copy: server, live\ncopy: server, live\ncopy: cloud, daily', false, 'That’s 2 copies');
has('nightly is daily', 'copy: pc, live\ncopy: cloud, nightly', '  2. the cloud, daily');
has('a plan under the parts', SRV + '\n' + P3, 'Backup plan');
hasnt('no plan, no plan section', SRV, 'Backup plan');

/* ── the judge ── */
k('pool wanted', { pool: { usable: 24000 } }, BASE + NAS(4), false, 'raid: 6');
k('pool too small', { pool: { usable: 24000, survive: 2 } }, BASE + NAS(4) + '\nraid: 6', false, 'The pool gives 16 TB usable, and it needs 24 TB or more.');
k('pool survives too few', { pool: { usable: 24000, survive: 2 } }, BASE + NAS(4) + '\nraid: 5', false, 'Only 1 disk can fail at once in this pool for certain, and it should survive 2.');
k('RAID 0 survives none', { pool: { survive: 1 } }, BASE + NAS(2) + '\nraid: 0', false, 'One failed disk would lose this whole pool');
k('pool right', { pool: { usable: 24000, survive: 2 } }, BASE + NAS(5) + '\nraid: 6', true);
k('level wanted', { pool: { level: '10' } }, BASE + NAS(4) + '\nraid: 5', false, 'This pool should be RAID 10.');
k('ECC wanted', { ecc: true }, BASE, false, 'ram: ?');
k('ECC on the wrong board', { ecc: true }, BASE.replace('ddr5-16', 'ddr5-32-ecc'), false, 'doesn’t list support');
k('ECC right', { ecc: true }, SRV, true);
k('remote management wanted', { bmc: true }, BASE, false, 'board: ?');
k('guests wanted', { guests: 3 }, HOST + G2, false, 'Add a `guest:` line for each virtual machine: 3 of them.');
k('plan on its own, right', { plan: { copies: 3, kinds: 2, offsite: 1, versions: true, offline: true, restore: true, often: 'daily' } }, P3, true);
k('plan with too few copies', { plan: { copies: 3 } }, 'copy: server, live\ncopy: usb, weekly', false, 'That’s 2 copies');
k('plan, all on one kind', { plan: { kinds: 2 } }, 'copy: pc, live\ncopy: computer, weekly', false, 'Put one on a different kind');
k('plan, nothing off-site', { plan: { offsite: 1 } }, 'copy: pc, live\ncopy: usb, weekly', false, 'Keep one somewhere else');
k('plan, no versions', { plan: { versions: true } }, 'copy: pc, live\ncopy: usb, weekly', false, 'Add versions to a copy');
k('plan, nothing offline', { plan: { offline: true } }, 'copy: pc, live\ncopy: usb, weekly', false, 'mark it offline');
k('plan, no restore', { plan: { restore: true } }, 'copy: pc, live\ncopy: usb, weekly', false, 'restore: tested');
k('plan, too old', { plan: { often: 'daily' } }, 'copy: pc, live\ncopy: usb, weekly', false, 'The newest backup can be up to a week old, and the plan allows a day. Make one copy daily or more often.');
k('plan, no backup at all', { plan: { often: 'daily' } }, 'copy: pc, live', false, 'There’s no backup yet');
k('plan wanted, none written', { plan: { copies: 3 } }, SRV, false, 'copy: pc, live');
k('plan under the parts', { plan: { copies: 3, kinds: 2, offsite: 1 } }, SRV + '\n' + P3, true);
k('parts still needed without a plan rule', {}, P3, false, 'List some parts first');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
