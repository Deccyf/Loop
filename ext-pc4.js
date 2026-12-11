/* PC hardware, Level 4 (units 13 to 16): the firmware's settings (memory profiles, the TPM, Secure Boot, virtualisation and firmware
   updates), what a PC costs to run and how to keep it going through a power cut, a PC for running AI models at home, and passing a PC
   on safely, ending with planning from someone else's wishes.
   The parts checker gained firmware settings written like parts (expo: on), a UPS, each graphics card's memory and a 24 GB card for
   AI work, a 96 GB memory kit, and a 16-core CPU newer than the boards' firmware, for this level. */
var P4_DEV = `cpu: am5-8\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-2000\npsu: 550\ncase: atx\ncooler: tower`;
var P4_WS1 = `cpu: am5-16\nboard: am5-matx\nram: ddr5-64\nstorage: nvme-2000\npsu: 450\ncase: matx\ncooler: tower\nfirmware: updated`;
var P4_WS2 = P4_WS1 + `\nexpo: on\ntpm: on\nsecureboot: on\nvirtualisation: on`;
var P4_WS3 = P4_WS2.replace('case: matx\ncooler: tower', 'case: atx\ncooler: quiet');
var P4_SRV = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-4000\nstorage: hdd-4000\npsu: 450\ncase: matx`;
var P4_NAS1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-8000\nstorage: hdd-8000\npsu: 450\ncase: matx`;
var P4_NAS2 = P4_NAS1 + `\nups: ups-600`;
var P4_NAS3 = P4_NAS2 + `\nvirtualisation: on`;
var P4_GAME = `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: atx\ncooler: tower`;
var P4_AI = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: matx`;
var P4_AI24 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: ai-24\nstorage: nvme-2000\npsu: 850\ncase: matx`;
var P4_BOX1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: entry\nstorage: nvme-1000\npsu: 450\ncase: matx`;
var P4_BOX2 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: ai-24\nstorage: nvme-1000\nstorage: nvme-2000\npsu: 850\ncase: matx`;
var P4_BOX3 = P4_BOX2.replace('case: matx', 'case: silent');
var P4_OLD = `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: sata-1000\nstorage: hdd-4000\npsu: 450\ncase: matx`;
var P4_GRAN = `cpu: am5-6\nboard: am5-matx-wifi\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: quiet\ntpm: on\nsecureboot: on`;
var P4_LAB1 = `cpu: am5-8\nboard: am5-matx\nram: ddr5-64\nstorage: nvme-1000\nstorage: hdd-4000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: tower`;
var P4_LAB2 = P4_LAB1.replace('psu: 450', 'gpu: mid\npsu: 650');
var P4_LAB3 = P4_LAB2 + `\nups: ups-1000\nexpo: on\nvirtualisation: on`;
var P4_EMPTY = `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: `;
COURSE_PC.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'pc13', title: 'Firmware settings',
    lessons: [
      {
        id: 'pc13l1', title: 'Before the system starts', blurb: 'The firmware, and memory at its rated speed',
        steps: [
          { t: 'learn', h: 'The first thing that runs',
            md: 'Before Windows or Linux starts, the board’s own software runs: the firmware, called UEFI, though many people still say BIOS. It checks the parts, sets them up, and then starts the system from a drive. Press Delete or F2 as the PC starts, and its settings open.\n\nThe checker reads firmware settings written like parts, a setting on each line. Once a list has one, the report ends with what the firmware is doing.',
            code: P4_DEV + `\nexpo: off` },
          { t: 'learn', h: 'Memory runs slowly until you ask',
            md: 'A DDR5 kit sold as 6000 MT/s usually runs at 4800 until you tell the firmware to use its faster settings. Those settings are stored on the memory itself as a profile: EXPO on AMD boards, XMP on Intel ones. The checker takes either name.\n\nThe profile was tested by the memory’s maker, so turning it on is one switch, not guesswork. It does run the memory beyond what the CPU’s maker promises, which is why it starts off.',
            code: P4_DEV + `\nexpo: on` },
          { t: 'choice', q: 'A new PC’s memory is sold as DDR5-6000, and the system says it runs at 4800 MT/s. Why?',
            opts: ['Its EXPO or XMP profile hasn’t been turned on', 'The memory is faulty and should go back', 'The system is reading the speed wrongly', 'DDR5 runs slower until it has warmed up'], a: 0,
            why: 'Every kit starts at the safe standard speed. The rated speed is in its profile, and the firmware only uses the profile when it’s switched on.' },
          { t: 'learn', h: 'If it doesn’t start',
            md: 'After a memory setting changes, the next start can show a black screen for a minute or more while the board tests the memory at its new speed. That’s normal, so wait.\n\nIf it never starts, the firmware can be put back to how it left the factory: most boards have a Clear CMOS button or two pins to join, and the manual shows where. Then change one setting at a time.' },
          { t: 'choice', q: 'After turning EXPO on, a new PC shows a black screen for about a minute, then starts normally. What happened?',
            opts: ['The board tested the memory at its new speed', 'The memory failed, and the board fixed it', 'The firmware reset itself to its first settings', 'The graphics card was waiting for a driver'], a: 0,
            why: 'Memory training runs after a memory setting changes, and it can take a minute or two. Once it passes, later starts are quick again.' },
          { t: 'fix', q: 'This workstation’s memory runs at 4800 MT/s. Make it run at its rated speed, keeping every part.',
            starter: P4_DEV + `\nexpo: off`,
            rules: { expo: true, keep: ['cpu: am5-8', 'board: am5-atx', 'ram: ddr5-64'] },
            nudge: 'Run the list and read the Firmware settings at the bottom. One line changes.',
            hint: 'Change the last line to `expo: on`.',
            sol: P4_DEV + `\nexpo: on` }
        ]
      },
      {
        id: 'pc13l2', title: 'Windows 11 and virtual machines', blurb: 'The TPM, Secure Boot and virtualisation',
        steps: [
          { t: 'learn', h: 'What Windows 11 checks for',
            md: 'Windows 11 looks for two firmware features. It won’t install without the TPM 2.0, a small safe for keys used for disk encryption and signing in. On most modern PCs it’s part of the CPU, called fTPM on AMD and PTT on Intel.\n\nThe other is Secure Boot: the firmware will only start software signed with a trusted key, so nothing can slip in underneath the system before it loads. It’s the same idea as checking a download’s signature, done at every start. Windows needs a PC that can do it, it should be switched on, and some games refuse to run without it.',
            code: P4_DEV + `\ntpm: on\nsecureboot: off` },
          { t: 'choice', q: 'What does Secure Boot do?',
            opts: ['Starts only start-up software with a trusted signature', 'Encrypts the whole drive while the PC is off', 'Asks for a password before the system starts', 'Blocks every USB stick until it has been checked'], a: 0,
            why: 'Each piece of start-up software is checked against trusted keys before it runs. Encryption is BitLocker’s job, with its keys kept in the TPM.' },
          { t: 'learn', h: 'Virtual machines',
            md: 'A virtual machine is a whole computer run as a program: a second system in a window. The CPU has circuits that make this fast, and some boards leave them switched off. The setting is called SVM on AMD and VT-x on Intel.\n\nWindows needs it on for WSL 2, Linux inside Windows, and for Docker. The checker calls it `virtualisation`.',
            code: P4_DEV + `\nvirtualisation: on` },
          { t: 'choice', q: 'WSL 2 refuses to start, saying virtualisation isn’t enabled. Where is that fixed?',
            opts: ['In the firmware’s settings, where SVM or VT-x is turned on', 'In Windows Update, by installing the latest updates', 'In the graphics card’s own settings app', 'Nowhere: this CPU can’t run virtual machines'], a: 0,
            why: 'Almost every modern CPU can do it, but the switch is in the firmware, so no setting in Windows reaches it.' },
          { t: 'blank', q: 'Complete the settings for Windows 11', code: `tpm: on\n___: on`, gaps: ['secureboot'],
            opts: ['secureboot', 'expo', 'virtualisation', 'firmware'],
            why: 'Windows 11 needs the TPM, and Secure Boot belongs with it. The memory profile and virtualisation are good to have, but they’re nothing to do with Windows 11.' },
          { t: 'fix', q: 'Set this developer’s workstation up for Windows 11 and for virtual machines, with its memory at its rated speed. Keep every part.',
            starter: P4_DEV,
            rules: { win11: true, vm: true, expo: true, keep: ['cpu: am5-8', 'board: am5-atx', 'ram: ddr5-64', 'storage: nvme-2000'] },
            nudge: 'Add a setting on each line under the parts. The Firmware settings in the report say what’s still off.',
            hint: 'Add four lines: `expo: on`, `tpm: on`, `secureboot: on` and `virtualisation: on`.',
            sol: P4_DEV + `\nexpo: on\ntpm: on\nsecureboot: on\nvirtualisation: on` }
        ]
      },
      {
        id: 'pc13l3', title: 'Build: first start', blurb: 'Three stages: the newest chip, its settings, and a quiet desk', build: true,
        steps: [
          { t: 'learn', h: 'A newer CPU than the board',
            md: 'A board’s firmware only knows the CPUs that existed when it was written. Fit a newer chip, and the PC may not start at all, though both parts use the same socket. The fix is a firmware update, and many boards have a flashback button that installs one from a USB stick with no CPU fitted.\n\nThis build plans a workstation around the newest 16-core chip, sets it up, and then makes it quiet. Your list carries over from each stage to the next.',
            code: `cpu: am5-16\nboard: am5-matx\nram: ddr5-64\nstorage: nvme-2000\npsu: 450\ncase: matx\ncooler: tower` },
          { t: 'code', q: 'Stage 1. Plan a workstation with 16 cores, 64 GB of memory and 2 TB of storage, with no graphics card, for £1,300 or less. Make sure it will start.',
            starter: P4_EMPTY + `\ncooler: `,
            rules: { max: 1300, gpu: 'none', min: { cores: 16, ram: 64, storage: 2000 } },
            nudge: 'Only one CPU has 16 cores, and it gives off 170 W. Run the list, and read the cross about the firmware.',
            hint: 'A list that works: `am5-16`, `am5-matx`, `ddr5-64`, `nvme-2000`, `450`, `matx` and `tower`, and a line saying `firmware: updated`. That comes to £1,180.',
            sol: P4_WS1 },
          { t: 'code', carry: true, q: 'Stage 2. Set it up: memory at its rated speed, ready for Windows 11, and virtual machines on.',
            starter: P4_WS1,
            rules: { expo: true, win11: true, vm: true, min: { cores: 16, ram: 64 } },
            nudge: 'Four settings, each on a line of its own.',
            hint: 'Add `expo: on`, `tpm: on`, `secureboot: on` and `virtualisation: on`.',
            sol: P4_WS2 },
          { t: 'code', carry: true, q: 'Stage 3. It sits on a desk in a quiet office. Bring it to 25 dB or less flat out, keeping the CPU, the board, the memory and the drive, for £1,300 or less.',
            starter: P4_WS2,
            rules: { quiet: 25, max: 1300, expo: true, win11: true, vm: true, keep: ['cpu: am5-16', 'board: am5-matx', 'ram: ddr5-64', 'storage: nvme-2000'] },
            nudge: 'With no graphics card, the cooler is the loudest part. The quiet one is tall: check what the case says.',
            hint: 'Change to `cooler: quiet`, rated for 220 W, and to `case: atx`, which has room for its 165 mm. That comes to £1,240.',
            sol: P4_WS3,
            why: 'Firmware updated before the first start, the settings a developer needs, and a desk that stays quiet. Next time a new PC refuses to start with every part checked, the firmware is the first place to look.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'pc14', title: 'Power: bills and cuts',
    lessons: [
      {
        id: 'pc14l1', title: 'What it costs to run', blurb: 'Watts, kilowatt-hours, and a year of being on',
        steps: [
          { t: 'learn', h: 'Watts and kilowatt-hours',
            md: 'Electricity is billed in kilowatt-hours, kWh: 1,000 watts for an hour. Your bill shows what you pay for each one, and in the UK at the end of 2026 it’s about 26p.\n\nA year has 8,760 hours. So every watt a machine draws all year round is about 8.8 kWh, which at 26p is about £2.30. For an always-on machine, the idle figure is the one that counts.',
            code: P4_SRV },
          { t: 'choice', q: 'A home server idles at 50 W, all day, every day. At 26p a kWh, about what does it cost to run for a year?',
            opts: ['About £115', 'About £11', 'About £1,150', 'About £50'], a: 0,
            why: '50 W for 8,760 hours is 438 kWh, and 438 times 26p is about £114. Or: 50 watts at about £2.30 each.' },
          { t: 'learn', h: 'Where the idle watts go',
            md: 'At idle, a graphics card still draws 8 to 20 W doing nothing, each hard disk about 5 W while it spins, and a bigger CPU more than a small one.\n\nSo an always-on machine leaves out the graphics card, uses a CPU with graphics built in, and has as few disks as the data needs. Two large disks beat four small ones.',
            code: P4_SRV + `\ngpu: entry` },
          { t: 'choice', q: 'Which change saves the most power on an always-on server with a graphics card and four 4 TB disks?',
            opts: ['Taking out the graphics card it doesn’t need', 'Using a smaller power supply of the same make', 'Running the fans more slowly at night', 'Switching the monitor off when it’s not used'], a: 0,
            why: 'A card can draw over 10 W around the clock. A server needs no monitor, and a smaller supply saves little. Replacing four disks with two larger ones is the next biggest saving.' },
          { t: 'code', q: 'Plan an always-on home server: two 4 TB hard disks as a mirror, an SSD to start from, no graphics card, 40 W or less at idle, for £700 or less.',
            starter: P4_EMPTY + `\nstorage: \nstorage: `,
            rules: { max: 700, gpu: 'none', mirror: 4000, ssd: true, idle: 40 },
            nudge: 'The CPU needs graphics built in. Each hard disk adds about 5 W at idle, and a cooler CPU idles lower.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-500`, two lines of `hdd-4000`, `450` and `matx`. It idles at about 40 W, for £665.',
            sol: P4_SRV }
        ]
      },
      {
        id: 'pc14l2', title: 'When the power cuts', blurb: 'A UPS, and shutting down in time',
        steps: [
          { t: 'learn', h: 'A battery in between',
            md: 'A power cut stops a PC mid-write, and that’s how files and whole drives get damaged. A UPS, an uninterruptible power supply, sits between the wall and the PC. When the power goes, its battery carries on for a few minutes: long enough to save work and shut down cleanly.\n\nA UPS is labelled in VA and in W. Compare the watts with what the PC draws flat out, and leave room to spare.',
            code: `ups: ?` },
          { t: 'choice', q: 'A UPS is labelled 1000 VA and 600 W. A PC draws about 450 W flat out. Is the UPS big enough?',
            opts: ['Yes: compare watts with watts, and 600 covers 450', 'No: its VA figure has to be twice the PC’s draw', 'No: a UPS must be twice the power supply’s size', 'Yes, but only while the PC is idling'], a: 0,
            why: 'The watts are what count. 600 W carries a 450 W load, with a margin for the monitor or a busier moment.' },
          { t: 'learn', h: 'Shutting down by itself',
            md: 'A few minutes of battery is no use if nobody’s there. A USB cable from the UPS tells the PC how much charge is left, and the system shuts itself down before it runs out. Windows does this by itself, and on Linux a program called NUT does it.\n\nThe heavier the load, the shorter the time: a UPS that lasts 20 minutes with an idle PC may manage 5 with a busy one.' },
          { t: 'choice', q: 'The same UPS carries a PC drawing 100 W, and later the same PC drawing 300 W. What happens to how long it lasts?',
            opts: ['It lasts a good deal less', 'It lasts exactly as long', 'It lasts a little longer', 'It can’t carry the higher load at all'], a: 0,
            why: 'The battery holds a fixed amount of energy, and three times the draw uses it at least three times as fast. A bigger UPS buys more minutes.' },
          { t: 'fix', q: 'This gaming PC’s owner keeps losing work in power cuts. Add the smallest UPS that can carry it flat out, keeping every part.',
            starter: P4_GAME,
            rules: { ups: true, keep: ['cpu: am5-8', 'board: am5-atx', 'gpu: mid', 'psu: 650', 'case: atx'] }, must: [[/ups\s*:\s*ups-1000/, 'That works, but a smaller UPS would carry it too. Pick the smallest whose watts cover what the PC draws.']],
            nudge: 'Run the list to see what it draws flat out, then write `ups: ?` to see the choices.',
            hint: 'It draws about 400 W. The 600 VA model gives only 360 W, so add `ups: ups-1000`.',
            sol: P4_GAME + `\nups: ups-1000` }
        ]
      },
      {
        id: 'pc14l3', title: 'Build: a server that stays up', blurb: 'Three stages: cheap to run, safe in a cut, and ready for more', build: true,
        steps: [
          { t: 'learn', h: 'On all day, every day',
            md: 'A home server holds the family’s photos and backups, and it’s on all the time. So it has to be cheap to run, it mustn’t be harmed by a power cut, and it should have room for the next job.\n\nIt’s planned in three stages, and your list carries over from each to the next.',
            code: P4_SRV },
          { t: 'code', q: 'Stage 1. Plan it: two 8 TB hard disks as a mirror, an SSD to start from, no graphics card, 40 W or less at idle, for £800 or less.',
            starter: P4_EMPTY + `\nstorage: \nstorage: `,
            rules: { max: 800, gpu: 'none', mirror: 8000, ssd: true, idle: 40 },
            nudge: 'Large disks cost more, so save elsewhere: the six-core chip and the boxed cooler.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-500`, two lines of `hdd-8000`, `450` and `matx`. That comes to £795.',
            sol: P4_NAS1 },
          { t: 'code', carry: true, q: 'Stage 2. Keep it safe in a power cut: add a UPS that can carry it, keeping every part, for £900 or less in total.',
            starter: P4_NAS1,
            rules: { ups: true, max: 900, mirror: 8000, idle: 40, keep: ['cpu: am5-6', 'board: am5-matx', 'storage: hdd-8000', 'case: matx'] },
            nudge: 'A server with no graphics card draws little. The smallest UPS may do.',
            hint: 'Add `ups: ups-600`. The server draws about 140 W flat out, well inside its 360 W.',
            sol: P4_NAS2 },
          { t: 'code', carry: true, q: 'Stage 3. It will also run a small virtual machine for the home’s smart lights. Switch on what that needs, keeping every part.',
            starter: P4_NAS2,
            rules: { vm: true, ups: true, mirror: 8000, idle: 40, keep: ['cpu: am5-6', 'board: am5-matx', 'storage: hdd-8000', 'ups: ups-600'] },
            nudge: 'It’s one setting in the firmware.',
            hint: 'Add `virtualisation: on`.',
            sol: P4_NAS3,
            why: 'About £90 a year to run at 26p a kWh, safe through a cut, and room for another job without another box. A server is judged by the years it runs quietly, not by how fast it is.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'pc15', title: 'A PC for AI at home',
    lessons: [
      {
        id: 'pc15l1', title: 'What decides which models run', blurb: 'Graphics memory, and how big a model is',
        steps: [
          { t: 'learn', h: 'The model has to fit',
            md: 'An AI model you run at home is a large file of numbers, its weights. To answer quickly, all of them have to fit in the graphics card’s own memory, its VRAM. If they don’t fit, the rest goes to the system’s memory, and answers come many times more slowly.\n\nSo for AI, the first number on a graphics card is its memory, not its speed. The cards now show it.',
            code: `gpu: ?` },
          { t: 'learn', h: 'Counting the gigabytes',
            md: 'A model’s size is given in billions of parameters, written 8B or 14B. At home the weights are usually squeezed to 4 bits each, which is called quantising, so each billion parameters takes about half a gigabyte. Add a gigabyte or two for the conversation the model is holding.\n\nRoughly, at 4 bits: an 8B model needs 5 to 6 GB, a 14B model 9 to 10 GB, a 32B model about 20 GB, and a 70B model about 40 GB.' },
          { t: 'choice', q: 'About how much graphics memory does a 14B model need, at 4 bits?',
            opts: ['About 9 GB', 'About 2 GB', 'About 28 GB', 'About 56 GB'], a: 0,
            why: '14 billion parameters at half a byte each is 7 GB, and the conversation adds a gigabyte or two. 28 GB would be the same model at 16 bits.' },
          { t: 'learn', h: 'Memory first, then speed',
            md: 'Once a model fits, the card’s speed decides how fast the words come. But a fast card that can’t hold the model loses to a slower one that can.\n\nA PC with no graphics card can still run small models on its CPU and system memory, slowly. That’s a fine way to start, and to find out which size you actually need.' },
          { t: 'choice', q: 'For a 14B model at 4 bits, which card is the better buy?',
            opts: ['A slower card with 12 GB', 'A faster card with 8 GB', 'Either: speed makes up for memory', 'Neither: 14B models need a server'], a: 0,
            why: 'The model needs about 9 GB. On the 8 GB card part of it spills into system memory, and the faster chip spends its time waiting.' },
          { t: 'code', q: 'Plan a PC that runs 14B models at 4 bits: a graphics card with 12 GB or more, 32 GB of memory and 2 TB of storage for the model files, for £1,200 or less.',
            starter: P4_EMPTY + `\ngpu: `,
            rules: { max: 1200, vram: 12, min: { ram: 32, storage: 2000 } },
            nudge: 'Write `gpu: ?` to see each card’s memory. Then check the plugs the card needs against the power supply.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-32`, `mid`, `nvme-2000`, `650` and `matx`. That comes to £1,130.',
            sol: P4_AI }
        ]
      },
      {
        id: 'pc15l2', title: 'Bigger models', blurb: '24 GB, and the power to feed it',
        steps: [
          { t: 'learn', h: 'A 24 GB card',
            md: 'A card with 24 GB holds a 32B model at 4 bits with room for a long conversation, and that’s a big step up in how well a model reasons. Cards like this draw a lot of power, and many use the newer 12V-2x6 plug.\n\nSupplies built to the ATX 3.0 or 3.1 standards have that plug, and older ones usually don’t, so moving up to one usually means a new power supply as well.',
            code: P4_AI.replace('gpu: mid', 'gpu: ai-24') },
          { t: 'choice', q: 'A new 24 GB card has a 12V-2x6 power plug. What does the power supply need?',
            opts: ['That plug, which ATX 3.1 supplies have, and the watts', 'Only enough watts: the plug can be adapted', 'Nothing new: any 650 W supply will do', 'A second power supply, just for the card'], a: 0,
            why: 'Both matter: the plug, and enough watts with headroom. Adapters on high-power cards have melted, so use a supply made for the card.' },
          { t: 'learn', h: 'System memory still counts',
            md: 'A model that doesn’t fit in the card can still run, with part of it held in system memory: much more slowly, but it works. With 64 or 96 GB of memory, a PC can try models bigger than its card.\n\nModel files are big too, from 5 GB to over 40 GB each, so plan the storage for a shelf of them.' },
          { t: 'choice', q: 'A 70B model needs about 40 GB at 4 bits, and the card has 24 GB. What happens?',
            opts: ['It runs, with the rest in system memory, but slowly', 'It won’t start, because the card is too small', 'It runs at full speed, as the card shares the work', 'The model shrinks itself to fit the card'], a: 0,
            why: 'The tools that run models split them between the card and the system’s memory. The part in system memory sets the pace, so it works, slowly.' },
          { t: 'fix', q: 'This AI PC’s owner wants 32B models. Give it a card with 24 GB, keeping the CPU, the board, the memory, the storage and the case.',
            starter: P4_AI,
            rules: { vram: 24, keep: ['cpu: am5-6', 'board: am5-matx', 'ram: ddr5-32', 'storage: nvme-2000', 'case: matx'] },
            nudge: 'Swap the card and run the list. Read what it says about the power supply’s plugs.',
            hint: 'Change to `gpu: ai-24`, and to `psu: 850`, the ATX 3.1 supply with the 12V-2x6 plug.',
            sol: P4_AI24 }
        ]
      },
      {
        id: 'pc15l3', title: 'Build: an AI box', blurb: 'Three stages: start small, grow, and quieten it', build: true,
        steps: [
          { t: 'learn', h: 'Start with what you need',
            md: 'The way to buy for AI at home is to start with a card that runs the small models, find out what you use, and then move up. A board and a case chosen well on day one keep that upgrade simple.\n\nIt’s built in three stages, and your list carries over from each to the next.',
            code: `gpu: ?` },
          { t: 'code', q: 'Stage 1. Start small: a PC that runs 8B models at 4 bits, with 32 GB of memory and 1 TB of storage, for £900 or less.',
            starter: P4_EMPTY + `\ngpu: `,
            rules: { max: 900, vram: 8, min: { ram: 32, storage: 1000 } },
            nudge: 'An 8B model needs 5 to 6 GB. The cheapest card has 8.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-32`, `entry`, `nvme-1000`, `450` and `matx`. That comes to £840.',
            sol: P4_BOX1 },
          { t: 'code', carry: true, q: 'Stage 2. A year on, it’s used every day. Move up to 32B models with a 24 GB card, and add a 2 TB drive for more models, keeping the CPU, the board, the memory, the first drive and the case.',
            starter: P4_BOX1,
            rules: { vram: 24, min: { storage: 3000 }, keep: ['cpu: am5-6', 'board: am5-matx', 'ram: ddr5-32', 'storage: nvme-1000', 'case: matx'] },
            nudge: 'The card brings a new plug with it. The board has a second M.2 slot for the drive.',
            hint: 'Change to `gpu: ai-24` and `psu: 850`, and add a line saying `storage: nvme-2000`.',
            sol: P4_BOX2 },
          { t: 'code', carry: true, q: 'Stage 3. It runs all day in the study, and it’s loud. Bring it to 35 dB or less flat out, keeping the 24 GB card and every other part except the case.',
            starter: P4_BOX2,
            rules: { quiet: 35, vram: 24, keep: ['cpu: am5-6', 'board: am5-matx', 'ram: ddr5-32', 'gpu: ai-24', 'storage: nvme-1000', 'storage: nvme-2000', 'psu: 850'] },
            nudge: 'The card is the loudest part, and it’s staying. One case takes a few decibels off whatever is inside.',
            hint: 'Change to `case: silent`. It takes 3 dB off, and it has room for the 320 mm card.',
            sol: P4_BOX3,
            why: 'Small first, then the card that the work turned out to need, and then the room it lives in. The board and the memory from day one never changed.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'pc16', title: 'Planning for someone else',
    lessons: [
      {
        id: 'pc16l1', title: 'Passing a PC on', blurb: 'Deleting isn’t erasing',
        steps: [
          { t: 'learn', h: 'Deleted files are still there',
            md: 'Deleting a file, or even a quick format, only removes the name. The data can stay on the drive until something writes over it, and free tools can often read it back.\n\nOn a hard disk, writing over everything once is enough. On an SSD it isn’t: the drive keeps spare space you can’t write to. An SSD is wiped with its own secure erase, from the board’s firmware or the drive maker’s tool, which clears every cell at once.' },
          { t: 'choice', q: 'What’s the right way to wipe an SSD before giving it away?',
            opts: ['The drive’s own secure erase command', 'Deleting every file, then emptying the bin', 'A quick format from the system’s disk tool', 'Writing over the whole drive with zeros once'], a: 0,
            why: 'Only the drive itself can reach its spare cells. Deleting and quick formats leave the data in place, and writing zeros misses what the drive keeps hidden.' },
          { t: 'learn', h: 'Encryption makes it easy',
            md: 'If the drive was encrypted, with BitLocker on Windows or FileVault on a Mac, everything on it is unreadable without the key, so a wipe that destroys the key leaves nothing to read. On Windows, Reset this PC, with Remove everything and Clean data, erases the drive so that recovery is much more difficult.\n\nBefore wiping, sign out of accounts that count devices, such as a music service. Note that Windows’ licence usually belongs to the board, so it stays with the PC.' },
          { t: 'order', norun: true, q: 'Put the steps for passing on a PC in order.',
            lines: ['Back up everything you want to keep, and check the backup', 'Sign out of accounts that count devices', 'Wipe the drive the right way for its kind', 'Install a fresh system, or leave it blank'],
            why: 'The backup has to be proved before anything is wiped. Signing out needs the old system running, and the wipe comes last before a fresh start.' },
          { t: 'code', q: 'The old PC goes to a student, and its two old drives stay with the owner. Give it a new NVMe drive of 1 TB or more instead, keeping the CPU, the board, the memory, the card, the supply and the case.',
            starter: P4_OLD,
            rules: { min: { storage: 1000 }, keep: ['cpu: am4-6', 'board: am4-matx', 'ram: ddr4-16', 'gpu: entry', 'psu: 450', 'case: matx'] },
            must: [[/^(?![\s\S]*(sata-1000|hdd-4000))/, 'Take both old drives out of the list: they stay with the owner.'], [/nvme-/, 'Add a new NVMe drive: `storage: nvme-1000`.']],
            nudge: 'Remove the two storage lines, and add one for an NVMe drive. Keeping the old drives is the surest wipe of all.',
            hint: 'Replace the two storage lines with `storage: nvme-1000`. The board has one M.2 slot, which is all it needs.',
            sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: nvme-1000\npsu: 450\ncase: matx` }
        ]
      },
      {
        id: 'pc16l2', title: 'From wishes to a parts list', blurb: 'Turning what someone says into numbers you can check',
        steps: [
          { t: 'learn', h: 'Ask before you choose',
            md: 'People ask for “a fast PC” or “something for photos”. Before choosing a part, ask four things. What will it do, and how much of it? Where will it live: on a desk, under a television, in a quiet room? What do they already have, such as a monitor or drives? And what’s the budget, all in?\n\nThen turn the answers into numbers: cores, memory, storage, graphics, decibels and pounds. Numbers can be checked, and wishes can’t.' },
          { t: 'choice', q: 'Someone asks for “a fast PC for photos”. What should you find out first?',
            opts: ['What they do with photos, and how many they have', 'Which brand of graphics card they like best', 'Whether they want coloured lights in the case', 'How fast their internet connection is'], a: 0,
            why: 'Sorting holiday snaps and editing thousands of raw files for a living need very different machines. The job decides the numbers, and the numbers decide the parts.' },
          { t: 'learn', h: 'An example',
            md: 'A grandparent wants a PC for video calls and photos, in the sitting room, that lasts. That becomes: no graphics card, as built-in graphics will do; 16 GB of memory and 1 TB of storage; Wi-Fi, as there’s no cable to the router; 25 dB or less; ready for Windows 11; and a budget of £700.\n\nThe last two numbers matter most to them, and they’ll never mention either.' },
          { t: 'choice', q: 'Why does “lasts” suggest planning for Windows 11 from the start?',
            opts: ['A PC that can’t run it will soon stop getting security updates', 'Windows 11 makes every PC run faster', 'Older systems can’t make video calls', 'It’s the only system that supports Wi-Fi'], a: 0,
            why: 'A system that no longer gets security updates is unsafe to go online with. Planning the TPM and Secure Boot in from day one keeps the PC usable for years.' },
          { t: 'code', q: 'Plan that PC: no graphics card, 16 GB of memory, 1 TB of storage, Wi-Fi, 25 dB or less, ready for Windows 11, for £700 or less.',
            starter: P4_EMPTY + `\ncooler: `,
            rules: { max: 700, gpu: 'none', wifi: true, quiet: 25, win11: true, min: { ram: 16, storage: 1000 } },
            nudge: 'Write `board: ?` for the boards with Wi-Fi. Only one cooler is quiet enough, and it needs a tall case. Then the two settings Windows 11 needs.',
            hint: 'A list that works: `am5-6`, `am5-matx-wifi`, `ddr5-16`, `nvme-1000`, `450`, `atx` and `quiet`, with `tpm: on` and `secureboot: on`. That comes to £640.',
            sol: P4_GRAN }
        ]
      },
      {
        id: 'pc16l3', title: 'Build: a home lab', blurb: 'Three stages: a server, a card for AI, and settings and power', build: true,
        steps: [
          { t: 'learn', h: 'Everything from this level',
            md: 'A home lab is one machine that does several jobs: it keeps the backups, runs virtual machines, and now runs AI models too. Every unit of this level goes into it.\n\nIt’s planned in three stages, and your list carries over from each to the next.',
            code: P4_LAB1 },
          { t: 'code', q: 'Stage 1. The server: 8 cores, 64 GB of memory, two 4 TB hard disks as a mirror and an SSD to start from, with no graphics card yet, for £1,000 or less.',
            starter: P4_EMPTY + `\nstorage: \nstorage: \ncooler: `,
            rules: { max: 1000, gpu: 'none', mirror: 4000, ssd: true, min: { cores: 8, ram: 64 } },
            nudge: 'An 8-core chip gives off 105 W, more than the boxed cooler can carry away. The Micro-ATX board and case keep the cost down.',
            hint: 'A list that works: `am5-8`, `am5-matx`, `ddr5-64`, `nvme-1000`, two lines of `hdd-4000`, `450`, `matx` and `tower`. That comes to £975.',
            sol: P4_LAB1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a graphics card with 12 GB or more for AI models, keeping every other part except the power supply, for £1,500 or less in total.',
            starter: P4_LAB1,
            rules: { max: 1500, vram: 12, mirror: 4000, min: { cores: 8, ram: 64 }, keep: ['cpu: am5-8', 'board: am5-matx', 'ram: ddr5-64', 'storage: nvme-1000', 'storage: hdd-4000', 'case: matx', 'cooler: tower'] },
            nudge: 'The 12 GB card needs two 8-pin plugs. Run the list and see which supply has them.',
            hint: 'Add `gpu: mid`, and change to `psu: 650`. That comes to £1,490.',
            sol: P4_LAB2 },
          { t: 'code', carry: true, q: 'Stage 3. Switch on what it needs: memory at its rated speed and virtual machines. Then add a UPS that can carry it flat out, keeping every part.',
            starter: P4_LAB2,
            rules: { expo: true, vm: true, ups: true, vram: 12, mirror: 4000, keep: ['cpu: am5-8', 'board: am5-matx', 'ram: ddr5-64', 'gpu: mid', 'storage: hdd-4000', 'psu: 650', 'case: matx'] },
            nudge: 'Two settings, and a UPS. Run the list to see what it draws flat out, and compare that with each UPS’s watts.',
            hint: 'Add `ups: ups-1000`, which gives 600 W for the 400 W it draws, then `expo: on` and `virtualisation: on`.',
            sol: P4_LAB3,
            why: 'That completes Level 4. One machine keeps the backups, runs the virtual machines and the AI models, rides out a power cut, and has its firmware set up for all of it. You can now plan a PC for any job, set it up, and keep it running.' }
        ]
      }
    ]
  }
);
