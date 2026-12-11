/* PC hardware, Level 2 (units 5 to 8): reading spec sheets, graphics and displays, setting a PC up, and buying well.
   Same parts-list checker as Level 1. The shop gained a 12-core CPU and a 4 TB drive for this level. */
var P2_GAME = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock`;
var P2_SMALL = `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: itx\ncooler: stock`;
var P2_PHOTO = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock`;
var P2_OVER = `cpu: am5-6\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 850\ncase: atx\ncooler: stock`;
var P2_E1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\ngpu: entry\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: stock`;
var P2_E2 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock`;
var P2_E3 = `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: matx\ncooler: tower`;
var P2_B1 = `cpu: am5-6\nboard: am5-itx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: itx\ncooler: stock`;
var P2_B2 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: entry\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: stock`;
var P2_B3 = `cpu: am5-12\nboard: am5-atx\nram: ddr5-64\ngpu: high\nstorage: nvme-4000\npsu: 850\ncase: atx\ncooler: tower`;
COURSE_PC.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'pc5', title: 'Reading the spec sheet',
    lessons: [
      {
        id: 'pc5l1', title: 'CPU numbers that matter', blurb: 'Cores, threads, speed and names',
        steps: [
          { t: 'learn', h: 'What the box is telling you',
            md: 'A CPU’s listing is a row of numbers. Cores are the workers. Threads are how many jobs those workers can juggle at once, often two for each core. Clock speed, in gigahertz, is how fast each one steps. Cache is a small, very fast memory on the chip. TDP, in watts, is roughly how much heat it gives off, which decides the cooler.\n\nNo single number wins. Games lean on the speed of a few cores. Video work and 3D rendering use every core you can give them.',
            code: `cpu: ?` },
          { t: 'choice', q: 'Which job gains most from going from 6 cores to 12?',
            opts: ['Rendering a long video', 'Playing most games', 'Browsing the web', 'Writing documents'], a: 0,
            why: 'Rendering splits into as many pieces as there are cores. Most games use a handful of cores hard, and leave the rest idle.' },
          { t: 'learn', h: 'Decoding the name',
            md: 'Model names follow a pattern. In Ryzen 7 9700X or Core Ultra 7 265K, the first number is the tier: 5 for mainstream, 7 for high end, 9 for the top. The longer number starts with the generation, so higher means newer.\n\nThe letters matter most. On AMD, X3D marks extra cache that makes games faster, and G marks stronger built-in graphics. On Intel, K means it can be overclocked, and F means there are no built-in graphics at all, so a graphics card is required.' },
          { t: 'choice', q: 'An Intel CPU’s name ends in F. What must the build include?',
            opts: ['A graphics card', 'A liquid cooler', 'DDR4 memory', 'A second drive'], a: 0,
            why: 'F chips have no graphics of their own. Without a card, nothing can drive a monitor, as the cheapest CPU in Loop’s shop showed in Level 1.' },
          { t: 'learn', h: 'More cores, more heat',
            md: 'The 12-core chip in the shop gives off 170 watts under load, against 65 for the 6-core. That’s more than the boxed cooler can carry away, so the choice of CPU drags the cooler with it, and sometimes the power supply.\n\nRun this, and read the cross.',
            code: `cpu: am5-12\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: stock` },
          { t: 'choice', q: 'Two CPUs cost the same. One has 8 fast cores, and the other has 12 slower ones. Which suits a PC used only for games?',
            opts: ['The 8 fast cores', 'The 12 slower cores', 'Either: games ignore the CPU', 'Neither: games need 16 cores'], a: 0,
            why: 'For games, the speed of each core counts for more than the number of them. Reviews that test the games you play settle it.' },
          { t: 'fix', q: 'This PC is going to edit video, where more cores finish the job sooner. Give it the 12-core CPU, and change whatever that forces.',
            starter: P2_GAME,
            rules: { min: { cores: 12 }, keep: ['board: am5-matx', 'gpu: mid'] },
            hint: 'Change the first line to `cpu: am5-12`, and run it. The boxed cooler can’t cope with 170 W: `cooler: tower` can, and still fits the case.',
            sol: `cpu: am5-12\nboard: am5-matx\nram: ddr5-16\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: tower` }
        ]
      },
      {
        id: 'pc5l2', title: 'Memory in depth', blurb: 'How much, how fast, how many sticks',
        steps: [
          { t: 'learn', h: 'Capacity first',
            md: 'Running out of memory is far worse than having slow memory, so decide the amount first. 16 GB covers everyday use and most games. 32 GB gives room for heavy multitasking, editing and modern games with other things open. 64 GB and more is for big video projects, 3D scenes and virtual machines.\n\nUnused memory isn’t wasted. The system fills it with things you’re likely to open next.' },
          { t: 'choice', q: 'A PC with 16 GB slows badly whenever a game, a browser and a video call are all open. Task Manager shows memory at 97%. What’s the fix?',
            opts: ['More memory', 'A faster CPU', 'A bigger power supply', 'A faster drive'], a: 0,
            why: 'At 97% the system is shuffling data out to the drive to make room, which is thousands of times slower than memory.' },
          { t: 'learn', h: 'Speed and timings',
            md: 'After capacity come two numbers. Speed is in megatransfers a second, MT/s, such as 6000, though shops often write MHz: higher is faster. Latency is written CL30 or CL36: lower is quicker to respond. A kit sold as “6000 CL30” is a good match for a current AMD system.\n\nThe gains are small beside having enough memory in the first place. And the speed on the box only applies once the memory profile is switched on, as Level 1 showed.' },
          { t: 'choice', q: 'Which upgrade makes the bigger difference to a PC that keeps running out of memory?',
            opts: ['Going from 16 GB to 32 GB at the same speed', 'Keeping 16 GB, and buying a faster kit', 'Keeping 16 GB, and lowering the latency', 'Moving the sticks to different slots'], a: 0,
            why: 'Faster memory helps by a few per cent. Enough memory stops the PC stalling altogether.' },
          { t: 'learn', h: 'Two sticks, and the slots they need',
            md: 'Memory is usually sold as a kit of two matched sticks, because a pair working together is quicker than one. Four sticks are harder for a board to run at full speed, so two bigger sticks beat four small ones.\n\nSmall boards make the choice for you. A Mini-ITX board has only two slots. Run this list, which tries to reach 64 GB with two kits.',
            code: `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: itx\ncooler: stock` },
          { t: 'choice', q: 'Why is one 2 x 32 GB kit a better buy than two 2 x 16 GB kits?',
            opts: ['Two sticks run full speed more reliably than four, and leave slots free', 'It has more memory in total than the pair', 'Four sticks use too much power for most boards', 'Kits can’t be mixed with any other kits'], a: 0,
            why: 'Both give 64 GB. The single kit is easier on the board, and leaves room to add more later.' },
          { t: 'fix', q: 'This small PC is going to run several virtual machines, and needs 64 GB of memory. Its board has two memory slots. Make the change.',
            starter: P2_SMALL,
            rules: { min: { ram: 64 }, keep: ['board: am5-itx', 'case: itx'] },
            hint: 'Two kits would need four slots. Change the memory line to the single 64 GB kit: `ram: ddr5-64`.',
            sol: `cpu: am5-6\nboard: am5-itx\nram: ddr5-64\nstorage: nvme-1000\npsu: 450\ncase: itx\ncooler: stock` }
        ]
      },
      {
        id: 'pc5l3', title: 'Storage in depth', blurb: 'Speed you can feel, and space you can afford',
        steps: [
          { t: 'learn', h: 'Three generations of fast',
            md: 'NVMe drives are sold by generation. Roughly, a Gen 3 drive reads 3,500 megabytes a second, Gen 4 reads 7,000, and Gen 5 reads 14,000. A SATA SSD manages about 550, and a hard disk about 150.\n\nThose are for copying huge files. What you feel day to day is how quickly a drive finds thousands of small files, and there every SSD is in a different league from a hard disk, while the generations are close to one another.' },
          { t: 'choice', q: 'Someone is moving from a hard disk to an SSD for everyday use. How much does the SSD’s generation matter?',
            opts: ['Very little: any SSD is a huge step up', 'A great deal: only Gen 5 feels fast', 'It decides whether Windows will install', 'It matters more than having an SSD at all'], a: 0,
            why: 'The leap is from spinning disk to SSD. Between SSD generations, most people can’t tell the difference outside big file copies.' },
          { t: 'learn', h: 'How long it lasts',
            md: 'An SSD wears a little with every write. Its endurance is quoted as TBW, terabytes written, and for normal use it’s many years’ worth. Leave an SSD some free space, about a tenth, because a full one slows down.\n\nEvery drive fails eventually, and without warning. The backup rule is 3-2-1: three copies, on two kinds of storage, with one somewhere else.' },
          { t: 'choice', q: 'What does the 3-2-1 rule protect you against?',
            opts: ['Losing files when any one drive or place is lost', 'Drives wearing out too quickly', 'Slow file copies', 'Running out of M.2 slots'], a: 0,
            why: 'A second drive in the same PC doesn’t survive theft, fire or ransomware. The copy that’s somewhere else does.' },
          { t: 'learn', h: 'A fast drive and a big one',
            md: 'The common plan is two tiers. A fast NVMe drive holds the system, programs and whatever you’re working on now. A big, cheap hard disk holds the archive.\n\nEach NVMe drive takes one M.2 slot on the board, and the checker counts them.',
            code: `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-2000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock` },
          { t: 'choice', q: 'Where should the project you’re editing this week live?',
            opts: ['On the fast SSD', 'On the hard disk, to save wear', 'On a USB stick', 'In memory only'], a: 0,
            why: 'Work in progress is read and written constantly, so it belongs on the fastest drive. Move it to the archive when it’s finished.' },
          { t: 'fix', q: 'A photographer needs a fast NVMe drive of 2 TB or more for current work, and at least 8 TB of storage in total. Plan the drives.',
            starter: P2_PHOTO,
            rules: { min: { storage: 8000 }, keep: ['cpu: am5-6', 'board: am5-matx'] }, must: [[/storage\s*:\s*nvme-(2000|4000)/, 'The working drive should be an NVMe one of 2 TB or more, such as `storage: nvme-2000`.']],
            hint: 'Change the drive to `storage: nvme-2000`, then add hard disks on lines of their own: two of `storage: hdd-4000` brings the total to 10 TB.',
            sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-2000\nstorage: hdd-4000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'pc6', title: 'Graphics and displays',
    lessons: [
      {
        id: 'pc6l1', title: 'Graphics card numbers', blurb: 'Memory, frame rates and clever tricks',
        steps: [
          { t: 'learn', h: 'What to read on a graphics card',
            md: 'A card’s own memory, called VRAM, holds the textures of the scene being drawn. Higher resolutions and detail settings need more of it: 8 GB is the floor for new games, 12 GB is comfortable at 1440p, and 16 GB or more suits 4K.\n\nA card’s power draw, in watts, sets the power supply. Its length sets the case. You met both in Level 1.' },
          { t: 'choice', q: 'A game stutters and its textures look blurry at 1440p on a card with 8 GB of VRAM. What’s the likely cause?',
            opts: ['The card has run out of its own memory', 'The CPU has too few cores', 'The monitor’s cable is too long', 'The power supply is too big'], a: 0,
            why: 'When textures don’t fit in VRAM, the card has to swap them in and out, which shows up as stutter. Lowering the texture setting is the free fix.' },
          { t: 'learn', h: 'Reading a benchmark',
            md: 'Reviews measure cards in frames per second. Look at two figures. The average says how fast the game runs. The “1% low” says how bad the worst moments are, and it’s the one that tells you whether the game feels smooth.\n\nCompare cards in the games you play, at the resolution of your monitor. A chart at 4K says little about a 1080p screen.' },
          { t: 'choice', q: 'Card A averages 90 frames a second with 1% lows of 40. Card B averages 80 with 1% lows of 65. Which feels smoother?',
            opts: ['Card B', 'Card A', 'They feel the same', 'It can’t be known from these numbers'], a: 0,
            why: 'Card A drops to 40 in its worst moments, which you feel as hitches. Card B is steadier, and steadiness is what the eye notices.' },
          { t: 'learn', h: 'Upscaling',
            md: 'Modern cards can draw each frame at a lower resolution and enlarge it intelligently. Nvidia calls its version DLSS, AMD’s is FSR, and Intel’s is XeSS. It’s how a mid-range card runs demanding games at high resolutions.\n\nFrame generation goes further, and inserts invented frames between real ones. It makes motion look smoother, but the game doesn’t respond any faster, so it helps least where reactions matter.' },
          { t: 'choice', q: 'What does upscaling let a graphics card do?',
            opts: ['Draw fewer pixels, and enlarge the picture to fit the screen', 'Use the CPU’s cores as extra graphics memory', 'Run without a power cable', 'Show more colours than the monitor has'], a: 0,
            why: 'Drawing fewer pixels is much less work. The enlarging is good enough now that most people leave it switched on.' },
          { t: 'fix', q: 'This build pairs a high-end card with a 1080p, 60 Hz monitor, which can’t show what the card draws. Fit a card that suits the monitor, trim what was only there for the big card, and bring the total to £1,150 or less.',
            starter: P2_OVER,
            rules: { max: 1150, gpu: 1, keep: ['cpu: am5-6'] },
            hint: 'Change the card to `gpu: entry` or `gpu: mid`. The 850 W supply was only there for the big card: `psu: 550` suits an entry card, and `psu: 650` a mid-range one.',
            sol: `cpu: am5-6\nboard: am5-atx\nram: ddr5-32\ngpu: entry\nstorage: nvme-1000\npsu: 550\ncase: atx\ncooler: stock` }
        ]
      },
      {
        id: 'pc6l2', title: 'Monitors', blurb: 'The part you actually look at',
        steps: [
          { t: 'learn', h: 'Three choices',
            md: 'A monitor is three decisions. Resolution is how many pixels: 1080p, 1440p or 4K. Refresh rate is how many pictures a second it can show: 60 Hz is standard, and 144 Hz or more is far smoother in motion. Panel type is how it makes the picture.\n\nIPS panels have accurate colour and wide viewing angles. VA panels have deeper blacks. OLED has perfect blacks and instant response, at a higher price.' },
          { t: 'choice', q: 'Someone edits photos for print. Which matters most in their monitor?',
            opts: ['Accurate colour', 'A 240 Hz refresh rate', 'A curved screen', 'Built-in speakers'], a: 0,
            why: 'A fast refresh rate does nothing for a still image. What a photo editor needs is colour they can trust.' },
          { t: 'learn', h: 'Size and sharpness',
            md: 'The same resolution looks different at different sizes. 1080p is sharp on a 24-inch screen and grainy at 32. 1440p suits 27 inches. 4K earns its cost at 27 inches and above.\n\nMore pixels also means more work for the graphics card. A 4K monitor has four times the pixels of a 1080p one.' },
          { t: 'type', q: 'How many times more pixels does a 4K monitor have than a 1080p one?', answers: ['4', 'four', 'Four', '4x', '4 times', 'four times'],
            why: 'Twice as many across and twice as many down makes four times as many in all, which is why 4K needs a high-end card.' },
          { t: 'learn', h: 'Sync, and the right cable',
            md: 'When the card and the monitor fall out of step, the picture tears. Adaptive sync lets the monitor wait for each frame: it’s sold as G-Sync or FreeSync, and both do the same job. Nearly every gaming monitor has it.\n\nA high refresh rate needs a cable and a socket that can carry it. DisplayPort is the safe choice on a PC. And the setting has to be turned on: a 144 Hz monitor often runs at 60 until you change it in the display settings.' },
          { t: 'choice', q: 'A new 144 Hz monitor feels no smoother than the old 60 Hz one. What’s the first thing to check?',
            opts: ['The refresh rate chosen in the display settings', 'The graphics card’s fan speed', 'The amount of memory fitted', 'The age of the keyboard and mouse'], a: 0,
            why: 'Windows often leaves a new monitor at 60 Hz. Setting it to 144 takes ten seconds, and many people never do.' },
          { t: 'choice', q: 'Which pairing makes sense?',
            opts: ['A mid-range card with a 1440p, 144 Hz monitor', 'An entry card with a 4K, 240 Hz monitor', 'A high-end card with a 1080p, 60 Hz monitor', 'No graphics card with a 4K gaming monitor'], a: 0,
            why: 'Buy the pair together. A monitor the card can’t fill is wasted, and so is a card the monitor can’t show.' }
        ]
      },
      {
        id: 'pc6l3', title: 'Build: one PC, three stages of ambition', blurb: 'Three stages, as the owner’s needs grow', build: true,
        steps: [
          { t: 'learn', h: 'A PC that grows up',
            md: 'People’s needs change, and a well-chosen PC changes with them. This build follows one machine through three stages: a tight first budget, a better monitor, and then heavier work.\n\nYour list carries over from each stage to the next. Notice which parts survive all three, because those were the ones worth choosing carefully.',
            code: `gpu: ?\ncpu: ?` },
          { t: 'code', q: 'Stage 1. A first gaming PC for £850 or less, for fast-paced games at 1080p. It needs a graphics card, 16 GB of memory and 1 TB of storage.',
            starter: `cpu: \nboard: \nram: \ngpu: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 850, gpu: 1, min: { ram: 16, storage: 1000 } },
            hint: 'An entry card suits 1080p. A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `entry`, `nvme-1000`, `550`, `matx` and `stock`.',
            sol: P2_E1 },
          { t: 'code', carry: true, q: 'Stage 2. A 1440p monitor arrives. Raise the build to a mid-range card or better and 32 GB of memory, for £1,300 or less in total.',
            starter: P2_E1,
            rules: { max: 1300, gpu: 2, min: { ram: 32, storage: 1000 } },
            hint: 'Change to `gpu: mid` and `ram: ddr5-32`, and run it. The bigger card needs a supply with a second plug: `psu: 650`.',
            sol: P2_E2 },
          { t: 'code', carry: true, q: 'Stage 3. The owner starts streaming and editing video. Give it at least 8 cores and 2 TB of storage, keeping the total at £1,600 or less.',
            starter: P2_E2,
            rules: { max: 1600, gpu: 2, min: { cores: 8, ram: 32, storage: 2000 } },
            hint: 'Change to `cpu: am5-8` and `storage: nvme-2000`, and run it. The hotter chip needs more than the boxed cooler: `cooler: tower`.',
            sol: P2_E3,
            why: 'The board and the case lasted through every stage. Parts on a current socket, with slots to spare, are what make a PC upgradeable.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'pc7', title: 'Setting it up',
    lessons: [
      {
        id: 'pc7l1', title: 'Settings in the BIOS', blurb: 'The handful worth knowing',
        steps: [
          { t: 'learn', h: 'Four settings, and leave the rest',
            md: 'The settings screen has hundreds of options, and almost all should be left alone. Four are worth knowing. The memory profile, XMP or EXPO, which you met in Level 1. The boot order, which decides the drive the PC starts from. The fan curve, which trades noise against temperature. And Secure Boot, which stops tampered start-up software from loading.\n\nIf a change goes wrong, every board has an option to load its default settings.' },
          { t: 'choice', q: 'You’ve plugged in a USB stick to install a system, and the PC ignores it and starts as usual. Which setting is involved?',
            opts: ['The boot order', 'The memory profile', 'The fan curve', 'The clock'], a: 0,
            why: 'The PC tries each drive in the order listed. Most boards also have a key, often F11 or F12, that picks a drive for one start only.' },
          { t: 'learn', h: 'What Windows insists on',
            md: 'Windows 11 asks for two security features: a TPM, version 2.0, which is a small vault for encryption keys, and firmware that can do Secure Boot. Every current board has both. On a board from a few years ago the TPM may be present but switched off, and the installer will refuse to carry on until it’s enabled. Secure Boot is worth switching on too.\n\nA third setting, virtualisation, lets the PC run other systems inside itself. It’s needed for the real Linux that Loop’s Linux course sets up inside Windows, and on some boards it starts switched off.' },
          { t: 'choice', q: 'The Windows 11 installer says this PC doesn’t meet the requirements, on a board from four years ago. What’s worth checking first?',
            opts: ['Whether the TPM and Secure Boot are switched on in the settings', 'Whether the case is big enough for the board', 'Whether the monitor is 4K or higher', 'Whether the power supply is Gold rated'], a: 0,
            why: 'The hardware is usually there, and simply disabled. Turning both on is a two-minute fix.' },
          { t: 'learn', h: 'Updating the board itself',
            md: 'The board’s own software can be updated, which is called flashing. It adds support for newer CPUs and fixes faults. It isn’t routine maintenance: do it when you need what the update offers.\n\nThe one real risk is losing power halfway, which can leave the board unable to start. Many boards have a recovery feature for exactly that, often called BIOS Flashback, which works from a USB stick with no CPU fitted.' },
          { t: 'choice', q: 'When is updating a motherboard’s software clearly worth doing?',
            opts: ['Before fitting a newer CPU that the current version can’t run', 'Every week, as a good habit', 'Whenever a game starts to run slowly', 'Before cleaning the dust out of the case'], a: 0,
            why: 'The maker’s site lists which version each CPU needs. With no such reason, a board that works can be left as it is.' },
          { t: 'choice', q: 'You changed several settings, and now the PC won’t start properly. What’s the calm way back?',
            opts: ['Load the default settings, and change one thing at a time', 'Reinstall the operating system from scratch', 'Replace the motherboard', 'Remove the graphics card'], a: 0,
            why: 'The defaults are what the board was tested with, so they’re the safe place to start again. If the screen stays black, the board’s clear-CMOS button or jumper resets everything.' }
        ]
      },
      {
        id: 'pc7l2', title: 'Installing a system', blurb: 'From an empty drive to a working desktop',
        steps: [
          { t: 'learn', h: 'An installer on a stick',
            md: 'A new drive is empty. The operating system arrives on a USB stick of 8 GB or more, made on another computer with the maker’s own free tool: Microsoft has one for Windows, and every Linux system has an image to download.\n\nStart the new PC from the stick, choose the empty drive, and the installer does the rest in about twenty minutes.' },
          { t: 'order', norun: true, q: 'Put a fresh installation in order.',
            lines: ['Make the installer stick on another computer', 'Start the new PC from the stick', 'Choose the empty drive, and install', 'Run the system’s updates', 'Install the graphics card’s driver'],
            why: 'Updates come before drivers, because they often bring newer ones with them. The graphics driver, from the card maker’s own site, comes last.' },
          { t: 'learn', h: 'Drivers',
            md: 'A driver is the software that lets the system talk to a part. Windows finds most of them itself. Two are worth fetching by hand, from the makers’ own sites: the chipset driver, from the company that made your CPU, and the graphics driver, from the company that made the card’s chip.\n\nAvoid “driver updater” programs. They’re unnecessary at best, and a common way to pick up unwanted software.' },
          { t: 'choice', q: 'Where should a graphics driver come from?',
            opts: ['The website of the company that made the card’s chip', 'A driver updater program', 'The first download link in a web search', 'The disc in the box'], a: 0,
            why: 'The maker’s own site has the newest version, free. Discs are years out of date, and updater programs are a well-known source of trouble.' },
          { t: 'learn', h: 'With more than one drive',
            md: 'If the PC has several drives, the installer lists them all, and choosing the wrong one erases it. The safe habit for a first installation is to fit only the system drive, install, and add the others afterwards.\n\nOnce Windows is running, a new drive won’t appear until it’s been initialised and formatted in Disk Management, which takes a minute.' },
          { t: 'choice', q: 'You’ve added a second drive to a working PC, and it doesn’t appear in File Explorer. What’s the usual reason?',
            opts: ['It’s new, and hasn’t been initialised and formatted yet', 'It’s faulty, and needs returning', 'The power supply is too small', 'Windows only allows one drive per PC'], a: 0,
            why: 'A brand new drive has no structure on it. Disk Management sets it up, and then it appears with a drive letter.' },
          { t: 'choice', q: 'Why fit only the system drive while installing the operating system?',
            opts: ['So that the installer can’t erase the wrong drive', 'Installers can only see one drive', 'It makes the installation faster', 'Other drives overheat during installation'], a: 0,
            why: 'With one drive there’s nothing to get wrong. It’s a ten-second precaution against wiping years of files.' }
        ]
      },
      {
        id: 'pc7l3', title: 'Keeping it healthy', blurb: 'Temperatures, dust and early warnings',
        steps: [
          { t: 'learn', h: 'Know your temperatures',
            md: 'Heat is what wears a PC out, and it’s easy to watch. At rest, a CPU sits somewhere between 30 and 50 degrees. Under heavy load, anything up to the mid-80s is normal for a modern chip, some fast ones are designed to run at 90 to 95, and graphics cards run similarly.\n\nThe figure to worry about is a change. A PC that used to peak at 70 and now reaches 90 is telling you something.' },
          { t: 'choice', q: 'A PC that peaked at 70 degrees last year now reaches 92 in the same game. What’s the likeliest cause?',
            opts: ['Dust has built up in the fans and filters', 'The game has become harder', 'The memory profile has switched off', 'The drive is nearly full'], a: 0,
            why: 'Dust clogs filters and coats fins, and the air can’t carry the heat away. It’s the commonest reason an older PC runs hot and loud.' },
          { t: 'learn', h: 'Cleaning',
            md: 'Every few months, switch off, unplug, and clear the dust. Wash or brush the filters. Blow the fins of the coolers out with short bursts of compressed air, holding each fan still so that it doesn’t spin.\n\nThermal paste dries out over the years. If a CPU still runs hot after cleaning, fresh paste is the next step: a blob the size of a pea in the middle of the chip.' },
          { t: 'choice', q: 'Why hold a fan still while blowing dust out of it?',
            opts: ['Spinning it fast with air can damage its bearing', 'It stops dust reaching the motherboard', 'The fan stores electricity while it spins', 'It makes the air colder'], a: 0,
            why: 'Compressed air can spin a fan far faster than it was built for. A finger on the hub is all it takes.' },
          { t: 'learn', h: 'Early warnings',
            md: 'Drives keep a health record of their own, called SMART, which free tools can read. A rising count of errors is the cue to copy your files off and replace the drive before it fails.\n\nTwo cheap protections are worth having. A surge-protected power strip guards against spikes. And a backup, as ever, guards against everything else.' },
          { t: 'choice', q: 'A drive’s health report shows errors increasing week by week. What do you do?',
            opts: ['Back up now, and replace the drive', 'Wait until it fails, then replace it', 'Format it, and carry on', 'Add more memory'], a: 0,
            why: 'A drive that’s started to go rarely recovers. The warning is a gift: use it while the files can still be read.' },
          { t: 'order', norun: true, q: 'A PC has become hot and loud. Put the checks in order, cheapest first.',
            lines: ['Clean the dust filters', 'Blow the dust out of the coolers', 'Check that every fan still spins', 'Replace the CPU’s thermal paste', 'Replace the cooler'],
            why: 'Dust explains most cases, and costs nothing to fix. Paste and parts come only after the free steps have failed.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'pc8', title: 'Buying well',
    lessons: [
      {
        id: 'pc8l1', title: 'Desktops, laptops and mini PCs', blurb: 'Which kind of computer for which job',
        steps: [
          { t: 'learn', h: 'The same parts, packed differently',
            md: 'A laptop has every part you’ve learnt about, squeezed into a slab. The price of that is heat and repairs. Thin cases can’t shed much heat, so laptop chips are tuned to use less power, and a laptop is slower than a desktop at the same price.\n\nIt’s also harder to change. Memory is often soldered to the board, and the graphics chip nearly always is.' },
          { t: 'choice', q: 'Why is a £1,000 desktop usually faster than a £1,000 laptop?',
            opts: ['It has room to cool faster parts, and no screen or battery to pay for', 'Laptops use older kinds of CPU than desktops', 'Desktops have bigger power buttons', 'Laptops can’t use SSDs, only hard drives'], a: 0,
            why: 'Cooling sets the limit on speed, and a laptop’s price includes a screen, a battery and a keyboard.' },
          { t: 'learn', h: 'Check before you buy a laptop',
            md: 'Three questions save regret. Is the memory soldered, and if so, is there enough of it for the laptop’s whole life? Is there a slot for the drive, so that it can be replaced? And how much does it weigh with its charger?\n\nA laptop with 8 GB of soldered memory and no memory slot can never be given more.' },
          { t: 'choice', q: 'A laptop has 8 GB of memory soldered to its board, and no memory slot. What does that mean in three years’ time?',
            opts: ['It will still have 8 GB, whatever you need by then', 'More can be added in a spare slot', 'It can be swapped at any repair shop', 'The memory will have worn out'], a: 0,
            why: 'Soldered means permanent. Buy the amount you’ll need at the end of the laptop’s life.' },
          { t: 'learn', h: 'Mini PCs',
            md: 'A mini PC is a laptop’s insides in a small box, without the screen, battery or keyboard. It’s quiet, sips power and hides behind a monitor. For office work, a home server or a media player, it’s often the best value there is.\n\nIts limits are a laptop’s limits: modest graphics, and little room to upgrade.' },
          { t: 'choice', q: 'Which computer suits a family that wants email, homework and films, on a desk in the living room?',
            opts: ['A mini PC', 'A gaming desktop with a high-end card', 'A 3D workstation', 'A server in a rack'], a: 0,
            why: 'Nothing on that list needs a graphics card or many cores. Small, quiet and cheap wins.' },
          { t: 'choice', q: 'Someone edits 4K video at home and never travels with their computer. Which is the better buy?',
            opts: ['A desktop', 'A thin laptop', 'A tablet', 'A mini PC'], a: 0,
            why: 'Heavy work that stays in one place is what desktops are for: more speed for the money, quieter under load, and upgradeable.' }
        ]
      },
      {
        id: 'pc8l2', title: 'Spending wisely', blurb: 'Balance, second-hand parts and your rights',
        steps: [
          { t: 'learn', h: 'Balance the budget',
            md: 'A PC is as good as its weakest part for the job, so spend in proportion. In a gaming PC, the graphics card typically takes about a third to nearly half of the money. In an editing machine, the CPU and memory take the lead.\n\nThe classic mistakes sit at both ends: a top CPU with a weak card for games, or a costly card on a power supply that was the cheapest on the shelf.' },
          { t: 'choice', q: 'A £1,200 gaming build spends £500 on the CPU and £150 on the graphics card. What’s wrong with it?',
            opts: ['The money is in the part that games use least', 'The CPU will overheat', 'The card won’t fit the board', 'Nothing: the CPU matters most in games'], a: 0,
            why: 'In games the graphics card does most of the work. Swapping those two budgets could easily double the frame rate.' },
          { t: 'learn', h: 'Second-hand parts',
            md: 'Buying used can halve the cost, and some parts are safer than others. CPUs and memory rarely fail, and either work or don’t. Cases are metal boxes. Graphics cards are usually fine, and worth seeing run first.\n\nBe careful with two. A used power supply has an unknown history, and can damage everything else when it goes. A used drive has an unknown amount of wear, so check its health report.' },
          { t: 'choice', q: 'Which of these is the riskiest part to buy second-hand?',
            opts: ['A power supply', 'A CPU', 'A case', 'A stick of memory'], a: 0,
            why: 'It’s the one part whose failure can take the others with it, and its condition can’t be judged from outside.' },
          { t: 'learn', h: 'Your rights, and the timing',
            md: 'In the UK, the Consumer Rights Act gives you thirty days to reject a faulty item bought from a shop for a full refund, and a right to a repair or replacement after that. It covers online shops too, and second-hand goods sold by a business. It doesn’t cover private sellers.\n\nBuild quickly after buying. A part that sits in its box for six weeks and then turns out to be dead is harder to send back.' },
          { t: 'choice', q: 'Your new parts have arrived. Why build and test the PC straight away?',
            opts: ['A faulty part is easiest to return in the first thirty days', 'Parts lose speed in their boxes', 'The thermal paste dries out in a week', 'The guarantee only starts once the PC is switched on'], a: 0,
            why: 'A fault found in week one is a simple refund. Found in month three, it’s a slower repair claim.' },
          { t: 'choice', q: 'What does “future-proofing” sensibly mean when choosing parts?',
            opts: ['A current socket, spare slots and a supply with some headroom', 'Buying the most expensive part in every category', 'Buying parts that haven’t been released yet', 'Never upgrading anything'], a: 0,
            why: 'Nobody can buy tomorrow’s speed today. What you can buy is room to upgrade cheaply later.' }
        ]
      },
      {
        id: 'pc8l3', title: 'Build: three people, three PCs', blurb: 'Three stages, three briefs to meet', build: true,
        steps: [
          { t: 'learn', h: 'Speccing for someone else',
            md: 'Once people know you understand PCs, they ask what they should buy. The skill is listening for what the machine is for, and not building the PC you’d want yourself.\n\nThree people, three briefs. Your list carries over from one to the next, so each stage starts from the last person’s PC.',
            code: `case: ?\ncooler: ?` },
          { t: 'code', q: 'Stage 1. A grandparent wants email, photos and video calls on something small and quiet, for £650 or less. A Mini-ITX board, no graphics card, 16 GB of memory and 1 TB of storage.',
            starter: `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 650, gpu: 'none', size: 'Mini-ITX', min: { ram: 16, storage: 1000 } },
            hint: 'With no card, the CPU needs built-in graphics. A list that works: `am5-6`, `am5-itx`, `ddr5-16`, `nvme-1000`, `450`, `itx` and `stock`.',
            sol: P2_B1 },
          { t: 'code', carry: true, q: 'Stage 2. A student wants an all-rounder for coursework and some gaming, for £1,000 or less. A graphics card, 32 GB of memory and 1 TB of storage. Size no longer matters.',
            starter: P2_B1,
            rules: { max: 1000, gpu: 1, min: { ram: 32, storage: 1000 } },
            hint: 'A cheaper board and case free up money: `board: am5-matx` and `case: matx`. Then `ram: ddr5-32`, `gpu: entry` and a supply to match, `psu: 550`.',
            sol: P2_B2 },
          { t: 'code', carry: true, q: 'Stage 3. A 3D artist needs a workstation, for £3,000 or less: at least 12 cores, 64 GB of memory, a high-end graphics card and 4 TB of storage.',
            starter: P2_B2,
            rules: { max: 3000, gpu: 3, min: { cores: 12, ram: 64, storage: 4000 } },
            hint: 'Nearly every line changes: `am5-12`, `ddr5-64`, `gpu: high`, `nvme-4000`. Then make room for them with `board: am5-atx`, `case: atx`, `psu: 850` and `cooler: tower`, and run it.',
            sol: P2_B3,
            why: 'That completes Level 2. Three very different machines from one shop, each right for its owner. You can now read a spec sheet, set a PC up, keep it healthy and spend a budget where it counts.' }
        ]
      }
    ]
  }
);
