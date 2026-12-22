  /* ───────── playground ───────── */
  let pgT = 0;
  const projectsFor = lang => ALL.filter(l => l.build && typeof S.proj[l.id] === 'string' && l.course.lang === lang);
  function viewPlay() {
    renderTop();
    const lang = PG[S.pgLang] ? S.pgLang : 'py';
    main.innerHTML = '<div class="page play" data-lang="' + lang + '"><div class="pane-l"><div class="vh-row"><h1 class="vh">Playground</h1><span class="vh-acts">' + (projectsFor(lang).length ? '<button type="button" class="key sm k2" data-projects>Projects</button>' : '') + '<button type="button" class="key sm k2" data-ideas>Ideas</button></span></div><p class="lead">' + (isTerm(lang) && !S.script ? 'Type any command you like. Nothing in here is marked.' : 'Write anything you like. Nothing in here is marked.') + '</p>' + langSeg(lang, 'data-pl') + pjCard(lang) + '</div><div class="pane-r"><div class="ed-host"></div><div class="con-host"></div></div></div>';
    const pjc = $('.pj-card', main); if (pjc) pjc.addEventListener('click', tickTap);
    // in a terminal course the Playground is a terminal: what is kept is the session, which is the same text as the script it used to be
    const bench = Bench($('.ed-host', main), $('.con-host', main), {
      cf: lang === 'cf' ? { vars: { SHOP_NAME: 'Tea Shop' }, kv: { STORE: { greeting: 'Hello from KV' } } } : null,
      start: '', fresh: 'A fresh start', long: true, onSwap: () => { const p = $('.lead', main); if (p) p.textContent = S.script ? 'Write anything you like. Nothing in here is marked.' : 'Type any command you like. Nothing in here is marked.'; },
      value: S.pg[lang], lang: lang, file: 'playground.' + K.LANG[lang].ext, min: 8, max: 16,
      idle: isSql(lang) ? 'The tables are games, studios and sales. Press Run to see the answer.' : '',
      onChange: v => { S.pg[lang] = v; clearTimeout(pgT); pgT = setTimeout(() => save(false), 600); },
      afterRun: (code, r, con) => {
        save(true); if (code.trim()) questEvent('play', 1, true);
        if (SAMPLE && code.trim()) con.action('Explain', () => askTutor(lang, 'They are experimenting freely in the playground.\nTheir code:\n```\n' + code + '\n```\n' +
          (r.err ? 'It crashed with: ' + r.err + '\nExplain what caused the error and how to fix it.' : (lang === 'html' ? '' : 'It showed:\n' + (r.screen || '(nothing)') + '\n') + 'Briefly explain what the code does, and suggest one small thing to try next.')));
      }
    });
    $('.seg2', main).onclick = e => {
      if (e.target.closest('[data-more]')) { courseSheet({ title: 'Choose a language', lead: 'The Playground keeps what you’ve written in each one.', langs: true, sel: (canon(lang) || {}).id, pick: c => { if (c.lang !== lang) { S.pgLang = c.lang; save(false); go('play'); } } }); return; }
      const b = e.target.closest('[data-pl]'); if (!b || b.dataset.pl === lang) return;
      S.pgLang = b.dataset.pl; save(false); go('play');
    };
    const pjb = $('[data-projects]', main);
    if (pjb) pjb.onclick = () => {
      const list = projectsFor(lang);
      const sh = openSheet('<h3>Your projects</h3><div class="sh-t"><p>Everything you’ve built in the Build lessons is kept here. Open one to run it, change it or carry on with it.</p></div><div class="ideas">' +
        list.map(l => '<button type="button" class="nrow" data-proj="' + l.id + '"><b>' + esc(l.title.replace(/^(Build|Final project|Project): /, '').replace(/^./, ch => ch.toUpperCase())) + '</b><small>' + esc(l.course.name) + ' · ' + S.proj[l.id].split('\n').length + ' lines</small></button>').join('') +
        '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      sh.el.onclick = e => {
        const b = e.target.closest('[data-proj]'); if (!b) return;
        const code = S.proj[b.dataset.proj], now = (S.pg[lang] || '').trim();
        const load = () => { S.pg[lang] = code; save(false); go('play'); toast('Project opened'); };
        if (!now || now === code.trim() || now === (PG[lang] || '').trim()) { sh.close(); load(); return; }
        sh.el.innerHTML = '<h3>Replace what’s in the Playground?</h3><div class="sh-t"><p>Opening this project replaces the code that’s there now.</p></div><div class="acts"><button type="button" class="key k2" data-close>Cancel</button><button type="button" class="key wide" data-yes>Open it</button></div>';
        $('[data-yes]', sh.el).onclick = () => { sh.close(); load(); };
      };
    };
    $('[data-ideas]', main).onclick = () => {
      const sh = openSheet('<h3>Ideas to try</h3><div class="sh-t"><p>' + (bench.term ? 'Pick one to run it in the terminal, then carry on from where it leaves off. It replaces what’s there now.' : 'Pick one to load it into the editor, then change it and see what happens. It replaces what’s there now.') + '</p></div><div class="ideas">' +
        IDEAS[lang].map((d, i) => '<button type="button" class="nrow" data-idea="' + i + '"><b>' + esc(d[0]) + '</b><small>' + esc(d[1]) + '</small></button>').join('') +
        '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      sh.el.onclick = e => { const b = e.target.closest('[data-idea]'); if (!b) return; sh.close(); bench.ed.set(IDEAS[lang][+b.dataset.idea][2]); main.scrollTop = 0; };
    };
  }
  const IDEAS = {
    cw: [
      ['A half adder', 'Add two bits, and see the sum and the carry', 'inputs a b\ns = XOR a b\nc = AND a b\n'],
      ['A letter in lights', 'Eight lights make a byte, and a byte can be a letter', 'b7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 1\nb0 = 1\n'],
      ['A bit that remembers', 'Two NOR gates feeding each other: a latch', 'inputs s r\ntry 10 00 01 00\nq = NOR r qn\nqn = NOR s q\n'],
      ['Count down', 'A program for the CPU, with a loop', 'loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 5\none: DATA 1\n'],
      ['Inside the CPU', 'The program as numbers in memory, and the registers after each step', 'listing\ntrace\nLOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5\n']
    ],
    mpy: [
      ['Blink', 'The Pico’s own LED, on and off for ever', 'from machine import Pin\nimport time\n\nled = Pin("LED", Pin.OUT)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)\n'],
      ['Follow the button', 'The red LED is on while the button is held', 'from machine import Pin\nimport time\n\nled = Pin(15, Pin.OUT)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\nwhile True:\n    led.value(button.value() == 0)\n    time.sleep_ms(10)\n'],
      ['Read the light', 'Print the light sensor once a second', 'from machine import ADC\nimport time\n\nlight = ADC(26)\nwhile True:\n    print(light.read_u16())\n    time.sleep(1)\n'],
      ['Turn the knob', 'The knob sets how bright the red LED is', 'from machine import Pin, ADC, PWM\nimport time\n\nknob = ADC(27)\nled = PWM(Pin(15), freq=1000)\nwhile True:\n    led.duty_u16(knob.read_u16())\n    time.sleep_ms(100)\n'],
      ['A tune', 'Three notes on the buzzer', 'from machine import Pin, PWM\nimport time\n\nbuzzer = PWM(Pin(18))\nfor hz in [262, 330, 392]:\n    buzzer.freq(hz)\n    buzzer.duty_u16(32768)\n    time.sleep(0.4)\nbuzzer.duty_u16(0)\n'],
      ['A screen', 'The temperature, on the display', 'from machine import Pin, I2C\nfrom ssd1306 import SSD1306_I2C\nimport time\n\ni2c = I2C(0, sda=Pin(4), scl=Pin(5))\noled = SSD1306_I2C(128, 64, i2c)\nwhile True:\n    data = i2c.readfrom_mem(0x18, 0x05, 2)\n    temp = (data[0] & 0x0F) * 16\n    temp += data[1] / 16\n    oled.fill(0)\n    oled.text("Temp", 0, 0)\n    words = str(round(temp, 1)) + " C"\n    oled.text(words, 0, 16)\n    oled.show()\n    time.sleep(0.5)\n'],
      ['A wave', 'The servo, from one end to the other and back', 'from machine import Pin, PWM\nimport time\n\nservo = PWM(Pin(17), freq=50)\nfor ns in [500_000, 2_500_000, 500_000]:\n    servo.duty_ns(ns)\n    time.sleep(1)\n'],
      ['A rainbow', 'Seven colours along the LED strip', 'from machine import Pin\nfrom neopixel import NeoPixel\n\nnp = NeoPixel(Pin(22), 8)\ncolours = [(40, 0, 0), (40, 15, 0), (40, 40, 0),\n           (0, 40, 0), (0, 0, 40), (15, 0, 40),\n           (30, 0, 30), (0, 0, 0)]\nfor i in range(8):\n    np[i] = colours[i]\nnp.write()\n'],
      ['Where am I?', 'Sentences from the GPS, once it has a fix', 'from machine import Pin, UART\n\ngps = UART(0, baudrate=9600, tx=Pin(0),\n           rx=Pin(1), timeout=1000)\nwhile True:\n    line = gps.readline()\n    if line and line.startswith(b"$GPRMC"):\n        print(line.decode().strip())\n'],
      ['A log that lasts', 'Light readings in a CSV file on the Pico’s drive', 'from machine import ADC\nimport time\n\nlight = ADC(26)\nwith open("light.csv", "w") as f:\n    f.write("seconds,light\\n")\nfor s in range(5):\n    reading = light.read_u16()\n    with open("light.csv", "a") as f:\n        f.write(f"{s},{reading}\\n")\n    time.sleep(1)\nwith open("light.csv") as f:\n    print(f.read())\n'],
      ['On the Wi-Fi', 'Join HomeWiFi, then fetch the weather', 'import network\nimport time\nimport requests\nfrom secrets import SSID, PASSWORD\n\nwlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwlan.connect(SSID, PASSWORD)\nwhile not wlan.isconnected():\n    time.sleep(0.1)\nprint("Connected", wlan.ipconfig("addr4")[0])\nURL = "http://weather.example/now.json"\nr = requests.get(URL)\nprint(r.json())\nr.close()\n'],
      ['Two at once', 'Two LEDs at their own speeds, as asyncio tasks', 'import asyncio\nfrom machine import Pin\n\nasync def blink(led, every):\n    while True:\n        led.toggle()\n        await asyncio.sleep(every)\n\nasync def main():\n    asyncio.create_task(blink(Pin(15, Pin.OUT), 0.5))\n    asyncio.create_task(blink(Pin(13, Pin.OUT), 0.2))\n    while True:\n        await asyncio.sleep(1)\n\nasyncio.run(main())\n']
    ],
    ps: [
      ['What’s biggest', 'The five largest files in Downloads, in MB', 'Get-ChildItem Downloads |\n  Sort-Object Length -Descending |\n  Select-Object Name,\n    @{ n = "MB"; e = { [int]($_.Length / 1MB) } } -First 5\n'],
      ['How long until?', 'Days from now until a date', '$day = Get-Date "2026-12-25"\n$left = ($day - (Get-Date)).Days\n"$left days to go"\n'],
      ['A dice game', 'Two throws, and who wins', '$you = Get-Random -Minimum 1 -Maximum 7\n$pc = Get-Random -Minimum 1 -Maximum 7\n"You: $you   PC: $pc"\nif ($you -gt $pc) { "You win" }\nelseif ($you -eq $pc) { "A draw" }\nelse { "The PC wins" }\n'],
      ['What’s inside?', 'The properties and methods of a file', 'Get-Item Documents\\notes.txt | Get-Member\n'],
      ['A times table', 'A loop that builds each line', '$n = 7\nforeach ($i in 1..12) {\n  "$i x $n = $($i * $n)"\n}\n']
    ],
    win: [
      ['Who and where', 'The PC’s name, who’s signed in, and its address', 'hostname\nwhoami\nver\nipconfig\n'],
      ['Test the network', 'From the PC outwards, in order', 'ipconfig\nping -n 2 127.0.0.1\nping -n 2 192.168.1.1\nping -n 2 1.1.1.1\nping -n 2 www.loop.example\n'],
      ['What’s running', 'The programs using the most memory', 'tasklist /fi "memusage gt 100000"\nsysteminfo | find "Memory"\n'],
      ['Tidy a folder', 'A folder, a copy, and a look', 'cd Documents\nmkdir Old\ncopy notes.txt Old\ndir Old\n'],
      ['PowerShell', 'Objects: filtered, sorted and laid out', 'powershell\nGet-Service | Where-Object Status -eq Stopped\nGet-Process | Sort-Object WS -Descending | Select-Object -First 5\nGet-NetIPConfiguration\n']
    ],
    rs: [
      ['Wake the router up', 'Give it a name and an address, and switch its interface on', 'enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nshow ip interface brief\nping 192.168.1.10\n'],
      ['Ask for help', 'Put ? after anything to see what can come next', 'enable\n?\nshow ?\nconfigure terminal\ninterface ?\n'],
      ['Ping the office', 'Bring the router up, then reach the PCs on both sides', 'enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\nend\nping 192.168.1.10\nping 192.168.2.10\nshow ip route\n'],
      ['Save, restart, check', 'See what a restart keeps, and what it loses', 'enable\nconfigure terminal\nhostname R1\nend\ncopy running-config startup-config\nconfigure terminal\nhostname LOST\nend\nreload\nno\nenable\nshow running-config | include hostname\n']
    ],
    sh: [
      ['Look around', 'See what’s on the machine', 'pwd\nls -l\nls -a\ncat notes.txt\ncat /etc/os-release\n'],
      ['Count things', 'Pipes that turn a log into a summary', "cut -d' ' -f3 /var/log/app.log | sort | uniq -c | sort -rn\n"],
      ['Install something', 'Add a program, then use it', 'sudo apt install cowsay\ncowsay "I live in a terminal"\n'],
      ['A tiny script', 'Write a script, make it runnable, and run it', 'echo \'echo "Hello from my script"\' > hi.sh\nchmod +x hi.sh\n./hi.sh\n']
    ],
    net: [
      ['Who am I?', 'This machine’s addresses, private and public', 'ip addr\nip route\ncurl ifconfig.me\n'],
      ['Follow a request', 'Name to address, then the route there', 'nslookup loop.example\ntraceroute loop.example\ncurl -I https://loop.example\n'],
      ['What’s on my network?', 'The devices this machine has seen', 'ip neigh\nping -c 2 printer.home\n']
    ],
    sec: [
      ['Fingerprints', 'A tiny change gives a completely different hash', 'echo -n "password" | sha256sum\necho -n "Password" | sha256sum\n'],
      ['Secret message', 'Encoding is not encryption', 'echo "Meet at noon" | base64\necho "TWVldCBhdCBub29uCg==" | base64 -d\n'],
      ['What’s listening?', 'The doors this machine has open', 'ss -tln\nsudo ufw status\n']
    ],
    pc: [
      ['Office PC', 'A quiet build with no graphics card', 'cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\n'],
      ['Gaming PC', 'A mid-range card needs more power', 'cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: atx\ncooler: tower\n'],
      ['What’s in the shop?', 'List the options for any part', 'cpu: ?\ngpu: ?\npsu: ?\n'],
      ['Firmware settings', 'Memory speed, Windows 11 and virtual machines', 'cpu: am5-8\nboard: am5-atx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: atx\ncooler: tower\nexpo: on\ntpm: on\nsecureboot: on\nvirtualisation: on\n']
    ],
    tsql: [
      ['A variable and a query', 'Change one value and the report follows', "DECLARE @max INT = 15;\n\nSELECT title, price\nFROM games\nWHERE price <= @max\nORDER BY price;\n\nPRINT CONCAT('Games at ', @max, ' or under');\n"],
      ['A counting loop', 'WHILE, with a running total', "DECLARE @i INT = 1, @total INT = 0;\n\nWHILE @i <= 5\nBEGIN\n  SET @total += @i;\n  SET @i += 1;\nEND\n\nPRINT CONCAT('1 to 5 adds up to ', @total);\n"],
      ['A procedure', 'Save a query, then call it twice', "CREATE PROCEDURE GamesByGenre\n  @genre NVARCHAR(50)\nAS\nBEGIN\n  SELECT title, price\n  FROM games\n  WHERE genre = @genre\n  ORDER BY price;\nEND;\nGO\n\nEXEC GamesByGenre 'Puzzle';\nEXEC GamesByGenre @genre = 'Racing';\n"]
    ],
    cf: [
      ['Two routes', 'Different answers for different addresses', '// try: GET /\n// try: GET /about\n// try: GET /nope\n\nexport default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    if (url.pathname === "/") {\n      return new Response("Home");\n    }\n    if (url.pathname === "/about") {\n      return new Response("About us");\n    }\n    return new Response("Not found", { status: 404 });\n  },\n};\n'],
      ['A visit counter', 'Remember a number in KV', '// try: GET /\n// try: GET /\n// try: GET /\n\nexport default {\n  async fetch(request, env) {\n    const old = await env.STORE.get("visits");\n    const visits = Number(old || 0) + 1;\n    await env.STORE.put("visits", String(visits));\n    return new Response("Visit number " + visits);\n  },\n};\n'],
      ['An echo', 'Send back whatever a POST sends', '// try: POST /\n\nexport default {\n  async fetch(request) {\n    if (request.method !== "POST") {\n      return new Response("Send a POST", { status: 405 });\n    }\n    return Response.json({ method: request.method, at: new URL(request.url).pathname });\n  },\n};\n']
    ],
    next: [
      ['Two pages and a menu', 'A layout with links that stay put', "// app/layout.js\nimport Link from 'next/link';\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang=\"en\">\n      <body>\n        <nav>\n          <Link href=\"/\">Home</Link>{\" \"}\n          <Link href=\"/about\">About</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Home</h1>;\n}\n\n// app/about/page.js\nexport default function About() {\n  return <h1>About us</h1>;\n}\n"],
      ['Any name you like', 'One file that answers many addresses', "// app/page.js\nimport Link from 'next/link';\n\nexport default function Home() {\n  return <Link href=\"/hello/world\">Say hello</Link>;\n}\n\n// app/hello/[name]/page.js\nexport default async function Hello({ params }) {\n  const { name } = await params;\n  return <h1>Hello, {name}</h1>;\n}\n"],
      ['Your own API', 'A route handler and a page that reads it', "// app/api/time/route.js\nexport async function GET() {\n  return Response.json({ day: \"Monday\" });\n}\n\n// app/page.js\nexport default async function Home() {\n  const res = await fetch(\"http://localhost:3000/api/time\");\n  const data = await res.json();\n  return <h1>Today is {data.day}</h1>;\n}\n"]
    ],
    git: [
      ['Three commits', 'Build up a short history and read it back', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\necho "Jam" >> menu.txt\ngit commit -am "Add jam"\necho "Open 9 to 5" > hours.txt\ngit add .\ngit commit -m "Add hours"\ngit log --oneline\n'],
      ['A branch and a merge', 'Work on the side, then bring it back', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch -c drinks\necho "Cola" >> menu.txt\ngit commit -am "Add cola"\ngit switch main\ngit merge drinks\ngit log --oneline\n'],
      ['A conflict', 'Two branches change the same line', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch -c hot\necho "Coffee" > menu.txt\ngit commit -am "Coffee"\ngit switch main\necho "Juice" > menu.txt\ngit commit -am "Juice"\ngit merge hot\ncat menu.txt\n']
    ],
    xl: [
      ['Shopping total', 'Add up a column, then work out the average', 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA4: Milk\nB4: 1.5\nA5: Total\nB5: =SUM(B2:B4)\nA6: Average\nB6: =ROUND(AVERAGE(B2:B4), 2)\n'],
      ['Pass or fail', 'An IF in every row', 'A1: Name\nB1: Mark\nC1: Result\nA2: Ann\nB2: 72\nC2: =IF(B2>=50, "Pass", "Fail")\nA3: Bo\nB3: 41\nC3: =IF(B3>=50, "Pass", "Fail")\nA4: Passes\nB4: =COUNTIF(C2:C3, "Pass")\n'],
      ['Price lookup', 'Find a price by typing a name', 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA5: Find\nB5: Jam\nA6: Price\nB6: =XLOOKUP(B5, A2:A3, B2:B3, "Not sold")\n']
    ],
    jsx: [
      ['Counter', 'A button that counts its presses', "import { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <div>\n      <p>{count}</p>\n      <button onClick={() => setCount(count + 1)}>Add</button>\n      <button onClick={() => setCount(0)}>Reset</button>\n    </div>\n  );\n}\n"],
      ['Name badge', 'A box that greets whoever types', "import { useState } from 'react';\n\nexport default function App() {\n  const [name, setName] = useState(\"\");\n  return (\n    <div>\n      <input value={name}\n        onChange={(e) => setName(e.target.value)}\n        placeholder=\"Your name\" />\n      <h2>Hello, {name || \"you\"}!</h2>\n    </div>\n  );\n}\n"],
      ['Shopping list', 'Add items and watch the list grow', "import { useState } from 'react';\n\nexport default function App() {\n  const [text, setText] = useState(\"\");\n  const [items, setItems] = useState([\"Tea\"]);\n\n  function add() {\n    if (text === \"\") return;\n    setItems([...items, text]);\n    setText(\"\");\n  }\n\n  return (\n    <div>\n      <input value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button onClick={add}>Add</button>\n      <ul>\n        {items.map((item, i) => <li key={i}>{item}</li>)}\n      </ul>\n    </div>\n  );\n}\n"]
    ],
    sql: [
      ['Price list', 'Every game, cheapest first', 'SELECT title, price FROM games\nORDER BY price;\n'],
      ['Genre summary', 'Count and average price for each genre', 'SELECT genre, COUNT(*) AS number,\n       AVG(price) AS average\nFROM games\nGROUP BY genre;\n'],
      ['Who made what', 'Join the games to their studios', 'SELECT games.title, studios.name\nFROM games\nLEFT JOIN studios\n  ON games.studio_id = studios.id;\n'],
      ['Your own table', 'Create a table, fill it and query it', "CREATE TABLE films (title TEXT, year INTEGER);\nINSERT INTO films VALUES\n  ('Night Train', 1999),\n  ('Slow Tide', 2010);\nSELECT * FROM films\nORDER BY year;\n"]
    ],
    html: [
      ['Business card', 'A styled card with a name and a job', '<style>\n  .card {\n    border: 2px solid teal;\n    border-radius: 12px;\n    padding: 16px;\n    font-family: sans-serif;\n    text-align: center;\n  }\n  h1 { color: teal; }\n</style>\n<div class="card">\n  <h1>Your Name</h1>\n  <p>Learner of code</p>\n</div>\n'],
      ['Traffic lights', 'Three coloured circles made with CSS', '<style>\n  .light {\n    width: 50px;\n    height: 50px;\n    border-radius: 50%;\n    margin: 8px;\n  }\n  .red { background-color: crimson; }\n  .amber { background-color: orange; }\n  .green { background-color: seagreen; }\n</style>\n<div class="light red"></div>\n<div class="light amber"></div>\n<div class="light green"></div>\n'],
      ['Photo row', 'Pictures side by side with flex', '<style>\n  .row { display: flex; gap: 12px; }\n</style>\n<div class="row">\n  <img src="cat.png" alt="A cat" width="70">\n  <img src="dog.png" alt="A dog" width="70">\n  <img src="sun.png" alt="The sun" width="70">\n</div>\n'],
      ['Recipe', 'Headings, lists and some emphasis', '<h1>Cheese on toast</h1>\n<p>Ready in <strong>five</strong> minutes.</p>\n<h2>You need</h2>\n<ul>\n  <li>Bread</li>\n  <li>Cheese</li>\n</ul>\n<h2>Method</h2>\n<ol>\n  <li>Toast one side</li>\n  <li>Add cheese and grill</li>\n</ol>\n']
    ],
    py: [
      ['Guess the number', 'A game that uses random, input and a while loop', 'import random\n\nsecret = random.randint(1, 20)\nguess = 0\ntries = 0\nwhile guess != secret:\n    guess = int(input("Guess 1 to 20: "))\n    tries += 1\n    if guess < secret:\n        print("Too low")\n    elif guess > secret:\n        print("Too high")\nprint("Got it in", tries, "tries")\n'],
      ['Times table', 'Ask for a number and print its table', 'n = int(input("Which table? "))\nfor i in range(1, 13):\n    print(i, "x", n, "=", i * n)\n'],
      ['Bill splitter', 'Share a bill, with a tip, between friends', 'bill = float(input("Bill total? "))\npeople = int(input("How many people? "))\ntip = bill * 0.1\neach = (bill + tip) / people\nprint("Tip:", round(tip, 2))\nprint("Each pays:", round(each, 2))\n'],
      ['Text banner', 'Put a frame of stars around any message', 'text = input("Message? ")\nedge = "*" * (len(text) + 4)\nprint(edge)\nprint("*", text, "*")\nprint(edge)\n'],
      ['Dice tally', 'Roll a dice 60 times and count each face', 'import random\n\ncounts = {}\nfor roll in range(60):\n    face = random.randint(1, 6)\n    if face in counts:\n        counts[face] += 1\n    else:\n        counts[face] = 1\nfor face in sorted(counts):\n    print(face, "#" * counts[face])\n']
    ],
    lua: [
      ['Times table', 'Print any times table with a loop', 'local n = 7\nfor i = 1, 12 do\n  print(i .. " x " .. n .. " = " .. i * n)\nend\n'],
      ['A shopping list', 'A table of items, with a loop that adds up the cost', 'local basket = {\n  { name = "tea", price = 3 },\n  { name = "jam", price = 2 },\n  { name = "bread", price = 1.5 },\n}\n\nlocal total = 0\nfor _, item in ipairs(basket) do\n  print(item.name, item.price)\n  total = total + item.price\nend\nprint("Total:", total)\n'],
      ['Count the words', 'How often each word appears in a sentence', 'local text = "the cat sat on the mat"\nlocal counts = {}\nfor word in text:gmatch("%a+") do\n  counts[word] = (counts[word] or 0) + 1\nend\nprint("the:", counts["the"])\nprint("cat:", counts["cat"])\n'],
      ['Guess the number', 'Type your guesses into the console', 'local secret = 42\nlocal tries = 0\nwhile true do\n  io.write("Your guess: ")\n  local guess = tonumber(io.read())\n  tries = tries + 1\n  if guess == secret then\n    print("Got it in " .. tries .. "!")\n    break\n  elseif guess and guess < secret then\n    print("Higher")\n  else\n    print("Lower")\n  end\nend\n'],
    ],
    ts: [
      ['A typed shopping list', 'A Record of prices, and a basket that only takes what is on sale', 'type Item = "tea" | "milk" | "jam";\nconst prices: Record<Item, number> = { tea: 3, milk: 1, jam: 2 };\nconst basket: Item[] = ["tea", "jam", "milk", "tea"];\nlet total = 0;\nfor (const item of basket) {\n  total += prices[item];\n}\nconsole.log("Total:", total);\n'],
      ['Shapes', 'A union of shapes, and a switch that handles each', 'type Shape =\n  | { kind: "circle"; r: number }\n  | { kind: "square"; side: number };\n\nfunction area(s: Shape): number {\n  switch (s.kind) {\n    case "circle": return Math.PI * s.r ** 2;\n    case "square": return s.side ** 2;\n  }\n}\n\nconsole.log(area({ kind: "square", side: 3 }));\nconsole.log(area({ kind: "circle", r: 1 }).toFixed(2));\n'],
      ['Break a type on purpose', 'See what TypeScript says, then fix it', 'type Film = { title: string; year: number };\n\nconst up: Film = { title: "Up", year: "2009" };\nconsole.log(up.title, up.year);\n'],
      ['A box for anything', 'A generic function that works with any type', 'function firstOf<T>(items: T[]): T | undefined {\n  return items[0];\n}\n\nconsole.log(firstOf([3, 1, 2]));\nconsole.log(firstOf(["tea", "jam"]));\nconsole.log(firstOf([]));\n']
    ],
    js: [
      ['Times table', 'Print any times table with a loop', 'const n = 7;\nfor (let i = 1; i <= 12; i++) {\n  console.log(`${i} x ${n} = ${i * n}`);\n}\n'],
      ['FizzBuzz', 'The classic interview puzzle, in full', 'for (let n = 1; n <= 30; n++) {\n  if (n % 15 === 0) {\n    console.log("FizzBuzz");\n  } else if (n % 3 === 0) {\n    console.log("Fizz");\n  } else if (n % 5 === 0) {\n    console.log("Buzz");\n  } else {\n    console.log(n);\n  }\n}\n'],
      ['Shopping list', 'An object of prices and an array for the basket', 'const prices = { tea: 3, milk: 1, jam: 2 };\nconst basket = ["tea", "jam", "milk", "tea"];\nlet total = 0;\nfor (const item of basket) {\n  console.log(item, prices[item]);\n  total += prices[item];\n}\nconsole.log("Total:", total);\n'],
      ['Temperature table', 'Convert Celsius to Fahrenheit in steps of five', 'for (let c = 0; c <= 40; c += 5) {\n  const f = c * 9 / 5 + 32;\n  console.log(`${c}C is ${f}F`);\n}\n'],
      ['Word counter', 'Split a sentence and measure each word', 'const text = "little and often beats cramming";\nconst words = text.split(" ");\nconsole.log(words.length, "words");\nfor (const w of words) {\n  console.log(w, w.length);\n}\n']
    ]
  };

