/* PC hardware, Level 1. The learner writes a parts list, and sim-pc.js checks it as a careful builder would:
   sockets, memory type, case fit, cooling, power and plugs. Tasks use `rules` (see NOTES.md). The parts are generic; the rules are real. */
var PC_OFFICE = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock`;
var PC_OLD = `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock`;
var COURSE_PC = {
  id: 'pc', lang: 'pc', name: 'PC hardware', file: 'parts list', main: 'parts list',
  says: 'Choose the parts, build it, fix it',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'pc1', title: 'The parts',
      lessons: [
        {
          id: 'pc1l1', title: 'What’s inside a PC', blurb: 'Eight parts and what each one does',
          steps: [
            { t: 'learn', h: 'Eight parts, one machine',
              md: 'A desktop PC is eight kinds of part plugged together. The CPU does the thinking. The motherboard joins everything up. Memory is the working space, and storage keeps your files. A graphics card draws the picture, a power supply feeds it all, a cooler stops the CPU overheating, and a case holds the lot.\n\nIn this course you write a parts list, and the app checks it the way a careful builder would. This one has seven lines, because its CPU can draw the picture by itself.',
              code: PC_OFFICE },
            { t: 'choice', q: 'Which part does the calculations that run every program?',
              opts: ['The CPU', 'The graphics card', 'The memory', 'The motherboard'], a: 0,
              why: 'CPU stands for central processing unit. Every program is a long list of small sums for it to do.' },
            { t: 'learn', h: 'Browsing the shop',
              md: 'Each line names a kind of part, then a colon, then a part from the shop. The lines can come in any order.\n\nTo see what the shop has, put a question mark where the part would go.',
              code: `cpu: ?\ncase: ?` },
            { t: 'choice', q: 'What does the motherboard do?',
              opts: ['Joins all the other parts, carrying power and data between them', 'Keeps your files when the power is off', 'Turns mains electricity into what the parts need', 'Carries heat away from the other parts'], a: 0,
              why: 'Every other part plugs into it, which is why the board decides which CPU and memory you can use.' },
            { t: 'learn', h: 'Where everything plugs in', fig: 'mobo',
              md: 'The CPU drops into a socket near the top of the board. Memory stands in the tall slots beside it. A fast drive lies flat in an M.2 slot, and the graphics card pushes into the long slot lower down. Two plugs bring in power.\n\nBoards differ in detail, but the layout is always roughly this.' },
            { t: 'choice', q: 'Which letter marks the CPU socket?', fig: 'mobo-quiz',
              opts: ['A', 'B', 'D', 'E'], a: 0,
              why: 'The large square near the top is the socket. The cooler sits on top of it once the CPU is in.' },
            { t: 'choice', q: 'Which letter marks the memory slots?', fig: 'mobo-quiz',
              opts: ['B', 'A', 'C', 'F'], a: 0,
              why: 'The row of tall, thin slots beside the CPU takes the memory sticks.' },
            { t: 'fix', q: 'This build has nowhere to keep its files. Add a 1 TB NVMe drive.',
              starter: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\npsu: 450\ncase: matx\ncooler: stock`,
              rules: { min: { storage: 1000 } }, must: [[/storage\s*:\s*nvme-/, 'Use an NVMe drive: `storage: nvme-1000`.']],
              hint: 'Add one more line: `storage: nvme-1000`.',
              sol: PC_OFFICE }
          ]
        },
        {
          id: 'pc1l2', title: 'CPU and motherboard', blurb: 'The pair that has to match',
          steps: [
            { t: 'learn', h: 'The socket has to match',
              md: 'A CPU only fits a motherboard with the same socket. AMD’s current socket is called AM5, and its older one AM4. Intel’s recent ones are LGA1700 and the newer LGA1851. Nothing can be forced, because the contacts are in different places.\n\nThis list pairs an AM5 CPU with an AM4 board. Run it and read the second check.',
              code: `cpu: am5-6\nboard: am4-matx\nram: ddr4-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'What happens if you buy an AM5 CPU and an AM4 motherboard?',
              opts: ['The CPU doesn’t fit the socket', 'It works, but runs slowly', 'It works after a software update', 'It fits, but overheats'], a: 0,
              why: 'Choose the CPU and the board together. It’s the first compatibility check, and the one everything else hangs from.' },
            { t: 'learn', h: 'Cores',
              md: 'A core is one worker inside the CPU. More cores get through more jobs at once, which helps with video editing, big spreadsheets and having many programs open. Games and everyday work are happy with six.\n\nA CPU’s speed is quoted in gigahertz, but that only compares fairly between chips of the same family. Reviews that time real programs tell you more.',
              code: `cpu: ?` },
            { t: 'choice', q: 'Who gains most from a CPU with more cores?',
              opts: ['Someone who edits video', 'Someone who writes emails', 'Someone who reads the news online', 'Someone who plays card games'], a: 0,
              why: 'Video editing splits neatly into many jobs that can run side by side. The others barely trouble one core.' },
            { t: 'learn', h: 'Graphics built in, or not',
              md: 'Many CPUs can draw the screen by themselves, which is called integrated graphics. It’s fine for office work and video, and it saves the cost of a graphics card. A CPU without it needs a card, or the monitor has nothing to plug into.\n\nThe cheapest CPU in the shop has none. Run this, and see which check fails.',
              code: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'A build has no graphics card. What has to be true for it to show a picture?',
              opts: ['The CPU has integrated graphics', 'The board has four memory slots', 'The power supply is 650 W or more', 'The drive is an NVMe one'], a: 0,
              why: 'Something has to draw the picture. With no card, that leaves the CPU.' },
            { t: 'learn', h: 'Sockets move on',
              md: 'A socket lasts for several generations of CPU, and is then replaced. AM4 arrived in 2016 and is now the budget choice. AM5 is where AMD’s new chips appear.\n\nThat matters when you buy. A board on a current socket can take a faster CPU in a few years’ time. A board on an old one can’t.' },
            { t: 'fix', q: 'This list pairs an AM5 CPU with an AM4 board. Keep the CPU, and change the board so that everything matches.',
              starter: `cpu: am5-6\nboard: am4-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock`,
              rules: { keep: ['cpu: am5-6'] },
              hint: 'Change the board line to `board: am5-matx`. An AM5 board also takes the DDR5 memory that’s already in the list.',
              sol: PC_OFFICE }
          ]
        },
        {
          id: 'pc1l3', title: 'Memory and storage', blurb: 'The desk and the filing cabinet',
          steps: [
            { t: 'learn', h: 'Two kinds of space',
              md: 'Memory, or RAM, is the desk: the space where the programs you have open do their work. It’s fast, and it’s wiped when the power goes off. Storage is the filing cabinet: slower, far bigger, and it keeps everything while the PC is off.\n\n16 GB of memory is a sensible minimum today. 32 GB suits heavy work such as video editing.',
              code: PC_OFFICE },
            { t: 'choice', q: 'With dozens of browser tabs open, a PC slows to a crawl. Which part has run out?',
              opts: ['Memory', 'Storage', 'The power supply', 'The graphics card'], a: 0,
              why: 'Every open tab takes desk space. When the desk is full, the PC starts shuffling things to the much slower drive.' },
            { t: 'learn', h: 'DDR4 and DDR5 don’t mix',
              md: 'Memory comes in generations. DDR4 is the older and DDR5 the newer. The sticks have their notch in different places, so neither fits the other’s slot. The motherboard decides which you need: AM4 boards take DDR4, and AM5 boards take DDR5.\n\nMemory is usually sold in pairs, because two sticks working together are faster than one.',
              code: `cpu: am5-6\nboard: am5-matx\nram: ddr4-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'What decides whether a PC needs DDR4 or DDR5 memory?',
              opts: ['The motherboard', 'The case', 'The power supply', 'The storage drive'], a: 0,
              why: 'The slots are on the board, and each board is made for one type.' },
            { t: 'learn', h: 'Three kinds of drive',
              md: 'An NVMe SSD is a small stick that lies flat in an M.2 slot on the board. It’s the fastest kind. A SATA SSD is a little slower and connects by cable. A hard disk has spinning platters: slow, but cheap for a lot of space.\n\nPut the system and your programs on an SSD. A hard disk is for bulk, such as photos, video and backups. A list can have more than one storage line.',
              code: PC_OFFICE + `\nstorage: hdd-4000` },
            { t: 'choice', q: 'Where should Windows or Linux itself be installed, for a quick start-up?',
              opts: ['On an SSD', 'On a hard disk', 'In the memory', 'On a USB stick'], a: 0,
              why: 'Starting up means reading thousands of small files, which an SSD does many times faster than a spinning disk.' },
            { t: 'choice', q: 'What happens to the contents of memory when the PC is switched off?',
              opts: ['They’re wiped', 'They’re kept until next time', 'They move to the graphics card', 'They’re sent to the motherboard’s battery'], a: 0,
              why: 'That’s why unsaved work is lost in a power cut. Saving copies it from memory to storage.' },
            { t: 'fix', q: 'This PC is going to be used for editing video. Raise the memory to 32 GB, and add a 4 TB hard disk for the footage. Keep everything else.',
              starter: PC_OFFICE,
              rules: { min: { ram: 32, storage: 5000 }, keep: ['cpu: am5-6', 'board: am5-matx', 'storage: nvme-1000'] },
              hint: 'Change the memory line to `ram: ddr5-32`, and add a line: `storage: hdd-4000`.',
              sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'pc2', title: 'Choosing well',
      lessons: [
        {
          id: 'pc2l1', title: 'Graphics cards', blurb: 'Who needs one, and what it demands',
          steps: [
            { t: 'learn', h: 'The picture maker',
              md: 'A graphics card, or GPU, is a second computer devoted to drawing. Games, 3D work, video effects and AI tools lean on it heavily. Email, documents and films don’t need one at all.\n\nIt’s usually the dearest part of a gaming PC, and the hungriest. Dropping one into the office build breaks two checks.',
              code: PC_OFFICE + `\ngpu: mid` },
            { t: 'choice', q: 'Which of these needs a graphics card most?',
              opts: ['Playing recent 3D games', 'Writing documents', 'Watching films', 'Making video calls'], a: 0,
              why: 'A game draws a new 3D scene many times a second. The rest are light work for integrated graphics.' },
            { t: 'learn', h: 'Will it fit?',
              md: 'Graphics cards are long. Every case states the longest card it can take, and a few millimetres over means it won’t go in. Compare the card’s length with the case’s clearance before buying either.\n\nThis small build fails on exactly that.',
              code: `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 850\ncase: itx\ncooler: lowprofile` },
            { t: 'choice', q: 'A card is 340 mm long, and the case takes cards up to 320 mm. What are the options?',
              opts: ['A shorter card, or a bigger case', 'Fitting the card at an angle', 'Taking the fans off the card to shorten it', 'A smaller power supply, to make room'], a: 0,
              why: 'The card slots into the board at a fixed spot, so there’s no room to cheat. One of the two parts has to change.' },
            { t: 'learn', h: 'Match the card to the monitor',
              md: 'A card’s job gets harder with every extra pixel and every extra frame. A 1080p monitor is the easiest to drive, 1440p is the popular middle, and 4K needs a high-end card. The refresh rate, in hertz, is how many pictures a second the monitor can show: 60 is standard, and 144 feels much smoother in games.\n\nThere’s no point paying for a card that draws more frames than the monitor can display.' },
            { t: 'choice', q: 'Someone plays games on a 1080p, 60 Hz monitor and doesn’t plan to change it. Which card makes sense?',
              opts: ['An entry or mid-range card', 'The fastest card on sale', 'Two cards working together', 'No card: 1080p doesn’t need one'], a: 0,
              why: 'A high-end card’s extra frames would never reach the screen. Recent games still need more than integrated graphics, though.' },
            { t: 'choice', q: 'A PC has a graphics card. Where does the monitor’s cable go?',
              opts: ['Into the graphics card', 'Into the motherboard', 'Into either: it makes no difference', 'Into the power supply'], a: 0,
              why: 'Plugging into the motherboard uses the CPU’s graphics, or shows nothing at all. It’s one of the commonest mistakes on a first build.' },
            { t: 'fix', q: 'Turn this office PC into a gaming PC. Add a mid-range graphics card, and change whatever that forces you to change.',
              starter: PC_OFFICE,
              rules: { gpu: 2, keep: ['cpu: am5-6', 'board: am5-matx'] },
              hint: 'Add `gpu: mid`, and run it. The card needs more watts and a plug that the 450 W supply doesn’t have: `psu: 650` has both.',
              sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock` }
          ]
        },
        {
          id: 'pc2l2', title: 'Power', blurb: 'Enough watts, and the right plugs',
          steps: [
            { t: 'learn', h: 'How big a supply?',
              md: 'The power supply turns mains electricity into the low voltages the parts use. Its size is given in watts. Add up what the parts draw, and then allow about a third extra. A supply runs quieter and lasts longer when it isn’t flat out, and a graphics card can briefly draw far more than its average.\n\nThe checker does the sum. Read its last two lines.',
              code: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'A build’s parts draw about 400 W. Which supply is the sensible choice?', mono: true,
              opts: ['550 W', '400 W', '450 W', '1600 W'], a: 0,
              why: '400 W plus a third is about 530 W, so 550 W covers it. 1600 W would work, and waste money.' },
            { t: 'learn', h: 'The plugs', fig: 'plugs',
              md: 'A supply’s cables end in different plugs, and each fits only where it belongs. The wide 24-pin plug powers the motherboard. An 8-pin plug powers the CPU. Graphics cards take one or more 8-pin plugs of their own, and the newest high-end cards use a single 12V-2x6 plug.\n\nSo watts aren’t the whole story. The supply also has to have the plug the card needs.' },
            { t: 'choice', q: 'Which plug powers the motherboard?',
              opts: ['The 24-pin plug', 'The 8-pin CPU plug', 'The SATA plug', 'The 12V-2x6 plug'], a: 0,
              why: 'It’s the widest plug in the box, and goes on the board’s right-hand edge.' },
            { t: 'learn', h: 'Don’t economise here',
              md: 'A rating such as 80 Plus Bronze or Gold says how little power a supply wastes as heat. It isn’t a full measure of quality, so read a review too. A badly made supply can take other parts with it when it fails.\n\nOne firm rule: only use the cables that came with that supply. Cables from another model can fit and still be wired differently.\n\nThis build has plenty of watts, and still fails.',
              code: `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-2000\npsu: 750\ncase: atx\ncooler: tower` },
            { t: 'choice', q: 'Why should you never reuse an old supply’s cables with a new supply?',
              opts: ['The end that plugs into the supply can be wired differently', 'Old cables carry less electricity', 'Cables wear out after a couple of years', 'New supplies use a different mains voltage'], a: 0,
              why: 'The plugs at the supply end aren’t standardised. A cable that fits can still send 12 volts down the wrong wire.' },
            { t: 'choice', q: 'What does an 80 Plus Gold rating describe?',
              opts: ['How efficiently the supply converts power', 'How many watts it can deliver', 'How long its guarantee lasts', 'How quiet its fan is'], a: 0,
              why: 'Efficiency only. A Gold supply wastes less electricity as heat than a Bronze one of the same size.' },
            { t: 'fix', q: 'This build’s power supply has enough watts for its high-end card, but not the plug the card needs. Replace the supply.',
              starter: `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-2000\npsu: 750\ncase: atx\ncooler: tower`,
              rules: { keep: ['gpu: high', 'cpu: am5-8'] },
              hint: 'Only the 850 W supply has a 12V-2x6 plug. Change the line to `psu: 850`.',
              sol: `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-2000\npsu: 850\ncase: atx\ncooler: tower` }
          ]
        },
        {
          id: 'pc2l3', title: 'Cases and cooling', blurb: 'Sizes, airflow and coolers',
          steps: [
            { t: 'learn', h: 'Three sizes of board', fig: 'sizes',
              md: 'Motherboards come in standard sizes. ATX is the full-size one, Micro-ATX is shorter, and Mini-ITX is tiny. A case lists the sizes it takes. A big case takes smaller boards, and never the other way round.\n\nSmaller boards have fewer slots, and small cases are harder to build in and to cool. Micro-ATX or ATX is the easy choice for a first build.',
              code: `cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'Which boards fit in a Micro-ATX case?',
              opts: ['Micro-ATX and Mini-ITX', 'ATX and Micro-ATX', 'All three sizes', 'Micro-ATX only'], a: 0,
              why: 'A case takes its own size and anything smaller. The screw holes for smaller boards are a subset of the larger ones.' },
            { t: 'learn', h: 'Air has to flow', fig: 'airflow',
              md: 'Every watt a PC uses ends up as heat, and fans carry it away. The usual plan is cool air in at the front, and warm air out at the back and the top, so that it sweeps across the parts in one direction.\n\nA case with a mesh front breathes far better than one with a solid panel.' },
            { t: 'choice', q: 'Which way should the fan at the back of a case blow?',
              opts: ['Out of the case', 'Into the case', 'Down, towards the graphics card', 'It doesn’t matter'], a: 0,
              why: 'Front fans bring cool air in, and the rear fan sends warm air out. Fans fighting each other just stir the heat around.' },
            { t: 'learn', h: 'Cooling the CPU',
              md: 'The CPU needs a cooler of its own, clamped on top with a thin layer of thermal paste in between. Some CPUs come with a basic one in the box, which is enough for a 65-watt chip. Hotter chips need a tower cooler, with a tall stack of fins, or a liquid cooler, which carries the heat to a radiator.\n\nTall coolers don’t fit small cases, so the checker looks at height too. This 105-watt CPU is too much for the boxed cooler.',
              code: `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'What is thermal paste for?',
              opts: ['Filling the tiny gaps between the CPU and the cooler', 'Gluing the cooler in place', 'Shielding the CPU from static', 'Keeping the cooler’s fan running smoothly'], a: 0,
              why: 'Two metal surfaces never touch perfectly. Paste carries heat across the gaps, where trapped air would hold it in.' },
            { t: 'choice', q: 'A tower cooler is 158 mm tall, and the case has room for 70 mm. What fits?',
              opts: ['A low-profile cooler', 'The same cooler, mounted sideways', 'An extra case fan in its place', 'A cooler with a faster fan'], a: 0,
              why: 'Low-profile coolers are made for small cases. They handle less heat, so they suit cooler-running CPUs.' },
            { t: 'fix', q: 'This 8-core CPU gives off more heat than the boxed cooler can handle. Swap in a cooler that copes, and that fits the case.',
              starter: `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: stock`,
              rules: { keep: ['cpu: am5-8', 'case: matx'] },
              hint: 'Change the last line to `cooler: tower`. To see every cooler in the shop, try `cooler: ?`.',
              sol: `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: matx\ncooler: tower` }
          ]
        },
        {
          id: 'pc2l4', title: 'Build: one PC, three briefs', blurb: 'Three stages, from a budget to a parts list', build: true,
          steps: [
            { t: 'learn', h: 'From a brief to a list',
              md: 'A real build starts with two things: what the PC is for, and how much there is to spend. Everything else follows. You’ll write one list and reshape it for three briefs, and it carries over from each stage to the next.\n\nA reminder of the shop. Put a question mark after any kind of part to see the choices and prices.',
              code: `cpu: ?\nboard: ?\nram: ?` },
            { t: 'code', q: 'Stage 1. A home-office PC for £550 or less. It needs at least 16 GB of memory and 1 TB of storage, and no graphics card. Fill in each line. A line left empty shows you the shop.',
              starter: `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: \ncooler: `,
              rules: { max: 550, min: { ram: 16, storage: 1000 }, gpu: 'none' },
              hint: 'With no graphics card, the CPU needs graphics built in, which rules out the AM4 one. A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-1000`, `450`, `matx` and `stock`.',
              sol: PC_OFFICE },
            { t: 'code', carry: true, q: 'Stage 2. The owner takes up gaming. Reshape the list for £1,150 or less, with a mid-range graphics card or better and 32 GB of memory.',
              starter: PC_OFFICE,
              rules: { max: 1150, min: { ram: 32, storage: 1000 }, gpu: 2 },
              hint: 'Add `gpu: mid` and raise the memory to `ddr5-32`. Then run it: the card will want a bigger supply with a second plug, such as `psu: 650`.',
              sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock` },
            { t: 'code', carry: true, q: 'Stage 3. Now it has to sit on a shelf. Move it to a Mini-ITX board in the Mini-ITX case, still with a mid-range card and 32 GB, for £1,250 or less.',
              starter: `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock`,
              rules: { max: 1250, min: { ram: 32, storage: 1000 }, gpu: 2, size: 'Mini-ITX' },
              hint: 'Change two lines: `board: am5-itx` and `case: itx`. Then run it, and check that the card’s length and the cooler’s height still pass.',
              sol: `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: itx\ncooler: stock`,
              why: 'One list, three machines. Each change dragged others with it, and working out which is most of the skill in choosing parts. On a real build, check each part’s own figures too: the board maker’s list of supported CPUs, and the case’s clearances.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'pc3', title: 'Building it',
      lessons: [
        {
          id: 'pc3l1', title: 'Putting it together', blurb: 'What goes in, in what order',
          steps: [
            { t: 'learn', h: 'Before you start',
              md: 'Building a PC is mostly pushing parts into slots that only take them one way. You need one cross-head screwdriver, a clear table, good light and an hour or two.\n\nStatic electricity can damage components. Touch the bare metal of the case before you handle parts, hold boards by their edges, and don’t build on carpet.' },
            { t: 'choice', q: 'How do you guard against static while building?',
              opts: ['Touch the bare metal of the case before handling parts', 'Wear rubber gloves throughout', 'Leave each part in its bag while fitting it', 'Build with the PC plugged in and switched on'], a: 0,
              why: 'Touching the case lets any charge on you drain away harmlessly. Never work inside a PC that’s switched on.' },
            { t: 'learn', h: 'The CPU goes in first',
              md: 'Fit the CPU, the memory and the M.2 drive to the motherboard before the board goes into the case, while there’s room to work.\n\nThe CPU settles into its socket under its own weight. Line up the small triangle on its corner with the one on the socket, lower it straight in, and close the lever. It needs no force at all. If it won’t drop in, it’s the wrong way round.' },
            { t: 'choice', q: 'The CPU won’t settle into its socket. What do you do?',
              opts: ['Lift it out, and check which way round it goes', 'Press down firmly until it clicks', 'Close the lever to push it home', 'Add thermal paste to help it slide'], a: 0,
              why: 'Forcing a CPU bends pins, and bent pins are the dearest mistake in PC building. It only ever goes in one way.' },
            { t: 'learn', h: 'Memory, drive and cooler',
              md: 'Memory sticks have an off-centre notch, so they only go in one way round. Push down until the clips at the ends snap shut. It takes more force than you’d expect. With two sticks, the manual says which slots to use: usually the second and fourth from the CPU.\n\nThe M.2 drive slides into its slot at an angle, and one small screw holds it flat. Then the cooler goes on. If it came with a plastic film over its base, peel that off first.' },
            { t: 'choice', q: 'You have two memory sticks and four slots. How do you choose the slots?',
              opts: ['Follow the board’s manual: usually slots two and four', 'Use the two nearest the CPU', 'Use any two: it makes no difference', 'Use the first and the last'], a: 0,
              why: 'The right pair lets the sticks work together at full speed. The wrong pair still works, only slower.' },
            { t: 'order', norun: true, q: 'Put the build in a sensible order.',
              lines: ['Fit the CPU, memory and M.2 drive to the board', 'Fit the CPU cooler', 'Screw the power supply into the case', 'Screw the board into the case', 'Fit the graphics card', 'Connect the cables'],
              why: 'Small parts go onto the board while it’s out in the open. The big graphics card goes in late, so that it isn’t in the way.' },
            { t: 'choice', q: 'Why is the graphics card fitted near the end?',
              opts: ['It’s big, and blocks access to everything else', 'It needs the PC to be switched on first', 'It has to reach room temperature', 'It’s the easiest part to damage'], a: 0,
              why: 'Once it’s in, the lower half of the board is hard to reach. Leaving it late makes every other job easier.' }
          ]
        },
        {
          id: 'pc3l2', title: 'Cables', blurb: 'Which plug goes where',
          steps: [
            { t: 'learn', h: 'Power first', fig: 'plugs',
              md: 'With the board in the case, the cables go on. Three matter most. The wide 24-pin plug goes to the right-hand edge of the board. The 8-pin CPU plug goes near the top left corner, and it’s the one people forget. The graphics card gets a cable of its own, straight from the supply.\n\nEvery plug is shaped to go in one way, and clicks when it’s home.' },
            { t: 'choice', q: 'Which letter marks where the 24-pin power plug goes?', fig: 'mobo-quiz',
              opts: ['E', 'F', 'A', 'D'], a: 0,
              why: 'The tall connector on the right-hand edge takes the 24-pin plug.' },
            { t: 'choice', q: 'Which letter marks where the CPU’s power plug goes?', fig: 'mobo-quiz',
              opts: ['F', 'E', 'C', 'B'], a: 0,
              why: 'The small connector at the top left. A PC with this one missing powers on, and shows nothing.' },
            { t: 'learn', h: 'The fiddly ones',
              md: 'The case has thin cables for its power button, its lights and its front sockets. They go to a block of pins at the bottom edge of the board, and the manual has a diagram showing which goes where. It’s the fiddliest job of the build.\n\nFans plug into small sets of pins marked FAN. A SATA drive needs two cables: a thin one for data, to the board, and one for power, from the supply.' },
            { t: 'choice', q: 'You press the power button, and nothing at all happens. After the mains lead, which cable is first to check?',
              opts: ['The thin power-button cable from the case', 'The monitor cable to the graphics card', 'The SATA data cable to the drive', 'The cable to the rear fan'], a: 0,
              why: 'If that tiny plug is on the wrong pins, the button isn’t connected to anything. It’s easily done.' },
            { t: 'learn', h: 'Tidy cables aren’t just for show',
              md: 'Cables bunched in the middle of the case block the air. Route them behind the motherboard tray, where most cases leave a gap, and tie them down.\n\nIt makes the PC cooler and quieter, and much easier to work on later.' },
            { t: 'choice', q: 'What’s the practical reason to route cables behind the motherboard tray?',
              opts: ['Air can flow freely across the parts', 'Straight cables carry more power', 'It stops the cables wearing out', 'It makes the PC start up faster'], a: 0,
              why: 'Cooling depends on air crossing the parts unobstructed. A tidy case is also far easier to upgrade.' },
            { t: 'choice', q: 'A new PC has a graphics card. The monitor shows nothing, and its cable is in a socket on the motherboard. What’s the fix?',
              opts: ['Move the cable to a socket on the graphics card', 'Buy a different monitor that matches', 'Fit more memory in the spare slots', 'Turn the power supply up a setting'], a: 0,
              why: 'With a card fitted, the picture comes out of the card. The sockets on the board belong to the CPU’s own graphics.' }
          ]
        },
        {
          id: 'pc3l3', title: 'First boot', blurb: 'The self-test, the settings and the system',
          steps: [
            { t: 'learn', h: 'The moment of truth',
              md: 'Press the button. The PC first tests itself, which is called the power-on self-test, or POST. If the CPU, memory and graphics all answer, you’ll see the board maker’s logo. On a brand-new board the very first start can take a minute or more while it learns its memory, so a black screen isn’t cause for alarm straight away.\n\nWith no system installed yet, it will then stop and say there’s nothing to start from. That counts as success.' },
            { t: 'choice', q: 'What is POST?',
              opts: ['The self-test a PC runs when it’s switched on', 'The program that installs the operating system', 'A setting that speeds up memory', 'The cable from the power button'], a: 0,
              why: 'Power-on self-test. “It won’t POST” is builder’s shorthand for a PC that fails this first check.' },
            { t: 'learn', h: 'The settings screen',
              md: 'Every motherboard has a settings program built in, known as the BIOS or UEFI. Open it by tapping Delete or F2 as the PC starts.\n\nCheck three things there: that all your memory is listed, that your drive is listed, and that the CPU’s temperature is steady and sensible, about 30 to 50 degrees with nothing running.' },
            { t: 'choice', q: 'The settings screen shows 16 GB of memory, and you fitted 32 GB. What’s the likeliest cause?',
              opts: ['One stick isn’t pushed fully into its slot', 'The power supply is too small', 'The drive is in the wrong slot', 'The monitor is on the wrong input'], a: 0,
              why: 'A stick that hasn’t clicked home is invisible to the board. Take it out and push it in again, firmly, until both clips close.' },
            { t: 'learn', h: 'Free speed: the memory profile',
              md: 'Memory is sold with a rated speed, but out of the box it runs at a slower, safe one. The rated speed is stored on the sticks as a profile, called XMP on Intel systems and EXPO on AMD ones.\n\nTurn it on in the settings screen. It’s a single switch, and many people never find it.' },
            { t: 'choice', q: 'What does turning on XMP or EXPO do?',
              opts: ['Runs the memory at the speed it was sold as', 'Doubles the amount of memory', 'Switches the graphics card on', 'Updates the motherboard’s software'], a: 0,
              why: 'Without it, fast memory runs at a cautious default. The profile is the maker’s tested setting for those sticks.' },
            { t: 'order', norun: true, q: 'Put the first day of a new PC in order.',
              lines: ['Check that the settings screen lists the memory and the drive', 'Turn on the memory profile', 'Install the operating system from a USB stick', 'Install updates and the graphics card’s driver'],
              why: 'Confirm the hardware before installing anything onto it. Updates and drivers come last, once there’s a system to update.' },
            { t: 'choice', q: 'A fresh system is installed and working. What comes next?',
              opts: ['Updates, then the graphics card’s driver', 'Switching off the firewall, for speed', 'A second coat of thermal paste', 'Reinstalling, to be sure'], a: 0,
              why: 'Updates close known security holes, and the driver lets the graphics card run at full strength.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'pc4', title: 'Fixing and upgrading',
      lessons: [
        {
          id: 'pc4l1', title: 'When it won’t start', blurb: 'Find the fault, one check at a time',
          steps: [
            { t: 'learn', h: 'One thing at a time',
              md: 'A PC that won’t start nearly always has a simple cause: a plug not pushed home, or a switch left off. Work through it in order, cheapest check first, and change one thing at a time, so that you know what fixed it.\n\nBegin with the symptom. Completely dead? Fans spinning but no picture? Starting, and then stopping? Each points somewhere different.' },
            { t: 'choice', q: 'Nothing happens when you press the button: no lights, no fans. What do you check first?',
              opts: ['The supply’s own switch, and the mains lead', 'The memory profile in the settings', 'The graphics card’s driver version', 'The thermal paste on the CPU'], a: 0,
              why: 'No signs of life means no power. The supply’s own rocker switch is a very common culprit.' },
            { t: 'choice', q: 'Fans spin and lights come on, but the screen stays black. What’s the cheapest thing to check?',
              opts: ['The cable is in the graphics card, and the monitor’s input is right', 'Whether the CPU has failed and needs replacing', 'Whether the motherboard needs replacing', 'Whether the supply is too small'], a: 0,
              why: 'Cables and settings cost nothing to check. Suspect expensive parts only after the simple things are ruled out.' },
            { t: 'learn', h: 'The board tells you',
              md: 'Many boards have four tiny lights, labelled CPU, DRAM, VGA and BOOT. During start-up each lights in turn, and goes out as its test passes. If one stays lit, that’s where it stopped. A light stuck on DRAM means memory.\n\nThe usual cure is to reseat the part: take it out, and fit it again properly. That fixes a surprising share of faults.' },
            { t: 'choice', q: 'The light marked DRAM stays lit, and there’s no picture. What do you try?',
              opts: ['Take the memory out, and push it back in firmly', 'Replace the power supply', 'Reinstall the operating system', 'Fit a bigger cooler'], a: 0,
              why: 'DRAM is the memory. If reseating doesn’t help, try one stick at a time to find out whether one is faulty.' },
            { t: 'learn', h: 'Strip it back',
              md: 'If nothing obvious helps, cut the PC down to the minimum: board, CPU, cooler, one stick of memory and the power supply. If that starts, add the other parts back one at a time. The part that stops it starting is your culprit.\n\nA PC that starts and then shuts down after a minute is usually overheating. Check that the cooler is firmly seated, and that the film came off its base.' },
            { t: 'order', norun: true, q: 'Put these checks in order, quickest and cheapest first.',
              lines: ['Check the mains lead and the supply’s switch', 'Check that every power plug is pushed home', 'Reseat the memory and the graphics card', 'Strip back to the minimum, and add parts one at a time', 'Swap in a part that you know works'],
              why: 'Each step costs more time than the one before. Most faults are found in the first three.' },
            { t: 'choice', q: 'A PC starts, runs for a minute, and then switches itself off. What’s the likeliest cause?',
              opts: ['The CPU is overheating', 'The drive is full', 'The monitor is faulty', 'The memory profile is off'], a: 0,
              why: 'A CPU shuts the PC down to protect itself when it gets too hot. A loose cooler, or film left on its base, is the usual reason.' }
          ]
        },
        {
          id: 'pc4l2', title: 'Upgrades', blurb: 'Find the bottleneck before you spend',
          steps: [
            { t: 'learn', h: 'Find the bottleneck',
              md: 'A PC is as quick as its slowest part for the job in hand. That part is the bottleneck, and upgrading anything else changes nothing you can feel. Before buying, watch what’s struggling. Task Manager on Windows shows how busy the CPU, memory, drive and graphics card are.\n\nThe pattern is usually clear. Slow to start and to open programs: the drive. Slow with many things open: memory. Low frame rates in games: the graphics card.',
              code: PC_OLD },
            { t: 'choice', q: 'An old PC takes three minutes to start, and it runs from a hard disk. Which upgrade helps most?',
              opts: ['Moving the system to an SSD', 'A faster graphics card', 'A bigger power supply', 'A faster CPU'], a: 0,
              why: 'Swapping a hard disk for an SSD is the biggest single improvement an old PC can have, and among the cheapest.' },
            { t: 'choice', q: 'In a game, the graphics card is 100% busy and the CPU is at 40%. Where’s the bottleneck?',
              opts: ['The graphics card', 'The CPU', 'The memory', 'The drive'], a: 0,
              why: 'The card is flat out while the CPU waits for it. A faster CPU would change nothing here.' },
            { t: 'learn', h: 'What an upgrade drags with it',
              md: 'Parts depend on each other, so one upgrade can force another. A stronger graphics card may need a bigger power supply and a longer case. A new CPU has to fit the board’s socket, and an older board may need its built-in software updated before it recognises a newer chip.\n\nHere’s the old PC with a mid-range card dropped in. See what else complains.',
              code: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: mid\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'choice', q: 'You’re fitting a newer CPU that uses the same socket as your board. What might you need to do first?',
              opts: ['Update the board’s built-in software', 'Reinstall the operating system', 'Replace the memory', 'Fit a second power supply'], a: 0,
              why: 'A board only knows the chips that existed when its software was written. The maker’s website lists which version each CPU needs.' },
            { t: 'choice', q: 'When does a whole new PC make more sense than an upgrade?',
              opts: ['When the upgrade needs a new board, CPU and memory together', 'When the case is scratched', 'When the drive is half full', 'Whenever a new graphics card comes out'], a: 0,
              why: 'Those three are the core of a PC. Once all of them have to change, you’re building a new one anyway.' },
            { t: 'fix', q: 'This old PC is slow to start and slow to open programs. Make the one upgrade that helps most: add a 1 TB NVMe drive for the system, and keep the hard disk for files.',
              starter: PC_OLD,
              rules: { min: { storage: 5000 }, keep: ['cpu: am4-6', 'board: am4-matx', 'storage: hdd-4000'] }, must: [[/storage\s*:\s*nvme-/, 'Add an NVMe drive: `storage: nvme-1000`.']],
              hint: 'Add one line: `storage: nvme-1000`. Leave the hard disk’s line where it is.',
              sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` }
          ]
        },
        {
          id: 'pc4l3', title: 'Build: bring an old PC up to date', blurb: 'Three stages, three upgrades, one budget', build: true,
          steps: [
            { t: 'learn', h: 'A PC worth saving',
              md: 'Here’s a PC that’s a few years old: a 6-core AM4 chip, 16 GB of DDR4, an entry graphics card and a hard disk. As it stands, its parts come to £670. The owner wants it quicker and would rather not start again.\n\nYou’ll upgrade it in three stages, and the list carries over from each to the next. Keep the CPU, the board and the case throughout.',
              code: PC_OLD },
            { t: 'code', q: 'Stage 1. It’s slow to start. Add a 1 TB NVMe drive for the system, and keep the hard disk.',
              starter: PC_OLD,
              rules: { min: { storage: 5000 }, keep: ['cpu: am4-6', 'board: am4-matx', 'case: matx', 'storage: hdd-4000'] }, must: [[/storage\s*:\s*nvme-/, 'Add an NVMe drive: `storage: nvme-1000`.']],
              hint: 'Add a line: `storage: nvme-1000`.',
              sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'code', carry: true, q: 'Stage 2. It struggles with many programs open. Raise the memory to 32 GB.',
              starter: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock`,
              rules: { min: { ram: 32, storage: 5000 }, keep: ['cpu: am4-6', 'board: am4-matx', 'case: matx', 'storage: hdd-4000'] },
              hint: 'An AM4 board takes DDR4, so change the memory line to `ram: ddr4-32`.',
              sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-32\ngpu: entry\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` },
            { t: 'code', carry: true, q: 'Stage 3. Games are slow. Swap in a mid-range graphics card, change whatever that forces, and keep the whole list under £1,050.',
              starter: `cpu: am4-6\nboard: am4-matx\nram: ddr4-32\ngpu: entry\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock`,
              rules: { max: 1050, gpu: 2, min: { ram: 32, storage: 5000 }, keep: ['cpu: am4-6', 'board: am4-matx', 'case: matx', 'storage: hdd-4000'] },
              hint: 'Change the card to `gpu: mid`, and run it. The supply fails on watts and on plugs: `psu: 650` fixes both, and keeps the total under budget.',
              sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-32\ngpu: mid\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: stock`,
              why: 'That completes Level 1. Three upgrades, each aimed at a real bottleneck, for about half the price of a new PC. You can now read a parts list, check it and improve it, which is exactly what’s needed to plan a build of your own.' }
          ]
        }
      ]
    }
  ]
};
