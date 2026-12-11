/* PC hardware, Level 5, Expert (units 17 to 20): servers and a home lab. Pools of disks in depth (RAID 0, 1, 5, 6 and 10, usable space,
   how many disks may fail, NAS disks), backups that work (3-2-1, old versions, a disk kept unplugged, a restore that's been tried),
   a host for virtual machines (cores, memory and disk for each guest, ECC memory), and running a server properly (remote management,
   where it lives, and what to do when a disk fails).
   The parts checker gained, for this level: raid: lines, guest: lines, a backup plan in copy: and restore: lines, NAS disks, ECC
   memory, a server board with ECC and remote management, an eight-bay tower and a 2U rack case. Each is inert until a list uses it. */
var P5_BASE = `cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: tower-8`;
var P5_NAS = function (n) { return new Array(n + 1).join('\nstorage: nas-8000'); };
var P5_POOL5 = P5_BASE + P5_NAS(4) + `\nraid: 5`;
var P5_POOL6 = P5_BASE + P5_NAS(5) + `\nraid: 6`;
var P5_MIXED = P5_BASE + `\nstorage: hdd-8000\nstorage: hdd-8000\nstorage: hdd-4000\nstorage: hdd-8000\nraid: 5`;
var P5_FAM1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500` + P5_NAS(3) + `\npsu: 450\ncase: server\nraid: 5`;
var P5_FAM2 = `cpu: am5-6\nboard: am5-matx-srv\nram: ddr5-16\nstorage: nvme-500` + P5_NAS(6) + `\npsu: 450\ncase: server\nraid: 6`;
var P5_FAM3 = P5_FAM2 + `\ncooler: tower`;
var P5_EMPTY = `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: `;
var P5_PLAN1 = `copy: server, live\ncopy: usb, weekly\ncopy: cloud, daily`;
var P5_PLAN2 = `copy: server, live\ncopy: usb, weekly, offline\ncopy: cloud, daily, versions\nrestore: tested`;
var P5_OFF1 = `copy: server, live\ncopy: usb, weekly, offsite\ncopy: cloud, weekly`;
var P5_OFF2 = `copy: server, live\ncopy: usb, weekly, offsite\ncopy: cloud, daily, versions`;
var P5_OFF3 = `copy: server, live\ncopy: usb, weekly, offsite, offline\ncopy: cloud, daily, versions\nrestore: tested`;
var P5_HOST = `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: tower\nvirtualisation: on`;
var P5_G3 = `\nguest: files, 2 cores, 8 GB, 100 GB\nguest: web, 2 cores, 4 GB, 50 GB\nguest: desktop, 4 cores, 16 GB, 200 GB`;
var P5_G2 = `\nguest: files, 2 cores, 8 GB, 100 GB\nguest: web, 2 cores, 4 GB, 50 GB`;
var P5_ECC0 = P5_HOST.replace('ddr5-32', 'ddr5-64') + P5_G2;
var P5_ECC1 = P5_HOST.replace('board: am5-matx', 'board: am5-matx-srv').replace('ddr5-32', 'ddr5-64-ecc') + P5_G2;
var P5_G4 = `\nguest: files, 2 cores, 8 GB, 100 GB\nguest: web, 2 cores, 4 GB, 50 GB\nguest: home, 2 cores, 4 GB, 50 GB\nguest: desktop, 4 cores, 16 GB, 300 GB`;
var P5_LAB1 = `cpu: am5-8\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: tower\nvirtualisation: on` + P5_G4;
var P5_LAB2 = P5_LAB1 + P5_NAS(4) + `\nraid: 10`;
var P5_LAB3 = P5_LAB2.replace('board: am5-atx', 'board: am5-matx-srv').replace('ram: ddr5-64', 'ram: ddr5-64-ecc') + `\nups: ups-600`;
var P5_LOFT = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500` + P5_NAS(3) + `\npsu: 450\ncase: server\nraid: 5`;
var P5_RACK = `cpu: am5-6\nboard: am5-matx-srv\nram: ddr5-32-ecc\nstorage: nvme-500` + P5_NAS(4) + `\npsu: 450\ncase: rack-2u\ncooler: lowprofile\nraid: 5`;
var P5_OFC1 = `cpu: am5-6\nboard: am5-matx-srv\nram: ddr5-32-ecc\nstorage: nvme-500` + P5_NAS(5) + `\npsu: 450\ncase: server\nraid: 6`;
var P5_OFC2 = P5_OFC1 + `\nups: ups-600\nvirtualisation: on\nguest: accounts, 2 cores, 8 GB, 100 GB\nguest: printing, 1 core, 2 GB, 20 GB`;
var P5_OFC3 = P5_OFC2 + `\ncopy: server, live\ncopy: usb, weekly, offsite, offline\ncopy: cloud, daily, versions\nrestore: tested`;
COURSE_PC.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'pc17', title: 'Pools of disks',
    lessons: [
      {
        id: 'pc17l1', title: 'RAID, worked out', blurb: 'Usable space, and how many disks can fail',
        steps: [
          { t: 'learn', h: 'Five ways to pool disks',
            md: 'Level 3 met the mirror, and RAID 5 in passing. A server usually pools more disks than two, and the level decides two numbers: how much of the space you can use, and how many disks can fail at once without losing anything.\n\nThe checker takes a `raid:` line, and works out the pool from the hard disks in the list. Write `raid: ?` for a summary of each level.',
            code: P5_POOL5 },
          { t: 'learn', h: 'RAID 6 and RAID 10',
            md: 'RAID 5 spends one disk’s worth of space on parity, the extra information that rebuilds a lost disk, so any one can fail. RAID 6 spends two, so any two can fail. RAID 10 pairs the disks into mirrors and spreads the data across the pairs: half the space, and quick to rebuild, but only one failure is certain to be safe.\n\nHere are five 8 TB disks in RAID 6.',
            code: P5_POOL6 },
          { t: 'choice', q: 'Four 8 TB disks are pooled as RAID 6. How much can you store?',
            opts: ['16 TB', '24 TB', '32 TB', '8 TB'], a: 0,
            why: 'RAID 6 spends two disks’ worth on parity: four disks, less two, is two disks’ worth, 16 TB. In return, any two can fail.' },
          { t: 'learn', h: 'Big disks, long rebuilds',
            md: 'When a disk fails, the pool rebuilds onto a new one by reading every other disk from end to end. With 8 or 12 TB disks that can take a day or more, and the disks are worked hard the whole time.\n\nIn RAID 5, a second failure during that day loses the lot. That’s why large disks usually go in RAID 6.' },
          { t: 'choice', q: 'Why is RAID 6 the usual choice for large disks?',
            opts: ['A rebuild takes so long that a second failure is a real risk', 'RAID 6 is faster than RAID 5 at every job', 'RAID 5 can’t use disks bigger than 8 TB', 'RAID 6 needs fewer disks than RAID 5 does'], a: 0,
            why: 'The longer a rebuild takes, the more it matters that the pool can lose another disk while it runs.' },
          { t: 'code', q: 'Plan a pool of 24 TB or more that keeps going if any two disks fail, using 8 TB NAS disks. Keep the CPU, the board and the case.',
            starter: P5_BASE,
            rules: { pool: { usable: 24000, survive: 2 }, keep: ['cpu: am5-6', 'board: am5-atx', 'case: tower-8'] },
            nudge: 'Two disks can fail, so it’s RAID 6, which keeps two disks’ worth for parity. How many 8 TB disks leave 24 TB?',
            hint: 'Five lines of `storage: nas-8000`, and `raid: 6`. Five disks, less two for parity, gives 24 TB.',
            sol: P5_POOL6 }
        ]
      },
      {
        id: 'pc17l2', title: 'Disks made for pools', blurb: 'NAS disks, and why the sizes should match',
        steps: [
          { t: 'learn', h: 'Desktop disks in a pool',
            md: 'When an ordinary desktop disk finds a spot it can’t read, it keeps trying for a long time, sometimes over a minute. In a pool, that can look like a dead disk, and the pool drops it. Some cheaper disks also write in a way that makes rebuilds crawl.\n\nNAS disks give up quickly and let the pool repair the spot from parity. They’re built to run all day beside other disks, too. The checker refuses desktop disks in a RAID.',
            code: P5_MIXED },
          { t: 'choice', q: 'Why do desktop hard disks cause trouble in a RAID pool?',
            opts: ['They retry a bad spot for so long that the pool drops them', 'They spin too fast to sit beside the other disks', 'They can’t share a computer with an SSD', 'They need a different plug from NAS disks'], a: 0,
            why: 'A NAS disk reports the problem within seconds, and the pool fixes it. A desktop disk going quiet for a minute looks like a failure.' },
          { t: 'learn', h: 'Mixed sizes waste space',
            md: 'A pool treats every disk as the size of the smallest. Three 8 TB disks and one 4 TB disk in RAID 5 give 12 TB, as if all four were 4 TB. The rest of the bigger disks sits unused.\n\nSo buy the disks for a pool together, all the same size.',
            code: P5_BASE + P5_NAS(3) + `\nstorage: nas-4000\nraid: 5` },
          { t: 'choice', q: 'Three 8 TB disks and one 4 TB disk are pooled as RAID 5. How much is usable?',
            opts: ['12 TB', '20 TB', '24 TB', '28 TB'], a: 0,
            why: 'Each disk counts as 4 TB, the smallest. Four disks less one for parity is three, and three times 4 TB is 12 TB.' },
          { t: 'fix', q: 'This pool was made from disks that were lying around. Rebuild it as RAID 5 of matching NAS disks, with 24 TB or more usable, keeping the board, the case and the SSD.',
            starter: P5_MIXED,
            rules: { pool: { level: '5', usable: 24000 }, keep: ['board: am5-atx', 'case: tower-8', 'storage: nvme-500'] },
            nudge: 'Run it and read the crosses. Every hard disk needs to be a NAS disk, and the same size.',
            hint: 'Four lines of `storage: nas-8000` in place of the old disks, and `raid: 5`. Four less one for parity is 24 TB.',
            sol: P5_POOL5 }
        ]
      },
      {
        id: 'pc17l3', title: 'Build: a family NAS', blurb: 'Three stages: the pool, room to grow, and a quieter room', build: true,
        steps: [
          { t: 'learn', h: 'Every photo, in one place',
            md: 'A family wants one box that holds everyone’s photos and files, and keeps going when a disk dies. It starts modest, grows, and then has to live somewhere people can hear it.\n\nIt’s planned in three stages, and your list carries over from each stage to the next.',
            code: `raid: ?` },
          { t: 'code', q: 'Stage 1. The NAS: 16 TB or more usable, surviving one disk failing, on NAS disks, with an SSD to start from and no graphics card, in the six-bay server case, for £1,200 or less.',
            starter: P5_EMPTY + `\nstorage: \nstorage: \nstorage: \nraid: `,
            rules: { max: 1200, gpu: 'none', ssd: true, pool: { usable: 16000, survive: 1 } },
            nudge: 'Three 8 TB NAS disks in RAID 5 give 16 TB. The server case takes a Micro-ATX board.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-500`, three lines of `nas-8000`, `450`, `case: server` and `raid: 5`. That comes to £1,070.',
            sol: P5_FAM1 },
          { t: 'code', carry: true, q: 'Stage 2. Two years on, it needs 32 TB, and to survive two disks failing at once. Keep the CPU, the memory, the SSD and the case, for £1,900 or less.',
            starter: P5_FAM1,
            rules: { max: 1900, pool: { usable: 32000, survive: 2 }, keep: ['cpu: am5-6', 'ram: ddr5-16', 'storage: nvme-500', 'case: server'] },
            nudge: 'Six disks in RAID 6 give four disks’ worth. Run it, and read what it says about SATA ports.',
            hint: 'Six lines of `storage: nas-8000` and `raid: 6`. The board has 4 SATA ports, so change to `board: am5-matx-srv`, which has 8 and still fits the case.',
            sol: P5_FAM2 },
          { t: 'code', carry: true, q: 'Stage 3. It moves into the study. Bring it to 31 dB or less flat out, keeping every part, adding only what it needs.',
            starter: P5_FAM2,
            rules: { quiet: 31, pool: { usable: 32000, survive: 2 }, keep: ['cpu: am5-6', 'board: am5-matx-srv', 'storage: nas-8000', 'case: server'] },
            nudge: 'The cooler in the CPU box is the loudest part. Check how tall a cooler the case takes.',
            hint: 'Add `cooler: tower`: 31 dB, and at 158 mm it fits the case’s 160.',
            sol: P5_FAM3,
            why: 'Six NAS disks in RAID 6: 32 TB, and any two can fail. It’s still only one copy of the family’s photos, though, which is what the next unit is about.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'pc18', title: 'Backups that work',
    lessons: [
      {
        id: 'pc18l1', title: 'Three, two, one', blurb: 'Copies, kinds of storage, and one somewhere else',
        steps: [
          { t: 'learn', h: 'A plan, written down',
            md: 'The checker also reads a backup plan: a `copy:` line for each copy of the data, starting with the one you work from. Each says where the copy is (`pc`, `server`, `usb` or `cloud`) and how often it’s brought up to date (`live`, `hourly`, `daily`, `weekly` or `monthly`).\n\nThis plan has two copies, and the checker has a lot to say about it.',
            code: `copy: pc, live\ncopy: usb, weekly` },
          { t: 'learn', h: 'The 3-2-1 rule',
            md: 'Keep three copies of anything that matters, on two different kinds of storage, with one somewhere else. Three, because two can fail together. Two kinds, because one kind can fail in the same way twice. One somewhere else, because a fire or a burglary takes everything in the building.\n\nA cloud backup counts as somewhere else by itself. The last two lines are the next lesson.',
            code: `copy: pc, live\ncopy: usb, weekly\ncopy: cloud, daily` },
          { t: 'choice', q: 'A laptop is backed up every night to two USB disks, and all three live in the same bag. Which part of 3-2-1 is missing?',
            opts: ['A copy kept somewhere else', 'A second kind of storage', 'A third copy of the data', 'Nothing: three copies are plenty'], a: 0,
            why: 'Three copies, and two kinds: the laptop and the USB disks. But if the bag is stolen, all three go with it.' },
          { t: 'learn', h: 'A mirror is one copy',
            md: 'RAID keeps a server running when a disk dies. It doesn’t keep a second copy of anything: a deleted file is deleted from every disk at once, and ransomware scrambles them all. However many disks it has, a pool is one copy.\n\nSo a server’s data counts once, as `copy: server, live`, and the backups come after it.',
            code: `copy: server, live\ncopy: usb, weekly` },
          { t: 'choice', q: 'Why does a server’s RAID 6 pool count as only one copy?',
            opts: ['A deletion or ransomware reaches every disk in it at once', 'RAID 6 keeps only half of the data on each disk', 'The disks in it are all made by the same firm', 'It needs a second server before it counts twice'], a: 0,
            why: 'The disks protect each other from wearing out, not from what people and programs do to the files.' },
          { t: 'code', q: 'The family’s photos live on the server. Write a plan that keeps to 3-2-1, starting from `copy: server, live`.',
            starter: `copy: server, live`,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1 } },
            nudge: 'Two more copies: one on another kind of storage, and one somewhere else. The cloud does both.',
            hint: 'Add `copy: usb, weekly` and `copy: cloud, daily`.',
            sol: P5_PLAN1 }
        ]
      },
      {
        id: 'pc18l2', title: 'Versions, and a restore you’ve tried', blurb: 'Getting back last week’s file, and proving that you can',
        steps: [
          { t: 'learn', h: 'A copy of a mistake',
            md: 'A backup that copies the files each night also copies yesterday’s mistake. Delete a folder on Monday, and on Monday night the backup deletes it too. Ransomware scrambles files, and the next backup faithfully copies the scrambled ones.\n\nA copy that keeps old versions holds on to each file as it was, for a month or more. Most cloud backups and backup programs can. Mark it with `versions`.',
            code: `copy: server, live\ncopy: usb, weekly\ncopy: cloud, daily, versions` },
          { t: 'learn', h: 'A disk that’s unplugged',
            md: 'Ransomware scrambles whatever it can reach, and that includes a backup disk left plugged in. A USB disk that’s plugged in only while the backup runs, and then put away, is out of its reach the rest of the time. Mark it with `offline`.',
            code: `copy: server, live\ncopy: usb, weekly, offline\ncopy: cloud, daily, versions` },
          { t: 'choice', q: 'Ransomware scrambles every file on a PC and on the USB disk plugged into it. Which copy can still bring the files back?',
            opts: ['A cloud backup that keeps old versions', 'The second disk in the PC’s mirror', 'The copy on the USB disk', 'The PC’s recycle bin'], a: 0,
            why: 'The cloud’s old versions are from before the attack. The mirror and the plugged-in disk were scrambled with everything else.' },
          { t: 'learn', h: 'Try the restore',
            md: 'A backup nobody has restored from is a hope, not a backup. Settings change, passwords are forgotten, and some backups turn out to have been empty for months.\n\nEvery few months, pick a file at random, get it back from the backup into another folder, and open it. Then record it in the plan: `restore: tested`.' },
          { t: 'order', norun: true, q: 'Put a restore test in order.',
            lines: ['Pick a file you’d miss, at random', 'Restore it into a different folder', 'Open it, and check it’s the version you wanted', 'Write down the date, and anything that went wrong'],
            why: 'Restoring into a different folder means a mistake can’t overwrite the real file. Writing it down means you know when the next one is due.' },
          { t: 'fix', q: 'Make this plan survive a mistake and ransomware: keep old versions on the cloud copy, keep the USB disk unplugged between backups, and record that a restore has been tried.',
            starter: P5_PLAN1,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1, versions: true, offline: true, restore: true } },
            nudge: 'Three changes: two words added to two lines, and one new line.',
            hint: '`copy: usb, weekly, offline`, `copy: cloud, daily, versions`, and a line saying `restore: tested`.',
            sol: P5_PLAN2 }
        ]
      },
      {
        id: 'pc18l3', title: 'Build: an office’s backups', blurb: 'Three stages: 3-2-1, a day at most, then ransomware', build: true,
        steps: [
          { t: 'learn', h: 'Files a business can’t lose',
            md: 'A small office keeps its accounts and its customers’ files on a server. Losing them could close the business, so the backups are planned in three stages, each guarding against something worse.\n\nYour plan carries over from each stage to the next.',
            code: `copy: server, live` },
          { t: 'code', q: 'Stage 1. The files live on the server. Plan 3-2-1, with a USB disk taken home each week.',
            starter: `copy: server, live`,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1 } },
            nudge: 'A disk that leaves the building is marked `offsite`.',
            hint: 'Add `copy: usb, weekly, offsite` and `copy: cloud, weekly`.',
            sol: P5_OFF1 },
          { t: 'code', carry: true, q: 'Stage 2. The office can lose no more than a day’s work, and a deleted file must be easy to get back. Keep 3-2-1.',
            starter: P5_OFF1,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1, versions: true, often: 'daily' } },
            nudge: 'One copy has to be updated daily or more often, and one has to keep old versions. The cloud copy can do both.',
            hint: 'Change the last line to `copy: cloud, daily, versions`.',
            sol: P5_OFF2 },
          { t: 'code', carry: true, q: 'Stage 3. Ransomware is the worry. Keep the USB disk unplugged between backups, and prove that a restore works.',
            starter: P5_OFF2,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1, versions: true, often: 'daily', offline: true, restore: true } },
            nudge: 'One word on the USB line, and one new line.',
            hint: '`copy: usb, weekly, offsite, offline`, and `restore: tested`.',
            sol: P5_OFF3,
            why: 'Three copies, two kinds of storage, one away from the building, old versions, a disk ransomware can’t reach, and a restore that’s been proved. That plan, not the RAID, is what saves an office.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'pc19', title: 'A host for virtual machines',
    lessons: [
      {
        id: 'pc19l1', title: 'Guests and what they need', blurb: 'Cores, memory and disk for each virtual machine',
        steps: [
          { t: 'learn', h: 'One box, several computers',
            md: 'A host runs virtual machines, called guests: a file server, a website, a desktop for testing, each a whole computer of its own. Each guest is given cores, memory and a disk, and they all come out of the host.\n\nThe checker reads a `guest:` line for each one: a name, then its cores, its memory and its disk.',
            code: P5_HOST + P5_G2 },
          { t: 'learn', h: 'Cores are shared, memory isn’t',
            md: 'Guests rarely all work at once, so handing out more cores in total than the CPU has threads is normal. No single guest can have more than the host, though.\n\nMemory is different. Each guest holds on to what it’s given, and the host needs about 4 GB of its own. Promise more than is fitted, and when it runs out, guests slow to a crawl or are stopped. Here the fourth guest is one too many.',
            code: P5_HOST + P5_G3 + `\nguest: spare, 2 cores, 8 GB, 100 GB` },
          { t: 'choice', q: 'A host has 32 GB of memory. Three guests want 8 GB each. Is that all right?',
            opts: ['Yes: 24 GB for the guests leaves enough for the host', 'No: a guest may have only 4 GB at most', 'No: the memory has to be split equally', 'Yes, and a fourth 8 GB guest would fit too'], a: 0,
            why: '24 GB, plus about 4 GB for the host, is 28 GB of the 32. A fourth guest would make 36, which is more than there is.' },
          { t: 'learn', h: 'Guests live on the SSD',
            md: 'A guest’s disk is a large file on the host. When several guests read and write at once, a hard disk can’t keep up, so their disks go on SSDs, and the host keeps about 100 GB for itself. The hard disks hold the data that the guests share.' },
          { t: 'choice', q: 'Why do the guests’ disks belong on an SSD?',
            opts: ['They all read and write at once, and a hard disk can’t keep up', 'A hard disk can only ever hold one guest', 'Guests can’t see a hard disk at all', 'An SSD makes every guest use less memory'], a: 0,
            why: 'A hard disk’s head can be in only one place at a time. Several guests asking at once each wait their turn.' },
          { t: 'code', q: 'Plan a host for the three guests below, with what each needs. It needs no graphics card, and £1,000 or less.',
            starter: P5_EMPTY + `\ncooler: ` + P5_G3,
            rules: { guests: 3, vm: true, gpu: 'none', max: 1000 },
            nudge: 'Add up the guests’ memory and disks first, and leave room for the host. The firmware needs a setting for guests to run.',
            hint: 'A list that works: `am5-8`, `am5-matx`, `ddr5-32`, `nvme-1000`, `450`, `matx`, `cooler: tower` and `virtualisation: on`. That comes to £715.',
            sol: P5_HOST + P5_G3 }
        ]
      },
      {
        id: 'pc19l2', title: 'ECC memory', blurb: 'Memory that corrects its own mistakes',
        steps: [
          { t: 'learn', h: 'One bit in a billion',
            md: 'Now and then a bit in memory flips, from cosmic rays or a tiny fault. On a desktop it might crash a program, once. On a server that writes files for years, it can quietly spoil one, and the spoilt file is then copied into every backup.\n\nECC memory keeps a few extra bits for every word, and corrects a flipped bit as it’s read. It needs a board that supports it, and the ordinary boards here don’t list it.',
            code: P5_ECC0.replace('ddr5-64', 'ddr5-64-ecc') },
          { t: 'learn', h: 'A server board',
            md: 'Boards made for servers support ECC, and usually have more SATA ports and a way to manage the server remotely, which Unit 20 explains. `am5-matx-srv` is one, and it fits the same Micro-ATX case.',
            code: P5_ECC1 },
          { t: 'choice', q: 'ECC memory is fitted to a board that doesn’t support it. What happens?',
            opts: ['It works, but no errors are corrected', 'The PC won’t start at all', 'It corrects errors, only more slowly', 'Half of the memory is switched off'], a: 0,
            why: 'The extra bits are simply ignored, so you’ve paid for protection you aren’t getting. That’s for ordinary, unbuffered ECC, the kind desktop boards take: registered server memory won’t fit them at all.' },
          { t: 'choice', q: 'Which machine gains most from ECC memory?',
            opts: ['A server that keeps the family’s files for years', 'A games PC that’s switched off every night', 'A laptop that’s used for email and the web', 'A PC that’s used only for playing films'], a: 0,
            why: 'The longer a machine runs, and the more it matters that what it stores is exactly right, the more ECC is worth.' },
          { t: 'fix', q: 'This host will hold files that matter. Give it ECC memory that works, keeping the CPU, the SSD and the guests.',
            starter: P5_ECC0,
            rules: { ecc: true, guests: 2, vm: true, keep: ['cpu: am5-8', 'storage: nvme-1000'] },
            nudge: 'Two parts change. Write `ram: ?` and `board: ?`, and look for ECC.',
            hint: 'Change to `board: am5-matx-srv` and `ram: ddr5-64-ecc`.',
            sol: P5_ECC1 }
        ]
      },
      {
        id: 'pc19l3', title: 'Build: a home lab host', blurb: 'Three stages: the guests, a pool, and trust', build: true,
        steps: [
          { t: 'learn', h: 'Four computers in one',
            md: 'A home lab runs a file server, a website, the home’s smart lights and a desktop for trying things out, all as guests on one host. It grows a pool for the files, and then becomes something you can trust with them.\n\nThree stages, and your list carries over.' },
          { t: 'code', q: 'Stage 1. Plan the host for the four guests below: 8 cores or more, no graphics card, for £1,100 or less.',
            starter: P5_EMPTY + `\ncooler: ` + P5_G4,
            rules: { guests: 4, vm: true, gpu: 'none', max: 1100, min: { cores: 8 } },
            nudge: 'The guests want 32 GB between them, and the host needs about 4 GB more.',
            hint: 'A list that works: `am5-8`, `am5-atx`, `ddr5-64`, `nvme-1000`, `450`, `atx`, `cooler: tower` and `virtualisation: on`. That comes to £865.',
            sol: P5_LAB1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a pool for the file server’s data: NAS disks in RAID 10, with 16 TB or more usable. Keep the CPU, the memory, the SSD and the case.',
            starter: P5_LAB1,
            rules: { pool: { level: '10', usable: 16000 }, guests: 4, vm: true, keep: ['cpu: am5-8', 'ram: ddr5-64', 'storage: nvme-1000', 'case: atx'] },
            nudge: 'RAID 10 gives half the space. The case has four bays.',
            hint: 'Four lines of `storage: nas-8000`, and `raid: 10`.',
            sol: P5_LAB2 },
          { t: 'code', carry: true, q: 'Stage 3. Make it trustworthy: ECC memory, remote management, and a UPS that can carry it. Keep the CPU, the SSD, the disks and the case.',
            starter: P5_LAB2,
            rules: { ecc: true, bmc: true, ups: true, pool: { level: '10', usable: 16000 }, guests: 4, vm: true, keep: ['cpu: am5-8', 'storage: nvme-1000', 'storage: nas-8000', 'case: atx'] },
            nudge: 'The server board brings ECC and remote management together, and it fits the case. Run the list to see what it draws.',
            hint: 'Change to `board: am5-matx-srv` and `ram: ddr5-64-ecc`, and add `ups: ups-600`.',
            sol: P5_LAB3,
            why: 'Four guests, a pool that survives a failed disk, memory that corrects itself, a UPS, and a way in when it won’t start. That’s a small version of what runs in every office’s server room.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'pc20', title: 'Running a server properly',
    lessons: [
      {
        id: 'pc20l1', title: 'Remote management', blurb: 'Reaching a server that won’t start',
        steps: [
          { t: 'learn', h: 'A small computer on the board',
            md: 'A server board has a second, tiny computer on it, with a network socket of its own: the BMC, often reached through IPMI or a web page. It runs whenever the server is plugged in, even switched off.\n\nFrom another computer, it can switch the server on and off, show its screen as it starts, change firmware settings and read every temperature and fan. A frozen server in the loft can be restarted from downstairs.',
            code: P5_LOFT.replace('am5-matx', 'am5-matx-srv') },
          { t: 'choice', q: 'A server in the loft has frozen. What does remote management let you do from downstairs?',
            opts: ['Restart it, and watch its screen as it starts', 'Fix the frozen program from inside the system', 'Copy its files while it stays frozen', 'Nothing: it only works while the server is fine'], a: 0,
            why: 'The BMC works below the system, so it can reset the machine and show the start-up screen, but it can’t reach inside a frozen program.' },
          { t: 'learn', h: 'Keep it off the internet',
            md: 'Remote management controls everything, and its software is updated less often than a system’s. Its socket belongs on the home or office network only, ideally on a network of its own, and never opened to the internet through the router.\n\nChange its default password the day it arrives.' },
          { t: 'choice', q: 'Where should a server’s remote management be reachable from?',
            opts: ['Only from inside the home or office network', 'Anywhere, so that it can be fixed on holiday', 'Only from the internet, through the router', 'From any device that knows its address'], a: 0,
            why: 'From outside, the safe way in is a VPN to the home network, and then the BMC from there. Opened to the internet, it’s an open door to the whole machine.' },
          { t: 'code', q: 'This server lives in the loft. Give it remote management, keeping the CPU, the memory, the disks, the pool and the case.',
            starter: P5_LOFT,
            rules: { bmc: true, pool: { level: '5' }, keep: ['cpu: am5-6', 'ram: ddr5-16', 'storage: nas-8000', 'case: server'] },
            nudge: 'Remote management comes with the board. Write `board: ?`.',
            hint: 'Change to `board: am5-matx-srv`.',
            sol: P5_LOFT.replace('am5-matx', 'am5-matx-srv') }
        ]
      },
      {
        id: 'pc20l2', title: 'Where it lives', blurb: 'A rack, a cupboard, or the study',
        steps: [
          { t: 'learn', h: 'Rack cases are loud',
            md: 'A rack case is wide and flat, made to slide into a cabinet with others. Being only two units high, it has small fans that spin fast, and they’re loud: fine in a garage or a server room, but not in a home.\n\nIts cooler has to be low as well.',
            code: P5_RACK },
          { t: 'learn', h: 'Heat in a cupboard',
            md: 'A cupboard is quiet, and it traps heat. Hard disks are happiest between about 25 and 45 °C, and they wear faster above that. Leave a gap behind the server, and a vent or a gap under the door so warm air can leave.\n\nThe server’s own tools, or its remote management, show each disk’s temperature. Check them in the first warm week.' },
          { t: 'choice', q: 'A server in a closed cupboard runs its disks at 55 °C. What helps most?',
            opts: ['A vent or a gap so that warm air can leave', 'Faster disks with a bigger cache', 'A bigger power supply with more headroom', 'Switching off the server’s screen output'], a: 0,
            why: 'The fans can only move the air that’s there. In a sealed cupboard it just gets warmer, so the heat needs a way out.' },
          { t: 'learn', h: 'A plan for looking after it',
            md: 'A server runs for years, so its care is written down. Monthly: check the disks’ health and the pool, and install updates. Every few months: test a restore. Yearly: clean out the dust, and test the UPS battery, which wears out in three to five years.\n\nWhen a disk fails, there’s an order to follow.' },
          { t: 'order', norun: true, q: 'A disk in a RAID 6 pool has failed. Put what to do in order.',
            lines: ['Check that the backups are up to date', 'Replace the disk with one the same size or bigger', 'Watch the rebuild until it finishes', 'Check the pool, and write down what happened'],
            why: 'A rebuild works every disk hard, so the backups come first, while the pool still has its spare. Then replace, rebuild, and record it.' },
          { t: 'fix', q: 'This server is moving from the garage rack into the study. Bring it to 31 dB or less flat out, keeping the board, the memory, the disks and the pool.',
            starter: P5_RACK,
            rules: { quiet: 31, pool: { level: '5' }, keep: ['board: am5-matx-srv', 'ram: ddr5-32-ecc', 'storage: nas-8000'] },
            nudge: 'The case’s fans are the loudest part, and the low cooler isn’t quiet either. A tower case has room for four disks and more.',
            hint: 'Change to `case: tower-8` and `cooler: tower`.',
            sol: P5_RACK.replace('case: rack-2u\ncooler: lowprofile', 'case: tower-8\ncooler: tower') }
        ]
      },
      {
        id: 'pc20l3', title: 'Build: a server for a small office', blurb: 'Three stages: the server, its guests, and its backups', build: true,
        steps: [
          { t: 'learn', h: 'Everything from this level',
            md: 'A small office needs one server: its files on a pool that survives two failed disks, memory that corrects itself, a way in when it won’t start, two virtual machines, power that survives a cut, and backups that would survive a fire or ransomware.\n\nThree stages, and your list carries over from each to the next.',
            code: `raid: ?` },
          { t: 'code', q: 'Stage 1. The server: 24 TB or more that survives two disks failing, on NAS disks, ECC memory, remote management, an SSD to start from and no graphics card, in the six-bay server case, for £2,000 or less.',
            starter: P5_EMPTY + `\nstorage: \nstorage: \nstorage: \nstorage: \nstorage: \nraid: `,
            rules: { max: 2000, gpu: 'none', ssd: true, ecc: true, bmc: true, pool: { usable: 24000, survive: 2 } },
            nudge: 'Five 8 TB NAS disks in RAID 6. The server board brings ECC, remote management and the SATA ports.',
            hint: 'A list that works: `am5-6`, `am5-matx-srv`, `ddr5-32-ecc`, `nvme-500`, five lines of `nas-8000`, `450`, `case: server` and `raid: 6`. That comes to £1,740.',
            sol: P5_OFC1 },
          { t: 'code', carry: true, q: 'Stage 2. It also runs two guests: `guest: accounts, 2 cores, 8 GB, 100 GB` and `guest: printing, 1 core, 2 GB, 20 GB`. Switch on what they need, and add a UPS that can carry the server. Keep every part.',
            starter: P5_OFC1,
            rules: { guests: 2, vm: true, ups: true, ecc: true, bmc: true, pool: { usable: 24000, survive: 2 }, keep: ['cpu: am5-6', 'board: am5-matx-srv', 'ram: ddr5-32-ecc', 'storage: nvme-500', 'storage: nas-8000', 'case: server'] },
            nudge: 'Two guest lines, one firmware setting, and the smallest UPS that covers what it draws.',
            hint: 'Add the two `guest:` lines, `virtualisation: on`, and `ups: ups-600`, which gives 360 W for the 140 W it draws.',
            sol: P5_OFC2 },
          { t: 'code', carry: true, q: 'Stage 3. Add its backup plan under the parts, starting with `copy: server, live`: 3-2-1, no backup more than a day old, old versions, a USB disk kept off-site and unplugged between backups, and a restore that’s been tried.',
            starter: P5_OFC2,
            rules: { plan: { copies: 3, kinds: 2, offsite: 1, versions: true, often: 'daily', offline: true, restore: true }, guests: 2, vm: true, ups: true, ecc: true, bmc: true, pool: { usable: 24000, survive: 2 } },
            nudge: 'The server is the first copy. The cloud can be the daily one with versions, and the USB disk the one that goes home.',
            hint: 'Add `copy: server, live`, `copy: usb, weekly, offsite, offline`, `copy: cloud, daily, versions` and `restore: tested`.',
            sol: P5_OFC3,
            why: 'That completes Level 5, and the PC hardware course. You can plan a computer for any job, from a quiet desk PC to a server an office can trust: its disks, its memory, its guests, its power and its backups, and the care it needs for years to come.' }
        ]
      }
    ]
  }
);
