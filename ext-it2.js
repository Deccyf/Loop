/* IT support, Level 2 (units it5 to it8): PowerShell, on the same practice PC as Level 1.
   sim-win.js runs Windows PowerShell 5.1, the one built into Windows 11, in the same window as Command Prompt: `powershell` starts it
   and `exit` goes back, and a step whose setup has `@ps` opens the window as PowerShell (PS C:\Users\Sam>). Cmdlets hand objects down
   the pipeline, and what reaches the end is laid out as Windows lays it out: a type's own table or list, or a table sized to fit.
   Level 2 adds to the setup: @ps, @nic off (the adapter switched off in Windows), @map X \\server\share, @policy NAME.
   Judging is as in Level 1 (where the PC ends up, and with show, what was shown), and now also covers which shell the window is in at
   the end, the adapter, mapped drives and the execution policy. */
var IT2_HUNG = '@ps\n@proc EXCEL.EXE 8840 1912344 hung';
var IT2_SVC = '@ps\nnet stop spooler';
var IT2_SLOW = '@ps\n@admin\n@proc EXCEL.EXE 8840 1912344 hung\n@proc PhotoSync.exe 9264 6815744 bg\n@boot 18/11/2026 08:57:30\nnet stop spooler';
var IT2_DISK = '@ps\n@boot 18/11/2026 08:57:30\n@free 3328599654';
var IT2_NIC = '@ps\n@admin\n@nic off';
var IT2_HOSTS = '$hosts = "192.168.1.1", "files", "printer"';
var IT2_HELLO = 'Write-Host "Morning check, $env:COMPUTERNAME"';
var IT2_EACH = 'foreach ($h in $hosts) {\nif (Test-Connection $h -Count 1 -Quiet) { Write-Host "$h up" } else { Write-Host "$h DOWN" }\n}';
var IT2_S1 = IT2_HOSTS + '\nforeach ($h in $hosts) {\nTest-Connection $h -Count 1 -Quiet\n}';
var IT2_S2 = IT2_S1 + '\n' + IT2_EACH;
COURSE_IT.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'it5', title: 'PowerShell',
    lessons: [
      {
        id: 'it5l1', title: 'Meet PowerShell', blurb: 'The PS prompt, cmdlets, and asking for help',
        steps: [
          { t: 'learn', h: 'A second command line',
            md: 'Windows has two command lines. Command Prompt, from Level 1, is the older. PowerShell is the newer one, and it’s what Windows 11’s Terminal opens with. Many of the scripts support teams write today are PowerShell.\n\nType `powershell` in Command Prompt and it starts in the same window, with a few lines about itself. `exit` goes back. This is Windows PowerShell 5.1, which comes with Windows. PowerShell 7, a newer version, can be installed beside it, and starts with `pwsh`.',
            code: 'powershell\nhostname\nexit' },
          { t: 'learn', h: 'Which one am I in?',
            md: 'Look at the prompt. PowerShell’s starts with `PS`: `PS C:\\Users\\Sam>`. Command Prompt’s is only the folder: `C:\\Users\\Sam>`.\n\nThe programs from Level 1, such as `ipconfig`, `ping` and `hostname`, work in both. Some of Command Prompt’s own commands don’t: `ver` is one of them, and PowerShell answers in red.',
            setup: '@ps', code: 'hostname\nver' },
          { t: 'choice', q: 'Which of these prompts is PowerShell’s?',
            opts: ['`PS C:\\Users\\Sam>`', '`C:\\Users\\Sam>`', '`C:\\WINDOWS\\system32>`', '`Sam@OFFICE-PC14:~$`'], a: 0,
            why: 'PowerShell’s prompt starts with `PS`. Command Prompt’s is the folder alone, and the last is a Linux prompt.' },
          { t: 'learn', h: 'Cmdlets: a verb and a noun',
            md: 'PowerShell’s own commands are called cmdlets, and each one is named as a verb, a dash, then a noun: `Get-Service`, `Stop-Process`, `Restart-Service`. A `Get-` cmdlet only ever looks, so those are safe to try.\n\nCapitals don’t matter to PowerShell, but they make the names easier to read. Here, `Get-Service` and a service’s name show whether it’s running.',
            setup: '@ps', code: 'Get-Service Spooler' },
          { t: 'learn', h: 'Finding the cmdlet you need',
            md: '`Get-Command` finds cmdlets. `-Noun Service` lists every one whose noun is Service. `-Noun` is a parameter: a dash and a name, then its value.\n\nThe names are so regular that you can often guess them. If there’s a cmdlet to restart a service, it will be `Restart-Service`.',
            setup: '@ps', code: 'Get-Command -Noun Service' },
          { t: 'type', q: 'Type the cmdlet that lists the services on this PC.', answers: ['Get-Service', 'get-service', 'Get-service', 'GET-SERVICE'],
            why: '`Get-Service` on its own gets every service. Put a service’s name after it to get just that one.' },
          { t: 'learn', h: 'Asking for help',
            md: '`Get-Help` and a cmdlet’s name explains the cmdlet. On a new PC it can only show how the cmdlet is typed, until someone runs `Update-Help` as an administrator, which downloads the full help, with examples. The practice PC shows the start of the full help.',
            setup: '@ps', code: 'Get-Help Restart-Service' },
          { t: 'learn', h: 'When it doesn’t know a word',
            md: 'A misspelt cmdlet gets several lines of red. Read the first: it says that `Get-Servise` isn’t a cmdlet PowerShell knows. `At line:1 char:1` and the `~~~` under the line point at the word it stopped on, and the last two lines are for looking the error up.',
            setup: '@ps', code: 'Get-Servise' },
          { t: 'blank', q: 'List every cmdlet whose noun is Process', code: `Get-Command ___ Process`, gaps: ['-Noun'],
            opts: ['-Noun', '-Verb', '/noun', '-Help'],
            why: 'PowerShell’s parameters start with a dash. `-Verb` would look for cmdlets whose verb is Process, and there are none.' },
          { t: 'code', q: 'You’re in Command Prompt. Start PowerShell, list the cmdlets whose noun is Process, then show the Print Spooler service.', starter: ``, show: 'all',
            hint: '`powershell`, then `Get-Command -Noun Process`, then `Get-Service Spooler`.',
            sol: `powershell\nGet-Command -Noun Process\nGet-Service Spooler` }
        ]
      },
      {
        id: 'it5l2', title: 'Objects down the pipeline', blurb: 'Choose, filter, sort and lay out what comes back',
        steps: [
          { t: 'learn', h: 'Objects, not text', fig: 'it-pipe',
            md: 'Command Prompt’s commands print text. A cmdlet hands back objects: each service is an object with properties, such as its name, its display name and whether it’s running. The table shows three of them.\n\n`|` passes the objects on to the next cmdlet. `Format-List` shows more of them, each on a line of its own, and `Format-List *` shows every one.',
            setup: '@ps', code: 'Get-Service Spooler | Format-List' },
          { t: 'learn', h: 'Choosing properties: Select-Object',
            md: '`Select-Object` keeps the properties you name, in that order, and makes a new table of them. `-First 3` keeps only the first three objects.',
            setup: '@ps', code: 'Get-Service | Select-Object Name, Status -First 3' },
          { t: 'choice', q: 'In PowerShell, what does `|` pass from one cmdlet to the next?',
            opts: ['Objects, with properties that can be chosen', 'Lines of text, just as Command Prompt does', 'Only the first line of the output above', 'A file that the next cmdlet then reads'], a: 0,
            why: 'Cmdlets pass objects, so the next cmdlet can pick properties by name instead of searching through text.' },
          { t: 'learn', h: 'Filtering: Where-Object',
            md: '`Where-Object` keeps only the objects that pass a test. `Where-Object Status -eq Stopped` keeps the services whose Status equals Stopped. `-eq` means equals, and `-ne` means not equal. Case doesn’t matter.',
            setup: '@ps', code: 'Get-Service | Where-Object Status -eq Stopped' },
          { t: 'learn', h: 'Tests in braces',
            md: 'A test can also go in braces, where `$_` stands for each object in turn: `$_.DisplayName` is that object’s DisplayName. In braces, `-like` matches with `*` for any letters, and `-and` needs both tests to pass.',
            setup: '@ps', code: 'Get-Service | Where-Object { $_.DisplayName -like "*Windows*" -and $_.Status -eq "Running" }' },
          { t: 'blank', q: 'Keep only the services that are running', code: `Get-Service | Where-Object Status ___ Running`, gaps: ['-eq'],
            opts: ['-eq', '=', '==', '-is'],
            why: 'PowerShell’s comparisons are words after a dash. `=` puts a value into a variable, and `==` means nothing to it.' },
          { t: 'learn', h: 'Sorting: Sort-Object',
            md: '`Sort-Object` puts objects in order of a property, smallest first, and `-Descending` turns it round. `Get-Process` lists the programs running, and `WS` is the memory each one is using, so this shows the three using the most.',
            setup: '@ps', code: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 3' },
          { t: 'learn', h: 'Tables of your own: Format-Table',
            md: '`Format-Table` lays objects out as a table with the columns you name. `-AutoSize` makes each column as wide as what’s in it.\n\nFormatting is for reading, so put `Format-Table` or `Format-List` last. What comes out of them is ready for the screen, and there’s nothing left to sort or choose from.',
            setup: '@ps', code: 'Get-Service | Where-Object Status -eq Running | Format-Table Name, StartType -AutoSize' },
          { t: 'order', q: 'Put the pipeline in order: the stopped services, by name, as a table of Name and DisplayName.',
            lines: ['Get-Service |', 'Where-Object Status -eq Stopped |', 'Sort-Object Name |', 'Format-Table Name, DisplayName'],
            why: 'Get the objects, keep the ones you want, put them in order, and lay them out last.' },
          { t: 'code', q: 'List the services that are stopped, sorted by display name, as a table of Name and DisplayName.', starter: ``, setup: '@ps', show: true,
            hint: '`Get-Service | Where-Object Status -eq Stopped | Sort-Object DisplayName | Format-Table Name, DisplayName`, all on one line.',
            sol: `Get-Service | Where-Object Status -eq Stopped | Sort-Object DisplayName | Format-Table Name, DisplayName` }
        ]
      },
      {
        id: 'it5l3', title: 'Build: a services report', blurb: 'Three stages: find, look closer, lay it out', build: true,
        steps: [
          { t: 'learn', h: 'Nothing prints',
            md: 'Sam can’t print, and nobody else has complained. You have PowerShell open on Sam’s PC. Before changing anything, find the services that aren’t running, look closely at the one that matters, and lay out the evidence for the ticket.\n\nThis build has three stages, and your commands carry over from each stage to the next.',
            setup: IT2_SVC, code: 'Get-Service Spooler' },
          { t: 'code', setup: IT2_SVC, show: true, q: 'Stage 1. List the services that aren’t running, in PowerShell’s usual table.', starter: ``,
            nudge: 'Every service has a Status. Keep the ones whose Status is Stopped.',
            hint: '`Get-Service | Where-Object Status -eq Stopped`.',
            sol: `Get-Service | Where-Object Status -eq Stopped` },
          { t: 'code', setup: IT2_SVC, carry: true, show: true, q: 'Stage 2. The Print Spooler is one of them. Show its properties as a list, each on its own line, to see what it depends on.',
            starter: `Get-Service | Where-Object Status -eq Stopped\n`,
            nudge: 'One service by its name, then the cmdlet that puts each property on a line of its own.',
            hint: '`Get-Service Spooler | Format-List`.',
            sol: `Get-Service | Where-Object Status -eq Stopped\nGet-Service Spooler | Format-List` },
          { t: 'code', setup: IT2_SVC, carry: true, show: true, q: 'Stage 3. For the ticket: the services whose StartType is Automatic but which are stopped, as a table of Name, StartType and Status.',
            starter: `Get-Service | Where-Object Status -eq Stopped\nGet-Service Spooler | Format-List\n`,
            nudge: 'Two tests at once go in braces, joined with `-and`. Then lay it out with the three columns.',
            hint: '`Get-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -eq "Stopped" } | Format-Table Name, StartType, Status`.',
            sol: `Get-Service | Where-Object Status -eq Stopped\nGet-Service Spooler | Format-List\nGet-Service | Where-Object { $_.StartType -eq "Automatic" -and $_.Status -eq "Stopped" } | Format-Table Name, StartType, Status`,
            why: 'A service that should start by itself and has stopped is a fault, and here it’s the one that runs printing. Starting it needs an administrator, which is the next unit.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'it6', title: 'The PC through PowerShell',
    lessons: [
      {
        id: 'it6l1', title: 'Programs and services', blurb: 'Get-Process, Stop-Process, and restarting a service',
        steps: [
          { t: 'learn', h: 'What’s running: Get-Process',
            md: '`Get-Process` is PowerShell’s `tasklist`. `Id` is the PID, `WS(K)` the memory in use in kilobytes, `CPU(s)` the seconds of processor time it has had, and `ProcessName` the name, without `.exe`. `-Name` picks programs out by name.',
            setup: IT2_HUNG, code: 'Get-Process -Name EXCEL, OUTLOOK' },
          { t: 'learn', h: 'Not responding',
            md: 'Every process has a `Responding` property, which is `False` for a program that has stopped answering Windows. `$false` is how PowerShell writes false, so this finds the stuck ones, as `tasklist /fi "status eq not responding"` did.',
            setup: IT2_HUNG, code: 'Get-Process | Where-Object Responding -eq $false' },
          { t: 'learn', h: 'Ending a program: Stop-Process',
            md: '`Stop-Process -Name` ends a program by its name, and `-Id` by its number. It doesn’t ask politely first, as `taskkill` without `/f` does: the program ends at once, and anything unsaved in it is lost, so check with the person first.\n\nIt prints nothing when it works. `Get-Process` afterwards shows that it’s gone.',
            setup: IT2_HUNG, code: 'Stop-Process -Name EXCEL\nGet-Process -Name EXCEL' },
          { t: 'choice', q: '`Stop-Process -Name EXCEL.EXE` says it can’t find a process with that name. Why?',
            opts: ['PowerShell’s process names have no `.exe` on the end', 'Excel had already closed itself before the command', '`Stop-Process` only takes numbers, never names', 'The name has to be typed in small letters'], a: 0,
            why: '`tasklist` shows `EXCEL.EXE`, and `Get-Process` shows `EXCEL`. `Stop-Process -Name EXCEL` ends it.' },
          { t: 'learn', h: 'Name the parameter',
            md: 'Without `-Name`, a word after `Stop-Process` is taken as an Id, which has to be a number, and PowerShell refuses it. Writing the parameter’s name every time makes a command say exactly what it does.',
            setup: IT2_HUNG, code: 'Stop-Process EXCEL' },
          { t: 'learn', h: 'Services need an administrator',
            md: '`Stop-Service`, `Start-Service` and `Restart-Service` change services, and need PowerShell opened with Run as administrator, as Command Prompt did. Its prompt starts in `C:\\WINDOWS\\system32`.\n\n`Restart-Service` stops a service and starts it again in one go, and prints nothing when it works. The spooler’s program gets a new Id, because it’s a new copy.',
            setup: '@ps\n@admin', code: 'Get-Process -Name spoolsv\nRestart-Service Spooler\nGet-Process -Name spoolsv' },
          { t: 'blank', q: 'Stop the Print Spooler and start it again, in one command', code: `___-Service Spooler`, gaps: ['Restart'],
            opts: ['Restart', 'Reset', 'Reload', 'Renew'],
            why: 'The verbs are a set list, and `Restart` is the one for stopping something and starting it again.' },
          { t: 'code', q: 'Excel has stopped responding on Sam’s PC. Find the process that isn’t responding, and end it with Stop-Process. Leave everything else running.', starter: ``, setup: IT2_HUNG,
            must: [[/stop-process/i, 'Use PowerShell’s own cmdlet for this one: `Stop-Process`.']],
            hint: '`Get-Process | Where-Object Responding -eq $false` finds it. Then `Stop-Process -Name EXCEL`.',
            sol: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL` }
        ]
      },
      {
        id: 'it6l2', title: 'What the PC is, and its disk', blurb: 'Facts, the boot time, and the space left',
        steps: [
          { t: 'learn', h: 'Facts about the PC',
            md: '`Get-ComputerInfo` gathers facts about the PC: Windows, the hardware, the memory. There are a great many, so ask for the ones you want with `-Property`. Names starting `Os` are Windows’ own, and `Cs` the computer’s.',
            setup: '@ps', code: 'Get-ComputerInfo -Property CsName, CsModel, OsName, OsVersion' },
          { t: 'learn', h: 'Wildcards, and lists',
            md: '`*` works in property names too: `Os*` is every property whose name starts with Os. PowerShell lays out four properties or fewer as a table, and more than four as a list.',
            setup: '@ps', code: 'Get-ComputerInfo -Property Os*' },
          { t: 'choice', q: '`-Property CsName, OsName` comes out as a table, and `-Property Os*` as a list. Why?',
            opts: ['Four properties or fewer make a table; more make a list', 'A wildcard always makes PowerShell switch to a list', 'Every Os property together is too wide for a table', 'Lists are kept for properties whose names start with Os'], a: 0,
            why: 'With more than four properties, a table would be too crowded, so PowerShell chooses a list. `Format-Table` and `Format-List` let you choose yourself.' },
          { t: 'learn', h: 'Windows’ own records: CIM',
            md: 'Windows keeps records about itself, which `Get-CimInstance` reads. Each kind has a class: `Win32_OperatingSystem` is Windows itself, and its `LastBootUpTime` is when the PC last really started, as Boot Time in `systeminfo` was.',
            setup: IT2_DISK, code: 'Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime' },
          { t: 'learn', h: 'The disk: Get-Volume',
            md: '`Get-Volume` lists the drives, with the space left and the size, rounded so they’re easy to read. Underneath, `SizeRemaining` and `Size` are counted in bytes, as `Format-List` shows.',
            setup: IT2_DISK, code: 'Get-Volume -DriveLetter C\nGet-Volume -DriveLetter C | Format-List DriveLetter, SizeRemaining, Size' },
          { t: 'learn', h: 'Doing sums',
            md: 'PowerShell does sums, and knows `1GB` as 1,073,741,824 bytes. Brackets run a command first, and `.SizeRemaining` after them takes one property from what comes back. `[math]::Round` rounds the answer, here to one decimal place.',
            setup: IT2_DISK, code: '(Get-Volume -DriveLetter C).SizeRemaining / 1GB\n[math]::Round((Get-Volume -DriveLetter C).SizeRemaining / 1GB, 1)' },
          { t: 'type', q: 'How many bytes does PowerShell take `1GB` to be? Type the number.', answers: ['1073741824', '1,073,741,824'],
            why: 'It’s 1024 × 1024 × 1024. `1MB` is 1,048,576 and `1KB` is 1024, the way Windows counts.' },
          { t: 'blank', q: 'Show when the PC last really started', code: `Get-CimInstance Win32_OperatingSystem | Select-Object ___`, gaps: ['LastBootUpTime'],
            opts: ['LastBootUpTime', 'BootTime', 'Uptime', 'StartTime'],
            why: 'The property is `LastBootUpTime`, and a restart sets it afresh. With Fast Startup, a shut down doesn’t.' },
          { t: 'code', q: 'Sam says the PC is slow. Show when it last really started, then the space left on drive C in GB, rounded to one decimal place.', starter: ``, setup: IT2_DISK, show: 'all',
            hint: '`Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime`, then `[math]::Round((Get-Volume -DriveLetter C).SizeRemaining / 1GB, 1)`.',
            sol: `Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime\n[math]::Round((Get-Volume -DriveLetter C).SizeRemaining / 1GB, 1)`,
            why: 'Three weeks without a restart, and barely 3 GB left: two good reasons for a slow PC, and both go in the ticket.' }
        ]
      },
      {
        id: 'it6l3', title: 'Build: a slow PC, the PowerShell way', blurb: 'Three stages: programs, a service, a fresh start', build: true,
        steps: [
          { t: 'learn', h: 'Slow, frozen, and not printing',
            md: 'Sam’s PC again: slow for weeks, Excel frozen, and now nothing prints. Sam has saved everything else. This time, do it all in PowerShell, which you’ve opened as an administrator.\n\nThis build has three stages, and your commands carry over.',
            setup: IT2_SLOW, code: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 3' },
          { t: 'code', setup: IT2_SLOW, q: 'Stage 1. Find the program that isn’t responding, and end it. Then end PhotoSync, the photo uploader using over 6 GB.', starter: ``,
            must: [[/stop-process/i, 'Use PowerShell’s own cmdlet for this one: `Stop-Process`.']],
            nudge: 'The `Responding` property finds the frozen one. `Stop-Process -Name` ends a program by its name, without `.exe`.',
            hint: '`Get-Process | Where-Object Responding -eq $false`, then `Stop-Process -Name EXCEL` and `Stop-Process -Name PhotoSync`.',
            sol: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL\nStop-Process -Name PhotoSync` },
          { t: 'code', setup: IT2_SLOW, carry: true, show: true, q: 'Stage 2. The Print Spooler service has stopped. Start it, then show that it’s running.',
            starter: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL\nStop-Process -Name PhotoSync\n`,
            must: [[/stop-process/i, 'Use PowerShell’s own cmdlet for this one: `Stop-Process`.']],
            nudge: 'A cmdlet with the verb Start and the noun Service, then one that gets the service to look at it.',
            hint: '`Start-Service Spooler`, then `Get-Service Spooler`.',
            sol: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL\nStop-Process -Name PhotoSync\nStart-Service Spooler\nGet-Service Spooler` },
          { t: 'code', setup: IT2_SLOW, carry: true, show: true, q: 'Stage 3. Restart the PC, then show its LastBootUpTime, to prove it really started afresh.',
            starter: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL\nStop-Process -Name PhotoSync\nStart-Service Spooler\nGet-Service Spooler\n`,
            must: [[/stop-process/i, 'Use PowerShell’s own cmdlet for this one: `Stop-Process`.']],
            nudge: '`Restart-Computer` restarts the PC. Then Windows’ own record of itself says when it started.',
            hint: '`Restart-Computer`, then `Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime`.',
            sol: `Get-Process | Where-Object Responding -eq $false\nStop-Process -Name EXCEL\nStop-Process -Name PhotoSync\nStart-Service Spooler\nGet-Service Spooler\nRestart-Computer\nGet-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime`,
            why: 'Programs ended, printing back, and a fresh start, all from PowerShell. The same commands work in a script, which comes in Unit 8.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'it7', title: 'The network through PowerShell',
    lessons: [
      {
        id: 'it7l1', title: 'Adapters and addresses', blurb: 'Get-NetIPConfiguration, Get-NetAdapter, and an adapter switched off',
        steps: [
          { t: 'learn', h: 'ipconfig, as objects',
            md: '`Get-NetIPConfiguration` gives what `ipconfig` does: the adapter, the PC’s address, the default gateway and the DNS server. `NetProfile.Name` is the name Windows gave the network.',
            setup: '@ps', code: 'Get-NetIPConfiguration' },
          { t: 'learn', h: 'The adapter itself: Get-NetAdapter',
            md: '`Get-NetAdapter` shows the network adapters themselves. Its Status is `Up` when connected, `Disconnected` with no cable or signal, and `Disabled` when it has been switched off in Windows. `LinkSpeed` is how fast the connection is.\n\nA real PC usually lists more adapters than this one: Wi-Fi, Bluetooth, and some for software.',
            setup: '@ps', code: 'Get-NetAdapter' },
          { t: 'learn', h: 'No cable',
            md: 'With the cable out, the adapter is `Disconnected`, and `Get-NetIPConfiguration` says the same in `NetAdapter.Status`, with no address at all.',
            setup: '@ps\n@unplug', code: 'Get-NetAdapter\nGet-NetIPConfiguration' },
          { t: 'learn', h: 'Switched off',
            md: 'An adapter can be disabled in Windows: by someone trying to fix something, or by a program. Then it disappears from `ipconfig` and from `Get-NetIPConfiguration` altogether, and only `Get-NetAdapter` shows it, as `Disabled`.',
            setup: '@ps\n@nic off', code: 'ipconfig\nGet-NetIPConfiguration\nGet-NetAdapter' },
          { t: 'choice', q: '`Get-NetAdapter` says the Ethernet adapter is `Disabled`. What does that tell you?',
            opts: ['It has been switched off in Windows itself', 'The cable is out, at the PC or at the wall', 'The router hasn’t handed it an address yet', 'It works, but more slowly than it should'], a: 0,
            why: 'A missing cable shows as `Disconnected`. `Disabled` is a setting in Windows, and a setting can be changed back.' },
          { t: 'learn', h: 'Switching it back on',
            md: '`Enable-NetAdapter -Name Ethernet` switches it on again, from an administrator’s PowerShell. It prints nothing, and the adapter is soon `Up`, with its address back.',
            setup: IT2_NIC, code: 'Enable-NetAdapter -Name Ethernet\nGet-NetAdapter' },
          { t: 'learn', h: 'The DNS cache',
            md: '`Clear-DnsClientCache` does what `ipconfig /flushdns` did: the PC forgets the names it remembers, and asks DNS afresh the next time.',
            setup: '@ps\n@stale files 192.168.1.9', code: 'ping -n 1 files\nClear-DnsClientCache\nping -n 1 files' },
          { t: 'blank', q: 'Switch the adapter called Ethernet back on', code: `___-NetAdapter -Name Ethernet`, gaps: ['Enable'],
            opts: ['Enable', 'Start', 'Connect', 'Open'],
            why: 'Adapters are enabled and disabled. `Start` is for services, and `Connect` isn’t one of PowerShell’s verbs for them.' },
          { t: 'code', q: 'Sam’s PC isn’t on the network, though the cable is fine. In this administrator’s PowerShell, look at the adapter, switch it back on, and show the IP configuration.', starter: ``, setup: IT2_NIC, show: true,
            hint: '`Get-NetAdapter`, then `Enable-NetAdapter -Name Ethernet`, then `Get-NetIPConfiguration`.',
            sol: `Get-NetAdapter\nEnable-NetAdapter -Name Ethernet\nGet-NetIPConfiguration` }
        ]
      },
      {
        id: 'it7l2', title: 'Testing connections', blurb: 'Test-Connection, Test-NetConnection and Resolve-DnsName',
        steps: [
          { t: 'learn', h: 'Ping, as objects: Test-Connection',
            md: '`Test-Connection` sends pings, four unless `-Count` says otherwise, and gives back one object for each reply: where it went, the address, the bytes, and the time in milliseconds.',
            setup: '@ps', code: 'Test-Connection 192.168.1.1 -Count 2' },
          { t: 'learn', h: 'Just yes or no: -Quiet',
            md: '`-Quiet` gives back `True` if any reply came back, and `False` if none did. That’s what a script needs, to decide what to do next.',
            setup: '@ps\n@internet down', code: 'Test-Connection 192.168.1.1 -Quiet\nTest-Connection 1.1.1.1 -Quiet' },
          { t: 'learn', h: 'An odd message',
            md: 'When nothing replies, Windows PowerShell says `Error due to lack of resources`. Nothing has run out: no reply came back in time, the same as `Request timed out.` from `ping`. It’s a long-standing quirk of this version.',
            setup: '@ps\n@internet down', code: 'Test-Connection 1.1.1.1 -Count 2' },
          { t: 'choice', q: '`Test-Connection 1.1.1.1` says `Error due to lack of resources`. What has happened?',
            opts: ['No reply came back in time, as when ping times out', 'The PC has run out of memory for the test', 'The network adapter is switched off in Windows', '1.1.1.1 turned the packets away for being too big'], a: 0,
            why: 'Windows PowerShell 5.1 words a timeout that way. Read it as `Request timed out.`, and carry on testing from the inside out.' },
          { t: 'learn', h: 'Is the service there? -Port',
            md: 'A server can answer pings while the service you need is stopped or blocked. `Test-NetConnection` with `-Port` tries the service itself. Shared folders use port 445, and Remote Desktop uses 3389. `TcpTestSucceeded : True` means something answered there.',
            setup: '@ps', code: 'Test-NetConnection files -Port 445\nTest-NetConnection files -Port 3389' },
          { t: 'learn', h: 'Names: Resolve-DnsName',
            md: '`Resolve-DnsName` is PowerShell’s `nslookup`: it asks DNS for a name’s address. `-Server` asks a particular DNS server. Here the router’s DNS has stopped answering, and 1.1.1.1 still does.',
            setup: '@ps\n@dns down', code: 'Resolve-DnsName www.loop.example\nResolve-DnsName www.loop.example -Server 1.1.1.1' },
          { t: 'blank', q: 'Check that the file server’s shared folders answer', code: `Test-NetConnection files ___ 445`, gaps: ['-Port'],
            opts: ['-Port', '-Count', '-Quiet', '-Server'],
            why: '`-Port` names the service to try: 445 is the one for shared folders.' },
          { t: 'order', q: 'Put the checks in order, from the PC outwards.',
            lines: ['Get-NetIPConfiguration', 'Test-Connection 192.168.1.1 -Quiet', 'Test-Connection 1.1.1.1 -Quiet', 'Resolve-DnsName www.loop.example', 'Test-NetConnection www.loop.example -Port 443'],
            why: 'The address, the router, the internet by number, the name, then the service itself. The first to fail shows where to look.' },
          { t: 'code', q: 'Sam can’t open www.loop.example. Check the way out with a quiet Test-Connection to 1.1.1.1, then the name with Resolve-DnsName, then whether the web server answers on port 443.', starter: ``, setup: '@ps', show: 'all',
            hint: '`Test-Connection 1.1.1.1 -Quiet`, `Resolve-DnsName www.loop.example`, then `Test-NetConnection www.loop.example -Port 443`.',
            sol: `Test-Connection 1.1.1.1 -Quiet\nResolve-DnsName www.loop.example\nTest-NetConnection www.loop.example -Port 443`,
            why: 'All three pass, so the network and the site are fine. The next questions are about Sam’s browser, and what exactly it says.' }
        ]
      },
      {
        id: 'it7l3', title: 'Build: the PC that fell off the network', blurb: 'Three stages: look, switch it on, prove it', build: true,
        steps: [
          { t: 'learn', h: 'Nothing works',
            md: 'Sam’s PC can’t reach anything: no email, no files, no websites. The cable is in, and its light is on. Sam says, “I was changing a setting yesterday.” You have an administrator’s PowerShell open.\n\nThree stages: look, fix, prove. Your commands carry over.',
            setup: IT2_NIC, code: 'ipconfig' },
          { t: 'code', setup: IT2_NIC, show: true, q: 'Stage 1. Look before changing anything: show the IP configuration, then the adapter.', starter: ``,
            nudge: 'The cmdlet that does what `ipconfig` does, then the one about the adapter itself.',
            hint: '`Get-NetIPConfiguration`, then `Get-NetAdapter`.',
            sol: `Get-NetIPConfiguration\nGet-NetAdapter` },
          { t: 'code', setup: IT2_NIC, carry: true, show: true, q: 'Stage 2. The adapter is disabled. Switch it back on, then show the IP configuration again.',
            starter: `Get-NetIPConfiguration\nGet-NetAdapter\n`,
            nudge: 'Disabled is a setting in Windows. The verb for switching it back on is the opposite of Disable.',
            hint: '`Enable-NetAdapter -Name Ethernet`, then `Get-NetIPConfiguration`.',
            sol: `Get-NetIPConfiguration\nGet-NetAdapter\nEnable-NetAdapter -Name Ethernet\nGet-NetIPConfiguration` },
          { t: 'code', setup: IT2_NIC, carry: true, show: 'all', q: 'Stage 3. Prove it, from the inside out: a quiet Test-Connection to the router, then the file server on port 445, then the address of www.loop.example.',
            starter: `Get-NetIPConfiguration\nGet-NetAdapter\nEnable-NetAdapter -Name Ethernet\nGet-NetIPConfiguration\n`,
            nudge: '`-Quiet` gives True or False, `-Port` tries a service, and `Resolve-DnsName` asks DNS.',
            hint: '`Test-Connection 192.168.1.1 -Quiet`, `Test-NetConnection files -Port 445`, then `Resolve-DnsName www.loop.example`.',
            sol: `Get-NetIPConfiguration\nGet-NetAdapter\nEnable-NetAdapter -Name Ethernet\nGet-NetIPConfiguration\nTest-Connection 192.168.1.1 -Quiet\nTest-NetConnection files -Port 445\nResolve-DnsName www.loop.example`,
            why: 'One setting, found by looking before touching anything. The ticket says what was found, what was changed, and the three checks that prove it.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'it8', title: 'Shares, printers and a first script',
    lessons: [
      {
        id: 'it8l1', title: 'Shared folders and printers', blurb: 'Mapped drives, and the print queue from PowerShell',
        steps: [
          { t: 'learn', h: 'Shared folders', fig: 'it-unc',
            md: 'A shared folder lives on a server, and is reached by its UNC path: two backslashes, the server’s name, a backslash, then the share’s name. `\\\\files\\Shared` is the office’s shared folder, and `Get-ChildItem` lists what’s in it.\n\nMost people use a share as a drive letter instead, which is called mapping a drive.',
            setup: '@ps', code: 'Get-ChildItem \\\\files\\Shared' },
          { t: 'learn', h: 'Mapping a drive: net use',
            md: '`net use` with a letter and a share maps a drive, and works in Command Prompt and PowerShell alike. On its own, `net use` lists the mapped drives, and `net use S: /delete` removes one.',
            setup: '@ps', code: 'net use S: \\\\files\\Shared\nnet use' },
          { t: 'learn', h: 'The PowerShell way: New-PSDrive',
            md: '`New-PSDrive` makes a drive too. With `-Persist`, it’s a real mapped drive, which File Explorer shows and Windows remembers. `Get-SmbMapping` lists the mapped drives, however they were made.',
            setup: '@ps', code: 'New-PSDrive -Name S -PSProvider FileSystem -Root \\\\files\\Shared -Persist\nGet-SmbMapping' },
          { t: 'learn', h: 'When it won’t map',
            md: '`System error 67` means no share has that name: check the spelling. `System error 53` means the server can’t be reached. `System error 5` means the share is there and this account isn’t allowed in, which is a question for whoever looks after the server, not something to get round.',
            setup: '@ps', code: 'net use T: \\\\files\\Sahred\nnet use T: \\\\files\\Accounts' },
          { t: 'choice', q: '`net use T: \\\\files\\Accounts` gives `System error 5` and `Access is denied.` What do you do?',
            opts: ['Ask whoever looks after the server if Sam should have access', 'Map it again using the ITAdmin account’s password instead', 'Copy the files somewhere that Sam is able to reach them', 'Try another drive letter, in case T is already taken'], a: 0,
            why: 'Access to a share is a decision for its owner. Using someone else’s account to get round it is how data leaks start.' },
          { t: 'learn', h: 'Printers: Get-Printer',
            md: '`Get-Printer` lists the printers this PC knows. A table of `Name`, `PrinterStatus` and `JobCount` shows which one is in trouble, and how many jobs are waiting.',
            setup: '@ps\n@print stuck', code: 'Get-Printer | Format-Table Name, PrinterStatus, JobCount' },
          { t: 'learn', h: 'The queue: Get-PrintJob',
            md: '`Get-PrintJob` lists one printer’s queue. A job stuck with an error holds up everything behind it. `Remove-PrintJob` takes a job out by its `Id`, and the jobs behind it can print.',
            setup: '@ps\n@print stuck', code: 'Get-PrintJob -PrinterName "Office printer"\nRemove-PrintJob -PrinterName "Office printer" -ID 2\nGet-Printer | Format-Table Name, PrinterStatus, JobCount' },
          { t: 'blank', q: 'Take job 2 out of the Office printer’s queue', code: `Remove-PrintJob -PrinterName "Office printer" ___ 2`, gaps: ['-ID'],
            opts: ['-ID', '-Name', '-Job', '-Count'],
            why: 'Each job has an Id, which `Get-PrintJob` shows. `-ID` and the number pick out that job.' },
          { t: 'code', q: 'Sam needs the shared folder as drive S, and a stuck job is holding up the Office printer. Map S: to \\\\files\\Shared, list the printer’s jobs, and take out the one with an error.', starter: ``, setup: '@ps\n@print stuck',
            hint: '`net use S: \\\\files\\Shared`, `Get-PrintJob -PrinterName "Office printer"`, then `Remove-PrintJob -PrinterName "Office printer" -ID 2`.',
            sol: `net use S: \\\\files\\Shared\nGet-PrintJob -PrinterName "Office printer"\nRemove-PrintJob -PrinterName "Office printer" -ID 2` }
        ]
      },
      {
        id: 'it8l2', title: 'A first script', blurb: 'Variables, foreach, if, and the execution policy',
        steps: [
          { t: 'learn', h: 'Variables',
            md: 'A variable keeps a value to use later. Its name starts with `$`, and `=` puts a value in it. Values with commas between them make a list. Typing the variable’s name shows what’s in it.',
            setup: '@ps', code: '$printer = "printer"\n$hosts = "192.168.1.1", "files", $printer\n$hosts' },
          { t: 'learn', h: 'For each one: foreach',
            md: '`foreach` runs the commands in its braces once for each item in a list, and the variable before `in` stands for each item in turn.\n\nPress Enter after the opening brace, and PowerShell knows the command isn’t finished: it shows `>>` for each line until the closing brace.',
            setup: '@ps', code: IT2_HOSTS + '\nforeach ($h in $hosts) {\nTest-Connection $h -Count 1\n}' },
          { t: 'learn', h: 'Deciding: if and else',
            md: '`if` runs its braces only when the test in brackets is true, and `else` runs otherwise. `Write-Host` prints a message, and inside double quotes, a variable is replaced by its value.\n\nAt the prompt, put `else` on the same line as the brace before it. On a line of its own, PowerShell would already have run the `if`.',
            setup: '@ps\n@host printer down', code: '$up = Test-Connection printer -Count 1 -Quiet\nif ($up) { Write-Host "printer is up" } else { Write-Host "printer is DOWN" }' },
          { t: 'choice', q: 'At the start of a line in PowerShell, what does `>>` mean?',
            opts: ['PowerShell is waiting for the rest of a command', 'The output goes onto the end of a file', 'The line before failed, and is being retried', 'You’re in an administrator’s PowerShell'], a: 0,
            why: 'A command with a brace, a bracket or a quote still open isn’t finished, so PowerShell asks for more at `>>`.' },
          { t: 'learn', h: 'A script is a file of commands',
            md: 'A script is commands saved in a file whose name ends `.ps1`. `Set-Content` writes a file, and a here-string, from `@\'` to `\'@` on a line of its own, holds several lines at once. To run a script in the folder you’re in, type `.\\` and its name.\n\nOn a new PC, that last step fails.',
            setup: '@ps', code: 'Set-Content hello.ps1 @\'\nWrite-Host "Hello from a script"\n\'@\n.\\hello.ps1' },
          { t: 'learn', h: 'The execution policy',
            md: 'Windows 11 starts with an execution policy of `Restricted`: commands typed in run, and scripts don’t run at all. `RemoteSigned` lets scripts written on this PC run, and wants a signature on any downloaded from the internet.\n\n`-Scope CurrentUser` changes it for you alone, with no administrator needed. PowerShell asks first, and the default is No: answer `Y`.',
            setup: '@ps\necho Write-Host "Hello from a script" > C:\\Users\\Sam\\hello.ps1', code: 'Get-ExecutionPolicy\nSet-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY\n.\\hello.ps1' },
          { t: 'blank', q: 'Let your own scripts run, for your account alone', code: `Set-ExecutionPolicy RemoteSigned -Scope ___`, gaps: ['CurrentUser'],
            opts: ['CurrentUser', 'LocalMachine', 'Everyone', 'Sam'],
            why: '`CurrentUser` is your account. `LocalMachine` is everyone on the PC, and needs an administrator.' },
          { t: 'spot', q: 'Sam’s script still won’t run. Which line is the mistake?',
            code: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY\nhello.ps1`, a: 3,
            why: 'PowerShell runs a script from the folder you’re in only with `.\\` in front: `.\\hello.ps1`. That way a file in the folder can’t take over a command’s name.' },
          { t: 'code', q: 'Put 192.168.1.1, files and printer in $hosts. Then, for each, write its name and up, or its name and DOWN, using Test-Connection -Quiet, if, else and Write-Host.', starter: ``, setup: '@ps\n@host printer down', show: true,
            must: [[/foreach/i, 'Let `foreach` go through `$hosts`, so that the check is written once.'], [/test-connection/i, 'Use `Test-Connection` with `-Quiet` to test each one.']],
            hint: '`$hosts = "192.168.1.1", "files", "printer"`, then `foreach ($h in $hosts) {`, then `if (Test-Connection $h -Count 1 -Quiet) { Write-Host "$h up" } else { Write-Host "$h DOWN" }`, then `}`.',
            sol: IT2_HOSTS + '\n' + IT2_EACH }
        ]
      },
      {
        id: 'it8l3', title: 'Build: a morning check script', blurb: 'Three stages: a list, a decision, a script', build: true,
        steps: [
          { t: 'learn', h: 'Every morning',
            md: 'Each morning, before anyone arrives, you check the router, the file server and the printer. Make PowerShell do it, then save it as a script, so that tomorrow it’s one command.\n\nThree stages, and your commands carry over. Today, the printer is switched off.',
            setup: '@ps\n@host printer down', code: 'Get-ExecutionPolicy' },
          { t: 'code', setup: '@ps\n@host printer down', show: true, q: 'Stage 1. Put 192.168.1.1, files and printer in $hosts. Then, for each one, run a quiet Test-Connection with -Count 1.', starter: ``,
            must: [[/foreach/i, 'Let `foreach` go through `$hosts`, so that the check is written once.']],
            nudge: 'A list goes into a variable with commas. `foreach ($h in $hosts) {` opens the loop, and `}` on its own line closes it.',
            hint: '`$hosts = "192.168.1.1", "files", "printer"`, then `foreach ($h in $hosts) {`, `Test-Connection $h -Count 1 -Quiet`, and `}`.',
            sol: IT2_S1 },
          { t: 'code', setup: '@ps\n@host printer down', carry: true, show: true, q: 'Stage 2. True and False aren’t much of a report. Go through $hosts again, and write each name with up or DOWN, using if, else and Write-Host.',
            starter: IT2_S1 + '\n',
            must: [[/foreach[\s\S]*foreach/i, 'Go through `$hosts` with a second `foreach`.'], [/else/i, 'An `if` with an `else` writes one message or the other.']],
            nudge: 'Inside the loop, `if (Test-Connection $h -Count 1 -Quiet)` decides. Keep `else` on the same line as the brace before it.',
            hint: '`foreach ($h in $hosts) {`, then `if (Test-Connection $h -Count 1 -Quiet) { Write-Host "$h up" } else { Write-Host "$h DOWN" }`, then `}`.',
            sol: IT2_S2 },
          { t: 'code', setup: '@ps\n@host printer down', carry: true, show: true, q: 'Stage 3. Save it as morning.ps1, with Set-Content and a here-string: first a line that writes Morning check, and the PC’s name from $env:COMPUTERNAME, then the list and the second loop. Let your own scripts run, and run it.',
            starter: IT2_S2 + '\n',
            must: [[/set-content/i, 'Write the file with `Set-Content`.'], [/\.\\morning\.ps1/i, 'Run it as `.\\morning.ps1`.']],
            nudge: '`Set-Content morning.ps1 @\'` opens the here-string, the script’s lines follow, and `\'@` on its own line ends it. The execution policy is next, for your account alone.',
            hint: '`Set-Content morning.ps1 @\'`, then `Write-Host "Morning check, $env:COMPUTERNAME"`, the `$hosts` line and the loop with `if`, then `\'@`. Then `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`, `Y`, and `.\\morning.ps1`.',
            sol: IT2_S2 + '\nSet-Content morning.ps1 @\'\n' + IT2_HELLO + '\n' + IT2_HOSTS + '\n' + IT2_EACH + '\n\'@\nSet-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY\n.\\morning.ps1',
            why: 'That completes Level 2. A check you’d have typed every morning is now one command, and the same way of working, objects, a pipeline and a script, does the jobs of Level 3.' }
        ]
      }
    ]
  }
);
