/* Photographs for the PC hardware and Networking lessons. The pictures themselves are data in photos.js (written by gen_photos.py);
   this file gives each one its size, the words a screen reader says in its place, its caption, and the teaching card it sits on.
   Nine are from the WordPress Photo Directory, where all pictures are released under CC0. Sixteen are from Wikimedia Commons: two are CC0, and
   the rest are CC BY or CC BY-SA, which ask for a credit. Those carry one under the picture (`by`, with the author's name in `who` where it's
   known), and every picture is listed in LOOP_PHOTO_CREDITS, which the settings screen shows. The owner read the licence on the first five
   Commons pages on 8 December 2026. The other eleven were found on 9 December, when the workspace could read Commons: each licence and author
   is the one on the file's own page, and photos/make_commons.py made them from 1280-pixel copies.
   Keys in MAP are 'lessonId#step', counting steps from 1, as in ext-zzfigs.js. */
var LOOP_PHOTO_WORDS = {
    'ph-dust': [760, 797, 'A photograph looking down into an old desktop PC with its side off. A thick layer of brown dust covers the floor of the case, the cover over the cooler and the cables.',
      'What a few years without cleaning looks like. Dust this thick blankets the cooler and holds the heat in.'],
    'ph-laptop': [840, 630, 'A photograph of the inside of a laptop. Two green memory modules sit side by side in their slots, below a flat black heat pipe, with a small wireless card to their left.',
      'Inside a laptop whose memory can be changed: two modules, each in a slot. In many thin laptops the memory is soldered to the board instead.'],
    'ph-sodimm': [840, 405, 'A photograph of a laptop memory module held between gloved fingers. It is a small blue circuit board with eight black chips, and along its bottom edge is a row of gold contacts with a notch cut into it.',
      'A laptop memory module. The notch in the row of gold contacts is what stops it going into a slot of the wrong generation.'],
    'ph-pair': [800, 409, 'A photograph of two identical green laptop memory modules lying side by side.',
      'A matched pair. Two the same, bought together, is the arrangement a board runs best.'],
    'ph-video': [760, 622, 'A close photograph of the corner of a circuit board. At its edge is a blue VGA socket with a second video socket beside it, and pink and green audio sockets behind.',
      'The blue socket is VGA, the old analogue way to connect a monitor. A modern monitor wants DisplayPort or HDMI.'],
    'ph-rack': [760, 763, 'A photograph of a rack of ten flat servers stacked one above another, labelled DS01 to DS10, with a network switch and bundles of red and blue cables across the middle.',
      'Servers at work: ten flat PCs in a rack, each with rows of drive bays across the front. A home server does the same job on a far smaller scale.'],
    'ph-router': [840, 579, 'A photograph of the back of a small black router with two aerials. Its four orange network sockets are labelled LAN1, LAN2, LAN3 and LAN4/WAN.',
      'The back of a small router. Devices plug into the LAN sockets. On this one the last socket doubles as WAN: the way out.'],
    'ph-cabinet': [840, 624, 'A photograph of a small wall cabinet with a network switch of sixteen sockets inside it. On top stand a white box and a router with aerials, joined to the switch by cables.',
      'The jobs in separate boxes: a switch with sixteen sockets in the cabinet, and a router with its aerials on top.'],
    'ph-tangle': [800, 680, 'A photograph of a network cabinet in which dozens of grey cables hang in loops and knots across the front of the switches and patch panels.',
      'Why the last step matters. In a cabinet like this, with nothing labelled or written down, every fault starts with finding the right cable.'],
    'ph-m2': [680, 330, 'A photograph of an M.2 solid-state drive with its label off: a narrow green circuit board about the length of a finger, with four black chips along it and a row of gold contacts at one end.',
      'An NVMe drive with its label off. The gold edge on the left slides into the M.2 slot, and one screw at the other end holds it flat.'],
    'ph-board': [737, 349, 'A photograph of a bare motherboard. The square CPU socket is near the middle with memory slots on either side of it, a row of long expansion slots runs across the right half, and the sockets for the back of the case line the near edge.',
      'A bare board. The square in the middle is the CPU socket, the part that has to match the processor.'],
    'ph-plug': [800, 600, 'A close photograph of a network cable plugged into the side of a laptop. The clear plastic plug glows green from the link light beside the socket.',
      'A network cable in its socket. The small light beside it shows that the link is up, and it flickers as data passes.'],
    'ph-fibre': [800, 533, 'A photograph of a bundle of fine optical fibres fanning out in the dark, each strand tipped with a bright point of blue-white light.',
      'Optical fibre: strands of glass that carry data as pulses of light. Most of the internet’s long journeys are made this way.'],
    'ph-tidy': [800, 600, 'A photograph of a network cabinet with its door open. Patch panels fill the upper shelves and two switches sit below them, joined by short grey cables bundled into neat loops.',
      'Switches in a cabinet at work. Each short cable joins a socket on a patch panel, which leads to a wall socket somewhere in the building, to a socket on a switch.'],
    'ph-socket': [760, 435, 'A photograph of an empty CPU socket on a motherboard, a square of tiny gold contacts under a metal frame, with a CPU held beside it between finger and thumb. A small triangle is printed on one corner of the CPU.',
      'A socket and the CPU that drops into it. The small triangle on the CPU’s corner lines up with a mark on the socket.'],
    'ph-dimm': [800, 331, 'A close photograph of a motherboard with four long, empty memory slots side by side. Each slot has a white clip at each end.',
      'Memory slots, with a clip at each end. A stick pushes straight down until both clips snap shut.'],
    'ph-boxcool': [560, 632, 'A photograph of the underside of a small round CPU cooler: a copper disc in the middle with grey stripes of thermal paste on it, inside a ring of black fins, with four push-pin feet.',
      'The cooler that comes in the box with many CPUs. The grey stripes on the copper are thermal paste, put on at the factory.'],
    'ph-gpu': [800, 402, 'A photograph of a large graphics card from the side, with three fans in a row along its length and gold contacts along its bottom edge.',
      'A high-end graphics card: three fans long, and about 33 cm from end to end. Cards like this are why every case says the longest card it takes.'],
    'ph-psu': [760, 570, 'A photograph of a grey desktop power supply, a box with a large fan grille on top, and a bundle of red, yellow and black cables ending in white plugs.',
      'A power supply and its cables. These are fixed. On a modular supply they unplug, so the ones you don’t need can stay in the box.'],
    'ph-tray': [760, 570, 'A photograph of the back of a PC case with its side panel off. Bundles of black cables run behind the metal tray that the motherboard is fixed to, held down with ties.',
      'Behind the motherboard tray. The cables run out of sight here, tied down, so the main side of the case stays clear for air.'],
    'ph-itx': [760, 577, 'A photograph of a small black cube-shaped computer case on a wooden floor. Its side is covered in ventilation holes, and it has buttons and sockets on the front.',
      'A Mini-ITX case, not much bigger than a shoebox. Everything that goes inside has to be chosen to fit.'],
    'ph-12v': [760, 570, 'A photograph inside a PC case of a large graphics card, with a thick black cable plugged into its edge through a single wide plug of sixteen pins.',
      'A 16-pin power plug in a graphics card. This one is 12VHPWR, the first version of the plug that became 12V-2x6. Push it fully home: a plug left part-way in can overheat.'],
    'ph-minipc': [640, 506, 'A photograph of a mini PC held in the palm of one hand: a small box with a glossy black top, and a silver front with a card slot and two small sockets.',
      'A mini PC, small enough to hold in one hand. It fits behind a monitor, and draws a fraction of a desktop’s power.'],
    'ph-mesh': [560, 500, 'A photograph of two short black cylinders, the points of a mesh Wi-Fi system, on a table with their power adapters and network cables.',
      'A two-point mesh Wi-Fi system. Each point goes in a different part of the home, and devices move between them as you walk about.'],
    'ph-cmos': [563, 452, 'A close photograph of part of a motherboard. A silver coin-sized battery, marked CR2032, sits in a round holder beside a long blue expansion slot.',
      'The CMOS battery, a CR2032 coin cell. Taking it out for a minute, with the PC unplugged, is one way to clear the firmware settings.']
};
/* Where each picture came from. `by` is shown under the three that ask for a credit. Changes: all were made smaller; the board was cropped; the drive was turned on its side. */
var LOOP_PHOTO_BY = 'https://commons.wikimedia.org/wiki/File:';
var LOOP_PHOTO_CREDITS = [
  { id: 'ph-m2', what: 'An M.2 drive', page: LOOP_PHOTO_BY + '1TB_2280_NVME_SSD.jpg', lic: 'CC0 1.0', did: 'made smaller and turned on its side' },
  { id: 'ph-board', what: 'A motherboard', page: LOOP_PHOTO_BY + 'Computer-motherboard.jpg', lic: 'CC BY-SA 4.0', did: 'cropped and made smaller' },
  { id: 'ph-plug', what: 'A network cable in a laptop', page: LOOP_PHOTO_BY + 'RJ45_Ethernet_Cable.jpg', lic: 'CC BY-SA 4.0', did: 'made smaller' },
  { id: 'ph-fibre', what: 'Optical fibre', page: LOOP_PHOTO_BY + 'Fiber_Optical_Cable.jpg', lic: 'CC0 1.0', did: 'made smaller' },
  { id: 'ph-tidy', what: 'Switches and patch panels in a cabinet', page: LOOP_PHOTO_BY + '19-inch_rackmount_Ethernet_switches_and_patch_panels.jpg', lic: 'CC BY-SA 4.0', did: 'made smaller' },
  { id: 'ph-socket', what: 'A CPU and its socket', who: 'Pathfinbird', page: LOOP_PHOTO_BY + 'Intel_Core_i5-13600KF_with_LGA_1700_socket.jpg', lic: 'CC BY-SA 4.0', did: 'made smaller' },
  { id: 'ph-dimm', what: 'Memory slots', who: 'Project Kei', page: LOOP_PHOTO_BY + 'Four_SDRAM_DIMM_slots_on_a_computer_motherboard.jpg', lic: 'CC BY-SA 4.0', did: 'made smaller' },
  { id: 'ph-boxcool', what: 'A boxed CPU cooler', who: 'Ashley Pomeroy', page: LOOP_PHOTO_BY + 'Thermal_Paste_9648.jpg', lic: 'CC BY 4.0', did: 'cropped and made smaller' },
  { id: 'ph-gpu', what: 'A graphics card', who: 'Jacek Halicki', page: LOOP_PHOTO_BY + '2023_MSI_GeForce_RTX_2080_Gaming_X_Trio_(3).jpg', lic: 'CC BY-SA 4.0', did: 'cropped and made smaller' },
  { id: 'ph-psu', what: 'A power supply', who: 'Victor Korniyenko', page: LOOP_PHOTO_BY + 'Power_Supply_ATX-450PNF.jpg', lic: 'CC BY-SA 3.0', did: 'made smaller' },
  { id: 'ph-tray', what: 'Cables behind the motherboard tray', who: 'Tim Sheerman-Chase', page: LOOP_PHOTO_BY + 'Back_of_Be_Quiet_PC_Case_Interior.jpg', lic: 'CC BY 4.0', did: 'made smaller' },
  { id: 'ph-itx', what: 'A Mini-ITX case', who: 'Fastily', page: LOOP_PHOTO_BY + 'Cooler_Master_Elite_Midnight_Black_Mini-ITX_Case_1_2019-02-16.jpg', lic: 'CC BY-SA 4.0', did: 'cropped and made smaller' },
  { id: 'ph-12v', what: 'A 16-pin graphics card plug', who: 'Benlisquare', page: LOOP_PHOTO_BY + 'Aftermarket_12VHPWR_cable.jpg', lic: 'CC BY-SA 4.0', did: 'made smaller' },
  { id: 'ph-minipc', what: 'A mini PC in a hand', who: 'VIA Gallery, Hsintien, Taiwan', page: LOOP_PHOTO_BY + 'ZOTC_ZBOX_mini-PC_-_In_Hand_(5763974959).jpg', lic: 'CC BY 2.0', did: 'made smaller' },
  { id: 'ph-mesh', what: 'A mesh Wi-Fi system', who: 'EEIM', page: LOOP_PHOTO_BY + 'Mesh_2_wifi_jun_2023.jpg', lic: 'CC BY-SA 4.0', did: 'cropped and made smaller' },
  { id: 'ph-cmos', what: 'A CMOS battery', who: 'Raimond Spekking', page: LOOP_PHOTO_BY + 'Asus_P8H61-MX_USB3_-_uATX_motherboard-6072.jpg', lic: 'CC BY-SA 4.0', did: 'cropped and made smaller' }
];
var LOOP_PHOTO_LIC = { 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/' };
(function () {
  if (typeof LOOP_FIGS === 'undefined' || typeof LOOP_PHOTOS === 'undefined') return;
  var P = LOOP_PHOTO_WORDS;
  var MAP = {
    'pc7l3#3': 'ph-dust', 'pc8l1#3': 'ph-laptop', 'pc1l3#3': 'ph-sodimm', 'pc5l2#5': 'ph-pair', 'pc6l2#5': 'ph-video', 'pc10l2#1': 'ph-rack',
    'nw3l1#1': 'ph-router', 'nw3l4#1': 'ph-cabinet', 'nw4l2#1': 'ph-tangle',
    'pc1l3#5': 'ph-m2', 'pc1l2#1': 'ph-board', 'nw3l4#3': 'ph-plug', 'nw1l1#5': 'ph-fibre', 'nw11l2#1': 'ph-tidy',
    'pc3l1#3': 'ph-socket', 'pc3l1#5': 'ph-dimm', 'pc2l3#5': 'ph-boxcool', 'pc2l1#3': 'ph-gpu', 'pc2l2#1': 'ph-psu', 'pc3l2#6': 'ph-tray',
    'pc9l3#1': 'ph-itx', 'pc15l2#1': 'ph-12v', 'pc8l1#5': 'ph-minipc', 'nw3l4#5': 'ph-mesh', 'pc13l1#4': 'ph-cmos'
  };
  Object.keys(P).forEach(function (id) { if (LOOP_PHOTOS[id]) LOOP_FIGS[id] = { w: P[id][0], h: P[id][1], alt: P[id][2], cap: P[id][3], img: LOOP_PHOTOS[id] }; });
  LOOP_PHOTO_CREDITS.forEach(function (c) { if (LOOP_FIGS[c.id] && c.lic !== 'CC0 1.0') LOOP_FIGS[c.id].by = c; });
  [typeof COURSE_PC !== 'undefined' ? COURSE_PC : null, typeof COURSE_NET !== 'undefined' ? COURSE_NET : null].forEach(function (c) {
    if (c) c.units.forEach(function (u) { u.lessons.forEach(function (l) { l.steps.forEach(function (s, i) { var f = MAP[l.id + '#' + (i + 1)]; if (f && LOOP_FIGS[f] && s.t === 'learn' && !s.fig) s.fig = f; }); }); });
  });
})();
