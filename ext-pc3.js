/* PC hardware, Level 3 (units 9 to 12): cooling and noise, small builds, storage that survives a failure, a home server,
   finding faults by method, and deciding between an upgrade and a replacement.
   The parts checker gained noise and idle power, drive bays and SATA ports, boards with Wi-Fi, a tiny case that takes an SFX supply,
   a sound-damped case, a server case, a quiet cooler and an 8 TB disk for this level. */
var P3_GAME = `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: atx\ncooler: tower`;
var P3_HOT = `cpu: am5-12\nboard: am5-matx\nram: ddr5-64\nstorage: nvme-2000\npsu: 550\ncase: matx\ncooler: lowprofile`;
var P3_TINYBAD = `cpu: am5-8\nboard: am5-itx\nram: ddr5-32\ngpu: entry\nstorage: nvme-1000\npsu: 550\ncase: tiny\ncooler: lowprofile`;
var P3_OFFICE = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: matx\ncooler: stock`;
var P3_SRV1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-4000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock`;
var P3_SRV2 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-4000\nstorage: hdd-4000\nstorage: hdd-8000\nstorage: hdd-8000\npsu: 450\ncase: server\ncooler: stock`;
var P3_SRV3 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-4000\nstorage: hdd-4000\nstorage: hdd-8000\nstorage: hdd-8000\npsu: 450\ncase: atx\ncooler: quiet`;
var P3_OLD = `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: sata-1000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock`;
var P3_U1 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: entry\nstorage: sata-1000\nstorage: hdd-4000\npsu: 450\ncase: matx\ncooler: stock`;
var P3_U2 = `cpu: am5-6\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: sata-1000\nstorage: hdd-4000\npsu: 650\ncase: matx\ncooler: stock`;
var P3_U3 = `cpu: am5-12\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: sata-1000\nstorage: hdd-4000\nstorage: nvme-2000\npsu: 650\ncase: matx\ncooler: tower`;
COURSE_PC.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'pc9', title: 'Cooling and noise',
    lessons: [
      {
        id: 'pc9l1', title: 'Where the heat goes', blurb: 'Every watt a PC draws comes out as heat',
        steps: [
          { t: 'learn', h: 'Watts in, heat out',
            md: 'Nearly all the electricity a PC draws ends up as heat, and the heat has to leave the case. Fans at the front or the bottom pull cool air in, it passes over the hot parts, and fans at the back or the top push it out. Air should move one way, like a draught through a house.\n\nThe checker now ends with a line saying how much a build draws flat out. That’s the heat its cooling has to shift.',
            code: P3_GAME },
          { t: 'choice', q: 'A case has a fan at the front and a fan at the back. Which way round should they blow?',
            opts: ['Front in, back out', 'Both in, for more cool air', 'Both out, to pull the heat away', 'It makes no difference'], a: 0,
            why: 'One brings air in and the other takes it out, so that fresh air keeps crossing the parts. With both blowing in, or both out, the air inside barely moves, however fast the fans spin.' },
          { t: 'learn', h: 'What the temperatures mean',
            md: 'A CPU or a graphics card reports its own temperature, and free tools show it. As a rough guide: 30 to 45 °C doing nothing, and 60 to 85 °C working hard, are normal.\n\nNear 95 to 100 °C a chip protects itself by slowing down. That’s thermal throttling. Nothing breaks, but the PC goes sluggish under load and recovers when it cools: fast for a few minutes, then slow, then fast again. A few fast chips are designed to sit near that limit under load, and for them it’s normal.',
            code: P3_HOT },
          { t: 'choice', q: 'A game runs well for five minutes, then the frame rate halves. After a rest it’s fine again. What’s the likely cause?',
            opts: ['A part is overheating and slowing itself down', 'The game has a memory leak', 'The monitor’s cable is loose', 'The power supply is too large'], a: 0,
            why: 'Fine when cool and slow when hot is the pattern of thermal throttling. Check the temperatures, then the dust, then whether the cooler is up to the chip.' },
          { t: 'learn', h: 'A cooler has a rating',
            md: 'Each cooler can carry away so many watts of heat, and a CPU gives off about as many watts as it draws. The cooler in the CPU box copes with a 65 W chip. The shop’s 12-core chip gives off 170 W, and needs a tower cooler or a liquid one.\n\nThe cooler also has to fit: a tower cooler is tall, and a liquid cooler needs somewhere to mount its radiator.',
            code: `cooler: ?` },
          { t: 'choice', q: 'What is thermal paste for?',
            opts: ['Filling the tiny gaps between the chip and the cooler', 'Sticking the cooler to the chip', 'Stopping electricity reaching the cooler', 'Keeping dust out of the socket'], a: 0,
            why: 'Two metal surfaces never meet perfectly, and trapped air is a poor carrier of heat. A blob of paste the size of a pea fills the gaps. Fit a cooler without it and the chip runs much hotter.' },
          { t: 'fix', q: 'This 12-core workstation slows to a crawl whenever it works hard. Fix its cooling, keeping the CPU, the board and the case.',
            starter: P3_HOT,
            rules: { keep: ['cpu: am5-12', 'board: am5-matx', 'case: matx'] },
            nudge: 'Run the list and read the line with a cross against it. The cooler’s rating has to be at least what the CPU gives off, and it still has to fit the case.',
            hint: 'Change the last line to `cooler: tower`. It’s rated for 180 W, and at 158 mm it fits this case. A liquid cooler, `aio-240`, would do too.',
            sol: `cpu: am5-12\nboard: am5-matx\nram: ddr5-64\nstorage: nvme-2000\npsu: 550\ncase: matx\ncooler: tower` },
          { t: 'code', q: 'Plan a gaming PC that stays cool: 8 cores or more, a mid-range graphics card or better, 32 GB of memory and 1 TB of storage, for £1,250 or less.',
            starter: `cpu: \nboard: \nram: \ngpu: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 1250, gpu: 2, min: { cores: 8, ram: 32, storage: 1000 } },
            nudge: 'An 8-core chip gives off more heat than the boxed cooler can carry away, and a mid-range card wants a supply with two 8-pin plugs. Run the list after each change.',
            hint: 'A list that works: `am5-8`, `am5-matx`, `ddr5-32`, `mid`, `nvme-1000`, `650`, `matx` and `tower`. That comes to £1,230.',
            sol: `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: matx\ncooler: tower` }
        ]
      },
      {
        id: 'pc9l2', title: 'Quiet by design', blurb: 'What makes a PC loud, and how to choose one that isn’t',
        steps: [
          { t: 'learn', h: 'Measuring noise',
            md: 'Noise is measured in decibels, dB. The scale is steep: every 10 dB more sounds about twice as loud. A quiet bedroom is about 25 dB, 30 dB is a hush you can hear if you listen for it, and 40 dB is plainly there.\n\nIn a PC, the loudest part is the one you hear. The checker’s summary gives the noise flat out, and here it’s the graphics card that sets it.',
            code: P3_GAME },
          { t: 'choice', q: 'One PC makes 30 dB and another makes 40 dB. How do they compare?',
            opts: ['The second sounds about twice as loud', 'The second is a third louder', 'The second sounds about ten times as loud', 'There’s no difference you could hear'], a: 0,
            why: 'Ten decibels is roughly a doubling of loudness to the ear. That’s why a few decibels are worth paying for.' },
          { t: 'learn', h: 'Big and slow beats small and fast',
            md: 'A fan’s noise comes mostly from its speed. A large fan moves the same air as a small one while turning far more slowly, and a cooler rated well above what the chip gives off can let its fan idle.\n\nSo the quiet choice is a bigger cooler than you strictly need. In the list, each cooler’s noise isn’t shown, but the summary changes when you swap one for another: try it.',
            code: `cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: quiet` },
          { t: 'learn', h: 'The case, and the graphics card',
            md: 'Two more things matter. A sound-damped case has dense panels that take a few decibels off whatever is inside, at the price of slightly warmer parts.\n\nAnd in a gaming PC the graphics card is usually the loudest thing in the box, so a quieter CPU cooler alone changes nothing. A bigger card doing the same work runs its fans more slowly, and so does capping a game’s frame rate.',
            code: `case: ?` },
          { t: 'choice', q: 'Someone fits a large quiet cooler, and their gaming PC is exactly as loud as before in games. Why?',
            opts: ['The graphics card was the loudest part, and still is', 'Quiet coolers take a week to settle', 'The new cooler needs more thermal paste', 'The case fans have slowed down to match'], a: 0,
            why: 'You hear the loudest part. Until that one is dealt with, quietening the others makes no difference you can hear.' },
          { t: 'blank', q: 'Pick the quietest cooler for this 65 W office PC', code: `cpu: am5-6\nboard: am5-atx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: ___`, gaps: ['quiet'],
            opts: ['quiet', 'stock', 'lowprofile', 'aio-240'],
            why: 'The large tower has far more capacity than a 65 W chip needs, so its fan barely turns. A liquid cooler adds the hum of a pump.' },
          { t: 'code', q: 'Plan a PC for a recording room: no graphics card, 25 dB or less flat out, 16 GB of memory and 1 TB of storage, for £650 or less.',
            starter: `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 650, gpu: 'none', quiet: 25, min: { ram: 16, storage: 1000 } },
            nudge: 'Only one cooler is quiet enough, and it’s tall. Check which cases have the height for it.',
            hint: 'The `quiet` cooler is 165 mm tall, which needs the `atx` case. With `am5-6`, `am5-matx`, `ddr5-16`, `nvme-1000` and `450`, it comes to £615.',
            sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: quiet` },
          { t: 'fix', q: 'This gaming PC makes 34 dB flat out, and it sits on the desk. Bring it down to 31 dB or less, keeping the CPU, the board and a mid-range graphics card.',
            starter: P3_GAME,
            rules: { quiet: 31, gpu: 2, keep: ['cpu: am5-8', 'board: am5-atx'] },
            nudge: 'The loudest part is the graphics card, and it’s staying. One of the cases takes a few decibels off everything inside it.',
            hint: 'Change the case line to `case: silent`. The damped case takes 3 dB off, which brings the card’s 34 dB down to 31.',
            sol: `cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: silent\ncooler: tower` }
        ]
      },
      {
        id: 'pc9l3', title: 'Small builds', blurb: 'When the case comes first, and everything else has to fit',
        steps: [
          { t: 'learn', h: 'Three numbers on the case',
            md: 'A PC the size of a shoebox can be as fast as a tower. It’s harder to plan, because three limits decide everything: how tall a cooler the case takes, how long a graphics card, and what size of power supply.\n\nThe smallest cases have no room for an ordinary supply. They take SFX, a smaller size with the same plugs.',
            code: `case: ?\npsu: ?` },
          { t: 'choice', q: 'What is an SFX power supply?',
            opts: ['A physically smaller supply, for small cases', 'A supply with extra plugs for graphics cards', 'A supply that makes no noise', 'A more efficient kind of supply'], a: 0,
            why: 'SFX is a size. An SFX supply does the same job with the same plugs in a much smaller box, and usually costs more for the same watts.' },
          { t: 'learn', h: 'The same heat in less space',
            md: 'A small case can’t hold a tall cooler, and a low cooler can’t shift as much heat. So the chip has to suit the cooler. A 65 W CPU is the natural choice: the low-profile cooler handles it with room to spare, where a 105 W chip would overwhelm it.\n\nThis list makes two mistakes of that kind. Run it, and read the crosses.',
            code: P3_TINYBAD },
          { t: 'choice', q: 'A tiny case takes coolers up to 67 mm tall. The low-profile cooler is 65 mm and rated for 95 W. Which CPU suits it?',
            opts: ['A 65 W one', 'A 105 W one', 'A 170 W one', 'Any: the case fans make up the difference'], a: 0,
            why: 'The cooler’s rating has to cover what the chip gives off, and 65 W leaves a margin that keeps the fan slow. Case fans help the air move through, but they can’t stand in for a cooler that’s too small.' },
          { t: 'order', norun: true, q: 'A small build is planned in a different order from a big one. Put the choices in the order to make them.',
            lines: ['Choose the case, and note its three limits', 'Choose a cooler that fits, and a CPU that suits the cooler', 'Choose a graphics card short enough to fit', 'Choose a power supply of the right size and strength'],
            why: 'In a tower you choose the parts and then find a case to hold them. In a small build the case rules, so it comes first, and each later choice is made inside its limits.' },
          { t: 'choice', q: 'A graphics card is 300 mm long, and the case has room for 305 mm. Is that a good fit?',
            opts: ['It fits, though with almost nothing to spare for the power cable', 'No: a card needs 20 mm clear at each end', 'Yes: any card under the limit fits comfortably', 'Only if the card is fitted before the board'], a: 0,
            why: 'The checker passes it, and it will go in. But 5 mm is tight, and cables that plug into the end or the side of a card need room too. In a small build, check the card’s thickness and where its power plug sits as well as its length.' },
          { t: 'fix', q: 'This shoebox PC fails two checks. Make it work, keeping the tiny case, the board and a graphics card.',
            starter: P3_TINYBAD,
            rules: { tiny: true, gpu: 1, keep: ['case: tiny', 'board: am5-itx'] },
            nudge: 'One cross is about heat, and the fix is a cooler-running chip. The other is about the size of the power supply.',
            hint: 'Change to `cpu: am5-6`, which the low-profile cooler can handle, and to `psu: sfx-600`, the size the tiny case takes.',
            sol: `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\ngpu: entry\nstorage: nvme-1000\npsu: sfx-600\ncase: tiny\ncooler: lowprofile` },
          { t: 'code', q: 'Plan a living-room PC in the tiny case: Wi-Fi, a mid-range graphics card or better, 32 GB of memory and 1 TB of storage, for £1,350 or less.',
            starter: `cpu: \nboard: \nram: \ngpu: \nstorage: \npsu: \ncase: tiny\ncooler: `,
            rules: { max: 1350, tiny: true, wifi: true, gpu: 2, min: { ram: 32, storage: 1000 } },
            nudge: 'Start from the case’s limits: an SFX supply, a cooler under 67 mm, and a card under 305 mm. Write `board: ?` to see which boards have Wi-Fi.',
            hint: 'A list that works: `am5-6`, `am5-itx`, `ddr5-32`, `mid`, `nvme-1000`, `sfx-600`, `tiny` and `lowprofile`. That comes to £1,275.',
            sol: `cpu: am5-6\nboard: am5-itx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: sfx-600\ncase: tiny\ncooler: lowprofile` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'pc10', title: 'Storage that lasts',
    lessons: [
      {
        id: 'pc10l1', title: 'Two disks are safer than one', blurb: 'What RAID does, and what it doesn’t',
        steps: [
          { t: 'learn', h: 'Every drive fails in the end',
            md: 'Hard disks have moving parts and wear out. SSDs wear in a different way, a little with every write. The question is only when, so anything you’d hate to lose shouldn’t sit on a single drive.\n\nRAID joins several disks so that they work as one. The simplest kind is a mirror, called RAID 1: two disks of the same size, each holding a full copy. If one dies, the other carries on, and you swap the dead one without losing a file.',
            code: P3_SRV1 },
          { t: 'choice', q: 'Two 4 TB disks are set up as a mirror. How much can you store on them?',
            opts: ['4 TB: each disk holds a copy of the same data', '8 TB: the two are added together', '2 TB: half of each disk is kept spare', '6 TB: a quarter is used for checking'], a: 0,
            why: 'A mirror spends half its space on safety. You pay for 8 TB and get 4 TB that survives a disk dying.' },
          { t: 'learn', h: 'The other kinds',
            md: '**RAID 0** spreads data across two disks or more for speed, with no copy of anything. If any disk fails, everything is gone, so it’s riskier than a single disk.\n\n**RAID 5** needs three disks or more. It keeps enough extra information to rebuild any one disk that fails, and costs you one disk’s worth of space.\n\n**RAID 6** survives any two failures, and needs four disks or more. **RAID 10** needs four or more too, and survives two only when they’re in different mirrored pairs.',
            code: `storage: ?` },
          { t: 'choice', q: 'Which of these is riskier than keeping everything on one ordinary disk?',
            opts: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6'], a: 0,
            why: 'RAID 0 needs every one of its disks to stay alive, so two disks give twice the chance of losing the lot. It’s for scratch space that has to be fast and can be made again.' },
          { t: 'learn', h: 'RAID is not a backup',
            md: 'A mirror protects against one thing: a disk dying. Delete a file by mistake, and it’s deleted from both disks at the same moment. Ransomware scrambles both. A fire, a theft or a power surge takes both.\n\nSo a mirror keeps you running, and a backup, kept somewhere else, is what gets your files back. You need both, and the backup is the one that matters more.',
            code: P3_SRV1 },
          { t: 'choice', q: 'A family keeps its photos on a mirrored pair of disks and nowhere else. Someone deletes a folder by accident. What happens?',
            opts: ['The folder is gone from both disks at once', 'The second disk still has it', 'The mirror asks before it deletes', 'The folder can be rebuilt from the other disk'], a: 0,
            why: 'A mirror copies every change the moment it happens, mistakes included. Only a backup, taken earlier and kept apart, still has the folder.' },
          { t: 'fix', q: 'This office PC holds the firm’s records on one small drive. Add a mirrored pair of hard disks, 4 TB or more each, and keep the SSD for the system.',
            starter: P3_OFFICE,
            rules: { mirror: 4000, ssd: true, keep: ['storage: nvme-500'] },
            nudge: 'A mirror is two hard disks of the same size. Each part goes on a line of its own, so the list will have three storage lines.',
            hint: 'Add two lines, each saying `storage: hdd-4000`. The case has two bays for hard disks, which is just enough.',
            sol: P3_SRV1 },
          { t: 'code', q: 'Plan a PC for a video editor who can’t afford to lose work: an NVMe drive of 2 TB or more to work from, and a mirrored pair of 8 TB hard disks behind it. At least 8 cores and 32 GB of memory.',
            starter: `cpu: \nboard: \nram: \nstorage: \nstorage: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { mirror: 8000, min: { cores: 8, ram: 32 } }, must: [[/storage\s*:\s*nvme-(2000|4000)/, 'The working drive should be an NVMe one of 2 TB or more, such as `storage: nvme-2000`.']],
            nudge: 'Three storage lines: the fast drive, and the same big hard disk twice. An 8-core chip needs more than the boxed cooler.',
            hint: 'A list that works: `am5-8`, `am5-matx`, `ddr5-32`, `nvme-2000`, `hdd-8000` twice, `450`, `matx` and `tower`.',
            sol: `cpu: am5-8\nboard: am5-matx\nram: ddr5-32\nstorage: nvme-2000\nstorage: hdd-8000\nstorage: hdd-8000\npsu: 450\ncase: matx\ncooler: tower` }
        ]
      },
      {
        id: 'pc10l2', title: 'A home server', blurb: 'A PC that’s always on, and what that changes',
        steps: [
          { t: 'learn', h: 'A different kind of PC',
            md: 'A home server sits in a cupboard and is never switched off. It holds the household’s files and backups, and perhaps its films and music. Nobody sits in front of it, so what makes a good one is different.\n\nSpeed barely matters. What matters is the power it draws doing nothing, because that’s what it does most of the day; room for disks; and quiet. The checker’s summary gives the idle draw.',
            code: P3_SRV1 },
          { t: 'learn', h: 'What always-on costs',
            md: 'A device drawing 1 W all year uses about 8.8 units of electricity, because there are 8,760 hours in a year. So multiply the idle watts by 8.8 for the units used in a year, and by the price of a unit for the bill.\n\nAt 40 W, that’s about 350 units a year. If a unit cost 25p, it would be about £88 a year, every year. A graphics card it doesn’t need, idling at 12 W, would add another £26.',
            code: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\ngpu: mid\nstorage: nvme-500\nstorage: hdd-4000\nstorage: hdd-4000\npsu: 650\ncase: matx\ncooler: stock` },
          { t: 'type', q: 'A server idles at 50 W. Using the rule of 8.8 units a year for each watt, how many units of electricity does it use in a year?', answers: ['440', '440 units', '440 kWh', '438', '438 units', '438 kWh'],
            why: '50 × 8.8 = 440. The exact figure is 438, from 50 W × 8,760 hours ÷ 1,000. Work it out before buying anything that will never be switched off.' },
          { t: 'choice', q: 'Why does a home server usually have no graphics card?',
            opts: ['Nothing looks at its screen, and the card would draw power all day', 'Graphics cards can’t run without a monitor', 'Servers aren’t allowed them', 'A graphics card would slow the disks down'], a: 0,
            why: 'It’s set up once and then reached over the network. The graphics built into the CPU are plenty for the setting up, and add nothing to the bill.' },
          { t: 'learn', h: 'Room for disks',
            md: 'Hard disks need three things: a bay in the case to sit in, a SATA port on the board to plug into, and a power plug. Ordinary cases have two to four bays, and a server case has six or more.\n\nPlan for growth. A server that starts with two disks tends to want four within a couple of years.',
            code: `case: ?\nboard: ?` },
          { t: 'choice', q: 'A server should be joined to the network by cable, not Wi-Fi, where that’s possible. Why?',
            opts: ['A cable is faster and steadier, and every backup passes through it', 'Wi-Fi can’t carry files over 4 GB', 'Servers use too much power for Wi-Fi', 'A cable keeps the server cooler while it works'], a: 0,
            why: 'Everything the household stores or fetches goes through that one link. A cable gives it full speed all the time, and leaves the Wi-Fi’s air time for the devices that have no choice.' },
          { t: 'code', q: 'Plan a home server: a mirrored pair of 8 TB hard disks, an SSD for the system to start from, and no graphics card. It should idle at 45 W or less, and cost £900 or less.',
            starter: `cpu: \nboard: \nram: \nstorage: \nstorage: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 900, gpu: 'none', mirror: 8000, ssd: true, idle: 45 },
            nudge: 'A 65 W chip with built-in graphics idles lowest. Three storage lines: a small SSD, and the same big hard disk twice.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-500`, `hdd-8000` twice, `450`, `matx` and `stock`. It idles at about 40 W and costs £795.',
            sol: `cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-500\nstorage: hdd-8000\nstorage: hdd-8000\npsu: 450\ncase: matx\ncooler: stock` }
        ]
      },
      {
        id: 'pc10l3', title: 'Build: a server that grows', blurb: 'Three stages: start small, add disks, and make it quiet', build: true,
        steps: [
          { t: 'learn', h: 'From two disks to the living room',
            md: 'This build follows one home server through three stages: a modest start, the day it fills up, and the day it has to move out of the cupboard and sit where people can hear it.\n\nYour list carries over from each stage to the next. Watch which parts each change forces you to replace.',
            code: `storage: ?\ncase: ?` },
          { t: 'code', q: 'Stage 1. A first server for £700 or less: a mirrored pair of 4 TB hard disks, an SSD for the system, no graphics card, and an idle draw of 45 W or less.',
            starter: `cpu: \nboard: \nram: \nstorage: \nstorage: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 700, gpu: 'none', mirror: 4000, ssd: true, idle: 45 },
            nudge: 'The chip needs built-in graphics, since there’s no card. A small SSD, and the same 4 TB disk twice.',
            hint: 'A list that works: `am5-6`, `am5-matx`, `ddr5-16`, `nvme-500`, `hdd-4000` twice, `450`, `matx` and `stock`. That comes to £665.',
            sol: P3_SRV1 },
          { t: 'code', carry: true, q: 'Stage 2. Two years on, it’s full. Add a second mirror, of 8 TB disks, beside the first, so that it holds four hard disks. Keep it under 55 W idle, and £1,050 or less in total.',
            starter: P3_SRV1,
            rules: { max: 1050, gpu: 'none', disks: 4, mirror: 8000, ssd: true, idle: 55 },
            nudge: 'Four hard disks need four bays. Run the list after adding the disks, and see what the case says.',
            hint: 'Add two lines of `storage: hdd-8000`, and change to `case: server`, which has six bays. That comes to £1,015.',
            sol: P3_SRV2 },
          { t: 'code', carry: true, q: 'Stage 3. The cupboard is needed, and the server moves to the living room. Bring it down to 26 dB or less flat out, keeping all four disks, 55 W idle or less, and £1,150 or less in total.',
            starter: P3_SRV2,
            rules: { max: 1150, gpu: 'none', disks: 4, mirror: 8000, ssd: true, idle: 55, quiet: 26 },
            nudge: 'Only one cooler is quiet enough, and it’s too tall for the server case. You need a case with both the height and four bays.',
            hint: 'Change to `cooler: quiet`, and to `case: atx`, which takes a 165 mm cooler and has four bays. That comes to £1,060.',
            sol: P3_SRV3,
            why: 'The board, the chip, the memory and every disk lasted through all three stages. Only the box and the cooler changed, because only the room it lived in did.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'pc11', title: 'Finding faults',
    lessons: [
      {
        id: 'pc11l1', title: 'A PC that won’t start', blurb: 'Read what it’s telling you, then change one thing at a time',
        steps: [
          { t: 'learn', h: 'The order a PC wakes up in',
            md: 'When you press the power button, the board tests its parts in a fixed order before anything reaches the screen: the CPU, then the memory, then the graphics, then a drive to start from. Many boards have four small lights for exactly this, marked CPU, DRAM, VGA and BOOT.\n\nEach lights up while its test runs. A light that stays on shows where the board got stuck, and that tells you which part to look at first.',
            code: `cpu: am5-6\nboard: am5-atx\nram: ddr4-32\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: stock` },
          { t: 'choice', q: 'The fans spin, the screen stays black, and the board’s DRAM light stays on. Where do you look first?',
            opts: ['The memory: is it the right type, and pushed fully home?', 'The graphics card, and its power cables', 'The drive holding the system files', 'The power supply and its switch'], a: 0,
            why: 'The board passed the CPU and stopped at the memory. Memory that isn’t clicked in at both ends is one of the commonest causes of a new build that won’t start.' },
          { t: 'learn', h: 'Strip it down',
            md: 'With no lights to go by, cut the PC down to the least it needs to start: the board, the CPU with its cooler, one stick of memory, and the power supply. Use the board’s own video socket if the CPU has graphics built in.\n\nIf that starts, the fault is in something you took out. Put the parts back one at a time, and the one that stops it is found.',
            code: `cpu: am5-6\nboard: am5-atx\nram: ddr5-16\npsu: 450` },
          { t: 'choice', q: 'Why put the parts back one at a time, and not all together?',
            opts: ['So that when it stops working, you know which part did it', 'To give the board time to cool between parts', 'Because the board can only detect one new part a day', 'To keep static electricity down'], a: 0,
            why: 'Change two things and you can’t tell which one mattered. One change, one test: it feels slow, and it’s the quickest way to a certain answer.' },
          { t: 'order', norun: true, q: 'A PC that worked yesterday shows nothing today. Put the checks in order, cheapest and likeliest first.',
            lines: ['Check the power and monitor cables at both ends', 'Look at the board’s lights, or listen for beeps', 'Reseat the memory and the graphics card', 'Strip it down to the least it needs, and add parts back one by one'],
            why: 'Loose cables cost nothing to check and cause a great many faults. Each step after that takes longer, so it comes later. Buying a new part comes last of all.' },
          { t: 'fix', q: 'A newly built PC sticks with its DRAM light on. Its parts list shows why. Put it right, keeping the CPU and the board.',
            starter: `cpu: am5-6\nboard: am5-atx\nram: ddr4-32\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: stock`,
            rules: { keep: ['cpu: am5-6', 'board: am5-atx'], min: { ram: 32 } },
            nudge: 'Run the list and read the cross. The two kinds of memory have their notch in different places, and neither fits the other’s slot.',
            hint: 'Change the memory line to `ram: ddr5-32`. An AM5 board takes DDR5 only.',
            sol: `cpu: am5-6\nboard: am5-atx\nram: ddr5-32\nstorage: nvme-1000\npsu: 450\ncase: atx\ncooler: stock` },
          { t: 'fix', q: 'This one sticks with the VGA light on, and no picture from any socket. Make it show a picture, keeping the CPU and the board, for £650 or less in total.',
            starter: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\nstorage: nvme-500\npsu: 450\ncase: matx\ncooler: stock`,
            rules: { max: 650, keep: ['cpu: am4-6', 'board: am4-matx'] },
            nudge: 'Run the list and read the cross. This chip has no graphics of its own, so something else has to drive the monitor.',
            hint: 'Add a line saying `gpu: entry`. Nothing else needs to change, and it comes to £625.',
            sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: nvme-500\npsu: 450\ncase: matx\ncooler: stock` }
        ]
      },
      {
        id: 'pc11l2', title: 'Crashes under load', blurb: 'Fine on the desktop, and down the moment it works hard',
        steps: [
          { t: 'learn', h: 'Three suspects',
            md: 'A PC that’s fine for email and falls over in a game or a long export is under-supplied with something that only heavy work demands. There are three usual suspects.\n\n**Power.** The supply can’t deliver what the parts draw flat out. The PC switches off or restarts, with no warning and no error.\n**Heat.** A part overheats. First it slows down, and if that isn’t enough it shuts off to save itself.\n**Memory.** A faulty stick, or a speed setting that’s too ambitious. This one gives crashes at random, and files that go bad.',
            code: `cpu: am5-12\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 750\ncase: atx\ncooler: tower` },
          { t: 'choice', q: 'A PC switches off dead the moment a game loads, with no message, and starts again normally. Which suspect is the likeliest?',
            opts: ['Power: the supply can’t meet the sudden demand', 'Memory: a stick has failed under load', 'Heat: the CPU has overheated', 'The game itself, with a bug in it'], a: 0,
            why: 'Heat takes time to build, so an instant shut-off points at power. A supply that’s too small, or missing the right plug for the graphics card, cuts out the moment the card draws its full load.' },
          { t: 'learn', h: 'Headroom',
            md: 'A supply shouldn’t run at its limit. The checker adds up what the parts draw and asks for about a third more, for three reasons: parts draw brief peaks above their rating, a supply is at its most efficient and its quietest around half load, and it loses a little strength with age.\n\nThe plug matters as much as the watts. A high-end card needs the 12V-2x6 plug, pushed fully home: a plug left part-way in, or an adapter from older plugs, is a known cause of melted connectors.',
            code: `psu: ?` },
          { t: 'learn', h: 'Testing each suspect',
            md: 'Each suspect has its test, and all the tools are free.\n\nFor heat, watch the temperatures while a stress test loads the CPU or the graphics card. If a part climbs past 90 °C and the crash follows, you’ve found it.\n\nFor memory, run a memory test overnight. A single error means a bad stick or a bad setting: switch the memory’s speed profile off in the BIOS and test again.\n\nPower has no simple test. It’s what’s left when heat and memory are cleared, and the sums in the checker are the best evidence.',
            code: `cooler: ?` },
          { t: 'choice', q: 'A memory test shows errors. With the memory’s speed profile switched off in the BIOS, it shows none. What does that tell you?',
            opts: ['The sticks work, but not at that profile’s speed on this board', 'The sticks are faulty, and need replacing', 'The CPU is overheating during the test', 'The test is unreliable and can be ignored'], a: 0,
            why: 'The profile is a tested overclock, and not every board and chip manages every profile. Run the memory a step slower, or update the BIOS, which often improves memory support.' },
          { t: 'fix', q: 'This PC restarts whenever its graphics card works hard. The parts list shows why. Put it right, keeping the CPU, the board and the high-end card.',
            starter: `cpu: am5-12\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 750\ncase: atx\ncooler: tower`,
            rules: { gpu: 3, keep: ['cpu: am5-12', 'board: am5-atx'] },
            nudge: 'Run the list. The supply’s watts pass, and one cross remains: it’s about the plug the card needs.',
            hint: 'Change to `psu: 850`. It’s the only supply with the 12V-2x6 plug a high-end card takes.',
            sol: `cpu: am5-12\nboard: am5-atx\nram: ddr5-32\ngpu: high\nstorage: nvme-1000\npsu: 850\ncase: atx\ncooler: tower` },
          { t: 'fix', q: 'This one shuts down ten minutes into any long job. There are two faults in the list, one of heat and one of power. Fix both, keeping the CPU, the board, the graphics card and the case.',
            starter: `cpu: am5-12\nboard: am5-matx\nram: ddr5-64\ngpu: mid\nstorage: nvme-2000\npsu: 550\ncase: matx\ncooler: lowprofile`,
            rules: { gpu: 2, keep: ['cpu: am5-12', 'board: am5-matx', 'case: matx'] },
            nudge: 'Two crosses: the cooler’s rating against the chip, and the supply’s size against what everything draws. The new cooler has to fit this case.',
            hint: 'Change to `cooler: tower`, which handles 170 W and fits at 158 mm, and to `psu: 650`, which covers the 465 W the parts draw with room to spare.',
            sol: `cpu: am5-12\nboard: am5-matx\nram: ddr5-64\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: matx\ncooler: tower` }
        ]
      },
      {
        id: 'pc11l3', title: 'Slow, not broken', blurb: 'Find the part that’s holding the rest back',
        steps: [
          { t: 'learn', h: 'One part at its limit',
            md: 'A slow PC is usually a PC with one part at full stretch while the others wait for it. That part is the bottleneck, and money spent anywhere else is wasted.\n\nThe system shows you which it is. Windows has Task Manager, and every system has something like it: four figures, for the CPU, the memory, the disk and the graphics card. Open it while the PC is being slow, and see which one is at 100%.',
            code: P3_OLD },
          { t: 'choice', q: 'In a game, the graphics card sits at 60% and the CPU at 100%. Which upgrade would raise the frame rate?',
            opts: ['A faster CPU', 'A faster graphics card', 'More memory', 'A faster drive'], a: 0,
            why: 'The card has capacity to spare and is waiting for the CPU to feed it. A new card would wait just the same. The part at 100% is the one to change.' },
          { t: 'learn', h: 'When memory runs out',
            md: 'When programs need more memory than the PC has, the system starts using the drive as overflow. A drive is hundreds of times slower than memory, so everything crawls, and the drive light never goes out.\n\nThe sign is memory at 90% or more with the disk busy at the same time. Closing programs fixes it for now, and more memory fixes it for good.',
            code: `ram: ?` },
          { t: 'learn', h: 'The hard disk tax',
            md: 'A PC that starts from a hard disk takes minutes to boot, and seconds to open anything, however good its other parts are. The disk shows 100% busy while everything else idles.\n\nMoving the system to an SSD is the biggest single improvement an old PC can have. The hard disk stays, as cheap space for files that don’t need speed.',
            code: `storage: ?` },
          { t: 'choice', q: 'A five-year-old PC takes three minutes to start. Its disk shows 100% busy, and its CPU 10%. What’s the fix?',
            opts: ['Move the system onto an SSD', 'A faster CPU', 'A bigger power supply', 'A new graphics card'], a: 0,
            why: 'The CPU is waiting for the disk. An SSD costs little and makes an old PC feel new, because nearly everything a PC does starts with reading from its drive.' },
          { t: 'choice', q: 'A PC has become slow over a year, with the same parts and the same work. Nothing shows 100%. What do you check first?',
            opts: ['What starts with the system, and the dust in the cooler', 'Whether the CPU has worn out with use', 'Whether some of the memory has failed', 'Whether the monitor is starting to fail'], a: 0,
            why: 'Chips don’t slow down with age. What changes over a year is the software, with more and more starting in the background, and the dust, which makes parts run hot and slow themselves down.' },
          { t: 'fix', q: 'This old PC runs its system from a slow SATA drive, and its owner edits photos that fill its 16 GB of memory. Fix both bottlenecks for £950 or less in total, keeping the CPU, the board, the graphics card and both drives it has.',
            starter: P3_OLD,
            rules: { max: 950, min: { ram: 32 }, keep: ['cpu: am4-6', 'board: am4-matx', 'gpu: entry', 'storage: sata-1000', 'storage: hdd-4000'] }, must: [[/storage\s*:\s*nvme-/, 'Add an NVMe drive for the system: `storage: nvme-1000`.']],
            nudge: 'Two parts are at their limit: the drive the system starts from, and the memory. This board takes DDR4, and has one M.2 slot.',
            hint: 'Change to `ram: ddr4-32`, and add a line saying `storage: nvme-1000`. The old drives stay for files.',
            sol: `cpu: am4-6\nboard: am4-matx\nram: ddr4-32\ngpu: entry\nstorage: sata-1000\nstorage: hdd-4000\nstorage: nvme-1000\npsu: 450\ncase: matx\ncooler: stock` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'pc12', title: 'Upgrade, or replace?',
    lessons: [
      {
        id: 'pc12l1', title: 'What carries over', blurb: 'Which parts outlive a PC, and which go together',
        steps: [
          { t: 'learn', h: 'Parts that last',
            md: 'A PC isn’t one thing that wears out together. Its parts age at very different rates, and the slow ones can serve two or three machines.\n\nA case lasts as long as boards keep their shape, which is decades. A good power supply lasts ten years. Drives move from PC to PC until they’re too small to bother with, and so does a graphics card until games outgrow it.',
            code: P3_OLD },
          { t: 'learn', h: 'Parts that go together',
            md: 'Three parts are tied to each other. A CPU fits one socket, a board has one socket and takes one type of memory. So when a new CPU needs a new socket, the board goes too, and if the new board takes a newer memory type, the memory goes as well.\n\nThat’s why the real price of a new CPU, on an old platform, is the price of three parts. It’s the single biggest step in any upgrade, and the one to plan for.',
            code: `cpu: am5-6\nboard: am4-matx\nram: ddr4-16` },
          { t: 'choice', q: 'Someone with an AM4 PC wants a current AM5 CPU. What else do they have to buy?',
            opts: ['An AM5 board, and DDR5 memory', 'Only an AM5 board', 'Only DDR5 memory', 'A new case and power supply'], a: 0,
            why: 'The new chip needs the new socket, and AM5 boards take DDR5, so the DDR4 sticks can’t follow. The case, the supply, the drives and the graphics card all carry over.' },
          { t: 'choice', q: 'Which of these is most likely to be worth keeping from a ten-year-old PC?',
            opts: ['The case', 'The CPU', 'The board', 'The memory'], a: 0,
            why: 'The CPU, the board and the memory are a ten-year-old platform, with no way forward. The case still holds a standard board, and may have years in it. A supply of that age has done its time, and should be retired.' },
          { t: 'learn', h: 'When to stop upgrading',
            md: 'An upgrade is worth it while it removes the bottleneck for much less than a new PC. It stops being worth it when the platform is the bottleneck, and every part you’d add is one you’d have to buy again for the next machine.\n\nA fair test: add up the upgrade. If it comes to more than half the price of a new PC that does the job, look hard at replacing, and carry the good parts across.',
            code: `cpu: ?\nboard: ?` },
          { t: 'choice', q: 'An old PC needs a new CPU, board and memory to do its job, costing £390. A new PC that does the job costs £700, and could reuse the old case, supply, drives and graphics card. What’s the sensible view?',
            opts: ['They’re the same thing: the £390 of parts in the old case is the new PC', 'Buy the complete new PC, to be safe', 'Do neither: the old PC should be kept as it is', 'Upgrade the memory only'], a: 0,
            why: 'A PC is its platform. Replace the CPU, the board and the memory, keep everything else, and you have a new PC in an old box, for the price of the three parts.' },
          { t: 'fix', q: 'Move this old PC to a current platform. It needs the AM5 socket and 32 GB of memory. Keep its graphics card, both drives, its supply and its case, and spend as little as you can: £950 or less in total.',
            starter: P3_OLD,
            rules: { max: 950, socket: 'AM5', min: { ram: 32 }, keep: ['gpu: entry', 'storage: sata-1000', 'storage: hdd-4000', 'psu: 450', 'case: matx'] },
            nudge: 'Three lines change together: the chip, the board for its socket, and the memory the board takes. The case decides which size of board.',
            hint: 'Change to `cpu: am5-6`, `board: am5-matx` and `ram: ddr5-32`. Everything else stays, and it comes to £920.',
            sol: P3_U1 }
        ]
      },
      {
        id: 'pc12l2', title: 'A workstation', blurb: 'A PC for work that takes hours, and can’t fail halfway',
        steps: [
          { t: 'learn', h: 'What paid work needs',
            md: 'A workstation is a PC that earns its keep: editing video, building software, working with huge images or sets of data. The jobs are long, and they use every core.\n\nSo the choices tilt. More cores, because the work splits across them. More memory, because the files are big. Fast storage with room to spare. And parts chosen to run for hours without a hiccup, because a crash at hour three costs real money.',
            code: `cpu: am5-12\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-4000\npsu: 550\ncase: atx\ncooler: tower` },
          { t: 'choice', q: 'A video export uses all 12 cores at 100% for two hours. What does that ask of the cooling?',
            opts: ['A cooler that can carry its full heat for hours, not just a burst', 'Nothing special: exports are light work', 'Only a bigger case with more room for air', 'Faster memory, so the export finishes sooner'], a: 0,
            why: 'A game loads the CPU in bursts. An export holds it flat out for hours, so the cooler has to handle the full 170 W continuously, and do it quietly enough to sit beside.' },
          { t: 'learn', h: 'Does it need a graphics card?',
            md: 'It depends on the work. Video effects, 3D and anything using AI lean on the graphics card, and a strong one saves hours. Compiling code, working with spreadsheets and most photo editing barely touch it, and the graphics built into the CPU will do.\n\nFind out what the software uses before spending £900 on a card that sits idle.',
            code: `gpu: ?` },
          { t: 'choice', q: 'A programmer’s builds take twenty minutes and use every core. Where should the money go?',
            opts: ['Cores and memory', 'The graphics card', 'A larger monitor', 'A liquid cooler'], a: 0,
            why: 'Compiling is CPU work, split across cores, with memory to hold it all. The graphics card isn’t involved, so money spent there buys nothing.' },
          { t: 'learn', h: 'Quiet counts double',
            md: 'Somebody sits beside a workstation all day, so its noise under load matters more than a gaming PC’s. Since the chip runs flat out for hours, the quiet answer is the one from the start of this level: far more cooler than the chip strictly needs, in a case that damps what’s left.',
            code: `cpu: am5-12\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-4000\npsu: 550\ncase: silent\ncooler: quiet` },
          { t: 'code', q: 'Plan a workstation for a programmer: 12 cores, 64 GB of memory, 4 TB of fast storage, and no graphics card. It should make 25 dB or less flat out, and cost £1,450 or less.',
            starter: `cpu: \nboard: \nram: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { max: 1450, gpu: 'none', quiet: 25, min: { cores: 12, ram: 64, storage: 4000 } }, must: [[/storage\s*:\s*nvme-/, 'The storage should be NVMe, for speed: `storage: nvme-4000`.']],
            nudge: 'The 12-core chip needs a cooler rated for 170 W, and only one of those is quiet enough. It’s tall, so check the case.',
            hint: 'A list that works: `am5-12`, `am5-atx`, `ddr5-64`, `nvme-4000`, `550`, `atx` and `quiet`. That comes to £1,265.',
            sol: `cpu: am5-12\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-4000\npsu: 550\ncase: atx\ncooler: quiet` },
          { t: 'code', q: 'Now one for a video editor, whose software leans on the graphics card: 12 cores, 64 GB of memory, a high-end card, 4 TB of NVMe storage, and 35 dB or less flat out.',
            starter: `cpu: \nboard: \nram: \ngpu: \nstorage: \npsu: \ncase: \ncooler: `,
            rules: { gpu: 3, quiet: 35, min: { cores: 12, ram: 64, storage: 4000 } }, must: [[/storage\s*:\s*nvme-/, 'The storage should be NVMe, for speed: `storage: nvme-4000`.']],
            nudge: 'A high-end card makes 38 dB by itself, so the case has to take some of that off. The card is long, and needs its own plug from the supply.',
            hint: 'A list that works: `am5-12`, `am5-atx`, `ddr5-64`, `high`, `nvme-4000`, `850`, `silent` and `quiet`. The damped case brings 38 dB down to 35.',
            sol: `cpu: am5-12\nboard: am5-atx\nram: ddr5-64\ngpu: high\nstorage: nvme-4000\npsu: 850\ncase: silent\ncooler: quiet` }
        ]
      },
      {
        id: 'pc12l3', title: 'Build: one PC, three upgrades', blurb: 'Three stages: a new platform, a new card, and a new job', build: true,
        steps: [
          { t: 'learn', h: 'The same box, five years on',
            md: 'This build takes one old PC through three upgrades over several years. Each stage has something it must keep, because that’s what an upgrade is: the art of changing as little as you can.\n\nYour list carries over from each stage to the next. By the end, count how many of the original parts are still inside.',
            code: P3_OLD },
          { t: 'code', q: 'Stage 1. The platform. Move it to the AM5 socket with 32 GB of memory, keeping its graphics card, both drives, its supply and its case, for £950 or less in total.',
            starter: P3_OLD,
            rules: { max: 950, socket: 'AM5', min: { ram: 32 }, keep: ['gpu: entry', 'storage: sata-1000', 'storage: hdd-4000', 'psu: 450', 'case: matx'] },
            nudge: 'The chip, the board and the memory change together. The case takes a Micro-ATX board.',
            hint: 'Change to `cpu: am5-6`, `board: am5-matx` and `ram: ddr5-32`. That comes to £920.',
            sol: P3_U1 },
          { t: 'code', carry: true, q: 'Stage 2. The card. A 1440p monitor arrives, and it needs a mid-range graphics card or better. Keep the new platform, both drives and the case, for £1,200 or less in total.',
            starter: P3_U1,
            rules: { max: 1200, gpu: 2, min: { ram: 32 }, keep: ['cpu: am5-6', 'board: am5-matx', 'storage: sata-1000', 'storage: hdd-4000', 'case: matx'] },
            nudge: 'Swap the card, run the list, and read what the power supply says. The old supply has served two platforms, and this is where it retires.',
            hint: 'Change to `gpu: mid`, and to `psu: 650`, which has the two 8-pin plugs the card needs. That comes to £1,155.',
            sol: P3_U2 },
          { t: 'code', carry: true, q: 'Stage 3. The job. The owner starts editing video for a living. Give it 12 cores and a fast NVMe drive of 2 TB or more, keeping the board, the memory, the card, both old drives and the case.',
            starter: P3_U2,
            rules: { gpu: 2, min: { cores: 12, ram: 32 }, keep: ['board: am5-matx', 'ram: ddr5-32', 'gpu: mid', 'storage: sata-1000', 'storage: hdd-4000', 'case: matx'] }, must: [[/storage\s*:\s*nvme-(2000|4000)/, 'Add an NVMe drive of 2 TB or more: `storage: nvme-2000`.']],
            nudge: 'The new chip drops into the same socket, which is the reward for stage 1. It gives off 170 W, so look at the cooler, and then at what the supply says.',
            hint: 'Change to `cpu: am5-12` and `cooler: tower`, and add a line saying `storage: nvme-2000`. The 650 W supply covers the 465 W the parts now draw.',
            sol: P3_U3,
            why: 'That completes Level 3. The case and two drives came all the way from the first machine, and the board from stage 1 took a chip twice as strong without complaint. Choosing parts well comes down to knowing which ones you’re buying for five years and which for ten.' }
        ]
      }
    ]
  }
);
