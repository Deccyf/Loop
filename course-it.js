/* IT support, Level 1. The learner types commands into Command Prompt on a practice Windows 11 PC, and sim-win.js answers as the real
   thing would: folders and files, ipconfig, ping, nslookup, tasklist and taskkill, services, sfc, chkdsk, restarts, and accounts.
   The practice PC (see sim-win.js) is OFFICE-PC14, Sam's PC in a small office: router 192.168.1.1, file server files.office.example
   (192.168.1.10), printer printer.office.example (192.168.1.50), and the internet beyond. A step's setup puts a fault on it: no cable,
   a 169.254 address, a DNS cache with an old answer, a stuck program, a jammed print queue, damaged files, a locked account.
   Tasks are judged on where the PC ends up (and, with show, on what was shown), so other sensible ways in pass.
   The ground is that of CompTIA A+ (V15, exams 220-1201 and 220-1202); the course isn't connected to CompTIA. Lesson ids: it1l1 and on. */
var IT_HUNG = '@proc EXCEL.EXE 8840 1912344 hung';
var IT_STALE = '@stale files 192.168.1.9';
var IT_FULL = '@free 1073741824\n@file C:\\Users\\Sam\\Downloads\\Windows11.iso 6291456000\n@file C:\\Users\\Sam\\Downloads\\team-video.mp4 1468006400';
var IT_SLOW = '@admin\n' + IT_HUNG + '\n@proc PhotoSync.exe 9264 6815744 bg\n' + IT_FULL + '\n@boot 18/11/2026 08:57:30\n@corrupt';
var IT_MORNING = '@admin\n@user Jo locked\n' + IT_STALE + '\n@print stuck';
var COURSE_IT = {
  id: 'it', lang: 'win', name: 'IT support', file: 'cmd', main: 'Command Prompt',
  says: 'Look after Windows PCs, and the people who use them',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'it1', title: 'The command line',
      lessons: [
        {
          id: 'it1l1', title: 'Your first command', blurb: 'Why support staff type, and what the prompt says',
          steps: [
            { t: 'learn', h: 'Looking after PCs, and people',
              md: 'IT support keeps an organisation’s computers working, and helps the people who use them: a forgotten password, a printer that won’t print, a PC that’s slow or can’t get online.\n\nThis course gives you a practice PC to do it on. It’s OFFICE-PC14, a Windows 11 PC in a small office, used by Sam. Everything here is real Windows, and the habits are the job’s: look first, change one thing at a time, and only ever work on machines you’re allowed to look after.' },
            { t: 'learn', h: 'Why type commands?',
              md: 'Windows has a settings window for most things. Support staff still use Command Prompt every day, because it’s the same on every PC, it’s quick, it shows details the windows hide, and its answers can be copied straight into a ticket.\n\n`hostname` gives the PC’s name, and `whoami` says who’s signed in, as the PC’s name and the user’s.',
              code: 'hostname\nwhoami' },
            { t: 'choice', q: 'Which of these is a good reason to use Command Prompt for support?',
              opts: ['Its answers can be copied exactly into a ticket', 'It’s the only way to change a Windows setting', 'Users can’t see what you type into it', 'It makes a PC run faster while it’s open'], a: 0,
              why: 'Exact answers save guesswork. The next person to read the ticket sees what you saw, word for word.' },
            { t: 'learn', h: 'The prompt',
              md: 'When Command Prompt is ready, it shows a prompt: the folder you’re in, then `>`. `C:\\Users\\Sam>` means drive `C:`, the folder `Users`, then Sam’s own folder inside it. Every person who signs in has a folder of their own in `C:\\Users`.\n\n`ver` gives the version of Windows.',
              code: 'ver' },
            { t: 'type', q: 'Type the command that shows the name of the PC you’re on.', answers: ['hostname'],
              why: 'The PC’s name is what you’ll need when you look it up, connect to it from elsewhere, or write a ticket.' },
            { t: 'learn', h: 'A word it doesn’t know',
              md: 'A misspelt command gets the same answer every time: `is not recognized as an internal or external command`, in Windows’ American spelling.\n\nCommands from other systems don’t work either. `ls` lists files on Linux and macOS, and Command Prompt’s is `dir`.',
              code: 'hostnme\nls' },
            { t: 'learn', h: 'Asking for help',
              md: '`help` lists Command Prompt’s own commands, with a line on each. Tools such as `ipconfig` and `ping` aren’t on that list, but every one of them explains itself if you put `/?` after it.',
              code: 'help' },
            { t: 'learn', h: 'Loop’s practice PC',
              md: 'The practice PC is smaller than a real one. It has fewer folders, programs, services and accounts, its help is cut short, and a restart takes no time.\n\nIt can’t open windows, so programs such as Task Manager don’t appear. A line in brackets, like the one here, is a note from Loop, and not something Windows says.',
              code: 'taskmgr' },
            { t: 'choice', q: 'The prompt says `C:\\Users\\Jo>`. What does it tell you?',
              opts: ['You’re in Jo’s own folder, on drive C', 'Jo is the PC’s only user', 'Jo has just signed out of this PC', 'You’re signed in as an administrator'], a: 0,
              why: 'The prompt always shows the folder you’re in. Command Prompt opens in the folder of whoever is signed in.' },
            { t: 'code', q: 'Show the PC’s name, then who you’re signed in as.', starter: ``, show: 'all',
              hint: 'Two commands, one on each line: `hostname`, then `whoami`.',
              sol: `hostname\nwhoami` }
          ]
        },
        {
          id: 'it1l2', title: 'Moving round folders', blurb: 'dir, cd, and paths',
          steps: [
            { t: 'learn', h: 'What’s here: dir',
              md: '`dir` lists what’s in the folder you’re in. Each line has the date and time something last changed, then `<DIR>` for a folder or a size in bytes for a file, then the name. `.` means this folder, and `..` the one above it.\n\nThe last two lines count the files and folders, and say how much space is free on the drive.',
              code: 'dir' },
            { t: 'learn', h: 'Going in: cd',
              md: '`cd` and a folder’s name moves you into it, and the prompt changes to show where you are. `cd ..` goes back up one level.',
              code: 'cd Documents\ndir\ncd ..' },
            { t: 'choice', q: 'What does `cd ..` do?',
              opts: ['Moves up to the folder that holds this one', 'Moves into the first folder in the list', 'Lists the folders above this one', 'Goes back to Sam’s own folder'], a: 0,
              why: '`..` always means the folder one level up. `cd ..\\..` goes up two.' },
            { t: 'learn', h: 'Paths',
              md: 'A path is a folder’s full address, from the top of the drive: `C:\\Users\\Sam\\Documents\\Invoices`. A path that starts with `C:\\` or `\\` starts from the top. Any other path starts from where you are.\n\n`cd \\` goes straight to the top of the drive, where Windows keeps its own folders.',
              code: 'cd C:\\Users\\Sam\\Documents\\Invoices\ndir /b\ncd \\\ndir' },
            { t: 'blank', q: 'Go up one folder', code: `cd ___`, gaps: ['..'],
              opts: ['..', '\\', '.', '/'],
              why: '`..` is the folder above. `\\` on its own is the top of the drive, and `.` is the folder you’re already in.' },
            { t: 'learn', h: 'Capitals, spaces and Tab',
              md: 'Names aren’t case-sensitive, so `cd documents` works, and the prompt shows the name the way you typed it.\n\nA name with a space in it needs quotes round it for most commands, as `dir` does here. On a real PC, the `Tab` key finishes a name for you after its first few letters, and adds the quotes too.',
              code: 'cd documents\ncd \\\ndir "Program Files"' },
            { t: 'order', q: 'Sam is in `C:\\Users\\Sam`. Put these in order, to list the invoices and come back.',
              lines: ['cd Documents', 'cd Invoices', 'dir', 'cd ..\\..'],
              why: 'Down one folder at a time, list, then `..\\..` climbs back up both.' },
            { t: 'spot', q: 'Sam is in `C:\\Users\\Sam`. One of these lines will fail. Which?',
              code: `cd Documents\ncd Invoices\ncd Desktop\ncd \\Users`, a: 3,
              why: 'After the first two lines, you’re in Invoices, and Desktop isn’t inside it. `cd C:\\Users\\Sam\\Desktop` would work from anywhere.' },
            { t: 'code', q: 'Go into Sam’s Invoices folder, which is inside Documents, and list what’s there.', starter: ``, show: true, where: true,
              hint: '`cd Documents\\Invoices`, or two `cd` commands, then `dir`.',
              sol: `cd Documents\\Invoices\ndir` }
          ]
        },
        {
          id: 'it1l3', title: 'Files', blurb: 'Look inside, copy, move and delete',
          steps: [
            { t: 'learn', h: 'Reading a file: type',
              md: '`type` shows what’s in a text file. Only plain text works this way: documents, spreadsheets and pictures are stored in a form only their own programs can read.',
              code: 'cd Documents\ntype notes.txt' },
            { t: 'learn', h: 'Folders and copies',
              md: '`mkdir` makes a folder. `copy` makes a copy of a file in another folder, and leaves the first one where it was. Windows says how many files it copied.',
              code: 'cd Documents\nmkdir Old\ncopy notes.txt Old\ndir Old' },
            { t: 'learn', h: 'Moving and renaming',
              md: '`move` takes the file away from where it was. Move it to a folder, and it goes there. Move it to a new name in the same folder, and it’s renamed.',
              code: 'cd Documents\nmove report.docx ..\\Desktop\nmove budget.xlsx budget-2026.xlsx\ndir /b' },
            { t: 'choice', q: 'After `copy notes.txt Old`, where is notes.txt?',
              opts: ['In both places: here, and in Old', 'Only in Old', 'Only here, with Old renamed', 'Nowhere until you press Enter'], a: 0,
              why: 'A copy leaves the first file alone. `move` is the one that takes it away.' },
            { t: 'learn', h: 'Wildcards',
              md: '`*` stands for any letters at all, so `*.pdf` means every file whose name ends in `.pdf`. Wildcards work with `dir`, `copy`, `move` and `del`, and Windows lists each file a wildcard copies.',
              code: 'cd Documents\\Invoices\ndir *.pdf\ncopy *.pdf C:\\Users\\Sam\\Desktop' },
            { t: 'learn', h: 'Deleting is for good',
              md: '`del` deletes files, and they don’t go to the Recycle Bin: they’re gone. Look with `dir` first, and when in doubt, move a file to a folder of its own instead.\n\n`del` asks before emptying a whole folder, and `/q` stops it asking. That’s useful in a script, and dangerous in a hurry.',
              code: 'cd Downloads\ndir\ndel PrinterDriver.exe\ndir' },
            { t: 'learn', h: 'When the file is already there',
              md: 'Copy a file to where one of the same name already is, and Windows asks before it replaces it. The line after the command is your answer: `y` for yes, `n` for no, or `a` for all of them.',
              code: 'cd Documents\ncopy notes.txt Old\ncopy notes.txt Old\ny', setup: 'mkdir C:\\Users\\Sam\\Documents\\Old' },
            { t: 'blank', q: 'Make a copy of notes.txt in the folder Old, keeping the original', code: `___ notes.txt Old`, gaps: ['copy'],
              opts: ['copy', 'move', 'type', 'del'],
              why: '`copy` leaves the original where it is. `move` would take it away.' },
            { t: 'spot', q: 'Sam wants to keep report.docx. Which line loses it for good?',
              code: `mkdir Old\ncopy report.docx Old\ndel report.docx\ndel Old\\report.docx`, a: 4,
              why: 'The third line deletes the original, but a copy is safe in Old. The fourth deletes that copy too, and `del` doesn’t use the Recycle Bin.' },
            { t: 'code', q: 'In Sam’s Documents folder, make a folder called Archive, and move budget.xlsx into it. Then put a copy of notes.txt in Archive too.', starter: ``,
              hint: '`cd Documents`, `mkdir Archive`, `move budget.xlsx Archive`, then `copy notes.txt Archive`.',
              sol: `cd Documents\nmkdir Archive\nmove budget.xlsx Archive\ncopy notes.txt Archive` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'it2', title: 'The network from a PC',
      lessons: [
        {
          id: 'it2l1', title: 'What the PC knows: ipconfig', blurb: 'Its address, its router, and what’s missing',
          steps: [
            { t: 'learn', h: 'What a PC needs', fig: 'it-office',
              md: 'To use the network, a PC needs an address of its own, a mask that says which addresses are on its own network, and a default gateway: the router, which leads everywhere else. It also needs a DNS server, to turn names into addresses.\n\nIn a small office, the router usually hands all four out, by DHCP. `ipconfig` shows what the PC was given.',
              code: 'ipconfig' },
            { t: 'learn', h: 'Reading ipconfig',
              md: '`IPv4 Address` is this PC, and `Default Gateway` is the router. With the mask `255.255.255.0`, everything starting `192.168.1.` is on the same network.\n\nThe `Link-local IPv6 Address` is one every network card gives itself, and you can leave it aside for now. A real PC usually lists more adapters than this one: Wi-Fi, Bluetooth and some for software.',
              code: 'ipconfig' },
            { t: 'choice', q: 'In `ipconfig`, which line gives the router’s address?',
              opts: ['Default Gateway', 'IPv4 Address', 'Subnet Mask', 'Link-local IPv6 Address'], a: 0,
              why: 'The gateway is where the PC sends anything for another network, which is why it’s the router.' },
            { t: 'learn', h: 'Everything: ipconfig /all',
              md: '`/all` adds the details: the network card’s name and its physical address (its MAC address), whether DHCP is on, when the address was given and when it runs out, the DHCP server, and the DNS servers.\n\nWhen a ticket needs the network’s details, this is the one to save.',
              code: 'ipconfig /all' },
            { t: 'learn', h: 'No cable',
              md: '`Media disconnected` means the network card can’t feel a network at all: the cable is out at the PC or at the wall, or broken, or the socket at the other end is dead.\n\nNothing else is worth testing until that’s fixed. Plenty of support calls end with a cable pushed back in.',
              setup: '@unplug', code: 'ipconfig' },
            { t: 'learn', h: '169.254: nobody answered',
              md: 'When a PC asks for an address and nothing answers, Windows gives itself one starting `169.254`, and no gateway. It can’t reach the router, or anything beyond it.\n\nAn address starting `169.254` always means DHCP failed. The cable is fine, so look at the router, or at whatever stands between the PC and it.',
              setup: '@apipa', code: 'ipconfig' },
            { t: 'choice', q: 'ipconfig shows an address of `169.254.38.112`. What does it tell you?',
              opts: ['The PC asked for an address, and nothing answered', 'The PC is working, on a different office network', 'The cable is unplugged at the wall', 'The PC is connected straight to the internet'], a: 0,
              why: 'Windows only uses a 169.254 address when DHCP fails. An unplugged cable shows `Media disconnected` instead.' },
            { t: 'learn', h: 'Ask again: release and renew',
              md: '`ipconfig /renew` asks for an address again. Here the router has come back since the PC started, so this time it answers.\n\n`ipconfig /release` gives the address back first, and the PC is off the network until it renews. Only ever do it at the PC itself: over a remote connection, it cuts you off.',
              setup: '@apipa', code: 'ipconfig /renew' },
            { t: 'type', q: 'Type the command that asks for a new address.', answers: ['ipconfig /renew'],
              why: '`/renew` asks the DHCP server again. If nothing answers, the PC keeps its 169.254 address, and the problem is further along.' },
            { t: 'code', q: 'Sam’s PC started while the router was restarting, so it gave itself a 169.254 address. The router is back. Get the PC a proper address, then show its full configuration.', starter: ``, setup: '@apipa', show: true,
              hint: '`ipconfig /renew`, then `ipconfig /all`.',
              sol: `ipconfig /renew\nipconfig /all` }
          ]
        },
        {
          id: 'it2l2', title: 'Ping, in the right order', blurb: 'Test from the PC outwards, then names',
          steps: [
            { t: 'learn', h: 'Is anyone there? ping',
              md: '`ping` sends four small packets to an address, and each line is a reply: how long it took, and its TTL, a number that drops by one at every router on the way. The statistics at the end count what came back.\n\nHere the router answers in under a millisecond, which is normal for anything in the same building.',
              code: 'ping 192.168.1.1' },
            { t: 'learn', h: 'Three ways to fail',
              md: '`Request timed out.` means no reply came back in time. `could not find host` means the name couldn’t be turned into an address.\n\nThe odd one is `Destination host unreachable`, from the PC’s own address: nothing on the local network answers to that address. Windows counts those lines as received, so a ping can fail with nothing lost.',
              setup: '@internet down', code: 'ping 1.1.1.1\nping 192.168.1.99\nping www.loop.example' },
            { t: 'choice', q: 'Every reply says `Reply from 192.168.1.23: Destination host unreachable.`, and the statistics say `Lost = 0`. Did the ping work?',
              opts: ['No: this PC is replying that nothing answered', 'Yes: four replies came back, and none were lost', 'Yes, but slowly', 'Only the first packet got through'], a: 0,
              why: '192.168.1.23 is the PC itself. The replies are its own way of saying it couldn’t find anyone at that address.' },
            { t: 'learn', h: 'Test from the inside out', fig: 'it-order',
              md: 'When something won’t connect, test in order, one step further out each time:\n\n1. `ipconfig`: does the PC have an address?\n2. `ping 127.0.0.1`: does its own networking work?\n3. Ping the gateway, the router.\n4. Ping `1.1.1.1`: the internet, by number.\n5. Ping a name: the internet, with DNS.\n\nThe first one to fail shows where to look. `-n 2` sends two packets, to save time.',
              code: 'ping -n 2 127.0.0.1\nping -n 2 192.168.1.1\nping -n 2 1.1.1.1\nping -n 2 www.loop.example' },
            { t: 'order', q: 'Put the tests in order, from the inside out.',
              lines: ['ipconfig', 'ping 127.0.0.1', 'ping 192.168.1.1', 'ping 1.1.1.1', 'ping www.loop.example'],
              why: 'Each test relies on everything before it. If the router doesn’t answer, there’s no point testing the internet yet.' },
            { t: 'learn', h: 'Where it stops: tracert',
              md: '`tracert` lists every router on the way to an address, one line each. Here the office’s router answers, and nothing after it does: the office’s internet connection is down, and every PC in the building has the same problem.\n\nIt carries on for 30 steps before it gives up, which takes a few minutes on a real PC.',
              setup: '@internet down', code: 'tracert 1.1.1.1' },
            { t: 'learn', h: 'Names: DNS',
              md: 'People use names, and networks use numbers. A DNS server turns one into the other. If pinging by number works and by name doesn’t, DNS is the problem.\n\n`nslookup` asks the DNS server directly, and says which server answered. `UnKnown` only means the server has no name of its own.',
              code: 'nslookup www.loop.example' },
            { t: 'learn', h: 'Is it the server?',
              md: 'Put a second address after the name, and `nslookup` asks that server instead. If the PC’s own DNS server says nothing, and `1.1.1.1` answers, the fault is the DNS server, not the PC.\n\nHere the router’s DNS has stopped answering. That’s for whoever looks after the router, and it affects everyone.',
              setup: '@dns down', code: 'nslookup www.loop.example\nnslookup www.loop.example 1.1.1.1' },
            { t: 'learn', h: 'The PC remembers: the DNS cache',
              md: 'Windows keeps the answers it gets for a while, so it doesn’t have to ask every time. If a server moves to a new address, a PC can keep going to the old one.\n\n`ipconfig /displaydns` shows what the PC remembers, and `ipconfig /flushdns` forgets it all, so the next look-up asks afresh. `nslookup` always asks the server, which is why it can disagree with `ping`.',
              setup: IT_STALE, code: 'ping -n 1 files\nnslookup files\nipconfig /displaydns' },
            { t: 'choice', q: '`ping 1.1.1.1` works, but `ping www.loop.example` could not find the host. Where’s the problem?',
              opts: ['DNS: turning the name into an address', 'The cable between the PC and the wall', 'The PC’s address from DHCP', 'The website itself is down'], a: 0,
              why: 'The way out works, because the number answers. Only the step from name to number is failing.' },
            { t: 'code', q: 'The file server moved last night, from 192.168.1.9 to 192.168.1.10. Sam’s PC still goes to the old address. Clear the PC’s DNS cache, then ping files, to show it’s fixed.', starter: ``, setup: IT_STALE, show: true,
              hint: '`ipconfig /flushdns`, then `ping files`.',
              sol: `ipconfig /flushdns\nping files` }
          ]
        },
        {
          id: 'it2l3', title: 'Build: the internet is down', blurb: 'One user, three stages: look, fix, prove', build: true,
          steps: [
            { t: 'learn', h: 'One user, one problem', fig: 'it-order',
              md: 'Sam rings: “The internet’s down.” Everyone else in the office is fine, so the office’s connection is working, and the problem is most likely Sam’s PC.\n\nWork from the inside out, and change nothing until you know what’s wrong. This build has three stages, and your commands carry over from each stage to the next.' },
            { t: 'code', setup: '@apipa', show: 'all', q: 'Stage 1. Look before you change anything: show the PC’s address, then ping the router, 192.168.1.1.', starter: ``,
              nudge: 'Start at the inside: what address does the PC have, and can it reach the gateway?',
              hint: '`ipconfig`, then `ping 192.168.1.1`.',
              sol: `ipconfig\nping 192.168.1.1` },
            { t: 'code', setup: '@apipa', carry: true, show: 'all', q: 'Stage 2. The 169.254 address says the router never gave the PC one. Ask for an address again. Then ping the router, and 1.1.1.1, to check the way out.',
              starter: `ipconfig\nping 192.168.1.1\n`,
              nudge: 'An address that starts 169.254 means DHCP failed. There’s an `ipconfig` option that asks again.',
              hint: '`ipconfig /renew`, then `ping 192.168.1.1` and `ping 1.1.1.1`.',
              sol: `ipconfig\nping 192.168.1.1\nipconfig /renew\nping 192.168.1.1\nping 1.1.1.1` },
            { t: 'code', setup: '@apipa', carry: true, show: 'all', q: 'Stage 3. Prove it works for Sam: ping www.loop.example by name. Then save the full configuration in a file called ticket-1042.txt on Sam’s Desktop, for the ticket.',
              starter: `ipconfig\nping 192.168.1.1\nipconfig /renew\nping 192.168.1.1\nping 1.1.1.1\n`,
              nudge: 'A name tests DNS as well. `>` after a command sends what it shows into a file instead of onto the screen.',
              hint: '`ping www.loop.example`, then `cd C:\\Users\\Sam\\Desktop` and `ipconfig /all > ticket-1042.txt`.',
              sol: `ipconfig\nping 192.168.1.1\nipconfig /renew\nping 192.168.1.1\nping 1.1.1.1\nping www.loop.example\ncd C:\\Users\\Sam\\Desktop\nipconfig /all > ticket-1042.txt`,
              why: 'Look, fix, prove, and keep the evidence. The renew worked because the router had come back; if it had failed, the router would have been the next place to look.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'it3', title: 'A PC that’s misbehaving',
      lessons: [
        {
          id: 'it3l1', title: 'Programs and services', blurb: 'What’s running, what’s stuck, and what runs unseen',
          steps: [
            { t: 'learn', h: 'Task Manager’s cousin: tasklist',
              md: 'Task Manager, on `Ctrl+Shift+Esc`, shows what’s running. `tasklist` shows the same at the command line: each program’s name, its PID, the session it runs in, and the memory it’s using, in kilobytes.\n\n`Services` is Windows’ own work in the background, and `Console` is the person at the PC. A real PC lists well over a hundred lines.',
              code: 'tasklist' },
            { t: 'learn', h: 'Only what matters: /fi',
              md: '`/fi` filters the list. `"status eq not responding"` shows only the stuck programs, and `"memusage gt 1000000"` the ones using over a million kilobytes, about a gigabyte.\n\nHere Excel has stopped responding, and it’s using almost 2 GB.',
              setup: IT_HUNG, code: 'tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"' },
            { t: 'choice', q: 'What’s a PID?',
              opts: ['The number Windows gives a running program', 'How much memory a program is using', 'The name of the person running it', 'A program that has stopped responding'], a: 0,
              why: 'Process ID. Two copies of a program share a name, and their PIDs tell them apart.' },
            { t: 'learn', h: 'Ending a program: taskkill',
              md: '`taskkill /im` and a name ends a program; `taskkill /pid` and a number ends one copy. On its own it asks politely, as the X on a window does. A stuck program can’t answer, so it stays.\n\n`/f` ends it by force. Anything unsaved in it is lost, so ask the person first.',
              setup: IT_HUNG, code: 'taskkill /im EXCEL.EXE\ntasklist /fi "imagename eq EXCEL.EXE"\ntaskkill /im EXCEL.EXE /f' },
            { t: 'learn', h: 'Leave Windows’ own alone',
              md: 'Windows’ own processes refuse to be ended, and `Access is denied`. Some others would end, and take something important with them.\n\nOnly end a program you recognise, and know to be the problem.',
              code: 'taskkill /pid 628' },
            { t: 'learn', h: 'Services',
              md: 'A service is a program that runs in the background, with no window, often from the moment the PC starts. Printing, Windows Update and the DNS cache are all services.\n\n`sc query` and a service’s name shows whether it’s running. `net stop` and `net start` stop and start one, and need an administrator’s Command Prompt.',
              setup: '@admin', code: 'sc query spooler\nnet stop spooler\nnet start spooler' },
            { t: 'learn', h: 'A classic: the stuck print queue',
              md: 'When one print job jams, everything behind it waits. The Print Spooler service runs the queue, and keeps each job as files in `C:\\Windows\\System32\\spool\\PRINTERS`.\n\nThe fix is to stop the spooler, delete those files, and start it again. While it’s running, it has the files open, and they can’t be deleted.',
              setup: '@admin\n@print stuck', code: 'net stop spooler\ndel /q C:\\Windows\\System32\\spool\\PRINTERS\\*\nnet start spooler' },
            { t: 'choice', q: 'Why stop the Print Spooler before deleting the stuck jobs?',
              opts: ['It has the files open, so they can’t be deleted', 'Stopping it sends the jobs to the printer', 'The printer has to be switched off first', 'Deleting them would stop the service anyway'], a: 0,
              why: 'Windows won’t delete a file that a program has open. Stop the service, delete, start it again.' },
            { t: 'blank', q: 'End the stuck program by force', code: `taskkill /im EXCEL.EXE ___`, gaps: ['/f'],
              opts: ['/f', '/t', '/q', '/y'],
              why: '`/f` is force. Without it, a stuck program gets a request it can’t answer.' },
            { t: 'code', q: 'Sam’s spreadsheet has stopped responding. Find the program that isn’t responding, and end it. Leave everything else running.', starter: ``, setup: IT_HUNG,
              hint: '`tasklist /fi "status eq not responding"` finds it. Then `taskkill` with its name or PID, and `/f`.',
              sol: `tasklist /fi "status eq not responding"\ntaskkill /pid 8840 /f` }
          ]
        },
        {
          id: 'it3l2', title: 'Repairs, space and restarts', blurb: 'sfc, chkdsk, free space, and restarting properly',
          steps: [
            { t: 'learn', h: 'Run as administrator',
              md: 'Repairs need an administrator’s Command Prompt. Right-click Command Prompt or Terminal and choose Run as administrator. Windows checks first, and on Sam’s everyday account it asks for an administrator’s name and password.\n\nAn administrator’s prompt starts in `C:\\WINDOWS\\system32`. Without one, repairs are refused.',
              code: 'sfc /scannow' },
            { t: 'learn', h: 'Windows’ own files: sfc',
              md: '`sfc /scannow`, the System File Checker, compares Windows’ own files with good copies that Windows keeps, and puts back any that are damaged. On a real PC it takes several minutes.\n\nThis prompt is an administrator’s, and `whoami` shows whose.',
              setup: '@admin\n@corrupt', code: 'whoami\nsfc /scannow' },
            { t: 'learn', h: 'When sfc can’t fix them',
              md: 'If the good copies are damaged too, `sfc` can’t fix everything. `DISM /Online /Cleanup-Image /RestoreHealth` repairs those copies from Windows Update, and then `sfc` can do the rest. Microsoft suggests running both, DISM first.',
              setup: '@admin\n@corrupt deep', code: 'sfc /scannow\nDISM /Online /Cleanup-Image /RestoreHealth\nsfc /scannow' },
            { t: 'choice', q: '`sfc` says it found corrupt files but was unable to fix some of them. What next?',
              opts: ['Repair its good copies with DISM, then run sfc again', 'Delete the damaged files by hand', 'Run sfc again straight away, until it works', 'Reinstall Windows from scratch'], a: 0,
              why: 'sfc can only be as good as the copies it repairs from. DISM fixes those first.' },
            { t: 'learn', h: 'The disk: chkdsk',
              md: '`chkdsk` checks the disk’s file system, the record of where every file is. On its own it only reads and reports, and here it reports `Errors found`. `/f` fixes what it finds, but not on the drive Windows is running from, so it books a check for the next restart instead. The line after the question is your answer.',
              setup: '@admin\n@dirty', code: 'chkdsk\nchkdsk C: /f\ny' },
            { t: 'learn', h: 'Space',
              md: 'A nearly full disk makes Windows slow, and updates fail. The last line of `dir` gives the space free, and `dir /o-s` lists the biggest files first.\n\nHere Downloads has a 6 GB disk image in it, nearly all of the space left. Check with the person before deleting anything of theirs.',
              setup: IT_FULL, code: 'cd Downloads\ndir /o-s' },
            { t: 'learn', h: 'Restart, don’t shut down',
              md: 'Most PCs have Fast Startup on, as Windows sets it, so shutting down saves Windows’ core to the disk and loads it back next time. Problems can survive it. A restart starts Windows afresh.\n\n`System Boot Time`, from `systeminfo`, says when the PC last really started. `| find` keeps just that line. `shutdown /r /t 0` restarts now.',
              setup: '@boot 18/11/2026 08:57:30', code: 'systeminfo | find "Boot Time"\nshutdown /s /t 0\nsysteminfo | find "Boot Time"\nshutdown /r /t 0\nsysteminfo | find "Boot Time"' },
            { t: 'choice', q: 'Sam says “I shut it down every night”, but the boot time is three weeks ago. Why?',
              opts: ['Fast Startup: shutting down doesn’t start Windows afresh', 'Sam is mistaken, and leaves it on', 'The PC’s clock is three weeks wrong', 'systeminfo only updates once a month'], a: 0,
              why: 'With Fast Startup, only a restart starts Windows afresh. “Have you tried restarting it?” is good advice for that reason.' },
            { t: 'type', q: 'Type the command that restarts the PC straight away.', answers: ['shutdown /r /t 0', 'shutdown -r -t 0', 'shutdown /r /t 00'],
              why: '`/r` is restart, and `/t 0` means no wait. Without `/t`, Windows waits 30 seconds first.' },
            { t: 'code', q: 'You’re in an administrator’s Command Prompt on a PC with damaged files and disk errors. Repair Windows’ own files, book a disk check for the next restart, and restart now.', starter: ``, setup: '@admin\n@corrupt\n@dirty',
              hint: '`sfc /scannow`, then `chkdsk C: /f` and `y` on the next line, then `shutdown /r /t 0`.',
              sol: `sfc /scannow\nchkdsk C: /f\ny\nshutdown /r /t 0` }
          ]
        },
        {
          id: 'it3l3', title: 'Build: a slow, stuck PC', blurb: 'Three stages: programs, space, a fresh start', build: true,
          steps: [
            { t: 'learn', h: 'Everything is slow',
              md: 'Sam’s PC has been getting slower for weeks, and now Excel has frozen. Sam has saved everything else. You have an administrator’s Command Prompt open on it.\n\nThis build has three stages, and your commands carry over. Find out before you fix, and fix only what’s wrong.',
              setup: IT_SLOW, code: 'systeminfo | find "Memory"' },
            { t: 'code', setup: IT_SLOW, q: 'Stage 1. List the programs that aren’t responding, and those using over 1000000 K. End the frozen Excel, and PhotoSync, a photo uploader that’s using over 6 GB.', starter: ``,
              nudge: 'Two `tasklist /fi` filters find them. A program with no window, like PhotoSync, can only be ended by force.',
              hint: '`tasklist /fi "status eq not responding"`, `tasklist /fi "memusage gt 1000000"`, then `taskkill /im EXCEL.EXE /f` and `taskkill /im PhotoSync.exe /f`.',
              sol: `tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"\ntaskkill /im EXCEL.EXE /f\ntaskkill /im PhotoSync.exe /f` },
            { t: 'code', setup: IT_SLOW, carry: true, q: 'Stage 2. The disk is almost full too. List Sam’s Downloads folder, biggest first. Sam says Windows11.iso can go: delete it, and nothing else.',
              starter: `tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"\ntaskkill /im EXCEL.EXE /f\ntaskkill /im PhotoSync.exe /f\n`,
              nudge: 'You’re in `C:\\WINDOWS\\system32`, so go to Sam’s Downloads by its full path first.',
              hint: '`cd C:\\Users\\Sam\\Downloads`, `dir /o-s`, then `del Windows11.iso`.',
              sol: `tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"\ntaskkill /im EXCEL.EXE /f\ntaskkill /im PhotoSync.exe /f\ncd C:\\Users\\Sam\\Downloads\ndir /o-s\ndel Windows11.iso` },
            { t: 'code', setup: IT_SLOW, carry: true, show: true, q: 'Stage 3. Check Windows’ own files, and repair them. Then restart, and show the boot time, to prove the PC really started afresh.',
              starter: `tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"\ntaskkill /im EXCEL.EXE /f\ntaskkill /im PhotoSync.exe /f\ncd C:\\Users\\Sam\\Downloads\ndir /o-s\ndel Windows11.iso\n`,
              nudge: 'System File Checker, a restart rather than a shut down, then `systeminfo` with `find`.',
              hint: '`sfc /scannow`, `shutdown /r /t 0`, then `systeminfo | find "Boot Time"`.',
              sol: `tasklist /fi "status eq not responding"\ntasklist /fi "memusage gt 1000000"\ntaskkill /im EXCEL.EXE /f\ntaskkill /im PhotoSync.exe /f\ncd C:\\Users\\Sam\\Downloads\ndir /o-s\ndel Windows11.iso\nsfc /scannow\nshutdown /r /t 0\nsysteminfo | find "Boot Time"`,
              why: 'Memory back, space back, files repaired, and a fresh start. If it slows down again, PhotoSync is the first thing to ask Sam about.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'it4', title: 'People and the job',
      lessons: [
        {
          id: 'it4l1', title: 'Accounts', blurb: 'Who can sign in, and helping when they can’t',
          steps: [
            { t: 'learn', h: 'The accounts on this PC',
              md: 'Everyone who signs in has an account. `net user` lists the accounts on this PC. Some are Windows’ own: `Administrator`, `Guest`, `DefaultAccount` and `WDAGUtilityAccount`, all switched off. `ITAdmin` is the support team’s.\n\nIn bigger organisations, accounts live on a server, such as Active Directory, or online, in Microsoft Entra ID, and are looked after there. The ideas are the same.',
              code: 'net user' },
            { t: 'learn', h: 'One account in detail',
              md: '`net user` and a name gives everything about one account. `Account active` says `Yes`, `No` if it’s switched off, or `Locked`. `Local Group Memberships` says what kind of account it is: `*Users` for an everyday account, `*Administrators` for one that can change anything.',
              setup: '@user Jo locked', code: 'net user Jo' },
            { t: 'learn', h: 'Locked out',
              md: 'Too many wrong passwords in a row, and Windows locks the account for a while, so nobody can guess their way in. Unless someone has changed the rules, a fresh install of Windows 11 locks it after 10 wrong tries, for 10 minutes. `net accounts` shows the rules.\n\nAn administrator can unlock it at once: `/active:yes`.',
              setup: '@admin\n@user Jo locked', code: 'net accounts\nnet user Jo /active:yes' },
            { t: 'learn', h: 'First, who’s asking?',
              md: 'Before you unlock an account or reset a password, make sure the person is who they say they are, in the way your organisation sets out: in person, or by calling them back on a number you already have.\n\nA friendly voice on the phone asking for a quick reset is how many break-ins start. Being careful is part of the job, and nobody good minds being checked.' },
            { t: 'choice', q: 'Someone rings, says they’re Jo, and asks for a new password straight away. What do you do first?',
              opts: ['Check it’s really Jo, the way your organisation says to', 'Reset it, so Jo can get back to work', 'Read Jo the old password from the PC', 'Unlock the account, and ask Jo to try again'], a: 0,
              why: 'Anyone can say they’re Jo. The check comes first, however urgent the call sounds.' },
            { t: 'learn', h: 'A new password',
              md: '`net user Jo *` asks for the new password twice, and nothing shows as it’s typed. That’s better than putting it on the command line, where anyone behind you can read it.\n\n`/logonpasswordchg:yes` makes Jo choose a new password at the next sign-in, so the one you set is only ever temporary.',
              setup: '@admin', code: 'net user Jo *\nTemp-4417-Pear\nTemp-4417-Pear\nnet user Jo /logonpasswordchg:yes' },
            { t: 'learn', h: 'New starters and leavers',
              md: '`/add` makes an account, as an everyday one in Users. Make someone an administrator only if their job needs it: an everyday account can do far less damage, by mistake or to an attacker.\n\nWhen someone leaves, `/active:no` switches their account off, and keeps their files until someone decides what to do with them.',
              setup: '@admin', code: 'net user Alex * /add\nWelcome-2026-Kite\nWelcome-2026-Kite\nnet localgroup Administrators\nnet user Alex' },
            { t: 'choice', q: 'Alex starts on Monday, working on the accounts. What kind of account should Alex get?',
              opts: ['An everyday account, in Users', 'An administrator, to avoid support calls', 'A copy of the last person’s account', 'The shared ITAdmin account'], a: 0,
              why: 'Give each person what their job needs, and no more. It limits the harm a mistake, or an attacker, can do.' },
            { t: 'blank', q: 'Unlock Jo’s account', code: `net user Jo ___`, gaps: ['/active:yes'],
              opts: ['/active:yes', '/active:no', '/delete', '/add'],
              why: '`/active:yes` switches an account on, and clears a lock-out too. `/active:no` is for leavers.' },
            { t: 'code', q: 'Jo is locked out, and has forgotten the password. You’ve checked it’s really Jo. Unlock the account, set the temporary password Temp-4417-Pear without it showing, and make Jo choose a new one at the next sign-in.', starter: ``, setup: '@admin\n@user Jo locked',
              mustNot: [[/net\s+user\s+jo\s+temp/i, 'Use `*` in place of the password, so it doesn’t show on the screen.']],
              hint: '`net user Jo /active:yes`, then `net user Jo *` with the password on each of the next two lines, then `net user Jo /logonpasswordchg:yes`.',
              sol: `net user Jo /active:yes\nnet user Jo *\nTemp-4417-Pear\nTemp-4417-Pear\nnet user Jo /logonpasswordchg:yes` }
          ]
        },
        {
          id: 'it4l2', title: 'A method, and a ticket', blurb: 'Six steps for any problem, and notes others can use',
          steps: [
            { t: 'learn', h: 'A method beats a guess',
              md: 'The same six steps work for any problem. They’re the ones CompTIA teaches for its A+ certificate, here in our own words:\n\n1. Find out what’s wrong: ask, see it, and back up before changing anything.\n2. Guess at the cause, starting with the obvious.\n3. Test the guess. If it’s wrong, guess again, or pass it on.\n4. Plan the fix, then make it.\n5. Check it all works, and stop it happening again.\n6. Write down what you found and did.' },
            { t: 'order', q: 'Put the six steps in order.',
              lines: ['Find out what’s wrong', 'Guess at the cause', 'Test the guess', 'Plan and make the fix', 'Check it all works', 'Write it down'],
              why: 'Every step leans on the one before. Fixing before testing a guess is how a second problem gets made.' },
            { t: 'learn', h: 'Step 1 is questions',
              md: 'Good questions save hours. What were you doing when it happened? What exactly does it say? When did it start, and has it ever worked? Has anything changed? Does it happen to anyone else? Can you show me?\n\nThen listen, and write the answers down in the person’s own words.' },
            { t: 'choice', q: 'Sam says the internet is down. Which question tells you most, first?',
              opts: ['Is it just your PC, or everyone’s?', 'Which browser do you use?', 'Have you tried turning it off?', 'Do you know your IP address?'], a: 0,
              why: 'One PC points at Sam’s PC. Everyone points at the office’s connection, which changes where you look.' },
            { t: 'learn', h: 'Evidence for the ticket',
              md: '`>` after a command sends what it shows into a file instead of onto the screen, replacing what was in it. `>>` adds to the end, keeping what’s there.\n\nA file of exact output means the next person doesn’t have to ask again.',
              code: 'cd Desktop\nipconfig /all > ticket-1043.txt\necho Router answers to ping >> ticket-1043.txt\ndir' },
            { t: 'blank', q: 'Add a line to the end of the notes, keeping what’s there', code: `echo Restarted the spooler ___ notes.txt`, gaps: ['>>'],
              opts: ['>>', '>', '|', '<'],
              why: '`>` would replace the whole file with one line. `>>` adds to it.' },
            { t: 'learn', h: 'What a good ticket says',
              md: 'Who, and which PC. What they reported, in their words. What you found, with the evidence. What you did. Whether it’s fixed, and how you checked. Anything still to do.\n\nWrite it for someone who wasn’t there, which may be you in six months. And never put a password in a ticket: tickets are read by many people.' },
            { t: 'choice', q: 'Which line belongs in a ticket?',
              opts: ['Flushed the DNS cache: files now answers at 192.168.1.10', 'Fixed it', 'Jo’s new password is Temp-4417-Pear', 'Did some stuff with the network settings'], a: 0,
              why: 'It says what was done, and how anyone can see that it worked. A password never goes in a ticket.' },
            { t: 'spot', q: 'Which line of this ticket shouldn’t be there?',
              code: `User: Jo Patel, OFFICE-PC14\nReported: locked out after the weekend\nChecked: identity, by calling back\nDone: unlocked, password Temp-4417-Pear\nResult: Jo signed in, chose a new one`, a: 4,
              why: 'Write that a temporary password was set, never the password itself.' },
            { t: 'code', q: 'Sam says no websites will open. Gather the evidence: save `ipconfig /all` in ticket-1044.txt on Sam’s Desktop, then add a ping to the router and a ping to 1.1.1.1 to the same file.', starter: ``, setup: '@internet down',
              hint: '`cd Desktop`, `ipconfig /all > ticket-1044.txt`, then each ping with `>> ticket-1044.txt`.',
              sol: `cd Desktop\nipconfig /all > ticket-1044.txt\nping 192.168.1.1 >> ticket-1044.txt\nping 1.1.1.1 >> ticket-1044.txt`,
              why: 'The router answers and 1.1.1.1 doesn’t, so the office’s connection is down, not Sam’s PC. The file shows it to anyone who reads the ticket.' }
          ]
        },
        {
          id: 'it4l3', title: 'Build: a morning of three tickets', blurb: 'A lock-out, a moved server and a jammed printer', build: true,
          steps: [
            { t: 'learn', h: 'Three tickets before coffee',
              md: 'Monday, nine o’clock. Three tickets are waiting, all about OFFICE-PC14, and you have an administrator’s Command Prompt open on it:\n\n1041: Jo is locked out, and has forgotten the password. You’ve checked it’s Jo.\n1042: since the file server moved, Sam can’t reach the shared files.\n1043: nothing will print.\n\nThis build has three stages, one ticket each, and your commands carry over.',
              setup: IT_MORNING, code: 'net user Jo' },
            { t: 'code', setup: IT_MORNING, q: 'Stage 1. Ticket 1041: unlock Jo’s account, set the temporary password Mint-2209-Gate without it showing, and make Jo choose a new one at the next sign-in.', starter: ``,
              mustNot: [[/net\s+user\s+jo\s+mint/i, 'Use `*` in place of the password, so it doesn’t show on the screen.']],
              nudge: 'Three `net user Jo` commands: one to unlock, one with `*` for the password, one for the change at sign-in.',
              hint: '`net user Jo /active:yes`, `net user Jo *` with the password on the next two lines, then `net user Jo /logonpasswordchg:yes`.',
              sol: `net user Jo /active:yes\nnet user Jo *\nMint-2209-Gate\nMint-2209-Gate\nnet user Jo /logonpasswordchg:yes` },
            { t: 'code', setup: IT_MORNING, carry: true, show: true, q: 'Stage 2. Ticket 1042: the file server is at 192.168.1.10 now. Ask the DNS server for files with nslookup, clear the PC’s DNS cache, and prove it with a ping to files.',
              starter: `net user Jo /active:yes\nnet user Jo *\nMint-2209-Gate\nMint-2209-Gate\nnet user Jo /logonpasswordchg:yes\n`,
              mustNot: [[/net\s+user\s+jo\s+mint/i, 'Use `*` in place of the password, so it doesn’t show on the screen.']],
              nudge: 'The DNS server already knows the new address, so the old one must be in the PC’s own memory of names.',
              hint: '`nslookup files`, then `ipconfig /flushdns`, then `ping files`.',
              sol: `net user Jo /active:yes\nnet user Jo *\nMint-2209-Gate\nMint-2209-Gate\nnet user Jo /logonpasswordchg:yes\nnslookup files\nipconfig /flushdns\nping files` },
            { t: 'code', setup: IT_MORNING, carry: true, show: true, q: 'Stage 3. Ticket 1043: stop the Print Spooler, clear the stuck jobs out of its folder, and start it again. Then check it’s running with sc query.',
              starter: `net user Jo /active:yes\nnet user Jo *\nMint-2209-Gate\nMint-2209-Gate\nnet user Jo /logonpasswordchg:yes\nnslookup files\nipconfig /flushdns\nping files\n`,
              mustNot: [[/net\s+user\s+jo\s+mint/i, 'Use `*` in place of the password, so it doesn’t show on the screen.']],
              nudge: 'Stop, delete, start: the spooler holds the files open while it runs.',
              hint: '`net stop spooler`, `del /q C:\\Windows\\System32\\spool\\PRINTERS\\*`, `net start spooler`, then `sc query spooler`.',
              sol: `net user Jo /active:yes\nnet user Jo *\nMint-2209-Gate\nMint-2209-Gate\nnet user Jo /logonpasswordchg:yes\nnslookup files\nipconfig /flushdns\nping files\nnet stop spooler\ndel /q C:\\Windows\\System32\\spool\\PRINTERS\\*\nnet start spooler\nsc query spooler`,
              why: 'That completes Level 1. Three tickets, three different causes, and the same method each time: find out, test, fix, check, and write it down.' }
          ]
        }
      ]
    }
  ]
};
